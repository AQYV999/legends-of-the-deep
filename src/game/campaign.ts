import {
  CAMPAIGN_CHAPTERS,
  CHAPTER_BY_ID,
  CUTSCENES,
  LORE_ENTRIES,
  STORY_CHARACTERS,
  STORY_CHARACTER_ORDER,
} from './campaignData';
import type {
  CampaignChapterDef,
  CampaignChapterId,
  CampaignEndingSummary,
  CampaignObjectiveDef,
  CampaignRewardDef,
  CampaignState,
  CutsceneId,
  DialogueChoiceDef,
  DialogueSequenceDef,
  DialogueStepDef,
  LoreEntryDef,
  StoryBossId,
  StoryCharacterId,
  StoryChoiceRecord,
} from './campaignTypes';
import type { FactionId } from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function createInitialCampaignState(): CampaignState {
  const relationships = {} as Record<StoryCharacterId, number>;
  for (const id of STORY_CHARACTER_ORDER) {
    relationships[id] = 0;
  }
  return {
    schemaVersion: 1,
    started: true,
    currentChapterNumber: 1,
    currentChapterId: 'ch1_whisper',
    completedChapterIds: [],
    completedObjectiveIds: [],
    objectiveCounts: {},
    claimedChapterRewardIds: [],
    encounteredCharacters: [],
    relationships,
    storyFlags: {},
    choices: [],
    discoveredLoreIds: [],
    collectedStoryArtifacts: [],
    seenCutsceneIds: [],
    defeatedStoryBossIds: [],
    earnedStoryTitles: [],
    campaignCompleted: false,
    endingId: null,
  };
}

/**
 * Safely migrates V1–V8 saves (where campaign is undefined) and recovers
 * corrupted or partially saved V9 campaign state so players can never get stuck.
 */
export function sanitizeCampaignState(raw?: unknown): CampaignState {
  const base = createInitialCampaignState();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<CampaignState>;

  const validChapterIds = new Set<CampaignChapterId>(CAMPAIGN_CHAPTERS.map((c) => c.id));
  const validObjectiveIds = new Set<string>(
    CAMPAIGN_CHAPTERS.flatMap((c) => c.objectives.map((o) => o.id)),
  );
  const validLoreIds = new Set<string>(LORE_ENTRIES.map((l) => l.id));
  const validCutsceneIds = new Set<CutsceneId>(Object.keys(CUTSCENES) as CutsceneId[]);
  const validCharIds = new Set<StoryCharacterId>(STORY_CHARACTER_ORDER);

  const completedChapterIds = Array.isArray(r.completedChapterIds)
    ? Array.from(new Set(r.completedChapterIds.filter((id): id is CampaignChapterId => validChapterIds.has(id))))
    : [];

  const completedObjectiveIds = Array.isArray(r.completedObjectiveIds)
    ? Array.from(new Set(r.completedObjectiveIds.filter((id): id is string => typeof id === 'string' && validObjectiveIds.has(id))))
    : [];

  const claimedChapterRewardIds = Array.isArray(r.claimedChapterRewardIds)
    ? Array.from(new Set(r.claimedChapterRewardIds.filter((id): id is CampaignChapterId => validChapterIds.has(id))))
    : [];

  const objectiveCounts: Record<string, number> = {};
  if (r.objectiveCounts && typeof r.objectiveCounts === 'object') {
    for (const [k, v] of Object.entries(r.objectiveCounts)) {
      if (validObjectiveIds.has(k) && typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        objectiveCounts[k] = Math.floor(v);
      }
    }
  }

  const relationships = { ...base.relationships };
  if (r.relationships && typeof r.relationships === 'object') {
    for (const id of STORY_CHARACTER_ORDER) {
      const val = (r.relationships as Record<string, unknown>)[id];
      if (typeof val === 'number' && Number.isFinite(val)) {
        relationships[id] = clamp(Math.round(val), -100, 100);
      }
    }
  }

  const encounteredCharacters = Array.isArray(r.encounteredCharacters)
    ? Array.from(new Set(r.encounteredCharacters.filter((id): id is StoryCharacterId => validCharIds.has(id))))
    : [];

  const storyFlags: Record<string, string | boolean> = {};
  if (r.storyFlags && typeof r.storyFlags === 'object') {
    for (const [k, v] of Object.entries(r.storyFlags)) {
      if (typeof v === 'string' || typeof v === 'boolean') {
        storyFlags[k] = v;
      }
    }
  }

  const choices: StoryChoiceRecord[] = Array.isArray(r.choices)
    ? r.choices.filter(
        (c): c is StoryChoiceRecord =>
          Boolean(c && typeof c === 'object' && typeof c.decisionId === 'string' && typeof c.chosenOptionId === 'string'),
      )
    : [];

  const discoveredLoreIds = Array.isArray(r.discoveredLoreIds)
    ? Array.from(new Set(r.discoveredLoreIds.filter((id): id is string => typeof id === 'string' && validLoreIds.has(id))))
    : [];

  const collectedStoryArtifacts = Array.isArray(r.collectedStoryArtifacts)
    ? Array.from(new Set(r.collectedStoryArtifacts.filter((s): s is string => typeof s === 'string')))
    : [];

  const seenCutsceneIds = Array.isArray(r.seenCutsceneIds)
    ? Array.from(new Set(r.seenCutsceneIds.filter((id): id is CutsceneId => validCutsceneIds.has(id))))
    : [];

  const defeatedStoryBossIds = Array.isArray(r.defeatedStoryBossIds)
    ? Array.from(new Set(r.defeatedStoryBossIds.filter((s): s is string => typeof s === 'string')))
    : [];

  const earnedStoryTitles = Array.isArray(r.earnedStoryTitles)
    ? Array.from(new Set(r.earnedStoryTitles.filter((s): s is string => typeof s === 'string')))
    : [];

  const endingId =
    r.endingId === 'destroyed' || r.endingId === 'sealed' || r.endingId === 'preserved'
      ? r.endingId
      : null;

  let currentChapterId: CampaignChapterId =
    r.currentChapterId && validChapterIds.has(r.currentChapterId)
      ? r.currentChapterId
      : 'ch1_whisper';

  let campaignCompleted = Boolean(r.campaignCompleted || endingId !== null);

  // Reconcile stuck state: ensure currentChapterId points to the earliest uncompleted chapter
  if (!campaignCompleted) {
    const firstIncomplete = CAMPAIGN_CHAPTERS.find((ch) => !completedChapterIds.includes(ch.id));
    if (!firstIncomplete) {
      campaignCompleted = true;
      currentChapterId = 'ch8_heart_of_abyss';
    } else {
      currentChapterId = firstIncomplete.id;
    }
  } else {
    currentChapterId = 'ch8_heart_of_abyss';
  }

  const currentChapterNumber = CHAPTER_BY_ID[currentChapterId]?.number ?? 1;

  return {
    schemaVersion: 1,
    started: r.started !== false,
    currentChapterNumber,
    currentChapterId,
    completedChapterIds,
    completedObjectiveIds,
    objectiveCounts,
    claimedChapterRewardIds,
    encounteredCharacters,
    relationships,
    storyFlags,
    choices,
    discoveredLoreIds,
    collectedStoryArtifacts,
    seenCutsceneIds,
    defeatedStoryBossIds,
    earnedStoryTitles,
    campaignCompleted,
    endingId,
  };
}

