import { GRAND_ADVENTURES, GRAND_ADVENTURE_ORDER } from './adventureDefinitions';
import type {
  ActiveBossEncounterState,
  AdventureBossDef,
  AdventureHudSummary,
  AdventureJournalEntry,
  AdventurePreparationReport,
  AdventureStageDef,
  AdventureState,
  AdventureVariationPreset,
  GrandAdventureId,
  GrandAdventureProgress,
  PreparationCheckResult,
} from './adventureTypes';
import type { NpcId, ProgressionState } from './types';

const MAX_JOURNAL_ENTRIES = 120;

export function pickAdventureVariation(
  adventureId: GrandAdventureId,
  seed: number,
): AdventureVariationPreset {
  const def = GRAND_ADVENTURES[adventureId];
  const idx = Math.abs(Math.floor(seed)) % def.variations.length;
  return def.variations[idx] ?? def.variations[0];
}

export function createInitialAdventureProgress(
  adventureId: GrandAdventureId,
  seed = 101 + GRAND_ADVENTURE_ORDER.indexOf(adventureId) * 37,
): GrandAdventureProgress {
  const variation = pickAdventureVariation(adventureId, seed);
  return {
    adventureId,
    status: 'available',
    seed,
    variationId: variation.id,
    currentStageIndex: 0,
    stageObjectiveProgress: 0,
    stageSiteReached: false,
    completedStageIds: [],
    optionalDiscoveryClaimed: false,
    cluesFound: [],
    charactersMet: [],
    decisionsMade: {},
    bossDefeated: false,
    activeBoss: null,
    completionRewardClaimed: false,
    startedAt: null,
    completedAt: null,
    timesAbandoned: 0,
  };
}

export function createInitialAdventureState(): AdventureState {
  const adventures = {} as Record<GrandAdventureId, GrandAdventureProgress>;
  for (const id of GRAND_ADVENTURE_ORDER) {
    adventures[id] = createInitialAdventureProgress(id);
  }
  return {
    activeAdventureId: null,
    pausedAdventureId: null,
    adventures,
    storyFlags: [],
    acquiredAdventureRewards: [],
    journal: [],
  };
}

/** 100% safe V1-V22 -> V23 migration & save sanitization */
export function sanitizeAdventureState(raw: unknown): AdventureState {
  const base = createInitialAdventureState();
  if (!raw || typeof raw !== 'object') return base;
  const src = raw as Partial<AdventureState>;

  if (src.adventures && typeof src.adventures === 'object') {
    for (const id of GRAND_ADVENTURE_ORDER) {
      const def = GRAND_ADVENTURES[id];
      const rawAdv = src.adventures[id];
      if (!rawAdv || typeof rawAdv !== 'object') continue;
      const seed =
        typeof rawAdv.seed === 'number' && Number.isFinite(rawAdv.seed)
          ? Math.abs(Math.floor(rawAdv.seed))
          : base.adventures[id].seed;
      const variation =
        def.variations.find((v) => v.id === rawAdv.variationId) ?? pickAdventureVariation(id, seed);
      const validStageIds = new Set(def.stages.map((s) => s.id));
      const completedStageIds = Array.isArray(rawAdv.completedStageIds)
        ? Array.from(new Set(rawAdv.completedStageIds.filter((s) => validStageIds.has(s))))
        : [];
      const currentStageIndex =
        typeof rawAdv.currentStageIndex === 'number' && Number.isFinite(rawAdv.currentStageIndex)
          ? Math.max(0, Math.min(def.stages.length - 1, Math.floor(rawAdv.currentStageIndex)))
          : 0;
      const allowedStatuses = new Set([
        'available',
        'accepted',
        'preparation',
        'in_progress',
        'stage_completed',
        'final_encounter',
        'completed',
        'failed',
        'abandoned',
      ]);
      const status =
        typeof rawAdv.status === 'string' && allowedStatuses.has(rawAdv.status)
          ? rawAdv.status
          : 'available';

      base.adventures[id] = {
        adventureId: id,
        status,
        seed,
        variationId: variation.id,
        currentStageIndex,
        stageObjectiveProgress:
          typeof rawAdv.stageObjectiveProgress === 'number' &&
          Number.isFinite(rawAdv.stageObjectiveProgress)
            ? Math.max(0, Math.floor(rawAdv.stageObjectiveProgress))
            : 0,
        stageSiteReached: Boolean(rawAdv.stageSiteReached),
        completedStageIds,
        optionalDiscoveryClaimed: Boolean(rawAdv.optionalDiscoveryClaimed),
        cluesFound: Array.isArray(rawAdv.cluesFound)
          ? Array.from(new Set(rawAdv.cluesFound.filter((s): s is string => typeof s === 'string')))
          : [],
        charactersMet: Array.isArray(rawAdv.charactersMet)
          ? Array.from(new Set(rawAdv.charactersMet.filter((s): s is string => typeof s === 'string')))
          : [],
        decisionsMade:
          rawAdv.decisionsMade && typeof rawAdv.decisionsMade === 'object'
            ? Object.fromEntries(
                Object.entries(rawAdv.decisionsMade).filter(
                  ([k, v]) => typeof k === 'string' && typeof v === 'string',
                ),
              )
            : {},
        bossDefeated: Boolean(rawAdv.bossDefeated),
        activeBoss:
          rawAdv.activeBoss &&
          typeof rawAdv.activeBoss === 'object' &&
          typeof rawAdv.activeBoss.hp === 'number'
            ? { ...rawAdv.activeBoss }
            : null,
        completionRewardClaimed: Boolean(rawAdv.completionRewardClaimed),
        startedAt: typeof rawAdv.startedAt === 'number' ? rawAdv.startedAt : null,
        completedAt: typeof rawAdv.completedAt === 'number' ? rawAdv.completedAt : null,
        timesAbandoned:
          typeof rawAdv.timesAbandoned === 'number' && Number.isFinite(rawAdv.timesAbandoned)
            ? Math.max(0, Math.floor(rawAdv.timesAbandoned))
            : 0,
      };
    }
  }

  const activeId =
    src.activeAdventureId && GRAND_ADVENTURE_ORDER.includes(src.activeAdventureId)
      ? src.activeAdventureId
      : null;
  if (
    activeId &&
    base.adventures[activeId].status !== 'completed' &&
    base.adventures[activeId].status !== 'available' &&
    base.adventures[activeId].status !== 'abandoned'
  ) {
    base.activeAdventureId = activeId;
  }

  const pausedId =
    src.pausedAdventureId &&
    GRAND_ADVENTURE_ORDER.includes(src.pausedAdventureId) &&
    src.pausedAdventureId !== base.activeAdventureId
      ? src.pausedAdventureId
      : null;
  base.pausedAdventureId = pausedId;

  base.storyFlags = Array.isArray(src.storyFlags)
    ? Array.from(new Set(src.storyFlags.filter((s): s is string => typeof s === 'string')))
    : [];
  base.acquiredAdventureRewards = Array.isArray(src.acquiredAdventureRewards)
    ? Array.from(
        new Set(src.acquiredAdventureRewards.filter((s): s is string => typeof s === 'string')),
      )
    : [];
  base.journal = Array.isArray(src.journal)
    ? src.journal
        .filter(
          (j): j is AdventureJournalEntry =>
            Boolean(j) &&
            typeof j === 'object' &&
            typeof j.id === 'string' &&
            typeof j.title === 'string' &&
            typeof j.detail === 'string',
        )
        .slice(-MAX_JOURNAL_ENTRIES)
    : [];

  return base;
}

