import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  NetCombatHitEvent,
  NetProjectileEvent,
  PlayerAccountProfile,
  PlayerAnimState,
  SessionSnapshotPayload,
  WorldDeltaPayload,
} from '../shared/multiplayerTypes';
import { PirateAudioEngine } from './audio';
import {
  ABYSS_BIOMES,
  ABYSS_BOSSES,
  ABYSS_BOSS_ORDER,
  ABYSS_PUZZLES,
  ABYSS_PUZZLE_ORDER,
  ABYSS_SALVAGE_NODES,
  ABYSS_SHIPWRECKS,
  DIVING_BELL_STATIONS,
  MARINE_SPECIES,
  SUBMERGED_ARCHIVES,
  applyDamageToAbyssBoss,
  buildAbyssHudSummary,
  collectAbyssSalvage,
  computeAbyssDiveStats,
  createInitialAbyssBosses,
  createInitialMarineCreatures,
  equipDivingSuit,
  evaluateCurrentForce,
  evaluateUnderwaterHazards,
  getAbyssBiomeAt,
  getAbyssSeabedDepthAt,
  interactAbyssPuzzleNode,
  purchaseAbyssEquipment,
  recordAbyssBiomeDiscovery,
  recordMarineDiscovery,
  recordShipwreckDiscovery,
  recordSubmergedArchive,
  runAbyssSonarPing,
  startAbyssExpedition,
  stepAbyssBoss,
  stepAbyssSurvival,
  stepMarineCreature,
} from './abyss';
import type {
  AbyssBossId,
  AbyssBossRuntime,
  AbyssEquipmentId,
  AbyssExpeditionId,
  DivingSuitTier,
  MarineCreatureRuntime,
  SonarPingResult,
} from './abyssTypes';
import {
  buildAbyssWorld,
  updateAbyssWorldVisuals,
  type AbyssWorldRig,
} from './abyssWorldBuilder';
import {
  SEVEN_SEAS,
  acceptInternationalTradeContract,
  buildSevenSeasHudSummary,
  completeInternationalTradeContract,
  finalizeSevenSeasEnding,
  getSevenSeaAtCoord,
  makeAccordStoryChoice,
  performDiplomaticAction,
  progressAccordObjective,
  proposeMaritimeTreaty,
  recordSevenSeaDiscovery,
  resolvePoliticalConflict,
  violateTreaty,
} from './sevenSeas';
import {
  acceptLocalOpportunity,
  buildWorldSimHudSummary,
  claimLocalOpportunity,
  fulfillHarborRepairOpportunity,
  onWorldSimWarshipDefeated,
  onWorldSimWildlifeObserved,
  stepWorldSimulationDirector,
} from './worldSimulation';
import {
  VEIL_ACTIVITY_SITES,
  VEIL_CHARACTERS,
  VEIL_ENCOUNTERS,
  VEIL_HIDDEN_DISCOVERIES,
  VEIL_ISLAND_IDS,
  VEIL_OF_STARS_CENTER,
  buildVeilHudSummary,
  chooseVeilEnding,
  claimVeilSoloChallenge,
  completeVeilActivity,
  computeMoonPhase,
  computeTideState,
  computeVeilCurrentVector,
  discoverHiddenVeilIsland,
  resolveVeilEncounter,
  rotateObservatoryDial,
  rotateStarfallPillar,
  talkToVeilCharacter,
  trackConstellation,
} from './veilOfStars';
import type {
  ConstellationId,
  VeilCampaignEndingChoice,
  VeilCharacterId,
  VeilEncounterId,
} from './veilOfStarsTypes';
import {
  abandonGrandAdventure,
  acceptGrandAdventure,
  buildAdventureHudSummary,
  executeAdventureBossTurn,
  getActiveAdventureStage,
  getActiveAdventureWaypoint,
  launchGrandAdventureFromPrep,
  onAdventureCombatProgress,
  onAdventureLocationUpdated,
  onAdventureNpcTalked,
  onAdventureSalvageOrRelic,
  pauseGrandAdventure,
  resolveAdventureDecision,
  resumeGrandAdventure,
  startOrGetAdventureBossEncounter,
  submitAdventurePuzzleAttempt,
  type BossTacticalAction,
} from './adventureDirector';
import type { GrandAdventureId } from './adventureTypes';
import {
  abandonInfiniteVoyage,
  acceptInfiniteVoyage,
  buildInfiniteVoyageHudSummary,
  claimInfiniteVoyageReward,
  declineInfiniteVoyage,
  getActiveObjectiveStep,
  progressInfiniteVoyageByEvent,
  refreshInfiniteVoyageBoard,
  revealInfiniteVoyageHint,
} from './infiniteVoyageDirector';
import type {
  AccordChapterId,
  AccordChoiceId,
  AccordEndingId,
  DiplomaticActionId,
  PoliticalPowerId,
  SevenSeaId,
  TreatyType,
} from './sevenSeasTypes';
import type { MultiplayerClient } from './multiplayerClient';
import { MultiplayerSceneSync } from './multiplayerSceneSync';
import {
  ABYSSAL_LAIR,
  ISLANDS,
  ISLAND_SITES,
  QUESTS,
  TUTORIAL_STEPS,
  createInitialProgression,
} from './constants';
import {
  advanceCampaignObjective,
  applyDialogueChoice,
  applyDialogueStepCompletion,
  discoverLoreEntry,
  getActiveObjective,
  getCurrentChapter,
  getObjectiveProgressText,
  markCharacterEncountered,
  markCutsceneSeen,
  recordStoryBossDefeat,
  type ObjectiveUpdateResult,
} from './campaign';
import {
  activateDrownedKingBoss,
  activateMorganBoss,
  createDrownedKingBossState,
  createMorganBossState,
  damageDrownedKingBoss,
  damageMorganBoss,
  stepDrownedKingBoss,
  stepMorganBoss,
  type DrownedKingBossState,
  type MorganBossState,
} from './campaignBosses';
import { CUTSCENES, STORY_WORLD_MARKERS } from './campaignData';
import type {
  CutsceneId,
  DialogueChoiceDef,
  DialogueStepDef,
  StoryCharacterId,
} from './campaignTypes';
import {
  FACTION_WARS,
  HARBOR_FESTIVALS,
  SEASONS,
  WORLD_BOSSES,
  activateLeviathanBoss,
  advanceAndClaimWorldEvent,
  advanceWorldCalendar,
  buildLivingWorldHudSummary,
  claimLongTermChallenge,
  createLeviathanBossState,
  damageLeviathanBoss,
  participateInHarborFestival,
  pickSeasonalWeather,
  progressActiveFactionWar,
  stepLeviathanBoss,
  tickWorldEventDirector,
} from './livingWorld';
import {
  FESTIVAL_PAVILION_POS,
  buildHarborFestivalRig,
  buildLeviathanBossRig,
  buildWorldEventBeaconPool,
  syncHarborFestivalRig,
  syncLeviathanBossRig,
  syncWorldEventBeaconPool,
  type HarborFestivalRig,
  type LeviathanRig,
  type WorldEventBeaconNode,
} from './livingWorldBuilder';
import type { LeviathanBossState, LongTermChallengeId } from './livingWorldTypes';
import {
  EXPEDITION_CATALOG,
  MARINE_SPECIES_CATALOG,
  MARINE_SPECIES_ORDER,
  MERIDIAN_DISCOVERIES,
  SHIP_LANTERN_STYLES,
  activateStormglassLighthouse,
  buyExpeditionSupply,
  buyOrToggleShipEquipment,
  completeExpeditionObjective,
  consumeExpeditionSupply,
  createInitialWardenBossState,
  discoverMeridianZone,
  evaluateExtremeOceanHazards,
  getShipEquipmentBonuses,
  getShipEquipmentSlotLimit,
  observeMarineSpecies,
  resolveIcebergCollision,
  rotateObservatoryRing,
  startExpedition,
  unlockMeridianRumor,
} from './meridian';
import type {
  ActiveHazardFeedback,
  ExpeditionId,
  ExpeditionSupplyId,
  MeridianHudSummary,
  MeridianRumorId,
  MeridianWardenBossState,
  ShipEquipmentId,
  ShipLanternStyle,
  ShipWakeStyle,
} from './meridianTypes';
import {
  COMBAT_SPECIALIZATIONS,
  LEGENDS_TRIALS,
  SHIP_SPECIALIZATIONS,
  advanceRepeatableProgress,
  buildEndgameHudSummary,
  claimMasteryRankReward,
  claimRepeatableReward,
  equipCaptainTitle,
  evaluateCaptainTitleUnlocks,
  progressLegendsTrialObjective,
  recordBossVictory,
  setCombatSpecialization,
  setShipSpecialization,
  startLegendsTrial,
  syncRepeatableCycles,
  toggleBossChallengeMode,
} from './endgame';
import {
  advanceNewHorizonObjective,
  claimNewHorizonReward,
  startNewHorizonActivity,
  type NewHorizonId,
} from './newHorizons';
import type {
  BossChallengeId,
  CaptainTitleId,
  CombatSpecializationId,
  LegendsTrialId,
  MasteryPathId,
  RepeatableActivityId,
  ShipSpecializationId,
} from './endgameTypes';
import {
  FLEET_COMMANDS,
  FLEET_ROLE_SPECS,
  FORTRESS_ORDER,
  LEGENDARY_WARSHIPS,
  NAVAL_FORMATIONS,
  WAR_CAMPAIGN_MISSIONS,
  advanceWarCampaignMission,
  assignFleetShipRole,
  awardFleetXp,
  buildFleetHudSummary,
  commissionLegendaryWarship,
  completeFortressLandingCapture,
  computeFormationSlotPosition,
  computeShipSeparationVector,
  damageFortressBattery,
  damageFortressCommandCenter,
  designateFleetFlagship,
  detonateFortressAmmoDepot,
  dismissFleetShip,
  getFleetAiUpdateInterval,
  getFortressOperationalRange,
  isFortressLandingAvailable,
  issueFleetCommand,
  recordBlockadeShipDefeated,
  recordFleetShipSunk,
  recoverSunkFleetShip,
  recruitFleetShip,
  repairFleetShip,
  setNavalFormation,
  startWarCampaignMission,
  stepFleetVesselAi,
  toggleDeployFleetShip,
} from './fleet';
import type {
  ActiveNavalBattleSummary,
  BattleObjectiveKind,
  CommanderPersonalityId,
  FleetCommandId,
  FleetShipRole,
  FortressId,
  LegendaryWarshipId,
  NavalFormationId,
  TacticalContactHud,
  WarCampaignMissionId,
} from './fleetTypes';
import {
  buildCoastalFortressRig,
  buildFleetVesselRig,
  syncCoastalFortressRig,
  type CoastalFortressRig,
  type FleetVesselRig,
} from './fleetWorldBuilder';
import {
  applyOutfitToPirateRig,
  applyUpgradesToShipRig,
  buildAbyssalSerpent,
  buildGhostShipModel,
  buildGrappleRopes,
  buildMerchantVesselModel,
  buildPirateCharacter,
  buildPlayerShip,
  buildShipwreckModel,
  buildSkeleton,
  buildWarshipModel,
  type GhostShipRig,
  type MerchantVesselRig,
  type PirateCharacterRig,
  type PlayerShipRig,
  type SerpentRig,
  type ShipwreckRig,
  type SkeletonRig,
  type WarshipRig,
} from './models';
import {
  CANNON_AMMO_ORDER,
  CANNON_AMMO_SPECS,
  ENEMY_WARSHIP_SPECS,
  SHIP_CLASS_SPECS,
  STATION_ROLE_META,
  addAmmoStock,
  applyAdvancedPlayerShipDamage,
  applyCannonHitToWarship,
  canBoardWarship,
  consumeAmmoStock,
  createEnemyWarshipState,
  extinguishShipFire,
  getAmmoStockCount,
  purchaseOrSwitchShipClass,
  repairShipSails,
  stepEnemyWarshipAi,
  stepPlayerShipCombatConditions,
  type EnemyWarshipState,
} from './navalCombat';
import {
  SAVE_BACKUP_STORAGE_KEY,
  SAVE_STORAGE_KEY,
  advanceQuestProgress,
  applyShipDamage,
  avoidIslandShoals,
  awardXp,
  bailShipWater,
  collectTreasure,
  completeDeliveryVoyage,
  consumeProvision,
  createInitialShipState,
  formatLocationLabel,
  getDockHeightAt,
  getNearestIsland,
  getQuestTargetCoord,
  getTerrainHeightAt,
  getTimeOfDayPhase,
  getUpgradeStats,
  getWaveHeight,
  getWeatherStormFactor,
  getWindAlignment,
  identifySpyglassTarget,
  parseSaveData,
  parseSaveDataWithRecovery,
  purchaseOrEquipUpgrade,
  purchaseTreasureMap,
  recordEnemyDefeat,
  recordShipwreckSalvage,
  recordSiteDiscovery,
  repairShipLeak,
  sellAllTreasures,
  sellTreasuresAtSea,
  serializeSaveData,
  stepShipPhysics,
  unlockAchievement,
} from './simulation';
import { gameDiagnostics } from './diagnostics';
import { isDevPerfMonitorRequested } from './featureFlags';
import {
  ONBOARDING_COMPLETED_STEP,
  evaluateOnboardingStep,
  getOnboardingStepConfig,
  normalizeLegacyTutorialStep,
} from './onboarding';
import { playtestMetrics } from './playtestMetrics';
import {
  clearSaveSlot,
  getActiveSaveSlot,
  listSaveSlotSummaries,
  readSaveSlot,
  setActiveSaveSlot,
  writeSaveSlot,
  type SaveSlotId,
  type SaveSlotSummary,
} from './saveSlots';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';
import {
  BOUNTY_CONTRACTS,
  FACTIONS,
  PORT_ECONOMY_SPECS,
  PORT_ORDER,
  acceptBountyContract,
  adjustFactionReputation,
  adjustNotoriety,
  applyShipSunkCargoLoss,
  assignCrewRole,
  awardCrewXp,
  buyTradeGood,
  collectCrewUpkeep,
  completeBountyContract,
  dismissCrewMember,
  evaluateSocietyAchievements,
  getCrewBonuses,
  getNotorietyRank,
  payOffCrownPardon,
  recruitCrewMember,
  rollNextWorldSocietyEvent,
  sellTradeGood,
  setCaptainName,
  shouldSpawnRoyalNavyHunter,
  tickPortMarkets,
  upgradeCrewSkill,
} from './society';
import type {
  AudioSettings,
  CannonAmmoType,
  ControlMode,
  CrewRole,
  DamageFeedback,
  DivingGearId,
  FactionId,
  GameMode,
  GameSettings,
  HudSnapshot,
  IslandId,
  NpcId,
  OceanEventHudInfo,
  OceanEventKind,
  PortId,
  ProgressionState,
  RegionId,
  ShipClassId,
  ShipPhysicsState,
  ShipStationRole,
  ToastNotification,
  TradeGoodId,
  TreasureTier,
  WeaponKind,
  WeatherKind,
  WindState,
} from './types';
import {
  DEFAULT_GAME_SETTINGS,
  GRAPHICS_PRESET_SPECS,
  computeSafeThirdPersonCameraPosition,
  loadGameSettings,
  scaleParticleBurstCount,
} from './settings';
import { buildGameWorld, type WorldHandles } from './worldBuilder';
import {
  PALM_HAVEN_FISHING_SPOT,
  UNDERWATER_SITES,
  WORLD_REGIONS,
  activateVerdantRune,
  claimRegionExplorationReward,
  createAbyssalGuardianState,
  damageAbyssalGuardian,
  evaluateRegionUnlocks,
  evaluateVolcanicHazard,
  getDivingStats,
  getRegionAtCoord,
  getSeabedHeightAt,
  harvestVolcanicMineral,
  performFishingCatch,
  purchaseDivingGear,
  recordUnderwaterSiteDiscovery,
  stepAbyssalGuardianAi,
  stepUnderwaterOxygen,
  type AbyssalGuardianState,
} from './frontier';
import {
  SHIPWRECK_ANCHORS,
  SHIPWRECK_NAMES,
  findSafeOpenSeaSpawn,
  pickNextOceanEvent,
} from './worldEvents';

interface SkeletonEnemy {
  id: string;
  archetype: 'chaser' | 'skirmisher' | 'captain';
  islandId: IslandId;
  homeX: number;
  homeZ: number;
  x: number;
  y: number;
  z: number;
  heading: number;
  hp: number;
  maxHp: number;
  state: 'patrol' | 'chase' | 'windup' | 'recover' | 'ko';
  stateTimer: number;
  hitFlash: number;
  koTimer: number;
  respawnTimer: number;
  walkPhase: number;
  rig: SkeletonRig;
}

interface Projectile {
  active: boolean;
  fromPlayer: boolean;
  kind: 'cannon' | 'pistol' | 'musket';
  ammoType: CannonAmmoType;
  gravity: number;
  trailTimer: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  damage: number;
  life: number;
  mesh: THREE.Mesh;
}

interface FloatingLoot {
  id: string;
  tier: TreasureTier;
  x: number;
  z: number;
  mesh: THREE.Group;
  collected: boolean;
}

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
  size: number;
  color: THREE.Color;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onNotify: (toast: ToastNotification) => void;
  onOpenNpc: (npcId: NpcId) => void;
  onOpenDialogue: (characterId: StoryCharacterId) => void;
  onOpenOverlay: (
    overlay:
      | 'map'
      | 'inventory'
      | 'quests'
      | 'logbook'
      | 'society'
      | 'crew'
      | 'campaign'
      | 'living_world'
      | 'endgame'
      | 'fleet'
      | 'abyss'
      | 'seven_seas'
      | 'veil'
      | null,
  ) => void;
  onOpenMerchantVessel: () => void;
  onOpenAdventureEncounter?: () => void;
  onModeChange: (mode: GameMode) => void;
  onReady?: () => void;
  onWebGlError?: (message: string | null) => void;
}

// Module-scope reusable scratch math & color objects (zero per-frame GC)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _sunDir = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const _cZenith = new THREE.Color();
const _cHorizon = new THREE.Color();
const _cSun = new THREE.Color();
const _cCloud = new THREE.Color();
const _cTmp1 = new THREE.Color();
const _cTmp2 = new THREE.Color();

export class PirateGameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private textures!: ProceduralTextureSet;
  private world!: WorldHandles;
  private isSoftwareGl = false;
  public audio = new PirateAudioEngine();

  // Lights
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private fog!: THREE.FogExp2;

  // Game State
  private mode: GameMode = 'title';
  private controlMode: ControlMode = 'foot';
  private progression: ProgressionState = createInitialProgression();
  private ship!: ShipPhysicsState;
  private wind: WindState = { angle: 0.78, strength: 1.15 };
  private weather: WeatherKind = 'clear';
  private weatherTimer = 55;
  private lightningFlash = 0;
  private timeOfDay = 10.2; // Bright golden morning start!
  private elapsed = 0;
  private simHitstop = 0;
  private cameraTrauma = 0;

  // V7 Authoritative Multiplayer Sync State (null in single-player!)
  private mpClient: MultiplayerClient | null = null;
  private mpSceneSync: MultiplayerSceneSync | null = null;

  // V9 In-Engine Cinematic Cutscene State
  private activeCutscene: { id: CutsceneId; elapsed: number } | null = null;
  private mpSelfPlayerId: string | null = null;
  private mpActiveShipId: string | null = null;
  private mpActiveCrewId: string | null = null;
  private mpMoveAccum = 0;
  private mpControlAccum = 0;
  private mpMoveSeq = 1;
  private mpSavedSinglePlayerSnapshot: string | null = null;

  // Player state
  private playerRig!: PirateCharacterRig;
  private playerX = 2.0;
  private playerY = 2.15;
  private playerZ = 18.2;
  private playerVy = 0;
  private playerHeading = 0.65; // Facing The Seafarer & open bay
  private playerHp = 100;
  private playerMaxHp = 100;
  private playerStamina = 100;
  private onGround = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private inWater = false;
  private isDiving = false;
  private underwaterDepth = 0;
  private playerOxygen = 100;
  private oxygenLow = false;
  private lowO2BeepTimer = 0;
  private bubbleSpawnTimer = 0;
  private inVolcanicHazard = false;
  private volcanicTickTimer = 0;
  private fishingCooldown = 0;
  private abyssalGuardian: AbyssalGuardianState = createAbyssalGuardianState();
  private abyssalTelegraph: string | null = null;
  // V14 Endless Abyss runtime state
  private abyssRig!: AbyssWorldRig;
  private abyssCreatures: MarineCreatureRuntime[] = createInitialMarineCreatures();
  private abyssBosses: Record<AbyssBossId, AbyssBossRuntime> = createInitialAbyssBosses();
  private abyssSonarCooldown = 0;
  private abyssLastSonarPing: SonarPingResult | null = null;
  private abyssInAirPocket = false;
  private abyssInThermalVent = false;
  private abyssInCoralHazard = false;
  private abyssCurrentName: string | null = null;
  private abyssAiTickAccum = 0;
  private abyssWasDiving = false;
  // V15 Legacy of the Seven Seas runtime tracking
  private lastSevenSeaId: SevenSeaId = 'freewater_expanse';
  private sevenSeasTickAccum = 0;
  // V24 World Simulation Director centralized accumulator (~1.0s interval)
  private worldSimTickAccum = 0;
  private morganBoss: MorganBossState = createMorganBossState();
  private morganTelegraph: string | null = null;
  private drownedKingBoss: DrownedKingBossState = createDrownedKingBossState();
  private drownedKingTelegraph: string | null = null;
  private meridianWarden: MeridianWardenBossState = createInitialWardenBossState();
  private activeMeridianHazard: ActiveHazardFeedback | null = null;
  private activeWeatherWarning: string | null = null;
  private meridianHazardDamageAccum = 0;
  private leviathanEncounterStartSec = 0;
  private guardianEncounterStartSec = 0;
  private aboardShip = false;
  private shipLocalX = 0;
  private shipLocalZ = -2.2;
  private walkDist = 0;
  private lastFootstepDist = 0;
  private squashY = 1;
  private equippedWeapon: WeaponKind = 'cutlass';
  private lanternOn = false;
  private isBlocking = false;
  private attackTimer = 0;
  private attackCombo = 0;
  private comboResetTimer = 0;
  private pistolReloadTimer = 0;
  private playerHurtCooldown = 0;
  private digCooldown = 0;
  private digAnimTimer = 0;
  private slashTrailTimer = 0;
  private lastDamageFeedback: DamageFeedback | null = null;
  private damageFeedbackTimer = 0;
  private damageFeedbackId = 1;

  // Camera & UI modal state
  private camYaw = 0.62;
  private camPitch = 0.28;
  private camPos = new THREE.Vector3(-12, 16, 46);
  private camLook = new THREE.Vector3(10, 4, 24);
  private isPointerLocked = false;
  private isRightDragging = false;
  private lastMouseX = 0;
  private lastMouseY = 0;
  private uiOverlayOpen = false;
  private spyglassActive = false;
  private helmMouseOrbitTimer = 0;

  // Ship rig, Cannon, Damage Control & Station Role state
  private shipRig!: PlayerShipRig;
  private activeCannonSide: 'port' | 'starboard' | null = null;
  private cannonAimYaw = 0;
  private cannonAimPitch = 0.14;
  private cannonLoaded = true;
  private cannonReloadTimer = 0;
  private cannonReloadDuration = 1.4;
  private cannonRecoilPort = 0;
  private cannonRecoilStarboard = 0;
  private bellSwingTimer = 0;
  private trajectoryMesh!: THREE.InstancedMesh;
  private activeStationRole: ShipStationRole = 'captain';
  private repairKind: 'hull' | 'sails' | 'fire' | 'bail' | null = null;
  private repairTimer = 0;
  private repairDuration = 0;

  // Enemies: Skeletons, Multi-Class Pirate Fleet (including Dread Admiral), Boarding & Abyssal Serpent
  private skeletons: SkeletonEnemy[] = [];
  private warships: Array<{ state: EnemyWarshipState; rig: WarshipRig }> = [];
  private grappleRopes!: THREE.Group;
  private boardingTargetId: string | null = null;
  private boardingLocalX = 0;
  private boardingLocalZ = -2.2;
  private boardingCrew: SkeletonEnemy[] = [];
  private canBoardTargetId: string | null = null;
  private admiralHornPlayed = false;
  // V5 Pirate Society: Active Bounty Warship, Royal Navy Patrol, Mercenary Ally & World Event Timers
  private activeBountyEntry: { bountyId: string; state: EnemyWarshipState; rig: WarshipRig } | null = null;
  private royalNavyHunter: { state: EnemyWarshipState; rig: WarshipRig } | null = null;
  private mercenaryAllyRig: PirateCharacterRig | null = null;
  private mercenaryAttackCooldown = 0;
  private societyMarketTickTimer = 45;
  private societyEventSeed = 1;
  private merchantAttackCooldown = 0;
  private adventureCheckAccum = 0;
  private adventureBeaconGroup: THREE.Group | null = null;
  private serpentRig!: SerpentRig;
  private serpent = {
    x: ABYSSAL_LAIR.x,
    z: ABYSSAL_LAIR.z,
    angle: 0,
    hp: 260,
    maxHp: 260,
    alive: true,
    active: false,
    lungeTimer: 4.5,
    lunging: false,
    lungeProgress: 0,
    hitFlash: 0,
    respawnTimer: 0,
  };

  // V3 Dynamic Ocean Event Entities: Shipwreck, Merchant Vessel & Ghost Ship
  private shipwreckRig!: ShipwreckRig;
  private shipwreck: {
    anchorIdx: number;
    name: string;
    x: number;
    z: number;
    looted: boolean;
    respawnTimer: number;
  } = {
    anchorIdx: 0,
    name: SHIPWRECK_NAMES[0],
    x: SHIPWRECK_ANCHORS[0].x,
    z: SHIPWRECK_ANCHORS[0].z,
    looted: false,
    respawnTimer: 0,
  };
  private merchantRig!: MerchantVesselRig;
  private merchantVessel = {
    active: true,
    x: 68,
    z: 118,
    heading: 0.4,
    orbitAngle: 0.4,
  };
  private ghostShipRig!: GhostShipRig;
  private ghostShip = {
    active: false,
    x: -75,
    z: 190,
    heading: 0,
    hp: 210,
    maxHp: 210,
    sinkingTimer: 0,
    fireCooldown: 3.0,
    hitFlash: 0,
    despawnTimer: 0,
  };
  private oceanEventCooldown = 38;
  private lastOceanEventKind: OceanEventKind | null = null;
  private stormSurvivalTimer = 0;
  private anchorDropVisual = 1;
  private seagullCryTimer = 14;

  // V10 Living Ocean: 4-Phase Leviathan World Boss, Harbor Festival 3D Decor & Pooled Event Beacons
  private leviathanBoss: LeviathanBossState = createLeviathanBossState(110, 215);
  private leviathanRig!: LeviathanRig;
  private harborFestivalRig!: HarborFestivalRig;
  private worldEventBeacons: WorldEventBeaconNode[] = [];
  private livingWorldDirectorAccum = 0;

  // V13 The Great Naval Age: 3D Coastal Fortresses, Allied Fleet Squadron & Active Fleet Battles
  private fortressRigs!: Record<FortressId, CoastalFortressRig>;
  private alliedFleetRuntime = new Map<
    string,
    {
      shipId: string;
      rig: FleetVesselRig;
      x: number;
      z: number;
      heading: number;
      speed: number;
      aiAccum: number;
      fireCooldown: number;
      targetHeading: number;
      targetSpeed: number;
    }
  >();
  private battleEnemyShips: Array<{
    id: string;
    name: string;
    role: FleetShipRole;
    personality: CommanderPersonalityId;
    factionId: FactionId;
    isFlagship: boolean;
    capturable: boolean;
    disabled: boolean;
    captured: boolean;
    hp: number;
    maxHp: number;
    speed: number;
    firepower: number;
    cannonRange: number;
    reloadSec: number;
    x: number;
    z: number;
    heading: number;
    aiAccum: number;
    fireCooldown: number;
    targetHeading: number;
    targetSpeed: number;
    alive: boolean;
    rig: FleetVesselRig;
  }> = [];
  private battleConvoyShips: Array<{
    id: string;
    name: string;
    hp: number;
    maxHp: number;
    x: number;
    z: number;
    destX: number;
    destZ: number;
    heading: number;
    speed: number;
    alive: boolean;
    arrived: boolean;
    rig: FleetVesselRig;
  }> = [];
  private activeFleetBattle: {
    id: string;
    title: string;
    subtitle: string;
    objectiveKind: BattleObjectiveKind;
    factionId: FactionId;
    centerX: number;
    centerZ: number;
    missionId?: WarCampaignMissionId;
    blockadeId?: string;
    fortressId?: FortressId;
    totalTargets: number;
    completedTargets: number;
    active: boolean;
  } | null = null;
  private fortressBatteryCooldowns = new Map<string, number>();
  private fleetCompassTarget: { x: number; z: number; label: string } | null = null;

  // Projectiles, Floating Loot & Pooled Particles
  private projectiles: Projectile[] = [];
  private floatingLoots: FloatingLoot[] = [];
  private particleMesh!: THREE.InstancedMesh;
  private particles: ParticleSlot[] = [];
  private particleCursor = 0;

  // Input hub
  private keysHeld = new Set<string>();
  private keysJustPressed = new Set<string>();
  private mouseJustClicked = false;
  private mouseRightHeld = false;

  // Loop & throttling
  private frameId = 0;
  private lastFrameMs = 0;
  private hudEmitAccum = 0;
  private toastId = 1;
  private disposed = false;
  private contextLost = false;
  private gameSettings: GameSettings = {
    ...DEFAULT_GAME_SETTINGS,
    audio: { ...DEFAULT_GAME_SETTINGS.audio },
  };

  // Interactable prompt cache
  private currentInteractAction: (() => void) | null = null;
  private currentInteractPrompt: string | null = null;
  private currentInteractSubtext: string | null = null;

  // V17 Beyond the Launch: Multi-Slot Saves, Onboarding 2.0, Save Status & Optional Dev Perf
  private activeSaveSlot: SaveSlotId = getActiveSaveSlot();
  private lastSavedAt: number | null = null;
  private saveStatusMessage: string | null = null;
  private saveStatusTimer = 0;
  private onboardingHarborDistWalked = 0;
  private onboardingLastPlayerX = 0;
  private onboardingLastPlayerZ = 0;
  private onboardingCaptainRenamed = false;
  private onboardingTalkedToNpc = false;
  private onboardingSoldOrUpgraded = false;
  private devPerfEnabled = isDevPerfMonitorRequested();
  private perfSmoothedFps = 60;
  private perfFrameTimeMs = 16.6;
  private perfLowFpsStreak = 0;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.gameSettings = loadGameSettings();
    playtestMetrics.setEnabled(this.gameSettings.playtestMetricsEnabled);

    this.loadSavedState();
    this.initRendererAndScene();
    this.initEntities();
    this.initParticlesAndProjectiles();
    this.applyGameSettings(this.gameSettings);
    this.bindEvents();
    this.onboardingLastPlayerX = this.playerX;
    this.onboardingLastPlayerZ = this.playerZ;
    gameDiagnostics.record('INFO', 'init', 'ENGINE_READY', 'PirateGameEngine initialized cleanly.', {
      saveSlot: this.activeSaveSlot,
      softwareGl: this.isSoftwareGl,
      graphicsPreset: this.gameSettings.graphicsPreset,
    });

    // Position title camera immediately overlooking Tortuga docks, The Seafarer & sunlit ocean
    this.camPos.set(-14, 14.5, 48);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(13, 4.2, 24);
    this.updateEnvironment(0.016);
    this.syncShipMesh(0.016);
    this.renderer.render(this.scene, this.camera);

    // Emit initial snapshot, notify UI ready, and begin loop
    this.emitHudSnapshot();
    this.callbacks.onReady?.();
    this.lastFrameMs = performance.now();
    this.scheduleNextFrame();
  }

  private loadSavedState(): void {
    try {
      this.activeSaveSlot = getActiveSaveSlot();
      const slotRead = readSaveSlot(this.activeSaveSlot);
      if (slotRead.data) {
        this.progression = slotRead.data.progression;
        this.progression.tutorialStep = normalizeLegacyTutorialStep(this.progression.tutorialStep, {
          treasuresFound: this.progression.stats?.treasuresFound,
          shipsSunk: this.progression.stats?.shipsSunk,
          discoveredIslandsCount: this.progression.discoveredIslands?.length,
        });
        this.lastSavedAt = slotRead.data.savedAt ?? null;
        this.ship = createInitialShipState(this.progression.upgrades);
        this.ship.hull = Math.max(35, Math.min(this.ship.maxHull, slotRead.data.shipPos.hull));
        if (slotRead.recoveredFromBackup) {
          writeSaveSlot(this.activeSaveSlot, {
            version: 3,
            savedAt: Date.now(),
            progression: this.progression,
            shipPos: {
              x: this.ship.x,
              z: this.ship.z,
              heading: this.ship.heading,
              hull: this.ship.hull,
            },
          });
          gameDiagnostics.record(
            'WARNING',
            'save',
            'SAVE_RECOVERED_BACKUP',
            'Primary save corrupted and recovered from rolling backup.',
            { slot: this.activeSaveSlot },
          );
          window.setTimeout(() => {
            this.notify(
              'Save Recovered from Backup',
              `Slot ${this.activeSaveSlot} was corrupted and safely restored from your rolling backup.`,
              'info',
            );
          }, 900);
        }
        return;
      }
      if (slotRead.hadAnyRawData) {
        gameDiagnostics.record(
          'ERROR',
          'save',
          'SAVE_CORRUPT_RESET',
          'Primary and backup save data could not be parsed; initialized fresh voyage.',
          { slot: this.activeSaveSlot },
        );
        window.setTimeout(() => {
          this.notify(
            'Corrupted Save Reset Safely',
            `Slot ${this.activeSaveSlot} could not be parsed. Started a clean voyage at Tortuga Harbor.`,
            'danger',
          );
        }, 900);
      }
    } catch {
      gameDiagnostics.record('WARNING', 'save', 'SAVE_READ_EXCEPTION', 'Storage read restricted in browser session.');
    }
    this.progression = createInitialProgression();
    this.ship = createInitialShipState(this.progression.upgrades);
    this.lastSavedAt = null;
    playtestMetrics.record('new_game_started', `slot_${this.activeSaveSlot}`, `new_game_${this.activeSaveSlot}`);
  }

  public saveProgress(): { ok: boolean; error?: string } {
    // Never overwrite local single-player voyage save while sailing on a networked Shared Ocean
    if (this.mpClient) return { ok: true };
    try {
      const savedAt = Date.now();
      const ok = writeSaveSlot(this.activeSaveSlot, {
        version: 3,
        savedAt,
        progression: this.progression,
        shipPos: {
          x: this.ship.x,
          z: this.ship.z,
          heading: this.ship.heading,
          hull: this.ship.hull,
        },
      });
      if (!ok) {
        gameDiagnostics.record('ERROR', 'save', 'SAVE_WRITE_FAILED', 'Unable to persist save slot to browser storage.', {
          slot: this.activeSaveSlot,
        });
        playtestMetrics.record('save_failure', `slot_${this.activeSaveSlot}`);
        return { ok: false, error: 'Browser storage quota or access error.' };
      }
      this.lastSavedAt = savedAt;
      this.saveStatusMessage = `Saved · Slot ${this.activeSaveSlot}`;
      this.saveStatusTimer = 3.0;
      playtestMetrics.record('save_success', `slot_${this.activeSaveSlot}`, `first_save_${this.activeSaveSlot}`);
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Browser storage quota or access error.';
      gameDiagnostics.record('ERROR', 'save', 'SAVE_EXCEPTION', msg, { slot: this.activeSaveSlot });
      playtestMetrics.record('save_failure', msg);
      return { ok: false, error: msg };
    }
  }

  public getSaveSlots(): SaveSlotSummary[] {
    return listSaveSlotSummaries();
  }

  public getActiveSaveSlotId(): SaveSlotId {
    return this.activeSaveSlot;
  }

  public switchSaveSlotAction(slotId: SaveSlotId): { ok: boolean; message: string } {
    if (this.mpClient) {
      return { ok: false, message: 'Leave Shared Ocean multiplayer before switching local save slots.' };
    }
    if (slotId === this.activeSaveSlot) {
      return { ok: true, message: `Already commanding Save Slot ${slotId}.` };
    }
    // Persist current slot first before switching
    this.saveProgress();
    setActiveSaveSlot(slotId);
    this.activeSaveSlot = slotId;
    this.onboardingHarborDistWalked = 0;
    this.onboardingCaptainRenamed = false;
    this.onboardingTalkedToNpc = false;
    this.onboardingSoldOrUpgraded = false;
    this.loadSavedState();
    applyUpgradesToShipRig(this.shipRig, this.textures, this.progression.upgrades);
    applyOutfitToPirateRig(this.playerRig, this.progression.upgrades.outfit);
    this.isDiving = false;
    this.underwaterDepth = 0;
    this.playerOxygen = computeAbyssDiveStats(this.progression).maxOxygen;
    this.respawnAtHarbor(true);
    this.notify(
      `Switched to Save Slot ${slotId}`,
      this.lastSavedAt
        ? `Loaded ${this.progression.society.profile.captainName} (Lv.${this.progression.level} · ${this.progression.gold}g).`
        : 'Started a fresh voyage in an empty slot at Tortuga Harbor.',
      'info',
    );
    this.emitHudSnapshot();
    return { ok: true, message: `Active Save Slot set to Slot ${slotId}.` };
  }

  public setDevPerfEnabled(enabled: boolean): void {
    this.devPerfEnabled = enabled;
    this.emitHudSnapshot();
  }

  public captureSafeScreenshot(): string | null {
    try {
      if (!this.renderer || !this.scene || !this.camera) return null;
      this.renderer.render(this.scene, this.camera);
      const src = this.renderer.domElement;
      const maxW = 640;
      const maxH = 360;
      const scale = Math.min(1, maxW / Math.max(1, src.width), maxH / Math.max(1, src.height));
      const w = Math.max(1, Math.round(src.width * scale));
      const h = Math.max(1, Math.round(src.height * scale));
      const offscreen = document.createElement('canvas');
      offscreen.width = w;
      offscreen.height = h;
      const ctx = offscreen.getContext('2d');
      if (!ctx) return null;
      ctx.drawImage(src, 0, 0, w, h);
      const dataUrl = offscreen.toDataURL('image/jpeg', 0.58);
      return dataUrl.length <= 300_000 ? dataUrl : null;
    } catch {
      gameDiagnostics.record('WARNING', 'webgl', 'SCREENSHOT_CAPTURE_FAILED', 'Canvas screenshot capture blocked.');
      return null;
    }
  }

  public exportSaveJson(): string {
    return serializeSaveData(this.progression, this.ship);
  }

  public importSaveJson(rawJson: string): { ok: boolean; message: string } {
    if (this.mpClient) {
      return { ok: false, message: 'Leave Shared Ocean multiplayer before importing a local voyage save.' };
    }
    const parsed = parseSaveData(rawJson);
    if (!parsed) {
      this.notify('Import Rejected', 'File is not a valid Legends of the Deep save backup.', 'danger');
      return { ok: false, message: 'Invalid or corrupted Legends of the Deep save file.' };
    }
    this.progression = parsed.progression;
    this.ship = createInitialShipState(this.progression.upgrades);
    this.ship.hull = Math.max(35, Math.min(this.ship.maxHull, parsed.shipPos.hull));
    applyUpgradesToShipRig(this.shipRig, this.textures, this.progression.upgrades);
    applyOutfitToPirateRig(this.playerRig, this.progression.upgrades.outfit);
    const saveRes = this.saveProgress();
    this.respawnAtHarbor(true);
    this.notify(
      'Voyage Backup Imported',
      saveRes.ok
        ? `Restored Lv.${this.progression.level} ${this.progression.rankTitle} (${this.progression.gold}g).`
        : 'Loaded backup into memory, though browser storage could not persist it.',
      saveRes.ok ? 'discovery' : 'danger',
    );
    this.emitHudSnapshot();
    return {
      ok: true,
      message: `Restored Lv.${this.progression.level} ${this.progression.rankTitle} (${this.progression.gold}g).`,
    };
  }

  public unstuckToSafeWater(): void {
    if (this.mpClient) {
      this.notify('Shared Ocean Active', 'Leave multiplayer or steer clear manually while connected.', 'info');
      return;
    }
    this.isDiving = false;
    this.underwaterDepth = 0;
    this.playerOxygen = computeAbyssDiveStats(this.progression).maxOxygen;
    this.activeCutscene = null;
    this.endBoardingCombat(false);
    this.respawnAtHarbor(true);
    this.saveProgress();
    this.notify(
      'Returned to Safe Anchorage',
      'Your ship and captain were safely recovered to Tortuga Harbor with all progress intact.',
      'info',
    );
    this.emitHudSnapshot();
  }

  public resetNewGame(): void {
    clearSaveSlot(this.activeSaveSlot);
    this.progression = createInitialProgression();
    this.ship = createInitialShipState(this.progression.upgrades);
    this.lastSavedAt = null;
    this.onboardingHarborDistWalked = 0;
    this.onboardingCaptainRenamed = false;
    this.onboardingTalkedToNpc = false;
    this.onboardingSoldOrUpgraded = false;
    this.isDiving = false;
    this.underwaterDepth = 0;
    this.playerOxygen = computeAbyssDiveStats(this.progression).maxOxygen;
    this.lastSevenSeaId = 'freewater_expanse';
    applyUpgradesToShipRig(this.shipRig, this.textures, this.progression.upgrades);
    applyOutfitToPirateRig(this.playerRig, this.progression.upgrades.outfit);
    this.respawnAtHarbor(true);
    // Reset treasure spots & hidden exploration sites visually
    for (const spot of this.world.treasureSpots) {
      spot.dug = false;
      spot.collected = false;
      spot.openAnim = 0;
      spot.markerGroup.visible = true;
      spot.chestRig.root.visible = false;
      spot.chestRig.lidPivot.rotation.x = 0;
    }
    for (const site of this.world.siteMarkers) {
      site.discovered = false;
      site.glint.visible = true;
    }
    this.shipwreck.anchorIdx = 0;
    this.shipwreck.name = SHIPWRECK_NAMES[0];
    this.shipwreck.x = SHIPWRECK_ANCHORS[0].x;
    this.shipwreck.z = SHIPWRECK_ANCHORS[0].z;
    this.shipwreck.looted = false;
    this.shipwreck.respawnTimer = 0;
    this.shipwreckRig.beaconGlint.visible = true;
    this.ghostShip.active = false;
    this.ghostShipRig.root.visible = false;
    this.endBoardingCombat(false);
    this.resetWarshipFleet();
    this.notify('New Voyage Begun', 'Fresh ship and clean charts at Tortuga Harbor.', 'info');
    this.emitHudSnapshot();
  }

  private initRendererAndScene(): void {
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(this.container.clientWidth || window.innerWidth, this.container.clientHeight || window.innerHeight);

    this.container.replaceChildren();
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x74b3d4);
    this.fog = new THREE.FogExp2(0x74b3d4, 0.0022);
    this.scene.fog = this.fog;

    // Mandatory studio environment reflection map for metals & water speculars
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(58, w / Math.max(1, h), 0.25, 2400);

    // Warm sun DirectionalLight + Cool HemisphereLight fill
    this.sunLight = new THREE.DirectionalLight(0xfff0d2, 2.25);
    this.sunLight.position.set(110, 145, -70);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 360;
    const d = 65;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight, this.sunLight.target);

    this.hemiLight = new THREE.HemisphereLight(0x88c8f2, 0x3b4d3e, 0.92);
    this.scene.add(this.hemiLight);

    this.textures = createProceduralTextures(this.renderer);
    this.world = buildGameWorld(
      this.scene,
      this.textures,
      this.progression.dugSpotIds,
      this.progression.logbook.discoveredSiteIds,
      {
        activatedRunes: this.progression.frontier.verdantRunesActivated,
        harvestedMineralIds: this.progression.frontier.harvestedMineralNodeIds,
        collectedUnderwaterRelicIds: this.progression.frontier.collectedUnderwaterRelicIds,
      },
    );
    const diveStats = computeAbyssDiveStats(this.progression);
    this.playerOxygen = diveStats.maxOxygen;
    if (this.progression.frontier.abyssalGuardianDefeated) {
      this.abyssalGuardian.alive = false;
      this.abyssalGuardian.phase = 'defeated';
      this.world.frontier.abyssalGuardianRig.root.visible = false;
    }

    // V10 Living Ocean 3D rigs: 4-Phase Leviathan, Harbor Festival Pavilion, Pooled Event Beacons
    this.leviathanRig = buildLeviathanBossRig(this.scene);
    this.harborFestivalRig = buildHarborFestivalRig(this.scene);
    this.worldEventBeacons = buildWorldEventBeaconPool(this.scene);
    syncHarborFestivalRig(this.harborFestivalRig, this.progression.livingWorld.activeFestivalId, 0);
    syncWorldEventBeaconPool(this.worldEventBeacons, this.progression.livingWorld.activeEvents, 0);
    this.syncStoryWorldVisuals();

    // V13 The Great Naval Age: 3D Coastal Fortresses & Deployed Allied Fleet Squadron
    this.initFleetAndFortresses();

    // V14 The Endless Abyss: 5 Underwater Biomes, 4 Shipwrecks, Creatures, Puzzles, Diving Bells & 3 Bosses
    this.abyssRig = buildAbyssWorld(this.abyssCreatures);
    this.scene.add(this.abyssRig.root);
  }

  private initEntities(): void {
    // Player Pirate Character
    this.playerRig = buildPirateCharacter(this.textures, {
      coatColor: 0x7c1f1d,
      hatColor: 0x1b191c,
      sashColor: 0xd9a441,
      isPlayer: true,
    });
    applyOutfitToPirateRig(this.playerRig, this.progression.upgrades.outfit);
    this.playerRig.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.root.rotation.y = this.playerHeading;
    this.scene.add(this.playerRig.root);

    // Player Ship: THE SEAFARER
    this.shipRig = buildPlayerShip(this.textures, this.progression.upgrades);
    this.shipRig.root.position.set(this.ship.x, this.ship.y, this.ship.z);
    this.shipRig.root.rotation.y = this.ship.heading;
    this.scene.add(this.shipRig.root);

    // V4 Multi-Class Enemy Pirate Fleet + THE DREAD ADMIRAL Flagship
    const fleetConfigs: Array<{
      id: string;
      name: string;
      shipClass: 'sloop' | 'brigantine' | 'galleon' | 'dread_admiral';
      fleetRole: 'vanguard' | 'flanker' | 'escort' | 'flagship';
      patrolCenterX: number;
      patrolCenterZ: number;
      patrolRadiusX: number;
      patrolRadiusZ: number;
      orbitAngle: number;
    }> = [
      {
        id: 'warship_sloop',
        name: 'Blackwake Raider',
        shipClass: 'sloop',
        fleetRole: 'flanker',
        patrolCenterX: 112,
        patrolCenterZ: 46,
        patrolRadiusX: 38,
        patrolRadiusZ: 28,
        orbitAngle: -0.4,
      },
      {
        id: 'warship_reaver',
        name: 'The Crimson Reaver',
        shipClass: 'brigantine',
        fleetRole: 'vanguard',
        patrolCenterX: 10,
        patrolCenterZ: 165,
        patrolRadiusX: 78,
        patrolRadiusZ: 44,
        orbitAngle: 0,
      },
      {
        id: 'warship_galleon',
        name: 'Iron Sovereign',
        shipClass: 'galleon',
        fleetRole: 'escort',
        patrolCenterX: -105,
        patrolCenterZ: 195,
        patrolRadiusX: 46,
        patrolRadiusZ: 36,
        orbitAngle: 2.2,
      },
      {
        id: 'warship_admiral',
        name: 'The Sovereign Doom',
        shipClass: 'dread_admiral',
        fleetRole: 'flagship',
        patrolCenterX: -118,
        patrolCenterZ: 250,
        patrolRadiusX: 48,
        patrolRadiusZ: 36,
        orbitAngle: 1.1,
      },
    ];
    this.warships = fleetConfigs.map((cfg) => {
      const state = createEnemyWarshipState(cfg);
      const rig = buildWarshipModel(this.textures, cfg.shipClass);
      rig.root.position.set(state.x, 0, state.z);
      rig.root.rotation.y = state.heading;
      this.scene.add(rig.root);
      return { state, rig };
    });

    this.grappleRopes = buildGrappleRopes();
    this.grappleRopes.visible = false;
    this.scene.add(this.grappleRopes);

    // Sea Monster: THE ABYSSAL SERPENT
    this.serpentRig = buildAbyssalSerpent();
    this.serpentRig.root.position.set(this.serpent.x, -12, this.serpent.z);
    this.serpentRig.root.visible = false;
    this.scene.add(this.serpentRig.root);

    // V3 Dynamic Ocean Events: Shipwreck, Neutral Merchant Vessel & Spectral Ghost Ship
    this.shipwreckRig = buildShipwreckModel(this.textures);
    this.shipwreckRig.root.position.set(this.shipwreck.x, 0, this.shipwreck.z);
    this.scene.add(this.shipwreckRig.root);

    this.merchantRig = buildMerchantVesselModel(this.textures);
    this.merchantRig.root.position.set(this.merchantVessel.x, 0, this.merchantVessel.z);
    this.scene.add(this.merchantRig.root);

    this.ghostShipRig = buildGhostShipModel(this.textures);
    this.ghostShipRig.root.position.set(this.ghostShip.x, 0, this.ghostShip.z);
    this.ghostShipRig.root.visible = false;
    this.scene.add(this.ghostShipRig.root);

    // Skeleton Enemies across Skull Island, Forgotten Fortress & The Misty Island
    const spawns: {
      id: string;
      islandId: IslandId;
      x: number;
      z: number;
      archetype: 'chaser' | 'skirmisher' | 'captain';
    }[] = [
      // Skull Island
      { id: 'sk_1', islandId: 'skull_island', x: 168, z: 128, archetype: 'chaser' },
      { id: 'sk_2', islandId: 'skull_island', x: 184, z: 143, archetype: 'skirmisher' },
      { id: 'sk_3', islandId: 'skull_island', x: 171, z: 148, archetype: 'chaser' },
      // Forgotten Fortress + Skeleton Captain mini-boss
      { id: 'sk_4', islandId: 'forgotten_fortress', x: -180, z: 136, archetype: 'chaser' },
      { id: 'sk_5', islandId: 'forgotten_fortress', x: -192, z: 146, archetype: 'skirmisher' },
      { id: 'sk_boss', islandId: 'forgotten_fortress', x: -185, z: 151, archetype: 'captain' },
      // The Misty Island
      { id: 'sk_6', islandId: 'misty_island', x: 20, z: 274, archetype: 'chaser' },
      { id: 'sk_7', islandId: 'misty_island', x: 10, z: 282, archetype: 'skirmisher' },
    ];

    this.skeletons = spawns.map((s) => {
      const isCaptain = s.archetype === 'captain';
      const isSkirmisher = s.archetype === 'skirmisher';
      const rig = buildSkeleton(this.textures, isCaptain, isSkirmisher);
      const y = Math.max(1.2, getTerrainHeightAt(s.x, s.z).height);
      rig.root.position.set(s.x, y, s.z);
      this.scene.add(rig.root);
      const maxHp = isCaptain ? 170 : isSkirmisher ? 55 : 65;
      return {
        id: s.id,
        archetype: s.archetype,
        islandId: s.islandId,
        homeX: s.x,
        homeZ: s.z,
        x: s.x,
        y,
        z: s.z,
        heading: 0,
        hp: maxHp,
        maxHp,
        state: 'patrol',
        stateTimer: Math.random() * 2,
        hitFlash: 0,
        koTimer: 0,
        respawnTimer: 0,
        walkPhase: 0,
        rig,
      };
    });

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private initParticlesAndProjectiles(): void {
    // Pooled VFX InstancedMesh (180 slots, zero GC)
    const count = 180;
    const pGeo = new THREE.DodecahedronGeometry(0.32, 0);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, count);
    this.particleMesh.frustumCulled = false;
    this.scene.add(this.particleMesh);

    const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < count; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 0,
        maxAge: 1,
        size: 1,
        color: new THREE.Color(0xffffff),
      });
      this.particleMesh.setMatrixAt(i, zeroMat);
      this.particleMesh.setColorAt(i, new THREE.Color(0xffffff));
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;

    // Pooled projectiles (cannonballs with per-ammo tint & pistol/musket shot)
    const ballGeo = new THREE.SphereGeometry(0.34, 8, 8);
    for (let i = 0; i < 36; i++) {
      const ballMat = new THREE.MeshStandardMaterial({
        color: 0x1e2124,
        roughness: 0.35,
        metalness: 0.8,
      });
      const mesh = new THREE.Mesh(ballGeo, ballMat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.projectiles.push({
        active: false,
        fromPlayer: true,
        kind: 'cannon',
        ammoType: 'standard',
        gravity: 14.5,
        trailTimer: 0,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        damage: 25,
        life: 0,
        mesh,
      });
    }

    // Instanced Cannon Ballistic Trajectory Arc Preview (16 glowing dots shown when manning a cannon)
    const arcGeo = new THREE.SphereGeometry(0.24, 8, 6);
    const arcMat = new THREE.MeshBasicMaterial({
      color: 0xffe07a,
      transparent: true,
      opacity: 0.78,
    });
    this.trajectoryMesh = new THREE.InstancedMesh(arcGeo, arcMat, 16);
    this.trajectoryMesh.frustumCulled = false;
    this.trajectoryMesh.visible = false;
    this.scene.add(this.trajectoryMesh);
  }

  private spawnBurst(
    x: number,
    y: number,
    z: number,
    count: number,
    colorHex: number,
    speed: number,
    size = 1.0,
    maxAge = 0.65,
  ): void {
    const scaledCount = scaleParticleBurstCount(count, this.gameSettings.graphicsPreset);
    for (let i = 0; i < scaledCount; i++) {
      const slot = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % this.particles.length;
      slot.active = true;
      slot.x = x + (Math.random() - 0.5) * 0.6;
      slot.y = y + (Math.random() - 0.5) * 0.4;
      slot.z = z + (Math.random() - 0.5) * 0.6;
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.45 + Math.random() * 0.75);
      slot.vx = Math.cos(a) * spd;
      slot.vy = speed * (0.4 + Math.random() * 0.9);
      slot.vz = Math.sin(a) * spd;
      slot.age = 0;
      slot.maxAge = maxAge * (0.7 + Math.random() * 0.6);
      slot.size = size * (0.65 + Math.random() * 0.65);
      slot.color.setHex(colorHex);
    }
  }

  private fireProjectile(
    fromPlayer: boolean,
    kind: 'cannon' | 'pistol' | 'musket',
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    damage: number,
    ammoType: CannonAmmoType = 'standard',
    gravity = 14.5,
  ): void {
    const slot = this.projectiles.find((p) => !p.active);
    if (!slot) return;
    slot.active = true;
    slot.fromPlayer = fromPlayer;
    slot.kind = kind;
    slot.ammoType = ammoType;
    slot.gravity = gravity;
    slot.trailTimer = 0;
    slot.x = x;
    slot.y = y;
    slot.z = z;
    slot.vx = vx;
    slot.vy = vy;
    slot.vz = vz;
    slot.damage = damage;
    slot.life = kind === 'cannon' ? 5.2 : 1.5;

    const mat = slot.mesh.material as THREE.MeshStandardMaterial;
    if (kind === 'cannon') {
      if (ammoType === 'chain') {
        mat.color.setHex(0x6bd4f5);
        mat.emissive.setHex(0x1f6b8a);
        mat.emissiveIntensity = 0.55;
        slot.mesh.scale.set(1.35, 0.85, 1.35);
      } else if (ammoType === 'incendiary') {
        mat.color.setHex(0xff7722);
        mat.emissive.setHex(0xff4400);
        mat.emissiveIntensity = 1.45;
        slot.mesh.scale.setScalar(1.18);
      } else if (ammoType === 'heavy') {
        mat.color.setHex(0x28262b);
        mat.emissive.setHex(0x885c18);
        mat.emissiveIntensity = 0.45;
        slot.mesh.scale.setScalar(1.42);
      } else {
        mat.color.setHex(0x1e2124);
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
        slot.mesh.scale.setScalar(1.05);
      }
    } else {
      mat.color.setHex(0xffe082);
      mat.emissive.setHex(0xffaa33);
      mat.emissiveIntensity = 0.8;
      slot.mesh.scale.setScalar(0.35);
    }

    slot.mesh.position.set(x, y, z);
    slot.mesh.visible = true;
  }

  private spawnFloatingLoot(x: number, z: number, tier: TreasureTier): void {
    const g = new THREE.Group();
    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 1.0, 1.1),
      new THREE.MeshStandardMaterial({
        color: tier === 'legendary_artifact' ? 0x3b2466 : 0xb88625,
        roughness: 0.4,
        metalness: 0.45,
      }),
    );
    const beacon = new THREE.Mesh(
      new THREE.ConeGeometry(0.55, 2.8, 6),
      new THREE.MeshBasicMaterial({
        color: 0xffe27a,
        transparent: true,
        opacity: 0.55,
      }),
    );
    beacon.position.y = 2.0;
    g.add(crate, beacon);
    g.position.set(x, 0.3, z);
    this.scene.add(g);
    this.floatingLoots.push({
      id: `loot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      tier,
      x,
      z,
      mesh: g,
      collected: false,
    });
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);

    const dom = this.renderer.domElement;
    dom.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('mousemove', this.onMouseMove);
    dom.addEventListener('contextmenu', this.onContextMenu);
    dom.addEventListener('webglcontextlost', this.onContextLost);
    dom.addEventListener('webglcontextrestored', this.onContextRestored);
  }

  private onContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
    this.callbacks.onWebGlError?.('WebGL graphics context was interrupted. Waiting for recovery or reload.');
  };

  private onContextRestored = (): void => {
    this.contextLost = false;
    this.callbacks.onWebGlError?.(null);
    this.applyGameSettings(this.gameSettings);
    this.renderer.render(this.scene, this.camera);
  };

  private onResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.render(this.scene, this.camera);
  };

  private onWindowBlur = (): void => {
    this.keysHeld.clear();
    this.keysJustPressed.clear();
    this.mouseRightHeld = false;
    this.isRightDragging = false;
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.onWindowBlur();
    }
  };

  private onPointerLockChange = (): void => {
    this.isPointerLocked = document.pointerLockElement === this.renderer.domElement;
  };

  private onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  public setUiOverlayOpen(open: boolean): void {
    this.uiOverlayOpen = open;
    if (open) {
      this.keysHeld.clear();
      this.keysJustPressed.clear();
      this.mouseRightHeld = false;
      this.isRightDragging = false;
      if (this.spyglassActive) {
        this.spyglassActive = false;
        this.emitHudSnapshot();
      }
      this.exitPointerLock();
    }
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;

    // V9 Cutscene Skip (always skippable via Space or Escape)
    if (this.activeCutscene && (code === 'Space' || code === 'Escape')) {
      e.preventDefault();
      this.skipCutscene(false);
      return;
    }

    // Escape closes active in-game modals first before pausing the game
    if (code === 'Escape') {
      if (this.mode === 'playing' && this.uiOverlayOpen) {
        this.callbacks.onOpenOverlay(null);
        return;
      }
      if (this.mode === 'playing') {
        this.pauseGame();
      } else if (this.mode === 'paused') {
        this.resumeGame();
      }
      return;
    }

    // Note: KeyP is exclusively handled by App.tsx for Shared Ocean Online Lobby/HUD
    // so pressing [P] never collides with Escape Pause.

    if (this.mode !== 'playing') return;

    // Allow overlay toggle hotkeys even while a modal is open, but isolate all gameplay keys
    if (code === 'KeyM') {
      this.exitPointerLock();
      this.callbacks.onOpenOverlay('map');
      return;
    }
    if (code === 'KeyI' || code === 'Tab') {
      e.preventDefault();
      this.exitPointerLock();
      this.callbacks.onOpenOverlay('inventory');
      return;
    }
    if (code === 'KeyJ') {
      this.exitPointerLock();
      this.callbacks.onOpenOverlay('quests');
      return;
    }
    if (code === 'KeyL') {
      this.exitPointerLock();
      this.audio.playLogbookPage();
      this.callbacks.onOpenOverlay('logbook');
      return;
    }
    if (code === 'KeyN') {
      this.exitPointerLock();
      this.audio.playLogbookPage();
      this.callbacks.onOpenOverlay('society');
      return;
    }
    if (code === 'KeyK') {
      this.exitPointerLock();
      this.audio.playUiClick();
      this.callbacks.onOpenOverlay('crew');
      return;
    }
    if (code === 'KeyO') {
      this.exitPointerLock();
      this.audio.playLogbookPage();
      this.callbacks.onOpenOverlay('campaign');
      return;
    }
    if (code === 'KeyU') {
      this.exitPointerLock();
      this.audio.playLogbookPage();
      this.callbacks.onOpenOverlay('living_world');
      return;
    }
    if (code === 'KeyY') {
      this.exitPointerLock();
      this.audio.playLogbookPage();
      this.callbacks.onOpenOverlay('endgame');
      return;
    }
    if (code === 'KeyT') {
      this.exitPointerLock();
      this.audio.playLogbookPage();
      this.callbacks.onOpenOverlay('fleet');
      return;
    }
    if (code === 'KeyB') {
      // Context-aware [B]: bail bilge seawater if aboard a flooded ship; otherwise toggle Abyss Journal
      if (!this.uiOverlayOpen && !this.activeCutscene && this.aboardShip && (this.ship.waterLevel > 1 || this.ship.leaks.length > 0)) {
        this.startDamageControl('bail');
        return;
      }
      this.exitPointerLock();
      this.audio.playLogbookPage();
      this.callbacks.onOpenOverlay('abyss');
      return;
    }
    if (code === 'Digit7') {
      this.exitPointerLock();
      this.audio.playLogbookPage();
      this.callbacks.onOpenOverlay('seven_seas');
      return;
    }
    if (code === 'Digit9') {
      this.exitPointerLock();
      this.audio.playLogbookPage();
      this.callbacks.onOpenOverlay('veil');
      return;
    }
    if (code === 'KeyX' && !this.uiOverlayOpen && !this.activeCutscene) {
      // Context-aware [X]: douse deck fire if aboard a burning ship; otherwise trigger Abyss Sonar Ping
      if (this.aboardShip && this.ship.fireLevel > 0.5) {
        this.startDamageControl('fire');
        return;
      }
      this.triggerAbyssSonarAction();
      return;
    }

    if (this.uiOverlayOpen || this.activeCutscene) return;

    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault();
    }
    if (!this.keysHeld.has(code)) {
      this.keysJustPressed.add(code);
    }
    this.keysHeld.add(code);

    if (this.controlMode === 'cannon') {
      if (code === 'Digit1') {
        this.selectAmmoAction('standard');
        return;
      } else if (code === 'Digit2') {
        this.selectAmmoAction('chain');
        return;
      } else if (code === 'Digit3') {
        this.selectAmmoAction('incendiary');
        return;
      } else if (code === 'Digit4') {
        this.selectAmmoAction('heavy');
        return;
      } else if (code === 'KeyQ') {
        const curIdx = CANNON_AMMO_ORDER.indexOf(this.progression.selectedAmmo);
        const nextAmmo = CANNON_AMMO_ORDER[(curIdx + 1) % CANNON_AMMO_ORDER.length];
        this.selectAmmoAction(nextAmmo);
        return;
      }
    } else {
      if (code === 'Digit1') {
        this.equippedWeapon = 'cutlass';
        this.audio.playUiClick();
      } else if (code === 'Digit2') {
        this.equippedWeapon = 'pistol';
        this.audio.playUiClick();
      }
    }

    if (code === 'KeyF') {
      this.lanternOn = !this.lanternOn;
      this.audio.playUiClick();
    } else if (code === 'KeyR') {
      this.handleReload();
    } else if (code === 'KeyV') {
      this.handleConsumeProvision();
    } else if (code === 'KeyZ' && this.controlMode !== 'cannon') {
      this.spyglassActive = !this.spyglassActive;
      if (this.spyglassActive) this.activeStationRole = 'navigator';
      this.audio.playSpyglass();
      this.emitHudSnapshot();
    } else if (code === 'KeyB' && this.aboardShip) {
      this.startDamageControl('bail');
    } else if (code === 'KeyH' && this.aboardShip) {
      this.startDamageControl('hull');
    } else if (code === 'KeyX' && this.aboardShip) {
      this.startDamageControl('fire');
    } else if (code === 'KeyG' && this.aboardShip) {
      if (this.canBoardTargetId && !this.boardingTargetId) {
        this.startBoardingWarship(this.canBoardTargetId);
      } else {
        this.ringShipBell();
      }
    } else if (code === 'F1') {
      e.preventDefault();
      this.setStationRoleAction('captain');
    } else if (code === 'F2') {
      e.preventDefault();
      this.setStationRoleAction('gunner');
    } else if (code === 'F3') {
      e.preventDefault();
      this.setStationRoleAction('repair_crew');
    } else if (code === 'F4') {
      e.preventDefault();
      this.setStationRoleAction('navigator');
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keysHeld.delete(e.code);
    // Variable jump cut when releasing Space early while ascending
    if (e.code === 'Space' && this.controlMode === 'foot' && this.playerVy > 2.0) {
      this.playerVy *= 0.5;
    }
  };

  private onMouseDown = (e: MouseEvent): void => {
    if (this.mode !== 'playing' || this.uiOverlayOpen) return;
    this.audio.unlock();

    if (e.button === 0) {
      this.mouseJustClicked = true;
      // Gently request pointer lock on canvas click for smooth 3D look if not in a modal
      if (!this.isPointerLocked && document.activeElement === document.body) {
        try {
          this.renderer.domElement.requestPointerLock?.();
        } catch {
          // Headless or browser-blocked pointer lock gracefully falls back
        }
      }
    } else if (e.button === 2) {
      this.mouseRightHeld = true;
      this.isRightDragging = true;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
    }
  };

  private onMouseUp = (e: MouseEvent): void => {
    if (e.button === 2) {
      this.mouseRightHeld = false;
      this.isRightDragging = false;
    }
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (this.mode !== 'playing' || this.uiOverlayOpen) return;
    let dx = 0;
    let dy = 0;
    if (this.isPointerLocked) {
      dx = e.movementX;
      dy = e.movementY;
    } else if (this.isRightDragging) {
      dx = e.clientX - this.lastMouseX;
      dy = e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
    } else {
      return;
    }

    const sens = this.gameSettings.mouseSensitivity;
    const ySign = this.gameSettings.invertY ? -1 : 1;
    if (this.controlMode === 'cannon') {
      this.cannonAimYaw = THREE.MathUtils.clamp(this.cannonAimYaw - dx * 0.0032 * sens, -0.65, 0.65);
      this.cannonAimPitch = THREE.MathUtils.clamp(this.cannonAimPitch - dy * 0.0028 * sens * ySign, -0.05, 0.45);
    } else {
      const lookScale = (this.spyglassActive ? 0.42 : 1.0) * sens;
      this.camYaw -= dx * 0.0036 * lookScale;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0028 * lookScale * ySign, -0.18, 0.82);
      if (this.controlMode === 'helm') {
        this.helmMouseOrbitTimer = 3.0;
      }
    }
  };

  private exitPointerLock(): void {
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    } catch {
      // Ignore
    }
  }

  // --- PUBLIC GAME LIFECYCLE & UI ACTION API ---

  public startGame(): void {
    this.audio.unlock();
    this.audio.setGamePaused(false);
    this.audio.playUiClick();
    this.mode = 'playing';
    document.body.dataset.state = 'playing';
    this.keysHeld.clear();
    this.keysJustPressed.clear();
    this.callbacks.onModeChange('playing');
    this.emitHudSnapshot();
  }

  public pauseGame(): void {
    if (this.mode !== 'playing') return;
    this.mode = 'paused';
    document.body.dataset.state = 'paused';
    this.audio.setGamePaused(true);
    this.exitPointerLock();
    this.keysHeld.clear();
    this.callbacks.onModeChange('paused');
    this.emitHudSnapshot();
  }

  public resumeGame(): void {
    if (this.mode !== 'paused') return;
    this.mode = 'playing';
    document.body.dataset.state = 'playing';
    this.audio.setGamePaused(false);
    this.keysHeld.clear();
    this.callbacks.onModeChange('playing');
    this.emitHudSnapshot();
  }

  public returnToTitle(): void {
    if (this.mpClient) {
      this.leaveMultiplayerSession();
    }
    this.mode = 'title';
    document.body.dataset.state = 'title';
    this.audio.setGamePaused(true);
    this.exitPointerLock();
    this.keysHeld.clear();
    this.callbacks.onOpenOverlay(null);
    this.callbacks.onModeChange('title');
    this.emitHudSnapshot();
  }

  // --- V7 SHARED OCEAN MULTIPLAYER ENGINE BRIDGE ---

  public isInMultiplayerSession(): boolean {
    return this.mpClient !== null;
  }

  public enterMultiplayerSession(
    client: MultiplayerClient,
    snapshot: SessionSnapshotPayload,
  ): void {
    if (!this.mpSceneSync) {
      this.mpSceneSync = new MultiplayerSceneSync(this.scene, this.textures);
    }
    if (!this.mpSavedSinglePlayerSnapshot) {
      this.mpSavedSinglePlayerSnapshot = serializeSaveData(this.progression, this.ship);
    }
    this.mpClient = client;
    this.mpSelfPlayerId = snapshot.selfPlayerId;
    this.mpMoveSeq = 1;
    this.mpMoveAccum = 0;
    this.mpControlAccum = 0;

    this.applyMultiplayerProfile(snapshot.profile);
    const selfNet = snapshot.players.find((p) => p.playerId === snapshot.selfPlayerId);
    if (selfNet) {
      this.playerX = selfNet.x;
      this.playerY = selfNet.y;
      this.playerZ = selfNet.z;
      this.playerHeading = selfNet.heading;
      this.aboardShip = Boolean(selfNet.aboardShipId);
      this.controlMode = 'foot';
      this.mpActiveCrewId = selfNet.crewId;
    }

    const myCrew = snapshot.crews.find((c) => c.crewId === this.mpActiveCrewId);
    this.mpActiveShipId = myCrew?.shipId ?? null;
    const myShip = snapshot.ships.find((s) => s.shipId === this.mpActiveShipId);
    if (myShip) {
      this.reconcileOwnShipFromServer(myShip, true);
    }

    // Sync already-claimed shared ocean treasures so dug chests stay unique
    for (const spot of this.world.treasureSpots) {
      const netSpot = snapshot.treasures.find((t) => t.spotId === spot.config.id);
      if (netSpot?.claimedByPlayerId) {
        spot.dug = true;
        spot.collected = true;
        spot.markerGroup.visible = false;
        spot.chestRig.root.visible = false;
      }
    }

    this.mpSceneSync.syncEntities(
      snapshot.selfPlayerId,
      this.mpActiveCrewId,
      this.mpActiveShipId,
      snapshot.players,
      snapshot.ships,
    );

    this.wind.angle = snapshot.windAngle;
    this.weather = snapshot.weather;
    this.timeOfDay = snapshot.timeOfDay;
    this.startGame();
    this.notify(
      `Entered ${snapshot.session.name}`,
      `${snapshot.players.filter((p) => p.connected).length} Captain(s) connected · Press [P] for Crew & Chat`,
      'gold',
    );
  }

  public leaveMultiplayerSession(): void {
    this.mpClient = null;
    this.mpSelfPlayerId = null;
    this.mpActiveShipId = null;
    this.mpActiveCrewId = null;
    this.mpSceneSync?.clearAll();

    // Restore local single-player voyage state seamlessly
    if (this.mpSavedSinglePlayerSnapshot) {
      const parsed = parseSaveData(this.mpSavedSinglePlayerSnapshot);
      if (parsed) {
        this.progression = parsed.progression;
        this.ship.x = parsed.shipPos.x;
        this.ship.z = parsed.shipPos.z;
        this.ship.heading = parsed.shipPos.heading;
        this.ship.hull = parsed.shipPos.hull;
      }
      this.mpSavedSinglePlayerSnapshot = null;
    }
    this.controlMode = 'foot';
    this.aboardShip = false;
    this.emitHudSnapshot();
  }

  public applyMultiplayerDelta(delta: WorldDeltaPayload): void {
    if (!this.mpClient || !this.mpSelfPlayerId) return;
    this.wind.angle = delta.windAngle;
    this.weather = delta.weather;
    this.timeOfDay = delta.timeOfDay;

    const selfNet = delta.players.find((p) => p.playerId === this.mpSelfPlayerId);
    if (selfNet) {
      this.mpActiveCrewId = selfNet.crewId;
      this.playerHp = Math.min(this.playerMaxHp, Math.max(0, selfNet.hp));
      // Smoothly pull local captain onto authoritative position if server corrected/teleported (e.g. boarding/crew join)
      if (Math.hypot(selfNet.x - this.playerX, selfNet.z - this.playerZ) > 22) {
        this.playerX = selfNet.x;
        this.playerY = selfNet.y;
        this.playerZ = selfNet.z;
        this.aboardShip = Boolean(selfNet.aboardShipId);
      }
    }

    const myCrew = delta.crews.find((c) => c.crewId === this.mpActiveCrewId);
    this.mpActiveShipId = myCrew?.shipId ?? null;
    const myShip = delta.ships.find((s) => s.shipId === this.mpActiveShipId);
    if (myShip) {
      this.reconcileOwnShipFromServer(myShip, false);
    }

    this.mpSceneSync?.syncEntities(
      this.mpSelfPlayerId,
      this.mpActiveCrewId,
      this.mpActiveShipId,
      delta.players,
      delta.ships,
    );
  }

  public applyMultiplayerProfile(profile: PlayerAccountProfile): void {
    this.progression.gold = profile.gold;
    this.progression.xp = profile.xp;
    this.progression.level = profile.level;
    this.progression.planks = profile.planks;
    this.progression.cannonballs = profile.cannonballs;
    this.progression.chainShot = profile.chainShot;
    this.progression.incendiaryShot = profile.incendiaryShot;
    this.progression.heavyShot = profile.heavyShot;
    this.progression.provisions = profile.provisions;
    this.progression.society.profile.captainName = profile.captainName;
    this.emitHudSnapshot();
  }

  public handleMultiplayerProjectile(proj: NetProjectileEvent): void {
    this.audio.playCannonFire();
    this.spawnBurst(proj.originX, proj.originY, proj.originZ, 12, 0xffd08a, 5.2, 0.55, 0.45);
    this.fireProjectile(
      false,
      'cannon',
      proj.originX,
      proj.originY,
      proj.originZ,
      proj.vx,
      proj.vy,
      proj.vz,
      0, // Server is authoritative for PvP damage; client renders visual trajectory only
      proj.ammoType,
      14.5,
    );
  }

  public handleMultiplayerCombatHit(hit: NetCombatHitEvent): void {
    this.audio.playWoodSplinter();
    this.spawnBurst(hit.x, hit.y, hit.z, 18, 0xff8a3d, 7.0, 0.8, 0.65);
    const isSelfHit =
      hit.targetId === this.mpSelfPlayerId || hit.targetId === this.mpActiveShipId;
    this.pushDamageFeedback(hit.damage, isSelfHit ? 'Hull Hit' : 'Direct Hit', hit.damage >= 30, isSelfHit);
  }

  public handleMultiplayerTreasureClaimed(ev: {
    spotId: string;
    claimedByPlayerId: string;
    claimedByName: string;
    goldAwarded: number;
    crewBonusEach: number;
  }): void {
    const spot = this.world.treasureSpots.find((s) => s.config.id === ev.spotId);
    if (spot) {
      spot.dug = true;
      spot.collected = true;
      spot.markerGroup.visible = false;
      spot.chestRig.root.visible = false;
      this.spawnBurst(spot.config.x, spot.groundY + 1.0, spot.config.z, 22, 0xffe066, 6.2, 0.8, 0.8);
    }
    this.audio.playTreasureFanfare();
    const isSelf = ev.claimedByPlayerId === this.mpSelfPlayerId;
    this.notify(
      isSelf ? `Claimed Treasure (+${ev.goldAwarded}g)!` : `${ev.claimedByName} Claimed Treasure`,
      isSelf
        ? `Server verified unique chest! Crew share: +${ev.crewBonusEach}g each.`
        : 'Treasure spot is now permanently claimed in this ocean.',
      'gold',
    );
  }

  private reconcileOwnShipFromServer(myShip: {
    x: number;
    z: number;
    heading: number;
    speed: number;
    sailDeployment: number;
    anchorDropped: boolean;
    hull: number;
    maxHull: number;
    leaks: number;
    waterLevel: number;
    fireLevel: number;
    sailIntegrity: number;
  }, snap: boolean): void {
    const dist = Math.hypot(myShip.x - this.ship.x, myShip.z - this.ship.z);
    if (snap || dist > 24) {
      this.ship.x = myShip.x;
      this.ship.z = myShip.z;
      this.ship.heading = myShip.heading;
    } else {
      this.ship.x += (myShip.x - this.ship.x) * 0.35;
      this.ship.z += (myShip.z - this.ship.z) * 0.35;
      let diff = myShip.heading - this.ship.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.ship.heading += diff * 0.35;
    }
    this.ship.speed = myShip.speed;
    this.ship.sailDeployment = myShip.sailDeployment;
    this.ship.anchorDropped = myShip.anchorDropped;
    this.ship.hull = myShip.hull;
    this.ship.maxHull = myShip.maxHull;
    this.ship.waterLevel = myShip.waterLevel;
    this.ship.fireLevel = myShip.fireLevel;
    this.ship.sailIntegrity = myShip.sailIntegrity;
    for (let i = 0; i < this.ship.leaks.length; i++) {
      this.ship.leaks[i].active = i < myShip.leaks;
    }
  }

  private stepMultiplayerSync(dt: number, steerInput: number, sailInput: number): void {
    if (!this.mpClient) return;
    const stormFactor = getWeatherStormFactor(this.weather);
    this.mpSceneSync?.update(dt, this.elapsed, stormFactor);

    // 1. Throttled 15Hz local captain position broadcast
    this.mpMoveAccum += dt;
    if (this.mpMoveAccum >= 1 / 15) {
      this.mpMoveAccum = 0;
      const isMoving =
        this.keysHeld.has('KeyW') ||
        this.keysHeld.has('KeyA') ||
        this.keysHeld.has('KeyS') ||
        this.keysHeld.has('KeyD');
      const anim: PlayerAnimState =
        this.controlMode === 'helm'
          ? 'helm'
          : this.controlMode === 'cannon'
            ? 'cannon'
            : this.attackTimer > 0
              ? 'attack'
              : this.isDiving
                ? 'dive'
                : this.inWater
                  ? 'swim'
                  : isMoving
                    ? this.keysHeld.has('ShiftLeft') || this.keysHeld.has('ShiftRight')
                      ? 'sprint'
                      : 'walk'
                    : 'idle';
      this.mpClient.send({
        type: 'player:move',
        x: this.playerX,
        y: this.playerY,
        z: this.playerZ,
        heading: this.playerHeading,
        anim,
        aboardShipId: this.aboardShip ? this.mpActiveShipId : null,
        seq: this.mpMoveSeq++,
      });
    }

    // 2. Forward helm steering & sail inputs to authoritative server when manning the wheel
    if (this.controlMode === 'helm' && this.mpActiveShipId) {
      this.mpControlAccum += dt;
      if (this.mpControlAccum >= 0.08 && (steerInput !== 0 || sailInput !== 0)) {
        this.mpControlAccum = 0;
        this.mpClient.send({
          type: 'ship:control_input',
          shipId: this.mpActiveShipId,
          steerInput,
          sailDelta: sailInput !== 0 ? sailInput * 0.14 : undefined,
        });
      }
    }
  }

  public respawnAtHarbor(silent = false): void {
    this.endBoardingCombat(false);
    this.repairKind = null;
    this.repairTimer = 0;
    this.playerHp = this.playerMaxHp;
    this.playerStamina = 100;
    this.controlMode = 'foot';
    this.aboardShip = false;
    this.activeCannonSide = null;
    this.playerX = 2.0;
    this.playerY = 2.15;
    this.playerZ = 18.2;
    this.playerVy = 0;
    this.playerHeading = 0.65;
    this.camYaw = 0.62;
    this.camPitch = 0.28;

    this.ship = createInitialShipState(this.progression.upgrades);
    this.shipRig.root.position.set(this.ship.x, this.ship.y, this.ship.z);
    this.shipRig.root.rotation.set(0, this.ship.heading, 0);

    if (this.mode === 'gameover') {
      this.mode = 'playing';
      document.body.dataset.state = 'playing';
      this.callbacks.onModeChange('playing');
    }
    if (!silent) {
      this.notify('Returned to Tortuga Harbor', 'The Seafarer has been repaired and re-moored.', 'info');
    }
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public setWeather(w: WeatherKind): void {
    this.weather = w;
    this.weatherTimer = 70;
    this.wind.strength = w === 'storm' ? 1.55 : w === 'rain' ? 1.25 : w === 'foggy' ? 0.85 : 1.1;
    this.emitHudSnapshot();
  }

  public setTimeOfDay(hours: number): void {
    this.timeOfDay = ((hours % 24) + 24) % 24;
    this.updateEnvironment(0.001);
    this.emitHudSnapshot();
  }

  public ringShipBell(): void {
    this.bellSwingTimer = 1.4;
    this.audio.playShipBell();
    this.notify('Ship Bell Rung', 'Clear brass chimes echo across the waves.', 'info');
  }

  private pushDamageFeedback(
    amount: number,
    label: string,
    critical = false,
    isPlayerHit = false,
    isHeal = false,
  ): void {
    this.lastDamageFeedback = {
      id: this.damageFeedbackId++,
      amount: Math.round(amount),
      label,
      critical,
      isPlayerHit,
      isHeal,
    };
    this.damageFeedbackTimer = 1.15;
  }

  private handleConsumeProvision(): void {
    const res = consumeProvision(this.progression, this.playerHp, this.playerMaxHp);
    if (res.healed) {
      this.playerHp = res.newHp;
      this.audio.playHeal();
      this.spawnBurst(this.playerX, this.playerY + 1.3, this.playerZ, 12, 0x62e8a4, 3.2, 0.3, 0.65);
      this.pushDamageFeedback(res.amount, 'Grog Provisions', false, false, true);
      this.notify('Provisions Consumed', res.message, 'info');
      this.saveProgress();
      this.emitHudSnapshot();
    } else {
      this.notify('Provisions', res.message, 'info');
    }
  }

  public updateAudioSettings(partial: Partial<AudioSettings>): void {
    this.audio.unlock();
    this.gameSettings = {
      ...this.gameSettings,
      audio: { ...this.gameSettings.audio, ...partial },
    };
    this.audio.updateSettings(this.gameSettings.audio);
  }

  public applyGameSettings(settings: GameSettings): void {
    this.gameSettings = {
      ...settings,
      audio: { ...settings.audio },
    };
    playtestMetrics.setEnabled(this.gameSettings.playtestMetricsEnabled);
    this.audio.updateSettings(this.gameSettings.audio);

    const spec = GRAPHICS_PRESET_SPECS[settings.graphicsPreset] ?? GRAPHICS_PRESET_SPECS.high;
    if (this.renderer) {
      const targetRatio = this.isSoftwareGl
        ? 1
        : Math.min(window.devicePixelRatio || 1, spec.pixelRatioCap);
      this.renderer.setPixelRatio(targetRatio);

      const enableShadows = !this.isSoftwareGl && spec.shadowMapEnabled;
      this.renderer.shadowMap.enabled = enableShadows;
      if (this.sunLight) {
        this.sunLight.castShadow = enableShadows;
        if (
          this.sunLight.shadow.mapSize.width !== spec.shadowMapSize ||
          this.sunLight.shadow.mapSize.height !== spec.shadowMapSize
        ) {
          this.sunLight.shadow.mapSize.set(spec.shadowMapSize, spec.shadowMapSize);
          if (this.sunLight.shadow.map) {
            this.sunLight.shadow.map.dispose();
            this.sunLight.shadow.map = null;
          }
        }
      }
      this.renderer.shadowMap.needsUpdate = true;
    }

    if (this.camera && this.camera.far !== spec.cameraFar) {
      this.camera.far = spec.cameraFar;
      this.camera.updateProjectionMatrix();
    }

    if (this.world?.oceanUniforms?.uRippleDetail) {
      this.world.oceanUniforms.uRippleDetail.value = spec.waterRippleDetail;
    }
  }

  public manualSaveVoyage(): boolean {
    const res = this.saveProgress();
    if (res.ok) {
      this.audio.playUiClick();
      this.notify('Voyage Saved', 'Your gold, vessel, crew, and discoveries are safely logged with rolling backup.', 'info');
      return true;
    }
    this.notify('Save Failed', res.error ?? 'Browser storage is unavailable in this session.', 'danger');
    return false;
  }

  public sellAllTreasureAction(): { soldCount: number; goldEarned: number } {
    const res = sellAllTreasures(this.progression);
    if (res.soldCount > 0) {
      this.audio.playCoinClink();
      this.notify(
        `Sold ${res.soldCount} Treasure${res.soldCount > 1 ? 's' : ''}`,
        `+${res.goldEarned} Gold · +${res.xpEarned} XP`,
        'gold',
      );
      if (res.leveledUp) {
        this.notify(
          `Rank Up: ${this.progression.rankTitle}!`,
          `Reached Level ${this.progression.level}`,
          'quest',
        );
      }
      this.onboardingSoldOrUpgraded = true;
      this.evaluateOnboardingProgress();
      this.saveProgress();
      this.emitHudSnapshot();
    }
    return { soldCount: res.soldCount, goldEarned: res.goldEarned };
  }

  public buyOrEquipUpgradeAction(upgradeId: string): { ok: boolean; message: string } {
    const res = purchaseOrEquipUpgrade(this.progression, upgradeId);
    if (res.ok) {
      this.audio.playCoinClink();
      applyUpgradesToShipRig(this.shipRig, this.textures, this.progression.upgrades);
      applyOutfitToPirateRig(this.playerRig, this.progression.upgrades.outfit);
      const stats = getUpgradeStats(this.progression.upgrades, this.progression);
      this.ship.maxHull = stats.maxHull;
      this.ship.hull = stats.maxHull;
      this.notify(res.purchased ? 'Ship Upgraded' : 'Cosmetic Equipped', res.message, 'gold');
      if (res.purchased) {
        this.onboardingSoldOrUpgraded = true;
        this.evaluateOnboardingProgress();
      }
      this.saveProgress();
      this.emitHudSnapshot();
    } else {
      this.notify('Cannot Upgrade', res.message, 'danger');
    }
    return res;
  }

  public buySuppliesAction(kind: 'planks' | 'cannonballs' | 'pistol_ammo' | 'repair_hull' | 'provisions'): void {
    const costs = { planks: 35, cannonballs: 45, pistol_ammo: 30, repair_hull: 40, provisions: 25 };
    const cost = costs[kind];
    if (kind === 'provisions' && this.progression.provisions >= 6) {
      this.notify('Satchel Full', 'You already carry the maximum of 6 Grog Provisions.', 'info');
      return;
    }
    if (this.progression.gold < cost) {
      this.notify('Not Enough Gold', `Requires ${cost} gold.`, 'danger');
      return;
    }
    this.progression.gold -= cost;
    if (kind === 'planks') {
      this.progression.planks += 6;
      this.notify('Bought Timber Planks', '+6 Planks added to inventory.', 'gold');
    } else if (kind === 'cannonballs') {
      this.progression.cannonballs += 16;
      this.notify('Bought Cannonballs', '+16 Cannonballs stowed.', 'gold');
    } else if (kind === 'pistol_ammo') {
      this.progression.pistolAmmo += 12;
      this.notify('Bought Pistol Shot', '+12 Flintlock rounds.', 'gold');
    } else if (kind === 'provisions') {
      this.progression.provisions = Math.min(6, this.progression.provisions + 3);
      this.notify('Bought Grog Provisions', 'Restocked hearty provisions (+3, press V to heal).', 'gold');
    } else {
      this.ship.hull = this.ship.maxHull;
      this.ship.waterLevel = 0;
      this.ship.sailIntegrity = 100;
      this.ship.fireLevel = 0;
      this.ship.crewReadiness = 100;
      this.ship.leaks.forEach((l) => (l.active = false));
      this.notify('Ship Fully Repaired', 'Hull, sails, and deck timbers restored to 100%.', 'gold');
    }
    this.audio.playCoinClink();
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public selectAmmoAction(ammo: CannonAmmoType): void {
    this.progression.selectedAmmo = ammo;
    this.audio.playUiClick();
    this.emitHudSnapshot();
  }

  public setStationRoleAction(role: ShipStationRole): void {
    this.activeStationRole = role;
    this.audio.playUiClick();
    const meta = STATION_ROLE_META[role];
    this.notify(`Station Role: ${meta.label}`, meta.bonusText, 'info');
    this.emitHudSnapshot();
  }

  public buyOrSwitchShipClassAction(shipClass: ShipClassId): { ok: boolean; message: string } {
    const res = purchaseOrSwitchShipClass(this.progression, shipClass);
    if (res.ok) {
      this.audio.playTreasureFanfare();
      applyUpgradesToShipRig(this.shipRig, this.textures, this.progression.upgrades);
      const stats = getUpgradeStats(this.progression.upgrades, this.progression);
      this.ship.maxHull = stats.maxHull;
      this.ship.hull = stats.maxHull;
      this.ship.sailIntegrity = 100;
      this.ship.fireLevel = 0;
      if (shipClass === 'wayfarer' || shipClass === 'iron_tide' || shipClass === 'meridian') {
        unlockAchievement(this.progression, 'legendary_fleet_captain');
      }
      this.notify(res.purchased ? 'New Warship Commissioned!' : 'Active Vessel Changed', res.message, 'gold');
      this.saveProgress();
      this.emitHudSnapshot();
    } else {
      this.notify('Shipyard Notice', res.message, 'danger');
    }
    return { ok: res.ok, message: res.message };
  }

  public buyOrdnanceAction(ammo: CannonAmmoType, discounted = false): void {
    const spec = CANNON_AMMO_SPECS[ammo];
    const cost = discounted ? Math.round(spec.shopPackCost * 0.85) : spec.shopPackCost;
    if (this.progression.gold < cost) {
      this.notify('Not Enough Gold', `Requires ${cost} gold for ${spec.name}.`, 'danger');
      return;
    }
    this.progression.gold -= cost;
    addAmmoStock(this.progression, ammo, spec.shopPackCount);
    this.audio.playCoinClink();
    this.notify(
      `Stowed ${spec.name}`,
      `+${spec.shopPackCount} rounds (${spec.roleHint}) added to powder magazine.`,
      'gold',
    );
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public buyTreasureMapAction(mapId: string): { ok: boolean; message: string } {
    const res = purchaseTreasureMap(this.progression, mapId);
    if (res.ok) {
      this.audio.playCoinClink();
      this.notify('New Treasure Map', res.message, 'discovery');
      this.saveProgress();
      this.emitHudSnapshot();
    } else {
      this.notify('Chart Unavailable', res.message, 'danger');
    }
    return res;
  }

  public setActiveQuestAction(questId: string): void {
    const qState = this.progression.quests[questId];
    if (qState) {
      qState.accepted = true;
      this.progression.activeQuestId = questId;
      if (questId === 'quest_merchant_delivery' && !qState.completed && !this.progression.deliveryCargoActive) {
        this.progression.deliveryCargoActive = true;
        this.notify(
          'Sealed Trade Cargo Loaded',
          'Sail out and hail The Golden Nautilus to complete your courier contract.',
          'quest',
        );
      }
      this.audio.playUiClick();
      this.saveProgress();
      this.emitHudSnapshot();
    }
  }

  public sellAtMerchantVesselAction(): { soldCount: number; goldEarned: number } {
    const res = sellTreasuresAtSea(this.progression);
    if (res.soldCount > 0) {
      this.audio.playCoinClink();
      this.notify(
        `Traded ${res.soldCount} Chest${res.soldCount > 1 ? 's' : ''} at Sea`,
        `+${res.goldEarned} Gold · +${res.xpEarned} XP from The Golden Nautilus.`,
        'gold',
      );
      if (res.achievementTitle) {
        this.notify(`Achievement Unlocked: ${res.achievementTitle}`, 'Recorded in Captain’s Logbook.', 'discovery');
      }
      if (res.leveledUp) {
        this.notify(`Rank Up: ${this.progression.rankTitle}!`, `Level ${this.progression.level}`, 'quest');
      }
      this.saveProgress();
      this.emitHudSnapshot();
    }
    return { soldCount: res.soldCount, goldEarned: res.goldEarned };
  }

  public deliverCargoToMerchantAction(): void {
    const res = completeDeliveryVoyage(this.progression);
    if (res.delivered) {
      advanceNewHorizonObjective(this.progression, 'horizon_lost_cargo', 'settle_cargo', 1);
      this.audio.playTreasureFanfare();
      this.notify(
        `Delivery Complete: ${res.questTitle}`,
        `+${res.rewardGold} Gold paid by The Golden Nautilus!`,
        'quest',
      );
      if (res.achievementTitle) {
        this.notify(`Achievement Unlocked: ${res.achievementTitle}`, 'Recorded in Captain’s Logbook.', 'discovery');
      }
      this.saveProgress();
      this.emitHudSnapshot();
    }
  }

  public buyAtMerchantVesselAction(kind: 'planks' | 'cannonballs' | 'provisions'): void {
    const costs = { planks: 28, cannonballs: 36, provisions: 20 };
    const cost = costs[kind];
    if (kind === 'provisions' && this.progression.provisions >= 6) {
      this.notify('Satchel Full', 'You already carry the maximum of 6 Grog Provisions.', 'info');
      return;
    }
    if (this.progression.gold < cost) {
      this.notify('Not Enough Gold', `Requires ${cost} gold.`, 'danger');
      return;
    }
    this.progression.gold -= cost;
    this.progression.logbook.merchantTrades += 1;
    const ach = unlockAchievement(this.progression, 'merchant_friend');
    if (kind === 'planks') {
      this.progression.planks += 6;
      this.notify('Sea Supplies Bought', '+6 Planks from The Golden Nautilus.', 'gold');
    } else if (kind === 'cannonballs') {
      this.progression.cannonballs += 16;
      this.notify('Sea Supplies Bought', '+16 Cannonballs from The Golden Nautilus.', 'gold');
    } else {
      this.progression.provisions = Math.min(6, this.progression.provisions + 3);
      this.notify('Sea Supplies Bought', '+3 Grog Provisions stowed.', 'gold');
    }
    if (ach.unlocked && ach.title) {
      this.notify(`Achievement Unlocked: ${ach.title}`, 'Recorded in Captain’s Logbook.', 'discovery');
    }
    this.audio.playCoinClink();
    this.saveProgress();
    this.emitHudSnapshot();
  }

  private notify(title: string, subtitle: string, tone: ToastNotification['tone']): void {
    this.callbacks.onNotify({ id: this.toastId++, title, subtitle, tone });
  }

  // --- MAIN RENDER & SIMULATION LOOP (SOFTWARE-WEBGL SAFE) ---

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void): void {
    try {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } catch {
      this.frameId = window.setTimeout(cb, 90);
    }
  }

  private tick(): void {
    if (this.disposed || this.contextLost) return;
    const now = performance.now();
    const rawDt = Math.max(0.001, (now - this.lastFrameMs) / 1000);
    this.lastFrameMs = now;
    const dt = Math.min(rawDt, 0.05);

    // Lightweight smoothed frame-time tracking for optional Dev Perf Monitor & critical stall diagnostics
    const instMs = rawDt * 1000;
    this.perfFrameTimeMs = this.perfFrameTimeMs * 0.9 + instMs * 0.1;
    const instFps = 1000 / Math.max(1, instMs);
    this.perfSmoothedFps = this.perfSmoothedFps * 0.9 + instFps * 0.1;
    if (this.mode === 'playing' && !this.isSoftwareGl && this.perfSmoothedFps < 15) {
      this.perfLowFpsStreak += dt;
      if (this.perfLowFpsStreak > 5) {
        this.perfLowFpsStreak = 0;
        gameDiagnostics.record('WARNING', 'performance', 'LOW_FPS_SUSTAINED', 'Sustained low frame rate detected.', {
          fps: Math.round(this.perfSmoothedFps),
          preset: this.gameSettings.graphicsPreset,
        });
      }
    } else {
      this.perfLowFpsStreak = 0;
    }
    if (this.saveStatusTimer > 0) {
      this.saveStatusTimer = Math.max(0, this.saveStatusTimer - dt);
      if (this.saveStatusTimer <= 0) {
        this.saveStatusMessage = null;
      }
    }

    this.elapsed += dt;
    this.cameraTrauma = Math.max(0, this.cameraTrauma - dt * 1.85);

    // Always animate ocean, sky, clouds, flags & title camera smoothly
    this.updateEnvironment(dt);

    if (this.mode === 'title') {
      this.updateTitleCamera(dt);
      this.syncShipMesh(dt);
      this.updateNpcIdle(dt);
      this.updateLivingWorld(dt);
    } else if (this.mode === 'playing') {
      if (this.simHitstop > 0) {
        this.simHitstop = Math.max(0, this.simHitstop - dt);
      } else {
        this.stepSimulation(dt);
      }
      this.updateAdventureDirector(dt);
      this.updateOnboardingMetrics(dt);
      this.updateCamera(dt);
      this.updateParticles(dt);
      const { distance: nearestIslDist } = getNearestIsland(this.playerX, this.playerZ);
      const isDaytime = this.timeOfDay >= 6.0 && this.timeOfDay <= 19.5;
      this.audio.updateAtmosphere(
        this.weather,
        this.elapsed,
        this.aboardShip,
        nearestIslDist < 85,
        isDaytime,
        this.isDiving,
      );

      if (this.damageFeedbackTimer > 0) {
        this.damageFeedbackTimer -= dt;
        if (this.damageFeedbackTimer <= 0) {
          this.lastDamageFeedback = null;
        }
      }

      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 0.11) {
        this.hudEmitAccum = 0;
        this.emitHudSnapshot();
      }
    }

    // Clear single-frame edge triggers
    this.keysJustPressed.clear();
    this.mouseJustClicked = false;

    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  }

  private updateOnboardingMetrics(_dt: number): void {
    const moveDelta = Math.hypot(
      this.playerX - this.onboardingLastPlayerX,
      this.playerZ - this.onboardingLastPlayerZ,
    );
    this.onboardingLastPlayerX = this.playerX;
    this.onboardingLastPlayerZ = this.playerZ;
    if (!this.aboardShip && moveDelta > 0.01 && moveDelta < 12) {
      this.onboardingHarborDistWalked += moveDelta;
    }
    if (this.isDiving) {
      playtestMetrics.record('first_underwater_dive', formatLocationLabel(this.playerX, this.playerZ), 'first_dive');
    }
    if (this.aboardShip) {
      playtestMetrics.record('first_ship_boarded', this.progression.upgrades.shipClass, 'first_board');
    }
    if (Math.hypot(this.ship.x, this.ship.z) >= 90) {
      playtestMetrics.record('first_ocean_voyage', formatLocationLabel(this.ship.x, this.ship.z), 'first_voyage');
    }
    if (this.progression.stats.treasuresFound >= 1) {
      playtestMetrics.record('first_treasure_found', `total_${this.progression.stats.treasuresFound}`, 'first_treasure');
    }
    this.evaluateOnboardingProgress();
  }

  private evaluateOnboardingProgress(): void {
    const prev = this.progression.tutorialStep;
    if (prev >= ONBOARDING_COMPLETED_STEP) return;
    const next = evaluateOnboardingStep({
      currentStep: prev,
      captainRenamed: this.onboardingCaptainRenamed,
      harborDistanceWalked: this.onboardingHarborDistWalked,
      talkedToHarborNpc: this.onboardingTalkedToNpc,
      aboardShip: this.aboardShip,
      atHelm: this.controlMode === 'helm',
      anchorRaisedAndMoving: !this.ship.anchorDropped && this.ship.speed >= 2.2,
      distanceFromTortuga: Math.hypot(this.ship.x, this.ship.z),
      treasuresFound: this.progression.stats.treasuresFound,
      soldOrUpgraded: this.onboardingSoldOrUpgraded,
    });
    if (next > prev) {
      this.progression.tutorialStep = next;
      const completedStep = getOnboardingStepConfig(prev);
      if (completedStep) {
        playtestMetrics.record('onboarding_step_completed', completedStep.id, `onb_step_${completedStep.id}`);
      }
      if (next >= ONBOARDING_COMPLETED_STEP) {
        playtestMetrics.record('onboarding_completed', 'all_8_steps', 'onb_complete');
        this.audio.playDiscoveryChime();
        this.notify(
          'First Voyage Complete!',
          'You have mastered the essentials of Tortuga Harbor and the open sea. Press [?] anytime for the Captain Handbook.',
          'discovery',
        );
        this.saveProgress();
      }
    }
  }

  public skipOnboardingAction(): void {
    this.progression.tutorialStep = ONBOARDING_COMPLETED_STEP;
    playtestMetrics.record('onboarding_skipped', 'player_skipped', 'onb_skip');
    this.audio.playUiClick();
    this.notify(
      'First Voyage Guidance Skipped',
      'You can replay Your First Voyage anytime in Settings -> Controls, or open the Handbook with [?].',
      'info',
    );
    this.saveProgress();
    this.emitHudSnapshot();
  }

  private updateTitleCamera(dt: number): void {
    const a = this.elapsed * 0.12;
    const targetX = -10 + Math.sin(a) * 14;
    const targetZ = 48 + Math.cos(a * 0.8) * 6;
    const targetY = 13.5 + Math.sin(a * 1.3) * 1.6;
    const k = 1 - Math.exp(-2.2 * dt);
    this.camPos.x += (targetX - this.camPos.x) * k;
    this.camPos.y += (targetY - this.camPos.y) * k;
    this.camPos.z += (targetZ - this.camPos.z) * k;
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(14, 4.5, 25);
  }

  private updateEnvironment(dt: number): void {
    // Gentle 6-phase day-night cycle (full 24h cycle in ~9 minutes)
    this.timeOfDay = (this.timeOfDay + dt * 0.045) % 24;
    const sunAngle = ((this.timeOfDay - 6) / 12) * Math.PI;
    const sunElev = Math.sin(sunAngle);
    const dayFactor = THREE.MathUtils.clamp((sunElev + 0.18) / 1.08, 0, 1);
    const nightFactor = THREE.MathUtils.clamp((-sunElev + 0.1) / 0.45, 0, 1);

    // Distinct Sunrise (5.2..7.8) and Golden Hour/Sunset (16.5..20.4) warm glow
    const isMorningGlow = this.timeOfDay >= 5.0 && this.timeOfDay <= 8.4;
    const isEveningGlow = this.timeOfDay >= 16.2 && this.timeOfDay <= 20.6;
    const twilightGlow = Math.max(
      0,
      1 - Math.abs(sunElev - 0.14) * 3.1,
    ) * (isMorningGlow || isEveningGlow ? 1.0 : 0.45);

    // Dynamic weather progression biased by V10 Seasonal weather weights
    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0 && this.mode === 'playing') {
      const next = pickSeasonalWeather(this.progression.livingWorld.seasonId, Math.random());
      this.weather = next;
      this.weatherTimer = next === 'storm' ? 35 : next === 'foggy' ? 42 : 55;
      this.wind.angle += (Math.random() - 0.5) * 0.9;
      this.wind.strength = next === 'storm' ? 1.55 : next === 'rain' ? 1.25 : next === 'foggy' ? 0.85 : 1.08;
    }

    const stormFactor = getWeatherStormFactor(this.weather);
    const foggyFactor = this.weather === 'foggy' ? 1 : 0;

    // Lightning during thunderstorms
    if (this.weather === 'storm' && Math.random() < dt * 0.15) {
      this.lightningFlash = 1.0;
      this.audio.playThunder();
    }
    this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3.8);

    // Zero-allocation Zenith & Horizon gradient colors for the Sky Dome + Fog
    _cTmp1.setHex(0x0a182b); // Night zenith
    _cTmp2.setHex(0x1b69a8); // Clear tropical day zenith
    _cZenith.copy(_cTmp1).lerp(_cTmp2, dayFactor);
    if (twilightGlow > 0.05) {
      _cTmp1.setHex(isMorningGlow ? 0x524c7a : 0x3b3564);
      _cZenith.lerp(_cTmp1, twilightGlow * 0.6);
    }

    _cTmp1.setHex(0x162b42); // Night horizon
    _cTmp2.setHex(0x8bcbe6); // Clear tropical day horizon
    _cHorizon.copy(_cTmp1).lerp(_cTmp2, dayFactor);
    if (twilightGlow > 0.05) {
      _cTmp1.setHex(isMorningGlow ? 0xf2a872 : 0xe8834a);
      _cHorizon.lerp(_cTmp1, twilightGlow * 0.78);
    }

    // Weather atmosphere shift (storm dark slate / foggy cool sea mist)
    if (stormFactor > 0.01) {
      _cTmp1.setHex(0x283645);
      _cZenith.lerp(_cTmp1, stormFactor * 0.76);
      _cTmp2.setHex(0x465869);
      _cHorizon.lerp(_cTmp2, stormFactor * 0.72);
    }
    if (foggyFactor > 0) {
      _cTmp1.setHex(0x6d8791);
      _cZenith.lerp(_cTmp1, 0.55);
      _cTmp2.setHex(0x8fa8b0);
      _cHorizon.lerp(_cTmp2, 0.72);
    }
    if (this.lightningFlash > 0.05) {
      _cTmp1.setHex(0xdbefff);
      _cZenith.lerp(_cTmp1, this.lightningFlash * 0.65);
      _cHorizon.lerp(_cTmp1, this.lightningFlash * 0.55);
    }

    // Regional atmospheric tinting (Ashen Frontier volcanic haze / Sunken Kingdom underwater fog)
    const activeRegion = getRegionAtCoord(this.playerX, this.playerZ);
    const whisperDist = Math.hypot(this.playerX - 640, this.playerZ - -110);
    const whisperFogBoost = whisperDist < 72 ? (1 - whisperDist / 72) * 0.008 : 0;

    if (this.isDiving) {
      const diveStats = computeAbyssDiveStats(this.progression);
      const activeBiome = getAbyssBiomeAt(this.playerX, this.playerZ);
      const baseFogHex = activeBiome ? activeBiome.fogHex : 0x09354d;
      _cTmp1.setHex(baseFogHex);
      _cTmp2.setHex(0x020b15);
      const depthMix = THREE.MathUtils.clamp(this.underwaterDepth / 44, 0, 1);
      const shroudActive = this.abyssBosses.hollow_maw.darknessShroudSec > 0;
      _cHorizon.copy(_cTmp1).lerp(_cTmp2, shroudActive ? 0.92 : depthMix * 0.72);
      (this.scene.background as THREE.Color).copy(_cHorizon);
      this.fog.color.copy(_cHorizon);
      const lanternMult = diveStats.hasLantern && this.lanternOn ? 1.45 : diveStats.hasLantern ? 1.25 : 1.0;
      const darkPenalty = activeBiome?.darkRegion && !diveStats.hasLantern ? 0.58 : 1.0;
      const effectiveVis = Math.max(12, diveStats.visibilityRange * lanternMult * darkPenalty);
      const shroudBoost = shroudActive ? 0.022 : 0;
      const baseDensityFactor = activeBiome?.darkRegion ? 0.44 : 0.28;
      this.fog.density = THREE.MathUtils.clamp(baseDensityFactor / effectiveVis + shroudBoost, 0.005, 0.038);
    } else {
      if (activeRegion === 'ashen_frontier') {
        const ashDist = Math.hypot(this.playerX - -410, this.playerZ - 455);
        const ashBlend = THREE.MathUtils.clamp(1 - ashDist / 190, 0, 0.72);
        _cTmp1.setHex(0x542c22);
        _cHorizon.lerp(_cTmp1, ashBlend);
        _cZenith.lerp(_cTmp1, ashBlend * 0.55);
      }
      // V10 Seasonal atmospheric tint & gentle fog modulation
      const activeSeason = SEASONS[this.progression.livingWorld.seasonId];
      if (activeSeason) {
        _cTmp1.set(activeSeason.fogTintHex);
        _cHorizon.lerp(_cTmp1, 0.16);
        _cTmp2.set(activeSeason.skyTintHex);
        _cZenith.lerp(_cTmp2, 0.14);
      }

      // V19 Veil of Stars atmospheric twilight indigo tint & Stellar Fog near Astral Observatory
      const veilDist = Math.hypot(
        this.playerX - VEIL_OF_STARS_CENTER.x,
        this.playerZ - VEIL_OF_STARS_CENTER.z,
      );
      const inVeilFactor = THREE.MathUtils.clamp(
        1 - Math.max(0, veilDist - 260) / (VEIL_OF_STARS_CENTER.radius - 220),
        0,
        1,
      );
      if (inVeilFactor > 0.01) {
        _cTmp1.setHex(0x162447);
        _cHorizon.lerp(_cTmp1, inVeilFactor * 0.48);
        _cTmp2.setHex(0x0a132c);
        _cZenith.lerp(_cTmp2, inVeilFactor * 0.62);
      }

      // Keep background & fog tightly synced with Sky Dome horizon
      (this.scene.background as THREE.Color).copy(_cHorizon);
      this.fog.color.copy(_cHorizon);

      // Extra mystical fog near The Misty Island, Whispering Cove, and V19 Stellar Fog near Astral Observatory
      const mistyDist = Math.hypot(this.playerX - 15, this.playerZ - 275);
      const mistyBoost = mistyDist < 76 ? (1 - mistyDist / 76) * 0.0085 : 0;
      const obsDist = Math.hypot(this.playerX - 1120, this.playerZ - 920);
      const eqBonuses = getShipEquipmentBonuses(this.progression);
      const lanternMitigation = eqBonuses.hasAstralLantern ? 0.52 : 1.0;
      const stellarFogBoost =
        obsDist < 175 ? (1 - obsDist / 175) * 0.0052 * lanternMitigation : 0;
      const weatherFogBoost = foggyFactor > 0 ? 0.0052 : stormFactor * 0.0022;
      const seasonFogBonus = activeSeason ? activeSeason.fogDensityBonus : 0;
      const presetFogScale =
        GRAPHICS_PRESET_SPECS[this.gameSettings.graphicsPreset]?.fogDensityScale ?? 1.0;
      this.fog.density = Math.max(
        0.0008,
        (0.00115 + weatherFogBoost + mistyBoost + whisperFogBoost + stellarFogBoost + seasonFogBonus) * presetFogScale,
      );
    }

    // Sun direction vector & lighting
    const sunX = Math.cos(sunAngle) * 260;
    const sunY = Math.max(22, Math.sin(sunAngle) * 240);
    _sunDir.set(Math.cos(sunAngle) * 0.8, Math.max(0.06, sunElev), -0.6).normalize();

    this.sunLight.position.set(this.playerX + sunX * 0.45, sunY, this.playerZ - 90);
    this.sunLight.target.position.set(this.playerX, 0, this.playerZ);
    this.sunLight.intensity =
      (0.45 + dayFactor * 1.95) * (1 - stormFactor * 0.48) * (1 - foggyFactor * 0.35) +
      this.lightningFlash * 2.4;

    if (twilightGlow > 0.32) {
      _cSun.setHex(isMorningGlow ? 0xffc88a : 0xff9e54);
    } else if (nightFactor > 0.45) {
      _cSun.setHex(0x8eb8eb);
    } else {
      _cSun.setHex(0xfff1d4);
    }
    this.sunLight.color.copy(_cSun);

    // Hemisphere fill responds to sky zenith & ground bounce
    this.hemiLight.color.copy(_cHorizon);
    this.hemiLight.intensity = (0.42 + dayFactor * 0.54) * (1 - stormFactor * 0.22);

    // Update Procedural Sky Dome & Ocean Shader Uniforms
    this.world.skyMesh.position.copy(this.camera.position);
    const su = this.world.skyUniforms;
    su.uZenithColor.value.copy(_cZenith);
    su.uHorizonColor.value.copy(_cHorizon);
    su.uSunDir.value.copy(_sunDir);
    su.uSunColor.value.copy(_cSun);
    su.uSunGlow.value = twilightGlow;
    su.uNightFactor.value = nightFactor;
    su.uStormFactor.value = Math.max(stormFactor, foggyFactor * 0.65);
    su.uTime.value = this.elapsed;

    // V19 Veil of Stars dynamic 3D constellations, moon phase, tidal elevation & ocean bioluminescence
    const veilWorldDay = this.progression.livingWorld.worldDay;
    const veilMoonPhase = computeMoonPhase(veilWorldDay, this.timeOfDay);
    const veilTide = computeTideState(this.timeOfDay, veilWorldDay);
    const veilDistOcean = Math.hypot(
      this.playerX - VEIL_OF_STARS_CENTER.x,
      this.playerZ - VEIL_OF_STARS_CENTER.z,
    );
    const veilBiolum = THREE.MathUtils.clamp(
      1 - Math.max(0, veilDistOcean - 260) / (VEIL_OF_STARS_CENTER.radius - 220),
      0,
      1,
    );

    const ou = this.world.oceanUniforms;
    ou.uSunDir.value.copy(_sunDir);
    ou.uSunColor.value.copy(_cSun);
    ou.uSkyColor.value.copy(_cHorizon);
    ou.uFogColor.value.copy(this.fog.color);
    ou.uFogDensity.value = this.fog.density;
    ou.uNightFactor.value = nightFactor;
    ou.uBiolumFactor.value = veilBiolum;
    ou.uTideOffset.value = veilTide.waterOffsetMeters * 0.55;
    this.world.updateOcean(this.elapsed, stormFactor);
    if (this.world.veil) {
      this.world.veil.update({
        time: this.elapsed,
        dt,
        cameraPos: this.camera.position,
        nightFactor,
        inVeilFactor: veilBiolum,
        moonPhase: veilMoonPhase,
        tide: veilTide,
        veilState: this.progression.veilOfStars,
      });
    }

    // Tint clouds to match sunrise/golden hour/storm/night
    _cCloud.setHex(0xf7f2e8).lerp(_cSun, twilightGlow * 0.48);
    if (stormFactor > 0.1) {
      _cTmp1.setHex(0x4b5866);
      _cCloud.lerp(_cTmp1, stormFactor * 0.72);
    }
    if (nightFactor > 0.1) {
      _cTmp1.setHex(0x23344a);
      _cCloud.lerp(_cTmp1, nightFactor * 0.75);
    }
    this.world.cloudMat.color.copy(_cCloud);
    this.world.cloudsGroup.rotation.y += dt * (0.005 + stormFactor * 0.014);

    // Warm ship lanterns & island braziers glow brighter at dusk/night
    if (this.shipRig) {
      this.shipRig.sternLampMat.emissiveIntensity = 1.2 + nightFactor * 2.2 + twilightGlow * 0.8;
    }
    for (let i = 0; i < this.world.brazierFlames.length; i++) {
      const f = this.world.brazierFlames[i];
      const flick = 0.85 + Math.sin(this.elapsed * 11 + i * 2.3) * 0.22;
      f.scale.set(0.9 * flick, 1.4 * flick, 0.9 * flick);
    }
    if (this.world.waterfallMesh) {
      const wfMat = this.world.waterfallMesh.material as THREE.MeshStandardMaterial;
      wfMat.emissiveIntensity = 0.45 + Math.sin(this.elapsed * 5.2) * 0.16;
    }

    // Animate glowing Misty Island monolith runes
    for (let i = 0; i < this.world.mistyRunes.length; i++) {
      const r = this.world.mistyRunes[i];
      r.rotation.y += dt * 1.1;
      r.position.y += Math.sin(this.elapsed * 2.2 + i) * dt * 0.3;
    }

    // Rain streak instanced particles
    const raining = this.weather === 'rain' || this.weather === 'storm';
    this.world.rainMesh.visible = raining;
    if (raining) {
      for (let i = 0; i < this.world.rainDrops.length; i++) {
        const drop = this.world.rainDrops[i];
        drop.y -= drop.speed * dt;
        if (drop.y < 0) {
          drop.y = 26 + Math.random() * 8;
          drop.x = (Math.random() - 0.5) * 64;
          drop.z = (Math.random() - 0.5) * 64;
        }
        _mat4.makeTranslation(this.playerX + drop.x, drop.y, this.playerZ + drop.z);
        this.world.rainMesh.setMatrixAt(i, _mat4);
      }
      this.world.rainMesh.instanceMatrix.needsUpdate = true;
    }
  }

  private stepSimulation(dt: number): void {
    if (this.controlMode === 'cannon' && this.spyglassActive) {
      this.spyglassActive = false;
    }
    this.helmMouseOrbitTimer = Math.max(0, this.helmMouseOrbitTimer - dt);

    // Safe-haven recovery at Tortuga Harbor (gentle HP recovery & starter provision refill)
    if (Math.hypot(this.playerX, this.playerZ) < 46 && this.playerHurtCooldown <= 0) {
      if (this.playerHp < this.playerMaxHp) {
        this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 8 * dt);
      }
      if (this.progression.provisions < 2) {
        this.progression.provisions = 2;
        this.notify('Harbor Provisions Restocked', 'Tortuga tavern topped up your grog satchel.', 'info');
        this.saveProgress();
      }
    }

    // 1. Ship physics step (always runs so ship rocks & coasts even if you leave helm!)
    const steerInput =
      this.controlMode === 'helm'
        ? (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight') ? 1 : 0) -
          (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft') ? 1 : 0)
        : 0;
    const sailInput =
      this.controlMode === 'helm'
        ? (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp') ? 1 : 0) -
          (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown') ? 1 : 0)
        : 0;

    if (sailInput !== 0 && this.ship.sailDeployment > 0.02 && this.ship.sailDeployment < 0.98) {
      this.audio.playSailBillow();
    }

    if (this.controlMode === 'helm' && this.keysJustPressed.has('Space')) {
      if (this.mpClient && this.mpActiveShipId) {
        this.mpClient.send({
          type: 'ship:control_input',
          shipId: this.mpActiveShipId,
          toggleAnchor: true,
        });
      }
      this.ship.anchorDropped = !this.ship.anchorDropped;
      this.audio.playWoodCreak();
      this.notify(
        this.ship.anchorDropped ? 'Anchor Dropped' : 'Anchor Weighed!',
        this.ship.anchorDropped ? 'The Seafarer is holding position.' : 'Press W to unfurl the sails.',
        'info',
      );
      if (!this.ship.anchorDropped && this.progression.tutorialStep === 2) {
        this.progression.tutorialStep = 3;
      }
    }

    // V7 Multiplayer sync tick (interpolates remote ships/captains & sends throttled intents)
    this.stepMultiplayerSync(dt, steerInput, sailInput);

    const shipRes = stepShipPhysics(this.ship, {
      dt,
      time: this.elapsed,
      steerInput: this.activeStationRole === 'captain' ? steerInput * 1.12 : steerInput,
      sailDeltaInput: sailInput,
      wind: this.wind,
      weather: this.weather,
      upgrades: this.progression.upgrades,
    });

    // Apply V5 Recruited Crew gameplay effects (Sailor speed boost & Repairer steady hull/bilge care)
    const crewBonuses = getCrewBonuses(this.progression.society.crew);
    if (!this.ship.anchorDropped && this.ship.speed > 0.25 && crewBonuses.speedPct > 0) {
      const extraDist = this.ship.speed * (crewBonuses.speedPct / 100) * dt;
      this.ship.x += Math.sin(this.ship.heading) * extraDist;
      this.ship.z += Math.cos(this.ship.heading) * extraDist;
    }
    if (this.ship.hull > 0 && crewBonuses.repairPerSec > 0) {
      if (this.ship.hull < this.ship.maxHull) {
        this.ship.hull = Math.min(this.ship.maxHull, this.ship.hull + crewBonuses.repairPerSec * dt);
      }
      if (this.ship.waterLevel > 0) {
        this.ship.waterLevel = Math.max(0, this.ship.waterLevel - crewBonuses.bilgeDrainPerSec * dt);
      }
    }

    const condRes = stepPlayerShipCombatConditions(
      this.ship,
      dt,
      this.weather === 'rain' || this.weather === 'storm',
    );

    if (shipRes.sunk || condRes.sunkByFire) {
      const cargoLoss = applyShipSunkCargoLoss(this.progression.society);
      const lossSuffix =
        cargoLoss.unitsLost > 0 ? ` (${cargoLoss.unitsLost} trade cargo crates lost at sea)` : '';
      this.triggerGameOver(
        (condRes.sunkByFire
          ? 'The Seafarer Burned and Sank Beneath the Waves!'
          : 'The Seafarer Sank Beneath the Waves!') + lossSuffix,
      );
      return;
    }

    this.updateDamageControl(dt);
    this.syncShipMesh(dt);

    // Hide trajectory arc unless currently operating a cannon
    if (this.controlMode !== 'cannon' && this.trajectoryMesh.visible) {
      this.trajectoryMesh.visible = false;
    }

    // V9 Cutscene Playback: keep ocean & living world animated while safely pausing player control
    this.world.story.updateStoryWorld(this.elapsed);
    if (this.activeCutscene) {
      this.activeCutscene.elapsed += dt;
      const def = CUTSCENES[this.activeCutscene.id];
      if (!def || this.activeCutscene.elapsed >= def.durationSec) {
        this.skipCutscene(true);
      }
      return;
    }

    // 2. Player movement / helm / cannon update
    if (this.controlMode === 'foot') {
      this.updatePlayerOnFoot(dt);
    } else if (this.controlMode === 'helm') {
      this.updatePlayerAtHelm(dt);
    } else if (this.controlMode === 'cannon') {
      this.updatePlayerAtCannon(dt);
    }

    // 3. Keyboard camera orbit fallback (Q/E when not using mouse pointer lock)
    if (this.controlMode !== 'cannon') {
      if (this.keysHeld.has('KeyQ')) this.camYaw += dt * 1.9;
      if (this.controlMode === 'foot') {
        if (this.keysHeld.has('ArrowLeft')) this.camYaw += dt * 2.1;
        if (this.keysHeld.has('ArrowRight')) this.camYaw -= dt * 2.1;
      }
    } else {
      if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) {
        this.cannonAimYaw = THREE.MathUtils.clamp(this.cannonAimYaw + dt * 1.1, -0.65, 0.65);
      }
      if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) {
        this.cannonAimYaw = THREE.MathUtils.clamp(this.cannonAimYaw - dt * 1.1, -0.65, 0.65);
      }
      if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) {
        this.cannonAimPitch = THREE.MathUtils.clamp(this.cannonAimPitch + dt * 0.55, -0.05, 0.45);
      }
      if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) {
        this.cannonAimPitch = THREE.MathUtils.clamp(this.cannonAimPitch - dt * 0.55, -0.05, 0.45);
      }
    }

    // 4. Discovery & Environmental checks
    this.checkIslandDiscovery();
    this.updateStoryWorldChecks();
    this.updateStoryBosses(dt);
    this.updateLivingOceanWorld(dt);
    this.updateMeridianAndEndgame(dt);
    this.updateTreasureAnimations(dt);
    this.updateFloatingLoots(dt);

    // 5. Enemies, Pirate Fleet, Boarding Defenders, Sea Monster, Dynamic Ocean Events, Wildlife & Projectiles
    this.updateSkeletons(dt);
    this.updateWarships(dt);
    this.updateBoardingCrew(dt);
    this.updateAbyssalSerpent(dt);
    this.updateDynamicOceanEvents(dt);
    this.updateSocietyWorld(dt);
    this.updateFrontierWorld(dt);
    this.updateProjectiles(dt);
    this.updateNpcIdle(dt);
    this.updateLivingWorld(dt);
    this.updateFleetAndFortresses(dt);
    this.updateAbyssWorld(dt);
    this.updateSevenSeasWorld(dt);
    this.updateVeilOfStarsWorld(dt);
    this.updateWorldSimulationDirector(dt);

    // 6. Contextual Interactions ([E] Prompt)
    this.evaluateInteractions();
    if (this.keysJustPressed.has('KeyE') && this.currentInteractAction) {
      this.currentInteractAction();
    }
  }

  private syncShipMesh(dt: number): void {
    this.shipRig.root.position.set(this.ship.x, this.ship.y, this.ship.z);
    // Tactile sailing heel into rudder turns scaled by speed
    const turnHeel = THREE.MathUtils.clamp(-this.ship.angularVelocity * this.ship.speed * 0.012, -0.14, 0.14);
    this.shipRig.root.rotation.set(this.ship.pitch, this.ship.heading, this.ship.roll + turnHeel, 'YXZ');

    // Main sail & bow jib sail respond visually to deployment + wind billow
    const windAlign = getWindAlignment(this.ship.heading, this.wind.angle);
    const billowPulse = Math.sin(this.elapsed * 3.4) * 0.05 * this.ship.sailDeployment;
    const sailScaleY = 0.14 + this.ship.sailDeployment * 0.86;
    this.shipRig.sailPivot.scale.y = sailScaleY;
    this.shipRig.sailPivot.scale.z = 0.52 + this.ship.sailDeployment * (0.55 + windAlign.factor * 0.35) + billowPulse;
    this.shipRig.jibSailMesh.visible = this.ship.sailDeployment > 0.06;
    if (this.shipRig.jibSailMesh.visible) {
      const jibS = 0.22 + this.ship.sailDeployment * 0.78;
      this.shipRig.jibSailMesh.scale.set(1, jibS, jibS);
      this.shipRig.jibSailMesh.rotation.y = Math.sin(this.elapsed * 2.8) * 0.08 * this.ship.sailDeployment;
    }

    // Spin steering wheel with angular velocity
    this.shipRig.helmWheel.rotation.z += this.ship.angularVelocity * dt * 4.2;

    // Brass ship bell swing animation
    if (this.bellSwingTimer > 0) {
      this.bellSwingTimer = Math.max(0, this.bellSwingTimer - dt);
      this.shipRig.shipBellGroup.rotation.z = Math.sin(this.bellSwingTimer * 18) * this.bellSwingTimer * 0.32;
    } else {
      this.shipRig.shipBellGroup.rotation.z = 0;
    }

    // Cannon barrel spring recoil recovery
    this.cannonRecoilPort = Math.max(0, this.cannonRecoilPort - dt * 1.9);
    this.cannonRecoilStarboard = Math.max(0, this.cannonRecoilStarboard - dt * 1.9);
    for (const bg of this.shipRig.portCannonBarrels) {
      bg.position.z = 0.25 - this.cannonRecoilPort;
    }
    for (const bg of this.shipRig.starboardCannonBarrels) {
      bg.position.z = 0.25 - this.cannonRecoilStarboard;
    }

    // Wave masthead pennant flag in wind
    this.shipRig.flagMesh.rotation.y =
      this.wind.angle - this.ship.heading + Math.sin(this.elapsed * 5.2) * 0.18;

    // Visible Bow Anchor raise/lower & Capstan winch rotation
    const anchorTarget = this.ship.anchorDropped ? 1 : 0;
    const anchorDiff = anchorTarget - this.anchorDropVisual;
    if (Math.abs(anchorDiff) > 0.005) {
      const step = Math.sign(anchorDiff) * Math.min(Math.abs(anchorDiff), dt * 1.45);
      this.anchorDropVisual += step;
      this.shipRig.anchorMesh.rotation.y += step * 8.5;
    }
    this.shipRig.anchorDropGroup.position.y = 1.45 - this.anchorDropVisual * 2.1;

    // Leak breaches & bilge water visibility
    for (let i = 0; i < this.ship.leaks.length; i++) {
      const leak = this.ship.leaks[i];
      const mesh = this.shipRig.leakMeshes[i];
      if (mesh) {
        mesh.visible = leak.active;
        if (leak.active) {
          mesh.children[1].scale.y = 0.8 + Math.sin(this.elapsed * 14 + i) * 0.25;
        }
      }
    }

    this.shipRig.bilgeWaterMesh.visible = this.ship.waterLevel > 2;
    this.shipRig.bilgeWaterMesh.position.y = 1.5 + (this.ship.waterLevel / 100) * 0.58;

    // Visual Deck Flames when burning + Sail Integrity sag cue
    const fireOn = this.ship.fireLevel > 1;
    this.shipRig.fireGroup.visible = fireOn;
    if (fireOn) {
      const fIntensity = 0.45 + (this.ship.fireLevel / 100) * 0.95;
      for (let i = 0; i < this.shipRig.fireGroup.children.length; i++) {
        const fl = this.shipRig.fireGroup.children[i];
        const pulse = 0.8 + Math.sin(this.elapsed * 15 + i * 2.1) * 0.25;
        fl.scale.set(fIntensity * pulse, fIntensity * (1.1 + pulse * 0.4), fIntensity * pulse);
      }
      if (Math.random() < dt * 9) {
        this.spawnBurst(this.ship.x, this.ship.y + 2.6, this.ship.z, 1, 0xff7722, 3.2, 0.7, 0.65);
      }
    }
    const sailTornScale = 0.65 + 0.35 * (this.ship.sailIntegrity / 100);
    this.shipRig.sailPivot.scale.x = sailTornScale;

    // Hull distress smoke cue when hull integrity drops below 45%
    if (this.ship.hull < this.ship.maxHull * 0.45 && Math.random() < dt * 4.5) {
      this.spawnBurst(
        this.ship.x + (Math.random() - 0.5) * 2.4,
        this.ship.y + 2.3,
        this.ship.z + (Math.random() - 0.5) * 3.2,
        1,
        0x3b3836,
        1.6,
        0.75,
        1.0,
      );
    }

    // Emit white foam wake trail & twin bow wave splashes when sailing across waves
    if (this.ship.speed > 1.8 && Math.random() < dt * 18) {
      this.shipRig.wakeParticlesAnchor.getWorldPosition(_v1);
      this.spawnBurst(_v1.x, Math.max(0.1, _v1.y), _v1.z, 2, 0xe4f7ff, 1.5, 1.15, 0.9);
    }
    if (this.ship.speed > 6.0 && Math.random() < dt * 14) {
      this.shipRig.bowSplashAnchorL.getWorldPosition(_v1);
      this.spawnBurst(_v1.x, Math.max(0.15, _v1.y), _v1.z, 1, 0xd4f4ff, 2.8, 0.85, 0.55);
      this.shipRig.bowSplashAnchorR.getWorldPosition(_v1);
      this.spawnBurst(_v1.x, Math.max(0.15, _v1.y), _v1.z, 1, 0xd4f4ff, 2.8, 0.85, 0.55);
    }
  }

  private updatePlayerOnFoot(dt: number): void {
    this.playerHurtCooldown = Math.max(0, this.playerHurtCooldown - dt);
    this.digCooldown = Math.max(0, this.digCooldown - dt);
    this.digAnimTimer = Math.max(0, this.digAnimTimer - dt);
    this.slashTrailTimer = Math.max(0, this.slashTrailTimer - dt);
    this.attackTimer = Math.max(0, this.attackTimer - dt);
    this.comboResetTimer = Math.max(0, this.comboResetTimer - dt);
    if (this.comboResetTimer <= 0) this.attackCombo = 0;

    if (this.pistolReloadTimer > 0) {
      this.pistolReloadTimer -= dt;
      if (this.pistolReloadTimer <= 0) {
        const needed = 6 - this.progression.pistolLoaded;
        const load = Math.min(needed, this.progression.pistolAmmo);
        this.progression.pistolLoaded += load;
        this.progression.pistolAmmo -= load;
      }
    }

    // Blocking (Right mouse or C)
    this.isBlocking = (this.mouseRightHeld || this.keysHeld.has('KeyC')) && this.equippedWeapon === 'cutlass';

    // Movement input relative to camera yaw
    const fwd = (this.keysHeld.has('KeyW') ? 1 : 0) - (this.keysHeld.has('KeyS') ? 1 : 0);
    const strafe = (this.keysHeld.has('KeyD') ? 1 : 0) - (this.keysHeld.has('KeyA') ? 1 : 0);
    const sprinting = this.keysHeld.has('ShiftLeft') || this.keysHeld.has('ShiftRight');

    if (sprinting && (fwd !== 0 || strafe !== 0) && this.playerStamina > 5) {
      this.playerStamina = Math.max(0, this.playerStamina - dt * 22);
    } else {
      this.playerStamina = Math.min(100, this.playerStamina + dt * 16);
    }

    const divingStats = computeAbyssDiveStats(this.progression);
    const moveSpeed = this.inWater
      ? 6.6 * divingStats.swimSpeedMult
      : sprinting && this.playerStamina > 5
        ? 11.4
        : 7.4;

    let moveX = 0;
    let moveZ = 0;
    if (fwd !== 0 || strafe !== 0) {
      const len = Math.hypot(fwd, strafe);
      const nf = fwd / len;
      const ns = strafe / len;
      // Camera forward vector projected to XZ
      const sinY = Math.sin(this.camYaw);
      const cosY = Math.cos(this.camYaw);
      moveX = (sinY * nf - cosY * ns) * moveSpeed;
      moveZ = (cosY * nf + sinY * ns) * moveSpeed;

      const targetHeading = Math.atan2(moveX, moveZ);
      let diff = targetHeading - this.playerHeading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerHeading += diff * (1 - Math.exp(-12 * dt));
    }

    // Jump input buffer & coyote time
    if (this.keysJustPressed.has('Space')) {
      this.jumpBufferTimer = 0.13;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    if (this.onGround) {
      this.coyoteTimer = 0.11;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (this.jumpBufferTimer > 0 && (this.coyoteTimer > 0 || this.inWater)) {
      this.playerVy = this.inWater ? 7.2 : 9.4;
      this.onGround = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.squashY = 1.18;
      this.audio.playFootstep(this.inWater);
    }

    // If boarding an enemy warship, carry player smoothly on the enemy deck!
    const boardedEntry = this.boardingTargetId
      ? this.warships.find((w) => w.state.id === this.boardingTargetId && w.state.alive)
      : null;

    if (boardedEntry) {
      const es = boardedEntry.state;
      this.boardingLocalX = THREE.MathUtils.clamp(
        this.boardingLocalX + (Math.cos(es.heading) * moveX - Math.sin(es.heading) * moveZ) * dt,
        -3.5,
        3.5,
      );
      this.boardingLocalZ = THREE.MathUtils.clamp(
        this.boardingLocalZ + (Math.sin(es.heading) * moveX + Math.cos(es.heading) * moveZ) * dt,
        -6.8,
        6.8,
      );
      const cosH = Math.cos(es.heading);
      const sinH = Math.sin(es.heading);
      this.playerX = es.x + this.boardingLocalX * cosH + this.boardingLocalZ * sinH;
      this.playerZ = es.z - this.boardingLocalX * sinH + this.boardingLocalZ * cosH;
      this.aboardShip = false;
    } else if (this.aboardShip) {
      // If aboard moving player ship, carry player smoothly with ship hull!
      this.shipLocalX += (Math.cos(this.ship.heading) * moveX - Math.sin(this.ship.heading) * moveZ) * dt;
      this.shipLocalZ += (Math.sin(this.ship.heading) * moveX + Math.cos(this.ship.heading) * moveZ) * dt;

      // Check if player walked off ship gunwale to disembark
      if (Math.abs(this.shipLocalX) > 3.1 || this.shipLocalZ > 6.8 || this.shipLocalZ < -6.6) {
        this.aboardShip = false;
      } else {
        const cosH = Math.cos(this.ship.heading);
        const sinH = Math.sin(this.ship.heading);
        this.playerX = this.ship.x + this.shipLocalX * cosH + this.shipLocalZ * sinH;
        this.playerZ = this.ship.z - this.shipLocalX * sinH + this.shipLocalZ * cosH;
      }
    }

    if (!this.aboardShip && !boardedEntry) {
      this.playerX += moveX * dt;
      this.playerZ += moveZ * dt;

      // Check if player stepped onto The Seafarer's deck from dock or water
      const dxShip = this.playerX - this.ship.x;
      const dzShip = this.playerZ - this.ship.z;
      const cosH = Math.cos(this.ship.heading);
      const sinH = Math.sin(this.ship.heading);
      const lx = dxShip * cosH - dzShip * sinH;
      const lz = dxShip * sinH + dzShip * cosH;
      if (Math.abs(lx) < 2.65 && lz > -6.1 && lz < 6.2 && this.playerY >= this.ship.y + 0.5) {
        this.aboardShip = true;
        this.shipLocalX = lx;
        this.shipLocalZ = lz;
        if (this.progression.tutorialStep === 0) {
          this.progression.tutorialStep = 1;
        }
      }
    }

    // Ground elevation resolution (Boarded Warship Deck vs Player Ship Deck vs Dock vs Island Terrain vs Ocean Water)
    let floorY = -10;
    const dockY = getDockHeightAt(this.playerX, this.playerZ);
    const { height: terrainY } = getTerrainHeightAt(this.playerX, this.playerZ);
    if (boardedEntry) {
      const eWave = getWaveHeight(
        boardedEntry.state.x,
        boardedEntry.state.z,
        this.elapsed,
        getWeatherStormFactor(this.weather),
      );
      floorY = eWave + 1.85;
    } else if (this.aboardShip) {
      const sternBoost = this.shipLocalZ < -2.7 ? 0.72 : 0;
      floorY = this.ship.y + 1.56 + sternBoost;
    } else {
      floorY = Math.max(terrainY, dockY ?? -10);
    }

    const waveY = getWaveHeight(this.playerX, this.playerZ, this.elapsed, getWeatherStormFactor(this.weather));
    const waterFloorY = waveY - 1.12;
    const abyssFloor = getAbyssSeabedDepthAt(this.playerX, this.playerZ);
    const baseSeabed = abyssFloor ?? getSeabedHeightAt(this.playerX, this.playerZ);
    const seabedY = terrainY > -3.2 ? Math.max(baseSeabed, terrainY) : baseSeabed;

    if (!this.aboardShip && !boardedEntry && floorY < waveY - 0.85) {
      this.inWater = true;
      this.onGround = false;
      const diveHeld = this.keysHeld.has('KeyC') || this.keysHeld.has('ControlLeft') || this.keysHeld.has('ControlRight');
      const surfaceHeld = this.keysHeld.has('Space');
      const swimVertSpeed = 6.5 * divingStats.swimSpeedMult;

      // Apply V14 underwater current push (countered by Reinforced Diving Boots)
      const currentForce = evaluateCurrentForce(
        this.playerX,
        this.underwaterDepth,
        this.playerZ,
        divingStats.currentResist,
      );
      this.abyssCurrentName = currentForce.zoneName;
      if (currentForce.zoneName && this.isDiving) {
        this.playerX += currentForce.fx * dt;
        this.playerZ += currentForce.fz * dt;
      }

      if (diveHeld) {
        this.playerVy += (-swimVertSpeed - this.playerVy) * (1 - Math.exp(-8 * dt));
      } else if (surfaceHeld) {
        this.playerVy += (swimVertSpeed - this.playerVy) * (1 - Math.exp(-8 * dt));
      } else if (this.playerY < waterFloorY - 0.6) {
        // Smooth neutral buoyancy underwater
        this.playerVy *= Math.exp(-5.0 * dt);
      } else {
        // Bob naturally on ocean surface
        this.playerVy += (waterFloorY - this.playerY) * 14 * dt - this.playerVy * 5 * dt;
      }

      this.playerY += this.playerVy * dt;
      // Clamp cleanly between seabed and ocean surface (prevents falling through seabed!)
      if (this.playerY < seabedY + 0.45) {
        this.playerY = seabedY + 0.45;
        this.playerVy = Math.max(0, this.playerVy);
      }
      if (this.playerY > waterFloorY + 0.35 && !surfaceHeld) {
        this.playerY = waterFloorY + 0.35;
      } else if (this.playerY > waveY + 0.4) {
        this.playerY = waveY + 0.4;
      }

      this.underwaterDepth = Math.max(0, waveY - this.playerY - 0.9);
      this.isDiving = this.underwaterDepth > 0.65;
      if (this.isDiving && !this.abyssWasDiving) {
        this.progression.abyss.totalAbyssDives += 1;
        this.audio.playBubbleBurst();
        if (divingStats.hasLantern) this.lanternOn = true;
      }
      this.abyssWasDiving = this.isDiving;

      if (this.underwaterDepth > this.progression.abyss.deepestDepthMeters) {
        this.progression.abyss.deepestDepthMeters = Number(this.underwaterDepth.toFixed(1));
      }

      // Underwater bubble particles & breathing cadence when diving
      if (this.isDiving) {
        this.bubbleSpawnTimer -= dt;
        if (this.bubbleSpawnTimer <= 0) {
          this.bubbleSpawnTimer = 0.28;
          this.spawnBurst(this.playerX, this.playerY + 1.4, this.playerZ, 2, 0x9cf4ff, 1.4, 0.24, 0.55);
        }
      }
    } else {
      this.inWater = false;
      this.isDiving = false;
      this.abyssWasDiving = false;
      this.underwaterDepth = 0;
      this.abyssCurrentName = null;
      this.playerVy -= 24.5 * dt;
      this.playerY += this.playerVy * dt;
      if (this.playerY <= floorY) {
        if (!this.onGround && this.playerVy < -5) {
          this.squashY = 0.82;
          this.audio.playFootstep(false);
        }
        this.playerY = floorY;
        this.playerVy = 0;
        this.onGround = true;
      } else {
        this.onGround = false;
      }
    }

    // Evaluate V14 underwater hazards (Thermal Vents, Air Pockets, Coral Hazards, Diving Bells)
    const hazEval = this.isDiving
      ? evaluateUnderwaterHazards({
          x: this.playerX,
          y: this.playerY,
          z: this.playerZ,
          elapsedSec: this.elapsed,
          pressureResist: divingStats.pressureResist,
          dt,
        })
      : {
          inAirPocket: false,
          airPocketName: null,
          inThermalVent: false,
          inCoralHazard: false,
          hazardDamage: 0,
          nearestBell: null,
        };
    this.abyssInAirPocket = hazEval.inAirPocket;
    this.abyssInThermalVent = hazEval.inThermalVent;
    this.abyssInCoralHazard = hazEval.inCoralHazard;
    const nearBell = Boolean(hazEval.nearestBell && hazEval.nearestBell.distance < 7.5);

    // Step Enhanced V14 Oxygen, Depth Pressure & Air Pocket Survival
    const oxyRes = stepAbyssSurvival({
      oxygen: this.playerOxygen,
      depthBelowSurface: this.underwaterDepth,
      inWater: this.inWater,
      inAirPocket: this.abyssInAirPocket,
      nearDivingBell: nearBell,
      dt,
      stats: divingStats,
    });
    this.playerOxygen = oxyRes.oxygen;
    this.oxygenLow = oxyRes.lowWarning;
    if (oxyRes.lowWarning || oxyRes.pressureStatus === 'Crushing') {
      this.lowO2BeepTimer -= dt;
      if (this.lowO2BeepTimer <= 0) {
        this.lowO2BeepTimer = 1.45;
        this.audio.playUiClick();
      }
    }
    const envDmg = oxyRes.drowningDamage + oxyRes.pressureDamage + hazEval.hazardDamage;
    if (envDmg > 0) {
      this.playerHp = Math.max(0, this.playerHp - envDmg);
      if (this.playerHp <= 0) {
        this.triggerGameOver(
          oxyRes.pressureStatus === 'Crushing'
            ? 'Crushed by Abyssal Pressure! Upgrade Your Diving Suit [B] Before Descending Deeper.'
            : 'Ran Out of Air Beneath the Waves! Refill at Air Pockets, Diving Bells, or Surface Early.',
        );
        return;
      }
    }

    // Check Misty Island emerald hazard pools
    for (const pool of this.world.hazardPools) {
      if (Math.hypot(this.playerX - pool.x, this.playerZ - pool.z) < pool.radius && !this.aboardShip) {
        this.damagePlayer(8, 'Cursed Mist Pool');
      }
    }

    // Check Ashen Frontier volcanic lava & steam vent hazards
    const volc = evaluateVolcanicHazard(this.playerX, this.playerZ, this.elapsed);
    this.inVolcanicHazard = volc.inHazard && !this.aboardShip;
    if (this.inVolcanicHazard) {
      this.volcanicTickTimer -= dt;
      if (this.volcanicTickTimer <= 0) {
        this.volcanicTickTimer = 0.75;
        this.damagePlayer(Math.round(volc.damagePerSec * 0.75), volc.reason ?? 'Volcanic Heat');
      }
    }

    // Combat attacks (Left Click)
    if (this.mouseJustClicked && this.attackTimer <= 0) {
      if (this.equippedWeapon === 'cutlass') {
        this.performCutlassAttack();
      } else {
        this.performPistolShot();
      }
    }

    // Animate pirate character limbs synced to distance traveled
    const speedHoriz = Math.hypot(moveX, moveZ);
    this.walkDist += speedHoriz * dt;
    if (this.onGround && speedHoriz > 1.0 && this.walkDist - this.lastFootstepDist > 2.3) {
      this.lastFootstepDist = this.walkDist;
      this.audio.playFootstep(this.inWater);
    }

    const swingAmp = speedHoriz > 0.3 ? Math.min(0.85, speedHoriz * 0.085) : 0;
    const swimKick = this.inWater ? Math.sin(this.elapsed * 7.2) * (speedHoriz > 0.3 ? 0.65 : 0.25) : 0;
    const gait = this.inWater ? swimKick : Math.sin(this.walkDist * 2.4) * swingAmp;
    const idleBreath = speedHoriz <= 0.3 && !this.inWater ? Math.sin(this.elapsed * 2.2) * 0.035 : 0;

    this.playerRig.leftLeg.rotation.x = THREE.MathUtils.damp(this.playerRig.leftLeg.rotation.x, gait, 14, dt);
    this.playerRig.rightLeg.rotation.x = THREE.MathUtils.damp(this.playerRig.rightLeg.rotation.x, -gait, 14, dt);

    this.squashY += (1 - this.squashY) * (1 - Math.exp(-14 * dt));
    const squashXZ = 1 / Math.sqrt(Math.max(0.5, this.squashY));
    this.playerRig.bodyGroup.scale.set(squashXZ, this.squashY + idleBreath * 0.22, squashXZ);

    // Weapon, Shovel, Slash Trail & Lantern visuals
    const isDigging = this.digAnimTimer > 0;
    this.playerRig.shovel.visible = isDigging;
    this.playerRig.cutlass.visible = !isDigging && this.equippedWeapon === 'cutlass';
    this.playerRig.pistol.visible = !isDigging && this.equippedWeapon === 'pistol';
    this.playerRig.lanternGroup.visible = this.lanternOn;
    this.playerRig.lanternBulbMat.emissiveIntensity = this.lanternOn ? 2.1 : 0;
    if (this.playerRig.lanternLight) {
      this.playerRig.lanternLight.intensity = this.lanternOn ? 4.8 : 0;
    }

    // Sword slash arc trail flash
    if (this.slashTrailTimer > 0) {
      const p = 1 - this.slashTrailTimer / 0.24;
      this.playerRig.slashArcMesh.visible = true;
      const mat = this.playerRig.slashArcMesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.sin(p * Math.PI) * 0.85;
      const dir = this.attackCombo % 2 === 0 ? 1 : -1;
      this.playerRig.slashArcMesh.rotation.z = dir * (-0.9 + p * 2.2);
      this.playerRig.slashArcMesh.scale.setScalar(0.9 + p * 0.35);
    } else {
      this.playerRig.slashArcMesh.visible = false;
    }

    // Smooth damped arm animation across digging / attack slash / block / pistol / swimming / walking
    let targetRightArmX = -gait * 0.7 + idleBreath;
    let targetRightArmY = 0;
    let targetLeftArmX = this.lanternOn ? -1.1 : gait * 0.7 - idleBreath;
    let armDamp = 14;

    if (isDigging) {
      const p = 1 - this.digAnimTimer / 0.65;
      targetRightArmX = -0.6 - Math.sin(p * Math.PI * 2) * 0.85;
      targetLeftArmX = -0.8 - Math.sin(p * Math.PI * 2) * 0.55;
      armDamp = 24;
    } else if (this.attackTimer > 0 && this.equippedWeapon === 'cutlass') {
      const p = 1 - this.attackTimer / 0.32;
      targetRightArmX = -2.1 + Math.sin(p * Math.PI) * 2.5;
      targetRightArmY = (this.attackCombo % 2 === 0 ? 1 : -1) * (0.8 - p * 1.6);
      armDamp = 28;
    } else if (this.isBlocking) {
      targetRightArmX = -1.2;
      targetRightArmY = -0.85;
      targetLeftArmX = this.lanternOn ? -1.1 : -0.65;
      armDamp = 18;
    } else if (this.inWater) {
      const stroke = Math.sin(this.elapsed * 5.2);
      targetRightArmX = -1.35 + stroke * 0.55;
      targetLeftArmX = -1.35 - stroke * 0.55;
      armDamp = 10;
    } else if (this.equippedWeapon === 'pistol') {
      targetRightArmX = -1.45;
      armDamp = 16;
    }

    this.playerRig.rightArm.rotation.x = THREE.MathUtils.damp(this.playerRig.rightArm.rotation.x, targetRightArmX, armDamp, dt);
    this.playerRig.rightArm.rotation.y = THREE.MathUtils.damp(this.playerRig.rightArm.rotation.y, targetRightArmY, armDamp, dt);
    this.playerRig.leftArm.rotation.x = THREE.MathUtils.damp(this.playerRig.leftArm.rotation.x, targetLeftArmX, armDamp, dt);

    const swimLean = this.isDiving ? 0.36 : this.inWater ? 0.16 : 0;
    this.playerRig.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.root.rotation.x = THREE.MathUtils.damp(this.playerRig.root.rotation.x, swimLean, 8, dt);
    this.playerRig.root.rotation.y = this.playerHeading;
    this.playerRig.root.rotation.z = THREE.MathUtils.damp(this.playerRig.root.rotation.z, 0, 10, dt);
  }

  private updatePlayerAtHelm(dt: number): void {
    // Anchor player behind the ship's helm wheel
    this.aboardShip = true;
    this.shipLocalX = 0;
    this.shipLocalZ = -4.2;
    const cosH = Math.cos(this.ship.heading);
    const sinH = Math.sin(this.ship.heading);
    this.playerX = this.ship.x + this.shipLocalZ * sinH;
    this.playerZ = this.ship.z + this.shipLocalZ * cosH;
    this.playerY = this.ship.y + 2.34;
    this.playerHeading = this.ship.heading;

    this.playerRig.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.root.rotation.set(this.ship.pitch, this.ship.heading, this.ship.roll, 'YXZ');
    this.playerRig.leftLeg.rotation.x = 0;
    this.playerRig.rightLeg.rotation.x = 0;
    this.playerRig.leftArm.rotation.x = -1.05;
    this.playerRig.rightArm.rotation.x = -1.05;
    this.playerRig.cutlass.visible = false;
    this.playerRig.pistol.visible = false;

    // Gentle follow-behind camera yaw when sailing if player isn't manually rotating
    if (!this.isPointerLocked && !this.isRightDragging && !this.keysHeld.has('KeyQ')) {
      let diff = this.ship.heading - this.camYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.camYaw += diff * (1 - Math.exp(-2.1 * dt));
    }
  }

  private updatePlayerAtCannon(dt: number): void {
    this.aboardShip = true;
    const side = this.activeCannonSide ?? 'port';
    this.shipLocalX = side === 'port' ? 1.15 : -1.15;
    this.shipLocalZ = 1.9;
    const cosH = Math.cos(this.ship.heading);
    const sinH = Math.sin(this.ship.heading);
    this.playerX = this.ship.x + this.shipLocalX * cosH + this.shipLocalZ * sinH;
    this.playerZ = this.ship.z - this.shipLocalX * sinH + this.shipLocalZ * cosH;
    this.playerY = this.ship.y + 1.56;
    this.playerHeading = this.ship.heading + (side === 'port' ? Math.PI / 2 : -Math.PI / 2) + this.cannonAimYaw;

    this.playerRig.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.root.rotation.set(this.ship.pitch, this.playerHeading, this.ship.roll, 'YXZ');

    // Rotate active side cannons visually (barrel group tilts cleanly around pivot)
    const cannons = side === 'port' ? this.shipRig.portCannons : this.shipRig.starboardCannons;
    const barrels = side === 'port' ? this.shipRig.portCannonBarrels : this.shipRig.starboardCannonBarrels;
    const baseYaw = side === 'port' ? Math.PI / 2 : -Math.PI / 2;
    for (let i = 0; i < cannons.length; i++) {
      cannons[i].rotation.y = baseYaw + this.cannonAimYaw;
      barrels[i].rotation.x = -this.cannonAimPitch;
    }

    // Render ballistic cannon trajectory arc preview beads calibrated to selected ammo spec
    const ammoSpec = CANNON_AMMO_SPECS[this.progression.selectedAmmo];
    const trajMat = this.trajectoryMesh.material as THREE.MeshBasicMaterial;
    trajMat.color.set(ammoSpec.colorHex);

    const primaryCannon = cannons[0];
    primaryCannon.getWorldPosition(_v1);
    const worldYaw = this.ship.heading + baseYaw + this.cannonAimYaw;
    const speed = ammoSpec.speed;
    const cosP = Math.cos(this.cannonAimPitch);
    const vx = Math.sin(worldYaw) * cosP * speed;
    const vy = Math.sin(this.cannonAimPitch) * speed + 5.2;
    const vz = Math.cos(worldYaw) * cosP * speed;
    const startX = _v1.x + Math.sin(worldYaw) * 1.5;
    const startY = _v1.y + 0.65;
    const startZ = _v1.z + Math.cos(worldYaw) * 1.5;

    this.trajectoryMesh.visible = true;
    for (let i = 0; i < 16; i++) {
      const t = (i + 1) * 0.14;
      const px = startX + vx * t;
      const py = startY + vy * t - 0.5 * ammoSpec.gravity * t * t;
      const pz = startZ + vz * t;
      const dotScale = py > -0.6 ? Math.max(0.45, 1.05 - i * 0.035) : 0;
      _v3.set(px, py, pz);
      _scale.setScalar(dotScale);
      _quat.identity();
      _mat4.compose(_v3, _quat, _scale);
      this.trajectoryMesh.setMatrixAt(i, _mat4);
    }
    this.trajectoryMesh.instanceMatrix.needsUpdate = true;

    if (this.cannonReloadTimer > 0) {
      this.cannonReloadTimer = Math.max(0, this.cannonReloadTimer - dt);
      if (this.cannonReloadTimer <= 0) {
        this.cannonLoaded = true;
      }
    }

    // Fire Cannon Broadside (Left Click or Space)
    if ((this.mouseJustClicked || this.keysJustPressed.has('Space')) && this.cannonLoaded) {
      this.firePlayerCannon(side);
    }
  }

  private firePlayerCannon(side: 'port' | 'starboard'): void {
    let ammoType = this.progression.selectedAmmo;
    if (this.mpClient && this.mpActiveShipId) {
      // In Shared Ocean multiplayer, send firing intent to authoritative server (server validates ammo, cooldown & ballistics)
      this.mpClient.send({
        type: 'ship:cannon_fire',
        shipId: this.mpActiveShipId,
        side,
        ammoType,
        aimYawOffset: this.cannonAimYaw,
        aimPitch: this.cannonAimPitch,
      });
      this.cannonLoaded = false;
      this.cannonReloadDuration = 2.2;
      this.cannonReloadTimer = 2.2;
      if (side === 'port') this.cannonRecoilPort = 0.45;
      else this.cannonRecoilStarboard = 0.45;
      return;
    }
    if (getAmmoStockCount(this.progression, ammoType) <= 0) {
      if (ammoType !== 'standard' && this.progression.cannonballs > 0) {
        ammoType = 'standard';
        this.progression.selectedAmmo = 'standard';
        this.notify('Switched to Standard Shot', 'Out of special ordnance — loaded iron cannonballs.', 'info');
      } else {
        this.notify('Out of Cannonballs!', 'Buy ordnance at Tortuga Shipwright or Merchant Vessel.', 'danger');
        return;
      }
    }
    consumeAmmoStock(this.progression, ammoType);
    const ammoSpec = CANNON_AMMO_SPECS[ammoType];
    const stats = getUpgradeStats(this.progression.upgrades, this.progression);
    const combatSpec = COMBAT_SPECIALIZATIONS[this.progression.endgame.combatSpecialization] ?? COMBAT_SPECIALIZATIONS.cutlass;
    const crewFactor = 0.72 + 0.28 * (this.ship.crewReadiness / 100);
    const gunnerBonus = this.activeStationRole === 'gunner' ? 0.86 : 1.0;
    const crewGunnerMult = 1 - getCrewBonuses(this.progression.society.crew).reloadPct / 100;

    this.cannonLoaded = false;
    this.cannonReloadDuration = Math.max(
      0.62,
      (1.48 * ammoSpec.reloadMult * gunnerBonus * crewGunnerMult * combatSpec.cannonReloadMult) /
        (stats.cannonMultiplier * crewFactor),
    );
    this.cannonReloadTimer = this.cannonReloadDuration;

    if (side === 'port') {
      this.cannonRecoilPort = ammoType === 'heavy' ? 0.58 : 0.45;
    } else {
      this.cannonRecoilStarboard = ammoType === 'heavy' ? 0.58 : 0.45;
    }

    const cannons = side === 'port' ? this.shipRig.portCannons : this.shipRig.starboardCannons;
    const salvoCount = Math.max(1, Math.min(3, stats.salvoSize));
    const baseYaw = side === 'port' ? Math.PI / 2 : -Math.PI / 2;
    const worldYaw = this.ship.heading + baseYaw + this.cannonAimYaw;
    const speed = ammoSpec.speed;
    const cosP = Math.cos(this.cannonAimPitch);
    const fwdX = Math.sin(this.ship.heading);
    const fwdZ = Math.cos(this.ship.heading);

    for (let s = 0; s < salvoCount; s++) {
      const cMesh = cannons[s % cannons.length];
      cMesh.getWorldPosition(_v1);
      const deckOffset = salvoCount === 1 ? 0 : (s - (salvoCount - 1) * 0.5) * 1.9;
      const spreadYaw = worldYaw + (s - (salvoCount - 1) * 0.5) * 0.022;
      const vx = Math.sin(spreadYaw) * cosP * speed;
      const vy = Math.sin(this.cannonAimPitch) * speed + 5.2;
      const vz = Math.cos(spreadYaw) * cosP * speed;
      const mx = _v1.x + fwdX * deckOffset * 0.35 + Math.sin(spreadYaw) * 1.45;
      const my = _v1.y + 0.65;
      const mz = _v1.z + fwdZ * deckOffset * 0.35 + Math.cos(spreadYaw) * 1.45;

      this.fireProjectile(
        true,
        'cannon',
        mx,
        my,
        mz,
        vx,
        vy,
        vz,
        Math.round(ammoSpec.hullDamage * stats.cannonMultiplier),
        ammoType,
        ammoSpec.gravity,
      );
      this.spawnBurst(mx, my + 0.05, mz, 10, ammoSpec.trailColorHex, 6.2, 1.3, 0.52);
    }

    if (ammoType === 'heavy') {
      this.audio.playHeavyCannon();
    } else if (ammoType === 'chain') {
      this.audio.playChainShot();
    } else if (ammoType === 'incendiary') {
      this.audio.playCannonFire();
      this.audio.playFireIgnite();
    } else {
      this.audio.playCannonFire();
    }

    this.cameraTrauma = Math.min(1, this.cameraTrauma + (ammoType === 'heavy' ? 0.58 : 0.42));
    this.emitHudSnapshot();
  }

  private performCutlassAttack(): void {
    const combatSpec = COMBAT_SPECIALIZATIONS[this.progression.endgame.combatSpecialization] ?? COMBAT_SPECIALIZATIONS.cutlass;
    this.attackTimer = 0.32 * combatSpec.cutlassCooldownMult;
    this.slashTrailTimer = 0.24;
    this.comboResetTimer = 0.85;
    this.attackCombo = (this.attackCombo % 3) + 1;
    this.audio.playSwordSwing(this.attackCombo);

    const dmg = this.attackCombo === 3 ? 34 : 22;
    let hitAny = false;
    const fwdX = Math.sin(this.playerHeading);
    const fwdZ = Math.cos(this.playerHeading);

    const targets = this.boardingTargetId ? this.boardingCrew : this.skeletons;
    for (const sk of targets) {
      if (sk.state === 'ko') continue;
      const dx = sk.x - this.playerX;
      const dz = sk.z - this.playerZ;
      const dist = Math.hypot(dx, dz);
      if (dist < 3.6) {
        const dot = (dx * fwdX + dz * fwdZ) / Math.max(0.001, dist);
        if (dot > 0.12 || dist < 1.5) {
          this.damageSkeleton(sk, dmg, fwdX, fwdZ);
          hitAny = true;
        }
      }
    }

    // Underwater melee combat against hostile Reef Sharks, Moray Eels, and The Abyssal Guardian!
    if (this.isDiving || this.inWater) {
      for (const critter of this.world.frontier.underwaterWildlife) {
        if (!critter.alive || !critter.hostile) continue;
        const d3 = Math.hypot(critter.x - this.playerX, critter.y - this.playerY, critter.z - this.playerZ);
        if (d3 < 5.0) {
          this.damageUnderwaterCreature(critter.id, dmg);
          hitAny = true;
        }
      }
      if (this.abyssalGuardian.alive) {
        const bgDist = Math.hypot(
          this.abyssalGuardian.x - this.playerX,
          this.abyssalGuardian.y - this.playerY,
          this.abyssalGuardian.z - this.playerZ,
        );
        if (bgDist < 8.5) {
          this.hitAbyssalGuardian(dmg);
          hitAny = true;
        }
      }
      if (this.drownedKingBoss.active && this.drownedKingBoss.alive) {
        const dkDist = Math.hypot(
          this.drownedKingBoss.x - this.playerX,
          this.drownedKingBoss.y - this.playerY,
          this.drownedKingBoss.z - this.playerZ,
        );
        if (dkDist < 8.8) {
          this.hitDrownedKingBoss(dmg);
          hitAny = true;
        }
      }
      // V14 Endless Abyss creatures & 3 Underwater Bosses melee hits
      for (const cr of this.abyssCreatures) {
        if (!cr.alive) continue;
        const spec = MARINE_SPECIES[cr.speciesId];
        if (spec.attackDamage <= 0) continue; // protect peaceful wildlife from accidental swings
        const d3 = Math.hypot(cr.x - this.playerX, cr.y - this.playerY, cr.z - this.playerZ);
        if (d3 < 5.4) {
          this.damageAbyssCreature(cr, dmg);
          hitAny = true;
        }
      }
      for (const bId of ABYSS_BOSS_ORDER) {
        const b = this.abyssBosses[bId];
        if (!b.alive) continue;
        const d3 = Math.hypot(b.x - this.playerX, b.y - this.playerY, b.z - this.playerZ);
        if (d3 < 9.5) {
          this.hitAbyssBoss(bId, dmg);
          hitAny = true;
        }
      }
    }

    // Story Boss B: Morgan Blacktide melee duel check on Skull Reach
    if (this.morganBoss.active && this.morganBoss.alive && !this.aboardShip) {
      const mDist = Math.hypot(this.morganBoss.x - this.playerX, this.morganBoss.z - this.playerZ);
      if (mDist < 4.8) {
        this.hitMorganBoss(dmg);
        hitAny = true;
      }
    }

    // V13 On-Foot Coastal Fortress Garrison Assault melee hit check
    if (!this.aboardShip && this.progression.fleet) {
      for (const fId of FORTRESS_ORDER) {
        const fort = this.progression.fleet.fortresses[fId];
        if (!fort || fort.controllingFaction === 'free_sailors' || fort.garrisonRemaining <= 0) continue;
        if (Math.hypot(this.playerX - fort.x, this.playerZ - fort.z) < 22) {
          fort.garrisonRemaining = Math.max(0, fort.garrisonRemaining - 1);
          hitAny = true;
          this.audio.playSwordHit();
          this.spawnBurst(this.playerX + fwdX * 2, this.playerY + 1.2, this.playerZ + fwdZ * 2, 12, 0xffcc66, 6.2, 0.8, 0.5);
          this.pushDamageFeedback(dmg, `${fort.name} Garrison`, this.attackCombo === 3, false);
          if (fort.garrisonRemaining === 0) {
            this.notify(
              `${fort.name} Garrison Cleared!`,
              'Approach the central Command Keep and press [E] to capture the fortress!',
              'quest',
            );
          }
          this.emitHudSnapshot();
          break;
        }
      }
    }

    if (hitAny) {
      this.simHitstop = this.attackCombo === 3 ? 0.055 : 0.032;
      this.cameraTrauma = Math.min(1, this.cameraTrauma + (this.attackCombo === 3 ? 0.28 : 0.15));
      this.audio.playSwordHit();
    }
  }

  private performPistolShot(): void {
    if (this.pistolReloadTimer > 0) return;
    if (this.progression.pistolLoaded <= 0) {
      this.handleReload();
      return;
    }
    this.progression.pistolLoaded -= 1;
    this.attackTimer = 0.42;
    this.audio.playPistolShot();
    this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.16);

    // Fire along camera look direction
    const yaw = this.camYaw;
    const pitch = THREE.MathUtils.clamp(-this.camPitch + 0.08, -0.35, 0.35);
    this.playerHeading = yaw;

    const speed = 64;
    const vx = Math.sin(yaw) * Math.cos(pitch) * speed;
    const vy = Math.sin(pitch) * speed;
    const vz = Math.cos(yaw) * Math.cos(pitch) * speed;

    const pistolSpec = COMBAT_SPECIALIZATIONS[this.progression.endgame.combatSpecialization] ?? COMBAT_SPECIALIZATIONS.cutlass;
    this.fireProjectile(
      true,
      'pistol',
      this.playerX + Math.sin(yaw) * 0.9,
      this.playerY + 1.48,
      this.playerZ + Math.cos(yaw) * 0.9,
      vx,
      vy,
      vz,
      Math.round(36 * pistolSpec.pistolDamageMult),
    );
    this.spawnBurst(this.playerX + Math.sin(yaw) * 1.1, this.playerY + 1.5, this.playerZ + Math.cos(yaw) * 1.1, 6, 0xffe082, 3.8, 0.55, 0.3);
    this.emitHudSnapshot();
  }

  private handleReload(): void {
    if (this.controlMode === 'cannon') {
      if (!this.cannonLoaded && this.cannonReloadTimer <= 0) {
        this.cannonReloadTimer = 1.2;
      }
      return;
    }
    if (this.equippedWeapon === 'pistol' && this.progression.pistolLoaded < 6 && this.progression.pistolAmmo > 0 && this.pistolReloadTimer <= 0) {
      const combatSpec = COMBAT_SPECIALIZATIONS[this.progression.endgame.combatSpecialization] ?? COMBAT_SPECIALIZATIONS.cutlass;
      this.pistolReloadTimer = 1.15 * combatSpec.pistolReloadMult;
      this.audio.playUiClick();
      this.emitHudSnapshot();
    }
  }

  private startDamageControl(requested: 'hull' | 'sails' | 'fire' | 'bail'): void {
    if (this.ship.hull <= 0) {
      this.notify('Ship Sinking', 'Too late — hull integrity lost!', 'danger');
      return;
    }
    if (this.repairKind) return; // Already performing timed damage control

    let kind = requested;
    if (kind === 'hull') {
      const hasLeak = this.ship.leaks.some((l) => l.active);
      if (!hasLeak && this.ship.hull >= this.ship.maxHull && this.ship.sailIntegrity < 98) {
        kind = 'sails';
      } else if (!hasLeak && this.ship.hull >= this.ship.maxHull) {
        this.notify('Ship Sound', 'Hull and sails are already in top condition.', 'info');
        return;
      }
      if (this.progression.planks <= 0) {
        this.notify('Out of Planks', 'Restock wooden planks at Tortuga Shipwright.', 'danger');
        return;
      }
    } else if (kind === 'fire') {
      if (this.ship.fireLevel <= 0) {
        this.notify('No Deck Fires', 'All clear — no flames aboard The Seafarer.', 'info');
        return;
      }
    } else if (kind === 'bail') {
      if (this.ship.waterLevel <= 0.5) {
        this.notify('Bilge Dry', 'No floodwater to bail.', 'info');
        return;
      }
    }

    this.activeStationRole = 'repair_crew';
    const baseDur = kind === 'hull' ? 0.7 : kind === 'sails' ? 0.65 : kind === 'fire' ? 0.58 : 0.5;
    const roleMult = this.activeStationRole === 'repair_crew' ? 0.75 : 1.0;
    this.repairKind = kind;
    this.repairDuration = baseDur * roleMult;
    this.repairTimer = this.repairDuration;
    this.audio.playUiClick();
    this.emitHudSnapshot();
  }

  private updateDamageControl(dt: number): void {
    if (!this.repairKind) return;
    if (!this.aboardShip) {
      this.repairKind = null;
      this.repairTimer = 0;
      return;
    }
    this.repairTimer -= dt;
    if (this.repairTimer > 0) return;

    const kind = this.repairKind;
    this.repairKind = null;
    this.repairTimer = 0;

    if (kind === 'hull') {
      this.handleRepairLeak();
    } else if (kind === 'sails') {
      const res = repairShipSails(this.ship, this.progression);
      if (res.repaired) {
        this.audio.playSailBillow();
        this.spawnBurst(this.playerX, this.playerY + 2.2, this.playerZ, 8, 0xf2e8cf, 3.6, 0.55, 0.45);
        this.notify('Sails Mended', res.message, 'info');
        this.saveProgress();
      } else {
        this.notify('Sail Repair', res.message, 'info');
      }
      this.emitHudSnapshot();
    } else if (kind === 'fire') {
      if (this.mpClient && this.mpActiveShipId) {
        this.mpClient.send({ type: 'ship:extinguish', shipId: this.mpActiveShipId });
        this.audio.playFireExtinguish();
        this.emitHudSnapshot();
        return;
      }
      const res = extinguishShipFire(this.ship);
      if (res.extinguished) {
        this.audio.playFireExtinguish();
        this.spawnBurst(this.playerX, this.playerY + 1.4, this.playerZ, 14, 0xd8f1ff, 5.2, 0.9, 0.6);
        this.notify('Fire Control', res.message, 'info');
      } else {
        this.notify('Fire Control', res.message, 'info');
      }
      this.emitHudSnapshot();
    } else if (kind === 'bail') {
      this.handleBailWater();
    }
  }

  private handleRepairLeak(): void {
    if (this.mpClient && this.mpActiveShipId) {
      this.mpClient.send({ type: 'ship:repair', shipId: this.mpActiveShipId });
      this.audio.playRepair();
      this.emitHudSnapshot();
      return;
    }
    const res = repairShipLeak(this.ship, this.progression);
    if (res.repaired) {
      this.audio.playRepair();
      this.spawnBurst(this.playerX, this.playerY + 0.6, this.playerZ, 8, 0xd4a36a, 3.2, 0.5, 0.45);
      this.notify('Hull Repaired', res.message, 'info');
      this.saveProgress();
    } else {
      this.notify('Repair', res.message, 'info');
    }
    this.emitHudSnapshot();
  }

  private handleBailWater(): void {
    if (this.mpClient && this.mpActiveShipId) {
      this.mpClient.send({ type: 'ship:bail', shipId: this.mpActiveShipId });
      this.audio.playWaterSplash();
      this.emitHudSnapshot();
      return;
    }
    const res = bailShipWater(this.ship);
    if (res.bailed) {
      this.audio.playWaterSplash();
      this.spawnBurst(this.playerX, this.playerY + 1.1, this.playerZ, 10, 0x8be2ff, 4.5, 0.7, 0.45);
      this.notify('Water Bailed', `Cleared ${Math.round(res.amount)}% bilge seawater.`, 'info');
    }
    this.emitHudSnapshot();
  }

  private damageSkeleton(sk: SkeletonEnemy, damage: number, knockX: number, knockZ: number): void {
    const isBoardingDefender = sk.id.startsWith('board_');
    sk.hp = Math.max(0, sk.hp - damage);
    sk.hitFlash = 0.14;
    if (!isBoardingDefender) {
      sk.x += knockX * 0.9;
      sk.z += knockZ * 0.9;
    }
    this.spawnBurst(sk.x, sk.y + 1.3, sk.z, 10, 0xf2e8cf, 5.2, 0.55, 0.45);
    const label = isBoardingDefender
      ? sk.archetype === 'captain'
        ? this.boardingTargetId === 'warship_admiral'
          ? 'The Dread Admiral'
          : 'Enemy Captain'
        : 'Enemy Deckhand'
      : sk.archetype === 'captain'
        ? 'Captain Marrow'
        : 'Skeleton';
    this.pushDamageFeedback(damage, label, damage >= 32, false);

    if (sk.hp <= 0) {
      sk.state = 'ko';
      sk.koTimer = 0.45;
      sk.respawnTimer = sk.archetype === 'captain' ? 55 : 28;
      sk.rig.telegraphRing.visible = false;
      this.audio.playEnemyRattle();

      if (isBoardingDefender) {
        this.progression.gold += sk.archetype === 'captain' ? 85 : 25;
        awardXp(this.progression, sk.archetype === 'captain' ? 95 : 30);
        const remaining = this.boardingCrew.filter((c) => c.state !== 'ko').length;
        if (remaining === 0) {
          this.completeBoardingCapture();
        } else {
          this.notify(`${label} Defeated!`, `${remaining} enemy defender${remaining > 1 ? 's' : ''} left on deck.`, 'info');
          this.emitHudSnapshot();
        }
        return;
      }

      const goldDrop = sk.archetype === 'captain' ? 140 : 28;
      const xpDrop = sk.archetype === 'captain' ? 160 : 45;
      this.progression.gold += goldDrop;
      this.progression.stats.skeletonsDefeated += 1;
      recordEnemyDefeat(
        this.progression,
        sk.archetype === 'captain'
          ? 'captain_marrow'
          : sk.archetype === 'skirmisher'
            ? 'skeleton_skirmisher'
            : 'skeleton_pirate',
      );
      const lvl = awardXp(this.progression, xpDrop);

      if (sk.archetype === 'captain') {
        const loot = collectTreasure(this.progression, 'gold_chest', `boss_${Date.now()}`);
        this.notify(
          'Captain Marrow Defeated!',
          loot.added ? `+${goldDrop}g & Captain's Gold Hoard claimed!` : `+${goldDrop} Gold · +${xpDrop} XP`,
          'gold',
        );
      } else {
        this.notify('Skeleton Defeated', `+${goldDrop} Gold · +${xpDrop} XP`, 'info');
      }

      const qRes = advanceQuestProgress(this.progression, 'quest_skeleton_trouble', 1);
      if (qRes.completedNow) {
        this.notify(`Quest Complete: ${qRes.questTitle}`, `+${qRes.rewardGold} Gold`, 'quest');
      }
      if (lvl.leveledUp || qRes.leveledUp) {
        this.notify(`Rank Up: ${this.progression.rankTitle}!`, `Level ${this.progression.level}`, 'quest');
      }
      this.saveProgress();
      this.emitHudSnapshot();
    }
  }

  private damagePlayer(amount: number, source: string): void {
    if (this.playerHurtCooldown > 0 || this.mode !== 'playing') return;
    const finalDmg = this.isBlocking ? Math.round(amount * 0.35) : amount;
    this.playerHp = Math.max(0, this.playerHp - finalDmg);
    this.playerHurtCooldown = 0.65;
    this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.35);
    this.audio.playSwordHit();
    this.pushDamageFeedback(finalDmg, this.isBlocking ? `Blocked (${source})` : source, false, true);

    if (this.playerHp <= 0) {
      this.triggerGameOver(`Defeated by ${source}`);
    } else {
      this.emitHudSnapshot();
    }
  }

  private triggerGameOver(reason: string): void {
    this.mode = 'gameover';
    document.body.dataset.state = 'gameover';
    this.exitPointerLock();
    this.keysHeld.clear();
    this.notify('Voyage Ended', reason, 'danger');
    this.callbacks.onModeChange('gameover');
    this.emitHudSnapshot();
  }

  private updateSkeletons(dt: number): void {
    let activeAttackers = 0;

    for (const sk of this.skeletons) {
      if (sk.state === 'ko') {
        if (sk.koTimer > 0) {
          sk.koTimer -= dt;
          sk.rig.body.rotation.x = (1 - Math.max(0, sk.koTimer) / 0.45) * (Math.PI / 2);
          sk.rig.root.position.y = sk.y - (1 - Math.max(0, sk.koTimer) / 0.45) * 0.5;
        } else {
          sk.rig.root.visible = false;
          sk.respawnTimer -= dt;
          if (sk.respawnTimer <= 0) {
            sk.hp = sk.maxHp;
            sk.x = sk.homeX;
            sk.z = sk.homeZ;
            sk.y = Math.max(1.2, getTerrainHeightAt(sk.x, sk.z).height);
            sk.state = 'patrol';
            sk.rig.body.rotation.x = 0;
            sk.rig.root.visible = true;
          }
        }
        continue;
      }

      // Hit flash emissive decay
      if (sk.hitFlash > 0) {
        sk.hitFlash -= dt;
        sk.rig.boneMat.emissive.setHex(0xffffff);
        sk.rig.boneMat.emissiveIntensity = 0.9;
      } else {
        sk.rig.boneMat.emissive.setHex(0x000000);
        sk.rig.boneMat.emissiveIntensity = 0;
      }

      const dx = this.playerX - sk.x;
      const dz = this.playerZ - sk.z;
      const dist = Math.hypot(dx, dz);
      const detectRange = sk.archetype === 'captain' ? 28 : 22;

      if (dist < detectRange && !this.aboardShip && !this.inWater) {
        sk.heading = Math.atan2(dx, dz);

        if (sk.state === 'windup') {
          sk.stateTimer -= dt;
          sk.rig.telegraphRing.visible = true;
          const pulse = 0.85 + Math.sin(this.elapsed * 22) * 0.2;
          sk.rig.telegraphRing.scale.setScalar(pulse);
          sk.rig.rightArm.rotation.x = -2.4;

          if (sk.stateTimer <= 0) {
            sk.rig.telegraphRing.visible = false;
            if (sk.archetype === 'skirmisher') {
              // Ranged musket shot
              const spd = 34;
              this.fireProjectile(
                false,
                'musket',
                sk.x,
                sk.y + 1.5,
                sk.z,
                (dx / Math.max(0.1, dist)) * spd,
                0.5,
                (dz / Math.max(0.1, dist)) * spd,
                13,
              );
              this.audio.playPistolShot();
            } else if (dist < (sk.archetype === 'captain' ? 3.8 : 2.9)) {
              this.damagePlayer(
                sk.archetype === 'captain' ? 24 : 14,
                sk.archetype === 'captain' ? 'Captain Marrow' : 'Skeleton Pirate',
              );
            }
            sk.state = 'recover';
            sk.stateTimer = sk.archetype === 'captain' ? 1.05 : 0.85;
          }
        } else if (sk.state === 'recover') {
          sk.stateTimer -= dt;
          sk.rig.rightArm.rotation.x = -0.3;
          if (sk.stateTimer <= 0) sk.state = 'chase';
        } else {
          // 3 distinct AI movement policies
          const idealRange = sk.archetype === 'skirmisher' ? 13.5 : sk.archetype === 'captain' ? 3.1 : 2.3;
          const spd = sk.archetype === 'captain' ? 5.6 : sk.archetype === 'skirmisher' ? 4.4 : 5.1;

          if (sk.archetype === 'skirmisher' && dist < 8.5) {
            // Kiter backs away while staying on solid island ground
            const nx = sk.x - (dx / Math.max(0.1, dist)) * spd * dt;
            const nz = sk.z - (dz / Math.max(0.1, dist)) * spd * dt;
            if (getTerrainHeightAt(nx, nz).height > 0.35) {
              sk.x = nx;
              sk.z = nz;
              sk.walkPhase += spd * dt;
            }
          } else if (dist > idealRange) {
            const nx = sk.x + (dx / Math.max(0.1, dist)) * spd * dt;
            const nz = sk.z + (dz / Math.max(0.1, dist)) * spd * dt;
            if (getTerrainHeightAt(nx, nz).height > 0.35) {
              sk.x = nx;
              sk.z = nz;
              sk.walkPhase += spd * dt;
            }
          } else if (activeAttackers < 3) {
            activeAttackers++;
            sk.state = 'windup';
            sk.stateTimer = sk.archetype === 'captain' ? 0.65 : sk.archetype === 'skirmisher' ? 0.72 : 0.45;
            this.audio.playEnemyRattle();
          }
        }
      } else {
        // Gentle patrol loop around home anchor (clamped to dry land)
        sk.state = 'patrol';
        sk.rig.telegraphRing.visible = false;
        const pAngle = this.elapsed * 0.45 + sk.homeX;
        const tx = sk.homeX + Math.cos(pAngle) * 4.5;
        const tz = sk.homeZ + Math.sin(pAngle) * 4.5;
        const pdx = tx - sk.x;
        const pdz = tz - sk.z;
        const pd = Math.hypot(pdx, pdz);
        if (pd > 0.3) {
          const nx = sk.x + (pdx / pd) * 2.2 * dt;
          const nz = sk.z + (pdz / pd) * 2.2 * dt;
          if (getTerrainHeightAt(nx, nz).height > 0.35) {
            sk.x = nx;
            sk.z = nz;
          }
          sk.heading = Math.atan2(pdx, pdz);
          sk.walkPhase += 2.2 * dt;
        }
      }

      sk.y = Math.max(1.1, getTerrainHeightAt(sk.x, sk.z).height);
      sk.rig.root.position.set(sk.x, sk.y, sk.z);
      sk.rig.root.rotation.y = sk.heading;

      const stride = Math.sin(sk.walkPhase * 2.6) * 0.55;
      sk.rig.leftLeg.rotation.x = stride;
      sk.rig.rightLeg.rotation.x = -stride;
      if (sk.state !== 'windup') {
        sk.rig.rightArm.rotation.x = -stride * 0.5;
      }

      // Billboard HP bar toward camera
      sk.rig.hpBarGroup.lookAt(this.camera.position);
      sk.rig.hpBarFill.scale.x = Math.max(0.001, sk.hp / sk.maxHp);
      sk.rig.hpBarGroup.visible = sk.hp < sk.maxHp || dist < 16;
    }
  }

  private getReaverWarship(): EnemyWarshipState {
    const found = this.warships.find((w) => w.state.id === 'warship_reaver') ?? this.warships[0];
    return found.state;
  }

  private getDreadAdmiralWarship(): EnemyWarshipState | null {
    const found = this.warships.find((w) => w.state.id === 'warship_admiral');
    return found ? found.state : null;
  }

  private resetWarshipFleet(): void {
    this.admiralHornPlayed = false;
    for (const entry of this.warships) {
      const s = entry.state;
      const spec = ENEMY_WARSHIP_SPECS[s.shipClass];
      s.alive = true;
      s.boarded = false;
      s.hp = spec.maxHp;
      s.maxHp = spec.maxHp;
      s.sailIntegrity = 100;
      s.fireLevel = 0;
      s.aiState = 'patrol';
      s.bossPhase = 1;
      s.sinkingTimer = 0;
      s.respawnTimer = 0;
      s.x = s.patrolCenterX + Math.cos(s.orbitAngle) * s.patrolRadiusX;
      s.z = s.patrolCenterZ + Math.sin(s.orbitAngle) * s.patrolRadiusZ;
      entry.rig.root.rotation.set(0, s.heading, 0);
      entry.rig.root.visible = true;
      entry.rig.fireGroup.visible = false;
    }
  }

  private handleWarshipDefeated(entry: { state: EnemyWarshipState; rig: WarshipRig }, capturedByBoarding: boolean): void {
    const es = entry.state;
    const spec = ENEMY_WARSHIP_SPECS[es.shipClass];
    es.alive = false;
    es.boarded = capturedByBoarding;
    es.aiState = 'sinking';
    es.sinkingTimer = 3.6;
    es.respawnTimer = spec.respawnDelay;

    const bonusMult = capturedByBoarding ? 1.35 : 1.0;
    const goldEarned = Math.round(spec.goldReward * bonusMult);
    const xpEarned = Math.round(spec.xpReward * bonusMult);
    this.progression.stats.shipsSunk += 1;
    advanceRepeatableProgress(this.progression, 'daily_corsair_bounty', 1);
    advanceQuestProgress(this.progression, 'quest_legend_admiral_stand', 1);
    if (this.progression.endgame.activeTrialId === 'trial_last_armada') {
      const t = this.progression.endgame.trials.trial_last_armada;
      const objId = t.objectivesDone.includes('sink_armada_1') ? 'sink_armada_2' : 'sink_armada_1';
      const tRes = progressLegendsTrialObjective(this.progression, 'trial_last_armada', objId, this.elapsed);
      if (tRes.completedTrialNow) {
        this.notify(
          `Legends Trial Complete (${tRes.tierEarned})!`,
          `The Last Armada cleared! +${tRes.rewardGold}g · +${tRes.rewardXp} XP`,
          'quest',
        );
      }
    }
    this.triggerCampaignObjective('ch7_sink_dread_vessels', es.shipClass === 'dread_admiral' ? 2 : 1);
    if (capturedByBoarding) {
      this.progression.stats.shipsBoarded += 1;
    }
    const routeSec = onWorldSimWarshipDefeated(this.progression, es.x, es.z);
    this.notify(
      'Trade Lane Security Improved',
      `${routeSec.routeLabel} security rose to ${routeSec.newSecurity}%.`,
      'info',
    );
    const advCombat = onAdventureCombatProgress(this.progression, 'warship', 1);
    if (advCombat.updated && advCombat.message) {
      this.notify(
        advCombat.stageCompleted ? 'Adventure Stage Complete!' : 'Adventure Combat Progress',
        advCombat.message,
        advCombat.stageCompleted ? 'quest' : 'discovery',
      );
    }
    const ivWar = progressInfiniteVoyageByEvent(this.progression, {
      kind: 'defeat_warship',
      x: es.x,
      z: es.z,
      amount: 1,
    });
    if (ivWar.advanced) {
      this.notify(
        ivWar.readyToClaim ? 'Infinite Voyage Complete!' : 'Infinite Voyage Progress',
        ivWar.completedStepTitle ?? 'Hostile vessel defeated toward voyage objective.',
        ivWar.readyToClaim ? 'gold' : 'quest',
      );
    }
    this.progression.gold += goldEarned;
    const lvl = awardXp(this.progression, xpEarned);
    recordEnemyDefeat(this.progression, spec.bestiaryId);
    this.spawnFloatingLoot(es.x, es.z, spec.lootTier);
    if (es.shipClass === 'galleon' || es.shipClass === 'dread_admiral') {
      this.spawnFloatingLoot(es.x + 5, es.z - 4, 'gold_chest');
    }

    this.audio.playTreasureFanfare();
    const verb = capturedByBoarding ? 'Boarded & Captured' : 'Sunk';
    this.notify(
      `${es.name} ${verb}!`,
      `+${goldEarned} Gold · +${xpEarned} XP & floating salvage dropped!`,
      'gold',
    );

    if (capturedByBoarding) {
      const boardAch = unlockAchievement(this.progression, 'master_boarder');
      if (boardAch.unlocked && boardAch.title) {
        this.notify(`Achievement Unlocked: ${boardAch.title}`, 'Recorded in Captain’s Logbook.', 'discovery');
      }
    }

    if (this.progression.stats.shipsSunk >= 3) {
      const fleetAch = unlockAchievement(this.progression, 'fleet_breaker');
      if (fleetAch.unlocked && fleetAch.title) {
        this.notify(`Achievement Unlocked: ${fleetAch.title}`, '3+ enemy warships defeated!', 'discovery');
      }
    }

    if (es.shipClass === 'dread_admiral') {
      this.progression.stats.dreadAdmiralDefeated = true;
      this.progression.livingWorld.bossDefeats.ghost_admiral += 1;
      const bossRec = recordBossVictory(
        this.progression,
        'ghost_admiral',
        Math.max(45, 110),
        this.ship.hull / Math.max(1, this.ship.maxHull),
      );
      if (bossRec.bonusGold > 0) {
        this.notify(
          `Mythic Tide Victory (Grade ${bossRec.grade})!`,
          `The Ghost Admiral vanquished in Challenge Mode! +${bossRec.bonusGold}g`,
          'quest',
        );
      }
      this.progression.campaign = recordStoryBossDefeat(this.progression.campaign, 'ghost_admiral');
      const bossAch = unlockAchievement(this.progression, 'dread_admiral_bane');
      if (bossAch.unlocked && bossAch.title) {
        this.notify(`Achievement Unlocked: ${bossAch.title}`, 'Flagship of the Dread Fleet defeated!', 'quest');
      }
      if (!this.progression.upgrades.ownedIds.includes('flag_dread_admiral')) {
        this.progression.upgrades.ownedIds.push('flag_dread_admiral');
      }
      if (!this.progression.upgrades.ownedIds.includes('figurehead_dread_sovereign')) {
        this.progression.upgrades.ownedIds.push('figurehead_dread_sovereign');
      }
      const qAdm = advanceQuestProgress(this.progression, 'quest_dread_admiral', 1);
      if (qAdm.completedNow) {
        this.notify(
          `Voyage Complete: ${qAdm.questTitle}`,
          `+${qAdm.rewardGold} Gold & Dread Sovereign cosmetics unlocked at Shipwright!`,
          'quest',
        );
      }
    }

    const q1 = advanceQuestProgress(this.progression, 'quest_pirate_hunter', 1);
    if (q1.completedNow) {
      this.notify(`Quest Complete: ${q1.questTitle}`, `+${q1.rewardGold} Gold`, 'quest');
    }
    const q2 = advanceQuestProgress(this.progression, 'quest_fleet_breaker', 1);
    if (q2.completedNow) {
      this.notify(`Quest Complete: ${q2.questTitle}`, `+${q2.rewardGold} Gold`, 'quest');
    }
    const nhHunter = advanceNewHorizonObjective(this.progression, 'horizon_hunters_mark', 'defeat_raiders', 1);
    if (nhHunter.completedNow) {
      this.notify('New Horizons Ready!', `${nhHunter.activityTitle} complete — claim your reward in Mastery [Y]!`, 'quest');
    }
    // V5 Society Faction Reputation, Crew XP & Achievements for naval victory
    this.progression.society.profile.totalGoldEarned += goldEarned;
    adjustFactionReputation(this.progression, 'royal_navy', 6, `Defeated ${es.name}`);
    adjustFactionReputation(this.progression, 'golden_trade', 4, `Protected lanes from ${es.name}`);
    const crewPromos = awardCrewXp(this.progression.society.crew, 35);
    for (const promo of crewPromos) {
      this.notify('Crew Promoted!', promo, 'discovery');
    }
    const upkeep = collectCrewUpkeep(this.progression, goldEarned);
    if (upkeep.message) {
      this.notify('Crew Articles', upkeep.message, 'info');
    }
    const newSocAchs = evaluateSocietyAchievements(this.progression);
    if (newSocAchs.length > 0) {
      this.notify('Society Commendation Earned!', 'Check Captain Profile [K] or Logbook [L].', 'discovery');
    }

    if (lvl.leveledUp || q1.leveledUp || q2.leveledUp) {
      this.notify(`Rank Up: ${this.progression.rankTitle}!`, `Level ${this.progression.level}`, 'quest');
    }
    this.saveProgress();
    this.emitHudSnapshot();
  }

  private startBoardingWarship(warshipId: string): void {
    const entry = this.warships.find((w) => w.state.id === warshipId && w.state.alive);
    if (!entry) return;
    const es = entry.state;
    const spec = ENEMY_WARSHIP_SPECS[es.shipClass];

    this.audio.playGrappleHook();
    this.ship.anchorDropped = true;
    this.ship.speed = 0;
    this.controlMode = 'foot';
    this.activeCannonSide = null;
    this.aboardShip = false;

    // Pull & align enemy ship parallel off The Seafarer's port/starboard beam (~10.5m)
    const cosH = Math.cos(this.ship.heading);
    const sinH = Math.sin(this.ship.heading);
    es.heading = this.ship.heading;
    es.x = this.ship.x + cosH * 10.6;
    es.z = this.ship.z - sinH * 10.6;
    es.speed = 0;

    // Position visible grappling ropes connecting both hulls
    this.grappleRopes.position.set(
      (this.ship.x + es.x) * 0.5,
      this.ship.y + 1.85,
      (this.ship.z + es.z) * 0.5,
    );
    this.grappleRopes.rotation.set(0, this.ship.heading, 0);
    this.grappleRopes.visible = true;

    // Place captain onto enemy warship deck
    this.boardingTargetId = es.id;
    this.boardingLocalX = -1.6;
    this.boardingLocalZ = -1.2;
    this.playerX = es.x + this.boardingLocalX * cosH + this.boardingLocalZ * sinH;
    this.playerZ = es.z - this.boardingLocalX * sinH + this.boardingLocalZ * cosH;
    this.playerY = this.ship.y + 1.9;
    this.playerVy = 0;
    this.equippedWeapon = 'cutlass';

    // Spawn live 3D enemy deck crew + Enemy Captain / Dread Admiral
    this.clearBoardingCrewMeshes();
    const crewSlots = [
      { lx: 1.5, lz: 1.8, arch: 'chaser' as const },
      { lx: -1.2, lz: 3.1, arch: 'skirmisher' as const },
      { lx: 1.8, lz: -2.4, arch: 'chaser' as const },
      { lx: 0.2, lz: 4.5, arch: 'captain' as const },
    ];
    const count = Math.max(2, Math.min(4, spec.crewCount));
    const chosenSlots = [...crewSlots.slice(0, count - 1), crewSlots[3]];
    this.boardingCrew = chosenSlots.map((slot, idx) => {
      const isCaptain = slot.arch === 'captain';
      const isSkirmisher = slot.arch === 'skirmisher';
      const rig = buildSkeleton(this.textures, isCaptain, isSkirmisher);
      if (isCaptain && es.shipClass === 'dread_admiral') {
        rig.root.scale.setScalar(1.25);
      }
      const wx = es.x + slot.lx * cosH + slot.lz * sinH;
      const wz = es.z - slot.lx * sinH + slot.lz * cosH;
      const wy = this.ship.y + 1.85;
      rig.root.position.set(wx, wy, wz);
      this.scene.add(rig.root);
      const maxHp =
        isCaptain && es.shipClass === 'dread_admiral'
          ? 185
          : isCaptain
            ? 110
            : isSkirmisher
              ? 48
              : 58;
      return {
        id: `board_${es.id}_${idx}`,
        archetype: slot.arch,
        islandId: 'tortuga',
        homeX: slot.lx,
        homeZ: slot.lz,
        x: wx,
        y: wy,
        z: wz,
        heading: es.heading + Math.PI,
        hp: maxHp,
        maxHp,
        state: 'chase',
        stateTimer: 0.6 + idx * 0.2,
        hitFlash: 0,
        koTimer: 0,
        respawnTimer: 999,
        walkPhase: 0,
        rig,
      };
    });

    this.notify(
      `BOARDING ${es.name.toUpperCase()}!`,
      `Defeat all ${this.boardingCrew.length} enemy defenders on deck — or press [E] at ropes to retreat.`,
      'danger',
    );
    this.emitHudSnapshot();
  }

  private clearBoardingCrewMeshes(): void {
    for (const c of this.boardingCrew) {
      this.scene.remove(c.rig.root);
    }
    this.boardingCrew = [];
  }

  private endBoardingCombat(returnToPlayerDeck: boolean): void {
    this.boardingTargetId = null;
    this.grappleRopes.visible = false;
    this.clearBoardingCrewMeshes();
    if (returnToPlayerDeck) {
      this.aboardShip = true;
      this.inWater = false;
      this.shipLocalX = 0;
      this.shipLocalZ = -1.6;
      const cosH = Math.cos(this.ship.heading);
      const sinH = Math.sin(this.ship.heading);
      this.playerX = this.ship.x + this.shipLocalZ * sinH;
      this.playerZ = this.ship.z + this.shipLocalZ * cosH;
      this.playerY = this.ship.y + 1.65;
      this.playerVy = 0;
    }
  }

  private completeBoardingCapture(): void {
    const targetId = this.boardingTargetId;
    const entry = targetId ? this.warships.find((w) => w.state.id === targetId) : null;
    this.endBoardingCombat(true);
    if (entry && entry.state.alive) {
      this.handleWarshipDefeated(entry, true);
    }
  }

  private updateBoardingCrew(dt: number): void {
    if (!this.boardingTargetId) return;
    const entry = this.warships.find((w) => w.state.id === this.boardingTargetId && w.state.alive);
    if (!entry) {
      this.endBoardingCombat(true);
      return;
    }
    const es = entry.state;
    const stormFactor = getWeatherStormFactor(this.weather);
    const deckY = getWaveHeight(es.x, es.z, this.elapsed, stormFactor) + 1.85;
    const cosH = Math.cos(es.heading);
    const sinH = Math.sin(es.heading);

    // Keep grapple ropes visually anchored between both bobbing ships
    this.grappleRopes.position.set(
      (this.ship.x + es.x) * 0.5,
      (this.ship.y + deckY) * 0.5,
      (this.ship.z + es.z) * 0.5,
    );

    let activeAttackers = 0;
    for (const sk of this.boardingCrew) {
      if (sk.state === 'ko') {
        if (sk.koTimer > 0) {
          sk.koTimer -= dt;
          sk.rig.body.rotation.x = (1 - Math.max(0, sk.koTimer) / 0.45) * (Math.PI / 2);
          sk.rig.root.position.y = deckY - (1 - Math.max(0, sk.koTimer) / 0.45) * 0.45;
        } else {
          sk.rig.root.visible = false;
        }
        continue;
      }

      if (sk.hitFlash > 0) {
        sk.hitFlash -= dt;
        sk.rig.boneMat.emissive.setHex(0xffffff);
        sk.rig.boneMat.emissiveIntensity = 0.9;
      } else {
        sk.rig.boneMat.emissive.setHex(0x000000);
        sk.rig.boneMat.emissiveIntensity = 0;
      }

      const dx = this.playerX - sk.x;
      const dz = this.playerZ - sk.z;
      const dist = Math.hypot(dx, dz);
      sk.heading = Math.atan2(dx, dz);

      if (sk.state === 'windup') {
        sk.stateTimer -= dt;
        sk.rig.telegraphRing.visible = true;
        sk.rig.rightArm.rotation.x = -2.3;
        if (sk.stateTimer <= 0) {
          sk.rig.telegraphRing.visible = false;
          if (sk.archetype === 'skirmisher') {
            this.fireProjectile(
              false,
              'musket',
              sk.x,
              deckY + 1.45,
              sk.z,
              (dx / Math.max(0.1, dist)) * 32,
              0.3,
              (dz / Math.max(0.1, dist)) * 32,
              11,
            );
            this.audio.playPistolShot();
          } else if (dist < 3.4) {
            this.damagePlayer(
              sk.archetype === 'captain' ? 18 : 11,
              es.shipClass === 'dread_admiral' && sk.archetype === 'captain'
                ? 'The Dread Admiral'
                : 'Enemy Boarder',
            );
          }
          sk.state = 'recover';
          sk.stateTimer = 0.78;
        }
      } else if (sk.state === 'recover') {
        sk.stateTimer -= dt;
        if (sk.stateTimer <= 0) sk.state = 'chase';
      } else {
        const idealRange = sk.archetype === 'skirmisher' ? 7.5 : 2.3;
        const spd = sk.archetype === 'captain' ? 4.6 : 4.0;
        if (dist > idealRange) {
          const moveLx = (dx / Math.max(0.1, dist)) * spd * dt;
          const moveLz = (dz / Math.max(0.1, dist)) * spd * dt;
          const dLocalX = moveLx * cosH - moveLz * sinH;
          const dLocalZ = moveLx * sinH + moveLz * cosH;
          sk.homeX = THREE.MathUtils.clamp(sk.homeX + dLocalX, -3.1, 3.1);
          sk.homeZ = THREE.MathUtils.clamp(sk.homeZ + dLocalZ, -6.0, 6.0);
          sk.walkPhase += spd * dt;
        } else if (activeAttackers < 2) {
          activeAttackers++;
          sk.state = 'windup';
          sk.stateTimer = sk.archetype === 'captain' ? 0.62 : 0.48;
          this.audio.playEnemyRattle();
        }
      }

      sk.x = es.x + sk.homeX * cosH + sk.homeZ * sinH;
      sk.z = es.z - sk.homeX * sinH + sk.homeZ * cosH;
      sk.y = deckY;
      sk.rig.root.position.set(sk.x, sk.y, sk.z);
      sk.rig.root.rotation.y = sk.heading;
      const stride = Math.sin(sk.walkPhase * 2.5) * 0.5;
      sk.rig.leftLeg.rotation.x = stride;
      sk.rig.rightLeg.rotation.x = -stride;
      if (sk.state !== 'windup') sk.rig.rightArm.rotation.x = -stride * 0.5;
      sk.rig.hpBarGroup.lookAt(this.camera.position);
      sk.rig.hpBarFill.scale.x = Math.max(0.001, sk.hp / sk.maxHp);
      sk.rig.hpBarGroup.visible = true;
    }
  }

  private updateWarships(dt: number): void {
    const stormFactor = getWeatherStormFactor(this.weather);
    const harborSafe = Math.hypot(this.ship.x, this.ship.z) < 62;
    this.canBoardTargetId = null;

    for (const entry of this.warships) {
      const es = entry.state;
      const rig = entry.rig;
      const spec = ENEMY_WARSHIP_SPECS[es.shipClass];

      if (!es.alive) {
        if (es.sinkingTimer > 0) {
          es.sinkingTimer -= dt;
          rig.root.position.y -= dt * 3.6;
          rig.root.rotation.z += dt * 0.34;
        } else {
          rig.root.visible = false;
          es.respawnTimer -= dt;
          if (es.respawnTimer <= 0) {
            es.alive = true;
            es.boarded = false;
            es.hp = spec.maxHp;
            es.sailIntegrity = 100;
            es.fireLevel = 0;
            es.aiState = 'patrol';
            es.bossPhase = 1;
            es.x = es.patrolCenterX + Math.cos(es.orbitAngle) * es.patrolRadiusX;
            es.z = es.patrolCenterZ + Math.sin(es.orbitAngle) * es.patrolRadiusZ;
            rig.root.rotation.set(0, es.heading, 0);
            rig.root.visible = true;
          }
        }
        continue;
      }

      // Hit flash feedback
      if (es.hitFlash > 0) {
        es.hitFlash -= dt;
        rig.hullMat.emissive.setHex(0xff5522);
        rig.hullMat.emissiveIntensity = 0.65;
      } else {
        rig.hullMat.emissive.setHex(0x000000);
        rig.hullMat.emissiveIntensity = 0;
      }

      const prevState = es.aiState;
      const isGrappled = this.boardingTargetId === es.id;
      const step = stepEnemyWarshipAi(es, {
        dt,
        playerShipX: this.ship.x,
        playerShipZ: this.ship.z,
        playerInHarbor: harborSafe,
        isGrappled,
        elapsed: this.elapsed,
      });

      if (step.sunkByFire) {
        this.handleWarshipDefeated(entry, false);
        continue;
      }

      // Dread Admiral war horn on first detection & boss phase shifts
      if (es.shipClass === 'dread_admiral') {
        if (!this.admiralHornPlayed && prevState === 'patrol' && es.aiState !== 'patrol') {
          this.admiralHornPlayed = true;
          this.audio.playDreadAdmiralHorn();
          this.notify(
            'THE DREAD ADMIRAL APPROACHES!',
            'The Sovereign Doom brings triple-gun heavy broadsides to bear!',
            'danger',
          );
        }
        if (step.phaseChangedTo === 2) {
          this.audio.playDreadAdmiralHorn();
          this.notify(
            'Dread Admiral — Phase II!',
            'The Sovereign Doom shifts to aggressive flanking incendiary volleys!',
            'danger',
          );
        } else if (step.phaseChangedTo === 3) {
          this.audio.playDreadAdmiralHorn();
          this.notify(
            'Dread Admiral — Phase III (Boardable)!',
            'The Sovereign Doom is crippled — sink her or sail close to grapple & board [E/G]!',
            'quest',
          );
        }
      }

      // Keep enemy warship outside island shoals
      if (!isGrappled) {
        const safeSea = avoidIslandShoals(es.x, es.z, 12);
        es.x = safeSea.x;
        es.z = safeSea.z;
        if (safeSea.deflected) {
          es.heading += 0.5 * dt;
        }
      }

      // Fire broadside cannon salvo
      if (step.shouldFire && !isGrappled) {
        const dx = this.ship.x - es.x;
        const dz = this.ship.z - es.z;
        const dist = Math.hypot(dx, dz);
        const ammoSpec = CANNON_AMMO_SPECS[step.ammoType];
        const tFlight = dist / Math.max(26, ammoSpec.speed * 0.88);
        const fwdX = Math.sin(es.heading);
        const fwdZ = Math.cos(es.heading);
        for (let s = 0; s < step.salvoCount; s++) {
          const deckOffset = (s - (step.salvoCount - 1) * 0.5) * 2.2;
          const sx = es.x + fwdX * deckOffset;
          const sz = es.z + fwdZ * deckOffset;
          const vx = (this.ship.x - sx) / Math.max(0.5, tFlight) + (Math.random() - 0.5) * 4.5;
          const vz = (this.ship.z - sz) / Math.max(0.5, tFlight) + (Math.random() - 0.5) * 4.5;
          const vy = 0.5 * ammoSpec.gravity * tFlight + 1.1;
          this.fireProjectile(
            false,
            'cannon',
            sx,
            3.3,
            sz,
            vx,
            vy,
            vz,
            step.cannonDamage,
            step.ammoType,
            ammoSpec.gravity,
          );
        }
        if (step.ammoType === 'heavy') {
          this.audio.playHeavyCannon();
        } else {
          this.audio.playCannonFire();
        }
        this.spawnBurst(es.x, 3.6, es.z, 12, ammoSpec.trailColorHex, 5.8, 1.4, 0.6);
      }

      // Check boarding eligibility
      if (
        !this.boardingTargetId &&
        !this.canBoardTargetId &&
        canBoardWarship(this.ship.x, this.ship.z, this.ship.speed, es)
      ) {
        this.canBoardTargetId = es.id;
      }

      // Sync visual mesh, sail damage scaling, and flickering deck fire
      const waveY = getWaveHeight(es.x, es.z, this.elapsed, stormFactor);
      rig.root.position.set(es.x, waveY, es.z);
      rig.root.rotation.set(
        Math.sin(this.elapsed * 1.6 + es.orbitAngle) * 0.045,
        es.heading,
        Math.cos(this.elapsed * 1.4 + es.orbitAngle) * 0.055,
        'YXZ',
      );
      const sailScaleY = 0.42 + 0.58 * (es.sailIntegrity / 100);
      for (const sm of rig.sailMeshes) {
        sm.scale.y = sailScaleY;
      }
      const burning = es.fireLevel > 1;
      rig.fireGroup.visible = burning;
      if (burning) {
        const fScale = 0.55 + (es.fireLevel / 100) * 0.9;
        for (let i = 0; i < rig.fireGroup.children.length; i++) {
          const fl = rig.fireGroup.children[i];
          const p = 0.8 + Math.sin(this.elapsed * 14 + i * 1.9) * 0.24;
          fl.scale.set(fScale * p, fScale * (1.1 + p * 0.4), fScale * p);
        }
      }
    }
  }

  private updateAbyssalSerpent(dt: number): void {
    const ser = this.serpent;
    if (!ser.alive) {
      ser.respawnTimer -= dt;
      if (ser.respawnTimer <= 0) {
        ser.alive = true;
        ser.hp = ser.maxHp;
        ser.active = false;
      }
      return;
    }

    const distToShip = Math.hypot(this.ship.x - ABYSSAL_LAIR.x, this.ship.z - ABYSSAL_LAIR.z);
    if (!ser.active && distToShip < ABYSSAL_LAIR.triggerRadius) {
      ser.active = true;
      this.serpentRig.root.visible = true;
      this.audio.playSerpentRoar();
      this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.55);
      this.notify('THE ABYSSAL SERPENT RISES!', 'Man the cannons and shatter its scales!', 'danger');
    }

    if (!ser.active) return;

    if (distToShip > 185) {
      ser.active = false;
      this.serpentRig.root.visible = false;
      return;
    }

    if (ser.hitFlash > 0) {
      ser.hitFlash -= dt;
      this.serpentRig.bodyMat.emissive.setHex(0xffffff);
      this.serpentRig.bodyMat.emissiveIntensity = 0.85;
    } else {
      const enraged = ser.hp < ser.maxHp * 0.5;
      this.serpentRig.bodyMat.emissive.setHex(enraged ? 0x6b1414 : 0x05282c);
      this.serpentRig.bodyMat.emissiveIntensity = enraged ? 0.55 : 0.2;
      this.serpentRig.eyeMat.emissive.setHex(enraged ? 0xff2a14 : 0xff8c1a);
    }

    const enraged = ser.hp < ser.maxHp * 0.5;
    const orbitSpeed = enraged ? 1.12 : 0.72;
    ser.angle += dt * orbitSpeed;

    let orbitRadius = enraged ? 28 : 34;
    ser.lungeTimer -= dt;
    if (ser.lungeTimer <= 0 && !ser.lunging) {
      ser.lunging = true;
      ser.lungeProgress = 0;
      this.audio.playSerpentRoar();
    }

    if (ser.lunging) {
      ser.lungeProgress += dt * (enraged ? 1.3 : 0.95);
      const wave = Math.sin(ser.lungeProgress * Math.PI);
      orbitRadius -= wave * 23;
      this.serpentRig.jaw.rotation.x = wave * 0.65;

      if (ser.lungeProgress >= 0.45 && ser.lungeProgress <= 0.55) {
        const dShip = Math.hypot(ser.x - this.ship.x, ser.z - this.ship.z);
        if (dShip < 16) {
          const dmg = applyShipDamage(this.ship, enraged ? 22 : 16);
          this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.65);
          this.audio.playExplosion();
          this.spawnBurst(this.ship.x, this.ship.y + 2, this.ship.z, 18, 0x70e5ff, 8, 1.5, 0.8);
          this.notify(
            'Serpent Strike!',
            dmg.newLeakOpened ? 'Hull breached! Patch leaks with H and bail with B!' : 'The Seafarer shudders from impact!',
            'danger',
          );
          ser.lungeProgress = 0.6;
        }
      }

      if (ser.lungeProgress >= 1) {
        ser.lunging = false;
        ser.lungeTimer = enraged ? 3.2 : 5.2;
        this.serpentRig.jaw.rotation.x = 0;
      }
    }

    ser.x = this.ship.x + Math.cos(ser.angle) * orbitRadius;
    ser.z = this.ship.z + Math.sin(ser.angle) * orbitRadius;
    const heading = Math.atan2(-Math.sin(ser.angle), Math.cos(ser.angle));

    this.serpentRig.root.position.set(ser.x, 1.2 + Math.sin(this.elapsed * 2.5) * 1.4, ser.z);
    this.serpentRig.root.rotation.y = heading;

    for (let i = 0; i < this.serpentRig.segments.length; i++) {
      const seg = this.serpentRig.segments[i];
      seg.position.y = Math.sin(this.elapsed * 3.8 - i * 0.72) * 1.9;
      seg.position.x = Math.cos(this.elapsed * 2.6 - i * 0.55) * 1.1;
    }
  }

  private updateProjectiles(dt: number): void {
    const stats = getUpgradeStats(this.progression.upgrades, this.progression);
    for (const p of this.projectiles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }

      if (p.kind === 'cannon') {
        p.vy -= p.gravity * dt;
        // Lightweight pooled trail puffs for special ordnance
        p.trailTimer -= dt;
        if (p.trailTimer <= 0) {
          p.trailTimer = p.ammoType === 'incendiary' ? 0.055 : 0.09;
          const spec = CANNON_AMMO_SPECS[p.ammoType];
          this.spawnBurst(p.x, p.y, p.z, 1, spec.trailColorHex, 1.1, p.ammoType === 'heavy' ? 0.85 : 0.55, 0.35);
        }
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);

      // Water splash check
      const waterY = getWaveHeight(p.x, p.z, this.elapsed, getWeatherStormFactor(this.weather));
      if (p.y <= waterY) {
        p.active = false;
        p.mesh.visible = false;
        if (p.kind === 'cannon') {
          this.audio.playWaterSplash();
          this.spawnBurst(p.x, waterY + 0.5, p.z, 12, 0xc7f0ff, 6.5, 1.2, 0.65);
        }
        continue;
      }

      if (p.fromPlayer) {
        // Hit island skeletons or live boarding deck defenders (pistol or cannon)
        const skPool = this.boardingTargetId ? this.boardingCrew : this.skeletons;
        for (const sk of skPool) {
          if (sk.state === 'ko') continue;
          if (Math.hypot(p.x - sk.x, p.z - sk.z) < 1.45 && Math.abs(p.y - (sk.y + 1.2)) < 1.6) {
            p.active = false;
            p.mesh.visible = false;
            this.damageSkeleton(sk, p.damage, Math.sign(p.vx), Math.sign(p.vz));
            this.audio.playSwordHit();
            break;
          }
        }
        // Underwater harpoon/pistol hits against sharks, eels, and The Abyssal Guardian
        if (p.active && p.kind === 'pistol') {
          for (const critter of this.world.frontier.underwaterWildlife) {
            if (!critter.alive || !critter.hostile) continue;
            if (Math.hypot(p.x - critter.x, p.y - critter.y, p.z - critter.z) < 2.6) {
              p.active = false;
              p.mesh.visible = false;
              this.damageUnderwaterCreature(critter.id, p.damage);
              this.audio.playSwordHit();
              break;
            }
          }
          if (
            p.active &&
            this.abyssalGuardian.alive &&
            Math.hypot(
              p.x - this.abyssalGuardian.x,
              p.y - this.abyssalGuardian.y,
              p.z - this.abyssalGuardian.z,
            ) < 5.5
          ) {
            p.active = false;
            p.mesh.visible = false;
            this.hitAbyssalGuardian(p.damage);
            this.audio.playSwordHit();
          }
          if (
            p.active &&
            this.drownedKingBoss.active &&
            this.drownedKingBoss.alive &&
            Math.hypot(
              p.x - this.drownedKingBoss.x,
              p.y - (this.drownedKingBoss.y + 2.4),
              p.z - this.drownedKingBoss.z,
            ) < 5.8
          ) {
            p.active = false;
            p.mesh.visible = false;
            this.hitDrownedKingBoss(p.damage);
            this.audio.playSwordHit();
          }
          // V14 Endless Abyss harpoon/pistol hits against predators & 3 Underwater Bosses
          if (p.active) {
            for (const cr of this.abyssCreatures) {
              if (!cr.alive || MARINE_SPECIES[cr.speciesId].attackDamage <= 0) continue;
              if (Math.hypot(p.x - cr.x, p.y - cr.y, p.z - cr.z) < 3.2) {
                p.active = false;
                p.mesh.visible = false;
                this.damageAbyssCreature(cr, p.damage);
                this.audio.playSwordHit();
                break;
              }
            }
          }
          if (p.active) {
            for (const bId of ABYSS_BOSS_ORDER) {
              const b = this.abyssBosses[bId];
              if (!b.alive) continue;
              if (Math.hypot(p.x - b.x, p.y - b.y, p.z - b.z) < 6.4) {
                p.active = false;
                p.mesh.visible = false;
                this.hitAbyssBoss(bId, p.damage);
                this.audio.playSwordHit();
                break;
              }
            }
          }
          if (
            p.active &&
            this.morganBoss.active &&
            this.morganBoss.alive &&
            Math.hypot(p.x - this.morganBoss.x, p.z - this.morganBoss.z) < 2.8 &&
            Math.abs(p.y - (this.morganBoss.y + 1.2)) < 2.6
          ) {
            p.active = false;
            p.mesh.visible = false;
            this.hitMorganBoss(p.damage);
            this.audio.playSwordHit();
          }
          // V13 Pistol hit on Coastal Fortress Garrison defenders during On-Foot Assault
          if (p.active && this.progression.fleet) {
            for (const fId of FORTRESS_ORDER) {
              const fort = this.progression.fleet.fortresses[fId];
              if (!fort || fort.controllingFaction === 'free_sailors' || fort.garrisonRemaining <= 0) continue;
              if (Math.hypot(p.x - fort.x, p.z - fort.z) < 16 && p.y > 3.2 && p.y < 10.5) {
                p.active = false;
                p.mesh.visible = false;
                fort.garrisonRemaining = Math.max(0, fort.garrisonRemaining - 1);
                this.audio.playSwordHit();
                this.spawnBurst(p.x, p.y, p.z, 10, 0xffd27d, 5.5, 0.7, 0.45);
                this.pushDamageFeedback(p.damage, `${fort.name} Defender`, false, false);
                this.emitHudSnapshot();
                break;
              }
            }
          }
        }
        if (!p.active) continue;

        // V13 Friendly Cannonball Hits against Active Fleet Battle Enemy Warships & Coastal Fortresses
        if (p.kind === 'cannon') {
          if (this.handleFriendlyProjectileVsFleetAndFortresses(p, stats.cannonMultiplier)) {
            continue;
          }
        }

        // Hit any warship in the V4 Multi-Class Enemy Pirate Fleet (Sloop, Brigantine, Galleon, Dread Admiral)
        let hitWarship = false;
        for (const entry of this.warships) {
          const es = entry.state;
          if (!es.alive) continue;
          const spec = ENEMY_WARSHIP_SPECS[es.shipClass];
          if (Math.hypot(p.x - es.x, p.z - es.z) < spec.hitRadius) {
            p.active = false;
            p.mesh.visible = false;
            hitWarship = true;

            // Broadside tactical angle check (crossing the T / clean broadside alignment gives crit!)
            const angToEnemy = Math.atan2(es.x - this.ship.x, es.z - this.ship.z);
            let relAng = Math.abs(angToEnemy - this.ship.heading);
            while (relAng > Math.PI) relAng = Math.abs(relAng - Math.PI * 2);
            const isBroadsideCrit = relAng > 0.8 && relAng < Math.PI - 0.8;

            const hitRes = applyCannonHitToWarship(es, p.ammoType, stats.cannonMultiplier, isBroadsideCrit);
            this.audio.playExplosion();
            this.audio.playWoodSplinter();
            if (hitRes.fireAdded > 0) this.audio.playFireIgnite();
            this.simHitstop = 0.045;
            this.cameraTrauma = Math.min(1, this.cameraTrauma + (p.ammoType === 'heavy' ? 0.45 : 0.34));
            const ammoSpec = CANNON_AMMO_SPECS[p.ammoType];
            this.spawnBurst(p.x, p.y, p.z, 18, ammoSpec.trailColorHex, 8.2, 1.5, 0.75);
            this.spawnBurst(p.x, p.y, p.z, 12, 0x8b5a2b, 9.0, 0.85, 0.8);
            const tag =
              p.ammoType === 'chain'
                ? `${es.name} (Sails -${hitRes.sailDamage}%)`
                : p.ammoType === 'incendiary'
                  ? `${es.name} (Aflame!)`
                  : isBroadsideCrit
                    ? `${es.name} Broadside!`
                    : es.name;
            this.pushDamageFeedback(hitRes.hullDamage, tag, isBroadsideCrit || p.ammoType === 'heavy', false);

            if (hitRes.sunkNow) {
              this.handleWarshipDefeated(entry, false);
            } else {
              this.emitHudSnapshot();
            }
            break;
          }
        }
        if (hitWarship) continue;

        // V10 World Boss A: The Leviathan Cannonball Collision
        if (
          this.leviathanBoss.active &&
          this.leviathanBoss.alive &&
          Math.hypot(p.x - this.leviathanBoss.x, p.z - this.leviathanBoss.z) < 11.5
        ) {
          p.active = false;
          p.mesh.visible = false;
          this.hitLeviathanBoss(p.damage * stats.cannonMultiplier, p.x, p.y, p.z);
          continue;
        }

        // V19 Veil of Stars World Encounters Cannonball Collision
        if (p.kind === 'cannon' && this.world.veil) {
          let hitVeilEncounter = false;
          const encIds: VeilEncounterId[] = ['starless_fleet', 'tidal_guardian', 'rival_expedition'];
          for (const encId of encIds) {
            const rig = this.world.veil.encounters[encId];
            if (!rig || !rig.alive || rig.resolved) continue;
            if (Math.hypot(p.x - rig.x, p.z - rig.z) < 12.5) {
              p.active = false;
              p.mesh.visible = false;
              hitVeilEncounter = true;
              const dmg = Math.round(p.damage * stats.cannonMultiplier);
              rig.hp = Math.max(0, rig.hp - dmg);
              rig.hitFlash = 0.25;
              this.audio.playExplosion();
              this.spawnBurst(p.x, p.y, p.z, 18, 0x7ae8ff, 7.8, 1.3, 0.72);
              this.pushDamageFeedback(dmg, VEIL_ENCOUNTERS[encId].name, dmg >= 55, false);
              if (rig.hp <= 0) {
                rig.alive = false;
                rig.resolved = true;
                this.resolveVeilEncounterAction(encId, 'defeated');
              } else {
                this.emitHudSnapshot();
              }
              break;
            }
          }
          if (hitVeilEncounter) continue;
        }

        // V5: Hit Active NPC Bounty Target Warship
        if (
          this.activeBountyEntry &&
          this.activeBountyEntry.state.alive &&
          Math.hypot(p.x - this.activeBountyEntry.state.x, p.z - this.activeBountyEntry.state.z) <
            ENEMY_WARSHIP_SPECS[this.activeBountyEntry.state.shipClass].hitRadius
        ) {
          p.active = false;
          p.mesh.visible = false;
          const bState = this.activeBountyEntry.state;
          const bHit = applyCannonHitToWarship(bState, p.ammoType, stats.cannonMultiplier, false);
          this.audio.playExplosion();
          this.audio.playWoodSplinter();
          this.spawnBurst(p.x, p.y, p.z, 18, CANNON_AMMO_SPECS[p.ammoType].trailColorHex, 8.2, 1.4, 0.75);
          this.pushDamageFeedback(bHit.hullDamage, `Bounty: ${bState.name}`, p.ammoType === 'heavy', false);
          if (bHit.sunkNow) {
            this.handleBountyWarshipDefeated();
          } else {
            this.emitHudSnapshot();
          }
          continue;
        }

        // V5: Hit Royal Navy Hunter Patrol (Outlaw path!)
        if (
          this.royalNavyHunter &&
          this.royalNavyHunter.state.alive &&
          Math.hypot(p.x - this.royalNavyHunter.state.x, p.z - this.royalNavyHunter.state.z) <
            ENEMY_WARSHIP_SPECS[this.royalNavyHunter.state.shipClass].hitRadius
        ) {
          p.active = false;
          p.mesh.visible = false;
          const nState = this.royalNavyHunter.state;
          const nHit = applyCannonHitToWarship(nState, p.ammoType, stats.cannonMultiplier, false);
          this.audio.playExplosion();
          this.spawnBurst(p.x, p.y, p.z, 16, CANNON_AMMO_SPECS[p.ammoType].trailColorHex, 8.0, 1.3, 0.7);
          this.pushDamageFeedback(nHit.hullDamage, nState.name, false, false);
          if (nHit.sunkNow) {
            this.handleRoyalNavyPatrolDefeated();
          } else {
            this.emitHudSnapshot();
          }
          continue;
        }

        // V5: Firing upon neutral Golden Nautilus merchant vessel triggers piracy notoriety & rep loss
        if (
          this.merchantVessel.active &&
          Math.hypot(p.x - this.merchantVessel.x, p.z - this.merchantVessel.z) < 9.5
        ) {
          p.active = false;
          p.mesh.visible = false;
          this.audio.playExplosion();
          this.spawnBurst(p.x, p.y, p.z, 14, 0xffaa44, 7.5, 1.1, 0.65);
          if (this.merchantAttackCooldown <= 0) {
            this.merchantAttackCooldown = 6.0;
            const notRes = adjustNotoriety(this.progression.society, 24, 'Attacked Golden Nautilus Merchant');
            adjustFactionReputation(this.progression, 'golden_trade', -18, 'Fired on Golden Nautilus');
            adjustFactionReputation(this.progression, 'royal_navy', -12, 'Act of Piracy vs Merchants');
            adjustFactionReputation(this.progression, 'free_sailors', 8, 'Defied Trade Company');
            evaluateSocietyAchievements(this.progression);
            this.notify(
              `Piracy Reported! (${notRes.newRank})`,
              `Bounty: ${notRes.newBounty}g · Golden Trade -18 Rep · Royal Navy -12 Rep`,
              'danger',
            );
            this.saveProgress();
            this.emitHudSnapshot();
          }
          continue;
        }

        // Hit Spectral Ghost Ship: The Phantom Galleon
        if (this.ghostShip.active && this.ghostShip.hp > 0 && Math.hypot(p.x - this.ghostShip.x, p.z - this.ghostShip.z) < 9.8) {
          p.active = false;
          p.mesh.visible = false;
          this.ghostShip.hp = Math.max(0, this.ghostShip.hp - p.damage);
          this.ghostShip.hitFlash = 0.18;
          this.audio.playExplosion();
          this.simHitstop = 0.045;
          this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.36);
          this.spawnBurst(p.x, p.y, p.z, 20, 0x52ffd0, 8.6, 1.5, 0.8);
          this.pushDamageFeedback(p.damage, 'Phantom Galleon', p.damage >= 45, false);

          if (this.ghostShip.hp <= 0) {
            this.ghostShip.sinkingTimer = 3.5;
            this.progression.stats.shipsSunk += 1;
            this.progression.livingWorld.bossDefeats.ghost_admiral += 1;
            this.progression.campaign = recordStoryBossDefeat(this.progression.campaign, 'ghost_admiral');
            this.triggerCampaignObjective('ch7_sink_dread_vessels', 2);
            const advGhost = onAdventureCombatProgress(this.progression, 'ghost_ship', 1);
            if (advGhost.updated && advGhost.message) {
              this.notify(
                advGhost.stageCompleted ? 'Adventure Stage Complete!' : 'Adventure Progress',
                advGhost.message,
                'quest',
              );
            }
            const ivGhost = progressInfiniteVoyageByEvent(this.progression, {
              kind: 'defeat_warship',
              x: this.ghostShip.x,
              z: this.ghostShip.z,
              amount: 1,
            });
            if (ivGhost.advanced) {
              this.notify(
                ivGhost.readyToClaim ? 'Infinite Voyage Ready to Claim!' : 'Infinite Voyage Progress',
                ivGhost.completedStepTitle ?? 'Spectral warship defeated toward voyage objective.',
                ivGhost.readyToClaim ? 'gold' : 'quest',
              );
            }
            this.progression.gold += 280;
            const lvl = awardXp(this.progression, 320);
            const ach = recordEnemyDefeat(this.progression, 'phantom_galleon');
            this.spawnFloatingLoot(this.ghostShip.x, this.ghostShip.z, 'ancient_relic');
            this.audio.playTreasureFanfare();
            this.notify(
              'The Phantom Galleon Banished!',
              ach.unlockedCosmetic
                ? '+280g, Emerald Sea Relic & Spectral Lantern Figurehead unlocked!'
                : '+280g & floating Emerald Sea Relic!',
              'gold',
            );
            const qRes = advanceQuestProgress(this.progression, 'quest_pirate_hunter', 1);
            if (qRes.completedNow) {
              this.notify(`Quest Complete: ${qRes.questTitle}`, `+${qRes.rewardGold} Gold`, 'quest');
            }
            advanceQuestProgress(this.progression, 'quest_fleet_breaker', 1);
            if (lvl.leveledUp || qRes.leveledUp) {
              this.notify(`Rank Up: ${this.progression.rankTitle}!`, `Level ${this.progression.level}`, 'quest');
            }
            this.saveProgress();
          }
          this.emitHudSnapshot();
          continue;
        }

        // Hit Abyssal Serpent
        if (this.serpent.alive && this.serpent.active && Math.hypot(p.x - this.serpent.x, p.z - this.serpent.z) < 11.5) {
          p.active = false;
          p.mesh.visible = false;
          this.serpent.hp = Math.max(0, this.serpent.hp - p.damage);
          this.serpent.hitFlash = 0.18;
          this.audio.playExplosion();
          this.simHitstop = 0.05;
          this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.35);
          this.spawnBurst(p.x, p.y, p.z, 20, 0x38ffd0, 9.0, 1.6, 0.8);
          this.pushDamageFeedback(p.damage, 'Abyssal Serpent', p.damage >= 45, false);

          if (this.serpent.hp <= 0) {
            this.serpent.alive = false;
            this.serpent.active = false;
            this.serpent.respawnTimer = 110;
            this.serpentRig.root.visible = false;
            this.progression.stats.serpentDefeated = true;
            recordEnemyDefeat(this.progression, 'abyssal_serpent');
            const ivSerpent = progressInfiniteVoyageByEvent(this.progression, {
              kind: 'defeat_monster',
              x: this.serpent.x,
              z: this.serpent.z,
              amount: 1,
            });
            if (ivSerpent.advanced) {
              this.notify(
                ivSerpent.readyToClaim ? 'Infinite Voyage Ready to Claim!' : 'Infinite Voyage Progress',
                ivSerpent.completedStepTitle ?? 'Sea monster contract objective updated.',
                ivSerpent.readyToClaim ? 'gold' : 'quest',
              );
            }
            this.audio.playTreasureFanfare();
            this.spawnFloatingLoot(this.serpent.x, this.serpent.z, 'legendary_artifact');
            const qRes = advanceQuestProgress(this.progression, 'quest_deep_sea_nightmare', 1);
            this.notify(
              'ABYSSAL SERPENT SLAIN!',
              qRes.completedNow
                ? `+${qRes.rewardGold} Gold & Banner of the Deep Legend unlocked!`
                : 'Claim the floating Legendary Artifact!',
              'quest',
            );
            this.saveProgress();
          }
          this.emitHudSnapshot();
        }
      } else {
        // Enemy projectile hitting Player or Player Ship
        if (p.kind === 'cannon' && Math.hypot(p.x - this.ship.x, p.z - this.ship.z) < 7.6) {
          p.active = false;
          p.mesh.visible = false;
          const dmgRes = applyAdvancedPlayerShipDamage(this.ship, p.damage, p.ammoType);
          this.audio.playExplosion();
          this.audio.playWoodSplinter();
          if (dmgRes.fireIgnited) this.audio.playFireIgnite();
          this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.55);
          this.spawnBurst(p.x, p.y, p.z, 18, 0xff6b2b, 7.5, 1.4, 0.7);
          this.spawnBurst(p.x, p.y, p.z, 10, 0x8b5a2b, 8.2, 0.8, 0.75);
          const dmgLabel = dmgRes.fireIgnited
            ? 'Deck Ablaze!'
            : p.ammoType === 'chain'
              ? 'Sails Torn!'
              : 'Hull Breach';
          this.pushDamageFeedback(dmgRes.hullDamage, dmgLabel, p.ammoType === 'heavy', true);
          this.notify(
            dmgRes.fireIgnited ? 'Fire on Deck!' : dmgRes.newLeakOpened ? 'Hull Breached!' : 'Ship Struck!',
            dmgRes.fireIgnited
              ? 'Press [X] to douse deck flames before they spread!'
              : dmgRes.newLeakOpened
                ? 'Press [H] to patch leaks with planks & [B] to bail!'
                : `Hull ${Math.round(this.ship.hull)}/${this.ship.maxHull} · Sails ${Math.round(this.ship.sailIntegrity)}%`,
            'danger',
          );
          this.emitHudSnapshot();
        } else if (p.kind === 'musket' && Math.hypot(p.x - this.playerX, p.z - this.playerZ) < 1.15) {
          p.active = false;
          p.mesh.visible = false;
          this.damagePlayer(p.damage, this.boardingTargetId ? 'Enemy Marksman' : 'Skeleton Sharpshooter');
        } else if (p.kind === 'cannon') {
          // V13 Enemy / Fortress Cannonballs can damage Deployed Allied Fleet Ships & Allied Convoys
          this.handleEnemyProjectileVsAlliedFleet(p);
        }
      }
    }
  }

  private checkIslandDiscovery(): void {
    for (const isl of ISLANDS) {
      if (VEIL_ISLAND_IDS.includes(isl.id)) continue;
      const dist = Math.hypot(this.playerX - isl.x, this.playerZ - isl.z);
      if (dist < isl.radius + 26) {
        if (!this.progression.discoveredIslands.includes(isl.id)) {
          this.progression.discoveredIslands.push(isl.id);
          this.progression.frontier.discoveryTimestamps[isl.id] = Date.now();
          if (!this.progression.frontier.discoveredRegions.includes(isl.regionId)) {
            this.progression.frontier.discoveredRegions.push(isl.regionId);
          }
          const lvl = awardXp(this.progression, 85);
          const ach = isl.id !== 'tortuga' ? unlockAchievement(this.progression, 'first_horizon') : { unlocked: false };
          if (isl.regionId !== 'core_archipelago') {
            unlockAchievement(this.progression, 'frontier_voyager');
          }
          if (isl.id === 'crownfall') {
            unlockAchievement(this.progression, 'crownfall_citizen');
            advanceQuestProgress(this.progression, 'quest_crown_of_the_sea', 1);
          }
          if (isl.regionId === 'shattered_archipelago') {
            advanceQuestProgress(this.progression, 'quest_lost_cartographer', 1);
          }
          const unlockedNow = evaluateRegionUnlocks(this.progression);
          this.audio.playDiscoveryChime();
          this.notify(`Discovered: ${isl.name}`, `${isl.subtitle} · +85 XP`, 'discovery');
          if (unlockedNow.length > 0) {
            this.notify(
              `Frontier Region Charted!`,
              unlockedNow.map((r) => WORLD_REGIONS[r].name).join(', ') + ' now open on your Sea Chart.',
              'discovery',
            );
          }
          if (ach.unlocked && ach.title) {
            this.notify(`Achievement Unlocked: ${ach.title}`, 'Recorded in Captain’s Logbook.', 'discovery');
          }
          if (lvl.leveledUp) {
            this.notify(`Rank Up: ${this.progression.rankTitle}!`, `Level ${this.progression.level}`, 'quest');
          }
          this.saveProgress();
        }
        if (isl.id === 'skull_island') {
          const qRes = advanceQuestProgress(this.progression, 'quest_first_voyage', 1);
          if (qRes.completedNow) {
            this.audio.playTreasureFanfare();
            this.notify(`Quest Complete: ${qRes.questTitle}`, `+${qRes.rewardGold} Gold`, 'quest');
            if (this.progression.tutorialStep < 4) this.progression.tutorialStep = 4;
            this.saveProgress();
          }
        }
        if (isl.id === 'misty_island') {
          const qAb = advanceQuestProgress(this.progression, 'quest_abyssal_relic_hunt', 1);
          if (qAb.completedNow) {
            this.audio.playTreasureFanfare();
            this.notify(`Faction Contract Complete: ${qAb.questTitle}`, `+${qAb.rewardGold} Gold · +24 Abyssal Order Rep`, 'quest');
            this.saveProgress();
          }
        }
      }
    }
  }

  private updateDynamicOceanEvents(dt: number): void {
    const stormFactor = getWeatherStormFactor(this.weather);

    // 1. Shipwreck Event (bobbing wreck + debris + rotation after salvage)
    const sw = this.shipwreck;
    if (sw.looted) {
      sw.respawnTimer -= dt;
      if (sw.respawnTimer <= 0) {
        sw.anchorIdx = (sw.anchorIdx + 1) % SHIPWRECK_ANCHORS.length;
        sw.name = SHIPWRECK_NAMES[sw.anchorIdx % SHIPWRECK_NAMES.length];
        sw.x = SHIPWRECK_ANCHORS[sw.anchorIdx].x;
        sw.z = SHIPWRECK_ANCHORS[sw.anchorIdx].z;
        sw.looted = false;
        this.shipwreckRig.beaconGlint.visible = true;
      }
    }
    const swWave = getWaveHeight(sw.x, sw.z, this.elapsed, stormFactor);
    this.shipwreckRig.root.position.set(sw.x, swWave - 0.15, sw.z);
    this.shipwreckRig.root.rotation.set(
      Math.sin(this.elapsed * 0.9) * 0.04,
      0.7 + sw.anchorIdx * 1.1,
      Math.cos(this.elapsed * 0.8) * 0.05,
      'YXZ',
    );
    this.shipwreckRig.debrisGroup.rotation.y += dt * 0.12;
    if (this.shipwreckRig.beaconGlint.visible) {
      this.shipwreckRig.beaconGlint.rotation.y += dt * 2.1;
      this.shipwreckRig.beaconGlint.position.y = 7.4 + Math.sin(this.elapsed * 2.8) * 0.35;
    }

    // 2. Autonomous AI Merchant Vessel ("The Golden Nautilus") driven by V24 World Simulation Director
    const mv = this.merchantVessel;
    const simVessel = this.progression.worldSim?.vessels?.[0];
    const distToPlayer = Math.hypot(this.ship.x - mv.x, this.ship.z - mv.z);
    const stormSlow = this.weather === 'storm' ? 0.45 : 1.0;
    const mvSpeed = (distToPlayer < 34 ? 1.8 : 7.8) * stormSlow;
    let targetX = 12 + Math.cos(mv.orbitAngle) * 105;
    let targetZ = 115 + Math.sin(mv.orbitAngle) * 62;
    if (simVessel) {
      targetX = simVessel.x;
      targetZ = simVessel.z;
    } else {
      mv.orbitAngle += dt * (distToPlayer < 34 ? 0.025 : 0.075);
    }
    const mdx = targetX - mv.x;
    const mdz = targetZ - mv.z;
    const mDist = Math.hypot(mdx, mdz);
    if (mDist > 2.5) {
      const desiredHead = Math.atan2(mdx, mdz);
      let mDiff = desiredHead - mv.heading;
      while (mDiff > Math.PI) mDiff -= Math.PI * 2;
      while (mDiff < -Math.PI) mDiff += Math.PI * 2;
      mv.heading += THREE.MathUtils.clamp(mDiff, -0.85 * dt, 0.85 * dt);
      const step = Math.min(mDist, mvSpeed * dt);
      mv.x += Math.sin(mv.heading) * step;
      mv.z += Math.cos(mv.heading) * step;
    }
    const safeMv = avoidIslandShoals(mv.x, mv.z, 12);
    mv.x = safeMv.x;
    mv.z = safeMv.z;
    const mvWave = getWaveHeight(mv.x, mv.z, this.elapsed, stormFactor);
    this.merchantRig.root.position.set(mv.x, mvWave, mv.z);
    this.merchantRig.root.rotation.set(
      Math.sin(this.elapsed * 1.4) * 0.04,
      mv.heading,
      Math.cos(this.elapsed * 1.2) * 0.05,
      'YXZ',
    );
    this.merchantRig.flagMesh.rotation.y = Math.sin(this.elapsed * 4.5) * 0.22;

    // 3. Spectral Ghost Ship ("The Phantom Galleon") active encounter
    const gs = this.ghostShip;
    if (gs.active) {
      if (gs.hp <= 0) {
        if (gs.sinkingTimer > 0) {
          gs.sinkingTimer -= dt;
          this.ghostShipRig.root.position.y -= dt * 3.4;
          this.ghostShipRig.root.rotation.z += dt * 0.34;
        } else {
          gs.active = false;
          this.ghostShipRig.root.visible = false;
        }
      } else {
        if (gs.hitFlash > 0) {
          gs.hitFlash -= dt;
          this.ghostShipRig.hullMat.emissiveIntensity = 1.65;
        } else {
          this.ghostShipRig.hullMat.emissiveIntensity = 0.65 + Math.sin(this.elapsed * 3.2) * 0.15;
        }
        const gdx = this.ship.x - gs.x;
        const gdz = this.ship.z - gs.z;
        const gDist = Math.hypot(gdx, gdz);
        const harborSafe = Math.hypot(this.ship.x, this.ship.z) < 64;
        gs.despawnTimer -= dt;

        if (gDist > 220 || gs.despawnTimer <= 0 || harborSafe) {
          gs.active = false;
          this.ghostShipRig.root.visible = false;
        } else {
          const angleToShip = Math.atan2(gdx, gdz);
          const wantHead = gDist > 54 ? angleToShip : angleToShip + Math.PI * 0.44;
          let gDiff = wantHead - gs.heading;
          while (gDiff > Math.PI) gDiff -= Math.PI * 2;
          while (gDiff < -Math.PI) gDiff += Math.PI * 2;
          gs.heading += THREE.MathUtils.clamp(gDiff, -0.82 * dt, 0.82 * dt);
          gs.x += Math.sin(gs.heading) * 12.2 * dt;
          gs.z += Math.cos(gs.heading) * 12.2 * dt;
          const safeGs = avoidIslandShoals(gs.x, gs.z, 11);
          gs.x = safeGs.x;
          gs.z = safeGs.z;

          gs.fireCooldown -= dt;
          if (gs.fireCooldown <= 0 && gDist < 90) {
            gs.fireCooldown = 3.4;
            const tFlight = gDist / 48;
            const vx = gdx / Math.max(0.5, tFlight) + (Math.random() - 0.5) * 3.5;
            const vz = gdz / Math.max(0.5, tFlight) + (Math.random() - 0.5) * 3.5;
            const vy = 0.5 * 14.5 * tFlight + 1.2;
            this.fireProjectile(false, 'cannon', gs.x, 3.4, gs.z, vx, vy, vz, 19);
            this.audio.playCannonFire();
            this.spawnBurst(gs.x, 3.6, gs.z, 12, 0x4bffce, 6.2, 1.5, 0.7);
          }

          const gWave = getWaveHeight(gs.x, gs.z, this.elapsed, stormFactor);
          this.ghostShipRig.root.position.set(gs.x, gWave + 0.35 + Math.sin(this.elapsed * 2.0) * 0.25, gs.z);
          this.ghostShipRig.root.rotation.set(
            Math.sin(this.elapsed * 1.5) * 0.04,
            gs.heading,
            Math.cos(this.elapsed * 1.3) * 0.05,
            'YXZ',
          );
          this.ghostShipRig.auraMesh.rotation.z += dt * 0.55;
        }
      }
    }

    // 4. Storm Survival Milestone Tracking
    const distFromHarbor = Math.hypot(this.ship.x, this.ship.z);
    if (this.weather === 'storm' && this.aboardShip && distFromHarbor > 58) {
      this.stormSurvivalTimer += dt;
      if (this.stormSurvivalTimer >= 16) {
        this.stormSurvivalTimer = 0;
        this.progression.logbook.stormsSurvived += 1;
        const ach = unlockAchievement(this.progression, 'storm_survivor');
        if (ach.unlocked && ach.title) {
          this.audio.playDiscoveryChime();
          this.notify(`Achievement Unlocked: ${ach.title}`, 'You weathered an open-sea tempest!', 'discovery');
          this.saveProgress();
        }
      }
    } else if (this.weather !== 'storm') {
      this.stormSurvivalTimer = Math.max(0, this.stormSurvivalTimer - dt * 0.5);
    }

    // 5. Controlled Dynamic Open-Ocean Event Scheduler (strictly outside harbors & islands)
    if (distFromHarbor > 72 && this.aboardShip && !gs.active) {
      this.oceanEventCooldown -= dt;
      if (this.oceanEventCooldown <= 0) {
        this.oceanEventCooldown = 58 + Math.random() * 24;
        const nextKind = pickNextOceanEvent({
          playerLevel: this.progression.level,
          treasureCount: this.progression.treasures.length,
          isNightOrFog: this.weather === 'foggy' || getTimeOfDayPhase(this.timeOfDay) === 'Night',
          lastEventKind: this.lastOceanEventKind,
          serpentAlive: this.serpent.alive,
          shipX: this.ship.x,
          shipZ: this.ship.z,
          roll: Math.random(),
        });
        this.lastOceanEventKind = nextKind;
        this.triggerDynamicOceanEvent(nextKind);
      }
    }
  }

  private triggerDynamicOceanEvent(kind: OceanEventKind): void {
    const spawn = findSafeOpenSeaSpawn(
      this.ship.x,
      this.ship.z,
      this.ship.heading,
      74,
      128,
      (Math.random() - 0.5) * 0.6,
    );
    if (kind === 'ghost_ship' && spawn) {
      this.ghostShip.active = true;
      this.ghostShip.hp = this.ghostShip.maxHp;
      this.ghostShip.x = spawn.x;
      this.ghostShip.z = spawn.z;
      this.ghostShip.heading = Math.atan2(this.ship.x - spawn.x, this.ship.z - spawn.z);
      this.ghostShip.fireCooldown = 3.2;
      this.ghostShip.despawnTimer = 115;
      this.ghostShipRig.root.rotation.set(0, this.ghostShip.heading, 0);
      this.ghostShipRig.root.visible = true;
      if (this.weather !== 'storm') {
        this.weather = 'foggy';
        this.weatherTimer = 46;
      }
      this.audio.playGhostHorn();
      this.notify(
        'Dynamic Event: The Phantom Galleon!',
        'A spectral warship rises from the fog! Sink it for cursed relics.',
        'danger',
      );
    } else if (kind === 'storm_squall') {
      this.setWeather('storm');
      this.audio.playThunder();
      this.notify(
        'Dynamic Event: Ocean Squall!',
        'Lightning cracks across rising swells. Hold steady at the helm!',
        'danger',
      );
    } else if (kind === 'pirate_ambush' && spawn) {
      const reaver = this.getReaverWarship();
      if (reaver.alive) {
        reaver.x = spawn.x;
        reaver.z = spawn.z;
        reaver.heading = Math.atan2(this.ship.x - spawn.x, this.ship.z - spawn.z);
        reaver.aiState = 'pursue';
        this.audio.playCannonFire();
        this.notify(
          'Dynamic Event: Pirate Fleet Ambush!',
          'The Crimson Reaver has closed on your flank—prepare broadsides!',
          'danger',
        );
      }
    } else if (kind === 'shipwreck' && spawn && this.shipwreck.looted) {
      this.shipwreck.x = spawn.x;
      this.shipwreck.z = spawn.z;
      this.shipwreck.anchorIdx = (this.shipwreck.anchorIdx + 1) % SHIPWRECK_NAMES.length;
      this.shipwreck.name = SHIPWRECK_NAMES[this.shipwreck.anchorIdx];
      this.shipwreck.looted = false;
      this.shipwreckRig.beaconGlint.visible = true;
      this.audio.playDiscoveryChime();
      this.notify(
        `Shipwreck Sighted: ${this.shipwreck.name}`,
        'Circling gulls mark salvageable sunken cargo ahead!',
        'discovery',
      );
    } else if (kind === 'sea_monster' && this.serpent.alive && !this.serpent.active) {
      this.audio.playSerpentRoar();
      this.notify(
        'Rumors from the Deep',
        'The Abyssal Serpent stirs in the northern Abyssal Trench!',
        'danger',
      );
    } else if (kind === 'merchant_vessel') {
      this.notify(
        'Merchant Sighting: The Golden Nautilus',
        'The guild trade brigantine is crossing the central sea lanes. Hail [E] to trade!',
        'discovery',
      );
    }
  }

  private updateLivingWorld(dt: number): void {
    // 1. Soaring Seabirds (2 gulls dynamically circle the active Shipwreck!)
    for (let i = 0; i < this.world.seabirds.length; i++) {
      const bird = this.world.seabirds[i];
      const cx = bird.tracksShipwreck ? this.shipwreck.x : bird.centerX;
      const cz = bird.tracksShipwreck ? this.shipwreck.z : bird.centerZ;
      const angle = this.elapsed * bird.speed + bird.phase;
      const bx = cx + Math.cos(angle) * bird.orbitRadius;
      const bz = cz + Math.sin(angle) * bird.orbitRadius;
      const by = bird.altitude + Math.sin(this.elapsed * 1.7 + bird.phase) * 1.4;
      bird.rig.root.position.set(bx, by, bz);
      const tangentX = -Math.sin(angle) * bird.speed;
      const tangentZ = Math.cos(angle) * bird.speed;
      bird.rig.root.rotation.y = Math.atan2(tangentX, tangentZ);
      const flap = Math.sin(this.elapsed * 7.2 + bird.phase) * 0.45;
      bird.rig.leftWing.rotation.z = flap;
      bird.rig.rightWing.rotation.z = -flap;
    }

    // Occasional distant seagull ambience during daytime near coasts or shipwrecks
    if (this.mode === 'playing' && this.timeOfDay >= 6 && this.timeOfDay <= 19) {
      this.seagullCryTimer -= dt;
      if (this.seagullCryTimer <= 0) {
        this.seagullCryTimer = 18 + Math.random() * 14;
        const nearWreck = Math.hypot(this.playerX - this.shipwreck.x, this.playerZ - this.shipwreck.z) < 75;
        const { distance: nearIsl } = getNearestIsland(this.playerX, this.playerZ);
        if (nearWreck || nearIsl < 80) {
          this.audio.playSeagullCry();
        }
      }
    }

    // 2. Shoreline Sand Crabs scuttling on beaches (V24: reactively flee nearby player steps)
    for (const crab of this.world.crabs) {
      const t = Math.sin(this.elapsed * 0.9 + crab.phase) * 1.9;
      let cx = crab.homeX + Math.cos(crab.dirAngle) * t;
      let cz = crab.homeZ + Math.sin(crab.dirAngle) * t;
      const dxP = cx - this.playerX;
      const dzP = cz - this.playerZ;
      const distP = Math.hypot(dxP, dzP);
      let yaw = crab.dirAngle + Math.PI / 2;
      if (distP < 4.5 && distP > 0.01) {
        const fleePush = (4.5 - distP) * 0.62;
        cx += (dxP / distP) * fleePush;
        cz += (dzP / distP) * fleePush;
        yaw = Math.atan2(dxP, dzP) + Math.PI / 2;
      }
      const cy = Math.max(0.42, getTerrainHeightAt(cx, cz).height);
      crab.mesh.position.set(cx, cy + 0.04, cz);
      crab.mesh.rotation.y = yaw;
    }

    // 3. Leaping silver coastal fish arcing cleanly above shallow water (V24: dive/scatter near approaching ship)
    for (const fish of this.world.leapingFish) {
      const distShip = Math.hypot(this.ship.x - fish.centerX, this.ship.z - fish.centerZ);
      const cycle = ((this.elapsed + fish.phase) % fish.period) / fish.period;
      if (cycle < 0.24 && distShip > 10 && this.weather !== 'storm') {
        const u = cycle / 0.24;
        const arcY = Math.sin(u * Math.PI) * 2.4 - 0.3;
        fish.mesh.visible = true;
        fish.mesh.position.set(fish.centerX + (u - 0.5) * 4.2, arcY, fish.centerZ);
        fish.mesh.rotation.z = (0.5 - u) * 1.1;
      } else {
        fish.mesh.visible = false;
      }
    }

    // 4. Hidden Exploration Site floating beacons
    for (let i = 0; i < this.world.siteMarkers.length; i++) {
      const site = this.world.siteMarkers[i];
      if (!site.discovered && site.glint.visible) {
        site.glint.rotation.y += dt * 1.8;
        site.glint.position.y = 2.4 + Math.sin(this.elapsed * 2.6 + i) * 0.24;
      }
    }
  }

  private updateTreasureAnimations(dt: number): void {
    for (const spot of this.world.treasureSpots) {
      if (!spot.dug) {
        // Gentle spin on glint crystal
        const glint = spot.markerGroup.children[3];
        if (glint) {
          glint.rotation.y += dt * 2.2;
          glint.position.y = 1.35 + Math.sin(this.elapsed * 3.1) * 0.22;
        }
      } else if (spot.openAnim < 1) {
        spot.openAnim = Math.min(1, spot.openAnim + dt * 2.1);
        spot.chestRig.root.position.y = spot.groundY - 0.5 + spot.openAnim * 0.58;
        spot.chestRig.lidPivot.rotation.x = -spot.openAnim * 1.18;
        spot.chestRig.auraMesh.visible = !spot.collected && spot.openAnim > 0.35;
        spot.chestRig.auraMesh.rotation.y += dt * 1.5;
      } else if (!spot.collected) {
        spot.chestRig.auraMesh.visible = true;
        spot.chestRig.auraMesh.rotation.y += dt * 1.5;
      }
    }
  }

  private updateFloatingLoots(dt: number): void {
    for (const loot of this.floatingLoots) {
      if (loot.collected) continue;
      const wy = getWaveHeight(loot.x, loot.z, this.elapsed, getWeatherStormFactor(this.weather));
      loot.mesh.position.y = wy + 0.3;
      loot.mesh.rotation.y += dt * 1.1;

      const distShip = Math.hypot(this.ship.x - loot.x, this.ship.z - loot.z);
      const distPlayer = Math.hypot(this.playerX - loot.x, this.playerZ - loot.z);
      if (distShip < 13 || distPlayer < 5) {
        const res = collectTreasure(this.progression, loot.tier, loot.id);
        if (res.added && res.item) {
          loot.collected = true;
          loot.mesh.visible = false;
          this.audio.playTreasureFanfare();
          this.spawnBurst(loot.x, wy + 1.5, loot.z, 18, 0xffdf6b, 6.2, 0.9, 0.75);
          this.notify('Floating Plunder Claimed!', `${res.item.name} (${res.item.value}g) stowed in hold.`, 'gold');
          this.saveProgress();
          this.emitHudSnapshot();
        }
      }
    }
  }

  private updateNpcIdle(dt: number): void {
    const npcStates = this.progression.worldSim?.npcs;
    for (let i = 0; i < this.world.npcs.length; i++) {
      const npc = this.world.npcs[i];
      const curX = npc.rig.root.position.x;
      const curZ = npc.rig.root.position.z;
      const distPlayer = Math.hypot(this.playerX - curX, this.playerZ - curZ);

      // LOD 2/3 optimization: skip per-frame skeletal updates for distant off-island NPCs
      if (distPlayer > 110) continue;

      const simNpc = npcStates?.[npc.config.id];
      const activity = simNpc?.activity ?? 'standing';

      if (distPlayer < 7.5) {
        // Pause routine, face captain warmly & gesture lightly
        const target = Math.atan2(this.playerX - curX, this.playerZ - curZ);
        let diff = target - npc.rig.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        npc.rig.root.rotation.y += diff * (1 - Math.exp(-6 * dt));
        npc.rig.leftLeg.rotation.x *= 0.85;
        npc.rig.rightLeg.rotation.x *= 0.85;
        npc.rig.leftArm.rotation.x = Math.sin(this.elapsed * 2.6 + i) * 0.22 - 0.12;
      } else {
        // V24 Living Harbor Schedule waypoint + gentle organic station sway
        const baseTx = simNpc ? simNpc.targetX : npc.homeX;
        const baseTz = simNpc ? simNpc.targetZ : npc.homeZ;
        const patrolScale =
          activity === 'guarding' || activity === 'walking'
            ? 1.15
            : activity === 'resting' || activity === 'fishing'
              ? 0.2
              : 0.55;
        const a = this.elapsed * (activity === 'guarding' ? 0.45 : 0.3) + npc.patrolPhase;
        const tx = baseTx + Math.cos(a) * (npc.patrolRadius * patrolScale);
        const tz = baseTz + Math.sin(a * 0.7) * (npc.patrolRadius * 0.6 * patrolScale);
        const dx = tx - curX;
        const dz = tz - curZ;
        const d = Math.hypot(dx, dz);
        if (d > 0.14) {
          const walkSpeed = activity === 'guarding' ? 1.15 : activity === 'resting' ? 0.55 : 0.88;
          const step = Math.min(d, walkSpeed * dt);
          const nx = curX + (dx / d) * step;
          const nz = curZ + (dz / d) * step;
          const ny = Math.max(2.12, getTerrainHeightAt(nx, nz).height);
          npc.rig.root.position.set(nx, ny, nz);
          const moveYaw = Math.atan2(dx, dz);
          let diff = moveYaw - npc.rig.root.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          npc.rig.root.rotation.y += diff * (1 - Math.exp(-4.5 * dt));
          const gait = Math.sin(this.elapsed * 4.0 + i) * 0.34;
          npc.rig.leftLeg.rotation.x = gait;
          npc.rig.rightLeg.rotation.x = -gait;
          npc.rig.leftArm.rotation.x = -gait * 0.65;
        } else {
          // Arrived at schedule station: play role-appropriate idle pose
          npc.rig.leftLeg.rotation.x *= 0.85;
          npc.rig.rightLeg.rotation.x *= 0.85;
          if (activity === 'working' || activity === 'inspecting_cargo' || activity === 'harbor_tasks') {
            npc.rig.leftArm.rotation.x = -0.45 + Math.sin(this.elapsed * 3.4 + i) * 0.28;
          } else if (activity === 'fishing') {
            npc.rig.leftArm.rotation.x = -0.68 + Math.sin(this.elapsed * 1.4 + i) * 0.12;
          } else if (activity === 'talking' || activity === 'trading') {
            npc.rig.leftArm.rotation.x = -0.22 + Math.sin(this.elapsed * 2.8 + i) * 0.18;
          } else {
            npc.rig.leftArm.rotation.x *= 0.9;
          }
        }
      }
      npc.rig.bodyGroup.position.y = Math.sin(this.elapsed * (activity === 'resting' ? 1.2 : 2.0) + i) * 0.035;
    }
  }

  private evaluateInteractions(): void {
    this.currentInteractAction = null;
    this.currentInteractPrompt = null;
    this.currentInteractSubtext = null;

    // 0. While Boarding an Enemy Warship: allow retreating back to The Seafarer via grappling ropes
    if (this.boardingTargetId) {
      if (this.boardingLocalX < -1.1) {
        this.currentInteractPrompt = 'Retreat via Grappling Ropes';
        this.currentInteractSubtext = 'Swing back aboard The Seafarer deck';
        this.currentInteractAction = () => {
          this.audio.playGrappleHook();
          this.endBoardingCombat(true);
          this.notify('Returned to The Seafarer', 'Cut the grappling lines and resumed naval combat.', 'info');
          this.emitHudSnapshot();
        };
      }
      return;
    }

    // 0b. Grapple & Board a nearby crippled/close hostile warship
    if (this.aboardShip && this.canBoardTargetId && this.controlMode !== 'cannon') {
      const targetEntry = this.warships.find((w) => w.state.id === this.canBoardTargetId && w.state.alive);
      if (targetEntry) {
        this.currentInteractPrompt = `Grapple & Board ${targetEntry.state.name}`;
        this.currentInteractSubtext = 'Launch boarding hooks [E] or [G] · Clear enemy deck for +35% bounty!';
        this.currentInteractAction = () => this.startBoardingWarship(targetEntry.state.id);
        return;
      }
    }

    // Check high-priority open-sea hails & shipwreck salvage even while commanding The Seafarer!
    const distMerchant = Math.hypot(this.playerX - this.merchantVessel.x, this.playerZ - this.merchantVessel.z);
    if (distMerchant < 34 && this.controlMode !== 'cannon') {
      this.currentInteractPrompt = 'Hail The Golden Nautilus';
      this.currentInteractSubtext = this.progression.deliveryCargoActive
        ? 'Deliver Tortuga Cargo · Trade Chests & Supplies'
        : 'Trade cargo & buy discounted sea supplies at sea';
      this.currentInteractAction = () => {
        this.exitPointerLock();
        this.audio.playShipBell();
        this.callbacks.onOpenMerchantVessel();
      };
      return;
    }

    const distWreck = Math.hypot(this.playerX - this.shipwreck.x, this.playerZ - this.shipwreck.z);
    if (!this.shipwreck.looted && distWreck < (this.aboardShip ? 24 : 11) && this.controlMode !== 'cannon') {
      this.currentInteractPrompt = `Salvage ${this.shipwreck.name}`;
      this.currentInteractSubtext = 'Search sunken hull for planks, grog & rare treasure';
      this.currentInteractAction = () => {
        this.shipwreck.looted = true;
        this.shipwreck.respawnTimer = 38;
        this.shipwreckRig.beaconGlint.visible = false;
        this.progression.planks += 4;
        this.progression.provisions = Math.min(6, this.progression.provisions + 1);
        const tier: TreasureTier = Math.random() < 0.45 ? 'ancient_relic' : 'silver_chest';
        const lootRes = collectTreasure(this.progression, tier, `wreck_${Date.now()}`);
        const logRes = recordShipwreckSalvage(this.progression, this.shipwreck.name);
        this.audio.playTreasureFanfare();
        this.spawnBurst(this.shipwreck.x, 2.2, this.shipwreck.z, 22, 0xffe270, 6.8, 1.0, 0.9);
        this.notify(
          `Salvaged ${this.shipwreck.name}!`,
          lootRes.added && lootRes.item
            ? `+4 Planks, +1 Grog & ${lootRes.item.name} stowed!`
            : '+4 Planks & +1 Grog recovered (hold full for chest).',
          'gold',
        );
        if (logRes.achievementTitle) {
          this.notify(`Achievement Unlocked: ${logRes.achievementTitle}`, 'Recorded in Captain’s Logbook.', 'discovery');
        }
        if (logRes.questCompleted) {
          this.notify(`Voyage Complete: ${logRes.questCompleted}`, 'Bonus gold & XP awarded!', 'quest');
        }
        const nhSalvage = advanceNewHorizonObjective(this.progression, 'horizon_lost_cargo', 'recover_salvage', 1);
        if (nhSalvage.completedNow) {
          this.notify('New Horizons Ready!', `${nhSalvage.activityTitle} complete — claim in Mastery [Y]!`, 'quest');
        }
        this.handleAdventureSalvageHook('shipwreck');
        this.saveProgress();
        this.emitHudSnapshot();
      };
      return;
    }

    // 0c. V9 Story Sea Landmark: Chapter 1 First Dynasty Shipwreck (inspectable from ship or water!)
    const storyWreck = this.world.story.landmarks.find((l) => l.id === 'ch1Shipwreck');
    if (storyWreck && this.controlMode !== 'cannon') {
      const distStoryWreck = Math.hypot(this.playerX - storyWreck.x, this.playerZ - storyWreck.z);
      if (distStoryWreck < (this.aboardShip ? 26 : 12)) {
        this.currentInteractPrompt = 'Examine First Dynasty Shipwreck';
        this.currentInteractSubtext = 'Inspect glowing ancient astrolabe carved on the prow [E]';
        this.currentInteractAction = () => {
          this.discoverStoryLore('lore_barque_inscription');
          this.triggerCampaignObjective('ch1_shipwreck_symbol', 1);
          this.spawnBurst(storyWreck.x, 3.0, storyWreck.z, 24, 0x52ffd0, 6.2, 0.9, 0.95);
          if (!this.progression.campaign.seenCutsceneIds.includes('shipwreck_discovery')) {
            this.playCutscene('shipwreck_discovery');
          }
          this.saveProgress();
          this.emitHudSnapshot();
        };
        return;
      }
    }

    // 0d. V10 Active Living Ocean World Events (Convoy Rescue, Abandoned Ship, Lost Treasure, Ghost Fleet, Patrol, Volcanic Drift)
    if (this.controlMode !== 'cannon') {
      for (const lwEv of this.progression.livingWorld.activeEvents) {
        if (lwEv.completed || lwEv.kind === 'kraken_attack') continue;
        const dEv = Math.hypot(this.playerX - lwEv.x, this.playerZ - lwEv.z);
        if (dEv < (this.aboardShip ? 34 : 15)) {
          this.currentInteractPrompt = `Resolve: ${lwEv.title}`;
          this.currentInteractSubtext = `${lwEv.objectiveText} · Reward: ${lwEv.rewardGold}g`;
          this.currentInteractAction = () => this.completeLivingWorldEventInteraction(lwEv.instanceId);
          return;
        }
      }
    }

    // 0e. V19 Veil of Stars Characters, Activity Sites & Rival Expedition Hail
    if (this.controlMode !== 'cannon' && this.world.veil) {
      // 1) Veil Characters (Elias Northwind at Tortuga Quay, Lyra Vane, Ravenholt, Starless Captain, Alden's Echo)
      for (const npc of this.world.veil.npcs) {
        const dNpc = Math.hypot(this.playerX - npc.x, this.playerZ - npc.z);
        if (dNpc < (this.aboardShip ? 12 : 4.8)) {
          const spec = VEIL_CHARACTERS[npc.id];
          this.currentInteractPrompt = `Speak with ${spec.name}`;
          this.currentInteractSubtext = `${spec.title} · Veil of Stars Expedition [E]`;
          this.currentInteractAction = () => {
            this.talkVeilCharacterAction(npc.id);
            this.exitPointerLock();
            this.callbacks.onOpenOverlay('veil');
          };
          return;
        }
      }

      // 2) Veil Activity Sites (star charts, tidal caves, lighthouses, wrecks, observatory puzzles)
      const currentTide = computeTideState(this.timeOfDay, this.progression.livingWorld.worldDay);
      for (const site of VEIL_ACTIVITY_SITES) {
        const alreadyDone = this.progression.veilOfStars.completedActivityIds.includes(site.id);
        if (alreadyDone) continue;
        const dSite = Math.hypot(this.playerX - site.x, this.playerZ - site.z);
        const interactRange = this.aboardShip ? 24 : 9.5;
        if (dSite < interactRange) {
          const tideBlocked =
            (site.requiredTide === 'low' && !currentTide.lowTidePassagesOpen) ||
            (site.requiredTide === 'high' && !currentTide.highTideChannelsOpen);
          if (site.id === 'act_starfall_puzzle' || site.id === 'act_observatory_orrery') {
            this.currentInteractPrompt = `Inspect ${site.name}`;
            this.currentInteractSubtext = 'Open Veil Celestial Mechanism [E]';
            this.currentInteractAction = () => {
              this.exitPointerLock();
              this.callbacks.onOpenOverlay('veil');
            };
            return;
          }
          this.currentInteractPrompt = tideBlocked ? `${site.name} (Tide Locked)` : `Investigate: ${site.name}`;
          this.currentInteractSubtext = tideBlocked
            ? site.requiredTide === 'low'
              ? `Submerged during ${currentTide.label} · Low Tide in ~${currentTide.hoursToNextLowTide}h (Use Astral Chronometer [9])`
              : `Reef too shallow during ${currentTide.label} · High Tide in ~${currentTide.hoursToNextHighTide}h`
            : `${site.description} · +${site.rewardGold}g [E]`;
          this.currentInteractAction = () => this.completeVeilActivityAction(site.id);
          return;
        }
      }

      // 3) Diplomatic Parley with Commander Ravenholt's Expedition Frigate
      const rivalRig = this.world.veil.encounters.rival_expedition;
      if (
        rivalRig &&
        rivalRig.alive &&
        !rivalRig.resolved &&
        this.progression.veilOfStars.rivalExpeditionOutcome === 'unresolved'
      ) {
        const dRival = Math.hypot(this.playerX - rivalRig.x, this.playerZ - rivalRig.z);
        if (dRival < 34) {
          this.currentInteractPrompt = "Parley with Commander Ravenholt's Frigate";
          this.currentInteractSubtext = 'Negotiate Observatory access [E] or engage with cannons';
          this.currentInteractAction = () => this.resolveVeilEncounterAction('rival_expedition', 'negotiated');
          return;
        }
      }
    }

    if (this.controlMode === 'helm') {
      this.currentInteractPrompt = 'Leave Ship Helm';
      this.currentInteractSubtext = 'W/S Sails · A/D Steer · Space Anchor · E Leave';
      this.currentInteractAction = () => {
        if (this.mpClient) {
          this.mpClient.send({ type: 'ship:station_release' });
        }
        this.controlMode = 'foot';
        this.audio.playUiClick();
        this.emitHudSnapshot();
      };
      return;
    }

    if (this.controlMode === 'cannon') {
      this.currentInteractPrompt = 'Leave Cannon';
      this.currentInteractSubtext = 'Aim Mouse/WASD · Click/Space Fire · R Reload · E Exit';
      this.currentInteractAction = () => {
        if (this.mpClient) {
          this.mpClient.send({ type: 'ship:station_release' });
        }
        this.controlMode = 'foot';
        this.activeCannonSide = null;
        this.audio.playUiClick();
        this.emitHudSnapshot();
      };
      return;
    }

    // 1. Check Ship Stations when walking aboard The Seafarer
    if (this.aboardShip) {
      // Check active hull leaks first
      const activeLeak = this.ship.leaks.find((l) => l.active);
      if (activeLeak && Math.hypot(this.shipLocalX - activeLeak.localX, this.shipLocalZ - activeLeak.localZ) < 2.6) {
        this.currentInteractPrompt = 'Patch Hull Leak (1 Plank)';
        this.currentInteractSubtext = `Planks left: ${this.progression.planks}`;
        this.currentInteractAction = () => this.handleRepairLeak();
        return;
      }

      // Captain's Logbook Podium on quarterdeck (local +1.38, -3.85)
      if (Math.hypot(this.shipLocalX - 1.38, this.shipLocalZ + 3.85) < 1.55) {
        this.currentInteractPrompt = "Open Captain's Logbook";
        this.currentInteractSubtext = 'Review islands, bestiary, shipwrecks & achievements [L]';
        this.currentInteractAction = () => {
          this.exitPointerLock();
          this.audio.playLogbookPage();
          this.callbacks.onOpenOverlay('logbook');
        };
        return;
      }

      // Helm Wheel at local (0, -3.5)
      if (Math.hypot(this.shipLocalX, this.shipLocalZ + 3.5) < 2.6) {
        this.currentInteractPrompt = 'Take Command of The Seafarer';
        this.currentInteractSubtext = 'Role: Captain · Steer, unfurl sails & weigh anchor';
        this.currentInteractAction = () => {
          if (this.mpClient && this.mpActiveShipId) {
            this.mpClient.send({
              type: 'ship:station_claim',
              shipId: this.mpActiveShipId,
              station: 'helm',
            });
          }
          this.controlMode = 'helm';
          this.activeStationRole = 'captain';
          this.audio.playWoodCreak();
          if (this.progression.tutorialStep < 2) this.progression.tutorialStep = 2;
          this.emitHudSnapshot();
        };
        return;
      }

      // Bow Anchor Capstan at local (0, 4.7)
      if (Math.hypot(this.shipLocalX, this.shipLocalZ - 4.7) < 1.9) {
        this.currentInteractPrompt = this.ship.anchorDropped ? 'Weigh Anchor Capstan' : 'Drop Anchor Capstan';
        this.currentInteractSubtext = this.ship.anchorDropped
          ? 'Raise iron anchor to set sail'
          : 'Lower iron anchor to hold position';
        this.currentInteractAction = () => {
          this.ship.anchorDropped = !this.ship.anchorDropped;
          this.audio.playWoodCreak();
          this.notify(
            this.ship.anchorDropped ? 'Anchor Dropped' : 'Anchor Weighed!',
            this.ship.anchorDropped ? 'Iron flukes bite the seabed.' : 'Capstan raised—ready to sail.',
            'info',
          );
          this.emitHudSnapshot();
        };
        return;
      }

      // Chart Table at local (-1.25, -1.65)
      if (Math.hypot(this.shipLocalX + 1.25, this.shipLocalZ + 1.65) < 1.55) {
        this.currentInteractPrompt = 'Inspect Sea Chart Table';
        this.currentInteractSubtext = 'Role: Navigator · View fleet, events & active voyage [M]';
        this.currentInteractAction = () => {
          this.activeStationRole = 'navigator';
          this.exitPointerLock();
          this.audio.playLogbookPage();
          this.callbacks.onOpenOverlay('map');
        };
        return;
      }

      // Foredeck Cargo Hold Chest at local (0, 2.35)
      if (Math.hypot(this.shipLocalX, this.shipLocalZ - 2.35) < 1.5) {
        this.currentInteractPrompt = 'Inspect Ship Cargo Hold';
        this.currentInteractSubtext = `Stowed treasure chests: ${this.progression.treasures.length} [I]`;
        this.currentInteractAction = () => {
          this.exitPointerLock();
          this.audio.playChestOpen();
          this.callbacks.onOpenOverlay('inventory');
        };
        return;
      }

      // Port Cannon (local +2.15, z in [-1.5, 2.5])
      if (this.shipLocalX > 0.7 && this.shipLocalZ > -2.0 && this.shipLocalZ < 3.4) {
        const activeAmmoSpec = CANNON_AMMO_SPECS[this.progression.selectedAmmo];
        this.currentInteractPrompt = 'Operate Port Broadside';
        this.currentInteractSubtext = `Role: Gunner · ${activeAmmoSpec.shortLabel}: ${getAmmoStockCount(this.progression, this.progression.selectedAmmo)} · [1-4] Switch Ammo`;
        this.currentInteractAction = () => {
          if (this.mpClient && this.mpActiveShipId) {
            this.mpClient.send({
              type: 'ship:station_claim',
              shipId: this.mpActiveShipId,
              station: 'cannon_port',
            });
          }
          this.controlMode = 'cannon';
          this.activeCannonSide = 'port';
          this.activeStationRole = 'gunner';
          this.cannonAimYaw = 0;
          this.cannonAimPitch = 0.14;
          this.audio.playUiClick();
          this.emitHudSnapshot();
        };
        return;
      }

      // Starboard Cannon (local -2.15, z in [-1.5, 2.5])
      if (this.shipLocalX < -0.7 && this.shipLocalZ > -2.0 && this.shipLocalZ < 3.4) {
        const activeAmmoSpec = CANNON_AMMO_SPECS[this.progression.selectedAmmo];
        this.currentInteractPrompt = 'Operate Starboard Broadside';
        this.currentInteractSubtext = `Role: Gunner · ${activeAmmoSpec.shortLabel}: ${getAmmoStockCount(this.progression, this.progression.selectedAmmo)} · [1-4] Switch Ammo`;
        this.currentInteractAction = () => {
          if (this.mpClient && this.mpActiveShipId) {
            this.mpClient.send({
              type: 'ship:station_claim',
              shipId: this.mpActiveShipId,
              station: 'cannon_starboard',
            });
          }
          this.controlMode = 'cannon';
          this.activeCannonSide = 'starboard';
          this.activeStationRole = 'gunner';
          this.cannonAimYaw = 0;
          this.cannonAimPitch = 0.14;
          this.audio.playUiClick();
          this.emitHudSnapshot();
        };
        return;
      }

      // Ship Bell beside mast (local +0.88, +0.68)
      if (Math.hypot(this.shipLocalX - 0.88, this.shipLocalZ - 0.68) < 1.65) {
        this.currentInteractPrompt = 'Ring Ship Bell';
        this.currentInteractSubtext = 'Also press [G] anywhere aboard ship';
        this.currentInteractAction = () => this.ringShipBell();
        return;
      }
    }

    // 2. Physical Tortuga Harbor Voyage Contract Board at (8.2, 13.5)
    if (!this.aboardShip && Math.hypot(this.playerX - 8.2, this.playerZ - 13.5) < 3.1) {
      this.currentInteractPrompt = 'Inspect Harbor Voyage Board';
      this.currentInteractSubtext = 'Accept Treasure, Bounty, Delivery, Exploration & Monster contracts [J]';
      this.currentInteractAction = () => {
        this.exitPointerLock();
        this.audio.playLogbookPage();
        this.callbacks.onOpenOverlay('quests');
      };
      return;
    }

    // 2a. V10 Tortuga Harbor Festival Lantern Pavilion
    if (
      !this.aboardShip &&
      this.progression.livingWorld.activeFestivalId &&
      Math.hypot(this.playerX - FESTIVAL_PAVILION_POS.x, this.playerZ - FESTIVAL_PAVILION_POS.z) < 4.4
    ) {
      const fest = HARBOR_FESTIVALS[this.progression.livingWorld.activeFestivalId];
      const alreadyDone = this.progression.livingWorld.claimedFestivalCycles.includes(
        this.progression.livingWorld.festivalCycleId,
      );
      this.currentInteractPrompt = alreadyDone
        ? `Festival Pavilion (${fest.name} Complete)`
        : `Join ${fest.name}`;
      this.currentInteractSubtext = alreadyDone
        ? 'Open Living Ocean Almanac [U] for active world events & challenges'
        : `${fest.taskTitle} · Reward: +${fest.rewardGold}g & +${fest.rewardXp} XP`;
      this.currentInteractAction = () => {
        if (alreadyDone) {
          this.exitPointerLock();
          this.callbacks.onOpenOverlay('living_world');
        } else {
          this.participateFestivalAction();
        }
      };
      return;
    }

    // 2b. V9 Main Story Characters (Captain Adrian Vale, Elara Wren, Admiral Thorne, Morgan Blacktide, Veiled Oracle)
    if (!this.aboardShip) {
      for (const sNpc of this.world.story.storyNpcs) {
        if (Math.hypot(this.playerX - sNpc.x, this.playerZ - sNpc.z) < 4.2) {
          this.currentInteractPrompt = `Speak with ${sNpc.profile.name}`;
          this.currentInteractSubtext = `${sNpc.profile.role} · Story Campaign`;
          this.currentInteractAction = () => this.openStoryDialogue(sNpc.id);
          return;
        }
      }

      // 2c. V9 Physical Story Landmarks (Resonator Pedestal, Ch2 Vault, Ch3 Archives, Ch4 Stolen Cargo, Ch8 Heart of the Abyss)
      for (const lm of this.world.story.landmarks) {
        if (lm.id === 'ch1SeaAnomaly' || lm.id === 'ch1Shipwreck') continue;
        const dist = lm.underwater
          ? Math.hypot(this.playerX - lm.x, this.playerY - lm.y, this.playerZ - lm.z)
          : Math.hypot(this.playerX - lm.x, this.playerZ - lm.z);
        const reach = lm.underwater ? 7.8 : 4.4;
        if (dist < reach) {
          this.currentInteractPrompt = `Inspect ${lm.label}`;
          this.currentInteractSubtext = lm.underwater
            ? 'Final Sanctum · Confront Vaelor, The Drowned King [E]'
            : 'Story Campaign Landmark [E]';
          this.currentInteractAction = () => {
            if (lm.id === 'tortugaResonator') {
              this.openStoryDialogue('elara_wren');
            } else if (lm.id === 'ch2MapFragment') {
              this.triggerCampaignObjective('ch2_recover_map_fragment', 1);
              this.spawnBurst(lm.x, lm.y + 1.5, lm.z, 20, 0xffdf75, 5.4, 0.8, 0.85);
            } else if (lm.id === 'ch3ArchiveDesk') {
              this.discoverStoryLore('lore_crownfall_dossier');
              this.triggerCampaignObjective('ch3_inspect_archives', 1);
              this.spawnBurst(lm.x, lm.y + 1.4, lm.z, 20, 0xffdf75, 5.2, 0.8, 0.85);
            } else if (lm.id === 'ch4StolenCargo') {
              this.triggerCampaignObjective('ch4_inspect_cargo', 1);
              this.spawnBurst(lm.x, lm.y + 1.4, lm.z, 20, 0x52ffd0, 5.2, 0.8, 0.85);
            } else if (lm.id === 'ch8AbyssalCore') {
              if (!this.progression.campaign.seenCutsceneIds.includes('heart_of_the_abyss')) {
                this.playCutscene('heart_of_the_abyss');
              }
              this.openStoryDialogue('drowned_king');
            }
          };
          return;
        }
      }

      // 2d. V9 Physical Collectible Lore Tablets & Harbor Ledgers
      for (const lt of this.world.story.loreTablets) {
        if (Math.hypot(this.playerX - lt.x, this.playerZ - lt.z) < 3.8) {
          this.currentInteractPrompt = lt.discovered
            ? `Re-read ${lt.entry.title}`
            : `Inspect ${lt.entry.title}`;
          this.currentInteractSubtext = lt.discovered
            ? 'Logged in Story Journal Lore Archive [O]'
            : `Lore Discovery · +${lt.entry.rewardGold}g · +${lt.entry.rewardXp} XP`;
          this.currentInteractAction = () => {
            if (!lt.discovered) {
              this.discoverStoryLore(lt.entry.id);
              this.spawnBurst(lt.x, lt.y + 1.4, lt.z, 18, 0x5effd8, 5.0, 0.75, 0.8);
            } else {
              this.exitPointerLock();
              this.audio.playLogbookPage();
              this.callbacks.onOpenOverlay('campaign');
            }
          };
          return;
        }
      }

      // 2e. V13 On-Foot Coastal Fortress Command Center Capture & Ship Capture Check
      if (this.progression.fleet) {
        for (const fId of FORTRESS_ORDER) {
          const fort = this.progression.fleet.fortresses[fId];
          if (!fort || fort.controllingFaction === 'free_sailors') continue;
          const distKeep = Math.hypot(this.playerX - fort.x, this.playerZ - fort.z);
          if (distKeep < 12.5) {
            const landingReady = isFortressLandingAvailable(fort);
            if (!landingReady) {
              this.currentInteractPrompt = `${fort.name} Fortifications Intact`;
              this.currentInteractSubtext = 'Destroy at least 2 cannon batteries or breach the Command Center from sea first!';
              this.currentInteractAction = () => {
                this.notify('Siege Required', 'Bombard the fortress batteries or ammo depot from your ship before capturing.', 'info');
              };
              return;
            }
            if (fort.garrisonRemaining > 0) {
              this.currentInteractPrompt = `Clear ${fort.name} Garrison (${fort.garrisonRemaining} left)`;
              this.currentInteractSubtext = 'Use your Cutlass [Left Click] or Pistol [F] to defeat the remaining defenders!';
              this.currentInteractAction = () => {
                this.performCutlassAttack();
              };
              return;
            }
            const firstFortKey = `fortress_first_${fort.id}`;
            const fortGold = this.progression.fleet.claimedWarRewardIds.includes(firstFortKey) ? 240 : 680;
            const fortXp = this.progression.fleet.claimedWarRewardIds.includes(firstFortKey) ? 180 : 480;
            this.currentInteractPrompt = `Capture ${fort.name} Command Center`;
            this.currentInteractSubtext = `Claim Fortress for The Free Sailors · +${fortGold}g · +${fortXp} XP`;
            this.currentInteractAction = () => {
              this.captureFortressAssaultAction(fort.id);
            };
            return;
          }
        }
      }
    }

    // 2f. V13 Capture Disabled Enemy Warship (from ship deck or nearby)
    for (const enemy of this.battleEnemyShips) {
      if (!enemy.alive || !enemy.capturable || !enemy.disabled || enemy.captured) continue;
      if (Math.hypot(this.ship.x - enemy.x, this.ship.z - enemy.z) < 38) {
        this.currentInteractPrompt = `Capture Disabled ${enemy.name}`;
        this.currentInteractSubtext = 'Seize the disabled vessel as a prize & complete objective!';
        this.currentInteractAction = () => {
          this.captureDisabledShipAction(enemy.id);
        };
        return;
      }
    }

    // 3. Harbor NPCs (using live stroll position)
    for (const npc of this.world.npcs) {
      const nx = npc.rig.root.position.x;
      const nz = npc.rig.root.position.z;
      if (Math.hypot(this.playerX - nx, this.playerZ - nz) < 3.8) {
        this.currentInteractPrompt = `Talk to ${npc.config.name}`;
        this.currentInteractSubtext = npc.config.role;
        this.currentInteractAction = () => {
          this.exitPointerLock();
          this.audio.playUiClick();
          this.onboardingTalkedToNpc = true;
          this.evaluateOnboardingProgress();
          const advNpc = onAdventureNpcTalked(this.progression, npc.config.id);
          if (advNpc.updated) {
            if (advNpc.message) {
              this.notify('Grand Adventure', advNpc.message, 'quest');
            }
            this.saveProgress();
            this.emitHudSnapshot();
            if (advNpc.openEncounterModal && this.callbacks.onOpenAdventureEncounter) {
              this.callbacks.onOpenAdventureEncounter();
              return;
            }
          }
          const ivNpc = progressInfiniteVoyageByEvent(this.progression, {
            kind: 'talk_npc',
            npcId: npc.config.id,
            x: nx,
            z: nz,
          });
          if (ivNpc.advanced) {
            this.notify(
              ivNpc.readyToClaim ? 'Infinite Voyage Ready to Claim!' : 'Infinite Voyage Updated',
              ivNpc.completedStepTitle ?? `Spoke with ${npc.config.name}.`,
              ivNpc.readyToClaim ? 'gold' : 'quest',
            );
            this.saveProgress();
            this.emitHudSnapshot();
          }
          this.callbacks.onOpenNpc(npc.config.id);
        };
        return;
      }
    }

    // 3b. V23 Grand Adventure Site Encounter Interaction (when physically at a puzzle, decision, or boss site)
    const activeAdvCtx = getActiveAdventureStage(this.progression);
    if (
      activeAdvCtx &&
      !activeAdvCtx.stage.targetNpcId &&
      activeAdvCtx.progress.stageSiteReached &&
      (activeAdvCtx.stage.actionKind === 'puzzle' ||
        activeAdvCtx.stage.actionKind === 'decision' ||
        activeAdvCtx.stage.actionKind === 'boss_encounter')
    ) {
      const advWp = getActiveAdventureWaypoint(this.progression);
      if (advWp && Math.hypot(this.playerX - advWp.x, this.playerZ - advWp.z) <= advWp.radius + 12) {
        this.currentInteractPrompt = `Engage: ${activeAdvCtx.stage.title}`;
        this.currentInteractSubtext = `${activeAdvCtx.def.title} · ${activeAdvCtx.stage.subtitle}`;
        this.currentInteractAction = () => {
          this.exitPointerLock();
          this.audio.playUiClick();
          this.callbacks.onOpenAdventureEncounter?.();
        };
        return;
      }
    }

    // 4. Hidden Island Exploration Sites (Caves, Ruins, Shipwreck Beaches, Camps, Rune Sanctum)
    if (!this.aboardShip) {
      for (const site of this.world.siteMarkers) {
        if (site.discovered) continue;
        if (Math.hypot(this.playerX - site.config.x, this.playerZ - site.config.z) < 4.4) {
          this.currentInteractPrompt = `Inspect ${site.config.name}`;
          this.currentInteractSubtext = `Hidden Landmark · Recover ${site.config.collectibleName}`;
          this.currentInteractAction = () => {
            const res = recordSiteDiscovery(this.progression, site.config.id);
            if (!res.discovered) return;
            site.discovered = true;
            site.glint.visible = false;
            this.audio.playDiscoveryChime();
            this.spawnBurst(site.config.x, site.group.position.y + 1.4, site.config.z, 22, 0x5effcf, 5.8, 0.8, 0.9);
            this.notify(
              `Landmark Logged: ${res.siteName}`,
              `Collected ${res.collectibleName} · +${res.rewardGold} Gold`,
              'discovery',
            );
            if (res.achievementTitle) {
              this.notify(`Achievement Unlocked: ${res.achievementTitle}`, 'Check Captain’s Logbook & Shipwright!', 'quest');
            }
            if (res.questCompleted) {
              this.notify(`Voyage Complete: ${res.questCompleted}`, 'Rank-scaled gold & XP awarded!', 'quest');
            }
            const nhCart = advanceNewHorizonObjective(
              this.progression,
              'horizon_mysterious_cartographer',
              'chart_landmarks',
              1,
            );
            if (nhCart.completedNow) {
              this.notify('New Horizons Ready!', `${nhCart.activityTitle} complete — claim in Mastery [Y]!`, 'quest');
            }
            this.handleAdventureSalvageHook('island_site');
            this.saveProgress();
            this.emitHudSnapshot();
          };
          return;
        }
      }
    }

    // 4b. V6 Frontier Interactive Props (Underwater Relics, Verdant Rune Obelisks, Volcanic Obsidian Veins, Palm Haven Fishing)
    if (!this.aboardShip && !this.boardingTargetId) {
      // Collect Sunken Kingdom Relics underwater
      if (this.isDiving || this.inWater) {
        for (const relic of this.world.frontier.underwaterRelics) {
          if (relic.collected) continue;
          const dist3d = Math.hypot(
            this.playerX - relic.spec.x,
            this.playerY - relic.spec.y,
            this.playerZ - relic.spec.z,
          );
          if (dist3d < 4.6) {
            this.currentInteractPrompt = `Recover ${relic.spec.name}`;
            this.currentInteractSubtext = `Sunken Kingdom Relic · +${relic.spec.bonusGold}g`;
            this.currentInteractAction = () => {
              relic.collected = true;
              relic.group.visible = false;
              if (!this.progression.frontier.collectedUnderwaterRelicIds.includes(relic.spec.id)) {
                this.progression.frontier.collectedUnderwaterRelicIds.push(relic.spec.id);
              }
              this.progression.gold += relic.spec.bonusGold;
              this.progression.society.profile.totalGoldEarned += relic.spec.bonusGold;
              collectTreasure(this.progression, relic.spec.tier, relic.spec.id);
              const qRes = advanceQuestProgress(this.progression, 'quest_whispers_below', 1);
              this.audio.playTreasureFanfare();
              this.spawnBurst(relic.spec.x, relic.spec.y + 1.0, relic.spec.z, 20, 0x4fffde, 5.2, 0.75, 0.85);
              this.notify(
                `Recovered ${relic.spec.name}!`,
                `+${relic.spec.bonusGold} Gold & stowed relic in hold.`,
                'gold',
              );
              if (qRes.completedNow) {
                this.notify(`Quest Complete: ${qRes.questTitle}`, `+${qRes.rewardGold} Gold`, 'quest');
              }
              const nhRelic = advanceNewHorizonObjective(this.progression, 'horizon_deep_current', 'recover_relic', 1);
              if (nhRelic.completedNow) {
                this.notify('New Horizons Ready!', `${nhRelic.activityTitle} complete — claim in Mastery [Y]!`, 'quest');
              }
              this.handleAdventureSalvageHook('underwater_relic');
              this.saveProgress();
              this.emitHudSnapshot();
            };
            return;
          }
        }

        // V14 Endless Abyss Interactive Props: Diving Bells, Salvage Nodes, First Dynasty Puzzles & Archives
        for (const bell of DIVING_BELL_STATIONS) {
          const distBell = Math.hypot(this.playerX - bell.x, this.playerY - bell.bellY, this.playerZ - bell.z);
          if (distBell < 6.5) {
            this.currentInteractPrompt = `Use ${bell.name}`;
            this.currentInteractSubtext = 'Refill 100% O2 & HP · Ascend to Surface Buoy';
            this.currentInteractAction = () => {
              const stats = computeAbyssDiveStats(this.progression);
              this.playerOxygen = stats.maxOxygen;
              this.playerHp = this.playerMaxHp;
              if (!this.progression.abyss.unlockedDivingBellIds.includes(bell.id)) {
                this.progression.abyss.unlockedDivingBellIds.push(bell.id);
              }
              this.playerX = bell.x + 3.0;
              this.playerY = -0.35;
              this.playerZ = bell.z + 3.0;
              this.playerVy = 0;
              this.audio.playShipBell();
              this.audio.playBubbleBurst();
              this.notify(`${bell.name} Ascent`, 'Oxygen & Health fully restored at the surface buoy.', 'discovery');
              this.saveProgress();
              this.emitHudSnapshot();
            };
            return;
          }
        }

        for (const salv of ABYSS_SALVAGE_NODES) {
          if (this.progression.abyss.collectedSalvageIds.includes(salv.id)) continue;
          const distS = Math.hypot(this.playerX - salv.x, this.playerY - salv.y, this.playerZ - salv.z);
          if (distS < 5.0) {
            this.currentInteractPrompt = `Salvage ${salv.name}`;
            this.currentInteractSubtext = salv.requiresSalvageTool
              ? `Deep Sea Mining · Requires Salvage Cutter (+${salv.rewardGold}g)`
              : `Underwater Salvage · +${salv.rewardGold}g · +${salv.rewardXp} XP`;
            this.currentInteractAction = () => {
              const res = collectAbyssSalvage(this.progression, salv.id);
              if (!res.ok) {
                this.notify('Salvage Locked', res.message, 'danger');
                return;
              }
              awardXp(this.progression, res.xpEarned);
              evaluateCaptainTitleUnlocks(this.progression);
              this.audio.playTreasureFanfare();
              this.spawnBurst(salv.x, salv.y + 1.2, salv.z, 22, 0x38e8d8, 5.5, 0.8, 0.85);
              this.notify(salv.name, res.message, 'gold');
              if (res.expeditionCompleted) {
                this.notify('Underwater Expedition Complete!', 'Check Abyssal Dive Journal [B] for your next mission.', 'quest');
              }
              this.handleAdventureSalvageHook('underwater_relic');
              this.saveProgress();
              this.emitHudSnapshot();
            };
            return;
          }
        }

        for (const pid of ABYSS_PUZZLE_ORDER) {
          if (this.progression.abyss.solvedPuzzleIds.includes(pid)) continue;
          const puzzle = ABYSS_PUZZLES[pid];
          for (const node of puzzle.nodes) {
            const distP = Math.hypot(this.playerX - node.x, this.playerY - node.y, this.playerZ - node.z);
            if (distP < 5.0) {
              this.currentInteractPrompt = `Activate ${node.label}`;
              this.currentInteractSubtext = `${puzzle.name} · ${puzzle.clueTitle}`;
              this.currentInteractAction = () => {
                const res = interactAbyssPuzzleNode(this.progression, pid, node.nodeId);
                this.audio.playAncientMechanism();
                if (res.solvedNow) {
                  this.audio.playTreasureFanfare();
                  this.spawnBurst(node.x, node.y + 2.6, node.z, 28, 0x4ade80, 6.5, 0.9, 0.9);
                  if (
                    this.progression.abyss.solvedPuzzleIds.length >= ABYSS_PUZZLE_ORDER.length &&
                    this.progression.abyss.defeatedBossCounts.abyssal_warden > 0
                  ) {
                    unlockAchievement(this.progression, 'cathedral_keeper');
                  }
                  evaluateCaptainTitleUnlocks(this.progression);
                }
                this.notify(puzzle.name, res.message, res.solvedNow ? 'gold' : res.reset ? 'danger' : 'discovery');
                this.saveProgress();
                this.emitHudSnapshot();
              };
              return;
            }
          }
        }

        for (const arch of SUBMERGED_ARCHIVES) {
          const distA = Math.hypot(this.playerX - arch.x, this.playerY - arch.y, this.playerZ - arch.z);
          if (distA < 4.8) {
            const already = this.progression.abyss.discoveredArchiveIds.includes(arch.id);
            this.currentInteractPrompt = already ? `Re-read ${arch.title}` : `Decipher ${arch.title}`;
            this.currentInteractSubtext = `${arch.perspective} · First Dynasty Archive`;
            this.currentInteractAction = () => {
              const res = recordSubmergedArchive(this.progression, arch.id);
              this.audio.playDiscoveryChime();
              if (res.discoveredNow) {
                awardXp(this.progression, arch.rewardXp);
                evaluateCaptainTitleUnlocks(this.progression);
              }
              this.notify(arch.title, arch.excerpt.slice(0, 110) + '...', 'discovery');
              this.saveProgress();
              this.emitHudSnapshot();
            };
            return;
          }
        }
      }

      // Activate Verdant Ruins Ancient Rune Obelisks
      for (const rp of this.world.frontier.runePillars) {
        if (rp.activated) continue;
        if (Math.hypot(this.playerX - rp.x, this.playerZ - rp.z) < 4.2) {
          this.currentInteractPrompt = `Attune ${rp.name}`;
          this.currentInteractSubtext = 'Verdant Ruins Ancient Temple Puzzle';
          this.currentInteractAction = () => {
            const res = activateVerdantRune(this.progression, rp.id);
            if (!res.activated) return;
            rp.activated = true;
            const mat = rp.crystal.material as THREE.MeshStandardMaterial;
            mat.color.setHex(0x4fffc3);
            mat.emissive.setHex(0x1ee6a5);
            mat.emissiveIntensity = 2.0;
            this.audio.playDiscoveryChime();
            this.spawnBurst(rp.x, rp.crystal.position.y, rp.z, 18, 0x4fffc3, 5.5, 0.7, 0.85);
            this.notify(res.solvedNow ? 'Verdant Temple Unlocked!' : 'Ancient Rune Attuned', res.message, 'discovery');
            if (res.solvedNow) {
              awardXp(this.progression, 180);
              this.audio.playTreasureFanfare();
            }
            this.triggerCampaignObjective('ch2_verdant_ruins_puzzle', 1);
            this.saveProgress();
            this.emitHudSnapshot();
          };
          return;
        }
      }

      // Mine Ashen Frontier Volcanic Obsidian Mineral Seams
      for (const node of this.world.frontier.mineralNodes) {
        if (node.harvested) continue;
        if (Math.hypot(this.playerX - node.x, this.playerZ - node.z) < 4.2) {
          this.currentInteractPrompt = `Mine ${node.name}`;
          this.currentInteractSubtext = 'Harvest rare Volcanic Obsidian trade cargo';
          this.currentInteractAction = () => {
            const res = harvestVolcanicMineral(this.progression, node.id);
            if (!res.harvested) return;
            node.harvested = true;
            node.crystal.visible = false;
            this.audio.playDig();
            this.audio.playCoinClink();
            this.spawnBurst(node.x, node.group.position.y + 1.3, node.z, 20, 0xff6b2b, 5.8, 0.75, 0.85);
            this.notify('Volcanic Obsidian Mined!', res.message, 'gold');
            const qRes = advanceQuestProgress(this.progression, 'quest_fire_beneath_waves', 1);
            if (qRes.completedNow) {
              this.audio.playTreasureFanfare();
              this.notify(`Quest Complete: ${qRes.questTitle}`, `+${qRes.rewardGold} Gold`, 'quest');
            }
            this.saveProgress();
            this.emitHudSnapshot();
          };
          return;
        }
      }

      // Palm Haven Pier Fishing Activity
      if (
        this.fishingCooldown <= 0 &&
        Math.hypot(this.playerX - PALM_HAVEN_FISHING_SPOT.x, this.playerZ - PALM_HAVEN_FISHING_SPOT.z) < 4.8
      ) {
        this.currentInteractPrompt = 'Cast Fishing Line';
        this.currentInteractSubtext = 'Palm Haven Lagoon · Catch Smoked Fish cargo & Provisions';
        this.currentInteractAction = () => {
          this.fishingCooldown = 3.5;
          const catchRes = performFishingCatch(this.progression);
          this.audio.playWaterSplash();
          this.audio.playCoinClink();
          this.spawnBurst(PALM_HAVEN_FISHING_SPOT.x, 0.5, PALM_HAVEN_FISHING_SPOT.z + 2.5, 14, 0x8ef2ff, 4.4, 0.5, 0.6);
          this.notify(
            `Caught ${catchRes.catchName}!`,
            `+${catchRes.goldBonus}g · +${catchRes.cargoUnits} Smoked Reef Fish cargo · +1 Provision`,
            'gold',
          );
          this.saveProgress();
          this.emitHudSnapshot();
        };
        return;
      }
    }

    // 5. Climb aboard The Seafarer from Harbor Pier or Swimming in Water!
    const distToShip = Math.hypot(this.playerX - this.ship.x, this.playerZ - this.ship.z);
    if (!this.aboardShip && distToShip < 13.5 && !this.isDiving) {
      this.currentInteractPrompt = 'Board The Seafarer';
      this.currentInteractSubtext = 'Climb onto the main deck';
      this.currentInteractAction = () => {
        this.aboardShip = true;
        this.inWater = false;
        this.isDiving = false;
        this.underwaterDepth = 0;
        this.shipLocalX = 0;
        this.shipLocalZ = -2.2;
        this.playerVy = 0;
        this.audio.playWoodCreak();
        if (this.progression.tutorialStep === 0) this.progression.tutorialStep = 1;
        this.emitHudSnapshot();
      };
      return;
    }

    // 4. Buried Treasure Spots (Dig & Collect)
    for (const spot of this.world.treasureSpots) {
      if (spot.collected) continue;
      const dist = Math.hypot(this.playerX - spot.config.x, this.playerZ - spot.config.z);
      if (dist < 4.2) {
        if (!spot.dug) {
          this.currentInteractPrompt = 'Dig for Buried Treasure';
          this.currentInteractSubtext = spot.config.landmarkHint;
          this.currentInteractAction = () => {
            if (this.digCooldown > 0) return;
            this.digCooldown = 0.65;
            this.digAnimTimer = 0.65;
            spot.dug = true;
            spot.markerGroup.visible = false;
            spot.chestRig.root.visible = true;
            this.audio.playDig();
            this.audio.playChestOpen();
            this.audio.playTreasureFanfare();
            this.spawnBurst(spot.config.x, spot.groundY + 0.5, spot.config.z, 18, 0xd8b679, 5.5, 0.85, 0.65);
            this.spawnBurst(spot.config.x, spot.groundY + 0.9, spot.config.z, 18, 0xffe270, 5.2, 0.7, 0.95);
            this.notify('Treasure Unearthed!', 'Press E again to claim the gleaming chest.', 'gold');
          };
          return;
        } else {
          this.currentInteractPrompt = 'Claim Treasure Chest';
          this.currentInteractSubtext = 'Stow inside your ship hold';
          this.currentInteractAction = () => {
            if (this.mpClient) {
              // Authoritative unique treasure claim on server (anti-duplication!)
              this.mpClient.send({ type: 'treasure:claim', spotId: spot.config.id });
              return;
            }
            const res = collectTreasure(this.progression, spot.config.tier, spot.config.id);
            if (!res.added || !res.item) {
              this.notify('Hold Full', res.reason ?? 'Sell treasure at Tortuga Harbor first.', 'danger');
              return;
            }
            spot.collected = true;
            spot.chestRig.root.visible = false;
            if (!this.progression.dugSpotIds.includes(spot.config.id)) {
              this.progression.dugSpotIds.push(spot.config.id);
            }
            // Mark matching map completed
            for (const m of this.progression.maps) {
              if (m.spotId === spot.config.id) m.completed = true;
            }
            this.audio.playCoinClink();
            this.spawnBurst(spot.config.x, spot.groundY + 1.0, spot.config.z, 20, 0xffe066, 6.0, 0.75, 0.8);
            this.notify(
              `Claimed ${res.item.name}!`,
              `Worth ${res.item.value} Gold at Tortuga Gold Merchant.`,
              'gold',
            );
            const qRes = advanceQuestProgress(this.progression, 'quest_buried_secrets', 1);
            if (qRes.completedNow) {
              this.notify(`Quest Complete: ${qRes.questTitle}`, `+${qRes.rewardGold} Gold`, 'quest');
            }
            const nhDig = advanceNewHorizonObjective(this.progression, 'horizon_lost_cargo', 'recover_salvage', 1);
            if (nhDig.completedNow) {
              this.notify('New Horizons Ready!', `${nhDig.activityTitle} complete — claim in Mastery [Y]!`, 'quest');
            }
            if (this.progression.tutorialStep < 4) this.progression.tutorialStep = 4;
            this.handleAdventureSalvageHook('treasure');
            this.saveProgress();
            this.emitHudSnapshot();
          };
          return;
        }
      }
    }
  }

  private updateCamera(dt: number): void {
    // V9 In-Engine 3D Cutscene Camera Controller (smooth cubic ease; restores player camera cleanly on skip/end)
    if (this.activeCutscene) {
      const def = CUTSCENES[this.activeCutscene.id];
      if (def) {
        const rawT = THREE.MathUtils.clamp(this.activeCutscene.elapsed / Math.max(0.1, def.durationSec), 0, 1);
        const t = rawT * rawT * (3 - 2 * rawT);
        this.playerRig.root.visible = true;
        this.camPos.set(
          THREE.MathUtils.lerp(def.startPos[0], def.endPos[0], t),
          THREE.MathUtils.lerp(def.startPos[1], def.endPos[1], t),
          THREE.MathUtils.lerp(def.startPos[2], def.endPos[2], t),
        );
        this.camLook.set(
          THREE.MathUtils.lerp(def.startLook[0], def.endLook[0], t),
          THREE.MathUtils.lerp(def.startLook[1], def.endLook[1], t),
          THREE.MathUtils.lerp(def.startLook[2], def.endLook[2], t),
        );
        this.camera.position.copy(this.camPos);
        this.camera.lookAt(this.camLook);
        if (Math.abs(this.camera.fov - 52) > 0.1) {
          this.camera.fov += (52 - this.camera.fov) * (1 - Math.exp(-5 * dt));
          this.camera.updateProjectionMatrix();
        }
        return;
      }
    }

    const k = 1 - Math.exp(-8.5 * dt);
    const motionScale = this.gameSettings.reducedCameraMotion ? 0 : 1;
    const shake = this.cameraTrauma * this.cameraTrauma * motionScale;
    const shakeX = (Math.random() - 0.5) * shake * 0.85;
    const shakeY = (Math.random() - 0.5) * shake * 0.65;

    if (this.mode !== 'playing' && this.spyglassActive) {
      this.spyglassActive = false;
    }
    this.playerRig.root.visible = !this.spyglassActive;

    if (this.spyglassActive && this.controlMode !== 'cannon') {
      // First-person optical Brass Spyglass view looking cleanly across the horizon
      const eyeHeight = this.controlMode === 'helm' ? 2.55 : 2.05;
      const horizonPitch = THREE.MathUtils.clamp(this.camPitch - 0.22, -0.45, 0.45);
      const cosP = Math.cos(horizonPitch);
      _v1.set(this.playerX, this.playerY + eyeHeight, this.playerZ);
      _v2.set(
        _v1.x + Math.sin(this.camYaw) * cosP * 48,
        _v1.y - Math.sin(horizonPitch) * 48,
        _v1.z + Math.cos(this.camYaw) * cosP * 48,
      );
      this.camPos.lerp(_v1, 1 - Math.exp(-14 * dt));
      this.camLook.lerp(_v2, 1 - Math.exp(-14 * dt));
    } else if (this.controlMode === 'cannon') {
      const side = this.activeCannonSide ?? 'port';
      const worldYaw = this.ship.heading + (side === 'port' ? Math.PI / 2 : -Math.PI / 2) + this.cannonAimYaw;
      _v1.set(
        this.playerX - Math.sin(worldYaw) * 2.3,
        this.playerY + 1.85,
        this.playerZ - Math.cos(worldYaw) * 2.3,
      );
      _v2.set(
        this.playerX + Math.sin(worldYaw) * 26,
        this.playerY + 1.4 + Math.sin(this.cannonAimPitch) * 24,
        this.playerZ + Math.cos(worldYaw) * 26,
      );
      this.camPos.lerp(_v1, k);
      this.camLook.lerp(_v2, k);
    } else if (this.controlMode === 'helm') {
      // Gently align helm camera behind ship heading when not actively free-looking with mouse
      if (this.helmMouseOrbitTimer <= 0 && !this.isRightDragging) {
        let diff = this.ship.heading - this.camYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.camYaw += diff * (1 - Math.exp(-2.6 * dt));
      }
      const dist = 17.5 + this.ship.speed * 0.14;
      const height = 7.4 + Math.sin(this.camPitch) * 7.5;
      _v1.set(
        this.ship.x - Math.sin(this.camYaw) * dist,
        Math.max(2.6, this.ship.y + height),
        this.ship.z - Math.cos(this.camYaw) * dist,
      );
      _v2.set(
        this.ship.x + Math.sin(this.ship.heading) * 6,
        this.ship.y + 3.6,
        this.ship.z + Math.cos(this.ship.heading) * 6,
      );
      this.camPos.lerp(_v1, k);
      this.camLook.lerp(_v2, k);
    } else {
      const dist = 7.6;
      const horiz = Math.cos(this.camPitch) * dist;
      const vert = 2.6 + Math.sin(this.camPitch) * dist;
      const safeCam = computeSafeThirdPersonCameraPosition({
        anchorX: this.playerX,
        anchorY: this.playerY + 1.85,
        anchorZ: this.playerZ,
        desiredX: this.playerX - Math.sin(this.camYaw) * horiz,
        desiredY: Math.max(this.playerY + 1.1, this.playerY + vert),
        desiredZ: this.playerZ - Math.cos(this.camYaw) * horiz,
        isDiving: this.isDiving,
        sampleGroundY: (sx, sz) => getTerrainHeightAt(sx, sz).height,
        sampleWaterY: (sx, sz) => getWaveHeight(sx, sz, this.elapsed, 0),
        sampleSeabedY: (sx, sz) => getAbyssSeabedDepthAt(sx, sz) ?? getSeabedHeightAt(sx, sz),
      });
      _v1.set(safeCam.x, safeCam.y, safeCam.z);

      _v2.set(
        this.playerX + Math.sin(this.camYaw) * 2.0,
        this.playerY + 1.85,
        this.playerZ + Math.cos(this.camYaw) * 2.0,
      );
      this.camPos.lerp(_v1, k);
      this.camLook.lerp(_v2, k);
    }

    this.camera.position.set(this.camPos.x + shakeX, this.camPos.y + shakeY, this.camPos.z);
    this.camera.lookAt(this.camLook);

    // Optical Spyglass zoom (22° FOV), underwater depth FOV (63°), or sailing speed FOV kick
    const targetFov = this.spyglassActive
      ? 22
      : this.isDiving
        ? 63
        : this.controlMode === 'helm'
          ? 58 + Math.min(10, this.ship.speed * 0.35)
          : 58;
    const fovSpeed = this.spyglassActive ? 10 : 5.5;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov += (targetFov - this.camera.fov) * (1 - Math.exp(-fovSpeed * dt));
      this.camera.updateProjectionMatrix();
    }
  }

  private updateParticles(dt: number): void {
    let anyChanged = false;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyChanged = true;
      p.age += dt;
      if (p.age >= p.maxAge) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.particleMesh.setMatrixAt(i, _mat4);
        continue;
      }
      p.vy -= 9.5 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const lifeRatio = 1 - p.age / p.maxAge;
      const s = p.size * lifeRatio;
      _v3.set(p.x, p.y, p.z);
      _scale.set(s, s, s);
      _euler.set(p.age * 3, p.age * 2, 0);
      _quat.setFromEuler(_euler);
      _mat4.compose(_v3, _quat, _scale);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, p.color);
    }
    if (anyChanged) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) {
        this.particleMesh.instanceColor.needsUpdate = true;
      }
    }
  }

  private getBossBar(): HudSnapshot['bossBar'] {
    if (this.leviathanBoss.active && this.leviathanBoss.alive) {
      return {
        name: 'The Leviathan',
        subtitle:
          this.leviathanBoss.telegraphLabel ??
          `Phase ${this.leviathanBoss.phaseNumber}/4 · Titan of the Living Deep`,
        hp: Math.round(this.leviathanBoss.hp),
        maxHp: this.leviathanBoss.maxHp,
      };
    }
    if (this.drownedKingBoss.active && this.drownedKingBoss.alive) {
      return {
        name: 'Vaelor, The Drowned King',
        subtitle:
          this.drownedKingTelegraph ??
          (this.drownedKingBoss.enraged
            ? 'Phase II · Wrath of the Great Drowning'
            : 'Phase I · Sovereign of the First Dynasty'),
        hp: Math.round(this.drownedKingBoss.hp),
        maxHp: this.drownedKingBoss.maxHp,
      };
    }
    if (this.morganBoss.active && this.morganBoss.alive) {
      return {
        name: 'Morgan Blacktide',
        subtitle:
          this.morganTelegraph ??
          (this.morganBoss.enraged
            ? 'Phase II · Blacktide’s Fury (Skull Reach Duel)'
            : 'Phase I · Corsair Warlord of Skull Reach'),
        hp: Math.round(this.morganBoss.hp),
        maxHp: this.morganBoss.maxHp,
      };
    }
    if (this.abyssalGuardian.active && this.abyssalGuardian.alive) {
      return {
        name: 'The Abyssal Guardian',
        subtitle: this.abyssalTelegraph ?? 'Warden of The Sunken Kingdom',
        hp: Math.round(this.abyssalGuardian.hp),
        maxHp: this.abyssalGuardian.maxHp,
      };
    }
    for (const bId of ABYSS_BOSS_ORDER) {
      const b = this.abyssBosses[bId];
      if (b.active && b.alive) {
        const spec = ABYSS_BOSSES[bId];
        return {
          name: spec.name,
          subtitle: b.telegraphText ?? `${spec.title}${b.shieldActive ? ' · SHIELDED' : ''}`,
          hp: Math.round(b.hp),
          maxHp: b.maxHp,
        };
      }
    }
    if (this.serpent.active && this.serpent.alive) {
      return {
        name: 'The Abyssal Serpent',
        subtitle: this.serpent.hp < this.serpent.maxHp * 0.5 ? 'Enraged Sea Leviathan' : 'Guardian of the Abyssal Trench',
        hp: Math.round(this.serpent.hp),
        maxHp: this.serpent.maxHp,
      };
    }
    // Check nearest engaged warship in the V4 Pirate Fleet (prioritizing Dread Admiral)
    let bestWarship: EnemyWarshipState | null = null;
    let bestDist = Infinity;
    for (const entry of this.warships) {
      const es = entry.state;
      if (!es.alive) continue;
      const d = Math.hypot(this.ship.x - es.x, this.ship.z - es.z);
      const showRange = es.shipClass === 'dread_admiral' ? 145 : 108;
      if (d < showRange && (es.shipClass === 'dread_admiral' || d < bestDist)) {
        bestWarship = es;
        bestDist = d;
        if (es.shipClass === 'dread_admiral') break;
      }
    }
    if (bestWarship) {
      const spec = ENEMY_WARSHIP_SPECS[bestWarship.shipClass];
      const phaseTxt =
        bestWarship.shipClass === 'dread_admiral'
          ? `Phase ${bestWarship.bossPhase}/3 · `
          : '';
      const statusTxt =
        bestWarship.fireLevel > 5
          ? ' · AFLAME'
          : bestWarship.sailIntegrity < 65
            ? ` · Sails ${Math.round(bestWarship.sailIntegrity)}%`
            : '';
      return {
        name: bestWarship.name,
        subtitle: `${phaseTxt}${spec.label} (${bestWarship.aiState.toUpperCase()})${statusTxt}`,
        hp: Math.round(bestWarship.hp),
        maxHp: bestWarship.maxHp,
      };
    }
    if (this.ghostShip.active && this.ghostShip.hp > 0 && Math.hypot(this.ship.x - this.ghostShip.x, this.ship.z - this.ghostShip.z) < 120) {
      return {
        name: 'The Phantom Galleon',
        subtitle: 'Spectral Ghost Warship',
        hp: Math.round(this.ghostShip.hp),
        maxHp: this.ghostShip.maxHp,
      };
    }
    const captain = this.skeletons.find((s) => s.archetype === 'captain' && s.state !== 'ko');
    if (captain && Math.hypot(this.playerX - captain.x, this.playerZ - captain.z) < 34) {
      return {
        name: 'Captain Marrow',
        subtitle: 'Undead Warden of Forgotten Fortress',
        hp: Math.round(captain.hp),
        maxHp: captain.maxHp,
      };
    }
    return null;
  }

  private emitHudSnapshot(): void {
    const onboardingCfg = getOnboardingStepConfig(this.progression.tutorialStep);
    const tutorialHint = onboardingCfg ? onboardingCfg.instruction : null;
    const windAlign = getWindAlignment(this.ship.heading, this.wind.angle);
    const reaver = this.getReaverWarship();
    const admiral = this.getDreadAdmiralWarship();
    const questTarget = getQuestTargetCoord(
      this.progression.activeQuestId,
      this.progression,
      {
        x: reaver.x,
        z: reaver.z,
        alive: reaver.alive,
      },
      {
        merchantPos: {
          x: this.merchantVessel.x,
          z: this.merchantVessel.z,
          active: this.merchantVessel.active,
        },
        shipwreckPos: {
          x: this.shipwreck.x,
          z: this.shipwreck.z,
          looted: this.shipwreck.looted,
        },
        dreadAdmiralPos: admiral
          ? { x: admiral.x, z: admiral.z, alive: admiral.alive }
          : null,
      },
    );
    let activeQuestBearing: number | null = null;
    let activeQuestDistance: number | null = null;
    const activeStoryObj = getActiveObjective(this.progression.campaign);
    const storyChapter = getCurrentChapter(this.progression.campaign);
    const preferStoryCompass =
      activeStoryObj &&
      typeof activeStoryObj.targetX === 'number' &&
      typeof activeStoryObj.targetZ === 'number' &&
      (this.progression.campaign.currentChapterId === 'ch1_whisper' || !questTarget);

    const activeAdventureWp = getActiveAdventureWaypoint(this.progression);
    const activeInfiniteStep = getActiveObjectiveStep(
      this.progression.infiniteVoyages?.activeVoyage ?? null,
    );
    if (this.fleetCompassTarget) {
      const fdx = this.fleetCompassTarget.x - this.playerX;
      const fdz = this.fleetCompassTarget.z - this.playerZ;
      activeQuestBearing = Math.atan2(fdx, fdz);
      activeQuestDistance = Math.round(Math.hypot(fdx, fdz));
    } else if (activeAdventureWp) {
      const adx = activeAdventureWp.x - this.playerX;
      const adz = activeAdventureWp.z - this.playerZ;
      activeQuestBearing = Math.atan2(adx, adz);
      activeQuestDistance = Math.round(Math.hypot(adx, adz));
    } else if (activeInfiniteStep) {
      const ivdx = activeInfiniteStep.x - this.playerX;
      const ivdz = activeInfiniteStep.z - this.playerZ;
      activeQuestBearing = Math.atan2(ivdx, ivdz);
      activeQuestDistance = Math.round(Math.hypot(ivdx, ivdz));
    } else if (preferStoryCompass && activeStoryObj) {
      const sdx = activeStoryObj.targetX! - this.playerX;
      const sdz = activeStoryObj.targetZ! - this.playerZ;
      activeQuestBearing = Math.atan2(sdx, sdz);
      activeQuestDistance = Math.round(Math.hypot(sdx, sdz));
    } else if (questTarget) {
      const qdx = questTarget.x - this.playerX;
      const qdz = questTarget.z - this.playerZ;
      activeQuestBearing = Math.atan2(qdx, qdz);
      activeQuestDistance = Math.round(Math.hypot(qdx, qdz));
    }

    // Build live Ocean Events list for Sea Chart, Spyglass & Nearby Event Banner
    const activeEvents: OceanEventHudInfo[] = [];
    const wreckDist = Math.round(Math.hypot(this.playerX - this.shipwreck.x, this.playerZ - this.shipwreck.z));
    if (!this.shipwreck.looted) {
      activeEvents.push({
        id: 'evt_shipwreck',
        kind: 'shipwreck',
        name: this.shipwreck.name,
        subtitle: 'Sunken Shipwreck · Salvage [E]',
        x: Math.round(this.shipwreck.x),
        z: Math.round(this.shipwreck.z),
        distance: wreckDist,
        looted: this.shipwreck.looted,
      });
    }
    const merchDist = Math.round(Math.hypot(this.playerX - this.merchantVessel.x, this.playerZ - this.merchantVessel.z));
    if (this.merchantVessel.active) {
      activeEvents.push({
        id: 'evt_merchant',
        kind: 'merchant_vessel',
        name: 'The Golden Nautilus',
        subtitle: 'Neutral Merchant Vessel · Hail [E]',
        x: Math.round(this.merchantVessel.x),
        z: Math.round(this.merchantVessel.z),
        distance: merchDist,
      });
    }
    if (this.ghostShip.active && this.ghostShip.hp > 0) {
      const ghostDist = Math.round(Math.hypot(this.playerX - this.ghostShip.x, this.playerZ - this.ghostShip.z));
      activeEvents.push({
        id: 'evt_ghost',
        kind: 'ghost_ship',
        name: 'The Phantom Galleon',
        subtitle: 'Spectral Ghost Ship · Hostile',
        x: Math.round(this.ghostShip.x),
        z: Math.round(this.ghostShip.z),
        distance: ghostDist,
        hp: Math.round(this.ghostShip.hp),
        maxHp: this.ghostShip.maxHp,
      });
    }

    let nearbyEventBanner: HudSnapshot['nearbyEventBanner'] = null;
    const playerDistFromHarbor = Math.hypot(this.playerX, this.playerZ);
    if (this.aboardShip || playerDistFromHarbor > 48) {
      for (const evt of activeEvents) {
        if (evt.distance <= 125 && (!nearbyEventBanner || evt.distance < nearbyEventBanner.distance)) {
          nearbyEventBanner = {
            kind: evt.kind,
            name: evt.name,
            subtitle: evt.subtitle,
            distance: evt.distance,
          };
        }
      }
    }

    const fleetContacts: HudSnapshot['fleetContacts'] = this.warships.map((w) => ({
      id: w.state.id,
      name: w.state.name,
      shipClass: w.state.shipClass,
      x: Math.round(w.state.x),
      z: Math.round(w.state.z),
      alive: w.state.alive,
      hp: Math.round(w.state.hp),
      maxHp: w.state.maxHp,
      sailIntegrity: Math.round(w.state.sailIntegrity),
      fireLevel: Math.round(w.state.fireLevel),
      aiState: w.state.aiState,
      bossPhase: w.state.shipClass === 'dread_admiral' ? w.state.bossPhase : undefined,
      boardable: canBoardWarship(this.ship.x, this.ship.z, this.ship.speed, w.state),
    }));

    const spyglassExtras = [
      ...activeEvents.map((e) => ({
        x: e.x,
        z: e.z,
        name: e.name,
        subtitle: e.subtitle,
      })),
      ...this.warships
        .filter((w) => w.state.alive)
        .map((w) => ({
          x: w.state.x,
          z: w.state.z,
          name: w.state.name,
          subtitle: `${ENEMY_WARSHIP_SPECS[w.state.shipClass].label} · ${Math.round(w.state.hp)}/${w.state.maxHp} HP`,
        })),
    ];

    const repairLabel =
      this.repairKind === 'hull'
        ? 'Patching Hull...'
        : this.repairKind === 'sails'
          ? 'Mending Sails...'
          : this.repairKind === 'fire'
            ? 'Dousing Fire...'
            : this.repairKind === 'bail'
              ? 'Bailing Bilge...'
              : null;
    const repairProgress =
      this.repairKind && this.repairDuration > 0
        ? Math.max(0, Math.min(1, 1 - this.repairTimer / this.repairDuration))
        : 0;

    const boardingEntry = this.boardingTargetId
      ? this.warships.find((w) => w.state.id === this.boardingTargetId)
      : null;
    const canBoardEntry = this.canBoardTargetId
      ? this.warships.find((w) => w.state.id === this.canBoardTargetId)
      : null;

    // Append active Bounty Target & Royal Navy Hunter to Sea Chart fleet contacts
    if (this.activeBountyEntry && this.activeBountyEntry.state.alive) {
      const b = this.activeBountyEntry.state;
      fleetContacts.push({
        id: b.id,
        name: b.name,
        shipClass: b.shipClass,
        x: Math.round(b.x),
        z: Math.round(b.z),
        alive: b.alive,
        hp: Math.round(b.hp),
        maxHp: b.maxHp,
        sailIntegrity: Math.round(b.sailIntegrity),
        fireLevel: Math.round(b.fireLevel),
        aiState: b.aiState,
        boardable: false,
        isBountyTarget: true,
      });
    }
    if (this.royalNavyHunter && this.royalNavyHunter.state.alive) {
      const n = this.royalNavyHunter.state;
      fleetContacts.push({
        id: n.id,
        name: n.name,
        shipClass: n.shipClass,
        x: Math.round(n.x),
        z: Math.round(n.z),
        alive: n.alive,
        hp: Math.round(n.hp),
        maxHp: n.maxHp,
        sailIntegrity: Math.round(n.sailIntegrity),
        fireLevel: Math.round(n.fireLevel),
        aiState: n.aiState,
        boardable: false,
        isRoyalNavyPatrol: true,
      });
    }

    const nearestIsl = getNearestIsland(this.playerX, this.playerZ);
    const isTradePort = PORT_ORDER.includes(nearestIsl.island.id as PortId);
    const nearestPortId: PortId | null =
      isTradePort && nearestIsl.distance <= nearestIsl.island.radius + 36
        ? (nearestIsl.island.id as PortId)
        : null;
    const crewBonuses = getCrewBonuses(this.progression.society.crew);
    const activeBountySpec = this.activeBountyEntry
      ? BOUNTY_CONTRACTS.find((c) => c.id === this.activeBountyEntry!.bountyId)
      : null;
    const currentRegionId = getRegionAtCoord(this.playerX, this.playerZ);
    const divingStats = getDivingStats(this.progression.frontier.ownedDivingGear);
    let detectorPing: HudSnapshot['detectorPing'] = null;
    if (divingStats.hasDetector && (this.isDiving || this.inWater || currentRegionId === 'sunken_kingdom')) {
      let bestDist = divingStats.detectorRange;
      for (const relic of this.world.frontier.underwaterRelics) {
        if (relic.collected) continue;
        const d = Math.hypot(relic.spec.x - this.playerX, relic.spec.z - this.playerZ);
        if (d < bestDist) {
          bestDist = d;
          detectorPing = {
            label: relic.spec.name,
            distance: Math.round(d),
            bearing: Math.atan2(relic.spec.x - this.playerX, relic.spec.z - this.playerZ),
          };
        }
      }
    }

    // Clone progression cleanly so React sees discrete updates
    const snapshot: HudSnapshot = {
      mode: this.mode,
      controlMode: this.controlMode,
      aboardShip: this.aboardShip,
      playerHp: Math.round(this.playerHp),
      playerMaxHp: this.playerMaxHp,
      playerStamina: Math.round(this.playerStamina),
      playerX: Math.round(this.playerX),
      playerZ: Math.round(this.playerZ),
      playerHeading: this.controlMode === 'helm' ? this.ship.heading : this.camYaw,
      inWater: this.inWater,
      isBlocking: this.isBlocking,
      isDigging: this.digAnimTimer > 0,
      lanternOn: this.lanternOn,
      equippedWeapon: this.equippedWeapon,
      pistolLoaded: this.progression.pistolLoaded,
      pistolAmmo: this.progression.pistolAmmo,
      pistolReloading: this.pistolReloadTimer > 0,
      shipX: Math.round(this.ship.x),
      shipZ: Math.round(this.ship.z),
      shipHeading: this.ship.heading,
      shipSpeedKnots: Math.round(this.ship.speed * 1.15),
      sailDeployment: Math.round(this.ship.sailDeployment * 100),
      anchorDropped: this.ship.anchorDropped,
      shipHull: Math.round(this.ship.hull),
      shipMaxHull: this.ship.maxHull,
      shipWaterLevel: Math.round(this.ship.waterLevel),
      activeLeakCount: this.ship.leaks.filter((l) => l.active).length,
      cannonLoaded: this.cannonLoaded,
      cannonReloading: this.cannonReloadTimer > 0,
      cannonSide: this.activeCannonSide,
      windAngle: this.wind.angle,
      windStrength: this.wind.strength,
      windAlignment: windAlign.label,
      windBonusPct: windAlign.pct,
      weather: this.weather,
      timeOfDay: this.timeOfDay,
      timePhase: getTimeOfDayPhase(this.timeOfDay),
      currentLocation: formatLocationLabel(this.playerX, this.playerZ),
      interactPrompt: this.currentInteractPrompt,
      interactSubtext: this.currentInteractSubtext,
      activeQuestBearing,
      activeQuestDistance,
      damageFeedback: this.lastDamageFeedback ? { ...this.lastDamageFeedback } : null,
      bossBar: this.getBossBar(),
      progression: {
        ...this.progression,
        treasures: [...this.progression.treasures],
        maps: [...this.progression.maps],
        discoveredIslands: [...this.progression.discoveredIslands],
        quests: { ...this.progression.quests },
        upgrades: {
          ...this.progression.upgrades,
          ownedIds: [...this.progression.upgrades.ownedIds],
          ownedShipClasses: [...this.progression.upgrades.ownedShipClasses],
        },
        logbook: {
          ...this.progression.logbook,
          discoveredSiteIds: [...this.progression.logbook.discoveredSiteIds],
          shipwreckNames: [...this.progression.logbook.shipwreckNames],
          collectiblesFound: [...this.progression.logbook.collectiblesFound],
          rareTreasuresLogged: [...this.progression.logbook.rareTreasuresLogged],
          unlockedAchievements: [...this.progression.logbook.unlockedAchievements],
          defeatedEnemies: { ...this.progression.logbook.defeatedEnemies },
        },
        stats: { ...this.progression.stats },
        society: {
          ...this.progression.society,
          reputation: { ...this.progression.society.reputation },
          knownCrimes: [...this.progression.society.knownCrimes],
          cargoHold: this.progression.society.cargoHold.map((c) => ({ ...c })),
          discoveredRoutes: [...this.progression.society.discoveredRoutes],
          bounties: { ...this.progression.society.bounties },
          crew: this.progression.society.crew.map((c) => ({ ...c })),
          recruitPool: this.progression.society.recruitPool.map((c) => ({ ...c })),
          activeWorldEvent: this.progression.society.activeWorldEvent
            ? { ...this.progression.society.activeWorldEvent }
            : null,
          profile: { ...this.progression.society.profile },
        },
        frontier: {
          ...this.progression.frontier,
          unlockedRegions: [...this.progression.frontier.unlockedRegions],
          discoveredRegions: [...this.progression.frontier.discoveredRegions],
          ownedDivingGear: [...this.progression.frontier.ownedDivingGear],
          discoveredUnderwaterSites: [...this.progression.frontier.discoveredUnderwaterSites],
          collectedUnderwaterRelicIds: [...this.progression.frontier.collectedUnderwaterRelicIds],
          discoveryTimestamps: { ...this.progression.frontier.discoveryTimestamps },
          verdantRunesActivated: [...this.progression.frontier.verdantRunesActivated],
          harvestedMineralNodeIds: [...this.progression.frontier.harvestedMineralNodeIds],
          claimedRegionRewardIds: [...this.progression.frontier.claimedRegionRewardIds],
        },
        campaign: {
          ...this.progression.campaign,
          completedChapterIds: [...this.progression.campaign.completedChapterIds],
          completedObjectiveIds: [...this.progression.campaign.completedObjectiveIds],
          objectiveCounts: { ...this.progression.campaign.objectiveCounts },
          claimedChapterRewardIds: [...this.progression.campaign.claimedChapterRewardIds],
          encounteredCharacters: [...this.progression.campaign.encounteredCharacters],
          relationships: { ...this.progression.campaign.relationships },
          storyFlags: { ...this.progression.campaign.storyFlags },
          choices: this.progression.campaign.choices.map((c) => ({ ...c })),
          discoveredLoreIds: [...this.progression.campaign.discoveredLoreIds],
          collectedStoryArtifacts: [...this.progression.campaign.collectedStoryArtifacts],
          seenCutsceneIds: [...this.progression.campaign.seenCutsceneIds],
          defeatedStoryBossIds: [...this.progression.campaign.defeatedStoryBossIds],
          earnedStoryTitles: [...this.progression.campaign.earnedStoryTitles],
        },
        livingWorld: {
          ...this.progression.livingWorld,
          claimedFestivalCycles: [...this.progression.livingWorld.claimedFestivalCycles],
          activeEvents: this.progression.livingWorld.activeEvents.map((e) => ({ ...e })),
          eventCooldowns: { ...this.progression.livingWorld.eventCooldowns },
          completedEventLog: this.progression.livingWorld.completedEventLog.map((r) => ({ ...r })),
          bossDefeats: { ...this.progression.livingWorld.bossDefeats },
          claimedChallengeIds: [...this.progression.livingWorld.claimedChallengeIds],
          claimedRewardIds: [...this.progression.livingWorld.claimedRewardIds],
        },
        meridian: {
          ...this.progression.meridian,
          discoveredMeridianZones: [...this.progression.meridian.discoveredMeridianZones],
          unlockedRumors: [...this.progression.meridian.unlockedRumors],
          observedWildlife: [...this.progression.meridian.observedWildlife],
          supplies: { ...this.progression.meridian.supplies },
          ownedEquipment: [...this.progression.meridian.ownedEquipment],
          equippedEquipment: [...this.progression.meridian.equippedEquipment],
          shipCustom: { ...this.progression.meridian.shipCustom },
          expeditions: { ...this.progression.meridian.expeditions },
          observatoryPuzzle: { ...this.progression.meridian.observatoryPuzzle },
        },
        endgame: {
          ...this.progression.endgame,
          claimedMasteryRanks: {
            explorer: [...this.progression.endgame.claimedMasteryRanks.explorer],
            naval: [...this.progression.endgame.claimedMasteryRanks.naval],
            trader: [...this.progression.endgame.claimedMasteryRanks.trader],
            treasure_hunter: [...this.progression.endgame.claimedMasteryRanks.treasure_hunter],
            monster_hunter: [...this.progression.endgame.claimedMasteryRanks.monster_hunter],
          },
          trials: { ...this.progression.endgame.trials },
          bossRecords: { ...this.progression.endgame.bossRecords },
          repeatables: { ...this.progression.endgame.repeatables },
          unlockedTitles: [...this.progression.endgame.unlockedTitles],
          dismissedRecommendationIds: [...this.progression.endgame.dismissedRecommendationIds],
        },
        fleet: {
          ...this.progression.fleet,
          ships: this.progression.fleet.ships.map((s) => ({ ...s })),
          fortresses: {
            fort_ashen_bastion: {
              ...this.progression.fleet.fortresses.fort_ashen_bastion,
              batteries: this.progression.fleet.fortresses.fort_ashen_bastion.batteries.map((b) => ({ ...b })),
            },
            fort_iron_shoal: {
              ...this.progression.fleet.fortresses.fort_iron_shoal,
              batteries: this.progression.fleet.fortresses.fort_iron_shoal.batteries.map((b) => ({ ...b })),
            },
            fort_crown_redoubt: {
              ...this.progression.fleet.fortresses.fort_crown_redoubt,
              batteries: this.progression.fleet.fortresses.fort_crown_redoubt.batteries.map((b) => ({ ...b })),
            },
          },
          blockades: this.progression.fleet.blockades.map((b) => ({ ...b })),
          territories: {
            core_straits: {
              ...this.progression.fleet.territories.core_straits,
              influence: { ...this.progression.fleet.territories.core_straits.influence },
            },
            eastern_trade_lanes: {
              ...this.progression.fleet.territories.eastern_trade_lanes,
              influence: { ...this.progression.fleet.territories.eastern_trade_lanes.influence },
            },
            crownfall_approaches: {
              ...this.progression.fleet.territories.crownfall_approaches,
              influence: { ...this.progression.fleet.territories.crownfall_approaches.influence },
            },
            ashen_reaches: {
              ...this.progression.fleet.territories.ashen_reaches,
              influence: { ...this.progression.fleet.territories.ashen_reaches.influence },
            },
          },
          warCampaign: { ...this.progression.fleet.warCampaign },
          claimedWarRewardIds: [...this.progression.fleet.claimedWarRewardIds],
          unlockedBlueprints: [...this.progression.fleet.unlockedBlueprints],
        },
        veilOfStars: {
          ...this.progression.veilOfStars,
          discoveredHiddenIslands: [...this.progression.veilOfStars.discoveredHiddenIslands],
          discoveryMethods: { ...this.progression.veilOfStars.discoveryMethods },
          discoveredConstellations: [...this.progression.veilOfStars.discoveredConstellations],
          completedActivityIds: [...this.progression.veilOfStars.completedActivityIds],
          restoredLighthouseIds: [...this.progression.veilOfStars.restoredLighthouseIds],
          recoveredChartFragmentIds: [...this.progression.veilOfStars.recoveredChartFragmentIds],
          exploredTidalCaveIds: [...this.progression.veilOfStars.exploredTidalCaveIds],
          recoveredExpeditionLogIds: [...this.progression.veilOfStars.recoveredExpeditionLogIds],
          starfallPuzzle: {
            pillars: [...this.progression.veilOfStars.starfallPuzzle.pillars] as [number, number, number],
            solved: this.progression.veilOfStars.starfallPuzzle.solved,
          },
          observatoryMechanism: {
            dials: [...this.progression.veilOfStars.observatoryMechanism.dials] as [number, number, number],
            solved: this.progression.veilOfStars.observatoryMechanism.solved,
          },
          completedObjectiveIds: [...this.progression.veilOfStars.completedObjectiveIds],
          completedChapters: [...this.progression.veilOfStars.completedChapters],
          claimedChapterRewards: [...this.progression.veilOfStars.claimedChapterRewards],
          metCharacters: [...this.progression.veilOfStars.metCharacters],
          unlockedLoreIds: [...this.progression.veilOfStars.unlockedLoreIds],
          claimedRewardKeys: [...this.progression.veilOfStars.claimedRewardKeys],
          completedSoloChallengeIds: [...this.progression.veilOfStars.completedSoloChallengeIds],
        },
        adventures: {
          ...this.progression.adventures,
          adventures: {
            crown_of_tides: {
              ...this.progression.adventures.adventures.crown_of_tides,
              completedStageIds: [...this.progression.adventures.adventures.crown_of_tides.completedStageIds],
              cluesFound: [...this.progression.adventures.adventures.crown_of_tides.cluesFound],
              charactersMet: [...this.progression.adventures.adventures.crown_of_tides.charactersMet],
              decisionsMade: { ...this.progression.adventures.adventures.crown_of_tides.decisionsMade },
              activeBoss: this.progression.adventures.adventures.crown_of_tides.activeBoss
                ? { ...this.progression.adventures.adventures.crown_of_tides.activeBoss }
                : null,
            },
            last_fleet: {
              ...this.progression.adventures.adventures.last_fleet,
              completedStageIds: [...this.progression.adventures.adventures.last_fleet.completedStageIds],
              cluesFound: [...this.progression.adventures.adventures.last_fleet.cluesFound],
              charactersMet: [...this.progression.adventures.adventures.last_fleet.charactersMet],
              decisionsMade: { ...this.progression.adventures.adventures.last_fleet.decisionsMade },
              activeBoss: this.progression.adventures.adventures.last_fleet.activeBoss
                ? { ...this.progression.adventures.adventures.last_fleet.activeBoss }
                : null,
            },
            hollow_king: {
              ...this.progression.adventures.adventures.hollow_king,
              completedStageIds: [...this.progression.adventures.adventures.hollow_king.completedStageIds],
              cluesFound: [...this.progression.adventures.adventures.hollow_king.cluesFound],
              charactersMet: [...this.progression.adventures.adventures.hollow_king.charactersMet],
              decisionsMade: { ...this.progression.adventures.adventures.hollow_king.decisionsMade },
              activeBoss: this.progression.adventures.adventures.hollow_king.activeBoss
                ? { ...this.progression.adventures.adventures.hollow_king.activeBoss }
                : null,
            },
          },
          storyFlags: [...this.progression.adventures.storyFlags],
          acquiredAdventureRewards: [...this.progression.adventures.acquiredAdventureRewards],
          journal: this.progression.adventures.journal.map((j) => ({ ...j })),
        },
        worldSim: {
          ...this.progression.worldSim,
          settlements: { ...this.progression.worldSim.settlements },
          vessels: this.progression.worldSim.vessels.map((v) => ({ ...v })),
          routes: this.progression.worldSim.routes.map((r) => ({ ...r })),
          npcs: { ...this.progression.worldSim.npcs },
          wildlifeZones: this.progression.worldSim.wildlifeZones.map((w) => ({
            ...w,
            species: [...w.species],
          })),
          opportunities: this.progression.worldSim.opportunities.map((o) => ({ ...o })),
          worldMemory: this.progression.worldSim.worldMemory.map((m) => ({ ...m })),
          observedWildlifeSpecies: [...this.progression.worldSim.observedWildlifeSpecies],
        },
        infiniteVoyages: {
          ...this.progression.infiniteVoyages,
          recentDestinationIds: [...this.progression.infiniteVoyages.recentDestinationIds],
          recentArchetypeIds: [...this.progression.infiniteVoyages.recentArchetypeIds],
          availableContracts: this.progression.infiniteVoyages.availableContracts.map((c) => ({
            ...c,
            objectives: c.objectives.map((o) => ({ ...o, dependsOn: [...o.dependsOn] })),
            clues: c.clues.map((cl) => ({ ...cl })),
            encounter: { ...c.encounter },
            rewardTreasure: c.rewardTreasure ? { ...c.rewardTreasure } : null,
          })),
          activeVoyage: this.progression.infiniteVoyages.activeVoyage
            ? {
                ...this.progression.infiniteVoyages.activeVoyage,
                objectives: this.progression.infiniteVoyages.activeVoyage.objectives.map((o) => ({
                  ...o,
                  dependsOn: [...o.dependsOn],
                })),
                clues: this.progression.infiniteVoyages.activeVoyage.clues.map((cl) => ({ ...cl })),
                encounter: { ...this.progression.infiniteVoyages.activeVoyage.encounter },
                rewardTreasure: this.progression.infiniteVoyages.activeVoyage.rewardTreasure
                  ? { ...this.progression.infiniteVoyages.activeVoyage.rewardTreasure }
                  : null,
              }
            : null,
          history: this.progression.infiniteVoyages.history.map((h) => ({
            ...h,
            encountersFaced: [...h.encountersFaced],
          })),
          claimedContractIds: [...this.progression.infiniteVoyages.claimedContractIds],
          claimedUniqueTreasureIds: [...this.progression.infiniteVoyages.claimedUniqueTreasureIds],
          generationFailures: [...this.progression.infiniteVoyages.generationFailures],
        },
      },
      tutorialHint,
      enemyShipPos: {
        x: Math.round(reaver.x),
        z: Math.round(reaver.z),
        alive: reaver.alive,
      },
      serpentPos: {
        x: Math.round(this.serpent.x),
        z: Math.round(this.serpent.z),
        alive: this.serpent.alive,
        active: this.serpent.active,
      },
      isPointerLocked: this.isPointerLocked,
      spyglassActive: this.spyglassActive,
      spyglassTarget: this.spyglassActive
        ? identifySpyglassTarget(
            this.playerX,
            this.playerZ,
            Math.sin(this.camYaw),
            Math.cos(this.camYaw),
            reaver,
            this.serpent,
            spyglassExtras,
          )
        : null,
      activeEvents,
      nearbyEventBanner,
      merchantVesselPos: {
        x: Math.round(this.merchantVessel.x),
        z: Math.round(this.merchantVessel.z),
        active: this.merchantVessel.active,
      },
      // V4 Naval Warfare HUD fields
      shipClass: this.progression.upgrades.shipClass,
      shipSailIntegrity: Math.round(this.ship.sailIntegrity),
      shipFireLevel: Math.round(this.ship.fireLevel),
      shipCrewReadiness: Math.round(this.ship.crewReadiness),
      activeStationRole: this.activeStationRole,
      selectedAmmo: this.progression.selectedAmmo,
      ammoStock: {
        standard: this.progression.cannonballs,
        chain: this.progression.chainShot,
        incendiary: this.progression.incendiaryShot,
        heavy: this.progression.heavyShot,
      },
      cannonReloadProgress: this.cannonLoaded
        ? 1
        : Math.max(0, Math.min(1, 1 - this.cannonReloadTimer / Math.max(0.1, this.cannonReloadDuration))),
      repairActionLabel: repairLabel,
      repairActionProgress: repairProgress,
      boardingActive: Boolean(this.boardingTargetId),
      boardingTargetName: boardingEntry ? boardingEntry.state.name : null,
      boardingCrewRemaining: this.boardingTargetId
        ? this.boardingCrew.filter((c) => c.state !== 'ko').length
        : 0,
      canBoardTarget: canBoardEntry ? canBoardEntry.state.name : null,
      fleetContacts,
      // V5 Pirate Society HUD fields
      nearestPortId,
      notorietyRank: getNotorietyRank(this.progression.society.notoriety),
      activeSocietyEvent: this.progression.society.activeWorldEvent
        ? { ...this.progression.society.activeWorldEvent }
        : null,
      activeBountyTarget:
        this.activeBountyEntry && activeBountySpec
          ? {
              id: this.activeBountyEntry.bountyId,
              name: activeBountySpec.targetName,
              title: activeBountySpec.vesselName,
              x: Math.round(this.activeBountyEntry.state.x),
              z: Math.round(this.activeBountyEntry.state.z),
              distance: Math.round(
                Math.hypot(this.playerX - this.activeBountyEntry.state.x, this.playerZ - this.activeBountyEntry.state.z),
              ),
              hp: Math.round(this.activeBountyEntry.state.hp),
              maxHp: this.activeBountyEntry.state.maxHp,
              alive: this.activeBountyEntry.state.alive,
            }
          : null,
      crewBonusSummary: {
        speedPct: crewBonuses.speedPct,
        reloadPct: crewBonuses.reloadPct,
        repairPerSec: crewBonuses.repairPerSec,
        tradeBonusPct: crewBonuses.tradeBonusPct,
        mercenaryActive: crewBonuses.mercenaryActive,
        totalWages: crewBonuses.totalWages,
      },
      // V6 Frontier & Underwater HUD fields
      currentRegionId,
      currentRegionName: WORLD_REGIONS[currentRegionId].name,
      isDiving: this.isDiving,
      underwaterDepth: Number(this.underwaterDepth.toFixed(1)),
      oxygen: Math.round(this.playerOxygen),
      maxOxygen: computeAbyssDiveStats(this.progression).maxOxygen,
      oxygenLow: this.oxygenLow,
      detectorPing,
      inVolcanicHazard: this.inVolcanicHazard,
      abyssalGuardianPos: {
        x: Math.round(this.abyssalGuardian.x),
        y: Math.round(this.abyssalGuardian.y),
        z: Math.round(this.abyssalGuardian.z),
        alive: this.abyssalGuardian.alive,
        active: this.abyssalGuardian.active,
        hp: Math.round(this.abyssalGuardian.hp),
        maxHp: this.abyssalGuardian.maxHp,
        telegraph: this.abyssalTelegraph,
      },
      // V9 Story Campaign & Cutscene HUD fields
      activeCutscene: this.activeCutscene
        ? (() => {
            const def = CUTSCENES[this.activeCutscene!.id];
            return {
              id: def.id,
              title: def.title,
              subtitle: def.subtitle,
              caption: def.caption,
              progress: Math.max(0, Math.min(1, this.activeCutscene!.elapsed / Math.max(0.1, def.durationSec))),
            };
          })()
        : null,
      activeCampaignObjective: activeStoryObj
        ? {
            chapterNumber: storyChapter.number,
            chapterTitle: storyChapter.title,
            objectiveId: activeStoryObj.id,
            title: activeStoryObj.title,
            locationName: activeStoryObj.locationName,
            progressText: getObjectiveProgressText(this.progression.campaign, activeStoryObj),
            targetX: activeStoryObj.targetX,
            targetZ: activeStoryObj.targetZ,
            distance:
              typeof activeStoryObj.targetX === 'number' && typeof activeStoryObj.targetZ === 'number'
                ? Math.round(Math.hypot(activeStoryObj.targetX - this.playerX, activeStoryObj.targetZ - this.playerZ))
                : null,
          }
        : null,
      campaignCompleted: this.progression.campaign.campaignCompleted,
      livingWorld: buildLivingWorldHudSummary(this.progression.livingWorld, this.leviathanBoss),
      meridian: this.buildMeridianHudSummary(),
      endgame: buildEndgameHudSummary(this.progression, currentRegionId),
      fleet: this.buildLiveFleetHudSummary(),
      abyss: buildAbyssHudSummary({
        progression: this.progression,
        playerX: this.playerX,
        playerY: this.playerY,
        playerZ: this.playerZ,
        depthMeters: this.underwaterDepth,
        oxygen: this.playerOxygen,
        inWater: this.inWater,
        inAirPocket: this.abyssInAirPocket,
        inThermalVent: this.abyssInThermalVent,
        inCurrentName: this.abyssCurrentName,
        inCoralHazard: this.abyssInCoralHazard,
        sonarCooldownSec: this.abyssSonarCooldown,
        lastSonarPing: this.abyssLastSonarPing,
        bosses: this.abyssBosses,
      }),
      sevenSeas: buildSevenSeasHudSummary({
        progression: this.progression,
        playerX: this.playerX,
        playerZ: this.playerZ,
        underwaterDepth: this.underwaterDepth,
      }),
      veilOfStars: buildVeilHudSummary(
        this.progression,
        this.playerX,
        this.playerZ,
        this.aboardShip ? this.ship.heading : this.camYaw,
        this.timeOfDay,
        this.progression.livingWorld.worldDay,
      ),
      adventureSummary: buildAdventureHudSummary(this.progression, this.playerX, this.playerZ),
      worldSim: buildWorldSimHudSummary(this.progression.worldSim, nearestPortId),
      infiniteVoyage: buildInfiniteVoyageHudSummary(this.progression),
      onboardingStep: this.progression.tutorialStep,
      onboardingCompleted: this.progression.tutorialStep >= ONBOARDING_COMPLETED_STEP,
      activeSaveSlot: this.activeSaveSlot,
      lastSavedAt: this.lastSavedAt,
      saveStatusMessage: this.saveStatusMessage,
      devPerf: this.devPerfEnabled
        ? (() => {
            const perfWithMem = performance as Performance & {
              memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number };
            };
            const mem = perfWithMem.memory;
            const info = this.renderer?.info;
            return {
              fps: Math.max(1, Math.round(this.perfSmoothedFps)),
              frameTimeMs: Math.round(this.perfFrameTimeMs * 10) / 10,
              drawCalls: info?.render.calls ?? 0,
              triangles: info?.render.triangles ?? 0,
              geometries: info?.memory.geometries ?? 0,
              textures: info?.memory.textures ?? 0,
              activeEntities:
                this.skeletons.filter((s) => s.state !== 'ko').length +
                this.warships.filter((w) => w.state.alive).length +
                this.alliedFleetRuntime.size +
                this.projectiles.length +
                this.floatingLoots.length,
              memoryMb: mem ? Math.round((mem.usedJSHeapSize / (1024 * 1024)) * 10) / 10 : null,
              memoryLimitMb: mem ? Math.round((mem.jsHeapSizeLimit / (1024 * 1024)) * 10) / 10 : null,
              location: formatLocationLabel(this.playerX, this.playerZ),
              region: WORLD_REGIONS[currentRegionId].name,
              loadingStatus: this.isSoftwareGl ? 'Ready (Software WebGL)' : 'Ready (Hardware WebGL)',
            };
          })()
        : undefined,
    };
    this.callbacks.onHudUpdate(snapshot);
  }

  /* ==================== V5 PIRATE SOCIETY WORLD SIMULATION & ACTIONS ==================== */

  private updateSocietyWorld(dt: number): void {
    this.merchantAttackCooldown = Math.max(0, this.merchantAttackCooldown - dt);

    // 1. Periodic Port Market Restock & Pressure Decay
    this.societyMarketTickTimer -= dt;
    if (this.societyMarketTickTimer <= 0) {
      this.societyMarketTickTimer = 45;
      tickPortMarkets(this.progression.society);
    }

    // 2. World Society Event Lifecycle (Trade Boom, Pirate Blockade, Military Patrol, etc.)
    const socEv = this.progression.society.activeWorldEvent;
    if (socEv) {
      socEv.remainingSeconds -= dt;
      if (socEv.remainingSeconds <= 0) {
        this.societyEventSeed += 1;
        const nextEv = rollNextWorldSocietyEvent(this.societyEventSeed, socEv.kind);
        this.progression.society.activeWorldEvent = nextEv;
        this.notify(`World Event: ${nextEv.title}`, nextEv.description, 'info');
      }
    }

    // 3. Ensure accepted Bounty Target Warship is spawned in open waters
    const activeBountyId = this.progression.society.activeBountyId;
    if (activeBountyId && (!this.activeBountyEntry || this.activeBountyEntry.bountyId !== activeBountyId)) {
      this.spawnActiveBountyWarship(activeBountyId);
    }

    const stormFactor = getWeatherStormFactor(this.weather);
    const playerInHarbor = Math.hypot(this.ship.x, this.ship.z) < 64;

    if (this.activeBountyEntry) {
      this.stepSpecialWarship(this.activeBountyEntry, dt, stormFactor, playerInHarbor, () => {
        this.handleBountyWarshipDefeated();
      });
    }

    // 4. Royal Navy Hunter Interceptor when Notoriety >= 45 or Royal Navy Hated (never spawns inside harbor)
    const shouldHunt = shouldSpawnRoyalNavyHunter(this.progression.society);
    if (shouldHunt && !playerInHarbor && !this.royalNavyHunter) {
      const safe = findSafeOpenSeaSpawn(this.ship.x, this.ship.z, this.ship.heading, 115, 165, 0.35);
      const sx = safe?.x ?? -95;
      const sz = safe?.z ?? 110;
      const state = createEnemyWarshipState({
        id: 'royal_navy_hunter',
        name: 'HMS Sovereign Guard',
        shipClass: 'brigantine',
        fleetRole: 'vanguard',
        patrolCenterX: sx,
        patrolCenterZ: sz,
        patrolRadiusX: 48,
        patrolRadiusZ: 38,
        orbitAngle: 0,
      });
      state.x = sx;
      state.z = sz;
      const rig = buildWarshipModel(this.textures, 'brigantine');
      rig.root.position.set(state.x, 0, state.z);
      this.scene.add(rig.root);
      this.royalNavyHunter = { state, rig };
      this.notify(
        'Royal Navy Hunter Spotted!',
        'HMS Sovereign Guard is pursuing your Wanted bounty across open waters!',
        'danger',
      );
    }
    if (this.royalNavyHunter) {
      this.stepSpecialWarship(this.royalNavyHunter, dt, stormFactor, playerInHarbor, () => {
        this.handleRoyalNavyPatrolDefeated();
      });
      if (!this.royalNavyHunter.state.alive && this.royalNavyHunter.state.sinkingTimer <= 0) {
        this.scene.remove(this.royalNavyHunter.rig.root);
        this.royalNavyHunter = null;
      }
    }

    // 5. Recruited Mercenary 3D Island Escort Ally
    this.updateMercenaryEscort(dt);
  }

  private spawnActiveBountyWarship(bountyId: string): void {
    if (this.activeBountyEntry) {
      this.scene.remove(this.activeBountyEntry.rig.root);
      this.activeBountyEntry = null;
    }
    const spec = BOUNTY_CONTRACTS.find((b) => b.id === bountyId);
    if (!spec) return;
    // Keep spawn safely at least 95m away from the player
    let sx = spec.spawnX;
    let sz = spec.spawnZ;
    if (Math.hypot(sx - this.ship.x, sz - this.ship.z) < 95) {
      const safe = findSafeOpenSeaSpawn(this.ship.x, this.ship.z, this.ship.heading, 115, 165, 0.6);
      if (safe) {
        sx = safe.x;
        sz = safe.z;
      }
    }
    const state = createEnemyWarshipState({
      id: `bounty_ship_${spec.id}`,
      name: `${spec.vesselName} (${spec.targetName})`,
      shipClass: spec.shipClass,
      fleetRole: 'vanguard',
      patrolCenterX: sx,
      patrolCenterZ: sz,
      patrolRadiusX: 44,
      patrolRadiusZ: 34,
      orbitAngle: 0,
    });
    state.x = sx;
    state.z = sz;
    const rig = buildWarshipModel(this.textures, spec.shipClass);
    rig.root.position.set(state.x, 0, state.z);
    this.scene.add(rig.root);
    this.activeBountyEntry = { bountyId, state, rig };
  }

  private stepSpecialWarship(
    entry: { state: EnemyWarshipState; rig: WarshipRig },
    dt: number,
    stormFactor: number,
    playerInHarbor: boolean,
    onSunkByFire: () => void,
  ): void {
    const es = entry.state;
    const rig = entry.rig;
    if (!es.alive) {
      if (es.sinkingTimer > 0) {
        es.sinkingTimer -= dt;
        const sinkP = 1 - Math.max(0, es.sinkingTimer) / 3.6;
        rig.root.position.y = -sinkP * 6.5;
        rig.root.rotation.z = sinkP * 0.48;
      } else {
        rig.root.visible = false;
      }
      return;
    }
    const stepRes = stepEnemyWarshipAi(es, {
      dt,
      playerShipX: this.ship.x,
      playerShipZ: this.ship.z,
      playerInHarbor,
      isGrappled: false,
      elapsed: this.elapsed,
    });
    if (stepRes.sunkByFire) {
      onSunkByFire();
      return;
    }
    const avoid = avoidIslandShoals(es.x, es.z, 13);
    if (avoid.deflected) {
      es.x = avoid.x;
      es.z = avoid.z;
      es.heading += 0.4 * dt;
    }
    const waveY = getWaveHeight(es.x, es.z, this.elapsed, stormFactor);
    rig.root.position.set(es.x, waveY + 0.15, es.z);
    rig.root.rotation.set(
      Math.sin(this.elapsed * 1.4) * 0.035,
      es.heading,
      Math.cos(this.elapsed * 1.1) * 0.05,
      'YXZ',
    );
    rig.fireGroup.visible = es.fireLevel > 4;
    if (stepRes.shouldFire) {
      this.fireEnemyWarshipSalvo(es, stepRes.salvoCount, stepRes.ammoType, stepRes.cannonDamage);
    }
  }

  private fireEnemyWarshipSalvo(
    es: EnemyWarshipState,
    salvoCount: number,
    ammoType: CannonAmmoType,
    cannonDamage: number,
  ): void {
    const dx = this.ship.x - es.x;
    const dz = this.ship.z - es.z;
    const dist = Math.max(12, Math.hypot(dx, dz));
    const tFlight = dist / 46;
    const count = Math.max(1, Math.min(3, salvoCount));
    for (let i = 0; i < count; i++) {
      const spread = (i - (count - 1) * 0.5) * 2.2;
      const vx = dx / Math.max(0.45, tFlight) + (Math.random() - 0.5) * 3.8 + spread;
      const vz = dz / Math.max(0.45, tFlight) + (Math.random() - 0.5) * 3.8 - spread;
      const vy = 0.5 * 14.5 * tFlight + 1.1;
      this.fireProjectile(false, 'cannon', es.x, 3.2, es.z, vx, vy, vz, cannonDamage, ammoType);
    }
    this.audio.playCannonFire();
    this.spawnBurst(es.x, 3.4, es.z, 10, 0xffaa44, 6.2, 1.4, 0.65);
  }

  private handleBountyWarshipDefeated(): void {
    if (!this.activeBountyEntry) return;
    const { bountyId, state } = this.activeBountyEntry;
    state.alive = false;
    state.sinkingTimer = 3.6;
    const res = completeBountyContract(this.progression, bountyId);
    this.progression.stats.shipsSunk += 1;
    onWorldSimWarshipDefeated(this.progression, state.x, state.z);
    const lvl = awardXp(this.progression, res.xp);
    this.spawnFloatingLoot(state.x, state.z, 'gold_chest');
    this.audio.playTreasureFanfare();
    this.notify('Bounty Hunt Complete!', res.message, 'gold');

    const qNavy = advanceQuestProgress(this.progression, 'quest_royal_navy_patrol', 1);
    if (qNavy.completedNow) {
      this.notify(`Faction Contract Complete: ${qNavy.questTitle}`, `+${qNavy.rewardGold} Gold`, 'quest');
    }
    evaluateSocietyAchievements(this.progression);
    if (lvl.leveledUp) {
      this.notify(`Rank Up: ${this.progression.rankTitle}!`, `Level ${this.progression.level}`, 'quest');
    }
    this.saveProgress();
    this.emitHudSnapshot();
  }

  private handleRoyalNavyPatrolDefeated(): void {
    if (!this.royalNavyHunter) return;
    const ns = this.royalNavyHunter.state;
    ns.alive = false;
    ns.sinkingTimer = 3.6;
    this.progression.stats.shipsSunk += 1;
    this.triggerCampaignObjective('ch7_sink_dread_vessels', 1);
    this.progression.gold += 310;
    this.progression.society.profile.totalGoldEarned += 310;
    const notRes = adjustNotoriety(this.progression.society, 18, 'Sank Royal Navy Patrol Vessel');
    adjustFactionReputation(this.progression, 'royal_navy', -20, 'Sank HMS Sovereign Guard');
    adjustFactionReputation(this.progression, 'free_sailors', 12, 'Besting Royal Navy Patrol');
    this.spawnFloatingLoot(ns.x, ns.z, 'silver_chest');
    evaluateSocietyAchievements(this.progression);
    this.audio.playTreasureFanfare();
    this.notify(
      `HMS Sovereign Guard Sunk! (${notRes.newRank})`,
      `+310g · Bounty ${notRes.newBounty}g · Royal Navy -20 Rep · Free Sailors +12 Rep`,
      'danger',
    );
    this.saveProgress();
    this.emitHudSnapshot();
  }

  private updateMercenaryEscort(dt: number): void {
    const bonuses = getCrewBonuses(this.progression.society.crew);
    const shouldShow = bonuses.mercenaryActive && !this.aboardShip && !this.boardingTargetId && !this.inWater;
    if (!shouldShow) {
      if (this.mercenaryAllyRig) this.mercenaryAllyRig.root.visible = false;
      return;
    }
    if (!this.mercenaryAllyRig) {
      const mercMember = this.progression.society.crew.find((m) => m.role === 'mercenary' && m.assigned);
      const coatHex = mercMember ? parseInt(mercMember.coatHex.replace('#', ''), 16) : 0x4f2238;
      this.mercenaryAllyRig = buildPirateCharacter(this.textures, {
        coatColor: Number.isFinite(coatHex) ? coatHex : 0x4f2238,
        hatColor: 0x1a1418,
        sashColor: 0xd9a441,
        isPlayer: false,
      });
      this.mercenaryAllyRig.cutlass.visible = true;
      this.mercenaryAllyRig.root.position.set(this.playerX - 2, this.playerY, this.playerZ - 2);
      this.scene.add(this.mercenaryAllyRig.root);
    }

    const rig = this.mercenaryAllyRig;
    rig.root.visible = true;
    this.mercenaryAttackCooldown = Math.max(0, this.mercenaryAttackCooldown - dt);

    // Find closest living skeleton within 16m of player
    let targetSk: SkeletonEnemy | null = null;
    let bestD = 16;
    for (const sk of this.skeletons) {
      if (sk.state === 'ko') continue;
      const d = Math.hypot(sk.x - this.playerX, sk.z - this.playerZ);
      if (d < bestD) {
        bestD = d;
        targetSk = sk;
      }
    }

    const goalX = targetSk ? targetSk.x : this.playerX - Math.cos(this.camYaw) * 2.4;
    const goalZ = targetSk ? targetSk.z : this.playerZ + Math.sin(this.camYaw) * 2.4;
    const dx = goalX - rig.root.position.x;
    const dz = goalZ - rig.root.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 26) {
      rig.root.position.set(this.playerX - 2, this.playerY, this.playerZ - 2);
    } else if (dist > 1.9) {
      const step = Math.min(dist, 6.2 * dt);
      rig.root.position.x += (dx / dist) * step;
      rig.root.position.z += (dz / dist) * step;
      rig.root.rotation.y = Math.atan2(dx, dz);
      const stride = Math.sin(this.elapsed * 9.5) * 0.45;
      rig.leftLeg.rotation.x = stride;
      rig.rightLeg.rotation.x = -stride;
    } else {
      rig.leftLeg.rotation.x = 0;
      rig.rightLeg.rotation.x = 0;
    }

    const gY = Math.max(1.2, getTerrainHeightAt(rig.root.position.x, rig.root.position.z).height);
    rig.root.position.y = Math.max(gY, this.playerY - 1.5);

    if (targetSk && Math.hypot(targetSk.x - rig.root.position.x, targetSk.z - rig.root.position.z) < 2.9 && this.mercenaryAttackCooldown <= 0) {
      this.mercenaryAttackCooldown = 1.35;
      rig.rightArm.rotation.x = -1.2;
      const kdx = targetSk.x - rig.root.position.x;
      const kdz = targetSk.z - rig.root.position.z;
      const kd = Math.hypot(kdx, kdz) || 1;
      this.damageSkeleton(targetSk, bonuses.mercenaryDamage, kdx / kd, kdz / kd);
    } else {
      rig.rightArm.rotation.x *= 0.85;
    }
  }

  public buyTradeGoodAction(portId: PortId, goodId: TradeGoodId, qty: number): void {
    const res = buyTradeGood(this.progression, portId, goodId, qty);
    if (!res.ok) {
      this.notify('Trade Declined', res.message, 'danger');
      return;
    }
    this.audio.playCoinClink();
    this.notify('Cargo Loaded', res.message, 'info');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public sellTradeGoodAction(portId: PortId, goodId: TradeGoodId, qty: number): void {
    const res = sellTradeGood(this.progression, portId, goodId, qty);
    if (!res.ok) {
      this.notify('Sale Declined', res.message, 'danger');
      return;
    }
    this.audio.playCoinClink();
    const upkeep = res.profit > 0 ? collectCrewUpkeep(this.progression, res.profit) : { wagesPaid: 0, message: null };
    const repNote =
      res.repDelta > 0 ? ` · +${res.repDelta} ${FACTIONS[res.factionId].name} Rep` : '';
    const wageNote = upkeep.wagesPaid > 0 ? ` · Crew -${upkeep.wagesPaid}g` : '';
    this.notify('Cargo Sold!', `${res.message}${repNote}${wageNote}`, res.profit >= 0 ? 'gold' : 'info');

    const ivTrade = progressInfiniteVoyageByEvent(this.progression, {
      kind: 'trade_delivery',
      portId,
      x: this.playerX,
      z: this.playerZ,
    });
    if (ivTrade.advanced) {
      this.notify(
        ivTrade.readyToClaim ? 'Infinite Voyage Complete!' : 'Infinite Voyage Updated',
        ivTrade.completedStepTitle ?? 'Harbor trade delivery logged.',
        ivTrade.readyToClaim ? 'gold' : 'quest',
      );
    }

    // Advance trade & faction contracts
    if (res.profit > 0) {
      awardCrewXp(this.progression.society.crew, 20);
      const qSmuggle = advanceQuestProgress(this.progression, 'quest_free_sailors_smuggle', 1);
      if (qSmuggle.completedNow) {
        this.notify(`Faction Contract Complete: ${qSmuggle.questTitle}`, `+${qSmuggle.rewardGold} Gold`, 'quest');
      }
      if (this.progression.society.discoveredRoutes.length >= 1) {
        const qTrade = advanceQuestProgress(this.progression, 'quest_golden_trade_charter', 1);
        if (qTrade.completedNow) {
          this.notify(`Faction Contract Complete: ${qTrade.questTitle}`, `+${qTrade.rewardGold} Gold`, 'quest');
        }
      }
      if (goodId === 'ancient_artifacts') {
        const qAb = advanceQuestProgress(this.progression, 'quest_abyssal_relic_hunt', 1);
        if (qAb.completedNow) {
          this.notify(`Faction Contract Complete: ${qAb.questTitle}`, `+${qAb.rewardGold} Gold`, 'quest');
        }
      }
      const nhCargo = advanceNewHorizonObjective(this.progression, 'horizon_lost_cargo', 'settle_cargo', 1);
      if (nhCargo.completedNow) {
        this.notify('New Horizons Ready!', `${nhCargo.activityTitle} complete — claim in Mastery [Y]!`, 'quest');
      }
      const nhConvoy = advanceNewHorizonObjective(this.progression, 'horizon_last_convoy', 'profitable_trades', 1);
      if (nhConvoy.completedNow) {
        this.notify('New Horizons Ready!', `${nhConvoy.activityTitle} complete — claim in Mastery [Y]!`, 'quest');
      }
    }
    advanceRepeatableProgress(this.progression, 'daily_guild_shipment', 1);
    advanceQuestProgress(this.progression, 'quest_legend_golden_fleet', 1);
    const newAchs = evaluateSocietyAchievements(this.progression);
    if (newAchs.length > 0) {
      this.notify('Achievement Unlocked!', 'Check Captain Profile [K] or Logbook [L].', 'discovery');
    }
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public acceptBountyAction(bountyId: string): void {
    const res = acceptBountyContract(this.progression.society, bountyId);
    if (!res.ok) {
      this.notify('Bounty Unavailable', res.message, 'danger');
      return;
    }
    this.spawnActiveBountyWarship(bountyId);
    this.audio.playDiscoveryChime();
    this.notify('Bounty Charter Signed', res.message, 'quest');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public payOffPardonAction(): void {
    const res = payOffCrownPardon(this.progression);
    if (!res.ok) {
      this.notify('Pardon Refused', res.message, 'danger');
      return;
    }
    this.audio.playCoinClink();
    this.notify('Royal Pardon Granted', res.message, 'gold');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public recruitCrewAction(candidateId: string): void {
    const res = recruitCrewMember(this.progression, candidateId);
    if (!res.ok) {
      this.notify('Recruitment Failed', res.message, 'danger');
      return;
    }
    this.audio.playCoinClink();
    this.notify('Crew Recruited!', res.message, 'discovery');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public dismissCrewAction(memberId: string): void {
    const res = dismissCrewMember(this.progression.society, memberId);
    if (!res.ok) return;
    this.audio.playUiClick();
    this.notify('Crew Dismissed', res.message, 'info');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public assignCrewRoleAction(memberId: string, role: CrewRole): void {
    const res = assignCrewRole(this.progression.society, memberId, role);
    if (!res.ok) return;
    this.audio.playUiClick();
    this.notify('Role Assigned', res.message, 'info');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public upgradeCrewSkillAction(memberId: string): void {
    const res = upgradeCrewSkill(this.progression, memberId);
    if (!res.ok) {
      this.notify('Training Unavailable', res.message, 'danger');
      return;
    }
    this.audio.playDiscoveryChime();
    this.notify('Crew Trained!', res.message, 'gold');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public setCaptainNameAction(name: string): void {
    const res = setCaptainName(this.progression.society, name);
    if (!res.ok) {
      this.notify('Invalid Name', 'Captain name must be at least 2 characters.', 'danger');
      return;
    }
    this.onboardingCaptainRenamed = true;
    this.evaluateOnboardingProgress();
    this.audio.playUiClick();
    this.notify('Captain Profile Updated', `Known across the seas as ${res.name}.`, 'info');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  // V6 Frontier: Diving Equipment Outfitter, Exploration Rewards, Underwater World Update & Boss Combat
  public buyDivingGearAction(gearId: DivingGearId): void {
    const res = purchaseDivingGear(this.progression, gearId);
    if (!res.ok) {
      this.notify('Diving Outfitter', res.message, 'danger');
      return;
    }
    const stats = getDivingStats(this.progression.frontier.ownedDivingGear);
    this.playerOxygen = stats.maxOxygen;
    this.audio.playCoinClink();
    this.audio.playDiscoveryChime();
    this.notify('Diving Gear Equipped!', res.message, 'gold');
    if (res.unlockedRegions && res.unlockedRegions.length > 0) {
      this.notify(
        'Region Charted!',
        res.unlockedRegions.map((r) => WORLD_REGIONS[r].name).join(', ') + ' unlocked!',
        'discovery',
      );
    }
    this.triggerCampaignObjective('ch5_acquire_diving_gear', 1);
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public claimRegionRewardAction(regionId: RegionId): void {
    const siteIdsByRegion: Record<RegionId, string[]> = {
      core_archipelago: [],
      shattered_archipelago: [],
      crownfall_coast: [],
      sunken_kingdom: [],
      ashen_frontier: [],
      far_meridian: [],
      veil_of_stars: [],
    };
    for (const s of ISLAND_SITES) {
      const isl = ISLANDS.find((i) => i.id === s.islandId);
      if (isl) siteIdsByRegion[isl.regionId].push(s.id);
    }
    const res = claimRegionExplorationReward(this.progression, regionId, siteIdsByRegion);
    if (!res.ok) {
      this.notify('Exploration Reward', res.message, 'info');
      return;
    }
    awardXp(this.progression, res.xp);
    this.audio.playTreasureFanfare();
    this.notify('Regional Mastery Claimed!', res.message, 'gold');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  private damageUnderwaterCreature(id: string, damage: number): void {
    const c = this.world.frontier.underwaterWildlife.find((w) => w.id === id);
    if (!c || !c.alive) return;
    c.hp = Math.max(0, c.hp - damage);
    this.pushDamageFeedback(damage, c.kind === 'reef_shark' ? 'Reef Shark' : 'Moray Eel', false, false);
    this.spawnBurst(c.x, c.y, c.z, 10, 0x7df5ff, 4.2, 0.45, 0.5);
    if (c.hp <= 0) {
      c.alive = false;
      c.mesh.visible = false;
      const bestiaryId = c.kind === 'reef_shark' ? 'reef_shark' : 'moray_eel';
      recordEnemyDefeat(this.progression, bestiaryId);
      awardXp(this.progression, 45);
      this.progression.gold += 35;
      this.progression.society.profile.totalGoldEarned += 35;
      this.notify(
        c.kind === 'reef_shark' ? 'Reef Shark Defeated' : 'Moray Eel Defeated',
        '+35 Gold · +45 XP · Logged in Bestiary',
        'gold',
      );
      this.saveProgress();
    }
  }

  private hitAbyssalGuardian(rawDamage: number): void {
    const res = damageAbyssalGuardian(this.abyssalGuardian, rawDamage);
    if (res.dealt <= 0) return;
    this.pushDamageFeedback(
      res.dealt,
      res.vulnerableBonus ? 'Abyssal Guardian (VULNERABLE!)' : 'Abyssal Guardian',
      res.vulnerableBonus,
      false,
    );
    this.spawnBurst(this.abyssalGuardian.x, this.abyssalGuardian.y, this.abyssalGuardian.z, 14, 0x3efce8, 5.5, 0.65, 0.6);
    if (res.defeatedNow) {
      this.world.frontier.abyssalGuardianRig.root.visible = false;
      this.progression.frontier.abyssalGuardianDefeated = true;
      this.progression.livingWorld.bossDefeats.ancient_colossus += 1;
      this.progression.gold += 750;
      this.progression.society.profile.totalGoldEarned += 750;
      awardXp(this.progression, 480);
      recordEnemyDefeat(this.progression, 'abyssal_guardian');
      const ivGuardian = progressInfiniteVoyageByEvent(this.progression, {
        kind: 'defeat_monster',
        x: this.abyssalGuardian.x,
        z: this.abyssalGuardian.z,
        amount: 1,
      });
      if (ivGuardian.advanced) {
        this.notify(
          ivGuardian.readyToClaim ? 'Infinite Voyage Ready to Claim!' : 'Infinite Voyage Progress',
          ivGuardian.completedStepTitle ?? 'Deep-sea monster contract objective updated.',
          ivGuardian.readyToClaim ? 'gold' : 'quest',
        );
      }
      unlockAchievement(this.progression, 'abyssal_vanquisher');
      collectTreasure(this.progression, 'legendary_artifact', 'abyssal_guardian_heart');
      const qRes = advanceQuestProgress(this.progression, 'quest_abyssal_guardian', 1);
      this.audio.playTreasureFanfare();
      this.notify(
        'THE ABYSSAL GUARDIAN VANQUISHED!',
        '+750 Gold · +480 XP · Legendary Artifact Recovered!',
        'quest',
      );
      if (qRes.completedNow) {
        this.notify(`Quest Complete: ${qRes.questTitle}`, `+${qRes.rewardGold} Gold`, 'quest');
      }
      this.progression.campaign = recordStoryBossDefeat(this.progression.campaign, 'drowned_guardian');
      this.triggerCampaignObjective('ch5_defeat_drowned_guardian', 1);
      const guardDur = this.guardianEncounterStartSec > 0 ? this.elapsed - this.guardianEncounterStartSec : 90;
      recordBossVictory(this.progression, 'abyssal_guardian', guardDur, this.playerHp / Math.max(1, this.playerMaxHp));
      advanceQuestProgress(this.progression, 'quest_legend_heart_deep', 1);
      progressLegendsTrialObjective(this.progression, 'trial_hunt_legends', 'slay_apex_boss', this.elapsed);
      this.saveProgress();
      this.emitHudSnapshot();
    }
  }

  private updateFrontierWorld(dt: number): void {
    this.fishingCooldown = Math.max(0, this.fishingCooldown - dt);
    const f = this.world.frontier;

    // 1. Region-based distance visibility culling
    f.updateRegionCulling(this.playerX, this.playerZ, this.playerY);

    // 2. Animate Ashen Frontier steam vents & lava glow when region visible
    if (f.regionGroups.ashen_frontier.visible) {
      const lavaMat = f.lavaPoolMesh.material as THREE.MeshStandardMaterial;
      lavaMat.emissiveIntensity = 1.65 + Math.sin(this.elapsed * 2.6) * 0.4;
      for (const vp of f.ventPlumes) {
        const cycle = ((this.elapsed + vp.phaseOffset) % vp.cycleSec) / vp.cycleSec;
        vp.mesh.visible = cycle > 0.62;
        if (vp.mesh.visible) {
          const pulse = 0.8 + Math.sin(this.elapsed * 14) * 0.2;
          vp.mesh.scale.set(pulse, 0.9 + (cycle - 0.62) * 1.4, pulse);
        }
      }
    }

    // 3. Animate Sunken Kingdom underwater relics, landmarks, wildlife & Abyssal Guardian when near/diving
    if (f.sunkenGroup.visible) {
      for (const r of f.underwaterRelics) {
        if (!r.collected) {
          r.glowMesh.rotation.y += dt * 1.8;
          r.glowMesh.position.y = 1.55 + Math.sin(this.elapsed * 2.5 + r.spec.x) * 0.25;
        }
      }

      // Discover the 5 Sunken Kingdom sites when diving near them
      if (this.isDiving) {
        for (const site of UNDERWATER_SITES) {
          if (this.progression.frontier.discoveredUnderwaterSites.includes(site.id)) continue;
          const d = Math.hypot(this.playerX - site.x, this.playerZ - site.z);
          if (d < site.discoverRadius) {
            const res = recordUnderwaterSiteDiscovery(this.progression, site.id);
            if (res.discovered && res.site) {
              awardXp(this.progression, res.site.rewardXp);
              const qRes = advanceQuestProgress(this.progression, 'quest_drowned_kingdom', 1);
              this.audio.playDiscoveryChime();
              this.notify(
                `Sunken Discovery: ${res.site.name}`,
                `${res.site.subtitle} · +${res.site.rewardGold}g · +${res.site.rewardXp} XP`,
                'discovery',
              );
              if (res.allFoundNow) {
                this.notify('Achievement Unlocked: Scholar of the Drowned!', 'All 5 Sunken Kingdom landmarks charted!', 'quest');
              }
              if (qRes.completedNow) {
                this.notify(`Quest Complete: ${qRes.questTitle}`, `+${qRes.rewardGold} Gold`, 'quest');
              }
              this.triggerCampaignObjective('ch5_explore_sunken_site', 1);
              if (
                this.progression.campaign.currentChapterId === 'ch5_sunken_kingdom' &&
                !this.progression.campaign.seenCutsceneIds.includes('sunken_kingdom_discovery')
              ) {
                this.playCutscene('sunken_kingdom_discovery');
              }
              const nhDive = advanceNewHorizonObjective(this.progression, 'horizon_deep_current', 'chart_underwater', 1);
              if (nhDive.completedNow) {
                this.notify('New Horizons Ready!', `${nhDive.activityTitle} complete — claim in Mastery [Y]!`, 'quest');
              }
              this.saveProgress();
            }
          }
        }
      }

      // Update underwater wildlife (fish schools, jellyfish, sharks, eels)
      for (const w of f.underwaterWildlife) {
        if (!w.alive) continue;
        w.attackCooldown = Math.max(0, w.attackCooldown - dt);
        if (w.kind === 'fish_school') {
          const a = this.elapsed * 0.55 + w.phase;
          w.x = w.homeX + Math.cos(a) * 14;
          w.z = w.homeZ + Math.sin(a) * 14;
          w.y = w.homeY + Math.sin(a * 1.6) * 1.4;
          w.mesh.position.set(w.x, w.y, w.z);
          w.mesh.rotation.y = -a;
        } else if (w.kind === 'jellyfish') {
          w.y = w.homeY + Math.sin(this.elapsed * 1.3 + w.phase) * 2.2;
          w.mesh.position.set(w.homeX, w.y, w.homeZ);
          const sc = 1 + Math.sin(this.elapsed * 2.6 + w.phase) * 0.12;
          w.mesh.scale.set(sc, 1 / sc, sc);
          if (this.isDiving && w.attackCooldown <= 0) {
            const dj = Math.hypot(this.playerX - w.homeX, this.playerY - w.y, this.playerZ - w.homeZ);
            if (dj < 2.2) {
              w.attackCooldown = 2.0;
              this.damagePlayer(9, 'Bioluminescent Jellyfish Sting');
            }
          }
        } else {
          // Hostile Reef Sharks & Moray Eels
          const dPlayer = Math.hypot(this.playerX - w.x, this.playerY - w.y, this.playerZ - w.z);
          if (this.isDiving && dPlayer < 32) {
            const spd = w.kind === 'reef_shark' ? 6.4 : 5.2;
            const dx = this.playerX - w.x;
            const dy = this.playerY + 0.8 - w.y;
            const dz = this.playerZ - w.z;
            const len = Math.max(0.01, Math.hypot(dx, dy, dz));
            w.x += (dx / len) * spd * dt;
            w.y += (dy / len) * (spd * 0.7) * dt;
            w.z += (dz / len) * spd * dt;
            w.heading = Math.atan2(dx, dz);
            if (dPlayer < 3.0 && w.attackCooldown <= 0) {
              w.attackCooldown = 1.8;
              this.damagePlayer(w.kind === 'reef_shark' ? 14 : 11, w.kind === 'reef_shark' ? 'Reef Shark Bite' : 'Moray Eel Bite');
            }
          } else {
            const a = this.elapsed * 0.45 + w.phase;
            const tx = w.homeX + Math.cos(a) * 12;
            const tz = w.homeZ + Math.sin(a) * 12;
            w.heading = Math.atan2(tx - w.x, tz - w.z);
            w.x += (tx - w.x) * Math.min(1, dt * 1.4);
            w.z += (tz - w.z) * Math.min(1, dt * 1.4);
            w.y += (w.homeY - w.y) * Math.min(1, dt * 1.2);
          }
          w.mesh.position.set(w.x, w.y, w.z);
          w.mesh.rotation.y = w.heading;
        }
      }

      // Update The Abyssal Guardian underwater boss
      if (this.abyssalGuardian.alive) {
        const aiRes = stepAbyssalGuardianAi(
          this.abyssalGuardian,
          { x: this.playerX, y: this.playerY, z: this.playerZ, isSubmerged: this.isDiving },
          dt,
          this.elapsed,
        );
        this.abyssalTelegraph = aiRes.telegraphLabel;
        if (aiRes.playerHitDamage > 0) {
          this.damagePlayer(aiRes.playerHitDamage, 'The Abyssal Guardian');
        }
        const rig = f.abyssalGuardianRig;
        rig.root.position.set(this.abyssalGuardian.x, this.abyssalGuardian.y, this.abyssalGuardian.z);
        rig.root.rotation.y = this.abyssalGuardian.heading;
        rig.tail.rotation.y = Math.sin(this.elapsed * 4.2) * 0.42;
        rig.leftFin.rotation.z = -0.25 + Math.sin(this.elapsed * 3.1) * 0.25;
        rig.rightFin.rotation.z = 0.25 - Math.sin(this.elapsed * 3.1) * 0.25;

        const crestMat = rig.crest.material as THREE.MeshStandardMaterial;
        if (this.abyssalGuardian.phase === 'telegraph_charge' || this.abyssalGuardian.phase === 'telegraph_shockwave') {
          crestMat.color.setHex(0xff5e2b);
          crestMat.emissive.setHex(0xff3814);
        } else if (this.abyssalGuardian.phase === 'vulnerable') {
          crestMat.color.setHex(0xffe052);
          crestMat.emissive.setHex(0xffb81c);
        } else {
          crestMat.color.setHex(0x3bf7df);
          crestMat.emissive.setHex(0x12d8c5);
        }

        if (aiRes.shockwaveTriggered) {
          rig.shockwaveRing.visible = true;
          rig.shockwaveRing.scale.setScalar(1);
          this.audio.playExplosion();
          this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.45);
        } else if (rig.shockwaveRing.visible) {
          const nextSc = rig.shockwaveRing.scale.x + dt * 16;
          rig.shockwaveRing.scale.setScalar(nextSc);
          if (nextSc > 5.8) rig.shockwaveRing.visible = false;
        }
      }
    }
  }

  public getActiveQuestConfig() {
    return QUESTS.find((q) => q.id === this.progression.activeQuestId) ?? QUESTS[0];
  }

  /* ==================== V9 STORY CAMPAIGN, DIALOGUE, LORE & CUTSCENE ENGINE ==================== */

  private syncStoryWorldVisuals(): void {
    if (!this.world?.story) return;
    for (const lt of this.world.story.loreTablets) {
      lt.discovered = this.progression.campaign.discoveredLoreIds.includes(lt.entry.id);
      lt.glint.visible = !lt.discovered;
    }
  }

  private updateStoryWorldChecks(): void {
    const activeObj = getActiveObjective(this.progression.campaign);
    if (!activeObj) return;

    // Chapter 1: Sail to the Luminous Reef Anomaly at Sea
    if (activeObj.id === 'ch1_investigate_sea') {
      const m = STORY_WORLD_MARKERS.ch1SeaAnomaly;
      const dist = Math.hypot(this.playerX - m.x, this.playerZ - m.z);
      if (dist < 30) {
        this.spawnBurst(m.x, 2.8, m.z, 26, 0x5effd8, 7.0, 1.0, 1.0);
        this.audio.playStoryCue('discovery');
        this.triggerCampaignObjective('ch1_investigate_sea', 1);
        this.notify(
          'Luminous Reef Anomaly Discovered!',
          'Emerald pulses lead northeast to an ancient First Dynasty shipwreck!',
          'discovery',
        );
      }
    }

    // Chapter 2: Sail to Palm Haven
    if (activeObj.id === 'ch2_visit_palm_haven') {
      if (Math.hypot(this.playerX - 410, this.playerZ - 40) < 48) {
        this.triggerCampaignObjective('ch2_visit_palm_haven', 1);
      }
    }

    // Chapter 5: If player already owns diving gear when entering Ch5, auto-satisfy ch5_acquire_diving_gear
    if (
      activeObj.id === 'ch5_acquire_diving_gear' &&
      this.progression.frontier.ownedDivingGear.length > 0
    ) {
      this.triggerCampaignObjective('ch5_acquire_diving_gear', 1);
    }
  }

  private handleCampaignObjectiveResult(res: ObjectiveUpdateResult): void {
    if (!res.changed) return;
    this.progression.campaign = res.nextState;

    if (res.objectiveCompleted) {
      this.audio.playDiscoveryChime();
      this.notify(
        'Story Objective Complete',
        res.objectiveCompleted.title,
        'quest',
      );
    }

    if (res.chapterCompleted && res.chapterReward) {
      this.progression.gold += res.chapterReward.gold;
      this.progression.society.profile.totalGoldEarned += res.chapterReward.gold;
      const lvl = awardXp(this.progression, res.chapterReward.xp);
      this.audio.playChapterComplete();
      this.notify(
        `${res.chapterCompleted.title} Complete!`,
        `+${res.chapterReward.gold}g · +${res.chapterReward.xp} XP${res.chapterReward.title ? ` · Title: ${res.chapterReward.title}` : ''}`,
        'gold',
      );
      if (lvl.leveledUp) {
        this.notify(`Rank Up: ${this.progression.rankTitle}!`, `Level ${this.progression.level}`, 'quest');
      }
    }
    this.saveProgress();
    this.emitHudSnapshot();
  }

  private triggerCampaignObjective(objectiveId: string, incrementBy = 1): void {
    const res = advanceCampaignObjective(this.progression.campaign, objectiveId, incrementBy);
    this.handleCampaignObjectiveResult(res);
  }

  public discoverStoryLore(loreId: string): void {
    const res = discoverLoreEntry(this.progression.campaign, loreId);
    if (!res.newlyDiscovered) return;
    this.progression.campaign = res.nextState;
    this.progression.gold += res.goldReward;
    this.progression.society.profile.totalGoldEarned += res.goldReward;
    const lvl = awardXp(this.progression, res.xpReward);
    this.syncStoryWorldVisuals();
    this.audio.playDiscoveryChime();
    this.notify(
      `Lore Discovered: ${res.newlyDiscovered.title}`,
      `+${res.newlyDiscovered.rewardGold}g · +${res.newlyDiscovered.rewardXp} XP · Logged in Story Journal [O]`,
      'discovery',
    );
    if (res.hiddenTruthUnlocked) {
      this.audio.playChapterComplete();
      this.notify(
        'HIDDEN TRUTH UNLOCKED!',
        `${res.hiddenTruthUnlocked.title} · +${res.hiddenTruthUnlocked.rewardGold}g bonus!`,
        'gold',
      );
    }
    if (lvl.leveledUp) {
      this.notify(`Rank Up: ${this.progression.rankTitle}!`, `Level ${this.progression.level}`, 'quest');
    }
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public openStoryDialogue(characterId: StoryCharacterId): void {
    this.exitPointerLock();
    this.progression.campaign = markCharacterEncountered(this.progression.campaign, characterId);
    this.audio.playDialogueOpen();
    this.saveProgress();
    this.emitHudSnapshot();
    this.callbacks.onOpenDialogue(characterId);
  }

  public applyStoryDialogueChoiceAction(choice: DialogueChoiceDef): void {
    const res = applyDialogueChoice(this.progression.campaign, choice);
    this.progression.campaign = res.nextState;
    this.audio.playChoiceConfirm();

    // Apply real V5 Faction Reputation consequences!
    for (const [fKey, delta] of Object.entries(res.factionDelta)) {
      if (typeof delta === 'number' && delta !== 0) {
        adjustFactionReputation(
          this.progression,
          fKey as FactionId,
          delta,
          choice.decisionRecord?.title ?? 'Story Campaign Choice',
        );
      }
    }

    if (res.loreResult.newlyDiscovered) {
      this.progression.gold += res.loreResult.goldReward;
      this.progression.society.profile.totalGoldEarned += res.loreResult.goldReward;
      awardXp(this.progression, res.loreResult.xpReward);
      this.syncStoryWorldVisuals();
      this.notify(
        `Lore Unlocked: ${res.loreResult.newlyDiscovered.title}`,
        `+${res.loreResult.newlyDiscovered.rewardGold}g · Added to Story Journal [O]`,
        'discovery',
      );
    }

    if (res.objectiveResult.changed) {
      this.handleCampaignObjectiveResult(res.objectiveResult);
    }

    if (res.spawnEncounter === 'morgan_duel') {
      // Activate Boss B: Morgan Blacktide duel right at Skull Reach!
      this.spawnStoryDuelCorsairs();
    }

    if (res.spawnEncounter === 'drowned_king_summon') {
      // Activate Boss D: Vaelor, The Drowned King at the Sunken Sanctum Altar!
      this.spawnDrownedKingBoss();
    }

    if (res.triggerCutsceneId) {
      this.playCutscene(res.triggerCutsceneId);
    }

    // Play Ghost Fleet cutscene when transitioning into Chapter VII
    if (
      res.objectiveResult.advancedToChapter?.id === 'ch7_dread_fleet' &&
      !this.progression.campaign.seenCutsceneIds.includes('ghost_fleet_appearance')
    ) {
      this.playCutscene('ghost_fleet_appearance');
    }

    this.saveProgress();
    this.emitHudSnapshot();
  }

  public applyStoryDialogueStepFinishAction(step: DialogueStepDef): void {
    const res = applyDialogueStepCompletion(this.progression.campaign, step);
    this.progression.campaign = res.nextState;

    if (res.loreResult.newlyDiscovered) {
      this.progression.gold += res.loreResult.goldReward;
      this.progression.society.profile.totalGoldEarned += res.loreResult.goldReward;
      awardXp(this.progression, res.loreResult.xpReward);
      this.syncStoryWorldVisuals();
    }

    if (res.objectiveResult.changed) {
      this.handleCampaignObjectiveResult(res.objectiveResult);
    }

    if (res.triggerCutsceneId) {
      this.playCutscene(res.triggerCutsceneId);
    }

    this.saveProgress();
    this.emitHudSnapshot();
  }

  public playCutscene(id: CutsceneId): void {
    const def = CUTSCENES[id];
    if (!def) return;
    this.exitPointerLock();
    this.keysHeld.clear();
    this.keysJustPressed.clear();
    this.activeCutscene = { id, elapsed: 0 };
    this.progression.campaign = markCutsceneSeen(this.progression.campaign, id);
    this.audio.playStoryCue(def.audioMood);
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public skipCutscene(naturalEnd = false): void {
    if (!this.activeCutscene) return;
    this.activeCutscene = null;
    this.keysHeld.clear();
    this.keysJustPressed.clear();
    if (!naturalEnd) {
      this.audio.playUiClick();
    }
    this.emitHudSnapshot();
  }

  private spawnStoryDuelCorsairs(): void {
    const bx = this.playerX + 6.5;
    const bz = this.playerZ + 4.5;
    const by = Math.max(1.35, getTerrainHeightAt(bx, bz).height);
    activateMorganBoss(this.morganBoss, bx, by, bz);
    const rig = this.world.story.morganBossRig;
    rig.root.position.set(bx, by, bz);
    rig.root.visible = true;
    rig.telegraphRing.visible = false;
    rig.shockwaveRing.visible = false;

    // Also summon one loyal Blacktide corsair guard
    const sx = this.playerX - 5.2;
    const sz = this.playerZ + 5.2;
    const sy = Math.max(1.3, getTerrainHeightAt(sx, sz).height);
    const guardRig = buildSkeleton(this.textures, false, true);
    guardRig.root.position.set(sx, sy, sz);
    this.scene.add(guardRig.root);
    this.skeletons.push({
      id: `morgan_vanguard_${Date.now()}`,
      archetype: 'chaser',
      islandId: 'skull_reach',
      homeX: sx,
      homeZ: sz,
      x: sx,
      y: sy,
      z: sz,
      heading: 0,
      hp: 70,
      maxHp: 70,
      state: 'chase',
      stateTimer: 0.4,
      hitFlash: 0,
      koTimer: 0,
      respawnTimer: 9999,
      walkPhase: 0,
      rig: guardRig,
    });

    this.audio.playDreadAdmiralHorn();
    this.notify(
      'BOSS DUEL: Morgan Blacktide!',
      'Watch his crimson telegraph rings—counter-attack while his guard is broken!',
      'danger',
    );
  }

  private spawnDrownedKingBoss(): void {
    activateDrownedKingBoss(this.drownedKingBoss);
    const rig = this.world.story.drownedKingRig;
    rig.root.position.set(this.drownedKingBoss.x, this.drownedKingBoss.y, this.drownedKingBoss.z);
    rig.root.visible = true;
    rig.telegraphRing.visible = false;
    rig.shockwaveRing.visible = false;
    this.audio.playStoryCue('abyssal');
    this.spawnBurst(
      this.drownedKingBoss.x,
      this.drownedKingBoss.y + 2.5,
      this.drownedKingBoss.z,
      32,
      0x45f2ff,
      8.0,
      1.1,
      1.1,
    );
    this.notify(
      'BOSS AWAKENED: Vaelor, The Drowned King!',
      'Dodge his cyan shockwaves and strike while his Heart Shield cracks!',
      'danger',
    );
  }

  private hitMorganBoss(rawDamage: number): void {
    const res = damageMorganBoss(this.morganBoss, rawDamage);
    if (res.dealt <= 0) return;
    this.pushDamageFeedback(
      res.dealt,
      res.vulnerableBonus ? 'Morgan Blacktide (COUNTER!)' : 'Morgan Blacktide',
      res.vulnerableBonus,
      false,
    );
    this.spawnBurst(this.morganBoss.x, this.morganBoss.y + 1.4, this.morganBoss.z, 12, 0xff6b45, 5.2, 0.7, 0.6);
    if (res.enteredPhase2) {
      this.audio.playDreadAdmiralHorn();
      this.notify('Morgan Blacktide Enraged!', 'Phase II: Blacktide’s Fury—faster cleaves & flintlock volleys!', 'danger');
    }
    if (res.defeatedNow) {
      this.world.story.morganBossRig.root.visible = false;
      this.morganTelegraph = null;
      this.progression.gold += 340;
      this.progression.society.profile.totalGoldEarned += 340;
      awardXp(this.progression, 260);
      this.progression.campaign = recordStoryBossDefeat(this.progression.campaign, 'morgan_blacktide');
      this.audio.playTreasureFanfare();
      this.notify(
        'Morgan Blacktide Defeated!',
        '+340 Gold · +260 XP · Claimed the First Dynasty Star-Key by steel!',
        'gold',
      );
      this.triggerCampaignObjective('ch4_confront_morgan', 1);
      this.saveProgress();
      this.emitHudSnapshot();
    }
  }

  private hitDrownedKingBoss(rawDamage: number): void {
    const res = damageDrownedKingBoss(this.drownedKingBoss, rawDamage);
    if (res.dealt <= 0) return;
    this.pushDamageFeedback(
      res.dealt,
      res.vulnerableBonus ? 'Vaelor, The Drowned King (CRIT!)' : 'Vaelor, The Drowned King',
      res.vulnerableBonus,
      false,
    );
    this.spawnBurst(
      this.drownedKingBoss.x,
      this.drownedKingBoss.y + 2.4,
      this.drownedKingBoss.z,
      16,
      0x5ef7ff,
      6.4,
      0.8,
      0.75,
    );
    if (res.enteredPhase2) {
      this.audio.playStoryCue('abyssal');
      this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.4);
      this.notify(
        'Vaelor Unleashes Phase II!',
        'Wrath of the Great Drowning — stay clear of his wider shockwaves!',
        'danger',
      );
    }
    if (res.defeatedNow) {
      this.world.story.drownedKingRig.root.visible = false;
      this.drownedKingTelegraph = null;
      this.progression.gold += 600;
      this.progression.society.profile.totalGoldEarned += 600;
      awardXp(this.progression, 500);
      this.progression.campaign = recordStoryBossDefeat(this.progression.campaign, 'drowned_king');
      this.audio.playChapterComplete();
      this.notify(
        'VAELOR, THE DROWNED KING VANQUISHED!',
        '+600 Gold · +500 XP · Inspect the Heart Altar [E] to choose the fate of the ocean!',
        'gold',
      );
      this.triggerCampaignObjective('ch8_defeat_drowned_king', 1);
      this.saveProgress();
      this.emitHudSnapshot();
    }
  }

  private updateStoryBosses(dt: number): void {
    // Boss B: Morgan Blacktide
    if (this.morganBoss.active && this.morganBoss.alive) {
      const step = stepMorganBoss(this.morganBoss, this.playerX, this.playerZ, dt);
      this.morganTelegraph = step.telegraphLabel;
      const groundY = Math.max(1.3, getTerrainHeightAt(this.morganBoss.x, this.morganBoss.z).height);
      this.morganBoss.y = groundY;
      const rig = this.world.story.morganBossRig;
      rig.root.position.set(this.morganBoss.x, groundY, this.morganBoss.z);
      rig.root.rotation.y = this.morganBoss.heading;
      rig.bodyMat.emissiveIntensity = this.morganBoss.hitFlash > 0 ? 2.4 : this.morganBoss.enraged ? 1.45 : 0.85;
      rig.telegraphRing.visible = this.morganBoss.phase === 'telegraph';
      if (rig.telegraphRing.visible) {
        rig.telegraphRing.scale.setScalar(1.0 + Math.sin(this.elapsed * 14) * 0.14);
      }
      if (step.shockwaveTriggered) {
        rig.shockwaveRing.visible = true;
        rig.shockwaveRing.scale.setScalar(1.0);
        this.audio.playSwordSwing(2);
      } else if (rig.shockwaveRing.visible) {
        const sc = rig.shockwaveRing.scale.x + dt * 11;
        rig.shockwaveRing.scale.setScalar(sc);
        if (sc > 3.6) rig.shockwaveRing.visible = false;
      }
      if (step.rangedBoltTriggered) {
        this.audio.playPistolShot();
        this.spawnBurst(this.morganBoss.x, groundY + 1.5, this.morganBoss.z, 10, 0xffaa44, 5.5, 0.5, 0.45);
      }
      if (step.damagePlayer > 0 && !this.aboardShip) {
        this.damagePlayer(step.damagePlayer, 'Morgan Blacktide');
      }
    }

    // Boss D: Vaelor, The Drowned King
    if (this.drownedKingBoss.active && this.drownedKingBoss.alive) {
      const step = stepDrownedKingBoss(
        this.drownedKingBoss,
        this.playerX,
        this.playerY,
        this.playerZ,
        dt,
      );
      this.drownedKingTelegraph = step.telegraphLabel;
      const rig = this.world.story.drownedKingRig;
      rig.root.position.set(this.drownedKingBoss.x, this.drownedKingBoss.y, this.drownedKingBoss.z);
      rig.root.rotation.y = this.drownedKingBoss.heading;
      rig.bodyMat.emissiveIntensity =
        this.drownedKingBoss.hitFlash > 0
          ? 2.8
          : this.drownedKingBoss.phase === 'vulnerable'
            ? 2.1
            : this.drownedKingBoss.enraged
              ? 1.5
              : 0.95;
      rig.telegraphRing.visible = this.drownedKingBoss.phase === 'telegraph';
      if (rig.telegraphRing.visible) {
        rig.telegraphRing.scale.setScalar(1.0 + Math.sin(this.elapsed * 12) * 0.18);
      }
      if (step.shockwaveTriggered) {
        rig.shockwaveRing.visible = true;
        rig.shockwaveRing.scale.setScalar(1.0);
        this.audio.playExplosion();
        this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.4);
      } else if (rig.shockwaveRing.visible) {
        const sc = rig.shockwaveRing.scale.x + dt * 15;
        rig.shockwaveRing.scale.setScalar(sc);
        if (sc > 5.4) rig.shockwaveRing.visible = false;
      }
      if (step.rangedBoltTriggered) {
        this.audio.playStoryCue('abyssal');
        this.spawnBurst(this.playerX, this.playerY + 1.0, this.playerZ, 16, 0x5ef7ff, 6.2, 0.7, 0.65);
      }
      if (step.damagePlayer > 0) {
        this.damagePlayer(step.damagePlayer, 'Vaelor, The Drowned King');
      }
    }
  }

  /* ==================== V10 LIVING OCEAN WORLD DIRECTOR, SEASONS & LEVIATHAN BOSS ==================== */

  private updateLivingOceanWorld(dt: number): void {
    const lw = this.progression.livingWorld;

    // 1. Advance saved in-game calendar, seasons, harbor festivals, and faction war rotations
    const cal = advanceWorldCalendar(lw, dt);
    if (cal.seasonChanged) {
      const seasonCfg = SEASONS[cal.newSeasonId];
      this.audio.playWorldEventHorn();
      this.notify(
        `New Season: ${seasonCfg.name}`,
        `${seasonCfg.subtitle} · ${seasonCfg.featuredBonusLabel}`,
        'discovery',
      );
      this.saveProgress();
    }
    if (cal.festivalChanged && cal.newFestivalId) {
      const festCfg = HARBOR_FESTIVALS[cal.newFestivalId];
      this.audio.playFestivalFanfare();
      this.notify(
        `Harbor Festival: ${festCfg.name}`,
        `Visit the Lantern Pavilion on Tortuga Pier!`,
        'gold',
      );
    }
    if (cal.factionWarChanged) {
      const warCfg = FACTION_WARS[cal.newFactionWarId];
      this.notify(`Faction Conflict: ${warCfg.name}`, warCfg.conditionLabel, 'info');
    }

    // 2. Sync V10 World Event Director every ~2.5s
    this.livingWorldDirectorAccum += dt;
    if (this.livingWorldDirectorAccum >= 2.5) {
      const stepSec = this.livingWorldDirectorAccum;
      this.livingWorldDirectorAccum = 0;
      const dirRes = tickWorldEventDirector(
        lw,
        {
          playerX: this.playerX,
          playerZ: this.playerZ,
          playerLevel: this.progression.level,
          weather: this.weather,
          unlockedRegions: this.progression.frontier.unlockedRegions,
        },
        stepSec,
      );
      if (dirRes.spawnedEvent) {
        this.audio.playWorldEventHorn();
        this.notify(
          `World Event: ${dirRes.spawnedEvent.title}`,
          `${dirRes.spawnedEvent.regionName} · Press [U] to track on sea chart`,
          dirRes.spawnedEvent.kind === 'kraken_attack' ? 'danger' : 'discovery',
        );
        if (dirRes.spawnedEvent.kind === 'kraken_attack' && !this.leviathanBoss.active) {
          activateLeviathanBoss(this.leviathanBoss, dirRes.spawnedEvent.x, dirRes.spawnedEvent.z);
          this.audio.playLeviathanRoar();
        }
      }
    }

    // 3. Activate World Boss A: The Leviathan if player sails into its deep sea lair or kraken event
    const krakenEv = lw.activeEvents.find((e) => e.kind === 'kraken_attack' && !e.completed);
    const leviAnchorX = krakenEv ? krakenEv.x : WORLD_BOSSES[0].spawnX;
    const leviAnchorZ = krakenEv ? krakenEv.z : WORLD_BOSSES[0].spawnZ;
    if (
      !this.leviathanBoss.active &&
      this.leviathanBoss.alive &&
      this.aboardShip &&
      Math.hypot(this.ship.x - leviAnchorX, this.ship.z - leviAnchorZ) < 88
    ) {
      activateLeviathanBoss(this.leviathanBoss, leviAnchorX, leviAnchorZ);
      this.audio.playLeviathanRoar();
      this.notify(
        'World Boss Awakened: The Leviathan!',
        'Dodge Tentacle Surges and blast its glowing weak points with ship cannons!',
        'danger',
      );
    }

    // 4. Step 4-Phase Leviathan World Boss AI (Mythic Tide accelerates surge tempo by 30%)
    if (this.leviathanBoss.active && this.leviathanBoss.alive) {
      if (this.leviathanEncounterStartSec <= 0) this.leviathanEncounterStartSec = this.elapsed;
      const mythicLevi = this.progression.endgame.bossRecords.leviathan?.challengeModeEnabled;
      const lStep = stepLeviathanBoss(this.leviathanBoss, this.ship.x, this.ship.z, dt * (mythicLevi ? 1.3 : 1.0));
      if (lStep.enteredFrenzy) {
        this.audio.playLeviathanRoar();
        this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.55);
        this.notify('The Leviathan Enters Phase 4: Abyssal Frenzy!', 'Weak points exposed — finish the beast!', 'danger');
      }
      if (lStep.waterSplashTriggered) {
        this.audio.playWaterSplash();
        this.spawnBurst(this.leviathanBoss.x, 1.5, this.leviathanBoss.z, 26, 0x7ef2ff, 11.5, 1.6, 0.9);
      }
      if (lStep.shipHullDamage > 0) {
        applyShipDamage(this.ship, lStep.shipHullDamage);
        this.audio.playWoodSplinter();
        this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.5);
        this.pushDamageFeedback(lStep.shipHullDamage, 'Leviathan Tentacle Surge!', true, true);
      }
    }

    // 5. Sync 3D V10 rigs (zero runtime mesh creation)
    syncLeviathanBossRig(this.leviathanRig, this.leviathanBoss, this.elapsed);
    syncHarborFestivalRig(this.harborFestivalRig, lw.activeFestivalId, this.elapsed);
    syncWorldEventBeaconPool(this.worldEventBeacons, lw.activeEvents, this.elapsed);
  }

  private hitLeviathanBoss(rawDamage: number, hitX: number, hitY: number, hitZ: number): void {
    const combatSpec = COMBAT_SPECIALIZATIONS[this.progression.endgame.combatSpecialization] ?? COMBAT_SPECIALIZATIONS.cutlass;
    const boostedDmg =
      this.leviathanBoss.weakPointExposed && combatSpec.cannonWeakPointBonus > 0
        ? Math.round(rawDamage * (1 + combatSpec.cannonWeakPointBonus))
        : rawDamage;
    const res = damageLeviathanBoss(this.leviathanBoss, boostedDmg);
    if (res.dealt <= 0) return;

    progressLegendsTrialObjective(this.progression, 'trial_hunt_legends', 'engage_apex_boss', this.elapsed);
    this.audio.playExplosion();
    this.simHitstop = 0.04;
    this.cameraTrauma = Math.min(1, this.cameraTrauma + (res.weakPointBonus ? 0.48 : 0.3));
    this.spawnBurst(
      hitX,
      hitY,
      hitZ,
      res.weakPointBonus ? 26 : 16,
      res.weakPointBonus ? 0xffbe0b : 0x38e8d6,
      9.4,
      1.35,
      0.8,
    );
    this.pushDamageFeedback(
      res.dealt,
      res.weakPointBonus ? 'Leviathan Weak Point (1.6×)!' : 'The Leviathan',
      res.weakPointBonus,
      false,
    );

    if (res.enteredFrenzy) {
      this.audio.playLeviathanRoar();
      this.notify('The Leviathan Enters Phase 4: Abyssal Frenzy!', 'All tentacles raised — fire broadsides!', 'danger');
    }

    if (res.defeatedNow) {
      this.progression.livingWorld.bossDefeats.leviathan += 1;
      const durSec = this.leviathanEncounterStartSec > 0 ? this.elapsed - this.leviathanEncounterStartSec : 95;
      this.leviathanEncounterStartSec = 0;
      const bossRec = recordBossVictory(
        this.progression,
        'leviathan',
        durSec,
        this.ship.hull / Math.max(1, this.ship.maxHull),
      );
      advanceQuestProgress(this.progression, 'quest_legend_black_tide', 1);
      const tRes = progressLegendsTrialObjective(this.progression, 'trial_hunt_legends', 'slay_apex_boss', this.elapsed);
      if (tRes.completedTrialNow) {
        this.notify(
          `Legends Trial Complete (${tRes.tierEarned})!`,
          `The Hunt of Legends cleared! +${tRes.rewardGold}g · +${tRes.rewardXp} XP`,
          'quest',
        );
      }
      if (bossRec.bonusGold > 0) {
        this.notify(
          `Mythic Tide Victory (Grade ${bossRec.grade})!`,
          `The Leviathan slain in Challenge Mode! +${bossRec.bonusGold}g`,
          'quest',
        );
      }
      const krakenEv = this.progression.livingWorld.activeEvents.find(
        (e) => e.kind === 'kraken_attack' && !e.completed,
      );
      if (krakenEv) {
        advanceAndClaimWorldEvent(this.progression, krakenEv.instanceId, 1);
        const lvl = awardXp(this.progression, 0);
        if (lvl.leveledUp) {
          this.notify('Rank Up!', `Promoted to Level ${lvl.newLevel}: ${lvl.newTitle}`, 'gold');
        }
      } else {
        this.progression.gold += 850;
        const lvl = awardXp(this.progression, 580);
        if (lvl.leveledUp) {
          this.notify('Rank Up!', `Promoted to Level ${lvl.newLevel}: ${lvl.newTitle}`, 'gold');
        }
      }
      this.audio.playTreasureFanfare();
      this.spawnBurst(this.leviathanBoss.x, 3.0, this.leviathanBoss.z, 38, 0xffd166, 12.0, 2.0, 1.2);
      this.notify(
        'World Boss Vanquished: The Leviathan!',
        '+850 Gold, +580 XP & Leviathan Trophy logged in Living Ocean [U]!',
        'gold',
      );
      this.saveProgress();
    }
    this.emitHudSnapshot();
  }

  private completeLivingWorldEventInteraction(instanceId: string): void {
    const ev = this.progression.livingWorld.activeEvents.find((e) => e.instanceId === instanceId);
    if (!ev) return;

    const res = advanceAndClaimWorldEvent(this.progression, instanceId, 1);
    if (!res.completedNow) return;

    if (ev.factionId) {
      adjustFactionReputation(this.progression, ev.factionId, 12, `Completed ${ev.title}`);
    }
    if (ev.kind === 'lost_treasure_expedition' || ev.kind === 'abandoned_ship_discovery') {
      collectTreasure(this.progression, 'gold_chest', `lw_${ev.instanceId}`);
    }
    if (ev.kind === 'volcanic_eruption') {
      this.progression.frontier.volcanicMineralsHarvested += 1;
    }

    // Advance active regional Faction Conflict when resolving a world event
    const warRes = progressActiveFactionWar(this.progression, 1);
    advanceRepeatableProgress(this.progression, 'daily_horizon_run', 1);
    advanceRepeatableProgress(this.progression, 'weekly_meridian_expedition', 1);
    const lvl = awardXp(this.progression, 0);

    this.audio.playTreasureFanfare();
    this.spawnBurst(ev.x, 3.2, ev.z, 26, 0xffd86b, 8.2, 1.2, 0.95);
    this.notify(
      `World Event Complete: ${ev.title}!`,
      `+${res.rewardGold} Gold & +${res.rewardXp} XP logged in Event Journal [U].`,
      'gold',
    );
    if (warRes.resolvedNow) {
      this.notify(
        `Faction Conflict Resolved: ${warRes.warName}!`,
        `+${warRes.rewardGold} Gold & +${warRes.rewardXp} XP earned!`,
        'quest',
      );
    }
    if (lvl.leveledUp) {
      this.notify('Rank Up!', `Promoted to Level ${lvl.newLevel}: ${lvl.newTitle}`, 'gold');
    }
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public trackLivingWorldEvent(instanceId: string | null): void {
    this.progression.livingWorld.trackedEventId = instanceId;
    this.audio.playUiClick();
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public participateFestivalAction(): void {
    const res = participateInHarborFestival(this.progression, 1);
    if (res.completedNow) {
      const lvl = awardXp(this.progression, 0);
      this.audio.playFestivalFanfare();
      const festId = this.progression.livingWorld.activeFestivalId;
      if (festId === 'golden_harbor') {
        adjustFactionReputation(this.progression, 'golden_trade', 10, res.festivalName);
      } else if (festId === 'pirate_gathering') {
        adjustFactionReputation(this.progression, 'free_sailors', 10, res.festivalName);
      } else if (festId === 'naval_commemoration') {
        adjustFactionReputation(this.progression, 'royal_navy', 10, res.festivalName);
      } else if (festId === 'treasure_fair') {
        adjustFactionReputation(this.progression, 'abyssal_order', 10, res.festivalName);
      }
      this.spawnBurst(
        FESTIVAL_PAVILION_POS.x,
        FESTIVAL_PAVILION_POS.y + 2.4,
        FESTIVAL_PAVILION_POS.z,
        24,
        0xffd166,
        6.2,
        1.1,
        0.95,
      );
      this.notify(res.festivalName, res.message, 'gold');
      if (lvl.leveledUp) {
        this.notify('Rank Up!', `Promoted to Level ${lvl.newLevel}: ${lvl.newTitle}`, 'gold');
      }
      this.saveProgress();
    } else {
      this.notify(res.festivalName, res.message, 'info');
    }
    this.emitHudSnapshot();
  }

  public claimLivingWorldChallengeAction(challengeId: LongTermChallengeId): void {
    const res = claimLongTermChallenge(this.progression, challengeId);
    if (res.claimed) {
      const lvl = awardXp(this.progression, 0);
      this.audio.playTreasureFanfare();
      this.notify('Long-Term Challenge Claimed!', res.message, 'gold');
      if (lvl.leveledUp) {
        this.notify('Rank Up!', `Promoted to Level ${lvl.newLevel}: ${lvl.newTitle}`, 'gold');
      }
      this.saveProgress();
    } else {
      this.notify('Challenge In Progress', res.message, 'info');
    }
    this.emitHudSnapshot();
  }

  public summonLeviathanEncounter(): void {
    const bossEntry = WORLD_BOSSES[0];
    activateLeviathanBoss(this.leviathanBoss, bossEntry.spawnX, bossEntry.spawnZ);
    syncLeviathanBossRig(this.leviathanRig, this.leviathanBoss, this.elapsed);
    this.audio.playLeviathanRoar();
    this.notify(
      'The Leviathan Surfaced!',
      `Sail toward (${bossEntry.spawnX}, ${bossEntry.spawnZ}) northeast of Tortuga to battle all 4 phases!`,
      'danger',
    );
    this.emitHudSnapshot();
  }

  /* ==================== V11 FAR MERIDIAN & V12 ENDGAME SIMULATION & ACTIONS ==================== */

  private updateMeridianAndEndgame(dt: number): void {
    syncRepeatableCycles(this.progression);

    // Visual-only ship lantern tint synced from customization
    const lanternSpec = SHIP_LANTERN_STYLES[this.progression.meridian.shipCustom.lanternStyle];
    if (lanternSpec && this.shipRig?.sternLampMat) {
      this.shipRig.sternLampMat.emissive.setHex(lanternSpec.emissiveHex);
    }

    // Track underwater dives for Trials
    if (this.isDiving && this.progression.endgame.activeTrialId === 'trial_abyssal_descent') {
      progressLegendsTrialObjective(this.progression, 'trial_abyssal_descent', 'dive_sunken', this.elapsed);
    }

    // Only evaluate Far Meridian extreme hazards & frontier discoveries when near or inside Far Meridian (Z > 540)
    if (this.playerZ < 540 && this.ship.z < 540) {
      this.activeMeridianHazard = null;
      this.activeWeatherWarning = null;
      return;
    }

    const eqBonus = getShipEquipmentBonuses(this.progression);
    const shipSpec =
      SHIP_SPECIALIZATIONS[this.progression.endgame.shipSpecialization] ?? SHIP_SPECIALIZATIONS.balanced;
    const hazardReduction = Math.min(
      0.65,
      eqBonus.iceDamageReduction + (shipSpec.id === 'expedition' ? 0.2 : 0),
    );

    const hz = evaluateExtremeOceanHazards(
      this.ship.x,
      this.ship.z,
      eqBonus.hasWeatherInstrument,
      hazardReduction,
    );
    this.activeMeridianHazard = hz.activeHazard;
    this.activeWeatherWarning = hz.weatherWarning;

    if (this.aboardShip && !this.ship.anchorDropped) {
      this.ship.x += hz.driftX * dt;
      this.ship.z += hz.driftZ * dt;

      if (hz.hullDamagePerSec > 0) {
        this.meridianHazardDamageAccum += hz.hullDamagePerSec * dt;
        if (this.meridianHazardDamageAccum >= 2) {
          const dmg = Math.floor(this.meridianHazardDamageAccum);
          this.meridianHazardDamageAccum -= dmg;
          applyShipDamage(this.ship, dmg);
          this.pushDamageFeedback(dmg, hz.activeHazard?.name ?? 'Extreme Sea Hazard', false, true);
        }
      }

      // Iceberg collision resolution along Frostbound Coast
      const iceHit = resolveIcebergCollision(this.ship.x, this.ship.z, this.ship.speed, hazardReduction);
      if (iceHit.hit) {
        this.ship.x += iceHit.pushX;
        this.ship.z += iceHit.pushZ;
        this.ship.speed *= 0.45;
        applyShipDamage(this.ship, iceHit.damage);
        this.audio.playWoodSplinter();
        this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.35);
        this.pushDamageFeedback(iceHit.damage, 'Drift Iceberg Impact!', true, true);
      }
    }

    // Progress Storm of the Century trial if navigating squalls/maelstrom
    if (this.progression.endgame.activeTrialId === 'trial_storm_century' && hz.activeHazard) {
      if (hz.activeHazard.kind === 'lightning_storm') {
        progressLegendsTrialObjective(this.progression, 'trial_storm_century', 'enter_squall', this.elapsed);
      } else if (hz.activeHazard.kind === 'maelstrom') {
        const tRes = progressLegendsTrialObjective(
          this.progression,
          'trial_storm_century',
          'clear_maelstrom',
          this.elapsed,
        );
        if (tRes.completedTrialNow) {
          this.notify(
            `Legends Trial Complete (${tRes.tierEarned})!`,
            `Storm of the Century cleared! +${tRes.rewardGold}g · +${tRes.rewardXp} XP`,
            'quest',
          );
          this.saveProgress();
        }
      }
    }

    // Auto-discover Far Meridian landmarks & uncharted discoveries
    for (const d of MERIDIAN_DISCOVERIES) {
      if (this.progression.meridian.discoveredMeridianZones.includes(d.id)) continue;
      if (Math.hypot(this.playerX - d.x, this.playerZ - d.z) <= d.revealRadius) {
        const res = discoverMeridianZone(this.progression, d.id);
        if (res.newlyDiscovered && res.entry) {
          awardXp(this.progression, 0);
          unlockAchievement(this.progression, 'far_meridian_pioneer');
          advanceRepeatableProgress(this.progression, 'daily_horizon_run', 1);
          advanceRepeatableProgress(this.progression, 'weekly_meridian_expedition', 1);
          advanceQuestProgress(this.progression, 'quest_beyond_known_map', 1);
          advanceQuestProgress(this.progression, 'quest_legend_endless_horizon', 1);
          if (d.id === 'disc_new_haven') completeExpeditionObjective(this.progression, 'exp_frontier_survey', 'reach_new_haven');
          if (d.id === 'disc_stormglass_island') completeExpeditionObjective(this.progression, 'exp_frontier_survey', 'chart_stormglass');
          if (d.id === 'disc_frostbound_coast') completeExpeditionObjective(this.progression, 'exp_frontier_survey', 'chart_frostbound');
          if (d.id === 'disc_frozen_borealis') completeExpeditionObjective(this.progression, 'exp_lost_fleet', 'locate_borealis');
          if (d.id === 'disc_sunken_frontier') completeExpeditionObjective(this.progression, 'exp_deep_sea_frontier', 'arrive_sunken_frontier');
          if (d.id === 'disc_last_horizon') completeExpeditionObjective(this.progression, 'exp_legendary_treasure', 'reach_last_horizon');
          this.audio.playTreasureFanfare();
          this.notify(
            `Far Meridian Charted: ${res.entry.name}!`,
            `+${res.rewardGold} Gold · +${res.rewardXp} XP`,
            'discovery',
          );
          if (d.id === 'disc_new_haven' || d.id === 'disc_stormglass_island') {
            advanceNewHorizonObjective(this.progression, 'horizon_forgotten_lighthouse', 'reach_beacon_waters', 1);
          }
          advanceNewHorizonObjective(this.progression, 'horizon_mysterious_cartographer', 'chart_landmarks', 1);
          this.saveProgress();
          this.emitHudSnapshot();
        }
      }
    }

    // Observe nearby marine wildlife species
    for (const spId of MARINE_SPECIES_ORDER) {
      if (this.progression.meridian.observedWildlife.includes(spId)) continue;
      const sp = MARINE_SPECIES_CATALOG[spId];
      if (Math.hypot(this.playerX - sp.homeX, this.playerZ - sp.homeZ) <= 72) {
        const obs = observeMarineSpecies(this.progression, spId);
        if (obs.newlyObserved) {
          awardXp(this.progression, 0);
          this.notify(`Marine Wildlife Logged: ${obs.name}`, `+${obs.rewardXp} XP · ${sp.behavior}`, 'discovery');
          this.saveProgress();
          this.emitHudSnapshot();
        }
      }
    }
  }

  private buildMeridianHudSummary(): MeridianHudSummary {
    const m = this.progression.meridian;
    const eq = getShipEquipmentBonuses(this.progression);
    const activeExpId = m.activeExpeditionId;
    const activeExpSpec = activeExpId ? EXPEDITION_CATALOG[activeExpId] : null;
    const activeExpProg = activeExpId ? m.expeditions[activeExpId] : null;
    const doneObj = activeExpProg ? activeExpProg.objectives.filter((o) => o.completed).length : 0;
    const totalObj = activeExpProg ? activeExpProg.objectives.length : 0;

    let compassLandmark: MeridianHudSummary['compassLandmark'] = null;
    if (eq.hasAdvancedCompass) {
      let bestD = Infinity;
      for (const d of MERIDIAN_DISCOVERIES) {
        if (m.discoveredMeridianZones.includes(d.id)) continue;
        const dist = Math.hypot(d.x - this.playerX, d.z - this.playerZ);
        if (dist < bestD) {
          bestD = dist;
          compassLandmark = {
            label: d.name,
            distance: Math.round(dist),
            bearing: Math.atan2(d.x - this.playerX, d.z - this.playerZ),
          };
        }
      }
    }

    let sonarPing: MeridianHudSummary['sonarPing'] = null;
    if (eq.hasExplorationSonar) {
      let bestD = 180 + eq.sonarRangeBonus;
      for (const d of MERIDIAN_DISCOVERIES) {
        if (d.kind !== 'underwater' && d.kind !== 'shipwreck') continue;
        const dist = Math.hypot(d.x - this.playerX, d.z - this.playerZ);
        if (dist < bestD) {
          bestD = dist;
          sonarPing = {
            label: d.name,
            distance: Math.round(dist),
            bearing: Math.atan2(d.x - this.playerX, d.z - this.playerZ),
          };
        }
      }
    }

    const lowSupplies = m.supplies.food <= 1 || m.supplies.water <= 1;

    return {
      inFarMeridian: this.playerZ >= 650,
      activeExpeditionId: activeExpId,
      activeExpeditionTitle: activeExpSpec?.title ?? null,
      activeExpeditionTarget: activeExpSpec
        ? { x: activeExpSpec.destX, z: activeExpSpec.destZ, label: activeExpSpec.destinationName }
        : null,
      activeExpeditionProgressText: activeExpSpec ? `${doneObj}/${totalObj} Objectives` : null,
      activeHazard: this.activeMeridianHazard,
      weatherWarning: this.activeWeatherWarning,
      sonarPing,
      compassLandmark,
      supplies: { ...m.supplies },
      lowSupplies,
      shipNameplate: m.shipCustom.shipNameplate,
      equippedEquipmentCount: m.equippedEquipment.length,
      maxEquipmentSlots: getShipEquipmentSlotLimit(this.progression.upgrades.shipClass),
      discoveredCount: m.discoveredMeridianZones.length,
      totalDiscoveries: MERIDIAN_DISCOVERIES.length,
      wildlifeObservedCount: m.observedWildlife.length,
      totalWildlife: MARINE_SPECIES_ORDER.length,
      expeditionsCompleted: Object.values(m.expeditions).filter((e) => e.completed).length,
      wardenPos: {
        x: Math.round(this.meridianWarden.x),
        z: Math.round(this.meridianWarden.z),
        active: this.meridianWarden.active,
        alive: this.meridianWarden.alive,
        hp: Math.round(this.meridianWarden.hp),
        maxHp: this.meridianWarden.maxHp,
        phase: this.meridianWarden.phase,
      },
    };
  }

  public claimMasteryRankAction(pathId: MasteryPathId, rank: number): void {
    const res = claimMasteryRankReward(this.progression, pathId, rank);
    if (res.claimed) {
      const lvl = awardXp(this.progression, 0);
      this.audio.playTreasureFanfare();
      this.notify('Captain Mastery Claimed!', res.message, 'gold');
      if (lvl.leveledUp) {
        this.notify('Rank Up!', `Promoted to Level ${lvl.newLevel}: ${lvl.newTitle}`, 'gold');
      }
      this.saveProgress();
    } else {
      this.notify('Captain Mastery', res.message, 'info');
    }
    this.emitHudSnapshot();
  }

  public startLegendsTrialAction(trialId: LegendsTrialId): void {
    const res = startLegendsTrial(this.progression, trialId, this.elapsed);
    if (res.ok) {
      this.audio.playTreasureFanfare();
      this.notify('Legends Trial Active!', res.message, 'quest');
      this.saveProgress();
    } else {
      this.notify('Trial Locked', res.message, 'danger');
    }
    this.emitHudSnapshot();
  }

  public setShipSpecializationAction(specId: ShipSpecializationId): void {
    const res = setShipSpecialization(this.progression, specId);
    if (res.ok) {
      const stats = getUpgradeStats(this.progression.upgrades, this.progression);
      this.ship.maxHull = stats.maxHull;
      this.ship.hull = Math.min(this.ship.hull, stats.maxHull);
      this.audio.playUiClick();
      this.notify('Ship Specialization Updated', res.message, 'gold');
      this.saveProgress();
    }
    this.emitHudSnapshot();
  }

  public setCombatSpecializationAction(specId: CombatSpecializationId): void {
    const res = setCombatSpecialization(this.progression, specId);
    if (res.ok) {
      this.audio.playUiClick();
      this.notify('Combat Mastery Switched', res.message, 'gold');
      this.saveProgress();
    }
    this.emitHudSnapshot();
  }

  public toggleBossChallengeModeAction(bossId: BossChallengeId): void {
    const res = toggleBossChallengeMode(this.progression, bossId);
    this.audio.playUiClick();
    this.notify(res.enabled ? 'Mythic Tide Armed!' : 'Standard Boss Mode', res.message, res.enabled ? 'danger' : 'info');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public claimRepeatableActivityAction(activityId: RepeatableActivityId): void {
    const res = claimRepeatableReward(this.progression, activityId);
    if (res.claimed) {
      const lvl = awardXp(this.progression, 0);
      this.audio.playTreasureFanfare();
      this.notify('Voyage Contract Claimed!', res.message, 'gold');
      if (lvl.leveledUp) {
        this.notify('Rank Up!', `Promoted to Level ${lvl.newLevel}: ${lvl.newTitle}`, 'gold');
      }
      this.saveProgress();
    } else {
      this.notify('Contract In Progress', res.message, 'info');
    }
    this.emitHudSnapshot();
  }

  public equipCaptainTitleAction(titleId: CaptainTitleId): void {
    const res = equipCaptainTitle(this.progression, titleId);
    if (res.ok) {
      this.audio.playUiClick();
      this.notify('Captain Title Equipped', res.message, 'gold');
      this.saveProgress();
    } else {
      this.notify('Title Locked', res.message, 'info');
    }
    this.emitHudSnapshot();
  }

  public dismissRecommendationAction(recId: string): void {
    if (!this.progression.endgame.dismissedRecommendationIds.includes(recId)) {
      this.progression.endgame.dismissedRecommendationIds.push(recId);
      this.saveProgress();
      this.emitHudSnapshot();
    }
  }

  public restoreDismissedRecommendationsAction(): void {
    if (this.progression.endgame.dismissedRecommendationIds.length > 0) {
      this.progression.endgame.dismissedRecommendationIds = [];
      this.audio.playUiClick();
      this.notify('Recommendations Restored', 'All tailored Captain next-step tips are visible again.', 'info');
      this.saveProgress();
      this.emitHudSnapshot();
    }
  }

  public startNewHorizonAction(horizonId: NewHorizonId): void {
    const res = startNewHorizonActivity(this.progression, horizonId);
    if (res.ok) {
      this.audio.playTreasureFanfare();
      this.notify('New Horizons Chartered!', res.message, 'quest');
      this.saveProgress();
    } else {
      this.notify('New Horizons Notice', res.message, 'info');
    }
    this.emitHudSnapshot();
  }

  public claimNewHorizonAction(horizonId: NewHorizonId): void {
    const res = claimNewHorizonReward(this.progression, horizonId);
    if (res.claimed) {
      const lvl = awardXp(this.progression, 0);
      evaluateCaptainTitleUnlocks(this.progression);
      this.audio.playTreasureFanfare();
      this.notify('New Horizons Completed!', res.message, 'gold');
      if (lvl.leveledUp) {
        this.notify('Rank Up!', `Promoted to Level ${lvl.newLevel}: ${lvl.newTitle}`, 'gold');
      }
      this.saveProgress();
    } else {
      this.notify('New Horizons Notice', res.message, 'info');
    }
    this.emitHudSnapshot();
  }

  public buyExpeditionSupplyAction(supplyId: ExpeditionSupplyId): void {
    const res = buyExpeditionSupply(this.progression, supplyId);
    if (res.ok) {
      this.audio.playCoinClink();
      this.notify('Expedition Locker Restocked', res.message, 'gold');
      this.saveProgress();
    } else {
      this.notify('Supply Locker', res.message, 'danger');
    }
    this.emitHudSnapshot();
  }

  public useExpeditionSupplyAction(supplyId: ExpeditionSupplyId): void {
    const res = consumeExpeditionSupply(this.progression, supplyId, 1);
    if (!res.ok) {
      this.notify('Out of Supply', res.message, 'danger');
      return;
    }
    if (supplyId === 'repairKits') {
      this.ship.hull = Math.min(this.ship.maxHull, this.ship.hull + 35);
    } else if (supplyId === 'medicalKits') {
      this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 60);
    } else if (supplyId === 'divingCanisters') {
      const divingStats = getDivingStats(this.progression.frontier.ownedDivingGear);
      this.playerOxygen = divingStats.maxOxygen;
      this.oxygenLow = false;
    }
    this.audio.playUiClick();
    this.notify('Supply Used', res.message, 'info');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public startExpeditionAction(expeditionId: ExpeditionId): void {
    const res = startExpedition(this.progression, expeditionId);
    if (res.ok) {
      this.audio.playTreasureFanfare();
      this.notify('Expedition Chartered', res.supplyWarning ?? res.message, 'quest');
      this.saveProgress();
    } else {
      this.notify('Expedition Notice', res.message, 'info');
    }
    this.emitHudSnapshot();
  }

  public buyOrToggleShipEquipmentAction(equipmentId: ShipEquipmentId): void {
    const res = buyOrToggleShipEquipment(this.progression, equipmentId);
    if (res.ok) {
      const stats = getUpgradeStats(this.progression.upgrades, this.progression);
      this.ship.maxHull = stats.maxHull;
      this.ship.hull = Math.min(this.ship.hull, stats.maxHull);
      this.audio.playCoinClink();
      this.notify('Ship Equipment', res.message, 'gold');
      this.saveProgress();
    } else {
      this.notify('Ship Equipment', res.message, 'danger');
    }
    this.emitHudSnapshot();
  }

  public updateShipCustomizationAction(patch: {
    shipNameplate?: string;
    lanternStyle?: ShipLanternStyle;
    wakeStyle?: ShipWakeStyle;
  }): void {
    const custom = this.progression.meridian.shipCustom;
    if (typeof patch.shipNameplate === 'string' && patch.shipNameplate.trim().length > 0) {
      custom.shipNameplate = patch.shipNameplate.trim().slice(0, 28);
    }
    if (patch.lanternStyle && patch.lanternStyle in SHIP_LANTERN_STYLES) {
      custom.lanternStyle = patch.lanternStyle;
    }
    if (patch.wakeStyle) {
      custom.wakeStyle = patch.wakeStyle;
    }
    this.audio.playUiClick();
    this.notify('Visual Style Updated', `Vessel "${custom.shipNameplate}" updated (Visual Only).`, 'info');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public unlockMeridianRumorAction(rumorId: MeridianRumorId): void {
    const res = unlockMeridianRumor(this.progression, rumorId);
    if (res.ok) {
      this.audio.playLogbookPage();
      this.notify('Far Meridian Rumor Acquired', res.message, 'discovery');
      this.saveProgress();
    } else {
      this.notify('Archive Notice', res.message, 'info');
    }
    this.emitHudSnapshot();
  }

  public activateStormglassLighthouseAction(): void {
    const res = activateStormglassLighthouse(this.progression);
    if (res.activatedNow) {
      unlockAchievement(this.progression, 'lighthouse_rekindled');
      completeExpeditionObjective(this.progression, 'exp_ancient_navigation', 'relight_lighthouse');
      progressLegendsTrialObjective(this.progression, 'trial_storm_century', 'relight_or_survey_beacon', this.elapsed);
      advanceNewHorizonObjective(this.progression, 'horizon_forgotten_lighthouse', 'reach_beacon_waters', 1);
      advanceNewHorizonObjective(this.progression, 'horizon_forgotten_lighthouse', 'rekindle_beacon', 1);
      evaluateCaptainTitleUnlocks(this.progression);
      this.audio.playTreasureFanfare();
      this.notify(
        'Stormglass Lighthouse Rekindled!',
        `+${res.rewardGold} Gold · +${res.rewardXp} XP · Northern sea lanes illuminated!`,
        'quest',
      );
      this.saveProgress();
    }
    this.emitHudSnapshot();
  }

  public rotateObservatoryRingAction(ring: 'solarRing' | 'tidalRing' | 'polarRing'): void {
    const res = rotateObservatoryRing(this.progression, ring);
    this.audio.playUiClick();
    if (res.solvedNow) {
      unlockAchievement(this.progression, 'observatory_master');
      completeExpeditionObjective(this.progression, 'exp_legendary_treasure', 'solve_observatory');
      progressLegendsTrialObjective(this.progression, 'trial_golden_fortress', 'solve_ruin_puzzle', this.elapsed);
      evaluateCaptainTitleUnlocks(this.progression);
      this.audio.playTreasureFanfare();
      this.notify(
        'Celestial Observatory Aligned (2-1-3)!',
        `+${res.rewardGold} Gold · +${res.rewardXp} XP · First Dynasty Vault Unlocked!`,
        'quest',
      );
    }
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public replayTutorialHintsAction(): void {
    this.progression.tutorialStep = 0;
    this.onboardingHarborDistWalked = 0;
    this.onboardingCaptainRenamed = false;
    this.onboardingTalkedToNpc = false;
    this.onboardingSoldOrUpgraded = false;
    this.progression.endgame.dismissedRecommendationIds = [];
    this.audio.playUiClick();
    this.notify('Your First Voyage Restarted', 'All 8 guided onboarding steps and Captain recommendations restored.', 'info');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  /* ==================== V13 THE GREAT NAVAL AGE: FLEET WARFARE, FORTRESSES & CONQUEST ==================== */

  private initFleetAndFortresses(): void {
    this.fortressRigs = {
      fort_ashen_bastion: buildCoastalFortressRig(this.textures, this.progression.fleet.fortresses.fort_ashen_bastion),
      fort_iron_shoal: buildCoastalFortressRig(this.textures, this.progression.fleet.fortresses.fort_iron_shoal),
      fort_crown_redoubt: buildCoastalFortressRig(this.textures, this.progression.fleet.fortresses.fort_crown_redoubt),
    };
    for (const fId of FORTRESS_ORDER) {
      const fort = this.progression.fleet.fortresses[fId];
      this.scene.add(this.fortressRigs[fId].root);
      syncCoastalFortressRig(this.fortressRigs[fId], fort, isFortressLandingAvailable(fort), 0);
    }
    this.syncAlliedFleetRigs();
  }

  private syncAlliedFleetRigs(): void {
    const deployedShips = this.progression.fleet.ships.filter((s) => s.deployed && !s.sunk);
    const deployedIds = new Set(deployedShips.map((s) => s.id));

    for (const [id, entry] of this.alliedFleetRuntime.entries()) {
      if (!deployedIds.has(id)) {
        this.scene.remove(entry.rig.root);
        this.alliedFleetRuntime.delete(id);
      }
    }

    deployedShips.forEach((ship, idx) => {
      if (!this.alliedFleetRuntime.has(ship.id)) {
        const rig = buildFleetVesselRig(this.textures, ship, false);
        const slot = computeFormationSlotPosition(
          this.progression.fleet.activeFormation,
          this.ship.x,
          this.ship.z,
          this.ship.heading,
          idx,
          deployedShips.length,
        );
        const safe = avoidIslandShoals(slot.x, slot.z, 12);
        rig.root.position.set(safe.x, 0, safe.z);
        rig.root.rotation.y = this.ship.heading;
        this.scene.add(rig.root);
        this.alliedFleetRuntime.set(ship.id, {
          shipId: ship.id,
          rig,
          x: safe.x,
          z: safe.z,
          heading: this.ship.heading,
          speed: 0,
          aiAccum: 0,
          fireCooldown: 1.2 + idx * 0.4,
          targetHeading: this.ship.heading,
          targetSpeed: 0,
        });
      }
    });
  }

  private clearActiveFleetBattleMeshes(): void {
    for (const e of this.battleEnemyShips) {
      this.scene.remove(e.rig.root);
    }
    this.battleEnemyShips = [];
    for (const c of this.battleConvoyShips) {
      this.scene.remove(c.rig.root);
    }
    this.battleConvoyShips = [];
  }

  private spawnNavalBattleEncounter(opts: {
    id: string;
    title: string;
    subtitle: string;
    objectiveKind: BattleObjectiveKind;
    factionId: FactionId;
    centerX: number;
    centerZ: number;
    missionId?: WarCampaignMissionId;
    blockadeId?: string;
    fortressId?: FortressId;
    enemies: Array<{
      name: string;
      role: FleetShipRole;
      personality: CommanderPersonalityId;
      isFlagship?: boolean;
      capturable?: boolean;
      hpBonus?: number;
    }>;
    convoyCount?: number;
    convoyDest?: { x: number; z: number };
  }): void {
    this.clearActiveFleetBattleMeshes();

    const maxEnemies = opts.enemies.slice(0, 4);
    maxEnemies.forEach((spec, idx) => {
      const roleSpec = FLEET_ROLE_SPECS[spec.role];
      const angle = (idx / Math.max(1, maxEnemies.length)) * Math.PI * 2 + 0.5;
      const dist = 34 + idx * 14;
      const safe = avoidIslandShoals(opts.centerX + Math.cos(angle) * dist, opts.centerZ + Math.sin(angle) * dist, 14);
      const enemyHullHex =
        opts.factionId === 'abyssal_order'
          ? 0x1a1524
          : opts.factionId === 'royal_navy'
            ? 0x1e2c44
            : 0x3b241c;
      const enemySailHex =
        opts.factionId === 'abyssal_order'
          ? 0x99f6e4
          : opts.factionId === 'royal_navy'
            ? 0xe2e8f0
            : 0xfde68a;
      const enemyTrimHex =
        opts.factionId === 'abyssal_order'
          ? 0xa855f7
          : opts.factionId === 'royal_navy'
            ? 0xef4444
            : 0xf59e0b;
      const rig = buildFleetVesselRig(
        this.textures,
        {
          role: spec.role,
          legendaryId: undefined,
          hullColorHex: enemyHullHex,
          sailColorHex: enemySailHex,
          trimColorHex: enemyTrimHex,
          isFlagship: Boolean(spec.isFlagship),
        },
        true,
      );
      rig.root.position.set(safe.x, 0, safe.z);
      this.scene.add(rig.root);
      const maxHp = Math.round(roleSpec.maxHull + (spec.hpBonus ?? 0));
      this.battleEnemyShips.push({
        id: `${opts.id}_enemy_${idx}`,
        name: spec.name,
        role: spec.role,
        personality: spec.personality,
        factionId: opts.factionId,
        isFlagship: Boolean(spec.isFlagship),
        capturable: Boolean(spec.capturable),
        disabled: false,
        captured: false,
        hp: maxHp,
        maxHp,
        speed: roleSpec.speed,
        firepower: roleSpec.firepower,
        cannonRange: roleSpec.cannonRange,
        reloadSec: roleSpec.reloadSec + 0.4,
        x: safe.x,
        z: safe.z,
        heading: Math.atan2(this.ship.x - safe.x, this.ship.z - safe.z),
        aiAccum: 0,
        fireCooldown: 2.0 + idx * 0.6,
        targetHeading: 0,
        targetSpeed: roleSpec.speed * 0.6,
        alive: true,
        rig,
      });
    });

    const convoyCount = Math.min(2, opts.convoyCount ?? 0);
    for (let i = 0; i < convoyCount; i++) {
      const safe = avoidIslandShoals(opts.centerX - 36 - i * 20, opts.centerZ - 18 + i * 16, 12);
      const supplySpec = FLEET_ROLE_SPECS.supply_ship;
      const rig = buildFleetVesselRig(
        this.textures,
        {
          role: 'supply_ship',
          legendaryId: undefined,
          hullColorHex: supplySpec.hullColorHex,
          sailColorHex: 0xfef3c7,
          trimColorHex: 0xfbbf24,
          isFlagship: false,
        },
        false,
      );
      rig.root.position.set(safe.x, 0, safe.z);
      this.scene.add(rig.root);
      this.battleConvoyShips.push({
        id: `${opts.id}_convoy_${i}`,
        name: i === 0 ? 'Guild Merchant Aurelia' : 'Guild Merchant Dawnstar',
        hp: 195,
        maxHp: 195,
        x: safe.x,
        z: safe.z,
        destX: opts.convoyDest?.x ?? 0,
        destZ: opts.convoyDest?.z ?? 0,
        heading: Math.atan2((opts.convoyDest?.x ?? 0) - safe.x, (opts.convoyDest?.z ?? 0) - safe.z),
        speed: 9.5,
        alive: true,
        arrived: false,
        rig,
      });
    }

    const totalTargets =
      opts.objectiveKind === 'destroy_flagship' || opts.objectiveKind === 'ship_capture'
        ? 1
        : opts.objectiveKind === 'protect_convoy'
          ? Math.max(1, convoyCount)
          : Math.max(1, maxEnemies.length);

    this.activeFleetBattle = {
      id: opts.id,
      title: opts.title,
      subtitle: opts.subtitle,
      objectiveKind: opts.objectiveKind,
      factionId: opts.factionId,
      centerX: opts.centerX,
      centerZ: opts.centerZ,
      missionId: opts.missionId,
      blockadeId: opts.blockadeId,
      fortressId: opts.fortressId,
      totalTargets,
      completedTargets: 0,
      active: true,
    };
    this.fleetCompassTarget = { x: opts.centerX, z: opts.centerZ, label: opts.title };
    this.progression.fleet.selectedTargetId = this.battleEnemyShips[0]?.id ?? opts.fortressId ?? null;
  }

  private resolvePrimaryFleetTarget(): { id: string; x: number; z: number } | null {
    const sel = this.progression.fleet.selectedTargetId;
    if (sel) {
      const bEnemy = this.battleEnemyShips.find((e) => e.id === sel && e.alive && !e.disabled);
      if (bEnemy) return { id: bEnemy.id, x: bEnemy.x, z: bEnemy.z };
      const v4Enemy = this.warships.find((w) => w.state.id === sel && w.state.alive);
      if (v4Enemy) return { id: v4Enemy.state.id, x: v4Enemy.state.x, z: v4Enemy.state.z };
      if (sel in this.progression.fleet.fortresses) {
        const fort = this.progression.fleet.fortresses[sel as FortressId];
        if (fort && fort.controllingFaction !== 'free_sailors') {
          return { id: fort.id, x: fort.x, z: fort.z };
        }
      }
    }

    // Auto-select nearest live battle enemy within 260m, then nearest V4 warship within 200m
    let best: { id: string; x: number; z: number; d: number } | null = null;
    for (const e of this.battleEnemyShips) {
      if (!e.alive || e.disabled) continue;
      const d = Math.hypot(e.x - this.ship.x, e.z - this.ship.z);
      if (d < 290 && (!best || d < best.d)) best = { id: e.id, x: e.x, z: e.z, d };
    }
    if (best) return { id: best.id, x: best.x, z: best.z };

    for (const w of this.warships) {
      if (!w.state.alive) continue;
      const d = Math.hypot(w.state.x - this.ship.x, w.state.z - this.ship.z);
      if (d < 210 && (!best || d < best.d)) best = { id: w.state.id, x: w.state.x, z: w.state.z, d };
    }
    return best ? { id: best.id, x: best.x, z: best.z } : null;
  }

  private fireBallisticCannonAt(
    fromPlayer: boolean,
    originX: number,
    originY: number,
    originZ: number,
    targetX: number,
    targetZ: number,
    damage: number,
    ammoType: CannonAmmoType = 'standard',
  ): void {
    const dx = targetX - originX;
    const dz = targetZ - originZ;
    const dist = Math.max(8, Math.hypot(dx, dz));
    const horizSpeed = 48;
    const flightTime = Math.min(3.4, dist / horizSpeed);
    const gravity = 14.5;
    const vy = Math.max(3.5, 0.5 * gravity * flightTime + (1.8 - originY) / Math.max(0.4, flightTime));
    const spread = (Math.random() - 0.5) * 0.06;
    const ang = Math.atan2(dx, dz) + spread;
    this.fireProjectile(
      fromPlayer,
      'cannon',
      originX,
      originY,
      originZ,
      Math.sin(ang) * horizSpeed,
      vy,
      Math.cos(ang) * horizSpeed,
      damage,
      ammoType,
      gravity,
    );
    this.spawnBurst(originX, originY, originZ, 7, 0xffd28a, 4.5, 0.9, 0.35);
  }

  private updateFleetAndFortresses(dt: number): void {
    if (!this.progression.fleet || !this.fortressRigs) return;
    const stormFactor = getWeatherStormFactor(this.weather);
    const deployedShips = this.progression.fleet.ships.filter((s) => s.deployed && !s.sunk);
    if (deployedShips.length !== this.alliedFleetRuntime.size) {
      this.syncAlliedFleetRigs();
    }

    const primaryTarget = this.resolvePrimaryFleetTarget();
    const allPositions = [
      { id: 'player_ship', x: this.ship.x, z: this.ship.z },
      ...Array.from(this.alliedFleetRuntime.values()).map((a) => ({ id: a.shipId, x: a.x, z: a.z })),
      ...this.battleEnemyShips.filter((e) => e.alive).map((e) => ({ id: e.id, x: e.x, z: e.z })),
    ];

    // 1. Update Deployed Allied Fleet Ships (throttled AI + formation steering + live broadsides)
    deployedShips.forEach((shipRec, idx) => {
      const rt = this.alliedFleetRuntime.get(shipRec.id);
      if (!rt) return;

      const distToPlayer = Math.hypot(rt.x - this.ship.x, rt.z - this.ship.z);
      const aiInterval = getFleetAiUpdateInterval(distToPlayer);
      rt.aiAccum += dt;
      rt.fireCooldown = Math.max(0, rt.fireCooldown - dt);

      const slot = computeFormationSlotPosition(
        this.progression.fleet.activeFormation,
        this.ship.x,
        this.ship.z,
        this.ship.heading,
        idx,
        deployedShips.length,
      );

      // Gentle passive repair aura from deployed Supply Ships
      if (shipRec.role === 'supply_ship' && distToPlayer < 52 && this.ship.hull < this.ship.maxHull && this.ship.hull > 0) {
        this.ship.hull = Math.min(this.ship.maxHull, this.ship.hull + 1.4 * dt);
      }

      if (rt.aiAccum >= aiInterval) {
        const stepDt = Math.min(0.35, rt.aiAccum);
        rt.aiAccum = 0;
        const roleSpec = FLEET_ROLE_SPECS[shipRec.role];
        const allyPersonality: CommanderPersonalityId =
          shipRec.role === 'escort' || shipRec.role === 'supply_ship'
            ? 'escort'
            : shipRec.role === 'scout' || shipRec.role === 'heavy_warship'
              ? 'aggressive'
              : 'tactical';

        // If far behind (>260m) during follow/escort, gently rally closer to the player's formation
        if (
          distToPlayer > 260 &&
          (this.progression.fleet.fleetCommand === 'follow' || this.progression.fleet.fleetCommand === 'escort')
        ) {
          const rally = avoidIslandShoals(slot.x, slot.z, 12);
          rt.x = rally.x;
          rt.z = rally.z;
          rt.heading = this.ship.heading;
        }

        const firstAliveConvoy = this.battleConvoyShips.find((c) => c.alive && !c.arrived);
        const otherNeighbors = allPositions
          .filter((p) => p.id !== shipRec.id)
          .map((p) => ({ x: p.x, z: p.z, minSep: 20 }));

        const aiOut = stepFleetVesselAi({
          x: rt.x,
          z: rt.z,
          heading: rt.heading,
          hp: shipRec.hull,
          maxHp: shipRec.maxHull,
          speed: shipRec.speed,
          cannonRange: roleSpec.cannonRange,
          fireCooldown: rt.fireCooldown,
          order: this.progression.fleet.fleetCommand,
          personality: allyPersonality,
          formationTargetX: slot.x,
          formationTargetZ: slot.z,
          holdX: this.progression.fleet.holdAnchorX || slot.x,
          holdZ: this.progression.fleet.holdAnchorZ || slot.z,
          enemyTarget: primaryTarget,
          escortTarget: firstAliveConvoy ? { x: firstAliveConvoy.x, z: firstAliveConvoy.z } : { x: this.ship.x, z: this.ship.z },
          safeHarborX: 0,
          safeHarborZ: 0,
          neighbors: otherNeighbors,
          elapsed: this.elapsed,
          dt: stepDt,
        });

        rt.targetHeading = aiOut.heading;
        rt.targetSpeed = aiOut.speedNow;

        if (aiOut.wantsFire && rt.fireCooldown <= 0 && primaryTarget) {
          const distTarget = Math.hypot(primaryTarget.x - rt.x, primaryTarget.z - rt.z);
          if (distTarget <= roleSpec.cannonRange + 14) {
            rt.fireCooldown = roleSpec.reloadSec;
            this.fireBallisticCannonAt(
              true,
              rt.x,
              3.2,
              rt.z,
              primaryTarget.x,
              primaryTarget.z,
              Math.round(shipRec.firepower * 0.88),
              shipRec.legendaryId === 'iron_sovereign' ? 'heavy' : 'standard',
            );
            if (distToPlayer < 160) this.audio.playCannonFire();
          }
        }
      }

      // Smooth continuous motion between throttled AI decisions
      const diff = Math.atan2(Math.sin(rt.targetHeading - rt.heading), Math.cos(rt.targetHeading - rt.heading));
      rt.heading += diff * Math.min(1, dt * 3.2);
      rt.speed += (rt.targetSpeed - rt.speed) * Math.min(1, dt * 2.5);
      const sep = computeShipSeparationVector(
        rt.x,
        rt.z,
        allPositions.filter((p) => p.id !== shipRec.id).map((p) => ({ x: p.x, z: p.z, minSep: 20 })),
      );
      const nextPos = avoidIslandShoals(
        rt.x + (Math.sin(rt.heading) * rt.speed + sep.sepX * 3.2) * dt,
        rt.z + (Math.cos(rt.heading) * rt.speed + sep.sepZ * 3.2) * dt,
        11,
      );
      rt.x = nextPos.x;
      rt.z = nextPos.z;
      const waveY = getWaveHeight(rt.x, rt.z, this.elapsed, stormFactor);
      rt.rig.root.position.set(rt.x, waveY, rt.z);
      rt.rig.root.rotation.y = rt.heading;
      rt.rig.root.rotation.z = Math.sin(this.elapsed * 1.4 + idx) * 0.04;
      rt.rig.flagMesh.rotation.y = Math.sin(this.elapsed * 3.8 + idx) * 0.25;
      rt.rig.fireGroup.visible = shipRec.hull < shipRec.maxHull * 0.5;
    });

    // 2. Update Active Fleet Battle Enemies (5 AI Commander Personalities)
    for (let i = 0; i < this.battleEnemyShips.length; i++) {
      const enemy = this.battleEnemyShips[i];
      if (!enemy.alive) continue;
      const distPlayer = Math.hypot(enemy.x - this.ship.x, enemy.z - this.ship.z);
      const waveY = getWaveHeight(enemy.x, enemy.z, this.elapsed, stormFactor);

      if (enemy.disabled) {
        enemy.speed *= Math.max(0, 1 - dt * 1.8);
        enemy.rig.root.position.set(enemy.x, waveY - 0.35, enemy.z);
        enemy.rig.root.rotation.z = 0.14 + Math.sin(this.elapsed * 1.8) * 0.04;
        enemy.rig.fireGroup.visible = true;
        continue;
      }

      const aiInterval = getFleetAiUpdateInterval(distPlayer);
      enemy.aiAccum += dt;
      enemy.fireCooldown = Math.max(0, enemy.fireCooldown - dt);

      // Pick nearest valid target (convoy ship in convoy missions, player ship, or deployed allied ship)
      let tgtId = 'player_ship';
      let tgtX = this.ship.x;
      let tgtZ = this.ship.z;
      let bestDist = distPlayer;
      if (this.activeFleetBattle?.objectiveKind === 'protect_convoy') {
        for (const c of this.battleConvoyShips) {
          if (!c.alive || c.arrived) continue;
          const dc = Math.hypot(c.x - enemy.x, c.z - enemy.z);
          if (dc < bestDist + 45) {
            bestDist = dc;
            tgtId = c.id;
            tgtX = c.x;
            tgtZ = c.z;
          }
        }
      }
      for (const ally of this.alliedFleetRuntime.values()) {
        const da = Math.hypot(ally.x - enemy.x, ally.z - enemy.z);
        if (da < bestDist - 12) {
          bestDist = da;
          tgtId = ally.shipId;
          tgtX = ally.x;
          tgtZ = ally.z;
        }
      }

      if (enemy.aiAccum >= aiInterval) {
        const stepDt = Math.min(0.35, enemy.aiAccum);
        enemy.aiAccum = 0;
        const enemyNeighbors = allPositions
          .filter((p) => p.id !== enemy.id)
          .map((p) => ({ x: p.x, z: p.z, minSep: 20 }));
        const aiOut = stepFleetVesselAi({
          x: enemy.x,
          z: enemy.z,
          heading: enemy.heading,
          hp: enemy.hp,
          maxHp: enemy.maxHp,
          speed: enemy.speed,
          cannonRange: enemy.cannonRange,
          fireCooldown: enemy.fireCooldown,
          order: 'attack_target',
          personality: enemy.personality,
          formationTargetX: this.activeFleetBattle?.centerX ?? enemy.x,
          formationTargetZ: this.activeFleetBattle?.centerZ ?? enemy.z,
          holdX: this.activeFleetBattle?.centerX ?? enemy.x,
          holdZ: this.activeFleetBattle?.centerZ ?? enemy.z,
          enemyTarget: bestDist < 280 ? { id: tgtId, x: tgtX, z: tgtZ } : null,
          escortTarget: null,
          safeHarborX: this.activeFleetBattle?.centerX ?? enemy.x,
          safeHarborZ: this.activeFleetBattle?.centerZ ?? enemy.z,
          neighbors: enemyNeighbors,
          elapsed: this.elapsed,
          dt: stepDt,
        });
        enemy.targetHeading = aiOut.heading;
        enemy.targetSpeed = aiOut.speedNow;

        if (aiOut.wantsFire && enemy.fireCooldown <= 0 && bestDist <= enemy.cannonRange) {
          enemy.fireCooldown = enemy.reloadSec;
          this.fireBallisticCannonAt(
            false,
            enemy.x,
            3.3,
            enemy.z,
            tgtX,
            tgtZ,
            Math.round(enemy.firepower * 0.58),
            enemy.isFlagship ? 'incendiary' : 'standard',
          );
          if (distPlayer < 170) this.audio.playCannonFire();
        }
      }

      const diff = Math.atan2(Math.sin(enemy.targetHeading - enemy.heading), Math.cos(enemy.targetHeading - enemy.heading));
      enemy.heading += diff * Math.min(1, dt * 2.8);
      const nextPos = avoidIslandShoals(
        enemy.x + Math.sin(enemy.heading) * enemy.targetSpeed * dt,
        enemy.z + Math.cos(enemy.heading) * enemy.targetSpeed * dt,
        12,
      );
      enemy.x = nextPos.x;
      enemy.z = nextPos.z;
      enemy.rig.root.position.set(enemy.x, waveY, enemy.z);
      enemy.rig.root.rotation.y = enemy.heading;
      enemy.rig.root.rotation.z = Math.sin(this.elapsed * 1.5 + i) * 0.045;
      enemy.rig.flagMesh.rotation.y = Math.sin(this.elapsed * 4.0 + i) * 0.28;
      enemy.rig.fireGroup.visible = enemy.hp < enemy.maxHp * 0.5;
    }

    // 3. Update Allied Convoy Vessels (for Protect Convoy battles)
    if (this.battleConvoyShips.length > 0 && this.activeFleetBattle?.active) {
      let arrivedCount = 0;
      let aliveCount = 0;
      for (const convoy of this.battleConvoyShips) {
        if (!convoy.alive) continue;
        aliveCount += 1;
        if (convoy.arrived) {
          arrivedCount += 1;
          continue;
        }
        const dx = convoy.destX - convoy.x;
        const dz = convoy.destZ - convoy.z;
        const distDest = Math.hypot(dx, dz);
        if (distDest < 48) {
          convoy.arrived = true;
          arrivedCount += 1;
          this.notify('Convoy Vessel Arrived Safely!', `${convoy.name} reached harbor protection.`, 'quest');
          continue;
        }
        convoy.heading = Math.atan2(dx, dz);
        const safe = avoidIslandShoals(
          convoy.x + Math.sin(convoy.heading) * convoy.speed * dt,
          convoy.z + Math.cos(convoy.heading) * convoy.speed * dt,
          12,
        );
        convoy.x = safe.x;
        convoy.z = safe.z;
        const wy = getWaveHeight(convoy.x, convoy.z, this.elapsed, stormFactor);
        convoy.rig.root.position.set(convoy.x, wy, convoy.z);
        convoy.rig.root.rotation.y = convoy.heading;
        convoy.rig.fireGroup.visible = convoy.hp < convoy.maxHp * 0.5;
      }
      if (this.activeFleetBattle.objectiveKind === 'protect_convoy') {
        this.activeFleetBattle.completedTargets = arrivedCount;
        if (arrivedCount > 0 && arrivedCount === aliveCount) {
          this.completeActiveFleetBattle(true);
        } else if (aliveCount === 0) {
          this.completeActiveFleetBattle(false);
        }
      }
    }

    // 4. Update 3D Coastal Fortresses & Active Cannon Battery Fire
    for (const fId of FORTRESS_ORDER) {
      const fort = this.progression.fleet.fortresses[fId];
      const rig = this.fortressRigs[fId];
      if (!fort || !rig) continue;
      syncCoastalFortressRig(rig, fort, isFortressLandingAvailable(fort), this.elapsed);

      if (fort.controllingFaction === 'free_sailors') continue;
      const range = getFortressOperationalRange(fort);
      const distPlayer = Math.hypot(this.ship.x - fort.x, this.ship.z - fort.z);

      // Find closest hostile target (player ship or deployed allied vessel) inside battery firing range
      let fireTargetX: number | null = null;
      let fireTargetZ: number | null = null;
      let bestDist = range;
      if (distPlayer <= bestDist && this.ship.hull > 0) {
        bestDist = distPlayer;
        fireTargetX = this.ship.x;
        fireTargetZ = this.ship.z;
      }
      for (const ally of this.alliedFleetRuntime.values()) {
        const da = Math.hypot(ally.x - fort.x, ally.z - fort.z);
        if (da <= bestDist) {
          bestDist = da;
          fireTargetX = ally.x;
          fireTargetZ = ally.z;
        }
      }

      for (const bat of fort.batteries) {
        if (bat.destroyed) continue;
        const prevCd = this.fortressBatteryCooldowns.get(bat.id) ?? 1.5;
        const nextCd = Math.max(0, prevCd - dt);
        this.fortressBatteryCooldowns.set(bat.id, nextCd);

        if (fireTargetX !== null && fireTargetZ !== null && nextCd <= 0) {
          this.fortressBatteryCooldowns.set(bat.id, 4.4 + Math.random() * 1.4);
          this.fireBallisticCannonAt(
            false,
            fort.x + bat.offsetX,
            8.2,
            fort.z + bat.offsetZ,
            fireTargetX,
            fireTargetZ,
            18,
            'heavy',
          );
          if (distPlayer < 190) this.audio.playCannonFire();
        }
      }
    }
  }

  private handleFriendlyProjectileVsFleetAndFortresses(p: Projectile, cannonMult: number): boolean {
    // 1. Active Fleet Battle Enemy Warships
    for (const enemy of this.battleEnemyShips) {
      if (!enemy.alive) continue;
      if (Math.hypot(p.x - enemy.x, p.z - enemy.z) < 10.5) {
        p.active = false;
        p.mesh.visible = false;
        const dmg = Math.max(12, Math.round(p.damage * cannonMult));
        enemy.hp = Math.max(0, enemy.hp - dmg);
        this.audio.playExplosion();
        this.audio.playWoodSplinter();
        this.spawnBurst(p.x, p.y, p.z, 16, 0xff9b42, 8.2, 1.4, 0.7);
        this.pushDamageFeedback(dmg, enemy.name, enemy.isFlagship || p.ammoType === 'heavy', false);

        if (enemy.capturable && !enemy.disabled && enemy.hp <= enemy.maxHp * 0.25 && enemy.hp > 0) {
          enemy.disabled = true;
          this.notify(
            `${enemy.name} Disabled!`,
            'Sail within 35m and press [E] (or use Fleet Command [T]) to capture the vessel!',
            'quest',
          );
        } else if (enemy.hp <= 0) {
          this.handleBattleEnemyDefeated(enemy, false);
        }
        this.emitHudSnapshot();
        return true;
      }
    }

    // 2. Coastal Fortresses (3 Cannon Batteries, Explosive Ammo Depot, Command Center)
    for (const fId of FORTRESS_ORDER) {
      const fort = this.progression.fleet.fortresses[fId];
      if (!fort || fort.controllingFaction === 'free_sailors') continue;
      if (Math.hypot(p.x - fort.x, p.z - fort.z) > 32) continue;

      const dmg = Math.max(14, Math.round(p.damage * cannonMult));

      // Check Ammo Depot first (explosive bonus target!)
      if (fort.ammoDepotIntact && Math.hypot(p.x - (fort.x - 10), p.z - (fort.z - 8)) < 6.2) {
        p.active = false;
        p.mesh.visible = false;
        const res = detonateFortressAmmoDepot(fort);
        this.audio.playExplosion();
        this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.65);
        this.spawnBurst(fort.x - 10, 7.5, fort.z - 8, 36, 0xff5a1f, 13.5, 2.2, 1.1);
        this.pushDamageFeedback(res.bonusDamage, `${fort.name} AMMO DEPOT!`, true, false);
        this.notify(`${fort.name} Ammo Depot Detonated!`, 'Massive explosion crippled fortress defenses!', 'gold');
        this.saveProgress();
        this.emitHudSnapshot();
        return true;
      }

      // Check Cannon Batteries
      for (const bat of fort.batteries) {
        if (bat.destroyed) continue;
        if (Math.hypot(p.x - (fort.x + bat.offsetX), p.z - (fort.z + bat.offsetZ)) < 7.2) {
          p.active = false;
          p.mesh.visible = false;
          const res = damageFortressBattery(fort, bat.id, dmg);
          this.audio.playExplosion();
          this.spawnBurst(p.x, p.y, p.z, 18, 0xff8c38, 8.5, 1.5, 0.75);
          this.pushDamageFeedback(dmg, `${fort.name} Battery`, res.destroyedNow, false);
          if (res.destroyedNow) {
            this.notify(
              `${fort.name} Battery Destroyed!`,
              isFortressLandingAvailable(fort)
                ? 'Landing beach open! Sail close and land on foot to capture the Command Center!'
                : 'Keep bombarding the remaining coastal batteries.',
              'quest',
            );
          }
          this.saveProgress();
          this.emitHudSnapshot();
          return true;
        }
      }

      // Check Command Center Keep
      if (Math.hypot(p.x - fort.x, p.z - fort.z) < 11.5) {
        p.active = false;
        p.mesh.visible = false;
        const res = damageFortressCommandCenter(fort, dmg);
        this.audio.playExplosion();
        this.spawnBurst(p.x, p.y, p.z, 18, 0xffaa44, 8.2, 1.4, 0.75);
        this.pushDamageFeedback(dmg, `${fort.name} Keep`, res.capturedNow, false);
        if (res.capturedNow) {
          this.progression.fleet.fortressesCaptured += 1;
          unlockAchievement(this.progression, 'fortress_breaker');
          if (fort.id === 'fort_ashen_bastion') {
            advanceWarCampaignMission(this.progression, 'war_m3_fortress_ash', 1);
          }
          this.notify(
            `${fort.name} Command Keep Captured!`,
            'Fortress defenses collapsed under naval bombardment — Free Sailors banner raised!',
            'gold',
          );
        }
        this.saveProgress();
        this.emitHudSnapshot();
        return true;
      }
    }

    return false;
  }

  private handleEnemyProjectileVsAlliedFleet(p: Projectile): void {
    // 1. Check Deployed Allied Fleet Ships
    for (const rt of this.alliedFleetRuntime.values()) {
      if (Math.hypot(p.x - rt.x, p.z - rt.z) < 9.2) {
        p.active = false;
        p.mesh.visible = false;
        const shipRec = this.progression.fleet.ships.find((s) => s.id === rt.shipId);
        if (!shipRec || shipRec.sunk) return;
        const mitigated = Math.max(6, Math.round(p.damage * (1 - shipRec.durability)));
        shipRec.hull = Math.max(0, shipRec.hull - mitigated);
        this.spawnBurst(p.x, p.y, p.z, 14, 0xff7b33, 7.2, 1.2, 0.65);
        if (shipRec.hull <= 0) {
          recordFleetShipSunk(this.progression.fleet, shipRec.id);
          this.syncAlliedFleetRigs();
          this.notify(
            `Allied Ship Lost: ${shipRec.name}!`,
            'Recover and repair her in Fleet Command [T] -> Drydock.',
            'danger',
          );
          this.saveProgress();
        }
        this.emitHudSnapshot();
        return;
      }
    }

    // 2. Check Allied Convoy Ships
    for (const convoy of this.battleConvoyShips) {
      if (!convoy.alive || convoy.arrived) continue;
      if (Math.hypot(p.x - convoy.x, p.z - convoy.z) < 9.5) {
        p.active = false;
        p.mesh.visible = false;
        convoy.hp = Math.max(0, convoy.hp - Math.max(8, Math.round(p.damage * 0.75)));
        this.spawnBurst(p.x, p.y, p.z, 14, 0xff7b33, 7.0, 1.1, 0.6);
        if (convoy.hp <= 0) {
          convoy.alive = false;
          this.scene.remove(convoy.rig.root);
          this.notify('Convoy Ship Sunk!', `${convoy.name} was lost to enemy broadsides.`, 'danger');
        }
        this.emitHudSnapshot();
        return;
      }
    }
  }

  private handleBattleEnemyDefeated(
    enemy: (typeof this.battleEnemyShips)[number],
    captured: boolean,
  ): void {
    enemy.alive = false;
    enemy.captured = captured;
    this.scene.remove(enemy.rig.root);
    this.progression.stats.shipsSunk += captured ? 0 : 1;
    if (captured) this.progression.stats.shipsBoarded += 1;
    onWorldSimWarshipDefeated(this.progression, enemy.x, enemy.z);
    this.progression.gold += enemy.isFlagship ? 220 : 110;
    awardXp(this.progression, enemy.isFlagship ? 140 : 70);
    awardFleetXp(this.progression.fleet, enemy.isFlagship ? 80 : 40);
    this.spawnFloatingLoot(enemy.x, enemy.z, enemy.isFlagship ? 'gold_chest' : 'silver_chest');

    // Progress blockade if battle is a blockade break
    if (this.activeFleetBattle?.blockadeId) {
      const blkRes = recordBlockadeShipDefeated(this.progression, this.activeFleetBattle.blockadeId);
      if (blkRes.brokenNow) {
        unlockAchievement(this.progression, 'blockade_runner');
        this.notify(
          'Harbor Blockade Shattered!',
          `+${blkRes.rewardGold}g · +${blkRes.rewardXp} XP · Port trade restored!`,
          'gold',
        );
      }
    }

    if (this.activeFleetBattle?.active) {
      const obj = this.activeFleetBattle.objectiveKind;
      if (obj === 'destroy_flagship' && enemy.isFlagship) {
        this.activeFleetBattle.completedTargets = 1;
        this.completeActiveFleetBattle(true);
      } else if (obj === 'ship_capture' && enemy.capturable) {
        this.activeFleetBattle.completedTargets = 1;
        this.completeActiveFleetBattle(captured);
      } else {
        const remaining = this.battleEnemyShips.filter((e) => e.alive).length;
        this.activeFleetBattle.completedTargets = Math.max(0, this.battleEnemyShips.length - remaining);
        if (remaining === 0 && obj !== 'protect_convoy') {
          this.completeActiveFleetBattle(true);
        }
      }
    }

    evaluateCaptainTitleUnlocks(this.progression);
    this.saveProgress();
  }

  private completeActiveFleetBattle(victory: boolean): void {
    const battle = this.activeFleetBattle;
    if (!battle || !battle.active) return;
    battle.active = false;
    this.fleetCompassTarget = null;

    if (victory) {
      this.progression.fleet.battlesWon += 1;
      awardFleetXp(this.progression.fleet, 110);
      this.audio.playTreasureFanfare();

      if (battle.missionId) {
        const mRes = advanceWarCampaignMission(this.progression, battle.missionId, 99);
        if (mRes.completedNow) {
          if (battle.missionId === 'war_m6_final_admiral') {
            unlockAchievement(this.progression, 'seven_seas_victor');
          }
          this.notify(
            `War Campaign Victory: ${WAR_CAMPAIGN_MISSIONS[battle.missionId].title}!`,
            `+${mRes.rewardGold} Gold · +${mRes.rewardXp} XP`,
            'gold',
          );
        }
      } else {
        this.notify(`Naval Battle Victory: ${battle.title}`, 'Your squadron secured the sea lane!', 'gold');
      }
    } else {
      this.notify(`Naval Engagement Failed: ${battle.title}`, 'Regroup and relaunch from Fleet Command [T].', 'danger');
    }

    this.clearActiveFleetBattleMeshes();
    this.activeFleetBattle = null;
    evaluateCaptainTitleUnlocks(this.progression);
    this.saveProgress();
    this.emitHudSnapshot();
  }

  private buildLiveFleetHudSummary() {
    const contacts: TacticalContactHud[] = [];

    for (const rt of this.alliedFleetRuntime.values()) {
      const rec = this.progression.fleet.ships.find((s) => s.id === rt.shipId);
      if (!rec) continue;
      contacts.push({
        id: rec.id,
        name: rec.name,
        kind: 'ally',
        roleLabel: FLEET_ROLE_SPECS[rec.role].name,
        order: rec.order,
        x: Math.round(rt.x),
        z: Math.round(rt.z),
        heading: rt.heading,
        hp: Math.round(rec.hull),
        maxHp: rec.maxHull,
        alive: !rec.sunk,
        isFlagship: rec.isFlagship,
        controllingFaction: 'free_sailors',
      });
    }

    for (const e of this.battleEnemyShips) {
      if (!e.alive) continue;
      contacts.push({
        id: e.id,
        name: e.disabled ? `${e.name} (Disabled)` : e.name,
        kind: 'enemy',
        roleLabel: FLEET_ROLE_SPECS[e.role].name,
        personality: e.personality,
        x: Math.round(e.x),
        z: Math.round(e.z),
        heading: e.heading,
        hp: Math.round(e.hp),
        maxHp: e.maxHp,
        alive: e.alive,
        isFlagship: e.isFlagship,
        boardableOrCapturable: e.capturable && e.disabled,
        controllingFaction: e.factionId,
      });
    }

    for (const c of this.battleConvoyShips) {
      if (!c.alive || c.arrived) continue;
      contacts.push({
        id: c.id,
        name: c.name,
        kind: 'convoy',
        roleLabel: 'Merchant Convoy',
        x: Math.round(c.x),
        z: Math.round(c.z),
        heading: c.heading,
        hp: Math.round(c.hp),
        maxHp: c.maxHp,
        alive: c.alive,
        controllingFaction: 'golden_trade',
      });
    }

    for (const fId of FORTRESS_ORDER) {
      const fort = this.progression.fleet.fortresses[fId];
      if (!fort) continue;
      contacts.push({
        id: fort.id,
        name: fort.name,
        kind: 'fortress',
        roleLabel: 'Coastal Fortress',
        x: Math.round(fort.x),
        z: Math.round(fort.z),
        heading: 0,
        hp: Math.round(fort.commandCenterHp),
        maxHp: fort.commandCenterMaxHp,
        alive: !fort.captured,
        batteriesAlive: fort.batteries.filter((b) => !b.destroyed).length,
        batteriesTotal: fort.batteries.length,
        controllingFaction: fort.controllingFaction,
      });
    }

    let nearestFortress = null as (typeof this.progression.fleet.fortresses)[FortressId] | null;
    let nearestDist = 220;
    for (const fId of FORTRESS_ORDER) {
      const fort = this.progression.fleet.fortresses[fId];
      const d = Math.round(Math.hypot(this.playerX - fort.x, this.playerZ - fort.z));
      if (d < nearestDist) {
        nearestDist = d;
        nearestFortress = fort;
      }
    }

    const captureReadyEnemy = this.battleEnemyShips.find((e) => e.alive && e.capturable && e.disabled);
    const activeBattleSummary: ActiveNavalBattleSummary | null =
      this.activeFleetBattle && this.activeFleetBattle.active
        ? {
            id: this.activeFleetBattle.id,
            title: this.activeFleetBattle.title,
            objectiveKind: this.activeFleetBattle.objectiveKind,
            objectiveText: this.activeFleetBattle.subtitle,
            missionId: this.activeFleetBattle.missionId,
            fortressId: this.activeFleetBattle.fortressId,
            blockadeId: this.activeFleetBattle.blockadeId,
            zoneId: this.activeFleetBattle.missionId
              ? WAR_CAMPAIGN_MISSIONS[this.activeFleetBattle.missionId].zoneId
              : 'core_straits',
            x: this.activeFleetBattle.centerX,
            z: this.activeFleetBattle.centerZ,
            progress: this.activeFleetBattle.completedTargets,
            target: this.activeFleetBattle.totalTargets,
            enemyShipsAlive: this.battleEnemyShips.filter((e) => e.alive).length,
            enemyShipsTotal: this.battleEnemyShips.length,
            convoyAlive: this.battleConvoyShips.filter((c) => c.alive).length,
            convoyTotal: this.battleConvoyShips.length,
            captureReadyTargetId: captureReadyEnemy?.id ?? null,
            completed: false,
            failed: false,
          }
        : null;

    return buildFleetHudSummary(this.progression.fleet, contacts, activeBattleSummary, nearestFortress);
  }

  // ---- V13 Public Actions for FleetCommandModal & GameHud ----

  public recruitFleetShipAction(role: FleetShipRole, customName?: string): void {
    const res = recruitFleetShip(this.progression, role, customName);
    this.audio.playUiClick();
    if (res.ok) {
      this.syncAlliedFleetRigs();
      if (this.progression.fleet.ships.length >= 3) {
        unlockAchievement(this.progression, 'fleet_commodore');
      }
      evaluateCaptainTitleUnlocks(this.progression);
      this.audio.playTreasureFanfare();
      this.notify('Ship Commissioned!', res.message, 'gold');
      this.saveProgress();
    } else {
      this.notify('Fleet Shipyard', res.message, 'info');
    }
    this.emitHudSnapshot();
  }

  public commissionLegendaryWarshipAction(legendaryId: LegendaryWarshipId): void {
    const res = commissionLegendaryWarship(this.progression, legendaryId);
    this.audio.playUiClick();
    if (res.ok) {
      this.syncAlliedFleetRigs();
      if (this.progression.fleet.ships.length >= 3) {
        unlockAchievement(this.progression, 'fleet_commodore');
      }
      evaluateCaptainTitleUnlocks(this.progression);
      this.audio.playTreasureFanfare();
      this.notify(`Legendary Warship: ${LEGENDARY_WARSHIPS[legendaryId].name}`, res.message, 'gold');
      this.saveProgress();
    } else {
      this.notify('Legendary Shipyard', res.message, 'info');
    }
    this.emitHudSnapshot();
  }

  public toggleDeployFleetShipAction(shipId: string): void {
    const res = toggleDeployFleetShip(this.progression.fleet, shipId);
    this.audio.playUiClick();
    if (res.ok) {
      this.syncAlliedFleetRigs();
      this.notify('Squadron Roster Updated', res.message, 'info');
      this.saveProgress();
    } else {
      this.notify('Squadron Limit', res.message, 'info');
    }
    this.emitHudSnapshot();
  }

  public assignFleetShipRoleAction(shipId: string, role: FleetShipRole): void {
    const res = assignFleetShipRole(this.progression.fleet, shipId, role);
    this.audio.playUiClick();
    if (res.ok) {
      // Refresh rig silhouette if currently deployed
      const existing = this.alliedFleetRuntime.get(shipId);
      if (existing) {
        this.scene.remove(existing.rig.root);
        this.alliedFleetRuntime.delete(shipId);
        this.syncAlliedFleetRigs();
      }
      this.notify('Ship Role Reassigned', res.message, 'info');
      this.saveProgress();
    }
    this.emitHudSnapshot();
  }

  public designateFleetFlagshipAction(shipId: string): void {
    const res = designateFleetFlagship(this.progression.fleet, shipId);
    this.audio.playUiClick();
    if (res.ok) {
      this.notify('Squadron Flagship Designated', res.message, 'quest');
      this.saveProgress();
    }
    this.emitHudSnapshot();
  }

  public dismissFleetShipAction(shipId: string): void {
    const res = dismissFleetShip(this.progression.fleet, shipId);
    this.audio.playUiClick();
    if (res.ok) {
      this.syncAlliedFleetRigs();
      this.notify('Vessel Dismissed', res.message, 'info');
      this.saveProgress();
    } else {
      this.notify('Fleet Command', res.message, 'info');
    }
    this.emitHudSnapshot();
  }

  public repairFleetShipAction(shipId: string): void {
    const res = repairFleetShip(this.progression, shipId);
    this.audio.playUiClick();
    if (res.ok) {
      this.notify('Fleet Drydock Repair', res.message, 'gold');
      this.saveProgress();
    } else {
      this.notify('Fleet Drydock', res.message, 'info');
    }
    this.emitHudSnapshot();
  }

  public recoverSunkFleetShipAction(shipId: string): void {
    const res = recoverSunkFleetShip(this.progression, shipId);
    this.audio.playUiClick();
    if (res.ok) {
      this.syncAlliedFleetRigs();
      this.notify('Vessel Salvaged & Refloated!', res.message, 'gold');
      this.saveProgress();
    } else {
      this.notify('Salvage Drydock', res.message, 'info');
    }
    this.emitHudSnapshot();
  }

  public issueFleetCommandAction(
    command: FleetCommandId,
    targetId?: string | null,
    targetX?: number | null,
    targetZ?: number | null,
  ): void {
    const res = issueFleetCommand(this.progression.fleet, command, {
      targetId,
      anchorX: typeof targetX === 'number' ? targetX : this.ship.x,
      anchorZ: typeof targetZ === 'number' ? targetZ : this.ship.z,
    });
    this.audio.playUiClick();
    if (this.progression.fleet.ships.length >= 3) {
      unlockAchievement(this.progression, 'fleet_commodore');
    }
    this.notify(`Fleet Order: ${FLEET_COMMANDS[command].label}`, res.message, 'quest');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public setNavalFormationAction(formation: NavalFormationId): void {
    const res = setNavalFormation(this.progression.fleet, formation);
    this.audio.playUiClick();
    this.notify(`Formation: ${NAVAL_FORMATIONS[formation].name}`, res.message, 'info');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public selectTacticalTargetAction(targetId: string | null): void {
    this.progression.fleet.selectedTargetId = targetId;
    this.audio.playUiClick();
    this.emitHudSnapshot();
  }

  public launchWarCampaignMissionAction(missionId: WarCampaignMissionId): void {
    const startRes = startWarCampaignMission(this.progression, missionId);
    this.audio.playUiClick();
    if (!startRes.ok) {
      this.notify('War Campaign', startRes.message, 'info');
      this.emitHudSnapshot();
      return;
    }

    const spec = WAR_CAMPAIGN_MISSIONS[missionId];
    // Spawn real 3D fleet encounter matching the mission's objective type
    if (missionId === 'war_m1_first_blockade') {
      this.spawnNavalBattleEncounter({
        id: 'battle_m1_blockade',
        title: spec.title,
        subtitle: spec.objectiveText,
        objectiveKind: 'break_blockade',
        factionId: 'royal_navy',
        centerX: spec.x,
        centerZ: spec.z,
        missionId,
        blockadeId: 'blockade_skull_cove',
        enemies: [
          { name: 'HMS Blockade Cutter', role: 'scout', personality: 'aggressive' },
          { name: 'HMS Iron Warden', role: 'frigate', personality: 'defensive', isFlagship: true },
          { name: 'HMS Strait Escort', role: 'escort', personality: 'escort' },
        ],
      });
    } else if (missionId === 'war_m2_fallen_convoy') {
      this.spawnNavalBattleEncounter({
        id: 'battle_m2_convoy',
        title: spec.title,
        subtitle: spec.objectiveText,
        objectiveKind: 'protect_convoy',
        factionId: 'royal_navy',
        centerX: spec.x,
        centerZ: spec.z,
        missionId,
        convoyCount: 2,
        convoyDest: { x: 0, z: 0 },
        enemies: [
          { name: 'Corsair Hound', role: 'scout', personality: 'aggressive' },
          { name: 'Red Tide Raider', role: 'frigate', personality: 'tactical' },
          { name: 'Gale Hunter', role: 'escort', personality: 'cautious' },
        ],
      });
    } else if (missionId === 'war_m3_fortress_ash') {
      this.fleetCompassTarget = { x: spec.x, z: spec.z, label: 'Fortress of Ash Siege' };
      this.spawnNavalBattleEncounter({
        id: 'battle_m3_fortress',
        title: spec.title,
        subtitle: spec.objectiveText,
        objectiveKind: 'eliminate_fleet',
        factionId: 'abyssal_order',
        centerX: spec.x + 55,
        centerZ: spec.z - 35,
        missionId,
        fortressId: 'fort_ashen_bastion',
        enemies: [
          { name: 'Ashen Sentinel', role: 'escort', personality: 'defensive' },
          { name: 'Obsidian Frigate', role: 'frigate', personality: 'tactical', isFlagship: true },
        ],
      });
    } else if (missionId === 'war_m4_royal_armada') {
      this.spawnNavalBattleEncounter({
        id: 'battle_m4_armada',
        title: spec.title,
        subtitle: spec.objectiveText,
        objectiveKind: 'eliminate_fleet',
        factionId: 'royal_navy',
        centerX: spec.x,
        centerZ: spec.z,
        missionId,
        enemies: [
          { name: 'HMS Rear Admiral Corvus', role: 'heavy_warship', personality: 'tactical', isFlagship: true, hpBonus: 50 },
          { name: 'HMS Crown Broadside', role: 'frigate', personality: 'defensive' },
          { name: 'HMS Vanguard Spear', role: 'scout', personality: 'aggressive' },
          { name: 'HMS Escort Lance', role: 'escort', personality: 'escort' },
        ],
      });
    } else if (missionId === 'war_m5_broken_alliance') {
      this.spawnNavalBattleEncounter({
        id: 'battle_m5_capture',
        title: spec.title,
        subtitle: spec.objectiveText,
        objectiveKind: 'ship_capture',
        factionId: 'abyssal_order',
        centerX: spec.x,
        centerZ: spec.z,
        missionId,
        convoyCount: 1,
        convoyDest: { x: 0, z: 0 },
        enemies: [
          { name: 'Abyssal Instigator', role: 'frigate', personality: 'cautious', isFlagship: true, capturable: true, hpBonus: 40 },
          { name: 'Veil Escort I', role: 'escort', personality: 'escort' },
          { name: 'Veil Escort II', role: 'scout', personality: 'aggressive' },
        ],
      });
    } else {
      this.spawnNavalBattleEncounter({
        id: 'battle_m6_supreme',
        title: spec.title,
        subtitle: spec.objectiveText,
        objectiveKind: 'destroy_flagship',
        factionId: 'royal_navy',
        centerX: spec.x,
        centerZ: spec.z,
        missionId,
        enemies: [
          { name: 'Grand Admiral Blackwake', role: 'special_flagship', personality: 'tactical', isFlagship: true, hpBonus: 120 },
          { name: 'HMS Crown Bastion', role: 'heavy_warship', personality: 'escort' },
          { name: 'HMS Tempest Wing', role: 'frigate', personality: 'aggressive' },
          { name: 'HMS Watchful Eye', role: 'scout', personality: 'cautious' },
        ],
      });
    }

    this.notify(`Mission Launched: ${spec.title}`, 'Compass locked on naval engagement zone!', 'quest');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public launchFortressSiegeAction(fortressId: FortressId): void {
    const fort = this.progression.fleet.fortresses[fortressId];
    if (!fort) return;
    this.audio.playUiClick();
    this.fleetCompassTarget = { x: fort.x, z: fort.z, label: fort.name };
    this.progression.fleet.selectedTargetId = fort.id;
    if (fort.controllingFaction !== 'free_sailors') {
      this.spawnNavalBattleEncounter({
        id: `siege_${fort.id}`,
        title: `Siege of ${fort.name}`,
        subtitle: 'Destroy coastal batteries & ammo depot, then land to capture!',
        objectiveKind: 'eliminate_fleet',
        factionId: fort.controllingFaction,
        centerX: fort.x + 52,
        centerZ: fort.z + 44,
        fortressId: fort.id,
        enemies: [
          { name: `${fort.name} Guard Sloop`, role: 'escort', personality: 'defensive' },
          { name: `${fort.name} Patrol Frigate`, role: 'frigate', personality: 'tactical', isFlagship: true },
        ],
      });
      this.notify(`Siege Plotted: ${fort.name}`, 'Compass & Fleet locked onto fortress waters!', 'quest');
    } else {
      this.notify(`${fort.name} Secured`, 'This coastal fortress already flies Free Sailors colors.', 'info');
    }
    this.emitHudSnapshot();
  }

  public launchBlockadeBattleAction(blockadeId: string): void {
    const blk = this.progression.fleet.blockades.find((b) => b.id === blockadeId);
    if (!blk || !blk.active) return;
    this.audio.playUiClick();
    const remaining = Math.max(1, blk.shipsRequired - blk.shipsDefeated);
    const count = Math.max(1, Math.min(3, remaining));
    const enemies: Array<{
      name: string;
      role: FleetShipRole;
      personality: CommanderPersonalityId;
      isFlagship?: boolean;
    }> = [];
    for (let i = 0; i < count; i++) {
      enemies.push({
        name: i === 0 ? `${blk.label} Flagship` : `${blk.label} Escort ${i}`,
        role: i === 0 ? 'frigate' : 'escort',
        personality: i === 0 ? 'defensive' : 'aggressive',
        isFlagship: i === 0,
      });
    }
    this.spawnNavalBattleEncounter({
      id: `blk_${blk.id}`,
      title: `Break ${blk.label}`,
      subtitle: `Sink ${count} blockading warships to restore open port trade`,
      objectiveKind: 'break_blockade',
      factionId: blk.enforcingFaction,
      centerX: blk.x,
      centerZ: blk.z,
      blockadeId: blk.id,
      enemies,
    });
    this.notify(`Blockade Intercepted: ${blk.label}`, 'Compass set to blockading squadron!', 'quest');
    this.emitHudSnapshot();
  }

  public captureFortressAssaultAction(fortressId: FortressId): void {
    const res = completeFortressLandingCapture(this.progression, fortressId);
    this.audio.playUiClick();
    if (!res.capturedNow) {
      this.notify('Fortress Assault', res.message, 'info');
      this.emitHudSnapshot();
      return;
    }
    unlockAchievement(this.progression, 'fortress_breaker');
    if (fortressId === 'fort_ashen_bastion') {
      advanceWarCampaignMission(this.progression, 'war_m3_fortress_ash', 1);
    }
    evaluateCaptainTitleUnlocks(this.progression);
    this.audio.playTreasureFanfare();
    const fort = this.progression.fleet.fortresses[fortressId];
    this.spawnBurst(fort.x, 12, fort.z, 34, 0xf5d061, 10.5, 1.6, 1.0);
    this.notify(
      `Fortress Captured: ${fort.name}!`,
      `+${res.rewardGold} Gold · +${res.rewardXp} XP · Regional Territory Shifted!`,
      'gold',
    );
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public captureDisabledShipAction(enemyId: string): void {
    const enemy = this.battleEnemyShips.find((e) => e.id === enemyId && e.alive && e.disabled);
    if (!enemy) {
      this.notify('Ship Capture', 'Disable the target vessel below 25% hull first!', 'info');
      return;
    }
    this.audio.playTreasureFanfare();
    this.notify(`Prize Captured: ${enemy.name}!`, 'Boarding crew seized the helm and colors!', 'gold');
    this.handleBattleEnemyDefeated(enemy, true);
    this.emitHudSnapshot();
  }

  /* ==================== V14 THE ENDLESS ABYSS SIMULATION & ACTIONS ==================== */

  private updateAbyssWorld(dt: number): void {
    this.abyssSonarCooldown = Math.max(0, this.abyssSonarCooldown - dt);
    if (this.abyssLastSonarPing && Date.now() - this.abyssLastSonarPing.timestamp > 12000) {
      this.abyssLastSonarPing = null;
    }

    // Biome & Shipwreck discovery checks when diving
    if (this.isDiving) {
      const biome = getAbyssBiomeAt(this.playerX, this.playerZ);
      if (biome && this.underwaterDepth >= 4.0) {
        const bRes = recordAbyssBiomeDiscovery(this.progression, biome.id);
        if (bRes.discoveredNow) {
          awardXp(this.progression, biome.rewardXp);
          evaluateCaptainTitleUnlocks(this.progression);
          this.audio.playDiscoveryChime();
          this.notify(
            `Biome Discovered: ${biome.name}`,
            `${biome.subtitle} · +${biome.rewardGold}g · Diving Bell Unlocked!`,
            'discovery',
          );
          this.saveProgress();
        }
      }

      for (const wreck of ABYSS_SHIPWRECKS) {
        if (this.progression.abyss.discoveredShipwrecks.includes(wreck.id)) continue;
        const dW = Math.hypot(this.playerX - wreck.x, this.playerY - wreck.y, this.playerZ - wreck.z);
        if (dW < 18) {
          const wRes = recordShipwreckDiscovery(this.progression, wreck.id);
          if (wRes.discoveredNow) {
            awardXp(this.progression, wreck.discoveryXp);
            evaluateCaptainTitleUnlocks(this.progression);
            this.audio.playDiscoveryChime();
            this.notify(
              `Shipwreck Explored: ${wreck.name}`,
              `+${wreck.discoveryGold}g · Search the broken hull for sealed salvage!`,
              'discovery',
            );
            this.saveProgress();
          }
        }
      }
    }

    // Throttled creature & boss AI step (every ~0.05s or when nearby) for crisp performance
    this.abyssAiTickAccum += dt;
    if (this.abyssAiTickAccum >= 0.04) {
      const stepDt = this.abyssAiTickAccum;
      this.abyssAiTickAccum = 0;

      for (const cr of this.abyssCreatures) {
        const distSq = (this.playerX - cr.homeX) ** 2 + (this.playerZ - cr.homeZ) ** 2;
        if (distSq > 210 * 210) continue;

        const res = stepMarineCreature(cr, {
          playerX: this.playerX,
          playerY: this.playerY,
          playerZ: this.playerZ,
          playerSubmerged: this.isDiving,
          playerLanternOn: this.lanternOn,
          dt: stepDt,
        });

        // Proximity Marine Discovery Journal scanning
        if (this.isDiving && cr.alive) {
          const dP = Math.hypot(this.playerX - cr.x, this.playerY - cr.y, this.playerZ - cr.z);
          if (dP < 16) {
            const disc = recordMarineDiscovery(this.progression, cr.speciesId, cr.biomeId);
            if (disc.discoveredNow) {
              awardXp(this.progression, disc.spec.discoveryXp);
              evaluateCaptainTitleUnlocks(this.progression);
              this.audio.playDiscoveryChime();
              this.notify(
                `Marine Species Logged: ${disc.spec.name}`,
                `${disc.spec.rarity} · +${disc.spec.discoveryXp} XP (Dive Journal [B])`,
                'discovery',
              );
            }
          }
        }

        if (res.biteDamage > 0 && this.isDiving) {
          const diveStats = computeAbyssDiveStats(this.progression);
          const dmg = Math.max(2, Math.round(res.biteDamage * (1 - diveStats.pressureResist * 0.35)));
          this.playerHp = Math.max(0, this.playerHp - dmg);
          this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.32);
          this.pushDamageFeedback(dmg, MARINE_SPECIES[cr.speciesId].name, false, true);
          this.audio.playSwordHit();
          if (this.playerHp <= 0) {
            this.triggerGameOver(`Overwhelmed by ${MARINE_SPECIES[cr.speciesId].name} in the deep!`);
            return;
          }
        }
      }

      // Step all 3 V14 Underwater Bosses
      for (const bId of ABYSS_BOSS_ORDER) {
        const b = this.abyssBosses[bId];
        const spec = ABYSS_BOSSES[bId];
        if (Math.hypot(this.playerX - spec.homeX, this.playerZ - spec.homeZ) > 220) continue;
        const bRes = stepAbyssBoss(b, {
          playerX: this.playerX,
          playerY: this.playerY,
          playerZ: this.playerZ,
          playerSubmerged: this.isDiving,
          dt: stepDt,
        });
        if (bRes.shroudTriggered || bRes.shockwaveTriggered) {
          this.audio.playAbyssBossRoar();
          this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.55);
          this.spawnBurst(b.x, b.y, b.z, 26, spec.accentHex, 8.5, 1.1, 0.9);
        }
        if (bRes.playerDamage > 0 && this.isDiving) {
          const diveStats = computeAbyssDiveStats(this.progression);
          const dmg = Math.max(4, Math.round(bRes.playerDamage * (1 - diveStats.pressureResist * 0.35)));
          this.playerHp = Math.max(0, this.playerHp - dmg);
          this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.45);
          this.pushDamageFeedback(dmg, bRes.hitLabel ?? spec.name, true, true);
          this.audio.playAbyssBossRoar();
          if (this.playerHp <= 0) {
            this.triggerGameOver(`Defeated by ${spec.name} beneath the waves!`);
            return;
          }
        }
      }
    }

    if (this.abyssRig) {
      updateAbyssWorldVisuals(this.abyssRig, {
        elapsed: this.elapsed,
        playerX: this.playerX,
        playerY: this.playerY,
        playerZ: this.playerZ,
        isDiving: this.isDiving,
        collectedSalvageIds: this.progression.abyss.collectedSalvageIds,
        solvedPuzzleIds: this.progression.abyss.solvedPuzzleIds,
        sealSequenceProgress: this.progression.abyss.sealSequenceProgress,
        celestialDialValues: this.progression.abyss.celestialDialValues,
        energyChannelsLit: this.progression.abyss.energyChannelsLit,
        creatures: this.abyssCreatures,
        bosses: this.abyssBosses,
      });
    }
  }

  private damageAbyssCreature(cr: MarineCreatureRuntime, rawDamage: number): void {
    const spec = MARINE_SPECIES[cr.speciesId];
    cr.threatened = true;
    cr.hp = Math.max(0, cr.hp - rawDamage);
    this.spawnBurst(cr.x, cr.y, cr.z, 10, spec.accentHex, 4.5, 0.45, 0.5);
    this.pushDamageFeedback(Math.round(rawDamage), spec.name, false, false);
    if (cr.hp <= 0) {
      cr.alive = false;
      cr.respawnTimer = 65;
      const gold = spec.sizeClass === 'large' ? 75 : 42;
      const xp = spec.discoveryXp;
      this.progression.gold += gold;
      awardXp(this.progression, xp);
      recordMarineDiscovery(this.progression, cr.speciesId, cr.biomeId);
      this.notify(`${spec.name} Defeated!`, `+${gold} Gold · +${xp} XP`, 'gold');
      this.saveProgress();
    }
  }

  private hitAbyssBoss(bossId: AbyssBossId, rawDamage: number): void {
    const b = this.abyssBosses[bossId];
    const spec = ABYSS_BOSSES[bossId];
    const res = applyDamageToAbyssBoss(this.progression, b, rawDamage);
    if (res.damageDealt <= 0) return;

    this.simHitstop = 0.035;
    this.spawnBurst(b.x, b.y, b.z, 16, spec.accentHex, 6.2, 0.75, 0.7);
    this.pushDamageFeedback(
      res.damageDealt,
      b.shieldActive ? `${spec.name} (Shielded)` : spec.name,
      b.phase === 'vulnerable',
      false,
    );

    if (res.defeatedNow) {
      awardXp(this.progression, res.rewardXp);
      if (
        bossId === 'abyssal_warden' &&
        this.progression.abyss.solvedPuzzleIds.length >= ABYSS_PUZZLE_ORDER.length
      ) {
        unlockAchievement(this.progression, 'cathedral_keeper');
      }
      evaluateCaptainTitleUnlocks(this.progression);
      this.audio.playTreasureFanfare();
      this.audio.playAbyssBossRoar();
      this.spawnBurst(b.x, b.y, b.z, 36, 0xfbbf24, 9.5, 1.4, 1.0);
      this.notify(
        `${spec.name} Vanquished!`,
        `+${res.rewardGold} Gold · +${res.rewardXp} XP${res.firstKill ? ' · First Kill Legend!' : ''}`,
        'gold',
      );
      this.saveProgress();
      this.emitHudSnapshot();
    }
  }

  public purchaseAbyssEquipmentAction(equipmentId: AbyssEquipmentId): void {
    const res = purchaseAbyssEquipment(this.progression, equipmentId);
    this.audio.playUiClick();
    if (!res.ok) {
      this.notify('Dive Gear Outfitter', res.message, 'danger');
      this.emitHudSnapshot();
      return;
    }
    const stats = computeAbyssDiveStats(this.progression);
    this.playerOxygen = Math.max(this.playerOxygen, stats.maxOxygen);
    this.audio.playCoinClink();
    this.notify('Dive Equipment Acquired', res.message, 'gold');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public equipDivingSuitAction(tier: DivingSuitTier): void {
    const res = equipDivingSuit(this.progression, tier);
    this.audio.playUiClick();
    if (!res.ok) {
      this.notify('Diving Suit', res.message, 'danger');
      this.emitHudSnapshot();
      return;
    }
    const stats = computeAbyssDiveStats(this.progression);
    this.playerOxygen = Math.min(this.playerOxygen, stats.maxOxygen);
    this.notify('Diving Suit Equipped', res.message, 'info');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public startAbyssExpeditionAction(expeditionId: AbyssExpeditionId): void {
    const res = startAbyssExpedition(this.progression, expeditionId);
    this.audio.playLogbookPage();
    this.notify('Underwater Expedition', res.message, res.ok ? 'quest' : 'info');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public triggerAbyssSonarAction(): void {
    const stats = computeAbyssDiveStats(this.progression);
    if (!stats.hasSonar) {
      this.notify(
        'Sonar Device Required',
        'Purchase the Acoustic Sonar Pulse Device in Abyssal Dive Gear [B].',
        'info',
      );
      return;
    }
    if (this.abyssSonarCooldown > 0) return;

    this.abyssSonarCooldown = 3.5;
    this.audio.playSonarPing();
    const ping = runAbyssSonarPing({
      x: this.playerX,
      y: this.playerY,
      z: this.playerZ,
      progression: this.progression,
      bosses: this.abyssBosses,
    });
    this.abyssLastSonarPing = ping;
    if (ping) {
      this.spawnBurst(this.playerX, this.playerY + 1.2, this.playerZ, 14, 0x38bdf8, 5.2, 0.55, 0.65);
      this.notify(
        `Sonar Lock: ${ping.label}`,
        `${ping.distance}m away · Depth -${ping.depthMeters}m`,
        'discovery',
      );
    } else {
      this.notify('Sonar Pulse Clear', `No uncharted targets within ${stats.sonarRange}m.`, 'info');
    }
    this.emitHudSnapshot();
  }

  public deployToDivingBellAction(bellId: string): void {
    const bell = DIVING_BELL_STATIONS.find((b) => b.id === bellId);
    if (!bell) return;
    if (!this.progression.abyss.unlockedDivingBellIds.includes(bell.id)) {
      this.notify('Diving Bell Locked', `Discover ${ABYSS_BIOMES[bell.biomeId].name} first to unlock this bell.`, 'danger');
      return;
    }
    // Moor ship cleanly beside the surface buoy and deploy diver smoothly beneath the Diving Bell!
    this.controlMode = 'foot';
    this.aboardShip = false;
    this.boardingTargetId = null;
    this.ship.x = bell.x + 16;
    this.ship.z = bell.z + 10;
    this.ship.speed = 0;
    this.ship.sailDeployment = 0;
    this.ship.anchorDropped = true;

    const biome = ABYSS_BIOMES[bell.biomeId];
    this.playerX = bell.x - 2.6;
    this.playerY = bell.bellY - 1.2;
    this.playerZ = bell.z - 2.6;
    this.playerVy = 0;
    this.inWater = true;
    this.isDiving = true;
    this.underwaterDepth = Math.max(1, Math.abs(this.playerY));
    const faceYaw = Math.atan2(biome.centerX - this.playerX, biome.centerZ - this.playerZ);
    this.playerHeading = faceYaw;
    this.camYaw = faceYaw;
    this.camPitch = 0.22;
    this.camPos.set(
      this.playerX - Math.sin(faceYaw) * 7.2,
      this.playerY + 2.4,
      this.playerZ - Math.cos(faceYaw) * 7.2,
    );
    this.camLook.set(
      this.playerX + Math.sin(faceYaw) * 6.0,
      this.playerY + 0.6,
      this.playerZ + Math.cos(faceYaw) * 6.0,
    );
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
    const stats = computeAbyssDiveStats(this.progression);
    this.playerOxygen = stats.maxOxygen;
    if (stats.hasLantern) this.lanternOn = true;

    this.audio.playShipBell();
    this.audio.playBubbleBurst();
    this.notify(
      `Deployed to ${bell.name}`,
      `${ABYSS_BIOMES[bell.biomeId].name} · Hold [C] to dive deeper, [Space] to ascend, [X] Sonar.`,
      'discovery',
    );
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public fastSurfaceFromAbyssAction(): void {
    const stats = computeAbyssDiveStats(this.progression);
    if (!this.isDiving && !this.inWater) {
      this.notify('Surface Recall', 'Already above the waves.', 'info');
      return;
    }
    if (!stats.hasComms) {
      this.notify('Diving Bell Relay Required', 'Purchase Acoustic Diving Bell Relay [B] for instant emergency surfacing.', 'info');
      return;
    }
    this.playerY = 0.0;
    this.playerVy = 0;
    this.underwaterDepth = 0;
    this.isDiving = false;
    this.playerOxygen = stats.maxOxygen;
    this.progression.abyss.emergencyAscents += 1;
    this.audio.playBubbleBurst();
    this.notify('Emergency Surface Recall', 'Surfaced safely with full oxygen reserve.', 'discovery');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  /* ==================== V15 LEGACY OF THE SEVEN SEAS SIMULATION & ACTIONS ==================== */

  private updateSevenSeasWorld(dt: number): void {
    this.sevenSeasTickAccum += dt;
    if (this.sevenSeasTickAccum < 0.65) return;
    this.sevenSeasTickAccum = 0;

    const seaId = getSevenSeaAtCoord(this.playerX, this.playerZ, this.underwaterDepth);
    if (seaId !== this.lastSevenSeaId) {
      this.lastSevenSeaId = seaId;
      const res = recordSevenSeaDiscovery(this.progression, seaId);
      evaluateCaptainTitleUnlocks(this.progression);
      if (res.discoveredNow) {
        this.audio.playDiscoveryChime();
        this.notify(
          `Charted ${res.sea.numeral}: ${res.sea.name}`,
          `${res.sea.subtitle} · +120 XP`,
          'discovery',
        );
        this.saveProgress();
        this.emitHudSnapshot();
      } else {
        this.notify(
          `Entering ${res.sea.numeral}: ${res.sea.name}`,
          res.sea.politicalIdentity,
          'info',
        );
      }
    }
  }

  public performDiplomacyAction(
    powerId: PoliticalPowerId,
    actionId: DiplomaticActionId,
    targetPowerId?: PoliticalPowerId,
  ): void {
    const res = performDiplomaticAction(this.progression, powerId, actionId, targetPowerId);
    this.audio.playUiClick();
    if (!res.ok) {
      this.notify('Diplomatic Chamber', res.message, 'danger');
      this.emitHudSnapshot();
      return;
    }
    evaluateCaptainTitleUnlocks(this.progression);
    this.audio.playLogbookPage();
    this.notify('Diplomatic Dispatch', res.message, 'quest');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public signMaritimeTreatyAction(
    treatyType: TreatyType,
    powerA: PoliticalPowerId,
    powerB: PoliticalPowerId,
  ): void {
    const res = proposeMaritimeTreaty(this.progression, treatyType, powerA, powerB);
    this.audio.playUiClick();
    if (!res.ok) {
      this.notify('Treaty Desk', res.message, 'danger');
      this.emitHudSnapshot();
      return;
    }
    evaluateCaptainTitleUnlocks(this.progression);
    this.audio.playTreasureFanfare();
    this.notify('Maritime Treaty Ratified', res.message, 'gold');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public violateMaritimeTreatyAction(treatyId: string, reason: string): void {
    const res = violateTreaty(this.progression, treatyId, reason);
    this.audio.playUiClick();
    if (!res.ok) {
      this.notify('Treaty Desk', res.message, 'info');
      this.emitHudSnapshot();
      return;
    }
    evaluateCaptainTitleUnlocks(this.progression);
    this.notify('Treaty Breached', res.message, 'danger');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public acceptSevenSeasContractAction(contractId: string): void {
    const res = acceptInternationalTradeContract(this.progression, contractId);
    this.audio.playUiClick();
    this.notify('International Trade', res.message, res.ok ? 'quest' : 'danger');
    if (res.ok) this.saveProgress();
    this.emitHudSnapshot();
  }

  public completeSevenSeasContractAction(contractId: string): void {
    const res = completeInternationalTradeContract(this.progression, contractId);
    this.audio.playUiClick();
    if (!res.ok) {
      this.notify('Trade Contract', res.message, 'danger');
      this.emitHudSnapshot();
      return;
    }
    evaluateCaptainTitleUnlocks(this.progression);
    this.audio.playCoinClink();
    this.notify('International Trade Fulfilled', res.message, 'gold');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public resolvePoliticalConflictAction(
    conflictId: string,
    supportedPowerId?: PoliticalPowerId,
  ): void {
    const res = resolvePoliticalConflict(this.progression, conflictId, supportedPowerId);
    this.audio.playUiClick();
    if (!res.ok) {
      this.notify('Maritime Conflict', res.message, 'info');
      this.emitHudSnapshot();
      return;
    }
    evaluateCaptainTitleUnlocks(this.progression);
    this.audio.playTreasureFanfare();
    this.notify('Political Conflict Resolved', res.message, 'gold');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public progressAccordObjectiveAction(chapterId: AccordChapterId, objectiveId: string): void {
    const res = progressAccordObjective(this.progression, chapterId, objectiveId);
    this.audio.playUiClick();
    if (!res.progressedNow) {
      this.emitHudSnapshot();
      return;
    }
    evaluateCaptainTitleUnlocks(this.progression);
    if (res.chapterCompletedNow) {
      this.audio.playTreasureFanfare();
      this.notify(
        'Seven Seas Accord Chapter Completed!',
        `+${res.rewardGold} Gold · +${res.rewardXp} XP`,
        'gold',
      );
    } else {
      this.audio.playLogbookPage();
      this.notify('Accord Objective Recorded', 'Diplomatic progress logged in the Seven Seas Accord.', 'quest');
    }
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public makeAccordChoiceAction(choiceId: AccordChoiceId, optionId: string): void {
    const res = makeAccordStoryChoice(this.progression, choiceId, optionId);
    this.audio.playUiClick();
    if (!res.ok) {
      this.notify('Seven Seas Accord', res.message, 'info');
      this.emitHudSnapshot();
      return;
    }
    evaluateCaptainTitleUnlocks(this.progression);
    this.audio.playDiscoveryChime();
    this.notify('World-Shaping Decision Recorded', res.message, 'gold');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public finalizeAccordEndingAction(endingId?: AccordEndingId): void {
    const res = finalizeSevenSeasEnding(this.progression, endingId);
    this.audio.playUiClick();
    if (!res.ok) {
      this.notify('Seven Seas Accord Summit', res.message, 'danger');
      this.emitHudSnapshot();
      return;
    }
    evaluateCaptainTitleUnlocks(this.progression);
    this.audio.playTreasureFanfare();
    this.notify('The Seven Seas Accord Sealed!', res.message, 'gold');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  /* ======================== V19: THE VEIL OF STARS RUNTIME & ACTIONS ======================== */

  private evaluateVeilAchievementsAndTitles(): void {
    const v = this.progression.veilOfStars;
    if (v.discoveredHiddenIslands.length >= 1) {
      const a = unlockAchievement(this.progression, 'veil_voyager');
      if (a.unlocked && a.title) {
        this.notify(`Achievement Unlocked: ${a.title}`, 'Entered The Veil of Stars.', 'discovery');
      }
    }
    if (v.discoveredConstellations.length >= 4) {
      const a = unlockAchievement(this.progression, 'star_navigator');
      if (a.unlocked && a.title) {
        this.notify(`Achievement Unlocked: ${a.title}`, 'Mastered celestial constellation navigation.', 'discovery');
      }
    }
    if (v.exploredTidalCaveIds.length >= 1) {
      const a = unlockAchievement(this.progression, 'tide_walker');
      if (a.unlocked && a.title) {
        this.notify(`Achievement Unlocked: ${a.title}`, 'Unlocked the secrets of Moonwake Tides.', 'discovery');
      }
    }
    if (v.completedChapters.length >= 6 && Boolean(v.endingChoice)) {
      const a = unlockAchievement(this.progression, 'last_light_keeper');
      if (a.unlocked && a.title) {
        this.notify(`Achievement Unlocked: ${a.title}`, 'Completed The Cartographer’s Last Light.', 'gold');
      }
    }
    evaluateCaptainTitleUnlocks(this.progression);
  }

  private updateVeilOfStarsWorld(dt: number): void {
    const v = this.progression.veilOfStars;
    const eqBonuses = getShipEquipmentBonuses(this.progression);
    const chartRangeBonus = eqBonuses.hasStarChartTable ? 42 : 0;

    // 1. Hidden Veil Island Discovery by sailing proximity (bonus range with Star Chart Table / tracked constellation)
    for (const islandId of VEIL_ISLAND_IDS) {
      if (v.discoveredHiddenIslands.includes(islandId)) continue;
      const spec = VEIL_HIDDEN_DISCOVERIES[islandId];
      if (!spec) continue;
      const isl = ISLANDS.find((i) => i.id === islandId);
      if (!isl) continue;
      const trackingBonus = v.trackedConstellationId === spec.constellationId ? 48 : 0;
      const d = Math.hypot(this.playerX - isl.x, this.playerZ - isl.z);
      if (d <= spec.revealRadius + chartRangeBonus + trackingBonus) {
        const method =
          v.trackedConstellationId === spec.constellationId ? 'celestial_navigation' : 'ocean_landmark';
        const res = discoverHiddenVeilIsland(this.progression, islandId, method);
        if (res.discovered) {
          this.audio.playDiscoveryChime();
          this.spawnBurst(isl.x, 12, isl.z, 26, 0x8beeff, 9.0, 1.3, 1.0);
          this.notify(`Hidden Island Discovered: ${spec.name}!`, res.message, 'discovery');
          this.evaluateVeilAchievementsAndTitles();
          this.saveProgress();
          this.emitHudSnapshot();
        }
      }
    }

    // 2. Broken Constellation Swirling Ocean Currents (actively push ship when unanchored)
    if (this.aboardShip && !this.ship.anchorDropped) {
      const restoredBeacon = v.restoredLighthouseIds.includes('act_broken_constellation_spire');
      const cur = computeVeilCurrentVector(this.ship.x, this.ship.z, restoredBeacon);
      if (cur.vx !== 0 || cur.vz !== 0) {
        this.ship.x += cur.vx * dt * 1.45;
        this.ship.z += cur.vz * dt * 1.45;
      }
    }

    // 3. Anti-Trap Moonwake Tidal Vault Buoyancy Safety
    // If tide rises while player is standing inside Moonwake Tidal Vault depression (1004, 602),
    // gently lift player to safe buoyant surface height so they swim smoothly out and never get trapped.
    if (!this.aboardShip) {
      const distVault = Math.hypot(this.playerX - 1004, this.playerZ - 602);
      if (distVault < 15) {
        const tide = computeTideState(this.timeOfDay, this.progression.livingWorld.worldDay);
        if (!tide.lowTidePassagesOpen && this.playerY < tide.waterOffsetMeters + 0.35) {
          this.playerY = THREE.MathUtils.lerp(this.playerY, tide.waterOffsetMeters + 0.55, Math.min(1, dt * 4.5));
          this.playerVy = Math.max(0, this.playerVy);
        }
      }
    }
  }

  public trackVeilConstellationAction(constellationId: ConstellationId | null): void {
    const res = trackConstellation(this.progression, constellationId);
    this.audio.playUiClick();
    if (!res.ok) {
      this.notify('Astral Compass', res.message, 'info');
    } else {
      this.audio.playDiscoveryChime();
      this.notify('Astral Compass Bearing', res.message, 'discovery');
    }
    this.evaluateVeilAchievementsAndTitles();
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public talkVeilCharacterAction(characterId: VeilCharacterId): void {
    const res = talkToVeilCharacter(this.progression, characterId);
    this.audio.playLogbookPage();
    this.notify(res.character.name, res.dialogueText, 'quest');
    if (res.completedChapters.length > 0) {
      this.audio.playTreasureFanfare();
      this.notify(
        `Veil Campaign Chapter ${res.completedChapters.join(', ')} Complete!`,
        'New celestial gear & constellations unlocked.',
        'gold',
      );
    }
    this.evaluateVeilAchievementsAndTitles();
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public completeVeilActivityAction(activityId: string): void {
    const tide = computeTideState(this.timeOfDay, this.progression.livingWorld.worldDay);
    const res = completeVeilActivity(this.progression, activityId, tide);
    if (!res.ok) {
      this.audio.playUiClick();
      this.notify(res.blockedByTide ? 'Tidal Window Closed' : 'Veil Expedition', res.message, 'info');
      this.emitHudSnapshot();
      return;
    }
    this.audio.playTreasureFanfare();
    const site = VEIL_ACTIVITY_SITES.find((s) => s.id === activityId);
    if (site) {
      this.spawnBurst(site.x, 3.2, site.z, 24, 0x8ef2ff, 6.8, 1.0, 0.9);
    }
    this.notify('Veil Expedition Recorded', res.message, 'gold');
    this.evaluateVeilAchievementsAndTitles();
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public rotateStarfallPillarAction(pillarIndex: 0 | 1 | 2): void {
    const res = rotateStarfallPillar(this.progression, pillarIndex);
    if (res.solvedNow) {
      this.audio.playTreasureFanfare();
      this.spawnBurst(744, 6.0, 526, 32, 0x99f6ff, 8.5, 1.2, 1.0);
      this.notify('Starfall Pillars Aligned!', res.message, 'gold');
    } else {
      this.audio.playUiClick();
      this.notify('Starfall Stone Pillar', res.message, 'info');
    }
    this.evaluateVeilAchievementsAndTitles();
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public rotateObservatoryDialAction(dialIndex: 0 | 1 | 2): void {
    const res = rotateObservatoryDial(this.progression, dialIndex);
    if (res.solvedNow) {
      this.audio.playTreasureFanfare();
      this.spawnBurst(1120, 14.0, 916, 40, 0xffe082, 10.0, 1.4, 1.1);
      this.notify('Grand Astral Orrery Unlocked!', res.message, 'gold');
    } else {
      this.audio.playUiClick();
      this.notify('Astral Orrery Ring', res.message, 'info');
    }
    this.evaluateVeilAchievementsAndTitles();
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public resolveVeilEncounterAction(
    encounterId: VeilEncounterId,
    mode: 'defeated' | 'negotiated',
  ): void {
    const res = resolveVeilEncounter(this.progression, encounterId, mode);
    if (!res.ok) {
      this.audio.playUiClick();
      this.notify('Veil Encounter', res.message, 'info');
      this.emitHudSnapshot();
      return;
    }
    if (this.world.veil?.encounters[encounterId]) {
      this.world.veil.encounters[encounterId].resolved = true;
      if (mode === 'defeated') {
        this.world.veil.encounters[encounterId].alive = false;
        this.world.veil.encounters[encounterId].hp = 0;
      }
    }
    this.audio.playTreasureFanfare();
    this.notify(
      mode === 'negotiated' ? 'Diplomatic Parley Succeeded' : 'Veil Encounter Victory!',
      res.message,
      'gold',
    );
    this.evaluateVeilAchievementsAndTitles();
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public chooseVeilEndingAction(choice: VeilCampaignEndingChoice): void {
    const res = chooseVeilEnding(this.progression, choice);
    if (!res.ok) {
      this.audio.playUiClick();
      this.notify("The Cartographer's Last Light", res.message, 'info');
      this.emitHudSnapshot();
      return;
    }
    this.audio.playTreasureFanfare();
    this.notify("The Cartographer's Last Light Complete!", res.message, 'gold');
    this.evaluateVeilAchievementsAndTitles();
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public claimVeilSoloChallengeAction(challengeId: string): void {
    const res = claimVeilSoloChallenge(this.progression, challengeId);
    if (!res.ok) {
      this.audio.playUiClick();
      this.notify('Veil Solo Challenge', res.message, 'info');
      this.emitHudSnapshot();
      return;
    }
    this.audio.playTreasureFanfare();
    this.notify('Veil Solo Challenge Claimed!', res.message, 'gold');
    this.evaluateVeilAchievementsAndTitles();
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public waitForTideWindowAction(targetHour: number, label: string): void {
    this.setTimeOfDay(targetHour);
    this.audio.playShipBell();
    this.notify('Astral Chronometer', `Waited at anchor until ${label}.`, 'info');
    this.emitHudSnapshot();
  }

  /* ======================== V23 GRAND ADVENTURE DIRECTOR HOOKS & ACTIONS ======================== */

  private handleAdventureSalvageHook(kind: 'shipwreck' | 'treasure' | 'underwater_relic' | 'island_site'): void {
    const res = onAdventureSalvageOrRelic(this.progression, kind);
    if (res.optionalBonusMessage) {
      this.notify('Adventure Bonus Discovery', res.optionalBonusMessage, 'gold');
    }
    if (res.updated && res.message) {
      this.notify(
        res.stageCompleted ? 'Adventure Stage Complete!' : 'Adventure Progress',
        res.message,
        res.stageCompleted ? 'quest' : 'discovery',
      );
    }
    const ivEventKind =
      kind === 'treasure'
        ? 'dig_treasure'
        : kind === 'underwater_relic'
          ? 'underwater_dive'
          : 'inspect_checkpoint';
    const ivRes = progressInfiniteVoyageByEvent(this.progression, {
      kind: ivEventKind,
      x: this.playerX,
      z: this.playerZ,
      depthMeters: this.underwaterDepth,
    });
    if (ivRes.advanced) {
      this.notify(
        ivRes.readyToClaim ? 'Infinite Voyage Ready to Claim!' : 'Infinite Voyage Progress',
        ivRes.completedStepTitle ?? 'Objective updated!',
        ivRes.readyToClaim ? 'gold' : 'quest',
      );
    }
  }

  private updateAdventureDirector(dt: number): void {
    const advWp = getActiveAdventureWaypoint(this.progression);
    const ivStep = !advWp
      ? getActiveObjectiveStep(this.progression.infiniteVoyages?.activeVoyage ?? null)
      : null;
    const wp = advWp
      ? { x: advWp.x, z: advWp.z, requiresUnderwaterDepth: advWp.requiresUnderwaterDepth }
      : ivStep
        ? { x: ivStep.x, z: ivStep.z, requiresUnderwaterDepth: Boolean(ivStep.requiredDepth) }
        : null;
    if (wp) {
      if (!this.adventureBeaconGroup) {
        const g = new THREE.Group();
        const ringGeo = new THREE.TorusGeometry(4.2, 0.24, 10, 32);
        ringGeo.rotateX(Math.PI / 2);
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0xf4c95d,
          transparent: true,
          opacity: 0.78,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.y = 1.6;
        g.add(ring);

        const beamGeo = new THREE.CylinderGeometry(0.42, 1.05, 42, 12, 1, true);
        const beamMat = new THREE.MeshBasicMaterial({
          color: 0xffe48f,
          transparent: true,
          opacity: 0.2,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const beam = new THREE.Mesh(beamGeo, beamMat);
        beam.position.y = 21;
        g.add(beam);

        this.scene.add(g);
        this.adventureBeaconGroup = g;
      }
      this.adventureBeaconGroup.visible = true;
      const baseY = wp.requiresUnderwaterDepth ? 0.5 : Math.max(0.8, getTerrainHeightAt(wp.x, wp.z).height);
      this.adventureBeaconGroup.position.set(wp.x, baseY + Math.sin(this.elapsed * 2.2) * 0.45, wp.z);
      this.adventureBeaconGroup.rotation.y += dt * 0.85;
    } else if (this.adventureBeaconGroup) {
      this.adventureBeaconGroup.visible = false;
    }

    this.adventureCheckAccum += dt;
    if (this.adventureCheckAccum < 0.35) return;
    this.adventureCheckAccum = 0;

    const locRes = onAdventureLocationUpdated(
      this.progression,
      this.playerX,
      this.playerZ,
      this.playerY,
      this.inWater || this.isDiving,
    );
    if (locRes.updated && locRes.message) {
      if (locRes.stageCompleted) {
        this.audio.playTreasureFanfare();
        this.spawnBurst(this.playerX, Math.max(1.5, this.playerY + 1.5), this.playerZ, 24, 0xf6cf65, 6.4, 0.9, 0.9);
      } else {
        this.audio.playDiscoveryChime();
      }
      this.notify(
        locRes.stageCompleted ? 'Adventure Stage Complete!' : 'Adventure Site Reached',
        locRes.message,
        locRes.stageCompleted ? 'gold' : 'quest',
      );
      this.saveProgress();
      this.emitHudSnapshot();
    }

    // V25 Infinite Voyage proximity & diving progress
    if (this.progression.infiniteVoyages?.activeVoyage) {
      const ivLoc = progressInfiniteVoyageByEvent(this.progression, {
        kind: this.isDiving ? 'underwater_dive' : 'reach_location',
        x: this.playerX,
        z: this.playerZ,
        depthMeters: this.underwaterDepth,
      });
      if (ivLoc.advanced) {
        this.audio.playDiscoveryChime();
        this.notify(
          ivLoc.readyToClaim ? 'Infinite Voyage Complete!' : 'Voyage Waypoint Reached',
          ivLoc.completedStepTitle ?? 'Objective updated!',
          ivLoc.readyToClaim ? 'gold' : 'quest',
        );
        this.saveProgress();
        this.emitHudSnapshot();
      }
    }
  }

  public acceptGrandAdventureAction(adventureId: GrandAdventureId): void {
    const res = acceptGrandAdventure(this.progression, adventureId);
    if (!res.ok) {
      this.audio.playUiClick();
      this.notify('Expedition Preparation', res.message, 'danger');
      this.emitHudSnapshot();
      return;
    }
    this.audio.playDiscoveryChime();
    this.notify('Grand Adventure Accepted', res.message, 'quest');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public launchGrandAdventureAction(adventureId: GrandAdventureId): void {
    const res = launchGrandAdventureFromPrep(this.progression, adventureId);
    if (!res.ok) {
      this.audio.playUiClick();
      this.notify('Cannot Launch Yet', res.message, 'danger');
      this.emitHudSnapshot();
      return;
    }
    this.audio.playShipBell();
    this.notify('Grand Expedition Underway!', res.message, 'gold');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public pauseGrandAdventureAction(): void {
    const res = pauseGrandAdventure(this.progression);
    this.audio.playUiClick();
    this.notify('Grand Adventure', res.message, 'info');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public resumeGrandAdventureAction(adventureId: GrandAdventureId): void {
    const res = resumeGrandAdventure(this.progression, adventureId);
    this.audio.playShipBell();
    this.notify('Grand Adventure Resumed', res.message, 'quest');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public abandonGrandAdventureAction(adventureId: GrandAdventureId): void {
    const res = abandonGrandAdventure(this.progression, adventureId);
    this.audio.playUiClick();
    this.notify('Grand Adventure', res.message, 'info');
    this.saveProgress();
    this.emitHudSnapshot();
  }

  public submitAdventurePuzzleAction(answer: string[]): { solved: boolean; message: string } {
    const res = submitAdventurePuzzleAttempt(this.progression, answer);
    if (res.solved) {
      this.audio.playTreasureFanfare();
      this.notify('Puzzle Solved!', res.message, 'gold');
      this.saveProgress();
      this.emitHudSnapshot();
    } else {
      this.audio.playUiClick();
      this.notify('Clue Mismatch', res.message, 'info');
    }
    return { solved: res.solved, message: res.message };
  }

  public resolveAdventureDecisionAction(optionId: string): { ok: boolean; message: string; adventureCompleted: boolean } {
    const res = resolveAdventureDecision(this.progression, optionId);
    if (res.ok) {
      this.audio.playTreasureFanfare();
      this.notify(
        res.adventureCompleted ? 'Grand Adventure Complete!' : 'Fateful Choice Recorded',
        res.message,
        'gold',
      );
      this.saveProgress();
      this.emitHudSnapshot();
    } else {
      this.audio.playUiClick();
      this.notify('Adventure Decision', res.message, 'danger');
    }
    return res;
  }

  public startAdventureBossAction(): void {
    const res = startOrGetAdventureBossEncounter(this.progression);
    if (!res.ok && res.message) {
      this.notify('Boss Encounter', res.message, 'danger');
    } else {
      this.audio.playShipBell();
    }
    this.emitHudSnapshot();
  }

  public executeAdventureBossTurnAction(action: BossTacticalAction): {
    ok: boolean;
    victory: boolean;
    defeated: boolean;
    log: string;
  } {
    const res = executeAdventureBossTurn(this.progression, action);
    if (res.victory) {
      this.audio.playTreasureFanfare();
      this.notify('Adventure Boss Defeated!', res.log, 'gold');
    } else if (res.defeated) {
      this.audio.playExplosion();
      this.notify('Tactical Retreat', res.log, 'danger');
    } else if (res.ok) {
      this.audio.playCannonFire();
    }
    this.saveProgress();
    this.emitHudSnapshot();
    return { ok: res.ok, victory: res.victory, defeated: res.defeated, log: res.log };
  }

  // ============================================================================
  // V24 THE LIVING WORLD — CENTRAL DIRECTOR TICK & PLAYER ACTIONS
  // ============================================================================

  private updateWorldSimulationDirector(dt: number): void {
    this.worldSimTickAccum += dt;
    if (this.worldSimTickAccum < 1.0) return;
    const stepDt = this.worldSimTickAccum;
    this.worldSimTickAccum = 0;

    const currentRegionId = getRegionAtCoord(this.playerX, this.playerZ);
    const res = stepWorldSimulationDirector(this.progression, {
      dtSec: stepDt,
      timeOfDay: this.timeOfDay,
      weather: this.weather,
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerRegionId: currentRegionId,
    });

    if (res.announcements.length > 0 && !this.uiOverlayOpen) {
      this.notify('Maritime Traffic Update', res.announcements[0], 'info');
    }
  }

  public acceptLocalOpportunityAction(oppId: string): { ok: boolean; message: string } {
    const res = acceptLocalOpportunity(this.progression, oppId);
    this.audio.playUiClick();
    this.notify(res.ok ? 'Harbor Opportunity Accepted' : 'Harbor Notice', res.message, res.ok ? 'quest' : 'info');
    if (res.ok) {
      this.saveProgress();
      this.emitHudSnapshot();
    }
    return res;
  }

  public fulfillHarborRepairAction(oppId: string): { ok: boolean; message: string } {
    const res = fulfillHarborRepairOpportunity(this.progression, oppId);
    if (res.ok) {
      const lvl = awardXp(this.progression, 0); // sync level/rank after XP added
      this.audio.playTreasureFanfare();
      this.notify(
        'Harbor Repaired!',
        `${res.message}${lvl.leveledUp ? ` · Rank Up: ${this.progression.rankTitle}!` : ''}`,
        'gold',
      );
      this.saveProgress();
      this.emitHudSnapshot();
    } else {
      this.audio.playUiClick();
      this.notify('Harbor Repair', res.message, 'danger');
    }
    return { ok: res.ok, message: res.message };
  }

  public claimLocalOpportunityAction(oppId: string): { ok: boolean; message: string } {
    const res = claimLocalOpportunity(this.progression, oppId);
    if (res.ok) {
      awardXp(this.progression, 0);
      this.audio.playTreasureFanfare();
      this.notify('Local Opportunity Complete!', res.message, 'gold');
      this.saveProgress();
      this.emitHudSnapshot();
    } else {
      this.audio.playUiClick();
      this.notify('Local Opportunity', res.message, 'info');
    }
    return { ok: res.ok, message: res.message };
  }

  public observeWildlifeAction(zoneId: string): { ok: boolean; message: string } {
    const res = onWorldSimWildlifeObserved(this.progression, zoneId);
    if (res.ok) {
      if (res.newlyObserved) {
        awardXp(this.progression, 0);
        this.audio.playDiscoveryChime();
        this.notify('Wildlife Almanac Entry', res.message, 'discovery');
        this.saveProgress();
      } else {
        this.audio.playUiClick();
        this.notify('Wildlife Almanac', res.message, 'info');
      }
      this.emitHudSnapshot();
    }
    return { ok: res.ok, message: res.message };
  }

  // ============================================================================
  // V25 THE INFINITE VOYAGE — PROCEDURAL VOYAGE DIRECTOR ACTIONS
  // ============================================================================

  public acceptInfiniteVoyageAction(contractId: string): { ok: boolean; message: string } {
    const res = acceptInfiniteVoyage(this.progression, contractId);
    this.audio.playUiClick();
    if (res.ok) {
      this.audio.playShipBell();
      this.notify('Infinite Voyage Accepted', res.message, 'quest');
      this.saveProgress();
    } else {
      this.notify('Voyage Contract', res.message, 'danger');
    }
    this.emitHudSnapshot();
    return { ok: res.ok, message: res.message };
  }

  public declineInfiniteVoyageAction(contractId: string): { ok: boolean; message: string } {
    const res = declineInfiniteVoyage(this.progression, contractId);
    this.audio.playUiClick();
    this.notify('Contract Declined', res.message, 'info');
    if (res.ok) {
      this.saveProgress();
      this.emitHudSnapshot();
    }
    return res;
  }

  public refreshInfiniteVoyageBoardAction(): { ok: boolean; message: string } {
    const res = refreshInfiniteVoyageBoard(this.progression);
    this.audio.playUiClick();
    this.notify('Harbor Board Updated', res.message, 'info');
    this.saveProgress();
    this.emitHudSnapshot();
    return { ok: res.ok, message: res.message };
  }

  public abandonInfiniteVoyageAction(): { ok: boolean; message: string } {
    const res = abandonInfiniteVoyage(this.progression);
    this.audio.playUiClick();
    this.notify('Voyage Abandoned', res.message, 'info');
    if (res.ok) {
      this.saveProgress();
      this.emitHudSnapshot();
    }
    return res;
  }

  public revealInfiniteVoyageHintAction(): { ok: boolean; hint: string } {
    const res = revealInfiniteVoyageHint(this.progression);
    this.audio.playDiscoveryChime();
    this.notify('Navigator Clue', res.hint, 'discovery');
    if (res.ok) {
      this.saveProgress();
      this.emitHudSnapshot();
    }
    return res;
  }

  public resolveInfiniteVoyageCheckpointAction(): { ok: boolean; message: string } {
    const active = this.progression.infiniteVoyages?.activeVoyage;
    const step = getActiveObjectiveStep(active ?? null);
    if (!active || !step) {
      return { ok: false, message: 'No pending field checkpoint on your active voyage.' };
    }
    const dist = Math.round(Math.hypot(this.playerX - step.x, this.playerZ - step.z));
    if (dist > 110) {
      const msg = `Sail closer to ${step.destinationName} (${dist}m remaining) to investigate this checkpoint.`;
      this.notify('Too Far From Site', msg, 'info');
      return { ok: false, message: msg };
    }
    const res = progressInfiniteVoyageByEvent(this.progression, {
      kind: 'inspect_checkpoint',
      x: this.playerX,
      z: this.playerZ,
      depthMeters: this.underwaterDepth,
    });
    if (res.advanced) {
      this.audio.playDiscoveryChime();
      const msg = res.completedStepTitle ?? 'Field checkpoint completed.';
      this.notify(
        res.readyToClaim ? 'Voyage Ready to Claim!' : 'Checkpoint Resolved',
        msg,
        res.readyToClaim ? 'gold' : 'quest',
      );
      this.saveProgress();
      this.emitHudSnapshot();
      return { ok: true, message: msg };
    }
    return { ok: false, message: step.hintText };
  }

  public claimInfiniteVoyageRewardAction(): { ok: boolean; message: string } {
    const res = claimInfiniteVoyageReward(this.progression);
    if (res.ok) {
      const lvl = awardXp(this.progression, 0); // sync rank/level after XP applied
      this.audio.playTreasureFanfare();
      this.notify(
        'Infinite Voyage Complete!',
        `${res.message}${lvl.leveledUp ? ` · Rank Up: ${this.progression.rankTitle}!` : ''}`,
        'gold',
      );
      this.saveProgress();
      this.emitHudSnapshot();
    } else {
      this.audio.playUiClick();
      this.notify('Voyage Payout', res.message, 'danger');
    }
    return { ok: res.ok, message: res.message };
  }

  public dispose(): void {
    this.disposed = true;
    this.mpSceneSync?.clearAll();
    this.mpClient = null;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    this.renderer.domElement.removeEventListener('mousedown', this.onMouseDown);
    this.renderer.domElement.removeEventListener('contextmenu', this.onContextMenu);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored);

    // Dispose all scene GPU geometries and materials cleanly to prevent memory leaks
    const disposedGeos = new Set<THREE.BufferGeometry>();
    const disposedMats = new Set<THREE.Material>();
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Line) {
        if (obj.geometry && !disposedGeos.has(obj.geometry)) {
          obj.geometry.dispose();
          disposedGeos.add(obj.geometry);
        }
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m && !disposedMats.has(m)) {
            m.dispose();
            disposedMats.add(m);
          }
        }
      }
    });
    if (this.scene.environment) {
      this.scene.environment.dispose();
      this.scene.environment = null;
    }

    this.audio.dispose();
    this.textures.dispose();
    this.renderer.dispose();
  }
}
