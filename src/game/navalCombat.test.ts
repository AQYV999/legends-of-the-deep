import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialProgression } from './constants';
import {
  CANNON_AMMO_SPECS,
  ENEMY_WARSHIP_SPECS,
  SHIP_CLASS_SPECS,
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
} from './navalCombat';
import {
  createInitialShipState,
  getUpgradeStats,
  parseSaveData,
  repairShipLeak,
  serializeSaveData,
} from './simulation';

test('four cannonball types have distinct ballistics, damage profiles, and broadside crit bonuses', () => {
  const std = CANNON_AMMO_SPECS.standard;
  const chain = CANNON_AMMO_SPECS.chain;
  const fire = CANNON_AMMO_SPECS.incendiary;
  const heavy = CANNON_AMMO_SPECS.heavy;

  // Ballistic & reload differentiation
  assert.ok(heavy.hullDamage > std.hullDamage);
  assert.ok(heavy.reloadMult > std.reloadMult);
  assert.ok(heavy.gravity > std.gravity && heavy.speed < std.speed);
  assert.ok(chain.sailDamage > std.sailDamage * 4);
  assert.ok(fire.fireIgnite > 0 && std.fireIgnite === 0);

  // Chain shot shreds sails far more than hull
  const target1 = createEnemyWarshipState({
    id: 'w1',
    name: 'Test Brig',
    shipClass: 'brigantine',
    fleetRole: 'vanguard',
    patrolCenterX: 0,
    patrolCenterZ: 0,
    patrolRadiusX: 40,
    patrolRadiusZ: 40,
    orbitAngle: 0,
  });
  const chainHit = applyCannonHitToWarship(target1, 'chain', 1.0, false);
  assert.ok(chainHit.sailDamage > chainHit.hullDamage);
  assert.ok(target1.sailIntegrity < 70);

  // Incendiary ignites deck fires
  const fireHit = applyCannonHitToWarship(target1, 'incendiary', 1.0, false);
  assert.ok(fireHit.fireAdded >= 40);
  assert.ok(target1.fireLevel >= 40);

  // Broadside crit bonus boosts Heavy Iron Ball hull damage
  const normalHeavy = applyCannonHitToWarship(
    createEnemyWarshipState({
      id: 'w2',
      name: 'Test Galleon',
      shipClass: 'galleon',
      fleetRole: 'vanguard',
      patrolCenterX: 0,
      patrolCenterZ: 0,
      patrolRadiusX: 40,
      patrolRadiusZ: 40,
      orbitAngle: 0,
    }),
    'heavy',
    1.0,
    false,
  );
  const critHeavy = applyCannonHitToWarship(
    createEnemyWarshipState({
      id: 'w3',
      name: 'Test Galleon Crit',
      shipClass: 'galleon',
      fleetRole: 'vanguard',
      patrolCenterX: 0,
      patrolCenterZ: 0,
      patrolRadiusX: 40,
      patrolRadiusZ: 40,
      orbitAngle: 0,
    }),
    'heavy',
    1.0,
    true,
  );
  assert.ok(critHeavy.hullDamage > normalHeavy.hullDamage);
});

test('enemy warship 8-state tactical AI transitions across patrol, pursue, broadside, fire, reposition, retreat, and sinking', () => {
  const sloop = createEnemyWarshipState({
    id: 'ai_sloop',
    name: 'Blackwake Raider',
    shipClass: 'sloop',
    fleetRole: 'flanker',
    patrolCenterX: 100,
    patrolCenterZ: 100,
    patrolRadiusX: 30,
    patrolRadiusZ: 30,
    orbitAngle: 0,
  });

  // Far player -> patrol
  stepEnemyWarshipAi(sloop, {
    dt: 0.1,
    playerShipX: 400,
    playerShipZ: 400,
    playerInHarbor: false,
    isGrappled: false,
    elapsed: 1,
  });
  assert.equal(sloop.aiState, 'patrol');

  // Within detect range but beyond preferred range -> detect -> pursue
  stepEnemyWarshipAi(sloop, {
    dt: 0.1,
    playerShipX: sloop.x + 85,
    playerShipZ: sloop.z,
    playerInHarbor: false,
    isGrappled: false,
    elapsed: 2,
  });
  assert.equal(sloop.aiState, 'pursue');

  // Close to broadside range, aligned perpendicular, fireCooldown ready -> fire -> reposition
  sloop.x = 0;
  sloop.z = 0;
  sloop.heading = 0; // facing +Z, player at +X gives 90deg broadside
  sloop.fireCooldown = 0;
  const fireRes = stepEnemyWarshipAi(sloop, {
    dt: 0.1,
    playerShipX: 36,
    playerShipZ: 0,
    playerInHarbor: false,
    isGrappled: false,
    elapsed: 3,
  });
  assert.equal(fireRes.shouldFire, true);
  assert.equal(sloop.aiState, 'fire');
  assert.ok(sloop.repositionTimer > 0);

  // Next tick enters reposition while repositionTimer > 0
  stepEnemyWarshipAi(sloop, {
    dt: 0.1,
    playerShipX: 36,
    playerShipZ: 0,
    playerInHarbor: false,
    isGrappled: false,
    elapsed: 3.1,
  });
  assert.equal(sloop.aiState, 'reposition');

  // Sail damage reduces effective sailing speed
  const fullSailSpeed = sloop.speed;
  sloop.sailIntegrity = 20;
  stepEnemyWarshipAi(sloop, {
    dt: 0.1,
    playerShipX: 36,
    playerShipZ: 0,
    playerInHarbor: false,
    isGrappled: false,
    elapsed: 3.2,
  });
  assert.ok(sloop.speed < fullSailSpeed * 0.7);

  // Low HP triggers retreat for Pirate Sloop
  sloop.repositionTimer = 0;
  sloop.hp = Math.floor(sloop.maxHp * 0.15);
  stepEnemyWarshipAi(sloop, {
    dt: 0.1,
    playerShipX: 36,
    playerShipZ: 0,
    playerInHarbor: false,
    isGrappled: false,
    elapsed: 4,
  });
  assert.equal(sloop.aiState, 'retreat');

  // Ongoing deck fire can sink a crippled vessel
  sloop.hp = 2;
  sloop.fireLevel = 100;
  const burnRes = stepEnemyWarshipAi(sloop, {
    dt: 0.5,
    playerShipX: 36,
    playerShipZ: 0,
    playerInHarbor: false,
    isGrappled: false,
    elapsed: 4.5,
  });
  assert.equal(burnRes.sunkByFire, true);
  assert.equal(sloop.alive, false);
  assert.equal(sloop.aiState, 'sinking');
});

