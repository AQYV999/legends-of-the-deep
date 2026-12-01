import type { FactionId, IslandId, NpcId, RegionId } from './types';

export type GrandAdventureId = 'crown_of_tides' | 'last_fleet' | 'hollow_king';

export type AdventureLifecycleStatus =
  | 'available'
  | 'accepted'
  | 'preparation'
  | 'in_progress'
  | 'stage_completed'
  | 'final_encounter'
  | 'completed'
  | 'failed'
  | 'abandoned';

export type AdventureDifficulty = 'Challenging' | 'Perilous' | 'Legendary';

export type AdventureEncounterType =
  | 'dangerous_passage'
  | 'abandoned_expedition'
  | 'rival_captain'
  | 'ancient_mechanism'
  | 'naval_ambush'
  | 'underwater_discovery'
  | 'treasure_vault'
  | 'escape_sequence';

export type AdventurePuzzleType =
  | 'navigation'
  | 'celestial'
  | 'mechanism'
  | 'environmental'
  | 'archaeological'
  | 'underwater';

export type AdventureStageActionKind =
  | 'talk_npc'
  | 'reach_location'
  | 'underwater_dive'
  | 'salvage_or_relic'
  | 'naval_combat'
  | 'puzzle'
  | 'decision'
  | 'boss_encounter';

export interface AdventureRequirementCheck {
  id: string;
  label: string;
  mandatory: boolean;
  category: 'level' | 'ship' | 'supplies' | 'ammo' | 'provisions' | 'diving' | 'crew';
  targetValue: number | string;
  hint: string;
}

export interface AdventurePuzzleDef {
  id: string;
  type: AdventurePuzzleType;
  title: string;
  prompt: string;
  clues: string[];
  /** For 'sequence' puzzles: player selects ordered symbols/glyphs; for 'choice': selects reasoned deduction */
  mode: 'sequence' | 'deduction';
  options: Array<{ id: string; label: string; detail: string }>;
  solution: string[]; // ordered IDs for sequence, or single-element [correctId] for deduction
  successNote: string;
  wrongHint: string;
}

export interface AdventureDecisionOption {
  id: string;
  label: string;
  tagline: string;
  description: string;
  consequenceSummary: string;
  factionRepChanges: Partial<Record<FactionId, number>>;
  bonusGold: number;
  bonusXp: number;
  storyFlag: string;
  rewardTitle?: string;
  rewardItemName?: string;
  journalOutcome: string;
}

export interface AdventureDecisionDef {
  id: string;
  title: string;
  speaker: string;
  prompt: string;
  options: AdventureDecisionOption[];
}

export interface AdventureBossPhaseDef {
  phase: 1 | 2 | 3;
  name: string;
  hpThresholdPct: number;
  telegraphText: string;
  attackName: string;
  attackDamage: number;
  vulnerabilityHint: string;
  /** Which tactical action breaks shield / deals bonus damage in this phase */
  counterAction: 'evade' | 'disrupt_seal' | 'exploit_vulnerability' | 'cannon_volley';
}

export interface AdventureBossDef {
  id: 'tidal_guardian' | 'ghost_admiral' | 'hollow_sentinel';
  name: string;
  title: string;
  arenaType: 'underwater_chamber' | 'naval_maelstrom' | 'abyssal_sanctum';
  maxHp: number;
  summary: string;
  visualNotes: string;
  phases: [AdventureBossPhaseDef, AdventureBossPhaseDef, AdventureBossPhaseDef];
  defeatLore: string;
}

export interface AdventureStageDef {
  id: string;
  stageNumber: number;
  title: string;
  subtitle: string;
  encounterType: AdventureEncounterType;
  actionKind: AdventureStageActionKind;
  objectiveText: string;
  destinationLabel: string;
  regionId: RegionId;
  islandId?: IslandId;
  targetNpcId?: NpcId;
  targetX: number;
  targetZ: number;
  targetRadius: number;
  requiresUnderwaterDepth?: number; // e.g., -6 meters
  requiredCount?: number;
  combatTargetKind?: 'warship' | 'ghost_ship' | 'sea_creature' | 'skeleton';
  salvageKind?: 'shipwreck' | 'treasure' | 'underwater_relic' | 'island_site';
  escapeTimeLimitSec?: number;
  puzzle?: AdventurePuzzleDef;
  decision?: AdventureDecisionDef;
  boss?: AdventureBossDef;
  clueUnlocked?: string;
  characterMet?: string;
  stageRewardGold: number;
  stageRewardXp: number;
  completionSummary: string;
}

