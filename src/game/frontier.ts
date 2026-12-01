import type {
  DivingGearId,
  FrontierState,
  IslandId,
  ProgressionState,
  RegionId,
  TreasureTier,
  UnderwaterSiteId,
} from './types';

/* ======================== 1. WORLD REGIONS & ACCESS ======================== */

export interface RegionConfig {
  id: RegionId;
  name: string;
  subtitle: string;
  centerX: number;
  centerZ: number;
  radius: number;
  dangerLabel: string;
  description: string;
  atmosphereTint: number;
  fogTint: number;
  accentHex: string;
  islandIds: IslandId[];
  unlockRequirementText: string;
  completionRewardGold: number;
  completionRewardXp: number;
  completionRewardTitle: string;
}

export const WORLD_REGIONS: Record<RegionId, RegionConfig> = {
  core_archipelago: {
    id: 'core_archipelago',
    name: 'The Core Archipelago',
    subtitle: 'Known Pirate Seas',
    centerX: 0,
    centerZ: 135,
    radius: 270,
    dangerLabel: 'Low–Moderate',
    description:
      'The familiar crossroads of Tortuga Harbor, Skull Island, Ironwall Bastion, and The Misty Island.',
    atmosphereTint: 0x62b7de,
    fogTint: 0x7bc2e0,
    accentHex: '#38bdf8',
    islandIds: ['tortuga', 'skull_island', 'forgotten_fortress', 'misty_island'],
    unlockRequirementText: 'Charted from the start of your voyage',
    completionRewardGold: 350,
    completionRewardXp: 260,
    completionRewardTitle: 'Master of the Core Sea',
  },
  shattered_archipelago: {
    id: 'shattered_archipelago',
    name: 'The Shattered Archipelago',
    subtitle: 'Tropical Frontier Isles',
    centerX: 525,
    centerZ: 120,
    radius: 280,
    dangerLabel: 'Moderate–High',
    description:
      'Sun-drenched eastern reefs hiding peaceful fishing harbors, fortified pirate coves, overgrown stone temples, and fog-bound wreck shores.',
    atmosphereTint: 0x45c7d6,
    fogTint: 0x76d6df,
    accentHex: '#2dd4bf',
    islandIds: ['palm_haven', 'skull_reach', 'verdant_ruins', 'whispering_cove'],
    unlockRequirementText: 'Open to explore east of Skull Island',
    completionRewardGold: 520,
    completionRewardXp: 380,
    completionRewardTitle: 'Cartographer of the Shattered Isles',
  },
  crownfall_coast: {
    id: 'crownfall_coast',
    name: 'Crownfall Coast',
    subtitle: 'Seat of the Royal Navy',
    centerX: -470,
    centerZ: -85,
    radius: 230,
    dangerLabel: 'Lawful / High (Outlaws)',
    description:
      'Western maritime realm dominated by the walled capital of Crownfall, its Grand Market, Royal Shipyard, and Naval Fortress.',
    atmosphereTint: 0x66a8db,
    fogTint: 0x89bee0,
    accentHex: '#60a5fa',
    islandIds: ['crownfall'],
    unlockRequirementText: 'Open to sail west of Tortuga Harbor (Royal Navy watches outlaws)',
    completionRewardGold: 450,
    completionRewardXp: 320,
    completionRewardTitle: 'Envoy of Crownfall',
  },
  sunken_kingdom: {
    id: 'sunken_kingdom',
    name: 'The Sunken Kingdom',
    subtitle: 'Submerged Lost Civilization',
    centerX: 265,
    centerZ: 465,
    radius: 170,
    dangerLabel: 'High (Deep Underwater)',
    description:
      'A glowing aquamarine caldera where an ancient sea civilization lies drowned beneath the waves—complete with coral gardens, sunken archives, and the Abyssal Guardian.',
    atmosphereTint: 0x165e7a,
    fogTint: 0x0f4d66,
    accentHex: '#22d3ee',
    islandIds: [],
    unlockRequirementText: 'Own Basic Diving Gear OR reach Captain Rank Lv.2',
    completionRewardGold: 780,
    completionRewardXp: 560,
    completionRewardTitle: 'Scholar of the Sunken Crown',
  },
  ashen_frontier: {
    id: 'ashen_frontier',
    name: 'The Ashen Frontier',
    subtitle: 'Volcanic Caldera Sea',
    centerX: -410,
    centerZ: 455,
    radius: 210,
    dangerLabel: 'Extreme (Volcanic Hazards)',
    description:
      'Smoldering northwestern basalt peaks, glowing magma pools, and steam vents guarding veins of priceless Volcanic Obsidian.',
    atmosphereTint: 0x5e342b,
    fogTint: 0x52312a,
    accentHex: '#f97316',
    islandIds: ['ashen_frontier'],
    unlockRequirementText: 'Reach Captain Rank Lv.2 OR discover 4+ islands',
    completionRewardGold: 660,
    completionRewardXp: 480,
    completionRewardTitle: 'Ashen Frontier Pioneer',
  },
  far_meridian: {
    id: 'far_meridian',
    name: 'The Far Meridian',
    subtitle: 'Stormglass Expanse & Uncharted North',
    centerX: 85,
    centerZ: 980,
    radius: 520,
    dangerLabel: 'Extreme (Currents, Ice & Maelstroms)',
    description:
      'A vast uncharted maritime frontier beyond the known trade routes—home to New Haven Outpost, Stormglass Island, The Frostbound Coast, The Sunken Frontier, and The Last Horizon Observatory.',
    atmosphereTint: 0x204b75,
    fogTint: 0x3b6787,
    accentHex: '#38e8ff',
    islandIds: ['new_haven', 'stormglass_island', 'frostbound_coast', 'last_horizon'],
    unlockRequirementText: 'Open to sail far north beyond Misty Island & Sunken Kingdom',
    completionRewardGold: 1200,
    completionRewardXp: 850,
    completionRewardTitle: 'Navigator of the Far Meridian',
  },
  veil_of_stars: {
    id: 'veil_of_stars',
    name: 'The Veil of Stars',
    subtitle: 'Bioluminescent Celestial Frontier',
    centerX: 930,
    centerZ: 740,
    radius: 440,
    dangerLabel: 'Perilous (Stellar Fog, Tides & Currents)',
    description:
      'A star-crowned eastern ocean where First Dynasty astronomers aligned hidden islands, tidal vaults, and the Grand Astral Observatory beneath luminous indigo waters.',
    atmosphereTint: 0x1a1e4d,
    fogTint: 0x22265c,
    accentHex: '#7ef2ff',
    islandIds: ['starfall_atoll', 'moonwake_island', 'broken_constellation', 'astral_observatory'],
    unlockRequirementText: "Charted by celestial navigation east-northeast of the Core Sea (follow The Navigator's Crown)",
    completionRewardGold: 1400,
    completionRewardXp: 980,
    completionRewardTitle: 'The Star Navigator',
  },
};

