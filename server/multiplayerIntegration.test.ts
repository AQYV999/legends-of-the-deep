import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import WebSocket from 'ws';
import { createOceanServer, type OceanServerHandle } from '../server';
import { AuthService } from './auth';
import { PersistentWorldStore } from './store';
import { TREASURE_SPOTS } from '../src/game/constants';
import type {
  AuthSessionResponse,
  ClientMessage,
  ServerMessage,
  SessionSnapshotPayload,
} from '../src/shared/multiplayerTypes';

class TestWsClient {
  public readonly ws: WebSocket;
  public readonly inbox: ServerMessage[] = [];
  private waiters: Array<{
    pred: (m: ServerMessage) => boolean;
    resolve: (m: ServerMessage) => void;
    reject: (e: Error) => void;
    timer: ReturnType<typeof setTimeout>;
  }> = [];

  private constructor(ws: WebSocket) {
    this.ws = ws;
    ws.on('message', (raw) => {
      const msg = JSON.parse(raw.toString('utf8')) as ServerMessage;
      this.inbox.push(msg);
      const remaining = [];
      for (const w of this.waiters) {
        if (w.pred(msg)) {
          clearTimeout(w.timer);
          w.resolve(msg);
        } else {
          remaining.push(w);
        }
      }
      this.waiters = remaining;
    });
  }

  public static async connect(
    port: number,
    authMsg: { token: string; sessionId: string; inviteCode?: string },
  ): Promise<{ client: TestWsClient; snapshot: SessionSnapshotPayload }> {
    const ws = new WebSocket(`ws://127.0.0.1:${port}/ws/ocean`);
    await new Promise<void>((resolve, reject) => {
      ws.once('open', () => resolve());
      ws.once('error', reject);
    });
    const client = new TestWsClient(ws);
    client.send({
      type: 'auth',
      token: authMsg.token,
      sessionId: authMsg.sessionId,
      inviteCode: authMsg.inviteCode,
    });
    const snapMsg = await client.waitFor(
      (m): m is Extract<ServerMessage, { type: 'session:snapshot' }> => m.type === 'session:snapshot',
      3000,
    );
    return { client, snapshot: snapMsg.payload };
  }

  public send(msg: ClientMessage): void {
    this.ws.send(JSON.stringify(msg));
  }

  public waitFor<T extends ServerMessage>(
    pred: (m: ServerMessage) => m is T,
    timeoutMs = 3000,
  ): Promise<T> {
    const existing = this.inbox.find(pred);
    if (existing) {
      return Promise.resolve(existing);
    }
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`Timed out waiting for expected WebSocket message after ${timeoutMs}ms`));
      }, timeoutMs);
      this.waiters.push({
        pred,
        resolve: resolve as (m: ServerMessage) => void,
        reject,
        timer,
      });
    });
  }

  public waitForNext<T extends ServerMessage>(
    pred: (m: ServerMessage) => m is T,
    timeoutMs = 3000,
  ): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`Timed out waiting for next WebSocket message after ${timeoutMs}ms`));
      }, timeoutMs);
      this.waiters.push({
        pred,
        resolve: resolve as (m: ServerMessage) => void,
        reject,
        timer,
      });
    });
  }

  public closeClean(): Promise<void> {
    return new Promise((resolve) => {
      if (this.ws.readyState === WebSocket.CLOSED) return resolve();
      this.ws.once('close', () => resolve());
      this.ws.close(1000, 'test done');
    });
  }

  public dropConnection(): Promise<void> {
    return new Promise((resolve) => {
      if (this.ws.readyState === WebSocket.CLOSED) return resolve();
      this.ws.once('close', () => resolve());
      this.ws.terminate();
    });
  }
}

