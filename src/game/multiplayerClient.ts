import type {
  AuthSessionResponse,
  ClientMessage,
  CrewState,
  NetChatMessage,
  NetCombatHitEvent,
  NetPlayerState,
  NetProjectileEvent,
  NetShipState,
  NetTradeOffer,
  NetTreasureSpotState,
  OceanSessionSummary,
  PlayerAccountProfile,
  ServerMessage,
  SessionSnapshotPayload,
  SessionVisibility,
  WorldDeltaPayload,
} from '../shared/multiplayerTypes';

import { gameDiagnostics } from './diagnostics';

export type ConnectionState =
  | 'offline'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'error';

export interface MultiplayerClientSnapshot {
  backendAvailable: boolean;
  backendError: string | null;
  connectionState: ConnectionState;
  pingMs: number | null;
  profile: PlayerAccountProfile | null;
  guestNotice: string | null;
  session: OceanSessionSummary | null;
  players: NetPlayerState[];
  ships: NetShipState[];
  crews: CrewState[];
  treasures: NetTreasureSpotState[];
  trades: NetTradeOffer[];
  chat: NetChatMessage[];
  windAngle: number;
  weather: string;
  timeOfDay: number;
  lastError: string | null;
  mutedPlayerIds: string[];
  inviteGateActive: boolean;
  releaseChannel: string | null;
}

export interface MultiplayerEventHooks {
  onSnapshot?: (snapshot: SessionSnapshotPayload) => void;
  onWorldDelta?: (delta: WorldDeltaPayload) => void;
  onProjectile?: (projectile: NetProjectileEvent) => void;
  onCombatHit?: (hit: NetCombatHitEvent) => void;
  onShipSunk?: (ev: { shipId: string; shipName: string; attackerName: string; bountyGold: number }) => void;
  onTreasureClaimed?: (ev: {
    spotId: string;
    claimedByPlayerId: string;
    claimedByName: string;
    goldAwarded: number;
    crewBonusEach: number;
  }) => void;
  onProfileUpdated?: (profile: PlayerAccountProfile) => void;
  onActionRejected?: (code: string, reason: string) => void;
}

type StateListener = (state: MultiplayerClientSnapshot) => void;

export class MultiplayerClient {
  // Security: Bearer auth token kept strictly in JS memory, NEVER persisted in localStorage
  private authToken: string | null = null;
  private ws: WebSocket | null = null;
  private pingInterval: ReturnType<typeof setInterval> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempts = 0;
  private intentionalDisconnect = false;
  private activeSessionId: string | null = null;
  private activeInviteCode: string | undefined;

  private listeners = new Set<StateListener>();
  private hooks: MultiplayerEventHooks = {};
  private mutedSet = new Set<string>();

  private state: MultiplayerClientSnapshot = {
    backendAvailable: true,
    backendError: null,
    connectionState: 'offline',
    pingMs: null,
    profile: null,
    guestNotice: null,
    session: null,
    players: [],
    ships: [],
    crews: [],
    treasures: [],
    trades: [],
    chat: [],
    windAngle: 0.65,
    weather: 'clear',
    timeOfDay: 10.2,
    lastError: null,
    mutedPlayerIds: [],
    inviteGateActive: false,
    releaseChannel: null,
  };

  public getState(): MultiplayerClientSnapshot {
    return this.state;
  }

  public getAuthToken(): string | null {
    return this.authToken;
  }

  public isConnected(): boolean {
    return this.state.connectionState === 'connected' && this.ws?.readyState === WebSocket.OPEN;
  }

  public setHooks(hooks: MultiplayerEventHooks): void {
    this.hooks = hooks;
  }

  public subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emitState(patch: Partial<MultiplayerClientSnapshot>): void {
    this.state = { ...this.state, ...patch };
    for (const fn of this.listeners) {
      fn(this.state);
    }
  }

  private async apiRequest<T>(
    path: string,
    options: { method?: string; body?: unknown; requireToken?: boolean } = {},
  ): Promise<{ ok: true; data: T } | { ok: false; error: string; networkFailure?: boolean }> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (this.authToken) {
      headers.Authorization = `Bearer ${this.authToken}`;
    } else if (options.requireToken) {
      return { ok: false, error: 'Please sign in first.' };
    }

