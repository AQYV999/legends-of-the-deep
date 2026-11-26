import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PirateAudioEngine } from './audio';
import {
  ABYSSAL_LAIR,
  ISLANDS,
  QUESTS,
  TUTORIAL_STEPS,
  createInitialProgression,
} from './constants';
import {
  applyUpgradesToShipRig,
  buildAbyssalSerpent,
  buildEnemyShip,
  buildPirateCharacter,
  buildPlayerShip,
  buildSkeleton,
  type EnemyShipRig,
  type PirateCharacterRig,
  type PlayerShipRig,
  type SerpentRig,
  type SkeletonRig,
} from './models';
import {
  SAVE_STORAGE_KEY,
  advanceQuestProgress,
  applyShipDamage,
  awardXp,
  bailShipWater,
  collectTreasure,
  createInitialShipState,
  formatLocationLabel,
  getDockHeightAt,
  getTerrainHeightAt,
  getUpgradeStats,
  getWaveHeight,
  getWeatherStormFactor,
  parseSaveData,
  purchaseOrEquipUpgrade,
  purchaseTreasureMap,
  repairShipLeak,
  sellAllTreasures,
  serializeSaveData,
  stepShipPhysics,
} from './simulation';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';
import type {
  AudioSettings,
  ControlMode,
  GameMode,
  HudSnapshot,
  IslandId,
  NpcId,
  ProgressionState,
  ShipPhysicsState,
  ToastNotification,
  TreasureTier,
  WeaponKind,
  WeatherKind,
  WindState,
} from './types';
import { buildGameWorld, type WorldHandles } from './worldBuilder';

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
  onOpenOverlay: (overlay: 'map' | 'inventory' | 'quests' | null) => void;
  onModeChange: (mode: GameMode) => void;
}

