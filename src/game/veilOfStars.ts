import type { IslandId, ProgressionState } from './types';
import type {
  AstralObservatoryMechanismState,
  ConstellationId,
  ConstellationSpec,
  HiddenIslandDiscoverySpec,
  MoonPhaseId,
  MoonPhaseState,
  StarfallPuzzleState,
  TidePhaseId,
  TideState,
  TidalZoneSpec,
  VeilActivitySiteSpec,
  VeilCampaignChapterSpec,
  VeilCampaignEndingChoice,
  VeilCharacterId,
  VeilCharacterSpec,
  VeilDiscoveryMethod,
  VeilEncounterId,
  VeilEncounterSpec,
  VeilOfStarsHudSummary,
  VeilOfStarsState,
} from './veilOfStarsTypes';

/* ======================== 1. REGION GEOGRAPHY ======================== */

export const VEIL_OF_STARS_CENTER = { x: 930, z: 740, radius: 440 };

export const VEIL_ISLAND_IDS: IslandId[] = [
  'starfall_atoll',
  'moonwake_island',
  'broken_constellation',
  'astral_observatory',
];

export const VEIL_HIDDEN_DISCOVERIES: Record<string, HiddenIslandDiscoverySpec> = {
  starfall_atoll: {
    islandId: 'starfall_atoll',
    name: 'Starfall Atoll',
    constellationId: 'navigators_crown',
    revealRadius: 110,
    clueTitle: "The Navigator's Crown Bearing",
    clueText:
      "Sail East-Northeast (052°) from Tortuga or Skull Island beneath the twin apex stars of The Navigator's Crown until bioluminescent shoals glow ahead.",
    loreRecord:
      'First Dynasty sky-surveyors built Starfall Atoll as the outer gateway to the Veil of Stars, aligning standing stones with the northern crown so trade convoys could pass safely in darkness.',
    rewardGold: 220,
    rewardXp: 190,
  },
  moonwake_island: {
    islandId: 'moonwake_island',
    name: 'Moonwake Island',
    constellationId: 'silver_tide',
    revealRadius: 112,
    clueTitle: 'The Silver Tide Passage',
    clueText:
      'From Starfall Atoll, steer East-Southeast (072°–095°) beneath The Silver Tide constellation; watch the lunar swell for abandoned timber piers.',
    loreRecord:
      'Moonwake Island once housed the Tide-Keepers of the First Dynasty, whose vaulted stone chambers only open when the lunar ebb pulls the sea back from the basalt arch.',
    rewardGold: 260,
    rewardXp: 220,
  },
  broken_constellation: {
    islandId: 'broken_constellation',
    name: 'The Broken Constellation',
    constellationId: 'sundered_anchor',
    revealRadius: 118,
    clueTitle: 'The Sundered Anchor Reefs',
    clueText:
      'Track The Sundered Anchor northwest of Moonwake (or north-northeast from Starfall Atoll, 041° from Core Sea). Beware rogue swirling currents around its fractured spires.',
    loreRecord:
      'When the Great Drowning shattered the eastern shelf, an entire First Dynasty watch-fleet broke apart here—leaving shipwrecks and beacon ruins scattered across treacherous currents.',
    rewardGold: 300,
    rewardXp: 260,
  },
  astral_observatory: {
    islandId: 'astral_observatory',
    name: 'The Astral Observatory',
    constellationId: 'first_astrolabe',
    revealRadius: 120,
    clueTitle: 'The First Astrolabe Zenith',
    clueText:
      'Follow The First Astrolabe east across the star-fog beyond The Broken Constellation (1120, 920), guided by ancient sky-beams rising above the cliffside dome.',
    loreRecord:
      'Built before the Seven Seas fractured into warring realms, the Astral Observatory linked celestial bearings directly to the ancient navigation vaults of the Far Meridian and the Heart of the Abyss.',
    rewardGold: 400,
    rewardXp: 340,
  },
};

/* ======================== 2. DETERMINISTIC CONSTELLATIONS & MOON ======================== */

