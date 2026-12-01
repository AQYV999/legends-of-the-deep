export type MasteryPathId =
  | 'explorer'
  | 'naval'
  | 'trader'
  | 'treasure_hunter'
  | 'monster_hunter';

export type LegendsTrialId =
  | 'trial_storm_century'
  | 'trial_last_armada'
  | 'trial_abyssal_descent'
  | 'trial_golden_fortress'
  | 'trial_hunt_legends';

export type TrialPerformanceTier = 'None' | 'Bronze' | 'Silver' | 'Gold';

export type ShipSpecializationId =
  | 'balanced'
  | 'exploration'
  | 'naval'
  | 'trading'
  | 'expedition';

export type CombatSpecializationId =
  | 'cutlass'
  | 'pistol'
  | 'cannon'
  | 'diving';

export type BossChallengeId =
  | 'leviathan'
  | 'ghost_admiral'
  | 'abyssal_guardian';

export type BossGrade = 'None' | 'B' | 'A' | 'S';

export type RepeatableActivityId =
  | 'daily_horizon_run'
  | 'daily_corsair_bounty'
  | 'daily_guild_shipment'
  | 'weekly_meridian_expedition'
  | 'weekly_abyssal_cull'
  | 'weekly_relic_collection';

export type AchievementCategory =
  | 'Exploration'
  | 'Combat'
  | 'Economy'
  | 'Treasure'
  | 'Story'
  | 'Mastery'
  | 'Endgame';

export type CaptainTitleId =
  | 'title_seafarer'
  | 'title_far_voyager'
  | 'title_iron_admiral'
  | 'title_golden_merchant'
  | 'title_deepwater_hunter'
  | 'title_treasure_sovereign'
  | 'title_legend_seas'
  | 'title_fleet_admiral'
  | 'title_siege_breaker'
  | 'title_reef_explorer'
  | 'title_wreck_diver'
  | 'title_abyss_walker'
  | 'title_guardian_slayer'
  | 'title_keeper_deep'
  | 'title_legend_beneath_waves'
  | 'title_envoy_seven_seas'
  | 'title_protector_crownfall'
  | 'title_friend_free_ports'
  | 'title_master_golden_routes'
  | 'title_guardian_northern'
  | 'title_keeper_sunken_legacy'
  | 'title_sovereign_horizon'
  | 'title_star_navigator'
  | 'title_keeper_last_chart'
  | 'title_explorer_horizon'
  | 'title_master_tides'
  | 'title_cartographer_seven_seas';

export interface MasteryPathProgress {
  id: MasteryPathId;
  name: string;
  tagline: string;
  points: number;
  rank: number; // 1..5
  maxRank: number;
  nextRankPoints: number | null;
  progressPct: number;
  claimedRanks: number[];
  nextRewardText: string;
  unlocksTitleId: CaptainTitleId;
}

export interface LegendsTrialProgress {
  id: LegendsTrialId;
  active: boolean;
  completions: number;
  bestTier: TrialPerformanceTier;
  bestTimeSec: number | null;
  objectivesDone: string[];
  startedAtSec: number;
}

export interface BossChallengeRecord {
  id: BossChallengeId;
  challengeModeEnabled: boolean;
  victories: number;
  challengeVictories: number;
  fastestSeconds: number | null;
  bestGrade: BossGrade;
  lastDifficulty: 'Standard' | 'Mythic Tide';
  rewardClaimed: boolean;
}

export interface RepeatableActivityState {
  id: RepeatableActivityId;
  cadence: 'Daily' | 'Weekly';
  cycleKey: string; // e.g., "day-1" or "week-1" (local saved game calendar)
  progress: number;
  target: number;
  claimed: boolean;
}

export interface CaptainRecommendation {
  id: string;
  title: string;
  subtitle: string;
  category: 'Progression' | 'Mastery' | 'Discovery' | 'Ship' | 'Endgame';
  actionHint: string;
}

export interface EndgameState {
  claimedMasteryRanks: Record<MasteryPathId, number[]>;
  shipSpecialization: ShipSpecializationId;
  combatSpecialization: CombatSpecializationId;
  trials: Record<LegendsTrialId, LegendsTrialProgress>;
  activeTrialId: LegendsTrialId | null;
  bossRecords: Record<BossChallengeId, BossChallengeRecord>;
  repeatables: Record<RepeatableActivityId, RepeatableActivityState>;
  unlockedTitles: CaptainTitleId[];
  equippedTitleId: CaptainTitleId;
  dismissedRecommendationIds: string[];
  returningBannerDismissed: boolean;
  lastSavedAtVersion: number;
  newHorizons: import('./newHorizons').NewHorizonsState;
}

export interface EndgameHudSummary {
  equippedTitleLabel: string;
  equippedTitleColor: string;
  shipSpecName: string;
  combatSpecName: string;
  activeTrialId: LegendsTrialId | null;
  activeTrialTitle: string | null;
  activeTrialProgressText: string | null;
  totalMasteryRank: number;
  maxMasteryRank: number;
  trialsCompletedCount: number;
  claimableMasteryCount: number;
  claimableRepeatableCount: number;
  newHorizonsCompletedCount: number;
  newHorizonsClaimableCount: number;
  topRecommendation: CaptainRecommendation | null;
  anyBossChallengeMode: boolean;
}
