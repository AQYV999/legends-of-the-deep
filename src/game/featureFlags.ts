export type FeatureFlagId =
  | 'onboarding_v2'
  | 'captains_handbook'
  | 'feedback_and_bug_reporter'
  | 'multi_slot_saves'
  | 'local_playtest_metrics'
  | 'living_ocean_events'
  | 'fleet_warfare'
  | 'abyssal_diving'
  | 'seven_seas_diplomacy'
  | 'shared_ocean_multiplayer'
  | 'dev_perf_monitor'
  | 'experimental_diagnostics_panel';

export interface FeatureFlagSpec {
  id: FeatureFlagId;
  label: string;
  description: string;
  defaultEnabled: boolean;
  developerOnly: boolean;
  sinceVersion: string;
}

export const FEATURE_FLAGS: Record<FeatureFlagId, FeatureFlagSpec> = {
  onboarding_v2: {
    id: 'onboarding_v2',
    label: 'Onboarding 2.0 (Your First Voyage)',
    description: '8-step real-gameplay onboarding tracker with progress pips, skip, and settings replay.',
    defaultEnabled: true,
    developerOnly: false,
    sinceVersion: '1.17.0-playtest',
  },
  captains_handbook: {
    id: 'captains_handbook',
    label: "Captain's Handbook",
    description: 'Searchable 9-category in-game reference guide for all implemented systems and controls.',
    defaultEnabled: true,
    developerOnly: false,
    sinceVersion: '1.17.0-playtest',
  },
  feedback_and_bug_reporter: {
    id: 'feedback_and_bug_reporter',
    label: 'In-Game Feedback & Bug Reporter',
    description: 'Structured player feedback and bug reporting forms with server persistence and local draft fallback.',
    defaultEnabled: true,
    developerOnly: false,
    sinceVersion: '1.17.0-playtest',
  },
  multi_slot_saves: {
    id: 'multi_slot_saves',
    label: 'Multi-Slot Local Saves',
    description: '3 local save slots with rolling backup recovery and Slot 1 compatibility for existing saves.',
    defaultEnabled: true,
    developerOnly: false,
    sinceVersion: '1.17.0-playtest',
  },
  local_playtest_metrics: {
    id: 'local_playtest_metrics',
    label: 'Privacy-First Local Playtest Metrics',
    description: 'Opt-out local milestone recorder with JSON export and zero personal data collection.',
    defaultEnabled: true,
    developerOnly: false,
    sinceVersion: '1.17.0-playtest',
  },
  living_ocean_events: {
    id: 'living_ocean_events',
    label: 'Living Ocean Dynamic World Events',
    description: 'Seasons, harbor festivals, world bosses, and recurring maritime world events.',
    defaultEnabled: true,
    developerOnly: false,
    sinceVersion: '1.10.0',
  },
  fleet_warfare: {
    id: 'fleet_warfare',
    label: 'Naval Fleet Warfare & Fortress Sieges',
    description: 'Multi-ship fleet command, formations, blockades, and coastal fortress conquest.',
    defaultEnabled: true,
    developerOnly: false,
    sinceVersion: '1.13.0',
  },
  abyssal_diving: {
    id: 'abyssal_diving',
    label: 'The Endless Abyss Deep Diving',
    description: 'Underwater biomes, oxygen/pressure management, diving bells, sonar, and abyssal bosses.',
    defaultEnabled: true,
    developerOnly: false,
    sinceVersion: '1.14.0',
  },
  seven_seas_diplomacy: {
    id: 'seven_seas_diplomacy',
    label: 'Seven Seas Diplomacy & Accord',
    description: 'Great Powers diplomacy, treaties, regional stability, and endgame Accord chapters.',
    defaultEnabled: true,
    developerOnly: false,
    sinceVersion: '1.15.0',
  },
  shared_ocean_multiplayer: {
    id: 'shared_ocean_multiplayer',
    label: 'Shared Ocean Multiplayer',
    description: 'Authoritative WebSocket multiplayer lobby, crews, shared ships, and trade.',
    defaultEnabled: true,
    developerOnly: false,
    sinceVersion: '1.7.0',
  },
  dev_perf_monitor: {
    id: 'dev_perf_monitor',
    label: 'Developer Performance Monitor',
    description: 'Lightweight FPS, frame time, Three.js draw call, and memory overlay for developer builds or ?devperf=1.',
    defaultEnabled: false,
    developerOnly: true,
    sinceVersion: '1.17.0-playtest',
  },
  experimental_diagnostics_panel: {
    id: 'experimental_diagnostics_panel',
    label: 'Developer Diagnostics Export',
    description: 'Exposes ring-buffer runtime diagnostic export in developer mode only.',
    defaultEnabled: false,
    developerOnly: true,
    sinceVersion: '1.17.0-playtest',
  },
};

