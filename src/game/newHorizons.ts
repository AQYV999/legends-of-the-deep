import type { ProgressionState } from './types';

export type NewHorizonId =
  | 'horizon_lost_cargo'
  | 'horizon_hunters_mark'
  | 'horizon_forgotten_lighthouse'
  | 'horizon_deep_current'
  | 'horizon_last_convoy'
  | 'horizon_mysterious_cartographer';

export interface NewHorizonObjectiveSpec {
  id: string;
  label: string;
  target: number;
}

export interface NewHorizonActivitySpec {
  id: NewHorizonId;
  code: string;
  title: string;
  subtitle: string;
  category: 'Salvage' | 'Bounty' | 'Navigation' | 'Diving' | 'Trade' | 'Cartography';
  minLevel: number;
  regionHint: string;
  description: string;
  objectives: NewHorizonObjectiveSpec[];
  rewardGold: number;
  rewardXp: number;
  rewardNote: string;
}

export interface NewHorizonActivityProgress {
  id: NewHorizonId;
  active: boolean;
  completed: boolean;
  claimed: boolean;
  objectiveProgress: Record<string, number>;
}

export interface NewHorizonsState {
  activeHorizonId: NewHorizonId | null;
  activities: Record<NewHorizonId, NewHorizonActivityProgress>;
}

export const NEW_HORIZONS_ORDER: NewHorizonId[] = [
  'horizon_lost_cargo',
  'horizon_hunters_mark',
  'horizon_forgotten_lighthouse',
  'horizon_deep_current',
  'horizon_last_convoy',
  'horizon_mysterious_cartographer',
];

export const NEW_HORIZONS_CATALOG: Record<NewHorizonId, NewHorizonActivitySpec> = {
  horizon_lost_cargo: {
    id: 'horizon_lost_cargo',
    code: 'HORIZON I',
    title: 'Lost Cargo Investigation',
    subtitle: 'Wreckage Recovery & Harbor Manifest',
    category: 'Salvage',
    minLevel: 1,
    regionHint: 'Core Archipelago & Open Sea Lanes',
    description:
      'Trace a missing merchant manifest by salvaging a shipwreck or buried island hoard, then settle trade cargo at any harbor or merchant brig.',
    objectives: [
      { id: 'recover_salvage', label: 'Salvage a Shipwreck or Unearth a Buried Chest', target: 1 },
      { id: 'settle_cargo', label: 'Sell Cargo at Port or Complete a Sea Courier Delivery', target: 1 },
    ],
    rewardGold: 320,
    rewardXp: 260,
    rewardNote: '320g · 260 XP · Salvage Investigator Commendation',
  },
  horizon_hunters_mark: {
    id: 'horizon_hunters_mark',
    code: 'HORIZON II',
    title: "The Hunter's Mark",
    subtitle: 'Sea-Lane Raider Interception',
    category: 'Bounty',
    minLevel: 2,
    regionHint: 'Archipelago War Lanes & Bounty Board [N]',
    description:
      'Rival privateers are marking unescorted merchant hulls. Intercept hostile warships at sea or close a Bounty Contract from the Admiralty ledger.',
    objectives: [
      { id: 'defeat_raiders', label: 'Sink, Board, or Capture 2 Hostile Warships', target: 2 },
    ],
    rewardGold: 440,
    rewardXp: 340,
    rewardNote: '440g · 340 XP · Raider Hunter Commendation',
  },
  horizon_forgotten_lighthouse: {
    id: 'horizon_forgotten_lighthouse',
    code: 'HORIZON III',
    title: 'The Forgotten Lighthouse',
    subtitle: 'Northern Beacon & Astral Flame Restoration',
    category: 'Navigation',
    minLevel: 2,
    regionHint: 'Stormglass Island (Far Meridian) or Veil of Stars',
    description:
      'Chart northern or eastern beacon waters and rekindle either the First Dynasty Stormglass Lighthouse or an Astral Veil lighthouse.',
    objectives: [
      { id: 'reach_beacon_waters', label: 'Discover Stormglass Island, New Haven, or a Veil Island', target: 1 },
      { id: 'rekindle_beacon', label: 'Reactivate Stormglass Lighthouse or Restore a Veil Beacon', target: 1 },
    ],
    rewardGold: 480,
    rewardXp: 380,
    rewardNote: '480g · 380 XP · Beacon Keeper Commendation',
  },
  horizon_deep_current: {
    id: 'horizon_deep_current',
    code: 'HORIZON IV',
    title: 'Deep Current Expedition',
    subtitle: 'Submerged Site Survey & Abyssal Recovery',
    category: 'Diving',
    minLevel: 2,
    regionHint: 'Sunken Kingdom / Endless Abyss [B]',
    description:
      'Anchor over deep trenches, descend with diving gear or a Diving Bell, chart an underwater landmark, and recover a submerged relic.',
    objectives: [
      { id: 'chart_underwater', label: 'Discover an Underwater Landmark or Abyssal Biome', target: 1 },
      { id: 'recover_relic', label: 'Recover a Submerged Relic Beneath the Waves', target: 1 },
    ],
    rewardGold: 520,
    rewardXp: 410,
    rewardNote: '520g · 410 XP · Deep Current Commendation',
  },
  horizon_last_convoy: {
    id: 'horizon_last_convoy',
    code: 'HORIZON V',
    title: 'The Last Convoy',
    subtitle: 'Multi-Port Commercial Relief Run',
    category: 'Trade',
    minLevel: 1,
    regionHint: 'Any Connected Trading Ports [N]',
    description:
      'Keep frontier ports supplied by executing two profitable commercial cargo sales across the archipelago trade network.',
    objectives: [
      { id: 'profitable_trades', label: 'Complete 2 Profitable Port Cargo Sales', target: 2 },
    ],
    rewardGold: 390,
    rewardXp: 310,
    rewardNote: '390g · 310 XP · Convoy Factor Commendation',
  },
  horizon_mysterious_cartographer: {
    id: 'horizon_mysterious_cartographer',
    code: 'HORIZON VI',
    title: 'The Mysterious Cartographer',
    subtitle: 'Lost Landmarks & Chart Archive',
    category: 'Cartography',
    minLevel: 1,
    regionHint: 'Hidden Island Sites & Uncharted Shores',
    description:
      'Follow faint marginalia left by an unnamed cartographer: inspect two hidden island landmarks or chart new islands across the seas.',
    objectives: [
      { id: 'chart_landmarks', label: 'Discover 2 Hidden Island Sites or New Islands', target: 2 },
    ],
    rewardGold: 460,
    rewardXp: 370,
    rewardNote: '460g · 370 XP · Horizon Cartographer Commendation',
  },
};

