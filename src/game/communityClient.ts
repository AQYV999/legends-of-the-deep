import type {
  AbuseReportTargetType,
  CaptainPrivacySettings,
  CaptainProfileView,
  CommunityEventId,
  CommunityEventView,
  FriendRequestRecord,
  FriendSummary,
  GuildApplicationRecord,
  GuildDetail,
  GuildInviteRecord,
  GuildRank,
  GuildSummary,
  GuildVoyageType,
  LeaderboardCategory,
  LeaderboardEntry,
  LeaderboardPeriod,
  PartyInviteRecord,
  PartyRecord,
  PlayerSearchResult,
  SocialChatChannel,
  SocialChatMessage,
  SocialSafetyState,
  SocialWsClientMessage,
  SocialWsServerMessage,
} from '../shared/communityTypes';
import type { OceanSessionSummary } from '../shared/multiplayerTypes';

export interface CommunityRealtimeEvent {
  type: 'chat' | 'notification' | 'ready' | 'error';
  message?: SocialChatMessage;
  notification?: {
    kind: 'friend_request' | 'friend_accepted' | 'guild_update' | 'party_invite' | 'party_update';
    title: string;
    detail: string;
  };
  onlineCount?: number;
  error?: string;
}

type ApiRes<T> = { ok: true; data: T } | { ok: false; error: string };

export class CommunityClient {
  private readonly getToken: () => string | null;
  private ws: WebSocket | null = null;
  private listeners = new Set<(ev: CommunityRealtimeEvent) => void>();
  private connected = false;
  private onlineCount = 0;

  constructor(getToken: () => string | null) {
    this.getToken = getToken;
  }

  public isSocketConnected(): boolean {
    return this.connected && this.ws?.readyState === WebSocket.OPEN;
  }

  public getOnlineSocialCount(): number {
    return this.onlineCount;
  }

