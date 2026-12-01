import type { GameSettings, GraphicsQualityPreset } from './types';

export const SETTINGS_STORAGE_KEY = 'legends_of_the_deep_settings_v1';

export interface GraphicsPresetSpec {
  id: GraphicsQualityPreset;
  label: string;
  summary: string;
  pixelRatioCap: number;
  shadowMapEnabled: boolean;
  shadowMapSize: number;
  particleDensityScale: number;
  fogDensityScale: number;
  cameraFar: number;
  waterRippleDetail: number;
}

export const GRAPHICS_PRESET_ORDER: GraphicsQualityPreset[] = ['low', 'medium', 'high', 'ultra'];

export const GRAPHICS_PRESET_SPECS: Record<GraphicsQualityPreset, GraphicsPresetSpec> = {
  low: {
    id: 'low',
    label: 'Low',
    summary: 'Max FPS · 1.0x render scale · Shadows off · Lean particles',
    pixelRatioCap: 1.0,
    shadowMapEnabled: false,
    shadowMapSize: 512,
    particleDensityScale: 0.45,
    fogDensityScale: 1.25,
    cameraFar: 1750,
    waterRippleDetail: 0.65,
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    summary: 'Balanced · 1.25x render scale · 512px shadows · Standard effects',
    pixelRatioCap: 1.25,
    shadowMapEnabled: true,
    shadowMapSize: 512,
    particleDensityScale: 0.75,
    fogDensityScale: 1.08,
    cameraFar: 2100,
    waterRippleDetail: 0.85,
  },
  high: {
    id: 'high',
    label: 'High',
    summary: 'Crisp · 1.75x render scale · 1024px soft shadows · Full effects',
    pixelRatioCap: 1.75,
    shadowMapEnabled: true,
    shadowMapSize: 1024,
    particleDensityScale: 1.0,
    fogDensityScale: 1.0,
    cameraFar: 2400,
    waterRippleDetail: 1.0,
  },
  ultra: {
    id: 'ultra',
    label: 'Ultra',
    summary: 'Captain’s Cut · 2.0x Retina scale · 2048px soft shadows · Rich spray & horizon',
    pixelRatioCap: 2.0,
    shadowMapEnabled: true,
    shadowMapSize: 2048,
    particleDensityScale: 1.35,
    fogDensityScale: 0.9,
    cameraFar: 2800,
    waterRippleDetail: 1.2,
  },
};

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  graphicsPreset: 'high',
  mouseSensitivity: 1.0,
  invertY: false,
  showTutorialHints: true,
  reducedCameraMotion: false,
  hudScale: 'standard',
  highContrastHud: false,
  playtestMetricsEnabled: true,
  lastSeenChangelogVersion: '',
  welcomeDismissedVersion: '',
  audio: {
    masterMuted: false,
    sfxVolume: 0.72,
    ambienceVolume: 0.44,
    musicVolume: 0.34,
  },
};

function clampFinite(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

export function sanitizeGameSettings(raw: unknown): GameSettings {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_GAME_SETTINGS,
      audio: { ...DEFAULT_GAME_SETTINGS.audio },
    };
  }
  const obj = raw as Record<string, unknown>;
  const rawPreset = obj.graphicsPreset;
  const graphicsPreset: GraphicsQualityPreset =
    rawPreset === 'low' || rawPreset === 'medium' || rawPreset === 'high' || rawPreset === 'ultra'
      ? rawPreset
      : DEFAULT_GAME_SETTINGS.graphicsPreset;

  const rawHudScale = obj.hudScale;
  const hudScale =
    rawHudScale === 'compact' || rawHudScale === 'standard' || rawHudScale === 'large'
      ? rawHudScale
      : DEFAULT_GAME_SETTINGS.hudScale;

  const rawAudio = (obj.audio && typeof obj.audio === 'object' ? obj.audio : {}) as Record<string, unknown>;

  return {
    graphicsPreset,
    mouseSensitivity: clampFinite(obj.mouseSensitivity, 0.4, 2.2, DEFAULT_GAME_SETTINGS.mouseSensitivity),
    invertY: typeof obj.invertY === 'boolean' ? obj.invertY : DEFAULT_GAME_SETTINGS.invertY,
    showTutorialHints:
      typeof obj.showTutorialHints === 'boolean'
        ? obj.showTutorialHints
        : DEFAULT_GAME_SETTINGS.showTutorialHints,
    reducedCameraMotion:
      typeof obj.reducedCameraMotion === 'boolean'
        ? obj.reducedCameraMotion
        : DEFAULT_GAME_SETTINGS.reducedCameraMotion,
    hudScale,
    highContrastHud:
      typeof obj.highContrastHud === 'boolean'
        ? obj.highContrastHud
        : DEFAULT_GAME_SETTINGS.highContrastHud,
    playtestMetricsEnabled:
      typeof obj.playtestMetricsEnabled === 'boolean'
        ? obj.playtestMetricsEnabled
        : DEFAULT_GAME_SETTINGS.playtestMetricsEnabled,
    lastSeenChangelogVersion:
      typeof obj.lastSeenChangelogVersion === 'string'
        ? obj.lastSeenChangelogVersion.slice(0, 40)
        : DEFAULT_GAME_SETTINGS.lastSeenChangelogVersion,
    welcomeDismissedVersion:
      typeof obj.welcomeDismissedVersion === 'string'
        ? obj.welcomeDismissedVersion.slice(0, 40)
        : DEFAULT_GAME_SETTINGS.welcomeDismissedVersion,
    audio: {
      masterMuted:
        typeof rawAudio.masterMuted === 'boolean'
          ? rawAudio.masterMuted
          : DEFAULT_GAME_SETTINGS.audio.masterMuted,
      sfxVolume: clampFinite(rawAudio.sfxVolume, 0, 1, DEFAULT_GAME_SETTINGS.audio.sfxVolume),
      ambienceVolume: clampFinite(rawAudio.ambienceVolume, 0, 1, DEFAULT_GAME_SETTINGS.audio.ambienceVolume),
      musicVolume: clampFinite(rawAudio.musicVolume, 0, 1, DEFAULT_GAME_SETTINGS.audio.musicVolume),
    },
  };
}

