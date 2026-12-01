import type {
  FactionId,
  RegionId,
  TreasureTier,
} from './types';

export type VoyageArchetypeId =
  | 'treasure_expedition'
  | 'naval_bounty'
  | 'underwater_salvage'
  | 'merchant_escort'
  | 'lost_expedition'
  | 'monster_contract'
  | 'ancient_mystery'
  | 'emergency_voyage';

export type VoyageCategoryGroup =
  | 'treasure'
  | 'naval'
  | 'underwater'
  | 'trade'
  | 'exploration'
  | 'monster_hunt'
  | 'legendary';

export type VoyageDifficulty =
  | 'Beginner'
  | 'Intermediate'
  | 'Advanced'
  | 'Expert'
  | 'Legendary';

export type VoyageDestinationKind =
  | 'island'
  | 'port'
  | 'underwater'
  | 'sea_lane'
  | 'lair';

export type VoyageClueKind =
  | 'written'
  | 'visual'
  | 'navigation'
  | 'celestial'
  | 'npc_rumor'
  | 'shipwreck_evidence'
  | 'underwater';

export type VoyageObjectiveKind =
  | 'gather_intel'
  | 'sail_destination'
  | 'investigate_site'
  | 'dig_treasure'
  | 'defeat_warship'
  | 'underwater_salvage'
  | 'defeat_monster'
  | 'escort_route'
  | 'deliver_cargo'
  | 'solve_mechanism'
  | 'return_harbor';

export type VoyageEnvironmentalCondition =
  | 'Clear Trade Winds'
  | 'Dense Sea Fog'
  | 'Approaching Squall'
  | 'Abyssal Undertow'
  | 'Starlight Meridian'
  | 'Gale Crosswinds';

export type ProceduralTreasureRarity =
  | 'common'
  | 'uncommon'
  | 'rare'
  | 'epic'
  | 'legendary';

export interface VoyageDestinationSpec {
  id: string;
  name: string;
  regionId: RegionId;
  kind: VoyageDestinationKind;
  x: number;
  z: number;
  minLevel: number;
  requiresDiving: boolean;
  depthMeters?: number;
  landmarks: string[];
  factionId: FactionId;
}

export interface VoyageObjectiveStep {
  id: string;
  title: string;
  description: string;
  kind: VoyageObjectiveKind;
  destinationId: string;
  destinationName: string;
  x: number;
  z: number;
  requiredDepth?: number;
  targetNpcId?: string;
  targetCount: number;
  progress: number;
  dependsOn: string[];
  optional: boolean;
  completed: boolean;
  rewardContributionGold: number;
  hintText: string;
}

export interface VoyageClueEntry {
  id: string;
  kind: VoyageClueKind;
  title: string;
  text: string;
  targetDestinationId: string;
  revealed: boolean;
}

export interface VoyageEncounterConfig {
  kind:
    | 'skeleton_guards'
    | 'hostile_warships'
    | 'sea_creatures'
    | 'storm_hazard'
    | 'rival_hunters'
    | 'distressed_vessel'
    | 'leviathan_threat';
  label: string;
  enemyCount: number;
  shipClass?: string;
  creatureKind?: string;
  environmentalHazard?: string;
  bossIncluded: boolean;
  threatRating: number;
}

export interface ProceduralTreasureSpec {
  templateId: string;
  name: string;
  rarity: ProceduralTreasureRarity;
  origin: string;
  historicalBackground: string;
  category:
    | 'relic'
    | 'coin_chest'
    | 'instrument'
    | 'sunken_idol'
    | 'captain_trophy';
  value: number;
  tier: TreasureTier;
  unique: boolean;
}

export type VoyageContractStatus =
  | 'available'
  | 'active'
  | 'completed'
  | 'abandoned'
  | 'declined';

