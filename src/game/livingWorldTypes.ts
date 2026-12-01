import type { FactionId, PortId, RegionId, TradeGoodId, WeatherKind } from './types';

export type SeasonId = 'tidal_bloom' | 'monsoon_reign' | 'golden_current' | 'haunted_tide';

export type HarborFestivalId =
  | 'golden_harbor'
  | 'pirate_gathering'
  | 'naval_commemoration'
  | 'treasure_fair';

export type FactionWarId =
  | 'naval_blockade'
  | 'merchant_war'
  | 'pirate_uprising'
  | 'artifact_race';

export type WorldEventKind =
  | 'ghost_fleet_sighting'
  | 'merchant_convoy_rescue'
  | 'kraken_attack'
  | 'lost_treasure_expedition'
  | 'royal_navy_patrol'
  | 'volcanic_eruption'
  | 'abandoned_ship_discovery';

export type WorldBossId = 'leviathan' | 'ghost_admiral' | 'ancient_colossus';

export type LeviathanPhase =
  | 'dormant'
  | 'circling'
  | 'tentacle_surge'
  | 'weakpoint_exposed'
  | 'abyssal_frenzy'
  | 'defeated';

export type LongTermChallengeId =
  | 'master_explorer'
  | 'master_trader'
  | 'naval_legend'
  | 'monster_hunter'
  | 'treasure_seeker'
  | 'faction_champion'
  | 'storm_survivor'
  | 'abyssal_discoverer';

export interface SeasonConfig {
  id: SeasonId;
  name: string;
  subtitle: string;
  description: string;
  accentHex: string;
  skyTintHex: string;
  fogTintHex: string;
  fogDensityBonus: number;
  fishingBonusPct: number;
  tradeBonusPct: number;
  weatherWeights: Record<WeatherKind, number>;
  eventWeightMultipliers: Partial<Record<WorldEventKind, number>>;
  featuredBonusLabel: string;
}

export interface HarborFestivalConfig {
  id: HarborFestivalId;
  name: string;
  subtitle: string;
  portId: PortId;
  description: string;
  lanternHex: string;
  bannerHex: string;
  tradeBonusPct: number;
  taskTitle: string;
  taskHint: string;
  taskTarget: number;
  rewardGold: number;
  rewardXp: number;
  rewardCosmeticId?: string;
  rewardNote: string;
}

export interface FactionWarConfig {
  id: FactionWarId;
  name: string;
  subtitle: string;
  description: string;
  aggressorFaction: FactionId;
  defenderFaction: FactionId;
  affectedPortId: PortId;
  affectedRegionId: RegionId;
  targetGoodId: TradeGoodId;
  priceMultiplier: number;
  conditionLabel: string;
  objectiveText: string;
  targetCount: number;
  rewardGold: number;
  rewardXp: number;
  reputationDelta: number;
}

export interface WorldEventTemplate {
  kind: WorldEventKind;
  title: string;
  subtitle: string;
  difficulty: 'Moderate' | 'Perilous' | 'Legendary';
  description: string;
  objectiveText: string;
  targetCount: number;
  durationSec: number;
  cooldownSec: number;
  minLevel: number;
  preferredRegion?: RegionId;
  rewardGold: number;
  rewardXp: number;
  rewardNote: string;
  factionId?: FactionId;
  beaconHex: string;
}

export interface ActiveDirectorEvent {
  instanceId: string;
  kind: WorldEventKind;
  title: string;
  subtitle: string;
  difficulty: 'Moderate' | 'Perilous' | 'Legendary';
  regionId: RegionId;
  regionName: string;
  x: number;
  z: number;
  radius: number;
  objectiveText: string;
  progress: number;
  targetCount: number;
  rewardGold: number;
  rewardXp: number;
  rewardNote: string;
  remainingSec: number;
  durationSec: number;
  completed: boolean;
  rewardClaimed: boolean;
  spawnedDay: number;
  beaconHex: string;
  factionId?: FactionId;
}

export interface CompletedEventRecord {
  instanceId: string;
  kind: WorldEventKind;
  title: string;
  seasonId: SeasonId;
  completedDay: number;
  rewardGold: number;
  rewardXp: number;
  completedAt: number;
}

export interface WorldBossCatalogEntry {
  id: WorldBossId;
  name: string;
  title: string;
  domain: string;
  locationHint: string;
  phasesSummary: string;
  rewardsSummary: string;
  spawnX: number;
  spawnZ: number;
}

export interface LeviathanBossState {
  active: boolean;
  alive: boolean;
  x: number;
  y: number;
  z: number;
  homeX: number;
  homeZ: number;
  heading: number;
  orbitAngle: number;
  hp: number;
  maxHp: number;
  phase: LeviathanPhase;
  phaseNumber: 1 | 2 | 3 | 4;
  phaseTimer: number;
  attackCooldown: number;
  hitFlash: number;
  weakPointExposed: boolean;
  tentaclesRaised: number; // 0..1 animation factor
  surgeWaveProgress: number; // 0..1 expanding water ring
  telegraphLabel: string | null;
}

export interface LongTermChallengeDefinition {
  id: LongTermChallengeId;
  title: string;
  description: string;
  target: number;
  unitLabel: string;
  rewardGold: number;
  rewardXp: number;
  rewardNote: string;
}

export interface LongTermChallengeProgress {
  id: LongTermChallengeId;
  title: string;
  description: string;
  current: number;
  target: number;
  unitLabel: string;
  completed: boolean;
  claimed: boolean;
  rewardGold: number;
  rewardXp: number;
  rewardNote: string;
}

export interface LivingWorldState {
  schemaVersion: 1;
  syncMode: 'local_singleplayer';
  worldDay: number;
  seasonId: SeasonId;
  seasonDay: number;
  seasonElapsedSec: number;
  activeFestivalId: HarborFestivalId | null;
  festivalCycleId: string;
  festivalTaskProgress: number;
  claimedFestivalCycles: string[];
  activeFactionWarId: FactionWarId;
  factionWarProgress: number;
  resolvedFactionWarCount: number;
  activeEvents: ActiveDirectorEvent[];
  eventCooldowns: Partial<Record<WorldEventKind, number>>;
  completedEventLog: CompletedEventRecord[];
  trackedEventId: string | null;
  bossDefeats: Record<WorldBossId, number>;
  claimedChallengeIds: LongTermChallengeId[];
  claimedRewardIds: string[];
  eventSequence: number;
}

export interface LivingWorldHudSummary {
  syncMode: 'local_singleplayer';
  worldDay: number;
  seasonId: SeasonId;
  seasonName: string;
  seasonAccentHex: string;
  seasonDay: number;
  daysPerSeason: number;
  seasonBonusLabel: string;
  activeFestivalId: HarborFestivalId | null;
  activeFestivalName: string | null;
  activeFestivalTaskLabel: string | null;
  festivalTaskProgress: number;
  festivalTaskTarget: number;
  festivalRewardClaimed: boolean;
  activeFactionWarId: FactionWarId;
  activeFactionWarName: string;
  economyConditionLabel: string;
  activeEvents: ActiveDirectorEvent[];
  trackedEventId: string | null;
  bossDefeats: Record<WorldBossId, number>;
  leviathanActive: boolean;
  leviathanX: number;
  leviathanZ: number;
  leviathanAlive: boolean;
  completedEventCount: number;
}
