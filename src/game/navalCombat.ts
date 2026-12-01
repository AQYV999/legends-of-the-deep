import type {
  CannonAmmoType,
  EnemyAiState,
  EnemyBestiaryId,
  EnemyShipClassId,
  FleetRole,
  ProgressionState,
  ShipClassId,
  ShipPhysicsState,
  ShipStationRole,
  TreasureTier,
} from './types';

export interface CannonAmmoSpec {
  id: CannonAmmoType;
  name: string;
  shortLabel: string;
  roleHint: string;
  hullDamage: number;
  sailDamage: number;
  fireIgnite: number;
  reloadMult: number;
  speed: number;
  gravity: number;
  breachBonus: number;
  colorHex: string;
  trailColorHex: number;
  shopPackCount: number;
  shopPackCost: number;
}

export const CANNON_AMMO_SPECS: Record<CannonAmmoType, CannonAmmoSpec> = {
  standard: {
    id: 'standard',
    name: 'Standard Iron Shot',
    shortLabel: 'Standard',
    roleHint: 'Balanced Hull',
    hullDamage: 36,
    sailDamage: 8,
    fireIgnite: 0,
    reloadMult: 1.0,
    speed: 58,
    gravity: 14.2,
    breachBonus: 0,
    colorHex: '#cbd5e1',
    trailColorHex: 0xd8dce0,
    shopPackCount: 16,
    shopPackCost: 45,
  },
  chain: {
    id: 'chain',
    name: 'Chain Shot',
    shortLabel: 'Chain',
    roleHint: 'Shreds Sails',
    hullDamage: 14,
    sailDamage: 42,
    fireIgnite: 0,
    reloadMult: 1.15,
    speed: 53,
    gravity: 15.0,
    breachBonus: 0,
    colorHex: '#7ed6f5',
    trailColorHex: 0x8be2ff,
    shopPackCount: 10,
    shopPackCost: 55,
  },
  incendiary: {
    id: 'incendiary',
    name: 'Incendiary Shot',
    shortLabel: 'Fire',
    roleHint: 'Ignites Deck',
    hullDamage: 24,
    sailDamage: 16,
    fireIgnite: 46,
    reloadMult: 1.25,
    speed: 55,
    gravity: 14.5,
    breachBonus: 0.08,
    colorHex: '#ff8a3d',
    trailColorHex: 0xff6b22,
    shopPackCount: 8,
    shopPackCost: 70,
  },
  heavy: {
    id: 'heavy',
    name: 'Heavy Iron Ball',
    shortLabel: 'Heavy',
    roleHint: 'Crushing Hull',
    hullDamage: 62,
    sailDamage: 12,
    fireIgnite: 0,
    reloadMult: 1.65,
    speed: 48,
    gravity: 17.4,
    breachBonus: 0.35,
    colorHex: '#f5cb5c',
    trailColorHex: 0xffbe55,
    shopPackCount: 8,
    shopPackCost: 85,
  },
};

export const CANNON_AMMO_ORDER: CannonAmmoType[] = ['standard', 'chain', 'incendiary', 'heavy'];

export interface ShipClassSpec {
  id: ShipClassId;
  name: string;
  tagline: string;
  description: string;
  cost: number;
  minLevel: number;
  speedMult: number;
  turnMult: number;
  hullBonus: number;
  salvoSize: number; // cannons per broadside volley
  storageBonus: number;
  equipmentSlots: number;
  isLegendaryClass?: boolean;
  scaleLength: number;
  scaleBeam: number;
}

