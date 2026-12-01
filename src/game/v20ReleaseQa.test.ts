import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createOceanServer } from '../../server';
import { createInitialProgression, ISLANDS, QUESTS, TREASURE_SPOTS } from './constants';
import { validateContentRegistry } from './contentRegistry';
import {
  computeAbyssDiveStats,
  equipDivingSuit,
  purchaseAbyssEquipment,
  stepAbyssSurvival,
} from './abyss';
import { extinguishShipFire } from './navalCombat';
import {
  clearSaveSlot,
  getActiveSaveSlot,
  getSaveSlotStorageKeys,
  listSaveSlotSummaries,
  readSaveSlot,
  setActiveSaveSlot,
  writeSaveSlot,
  type StorageLike,
} from './saveSlots';
import { GRAPHICS_PRESET_SPECS, parseGameSettings, sanitizeGameSettings } from './settings';
import {
  applyShipDamage,
  collectTreasure,
  createInitialShipState,
  parseSaveData,
  parseSaveDataWithRecovery,
  repairShipLeak,
  sellAllTreasures,
  serializeSaveData,
  stepShipPhysics,
} from './simulation';
import { GAME_VERSION_INFO, CHANGELOG_ENTRIES } from './version';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => (map.has(k) ? map.get(k)! : null),
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

function httpRequest(
  port: number,
  method: string,
  urlPath: string,
  body?: unknown,
  headers: Record<string, string> = {},
): Promise<{ status: number; headers: http.IncomingHttpHeaders; json: Record<string, unknown> }> {
  return new Promise((resolve, reject) => {
    const payload = body !== undefined ? JSON.stringify(body) : undefined;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path: urlPath,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
          ...headers,
        },
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => {
          raw += chunk;
        });
        res.on('end', () => {
          try {
            resolve({
              status: res.statusCode ?? 0,
              headers: res.headers,
              json: raw ? (JSON.parse(raw) as Record<string, unknown>) : {},
            });
          } catch {
            resolve({ status: res.statusCode ?? 0, headers: res.headers, json: { raw } });
          }
        });
      },
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

test('V20 Journey A: First Voyage (sail, discover, collect treasure, sell, save & reload)', () => {
  const storage = createMemoryStorage();
  const prog = createInitialProgression();
  const ship = createInitialShipState(prog.upgrades);

  // Raise anchor, raise sails, and sail forward with wind
  ship.anchorDropped = false;
  const startX = ship.x;
  const startZ = ship.z;
  for (let i = 0; i < 40; i++) {
    stepShipPhysics(ship, {
      dt: 0.05,
      time: 1 + i * 0.05,
      steerInput: 0,
      sailDeltaInput: 1,
      wind: { angle: ship.heading, strength: 1.2 },
      weather: 'clear',
      upgrades: prog.upgrades,
    });
  }
  assert.ok(Math.hypot(ship.x - startX, ship.z - startZ) > 5, 'Ship should sail forward after raising anchor');

  // Collect first buried treasure spot without duplication
  const spot = TREASURE_SPOTS[0];
  const firstCollect = collectTreasure(prog, spot.tier, spot.id);
  assert.equal(firstCollect.added, true);
  assert.ok(prog.treasures.length >= 1);
  const dupCollect = collectTreasure(prog, spot.tier, spot.id);
  assert.equal(dupCollect.added, false, 'Duplicate treasure collection must be rejected');

  // Sell treasure at Tortuga and verify gold increase
  const goldBefore = prog.gold;
  const sale = sellAllTreasures(prog);
  assert.ok(sale.soldCount >= 1);
  assert.ok(sale.goldEarned > 0);
  assert.equal(prog.gold, goldBefore + sale.goldEarned);

  // Persist to Slot 1 and reload cleanly
  const ok = writeSaveSlot(
    1,
    {
      version: 3,
      savedAt: Date.now(),
      progression: prog,
      shipPos: { x: ship.x, z: ship.z, heading: ship.heading, hull: ship.hull },
    },
    storage,
  );
  assert.equal(ok, true);
  const loaded = readSaveSlot(1, storage);
  assert.ok(loaded.data);
  assert.equal(loaded.data!.progression.gold, prog.gold);
  assert.equal(loaded.data!.progression.stats.treasuresFound, 1);
});