export interface AdventureVariationPreset {
  id: string;
  label: string;
  weatherNote: string;
  clueVariant: string;
  optionalDiscoveryTitle: string;
  optionalDiscoveryBonusGold: number;
  enemyCompositionNote: string;
  waypointOffsetX: number;
  waypointOffsetZ: number;
}

export interface GrandAdventureDef {
  id: GrandAdventureId;
  code: string;
  title: string;
  subtitle: string;
  difficulty: AdventureDifficulty;
  estimatedStages: number;
  startingLocationLabel: string;
  startingRegionId: RegionId;
  startingNpcId: NpcId;
  premise: string;
  storyBackground: string;
  expectedDanger: string;
  requirements: AdventureRequirementCheck[];
  stages: AdventureStageDef[];
  variations: AdventureVariationPreset[];
  rewards: {
    baseGold: number;
    baseXp: number;
    rareCollectibleName: string;
    legendaryTitle: string;
    storyLoreTitle: string;
    storyLoreExcerpt: string;
    achievementLabel: string;
  };
}

export interface ActiveBossEncounterState {
  bossId: AdventureBossDef['id'];
  hp: number;
  maxHp: number;
  playerVitality: number;
  maxPlayerVitality: number;
  phase: 1 | 2 | 3;
  turnNumber: number;
  vulnerable: boolean;
  shielded: boolean;
  lastActionLog: string;
}

export interface AdventureJournalEntry {
  id: string;
  adventureId: GrandAdventureId;
  timestamp: number;
  kind: 'started' | 'stage' | 'clue' | 'character' | 'decision' | 'boss' | 'reward' | 'abandoned' | 'completed';
  title: string;
  detail: string;
}

export interface GrandAdventureProgress {
  adventureId: GrandAdventureId;
  status: AdventureLifecycleStatus;
  seed: number;
  variationId: string;
  currentStageIndex: number;
  stageObjectiveProgress: number;
  /** True once player physically arrived at/triggered a puzzle, decision, or boss stage */
  stageSiteReached: boolean;
  completedStageIds: string[];
  optionalDiscoveryClaimed: boolean;
  cluesFound: string[];
  charactersMet: string[];
  decisionsMade: Record<string, string>; // decisionId -> optionId
  bossDefeated: boolean;
  activeBoss: ActiveBossEncounterState | null;
  completionRewardClaimed: boolean;
  startedAt: number | null;
  completedAt: number | null;
  timesAbandoned: number;
}

export interface AdventureState {
  activeAdventureId: GrandAdventureId | null;
  pausedAdventureId: GrandAdventureId | null;
  adventures: Record<GrandAdventureId, GrandAdventureProgress>;
  storyFlags: string[];
  acquiredAdventureRewards: string[];
  journal: AdventureJournalEntry[];
}

export interface PreparationCheckResult {
  check: AdventureRequirementCheck;
  met: boolean;
  currentLabel: string;
}

export interface AdventurePreparationReport {
  adventureId: GrandAdventureId;
  canLaunch: boolean;
  mandatoryMetCount: number;
  mandatoryTotalCount: number;
  recommendedMetCount: number;
  recommendedTotalCount: number;
  checks: PreparationCheckResult[];
}

export interface AdventureHudSummary {
  activeAdventureId: GrandAdventureId | null;
  activeTitle: string | null;
  activeStatus: AdventureLifecycleStatus | null;
  currentStageNumber: number;
  totalStages: number;
  currentStageTitle: string | null;
  currentObjectiveText: string | null;
  destinationLabel: string | null;
  stageActionKind: AdventureStageActionKind | null;
  stageSiteReached: boolean;
  stageProgress: number;
  stageTarget: number;
  distanceToTarget: number | null;
  canInteractStageEncounter: boolean;
  completedCount: number;
  totalCount: number;
}