export const SHIP_CLASS_SPECS: Record<ShipClassId, ShipClassSpec> = {
  sloop: {
    id: 'sloop',
    name: 'Corsair Sloop',
    tagline: 'Fast & Agile',
    description: 'Nimble single-mast raider with crisp rudder response and light draft. Ideal for dodging heavy broadsides.',
    cost: 0,
    minLevel: 1,
    speedMult: 1.0,
    turnMult: 1.16,
    hullBonus: 0,
    salvoSize: 1,
    storageBonus: 0,
    equipmentSlots: 1,
    scaleLength: 1.0,
    scaleBeam: 1.0,
  },
  brigantine: {
    id: 'brigantine',
    name: 'Interceptor Brigantine',
    tagline: 'Balanced Twin-Broadside',
    description: 'Twin-masted pirate hunter combining brisk open-ocean speed with twin broadside volleys and reinforced timbers.',
    cost: 920,
    minLevel: 2,
    speedMult: 1.07,
    turnMult: 0.96,
    hullBonus: 55,
    salvoSize: 2,
    storageBonus: 3,
    equipmentSlots: 2,
    scaleLength: 1.16,
    scaleBeam: 1.08,
  },
  galleon: {
    id: 'galleon',
    name: 'Sovereign War Galleon',
    tagline: 'Heavy Triple-Broadside',
    description: 'Towering three-gun-per-side warship built to weather fleet ambushes and smash rival galleons, trading agility for raw firepower.',
    cost: 1950,
    minLevel: 3,
    speedMult: 0.92,
    turnMult: 0.78,
    hullBonus: 130,
    salvoSize: 3,
    storageBonus: 6,
    equipmentSlots: 2,
    scaleLength: 1.32,
    scaleBeam: 1.2,
  },
  wayfarer: {
    id: 'wayfarer',
    name: 'The Wayfarer',
    tagline: 'Legendary Exploration Clipper',
    description: 'Sleek Far Meridian clipper built for blistering open-ocean speed and razor-sharp tacking across Rogue Currents. Trades heavy armor for unrivaled pace.',
    cost: 1450,
    minLevel: 2,
    speedMult: 1.24,
    turnMult: 1.22,
    hullBonus: 65,
    salvoSize: 2,
    storageBonus: 5,
    equipmentSlots: 2,
    isLegendaryClass: true,
    scaleLength: 1.22,
    scaleBeam: 0.96,
  },
  iron_tide: {
    id: 'iron_tide',
    name: 'The Iron Tide',
    tagline: 'Legendary Armored Dreadnought',
    description: 'Iron-plated northern warship sporting massive hull armor and crushing 4-gun broadsides, trading sailing speed and cargo hold for battlefield dominance.',
    cost: 2450,
    minLevel: 4,
    speedMult: 0.84,
    turnMult: 0.72,
    hullBonus: 210,
    salvoSize: 4,
    storageBonus: 2,
    equipmentSlots: 2,
    isLegendaryClass: true,
    scaleLength: 1.36,
    scaleBeam: 1.28,
  },
  meridian: {
    id: 'meridian',
    name: 'The Meridian',
    tagline: 'Legendary Deep-Horizon Vessel',
    description: 'Flagship long-range expedition vessel engineered at New Haven: vast cargo capacity, balanced durability, brisk cruising pace, and 3 Special Equipment slots.',
    cost: 2850,
    minLevel: 4,
    speedMult: 1.12,
    turnMult: 0.98,
    hullBonus: 125,
    salvoSize: 3,
    storageBonus: 12,
    equipmentSlots: 3,
    isLegendaryClass: true,
    scaleLength: 1.3,
    scaleBeam: 1.16,
  },
};

export const SHIP_CLASS_ORDER: ShipClassId[] = [
  'sloop',
  'brigantine',
  'galleon',
  'wayfarer',
  'iron_tide',
  'meridian',
];

export interface EnemyWarshipSpec {
  shipClass: EnemyShipClassId;
  bestiaryId: EnemyBestiaryId;
  label: string;
  maxHp: number;
  baseSpeed: number;
  turnRate: number;
  preferredRange: number;
  detectRange: number;
  fireRange: number;
  fireCooldown: number;
  salvoCount: number;
  cannonDamage: number;
  ammoChoice: CannonAmmoType;
  retreatHpRatio: number; // 0 = never retreats
  hitRadius: number;
  crewCount: number;
  goldReward: number;
  xpReward: number;
  lootTier: TreasureTier;
  respawnDelay: number;
}

