import { STORY_WORLD_MARKERS } from './campaignData';

export type StoryBossPhase = 'dormant' | 'patrol' | 'telegraph' | 'strike' | 'vulnerable' | 'defeated';

export interface MorganBossState {
  active: boolean;
  alive: boolean;
  x: number;
  y: number;
  z: number;
  homeX: number;
  homeZ: number;
  heading: number;
  hp: number;
  maxHp: number;
  enraged: boolean;
  phase: StoryBossPhase;
  phaseTimer: number;
  hitFlash: number;
  attackCooldown: number;
  attackKind: 'slash' | 'pistol_barrage';
}

export interface DrownedKingBossState {
  active: boolean;
  alive: boolean;
  x: number;
  y: number;
  z: number;
  homeX: number;
  homeY: number;
  homeZ: number;
  heading: number;
  orbitAngle: number;
  hp: number;
  maxHp: number;
  enraged: boolean;
  phase: StoryBossPhase;
  phaseTimer: number;
  hitFlash: number;
  attackKind: 'abyssal_pulse' | 'tidal_surge';
}

export interface StoryBossStepResult {
  damagePlayer: number;
  telegraphLabel: string | null;
  shockwaveTriggered: boolean;
  rangedBoltTriggered: boolean;
  enteredPhase2: boolean;
}

export interface StoryBossDamageResult {
  dealt: number;
  vulnerableBonus: boolean;
  defeatedNow: boolean;
  enteredPhase2: boolean;
}

export function createMorganBossState(homeX = 562, homeZ = 162, homeY = 1.6): MorganBossState {
  return {
    active: false,
    alive: true,
    x: homeX,
    y: homeY,
    z: homeZ,
    homeX,
    homeZ,
    heading: -0.75,
    hp: 260,
    maxHp: 260,
    enraged: false,
    phase: 'dormant',
    phaseTimer: 0,
    hitFlash: 0,
    attackCooldown: 1.5,
    attackKind: 'slash',
  };
}

export function activateMorganBoss(boss: MorganBossState, startX: number, startY: number, startZ: number): void {
  boss.active = true;
  boss.alive = true;
  boss.hp = boss.maxHp;
  boss.enraged = false;
  boss.x = startX;
  boss.y = startY;
  boss.z = startZ;
  boss.homeX = startX;
  boss.homeZ = startZ;
  boss.phase = 'patrol';
  boss.phaseTimer = 1.2;
  boss.attackCooldown = 1.6;
  boss.hitFlash = 0;
}

export function stepMorganBoss(
  boss: MorganBossState,
  playerX: number,
  playerZ: number,
  dt: number,
): StoryBossStepResult {
  const result: StoryBossStepResult = {
    damagePlayer: 0,
    telegraphLabel: null,
    shockwaveTriggered: false,
    rangedBoltTriggered: false,
    enteredPhase2: false,
  };

  if (!boss.active || !boss.alive || boss.phase === 'defeated') return result;
  boss.hitFlash = Math.max(0, boss.hitFlash - dt);
  boss.attackCooldown = Math.max(0, boss.attackCooldown - dt);

  const dx = playerX - boss.x;
  const dz = playerZ - boss.z;
  const dist = Math.hypot(dx, dz);
  if (dist > 0.01) {
    boss.heading = Math.atan2(dx, dz);
  }

  // Retreat to Skull Reach home if player sails far away
  if (dist > 46) {
    const hdx = boss.homeX - boss.x;
    const hdz = boss.homeZ - boss.z;
    const hDist = Math.hypot(hdx, hdz);
    if (hDist > 1.5) {
      boss.x += (hdx / hDist) * 4.5 * dt;
      boss.z += (hdz / hDist) * 4.5 * dt;
    }
    boss.phase = 'patrol';
    return result;
  }

  const moveSpeed = boss.enraged ? 5.6 : 4.2;

  if (boss.phase === 'patrol') {
    if (dist > 3.6) {
      boss.x += (dx / dist) * moveSpeed * dt;
      boss.z += (dz / dist) * moveSpeed * dt;
    }
    if (boss.attackCooldown <= 0 && dist < 13.5) {
      boss.attackKind = dist > 6.2 ? 'pistol_barrage' : 'slash';
      boss.phase = 'telegraph';
      boss.phaseTimer = boss.enraged ? 0.85 : 1.15;
    }
  } else if (boss.phase === 'telegraph') {
    boss.phaseTimer -= dt;
    result.telegraphLabel =
      boss.attackKind === 'pistol_barrage'
        ? 'AIMING FLINTLOCK VOLLEY — DODGE!'
        : 'CRIMSON CUTLASS CLEAVE — STEP BACK!';
    if (boss.phaseTimer <= 0) {
      boss.phase = 'strike';
      boss.phaseTimer = 0.25;
      if (boss.attackKind === 'slash') {
        result.shockwaveTriggered = true;
        if (dist < 6.0) {
          result.damagePlayer = boss.enraged ? 24 : 17;
        }
      } else {
        result.rangedBoltTriggered = true;
        if (dist < 14.5) {
          result.damagePlayer = boss.enraged ? 20 : 14;
        }
      }
    }
  } else if (boss.phase === 'strike') {
    boss.phaseTimer -= dt;
    if (boss.phaseTimer <= 0) {
      boss.phase = 'vulnerable';
      boss.phaseTimer = boss.enraged ? 1.3 : 1.75;
    }
  } else if (boss.phase === 'vulnerable') {
    boss.phaseTimer -= dt;
    result.telegraphLabel = 'GUARD BROKEN — COUNTER-ATTACK (1.4× DMG)!';
    if (boss.phaseTimer <= 0) {
      boss.phase = 'patrol';
      boss.attackCooldown = boss.enraged ? 1.1 : 1.65;
    }
  }

  return result;
}

