import crypto from 'node:crypto';
import { RANK_LEVELS, TREASURE_SPOTS, WORLD_RADIUS } from '../src/game/constants';
import { CANNON_AMMO_SPECS, SHIP_CLASS_SPECS } from '../src/game/navalCombat';
import { avoidIslandShoals } from '../src/game/simulation';
import type { CannonAmmoType, WeatherKind } from '../src/game/types';
import {
  MP_CONSTANTS,
  type ClientMessage,
  type CrewRoleMp,
  type CrewState,
  type NetChatMessage,
  type NetCombatHitEvent,
  type NetPlayerState,
  type NetProjectileEvent,
  type NetShipState,
  type NetTradeOffer,
  type NetTreasureSpotState,
  type OceanSessionSummary,
  type PlayerAccountProfile,
  type ServerMessage,
  type SessionSnapshotPayload,
  type SessionVisibility,
  type ShipStationId,
} from '../src/shared/multiplayerTypes';
import type { AuthService } from './auth';
import type { PersistentWorldStore } from './store';

interface AuthoritativeProjectile {
  event: NetProjectileEvent;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  shooterCrewId: string | null;
  shooterName: string;
  age: number;
}

interface PlayerRuntimeMeta {
  lastMoveAt: number;
  lastMoveSeq: number;
  lastMeleeAt: number;
  chatTimestamps: number[];
  respawnTimer: number;
  disconnectedAt: number | null;
}

interface ShipControlInputState {
  steerInput: number;
  lastInputAt: number;
}

interface OceanSessionRuntime {
  sessionId: string;
  name: string;
  visibility: SessionVisibility;
  inviteCode?: string;
  hostCaptainName: string;
  maxPlayers: number;
  createdAt: number;
  windAngle: number;
  weather: WeatherKind;
  timeOfDay: number;
  players: Map<string, NetPlayerState>;
  playerMeta: Map<string, PlayerRuntimeMeta>;
  crews: Map<string, CrewState>;
  ships: Map<string, NetShipState>;
  shipControls: Map<string, ShipControlInputState>;
  treasures: Map<string, NetTreasureSpotState>;
  projectiles: AuthoritativeProjectile[];
  trades: Map<string, NetTradeOffer>;
  processedTradeRequestIds: Set<string>;
  chatHistory: NetChatMessage[];
  nextShipBerthIndex: number;
}

export type SessionBroadcastFn = (
  sessionId: string,
  msg: ServerMessage,
  targetPlayerIds?: string[],
) => void;

const SUPPLY_SHOP_CATALOG: Record<
  'planks' | 'cannonballs' | 'provisions' | 'chain' | 'incendiary' | 'heavy',
  { cost: number; amount: number; field: keyof PlayerAccountProfile; label: string }
> = {
  planks: { cost: 35, amount: 6, field: 'planks', label: 'Timber Planks' },
  cannonballs: { cost: 45, amount: 12, field: 'cannonballs', label: 'Standard Cannonballs' },
  provisions: { cost: 25, amount: 3, field: 'provisions', label: 'Grog Provisions' },
  chain: { cost: 55, amount: 6, field: 'chainShot', label: 'Chain Shot' },
  incendiary: { cost: 65, amount: 4, field: 'incendiaryShot', label: 'Incendiary Shot' },
  heavy: { cost: 70, amount: 4, field: 'heavyShot', label: 'Heavy Iron Shot' },
};

const BLOCKED_CHAT_WORDS = ['damnfool_placeholder', 'exploit_hack'];
const SHIP_FLAG_PALETTE = ['#d9a441', '#c94a38', '#38bdf8', '#34d399', '#a78bfa', '#fb923c'];

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function awardProfileXp(profile: PlayerAccountProfile, amount: number): void {
  profile.xp += Math.max(0, Math.round(amount));
  let newLevel = profile.level;
  for (const r of RANK_LEVELS) {
    if (profile.xp >= r.minXp) {
      newLevel = r.level;
    }
  }
  profile.level = newLevel;
}

function sanitizeChatText(raw: string): string {
  let clean = String(raw ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, MP_CONSTANTS.CHAT_MAX_LENGTH);
  for (const word of BLOCKED_CHAT_WORDS) {
    const re = new RegExp(word, 'gi');
    clean = clean.replace(re, '***');
  }
  return clean;
}

function canRoleUseStation(role: CrewRoleMp, station: Exclude<ShipStationId, 'none'>): boolean {
  if (role === 'captain') return true;
  if (station === 'helm') return role === 'navigator';
  if (station === 'cannon_port' || station === 'cannon_starboard') {
    return role === 'gunner' || role === 'crew_member';
  }
  if (station === 'repair') {
    return role === 'repairer' || role === 'crew_member' || role === 'navigator';
  }
  return false;
}

export class OceanWorldManager {
  private readonly store: PersistentWorldStore;
  private readonly auth: AuthService;
  private readonly sessions = new Map<string, OceanSessionRuntime>();
  private readonly playerToSession = new Map<string, string>();
  private broadcast: SessionBroadcastFn;
  private onVerifiedEvent: ((playerId: string, kind: 'treasure_claimed' | 'ship_sunk' | 'trade_completed') => void) | null = null;

  constructor(
    store: PersistentWorldStore,
    auth: AuthService,
    broadcast: SessionBroadcastFn = () => {},
  ) {
    this.store = store;
    this.auth = auth;
    this.broadcast = broadcast;

    // Seed one open public ocean realm ready for captains to join (0 players until real clients join!)
    this.createSession({
      name: 'Tortuga Shared Seas',
      visibility: 'public',
      hostCaptainName: 'Harbor Authority',
      fixedId: 'ocean_tortuga_public',
    });
  }

  public setBroadcastHandler(fn: SessionBroadcastFn): void {
    this.broadcast = fn;
  }

  public setVerifiedEventHandler(
    fn: (playerId: string, kind: 'treasure_claimed' | 'ship_sunk' | 'trade_completed') => void,
  ): void {
    this.onVerifiedEvent = fn;
  }

  public getPlayerOceanPresence(playerId: string): {
    inSession: boolean;
    sessionId: string | null;
    inCrew: boolean;
    x: number;
    z: number;
  } | null {
    const sessionId = this.playerToSession.get(playerId);
    if (!sessionId) return null;
    const session = this.sessions.get(sessionId);
    if (!session) return null;
    const player = session.players.get(playerId);
    if (!player || !player.connected) return null;
    const crew = player.crewId ? session.crews.get(player.crewId) : null;
    return {
      inSession: true,
      sessionId,
      inCrew: Boolean(crew && crew.members.length > 1),
      x: player.x,
      z: player.z,
    };
  }

  public getPlayersNearInSession(
    sessionId: string,
    x: number,
    z: number,
    radiusMeters: number,
  ): string[] {
    const session = this.sessions.get(sessionId);
    if (!session) return [];
    const r2 = radiusMeters * radiusMeters;
    const out: string[] = [];
    for (const p of session.players.values()) {
      if (!p.connected) continue;
      const dx = p.x - x;
      const dz = p.z - z;
      if (dx * dx + dz * dz <= r2) {
        out.push(p.playerId);
      }
    }
    return out;
  }

  public createSession(params: {
    name: string;
    visibility: SessionVisibility;
    hostCaptainName: string;
    maxPlayers?: number;
    fixedId?: string;
  }): OceanSessionSummary {
    const sessionId = params.fixedId ?? `ocean_${crypto.randomBytes(4).toString('hex')}`;
    const safeName =
      String(params.name ?? '')
        .replace(/[<>]/g, '')
        .trim()
        .slice(0, 36) || 'Shared Ocean Voyage';
    const maxPlayers = clamp(
      Math.round(params.maxPlayers ?? MP_CONSTANTS.MAX_SESSION_PLAYERS),
      2,
      MP_CONSTANTS.MAX_SESSION_PLAYERS,
    );
    const inviteCode =
      params.visibility === 'private'
        ? crypto.randomBytes(3).toString('hex').toUpperCase()
        : undefined;

    const treasures = new Map<string, NetTreasureSpotState>();
    for (const spot of TREASURE_SPOTS) {
      treasures.set(spot.id, {
        spotId: spot.id,
        islandId: spot.islandId,
        x: spot.x,
        z: spot.z,
        tierName: spot.tier.replace('_', ' '),
        goldValue:
          spot.tier === 'legendary_artifact'
            ? 340
            : spot.tier === 'ancient_relic'
              ? 240
              : spot.tier === 'gold_chest'
                ? 170
                : 110,
        claimedByPlayerId: null,
        claimedByName: null,
        claimedAt: null,
      });
    }

    const runtime: OceanSessionRuntime = {
      sessionId,
      name: safeName,
      visibility: params.visibility,
      inviteCode,
      hostCaptainName: params.hostCaptainName,
      maxPlayers,
      createdAt: Date.now(),
      windAngle: 0.65,
      weather: 'clear',
      timeOfDay: 10.2,
      players: new Map(),
      playerMeta: new Map(),
      crews: new Map(),
      ships: new Map(),
      shipControls: new Map(),
      treasures,
      projectiles: [],
      trades: new Map(),
      processedTradeRequestIds: new Set(),
      chatHistory: [],
      nextShipBerthIndex: 0,
    };

    this.sessions.set(sessionId, runtime);
    return this.toSessionSummary(runtime, true);
  }

