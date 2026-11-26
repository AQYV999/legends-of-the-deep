import {
  ISLANDS,
  QUESTS,
  RANK_LEVELS,
  SHIP_STORAGE_BASE,
  SHIP_UPGRADES,
  TREASURE_CATALOG,
  TREASURE_MAPS_CATALOG,
  WORLD_RADIUS,
  createInitialProgression,
} from './constants';
import type {
  IslandConfig,
  IslandId,
  ProgressionState,
  SaveDataV1,
  ShipPhysicsState,
  ShipUpgradesState,
  TreasureItem,
  TreasureTier,
  WeatherKind,
  WindState,
} from './types';

export const SAVE_STORAGE_KEY = 'legends_of_the_deep_save_v1';

/** Deterministic ocean wave elevation synced between visual ocean mesh and ship buoyancy */
export function getWaveHeight(x: number, z: number, time: number, stormFactor = 0): number {
  const amp = 0.42 + stormFactor * 0.78;
  const w1 = Math.sin(x * 0.048 + time * 1.15) * 0.55;
  const w2 = Math.cos(z * 0.055 - time * 0.92 + x * 0.02) * 0.45;
  const w3 = Math.sin((x - z) * 0.09 + time * 1.65) * 0.22;
  return (w1 + w2 + w3) * amp;
}

/** Deterministic terrain height across all islands; returns negative sea floor in open ocean */
export function getTerrainHeightAt(x: number, z: number): { height: number; island: IslandConfig | null } {
  let maxHeight = -6.0;
  let matchedIsland: IslandConfig | null = null;

  for (const isl of ISLANDS) {
    const dx = x - isl.x;
    const dz = z - isl.z;
    const dist = Math.hypot(dx, dz);
    const outerRadius = isl.radius + 14;
    if (dist >= outerRadius) continue;

    // Gentle organic coastline modulation
    const angle = Math.atan2(dz, dx);
    const coastNoise =
      Math.sin(angle * 3 + isl.x * 0.1) * 0.08 +
      Math.cos(angle * 5 - isl.z * 0.1) * 0.05;
    const effRadius = isl.radius * (1 + coastNoise);

    // Harbor bay carve on Tortuga SE waterfront so docks sit cleanly over water with zero grass poking through
    let bayCarve = 0;
    if (isl.id === 'tortuga') {
      const dockDist = Math.hypot(dx - 13, dz - 24);
      if (dockDist < 22) {
        bayCarve = (1 - dockDist / 22) * 7.5;
      }
      // Also flatten waterfront edge where Pier 1 meets land (x in [-3, 12], z in [12, 26])
      if (dx > -4 && dx < 14 && dz > 11.5 && dz < 26) {
        bayCarve = Math.max(bayCarve, 3.6);
      }
    }

    const t = Math.max(0, 1 - dist / (effRadius + 10));
    let h = -5.5 + Math.pow(t, 1.35) * (isl.peakHeight + 5.5);

    if (isl.id === 'tortuga') {
      // Flatten town plaza so buildings, stalls, and NPCs sit cleanly on level ground
      if (dist < 24 && bayCarve < 1.2) {
        const plazaBlend = Math.min(1, Math.max(0, (24 - dist) / 10));
        h = h * (1 - plazaBlend) + 2.1 * plazaBlend;
      }
      // Raise backdrop hill behind tavern on North-West side
      const hillDist = Math.hypot(dx + 14, dz + 20);
      if (hillDist < 22) {
        h += Math.pow(1 - hillDist / 22, 1.5) * 8.5;
      }
    } else if (isl.id === 'forgotten_fortress') {
      // Flat elevated bastion plateau for the fortress walls and courtyard
      if (dist < 28) {
        const platBlend = Math.min(1, Math.max(0, (28 - dist) / 9));
        h = h * (1 - platBlend) + 4.2 * platBlend;
      }
    } else if (isl.id === 'skull_island') {
      // Dramatic twin-crag ridge slightly north of center, beach flat on SW camp
      const cragDist = Math.hypot(dx - 4, dz - 5);
      if (cragDist < 20) {
        h += Math.pow(1 - cragDist / 20, 1.8) * 10.5;
      }
      const campDist = Math.hypot(dx + 13, dz + 13);
      if (campDist < 14) {
        const campBlend = Math.min(1, (14 - campDist) / 8);
        h = h * (1 - campBlend) + 1.65 * campBlend;
      }
    } else if (isl.id === 'misty_island') {
      // Central rune glade plateau + northern summit ridge
      const gladeDist = Math.hypot(dx - 9, dz - 4);
      if (gladeDist < 15) {
        const gBlend = Math.min(1, (15 - gladeDist) / 7);
        h = h * (1 - gBlend) + 2.8 * gBlend;
      }
    }

    h -= bayCarve;

    if (h > maxHeight) {
      maxHeight = h;
      if (h > -0.35) {
        matchedIsland = isl;
      }
    }
  }

  return { height: maxHeight, island: matchedIsland };
}