export function getCurrentChapter(state: CampaignState): CampaignChapterDef {
  return CHAPTER_BY_ID[state.currentChapterId] ?? CAMPAIGN_CHAPTERS[0];
}

export function getActiveObjective(state: CampaignState): CampaignObjectiveDef | null {
  if (state.campaignCompleted) return null;
  const ch = getCurrentChapter(state);
  return ch.objectives.find((o) => !state.completedObjectiveIds.includes(o.id)) ?? null;
}

export function isObjectiveCompleted(state: CampaignState, objectiveId: string): boolean {
  return state.completedObjectiveIds.includes(objectiveId);
}

export function getObjectiveProgressText(state: CampaignState, obj: CampaignObjectiveDef): string | null {
  if (!obj.requiredCount || obj.requiredCount <= 1) return null;
  const cur = Math.min(obj.requiredCount, state.objectiveCounts[obj.id] ?? 0);
  return `${cur}/${obj.requiredCount}`;
}

export function getRelationshipTierLabel(score: number): string {
  if (score <= -30) return 'Sworn Rival';
  if (score <= -10) return 'Wary';
  if (score < 10) return 'Neutral';
  if (score < 28) return 'Allied';
  if (score < 50) return 'Trusted';
  return 'Sworn Confidant';
}

export function markCharacterEncountered(state: CampaignState, charId: StoryCharacterId): CampaignState {
  if (state.encounteredCharacters.includes(charId)) return state;
  return {
    ...state,
    encounteredCharacters: [...state.encounteredCharacters, charId],
  };
}

export function markCutsceneSeen(state: CampaignState, cutsceneId: CutsceneId): CampaignState {
  if (state.seenCutsceneIds.includes(cutsceneId)) return state;
  return {
    ...state,
    seenCutsceneIds: [...state.seenCutsceneIds, cutsceneId],
  };
}

export function recordStoryBossDefeat(state: CampaignState, bossId: StoryBossId): CampaignState {
  if (state.defeatedStoryBossIds.includes(bossId)) return state;
  return {
    ...state,
    defeatedStoryBossIds: [...state.defeatedStoryBossIds, bossId],
  };
}

export interface LoreDiscoveryResult {
  nextState: CampaignState;
  newlyDiscovered: LoreEntryDef | null;
  hiddenTruthUnlocked: LoreEntryDef | null;
  goldReward: number;
  xpReward: number;
}

export function discoverLoreEntry(state: CampaignState, loreId: string): LoreDiscoveryResult {
  const entry = LORE_ENTRIES.find((l) => l.id === loreId);
  if (!entry || state.discoveredLoreIds.includes(loreId)) {
    return {
      nextState: state,
      newlyDiscovered: null,
      hiddenTruthUnlocked: null,
      goldReward: 0,
      xpReward: 0,
    };
  }

  const nextIds = [...state.discoveredLoreIds, loreId];
  let goldReward = entry.rewardGold;
  let xpReward = entry.rewardXp;
  let hiddenTruthUnlocked: LoreEntryDef | null = null;

  const synthesisEntry = LORE_ENTRIES.find((l) => l.isHiddenSynthesis);
  if (synthesisEntry && !nextIds.includes(synthesisEntry.id)) {
    const nonSynthesisCount = nextIds.filter((id) => id !== synthesisEntry.id).length;
    if (nonSynthesisCount >= 4) {
      nextIds.push(synthesisEntry.id);
      hiddenTruthUnlocked = synthesisEntry;
      goldReward += synthesisEntry.rewardGold;
      xpReward += synthesisEntry.rewardXp;
    }
  }

  return {
    nextState: {
      ...state,
      discoveredLoreIds: nextIds,
    },
    newlyDiscovered: entry,
    hiddenTruthUnlocked,
    goldReward,
    xpReward,
  };
}

export interface ObjectiveUpdateResult {
  nextState: CampaignState;
  changed: boolean;
  objectiveCompleted: CampaignObjectiveDef | null;
  chapterCompleted: CampaignChapterDef | null;
  chapterReward: CampaignRewardDef | null;
  advancedToChapter: CampaignChapterDef | null;
}

/**
 * Advances or completes a campaign objective with strict anti-duplicate protection.
 * Automatically completes the chapter, claims rewards once, and advances to the next chapter.
 */
export function advanceCampaignObjective(
  state: CampaignState,
  objectiveId: string,
  incrementBy = 1,
): ObjectiveUpdateResult {
  if (state.campaignCompleted || state.completedObjectiveIds.includes(objectiveId)) {
    return {
      nextState: state,
      changed: false,
      objectiveCompleted: null,
      chapterCompleted: null,
      chapterReward: null,
      advancedToChapter: null,
    };
  }

  const targetChapter = CAMPAIGN_CHAPTERS.find((c) => c.objectives.some((o) => o.id === objectiveId));
  if (!targetChapter) {
    return {
      nextState: state,
      changed: false,
      objectiveCompleted: null,
      chapterCompleted: null,
      chapterReward: null,
      advancedToChapter: null,
    };
  }

  // Only allow completing objectives in the active chapter (or prerequisite order for Chapter 1)
  if (targetChapter.id !== state.currentChapterId) {
    return {
      nextState: state,
      changed: false,
      objectiveCompleted: null,
      chapterCompleted: null,
      chapterReward: null,
      advancedToChapter: null,
    };
  }

  const obj = targetChapter.objectives.find((o) => o.id === objectiveId)!;
  const required = obj.requiredCount ?? 1;
  const nextCounts = { ...state.objectiveCounts };
  const prevCount = nextCounts[objectiveId] ?? 0;
  const newCount = Math.min(required, prevCount + Math.max(1, incrementBy));
  nextCounts[objectiveId] = newCount;

  if (newCount < required) {
    return {
      nextState: {
        ...state,
        objectiveCounts: nextCounts,
      },
      changed: newCount !== prevCount,
      objectiveCompleted: null,
      chapterCompleted: null,
      chapterReward: null,
      advancedToChapter: null,
    };
  }

  const completedObjectiveIds = [...state.completedObjectiveIds, objectiveId];
  let completedChapterIds = [...state.completedChapterIds];
  let claimedChapterRewardIds = [...state.claimedChapterRewardIds];
  let earnedStoryTitles = [...state.earnedStoryTitles];
  let collectedStoryArtifacts = [...state.collectedStoryArtifacts];
  let currentChapterId = state.currentChapterId;
  let currentChapterNumber = state.currentChapterNumber;
  let campaignCompleted: boolean = state.campaignCompleted;

  let chapterCompleted: CampaignChapterDef | null = null;
  let chapterReward: CampaignRewardDef | null = null;
  let advancedToChapter: CampaignChapterDef | null = null;

  const allChapterObjsDone = targetChapter.objectives.every((o) => completedObjectiveIds.includes(o.id));
  if (allChapterObjsDone) {
    if (!completedChapterIds.includes(targetChapter.id)) {
      completedChapterIds = [...completedChapterIds, targetChapter.id];
    }
    chapterCompleted = targetChapter;
    if (!claimedChapterRewardIds.includes(targetChapter.id)) {
      claimedChapterRewardIds = [...claimedChapterRewardIds, targetChapter.id];
      chapterReward = targetChapter.reward;
      if (targetChapter.reward.title && !earnedStoryTitles.includes(targetChapter.reward.title)) {
        earnedStoryTitles = [...earnedStoryTitles, targetChapter.reward.title];
      }
      if (
        targetChapter.reward.artifactName &&
        !collectedStoryArtifacts.includes(targetChapter.reward.artifactName)
      ) {
        collectedStoryArtifacts = [...collectedStoryArtifacts, targetChapter.reward.artifactName];
      }
    }

    const nextIdx = CAMPAIGN_CHAPTERS.findIndex((c) => c.id === targetChapter.id) + 1;
    if (nextIdx < CAMPAIGN_CHAPTERS.length) {
      advancedToChapter = CAMPAIGN_CHAPTERS[nextIdx];
      currentChapterId = advancedToChapter.id;
      currentChapterNumber = advancedToChapter.number;
    } else {
      campaignCompleted = true;
    }
  }

  return {
    nextState: {
      ...state,
      completedObjectiveIds,
      objectiveCounts: nextCounts,
      completedChapterIds,
      claimedChapterRewardIds,
      earnedStoryTitles,
      collectedStoryArtifacts,
      currentChapterId,
      currentChapterNumber,
      campaignCompleted,
    },
    changed: true,
    objectiveCompleted: obj,
    chapterCompleted,
    chapterReward,
    advancedToChapter,
  };
}