export const REGION_ORDER: RegionId[] = [
  'core_archipelago',
  'shattered_archipelago',
  'crownfall_coast',
  'sunken_kingdom',
  'ashen_frontier',
  'far_meridian',
  'veil_of_stars',
];

export function createInitialFrontierState(): FrontierState {
  return {
    unlockedRegions: [
      'core_archipelago',
      'shattered_archipelago',
      'crownfall_coast',
      'far_meridian',
      'veil_of_stars',
    ],
    discoveredRegions: ['core_archipelago'],
    ownedDivingGear: [],
    discoveredUnderwaterSites: [],
    collectedUnderwaterRelicIds: [],
    discoveryTimestamps: { tortuga: Date.now() },
    verdantRunesActivated: [],
    verdantPuzzleSolved: false,
    verdantGuardianDefeated: false,
    abyssalGuardianDefeated: false,
    harvestedMineralNodeIds: [],
    fishCaughtCount: 0,
    volcanicMineralsHarvested: 0,
    claimedRegionRewardIds: [],
  };
}

/** Determine which geographical region an (x, z) coordinate belongs to */
export function getRegionAtCoord(x: number, z: number): RegionId {
  // V19 The Veil of Stars lies east-northeast around (930, 740)
  const veil = WORLD_REGIONS.veil_of_stars;
  if (
    Math.hypot(x - veil.centerX, z - veil.centerZ) <= veil.radius ||
    (x >= 680 && z >= 440)
  ) {
    return 'veil_of_stars';
  }
  // Northern Far Meridian frontier starts north of Z=650
  if (z >= 650) {
    return 'far_meridian';
  }
  // Prioritize Sunken Kingdom basin when directly over the submerged caldera
  const sunken = WORLD_REGIONS.sunken_kingdom;
  if (Math.hypot(x - sunken.centerX, z - sunken.centerZ) <= sunken.radius) {
    return 'sunken_kingdom';
  }
  const ashen = WORLD_REGIONS.ashen_frontier;
  if (Math.hypot(x - ashen.centerX, z - ashen.centerZ) <= ashen.radius) {
    return 'ashen_frontier';
  }
  const crown = WORLD_REGIONS.crownfall_coast;
  if (Math.hypot(x - crown.centerX, z - crown.centerZ) <= crown.radius) {
    return 'crownfall_coast';
  }
  const shattered = WORLD_REGIONS.shattered_archipelago;
  if (Math.hypot(x - shattered.centerX, z - shattered.centerZ) <= shattered.radius) {
    return 'shattered_archipelago';
  }
  // Nearest region fallback for open ocean lanes
  let best: RegionId = 'core_archipelago';
  let bestDist = Infinity;
  for (const id of REGION_ORDER) {
    const r = WORLD_REGIONS[id];
    const d = Math.hypot(x - r.centerX, z - r.centerZ) - r.radius * 0.45;
    if (d < bestDist) {
      bestDist = d;
      best = id;
    }
  }
  return best;
}

/** Check and dynamically unlock frontier regions when progression milestones are met */
export function evaluateRegionUnlocks(progression: ProgressionState): RegionId[] {
  const frontier = progression.frontier;
  const newlyUnlocked: RegionId[] = [];

  const canUnlockSunken =
    frontier.ownedDivingGear.includes('diving_basic') ||
    progression.level >= 2 ||
    frontier.discoveredUnderwaterSites.length > 0;
  if (canUnlockSunken && !frontier.unlockedRegions.includes('sunken_kingdom')) {
    frontier.unlockedRegions.push('sunken_kingdom');
    newlyUnlocked.push('sunken_kingdom');
  }

  const canUnlockAshen =
    progression.level >= 2 ||
    progression.discoveredIslands.length >= 4 ||
    progression.discoveredIslands.includes('ashen_frontier');
  if (canUnlockAshen && !frontier.unlockedRegions.includes('ashen_frontier')) {
    frontier.unlockedRegions.push('ashen_frontier');
    newlyUnlocked.push('ashen_frontier');
  }

  return newlyUnlocked;
}

export function checkRegionAccess(
  progression: ProgressionState,
  regionId: RegionId,
): { unlocked: boolean; reason: string } {
  evaluateRegionUnlocks(progression);
  if (progression.frontier.unlockedRegions.includes(regionId)) {
    return { unlocked: true, reason: 'Charted & accessible' };
  }
  return {
    unlocked: false,
    reason: WORLD_REGIONS[regionId].unlockRequirementText,
  };
}

/* ======================== 2. DIVING EQUIPMENT & OXYGEN ======================== */

export interface DivingGearSpec {
  id: DivingGearId;
  name: string;
  description: string;
  cost: number;
  minLevel: number;
  oxygenBonus: number;
  drainMultiplier: number; // < 1 slows oxygen consumption
  swimSpeedBonus: number; // fractional bonus
  pressureResist: number; // 0..0.6 reduces deep pressure & hazard damage
  visibilityBonus: number; // extra underwater fog visibility meters
  detectorRange: number; // > 0 activates underwater treasure radar ping
}

