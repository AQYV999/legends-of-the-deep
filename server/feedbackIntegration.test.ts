import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createOceanServer } from '../server';
import { GAME_VERSION_INFO } from '../src/game/version';

const TINY_VALID_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

test('Feedback and Bug Report REST endpoints validate, persist to disk, and enforce payload safety', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lotd-v17-reports-'));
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
    // 1. Health endpoint exposes version and initial zero counts
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = (await healthRes.json()) as {
      ok: boolean;
      version: string;
      feedbackCount: number;
      bugReportCount: number;
    };
    assert.equal(health.ok, true);
    assert.equal(health.version, GAME_VERSION_INFO.version);
    assert.equal(health.feedbackCount, 0);
    assert.equal(health.bugReportCount, 0);

    // 2. Reject invalid feedback category & short message
    const badFb = await fetch(`${baseUrl}/api/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category: 'invalid_cat', message: 'short' }),
    });
    assert.equal(badFb.status, 400);

    // 3. Accept valid feedback
    const goodFb = await fetch(`${baseUrl}/api/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: 'gameplay',
        rating: 5,
        message: 'Onboarding 2.0 felt crisp and easy to follow at Tortuga Harbor!',
        version: GAME_VERSION_INFO.version,
        location: 'Tortuga Harbor',
        graphicsPreset: 'high',
      }),
    });
    assert.equal(goodFb.status, 201);
    const fbJson = (await goodFb.json()) as { ok: boolean; id: string; storedOnServer: boolean };
    assert.equal(fbJson.ok, true);
    assert.equal(fbJson.storedOnServer, true);
    assert.ok(fbJson.id.startsWith('fb_'));

    // 4. Reject bug report with non-image data URL (XSS/scheme injection protection)
    const badShotBug = await fetch(`${baseUrl}/api/bug-reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Invalid screenshot scheme test',
        severity: 'medium',
        description: 'Attempting to send non-image data URL should be rejected cleanly.',
        reproductionSteps: '1. Submit bad screenshot',
        screenshotDataUrl: 'data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==',
      }),
    });
    assert.equal(badShotBug.status, 400);

    // 5. Accept valid bug report with PNG screenshot
    const goodBug = await fetch(`${baseUrl}/api/bug-reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Dock lantern flickers in storm',
        severity: 'low',
        description: 'During heavy storm weather the pier lantern dims slightly near the ramp.',
        reproductionSteps: '1. Set weather to Storm\n2. Walk onto Tortuga pier',
        version: GAME_VERSION_INFO.version,
        location: 'Tortuga Harbor',
        region: 'Core Archipelago',
        controlMode: 'foot',
        viewport: '1280x800',
        graphicsPreset: 'high',
        screenshotDataUrl: TINY_VALID_PNG_DATA_URL,
      }),
    });
    assert.equal(goodBug.status, 201);
    const bugJson = (await goodBug.json()) as {
      ok: boolean;
      id: string;
      storedOnServer: boolean;
      hasScreenshot: boolean;
    };
    assert.equal(bugJson.ok, true);
    assert.equal(bugJson.storedOnServer, true);
    assert.equal(bugJson.hasScreenshot, true);
    assert.ok(bugJson.id.startsWith('bug_'));

    // 6. Verify disk persistence inside tmpDir
    const persistedPath = path.join(tmpDir, 'playtest-reports.json');
    assert.equal(fs.existsSync(persistedPath), true);
    const persisted = JSON.parse(fs.readFileSync(persistedPath, 'utf8'));
    assert.equal(persisted.feedback.length, 1);
    assert.equal(persisted.bugReports.length, 1);
    assert.equal(persisted.bugReports[0].hasScreenshot, true);

    // 7. Verify health counts updated
    const healthAfter = (await (await fetch(`${baseUrl}/api/health`)).json()) as {
      feedbackCount: number;
      bugReportCount: number;
    };
    assert.equal(healthAfter.feedbackCount, 1);
    assert.equal(healthAfter.bugReportCount, 1);
  } finally {
    await handle.stop();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
