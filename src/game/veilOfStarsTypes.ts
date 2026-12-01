import type { IslandId } from './types';

/* ======================== CELESTIAL NAVIGATION & SKY ======================== */

export type ConstellationId =
  | 'navigators_crown'
  | 'silver_tide'
  | 'sundered_anchor'
  | 'first_astrolabe'
  | 'leviathans_wake'
  | 'last_light';

export type MoonPhaseId =
  | 'new_moon'
  | 'waxing_crescent'
  | 'first_quarter'
  | 'waxing_gibbous'
  | 'full_moon'
  | 'waning_gibbous'
  | 'last_quarter'
  | 'waning_crescent';

export interface ConstellationStarPoint {
  /** Azimuth in degrees (0 = North/+Z, 90 = East/+X) */
  azimuthDeg: number;
  /** Elevation above horizon in degrees (14..78) */
  elevationDeg: number;
  /** Relative brightness 0.5..1.5 */
  magnitude: number;
  name?: string;
}

export interface ConstellationSpec {
  id: ConstellationId;
  name: string;
  subtitle: string;
  /** Primary sailing bearing in degrees (0 = North/+Z, 90 = East/+X) */
  guideBearingDeg: number;
  /** Target world coordinate that this constellation guides toward */
  targetX: number;
  targetZ: number;
  targetName: string;
  targetIslandId?: IslandId;
  /** Star points in world-consistent sky coordinates */
  stars: ConstellationStarPoint[];
  /** Index pairs into stars[] forming the recognizable constellation lines */
  edges: Array<[number, number]>;
  /** Clue explaining how to read the star relationship */
  navigationClue: string;
  loreText: string;
  accentHex: string;
  /** True if only revealed late in the campaign */
  secretUntilChapter?: number;
}

export interface MoonPhaseState {
  phaseId: MoonPhaseId;
  label: string;
  illumination: number; // 0..1
  tidalMultiplier: number; // 0.8 (neap) .. 1.35 (spring)
  azimuthDeg: number;
  elevationDeg: number;
}

/* ======================== TIDAL MECHANICS ======================== */

export type TidePhaseId = 'low' | 'rising' | 'high' | 'ebbing';

export interface TideState {
  /** Normalized water level 0 (lowest ebb) .. 1 (highest flood) */
  level: number;
  /** Vertical water offset in meters (-0.65m .. +0.65m) */
  waterOffsetMeters: number;
  phase: TidePhaseId;
  label: string;
  /** True when low-tide coastal caves & passages are dry and walkable */
  lowTidePassagesOpen: boolean;
  /** True when high-tide shallow reef channels & submerged caverns are navigable */
  highTideChannelsOpen: boolean;
  /** In-game hours until next Low or High Tide window */
  hoursToNextLowTide: number;
  hoursToNextHighTide: number;
  nextWindowLabel: string;
  springTideActive: boolean;
}

export interface TidalZoneSpec {
  id: string;
  name: string;
  islandId: IslandId;
  x: number;
  z: number;
  radius: number;
  requiredTide: 'low' | 'high';
  blockedHint: string;
  openHint: string;
  rewardGold: number;
  rewardXp: number;
  collectibleName: string;
}

/* ======================== HIDDEN DISCOVERIES & ACTIVITIES ======================== */

export type VeilDiscoveryMethod =
  | 'celestial_navigation'
  | 'ancient_map'
  | 'npc_rumor'
  | 'ocean_landmark'
  | 'underwater_passage'
  | 'shipwreck_log';

export interface HiddenIslandDiscoverySpec {
  islandId: IslandId;
  name: string;
  constellationId: ConstellationId;
  revealRadius: number;
  clueTitle: string;
  clueText: string;
  loreRecord: string;
  rewardGold: number;
  rewardXp: number;
}

export type VeilActivityKind =
  | 'astral_chart_recovery'
  | 'lighthouse_restoration'
  | 'tidal_cave_exploration'
  | 'constellation_observation'
  | 'lost_expedition_recovery'
  | 'ancient_navigation_puzzle';

export interface VeilActivitySiteSpec {
  id: string;
  kind: VeilActivityKind;
  name: string;
  islandId: IslandId;
  x: number;
  z: number;
  interactRadius: number;
  requiredTide?: 'low' | 'high';
  description: string;
  rewardGold: number;
  rewardXp: number;
  itemLabel: string;
  grantsConstellationId?: ConstellationId;
}

/* ======================== CAMPAIGN: THE CARTOGRAPHER'S LAST LIGHT ======================== */

export type VeilCharacterId =
  | 'elias_northwind'
  | 'lyra_vane'
  | 'commander_ravenholt'
  | 'starless_captain'
  | 'last_cartographer';

export type VeilCampaignEndingChoice =
  | 'share_free_seas'
  | 'entrust_dynasty_archive'
  | 'seal_the_veil';

