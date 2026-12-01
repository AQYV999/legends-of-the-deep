import test from 'node:test';
import assert from 'node:assert/strict';
import { validateContentRegistry, CONTENT_REGISTRY } from './contentRegistry';
import { GameDiagnosticsLogger } from './diagnostics';
import {
  FEATURE_FLAGS,
  isFeatureEnabled,
  sanitizeFeatureFlagOverrides,
} from './featureFlags';
import { HANDBOOK_CATEGORIES, HANDBOOK_TOPICS, searchHandbookTopics } from './handbookData';
import {
  ONBOARDING_COMPLETED_STEP,
  ONBOARDING_STEPS,
  evaluateOnboardingStep,
  normalizeLegacyTutorialStep,
} from './onboarding';
import { PlaytestMetricsRecorder } from './playtestMetrics';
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
import { SAVE_STORAGE_KEY, createInitialShipState, serializeSaveData } from './simulation';
import { createInitialProgression } from './constants';
import {
  CHANGELOG_ENTRIES,
  GAME_VERSION_INFO,
  PLAYTEST_CHECKLIST,
  formatVersionBadge,
} from './version';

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

test('Onboarding 2.0 advances sequentially across all 8 real gameplay steps', () => {
  assert.equal(ONBOARDING_STEPS.length, 8);
  let step = 0;
  const base = {
    currentStep: step,
    captainRenamed: false,
    harborDistanceWalked: 0,
    talkedToHarborNpc: false,
    aboardShip: false,
    atHelm: false,
    anchorRaisedAndMoving: false,
    distanceFromTortuga: 0,
    treasuresFound: 0,
    soldOrUpgraded: false,
  };

  step = evaluateOnboardingStep({ ...base, currentStep: step, captainRenamed: true });
  assert.equal(step, 1);

  step = evaluateOnboardingStep({ ...base, currentStep: step, harborDistanceWalked: 15 });
  assert.equal(step, 2);

  step = evaluateOnboardingStep({ ...base, currentStep: step, talkedToHarborNpc: true });
  assert.equal(step, 3);

  step = evaluateOnboardingStep({ ...base, currentStep: step, aboardShip: true, atHelm: true });
  assert.equal(step, 4);

  step = evaluateOnboardingStep({ ...base, currentStep: step, anchorRaisedAndMoving: true });
  assert.equal(step, 5);

  step = evaluateOnboardingStep({ ...base, currentStep: step, distanceFromTortuga: 120 });
  assert.equal(step, 6);

  step = evaluateOnboardingStep({ ...base, currentStep: step, treasuresFound: 1 });
  assert.equal(step, 7);

  step = evaluateOnboardingStep({ ...base, currentStep: step, soldOrUpgraded: true });
  assert.equal(step, ONBOARDING_COMPLETED_STEP);
});

test('Legacy V1–V16 completed tutorialStep=5 migrates cleanly for veteran saves', () => {
  assert.equal(normalizeLegacyTutorialStep(5, { treasuresFound: 2 }), ONBOARDING_COMPLETED_STEP);
  assert.equal(normalizeLegacyTutorialStep(2, { treasuresFound: 0 }), 2);
  assert.equal(normalizeLegacyTutorialStep(undefined), 0);
});

test('Captain Handbook covers all 9 categories and supports keyword search', () => {
  assert.equal(HANDBOOK_CATEGORIES.length, 9);
  const covered = new Set(HANDBOOK_TOPICS.map((t) => t.category));
  for (const cat of HANDBOOK_CATEGORIES) {
    assert.ok(covered.has(cat.id), `Expected at least one topic in category ${cat.id}`);
  }
  const cannonResults = searchHandbookTopics('chain shot');
  assert.ok(cannonResults.some((t) => t.id === 'combat_naval'));
  const diveResults = searchHandbookTopics('oxygen', 'diving');
  assert.ok(diveResults.some((t) => t.id === 'diving_basics'));
  const emptyResults = searchHandbookTopics('nonexistent_xyz_term');
  assert.equal(emptyResults.length, 0);
});

test('Content Registry passes schema & duplicate-ID validation across all 7 tables', () => {
  const report = validateContentRegistry();
  assert.equal(report.valid, true, `Unexpected validation errors: ${JSON.stringify(report.issues)}`);
  assert.ok(report.checkedCounts.quests >= 15);
  assert.ok(report.checkedCounts.items >= 20);
  assert.ok(report.checkedCounts.ships >= 6);
  assert.ok(report.checkedCounts.events >= 8);
  assert.ok(report.checkedCounts.enemies >= 8);
  assert.ok(report.checkedCounts.dialogues >= 20);
  assert.ok(report.checkedCounts.achievements >= 8);
  assert.ok(Object.isFrozen(CONTENT_REGISTRY));
});

test('Feature Flags enforce defaults and block public activation of developer-only flags', () => {
  assert.equal(isFeatureEnabled('onboarding_v2'), true);
  assert.equal(isFeatureEnabled('dev_perf_monitor'), false);
  // Public user attempting to override developerOnly flag must be blocked
  assert.equal(
    isFeatureEnabled('dev_perf_monitor', {
      overrides: { dev_perf_monitor: true },
      isDeveloperMode: false,
    }),
    false,
  );
  // Developer mode may enable developerOnly flag explicitly
  assert.equal(
    isFeatureEnabled('dev_perf_monitor', {
      overrides: { dev_perf_monitor: true },
      isDeveloperMode: true,
    }),
    true,
  );
  const sanitizedPublic = sanitizeFeatureFlagOverrides(
    { dev_perf_monitor: true, captains_handbook: false },
    false,
  );
  assert.equal(sanitizedPublic.dev_perf_monitor, undefined);
  assert.equal(sanitizedPublic.captains_handbook, false);
  assert.ok(Object.keys(FEATURE_FLAGS).length >= 10);
});