/** Check if point (x, z) is on the Tortuga Harbor main wooden dock promenade */
export function getDockHeightAt(x: number, z: number): number | null {
  // Main wooden pier running from harbor town (2, 12) out to ship berth (12, 26)
  if (x >= -2.2 && x <= 10.2 && z >= 12.0 && z <= 23.8) {
    return 2.15;
  }
  // East extension beside ship mooring
  if (x >= 6.5 && x <= 22.0 && z >= 19.5 && z <= 26.5) {
    return 2.13;
  }
  return null;
}

export function getUpgradeStats(upgrades: ShipUpgradesState): {
  sailMultiplier: number;
  maxHull: number;
  cannonMultiplier: number;
  maxStorage: number;
} {
  const sailCfg = SHIP_UPGRADES.find((u) => u.id === upgrades.sails);
  const hullCfg = SHIP_UPGRADES.find((u) => u.id === upgrades.hull);
  const cannonCfg = SHIP_UPGRADES.find((u) => u.id === upgrades.cannons);
  const storageCfg = SHIP_UPGRADES.find((u) => u.id === upgrades.storage);

  return {
    sailMultiplier: sailCfg?.sailBonus ?? 1.0,
    maxHull: 100 + (hullCfg?.hullBonus ?? 0),
    cannonMultiplier: cannonCfg?.cannonBonus ?? 1.0,
    maxStorage: SHIP_STORAGE_BASE + (storageCfg?.storageBonus ?? 0),
  };
}

export function getWeatherStormFactor(weather: WeatherKind): number {
  switch (weather) {
    case 'clear':
      return 0;
    case 'cloudy':
      return 0.22;
    case 'rain':
      return 0.55;
    case 'storm':
      return 1.0;
  }
}

export function createInitialShipState(upgrades: ShipUpgradesState): ShipPhysicsState {
  const { maxHull } = getUpgradeStats(upgrades);
  return {
    x: 16.5,
    y: 0,
    z: 33.4,
    heading: 0.92, // Moored cleanly off the pier, bow aimed NE toward Skull Island
    speed: 0,
    angularVelocity: 0,
    sailDeployment: 0,
    anchorDropped: true,
    hull: maxHull,
    maxHull,
    waterLevel: 0,
    leaks: [
      { id: 0, localX: -2.1, localY: 0.85, localZ: 1.8, active: false },
      { id: 1, localX: 2.1, localY: 0.85, localZ: -1.4, active: false },
      { id: 2, localX: -2.0, localY: 0.85, localZ: -2.5, active: false },
    ],
    pitch: 0,
    roll: 0,
  };
}

export interface ShipStepInput {
  dt: number;
  time: number;
  steerInput: number; // -1 left, 0 none, +1 right
  sailDeltaInput: number; // +1 unfurl (W), -1 furl (S)
  wind: WindState;
  weather: WeatherKind;
  upgrades: ShipUpgradesState;
}

