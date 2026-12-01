import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createOceanServer } from '../../server';
import { buildReturningCaptainSummary } from '../components/WelcomeModal';
import {
  COMMUNITY_ACTIVITIES,
  COMMUNITY_RULES,
  OFFICIAL_ANNOUNCEMENTS,
  SUPPORT_GUIDE_ITEMS,
} from './communityLaunchData';
import { GameDiagnosticsLogger } from './diagnostics';
import { FEEDBACK_CATEGORIES } from './feedbackClient';
import { GAME_VERSION_INFO, CHANGELOG_ENTRIES } from './version';

test('V21 Community Launch Data, Structured Changelog, 10 Feedback Categories & Diagnostics', () => {
  assert.ok(['V21', 'V22', 'V23', 'V24', 'V25'].includes(GAME_VERSION_INFO.milestone));
  assert.equal(GAME_VERSION_INFO.releaseStage, 'CLOSED PLAYTEST');
  assert.equal(CHANGELOG_ENTRIES[0].version, GAME_VERSION_INFO.version);
  assert.ok(Array.isArray(CHANGELOG_ENTRIES[0].newFeatures) && CHANGELOG_ENTRIES[0].newFeatures.length >= 3);
  assert.ok(Array.isArray(CHANGELOG_ENTRIES[0].improvements) && CHANGELOG_ENTRIES[0].improvements.length >= 3);
  assert.ok(Array.isArray(CHANGELOG_ENTRIES[0].bugFixes) && CHANGELOG_ENTRIES[0].bugFixes.length >= 2);
  assert.ok(CHANGELOG_ENTRIES[0].knownIssues.length >= 3);

  // All 10 requested feedback/bug categories present
  const catIds = FEEDBACK_CATEGORIES.map((c) => c.id);
  for (const required of [
    'gameplay',
    'visuals',
    'performance',
    'controls',
    'quests',
    'ships',
    'combat',
    'saves',
    'audio',
    'suggestion',
  ]) {
    assert.ok(catIds.includes(required as never), `Missing feedback category: ${required}`);
  }

  // Factual community content populated
  assert.ok(OFFICIAL_ANNOUNCEMENTS.length >= 3);
  assert.ok(COMMUNITY_ACTIVITIES.length >= 6);
  assert.ok(COMMUNITY_RULES.length >= 8);
  assert.ok(SUPPORT_GUIDE_ITEMS.length >= 10);

  // Returning Captain summary derives strictly from real save slot data
  assert.equal(buildReturningCaptainSummary(undefined), null);
  const summary = buildReturningCaptainSummary(
    {
      slotId: 1,
      hasData: true,
      recoveredFromBackup: false,
      corrupted: false,
      captainName: 'Capt. Meridian',
      level: 7,
      rankTitle: 'Corsair Captain',
      gold: 2450,
      islandsCharted: 9,
      savedAt: Date.now(),
    },
    {
      activeQuestTitle: 'Chart Starfall Atoll',
      veilDiscoveredCount: 1,
      abyssDiscoveredCount: 2,
      campaignChapter: 3,
    },
  );
  assert.ok(summary);
  assert.equal(summary.captainName, 'Capt. Meridian');
  assert.equal(summary.gold, 2450);
  assert.ok(summary.unfinishedHighlights.some((h) => h.includes('Chart Starfall Atoll')));
  assert.ok(summary.unfinishedHighlights.some((h) => h.includes('1/4 hidden astral islands')));

  // Diagnostics supports auth & asset categories and strips sensitive keys
  const diag = new GameDiagnosticsLogger();
  const evAuth = diag.record('WARNING', 'auth', 'SESSION_EXPIRED', 'Token expired', {
    token: 'secret_tok',
    adminKey: 'secret_admin',
    reason: 'expired',
  });
  const evAsset = diag.record('INFO', 'asset', 'MESH_READY', 'Ship rig ready', { lod: 1 });
  assert.ok(evAuth && evAsset);
  assert.equal(evAuth.context?.token, undefined);
  assert.equal(evAuth.context?.adminKey, undefined);
  assert.equal(evAuth.context?.reason, 'expired');
  const byCat = diag.getSummaryByCategory();
  assert.equal(byCat.auth.warn, 1);
  assert.equal(byCat.asset.info, 1);
});