test('Diagnostics logger strips sensitive keys, deduplicates rapid warnings, and exports safe JSON', () => {
  const diag = new GameDiagnosticsLogger();
  const ev = diag.record('WARNING', 'save', 'QUOTA_WARN', 'Storage almost full', {
    slot: 1,
    token: 'secret_should_be_stripped',
    password: 'hidden',
    preset: 'high',
  });
  assert.ok(ev);
  assert.equal(ev!.context?.token, undefined);
  assert.equal(ev!.context?.password, undefined);
  assert.equal(ev!.context?.slot, 1);

  // Duplicate warning within cooldown is suppressed
  const dup = diag.record('WARNING', 'save', 'QUOTA_WARN', 'Storage almost full');
  assert.equal(dup, null);

  // CRITICAL events are never suppressed
  const crit1 = diag.record('CRITICAL', 'webgl', 'CTX_LOST', 'WebGL context lost');
  const crit2 = diag.record('CRITICAL', 'webgl', 'CTX_LOST', 'WebGL context lost');
  assert.ok(crit1 && crit2);

  const exported = JSON.parse(diag.exportSafeJson());
  assert.equal(exported.version, GAME_VERSION_INFO.version);
  assert.equal(exported.counts.CRITICAL, 2);
});

test('Multi-Slot Save System preserves Slot 1 legacy key, isolates slots, and recovers from rolling backup', () => {
  const storage = createMemoryStorage();
  assert.equal(getSaveSlotStorageKeys(1).primaryKey, SAVE_STORAGE_KEY);
  assert.equal(getActiveSaveSlot(storage), 1);

  const prog1 = createInitialProgression();
  prog1.gold = 450;
  prog1.society.profile.captainName = 'Captain Morgan';
  const ship1 = createInitialShipState(prog1.upgrades);

  // Write Slot 1 twice so rolling backup is populated
  assert.equal(
    writeSaveSlot(
      1,
      {
        version: 3,
        savedAt: 1000,
        progression: prog1,
        shipPos: { x: 0, z: 0, heading: 0, hull: ship1.hull },
      },
      storage,
    ),
    true,
  );
  prog1.gold = 777;
  assert.equal(
    writeSaveSlot(
      1,
      {
        version: 3,
        savedAt: 2000,
        progression: prog1,
        shipPos: { x: 0, z: 0, heading: 0, hull: ship1.hull },
      },
      storage,
    ),
    true,
  );

  // Corrupt Slot 1 primary and verify rolling backup recovers 450g save
  storage.setItem(SAVE_STORAGE_KEY, '{corrupt json');
  const recovered = readSaveSlot(1, storage);
  assert.equal(recovered.recoveredFromBackup, true);
  assert.equal(recovered.data?.progression.gold, 450);

  // Slot 2 stores a completely independent captain
  setActiveSaveSlot(2, storage);
  assert.equal(getActiveSaveSlot(storage), 2);
  const prog2 = createInitialProgression();
  prog2.gold = 999;
  prog2.society.profile.captainName = 'Captain Vane';
  const rawV2 = serializeSaveData(prog2, createInitialShipState(prog2.upgrades));
  storage.setItem(getSaveSlotStorageKeys(2).primaryKey, rawV2);

  const summaries = listSaveSlotSummaries(storage);
  assert.equal(summaries.length, 3);
  assert.equal(summaries[0].hasData, true);
  assert.equal(summaries[0].captainName, 'Captain Morgan');
  assert.equal(summaries[1].hasData, true);
  assert.equal(summaries[1].captainName, 'Captain Vane');
  assert.equal(summaries[2].hasData, false);

  clearSaveSlot(2, storage);
  assert.equal(readSaveSlot(2, storage).data, null);
});

test('Playtest metrics respects opt-out and onceKey deduplication', () => {
  const recorder = new PlaytestMetricsRecorder(false);
  assert.equal(recorder.record('new_game_started', 'slot_1', 'once_ng'), true);
  assert.equal(recorder.record('new_game_started', 'slot_1', 'once_ng'), false);
  recorder.setEnabled(false);
  assert.equal(recorder.record('first_treasure_found', 'chest'), false);
  assert.equal(recorder.getEvents().length, 1);

  const parsed = JSON.parse(recorder.exportJson());
  assert.equal(parsed.storageScope, 'local_only');
  assert.equal(parsed.summary.new_game_started, 1);
});

test('Version, changelog, and playtest checklist metadata are well-formed', () => {
  assert.equal(formatVersionBadge(), `v${GAME_VERSION_INFO.version}`);
  assert.ok(CHANGELOG_ENTRIES.length >= 2);
  assert.equal(CHANGELOG_ENTRIES[0].version, GAME_VERSION_INFO.version);
  assert.ok(PLAYTEST_CHECKLIST.length >= 2);
});