export interface GeneratedVoyageContract {
  id: string;
  seed: string;
  archetypeId: VoyageArchetypeId;
  categoryGroup: VoyageCategoryGroup;
  title: string;
  summary: string;
  isLongExpedition: boolean;
  originPortId: string;
  originPortName: string;
  issuerNpcId: string;
  issuerName: string;
  destinationId: string;
  destinationName: string;
  regionId: RegionId;
  difficulty: VoyageDifficulty;
  estimatedMinutes: number;
  environmentalCondition: VoyageEnvironmentalCondition;
  worldStateTrigger: string | null;
  requiredLevel: number;
  requiresDivingGear: boolean;
  preparationAdvice: string;
  objectives: VoyageObjectiveStep[];
  clues: VoyageClueEntry[];
  encounter: VoyageEncounterConfig;
  rewardGold: number;
  rewardXp: number;
  rewardPlanks: number;
  rewardTreasure: ProceduralTreasureSpec | null;
  factionId: FactionId;
  factionRepDelta: number;
  expiresDay: number;
  status: VoyageContractStatus;
  acceptedDay?: number;
  hintsUsed: number;
  rewardClaimed: boolean;
  usedFallback?: boolean;
}

export interface VoyageHistoryEntry {
  id: string;
  seed: string;
  title: string;
  archetypeId: VoyageArchetypeId;
  destinationName: string;
  regionId: RegionId;
  difficulty: VoyageDifficulty;
  isLongExpedition: boolean;
  startedDay: number;
  finishedDay: number;
  status: 'completed' | 'abandoned';
  encountersFaced: string[];
  cluesFound: number;
  optionalCompleted: number;
  rewardGold: number;
  rewardXp: number;
  treasureName?: string;
}

export interface VoyageValidationIssue {
  code:
    | 'INVALID_DESTINATION'
    | 'INACCESSIBLE_REGION'
    | 'INVALID_NPC'
    | 'EMPTY_OBJECTIVES'
    | 'INVALID_DEPENDENCY'
    | 'CIRCULAR_DEPENDENCY'
    | 'CLUE_MISMATCH'
    | 'REWARD_OUT_OF_BOUNDS'
    | 'UNFAIR_BEGINNER_BOSS'
    | 'STORY_CONTRADICTION';
  message: string;
}

export interface GenerationFailureLogEntry {
  seed: string;
  archetypeId: VoyageArchetypeId;
  day: number;
  issues: VoyageValidationIssue[];
  recoveredWithFallback: boolean;
}

export interface InfiniteVoyageState {
  schemaVersion: 1;
  boardSeedCounter: number;
  lastRefreshedDay: number;
  recentDestinationIds: string[];
  recentArchetypeIds: VoyageArchetypeId[];
  availableContracts: GeneratedVoyageContract[];
  activeVoyage: GeneratedVoyageContract | null;
  history: VoyageHistoryEntry[];
  claimedContractIds: string[];
  claimedUniqueTreasureIds: string[];
  completedCount: number;
  generationFailures: GenerationFailureLogEntry[];
}

export interface InfiniteVoyageHudSummary {
  availableCount: number;
  activeId: string | null;
  activeTitle: string | null;
  activeArchetype: VoyageArchetypeId | null;
  activeStageText: string | null;
  activeTargetX: number | null;
  activeTargetZ: number | null;
  activeDestinationName: string | null;
  activeSeed: string | null;
  activeReadyToClaim: boolean;
  completedCount: number;
  boardLastRefreshedDay: number;
}

export type InfiniteVoyageEventKind =
  | 'reach_location'
  | 'talk_npc'
  | 'dig_treasure'
  | 'defeat_warship'
  | 'underwater_dive'
  | 'defeat_monster'
  | 'trade_delivery'
  | 'inspect_checkpoint';

export interface InfiniteVoyageProgressEvent {
  kind: InfiniteVoyageEventKind;
  x?: number;
  z?: number;
  depthMeters?: number;
  destinationId?: string;
  npcId?: string;
  portId?: string;
  amount?: number;
}