/** Pure deterministic ship physics simulation step */
export function stepShipPhysics(ship: ShipPhysicsState, input: ShipStepInput): {
  collidedIsland: IslandConfig | null;
  sunk: boolean;
} {
  const dt = Math.min(Math.max(input.dt, 0), 0.05);
  const { sailMultiplier, maxHull } = getUpgradeStats(input.upgrades);
  ship.maxHull = maxHull;
  ship.hull = Math.min(ship.hull, maxHull);

  // Adjust sail deployment smoothly
  if (input.sailDeltaInput !== 0) {
    ship.sailDeployment = Math.max(
      0,
      Math.min(1, ship.sailDeployment + input.sailDeltaInput * dt * 0.72),
    );
  }

  const stormFactor = getWeatherStormFactor(input.weather);

  // Wind alignment bonus: cosine between ship forward heading and wind vector
  const windDiff = Math.cos(ship.heading - input.wind.angle);
  const windBonus = 0.76 + (windDiff * 0.5 + 0.5) * 0.52 * input.wind.strength;

  // Waterlogged ships sail heavier and slower
  const waterPenalty = 1 - (ship.waterLevel / 100) * 0.48;
  const maxSpeed = 23.5 * sailMultiplier * windBonus * (1 + stormFactor * 0.14) * waterPenalty;
  const targetSpeed = ship.anchorDropped ? 0 : ship.sailDeployment * maxSpeed;

  // Heavy inertia acceleration / drag
  const accelRate = ship.anchorDropped ? 5.2 : targetSpeed > ship.speed ? 1.35 : 0.78;
  ship.speed += (targetSpeed - ship.speed) * (1 - Math.exp(-accelRate * dt));
  if (Math.abs(ship.speed) < 0.03 && targetSpeed === 0) {
    ship.speed = 0;
  }

  // Turning responsiveness (higher rudder authority when moving, still allows slow harbor pivot)
  const rudderAuthority = ship.anchorDropped ? 0.12 : 0.42 + Math.min(1, ship.speed / 12) * 0.78;
  const targetAngVel = -input.steerInput * 0.92 * rudderAuthority;
  ship.angularVelocity += (targetAngVel - ship.angularVelocity) * (1 - Math.exp(-3.4 * dt));
  ship.heading += ship.angularVelocity * dt;

  // Normalize heading
  ship.heading = Math.atan2(Math.sin(ship.heading), Math.cos(ship.heading));

  // Forward velocity integration
  const nextX = ship.x + Math.sin(ship.heading) * ship.speed * dt;
  const nextZ = ship.z + Math.cos(ship.heading) * ship.speed * dt;

  // Check island shoal collision (keep hull safely in navigable water outside dry shore)
  let collidedIsland: IslandConfig | null = null;
  let finalX = nextX;
  let finalZ = nextZ;

  for (const isl of ISLANDS) {
    const dx = finalX - isl.x;
    const dz = finalZ - isl.z;
    const dist = Math.hypot(dx, dz);
    // Tighter clearance at Tortuga dock bay so the ship can moor closely
    const minDist = isl.id === 'tortuga' ? 28.5 : isl.radius + 4.5;
    if (dist < minDist) {
      collidedIsland = isl;
      const nx = dist > 0.001 ? dx / dist : 0;
      const nz = dist > 0.001 ? dz / dist : 1;
      finalX = isl.x + nx * minDist;
      finalZ = isl.z + nz * minDist;
      ship.speed *= 0.45;
    }
  }

  // Soft ocean world perimeter
  const worldDist = Math.hypot(finalX, finalZ);
  if (worldDist > WORLD_RADIUS) {
    const scale = WORLD_RADIUS / worldDist;
    finalX *= scale;
    finalZ *= scale;
    ship.speed *= 0.6;
  }

  ship.x = finalX;
  ship.z = finalZ;

  // Wave buoyancy & realistic pitch/roll rocking
  const centerWave = getWaveHeight(ship.x, ship.z, input.time, stormFactor);
  const fwdX = ship.x + Math.sin(ship.heading) * 4.5;
  const fwdZ = ship.z + Math.cos(ship.heading) * 4.5;
  const rightX = ship.x + Math.cos(ship.heading) * 2.8;
  const rightZ = ship.z - Math.sin(ship.heading) * 2.8;
  const fwdWave = getWaveHeight(fwdX, fwdZ, input.time, stormFactor);
  const rightWave = getWaveHeight(rightX, rightZ, input.time, stormFactor);

  // Waterlogged ship rides lower in the waves
  const sinkOffset = (ship.waterLevel / 100) * 1.45;
  ship.y = centerWave - sinkOffset;

  const targetPitch = Math.atan2(centerWave - fwdWave, 4.5) * 0.72;
  const targetRoll =
    Math.atan2(rightWave - centerWave, 2.8) * 0.68 + ship.angularVelocity * 0.14;

  ship.pitch += (targetPitch - ship.pitch) * (1 - Math.exp(-5.0 * dt));
  ship.roll += (targetRoll - ship.roll) * (1 - Math.exp(-5.0 * dt));

  // Active hull leaks slowly fill the bilge with seawater
  const activeLeaks = ship.leaks.filter((l) => l.active).length;
  if (activeLeaks > 0) {
    ship.waterLevel = Math.min(100, ship.waterLevel + activeLeaks * 2.15 * dt);
  }

  const sunk = ship.hull <= 0 || ship.waterLevel >= 100;
  return { collidedIsland, sunk };
}