function appendJournal(
  state: AdventureState,
  adventureId: GrandAdventureId,
  kind: AdventureJournalEntry['kind'],
  title: string,
  detail: string,
): void {
  state.journal.push({
    id: `aj_${adventureId}_${state.journal.length + 1}_${Date.now().toString(36)}`,
    adventureId,
    timestamp: Date.now(),
    kind,
    title,
    detail,
  });
  if (state.journal.length > MAX_JOURNAL_ENTRIES) {
    state.journal = state.journal.slice(-MAX_JOURNAL_ENTRIES);
  }
}

/* ======================== EXPEDITION PREPARATION EVALUATOR ======================== */

export function evaluateAdventurePreparation(
  progression: ProgressionState,
  adventureId: GrandAdventureId,
): AdventurePreparationReport {
  const def = GRAND_ADVENTURES[adventureId];
  const totalAmmo =
    progression.cannonballs +
    progression.chainShot +
    progression.incendiaryShot +
    progression.heavyShot;
  const divingGearCount =
    (progression.frontier?.ownedDivingGear?.length ?? 0) +
    (progression.abyss?.ownedEquipment?.length ?? 0);

  const checks: PreparationCheckResult[] = def.requirements.map((check) => {
    let met = false;
    let currentLabel = '';
    const targetNum = typeof check.targetValue === 'number' ? check.targetValue : 1;

    switch (check.category) {
      case 'level':
        met = progression.level >= targetNum;
        currentLabel = `Lv.${progression.level} / Lv.${targetNum}`;
        break;
      case 'supplies':
        met = progression.planks >= targetNum;
        currentLabel = `${progression.planks} / ${targetNum} Planks`;
        break;
      case 'ammo':
        met = totalAmmo >= targetNum;
        currentLabel = `${totalAmmo} / ${targetNum} Shot`;
        break;
      case 'provisions':
        met = progression.provisions >= targetNum;
        currentLabel = `${progression.provisions} / ${targetNum} Grog`;
        break;
      case 'diving':
        met = divingGearCount >= targetNum;
        currentLabel =
          divingGearCount > 0 ? `${divingGearCount} Diving Gear Ready` : 'Standard Swim Lung (No Suit)';
        break;
      case 'crew':
        met = (progression.society?.crew?.length ?? 0) >= targetNum;
        currentLabel = `${progression.society?.crew?.length ?? 0} / ${targetNum} Crew`;
        break;
      case 'ship':
        met = progression.upgrades.shipClass !== 'sloop' || targetNum <= 1;
        currentLabel = progression.upgrades.shipClass;
        break;
    }
    return { check, met, currentLabel };
  });

  const mandatory = checks.filter((c) => c.check.mandatory);
  const recommended = checks.filter((c) => !c.check.mandatory);
  const mandatoryMetCount = mandatory.filter((c) => c.met).length;
  const recommendedMetCount = recommended.filter((c) => c.met).length;

  return {
    adventureId,
    canLaunch: mandatoryMetCount === mandatory.length,
    mandatoryMetCount,
    mandatoryTotalCount: mandatory.length,
    recommendedMetCount,
    recommendedTotalCount: recommended.length,
    checks,
  };
}

/* ======================== ADVENTURE LIFECYCLE ======================== */

export function getActiveAdventureStage(
  progression: ProgressionState,
): {
  adventureId: GrandAdventureId;
  def: (typeof GRAND_ADVENTURES)[GrandAdventureId];
  progress: GrandAdventureProgress;
  stage: AdventureStageDef;
  variation: AdventureVariationPreset;
} | null {
  const activeId = progression.adventures?.activeAdventureId;
  if (!activeId) return null;
  const def = GRAND_ADVENTURES[activeId];
  const progress = progression.adventures.adventures[activeId];
  if (!def || !progress) return null;
  if (
    progress.status !== 'in_progress' &&
    progress.status !== 'stage_completed' &&
    progress.status !== 'final_encounter' &&
    progress.status !== 'failed'
  ) {
    return null;
  }
  const stage = def.stages[progress.currentStageIndex];
  if (!stage) return null;
  const variation =
    def.variations.find((v) => v.id === progress.variationId) ??
    pickAdventureVariation(activeId, progress.seed);
  return { adventureId: activeId, def, progress, stage, variation };
}