export const ENEMY_WARSHIP_SPECS: Record<EnemyShipClassId, EnemyWarshipSpec> = {
  sloop: {
    shipClass: 'sloop',
    bestiaryId: 'pirate_sloop',
    label: 'Pirate Sloop',
    maxHp: 115,
    baseSpeed: 13.4,
    turnRate: 1.05,
    preferredRange: 38,
    detectRange: 118,
    fireRange: 80,
    fireCooldown: 3.4,
    salvoCount: 1,
    cannonDamage: 12,
    ammoChoice: 'standard',
    retreatHpRatio: 0.24,
    hitRadius: 7.5,
    crewCount: 2,
    goldReward: 125,
    xpReward: 165,
    lootTier: 'silver_chest',
    respawnDelay: 58,
  },
  brigantine: {
    shipClass: 'brigantine',
    bestiaryId: 'crimson_reaver',
    label: 'Pirate Brigantine',
    maxHp: 210,
    baseSpeed: 11.8,
    turnRate: 0.84,
    preferredRange: 48,
    detectRange: 128,
    fireRange: 92,
    fireCooldown: 3.6,
    salvoCount: 2,
    cannonDamage: 14,
    ammoChoice: 'chain',
    retreatHpRatio: 0.18,
    hitRadius: 9.2,
    crewCount: 3,
    goldReward: 210,
    xpReward: 245,
    lootTier: 'gold_chest',
    respawnDelay: 68,
  },
  galleon: {
    shipClass: 'galleon',
    bestiaryId: 'pirate_galleon',
    label: 'Pirate Galleon',
    maxHp: 330,
    baseSpeed: 9.6,
    turnRate: 0.62,
    preferredRange: 56,
    detectRange: 136,
    fireRange: 102,
    fireCooldown: 4.1,
    salvoCount: 3,
    cannonDamage: 16,
    ammoChoice: 'heavy',
    retreatHpRatio: 0.14,
    hitRadius: 11.0,
    crewCount: 4,
    goldReward: 340,
    xpReward: 360,
    lootTier: 'ancient_relic',
    respawnDelay: 82,
  },
  ghost: {
    shipClass: 'ghost',
    bestiaryId: 'phantom_galleon',
    label: 'Ghost Ship',
    maxHp: 260,
    baseSpeed: 12.6,
    turnRate: 0.92,
    preferredRange: 50,
    detectRange: 155,
    fireRange: 96,
    fireCooldown: 3.2,
    salvoCount: 2,
    cannonDamage: 17,
    ammoChoice: 'incendiary',
    retreatHpRatio: 0,
    hitRadius: 9.8,
    crewCount: 3,
    goldReward: 300,
    xpReward: 340,
    lootTier: 'ancient_relic',
    respawnDelay: 95,
  },
  dread_admiral: {
    shipClass: 'dread_admiral',
    bestiaryId: 'dread_admiral',
    label: 'Dread Admiral Flagship',
    maxHp: 480,
    baseSpeed: 10.8,
    turnRate: 0.74,
    preferredRange: 58,
    detectRange: 165,
    fireRange: 112,
    fireCooldown: 3.4,
    salvoCount: 3,
    cannonDamage: 18,
    ammoChoice: 'incendiary',
    retreatHpRatio: 0,
    hitRadius: 12.2,
    crewCount: 4,
    goldReward: 750,
    xpReward: 680,
    lootTier: 'legendary_artifact',
    respawnDelay: 125,
  },
};

export interface EnemyWarshipState {
  id: string;
  name: string;
  shipClass: EnemyShipClassId;
  fleetRole: FleetRole;
  x: number;
  z: number;
  heading: number;
  speed: number;
  hp: number;
  maxHp: number;
  sailIntegrity: number; // 0..100
  fireLevel: number; // 0..100
  aiState: EnemyAiState;
  bossPhase: 1 | 2 | 3;
  alive: boolean;
  sinkingTimer: number;
  respawnTimer: number;
  fireCooldown: number;
  repositionTimer: number;
  broadsideSign: 1 | -1;
  patrolCenterX: number;
  patrolCenterZ: number;
  patrolRadiusX: number;
  patrolRadiusZ: number;
  orbitAngle: number;
  hitFlash: number;
  boarded: boolean;
}

