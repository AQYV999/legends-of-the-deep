import type { AbyssHudSummary, AbyssState } from './abyssTypes';
import type { AdventureHudSummary, AdventureState } from './adventureTypes';
import type { ActiveCutsceneHud, CampaignState } from './campaignTypes';
import type { EndgameHudSummary, EndgameState } from './endgameTypes';
import type { FleetHudSummary, FleetState } from './fleetTypes';
import type { LivingWorldHudSummary, LivingWorldState } from './livingWorldTypes';
import type { MeridianHudSummary, MeridianState } from './meridianTypes';
import type { SevenSeasHudSummary, SevenSeasState } from './sevenSeasTypes';
import type { VeilOfStarsHudSummary, VeilOfStarsState } from './veilOfStarsTypes';
import type { WorldSimulationHudSummary, WorldSimulationState } from './worldSimulationTypes';
import type { InfiniteVoyageHudSummary, InfiniteVoyageState } from './infiniteVoyageTypes';

export type GameMode = 'title' | 'playing' | 'paused' | 'gameover';

export type ControlMode = 'foot' | 'helm' | 'cannon';

export type WeatherKind = 'clear' | 'cloudy' | 'rain' | 'storm' | 'foggy';

export type TimeOfDayPhase =
  | 'Sunrise'
  | 'Morning'
  | 'Afternoon'
  | 'Golden Hour'
  | 'Sunset'
  | 'Night';

export type WindAlignmentLabel = 'Full Wind' | 'Crosswind' | 'Headwind';

export interface DamageFeedback {
  id: number;
  amount: number;
  label: string;
  critical?: boolean;
  isPlayerHit?: boolean;
  isHeal?: boolean;
}

export type WeaponKind = 'cutlass' | 'pistol';

export type TreasureTier =
  | 'common_chest'
  | 'silver_chest'
  | 'gold_chest'
  | 'ancient_relic'
  | 'legendary_artifact';

export type RegionId =
  | 'core_archipelago'
  | 'shattered_archipelago'
  | 'crownfall_coast'
  | 'sunken_kingdom'
  | 'ashen_frontier'
  | 'far_meridian'
  | 'veil_of_stars';

export type IslandId =
  | 'tortuga'
  | 'skull_island'
  | 'forgotten_fortress'
  | 'misty_island'
  | 'palm_haven'
  | 'skull_reach'
  | 'verdant_ruins'
  | 'whispering_cove'
  | 'crownfall'
  | 'ashen_frontier'
  | 'new_haven'
  | 'stormglass_island'
  | 'frostbound_coast'
  | 'last_horizon'
  | 'starfall_atoll'
  | 'moonwake_island'
  | 'broken_constellation'
  | 'astral_observatory';

export type NpcId =
  | 'harbor_master'
  | 'gold_merchant'
  | 'shipwright'
  | 'map_trader'
  | 'mysterious_stranger'
  | 'tavern_recruiter'
  | 'cargo_trader'
  | 'faction_envoy'
  | 'merchant_factor'
  | 'navy_quartermaster'
  | 'abyssal_archivist'
  | 'palm_fisherman'
  | 'palm_trader'
  | 'crownfall_harbormaster'
  | 'crownfall_merchant'
  | 'crownfall_admiral'
  | 'crownfall_shipwright'
  | 'crownfall_archivist'
  | 'ashen_prospector'
  | 'newhaven_expedition_master'
  | 'newhaven_shipwright'
  | 'newhaven_trader'
  | 'newhaven_archivist';

export type FactionId = 'free_sailors' | 'royal_navy' | 'golden_trade' | 'abyssal_order';

export type ReputationTier =
  | 'Hated'
  | 'Hostile'
  | 'Neutral'
  | 'Friendly'
  | 'Trusted'
  | 'Honored'
  | 'Legendary Ally';

export type TradeGoodId =
  | 'wood'
  | 'metal'
  | 'food'
  | 'rum'
  | 'cloth'
  | 'weapons'
  | 'ship_supplies'
  | 'exotic_goods'
  | 'ancient_artifacts'
  | 'spiced_fish'
  | 'sunken_coral'
  | 'volcanic_obsidian'
  | 'northern_timber'
  | 'stormglass_crystal'
  | 'maritime_instruments'
  | 'deep_ambergris';

