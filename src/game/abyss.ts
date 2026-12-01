import { getDivingStats } from './frontier';
import type {
  AbyssBiomeId,
  AbyssBiomeSpec,
  AbyssBossId,
  AbyssBossRuntime,
  AbyssBossSpec,
  AbyssEquipmentId,
  AbyssEquipmentSpec,
  AbyssExpeditionId,
  AbyssExpeditionProgress,
  AbyssExpeditionSpec,
  AbyssHudSummary,
  AbyssPuzzleId,
  AbyssPuzzleSpec,
  AbyssState,
  AirPocketSpec,
  ComputedAbyssDiveStats,
  CoralHazardSpec,
  DepthZoneId,
  DivingBellStationSpec,
  DivingSuitTier,
  MarineCreatureRuntime,
  MarineSpeciesId,
  MarineSpeciesSpec,
  SalvageNodeSpec,
  ShipwreckId,
  ShipwreckSpec,
  SonarPingResult,
  SubmergedArchiveSpec,
  ThermalVentSpec,
  UnderwaterCurrentZone,
} from './abyssTypes';
import type { ProgressionState } from './types';

/* ======================== 1. FIVE ENDLESS ABYSS BIOMES ======================== */

export const ABYSS_BIOMES: Record<AbyssBiomeId, AbyssBiomeSpec> = {
  coral_veil: {
    id: 'coral_veil',
    name: 'The Coral Veil',
    subtitle: 'Sunlit Reef Terrace & Shallow Wreck Shelf',
    difficulty: 'Beginner',
    centerX: 155,
    centerZ: 355,
    radius: 74,
    floorDepth: -13,
    depthZone: 'shallow',
    recommendedSuit: 'basic',
    fogHex: 0x0d556b,
    ambientHex: 0x55d4e6,
    accentHex: '#38e8d8',
    baseVisibility: 38,
    darkRegion: false,
    description:
      'Radiant coral arches, swaying sea fans, sunlit limestone tunnels, and schools of reef fish sheltering shallow merchant wreckage.',
    rewardGold: 150,
    rewardXp: 120,
  },
  sunken_gardens: {
    id: 'sunken_gardens',
    name: 'The Sunken Gardens',
    subtitle: 'Overgrown First Dynasty Temple Precinct',
    difficulty: 'Intermediate',
    centerX: 250,
    centerZ: 450,
    radius: 82,
    floorDepth: -21,
    depthZone: 'mid',
    recommendedSuit: 'advanced',
    fogHex: 0x083b50,
    ambientHex: 0x2ec4b6,
    accentHex: '#4ade80',
    baseVisibility: 30,
    darkRegion: false,
    description:
      'Submerged First Dynasty stone colonnades threaded with bioluminescent kelp, ancient seal pedestals, and hidden vaulted passages.',
    rewardGold: 220,
    rewardXp: 185,
  },
  blackwater_trench: {
    id: 'blackwater_trench',
    name: 'The Blackwater Trench',
    subtitle: 'Lightless Abyssal Chasm & Hydrothermal Rift',
    difficulty: 'Advanced',
    centerX: 385,
    centerZ: 555,
    radius: 78,
    floorDepth: -33,
    depthZone: 'deep',
    recommendedSuit: 'deep_sea',
    fogHex: 0x031120,
    ambientHex: 0x164e63,
    accentHex: '#38bdf8',
    baseVisibility: 14,
    darkRegion: true,
    description:
      'Sheer basalt trench walls plunging into near-total darkness, scarred by erupting thermal vents, violent currents, and stalking abyssal hunters.',
    rewardGold: 320,
    rewardXp: 260,
  },
  leviathan_graveyard: {
    id: 'leviathan_graveyard',
    name: 'The Leviathan Graveyard',
    subtitle: 'Colossal Bone Basin & Lost Warship Hulls',
    difficulty: 'Advanced',
    centerX: 125,
    centerZ: 565,
    radius: 82,
    floorDepth: -36,
    depthZone: 'deep',
    recommendedSuit: 'deep_sea',
    fogHex: 0x061b29,
    ambientHex: 0x3b8ea5,
    accentHex: '#a5f3fc',
    baseVisibility: 20,
    darkRegion: true,
    description:
      'A haunting basin where towering leviathan ribcages arch above shattered warships of the Silent Fleet and rare deep ambergris deposits.',
    rewardGold: 360,
    rewardXp: 295,
  },
  drowned_cathedral: {
    id: 'drowned_cathedral',
    name: 'The Drowned Cathedral',
    subtitle: 'Submerged First Dynasty Citadel & Vaults',
    difficulty: 'Legendary',
    centerX: 265,
    centerZ: 675,
    radius: 86,
    floorDepth: -45,
    depthZone: 'abyssal',
    recommendedSuit: 'exploration',
    fogHex: 0x041226,
    ambientHex: 0x22d3ee,
    accentHex: '#fbbf24',
    baseVisibility: 18,
    darkRegion: true,
    description:
      'The crown jewel of the First Dynasty beneath the waves: vaulted cathedral naves, celestial dials, crystal power conduits, and the sealed Heart of the Abyss archives.',
    rewardGold: 520,
    rewardXp: 420,
  },
};

export const ABYSS_BIOME_ORDER: AbyssBiomeId[] = [
  'coral_veil',
  'sunken_gardens',
  'blackwater_trench',
  'leviathan_graveyard',
  'drowned_cathedral',
];

export function getDepthZoneInfo(depthMeters: number): { zone: DepthZoneId; label: string } {
  if (depthMeters >= 37) return { zone: 'abyssal', label: 'Abyssal Depth' };
  if (depthMeters >= 26) return { zone: 'deep', label: 'Deep Water' };
  if (depthMeters >= 15) return { zone: 'mid', label: 'Mid Depth' };
  return { zone: 'shallow', label: 'Shallow Water' };
}

export function getAbyssBiomeAt(x: number, z: number): AbyssBiomeSpec | null {
  let matched: AbyssBiomeSpec | null = null;
  let bestScore = Infinity;
  for (const id of ABYSS_BIOME_ORDER) {
    const b = ABYSS_BIOMES[id];
    const d = Math.hypot(x - b.centerX, z - b.centerZ);
    if (d <= b.radius) {
      const normalized = d / b.radius;
      if (normalized < bestScore) {
        bestScore = normalized;
        matched = b;
      }
    }
  }
  return matched;
}

/** Smooth continuous seabed relief for all 5 Endless Abyss biomes (negative Y meters) */
export function getAbyssSeabedDepthAt(x: number, z: number): number | null {
  let deepestOffset = 0;
  let inAny = false;
  let targetFloor = -14.5;

  for (const id of ABYSS_BIOME_ORDER) {
    const b = ABYSS_BIOMES[id];
    const d = Math.hypot(x - b.centerX, z - b.centerZ);
    const outerRadius = b.radius + 32;
    if (d < outerRadius) {
      inAny = true;
      const t = Math.max(0, 1 - d / outerRadius);
      // Smooth plateau inside inner 68% of biome so structures and wrecks sit flush
      const plateau = Math.min(1, t / 0.34);
      const smooth = plateau * plateau * (3 - 2 * plateau);
      const desired = -14.5 + (b.floorDepth - -14.5) * smooth;
      if (b.id === 'coral_veil') {
        targetFloor = Math.max(targetFloor, desired);
      } else if (desired < targetFloor + deepestOffset) {
        deepestOffset = desired - targetFloor;
      }
    }
  }

  if (!inAny) return null;
  const microWave = Math.sin(x * 0.055) * 0.45 + Math.cos(z * 0.055) * 0.45;
  return Math.max(-47.5, Math.min(-9.5, targetFloor + deepestOffset + microWave));
}

/* ======================== 2. DIVING SUITS & 8 FUNCTIONAL EQUIPMENT ITEMS ======================== */

export const DIVING_SUIT_ORDER: DivingSuitTier[] = [
  'basic',
  'advanced',
  'deep_sea',
  'exploration',
];

export const ABYSS_EQUIPMENT_CATALOG: AbyssEquipmentSpec[] = [
  {
    id: 'suit_basic',
    name: 'Basic Diving Suit',
    category: 'suit',
    suitTier: 'basic',
    safeDepthMeters: 18,
    cost: 0,
    minLevel: 1,
    oxygenBonus: 20,
    drainMultiplier: 0.94,
    swimSpeedBonus: 0.06,
    pressureResist: 0.1,
    currentResist: 0.08,
    visibilityBonus: 4,
    sonarRange: 0,
    salvageYieldBonus: 0,
    description: 'Standard weighted canvas diving rig issued for Coral Veil reef surveys.',
    effectSummary: 'Safe to 18m · +20 O2 · +6% Swim Speed',
  },
  {
    id: 'suit_advanced',
    name: 'Advanced Diving Suit',
    category: 'suit',
    suitTier: 'advanced',
    safeDepthMeters: 28,
    cost: 280,
    minLevel: 1,
    oxygenBonus: 45,
    drainMultiplier: 0.84,
    swimSpeedBonus: 0.16,
    pressureResist: 0.3,
    currentResist: 0.2,
    visibilityBonus: 8,
    sonarRange: 0,
    salvageYieldBonus: 0.08,
    description: 'Riveted bronze-collar pressure suit rated for the Sunken Gardens and mid-depth temples.',
    effectSummary: 'Safe to 28m · +45 O2 · -16% O2 Drain · +16% Swim',
  },
  {
    id: 'suit_deep_sea',
    name: 'Deep Sea Suit',
    category: 'suit',
    suitTier: 'deep_sea',
    safeDepthMeters: 39,
    cost: 540,
    minLevel: 2,
    oxygenBonus: 75,
    drainMultiplier: 0.74,
    swimSpeedBonus: 0.24,
    pressureResist: 0.55,
    currentResist: 0.35,
    visibilityBonus: 12,
    sonarRange: 0,
    salvageYieldBonus: 0.15,
    description: 'Heavy articulated steel-and-brass shell built for the crushing Blackwater Trench and Leviathan Graveyard.',
    effectSummary: 'Safe to 39m · +75 O2 · -26% O2 Drain · 55% Pressure Armor',
  },
  {
    id: 'suit_exploration',
    name: 'Abyssal Exploration Suit',
    category: 'suit',
    suitTier: 'exploration',
    safeDepthMeters: 54,
    cost: 880,
    minLevel: 3,
    oxygenBonus: 110,
    drainMultiplier: 0.64,
    swimSpeedBonus: 0.32,
    pressureResist: 0.78,
    currentResist: 0.5,
    visibilityBonus: 18,
    sonarRange: 0,
    salvageYieldBonus: 0.25,
    description: 'Masterwork stormglass-sealed diving armor engineered from First Dynasty schematics for The Drowned Cathedral.',
    effectSummary: 'Safe to 54m · +110 O2 · -36% O2 Drain · 78% Pressure & Heat Armor',
  },
  {
    id: 'oxygen_tank_mk2',
    name: 'Twin Pressurized Oxygen Tank',
    category: 'support',
    cost: 220,
    minLevel: 1,
    oxygenBonus: 95,
    drainMultiplier: 0.78,
    swimSpeedBonus: 0,
    pressureResist: 0.08,
    currentResist: 0,
    visibilityBonus: 0,
    sonarRange: 0,
    salvageYieldBonus: 0,
    description: 'High-pressure twin copper cylinders with balanced regulator valve for extended abyssal dives.',
    effectSummary: '+95 Max Oxygen · -22% Oxygen Consumption',
  },
  {
    id: 'underwater_lantern',
    name: 'Bioluminescent Underwater Lantern',
    category: 'support',
    cost: 190,
    minLevel: 1,
    oxygenBonus: 0,
    drainMultiplier: 1.0,
    swimSpeedBonus: 0,
    pressureResist: 0,
    currentResist: 0,
    visibilityBonus: 32,
    sonarRange: 0,
    salvageYieldBonus: 0,
    description: 'Phosphor-crystal dive lamp that pierces Blackwater Trench pitch darkness and draws curious deep wildlife.',
    effectSummary: '+32m Underwater Visibility · Pierces Dark Biomes',
  },
  {
    id: 'sonar_device',
    name: 'Acoustic Sonar Pulse Device',
    category: 'tool',
    cost: 260,
    minLevel: 1,
    oxygenBonus: 0,
    drainMultiplier: 1.0,
    swimSpeedBonus: 0,
    pressureResist: 0,
    currentResist: 0,
    visibilityBonus: 4,
    sonarRange: 250,
    salvageYieldBonus: 0,
    description: 'Brass hydrophone emitter. Press [X] underwater to ping bearing, depth & distance to shipwrecks, salvage, vents, or bosses.',
    effectSummary: 'Unlocks [X] Sonar Pulse (250m range)',
  },
  {
    id: 'reinforced_boots',
    name: 'Reinforced Weighted Diving Boots',
    category: 'support',
    cost: 210,
    minLevel: 1,
    oxygenBonus: 0,
    drainMultiplier: 1.0,
    swimSpeedBonus: 0.08,
    pressureResist: 0.1,
    currentResist: 0.65,
    visibilityBonus: 0,
    sonarRange: 0,
    salvageYieldBonus: 0,
    description: 'Lead-soled articulated dive boots that cut underwater current drift by 65% and stabilize seabed movement.',
    effectSummary: '+65% Current Resistance · +8% Swim Control',
  },
  {
    id: 'salvage_tool',
    name: 'Hydraulic Salvage Cutter & Drill',
    category: 'tool',
    cost: 300,
    minLevel: 1,
    oxygenBonus: 0,
    drainMultiplier: 1.0,
    swimSpeedBonus: 0,
    pressureResist: 0,
    currentResist: 0,
    visibilityBonus: 0,
    sonarRange: 0,
    salvageYieldBonus: 0.35,
    description: 'Pry sealed shipwreck strongboxes and mine dense abyssal ore veins for +35% bonus gold & material yield.',
    effectSummary: 'Unlocks Deep Sea Mining · +35% Salvage Gold Yield',
  },
  {
    id: 'underwater_comms',
    name: 'Acoustic Diving Bell Relay',
    category: 'tool',
    cost: 290,
    minLevel: 2,
    oxygenBonus: 15,
    drainMultiplier: 0.96,
    swimSpeedBonus: 0,
    pressureResist: 0,
    currentResist: 0,
    visibilityBonus: 0,
    sonarRange: 140,
    salvageYieldBonus: 0,
    description: 'Subsea acoustic transceiver enabling emergency Diving Bell recall, fast-surface ascent, and expedition telemetry.',
    effectSummary: 'Enables Diving Bell Recall & Remote Surface Extraction',
  },
  {
    id: 'artifact_detector',
    name: 'Ancient Artifact Resonator',
    category: 'tool',
    cost: 360,
    minLevel: 2,
    oxygenBonus: 0,
    drainMultiplier: 1.0,
    swimSpeedBonus: 0.04,
    pressureResist: 0,
    currentResist: 0,
    visibilityBonus: 8,
    sonarRange: 220,
    salvageYieldBonus: 0.15,
    description: 'Tuned First Dynasty crystal fork that resonates near Ancient Relics, Sealed Puzzles, and Submerged Archives.',
    effectSummary: '220m Ancient Relic & Puzzle Detection · +15% Relic Value',
  },
];

