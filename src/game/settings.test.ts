import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeSafeThirdPersonCameraPosition,
  DEFAULT_GAME_SETTINGS,
  GRAPHICS_PRESET_ORDER,
  GRAPHICS_PRESET_SPECS,
  parseGameSettings,
  sanitizeGameSettings,
  scaleParticleBurstCount,
} from './settings';
import { createInitialProgression } from './constants';
import { parseSaveData, serializeSaveData, createInitialShipState } from './simulation';

test('V8 graphics presets scale monotonically from low to ultra', () => {
  assert.deepEqual(GRAPHICS_PRESET_ORDER, ['low', 'medium', 'high', 'ultra']);
  assert.equal(GRAPHICS_PRESET_SPECS.low.shadowMapEnabled, false);
  assert.equal(GRAPHICS_PRESET_SPECS.medium.shadowMapEnabled, true);
  assert.ok(GRAPHICS_PRESET_SPECS.low.pixelRatioCap < GRAPHICS_PRESET_SPECS.medium.pixelRatioCap);
  assert.ok(GRAPHICS_PRESET_SPECS.medium.pixelRatioCap < GRAPHICS_PRESET_SPECS.high.pixelRatioCap);
  assert.ok(GRAPHICS_PRESET_SPECS.high.pixelRatioCap < GRAPHICS_PRESET_SPECS.ultra.pixelRatioCap);
  assert.ok(GRAPHICS_PRESET_SPECS.medium.shadowMapSize < GRAPHICS_PRESET_SPECS.high.shadowMapSize);
  assert.ok(GRAPHICS_PRESET_SPECS.high.shadowMapSize < GRAPHICS_PRESET_SPECS.ultra.shadowMapSize);
  assert.ok(GRAPHICS_PRESET_SPECS.low.particleDensityScale < GRAPHICS_PRESET_SPECS.ultra.particleDensityScale);
});

test('V8 settings sanitizer clamps invalid and out-of-range inputs safely', () => {
  const corrupted = parseGameSettings('{bad json');
  assert.deepEqual(corrupted, DEFAULT_GAME_SETTINGS);

  const clamped = sanitizeGameSettings({
    graphicsPreset: 'invalid_tier',
    mouseSensitivity: 99,
    invertY: true,
    showTutorialHints: false,
    reducedCameraMotion: true,
    hudScale: 'compact',
    highContrastHud: true,
    audio: {
      masterMuted: true,
      sfxVolume: -5,
      ambienceVolume: 4.5,
      musicVolume: Number.NaN,
    },
  });

  assert.equal(clamped.graphicsPreset, 'high');
  assert.equal(clamped.mouseSensitivity, 2.2);
  assert.equal(clamped.invertY, true);
  assert.equal(clamped.showTutorialHints, false);
  assert.equal(clamped.reducedCameraMotion, true);
  assert.equal(clamped.hudScale, 'compact');
  assert.equal(clamped.highContrastHud, true);
  assert.equal(clamped.audio.masterMuted, true);
  assert.equal(clamped.audio.sfxVolume, 0);
  assert.equal(clamped.audio.ambienceVolume, 1);
  assert.equal(clamped.audio.musicVolume, DEFAULT_GAME_SETTINGS.audio.musicVolume);
});

test('V8 particle burst count scales cleanly by graphics preset without dropping to zero', () => {
  assert.equal(scaleParticleBurstCount(0, 'low'), 0);
  assert.ok(scaleParticleBurstCount(1, 'low') >= 1);
  assert.ok(scaleParticleBurstCount(20, 'low') < scaleParticleBurstCount(20, 'high'));
  assert.ok(scaleParticleBurstCount(20, 'high') < scaleParticleBurstCount(20, 'ultra'));
});

test('V8 third-person camera collision pulls forward around steep cliffs and stays above water', () => {
  // Steep cliff wall midway between anchor (0, 2, 0) and desired camera (0, 4, -8)
  const cliffRes = computeSafeThirdPersonCameraPosition({
    anchorX: 0,
    anchorY: 2,
    anchorZ: 0,
    desiredX: 0,
    desiredY: 4,
    desiredZ: -8,
    isDiving: false,
    sampleGroundY: (_x, z) => (z < -3.5 ? 12 : 1.5),
    sampleWaterY: () => 0,
    sampleSeabedY: () => -10,
  });
  assert.equal(cliffRes.pulledIn, true);
  assert.ok(cliffRes.z > -8, 'Camera should pull forward in front of steep cliff');

  // Underwater dive respects seabed floor instead of forcing camera above ocean surface
  const diveRes = computeSafeThirdPersonCameraPosition({
    anchorX: 10,
    anchorY: -12,
    anchorZ: 10,
    desiredX: 10,
    desiredY: -18,
    desiredZ: 2,
    isDiving: true,
    sampleGroundY: () => -20,
    sampleWaterY: () => 0,
    sampleSeabedY: () => -15,
  });
  assert.ok(diveRes.y >= -14.15 && diveRes.y < 0, 'Underwater camera stays above seabed and below surface');
});

test('V8 save parser sanitizes NaN or out-of-bounds ship coordinates while preserving valid progress', () => {
  const prog = createInitialProgression();
  prog.gold = 1450;
  prog.frontier.fishCaughtCount = 4;
  const ship = createInitialShipState(prog.upgrades);
  const serialized = JSON.parse(serializeSaveData(prog, ship));
  serialized.shipPos = { x: Number.NaN, z: 99999, heading: null, hull: -50 };

  const recovered = parseSaveData(JSON.stringify(serialized));
  assert.ok(recovered !== null);
  assert.equal(recovered.progression.gold, 1450);
  assert.equal(recovered.progression.frontier.fishCaughtCount, 4);
  assert.ok(Number.isFinite(recovered.shipPos.x));
  assert.ok(Number.isFinite(recovered.shipPos.z));
  assert.ok(Math.abs(recovered.shipPos.z) <= 2200);
  assert.ok(recovered.shipPos.hull >= 10);
});
