import type {
  AchievementCategory,
  BossChallengeId,
  BossChallengeRecord,
  BossGrade,
  CaptainRecommendation,
  CaptainTitleId,
  CombatSpecializationId,
  EndgameHudSummary,
  EndgameState,
  LegendsTrialId,
  LegendsTrialProgress,
  MasteryPathId,
  MasteryPathProgress,
  RepeatableActivityId,
  RepeatableActivityState,
  ShipSpecializationId,
  TrialPerformanceTier,
} from './endgameTypes';
import {
  NEW_HORIZONS_CATALOG,
  NEW_HORIZONS_ORDER,
  createInitialNewHorizonsState,
  getNewHorizonsSummary,
  sanitizeNewHorizonsState,
} from './newHorizons';
import type { AchievementId, ProgressionState, RegionId } from './types';

/* ======================== 1. CAPTAIN TITLES & PRESTIGE ======================== */

export interface CaptainTitleSpec {
  id: CaptainTitleId;
  label: string;
  colorHex: string;
  rarity: 'Common' | 'Rare' | 'Epic' | 'Legendary';
  requirementText: string;
}

export const CAPTAIN_TITLES: Record<CaptainTitleId, CaptainTitleSpec> = {
  title_seafarer: {
    id: 'title_seafarer',
    label: 'Charted Seafarer',
    colorHex: '#cbd5e1',
    rarity: 'Common',
    requirementText: 'Default starting Captain Title.',
  },
  title_far_voyager: {
    id: 'title_far_voyager',
    label: 'The Far Voyager',
    colorHex: '#38e8ff',
    rarity: 'Epic',
    requirementText: 'Reach Explorer Mastery Rank III (or chart The Far Meridian).',
  },
  title_iron_admiral: {
    id: 'title_iron_admiral',
    label: 'The Iron Admiral',
    colorHex: '#f87171',
    rarity: 'Epic',
    requirementText: 'Reach Naval Mastery Rank III (or defeat The Dread Admiral).',
  },
  title_golden_merchant: {
    id: 'title_golden_merchant',
    label: 'The Golden Merchant',
    colorHex: '#fbbf24',
    rarity: 'Epic',
    requirementText: 'Reach Trader Mastery Rank III (or complete 6 trade deals).',
  },
  title_deepwater_hunter: {
    id: 'title_deepwater_hunter',
    label: 'The Deepwater Hunter',
    colorHex: '#4be3be',
    rarity: 'Epic',
    requirementText: 'Reach Monster Hunter Mastery Rank III (or slay The Leviathan).',
  },
  title_treasure_sovereign: {
    id: 'title_treasure_sovereign',
    label: 'The Treasure Sovereign',
    colorHex: '#f59e0b',
    rarity: 'Epic',
    requirementText: 'Reach Treasure Hunter Mastery Rank III (or recover 6 treasures/relics).',
  },
  title_legend_seas: {
    id: 'title_legend_seas',
    label: 'Legend of the Seas',
    colorHex: '#e879f9',
    rarity: 'Legendary',
    requirementText: 'Complete at least 2 Legends Trials OR reach Total Mastery Rank 15+.',
  },
  title_fleet_admiral: {
    id: 'title_fleet_admiral',
    label: 'Grand Fleet Commodore',
    colorHex: '#f59e0b',
    rarity: 'Legendary',
    requirementText: 'Command 3+ fleet ships or complete 2 War of the Seven Seas missions.',
  },
  title_siege_breaker: {
    id: 'title_siege_breaker',
    label: 'Breaker of Fortresses',
    colorHex: '#ef4444',
    rarity: 'Epic',
    requirementText: 'Capture a Coastal Fortress or break an active Harbor Blockade.',
  },
  title_reef_explorer: {
    id: 'title_reef_explorer',
    label: 'Reef Explorer',
    colorHex: '#38e8d8',
    rarity: 'Rare',
    requirementText: 'Chart The Coral Veil or log 3 Marine Discovery Journal species.',
  },
  title_wreck_diver: {
    id: 'title_wreck_diver',
    label: 'Wreck Diver',
    colorHex: '#67e8f9',
    rarity: 'Rare',
    requirementText: 'Explore 2 underwater shipwrecks or recover 4 abyssal salvage caches.',
  },
  title_abyss_walker: {
    id: 'title_abyss_walker',
    label: 'Abyss Walker',
    colorHex: '#38bdf8',
    rarity: 'Epic',
    requirementText: 'Dive deeper than 32m into The Blackwater Trench or Leviathan Graveyard.',
  },
  title_guardian_slayer: {
    id: 'title_guardian_slayer',
    label: 'Guardian Slayer',
    colorHex: '#f97316',
    rarity: 'Epic',
    requirementText: 'Defeat The Hollow Maw, The Leviathan’s Heir, or The Abyssal Warden.',
  },
  title_keeper_deep: {
    id: 'title_keeper_deep',
    label: 'Keeper of the Deep',
    colorHex: '#a78bfa',
    rarity: 'Legendary',
    requirementText: 'Solve 2 First Dynasty underwater puzzles and discover 3 Submerged Archives.',
  },
  title_legend_beneath_waves: {
    id: 'title_legend_beneath_waves',
    label: 'Legend Beneath the Waves',
    colorHex: '#fbbf24',
    rarity: 'Legendary',
    requirementText: 'Complete all 6 Underwater Expeditions OR defeat all 3 Endless Abyss Bosses.',
  },
  title_envoy_seven_seas: {
    id: 'title_envoy_seven_seas',
    label: 'Envoy of the Seven Seas',
    colorHex: '#67e8f9',
    rarity: 'Legendary',
    requirementText: 'Ratify 3+ Maritime Treaties OR seal The Great Accord ending.',
  },
  title_protector_crownfall: {
    id: 'title_protector_crownfall',
    label: 'Protector of Crownfall',
    colorHex: '#60a5fa',
    rarity: 'Epic',
    requirementText: 'Earn 40+ Trust with Queen Isolde Vance OR seal The Age of Empires ending.',
  },
  title_friend_free_ports: {
    id: 'title_friend_free_ports',
    label: 'Friend of the Free Ports',
    colorHex: '#f87171',
    rarity: 'Epic',
    requirementText: 'Defend Tortuga independence (Choice A) OR earn 40+ Trust with Councilor Tomas Corvo.',
  },
  title_master_golden_routes: {
    id: 'title_master_golden_routes',
    label: 'Master of the Golden Routes',
    colorHex: '#fbbf24',
    rarity: 'Epic',
    requirementText: 'Complete 3+ International Trade Contracts OR earn 40+ Trust with Arch-Factor Helena Vane.',
  },
  title_guardian_northern: {
    id: 'title_guardian_northern',
    label: 'Guardian of the Northern Seas',
    colorHex: '#7dd3fc',
    rarity: 'Epic',
    requirementText: 'Protect the Frostbound timber route OR earn 40+ Trust with Jarl Astrid Halvorsen.',
  },
  title_keeper_sunken_legacy: {
    id: 'title_keeper_sunken_legacy',
    label: 'Keeper of the Sunken Legacy',
    colorHex: '#2dd4bf',
    rarity: 'Legendary',
    requirementText: 'Seal The Forgotten Peace ending OR earn 40+ Trust with Archivist Malakor & Echo of Archon Thalassa.',
  },
  title_sovereign_horizon: {
    id: 'title_sovereign_horizon',
    label: 'Sovereign of the Horizon',
    colorHex: '#f5c542',
    rarity: 'Legendary',
    requirementText: 'Chart all 7 Seas AND complete The Seven Seas Accord campaign.',
  },
  title_star_navigator: {
    id: 'title_star_navigator',
    label: 'The Star Navigator',
    colorHex: '#7ef2ff',
    rarity: 'Epic',
    requirementText: 'Chart at least 4 constellations in The Veil of Stars.',
  },
  title_keeper_last_chart: {
    id: 'title_keeper_last_chart',
    label: 'Keeper of the Last Chart',
    colorHex: '#c084fc',
    rarity: 'Legendary',
    requirementText: "Complete Chapter 6 of The Cartographer's Last Light campaign.",
  },
  title_explorer_horizon: {
    id: 'title_explorer_horizon',
    label: 'Explorer Beyond the Horizon',
    colorHex: '#38bdf8',
    rarity: 'Epic',
    requirementText: 'Discover all 4 hidden islands of The Veil of Stars.',
  },
  title_master_tides: {
    id: 'title_master_tides',
    label: 'Master of the Tides',
    colorHex: '#60a5fa',
    rarity: 'Epic',
    requirementText: 'Explore both Moonwake tidal passages (Low Tide Vault & High Tide Reef Arch) or defeat The Tidal Guardian.',
  },
  title_cartographer_seven_seas: {
    id: 'title_cartographer_seven_seas',
    label: 'Cartographer of the Seven Seas',
    colorHex: '#fbbf24',
    rarity: 'Legendary',
    requirementText: 'Recover all Astral Chart Fragments & restore the Veil Lighthouses.',
  },
};

export const CAPTAIN_TITLE_ORDER: CaptainTitleId[] = [
  'title_seafarer',
  'title_far_voyager',
  'title_iron_admiral',
  'title_golden_merchant',
  'title_deepwater_hunter',
  'title_treasure_sovereign',
  'title_siege_breaker',
  'title_fleet_admiral',
  'title_reef_explorer',
  'title_wreck_diver',
  'title_abyss_walker',
  'title_guardian_slayer',
  'title_keeper_deep',
  'title_legend_beneath_waves',
  'title_envoy_seven_seas',
  'title_protector_crownfall',
  'title_friend_free_ports',
  'title_master_golden_routes',
  'title_guardian_northern',
  'title_keeper_sunken_legacy',
  'title_sovereign_horizon',
  'title_star_navigator',
  'title_explorer_horizon',
  'title_master_tides',
  'title_keeper_last_chart',
  'title_cartographer_seven_seas',
  'title_legend_seas',
];

/* ======================== 2. CAPTAIN MASTERY SYSTEM (5 PATHS) ======================== */