  public subscribeRealtime(listener: (ev: CommunityRealtimeEvent) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(ev: CommunityRealtimeEvent): void {
    for (const fn of this.listeners) {
      fn(ev);
    }
  }

  public connectSocialSocket(): void {
    const token = this.getToken();
    if (!token) return;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws/social`);
    this.ws = ws;

    ws.addEventListener('open', () => {
      const currentToken = this.getToken();
      if (!currentToken) {
        ws.close(4003, 'Signed out');
        return;
      }
      ws.send(JSON.stringify({ type: 'social:auth', token: currentToken } satisfies SocialWsClientMessage));
    });

    ws.addEventListener('message', (ev) => {
      let msg: SocialWsServerMessage;
      try {
        msg = JSON.parse(String(ev.data)) as SocialWsServerMessage;
      } catch {
        return;
      }
      if (msg.type === 'social:ready') {
        this.connected = true;
        this.onlineCount = msg.onlineCount;
        this.emit({ type: 'ready', onlineCount: msg.onlineCount });
      } else if (msg.type === 'social:chat_message') {
        this.emit({ type: 'chat', message: msg.message });
      } else if (msg.type === 'social:notification') {
        this.emit({
          type: 'notification',
          notification: { kind: msg.kind, title: msg.title, detail: msg.detail },
        });
      } else if (msg.type === 'social:error') {
        this.emit({ type: 'error', error: msg.reason });
      }
    });

    ws.addEventListener('close', () => {
      if (this.ws === ws) {
        this.ws = null;
        this.connected = false;
      }
    });
  }

  public disconnectSocialSocket(): void {
    this.connected = false;
    if (this.ws) {
      try {
        this.ws.close(1000, 'Signed out');
      } catch {
        // ignore
      }
      this.ws = null;
    }
  }

  private async request<T>(
    url: string,
    options: { method?: string; body?: unknown; requireAuth?: boolean } = {},
  ): Promise<ApiRes<T>> {
    const token = this.getToken();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    } else if (options.requireAuth !== false) {
      return { ok: false, error: 'Sign in to your Captain account first.' };
    }
    try {
      const res = await fetch(url, {
        method: options.method ?? 'GET',
        headers,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      });
      const ct = res.headers.get('content-type') ?? '';
      if (!ct.includes('application/json')) {
        return { ok: false, error: 'Community server is unreachable.' };
      }
      const data = (await res.json()) as Record<string, unknown>;
      if (!res.ok) {
        return { ok: false, error: typeof data.error === 'string' ? data.error : `Error (${res.status})` };
      }
      return { ok: true, data: data as T };
    } catch {
      return { ok: false, error: 'Unable to reach the community server.' };
    }
  }

  /* ---- 1. Profiles ---- */
  public getMyProfile(): Promise<ApiRes<CaptainProfileView>> {
    return this.request<CaptainProfileView>('/api/community/profile/me');
  }

  public getPlayerProfile(playerId: string): Promise<ApiRes<CaptainProfileView>> {
    return this.request<CaptainProfileView>(`/api/community/profile/${encodeURIComponent(playerId)}`);
  }

  public updateMyProfile(patch: {
    captainName?: string;
    captainTitle?: string;
    portraitId?: string;
    emblemId?: string;
    preferredShipClass?: string;
    bio?: string;
    featuredAchievements?: string[];
    privacy?: Partial<CaptainPrivacySettings>;
  }): Promise<ApiRes<CaptainProfileView>> {
    return this.request<CaptainProfileView>('/api/community/profile/me', {
      method: 'PATCH',
      body: patch,
    });
  }

  /* ---- 2. Friends ---- */
  public searchPlayers(q: string): Promise<ApiRes<PlayerSearchResult[]>> {
    return this.request<PlayerSearchResult[]>(`/api/community/players/search?q=${encodeURIComponent(q)}`);
  }

  public getFriends(): Promise<
    ApiRes<{
      friends: FriendSummary[];
      incomingRequests: FriendRequestRecord[];
      outgoingRequests: FriendRequestRecord[];
    }>
  > {
    return this.request('/api/community/friends');
  }

  public sendFriendRequest(target: string): Promise<ApiRes<FriendRequestRecord>> {
    return this.request('/api/community/friends/request', { method: 'POST', body: { target } });
  }

  public respondFriendRequest(
    requestId: string,
    action: 'accept' | 'reject' | 'cancel',
  ): Promise<ApiRes<FriendRequestRecord>> {
    return this.request(`/api/community/friends/requests/${encodeURIComponent(requestId)}/respond`, {
      method: 'POST',
      body: { action },
    });
  }

  public removeFriend(playerId: string): Promise<ApiRes<{ removed: boolean }>> {
    return this.request(`/api/community/friends/${encodeURIComponent(playerId)}`, { method: 'DELETE' });
  }

  /* ---- 3–8. Guilds ---- */
  public listGuilds(params?: { q?: string; category?: string; page?: number }): Promise<
    ApiRes<{ guilds: GuildSummary[]; total: number; page: number; pageSize: number }>
  > {
    const qs = new URLSearchParams();
    if (params?.q) qs.set('q', params.q);
    if (params?.category) qs.set('category', params.category);
    if (params?.page) qs.set('page', String(params.page));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return this.request(`/api/community/guilds${suffix}`, { requireAuth: false });
  }

  public getMyGuild(): Promise<
    ApiRes<{ guild: GuildDetail | null; invites: GuildInviteRecord[]; myApplications: GuildApplicationRecord[] }>
  > {
    return this.request('/api/community/guilds/mine');
  }

  public createGuild(payload: {
    name: string;
    tag: string;
    emblemId?: string;
    motto?: string;
    description?: string;
    category?: string;
    joinPolicy?: string;
  }): Promise<ApiRes<GuildDetail>> {
    return this.request('/api/community/guilds', { method: 'POST', body: payload });
  }

  public updateGuildSettings(
    guildId: string,
    patch: {
      motto?: string;
      description?: string;
      joinPolicy?: string;
      emblemId?: string;
      hqTheme?: string;
      category?: string;
    },
  ): Promise<ApiRes<GuildDetail>> {
    return this.request(`/api/community/guilds/${encodeURIComponent(guildId)}/settings`, {
      method: 'PATCH',
      body: patch,
    });
  }

  public applyToGuild(
    guildId: string,
    message?: string,
  ): Promise<ApiRes<{ joinedImmediately: boolean; guild?: GuildDetail; application?: GuildApplicationRecord }>> {
    return this.request(`/api/community/guilds/${encodeURIComponent(guildId)}/apply`, {
      method: 'POST',
      body: { message },
    });
  }

  public reviewGuildApplication(
    guildId: string,
    applicationId: string,
    decision: 'accept' | 'reject',
  ): Promise<ApiRes<GuildDetail>> {
    return this.request(
      `/api/community/guilds/${encodeURIComponent(guildId)}/applications/${encodeURIComponent(applicationId)}/review`,
      { method: 'POST', body: { decision } },
    );
  }

  public inviteToGuild(guildId: string, target: string): Promise<ApiRes<GuildInviteRecord>> {
    return this.request(`/api/community/guilds/${encodeURIComponent(guildId)}/invite`, {
      method: 'POST',
      body: { target },
    });
  }

  public respondGuildInvite(
    inviteId: string,
    action: 'accept' | 'decline',
  ): Promise<ApiRes<{ guild: GuildDetail | null }>> {
    return this.request(`/api/community/guilds/invites/${encodeURIComponent(inviteId)}/respond`, {
      method: 'POST',
      body: { action },
    });
  }

  public changeGuildMemberRank(guildId: string, playerId: string, rank: GuildRank): Promise<ApiRes<GuildDetail>> {
    return this.request(
      `/api/community/guilds/${encodeURIComponent(guildId)}/members/${encodeURIComponent(playerId)}/rank`,
      { method: 'PATCH', body: { rank } },
    );
  }

  public removeGuildMember(guildId: string, playerId: string): Promise<ApiRes<GuildDetail>> {
    return this.request(
      `/api/community/guilds/${encodeURIComponent(guildId)}/members/${encodeURIComponent(playerId)}`,
      { method: 'DELETE' },
    );
  }

  public transferGuildLeadership(guildId: string, newLeaderPlayerId: string): Promise<ApiRes<GuildDetail>> {
    return this.request(`/api/community/guilds/${encodeURIComponent(guildId)}/transfer-leadership`, {
      method: 'POST',
      body: { newLeaderPlayerId },
    });
  }

  public leaveGuild(guildId: string): Promise<ApiRes<{ disbanded: boolean }>> {
    return this.request(`/api/community/guilds/${encodeURIComponent(guildId)}/leave`, { method: 'POST' });
  }

  public disbandGuild(guildId: string, confirmGuildName: string): Promise<ApiRes<{ disbanded: boolean }>> {
    return this.request(`/api/community/guilds/${encodeURIComponent(guildId)}/disband`, {
      method: 'POST',
      body: { confirmGuildName },
    });
  }

  public publishGuildNotice(
    guildId: string,
    title: string,
    message: string,
    expiresInHours?: number,
  ): Promise<ApiRes<GuildDetail>> {
    return this.request(`/api/community/guilds/${encodeURIComponent(guildId)}/notices`, {
      method: 'POST',
      body: { title, message, expiresInHours },
    });
  }

  public deleteGuildNotice(guildId: string, noticeId: string): Promise<ApiRes<GuildDetail>> {
    return this.request(
      `/api/community/guilds/${encodeURIComponent(guildId)}/notices/${encodeURIComponent(noticeId)}`,
      { method: 'DELETE' },
    );
  }

  public startGuildVoyage(guildId: string, type: GuildVoyageType): Promise<ApiRes<GuildDetail>> {
    return this.request(`/api/community/guilds/${encodeURIComponent(guildId)}/voyages`, {
      method: 'POST',
      body: { type },
    });
  }

  public contributeGuildVoyage(
    guildId: string,
    voyageId: string,
  ): Promise<ApiRes<{ guild: GuildDetail; completedNow: boolean; guildXpAwarded: number }>> {
    return this.request(
      `/api/community/guilds/${encodeURIComponent(guildId)}/voyages/${encodeURIComponent(voyageId)}/contribute`,
      { method: 'POST' },
    );
  }

  public claimGuildVoyageReward(
    guildId: string,
    voyageId: string,
  ): Promise<ApiRes<{ goldAwarded: number; guild: GuildDetail }>> {
    return this.request(
      `/api/community/guilds/${encodeURIComponent(guildId)}/voyages/${encodeURIComponent(voyageId)}/claim`,
      { method: 'POST' },
    );
  }

  /* ---- 10. Parties ---- */
  public getParty(): Promise<ApiRes<{ party: PartyRecord | null; invites: PartyInviteRecord[] }>> {
    return this.request('/api/community/party');
  }

  public createParty(name?: string): Promise<ApiRes<PartyRecord>> {
    return this.request('/api/community/party', { method: 'POST', body: { name } });
  }

  public inviteToParty(target: string): Promise<ApiRes<PartyInviteRecord>> {
    return this.request('/api/community/party/invite', { method: 'POST', body: { target } });
  }

  public respondPartyInvite(
    inviteId: string,
    action: 'accept' | 'decline',
  ): Promise<ApiRes<{ party: PartyRecord | null }>> {
    return this.request(`/api/community/party/invites/${encodeURIComponent(inviteId)}/respond`, {
      method: 'POST',
      body: { action },
    });
  }

  public leaveParty(): Promise<ApiRes<{ disbanded: boolean }>> {
    return this.request('/api/community/party/leave', { method: 'POST' });
  }

  public kickPartyMember(targetPlayerId: string): Promise<ApiRes<PartyRecord>> {
    return this.request('/api/community/party/kick', { method: 'POST', body: { targetPlayerId } });
  }

  public transferPartyLeader(targetPlayerId: string): Promise<ApiRes<PartyRecord>> {
    return this.request('/api/community/party/transfer', { method: 'POST', body: { targetPlayerId } });
  }

  public launchPartyOceanSession(): Promise<ApiRes<{ party: PartyRecord; session: OceanSessionSummary }>> {
    return this.request('/api/community/party/launch-session', { method: 'POST' });
  }

  /* ---- 9. Chat ---- */
  public getChatHistory(
    channel: SocialChatChannel,
    opts?: { guildId?: string; partyId?: string; peerId?: string },
  ): Promise<ApiRes<SocialChatMessage[]>> {
    const qs = new URLSearchParams({ channel });
    if (opts?.guildId) qs.set('guildId', opts.guildId);
    if (opts?.partyId) qs.set('partyId', opts.partyId);
    if (opts?.peerId) qs.set('peerId', opts.peerId);
    return this.request(`/api/community/chat?${qs.toString()}`);
  }

  public sendChat(
    channel: SocialChatChannel,
    text: string,
    targetPlayerId?: string,
  ): Promise<ApiRes<SocialChatMessage>> {
    return this.request('/api/community/chat', {
      method: 'POST',
      body: { channel, text, targetPlayerId },
    });
  }

  /* ---- 11 & 12. Leaderboards & Events ---- */
  public getLeaderboard(
    category: LeaderboardCategory,
    period: LeaderboardPeriod,
  ): Promise<ApiRes<{ category: LeaderboardCategory; period: LeaderboardPeriod; entries: LeaderboardEntry[] }>> {
    return this.request(
      `/api/community/leaderboards?category=${encodeURIComponent(category)}&period=${encodeURIComponent(period)}`,
      { requireAuth: false },
    );
  }

  public getCommunityEvents(): Promise<ApiRes<{ events: CommunityEventView[] }>> {
    return this.request('/api/community/events');
  }

  public enrollCommunityEvent(eventId: CommunityEventId): Promise<ApiRes<CommunityEventView[]>> {
    return this.request(`/api/community/events/${encodeURIComponent(eventId)}/enroll`, { method: 'POST' });
  }

  public contributeCommunityEvent(eventId: CommunityEventId): Promise<ApiRes<CommunityEventView[]>> {
    return this.request(`/api/community/events/${encodeURIComponent(eventId)}/contribute`, { method: 'POST' });
  }

  public claimCommunityEventReward(
    eventId: CommunityEventId,
  ): Promise<ApiRes<{ rewardName: string; goldBonus: number; events: CommunityEventView[] }>> {
    return this.request(`/api/community/events/${encodeURIComponent(eventId)}/claim`, { method: 'POST' });
  }

  /* ---- 14. Safety ---- */
  public getSafetyState(): Promise<ApiRes<SocialSafetyState>> {
    return this.request('/api/community/safety');
  }

  public blockPlayer(targetPlayerId: string): Promise<ApiRes<SocialSafetyState>> {
    return this.request('/api/community/safety/block', { method: 'POST', body: { targetPlayerId } });
  }

  public unblockPlayer(targetPlayerId: string): Promise<ApiRes<SocialSafetyState>> {
    return this.request(`/api/community/safety/block/${encodeURIComponent(targetPlayerId)}`, { method: 'DELETE' });
  }

  public setMutePlayer(targetPlayerId: string, muted: boolean): Promise<ApiRes<SocialSafetyState>> {
    return this.request('/api/community/safety/mute', { method: 'POST', body: { targetPlayerId, muted } });
  }

  public submitAbuseReport(
    targetType: AbuseReportTargetType,
    targetId: string,
    reason: string,
    excerpt?: string,
  ): Promise<ApiRes<{ reportId: string; status: 'pending_review'; message: string }>> {
    return this.request('/api/community/safety/report', {
      method: 'POST',
      body: { targetType, targetId, reason, excerpt },
    });
  }
}