  private toSessionSummary(s: OceanSessionRuntime, includeInviteCode: boolean): OceanSessionSummary {
    let connectedCount = 0;
    for (const p of s.players.values()) {
      if (p.connected) connectedCount++;
    }
    return {
      sessionId: s.sessionId,
      name: s.name,
      visibility: s.visibility,
      inviteCode: includeInviteCode ? s.inviteCode : undefined,
      playerCount: connectedCount,
      maxPlayers: s.maxPlayers,
      crewCount: s.crews.size,
      hostCaptainName: s.hostCaptainName,
      weather: s.weather,
      createdAt: s.createdAt,
    };
  }

  public listPublicSessions(): OceanSessionSummary[] {
    const out: OceanSessionSummary[] = [];
    for (const s of this.sessions.values()) {
      if (s.visibility === 'public') {
        out.push(this.toSessionSummary(s, false));
      }
    }
    return out.sort((a, b) => b.playerCount - a.playerCount || a.createdAt - b.createdAt);
  }

  public findSessionByInviteCode(codeRaw: string): OceanSessionSummary | null {
    const code = String(codeRaw ?? '').trim().toUpperCase();
    if (!code) return null;
    for (const s of this.sessions.values()) {
      if (s.inviteCode && s.inviteCode === code) {
        return this.toSessionSummary(s, true);
      }
    }
    return null;
  }

  public getSessionForPlayer(playerId: string): string | null {
    return this.playerToSession.get(playerId) ?? null;
  }

  public getSessionConnectedPlayerIds(sessionId: string): string[] {
    const s = this.sessions.get(sessionId);
    if (!s) return [];
    const ids: string[] = [];
    for (const p of s.players.values()) {
      if (p.connected) ids.push(p.playerId);
    }
    return ids;
  }

  private allocateCrewAndShip(session: OceanSessionRuntime, profile: PlayerAccountProfile): CrewState {
    const crewId = `crew_${crypto.randomBytes(4).toString('hex')}`;
    const shipId = `ship_${crypto.randomBytes(4).toString('hex')}`;
    const berthIdx = session.nextShipBerthIndex++;
    const shipSpec = SHIP_CLASS_SPECS[profile.activeShipClass] ?? SHIP_CLASS_SPECS.sloop;

    // Position ships neatly along Tortuga Harbor bay in distinct berths so ships never overlap on join
    const berthX = 18 + (berthIdx % 4) * 20;
    const berthZ = 22 + Math.floor(berthIdx / 4) * 24;
    const flagColorHex = SHIP_FLAG_PALETTE[berthIdx % SHIP_FLAG_PALETTE.length];

    const ship: NetShipState = {
      shipId,
      name: `${profile.captainName}'s ${shipSpec.name}`,
      crewId,
      ownerPlayerId: profile.playerId,
      shipClass: profile.activeShipClass,
      x: berthX,
      z: berthZ,
      heading: 0.4,
      speed: 0,
      sailTarget: 0,
      sailDeployment: 0,
      anchorDropped: true,
      hull: 100 + shipSpec.hullBonus,
      maxHull: 100 + shipSpec.hullBonus,
      leaks: 0,
      waterLevel: 0,
      fireLevel: 0,
      sailIntegrity: 100,
      sunk: false,
      helmOperatorId: null,
      portCannonOperatorId: null,
      starboardCannonOperatorId: null,
      lastPortFireAt: 0,
      lastStarboardFireAt: 0,
      cargoPlanks: profile.planks,
      cargoCannonballs: profile.cannonballs,
      flagColorHex,
      sailColorHex: '#f1e4c6',
      hullColorHex: '#5c3c24',
    };

    const crew: CrewState = {
      crewId,
      name: `${profile.captainName}'s Crew`,
      captainId: profile.playerId,
      shipId,
      maxMembers: MP_CONSTANTS.MAX_CREW_SIZE,
      activeVoyageId: 'quest_first_voyage',
      sharedGoldPool: 0,
      members: [
        {
          playerId: profile.playerId,
          captainName: profile.captainName,
          level: profile.level,
          role: 'captain',
          connected: true,
          station: 'none',
        },
      ],
    };

    session.ships.set(shipId, ship);
    session.crews.set(crewId, crew);
    session.shipControls.set(shipId, { steerInput: 0, lastInputAt: 0 });
    return crew;
  }

  public joinSession(
    profile: PlayerAccountProfile,
    sessionId: string,
    inviteCode?: string,
  ): { ok: true; snapshot: SessionSnapshotPayload } | { ok: false; error: string } {
    const session = this.sessions.get(sessionId);
    if (!session) {
      return { ok: false, error: 'Ocean session no longer exists.' };
    }

    if (session.visibility === 'private') {
      const existingPlayer = session.players.get(profile.playerId);
      if (!existingPlayer && session.inviteCode !== String(inviteCode ?? '').trim().toUpperCase()) {
        return { ok: false, error: 'Invalid invite code for this private ocean session.' };
      }
    }

    // Remove player from any previous different session cleanly
    const prevSessionId = this.playerToSession.get(profile.playerId);
    if (prevSessionId && prevSessionId !== sessionId) {
      this.leaveSession(profile.playerId, true);
    }

    // Reconnection path if player already exists in this session!
    const existing = session.players.get(profile.playerId);
    if (existing) {
      existing.connected = true;
      existing.captainName = profile.captainName;
      existing.level = profile.level;
      const meta = session.playerMeta.get(profile.playerId);
      if (meta) {
        meta.disconnectedAt = null;
        meta.lastMoveAt = Date.now();
      }
      if (existing.crewId) {
        const crew = session.crews.get(existing.crewId);
        const mem = crew?.members.find((m) => m.playerId === profile.playerId);
        if (mem) mem.connected = true;
      }
      this.playerToSession.set(profile.playerId, sessionId);
      this.pushSystemChat(session, `${profile.captainName} reconnected to the ocean.`);
      this.broadcast(sessionId, {
        type: 'crew:updated',
        crews: Array.from(session.crews.values()),
        ships: Array.from(session.ships.values()),
      });
      return { ok: true, snapshot: this.buildSnapshot(session, profile) };
    }

    // Capacity check
    let connectedCount = 0;
    for (const p of session.players.values()) {
      if (p.connected) connectedCount++;
    }
    if (connectedCount >= session.maxPlayers) {
      return {
        ok: false,
        error: `Ocean session is full (${connectedCount}/${session.maxPlayers} captains).`,
      };
    }

    // Create a starting crew & ship for this captain (can also join another captain's crew in-session!)
    const crew = this.allocateCrewAndShip(session, profile);
    const spawnOffset = (session.players.size % 6) * 2.1;
    const playerState: NetPlayerState = {
      playerId: profile.playerId,
      captainName: profile.captainName,
      level: profile.level,
      isGuest: profile.isGuest,
      crewId: crew.crewId,
      role: 'captain',
      x: -2 + spawnOffset,
      y: 2.4,
      z: 10 + (session.players.size % 2) * 1.8,
      heading: 0.4,
      anim: 'idle',
      hp: 100,
      maxHp: 100,
      alive: true,
      aboardShipId: null,
      station: 'none',
      connected: true,
      outfitId: 'outfit_deckhand',
    };

    session.players.set(profile.playerId, playerState);
    session.playerMeta.set(profile.playerId, {
      lastMoveAt: Date.now(),
      lastMoveSeq: 0,
      lastMeleeAt: 0,
      chatTimestamps: [],
      respawnTimer: 0,
      disconnectedAt: null,
    });
    this.playerToSession.set(profile.playerId, sessionId);

    this.pushSystemChat(session, `${profile.captainName} sailed into ${session.name}.`);
    this.broadcast(sessionId, {
      type: 'crew:updated',
      crews: Array.from(session.crews.values()),
      ships: Array.from(session.ships.values()),
    });

    return { ok: true, snapshot: this.buildSnapshot(session, profile) };
  }