export interface MasteryPathSpec {
  id: MasteryPathId;
  name: string;
  tagline: string;
  colorHex: string;
  thresholds: [number, number, number, number, number]; // Rank I..V points
  rankRewards: Array<{ rank: number; gold: number; xp: number; note: string; unlockCosmetic?: string }>;
  unlocksTitleId: CaptainTitleId;
  howToEarn: string;
}

export const MASTERY_PATHS: Record<MasteryPathId, MasteryPathSpec> = {
  explorer: {
    id: 'explorer',
    name: 'Explorer Mastery',
    tagline: 'Uncharted Horizons & Ancient Secrets',
    colorHex: '#38bdf8',
    thresholds: [0, 35, 90, 170, 280],
    rankRewards: [
      { rank: 2, gold: 180, xp: 140, note: '+180g, +140 XP & Extended Landmark Sight' },
      { rank: 3, gold: 320, xp: 240, note: 'Unlocks "The Far Voyager" Title & +320g' },
      { rank: 4, gold: 480, xp: 360, note: '+480g & Meridian Star Standard Cosmetic', unlockCosmetic: 'flag_meridian_star' },
      { rank: 5, gold: 750, xp: 520, note: 'Master Cartographer Crown (+750g, +520 XP)' },
    ],
    unlocksTitleId: 'title_far_voyager',
    howToEarn: 'Discover islands (+15), hidden sites (+20), underwater sites (+25), Far Meridian zones (+25), and solve ancient puzzles (+35).',
  },
  naval: {
    id: 'naval',
    name: 'Naval Mastery',
    tagline: 'Broadside Tactics & Fleet Command',
    colorHex: '#f87171',
    thresholds: [0, 30, 85, 165, 270],
    rankRewards: [
      { rank: 2, gold: 200, xp: 150, note: '+200g, +150 XP & Naval Gunnery Honors' },
      { rank: 3, gold: 360, xp: 260, note: 'Unlocks "The Iron Admiral" Title & +360g' },
      { rank: 4, gold: 540, xp: 390, note: '+540g & Sovereign Doom War Pennant', unlockCosmetic: 'flag_dread_admiral' },
      { rank: 5, gold: 800, xp: 560, note: 'Supreme Fleet Tactician (+800g, +560 XP)' },
    ],
    unlocksTitleId: 'title_iron_admiral',
    howToEarn: 'Sink warships (+30), board decks (+40), complete bounties (+35), and defeat The Dread Admiral (+80).',
  },
  trader: {
    id: 'trader',
    name: 'Trader Mastery',
    tagline: 'Maritime Commerce & Guild Influence',
    colorHex: '#fbbf24',
    thresholds: [0, 30, 80, 155, 260],
    rankRewards: [
      { rank: 2, gold: 190, xp: 140, note: '+190g, +140 XP & Guild Trade Acclaim' },
      { rank: 3, gold: 340, xp: 250, note: 'Unlocks "The Golden Merchant" Title & +340g' },
      { rank: 4, gold: 500, xp: 360, note: '+500g & Golden Guild Clipper Sails', unlockCosmetic: 'sails_golden_trade' },
      { rank: 5, gold: 760, xp: 520, note: 'Grand Maritime Broker (+760g, +520 XP)' },
    ],
    unlocksTitleId: 'title_golden_merchant',
    howToEarn: 'Complete port trades (+18), discover profitable trade routes (+28), trade at sea (+22), and celebrate Harbor Festivals (+25).',
  },
  treasure_hunter: {
    id: 'treasure_hunter',
    name: 'Treasure Hunter Mastery',
    tagline: 'Buried Hoards & Drowned Relics',
    colorHex: '#f59e0b',
    thresholds: [0, 30, 80, 155, 260],
    rankRewards: [
      { rank: 2, gold: 210, xp: 150, note: '+210g, +150 XP & Relic Appraiser Honors' },
      { rank: 3, gold: 360, xp: 260, note: 'Unlocks "The Treasure Sovereign" Title & +360g' },
      { rank: 4, gold: 520, xp: 380, note: '+520g & Celestial Astrolabe Prow', unlockCosmetic: 'figurehead_astrolabe' },
      { rank: 5, gold: 790, xp: 540, note: 'Sovereign of Lost Gold (+790g, +540 XP)' },
    ],
    unlocksTitleId: 'title_treasure_sovereign',
    howToEarn: 'Unearth chests (+22), recover underwater relics (+32), salvage shipwrecks (+25), and complete buried map charts (+30).',
  },
  monster_hunter: {
    id: 'monster_hunter',
    name: 'Monster Hunter Mastery',
    tagline: 'Leviathans, Guardians & Deep Wildlife',
    colorHex: '#4be3be',
    thresholds: [0, 30, 85, 165, 275],
    rankRewards: [
      { rank: 2, gold: 220, xp: 160, note: '+220g, +160 XP & Deepwater Tracker Crest' },
      { rank: 3, gold: 380, xp: 270, note: 'Unlocks "The Deepwater Hunter" Title & +380g' },
      { rank: 4, gold: 560, xp: 400, note: '+560g & Frostbound Sea-Wyrm Prow', unlockCosmetic: 'figurehead_frost_wyrm' },
      { rank: 5, gold: 840, xp: 580, note: 'Apex Hunter of the Deep (+840g, +580 XP)' },
    ],
    unlocksTitleId: 'title_deepwater_hunter',
    howToEarn: 'Observe marine species (+18), defeat sharks/guardians (+28), slay The Abyssal Serpent (+65), Abyssal Guardian (+75), or The Leviathan (+90).',
  },
};

export const MASTERY_PATH_ORDER: MasteryPathId[] = [
  'explorer',
  'naval',
  'trader',
  'treasure_hunter',
  'monster_hunter',
];

/** Compute real experience-based Mastery points from actual player deeds (never from gold balance!) */
export function computeMasteryPoints(progression: ProgressionState, pathId: MasteryPathId): number {
  const m = progression.meridian;
  const f = progression.frontier;
  const lb = progression.logbook;
  const lw = progression.livingWorld;
  const soc = progression.society;

  switch (pathId) {
    case 'explorer': {
      const islands = Math.max(0, progression.discoveredIslands.length - 1) * 15;
      const sites = lb.discoveredSiteIds.length * 20;
      const uw = f.discoveredUnderwaterSites.length * 25;
      const meridianZones = (m?.discoveredMeridianZones?.length ?? 0) * 25;
      const puzzles =
        (f.verdantPuzzleSolved ? 35 : 0) +
        (m?.lighthouseActivated ? 35 : 0) +
        (m?.observatoryPuzzle?.solved ? 45 : 0);
      const exps = Object.values(m?.expeditions ?? {}).filter((e) => e.completed).length * 35;
      const abyssBiomes = (progression.abyss?.discoveredBiomes?.length ?? 0) * 28;
      const abyssPuzzles = (progression.abyss?.solvedPuzzleIds?.length ?? 0) * 35;
      const veilDiscoveries = (progression.veilOfStars?.discoveredHiddenIslands?.length ?? 0) * 28;
      const veilActivities = (progression.veilOfStars?.completedActivityIds?.length ?? 0) * 20;
      return islands + sites + uw + meridianZones + puzzles + exps + abyssBiomes + abyssPuzzles + veilDiscoveries + veilActivities;
    }
    case 'naval': {
      const sunk = progression.stats.shipsSunk * 30;
      const boarded = progression.stats.shipsBoarded * 40;
      const bounties = soc.profile.bountiesCompleted * 35;
      const admiral = progression.stats.dreadAdmiralDefeated ? 80 : 0;
      const wars = (lw?.resolvedFactionWarCount ?? 0) * 35;
      const ghost = (lw?.bossDefeats?.ghost_admiral ?? 0) * 45;
      const fleetWins = (progression.fleet?.battlesWon ?? 0) * 35;
      const fortCaptures = (progression.fleet?.fortressesCaptured ?? 0) * 55;
      return sunk + boarded + bounties + admiral + wars + ghost + fleetWins + fortCaptures;
    }
    case 'trader': {
      const deals = soc.profile.tradeDealsCompleted * 18;
      const routes = soc.discoveredRoutes.length * 28;
      const seaTrades = lb.merchantTrades * 22;
      const festivals = (lw?.claimedFestivalCycles?.length ?? 0) * 25;
      return deals + routes + seaTrades + festivals;
    }
    case 'treasure_hunter': {
      const chests = progression.stats.treasuresFound * 22;
      const uwRelics = f.collectedUnderwaterRelicIds.length * 32;
      const wrecks = lb.discoveredShipwrecks * 25;
      const mapsDone = progression.maps.filter((mp) => mp.completed).length * 30;
      const collectibles = lb.collectiblesFound.length * 16;
      const abyssSalvage = (progression.abyss?.collectedSalvageIds?.length ?? 0) * 26;
      return chests + uwRelics + wrecks + mapsDone + collectibles + abyssSalvage;
    }
    case 'monster_hunter': {
      const wildlife = (m?.observedWildlife?.length ?? 0) * 18;
      const reefDefeats =
        (lb.defeatedEnemies.reef_shark ?? 0) * 22 +
        (lb.defeatedEnemies.moray_eel ?? 0) * 22 +
        (lb.defeatedEnemies.verdant_guardian ?? 0) * 40;
      const serpent = progression.stats.serpentDefeated ? 65 : 0;
      const guardian = f.abyssalGuardianDefeated ? 75 : 0;
      const leviathan = (lw?.bossDefeats?.leviathan ?? 0) * 90;
      const warden = (m?.wardenDefeatedCount ?? 0) * 85;
      const abyssSpecies = Object.keys(progression.abyss?.marineJournal ?? {}).length * 14;
      const abyssBosses =
        ((progression.abyss?.defeatedBossCounts?.hollow_maw ?? 0) > 0 ? 75 : 0) +
        ((progression.abyss?.defeatedBossCounts?.leviathans_heir ?? 0) > 0 ? 85 : 0) +
        ((progression.abyss?.defeatedBossCounts?.abyssal_warden ?? 0) > 0 ? 95 : 0);
      return wildlife + reefDefeats + serpent + guardian + leviathan + warden + abyssSpecies + abyssBosses;
    }
  }
}