export type PortId =
  | 'tortuga'
  | 'skull_island'
  | 'forgotten_fortress'
  | 'misty_island'
  | 'palm_haven'
  | 'whispering_cove'
  | 'crownfall'
  | 'ashen_frontier'
  | 'new_haven';

export type DivingGearId =
  | 'diving_basic'
  | 'diving_tank'
  | 'diving_suit'
  | 'diving_lantern'
  | 'diving_detector';

export type UnderwaterSiteId =
  | 'coral_gardens'
  | 'drowned_archive'
  | 'abyssal_temple'
  | 'lost_capital'
  | 'deep_trench'
  | 'meridian_astrolabe_vault'
  | 'drowned_beacon_row'
  | 'abyssal_kelp_canyon';

export type NotorietyRank =
  | 'Unknown Sailor'
  | 'Suspicious Pirate'
  | 'Wanted Outlaw'
  | 'Notorious Captain'
  | 'Infamous Raider'
  | 'Legendary Enemy of the Crown';

export type CrewRole = 'sailor' | 'gunner' | 'repairer' | 'navigator' | 'mercenary';

export type CrewQuality = 'Novice' | 'Experienced' | 'Veteran' | 'Elite';

export type WorldSocietyEventKind =
  | 'trade_boom'
  | 'pirate_blockade'
  | 'military_patrol'
  | 'rare_merchant_arrival'
  | 'ancient_artifact_discovery';

export type UpgradeCategory = 'sails' | 'hull' | 'cannons' | 'flag' | 'storage' | 'figurehead' | 'outfit';

export type VoyageCategory =
  | 'treasure'
  | 'bounty'
  | 'delivery'
  | 'exploration'
  | 'monster_hunt'
  | 'faction'
  | 'legendary';

export type VoyageDifficulty = 'Apprentice' | 'Seasoned' | 'Perilous' | 'Legendary';

export type OceanEventKind =
  | 'shipwreck'
  | 'ghost_ship'
  | 'merchant_vessel'
  | 'pirate_ambush'
  | 'storm_squall'
  | 'sea_monster';

export type CannonAmmoType = 'standard' | 'chain' | 'incendiary' | 'heavy';

export type ShipClassId =
  | 'sloop'
  | 'brigantine'
  | 'galleon'
  | 'wayfarer'
  | 'iron_tide'
  | 'meridian';

export type EnemyShipClassId = 'sloop' | 'brigantine' | 'galleon' | 'ghost' | 'dread_admiral';

export type EnemyAiState =
  | 'patrol'
  | 'detect'
  | 'pursue'
  | 'broadside'
  | 'fire'
  | 'reposition'
  | 'retreat'
  | 'sinking';

export type ShipStationRole = 'captain' | 'gunner' | 'repair_crew' | 'navigator';

export type FleetRole = 'vanguard' | 'flanker' | 'escort' | 'flagship';

export type EnemyBestiaryId =
  | 'skeleton_pirate'
  | 'skeleton_skirmisher'
  | 'captain_marrow'
  | 'pirate_sloop'
  | 'crimson_reaver'
  | 'pirate_galleon'
  | 'phantom_galleon'
  | 'dread_admiral'
  | 'abyssal_serpent'
  | 'reef_shark'
  | 'moray_eel'
  | 'verdant_guardian'
  | 'abyssal_guardian';

export type AchievementId =
  | 'first_horizon'
  | 'wreck_diver'
  | 'ghost_hunter'
  | 'master_explorer'
  | 'merchant_friend'
  | 'storm_survivor'
  | 'monster_slayer'
  | 'sea_legend'
  | 'fleet_breaker'
  | 'master_boarder'
  | 'dread_admiral_bane'
  | 'the_treasure_seeker'
  | 'the_naval_commander'
  | 'the_merchant_captain'
  | 'the_sea_legend'
  | 'the_outlaw'
  | 'frontier_voyager'
  | 'crownfall_citizen'
  | 'deep_diver'
  | 'sunken_scholar'
  | 'abyssal_vanquisher'
  | 'ashen_prospector'
  | 'far_meridian_pioneer'
  | 'lighthouse_rekindled'
  | 'observatory_master'
  | 'legendary_fleet_captain'
  | 'fleet_commodore'
  | 'fortress_breaker'
  | 'blockade_runner'
  | 'seven_seas_victor'
  | 'abyss_cartographer'
  | 'abyssal_salvager'
  | 'cathedral_keeper'
  | 'seven_seas_envoy'
  | 'treaty_architect'
  | 'accord_peacemaker'
  | 'veil_voyager'
  | 'star_navigator'
  | 'tide_walker'
  | 'last_light_keeper';