test('V20 Journey B: Naval Warfare (broadside damage, leaks/fire repair, hull safety)', () => {
  const prog = createInitialProgression();
  const ship = createInitialShipState(prog.upgrades);
  const initialHull = ship.hull;

  // Apply naval damage to hull & verify leak creation
  const hit = applyShipDamage(ship, 42);
  assert.ok(ship.hull < initialHull, 'Ship hull should decrease after naval hit');
  assert.equal(hit.newLeakOpened, true, 'Heavy hull hit should open a repairable leak');

  // Repair active leak with plank & extinguish deck fire
  const repaired = repairShipLeak(ship, prog);
  assert.equal(repaired.repaired, true);
  assert.equal(ship.leaks.filter((l) => l.active).length, 0);

  ship.fireLevel = 0.8;
  const doused = extinguishShipFire(ship);
  assert.equal(doused.extinguished, true);
  assert.ok(ship.fireLevel < 0.8);
});

test('V20 Journey C: Underwater Expedition (suit upgrade, depth oxygen/pressure survival, save)', () => {
  const prog = createInitialProgression();
  prog.gold = 3000;
  prog.level = 10;

  const buyRes = purchaseAbyssEquipment(prog, 'suit_advanced');
  assert.equal(buyRes.ok, true);
  const equipRes = equipDivingSuit(prog, 'advanced');
  assert.equal(equipRes.ok, true);

  const stats = computeAbyssDiveStats(prog);
  const tick = stepAbyssSurvival({
    oxygen: stats.maxOxygen,
    depthBelowSurface: 22,
    inWater: true,
    inAirPocket: false,
    nearDivingBell: false,
    dt: 5,
    stats,
  });
  assert.ok(tick.oxygen < stats.maxOxygen && tick.oxygen > 0, 'Oxygen should drain smoothly at depth');
  assert.equal(tick.pressureStatus, 'Safe', 'Advanced Diving Suit should tolerate 22m depth safely');
  assert.equal(tick.pressureDamage, 0);
});

test('V20 Journey D: Long-Term Progression (V1 legacy migration, corrupt backup recovery, multi-slot isolation)', () => {
  const storage = createMemoryStorage();

  // Legacy V1 save with minimal fields
  const legacyV1Raw = JSON.stringify({
    version: 1,
    savedAt: 1700000000000,
    progression: {
      gold: 880,
      xp: 350,
      level: 3,
      rankTitle: 'Corsair',
      discoveredIslands: ['tortuga', 'skull_island'],
      activeQuestId: QUESTS[0].id,
      quests: {},
      upgrades: {
        sails: 'sails_cream',
        hull: 'hull_oak',
        cannons: 'cannons_iron',
        flag: 'flag_classic',
        storage: 'storage_basic',
        ownedIds: ['sails_cream', 'hull_oak', 'cannons_iron', 'flag_classic', 'storage_basic'],
      },
    },
    shipPos: { x: 10, z: -20, heading: 0.5, hull: 120 },
  });

  const migrated = parseSaveData(legacyV1Raw);
  assert.ok(migrated, 'Legacy V1 save must migrate cleanly');
  assert.equal(migrated!.progression.gold, 880);
  assert.ok(migrated!.progression.veilOfStars, 'V19 Veil of Stars state must auto-initialize');
  assert.ok(migrated!.progression.abyss, 'V14 Abyss state must auto-initialize');
  assert.ok(migrated!.progression.sevenSeas, 'V15 Seven Seas state must auto-initialize');

  // Corrupt primary with valid backup recovers cleanly
  const recovery = parseSaveDataWithRecovery('{"version":3,"broken', legacyV1Raw);
  assert.equal(recovery.recoveredFromBackup, true);
  assert.equal(recovery.corruptedPrimary, true);
  assert.equal(recovery.save?.progression.gold, 880);

  // Multi-slot isolation (Slot 2 vs Slot 3)
  setActiveSaveSlot(2, storage);
  assert.equal(getActiveSaveSlot(storage), 2);
  const p2 = createInitialProgression();
  p2.gold = 1234;
  p2.society.profile.captainName = 'Capt. Horizon';
  storage.setItem(
    getSaveSlotStorageKeys(2).primaryKey,
    serializeSaveData(p2, createInitialShipState(p2.upgrades)),
  );
  const summaries = listSaveSlotSummaries(storage);
  assert.equal(summaries[1].hasData, true);
  assert.equal(summaries[1].gold, 1234);
  assert.equal(summaries[2].hasData, false);
  clearSaveSlot(2, storage);
  assert.equal(readSaveSlot(2, storage).data, null);
});