export function evaluateMasteryPath(
  progression: ProgressionState,
  pathId: MasteryPathId,
): MasteryPathProgress {
  const spec = MASTERY_PATHS[pathId];
  const points = computeMasteryPoints(progression, pathId);
  let rank = 1;
  for (let i = 0; i < spec.thresholds.length; i++) {
    if (points >= spec.thresholds[i]) rank = i + 1;
  }
  const maxRank = spec.thresholds.length;
  const nextRankPoints = rank < maxRank ? spec.thresholds[rank] : null;
  const currFloor = spec.thresholds[rank - 1];
  const progressPct =
    nextRankPoints === null
      ? 100
      : Math.max(0, Math.min(100, Math.round(((points - currFloor) / Math.max(1, nextRankPoints - currFloor)) * 100)));

  const claimedRanks = progression.endgame?.claimedMasteryRanks?.[pathId] ?? [];
  const nextClaimable = spec.rankRewards.find((r) => r.rank <= rank && !claimedRanks.includes(r.rank));
  const nextLocked = spec.rankRewards.find((r) => r.rank > rank);
  const nextRewardText = nextClaimable
    ? `READY: Rank ${nextClaimable.rank} — ${nextClaimable.note}`
    : nextLocked
      ? `Rank ${nextLocked.rank}: ${nextLocked.note}`
      : 'All Mastery Ranks Claimed!';

  return {
    id: pathId,
    name: spec.name,
    tagline: spec.tagline,
    points,
    rank,
    maxRank,
    nextRankPoints,
    progressPct,
    claimedRanks,
    nextRewardText,
    unlocksTitleId: spec.unlocksTitleId,
  };
}

export function claimMasteryRankReward(
  progression: ProgressionState,
  pathId: MasteryPathId,
  rank: number,
): { claimed: boolean; rewardGold: number; rewardXp: number; message: string } {
  const spec = MASTERY_PATHS[pathId];
  const progress = evaluateMasteryPath(progression, pathId);
  if (rank > progress.rank) {
    return {
      claimed: false,
      rewardGold: 0,
      rewardXp: 0,
      message: `Reach ${spec.name} Rank ${rank} first.`,
    };
  }
  const reward = spec.rankRewards.find((r) => r.rank === rank);
  if (!reward) {
    return { claimed: false, rewardGold: 0, rewardXp: 0, message: 'No reward for that rank.' };
  }
  const claimedList = progression.endgame.claimedMasteryRanks[pathId];
  if (claimedList.includes(rank)) {
    return { claimed: false, rewardGold: 0, rewardXp: 0, message: 'Reward already claimed.' };
  }

  claimedList.push(rank);
  progression.gold += reward.gold;
  progression.xp += reward.xp;
  progression.society.profile.totalGoldEarned += reward.gold;
  if (reward.unlockCosmetic && !progression.upgrades.ownedIds.includes(reward.unlockCosmetic)) {
    progression.upgrades.ownedIds.push(reward.unlockCosmetic);
  }
  evaluateCaptainTitleUnlocks(progression);

  return {
    claimed: true,
    rewardGold: reward.gold,
    rewardXp: reward.xp,
    message: `${spec.name} Rank ${rank} claimed! +${reward.gold} Gold, +${reward.xp} XP.`,
  };
}

/* ======================== 3. ENDGAME LEGENDS TRIALS (5 TRIALS) ======================== */

export interface LegendsTrialSpec {
  id: LegendsTrialId;
  code: string;
  title: string;
  subtitle: string;
  difficulty: 'Veteran' | 'Master' | 'Legendary';
  minLevel: number;
  entryRequirementText: string;
  destinationLabel: string;
  destX: number;
  destZ: number;
  mechanicsNote: string;
  objectives: Array<{ id: string; label: string }>;
  goldTargetSec: number;
  silverTargetSec: number;
  rewardGold: number;
  rewardXp: number;
  prestigeReward: string;
}

export const LEGENDS_TRIALS: Record<LegendsTrialId, LegendsTrialSpec> = {
  trial_storm_century: {
    id: 'trial_storm_century',
    code: 'TRIAL A',
    title: 'Storm of the Century',
    subtitle: 'Extreme Navigation & Squall Survival',
    difficulty: 'Veteran',
    minLevel: 2,
    entryRequirementText: 'Captain Lv.2+ (Stormglass Barometer or Wayfarer recommended)',
    destinationLabel: 'Stormglass Island & Northern Maelstrom',
    destX: 410,
    destZ: 880,
    mechanicsNote: 'Fierce electrical squalls, Rogue Currents, and Maelstrom tangential steering—pure seamanship test.',
    objectives: [
      { id: 'enter_squall', label: 'Sail through the Stormglass Lightning Squall' },
      { id: 'relight_or_survey_beacon', label: 'Inspect or Activate the Stormglass Lighthouse' },
      { id: 'clear_maelstrom', label: 'Navigate past The Meridian Maelstrom (55, 1045) without sinking' },
    ],
    goldTargetSec: 180,
    silverTargetSec: 300,
    rewardGold: 680,
    rewardXp: 520,
    prestigeReward: 'Storm-Tempered Trial Record + 680g',
  },
  trial_last_armada: {
    id: 'trial_last_armada',
    code: 'TRIAL B',
    title: 'The Last Armada',
    subtitle: 'Escalating Naval Fleet Gauntlet',
    difficulty: 'Master',
    minLevel: 3,
    entryRequirementText: 'Captain Lv.3+ & Brigantine/Galleon/Legendary Hull recommended',
    destinationLabel: 'Western War Lanes (-140, 210)',
    destX: -140,
    destZ: 210,
    mechanicsNote: 'Tactical broadside duel against coordinated warships—use Chain Shot to cripple sails and Incendiary Shot to break formations.',
    objectives: [
      { id: 'sink_armada_1', label: 'Defeat 1st Warship in Naval Combat' },
      { id: 'sink_armada_2', label: 'Defeat 2nd Warship or Board an Enemy Deck' },
    ],
    goldTargetSec: 210,
    silverTargetSec: 340,
    rewardGold: 820,
    rewardXp: 640,
    prestigeReward: 'Armada Breaker Trial Record + 820g',
  },
  trial_abyssal_descent: {
    id: 'trial_abyssal_descent',
    code: 'TRIAL C',
    title: 'Abyssal Descent',
    subtitle: 'Deep-Sea Pressure & Underwater Relic Recovery',
    difficulty: 'Master',
    minLevel: 2,
    entryRequirementText: 'Captain Lv.2+ & Diving Gear / Deckside Diving Bell',
    destinationLabel: 'The Sunken Frontier (255, 1080)',
    destX: 255,
    destZ: 1080,
    mechanicsNote: 'Manage deep-trench oxygen, compressed air canisters, and territorial Abyssal Stalkers beneath 20m depth.',
    objectives: [
      { id: 'dive_sunken', label: 'Dive into The Sunken Kingdom or Sunken Frontier' },
      { id: 'recover_deep_relic', label: 'Recover a Submerged Relic or Chart an Astrolabe Site' },
    ],
    goldTargetSec: 190,
    silverTargetSec: 320,
    rewardGold: 760,
    rewardXp: 580,
    prestigeReward: 'Abyssal Diver Trial Record + 760g',
  },
  trial_golden_fortress: {
    id: 'trial_golden_fortress',
    code: 'TRIAL D',
    title: 'The Golden Fortress',
    subtitle: 'Ancient Puzzle Vault & Ruin Guardians',
    difficulty: 'Master',
    minLevel: 3,
    entryRequirementText: 'Captain Lv.3+ & Cutlass/Pistol Ready',
    destinationLabel: 'Verdant Ruins / Last Horizon Observatory',
    destX: -45,
    destZ: 1190,
    mechanicsNote: 'Combines environmental alignment puzzles with ruin guardian combat and fortified treasure vaults.',
    objectives: [
      { id: 'solve_ruin_puzzle', label: 'Align Rune Obelisks (Verdant) or Celestial Rings (Last Horizon)' },
      { id: 'claim_vault_treasure', label: 'Unearth a Treasure Hoard or Vault Site' },
    ],
    goldTargetSec: 220,
    silverTargetSec: 360,
    rewardGold: 840,
    rewardXp: 650,
    prestigeReward: 'Vault Sovereign Trial Record + 840g',
  },
  trial_hunt_legends: {
    id: 'trial_hunt_legends',
    code: 'TRIAL E',
    title: 'The Hunt of Legends',
    subtitle: 'Apex World Boss Showdown',
    difficulty: 'Legendary',
    minLevel: 4,
    entryRequirementText: 'Captain Lv.4+ (Strong Hull & Heavy Cannon Shot recommended)',
    destinationLabel: 'Northern Abyssal Waters (165, 345)',
    destX: 165,
    destZ: 345,
    mechanicsNote: 'Track and defeat The Leviathan, The Meridian Warden, or The Abyssal Guardian using weak-point timing and wave telegraphs.',
    objectives: [
      { id: 'engage_apex_boss', label: 'Engage an Apex Boss (Leviathan, Meridian Warden, or Abyssal Guardian)' },
      { id: 'slay_apex_boss', label: 'Vanquish the Apex Boss in Combat' },
    ],
    goldTargetSec: 240,
    silverTargetSec: 390,
    rewardGold: 1100,
    rewardXp: 850,
    prestigeReward: 'Apex Slayer Trial Record + Legend of the Seas Progress',
  },
};

export const LEGENDS_TRIAL_ORDER: LegendsTrialId[] = [
  'trial_storm_century',
  'trial_last_armada',
  'trial_abyssal_descent',
  'trial_golden_fortress',
  'trial_hunt_legends',
];

export function createInitialTrials(): Record<LegendsTrialId, LegendsTrialProgress> {
  const out = {} as Record<LegendsTrialId, LegendsTrialProgress>;
  for (const id of LEGENDS_TRIAL_ORDER) {
    out[id] = {
      id,
      active: false,
      completions: 0,
      bestTier: 'None',
      bestTimeSec: null,
      objectivesDone: [],
      startedAtSec: 0,
    };
  }
  return out;
}

