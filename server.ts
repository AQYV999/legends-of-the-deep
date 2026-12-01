import 'dotenv/config';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import { WebSocketServer, WebSocket, type RawData } from 'ws';
import { AuthService } from './server/auth';
import { registerCommunityRoutes } from './server/communityRoutes';
import { CommunityService } from './server/communityService';
import { CommunityStore } from './server/communityStore';
import { OceanWorldManager } from './server/oceanWorld';
import {
  PlaytestReportStore,
  validateBugReportPayload,
  validateFeedbackPayload,
  validateIssueUpdatePayload,
} from './server/reportStore';
import {
  AdminAccessManager,
  CURATED_KNOWN_ISSUES,
  determineRecommendedStage,
  evaluateLaunchGates,
  getReleaseChannelSummary,
  verifyPlaytestAccessGate,
} from './server/releaseConfig';
import { PersistentWorldStore } from './server/store';
import { GAME_VERSION_INFO } from './src/game/version';
import type { SocialWsClientMessage, SocialWsServerMessage } from './src/shared/communityTypes';
import {
  MP_CONSTANTS,
  type ClientMessage,
  type PlayerAccountProfile,
  type ServerMessage,
} from './src/shared/multiplayerTypes';

export interface OceanServerOptions {
  port?: number;
  host?: string;
  persistToDisk?: boolean;
  dataDir?: string;
  attachFrontend?: boolean;
  tickMs?: number;
}

export interface OceanServerHandle {
  app: express.Express;
  server: http.Server;
  wss: WebSocketServer;
  store: PersistentWorldStore;
  communityStore: CommunityStore;
  community: CommunityService;
  reportStore: PlaytestReportStore;
  auth: AuthService;
  world: OceanWorldManager;
  getPort: () => number;
  start: () => Promise<number>;
  stop: () => Promise<void>;
}

interface AuthedSocketMeta {
  ws: WebSocket;
  playerId: string;
  sessionId: string;
  isAlive: boolean;
}

interface AuthedSocialSocketMeta {
  ws: WebSocket;
  playerId: string;
  isAlive: boolean;
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;
  if (!header.startsWith('Bearer ')) return null;
  const tok = header.slice(7).trim();
  return tok.length > 0 ? tok : null;
}

function getClientIp(req: Request): string {
  // Only trust X-Forwarded-For when explicitly deployed behind a trusted reverse proxy
  if (process.env.TRUST_PROXY === '1') {
    const xff = req.headers['x-forwarded-for'];
    if (typeof xff === 'string' && xff.length > 0) {
      return xff.split(',')[0].trim();
    }
  }
  return req.socket.remoteAddress ?? 'unknown';
}

function sendJson(ws: WebSocket, msg: ServerMessage): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