export type FeatureFlagOverrides = Partial<Record<FeatureFlagId, boolean>>;

/**
 * Ensures public users cannot activate unfinished or developer-only flags.
 */
export function sanitizeFeatureFlagOverrides(
  overrides: FeatureFlagOverrides | undefined,
  allowDeveloperFlags: boolean,
): FeatureFlagOverrides {
  if (!overrides || typeof overrides !== 'object') return {};
  const clean: FeatureFlagOverrides = {};
  for (const key of Object.keys(FEATURE_FLAGS) as FeatureFlagId[]) {
    const val = overrides[key];
    if (typeof val !== 'boolean') continue;
    if (FEATURE_FLAGS[key].developerOnly && !allowDeveloperFlags) {
      continue;
    }
    clean[key] = val;
  }
  return clean;
}

export function isFeatureEnabled(
  flagId: FeatureFlagId,
  options: {
    overrides?: FeatureFlagOverrides;
    isDeveloperMode?: boolean;
  } = {},
): boolean {
  const spec = FEATURE_FLAGS[flagId];
  if (!spec) return false;
  const allowDev = Boolean(options.isDeveloperMode);
  if (spec.developerOnly && !allowDev) {
    return false;
  }
  const cleanOverrides = sanitizeFeatureFlagOverrides(options.overrides, allowDev);
  if (typeof cleanOverrides[flagId] === 'boolean') {
    return cleanOverrides[flagId]!;
  }
  return spec.defaultEnabled;
}

export function isDevPerfMonitorRequested(): boolean {
  try {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get('devperf') === '1') return true;
    return false;
  } catch {
    return false;
  }
}

export function listPublicFeatureFlags(): FeatureFlagSpec[] {
  return Object.values(FEATURE_FLAGS).filter((f) => !f.developerOnly);
}

/* ======================== V22 CONTROLLED EXPERIMENT FRAMEWORK ======================== */

export type ExperimentId =
  | 'onboarding_hint_cadence'
  | 'market_profit_highlight'
  | 'recommendation_density';

export type ExperimentVariant = 'control' | 'variant_a';

export interface ExperimentSpec {
  id: ExperimentId;
  label: string;
  description: string;
  defaultVariant: ExperimentVariant;
  developerGated: boolean;
  preservesProgressionAndSaves: true;
}

export const CONTROLLED_EXPERIMENTS: Record<ExperimentId, ExperimentSpec> = {
  onboarding_hint_cadence: {
    id: 'onboarding_hint_cadence',
    label: 'Onboarding Hint Presentation',
    description: 'Non-destructive UI experiment comparing standard vs compact early-voyage guidance hints.',
    defaultVariant: 'control',
    developerGated: true,
    preservesProgressionAndSaves: true,
  },
  market_profit_highlight: {
    id: 'market_profit_highlight',
    label: 'Port Market Best-Sell Highlight',
    description: 'Non-destructive UI experiment toggling compact vs detailed best-port profit cues.',
    defaultVariant: 'control',
    developerGated: true,
    preservesProgressionAndSaves: true,
  },
  recommendation_density: {
    id: 'recommendation_density',
    label: 'Captain Recommendations Card Density',
    description: 'Non-destructive layout experiment comparing 2-column vs expanded recommendation cards.',
    defaultVariant: 'control',
    developerGated: true,
    preservesProgressionAndSaves: true,
  },
};

export type ExperimentOverrides = Partial<Record<ExperimentId, ExperimentVariant>>;

/**
 * Resolves an experiment variant safely: public players always receive the stable
 * control variant unless an experiment is explicitly opened and non-destructive.
 */
export function resolveExperimentVariant(
  experimentId: ExperimentId,
  options: {
    overrides?: ExperimentOverrides;
    isDeveloperMode?: boolean;
  } = {},
): ExperimentVariant {
  const spec = CONTROLLED_EXPERIMENTS[experimentId];
  if (!spec) return 'control';
  if (spec.developerGated && !options.isDeveloperMode) {
    return spec.defaultVariant;
  }
  const override = options.overrides?.[experimentId];
  if (override === 'control' || override === 'variant_a') {
    return override;
  }
  return spec.defaultVariant;
}