export interface IslandSiteConfig {
  id: string;
  islandId: IslandId;
  name: string;
  kind: 'cave' | 'ruins' | 'shipwreck_beach' | 'camp' | 'sanctum' | 'archive' | 'volcanic_cave';
  x: number;
  z: number;
  description: string;
  collectibleName: string;
  rewardGold: number;
  rewardXp: number;
}

export interface AchievementConfig {
  id: AchievementId;
  title: string;
  description: string;
  rewardNote: string;
}

export interface LogbookState {
  discoveredSiteIds: string[];
  discoveredShipwrecks: number;
  shipwreckNames: string[];
  collectiblesFound: string[];
  defeatedEnemies: Record<EnemyBestiaryId, number>;
  rareTreasuresLogged: string[];
  unlockedAchievements: AchievementId[];
  stormsSurvived: number;
  merchantTrades: number;
}

export interface OceanEventHudInfo {
  id: string;
  kind: OceanEventKind;
  name: string;
  subtitle: string;
  x: number;
  z: number;
  distance: number;
  hp?: number;
  maxHp?: number;
  looted?: boolean;
}

export interface Vec2 {
  x: number;
  z: number;
}

export interface IslandConfig {
  id: IslandId;
  name: string;
  subtitle: string;
  regionId: RegionId;
  x: number;
  z: number;
  radius: number;
  peakHeight: number;
  biome:
    | 'harbor'
    | 'tropical'
    | 'fortress'
    | 'misty'
    | 'capital'
    | 'volcanic'
    | 'frontier_port'
    | 'stormglass'
    | 'frost'
    | 'observatory'
    | 'astral';
  dangerLevel: string;
  landmark: string;
}

export interface NpcConfig {
  id: NpcId;
  name: string;
  role: string;
  islandId: IslandId;
  x: number;
  z: number;
  facing: number;
  coatColor: number;
  hatColor: number;
  greeting: string;
}

export interface TreasureItem {
  uid: string;
  tier: TreasureTier;
  name: string;
  value: number;
  xpValue: number;
  description: string;
}

export interface TreasureMapItem {
  id: string;
  title: string;
  islandId: IslandId;
  spotId: string;
  clue: string;
  landmarkHint: string;
  rewardTier: TreasureTier;
  cost: number;
  completed: boolean;
}

export interface TreasureSpotConfig {
  id: string;
  islandId: IslandId;
  x: number;
  z: number;
  tier: TreasureTier;
  landmarkHint: string;
  clue: string;
  requiresMapId?: string;
}

export interface ShipUpgradeConfig {
  id: string;
  category: UpgradeCategory;
  name: string;
  description: string;
  cost: number;
  minLevel: number;
  tier: number;
  colorHex: string;
  sailBonus?: number;
  hullBonus?: number;
  cannonBonus?: number;
  storageBonus?: number;
}

export interface QuestConfig {
  id: string;
  title: string;
  category: VoyageCategory;
  difficulty: VoyageDifficulty;
  destination: string;
  giver: NpcId;
  description: string;
  objectiveText: string;
  targetCount: number;
  rewardGold: number;
  rewardXp: number;
  rewardCosmetic?: string;
}

export interface QuestProgress {
  id: string;
  accepted: boolean;
  progress: number;
  completed: boolean;
  claimed: boolean;
}

export interface ShipLeak {
  id: number;
  localX: number;
  localY: number;
  localZ: number;
  active: boolean;
}