// Module-scope reusable scratch math objects (zero per-frame GC)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');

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

  // Camera state
  private camYaw = 0.62;
  private camPitch = 0.28;
  private camPos = new THREE.Vector3(-12, 16, 46);
  private camLook = new THREE.Vector3(10, 4, 24);
  private isPointerLocked = false;
  private isRightDragging = false;
  private lastMouseX = 0;
  private lastMouseY = 0;

  // Ship rig & Cannon state
  private shipRig!: PlayerShipRig;
  private activeCannonSide: 'port' | 'starboard' | null = null;
  private cannonAimYaw = 0;
  private cannonAimPitch = 0.14;
  private cannonLoaded = true;
  private cannonReloadTimer = 0;

  // Enemies: Skeletons, Enemy Ship, Abyssal Serpent
  private skeletons: SkeletonEnemy[] = [];
  private enemyShipRig!: EnemyShipRig;
  private enemyShip = {
    x: 10,
    z: 165,
    heading: 1.5,
    hp: 160,
    maxHp: 160,
    alive: true,
    sinkingTimer: 0,
    respawnTimer: 0,
    fireCooldown: 2.5,
    hitFlash: 0,
    orbitAngle: 0,
  };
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

  // Interactable prompt cache
  private currentInteractAction: (() => void) | null = null;
  private currentInteractPrompt: string | null = null;
  private currentInteractSubtext: string | null = null;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.loadSavedState();
    this.initRendererAndScene();
    this.initEntities();
    this.initParticlesAndProjectiles();
    this.bindEvents();

    // Position title camera immediately overlooking Tortuga docks, The Seafarer & sunlit ocean
    this.camPos.set(-14, 14.5, 48);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(13, 4.2, 24);
    this.updateEnvironment(0.016);
    this.syncShipMesh(0.016);
    this.renderer.render(this.scene, this.camera);

    // Emit initial snapshot and begin loop
    this.emitHudSnapshot();
    this.lastFrameMs = performance.now();
    this.scheduleNextFrame();
  }

  private loadSavedState(): void {
    try {
      const saved = parseSaveData(window.localStorage.getItem(SAVE_STORAGE_KEY));
      if (saved) {
        this.progression = saved.progression;
        this.ship = createInitialShipState(this.progression.upgrades);
        this.ship.hull = Math.max(35, Math.min(this.ship.maxHull, saved.shipPos.hull));
        return;
      }
    } catch {
      // Ignore storage access restrictions
    }
    this.progression = createInitialProgression();
    this.ship = createInitialShipState(this.progression.upgrades);
  }

  public saveProgress(): void {
    try {
      const serialized = serializeSaveData(this.progression, this.ship);
      window.localStorage.setItem(SAVE_STORAGE_KEY, serialized);
    } catch {
      // Ignore storage errors
    }
  }

  public resetNewGame(): void {
    try {
      window.localStorage.removeItem(SAVE_STORAGE_KEY);
    } catch {
      // Ignore
    }
    this.progression = createInitialProgression();
    this.ship = createInitialShipState(this.progression.upgrades);
    applyUpgradesToShipRig(this.shipRig, this.textures, this.progression.upgrades);
    this.respawnAtHarbor(true);
    // Reset treasure spots visually
    for (const spot of this.world.treasureSpots) {
      spot.dug = false;
      spot.collected = false;
      spot.openAnim = 0;
      spot.markerGroup.visible = true;
      spot.chestRig.root.visible = false;
      spot.chestRig.lidPivot.rotation.x = 0;
    }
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

    this.container.innerHTML = '';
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
    this.camera = new THREE.PerspectiveCamera(58, w / Math.max(1, h), 0.25, 1450);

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
    this.world = buildGameWorld(this.scene, this.textures, this.progression.dugSpotIds);
  }

  private initEntities(): void {
    // Player Pirate Character
    this.playerRig = buildPirateCharacter(this.textures, {
      coatColor: 0x7c1f1d,
      hatColor: 0x1b191c,
      sashColor: 0xd9a441,
      isPlayer: true,
    });
    this.playerRig.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.root.rotation.y = this.playerHeading;
    this.scene.add(this.playerRig.root);

    // Player Ship: THE SEAFARER
    this.shipRig = buildPlayerShip(this.textures, this.progression.upgrades);
    this.shipRig.root.position.set(this.ship.x, this.ship.y, this.ship.z);
    this.shipRig.root.rotation.y = this.ship.heading;
    this.scene.add(this.shipRig.root);

    // Rival Enemy Ship: THE CRIMSON REAVER
    this.enemyShipRig = buildEnemyShip(this.textures);
    this.enemyShipRig.root.position.set(this.enemyShip.x, 0, this.enemyShip.z);
    this.scene.add(this.enemyShipRig.root);

    // Sea Monster: THE ABYSSAL SERPENT
    this.serpentRig = buildAbyssalSerpent();
    this.serpentRig.root.position.set(this.serpent.x, -12, this.serpent.z);
    this.serpentRig.root.visible = false;
    this.scene.add(this.serpentRig.root);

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

    // Pooled projectiles (cannonballs & pistol/musket shot)
    const ballGeo = new THREE.SphereGeometry(0.34, 8, 8);
    const ballMat = new THREE.MeshStandardMaterial({
      color: 0x1e2124,
      roughness: 0.35,
      metalness: 0.8,
    });
    for (let i = 0; i < 24; i++) {
      const mesh = new THREE.Mesh(ballGeo, ballMat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.projectiles.push({
        active: false,
        fromPlayer: true,
        kind: 'cannon',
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
    for (let i = 0; i < count; i++) {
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
  ): void {
    const slot = this.projectiles.find((p) => !p.active);
    if (!slot) return;
    slot.active = true;
    slot.fromPlayer = fromPlayer;
    slot.kind = kind;
    slot.x = x;
    slot.y = y;
    slot.z = z;
    slot.vx = vx;
    slot.vy = vy;
    slot.vz = vz;
    slot.damage = damage;
    slot.life = kind === 'cannon' ? 4.8 : 1.5;
    slot.mesh.scale.setScalar(kind === 'cannon' ? 1.05 : 0.35);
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
  }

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

  private onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      if (this.mode === 'playing') e.preventDefault();
    }
    if (!this.keysHeld.has(code)) {
      this.keysJustPressed.add(code);
    }
    this.keysHeld.add(code);

    // Quick global mode & overlay hotkeys
    if (code === 'Escape' || code === 'KeyP') {
      if (this.mode === 'playing') {
        this.pauseGame();
      } else if (this.mode === 'paused') {
        this.resumeGame();
      }
      return;
    }

    if (this.mode !== 'playing') return;

    if (code === 'KeyM') {
      this.exitPointerLock();
      this.callbacks.onOpenOverlay('map');
    } else if (code === 'KeyI' || code === 'Tab') {
      e.preventDefault();
      this.exitPointerLock();
      this.callbacks.onOpenOverlay('inventory');
    } else if (code === 'KeyJ') {
      this.exitPointerLock();
      this.callbacks.onOpenOverlay('quests');
    } else if (code === 'Digit1') {
      this.equippedWeapon = 'cutlass';
      this.audio.playUiClick();
    } else if (code === 'Digit2') {
      this.equippedWeapon = 'pistol';
      this.audio.playUiClick();
    } else if (code === 'KeyF') {
      this.lanternOn = !this.lanternOn;
      this.audio.playUiClick();
    } else if (code === 'KeyR') {
      this.handleReload();
    } else if (code === 'KeyB' && this.aboardShip) {
      this.handleBailWater();
    } else if (code === 'KeyH' && this.aboardShip) {
      this.handleRepairLeak();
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
    if (this.mode !== 'playing') return;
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
    if (this.mode !== 'playing') return;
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

    if (this.controlMode === 'cannon') {
      this.cannonAimYaw = THREE.MathUtils.clamp(this.cannonAimYaw - dx * 0.0032, -0.65, 0.65);
      this.cannonAimPitch = THREE.MathUtils.clamp(this.cannonAimPitch - dy * 0.0028, -0.05, 0.45);
    } else {
      this.camYaw -= dx * 0.0036;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0028, -0.18, 0.82);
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
    this.exitPointerLock();
    this.keysHeld.clear();
    this.callbacks.onModeChange('paused');
    this.emitHudSnapshot();
  }

  public resumeGame(): void {
    if (this.mode !== 'paused') return;
    this.mode = 'playing';
    document.body.dataset.state = 'playing';
    this.keysHeld.clear();
    this.callbacks.onModeChange('playing');
    this.emitHudSnapshot();
  }

  public returnToTitle(): void {
    this.mode = 'title';
    document.body.dataset.state = 'title';
    this.exitPointerLock();
    this.keysHeld.clear();
    this.callbacks.onOpenOverlay(null);
    this.callbacks.onModeChange('title');
    this.emitHudSnapshot();
  }

  public respawnAtHarbor(silent = false): void {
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
    this.weatherTimer = 60;
    this.emitHudSnapshot();
  }

  public updateAudioSettings(partial: Partial<AudioSettings>): void {
    this.audio.unlock();
    this.audio.updateSettings(partial);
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
      if (this.progression.tutorialStep < 5) {
        this.progression.tutorialStep = 5;
      }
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
      const stats = getUpgradeStats(this.progression.upgrades);
      this.ship.maxHull = stats.maxHull;
      this.ship.hull = stats.maxHull;
      this.notify(res.purchased ? 'Ship Upgraded' : 'Cosmetic Equipped', res.message, 'gold');
      this.saveProgress();
      this.emitHudSnapshot();
    } else {
      this.notify('Cannot Upgrade', res.message, 'danger');
    }
    return res;
  }

  public buySuppliesAction(kind: 'planks' | 'cannonballs' | 'pistol_ammo' | 'repair_hull'): void {
    const costs = { planks: 35, cannonballs: 45, pistol_ammo: 30, repair_hull: 40 };
    const cost = costs[kind];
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
    } else {
      this.ship.hull = this.ship.maxHull;
      this.ship.waterLevel = 0;
      this.ship.leaks.forEach((l) => (l.active = false));
      this.notify('Ship Fully Repaired', 'The Seafarer hull is 100% seaworthy.', 'gold');
    }
    this.audio.playCoinClink();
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
    if (this.progression.quests[questId]) {
      this.progression.quests[questId].accepted = true;
      this.progression.activeQuestId = questId;
      this.audio.playUiClick();
      this.saveProgress();
      this.emitHudSnapshot();
    }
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
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = Math.max(0.001, (now - this.lastFrameMs) / 1000);
    this.lastFrameMs = now;
    const dt = Math.min(rawDt, 0.05);

    this.elapsed += dt;
    this.cameraTrauma = Math.max(0, this.cameraTrauma - dt * 1.85);

    // Always animate ocean, sky, clouds, flags & title camera smoothly
    this.updateEnvironment(dt);

    if (this.mode === 'title') {
      this.updateTitleCamera(dt);
      this.syncShipMesh(dt);
      this.updateNpcIdle(dt);
    } else if (this.mode === 'playing') {
      if (this.simHitstop > 0) {
        this.simHitstop = Math.max(0, this.simHitstop - dt);
      } else {
        this.stepSimulation(dt);
      }
      this.updateCamera(dt);
      this.updateParticles(dt);
      this.audio.updateAtmosphere(this.weather, this.elapsed, this.aboardShip);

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
    // Gentle day-night cycle (full day in ~8 minutes so lighting evolves gracefully)
    this.timeOfDay = (this.timeOfDay + dt * 0.05) % 24;
    const sunAngle = ((this.timeOfDay - 6) / 12) * Math.PI;
    const sunElev = Math.sin(sunAngle);
    const dayFactor = THREE.MathUtils.clamp((sunElev + 0.2) / 1.1, 0, 1);

    // Dynamic weather progression
    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0 && this.mode === 'playing') {
      const cycle: WeatherKind[] = ['clear', 'clear', 'cloudy', 'rain', 'storm', 'cloudy'];
      const next = cycle[Math.floor(Math.random() * cycle.length)];
      this.weather = next;
      this.weatherTimer = next === 'storm' ? 35 : 55;
      // Gently shift wind direction with weather
      this.wind.angle += (Math.random() - 0.5) * 0.9;
      this.wind.strength = next === 'storm' ? 1.55 : next === 'rain' ? 1.25 : 1.05;
    }

    const stormFactor = getWeatherStormFactor(this.weather);

    // Lightning during storms
    if (this.weather === 'storm' && Math.random() < dt * 0.14) {
      this.lightningFlash = 1.0;
      this.audio.playThunder();
    }
    this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3.8);

    // Sky & fog color blend (tropical daytime -> golden sunset -> moonlit indigo + storm darken)
    const skyDay = new THREE.Color(0x6fb4d8);
    const skySunset = new THREE.Color(0xd9875c);
    const skyNight = new THREE.Color(0x13263d);
    const skyStorm = new THREE.Color(0x364758);

    const sunsetFactor = Math.max(0, 1 - Math.abs(sunElev - 0.12) * 3.2);
    const sky = skyNight.clone().lerp(skyDay, dayFactor);
    sky.lerp(skySunset, sunsetFactor * 0.65);
    sky.lerp(skyStorm, stormFactor * 0.7);
    if (this.lightningFlash > 0.05) {
      sky.lerp(new THREE.Color(0xdbefff), this.lightningFlash * 0.65);
    }

    this.scene.background = sky;
    this.fog.color.copy(sky);

    // Extra mystical fog density when near The Misty Island
    const mistyDist = Math.hypot(this.playerX - 15, this.playerZ - 275);
    const mistyBoost = mistyDist < 72 ? (1 - mistyDist / 72) * 0.008 : 0;
    this.fog.density = 0.00135 + stormFactor * 0.002 + mistyBoost;

    // Update sun directional light
    const sunX = Math.cos(sunAngle) * 260;
    const sunY = Math.max(25, Math.sin(sunAngle) * 240);
    this.sunLight.position.set(this.playerX + sunX * 0.45, sunY, this.playerZ - 90);
    this.sunLight.target.position.set(this.playerX, 0, this.playerZ);
    this.sunLight.intensity =
      (0.55 + dayFactor * 1.8) * (1 - stormFactor * 0.45) + this.lightningFlash * 2.2;
    this.sunLight.color.setHex(sunsetFactor > 0.35 ? 0xffb370 : dayFactor < 0.25 ? 0x8bb6e8 : 0xfff1d4);
    this.hemiLight.intensity = 0.48 + dayFactor * 0.52 - stormFactor * 0.15;

    this.world.sunMesh.position.set(sunX * 1.4, Math.max(-40, sunElev * 300), -260);
    this.world.cloudsGroup.rotation.y += dt * (0.005 + stormFactor * 0.012);

    // Animate ocean waves
    this.world.updateOcean(this.elapsed, stormFactor);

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
          drop.x = (Math.random() - 0.5) * 60;
          drop.z = (Math.random() - 0.5) * 60;
        }
        _mat4.makeTranslation(this.playerX + drop.x, drop.y, this.playerZ + drop.z);
        this.world.rainMesh.setMatrixAt(i, _mat4);
      }
      this.world.rainMesh.instanceMatrix.needsUpdate = true;
    }
  }

  private stepSimulation(dt: number): void {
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

    if (this.controlMode === 'helm' && this.keysJustPressed.has('Space')) {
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

    const shipRes = stepShipPhysics(this.ship, {
      dt,
      time: this.elapsed,
      steerInput,
      sailDeltaInput: sailInput,
      wind: this.wind,
      weather: this.weather,
      upgrades: this.progression.upgrades,
    });

    if (shipRes.sunk) {
      this.triggerGameOver('The Seafarer Sank Beneath the Waves!');
      return;
    }

    this.syncShipMesh(dt);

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
      if (this.keysHeld.has('KeyE') && !this.currentInteractAction) {
        // E is reserved for interact; allow Arrow keys in foot mode to orbit camera
      }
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
    this.updateTreasureAnimations(dt);
    this.updateFloatingLoots(dt);

    // 5. Enemies, Rival Ship, Sea Monster & Projectiles
    this.updateSkeletons(dt);
    this.updateEnemyShip(dt);
    this.updateAbyssalSerpent(dt);
    this.updateProjectiles(dt);
    this.updateNpcIdle(dt);

    // 6. Contextual Interactions ([E] Prompt)
    this.evaluateInteractions();
    if (this.keysJustPressed.has('KeyE') && this.currentInteractAction) {
      this.currentInteractAction();
    }
  }

  private syncShipMesh(dt: number): void {
    this.shipRig.root.position.set(this.ship.x, this.ship.y, this.ship.z);
    this.shipRig.root.rotation.set(this.ship.pitch, this.ship.heading, this.ship.roll, 'YXZ');

    // Sail scale responds visually to sail deployment (0.14 furled -> 1.0 full billow)
    const sailScaleY = 0.14 + this.ship.sailDeployment * 0.86;
    this.shipRig.sailPivot.scale.y = sailScaleY;
    this.shipRig.sailPivot.scale.z = 0.55 + this.ship.sailDeployment * 0.7;

    // Spin steering wheel with angular velocity
    this.shipRig.helmWheel.rotation.z += this.ship.angularVelocity * dt * 4.2;

    // Wave masthead pennant flag in wind
    this.shipRig.flagMesh.rotation.y =
      this.wind.angle - this.ship.heading + Math.sin(this.elapsed * 5.2) * 0.18;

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

    // Emit white foam wake particles behind moving ship
    if (this.ship.speed > 2.2 && Math.random() < dt * 14) {
      this.shipRig.wakeParticlesAnchor.getWorldPosition(_v1);
      this.spawnBurst(_v1.x, Math.max(0.1, _v1.y), _v1.z, 1, 0xd8f3ff, 1.4, 1.1, 0.75);
    }
  }

  private updatePlayerOnFoot(dt: number): void {
    this.playerHurtCooldown = Math.max(0, this.playerHurtCooldown - dt);
    this.digCooldown = Math.max(0, this.digCooldown - dt);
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

    const moveSpeed = this.inWater ? 6.2 : sprinting && this.playerStamina > 5 ? 11.4 : 7.4;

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

    // If aboard moving ship, carry player smoothly with ship hull!
    if (this.aboardShip) {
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

    if (!this.aboardShip) {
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

    // Ground elevation resolution (Ship Deck vs Harbor Dock vs Island Terrain vs Ocean Water)
    let floorY = -10;
    const dockY = getDockHeightAt(this.playerX, this.playerZ);
    const { height: terrainY } = getTerrainHeightAt(this.playerX, this.playerZ);
    if (this.aboardShip) {
      const sternBoost = this.shipLocalZ < -2.7 ? 0.72 : 0;
      floorY = this.ship.y + 1.56 + sternBoost;
    } else {
      floorY = Math.max(terrainY, dockY ?? -10);
    }

    const waveY = getWaveHeight(this.playerX, this.playerZ, this.elapsed, getWeatherStormFactor(this.weather));
    const waterFloorY = waveY - 1.12;

    if (!this.aboardShip && floorY < waveY - 0.85) {
      this.inWater = true;
      this.onGround = false;
      this.playerVy += (waterFloorY - this.playerY) * 14 * dt - this.playerVy * 5 * dt;
      this.playerY += this.playerVy * dt;
    } else {
      this.inWater = false;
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

    // Check Misty Island emerald hazard pools
    for (const pool of this.world.hazardPools) {
      if (Math.hypot(this.playerX - pool.x, this.playerZ - pool.z) < pool.radius && !this.aboardShip) {
        this.damagePlayer(8, 'Cursed Mist Pool');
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
    const gait = Math.sin(this.walkDist * 2.4) * swingAmp;
    this.playerRig.leftLeg.rotation.x = gait;
    this.playerRig.rightLeg.rotation.x = -gait;

    this.squashY += (1 - this.squashY) * (1 - Math.exp(-14 * dt));
    const squashXZ = 1 / Math.sqrt(Math.max(0.5, this.squashY));
    this.playerRig.bodyGroup.scale.set(squashXZ, this.squashY, squashXZ);

    // Weapon & Lantern visuals
    this.playerRig.cutlass.visible = this.equippedWeapon === 'cutlass';
    this.playerRig.pistol.visible = this.equippedWeapon === 'pistol';
    this.playerRig.lanternGroup.visible = this.lanternOn;
    this.playerRig.lanternBulbMat.emissiveIntensity = this.lanternOn ? 2.0 : 0;
    if (this.playerRig.lanternLight) {
      this.playerRig.lanternLight.intensity = this.lanternOn ? 4.5 : 0;
    }

    // Arm animation (attack slash / block / lantern hold / walking swing)
    if (this.attackTimer > 0 && this.equippedWeapon === 'cutlass') {
      const p = 1 - this.attackTimer / 0.32;
      this.playerRig.rightArm.rotation.x = -2.1 + Math.sin(p * Math.PI) * 2.5;
      this.playerRig.rightArm.rotation.y = (this.attackCombo % 2 === 0 ? 1 : -1) * (0.8 - p * 1.6);
    } else if (this.isBlocking) {
      this.playerRig.rightArm.rotation.x = -1.2;
      this.playerRig.rightArm.rotation.y = -0.85;
    } else if (this.equippedWeapon === 'pistol') {
      this.playerRig.rightArm.rotation.x = -1.45;
      this.playerRig.rightArm.rotation.y = 0;
    } else {
      this.playerRig.rightArm.rotation.x = -gait * 0.7;
      this.playerRig.rightArm.rotation.y = 0;
    }
    this.playerRig.leftArm.rotation.x = this.lanternOn ? -1.1 : gait * 0.7;

    this.playerRig.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.root.rotation.y = this.playerHeading;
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

    // Rotate active side cannons visually
    const cannons = side === 'port' ? this.shipRig.portCannons : this.shipRig.starboardCannons;
    const baseYaw = side === 'port' ? Math.PI / 2 : -Math.PI / 2;
    for (const c of cannons) {
      c.rotation.y = baseYaw + this.cannonAimYaw;
      c.children[1].rotation.x = Math.PI / 2 - this.cannonAimPitch;
    }

    if (this.cannonReloadTimer > 0) {
      this.cannonReloadTimer -= dt;
      if (this.cannonReloadTimer <= 0) {
        this.cannonLoaded = true;
      }
    }

    // Fire Cannon (Left Click or Space)
    if ((this.mouseJustClicked || this.keysJustPressed.has('Space')) && this.cannonLoaded) {
      this.firePlayerCannon(side);
    }
  }

  private firePlayerCannon(side: 'port' | 'starboard'): void {
    if (this.progression.cannonballs <= 0) {
      this.notify('Out of Cannonballs!', 'Buy cannonballs at Tortuga Shipwright.', 'danger');
      return;
    }
    this.progression.cannonballs -= 1;
    this.cannonLoaded = false;
    const stats = getUpgradeStats(this.progression.upgrades);
    this.cannonReloadTimer = Math.max(0.85, 1.55 / stats.cannonMultiplier);

    const cannon = side === 'port' ? this.shipRig.portCannons[0] : this.shipRig.starboardCannons[0];
    cannon.getWorldPosition(_v1);

    const worldYaw = this.ship.heading + (side === 'port' ? Math.PI / 2 : -Math.PI / 2) + this.cannonAimYaw;
    const speed = 56;
    const cosP = Math.cos(this.cannonAimPitch);
    const vx = Math.sin(worldYaw) * cosP * speed;
    const vy = Math.sin(this.cannonAimPitch) * speed + 5.2;
    const vz = Math.cos(worldYaw) * cosP * speed;

    this.fireProjectile(
      true,
      'cannon',
      _v1.x + Math.sin(worldYaw) * 1.4,
      _v1.y + 0.65,
      _v1.z + Math.cos(worldYaw) * 1.4,
      vx,
      vy,
      vz,
      Math.round(38 * stats.cannonMultiplier),
    );
    this.audio.playCannonFire();
    this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.42);
    this.spawnBurst(_v1.x + Math.sin(worldYaw) * 1.5, _v1.y + 0.7, _v1.z + Math.cos(worldYaw) * 1.5, 14, 0xffaa44, 6.5, 1.4, 0.55);
    this.spawnBurst(_v1.x + Math.sin(worldYaw) * 1.5, _v1.y + 0.7, _v1.z + Math.cos(worldYaw) * 1.5, 10, 0xd8dce0, 4.2, 1.8, 0.85);
    this.emitHudSnapshot();
  }

  private performCutlassAttack(): void {
    this.attackTimer = 0.32;
    this.comboResetTimer = 0.85;
    this.attackCombo = (this.attackCombo % 3) + 1;
    this.audio.playSwordSwing(this.attackCombo);

    const dmg = this.attackCombo === 3 ? 34 : 22;
    let hitAny = false;
    const fwdX = Math.sin(this.playerHeading);
    const fwdZ = Math.cos(this.playerHeading);

    for (const sk of this.skeletons) {
      if (sk.state === 'ko') continue;
      const dx = sk.x - this.playerX;
      const dz = sk.z - this.playerZ;
      const dist = Math.hypot(dx, dz);
      if (dist < 3.4) {
        const dot = (dx * fwdX + dz * fwdZ) / Math.max(0.001, dist);
        if (dot > 0.15 || dist < 1.35) {
          this.damageSkeleton(sk, dmg, fwdX, fwdZ);
          hitAny = true;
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

    this.fireProjectile(
      true,
      'pistol',
      this.playerX + Math.sin(yaw) * 0.9,
      this.playerY + 1.48,
      this.playerZ + Math.cos(yaw) * 0.9,
      vx,
      vy,
      vz,
      36,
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
      this.pistolReloadTimer = 1.15;
      this.audio.playUiClick();
      this.emitHudSnapshot();
    }
  }

  private handleRepairLeak(): void {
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
    const res = bailShipWater(this.ship);
    if (res.bailed) {
      this.audio.playWaterSplash();
      this.spawnBurst(this.playerX, this.playerY + 1.1, this.playerZ, 10, 0x8be2ff, 4.5, 0.7, 0.45);
      this.notify('Water Bailed', `Cleared ${Math.round(res.amount)}% bilge seawater.`, 'info');
    }
    this.emitHudSnapshot();
  }

  private damageSkeleton(sk: SkeletonEnemy, damage: number, knockX: number, knockZ: number): void {
    sk.hp = Math.max(0, sk.hp - damage);
    sk.hitFlash = 0.14;
    sk.x += knockX * 0.9;
    sk.z += knockZ * 0.9;
    this.spawnBurst(sk.x, sk.y + 1.3, sk.z, 10, 0xf2e8cf, 5.2, 0.55, 0.45);

    if (sk.hp <= 0) {
      sk.state = 'ko';
      sk.koTimer = 0.45;
      sk.respawnTimer = sk.archetype === 'captain' ? 55 : 28;
      sk.rig.telegraphRing.visible = false;
      this.audio.playEnemyRattle();

      const goldDrop = sk.archetype === 'captain' ? 140 : 28;
      const xpDrop = sk.archetype === 'captain' ? 160 : 45;
      this.progression.gold += goldDrop;
      this.progression.stats.skeletonsDefeated += 1;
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
            // Kiter backs away while keeping sightline
            sk.x -= (dx / Math.max(0.1, dist)) * spd * dt;
            sk.z -= (dz / Math.max(0.1, dist)) * spd * dt;
            sk.walkPhase += spd * dt;
          } else if (dist > idealRange) {
            sk.x += (dx / Math.max(0.1, dist)) * spd * dt;
            sk.z += (dz / Math.max(0.1, dist)) * spd * dt;
            sk.walkPhase += spd * dt;
          } else if (activeAttackers < 3) {
            activeAttackers++;
            sk.state = 'windup';
            sk.stateTimer = sk.archetype === 'captain' ? 0.65 : sk.archetype === 'skirmisher' ? 0.72 : 0.45;
            this.audio.playEnemyRattle();
          }
        }
      } else {
        // Gentle patrol loop around home anchor
        sk.state = 'patrol';
        sk.rig.telegraphRing.visible = false;
        const pAngle = this.elapsed * 0.45 + sk.homeX;
        const tx = sk.homeX + Math.cos(pAngle) * 4.5;
        const tz = sk.homeZ + Math.sin(pAngle) * 4.5;
        const pdx = tx - sk.x;
        const pdz = tz - sk.z;
        const pd = Math.hypot(pdx, pdz);
        if (pd > 0.3) {
          sk.x += (pdx / pd) * 2.2 * dt;
          sk.z += (pdz / pd) * 2.2 * dt;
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

  private updateEnemyShip(dt: number): void {
    const es = this.enemyShip;
    if (!es.alive) {
      if (es.sinkingTimer > 0) {
        es.sinkingTimer -= dt;
        this.enemyShipRig.root.position.y -= dt * 3.8;
        this.enemyShipRig.root.rotation.z += dt * 0.38;
      } else {
        this.enemyShipRig.root.visible = false;
        es.respawnTimer -= dt;
        if (es.respawnTimer <= 0) {
          es.alive = true;
          es.hp = es.maxHp;
          es.x = 10;
          es.z = 165;
          this.enemyShipRig.root.rotation.set(0, 0, 0);
          this.enemyShipRig.root.visible = true;
        }
      }
      return;
    }

    if (es.hitFlash > 0) {
      es.hitFlash -= dt;
      this.enemyShipRig.hullMat.emissive.setHex(0xff5522);
      this.enemyShipRig.hullMat.emissiveIntensity = 0.65;
    } else {
      this.enemyShipRig.hullMat.emissive.setHex(0x000000);
      this.enemyShipRig.hullMat.emissiveIntensity = 0;
    }

    const dx = this.ship.x - es.x;
    const dz = this.ship.z - es.z;
    const distToPlayerShip = Math.hypot(dx, dz);
    const harborSafe = Math.hypot(this.ship.x, this.ship.z) < 62;

    if (distToPlayerShip < 115 && !harborSafe) {
      // Circle broadside around the player's ship at ~45m combat distance
      const angleToPlayer = Math.atan2(dx, dz);
      const desiredHeading = distToPlayerShip > 52 ? angleToPlayer : angleToPlayer + Math.PI * 0.42;
      let diff = desiredHeading - es.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      es.heading += THREE.MathUtils.clamp(diff, -0.75 * dt, 0.75 * dt);

      es.x += Math.sin(es.heading) * 11.5 * dt;
      es.z += Math.cos(es.heading) * 11.5 * dt;

      // Fire cannon salvo toward player ship
      es.fireCooldown -= dt;
      if (es.fireCooldown <= 0 && distToPlayerShip < 86) {
        es.fireCooldown = 3.8;
        const travelTime = distToPlayerShip / 46;
        const vx = dx / Math.max(0.5, travelTime) + (Math.random() - 0.5) * 4;
        const vz = dz / Math.max(0.5, travelTime) + (Math.random() - 0.5) * 4;
        const vy = 0.5 * 14.5 * travelTime + 1.2;
        this.fireProjectile(false, 'cannon', es.x, 3.2, es.z, vx, vy, vz, 16);
        this.audio.playCannonFire();
        this.spawnBurst(es.x, 3.5, es.z, 10, 0xff9933, 5.5, 1.4, 0.6);
      }
    } else {
      // Scenic patrol ellipse across the central archipelago sea
      es.orbitAngle += dt * 0.13;
      const tx = Math.cos(es.orbitAngle) * 85;
      const tz = 165 + Math.sin(es.orbitAngle) * 48;
      const pdx = tx - es.x;
      const pdz = tz - es.z;
      es.heading = Math.atan2(pdx, pdz);
      es.x += Math.sin(es.heading) * 9.2 * dt;
      es.z += Math.cos(es.heading) * 9.2 * dt;
    }

    const waveY = getWaveHeight(es.x, es.z, this.elapsed, getWeatherStormFactor(this.weather));
    this.enemyShipRig.root.position.set(es.x, waveY, es.z);
    this.enemyShipRig.root.rotation.set(
      Math.sin(this.elapsed * 1.6) * 0.05,
      es.heading,
      Math.cos(this.elapsed * 1.4) * 0.06,
      'YXZ',
    );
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
    for (const p of this.projectiles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }

      if (p.kind === 'cannon') {
        p.vy -= 14.5 * dt;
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
        // Hit skeletons (pistol or cannon)
        for (const sk of this.skeletons) {
          if (sk.state === 'ko') continue;
          if (Math.hypot(p.x - sk.x, p.z - sk.z) < 1.35 && Math.abs(p.y - (sk.y + 1.2)) < 1.5) {
            p.active = false;
            p.mesh.visible = false;
            this.damageSkeleton(sk, p.damage, Math.sign(p.vx), Math.sign(p.vz));
            this.audio.playSwordHit();
            break;
          }
        }
        if (!p.active) continue;

        // Hit Enemy Pirate Ship
        if (this.enemyShip.alive && Math.hypot(p.x - this.enemyShip.x, p.z - this.enemyShip.z) < 9.2) {
          p.active = false;
          p.mesh.visible = false;
          this.enemyShip.hp = Math.max(0, this.enemyShip.hp - p.damage);
          this.enemyShip.hitFlash = 0.16;
          this.audio.playExplosion();
          this.simHitstop = 0.045;
          this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.32);
          this.spawnBurst(p.x, p.y, p.z, 18, 0xff7722, 8.2, 1.5, 0.75);

          if (this.enemyShip.hp <= 0) {
            this.enemyShip.alive = false;
            this.enemyShip.sinkingTimer = 3.2;
            this.enemyShip.respawnTimer = 65;
            this.progression.stats.shipsSunk += 1;
            this.progression.gold += 160;
            const lvl = awardXp(this.progression, 210);
            this.spawnFloatingLoot(this.enemyShip.x, this.enemyShip.z, 'gold_chest');
            this.notify('The Crimson Reaver Sunk!', '+160g & floating gold hoard dropped!', 'gold');
            const qRes = advanceQuestProgress(this.progression, 'quest_pirate_hunter', 1);
            if (qRes.completedNow) {
              this.notify(`Quest Complete: ${qRes.questTitle}`, `+${qRes.rewardGold} Gold`, 'quest');
            }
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

          if (this.serpent.hp <= 0) {
            this.serpent.alive = false;
            this.serpent.active = false;
            this.serpent.respawnTimer = 110;
            this.serpentRig.root.visible = false;
            this.progression.stats.serpentDefeated = true;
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
        if (p.kind === 'cannon' && Math.hypot(p.x - this.ship.x, p.z - this.ship.z) < 7.2) {
          p.active = false;
          p.mesh.visible = false;
          const dmgRes = applyShipDamage(this.ship, p.damage);
          this.audio.playExplosion();
          this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.55);
          this.spawnBurst(p.x, p.y, p.z, 18, 0xff6b2b, 7.5, 1.4, 0.7);
          this.notify(
            'Hull Hit!',
            dmgRes.newLeakOpened
              ? 'Water is pouring in! Press H to patch with planks & B to bail.'
              : `Ship hull down to ${Math.round(this.ship.hull)}/${this.ship.maxHull}`,
            'danger',
          );
          this.emitHudSnapshot();
        } else if (p.kind === 'musket' && Math.hypot(p.x - this.playerX, p.z - this.playerZ) < 1.1) {
          p.active = false;
          p.mesh.visible = false;
          this.damagePlayer(p.damage, 'Skeleton Sharpshooter');
        }
      }
    }
  }

  private checkIslandDiscovery(): void {
    for (const isl of ISLANDS) {
      const dist = Math.hypot(this.playerX - isl.x, this.playerZ - isl.z);
      if (dist < isl.radius + 26) {
        if (!this.progression.discoveredIslands.includes(isl.id)) {
          this.progression.discoveredIslands.push(isl.id);
          const lvl = awardXp(this.progression, 85);
          this.audio.playTreasureFanfare();
          this.notify(`Discovered: ${isl.name}`, `${isl.subtitle} · +85 XP`, 'discovery');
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
        spot.openAnim = Math.min(1, spot.openAnim + dt * 2.4);
        spot.chestRig.root.position.y = spot.groundY - 0.5 + spot.openAnim * 0.55;
        spot.chestRig.lidPivot.rotation.x = -spot.openAnim * 1.15;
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
    for (let i = 0; i < this.world.npcs.length; i++) {
      const npc = this.world.npcs[i];
      npc.rig.bodyGroup.position.y = Math.sin(this.elapsed * 2.0 + i) * 0.04;
      npc.rig.leftArm.rotation.x = Math.sin(this.elapsed * 1.4 + i) * 0.08;
      // Gently turn toward player when nearby
      const d = Math.hypot(this.playerX - npc.config.x, this.playerZ - npc.config.z);
      if (d < 8) {
        const target = Math.atan2(this.playerX - npc.config.x, this.playerZ - npc.config.z);
        npc.rig.root.rotation.y += (target - npc.rig.root.rotation.y) * (1 - Math.exp(-5 * dt));
      }
    }
  }

  private evaluateInteractions(): void {
    this.currentInteractAction = null;
    this.currentInteractPrompt = null;
    this.currentInteractSubtext = null;

    if (this.controlMode === 'helm') {
      this.currentInteractPrompt = 'Leave Ship Helm';
      this.currentInteractSubtext = 'W/S Sails · A/D Steer · Space Anchor · E Leave';
      this.currentInteractAction = () => {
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
        this.controlMode = 'foot';
        this.activeCannonSide = null;
        this.audio.playUiClick();
        this.emitHudSnapshot();
      };
      return;
    }

    // 1. Check Ship Helm / Cannons / Leaks when aboard The Seafarer
    if (this.aboardShip) {
      // Check active hull leaks first
      const activeLeak = this.ship.leaks.find((l) => l.active);
      if (activeLeak && Math.hypot(this.shipLocalX - activeLeak.localX, this.shipLocalZ - activeLeak.localZ) < 2.6) {
        this.currentInteractPrompt = 'Patch Hull Leak (1 Plank)';
        this.currentInteractSubtext = `Planks left: ${this.progression.planks}`;
        this.currentInteractAction = () => this.handleRepairLeak();
        return;
      }

      // Helm Wheel at local (0, -3.5)
      if (Math.hypot(this.shipLocalX, this.shipLocalZ + 3.5) < 2.9) {
        this.currentInteractPrompt = 'Take Command of The Seafarer';
        this.currentInteractSubtext = 'Steer, unfurl sails & weigh anchor';
        this.currentInteractAction = () => {
          this.controlMode = 'helm';
          this.audio.playWoodCreak();
          if (this.progression.tutorialStep < 2) this.progression.tutorialStep = 2;
          this.emitHudSnapshot();
        };
        return;
      }

      // Port Cannon (local +2.15, z in [-1.5, 2.5])
      if (this.shipLocalX > 0.7 && this.shipLocalZ > -2.0 && this.shipLocalZ < 3.4) {
        this.currentInteractPrompt = 'Operate Port Cannon';
        this.currentInteractSubtext = `Cannonballs: ${this.progression.cannonballs}`;
        this.currentInteractAction = () => {
          this.controlMode = 'cannon';
          this.activeCannonSide = 'port';
          this.cannonAimYaw = 0;
          this.cannonAimPitch = 0.14;
          this.audio.playUiClick();
          this.emitHudSnapshot();
        };
        return;
      }

      // Starboard Cannon (local -2.15, z in [-1.5, 2.5])
      if (this.shipLocalX < -0.7 && this.shipLocalZ > -2.0 && this.shipLocalZ < 3.4) {
        this.currentInteractPrompt = 'Operate Starboard Cannon';
        this.currentInteractSubtext = `Cannonballs: ${this.progression.cannonballs}`;
        this.currentInteractAction = () => {
          this.controlMode = 'cannon';
          this.activeCannonSide = 'starboard';
          this.cannonAimYaw = 0;
          this.cannonAimPitch = 0.14;
          this.audio.playUiClick();
          this.emitHudSnapshot();
        };
        return;
      }
    }

    // 2. Climb aboard The Seafarer from Harbor Pier or Swimming in Water!
    const distToShip = Math.hypot(this.playerX - this.ship.x, this.playerZ - this.ship.z);
    if (!this.aboardShip && distToShip < 11.5) {
      this.currentInteractPrompt = 'Board The Seafarer';
      this.currentInteractSubtext = 'Climb onto the main deck';
      this.currentInteractAction = () => {
        this.aboardShip = true;
        this.inWater = false;
        this.shipLocalX = 0;
        this.shipLocalZ = -1.4;
        this.playerVy = 0;
        this.audio.playWoodCreak();
        if (this.progression.tutorialStep === 0) this.progression.tutorialStep = 1;
        this.emitHudSnapshot();
      };
      return;
    }

    // 3. Harbor NPCs
    for (const npc of this.world.npcs) {
      if (Math.hypot(this.playerX - npc.config.x, this.playerZ - npc.config.z) < 4.0) {
        this.currentInteractPrompt = `Talk to ${npc.config.name}`;
        this.currentInteractSubtext = npc.config.role;
        this.currentInteractAction = () => {
          this.exitPointerLock();
          this.audio.playUiClick();
          this.callbacks.onOpenNpc(npc.config.id);
        };
        return;
      }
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
            this.digCooldown = 0.6;
            spot.dug = true;
            spot.markerGroup.visible = false;
            spot.chestRig.root.visible = true;
            this.audio.playDig();
            this.audio.playTreasureFanfare();
            this.spawnBurst(spot.config.x, spot.groundY + 0.5, spot.config.z, 16, 0xd8b679, 5.2, 0.8, 0.6);
            this.spawnBurst(spot.config.x, spot.groundY + 0.9, spot.config.z, 14, 0xffe270, 4.8, 0.65, 0.85);
            this.notify('Treasure Unearthed!', 'Press E again to claim the chest.', 'gold');
          };
          return;
        } else {
          this.currentInteractPrompt = 'Claim Treasure Chest';
          this.currentInteractSubtext = 'Stow inside your ship hold';
          this.currentInteractAction = () => {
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
            if (this.progression.tutorialStep < 4) this.progression.tutorialStep = 4;
            this.saveProgress();
            this.emitHudSnapshot();
          };
          return;
        }
      }
    }
  }

  private updateCamera(dt: number): void {
    const k = 1 - Math.exp(-8.5 * dt);
    const shake = this.cameraTrauma * this.cameraTrauma;
    const shakeX = (Math.random() - 0.5) * shake * 0.85;
    const shakeY = (Math.random() - 0.5) * shake * 0.65;

    if (this.controlMode === 'cannon') {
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
    } else if (this.controlMode === 'helm') {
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
    } else {
      const dist = 7.6;
      const horiz = Math.cos(this.camPitch) * dist;
      const vert = 2.6 + Math.sin(this.camPitch) * dist;
      _v1.set(
        this.playerX - Math.sin(this.camYaw) * horiz,
        Math.max(this.playerY + 1.1, this.playerY + vert),
        this.playerZ - Math.cos(this.camYaw) * horiz,
      );
      // Prevent camera dipping below terrain or ocean surface
      const camFloor = Math.max(
        getTerrainHeightAt(_v1.x, _v1.z).height + 1.2,
        getWaveHeight(_v1.x, _v1.z, this.elapsed, 0) + 1.1,
      );
      if (_v1.y < camFloor) _v1.y = camFloor;

      _v2.set(
        this.playerX + Math.sin(this.camYaw) * 2.0,
        this.playerY + 1.85,
        this.playerZ + Math.cos(this.camYaw) * 2.0,
      );
    }

    this.camPos.lerp(_v1, k);
    this.camLook.lerp(_v2, k);
    this.camera.position.set(this.camPos.x + shakeX, this.camPos.y + shakeY, this.camPos.z);
    this.camera.lookAt(this.camLook);

    // Subtle FOV kick when sailing fast
    const targetFov = this.controlMode === 'helm' ? 58 + Math.min(10, this.ship.speed * 0.35) : 58;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov += (targetFov - this.camera.fov) * (1 - Math.exp(-4 * dt));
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
    if (this.serpent.active && this.serpent.alive) {
      return {
        name: 'The Abyssal Serpent',
        subtitle: this.serpent.hp < this.serpent.maxHp * 0.5 ? 'Enraged Sea Leviathan' : 'Guardian of the Abyssal Trench',
        hp: Math.round(this.serpent.hp),
        maxHp: this.serpent.maxHp,
      };
    }
    if (this.enemyShip.alive && Math.hypot(this.ship.x - this.enemyShip.x, this.ship.z - this.enemyShip.z) < 95) {
      return {
        name: 'The Crimson Reaver',
        subtitle: 'Hostile Marauder Warship',
        hp: Math.round(this.enemyShip.hp),
        maxHp: this.enemyShip.maxHp,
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
    const tutIdx = this.progression.tutorialStep;
    const tutorialHint = tutIdx < TUTORIAL_STEPS.length ? TUTORIAL_STEPS[tutIdx] : null;

    // Clone progression shallowly so React sees discrete updates cleanly
    const snapshot: HudSnapshot = {
      mode: this.mode,
      controlMode: this.controlMode,
      playerHp: Math.round(this.playerHp),
      playerMaxHp: this.playerMaxHp,
      playerStamina: Math.round(this.playerStamina),
      playerX: Math.round(this.playerX),
      playerZ: Math.round(this.playerZ),
      playerHeading: this.controlMode === 'helm' ? this.ship.heading : this.camYaw,
      inWater: this.inWater,
      isBlocking: this.isBlocking,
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
      weather: this.weather,
      timeOfDay: this.timeOfDay,
      currentLocation: formatLocationLabel(this.playerX, this.playerZ),
      interactPrompt: this.currentInteractPrompt,
      interactSubtext: this.currentInteractSubtext,
      bossBar: this.getBossBar(),
      progression: {
        ...this.progression,
        treasures: [...this.progression.treasures],
        maps: [...this.progression.maps],
        discoveredIslands: [...this.progression.discoveredIslands],
        quests: { ...this.progression.quests },
        upgrades: { ...this.progression.upgrades, ownedIds: [...this.progression.upgrades.ownedIds] },
        stats: { ...this.progression.stats },
      },
      tutorialHint,
      enemyShipPos: {
        x: Math.round(this.enemyShip.x),
        z: Math.round(this.enemyShip.z),
        alive: this.enemyShip.alive,
      },
      serpentPos: {
        x: Math.round(this.serpent.x),
        z: Math.round(this.serpent.z),
        alive: this.serpent.alive,
        active: this.serpent.active,
      },
      isPointerLocked: this.isPointerLocked,
    };
    this.callbacks.onHudUpdate(snapshot);
  }

  public getActiveQuestConfig() {
    return QUESTS.find((q) => q.id === this.progression.activeQuestId) ?? QUESTS[0];
  }

  public dispose(): void {
    this.disposed = true;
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
    this.audio.dispose();
    this.textures.dispose();
    this.renderer.dispose();
  }
}