export function startLegendsTrial(
  progression: ProgressionState,
  trialId: LegendsTrialId,
  elapsedSec: number,
): { ok: boolean; message: string } {
  const spec = LEGENDS_TRIALS[trialId];
  if (progression.level < spec.minLevel) {
    return {
      ok: false,
      message: `${spec.title} requires Captain Level ${spec.minLevel} (currently Lv.${progression.level}).`,
    };
  }
  for (const id of LEGENDS_TRIAL_ORDER) {
    progression.endgame.trials[id].active = id === trialId;
  }
  const t = progression.endgame.trials[trialId];
  t.objectivesDone = [];
  t.startedAtSec = Math.max(0, Math.round(elapsedSec));
  progression.endgame.activeTrialId = trialId;
  return {
    ok: true,
    message: `${spec.code} Started: ${spec.title}! Sail toward ${spec.destinationLabel}.`,
  };
}

const TIER_RANK: Record<TrialPerformanceTier, number> = {
  None: 0,
  Bronze: 1,
  Silver: 2,
  Gold: 3,
};

export function progressLegendsTrialObjective(
  progression: ProgressionState,
  trialId: LegendsTrialId,
  objectiveId: string,
  elapsedSec: number,
): {
  progressedNow: boolean;
  completedTrialNow: boolean;
  tierEarned: TrialPerformanceTier;
  rewardGold: number;
  rewardXp: number;
} {
  const spec = LEGENDS_TRIALS[trialId];
  const t = progression.endgame.trials[trialId];
  if (!t || !t.active) {
    return { progressedNow: false, completedTrialNow: false, tierEarned: 'None', rewardGold: 0, rewardXp: 0 };
  }
  if (!spec.objectives.some((o) => o.id === objectiveId) || t.objectivesDone.includes(objectiveId)) {
    return { progressedNow: false, completedTrialNow: false, tierEarned: 'None', rewardGold: 0, rewardXp: 0 };
  }

  t.objectivesDone.push(objectiveId);
  const allDone = spec.objectives.every((o) => t.objectivesDone.includes(o.id));
  if (!allDone) {
    return { progressedNow: true, completedTrialNow: false, tierEarned: 'None', rewardGold: 0, rewardXp: 0 };
  }

  const durationSec = Math.max(10, Math.round(elapsedSec - t.startedAtSec));
  const tierEarned: TrialPerformanceTier =
    durationSec <= spec.goldTargetSec
      ? 'Gold'
      : durationSec <= spec.silverTargetSec
        ? 'Silver'
        : 'Bronze';

  const isFirstClear = t.completions === 0;
  t.completions += 1;
  t.active = false;
  if (progression.endgame.activeTrialId === trialId) {
    progression.endgame.activeTrialId = null;
  }
  if (TIER_RANK[tierEarned] > TIER_RANK[t.bestTier]) {
    t.bestTier = tierEarned;
  }
  if (t.bestTimeSec === null || durationSec < t.bestTimeSec) {
    t.bestTimeSec = durationSec;
  }

  // Full reward on first clear, balanced 40% repeat stipend to prevent farming exploits
  const tierBonus = tierEarned === 'Gold' ? 1.2 : tierEarned === 'Silver' ? 1.1 : 1.0;
  const repeatScale = isFirstClear ? 1.0 : 0.4;
  const rewardGold = Math.round(spec.rewardGold * tierBonus * repeatScale);
  const rewardXp = Math.round(spec.rewardXp * tierBonus * repeatScale);

  progression.gold += rewardGold;
  progression.xp += rewardXp;
  progression.society.profile.totalGoldEarned += rewardGold;
  evaluateCaptainTitleUnlocks(progression);

  return {
    progressedNow: true,
    completedTrialNow: true,
    tierEarned,
    rewardGold,
    rewardXp,
  };
}

/* ======================== 4. SHIP & COMBAT SPECIALIZATIONS ======================== */

export interface ShipSpecializationSpec {
  id: ShipSpecializationId;
  name: string;
  tagline: string;
  pros: string;
  cons: string;
  speedMult: number;
  turnMult: number;
  hullBonusPct: number;
  cannonDamageMult: number;
  cargoBonus: number;
  oxygenBonus: number;
  colorHex: string;
}

export const SHIP_SPECIALIZATIONS: Record<ShipSpecializationId, ShipSpecializationSpec> = {
  balanced: {
    id: 'balanced',
    name: 'Balanced Rigging',
    tagline: 'All-Purpose Pirate Trim',
    pros: 'No drawbacks; reliable across exploration, trade, and skirmishes.',
    cons: 'No specialized pinnacle bonus.',
    speedMult: 1.0,
    turnMult: 1.0,
    hullBonusPct: 0,
    cannonDamageMult: 1.0,
    cargoBonus: 0,
    oxygenBonus: 0,
    colorHex: '#cbd5e1',
  },
  exploration: {
    id: 'exploration',
    name: 'Exploration Build',
    tagline: 'Long-Distance Horizon Rig',
    pros: '+14% Sailing Speed, +12% Turning Agility & sharper horizon scouting.',
    cons: '-8% Broadside Cannon Damage.',
    speedMult: 1.14,
    turnMult: 1.12,
    hullBonusPct: 0,
    cannonDamageMult: 0.92,
    cargoBonus: 2,
    oxygenBonus: 0,
    colorHex: '#38bdf8',
  },
  naval: {
    id: 'naval',
    name: 'Naval Warfare Build',
    tagline: 'Reinforced Broadside Trim',
    pros: '+18% Max Hull Integrity & +14% Cannon Damage.',
    cons: '-8% Top Sailing Speed & -4 Trade Cargo Crates.',
    speedMult: 0.92,
    turnMult: 0.95,
    hullBonusPct: 0.18,
    cannonDamageMult: 1.14,
    cargoBonus: -4,
    oxygenBonus: 0,
    colorHex: '#f87171',
  },
  trading: {
    id: 'trading',
    name: 'Trading Guild Build',
    tagline: 'Deep-Hold Merchant Trim',
    pros: '+14 Commercial Cargo Capacity & +6% Sailing Cruise Stability.',
    cons: '-10% Cannon Damage & -8% Turning Speed.',
    speedMult: 1.06,
    turnMult: 0.92,
    hullBonusPct: 0,
    cannonDamageMult: 0.9,
    cargoBonus: 14,
    oxygenBonus: 0,
    colorHex: '#fbbf24',
  },
  expedition: {
    id: 'expedition',
    name: 'Deep Expedition Build',
    tagline: 'Diving & Frontier Hazard Trim',
    pros: '+45s Underwater Oxygen, +10% Max Hull & -20% Extreme Hazard Hull Wear.',
    cons: '-5% Broadside Cannon Damage.',
    speedMult: 1.03,
    turnMult: 1.0,
    hullBonusPct: 0.1,
    cannonDamageMult: 0.95,
    cargoBonus: 4,
    oxygenBonus: 45,
    colorHex: '#4be3be',
  },
};

export const SHIP_SPEC_ORDER: ShipSpecializationId[] = [
  'balanced',
  'exploration',
  'naval',
  'trading',
  'expedition',
];

export interface CombatSpecializationSpec {
  id: CombatSpecializationId;
  name: string;
  tagline: string;
  perkSummary: string;
  limitNote: string;
  cutlassCooldownMult: number;
  blockMitigationBonus: number;
  pistolReloadMult: number;
  pistolDamageMult: number;
  cannonReloadMult: number;
  cannonWeakPointBonus: number;
  diveSwimBonus: number;
  diveDamageReduction: number;
  colorHex: string;
}

export const COMBAT_SPECIALIZATIONS: Record<CombatSpecializationId, CombatSpecializationSpec> = {
  cutlass: {
    id: 'cutlass',
    name: 'Cutlass Mastery',
    tagline: 'Duellist Chains & Parry Control',
    perkSummary: '18% faster cutlass swing chains & +15% parry damage reduction when blocking.',
    limitNote: 'Melee & boarding focused; does not amplify cannon volleys.',
    cutlassCooldownMult: 0.82,
    blockMitigationBonus: 0.15,
    pistolReloadMult: 1.0,
    pistolDamageMult: 1.0,
    cannonReloadMult: 1.0,
    cannonWeakPointBonus: 0,
    diveSwimBonus: 0,
    diveDamageReduction: 0,
    colorHex: '#f59e0b',
  },
  pistol: {
    id: 'pistol',
    name: 'Pistol Marksman',
    tagline: 'Crisp Aim & Rapid Flintlock',
    perkSummary: '22% faster flintlock reload & +18% precision pistol shot damage.',
    limitNote: 'Limited by flintlock magazine & ammunition stock.',
    cutlassCooldownMult: 1.0,
    blockMitigationBonus: 0,
    pistolReloadMult: 0.78,
    pistolDamageMult: 1.18,
    cannonReloadMult: 1.0,
    cannonWeakPointBonus: 0,
    diveSwimBonus: 0,
    diveDamageReduction: 0,
    colorHex: '#38bdf8',
  },
  cannon: {
    id: 'cannon',
    name: 'Master Gunner',
    tagline: 'Broadside Rhythm & Weak-Point Focus',
    perkSummary: '15% faster cannon reload & +18% bonus damage against exposed boss weak points.',
    limitNote: 'Applies to ship ordnance only; requires line-of-sight broadsides.',
    cutlassCooldownMult: 1.0,
    blockMitigationBonus: 0,
    pistolReloadMult: 1.0,
    pistolDamageMult: 1.0,
    cannonReloadMult: 0.85,
    cannonWeakPointBonus: 0.18,
    diveSwimBonus: 0,
    diveDamageReduction: 0,
    colorHex: '#f87171',
  },
  diving: {
    id: 'diving',
    name: 'Deepwater Combatant',
    tagline: 'Submerged Agility & Predator Defense',
    perkSummary: '+20% underwater swim speed & -25% damage from sharks, eels, and the Abyssal Guardian.',
    limitNote: 'Active underwater; relies on oxygen & diving gear discipline.',
    cutlassCooldownMult: 1.0,
    blockMitigationBonus: 0,
    pistolReloadMult: 1.0,
    pistolDamageMult: 1.0,
    cannonReloadMult: 1.0,
    cannonWeakPointBonus: 0,
    diveSwimBonus: 0.2,
    diveDamageReduction: 0.25,
    colorHex: '#4be3be',
  },
};