export function getEquipmentSpec(id: AbyssEquipmentId): AbyssEquipmentSpec {
  return ABYSS_EQUIPMENT_CATALOG.find((e) => e.id === id) ?? ABYSS_EQUIPMENT_CATALOG[0];
}

export function getSuitSpecForTier(tier: DivingSuitTier): AbyssEquipmentSpec {
  return (
    ABYSS_EQUIPMENT_CATALOG.find((e) => e.category === 'suit' && e.suitTier === tier) ??
    ABYSS_EQUIPMENT_CATALOG[0]
  );
}

/** Combine V6 frontier.ownedDivingGear + V14 abyss equipment into a single unified Diving Stats object */
export function computeAbyssDiveStats(progression: ProgressionState): ComputedAbyssDiveStats {
  const legacyStats = getDivingStats(progression.frontier.ownedDivingGear);
  const abyss = progression.abyss;
  const owned = abyss?.ownedEquipment ?? ['suit_basic'];
  const suitTier: DivingSuitTier = abyss?.equippedSuit ?? 'basic';
  const suitSpec = getSuitSpecForTier(suitTier);

  let maxOxygen = legacyStats.maxOxygen + suitSpec.oxygenBonus;
  let drainMult = suitSpec.drainMultiplier;
  let swimSpeedMult = legacyStats.swimSpeedMult + suitSpec.swimSpeedBonus;
  let pressureResist = Math.min(0.88, legacyStats.pressureResist * 0.5 + suitSpec.pressureResist);
  let currentResist = suitSpec.currentResist;
  let visibilityRange = legacyStats.visibilityRange + suitSpec.visibilityBonus;
  let sonarRange = legacyStats.detectorRange;
  let artifactDetectorRange = legacyStats.detectorRange;
  let salvageYieldMult = 1 + suitSpec.salvageYieldBonus;

  // Apply combat diving specialization synergy from V12 Endgame if active
  if (progression.endgame?.combatSpecialization === 'diving') {
    maxOxygen += 30;
    swimSpeedMult += 0.14;
    pressureResist = Math.min(0.9, pressureResist + 0.12);
  }

  for (const id of owned) {
    const spec = getEquipmentSpec(id);
    if (spec.category === 'suit') continue; // only active equipped suit applies suit stats
    maxOxygen += spec.oxygenBonus;
    drainMult *= spec.drainMultiplier;
    swimSpeedMult += spec.swimSpeedBonus;
    pressureResist = Math.min(0.9, pressureResist + spec.pressureResist);
    currentResist = Math.min(0.88, currentResist + spec.currentResist);
    visibilityRange += spec.visibilityBonus;
    sonarRange = Math.max(sonarRange, spec.sonarRange);
    salvageYieldMult += spec.salvageYieldBonus;
    if (id === 'artifact_detector') {
      artifactDetectorRange = Math.max(artifactDetectorRange, 220);
    }
  }

  // Legacy diving_suit grants extra +4m safe depth tolerance if owned
  const legacyDepthBonus = progression.frontier.ownedDivingGear.includes('diving_suit') ? 4 : 0;
  const safeDepthMeters = (suitSpec.safeDepthMeters ?? 18) + legacyDepthBonus;

  const hasLantern = legacyStats.hasLantern || owned.includes('underwater_lantern');
  const hasSonar = owned.includes('sonar_device') || owned.includes('underwater_comms') || legacyStats.hasDetector;
  const hasSalvageTool = owned.includes('salvage_tool');
  const hasComms = owned.includes('underwater_comms');
  const hasArtifactDetector = owned.includes('artifact_detector') || legacyStats.hasDetector;
  const hasBoots = owned.includes('reinforced_boots');

  return {
    equippedSuitTier: suitTier,
    equippedSuitName: suitSpec.name,
    safeDepthMeters,
    maxOxygen: Math.round(maxOxygen),
    drainRatePerSec: Number((legacyStats.drainRatePerSec * drainMult).toFixed(2)),
    swimSpeedMult: Number(swimSpeedMult.toFixed(2)),
    pressureResist: Number(pressureResist.toFixed(2)),
    currentResist: Number(currentResist.toFixed(2)),
    visibilityRange: Math.round(visibilityRange),
    sonarRange,
    artifactDetectorRange,
    salvageYieldMult: Number(salvageYieldMult.toFixed(2)),
    hasLantern,
    hasSonar,
    hasSalvageTool,
    hasComms,
    hasArtifactDetector,
    hasBoots,
  };
}

export function purchaseAbyssEquipment(
  progression: ProgressionState,
  equipmentId: AbyssEquipmentId,
): { ok: boolean; message: string } {
  const spec = ABYSS_EQUIPMENT_CATALOG.find((e) => e.id === equipmentId);
  if (!spec) return { ok: false, message: 'Underwater equipment not found.' };

  if (progression.abyss.ownedEquipment.includes(equipmentId)) {
    if (spec.category === 'suit' && spec.suitTier) {
      progression.abyss.equippedSuit = spec.suitTier;
      return { ok: true, message: `Equipped ${spec.name} (Safe to ${spec.safeDepthMeters}m).` };
    }
    return { ok: false, message: `${spec.name} is already owned and active.` };
  }

  if (progression.level < spec.minLevel) {
    return { ok: false, message: `Requires Captain Level ${spec.minLevel}.` };
  }
  if (progression.gold < spec.cost) {
    return { ok: false, message: `Need ${spec.cost} Gold (you have ${progression.gold}g).` };
  }

  progression.gold -= spec.cost;
  progression.abyss.ownedEquipment.push(equipmentId);

  // Sync key upgrades with legacy V6 diving gear list for cross-system unity
  if (equipmentId === 'underwater_lantern' && !progression.frontier.ownedDivingGear.includes('diving_lantern')) {
    progression.frontier.ownedDivingGear.push('diving_lantern');
  }
  if (equipmentId === 'oxygen_tank_mk2' && !progression.frontier.ownedDivingGear.includes('diving_tank')) {
    progression.frontier.ownedDivingGear.push('diving_tank');
  }
  if (equipmentId === 'artifact_detector' && !progression.frontier.ownedDivingGear.includes('diving_detector')) {
    progression.frontier.ownedDivingGear.push('diving_detector');
  }
  if (spec.category === 'suit' && spec.suitTier) {
    progression.abyss.equippedSuit = spec.suitTier;
    if (spec.suitTier !== 'basic' && !progression.frontier.ownedDivingGear.includes('diving_suit')) {
      progression.frontier.ownedDivingGear.push('diving_suit');
    }
  }

  return {
    ok: true,
    message: `Acquired & equipped ${spec.name}! (${spec.effectSummary})`,
  };
}

export function equipDivingSuit(
  progression: ProgressionState,
  tier: DivingSuitTier,
): { ok: boolean; message: string } {
  const spec = getSuitSpecForTier(tier);
  if (!progression.abyss.ownedEquipment.includes(spec.id)) {
    return { ok: false, message: `Purchase ${spec.name} first.` };
  }
  progression.abyss.equippedSuit = tier;
  return { ok: true, message: `Switched to ${spec.name} (Safe depth ${spec.safeDepthMeters}m).` };
}

/** Step enhanced V14 Oxygen, Depth Pressure & Air Pocket Survival */
export function stepAbyssSurvival(params: {
  oxygen: number;
  depthBelowSurface: number;
  inWater: boolean;
  inAirPocket: boolean;
  nearDivingBell: boolean;
  dt: number;
  stats: ComputedAbyssDiveStats;
}): {
  oxygen: number;
  lowWarning: boolean;
  pressureStatus: 'Safe' | 'Caution' | 'Crushing';
  pressureDamage: number;
  drowningDamage: number;
  remainingDiveSeconds: number;
  isSubmerged: boolean;
} {
  const { dt, stats, depthBelowSurface, inWater, inAirPocket, nearDivingBell } = params;
  const isSubmerged = inWater && depthBelowSurface > 0.65;
  let oxygen = Math.max(0, Math.min(stats.maxOxygen, params.oxygen));
  let drowningDamage = 0;
  let pressureDamage = 0;

  // Evaluate pressure status against equipped diving suit rating
  const overDepth = depthBelowSurface - stats.safeDepthMeters;
  let pressureStatus: 'Safe' | 'Caution' | 'Crushing' = 'Safe';
  if (isSubmerged && overDepth > 4.5) {
    pressureStatus = 'Crushing';
    // Fair gradual pressure damage with counterplay (retreat upward or upgrade suit)
    const rawPressure = (3.4 + (overDepth - 4.5) * 0.45) * (1 - stats.pressureResist * 0.45);
    pressureDamage = Math.max(1.2, rawPressure) * dt;
  } else if (isSubmerged && overDepth > 0) {
    pressureStatus = 'Caution';
  }

  const effectiveDrainFactor =
    1 +
    Math.max(0, depthBelowSurface - 12) * 0.018 * (1 - stats.pressureResist) +
    (pressureStatus === 'Crushing' ? 0.55 : pressureStatus === 'Caution' ? 0.2 : 0);
  const currentDrainPerSec = Math.max(1.4, stats.drainRatePerSec * effectiveDrainFactor);

  if (!isSubmerged || inAirPocket || nearDivingBell) {
    // Rapid fresh-air refill on surface, inside an air pocket bubble geyser, or at a Diving Bell
    const refillRate = nearDivingBell
      ? Math.max(65, stats.maxOxygen * 0.65)
      : inAirPocket
        ? Math.max(48, stats.maxOxygen * 0.45)
        : Math.max(42, stats.maxOxygen * 0.4);
    oxygen = Math.min(stats.maxOxygen, oxygen + refillRate * dt);
  } else {
    oxygen = Math.max(0, oxygen - currentDrainPerSec * dt);
    if (oxygen <= 0) {
      drowningDamage = 6.5 * (1 - stats.pressureResist * 0.3) * dt;
    }
  }

  const lowWarning = isSubmerged && !inAirPocket && !nearDivingBell && oxygen / Math.max(1, stats.maxOxygen) <= 0.25;
  const remainingDiveSeconds = Math.max(0, Math.round(oxygen / Math.max(0.5, currentDrainPerSec)));

  return {
    oxygen,
    lowWarning,
    pressureStatus,
    pressureDamage,
    drowningDamage,
    remainingDiveSeconds,
    isSubmerged,
  };
}

/* ======================== 3. ENVIRONMENTAL SYSTEMS (CURRENTS, VENTS, AIR POCKETS, BELLS) ======================== */

export const UNDERWATER_CURRENTS: UnderwaterCurrentZone[] = [
  {
    id: 'cur_coral_channel',
    biomeId: 'coral_veil',
    name: 'Reef Drift Channel',
    x: 185,
    z: 385,
    radius: 32,
    minDepth: 3,
    maxDepth: 16,
    dirX: 0.72,
    dirZ: 0.69,
    strength: 3.1,
  },
  {
    id: 'cur_trench_undertow',
    biomeId: 'blackwater_trench',
    name: 'Blackwater Undertow',
    x: 372,
    z: 540,
    radius: 42,
    minDepth: 16,
    maxDepth: 38,
    dirX: -0.58,
    dirZ: 0.81,
    strength: 5.4,
  },
  {
    id: 'cur_graveyard_eddy',
    biomeId: 'leviathan_graveyard',
    name: 'Bone Basin Cross-Current',
    x: 145,
    z: 550,
    radius: 38,
    minDepth: 18,
    maxDepth: 40,
    dirX: 0.85,
    dirZ: -0.52,
    strength: 4.8,
  },
  {
    id: 'cur_cathedral_surge',
    biomeId: 'drowned_cathedral',
    name: 'Cathedral Abyssal Surge',
    x: 265,
    z: 632,
    radius: 36,
    minDepth: 22,
    maxDepth: 48,
    dirX: 0.0,
    dirZ: 1.0,
    strength: 5.2,
  },
];

export const THERMAL_VENTS: ThermalVentSpec[] = [
  {
    id: 'vent_trench_alpha',
    biomeId: 'blackwater_trench',
    name: 'Blackwater Chimney Vent',
    x: 362,
    y: -32.2,
    z: 548,
    radius: 6.2,
    plumeHeight: 15,
    cycleSec: 9.0,
    activeWindowSec: 3.2,
    phaseOffsetSec: 0,
    damagePerSec: 12,
  },
  {
    id: 'vent_trench_beta',
    biomeId: 'blackwater_trench',
    name: 'Sulfur Rift Vent',
    x: 402,
    y: -32.8,
    z: 568,
    radius: 6.5,
    plumeHeight: 16,
    cycleSec: 8.5,
    activeWindowSec: 3.0,
    phaseOffsetSec: 4.1,
    damagePerSec: 13,
  },
  {
    id: 'vent_graveyard_rift',
    biomeId: 'leviathan_graveyard',
    name: 'Ribcage Fissure Vent',
    x: 118,
    y: -35.2,
    z: 576,
    radius: 6.4,
    plumeHeight: 15,
    cycleSec: 9.5,
    activeWindowSec: 3.2,
    phaseOffsetSec: 2.0,
    damagePerSec: 12,
  },
  {
    id: 'vent_cathedral_chasm',
    biomeId: 'drowned_cathedral',
    name: 'Abyssal Crucible Vent',
    x: 294,
    y: -44.0,
    z: 668,
    radius: 6.8,
    plumeHeight: 17,
    cycleSec: 10.0,
    activeWindowSec: 3.4,
    phaseOffsetSec: 5.0,
    damagePerSec: 14,
  },
];

export const AIR_POCKETS: AirPocketSpec[] = [
  {
    id: 'air_coral_grotto',
    biomeId: 'coral_veil',
    name: 'Coral Arch Bubble Vent',
    x: 150,
    y: -11.5,
    z: 350,
    radius: 6.5,
  },
  {
    id: 'air_gardens_sanctum',
    biomeId: 'sunken_gardens',
    name: 'Sunken Dome Air Pocket',
    x: 244,
    y: -19.2,
    z: 444,
    radius: 7.0,
  },
  {
    id: 'air_trench_ledge',
    biomeId: 'blackwater_trench',
    name: 'Basalt Shelf Gas Pocket',
    x: 378,
    y: -30.5,
    z: 534,
    radius: 6.8,
  },
  {
    id: 'air_graveyard_skull',
    biomeId: 'leviathan_graveyard',
    name: 'Leviathan Cranium Air Dome',
    x: 134,
    y: -33.5,
    z: 552,
    radius: 7.2,
  },
  {
    id: 'air_cathedral_nave',
    biomeId: 'drowned_cathedral',
    name: 'Cathedral Vault Air Bell',
    x: 265,
    y: -41.5,
    z: 658,
    radius: 7.5,
  },
];

export const CORAL_HAZARDS: CoralHazardSpec[] = [
  {
    id: 'coral_fire_patch_1',
    biomeId: 'coral_veil',
    name: 'Crimson Fire-Coral Cluster',
    x: 172,
    y: -12.4,
    z: 342,
    radius: 4.5,
    damagePerSec: 6.5,
  },
  {
    id: 'coral_urchin_bed_2',
    biomeId: 'sunken_gardens',
    name: 'Venom Urchin Terrace',
    x: 268,
    y: -20.2,
    z: 462,
    radius: 4.8,
    damagePerSec: 7.5,
  },
  {
    id: 'coral_anemone_3',
    biomeId: 'blackwater_trench',
    name: 'Abyssal Spine Anemones',
    x: 392,
    y: -32.4,
    z: 544,
    radius: 4.8,
    damagePerSec: 9.0,
  },
];

