import type { AchievementId, ShipClassId } from '../game/types';

/* ======================== CAPTAIN IDENTITY & PROFILES ======================== */

export type ProfileVisibility = 'public' | 'friends_only' | 'private';
export type SocialPermissionScope = 'everyone' | 'friends_only' | 'nobody';
export type PresenceStatus = 'offline' | 'online' | 'in_session' | 'in_crew';

export type CaptainPortraitId =
  | 'corsair'
  | 'navigator'
  | 'quartermaster'
  | 'admiral'
  | 'mystic'
  | 'buccaneer';

export type CaptainEmblemId =
  | 'compass_rose'
  | 'crossed_cutlasses'
  | 'golden_kraken'
  | 'iron_anchor'
  | 'leviathan_crest'
  | 'merchant_scales'
  | 'abyssal_lantern'
  | 'assembly_seal';

export interface CaptainPrivacySettings {
  profileVisibility: ProfileVisibility;
  showOnlineStatus: boolean;
  dmPermission: SocialPermissionScope;
  invitePermission: SocialPermissionScope;
  showFriendsList: boolean;
}

export interface CaptainStatsSnapshot {
  totalXp: number;
  totalGoldEarned: number;
  voyagesCompleted: number;
  islandsDiscovered: number;
  treasureRecovered: number;
  navalBattlesWon: number;
  bossesDefeated: number;
  tradesCompleted: number;
  explorationMastery: number;
  navalMastery: number;
  tradingMastery: number;
}

export interface CaptainProfileExtras {
  captainTitle: string;
  portraitId: CaptainPortraitId;
  emblemId: CaptainEmblemId;
  preferredShipClass: ShipClassId;
  featuredAchievements: AchievementId[];
  bio: string;
  privacy: CaptainPrivacySettings;
  stats: CaptainStatsSnapshot;
  unlockedCommunityRewards: string[];
}

export interface CaptainProfileView {
  playerId: string;
  username: string;
  captainName: string;
  isGuest: boolean;
  level: number;
  captainTitle: string;
  portraitId: CaptainPortraitId;
  emblemId: CaptainEmblemId;
  preferredShipClass: ShipClassId;
  bio: string;
  guildId: string | null;
  guildName: string | null;
  guildTag: string | null;
  guildRank: GuildRank | null;
  presence: PresenceStatus;
  visibilityScope: 'self' | 'public' | 'friends_only' | 'private';
  privacy?: CaptainPrivacySettings;
  stats: CaptainStatsSnapshot | null;
  achievements: AchievementId[];
  featuredAchievements: AchievementId[];
  unlockedCommunityRewards: string[];
  createdAt: number;
}

export const CAPTAIN_PORTRAITS: Array<{ id: CaptainPortraitId; label: string; accent: string; glyph: string }> = [
  { id: 'corsair', label: 'Crimson Corsair', accent: '#d97757', glyph: 'CR' },
  { id: 'navigator', label: 'Starlight Navigator', accent: '#38bdf8', glyph: 'NV' },
  { id: 'quartermaster', label: 'Harbor Quartermaster', accent: '#eab308', glyph: 'QM' },
  { id: 'admiral', label: 'Fleet Admiral', accent: '#c084fc', glyph: 'AD' },
  { id: 'mystic', label: 'Abyssal Mystic', accent: '#2dd4bf', glyph: 'MY' },
  { id: 'buccaneer', label: 'Iron Buccaneer', accent: '#f97316', glyph: 'BC' },
];

export const CAPTAIN_EMBLEMS: Array<{ id: CaptainEmblemId; label: string; symbol: string }> = [
  { id: 'compass_rose', label: 'Compass Rose', symbol: '✦' },
  { id: 'crossed_cutlasses', label: 'Crossed Cutlasses', symbol: '⚔' },
  { id: 'golden_kraken', label: 'Golden Kraken', symbol: '◈' },
  { id: 'iron_anchor', label: 'Iron Anchor', symbol: '⚓' },
  { id: 'leviathan_crest', label: 'Leviathan Crest', symbol: '❖' },
  { id: 'merchant_scales', label: 'Merchant Scales', symbol: '⚖' },
  { id: 'abyssal_lantern', label: 'Abyssal Lantern', symbol: '✹' },
  { id: 'assembly_seal', label: 'Assembly Seal', symbol: '✪' },
];