export const COMBAT_SPEC_ORDER: CombatSpecializationId[] = [
  'cutlass',
  'pistol',
  'cannon',
  'diving',
];

export function setShipSpecialization(
  progression: ProgressionState,
  specId: ShipSpecializationId,
): { ok: boolean; message: string } {
  if (!(specId in SHIP_SPECIALIZATIONS)) return { ok: false, message: 'Unknown specialization.' };
  progression.endgame.shipSpecialization = specId;
  const spec = SHIP_SPECIALIZATIONS[specId];
  return { ok: true, message: `Ship configured for ${spec.name} (${spec.pros})` };
}

export function setCombatSpecialization(
  progression: ProgressionState,
  specId: CombatSpecializationId,
): { ok: boolean; message: string } {
  if (!(specId in COMBAT_SPECIALIZATIONS)) return { ok: false, message: 'Unknown combat mastery.' };
  progression.endgame.combatSpecialization = specId;
  const spec = COMBAT_SPECIALIZATIONS[specId];
  return { ok: true, message: `Combat stance switched to ${spec.name}.` };
}

/* ======================== 5. BOSS CHALLENGE SYSTEM ======================== */

export interface BossChallengeSpec {
  id: BossChallengeId;
  name: string;
  location: string;
  standardSummary: string;
  mythicVariation: string;
  rewardNote: string;
  challengeGoldBonus: number;
  challengeXpBonus: number;
}

export const BOSS_CHALLENGE_SPECS: Record<BossChallengeId, BossChallengeSpec> = {
  leviathan: {
    id: 'leviathan',
    name: 'The Leviathan',
    location: 'Abyssal Frontier Waters (165, 345)',
    standardSummary: '4-phase titan with circling, Tentacle Surge telegraphs, and exposed dorsal crystal weak points.',
    mythicVariation: 'Mythic Tide: 30% faster surge cadence, shifting storm squalls, and tighter exposed weak-point windows (+35% prestige payout).',
    rewardNote: 'Unlocks Mythic Leviathan Record & +420g first-clear bonus',
    challengeGoldBonus: 420,
    challengeXpBonus: 320,
  },
  ghost_admiral: {
    id: 'ghost_admiral',
    name: 'The Ghost Admiral (Sovereign Doom / Phantom Galleon)',
    location: 'Outer Western War Lanes & Mist Corridor',
    standardSummary: '3-phase flagship battle escalating from heavy broadsides to incendiary flanking and Phase 3 boarding.',
    mythicVariation: 'Mythic Tide: Aggressive flanking maneuvers, faster incendiary volleys, and tighter boarding window (+380g first-clear bonus).',
    rewardNote: 'Unlocks Mythic Armada Record & +380g first-clear bonus',
    challengeGoldBonus: 380,
    challengeXpBonus: 290,
  },
  abyssal_guardian: {
    id: 'abyssal_guardian',
    name: 'The Abyssal Guardian',
    location: 'The Deep Trench (335, 530)',
    standardSummary: 'Underwater stone-and-coral colossus with telegraphed charge & radial shockwave bursts.',
    mythicVariation: 'Mythic Tide: Rapid double-shockwave phases, deeper oxygen pressure, and heightened trench currents (+400g first-clear bonus).',
    rewardNote: 'Unlocks Mythic Trench Record & +400g first-clear bonus',
    challengeGoldBonus: 400,
    challengeXpBonus: 310,
  },
};

export const BOSS_CHALLENGE_ORDER: BossChallengeId[] = [
  'leviathan',
  'ghost_admiral',
  'abyssal_guardian',
];

export function createInitialBossRecords(): Record<BossChallengeId, BossChallengeRecord> {
  const out = {} as Record<BossChallengeId, BossChallengeRecord>;
  for (const id of BOSS_CHALLENGE_ORDER) {
    out[id] = {
      id,
      challengeModeEnabled: false,
      victories: 0,
      challengeVictories: 0,
      fastestSeconds: null,
      bestGrade: 'None',
      lastDifficulty: 'Standard',
      rewardClaimed: false,
    };
  }
  return out;
}

export function toggleBossChallengeMode(
  progression: ProgressionState,
  bossId: BossChallengeId,
): { enabled: boolean; message: string } {
  const rec = progression.endgame.bossRecords[bossId];
  rec.challengeModeEnabled = !rec.challengeModeEnabled;
  const spec = BOSS_CHALLENGE_SPECS[bossId];
  return {
    enabled: rec.challengeModeEnabled,
    message: rec.challengeModeEnabled
      ? `Mythic Tide Challenge armed for ${spec.name}!`
      : `${spec.name} returned to Standard difficulty.`,
  };
}

const GRADE_RANK: Record<BossGrade, number> = { None: 0, B: 1, A: 2, S: 3 };

export function recordBossVictory(
  progression: ProgressionState,
  bossId: BossChallengeId,
  durationSec: number,
  playerHullRatio: number,
): {
  grade: BossGrade;
  wasChallengeMode: boolean;
  bonusGold: number;
  bonusXp: number;
} {
  const rec = progression.endgame.bossRecords[bossId];
  const spec = BOSS_CHALLENGE_SPECS[bossId];
  const safeDur = Math.max(8, Math.round(durationSec));
  const wasChallengeMode = rec.challengeModeEnabled;

  rec.victories += 1;
  if (wasChallengeMode) rec.challengeVictories += 1;
  rec.lastDifficulty = wasChallengeMode ? 'Mythic Tide' : 'Standard';

  if (rec.fastestSeconds === null || safeDur < rec.fastestSeconds) {
    rec.fastestSeconds = safeDur;
  }

  const grade: BossGrade =
    safeDur <= 95 && playerHullRatio >= 0.55
      ? 'S'
      : safeDur <= 165
        ? 'A'
        : 'B';
  if (GRADE_RANK[grade] > GRADE_RANK[rec.bestGrade]) {
    rec.bestGrade = grade;
  }

  let bonusGold = 0;
  let bonusXp = 0;
  if (wasChallengeMode && !rec.rewardClaimed) {
    rec.rewardClaimed = true;
    bonusGold = spec.challengeGoldBonus;
    bonusXp = spec.challengeXpBonus;
    progression.gold += bonusGold;
    progression.xp += bonusXp;
    progression.society.profile.totalGoldEarned += bonusGold;
  }

  // Advance weekly boss repeatable cleanly
  advanceRepeatableProgress(progression, 'weekly_abyssal_cull', 1);
  evaluateCaptainTitleUnlocks(progression);

  return { grade, wasChallengeMode, bonusGold, bonusXp };
}

/* ======================== 6. REPEATABLE ACTIVITIES (LOCAL SAVED CALENDAR) ======================== */

export interface RepeatableActivitySpec {
  id: RepeatableActivityId;
  cadence: 'Daily' | 'Weekly';
  title: string;
  description: string;
  target: number;
  rewardGold: number;
  rewardXp: number;
}

export const REPEATABLE_ACTIVITIES: Record<RepeatableActivityId, RepeatableActivitySpec> = {
  daily_horizon_run: {
    id: 'daily_horizon_run',
    cadence: 'Daily',
    title: 'Daily Voyage: Horizon Scout',
    description: 'Discover an island, hidden landmark, shipwreck, or world event during the current world day.',
    target: 1,
    rewardGold: 160,
    rewardXp: 130,
  },
  daily_corsair_bounty: {
    id: 'daily_corsair_bounty',
    cadence: 'Daily',
    title: 'Daily Naval Contract: Sea Patrol',
    description: 'Sink a hostile warship or defeat 3 skeleton pirates on coastal raids.',
    target: 1,
    rewardGold: 185,
    rewardXp: 145,
  },
  daily_guild_shipment: {
    id: 'daily_guild_shipment',
    cadence: 'Daily',
    title: 'Daily Trade Order: Port Ledger',
    description: 'Complete a port cargo trade or participate in a Harbor Festival.',
    target: 1,
    rewardGold: 150,
    rewardXp: 120,
  },
  weekly_meridian_expedition: {
    id: 'weekly_meridian_expedition',
    cadence: 'Weekly',
    title: 'Seasonal Expedition: Frontier Survey',
    description: 'Complete 2 world events, hidden site discoveries, or Far Meridian objectives this season.',
    target: 2,
    rewardGold: 420,
    rewardXp: 320,
  },
  weekly_abyssal_cull: {
    id: 'weekly_abyssal_cull',
    cadence: 'Weekly',
    title: 'Seasonal Boss Contract: Apex Hunt',
    description: 'Defeat any World Boss or Fleet Commander (Leviathan, Dread Admiral, Abyssal Guardian, or Meridian Warden).',
    target: 1,
    rewardGold: 520,
    rewardXp: 380,
  },
  weekly_relic_collection: {
    id: 'weekly_relic_collection',
    cadence: 'Weekly',
    title: 'Seasonal Treasure Set: Collector’s Ledger',
    description: 'Recover 2 buried treasure chests or submerged relics across any region.',
    target: 2,
    rewardGold: 440,
    rewardXp: 340,
  },
};

export const REPEATABLE_ORDER: RepeatableActivityId[] = [
  'daily_horizon_run',
  'daily_corsair_bounty',
  'daily_guild_shipment',
  'weekly_meridian_expedition',
  'weekly_abyssal_cull',
  'weekly_relic_collection',
];

export function getCycleKeyForCadence(worldDay: number, cadence: 'Daily' | 'Weekly'): string {
  const safeDay = Math.max(1, Math.floor(worldDay));
  if (cadence === 'Daily') return `day-${safeDay}`;
  const weekNum = Math.floor((safeDay - 1) / 4) + 1;
  return `season-${weekNum}`;
}

export function createInitialRepeatables(worldDay = 1): Record<RepeatableActivityId, RepeatableActivityState> {
  const out = {} as Record<RepeatableActivityId, RepeatableActivityState>;
  for (const id of REPEATABLE_ORDER) {
    const spec = REPEATABLE_ACTIVITIES[id];
    out[id] = {
      id,
      cadence: spec.cadence,
      cycleKey: getCycleKeyForCadence(worldDay, spec.cadence),
      progress: 0,
      target: spec.target,
      claimed: false,
    };
  }
  return out;
}