export function createEnemyWarshipState(params: {
  id: string;
  name: string;
  shipClass: EnemyShipClassId;
  fleetRole: FleetRole;
  patrolCenterX: number;
  patrolCenterZ: number;
  patrolRadiusX: number;
  patrolRadiusZ: number;
  orbitAngle: number;
}): EnemyWarshipState {
  const spec = ENEMY_WARSHIP_SPECS[params.shipClass];
  return {
    id: params.id,
    name: params.name,
    shipClass: params.shipClass,
    fleetRole: params.fleetRole,
    x: params.patrolCenterX + Math.cos(params.orbitAngle) * params.patrolRadiusX,
    z: params.patrolCenterZ + Math.sin(params.orbitAngle) * params.patrolRadiusZ,
    heading: params.orbitAngle + Math.PI * 0.5,
    speed: spec.baseSpeed * 0.65,
    hp: spec.maxHp,
    maxHp: spec.maxHp,
    sailIntegrity: 100,
    fireLevel: 0,
    aiState: 'patrol',
    bossPhase: 1,
    alive: true,
    sinkingTimer: 0,
    respawnTimer: 0,
    fireCooldown: 2.2,
    repositionTimer: 0,
    broadsideSign: params.fleetRole === 'flanker' ? -1 : 1,
    patrolCenterX: params.patrolCenterX,
    patrolCenterZ: params.patrolCenterZ,
    patrolRadiusX: params.patrolRadiusX,
    patrolRadiusZ: params.patrolRadiusZ,
    orbitAngle: params.orbitAngle,
    hitFlash: 0,
    boarded: false,
  };
}

export interface EnemyWarshipStepResult {
  shouldFire: boolean;
  salvoCount: number;
  ammoType: CannonAmmoType;
  cannonDamage: number;
  phaseChangedTo?: 2 | 3;
  fireBurnedOut?: boolean;
  sunkByFire?: boolean;
}