export interface ShipPhysicsState {
  x: number;
  y: number;
  z: number;
  heading: number; // radians, 0 = +Z, PI/2 = +X
  speed: number;
  angularVelocity: number;
  sailDeployment: number; // 0..1
  anchorDropped: boolean;
  hull: number;
  maxHull: number;
  waterLevel: number; // 0..100
  sailIntegrity: number; // 0..100
  fireLevel: number; // 0..100
  crewReadiness: number; // 0..100
  leaks: ShipLeak[];
  pitch: number;
  roll: number;
}

export interface WindState {
  angle: number; // radians direction wind blows toward
  strength: number; // 0.6..1.8
}

export interface ShipUpgradesState {
  shipClass: ShipClassId;
  ownedShipClasses: ShipClassId[];
  sails: string;
  hull: string;
  cannons: string;
  flag: string;
  storage: string;
  figurehead: string;
  outfit: string;
  ownedIds: string[];
}

export interface CargoHoldItem {
  goodId: TradeGoodId;
  qty: number;
  avgCost: number;
}

export interface PortMarketState {
  portId: PortId;
  stock: Record<TradeGoodId, number>;
  recentPressure: Record<TradeGoodId, number>; // -0.25..+0.25 recent buy/sell swing
}

export interface BountyHuntProgress {
  id: string;
  accepted: boolean;
  completed: boolean;
  claimedCount: number;
}

export interface CrewMember {
  id: string;
  name: string;
  role: CrewRole;
  quality: CrewQuality;
  skillLevel: number; // 1..5
  xp: number;
  hireCost: number;
  wage: number; // modest per-voyage / per-trade upkeep
  trait: string;
  coatHex: string;
  hatHex: string;
  assigned: boolean;
}

export interface ActiveWorldSocietyEvent {
  id: string;
  kind: WorldSocietyEventKind;
  title: string;
  description: string;
  targetPortId: PortId;
  targetGoodId?: TradeGoodId;
  targetFactionId: FactionId;
  remainingSeconds: number;
  durationSeconds: number;
}

export interface CaptainProfile {
  captainName: string;
  totalGoldEarned: number;
  voyagesCompleted: number;
  bountiesCompleted: number;
  tradeDealsCompleted: number;
  tradeProfitTotal: number;
}

export interface SocietyState {
  reputation: Record<FactionId, number>; // -100..+100
  notoriety: number; // 0..100
  playerBounty: number;
  knownCrimes: string[];
  cargoHold: CargoHoldItem[];
  cargoCapacityBase: number;
  portMarkets: Record<PortId, PortMarketState>;
  discoveredRoutes: string[]; // `${origin}:${dest}:${goodId}`
  bounties: Record<string, BountyHuntProgress>;
  activeBountyId: string | null;
  crew: CrewMember[];
  recruitPool: CrewMember[];
  activeWorldEvent: ActiveWorldSocietyEvent | null;
  profile: CaptainProfile;
}

export interface FrontierState {
  unlockedRegions: RegionId[];
  discoveredRegions: RegionId[];
  ownedDivingGear: DivingGearId[];
  discoveredUnderwaterSites: UnderwaterSiteId[];
  collectedUnderwaterRelicIds: string[];
  discoveryTimestamps: Record<string, number>;
  verdantRunesActivated: string[];
  verdantPuzzleSolved: boolean;
  verdantGuardianDefeated: boolean;
  abyssalGuardianDefeated: boolean;
  harvestedMineralNodeIds: string[];
  fishCaughtCount: number;
  volcanicMineralsHarvested: number;
  claimedRegionRewardIds: RegionId[];
}

export interface ProgressionState {
  gold: number;
  xp: number;
  level: number;
  rankTitle: string;
  planks: number;
  cannonballs: number;
  chainShot: number;
  incendiaryShot: number;
  heavyShot: number;
  selectedAmmo: CannonAmmoType;
  pistolAmmo: number;
  pistolLoaded: number;
  provisions: number;
  deliveryCargoActive: boolean;
  treasures: TreasureItem[];
  maps: TreasureMapItem[];
  discoveredIslands: IslandId[];
  dugSpotIds: string[];
  quests: Record<string, QuestProgress>;
  activeQuestId: string;
  upgrades: ShipUpgradesState;
  logbook: LogbookState;
  stats: {
    skeletonsDefeated: number;
    shipsSunk: number;
    shipsBoarded: number;
    treasuresFound: number;
    serpentDefeated: boolean;
    dreadAdmiralDefeated: boolean;
  };
  society: SocietyState;
  frontier: FrontierState;
  campaign: CampaignState;
  livingWorld: LivingWorldState;
  meridian: MeridianState;
  endgame: EndgameState;
  fleet: FleetState;
  abyss: AbyssState;
  sevenSeas: SevenSeasState;
  veilOfStars: VeilOfStarsState;
  adventures: AdventureState;
  worldSim: WorldSimulationState;
  infiniteVoyages: InfiniteVoyageState;
  tutorialStep: number;
}