export const DIVING_GEAR_CATALOG: DivingGearSpec[] = [
  {
    id: 'diving_basic',
    name: 'Basic Diving Gear',
    description: 'Weighted leather diving belt, brass goggles, and reed air-bladder for safe seabed dives.',
    cost: 120,
    minLevel: 1,
    oxygenBonus: 35,
    drainMultiplier: 0.85,
    swimSpeedBonus: 0.16,
    pressureResist: 0.12,
    visibilityBonus: 10,
    detectorRange: 0,
  },
  {
    id: 'diving_tank',
    name: 'Improved Oxygen Tank',
    description: 'Pressurized copper diving cylinder that dramatically extends underwater breath endurance.',
    cost: 240,
    minLevel: 1,
    oxygenBonus: 60,
    drainMultiplier: 0.76,
    swimSpeedBonus: 0.05,
    pressureResist: 0.1,
    visibilityBonus: 0,
    detectorRange: 0,
  },
  {
    id: 'diving_suit',
    name: 'Reinforced Diving Suit',
    description: 'Canvas-and-brass pressure suit built for the Deep Trench, speeding swim strokes and dampening impacts.',
    cost: 340,
    minLevel: 2,
    oxygenBonus: 25,
    drainMultiplier: 0.9,
    swimSpeedBonus: 0.24,
    pressureResist: 0.35,
    visibilityBonus: 4,
    detectorRange: 0,
  },
  {
    id: 'diving_lantern',
    name: 'Exploration Lantern',
    description: 'Sealed oil-and-phosphor deep lantern that pierces abyssal darkness across sunken temples.',
    cost: 210,
    minLevel: 1,
    oxygenBonus: 0,
    drainMultiplier: 1.0,
    swimSpeedBonus: 0,
    pressureResist: 0,
    visibilityBonus: 26,
    detectorRange: 0,
  },
  {
    id: 'diving_detector',
    name: 'Underwater Treasure Detector',
    description: 'Resonant brass sounding-compass that pings the bearing and distance to sunken relics within 160m.',
    cost: 300,
    minLevel: 2,
    oxygenBonus: 0,
    drainMultiplier: 1.0,
    swimSpeedBonus: 0.05,
    pressureResist: 0,
    visibilityBonus: 6,
    detectorRange: 160,
  },
];

export interface DivingStats {
  maxOxygen: number;
  drainRatePerSec: number;
  swimSpeedMult: number;
  pressureResist: number;
  visibilityRange: number;
  detectorRange: number;
  hasLantern: boolean;
  hasDetector: boolean;
}

export function getDivingStats(ownedGear: DivingGearId[]): DivingStats {
  let maxOxygen = 100;
  let drainMult = 1.0;
  let swimSpeedMult = 1.0;
  let pressureResist = 0;
  let visibilityRange = 28;
  let detectorRange = 0;

  for (const id of ownedGear) {
    const spec = DIVING_GEAR_CATALOG.find((g) => g.id === id);
    if (!spec) continue;
    maxOxygen += spec.oxygenBonus;
    drainMult *= spec.drainMultiplier;
    swimSpeedMult += spec.swimSpeedBonus;
    pressureResist = Math.min(0.6, pressureResist + spec.pressureResist);
    visibilityRange += spec.visibilityBonus;
    detectorRange = Math.max(detectorRange, spec.detectorRange);
  }

  return {
    maxOxygen,
    drainRatePerSec: Number((5.2 * drainMult).toFixed(2)),
    swimSpeedMult: Number(swimSpeedMult.toFixed(2)),
    pressureResist: Number(pressureResist.toFixed(2)),
    visibilityRange,
    detectorRange,
    hasLantern: ownedGear.includes('diving_lantern'),
    hasDetector: detectorRange > 0,
  };
}

export function purchaseDivingGear(
  progression: ProgressionState,
  gearId: DivingGearId,
): { ok: boolean; message: string; unlockedRegions?: RegionId[] } {
  const spec = DIVING_GEAR_CATALOG.find((g) => g.id === gearId);
  if (!spec) return { ok: false, message: 'Diving gear not found.' };
  if (progression.frontier.ownedDivingGear.includes(gearId)) {
    return { ok: false, message: `${spec.name} is already equipped.` };
  }
  if (progression.level < spec.minLevel) {
    return { ok: false, message: `Requires Captain Rank Lv.${spec.minLevel}.` };
  }
  if (progression.gold < spec.cost) {
    return { ok: false, message: `Need ${spec.cost} Gold (you have ${progression.gold}g).` };
  }

  progression.gold -= spec.cost;
  progression.frontier.ownedDivingGear.push(gearId);
  const unlockedRegions = evaluateRegionUnlocks(progression);

  return {
    ok: true,
    message: `Equipped ${spec.name}!`,
    unlockedRegions,
  };
}

/** Step player oxygen and drowning damage cleanly when diving or surfacing */
export function stepUnderwaterOxygen(params: {
  oxygen: number;
  depthBelowSurface: number; // meters (> 0.6 = submerged)
  dt: number;
  stats: DivingStats;
}): {
  oxygen: number;
  lowWarning: boolean;
  drowningDamage: number;
  isSubmerged: boolean;
} {
  const { dt, stats } = params;
  const isSubmerged = params.depthBelowSurface > 0.65;
  let oxygen = Math.max(0, Math.min(stats.maxOxygen, params.oxygen));
  let drowningDamage = 0;

  if (!isSubmerged) {
    // Rapid fresh-air refill at or above the surface
    oxygen = Math.min(stats.maxOxygen, oxygen + Math.max(36, stats.maxOxygen * 0.36) * dt);
  } else {
    // Deep trench pressure slightly increases oxygen draw unless wearing diving suit
    const depthPressure = 1 + Math.max(0, params.depthBelowSurface - 12) * 0.025 * (1 - stats.pressureResist);
    oxygen = Math.max(0, oxygen - stats.drainRatePerSec * depthPressure * dt);
    if (oxygen <= 0) {
      drowningDamage = 7.5 * (1 - stats.pressureResist * 0.35) * dt;
    }
  }

  const lowWarning = isSubmerged && oxygen / Math.max(1, stats.maxOxygen) <= 0.25;
  return { oxygen, lowWarning, drowningDamage, isSubmerged };
}

/* ======================== 3. THE SUNKEN KINGDOM & SEABED ======================== */

export interface UnderwaterSiteConfig {
  id: UnderwaterSiteId;
  name: string;
  subtitle: string;
  x: number;
  y: number; // seabed landmark depth (negative)
  z: number;
  discoverRadius: number;
  description: string;
  loreClue: string;
  rewardGold: number;
  rewardXp: number;
}

