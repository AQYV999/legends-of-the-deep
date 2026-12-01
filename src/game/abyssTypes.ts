export type AbyssBiomeId =
  | 'coral_veil'
  | 'sunken_gardens'
  | 'blackwater_trench'
  | 'leviathan_graveyard'
  | 'drowned_cathedral';

export type DepthZoneId = 'shallow' | 'mid' | 'deep' | 'abyssal';

export type DivingSuitTier = 'basic' | 'advanced' | 'deep_sea' | 'exploration';

export type AbyssEquipmentId =
  | 'suit_basic'
  | 'suit_advanced'
  | 'suit_deep_sea'
  | 'suit_exploration'
  | 'oxygen_tank_mk2'
  | 'underwater_lantern'
  | 'sonar_device'
  | 'reinforced_boots'
  | 'salvage_tool'
  | 'underwater_comms'
  | 'artifact_detector';

export type SalvageCategory =
  | 'shipwreck_recovery'
  | 'ancient_relic'
  | 'deep_sea_mining'
  | 'lost_cargo'
  | 'legendary_salvage';

export type ShipwreckId =
  | 'wreck_merchants_last'
  | 'wreck_black_pearl_remnant'
  | 'wreck_royal_fortune'
  | 'wreck_silent_fleet';

export type MarineSizeClass = 'small' | 'medium' | 'large';

export type MarineBehaviorPolicy =
  | 'schooling'
  | 'fleeing'
  | 'light_curious'
  | 'territorial'
  | 'predator'
  | 'gentle_giant';

export type MarineSpeciesId =
  | 'crimson_reef_fish'
  | 'amber_seabed_crab'
  | 'azure_moon_jelly'
  | 'emerald_sand_ray'
  | 'silvertip_reef_shark'
  | 'abyssal_moray'
  | 'royal_manta_ray'
  | 'blackwater_angler'
  | 'ancient_sea_turtle'
  | 'trench_giant_squid'
  | 'graveyard_stalker';

export type AbyssPuzzleId =
  | 'puzzle_sunken_seals'
  | 'puzzle_celestial_dial'
  | 'puzzle_energy_channels';

export type AbyssBossId = 'hollow_maw' | 'abyssal_warden' | 'leviathans_heir';

export type AbyssBossPhase =
  | 'patrol'
  | 'telegraph_primary'
  | 'attack_primary'
  | 'telegraph_special'
  | 'attack_special'
  | 'shielded'
  | 'vulnerable'
  | 'defeated';

export type AbyssExpeditionId =
  | 'exp_1_silent_depths'
  | 'exp_2_coral_crown'
  | 'exp_3_blackwater_signal'
  | 'exp_4_graveyard_giants'
  | 'exp_5_drowned_cathedral'
  | 'exp_6_heart_below';

export interface AbyssBiomeSpec {
  id: AbyssBiomeId;
  name: string;
  subtitle: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | 'Legendary';
  centerX: number;
  centerZ: number;
  radius: number;
  floorDepth: number; // negative Y meters
  depthZone: DepthZoneId;
  recommendedSuit: DivingSuitTier;
  fogHex: number;
  ambientHex: number;
  accentHex: string;
  baseVisibility: number; // meters without lantern
  darkRegion: boolean;
  description: string;
  rewardGold: number;
  rewardXp: number;
}

export interface AbyssEquipmentSpec {
  id: AbyssEquipmentId;
  name: string;
  category: 'suit' | 'support' | 'tool';
  suitTier?: DivingSuitTier;
  safeDepthMeters?: number;
  cost: number;
  minLevel: number;
  oxygenBonus: number;
  drainMultiplier: number;
  swimSpeedBonus: number;
  pressureResist: number;
  currentResist: number;
  visibilityBonus: number;
  sonarRange: number;
  salvageYieldBonus: number;
  description: string;
  effectSummary: string;
}

export interface ComputedAbyssDiveStats {
  equippedSuitTier: DivingSuitTier;
  equippedSuitName: string;
  safeDepthMeters: number;
  maxOxygen: number;
  drainRatePerSec: number;
  swimSpeedMult: number;
  pressureResist: number;
  currentResist: number;
  visibilityRange: number;
  sonarRange: number;
  artifactDetectorRange: number;
  salvageYieldMult: number;
  hasLantern: boolean;
  hasSonar: boolean;
  hasSalvageTool: boolean;
  hasComms: boolean;
  hasArtifactDetector: boolean;
  hasBoots: boolean;
}

