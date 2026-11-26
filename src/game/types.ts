export type GameMode = 'title' | 'playing' | 'paused' | 'gameover';

export type ControlMode = 'foot' | 'helm' | 'cannon';

export type WeatherKind = 'clear' | 'cloudy' | 'rain' | 'storm';

export type WeaponKind = 'cutlass' | 'pistol';

export type TreasureTier =
  | 'common_chest'
  | 'silver_chest'
  | 'gold_chest'
  | 'ancient_relic'
  | 'legendary_artifact';

export type IslandId = 'tortuga' | 'skull_island' | 'forgotten_fortress' | 'misty_island';

export type NpcId =
  | 'harbor_master'
  | 'gold_merchant'
  | 'shipwright'
  | 'map_trader'
  | 'mysterious_stranger';

export type UpgradeCategory = 'sails' | 'hull' | 'cannons' | 'flag' | 'storage';

export interface Vec2 {
  x: number;
  z: number;
}

export interface IslandConfig {
  id: IslandId;
  name: string;
  subtitle: string;
  x: number;
  z: number;
  radius: number;
  peakHeight: number;
  biome: 'harbor' | 'tropical' | 'fortress' | 'misty';
  dangerLevel: string;
  landmark: string;
}

export interface NpcConfig {
  id: NpcId;
  name: string;
  role: string;
  islandId: IslandId;
  x: number;
  z: number;
  facing: number;
  coatColor: number;
  hatColor: number;
  greeting: string;
}

export interface TreasureItem {
  uid: string;
  tier: TreasureTier;
  name: string;
  value: number;
  xpValue: number;
  description: string;
}

export interface TreasureMapItem {
  id: string;
  title: string;
  islandId: IslandId;
  spotId: string;
  clue: string;
  landmarkHint: string;
  rewardTier: TreasureTier;
  cost: number;
  completed: boolean;
}

export interface TreasureSpotConfig {
  id: string;
  islandId: IslandId;
  x: number;
  z: number;
  tier: TreasureTier;
  landmarkHint: string;
  clue: string;
  requiresMapId?: string;
}

export interface ShipUpgradeConfig {
  id: string;
  category: UpgradeCategory;
  name: string;
  description: string;
  cost: number;
  minLevel: number;
  tier: number;
  colorHex: string;
  sailBonus?: number;
  hullBonus?: number;
  cannonBonus?: number;
  storageBonus?: number;
}

export interface QuestConfig {
  id: string;
  title: string;
  giver: NpcId;
  description: string;
  objectiveText: string;
  targetCount: number;
  rewardGold: number;
  rewardXp: number;
  rewardCosmetic?: string;
}

export interface QuestProgress {
  id: string;
  accepted: boolean;
  progress: number;
  completed: boolean;
  claimed: boolean;
}

export interface ShipLeak {
  id: number;
  localX: number;
  localY: number;
  localZ: number;
  active: boolean;
}

export interface ShipPhysicsState {
  x: number;
  y: number;
  z: number;
  heading: number; // radians, 0 = +Z, PI/2 = +X
  speed: number;
  angularVelocity: number;
  sailDeployment: number; // 0..1
  anchorDropped: boolean;
  hull: number;
  maxHull: number;
  waterLevel: number; // 0..100
  leaks: ShipLeak[];
  pitch: number;
  roll: number;
}

export interface WindState {
  angle: number; // radians direction wind blows toward
  strength: number; // 0.6..1.8
}

export interface ShipUpgradesState {
  sails: string;
  hull: string;
  cannons: string;
  flag: string;
  storage: string;
  ownedIds: string[];
}

export interface ProgressionState {
  gold: number;
  xp: number;
  level: number;
  rankTitle: string;
  planks: number;
  cannonballs: number;
  pistolAmmo: number;
  pistolLoaded: number;
  treasures: TreasureItem[];
  maps: TreasureMapItem[];
  discoveredIslands: IslandId[];
  dugSpotIds: string[];
  quests: Record<string, QuestProgress>;
  activeQuestId: string;
  upgrades: ShipUpgradesState;
  stats: {
    skeletonsDefeated: number;
    shipsSunk: number;
    treasuresFound: number;
    serpentDefeated: boolean;
  };
  tutorialStep: number;
}

export interface AudioSettings {
  masterMuted: boolean;
  sfxVolume: number;
  ambienceVolume: number;
}

export interface SaveDataV1 {
  version: 1;
  savedAt: number;
  progression: ProgressionState;
  shipPos: { x: number; z: number; heading: number; hull: number };
}

export interface ToastNotification {
  id: number;
  title: string;
  subtitle?: string;
  tone: 'gold' | 'quest' | 'danger' | 'discovery' | 'info';
}

export interface HudSnapshot {
  mode: GameMode;
  controlMode: ControlMode;
  playerHp: number;
  playerMaxHp: number;
  playerStamina: number;
  playerX: number;
  playerZ: number;
  playerHeading: number;
  inWater: boolean;
  isBlocking: boolean;
  lanternOn: boolean;
  equippedWeapon: WeaponKind;
  pistolLoaded: number;
  pistolAmmo: number;
  pistolReloading: boolean;
  shipX: number;
  shipZ: number;
  shipHeading: number;
  shipSpeedKnots: number;
  sailDeployment: number;
  anchorDropped: boolean;
  shipHull: number;
  shipMaxHull: number;
  shipWaterLevel: number;
  activeLeakCount: number;
  cannonLoaded: boolean;
  cannonReloading: boolean;
  cannonSide: 'port' | 'starboard' | null;
  windAngle: number;
  windStrength: number;
  weather: WeatherKind;
  timeOfDay: number; // 0..24
  currentLocation: string;
  interactPrompt: string | null;
  interactSubtext: string | null;
  bossBar: {
    name: string;
    subtitle: string;
    hp: number;
    maxHp: number;
  } | null;
  progression: ProgressionState;
  tutorialHint: string | null;
  enemyShipPos: { x: number; z: number; alive: boolean };
  serpentPos: { x: number; z: number; alive: boolean; active: boolean };
  isPointerLocked: boolean;
}
