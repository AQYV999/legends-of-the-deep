import type { ProgressionState, TreasureItem } from './types';
import type {
  GeneratedVoyageContract,
  GenerationFailureLogEntry,
  InfiniteVoyageHudSummary,
  InfiniteVoyageProgressEvent,
  InfiniteVoyageState,
  VoyageArchetypeId,
  VoyageDifficulty,
  VoyageHistoryEntry,
  VoyageObjectiveStep,
} from './infiniteVoyageTypes';
import { createSeededRng, formatVoyageSeed, pickSeeded } from './infiniteVoyageSeeds';
import {
  buildHandcraftedFallbackContract,
  buildObjectiveChainAndClues,
  computeValidatedRewards,
  MISSION_ARCHETYPES,
  pickEnvironmentalCondition,
  selectDifficultyForPlayer,
  selectEncounterConfig,
  selectValidDestination,
  validateGeneratedContract,
  VOYAGE_ARCHETYPE_ORDER,
  VOYAGE_DESTINATION_MAP,
  VOYAGE_ISSUER_MAP,
} from './infiniteVoyageTemplates';

export const VOYAGE_BOARD_SIZE = 6;
export const MAX_VOYAGE_HISTORY = 40;
export const MAX_FAILURE_LOGS = 25;

interface WorldTriggerContext {
  archetypeId: VoyageArchetypeId;
  destinationId: string;
  triggerSummary: string;
}

/**
 * Inspects live V24 World Simulation state (shortages, disrupted lanes, weather)
 * to create reactive procedural dispatches tied to real world conditions.
 */
export function detectWorldSimulationTrigger(
  progression?: ProgressionState,
): WorldTriggerContext | null {
  const ws = progression?.worldSim;
  if (!ws) return null;

  // 1. Check disrupted trade routes -> naval bounty / emergency dispatch
  const disruptedRoute = ws.routes?.find((r) => r.status === 'disrupted');
  if (disruptedRoute) {
    const destId = VOYAGE_DESTINATION_MAP[disruptedRoute.toPortId]
      ? disruptedRoute.toPortId
      : 'sea_lane_central_passage';
    return {
      archetypeId: 'naval_bounty',
      destinationId: destId,
      triggerSummary: `World Sim Alert: ${disruptedRoute.label} is disrupted by raiders — restore safe passage.`,
    };
  }

  // 2. Check port shortages or storm damage -> emergency supply / merchant escort
  for (const settlement of Object.values(ws.settlements ?? {})) {
    if (
      settlement &&
      (settlement.condition === 'shortage' || settlement.condition === 'damaged') &&
      VOYAGE_DESTINATION_MAP[settlement.portId]
    ) {
      const needText = settlement.shortageGoodId
        ? `${settlement.shortageGoodId.replace(/_/g, ' ')} shortage`
        : 'storm damage repair';
      return {
        archetypeId: 'emergency_voyage',
        destinationId: settlement.portId,
        triggerSummary: `World Sim Shortage: ${settlement.portName} urgently requires relief (${needText}).`,
      };
    }
  }

  // 3. Check contested routes with high pirate threat -> naval bounty
  const threatenedRoute = ws.routes?.find((r) => r.pirateThreat >= 55);
  if (threatenedRoute) {
    return {
      archetypeId: 'naval_bounty',
      destinationId: 'sea_lane_central_passage',
      triggerSummary: `World Sim Patrol Alert: Pirate activity surged to ${Math.round(
        threatenedRoute.pirateThreat,
      )}% along ${threatenedRoute.label}.`,
    };
  }

  return null;
}

/**
 * Deterministic generator: given the exact same seed, archetype, and player context,
 * reproduces the exact same validated contract (destination, objectives, clues, encounter, rewards).
 */