export interface VeilCharacterSpec {
  id: VeilCharacterId;
  name: string;
  title: string;
  personality: string;
  locationLabel: string;
  islandId: IslandId;
  x: number;
  z: number;
  facing: number;
  coatColor: number;
  hatColor: number;
  accentHex: string;
  greeting: string;
  dialogueLines: Array<{
    chapterMin: number;
    text: string;
  }>;
  loreNote: string;
}

export interface VeilChapterObjectiveSpec {
  id: string;
  title: string;
  hint: string;
  targetX?: number;
  targetZ?: number;
  locationName?: string;
}

export interface VeilCampaignChapterSpec {
  chapterNumber: number;
  id: string;
  title: string;
  subtitle: string;
  summary: string;
  objectives: VeilChapterObjectiveSpec[];
  rewardGold: number;
  rewardXp: number;
  rewardSummary: string;
}

/* ======================== WORLD ENCOUNTERS ======================== */

export type VeilEncounterId =
  | 'starless_fleet'
  | 'tidal_guardian'
  | 'rival_expedition';

export interface VeilEncounterSpec {
  id: VeilEncounterId;
  name: string;
  subtitle: string;
  x: number;
  z: number;
  patrolRadius: number;
  maxHp: number;
  canNegotiate: boolean;
  rewardGold: number;
  rewardXp: number;
  rewardItem: string;
  description: string;
}

/* ======================== PERSISTED STATE & HUD ======================== */

export interface StarfallPuzzleState {
  /** Three rotating stone star-pillars (target: [1, 3, 2]) */
  pillars: [number, number, number];
  solved: boolean;
}

export interface AstralObservatoryMechanismState {
  /** Three rotating celestial dials (target: [2, 0, 3]) */
  dials: [number, number, number];
  solved: boolean;
}

export interface VeilOfStarsState {
  /** Discovered hidden islands in The Veil of Stars + method recorded */
  discoveredHiddenIslands: IslandId[];
  discoveryMethods: Partial<Record<IslandId, VeilDiscoveryMethod>>;
  /** Constellations charted & unlocked on the Star Chart Table */
  discoveredConstellations: ConstellationId[];
  /** Currently locked constellation on the Astral Compass */
  trackedConstellationId: ConstellationId | null;
  /** Whether player completed the brief Astral Compass navigation tutorial */
  celestialTutorialCompleted: boolean;
  /** Completed exploration activity site IDs */
  completedActivityIds: string[];
  /** Restored Veil lighthouse IDs */
  restoredLighthouseIds: string[];
  /** Recovered Astral Chart Fragment IDs */
  recoveredChartFragmentIds: string[];
  /** Explored tidal cave IDs */
  exploredTidalCaveIds: string[];
  /** Recovered Lost Expedition log IDs */
  recoveredExpeditionLogIds: string[];
  /** Puzzle states */
  starfallPuzzle: StarfallPuzzleState;
  observatoryMechanism: AstralObservatoryMechanismState;
  /** Campaign: The Cartographer's Last Light */
  campaignStarted: boolean;
  currentChapter: number; // 1..6 (7 = completed)
  completedObjectiveIds: string[];
  completedChapters: number[];
  claimedChapterRewards: number[];
  metCharacters: VeilCharacterId[];
  rivalExpeditionOutcome: 'unresolved' | 'negotiated' | 'defeated';
  starlessFleetDefeatedCount: number;
  tidalGuardianDefeatedCount: number;
  endingChoice: VeilCampaignEndingChoice | null;
  /** Unlocked Veil lore entries */
  unlockedLoreIds: string[];
  /** Anti-duplicate reward ledger */
  claimedRewardKeys: string[];
  /** Solo/NPC Veil expedition challenge completions (distinct from online Guild Voyages) */
  completedSoloChallengeIds: string[];
}

export interface VeilOfStarsHudSummary {
  inVeilOfStars: boolean;
  hasAstralCompass: boolean;
  hasStarChartTable: boolean;
  hasTidalInstrument: boolean;
  hasStellarLantern: boolean;
  hasVeilSonar: boolean;
  moonPhase: MoonPhaseState;
  tide: TideState;
  trackedConstellation: {
    id: ConstellationId;
    name: string;
    targetName: string;
    guideBearingDeg: number;
    headingDeltaDeg: number;
    aligned: boolean;
    distanceMeters: number;
  } | null;
  activeEnvironmentalCondition: {
    kind: 'stellar_fog' | 'dangerous_current' | 'tidal_window' | 'ancient_light';
    title: string;
    detail: string;
    severity: 'Advisory' | 'Caution' | 'Danger';
  } | null;
  activeChapterNumber: number;
  activeChapterTitle: string;
  activeObjectiveTitle: string | null;
  activeObjectiveHint: string | null;
  discoveredHiddenCount: number;
  totalHiddenIslands: number;
  discoveredConstellationsCount: number;
  totalConstellations: number;
  completedActivitiesCount: number;
  totalActivities: number;
  campaignCompleted: boolean;
}