export const DIVING_BELL_STATIONS: DivingBellStationSpec[] = [
  {
    id: 'bell_coral_veil',
    biomeId: 'coral_veil',
    name: 'Coral Veil Diving Bell',
    x: 142,
    bellY: -8.5,
    z: 338,
    unlockedByDefault: true,
  },
  {
    id: 'bell_sunken_gardens',
    biomeId: 'sunken_gardens',
    name: 'Sunken Gardens Diving Bell',
    x: 232,
    bellY: -15.5,
    z: 432,
    unlockedByDefault: false,
  },
  {
    id: 'bell_blackwater_trench',
    biomeId: 'blackwater_trench',
    name: 'Blackwater Rift Diving Bell',
    x: 356,
    bellY: -24.0,
    z: 528,
    unlockedByDefault: false,
  },
  {
    id: 'bell_leviathan_graveyard',
    biomeId: 'leviathan_graveyard',
    name: 'Bone Basin Diving Bell',
    x: 146,
    bellY: -26.0,
    z: 536,
    unlockedByDefault: false,
  },
  {
    id: 'bell_drowned_cathedral',
    biomeId: 'drowned_cathedral',
    name: 'Cathedral Nave Diving Bell',
    x: 265,
    bellY: -34.0,
    z: 636,
    unlockedByDefault: false,
  },
];

export function evaluateCurrentForce(
  x: number,
  depthMeters: number,
  z: number,
  currentResist: number,
): { fx: number; fz: number; zoneName: string | null } {
  for (const cur of UNDERWATER_CURRENTS) {
    const d = Math.hypot(x - cur.x, z - cur.z);
    if (d <= cur.radius && depthMeters >= cur.minDepth && depthMeters <= cur.maxDepth) {
      const falloff = 1 - (d / cur.radius) * 0.45;
      const scale = cur.strength * falloff * (1 - Math.min(0.88, currentResist));
      return { fx: cur.dirX * scale, fz: cur.dirZ * scale, zoneName: cur.name };
    }
  }
  return { fx: 0, fz: 0, zoneName: null };
}

export function getThermalVentState(
  vent: ThermalVentSpec,
  elapsedSec: number,
): { erupting: boolean; telegraphing: boolean; intensity: number } {
  const phase = ((elapsedSec + vent.phaseOffsetSec) % vent.cycleSec + vent.cycleSec) % vent.cycleSec;
  if (phase < vent.activeWindowSec) {
    const t = Math.sin((phase / vent.activeWindowSec) * Math.PI);
    return { erupting: true, telegraphing: false, intensity: 0.45 + 0.55 * t };
  }
  const warningStart = vent.cycleSec - 1.5;
  if (phase >= warningStart) {
    return { erupting: false, telegraphing: true, intensity: 0.25 };
  }
  return { erupting: false, telegraphing: false, intensity: 0 };
}

export function evaluateUnderwaterHazards(params: {
  x: number;
  y: number;
  z: number;
  elapsedSec: number;
  pressureResist: number;
  dt: number;
}): {
  inAirPocket: boolean;
  airPocketName: string | null;
  inThermalVent: boolean;
  inCoralHazard: boolean;
  hazardDamage: number;
  nearestBell: { spec: DivingBellStationSpec; distance: number } | null;
} {
  let inAirPocket = false;
  let airPocketName: string | null = null;
  for (const pocket of AIR_POCKETS) {
    const d = Math.hypot(params.x - pocket.x, params.y - pocket.y, params.z - pocket.z);
    if (d <= pocket.radius) {
      inAirPocket = true;
      airPocketName = pocket.name;
      break;
    }
  }

  let inThermalVent = false;
  let hazardDamage = 0;
  for (const vent of THERMAL_VENTS) {
    const horiz = Math.hypot(params.x - vent.x, params.z - vent.z);
    if (horiz <= vent.radius && params.y >= vent.y - 1 && params.y <= vent.y + vent.plumeHeight) {
      const vs = getThermalVentState(vent, params.elapsedSec);
      if (vs.erupting) {
        inThermalVent = true;
        hazardDamage += vent.damagePerSec * (1 - params.pressureResist * 0.45) * params.dt;
      }
    }
  }

  let inCoralHazard = false;
  for (const coral of CORAL_HAZARDS) {
    const d = Math.hypot(params.x - coral.x, params.y - coral.y, params.z - coral.z);
    if (d <= coral.radius) {
      inCoralHazard = true;
      hazardDamage += coral.damagePerSec * (1 - params.pressureResist * 0.4) * params.dt;
    }
  }

  let nearestBell: { spec: DivingBellStationSpec; distance: number } | null = null;
  for (const bell of DIVING_BELL_STATIONS) {
    const d = Math.hypot(params.x - bell.x, params.y - bell.bellY, params.z - bell.z);
    if (!nearestBell || d < nearestBell.distance) {
      nearestBell = { spec: bell, distance: d };
    }
  }

  return {
    inAirPocket,
    airPocketName,
    inThermalVent,
    inCoralHazard,
    hazardDamage,
    nearestBell,
  };
}

/* ======================== 4. MARINE ECOSYSTEM & DISCOVERY JOURNAL ======================== */

export const MARINE_SPECIES: Record<MarineSpeciesId, MarineSpeciesSpec> = {
  crimson_reef_fish: {
    id: 'crimson_reef_fish',
    name: 'Crimson Coral Dartfish',
    sizeClass: 'small',
    biomeIds: ['coral_veil'],
    behavior: 'schooling',
    rarity: 'Common',
    primaryHex: 0xff6b57,
    accentHex: 0xffd166,
    swimSpeed: 5.5,
    aggroRange: 0,
    attackDamage: 0,
    maxHp: 15,
    description: 'Vibrant darting schools that weave synchronously through sunlit coral arches.',
    behaviorNote: 'Peaceful · Schools around coral reefs and flees sudden lunges.',
    discoveryXp: 35,
  },
  amber_seabed_crab: {
    id: 'amber_seabed_crab',
    name: 'Amber Reef Scuttler',
    sizeClass: 'small',
    biomeIds: ['coral_veil', 'sunken_gardens'],
    behavior: 'fleeing',
    rarity: 'Common',
    primaryHex: 0xd97706,
    accentHex: 0xfef08a,
    swimSpeed: 3.4,
    aggroRange: 0,
    attackDamage: 0,
    maxHp: 20,
    description: 'Armored seabed crab that scavenges amphorae and darts sideways when approached.',
    behaviorNote: 'Skittish · Flees divers along the sandy seabed.',
    discoveryXp: 35,
  },
  azure_moon_jelly: {
    id: 'azure_moon_jelly',
    name: 'Azure Bioluminescent Jelly',
    sizeClass: 'small',
    biomeIds: ['sunken_gardens', 'blackwater_trench'],
    behavior: 'light_curious',
    rarity: 'Uncommon',
    primaryHex: 0x38bdf8,
    accentHex: 0xa5f3fc,
    swimSpeed: 2.6,
    aggroRange: 0,
    attackDamage: 0,
    maxHp: 18,
    description: 'Translucent glowing medusa drawn gently toward Underwater Lantern beams.',
    behaviorNote: 'Curious · Approaches lantern light peacefully and illuminates nearby ruins.',
    discoveryXp: 45,
  },
  emerald_sand_ray: {
    id: 'emerald_sand_ray',
    name: 'Emerald Veil Stingray',
    sizeClass: 'small',
    biomeIds: ['coral_veil', 'sunken_gardens'],
    behavior: 'fleeing',
    rarity: 'Common',
    primaryHex: 0x10b981,
    accentHex: 0x99f6e4,
    swimSpeed: 5.2,
    aggroRange: 0,
    attackDamage: 0,
    maxHp: 28,
    description: 'Graceful diamond-winged ray gliding inches above coral sandbars.',
    behaviorNote: 'Peaceful · Glides away smoothly if a diver swims too close.',
    discoveryXp: 40,
  },
  silvertip_reef_shark: {
    id: 'silvertip_reef_shark',
    name: 'Silvertip Reef Shark',
    sizeClass: 'medium',
    biomeIds: ['coral_veil', 'sunken_gardens'],
    behavior: 'territorial',
    rarity: 'Uncommon',
    primaryHex: 0x64748b,
    accentHex: 0xe2e8f0,
    swimSpeed: 6.4,
    aggroRange: 14,
    attackDamage: 11,
    maxHp: 75,
    description: 'Sleek patrolling shark that circles shipwrecks and warns intruders before striking.',
    behaviorNote: 'Territorial · Circles shipwrecks; attacks only if you linger inside its inner patrol or strike first.',
    discoveryXp: 65,
  },
  abyssal_moray: {
    id: 'abyssal_moray',
    name: 'Emerald Trench Moray',
    sizeClass: 'medium',
    biomeIds: ['sunken_gardens', 'drowned_cathedral'],
    behavior: 'territorial',
    rarity: 'Uncommon',
    primaryHex: 0x15803d,
    accentHex: 0x4ade80,
    swimSpeed: 5.8,
    aggroRange: 12,
    attackDamage: 12,
    maxHp: 68,
    description: 'Serpentine cave dweller guarding First Dynasty temple vaults.',
    behaviorNote: 'Territorial · Defends ruined arches and retreats if driven back.',
    discoveryXp: 65,
  },
  royal_manta_ray: {
    id: 'royal_manta_ray',
    name: 'Crownfin Manta Ray',
    sizeClass: 'medium',
    biomeIds: ['sunken_gardens', 'drowned_cathedral'],
    behavior: 'light_curious',
    rarity: 'Rare',
    primaryHex: 0x1e3a5f,
    accentHex: 0x67e8f9,
    swimSpeed: 5.4,
    aggroRange: 0,
    attackDamage: 0,
    maxHp: 90,
    description: 'Broad-winged pelagic manta marked with pale turquoise chevrons.',
    behaviorNote: 'Gentle & Curious · Orbits divers carrying a lit Underwater Lantern.',
    discoveryXp: 80,
  },
  blackwater_angler: {
    id: 'blackwater_angler',
    name: 'Blackwater Lure-Hunter',
    sizeClass: 'medium',
    biomeIds: ['blackwater_trench'],
    behavior: 'predator',
    rarity: 'Rare',
    primaryHex: 0x1e1b4b,
    accentHex: 0x22d3ee,
    swimSpeed: 6.2,
    aggroRange: 19,
    attackDamage: 15,
    maxHp: 95,
    description: 'Deep-sea ambush predator dangling a cyan bioluminescent esca inside pitch-black crevices.',
    behaviorNote: 'Hostile Predator · Stalks divers in darkness; keep lantern lit and strike during recovery.',
    discoveryXp: 90,
  },
  ancient_sea_turtle: {
    id: 'ancient_sea_turtle',
    name: 'Elder Shellback Turtle',
    sizeClass: 'large',
    biomeIds: ['coral_veil', 'sunken_gardens'],
    behavior: 'gentle_giant',
    rarity: 'Rare',
    primaryHex: 0x2d6a4f,
    accentHex: 0xd8b46c,
    swimSpeed: 3.1,
    aggroRange: 0,
    attackDamage: 0,
    maxHp: 180,
    description: 'Centuries-old sea turtle encrusted with First Dynasty bronze coins and glowing barnacles.',
    behaviorNote: 'Gentle Giant · Cruises serenely between coral terraces and never attacks.',
    discoveryXp: 95,
  },
  trench_giant_squid: {
    id: 'trench_giant_squid',
    name: 'Blackwater Giant Squid',
    sizeClass: 'large',
    biomeIds: ['blackwater_trench', 'drowned_cathedral'],
    behavior: 'predator',
    rarity: 'Apex',
    primaryHex: 0x7f1d1d,
    accentHex: 0xfca5a5,
    swimSpeed: 6.8,
    aggroRange: 22,
    attackDamage: 17,
    maxHp: 135,
    description: 'Colossal jet-propelled cephalopod haunting the abyssal slopes with flickering crimson chromatophores.',
    behaviorNote: 'Deep Predator · Lunges swiftly from trench shadows; dodge sideways when it jets.',
    discoveryXp: 115,
  },
  graveyard_stalker: {
    id: 'graveyard_stalker',
    name: 'Bone-Basin Abyssal Stalker',
    sizeClass: 'large',
    biomeIds: ['leviathan_graveyard'],
    behavior: 'predator',
    rarity: 'Apex',
    primaryHex: 0x334155,
    accentHex: 0x38bdf8,
    swimSpeed: 7.1,
    aggroRange: 23,
    attackDamage: 18,
    maxHp: 145,
    description: 'Armored pale deep-sea hunter weaving silently between colossal leviathan ribcages.',
    behaviorNote: 'Apex Predator · Patrols the Silent Fleet wrecks and charges exposed divers.',
    discoveryXp: 120,
  },
};

export const MARINE_SPECIES_ORDER: MarineSpeciesId[] = Object.keys(MARINE_SPECIES) as MarineSpeciesId[];

export function createInitialMarineCreatures(): MarineCreatureRuntime[] {
  const spawns: Array<{
    uid: string;
    speciesId: MarineSpeciesId;
    biomeId: AbyssBiomeId;
    x: number;
    y: number;
    z: number;
  }> = [
    // Coral Veil (peaceful + 1 territorial shark near wreck)
    { uid: 'mc_coral_fish_1', speciesId: 'crimson_reef_fish', biomeId: 'coral_veil', x: 152, y: -7.5, z: 348 },
    { uid: 'mc_coral_crab_1', speciesId: 'amber_seabed_crab', biomeId: 'coral_veil', x: 162, y: -12.4, z: 362 },
    { uid: 'mc_coral_ray_1', speciesId: 'emerald_sand_ray', biomeId: 'coral_veil', x: 140, y: -10.5, z: 366 },
    { uid: 'mc_coral_turtle_1', speciesId: 'ancient_sea_turtle', biomeId: 'coral_veil', x: 170, y: -8.2, z: 356 },
    { uid: 'mc_coral_shark_1', speciesId: 'silvertip_reef_shark', biomeId: 'coral_veil', x: 176, y: -10.0, z: 374 },
    // Sunken Gardens
    { uid: 'mc_garden_jelly_1', speciesId: 'azure_moon_jelly', biomeId: 'sunken_gardens', x: 242, y: -14.5, z: 446 },
    { uid: 'mc_garden_manta_1', speciesId: 'royal_manta_ray', biomeId: 'sunken_gardens', x: 262, y: -15.0, z: 438 },
    { uid: 'mc_garden_moray_1', speciesId: 'abyssal_moray', biomeId: 'sunken_gardens', x: 266, y: -19.2, z: 468 },
    { uid: 'mc_garden_shark_1', speciesId: 'silvertip_reef_shark', biomeId: 'sunken_gardens', x: 234, y: -17.5, z: 465 },
    // Blackwater Trench
    { uid: 'mc_trench_jelly_1', speciesId: 'azure_moon_jelly', biomeId: 'blackwater_trench', x: 372, y: -25.0, z: 540 },
    { uid: 'mc_trench_angler_1', speciesId: 'blackwater_angler', biomeId: 'blackwater_trench', x: 392, y: -29.5, z: 552 },
    { uid: 'mc_trench_squid_1', speciesId: 'trench_giant_squid', biomeId: 'blackwater_trench', x: 378, y: -28.0, z: 572 },
    // Leviathan Graveyard
    { uid: 'mc_grave_stalker_1', speciesId: 'graveyard_stalker', biomeId: 'leviathan_graveyard', x: 118, y: -31.5, z: 556 },
    { uid: 'mc_grave_stalker_2', speciesId: 'graveyard_stalker', biomeId: 'leviathan_graveyard', x: 142, y: -32.0, z: 582 },
    // Drowned Cathedral
    { uid: 'mc_cath_manta_1', speciesId: 'royal_manta_ray', biomeId: 'drowned_cathedral', x: 256, y: -37.0, z: 654 },
    { uid: 'mc_cath_moray_1', speciesId: 'abyssal_moray', biomeId: 'drowned_cathedral', x: 282, y: -42.5, z: 676 },
    { uid: 'mc_cath_squid_1', speciesId: 'trench_giant_squid', biomeId: 'drowned_cathedral', x: 248, y: -39.5, z: 690 },
  ];

  return spawns.map((sp, i) => {
    const spec = MARINE_SPECIES[sp.speciesId];
    return {
      uid: sp.uid,
      speciesId: sp.speciesId,
      biomeId: sp.biomeId,
      homeX: sp.x,
      homeY: sp.y,
      homeZ: sp.z,
      x: sp.x,
      y: sp.y,
      z: sp.z,
      heading: (i * 1.1) % (Math.PI * 2),
      vx: 0,
      vy: 0,
      vz: 0,
      hp: spec.maxHp,
      maxHp: spec.maxHp,
      alive: true,
      respawnTimer: 0,
      state: 'cruise',
      stateTimer: 0,
      attackCooldown: 0,
      orbitPhase: i * 1.37,
      threatened: false,
    };
  });
}

