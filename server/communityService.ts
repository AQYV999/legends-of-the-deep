import crypto from 'node:crypto';
import type { AchievementId, ShipClassId } from '../src/game/types';
import type { OceanSessionSummary, PlayerAccountProfile } from '../src/shared/multiplayerTypes';
import {
  CAPTAIN_EMBLEMS,
  CAPTAIN_PORTRAITS,
  COMMUNITY_EVENTS,
  COMMUNITY_REWARDS,
  GUILD_CATEGORIES,
  GUILD_HQ_THEMES,
  GUILD_LEVEL_TABLE,
  GUILD_RANK_LABELS,
  GUILD_VOYAGE_TEMPLATES,
  canManageTargetRank,
  computeGuildLevel,
  hasGuildPermission,
  type AbuseReportTargetType,
  type ActiveGuildVoyage,
  type CaptainEmblemId,
  type CaptainPortraitId,
  type CaptainPrivacySettings,
  type CaptainProfileView,
  type CommunityEventId,
  type CommunityEventView,
  type FriendRequestRecord,
  type FriendSummary,
  type GuildActivityEntry,
  type GuildApplicationRecord,
  type GuildCategory,
  type GuildDetail,
  type GuildHqThemeId,
  type GuildInviteRecord,
  type GuildJoinPolicy,
  type GuildNoticeRecord,
  type GuildRank,
  type GuildSummary,
  type GuildVoyageType,
  type LeaderboardCategory,
  type LeaderboardEntry,
  type LeaderboardPeriod,
  type PartyInviteRecord,
  type PartyRecord,
  type PlayerSearchResult,
  type PresenceStatus,
  type SocialChatChannel,
  type SocialChatMessage,
  type SocialSafetyState,
  type SocialWsServerMessage,
} from '../src/shared/communityTypes';
import type { AuthService } from './auth';
import { CommunityStore, makePairKey, type StoredGuildRecord } from './communityStore';
import type { PersistentWorldStore } from './store';

export type SocialResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string };

export interface PresenceProvider {
  isSocialConnected: (playerId: string) => boolean;
  getOceanPresence: (playerId: string) => {
    inSession: boolean;
    sessionId: string | null;
    inCrew: boolean;
    x: number;
    z: number;
  } | null;
  getPlayersNearInSession: (sessionId: string, x: number, z: number, radiusMeters: number) => string[];
  createPartySession: (params: {
    name: string;
    hostCaptainName: string;
    visibility: 'public' | 'private';
    maxPlayers: number;
  }) => OceanSessionSummary;
}

export type SocialPushFn = (targetPlayerIds: string[] | 'all', msg: SocialWsServerMessage) => void;

const ALLOWED_PORTRAITS = new Set<string>(CAPTAIN_PORTRAITS.map((p) => p.id));
const ALLOWED_EMBLEMS = new Set<string>(CAPTAIN_EMBLEMS.map((e) => e.id));
const ALLOWED_SHIP_CLASSES = new Set<string>(['sloop', 'brigantine', 'galleon', 'frigate', 'man_o_war', 'ghost_ship']);
const ALLOWED_CATEGORIES = new Set<string>(GUILD_CATEGORIES.map((c) => c.id));
const ALLOWED_RANKS: GuildRank[] = ['guild_master', 'admiral', 'officer', 'veteran', 'member', 'recruit'];
const ALLOWED_JOIN_POLICIES = new Set<string>(['open', 'application', 'invite_only']);
const FILTERED_TERMS = ['scam_gold_hack', 'exploit_cheat', 'slur_placeholder', 'abusive_spam_token'];

const CHAT_MAX_LEN = 240;
const PROXIMITY_RADIUS_METERS = 180;