export const DEFAULT_PRIVACY_SETTINGS: CaptainPrivacySettings = {
  profileVisibility: 'public',
  showOnlineStatus: true,
  dmPermission: 'everyone',
  invitePermission: 'everyone',
  showFriendsList: true,
};

/* ======================== FRIENDS & RELATIONSHIPS ======================== */

export interface FriendRequestRecord {
  requestId: string;
  fromPlayerId: string;
  fromCaptainName: string;
  fromUsername: string;
  toPlayerId: string;
  toCaptainName: string;
  toUsername: string;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
  createdAt: number;
  updatedAt: number;
}

export interface FriendSummary {
  playerId: string;
  username: string;
  captainName: string;
  level: number;
  captainTitle: string;
  portraitId: CaptainPortraitId;
  emblemId: CaptainEmblemId;
  guildName: string | null;
  guildTag: string | null;
  presence: PresenceStatus;
  since: number;
}

export interface PlayerSearchResult {
  playerId: string;
  username: string;
  captainName: string;
  level: number;
  captainTitle: string;
  portraitId: CaptainPortraitId;
  emblemId: CaptainEmblemId;
  guildTag: string | null;
  presence: PresenceStatus;
  profileVisibility: ProfileVisibility;
  isFriend: boolean;
  hasPendingRequest: boolean;
  isBlocked: boolean;
}

/* ======================== PIRATE GUILDS & RBAC ======================== */

export type GuildCategory =
  | 'explorers'
  | 'merchants'
  | 'naval_warriors'
  | 'treasure_hunters'
  | 'independent';

export type GuildJoinPolicy = 'open' | 'application' | 'invite_only';

export type GuildRank =
  | 'guild_master'
  | 'admiral'
  | 'officer'
  | 'veteran'
  | 'member'
  | 'recruit';

export type GuildPermission =
  | 'transfer_leadership'
  | 'disband_guild'
  | 'manage_settings'
  | 'promote_demote'
  | 'remove_member'
  | 'invite_member'
  | 'review_applications'
  | 'manage_voyages'
  | 'publish_notice'
  | 'delete_notice'
  | 'participate_voyage';

export type GuildHqThemeId =
  | 'pirate_hideout'
  | 'maritime_fortress'
  | 'explorer_outpost'
  | 'merchant_warehouse'
  | 'remote_island_base';

export const GUILD_CATEGORIES: Array<{ id: GuildCategory; label: string; summary: string }> = [
  { id: 'explorers', label: 'Charted Explorers', summary: 'Frontier cartography, islands, and abyssal expeditions.' },
  { id: 'merchants', label: 'Free Merchants', summary: 'Trade convoys, commodity routes, and harbor contracts.' },
  { id: 'naval_warriors', label: 'Naval Warriors', summary: 'Fleet engagements, fortress sieges, and convoy defense.' },
  { id: 'treasure_hunters', label: 'Treasure Hunters', summary: 'Buried hoards, sunken relics, and legendary maps.' },
  { id: 'independent', label: 'Independent Corsairs', summary: 'Open-sea brotherhood welcoming every kind of captain.' },
];

export const GUILD_RANK_LABELS: Record<GuildRank, string> = {
  guild_master: 'Guild Master',
  admiral: 'Admiral',
  officer: 'Officer',
  veteran: 'Veteran',
  member: 'Member',
  recruit: 'Recruit',
};

export const GUILD_RANK_WEIGHT: Record<GuildRank, number> = {
  guild_master: 6,
  admiral: 5,
  officer: 4,
  veteran: 3,
  member: 2,
  recruit: 1,
};

export const GUILD_RANK_PERMISSIONS: Record<GuildRank, GuildPermission[]> = {
  guild_master: [
    'transfer_leadership',
    'disband_guild',
    'manage_settings',
    'promote_demote',
    'remove_member',
    'invite_member',
    'review_applications',
    'manage_voyages',
    'publish_notice',
    'delete_notice',
    'participate_voyage',
  ],
  admiral: [
    'manage_settings',
    'promote_demote',
    'remove_member',
    'invite_member',
    'review_applications',
    'manage_voyages',
    'publish_notice',
    'delete_notice',
    'participate_voyage',
  ],
  officer: [
    'invite_member',
    'review_applications',
    'manage_voyages',
    'publish_notice',
    'delete_notice',
    'participate_voyage',
  ],
  veteran: ['manage_voyages', 'participate_voyage'],
  member: ['participate_voyage'],
  recruit: ['participate_voyage'],
};