/** Step non-uniform underwater creature behavior (schooling, fleeing, light-curious, territorial, predator, gentle giant) */
export function stepMarineCreature(
  creature: MarineCreatureRuntime,
  params: {
    playerX: number;
    playerY: number;
    playerZ: number;
    playerSubmerged: boolean;
    playerLanternOn: boolean;
    dt: number;
  },
): { biteDamage: number } {
  const spec = MARINE_SPECIES[creature.speciesId];
  const { dt } = params;

  if (!creature.alive) {
    creature.respawnTimer -= dt;
    if (creature.respawnTimer <= 0) {
      creature.alive = true;
      creature.hp = creature.maxHp;
      creature.x = creature.homeX;
      creature.y = creature.homeY;
      creature.z = creature.homeZ;
      creature.state = 'cruise';
      creature.threatened = false;
    }
    return { biteDamage: 0 };
  }

  creature.attackCooldown = Math.max(0, creature.attackCooldown - dt);
  creature.orbitPhase += dt * (spec.sizeClass === 'large' ? 0.35 : 0.65);

  const dxP = params.playerX - creature.x;
  const dyP = params.playerY - creature.y;
  const dzP = params.playerZ - creature.z;
  const distPlayer = Math.hypot(dxP, dyP, dzP);
  const distHome = Math.hypot(creature.x - creature.homeX, creature.z - creature.homeZ);

  let desiredX = creature.homeX + Math.cos(creature.orbitPhase) * (spec.sizeClass === 'large' ? 16 : 11);
  let desiredY = creature.homeY + Math.sin(creature.orbitPhase * 1.4) * (spec.id === 'amber_seabed_crab' ? 0.15 : 1.8);
  let desiredZ = creature.homeZ + Math.sin(creature.orbitPhase) * (spec.sizeClass === 'large' ? 16 : 11);
  let speed = spec.swimSpeed * 0.55;
  let biteDamage = 0;

  if (spec.behavior === 'schooling' || spec.behavior === 'fleeing') {
    if (params.playerSubmerged && distPlayer < 9.5) {
      creature.state = 'flee';
      const inv = 1 / Math.max(0.1, distPlayer);
      desiredX = creature.x - dxP * inv * 14;
      desiredY = Math.min(-3, creature.y - dyP * inv * 4);
      desiredZ = creature.z - dzP * inv * 14;
      speed = spec.swimSpeed * 1.15;
    } else {
      creature.state = 'cruise';
    }
  } else if (spec.behavior === 'light_curious') {
    if (params.playerSubmerged && params.playerLanternOn && distPlayer < 24 && distPlayer > 5.2) {
      creature.state = 'approach_light';
      desiredX = params.playerX + Math.cos(creature.orbitPhase * 2) * 4.5;
      desiredY = Math.min(-2.5, params.playerY + 1.2);
      desiredZ = params.playerZ + Math.sin(creature.orbitPhase * 2) * 4.5;
      speed = spec.swimSpeed * 0.8;
    } else {
      creature.state = 'cruise';
    }
  } else if (spec.behavior === 'gentle_giant') {
    creature.state = 'cruise';
    speed = spec.swimSpeed * 0.65;
  } else if (spec.behavior === 'territorial' || spec.behavior === 'predator') {
    const aggro = creature.threatened ? spec.aggroRange * 1.45 : spec.aggroRange;
    const withinLeash = distHome < 46;
    if (params.playerSubmerged && distPlayer < aggro && withinLeash) {
      if (spec.behavior === 'territorial' && !creature.threatened && distPlayer > aggro * 0.58) {
        // Circle warning before attacking!
        creature.state = 'warn';
        const angle = Math.atan2(dzP, dxP) + 0.9;
        desiredX = params.playerX + Math.cos(angle) * 8;
        desiredY = params.playerY + 0.6;
        desiredZ = params.playerZ + Math.sin(angle) * 8;
        speed = spec.swimSpeed * 0.85;
      } else if (distPlayer <= 3.6 && creature.attackCooldown <= 0) {
        creature.state = 'attack';
        creature.attackCooldown = 2.4;
        biteDamage = spec.attackDamage;
        desiredX = creature.homeX;
        desiredY = creature.homeY;
        desiredZ = creature.homeZ;
        speed = spec.swimSpeed * 0.7;
      } else {
        creature.state = 'chase';
        desiredX = params.playerX;
        desiredY = params.playerY;
        desiredZ = params.playerZ;
        speed = spec.swimSpeed;
      }
    } else {
      creature.state = 'cruise';
      if (distHome > 44) creature.threatened = false;
    }
  }

  const tx = desiredX - creature.x;
  const ty = desiredY - creature.y;
  const tz = desiredZ - creature.z;
  const tLen = Math.hypot(tx, ty, tz);
  if (tLen > 0.15) {
    const ux = tx / tLen;
    const uy = ty / tLen;
    const uz = tz / tLen;
    const blend = 1 - Math.exp(-4.5 * dt);
    creature.vx += (ux * speed - creature.vx) * blend;
    creature.vy += (uy * speed - creature.vy) * blend;
    creature.vz += (uz * speed - creature.vz) * blend;
    creature.x += creature.vx * dt;
    creature.y = Math.min(-2.2, creature.y + creature.vy * dt);
    creature.z += creature.vz * dt;
    if (Math.hypot(creature.vx, creature.vz) > 0.2) {
      creature.heading = Math.atan2(creature.vx, creature.vz);
    }
  }

  return { biteDamage };
}

export function recordMarineDiscovery(
  progression: ProgressionState,
  speciesId: MarineSpeciesId,
  biomeId: AbyssBiomeId,
): { discoveredNow: boolean; spec: MarineSpeciesSpec } {
  const spec = MARINE_SPECIES[speciesId];
  const existing = progression.abyss.marineJournal[speciesId];
  if (existing) {
    existing.sightings += 1;
    return { discoveredNow: false, spec };
  }
  progression.abyss.marineJournal[speciesId] = {
    speciesId,
    discoveredAt: Date.now(),
    sightings: 1,
    biomeFound: biomeId,
  };
  progression.xp += spec.discoveryXp;
  return { discoveredNow: true, spec };
}

/* ======================== 5. FOUR PHYSICALLY EXPLORABLE SHIPWRECKS & SALVAGE ======================== */

export const ABYSS_SHIPWRECKS: ShipwreckSpec[] = [
  {
    id: 'wreck_merchants_last',
    name: "The Merchant's Last Voyage",
    biomeId: 'coral_veil',
    era: 'Golden Trade Guild Caravel (c. 1684)',
    x: 174,
    y: -12.6,
    z: 372,
    rotationY: 0.48,
    hullLength: 20,
    guardSpeciesId: 'silvertip_reef_shark',
    loreNote:
      'Her split cedar hold still carries sealed Guild bullion crates and a waterlogged manifest charting an ancient stone spire beneath the Coral Veil.',
    discoveryGold: 135,
    discoveryXp: 110,
  },
  {
    id: 'wreck_black_pearl_remnant',
    name: 'The Black Pearl Remnant',
    biomeId: 'sunken_gardens',
    era: 'Corsair Frigate (Lost in the Reef Tempest)',
    x: 232,
    y: -20.4,
    z: 468,
    rotationY: -0.92,
    hullLength: 24,
    guardSpeciesId: 'abyssal_moray',
    loreNote:
      'Wedged between moss-draped First Dynasty columns, her fractured stern cabin conceals stolen bronze astrolabe keys.',
    discoveryGold: 210,
    discoveryXp: 170,
  },
  {
    id: 'wreck_royal_fortune',
    name: 'The Royal Fortune',
    biomeId: 'blackwater_trench',
    era: 'Imperial Treasure Galleon (First Armada)',
    x: 396,
    y: -32.6,
    z: 562,
    rotationY: 1.24,
    hullLength: 28,
    guardSpeciesId: 'blackwater_angler',
    loreNote:
      'Pulled down into the Blackwater Rift while hauling First Dynasty seals from Crownfall. Lantern light reveals her intact lower strongroom.',
    discoveryGold: 310,
    discoveryXp: 245,
  },
  {
    id: 'wreck_silent_fleet',
    name: 'The Silent Fleet Flagship',
    biomeId: 'leviathan_graveyard',
    era: 'Pre-Charter Exploration Armada',
    x: 116,
    y: -35.4,
    z: 564,
    rotationY: -0.35,
    hullLength: 30,
    guardSpeciesId: 'graveyard_stalker',
    loreNote:
      'Shattered beneath a colossal leviathan ribcage; her brass captain’s bell still hums with an eerie acoustic resonance.',
    discoveryGold: 360,
    discoveryXp: 285,
  },
];

export const ABYSS_SALVAGE_NODES: SalvageNodeSpec[] = [
  // Coral Veil (3)
  {
    id: 'salv_merchants_hold',
    biomeId: 'coral_veil',
    shipwreckId: 'wreck_merchants_last',
    category: 'shipwreck_recovery',
    name: "Merchant's Sealed Specie Chest",
    x: 175,
    y: -11.9,
    z: 373,
    rewardGold: 145,
    rewardXp: 90,
    treasureTier: 'silver_chest',
    description: 'Watertight Guild coin chest wedged inside the broken cargo hold.',
  },
  {
    id: 'salv_coral_amphora',
    biomeId: 'coral_veil',
    category: 'lost_cargo',
    name: 'Reef-Encrusted Spice Cargo',
    x: 158,
    y: -12.4,
    z: 344,
    rewardGold: 105,
    rewardXp: 65,
    tradeGoodId: 'sunken_coral',
    tradeGoodQty: 3,
    description: 'Wax-sealed porcelain cargo jars prized by harbor apothecaries.',
  },
  {
    id: 'salv_coral_crown_pedestal',
    biomeId: 'coral_veil',
    category: 'ancient_relic',
    name: 'Coral-Bound Tide Coronet',
    x: 144,
    y: -12.5,
    z: 368,
    rewardGold: 175,
    rewardXp: 120,
    treasureTier: 'ancient_relic',
    description: 'First Dynasty reef ceremonial circlet resting beneath a sunlit coral arch.',
  },
  // Sunken Gardens (3)
  {
    id: 'salv_pearl_stern',
    biomeId: 'sunken_gardens',
    shipwreckId: 'wreck_black_pearl_remnant',
    category: 'shipwreck_recovery',
    name: 'Corsair Captain’s Strongbox',
    x: 233,
    y: -19.6,
    z: 469,
    rewardGold: 220,
    rewardXp: 135,
    treasureTier: 'gold_chest',
    description: 'Iron-bound strongbox inside the split stern deck of The Black Pearl Remnant.',
  },
  {
    id: 'salv_gardens_ore',
    biomeId: 'sunken_gardens',
    category: 'deep_sea_mining',
    name: 'Glowing Jadeite Ore Seam',
    x: 266,
    y: -20.5,
    z: 438,
    requiresSalvageTool: true,
    rewardGold: 240,
    rewardXp: 140,
    tradeGoodId: 'stormglass_crystal',
    tradeGoodQty: 2,
    description: 'Dense First Dynasty crystal seam requiring the Hydraulic Salvage Cutter.',
  },
  {
    id: 'salv_gardens_relic',
    biomeId: 'sunken_gardens',
    category: 'ancient_relic',
    name: 'Sunken Garden Astrolabe Shard',
    x: 256,
    y: -20.2,
    z: 454,
    rewardGold: 260,
    rewardXp: 165,
    tradeGoodId: 'ancient_artifacts',
    tradeGoodQty: 1,
    description: 'Engraved bronze shard recovered from the flooded temple terrace.',
  },
  // Blackwater Trench (3)
  {
    id: 'salv_royal_vault',
    biomeId: 'blackwater_trench',
    shipwreckId: 'wreck_royal_fortune',
    category: 'shipwreck_recovery',
    name: 'Royal Fortune Bullion Vault',
    x: 397,
    y: -31.8,
    z: 563,
    rewardGold: 340,
    rewardXp: 210,
    treasureTier: 'gold_chest',
    description: 'Stamped royal ingots salvaged from the shattered lower hull.',
  },
  {
    id: 'salv_trench_vein',
    biomeId: 'blackwater_trench',
    category: 'deep_sea_mining',
    name: 'Hydrothermal Abyssal Iron Vein',
    x: 374,
    y: -32.4,
    z: 558,
    requiresSalvageTool: true,
    rewardGold: 320,
    rewardXp: 195,
    tradeGoodId: 'metal',
    tradeGoodQty: 4,
    description: 'Mineral-rich chimney crust harvested beside the Blackwater vents.',
  },
  {
    id: 'salv_trench_beacon',
    biomeId: 'blackwater_trench',
    category: 'ancient_relic',
    name: 'Blackwater Signal Resonator',
    x: 386,
    y: -32.2,
    z: 544,
    rewardGold: 350,
    rewardXp: 225,
    treasureTier: 'ancient_relic',
    description: 'Pulsing bronze acoustic core emitting rhythmic signals from the trench floor.',
  },
  // Leviathan Graveyard (3)
  {
    id: 'salv_silent_fleet_chest',
    biomeId: 'leviathan_graveyard',
    shipwreckId: 'wreck_silent_fleet',
    category: 'shipwreck_recovery',
    name: 'Silent Fleet Admiral Coffer',
    x: 117,
    y: -34.6,
    z: 565,
    rewardGold: 380,
    rewardXp: 235,
    treasureTier: 'gold_chest',
    description: 'Salt-blackened sea coffer recovered from the Silent Fleet flagship deck.',
  },
  {
    id: 'salv_graveyard_ambergris',
    biomeId: 'leviathan_graveyard',
    category: 'lost_cargo',
    name: 'Ancient Leviathan Ambergris Cache',
    x: 138,
    y: -35.2,
    z: 574,
    rewardGold: 360,
    rewardXp: 220,
    tradeGoodId: 'deep_ambergris',
    tradeGoodQty: 3,
    description: 'Priceless deep-sea ambergris settled beneath colossal fossil ribs.',
  },
  {
    id: 'salv_graveyard_ivory',
    biomeId: 'leviathan_graveyard',
    category: 'deep_sea_mining',
    name: 'Mineralized Bone-Crystal Seam',
    x: 108,
    y: -35.4,
    z: 552,
    requiresSalvageTool: true,
    rewardGold: 390,
    rewardXp: 240,
    tradeGoodId: 'stormglass_crystal',
    tradeGoodQty: 3,
    description: 'Crystallized leviathan marrow requiring the Hydraulic Salvage Cutter.',
  },
  // Drowned Cathedral (2 Legendary Salvage)
  {
    id: 'salv_cathedral_reliquary',
    biomeId: 'drowned_cathedral',
    category: 'legendary_salvage',
    name: 'First Dynasty Tide Reliquary',
    x: 248,
    y: -44.2,
    z: 678,
    rewardGold: 540,
    rewardXp: 340,
    treasureTier: 'legendary_artifact',
    description: 'Sealed golden reliquary preserved inside the western nave colonnade.',
  },
  {
    id: 'salv_heart_shard',
    biomeId: 'drowned_cathedral',
    category: 'legendary_salvage',
    name: 'Resonant Heart-Core Fragment',
    x: 265,
    y: -44.2,
    z: 702,
    rewardGold: 640,
    rewardXp: 420,
    treasureTier: 'legendary_artifact',
    tradeGoodId: 'ancient_artifacts',
    tradeGoodQty: 2,
    description: 'Luminous crystalline shard of the Heart of the Abyss hidden beyond the sealed nave.',
  },
];