test('Dread Admiral flagship escalates across Phases 1 -> 2 -> 3 and unlocks boarding in Phase 3', () => {
  const admiral = createEnemyWarshipState({
    id: 'warship_admiral',
    name: 'The Sovereign Doom',
    shipClass: 'dread_admiral',
    fleetRole: 'flagship',
    patrolCenterX: 0,
    patrolCenterZ: 0,
    patrolRadiusX: 50,
    patrolRadiusZ: 50,
    orbitAngle: 0,
  });
  admiral.x = 0;
  admiral.z = 0;
  admiral.heading = 0;
  assert.equal(admiral.bossPhase, 1);

  // Cannot board fresh Dread Admiral at full HP/sails even up close
  assert.equal(canBoardWarship(15, 0, 2, admiral), false);

  // Phase 1 fires heavy shot
  admiral.fireCooldown = 0;
  const p1Fire = stepEnemyWarshipAi(admiral, {
    dt: 0.1,
    playerShipX: 50,
    playerShipZ: 0,
    playerInHarbor: false,
    isGrappled: false,
    elapsed: 1,
  });
  assert.equal(p1Fire.shouldFire, true);
  assert.equal(p1Fire.ammoType, 'heavy');

  // Drop HP to 60% -> Phase 2 escalation with incendiary extra salvo
  admiral.hp = Math.floor(admiral.maxHp * 0.6);
  admiral.fireCooldown = 0;
  admiral.repositionTimer = 0;
  const p2Step = stepEnemyWarshipAi(admiral, {
    dt: 0.1,
    playerShipX: 44,
    playerShipZ: 0,
    playerInHarbor: false,
    isGrappled: false,
    elapsed: 5,
  });
  assert.equal(p2Step.phaseChangedTo, 2);
  assert.equal(admiral.bossPhase, 2);
  assert.equal(p2Step.ammoType, 'incendiary');
  assert.equal(p2Step.salvoCount, ENEMY_WARSHIP_SPECS.dread_admiral.salvoCount + 1);

  // Drop HP to 28% -> Phase 3 escalation, boardable when close and slow
  admiral.hp = Math.floor(admiral.maxHp * 0.28);
  const p3Step = stepEnemyWarshipAi(admiral, {
    dt: 0.1,
    playerShipX: 20,
    playerShipZ: 0,
    playerInHarbor: false,
    isGrappled: false,
    elapsed: 10,
  });
  assert.equal(p3Step.phaseChangedTo, 3);
  assert.equal(admiral.bossPhase, 3);
  assert.equal(canBoardWarship(admiral.x + 16, admiral.z, 3.0, admiral), true);
  // Too fast to throw grappling hooks
  assert.equal(canBoardWarship(admiral.x + 16, admiral.z, 18.0, admiral), false);
});