export function damageMorganBoss(boss: MorganBossState, rawDamage: number): StoryBossDamageResult {
  if (!boss.active || !boss.alive || rawDamage <= 0) {
    return { dealt: 0, vulnerableBonus: false, defeatedNow: false, enteredPhase2: false };
  }
  const vulnerableBonus = boss.phase === 'vulnerable';
  const dealt = Math.max(1, Math.round(rawDamage * (vulnerableBonus ? 1.4 : 1.0)));
  const wasEnraged = boss.enraged;
  boss.hp = Math.max(0, boss.hp - dealt);
  boss.hitFlash = 0.22;

  let enteredPhase2 = false;
  if (!wasEnraged && boss.hp > 0 && boss.hp <= boss.maxHp * 0.5) {
    boss.enraged = true;
    enteredPhase2 = true;
  }

  let defeatedNow = false;
  if (boss.hp <= 0) {
    boss.alive = false;
    boss.active = false;
    boss.phase = 'defeated';
    defeatedNow = true;
  }

  return { dealt, vulnerableBonus, defeatedNow, enteredPhase2 };
}

/* ======================== BOSS D: VAELOR, THE DROWNED KING ======================== */

export function createDrownedKingBossState(): DrownedKingBossState {
  const altar = STORY_WORLD_MARKERS.ch8AbyssalCore;
  return {
    active: false,
    alive: true,
    x: altar.x,
    y: -10.5,
    z: altar.z,
    homeX: altar.x,
    homeY: -10.5,
    homeZ: altar.z,
    heading: 0,
    orbitAngle: 0,
    hp: 460,
    maxHp: 460,
    enraged: false,
    phase: 'dormant',
    phaseTimer: 0,
    hitFlash: 0,
    attackKind: 'abyssal_pulse',
  };
}

export function activateDrownedKingBoss(boss: DrownedKingBossState): void {
  boss.active = true;
  boss.alive = true;
  boss.hp = boss.maxHp;
  boss.enraged = false;
  boss.x = boss.homeX;
  boss.y = boss.homeY;
  boss.z = boss.homeZ;
  boss.phase = 'patrol';
  boss.phaseTimer = 2.0;
  boss.hitFlash = 0;
}