export interface DialogueActionResult {
  nextState: CampaignState;
  factionDelta: Partial<Record<FactionId, number>>;
  objectiveResult: ObjectiveUpdateResult;
  loreResult: LoreDiscoveryResult;
  triggerCutsceneId: CutsceneId | null;
  spawnEncounter: 'morgan_duel' | 'drowned_king_summon' | null;
}

export function applyDialogueChoice(
  state: CampaignState,
  choice: DialogueChoiceDef,
  nowMs = Date.now(),
): DialogueActionResult {
  let nextState: CampaignState = {
    ...state,
    storyFlags: { ...state.storyFlags },
    relationships: { ...state.relationships },
    choices: [...state.choices],
  };

  if (choice.setFlags) {
    for (const [k, v] of Object.entries(choice.setFlags)) {
      nextState.storyFlags[k] = v;
    }
  }

  if (choice.relationshipDelta) {
    for (const [charKey, delta] of Object.entries(choice.relationshipDelta)) {
      const id = charKey as StoryCharacterId;
      if (typeof delta === 'number' && STORY_CHARACTERS[id]) {
        nextState.relationships[id] = clamp((nextState.relationships[id] ?? 0) + delta, -100, 100);
      }
    }
  }

  if (choice.decisionRecord) {
    const existingIdx = nextState.choices.findIndex(
      (c) => c.decisionId === choice.decisionRecord!.decisionId,
    );
    const rec: StoryChoiceRecord = {
      decisionId: choice.decisionRecord.decisionId,
      chapterNumber: nextState.currentChapterNumber,
      title: choice.decisionRecord.title,
      chosenOptionId: choice.id,
      chosenLabel: choice.decisionRecord.chosenLabel,
      consequenceSummary: choice.decisionRecord.consequenceSummary,
      decidedAt: nowMs,
    };
    if (existingIdx >= 0) {
      nextState.choices[existingIdx] = rec;
    } else {
      nextState.choices.push(rec);
    }

    // Handle Chapter 8 ending assignment
    if (choice.decisionRecord.decisionId === 'decision_d_heart_of_abyss') {
      if (choice.id === 'heart_destroy') nextState.endingId = 'destroyed';
      else if (choice.id === 'heart_seal') nextState.endingId = 'sealed';
      else if (choice.id === 'heart_preserve') nextState.endingId = 'preserved';
      nextState.campaignCompleted = true;
    }
  }

  let loreResult: LoreDiscoveryResult = {
    nextState,
    newlyDiscovered: null,
    hiddenTruthUnlocked: null,
    goldReward: 0,
    xpReward: 0,
  };
  if (choice.unlockLoreId) {
    loreResult = discoverLoreEntry(nextState, choice.unlockLoreId);
    nextState = loreResult.nextState;
  }

  let objectiveResult: ObjectiveUpdateResult = {
    nextState,
    changed: false,
    objectiveCompleted: null,
    chapterCompleted: null,
    chapterReward: null,
    advancedToChapter: null,
  };
  if (choice.completeObjectiveId) {
    objectiveResult = advanceCampaignObjective(nextState, choice.completeObjectiveId, 1);
    nextState = objectiveResult.nextState;
  }

  return {
    nextState,
    factionDelta: choice.factionDelta ?? {},
    objectiveResult,
    loreResult,
    triggerCutsceneId: choice.triggerCutsceneId ?? null,
    spawnEncounter: choice.spawnEncounter ?? null,
  };
}

export function applyDialogueStepCompletion(
  state: CampaignState,
  step: DialogueStepDef,
): DialogueActionResult {
  let nextState: CampaignState = {
    ...state,
    storyFlags: { ...state.storyFlags },
  };
  if (step.onFinishSetFlags) {
    for (const [k, v] of Object.entries(step.onFinishSetFlags)) {
      nextState.storyFlags[k] = v;
    }
  }
  let loreResult: LoreDiscoveryResult = {
    nextState,
    newlyDiscovered: null,
    hiddenTruthUnlocked: null,
    goldReward: 0,
    xpReward: 0,
  };
  if (step.onFinishUnlockLoreId) {
    loreResult = discoverLoreEntry(nextState, step.onFinishUnlockLoreId);
    nextState = loreResult.nextState;
  }
  let objectiveResult: ObjectiveUpdateResult = {
    nextState,
    changed: false,
    objectiveCompleted: null,
    chapterCompleted: null,
    chapterReward: null,
    advancedToChapter: null,
  };
  if (step.onFinishCompleteObjectiveId) {
    objectiveResult = advanceCampaignObjective(nextState, step.onFinishCompleteObjectiveId, 1);
    nextState = objectiveResult.nextState;
  }
  return {
    nextState,
    factionDelta: {},
    objectiveResult,
    loreResult,
    triggerCutsceneId: step.onFinishTriggerCutsceneId ?? null,
    spawnEncounter: null,
  };
}

