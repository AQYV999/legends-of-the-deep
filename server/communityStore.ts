import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_PRIVACY_SETTINGS,
  type AbuseReportTargetType,
  type ActiveGuildVoyage,
  type CaptainProfileExtras,
  type CommunityEventId,
  type FriendRequestRecord,
  type GuildActivityEntry,
  type GuildApplicationRecord,
  type GuildCategory,
  type GuildHqThemeId,
  type GuildInviteRecord,
  type GuildJoinPolicy,
  type GuildMemberRecord,
  type GuildNoticeRecord,
  type LeaderboardCategory,
  type PartyInviteRecord,
  type PartyRecord,
  type SocialChatMessage,
} from '../src/shared/communityTypes';

export interface StoredGuildRecord {
  guildId: string;
  name: string;
  nameLower: string;
  tag: string;
  tagLower: string;
  emblemId: CaptainProfileExtras['emblemId'];
  motto: string;
  description: string;
  category: GuildCategory;
  joinPolicy: GuildJoinPolicy;
  hqTheme: GuildHqThemeId;
  founderPlayerId: string;
  founderName: string;
  leaderPlayerId: string;
  xp: number;
  completedActivitiesCount: number;
  createdAt: number;
  members: GuildMemberRecord[];
  notices: GuildNoticeRecord[];
  activityFeed: GuildActivityEntry[];
  activeVoyages: ActiveGuildVoyage[];
}

export interface StoredFriendship {
  pairKey: string; // sorted `${a}:${b}`
  playerA: string;
  playerB: string;
  since: number;
}

export interface VerifiedScoreEvent {
  eventId: string;
  playerId: string;
  guildId: string | null;
  category: LeaderboardCategory;
  points: number;
  timestamp: number;
  source: string;
}

export interface StoredCommunityEventProgress {
  eventId: CommunityEventId;
  enrolledPlayerIds: string[];
  playerProgress: Record<string, number>;
  claimedPlayerIds: string[];
  communityProgress: number;
}

export interface StoredAbuseReport {
  reportId: string;
  reporterId: string;
  targetType: AbuseReportTargetType;
  targetId: string;
  reason: string;
  excerpt?: string;
  timestamp: number;
  status: 'pending_review';
}

export interface CommunityDatabaseSchema {
  schemaVersion: number;
  savedAt: number;
  profileExtras: Record<string, CaptainProfileExtras>;
  friendRequests: Record<string, FriendRequestRecord>;
  friendships: Record<string, StoredFriendship>;
  blocks: Record<string, string[]>; // blockerId -> blockedIds[]
  mutes: Record<string, string[]>; // muterId -> mutedIds[]
  guilds: Record<string, StoredGuildRecord>;
  guildApplications: Record<string, GuildApplicationRecord>;
  guildInvites: Record<string, GuildInviteRecord>;
  parties: Record<string, PartyRecord>;
  partyInvites: Record<string, PartyInviteRecord>;
  globalChat: SocialChatMessage[];
  guildChats: Record<string, SocialChatMessage[]>;
  partyChats: Record<string, SocialChatMessage[]>;
  dmChats: Record<string, SocialChatMessage[]>; // sorted pairKey -> bounded recent DMs
  scoreEvents: VerifiedScoreEvent[];
  communityEvents: Partial<Record<CommunityEventId, StoredCommunityEventProgress>>;
  abuseReports: StoredAbuseReport[];
}

export interface CommunityStoreOptions {
  persistToDisk?: boolean;
  dataDir?: string;
}

const DEFAULT_COMMUNITY_FILE = 'community-store.json';
const MAX_CHAT_PER_CHANNEL = 80;
const MAX_DM_PER_PAIR = 50;
const MAX_SCORE_EVENTS = 5000;
const MAX_ABUSE_REPORTS = 500;