export function getActiveAdventureWaypoint(
  progression: ProgressionState,
): { x: number; z: number; label: string; radius: number; requiresUnderwaterDepth?: number } | null {
  const ctx = getActiveAdventureStage(progression);
  if (!ctx) return null;
  if (ctx.stage.targetRadius >= 50000) return null;
  // Apply controlled seeded variation offset ONLY on non-NPC exploration/dive stages within validated radius
  const applyOffset = !ctx.stage.targetNpcId && ctx.stage.actionKind !== 'boss_encounter';
  return {
    x: ctx.stage.targetX + (applyOffset ? ctx.variation.waypointOffsetX : 0),
    z: ctx.stage.targetZ + (applyOffset ? ctx.variation.waypointOffsetZ : 0),
    label: `${ctx.def.title} — ${ctx.stage.title}`,
    radius: ctx.stage.targetRadius,
    requiresUnderwaterDepth: ctx.stage.requiresUnderwaterDepth,
  };
}

export function acceptGrandAdventure(
  progression: ProgressionState,
  adventureId: GrandAdventureId,
  customSeed?: number,
): { ok: boolean; message: string } {
  const state = progression.adventures;
  const def = GRAND_ADVENTURES[adventureId];
  const prog = state.adventures[adventureId];
  if (!def || !prog) return { ok: false, message: 'Unknown Grand Adventure.' };
  if (prog.status === 'completed') {
    return { ok: false, message: `${def.title} has already been completed.` };
  }

  const prep = evaluateAdventurePreparation(progression, adventureId);
  if (!prep.canLaunch) {
    const missing = prep.checks
      .filter((c) => c.check.mandatory && !c.met)
      .map((c) => c.check.label)
      .join(', ');
    return {
      ok: false,
      message: `Requirements not met for ${def.title}: ${missing}.`,
    };
  }

  // If another adventure is currently active, pause it safely without losing its stage
  if (state.activeAdventureId && state.activeAdventureId !== adventureId) {
    state.pausedAdventureId = state.activeAdventureId;
  }

  // Generate/preserve deterministic variation seed on first start or after abandon
  if (prog.status === 'available' || prog.status === 'abandoned') {
    const seed =
      typeof customSeed === 'number' && Number.isFinite(customSeed)
        ? Math.abs(Math.floor(customSeed))
        : Math.max(1, (progression.xp + progression.gold + prog.timesAbandoned * 53 + 17) % 997);
    const variation = pickAdventureVariation(adventureId, seed);
    prog.seed = seed;
    prog.variationId = variation.id;
    prog.currentStageIndex = 0;
    prog.stageObjectiveProgress = 0;
    prog.stageSiteReached = false;
    prog.completedStageIds = [];
    prog.activeBoss = null;
    prog.startedAt = Date.now();
  }

  prog.status = 'preparation';
  state.activeAdventureId = adventureId;
  if (state.pausedAdventureId === adventureId) {
    state.pausedAdventureId = null;
  }

  appendJournal(
    state,
    adventureId,
    'started',
    `Accepted: ${def.title}`,
    `Entered Expedition Preparation (${pickAdventureVariation(adventureId, prog.seed).label}).`,
  );

  return {
    ok: true,
    message: `Accepted ${def.title}! Review Expedition Preparation and launch when ready.`,
  };
}

export function launchGrandAdventureFromPrep(
  progression: ProgressionState,
  adventureId: GrandAdventureId,
): { ok: boolean; message: string } {
  const state = progression.adventures;
  const def = GRAND_ADVENTURES[adventureId];
  const prog = state.adventures[adventureId];
  if (!def || !prog) return { ok: false, message: 'Unknown Grand Adventure.' };
  const prep = evaluateAdventurePreparation(progression, adventureId);
  if (!prep.canLaunch) {
    return { ok: false, message: 'Mandatory expedition requirements are not yet satisfied.' };
  }
  if (prog.status === 'completed') {
    return { ok: false, message: `${def.title} is already completed.` };
  }

  state.activeAdventureId = adventureId;
  prog.status = 'in_progress';
  if (!prog.startedAt) prog.startedAt = Date.now();
  const stage = def.stages[prog.currentStageIndex];

  appendJournal(
    state,
    adventureId,
    'stage',
    `Expedition Departed — ${stage.title}`,
    stage.objectiveText,
  );

  return {
    ok: true,
    message: `${def.title} is underway! ${stage.title}: ${stage.destinationLabel}.`,
  };
}

export function pauseGrandAdventure(
  progression: ProgressionState,
): { ok: boolean; message: string } {
  const state = progression.adventures;
  if (!state.activeAdventureId) {
    return { ok: false, message: 'No active Grand Adventure to pause.' };
  }
  const id = state.activeAdventureId;
  state.pausedAdventureId = id;
  state.activeAdventureId = null;
  return {
    ok: true,
    message: `Paused ${GRAND_ADVENTURES[id].title}. Your stage progress is saved — resume anytime from Voyage Contracts [J].`,
  };
}