export function hasGuildPermission(rank: GuildRank, permission: GuildPermission): boolean {
  return GUILD_RANK_PERMISSIONS[rank]?.includes(permission) ?? false;
}

export function canManageTargetRank(actorRank: GuildRank, targetRank: GuildRank): boolean {
  return GUILD_RANK_WEIGHT[actorRank] > GUILD_RANK_WEIGHT[targetRank];
}

export interface GuildLevelSpec {
  level: number;
  minXp: number;
  title: string;
  unlockLabel: string;
  maxMembers: number;
  activeVoyageSlots: number;
}

export const GUILD_LEVEL_TABLE: GuildLevelSpec[] = [
  { level: 1, minXp: 0, title: 'Chartered Band', unlockLabel: 'Pirate Assembly Charter & Notice Board', maxMembers: 20, activeVoyageSlots: 1 },
  { level: 2, minXp: 300, title: 'Harbor Syndicate', unlockLabel: 'Guild Banner Trim & Explorer Outpost HQ', maxMembers: 25, activeVoyageSlots: 2 },
  { level: 3, minXp: 750, title: 'Corsair Brotherhood', unlockLabel: 'Merchant Warehouse HQ & Brass Hull Pennants', maxMembers: 30, activeVoyageSlots: 2 },
  { level: 4, minXp: 1400, title: 'Sea Vanguard', unlockLabel: 'Maritime Fortress HQ & Vanguard Title', maxMembers: 35, activeVoyageSlots: 3 },
  { level: 5, minXp: 2300, title: 'Sovereign Armada', unlockLabel: 'Remote Island Base HQ & Golden Kraken Crest', maxMembers: 40, activeVoyageSlots: 3 },
  { level: 6, minXp: 3600, title: 'Legends of the Assembly', unlockLabel: 'Assembly Sovereign Banner & Grand Title', maxMembers: 50, activeVoyageSlots: 4 },
];

export function computeGuildLevel(xp: number): GuildLevelSpec {
  let matched = GUILD_LEVEL_TABLE[0];
  for (const spec of GUILD_LEVEL_TABLE) {
    if (xp >= spec.minXp) matched = spec;
  }
  return matched;
}

export const GUILD_HQ_THEMES: Array<{
  id: GuildHqThemeId;
  label: string;
  minGuildLevel: number;
  summary: string;
}> = [
  { id: 'pirate_hideout', label: 'Pirate Hideout', minGuildLevel: 1, summary: 'Lantern-lit timber lodge overlooking The Pirate Assembly.' },
  { id: 'explorer_outpost', label: 'Explorer Outpost', minGuildLevel: 2, summary: 'Cartographer tables, astrolabes, and uncharted frontier charts.' },
  { id: 'merchant_warehouse', label: 'Merchant Warehouse', minGuildLevel: 3, summary: 'Gilded trade ledgers, spice crates, and harbor quay berths.' },
  { id: 'maritime_fortress', label: 'Maritime Fortress', minGuildLevel: 4, summary: 'Stone bastion gallery displaying captured naval pennants.' },
  { id: 'remote_island_base', label: 'Remote Island Base', minGuildLevel: 5, summary: 'Sovereign sea-cliff citadel reserved for renowned guilds.' },
];

export interface GuildMemberRecord {
  playerId: string;
  username: string;
  captainName: string;
  level: number;
  rank: GuildRank;
  joinedAt: number;
  contributionXp: number;
  presence?: PresenceStatus;
}

export interface GuildApplicationRecord {
  applicationId: string;
  guildId: string;
  playerId: string;
  username: string;
  captainName: string;
  level: number;
  message: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: number;
}

export interface GuildInviteRecord {
  inviteId: string;
  guildId: string;
  guildName: string;
  guildTag: string;
  invitedByPlayerId: string;
  invitedByCaptainName: string;
  targetPlayerId: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: number;
}