/* ======================== 6. FIRST DYNASTY PUZZLES & CONTRADICTORY ARCHIVES ======================== */

export const ABYSS_PUZZLES: Record<AbyssPuzzleId, AbyssPuzzleSpec> = {
  puzzle_sunken_seals: {
    id: 'puzzle_sunken_seals',
    biomeId: 'sunken_gardens',
    name: 'Ancient Seals of the Sunken Gardens',
    mechanic: 'seal_sequence',
    clueTitle: 'Sunken Garden Seal Inscription',
    clueText:
      'Carved on the entrance lintel: "First the Tide rises to claim the shore, next the Star charts the abyss, last the Crown seals the vault." Order: TIDE → STAR → CROWN.',
    expectedSequence: ['seal_tide', 'seal_star', 'seal_crown'],
    nodes: [
      { nodeId: 'seal_tide', label: 'Seal of the Tide', symbol: 'TIDE', x: 242, y: -20.2, z: 454 },
      { nodeId: 'seal_star', label: 'Seal of the Star', symbol: 'STAR', x: 256, y: -20.2, z: 446 },
      { nodeId: 'seal_crown', label: 'Seal of the Crown', symbol: 'CROWN', x: 252, y: -20.2, z: 462 },
    ],
    rewardGold: 280,
    rewardXp: 230,
    unlocksChamberName: 'Sunken Garden Relic Chamber',
  },
  puzzle_celestial_dial: {
    id: 'puzzle_celestial_dial',
    biomeId: 'drowned_cathedral',
    name: 'Celestial Dial of the Cathedral',
    mechanic: 'celestial_dial',
    clueTitle: 'First Dynasty Astrolabe Alignment',
    clueText:
      'The submerged archive records the Drowning Eclipse alignment: Outer Ring II (2) · Inner Ring I (1) · Core Ring III (3). Align all three rings to 2 · 1 · 3.',
    targetDialValues: [2, 1, 3],
    nodes: [
      { nodeId: 'dial_0', label: 'Outer Tide Ring (Target: 2)', symbol: 'RING I', x: 254, y: -44.0, z: 668 },
      { nodeId: 'dial_1', label: 'Inner Star Ring (Target: 1)', symbol: 'RING II', x: 265, y: -44.0, z: 664 },
      { nodeId: 'dial_2', label: 'Core Abyss Ring (Target: 3)', symbol: 'RING III', x: 276, y: -44.0, z: 668 },
    ],
    rewardGold: 420,
    rewardXp: 340,
    unlocksChamberName: 'Cathedral Star-Vault',
  },
  puzzle_energy_channels: {
    id: 'puzzle_energy_channels',
    biomeId: 'drowned_cathedral',
    name: 'Crystal Energy Channels',
    mechanic: 'energy_channels',
    clueTitle: 'Conduit Restoration Diagram',
    clueText:
      'Three dormant First Dynasty crystal pylons flank the Cathedral Choir. Ignite all three Energy Channels to unseal the Lost Heart Chamber.',
    nodes: [
      { nodeId: 'chan_west', label: 'West Conduit Pylon', symbol: 'WEST', x: 245, y: -44.0, z: 688 },
      { nodeId: 'chan_north', label: 'Choir Conduit Pylon', symbol: 'CHOIR', x: 265, y: -44.0, z: 696 },
      { nodeId: 'chan_east', label: 'East Conduit Pylon', symbol: 'EAST', x: 285, y: -44.0, z: 688 },
    ],
    rewardGold: 460,
    rewardXp: 380,
    unlocksChamberName: 'Sealed Heart of the Abyss Sanctum',
  },
};

export const ABYSS_PUZZLE_ORDER: AbyssPuzzleId[] = [
  'puzzle_sunken_seals',
  'puzzle_celestial_dial',
  'puzzle_energy_channels',
];

export const SUBMERGED_ARCHIVES: SubmergedArchiveSpec[] = [
  {
    id: 'arch_coral_ledger',
    biomeId: 'coral_veil',
    title: 'Harbor Master’s Flooded Tally',
    author: 'Magistrate Corvus',
    eraLabel: 'Late First Dynasty',
    perspective: 'Imperial Ledger',
    x: 148,
    y: -12.3,
    z: 358,
    excerpt:
      'Our sea-walls hold fast. The Tide-Priests claim the Heart beneath the Cathedral grows restless, yet the Crown’s treasury demands deeper crystal extraction.',
    contradictionNote:
      'Imperial records blame a natural tremor for the drowning — directly contradicted by First Dynasty priests.',
    rewardXp: 70,
  },
  {
    id: 'arch_gardens_tablet',
    biomeId: 'sunken_gardens',
    title: 'Tablet of the Three Seals',
    author: 'High Keeper Nerissa',
    eraLabel: 'Year of the Sinking',
    perspective: 'First Dynasty Priest',
    x: 246,
    y: -20.2,
    z: 448,
    excerpt:
      'We did not fall to quake or storm. We opened the floodgates ourselves so the Heart of the Abyss could never be weaponized by the Golden Armada. Remember the seal order: Tide, Star, Crown.',
    contradictionNote:
      'Claims the First Dynasty deliberately sank their own capital to seal the Heart away.',
    rewardXp: 95,
  },
  {
    id: 'arch_trench_signal_log',
    biomeId: 'blackwater_trench',
    title: 'Blackwater Relay Cylinder',
    author: 'Navigator Veyra',
    eraLabel: 'The Seventh Expedition',
    perspective: 'Rebel Navigator',
    x: 382,
    y: -32.2,
    z: 550,
    excerpt:
      'The acoustic pulse rising from the trench is not a distress beacon—it is a calibration heartbeat between the Drowned Cathedral and the Last Horizon Observatory.',
    contradictionNote:
      'Reveals the First Dynasty network beneath the ocean is still linked to Far Meridian surface beacons.',
    rewardXp: 120,
  },
  {
    id: 'arch_graveyard_elegy',
    biomeId: 'leviathan_graveyard',
    title: 'Brass Log of the Silent Fleet',
    author: 'Commodore Halden',
    eraLabel: 'Charter Year 41',
    perspective: 'Drowned Witness',
    x: 128,
    y: -35.0,
    z: 562,
    excerpt:
      'Four frigates entered the bone basin chasing rumors of sunken crowns. Something ancient woke among the ribs—neither wholly flesh nor machine—and dragged our anchors down.',
    contradictionNote:
      'Confirms the Leviathan’s Heir guards the graveyard against surface plunderers.',
    rewardXp: 130,
  },
  {
    id: 'arch_cathedral_heart',
    biomeId: 'drowned_cathedral',
    title: 'Codex of the Heart Below',
    author: 'Arch-Architect Solon',
    eraLabel: 'Final Entry before Submersion',
    perspective: 'First Dynasty Priest',
    x: 265,
    y: -44.0,
    z: 682,
    excerpt:
      'Align the Celestial Dial to 2 · 1 · 3 and wake the three Crystal Conduits. Whoever reaches the Heart of the Abyss must choose stewardship over conquest, lest the sea reclaim every port above.',
    contradictionNote:
      'Connects directly to The Forgotten Legacy campaign and the true origin of the Heart of the Abyss.',
    rewardXp: 160,
  },
];

/* ======================== 7. THREE UNDERWATER BOSS ENCOUNTERS ======================== */

export const ABYSS_BOSSES: Record<AbyssBossId, AbyssBossSpec> = {
  hollow_maw: {
    id: 'hollow_maw',
    name: 'The Hollow Maw',
    title: 'Predator of the Blackwater Trench',
    biomeId: 'blackwater_trench',
    homeX: 388,
    homeY: -27.5,
    homeZ: 560,
    aggroRadius: 34,
    maxHp: 340,
    primaryDamage: 18,
    specialDamage: 24,
    primaryHex: 0x111827,
    accentHex: 0x38bdf8,
    firstKillGold: 520,
    firstKillXp: 420,
    repeatGold: 220,
    repeatXp: 160,
    tacticsHint: 'Watch for its cyan jaw glow before lunging; keep moving during Darkness Shroud and counterattack while it recovers.',
  },
  abyssal_warden: {
    id: 'abyssal_warden',
    name: 'The Abyssal Warden',
    title: 'Ancient First Dynasty Construct',
    biomeId: 'drowned_cathedral',
    homeX: 265,
    homeY: -38.5,
    homeZ: 684,
    aggroRadius: 36,
    maxHp: 460,
    primaryDamage: 20,
    specialDamage: 28,
    primaryHex: 0x1e3a5f,
    accentHex: 0xfbbf24,
    firstKillGold: 740,
    firstKillXp: 580,
    repeatGold: 300,
    repeatXp: 210,
    tacticsHint: 'Its energy shield deflects 70% damage—dodge the sweeping beam until its core overheats and enters Vulnerable phase!',
  },
  leviathans_heir: {
    id: 'leviathans_heir',
    name: "The Leviathan's Heir",
    title: 'Sovereign of the Bone Basin',
    biomeId: 'leviathan_graveyard',
    homeX: 128,
    homeY: -30.5,
    homeZ: 568,
    aggroRadius: 38,
    maxHp: 420,
    primaryDamage: 21,
    specialDamage: 27,
    primaryHex: 0x164e63,
    accentHex: 0x67e8f9,
    firstKillGold: 640,
    firstKillXp: 510,
    repeatGold: 260,
    repeatXp: 185,
    tacticsHint: 'Swim vertically clear of its radial Water Shockwave telegraph and punish its exposed dorsal crest after each sweep.',
  },
};

export const ABYSS_BOSS_ORDER: AbyssBossId[] = [
  'hollow_maw',
  'leviathans_heir',
  'abyssal_warden',
];

export function createInitialAbyssBosses(): Record<AbyssBossId, AbyssBossRuntime> {
  const out = {} as Record<AbyssBossId, AbyssBossRuntime>;
  for (const id of ABYSS_BOSS_ORDER) {
    const spec = ABYSS_BOSSES[id];
    out[id] = {
      id,
      x: spec.homeX,
      y: spec.homeY,
      z: spec.homeZ,
      heading: 0,
      hp: spec.maxHp,
      maxHp: spec.maxHp,
      alive: true,
      active: false,
      phase: 'patrol',
      phaseTimer: 2.0,
      enraged: false,
      shieldActive: false,
      darknessShroudSec: 0,
      telegraphText: null,
      targetX: spec.homeX,
      targetY: spec.homeY,
      targetZ: spec.homeZ,
      attackCooldown: 1.5,
      hitFlashTimer: 0,
      respawnTimer: 0,
    };
  }
  return out;
}