/** Rotate expired Daily/Weekly cycles cleanly based on saved local worldDay */
export function syncRepeatableCycles(progression: ProgressionState): void {
  const worldDay = progression.livingWorld?.worldDay ?? 1;
  for (const id of REPEATABLE_ORDER) {
    const spec = REPEATABLE_ACTIVITIES[id];
    const expectedKey = getCycleKeyForCadence(worldDay, spec.cadence);
    const cur = progression.endgame.repeatables[id];
    if (!cur || cur.cycleKey !== expectedKey) {
      progression.endgame.repeatables[id] = {
        id,
        cadence: spec.cadence,
        cycleKey: expectedKey,
        progress: 0,
        target: spec.target,
        claimed: false,
      };
    }
  }
}

export function advanceRepeatableProgress(
  progression: ProgressionState,
  activityId: RepeatableActivityId,
  amount = 1,
): boolean {
  syncRepeatableCycles(progression);
  const state = progression.endgame.repeatables[activityId];
  if (!state || state.claimed || state.progress >= state.target) return false;
  state.progress = Math.min(state.target, state.progress + Math.max(1, Math.floor(amount)));
  return state.progress >= state.target;
}

export function claimRepeatableReward(
  progression: ProgressionState,
  activityId: RepeatableActivityId,
): { claimed: boolean; rewardGold: number; rewardXp: number; message: string } {
  syncRepeatableCycles(progression);
  const spec = REPEATABLE_ACTIVITIES[activityId];
  const state = progression.endgame.repeatables[activityId];
  if (!state) return { claimed: false, rewardGold: 0, rewardXp: 0, message: 'Unknown contract.' };
  if (state.claimed) {
    return {
      claimed: false,
      rewardGold: 0,
      rewardXp: 0,
      message: `${spec.title} already claimed for ${state.cycleKey}.`,
    };
  }
  if (state.progress < state.target) {
    return {
      claimed: false,
      rewardGold: 0,
      rewardXp: 0,
      message: `Progress ${state.progress}/${state.target} — complete the objective first.`,
    };
  }

  state.claimed = true;
  progression.gold += spec.rewardGold;
  progression.xp += spec.rewardXp;
  progression.society.profile.totalGoldEarned += spec.rewardGold;
  return {
    claimed: true,
    rewardGold: spec.rewardGold,
    rewardXp: spec.rewardXp,
    message: `${spec.title} claimed! +${spec.rewardGold} Gold & +${spec.rewardXp} XP.`,
  };
}

/* ======================== 7. CATEGORIZED ACHIEVEMENTS & TITLES ======================== */

export const ACHIEVEMENT_CATEGORIES: Record<AchievementId, AchievementCategory> = {
  first_horizon: 'Exploration',
  wreck_diver: 'Treasure',
  ghost_hunter: 'Combat',
  master_explorer: 'Exploration',
  merchant_friend: 'Economy',
  storm_survivor: 'Exploration',
  monster_slayer: 'Combat',
  sea_legend: 'Story',
  fleet_breaker: 'Combat',
  master_boarder: 'Combat',
  dread_admiral_bane: 'Combat',
  the_treasure_seeker: 'Treasure',
  the_naval_commander: 'Combat',
  the_merchant_captain: 'Economy',
  the_sea_legend: 'Endgame',
  the_outlaw: 'Combat',
  frontier_voyager: 'Exploration',
  crownfall_citizen: 'Exploration',
  deep_diver: 'Exploration',
  sunken_scholar: 'Exploration',
  abyssal_vanquisher: 'Endgame',
  ashen_prospector: 'Economy',
  far_meridian_pioneer: 'Exploration',
  lighthouse_rekindled: 'Story',
  observatory_master: 'Endgame',
  legendary_fleet_captain: 'Mastery',
  fleet_commodore: 'Mastery',
  fortress_breaker: 'Combat',
  blockade_runner: 'Combat',
  seven_seas_victor: 'Endgame',
  abyss_cartographer: 'Exploration',
  abyssal_salvager: 'Treasure',
  cathedral_keeper: 'Endgame',
  seven_seas_envoy: 'Story',
  treaty_architect: 'Economy',
  accord_peacemaker: 'Endgame',
  veil_voyager: 'Exploration',
  star_navigator: 'Mastery',
  tide_walker: 'Exploration',
  last_light_keeper: 'Endgame',
};

export const ACHIEVEMENT_CATEGORY_ORDER: AchievementCategory[] = [
  'Exploration',
  'Combat',
  'Economy',
  'Treasure',
  'Story',
  'Mastery',
  'Endgame',
];

export function evaluateCaptainTitleUnlocks(progression: ProgressionState): CaptainTitleId[] {
  const newlyUnlocked: CaptainTitleId[] = [];
  const unlock = (id: CaptainTitleId) => {
    if (!progression.endgame.unlockedTitles.includes(id)) {
      progression.endgame.unlockedTitles.push(id);
      newlyUnlocked.push(id);
    }
  };

  const exp = evaluateMasteryPath(progression, 'explorer');
  const nav = evaluateMasteryPath(progression, 'naval');
  const trd = evaluateMasteryPath(progression, 'trader');
  const trs = evaluateMasteryPath(progression, 'treasure_hunter');
  const mon = evaluateMasteryPath(progression, 'monster_hunter');

  if (exp.rank >= 3 || progression.discoveredIslands.includes('new_haven')) unlock('title_far_voyager');
  if (nav.rank >= 3 || progression.stats.dreadAdmiralDefeated) unlock('title_iron_admiral');
  if (trd.rank >= 3 || progression.society.profile.tradeDealsCompleted >= 6) unlock('title_golden_merchant');
  if (mon.rank >= 3 || (progression.livingWorld?.bossDefeats?.leviathan ?? 0) >= 1) unlock('title_deepwater_hunter');
  if (trs.rank >= 3 || progression.stats.treasuresFound + progression.frontier.collectedUnderwaterRelicIds.length >= 6) {
    unlock('title_treasure_sovereign');
  }

  const totalMasteryRank = exp.rank + nav.rank + trd.rank + trs.rank + mon.rank;
  const trialsDone = Object.values(progression.endgame.trials).filter((t) => t.completions > 0).length;
  if (trialsDone >= 2 || totalMasteryRank >= 15) {
    unlock('title_legend_seas');
  }
  const fleetState = progression.fleet;
  if (fleetState) {
    const warMissionsDone = Object.values(fleetState.warCampaign ?? {}).filter((m) => m.completed).length;
    if ((fleetState.ships?.length ?? 0) >= 3 || warMissionsDone >= 2) {
      unlock('title_fleet_admiral');
    }
    if ((fleetState.fortressesCaptured ?? 0) >= 1 || (fleetState.blockadesBroken ?? 0) >= 1) {
      unlock('title_siege_breaker');
    }
  }
  const abyssState = progression.abyss;
  if (abyssState) {
    if (
      abyssState.discoveredBiomes.includes('coral_veil') ||
      Object.keys(abyssState.marineJournal).length >= 3
    ) {
      unlock('title_reef_explorer');
    }
    if (
      abyssState.discoveredShipwrecks.length >= 2 ||
      abyssState.collectedSalvageIds.length >= 4
    ) {
      unlock('title_wreck_diver');
    }
    if (
      abyssState.deepestDepthMeters >= 32 ||
      abyssState.discoveredBiomes.includes('blackwater_trench') ||
      abyssState.discoveredBiomes.includes('leviathan_graveyard')
    ) {
      unlock('title_abyss_walker');
    }
    const bossKills =
      (abyssState.defeatedBossCounts.hollow_maw > 0 ? 1 : 0) +
      (abyssState.defeatedBossCounts.leviathans_heir > 0 ? 1 : 0) +
      (abyssState.defeatedBossCounts.abyssal_warden > 0 ? 1 : 0);
    if (bossKills >= 1) {
      unlock('title_guardian_slayer');
    }
    if (abyssState.solvedPuzzleIds.length >= 2 && abyssState.discoveredArchiveIds.length >= 3) {
      unlock('title_keeper_deep');
    }
    const expsDone = Object.values(abyssState.expeditions).filter((e) => e.completed).length;
    if (expsDone >= 6 || bossKills >= 3) {
      unlock('title_legend_beneath_waves');
    }
  }

  const ss = progression.sevenSeas;
  if (ss) {
    if (ss.legacy.treatiesNegotiated >= 3 || ss.accordEndingId === 'the_great_accord') {
      unlock('title_envoy_seven_seas');
    }
    if ((ss.leaderTrust.queen_isolde_vance ?? 0) >= 40 || ss.accordEndingId === 'the_age_of_empires') {
      unlock('title_protector_crownfall');
    }
    if (
      (ss.leaderTrust.councilor_tomas_corvo ?? 0) >= 40 ||
      ss.accordChoices.choice_a_crown_vs_freeports?.optionId === 'defend_free_ports' ||
      ss.accordEndingId === 'the_free_ocean'
    ) {
      unlock('title_friend_free_ports');
    }
    if (
      ss.completedTradeContractIds.length >= 3 ||
      (ss.leaderTrust.arch_factor_helena_vane ?? 0) >= 40
    ) {
      unlock('title_master_golden_routes');
    }
    if (
      ss.resolvedConflictIds.includes('conflict_frostbound_timber_defense') ||
      (ss.leaderTrust.jarl_astrid_halvorsen ?? 0) >= 40
    ) {
      unlock('title_guardian_northern');
    }
    if (
      ss.accordEndingId === 'the_forgotten_peace' ||
      ((ss.leaderTrust.archivist_malakor_vey ?? 0) >= 40 &&
        (ss.leaderTrust.echo_archon_thalassa ?? 0) >= 40)
    ) {
      unlock('title_keeper_sunken_legacy');
    }
    if (
      (ss.discoveredSeas.length >= 7 && ss.accordCompleted) ||
      ss.accordEndingId === 'the_shattered_seas'
    ) {
      unlock('title_sovereign_horizon');
    }
  }

  const veil = progression.veilOfStars;
  if (veil) {
    if (veil.discoveredConstellations.length >= 4) {
      unlock('title_star_navigator');
    }
    if (veil.discoveredHiddenIslands.length >= 4) {
      unlock('title_explorer_horizon');
    }
    if (veil.exploredTidalCaveIds.length >= 2 || veil.tidalGuardianDefeatedCount >= 1) {
      unlock('title_master_tides');
    }
    if (veil.endingChoice !== null || veil.completedChapters.includes(6)) {
      unlock('title_keeper_last_chart');
    }
    if (veil.recoveredChartFragmentIds.length >= 2 && veil.restoredLighthouseIds.length >= 2) {
      unlock('title_cartographer_seven_seas');
    }
  }

  return newlyUnlocked;
}