test('V21 Server-Enforced Phased Release Channel, Playtest Invite Gate, Structured Issue Tracker & Admin Auth', async () => {
  const prevChannel = process.env.RELEASE_CHANNEL;
  const prevInvite = process.env.PLAYTEST_INVITE_CODE;
  const prevAdminKey = process.env.ADMIN_ACCESS_KEY;

  process.env.RELEASE_CHANNEL = 'closed_community_playtest';
  process.env.PLAYTEST_INVITE_CODE = 'TORTUGA-V21-TEST';
  process.env.ADMIN_ACCESS_KEY = 'super-secret-ops-key-v21';

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lotd-v21-ops-'));
  const handle = createOceanServer({
    port: 0,
    host: '127.0.0.1',
    persistToDisk: true,
    dataDir: tmpDir,
    attachFrontend: false,
  });

  const port = await handle.start();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Public /api/release/status reflects server-enforced channel & Launch Gates A-J without leaking secrets
    const statusRes = await fetch(`${baseUrl}/api/release/status`);
    assert.equal(statusRes.status, 200);
    const statusJson = (await statusRes.json()) as {
      ok: boolean;
      channel: { channel: string; inviteGateActive: boolean; enforcedBy: string };
      gates: Array<{ id: string; status: string }>;
      knownIssues: Array<{ id: string; title: string }>;
    };
    assert.equal(statusJson.ok, true);
    assert.equal(statusJson.channel.channel, 'closed_community_playtest');
    assert.equal(statusJson.channel.inviteGateActive, true);
    assert.equal(statusJson.channel.enforcedBy, 'server_env');
    assert.equal(statusJson.gates.length, 10);
    assert.ok(statusJson.knownIssues.length >= 3);
    assert.ok(!JSON.stringify(statusJson).includes('TORTUGA-V21-TEST'));
    assert.ok(!JSON.stringify(statusJson).includes('super-secret-ops-key-v21'));

    // 2. Closed Community Playtest invite gate enforced SERVER-SIDE on register & guest
    const blockedReg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'playtester_one',
        password: 'password123',
        captainName: 'Capt. GateTest',
        playtestInviteCode: 'WRONG-CODE',
      }),
    });
    assert.equal(blockedReg.status, 403);

    const blockedGuest = await fetch(`${baseUrl}/api/auth/guest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ captainName: 'GuestNoCode' }),
    });
    assert.equal(blockedGuest.status, 403);

    const allowedReg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'playtester_one',
        password: 'password123',
        captainName: 'Capt. GateTest',
        playtestInviteCode: 'TORTUGA-V21-TEST',
      }),
    });
    assert.equal(allowedReg.status, 201);

    // 3. Bug submission creates a Structured Issue Record + prevents rapid duplicate submission (409)
    const bugPayload = {
      title: 'Compass dial lags briefly during storm surge',
      category: 'ships',
      severity: 'medium',
      description: 'When sailing through a heavy storm surge near Skull Island, the compass needle hesitates.',
      expectedResult: 'Compass needle should smoothly track heading at all times.',
      actualResult: 'Compass pauses for ~0.4 seconds on surge peaks.',
      reproductionSteps: '1. Sail into storm weather 2. Turn hard starboard',
      version: GAME_VERSION_INFO.version,
      location: 'Skull Island Waters',
      region: 'Core Archipelago',
      controlMode: 'ship',
      viewport: '1440x900',
      graphicsPreset: 'high',
    };
    const bugRes = await fetch(`${baseUrl}/api/bug-reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bugPayload),
    });
    assert.equal(bugRes.status, 201);
    const bugJson = (await bugRes.json()) as {
      ok: boolean;
      id: string;
      issueId: string;
      status: string;
    };
    assert.equal(bugJson.ok, true);
    assert.ok(bugJson.issueId.startsWith('iss_'));
    assert.equal(bugJson.status, 'new');

    const dupBugRes = await fetch(`${baseUrl}/api/bug-reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bugPayload),
    });
    assert.equal(dupBugRes.status, 409);

    // 4. Admin routes strictly reject unauthenticated and wrong-key callers (401/403)
    const unauthIssues = await fetch(`${baseUrl}/api/admin/issues`);
    assert.equal(unauthIssues.status, 401);

    const badClaim = await fetch(`${baseUrl}/api/admin/claim`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adminKey: 'wrong-key-attempt' }),
    });
    assert.equal(badClaim.status, 403);

    // 5. Verified admin claim succeeds, lists issues, updates status + publishes to public Known Issues
    const goodClaim = await fetch(`${baseUrl}/api/admin/claim`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adminKey: 'super-secret-ops-key-v21' }),
    });
    assert.equal(goodClaim.status, 201);
    const claimJson = (await goodClaim.json()) as { ok: boolean; adminToken: string; mode: string };
    assert.equal(claimJson.ok, true);
    assert.equal(claimJson.mode, 'env_key');

    const patchRes = await fetch(`${baseUrl}/api/admin/issues/${bugJson.issueId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Token': claimJson.adminToken,
      },
      body: JSON.stringify({
        status: 'confirmed',
        resolutionNotes: 'Confirmed in storm surge steering; fix scheduled for next patch.',
        publicVisible: true,
      }),
    });
    assert.equal(patchRes.status, 200);
    const patchJson = (await patchRes.json()) as {
      ok: boolean;
      issue: { status: string; publicVisible: boolean; resolutionNotes: string };
    };
    assert.equal(patchJson.issue.status, 'confirmed');
    assert.equal(patchJson.issue.publicVisible, true);

    // 6. Confirmed public issue now appears sanitized in /api/release/status without leaking viewport/private fields
    const statusAfterRes = await fetch(`${baseUrl}/api/release/status`);
    const statusAfter = (await statusAfterRes.json()) as {
      knownIssues: Array<{ id: string; title: string; status: string } & Record<string, unknown>>;
    };
    const published = statusAfter.knownIssues.find((ki) => ki.id === bugJson.issueId);
    assert.ok(published, 'Admin-confirmed public issue should appear in /api/release/status knownIssues');
    assert.equal(published.status, 'confirmed');
    assert.equal(published.viewport, undefined, 'Private viewport diagnostic must not leak to public known issues');
  } finally {
    await handle.stop();
    fs.rmSync(tmpDir, { recursive: true, force: true });
    if (prevChannel !== undefined) process.env.RELEASE_CHANNEL = prevChannel;
    else delete process.env.RELEASE_CHANNEL;
    if (prevInvite !== undefined) process.env.PLAYTEST_INVITE_CODE = prevInvite;
    else delete process.env.PLAYTEST_INVITE_CODE;
    if (prevAdminKey !== undefined) process.env.ADMIN_ACCESS_KEY = prevAdminKey;
    else delete process.env.ADMIN_ACCESS_KEY;
  }
});