/** Pure multi-phase state machine for all 3 V14 Underwater Bosses */
export function stepAbyssBoss(
  boss: AbyssBossRuntime,
  params: {
    playerX: number;
    playerY: number;
    playerZ: number;
    playerSubmerged: boolean;
    dt: number;
  },
): {
  playerDamage: number;
  hitLabel: string | null;
  shroudTriggered: boolean;
  shockwaveTriggered: boolean;
} {
  const spec = ABYSS_BOSSES[boss.id];
  const { dt } = params;
  boss.hitFlashTimer = Math.max(0, boss.hitFlashTimer - dt);
  boss.darknessShroudSec = Math.max(0, boss.darknessShroudSec - dt);

  if (!boss.alive) {
    boss.active = false;
    boss.telegraphText = null;
    boss.shieldActive = false;
    boss.respawnTimer -= dt;
    if (boss.respawnTimer <= 0) {
      boss.alive = true;
      boss.hp = boss.maxHp;
      boss.x = spec.homeX;
      boss.y = spec.homeY;
      boss.z = spec.homeZ;
      boss.phase = 'patrol';
      boss.phaseTimer = 2.0;
      boss.enraged = false;
    }
    return { playerDamage: 0, hitLabel: null, shroudTriggered: false, shockwaveTriggered: false };
  }

  const distHomeToPlayer = Math.hypot(params.playerX - spec.homeX, params.playerZ - spec.homeZ);
  const distToPlayer = Math.hypot(params.playerX - boss.x, params.playerY - boss.y, params.playerZ - boss.z);
  boss.enraged = boss.hp <= boss.maxHp * 0.45;

  if (!params.playerSubmerged || distHomeToPlayer > spec.aggroRadius + 24) {
    boss.active = false;
    boss.phase = 'patrol';
    boss.telegraphText = null;
    boss.shieldActive = false;
    // Gentle patrol orbit around home
    const t = Date.now() * 0.00055;
    const tx = spec.homeX + Math.cos(t) * 12;
    const tz = spec.homeZ + Math.sin(t) * 12;
    boss.x += (tx - boss.x) * Math.min(1, dt * 1.4);
    boss.y += (spec.homeY - boss.y) * Math.min(1, dt * 1.4);
    boss.z += (tz - boss.z) * Math.min(1, dt * 1.4);
    boss.heading = Math.atan2(tx - boss.x, tz - boss.z);
    return { playerDamage: 0, hitLabel: null, shroudTriggered: false, shockwaveTriggered: false };
  }

  if (distHomeToPlayer <= spec.aggroRadius) {
    boss.active = true;
  }
  if (!boss.active) {
    return { playerDamage: 0, hitLabel: null, shroudTriggered: false, shockwaveTriggered: false };
  }

  let playerDamage = 0;
  let hitLabel: string | null = null;
  let shroudTriggered = false;
  let shockwaveTriggered = false;

  boss.phaseTimer -= dt;
  const pace = boss.enraged ? 1.25 : 1.0;

  if (boss.phase === 'patrol') {
    boss.shieldActive = boss.id === 'abyssal_warden' && boss.enraged;
    boss.telegraphText = null;
    const dx = params.playerX - boss.x;
    const dy = params.playerY - boss.y;
    const dz = params.playerZ - boss.z;
    const len = Math.max(0.1, Math.hypot(dx, dy, dz));
    boss.x += (dx / len) * 5.2 * pace * dt;
    boss.y = Math.min(-4, boss.y + (dy / len) * 3.6 * dt);
    boss.z += (dz / len) * 5.2 * pace * dt;
    boss.heading = Math.atan2(dx, dz);

    if (boss.phaseTimer <= 0) {
      const useSpecial = Math.sin(boss.hp * 0.13 + boss.x * 0.07) > 0;
      boss.targetX = params.playerX;
      boss.targetY = params.playerY;
      boss.targetZ = params.playerZ;
      if (useSpecial) {
        boss.phase = 'telegraph_special';
        boss.phaseTimer = 1.35 / pace;
        boss.telegraphText =
          boss.id === 'hollow_maw'
            ? 'WARNING: Hollow Maw coiling — Darkness Shroud & Area Bite!'
            : boss.id === 'abyssal_warden'
              ? 'WARNING: Abyssal Warden charging Energy Beam Sweep!'
              : 'WARNING: Leviathan’s Heir gathering Water Shockwave!';
      } else {
        boss.phase = 'telegraph_primary';
        boss.phaseTimer = 1.05 / pace;
        boss.telegraphText =
          boss.id === 'hollow_maw'
            ? 'WARNING: Hollow Maw lunging — dodge sideways!'
            : boss.id === 'abyssal_warden'
              ? 'WARNING: Warden firing Abyssal Energy Bolts!'
              : 'WARNING: Leviathan’s Heir sweeping across the basin!';
      }
    }
  } else if (boss.phase === 'telegraph_primary') {
    boss.heading = Math.atan2(params.playerX - boss.x, params.playerZ - boss.z);
    if (boss.phaseTimer <= 0) {
      boss.phase = 'attack_primary';
      boss.phaseTimer = 0.85;
      boss.targetX = params.playerX;
      boss.targetY = params.playerY;
      boss.targetZ = params.playerZ;
      boss.telegraphText = null;
    }
  } else if (boss.phase === 'attack_primary') {
    const dx = boss.targetX - boss.x;
    const dy = boss.targetY - boss.y;
    const dz = boss.targetZ - boss.z;
    const len = Math.max(0.1, Math.hypot(dx, dy, dz));
    const speed = boss.id === 'abyssal_warden' ? 7.5 : 15.5 * pace;
    boss.x += (dx / len) * speed * dt;
    boss.y = Math.min(-4, boss.y + (dy / len) * speed * 0.6 * dt);
    boss.z += (dz / len) * speed * dt;
    if (distToPlayer < (boss.id === 'abyssal_warden' ? 8.5 : 6.2) && boss.attackCooldown <= 0) {
      playerDamage = spec.primaryDamage;
      hitLabel =
        boss.id === 'hollow_maw'
          ? 'Hollow Maw Lunge'
          : boss.id === 'abyssal_warden'
            ? 'Warden Energy Volley'
            : 'Leviathan Tail Sweep';
      boss.attackCooldown = 1.4;
    }
    if (boss.phaseTimer <= 0) {
      boss.phase = boss.id === 'abyssal_warden' ? 'shielded' : 'vulnerable';
      boss.phaseTimer = boss.id === 'abyssal_warden' ? 2.2 : 2.6;
      boss.shieldActive = boss.id === 'abyssal_warden';
      boss.telegraphText =
        boss.phase === 'vulnerable'
          ? `${spec.name} exposed — STRIKE NOW (+50% dmg)!`
          : 'Warden Energy Shield Active — wait for overheat!';
    }
  } else if (boss.phase === 'telegraph_special') {
    if (boss.phaseTimer <= 0) {
      boss.phase = 'attack_special';
      boss.phaseTimer = 1.0;
      boss.telegraphText = null;
      if (boss.id === 'hollow_maw') {
        boss.darknessShroudSec = 4.2;
        shroudTriggered = true;
      } else {
        shockwaveTriggered = true;
      }
      if (distToPlayer < 14.5) {
        playerDamage = spec.specialDamage;
        hitLabel =
          boss.id === 'hollow_maw'
            ? 'Abyssal Area Bite'
            : boss.id === 'abyssal_warden'
              ? 'First Dynasty Beam Sweep'
              : 'Abyssal Water Shockwave';
      }
    }
  } else if (boss.phase === 'attack_special') {
    if (boss.phaseTimer <= 0) {
      boss.phase = 'vulnerable';
      boss.shieldActive = false;
      boss.phaseTimer = 3.2;
      boss.telegraphText = `${spec.name} recovering — VULNERABLE (+50% dmg)!`;
    }
  } else if (boss.phase === 'shielded') {
    boss.shieldActive = true;
    if (boss.phaseTimer <= 0) {
      boss.phase = 'vulnerable';
      boss.shieldActive = false;
      boss.phaseTimer = 3.0;
      boss.telegraphText = 'Warden Core Overheated — VULNERABLE (+50% dmg)!';
    }
  } else if (boss.phase === 'vulnerable') {
    boss.shieldActive = false;
    if (boss.phaseTimer <= 0) {
      boss.phase = 'patrol';
      boss.phaseTimer = 2.4 / pace;
      boss.telegraphText = null;
    }
  }

  boss.attackCooldown = Math.max(0, boss.attackCooldown - dt);
  return { playerDamage, hitLabel, shroudTriggered, shockwaveTriggered };
}

export function applyDamageToAbyssBoss(
  progression: ProgressionState,
  boss: AbyssBossRuntime,
  rawDamage: number,
): {
  damageDealt: number;
  defeatedNow: boolean;
  firstKill: boolean;
  rewardGold: number;
  rewardXp: number;
} {
  if (!boss.alive || rawDamage <= 0) {
    return { damageDealt: 0, defeatedNow: false, firstKill: false, rewardGold: 0, rewardXp: 0 };
  }
  const spec = ABYSS_BOSSES[boss.id];
  const mult = boss.shieldActive ? 0.3 : boss.phase === 'vulnerable' ? 1.5 : 1.0;
  const dmg = Math.max(1, Math.round(rawDamage * mult));
  boss.hp = Math.max(0, boss.hp - dmg);
  boss.hitFlashTimer = 0.22;
  boss.active = true;

  if (boss.hp > 0) {
    return { damageDealt: dmg, defeatedNow: false, firstKill: false, rewardGold: 0, rewardXp: 0 };
  }

  boss.alive = false;
  boss.phase = 'defeated';
  boss.shieldActive = false;
  boss.telegraphText = null;
  boss.respawnTimer = 180;

  const prevCount = progression.abyss.defeatedBossCounts[boss.id] ?? 0;
  const firstKill = prevCount === 0;
  progression.abyss.defeatedBossCounts[boss.id] = prevCount + 1;

  const rewardGold = firstKill ? spec.firstKillGold : spec.repeatGold;
  const rewardXp = firstKill ? spec.firstKillXp : spec.repeatXp;
  progression.gold += rewardGold;
  progression.xp += rewardXp;
  progression.society.profile.totalGoldEarned += rewardGold;

  if (boss.id === 'hollow_maw') {
    progressAbyssExpeditionObjective(progression, 'exp_3_blackwater_signal', 'defeat_hollow_maw');
  } else if (boss.id === 'leviathans_heir') {
    progressAbyssExpeditionObjective(progression, 'exp_4_graveyard_giants', 'defeat_leviathans_heir');
  } else if (boss.id === 'abyssal_warden') {
    progressAbyssExpeditionObjective(progression, 'exp_6_heart_below', 'defeat_abyssal_warden');
  }

  return { damageDealt: dmg, defeatedNow: true, firstKill, rewardGold, rewardXp };
}

/* ======================== 8. SIX UNDERWATER EXPEDITIONS ======================== */

export const ABYSS_EXPEDITIONS: Record<AbyssExpeditionId, AbyssExpeditionSpec> = {
  exp_1_silent_depths: {
    id: 'exp_1_silent_depths',
    code: 'DIVE I',
    title: 'The Silent Depths',
    biomeId: 'coral_veil',
    difficulty: 'Beginner',
    recommendedSuit: 'basic',
    briefing:
      'Dive into The Coral Veil, locate the shattered wreck of The Merchant’s Last Voyage, recover its specie chest, and log a local reef species.',
    targetX: 174,
    targetZ: 372,
    objectives: [
      { id: 'reach_coral_veil', label: 'Dive into The Coral Veil (-13m)' },
      { id: 'inspect_merchants_wreck', label: "Inspect The Merchant's Last Voyage" },
      { id: 'salvage_merchants_hold', label: "Recover the Merchant's Sealed Specie Chest" },
    ],
    rewardGold: 260,
    rewardXp: 210,
    rewardTitleNote: 'Unlocks Reef Explorer progress',
  },
  exp_2_coral_crown: {
    id: 'exp_2_coral_crown',
    code: 'DIVE II',
    title: 'The Coral Crown',
    biomeId: 'sunken_gardens',
    difficulty: 'Intermediate',
    recommendedSuit: 'advanced',
    briefing:
      'Recover the Coral-Bound Tide Coronet and descend into The Sunken Gardens to unlock the Three Ancient Seals of the First Dynasty.',
    targetX: 250,
    targetZ: 450,
    objectives: [
      { id: 'recover_coral_crown', label: 'Recover the Coral-Bound Tide Coronet' },
      { id: 'reach_sunken_gardens', label: 'Descend into The Sunken Gardens (-21m)' },
      { id: 'solve_sunken_seals', label: 'Activate the Ancient Seals (Tide → Star → Crown)' },
    ],
    rewardGold: 380,
    rewardXp: 310,
    rewardTitleNote: 'Advances Wreck Diver & Sunken Archive lore',
  },
  exp_3_blackwater_signal: {
    id: 'exp_3_blackwater_signal',
    code: 'DIVE III',
    title: 'The Blackwater Signal',
    biomeId: 'blackwater_trench',
    difficulty: 'Advanced',
    recommendedSuit: 'deep_sea',
    briefing:
      'Bring a Deep Sea Suit and Underwater Lantern into The Blackwater Trench, retrieve the pulsing Signal Resonator, and survive The Hollow Maw.',
    targetX: 385,
    targetZ: 555,
    objectives: [
      { id: 'reach_blackwater_trench', label: 'Descend into The Blackwater Trench (-33m)' },
      { id: 'recover_trench_beacon', label: 'Recover the Blackwater Signal Resonator' },
      { id: 'defeat_hollow_maw', label: 'Defeat The Hollow Maw' },
    ],
    rewardGold: 520,
    rewardXp: 420,
    rewardTitleNote: 'Unlocks Abyss Walker progress',
  },
  exp_4_graveyard_giants: {
    id: 'exp_4_graveyard_giants',
    code: 'DIVE IV',
    title: 'The Graveyard of Giants',
    biomeId: 'leviathan_graveyard',
    difficulty: 'Advanced',
    recommendedSuit: 'deep_sea',
    briefing:
      'Chart The Leviathan Graveyard, salvage the Silent Fleet Flagship beneath the ancient ribs, and vanquish The Leviathan’s Heir.',
    targetX: 125,
    targetZ: 565,
    objectives: [
      { id: 'reach_leviathan_graveyard', label: 'Enter The Leviathan Graveyard (-36m)' },
      { id: 'inspect_silent_fleet', label: 'Explore The Silent Fleet Flagship' },
      { id: 'defeat_leviathans_heir', label: "Vanquish The Leviathan's Heir" },
    ],
    rewardGold: 620,
    rewardXp: 490,
    rewardTitleNote: 'Unlocks Guardian Slayer progress',
  },
  exp_5_drowned_cathedral: {
    id: 'exp_5_drowned_cathedral',
    code: 'DIVE V',
    title: 'The Drowned Cathedral',
    biomeId: 'drowned_cathedral',
    difficulty: 'Legendary',
    recommendedSuit: 'exploration',
    briefing:
      'Equip the Abyssal Exploration Suit to descend -45m into The Drowned Cathedral, read the Codex of the Heart Below, and align the Celestial Dial.',
    targetX: 265,
    targetZ: 675,
    objectives: [
      { id: 'reach_drowned_cathedral', label: 'Reach The Drowned Cathedral (-45m)' },
      { id: 'read_cathedral_codex', label: 'Read the Codex of the Heart Below' },
      { id: 'solve_celestial_dial', label: 'Align the Celestial Dial (2 · 1 · 3)' },
    ],
    rewardGold: 740,
    rewardXp: 580,
    rewardTitleNote: 'Unlocks Keeper of the Deep progress',
  },
  exp_6_heart_below: {
    id: 'exp_6_heart_below',
    code: 'DIVE VI',
    title: 'The Heart Below',
    biomeId: 'drowned_cathedral',
    difficulty: 'Legendary',
    recommendedSuit: 'exploration',
    briefing:
      'Restore the three Crystal Energy Channels, defeat The Abyssal Warden, and recover the Resonant Heart-Core Fragment from the sealed First Dynasty sanctum.',
    targetX: 265,
    targetZ: 696,
    objectives: [
      { id: 'solve_energy_channels', label: 'Ignite all 3 Crystal Energy Channels' },
      { id: 'defeat_abyssal_warden', label: 'Defeat The Abyssal Warden' },
      { id: 'recover_heart_shard', label: 'Recover the Resonant Heart-Core Fragment' },
    ],
    rewardGold: 980,
    rewardXp: 780,
    rewardTitleNote: 'Unlocks Legend Beneath the Waves Title',
  },
};

export const ABYSS_EXPEDITION_ORDER: AbyssExpeditionId[] = [
  'exp_1_silent_depths',
  'exp_2_coral_crown',
  'exp_3_blackwater_signal',
  'exp_4_graveyard_giants',
  'exp_5_drowned_cathedral',
  'exp_6_heart_below',
];

export function createInitialAbyssExpeditions(): Record<AbyssExpeditionId, AbyssExpeditionProgress> {
  const out = {} as Record<AbyssExpeditionId, AbyssExpeditionProgress>;
  for (const id of ABYSS_EXPEDITION_ORDER) {
    out[id] = {
      id,
      started: id === 'exp_1_silent_depths',
      objectivesDone: [],
      completed: false,
      rewardClaimed: false,
    };
  }
  return out;
}