    try {
      const res = await fetch(path, {
        method: options.method ?? 'GET',
        headers,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      });
      const contentType = res.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) {
        this.emitState({
          backendAvailable: false,
          backendError: 'Multiplayer backend server is not reachable on this host.',
        });
        return {
          ok: false,
          error: 'Multiplayer backend server is unavailable.',
          networkFailure: true,
        };
      }
      const parsed = (await res.json()) as Record<string, unknown>;
      if (!res.ok) {
        if (res.status === 401 && this.authToken && !path.startsWith('/api/auth/login')) {
          this.authToken = null;
          this.disconnect(true);
          gameDiagnostics.record(
            'WARNING',
            'auth',
            'SESSION_EXPIRED',
            'Captain session token expired or invalidated; prompted clean re-login.',
          );
          this.emitState({
            profile: null,
            guestNotice: null,
            lastError: 'Your Captain session expired. Please sign in again.',
          });
          return {
            ok: false,
            error: 'Your Captain session expired. Please sign in again.',
          };
        }
        return {
          ok: false,
          error: typeof parsed.error === 'string' ? parsed.error : `Server error (${res.status})`,
        };
      }
      this.emitState({ backendAvailable: true, backendError: null });
      return { ok: true, data: parsed as T };
    } catch {
      gameDiagnostics.record('WARNING', 'network', 'MP_SERVER_UNREACHABLE', 'Multiplayer backend server unreachable.');
      this.emitState({
        backendAvailable: false,
        backendError: 'Unable to reach the Shared Ocean multiplayer server.',
      });
      return {
        ok: false,
        error: 'Unable to reach the Shared Ocean multiplayer server.',
        networkFailure: true,
      };
    }
  }

  public async checkHealth(): Promise<boolean> {
    const res = await this.apiRequest<{
      ok: boolean;
      inviteGateActive?: boolean;
      releaseChannel?: string;
    }>('/api/health');
    if (res.ok && res.data.ok) {
      this.emitState({
        backendAvailable: true,
        backendError: null,
        inviteGateActive: Boolean(res.data.inviteGateActive),
        releaseChannel: res.data.releaseChannel ?? null,
      });
      return true;
    }
    this.emitState({
      backendAvailable: false,
      backendError: res.ok ? 'Backend health check failed.' : res.error,
    });
    return false;
  }

  public async register(
    username: string,
    password: string,
    captainName?: string,
    playtestInviteCode?: string,
  ): Promise<{ ok: true; profile: PlayerAccountProfile } | { ok: false; error: string }> {
    const res = await this.apiRequest<AuthSessionResponse>('/api/auth/register', {
      method: 'POST',
      body: { username, password, captainName, playtestInviteCode },
    });
    if (!res.ok) {
      gameDiagnostics.record('INFO', 'auth', 'REGISTER_REJECTED', 'Captain registration rejected.');
      return { ok: false, error: res.error };
    }
    this.authToken = res.data.token;
    this.emitState({
      profile: res.data.profile,
      guestNotice: null,
      lastError: null,
    });
    return { ok: true, profile: res.data.profile };
  }

  public async login(
    username: string,
    password: string,
  ): Promise<{ ok: true; profile: PlayerAccountProfile } | { ok: false; error: string }> {
    const res = await this.apiRequest<AuthSessionResponse>('/api/auth/login', {
      method: 'POST',
      body: { username, password },
    });
    if (!res.ok) {
      gameDiagnostics.record('INFO', 'auth', 'LOGIN_FAILED', 'Captain sign-in failed.');
      return { ok: false, error: res.error };
    }
    this.authToken = res.data.token;
    this.emitState({
      profile: res.data.profile,
      guestNotice: null,
      lastError: null,
    });
    return { ok: true, profile: res.data.profile };
  }

  public async loginGuest(
    captainName?: string,
    playtestInviteCode?: string,
  ): Promise<{ ok: true; profile: PlayerAccountProfile } | { ok: false; error: string }> {
    const res = await this.apiRequest<AuthSessionResponse>('/api/auth/guest', {
      method: 'POST',
      body: { captainName, playtestInviteCode },
    });
    if (!res.ok) return { ok: false, error: res.error };
    this.authToken = res.data.token;
    this.emitState({
      profile: res.data.profile,
      guestNotice: res.data.guestNotice ?? 'Guest session progress is not saved after logout.',
      lastError: null,
    });
    return { ok: true, profile: res.data.profile };
  }

  public async logout(): Promise<void> {
    this.disconnect(true);
    if (this.authToken) {
      await this.apiRequest('/api/auth/logout', { method: 'POST' });
    }
    this.authToken = null;
    this.emitState({
      profile: null,
      guestNotice: null,
      session: null,
      players: [],
      ships: [],
      crews: [],
      treasures: [],
      trades: [],
      chat: [],
      pingMs: null,
      lastError: null,
      connectionState: 'offline',
    });
  }

  public async listPublicSessions(): Promise<OceanSessionSummary[]> {
    const res = await this.apiRequest<{ sessions: OceanSessionSummary[] }>('/api/sessions');
    return res.ok ? res.data.sessions : [];
  }

  public async createSession(
    name: string,
    visibility: SessionVisibility,
    maxPlayers = 8,
  ): Promise<{ ok: true; session: OceanSessionSummary } | { ok: false; error: string }> {
    const res = await this.apiRequest<{ session: OceanSessionSummary }>('/api/sessions', {
      method: 'POST',
      body: { name, visibility, maxPlayers },
      requireToken: true,
    });
    if (!res.ok) return { ok: false, error: res.error };
    return { ok: true, session: res.data.session };
  }

  public async resolveInviteCode(
    inviteCode: string,
  ): Promise<{ ok: true; session: OceanSessionSummary } | { ok: false; error: string }> {
    const res = await this.apiRequest<{ session: OceanSessionSummary }>('/api/sessions/join-code', {
      method: 'POST',
      body: { inviteCode },
      requireToken: true,
    });
    if (!res.ok) return { ok: false, error: res.error };
    return { ok: true, session: res.data.session };
  }

  public connectToSession(sessionId: string, inviteCode?: string): Promise<SessionSnapshotPayload> {
    if (!this.authToken) {
      return Promise.reject(new Error('Sign in before joining a multiplayer ocean.'));
    }
    this.clearReconnectTimer();
    this.intentionalDisconnect = false;
    this.activeSessionId = sessionId;
    this.activeInviteCode = inviteCode;
    this.reconnectAttempts = 0;

    return this.openSocket(sessionId, inviteCode);
  }

  private openSocket(sessionId: string, inviteCode?: string): Promise<SessionSnapshotPayload> {
    return new Promise<SessionSnapshotPayload>((resolve, reject) => {
      if (this.ws) {
        try {
          this.ws.close(1000, 'Switching sessions');
        } catch {
          // ignore
        }
        this.ws = null;
      }

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${proto}//${window.location.host}/ws/ocean`;
      this.emitState({
        connectionState: this.reconnectAttempts > 0 ? 'reconnecting' : 'connecting',
        lastError: null,
      });

      const ws = new WebSocket(wsUrl);
      this.ws = ws;
      let settled = false;

      ws.addEventListener('open', () => {
        if (!this.authToken) {
          ws.close(4003, 'Missing auth token');
          return;
        }
        ws.send(
          JSON.stringify({
            type: 'auth',
            token: this.authToken,
            sessionId,
            inviteCode,
          } satisfies ClientMessage),
        );
      });

      ws.addEventListener('message', (ev) => {
        let msg: ServerMessage;
        try {
          msg = JSON.parse(String(ev.data)) as ServerMessage;
        } catch {
          return;
        }
        if (msg.type === 'session:snapshot') {
          this.reconnectAttempts = 0;
          this.startPingLoop();
          this.emitState({
            connectionState: 'connected',
            session: msg.payload.session,
            profile: msg.payload.profile,
            players: msg.payload.players,
            ships: msg.payload.ships,
            crews: msg.payload.crews,
            treasures: msg.payload.treasures,
            trades: msg.payload.trades,
            chat: msg.payload.recentChat,
            windAngle: msg.payload.windAngle,
            weather: msg.payload.weather,
            timeOfDay: msg.payload.timeOfDay,
            lastError: null,
          });
          this.hooks.onSnapshot?.(msg.payload);
          if (!settled) {
            settled = true;
            resolve(msg.payload);
          }
          return;
        }

        this.handleServerMessage(msg);

        if (!settled && msg.type === 'action:rejected') {
          settled = true;
          reject(new Error(msg.reason));
        }
      });

      ws.addEventListener('error', () => {
        if (!settled) {
          settled = true;
          reject(new Error('Could not establish WebSocket connection to Shared Ocean server.'));
        }
      });

      ws.addEventListener('close', (ev) => {
        this.stopPingLoop();
        if (this.ws === ws) {
          this.ws = null;
        }
        if (!settled) {
          settled = true;
          reject(new Error(ev.reason || 'Disconnected before joining session.'));
        }
        if (this.intentionalDisconnect || ev.code === 4003 || ev.code === 4004 || ev.code === 4009) {
          this.emitState({
            connectionState: 'offline',
            pingMs: null,
            session: this.intentionalDisconnect ? null : this.state.session,
          });
          return;
        }
        this.scheduleReconnect();
      });
    });
  }

  private handleServerMessage(msg: ServerMessage): void {
    switch (msg.type) {
      case 'world:delta': {
        this.emitState({
          players: msg.payload.players,
          ships: msg.payload.ships,
          crews: msg.payload.crews,
          windAngle: msg.payload.windAngle,
          weather: msg.payload.weather,
          timeOfDay: msg.payload.timeOfDay,
        });
        this.hooks.onWorldDelta?.(msg.payload);
        return;
      }
      case 'profile:updated': {
        this.emitState({ profile: msg.profile });
        this.hooks.onProfileUpdated?.(msg.profile);
        return;
      }
      case 'crew:updated': {
        this.emitState({ crews: msg.crews, ships: msg.ships });
        return;
      }
      case 'trade:updated': {
        this.emitState({ trades: msg.trades });
        return;
      }
      case 'chat:message': {
        if (msg.message.senderId !== 'server' && this.mutedSet.has(msg.message.senderId)) {
          return;
        }
        const nextChat = [...this.state.chat, msg.message].slice(-60);
        this.emitState({ chat: nextChat });
        return;
      }
      case 'projectile:spawned': {
        this.hooks.onProjectile?.(msg.projectile);
        return;
      }
      case 'combat:hit': {
        this.hooks.onCombatHit?.(msg.hit);
        return;
      }
      case 'ship:sunk': {
        this.hooks.onShipSunk?.(msg);
        return;
      }
      case 'treasure:claimed': {
        const nextTreasures = this.state.treasures.map((t) =>
          t.spotId === msg.spotId
            ? {
                ...t,
                claimedByPlayerId: msg.claimedByPlayerId,
                claimedByName: msg.claimedByName,
                claimedAt: Date.now(),
              }
            : t,
        );
        this.emitState({ treasures: nextTreasures });
        this.hooks.onTreasureClaimed?.(msg);
        return;
      }
      case 'action:rejected': {
        this.emitState({ lastError: msg.reason });
        this.hooks.onActionRejected?.(msg.code, msg.reason);
        return;
      }
      case 'pong': {
        const rtt = Math.max(1, Date.now() - msg.clientTime);
        this.emitState({ pingMs: rtt });
        return;
      }
    }
  }

  private startPingLoop(): void {
    this.stopPingLoop();
    this.send({ type: 'ping', clientTime: Date.now() });
    this.pingInterval = setInterval(() => {
      this.send({ type: 'ping', clientTime: Date.now() });
    }, 5000);
  }

  private stopPingLoop(): void {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private scheduleReconnect(): void {
    if (this.intentionalDisconnect || !this.activeSessionId || !this.authToken) return;
    if (this.reconnectAttempts >= 5) {
      this.emitState({
        connectionState: 'error',
        lastError: 'Lost connection to the Shared Ocean after 5 retries.',
      });
      return;
    }
    this.reconnectAttempts += 1;
    const delayMs = Math.min(8000, 1000 * Math.pow(2, this.reconnectAttempts - 1));
    this.emitState({
      connectionState: 'reconnecting',
      lastError: `Connection lost. Reconnecting (attempt ${this.reconnectAttempts}/5)...`,
    });
    this.clearReconnectTimer();
    this.reconnectTimer = setTimeout(() => {
      if (this.intentionalDisconnect || !this.activeSessionId) return;
      this.openSocket(this.activeSessionId, this.activeInviteCode).catch(() => {
        // close listener schedules next backoff attempt automatically
      });
    }, delayMs);
  }

  public send(msg: ClientMessage): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
    this.ws.send(JSON.stringify(msg));
    return true;
  }

  public toggleMutePlayer(playerId: string): void {
    if (this.mutedSet.has(playerId)) {
      this.mutedSet.delete(playerId);
    } else {
      this.mutedSet.add(playerId);
    }
    this.emitState({ mutedPlayerIds: Array.from(this.mutedSet) });
  }

  public disconnect(intentional = true): void {
    this.intentionalDisconnect = intentional;
    this.clearReconnectTimer();
    this.stopPingLoop();
    if (intentional) {
      this.activeSessionId = null;
      this.activeInviteCode = undefined;
    }
    if (this.ws) {
      try {
        this.ws.close(intentional ? 1000 : 1006, intentional ? 'Left session' : 'Dropped');
      } catch {
        // ignore
      }
      this.ws = null;
    }
    if (intentional) {
      this.emitState({
        connectionState: 'offline',
        pingMs: null,
        session: null,
        players: [],
        ships: [],
        crews: [],
        treasures: [],
        trades: [],
        chat: [],
        lastError: null,
      });
    }
  }
}