export function createDefaultProfileExtras(): CaptainProfileExtras {
  return {
    captainTitle: 'Free Sailor',
    portraitId: 'corsair',
    emblemId: 'compass_rose',
    preferredShipClass: 'sloop',
    featuredAchievements: [],
    bio: '',
    privacy: { ...DEFAULT_PRIVACY_SETTINGS },
    stats: {
      totalXp: 0,
      totalGoldEarned: 0,
      voyagesCompleted: 0,
      islandsDiscovered: 1,
      treasureRecovered: 0,
      navalBattlesWon: 0,
      bossesDefeated: 0,
      tradesCompleted: 0,
      explorationMastery: 0,
      navalMastery: 0,
      tradingMastery: 0,
    },
    unlockedCommunityRewards: [],
  };
}

export function makePairKey(a: string, b: string): string {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}

export class CommunityStore {
  private readonly persistToDisk: boolean;
  private readonly filePath: string | null;
  private flushTimer: ReturnType<typeof setTimeout> | null = null;

  public state: CommunityDatabaseSchema = {
    schemaVersion: 1,
    savedAt: Date.now(),
    profileExtras: {},
    friendRequests: {},
    friendships: {},
    blocks: {},
    mutes: {},
    guilds: {},
    guildApplications: {},
    guildInvites: {},
    parties: {},
    partyInvites: {},
    globalChat: [],
    guildChats: {},
    partyChats: {},
    dmChats: {},
    scoreEvents: [],
    communityEvents: {},
    abuseReports: [],
  };

  constructor(options: CommunityStoreOptions = {}) {
    this.persistToDisk = options.persistToDisk ?? true;
    if (this.persistToDisk) {
      const baseRoot = path.resolve(process.cwd());
      const rawDir = options.dataDir ?? process.env.DATA_DIR ?? './data';
      const resolvedDir = path.resolve(baseRoot, rawDir);
      if (
        !resolvedDir.startsWith(baseRoot + path.sep) &&
        resolvedDir !== baseRoot &&
        !path.isAbsolute(rawDir)
      ) {
        throw new Error('Invalid DATA_DIR outside workspace root.');
      }
      fs.mkdirSync(resolvedDir, { recursive: true });
      const resolvedFile = path.resolve(resolvedDir, DEFAULT_COMMUNITY_FILE);
      if (!resolvedFile.startsWith(resolvedDir + path.sep)) {
        throw new Error('Invalid community store file path.');
      }
      this.filePath = resolvedFile;
      this.loadFromDisk();
    } else {
      this.filePath = null;
    }
  }