export function generateVoyageFromSeed(
  seed: string,
  progression: ProgressionState | undefined,
  options?: {
    archetypeId?: VoyageArchetypeId;
    forceLongExpedition?: boolean;
    preferredDestinationId?: string | null;
    worldStateTrigger?: string | null;
    recentDestinationIds?: readonly string[];
    overrideDifficulty?: VoyageDifficulty;
    worldDay?: number;
  },
): { contract: GeneratedVoyageContract; failureLog: GenerationFailureLogEntry | null } {
  const rng = createSeededRng(seed);
  const worldDay = options?.worldDay ?? progression?.livingWorld?.worldDay ?? 1;
  const archetypeId = options?.archetypeId ?? pickSeeded(rng, VOYAGE_ARCHETYPE_ORDER);
  const template = MISSION_ARCHETYPES[archetypeId];
  const isLongExpedition = Boolean(options?.forceLongExpedition);

  const safeProgression: ProgressionState = progression ?? ({
    level: 1,
    frontier: { unlockedRegions: ['core_archipelago'], ownedDivingGear: [] },
    infiniteVoyages: { completedCount: 0, claimedUniqueTreasureIds: [] },
  } as unknown as ProgressionState);

  const difficulty =
    options?.overrideDifficulty ??
    selectDifficultyForPlayer(rng, safeProgression.level || 1, isLongExpedition);

  const destination = selectValidDestination(
    rng,
    archetypeId,
    safeProgression,
    options?.recentDestinationIds ?? safeProgression.infiniteVoyages?.recentDestinationIds ?? [],
    options?.preferredDestinationId ?? null,
  );

  const issuerId = pickSeeded(rng, template.issuerIds);
  const issuer = VOYAGE_ISSUER_MAP[issuerId] ?? VOYAGE_ISSUER_MAP.harbor_master;
  const envCondition = pickEnvironmentalCondition(
    rng,
    safeProgression.worldSim?.lastWeather,
  );

  const encounter = selectEncounterConfig(rng, archetypeId, difficulty, destination, envCondition);

  const { objectives, clues } = buildObjectiveChainAndClues(
    rng,
    archetypeId,
    destination,
    issuer,
    isLongExpedition,
    encounter,
    options?.worldStateTrigger ?? null,
  );

  const rewards = computeValidatedRewards(
    rng,
    archetypeId,
    difficulty,
    isLongExpedition,
    safeProgression,
  );

  const landmark = destination.landmarks[0] ?? destination.name;
  const titlePrefix = pickSeeded(rng, template.titlePrefixes);
  const titleNoun = pickSeeded(rng, template.titleNouns);
  const title = isLongExpedition
    ? `Grand Expedition: ${titlePrefix} ${titleNoun}`
    : `${titlePrefix} ${titleNoun}`;

  const rawSummary = pickSeeded(rng, template.summaryTemplates);
  const summary = rawSummary
    .replaceAll('{destination}', destination.name)
    .replaceAll('{landmark}', landmark);

  const candidate: GeneratedVoyageContract = {
    id: `iv_${seed.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
    seed,
    archetypeId,
    categoryGroup: isLongExpedition ? 'legendary' : template.categoryGroup,
    title,
    summary,
    isLongExpedition,
    originPortId: issuer.portId,
    originPortName: issuer.portName,
    issuerNpcId: issuer.id,
    issuerName: issuer.name,
    destinationId: destination.id,
    destinationName: destination.name,
    regionId: destination.regionId,
    difficulty,
    estimatedMinutes: template.baseMinutes + (isLongExpedition ? 6 : 0),
    environmentalCondition: envCondition,
    worldStateTrigger: options?.worldStateTrigger ?? null,
    requiredLevel: destination.minLevel,
    requiresDivingGear: destination.requiresDiving,
    preparationAdvice: template.preparationAdvice,
    objectives,
    clues,
    encounter,
    rewardGold: rewards.rewardGold,
    rewardXp: rewards.rewardXp,
    rewardPlanks: rewards.rewardPlanks,
    rewardTreasure: rewards.rewardTreasure,
    factionId: destination.factionId,
    factionRepDelta: template.factionRepDelta + (isLongExpedition ? 4 : 0),
    expiresDay: worldDay + (isLongExpedition ? 7 : 4),
    status: 'available',
    hintsUsed: 0,
    rewardClaimed: false,
  };

  const validation = validateGeneratedContract(candidate, progression);
  if (!validation.valid) {
    const fallback = buildHandcraftedFallbackContract(seed, worldDay);
    return {
      contract: fallback,
      failureLog: {
        seed,
        archetypeId,
        day: worldDay,
        issues: validation.issues,
        recoveredWithFallback: true,
      },
    };
  }

  return { contract: candidate, failureLog: null };
}

/**
 * Generates a curated board of 6 varied, validated contracts:
 * - Always includes the 3 primary playable archetypes (Treasure Expedition, Naval Bounty, Underwater Salvage)
 * - Includes 1 live World Simulation reactive contract (if active shortage/disruption) or Merchant Escort
 * - Includes 1 Ancient Mystery or Lost Expedition
 * - Includes 1 multi-stage Long Expedition
 */
export function buildVoyageBoardContracts(
  progression: ProgressionState | undefined,
  boardCounterStart: number,
  worldDay: number,
): {
  contracts: GeneratedVoyageContract[];
  nextCounter: number;
  failures: GenerationFailureLogEntry[];
} {
  const contracts: GeneratedVoyageContract[] = [];
  const failures: GenerationFailureLogEntry[] = [];
  const usedDestIds = new Set<string>(
    progression?.infiniteVoyages?.recentDestinationIds?.slice(-2) ?? [],
  );
  let counter = Math.max(1, boardCounterStart);

  const worldTrigger = detectWorldSimulationTrigger(progression);

  const slotPlan: Array<{
    archetypeId: VoyageArchetypeId;
    isLong: boolean;
    preferredDest?: string | null;
    trigger?: string | null;
  }> = [
    { archetypeId: 'treasure_expedition', isLong: false },
    { archetypeId: 'naval_bounty', isLong: false },
    { archetypeId: 'underwater_salvage', isLong: false },
    worldTrigger
      ? {
          archetypeId: worldTrigger.archetypeId,
          isLong: false,
          preferredDest: worldTrigger.destinationId,
          trigger: worldTrigger.triggerSummary,
        }
      : { archetypeId: 'merchant_escort', isLong: false },
    {
      archetypeId: counter % 2 === 0 ? 'ancient_mystery' : 'lost_expedition',
      isLong: false,
    },
    {
      archetypeId:
        (progression?.level ?? 1) >= 3 ? 'monster_contract' : 'treasure_expedition',
      isLong: true,
    },
  ];

  for (const slot of slotPlan) {
    const seed = formatVoyageSeed(slot.archetypeId, worldDay, counter);
    counter += 1;
    const { contract, failureLog } = generateVoyageFromSeed(seed, progression, {
      archetypeId: slot.archetypeId,
      forceLongExpedition: slot.isLong,
      preferredDestinationId: slot.preferredDest,
      worldStateTrigger: slot.trigger,
      recentDestinationIds: Array.from(usedDestIds),
      worldDay,
    });
    if (failureLog) {
      failures.push(failureLog);
    }
    usedDestIds.add(contract.destinationId);
    contracts.push(contract);
  }

  return { contracts, nextCounter: counter, failures };
}

export function createInitialInfiniteVoyageState(): InfiniteVoyageState {
  const initialBoard = buildVoyageBoardContracts(undefined, 1, 1);
  return {
    schemaVersion: 1,
    boardSeedCounter: initialBoard.nextCounter,
    lastRefreshedDay: 1,
    recentDestinationIds: [],
    recentArchetypeIds: [],
    availableContracts: initialBoard.contracts,
    activeVoyage: null,
    history: [],
    claimedContractIds: [],
    claimedUniqueTreasureIds: [],
    completedCount: 0,
    generationFailures: initialBoard.failures,
  };
}

function sanitizeObjectiveStep(raw: Partial<VoyageObjectiveStep>): VoyageObjectiveStep | null {
  if (!raw || typeof raw.id !== 'string' || !raw.id || typeof raw.title !== 'string') return null;
  return {
    id: raw.id,
    title: raw.title,
    description: typeof raw.description === 'string' ? raw.description : raw.title,
    kind: raw.kind ?? 'investigate_site',
    destinationId: typeof raw.destinationId === 'string' ? raw.destinationId : 'skull_island',
    destinationName: typeof raw.destinationName === 'string' ? raw.destinationName : 'Skull Island',
    x: typeof raw.x === 'number' && Number.isFinite(raw.x) ? raw.x : 175,
    z: typeof raw.z === 'number' && Number.isFinite(raw.z) ? raw.z : 135,
    requiredDepth:
      typeof raw.requiredDepth === 'number' && Number.isFinite(raw.requiredDepth)
        ? raw.requiredDepth
        : undefined,
    targetNpcId: typeof raw.targetNpcId === 'string' ? raw.targetNpcId : undefined,
    targetCount:
      typeof raw.targetCount === 'number' && Number.isFinite(raw.targetCount)
        ? Math.max(1, Math.floor(raw.targetCount))
        : 1,
    progress:
      typeof raw.progress === 'number' && Number.isFinite(raw.progress)
        ? Math.max(0, Math.floor(raw.progress))
        : 0,
    dependsOn: Array.isArray(raw.dependsOn)
      ? raw.dependsOn.filter((d): d is string => typeof d === 'string')
      : [],
    optional: Boolean(raw.optional),
    completed: Boolean(raw.completed),
    rewardContributionGold:
      typeof raw.rewardContributionGold === 'number' && Number.isFinite(raw.rewardContributionGold)
        ? Math.max(0, Math.floor(raw.rewardContributionGold))
        : 35,
    hintText: typeof raw.hintText === 'string' ? raw.hintText : 'Check your compass heading.',
  };
}

function sanitizeContract(raw: unknown): GeneratedVoyageContract | null {
  if (!raw || typeof raw !== 'object') return null;
  const c = raw as Partial<GeneratedVoyageContract>;
  if (typeof c.id !== 'string' || typeof c.seed !== 'string' || typeof c.title !== 'string') {
    return null;
  }
  const objectives = Array.isArray(c.objectives)
    ? c.objectives
        .map((o) => sanitizeObjectiveStep(o))
        .filter((o): o is VoyageObjectiveStep => o !== null)
    : [];
  if (objectives.length === 0) return null;

  return {
    id: c.id,
    seed: c.seed,
    archetypeId: c.archetypeId && MISSION_ARCHETYPES[c.archetypeId] ? c.archetypeId : 'treasure_expedition',
    categoryGroup: c.categoryGroup ?? 'treasure',
    title: c.title,
    summary: typeof c.summary === 'string' ? c.summary : '',
    isLongExpedition: Boolean(c.isLongExpedition),
    originPortId: typeof c.originPortId === 'string' ? c.originPortId : 'tortuga',
    originPortName: typeof c.originPortName === 'string' ? c.originPortName : 'Tortuga Harbor',
    issuerNpcId: typeof c.issuerNpcId === 'string' ? c.issuerNpcId : 'harbor_master',
    issuerName: typeof c.issuerName === 'string' ? c.issuerName : 'Captain Vance',
    destinationId: typeof c.destinationId === 'string' ? c.destinationId : 'skull_island',
    destinationName: typeof c.destinationName === 'string' ? c.destinationName : 'Skull Island',
    regionId: c.regionId ?? 'core_archipelago',
    difficulty: c.difficulty ?? 'Beginner',
    estimatedMinutes:
      typeof c.estimatedMinutes === 'number' && Number.isFinite(c.estimatedMinutes)
        ? Math.max(2, Math.floor(c.estimatedMinutes))
        : 6,
    environmentalCondition: c.environmentalCondition ?? 'Clear Trade Winds',
    worldStateTrigger: typeof c.worldStateTrigger === 'string' ? c.worldStateTrigger : null,
    requiredLevel:
      typeof c.requiredLevel === 'number' && Number.isFinite(c.requiredLevel)
        ? Math.max(1, Math.floor(c.requiredLevel))
        : 1,
    requiresDivingGear: Boolean(c.requiresDivingGear),
    preparationAdvice:
      typeof c.preparationAdvice === 'string'
        ? c.preparationAdvice
        : 'Keep planks and provisions ready.',
    objectives,
    clues: Array.isArray(c.clues) ? c.clues : [],
    encounter: c.encounter ?? {
      kind: 'skeleton_guards',
      label: 'Shore Patrol',
      enemyCount: 2,
      bossIncluded: false,
      threatRating: 1,
    },
    rewardGold:
      typeof c.rewardGold === 'number' && Number.isFinite(c.rewardGold)
        ? Math.max(50, Math.min(1200, Math.floor(c.rewardGold)))
        : 150,
    rewardXp:
      typeof c.rewardXp === 'number' && Number.isFinite(c.rewardXp)
        ? Math.max(40, Math.min(900, Math.floor(c.rewardXp)))
        : 100,
    rewardPlanks:
      typeof c.rewardPlanks === 'number' && Number.isFinite(c.rewardPlanks)
        ? Math.max(0, Math.min(12, Math.floor(c.rewardPlanks)))
        : 2,
    rewardTreasure: c.rewardTreasure ?? null,
    factionId: c.factionId ?? 'free_sailors',
    factionRepDelta:
      typeof c.factionRepDelta === 'number' && Number.isFinite(c.factionRepDelta)
        ? Math.max(0, Math.min(20, Math.floor(c.factionRepDelta)))
        : 6,
    expiresDay:
      typeof c.expiresDay === 'number' && Number.isFinite(c.expiresDay)
        ? Math.max(1, Math.floor(c.expiresDay))
        : 5,
    status: c.status ?? 'available',
    acceptedDay:
      typeof c.acceptedDay === 'number' && Number.isFinite(c.acceptedDay)
        ? Math.max(1, Math.floor(c.acceptedDay))
        : undefined,
    hintsUsed:
      typeof c.hintsUsed === 'number' && Number.isFinite(c.hintsUsed)
        ? Math.max(0, Math.floor(c.hintsUsed))
        : 0,
    rewardClaimed: Boolean(c.rewardClaimed),
    usedFallback: Boolean(c.usedFallback),
  };
}

/**
 * Backward-compatible sanitizer for V1–V24 saves.
 * Crucially preserves an active voyage's exact original seed, objectives, clues,
 * and progress across reloads—never silently regenerating an active contract.
 */
export function sanitizeInfiniteVoyageState(raw: unknown): InfiniteVoyageState {
  const base = createInitialInfiniteVoyageState();
  if (!raw || typeof raw !== 'object') {
    return base;
  }
  const r = raw as Partial<InfiniteVoyageState>;
  const availableContracts = Array.isArray(r.availableContracts)
    ? r.availableContracts
        .map((c) => sanitizeContract(c))
        .filter((c): c is GeneratedVoyageContract => c !== null)
    : base.availableContracts;

  const activeVoyage = r.activeVoyage ? sanitizeContract(r.activeVoyage) : null;

  return {
    schemaVersion: 1,
    boardSeedCounter:
      typeof r.boardSeedCounter === 'number' && Number.isFinite(r.boardSeedCounter)
        ? Math.max(1, Math.floor(r.boardSeedCounter))
        : base.boardSeedCounter,
    lastRefreshedDay:
      typeof r.lastRefreshedDay === 'number' && Number.isFinite(r.lastRefreshedDay)
        ? Math.max(1, Math.floor(r.lastRefreshedDay))
        : 1,
    recentDestinationIds: Array.isArray(r.recentDestinationIds)
      ? r.recentDestinationIds.filter((s): s is string => typeof s === 'string').slice(-8)
      : [],
    recentArchetypeIds: Array.isArray(r.recentArchetypeIds)
      ? r.recentArchetypeIds.filter(
          (a): a is VoyageArchetypeId => typeof a === 'string' && Boolean(MISSION_ARCHETYPES[a as VoyageArchetypeId]),
        ).slice(-8)
      : [],
    availableContracts:
      availableContracts.length > 0 ? availableContracts : base.availableContracts,
    activeVoyage,
    history: Array.isArray(r.history)
      ? (r.history.slice(0, MAX_VOYAGE_HISTORY) as VoyageHistoryEntry[])
      : [],
    claimedContractIds: Array.isArray(r.claimedContractIds)
      ? Array.from(new Set(r.claimedContractIds.filter((s): s is string => typeof s === 'string')))
      : [],
    claimedUniqueTreasureIds: Array.isArray(r.claimedUniqueTreasureIds)
      ? Array.from(
          new Set(r.claimedUniqueTreasureIds.filter((s): s is string => typeof s === 'string')),
        )
      : [],
    completedCount:
      typeof r.completedCount === 'number' && Number.isFinite(r.completedCount)
        ? Math.max(0, Math.floor(r.completedCount))
        : 0,
    generationFailures: Array.isArray(r.generationFailures)
      ? r.generationFailures.slice(-MAX_FAILURE_LOGS)
      : [],
  };
}

export function getActiveObjectiveStep(
  voyage: GeneratedVoyageContract | null,
): VoyageObjectiveStep | null {
  if (!voyage) return null;
  const completedIds = new Set(voyage.objectives.filter((o) => o.completed).map((o) => o.id));
  for (const step of voyage.objectives) {
    if (step.optional || step.completed) continue;
    const depsSatisfied = step.dependsOn.every((dep) => completedIds.has(dep));
    if (depsSatisfied) return step;
  }
  return null;
}

export function isInfiniteVoyageReadyToClaim(voyage: GeneratedVoyageContract | null): boolean {
  if (!voyage || voyage.rewardClaimed) return false;
  const required = voyage.objectives.filter((o) => !o.optional);
  return required.length > 0 && required.every((o) => o.completed);
}

export function refreshInfiniteVoyageBoard(
  progression: ProgressionState,
): { ok: boolean; message: string; count: number } {
  const state = progression.infiniteVoyages;
  const worldDay = progression.livingWorld?.worldDay ?? 1;
  const result = buildVoyageBoardContracts(progression, state.boardSeedCounter, worldDay);

  state.availableContracts = result.contracts;
  state.boardSeedCounter = result.nextCounter;
  state.lastRefreshedDay = worldDay;
  if (result.failures.length > 0) {
    state.generationFailures = [...state.generationFailures, ...result.failures].slice(
      -MAX_FAILURE_LOGS,
    );
  }
  return {
    ok: true,
    message: `Harbor contract board refreshed (${result.contracts.length} validated voyages available).`,
    count: result.contracts.length,
  };
}

export function acceptInfiniteVoyage(
  progression: ProgressionState,
  contractId: string,
): { ok: boolean; message: string; contract?: GeneratedVoyageContract } {
  const state = progression.infiniteVoyages;
  if (state.activeVoyage && !state.activeVoyage.rewardClaimed) {
    return {
      ok: false,
      message: `Complete or abandon "${state.activeVoyage.title}" before accepting another procedural voyage.`,
    };
  }
  const idx = state.availableContracts.findIndex((c) => c.id === contractId);
  if (idx === -1) {
    return { ok: false, message: 'Voyage contract is no longer on the board.' };
  }
  const contract = state.availableContracts[idx];
  const validation = validateGeneratedContract(contract, progression);
  if (!validation.valid) {
    return {
      ok: false,
      message: `Contract unavailable: ${validation.issues[0]?.message ?? 'Region not yet accessible.'}`,
    };
  }
  const worldDay = progression.livingWorld?.worldDay ?? 1;
  contract.status = 'active';
  contract.acceptedDay = worldDay;
  state.activeVoyage = contract;
  state.availableContracts.splice(idx, 1);
  state.recentDestinationIds = [...state.recentDestinationIds, contract.destinationId].slice(-6);
  state.recentArchetypeIds = [...state.recentArchetypeIds, contract.archetypeId].slice(-6);

  return {
    ok: true,
    message: `Accepted "${contract.title}" (Seed ${contract.seed}). Follow the golden compass beacon!`,
    contract,
  };
}

export function declineInfiniteVoyage(
  progression: ProgressionState,
  contractId: string,
): { ok: boolean; message: string } {
  const state = progression.infiniteVoyages;
  const idx = state.availableContracts.findIndex((c) => c.id === contractId);
  if (idx === -1) {
    return { ok: false, message: 'Contract not found on the board.' };
  }
  const [removed] = state.availableContracts.splice(idx, 1);
  // Replace with one fresh validated contract so the board never goes empty
  const worldDay = progression.livingWorld?.worldDay ?? 1;
  const seed = formatVoyageSeed(removed.archetypeId, worldDay, state.boardSeedCounter);
  state.boardSeedCounter += 1;
  const { contract, failureLog } = generateVoyageFromSeed(seed, progression, {
    recentDestinationIds: state.recentDestinationIds,
    worldDay,
  });
  if (failureLog) {
    state.generationFailures = [...state.generationFailures, failureLog].slice(-MAX_FAILURE_LOGS);
  }
  state.availableContracts.push(contract);
  return {
    ok: true,
    message: `Declined "${removed.title}". A new harbor contract was posted.`,
  };
}

/**
 * Safely abandons the active procedural voyage without corrupting inventory,
 * progression, or active story quests, and logs the abandonment in history.
 */
export function abandonInfiniteVoyage(
  progression: ProgressionState,
): { ok: boolean; message: string } {
  const state = progression.infiniteVoyages;
  const active = state.activeVoyage;
  if (!active) {
    return { ok: false, message: 'No active procedural voyage to abandon.' };
  }
  const worldDay = progression.livingWorld?.worldDay ?? 1;
  state.history.unshift({
    id: active.id,
    seed: active.seed,
    title: active.title,
    archetypeId: active.archetypeId,
    destinationName: active.destinationName,
    regionId: active.regionId,
    difficulty: active.difficulty,
    isLongExpedition: active.isLongExpedition,
    startedDay: active.acceptedDay ?? worldDay,
    finishedDay: worldDay,
    status: 'abandoned',
    encountersFaced: [active.encounter.label],
    cluesFound: active.clues.filter((c) => c.revealed).length,
    optionalCompleted: active.objectives.filter((o) => o.optional && o.completed).length,
    rewardGold: 0,
    rewardXp: 0,
  });
  state.history = state.history.slice(0, MAX_VOYAGE_HISTORY);
  state.activeVoyage = null;
  return {
    ok: true,
    message: `Abandoned "${active.title}". Your crew, hold, and story quests remain untouched.`,
  };
}

export function revealInfiniteVoyageHint(
  progression: ProgressionState,
): { ok: boolean; hint: string } {
  const active = progression.infiniteVoyages.activeVoyage;
  if (!active) {
    return { ok: false, hint: 'No active procedural voyage.' };
  }
  const hiddenClue = active.clues.find((c) => !c.revealed);
  if (hiddenClue) {
    hiddenClue.revealed = true;
    active.hintsUsed += 1;
    return { ok: true, hint: `${hiddenClue.title}: ${hiddenClue.text}` };
  }
  const step = getActiveObjectiveStep(active);
  active.hintsUsed += 1;
  if (!step) {
    return {
      ok: true,
      hint: 'All required objectives are complete! Claim your voyage payout on the Voyage Board.',
    };
  }
  return { ok: true, hint: step.hintText };
}

function isStepUnlocked(voyage: GeneratedVoyageContract, step: VoyageObjectiveStep): boolean {
  const completedIds = new Set(voyage.objectives.filter((o) => o.completed).map((o) => o.id));
  return step.dependsOn.every((dep) => completedIds.has(dep));
}

function withinRange(ax: number, az: number, bx: number, bz: number, radius: number): boolean {
  const dx = ax - bx;
  const dz = az - bz;
  return dx * dx + dz * dz <= radius * radius;
}

/**
 * Feeds real gameplay actions into the active procedural voyage while strictly
 * enforcing objective dependency order.
 */
export function progressInfiniteVoyageByEvent(
  progression: ProgressionState,
  event: InfiniteVoyageProgressEvent,
): { advanced: boolean; completedStepTitle?: string; readyToClaim: boolean } {
  const active = progression.infiniteVoyages?.activeVoyage;
  if (!active || active.rewardClaimed) {
    return { advanced: false, readyToClaim: false };
  }

  let advanced = false;
  let completedStepTitle: string | undefined;
  const amount = Math.max(1, Math.floor(event.amount ?? 1));

  for (const step of active.objectives) {
    if (step.completed) continue;
    if (!isStepUnlocked(active, step)) continue;

    let matched = false;
    switch (step.kind) {
      case 'gather_intel':
      case 'return_harbor':
        if (
          event.kind === 'talk_npc' &&
          (!step.targetNpcId || event.npcId === step.targetNpcId)
        ) {
          matched = true;
        } else if (
          event.kind === 'inspect_checkpoint' &&
          event.x !== undefined &&
          event.z !== undefined &&
          withinRange(event.x, event.z, step.x, step.z, 90)
        ) {
          matched = true;
        }
        break;

      case 'sail_destination':
        if (
          (event.kind === 'reach_location' || event.kind === 'inspect_checkpoint') &&
          ((event.destinationId && event.destinationId === step.destinationId) ||
            (event.x !== undefined &&
              event.z !== undefined &&
              withinRange(event.x, event.z, step.x, step.z, 92)))
        ) {
          matched = true;
        }
        break;

      case 'dig_treasure':
        if (event.kind === 'dig_treasure') {
          if (
            event.x === undefined ||
            event.z === undefined ||
            withinRange(event.x, event.z, step.x, step.z, 130)
          ) {
            matched = true;
          }
        } else if (
          event.kind === 'inspect_checkpoint' &&
          event.x !== undefined &&
          event.z !== undefined &&
          withinRange(event.x, event.z, step.x, step.z, 85)
        ) {
          matched = true;
        }
        break;

      case 'defeat_warship':
        if (event.kind === 'defeat_warship') {
          matched = true;
        }
        break;

      case 'underwater_salvage':
        if (
          (event.kind === 'underwater_dive' || event.kind === 'inspect_checkpoint') &&
          (event.x === undefined ||
            event.z === undefined ||
            withinRange(event.x, event.z, step.x, step.z, 110)) &&
          (event.depthMeters === undefined ||
            event.depthMeters >= Math.max(4, (step.requiredDepth ?? 8) - 3))
        ) {
          matched = true;
        }
        break;

      case 'defeat_monster':
        if (event.kind === 'defeat_monster' || event.kind === 'defeat_warship') {
          matched = true;
        }
        break;

      case 'deliver_cargo':
      case 'escort_route':
        if (
          event.kind === 'trade_delivery' &&
          (!event.portId || event.portId === step.destinationId)
        ) {
          matched = true;
        } else if (
          event.kind === 'inspect_checkpoint' &&
          event.x !== undefined &&
          event.z !== undefined &&
          withinRange(event.x, event.z, step.x, step.z, 95)
        ) {
          matched = true;
        }
        break;

      case 'investigate_site':
      case 'solve_mechanism':
        if (
          event.kind === 'inspect_checkpoint' &&
          (event.x === undefined ||
            event.z === undefined ||
            withinRange(event.x, event.z, step.x, step.z, 95))
        ) {
          matched = true;
        }
        break;
    }

    if (matched) {
      step.progress = Math.min(step.targetCount, step.progress + amount);
      if (step.progress >= step.targetCount) {
        step.completed = true;
        completedStepTitle = step.title;
        // Reveal next hidden clue automatically when a stage completes
        const hiddenClue = active.clues.find((c) => !c.revealed);
        if (hiddenClue) hiddenClue.revealed = true;
      }
      advanced = true;
      // Only advance one required step per event unless an optional step also matched
      if (!step.optional) break;
    }
  }

  return {
    advanced,
    completedStepTitle,
    readyToClaim: isInfiniteVoyageReadyToClaim(active),
  };
}

/**
 * Claims completed Infinite Voyage rewards with strict anti-duplication guard,
 * adds procedural treasure into existing `progression.treasures`, updates faction
 * reputation, and records a permanent VoyageHistoryEntry.
 */
export function claimInfiniteVoyageReward(
  progression: ProgressionState,
): {
  ok: boolean;
  message: string;
  goldGranted: number;
  xpGranted: number;
  treasureGranted?: string;
} {
  const state = progression.infiniteVoyages;
  const active = state.activeVoyage;
  if (!active) {
    return { ok: false, message: 'No active procedural voyage.', goldGranted: 0, xpGranted: 0 };
  }
  if (active.rewardClaimed || state.claimedContractIds.includes(active.id)) {
    return {
      ok: false,
      message: 'This voyage reward has already been claimed.',
      goldGranted: 0,
      xpGranted: 0,
    };
  }
  if (!isInfiniteVoyageReadyToClaim(active)) {
    return {
      ok: false,
      message: 'Complete all required voyage objectives before claiming rewards.',
      goldGranted: 0,
      xpGranted: 0,
    };
  }

  const optionalCompletedSteps = active.objectives.filter((o) => o.optional && o.completed);
  const bonusGold = optionalCompletedSteps.reduce((acc, s) => acc + s.rewardContributionGold, 0);
  const totalGold = active.rewardGold + bonusGold;
  const totalXp = active.rewardXp + optionalCompletedSteps.length * 35;

  progression.gold += totalGold;
  progression.xp += totalXp;
  progression.planks += active.rewardPlanks;

  // Faction reputation integration
  if (progression.society?.reputation && typeof progression.society.reputation[active.factionId] === 'number') {
    progression.society.reputation[active.factionId] = Math.min(
      100,
      progression.society.reputation[active.factionId] + active.factionRepDelta,
    );
  }

  // Procedural treasure integration into existing inventory (`progression.treasures`)
  let treasureGranted: string | undefined;
  if (active.rewardTreasure) {
    const t = active.rewardTreasure;
    const alreadyOwnedUnique =
      t.unique && state.claimedUniqueTreasureIds.includes(t.templateId);
    if (!alreadyOwnedUnique) {
      const item: TreasureItem = {
        uid: `proc_${active.id}_${t.templateId}`,
        tier: t.tier,
        name: t.name,
        value: t.value,
        xpValue: Math.round(t.value * 0.45),
        description: `${t.historicalBackground} (${t.origin} · Seed ${active.seed})`,
      };
      progression.treasures.push(item);
      progression.stats.treasuresFound += 1;
      if (t.rarity === 'rare' || t.rarity === 'epic' || t.rarity === 'legendary') {
        if (!progression.logbook.rareTreasuresLogged.includes(t.name)) {
          progression.logbook.rareTreasuresLogged.push(t.name);
        }
      }
      if (t.unique) {
        state.claimedUniqueTreasureIds.push(t.templateId);
      }
      treasureGranted = t.name;
    }
  }

  active.status = 'completed';
  active.rewardClaimed = true;
  state.claimedContractIds.push(active.id);
  state.completedCount += 1;

  const worldDay = progression.livingWorld?.worldDay ?? 1;
  state.history.unshift({
    id: active.id,
    seed: active.seed,
    title: active.title,
    archetypeId: active.archetypeId,
    destinationName: active.destinationName,
    regionId: active.regionId,
    difficulty: active.difficulty,
    isLongExpedition: active.isLongExpedition,
    startedDay: active.acceptedDay ?? worldDay,
    finishedDay: worldDay,
    status: 'completed',
    encountersFaced: [active.encounter.label],
    cluesFound: active.clues.filter((c) => c.revealed).length,
    optionalCompleted: optionalCompletedSteps.length,
    rewardGold: totalGold,
    rewardXp: totalXp,
    treasureName: treasureGranted,
  });
  state.history = state.history.slice(0, MAX_VOYAGE_HISTORY);
  state.activeVoyage = null;

  // Replenish board if running low
  if (state.availableContracts.length < 4) {
    refreshInfiniteVoyageBoard(progression);
  }

  return {
    ok: true,
    message: `Voyage complete! Earned ${totalGold} gold, ${totalXp} XP${
      treasureGranted ? `, and ${treasureGranted}` : ''
    }.`,
    goldGranted: totalGold,
    xpGranted: totalXp,
    treasureGranted,
  };
}

export function buildInfiniteVoyageHudSummary(
  progression: ProgressionState,
): InfiniteVoyageHudSummary {
  const state = progression.infiniteVoyages;
  const active = state?.activeVoyage ?? null;
  const currentStep = getActiveObjectiveStep(active);
  const ready = isInfiniteVoyageReadyToClaim(active);

  return {
    availableCount: state?.availableContracts?.length ?? 0,
    activeId: active?.id ?? null,
    activeTitle: active?.title ?? null,
    activeArchetype: active?.archetypeId ?? null,
    activeStageText: active
      ? ready
        ? 'All objectives complete — claim payout on Voyage Board [J]'
        : currentStep?.title ?? active.summary
      : null,
    activeTargetX: currentStep?.x ?? null,
    activeTargetZ: currentStep?.z ?? null,
    activeDestinationName: currentStep?.destinationName ?? active?.destinationName ?? null,
    activeSeed: active?.seed ?? null,
    activeReadyToClaim: ready,
    completedCount: state?.completedCount ?? 0,
    boardLastRefreshedDay: state?.lastRefreshedDay ?? 1,
  };
}