export function filterVisibleChoices(
  choices: DialogueChoiceDef[] | undefined,
  state: CampaignState,
): DialogueChoiceDef[] {
  if (!choices) return [];
  return choices.filter((c) => {
    if (c.requiresFlag && !state.storyFlags[c.requiresFlag]) return false;
    if (c.forbidsFlag && state.storyFlags[c.forbidsFlag]) return false;
    return true;
  });
}

/* ======================== CONTEXTUAL BRANCHING DIALOGUES ======================== */
export function getDialogueForCharacter(
  characterId: StoryCharacterId,
  state: CampaignState,
): DialogueSequenceDef {
  const hiddenTruthKnown = state.discoveredLoreIds.includes('lore_hidden_truth_drowning');

  /* -------- 1. CAPTAIN ADRIAN VALE -------- */
  if (characterId === 'adrian_vale') {
    // Ch1 Objective 1: First meeting
    if (!isObjectiveCompleted(state, 'ch1_meet_vale')) {
      return {
        id: 'vale_ch1_intro',
        characterId: 'adrian_vale',
        title: 'A Whisper from the Deep',
        steps: [
          {
            speakerId: 'adrian_vale',
            speakerMood: 'Guarded',
            text: 'Easy on the gangplank, Captain. Keep your voice low—half the taverns in Tortuga have ears paid by Crownfall. Have you noticed the harbor lights flickering green tonight?',
          },
          {
            speakerId: 'adrian_vale',
            speakerMood: 'Urgent',
            text: 'Twenty years ago I pulled this bronze shard from an abyssal storm that swallowed my survey ship whole. It sat silent in my sea chest for two decades. Two nights ago, it began to hum—and compass needles started pulling northeast.',
            choices: [
              {
                id: 'vale_intro_curious',
                label: '“Show me the shard. If the sea is waking up, I want answers.”',
                sublabel: 'Curious · +10 Affinity with Adrian Vale',
                nextStepIndex: 2,
                setFlags: { vale_intro_stance: 'curious' },
                relationshipDelta: { adrian_vale: 10 },
                completeObjectiveId: 'ch1_meet_vale',
              },
              {
                id: 'vale_intro_cautious',
                label: '“Sounds like a Royal Navy trap or a smuggler’s ghost story, Vale.”',
                sublabel: 'Skeptical · +4 Affinity with Adrian Vale',
                nextStepIndex: 2,
                setFlags: { vale_intro_stance: 'skeptical' },
                relationshipDelta: { adrian_vale: 4 },
                completeObjectiveId: 'ch1_meet_vale',
              },
              {
                id: 'vale_intro_bold',
                label: '“Where ancient relics wake, legendary fortune follows. Point the heading.”',
                sublabel: 'Bold · +6 Affinity · Free Sailors +4',
                nextStepIndex: 2,
                setFlags: { vale_intro_stance: 'bold' },
                relationshipDelta: { adrian_vale: 6 },
                factionDelta: { free_sailors: 4 },
                completeObjectiveId: 'ch1_meet_vale',
              },
            ],
          },
          {
            speakerId: 'adrian_vale',
            speakerMood: 'Determined',
            text: 'Good—you’ve got steady nerve. Take a bearing up Tortuga Overlook just west of this pier and speak with Elara Wren. She’s an archaeologist kicked out of Crownfall for reading things the Admiralty wanted buried. She’ll know what this bronze is answering.',
            onFinishTriggerCutsceneId: state.seenCutsceneIds.includes('opening_horizon')
              ? undefined
              : 'opening_horizon',
          },
        ],
      };
    }

    // Ch1 Objective 5: Return after Shipwreck discovery -> Chapter 1 Story Decision
    if (
      isObjectiveCompleted(state, 'ch1_shipwreck_symbol') &&
      !isObjectiveCompleted(state, 'ch1_report_vale')
    ) {
      return {
        id: 'vale_ch1_finale',
        characterId: 'adrian_vale',
        title: 'The First Dynasty Revealed',
        steps: [
          {
            speakerId: 'adrian_vale',
            speakerMood: 'Stunned',
            text: 'By the stars… you actually reached that sunken barque and brought back the prow rubbing. Look at the spiral astrolabe—it matches my shard tooth for tooth. Elara was right: this belongs to the First Dynasty, drowned long before any modern flag sailed.',
          },
          {
            speakerId: 'adrian_vale',
            speakerMood: 'Serious',
            text: 'We aren’t the only ones watching those reefs. Royal Navy scouts are already sniffing around Tortuga, and Merchant Guild couriers are paying double for ancient bronze. Before we chart east toward the Shattered Archipelago, decide who hears of this discovery.',
            choices: [
              {
                id: 'ch1_keep_secret',
                label: 'Keep the discovery strictly between us and Elara.',
                sublabel: 'Vale +15 · Elara +10 · Free Sailors +6',
                nextStepIndex: 2,
                setFlags: { ch1_secret_choice: 'kept_secret' },
                relationshipDelta: { adrian_vale: 15, elara_wren: 10 },
                factionDelta: { free_sailors: 6 },
                decisionRecord: {
                  decisionId: 'decision_ch1_secret',
                  title: 'Fate of the First Dynasty Discovery',
                  chosenLabel: 'Kept Secret with Vale & Elara',
                  consequenceSummary:
                    'You swore an oath of secrecy with Vale and Elara, keeping the earliest Dynasty clues out of imperial hands.',
                },
                completeObjectiveId: 'ch1_report_vale',
              },
              {
                id: 'ch1_share_guild',
                label: 'Send a coded scholarly brief to the Golden Trade archivists.',
                sublabel: 'Elara +12 · Golden Trade +10 · Vale +4',
                nextStepIndex: 2,
                setFlags: { ch1_secret_choice: 'shared_guild' },
                relationshipDelta: { elara_wren: 12, adrian_vale: 4 },
                factionDelta: { golden_trade: 10 },
                decisionRecord: {
                  decisionId: 'decision_ch1_secret',
                  title: 'Fate of the First Dynasty Discovery',
                  chosenLabel: 'Shared with Golden Trade Scholars',
                  consequenceSummary:
                    'Merchant scholars funded your trail east, though whispers of the First Dynasty began spreading across trade ports.',
                },
                completeObjectiveId: 'ch1_report_vale',
              },
              {
                id: 'ch1_warn_navy',
                label: 'Forward an official warning to Admiral Thorne at Crownfall.',
                sublabel: 'Admiral Thorne +12 · Royal Navy +10 · Vale -6',
                nextStepIndex: 2,
                setFlags: { ch1_secret_choice: 'warned_navy' },
                relationshipDelta: { admiral_thorne: 12, adrian_vale: -6 },
                factionDelta: { royal_navy: 10 },
                decisionRecord: {
                  decisionId: 'decision_ch1_secret',
                  title: 'Fate of the First Dynasty Discovery',
                  chosenLabel: 'Reported to Crownfall’s Royal Navy',
                  consequenceSummary:
                    'Admiral Thorne took immediate interest in your log, accelerating Royal Navy mobilization around Dynasty ruins.',
                },
                completeObjectiveId: 'ch1_report_vale',
              },
            ],
          },
          {
            speakerId: 'adrian_vale',
            speakerMood: 'Resolved',
            text: 'Then our heading is set. Elara’s missing mentor left a trail through Palm Haven and Verdant Ruins in the Shattered Archipelago. Ready The Seafarer—our true voyage into the Forgotten Legacy begins now.',
          },
        ],
      };
    }

    // Chapter 1 guidance while exploring
    if (state.currentChapterId === 'ch1_whisper') {
      const nextHint = !isObjectiveCompleted(state, 'ch1_inspect_artifact')
        ? 'Elara Wren is waiting just up Tortuga Overlook to the west. Let her study the bronze shard against her resonator stone.'
        : !isObjectiveCompleted(state, 'ch1_investigate_sea')
          ? 'Board The Seafarer and sail northeast from Tortuga toward the luminous emerald water on your compass.'
          : 'You saw the reef lights—now press slightly farther northeast to the ancient First Dynasty shipwreck and inspect its glowing prow symbol [E].';
      return {
        id: 'vale_ch1_hint',
        characterId: 'adrian_vale',
        title: 'Captain Adrian Vale',
        steps: [
          {
            speakerId: 'adrian_vale',
            speakerMood: 'Focused',
            text: nextHint,
          },
        ],
      };
    }

    // Post-campaign or later chapters
    return {
      id: 'vale_later',
      characterId: 'adrian_vale',
      title: 'Captain Adrian Vale',
      steps: [
        {
          speakerId: 'adrian_vale',
          speakerMood: state.campaignCompleted ? 'Proud' : 'Watchful',
          text: state.campaignCompleted
            ? `Every sailor from Tortuga to Crownfall knows your name now, Captain. Whatever choice you made at the Heart of the Abyss, the First Dynasty’s ghost finally rests.`
            : `Steady sails, Captain. Check your Story Journal [O] whenever you need our heading for ${getCurrentChapter(state).title}. Watch your flank around both Crownfall and Blacktide’s corsairs.`,
        },
      ],
    };
  }

  /* -------- 2. ELARA WREN -------- */
  if (characterId === 'elara_wren') {
    if (
      isObjectiveCompleted(state, 'ch1_meet_vale') &&
      !isObjectiveCompleted(state, 'ch1_inspect_artifact')
    ) {
      return {
        id: 'elara_ch1_artifact',
        characterId: 'elara_wren',
        title: 'Echo of the First Dynasty',
        steps: [
          {
            speakerId: 'elara_wren',
            speakerMood: 'Excited',
            text: 'You must be the captain Adrian sent! Hold still—let me hold my sea-lamp beside his bronze shard. Look at the spiral etching on this pedestal… it’s answering the shard’s pitch!',
          },
          {
            speakerId: 'elara_wren',
            speakerMood: 'Awestruck',
            text: 'This alloy predates Crownfall by a millennium. It belongs to the First Dynasty—an oceanic civilization spoken of only in banned fragments. They built resonant sea-lanes across the deep before vanishing overnight in the Great Drowning.',
            choices: [
              {
                id: 'elara_ask_signal',
                label: '“Where is the emerald pulse pointing?”',
                sublabel: 'Scholarly · Elara +10 · Unlocks Ancient Lore',
                nextStepIndex: 2,
                relationshipDelta: { elara_wren: 10 },
                unlockLoreId: 'lore_first_dynasty_resonator',
                completeObjectiveId: 'ch1_inspect_artifact',
              },
              {
                id: 'elara_ask_danger',
                label: '“What sank an entire maritime empire overnight?”',
                sublabel: 'Cautious · Elara +8 · Unlocks Ancient Lore',
                nextStepIndex: 2,
                relationshipDelta: { elara_wren: 8 },
                setFlags: { asked_elara_drowning: true },
                unlockLoreId: 'lore_first_dynasty_resonator',
                completeObjectiveId: 'ch1_inspect_artifact',
              },
            ],
          },
          {
            speakerId: 'elara_wren',
            speakerMood: 'Determined',
            text: 'Look out over the northern reef! A pale column of emerald light just flared above the shallows—and beyond it lies a shipwreck drifting up from the deep trench. Sail out there immediately and examine whatever mark is carved on its hull!',
            onFinishTriggerCutsceneId: 'artifact_awakening',
          },
        ],
      };
    }

    if (!isObjectiveCompleted(state, 'ch1_meet_vale')) {
      return {
        id: 'elara_before_vale',
        characterId: 'elara_wren',
        title: 'Elara Wren',
        steps: [
          {
            speakerId: 'elara_wren',
            speakerMood: 'Curious',
            text: 'Pardon the ink stains, Captain! I’m calibrating a First Dynasty resonator stone—speak with Captain Adrian Vale down by Tortuga Quay first; he’s the one carrying the bronze shard I need to test.',
          },
        ],
      };
    }

    return {
      id: 'elara_ongoing',
      characterId: 'elara_wren',
      title: 'Elara Wren',
      steps: [
        {
          speakerId: 'elara_wren',
          speakerMood: hiddenTruthKnown ? 'Illuminated' : 'Studious',
          text: hiddenTruthKnown
            ? 'You pieced together the Hidden Truth of the Great Drowning! Knowing the Heart of the Abyss is a living sea-engine—not a mere cannon—changes everything when you face the Drowned King.'
            : `Every inscribed stone and harbor ledger you uncover adds to our Lore Archive (${state.discoveredLoreIds.length}/${LORE_ENTRIES.length} discovered). Find four fragments and we can synthesize the true cause of the Great Drowning!`,
        },
      ],
    };
  }

  /* -------- 3. ADMIRAL MARCUS THORNE -------- */
  if (characterId === 'admiral_thorne') {
    if (state.currentChapterId === 'ch3_crownfall' && !isObjectiveCompleted(state, 'ch3_meet_thorne')) {
      const warnedEarlier = state.storyFlags.ch1_secret_choice === 'warned_navy';
      return {
        id: 'thorne_ch3_intro',
        characterId: 'admiral_thorne',
        title: 'Crownfall’s Secret',
        steps: [
          {
            speakerId: 'admiral_thorne',
            speakerMood: 'Commanding',
            text: warnedEarlier
              ? 'Captain. Your earlier dispatch from Tortuga proved remarkably prescient—rare for an independent sailor. Step onto the quay; we have matters of imperial security to discuss.'
              : 'At ease, Captain. Did you truly think you could haul First Dynasty bronze across the Shattered Archipelago without Crownfall’s frigates taking notice?',
          },
          {
            speakerId: 'admiral_thorne',
            speakerMood: 'Calculating',
            text: 'The Royal Navy has monitored anomalies beneath the Sunken Kingdom for three generations. Inspect our restricted Admiralty archive chest near the plaza—see for yourself why the Crown cannot let corsairs or cultists claim the Heart of the Abyss.',
            onFinishCompleteObjectiveId: 'ch3_meet_thorne',
            onFinishTriggerCutsceneId: state.seenCutsceneIds.includes('crownfall_arrival')
              ? undefined
              : 'crownfall_arrival',
          },
        ],
      };
    }

    if (
      state.currentChapterId === 'ch3_crownfall' &&
      isObjectiveCompleted(state, 'ch3_inspect_archives') &&
      !isObjectiveCompleted(state, 'ch3_decide_navy')
    ) {
      return {
        id: 'thorne_ch3_decision',
        characterId: 'admiral_thorne',
        title: 'Decision: The Royal Navy’s Demand',
        steps: [
          {
            speakerId: 'admiral_thorne',
            speakerMood: 'Stern',
            text: 'Now you have read Dossier IV. Morgan Blacktide just raided one of our couriers carrying a Dynasty star-key fragment toward Skull Reach. Give me your answer, Captain: will you place your findings under Royal Navy command?',
            choices: [
              {
                id: 'navy_cooperate',
                label: 'Cooperate with the Royal Navy to secure the relics.',
                sublabel: 'Royal Navy +20 · Thorne +20 · Free Sailors -10',
                nextStepIndex: 1,
                setFlags: { decision_a_navy: 'cooperated' },
                relationshipDelta: { admiral_thorne: 20, adrian_vale: -5 },
                factionDelta: { royal_navy: 20, free_sailors: -10 },
                decisionRecord: {
                  decisionId: 'decision_a_royal_navy',
                  title: 'Decision A: Royal Navy Mandate',
                  chosenLabel: 'Cooperated with Admiral Thorne',
                  consequenceSummary:
                    'Crownfall granted naval backing for your expedition, straining your standing among independent corsairs.',
                },
                completeObjectiveId: 'ch3_decide_navy',
              },
              {
                id: 'navy_refuse',
                label: 'Refuse Thorne—the open sea answers to no admiral.',
                sublabel: 'Free Sailors +15 · Thorne -15 · Royal Navy -12',
                nextStepIndex: 1,
                setFlags: { decision_a_navy: 'refused' },
                relationshipDelta: { admiral_thorne: -15, morgan_blacktide: 8 },
                factionDelta: { free_sailors: 15, royal_navy: -12 },
                decisionRecord: {
                  decisionId: 'decision_a_royal_navy',
                  title: 'Decision A: Royal Navy Mandate',
                  chosenLabel: 'Defied Admiral Thorne',
                  consequenceSummary:
                    'You rejected Crownfall’s claim over the First Dynasty, earning respect from free captains while drawing naval scrutiny.',
                },
                completeObjectiveId: 'ch3_decide_navy',
              },
              {
                id: 'navy_leak_guild',
                label: 'Agree outwardly—but slip copies of Dossier IV to Elara & the Guild.',
                sublabel: 'Golden Trade +18 · Elara +15 · Royal Navy -8',
                nextStepIndex: 1,
                setFlags: { decision_a_navy: 'leaked_guild' },
                relationshipDelta: { elara_wren: 15, admiral_thorne: -8 },
                factionDelta: { golden_trade: 18, royal_navy: -8 },
                decisionRecord: {
                  decisionId: 'decision_a_royal_navy',
                  title: 'Decision A: Royal Navy Mandate',
                  chosenLabel: 'Leaked Admiralty Files to Scholars',
                  consequenceSummary:
                    'You broke the Admiralty’s monopoly on First Dynasty records, empowering Elara and the Golden Trade.',
                },
                completeObjectiveId: 'ch3_decide_navy',
              },
            ],
          },
          {
            speakerId: 'admiral_thorne',
            speakerMood: 'Measured',
            text: 'Your choice is entered into the Crown’s ledger. Either way, Morgan Blacktide holds the stolen Dynasty star-key at Skull Reach—sail east if you intend to claim it.',
          },
        ],
      };
    }

    return {
      id: 'thorne_ambient',
      characterId: 'admiral_thorne',
      title: 'Admiral Marcus Thorne',
      steps: [
        {
          speakerId: 'admiral_thorne',
          speakerMood: 'Disciplined',
          text:
            state.storyFlags.decision_a_navy === 'cooperated'
              ? 'Crownfall’s batteries stand behind you, Captain. Bring order to the relics before Blacktide or the Order drags these waters into chaos.'
              : 'Crownfall’s fleet keeps watch over every sea lane. Tread carefully with what you uncover from the First Dynasty.',
        },
      ],
    };
  }

  /* -------- 4. MORGAN BLACKTIDE -------- */
  if (characterId === 'morgan_blacktide') {
    if (
      state.currentChapterId === 'ch4_pirates_debt' &&
      isObjectiveCompleted(state, 'ch4_inspect_cargo') &&
      !isObjectiveCompleted(state, 'ch4_confront_morgan')
    ) {
      return {
        id: 'morgan_ch4_decision',
        characterId: 'morgan_blacktide',
        title: 'Decision: The Pirate’s Debt',
        steps: [
          {
            speakerId: 'morgan_blacktide',
            speakerMood: 'Grinning',
            text: 'Well, well—sniffing around my prize crates at Skull Reach! That bronze star-key cost me two sloops off Crownfall’s blockade, and it opens the drowned gates of the Sunken Kingdom. What’s your play, Captain?',
            choices: [
              {
                id: 'morgan_ally',
                label: 'Forge a corsair alliance—split the path to the Sunken Kingdom.',
                sublabel: 'Morgan +22 · Free Sailors +20 · Royal Navy -12',
                nextStepIndex: 1,
                setFlags: { decision_b_morgan: 'allied' },
                relationshipDelta: { morgan_blacktide: 22, admiral_thorne: -10 },
                factionDelta: { free_sailors: 20, royal_navy: -12 },
                decisionRecord: {
                  decisionId: 'decision_b_morgan',
                  title: 'Decision B: Pact with Morgan Blacktide',
                  chosenLabel: 'Forged Corsair Alliance',
                  consequenceSummary:
                    'Morgan Blacktide handed over the star-key coordinates as an equal partner, rallying outlaw captains behind you.',
                },
                completeObjectiveId: 'ch4_confront_morgan',
              },
              {
                id: 'morgan_truce',
                label: 'Strike a temporary truce—buy his chart reading and sail separate.',
                sublabel: 'Morgan +8 · Golden Trade +8',
                nextStepIndex: 1,
                setFlags: { decision_b_morgan: 'truce' },
                relationshipDelta: { morgan_blacktide: 8 },
                factionDelta: { golden_trade: 8 },
                decisionRecord: {
                  decisionId: 'decision_b_morgan',
                  title: 'Decision B: Pact with Morgan Blacktide',
                  chosenLabel: 'Negotiated a Wary Truce',
                  consequenceSummary:
                    'You secured the star-key translation without binding your flag to Blacktide’s fleet.',
                },
                completeObjectiveId: 'ch4_confront_morgan',
              },
              {
                id: 'morgan_challenge',
                label: 'Draw steel—take the star-key by force and duel Morgan Blacktide!',
                sublabel: 'Morgan -25 · Royal Navy +10 · Triggers Boss B Duel',
                nextStepIndex: 1,
                setFlags: { decision_b_morgan: 'fought' },
                relationshipDelta: { morgan_blacktide: -25, admiral_thorne: 10 },
                factionDelta: { royal_navy: 10, free_sailors: -8 },
                decisionRecord: {
                  decisionId: 'decision_b_morgan',
                  title: 'Decision B: Pact with Morgan Blacktide',
                  chosenLabel: 'Challenged Blacktide by Steel',
                  consequenceSummary:
                    'You challenged Morgan Blacktide to steel at Skull Reach to seize the star-key by force.',
                },
                spawnEncounter: 'morgan_duel',
              },
            ],
          },
          {
            speakerId: 'morgan_blacktide',
            speakerMood: 'Theatrical',
            text:
              state.storyFlags.decision_b_morgan === 'fought'
                ? 'Bold words on my own island! Clear the sand—let’s see if your cutlass holds as steady as your tongue!'
                : 'The star-key points straight beneath the waves of the Sunken Kingdom. Better buy real diving gear before you drop overboard—the Drowned Guardian doesn’t welcome dry-land tourists!',
          },
        ],
      };
    }

    return {
      id: 'morgan_ambient',
      characterId: 'morgan_blacktide',
      title: 'Morgan Blacktide',
      steps: [
        {
          speakerId: 'morgan_blacktide',
          speakerMood: 'Confident',
          text:
            state.currentChapterId === 'ch4_pirates_debt'
              ? 'Go inspect that marked Dynasty crate behind my palisade first, Captain—then come talk terms.'
              : state.storyFlags.decision_b_morgan === 'allied'
                ? 'Our flags fly well together, partner! Give the Dread Fleet hell out there.'
                : 'Keep your powder dry at Skull Reach, Captain. Every relic in these waters has a price.',
        },
      ],
    };
  }

  /* -------- 5. THE VEILED ORACLE -------- */
  if (characterId === 'veiled_oracle') {
    if (state.currentChapterId === 'ch6_abyssal_order' && !isObjectiveCompleted(state, 'ch6_confront_oracle')) {
      return {
        id: 'oracle_ch6_decision',
        characterId: 'veiled_oracle',
        title: 'Decision: The Abyssal Order',
        steps: [
          {
            speakerId: 'veiled_oracle',
            speakerMood: 'Serene',
            text: 'You smell of salt from the Sunken Kingdom, voyager. The Drowned Guardian fell before you, and now our Order’s schism can no longer stay veiled. Zealots within our ranks have summoned the Dread Fleet to wake the Heart of the Abyss.',
          },
          {
            speakerId: 'veiled_oracle',
            speakerMood: 'Solemn',
            text: 'My wardens have kept the First Dynasty’s warning alive for centuries. Tell the mist what you will do with the Abyssal Order.',
            choices: [
              {
                id: 'order_aid',
                label: 'Aid the Veiled Wardens and carry their Seal against the zealots.',
                sublabel: 'Abyssal Order +25 · Oracle +25',
                nextStepIndex: 2,
                setFlags: { decision_c_order: 'aided' },
                relationshipDelta: { veiled_oracle: 25, elara_wren: 8 },
                factionDelta: { abyssal_order: 25 },
                decisionRecord: {
                  decisionId: 'decision_c_abyssal_order',
                  title: 'Decision C: The Abyssal Order',
                  chosenLabel: 'Aided the Veiled Wardens',
                  consequenceSummary:
                    'The Veiled Oracle entrusted you with the ancient Seal to counter the zealots waking the Dread Fleet.',
                },
                completeObjectiveId: 'ch6_confront_oracle',
              },
              {
                id: 'order_expose',
                label: 'Expose the Order’s secrecy to the ports and scholars of the sea.',
                sublabel: 'Golden Trade +14 · Royal Navy +10 · Order -15',
                nextStepIndex: 2,
                setFlags: { decision_c_order: 'exposed' },
                relationshipDelta: { veiled_oracle: -10, elara_wren: 12, admiral_thorne: 8 },
                factionDelta: { golden_trade: 14, royal_navy: 10, abyssal_order: -15 },
                decisionRecord: {
                  decisionId: 'decision_c_abyssal_order',
                  title: 'Decision C: The Abyssal Order',
                  chosenLabel: 'Exposed the Abyssal Order',
                  consequenceSummary:
                    'You stripped away the Order’s century of secrecy so every captain could see the coming storm.',
                },
                completeObjectiveId: 'ch6_confront_oracle',
              },
              {
                id: 'order_oppose',
                label: 'Oppose the entire Order—no secret cult should guard the sea’s fate.',
                sublabel: 'Free Sailors +15 · Oracle -20 · Order -25',
                nextStepIndex: 2,
                setFlags: { decision_c_order: 'opposed' },
                relationshipDelta: { veiled_oracle: -20, morgan_blacktide: 10 },
                factionDelta: { free_sailors: 15, abyssal_order: -25 },
                decisionRecord: {
                  decisionId: 'decision_c_abyssal_order',
                  title: 'Decision C: The Abyssal Order',
                  chosenLabel: 'Opposed the Abyssal Order',
                  consequenceSummary:
                    'You defied both wardens and zealots alike, claiming the Veil Seal on your own terms.',
                },
                completeObjectiveId: 'ch6_confront_oracle',
              },
            ],
          },
          {
            speakerId: 'veiled_oracle',
            speakerMood: 'Prophetic',
            text: 'Look to the open sea. The Dread Fleet’s sails are already rising on the horizon. Break their ships, claim the final star-map, and descend to King Vaelor’s altar.',
          },
        ],
      };
    }

    return {
      id: 'oracle_ambient',
      characterId: 'veiled_oracle',
      title: 'The Veiled Oracle',
      steps: [
        {
          speakerId: 'veiled_oracle',
          speakerMood: 'Cryptic',
          text: 'The tide remembers what empires forget, voyager. Seek the sunken tablets across the islands—and return when you have walked beneath the waves of the Sunken Kingdom.',
        },
      ],
    };
  }

  /* -------- 6. VAELOR, THE DROWNED KING -------- */
  if (
    state.currentChapterId === 'ch8_heart_of_abyss' &&
    !isObjectiveCompleted(state, 'ch8_defeat_drowned_king')
  ) {
    return {
      id: 'drowned_king_ch8_trial',
      characterId: 'drowned_king',
      title: 'Trial of the Drowned King',
      steps: [
        {
          speakerId: 'drowned_king',
          speakerMood: 'Imperious',
          text: hiddenTruthKnown
            ? 'So… a mortal returns carrying the Hidden Truth of the Great Drowning. You know why my spires fell—yet knowledge alone does not grant the right to touch the Heart of the Abyss.'
            : 'Who dares disturb the sunken court of the First Dynasty? No fleet since the Great Drowning has stood before my altar and lived to command the tide.',
        },
        {
          speakerId: 'drowned_king',
          speakerMood: 'Wrathful',
          text: 'Before I yield the Heart to mortal hands, prove your strength matches your ambition. Face the Sovereign of the Deep!',
          choices: [
            {
              id: 'drowned_king_accept_trial',
              label: 'Draw steel — accept King Vaelor’s trial beneath the waves!',
              sublabel: 'Awakens Boss D: Vaelor, The Drowned King (2 Phases)',
              spawnEncounter: 'drowned_king_summon',
            },
          ],
        },
      ],
    };
  }

  return {
    id: 'drowned_king_ch8_finale',
    characterId: 'drowned_king',
    title: 'The Heart of the Abyss',
    steps: [
      {
        speakerId: 'drowned_king',
        speakerMood: 'Resonant',
        text: hiddenTruthKnown
          ? 'Your blade and resolve have passed my trial, mortal. Carrying the Hidden Truth, you know the Heart was never a weapon—it was the pulse that held our sea trenches in balance before my crown demanded too much.'
          : 'You have bested the echo of my crown. My First Dynasty raised spires above calm glass—until I forced the Heart to obey my will and brought the Great Drowning upon us all.',
      },
      {
        speakerId: 'drowned_king',
        speakerMood: 'Judging',
        text: 'The ancient core hums at your hand. Three paths lie before the endless ocean. Choose the legacy you will write for every ship that sails above.',
        choices: [
          {
            id: 'heart_destroy',
            label: 'Shatter the Heart of the Abyss so no empire or tyrant can ever abuse it.',
            sublabel: 'Ending: Shattered Tide · Free Sailors +25',
            nextStepIndex: 2,
            setFlags: { final_ending: 'destroyed' },
            relationshipDelta: { adrian_vale: 15, morgan_blacktide: 15, admiral_thorne: -10 },
            factionDelta: { free_sailors: 25 },
            decisionRecord: {
              decisionId: 'decision_d_heart_of_abyss',
              title: 'Decision D: Fate of the Heart of the Abyss',
              chosenLabel: 'Destroyed the Heart of the Abyss',
              consequenceSummary:
                'You shattered the ancient core, freeing the ocean forever from imperial superweapons and abyssal curses.',
            },
            completeObjectiveId: 'ch8_final_confrontation',
          },
          {
            id: 'heart_seal',
            label: 'Seal the Heart in eternal slumber using the First Dynasty wards.',
            sublabel: 'Ending: The Quiet Deep · Abyssal Order +25',
            nextStepIndex: 2,
            setFlags: { final_ending: 'sealed' },
            relationshipDelta: { veiled_oracle: 25, adrian_vale: 12, drowned_king: 20 },
            factionDelta: { abyssal_order: 25, golden_trade: 10 },
            decisionRecord: {
              decisionId: 'decision_d_heart_of_abyss',
              title: 'Decision D: Fate of the Heart of the Abyss',
              chosenLabel: 'Sealed the Heart Forever',
              consequenceSummary:
                'You calmed the geothermal core into timeless slumber, restoring peace to the ocean trenches and the spirits of the First Dynasty.',
            },
            completeObjectiveId: 'ch8_final_confrontation',
          },
          {
            id: 'heart_preserve',
            label: 'Preserve the Heart under open scholarly guardianship for a new era.',
            sublabel: 'Ending: Dawn of Navigators · Golden Trade +20 · Elara +25',
            nextStepIndex: 2,
            setFlags: { final_ending: 'preserved' },
            relationshipDelta: { elara_wren: 25, admiral_thorne: 12, drowned_king: 15 },
            factionDelta: { golden_trade: 20, royal_navy: 10 },
            decisionRecord: {
              decisionId: 'decision_d_heart_of_abyss',
              title: 'Decision D: Fate of the Heart of the Abyss',
              chosenLabel: 'Preserved & Studied the Heart',
              consequenceSummary:
                'Guided by Elara Wren’s translations, the Heart became a beacon of safe navigation rather than conquest.',
            },
            completeObjectiveId: 'ch8_final_confrontation',
          },
        ],
      },
      {
        speakerId: 'drowned_king',
        speakerMood: 'At Peace',
        text: 'It is done. Rise to the sunlight, Legend of the Deep—the ocean is endless, and this age belongs to you.',
        onFinishTriggerCutsceneId: 'final_confrontation_ending',
      },
    ],
  };
}