export const UNDERWATER_SITES: UnderwaterSiteConfig[] = [
  {
    id: 'coral_gardens',
    name: 'The Coral Gardens',
    subtitle: 'Bioluminescent Reef Terrace',
    x: 215,
    y: -13,
    z: 425,
    discoverRadius: 34,
    description:
      'Luminous coral arches and darting reef schools sheltering ancient merchant amphorae.',
    loreClue: 'Coral pillars point northeast toward the Drowned Archive.',
    rewardGold: 130,
    rewardXp: 110,
  },
  {
    id: 'drowned_archive',
    name: 'The Drowned Archive',
    subtitle: 'Submerged Hall of Tablets',
    x: 295,
    y: -16,
    z: 420,
    discoverRadius: 34,
    description:
      'Carved limestone colonnades where waterproof slate tablets record the fall of the Tide-Kings.',
    loreClue: 'Tablets speak of a great guardian sealed within the Deep Trench to the south-east.',
    rewardGold: 165,
    rewardXp: 140,
  },
  {
    id: 'abyssal_temple',
    name: 'The Abyssal Temple',
    subtitle: 'Sanctuary of the Sea Crown',
    x: 210,
    y: -18,
    z: 505,
    discoverRadius: 36,
    description:
      'Step-stone sunken sanctuary illuminated by emerald sea-braziers and patrolled by moray eels.',
    loreClue: 'An offering altar faces the central dome of the Lost Capital.',
    rewardGold: 185,
    rewardXp: 160,
  },
  {
    id: 'lost_capital',
    name: 'The Lost Capital',
    subtitle: 'Heart of the Sunken Kingdom',
    x: 275,
    y: -20,
    z: 485,
    discoverRadius: 40,
    description:
      'A vast drowned plaza ringed by fallen aqueducts, glowing obelisks, and the collapsed Palace Dome.',
    loreClue: 'The Royal Vault lies beyond the Deep Trench east of the capital plaza.',
    rewardGold: 240,
    rewardXp: 210,
  },
  {
    id: 'deep_trench',
    name: 'The Deep Trench',
    subtitle: 'Lair of the Abyssal Guardian',
    x: 335,
    y: -24.5,
    z: 530,
    discoverRadius: 42,
    description:
      'A precipitous dark sea-chasm pulsing with teal bioluminescence—guarded by the ancient Abyssal Guardian.',
    loreClue: 'Watch for its glowing crest before its charge; strike while it recovers!',
    rewardGold: 280,
    rewardXp: 250,
  },
  // V11 The Sunken Frontier (Far Meridian Deep Underwater Region)
  {
    id: 'meridian_astrolabe_vault',
    name: 'Meridian Astrolabe Vault',
    subtitle: 'Sunken Frontier Navigation Hub',
    x: 255,
    y: -19.5,
    z: 1080,
    discoverRadius: 38,
    description:
      'A colossal submerged bronze astrolabe anchored to the Far Meridian seabed, still radiating pale blue First Dynasty alignment lines.',
    loreClue: 'Its inner ring bears the First Dynasty observatory code: Solar 2 · Tidal 1 · Polar 3.',
    rewardGold: 320,
    rewardXp: 260,
  },
  {
    id: 'drowned_beacon_row',
    name: 'Drowned Beacon Row',
    subtitle: 'Submerged Waystation Pillars',
    x: 215,
    y: -16.5,
    z: 1045,
    discoverRadius: 34,
    description:
      'A line of crystalline stormglass route markers sunken beneath the northern shelf, guiding ancient fleets toward Last Horizon.',
    loreClue: 'Glowing prisms line the path from Stormglass Island straight to the Last Horizon Observatory.',
    rewardGold: 240,
    rewardXp: 195,
  },
  {
    id: 'abyssal_kelp_canyon',
    name: 'Abyssal Kelp Canyon',
    subtitle: 'Deep-Sea Cave & Stalker Den',
    x: 300,
    y: -22.0,
    z: 1110,
    discoverRadius: 36,
    description:
      'A bioluminescent sea-cave cleft patrolled by Abyssal Stalker sharks and strewn with sealed First Dynasty bronze capsules.',
    loreClue: 'Watch the shadows—territorial Abyssal Stalkers circle the deep relic shelf.',
    rewardGold: 290,
    rewardXp: 230,
  },
];

export interface UnderwaterRelicSpec {
  id: string;
  siteId: UnderwaterSiteId;
  name: string;
  x: number;
  y: number;
  z: number;
  tier: TreasureTier;
  bonusGold: number;
  description: string;
}

export const UNDERWATER_RELICS: UnderwaterRelicSpec[] = [
  {
    id: 'relic_coral_crown',
    siteId: 'coral_gardens',
    name: 'Pearlescent Reef Diadem',
    x: 219,
    y: -12.4,
    z: 428,
    tier: 'silver_chest',
    bonusGold: 110,
    description: 'A sea-bleached gold circlet encrusted with luminous coral pearls.',
  },
  {
    id: 'relic_archive_tablet',
    siteId: 'drowned_archive',
    name: 'Tide-King Star Tablet',
    x: 298,
    y: -15.4,
    z: 423,
    tier: 'gold_chest',
    bonusGold: 150,
    description: 'Engraved basalt chart mapping the Sunken Kingdom and Ashen Caldera.',
  },
  {
    id: 'relic_abyssal_chalice',
    siteId: 'abyssal_temple',
    name: 'Chalice of the Deep Tide',
    x: 213,
    y: -17.3,
    z: 508,
    tier: 'ancient_relic',
    bonusGold: 210,
    description: 'Ceremonial bronze-and-jade chalice radiating cool turquoise light.',
  },
  {
    id: 'relic_sunken_scepter',
    siteId: 'lost_capital',
    name: 'Scepter of the Lost Capital',
    x: 277,
    y: -19.3,
    z: 488,
    tier: 'ancient_relic',
    bonusGold: 260,
    description: 'Royal sea-stone staff recovered from the flooded Palace Dome.',
  },
  {
    id: 'relic_trench_heart',
    siteId: 'deep_trench',
    name: 'Heart of the Abyssal Vault',
    x: 342,
    y: -23.8,
    z: 536,
    tier: 'legendary_artifact',
    bonusGold: 420,
    description: 'A crystalline sea-core of unimaginable age sealed inside the Deep Trench.',
  },
  // V11 Sunken Frontier Underwater Relics
  {
    id: 'relic_meridian_astrolabe',
    siteId: 'meridian_astrolabe_vault',
    name: 'First Dynasty Meridian Astrolabe',
    x: 258,
    y: -18.8,
    z: 1083,
    tier: 'legendary_artifact',
    bonusGold: 440,
    description: 'Precision bronze celestial disk capable of plotting courses through the Far Meridian Maelstrom.',
  },
  {
    id: 'relic_drowned_prism',
    siteId: 'drowned_beacon_row',
    name: 'Stormglass Route Prism',
    x: 218,
    y: -15.8,
    z: 1048,
    tier: 'ancient_relic',
    bonusGold: 270,
    description: 'Uncracked crystalline beacon core recovered from Drowned Beacon Row.',
  },
  {
    id: 'relic_kelp_capsule',
    siteId: 'abyssal_kelp_canyon',
    name: 'Sealed Navigator Star-Scroll',
    x: 303,
    y: -21.2,
    z: 1114,
    tier: 'gold_chest',
    bonusGold: 230,
    description: 'Wax-sealed bronze tube holding pre-Drowning charts of the Last Horizon Observatory.',
  },
];