function sanitizeText(raw: unknown, maxLen: number): string {
  let text = String(raw ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
  for (const term of FILTERED_TERMS) {
    text = text.replace(new RegExp(term, 'gi'), '***');
  }
  return text;
}

function periodCutoffMs(period: LeaderboardPeriod, now: number): number {
  switch (period) {
    case 'daily':
      return now - 24 * 60 * 60 * 1000;
    case 'weekly':
      return now - 7 * 24 * 60 * 60 * 1000;
    case 'seasonal':
      return now - 30 * 24 * 60 * 60 * 1000;
    case 'all_time':
    default:
      return 0;
  }
}

export class CommunityService {
  private readonly worldStore: PersistentWorldStore;
  public readonly communityStore: CommunityStore;
  private readonly auth: AuthService;
  private presenceProvider: PresenceProvider;
  private pushFn: SocialPushFn;

  // In-memory rate limits & anti-spam guards
  private readonly chatHits = new Map<string, number[]>();
  private readonly lastChatText = new Map<string, { text: string; at: number }>();
  private readonly lastVoyageContribAt = new Map<string, number>();
  private readonly lastEventContribAt = new Map<string, number>();

  constructor(
    worldStore: PersistentWorldStore,
    communityStore: CommunityStore,
    auth: AuthService,
    presenceProvider: PresenceProvider,
    pushFn: SocialPushFn = () => {},
  ) {
    this.worldStore = worldStore;
    this.communityStore = communityStore;
    this.auth = auth;
    this.presenceProvider = presenceProvider;
    this.pushFn = pushFn;
  }

  public setPushHandler(fn: SocialPushFn): void {
    this.pushFn = fn;
  }

  public setPresenceProvider(provider: PresenceProvider): void {
    this.presenceProvider = provider;
  }

  /* ======================== INTERNAL HELPERS ======================== */

  private getAccountOrLive(playerId: string): PlayerAccountProfile | null {
    return this.auth.getLiveProfileRef(playerId) ?? this.worldStore.getAccountById(playerId)?.profile ?? null;
  }

  public isBlocked(blockerId: string, targetId: string): boolean {
    const list = this.communityStore.state.blocks[blockerId];
    return Array.isArray(list) && list.includes(targetId);
  }

  public isEitherBlocked(a: string, b: string): boolean {
    return this.isBlocked(a, b) || this.isBlocked(b, a);
  }

  public isMuted(muterId: string, targetId: string): boolean {
    const list = this.communityStore.state.mutes[muterId];
    return Array.isArray(list) && list.includes(targetId);
  }

  public areFriends(a: string, b: string): boolean {
    return Boolean(this.communityStore.state.friendships[makePairKey(a, b)]);
  }

  public getPlayerGuild(playerId: string): StoredGuildRecord | null {
    for (const guild of Object.values(this.communityStore.state.guilds)) {
      if (guild.members.some((m) => m.playerId === playerId)) {
        return guild;
      }
    }
    return null;
  }

  public getPlayerParty(playerId: string): PartyRecord | null {
    for (const party of Object.values(this.communityStore.state.parties)) {
      if (party.members.some((m) => m.playerId === playerId)) {
        return party;
      }
    }
    return null;
  }

  public computeRawPresence(playerId: string): PresenceStatus {
    const ocean = this.presenceProvider.getOceanPresence(playerId);
    if (ocean?.inSession) {
      return ocean.inCrew ? 'in_crew' : 'in_session';
    }
    if (this.presenceProvider.isSocialConnected(playerId)) {
      return 'online';
    }
    return 'offline';
  }

  public computeVisiblePresence(targetId: string, viewerId: string): PresenceStatus {
    if (viewerId === targetId) return this.computeRawPresence(targetId);
    if (this.isEitherBlocked(viewerId, targetId)) return 'offline';
    const extras = this.communityStore.getOrCreateProfileExtras(targetId);
    if (!extras.privacy.showOnlineStatus) return 'offline';
    if (extras.privacy.profileVisibility === 'private') return 'offline';
    if (extras.privacy.profileVisibility === 'friends_only' && !this.areFriends(viewerId, targetId)) {
      return 'offline';
    }
    return this.computeRawPresence(targetId);
  }

  private pushGuildActivity(guild: StoredGuildRecord, type: GuildActivityEntry['type'], actorName: string, summary: string): void {
    guild.activityFeed.unshift({
      activityId: `act_${crypto.randomBytes(5).toString('hex')}`,
      type,
      actorName,
      summary,
      timestamp: Date.now(),
    });
    if (guild.activityFeed.length > 60) {
      guild.activityFeed = guild.activityFeed.slice(0, 60);
    }
  }

  private notifyGuildMembers(guild: StoredGuildRecord, title: string, detail: string, excludePlayerId?: string): void {
    const ids = guild.members
      .map((m) => m.playerId)
      .filter((id) => id !== excludePlayerId);
    if (ids.length > 0) {
      this.pushFn(ids, {
        type: 'social:notification',
        kind: 'guild_update',
        title,
        detail,
      });
    }
  }

  /* ======================== 1. CAPTAIN PROFILES & PRIVACY ======================== */

  public getProfileForViewer(targetId: string, viewerId: string): SocialResult<CaptainProfileView> {
    const account = this.getAccountOrLive(targetId);
    if (!account) {
      return { ok: false, status: 404, error: 'Captain profile not found.' };
    }
    const isSelf = targetId === viewerId;
    if (!isSelf && this.isBlocked(targetId, viewerId)) {
      return { ok: false, status: 403, error: 'This captain profile is private.' };
    }

    const extras = this.communityStore.getOrCreateProfileExtras(targetId);
    const guild = this.getPlayerGuild(targetId);
    const guildMember = guild?.members.find((m) => m.playerId === targetId) ?? null;
    const isFriend = !isSelf && this.areFriends(viewerId, targetId);

    const visibility = extras.privacy.profileVisibility;
    const canSeeDetails =
      isSelf || visibility === 'public' || (visibility === 'friends_only' && isFriend);

    const mergedStats = {
      ...extras.stats,
      totalXp: Math.max(extras.stats.totalXp, account.xp),
      totalGoldEarned: Math.max(extras.stats.totalGoldEarned, account.gold),
      voyagesCompleted: Math.max(extras.stats.voyagesCompleted, account.completedVoyages.length),
      islandsDiscovered: Math.max(extras.stats.islandsDiscovered, account.discoveredIslands.length),
    };

    const view: CaptainProfileView = {
      playerId: account.playerId,
      username: account.username,
      captainName: account.captainName,
      isGuest: account.isGuest,
      level: account.level,
      captainTitle: extras.captainTitle,
      portraitId: extras.portraitId,
      emblemId: extras.emblemId,
      preferredShipClass: canSeeDetails ? extras.preferredShipClass : account.activeShipClass,
      bio: canSeeDetails ? extras.bio : '',
      guildId: canSeeDetails && guild ? guild.guildId : null,
      guildName: canSeeDetails && guild ? guild.name : null,
      guildTag: canSeeDetails && guild ? guild.tag : null,
      guildRank: canSeeDetails && guildMember ? guildMember.rank : null,
      presence: this.computeVisiblePresence(targetId, viewerId),
      visibilityScope: isSelf ? 'self' : visibility,
      privacy: isSelf ? { ...extras.privacy } : undefined,
      stats: canSeeDetails ? mergedStats : null,
      achievements: canSeeDetails ? [...account.achievements] : [],
      featuredAchievements: canSeeDetails ? [...extras.featuredAchievements] : [],
      unlockedCommunityRewards: canSeeDetails ? [...extras.unlockedCommunityRewards] : [],
      createdAt: account.createdAt,
    };

    return { ok: true, data: view };
  }

  public updateOwnProfile(
    actor: PlayerAccountProfile,
    patch: {
      captainName?: string;
      captainTitle?: string;
      portraitId?: string;
      emblemId?: string;
      preferredShipClass?: string;
      bio?: string;
      featuredAchievements?: string[];
      privacy?: Partial<CaptainPrivacySettings>;
    },
  ): SocialResult<CaptainProfileView> {
    const live = this.getAccountOrLive(actor.playerId);
    if (!live) return { ok: false, status: 404, error: 'Account not found.' };
    const extras = this.communityStore.getOrCreateProfileExtras(actor.playerId);

    if (typeof patch.captainName === 'string') {
      const cleanName = sanitizeText(patch.captainName, 24);
      if (cleanName.length < 2) {
        return { ok: false, status: 400, error: 'Captain name must be 2–24 characters.' };
      }
      live.captainName = cleanName;
      this.auth.persistProfile(live);
      // Keep guild & party member display names fresh
      const guild = this.getPlayerGuild(actor.playerId);
      if (guild) {
        const mem = guild.members.find((m) => m.playerId === actor.playerId);
        if (mem) mem.captainName = cleanName;
      }
      const party = this.getPlayerParty(actor.playerId);
      if (party) {
        const pm = party.members.find((m) => m.playerId === actor.playerId);
        if (pm) pm.captainName = cleanName;
      }
    }

    if (typeof patch.captainTitle === 'string') {
      const cleanTitle = sanitizeText(patch.captainTitle, 32);
      if (cleanTitle.length >= 2) extras.captainTitle = cleanTitle;
    }

    if (typeof patch.portraitId === 'string') {
      if (!ALLOWED_PORTRAITS.has(patch.portraitId)) {
        return { ok: false, status: 400, error: 'Invalid captain portrait selection.' };
      }
      extras.portraitId = patch.portraitId as CaptainPortraitId;
    }

    if (typeof patch.emblemId === 'string') {
      if (!ALLOWED_EMBLEMS.has(patch.emblemId)) {
        return { ok: false, status: 400, error: 'Invalid profile emblem selection.' };
      }
      extras.emblemId = patch.emblemId as CaptainEmblemId;
    }

    if (typeof patch.preferredShipClass === 'string') {
      if (!ALLOWED_SHIP_CLASSES.has(patch.preferredShipClass)) {
        return { ok: false, status: 400, error: 'Invalid ship showcase selection.' };
      }
      extras.preferredShipClass = patch.preferredShipClass as ShipClassId;
    }

    if (typeof patch.bio === 'string') {
      extras.bio = sanitizeText(patch.bio, 180);
    }

    if (Array.isArray(patch.featuredAchievements)) {
      const allowedSet = new Set<string>(live.achievements);
      extras.featuredAchievements = patch.featuredAchievements
        .filter((id): id is AchievementId => typeof id === 'string' && allowedSet.has(id))
        .slice(0, 4);
    }

    if (patch.privacy && typeof patch.privacy === 'object') {
      const p = patch.privacy;
      if (p.profileVisibility === 'public' || p.profileVisibility === 'friends_only' || p.profileVisibility === 'private') {
        extras.privacy.profileVisibility = p.profileVisibility;
      }
      if (typeof p.showOnlineStatus === 'boolean') {
        extras.privacy.showOnlineStatus = p.showOnlineStatus;
      }
      if (p.dmPermission === 'everyone' || p.dmPermission === 'friends_only' || p.dmPermission === 'nobody') {
        extras.privacy.dmPermission = p.dmPermission;
      }
      if (p.invitePermission === 'everyone' || p.invitePermission === 'friends_only' || p.invitePermission === 'nobody') {
        extras.privacy.invitePermission = p.invitePermission;
      }
      if (typeof p.showFriendsList === 'boolean') {
        extras.privacy.showFriendsList = p.showFriendsList;
      }
    }

    this.communityStore.flushSync();
    return this.getProfileForViewer(actor.playerId, actor.playerId);
  }

  /* ======================== 2. FRIENDS & PLAYER SEARCH ======================== */

  public searchPlayers(viewerId: string, queryRaw: string): SocialResult<PlayerSearchResult[]> {
    const query = sanitizeText(queryRaw, 40).toLowerCase();
    if (query.length < 2) {
      return { ok: false, status: 400, error: 'Enter at least 2 characters (Captain ID, username, or name).' };
    }
    const allProfiles = this.worldStore.listAllAccountProfiles();
    const results: PlayerSearchResult[] = [];
    for (const acc of allProfiles) {
      if (acc.playerId === viewerId) continue;
      if (this.isBlocked(acc.playerId, viewerId)) continue; // Respect target's block list
      const matches =
        acc.playerId.toLowerCase().includes(query) ||
        acc.username.toLowerCase().includes(query) ||
        acc.captainName.toLowerCase().includes(query);
      if (!matches) continue;

      const extras = this.communityStore.getOrCreateProfileExtras(acc.playerId);
      const guild = this.getPlayerGuild(acc.playerId);
      const hasPending = Object.values(this.communityStore.state.friendRequests).some(
        (r) =>
          r.status === 'pending' &&
          ((r.fromPlayerId === viewerId && r.toPlayerId === acc.playerId) ||
            (r.fromPlayerId === acc.playerId && r.toPlayerId === viewerId)),
      );
      results.push({
        playerId: acc.playerId,
        username: acc.username,
        captainName: acc.captainName,
        level: acc.level,
        captainTitle: extras.captainTitle,
        portraitId: extras.portraitId,
        emblemId: extras.emblemId,
        guildTag: extras.privacy.profileVisibility === 'private' ? null : guild?.tag ?? null,
        presence: this.computeVisiblePresence(acc.playerId, viewerId),
        profileVisibility: extras.privacy.profileVisibility,
        isFriend: this.areFriends(viewerId, acc.playerId),
        hasPendingRequest: hasPending,
        isBlocked: this.isBlocked(viewerId, acc.playerId),
      });
      if (results.length >= 20) break;
    }
    return { ok: true, data: results };
  }

  public getFriendsAndRequests(viewerId: string): {
    friends: FriendSummary[];
    incomingRequests: FriendRequestRecord[];
    outgoingRequests: FriendRequestRecord[];
  } {
    const friends: FriendSummary[] = [];
    for (const fs of Object.values(this.communityStore.state.friendships)) {
      if (fs.playerA !== viewerId && fs.playerB !== viewerId) continue;
      const otherId = fs.playerA === viewerId ? fs.playerB : fs.playerA;
      if (this.isEitherBlocked(viewerId, otherId)) continue;
      const acc = this.getAccountOrLive(otherId);
      if (!acc) continue;
      const extras = this.communityStore.getOrCreateProfileExtras(otherId);
      const guild = this.getPlayerGuild(otherId);
      friends.push({
        playerId: acc.playerId,
        username: acc.username,
        captainName: acc.captainName,
        level: acc.level,
        captainTitle: extras.captainTitle,
        portraitId: extras.portraitId,
        emblemId: extras.emblemId,
        guildName: guild?.name ?? null,
        guildTag: guild?.tag ?? null,
        presence: this.computeVisiblePresence(otherId, viewerId),
        since: fs.since,
      });
    }
    friends.sort((a, b) => a.captainName.localeCompare(b.captainName));

    const incomingRequests = Object.values(this.communityStore.state.friendRequests)
      .filter((r) => r.status === 'pending' && r.toPlayerId === viewerId && !this.isEitherBlocked(viewerId, r.fromPlayerId))
      .sort((a, b) => b.createdAt - a.createdAt);

    const outgoingRequests = Object.values(this.communityStore.state.friendRequests)
      .filter((r) => r.status === 'pending' && r.fromPlayerId === viewerId)
      .sort((a, b) => b.createdAt - a.createdAt);

    return { friends, incomingRequests, outgoingRequests };
  }

  public sendFriendRequest(actor: PlayerAccountProfile, targetIdentifier: string): SocialResult<FriendRequestRecord> {
    if (actor.isGuest) {
      return { ok: false, status: 403, error: 'Register a persistent Captain account to add friends.' };
    }
    if (!this.auth.checkRateLimit(`friend_req:${actor.playerId}`, 12, 60_000)) {
      return { ok: false, status: 429, error: 'Too many friend requests sent recently. Please wait a moment.' };
    }

    const cleanTarget = sanitizeText(targetIdentifier, 48);
    if (!cleanTarget) {
      return { ok: false, status: 400, error: 'Enter a valid Captain ID or username.' };
    }

    const targetRec =
      this.worldStore.getAccountById(cleanTarget) ?? this.worldStore.getAccountByUsername(cleanTarget);
    if (!targetRec) {
      return { ok: false, status: 404, error: 'No registered Captain matches that identifier.' };
    }
    const target = targetRec.profile;
    if (target.playerId === actor.playerId) {
      return { ok: false, status: 400, error: 'You cannot send a friend request to yourself.' };
    }
    if (this.isEitherBlocked(actor.playerId, target.playerId)) {
      return { ok: false, status: 403, error: 'Cannot send a friend request to this player.' };
    }
    if (this.areFriends(actor.playerId, target.playerId)) {
      return { ok: false, status: 409, error: `${target.captainName} is already on your friends list.` };
    }

    const targetExtras = this.communityStore.getOrCreateProfileExtras(target.playerId);
    if (targetExtras.privacy.invitePermission === 'nobody') {
      return { ok: false, status: 403, error: 'This captain is not accepting friend invitations.' };
    }

    const existing = Object.values(this.communityStore.state.friendRequests).find(
      (r) =>
        r.status === 'pending' &&
        ((r.fromPlayerId === actor.playerId && r.toPlayerId === target.playerId) ||
          (r.fromPlayerId === target.playerId && r.toPlayerId === actor.playerId)),
    );
    if (existing) {
      return { ok: false, status: 409, error: 'A pending friend request already exists between you and this captain.' };
    }

    const now = Date.now();
    const record: FriendRequestRecord = {
      requestId: `fr_${crypto.randomBytes(6).toString('hex')}`,
      fromPlayerId: actor.playerId,
      fromCaptainName: actor.captainName,
      fromUsername: actor.username,
      toPlayerId: target.playerId,
      toCaptainName: target.captainName,
      toUsername: target.username,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };
    this.communityStore.state.friendRequests[record.requestId] = record;
    this.communityStore.flushSync();

    this.pushFn([target.playerId], {
      type: 'social:notification',
      kind: 'friend_request',
      title: 'New Friend Request',
      detail: `${actor.captainName} (@${actor.username}) sent you a friend request.`,
    });

    return { ok: true, data: record };
  }

  public respondFriendRequest(
    actor: PlayerAccountProfile,
    requestId: string,
    action: 'accept' | 'reject' | 'cancel',
  ): SocialResult<FriendRequestRecord> {
    const req = this.communityStore.state.friendRequests[requestId];
    if (!req || req.status !== 'pending') {
      return { ok: false, status: 404, error: 'Pending friend request not found.' };
    }

    if (action === 'cancel') {
      if (req.fromPlayerId !== actor.playerId) {
        return { ok: false, status: 403, error: 'Only the sender can cancel this friend request.' };
      }
      req.status = 'cancelled';
      req.updatedAt = Date.now();
      this.communityStore.flushSync();
      return { ok: true, data: req };
    }

    if (req.toPlayerId !== actor.playerId) {
      return { ok: false, status: 403, error: 'Only the recipient can respond to this request.' };
    }

    if (action === 'reject') {
      req.status = 'rejected';
      req.updatedAt = Date.now();
      this.communityStore.flushSync();
      return { ok: true, data: req };
    }

    if (this.isEitherBlocked(req.fromPlayerId, req.toPlayerId)) {
      return { ok: false, status: 403, error: 'Cannot accept a request from a blocked player.' };
    }

    req.status = 'accepted';
    req.updatedAt = Date.now();
    const pairKey = makePairKey(req.fromPlayerId, req.toPlayerId);
    this.communityStore.state.friendships[pairKey] = {
      pairKey,
      playerA: req.fromPlayerId < req.toPlayerId ? req.fromPlayerId : req.toPlayerId,
      playerB: req.fromPlayerId < req.toPlayerId ? req.toPlayerId : req.fromPlayerId,
      since: Date.now(),
    };
    this.communityStore.flushSync();

    this.pushFn([req.fromPlayerId], {
      type: 'social:notification',
      kind: 'friend_accepted',
      title: 'Friend Request Accepted',
      detail: `${actor.captainName} accepted your friend request!`,
    });

    return { ok: true, data: req };
  }

  public removeFriend(actor: PlayerAccountProfile, targetPlayerId: string): SocialResult<{ removed: boolean }> {
    const pairKey = makePairKey(actor.playerId, targetPlayerId);
    if (!this.communityStore.state.friendships[pairKey]) {
      return { ok: false, status: 404, error: 'Friendship not found.' };
    }
    delete this.communityStore.state.friendships[pairKey];
    this.communityStore.flushSync();
    return { ok: true, data: { removed: true } };
  }

  /* ======================== 3–8. PIRATE GUILDS, RBAC, PROGRESSION, VOYAGES & NOTICE BOARD ======================== */

  private toGuildSummary(guild: StoredGuildRecord): GuildSummary {
    const levelSpec = computeGuildLevel(guild.xp);
    const nextSpec = GUILD_LEVEL_TABLE.find((s) => s.level === levelSpec.level + 1) ?? null;
    const leader = guild.members.find((m) => m.playerId === guild.leaderPlayerId);
    return {
      guildId: guild.guildId,
      name: guild.name,
      tag: guild.tag,
      emblemId: guild.emblemId,
      motto: guild.motto,
      description: guild.description,
      category: guild.category,
      joinPolicy: guild.joinPolicy,
      hqTheme: guild.hqTheme,
      founderPlayerId: guild.founderPlayerId,
      founderName: guild.founderName,
      leaderPlayerId: guild.leaderPlayerId,
      leaderName: leader?.captainName ?? guild.founderName,
      level: levelSpec.level,
      levelTitle: levelSpec.title,
      xp: guild.xp,
      nextLevelXp: nextSpec?.minXp ?? null,
      memberCount: guild.members.length,
      maxMembers: levelSpec.maxMembers,
      completedActivitiesCount: guild.completedActivitiesCount,
      createdAt: guild.createdAt,
    };
  }

  public toGuildDetail(guild: StoredGuildRecord, viewerId: string): GuildDetail {
    const summary = this.toGuildSummary(guild);
    const viewerMember = guild.members.find((m) => m.playerId === viewerId);
    const canSeeApps = viewerMember ? hasGuildPermission(viewerMember.rank, 'review_applications') : false;
    const now = Date.now();

    const membersWithPresence = guild.members.map((m) => ({
      ...m,
      presence: this.computeVisiblePresence(m.playerId, viewerId),
    }));

    const pendingApplications = canSeeApps
      ? Object.values(this.communityStore.state.guildApplications)
          .filter((a) => a.guildId === guild.guildId && a.status === 'pending')
          .sort((a, b) => b.createdAt - a.createdAt)
      : [];

    const activeNotices = guild.notices
      .filter((n) => n.expiresAt === null || n.expiresAt > now)
      .sort((a, b) => b.createdAt - a.createdAt);

    const unlockedPerks = GUILD_LEVEL_TABLE.filter((s) => s.level <= summary.level).map((s) => s.unlockLabel);

    return {
      ...summary,
      members: membersWithPresence,
      notices: activeNotices,
      activityFeed: guild.activityFeed.slice(0, 40),
      activeVoyages: guild.activeVoyages.slice(0, 12),
      pendingApplications,
      unlockedPerks,
    };
  }

  public listGuilds(queryRaw?: string, categoryRaw?: string, page = 1, pageSize = 12): {
    guilds: GuildSummary[];
    total: number;
    page: number;
    pageSize: number;
  } {
    const q = sanitizeText(queryRaw ?? '', 36).toLowerCase();
    const cat = typeof categoryRaw === 'string' && ALLOWED_CATEGORIES.has(categoryRaw) ? categoryRaw : '';

    let all = Object.values(this.communityStore.state.guilds).map((g) => this.toGuildSummary(g));
    if (q) {
      all = all.filter(
        (g) =>
          g.name.toLowerCase().includes(q) ||
          g.tag.toLowerCase().includes(q) ||
          g.motto.toLowerCase().includes(q),
      );
    }
    if (cat) {
      all = all.filter((g) => g.category === cat);
    }
    all.sort((a, b) => b.xp - a.xp || b.memberCount - a.memberCount);
    const safeSize = Math.max(1, Math.min(25, pageSize));
    const safePage = Math.max(1, page);
    const start = (safePage - 1) * safeSize;
    return {
      guilds: all.slice(start, start + safeSize),
      total: all.length,
      page: safePage,
      pageSize: safeSize,
    };
  }

  public getGuildDetail(guildId: string, viewerId: string): SocialResult<GuildDetail> {
    const guild = this.communityStore.state.guilds[guildId];
    if (!guild) return { ok: false, status: 404, error: 'Pirate guild not found.' };
    return { ok: true, data: this.toGuildDetail(guild, viewerId) };
  }

  public getMyGuildAndInvites(viewerId: string): {
    guild: GuildDetail | null;
    invites: GuildInviteRecord[];
    myApplications: GuildApplicationRecord[];
  } {
    const guild = this.getPlayerGuild(viewerId);
    const invites = Object.values(this.communityStore.state.guildInvites)
      .filter((i) => i.targetPlayerId === viewerId && i.status === 'pending')
      .sort((a, b) => b.createdAt - a.createdAt);
    const myApplications = Object.values(this.communityStore.state.guildApplications)
      .filter((a) => a.playerId === viewerId && a.status === 'pending')
      .sort((a, b) => b.createdAt - a.createdAt);
    return {
      guild: guild ? this.toGuildDetail(guild, viewerId) : null,
      invites,
      myApplications,
    };
  }

  public createGuild(
    actor: PlayerAccountProfile,
    input: {
      name: string;
      tag: string;
      emblemId?: string;
      motto?: string;
      description?: string;
      category?: string;
      joinPolicy?: string;
    },
  ): SocialResult<GuildDetail> {
    if (actor.isGuest) {
      return { ok: false, status: 403, error: 'Register a persistent Captain account to charter a Pirate Guild.' };
    }
    if (this.getPlayerGuild(actor.playerId)) {
      return { ok: false, status: 409, error: 'You are already a member of a guild. Leave your current guild first.' };
    }
    if (!this.auth.checkRateLimit(`guild_create:${actor.playerId}`, 3, 600_000)) {
      return { ok: false, status: 429, error: 'Guild creation limit reached. Please wait before chartering another guild.' };
    }

    const name = sanitizeText(input.name, 28);
    const tag = sanitizeText(input.tag, 5)
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '');
    if (name.length < 3) {
      return { ok: false, status: 400, error: 'Guild name must be 3–28 characters.' };
    }
    if (tag.length < 2 || tag.length > 5) {
      return { ok: false, status: 400, error: 'Guild tag must be 2–5 letters or numbers.' };
    }

    const nameLower = name.toLowerCase();
    const tagLower = tag.toLowerCase();
    for (const existing of Object.values(this.communityStore.state.guilds)) {
      if (existing.nameLower === nameLower) {
        return { ok: false, status: 409, error: 'A Pirate Guild with that name is already chartered.' };
      }
      if (existing.tagLower === tagLower) {
        return { ok: false, status: 409, error: 'That Guild Tag is already claimed by another organization.' };
      }
    }

    const emblemId: CaptainEmblemId =
      input.emblemId && ALLOWED_EMBLEMS.has(input.emblemId)
        ? (input.emblemId as CaptainEmblemId)
        : 'assembly_seal';
    const category: GuildCategory =
      input.category && ALLOWED_CATEGORIES.has(input.category)
        ? (input.category as GuildCategory)
        : 'independent';
    const joinPolicy: GuildJoinPolicy =
      input.joinPolicy && ALLOWED_JOIN_POLICIES.has(input.joinPolicy)
        ? (input.joinPolicy as GuildJoinPolicy)
        : 'application';
    const motto = sanitizeText(input.motto ?? 'Fortune favors the bold.', 80) || 'Fortune favors the bold.';
    const description =
      sanitizeText(input.description ?? 'Chartered at The Pirate Assembly to sail and prosper together.', 280) ||
      'Chartered at The Pirate Assembly to sail and prosper together.';

    const now = Date.now();
    const guildId = `gld_${crypto.randomBytes(6).toString('hex')}`;
    const guild: StoredGuildRecord = {
      guildId,
      name,
      nameLower,
      tag,
      tagLower,
      emblemId,
      motto,
      description,
      category,
      joinPolicy,
      hqTheme: 'pirate_hideout',
      founderPlayerId: actor.playerId,
      founderName: actor.captainName,
      leaderPlayerId: actor.playerId,
      xp: 0,
      completedActivitiesCount: 0,
      createdAt: now,
      members: [
        {
          playerId: actor.playerId,
          username: actor.username,
          captainName: actor.captainName,
          level: actor.level,
          rank: 'guild_master',
          joinedAt: now,
          contributionXp: 0,
        },
      ],
      notices: [
        {
          noticeId: `ntc_${crypto.randomBytes(5).toString('hex')}`,
          guildId,
          title: 'Guild Charter Sealed',
          message: `${name} [${tag}] has been officially chartered at The Pirate Assembly by ${actor.captainName}.`,
          authorPlayerId: actor.playerId,
          authorCaptainName: actor.captainName,
          authorRank: 'guild_master',
          createdAt: now,
          expiresAt: null,
        },
      ],
      activityFeed: [
        {
          activityId: `act_${crypto.randomBytes(5).toString('hex')}`,
          type: 'member_joined',
          actorName: actor.captainName,
          summary: `${actor.captainName} founded ${name} [${tag}] at The Pirate Assembly.`,
          timestamp: now,
        },
      ],
      activeVoyages: [],
    };

    this.communityStore.state.guilds[guildId] = guild;
    this.communityStore.flushSync();
    return { ok: true, data: this.toGuildDetail(guild, actor.playerId) };
  }

  public applyToGuild(
    actor: PlayerAccountProfile,
    guildId: string,
    messageRaw?: string,
  ): SocialResult<{ joinedImmediately: boolean; guild?: GuildDetail; application?: GuildApplicationRecord }> {
    if (actor.isGuest) {
      return { ok: false, status: 403, error: 'Register a persistent Captain account to join a Pirate Guild.' };
    }
    if (this.getPlayerGuild(actor.playerId)) {
      return { ok: false, status: 409, error: 'You already belong to a guild.' };
    }
    const guild = this.communityStore.state.guilds[guildId];
    if (!guild) {
      return { ok: false, status: 404, error: 'Guild not found.' };
    }
    const levelSpec = computeGuildLevel(guild.xp);
    if (guild.members.length >= levelSpec.maxMembers) {
      return { ok: false, status: 409, error: 'This guild has reached its current member capacity.' };
    }
    if (guild.joinPolicy === 'invite_only') {
      return { ok: false, status: 403, error: 'This guild is invite-only. Request an invitation from an Officer.' };
    }
    if (this.isBlocked(guild.leaderPlayerId, actor.playerId)) {
      return { ok: false, status: 403, error: 'Unable to join this guild.' };
    }

    if (guild.joinPolicy === 'open') {
      guild.members.push({
        playerId: actor.playerId,
        username: actor.username,
        captainName: actor.captainName,
        level: actor.level,
        rank: 'recruit',
        joinedAt: Date.now(),
        contributionXp: 0,
      });
      this.pushGuildActivity(guild, 'member_joined', actor.captainName, `${actor.captainName} joined the guild.`);
      this.communityStore.flushSync();
      this.notifyGuildMembers(guild, 'New Guild Member', `${actor.captainName} joined ${guild.name}.`, actor.playerId);
      return { ok: true, data: { joinedImmediately: true, guild: this.toGuildDetail(guild, actor.playerId) } };
    }

    const dupApp = Object.values(this.communityStore.state.guildApplications).find(
      (a) => a.guildId === guildId && a.playerId === actor.playerId && a.status === 'pending',
    );
    if (dupApp) {
      return { ok: false, status: 409, error: 'You already have a pending application for this guild.' };
    }

    const appRec: GuildApplicationRecord = {
      applicationId: `gapp_${crypto.randomBytes(6).toString('hex')}`,
      guildId,
      playerId: actor.playerId,
      username: actor.username,
      captainName: actor.captainName,
      level: actor.level,
      message: sanitizeText(messageRaw ?? 'Ready to sail under the guild banner!', 180),
      status: 'pending',
      createdAt: Date.now(),
    };
    this.communityStore.state.guildApplications[appRec.applicationId] = appRec;
    this.communityStore.flushSync();
    this.notifyGuildMembers(guild, 'New Guild Application', `${actor.captainName} applied to join ${guild.name}.`);
    return { ok: true, data: { joinedImmediately: false, application: appRec } };
  }

  public reviewGuildApplication(
    actor: PlayerAccountProfile,
    guildId: string,
    applicationId: string,
    decision: 'accept' | 'reject',
  ): SocialResult<GuildDetail> {
    const guild = this.communityStore.state.guilds[guildId];
    if (!guild) return { ok: false, status: 404, error: 'Guild not found.' };
    const actorMember = guild.members.find((m) => m.playerId === actor.playerId);
    if (!actorMember || !hasGuildPermission(actorMember.rank, 'review_applications')) {
      return { ok: false, status: 403, error: 'Officer rank or higher is required to review applications.' };
    }

    const appRec = this.communityStore.state.guildApplications[applicationId];
    if (!appRec || appRec.guildId !== guildId || appRec.status !== 'pending') {
      return { ok: false, status: 404, error: 'Pending guild application not found.' };
    }

    if (decision === 'reject') {
      appRec.status = 'rejected';
      this.communityStore.flushSync();
      return { ok: true, data: this.toGuildDetail(guild, actor.playerId) };
    }

    if (this.getPlayerGuild(appRec.playerId)) {
      appRec.status = 'rejected';
      this.communityStore.flushSync();
      return { ok: false, status: 409, error: 'Applicant has already joined another guild.' };
    }
    const levelSpec = computeGuildLevel(guild.xp);
    if (guild.members.length >= levelSpec.maxMembers) {
      return { ok: false, status: 409, error: 'Guild roster is full.' };
    }

    appRec.status = 'accepted';
    const targetAcc = this.getAccountOrLive(appRec.playerId);
    guild.members.push({
      playerId: appRec.playerId,
      username: targetAcc?.username ?? appRec.username,
      captainName: targetAcc?.captainName ?? appRec.captainName,
      level: targetAcc?.level ?? appRec.level,
      rank: 'recruit',
      joinedAt: Date.now(),
      contributionXp: 0,
    });
    this.pushGuildActivity(
      guild,
      'member_joined',
      actor.captainName,
      `${appRec.captainName} was welcomed into ${guild.name} by ${actor.captainName}.`,
    );
    this.communityStore.flushSync();

    this.pushFn([appRec.playerId], {
      type: 'social:notification',
      kind: 'guild_update',
      title: 'Guild Application Accepted',
      detail: `You are now a Recruit of ${guild.name} [${guild.tag}]!`,
    });

    return { ok: true, data: this.toGuildDetail(guild, actor.playerId) };
  }

  public inviteToGuild(
    actor: PlayerAccountProfile,
    guildId: string,
    targetIdentifier: string,
  ): SocialResult<GuildInviteRecord> {
    const guild = this.communityStore.state.guilds[guildId];
    if (!guild) return { ok: false, status: 404, error: 'Guild not found.' };
    const actorMember = guild.members.find((m) => m.playerId === actor.playerId);
    if (!actorMember || !hasGuildPermission(actorMember.rank, 'invite_member')) {
      return { ok: false, status: 403, error: 'Officer rank or higher is required to invite new captains.' };
    }

    const cleanTarget = sanitizeText(targetIdentifier, 48);
    const targetRec =
      this.worldStore.getAccountById(cleanTarget) ?? this.worldStore.getAccountByUsername(cleanTarget);
    if (!targetRec) return { ok: false, status: 404, error: 'Captain not found.' };
    const targetId = targetRec.profile.playerId;

    if (this.isEitherBlocked(actor.playerId, targetId)) {
      return { ok: false, status: 403, error: 'Cannot invite this captain.' };
    }
    if (this.getPlayerGuild(targetId)) {
      return { ok: false, status: 409, error: 'That captain already belongs to a guild.' };
    }
    const targetExtras = this.communityStore.getOrCreateProfileExtras(targetId);
    if (
      targetExtras.privacy.invitePermission === 'nobody' ||
      (targetExtras.privacy.invitePermission === 'friends_only' && !this.areFriends(actor.playerId, targetId))
    ) {
      return { ok: false, status: 403, error: 'That captain has restricted guild invitations.' };
    }

    const dup = Object.values(this.communityStore.state.guildInvites).find(
      (i) => i.guildId === guildId && i.targetPlayerId === targetId && i.status === 'pending',
    );
    if (dup) {
      return { ok: false, status: 409, error: 'A guild invitation is already pending for this captain.' };
    }

    const invite: GuildInviteRecord = {
      inviteId: `ginv_${crypto.randomBytes(6).toString('hex')}`,
      guildId,
      guildName: guild.name,
      guildTag: guild.tag,
      invitedByPlayerId: actor.playerId,
      invitedByCaptainName: actor.captainName,
      targetPlayerId: targetId,
      status: 'pending',
      createdAt: Date.now(),
    };
    this.communityStore.state.guildInvites[invite.inviteId] = invite;
    this.communityStore.flushSync();

    this.pushFn([targetId], {
      type: 'social:notification',
      kind: 'guild_update',
      title: 'Guild Invitation',
      detail: `${actor.captainName} invited you to join ${guild.name} [${guild.tag}].`,
    });

    return { ok: true, data: invite };
  }

  public respondGuildInvite(
    actor: PlayerAccountProfile,
    inviteId: string,
    action: 'accept' | 'decline',
  ): SocialResult<{ guild: GuildDetail | null }> {
    const invite = this.communityStore.state.guildInvites[inviteId];
    if (!invite || invite.targetPlayerId !== actor.playerId || invite.status !== 'pending') {
      return { ok: false, status: 404, error: 'Pending guild invitation not found.' };
    }

    if (action === 'decline') {
      invite.status = 'declined';
      this.communityStore.flushSync();
      return { ok: true, data: { guild: null } };
    }

    if (this.getPlayerGuild(actor.playerId)) {
      return { ok: false, status: 409, error: 'Leave your current guild before accepting an invitation.' };
    }
    const guild = this.communityStore.state.guilds[invite.guildId];
    if (!guild) {
      invite.status = 'declined';
      this.communityStore.flushSync();
      return { ok: false, status: 404, error: 'That guild no longer exists.' };
    }
    const levelSpec = computeGuildLevel(guild.xp);
    if (guild.members.length >= levelSpec.maxMembers) {
      return { ok: false, status: 409, error: 'Guild is currently full.' };
    }

    invite.status = 'accepted';
    guild.members.push({
      playerId: actor.playerId,
      username: actor.username,
      captainName: actor.captainName,
      level: actor.level,
      rank: 'recruit',
      joinedAt: Date.now(),
      contributionXp: 0,
    });
    this.pushGuildActivity(guild, 'member_joined', actor.captainName, `${actor.captainName} accepted an invitation and joined.`);
    this.communityStore.flushSync();
    this.notifyGuildMembers(guild, 'New Guild Member', `${actor.captainName} joined ${guild.name}.`, actor.playerId);
    return { ok: true, data: { guild: this.toGuildDetail(guild, actor.playerId) } };
  }

  public changeMemberRank(
    actor: PlayerAccountProfile,
    guildId: string,
    targetPlayerId: string,
    newRank: GuildRank,
  ): SocialResult<GuildDetail> {
    if (!ALLOWED_RANKS.includes(newRank) || newRank === 'guild_master') {
      return { ok: false, status: 400, error: 'Invalid rank. Use leadership transfer to appoint a new Guild Master.' };
    }
    const guild = this.communityStore.state.guilds[guildId];
    if (!guild) return { ok: false, status: 404, error: 'Guild not found.' };
    const actorMem = guild.members.find((m) => m.playerId === actor.playerId);
    const targetMem = guild.members.find((m) => m.playerId === targetPlayerId);
    if (!actorMem || !targetMem) {
      return { ok: false, status: 404, error: 'Guild member not found.' };
    }
    if (!hasGuildPermission(actorMem.rank, 'promote_demote')) {
      return { ok: false, status: 403, error: 'Admiral or Guild Master rank is required to change member ranks.' };
    }
    if (!canManageTargetRank(actorMem.rank, targetMem.rank) || !canManageTargetRank(actorMem.rank, newRank)) {
      return { ok: false, status: 403, error: 'You can only assign ranks strictly below your own guild rank.' };
    }

    const oldRank = targetMem.rank;
    targetMem.rank = newRank;
    this.pushGuildActivity(
      guild,
      'rank_changed',
      actor.captainName,
      `${targetMem.captainName} rank changed from ${GUILD_RANK_LABELS[oldRank]} to ${GUILD_RANK_LABELS[newRank]}.`,
    );
    this.communityStore.flushSync();
    return { ok: true, data: this.toGuildDetail(guild, actor.playerId) };
  }

  public removeGuildMember(
    actor: PlayerAccountProfile,
    guildId: string,
    targetPlayerId: string,
  ): SocialResult<GuildDetail> {
    const guild = this.communityStore.state.guilds[guildId];
    if (!guild) return { ok: false, status: 404, error: 'Guild not found.' };
    const actorMem = guild.members.find((m) => m.playerId === actor.playerId);
    const targetMem = guild.members.find((m) => m.playerId === targetPlayerId);
    if (!actorMem || !targetMem) return { ok: false, status: 404, error: 'Guild member not found.' };
    if (targetPlayerId === actor.playerId) {
      return { ok: false, status: 400, error: 'Use Leave Guild to depart on your own.' };
    }
    if (!hasGuildPermission(actorMem.rank, 'remove_member')) {
      return { ok: false, status: 403, error: 'You do not have permission to remove members from this guild.' };
    }
    if (!canManageTargetRank(actorMem.rank, targetMem.rank)) {
      return { ok: false, status: 403, error: 'You cannot remove a member of equal or higher rank.' };
    }

    guild.members = guild.members.filter((m) => m.playerId !== targetPlayerId);
    this.pushGuildActivity(
      guild,
      'member_left',
      actor.captainName,
      `${targetMem.captainName} was removed from the guild by ${actor.captainName}.`,
    );
    this.communityStore.flushSync();
    return { ok: true, data: this.toGuildDetail(guild, actor.playerId) };
  }

  public transferLeadership(
    actor: PlayerAccountProfile,
    guildId: string,
    newLeaderPlayerId: string,
  ): SocialResult<GuildDetail> {
    const guild = this.communityStore.state.guilds[guildId];
    if (!guild) return { ok: false, status: 404, error: 'Guild not found.' };
    const actorMem = guild.members.find((m) => m.playerId === actor.playerId);
    if (!actorMem || !hasGuildPermission(actorMem.rank, 'transfer_leadership')) {
      return { ok: false, status: 403, error: 'Only the Guild Master can transfer leadership.' };
    }
    const targetMem = guild.members.find((m) => m.playerId === newLeaderPlayerId);
    if (!targetMem || targetMem.playerId === actor.playerId) {
      return { ok: false, status: 404, error: 'Choose another member of your guild to become Guild Master.' };
    }

    actorMem.rank = 'admiral';
    targetMem.rank = 'guild_master';
    guild.leaderPlayerId = targetMem.playerId;
    this.pushGuildActivity(
      guild,
      'leadership_transferred',
      actor.captainName,
      `${actor.captainName} transferred Guild Master command to ${targetMem.captainName}.`,
    );
    this.communityStore.flushSync();
    this.notifyGuildMembers(guild, 'Guild Leadership Changed', `${targetMem.captainName} is now Guild Master of ${guild.name}.`);
    return { ok: true, data: this.toGuildDetail(guild, actor.playerId) };
  }

  public leaveGuild(actor: PlayerAccountProfile, guildId: string): SocialResult<{ disbanded: boolean }> {
    const guild = this.communityStore.state.guilds[guildId];
    if (!guild) return { ok: false, status: 404, error: 'Guild not found.' };
    const mem = guild.members.find((m) => m.playerId === actor.playerId);
    if (!mem) return { ok: false, status: 404, error: 'You are not a member of this guild.' };

    if (mem.rank === 'guild_master') {
      if (guild.members.length > 1) {
        return {
          ok: false,
          status: 400,
          error: 'Transfer Guild Master leadership to another captain or disband the guild before leaving.',
        };
      }
      delete this.communityStore.state.guilds[guildId];
      delete this.communityStore.state.guildChats[guildId];
      this.communityStore.flushSync();
      return { ok: true, data: { disbanded: true } };
    }

    guild.members = guild.members.filter((m) => m.playerId !== actor.playerId);
    this.pushGuildActivity(guild, 'member_left', actor.captainName, `${actor.captainName} departed the guild.`);
    this.communityStore.flushSync();
    return { ok: true, data: { disbanded: false } };
  }

  public disbandGuild(
    actor: PlayerAccountProfile,
    guildId: string,
    confirmGuildName: string,
  ): SocialResult<{ disbanded: boolean }> {
    const guild = this.communityStore.state.guilds[guildId];
    if (!guild) return { ok: false, status: 404, error: 'Guild not found.' };
    const actorMem = guild.members.find((m) => m.playerId === actor.playerId);
    if (!actorMem || !hasGuildPermission(actorMem.rank, 'disband_guild')) {
      return { ok: false, status: 403, error: 'Only the Guild Master can disband the guild.' };
    }
    if (String(confirmGuildName ?? '').trim().toLowerCase() !== guild.nameLower) {
      return { ok: false, status: 400, error: `Type "${guild.name}" exactly to confirm disbanding the guild.` };
    }

    delete this.communityStore.state.guilds[guildId];
    delete this.communityStore.state.guildChats[guildId];
    for (const [appId, app] of Object.entries(this.communityStore.state.guildApplications)) {
      if (app.guildId === guildId) delete this.communityStore.state.guildApplications[appId];
    }
    for (const [invId, inv] of Object.entries(this.communityStore.state.guildInvites)) {
      if (inv.guildId === guildId) delete this.communityStore.state.guildInvites[invId];
    }
    this.communityStore.flushSync();
    return { ok: true, data: { disbanded: true } };
  }

  public updateGuildSettings(
    actor: PlayerAccountProfile,
    guildId: string,
    patch: {
      motto?: string;
      description?: string;
      joinPolicy?: string;
      emblemId?: string;
      hqTheme?: string;
      category?: string;
    },
  ): SocialResult<GuildDetail> {
    const guild = this.communityStore.state.guilds[guildId];
    if (!guild) return { ok: false, status: 404, error: 'Guild not found.' };
    const actorMem = guild.members.find((m) => m.playerId === actor.playerId);
    if (!actorMem || !hasGuildPermission(actorMem.rank, 'manage_settings')) {
      return { ok: false, status: 403, error: 'Admiral or Guild Master rank is required to edit guild settings.' };
    }

    if (typeof patch.motto === 'string') {
      const m = sanitizeText(patch.motto, 80);
      if (m.length >= 2) guild.motto = m;
    }
    if (typeof patch.description === 'string') {
      const d = sanitizeText(patch.description, 280);
      if (d.length >= 4) guild.description = d;
    }
    if (patch.joinPolicy && ALLOWED_JOIN_POLICIES.has(patch.joinPolicy)) {
      guild.joinPolicy = patch.joinPolicy as GuildJoinPolicy;
    }
    if (patch.emblemId && ALLOWED_EMBLEMS.has(patch.emblemId)) {
      guild.emblemId = patch.emblemId as CaptainEmblemId;
    }
    if (patch.category && ALLOWED_CATEGORIES.has(patch.category)) {
      guild.category = patch.category as GuildCategory;
    }
    if (typeof patch.hqTheme === 'string') {
      const themeSpec = GUILD_HQ_THEMES.find((t) => t.id === patch.hqTheme);
      const levelSpec = computeGuildLevel(guild.xp);
      if (!themeSpec) {
        return { ok: false, status: 400, error: 'Invalid headquarters theme.' };
      }
      if (levelSpec.level < themeSpec.minGuildLevel) {
        return {
          ok: false,
          status: 403,
          error: `${themeSpec.label} unlocks at Guild Level ${themeSpec.minGuildLevel}.`,
        };
      }
      guild.hqTheme = themeSpec.id as GuildHqThemeId;
      this.pushGuildActivity(guild, 'hq_updated', actor.captainName, `Guild Headquarters updated to ${themeSpec.label}.`);
    }

    this.communityStore.flushSync();
    return { ok: true, data: this.toGuildDetail(guild, actor.playerId) };
  }

  public publishGuildNotice(
    actor: PlayerAccountProfile,
    guildId: string,
    titleRaw: string,
    messageRaw: string,
    expiresInHours?: number,
  ): SocialResult<GuildDetail> {
    const guild = this.communityStore.state.guilds[guildId];
    if (!guild) return { ok: false, status: 404, error: 'Guild not found.' };
    const actorMem = guild.members.find((m) => m.playerId === actor.playerId);
    if (!actorMem || !hasGuildPermission(actorMem.rank, 'publish_notice')) {
      return { ok: false, status: 403, error: 'Officer rank or higher is required to publish guild notices.' };
    }
    if (!this.auth.checkRateLimit(`notice:${actor.playerId}`, 6, 300_000)) {
      return { ok: false, status: 429, error: 'Notice board rate limit reached. Wait a few minutes before posting again.' };
    }

    const title = sanitizeText(titleRaw, 64);
    const message = sanitizeText(messageRaw, 320);
    if (title.length < 3 || message.length < 5) {
      return { ok: false, status: 400, error: 'Notice title (3+ chars) and message (5+ chars) are required.' };
    }

    const now = Date.now();
    const ttlHours =
      typeof expiresInHours === 'number' && Number.isFinite(expiresInHours) && expiresInHours > 0
        ? Math.min(720, expiresInHours)
        : null;

    const notice: GuildNoticeRecord = {
      noticeId: `ntc_${crypto.randomBytes(5).toString('hex')}`,
      guildId,
      title,
      message,
      authorPlayerId: actor.playerId,
      authorCaptainName: actor.captainName,
      authorRank: actorMem.rank,
      createdAt: now,
      expiresAt: ttlHours ? now + ttlHours * 3_600_000 : null,
    };
    guild.notices.unshift(notice);
    if (guild.notices.length > 25) guild.notices = guild.notices.slice(0, 25);
    this.pushGuildActivity(guild, 'notice_posted', actor.captainName, `Posted guild notice: "${title}".`);
    this.communityStore.flushSync();
    this.notifyGuildMembers(guild, `Guild Notice: ${title}`, `${actor.captainName} posted a new notice.`, actor.playerId);
    return { ok: true, data: this.toGuildDetail(guild, actor.playerId) };
  }

  public deleteGuildNotice(
    actor: PlayerAccountProfile,
    guildId: string,
    noticeId: string,
  ): SocialResult<GuildDetail> {
    const guild = this.communityStore.state.guilds[guildId];
    if (!guild) return { ok: false, status: 404, error: 'Guild not found.' };
    const actorMem = guild.members.find((m) => m.playerId === actor.playerId);
    if (!actorMem || !hasGuildPermission(actorMem.rank, 'delete_notice')) {
      return { ok: false, status: 403, error: 'Officer rank or higher is required to remove guild notices.' };
    }
    const before = guild.notices.length;
    guild.notices = guild.notices.filter((n) => n.noticeId !== noticeId);
    if (guild.notices.length === before) {
      return { ok: false, status: 404, error: 'Guild notice not found.' };
    }
    this.communityStore.flushSync();
    return { ok: true, data: this.toGuildDetail(guild, actor.playerId) };
  }

  public startGuildVoyage(
    actor: PlayerAccountProfile,
    guildId: string,
    voyageType: GuildVoyageType,
  ): SocialResult<GuildDetail> {
    const guild = this.communityStore.state.guilds[guildId];
    if (!guild) return { ok: false, status: 404, error: 'Guild not found.' };
    const actorMem = guild.members.find((m) => m.playerId === actor.playerId);
    if (!actorMem || !hasGuildPermission(actorMem.rank, 'manage_voyages')) {
      return { ok: false, status: 403, error: 'Veteran rank or higher is required to launch Guild Voyages.' };
    }

    const template = GUILD_VOYAGE_TEMPLATES.find((t) => t.type === voyageType);
    if (!template) return { ok: false, status: 400, error: 'Unknown guild voyage type.' };

    const levelSpec = computeGuildLevel(guild.xp);
    const activeIncomplete = guild.activeVoyages.filter((v) => v.completedAt === null);
    if (activeIncomplete.length >= levelSpec.activeVoyageSlots) {
      return {
        ok: false,
        status: 409,
        error: `Guild Level ${levelSpec.level} supports up to ${levelSpec.activeVoyageSlots} active guild voyage(s). Complete one first.`,
      };
    }

    const voyage: ActiveGuildVoyage = {
      voyageId: `gvoy_${crypto.randomBytes(5).toString('hex')}`,
      guildId,
      type: template.type,
      title: template.title,
      difficulty: template.difficulty,
      startedByPlayerId: actor.playerId,
      startedByName: actor.captainName,
      startedAt: Date.now(),
      targetProgress: template.targetProgress,
      currentProgress: 0,
      unitLabel: template.unitLabel,
      guildXpReward: template.guildXpReward,
      captainGoldReward: template.captainGoldReward,
      contributors: {},
      completedAt: null,
      claimedRewardPlayerIds: [],
    };
    guild.activeVoyages.unshift(voyage);
    if (guild.activeVoyages.length > 15) guild.activeVoyages = guild.activeVoyages.slice(0, 15);
    this.pushGuildActivity(guild, 'voyage_started', actor.captainName, `Launched Guild Voyage: ${template.title}.`);
    this.communityStore.flushSync();
    this.notifyGuildMembers(guild, 'Guild Voyage Launched', `${actor.captainName} started ${template.title}.`, actor.playerId);
    return { ok: true, data: this.toGuildDetail(guild, actor.playerId) };
  }

  public contributeToGuildVoyage(
    actor: PlayerAccountProfile,
    guildId: string,
    voyageId: string,
  ): SocialResult<{ guild: GuildDetail; completedNow: boolean; guildXpAwarded: number }> {
    const guild = this.communityStore.state.guilds[guildId];
    if (!guild) return { ok: false, status: 404, error: 'Guild not found.' };
    const actorMem = guild.members.find((m) => m.playerId === actor.playerId);
    if (!actorMem || !hasGuildPermission(actorMem.rank, 'participate_voyage')) {
      return { ok: false, status: 403, error: 'Only guild members can contribute to guild voyages.' };
    }
    const voyage = guild.activeVoyages.find((v) => v.voyageId === voyageId);
    if (!voyage) return { ok: false, status: 404, error: 'Guild voyage not found.' };
    if (voyage.completedAt !== null) {
      return { ok: false, status: 409, error: 'This guild voyage is already complete.' };
    }

    // Anti-farm cooldown per player per voyage (1.5s minimum between logged legs)
    const cooldownKey = `${actor.playerId}:${voyageId}`;
    const lastAt = this.lastVoyageContribAt.get(cooldownKey) ?? 0;
    const now = Date.now();
    if (now - lastAt < 1500) {
      return { ok: false, status: 429, error: 'Please wait a moment before logging another voyage milestone.' };
    }
    this.lastVoyageContribAt.set(cooldownKey, now);

    voyage.currentProgress = Math.min(voyage.targetProgress, voyage.currentProgress + 1);
    voyage.contributors[actor.playerId] = (voyage.contributors[actor.playerId] ?? 0) + 1;

    // Advance Guild War community event automatically if enrolled
    this.recordVerifiedGameplayEvent(actor.playerId, 'guild_voyage_progress', 1, 'guild_voyage');

    let completedNow = false;
    let guildXpAwarded = 0;

    if (voyage.currentProgress >= voyage.targetProgress) {
      voyage.completedAt = now;
      completedNow = true;
      guildXpAwarded = voyage.guildXpReward;
      const prevLevel = computeGuildLevel(guild.xp).level;
      guild.xp += guildXpAwarded;
      guild.completedActivitiesCount += 1;
      const newLevelSpec = computeGuildLevel(guild.xp);

      for (const [pid, count] of Object.entries(voyage.contributors)) {
        const member = guild.members.find((m) => m.playerId === pid);
        if (member) {
          member.contributionXp += Math.round((guildXpAwarded * count) / voyage.targetProgress);
        }
      }

      this.pushGuildActivity(
        guild,
        'voyage_completed',
        actor.captainName,
        `Completed ${voyage.title}! Earned +${guildXpAwarded} Guild XP.`,
      );
      if (newLevelSpec.level > prevLevel) {
        this.pushGuildActivity(
          guild,
          'level_up',
          guild.name,
          `${guild.name} reached Guild Level ${newLevelSpec.level} (${newLevelSpec.title}) — Unlocked ${newLevelSpec.unlockLabel}!`,
        );
      }

      this.recordGuildScoreEvent(guild.guildId, actor.playerId, guildXpAwarded, `guild_voyage:${voyage.type}`);
      this.notifyGuildMembers(
        guild,
        'Guild Voyage Complete!',
        `${voyage.title} finished (+${guildXpAwarded} Guild XP). Participants can claim their share!`,
      );
    }

    this.communityStore.flushSync();
    return {
      ok: true,
      data: {
        guild: this.toGuildDetail(guild, actor.playerId),
        completedNow,
        guildXpAwarded,
      },
    };
  }

  public claimGuildVoyageReward(
    actor: PlayerAccountProfile,
    guildId: string,
    voyageId: string,
  ): SocialResult<{ goldAwarded: number; guild: GuildDetail }> {
    const guild = this.communityStore.state.guilds[guildId];
    if (!guild) return { ok: false, status: 404, error: 'Guild not found.' };
    if (!guild.members.some((m) => m.playerId === actor.playerId)) {
      return { ok: false, status: 403, error: 'Only guild members can claim guild rewards.' };
    }
    const voyage = guild.activeVoyages.find((v) => v.voyageId === voyageId);
    if (!voyage || voyage.completedAt === null) {
      return { ok: false, status: 400, error: 'Guild voyage must be completed before claiming rewards.' };
    }
    if (!voyage.contributors[actor.playerId]) {
      return { ok: false, status: 403, error: 'Only captains who contributed to this voyage may claim its payout.' };
    }
    if (voyage.claimedRewardPlayerIds.includes(actor.playerId)) {
      return { ok: false, status: 409, error: 'You have already claimed your reward for this guild voyage.' };
    }

    voyage.claimedRewardPlayerIds.push(actor.playerId);
    const live = this.getAccountOrLive(actor.playerId);
    if (live) {
      live.gold += voyage.captainGoldReward;
      this.auth.persistProfile(live);
    }
    const extras = this.communityStore.getOrCreateProfileExtras(actor.playerId);
    extras.stats.voyagesCompleted += 1;
    extras.stats.totalGoldEarned += voyage.captainGoldReward;
    this.communityStore.flushSync();

    return {
      ok: true,
      data: {
        goldAwarded: voyage.captainGoldReward,
        guild: this.toGuildDetail(guild, actor.playerId),
      },
    };
  }

  /* ======================== 10. PLAYER CREWS & PARTY SYSTEM ======================== */

  public getPartyAndInvites(viewerId: string): {
    party: PartyRecord | null;
    invites: PartyInviteRecord[];
  } {
    const rawParty = this.getPlayerParty(viewerId);
    const party = rawParty
      ? {
          ...rawParty,
          members: rawParty.members.map((m) => ({
            ...m,
            presence: this.computeVisiblePresence(m.playerId, viewerId),
            sessionId: this.presenceProvider.getOceanPresence(m.playerId)?.sessionId ?? null,
          })),
        }
      : null;

    const invites = Object.values(this.communityStore.state.partyInvites)
      .filter((i) => i.toPlayerId === viewerId && i.status === 'pending')
      .sort((a, b) => b.createdAt - a.createdAt);

    return { party, invites };
  }

  public createParty(actor: PlayerAccountProfile, nameRaw?: string): SocialResult<PartyRecord> {
    if (this.getPlayerParty(actor.playerId)) {
      return { ok: false, status: 409, error: 'You are already in a party. Leave your current party first.' };
    }
    const partyId = `pty_${crypto.randomBytes(6).toString('hex')}`;
    const name = sanitizeText(nameRaw ?? `${actor.captainName}'s Crew`, 32) || `${actor.captainName}'s Crew`;
    const party: PartyRecord = {
      partyId,
      name,
      leaderPlayerId: actor.playerId,
      maxMembers: 4,
      sessionId: this.presenceProvider.getOceanPresence(actor.playerId)?.sessionId ?? null,
      sessionInviteCode: null,
      members: [
        {
          playerId: actor.playerId,
          username: actor.username,
          captainName: actor.captainName,
          level: actor.level,
          role: 'leader',
          presence: this.computeRawPresence(actor.playerId),
          sessionId: this.presenceProvider.getOceanPresence(actor.playerId)?.sessionId ?? null,
        },
      ],
      createdAt: Date.now(),
    };
    this.communityStore.state.parties[partyId] = party;
    this.communityStore.flushSync();
    return { ok: true, data: party };
  }

  public inviteToParty(actor: PlayerAccountProfile, targetIdentifier: string): SocialResult<PartyInviteRecord> {
    const party = this.getPlayerParty(actor.playerId);
    if (!party) return { ok: false, status: 404, error: 'Create a party before inviting captains.' };
    if (party.leaderPlayerId !== actor.playerId) {
      return { ok: false, status: 403, error: 'Only the party leader can invite players.' };
    }
    if (party.members.length >= party.maxMembers) {
      return { ok: false, status: 409, error: 'Your party is already full (4 captains max).' };
    }

    const cleanTarget = sanitizeText(targetIdentifier, 48);
    const targetRec =
      this.worldStore.getAccountById(cleanTarget) ?? this.worldStore.getAccountByUsername(cleanTarget);
    if (!targetRec) return { ok: false, status: 404, error: 'Captain not found.' };
    const targetId = targetRec.profile.playerId;

    if (targetId === actor.playerId) return { ok: false, status: 400, error: 'You are already in this party.' };
    if (this.isEitherBlocked(actor.playerId, targetId)) {
      return { ok: false, status: 403, error: 'Cannot invite this captain.' };
    }
    if (this.getPlayerParty(targetId)) {
      return { ok: false, status: 409, error: 'That captain is already in another party.' };
    }
    const targetExtras = this.communityStore.getOrCreateProfileExtras(targetId);
    if (
      targetExtras.privacy.invitePermission === 'nobody' ||
      (targetExtras.privacy.invitePermission === 'friends_only' && !this.areFriends(actor.playerId, targetId))
    ) {
      return { ok: false, status: 403, error: 'That captain is not accepting party invitations.' };
    }

    const dup = Object.values(this.communityStore.state.partyInvites).find(
      (i) => i.partyId === party.partyId && i.toPlayerId === targetId && i.status === 'pending',
    );
    if (dup) return { ok: false, status: 409, error: 'A party invite is already pending for this captain.' };

    const invite: PartyInviteRecord = {
      inviteId: `pinv_${crypto.randomBytes(6).toString('hex')}`,
      partyId: party.partyId,
      partyName: party.name,
      fromPlayerId: actor.playerId,
      fromCaptainName: actor.captainName,
      toPlayerId: targetId,
      status: 'pending',
      createdAt: Date.now(),
    };
    this.communityStore.state.partyInvites[invite.inviteId] = invite;
    this.communityStore.flushSync();

    this.pushFn([targetId], {
      type: 'social:notification',
      kind: 'party_invite',
      title: 'Party Invitation',
      detail: `${actor.captainName} invited you to join party "${party.name}".`,
    });

    return { ok: true, data: invite };
  }

  public respondPartyInvite(
    actor: PlayerAccountProfile,
    inviteId: string,
    action: 'accept' | 'decline',
  ): SocialResult<{ party: PartyRecord | null }> {
    const invite = this.communityStore.state.partyInvites[inviteId];
    if (!invite || invite.toPlayerId !== actor.playerId || invite.status !== 'pending') {
      return { ok: false, status: 404, error: 'Pending party invite not found.' };
    }
    if (action === 'decline') {
      invite.status = 'declined';
      this.communityStore.flushSync();
      return { ok: true, data: { party: null } };
    }
    if (this.getPlayerParty(actor.playerId)) {
      return { ok: false, status: 409, error: 'Leave your current party before joining another.' };
    }
    const party = this.communityStore.state.parties[invite.partyId];
    if (!party) {
      invite.status = 'declined';
      this.communityStore.flushSync();
      return { ok: false, status: 404, error: 'That party has already disbanded.' };
    }
    if (party.members.length >= party.maxMembers) {
      return { ok: false, status: 409, error: 'Party is full.' };
    }

    invite.status = 'accepted';
    party.members.push({
      playerId: actor.playerId,
      username: actor.username,
      captainName: actor.captainName,
      level: actor.level,
      role: 'member',
      presence: this.computeRawPresence(actor.playerId),
      sessionId: this.presenceProvider.getOceanPresence(actor.playerId)?.sessionId ?? null,
    });
    this.communityStore.flushSync();

    this.pushFn(
      party.members.map((m) => m.playerId).filter((id) => id !== actor.playerId),
      {
        type: 'social:notification',
        kind: 'party_update',
        title: 'Party Member Joined',
        detail: `${actor.captainName} joined ${party.name}.`,
      },
    );
    return { ok: true, data: { party } };
  }

  public leaveParty(actor: PlayerAccountProfile): SocialResult<{ disbanded: boolean }> {
    const party = this.getPlayerParty(actor.playerId);
    if (!party) return { ok: false, status: 404, error: 'You are not in a party.' };
    party.members = party.members.filter((m) => m.playerId !== actor.playerId);
    if (party.members.length === 0) {
      delete this.communityStore.state.parties[party.partyId];
      delete this.communityStore.state.partyChats[party.partyId];
      this.communityStore.flushSync();
      return { ok: true, data: { disbanded: true } };
    }
    if (party.leaderPlayerId === actor.playerId) {
      party.leaderPlayerId = party.members[0].playerId;
      party.members[0].role = 'leader';
    }
    this.communityStore.flushSync();
    return { ok: true, data: { disbanded: false } };
  }

  public kickPartyMember(actor: PlayerAccountProfile, targetPlayerId: string): SocialResult<PartyRecord> {
    const party = this.getPlayerParty(actor.playerId);
    if (!party) return { ok: false, status: 404, error: 'You are not in a party.' };
    if (party.leaderPlayerId !== actor.playerId) {
      return { ok: false, status: 403, error: 'Only the party leader can kick members.' };
    }
    if (targetPlayerId === actor.playerId) {
      return { ok: false, status: 400, error: 'Use Leave Party to exit.' };
    }
    if (!party.members.some((m) => m.playerId === targetPlayerId)) {
      return { ok: false, status: 404, error: 'Member not found in party.' };
    }
    party.members = party.members.filter((m) => m.playerId !== targetPlayerId);
    this.communityStore.flushSync();
    return { ok: true, data: party };
  }

  public transferPartyLeader(actor: PlayerAccountProfile, targetPlayerId: string): SocialResult<PartyRecord> {
    const party = this.getPlayerParty(actor.playerId);
    if (!party) return { ok: false, status: 404, error: 'You are not in a party.' };
    if (party.leaderPlayerId !== actor.playerId) {
      return { ok: false, status: 403, error: 'Only the party leader can transfer leadership.' };
    }
    const target = party.members.find((m) => m.playerId === targetPlayerId);
    if (!target || target.playerId === actor.playerId) {
      return { ok: false, status: 404, error: 'Select another party member to lead.' };
    }
    for (const m of party.members) {
      m.role = m.playerId === targetPlayerId ? 'leader' : 'member';
    }
    party.leaderPlayerId = targetPlayerId;
    this.communityStore.flushSync();
    return { ok: true, data: party };
  }

  public launchPartyOceanSession(actor: PlayerAccountProfile): SocialResult<{ party: PartyRecord; session: OceanSessionSummary }> {
    const party = this.getPlayerParty(actor.playerId);
    if (!party) return { ok: false, status: 404, error: 'Create or join a party first.' };
    if (party.leaderPlayerId !== actor.playerId) {
      return { ok: false, status: 403, error: 'Only the party leader can launch a cooperative ocean session.' };
    }
    const session = this.presenceProvider.createPartySession({
      name: `${party.name} Voyage`,
      hostCaptainName: actor.captainName,
      visibility: 'private',
      maxPlayers: Math.max(4, party.maxMembers),
    });
    party.sessionId = session.sessionId;
    party.sessionInviteCode = session.inviteCode ?? null;
    this.communityStore.flushSync();

    this.pushFn(
      party.members.map((m) => m.playerId),
      {
        type: 'social:notification',
        kind: 'party_update',
        title: 'Cooperative Ocean Ready!',
        detail: `${actor.captainName} launched "${session.name}" (Code: ${session.inviteCode ?? 'OPEN'}).`,
      },
    );

    return { ok: true, data: { party, session } };
  }

  /* ======================== 9. MULTI-CHANNEL SOCIAL COMMUNICATION ======================== */

  public sendSocialChat(
    actor: PlayerAccountProfile,
    channel: SocialChatChannel,
    textRaw: string,
    targetPlayerId?: string,
  ): SocialResult<SocialChatMessage> {
    const cleanText = sanitizeText(textRaw, CHAT_MAX_LEN);
    if (!cleanText) {
      return { ok: false, status: 400, error: 'Message cannot be empty.' };
    }

    const now = Date.now();
    const hits = (this.chatHits.get(actor.playerId) ?? []).filter((t) => now - t < 15_000);
    if (hits.length >= 8) {
      return { ok: false, status: 429, error: 'You are sending messages too quickly. Please wait a few seconds.' };
    }
    const prev = this.lastChatText.get(actor.playerId);
    if (prev && prev.text.toLowerCase() === cleanText.toLowerCase() && now - prev.at < 8_000) {
      return { ok: false, status: 429, error: 'Duplicate spam message blocked. Wait a moment before repeating.' };
    }

    const guild = this.getPlayerGuild(actor.playerId);
    const baseMsg: SocialChatMessage = {
      id: `schat_${crypto.randomBytes(6).toString('hex')}`,
      channel,
      senderId: actor.playerId,
      senderName: actor.captainName,
      senderGuildTag: guild?.tag ?? null,
      text: cleanText,
      timestamp: now,
    };

    if (channel === 'global') {
      hits.push(now);
      this.chatHits.set(actor.playerId, hits);
      this.lastChatText.set(actor.playerId, { text: cleanText, at: now });
      this.communityStore.appendChatMessage(baseMsg);
      this.pushFn('all', { type: 'social:chat_message', message: baseMsg });
      return { ok: true, data: baseMsg };
    }

    if (channel === 'guild') {
      if (!guild) {
        return { ok: false, status: 403, error: 'Join a Pirate Guild to use Guild Chat.' };
      }
      baseMsg.guildId = guild.guildId;
      hits.push(now);
      this.chatHits.set(actor.playerId, hits);
      this.lastChatText.set(actor.playerId, { text: cleanText, at: now });
      this.communityStore.appendChatMessage(baseMsg);
      this.pushFn(
        guild.members.map((m) => m.playerId),
        { type: 'social:chat_message', message: baseMsg },
      );
      return { ok: true, data: baseMsg };
    }

    if (channel === 'party') {
      const party = this.getPlayerParty(actor.playerId);
      if (!party) {
        return { ok: false, status: 403, error: 'Create or join a Party to use Party Chat.' };
      }
      baseMsg.partyId = party.partyId;
      hits.push(now);
      this.chatHits.set(actor.playerId, hits);
      this.lastChatText.set(actor.playerId, { text: cleanText, at: now });
      this.communityStore.appendChatMessage(baseMsg);
      this.pushFn(
        party.members.map((m) => m.playerId),
        { type: 'social:chat_message', message: baseMsg },
      );
      return { ok: true, data: baseMsg };
    }

    if (channel === 'dm') {
      if (!targetPlayerId) {
        return { ok: false, status: 400, error: 'Select a recipient captain for Direct Message.' };
      }
      if (targetPlayerId === actor.playerId) {
        return { ok: false, status: 400, error: 'You cannot send a direct message to yourself.' };
      }
      const targetAcc = this.getAccountOrLive(targetPlayerId);
      if (!targetAcc) {
        return { ok: false, status: 404, error: 'Direct message recipient not found.' };
      }
      if (this.isEitherBlocked(actor.playerId, targetPlayerId)) {
        return { ok: false, status: 403, error: 'Cannot message this captain due to privacy or block settings.' };
      }
      const targetExtras = this.communityStore.getOrCreateProfileExtras(targetPlayerId);
      if (targetExtras.privacy.dmPermission === 'nobody') {
        return { ok: false, status: 403, error: 'This captain has disabled direct messages.' };
      }
      if (targetExtras.privacy.dmPermission === 'friends_only' && !this.areFriends(actor.playerId, targetPlayerId)) {
        return { ok: false, status: 403, error: 'This captain only accepts direct messages from friends.' };
      }

      baseMsg.dmPeerIds = actor.playerId < targetPlayerId ? [actor.playerId, targetPlayerId] : [targetPlayerId, actor.playerId];
      hits.push(now);
      this.chatHits.set(actor.playerId, hits);
      this.lastChatText.set(actor.playerId, { text: cleanText, at: now });
      this.communityStore.appendChatMessage(baseMsg);
      this.pushFn([actor.playerId, targetPlayerId], { type: 'social:chat_message', message: baseMsg });
      return { ok: true, data: baseMsg };
    }

    if (channel === 'proximity') {
      const ocean = this.presenceProvider.getOceanPresence(actor.playerId);
      if (!ocean || !ocean.inSession || !ocean.sessionId) {
        return { ok: false, status: 400, error: 'Proximity chat requires being inside an active Shared Ocean session.' };
      }
      baseMsg.sessionId = ocean.sessionId;
      hits.push(now);
      this.chatHits.set(actor.playerId, hits);
      this.lastChatText.set(actor.playerId, { text: cleanText, at: now });
      const nearbyIds = this.presenceProvider.getPlayersNearInSession(
        ocean.sessionId,
        ocean.x,
        ocean.z,
        PROXIMITY_RADIUS_METERS,
      );
      this.pushFn(nearbyIds, { type: 'social:chat_message', message: baseMsg });
      return { ok: true, data: baseMsg };
    }

    return { ok: false, status: 400, error: 'Unsupported chat channel.' };
  }

  public getChatHistory(
    actor: PlayerAccountProfile,
    channel: SocialChatChannel,
    options: { guildId?: string; partyId?: string; peerId?: string; limit?: number } = {},
  ): SocialResult<SocialChatMessage[]> {
    const limit = Math.max(1, Math.min(50, options.limit ?? 40));
    const filterVisible = (list: SocialChatMessage[]) =>
      list
        .filter((m) => !this.isBlocked(actor.playerId, m.senderId) && !this.isMuted(actor.playerId, m.senderId))
        .slice(-limit);

    if (channel === 'global') {
      return { ok: true, data: filterVisible(this.communityStore.state.globalChat) };
    }
    if (channel === 'guild') {
      const myGuild = this.getPlayerGuild(actor.playerId);
      const requestedId = options.guildId || myGuild?.guildId;
      if (!requestedId || !myGuild || myGuild.guildId !== requestedId) {
        return { ok: false, status: 403, error: 'You are not authorized to read this guild chat.' };
      }
      return { ok: true, data: filterVisible(this.communityStore.state.guildChats[requestedId] ?? []) };
    }
    if (channel === 'party') {
      const myParty = this.getPlayerParty(actor.playerId);
      const requestedId = options.partyId || myParty?.partyId;
      if (!requestedId || !myParty || myParty.partyId !== requestedId) {
        return { ok: false, status: 403, error: 'You are not authorized to read this party chat.' };
      }
      return { ok: true, data: filterVisible(this.communityStore.state.partyChats[requestedId] ?? []) };
    }
    if (channel === 'dm') {
      if (!options.peerId) {
        return { ok: false, status: 400, error: 'Specify a peer Captain ID to load direct messages.' };
      }
      const key = makePairKey(actor.playerId, options.peerId);
      const list = this.communityStore.state.dmChats[key] ?? [];
      // Verify every message actually involves actor
      const authorized = list.filter(
        (m) => m.dmPeerIds && (m.dmPeerIds[0] === actor.playerId || m.dmPeerIds[1] === actor.playerId),
      );
      return { ok: true, data: filterVisible(authorized) };
    }
    return { ok: true, data: [] };
  }

  /* ======================== 11 & 12. LEADERBOARDS & COMMUNITY EVENTS ======================== */

  public recordVerifiedGameplayEvent(
    playerId: string,
    kind:
      | 'treasure_claimed'
      | 'ship_sunk'
      | 'trade_completed'
      | 'island_discovered'
      | 'boss_defeated'
      | 'guild_voyage_progress',
    amount = 1,
    source = 'authoritative_server',
  ): void {
    const acc = this.getAccountOrLive(playerId);
    if (!acc || acc.isGuest) return;
    const bounded = Math.max(1, Math.min(5, Math.round(amount)));
    const extras = this.communityStore.getOrCreateProfileExtras(playerId);
    const guild = this.getPlayerGuild(playerId);
    const now = Date.now();

    const addScore = (category: LeaderboardCategory, points: number) => {
      this.communityStore.state.scoreEvents.push({
        eventId: `sev_${crypto.randomBytes(5).toString('hex')}`,
        playerId,
        guildId: guild?.guildId ?? null,
        category,
        points,
        timestamp: now,
        source,
      });
    };

    const advanceEvent = (eventId: CommunityEventId, delta: number) => {
      const evState = this.communityStore.state.communityEvents[eventId];
      if (!evState || !evState.enrolledPlayerIds.includes(playerId)) return;
      evState.playerProgress[playerId] = (evState.playerProgress[playerId] ?? 0) + delta;
      evState.communityProgress += delta;
    };

    switch (kind) {
      case 'treasure_claimed':
        extras.stats.treasureRecovered += bounded;
        extras.stats.explorationMastery += bounded * 10;
        addScore('top_treasure', bounded);
        addScore('top_captains', bounded * 25);
        advanceEvent('great_treasure_race', bounded);
        break;
      case 'ship_sunk':
        extras.stats.navalBattlesWon += bounded;
        extras.stats.navalMastery += bounded * 15;
        addScore('top_naval', bounded);
        addScore('top_captains', bounded * 40);
        advanceEvent('naval_championship', bounded);
        break;
      case 'trade_completed':
        extras.stats.tradesCompleted += bounded;
        extras.stats.tradingMastery += bounded * 12;
        addScore('top_traders', bounded);
        addScore('top_captains', bounded * 20);
        advanceEvent('merchant_festival', bounded);
        break;
      case 'island_discovered':
        extras.stats.islandsDiscovered += bounded;
        extras.stats.explorationMastery += bounded * 14;
        addScore('top_explorers', bounded);
        addScore('top_captains', bounded * 30);
        advanceEvent('explorers_gathering', bounded);
        break;
      case 'boss_defeated':
        extras.stats.bossesDefeated += bounded;
        extras.stats.navalMastery += bounded * 25;
        addScore('top_monster_hunters', bounded);
        addScore('top_captains', bounded * 60);
        advanceEvent('leviathan_hunt', bounded);
        break;
      case 'guild_voyage_progress':
        advanceEvent('guild_war', bounded);
        break;
    }
    this.communityStore.scheduleFlush();
  }

  private recordGuildScoreEvent(guildId: string, actorPlayerId: string, points: number, source: string): void {
    this.communityStore.state.scoreEvents.push({
      eventId: `sev_${crypto.randomBytes(5).toString('hex')}`,
      playerId: actorPlayerId,
      guildId,
      category: 'top_guilds',
      points: Math.max(1, Math.round(points)),
      timestamp: Date.now(),
      source,
    });
    this.communityStore.scheduleFlush();
  }

  public getLeaderboard(
    category: LeaderboardCategory,
    period: LeaderboardPeriod = 'all_time',
  ): LeaderboardEntry[] {
    const now = Date.now();
    const cutoff = periodCutoffMs(period, now);

    if (category === 'top_guilds') {
      const scoresByGuild = new Map<string, number>();
      for (const ev of this.communityStore.state.scoreEvents) {
        if (ev.category !== 'top_guilds' || !ev.guildId) continue;
        if (ev.timestamp < cutoff) continue;
        scoresByGuild.set(ev.guildId, (scoresByGuild.get(ev.guildId) ?? 0) + ev.points);
      }
      if (period === 'all_time') {
        for (const g of Object.values(this.communityStore.state.guilds)) {
          if (g.xp > 0) {
            scoresByGuild.set(g.guildId, Math.max(scoresByGuild.get(g.guildId) ?? 0, g.xp));
          }
        }
      }
      const rows: LeaderboardEntry[] = [];
      for (const [guildId, score] of scoresByGuild.entries()) {
        const g = this.communityStore.state.guilds[guildId];
        if (!g || score <= 0) continue;
        const lv = computeGuildLevel(g.xp);
        rows.push({
          rank: 0,
          entityId: g.guildId,
          displayName: `${g.name} [${g.tag}]`,
          subtitle: `Lv.${lv.level} ${lv.title} · ${g.members.length} members`,
          score,
          metricLabel: 'Guild XP',
          guildTag: g.tag,
          emblemId: g.emblemId,
        });
      }
      rows.sort((a, b) => b.score - a.score);
      return rows.slice(0, 25).map((r, idx) => ({ ...r, rank: idx + 1 }));
    }

    const scoresByPlayer = new Map<string, number>();
    for (const ev of this.communityStore.state.scoreEvents) {
      if (ev.category !== category) continue;
      if (ev.timestamp < cutoff) continue;
      scoresByPlayer.set(ev.playerId, (scoresByPlayer.get(ev.playerId) ?? 0) + ev.points);
    }

    const metricLabels: Record<Exclude<LeaderboardCategory, 'top_guilds'>, string> = {
      top_captains: 'Prestige',
      top_explorers: 'Discoveries',
      top_naval: 'Naval Wins',
      top_treasure: 'Treasures',
      top_traders: 'Trades',
      top_monster_hunters: 'Boss Kills',
    };

    const rows: LeaderboardEntry[] = [];
    for (const [playerId, score] of scoresByPlayer.entries()) {
      if (score <= 0) continue;
      const acc = this.getAccountOrLive(playerId);
      if (!acc || acc.isGuest) continue;
      const extras = this.communityStore.getOrCreateProfileExtras(playerId);
      if (extras.privacy.profileVisibility === 'private') continue; // Respect private profile setting
      const guild = this.getPlayerGuild(playerId);
      rows.push({
        rank: 0,
        entityId: acc.playerId,
        displayName: acc.captainName,
        subtitle: `Lv.${acc.level} · ${extras.captainTitle}`,
        score,
        metricLabel: metricLabels[category],
        guildTag: guild?.tag ?? null,
        emblemId: extras.emblemId,
      });
    }
    rows.sort((a, b) => b.score - a.score);
    return rows.slice(0, 25).map((r, idx) => ({ ...r, rank: idx + 1 }));
  }

  public getCommunityEvents(viewerId: string): CommunityEventView[] {
    return COMMUNITY_EVENTS.map((tpl) => {
      const st = this.communityStore.state.communityEvents[tpl.eventId];
      const enrolled = Boolean(st?.enrolledPlayerIds.includes(viewerId));
      const personalProgress = st?.playerProgress[viewerId] ?? 0;
      const communityProgress = st?.communityProgress ?? 0;
      const completedByPlayer = personalProgress >= tpl.personalGoal;
      const rewardClaimed = Boolean(st?.claimedPlayerIds.includes(viewerId));
      return {
        ...tpl,
        enrolled,
        personalProgress,
        communityProgress,
        participantCount: st?.enrolledPlayerIds.length ?? 0,
        completedByPlayer,
        rewardClaimed,
        status: communityProgress >= tpl.communityGoal ? 'completed' : 'active',
      };
    });
  }

  public enrollCommunityEvent(actor: PlayerAccountProfile, eventId: CommunityEventId): SocialResult<CommunityEventView[]> {
    if (actor.isGuest) {
      return { ok: false, status: 403, error: 'Register a persistent Captain account to participate in Community Events.' };
    }
    const tpl = COMMUNITY_EVENTS.find((e) => e.eventId === eventId);
    if (!tpl) return { ok: false, status: 404, error: 'Community event not found.' };
    if (eventId === 'guild_war' && !this.getPlayerGuild(actor.playerId)) {
      return { ok: false, status: 403, error: 'Join a Pirate Guild first to enroll in The Guild War.' };
    }

    let st = this.communityStore.state.communityEvents[eventId];
    if (!st) {
      st = {
        eventId,
        enrolledPlayerIds: [],
        playerProgress: {},
        claimedPlayerIds: [],
        communityProgress: 0,
      };
      this.communityStore.state.communityEvents[eventId] = st;
    }
    if (!st.enrolledPlayerIds.includes(actor.playerId)) {
      st.enrolledPlayerIds.push(actor.playerId);
    }
    this.communityStore.flushSync();
    return { ok: true, data: this.getCommunityEvents(actor.playerId) };
  }

  public logVerifiedCommunityEventAction(
    actor: PlayerAccountProfile,
    eventId: CommunityEventId,
  ): SocialResult<CommunityEventView[]> {
    if (actor.isGuest) {
      return { ok: false, status: 403, error: 'Guest accounts cannot submit community event milestones.' };
    }
    const tpl = COMMUNITY_EVENTS.find((e) => e.eventId === eventId);
    if (!tpl) return { ok: false, status: 404, error: 'Community event not found.' };
    const st = this.communityStore.state.communityEvents[eventId];
    if (!st || !st.enrolledPlayerIds.includes(actor.playerId)) {
      return { ok: false, status: 400, error: 'Enroll in this Community Event before logging verified objectives.' };
    }
    const key = `${actor.playerId}:${eventId}`;
    const now = Date.now();
    if (now - (this.lastEventContribAt.get(key) ?? 0) < 1500) {
      return { ok: false, status: 429, error: 'Wait a moment before recording another event milestone.' };
    }
    this.lastEventContribAt.set(key, now);

    const mapKind: Record<CommunityEventId, Parameters<CommunityService['recordVerifiedGameplayEvent']>[1]> = {
      great_treasure_race: 'treasure_claimed',
      naval_championship: 'ship_sunk',
      explorers_gathering: 'island_discovered',
      guild_war: 'guild_voyage_progress',
      leviathan_hunt: 'boss_defeated',
      merchant_festival: 'trade_completed',
    };
    this.recordVerifiedGameplayEvent(actor.playerId, mapKind[eventId], 1, `community_event:${eventId}`);
    this.communityStore.flushSync();
    return { ok: true, data: this.getCommunityEvents(actor.playerId) };
  }

  public claimCommunityEventReward(
    actor: PlayerAccountProfile,
    eventId: CommunityEventId,
  ): SocialResult<{ rewardName: string; goldBonus: number; events: CommunityEventView[] }> {
    const tpl = COMMUNITY_EVENTS.find((e) => e.eventId === eventId);
    if (!tpl) return { ok: false, status: 404, error: 'Community event not found.' };
    const st = this.communityStore.state.communityEvents[eventId];
    if (!st || !st.enrolledPlayerIds.includes(actor.playerId)) {
      return { ok: false, status: 403, error: 'You are not enrolled in this event.' };
    }
    const progress = st.playerProgress[actor.playerId] ?? 0;
    if (progress < tpl.personalGoal) {
      return {
        ok: false,
        status: 400,
        error: `Complete ${tpl.personalGoal} ${tpl.objectiveLabel} first (${progress}/${tpl.personalGoal}).`,
      };
    }
    if (st.claimedPlayerIds.includes(actor.playerId)) {
      return { ok: false, status: 409, error: 'You have already claimed this community event reward.' };
    }

    st.claimedPlayerIds.push(actor.playerId);
    const live = this.getAccountOrLive(actor.playerId);
    if (live) {
      live.gold += tpl.goldBonus;
      if (!live.ownedCosmetics.includes(tpl.rewardId)) {
        live.ownedCosmetics.push(tpl.rewardId);
      }
      this.auth.persistProfile(live);
    }
    const extras = this.communityStore.getOrCreateProfileExtras(actor.playerId);
    if (!extras.unlockedCommunityRewards.includes(tpl.rewardId)) {
      extras.unlockedCommunityRewards.push(tpl.rewardId);
    }
    this.communityStore.flushSync();

    const rewardDef = COMMUNITY_REWARDS.find((r) => r.id === tpl.rewardId);
    return {
      ok: true,
      data: {
        rewardName: rewardDef?.name ?? tpl.rewardTitle,
        goldBonus: tpl.goldBonus,
        events: this.getCommunityEvents(actor.playerId),
      },
    };
  }

  /* ======================== 14. SOCIAL SAFETY & MODERATION ======================== */

  public getSafetyState(actorId: string): SocialSafetyState {
    const blockedIds = this.communityStore.state.blocks[actorId] ?? [];
    const mutedIds = this.communityStore.state.mutes[actorId] ?? [];
    const extras = this.communityStore.getOrCreateProfileExtras(actorId);
    const blockedPlayers = blockedIds.map((id) => {
      const acc = this.getAccountOrLive(id);
      return {
        playerId: id,
        captainName: acc?.captainName ?? 'Unknown Captain',
        username: acc?.username ?? id,
      };
    });
    return {
      blockedPlayerIds: [...blockedIds],
      blockedPlayers,
      mutedPlayerIds: [...mutedIds],
      privacy: { ...extras.privacy },
    };
  }

  public blockPlayer(actor: PlayerAccountProfile, targetPlayerId: string): SocialResult<SocialSafetyState> {
    if (targetPlayerId === actor.playerId) {
      return { ok: false, status: 400, error: 'You cannot block yourself.' };
    }
    const list = this.communityStore.state.blocks[actor.playerId] ?? [];
    if (!list.includes(targetPlayerId)) {
      list.push(targetPlayerId);
      this.communityStore.state.blocks[actor.playerId] = list;
    }
    // Sever any friendship & pending requests/invites between them
    delete this.communityStore.state.friendships[makePairKey(actor.playerId, targetPlayerId)];
    for (const req of Object.values(this.communityStore.state.friendRequests)) {
      if (
        req.status === 'pending' &&
        ((req.fromPlayerId === actor.playerId && req.toPlayerId === targetPlayerId) ||
          (req.fromPlayerId === targetPlayerId && req.toPlayerId === actor.playerId))
      ) {
        req.status = 'cancelled';
        req.updatedAt = Date.now();
      }
    }
    for (const inv of Object.values(this.communityStore.state.partyInvites)) {
      if (
        inv.status === 'pending' &&
        ((inv.fromPlayerId === actor.playerId && inv.toPlayerId === targetPlayerId) ||
          (inv.fromPlayerId === targetPlayerId && inv.toPlayerId === actor.playerId))
      ) {
        inv.status = 'declined';
      }
    }
    this.communityStore.flushSync();
    return { ok: true, data: this.getSafetyState(actor.playerId) };
  }

  public unblockPlayer(actor: PlayerAccountProfile, targetPlayerId: string): SocialResult<SocialSafetyState> {
    const list = this.communityStore.state.blocks[actor.playerId] ?? [];
    this.communityStore.state.blocks[actor.playerId] = list.filter((id) => id !== targetPlayerId);
    this.communityStore.flushSync();
    return { ok: true, data: this.getSafetyState(actor.playerId) };
  }

  public setMutePlayer(
    actor: PlayerAccountProfile,
    targetPlayerId: string,
    muted: boolean,
  ): SocialResult<SocialSafetyState> {
    if (targetPlayerId === actor.playerId) {
      return { ok: false, status: 400, error: 'You cannot mute yourself.' };
    }
    const list = this.communityStore.state.mutes[actor.playerId] ?? [];
    if (muted) {
      if (!list.includes(targetPlayerId)) list.push(targetPlayerId);
      this.communityStore.state.mutes[actor.playerId] = list;
    } else {
      this.communityStore.state.mutes[actor.playerId] = list.filter((id) => id !== targetPlayerId);
    }
    this.communityStore.flushSync();
    return { ok: true, data: this.getSafetyState(actor.playerId) };
  }

  public submitAbuseReport(
    actor: PlayerAccountProfile,
    targetType: AbuseReportTargetType,
    targetIdRaw: string,
    reasonRaw: string,
    excerptRaw?: string,
  ): SocialResult<{ reportId: string; status: 'pending_review'; message: string }> {
    if (!this.auth.checkRateLimit(`abuse_report:${actor.playerId}`, 6, 300_000)) {
      return { ok: false, status: 429, error: 'Too many moderation reports submitted recently. Please wait.' };
    }
    if (targetType !== 'player' && targetType !== 'message' && targetType !== 'guild') {
      return { ok: false, status: 400, error: 'Invalid report target type.' };
    }
    const targetId = sanitizeText(targetIdRaw, 64);
    const reason = sanitizeText(reasonRaw, 260);
    if (!targetId || reason.length < 5) {
      return { ok: false, status: 400, error: 'Provide a valid target and reason (at least 5 characters).' };
    }
    const reportId = `abr_${crypto.randomBytes(6).toString('hex')}`;
    this.communityStore.state.abuseReports.push({
      reportId,
      reporterId: actor.playerId,
      targetType,
      targetId,
      reason,
      excerpt: excerptRaw ? sanitizeText(excerptRaw, 200) : undefined,
      timestamp: Date.now(),
      status: 'pending_review',
    });
    this.worldStore.addAudit({
      category: 'moderation',
      playerId: actor.playerId,
      detail: `Submitted ${targetType} report ${reportId} against ${targetId}`,
    });
    this.communityStore.flushSync();
    return {
      ok: true,
      data: {
        reportId,
        status: 'pending_review',
        message: 'Report logged for moderation review. No automated penalty is applied from an unverified report.',
      },
    };
  }
}