export interface UnderwaterCurrentZone {
  id: string;
  biomeId: AbyssBiomeId;
  name: string;
  x: number;
  z: number;
  radius: number;
  minDepth: number;
  maxDepth: number;
  dirX: number;
  dirZ: number;
  strength: number; // m/s push force
}

export interface ThermalVentSpec {
  id: string;
  biomeId: AbyssBiomeId;
  name: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  plumeHeight: number;
  cycleSec: number;
  activeWindowSec: number;
  phaseOffsetSec: number;
  damagePerSec: number;
}

export interface AirPocketSpec {
  id: string;
  biomeId: AbyssBiomeId;
  name: string;
  x: number;
  y: number;
  z: number;
  radius: number;
}

export interface CoralHazardSpec {
  id: string;
  biomeId: AbyssBiomeId;
  name: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  damagePerSec: number;
}

export interface DivingBellStationSpec {
  id: string;
  biomeId: AbyssBiomeId;
  name: string;
  x: number;
  bellY: number;
  z: number;
  unlockedByDefault: boolean;
}

export interface MarineSpeciesSpec {
  id: MarineSpeciesId;
  name: string;
  sizeClass: MarineSizeClass;
  biomeIds: AbyssBiomeId[];
  behavior: MarineBehaviorPolicy;
  rarity: 'Common' | 'Uncommon' | 'Rare' | 'Apex';
  primaryHex: number;
  accentHex: number;
  swimSpeed: number;
  aggroRange: number;
  attackDamage: number;
  maxHp: number;
  description: string;
  behaviorNote: string;
  discoveryXp: number;
}

export interface MarineCreatureRuntime {
  uid: string;
  speciesId: MarineSpeciesId;
  biomeId: AbyssBiomeId;
  homeX: number;
  homeY: number;
  homeZ: number;
  x: number;
  y: number;
  z: number;
  heading: number;
  vx: number;
  vy: number;
  vz: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnTimer: number;
  state: 'cruise' | 'flee' | 'approach_light' | 'warn' | 'chase' | 'attack' | 'recover';
  stateTimer: number;
  attackCooldown: number;
  orbitPhase: number;
  threatened: boolean;
}

export interface ShipwreckSpec {
  id: ShipwreckId;
  name: string;
  biomeId: AbyssBiomeId;
  era: string;
  x: number;
  y: number;
  z: number;
  rotationY: number;
  hullLength: number;
  guardSpeciesId: MarineSpeciesId;
  loreNote: string;
  discoveryGold: number;
  discoveryXp: number;
}

export interface SalvageNodeSpec {
  id: string;
  biomeId: AbyssBiomeId;
  shipwreckId?: ShipwreckId;
  category: SalvageCategory;
  name: string;
  x: number;
  y: number;
  z: number;
  requiresSalvageTool?: boolean;
  rewardGold: number;
  rewardXp: number;
  tradeGoodId?: 'sunken_coral' | 'ancient_artifacts' | 'deep_ambergris' | 'stormglass_crystal' | 'metal';
  tradeGoodQty?: number;
  treasureTier?: 'silver_chest' | 'gold_chest' | 'ancient_relic' | 'legendary_artifact';
  description: string;
}

export interface AbyssPuzzleNodeSpec {
  nodeId: string;
  label: string;
  symbol: string;
  x: number;
  y: number;
  z: number;
}

export interface AbyssPuzzleSpec {
  id: AbyssPuzzleId;
  biomeId: AbyssBiomeId;
  name: string;
  mechanic: 'seal_sequence' | 'celestial_dial' | 'energy_channels';
  clueTitle: string;
  clueText: string;
  expectedSequence?: string[];
  targetDialValues?: [number, number, number];
  nodes: AbyssPuzzleNodeSpec[];
  rewardGold: number;
  rewardXp: number;
  unlocksChamberName: string;
}

export interface SubmergedArchiveSpec {
  id: string;
  biomeId: AbyssBiomeId;
  title: string;
  author: string;
  eraLabel: string;
  perspective: 'Imperial Ledger' | 'First Dynasty Priest' | 'Rebel Navigator' | 'Drowned Witness';
  x: number;
  y: number;
  z: number;
  excerpt: string;
  contradictionNote: string;
  rewardXp: number;
}

export interface AbyssBossSpec {
  id: AbyssBossId;
  name: string;
  title: string;
  biomeId: AbyssBiomeId;
  homeX: number;
  homeY: number;
  homeZ: number;
  aggroRadius: number;
  maxHp: number;
  primaryDamage: number;
  specialDamage: number;
  primaryHex: number;
  accentHex: number;
  firstKillGold: number;
  firstKillXp: number;
  repeatGold: number;
  repeatXp: number;
  tacticsHint: string;
}