export interface GuildNoticeRecord {
  noticeId: string;
  guildId: string;
  title: string;
  message: string;
  authorPlayerId: string;
  authorCaptainName: string;
  authorRank: GuildRank;
  createdAt: number;
  expiresAt: number | null;
}

export interface GuildActivityEntry {
  activityId: string;
  type:
    | 'member_joined'
    | 'member_left'
    | 'rank_changed'
    | 'leadership_transferred'
    | 'voyage_started'
    | 'voyage_completed'
    | 'level_up'
    | 'notice_posted'
    | 'hq_updated';
  summary: string;
  actorName: string;
  timestamp: number;
}

export type GuildVoyageType =
  | 'guild_expedition'
  | 'guild_treasure_hunt'
  | 'guild_naval_operation'
  | 'guild_convoy_escort'
  | 'guild_monster_hunt'
  | 'guild_exploration_challenge'
  | 'guild_celestial_expedition'
  | 'guild_lighthouse_restoration'
  | 'guild_crown_expedition'
  | 'guild_ghost_fleet_hunt';

export interface GuildVoyageTemplate {
  type: GuildVoyageType;
  title: string;
  difficulty: 'Standard' | 'Challenging' | 'Heroic';
  requiredParticipants: number;
  targetProgress: number;
  unitLabel: string;
  preparation: string;
  guildXpReward: number;
  captainGoldReward: number;
  summary: string;
}

export const GUILD_VOYAGE_TEMPLATES: GuildVoyageTemplate[] = [
  {
    type: 'guild_expedition',
    title: 'Guild Frontier Expedition',
    difficulty: 'Standard',
    requiredParticipants: 1,
    targetProgress: 3,
    unitLabel: 'charted waypoints',
    preparation: 'Stock timber planks and spyglass bearings.',
    guildXpReward: 120,
    captainGoldReward: 95,
    summary: 'Sail together and chart 3 frontier beacons for the Pirate Assembly.',
  },
  {
    type: 'guild_treasure_hunt',
    title: 'Brotherhood Treasure Hunt',
    difficulty: 'Standard',
    requiredParticipants: 1,
    targetProgress: 4,
    unitLabel: 'buried caches',
    preparation: 'Carry shovels and open hold space.',
    guildXpReward: 150,
    captainGoldReward: 120,
    summary: 'Locate and recover 4 linked treasure hoards across the archipelago.',
  },
  {
    type: 'guild_naval_operation',
    title: 'Armada Naval Operation',
    difficulty: 'Challenging',
    requiredParticipants: 1,
    targetProgress: 3,
    unitLabel: 'hostile vessels sunk',
    preparation: 'Load chain shot, heavy shot, and repair timber.',
    guildXpReward: 210,
    captainGoldReward: 165,
    summary: 'Engage and sink 3 rival war vessels contesting the sea lanes.',
  },
  {
    type: 'guild_convoy_escort',
    title: 'Merchant Convoy Escort',
    difficulty: 'Challenging',
    requiredParticipants: 1,
    targetProgress: 3,
    unitLabel: 'escort legs cleared',
    preparation: 'Coordinate helm and repair stations.',
    guildXpReward: 175,
    captainGoldReward: 140,
    summary: 'Guard free-port merchant vessels across 3 contested trade legs.',
  },
  {
    type: 'guild_monster_hunt',
    title: 'Abyssal Monster Hunt',
    difficulty: 'Heroic',
    requiredParticipants: 1,
    targetProgress: 2,
    unitLabel: 'leviathan strikes',
    preparation: 'Full hull integrity, incendiary shot, and grog provisions.',
    guildXpReward: 260,
    captainGoldReward: 220,
    summary: 'Track and defeat a deep-ocean titan threatening Assembly routes.',
  },
  {
    type: 'guild_exploration_challenge',
    title: 'Regional Cartography Drive',
    difficulty: 'Standard',
    requiredParticipants: 1,
    targetProgress: 4,
    unitLabel: 'island surveys',
    preparation: 'Light sloop or schooner recommended for speed.',
    guildXpReward: 135,
    captainGoldReward: 105,
    summary: 'Contribute 4 island or shipwreck discoveries to the Assembly archives.',
  },
  {
    type: 'guild_celestial_expedition',
    title: 'Veil of Stars: Celestial Survey',
    difficulty: 'Challenging',
    requiredParticipants: 1,
    targetProgress: 3,
    unitLabel: 'star-charts verified',
    preparation: 'Astral Compass, Star Chart Table, and clear night-watch bearings.',
    guildXpReward: 200,
    captainGoldReward: 175,
    summary: 'Chart 3 hidden constellations or Veil islands together for the Pirate Assembly.',
  },
  {
    type: 'guild_lighthouse_restoration',
    title: 'Veil of Stars: Beacon Restoration',
    difficulty: 'Heroic',
    requiredParticipants: 1,
    targetProgress: 2,
    unitLabel: 'astral beacons lit',
    preparation: 'Astral Lanterns and repair timber for Broken Constellation currents.',
    guildXpReward: 250,
    captainGoldReward: 215,
    summary: 'Rekindle 2 ancient star-navigation beacons across Starfall Atoll and the Broken Constellation.',
  },
  {
    type: 'guild_crown_expedition',
    title: 'Grand Adventure Co-op: Crown of Tides Expedition',
    difficulty: 'Challenging',
    requiredParticipants: 1,
    targetProgress: 4,
    unitLabel: 'sunken chamber bearings',
    preparation: 'Diving gear, timber planks, and full grog provisions for Coral Veil & Sunken Gardens.',
    guildXpReward: 240,
    captainGoldReward: 210,
    summary: 'Coordinate with guildmates to chart First Dynasty dive markers and survey the Sunken Gardens.',
  },
  {
    type: 'guild_ghost_fleet_hunt',
    title: 'Grand Adventure Co-op: Hunt of The Last Fleet',
    difficulty: 'Heroic',
    requiredParticipants: 1,
    targetProgress: 3,
    unitLabel: 'spectral escorts defeated',
    preparation: 'Heavy shot, chain shot, and reinforced hulls for storm-swept naval engagements.',
    guildXpReward: 290,
    captainGoldReward: 260,
    summary: 'Rally guild warships to intercept spectral escorts and recover naval logs from the Last Fleet.',
  },
];