export function createOceanServer(options: OceanServerOptions = {}): OceanServerHandle {
  const app = express();
  const store = new PersistentWorldStore({
    persistToDisk: options.persistToDisk ?? true,
    dataDir: options.dataDir,
  });
  const reportStore = new PlaytestReportStore({
    persistToDisk: options.persistToDisk ?? true,
    dataDir: options.dataDir,
  });
  const communityStore = new CommunityStore({
    persistToDisk: options.persistToDisk ?? true,
    dataDir: options.dataDir,
  });
  const auth = new AuthService(store);
  const adminAccess = new AdminAccessManager();
  const socketsByPlayer = new Map<string, AuthedSocketMeta>();
  const socialSocketsByPlayer = new Map<string, AuthedSocialSocketMeta>();

  const world = new OceanWorldManager(store, auth, (sessionId, msg, targetPlayerIds) => {
    const serialized = JSON.stringify(msg);
    if (targetPlayerIds && targetPlayerIds.length > 0) {
      for (const pid of targetPlayerIds) {
        const meta = socketsByPlayer.get(pid);
        if (meta && meta.sessionId === sessionId && meta.ws.readyState === WebSocket.OPEN) {
          meta.ws.send(serialized);
        }
      }
      return;
    }
    for (const meta of socketsByPlayer.values()) {
      if (meta.sessionId === sessionId && meta.ws.readyState === WebSocket.OPEN) {
        meta.ws.send(serialized);
      }
    }
  });

  const sendSocialJson = (ws: WebSocket, msg: SocialWsServerMessage): void => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  };

  const community = new CommunityService(
    store,
    communityStore,
    auth,
    {
      isSocialConnected: (pid) => socialSocketsByPlayer.has(pid) || socketsByPlayer.has(pid),
      getOceanPresence: (pid) => world.getPlayerOceanPresence(pid),
      getPlayersNearInSession: (sid, x, z, r) => world.getPlayersNearInSession(sid, x, z, r),
      createPartySession: (params) => world.createSession(params),
    },
    (targetPlayerIds, msg) => {
      const serialized = JSON.stringify(msg);
      const deliver = (pid: string, meta: AuthedSocialSocketMeta) => {
        if (meta.ws.readyState !== WebSocket.OPEN) return;
        // Enforce recipient block/mute filters on real-time chat messages
        if (msg.type === 'social:chat_message') {
          if (
            community.isBlocked(pid, msg.message.senderId) ||
            community.isMuted(pid, msg.message.senderId)
          ) {
            return;
          }
        }
        meta.ws.send(serialized);
      };
      if (targetPlayerIds === 'all') {
        for (const [pid, meta] of socialSocketsByPlayer.entries()) {
          deliver(pid, meta);
        }
        return;
      }
      for (const pid of targetPlayerIds) {
        const meta = socialSocketsByPlayer.get(pid);
        if (meta) deliver(pid, meta);
      }
    },
  );

  world.setVerifiedEventHandler((playerId, kind) => {
    community.recordVerifiedGameplayEvent(playerId, kind, 1, 'authoritative_ocean');
  });

  app.disable('x-powered-by');
  const standardJsonParser = express.json({ limit: '64kb' });
  const bugReportJsonParser = express.json({ limit: '440kb' });
  app.use((req, res, next) => {
    if (req.path === '/api/bug-reports') {
      return bugReportJsonParser(req, res, next);
    }
    return standardJsonParser(req, res, next);
  });

  // Baseline security headers (preserve iframe embedding inside AI Studio preview)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  const requireAuth = (req: Request, res: Response): PlayerAccountProfile | null => {
    const token = extractBearerToken(req);
    const profile = auth.verifyToken(token);
    if (!profile) {
      res.status(401).json({ error: 'Authentication required. Please sign in again.' });
      return null;
    }
    return profile;
  };

  /* ======================== REST API ROUTES ======================== */

  app.get('/api/health', (_req, res) => {
    const sessions = world.listPublicSessions();
    const reports = reportStore.getCounts();
    const channel = getReleaseChannelSummary();
    res.json({
      ok: true,
      version: GAME_VERSION_INFO.version,
      releaseStage: GAME_VERSION_INFO.releaseStage,
      releaseChannel: channel.channel,
      inviteGateActive: channel.inviteGateActive,
      mode: 'authoritative-ws',
      tickHz: MP_CONSTANTS.SERVER_TICK_HZ,
      publicSessions: sessions.length,
      connectedPlayers: socketsByPlayer.size,
      feedbackCount: reports.feedbackCount,
      bugReportCount: reports.bugReportCount,
      openIssuesCount: reports.openIssuesCount,
      serverTime: Date.now(),
    });
  });

  app.get('/api/release/status', (_req, res) => {
    const channel = getReleaseChannelSummary();
    const gates = evaluateLaunchGates(channel);
    const recommendedStage = determineRecommendedStage(gates);
    const confirmedPublicIssues = reportStore.getPublicConfirmedKnownIssues();
    const changeExplanations = reportStore.getPublicChangeExplanations();
    res.json({
      ok: true,
      version: GAME_VERSION_INFO.version,
      milestone: GAME_VERSION_INFO.milestone,
      codename: GAME_VERSION_INFO.codename,
      buildDate: GAME_VERSION_INFO.buildDate,
      channel,
      recommendedStage,
      gates,
      knownIssues: [...CURATED_KNOWN_ISSUES, ...confirmedPublicIssues],
      changeExplanations,
      serverTime: Date.now(),
    });
  });

  app.post('/api/auth/register', (req, res) => {
    const ip = getClientIp(req);
    if (!auth.checkRateLimit(`reg:${ip}`, 15, 60_000)) {
      res.status(429).json({ error: 'Too many registration attempts. Please wait a minute.' });
      return;
    }
    const { username, password, captainName, playtestInviteCode } = req.body ?? {};
    const gateCheck = verifyPlaytestAccessGate(playtestInviteCode);
    if (!gateCheck.ok) {
      res.status(403).json({ error: gateCheck.error, code: 'PLAYTEST_INVITE_REQUIRED' });
      return;
    }
    const result = auth.register(username, password, captainName);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.status(201).json(result.data);
  });

  app.post('/api/auth/login', (req, res) => {
    const ip = getClientIp(req);
    if (!auth.checkRateLimit(`login:${ip}`, 25, 60_000)) {
      res.status(429).json({ error: 'Too many sign-in attempts. Please wait a minute.' });
      return;
    }
    const { username, password } = req.body ?? {};
    const result = auth.login(username, password);
    if (!result.ok) {
      res.status(401).json({ error: result.error });
      return;
    }
    res.json(result.data);
  });

  app.post('/api/auth/guest', (req, res) => {
    const ip = getClientIp(req);
    if (!auth.checkRateLimit(`guest:${ip}`, 30, 60_000)) {
      res.status(429).json({ error: 'Too many guest requests. Please wait a minute.' });
      return;
    }
    const { captainName, playtestInviteCode } = req.body ?? {};
    const gateCheck = verifyPlaytestAccessGate(playtestInviteCode);
    if (!gateCheck.ok) {
      res.status(403).json({ error: gateCheck.error, code: 'PLAYTEST_INVITE_REQUIRED' });
      return;
    }
    const data = auth.createGuestSession(captainName);
    res.status(201).json(data);
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = extractBearerToken(req);
    const profile = auth.verifyToken(token);
    if (profile) {
      const existingSock = socketsByPlayer.get(profile.playerId);
      if (existingSock) {
        socketsByPlayer.delete(profile.playerId);
        existingSock.ws.close(1000, 'Logged out');
      }
      const existingSocial = socialSocketsByPlayer.get(profile.playerId);
      if (existingSocial) {
        socialSocketsByPlayer.delete(profile.playerId);
        existingSocial.ws.close(1000, 'Logged out');
      }
      world.leaveSession(profile.playerId);
    }
    auth.logout(token);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', (req, res) => {
    const profile = requireAuth(req, res);
    if (!profile) return;
    res.json({ profile });
  });

  app.get('/api/sessions', (_req, res) => {
    res.json({ sessions: world.listPublicSessions() });
  });

  app.post('/api/sessions', (req, res) => {
    const profile = requireAuth(req, res);
    if (!profile) return;
    if (!auth.checkRateLimit(`sess:${profile.playerId}`, 10, 60_000)) {
      res.status(429).json({ error: 'Slow down before creating another ocean session.' });
      return;
    }
    const { name, visibility, maxPlayers } = req.body ?? {};
    const safeVis = visibility === 'private' ? 'private' : 'public';
    const summary = world.createSession({
      name: String(name ?? `${profile.captainName}'s Ocean`),
      visibility: safeVis,
      hostCaptainName: profile.captainName,
      maxPlayers: typeof maxPlayers === 'number' ? maxPlayers : MP_CONSTANTS.MAX_SESSION_PLAYERS,
    });
    res.status(201).json({ session: summary });
  });

  app.post('/api/sessions/join-code', (req, res) => {
    const profile = requireAuth(req, res);
    if (!profile) return;
    if (!auth.checkRateLimit(`joinCode:${profile.playerId}`, 12, 60_000)) {
      res.status(429).json({ error: 'Too many invite code attempts. Please wait a minute.' });
      return;
    }
    const { inviteCode } = req.body ?? {};
    const found = world.findSessionByInviteCode(String(inviteCode ?? ''));
    if (!found) {
      res.status(404).json({ error: 'No private ocean session matches that invite code.' });
      return;
    }
    res.json({ session: found });
  });

  app.post('/api/feedback', (req, res) => {
    const ip = getClientIp(req);
    if (!auth.checkRateLimit(`feedback:${ip}`, 10, 60_000)) {
      res.status(429).json({ error: 'Too many feedback submissions. Please wait a minute and try again.' });
      return;
    }
    const check = validateFeedbackPayload(req.body);
    if (!check.ok) {
      res.status(400).json({ error: check.error });
      return;
    }
    if (reportStore.isRecentDuplicate('feedback', [check.entry.category, check.entry.message])) {
      res.status(409).json({
        error: 'Identical feedback was already received moments ago. Thank you for your report!',
        duplicate: true,
      });
      return;
    }
    const stored = reportStore.addFeedback(check.entry);
    res.status(201).json({
      ok: true,
      id: stored.id,
      receivedAt: stored.receivedAt,
      storedOnServer: true,
    });
  });

  app.post('/api/bug-reports', (req, res) => {
    const ip = getClientIp(req);
    if (!auth.checkRateLimit(`bugreport:${ip}`, 8, 60_000)) {
      res.status(429).json({ error: 'Too many bug reports submitted recently. Please wait a minute.' });
      return;
    }
    const check = validateBugReportPayload(req.body);
    if (!check.ok) {
      res.status(400).json({ error: check.error });
      return;
    }
    if (reportStore.isRecentDuplicate('bug', [check.entry.title, check.entry.description])) {
      res.status(409).json({
        error: 'This exact bug report was already logged moments ago. Duplicate submission skipped.',
        duplicate: true,
      });
      return;
    }
    const { report, issue } = reportStore.addBugReport(check.entry);
    res.status(201).json({
      ok: true,
      id: report.id,
      issueId: issue.issueId,
      status: issue.status,
      receivedAt: report.receivedAt,
      storedOnServer: true,
      hasScreenshot: report.hasScreenshot,
    });
  });

  /* ======================== SERVER-ENFORCED ADMIN / RELEASE OPS ROUTES ======================== */

  app.get('/api/admin/access-info', (_req, res) => {
    res.json({
      ok: true,
      envKeyConfigured: adminAccess.isEnvKeyConfigured(),
      canClaimLocalOperator: adminAccess.canClaimLocalOperator(),
    });
  });

  app.post('/api/admin/claim', (req, res) => {
    const ip = getClientIp(req);
    if (!auth.checkRateLimit(`adminClaim:${ip}`, 10, 60_000)) {
      res.status(429).json({ error: 'Too many operator sign-in attempts. Please wait a minute.' });
      return;
    }
    const result = adminAccess.claimAdminSession(req.body?.adminKey);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.status(201).json({
      ok: true,
      adminToken: result.adminToken,
      mode: result.mode,
    });
  });

  app.get('/api/admin/release-panel', (req, res) => {
    const check = adminAccess.verifyRequest(req);
    if (!check.ok) {
      res.status(check.status).json({ error: check.error });
      return;
    }
    const channel = getReleaseChannelSummary();
    const gates = evaluateLaunchGates(channel);
    const reportCounts = reportStore.getCounts();
    const sessions = world.listPublicSessions();
    res.json({
      ok: true,
      adminMode: check.mode,
      channel,
      gates,
      counts: {
        ...reportCounts,
        registeredAccounts: store.listAllAccountProfiles().length,
        publicSessions: sessions.length,
        connectedOceanPlayers: socketsByPlayer.size,
        connectedSocialPlayers: socialSocketsByPlayer.size,
      },
      issues: reportStore.listIssuesForAdmin(),
      recentFeedback: reportStore.listFeedbackForAdmin(40).map((f) => ({
        id: f.id,
        receivedAt: f.receivedAt,
        category: f.category,
        rating: f.rating,
        message: f.message,
        version: f.version,
        location: f.location,
      })),
      serverTime: Date.now(),
    });
  });

  app.get('/api/admin/issues', (req, res) => {
    const check = adminAccess.verifyRequest(req);
    if (!check.ok) {
      res.status(check.status).json({ error: check.error });
      return;
    }
    res.json({
      ok: true,
      issues: reportStore.listIssuesForAdmin(),
    });
  });

  app.patch('/api/admin/issues/:issueId', (req, res) => {
    const check = adminAccess.verifyRequest(req);
    if (!check.ok) {
      res.status(check.status).json({ error: check.error });
      return;
    }
    const validation = validateIssueUpdatePayload(req.body);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }
    const issueId = String(req.params.issueId ?? '').trim();
    const updated = reportStore.updateIssueForAdmin(issueId, validation.patch);
    if (!updated) {
      res.status(404).json({ error: 'Issue record not found.' });
      return;
    }
    res.json({ ok: true, issue: updated });
  });

  registerCommunityRoutes(app, community, requireAuth);

  // Clean JSON 404 fallback for unknown API endpoints
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Safe JSON parse / payload-size / unexpected error handler (never expose internal stack traces)
  app.use((err: { status?: number; type?: string }, req: Request, res: Response, next: express.NextFunction) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    if (err && (err.type === 'entity.too.large' || err.status === 413)) {
      res.status(413).json({ error: 'Submitted payload exceeds the maximum allowed size.' });
      return;
    }
    if (err && err.status === 400) {
      res.status(400).json({ error: 'Malformed JSON request body.' });
      return;
    }
    if (req.path.startsWith('/api/')) {
      res.status(500).json({ error: 'Internal server error.' });
      return;
    }
    res.status(500).send('Internal server error.');
  });

  /* ======================== HTTP + WEBSOCKET SERVER ======================== */

  const server = http.createServer(app);
  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 32 * 1024,
  });
  const socialWss = new WebSocketServer({
    noServer: true,
    maxPayload: 16 * 1024,
  });

  server.on('upgrade', (req, socket, head) => {
    try {
      const parsed = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
      if (parsed.pathname === '/ws/ocean') {
        wss.handleUpgrade(req, socket, head, (ws) => {
          wss.emit('connection', ws, req);
        });
        return;
      }
      if (parsed.pathname === '/ws/social') {
        socialWss.handleUpgrade(req, socket, head, (ws) => {
          socialWss.emit('connection', ws, req);
        });
        return;
      }
      return; // Allow Vite or other non-game upgrades untouched
    } catch {
      socket.destroy();
    }
  });

  socialWss.on('connection', (ws: WebSocket) => {
    let authedSocial: AuthedSocialSocketMeta | null = null;
    let socialMsgWindowStart = Date.now();
    let socialMsgCount = 0;
    const authTimeout = setTimeout(() => {
      if (!authedSocial && ws.readyState === WebSocket.OPEN) {
        sendSocialJson(ws, {
          type: 'social:error',
          code: 'AUTH_TIMEOUT',
          reason: 'Social WebSocket authentication timed out.',
        });
        ws.close(4001, 'Auth timeout');
      }
    }, 8000);

    ws.on('pong', () => {
      if (authedSocial) authedSocial.isAlive = true;
    });

    ws.on('message', (raw: RawData) => {
      const now = Date.now();
      if (now - socialMsgWindowStart >= 5000) {
        socialMsgWindowStart = now;
        socialMsgCount = 0;
      }
      socialMsgCount += 1;
      if (socialMsgCount > 40) {
        sendSocialJson(ws, {
          type: 'social:error',
          code: 'RATE_LIMITED',
          reason: 'Too many social messages sent rapidly. Please slow down.',
        });
        if (socialMsgCount > 80) {
          ws.close(4008, 'Rate limit exceeded');
        }
        return;
      }
      let msg: SocialWsClientMessage;
      try {
        const text = typeof raw === 'string' ? raw : raw.toString('utf8');
        msg = JSON.parse(text) as SocialWsClientMessage;
      } catch {
        sendSocialJson(ws, { type: 'social:error', code: 'BAD_JSON', reason: 'Malformed JSON.' });
        return;
      }
      if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') return;

      if (!authedSocial) {
        if (msg.type !== 'social:auth') {
          sendSocialJson(ws, { type: 'social:error', code: 'UNAUTHENTICATED', reason: 'Authenticate first.' });
          ws.close(4002, 'Unauthenticated');
          return;
        }
        clearTimeout(authTimeout);
        const profile = auth.verifyToken(msg.token);
        if (!profile) {
          sendSocialJson(ws, { type: 'social:error', code: 'INVALID_TOKEN', reason: 'Invalid session token.' });
          ws.close(4003, 'Invalid token');
          return;
        }
        const prev = socialSocketsByPlayer.get(profile.playerId);
        if (prev && prev.ws !== ws) {
          prev.ws.close(4009, 'Superseded by newer social connection');
        }
        authedSocial = { ws, playerId: profile.playerId, isAlive: true };
        socialSocketsByPlayer.set(profile.playerId, authedSocial);
        sendSocialJson(ws, {
          type: 'social:ready',
          playerId: profile.playerId,
          onlineCount: socialSocketsByPlayer.size,
        });
        return;
      }

      if (msg.type === 'social:ping') {
        sendSocialJson(ws, { type: 'social:pong', clientTime: msg.clientTime, serverTime: Date.now() });
        return;
      }

      if (msg.type === 'social:chat_send') {
        const liveProfile = auth.getLiveProfileRef(authedSocial.playerId);
        if (!liveProfile) return;
        const result = community.sendSocialChat(liveProfile, msg.channel, msg.text, msg.targetPlayerId);
        if (!result.ok) {
          sendSocialJson(ws, {
            type: 'social:error',
            code: `HTTP_${result.status}`,
            reason: result.error,
          });
        }
      }
    });

    ws.on('close', () => {
      clearTimeout(authTimeout);
      if (!authedSocial) return;
      const cur = socialSocketsByPlayer.get(authedSocial.playerId);
      if (cur && cur.ws === ws) {
        socialSocketsByPlayer.delete(authedSocial.playerId);
      }
    });

    ws.on('error', () => {
      clearTimeout(authTimeout);
    });
  });

  wss.on('connection', (ws: WebSocket) => {
    let authedMeta: AuthedSocketMeta | null = null;
    let intentionalClose = false;
    let oceanMsgWindowStart = Date.now();
    let oceanMsgCount = 0;

    const authTimeout = setTimeout(() => {
      if (!authedMeta && ws.readyState === WebSocket.OPEN) {
        sendJson(ws, {
          type: 'action:rejected',
          code: 'AUTH_TIMEOUT',
          reason: 'WebSocket authentication handshake timed out.',
        });
        ws.close(4001, 'Auth timeout');
      }
    }, 8000);

    ws.on('pong', () => {
      if (authedMeta) authedMeta.isAlive = true;
    });

    ws.on('message', (raw: RawData) => {
      const now = Date.now();
      if (now - oceanMsgWindowStart >= 2000) {
        oceanMsgWindowStart = now;
        oceanMsgCount = 0;
      }
      oceanMsgCount += 1;
      if (oceanMsgCount > 120) {
        sendJson(ws, {
          type: 'action:rejected',
          code: 'RATE_LIMITED',
          reason: 'Message rate limit exceeded.',
        });
        if (oceanMsgCount > 240) {
          ws.close(4008, 'Rate limit exceeded');
        }
        return;
      }
      let msg: ClientMessage;
      try {
        const text = typeof raw === 'string' ? raw : raw.toString('utf8');
        msg = JSON.parse(text) as ClientMessage;
      } catch {
        sendJson(ws, {
          type: 'action:rejected',
          code: 'BAD_JSON',
          reason: 'Malformed JSON payload.',
        });
        return;
      }
      if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') {
        return;
      }

      if (!authedMeta) {
        if (msg.type !== 'auth') {
          sendJson(ws, {
            type: 'action:rejected',
            code: 'UNAUTHENTICATED',
            reason: 'Authenticate before sending gameplay messages.',
          });
          ws.close(4002, 'Unauthenticated');
          return;
        }
        clearTimeout(authTimeout);
        const profile = auth.verifyToken(msg.token);
        if (!profile) {
          sendJson(ws, {
            type: 'action:rejected',
            code: 'INVALID_TOKEN',
            reason: 'Invalid or expired session token.',
          });
          ws.close(4003, 'Invalid token');
          return;
        }

        const joinRes = world.joinSession(profile, msg.sessionId, msg.inviteCode);
        if (!joinRes.ok) {
          sendJson(ws, {
            type: 'action:rejected',
            code: 'JOIN_FAILED',
            reason: joinRes.error,
          });
          ws.close(4004, joinRes.error);
          return;
        }

        // Prevent duplicate live sockets for the same captain
        const prev = socketsByPlayer.get(profile.playerId);
        if (prev && prev.ws !== ws) {
          prev.ws.close(4009, 'Superseded by newer connection');
        }

        authedMeta = {
          ws,
          playerId: profile.playerId,
          sessionId: joinRes.snapshot.session.sessionId,
          isAlive: true,
        };
        socketsByPlayer.set(profile.playerId, authedMeta);
        sendJson(ws, { type: 'session:snapshot', payload: joinRes.snapshot });
        return;
      }

      world.handleClientMessage(authedMeta.playerId, msg);
    });

    ws.on('close', (code) => {
      clearTimeout(authTimeout);
      if (code === 1000) {
        intentionalClose = true;
      }
      if (!authedMeta) return;
      const current = socketsByPlayer.get(authedMeta.playerId);
      if (current && current.ws === ws) {
        socketsByPlayer.delete(authedMeta.playerId);
        if (intentionalClose) {
          world.leaveSession(authedMeta.playerId);
        } else {
          world.handleDisconnect(authedMeta.playerId);
        }
      }
    });

    ws.on('error', () => {
      clearTimeout(authTimeout);
    });
  });

  /* ======================== AUTHORITATIVE TICK + HEARTBEAT ======================== */

  const tickMs = options.tickMs ?? Math.round(1000 / MP_CONSTANTS.SERVER_TICK_HZ);
  let tickTimer: ReturnType<typeof setInterval> | null = null;
  let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  let viteServer: { close: () => Promise<void> } | null = null;

  const start = async (): Promise<number> => {
    const attachFrontend = options.attachFrontend ?? true;
    if (attachFrontend) {
      if (process.env.NODE_ENV === 'production') {
        const distDir = path.resolve(process.cwd(), 'dist');
        app.use(express.static(distDir));
        app.get('*', (req, res, next) => {
          if (req.path.startsWith('/api/') || req.path.startsWith('/ws/')) {
            next();
            return;
          }
          res.sendFile(path.join(distDir, 'index.html'));
        });
      } else {
        const { createServer: createViteServer } = await import('vite');
        const vite = await createViteServer({
          server: { middlewareMode: true },
          appType: 'spa',
        });
        viteServer = vite;
        app.use(vite.middlewares);
      }
    }

    const listenPort = options.port ?? Number(process.env.PORT || 3000);
    const listenHost = options.host ?? '0.0.0.0';

    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(listenPort, listenHost, () => {
        server.off('error', reject);
        resolve();
      });
    });

    tickTimer = setInterval(() => {
      world.step(tickMs / 1000);
    }, tickMs);

    heartbeatTimer = setInterval(() => {
      for (const meta of socketsByPlayer.values()) {
        if (!meta.isAlive) {
          meta.ws.terminate();
          continue;
        }
        meta.isAlive = false;
        if (meta.ws.readyState === WebSocket.OPEN) {
          meta.ws.ping();
        }
      }
      for (const meta of socialSocketsByPlayer.values()) {
        if (!meta.isAlive) {
          meta.ws.terminate();
          continue;
        }
        meta.isAlive = false;
        if (meta.ws.readyState === WebSocket.OPEN) {
          meta.ws.ping();
        }
      }
    }, 15_000);

    const addr = server.address();
    return typeof addr === 'object' && addr ? addr.port : listenPort;
  };

  const stop = async (): Promise<void> => {
    if (tickTimer) {
      clearInterval(tickTimer);
      tickTimer = null;
    }
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
    for (const meta of socketsByPlayer.values()) {
      meta.ws.close(1001, 'Server shutting down');
    }
    socketsByPlayer.clear();
    for (const meta of socialSocketsByPlayer.values()) {
      meta.ws.close(1001, 'Server shutting down');
    }
    socialSocketsByPlayer.clear();
    store.flushSync();
    communityStore.flushSync();
    await new Promise<void>((resolve) => wss.close(() => resolve()));
    await new Promise<void>((resolve) => socialWss.close(() => resolve()));
    await new Promise<void>((resolve) => server.close(() => resolve()));
    if (viteServer) {
      await viteServer.close();
      viteServer = null;
    }
  };

  return {
    app,
    server,
    wss,
    store,
    communityStore,
    community,
    reportStore,
    auth,
    world,
    getPort: () => {
      const addr = server.address();
      return typeof addr === 'object' && addr ? addr.port : 0;
    },
    start,
    stop,
  };
}

// Standalone entry point when executed via `tsx server.ts` or `node server.ts`
const isMain =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  const handle = createOceanServer({
    port: Number(process.env.PORT || 3000),
    host: '0.0.0.0',
    persistToDisk: true,
    attachFrontend: true,
  });

  handle
    .start()
    .then((port) => {
      console.log(`Legends of the Deep authoritative server listening on http://0.0.0.0:${port}`);
    })
    .catch((err) => {
      console.error('Failed to start Legends of the Deep server:', err);
      process.exit(1);
    });

  const gracefulShutdown = () => {
    handle.stop().finally(() => process.exit(0));
  };
  process.on('SIGINT', gracefulShutdown);
  process.on('SIGTERM', gracefulShutdown);
}