export function resumeGrandAdventure(
  progression: ProgressionState,
  adventureId: GrandAdventureId,
): { ok: boolean; message: string } {
  const state = progression.adventures;
  const prog = state.adventures[adventureId];
  const def = GRAND_ADVENTURES[adventureId];
  if (!prog || !def) return { ok: false, message: 'Unknown Grand Adventure.' };
  if (prog.status === 'completed' || prog.status === 'available' || prog.status === 'abandoned') {
    return { ok: false, message: `${def.title} cannot be resumed from status "${prog.status}".` };
  }
  if (state.activeAdventureId && state.activeAdventureId !== adventureId) {
    state.pausedAdventureId = state.activeAdventureId;
  }
  state.activeAdventureId = adventureId;
  if (state.pausedAdventureId === adventureId) {
    state.pausedAdventureId = null;
  }
  if (prog.status === 'failed') {
    prog.status = 'in_progress';
    prog.activeBoss = null;
  }
  return {
    ok: true,
    message: `Resumed ${def.title} at ${def.stages[prog.currentStageIndex].title}.`,
  };
}

export function abandonGrandAdventure(
  progression: ProgressionState,
  adventureId: GrandAdventureId,
): { ok: boolean; message: string } {
  const state = progression.adventures;
  const prog = state.adventures[adventureId];
  const def = GRAND_ADVENTURES[adventureId];
  if (!prog || !def) return { ok: false, message: 'Unknown Grand Adventure.' };
  if (prog.status === 'completed') {
    return { ok: false, message: 'Completed adventures are preserved in your Logbook and cannot be abandoned.' };
  }

  prog.status = 'abandoned';
  prog.activeBoss = null;
  prog.stageObjectiveProgress = 0;
  prog.stageSiteReached = false;
  prog.timesAbandoned += 1;
  if (state.activeAdventureId === adventureId) state.activeAdventureId = null;
  if (state.pausedAdventureId === adventureId) state.pausedAdventureId = null;

  appendJournal(
    state,
    adventureId,
    'abandoned',
    `Abandoned: ${def.title}`,
    'Expedition suspended. Your gold, ships, equipment, and earned clues remain safe; you may re-accept anytime.',
  );

  return {
    ok: true,
    message: `Abandoned ${def.title}. All earned gold, ships, and gear remain intact.`,
  };
}

/* ======================== STAGE COMPLETION & REWARD PROCESSING ======================== */

function initBossEncounterState(boss: AdventureBossDef): ActiveBossEncounterState {
  return {
    bossId: boss.id,
    hp: boss.maxHp,
    maxHp: boss.maxHp,
    playerVitality: 100,
    maxPlayerVitality: 100,
    phase: 1,
    turnNumber: 1,
    vulnerable: false,
    shielded: false,
    lastActionLog: `${boss.name} emerges! ${boss.phases[0].telegraphText}`,
  };
}

function advanceCompletedStage(
  progression: ProgressionState,
  adventureId: GrandAdventureId,
): {
  stageCompletedTitle: string;
  adventureCompleted: boolean;
  rewardGold: number;
  rewardXp: number;
  message: string;
} {
  const state = progression.adventures;
  const def = GRAND_ADVENTURES[adventureId];
  const prog = state.adventures[adventureId];
  const stage = def.stages[prog.currentStageIndex];

  if (!prog.completedStageIds.includes(stage.id)) {
    prog.completedStageIds.push(stage.id);
    progression.gold += stage.stageRewardGold;
    progression.xp += stage.stageRewardXp;
    if (progression.society?.profile) {
      progression.society.profile.totalGoldEarned += stage.stageRewardGold;
    }
  }

  if (stage.clueUnlocked && !prog.cluesFound.includes(stage.clueUnlocked)) {
    prog.cluesFound.push(stage.clueUnlocked);
    appendJournal(state, adventureId, 'clue', `Clue Discovered`, stage.clueUnlocked);
  }
  if (stage.characterMet && !prog.charactersMet.includes(stage.characterMet)) {
    prog.charactersMet.push(stage.characterMet);
    appendJournal(state, adventureId, 'character', `Met ${stage.characterMet}`, stage.title);
  }

  appendJournal(state, adventureId, 'stage', `Completed ${stage.title}`, stage.completionSummary);

  const isLastStage = prog.currentStageIndex >= def.stages.length - 1;
  if (isLastStage) {
    prog.status = 'completed';
    prog.completedAt = Date.now();
    prog.activeBoss = null;
    if (state.activeAdventureId === adventureId) {
      state.activeAdventureId = null;
    }
    const finalClaim = grantAdventureCompletionRewardOnce(progression, adventureId);
    return {
      stageCompletedTitle: stage.title,
      adventureCompleted: true,
      rewardGold: stage.stageRewardGold + finalClaim.rewardGold,
      rewardXp: stage.stageRewardXp + finalClaim.rewardXp,
      message: `Grand Adventure Complete: ${def.title}! +${stage.stageRewardGold + finalClaim.rewardGold}g · +${stage.stageRewardXp + finalClaim.rewardXp} XP`,
    };
  }

  prog.currentStageIndex += 1;
  prog.stageObjectiveProgress = 0;
  prog.activeBoss = null;

  const nextStage = def.stages[prog.currentStageIndex];
  // Auto-mark site reached ONLY for final reflection decisions that can be resolved anywhere
  prog.stageSiteReached = nextStage.targetRadius >= 50000;
  prog.status = nextStage.actionKind === 'boss_encounter' ? 'final_encounter' : 'in_progress';

  return {
    stageCompletedTitle: stage.title,
    adventureCompleted: false,
    rewardGold: stage.stageRewardGold,
    rewardXp: stage.stageRewardXp,
    message: `${stage.title} complete (+${stage.stageRewardGold}g)! Next: ${nextStage.title}.`,
  };
}