export function createInitialNewHorizonsState(): NewHorizonsState {
  const activities = {} as Record<NewHorizonId, NewHorizonActivityProgress>;
  for (const id of NEW_HORIZONS_ORDER) {
    const objMap: Record<string, number> = {};
    for (const obj of NEW_HORIZONS_CATALOG[id].objectives) {
      objMap[obj.id] = 0;
    }
    activities[id] = {
      id,
      active: false,
      completed: false,
      claimed: false,
      objectiveProgress: objMap,
    };
  }
  return {
    activeHorizonId: null,
    activities,
  };
}

export function sanitizeNewHorizonsState(raw: unknown): NewHorizonsState {
  const base = createInitialNewHorizonsState();
  if (!raw || typeof raw !== 'object') return base;
  const src = raw as Partial<NewHorizonsState>;

  if (src.activities && typeof src.activities === 'object') {
    for (const id of NEW_HORIZONS_ORDER) {
      const spec = NEW_HORIZONS_CATALOG[id];
      const rawAct = src.activities[id];
      if (!rawAct || typeof rawAct !== 'object') continue;
      const objProgress: Record<string, number> = {};
      for (const obj of spec.objectives) {
        const val = rawAct.objectiveProgress?.[obj.id];
        objProgress[obj.id] =
          typeof val === 'number' && Number.isFinite(val)
            ? Math.max(0, Math.min(obj.target, Math.floor(val)))
            : 0;
      }
      const allObjectivesDone = spec.objectives.every((o) => objProgress[o.id] >= o.target);
      const completed = Boolean(rawAct.completed) || allObjectivesDone;
      const claimed = completed && Boolean(rawAct.claimed);
      base.activities[id] = {
        id,
        active: !completed && Boolean(rawAct.active),
        completed,
        claimed,
        objectiveProgress: objProgress,
      };
    }
  }

  const activeId =
    src.activeHorizonId &&
    NEW_HORIZONS_ORDER.includes(src.activeHorizonId) &&
    !base.activities[src.activeHorizonId].completed
      ? src.activeHorizonId
      : null;

  base.activeHorizonId = activeId;
  if (activeId) {
    base.activities[activeId].active = true;
  }

  return base;
}

export function startNewHorizonActivity(
  progression: ProgressionState,
  horizonId: NewHorizonId,
): { ok: boolean; message: string } {
  const spec = NEW_HORIZONS_CATALOG[horizonId];
  const state = progression.endgame.newHorizons;
  const act = state.activities[horizonId];
  if (!spec || !act) {
    return { ok: false, message: 'Unknown New Horizons activity.' };
  }
  if (act.completed) {
    return {
      ok: false,
      message: act.claimed
        ? `${spec.title} is already completed and claimed.`
        : `${spec.title} is already complete — claim your reward now!`,
    };
  }
  if (progression.level < spec.minLevel) {
    return {
      ok: false,
      message: `${spec.title} requires Captain Level ${spec.minLevel} (currently Lv.${progression.level}).`,
    };
  }

  for (const id of NEW_HORIZONS_ORDER) {
    state.activities[id].active = id === horizonId;
  }
  state.activeHorizonId = horizonId;

  // Backfill objective checks that may already be fulfilled by existing world state (e.g. lighthouse already lit)
  if (horizonId === 'horizon_forgotten_lighthouse') {
    if (
      progression.discoveredIslands.includes('stormglass_island') ||
      progression.discoveredIslands.includes('new_haven') ||
      (progression.veilOfStars?.discoveredHiddenIslands.length ?? 0) > 0
    ) {
      act.objectiveProgress.reach_beacon_waters = 1;
    }
    if (
      progression.meridian?.lighthouseActivated ||
      (progression.veilOfStars?.restoredLighthouseIds.length ?? 0) > 0
    ) {
      act.objectiveProgress.rekindle_beacon = 1;
    }
    if (spec.objectives.every((o) => (act.objectiveProgress[o.id] ?? 0) >= o.target)) {
      act.completed = true;
      act.active = false;
      state.activeHorizonId = null;
      return {
        ok: true,
        message: `${spec.title} objectives already verified from your voyage log — ready to claim!`,
      };
    }
  }

  return {
    ok: true,
    message: `Chartered ${spec.code}: ${spec.title}! Head toward ${spec.regionHint}.`,
  };
}