  public handleDisconnect(playerId: string): void {
    const sessionId = this.playerToSession.get(playerId);
    if (!sessionId) return;
    const session = this.sessions.get(sessionId);
    if (!session) return;
    const player = session.players.get(playerId);
    if (!player) return;

    // Immediately release ship station locks so ship stays operable by crewmates
    this.releasePlayerStation(session, player);
    player.connected = false;
    const meta = session.playerMeta.get(playerId);
    if (meta) meta.disconnectedAt = Date.now();

    // Update crew member status & safely transfer captaincy if needed
    if (player.crewId) {
      const crew = session.crews.get(player.crewId);
      if (crew) {
        const member = crew.members.find((m) => m.playerId === playerId);
        if (member) {
          member.connected = false;
          member.station = 'none';
        }
        if (crew.captainId === playerId) {
          const nextCaptain = crew.members.find((m) => m.connected && m.playerId !== playerId);
          if (nextCaptain) {
            crew.captainId = nextCaptain.playerId;
            nextCaptain.role = 'captain';
            const nextPlayer = session.players.get(nextCaptain.playerId);
            if (nextPlayer) nextPlayer.role = 'captain';
            const ship = session.ships.get(crew.shipId);
            if (ship) ship.ownerPlayerId = nextCaptain.playerId;
            this.pushSystemChat(
              session,
              `Captain ${player.captainName} disconnected — ${nextCaptain.captainName} assumes command.`,
            );
          }
        }
      }
    }

    // Persist profile immediately on disconnect
    const liveProfile = this.auth.getLiveProfileRef(playerId);
    if (liveProfile) {
      this.auth.persistProfile(liveProfile);
    }

    this.pushSystemChat(session, `${player.captainName} lost connection (60s reconnect window).`);
    this.broadcast(sessionId, {
      type: 'crew:updated',
      crews: Array.from(session.crews.values()),
      ships: Array.from(session.ships.values()),
    });
  }

  public leaveSession(playerId: string, silent = false): void {
    const sessionId = this.playerToSession.get(playerId);
    if (!sessionId) return;
    const session = this.sessions.get(sessionId);
    this.playerToSession.delete(playerId);
    if (!session) return;

    const player = session.players.get(playerId);
    if (!player) return;

    this.releasePlayerStation(session, player);
    this.removePlayerFromCrew(session, player);
    session.players.delete(playerId);
    session.playerMeta.delete(playerId);

    // Cancel any pending trades involving this player
    let tradeChanged = false;
    for (const tr of session.trades.values()) {
      if (
        tr.status === 'pending' &&
        (tr.fromPlayerId === playerId || tr.toPlayerId === playerId)
      ) {
        tr.status = 'cancelled';
        tradeChanged = true;
      }
    }
    if (tradeChanged) {
      this.broadcast(sessionId, {
        type: 'trade:updated',
        trades: Array.from(session.trades.values()).filter((t) => t.status === 'pending'),
      });
    }

    const liveProfile = this.auth.getLiveProfileRef(playerId);
    if (liveProfile) {
      this.auth.persistProfile(liveProfile);
    }

    if (!silent) {
      this.pushSystemChat(session, `${player.captainName} departed the session.`);
      this.broadcast(sessionId, {
        type: 'crew:updated',
        crews: Array.from(session.crews.values()),
        ships: Array.from(session.ships.values()),
      });
    }
  }

  private removePlayerFromCrew(session: OceanSessionRuntime, player: NetPlayerState): void {
    if (!player.crewId) return;
    const crew = session.crews.get(player.crewId);
    player.crewId = null;
    player.aboardShipId = null;
    player.station = 'none';
    if (!crew) return;

    crew.members = crew.members.filter((m) => m.playerId !== player.playerId);
    if (crew.members.length === 0) {
      session.ships.delete(crew.shipId);
      session.shipControls.delete(crew.shipId);
      session.crews.delete(crew.crewId);
      return;
    }

    if (crew.captainId === player.playerId) {
      const nextCap = crew.members.find((m) => m.connected) ?? crew.members[0];
      crew.captainId = nextCap.playerId;
      nextCap.role = 'captain';
      const nextPlayer = session.players.get(nextCap.playerId);
      if (nextPlayer) nextPlayer.role = 'captain';
      const ship = session.ships.get(crew.shipId);
      if (ship) ship.ownerPlayerId = nextCap.playerId;
    }
  }

  private releasePlayerStation(session: OceanSessionRuntime, player: NetPlayerState): void {
    if (player.station === 'none') return;
    for (const ship of session.ships.values()) {
      if (ship.helmOperatorId === player.playerId) ship.helmOperatorId = null;
      if (ship.portCannonOperatorId === player.playerId) ship.portCannonOperatorId = null;
      if (ship.starboardCannonOperatorId === player.playerId) ship.starboardCannonOperatorId = null;
    }
    player.station = 'none';
    if (player.crewId) {
      const mem = session.crews
        .get(player.crewId)
        ?.members.find((m) => m.playerId === player.playerId);
      if (mem) mem.station = 'none';
    }
  }

  private reject(sessionId: string, playerId: string, code: string, reason: string): void {
    this.broadcast(sessionId, { type: 'action:rejected', code, reason }, [playerId]);
  }

  private pushSystemChat(session: OceanSessionRuntime, text: string): void {
    const msg: NetChatMessage = {
      id: `sys_${crypto.randomBytes(4).toString('hex')}`,
      channel: 'system',
      senderId: 'server',
      senderName: 'Harbor Herald',
      text,
      timestamp: Date.now(),
    };
    session.chatHistory.push(msg);
    if (session.chatHistory.length > 50) {
      session.chatHistory = session.chatHistory.slice(-50);
    }
    this.broadcast(session.sessionId, { type: 'chat:message', message: msg });
  }

  private buildSnapshot(
    session: OceanSessionRuntime,
    profile: PlayerAccountProfile,
  ): SessionSnapshotPayload {
    return {
      session: this.toSessionSummary(session, true),
      selfPlayerId: profile.playerId,
      profile: { ...profile },
      players: Array.from(session.players.values()).map((p) => ({ ...p })),
      ships: Array.from(session.ships.values()).map((sh) => ({ ...sh })),
      crews: Array.from(session.crews.values()).map((c) => ({
        ...c,
        members: c.members.map((m) => ({ ...m })),
      })),
      treasures: Array.from(session.treasures.values()).map((t) => ({ ...t })),
      trades: Array.from(session.trades.values())
        .filter((t) => t.status === 'pending')
        .map((t) => ({ ...t })),
      recentChat: session.chatHistory.slice(-30),
      windAngle: session.windAngle,
      weather: session.weather,
      timeOfDay: session.timeOfDay,
      serverTime: Date.now(),
    };
  }

  /* ======================== AUTHORITATIVE MESSAGE HANDLER ======================== */