export function grantAdventureCompletionRewardOnce(
  progression: ProgressionState,
  adventureId: GrandAdventureId,
): { granted: boolean; rewardGold: number; rewardXp: number } {
  const state = progression.adventures;
  const def = GRAND_ADVENTURES[adventureId];
  const prog = state.adventures[adventureId];
  if (!def || !prog || prog.status !== 'completed' || prog.completionRewardClaimed) {
    return { granted: false, rewardGold: 0, rewardXp: 0 };
  }

  prog.completionRewardClaimed = true;
  progression.gold += def.rewards.baseGold;
  progression.xp += def.rewards.baseXp;
  if (progression.society?.profile) {
    progression.society.profile.totalGoldEarned += def.rewards.baseGold;
  }

  // Integrate cleanly into existing Logbook collectibles (compatible with Inventory/Logbook!)
  if (!progression.logbook.collectiblesFound.includes(def.rewards.rareCollectibleName)) {
    progression.logbook.collectiblesFound.push(def.rewards.rareCollectibleName);
  }
  if (!state.acquiredAdventureRewards.includes(def.rewards.rareCollectibleName)) {
    state.acquiredAdventureRewards.push(def.rewards.rareCollectibleName);
  }
  if (!state.acquiredAdventureRewards.includes(def.rewards.legendaryTitle)) {
    state.acquiredAdventureRewards.push(def.rewards.legendaryTitle);
  }

  appendJournal(
    state,
    adventureId,
    'reward',
    `Legendary Rewards Earned — ${def.title}`,
    `+${def.rewards.baseGold}g · +${def.rewards.baseXp} XP · Collectible: ${def.rewards.rareCollectibleName} · Title: ${def.rewards.legendaryTitle}.`,
  );
  appendJournal(
    state,
    adventureId,
    'completed',
    `Chronicle Unlocked: ${def.rewards.storyLoreTitle}`,
    def.rewards.storyLoreExcerpt,
  );

  return { granted: true, rewardGold: def.rewards.baseGold, rewardXp: def.rewards.baseXp };
}

/* ======================== REAL GAMEPLAY OBJECTIVE HOOKS ======================== */

/** Called when player talks to an NPC in 3D world */
export function onAdventureNpcTalked(
  progression: ProgressionState,
  npcId: NpcId,
): { updated: boolean; openEncounterModal: boolean; message?: string } {
  const ctx = getActiveAdventureStage(progression);
  if (!ctx) return { updated: false, openEncounterModal: false };

  if (ctx.stage.targetNpcId !== npcId) {
    return { updated: false, openEncounterModal: false };
  }

  ctx.progress.stageSiteReached = true;

  if (ctx.stage.actionKind === 'talk_npc') {
    const res = advanceCompletedStage(progression, ctx.adventureId);
    return { updated: true, openEncounterModal: false, message: res.message };
  }

  if (ctx.stage.actionKind === 'puzzle' || ctx.stage.actionKind === 'decision') {
    return {
      updated: true,
      openEncounterModal: true,
      message: `${ctx.stage.title}: ${ctx.stage.subtitle} ready!`,
    };
  }

  return { updated: false, openEncounterModal: false };
}

/** Called periodically from PirateGameEngine as player sails, walks, or dives in 3D world */
export function onAdventureLocationUpdated(
  progression: ProgressionState,
  playerX: number,
  playerZ: number,
  playerY: number,
  inWater: boolean,
): {
  updated: boolean;
  siteJustReached: boolean;
  stageCompleted: boolean;
  message?: string;
} {
  const ctx = getActiveAdventureStage(progression);
  if (!ctx) return { updated: false, siteJustReached: false, stageCompleted: false };

  const wp = getActiveAdventureWaypoint(progression);
  if (!wp) return { updated: false, siteJustReached: false, stageCompleted: false };

  const dist = Math.hypot(playerX - wp.x, playerZ - wp.z);
  if (dist > wp.radius) {
    return { updated: false, siteJustReached: false, stageCompleted: false };
  }

  // Enforce real underwater depth check for diving stages!
  if (ctx.stage.actionKind === 'underwater_dive') {
    const reqDepth = ctx.stage.requiresUnderwaterDepth ?? -5;
    if (!inWater || playerY > reqDepth) {
      return { updated: false, siteJustReached: false, stageCompleted: false };
    }
    ctx.progress.stageSiteReached = true;
    const res = advanceCompletedStage(progression, ctx.adventureId);
    return { updated: true, siteJustReached: true, stageCompleted: true, message: res.message };
  }

  if (ctx.stage.actionKind === 'reach_location') {
    ctx.progress.stageSiteReached = true;
    const res = advanceCompletedStage(progression, ctx.adventureId);
    return { updated: true, siteJustReached: true, stageCompleted: true, message: res.message };
  }

  // For puzzle / decision / boss stages, physically reaching the site unlocks the encounter interaction!
  if (
    (ctx.stage.actionKind === 'puzzle' ||
      ctx.stage.actionKind === 'decision' ||
      ctx.stage.actionKind === 'boss_encounter') &&
    !ctx.progress.stageSiteReached
  ) {
    ctx.progress.stageSiteReached = true;
    if (ctx.stage.actionKind === 'boss_encounter' && ctx.stage.boss && !ctx.progress.activeBoss) {
      ctx.progress.activeBoss = initBossEncounterState(ctx.stage.boss);
    }
    return {
      updated: true,
      siteJustReached: true,
      stageCompleted: false,
      message: `Arrived at ${ctx.stage.destinationLabel}! Open Adventure Encounter [J] or press [E] to engage.`,
    };
  }

  return { updated: false, siteJustReached: false, stageCompleted: false };
}