/** Apply cannon or monster damage to the ship and open hull leaks */
export function applyShipDamage(
  ship: ShipPhysicsState,
  damage: number,
): { newLeakOpened: boolean; sunk: boolean } {
  ship.hull = Math.max(0, ship.hull - damage);
  let newLeakOpened = false;
  if (damage >= 10) {
    const inactive = ship.leaks.find((l) => !l.active);
    if (inactive && ship.hull < ship.maxHull * 0.92) {
      inactive.active = true;
      newLeakOpened = true;
    }
  }
  return { newLeakOpened, sunk: ship.hull <= 0 || ship.waterLevel >= 100 };
}

/** Repair one active leak using a wooden plank */
export function repairShipLeak(
  ship: ShipPhysicsState,
  progression: ProgressionState,
): { repaired: boolean; message: string } {
  const leak = ship.leaks.find((l) => l.active);
  if (!leak && ship.hull >= ship.maxHull) {
    return { repaired: false, message: 'Hull is already sound.' };
  }
  if (progression.planks <= 0) {
    return { repaired: false, message: 'Out of wooden planks! Buy more at Tortuga Shipwright.' };
  }
  progression.planks -= 1;
  if (leak) {
    leak.active = false;
  }
  ship.hull = Math.min(ship.maxHull, ship.hull + 24);
  return { repaired: true, message: 'Plank nailed! Hull patched and reinforced.' };
}

/** Bail seawater from the ship bilge with a bucket */
export function bailShipWater(ship: ShipPhysicsState): { bailed: boolean; amount: number } {
  if (ship.waterLevel <= 0.5) {
    return { bailed: false, amount: 0 };
  }
  const amount = Math.min(ship.waterLevel, 24);
  ship.waterLevel = Math.max(0, ship.waterLevel - amount);
  return { bailed: true, amount };
}

/** Award XP and update pirate rank level */
export function awardXp(
  progression: ProgressionState,
  amount: number,
): { leveledUp: boolean; newLevel: number; newTitle: string } {
  const prevLevel = progression.level;
  progression.xp += Math.max(0, Math.round(amount));
  let current: (typeof RANK_LEVELS)[number] = RANK_LEVELS[0];
  for (const rank of RANK_LEVELS) {
    if (progression.xp >= rank.minXp) {
      current = rank;
    }
  }
  progression.level = current.level;
  progression.rankTitle = current.title;
  return {
    leveledUp: current.level > prevLevel,
    newLevel: current.level,
    newTitle: current.title,
  };
}