export function stepDrownedKingBoss(
  boss: DrownedKingBossState,
  playerX: number,
  playerY: number,
  playerZ: number,
  dt: number,
): StoryBossStepResult {
  const result: StoryBossStepResult = {
    damagePlayer: 0,
    telegraphLabel: null,
    shockwaveTriggered: false,
    rangedBoltTriggered: false,
    enteredPhase2: false,
  };

  if (!boss.active || !boss.alive || boss.phase === 'defeated') return result;
  boss.hitFlash = Math.max(0, boss.hitFlash - dt);

  const dx = playerX - boss.x;
  const dy = playerY - boss.y;
  const dz = playerZ - boss.z;
  const dist3d = Math.hypot(dx, dy, dz);
  boss.heading = Math.atan2(dx, dz);

  // Smooth orbital glide around the Heart of the Abyss altar
  const orbitSpeed = boss.enraged ? 0.95 : 0.6;
  boss.orbitAngle += orbitSpeed * dt;
  const orbitRadius = boss.enraged ? 7.5 : 5.8;
  const desiredX = boss.homeX + Math.cos(boss.orbitAngle) * orbitRadius;
  const desiredZ = boss.homeZ + Math.sin(boss.orbitAngle) * orbitRadius;
  const desiredY = boss.homeY + Math.sin(boss.orbitAngle * 1.7) * 1.4;

  if (boss.phase === 'patrol') {
    boss.x += (desiredX - boss.x) * Math.min(1, dt * 2.2);
    boss.y += (desiredY - boss.y) * Math.min(1, dt * 2.2);
    boss.z += (desiredZ - boss.z) * Math.min(1, dt * 2.2);
    boss.phaseTimer -= dt;
    if (boss.phaseTimer <= 0 && dist3d < 42) {
      boss.attackKind = dist3d > 14 ? 'tidal_surge' : 'abyssal_pulse';
      boss.phase = 'telegraph';
      boss.phaseTimer = boss.enraged ? 1.15 : 1.45;
    }
  } else if (boss.phase === 'telegraph') {
    boss.phaseTimer -= dt;
    result.telegraphLabel =
      boss.attackKind === 'tidal_surge'
        ? 'VAELOR SUMMONS ABYSSAL LANCE — SWIM LATERALLY!'
        : 'CROWN OF THE GREAT DROWNING — SWIM CLEAR OF SHOCKWAVE!';
    if (boss.phaseTimer <= 0) {
      boss.phase = 'strike';
      boss.phaseTimer = 0.35;
      if (boss.attackKind === 'abyssal_pulse') {
        result.shockwaveTriggered = true;
        if (dist3d < 12.5) {
          result.damagePlayer = boss.enraged ? 28 : 20;
        }
      } else {
        result.rangedBoltTriggered = true;
        if (dist3d < 28) {
          result.damagePlayer = boss.enraged ? 22 : 15;
        }
      }
    }
  } else if (boss.phase === 'strike') {
    boss.phaseTimer -= dt;
    if (boss.phaseTimer <= 0) {
      boss.phase = 'vulnerable';
      boss.phaseTimer = boss.enraged ? 1.85 : 2.35;
    }
  } else if (boss.phase === 'vulnerable') {
    boss.phaseTimer -= dt;
    result.telegraphLabel = 'HEART SHIELD CRACKED — STRIKE NOW (1.5× DMG)!';
    if (boss.phaseTimer <= 0) {
      boss.phase = 'patrol';
      boss.phaseTimer = boss.enraged ? 1.8 : 2.5;
    }
  }

  return result;
}

export function damageDrownedKingBoss(
  boss: DrownedKingBossState,
  rawDamage: number,
): StoryBossDamageResult {
  if (!boss.active || !boss.alive || rawDamage <= 0) {
    return { dealt: 0, vulnerableBonus: false, defeatedNow: false, enteredPhase2: false };
  }
  const vulnerableBonus = boss.phase === 'vulnerable';
  const dealt = Math.max(1, Math.round(rawDamage * (vulnerableBonus ? 1.5 : 1.0)));
  const wasEnraged = boss.enraged;
  boss.hp = Math.max(0, boss.hp - dealt);
  boss.hitFlash = 0.24;

  let enteredPhase2 = false;
  if (!wasEnraged && boss.hp > 0 && boss.hp <= boss.maxHp * 0.5) {
    boss.enraged = true;
    enteredPhase2 = true;
  }

  let defeatedNow = false;
  if (boss.hp <= 0) {
    boss.alive = false;
    boss.active = false;
    boss.phase = 'defeated';
    defeatedNow = true;
  }

  return { dealt, vulnerableBonus, defeatedNow, enteredPhase2 };
}
