import { getAbyssBiomeAt, sanitizeAbyssState } from './abyss';
import { sanitizeAdventureState } from './adventureDirector';
import { sanitizeCampaignState } from './campaign';
import { SHIP_SPECIALIZATIONS, sanitizeEndgameState } from './endgame';
import { createInitialFortresses, sanitizeFleetState } from './fleet';
import { sanitizeLivingWorldState } from './livingWorld';
import { getShipEquipmentBonuses, sanitizeMeridianState } from './meridian';
import { sanitizeSevenSeasState } from './sevenSeas';
import { sanitizeVeilState } from './veilOfStars';
import { applyBoundedOfflineCatchUp, sanitizeWorldSimulationState } from './worldSimulation';
import { sanitizeInfiniteVoyageState } from './infiniteVoyageDirector';
import {
  ABYSSAL_LAIR,
  ACHIEVEMENTS,
  ISLAND_SITES,
  ISLANDS,
  QUESTS,
  RANK_LEVELS,
  SHIP_STORAGE_BASE,
  SHIP_UPGRADES,
  TREASURE_CATALOG,
  TREASURE_MAPS_CATALOG,
  TREASURE_SPOTS,
  WORLD_RADIUS,
  createInitialProgression,
} from './constants';
import type {
  AchievementId,
  EnemyBestiaryId,
  IslandConfig,
  IslandId,
  ProgressionState,
  SaveDataV1,
  ShipPhysicsState,
  ShipUpgradesState,
  TimeOfDayPhase,
  TreasureItem,
  TreasureTier,
  WeatherKind,
  WindAlignmentLabel,
  WindState,
} from './types';
import { computeAtSeaSaleValue, scaleVoyageReward } from './worldEvents';
import { SHIP_CLASS_SPECS } from './navalCombat';
import {
  FACTION_ORDER,
  PORT_ORDER,
  TRADE_GOOD_ORDER,
  adjustFactionReputation,
  awardCrewXp,
  createInitialSocietyState,
  evaluateSocietyAchievements,
} from './society';
import {
  UNDERWATER_SITES,
  WORLD_REGIONS,
  createInitialFrontierState,
  evaluateRegionUnlocks,
  getRegionAtCoord,
} from './frontier';

export const SAVE_STORAGE_KEY = 'legends_of_the_deep_save_v1';
export const SAVE_BACKUP_STORAGE_KEY = 'legends_of_the_deep_save_v1_backup';

const COASTAL_FORTRESS_GEOM = Object.values(createInitialFortresses()).map((f) => ({
  id: f.id,
  name: f.name,
  x: f.x,
  z: f.z,
  radius: 24,
}));