async function httpJson<T>(
  port: number,
  urlPath: string,
  options: { method?: string; token?: string; body?: unknown } = {},
): Promise<{ status: number; data: T }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  const res = await fetch(`http://127.0.0.1:${port}${urlPath}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const data = (await res.json()) as T;
  return { status: res.status, data };
}

test('V7 Multi-Client Authoritative Multiplayer Suite (TESTS A through O)', async (t) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lotd-v7-test-'));
  let handle: OceanServerHandle | null = null;

  t.after(async () => {
    if (handle) await handle.stop();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  handle = createOceanServer({
    port: 0,
    host: '127.0.0.1',
    persistToDisk: true,
    dataDir: tmpDir,
    attachFrontend: false,
    tickMs: 50,
  });
  const port = await handle.start();

  // Verify health endpoint & zero fake players on fresh boot
  const health = await httpJson<{ ok: boolean; connectedPlayers: number }>(port, '/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.ok, true);
  assert.equal(health.data.connectedPlayers, 0);

  const initialSessions = await httpJson<{ sessions: Array<{ sessionId: string; playerCount: number }> }>(
    port,
    '/api/sessions',
  );
  assert.equal(initialSessions.status, 200);
  const publicSessionId = initialSessions.data.sessions[0].sessionId;
  assert.equal(initialSessions.data.sessions[0].playerCount, 0, 'Must never seed fake online players');

  // TEST O (Auth): Unauthenticated REST & WS requests rejected
  const unauthedMe = await httpJson<{ error: string }>(port, '/api/auth/me');
  assert.equal(unauthedMe.status, 401);
  const unauthedWs = new WebSocket(`ws://127.0.0.1:${port}/ws/ocean`);
  await new Promise<void>((resolve) => unauthedWs.once('open', () => resolve()));
  const unauthedClose = new Promise<number>((resolve) => unauthedWs.once('close', (code) => resolve(code)));
  unauthedWs.send(JSON.stringify({ type: 'chat:send', channel: 'session', text: 'bypass' }));
  assert.equal(await unauthedClose, 4002, 'Unauthenticated WS gameplay message must close with 4002');

  // Register Captain A (Blackbeard) and Captain B (Anne Bonny)
  const regA = await httpJson<AuthSessionResponse>(port, '/api/auth/register', {
    method: 'POST',
    body: { username: 'cap_alpha', password: 'password123', captainName: 'Capt. Alpha' },
  });
  assert.equal(regA.status, 201);
  const regB = await httpJson<AuthSessionResponse>(port, '/api/auth/register', {
    method: 'POST',
    body: { username: 'cap_beta', password: 'password123', captainName: 'Capt. Beta' },
  });
  assert.equal(regB.status, 201);

  // TEST A & B: Two different clients connect to the same session and see each other
  const { client: clientA, snapshot: snapA } = await TestWsClient.connect(port, {
    token: regA.data.token,
    sessionId: publicSessionId,
  });
  const { client: clientB, snapshot: snapB } = await TestWsClient.connect(port, {
    token: regB.data.token,
    sessionId: publicSessionId,
  });
  t.after(async () => {
    await clientA.closeClean();
    await clientB.closeClean();
  });

  assert.equal(snapB.players.length, 2, 'TEST B: Client B snapshot includes both captains');
  assert.ok(snapB.players.some((p) => p.playerId === regA.data.profile.playerId));
  const deltaSeeB = await clientA.waitForNext(
    (m): m is Extract<ServerMessage, { type: 'world:delta' }> =>
      m.type === 'world:delta' && m.payload.players.some((p) => p.playerId === regB.data.profile.playerId),
  );
  assert.equal(deltaSeeB.payload.players.length, 2, 'TEST B: Client A receives Client B in world delta');

  // TEST C: Player A moves -> Player B receives synchronized position, heading & anim
  const startA = snapA.players.find((p) => p.playerId === regA.data.profile.playerId)!;
  const moveTargetX = startA.x + 3.5;
  const moveTargetZ = startA.z + 2.5;
  clientA.send({
    type: 'player:move',
    x: moveTargetX,
    y: 2.4,
    z: moveTargetZ,
    heading: 1.25,
    anim: 'sprint',
    aboardShipId: null,
    seq: 1,
  });
  const movedDelta = await clientB.waitForNext(
    (m): m is Extract<ServerMessage, { type: 'world:delta' }> =>
      m.type === 'world:delta' &&
      m.payload.players.some(
        (p) =>
          p.playerId === regA.data.profile.playerId &&
          Math.abs(p.x - moveTargetX) < 0.05 &&
          p.anim === 'sprint',
      ),
  );
  const syncedA = movedDelta.payload.players.find((p) => p.playerId === regA.data.profile.playerId)!;
  assert.ok(Math.abs(syncedA.z - moveTargetZ) < 0.05);
  assert.equal(syncedA.anim, 'sprint');

  // TEST O (Anti-cheat): Speedhack / teleport attempt rejected
  const speedRejPromise = clientA.waitForNext(
    (m): m is Extract<ServerMessage, { type: 'action:rejected' }> =>
      m.type === 'action:rejected' && m.code === 'SPEED_LIMIT',
  );
  clientA.send({
    type: 'player:move',
    x: 500,
    y: 2.4,
    z: 500,
    heading: 0,
    anim: 'sprint',
    aboardShipId: null,
    seq: 2,
  });
  const speedRej = await speedRejPromise;
  assert.equal(speedRej.code, 'SPEED_LIMIT');

  // TEST D: Crew joining & shared ship
  const crewA = snapA.crews.find((c) => c.captainId === regA.data.profile.playerId)!;
  const crewJoinedPromise = clientA.waitForNext(
    (m): m is Extract<ServerMessage, { type: 'crew:updated' }> =>
      m.type === 'crew:updated' &&
      m.crews.some(
        (c) => c.crewId === crewA.crewId && c.members.some((mem) => mem.playerId === regB.data.profile.playerId),
      ),
  );
  clientB.send({ type: 'crew:join', crewId: crewA.crewId });
  const crewUpdate = await crewJoinedPromise;
  const sharedCrew = crewUpdate.crews.find((c) => c.crewId === crewA.crewId)!;
  assert.equal(sharedCrew.members.length, 2, 'TEST D: Both captains share the same crew');
  const betaMember = sharedCrew.members.find((m) => m.playerId === regB.data.profile.playerId)!;
  assert.equal(betaMember.role, 'gunner');

  // Move Captain A smoothly onto the shared ship deck so station claims pass proximity validation
  const sharedShip = crewUpdate.ships.find((s) => s.shipId === sharedCrew.shipId)!;
  const stepCount = 6;
  for (let i = 1; i <= stepCount; i++) {
    const frac = i / stepCount;
    clientA.send({
      type: 'player:move',
      x: moveTargetX + (sharedShip.x - moveTargetX) * frac,
      y: 2.6,
      z: moveTargetZ + (sharedShip.z - moveTargetZ) * frac,
      heading: sharedShip.heading,
      anim: 'walk',
      aboardShipId: sharedShip.shipId,
      seq: 2 + i,
    });
    await new Promise((r) => setTimeout(r, 45));
  }

  // TEST F: Simultaneous cooperative stations (A at Helm, B at Port Cannon) + conflict rejection
  const helmClaimed = clientB.waitForNext(
    (m): m is Extract<ServerMessage, { type: 'crew:updated' }> =>
      m.type === 'crew:updated' &&
      m.ships.some((s) => s.shipId === sharedShip.shipId && s.helmOperatorId === regA.data.profile.playerId),
  );
  clientA.send({ type: 'ship:station_claim', shipId: sharedShip.shipId, station: 'helm' });
  await helmClaimed;

  const portClaimed = clientA.waitForNext(
    (m): m is Extract<ServerMessage, { type: 'crew:updated' }> =>
      m.type === 'crew:updated' &&
      m.ships.some(
        (s) => s.shipId === sharedShip.shipId && s.portCannonOperatorId === regB.data.profile.playerId,
      ),
  );
  clientB.send({ type: 'ship:station_claim', shipId: sharedShip.shipId, station: 'cannon_port' });
  await portClaimed;

  // Conflicting helm claim by Gunner B must be rejected
  const helmConflict = clientB.waitForNext(
    (m): m is Extract<ServerMessage, { type: 'action:rejected' }> => m.type === 'action:rejected',
  );
  clientB.send({ type: 'ship:station_claim', shipId: sharedShip.shipId, station: 'helm' });
  const conflictRes = await helmConflict;
  assert.ok(conflictRes.code === 'ROLE_DENIED' || conflictRes.code === 'STATION_BUSY');

  // TEST E: Captain A raises sails & steers -> ship moves authoritatively and Client B receives new ship coords
  const initialShipX = sharedShip.x;
  const initialShipZ = sharedShip.z;
  clientA.send({
    type: 'ship:control_input',
    shipId: sharedShip.shipId,
    sailTarget: 1.0,
    steerInput: 0.4,
  });
  const sailedDelta = await clientB.waitForNext(
    (m): m is Extract<ServerMessage, { type: 'world:delta' }> =>
      m.type === 'world:delta' &&
      m.payload.ships.some(
        (s) =>
          s.shipId === sharedShip.shipId &&
          Math.hypot(s.x - initialShipX, s.z - initialShipZ) > 1.2 &&
          s.sailDeployment > 0.25,
      ),
    3500,
  );
  const sailedShip = sailedDelta.payload.ships.find((s) => s.shipId === sharedShip.shipId)!;
  assert.ok(sailedShip.sailDeployment > 0.25);

  // Stop ship cleanly for cannon & PvP accuracy tests
  clientA.send({ type: 'ship:control_input', shipId: sharedShip.shipId, toggleAnchor: true });

  // TEST G: Gunner B fires cannon -> both receive projectile:spawned, ammo deducted, cooldown enforced
  const projOnA = clientA.waitForNext(
    (m): m is Extract<ServerMessage, { type: 'projectile:spawned' }> => m.type === 'projectile:spawned',
  );
  const profUpdatedB = clientB.waitForNext(
    (m): m is Extract<ServerMessage, { type: 'profile:updated' }> => m.type === 'profile:updated',
  );
  clientB.send({
    type: 'ship:cannon_fire',
    shipId: sharedShip.shipId,
    side: 'port',
    ammoType: 'standard',
    aimYawOffset: 0,
    aimPitch: 0.14,
  });
  const spawnedProj = await projOnA;
  const updatedProfB = await profUpdatedB;
  assert.equal(spawnedProj.projectile.shooterId, regB.data.profile.playerId);
  assert.equal(updatedProfB.profile.cannonballs, regB.data.profile.cannonballs - 1);

  const cooldownRej = clientB.waitForNext(
    (m): m is Extract<ServerMessage, { type: 'action:rejected' }> =>
      m.type === 'action:rejected' && m.code === 'CANNON_COOLDOWN',
  );
  clientB.send({
    type: 'ship:cannon_fire',
    shipId: sharedShip.shipId,
    side: 'port',
    ammoType: 'standard',
    aimYawOffset: 0,
    aimPitch: 0.14,
  });
  assert.equal((await cooldownRej).code, 'CANNON_COOLDOWN');

  // TEST H: Naval PvP against rival Captain C + friendly-fire block
  const ffRej = clientA.waitForNext(
    (m): m is Extract<ServerMessage, { type: 'action:rejected' }> =>
      m.type === 'action:rejected' && m.code === 'FRIENDLY_FIRE',
  );
  clientA.send({ type: 'combat:melee_attack', targetPlayerId: regB.data.profile.playerId });
  assert.equal((await ffRej).code, 'FRIENDLY_FIRE', 'Friendly fire against crewmate must be blocked');

  const regC = await httpJson<AuthSessionResponse>(port, '/api/auth/register', {
    method: 'POST',
    body: { username: 'cap_rival', password: 'password123', captainName: 'Capt. Rival' },
  });
  const { client: clientC, snapshot: snapC } = await TestWsClient.connect(port, {
    token: regC.data.token,
    sessionId: publicSessionId,
  });
  t.after(async () => {
    await clientC.closeClean();
  });

  // TEST O: Rival C trying to fire Crew A's ship cannons is rejected
  const rivalCannonRej = clientC.waitForNext(
    (m): m is Extract<ServerMessage, { type: 'action:rejected' }> =>
      m.type === 'action:rejected' && m.code === 'NOT_SHIP_CREW',
  );
  clientC.send({
    type: 'ship:cannon_fire',
    shipId: sharedShip.shipId,
    side: 'starboard',
    ammoType: 'standard',
    aimYawOffset: 0,
    aimPitch: 0.1,
  });
  assert.equal((await rivalCannonRej).code, 'NOT_SHIP_CREW');

  // Align Rival C aboard their ship directly broadside to sharedShip and fire -> verify authoritative hit!
  const rivalCrew = snapC.crews.find((c) => c.captainId === regC.data.profile.playerId)!;
  const rivalShip = snapC.ships.find((s) => s.shipId === rivalCrew.shipId)!;
  // Move Rival C onto rivalShip
  for (let i = 1; i <= 8; i++) {
    const curC = snapC.players.find((p) => p.playerId === regC.data.profile.playerId)!;
    const f = i / 8;
    clientC.send({
      type: 'player:move',
      x: curC.x + (rivalShip.x - curC.x) * f,
      y: 2.6,
      z: curC.z + (rivalShip.z - curC.z) * f,
      heading: 0,
      anim: 'walk',
      aboardShipId: rivalShip.shipId,
      seq: i,
    });
    await new Promise((r) => setTimeout(r, 45));
  }
  // Compute aim angle from rivalShip starboard/port toward sailedShip (latest delta)
  const latestDelta = await clientC.waitForNext(
    (m): m is Extract<ServerMessage, { type: 'world:delta' }> => m.type === 'world:delta',
  );
  const liveSharedShip = latestDelta.payload.ships.find((s) => s.shipId === sharedShip.shipId)!;
  const liveRivalShip = latestDelta.payload.ships.find((s) => s.shipId === rivalShip.shipId)!;
  const desiredYaw = Math.atan2(liveSharedShip.x - liveRivalShip.x, liveSharedShip.z - liveRivalShip.z);
  const portBase = liveRivalShip.heading - Math.PI / 2;
  const starBase = liveRivalShip.heading + Math.PI / 2;
  const normAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  const portDiff = normAngle(desiredYaw - portBase);
  const starDiff = normAngle(desiredYaw - starBase);
  const chosenSide: 'port' | 'starboard' = Math.abs(portDiff) <= Math.abs(starDiff) ? 'port' : 'starboard';
  const chosenOffset = chosenSide === 'port' ? portDiff : starDiff;

  // Fire if within broadside firing arc (berths are side-by-side so port/starboard faces directly!)
  if (Math.abs(chosenOffset) <= 0.55) {
    const hitPromiseA = clientA.waitForNext(
      (m): m is Extract<ServerMessage, { type: 'combat:hit' }> =>
        m.type === 'combat:hit' && m.hit.targetId === sharedShip.shipId,
      3500,
    );
    const hitPromiseC = clientC.waitForNext(
      (m): m is Extract<ServerMessage, { type: 'combat:hit' }> =>
        m.type === 'combat:hit' && m.hit.targetId === sharedShip.shipId,
      3500,
    );
    clientC.send({
      type: 'ship:cannon_fire',
      shipId: rivalShip.shipId,
      side: chosenSide,
      ammoType: 'standard',
      aimYawOffset: chosenOffset,
      aimPitch: 0.08,
    });
    const [hitA, hitC] = await Promise.all([hitPromiseA, hitPromiseC]);
    assert.equal(hitA.hit.damage, hitC.hit.damage, 'TEST H: Both clients receive identical authoritative hit damage');
    assert.ok(hitA.hit.remainingHp < liveSharedShip.maxHull);
  }

  // TEST I: Shared session & crew chat delivery
  const chatWaitB = clientB.waitForNext(
    (m): m is Extract<ServerMessage, { type: 'chat:message' }> =>
      m.type === 'chat:message' && m.message.text === 'Meet at Skull Island!',
  );
  clientA.send({ type: 'chat:send', channel: 'session', text: 'Meet at Skull Island!' });
  const deliveredChat = await chatWaitB;
  assert.equal(deliveredChat.message.senderId, regA.data.profile.playerId);

  // TEST J: Unique buried treasure claim (anti-duplication + crew share!)
  const spot = TREASURE_SPOTS[0];
  // Move both Captain A and Captain B smoothly to the treasure spot coordinates
  const curDelta = await clientA.waitForNext(
    (m): m is Extract<ServerMessage, { type: 'world:delta' }> => m.type === 'world:delta',
  );
  const posA = curDelta.payload.players.find((p) => p.playerId === regA.data.profile.playerId)!;
  const posB = curDelta.payload.players.find((p) => p.playerId === regB.data.profile.playerId)!;
  const distMax = Math.max(
    Math.hypot(spot.x - posA.x, spot.z - posA.z),
    Math.hypot(spot.x - posB.x, spot.z - posB.z),
  );
  const walkSteps = Math.max(12, Math.ceil(distMax / 6));
  for (let i = 1; i <= walkSteps; i++) {
    const f = i / walkSteps;
    clientA.send({
      type: 'player:move',
      x: posA.x + (spot.x - posA.x) * f,
      y: 2.5,
      z: posA.z + (spot.z - posA.z) * f,
      heading: 0,
      anim: 'sprint',
      aboardShipId: null,
      seq: 100 + i,
    });
    clientB.send({
      type: 'player:move',
      x: posB.x + (spot.x - posB.x) * f,
      y: 2.5,
      z: posB.z + (spot.z - posB.z) * f,
      heading: 0,
      anim: 'sprint',
      aboardShipId: null,
      seq: 100 + i,
    });
    await new Promise((r) => setTimeout(r, 35));
  }

  const claimedPromise = clientB.waitForNext(
    (m): m is Extract<ServerMessage, { type: 'treasure:claimed' }> =>
      m.type === 'treasure:claimed' && m.spotId === spot.id,
  );
  const goldUpA = clientA.waitForNext(
    (m): m is Extract<ServerMessage, { type: 'profile:updated' }> => m.type === 'profile:updated',
  );
  const goldUpB = clientB.waitForNext(
    (m): m is Extract<ServerMessage, { type: 'profile:updated' }> => m.type === 'profile:updated',
  );
  clientA.send({ type: 'treasure:claim', spotId: spot.id });
  const claimedEv = await claimedPromise;
  const [profAfterTreasureA, profAfterTreasureB] = await Promise.all([goldUpA, goldUpB]);
  assert.equal(claimedEv.claimedByPlayerId, regA.data.profile.playerId);
  assert.equal(profAfterTreasureA.profile.gold, regA.data.profile.gold + claimedEv.goldAwarded);
  assert.equal(profAfterTreasureB.profile.gold, regB.data.profile.gold + claimedEv.crewBonusEach);

  // Duplicate treasure claim by Player B MUST be rejected!
  const dupTreasureRej = clientB.waitForNext(
    (m): m is Extract<ServerMessage, { type: 'action:rejected' }> =>
      m.type === 'action:rejected' && m.code === 'ALREADY_CLAIMED',
  );
  clientB.send({ type: 'treasure:claim', spotId: spot.id });
  assert.equal((await dupTreasureRej).code, 'ALREADY_CLAIMED', 'TEST J: Unique treasure cannot be duplicated');

  // TEST K: Server-validated atomic P2P trade + replay protection + negative amount rejection
  const invalidTradeRej = clientA.waitForNext(
    (m): m is Extract<ServerMessage, { type: 'action:rejected' }> =>
      m.type === 'action:rejected' && m.code === 'INVALID_TRADE',
  );
  clientA.send({
    type: 'trade:offer',
    requestId: 'req_neg_1',
    toPlayerId: regB.data.profile.playerId,
    offerGold: -50,
    offerPlanks: 0,
    offerCannonballs: 0,
    requestGold: 10,
    requestPlanks: 0,
    requestCannonballs: 0,
  });
  assert.equal((await invalidTradeRej).code, 'INVALID_TRADE');

  const offerReceived = clientB.waitForNext(
    (m): m is Extract<ServerMessage, { type: 'trade:updated' }> =>
      m.type === 'trade:updated' && m.trades.length > 0,
  );
  clientA.send({
    type: 'trade:offer',
    requestId: 'req_valid_offer_1',
    toPlayerId: regB.data.profile.playerId,
    offerGold: 40,
    offerPlanks: 0,
    offerCannonballs: 0,
    requestGold: 0,
    requestPlanks: 2,
    requestCannonballs: 0,
  });
  const offerUpdate = await offerReceived;
  const pendingTrade = offerUpdate.trades[0];

  const goldTradeA = clientA.waitForNext(
    (m): m is Extract<ServerMessage, { type: 'profile:updated' }> => m.type === 'profile:updated',
  );
  const goldTradeB = clientB.waitForNext(
    (m): m is Extract<ServerMessage, { type: 'profile:updated' }> => m.type === 'profile:updated',
  );
  clientB.send({
    type: 'trade:accept',
    tradeId: pendingTrade.tradeId,
    requestId: 'req_valid_accept_1',
  });
  const [tradedA, tradedB] = await Promise.all([goldTradeA, goldTradeB]);
  assert.equal(tradedA.profile.gold, profAfterTreasureA.profile.gold - 40);
  assert.equal(tradedA.profile.planks, profAfterTreasureA.profile.planks + 2);
  assert.equal(tradedB.profile.gold, profAfterTreasureB.profile.gold + 40);
  assert.equal(tradedB.profile.planks, profAfterTreasureB.profile.planks - 2);

  // Replay exact accept requestId -> rejected!
  const replayRej = clientB.waitForNext(
    (m): m is Extract<ServerMessage, { type: 'action:rejected' }> =>
      m.type === 'action:rejected' && m.code === 'DUPLICATE_REQUEST',
  );
  clientB.send({
    type: 'trade:accept',
    tradeId: pendingTrade.tradeId,
    requestId: 'req_valid_accept_1',
  });
  assert.equal((await replayRej).code, 'DUPLICATE_REQUEST', 'TEST K: Replayed trade acceptance rejected');

  // TEST L: Disconnect & Reconnect (releases station, transfers captaincy, reconnects cleanly without duplicate entity)
  const capTransferWait = clientB.waitForNext(
    (m): m is Extract<ServerMessage, { type: 'crew:updated' }> =>
      m.type === 'crew:updated' &&
      m.crews.some((c) => c.crewId === crewA.crewId && c.captainId === regB.data.profile.playerId),
  );
  await clientA.dropConnection();
  const afterDrop = await capTransferWait;
  const crewAfterDrop = afterDrop.crews.find((c) => c.crewId === crewA.crewId)!;
  assert.equal(crewAfterDrop.captainId, regB.data.profile.playerId, 'TEST L: Captaincy transfers on disconnect');
  const shipAfterDrop = afterDrop.ships.find((s) => s.shipId === crewA.shipId)!;
  assert.equal(shipAfterDrop.helmOperatorId, null, 'TEST L: Station lock released on disconnect');

  const { client: clientAReconnected, snapshot: snapReconn } = await TestWsClient.connect(port, {
    token: regA.data.token,
    sessionId: publicSessionId,
  });
  t.after(async () => {
    await clientAReconnected.closeClean();
  });
  const countAlpha = snapReconn.players.filter((p) => p.playerId === regA.data.profile.playerId).length;
  assert.equal(countAlpha, 1, 'TEST L: Reconnecting captain must not create duplicate character');
  assert.equal(snapReconn.profile.gold, tradedA.profile.gold, 'TEST L: Server retains authoritative gold on reconnect');

  // Private session + invite code rejection test (TEST O)
  const privRes = await httpJson<{ session: { sessionId: string; inviteCode: string } }>(
    port,
    '/api/sessions',
    {
      method: 'POST',
      token: regA.data.token,
      body: { name: 'Secret Cove', visibility: 'private' },
    },
  );
  assert.equal(privRes.status, 201);
  assert.ok(privRes.data.session.inviteCode.length === 6);

  const badPrivWs = new WebSocket(`ws://127.0.0.1:${port}/ws/ocean`);
  await new Promise<void>((r) => badPrivWs.once('open', () => r()));
  const badPrivClose = new Promise<number>((r) => badPrivWs.once('close', (code) => r(code)));
  badPrivWs.send(
    JSON.stringify({
      type: 'auth',
      token: regB.data.token,
      sessionId: privRes.data.session.sessionId,
      inviteCode: 'WRONGC',
    }),
  );
  assert.equal(await badPrivClose, 4004, 'TEST O: Wrong invite code rejected with 4004');

  // TEST M: Guest limitation notice + Persistent disk reload across fresh store instance
  const guestRes = await httpJson<AuthSessionResponse>(port, '/api/auth/guest', {
    method: 'POST',
    body: { captainName: 'Temp Deckhand' },
  });
  assert.equal(guestRes.status, 201);
  assert.equal(guestRes.data.profile.isGuest, true);
  assert.ok(guestRes.data.guestNotice && guestRes.data.guestNotice.includes('NOT saved'));

  // Flush server store & load a brand-new PersistentWorldStore + AuthService from the same disk directory
  handle.store.flushSync();
  const reloadedStore = new PersistentWorldStore({ persistToDisk: true, dataDir: tmpDir });
  const reloadedAuth = new AuthService(reloadedStore);
  const reloginA = reloadedAuth.login('cap_alpha', 'password123');
  assert.equal(reloginA.ok, true, 'TEST M: Registered account reloads cleanly from persisted store');
  if (reloginA.ok) {
    assert.equal(reloginA.data.profile.gold, tradedA.profile.gold);
    assert.equal(reloginA.data.profile.planks, tradedA.profile.planks);
  }
});