/** Continuous ocean seabed height (negative y) supporting the Sunken Kingdom & Sunken Frontier */
export function getSeabedHeightAt(x: number, z: number): number {
  let depth = -14.5 + Math.sin(x * 0.03) * 0.8 + Math.cos(z * 0.035) * 0.8;

  // Sunken Kingdom broad submerged bowl centered at (265, 465)
  const distKingdom = Math.hypot(x - 265, z - 465);
  if (distKingdom < 165) {
    const t = Math.max(0, 1 - distKingdom / 165);
    depth -= t * t * 6.2; // down to ~-20.5m across Lost Capital
  }

  // Deep Trench extra chasm around (335, 530)
  const distTrench = Math.hypot(x - 335, z - 530);
  if (distTrench < 62) {
    const t = Math.max(0, 1 - distTrench / 62);
    depth -= t * t * 6.5; // down to ~-25.5m
  }

  // V11 Sunken Frontier submerged navigation basin around (255, 1080)
  const distMeridianBasin = Math.hypot(x - 255, z - 1080);
  if (distMeridianBasin < 145) {
    const t = Math.max(0, 1 - distMeridianBasin / 145);
    depth -= t * t * 7.2; // down to ~-22m across Astrolabe Vault & Kelp Canyon
  }

  // Coral Gardens elevated reef shelf around (215, 425)
  const distCoral = Math.hypot(x - 215, z - 425);
  if (distCoral < 46) {
    const t = Math.max(0, 1 - distCoral / 46);
    depth += t * t * 3.8; // up to ~-13m
  }

  return Math.max(-27, Math.min(-9, depth));
}

export function recordUnderwaterSiteDiscovery(
  progression: ProgressionState,
  siteId: UnderwaterSiteId,
): { discovered: boolean; site?: UnderwaterSiteConfig; allFoundNow: boolean } {
  const site = UNDERWATER_SITES.find((s) => s.id === siteId);
  if (!site) return { discovered: false, allFoundNow: false };
  if (progression.frontier.discoveredUnderwaterSites.includes(siteId)) {
    return { discovered: false, site, allFoundNow: false };
  }

  progression.frontier.discoveredUnderwaterSites.push(siteId);
  progression.frontier.discoveryTimestamps[`uw_${siteId}`] = Date.now();
  if (!progression.frontier.discoveredRegions.includes('sunken_kingdom')) {
    progression.frontier.discoveredRegions.push('sunken_kingdom');
  }
  progression.gold += site.rewardGold;
  progression.society.profile.totalGoldEarned += site.rewardGold;

  if (!progression.logbook.unlockedAchievements.includes('deep_diver')) {
    progression.logbook.unlockedAchievements.push('deep_diver');
  }

  const allFoundNow = progression.frontier.discoveredUnderwaterSites.length >= UNDERWATER_SITES.length;
  if (allFoundNow && !progression.logbook.unlockedAchievements.includes('sunken_scholar')) {
    progression.logbook.unlockedAchievements.push('sunken_scholar');
  }

  return { discovered: true, site, allFoundNow };
}

/* ======================== 4. ABYSSAL GUARDIAN BOSS & WILDLIFE ======================== */

export type AbyssalGuardianPhase =
  | 'patrol'
  | 'telegraph_charge'
  | 'charge'
  | 'telegraph_shockwave'
  | 'shockwave'
  | 'vulnerable'
  | 'defeated';

export interface AbyssalGuardianState {
  x: number;
  y: number;
  z: number;
  homeX: number;
  homeY: number;
  homeZ: number;
  heading: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  active: boolean;
  phase: AbyssalGuardianPhase;
  phaseTimer: number;
  attackCooldown: number;
  chargeDirX: number;
  chargeDirZ: number;
  patternIndex: number;
}

export function createAbyssalGuardianState(): AbyssalGuardianState {
  return {
    x: 325,
    y: -21,
    z: 520,
    homeX: 325,
    homeY: -21,
    homeZ: 520,
    heading: 0,
    hp: 360,
    maxHp: 360,
    alive: true,
    active: false,
    phase: 'patrol',
    phaseTimer: 0,
    attackCooldown: 2.0,
    chargeDirX: 0,
    chargeDirZ: 1,
    patternIndex: 0,
  };
}