/** Deterministic 4-frequency ocean wave elevation synced between ocean shader/mesh and ship buoyancy */
export function getWaveHeight(x: number, z: number, time: number, stormFactor = 0): number {
  const amp = 0.44 + stormFactor * 0.88;
  const w1 = Math.sin(x * 0.044 + z * 0.015 + time * 1.12) * 0.54;
  const w2 = Math.cos(z * 0.056 - x * 0.022 - time * 0.94) * 0.42;
  const w3 = Math.sin((x - z) * 0.095 + time * 1.68) * 0.22;
  const w4 = Math.cos((x * 0.14 + z * 0.11) - time * 2.35) * (0.09 + stormFactor * 0.12);
  return (w1 + w2 + w3 + w4) * amp;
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
    } else if (isl.id === 'palm_haven') {
      // Gentle tropical fishing village terrace + southern pier bay
      if (dist < 24) {
        const vBlend = Math.min(1, Math.max(0, (24 - dist) / 10));
        h = h * (1 - vBlend) + 2.0 * vBlend;
      }
      if (dx > -9 && dx < 9 && dz > 19 && dz < 42) {
        bayCarve = Math.max(bayCarve, 4.4);
      }
    } else if (isl.id === 'skull_reach') {
      // Fortified pirate courtyard plateau + steep northern watch crag
      if (dist < 24) {
        const fBlend = Math.min(1, Math.max(0, (24 - dist) / 9));
        h = h * (1 - fBlend) + 3.4 * fBlend;
      }
      const cragD = Math.hypot(dx + 12, dz - 16);
      if (cragD < 18) h += Math.pow(1 - cragD / 18, 1.5) * 9.5;
    } else if (isl.id === 'verdant_ruins') {
      // Stepped ancient temple plateau at center
      if (dist < 26) {
        const tBlend = Math.min(1, Math.max(0, (26 - dist) / 10));
        h = h * (1 - tBlend) + 4.4 * tBlend;
      }
    } else if (isl.id === 'whispering_cove') {
      // Sheltered sandy wreck beach on south-west + tall foggy eastern cliff
      const beachD = Math.hypot(dx + 9, dz + 8);
      if (beachD < 16) {
        const bBlend = Math.min(1, (16 - beachD) / 8);
        h = h * (1 - bBlend) + 1.55 * bBlend;
      }
      const cliffD = Math.hypot(dx - 14, dz - 8);
      if (cliffD < 18) h += Math.pow(1 - cliffD / 18, 1.4) * 8.0;
    } else if (isl.id === 'crownfall') {
      // Grand stone maritime capital: flat Royal Harbor & Market plaza + elevated Castle acropolis
      if (dx > -28 && dx < 28 && dz > 18 && dz < 56) {
        const qDist = Math.hypot(dx, dz - 52);
        if (qDist < 26) bayCarve = Math.max(bayCarve, (1 - qDist / 26) * 7.2);
      }
      if (dist < 42 && dz > -12) {
        const cityBlend = Math.min(1, Math.max(0, (42 - dist) / 12));
        h = h * (1 - cityBlend) + 2.4 * cityBlend;
      }
      // Elevated castle ridge on northern half
      const castleD = Math.hypot(dx, dz + 28);
      if (castleD < 28) {
        h += Math.pow(1 - castleD / 28, 1.4) * 11.5;
      }
    } else if (isl.id === 'ashen_frontier') {
      // Volcanic caldera rim with glowing central magma bowl + walkable southern landing beach
      const craterD = Math.hypot(dx + 2, dz - 3);
      if (craterD < 14) {
        const cBlend = Math.min(1, (14 - craterD) / 8);
        h = h * (1 - cBlend) + 1.65 * cBlend;
      } else if (craterD < 34) {
        const ring = 1 - Math.abs(craterD - 24) / 10;
        h += Math.max(0, ring) * 10.5;
      }
      // Southern prospector beach flat
      const campD = Math.hypot(dx - 4, dz + 38);
      if (campD < 15) {
        const campB = Math.min(1, (15 - campD) / 7);
        h = h * (1 - campB) + 1.8 * campB;
      }
    } else if (isl.id === 'new_haven') {
      // Frontier port terrace + southern pier harbor carve
      if (dist < 28) {
        const pBlend = Math.min(1, Math.max(0, (28 - dist) / 10));
        h = h * (1 - pBlend) + 2.2 * pBlend;
      }
      if (dx > -12 && dx < 14 && dz > 18 && dz < 46) {
        bayCarve = Math.max(bayCarve, 4.8);
      }
    } else if (isl.id === 'stormglass_island') {
      // Towering crystalline summit plateau for the Ancient Lighthouse
      if (dist < 20) {
        const lBlend = Math.min(1, Math.max(0, (20 - dist) / 8));
        h = h * (1 - lBlend) + 8.5 * lBlend;
      }
    } else if (isl.id === 'frostbound_coast') {
      // Snow-swept flat shore with frozen ridge on the northwest
      if (dist < 26) {
        const fBlend = Math.min(1, Math.max(0, (26 - dist) / 9));
        h = h * (1 - fBlend) + 2.4 * fBlend;
      }
      const ridgeD = Math.hypot(dx + 16, dz - 12);
      if (ridgeD < 20) h += Math.pow(1 - ridgeD / 20, 1.5) * 10.5;
    } else if (isl.id === 'last_horizon') {
      // Colossal flat ancient observatory terrace
      if (dist < 30) {
        const oBlend = Math.min(1, Math.max(0, (30 - dist) / 10));
        h = h * (1 - oBlend) + 5.2 * oBlend;
      }
    } else if (isl.id === 'starfall_atoll') {
      // Ringed glowing atoll with central flat stone-observatory terrace & southern landing cove
      if (dist < 24) {
        const sBlend = Math.min(1, Math.max(0, (24 - dist) / 9));
        h = h * (1 - sBlend) + 3.0 * sBlend;
      }
      const towerD = Math.hypot(dx - 22, dz - 16);
      if (towerD < 14) {
        h += Math.pow(1 - towerD / 14, 1.5) * 6.5;
      }
    } else if (isl.id === 'moonwake_island') {
      // Ancient tidal ruins terrace + western Low-Tide sea cave cove carve
      if (dist < 28) {
        const mBlend = Math.min(1, Math.max(0, (28 - dist) / 10));
        h = h * (1 - mBlend) + 3.2 * mBlend;
      }
      // Carved Low-Tide coastal cavern depression on west shore (x~966, z~612 -> dx=-24, dz=-8)
      const caveD = Math.hypot(dx + 24, dz + 8);
      if (caveD < 12) {
        bayCarve = Math.max(bayCarve, (1 - caveD / 12) * 3.1);
      }
    } else if (isl.id === 'broken_constellation') {
      // Fractured rocky islets with central wreck sandbar and northern beacon spire
      if (dist < 22) {
        const bBlend = Math.min(1, Math.max(0, (22 - dist) / 8));
        h = h * (1 - bBlend) + 2.6 * bBlend;
      }
      const spireD = Math.hypot(dx - 22, dz - 16);
      if (spireD < 16) {
        h += Math.pow(1 - spireD / 16, 1.4) * 9.5;
      }
    } else if (isl.id === 'astral_observatory') {
      // Towering cliffside plateau crowned by the Grand Astral Orrery dome
      if (dist < 32) {
        const aBlend = Math.min(1, Math.max(0, (32 - dist) / 10));
        h = h * (1 - aBlend) + 6.4 * aBlend;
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

  // V13 Coastal Fortress rock plateau so players can land on foot and assault the courtyard
  for (const fort of COASTAL_FORTRESS_GEOM) {
    const fdx = x - fort.x;
    const fdz = z - fort.z;
    const fdist = Math.hypot(fdx, fdz);
    if (fdist < fort.radius + 3.5) {
      const fortH = fdist <= 20.5 ? 5.05 : Math.max(-2, 5.05 - (fdist - 20.5) * 1.15);
      if (fortH > maxHeight) {
        maxHeight = fortH;
      }
    }
  }

  return { height: maxHeight, island: matchedIsland };
}

/** Check if point (x, z) is on a walkable harbor dock / stone quay */
export function getDockHeightAt(x: number, z: number): number | null {
  // Tortuga main wooden pier running from harbor town (2, 12) out to ship berth (12, 26)
  if (x >= -2.2 && x <= 10.2 && z >= 12.0 && z <= 23.8) {
    return 2.15;
  }
  // Tortuga east extension beside ship mooring
  if (x >= 6.5 && x <= 22.0 && z >= 19.5 && z <= 26.5) {
    return 2.13;
  }
  // Palm Haven wooden fishing pier
  if (x >= 406.5 && x <= 413.5 && z >= 57.0 && z <= 79.0) {
    return 2.05;
  }
  // Crownfall grand stone Royal Harbor quay
  if (x >= -488.0 && x <= -444.0 && z >= -48.0 && z <= -24.0) {
    return 2.38;
  }
  // V11 New Haven Frontier timber pier
  if (x >= 77.0 && x <= 93.0 && z >= 776.0 && z <= 804.0) {
    return 2.22;
  }
  // V13 Coastal Fortress southern landing jetties & stone ramps for On-Foot Fortress Assault
  for (const fort of COASTAL_FORTRESS_GEOM) {
    const lx = x - fort.x;
    const lz = z - fort.z;
    if (lx >= -5.2 && lx <= 5.2 && lz >= 18.0 && lz <= 32.5) {
      // Gentle ramp from jetty (y=2.2 at z=30) up to courtyard (y=5.05 at z=19)
      const rampT = Math.max(0, Math.min(1, (31.0 - lz) / 12.0));
      return 2.15 + rampT * 2.9;
    }
  }
  return null;
}

export function getUpgradeStats(
  upgrades: ShipUpgradesState,
  progression?: ProgressionState,
): {
  sailMultiplier: number;
  turnMultiplier: number;
  maxHull: number;
  cannonMultiplier: number;
  maxStorage: number;
  salvoSize: number;
} {
  const classSpec = SHIP_CLASS_SPECS[upgrades.shipClass ?? 'sloop'] ?? SHIP_CLASS_SPECS.sloop;
  const sailCfg = SHIP_UPGRADES.find((u) => u.id === upgrades.sails);
  const hullCfg = SHIP_UPGRADES.find((u) => u.id === upgrades.hull);
  const cannonCfg = SHIP_UPGRADES.find((u) => u.id === upgrades.cannons);
  const storageCfg = SHIP_UPGRADES.find((u) => u.id === upgrades.storage);

  const equip = progression ? getShipEquipmentBonuses(progression) : null;
  const spec =
    progression?.endgame?.shipSpecialization
      ? SHIP_SPECIALIZATIONS[progression.endgame.shipSpecialization]
      : SHIP_SPECIALIZATIONS.balanced;

  const baseHull = 100 + classSpec.hullBonus + (hullCfg?.hullBonus ?? 0) + (equip?.hullBonus ?? 0);
  const maxHull = Math.round(baseHull * (1 + spec.hullBonusPct));

  return {
    sailMultiplier: (sailCfg?.sailBonus ?? 1.0) * classSpec.speedMult * spec.speedMult,
    turnMultiplier: classSpec.turnMult * spec.turnMult,
    maxHull,
    cannonMultiplier: (cannonCfg?.cannonBonus ?? 1.0) * spec.cannonDamageMult,
    maxStorage:
      SHIP_STORAGE_BASE +
      classSpec.storageBonus +
      (storageCfg?.storageBonus ?? 0) +
      (equip?.treasureSlotBonus ?? 0),
    salvoSize: classSpec.salvoSize,
  };
}

export function getWeatherStormFactor(weather: WeatherKind): number {
  switch (weather) {
    case 'clear':
      return 0;
    case 'foggy':
      return 0.14;
    case 'cloudy':
      return 0.24;
    case 'rain':
      return 0.58;
    case 'storm':
      return 1.0;
  }
}

/** Map 24-hour clock to the 6 distinct atmospheric periods */
export function getTimeOfDayPhase(hours: number): TimeOfDayPhase {
  const h = ((hours % 24) + 24) % 24;
  if (h >= 5.2 && h < 7.8) return 'Sunrise';
  if (h >= 7.8 && h < 12.2) return 'Morning';
  if (h >= 12.2 && h < 16.5) return 'Afternoon';
  if (h >= 16.5 && h < 18.6) return 'Golden Hour';
  if (h >= 18.6 && h < 20.4) return 'Sunset';
  return 'Night';
}

/** Evaluate how favorably the ship catches the current wind */
export function getWindAlignment(
  shipHeading: number,
  windAngle: number,
): { label: WindAlignmentLabel; factor: number; pct: number } {
  const cos = Math.cos(shipHeading - windAngle);
  const norm = cos * 0.5 + 0.5; // 0 (headwind) .. 1 (tailwind)
  const label: WindAlignmentLabel =
    norm >= 0.7 ? 'Full Wind' : norm >= 0.34 ? 'Crosswind' : 'Headwind';
  return {
    label,
    factor: norm,
    pct: Math.round(norm * 100),
  };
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
    sailIntegrity: 100,
    fireLevel: 0,
    crewReadiness: 100,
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
  const { sailMultiplier, turnMultiplier, maxHull } = getUpgradeStats(input.upgrades);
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

  // Waterlogged ships and shredded sails degrade sailing speed meaningfully
  const waterPenalty = 1 - (ship.waterLevel / 100) * 0.48;
  const sailHealthFactor = 0.38 + 0.62 * (Math.max(0, Math.min(100, ship.sailIntegrity ?? 100)) / 100);
  const maxSpeed =
    23.5 * sailMultiplier * sailHealthFactor * windBonus * (1 + stormFactor * 0.14) * waterPenalty;
  const targetSpeed = ship.anchorDropped ? 0 : ship.sailDeployment * maxSpeed;

  // Heavy inertia acceleration / drag
  const accelRate = ship.anchorDropped ? 5.2 : targetSpeed > ship.speed ? 1.35 : 0.78;
  ship.speed += (targetSpeed - ship.speed) * (1 - Math.exp(-accelRate * dt));
  if (Math.abs(ship.speed) < 0.03 && targetSpeed === 0) {
    ship.speed = 0;
  }

  // Turning responsiveness (varies by Ship Class: Sloop > Brigantine > Galleon)
  const rudderAuthority =
    (ship.anchorDropped ? 0.12 : 0.42 + Math.min(1, ship.speed / 12) * 0.78) *
    turnMultiplier *
    (0.65 + 0.35 * sailHealthFactor);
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

  for (const fort of COASTAL_FORTRESS_GEOM) {
    const dx = finalX - fort.x;
    const dz = finalZ - fort.z;
    const dist = Math.hypot(dx, dz);
    const minDist = fort.radius + 6.5;
    if (dist < minDist) {
      const nx = dist > 0.001 ? dx / dist : 0;
      const nz = dist > 0.001 ? dz / dist : 1;
      finalX = fort.x + nx * minDist;
      finalZ = fort.z + nz * minDist;
      ship.speed *= 0.5;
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
  if (ship.hull <= 0) {
    return { repaired: false, message: 'Ship is already sinking and cannot be patched!' };
  }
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

/** Consume one Grog & Fruit provision to restore captain HP during voyages */
export function consumeProvision(
  progression: ProgressionState,
  currentHp: number,
  maxHp: number,
): { healed: boolean; newHp: number; amount: number; message: string } {
  if (currentHp >= maxHp) {
    return { healed: false, newHp: currentHp, amount: 0, message: 'Already at full health.' };
  }
  if (progression.provisions <= 0) {
    return {
      healed: false,
      newHp: currentHp,
      amount: 0,
      message: 'Out of provisions! Restock at Tortuga Shipwright or harbor.',
    };
  }
  progression.provisions -= 1;
  const amount = Math.min(45, maxHp - currentHp);
  const newHp = Math.min(maxHp, currentHp + amount);
  return {
    healed: true,
    newHp,
    amount,
    message: `Restored +${amount} HP (${progression.provisions} provisions left).`,
  };
}

/** Push a sea vessel smoothly outside island shoals so AI ships never sail through land */
export function avoidIslandShoals(
  x: number,
  z: number,
  extraClearance = 10,
): { x: number; z: number; deflected: boolean } {
  let outX = x;
  let outZ = z;
  let deflected = false;
  for (const isl of ISLANDS) {
    const dx = outX - isl.x;
    const dz = outZ - isl.z;
    const dist = Math.hypot(dx, dz);
    const minDist = isl.radius + extraClearance;
    if (dist < minDist) {
      const nx = dist > 0.001 ? dx / dist : 0;
      const nz = dist > 0.001 ? dz / dist : 1;
      outX = isl.x + nx * minDist;
      outZ = isl.z + nz * minDist;
      deflected = true;
    }
  }
  for (const fort of COASTAL_FORTRESS_GEOM) {
    const dx = outX - fort.x;
    const dz = outZ - fort.z;
    const dist = Math.hypot(dx, dz);
    const minDist = fort.radius + extraClearance;
    if (dist < minDist) {
      const nx = dist > 0.001 ? dx / dist : 0;
      const nz = dist > 0.001 ? dz / dist : 1;
      outX = fort.x + nx * minDist;
      outZ = fort.z + nz * minDist;
      deflected = true;
    }
  }
  return { x: outX, z: outZ, deflected };
}

/** Identify the best island, hostile ship, ocean event, or sea monster inside the spyglass sight cone */
export function identifySpyglassTarget(
  originX: number,
  originZ: number,
  dirX: number,
  dirZ: number,
  enemyShipPos: { x: number; z: number; alive: boolean },
  serpentPos: { x: number; z: number; alive: boolean; active: boolean },
  extraTargets: Array<{ x: number; z: number; name: string; subtitle: string }> = [],
): { name: string; subtitle: string; distance: number } | null {
  const dirLen = Math.hypot(dirX, dirZ);
  if (dirLen < 0.001) return null;
  const fx = dirX / dirLen;
  const fz = dirZ / dirLen;

  const candidates: Array<{ x: number; z: number; name: string; subtitle: string; cone: number }> = ISLANDS.map(
    (isl) => ({
      x: isl.x,
      z: isl.z,
      name: isl.name,
      subtitle: `${isl.landmark} · ${isl.dangerLevel}`,
      cone: 0.935,
    }),
  );

  for (const extra of extraTargets) {
    candidates.push({
      x: extra.x,
      z: extra.z,
      name: extra.name,
      subtitle: extra.subtitle,
      cone: 0.952,
    });
  }

  if (enemyShipPos.alive) {
    candidates.push({
      x: enemyShipPos.x,
      z: enemyShipPos.z,
      name: 'The Crimson Reaver',
      subtitle: 'Hostile Marauder Warship',
      cone: 0.955,
    });
  }
  if (serpentPos.alive && serpentPos.active) {
    candidates.push({
      x: serpentPos.x,
      z: serpentPos.z,
      name: 'The Abyssal Serpent',
      subtitle: 'Sea Monster Leviathan',
      cone: 0.955,
    });
  } else if (serpentPos.alive) {
    candidates.push({
      x: ABYSSAL_LAIR.x,
      z: ABYSSAL_LAIR.z,
      name: 'Abyssal Trench',
      subtitle: 'Rumored Lair of The Abyssal Serpent',
      cone: 0.945,
    });
  }

  let best: { name: string; subtitle: string; distance: number; score: number } | null = null;
  for (const c of candidates) {
    const dx = c.x - originX;
    const dz = c.z - originZ;
    const dist = Math.hypot(dx, dz);
    if (dist < 22 || dist > 480) continue;
    const dot = (dx * fx + dz * fz) / dist;
    if (dot >= c.cone) {
      const score = dot - dist * 0.00004;
      if (!best || score > best.score) {
        best = { name: c.name, subtitle: c.subtitle, distance: Math.round(dist), score };
      }
    }
  }
  return best ? { name: best.name, subtitle: best.subtitle, distance: best.distance } : null;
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
  if (progression.treasures.some((t) => t.uid === uid)) {
    return {
      added: false,
      reason: 'This treasure has already been collected into your hold.',
    };
  }
  const { maxStorage } = getUpgradeStats(progression.upgrades, progression);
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
  if (
    (tier === 'gold_chest' || tier === 'ancient_relic' || tier === 'legendary_artifact') &&
    !progression.logbook.rareTreasuresLogged.includes(spec.name)
  ) {
    progression.logbook.rareTreasuresLogged.push(spec.name);
  }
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
  if (progression.society?.profile) {
    progression.society.profile.totalGoldEarned += goldEarned;
  }
  const lvl = awardXp(progression, xpEarned);
  evaluateSocietyAchievements(progression);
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

/** Unlock a Captain's Logbook achievement and any linked cosmetic reward */
export function unlockAchievement(
  progression: ProgressionState,
  id: AchievementId,
): { unlocked: boolean; title?: string; unlockedCosmetic?: string } {
  if (progression.logbook.unlockedAchievements.includes(id)) {
    return { unlocked: false };
  }
  progression.logbook.unlockedAchievements.push(id);
  const cfg = ACHIEVEMENTS.find((a) => a.id === id);
  let unlockedCosmetic: string | undefined;

  if (id === 'first_horizon') {
    awardXp(progression, 50);
  } else if (id === 'fleet_breaker') {
    awardXp(progression, 200);
  } else if (id === 'ghost_hunter') {
    unlockedCosmetic = 'figurehead_spectral';
  } else if (id === 'master_explorer') {
    unlockedCosmetic = 'outfit_admiral';
  } else if (id === 'monster_slayer') {
    unlockedCosmetic = 'flag_abyssal_crown';
  } else if (id === 'dread_admiral_bane') {
    unlockedCosmetic = 'flag_dread_admiral';
    if (!progression.upgrades.ownedIds.includes('figurehead_dread_sovereign')) {
      progression.upgrades.ownedIds.push('figurehead_dread_sovereign');
    }
  }

  if (unlockedCosmetic && !progression.upgrades.ownedIds.includes(unlockedCosmetic)) {
    progression.upgrades.ownedIds.push(unlockedCosmetic);
  }
  return {
    unlocked: true,
    title: cfg?.title ?? id,
    unlockedCosmetic,
  };
}

/** Record discovery of a hidden island landmark, grant its collectible + reward, and check exploration milestones */
export function recordSiteDiscovery(
  progression: ProgressionState,
  siteId: string,
): {
  discovered: boolean;
  siteName?: string;
  collectibleName?: string;
  rewardGold?: number;
  achievementTitle?: string;
  questCompleted?: string;
} {
  const site = ISLAND_SITES.find((s) => s.id === siteId);
  if (!site || progression.logbook.discoveredSiteIds.includes(siteId)) {
    return { discovered: false };
  }
  progression.logbook.discoveredSiteIds.push(siteId);
  if (!progression.logbook.collectiblesFound.includes(site.collectibleName)) {
    progression.logbook.collectiblesFound.push(site.collectibleName);
  }
  progression.gold += site.rewardGold;
  awardXp(progression, site.rewardXp);

  const qRes = advanceQuestProgress(progression, 'quest_uncharted_wonders', 1);
  let achievementTitle: string | undefined;
  if (progression.logbook.discoveredSiteIds.length >= 3) {
    const ach = unlockAchievement(progression, 'master_explorer');
    if (ach.unlocked) achievementTitle = ach.title;
  }

  return {
    discovered: true,
    siteName: site.name,
    collectibleName: site.collectibleName,
    rewardGold: site.rewardGold,
    achievementTitle,
    questCompleted: qRes.completedNow ? qRes.questTitle : undefined,
  };
}

/** Record salvaging a dynamic open-ocean shipwreck */
export function recordShipwreckSalvage(
  progression: ProgressionState,
  wreckName: string,
): { achievementTitle?: string; questCompleted?: string } {
  progression.logbook.discoveredShipwrecks += 1;
  if (!progression.logbook.shipwreckNames.includes(wreckName)) {
    progression.logbook.shipwreckNames.push(wreckName);
  }
  const qRes = advanceQuestProgress(progression, 'quest_uncharted_wonders', 1);
  const ach = unlockAchievement(progression, 'wreck_diver');
  return {
    achievementTitle: ach.unlocked ? ach.title : undefined,
    questCompleted: qRes.completedNow ? qRes.questTitle : undefined,
  };
}

/** Record a defeated enemy in the Captain's Logbook bestiary and check combat achievements */
export function recordEnemyDefeat(
  progression: ProgressionState,
  enemyId: EnemyBestiaryId,
): { achievementTitle?: string; unlockedCosmetic?: string } {
  progression.logbook.defeatedEnemies[enemyId] =
    (progression.logbook.defeatedEnemies[enemyId] ?? 0) + 1;

  if (enemyId === 'phantom_galleon') {
    const ach = unlockAchievement(progression, 'ghost_hunter');
    return { achievementTitle: ach.unlocked ? ach.title : undefined, unlockedCosmetic: ach.unlockedCosmetic };
  }
  if (enemyId === 'dread_admiral') {
    progression.stats.dreadAdmiralDefeated = true;
    const ach = unlockAchievement(progression, 'dread_admiral_bane');
    return { achievementTitle: ach.unlocked ? ach.title : undefined, unlockedCosmetic: ach.unlockedCosmetic };
  }
  if (enemyId === 'abyssal_serpent') {
    const ach = unlockAchievement(progression, 'monster_slayer');
    return { achievementTitle: ach.unlocked ? ach.title : undefined, unlockedCosmetic: ach.unlockedCosmetic };
  }
  const totalWarships = progression.stats.shipsSunk + progression.stats.shipsBoarded;
  if (totalWarships >= 3) {
    const ach = unlockAchievement(progression, 'fleet_breaker');
    if (ach.unlocked) {
      return { achievementTitle: ach.title };
    }
  }
  return {};
}

/** Trade cargo directly with The Golden Nautilus at sea (90% convenience payout) */
export function sellTreasuresAtSea(progression: ProgressionState): {
  soldCount: number;
  goldEarned: number;
  xpEarned: number;
  leveledUp: boolean;
  achievementTitle?: string;
} {
  if (progression.treasures.length === 0) {
    return { soldCount: 0, goldEarned: 0, xpEarned: 0, leveledUp: false };
  }
  const soldCount = progression.treasures.length;
  const { gold: goldEarned, xp: xpEarned } = computeAtSeaSaleValue(progression);
  progression.treasures = [];
  progression.gold += goldEarned;
  progression.logbook.merchantTrades += 1;
  const lvl = awardXp(progression, xpEarned);
  const ach = unlockAchievement(progression, 'merchant_friend');
  return {
    soldCount,
    goldEarned,
    xpEarned,
    leveledUp: lvl.leveledUp,
    achievementTitle: ach.unlocked ? ach.title : undefined,
  };
}

/** Complete active Tortuga courier delivery when hailing The Golden Nautilus */
export function completeDeliveryVoyage(progression: ProgressionState): {
  delivered: boolean;
  rewardGold?: number;
  questTitle?: string;
  achievementTitle?: string;
} {
  if (!progression.deliveryCargoActive) {
    return { delivered: false };
  }
  progression.deliveryCargoActive = false;
  progression.logbook.merchantTrades += 1;
  const ach = unlockAchievement(progression, 'merchant_friend');
  const qRes = advanceQuestProgress(progression, 'quest_merchant_delivery', 1);
  return {
    delivered: true,
    rewardGold: qRes.rewardGold ?? 240,
    questTitle: qRes.questTitle ?? 'Sea Courier: Merchant Rendezvous',
    achievementTitle: ach.unlocked ? ach.title : undefined,
  };
}

/** Advance a quest objective and grant rank-scaled completion rewards when target reached */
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
  state.accepted = true;
  state.progress = Math.min(cfg.targetCount, state.progress + delta);
  if (state.progress >= cfg.targetCount) {
    state.completed = true;
    state.claimed = true;
    const scaled = scaleVoyageReward(cfg.rewardGold, cfg.rewardXp, progression.level);
    progression.gold += scaled.gold;
    if (progression.society?.profile) {
      progression.society.profile.totalGoldEarned += scaled.gold;
      progression.society.profile.voyagesCompleted += 1;
      awardCrewXp(progression.society.crew, 45);
      // Faction-specific quest reputation rewards
      if (cfg.id === 'quest_free_sailors_smuggle') {
        adjustFactionReputation(progression, 'free_sailors', 22, 'Completed Smuggler Rum Run');
      } else if (cfg.id === 'quest_royal_navy_patrol') {
        adjustFactionReputation(progression, 'royal_navy', 24, 'Completed Crown Bounty Charter');
      } else if (cfg.id === 'quest_golden_trade_charter') {
        adjustFactionReputation(progression, 'golden_trade', 22, 'Completed Merchant Route Charter');
      } else if (cfg.id === 'quest_abyssal_relic_hunt' || cfg.id === 'quest_deep_sea_nightmare') {
        adjustFactionReputation(progression, 'abyssal_order', 24, `Completed ${cfg.title}`);
      }
    }
    const lvl = awardXp(progression, scaled.xp);
    if (cfg.rewardCosmetic && !progression.upgrades.ownedIds.includes(cfg.rewardCosmetic)) {
      progression.upgrades.ownedIds.push(cfg.rewardCosmetic);
    }
    const completedCount = Object.values(progression.quests).filter((q) => q.completed).length;
    if (completedCount >= 4) {
      unlockAchievement(progression, 'sea_legend');
    }
    evaluateSocietyAchievements(progression);
    const nextQuest = QUESTS.find((q) => !progression.quests[q.id]?.completed);
    if (nextQuest) {
      progression.quests[nextQuest.id].accepted = true;
      progression.activeQuestId = nextQuest.id;
    }
    return {
      completedNow: true,
      questTitle: cfg.title,
      rewardGold: scaled.gold,
      leveledUp: lvl.leveledUp,
    };
  }
  return { completedNow: false };
}

/** Serialize and parse localStorage save safely (Schema v3 with full V1/V2/V3 migration) */
export function serializeSaveData(
  progression: ProgressionState,
  ship: ShipPhysicsState,
): string {
  const payload: SaveDataV1 = {
    version: 3,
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

export function parseSaveDataWithRecovery(
  primaryRaw: string | null,
  backupRaw: string | null,
): {
  save: SaveDataV1 | null;
  recoveredFromBackup: boolean;
  corruptedPrimary: boolean;
} {
  const primary = parseSaveData(primaryRaw);
  if (primary) {
    return { save: primary, recoveredFromBackup: false, corruptedPrimary: false };
  }
  const corruptedPrimary = Boolean(primaryRaw && primaryRaw.trim().length > 0);
  const backup = parseSaveData(backupRaw);
  if (backup) {
    return { save: backup, recoveredFromBackup: true, corruptedPrimary };
  }
  return { save: null, recoveredFromBackup: false, corruptedPrimary };
}

export function parseSaveData(raw: string | null): SaveDataV1 | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<SaveDataV1>;
    if ((parsed.version !== 1 && parsed.version !== 2 && parsed.version !== 3) || !parsed.progression) return null;
    const base = createInitialProgression();
    const rawUpgrades = parsed.progression.upgrades;
    const ownedSet = new Set<string>([
      ...base.upgrades.ownedIds,
      ...(Array.isArray(rawUpgrades?.ownedIds) ? rawUpgrades.ownedIds : []),
    ]);
    const ownedShipSet = new Set(
      [
        ...base.upgrades.ownedShipClasses,
        ...(Array.isArray(rawUpgrades?.ownedShipClasses) ? rawUpgrades.ownedShipClasses : []),
      ],
    );
    const rawLog = parsed.progression.logbook;

    // Sanitize & migrate V5 Society state safely from any V1-V5 save
    const baseSoc = createInitialSocietyState();
    const rawSoc = parsed.progression.society;
    const mergedRep = { ...baseSoc.reputation };
    if (rawSoc?.reputation) {
      for (const fId of FACTION_ORDER) {
        const val = rawSoc.reputation[fId];
        if (typeof val === 'number' && Number.isFinite(val)) {
          mergedRep[fId] = Math.max(-100, Math.min(100, Math.round(val)));
        }
      }
    }
    const mergedMarkets = { ...baseSoc.portMarkets };
    if (rawSoc?.portMarkets) {
      for (const pId of PORT_ORDER) {
        const rm = rawSoc.portMarkets[pId];
        if (!rm) continue;
        const stock = { ...baseSoc.portMarkets[pId].stock };
        const pressure = { ...baseSoc.portMarkets[pId].recentPressure };
        for (const gId of TRADE_GOOD_ORDER) {
          if (typeof rm.stock?.[gId] === 'number' && Number.isFinite(rm.stock[gId])) {
            stock[gId] = Math.max(0, Math.min(60, Math.floor(rm.stock[gId])));
          }
          if (typeof rm.recentPressure?.[gId] === 'number' && Number.isFinite(rm.recentPressure[gId])) {
            pressure[gId] = Math.max(-0.25, Math.min(0.25, rm.recentPressure[gId]));
          }
        }
        mergedMarkets[pId] = { portId: pId, stock, recentPressure: pressure };
      }
    }
    const sanitizedCargo = Array.isArray(rawSoc?.cargoHold)
      ? rawSoc.cargoHold
          .filter(
            (c) =>
              c &&
              TRADE_GOOD_ORDER.includes(c.goodId) &&
              typeof c.qty === 'number' &&
              Number.isFinite(c.qty) &&
              c.qty > 0,
          )
          .map((c) => ({
            goodId: c.goodId,
            qty: Math.floor(c.qty),
            avgCost: Math.max(1, Math.round(Number.isFinite(c.avgCost) ? c.avgCost : 20)),
          }))
      : [];

    const sanitizedCrew = Array.isArray(rawSoc?.crew)
      ? rawSoc.crew.filter((m) => m && typeof m.id === 'string' && typeof m.name === 'string')
      : [];
    const hiredIds = new Set(sanitizedCrew.map((c) => c.id));
    const sanitizedRecruits = Array.isArray(rawSoc?.recruitPool)
      ? rawSoc.recruitPool.filter((m) => m && typeof m.id === 'string' && !hiredIds.has(m.id))
      : baseSoc.recruitPool.filter((m) => !hiredIds.has(m.id));

    const mergedSociety = {
      ...baseSoc,
      ...(rawSoc ?? {}),
      reputation: mergedRep,
      notoriety:
        typeof rawSoc?.notoriety === 'number' && Number.isFinite(rawSoc.notoriety)
          ? Math.max(0, Math.min(100, Math.round(rawSoc.notoriety)))
          : baseSoc.notoriety,
      playerBounty:
        typeof rawSoc?.playerBounty === 'number' && Number.isFinite(rawSoc.playerBounty)
          ? Math.max(0, Math.round(rawSoc.playerBounty))
          : baseSoc.playerBounty,
      knownCrimes: Array.isArray(rawSoc?.knownCrimes)
        ? rawSoc.knownCrimes.filter((c): c is string => typeof c === 'string').slice(0, 6)
        : [],
      cargoHold: sanitizedCargo,
      cargoCapacityBase:
        typeof rawSoc?.cargoCapacityBase === 'number' && rawSoc.cargoCapacityBase >= 8
          ? Math.floor(rawSoc.cargoCapacityBase)
          : baseSoc.cargoCapacityBase,
      portMarkets: mergedMarkets,
      discoveredRoutes: Array.isArray(rawSoc?.discoveredRoutes)
        ? rawSoc.discoveredRoutes.filter((r): r is string => typeof r === 'string')
        : [],
      bounties: {
        ...baseSoc.bounties,
        ...(rawSoc?.bounties ?? {}),
      },
      activeBountyId: typeof rawSoc?.activeBountyId === 'string' ? rawSoc.activeBountyId : null,
      crew: sanitizedCrew,
      recruitPool: sanitizedRecruits,
      activeWorldEvent: rawSoc?.activeWorldEvent ?? baseSoc.activeWorldEvent,
      profile: {
        ...baseSoc.profile,
        ...(rawSoc?.profile ?? {}),
        captainName:
          typeof rawSoc?.profile?.captainName === 'string' && rawSoc.profile.captainName.trim().length >= 2
            ? rawSoc.profile.captainName.trim().slice(0, 28)
            : baseSoc.profile.captainName,
      },
    };

    const merged: ProgressionState = {
      ...base,
      ...parsed.progression,
      gold:
        typeof parsed.progression.gold === 'number' && Number.isFinite(parsed.progression.gold)
          ? Math.max(0, Math.round(parsed.progression.gold))
          : base.gold,
      chainShot:
        typeof parsed.progression.chainShot === 'number'
          ? parsed.progression.chainShot
          : base.chainShot,
      incendiaryShot:
        typeof parsed.progression.incendiaryShot === 'number'
          ? parsed.progression.incendiaryShot
          : base.incendiaryShot,
      heavyShot:
        typeof parsed.progression.heavyShot === 'number'
          ? parsed.progression.heavyShot
          : base.heavyShot,
      selectedAmmo: parsed.progression.selectedAmmo ?? base.selectedAmmo,
      provisions:
        typeof parsed.progression.provisions === 'number'
          ? parsed.progression.provisions
          : base.provisions,
      deliveryCargoActive:
        typeof parsed.progression.deliveryCargoActive === 'boolean'
          ? parsed.progression.deliveryCargoActive
          : false,
      upgrades: {
        ...base.upgrades,
        ...(rawUpgrades ?? {}),
        shipClass: rawUpgrades?.shipClass ?? base.upgrades.shipClass,
        ownedShipClasses: Array.from(ownedShipSet),
        figurehead: rawUpgrades?.figurehead ?? base.upgrades.figurehead,
        outfit: rawUpgrades?.outfit ?? base.upgrades.outfit,
        ownedIds: Array.from(ownedSet),
      },
      logbook: {
        ...base.logbook,
        ...(rawLog ?? {}),
        discoveredSiteIds: Array.isArray(rawLog?.discoveredSiteIds) ? rawLog.discoveredSiteIds : [],
        shipwreckNames: Array.isArray(rawLog?.shipwreckNames) ? rawLog.shipwreckNames : [],
        collectiblesFound: Array.isArray(rawLog?.collectiblesFound) ? rawLog.collectiblesFound : [],
        rareTreasuresLogged: Array.isArray(rawLog?.rareTreasuresLogged) ? rawLog.rareTreasuresLogged : [],
        unlockedAchievements: Array.isArray(rawLog?.unlockedAchievements) ? rawLog.unlockedAchievements : [],
        defeatedEnemies: {
          ...base.logbook.defeatedEnemies,
          ...(rawLog?.defeatedEnemies ?? {}),
        },
      },
      stats: {
        ...base.stats,
        ...(parsed.progression.stats ?? {}),
      },
      quests: {
        ...base.quests,
        ...(parsed.progression.quests ?? {}),
      },
      society: mergedSociety,
      frontier: (() => {
        const baseF = createInitialFrontierState();
        const rawF = parsed.progression.frontier;
        return {
          ...baseF,
          ...(rawF ?? {}),
          unlockedRegions: Array.isArray(rawF?.unlockedRegions)
            ? Array.from(new Set([...baseF.unlockedRegions, ...rawF.unlockedRegions]))
            : baseF.unlockedRegions,
          discoveredRegions: Array.isArray(rawF?.discoveredRegions)
            ? Array.from(new Set([...baseF.discoveredRegions, ...rawF.discoveredRegions]))
            : baseF.discoveredRegions,
          ownedDivingGear: Array.isArray(rawF?.ownedDivingGear) ? rawF.ownedDivingGear : [],
          discoveredUnderwaterSites: Array.isArray(rawF?.discoveredUnderwaterSites)
            ? rawF.discoveredUnderwaterSites
            : [],
          collectedUnderwaterRelicIds: Array.isArray(rawF?.collectedUnderwaterRelicIds)
            ? rawF.collectedUnderwaterRelicIds
            : [],
          discoveryTimestamps:
            rawF?.discoveryTimestamps && typeof rawF.discoveryTimestamps === 'object'
              ? { ...baseF.discoveryTimestamps, ...rawF.discoveryTimestamps }
              : baseF.discoveryTimestamps,
          verdantRunesActivated: Array.isArray(rawF?.verdantRunesActivated)
            ? rawF.verdantRunesActivated
            : [],
          verdantPuzzleSolved: Boolean(rawF?.verdantPuzzleSolved),
          verdantGuardianDefeated: Boolean(rawF?.verdantGuardianDefeated),
          abyssalGuardianDefeated: Boolean(rawF?.abyssalGuardianDefeated),
          harvestedMineralNodeIds: Array.isArray(rawF?.harvestedMineralNodeIds)
            ? rawF.harvestedMineralNodeIds
            : [],
          fishCaughtCount:
            typeof rawF?.fishCaughtCount === 'number' && Number.isFinite(rawF.fishCaughtCount)
              ? Math.max(0, Math.floor(rawF.fishCaughtCount))
              : 0,
          volcanicMineralsHarvested:
            typeof rawF?.volcanicMineralsHarvested === 'number' &&
            Number.isFinite(rawF.volcanicMineralsHarvested)
              ? Math.max(0, Math.floor(rawF.volcanicMineralsHarvested))
              : 0,
          claimedRegionRewardIds: Array.isArray(rawF?.claimedRegionRewardIds)
            ? rawF.claimedRegionRewardIds
            : [],
        };
      })(),
      campaign: sanitizeCampaignState(parsed.progression.campaign),
      livingWorld: (() => sanitizeLivingWorldState(parsed.progression.livingWorld))(),
      meridian: sanitizeMeridianState(parsed.progression.meridian),
      endgame: sanitizeEndgameState(
        parsed.progression.endgame,
        parsed.progression.livingWorld?.worldDay ?? 1,
      ),
      fleet: sanitizeFleetState(parsed.progression.fleet),
      abyss: sanitizeAbyssState(parsed.progression.abyss),
      sevenSeas: sanitizeSevenSeasState(parsed.progression.sevenSeas),
      veilOfStars: sanitizeVeilState(parsed.progression.veilOfStars),
      adventures: sanitizeAdventureState(parsed.progression.adventures),
      worldSim: (() => {
        const ws = sanitizeWorldSimulationState(parsed.progression.worldSim);
        const savedAtMs =
          typeof parsed.savedAt === 'number' && Number.isFinite(parsed.savedAt)
            ? parsed.savedAt
            : Date.now();
        applyBoundedOfflineCatchUp(ws, savedAtMs);
        return ws;
      })(),
      infiniteVoyages: sanitizeInfiniteVoyageState(parsed.progression.infiniteVoyages),
    };
    evaluateRegionUnlocks(merged);
    const rawShip = parsed.shipPos;
    const safeShipPos = {
      x:
        typeof rawShip?.x === 'number' && Number.isFinite(rawShip.x)
          ? Math.max(-2200, Math.min(2200, rawShip.x))
          : 16.5,
      z:
        typeof rawShip?.z === 'number' && Number.isFinite(rawShip.z)
          ? Math.max(-2200, Math.min(2200, rawShip.z))
          : 31.5,
      heading:
        typeof rawShip?.heading === 'number' && Number.isFinite(rawShip.heading)
          ? rawShip.heading
          : 0.72,
      hull:
        typeof rawShip?.hull === 'number' && Number.isFinite(rawShip.hull)
          ? Math.max(10, Math.min(500, Math.round(rawShip.hull)))
          : 100,
    };

    return {
      version: 3,
      savedAt: typeof parsed.savedAt === 'number' && Number.isFinite(parsed.savedAt) ? parsed.savedAt : Date.now(),
      progression: merged,
      shipPos: safeShipPos,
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
  for (const fort of COASTAL_FORTRESS_GEOM) {
    if (Math.hypot(x - fort.x, z - fort.z) <= fort.radius + 48) {
      return fort.name;
    }
  }
  const { island, distance } = getNearestIsland(x, z);
  if (distance <= island.radius + 32) {
    return island.name;
  }
  const abyssBiome = getAbyssBiomeAt(x, z);
  if (abyssBiome) {
    return abyssBiome.name;
  }
  if (Math.hypot(x - 135, z - 255) < 95) {
    return 'Abyssal Trench';
  }
  const regionId = getRegionAtCoord(x, z);
  if (regionId === 'sunken_kingdom') {
    const nearestUw = UNDERWATER_SITES.reduce((best, s) =>
      Math.hypot(x - s.x, z - s.z) < Math.hypot(x - best.x, z - best.z) ? s : best,
    );
    if (Math.hypot(x - nearestUw.x, z - nearestUw.z) < 42) {
      return nearestUw.name;
    }
    return 'The Sunken Kingdom';
  }
  if (regionId !== 'core_archipelago') {
    return WORLD_REGIONS[regionId].name;
  }
  return 'Open Ocean';
}

export function getIslandById(id: IslandId): IslandConfig {
  return ISLANDS.find((i) => i.id === id) ?? ISLANDS[0];
}

/** Return world target coordinates for the currently tracked quest so the compass can guide players */
export function getQuestTargetCoord(
  activeQuestId: string,
  progression: ProgressionState,
  enemyShipPos: { x: number; z: number; alive: boolean },
  extraCoords?: {
    merchantPos?: { x: number; z: number; active: boolean };
    shipwreckPos?: { x: number; z: number; looted: boolean } | null;
    dreadAdmiralPos?: { x: number; z: number; alive: boolean } | null;
  },
): { x: number; z: number; label: string } | null {
  const state = progression.quests[activeQuestId];
  if (state?.completed) return null;

  if (activeQuestId === 'quest_first_voyage') {
    const isl = getIslandById('skull_island');
    return { x: isl.x, z: isl.z, label: isl.name };
  }
  if (activeQuestId === 'quest_buried_secrets') {
    const nextSpot = TREASURE_SPOTS.find((s) => !progression.dugSpotIds.includes(s.id));
    if (nextSpot) {
      return { x: nextSpot.x, z: nextSpot.z, label: nextSpot.landmarkHint };
    }
    const isl = getIslandById('skull_island');
    return { x: isl.x, z: isl.z, label: isl.name };
  }
  if (activeQuestId === 'quest_merchant_delivery') {
    if (extraCoords?.merchantPos?.active) {
      return {
        x: extraCoords.merchantPos.x,
        z: extraCoords.merchantPos.z,
        label: 'The Golden Nautilus',
      };
    }
    return { x: 65, z: 115, label: 'Central Sea Trade Lane' };
  }
  if (activeQuestId === 'quest_uncharted_wonders') {
    const nextSite = ISLAND_SITES.find((s) => !progression.logbook.discoveredSiteIds.includes(s.id));
    if (nextSite) {
      return { x: nextSite.x, z: nextSite.z, label: nextSite.name };
    }
    if (extraCoords?.shipwreckPos && !extraCoords.shipwreckPos.looted) {
      return { x: extraCoords.shipwreckPos.x, z: extraCoords.shipwreckPos.z, label: 'Sunken Shipwreck' };
    }
    const isl = getIslandById('skull_island');
    return { x: isl.x, z: isl.z, label: isl.name };
  }
  if (activeQuestId === 'quest_skeleton_trouble') {
    const isl = getIslandById('forgotten_fortress');
    return { x: isl.x, z: isl.z, label: isl.name };
  }
  if (activeQuestId === 'quest_pirate_hunter' || activeQuestId === 'quest_fleet_breaker') {
    if (enemyShipPos.alive) {
      return { x: enemyShipPos.x, z: enemyShipPos.z, label: 'Hostile Pirate Fleet' };
    }
    return { x: 10, z: 165, label: 'Central Sea War Lanes' };
  }
  if (activeQuestId === 'quest_dread_admiral') {
    if (extraCoords?.dreadAdmiralPos?.alive) {
      return {
        x: extraCoords.dreadAdmiralPos.x,
        z: extraCoords.dreadAdmiralPos.z,
        label: 'The Sovereign Doom',
      };
    }
    return { x: -118, z: 245, label: 'Outer Western War Lanes' };
  }
  if (activeQuestId === 'quest_deep_sea_nightmare') {
    return { x: ABYSSAL_LAIR.x, z: ABYSSAL_LAIR.z, label: 'Abyssal Trench' };
  }
  if (activeQuestId === 'quest_free_sailors_smuggle' || activeQuestId === 'quest_golden_trade_charter') {
    const isl = getIslandById('skull_island');
    return { x: isl.x, z: isl.z, label: 'Golden Cove Post (Skull Island)' };
  }
  if (activeQuestId === 'quest_royal_navy_patrol') {
    const isl = getIslandById('forgotten_fortress');
    return { x: isl.x, z: isl.z, label: 'Ironwall Port / Bounty Waters' };
  }
  if (activeQuestId === 'quest_abyssal_relic_hunt') {
    const isl = getIslandById('misty_island');
    return { x: isl.x, z: isl.z, label: 'Veiled Sanctum (Misty Island)' };
  }
  // V6 Frontier Quest Guidance
  if (activeQuestId === 'quest_lost_cartographer') {
    const nextSh = (['palm_haven', 'skull_reach', 'verdant_ruins', 'whispering_cove'] as IslandId[]).find(
      (id) => !progression.discoveredIslands.includes(id),
    );
    const isl = getIslandById(nextSh ?? 'palm_haven');
    return { x: isl.x, z: isl.z, label: isl.name };
  }
  if (activeQuestId === 'quest_crown_of_the_sea') {
    const isl = getIslandById('crownfall');
    return { x: isl.x, z: isl.z, label: 'Crownfall Capital' };
  }
  if (activeQuestId === 'quest_drowned_kingdom' || activeQuestId === 'quest_whispers_below') {
    const nextUw = UNDERWATER_SITES.find(
      (s) => !progression.frontier.discoveredUnderwaterSites.includes(s.id),
    );
    const target = nextUw ?? UNDERWATER_SITES[0];
    return { x: target.x, z: target.z, label: `${target.name} (Dive)` };
  }
  if (activeQuestId === 'quest_fire_beneath_waves') {
    const isl = getIslandById('ashen_frontier');
    return { x: isl.x, z: isl.z, label: 'Ashen Caldera' };
  }
  if (activeQuestId === 'quest_abyssal_guardian') {
    return { x: 335, z: 530, label: 'The Deep Trench (Abyssal Guardian)' };
  }
  if (activeQuestId === 'quest_beyond_known_map' || activeQuestId === 'quest_legend_endless_horizon') {
    const isl = getIslandById('new_haven');
    return { x: isl.x, z: isl.z, label: 'New Haven · The Far Meridian' };
  }
  if (activeQuestId === 'quest_lighthouse_keepers') {
    const isl = getIslandById('stormglass_island');
    return { x: isl.x, z: isl.z, label: 'Stormglass Island Lighthouse' };
  }
  if (activeQuestId === 'quest_frozen_cargo' || activeQuestId === 'quest_legend_golden_fleet') {
    const isl = getIslandById('frostbound_coast');
    return { x: isl.x, z: isl.z, label: 'The Frostbound Coast' };
  }
  if (activeQuestId === 'quest_sunken_frontier' || activeQuestId === 'quest_last_navigator' || activeQuestId === 'quest_legend_heart_deep') {
    return { x: 255, z: 1080, label: 'The Sunken Frontier Basin' };
  }
  if (activeQuestId === 'quest_final_meridian') {
    const isl = getIslandById('last_horizon');
    return { x: isl.x, z: isl.z, label: 'The Last Horizon Observatory' };
  }
  if (activeQuestId === 'quest_legend_black_tide') {
    const isl = getIslandById('misty_island');
    return { x: isl.x, z: isl.z, label: 'Mist Corridor · Phantom Galleon' };
  }
  if (activeQuestId === 'quest_legend_admiral_stand') {
    return { x: -140, z: 230, label: 'Outer Western War Lanes' };
  }
  return null;
}