export interface ActiveGuildVoyage {
  voyageId: string;
  guildId: string;
  type: GuildVoyageType;
  title: string;
  difficulty: 'Standard' | 'Challenging' | 'Heroic';
  startedByPlayerId: string;
  startedByName: string;
  startedAt: number;
  targetProgress: number;
  currentProgress: number;
  unitLabel: string;
  guildXpReward: number;
  captainGoldReward: number;
  contributors: Record<string, number>;
  completedAt: number | null;
  claimedRewardPlayerIds: string[];
}

export interface GuildSummary {
  guildId: string;
  name: string;
  tag: string;
  emblemId: CaptainEmblemId;
  motto: string;
  description: string;
  category: GuildCategory;
  joinPolicy: GuildJoinPolicy;
  hqTheme: GuildHqThemeId;
  founderPlayerId: string;
  founderName: string;
  leaderPlayerId: string;
  leaderName: string;
  level: number;
  levelTitle: string;
  xp: number;
  nextLevelXp: number | null;
  memberCount: number;
  maxMembers: number;
  completedActivitiesCount: number;
  createdAt: number;
}

export interface GuildDetail extends GuildSummary {
  members: GuildMemberRecord[];
  notices: GuildNoticeRecord[];
  activityFeed: GuildActivityEntry[];
  activeVoyages: ActiveGuildVoyage[];
  pendingApplications: GuildApplicationRecord[];
  unlockedPerks: string[];
}

/* ======================== PARTIES ======================== */

export interface PartyMemberInfo {
  playerId: string;
  username: string;
  captainName: string;
  level: number;
  role: 'leader' | 'member';
  presence: PresenceStatus;
  sessionId: string | null;
}

export interface PartyRecord {
  partyId: string;
  name: string;
  leaderPlayerId: string;
  maxMembers: number;
  sessionId: string | null;
  sessionInviteCode: string | null;
  members: PartyMemberInfo[];
  createdAt: number;
}

export interface PartyInviteRecord {
  inviteId: string;
  partyId: string;
  partyName: string;
  fromPlayerId: string;
  fromCaptainName: string;
  toPlayerId: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: number;
}

/* ======================== MULTI-CHANNEL SOCIAL CHAT ======================== */

export type SocialChatChannel = 'global' | 'proximity' | 'guild' | 'dm' | 'party';