export function resolveCampaignEnding(state: CampaignState): CampaignEndingSummary | null {
  if (!state.campaignCompleted || !state.endingId) return null;

  const navyChoice = state.storyFlags.decision_a_navy;
  const morganChoice = state.storyFlags.decision_b_morgan;
  const orderChoice = state.storyFlags.decision_c_order;
  const factionNotes: string[] = [];

  if (navyChoice === 'cooperated') {
    factionNotes.push('Crownfall’s Royal Navy honors your commission across the western lanes.');
  } else if (navyChoice === 'leaked_guild') {
    factionNotes.push('Golden Trade scholars published the Admiralty’s hidden charts to every free harbor.');
  } else {
    factionNotes.push('Independent captains celebrate your defiance of Crownfall’s naval monopoly.');
  }

  if (morganChoice === 'allied') {
    factionNotes.push('Morgan Blacktide’s corsairs toast your flag at Skull Reach.');
  } else if (morganChoice === 'fought') {
    factionNotes.push('Word of your steel duel at Skull Reach echoes through every pirate tavern.');
  }

  if (orderChoice === 'aided') {
    factionNotes.push('The Veiled Oracle’s wardens keep vigil over Misty Island in your name.');
  }

  if (state.endingId === 'destroyed') {
    return {
      id: 'destroyed',
      title: 'Ending I: The Shattered Tide',
      epilogue:
        'With one decisive blow, the Heart of the Abyss broke into harmless luminescence. No admiral, warlord, or zealot will ever bend the deep trenches again—the endless ocean stays wild and free.',
      factionOutcome: factionNotes.join(' '),
      titleReward: 'Breaker of the Abyss',
    };
  }

  if (state.endingId === 'sealed') {
    return {
      id: 'sealed',
      title: 'Ending II: The Quiet Deep',
      epilogue:
        'The First Dynasty wards closed over the glowing core like a slow exhale. Across the archipelago, restless spectral ships vanished into calm dawn mist as King Vaelor’s sunken court finally rested.',
      factionOutcome: factionNotes.join(' '),
      titleReward: 'Warden of the Forgotten Legacy',
    };
  }

  return {
    id: 'preserved',
    title: 'Ending III: Dawn of the Navigators',
    epilogue:
      'Refusing both destruction and secrecy, you placed the stabilized Heart under open scholarly guardianship with Elara Wren and Adrian Vale. Its gentle current now guides voyagers beyond every charted horizon.',
    factionOutcome: factionNotes.join(' '),
    titleReward: 'Heir to the First Dynasty',
  };
}