/** Called when player sinks/boards hostile ships or defeats enemies in 3D gameplay */
export function onAdventureCombatProgress(
  progression: ProgressionState,
  targetKind: 'warship' | 'ghost_ship' | 'sea_creature' | 'skeleton',
  amount = 1,
): { updated: boolean; stageCompleted: boolean; message?: string } {
  const ctx = getActiveAdventureStage(progression);
  if (!ctx || ctx.stage.actionKind !== 'naval_combat') {
    return { updated: false, stageCompleted: false };
  }
  const matches =
    ctx.stage.combatTargetKind === targetKind ||
    (ctx.stage.combatTargetKind === 'warship' && targetKind === 'ghost_ship');
  if (!matches) return { updated: false, stageCompleted: false };

  const target = ctx.stage.requiredCount ?? 1;
  ctx.progress.stageObjectiveProgress = Math.min(
    target,
    ctx.progress.stageObjectiveProgress + Math.max(1, Math.floor(amount)),
  );
  if (ctx.progress.stageObjectiveProgress >= target) {
    const res = advanceCompletedStage(progression, ctx.adventureId);
    return { updated: true, stageCompleted: true, message: res.message };
  }
  return {
    updated: true,
    stageCompleted: false,
    message: `${ctx.stage.title}: ${ctx.progress.stageObjectiveProgress}/${target} hostile ships defeated.`,
  };
}

/** Called when player recovers underwater relics, shipwrecks, or buried treasures in 3D gameplay */
export function onAdventureSalvageOrRelic(
  progression: ProgressionState,
  kind: 'shipwreck' | 'treasure' | 'underwater_relic' | 'island_site',
): { updated: boolean; stageCompleted: boolean; optionalBonusMessage?: string; message?: string } {
  const ctx = getActiveAdventureStage(progression);
  if (!ctx) return { updated: false, stageCompleted: false };

  // Controlled variation optional discovery bonus (once per adventure!)
  let optionalBonusMessage: string | undefined;
  if (!ctx.progress.optionalDiscoveryClaimed) {
    ctx.progress.optionalDiscoveryClaimed = true;
    const bonus = ctx.variation.optionalDiscoveryBonusGold;
    progression.gold += bonus;
    if (progression.society?.profile) {
      progression.society.profile.totalGoldEarned += bonus;
    }
    appendJournal(
      progression.adventures,
      ctx.adventureId,
      'clue',
      `Optional Discovery: ${ctx.variation.optionalDiscoveryTitle}`,
      `Recovered during ${ctx.def.title} (+${bonus}g).`,
    );
    optionalBonusMessage = `Optional Discovery: ${ctx.variation.optionalDiscoveryTitle} (+${bonus}g)!`;
  }

  if (ctx.stage.actionKind !== 'salvage_or_relic') {
    return { updated: Boolean(optionalBonusMessage), stageCompleted: false, optionalBonusMessage };
  }

  const target = ctx.stage.requiredCount ?? 1;
  ctx.progress.stageObjectiveProgress = Math.min(target, ctx.progress.stageObjectiveProgress + 1);
  if (ctx.progress.stageObjectiveProgress >= target) {
    const res = advanceCompletedStage(progression, ctx.adventureId);
    return {
      updated: true,
      stageCompleted: true,
      optionalBonusMessage,
      message: res.message,
    };
  }
  return {
    updated: true,
    stageCompleted: false,
    optionalBonusMessage,
    message: `${ctx.stage.title}: ${ctx.progress.stageObjectiveProgress}/${target} fragments recovered (${kind}).`,
  };
}

/* ======================== PUZZLE VALIDATION ======================== */

export function submitAdventurePuzzleAttempt(
  progression: ProgressionState,
  answer: string[],
): { solved: boolean; message: string; stageCompleted: boolean } {
  const ctx = getActiveAdventureStage(progression);
  if (!ctx || ctx.stage.actionKind !== 'puzzle' || !ctx.stage.puzzle) {
    return { solved: false, message: 'No active adventure puzzle right now.', stageCompleted: false };
  }
  if (!ctx.progress.stageSiteReached) {
    return {
      solved: false,
      message: `Travel to ${ctx.stage.destinationLabel} first to inspect this puzzle in person.`,
      stageCompleted: false,
    };
  }

  const puz = ctx.stage.puzzle;
  const exactMatch =
    answer.length === puz.solution.length &&
    answer.every((val, idx) => val === puz.solution[idx]);

  if (!exactMatch) {
    return { solved: false, message: puz.wrongHint, stageCompleted: false };
  }

  const res = advanceCompletedStage(progression, ctx.adventureId);
  return {
    solved: true,
    message: `${puz.successNote} ${res.message}`,
    stageCompleted: true,
  };
}

/* ======================== BRANCHING CHOICES & CONSEQUENCES ======================== */

export function resolveAdventureDecision(
  progression: ProgressionState,
  optionId: string,
): { ok: boolean; message: string; adventureCompleted: boolean } {
  const ctx = getActiveAdventureStage(progression);
  if (!ctx || ctx.stage.actionKind !== 'decision' || !ctx.stage.decision) {
    return { ok: false, message: 'No active story decision right now.', adventureCompleted: false };
  }
  if (!ctx.progress.stageSiteReached && ctx.stage.targetRadius < 50000) {
    return {
      ok: false,
      message: `Travel to ${ctx.stage.destinationLabel} first to confront this decision.`,
      adventureCompleted: false,
    };
  }

  const dec = ctx.stage.decision;
  const opt = dec.options.find((o) => o.id === optionId);
  if (!opt) {
    return { ok: false, message: 'Invalid choice selected.', adventureCompleted: false };
  }

  ctx.progress.decisionsMade[dec.id] = opt.id;
  if (!progression.adventures.storyFlags.includes(opt.storyFlag)) {
    progression.adventures.storyFlags.push(opt.storyFlag);
  }

  // Apply real faction reputation consequences (bounded -100..100)
  for (const [facId, delta] of Object.entries(opt.factionRepChanges)) {
    if (typeof delta !== 'number') continue;
    const key = facId as keyof typeof progression.society.reputation;
    if (typeof progression.society.reputation[key] === 'number') {
      progression.society.reputation[key] = Math.max(
        -100,
        Math.min(100, progression.society.reputation[key] + delta),
      );
    }
  }

  if (opt.bonusGold > 0) {
    progression.gold += opt.bonusGold;
    if (progression.society?.profile) {
      progression.society.profile.totalGoldEarned += opt.bonusGold;
    }
  }
  if (opt.bonusXp > 0) {
    progression.xp += opt.bonusXp;
  }
  if (opt.rewardItemName && !progression.logbook.collectiblesFound.includes(opt.rewardItemName)) {
    progression.logbook.collectiblesFound.push(opt.rewardItemName);
  }
  if (opt.rewardTitle && !progression.adventures.acquiredAdventureRewards.includes(opt.rewardTitle)) {
    progression.adventures.acquiredAdventureRewards.push(opt.rewardTitle);
  }

  appendJournal(
    progression.adventures,
    ctx.adventureId,
    'decision',
    `Decision: ${opt.label}`,
    `${opt.journalOutcome} (${opt.consequenceSummary})`,
  );

  const res = advanceCompletedStage(progression, ctx.adventureId);
  return {
    ok: true,
    message: `${opt.label} chosen! ${res.message}`,
    adventureCompleted: res.adventureCompleted,
  };
}