export interface SocialChatMessage {
  id: string;
  channel: SocialChatChannel;
  senderId: string;
  senderName: string;
  senderGuildTag?: string | null;
  text: string;
  timestamp: number;
  guildId?: string;
  partyId?: string;
  dmPeerIds?: [string, string];
  sessionId?: string;
}

/* ======================== LEADERBOARDS & COMMUNITY EVENTS ======================== */

export type LeaderboardCategory =
  | 'top_captains'
  | 'top_explorers'
  | 'top_naval'
  | 'top_treasure'
  | 'top_traders'
  | 'top_guilds'
  | 'top_monster_hunters';

export type LeaderboardPeriod = 'daily' | 'weekly' | 'seasonal' | 'all_time';

export interface LeaderboardEntry {
  rank: number;
  entityId: string;
  displayName: string;
  subtitle: string;
  score: number;
  metricLabel: string;
  guildTag?: string | null;
  emblemId?: CaptainEmblemId;
}

export type CommunityEventId =
  | 'great_treasure_race'
  | 'naval_championship'
  | 'explorers_gathering'
  | 'guild_war'
  | 'leviathan_hunt'
  | 'merchant_festival';

export interface CommunityEventTemplate {
  eventId: CommunityEventId;
  title: string;
  category: 'treasure' | 'naval' | 'exploration' | 'guild' | 'boss' | 'trade';
  scheduleLabel: string;
  rules: string;
  participationCondition: string;
  objectiveLabel: string;
  personalGoal: number;
  communityGoal: number;
  rewardId: string;
  rewardTitle: string;
  goldBonus: number;
}

export interface CommunityEventView extends CommunityEventTemplate {
  enrolled: boolean;
  personalProgress: number;
  communityProgress: number;
  participantCount: number;
  completedByPlayer: boolean;
  rewardClaimed: boolean;
  status: 'active' | 'completed';
}

export interface CommunityRewardDef {
  id: string;
  name: string;
  kind: 'banner' | 'flag' | 'emblem' | 'profile_decoration' | 'trophy' | 'figurehead' | 'title';
  source: string;
  description: string;
}

export const COMMUNITY_REWARDS: CommunityRewardDef[] = [
  {
    id: 'reward_treasure_race_trophy',
    name: 'Gilded Compass Trophy',
    kind: 'trophy',
    source: 'The Great Treasure Race',
    description: 'Awarded to captains who verify rare treasure recoveries during the Treasure Race.',
  },
  {
    id: 'reward_naval_champ_flag',
    name: 'Pennant of the Iron Broadside',
    kind: 'flag',
    source: 'The Naval Championship',
    description: 'Combat-earned ship pennant honoring victorious naval commanders.',
  },
  {
    id: 'reward_explorer_figurehead',
    name: 'Astrolabe Sovereign Figurehead',
    kind: 'figurehead',
    source: "The Explorer's Gathering",
    description: 'Carved bronze figurehead unlocked by contributing regional discoveries.',
  },
  {
    id: 'reward_guild_war_banner',
    name: 'Pirate Assembly War Banner',
    kind: 'banner',
    source: 'The Guild War',
    description: 'Ceremonial guild banner earned through coordinated Guild War objectives.',
  },
  {
    id: 'reward_leviathan_title',
    name: 'Title: Leviathan Vanquisher',
    kind: 'title',
    source: 'The Leviathan Hunt',
    description: 'Cosmetic captain title honoring participants of the community Leviathan Hunt.',
  },
  {
    id: 'reward_merchant_emblem',
    name: 'Golden Charter Seal',
    kind: 'emblem',
    source: 'The Merchant Festival',
    description: 'Prestigious harbor emblem earned through legitimate trading milestones.',
  },
];

