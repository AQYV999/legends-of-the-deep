import type { FactionId, IslandId, RegionId } from './types';

export type StoryCharacterId =
  | 'adrian_vale'
  | 'elara_wren'
  | 'admiral_thorne'
  | 'morgan_blacktide'
  | 'veiled_oracle'
  | 'drowned_king';

export type CampaignChapterId =
  | 'ch1_whisper'
  | 'ch2_cartographer'
  | 'ch3_crownfall'
  | 'ch4_pirates_debt'
  | 'ch5_sunken_kingdom'
  | 'ch6_abyssal_order'
  | 'ch7_dread_fleet'
  | 'ch8_heart_of_abyss';

export type CampaignObjectiveType =
  | 'visit_location'
  | 'interact_npc'
  | 'discover_artifact'
  | 'collect_item'
  | 'defeat_enemy'
  | 'defeat_boss'
  | 'defeat_ship'
  | 'navigate'
  | 'explore_area'
  | 'solve_puzzle'
  | 'deliver_item'
  | 'complete_voyage'
  | 'survive_encounter'
  | 'story_decision';

export type CutsceneId =
  | 'opening_horizon'
  | 'artifact_awakening'
  | 'shipwreck_discovery'
  | 'crownfall_arrival'
  | 'sunken_kingdom_discovery'
  | 'ghost_fleet_appearance'
  | 'heart_of_the_abyss'
  | 'final_confrontation_ending';

export type StoryBossId =
  | 'drowned_guardian'
  | 'morgan_blacktide'
  | 'ghost_admiral'
  | 'drowned_king';

export interface StoryBossDef {
  id: StoryBossId;
  name: string;
  title: string;
  chapterNumber: number;
  locationLabel: string;
  description: string;
  rewardNote: string;
}

export type MajorDecisionId =
  | 'decision_ch1_secret'
  | 'decision_a_royal_navy'
  | 'decision_b_morgan'
  | 'decision_c_abyssal_order'
  | 'decision_d_heart_of_abyss';

export interface StoryCharacterProfile {
  id: StoryCharacterId;
  name: string;
  role: string;
  factionLabel: string;
  factionId?: FactionId;
  personality: string;
  background: string;
  motivation: string;
  dialogueStyle: string;
  accentColor: string;
  coatColor: number;
  hatColor: number;
  sashColor: number;
  /** World spawn coordinates for physical 3D NPCs in the world (null if spectral/boss-only) */
  worldPos: {
    islandId: IslandId;
    x: number;
    z: number;
    facing: number;
    unlockChapter: number;
  } | null;
}

export interface CampaignObjectiveDef {
  id: string;
  chapterId: CampaignChapterId;
  title: string;
  description: string;
  type: CampaignObjectiveType;
  targetX?: number;
  targetZ?: number;
  locationName?: string;
  regionId?: RegionId;
  characterId?: StoryCharacterId;
  requiredCount?: number;
}

export interface CampaignRewardDef {
  gold: number;
  xp: number;
  title?: string;
  artifactName?: string;
  unlockCosmeticNote?: string;
}

export interface CampaignChapterDef {
  id: CampaignChapterId;
  number: number;
  title: string;
  subtitle: string;
  summary: string;
  revelation: string;
  objectives: CampaignObjectiveDef[];
  reward: CampaignRewardDef;
  playableTier: 'full_vertical_slice' | 'playable_integrated';
}

export interface DialogueChoiceDef {
  id: string;
  label: string;
  sublabel?: string;
  nextStepIndex?: number;
  requiresFlag?: string;
  forbidsFlag?: string;
  setFlags?: Record<string, string | boolean>;
  relationshipDelta?: Partial<Record<StoryCharacterId, number>>;
  factionDelta?: Partial<Record<FactionId, number>>;
  decisionRecord?: {
    decisionId: MajorDecisionId;
    title: string;
    chosenLabel: string;
    consequenceSummary: string;
  };
  completeObjectiveId?: string;
  unlockLoreId?: string;
  triggerCutsceneId?: CutsceneId;
  spawnEncounter?: 'morgan_duel' | 'drowned_king_summon';
}

export interface DialogueStepDef {
  speakerId: StoryCharacterId;
  speakerMood?: string;
  text: string;
  choices?: DialogueChoiceDef[];
  onFinishSetFlags?: Record<string, string | boolean>;
  onFinishCompleteObjectiveId?: string;
  onFinishUnlockLoreId?: string;
  onFinishTriggerCutsceneId?: CutsceneId;
}

export interface DialogueSequenceDef {
  id: string;
  characterId: StoryCharacterId;
  title: string;
  steps: DialogueStepDef[];
}

export interface StoryChoiceRecord {
  decisionId: MajorDecisionId;
  chapterNumber: number;
  title: string;
  chosenOptionId: string;
  chosenLabel: string;
  consequenceSummary: string;
  decidedAt: number;
}

export interface LoreEntryDef {
  id: string;
  title: string;
  category: 'first_dynasty' | 'expedition_record' | 'faction_secret' | 'ancient_artifact' | 'hidden_truth';
  locationLabel: string;
  summary: string;
  body: string;
  rewardGold: number;
  rewardXp: number;
  /** Physical 3D inspectable tablet/document location (optional for synthesis/dialogue lore) */
  worldPos?: {
    x: number;
    z: number;
    islandId?: IslandId;
  };
  /** If true, unlocks automatically once 4+ other lore entries are discovered */
  isHiddenSynthesis?: boolean;
}

export interface CutsceneDef {
  id: CutsceneId;
  title: string;
  subtitle: string;
  caption: string;
  durationSec: number;
  startPos: [number, number, number];
  endPos: [number, number, number];
  startLook: [number, number, number];
  endLook: [number, number, number];
  audioMood: 'mystery' | 'discovery' | 'imperial' | 'abyssal';
}

export interface ActiveCutsceneHud {
  id: CutsceneId;
  title: string;
  subtitle: string;
  caption: string;
  progress: number;
}

export interface CampaignState {
  schemaVersion: 1;
  started: boolean;
  currentChapterNumber: number;
  currentChapterId: CampaignChapterId;
  completedChapterIds: CampaignChapterId[];
  completedObjectiveIds: string[];
  objectiveCounts: Record<string, number>;
  claimedChapterRewardIds: CampaignChapterId[];
  encounteredCharacters: StoryCharacterId[];
  relationships: Record<StoryCharacterId, number>;
  storyFlags: Record<string, string | boolean>;
  choices: StoryChoiceRecord[];
  discoveredLoreIds: string[];
  collectedStoryArtifacts: string[];
  seenCutsceneIds: CutsceneId[];
  defeatedStoryBossIds: string[];
  earnedStoryTitles: string[];
  campaignCompleted: boolean;
  endingId: 'destroyed' | 'sealed' | 'preserved' | null;
}

export interface CampaignEndingSummary {
  id: 'destroyed' | 'sealed' | 'preserved';
  title: string;
  epilogue: string;
  factionOutcome: string;
  titleReward: string;
}