export interface AudioSettings {
  masterMuted: boolean;
  sfxVolume: number;
  ambienceVolume: number;
  musicVolume: number;
}

export type GraphicsQualityPreset = 'low' | 'medium' | 'high' | 'ultra';

export type HudScaleMode = 'compact' | 'standard' | 'large';

export interface GameSettings {
  graphicsPreset: GraphicsQualityPreset;
  mouseSensitivity: number;
  invertY: boolean;
  showTutorialHints: boolean;
  reducedCameraMotion: boolean;
  hudScale: HudScaleMode;
  highContrastHud: boolean;
  playtestMetricsEnabled: boolean;
  lastSeenChangelogVersion: string;
  welcomeDismissedVersion: string;
  audio: AudioSettings;
}

export interface DevPerfSnapshot {
  fps: number;
  frameTimeMs: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  activeEntities: number;
  memoryMb: number | null;
  memoryLimitMb: number | null;
  location: string;
  region: string;
  loadingStatus: string;
}

export interface SaveDataV1 {
  version: 1 | 2 | 3;
  savedAt: number;
  progression: ProgressionState;
  shipPos: { x: number; z: number; heading: number; hull: number };
}

export interface ToastNotification {
  id: number;
  title: string;
  subtitle?: string;
  tone: 'gold' | 'quest' | 'danger' | 'discovery' | 'info';
}