export function stepAbyssalGuardianAi(
  boss: AbyssalGuardianState,
  player: { x: number; y: number; z: number; isSubmerged: boolean },
  dt: number,
  time: number,
): {
  playerHitDamage: number;
  shockwaveTriggered: boolean;
  telegraphLabel: string | null;
} {
  if (!boss.alive || boss.phase === 'defeated') {
    return { playerHitDamage: 0, shockwaveTriggered: false, telegraphLabel: null };
  }

  const dx = player.x - boss.x;
  const dy = player.y - boss.y;
  const dz = player.z - boss.z;
  const dist3d = Math.hypot(dx, dy, dz);
  const engage = player.isSubmerged && dist3d < 78;
  boss.active = engage;

  if (!engage) {
    // Serene deep-trench patrol figure-eight
    boss.phase = 'patrol';
    const targetX = boss.homeX + Math.cos(time * 0.42) * 16;
    const targetZ = boss.homeZ + Math.sin(time * 0.62) * 14;
    const targetY = boss.homeY + Math.sin(time * 0.8) * 1.8;
    const pdx = targetX - boss.x;
    const pdz = targetZ - boss.z;
    boss.x += pdx * Math.min(1, dt * 1.2);
    boss.z += pdz * Math.min(1, dt * 1.2);
    boss.y += (targetY - boss.y) * Math.min(1, dt * 1.4);
    boss.heading = Math.atan2(pdx, pdz);
    return { playerHitDamage: 0, shockwaveTriggered: false, telegraphLabel: null };
  }

  boss.attackCooldown = Math.max(0, boss.attackCooldown - dt);
  boss.phaseTimer = Math.max(0, boss.phaseTimer - dt);
  let playerHitDamage = 0;
  let shockwaveTriggered = false;
  let telegraphLabel: string | null = null;

  if (boss.phase === 'patrol') {
    boss.heading = Math.atan2(dx, dz);
    const desiredDist = 16;
    if (dist3d > desiredDist) {
      const spd = 6.2;
      boss.x += (dx / dist3d) * spd * dt;
      boss.y += (dy / dist3d) * (spd * 0.7) * dt;
      boss.z += (dz / dist3d) * spd * dt;
    }
    if (boss.attackCooldown <= 0 && dist3d < 46) {
      boss.patternIndex = (boss.patternIndex + 1) % 2;
      if (boss.patternIndex === 1) {
        boss.phase = 'telegraph_charge';
        boss.phaseTimer = 1.25;
        const hLen = Math.max(0.01, Math.hypot(dx, dz));
        boss.chargeDirX = dx / hLen;
        boss.chargeDirZ = dz / hLen;
      } else {
        boss.phase = 'telegraph_shockwave';
        boss.phaseTimer = 1.45;
      }
    }
  } else if (boss.phase === 'telegraph_charge') {
    telegraphLabel = 'ABYSSAL SURGE INCOMING — DODGE SIDEWAYS!';
    boss.heading = Math.atan2(boss.chargeDirX, boss.chargeDirZ);
    if (boss.phaseTimer <= 0) {
      boss.phase = 'charge';
      boss.phaseTimer = 0.95;
    }
  } else if (boss.phase === 'charge') {
    telegraphLabel = 'ABYSSAL SURGE!';
    boss.x += boss.chargeDirX * 22 * dt;
    boss.z += boss.chargeDirZ * 22 * dt;
    boss.y += Math.max(-6, Math.min(6, dy)) * dt * 1.4;
    if (dist3d < 6.4) {
      playerHitDamage = 20;
      boss.phase = 'vulnerable';
      boss.phaseTimer = 2.6;
      boss.attackCooldown = 3.2;
    } else if (boss.phaseTimer <= 0) {
      boss.phase = 'vulnerable';
      boss.phaseTimer = 2.8;
      boss.attackCooldown = 3.0;
    }
  } else if (boss.phase === 'telegraph_shockwave') {
    telegraphLabel = 'TIDAL SHOCKWAVE CHARGING — SWIM BACK!';
    boss.heading = Math.atan2(dx, dz);
    if (boss.phaseTimer <= 0) {
      boss.phase = 'shockwave';
      boss.phaseTimer = 0.35;
      shockwaveTriggered = true;
      if (dist3d < 17) {
        playerHitDamage = 18;
      }
    }
  } else if (boss.phase === 'shockwave') {
    if (boss.phaseTimer <= 0) {
      boss.phase = 'vulnerable';
      boss.phaseTimer = 2.4;
      boss.attackCooldown = 2.9;
    }
  } else if (boss.phase === 'vulnerable') {
    telegraphLabel = 'GUARDIAN EXPOSED — STRIKE NOW (1.5× DMG)!';
    if (boss.phaseTimer <= 0) {
      boss.phase = 'patrol';
    }
  }

  // Clamp boss cleanly within deep trench bounds
  const seabed = getSeabedHeightAt(boss.x, boss.z);
  boss.y = Math.max(seabed + 2.4, Math.min(-4.2, boss.y));

  return { playerHitDamage, shockwaveTriggered, telegraphLabel };
}

export function damageAbyssalGuardian(
  boss: AbyssalGuardianState,
  rawDamage: number,
): { dealt: number; defeatedNow: boolean; vulnerableBonus: boolean } {
  if (!boss.alive || rawDamage <= 0) {
    return { dealt: 0, defeatedNow: false, vulnerableBonus: false };
  }
  const vulnerableBonus = boss.phase === 'vulnerable';
  const dealt = Math.round(rawDamage * (vulnerableBonus ? 1.5 : 1.0));
  boss.hp = Math.max(0, boss.hp - dealt);
  if (boss.hp <= 0) {
    boss.alive = false;
    boss.active = false;
    boss.phase = 'defeated';
    return { dealt, defeatedNow: true, vulnerableBonus };
  }
  return { dealt, defeatedNow: false, vulnerableBonus };
}

/* ======================== 5. VERDANT RUINS RUNE PUZZLE ======================== */

export interface VerdantRuneSpec {
  id: 'rune_sun' | 'rune_tide' | 'rune_crown';
  name: string;
  symbol: string;
  x: number;
  z: number;
  hint: string;
}

export const VERDANT_RUNE_PILLARS: VerdantRuneSpec[] = [
  {
    id: 'rune_sun',
    name: 'Sunstone Obelisk',
    symbol: 'Solar Crest',
    x: 452,
    z: 334,
    hint: 'Stands on the western temple steps overlooking the jungle bay.',
  },
  {
    id: 'rune_tide',
    name: 'Tidestone Obelisk',
    symbol: 'Wave Spiral',
    x: 478,
    z: 337,
    hint: 'Carved beside the eastern aqueduct arch.',
  },
  {
    id: 'rune_crown',
    name: 'Crownstone Obelisk',
    symbol: 'Tide Crown',
    x: 465,
    z: 358,
    hint: 'Guards the overgrown inner sanctuary altar.',
  },
];