  public handleClientMessage(playerId: string, msg: ClientMessage): void {
    const sessionId = this.playerToSession.get(playerId);
    if (!sessionId) return;
    const session = this.sessions.get(sessionId);
    if (!session) return;
    const player = session.players.get(playerId);
    const meta = session.playerMeta.get(playerId);
    const profile = this.auth.getLiveProfileRef(playerId);
    if (!player || !meta || !profile) return;

    if (msg.type === 'ping') {
      this.broadcast(
        sessionId,
        { type: 'pong', clientTime: msg.clientTime, serverTime: Date.now() },
        [playerId],
      );
      return;
    }

    switch (msg.type) {
      case 'player:move': {
        if (!player.alive) return;
        if (
          !Number.isFinite(msg.x) ||
          !Number.isFinite(msg.y) ||
          !Number.isFinite(msg.z) ||
          !Number.isFinite(msg.heading)
        ) {
          this.reject(sessionId, playerId, 'INVALID_POS', 'Rejected non-finite movement coordinates.');
          return;
        }
        if (msg.seq < meta.lastMoveSeq) return;
        meta.lastMoveSeq = msg.seq;

        const now = Date.now();
        const dtSec = clamp((now - meta.lastMoveAt) / 1000, 0.04, 1.5);
        meta.lastMoveAt = now;

        // Bounds validation inside expanded frontier world
        const targetX = clamp(msg.x, -WORLD_RADIUS, WORLD_RADIUS);
        const targetZ = clamp(msg.z, -WORLD_RADIUS, WORLD_RADIUS);
        const targetY = clamp(msg.y, -28, 65);

        // Anti-speedhack / anti-teleport check (allow boarding deck motion if aboard moving ship)
        const dist = Math.hypot(targetX - player.x, targetZ - player.z);
        const maxAllowed = MP_CONSTANTS.MAX_PLAYER_SPEED_MPS * dtSec + 8.5;
        if (dist > maxAllowed) {
          this.store.addAudit({
            category: 'anticheat',
            playerId,
            detail: `Rejected impossible movement jump of ${dist.toFixed(1)}m in ${dtSec.toFixed(2)}s`,
          });
          this.reject(
            sessionId,
            playerId,
            'SPEED_LIMIT',
            'Movement speed exceeded server bounds; position corrected.',
          );
          return;
        }

        // Validate aboardShipId proximity
        let validAboard: string | null = null;
        if (msg.aboardShipId) {
          const ship = session.ships.get(msg.aboardShipId);
          if (ship && !ship.sunk && Math.hypot(targetX - ship.x, targetZ - ship.z) <= 18) {
            validAboard = ship.shipId;
          }
        }

        player.x = targetX;
        player.y = targetY;
        player.z = targetZ;
        player.heading = msg.heading;
        player.anim = msg.anim;
        player.aboardShipId = validAboard;
        if (!validAboard && player.station !== 'none') {
          this.releasePlayerStation(session, player);
        }
        return;
      }

      case 'ship:station_claim': {
        const ship = session.ships.get(msg.shipId);
        if (!ship || ship.sunk) {
          this.reject(sessionId, playerId, 'NO_SHIP', 'Ship is unavailable.');
          return;
        }
        if (player.crewId !== ship.crewId) {
          this.reject(
            sessionId,
            playerId,
            'NOT_SHIP_CREW',
            'You cannot operate stations on another crew’s vessel.',
          );
          return;
        }
        if (Math.hypot(player.x - ship.x, player.z - ship.z) > 18) {
          this.reject(sessionId, playerId, 'TOO_FAR', 'Move aboard your ship to man that station.');
          return;
        }
        if (!canRoleUseStation(player.role, msg.station)) {
          this.reject(
            sessionId,
            playerId,
            'ROLE_DENIED',
            `Your role (${player.role}) cannot claim the ${msg.station} station.`,
          );
          return;
        }

        // Enforce single-operator station locks
        if (msg.station === 'helm' && ship.helmOperatorId && ship.helmOperatorId !== playerId) {
          this.reject(sessionId, playerId, 'STATION_BUSY', 'Another crew member is already steering the helm.');
          return;
        }
        if (
          msg.station === 'cannon_port' &&
          ship.portCannonOperatorId &&
          ship.portCannonOperatorId !== playerId
        ) {
          this.reject(sessionId, playerId, 'STATION_BUSY', 'Port broadside is already manned.');
          return;
        }
        if (
          msg.station === 'cannon_starboard' &&
          ship.starboardCannonOperatorId &&
          ship.starboardCannonOperatorId !== playerId
        ) {
          this.reject(sessionId, playerId, 'STATION_BUSY', 'Starboard broadside is already manned.');
          return;
        }

        this.releasePlayerStation(session, player);
        player.aboardShipId = ship.shipId;
        player.station = msg.station;
        if (msg.station === 'helm') ship.helmOperatorId = playerId;
        if (msg.station === 'cannon_port') ship.portCannonOperatorId = playerId;
        if (msg.station === 'cannon_starboard') ship.starboardCannonOperatorId = playerId;

        const mem = session.crews
          .get(ship.crewId)
          ?.members.find((m) => m.playerId === playerId);
        if (mem) mem.station = msg.station;

        this.broadcast(sessionId, {
          type: 'crew:updated',
          crews: Array.from(session.crews.values()),
          ships: Array.from(session.ships.values()),
        });
        return;
      }

      case 'ship:station_release': {
        this.releasePlayerStation(session, player);
        this.broadcast(sessionId, {
          type: 'crew:updated',
          crews: Array.from(session.crews.values()),
          ships: Array.from(session.ships.values()),
        });
        return;
      }

      case 'ship:control_input': {
        const ship = session.ships.get(msg.shipId);
        if (!ship || ship.sunk) {
          this.reject(sessionId, playerId, 'NO_SHIP', 'Ship unavailable.');
          return;
        }
        if (player.crewId !== ship.crewId) {
          this.reject(sessionId, playerId, 'NOT_SHIP_CREW', 'Cannot steer another crew’s ship.');
          return;
        }
        // Only the helm operator (or captain/navigator if helm is free) may steer
        if (ship.helmOperatorId && ship.helmOperatorId !== playerId) {
          this.reject(sessionId, playerId, 'HELM_LOCKED', 'Helm is currently operated by another crewmate.');
          return;
        }
        if (!ship.helmOperatorId) {
          if (!canRoleUseStation(player.role, 'helm')) {
            this.reject(
              sessionId,
              playerId,
              'ROLE_DENIED',
              'Only the Captain or Navigator can take the helm.',
            );
            return;
          }
          ship.helmOperatorId = playerId;
          player.station = 'helm';
          player.aboardShipId = ship.shipId;
        }

        if (typeof msg.sailTarget === 'number' && Number.isFinite(msg.sailTarget)) {
          ship.sailTarget = clamp(msg.sailTarget, 0, 1);
          if (ship.sailTarget > 0.05) ship.anchorDropped = false;
        } else if (typeof msg.sailDelta === 'number' && Number.isFinite(msg.sailDelta)) {
          ship.sailTarget = clamp(ship.sailTarget + clamp(msg.sailDelta, -0.35, 0.35), 0, 1);
          if (ship.sailTarget > 0.05) ship.anchorDropped = false;
        }
        if (msg.toggleAnchor) {
          ship.anchorDropped = !ship.anchorDropped;
          if (ship.anchorDropped) ship.sailTarget = 0;
        }
        if (typeof msg.steerInput === 'number' && Number.isFinite(msg.steerInput)) {
          const ctrl = session.shipControls.get(ship.shipId) ?? { steerInput: 0, lastInputAt: 0 };
          ctrl.steerInput = clamp(msg.steerInput, -1, 1);
          ctrl.lastInputAt = Date.now();
          session.shipControls.set(ship.shipId, ctrl);
        }
        return;
      }

      case 'ship:cannon_fire': {
        const ship = session.ships.get(msg.shipId);
        if (!ship || ship.sunk) {
          this.reject(sessionId, playerId, 'NO_SHIP', 'Ship unavailable for cannon fire.');
          return;
        }
        if (player.crewId !== ship.crewId) {
          this.reject(sessionId, playerId, 'NOT_SHIP_CREW', 'You cannot fire another crew’s cannons.');
          return;
        }
        const station: ShipStationId = msg.side === 'port' ? 'cannon_port' : 'cannon_starboard';
        if (!canRoleUseStation(player.role, station)) {
          this.reject(sessionId, playerId, 'ROLE_DENIED', 'Your crew role is not authorized to fire cannons.');
          return;
        }
        const existingOp =
          msg.side === 'port' ? ship.portCannonOperatorId : ship.starboardCannonOperatorId;
        if (existingOp && existingOp !== playerId) {
          this.reject(sessionId, playerId, 'STATION_BUSY', 'Another gunner is firing that broadside.');
          return;
        }
        if (Math.hypot(player.x - ship.x, player.z - ship.z) > 18) {
          this.reject(sessionId, playerId, 'TOO_FAR', 'Must be aboard ship to fire cannons.');
          return;
        }

        const now = Date.now();
        const lastFire = msg.side === 'port' ? ship.lastPortFireAt : ship.lastStarboardFireAt;
        if (now - lastFire < MP_CONSTANTS.CANNON_COOLDOWN_MS) {
          this.reject(sessionId, playerId, 'CANNON_COOLDOWN', 'Broadside cannon is still reloading.');
          return;
        }

        const ammoType: CannonAmmoType = CANNON_AMMO_SPECS[msg.ammoType] ? msg.ammoType : 'standard';
        const ammoField =
          ammoType === 'chain'
            ? 'chainShot'
            : ammoType === 'incendiary'
              ? 'incendiaryShot'
              : ammoType === 'heavy'
                ? 'heavyShot'
                : 'cannonballs';

        if ((profile[ammoField] as number) <= 0) {
          this.reject(sessionId, playerId, 'NO_AMMO', `Out of ${CANNON_AMMO_SPECS[ammoType].name}!`);
          return;
        }

        // Authoritative ammo deduction & cooldown timestamp
        (profile[ammoField] as number) -= 1;
        ship.cargoCannonballs = profile.cannonballs;
        if (msg.side === 'port') {
          ship.lastPortFireAt = now;
        } else {
          ship.lastStarboardFireAt = now;
        }
        this.auth.persistProfile(profile);
        this.broadcast(sessionId, { type: 'profile:updated', profile: { ...profile } }, [playerId]);

        const spec = CANNON_AMMO_SPECS[ammoType];
        const sideSign = msg.side === 'port' ? -1 : 1;
        const clampedYawOffset = clamp(Number(msg.aimYawOffset) || 0, -0.55, 0.55);
        const clampedPitch = clamp(Number(msg.aimPitch) || 0.14, 0.02, 0.45);
        const fireYaw = ship.heading + sideSign * (Math.PI / 2) + clampedYawOffset;

        const originX = ship.x + Math.sin(fireYaw) * 3.8;
        const originZ = ship.z + Math.cos(fireYaw) * 3.8;
        const originY = 2.6;
        const speed = spec.speed;
        const vx = Math.sin(fireYaw) * Math.cos(clampedPitch) * speed;
        const vy = Math.sin(clampedPitch) * speed;
        const vz = Math.cos(fireYaw) * Math.cos(clampedPitch) * speed;

        const event: NetProjectileEvent = {
          projectileId: `proj_${crypto.randomBytes(4).toString('hex')}`,
          shipId: ship.shipId,
          shooterId: playerId,
          side: msg.side,
          ammoType,
          originX,
          originY,
          originZ,
          vx,
          vy,
          vz,
          firedAt: now,
        };

        session.projectiles.push({
          event,
          x: originX,
          y: originY,
          z: originZ,
          vx,
          vy,
          vz,
          shooterCrewId: player.crewId,
          shooterName: player.captainName,
          age: 0,
        });

        this.broadcast(sessionId, { type: 'projectile:spawned', projectile: event });
        return;
      }

      case 'ship:repair': {
        const ship = session.ships.get(msg.shipId);
        if (!ship || ship.sunk || player.crewId !== ship.crewId) {
          this.reject(sessionId, playerId, 'REPAIR_DENIED', 'Cannot repair that vessel.');
          return;
        }
        if (!canRoleUseStation(player.role, 'repair')) {
          this.reject(sessionId, playerId, 'ROLE_DENIED', 'Your role cannot perform ship repairs.');
          return;
        }
        if (profile.planks <= 0) {
          this.reject(sessionId, playerId, 'NO_PLANKS', 'No timber planks left for repair.');
          return;
        }
        if (ship.leaks <= 0 && ship.hull >= ship.maxHull && ship.sailIntegrity >= 100) {
          this.reject(sessionId, playerId, 'NO_DAMAGE', 'Ship hull and sails are already intact.');
          return;
        }
        profile.planks -= 1;
        ship.cargoPlanks = profile.planks;
        const repairBonus = player.role === 'repairer' ? 1.4 : 1.0;
        if (ship.leaks > 0) ship.leaks = Math.max(0, ship.leaks - 1);
        ship.hull = Math.min(ship.maxHull, Math.round(ship.hull + 22 * repairBonus));
        ship.sailIntegrity = Math.min(100, Math.round(ship.sailIntegrity + 20 * repairBonus));
        this.auth.persistProfile(profile);
        this.broadcast(sessionId, { type: 'profile:updated', profile: { ...profile } }, [playerId]);
        this.broadcast(sessionId, {
          type: 'crew:updated',
          crews: Array.from(session.crews.values()),
          ships: Array.from(session.ships.values()),
        });
        return;
      }

      case 'ship:bail': {
        const ship = session.ships.get(msg.shipId);
        if (!ship || ship.sunk || player.crewId !== ship.crewId) return;
        const bailAmt = player.role === 'repairer' ? 30 : 20;
        ship.waterLevel = Math.max(0, ship.waterLevel - bailAmt);
        this.broadcast(sessionId, {
          type: 'crew:updated',
          crews: Array.from(session.crews.values()),
          ships: Array.from(session.ships.values()),
        });
        return;
      }

      case 'ship:extinguish': {
        const ship = session.ships.get(msg.shipId);
        if (!ship || ship.sunk || player.crewId !== ship.crewId) return;
        const douseAmt = player.role === 'repairer' ? 45 : 30;
        ship.fireLevel = Math.max(0, ship.fireLevel - douseAmt);
        this.broadcast(sessionId, {
          type: 'crew:updated',
          crews: Array.from(session.crews.values()),
          ships: Array.from(session.ships.values()),
        });
        return;
      }

      case 'ship:board_attempt': {
        const targetShip = session.ships.get(msg.targetShipId);
        if (!targetShip || targetShip.sunk) {
          this.reject(sessionId, playerId, 'NO_SHIP', 'Target ship cannot be boarded.');
          return;
        }
        if (targetShip.crewId === player.crewId) {
          this.reject(sessionId, playerId, 'OWN_SHIP', 'That is already your crew’s vessel.');
          return;
        }
        const playerDist = Math.hypot(player.x - targetShip.x, player.z - targetShip.z);
        const ownShip = player.crewId
          ? Array.from(session.ships.values()).find((s) => s.crewId === player.crewId)
          : null;
        const shipDist = ownShip
          ? Math.hypot(ownShip.x - targetShip.x, ownShip.z - targetShip.z)
          : Infinity;
        if (
          Math.min(playerDist, shipDist) > MP_CONSTANTS.BOARDING_MAX_DISTANCE
        ) {
          this.reject(
            sessionId,
            playerId,
            'BOARDING_TOO_FAR',
            `Sail within ${MP_CONSTANTS.BOARDING_MAX_DISTANCE}m to grapple and board ${targetShip.name}.`,
          );
          return;
        }

        this.releasePlayerStation(session, player);
        player.x = targetShip.x + Math.cos(targetShip.heading) * 1.5;
        player.y = 2.6;
        player.z = targetShip.z - Math.sin(targetShip.heading) * 1.5;
        player.aboardShipId = targetShip.shipId;
        this.pushSystemChat(session, `${player.captainName} boarded ${targetShip.name}!`);
        return;
      }

      case 'combat:melee_attack': {
        const target = session.players.get(msg.targetPlayerId);
        if (!target || !target.alive || !target.connected || target.playerId === playerId) return;
        if (target.crewId && target.crewId === player.crewId) {
          this.reject(sessionId, playerId, 'FRIENDLY_FIRE', 'Friendly fire against crewmates is disabled.');
          return;
        }
        const now = Date.now();
        if (now - meta.lastMeleeAt < 650) return;
        const dist = Math.hypot(target.x - player.x, target.z - player.z);
        if (dist > MP_CONSTANTS.MELEE_MAX_DISTANCE) {
          this.reject(sessionId, playerId, 'OUT_OF_RANGE', 'Target pirate is out of cutlass reach.');
          return;
        }
        meta.lastMeleeAt = now;
        const damage = 24;
        target.hp = Math.max(0, target.hp - damage);
        const hit: NetCombatHitEvent = {
          attackerId: playerId,
          attackerName: player.captainName,
          targetType: 'player',
          targetId: target.playerId,
          damage,
          remainingHp: target.hp,
          x: target.x,
          y: target.y + 1,
          z: target.z,
        };
        this.broadcast(sessionId, { type: 'combat:hit', hit });

        if (target.hp <= 0) {
          target.alive = false;
          this.releasePlayerStation(session, target);
          const tMeta = session.playerMeta.get(target.playerId);
          if (tMeta) tMeta.respawnTimer = 4.0;
          profile.gold += 35;
          awardProfileXp(profile, 30);
          this.auth.persistProfile(profile);
          this.broadcast(sessionId, { type: 'profile:updated', profile: { ...profile } }, [playerId]);
          this.pushSystemChat(
            session,
            `${player.captainName} bested ${target.captainName} in boarding combat (+35g)!`,
          );
        }
        return;
      }

      case 'crew:join': {
        const targetCrew = session.crews.get(msg.crewId);
        if (!targetCrew) {
          this.reject(sessionId, playerId, 'NO_CREW', 'Target crew no longer exists.');
          return;
        }
        if (player.crewId === targetCrew.crewId) return;
        if (targetCrew.members.length >= targetCrew.maxMembers) {
          this.reject(sessionId, playerId, 'CREW_FULL', 'That crew is already at full capacity.');
          return;
        }
        this.releasePlayerStation(session, player);
        this.removePlayerFromCrew(session, player);

        const defaultRole: CrewRoleMp =
          targetCrew.members.length === 1
            ? 'gunner'
            : targetCrew.members.length === 2
              ? 'repairer'
              : 'navigator';
        targetCrew.members.push({
          playerId,
          captainName: player.captainName,
          level: player.level,
          role: defaultRole,
          connected: true,
          station: 'none',
        });
        player.crewId = targetCrew.crewId;
        player.role = defaultRole;

        // Place joining crewmate right beside the crew's ship deck
        const ship = session.ships.get(targetCrew.shipId);
        if (ship && !ship.sunk) {
          player.x = ship.x;
          player.y = 2.6;
          player.z = ship.z;
          player.aboardShipId = ship.shipId;
        }

        this.pushSystemChat(
          session,
          `${player.captainName} joined ${targetCrew.name} as ${defaultRole.replace('_', ' ')}.`,
        );
        this.broadcast(sessionId, {
          type: 'crew:updated',
          crews: Array.from(session.crews.values()),
          ships: Array.from(session.ships.values()),
        });
        return;
      }

      case 'crew:leave': {
        if (!player.crewId) return;
        const currentCrew = session.crews.get(player.crewId);
        if (currentCrew && currentCrew.members.length <= 1) {
          this.reject(sessionId, playerId, 'ALREADY_SOLO', 'You are already sailing your own ship.');
          return;
        }
        this.releasePlayerStation(session, player);
        this.removePlayerFromCrew(session, player);
        const newCrew = this.allocateCrewAndShip(session, profile);
        player.crewId = newCrew.crewId;
        player.role = 'captain';
        const newShip = session.ships.get(newCrew.shipId);
        if (newShip) {
          player.x = newShip.x;
          player.y = 2.6;
          player.z = newShip.z;
          player.aboardShipId = newShip.shipId;
        }
        this.pushSystemChat(session, `${player.captainName} launched an independent vessel.`);
        this.broadcast(sessionId, {
          type: 'crew:updated',
          crews: Array.from(session.crews.values()),
          ships: Array.from(session.ships.values()),
        });
        return;
      }

      case 'crew:assign_role': {
        if (!player.crewId) return;
        const crew = session.crews.get(player.crewId);
        if (!crew || crew.captainId !== playerId) {
          this.reject(sessionId, playerId, 'CAPTAIN_ONLY', 'Only the ship Captain can assign crew roles.');
          return;
        }
        const member = crew.members.find((m) => m.playerId === msg.targetPlayerId);
        const targetPlayer = session.players.get(msg.targetPlayerId);
        if (!member || !targetPlayer) return;

        if (msg.role === 'captain' && msg.targetPlayerId !== playerId) {
          // Transfer captaincy cleanly
          const oldCapMem = crew.members.find((m) => m.playerId === playerId);
          if (oldCapMem) oldCapMem.role = 'navigator';
          player.role = 'navigator';
          crew.captainId = msg.targetPlayerId;
          const ship = session.ships.get(crew.shipId);
          if (ship) ship.ownerPlayerId = msg.targetPlayerId;
        }
        member.role = msg.role;
        targetPlayer.role = msg.role;
        this.releasePlayerStation(session, targetPlayer);
        this.pushSystemChat(
          session,
          `${member.captainName} assigned as ${msg.role.replace('_', ' ')} aboard ${crew.name}.`,
        );
        this.broadcast(sessionId, {
          type: 'crew:updated',
          crews: Array.from(session.crews.values()),
          ships: Array.from(session.ships.values()),
        });
        return;
      }

      case 'crew:kick': {
        if (!player.crewId) return;
        const crew = session.crews.get(player.crewId);
        if (!crew || crew.captainId !== playerId || msg.targetPlayerId === playerId) {
          this.reject(sessionId, playerId, 'CAPTAIN_ONLY', 'Only the Captain can dismiss another crew member.');
          return;
        }
        const targetPlayer = session.players.get(msg.targetPlayerId);
        const targetProfile = this.auth.getLiveProfileRef(msg.targetPlayerId);
        if (!targetPlayer || !targetProfile || targetPlayer.crewId !== crew.crewId) return;

        this.releasePlayerStation(session, targetPlayer);
        this.removePlayerFromCrew(session, targetPlayer);
        const soloCrew = this.allocateCrewAndShip(session, targetProfile);
        targetPlayer.crewId = soloCrew.crewId;
        targetPlayer.role = 'captain';
        this.pushSystemChat(session, `${targetPlayer.captainName} was dismissed from ${crew.name}.`);
        this.broadcast(sessionId, {
          type: 'crew:updated',
          crews: Array.from(session.crews.values()),
          ships: Array.from(session.ships.values()),
        });
        return;
      }

      case 'crew:select_voyage': {
        if (!player.crewId) return;
        const crew = session.crews.get(player.crewId);
        if (!crew || (crew.captainId !== playerId && player.role !== 'navigator')) {
          this.reject(sessionId, playerId, 'ROLE_DENIED', 'Only the Captain or Navigator can select crew voyages.');
          return;
        }
        crew.activeVoyageId = String(msg.voyageId ?? 'quest_first_voyage').slice(0, 64);
        this.broadcast(sessionId, {
          type: 'crew:updated',
          crews: Array.from(session.crews.values()),
          ships: Array.from(session.ships.values()),
        });
        return;
      }

      case 'treasure:claim': {
        const spot = session.treasures.get(msg.spotId);
        if (!spot) {
          this.reject(sessionId, playerId, 'NO_TREASURE', 'Treasure site not found.');
          return;
        }
        if (spot.claimedByPlayerId) {
          this.reject(
            sessionId,
            playerId,
            'ALREADY_CLAIMED',
            `This treasure was already unearthed by ${spot.claimedByName}.`,
          );
          return;
        }
        const dist = Math.hypot(player.x - spot.x, player.z - spot.z);
        if (dist > MP_CONSTANTS.TREASURE_CLAIM_DISTANCE) {
          this.reject(
            sessionId,
            playerId,
            'TOO_FAR',
            'Move directly over the buried treasure marker to dig it up.',
          );
          return;
        }

        // Atomic unique claim (anti-duplication!)
        spot.claimedByPlayerId = playerId;
        spot.claimedByName = player.captainName;
        spot.claimedAt = Date.now();

        profile.gold += spot.goldValue;
        awardProfileXp(profile, Math.round(spot.goldValue * 0.7));
        if (!profile.discoveredIslands.includes(spot.islandId)) {
          profile.discoveredIslands.push(spot.islandId);
        }
        this.auth.persistProfile(profile);
        this.broadcast(sessionId, { type: 'profile:updated', profile: { ...profile } }, [playerId]);

        // Crew share bonus for connected crewmates
        const crewBonusEach = Math.round(spot.goldValue * 0.4);
        if (player.crewId) {
          const crew = session.crews.get(player.crewId);
          if (crew) {
            for (const m of crew.members) {
              if (m.playerId === playerId || !m.connected) continue;
              const mateProfile = this.auth.getLiveProfileRef(m.playerId);
              if (mateProfile) {
                mateProfile.gold += crewBonusEach;
                awardProfileXp(mateProfile, Math.round(crewBonusEach * 0.6));
                this.auth.persistProfile(mateProfile);
                this.broadcast(
                  sessionId,
                  { type: 'profile:updated', profile: { ...mateProfile } },
                  [m.playerId],
                );
              }
            }
          }
        }

        this.store.addAudit({
          category: 'economy',
          playerId,
          detail: `Claimed unique treasure ${spot.spotId} (+${spot.goldValue}g)`,
        });

        this.onVerifiedEvent?.(playerId, 'treasure_claimed');
        this.broadcast(sessionId, {
          type: 'treasure:claimed',
          spotId: spot.spotId,
          claimedByPlayerId: playerId,
          claimedByName: player.captainName,
          goldAwarded: spot.goldValue,
          crewBonusEach,
        });
        return;
      }

      case 'economy:supply_buy': {
        const spec = SUPPLY_SHOP_CATALOG[msg.kind];
        if (!spec) {
          this.reject(sessionId, playerId, 'INVALID_ITEM', 'Unknown supply item.');
          return;
        }
        if (profile.gold < spec.cost) {
          this.reject(
            sessionId,
            playerId,
            'INSUFFICIENT_GOLD',
            `Need ${spec.cost} Gold (you have ${profile.gold}g).`,
          );
          return;
        }
        profile.gold -= spec.cost;
        (profile[spec.field] as number) = (profile[spec.field] as number) + spec.amount;
        this.auth.persistProfile(profile);
        this.store.addAudit({
          category: 'economy',
          playerId,
          detail: `Purchased +${spec.amount} ${spec.label} for ${spec.cost}g`,
        });
        this.broadcast(sessionId, { type: 'profile:updated', profile: { ...profile } }, [playerId]);
        return;
      }

      case 'trade:offer': {
        if (!msg.requestId || session.processedTradeRequestIds.has(msg.requestId)) {
          this.reject(sessionId, playerId, 'DUPLICATE_REQUEST', 'Duplicate or replayed trade request rejected.');
          return;
        }
        const targetPlayer = session.players.get(msg.toPlayerId);
        if (!targetPlayer || !targetPlayer.connected || msg.toPlayerId === playerId) {
          this.reject(sessionId, playerId, 'NO_TARGET', 'Trade partner must be connected in this ocean.');
          return;
        }
        const oGold = Math.floor(Number(msg.offerGold) || 0);
        const oPlanks = Math.floor(Number(msg.offerPlanks) || 0);
        const oBalls = Math.floor(Number(msg.offerCannonballs) || 0);
        const rGold = Math.floor(Number(msg.requestGold) || 0);
        const rPlanks = Math.floor(Number(msg.requestPlanks) || 0);
        const rBalls = Math.floor(Number(msg.requestCannonballs) || 0);

        if (
          oGold < 0 ||
          oPlanks < 0 ||
          oBalls < 0 ||
          rGold < 0 ||
          rPlanks < 0 ||
          rBalls < 0 ||
          (oGold + oPlanks + oBalls === 0 && rGold + rPlanks + rBalls === 0)
        ) {
          this.reject(sessionId, playerId, 'INVALID_TRADE', 'Trade amounts must be non-negative and non-empty.');
          return;
        }
        if (profile.gold < oGold || profile.planks < oPlanks || profile.cannonballs < oBalls) {
          this.reject(sessionId, playerId, 'INSUFFICIENT_FUNDS', 'You do not possess the offered gold or supplies.');
          return;
        }

        session.processedTradeRequestIds.add(msg.requestId);
        const trade: NetTradeOffer = {
          tradeId: `trd_${crypto.randomBytes(4).toString('hex')}`,
          fromPlayerId: playerId,
          fromCaptainName: player.captainName,
          toPlayerId: msg.toPlayerId,
          toCaptainName: targetPlayer.captainName,
          offerGold: oGold,
          offerPlanks: oPlanks,
          offerCannonballs: oBalls,
          requestGold: rGold,
          requestPlanks: rPlanks,
          requestCannonballs: rBalls,
          status: 'pending',
          createdAt: Date.now(),
        };
        session.trades.set(trade.tradeId, trade);
        this.broadcast(
          sessionId,
          {
            type: 'trade:updated',
            trades: Array.from(session.trades.values()).filter((t) => t.status === 'pending'),
            notice: `${player.captainName} sent a trade offer to ${targetPlayer.captainName}.`,
          },
          [playerId, msg.toPlayerId],
        );
        return;
      }

      case 'trade:accept': {
        if (!msg.requestId || session.processedTradeRequestIds.has(msg.requestId)) {
          this.reject(sessionId, playerId, 'DUPLICATE_REQUEST', 'Replayed trade acceptance rejected.');
          return;
        }
        const trade = session.trades.get(msg.tradeId);
        if (!trade || trade.status !== 'pending') {
          this.reject(sessionId, playerId, 'TRADE_EXPIRED', 'Trade offer is no longer pending.');
          return;
        }
        if (trade.toPlayerId !== playerId) {
          this.reject(sessionId, playerId, 'UNAUTHORIZED_TRADE', 'Only the recipient can accept this trade.');
          return;
        }
        const fromProfile = this.auth.getLiveProfileRef(trade.fromPlayerId);
        const toProfile = this.auth.getLiveProfileRef(trade.toPlayerId);
        if (!fromProfile || !toProfile) {
          trade.status = 'rejected';
          return;
        }
        // Re-validate BOTH balances atomically at accept time to block double-spending!
        if (
          fromProfile.gold < trade.offerGold ||
          fromProfile.planks < trade.offerPlanks ||
          fromProfile.cannonballs < trade.offerCannonballs
        ) {
          trade.status = 'rejected';
          this.reject(sessionId, playerId, 'SENDER_INSUFFICIENT', 'Offer sender no longer has the promised goods.');
          this.broadcast(
            sessionId,
            {
              type: 'trade:updated',
              trades: Array.from(session.trades.values()).filter((t) => t.status === 'pending'),
            },
            [trade.fromPlayerId, trade.toPlayerId],
          );
          return;
        }
        if (
          toProfile.gold < trade.requestGold ||
          toProfile.planks < trade.requestPlanks ||
          toProfile.cannonballs < trade.requestCannonballs
        ) {
          this.reject(sessionId, playerId, 'INSUFFICIENT_FUNDS', 'You lack the requested gold or supplies.');
          return;
        }

        session.processedTradeRequestIds.add(msg.requestId);
        trade.status = 'accepted';

        // Atomic swap
        fromProfile.gold = fromProfile.gold - trade.offerGold + trade.requestGold;
        fromProfile.planks = fromProfile.planks - trade.offerPlanks + trade.requestPlanks;
        fromProfile.cannonballs =
          fromProfile.cannonballs - trade.offerCannonballs + trade.requestCannonballs;

        toProfile.gold = toProfile.gold - trade.requestGold + trade.offerGold;
        toProfile.planks = toProfile.planks - trade.requestPlanks + trade.offerPlanks;
        toProfile.cannonballs =
          toProfile.cannonballs - trade.requestCannonballs + trade.offerCannonballs;

        this.auth.persistProfile(fromProfile);
        this.auth.persistProfile(toProfile);

        this.store.addAudit({
          category: 'economy',
          playerId,
          detail: `Completed trade ${trade.tradeId} between ${trade.fromCaptainName} and ${trade.toCaptainName}`,
        });

        this.onVerifiedEvent?.(trade.fromPlayerId, 'trade_completed');
        this.onVerifiedEvent?.(trade.toPlayerId, 'trade_completed');
        this.broadcast(sessionId, { type: 'profile:updated', profile: { ...fromProfile } }, [
          trade.fromPlayerId,
        ]);
        this.broadcast(sessionId, { type: 'profile:updated', profile: { ...toProfile } }, [
          trade.toPlayerId,
        ]);
        this.broadcast(
          sessionId,
          {
            type: 'trade:updated',
            trades: Array.from(session.trades.values()).filter((t) => t.status === 'pending'),
            notice: `Trade completed between ${trade.fromCaptainName} and ${trade.toCaptainName}!`,
          },
          [trade.fromPlayerId, trade.toPlayerId],
        );
        return;
      }

      case 'trade:cancel': {
        const trade = session.trades.get(msg.tradeId);
        if (!trade || trade.status !== 'pending') return;
        if (trade.fromPlayerId !== playerId && trade.toPlayerId !== playerId) return;
        trade.status = 'cancelled';
        this.broadcast(
          sessionId,
          {
            type: 'trade:updated',
            trades: Array.from(session.trades.values()).filter((t) => t.status === 'pending'),
            notice: `Trade cancelled by ${player.captainName}.`,
          },
          [trade.fromPlayerId, trade.toPlayerId],
        );
        return;
      }

      case 'chat:send': {
        const now = Date.now();
        meta.chatTimestamps = meta.chatTimestamps.filter((t) => now - t < 10_000);
        if (meta.chatTimestamps.length >= 5) {
          this.reject(sessionId, playerId, 'CHAT_RATE_LIMIT', 'Slow down! Wait a few seconds before sending another message.');
          return;
        }
        const text = sanitizeChatText(msg.text);
        if (!text) return;
        meta.chatTimestamps.push(now);

        const chatMsg: NetChatMessage = {
          id: `msg_${crypto.randomBytes(4).toString('hex')}`,
          channel: msg.channel === 'crew' ? 'crew' : 'session',
          senderId: playerId,
          senderName: player.captainName,
          text,
          timestamp: now,
        };
        session.chatHistory.push(chatMsg);
        if (session.chatHistory.length > 50) {
          session.chatHistory = session.chatHistory.slice(-50);
        }

        if (chatMsg.channel === 'crew' && player.crewId) {
          const crew = session.crews.get(player.crewId);
          const targets = crew?.members.filter((m) => m.connected).map((m) => m.playerId) ?? [
            playerId,
          ];
          this.broadcast(sessionId, { type: 'chat:message', message: chatMsg }, targets);
        } else {
          this.broadcast(sessionId, { type: 'chat:message', message: chatMsg });
        }
        return;
      }

      case 'player:report': {
        const reason = sanitizeChatText(msg.reason);
        if (!reason || !msg.targetPlayerId) return;
        this.store.addReport({
          reportId: `rep_${crypto.randomBytes(4).toString('hex')}`,
          reporterId: playerId,
          targetPlayerId: String(msg.targetPlayerId).slice(0, 48),
          reason,
          timestamp: Date.now(),
        });
        this.store.addAudit({
          category: 'moderation',
          playerId,
          detail: `Reported player ${msg.targetPlayerId}: ${reason}`,
        });
        this.broadcast(
          sessionId,
          {
            type: 'chat:message',
            message: {
              id: `sys_${crypto.randomBytes(4).toString('hex')}`,
              channel: 'system',
              senderId: 'server',
              senderName: 'Moderation',
              text: 'Your player report has been logged for review.',
              timestamp: Date.now(),
            },
          },
          [playerId],
        );
        return;
      }
    }
  }