export function parseGameSettings(rawJson: string | null): GameSettings {
  if (!rawJson) return sanitizeGameSettings(null);
  try {
    return sanitizeGameSettings(JSON.parse(rawJson));
  } catch {
    return sanitizeGameSettings(null);
  }
}

export function loadGameSettings(): GameSettings {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return sanitizeGameSettings(null);
    }
    return parseGameSettings(window.localStorage.getItem(SETTINGS_STORAGE_KEY));
  } catch {
    return sanitizeGameSettings(null);
  }
}

export function saveGameSettings(settings: GameSettings): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(sanitizeGameSettings(settings)));
  } catch {
    // Ignore storage quota or private browsing errors cleanly
  }
}

export function scaleParticleBurstCount(baseCount: number, preset: GraphicsQualityPreset): number {
  const scale = GRAPHICS_PRESET_SPECS[preset]?.particleDensityScale ?? 1;
  if (baseCount <= 0) return 0;
  return Math.max(1, Math.round(baseCount * scale));
}

export interface CameraObstacleParams {
  anchorX: number;
  anchorY: number;
  anchorZ: number;
  desiredX: number;
  desiredY: number;
  desiredZ: number;
  isDiving: boolean;
  sampleGroundY: (x: number, z: number) => number;
  sampleWaterY: (x: number, z: number) => number;
  sampleSeabedY: (x: number, z: number) => number;
}

/**
 * Pure multi-sample third-person camera collision avoidance:
 * Marches from player anchor toward desired camera position so steep hillsides
 * or island cliffs smoothly pull/lift the camera instead of clipping terrain.
 */
export function computeSafeThirdPersonCameraPosition(params: CameraObstacleParams): {
  x: number;
  y: number;
  z: number;
  pulledIn: boolean;
} {
  const {
    anchorX,
    anchorY,
    anchorZ,
    desiredX,
    desiredY,
    desiredZ,
    isDiving,
    sampleGroundY,
    sampleWaterY,
    sampleSeabedY,
  } = params;

  let safeT = 1.0;
  const steps = 6;
  const clearance = isDiving ? 0.85 : 1.15;

  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const sx = anchorX + (desiredX - anchorX) * t;
    const sy = anchorY + (desiredY - anchorY) * t;
    const sz = anchorZ + (desiredZ - anchorZ) * t;
    const floorY = isDiving
      ? sampleSeabedY(sx, sz) + clearance
      : Math.max(sampleGroundY(sx, sz) + clearance, sampleWaterY(sx, sz) + 1.05);

    // If intermediate terrain blocks sightline steeply, pull camera forward along ray
    if (i < steps && floorY > sy + 1.35) {
      safeT = Math.min(safeT, Math.max(0.32, (i - 0.5) / steps));
      break;
    }
  }

  const outX = anchorX + (desiredX - anchorX) * safeT;
  let outY = anchorY + (desiredY - anchorY) * safeT;
  const outZ = anchorZ + (desiredZ - anchorZ) * safeT;

  const endFloor = isDiving
    ? sampleSeabedY(outX, outZ) + clearance
    : Math.max(sampleGroundY(outX, outZ) + clearance, sampleWaterY(outX, outZ) + 1.05);

  if (outY < endFloor) {
    outY = endFloor;
  }

  return {
    x: outX,
    y: outY,
    z: outZ,
    pulledIn: safeT < 0.99,
  };
}