export function activateVerdantRune(
  progression: ProgressionState,
  runeId: string,
): { activated: boolean; solvedNow: boolean; count: number; total: number; message: string } {
  const spec = VERDANT_RUNE_PILLARS.find((r) => r.id === runeId);
  if (!spec) {
    return {
      activated: false,
      solvedNow: false,
      count: progression.frontier.verdantRunesActivated.length,
      total: VERDANT_RUNE_PILLARS.length,
      message: 'Unknown ancient rune.',
    };
  }
  if (progression.frontier.verdantRunesActivated.includes(runeId)) {
    return {
      activated: false,
      solvedNow: false,
      count: progression.frontier.verdantRunesActivated.length,
      total: VERDANT_RUNE_PILLARS.length,
      message: `${spec.name} is already illuminated.`,
    };
  }

  progression.frontier.verdantRunesActivated.push(runeId);
  const count = progression.frontier.verdantRunesActivated.length;
  const total = VERDANT_RUNE_PILLARS.length;
  const solvedNow = count >= total && !progression.frontier.verdantPuzzleSolved;

  if (solvedNow) {
    progression.frontier.verdantPuzzleSolved = true;
    progression.gold += 260;
    progression.society.profile.totalGoldEarned += 260;
    if (!progression.logbook.collectiblesFound.includes('Verdant Temple Seal')) {
      progression.logbook.collectiblesFound.push('Verdant Temple Seal');
    }
    return {
      activated: true,
      solvedNow: true,
      count,
      total,
      message: 'All 3 Ancient Runes aligned! The Verdant Chamber opened (+260g) — beware the Temple Guardian!',
    };
  }

  return {
    activated: true,
    solvedNow: false,
    count,
    total,
    message: `Illuminated ${spec.name} (${count}/${total} temple seals active).`,
  };
}

/* ======================== 6. ASHEN FRONTIER HAZARDS & MINERALS ======================== */

export interface VolcanicVentSpec {
  id: string;
  x: number;
  z: number;
  radius: number;
  cycleSec: number;
  phaseOffset: number;
}

export const VOLCANIC_VENTS: VolcanicVentSpec[] = [
  { id: 'vent_caldera_north', x: -414, z: 468, radius: 5.5, cycleSec: 7.0, phaseOffset: 0.0 },
  { id: 'vent_caldera_east', x: -395, z: 452, radius: 5.2, cycleSec: 6.5, phaseOffset: 2.3 },
  { id: 'vent_lava_basin', x: -424, z: 446, radius: 6.0, cycleSec: 8.0, phaseOffset: 4.1 },
];

export interface VolcanicMineralNodeSpec {
  id: string;
  name: string;
  x: number;
  z: number;
  unitsYield: number;
  bonusGold: number;
}

export const VOLCANIC_MINERAL_NODES: VolcanicMineralNodeSpec[] = [
  { id: 'mineral_ember_1', name: 'Ember Obsidian Seam', x: -398, z: 440, unitsYield: 2, bonusGold: 90 },
  { id: 'mineral_ember_2', name: 'Caldera Magma Crystal', x: -422, z: 462, unitsYield: 2, bonusGold: 110 },
  { id: 'mineral_ember_3', name: 'Basalt Core Vein', x: -407, z: 477, unitsYield: 3, bonusGold: 135 },
  { id: 'mineral_ember_4', name: 'Scorched Cave Geode', x: -431, z: 452, unitsYield: 3, bonusGold: 145 },
];

export function evaluateVolcanicHazard(
  x: number,
  z: number,
  time: number,
): { inHazard: boolean; damagePerSec: number; reason: string | null } {
  // Check central glowing lava pool around (-412, 458)
  const distLava = Math.hypot(x - -412, z - 458);
  if (distLava < 7.2) {
    return { inHazard: true, damagePerSec: 11, reason: 'Scorching Lava Pool!' };
  }

  for (const vent of VOLCANIC_VENTS) {
    const dist = Math.hypot(x - vent.x, z - vent.z);
    if (dist < vent.radius) {
      const cycle = ((time + vent.phaseOffset) % vent.cycleSec) / vent.cycleSec;
      if (cycle > 0.65) {
        return { inHazard: true, damagePerSec: 9.5, reason: 'Erupting Steam Vent!' };
      }
    }
  }
  return { inHazard: false, damagePerSec: 0, reason: null };
}

export function harvestVolcanicMineral(
  progression: ProgressionState,
  nodeId: string,
): { harvested: boolean; unitsAdded: number; goldBonus: number; message: string } {
  const node = VOLCANIC_MINERAL_NODES.find((n) => n.id === nodeId);
  if (!node) return { harvested: false, unitsAdded: 0, goldBonus: 0, message: 'Mineral vein not found.' };
  if (progression.frontier.harvestedMineralNodeIds.includes(nodeId)) {
    return { harvested: false, unitsAdded: 0, goldBonus: 0, message: `${node.name} has already been mined.` };
  }

  progression.frontier.harvestedMineralNodeIds.push(nodeId);
  progression.frontier.volcanicMineralsHarvested += node.unitsYield;
  progression.gold += node.bonusGold;
  progression.society.profile.totalGoldEarned += node.bonusGold;

  // Add Volcanic Obsidian directly to ship trade cargo hold so player can sell it at ports!
  const existing = progression.society.cargoHold.find((c) => c.goodId === 'volcanic_obsidian');
  if (existing) {
    existing.qty += node.unitsYield;
  } else {
    progression.society.cargoHold.push({
      goodId: 'volcanic_obsidian',
      qty: node.unitsYield,
      avgCost: 35,
    });
  }

  if (
    progression.frontier.harvestedMineralNodeIds.length >= 2 &&
    !progression.logbook.unlockedAchievements.includes('ashen_prospector')
  ) {
    progression.logbook.unlockedAchievements.push('ashen_prospector');
  }

  return {
    harvested: true,
    unitsAdded: node.unitsYield,
    goldBonus: node.bonusGold,
    message: `Mined ${node.unitsYield}x Volcanic Obsidian (+${node.bonusGold}g) stowed in cargo hold!`,
  };
}

/* ======================== 7. PALM HAVEN FISHING ACTIVITY ======================== */

export const PALM_HAVEN_FISHING_SPOT = { x: 410, z: 76 };