export function equipCaptainTitle(
  progression: ProgressionState,
  titleId: CaptainTitleId,
): { ok: boolean; message: string } {
  evaluateCaptainTitleUnlocks(progression);
  if (!progression.endgame.unlockedTitles.includes(titleId)) {
    return {
      ok: false,
      message: `Locked: ${CAPTAIN_TITLES[titleId].requirementText}`,
    };
  }
  progression.endgame.equippedTitleId = titleId;
  return {
    ok: true,
    message: `Equipped Captain Title: ${CAPTAIN_TITLES[titleId].label}!`,
  };
}

/* ======================== 8. CAPTAIN'S RECOMMENDATIONS (REAL STATE) ======================== */

export function buildCaptainRecommendations(
  progression: ProgressionState,
  currentRegionId: RegionId,
): CaptainRecommendation[] {
  const recs: CaptainRecommendation[] = [];
  const dismissed = new Set(progression.endgame?.dismissedRecommendationIds ?? []);

  // 1. Early onboarding / first voyage
  if (!progression.discoveredIslands.includes('skull_island')) {
    recs.push({
      id: 'rec_first_voyage',
      title: 'Sail Northeast to Skull Island',
      subtitle: 'Complete your First Voyage and unearth your Starter Treasure Chart.',
      category: 'Progression',
      actionHint: 'Board your ship at Tortuga Pier & press Space to weigh anchor.',
    });
  }

  // 2. Claimable New Horizons reward (highest-satisfaction ready payout)
  const nhState = progression.endgame?.newHorizons;
  if (nhState) {
    const readyHorizonId = NEW_HORIZONS_ORDER.find(
      (id) => nhState.activities[id]?.completed && !nhState.activities[id]?.claimed,
    );
    if (readyHorizonId) {
      const hSpec = NEW_HORIZONS_CATALOG[readyHorizonId];
      recs.push({
        id: `rec_claim_horizon_${readyHorizonId}`,
        title: `Claim New Horizons: ${hSpec.title}`,
        subtitle: `Objectives complete! Claim +${hSpec.rewardGold}g and +${hSpec.rewardXp} XP.`,
        category: 'Progression',
        actionHint: 'Open Mastery & Endgame [Y] -> Trials & Expeditions -> New Horizons.',
      });
    }
  }

  // 3. Mastery claimable reward
  for (const pathId of MASTERY_PATH_ORDER) {
    const mp = evaluateMasteryPath(progression, pathId);
    const hasClaim = MASTERY_PATHS[pathId].rankRewards.some(
      (r) => r.rank <= mp.rank && !mp.claimedRanks.includes(r.rank),
    );
    if (hasClaim) {
      recs.push({
        id: `rec_claim_${pathId}`,
        title: `Claim ${mp.name} Rank ${mp.rank} Reward`,
        subtitle: mp.nextRewardText,
        category: 'Mastery',
        actionHint: 'Claim directly in the Captain Mastery tab [Y].',
      });
      break;
    }
  }

  // 4. Affordable ship class or functional upgrade (respects captain level)
  if (
    progression.upgrades.shipClass === 'sloop' &&
    progression.gold >= 920 &&
    progression.level >= 2
  ) {
    recs.push({
      id: 'rec_upgrade_brigantine',
      title: 'Commission an Interceptor Brigantine',
      subtitle: 'You have enough gold (920g) for twin broadsides, +55 Hull, and 2 Equipment Slots.',
      category: 'Ship',
      actionHint: 'Visit Master Shipwright Maren Ironhull (Tortuga) or Orla Frost (New Haven).',
    });
  } else if (
    (progression.upgrades.shipClass === 'sloop' || progression.upgrades.shipClass === 'brigantine') &&
    progression.gold >= 1950 &&
    progression.level >= 3
  ) {
    recs.push({
      id: 'rec_upgrade_galleon',
      title: 'Commission a Sovereign War Galleon',
      subtitle: 'Step up to triple-broadside firepower, +130 Hull, and +6 treasure capacity (1950g).',
      category: 'Ship',
      actionHint: 'Visit any Harbor Shipwright to commission a Galleon.',
    });
  } else if (progression.gold >= 220 && progression.upgrades.sails === 'sails_basic') {
    recs.push({
      id: 'rec_upgrade_sails',
      title: 'Upgrade to Crimson Windcatchers (+18% Speed)',
      subtitle: 'Faster canvas cuts cross-ocean travel time immediately.',
      category: 'Ship',
      actionHint: 'Speak to any Shipyard NPC to outfit your sails.',
    });
  } else if (
    progression.gold >= 280 &&
    progression.level >= 2 &&
    progression.upgrades.hull === 'hull_oak'
  ) {
    recs.push({
      id: 'rec_upgrade_hull',
      title: 'Reinforce Hull with Ironbound Dark Oak (+45 HP)',
      subtitle: 'Extra hull durability makes naval duels and storms far more forgiving.',
      category: 'Ship',
      actionHint: 'Visit any Harbor Shipwright -> Hull Upgrades (280g).',
    });
  } else if (
    progression.gold >= 300 &&
    progression.level >= 2 &&
    progression.upgrades.cannons === 'cannons_iron'
  ) {
    recs.push({
      id: 'rec_upgrade_cannons',
      title: 'Install Polished Bronze Culverins (+25% Damage)',
      subtitle: 'Heavier naval barrels shorten skirmishes against raiders and sea monsters.',
      category: 'Ship',
      actionHint: 'Visit any Harbor Shipwright -> Cannons Upgrades (300g).',
    });
  }

  // 5. Unfinished New Horizons optional activity matching player level
  if (nhState) {
    const nextHorizonId = NEW_HORIZONS_ORDER.find((id) => {
      const act = nhState.activities[id];
      const spec = NEW_HORIZONS_CATALOG[id];
      return act && !act.completed && progression.level >= spec.minLevel;
    });
    if (nextHorizonId) {
      const hSpec = NEW_HORIZONS_CATALOG[nextHorizonId];
      recs.push({
        id: `rec_horizon_${nextHorizonId}`,
        title: `New Horizons: ${hSpec.title}`,
        subtitle: `${hSpec.subtitle} — ${hSpec.rewardGold}g & ${hSpec.rewardXp} XP (${hSpec.regionHint}).`,
        category: 'Discovery',
        actionHint: 'Charter & track in Mastery [Y] -> Trials & Expeditions -> New Horizons.',
      });
    }
  }

  // 6. Uncharted Frontier & Veil of Stars discovery
  if (!progression.discoveredIslands.includes('palm_haven') && progression.discoveredIslands.includes('skull_island')) {
    recs.push({
      id: 'rec_discover_palm_haven',
      title: 'Explore The Shattered Archipelago (East)',
      subtitle: 'Sail east to Palm Haven for profitable trade routes, diving gear, and regional contracts.',
      category: 'Discovery',
      actionHint: 'Open Sea Chart [M] and plot an easterly course past Skull Island.',
    });
  } else if (!progression.discoveredIslands.includes('new_haven') && progression.level >= 2) {
    recs.push({
      id: 'rec_far_meridian',
      title: 'Chart The Far Meridian & New Haven',
      subtitle: 'Sail far north past Misty Island (Z > 650) to reach the northern frontier outpost.',
      category: 'Discovery',
      actionHint: 'Open Sea Chart [M] and switch to the Far Meridian layer.',
    });
  } else if (
    progression.level >= 3 &&
    (progression.veilOfStars?.discoveredHiddenIslands.length ?? 0) < 4
  ) {
    recs.push({
      id: 'rec_veil_of_stars',
      title: 'Navigate Into The Veil of Stars',
      subtitle: `Use constellations and lunar tides to uncover hidden astral islands (${progression.veilOfStars?.discoveredHiddenIslands.length ?? 0}/4 charted).`,
      category: 'Discovery',
      actionHint: 'Open Astral Compass & Star Chart Table [9] to track constellations.',
    });
  }

  // 7. Ship Specialization suggestion if still balanced at Lv.2+
  if (progression.level >= 2 && progression.endgame.shipSpecialization === 'balanced') {
    recs.push({
      id: 'rec_ship_spec',
      title: 'Choose a Ship Specialization Build',
      subtitle: 'Specialize for Exploration, Naval Warfare, Trading, or Deep Expeditions.',
      category: 'Ship',
      actionHint: 'Configure in Mastery & Endgame [Y] -> Ship & Combat Specs.',
    });
  }

  // 8. Endgame Legends Trial for experienced captains
  if (progression.level >= 3 && !progression.endgame.activeTrialId) {
    recs.push({
      id: 'rec_legends_trial',
      title: 'Attempt a Legends Trial',
      subtitle: `Test your mastery in Storm of the Century or The Last Armada (Current Region: ${currentRegionId.replace(/_/g, ' ')}).`,
      category: 'Endgame',
      actionHint: 'Start any eligible trial in Mastery & Endgame [Y].',
    });
  }

  // 9. Always keep one Harbor / Living Ocean tip if list is short
  if (
    recs.length < 4 &&
    !progression.livingWorld.claimedFestivalCycles.includes(progression.livingWorld.festivalCycleId)
  ) {
    recs.push({
      id: 'rec_festival',
      title: 'Celebrate the Active Harbor Festival',
      subtitle: 'Earn bonus gold, faction reputation, and trade perks at Tortuga Pier.',
      category: 'Progression',
      actionHint: 'Open Living Ocean [U] or visit the Lantern Pavilion on Tortuga Pier.',
    });
  }

  return recs.filter((r) => !dismissed.has(r.id)).slice(0, 4);
}