test('realistic player ship damage, fire DOT, storm decay, damage control, and sunk-hull guard', () => {
  const prog = createInitialProgression();
  const ship = createInitialShipState(prog.upgrades);

  // Chain shot damages sails heavily
  const chainHit = applyAdvancedPlayerShipDamage(ship, 12, 'chain');
  assert.equal(chainHit.sailDamage, 28);
  assert.ok(ship.sailIntegrity <= 72);

  // Incendiary shot ignites deck fire and opens a leak
  const fireHit = applyAdvancedPlayerShipDamage(ship, 16, 'incendiary');
  assert.equal(fireHit.fireIgnited, true);
  assert.ok(ship.fireLevel >= 40);
  assert.equal(fireHit.newLeakOpened, true);

  // Fire burns hull over time; rain decays fire faster than clear skies
  const hullBeforeBurn = ship.hull;
  const clearFireBefore = ship.fireLevel;
  stepPlayerShipCombatConditions(ship, 1.0, false);
  assert.ok(ship.hull < hullBeforeBurn);
  const clearDecay = clearFireBefore - ship.fireLevel;

  const rainFireBefore = ship.fireLevel;
  stepPlayerShipCombatConditions(ship, 1.0, true);
  const rainDecay = rainFireBefore - ship.fireLevel;
  assert.ok(rainDecay > clearDecay * 2);

  // Douse fire & mend sails
  const douse = extinguishShipFire(ship);
  assert.equal(douse.extinguished, true);
  assert.equal(ship.fireLevel, 0);

  const sailBefore = ship.sailIntegrity;
  const mend = repairShipSails(ship, prog);
  assert.equal(mend.repaired, true);
  assert.ok(ship.sailIntegrity > sailBefore);

  // Sunk-hull guard: none of repairShipLeak, repairShipSails, extinguishShipFire can save a hull at 0 HP
  ship.hull = 0;
  ship.fireLevel = 50;
  ship.sailIntegrity = 40;
  ship.leaks[0].active = true;
  assert.equal(repairShipLeak(ship, prog).repaired, false);
  assert.equal(repairShipSails(ship, prog).repaired, false);
  assert.equal(extinguishShipFire(ship).extinguished, false);
});

test('ship class progression, salvo stats, ordnance stock, and V1/V3 -> V4 save migration work cleanly', () => {
  const prog = createInitialProgression();

  // Rank/Gold gating on Brigantine & Galleon
  const blockedRank = purchaseOrSwitchShipClass(prog, 'brigantine');
  assert.equal(blockedRank.ok, false);

  prog.level = 4;
  prog.gold = 3500;
  const buyBrig = purchaseOrSwitchShipClass(prog, 'brigantine');
  assert.equal(buyBrig.ok, true);
  assert.equal(buyBrig.purchased, true);
  assert.equal(prog.upgrades.shipClass, 'brigantine');
  assert.equal(getUpgradeStats(prog.upgrades).salvoSize, 2);

  const buyGalleon = purchaseOrSwitchShipClass(prog, 'galleon');
  assert.equal(buyGalleon.ok, true);
  assert.equal(buyGalleon.purchased, true);
  assert.equal(getUpgradeStats(prog.upgrades).salvoSize, 3);
  assert.ok(SHIP_CLASS_SPECS.galleon.hullBonus > SHIP_CLASS_SPECS.brigantine.hullBonus);
  assert.ok(SHIP_CLASS_SPECS.sloop.turnMult > SHIP_CLASS_SPECS.galleon.turnMult);

  // Switching back to owned Sloop is free
  const goldBeforeSwitch = prog.gold;
  const switchSloop = purchaseOrSwitchShipClass(prog, 'sloop');
  assert.equal(switchSloop.ok, true);
  assert.equal(switchSloop.purchased, false);
  assert.equal(prog.gold, goldBeforeSwitch);

  // Ordnance stock consumption & restocking
  const chain0 = getAmmoStockCount(prog, 'chain');
  assert.equal(consumeAmmoStock(prog, 'chain'), true);
  assert.equal(getAmmoStockCount(prog, 'chain'), chain0 - 1);
  addAmmoStock(prog, 'heavy', 10);
  assert.ok(getAmmoStockCount(prog, 'heavy') >= 16);

  // V1/V3 save missing V4 fields migrates cleanly with safe V4 defaults
  const ship = createInitialShipState(prog.upgrades);
  const raw = serializeSaveData(prog, ship);
  const legacyV3 = JSON.parse(raw);
  delete legacyV3.progression.chainShot;
  delete legacyV3.progression.incendiaryShot;
  delete legacyV3.progression.heavyShot;
  delete legacyV3.progression.upgrades.shipClass;
  delete legacyV3.progression.upgrades.ownedShipClasses;
  delete legacyV3.progression.stats.shipsBoarded;
  delete legacyV3.progression.stats.dreadAdmiralDefeated;
  delete legacyV3.progression.logbook.defeatedEnemies.dread_admiral;

  const baseline = createInitialProgression();
  const migrated = parseSaveData(JSON.stringify(legacyV3));
  assert.ok(migrated !== null);
  assert.equal(migrated.progression.chainShot, baseline.chainShot);
  assert.equal(migrated.progression.incendiaryShot, baseline.incendiaryShot);
  assert.equal(migrated.progression.heavyShot, baseline.heavyShot);
  assert.equal(migrated.progression.upgrades.shipClass, 'sloop');
  assert.deepEqual(migrated.progression.upgrades.ownedShipClasses, ['sloop']);
  assert.equal(migrated.progression.stats.shipsBoarded, 0);
  assert.equal(migrated.progression.stats.dreadAdmiralDefeated, false);
  assert.equal(migrated.progression.logbook.defeatedEnemies.dread_admiral, 0);
});