/* ======================== TACTICAL 3-PHASE BOSS ENCOUNTER ENGINE ======================== */

export type BossTacticalAction =
  | 'strike'
  | 'cannon_volley'
  | 'evade'
  | 'disrupt_seal'
  | 'exploit_vulnerability'
  | 'use_provision';

export function startOrGetAdventureBossEncounter(
  progression: ProgressionState,
): { ok: boolean; bossState?: ActiveBossEncounterState; bossDef?: AdventureBossDef; message?: string } {
  const ctx = getActiveAdventureStage(progression);
  if (!ctx || ctx.stage.actionKind !== 'boss_encounter' || !ctx.stage.boss) {
    return { ok: false, message: 'No active boss encounter on this stage.' };
  }
  if (!ctx.progress.stageSiteReached) {
    return { ok: false, message: `Sail to ${ctx.stage.destinationLabel} first to engage ${ctx.stage.boss.name}.` };
  }
  if (!ctx.progress.activeBoss) {
    ctx.progress.activeBoss = initBossEncounterState(ctx.stage.boss);
  }
  return { ok: true, bossState: ctx.progress.activeBoss, bossDef: ctx.stage.boss };
}

export function executeAdventureBossTurn(
  progression: ProgressionState,
  action: BossTacticalAction,
): {
  ok: boolean;
  victory: boolean;
  defeated: boolean;
  log: string;
  bossState: ActiveBossEncounterState | null;
} {
  const ctx = getActiveAdventureStage(progression);
  if (!ctx || ctx.stage.actionKind !== 'boss_encounter' || !ctx.stage.boss) {
    return { ok: false, victory: false, defeated: false, log: 'No active boss battle.', bossState: null };
  }
  if (!ctx.progress.stageSiteReached) {
    return {
      ok: false,
      victory: false,
      defeated: false,
      log: `Reach ${ctx.stage.destinationLabel} before engaging the boss.`,
      bossState: null,
    };
  }

  const bossDef = ctx.stage.boss;
  if (!ctx.progress.activeBoss) {
    ctx.progress.activeBoss = initBossEncounterState(bossDef);
  }
  const b = ctx.progress.activeBoss;
  const phaseSpec = bossDef.phases[b.phase - 1];

  // Equipment & level scaling from existing progression!
  const powerBonus = Math.min(28, (progression.level - 1) * 5 + (progression.upgrades.shipClass === 'sloop' ? 0 : 12));
  let damageToBoss = 0;
  let damageToPlayer = phaseSpec.attackDamage;
  let turnNote = '';

  if (action === 'use_provision') {
    if (progression.provisions <= 0) {
      return {
        ok: false,
        victory: false,
        defeated: false,
        log: 'Out of Grog Provisions! Use tactical evasion or counter-attacks.',
        bossState: b,
      };
    }
    progression.provisions -= 1;
    b.playerVitality = Math.min(b.maxPlayerVitality, b.playerVitality + 42);
    damageToPlayer = Math.round(phaseSpec.attackDamage * 0.5);
    turnNote = `Drank Grog Provision (+42 Vitality) while bracing against ${phaseSpec.attackName}!`;
  } else if (action === phaseSpec.counterAction) {
    // Player read the phase telegraph correctly!
    if (action === 'evade') {
      damageToPlayer = 0;
      b.vulnerable = true;
      damageToBoss = 44 + powerBonus;
      turnNote = `Cleanly evaded ${phaseSpec.attackName} and struck back for ${damageToBoss} damage! Boss is now VULNERABLE.`;
    } else if (action === 'disrupt_seal') {
      b.shielded = false;
      b.vulnerable = true;
      damageToPlayer = Math.round(phaseSpec.attackDamage * 0.35);
      damageToBoss = 62 + powerBonus;
      turnNote = `Disrupted the protective seals — shield shattered for ${damageToBoss} damage!`;
    } else if (action === 'cannon_volley') {
      if (progression.cannonballs > 0) progression.cannonballs -= 1;
      b.shielded = false;
      b.vulnerable = true;
      damageToPlayer = Math.round(phaseSpec.attackDamage * 0.4);
      damageToBoss = 68 + powerBonus;
      turnNote = `Precision broadside tore through the Fog Veil for ${damageToBoss} damage!`;
    } else if (action === 'exploit_vulnerability') {
      damageToPlayer = Math.round(phaseSpec.attackDamage * 0.35);
      damageToBoss = 92 + powerBonus * 1.4;
      turnNote = `Exploited the exposed core vulnerability for a devastating ${Math.round(damageToBoss)} critical hit!`;
    }
  } else if (action === 'strike' || action === 'cannon_volley' || action === 'exploit_vulnerability') {
    const baseHit = action === 'cannon_volley' ? 42 : action === 'exploit_vulnerability' ? 50 : 34;
    const mult = b.shielded ? 0.35 : b.vulnerable ? 1.55 : 1.0;
    damageToBoss = Math.round((baseHit + powerBonus) * mult);
    b.vulnerable = false;
    turnNote = b.shielded
      ? `The barrier absorbed most of the blow (${damageToBoss} dmg). Follow the telegraph hint to break its shield!`
      : `Landed a direct assault for ${damageToBoss} damage!`;
  } else {
    // Wrong defensive action
    damageToPlayer = Math.round(phaseSpec.attackDamage * 0.65);
    damageToBoss = 18;
    turnNote = `Braced defensively (${damageToBoss} glancing dmg), taking reduced damage from ${phaseSpec.attackName}.`;
  }

  b.hp = Math.max(0, b.hp - Math.round(damageToBoss));
  b.turnNumber += 1;

  // Check boss victory BEFORE boss retaliation
  if (b.hp <= 0) {
    ctx.progress.bossDefeated = true;
    ctx.progress.activeBoss = null;
    appendJournal(
      progression.adventures,
      ctx.adventureId,
      'boss',
      `Defeated ${bossDef.name}`,
      bossDef.defeatLore,
    );
    const res = advanceCompletedStage(progression, ctx.adventureId);
    return {
      ok: true,
      victory: true,
      defeated: false,
      log: `${turnNote} ${bossDef.defeatLore} ${res.message}`,
      bossState: null,
    };
  }

  // Boss phase transition check
  const hpPct = (b.hp / b.maxHp) * 100;
  let nextPhase: 1 | 2 | 3 = b.phase;
  if (hpPct <= bossDef.phases[2].hpThresholdPct) {
    nextPhase = 3;
  } else if (hpPct <= bossDef.phases[1].hpThresholdPct) {
    nextPhase = 2;
  }
  if (nextPhase !== b.phase) {
    b.phase = nextPhase;
    b.shielded = nextPhase === 2;
    b.vulnerable = nextPhase === 3;
    turnNote += ` — ${bossDef.phases[nextPhase - 1].name} begins!`;
  }

  // Boss attack applies to player vitality
  b.playerVitality = Math.max(0, b.playerVitality - damageToPlayer);
  if (b.playerVitality <= 0) {
    // Ordinary failure must NOT destroy player gold/ships/progress — allows clean retry!
    ctx.progress.status = 'failed';
    ctx.progress.activeBoss = null;
    return {
      ok: true,
      victory: false,
      defeated: true,
      log: `Forced to fall back from ${bossDef.name}! Your ship and gold are safe — repair/restock and retry ${ctx.stage.title} anytime.`,
      bossState: null,
    };
  }

  b.lastActionLog = `${turnNote} (Took ${damageToPlayer} dmg · Next telegraph: ${bossDef.phases[b.phase - 1].telegraphText})`;
  return {
    ok: true,
    victory: false,
    defeated: false,
    log: b.lastActionLog,
    bossState: b,
  };
}