  /* ======================== AUTHORITATIVE SIMULATION TICK (20Hz) ======================== */

  public step(dtSec: number): void {
    const dt = clamp(dtSec, 0.005, 0.2);
    const now = Date.now();

    for (const session of this.sessions.values()) {
      // Advance shared world time & wind gently
      session.timeOfDay = (session.timeOfDay + dt * 0.014) % 24;
      session.windAngle = (session.windAngle + Math.sin(now * 0.00004) * dt * 0.006) % (Math.PI * 2);

      // 1. Step disconnected player expiration (60s reconnect window) & respawns
      for (const [pid, p] of session.players.entries()) {
        const meta = session.playerMeta.get(pid);
        if (!meta) continue;
        if (!p.connected && meta.disconnectedAt && now - meta.disconnectedAt > 60_000) {
          this.leaveSession(pid, false);
          continue;
        }
        if (!p.alive && meta.respawnTimer > 0) {
          meta.respawnTimer -= dt;
          if (meta.respawnTimer <= 0) {
            p.alive = true;
            p.hp = p.maxHp;
            p.x = -2;
            p.y = 2.4;
            p.z = 10;
            p.aboardShipId = null;
          }
        }
      }

      // 2. Authoritative Ship Physics & Damage Control Conditions
      for (const ship of session.ships.values()) {
        if (ship.sunk) continue;
        const spec = SHIP_CLASS_SPECS[ship.shipClass] ?? SHIP_CLASS_SPECS.sloop;
        const ctrl = session.shipControls.get(ship.shipId);
        // Clear stale steer input after 350ms without input packets
        const activeSteer = ctrl && now - ctrl.lastInputAt < 350 ? ctrl.steerInput : 0;

        // Smooth sail deployment
        const targetSail = ship.anchorDropped ? 0 : ship.sailTarget;
        ship.sailDeployment += (targetSail - ship.sailDeployment) * Math.min(1, dt * 2.4);

        // Steering
        const turnRate = (0.72 + Math.min(0.42, Math.abs(ship.speed) * 0.035)) * spec.turnMult;
        if (!ship.anchorDropped && Math.abs(activeSteer) > 0.01) {
          ship.heading += activeSteer * turnRate * dt;
        }

        // Wind alignment + sail integrity speed calculation
        const cosWind = Math.cos(ship.heading - session.windAngle);
        const windBonus = 1 + cosWind * 0.25;
        const sailHealthFactor = 0.45 + 0.55 * (ship.sailIntegrity / 100);
        const waterDrag = Math.max(0.45, 1 - (ship.waterLevel / 100) * 0.45);
        const maxSpeed = 13.5 * spec.speedMult * windBonus * sailHealthFactor * waterDrag;
        const desiredSpeed = ship.anchorDropped ? 0 : maxSpeed * ship.sailDeployment;
        ship.speed += (desiredSpeed - ship.speed) * Math.min(1, dt * 1.45);

        const prevX = ship.x;
        const prevZ = ship.z;
        const nextX = clamp(ship.x + Math.sin(ship.heading) * ship.speed * dt, -WORLD_RADIUS + 20, WORLD_RADIUS - 20);
        const nextZ = clamp(ship.z + Math.cos(ship.heading) * ship.speed * dt, -WORLD_RADIUS + 20, WORLD_RADIUS - 20);
        const shoalSafe = avoidIslandShoals(nextX, nextZ, 9.5);
        ship.x = shoalSafe.x;
        ship.z = shoalSafe.z;
        if (shoalSafe.deflected) {
          ship.speed *= 0.65;
        }

        // Carry crew members who are actively stationed on this moving ship
        const dx = ship.x - prevX;
        const dz = ship.z - prevZ;
        if (Math.abs(dx) > 0.0001 || Math.abs(dz) > 0.0001) {
          for (const p of session.players.values()) {
            if (p.aboardShipId === ship.shipId && p.station !== 'none') {
              p.x += dx;
              p.z += dz;
            }
          }
        }

        // Leaks flood bilge & fire burns hull
        if (ship.leaks > 0) {
          ship.waterLevel = clamp(ship.waterLevel + ship.leaks * 1.35 * dt, 0, 100);
        }
        if (ship.fireLevel > 0) {
          ship.hull = Math.max(0, ship.hull - ship.fireLevel * 0.045 * dt);
          ship.fireLevel = Math.max(0, ship.fireLevel - 0.6 * dt);
        }
        if (ship.waterLevel >= 98 || ship.hull <= 0) {
          this.sinkShip(session, ship, 'The Deep', null);
        }
      }

      // 3. Authoritative Cannonball Ballistics & Ship Hit Detection
      const survivors: AuthoritativeProjectile[] = [];
      for (const proj of session.projectiles) {
        proj.age += dt;
        proj.vy -= 14.5 * dt;
        proj.x += proj.vx * dt;
        proj.y += proj.vy * dt;
        proj.z += proj.vz * dt;

        let hitHandled = false;
        for (const ship of session.ships.values()) {
          if (ship.sunk || ship.shipId === proj.event.shipId) continue;
          // Strict crew friendly-fire protection
          if (proj.shooterCrewId && ship.crewId === proj.shooterCrewId) continue;

          const horizDist = Math.hypot(proj.x - ship.x, proj.z - ship.z);
          if (horizDist <= 9.5 && proj.y <= 9.0 && proj.y >= -2.5) {
            const ammoSpec = CANNON_AMMO_SPECS[proj.event.ammoType] ?? CANNON_AMMO_SPECS.standard;
            const hullDmg = Math.round(ammoSpec.hullDamage);
            const sailDmg = Math.round(ammoSpec.sailDamage);
            const leaksOpened = 1 + (ammoSpec.breachBonus ?? 0);
            const fireAdded = ammoSpec.fireIgnite ?? 0;

            ship.hull = Math.max(0, Math.round(ship.hull - hullDmg));
            ship.sailIntegrity = Math.max(15, Math.round(ship.sailIntegrity - sailDmg));
            ship.leaks = Math.min(5, ship.leaks + leaksOpened);
            ship.fireLevel = Math.min(100, ship.fireLevel + fireAdded);

            const sunkNow = ship.hull <= 0;
            const hitEvent: NetCombatHitEvent = {
              attackerId: proj.event.shooterId,
              attackerName: proj.shooterName,
              targetType: 'ship',
              targetId: ship.shipId,
              damage: hullDmg,
              ammoType: proj.event.ammoType,
              remainingHp: ship.hull,
              leaksOpened,
              fireAdded,
              sunk: sunkNow,
              x: proj.x,
              y: Math.max(1.2, proj.y),
              z: proj.z,
            };
            this.broadcast(session.sessionId, { type: 'combat:hit', hit: hitEvent });

            if (sunkNow) {
              this.sinkShip(session, ship, proj.shooterName, proj.event.shooterId);
            }
            hitHandled = true;
            break;
          }
        }

        if (!hitHandled && proj.y > -2.5 && proj.age < 7.0) {
          survivors.push(proj);
        }
      }
      session.projectiles = survivors;

      // 4. Broadcast Interest-Filtered World Delta Snapshots to Connected Players
      if (session.players.size > 0) {
        const allShips = Array.from(session.ships.values());
        const allCrews = Array.from(session.crews.values());
        const allPlayers = Array.from(session.players.values());

        for (const recipient of allPlayers) {
          if (!recipient.connected) continue;
          // Interest management: send all crewmates + nearby players within INTEREST_RADIUS_METERS
          const visiblePlayers = allPlayers.filter(
            (p) =>
              p.playerId === recipient.playerId ||
              (recipient.crewId && p.crewId === recipient.crewId) ||
              Math.hypot(p.x - recipient.x, p.z - recipient.z) <= MP_CONSTANTS.INTEREST_RADIUS_METERS,
          );
          this.broadcast(
            session.sessionId,
            {
              type: 'world:delta',
              payload: {
                serverTime: now,
                windAngle: session.windAngle,
                weather: session.weather,
                timeOfDay: session.timeOfDay,
                players: visiblePlayers,
                ships: allShips,
                crews: allCrews,
              },
            },
            [recipient.playerId],
          );
        }
      }
    }
  }