  private loadFromDisk(): void {
    if (!this.filePath || !fs.existsSync(this.filePath)) return;
    try {
      const raw = fs.readFileSync(this.filePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<CommunityDatabaseSchema>;
      if (!parsed || typeof parsed !== 'object') return;
      this.state = {
        schemaVersion: 1,
        savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : Date.now(),
        profileExtras: parsed.profileExtras && typeof parsed.profileExtras === 'object' ? parsed.profileExtras : {},
        friendRequests: parsed.friendRequests && typeof parsed.friendRequests === 'object' ? parsed.friendRequests : {},
        friendships: parsed.friendships && typeof parsed.friendships === 'object' ? parsed.friendships : {},
        blocks: parsed.blocks && typeof parsed.blocks === 'object' ? parsed.blocks : {},
        mutes: parsed.mutes && typeof parsed.mutes === 'object' ? parsed.mutes : {},
        guilds: parsed.guilds && typeof parsed.guilds === 'object' ? parsed.guilds : {},
        guildApplications: parsed.guildApplications && typeof parsed.guildApplications === 'object' ? parsed.guildApplications : {},
        guildInvites: parsed.guildInvites && typeof parsed.guildInvites === 'object' ? parsed.guildInvites : {},
        parties: parsed.parties && typeof parsed.parties === 'object' ? parsed.parties : {},
        partyInvites: parsed.partyInvites && typeof parsed.partyInvites === 'object' ? parsed.partyInvites : {},
        globalChat: Array.isArray(parsed.globalChat) ? parsed.globalChat.slice(-MAX_CHAT_PER_CHANNEL) : [],
        guildChats: parsed.guildChats && typeof parsed.guildChats === 'object' ? parsed.guildChats : {},
        partyChats: parsed.partyChats && typeof parsed.partyChats === 'object' ? parsed.partyChats : {},
        dmChats: parsed.dmChats && typeof parsed.dmChats === 'object' ? parsed.dmChats : {},
        scoreEvents: Array.isArray(parsed.scoreEvents) ? parsed.scoreEvents.slice(-MAX_SCORE_EVENTS) : [],
        communityEvents: parsed.communityEvents && typeof parsed.communityEvents === 'object' ? parsed.communityEvents : {},
        abuseReports: Array.isArray(parsed.abuseReports) ? parsed.abuseReports.slice(-MAX_ABUSE_REPORTS) : [],
      };
    } catch {
      // Fall back cleanly if disk file is malformed
    }
  }

  public scheduleFlush(): void {
    if (!this.persistToDisk || !this.filePath) return;
    if (this.flushTimer) return;
    this.flushTimer = setTimeout(() => {
      this.flushTimer = null;
      this.flushSync();
    }, 250);
  }

  public flushSync(): void {
    if (!this.persistToDisk || !this.filePath) return;
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    this.state.savedAt = Date.now();
    // Enforce retention bounds before writing
    this.state.globalChat = this.state.globalChat.slice(-MAX_CHAT_PER_CHANNEL);
    for (const key of Object.keys(this.state.guildChats)) {
      this.state.guildChats[key] = this.state.guildChats[key].slice(-MAX_CHAT_PER_CHANNEL);
    }
    for (const key of Object.keys(this.state.partyChats)) {
      this.state.partyChats[key] = this.state.partyChats[key].slice(-MAX_CHAT_PER_CHANNEL);
    }
    for (const key of Object.keys(this.state.dmChats)) {
      this.state.dmChats[key] = this.state.dmChats[key].slice(-MAX_DM_PER_PAIR);
    }
    this.state.scoreEvents = this.state.scoreEvents.slice(-MAX_SCORE_EVENTS);
    this.state.abuseReports = this.state.abuseReports.slice(-MAX_ABUSE_REPORTS);

    const tmpPath = `${this.filePath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(this.state, null, 2), 'utf8');
    fs.renameSync(tmpPath, this.filePath);
  }

  public getOrCreateProfileExtras(playerId: string): CaptainProfileExtras {
    let existing = this.state.profileExtras[playerId];
    if (!existing) {
      existing = createDefaultProfileExtras();
      this.state.profileExtras[playerId] = existing;
    }
    return existing;
  }

  public appendChatMessage(msg: SocialChatMessage): void {
    if (msg.channel === 'global') {
      this.state.globalChat.push(msg);
      if (this.state.globalChat.length > MAX_CHAT_PER_CHANNEL) {
        this.state.globalChat = this.state.globalChat.slice(-MAX_CHAT_PER_CHANNEL);
      }
      this.scheduleFlush();
      return;
    }
    if (msg.channel === 'guild' && msg.guildId) {
      const list = this.state.guildChats[msg.guildId] ?? [];
      list.push(msg);
      this.state.guildChats[msg.guildId] = list.slice(-MAX_CHAT_PER_CHANNEL);
      this.scheduleFlush();
      return;
    }
    if (msg.channel === 'party' && msg.partyId) {
      const list = this.state.partyChats[msg.partyId] ?? [];
      list.push(msg);
      this.state.partyChats[msg.partyId] = list.slice(-MAX_CHAT_PER_CHANNEL);
      this.scheduleFlush();
      return;
    }
    if (msg.channel === 'dm' && msg.dmPeerIds) {
      const key = makePairKey(msg.dmPeerIds[0], msg.dmPeerIds[1]);
      const list = this.state.dmChats[key] ?? [];
      list.push(msg);
      this.state.dmChats[key] = list.slice(-MAX_DM_PER_PAIR);
      this.scheduleFlush();
    }
  }
}