export function createInitialAbyssState(): AbyssState {
  return {
    ownedEquipment: ['suit_basic'],
    equippedSuit: 'basic',
    discoveredBiomes: [],
    discoveredShipwrecks: [],
    collectedSalvageIds: [],
    unlockedDivingBellIds: ['bell_coral_veil'],
    marineJournal: {},
    sealSequenceProgress: [],
    celestialDialValues: [1, 3, 1],
    energyChannelsLit: [],
    solvedPuzzleIds: [],
    discoveredArchiveIds: [],
    defeatedBossCounts: {
      hollow_maw: 0,
      abyssal_warden: 0,
      leviathans_heir: 0,
    },
    expeditions: createInitialAbyssExpeditions(),
    activeExpeditionId: 'exp_1_silent_depths',
    deepestDepthMeters: 0,
    totalSalvageCollected: 0,
    totalAbyssDives: 0,
    emergencyAscents: 0,
  };
}

export function startAbyssExpedition(
  progression: ProgressionState,
  expeditionId: AbyssExpeditionId,
): { ok: boolean; message: string } {
  const spec = ABYSS_EXPEDITIONS[expeditionId];
  const prog = progression.abyss.expeditions[expeditionId];
  if (!spec || !prog) return { ok: false, message: 'Expedition not found.' };
  prog.started = true;
  progression.abyss.activeExpeditionId = expeditionId;
  return {
    ok: true,
    message: `Tracking ${spec.code}: ${spec.title} (${ABYSS_BIOMES[spec.biomeId].name}).`,
  };
}

export function progressAbyssExpeditionObjective(
  progression: ProgressionState,
  expeditionId: AbyssExpeditionId,
  objectiveId: string,
): { progressedNow: boolean; completedNow: boolean; rewardGold: number; rewardXp: number } {
  const spec = ABYSS_EXPEDITIONS[expeditionId];
  const prog = progression.abyss.expeditions[expeditionId];
  if (!spec || !prog) {
    return { progressedNow: false, completedNow: false, rewardGold: 0, rewardXp: 0 };
  }
  if (!spec.objectives.some((o) => o.id === objectiveId) || prog.objectivesDone.includes(objectiveId)) {
    return { progressedNow: false, completedNow: false, rewardGold: 0, rewardXp: 0 };
  }
  prog.started = true;
  prog.objectivesDone.push(objectiveId);

  const allDone = spec.objectives.every((o) => prog.objectivesDone.includes(o.id));
  if (allDone && !prog.completed) {
    prog.completed = true;
    if (!prog.rewardClaimed) {
      prog.rewardClaimed = true;
      progression.gold += spec.rewardGold;
      progression.xp += spec.rewardXp;
      progression.society.profile.totalGoldEarned += spec.rewardGold;
      // Auto-advance active expedition to next uncompleted one
      const nextUnfinished = ABYSS_EXPEDITION_ORDER.find(
        (id) => !progression.abyss.expeditions[id].completed,
      );
      progression.abyss.activeExpeditionId = nextUnfinished ?? null;
      return {
        progressedNow: true,
        completedNow: true,
        rewardGold: spec.rewardGold,
        rewardXp: spec.rewardXp,
      };
    }
  }
  return { progressedNow: true, completedNow: false, rewardGold: 0, rewardXp: 0 };
}

/* ======================== 9. INTERACTION RESOLVERS (BIOMES, WRECKS, SALVAGE, PUZZLES, ARCHIVES, SONAR) ======================== */

export function recordAbyssBiomeDiscovery(
  progression: ProgressionState,
  biomeId: AbyssBiomeId,
): { discoveredNow: boolean; biome: AbyssBiomeSpec } {
  const biome = ABYSS_BIOMES[biomeId];
  // Unlock corresponding Diving Bell station upon discovering biome
  const bell = DIVING_BELL_STATIONS.find((b) => b.biomeId === biomeId);
  if (bell && !progression.abyss.unlockedDivingBellIds.includes(bell.id)) {
    progression.abyss.unlockedDivingBellIds.push(bell.id);
  }

  // Trigger expedition reach objectives cleanly
  if (biomeId === 'coral_veil') {
    progressAbyssExpeditionObjective(progression, 'exp_1_silent_depths', 'reach_coral_veil');
  } else if (biomeId === 'sunken_gardens') {
    progressAbyssExpeditionObjective(progression, 'exp_2_coral_crown', 'reach_sunken_gardens');
  } else if (biomeId === 'blackwater_trench') {
    progressAbyssExpeditionObjective(progression, 'exp_3_blackwater_signal', 'reach_blackwater_trench');
  } else if (biomeId === 'leviathan_graveyard') {
    progressAbyssExpeditionObjective(progression, 'exp_4_graveyard_giants', 'reach_leviathan_graveyard');
  } else if (biomeId === 'drowned_cathedral') {
    progressAbyssExpeditionObjective(progression, 'exp_5_drowned_cathedral', 'reach_drowned_cathedral');
  }

  if (progression.abyss.discoveredBiomes.includes(biomeId)) {
    return { discoveredNow: false, biome };
  }
  progression.abyss.discoveredBiomes.push(biomeId);
  progression.gold += biome.rewardGold;
  progression.xp += biome.rewardXp;
  progression.society.profile.totalGoldEarned += biome.rewardGold;

  if (!progression.logbook.unlockedAchievements.includes('deep_diver')) {
    progression.logbook.unlockedAchievements.push('deep_diver');
  }
  if (
    progression.abyss.discoveredBiomes.length >= ABYSS_BIOME_ORDER.length &&
    !progression.logbook.unlockedAchievements.includes('abyss_cartographer')
  ) {
    progression.logbook.unlockedAchievements.push('abyss_cartographer');
  }

  return { discoveredNow: true, biome };
}

export function recordShipwreckDiscovery(
  progression: ProgressionState,
  shipwreckId: ShipwreckId,
): { discoveredNow: boolean; wreck: ShipwreckSpec } {
  const wreck = ABYSS_SHIPWRECKS.find((w) => w.id === shipwreckId) ?? ABYSS_SHIPWRECKS[0];
  if (shipwreckId === 'wreck_merchants_last') {
    progressAbyssExpeditionObjective(progression, 'exp_1_silent_depths', 'inspect_merchants_wreck');
  } else if (shipwreckId === 'wreck_silent_fleet') {
    progressAbyssExpeditionObjective(progression, 'exp_4_graveyard_giants', 'inspect_silent_fleet');
  }

  if (progression.abyss.discoveredShipwrecks.includes(shipwreckId)) {
    return { discoveredNow: false, wreck };
  }
  progression.abyss.discoveredShipwrecks.push(shipwreckId);
  progression.gold += wreck.discoveryGold;
  progression.xp += wreck.discoveryXp;
  progression.society.profile.totalGoldEarned += wreck.discoveryGold;
  progression.logbook.discoveredShipwrecks += 1;
  if (!progression.logbook.shipwreckNames.includes(wreck.name)) {
    progression.logbook.shipwreckNames.push(wreck.name);
  }
  return { discoveredNow: true, wreck };
}

export function collectAbyssSalvage(
  progression: ProgressionState,
  salvageId: string,
): {
  ok: boolean;
  alreadyCollected?: boolean;
  message: string;
  goldEarned: number;
  xpEarned: number;
  expeditionCompleted?: boolean;
} {
  const node = ABYSS_SALVAGE_NODES.find((s) => s.id === salvageId);
  if (!node) return { ok: false, message: 'Salvage node not found.', goldEarned: 0, xpEarned: 0 };
  if (progression.abyss.collectedSalvageIds.includes(salvageId)) {
    return {
      ok: false,
      alreadyCollected: true,
      message: `${node.name} has already been salvaged.`,
      goldEarned: 0,
      xpEarned: 0,
    };
  }

  const stats = computeAbyssDiveStats(progression);
  if (node.requiresSalvageTool && !stats.hasSalvageTool) {
    return {
      ok: false,
      message: `Requires the Hydraulic Salvage Cutter & Drill (Abyssal Gear [B]) to mine ${node.name}.`,
      goldEarned: 0,
      xpEarned: 0,
    };
  }

  progression.abyss.collectedSalvageIds.push(salvageId);
  progression.abyss.totalSalvageCollected += 1;

  const goldEarned = Math.round(node.rewardGold * stats.salvageYieldMult);
  const xpEarned = node.rewardXp;
  progression.gold += goldEarned;
  progression.xp += xpEarned;
  progression.society.profile.totalGoldEarned += goldEarned;
  progression.stats.treasuresFound += 1;

  // Add real trade cargo if salvage yields marine/mineral resources
  if (node.tradeGoodId && node.tradeGoodQty) {
    const existingCargo = progression.society.cargoHold.find((c) => c.goodId === node.tradeGoodId);
    if (existingCargo) {
      existingCargo.qty += node.tradeGoodQty;
    } else {
      progression.society.cargoHold.push({
        goodId: node.tradeGoodId,
        qty: node.tradeGoodQty,
        avgCost: 0,
      });
    }
  }

  // Add real treasure item to hold if salvage contains a relic/chest
  if (node.treasureTier) {
    progression.treasures.push({
      uid: `abyss_${salvageId}_${Date.now()}`,
      tier: node.treasureTier,
      name: node.name,
      value: Math.round(node.rewardGold * 0.65),
      xpValue: Math.round(node.rewardXp * 0.5),
      description: node.description,
    });
  }

  let expeditionCompleted = false;
  if (salvageId === 'salv_merchants_hold') {
    const r = progressAbyssExpeditionObjective(progression, 'exp_1_silent_depths', 'salvage_merchants_hold');
    expeditionCompleted = r.completedNow;
  } else if (salvageId === 'salv_coral_crown_pedestal') {
    const r = progressAbyssExpeditionObjective(progression, 'exp_2_coral_crown', 'recover_coral_crown');
    expeditionCompleted = r.completedNow;
  } else if (salvageId === 'salv_trench_beacon') {
    const r = progressAbyssExpeditionObjective(progression, 'exp_3_blackwater_signal', 'recover_trench_beacon');
    expeditionCompleted = r.completedNow;
  } else if (salvageId === 'salv_heart_shard') {
    const r = progressAbyssExpeditionObjective(progression, 'exp_6_heart_below', 'recover_heart_shard');
    expeditionCompleted = r.completedNow;
  }

  if (
    progression.abyss.collectedSalvageIds.length >= 6 &&
    !progression.logbook.unlockedAchievements.includes('abyssal_salvager')
  ) {
    progression.logbook.unlockedAchievements.push('abyssal_salvager');
  }

  return {
    ok: true,
    message: `Salvaged ${node.name} (+${goldEarned}g, +${xpEarned} XP)!`,
    goldEarned,
    xpEarned,
    expeditionCompleted,
  };
}

export function interactAbyssPuzzleNode(
  progression: ProgressionState,
  puzzleId: AbyssPuzzleId,
  nodeId: string,
): { ok: boolean; solvedNow: boolean; reset: boolean; message: string } {
  const puzzle = ABYSS_PUZZLES[puzzleId];
  if (!puzzle) return { ok: false, solvedNow: false, reset: false, message: 'Ancient mechanism not found.' };
  if (progression.abyss.solvedPuzzleIds.includes(puzzleId)) {
    return {
      ok: true,
      solvedNow: false,
      reset: false,
      message: `${puzzle.name} is already unlocked (${puzzle.unlocksChamberName} open).`,
    };
  }

  if (puzzle.mechanic === 'seal_sequence' && puzzle.expectedSequence) {
    const seq = progression.abyss.sealSequenceProgress;
    if (seq.includes(nodeId)) {
      return { ok: true, solvedNow: false, reset: false, message: 'This Ancient Seal is already glowing.' };
    }
    const expectedNext = puzzle.expectedSequence[seq.length];
    if (nodeId !== expectedNext) {
      progression.abyss.sealSequenceProgress = [];
      return {
        ok: true,
        solvedNow: false,
        reset: true,
        message: 'Wrong seal sequence! Seals reset — follow the tablet: TIDE → STAR → CROWN.',
      };
    }
    seq.push(nodeId);
    if (seq.length >= puzzle.expectedSequence.length) {
      progression.abyss.solvedPuzzleIds.push(puzzleId);
      progression.gold += puzzle.rewardGold;
      progression.xp += puzzle.rewardXp;
      progression.society.profile.totalGoldEarned += puzzle.rewardGold;
      progressAbyssExpeditionObjective(progression, 'exp_2_coral_crown', 'solve_sunken_seals');
      return {
        ok: true,
        solvedNow: true,
        reset: false,
        message: `${puzzle.name} Solved! ${puzzle.unlocksChamberName} unsealed (+${puzzle.rewardGold}g, +${puzzle.rewardXp} XP)!`,
      };
    }
    return {
      ok: true,
      solvedNow: false,
      reset: false,
      message: `Ancient Seal activated (${seq.length}/${puzzle.expectedSequence.length}).`,
    };
  }

  if (puzzle.mechanic === 'celestial_dial' && puzzle.targetDialValues) {
    const idx = nodeId === 'dial_0' ? 0 : nodeId === 'dial_1' ? 1 : 2;
    const nextVal = (progression.abyss.celestialDialValues[idx] % 3) + 1;
    progression.abyss.celestialDialValues[idx] = nextVal;
    const [a, b, c] = progression.abyss.celestialDialValues;
    const [ta, tb, tc] = puzzle.targetDialValues;
    if (a === ta && b === tb && c === tc) {
      progression.abyss.solvedPuzzleIds.push(puzzleId);
      progression.gold += puzzle.rewardGold;
      progression.xp += puzzle.rewardXp;
      progression.society.profile.totalGoldEarned += puzzle.rewardGold;
      progressAbyssExpeditionObjective(progression, 'exp_5_drowned_cathedral', 'solve_celestial_dial');
      return {
        ok: true,
        solvedNow: true,
        reset: false,
        message: `Celestial Dial Aligned (${a} · ${b} · ${c})! ${puzzle.unlocksChamberName} opened (+${puzzle.rewardGold}g)!`,
      };
    }
    return {
      ok: true,
      solvedNow: false,
      reset: false,
      message: `Rotated Ring ${idx + 1} to ${nextVal} — Current alignment: ${a} · ${b} · ${c} (Clue: 2 · 1 · 3).`,
    };
  }

  if (puzzle.mechanic === 'energy_channels') {
    const lit = progression.abyss.energyChannelsLit;
    if (lit.includes(nodeId)) {
      return { ok: true, solvedNow: false, reset: false, message: 'This Energy Channel is already surging.' };
    }
    lit.push(nodeId);
    if (lit.length >= puzzle.nodes.length) {
      progression.abyss.solvedPuzzleIds.push(puzzleId);
      progression.gold += puzzle.rewardGold;
      progression.xp += puzzle.rewardXp;
      progression.society.profile.totalGoldEarned += puzzle.rewardGold;
      progressAbyssExpeditionObjective(progression, 'exp_6_heart_below', 'solve_energy_channels');
      return {
        ok: true,
        solvedNow: true,
        reset: false,
        message: `All 3 Crystal Conduits Restored! ${puzzle.unlocksChamberName} unsealed (+${puzzle.rewardGold}g)!`,
      };
    }
    return {
      ok: true,
      solvedNow: false,
      reset: false,
      message: `Crystal Conduit ignited (${lit.length}/${puzzle.nodes.length}).`,
    };
  }

  return { ok: false, solvedNow: false, reset: false, message: 'Unknown mechanism.' };
}