/* ======================== HUD SUMMARY BUILDER ======================== */

export function buildAdventureHudSummary(
  progression: ProgressionState,
  playerX = 0,
  playerZ = 0,
): AdventureHudSummary {
  const state = progression.adventures;
  const completedCount = GRAND_ADVENTURE_ORDER.filter(
    (id) => state?.adventures?.[id]?.status === 'completed',
  ).length;

  const activeId = state?.activeAdventureId ?? null;
  if (!activeId) {
    return {
      activeAdventureId: null,
      activeTitle: null,
      activeStatus: null,
      currentStageNumber: 0,
      totalStages: 0,
      currentStageTitle: null,
      currentObjectiveText: null,
      destinationLabel: null,
      stageActionKind: null,
      stageSiteReached: false,
      stageProgress: 0,
      stageTarget: 1,
      distanceToTarget: null,
      canInteractStageEncounter: false,
      completedCount,
      totalCount: GRAND_ADVENTURE_ORDER.length,
    };
  }

  const def = GRAND_ADVENTURES[activeId];
  const prog = state.adventures[activeId];
  const stage = def.stages[prog.currentStageIndex];
  const wp = getActiveAdventureWaypoint(progression);
  const dist = wp ? Math.round(Math.hypot(playerX - wp.x, playerZ - wp.z)) : null;

  const canInteractStageEncounter =
    (prog.status === 'in_progress' || prog.status === 'final_encounter') &&
    (prog.stageSiteReached || (stage?.targetRadius ?? 0) >= 50000) &&
    (stage?.actionKind === 'puzzle' ||
      stage?.actionKind === 'decision' ||
      stage?.actionKind === 'boss_encounter');

  return {
    activeAdventureId: activeId,
    activeTitle: def.title,
    activeStatus: prog.status,
    currentStageNumber: stage?.stageNumber ?? 1,
    totalStages: def.stages.length,
    currentStageTitle: stage?.title ?? null,
    currentObjectiveText:
      prog.status === 'preparation'
        ? 'Complete Expedition Preparation in Voyage Board [J] and launch.'
        : stage?.objectiveText ?? null,
    destinationLabel: stage?.destinationLabel ?? null,
    stageActionKind: stage?.actionKind ?? null,
    stageSiteReached: prog.stageSiteReached,
    stageProgress: prog.stageObjectiveProgress,
    stageTarget: stage?.requiredCount ?? 1,
    distanceToTarget: dist,
    canInteractStageEncounter,
    completedCount,
    totalCount: GRAND_ADVENTURE_ORDER.length,
  };
}