export const VEIL_CONSTELLATIONS: Record<ConstellationId, ConstellationSpec> = {
  navigators_crown: {
    id: 'navigators_crown',
    name: "The Navigator's Crown",
    subtitle: 'Gateway Star-Arc to Starfall Atoll',
    guideBearingDeg: 54,
    targetX: 740,
    targetZ: 540,
    targetName: 'Starfall Atoll',
    targetIslandId: 'starfall_atoll',
    stars: [
      { azimuthDeg: 44, elevationDeg: 32, magnitude: 1.0, name: 'Vela Minor' },
      { azimuthDeg: 50, elevationDeg: 41, magnitude: 1.35, name: 'Crown Apex' },
      { azimuthDeg: 54, elevationDeg: 47, magnitude: 1.5, name: 'Alden Star' },
      { azimuthDeg: 59, elevationDeg: 40, magnitude: 1.25, name: 'East Wing' },
      { azimuthDeg: 64, elevationDeg: 31, magnitude: 0.95, name: 'Tide Marker' },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [1, 3],
    ],
    navigationClue:
      'Align your prow directly beneath Crown Apex and Alden Star (054° NE). Follow the glowing blue-cyan current until Starfall Atoll rises from the mist.',
    loreText:
      'First Dynasty mariners called this five-star arc the Crown of Safe Passage—the first sign that a ship has crossed beyond ordinary trade charts.',
    accentHex: '#7ef2ff',
  },
  silver_tide: {
    id: 'silver_tide',
    name: 'The Silver Tide',
    subtitle: 'Lunar Wave Arc over Moonwake Island',
    guideBearingDeg: 58,
    targetX: 990,
    targetZ: 620,
    targetName: 'Moonwake Island',
    targetIslandId: 'moonwake_island',
    stars: [
      { azimuthDeg: 52, elevationDeg: 26, magnitude: 1.1, name: 'Ebb Star' },
      { azimuthDeg: 58, elevationDeg: 33, magnitude: 1.45, name: 'Moonwake Crest' },
      { azimuthDeg: 66, elevationDeg: 29, magnitude: 1.2, name: 'Flood Point' },
      { azimuthDeg: 72, elevationDeg: 37, magnitude: 1.3, name: 'Tidal Lantern' },
      { azimuthDeg: 79, elevationDeg: 31, magnitude: 0.95 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
    ],
    navigationClue:
      'Pair Moonwake Crest with Tidal Lantern along the eastern wave arc. Time your landing for Low Tide to enter the exposed coastal vault.',
    loreText:
      'Its sine-wave span mirrors the twice-daily breathing of the sea; ancient tide tables were calibrated whenever Moonwake Crest stood above the eastern horizon.',
    accentHex: '#93c5fd',
  },
  sundered_anchor: {
    id: 'sundered_anchor',
    name: 'The Sundered Anchor',
    subtitle: 'Warning Sign of The Broken Constellation',
    guideBearingDeg: 43,
    targetX: 840,
    targetZ: 890,
    targetName: 'The Broken Constellation',
    targetIslandId: 'broken_constellation',
    stars: [
      { azimuthDeg: 43, elevationDeg: 54, magnitude: 1.45, name: 'Anchor Ring' },
      { azimuthDeg: 43, elevationDeg: 42, magnitude: 1.2, name: 'Iron Shank' },
      { azimuthDeg: 36, elevationDeg: 35, magnitude: 1.15, name: 'West Fluke' },
      { azimuthDeg: 51, elevationDeg: 34, magnitude: 1.15, name: 'Broken Fluke' },
      { azimuthDeg: 43, elevationDeg: 29, magnitude: 1.0 },
    ],
    edges: [
      [0, 1],
      [1, 4],
      [2, 4],
      [4, 3],
    ],
    navigationClue:
      'Follow the vertical shaft from Anchor Ring down through Iron Shank (043° NE). Hold steady rudder through swirling currents around the shattered islets.',
    loreText:
      'Sailors feared its asymmetrical flukes, believing it marked the graves of vessels dragged off-course before compasses could read star-bearing.',
    accentHex: '#fcd34d',
  },
  first_astrolabe: {
    id: 'first_astrolabe',
    name: 'The First Astrolabe',
    subtitle: 'Zenith Compass of The Astral Observatory',
    guideBearingDeg: 50,
    targetX: 1120,
    targetZ: 920,
    targetName: 'The Astral Observatory',
    targetIslandId: 'astral_observatory',
    stars: [
      { azimuthDeg: 50, elevationDeg: 62, magnitude: 1.5, name: 'Polaris Prime' },
      { azimuthDeg: 44, elevationDeg: 56, magnitude: 1.2 },
      { azimuthDeg: 56, elevationDeg: 56, magnitude: 1.2 },
      { azimuthDeg: 50, elevationDeg: 49, magnitude: 1.35, name: 'Astrolabe Heart' },
      { azimuthDeg: 44, elevationDeg: 44, magnitude: 1.0 },
      { azimuthDeg: 56, elevationDeg: 44, magnitude: 1.0 },
    ],
    edges: [
      [0, 1],
      [0, 2],
      [1, 3],
      [2, 3],
      [3, 4],
      [3, 5],
      [1, 2],
    ],
    navigationClue:
      'Center your helm on the diamond axis between Polaris Prime and Astrolabe Heart (050° NE) to pierce the Stellar Fog guarding the Observatory cliffs.',
    loreText:
      'Carved onto the brass floor of every First Dynasty observatory—from the Last Horizon to the Veil of Stars—this diamond marks the crown of ancient navigation.',
    accentHex: '#c084fc',
  },
  leviathans_wake: {
    id: 'leviathans_wake',
    name: "The Leviathan's Wake",
    subtitle: 'Northern Passage Linking Far Meridian & The Veil',
    guideBearingDeg: 18,
    targetX: 410,
    targetZ: 880,
    targetName: 'Stormglass & Northern Sea Lane',
    stars: [
      { azimuthDeg: 12, elevationDeg: 38, magnitude: 1.2 },
      { azimuthDeg: 18, elevationDeg: 44, magnitude: 1.4, name: 'Stormglass Eye' },
      { azimuthDeg: 25, elevationDeg: 40, magnitude: 1.15 },
      { azimuthDeg: 31, elevationDeg: 48, magnitude: 1.3 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
    ],
    navigationClue:
      'Connects the Stormglass Lighthouse of the Far Meridian with the northern approaches of The Veil of Stars.',
    loreText:
      'Proof that the Far Meridian outposts and the Veil observatories were engineered by the same pre-Drowning navigators.',
    accentHex: '#38bdf8',
  },
  last_light: {
    id: 'last_light',
    name: 'The Last Light',
    subtitle: 'Secret Bearing of Alden Thorne',
    guideBearingDeg: 53,
    targetX: 1148,
    targetZ: 942,
    targetName: 'Sanctum of the Last Light',
    targetIslandId: 'astral_observatory',
    secretUntilChapter: 5,
    stars: [
      { azimuthDeg: 48, elevationDeg: 68, magnitude: 1.4 },
      { azimuthDeg: 53, elevationDeg: 72, magnitude: 1.5, name: 'The Last Light' },
      { azimuthDeg: 58, elevationDeg: 68, magnitude: 1.4 },
      { azimuthDeg: 53, elevationDeg: 63, magnitude: 1.3 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
    ],
    navigationClue:
      'Only appears in full alignment once the Astral Observatory Orrery is restored—pointing straight to the concealed Sanctum beneath the eastern cliff.',
    loreText:
      'The final star-pattern recorded by Alden Thorne before he vanished, proving the Veil of Stars hides a stable passage around the Great Drowning currents.',
    accentHex: '#ffd86b',
  },
};

export const CONSTELLATION_ORDER: ConstellationId[] = [
  'navigators_crown',
  'silver_tide',
  'sundered_anchor',
  'first_astrolabe',
  'leviathans_wake',
  'last_light',
];

const MOON_PHASES: Array<{ id: MoonPhaseId; label: string; illumination: number; tidalMultiplier: number }> = [
  { id: 'new_moon', label: 'New Moon (Spring Tide)', illumination: 0.08, tidalMultiplier: 1.32 },
  { id: 'waxing_crescent', label: 'Waxing Crescent', illumination: 0.28, tidalMultiplier: 1.08 },
  { id: 'first_quarter', label: 'First Quarter (Neap Tide)', illumination: 0.52, tidalMultiplier: 0.84 },
  { id: 'waxing_gibbous', label: 'Waxing Gibbous', illumination: 0.78, tidalMultiplier: 1.12 },
  { id: 'full_moon', label: 'Full Moon (Spring Tide)', illumination: 1.0, tidalMultiplier: 1.35 },
  { id: 'waning_gibbous', label: 'Waning Gibbous', illumination: 0.76, tidalMultiplier: 1.1 },
  { id: 'last_quarter', label: 'Last Quarter (Neap Tide)', illumination: 0.48, tidalMultiplier: 0.84 },
  { id: 'waning_crescent', label: 'Waning Crescent', illumination: 0.24, tidalMultiplier: 1.05 },
];

/** Deterministic lunar phase synced with Living Ocean worldDay & timeOfDay */
export function computeMoonPhase(worldDay: number, timeOfDay: number): MoonPhaseState {
  const safeDay = Math.max(1, Math.floor(Number.isFinite(worldDay) ? worldDay : 1));
  const idx = (safeDay - 1) % MOON_PHASES.length;
  const spec = MOON_PHASES[idx];
  // Moon arcs coherently across the eastern-to-western night sky
  const nightProgress = (((timeOfDay - 18) % 24) + 24) % 24;
  const arcT = Math.max(0, Math.min(1, nightProgress / 12));
  const azimuthDeg = (65 + arcT * 210) % 360;
  const elevationDeg = Math.max(12, Math.sin(arcT * Math.PI) * 58 + 14);
  return {
    phaseId: spec.id,
    label: spec.label,
    illumination: spec.illumination,
    tidalMultiplier: spec.tidalMultiplier,
    azimuthDeg: Math.round(azimuthDeg),
    elevationDeg: Math.round(elevationDeg),
  };
}

/**
 * Predictable semi-diurnal tide model (2 Low Tides at 03:00 & 15:00, 2 High Tides at 09:00 & 21:00).
 * Controlled & clear so players can plan Moonwake coastal caves & reef passages with zero guesswork.
 */
export function computeTideState(timeOfDay: number, worldDay = 1): TideState {
  const hour = (((Number.isFinite(timeOfDay) ? timeOfDay : 10) % 24) + 24) % 24;
  const moon = computeMoonPhase(worldDay, hour);
  // cos wave peaking at 09:00 & 21:00 (High Tide = 1.0), troughs at 03:00 & 15:00 (Low Tide = 0.0)
  const rad = ((hour - 9) / 12) * Math.PI * 2;
  const rawCos = Math.cos(rad); // -1..+1
  const derivative = -Math.sin(rad); // >0 rising, <0 ebbing
  const level = Math.max(0, Math.min(1, 0.5 + 0.5 * rawCos));
  const waterOffsetMeters = Number(((level - 0.5) * 1.1 * moon.tidalMultiplier).toFixed(2));

  let phase: TidePhaseId;
  let label: string;
  if (level <= 0.32) {
    phase = 'low';
    label = 'Low Tide';
  } else if (level >= 0.68) {
    phase = 'high';
    label = 'High Tide';
  } else if (derivative >= 0) {
    phase = 'rising';
    label = 'Rising Tide';
  } else {
    phase = 'ebbing';
    label = 'Ebbing Tide';
  }

  // Exact hours until nearest Low (3:00 / 15:00) and High (9:00 / 21:00) peak
  const lowTargets = [3, 15, 27];
  const highTargets = [9, 21, 33];
  const hoursToNextLowTide = Math.min(...lowTargets.filter((t) => t >= hour).map((t) => t - hour));
  const hoursToNextHighTide = Math.min(...highTargets.filter((t) => t >= hour).map((t) => t - hour));

  const lowTidePassagesOpen = level <= 0.38;
  const highTideChannelsOpen = level >= 0.62;
  const nextWindowLabel = lowTidePassagesOpen
    ? 'Low-Tide Caves OPEN now'
    : highTideChannelsOpen
      ? `High-Tide Reefs OPEN · Low Tide in ${hoursToNextLowTide.toFixed(1)}h`
      : `Low Tide in ${hoursToNextLowTide.toFixed(1)}h · High Tide in ${hoursToNextHighTide.toFixed(1)}h`;

  return {
    level,
    waterOffsetMeters,
    phase,
    label,
    lowTidePassagesOpen,
    highTideChannelsOpen,
    hoursToNextLowTide: Number(hoursToNextLowTide.toFixed(1)),
    hoursToNextHighTide: Number(hoursToNextHighTide.toFixed(1)),
    nextWindowLabel,
    springTideActive: moon.tidalMultiplier >= 1.3,
  };
}

/** Calculate true world bearing in degrees (0 = North/+Z, 90 = East/+X) from A to B */
export function computeWorldBearingDeg(fromX: number, fromZ: number, toX: number, toZ: number): number {
  const rad = Math.atan2(toX - fromX, toZ - fromZ);
  return (((rad * 180) / Math.PI) % 360 + 360) % 360;
}

/** Signed shortest angle delta in degrees (-180..+180). Positive = turn Starboard (Right) */
export function computeBearingDeltaDeg(currentHeadingDeg: number, targetBearingDeg: number): number {
  let d = (((targetBearingDeg - currentHeadingDeg) % 360) + 360) % 360;
  if (d > 180) d -= 360;
  return d;
}

/* ======================== 3. TIDAL ZONES & EXPLORATION ACTIVITIES ======================== */

export const VEIL_TIDAL_ZONES: TidalZoneSpec[] = [
  {
    id: 'tidal_moonwake_sea_cave',
    name: 'Moonwake Basalt Tidal Vault',
    islandId: 'moonwake_island',
    x: 1004,
    z: 602,
    radius: 16,
    requiredTide: 'low',
    blockedHint: 'Submerged by the current swell — return at Low Tide (around 03:00 or 15:00, or adjust Time in Pause Settings).',
    openHint: 'Low Tide has exposed the dry stone stairs into the Moonwake Tidal Vault!',
    rewardGold: 220,
    rewardXp: 195,
    collectibleName: 'Moonwake Tidal Tablet',
  },
  {
    id: 'tidal_moonwake_reef_channel',
    name: 'Moonwake Sunken Archway',
    islandId: 'moonwake_island',
    x: 970,
    z: 644,
    radius: 20,
    requiredTide: 'high',
    blockedHint: 'Shallow coral bars block the channel at Low Tide — sail or dive through at High Tide (09:00 or 21:00).',
    openHint: 'High Tide floods the reef arch — hidden underwater passage is navigable!',
    rewardGold: 190,
    rewardXp: 165,
    collectibleName: 'Silver-Tide Astrolabe Shard',
  },
];

export const VEIL_ACTIVITY_SITES: VeilActivitySiteSpec[] = [
  {
    id: 'act_chart_tortuga_wreck',
    kind: 'astral_chart_recovery',
    name: 'Drifting Star-Chart Wreckage',
    islandId: 'skull_island',
    x: 205,
    z: 168,
    interactRadius: 22,
    description: 'Shattered expedition pinnace carrying Alden Thorne’s missing Starfall Chart Fragment.',
    rewardGold: 130,
    rewardXp: 120,
    itemLabel: 'Starfall Chart Fragment I',
    grantsConstellationId: 'navigators_crown',
  },
  {
    id: 'act_starfall_markers',
    kind: 'constellation_observation',
    name: 'Starfall Stone Observatory Ring',
    islandId: 'starfall_atoll',
    x: 734,
    z: 534,
    interactRadius: 16,
    description: 'Ancient glowing monoliths aligned directly to The Navigator’s Crown & The Silver Tide.',
    rewardGold: 160,
    rewardXp: 150,
    itemLabel: 'Starfall Star-Alignment Record',
    grantsConstellationId: 'silver_tide',
  },
  {
    id: 'act_starfall_lighthouse',
    kind: 'lighthouse_restoration',
    name: 'Starfall Abandoned Navigation Tower',
    islandId: 'starfall_atoll',
    x: 756,
    z: 552,
    interactRadius: 15,
    description: 'Restore the crystal prism lens atop Starfall’s dark tower to pierce Stellar Fog.',
    rewardGold: 210,
    rewardXp: 185,
    itemLabel: 'Restored Starfall Prism Beacon',
  },
  {
    id: 'act_starfall_puzzle',
    kind: 'ancient_navigation_puzzle',
    name: 'Starfall Celestial Pillars',
    islandId: 'starfall_atoll',
    x: 744,
    z: 526,
    interactRadius: 16,
    description: 'Rotate the three star-inscribed stone pillars to unlock the concealed Observatory Lens Core.',
    rewardGold: 240,
    rewardXp: 210,
    itemLabel: 'Astral Compass Lens Core',
  },
  {
    id: 'act_moonwake_tidal_cave',
    kind: 'tidal_cave_exploration',
    name: 'Moonwake Tidal Cave',
    islandId: 'moonwake_island',
    x: 1004,
    z: 602,
    interactRadius: 16,
    requiredTide: 'low',
    description: 'Exposed only during Low Tide, concealing a dry First Dynasty tide chamber and ancient inscription.',
    rewardGold: 250,
    rewardXp: 220,
    itemLabel: 'Ancient Tidal Inscription',
    grantsConstellationId: 'sundered_anchor',
  },
  {
    id: 'act_moonwake_underwater_arch',
    kind: 'tidal_cave_exploration',
    name: 'Moonwake Submerged Archive Entrance',
    islandId: 'moonwake_island',
    x: 970,
    z: 644,
    interactRadius: 20,
    requiredTide: 'high',
    description: 'Dive or sail over the flooded coral arch during High Tide to recover a preserved expedition crate.',
    rewardGold: 230,
    rewardXp: 195,
    itemLabel: 'First Dynasty Tidal Almanac',
  },
  {
    id: 'act_broken_constellation_wreck',
    kind: 'lost_expedition_recovery',
    name: 'Wreck of The Astral Dawn',
    islandId: 'broken_constellation',
    x: 828,
    z: 882,
    interactRadius: 20,
    description: 'Alden Thorne’s abandoned flagship wedged between glowing basalt spires, holding his leather journal.',
    rewardGold: 280,
    rewardXp: 245,
    itemLabel: "Alden Thorne's Expedition Journal",
    grantsConstellationId: 'first_astrolabe',
  },
  {
    id: 'act_broken_constellation_spire',
    kind: 'lighthouse_restoration',
    name: 'Constellation Reef Beacon Spire',
    islandId: 'broken_constellation',
    x: 858,
    z: 904,
    interactRadius: 16,
    description: 'Rekindle the outer reef lantern to calm nearby rogue currents and guide friendly vessels.',
    rewardGold: 240,
    rewardXp: 210,
    itemLabel: 'Constellation Reef Signal Fire',
    grantsConstellationId: 'leviathans_wake',
  },
  {
    id: 'act_observatory_orrery',
    kind: 'ancient_navigation_puzzle',
    name: 'Grand Astral Orrery Mechanism',
    islandId: 'astral_observatory',
    x: 1120,
    z: 916,
    interactRadius: 18,
    description: 'Align the three colossal brass astronomical rings to reveal the original First Dynasty Star-Charts.',
    rewardGold: 360,
    rewardXp: 310,
    itemLabel: 'Original First Dynasty Star-Charts',
    grantsConstellationId: 'last_light',
  },
  {
    id: 'act_last_light_sanctum',
    kind: 'lost_expedition_recovery',
    name: 'Sanctum of the Last Light',
    islandId: 'astral_observatory',
    x: 1144,
    z: 938,
    interactRadius: 16,
    description: 'The hidden cliffside archive where Alden Thorne left his final testament and the Sovereign Star-Key.',
    rewardGold: 420,
    rewardXp: 360,
    itemLabel: "The Last Cartographer's Testament",
  },
];

/* ======================== 4. FIVE ORIGINAL CHARACTERS ======================== */

export const VEIL_CHARACTERS: Record<VeilCharacterId, VeilCharacterSpec> = {
  elias_northwind: {
    id: 'elias_northwind',
    name: 'Elias Northwind',
    title: 'Retired Maritime Cartographer',
    personality: 'Thoughtful, meticulous, patient, and secretive.',
    locationLabel: 'Tortuga Harbor Quay',
    islandId: 'tortuga',
    x: -11,
    z: 14,
    facing: 0.6,
    coatColor: 0x2c4259,
    hatColor: 0x1b2430,
    accentHex: '#93c5fd',
    greeting:
      'Lower your voice, Captain. Most sailors trust ink on parchment—yet my oldest friend vanished chasing a sea written only in the stars.',
    dialogueLines: [
      {
        chapterMin: 1,
        text: 'Alden Thorne charted the outer reefs beyond the Shattered Isles and found a star-pattern missing from every Royal Navy atlas: The Navigator’s Crown. Start by searching the drifting expedition wreckage off Skull Island (205, 168) to recover his first chart fragment.',
      },
      {
        chapterMin: 2,
        text: 'You hold his unfinished chart! Take my apprentice Astral Compass [9], align your bow beneath The Navigator’s Crown (054° NE), and seek Lyra Vane on Starfall Atoll.',
      },
      {
        chapterMin: 5,
        text: 'The First Dynasty did not build the Veil observatories to hoard gold—they built them so ships could outrun the Great Drowning currents.',
      },
    ],
    loreNote:
      'Elias served beside Alden Thorne for twenty years before retiring to Tortuga to guard the surviving scraps of the Veil Atlas.',
  },
  lyra_vane: {
    id: 'lyra_vane',
    name: 'Lyra Vane',
    title: 'Celestial Navigator & Explorer',
    personality: 'Curious, analytical, adventurous, and confident.',
    locationLabel: 'Starfall Atoll Stone Pier',
    islandId: 'starfall_atoll',
    x: 726,
    z: 548,
    facing: -0.9,
    coatColor: 0x1d4e63,
    hatColor: 0x283847,
    accentHex: '#7ef2ff',
    greeting:
      'You actually sailed here by star-bearing! Few captains trust the sky once the standard compass needle starts drifting.',
    dialogueLines: [
      {
        chapterMin: 1,
        text: 'Welcome to Starfall Atoll. Watch how the sky matches the brass chart inside your Astral Compass [9]: lock a constellation, watch the bearing delta, and steer straight along the starlight.',
      },
      {
        chapterMin: 2,
        text: 'Inspect the Starfall Stone Observatory Ring and rotate the three Starfall Pillars to align Horizon (1), Zenith (3), and Tide (2). That unlocks the true Astral Compass Lens Core!',
      },
      {
        chapterMin: 3,
        text: 'With the full Lens Core fitted, chart The Silver Tide east toward Moonwake Island. Remember: Moonwake’s vault opens only at Low Tide—check your Tidal Chronometer before docking.',
      },
    ],
    loreNote:
      'A prodigy expelled from the Royal Hydrographic Office for insisting that First Dynasty star-charts were still navigable.',
  },
  commander_ravenholt: {
    id: 'commander_ravenholt',
    name: 'Commander Ravenholt',
    title: 'Naval Expedition Commander',
    personality: 'Disciplined, ambitious, and politically strategic.',
    locationLabel: 'Moonwake & Observatory Approach',
    islandId: 'moonwake_island',
    x: 984,
    z: 616,
    facing: 2.3,
    coatColor: 0x7c1d26,
    hatColor: 0x161922,
    accentHex: '#fca5a5',
    greeting:
      'Stand fast, privateer. The Maritime Directorate claims priority salvage over every First Dynasty navigation vault in these waters.',
    dialogueLines: [
      {
        chapterMin: 1,
        text: 'Whoever commands the Veil trade lanes commands the Seven Seas. Do not mistake curiosity for jurisdiction.',
      },
      {
        chapterMin: 3,
        text: 'My surveyors tracked Moonwake’s tidal window for weeks. If you reach the Astral Observatory ahead of my frigate, we will settle ownership by treaty—or by broadside.',
      },
      {
        chapterMin: 5,
        text: 'You restored the Orrery yourself... Perhaps the Directorate underestimated independent captains. Choose carefully what you do with Alden Thorne’s charts.',
      },
    ],
    loreNote:
      'Dispatched with sealed orders from the Great Maritime Powers to secure First Dynasty celestial navigation before rival factions can claim it.',
  },
  starless_captain: {
    id: 'starless_captain',
    name: 'The Starless Captain',
    title: 'Rival Veil Explorer',
    personality: 'Quiet, calculating, and unpredictable.',
    locationLabel: 'The Astral Observatory Overlook',
    islandId: 'astral_observatory',
    x: 1110,
    z: 928,
    facing: -2.1,
    coatColor: 0x1e1b2e,
    hatColor: 0x0f0e17,
    accentHex: '#c084fc',
    greeting:
      'Another moth drawn to the First Dynasty’s lanterns. Do you know what happens when empires map every hidden sea?',
    dialogueLines: [
      {
        chapterMin: 1,
        text: 'The Veil of Stars remained untouched for centuries because the ordinary compass fails here. I intend to keep its secrets out of greedy admirals’ hands.',
      },
      {
        chapterMin: 4,
        text: 'My dark-sailed sloops sail by dead reckoning and shadow. Survive the Broken Constellation, and we shall meet beneath the Observatory dome.',
      },
      {
        chapterMin: 6,
        text: 'Alden Thorne saw the truth at the end: knowledge can either liberate every free sailor or forge a cage around the ocean. Now the choice falls to you.',
      },
    ],
    loreNote:
      'Once Alden Thorne’s first mate aboard The Astral Dawn, who turned against every empire seeking to weaponize the Veil routes.',
  },
  last_cartographer: {
    id: 'last_cartographer',
    name: 'Alden Thorne (The Last Cartographer)',
    title: 'Memory Echo & Testament Archive',
    personality: 'Visionary, humble, haunted by responsibility.',
    locationLabel: 'Sanctum of the Last Light',
    islandId: 'astral_observatory',
    x: 1144,
    z: 938,
    facing: 0,
    coatColor: 0x45351e,
    hatColor: 0x261c10,
    accentHex: '#ffd86b',
    greeting:
      'If my lantern-prism plays this inscription, then another navigator has read the sky truly and crossed the Veil of Stars.',
    dialogueLines: [
      {
        chapterMin: 6,
        text: 'I did not perish in a storm. When I unlocked the Astral Observatory, I saw how the First Dynasty linked these star-lanes to the Far Meridian and the Heart of the Abyss—and how fleets were already racing to monopolize them. I sailed beyond the Veil’s eastern horizon, leaving my final chart to the captain wise enough to earn it.',
      },
    ],
    loreNote:
      'The legendary cartographer whose unfinished chart ignited the expedition into The Veil of Stars.',
  },
};

export const VEIL_CHARACTER_ORDER: VeilCharacterId[] = [
  'elias_northwind',
  'lyra_vane',
  'commander_ravenholt',
  'starless_captain',
  'last_cartographer',
];

/* ======================== 5. SIX-CHAPTER CAMPAIGN: THE CARTOGRAPHER'S LAST LIGHT ======================== */

export const VEIL_CAMPAIGN_CHAPTERS: VeilCampaignChapterSpec[] = [
  {
    chapterNumber: 1,
    id: 'veil_ch1_unfinished_chart',
    title: 'The Unfinished Chart',
    subtitle: 'Chapter 1 — Signs Beyond the Atlas',
    summary:
      'Meet retired cartographer Elias Northwind in Tortuga Harbor, recover Alden Thorne’s missing navigation fragment from expedition wreckage, and identify The Navigator’s Crown.',
    objectives: [
      {
        id: 'ch1_meet_elias',
        title: 'Speak with Elias Northwind at Tortuga Quay',
        hint: 'Find Elias Northwind near the Tortuga waterfront (-11, 14) or hail him from the Veil Journal.',
        targetX: -11,
        targetZ: 14,
        locationName: 'Tortuga Harbor',
      },
      {
        id: 'ch1_recover_fragment',
        title: 'Investigate the Drifting Star-Chart Wreckage',
        hint: 'Sail to the expedition wreckage off Skull Island (205, 168) to recover Starfall Chart Fragment I.',
        targetX: 205,
        targetZ: 168,
        locationName: 'East of Skull Island',
      },
      {
        id: 'ch1_chart_constellation',
        title: "Lock The Navigator's Crown in the Astral Compass",
        hint: "Open the Astral Compass [9], inspect The Navigator's Crown, and lock its 054° NE sailing bearing.",
        targetX: 740,
        targetZ: 540,
        locationName: 'Astral Compass [9]',
      },
    ],
    rewardGold: 220,
    rewardXp: 200,
    rewardSummary: 'Apprentice Astral Compass & Star Chart Table access',
  },
  {
    chapterNumber: 2,
    id: 'veil_ch2_stars_over_atoll',
    title: 'Stars Over the Atoll',
    subtitle: 'Chapter 2 — Gateway of the Veil',
    summary:
      'Follow The Navigator’s Crown into The Veil of Stars, discover Starfall Atoll, meet Lyra Vane, and solve the ancient three-pillar celestial puzzle.',
    objectives: [
      {
        id: 'ch2_discover_starfall',
        title: 'Discover Starfall Atoll by Celestial Bearing',
        hint: "Sail northeast along The Navigator's Crown (740, 540) into The Veil of Stars.",
        targetX: 740,
        targetZ: 540,
        locationName: 'Starfall Atoll',
      },
      {
        id: 'ch2_explore_markers',
        title: 'Meet Lyra Vane & Inspect the Stone Observatory Ring',
        hint: 'Speak with Lyra Vane (726, 548) and examine the glowing stone markers (734, 534).',
        targetX: 734,
        targetZ: 534,
        locationName: 'Starfall Atoll',
      },
      {
        id: 'ch2_solve_starfall_puzzle',
        title: 'Solve the Starfall Celestial Pillars & Claim the Lens Core',
        hint: 'Align the three Starfall Pillars to Horizon (1), Zenith (3), and Tide (2).',
        targetX: 744,
        targetZ: 526,
        locationName: 'Starfall Atoll',
      },
    ],
    rewardGold: 300,
    rewardXp: 270,
    rewardSummary: 'Full Astral Compass Lens Core + Title: The Star Navigator',
  },
  {
    chapterNumber: 3,
    id: 'veil_ch3_tide_remembers',
    title: 'The Tide Remembers',
    subtitle: 'Chapter 3 — Secrets Beneath the Moon',
    summary:
      'Chart The Silver Tide to Moonwake Island, master the lunar tide cycle, explore the Low-Tide Sea Cave & underwater archway, and recover the Ancient Tidal Inscription.',
    objectives: [
      {
        id: 'ch3_discover_moonwake',
        title: 'Reach Moonwake Island via The Silver Tide',
        hint: 'Sail east from Starfall Atoll toward Moonwake Island (990, 620).',
        targetX: 990,
        targetZ: 620,
        locationName: 'Moonwake Island',
      },
      {
        id: 'ch3_enter_tidal_cave',
        title: 'Enter the Moonwake Tidal Vault at Low Tide',
        hint: 'Wait or set time to Low Tide (~03:00 or ~15:00) so the sea recedes from the vault at (1004, 602).',
        targetX: 1004,
        targetZ: 602,
        locationName: 'Moonwake Tidal Vault',
      },
      {
        id: 'ch3_underwater_arch',
        title: 'Investigate the Submerged Archway or Tidal Guardian',
        hint: 'Explore the High-Tide Reef Archway (970, 644) or confront the Tidal Guardian patrolling Moonwake shoals.',
        targetX: 970,
        targetZ: 644,
        locationName: 'Moonwake Reef Channel',
      },
    ],
    rewardGold: 360,
    rewardXp: 320,
    rewardSummary: 'Tidal Chronometer + Title: Master of the Tides',
  },
  {
    chapterNumber: 4,
    id: 'veil_ch4_broken_constellation',
    title: 'The Broken Constellation',
    subtitle: 'Chapter 4 — Currents & Shadow Sails',
    summary:
      'Navigate the treacherous currents of The Broken Constellation using The Sundered Anchor, defeat the Starless Fleet ambush, and recover Alden Thorne’s journal from The Astral Dawn.',
    objectives: [
      {
        id: 'ch4_discover_broken',
        title: 'Navigate to The Broken Constellation',
        hint: 'Follow The Sundered Anchor north-northeast to (840, 890) while compensating for swirling currents.',
        targetX: 840,
        targetZ: 890,
        locationName: 'The Broken Constellation',
      },
      {
        id: 'ch4_recover_journal',
        title: 'Search the Wreck of The Astral Dawn',
        hint: 'Inspect Alden Thorne’s abandoned vessel (828, 882) to recover his journal.',
        targetX: 828,
        targetZ: 882,
        locationName: 'Wreck of The Astral Dawn',
      },
      {
        id: 'ch4_defeat_starless_fleet',
        title: 'Repel the Starless Fleet Ambush',
        hint: 'Engage and defeat the Starless Fleet warship prowling the Broken Constellation reefs.',
        targetX: 875,
        targetZ: 855,
        locationName: 'Broken Constellation Waters',
      },
    ],
    rewardGold: 440,
    rewardXp: 390,
    rewardSummary: 'Stellar Fog Lantern + Astral Sails Cosmetic Unlock',
  },
  {
    chapterNumber: 5,
    id: 'veil_ch5_last_observatory',
    title: 'The Last Observatory',
    subtitle: 'Chapter 5 — Echoes of the First Dynasty',
    summary:
      'Pierce the Stellar Fog to reach The Astral Observatory, resolve Commander Ravenholt’s rival expedition, and align the colossal First Dynasty Orrery.',
    objectives: [
      {
        id: 'ch5_discover_observatory',
        title: 'Reach The Astral Observatory',
        hint: 'Follow The First Astrolabe east through Stellar Fog to (1120, 920).',
        targetX: 1120,
        targetZ: 920,
        locationName: 'The Astral Observatory',
      },
      {
        id: 'ch5_rival_expedition',
        title: "Confront or Parley with Commander Ravenholt's Expedition",
        hint: 'Face Ravenholt’s expedition frigate or negotiate terms at the Observatory approach.',
        targetX: 1065,
        targetZ: 895,
        locationName: 'Observatory Sea Approach',
      },
      {
        id: 'ch5_align_orrery',
        title: 'Align the Grand Astral Orrery Mechanism',
        hint: 'Set the three celestial dials to Horizon (2), Eclipse (0), and Zenith (3) to unlock the First Dynasty Star-Charts.',
        targetX: 1120,
        targetZ: 916,
        locationName: 'Astral Observatory Chamber',
      },
    ],
    rewardGold: 520,
    rewardXp: 460,
    rewardSummary: 'Original First Dynasty Star-Charts + Title: Explorer Beyond the Horizon',
  },
  {
    chapterNumber: 6,
    id: 'veil_ch6_beyond_last_light',
    title: 'Beyond the Last Light',
    subtitle: 'Chapter 6 — The Cartographer’s Legacy',
    summary:
      'Follow the secret constellation The Last Light to the concealed cliffside Sanctum, learn Alden Thorne’s true fate, parley with The Starless Captain, and decide the future of celestial navigation.',
    objectives: [
      {
        id: 'ch6_chart_last_light',
        title: 'Lock The Last Light & Enter the Sanctum',
        hint: 'Track The Last Light on your Astral Compass [9] and inspect the Sanctum of the Last Light (1144, 938).',
        targetX: 1144,
        targetZ: 938,
        locationName: 'Sanctum of the Last Light',
      },
      {
        id: 'ch6_meet_starless',
        title: 'Confront The Starless Captain at the Overlook',
        hint: 'Speak with The Starless Captain (1110, 928) to learn the truth of Alden Thorne’s final voyage.',
        targetX: 1110,
        targetZ: 928,
        locationName: 'Astral Observatory Overlook',
      },
      {
        id: 'ch6_choose_fate',
        title: 'Decide the Fate of the Ancient Star-Charts',
        hint: 'Make your final choice in the Veil Campaign Journal [9] to complete The Cartographer’s Last Light.',
        targetX: 1144,
        targetZ: 938,
        locationName: 'Veil Campaign Journal [9]',
      },
    ],
    rewardGold: 750,
    rewardXp: 650,
    rewardSummary: 'Observatory Sovereign Figurehead + Titles: Keeper of the Last Chart & Cartographer of the Seven Seas',
  },
];

/* ======================== 6. WORLD ENCOUNTERS & SOLO CHALLENGES ======================== */

export const VEIL_ENCOUNTERS: Record<VeilEncounterId, VeilEncounterSpec> = {
  starless_fleet: {
    id: 'starless_fleet',
    name: 'The Starless Fleet — Shadow Cutter',
    subtitle: 'Unmarked Veil Raiders',
    x: 875,
    z: 855,
    patrolRadius: 75,
    maxHp: 340,
    canNegotiate: false,
    rewardGold: 360,
    rewardXp: 290,
    rewardItem: 'Obsidian Sextant Trophy',
    description:
      'A sleek midnight-hulled warship sailing without running lamps, cutting sharply across Veil currents to intercept treasure hunters.',
  },
  tidal_guardian: {
    id: 'tidal_guardian',
    name: 'The Tidal Guardian',
    subtitle: 'Bioluminescent Reef Sentinel',
    x: 966,
    z: 658,
    patrolRadius: 48,
    maxHp: 280,
    canNegotiate: false,
    rewardGold: 310,
    rewardXp: 260,
    rewardItem: 'Luminous Tidal Pearl',
    description:
      'An ancient deep-sea leviathan-ray pulsing with lunar currents around Moonwake’s submerged archway.',
  },
  rival_expedition: {
    id: 'rival_expedition',
    name: "Commander Ravenholt's Expedition Frigate",
    subtitle: 'Directorate Survey Vanguard (NPC Rival)',
    x: 1065,
    z: 895,
    patrolRadius: 60,
    maxHp: 360,
    canNegotiate: true,
    rewardGold: 340,
    rewardXp: 280,
    rewardItem: 'Directorate Star-Charter Seal',
    description:
      'An NPC-commanded naval expedition racing to claim the Astral Observatory first. Parley diplomatically or defeat them at sea.',
  },
};

export interface VeilSoloExpeditionChallenge {
  id: string;
  title: string;
  summary: string;
  requirementText: string;
  rewardGold: number;
  rewardXp: number;
  isComplete: (veil: VeilOfStarsState) => boolean;
}

/** Clearly distinguished solo/NPC expedition challenges (separate from V18 server-authoritative Guild Voyages) */
export const VEIL_SOLO_CHALLENGES: VeilSoloExpeditionChallenge[] = [
  {
    id: 'solo_veil_survey',
    title: 'Solo Celestial Survey',
    summary: 'Chart all 4 hidden islands of The Veil of Stars independently.',
    requirementText: 'Discover all 4 Veil of Stars hidden islands.',
    rewardGold: 420,
    rewardXp: 350,
    isComplete: (v) => v.discoveredHiddenIslands.length >= 4,
  },
  {
    id: 'solo_beacon_keeper',
    title: 'Keeper of Veil Beacons',
    summary: 'Restore both abandoned navigation towers across Starfall Atoll and The Broken Constellation.',
    requirementText: 'Restore 2 Veil lighthouses.',
    rewardGold: 320,
    rewardXp: 280,
    isComplete: (v) => v.restoredLighthouseIds.length >= 2,
  },
  {
    id: 'solo_celestial_scholar',
    title: 'Master of the Star-Dome',
    summary: 'Observe and record at least 5 constellations on your Star Chart Table.',
    requirementText: 'Discover 5+ constellations.',
    rewardGold: 360,
    rewardXp: 310,
    isComplete: (v) => v.discoveredConstellations.length >= 5,
  },
];

/* ======================== 7. LORE ENTRIES ======================== */

export const VEIL_LORE_ENTRIES: Record<string, { id: string; title: string; body: string }> = {
  lore_veil_origin: {
    id: 'lore_veil_origin',
    title: 'Why the Veil Vanished From Charts',
    body: 'Iron magnetic needles spin erratically across the eastern abyssal shelf due to sunken First Dynasty lodestones. Without celestial bearings, centuries of ships sailed straight past the Veil of Stars in fog.',
  },
  lore_dynasty_observatories: {
    id: 'lore_dynasty_observatories',
    title: 'The Twin Observatories of the First Dynasty',
    body: 'The Last Horizon in the Far Meridian and the Astral Observatory in the Veil of Stars formed a paired star-triangulation network—guiding ancient fleets safely around the Great Drowning and the Heart of the Abyss.',
  },
  lore_moonwake_tides: {
    id: 'lore_moonwake_tides',
    title: 'Tide-Keepers of Moonwake',
    body: 'Moonwake’s stone vaults were engineered to flood deliberately at High Tide, shielding delicate brass astrolabes from raiders while opening dry stairs to navigators who knew the lunar clock.',
  },
  lore_alden_thorne_fate: {
    id: 'lore_alden_thorne_fate',
    title: 'The Fate of Alden Thorne',
    body: 'Rather than hand an imperial monopoly to the Maritime Directorate, the Last Cartographer sailed beyond the Veil’s far star-horizon—leaving his Atlas to be earned by navigators who respected both sky and sea.',
  },
};

/* ======================== 8. INITIAL STATE & SAFE SAVE SANITIZER ======================== */

export function createInitialVeilState(): VeilOfStarsState {
  return {
    discoveredHiddenIslands: [],
    discoveryMethods: {},
    discoveredConstellations: ['navigators_crown'],
    trackedConstellationId: null,
    celestialTutorialCompleted: false,
    completedActivityIds: [],
    restoredLighthouseIds: [],
    recoveredChartFragmentIds: [],
    exploredTidalCaveIds: [],
    recoveredExpeditionLogIds: [],
    starfallPuzzle: { pillars: [0, 0, 0], solved: false },
    observatoryMechanism: { dials: [0, 0, 0], solved: false },
    campaignStarted: false,
    currentChapter: 1,
    completedObjectiveIds: [],
    completedChapters: [],
    claimedChapterRewards: [],
    metCharacters: [],
    rivalExpeditionOutcome: 'unresolved',
    starlessFleetDefeatedCount: 0,
    tidalGuardianDefeatedCount: 0,
    endingChoice: null,
    unlockedLoreIds: ['lore_veil_origin'],
    claimedRewardKeys: [],
    completedSoloChallengeIds: [],
  };
}

export function sanitizeVeilState(raw: Partial<VeilOfStarsState> | undefined | null): VeilOfStarsState {
  const base = createInitialVeilState();
  if (!raw || typeof raw !== 'object') return base;

  const validIslands = new Set<string>(VEIL_ISLAND_IDS);
  const validConstellations = new Set<string>(CONSTELLATION_ORDER);
  const validActivities = new Set<string>(VEIL_ACTIVITY_SITES.map((s) => s.id));
  const validChars = new Set<string>(VEIL_CHARACTER_ORDER);
  const validEndings = new Set<string>(['share_free_seas', 'entrust_dynasty_archive', 'seal_the_veil']);

  const discoveredConstellations = Array.isArray(raw.discoveredConstellations)
    ? Array.from(
        new Set<ConstellationId>([
          'navigators_crown',
          ...raw.discoveredConstellations.filter((c): c is ConstellationId => validConstellations.has(c)),
        ]),
      )
    : base.discoveredConstellations;

  const trackedConstellationId =
    typeof raw.trackedConstellationId === 'string' &&
    validConstellations.has(raw.trackedConstellationId)
      ? (raw.trackedConstellationId as ConstellationId)
      : null;

  const pillars: [number, number, number] =
    Array.isArray(raw.starfallPuzzle?.pillars) && raw.starfallPuzzle.pillars.length === 3
      ? [
          Math.abs(Math.floor(Number(raw.starfallPuzzle.pillars[0]) || 0)) % 4,
          Math.abs(Math.floor(Number(raw.starfallPuzzle.pillars[1]) || 0)) % 4,
          Math.abs(Math.floor(Number(raw.starfallPuzzle.pillars[2]) || 0)) % 4,
        ]
      : [0, 0, 0];

  const dials: [number, number, number] =
    Array.isArray(raw.observatoryMechanism?.dials) && raw.observatoryMechanism.dials.length === 3
      ? [
          Math.abs(Math.floor(Number(raw.observatoryMechanism.dials[0]) || 0)) % 4,
          Math.abs(Math.floor(Number(raw.observatoryMechanism.dials[1]) || 0)) % 4,
          Math.abs(Math.floor(Number(raw.observatoryMechanism.dials[2]) || 0)) % 4,
        ]
      : [0, 0, 0];

  return {
    discoveredHiddenIslands: Array.isArray(raw.discoveredHiddenIslands)
      ? Array.from(new Set(raw.discoveredHiddenIslands.filter((i): i is IslandId => validIslands.has(i))))
      : [],
    discoveryMethods:
      raw.discoveryMethods && typeof raw.discoveryMethods === 'object' ? { ...raw.discoveryMethods } : {},
    discoveredConstellations,
    trackedConstellationId,
    celestialTutorialCompleted: Boolean(raw.celestialTutorialCompleted),
    completedActivityIds: Array.isArray(raw.completedActivityIds)
      ? Array.from(new Set(raw.completedActivityIds.filter((id) => validActivities.has(id))))
      : [],
    restoredLighthouseIds: Array.isArray(raw.restoredLighthouseIds)
      ? Array.from(new Set(raw.restoredLighthouseIds.filter((id) => typeof id === 'string')))
      : [],
    recoveredChartFragmentIds: Array.isArray(raw.recoveredChartFragmentIds)
      ? Array.from(new Set(raw.recoveredChartFragmentIds.filter((id) => typeof id === 'string')))
      : [],
    exploredTidalCaveIds: Array.isArray(raw.exploredTidalCaveIds)
      ? Array.from(new Set(raw.exploredTidalCaveIds.filter((id) => typeof id === 'string')))
      : [],
    recoveredExpeditionLogIds: Array.isArray(raw.recoveredExpeditionLogIds)
      ? Array.from(new Set(raw.recoveredExpeditionLogIds.filter((id) => typeof id === 'string')))
      : [],
    starfallPuzzle: { pillars, solved: Boolean(raw.starfallPuzzle?.solved) },
    observatoryMechanism: { dials, solved: Boolean(raw.observatoryMechanism?.solved) },
    campaignStarted: Boolean(raw.campaignStarted),
    currentChapter:
      typeof raw.currentChapter === 'number' && Number.isFinite(raw.currentChapter)
        ? Math.max(1, Math.min(7, Math.floor(raw.currentChapter)))
        : 1,
    completedObjectiveIds: Array.isArray(raw.completedObjectiveIds)
      ? Array.from(new Set(raw.completedObjectiveIds.filter((id) => typeof id === 'string')))
      : [],
    completedChapters: Array.isArray(raw.completedChapters)
      ? Array.from(new Set(raw.completedChapters.filter((n) => typeof n === 'number' && n >= 1 && n <= 6)))
      : [],
    claimedChapterRewards: Array.isArray(raw.claimedChapterRewards)
      ? Array.from(new Set(raw.claimedChapterRewards.filter((n) => typeof n === 'number' && n >= 1 && n <= 6)))
      : [],
    metCharacters: Array.isArray(raw.metCharacters)
      ? Array.from(new Set(raw.metCharacters.filter((c): c is VeilCharacterId => validChars.has(c))))
      : [],
    rivalExpeditionOutcome:
      raw.rivalExpeditionOutcome === 'negotiated' || raw.rivalExpeditionOutcome === 'defeated'
        ? raw.rivalExpeditionOutcome
        : 'unresolved',
    starlessFleetDefeatedCount:
      typeof raw.starlessFleetDefeatedCount === 'number' && Number.isFinite(raw.starlessFleetDefeatedCount)
        ? Math.max(0, Math.floor(raw.starlessFleetDefeatedCount))
        : 0,
    tidalGuardianDefeatedCount:
      typeof raw.tidalGuardianDefeatedCount === 'number' && Number.isFinite(raw.tidalGuardianDefeatedCount)
        ? Math.max(0, Math.floor(raw.tidalGuardianDefeatedCount))
        : 0,
    endingChoice:
      typeof raw.endingChoice === 'string' && validEndings.has(raw.endingChoice)
        ? (raw.endingChoice as VeilCampaignEndingChoice)
        : null,
    unlockedLoreIds: Array.isArray(raw.unlockedLoreIds)
      ? Array.from(new Set(['lore_veil_origin', ...raw.unlockedLoreIds.filter((id) => typeof id === 'string')]))
      : base.unlockedLoreIds,
    claimedRewardKeys: Array.isArray(raw.claimedRewardKeys)
      ? Array.from(new Set(raw.claimedRewardKeys.filter((id) => typeof id === 'string')))
      : [],
    completedSoloChallengeIds: Array.isArray(raw.completedSoloChallengeIds)
      ? Array.from(new Set(raw.completedSoloChallengeIds.filter((id) => typeof id === 'string')))
      : [],
  };
}

/* ======================== 9. PURE GAMEPLAY MUTATIONS (TESTABLE) ======================== */

function grantUniqueReward(
  progression: ProgressionState,
  rewardKey: string,
  gold: number,
  xp: number,
): boolean {
  if (progression.veilOfStars.claimedRewardKeys.includes(rewardKey)) {
    return false;
  }
  progression.veilOfStars.claimedRewardKeys.push(rewardKey);
  progression.gold += gold;
  progression.xp += xp;
  progression.society.profile.totalGoldEarned += gold;
  return true;
}

function addEquipmentIfMissing(progression: ProgressionState, eqId: string): void {
  const mer = progression.meridian;
  const typedId = eqId as (typeof mer.ownedEquipment)[number];
  if (!mer.ownedEquipment.includes(typedId)) {
    mer.ownedEquipment.push(typedId);
  }
  if (!mer.equippedEquipment.includes(typedId)) {
    mer.equippedEquipment.push(typedId);
  }
}

export function unlockConstellation(
  progression: ProgressionState,
  constellationId: ConstellationId,
): boolean {
  const v = progression.veilOfStars;
  if (v.discoveredConstellations.includes(constellationId)) return false;
  v.discoveredConstellations.push(constellationId);
  return true;
}

export function trackConstellation(
  progression: ProgressionState,
  constellationId: ConstellationId | null,
): { ok: boolean; message: string } {
  const v = progression.veilOfStars;
  if (constellationId === null) {
    v.trackedConstellationId = null;
    return { ok: true, message: 'Astral Compass bearing cleared.' };
  }
  if (!v.discoveredConstellations.includes(constellationId)) {
    return { ok: false, message: 'Chart this constellation before locking it onto the Astral Compass.' };
  }
  v.trackedConstellationId = constellationId;
  v.celestialTutorialCompleted = true;
  if (constellationId === 'navigators_crown') {
    completeVeilObjective(progression, 'ch1_chart_constellation');
  }
  const spec = VEIL_CONSTELLATIONS[constellationId];
  return {
    ok: true,
    message: `Astral Compass locked onto ${spec.name} (${String(spec.guideBearingDeg).padStart(3, '0')}° toward ${spec.targetName}).`,
  };
}

/** Check and advance Veil campaign chapters cleanly when all chapter objectives are satisfied */
export function evaluateVeilCampaignChapters(progression: ProgressionState): {
  completedChapterNumbers: number[];
} {
  const v = progression.veilOfStars;
  const completedNow: number[] = [];

  for (const ch of VEIL_CAMPAIGN_CHAPTERS) {
    if (v.completedChapters.includes(ch.chapterNumber)) continue;
    const allDone = ch.objectives.every((o) => v.completedObjectiveIds.includes(o.id));
    if (!allDone) continue;

    v.completedChapters.push(ch.chapterNumber);
    completedNow.push(ch.chapterNumber);
    if (!v.claimedChapterRewards.includes(ch.chapterNumber)) {
      v.claimedChapterRewards.push(ch.chapterNumber);
      grantUniqueReward(progression, `veil_chapter_${ch.chapterNumber}`, ch.rewardGold, ch.rewardXp);
    }

    // Chapter progression unlocks
    if (ch.chapterNumber === 1) {
      addEquipmentIfMissing(progression, 'equip_astral_compass');
      addEquipmentIfMissing(progression, 'equip_star_chart_table');
    } else if (ch.chapterNumber === 2) {
      addEquipmentIfMissing(progression, 'equip_astral_compass');
      unlockConstellation(progression, 'silver_tide');
    } else if (ch.chapterNumber === 3) {
      addEquipmentIfMissing(progression, 'equip_tidal_instrument');
      unlockConstellation(progression, 'sundered_anchor');
      if (!v.unlockedLoreIds.includes('lore_moonwake_tides')) {
        v.unlockedLoreIds.push('lore_moonwake_tides');
      }
    } else if (ch.chapterNumber === 4) {
      addEquipmentIfMissing(progression, 'equip_astral_lantern');
      unlockConstellation(progression, 'first_astrolabe');
    } else if (ch.chapterNumber === 5) {
      unlockConstellation(progression, 'last_light');
      if (!v.unlockedLoreIds.includes('lore_dynasty_observatories')) {
        v.unlockedLoreIds.push('lore_dynasty_observatories');
      }
    } else if (ch.chapterNumber === 6) {
      if (!v.unlockedLoreIds.includes('lore_alden_thorne_fate')) {
        v.unlockedLoreIds.push('lore_alden_thorne_fate');
      }
    }
  }

  let nextChapter = 1;
  while (nextChapter <= 6 && v.completedChapters.includes(nextChapter)) {
    nextChapter++;
  }
  v.currentChapter = nextChapter;

  return { completedChapterNumbers: completedNow };
}

export function completeVeilObjective(
  progression: ProgressionState,
  objectiveId: string,
): { newlyCompleted: boolean; completedChapters: number[] } {
  const v = progression.veilOfStars;
  v.campaignStarted = true;
  if (v.completedObjectiveIds.includes(objectiveId)) {
    return { newlyCompleted: false, completedChapters: [] };
  }
  v.completedObjectiveIds.push(objectiveId);
  const { completedChapterNumbers } = evaluateVeilCampaignChapters(progression);
  return { newlyCompleted: true, completedChapters: completedChapterNumbers };
}

export function discoverHiddenVeilIsland(
  progression: ProgressionState,
  islandId: IslandId,
  method: VeilDiscoveryMethod,
): { discovered: boolean; goldAwarded: number; xpAwarded: number; message: string } {
  const spec = VEIL_HIDDEN_DISCOVERIES[islandId];
  if (!spec) return { discovered: false, goldAwarded: 0, xpAwarded: 0, message: '' };
  const v = progression.veilOfStars;
  if (v.discoveredHiddenIslands.includes(islandId)) {
    return { discovered: false, goldAwarded: 0, xpAwarded: 0, message: `${spec.name} is already charted.` };
  }

  v.discoveredHiddenIslands.push(islandId);
  v.discoveryMethods[islandId] = method;
  if (!progression.discoveredIslands.includes(islandId)) {
    progression.discoveredIslands.push(islandId);
  }
  if (!progression.frontier.discoveredRegions.includes('veil_of_stars')) {
    progression.frontier.discoveredRegions.push('veil_of_stars');
  }
  if (!progression.frontier.unlockedRegions.includes('veil_of_stars')) {
    progression.frontier.unlockedRegions.push('veil_of_stars');
  }
  unlockConstellation(progression, spec.constellationId);

  const rewarded = grantUniqueReward(
    progression,
    `hidden_island_${islandId}`,
    spec.rewardGold,
    spec.rewardXp,
  );

  // Sync campaign discovery objectives
  if (islandId === 'starfall_atoll') completeVeilObjective(progression, 'ch2_discover_starfall');
  if (islandId === 'moonwake_island') completeVeilObjective(progression, 'ch3_discover_moonwake');
  if (islandId === 'broken_constellation') completeVeilObjective(progression, 'ch4_discover_broken');
  if (islandId === 'astral_observatory') completeVeilObjective(progression, 'ch5_discover_observatory');

  return {
    discovered: true,
    goldAwarded: rewarded ? spec.rewardGold : 0,
    xpAwarded: rewarded ? spec.rewardXp : 0,
    message: `Hidden Island Charted: ${spec.name} (+${spec.rewardGold}g, +${spec.rewardXp} XP)!`,
  };
}

export function talkToVeilCharacter(
  progression: ProgressionState,
  characterId: VeilCharacterId,
): { ok: boolean; character: VeilCharacterSpec; dialogueText: string; completedChapters: number[] } {
  const character = VEIL_CHARACTERS[characterId];
  const v = progression.veilOfStars;
  v.campaignStarted = true;
  if (!v.metCharacters.includes(characterId)) {
    v.metCharacters.push(characterId);
  }

  let completedChapters: number[] = [];
  if (characterId === 'elias_northwind') {
    addEquipmentIfMissing(progression, 'equip_astral_compass');
    const r = completeVeilObjective(progression, 'ch1_meet_elias');
    completedChapters = r.completedChapters;
  } else if (characterId === 'lyra_vane') {
    addEquipmentIfMissing(progression, 'equip_star_chart_table');
    unlockConstellation(progression, 'silver_tide');
  } else if (characterId === 'starless_captain') {
    const r = completeVeilObjective(progression, 'ch6_meet_starless');
    completedChapters = r.completedChapters;
  }

  const eligibleLines = character.dialogueLines.filter((d) => d.chapterMin <= v.currentChapter);
  const chosenLine = eligibleLines[eligibleLines.length - 1] ?? character.dialogueLines[0];

  return {
    ok: true,
    character,
    dialogueText: chosenLine?.text ?? character.greeting,
    completedChapters,
  };
}

export function completeVeilActivity(
  progression: ProgressionState,
  activityId: string,
  tideState: TideState,
): { ok: boolean; blockedByTide?: boolean; message: string; goldAwarded: number; xpAwarded: number } {
  const site = VEIL_ACTIVITY_SITES.find((s) => s.id === activityId);
  if (!site) return { ok: false, message: 'Unknown expedition site.', goldAwarded: 0, xpAwarded: 0 };

  const v = progression.veilOfStars;
  if (v.completedActivityIds.includes(activityId)) {
    return { ok: true, message: `${site.name} has already been recorded.`, goldAwarded: 0, xpAwarded: 0 };
  }

  // Real tidal gating check!
  if (site.requiredTide === 'low' && !tideState.lowTidePassagesOpen) {
    return {
      ok: false,
      blockedByTide: true,
      message: `${site.name} is submerged (${tideState.label}). Return during Low Tide (in ~${tideState.hoursToNextLowTide}h).`,
      goldAwarded: 0,
      xpAwarded: 0,
    };
  }
  if (site.requiredTide === 'high' && !tideState.highTideChannelsOpen) {
    return {
      ok: false,
      blockedByTide: true,
      message: `${site.name} reef channel is too shallow (${tideState.label}). Return at High Tide (in ~${tideState.hoursToNextHighTide}h).`,
      goldAwarded: 0,
      xpAwarded: 0,
    };
  }

  v.completedActivityIds.push(activityId);
  if (site.kind === 'lighthouse_restoration' && !v.restoredLighthouseIds.includes(activityId)) {
    v.restoredLighthouseIds.push(activityId);
  }
  if (
    (site.kind === 'astral_chart_recovery' || activityId === 'act_observatory_orrery') &&
    !v.recoveredChartFragmentIds.includes(activityId)
  ) {
    v.recoveredChartFragmentIds.push(activityId);
  }
  if (site.kind === 'tidal_cave_exploration' && !v.exploredTidalCaveIds.includes(activityId)) {
    v.exploredTidalCaveIds.push(activityId);
  }
  if (site.kind === 'lost_expedition_recovery' && !v.recoveredExpeditionLogIds.includes(activityId)) {
    v.recoveredExpeditionLogIds.push(activityId);
  }
  if (site.grantsConstellationId) {
    unlockConstellation(progression, site.grantsConstellationId);
  }
  if (!progression.logbook.collectiblesFound.includes(site.itemLabel)) {
    progression.logbook.collectiblesFound.push(site.itemLabel);
  }

  const rewarded = grantUniqueReward(
    progression,
    `veil_activity_${activityId}`,
    site.rewardGold,
    site.rewardXp,
  );

  // Advance matching campaign objectives
  if (activityId === 'act_chart_tortuga_wreck') completeVeilObjective(progression, 'ch1_recover_fragment');
  if (activityId === 'act_starfall_markers') completeVeilObjective(progression, 'ch2_explore_markers');
  if (activityId === 'act_starfall_puzzle') completeVeilObjective(progression, 'ch2_solve_starfall_puzzle');
  if (activityId === 'act_moonwake_tidal_cave') completeVeilObjective(progression, 'ch3_enter_tidal_cave');
  if (activityId === 'act_moonwake_underwater_arch') completeVeilObjective(progression, 'ch3_underwater_arch');
  if (activityId === 'act_broken_constellation_wreck') completeVeilObjective(progression, 'ch4_recover_journal');
  if (activityId === 'act_observatory_orrery') completeVeilObjective(progression, 'ch5_align_orrery');
  if (activityId === 'act_last_light_sanctum') completeVeilObjective(progression, 'ch6_chart_last_light');

  return {
    ok: true,
    message: `Recovered ${site.itemLabel} (+${site.rewardGold}g, +${site.rewardXp} XP)!`,
    goldAwarded: rewarded ? site.rewardGold : 0,
    xpAwarded: rewarded ? site.rewardXp : 0,
  };
}

/** Starfall Atoll 3-Pillar Celestial Puzzle (target: [1, 3, 2]) */
export function rotateStarfallPillar(
  progression: ProgressionState,
  pillarIndex: 0 | 1 | 2,
): { solvedNow: boolean; pillars: [number, number, number]; message: string } {
  const puzzle = progression.veilOfStars.starfallPuzzle;
  if (puzzle.solved) {
    return {
      solvedNow: false,
      pillars: puzzle.pillars,
      message: 'The Starfall Celestial Pillars are already locked in harmonic alignment.',
    };
  }
  puzzle.pillars[pillarIndex] = (puzzle.pillars[pillarIndex] + 1) % 4;
  const [a, b, c] = puzzle.pillars;
  if (a === 1 && b === 3 && c === 2) {
    puzzle.solved = true;
    const dummyTide = computeTideState(10, 1);
    completeVeilActivity(progression, 'act_starfall_puzzle', dummyTide);
    addEquipmentIfMissing(progression, 'equip_astral_compass');
    addEquipmentIfMissing(progression, 'equip_tidal_instrument');
    return {
      solvedNow: true,
      pillars: puzzle.pillars,
      message:
        'Starlight beams converge! The concealed Starfall Vault opens—recovered the Astral Compass Lens Core & Tidal Chronometer!',
    };
  }
  return {
    solvedNow: false,
    pillars: puzzle.pillars,
    message: `Pillar ${pillarIndex + 1} rotated to notch ${puzzle.pillars[pillarIndex]} (Hint: Align Horizon 1 · Zenith 3 · Tide 2).`,
  };
}

/** Astral Observatory Grand Orrery Mechanism (target: [2, 0, 3]) */
export function rotateObservatoryDial(
  progression: ProgressionState,
  dialIndex: 0 | 1 | 2,
): { solvedNow: boolean; dials: [number, number, number]; message: string } {
  const mech = progression.veilOfStars.observatoryMechanism;
  if (mech.solved) {
    return {
      solvedNow: false,
      dials: mech.dials,
      message: 'The Grand Astral Orrery is already aligned.',
    };
  }
  mech.dials[dialIndex] = (mech.dials[dialIndex] + 1) % 4;
  const [a, b, c] = mech.dials;
  if (a === 2 && b === 0 && c === 3) {
    mech.solved = true;
    const dummyTide = computeTideState(10, 1);
    completeVeilActivity(progression, 'act_observatory_orrery', dummyTide);
    unlockConstellation(progression, 'last_light');
    return {
      solvedNow: true,
      dials: mech.dials,
      message:
        'The Grand Astral Orrery locks with a chime of brass! Original First Dynasty Star-Charts unlocked & The Last Light revealed!',
    };
  }
  return {
    solvedNow: false,
    dials: mech.dials,
    message: `Celestial Ring ${dialIndex + 1} rotated to index ${mech.dials[dialIndex]} (Target: Horizon 2 · Eclipse 0 · Zenith 3).`,
  };
}

/** Resolve Veil World Encounter (combat defeat or Ravenholt diplomatic parley) */
export function resolveVeilEncounter(
  progression: ProgressionState,
  encounterId: VeilEncounterId,
  mode: 'defeated' | 'negotiated' = 'defeated',
): { ok: boolean; goldAwarded: number; xpAwarded: number; message: string } {
  const spec = VEIL_ENCOUNTERS[encounterId];
  const v = progression.veilOfStars;
  if (mode === 'negotiated' && !spec.canNegotiate) {
    return { ok: false, goldAwarded: 0, xpAwarded: 0, message: `${spec.name} will not parley.` };
  }

  let rewarded = false;
  if (encounterId === 'starless_fleet') {
    v.starlessFleetDefeatedCount += 1;
    completeVeilObjective(progression, 'ch4_defeat_starless_fleet');
    rewarded = grantUniqueReward(
      progression,
      `veil_enc_starless_${v.starlessFleetDefeatedCount <= 1 ? 'first' : v.starlessFleetDefeatedCount}`,
      spec.rewardGold,
      spec.rewardXp,
    );
  } else if (encounterId === 'tidal_guardian') {
    v.tidalGuardianDefeatedCount += 1;
    completeVeilObjective(progression, 'ch3_underwater_arch');
    rewarded = grantUniqueReward(
      progression,
      `veil_enc_tidal_${v.tidalGuardianDefeatedCount <= 1 ? 'first' : v.tidalGuardianDefeatedCount}`,
      spec.rewardGold,
      spec.rewardXp,
    );
  } else if (encounterId === 'rival_expedition') {
    if (v.rivalExpeditionOutcome !== 'unresolved') {
      return {
        ok: true,
        goldAwarded: 0,
        xpAwarded: 0,
        message: `Ravenholt's expedition has already been ${v.rivalExpeditionOutcome}.`,
      };
    }
    v.rivalExpeditionOutcome = mode;
    completeVeilObjective(progression, 'ch5_rival_expedition');
    rewarded = grantUniqueReward(progression, 'veil_enc_rival_expedition', spec.rewardGold, spec.rewardXp);
  }

  if (!progression.logbook.collectiblesFound.includes(spec.rewardItem)) {
    progression.logbook.collectiblesFound.push(spec.rewardItem);
  }

  return {
    ok: true,
    goldAwarded: rewarded ? spec.rewardGold : 0,
    xpAwarded: rewarded ? spec.rewardXp : 0,
    message:
      mode === 'negotiated'
        ? `Negotiated safe passage with ${spec.name}! Claimed ${spec.rewardItem} (+${spec.rewardGold}g).`
        : `Victory over ${spec.name}! Claimed ${spec.rewardItem} (+${spec.rewardGold}g, +${spec.rewardXp} XP).`,
  };
}

/** Final Chapter 6 Campaign Choice */
export function chooseVeilEnding(
  progression: ProgressionState,
  choice: VeilCampaignEndingChoice,
): { ok: boolean; message: string } {
  const v = progression.veilOfStars;
  if (v.endingChoice) {
    return { ok: false, message: 'The fate of the Veil Star-Charts has already been decided.' };
  }
  v.endingChoice = choice;
  completeVeilObjective(progression, 'ch6_choose_fate');

  if (choice === 'share_free_seas') {
    progression.society.reputation.free_sailors = Math.min(100, progression.society.reputation.free_sailors + 22);
    return {
      ok: true,
      message: 'You published Alden Thorne’s Star-Charts to every free port. Free Sailors herald you across the Seven Seas!',
    };
  }
  if (choice === 'entrust_dynasty_archive') {
    progression.society.reputation.abyssal_order = Math.min(100, progression.society.reputation.abyssal_order + 24);
    return {
      ok: true,
      message: 'You entrusted the Star-Charts to the First Dynasty Archive to safeguard ancient maritime history.',
    };
  }
  progression.society.reputation.golden_trade = Math.min(100, progression.society.reputation.golden_trade + 12);
  return {
    ok: true,
    message: 'You sealed the outer Veil currents so no empire can conquer its hidden islands.',
  };
}

export function claimVeilSoloChallenge(
  progression: ProgressionState,
  challengeId: string,
): { ok: boolean; message: string } {
  const challenge = VEIL_SOLO_CHALLENGES.find((c) => c.id === challengeId);
  if (!challenge) return { ok: false, message: 'Challenge not found.' };
  const v = progression.veilOfStars;
  if (v.completedSoloChallengeIds.includes(challengeId)) {
    return { ok: false, message: 'Challenge reward already claimed.' };
  }
  if (!challenge.isComplete(v)) {
    return { ok: false, message: `Not yet complete: ${challenge.requirementText}` };
  }
  v.completedSoloChallengeIds.push(challengeId);
  grantUniqueReward(progression, `veil_solo_${challengeId}`, challenge.rewardGold, challenge.rewardXp);
  return {
    ok: true,
    message: `Claimed "${challenge.title}" (+${challenge.rewardGold}g, +${challenge.rewardXp} XP)!`,
  };
}

/** Region-specific dangerous swirling current velocity vector in The Broken Constellation */
export function computeVeilCurrentVector(
  x: number,
  z: number,
  restoredConstellationBeacon: boolean,
): { vx: number; vz: number; inDangerousCurrent: boolean } {
  const dx = x - 840;
  const dz = z - 890;
  const dist = Math.hypot(dx, dz);
  if (dist > 155 || dist < 44) {
    return { vx: 0, vz: 0, inDangerousCurrent: false };
  }
  const strength = (1 - (dist - 44) / 111) * (restoredConstellationBeacon ? 0.9 : 2.35);
  const inv = 1 / Math.max(1, dist);
  // Tangential swirl pushing ship off straight course unless actively steered
  return {
    vx: -dz * inv * strength,
    vz: dx * inv * strength,
    inDangerousCurrent: strength > 0.75,
  };
}

/** Build compact HUD summary for GameHud, WorldMapModal, and AstralCompassModal */
export function buildVeilHudSummary(
  progression: ProgressionState,
  playerX: number,
  playerZ: number,
  headingRad: number,
  timeOfDay: number,
  worldDay: number,
): VeilOfStarsHudSummary {
  const v = progression.veilOfStars;
  const eq = progression.meridian.equippedEquipment;
  const owned = progression.meridian.ownedEquipment;
  const hasEq = (id: string) =>
    eq.includes(id as (typeof eq)[number]) || owned.includes(id as (typeof owned)[number]);

  const inVeilOfStars =
    Math.hypot(playerX - VEIL_OF_STARS_CENTER.x, playerZ - VEIL_OF_STARS_CENTER.z) <=
    VEIL_OF_STARS_CENTER.radius;
  const moonPhase = computeMoonPhase(worldDay, timeOfDay);
  const tide = computeTideState(timeOfDay, worldDay);

  let trackedConstellation: VeilOfStarsHudSummary['trackedConstellation'] = null;
  if (v.trackedConstellationId) {
    const spec = VEIL_CONSTELLATIONS[v.trackedConstellationId];
    const bearingDeg = computeWorldBearingDeg(playerX, playerZ, spec.targetX, spec.targetZ);
    const headingDeg = (((headingRad * 180) / Math.PI) % 360 + 360) % 360;
    const delta = computeBearingDeltaDeg(headingDeg, bearingDeg);
    const dist = Math.round(Math.hypot(spec.targetX - playerX, spec.targetZ - playerZ));
    trackedConstellation = {
      id: spec.id,
      name: spec.name,
      targetName: spec.targetName,
      guideBearingDeg: Math.round(bearingDeg),
      headingDeltaDeg: Math.round(delta),
      aligned: Math.abs(delta) <= 10,
      distanceMeters: dist,
    };
  }

  let activeEnvironmentalCondition: VeilOfStarsHudSummary['activeEnvironmentalCondition'] = null;
  if (inVeilOfStars) {
    const current = computeVeilCurrentVector(
      playerX,
      playerZ,
      v.restoredLighthouseIds.includes('act_broken_constellation_spire'),
    );
    const distMoonwake = Math.hypot(playerX - 990, playerZ - 620);
    const distObservatory = Math.hypot(playerX - 1120, playerZ - 920);
    if (current.inDangerousCurrent) {
      activeEnvironmentalCondition = {
        kind: 'dangerous_current',
        title: 'Broken Constellation Currents',
        detail: 'Swirling reef currents push your hull — hold rudder steady or restore the Reef Beacon.',
        severity: 'Danger',
      };
    } else if (distMoonwake < 130) {
      activeEnvironmentalCondition = {
        kind: 'tidal_window',
        title: `Moonwake Tides: ${tide.label}`,
        detail: tide.nextWindowLabel,
        severity: 'Advisory',
      };
    } else if (distObservatory < 165) {
      activeEnvironmentalCondition = {
        kind: 'stellar_fog',
        title: 'Stellar Fog Bank',
        detail: hasEq('equip_astral_lantern')
          ? 'Stellar Fog Lantern active — visibility boosted through celestial mist.'
          : 'Dense coastal star-fog limits sightlines — use Astral Compass [9] or Stellar Fog Lantern.',
        severity: 'Caution',
      };
    } else {
      activeEnvironmentalCondition = {
        kind: 'ancient_light',
        title: 'Bioluminescent Star-Currents',
        detail: `${moonPhase.label} · Sky beams & glowing reefs mark First Dynasty landmarks.`,
        severity: 'Advisory',
      };
    }
  }

  const activeChapter =
    VEIL_CAMPAIGN_CHAPTERS.find((c) => c.chapterNumber === v.currentChapter) ??
    VEIL_CAMPAIGN_CHAPTERS[VEIL_CAMPAIGN_CHAPTERS.length - 1];
  const nextObj =
    activeChapter.objectives.find((o) => !v.completedObjectiveIds.includes(o.id)) ?? null;

  return {
    inVeilOfStars,
    hasAstralCompass: hasEq('equip_astral_compass') || v.campaignStarted,
    hasStarChartTable: hasEq('equip_star_chart_table') || v.discoveredConstellations.length >= 1,
    hasTidalInstrument: hasEq('equip_tidal_instrument') || inVeilOfStars,
    hasStellarLantern: hasEq('equip_astral_lantern'),
    hasVeilSonar: hasEq('equip_veil_sonar'),
    moonPhase,
    tide,
    trackedConstellation,
    activeEnvironmentalCondition,
    activeChapterNumber: Math.min(6, v.currentChapter),
    activeChapterTitle: activeChapter.title,
    activeObjectiveTitle: nextObj?.title ?? null,
    activeObjectiveHint: nextObj?.hint ?? null,
    discoveredHiddenCount: v.discoveredHiddenIslands.length,
    totalHiddenIslands: VEIL_ISLAND_IDS.length,
    discoveredConstellationsCount: v.discoveredConstellations.length,
    totalConstellations: CONSTELLATION_ORDER.length,
    completedActivitiesCount: v.completedActivityIds.length,
    totalActivities: VEIL_ACTIVITY_SITES.length,
    campaignCompleted: v.completedChapters.length >= 6 && Boolean(v.endingChoice),
  };
}
