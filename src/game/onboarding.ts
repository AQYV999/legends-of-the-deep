export interface OnboardingStepConfig {
  index: number;
  id:
    | 'captain_identity'
    | 'explore_harbor'
    | 'meet_harbor_master'
    | 'board_ship'
    | 'learn_to_sail'
    | 'explore_ocean'
    | 'discover_treasure'
    | 'return_to_port';
  title: string;
  shortLabel: string;
  instruction: string;
  keyHint: string;
  objectiveGoal: string;
}

export const ONBOARDING_COMPLETED_STEP = 8;

export const ONBOARDING_STEPS: OnboardingStepConfig[] = [
  {
    index: 0,
    id: 'captain_identity',
    title: 'Step 1 · Claim Your Captain Name',
    shortLabel: 'Captain Identity',
    instruction:
      'Welcome to Tortuga Harbor! Open Crew & Captain [K] to customize your Captain name, or start moving with WASD to sail immediately.',
    keyHint: '[K] Crew · [WASD] Move',
    objectiveGoal: 'Confirm your captain identity or step onto the harbor cobbles',
  },
  {
    index: 1,
    id: 'explore_harbor',
    title: 'Step 2 · Explore Tortuga Harbor',
    shortLabel: 'Explore Harbor',
    instruction:
      'Walk around Tortuga Plaza with WASD and look around with the mouse. Spot the Harbor Master, Gold Merchant, Shipyard, and your docked sloop.',
    keyHint: '[WASD] Move · [Shift] Sprint · Mouse Look',
    objectiveGoal: 'Walk across the harbor plaza and survey the docks',
  },
  {
    index: 2,
    id: 'meet_harbor_master',
    title: 'Step 3 · Meet the Harbor Master',
    shortLabel: 'Harbor Master',
    instruction:
      'Approach Captain Vance (Harbor Master) or Captain Adrian Vale near the docks and press [E] to review your first voyage contract.',
    keyHint: '[E] Speak to Harbor Master · [J] Voyages',
    objectiveGoal: 'Speak with an NPC at Tortuga Harbor',
  },
  {
    index: 3,
    id: 'board_ship',
    title: 'Step 4 · Board The Seafarer',
    shortLabel: 'Board Ship',
    instruction:
      'Walk down the wooden pier onto your ship deck and press [E] at the steering wheel to take command of the helm.',
    keyHint: 'Walk to Pier · [E] Take Helm',
    objectiveGoal: 'Step aboard your ship and take the helm',
  },
  {
    index: 4,
    id: 'learn_to_sail',
    title: 'Step 5 · Weigh Anchor & Unfurl Sails',
    shortLabel: 'Learn to Sail',
    instruction:
      'At the helm, press [SPACE] to raise the anchor, hold [W] to unfurl your sails, and steer with [A] / [D] to catch the wind.',
    keyHint: '[SPACE] Anchor · [W/S] Sails · [A/D] Steer',
    objectiveGoal: 'Raise anchor and get your vessel underway',
  },
  {
    index: 5,
    id: 'explore_ocean',
    title: 'Step 6 · Sail Into the Open Ocean',
    shortLabel: 'Explore Ocean',
    instruction:
      'Follow the gold compass beacon northeast toward Skull Island. Press [M] anytime to check your World Chart or [Z] for your Spyglass.',
    keyHint: '[M] World Map · [Z] Spyglass',
    objectiveGoal: 'Sail out past Tortuga Harbor toward an uncharted island',
  },
  {
    index: 6,
    id: 'discover_treasure',
    title: 'Step 7 · Discover Buried Treasure',
    shortLabel: 'Discover Treasure',
    instruction:
      'Drop anchor ([SPACE]) off Skull Island, swim or wade ashore, locate an X-marked sand mound, and hold/press [E] to dig up treasure.',
    keyHint: '[SPACE] Anchor · [E] Dig Treasure',
    objectiveGoal: 'Unearth or salvage your first treasure chest',
  },
  {
    index: 7,
    id: 'return_to_port',
    title: 'Step 8 · Return to Port & Cash In',
    shortLabel: 'Return to Port',
    instruction:
      'Sail back to Tortuga Harbor and speak with the Gold Merchant ([E]) to sell your treasure, or visit the Shipwright to upgrade your vessel.',
    keyHint: '[E] Gold Merchant / Shipwright',
    objectiveGoal: 'Sell treasure or purchase a ship upgrade at port',
  },
];

export interface OnboardingProgressContext {
  currentStep: number;
  captainRenamed: boolean;
  harborDistanceWalked: number;
  talkedToHarborNpc: boolean;
  aboardShip: boolean;
  atHelm: boolean;
  anchorRaisedAndMoving: boolean;
  distanceFromTortuga: number;
  treasuresFound: number;
  soldOrUpgraded: boolean;
}

/**
 * Pure step evaluator for Onboarding 2.0 ("Your First Voyage").
 * Advances only through real gameplay actions and never regresses automatically.
 */
export function evaluateOnboardingStep(ctx: OnboardingProgressContext): number {
  let step = Math.max(0, Math.min(ONBOARDING_COMPLETED_STEP, Math.floor(ctx.currentStep)));
  if (step >= ONBOARDING_COMPLETED_STEP) return ONBOARDING_COMPLETED_STEP;

  if (step === 0 && (ctx.captainRenamed || ctx.harborDistanceWalked >= 4)) {
    step = 1;
  }
  if (step === 1 && (ctx.harborDistanceWalked >= 12 || ctx.talkedToHarborNpc)) {
    step = 2;
  }
  if (step === 2 && (ctx.talkedToHarborNpc || ctx.atHelm)) {
    step = 3;
  }
  if (step === 3 && (ctx.atHelm || ctx.aboardShip)) {
    step = 4;
  }
  if (step === 4 && ctx.anchorRaisedAndMoving) {
    step = 5;
  }
  if (step === 5 && ctx.distanceFromTortuga >= 90) {
    step = 6;
  }
  if (step === 6 && ctx.treasuresFound >= 1) {
    step = 7;
  }
  if (step === 7 && ctx.soldOrUpgraded) {
    step = ONBOARDING_COMPLETED_STEP;
  }
  return step;
}

/**
 * Backward-compatible migration helper for V1–V16 saves:
 * Legacy saves completed the old 5-step tutorial at tutorialStep === 5.
 * Veteran players who already completed the legacy tutorial should stay completed.
 */
export function normalizeLegacyTutorialStep(
  rawStep: unknown,
  stats?: { treasuresFound?: number; shipsSunk?: number; discoveredIslandsCount?: number },
): number {
  if (typeof rawStep !== 'number' || !Number.isFinite(rawStep)) return 0;
  const clamped = Math.max(0, Math.floor(rawStep));
  if (clamped >= ONBOARDING_COMPLETED_STEP) return ONBOARDING_COMPLETED_STEP;
  // Legacy V1–V16 saves marked completion at 5
  if (
    clamped === 5 &&
    ((stats?.treasuresFound ?? 0) > 0 ||
      (stats?.shipsSunk ?? 0) > 0 ||
      (stats?.discoveredIslandsCount ?? 1) > 1)
  ) {
    return ONBOARDING_COMPLETED_STEP;
  }
  return clamped;
}

export function getOnboardingStepConfig(step: number): OnboardingStepConfig | null {
  if (step < 0 || step >= ONBOARDING_STEPS.length) return null;
  return ONBOARDING_STEPS[step] ?? null;
}