test('V20 Release Metadata, Graphics Presets & Content Registry Validation', () => {
  assert.ok(['V20', 'V21', 'V22', 'V23', 'V24', 'V25'].includes(GAME_VERSION_INFO.milestone));
  assert.ok(['CLOSED PLAYTEST', 'PUBLIC BETA', 'PRODUCTION'].includes(GAME_VERSION_INFO.releaseStage));
  assert.equal(CHANGELOG_ENTRIES[0].version, GAME_VERSION_INFO.version);

  // Graphics presets produce distinct performance profiles
  assert.equal(GRAPHICS_PRESET_SPECS.low.shadowMapEnabled, false);
  assert.equal(GRAPHICS_PRESET_SPECS.high.shadowMapEnabled, true);
  assert.ok(GRAPHICS_PRESET_SPECS.low.cameraFar < GRAPHICS_PRESET_SPECS.ultra.cameraFar);
  const sanitized = sanitizeGameSettings({ graphicsPreset: 'invalid' as never, mouseSensitivity: 999 });
  assert.equal(sanitized.graphicsPreset, 'high');
  assert.ok(sanitized.mouseSensitivity <= 2.5);
  assert.equal(parseGameSettings('{not json').graphicsPreset, 'high');

  // Global content registry validation across V1–V19 packs
  const registryReport = validateContentRegistry();
  assert.equal(registryReport.valid, true, `Registry issues: ${JSON.stringify(registryReport.issues)}`);
  assert.ok(ISLANDS.length >= 16);
});

test('V20 Security Hardening: X-Forwarded-For spoof resistance, invite-code throttling, headers & JSON 404', async () => {
  const prevTrustProxy = process.env.TRUST_PROXY;
  delete process.env.TRUST_PROXY;

  const handle = createOceanServer({
    port: 0,
    host: '127.0.0.1',
    persistToDisk: false,
    attachFrontend: false,
  });
  const port = await handle.start();

  try {
    // 1. Health endpoint exposes V20 releaseStage & security headers
    const health = await httpRequest(port, 'GET', '/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.json.ok, true);
    assert.equal(health.json.version, GAME_VERSION_INFO.version);
    assert.equal(health.json.releaseStage, GAME_VERSION_INFO.releaseStage);
    assert.equal(health.headers['x-content-type-options'], 'nosniff');
    assert.equal(health.headers['referrer-policy'], 'same-origin');
    assert.equal(health.headers['permissions-policy'], 'camera=(), microphone=(), geolocation=()');
    assert.equal(health.headers['x-powered-by'], undefined);

    // 2. Unknown /api route returns safe JSON 404 (no HTML stack/error leakage)
    const missing = await httpRequest(port, 'GET', '/api/does-not-exist-v20');
    assert.equal(missing.status, 404);
    assert.equal(missing.json.error, 'API endpoint not found.');

    // 3. Spoofing X-Forwarded-For CANNOT bypass rate limiting when TRUST_PROXY is unset
    let hit429 = false;
    for (let i = 0; i < 12; i++) {
      const res = await httpRequest(
        port,
        'POST',
        '/api/feedback',
        { category: 'gameplay', message: 'Testing rate limit spoof protection v20', rating: 5 },
        { 'X-Forwarded-For': `203.0.113.${i + 1}` },
      );
      if (res.status === 429) {
        hit429 = true;
        break;
      }
    }
    assert.equal(hit429, true, 'Rotating X-Forwarded-For headers must not bypass /api/feedback rate limit');

    // 4. Invite-code lookup endpoint is rate-limited per authenticated captain
    const guest = await httpRequest(port, 'POST', '/api/auth/guest', { captainName: 'RateTest' });
    assert.equal(guest.status, 201);
    const token = String(guest.json.token);
    let joinHit429 = false;
    for (let i = 0; i < 15; i++) {
      const res = await httpRequest(
        port,
        'POST',
        '/api/sessions/join-code',
        { inviteCode: `FAKE${i}` },
        { Authorization: `Bearer ${token}` },
      );
      if (res.status === 429) {
        joinHit429 = true;
        break;
      }
    }
    assert.equal(joinHit429, true, '/api/sessions/join-code must enforce brute-force rate limit');
  } finally {
    await handle.stop();
    if (prevTrustProxy !== undefined) {
      process.env.TRUST_PROXY = prevTrustProxy;
    } else {
      delete process.env.TRUST_PROXY;
    }
  }
});