function wrapAngleRad(diff: number): number {
  let d = diff;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Pure 8-state tactical naval AI controller for Pirate Sloops, Brigantines, Galleons,
 * Ghost Ships, and The Dread Admiral flagship.
 */
export function stepEnemyWarshipAi(
  ship: EnemyWarshipState,
  input: {
    dt: number;
    playerShipX: number;
    playerShipZ: number;
    playerInHarbor: boolean;
    isGrappled: boolean;
    elapsed: number;
  },
): EnemyWarshipStepResult {
  const spec = ENEMY_WARSHIP_SPECS[ship.shipClass];
  const res: EnemyWarshipStepResult = {
    shouldFire: false,
    salvoCount: spec.salvoCount,
    ammoType: spec.ammoChoice,
    cannonDamage: spec.cannonDamage,
  };

  if (!ship.alive) {
    ship.aiState = 'sinking';
    return res;
  }

  // Ongoing deck fire deals periodic burn damage and slowly decays
  if (ship.fireLevel > 0) {
    const fireDps = (ship.fireLevel / 100) * 7.5;
    ship.hp = Math.max(0, ship.hp - fireDps * input.dt);
    ship.fireLevel = Math.max(0, ship.fireLevel - 4.2 * input.dt);
    if (ship.fireLevel <= 0) res.fireBurnedOut = true;
    if (ship.hp <= 0) {
      ship.alive = false;
      ship.aiState = 'sinking';
      ship.sinkingTimer = 3.6;
      res.sunkByFire = true;
      return res;
    }
  }

  // Dread Admiral 3-Phase Boss Escalation
  if (ship.shipClass === 'dread_admiral') {
    const hpRatio = ship.hp / Math.max(1, ship.maxHp);
    if (hpRatio <= 0.32 && ship.bossPhase < 3) {
      ship.bossPhase = 3;
      res.phaseChangedTo = 3;
    } else if (hpRatio <= 0.68 && ship.bossPhase < 2) {
      ship.bossPhase = 2;
      res.phaseChangedTo = 2;
    }
  }

  // While grappled for live boarding, lock both hulls steady alongside one another
  if (input.isGrappled) {
    ship.speed *= Math.max(0, 1 - input.dt * 4);
    ship.aiState = 'reposition';
    return res;
  }

  const dx = input.playerShipX - ship.x;
  const dz = input.playerShipZ - ship.z;
  const dist = Math.hypot(dx, dz);
  const angleToPlayer = Math.atan2(dx, dz);
  const hpRatio = ship.hp / Math.max(1, ship.maxHp);

  // Sail damage degrades sailing speed & rudder turn effectiveness
  const sailFactor = 0.34 + 0.66 * (ship.sailIntegrity / 100);
  const effectiveSpeed = spec.baseSpeed * sailFactor;
  const effectiveTurn = spec.turnRate * (0.55 + 0.45 * sailFactor);

  // Determine tactical AI state transitions
  if (input.playerInHarbor || dist > spec.detectRange + 42) {
    ship.aiState = 'patrol';
  } else if (spec.retreatHpRatio > 0 && hpRatio <= spec.retreatHpRatio) {
    ship.aiState = 'retreat';
  } else if (ship.aiState === 'patrol' && dist <= spec.detectRange) {
    ship.aiState = 'detect';
  } else if (ship.repositionTimer > 0) {
    ship.repositionTimer -= input.dt;
    ship.aiState = 'reposition';
  } else {
    const pref =
      ship.shipClass === 'dread_admiral'
        ? ship.bossPhase === 1
          ? 64
          : ship.bossPhase === 2
            ? 44
            : 32
        : ship.fleetRole === 'flanker'
          ? spec.preferredRange * 0.86
          : spec.preferredRange;

    if (dist > pref + 18) {
      ship.aiState = 'pursue';
    } else {
      ship.aiState = 'broadside';
    }
  }

  let desiredHeading = ship.heading;
  let speedScale = 0.72;

  if (ship.aiState === 'patrol') {
    ship.orbitAngle += input.dt * (ship.shipClass === 'sloop' ? 0.15 : 0.09);
    const tx = ship.patrolCenterX + Math.cos(ship.orbitAngle) * ship.patrolRadiusX;
    const tz = ship.patrolCenterZ + Math.sin(ship.orbitAngle) * ship.patrolRadiusZ;
    desiredHeading = Math.atan2(tx - ship.x, tz - ship.z);
    speedScale = 0.64;
  } else if (ship.aiState === 'detect') {
    desiredHeading = angleToPlayer;
    speedScale = 0.85;
    ship.aiState = 'pursue';
  } else if (ship.aiState === 'pursue') {
    // Flankers and Ghost Ships weave slightly instead of sailing dead straight
    const weave =
      ship.shipClass === 'ghost'
        ? Math.sin(input.elapsed * 1.35) * 0.48
        : ship.fleetRole === 'flanker' || (ship.shipClass === 'dread_admiral' && ship.bossPhase === 2)
          ? ship.broadsideSign * 0.34
          : 0;
    desiredHeading = angleToPlayer + weave;
    speedScale = ship.shipClass === 'dread_admiral' && ship.bossPhase === 2 ? 1.12 : 1.0;
  } else if (ship.aiState === 'broadside') {
    // Turn perpendicular to present port/starboard cannons for broadside volleys
    const orbitBias = dist < spec.preferredRange * 0.72 ? 0.25 : -0.15;
    desiredHeading = angleToPlayer + ship.broadsideSign * (Math.PI * 0.5 + orbitBias);
    speedScale = ship.shipClass === 'dread_admiral' && ship.bossPhase === 3 ? 0.52 : 0.84;
  } else if (ship.aiState === 'reposition') {
    desiredHeading = angleToPlayer + ship.broadsideSign * (Math.PI * 0.72);
    speedScale = 0.92;
  } else if (ship.aiState === 'retreat') {
    desiredHeading = angleToPlayer + Math.PI;
    speedScale = 1.04;
  }

  const headingDiff = wrapAngleRad(desiredHeading - ship.heading);
  ship.heading += Math.max(-effectiveTurn * input.dt, Math.min(effectiveTurn * input.dt, headingDiff));
  ship.speed = effectiveSpeed * speedScale;
  ship.x += Math.sin(ship.heading) * ship.speed * input.dt;
  ship.z += Math.cos(ship.heading) * ship.speed * input.dt;

  // Broadside Firing Check — requires enemy to actually present a flank angle (not bow/stern)
  ship.fireCooldown = Math.max(0, ship.fireCooldown - input.dt);
  if (
    !input.playerInHarbor &&
    ship.aiState !== 'patrol' &&
    ship.aiState !== 'retreat' &&
    dist <= spec.fireRange &&
    ship.fireCooldown <= 0
  ) {
    const relAngle = Math.abs(wrapAngleRad(angleToPlayer - ship.heading));
    const hasBroadsideArc = relAngle > 0.42 && relAngle < Math.PI - 0.42;
    if (hasBroadsideArc || dist < 44) {
      ship.aiState = 'fire';
      const phaseCooldownScale =
        ship.shipClass === 'dread_admiral'
          ? ship.bossPhase === 2
            ? 0.76
            : ship.bossPhase === 3
              ? 1.15
              : 1.0
          : 1.0;
      ship.fireCooldown = spec.fireCooldown * phaseCooldownScale;
      ship.repositionTimer = ship.shipClass === 'sloop' ? 2.1 : 1.5;
      if (ship.shipClass === 'dread_admiral' && ship.bossPhase === 2) {
        ship.broadsideSign = ship.broadsideSign === 1 ? -1 : 1;
      }

      res.shouldFire = true;
      res.salvoCount =
        ship.shipClass === 'dread_admiral' && ship.bossPhase === 2
          ? spec.salvoCount + 1
          : spec.salvoCount;
      res.ammoType =
        ship.shipClass === 'dread_admiral'
          ? ship.bossPhase === 1
            ? 'heavy'
            : ship.bossPhase === 2
              ? 'incendiary'
              : 'chain'
          : spec.ammoChoice;
      res.cannonDamage = spec.cannonDamage;
    }
  }

  return res;
}

/** Apply a player cannonball hit (with ammo-specific hull/sail/fire effects) to an enemy warship */
export function applyCannonHitToWarship(
  ship: EnemyWarshipState,
  ammoType: CannonAmmoType,
  cannonMultiplier: number,
  isBroadsideCrit = false,
): {
  hullDamage: number;
  sailDamage: number;
  fireAdded: number;
  sunkNow: boolean;
} {
  const spec = CANNON_AMMO_SPECS[ammoType];
  const critMult = isBroadsideCrit ? 1.18 : 1.0;
  const hullDamage = Math.round(spec.hullDamage * cannonMultiplier * critMult);
  const sailDamage = Math.round(spec.sailDamage * (0.9 + cannonMultiplier * 0.1));
  const fireAdded = spec.fireIgnite;

  ship.hp = Math.max(0, ship.hp - hullDamage);
  ship.sailIntegrity = Math.max(10, ship.sailIntegrity - sailDamage);
  if (fireAdded > 0) {
    ship.fireLevel = Math.min(100, ship.fireLevel + fireAdded);
  }
  ship.hitFlash = 0.18;

  const sunkNow = ship.alive && ship.hp <= 0;
  if (sunkNow) {
    ship.alive = false;
    ship.aiState = 'sinking';
    ship.sinkingTimer = 3.6;
  }

  return { hullDamage, sailDamage, fireAdded, sunkNow };
}

/** Apply realistic naval cannon impact to the player's ship across Hull, Sails, Leaks, Fire & Crew */
export function applyAdvancedPlayerShipDamage(
  ship: ShipPhysicsState,
  rawDamage: number,
  ammoType: CannonAmmoType,
): {
  hullDamage: number;
  sailDamage: number;
  fireIgnited: boolean;
  newLeakOpened: boolean;
  sunk: boolean;
} {
  const spec = CANNON_AMMO_SPECS[ammoType];
  const hullDamage = Math.max(4, Math.round(rawDamage));
  const sailDamage = ammoType === 'chain' ? 28 : ammoType === 'incendiary' ? 12 : 5;

  ship.hull = Math.max(0, ship.hull - hullDamage);
  ship.sailIntegrity = Math.max(18, ship.sailIntegrity - sailDamage);

  let fireIgnited = false;
  if (ammoType === 'incendiary') {
    const prev = ship.fireLevel;
    ship.fireLevel = Math.min(100, ship.fireLevel + 42);
    fireIgnited = prev === 0 || ship.fireLevel > prev;
  }

  let newLeakOpened = false;
  const breachThreshold = ammoType === 'heavy' ? 8 : 12;
  if (hullDamage >= breachThreshold) {
    const inactive = ship.leaks.find((l) => !l.active);
    if (inactive) {
      inactive.active = true;
      newLeakOpened = true;
    }
  }

  // Crew readiness dips slightly when hit by fire or heavy impacts
  if (ammoType === 'incendiary' || ammoType === 'heavy') {
    ship.crewReadiness = Math.max(40, ship.crewReadiness - 8);
  }

  return {
    hullDamage,
    sailDamage,
    fireIgnited,
    newLeakOpened,
    sunk: ship.hull <= 0,
  };
}

/** Tick ongoing ship fire damage and crew readiness recovery/strain */
export function stepPlayerShipCombatConditions(
  ship: ShipPhysicsState,
  dt: number,
  isRainingOrStorm: boolean,
): { fireDamaged: boolean; sunkByFire: boolean } {
  let fireDamaged = false;
  if (ship.fireLevel > 0) {
    // Rain/storms naturally help suppress deck fires faster
    const naturalDecay = isRainingOrStorm ? 7.5 : 1.6;
    const burnDps = (ship.fireLevel / 100) * 4.2;
    ship.hull = Math.max(0, ship.hull - burnDps * dt);
    ship.sailIntegrity = Math.max(18, ship.sailIntegrity - (ship.fireLevel / 100) * 1.4 * dt);
    ship.fireLevel = Math.max(0, ship.fireLevel - naturalDecay * dt);
    ship.crewReadiness = Math.max(35, ship.crewReadiness - 2.2 * dt);
    fireDamaged = true;
  } else {
    const activeLeaks = ship.leaks.filter((l) => l.active).length;
    if (activeLeaks === 0 && ship.waterLevel < 25) {
      ship.crewReadiness = Math.min(100, ship.crewReadiness + 4.5 * dt);
    }
  }

  return {
    fireDamaged,
    sunkByFire: ship.hull <= 0,
  };
}

/** Extinguish deck fires with seawater bucket (cannot save an already sunk hull) */
export function extinguishShipFire(ship: ShipPhysicsState): {
  extinguished: boolean;
  amount: number;
  message: string;
} {
  if (ship.hull <= 0) {
    return { extinguished: false, amount: 0, message: 'Ship is already sinking!' };
  }
  if (ship.fireLevel <= 0) {
    return { extinguished: false, amount: 0, message: 'No deck fires burning.' };
  }
  const prev = ship.fireLevel;
  ship.fireLevel = Math.max(0, ship.fireLevel - 58);
  const amount = Math.round(prev - ship.fireLevel);
  return {
    extinguished: true,
    amount,
    message:
      ship.fireLevel <= 0
        ? 'Deck flames extinguished!'
        : `Doused flames (${Math.round(ship.fireLevel)}% fire remaining).`,
  };
}

/** Patch torn sails using a timber/canvas plank when no hull leaks need priority */
export function repairShipSails(
  ship: ShipPhysicsState,
  progression: ProgressionState,
): { repaired: boolean; message: string } {
  if (ship.hull <= 0) {
    return { repaired: false, message: 'Hull destroyed — cannot mend sails!' };
  }
  if (ship.sailIntegrity >= 98) {
    return { repaired: false, message: 'Sails are already taut and intact.' };
  }
  if (progression.planks <= 0) {
    return { repaired: false, message: 'No planks/canvas left! Restock at Tortuga.' };
  }
  progression.planks -= 1;
  ship.sailIntegrity = Math.min(100, ship.sailIntegrity + 42);
  return {
    repaired: true,
    message: `Sails mended to ${Math.round(ship.sailIntegrity)}%!`,
  };
}

/** Determine whether the player can fire grappling hooks and board a nearby hostile warship */
export function canBoardWarship(
  playerShipX: number,
  playerShipZ: number,
  playerSpeed: number,
  enemy: EnemyWarshipState,
): boolean {
  if (!enemy.alive || enemy.boarded || enemy.hp <= 0) return false;
  const dist = Math.hypot(playerShipX - enemy.x, playerShipZ - enemy.z);
  const spec = ENEMY_WARSHIP_SPECS[enemy.shipClass];
  const grappleRange = spec.hitRadius + 20;
  if (dist > grappleRange) return false;
  if (playerSpeed > 13.5) return false;
  // Dread Admiral unlocks boarding in Phase 3 or when sails crippled; normal ships boardable when close or weakened
  if (enemy.shipClass === 'dread_admiral') {
    return enemy.bossPhase === 3 || enemy.hp <= enemy.maxHp * 0.36 || enemy.sailIntegrity <= 55;
  }
  return dist <= grappleRange - 4 || enemy.hp <= enemy.maxHp * 0.65 || enemy.sailIntegrity <= 70;
}

/** Get ammo stock count from ProgressionState */
export function getAmmoStockCount(progression: ProgressionState, ammo: CannonAmmoType): number {
  if (ammo === 'standard') return progression.cannonballs;
  if (ammo === 'chain') return progression.chainShot;
  if (ammo === 'incendiary') return progression.incendiaryShot;
  return progression.heavyShot;
}

/** Consume 1 round of the specified cannon ammunition type */
export function consumeAmmoStock(progression: ProgressionState, ammo: CannonAmmoType): boolean {
  if (getAmmoStockCount(progression, ammo) <= 0) return false;
  if (ammo === 'standard') progression.cannonballs -= 1;
  else if (ammo === 'chain') progression.chainShot -= 1;
  else if (ammo === 'incendiary') progression.incendiaryShot -= 1;
  else progression.heavyShot -= 1;
  return true;
}

/** Add ammo rounds to ProgressionState */
export function addAmmoStock(progression: ProgressionState, ammo: CannonAmmoType, amount: number): void {
  if (ammo === 'standard') progression.cannonballs += amount;
  else if (ammo === 'chain') progression.chainShot += amount;
  else if (ammo === 'incendiary') progression.incendiaryShot += amount;
  else progression.heavyShot += amount;
}

/** Purchase or switch the player's ship class (Sloop, Brigantine, Galleon) */
export function purchaseOrSwitchShipClass(
  progression: ProgressionState,
  targetClass: ShipClassId,
): { ok: boolean; purchased: boolean; message: string } {
  const spec = SHIP_CLASS_SPECS[targetClass];
  const owned = progression.upgrades.ownedShipClasses.includes(targetClass);
  if (owned) {
    progression.upgrades.shipClass = targetClass;
    return { ok: true, purchased: false, message: `Commanding ${spec.name}!` };
  }
  if (progression.level < spec.minLevel) {
    return { ok: false, purchased: false, message: `Requires Rank Level ${spec.minLevel}.` };
  }
  if (progression.gold < spec.cost) {
    return { ok: false, purchased: false, message: `Need ${spec.cost} Gold to commission ${spec.name}.` };
  }
  progression.gold -= spec.cost;
  progression.upgrades.ownedShipClasses.push(targetClass);
  progression.upgrades.shipClass = targetClass;
  return { ok: true, purchased: true, message: `Commissioned ${spec.name}!` };
}

export const STATION_ROLE_META: Record<
  ShipStationRole,
  { label: string; bonusText: string }
> = {
  captain: { label: 'Captain', bonusText: '+12% Rudder & Sail Discipline' },
  gunner: { label: 'Gunner', bonusText: '+14% Cannon Reload Speed' },
  repair_crew: { label: 'Repair Crew', bonusText: '+25% Faster Hull, Sail & Fire Control' },
  navigator: { label: 'Navigator', bonusText: 'Extended Horizon & Fleet Tracking' },
};