export const COMMUNITY_EVENTS: CommunityEventTemplate[] = [
  {
    eventId: 'great_treasure_race',
    title: 'The Great Treasure Race',
    category: 'treasure',
    scheduleLabel: 'Active Season Cycle',
    rules: 'Recover verified treasures in Shared Ocean voyages or guild treasure hunts. Exploits and unverified claims are rejected.',
    participationCondition: 'Registered Captain (Lv.1+)',
    objectiveLabel: 'Verified treasure recoveries',
    personalGoal: 2,
    communityGoal: 25,
    rewardId: 'reward_treasure_race_trophy',
    rewardTitle: 'Gilded Compass Trophy',
    goldBonus: 120,
  },
  {
    eventId: 'naval_championship',
    title: 'The Naval Championship',
    category: 'naval',
    scheduleLabel: 'Active Weekly Bracket',
    rules: 'Score authoritative naval victories or complete Armada Naval Operations.',
    participationCondition: 'Registered Captain with active vessel',
    objectiveLabel: 'Verified naval victories',
    personalGoal: 2,
    communityGoal: 20,
    rewardId: 'reward_naval_champ_flag',
    rewardTitle: 'Pennant of the Iron Broadside',
    goldBonus: 150,
  },
  {
    eventId: 'explorers_gathering',
    title: "The Explorer's Gathering",
    category: 'exploration',
    scheduleLabel: 'Active Season Cycle',
    rules: 'Log island discoveries and regional cartography surveys for the Pirate Assembly.',
    participationCondition: 'Open to all registered captains',
    objectiveLabel: 'Verified exploration surveys',
    personalGoal: 2,
    communityGoal: 30,
    rewardId: 'reward_explorer_figurehead',
    rewardTitle: 'Astrolabe Sovereign Figurehead',
    goldBonus: 110,
  },
  {
    eventId: 'guild_war',
    title: 'The Guild War',
    category: 'guild',
    scheduleLabel: 'Active Assembly Contest',
    rules: 'Join a Pirate Guild and complete verified Guild Voyages to advance your organization.',
    participationCondition: 'Member of a registered Pirate Guild',
    objectiveLabel: 'Verified guild voyage contributions',
    personalGoal: 2,
    communityGoal: 30,
    rewardId: 'reward_guild_war_banner',
    rewardTitle: 'Pirate Assembly War Banner',
    goldBonus: 160,
  },
  {
    eventId: 'leviathan_hunt',
    title: 'The Leviathan Hunt',
    category: 'boss',
    scheduleLabel: 'Active World Call-to-Arms',
    rules: 'Coordinate Monster Hunts or boss engagements to repel the deep-sea threat.',
    participationCondition: 'Registered Captain (Lv.1+)',
    objectiveLabel: 'Verified monster hunt strikes',
    personalGoal: 2,
    communityGoal: 20,
    rewardId: 'reward_leviathan_title',
    rewardTitle: 'Title: Leviathan Vanquisher',
    goldBonus: 180,
  },
  {
    eventId: 'merchant_festival',
    title: 'The Merchant Festival',
    category: 'trade',
    scheduleLabel: 'Active Harbor Trade Week',
    rules: 'Complete legitimate player trades or guild merchant convoy escorts.',
    participationCondition: 'Open to all registered captains',
    objectiveLabel: 'Verified trade milestones',
    personalGoal: 2,
    communityGoal: 25,
    rewardId: 'reward_merchant_emblem',
    rewardTitle: 'Golden Charter Seal',
    goldBonus: 130,
  },
];

/* ======================== SAFETY & MODERATION ======================== */

export type AbuseReportTargetType = 'player' | 'message' | 'guild';

export interface SocialSafetyState {
  blockedPlayerIds: string[];
  blockedPlayers: Array<{ playerId: string; captainName: string; username: string }>;
  mutedPlayerIds: string[];
  privacy: CaptainPrivacySettings;
}

/* ======================== REAL-TIME SOCIAL WEBSOCKET MESSAGES ======================== */

export type SocialWsClientMessage =
  | { type: 'social:auth'; token: string }
  | {
      type: 'social:chat_send';
      channel: SocialChatChannel;
      text: string;
      targetPlayerId?: string;
    }
  | { type: 'social:ping'; clientTime: number };

export type SocialWsServerMessage =
  | { type: 'social:ready'; playerId: string; onlineCount: number }
  | { type: 'social:chat_message'; message: SocialChatMessage }
  | { type: 'social:presence'; playerId: string; presence: PresenceStatus }
  | { type: 'social:notification'; kind: 'friend_request' | 'friend_accepted' | 'guild_update' | 'party_invite' | 'party_update'; title: string; detail: string }
  | { type: 'social:error'; code: string; reason: string }
  | { type: 'social:pong'; clientTime: number; serverTime: number };