export function advanceNewHorizonObjective(
  progression: ProgressionState,
  horizonId: NewHorizonId,
  objectiveId: string,
  delta = 1,
): {
  progressedNow: boolean;
  completedNow: boolean;
  activityTitle: string;
} {
  const spec = NEW_HORIZONS_CATALOG[horizonId];
  const state = progression.endgame?.newHorizons;
  if (!spec || !state) {
    return { progressedNow: false, completedNow: false, activityTitle: '' };
  }
  const act = state.activities[horizonId];
  if (!act || act.completed) {
    return { progressedNow: false, completedNow: false, activityTitle: spec.title };
  }
  // Progress counts if this activity is chartered/active OR if player is eligible (respects minLevel so natural exploration feels rewarding)
  if (!act.active && progression.level < spec.minLevel) {
    return { progressedNow: false, completedNow: false, activityTitle: spec.title };
  }
  const objSpec = spec.objectives.find((o) => o.id === objectiveId);
  if (!objSpec) {
    return { progressedNow: false, completedNow: false, activityTitle: spec.title };
  }

  const prev = act.objectiveProgress[objectiveId] ?? 0;
  if (prev >= objSpec.target) {
    return { progressedNow: false, completedNow: false, activityTitle: spec.title };
  }

  const next = Math.min(objSpec.target, prev + Math.max(1, Math.floor(delta)));
  act.objectiveProgress[objectiveId] = next;

  const allDone = spec.objectives.every((o) => (act.objectiveProgress[o.id] ?? 0) >= o.target);
  if (allDone) {
    act.completed = true;
    act.active = false;
    if (state.activeHorizonId === horizonId) {
      state.activeHorizonId = null;
    }
  }

  return {
    progressedNow: next > prev,
    completedNow: allDone,
    activityTitle: spec.title,
  };
}

export function claimNewHorizonReward(
  progression: ProgressionState,
  horizonId: NewHorizonId,
): {
  claimed: boolean;
  rewardGold: number;
  rewardXp: number;
  message: string;
} {
  const spec = NEW_HORIZONS_CATALOG[horizonId];
  const act = progression.endgame?.newHorizons?.activities?.[horizonId];
  if (!spec || !act) {
    return { claimed: false, rewardGold: 0, rewardXp: 0, message: 'Unknown New Horizons activity.' };
  }
  if (!act.completed) {
    return {
      claimed: false,
      rewardGold: 0,
      rewardXp: 0,
      message: `Complete all objectives for ${spec.title} before claiming its reward.`,
    };
  }
  if (act.claimed) {
    return {
      claimed: false,
      rewardGold: 0,
      rewardXp: 0,
      message: `Reward for ${spec.title} has already been claimed.`,
    };
  }

  act.claimed = true;
  progression.gold += spec.rewardGold;
  progression.xp += spec.rewardXp;
  if (progression.society?.profile) {
    progression.society.profile.totalGoldEarned += spec.rewardGold;
  }

  return {
    claimed: true,
    rewardGold: spec.rewardGold,
    rewardXp: spec.rewardXp,
    message: `Claimed ${spec.title}: +${spec.rewardGold} Gold · +${spec.rewardXp} XP!`,
  };
}

export function getNewHorizonsSummary(state: NewHorizonsState | undefined): {
  completedCount: number;
  claimableCount: number;
  totalCount: number;
  activeTitle: string | null;
} {
  if (!state) {
    return {
      completedCount: 0,
      claimableCount: 0,
      totalCount: NEW_HORIZONS_ORDER.length,
      activeTitle: null,
    };
  }
  let completedCount = 0;
  let claimableCount = 0;
  for (const id of NEW_HORIZONS_ORDER) {
    const a = state.activities[id];
    if (!a) continue;
    if (a.completed) completedCount += 1;
    if (a.completed && !a.claimed) claimableCount += 1;
  }
  return {
    completedCount,
    claimableCount,
    totalCount: NEW_HORIZONS_ORDER.length,
    activeTitle: state.activeHorizonId ? NEW_HORIZONS_CATALOG[state.activeHorizonId].title : null,
  };
}