export function performFishingCatch(
  progression: ProgressionState,
  roll: number = Math.random(),
): { catchName: string; goldBonus: number; provisionsAdded: number; cargoUnits: number } {
  progression.frontier.fishCaughtCount += 1;
  const r = Math.max(0, Math.min(0.999, roll));

  let catchName = 'Reef Snapper';
  let goldBonus = 24;
  let provisionsAdded = 1;
  let cargoUnits = 1;

  if (r > 0.78) {
    catchName = 'Golden Dorado';
    goldBonus = 52;
    provisionsAdded = 1;
    cargoUnits = 2;
  } else if (r > 0.45) {
    catchName = 'Emerald Grouper';
    goldBonus = 34;
    provisionsAdded = 1;
    cargoUnits = 1;
  }

  progression.gold += goldBonus;
  progression.society.profile.totalGoldEarned += goldBonus;
  progression.provisions = Math.min(8, progression.provisions + provisionsAdded);

  const existing = progression.society.cargoHold.find((c) => c.goodId === 'spiced_fish');
  if (existing) {
    existing.qty += cargoUnits;
  } else {
    progression.society.cargoHold.push({ goodId: 'spiced_fish', qty: cargoUnits, avgCost: 14 });
  }

  return { catchName, goldBonus, provisionsAdded, cargoUnits };
}

/* ======================== 8. EXPLORATION COMPLETION & REWARDS ======================== */

export interface RegionProgressSummary {
  regionId: RegionId;
  name: string;
  unlocked: boolean;
  discovered: boolean;
  completedPoints: number;
  totalPoints: number;
  percent: number;
  rewardClaimed: boolean;
  canClaimReward: boolean;
  nextHint: string;
}

export function computeExplorationProgress(
  progression: ProgressionState,
  allSiteIdsByRegion: Record<RegionId, string[]>,
): {
  overallPercent: number;
  totalCompleted: number;
  totalDiscoverables: number;
  regions: RegionProgressSummary[];
} {
  evaluateRegionUnlocks(progression);
  const frontier = progression.frontier;
  const regions: RegionProgressSummary[] = [];
  let totalCompleted = 0;
  let totalDiscoverables = 0;

  for (const regionId of REGION_ORDER) {
    const cfg = WORLD_REGIONS[regionId];
    const unlocked = frontier.unlockedRegions.includes(regionId);
    const discovered = frontier.discoveredRegions.includes(regionId);
    const regionSites = allSiteIdsByRegion[regionId] ?? [];

    let done = 0;
    let total = 0;
    let nextHint = 'All charted discoveries complete!';

    if (regionId === 'sunken_kingdom') {
      total = UNDERWATER_SITES.length + 1; // 5 underwater sites + Abyssal Guardian
      done = frontier.discoveredUnderwaterSites.length + (frontier.abyssalGuardianDefeated ? 1 : 0);
      const missingSite = UNDERWATER_SITES.find((s) => !frontier.discoveredUnderwaterSites.includes(s.id));
      if (missingSite) {
        nextHint = `Dive near ${missingSite.name}: ${missingSite.loreClue}`;
      } else if (!frontier.abyssalGuardianDefeated) {
        nextHint = 'Challenge the Abyssal Guardian inside The Deep Trench.';
      }
    } else {
      total = cfg.islandIds.length + regionSites.length;
      const foundIslands = cfg.islandIds.filter((id) => progression.discoveredIslands.includes(id)).length;
      const foundSites = regionSites.filter((sid) => progression.logbook.discoveredSiteIds.includes(sid)).length;
      done = foundIslands + foundSites;

      if (regionId === 'shattered_archipelago') {
        total += 1; // Verdant Ruins rune puzzle
        if (frontier.verdantPuzzleSolved) done += 1;
      } else if (regionId === 'ashen_frontier') {
        total += 1; // Harvest volcanic obsidian
        if (frontier.harvestedMineralNodeIds.length > 0) done += 1;
      }

      const missingIsland = cfg.islandIds.find((id) => !progression.discoveredIslands.includes(id));
      if (missingIsland) {
        nextHint = `Sail toward uncharted shore in ${cfg.name} (${cfg.subtitle}).`;
      } else if (foundSites < regionSites.length) {
        nextHint = `Explore hidden landmarks, caves, or archives across ${cfg.name}.`;
      } else if (regionId === 'shattered_archipelago' && !frontier.verdantPuzzleSolved) {
        nextHint = 'Align the 3 glowing rune obelisks atop Verdant Ruins.';
      } else if (regionId === 'ashen_frontier' && frontier.harvestedMineralNodeIds.length === 0) {
        nextHint = 'Mine an Ember Obsidian mineral seam inside the Ashen Frontier caldera.';
      }
    }

    const percent = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 100;
    const rewardClaimed = frontier.claimedRegionRewardIds.includes(regionId);
    const canClaimReward = percent >= 100 && !rewardClaimed;

    totalCompleted += done;
    totalDiscoverables += total;

    regions.push({
      regionId,
      name: cfg.name,
      unlocked,
      discovered,
      completedPoints: done,
      totalPoints: total,
      percent,
      rewardClaimed,
      canClaimReward,
      nextHint,
    });
  }

  const overallPercent =
    totalDiscoverables > 0 ? Math.min(100, Math.round((totalCompleted / totalDiscoverables) * 100)) : 0;

  return {
    overallPercent,
    totalCompleted,
    totalDiscoverables,
    regions,
  };
}

export function claimRegionExplorationReward(
  progression: ProgressionState,
  regionId: RegionId,
  allSiteIdsByRegion: Record<RegionId, string[]>,
): { ok: boolean; gold: number; xp: number; title?: string; message: string } {
  const summary = computeExplorationProgress(progression, allSiteIdsByRegion).regions.find(
    (r) => r.regionId === regionId,
  );
  if (!summary) return { ok: false, gold: 0, xp: 0, message: 'Region not found.' };
  if (summary.rewardClaimed) {
    return { ok: false, gold: 0, xp: 0, message: 'Regional exploration reward already claimed.' };
  }
  if (!summary.canClaimReward) {
    return { ok: false, gold: 0, xp: 0, message: `Complete 100% of ${summary.name} discoveries first (${summary.percent}%).` };
  }

  const cfg = WORLD_REGIONS[regionId];
  progression.frontier.claimedRegionRewardIds.push(regionId);
  progression.gold += cfg.completionRewardGold;
  progression.society.profile.totalGoldEarned += cfg.completionRewardGold;
  return {
    ok: true,
    gold: cfg.completionRewardGold,
    xp: cfg.completionRewardXp,
    title: cfg.completionRewardTitle,
    message: `Claimed ${cfg.name} Mastery: +${cfg.completionRewardGold}g & "${cfg.completionRewardTitle}"!`,
  };
}