export interface AbyssBossRuntime {
  id: AbyssBossId;
  x: number;
  y: number;
  z: number;
  heading: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  active: boolean;
  phase: AbyssBossPhase;
  phaseTimer: number;
  enraged: boolean;
  shieldActive: boolean;
  darknessShroudSec: number;
  telegraphText: string | null;
  targetX: number;
  targetY: number;
  targetZ: number;
  attackCooldown: number;
  hitFlashTimer: number;
  respawnTimer: number;
}

export interface AbyssExpeditionObjective {
  id: string;
  label: string;
}

export interface AbyssExpeditionSpec {
  id: AbyssExpeditionId;
  code: string;
  title: string;
  biomeId: AbyssBiomeId;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | 'Legendary';
  recommendedSuit: DivingSuitTier;
  briefing: string;
  targetX: number;
  targetZ: number;
  objectives: AbyssExpeditionObjective[];
  rewardGold: number;
  rewardXp: number;
  rewardTitleNote: string;
}

export interface AbyssExpeditionProgress {
  id: AbyssExpeditionId;
  started: boolean;
  objectivesDone: string[];
  completed: boolean;
  rewardClaimed: boolean;
}

export interface MarineJournalEntry {
  speciesId: MarineSpeciesId;
  discoveredAt: number;
  sightings: number;
  biomeFound: AbyssBiomeId;
}

export interface SonarPingResult {
  targetKind: 'shipwreck' | 'salvage' | 'puzzle' | 'archive' | 'air_pocket' | 'diving_bell' | 'boss' | 'biome';
  label: string;
  distance: number;
  depthMeters: number;
  bearingRad: number;
  x: number;
  y: number;
  z: number;
  timestamp: number;
}

export interface AbyssState {
  ownedEquipment: AbyssEquipmentId[];
  equippedSuit: DivingSuitTier;
  discoveredBiomes: AbyssBiomeId[];
  discoveredShipwrecks: ShipwreckId[];
  collectedSalvageIds: string[];
  unlockedDivingBellIds: string[];
  marineJournal: Partial<Record<MarineSpeciesId, MarineJournalEntry>>;
  sealSequenceProgress: string[];
  celestialDialValues: [number, number, number];
  energyChannelsLit: string[];
  solvedPuzzleIds: AbyssPuzzleId[];
  discoveredArchiveIds: string[];
  defeatedBossCounts: Record<AbyssBossId, number>;
  expeditions: Record<AbyssExpeditionId, AbyssExpeditionProgress>;
  activeExpeditionId: AbyssExpeditionId | null;
  deepestDepthMeters: number;
  totalSalvageCollected: number;
  totalAbyssDives: number;
  emergencyAscents: number;
}

export interface AbyssHudSummary {
  biomeId: AbyssBiomeId | null;
  biomeName: string | null;
  biomeAccentHex: string;
  depthZone: DepthZoneId;
  depthZoneLabel: string;
  depthMeters: number;
  safeDepthMeters: number;
  pressureStatus: 'Safe' | 'Caution' | 'Crushing';
  remainingDiveSeconds: number;
  equippedSuitName: string;
  hasLantern: boolean;
  hasSonar: boolean;
  hasSalvageTool: boolean;
  hasBoots: boolean;
  hasComms: boolean;
  hasArtifactDetector: boolean;
  inAirPocket: boolean;
  inThermalVent: boolean;
  inCurrentName: string | null;
  inCoralHazard: boolean;
  darknessShroudActive: boolean;
  sonarCooldownSec: number;
  lastSonarPing: SonarPingResult | null;
  activeExpeditionTitle: string | null;
  activeExpeditionProgress: string | null;
  activeExpeditionTarget: { x: number; z: number; label: string } | null;
  discoveredBiomesCount: number;
  discoveredSpeciesCount: number;
  totalSpeciesCount: number;
  salvageCount: number;
  totalSalvageCount: number;
  solvedPuzzlesCount: number;
  totalPuzzlesCount: number;
  bossesDefeatedCount: number;
  nearestDivingBell: { id: string; name: string; distance: number } | null;
  activeAbyssBoss: {
    id: AbyssBossId;
    name: string;
    title: string;
    hp: number;
    maxHp: number;
    phase: AbyssBossPhase;
    shieldActive: boolean;
    telegraph: string | null;
  } | null;
}