export function recordSubmergedArchive(
  progression: ProgressionState,
  archiveId: string,
): { discoveredNow: boolean; archive: SubmergedArchiveSpec } {
  const archive = SUBMERGED_ARCHIVES.find((a) => a.id === archiveId) ?? SUBMERGED_ARCHIVES[0];
  if (archiveId === 'arch_cathedral_heart') {
    progressAbyssExpeditionObjective(progression, 'exp_5_drowned_cathedral', 'read_cathedral_codex');
  }
  if (progression.abyss.discoveredArchiveIds.includes(archiveId)) {
    return { discoveredNow: false, archive };
  }
  progression.abyss.discoveredArchiveIds.push(archiveId);
  progression.xp += archive.rewardXp;
  return { discoveredNow: true, archive };
}

/** Perform an active Sonar Pulse from player position to locate closest undiscovered/valuable target */
export function runAbyssSonarPing(params: {
  x: number;
  y: number;
  z: number;
  progression: ProgressionState;
  bosses: Record<AbyssBossId, AbyssBossRuntime>;
}): SonarPingResult | null {
  const stats = computeAbyssDiveStats(params.progression);
  const maxRange = Math.max(stats.sonarRange, stats.artifactDetectorRange);
  if (maxRange <= 0) return null;

  interface Candidate {
    kind: SonarPingResult['targetKind'];
    label: string;
    x: number;
    y: number;
    z: number;
    priority: number;
  }

  const candidates: Candidate[] = [];

  for (const s of ABYSS_SALVAGE_NODES) {
    if (!params.progression.abyss.collectedSalvageIds.includes(s.id)) {
      candidates.push({ kind: 'salvage', label: s.name, x: s.x, y: s.y, z: s.z, priority: 1.0 });
    }
  }
  for (const w of ABYSS_SHIPWRECKS) {
    if (!params.progression.abyss.discoveredShipwrecks.includes(w.id)) {
      candidates.push({ kind: 'shipwreck', label: w.name, x: w.x, y: w.y, z: w.z, priority: 0.92 });
    }
  }
  if (stats.hasArtifactDetector) {
    for (const pid of ABYSS_PUZZLE_ORDER) {
      if (!params.progression.abyss.solvedPuzzleIds.includes(pid)) {
        const p = ABYSS_PUZZLES[pid];
        const n = p.nodes[0];
        candidates.push({ kind: 'puzzle', label: p.name, x: n.x, y: n.y, z: n.z, priority: 0.9 });
      }
    }
    for (const a of SUBMERGED_ARCHIVES) {
      if (!params.progression.abyss.discoveredArchiveIds.includes(a.id)) {
        candidates.push({ kind: 'archive', label: a.title, x: a.x, y: a.y, z: a.z, priority: 0.95 });
      }
    }
  }
  for (const id of ABYSS_BOSS_ORDER) {
    const b = params.bosses[id];
    if (b?.alive) {
      candidates.push({ kind: 'boss', label: ABYSS_BOSSES[id].name, x: b.x, y: b.y, z: b.z, priority: 1.08 });
    }
  }
  for (const pocket of AIR_POCKETS) {
    candidates.push({ kind: 'air_pocket', label: pocket.name, x: pocket.x, y: pocket.y, z: pocket.z, priority: 1.25 });
  }

  let best: { cand: Candidate; dist: number; score: number } | null = null;
  for (const cand of candidates) {
    const dist = Math.hypot(cand.x - params.x, cand.y - params.y, cand.z - params.z);
    if (dist > maxRange) continue;
    const score = dist * cand.priority;
    if (!best || score < best.score) {
      best = { cand, dist, score };
    }
  }

  if (!best) return null;
  return {
    targetKind: best.cand.kind,
    label: best.cand.label,
    distance: Math.round(best.dist),
    depthMeters: Math.round(Math.abs(best.cand.y)),
    bearingRad: Math.atan2(best.cand.x - params.x, best.cand.z - params.z),
    x: best.cand.x,
    y: best.cand.y,
    z: best.cand.z,
    timestamp: Date.now(),
  };
}

/* ======================== 10. HUD SUMMARY & V1-V13 -> V14 SAVE MIGRATION ======================== */

export function buildAbyssHudSummary(params: {
  progression: ProgressionState;
  playerX: number;
  playerY: number;
  playerZ: number;
  depthMeters: number;
  oxygen: number;
  inWater: boolean;
  inAirPocket: boolean;
  inThermalVent: boolean;
  inCurrentName: string | null;
  inCoralHazard: boolean;
  sonarCooldownSec: number;
  lastSonarPing: SonarPingResult | null;
  bosses: Record<AbyssBossId, AbyssBossRuntime>;
}): AbyssHudSummary {
  const { progression } = params;
  const stats = computeAbyssDiveStats(progression);
  const biome = getAbyssBiomeAt(params.playerX, params.playerZ);
  const depthInfo = getDepthZoneInfo(params.depthMeters);

  const survivalPreview = stepAbyssSurvival({
    oxygen: params.oxygen,
    depthBelowSurface: params.depthMeters,
    inWater: params.inWater,
    inAirPocket: params.inAirPocket,
    nearDivingBell: false,
    dt: 0,
    stats,
  });

  let nearestBell: AbyssHudSummary['nearestDivingBell'] = null;
  for (const bell of DIVING_BELL_STATIONS) {
    const d = Math.hypot(params.playerX - bell.x, params.playerY - bell.bellY, params.playerZ - bell.z);
    if (!nearestBell || d < nearestBell.distance) {
      nearestBell = { id: bell.id, name: bell.name, distance: Math.round(d) };
    }
  }

  let activeAbyssBoss: AbyssHudSummary['activeAbyssBoss'] = null;
  let darknessShroudActive = false;
  for (const id of ABYSS_BOSS_ORDER) {
    const b = params.bosses[id];
    if (b?.darknessShroudSec > 0) darknessShroudActive = true;
    if (b?.active && b.alive) {
      const spec = ABYSS_BOSSES[id];
      activeAbyssBoss = {
        id,
        name: spec.name,
        title: spec.title,
        hp: Math.round(b.hp),
        maxHp: b.maxHp,
        phase: b.phase,
        shieldActive: b.shieldActive,
        telegraph: b.telegraphText,
      };
      break;
    }
  }

  const activeExpId = progression.abyss.activeExpeditionId;
  const activeExpSpec = activeExpId ? ABYSS_EXPEDITIONS[activeExpId] : null;
  const activeExpProg = activeExpId ? progression.abyss.expeditions[activeExpId] : null;

  const bossesDefeatedCount = ABYSS_BOSS_ORDER.filter(
    (id) => (progression.abyss.defeatedBossCounts[id] ?? 0) > 0,
  ).length;

  return {
    biomeId: biome?.id ?? null,
    biomeName: biome?.name ?? null,
    biomeAccentHex: biome?.accentHex ?? '#38bdf8',
    depthZone: depthInfo.zone,
    depthZoneLabel: depthInfo.label,
    depthMeters: Number(params.depthMeters.toFixed(1)),
    safeDepthMeters: stats.safeDepthMeters,
    pressureStatus: survivalPreview.pressureStatus,
    remainingDiveSeconds: survivalPreview.remainingDiveSeconds,
    equippedSuitName: stats.equippedSuitName,
    hasLantern: stats.hasLantern,
    hasSonar: stats.hasSonar,
    hasSalvageTool: stats.hasSalvageTool,
    hasBoots: stats.hasBoots,
    hasComms: stats.hasComms,
    hasArtifactDetector: stats.hasArtifactDetector,
    inAirPocket: params.inAirPocket,
    inThermalVent: params.inThermalVent,
    inCurrentName: params.inCurrentName,
    inCoralHazard: params.inCoralHazard,
    darknessShroudActive,
    sonarCooldownSec: Number(Math.max(0, params.sonarCooldownSec).toFixed(1)),
    lastSonarPing: params.lastSonarPing,
    activeExpeditionTitle: activeExpSpec ? `${activeExpSpec.code}: ${activeExpSpec.title}` : null,
    activeExpeditionProgress:
      activeExpSpec && activeExpProg
        ? `${activeExpProg.objectivesDone.length}/${activeExpSpec.objectives.length} objectives`
        : null,
    activeExpeditionTarget: activeExpSpec
      ? { x: activeExpSpec.targetX, z: activeExpSpec.targetZ, label: activeExpSpec.title }
      : null,
    discoveredBiomesCount: progression.abyss.discoveredBiomes.length,
    discoveredSpeciesCount: Object.keys(progression.abyss.marineJournal).length,
    totalSpeciesCount: MARINE_SPECIES_ORDER.length,
    salvageCount: progression.abyss.collectedSalvageIds.length,
    totalSalvageCount: ABYSS_SALVAGE_NODES.length,
    solvedPuzzlesCount: progression.abyss.solvedPuzzleIds.length,
    totalPuzzlesCount: ABYSS_PUZZLE_ORDER.length,
    bossesDefeatedCount,
    nearestDivingBell: nearestBell,
    activeAbyssBoss,
  };
}

/** Migrate V1-V13 saves seamlessly into V14 AbyssState */
export function sanitizeAbyssState(raw: Partial<AbyssState> | undefined): AbyssState {
  const base = createInitialAbyssState();
  if (!raw || typeof raw !== 'object') return base;

  const validEquipSet = new Set(ABYSS_EQUIPMENT_CATALOG.map((e) => e.id));
  const ownedEquip = Array.isArray(raw.ownedEquipment)
    ? raw.ownedEquipment.filter((id): id is AbyssEquipmentId => validEquipSet.has(id))
    : [];
  if (!ownedEquip.includes('suit_basic')) ownedEquip.unshift('suit_basic');

  const equippedSuit: DivingSuitTier =
    raw.equippedSuit && DIVING_SUIT_ORDER.includes(raw.equippedSuit) ? raw.equippedSuit : 'basic';

  const validBiomes = new Set(ABYSS_BIOME_ORDER);
  const discoveredBiomes = Array.isArray(raw.discoveredBiomes)
    ? Array.from(new Set(raw.discoveredBiomes.filter((b): b is AbyssBiomeId => validBiomes.has(b))))
    : [];

  const validWrecks = new Set(ABYSS_SHIPWRECKS.map((w) => w.id));
  const discoveredShipwrecks = Array.isArray(raw.discoveredShipwrecks)
    ? Array.from(new Set(raw.discoveredShipwrecks.filter((w): w is ShipwreckId => validWrecks.has(w))))
    : [];

  const validSalvage = new Set(ABYSS_SALVAGE_NODES.map((s) => s.id));
  const collectedSalvageIds = Array.isArray(raw.collectedSalvageIds)
    ? Array.from(new Set(raw.collectedSalvageIds.filter((s): s is string => validSalvage.has(s))))
    : [];

  const validBells = new Set(DIVING_BELL_STATIONS.map((b) => b.id));
  const unlockedBells = Array.isArray(raw.unlockedDivingBellIds)
    ? Array.from(new Set(raw.unlockedDivingBellIds.filter((b): b is string => validBells.has(b))))
    : [];
  if (!unlockedBells.includes('bell_coral_veil')) unlockedBells.unshift('bell_coral_veil');

  const marineJournal: AbyssState['marineJournal'] = {};
  if (raw.marineJournal && typeof raw.marineJournal === 'object') {
    for (const spId of MARINE_SPECIES_ORDER) {
      const entry = raw.marineJournal[spId];
      if (entry && typeof entry.sightings === 'number') {
        marineJournal[spId] = {
          speciesId: spId,
          discoveredAt: typeof entry.discoveredAt === 'number' ? entry.discoveredAt : Date.now(),
          sightings: Math.max(1, Math.floor(entry.sightings)),
          biomeFound: validBiomes.has(entry.biomeFound) ? entry.biomeFound : 'coral_veil',
        };
      }
    }
  }

  const dialRaw = Array.isArray(raw.celestialDialValues) && raw.celestialDialValues.length === 3
    ? raw.celestialDialValues
    : base.celestialDialValues;
  const celestialDialValues: [number, number, number] = [
    Math.max(1, Math.min(3, Math.floor(Number(dialRaw[0]) || 1))),
    Math.max(1, Math.min(3, Math.floor(Number(dialRaw[1]) || 3))),
    Math.max(1, Math.min(3, Math.floor(Number(dialRaw[2]) || 1))),
  ];

  const validPuzzles = new Set(ABYSS_PUZZLE_ORDER);
  const solvedPuzzleIds = Array.isArray(raw.solvedPuzzleIds)
    ? Array.from(new Set(raw.solvedPuzzleIds.filter((p): p is AbyssPuzzleId => validPuzzles.has(p))))
    : [];

  const validArchives = new Set(SUBMERGED_ARCHIVES.map((a) => a.id));
  const discoveredArchiveIds = Array.isArray(raw.discoveredArchiveIds)
    ? Array.from(new Set(raw.discoveredArchiveIds.filter((a): a is string => validArchives.has(a))))
    : [];

  const defeatedBossCounts: Record<AbyssBossId, number> = {
    hollow_maw: Math.max(0, Math.floor(Number(raw.defeatedBossCounts?.hollow_maw) || 0)),
    abyssal_warden: Math.max(0, Math.floor(Number(raw.defeatedBossCounts?.abyssal_warden) || 0)),
    leviathans_heir: Math.max(0, Math.floor(Number(raw.defeatedBossCounts?.leviathans_heir) || 0)),
  };

  const expeditions = createInitialAbyssExpeditions();
  if (raw.expeditions && typeof raw.expeditions === 'object') {
    for (const expId of ABYSS_EXPEDITION_ORDER) {
      const item = raw.expeditions[expId];
      if (!item) continue;
      expeditions[expId] = {
        id: expId,
        started: Boolean(item.started),
        objectivesDone: Array.isArray(item.objectivesDone)
          ? item.objectivesDone.filter((o): o is string => typeof o === 'string')
          : [],
        completed: Boolean(item.completed),
        rewardClaimed: Boolean(item.rewardClaimed),
      };
    }
  }

  return {
    ownedEquipment: Array.from(new Set(ownedEquip)),
    equippedSuit,
    discoveredBiomes,
    discoveredShipwrecks,
    collectedSalvageIds,
    unlockedDivingBellIds: unlockedBells,
    marineJournal,
    sealSequenceProgress: Array.isArray(raw.sealSequenceProgress)
      ? raw.sealSequenceProgress.filter((s): s is string => typeof s === 'string').slice(0, 3)
      : [],
    celestialDialValues,
    energyChannelsLit: Array.isArray(raw.energyChannelsLit)
      ? Array.from(new Set(raw.energyChannelsLit.filter((c): c is string => typeof c === 'string')))
      : [],
    solvedPuzzleIds,
    discoveredArchiveIds,
    defeatedBossCounts,
    expeditions,
    activeExpeditionId:
      raw.activeExpeditionId && ABYSS_EXPEDITION_ORDER.includes(raw.activeExpeditionId)
        ? raw.activeExpeditionId
        : base.activeExpeditionId,
    deepestDepthMeters: Math.max(0, Number(raw.deepestDepthMeters) || 0),
    totalSalvageCollected: Math.max(collectedSalvageIds.length, Math.floor(Number(raw.totalSalvageCollected) || 0)),
    totalAbyssDives: Math.max(0, Math.floor(Number(raw.totalAbyssDives) || 0)),
    emergencyAscents: Math.max(0, Math.floor(Number(raw.emergencyAscents) || 0)),
  };
}