export function buildEndgameHudSummary(
  progression: ProgressionState,
  currentRegionId: RegionId,
): EndgameHudSummary {
  syncRepeatableCycles(progression);
  evaluateCaptainTitleUnlocks(progression);

  const eg = progression.endgame;
  const titleSpec = CAPTAIN_TITLES[eg.equippedTitleId] ?? CAPTAIN_TITLES.title_seafarer;
  const shipSpec = SHIP_SPECIALIZATIONS[eg.shipSpecialization] ?? SHIP_SPECIALIZATIONS.balanced;
  const combatSpec = COMBAT_SPECIALIZATIONS[eg.combatSpecialization] ?? COMBAT_SPECIALIZATIONS.cutlass;

  let totalMasteryRank = 0;
  let claimableMasteryCount = 0;
  for (const pathId of MASTERY_PATH_ORDER) {
    const mp = evaluateMasteryPath(progression, pathId);
    totalMasteryRank += mp.rank;
    for (const r of MASTERY_PATHS[pathId].rankRewards) {
      if (r.rank <= mp.rank && !mp.claimedRanks.includes(r.rank)) {
        claimableMasteryCount += 1;
      }
    }
  }

  let claimableRepeatableCount = 0;
  for (const id of REPEATABLE_ORDER) {
    const rep = eg.repeatables[id];
    if (rep && !rep.claimed && rep.progress >= rep.target) {
      claimableRepeatableCount += 1;
    }
  }

  const activeTrialId = eg.activeTrialId;
  const activeTrialSpec = activeTrialId ? LEGENDS_TRIALS[activeTrialId] : null;
  const activeTrialProg = activeTrialId ? eg.trials[activeTrialId] : null;
  const activeTrialProgressText =
    activeTrialSpec && activeTrialProg
      ? `${activeTrialProg.objectivesDone.length}/${activeTrialSpec.objectives.length} Objectives`
      : null;

  const trialsCompletedCount = LEGENDS_TRIAL_ORDER.filter(
    (id) => (eg.trials[id]?.completions ?? 0) > 0,
  ).length;

  const recs = buildCaptainRecommendations(progression, currentRegionId);
  const nhSummary = getNewHorizonsSummary(eg.newHorizons);

  return {
    equippedTitleLabel: titleSpec.label,
    equippedTitleColor: titleSpec.colorHex,
    shipSpecName: shipSpec.name,
    combatSpecName: combatSpec.name,
    activeTrialId,
    activeTrialTitle: activeTrialSpec?.title ?? null,
    activeTrialProgressText,
    totalMasteryRank,
    maxMasteryRank: MASTERY_PATH_ORDER.length * 5,
    trialsCompletedCount,
    claimableMasteryCount,
    claimableRepeatableCount,
    newHorizonsCompletedCount: nhSummary.completedCount,
    newHorizonsClaimableCount: nhSummary.claimableCount,
    topRecommendation: recs[0] ?? null,
    anyBossChallengeMode: BOSS_CHALLENGE_ORDER.some((id) => eg.bossRecords[id]?.challengeModeEnabled),
  };
}

/* ======================== 9. INITIAL STATE & V1–V22 SAVE MIGRATION ======================== */

export function createInitialEndgameState(worldDay = 1): EndgameState {
  return {
    claimedMasteryRanks: {
      explorer: [],
      naval: [],
      trader: [],
      treasure_hunter: [],
      monster_hunter: [],
    },
    shipSpecialization: 'balanced',
    combatSpecialization: 'cutlass',
    trials: createInitialTrials(),
    activeTrialId: null,
    bossRecords: createInitialBossRecords(),
    repeatables: createInitialRepeatables(worldDay),
    unlockedTitles: ['title_seafarer'],
    equippedTitleId: 'title_seafarer',
    dismissedRecommendationIds: [],
    returningBannerDismissed: false,
    lastSavedAtVersion: 22,
    newHorizons: createInitialNewHorizonsState(),
  };
}

/** Migrate V1–V11 saves safely into V12 EndgameState without losing any prior wealth, ships, or quests */
export function sanitizeEndgameState(raw: unknown, worldDay = 1): EndgameState {
  const base = createInitialEndgameState(worldDay);
  if (!raw || typeof raw !== 'object') return base;
  const src = raw as Partial<EndgameState>;

  const claimedMasteryRanks = { ...base.claimedMasteryRanks };
  if (src.claimedMasteryRanks && typeof src.claimedMasteryRanks === 'object') {
    for (const id of MASTERY_PATH_ORDER) {
      const arr = src.claimedMasteryRanks[id];
      if (Array.isArray(arr)) {
        claimedMasteryRanks[id] = Array.from(
          new Set(arr.filter((n): n is number => typeof n === 'number' && n >= 2 && n <= 5)),
        );
      }
    }
  }

  const shipSpecialization: ShipSpecializationId =
    src.shipSpecialization && src.shipSpecialization in SHIP_SPECIALIZATIONS
      ? src.shipSpecialization
      : 'balanced';

  const combatSpecialization: CombatSpecializationId =
    src.combatSpecialization && src.combatSpecialization in COMBAT_SPECIALIZATIONS
      ? src.combatSpecialization
      : 'cutlass';

  const trials = createInitialTrials();
  if (src.trials && typeof src.trials === 'object') {
    for (const id of LEGENDS_TRIAL_ORDER) {
      const rawT = src.trials[id];
      if (!rawT) continue;
      trials[id].active = Boolean(rawT.active);
      trials[id].completions =
        typeof rawT.completions === 'number' && Number.isFinite(rawT.completions)
          ? Math.max(0, Math.floor(rawT.completions))
          : 0;
      trials[id].bestTier =
        rawT.bestTier && rawT.bestTier in TIER_RANK ? rawT.bestTier : 'None';
      trials[id].bestTimeSec =
        typeof rawT.bestTimeSec === 'number' && Number.isFinite(rawT.bestTimeSec)
          ? Math.max(1, Math.round(rawT.bestTimeSec))
          : null;
      trials[id].objectivesDone = Array.isArray(rawT.objectivesDone)
        ? Array.from(new Set(rawT.objectivesDone.filter((s): s is string => typeof s === 'string')))
        : [];
      trials[id].startedAtSec =
        typeof rawT.startedAtSec === 'number' && Number.isFinite(rawT.startedAtSec)
          ? Math.max(0, Math.round(rawT.startedAtSec))
          : 0;
    }
  }

  const bossRecords = createInitialBossRecords();
  if (src.bossRecords && typeof src.bossRecords === 'object') {
    for (const id of BOSS_CHALLENGE_ORDER) {
      const rawB = src.bossRecords[id];
      if (!rawB) continue;
      bossRecords[id].challengeModeEnabled = Boolean(rawB.challengeModeEnabled);
      bossRecords[id].victories =
        typeof rawB.victories === 'number' && Number.isFinite(rawB.victories)
          ? Math.max(0, Math.floor(rawB.victories))
          : 0;
      bossRecords[id].challengeVictories =
        typeof rawB.challengeVictories === 'number' && Number.isFinite(rawB.challengeVictories)
          ? Math.max(0, Math.floor(rawB.challengeVictories))
          : 0;
      bossRecords[id].fastestSeconds =
        typeof rawB.fastestSeconds === 'number' && Number.isFinite(rawB.fastestSeconds)
          ? Math.max(1, Math.round(rawB.fastestSeconds))
          : null;
      bossRecords[id].bestGrade =
        rawB.bestGrade && rawB.bestGrade in GRADE_RANK ? rawB.bestGrade : 'None';
      bossRecords[id].lastDifficulty =
        rawB.lastDifficulty === 'Mythic Tide' ? 'Mythic Tide' : 'Standard';
      bossRecords[id].rewardClaimed = Boolean(rawB.rewardClaimed);
    }
  }

  const repeatables = createInitialRepeatables(worldDay);
  if (src.repeatables && typeof src.repeatables === 'object') {
    for (const id of REPEATABLE_ORDER) {
      const rawR = src.repeatables[id];
      const spec = REPEATABLE_ACTIVITIES[id];
      if (!rawR) continue;
      const expectedKey = getCycleKeyForCadence(worldDay, spec.cadence);
      if (rawR.cycleKey === expectedKey) {
        repeatables[id] = {
          id,
          cadence: spec.cadence,
          cycleKey: expectedKey,
          progress:
            typeof rawR.progress === 'number' && Number.isFinite(rawR.progress)
              ? Math.max(0, Math.min(spec.target, Math.floor(rawR.progress)))
              : 0,
          target: spec.target,
          claimed: Boolean(rawR.claimed),
        };
      }
    }
  }

  const unlockedTitles: CaptainTitleId[] = Array.isArray(src.unlockedTitles)
    ? Array.from(
        new Set(
          src.unlockedTitles.filter(
            (id): id is CaptainTitleId => typeof id === 'string' && id in CAPTAIN_TITLES,
          ),
        ),
      )
    : ['title_seafarer'];
  if (!unlockedTitles.includes('title_seafarer')) unlockedTitles.unshift('title_seafarer');

  const equippedTitleId: CaptainTitleId =
    src.equippedTitleId && unlockedTitles.includes(src.equippedTitleId)
      ? src.equippedTitleId
      : 'title_seafarer';

  const activeTrialId =
    src.activeTrialId && LEGENDS_TRIAL_ORDER.includes(src.activeTrialId)
      ? src.activeTrialId
      : null;

  const dismissedRecommendationIds = Array.isArray(src.dismissedRecommendationIds)
    ? Array.from(new Set(src.dismissedRecommendationIds.filter((s): s is string => typeof s === 'string')))
    : [];

  return {
    claimedMasteryRanks,
    shipSpecialization,
    combatSpecialization,
    trials,
    activeTrialId,
    bossRecords,
    repeatables,
    unlockedTitles,
    equippedTitleId,
    dismissedRecommendationIds,
    returningBannerDismissed: Boolean(src.returningBannerDismissed),
    lastSavedAtVersion: 22,
    newHorizons: sanitizeNewHorizonsState(src.newHorizons),
  };
}