/** Add collected treasure chest to player hold if storage permits */
export function collectTreasure(
  progression: ProgressionState,
  tier: TreasureTier,
  uid: string,
): { added: boolean; item?: TreasureItem; reason?: string } {
  const { maxStorage } = getUpgradeStats(progression.upgrades);
  if (progression.treasures.length >= maxStorage) {
    return {
      added: false,
      reason: `Ship hold full (${maxStorage}/${maxStorage}). Sell treasure at Tortuga Harbor!`,
    };
  }
  const spec = TREASURE_CATALOG[tier];
  const item: TreasureItem = {
    uid,
    tier,
    name: spec.name,
    value: spec.value,
    xpValue: spec.xpValue,
    description: spec.description,
  };
  progression.treasures.push(item);
  progression.stats.treasuresFound += 1;
  return { added: true, item };
}

/** Sell all treasures in inventory to the Gold Merchant */
export function sellAllTreasures(progression: ProgressionState): {
  soldCount: number;
  goldEarned: number;
  xpEarned: number;
  leveledUp: boolean;
} {
  if (progression.treasures.length === 0) {
    return { soldCount: 0, goldEarned: 0, xpEarned: 0, leveledUp: false };
  }
  const soldCount = progression.treasures.length;
  let goldEarned = 0;
  let xpEarned = 0;
  for (const item of progression.treasures) {
    goldEarned += item.value;
    xpEarned += item.xpValue;
  }
  progression.treasures = [];
  progression.gold += goldEarned;
  const lvl = awardXp(progression, xpEarned);
  return { soldCount, goldEarned, xpEarned, leveledUp: lvl.leveledUp };
}

/** Purchase or equip a ship upgrade at the Shipwright */
export function purchaseOrEquipUpgrade(
  progression: ProgressionState,
  upgradeId: string,
): { ok: boolean; purchased: boolean; message: string } {
  const cfg = SHIP_UPGRADES.find((u) => u.id === upgradeId);
  if (!cfg) {
    return { ok: false, purchased: false, message: 'Upgrade not found.' };
  }
  const alreadyOwned = progression.upgrades.ownedIds.includes(cfg.id);
  if (alreadyOwned) {
    progression.upgrades[cfg.category] = cfg.id;
    return { ok: true, purchased: false, message: `Equipped ${cfg.name}.` };
  }
  if (progression.level < cfg.minLevel) {
    return {
      ok: false,
      purchased: false,
      message: `Requires Rank Level ${cfg.minLevel}.`,
    };
  }
  if (progression.gold < cfg.cost) {
    return {
      ok: false,
      purchased: false,
      message: `Need ${cfg.cost} gold (you have ${progression.gold}).`,
    };
  }
  progression.gold -= cfg.cost;
  progression.upgrades.ownedIds.push(cfg.id);
  progression.upgrades[cfg.category] = cfg.id;
  awardXp(progression, 60);
  return { ok: true, purchased: true, message: `Purchased & fitted ${cfg.name}!` };
}

/** Buy a treasure map from the Map Trader */
export function purchaseTreasureMap(
  progression: ProgressionState,
  mapId: string,
): { ok: boolean; message: string } {
  const catalogMap = TREASURE_MAPS_CATALOG.find((m) => m.id === mapId);
  if (!catalogMap) return { ok: false, message: 'Map not found.' };
  if (progression.maps.some((m) => m.id === mapId)) {
    return { ok: false, message: 'You already own this chart.' };
  }
  if (progression.gold < catalogMap.cost) {
    return { ok: false, message: `Requires ${catalogMap.cost} gold.` };
  }
  progression.gold -= catalogMap.cost;
  progression.maps.push({ ...catalogMap });
  return { ok: true, message: `Acquired ${catalogMap.title}!` };
}