  private sinkShip(
    session: OceanSessionRuntime,
    ship: NetShipState,
    attackerName: string,
    attackerPlayerId: string | null,
  ): void {
    if (ship.sunk) return;
    ship.sunk = true;
    ship.hull = 0;
    ship.speed = 0;
    ship.sailDeployment = 0;
    ship.sailTarget = 0;
    ship.helmOperatorId = null;
    ship.portCannonOperatorId = null;
    ship.starboardCannonOperatorId = null;

    const bountyGold = 120;
    if (attackerPlayerId) {
      const attackerProfile = this.auth.getLiveProfileRef(attackerPlayerId);
      if (attackerProfile) {
        attackerProfile.gold += bountyGold;
        awardProfileXp(attackerProfile, 95);
        this.auth.persistProfile(attackerProfile);
        this.broadcast(
          session.sessionId,
          { type: 'profile:updated', profile: { ...attackerProfile } },
          [attackerPlayerId],
        );
      }
      this.onVerifiedEvent?.(attackerPlayerId, 'ship_sunk');
    }

    // Disembark players aboard sunk vessel & refloat ship cleanly at harbor berth
    for (const p of session.players.values()) {
      if (p.aboardShipId === ship.shipId) {
        p.aboardShipId = null;
        p.station = 'none';
      }
    }

    this.broadcast(session.sessionId, {
      type: 'ship:sunk',
      shipId: ship.shipId,
      shipName: ship.name,
      attackerName,
      bountyGold,
    });
    this.pushSystemChat(
      session,
      `${ship.name} was sunk by ${attackerName}! Vessel refitted at Tortuga Harbor.`,
    );

    // Refit at Tortuga Harbor so crew can continue playing smoothly
    ship.sunk = false;
    ship.hull = ship.maxHull;
    ship.leaks = 0;
    ship.waterLevel = 0;
    ship.fireLevel = 0;
    ship.sailIntegrity = 100;
    ship.anchorDropped = true;
    ship.x = 22 + (Math.abs(ship.shipId.charCodeAt(5)) % 4) * 16;
    ship.z = 26;
  }
}