export interface HudSnapshot {
  mode: GameMode;
  controlMode: ControlMode;
  aboardShip: boolean;
  playerHp: number;
  playerMaxHp: number;
  playerStamina: number;
  playerX: number;
  playerZ: number;
  playerHeading: number;
  inWater: boolean;
  isBlocking: boolean;
  isDigging: boolean;
  lanternOn: boolean;
  equippedWeapon: WeaponKind;
  pistolLoaded: number;
  pistolAmmo: number;
  pistolReloading: boolean;
  shipX: number;
  shipZ: number;
  shipHeading: number;
  shipSpeedKnots: number;
  sailDeployment: number;
  anchorDropped: boolean;
  shipHull: number;
  shipMaxHull: number;
  shipWaterLevel: number;
  activeLeakCount: number;
  cannonLoaded: boolean;
  cannonReloading: boolean;
  cannonSide: 'port' | 'starboard' | null;
  windAngle: number;
  windStrength: number;
  windAlignment: WindAlignmentLabel;
  windBonusPct: number;
  weather: WeatherKind;
  timeOfDay: number; // 0..24
  timePhase: TimeOfDayPhase;
  currentLocation: string;
  interactPrompt: string | null;
  interactSubtext: string | null;
  activeQuestBearing: number | null; // radians in world space (atan2(dx, dz))
  activeQuestDistance: number | null; // meters
  damageFeedback: DamageFeedback | null;
  bossBar: {
    name: string;
    subtitle: string;
    hp: number;
    maxHp: number;
  } | null;
  progression: ProgressionState;
  tutorialHint: string | null;
  enemyShipPos: { x: number; z: number; alive: boolean };
  serpentPos: { x: number; z: number; alive: boolean; active: boolean };
  isPointerLocked: boolean;
  spyglassActive: boolean;
  spyglassTarget: { name: string; subtitle: string; distance: number } | null;
  activeEvents: OceanEventHudInfo[];
  nearbyEventBanner: { kind: OceanEventKind; name: string; subtitle: string; distance: number } | null;
  merchantVesselPos: { x: number; z: number; active: boolean };
  // V4 Naval Warfare HUD fields
  shipClass: ShipClassId;
  shipSailIntegrity: number;
  shipFireLevel: number;
  shipCrewReadiness: number;
  activeStationRole: ShipStationRole;
  selectedAmmo: CannonAmmoType;
  ammoStock: Record<CannonAmmoType, number>;
  cannonReloadProgress: number; // 0..1 (1 = loaded)
  repairActionLabel: string | null;
  repairActionProgress: number; // 0..1
  boardingActive: boolean;
  boardingTargetName: string | null;
  boardingCrewRemaining: number;
  canBoardTarget: string | null;
  fleetContacts: Array<{
    id: string;
    name: string;
    shipClass: EnemyShipClassId;
    x: number;
    z: number;
    alive: boolean;
    hp: number;
    maxHp: number;
    sailIntegrity: number;
    fireLevel: number;
    aiState: EnemyAiState;
    bossPhase?: 1 | 2 | 3;
    boardable: boolean;
    isBountyTarget?: boolean;
    isRoyalNavyPatrol?: boolean;
  }>;
  // V5 Pirate Society HUD fields
  nearestPortId: PortId | null;
  notorietyRank: NotorietyRank;
  activeSocietyEvent: ActiveWorldSocietyEvent | null;
  activeBountyTarget: {
    id: string;
    name: string;
    title: string;
    x: number;
    z: number;
    distance: number;
    hp: number;
    maxHp: number;
    alive: boolean;
  } | null;
  crewBonusSummary: {
    speedPct: number;
    reloadPct: number;
    repairPerSec: number;
    tradeBonusPct: number;
    mercenaryActive: boolean;
    totalWages: number;
  };
  // V6 Frontier & Underwater HUD fields
  currentRegionId: RegionId;
  currentRegionName: string;
  isDiving: boolean;
  underwaterDepth: number; // meters below surface (0 when above/surface)
  oxygen: number; // 0..maxOxygen
  maxOxygen: number;
  oxygenLow: boolean;
  detectorPing: {
    label: string;
    distance: number;
    bearing: number;
  } | null;
  inVolcanicHazard: boolean;
  abyssalGuardianPos: {
    x: number;
    y: number;
    z: number;
    alive: boolean;
    active: boolean;
    hp: number;
    maxHp: number;
    telegraph: string | null;
  };
  // V9 Story Campaign & Cinematic Cutscene HUD fields
  activeCutscene: ActiveCutsceneHud | null;
  activeCampaignObjective: {
    chapterNumber: number;
    chapterTitle: string;
    objectiveId: string;
    title: string;
    locationName?: string;
    progressText?: string | null;
    targetX?: number;
    targetZ?: number;
    distance?: number | null;
  } | null;
  campaignCompleted: boolean;
  // V10 Living Ocean HUD summary
  livingWorld: LivingWorldHudSummary;
  // V11 Beyond the Horizon (Far Meridian) HUD summary
  meridian: MeridianHudSummary;
  // V12 Ultimate Pirate Experience (Mastery & Endgame) HUD summary
  endgame: EndgameHudSummary;
  // V13 The Great Naval Age (Fleet Warfare, Fortresses & Conquest) HUD summary
  fleet: FleetHudSummary;
  // V14 The Endless Abyss (Deep Ocean Exploration, Survival & Bosses) HUD summary
  abyss: AbyssHudSummary;
  // V15 Legacy of the Seven Seas (Kingdoms, Diplomacy & Accord) HUD summary
  sevenSeas: SevenSeasHudSummary;
  // V19 The Expanding Ocean (The Veil of Stars, Celestial Navigation & Tides) HUD summary
  veilOfStars: VeilOfStarsHudSummary;
  // V23 The Great Adventures (Grand Adventure Director) HUD summary
  adventureSummary: AdventureHudSummary;
  // V24 The Living World (World Simulation Director) HUD summary
  worldSim: WorldSimulationHudSummary;
  // V25 The Infinite Voyage (Procedural Mission Director) HUD summary
  infiniteVoyage: InfiniteVoyageHudSummary;
  // V17 Beyond the Launch: Onboarding 2.0, Save Status & optional Dev Performance Monitor
  onboardingStep: number;
  onboardingCompleted: boolean;
  activeSaveSlot: 1 | 2 | 3;
  lastSavedAt: number | null;
  saveStatusMessage: string | null;
  devPerf?: DevPerfSnapshot;
}