/** Advance a quest objective and grant completion rewards when target reached */
export function advanceQuestProgress(
  progression: ProgressionState,
  questId: string,
  delta = 1,
): { completedNow: boolean; questTitle?: string; rewardGold?: number; leveledUp?: boolean } {
  const cfg = QUESTS.find((q) => q.id === questId);
  const state = progression.quests[questId];
  if (!cfg || !state || state.completed) {
    return { completedNow: false };
  }
  // Auto-accept discovery/combat quests if player organically fulfills them
  state.accepted = true;
  state.progress = Math.min(cfg.targetCount, state.progress + delta);
  if (state.progress >= cfg.targetCount) {
    state.completed = true;
    state.claimed = true;
    progression.gold += cfg.rewardGold;
    const lvl = awardXp(progression, cfg.rewardXp);
    if (cfg.rewardCosmetic && !progression.upgrades.ownedIds.includes(cfg.rewardCosmetic)) {
      progression.upgrades.ownedIds.push(cfg.rewardCosmetic);
    }
    // Automatically point active quest to next incomplete quest
    const nextQuest = QUESTS.find((q) => !progression.quests[q.id]?.completed);
    if (nextQuest) {
      progression.quests[nextQuest.id].accepted = true;
      progression.activeQuestId = nextQuest.id;
    }
    return {
      completedNow: true,
      questTitle: cfg.title,
      rewardGold: cfg.rewardGold,
      leveledUp: lvl.leveledUp,
    };
  }
  return { completedNow: false };
}

/** Serialize and parse localStorage save safely */
export function serializeSaveData(
  progression: ProgressionState,
  ship: ShipPhysicsState,
): string {
  const payload: SaveDataV1 = {
    version: 1,
    savedAt: Date.now(),
    progression,
    shipPos: {
      x: Number(ship.x.toFixed(2)),
      z: Number(ship.z.toFixed(2)),
      heading: Number(ship.heading.toFixed(3)),
      hull: Math.round(ship.hull),
    },
  };
  return JSON.stringify(payload);
}

export function parseSaveData(raw: string | null): SaveDataV1 | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<SaveDataV1>;
    if (parsed.version !== 1 || !parsed.progression) return null;
    const base = createInitialProgression();
    const merged: ProgressionState = {
      ...base,
      ...parsed.progression,
      upgrades: {
        ...base.upgrades,
        ...(parsed.progression.upgrades ?? {}),
      },
      stats: {
        ...base.stats,
        ...(parsed.progression.stats ?? {}),
      },
      quests: {
        ...base.quests,
        ...(parsed.progression.quests ?? {}),
      },
    };
    return {
      version: 1,
      savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : Date.now(),
      progression: merged,
      shipPos: parsed.shipPos ?? { x: 16.5, z: 31.5, heading: 0.72, hull: 100 },
    };
  } catch {
    return null;
  }
}

export function getNearestIsland(x: number, z: number): { island: IslandConfig; distance: number } {
  let nearest = ISLANDS[0];
  let best = Infinity;
  for (const isl of ISLANDS) {
    const d = Math.hypot(x - isl.x, z - isl.z);
    if (d < best) {
      best = d;
      nearest = isl;
    }
  }
  return { island: nearest, distance: best };
}

export function formatLocationLabel(x: number, z: number): string {
  const { island, distance } = getNearestIsland(x, z);
  if (distance <= island.radius + 32) {
    return island.name;
  }
  if (Math.hypot(x - 135, z - 255) < 95) {
    return 'Abyssal Trench';
  }
  return 'Open Ocean';
}

export function getIslandById(id: IslandId): IslandConfig {
  return ISLANDS.find((i) => i.id === id) ?? ISLANDS[0];
}
