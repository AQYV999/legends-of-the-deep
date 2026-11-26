import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialProgression } from './constants';
import {
  advanceQuestProgress,
  applyShipDamage,
  awardXp,
  bailShipWater,
  collectTreasure,
  createInitialShipState,
  getTerrainHeightAt,
  getWaveHeight,
  parseSaveData,
  purchaseOrEquipUpgrade,
  purchaseTreasureMap,
  repairShipLeak,
  sellAllTreasures,
  serializeSaveData,
  stepShipPhysics,
} from './simulation';

test('ship sailing accelerates with unfurled sails, wind bonus, and stops when anchored', () => {
  const prog = createInitialProgression();
  const ship = createInitialShipState(prog.upgrades);

  // Initially anchored — should not move forward
  assert.equal(ship.anchorDropped, true);
  stepShipPhysics(ship, {
    dt: 0.05,
    time: 1,
    steerInput: 0,
    sailDeltaInput: 1,
    wind: { angle: ship.heading, strength: 1.2 },
    weather: 'clear',
    upgrades: prog.upgrades,
  });
  assert.equal(ship.speed, 0);

  // Weigh anchor and unfurl sails over 2 seconds
  ship.anchorDropped = false;
  const startX = ship.x;
  const startZ = ship.z;
  for (let i = 0; i < 40; i++) {
    stepShipPhysics(ship, {
      dt: 0.05,
      time: 1 + i * 0.05,
      steerInput: 0,
      sailDeltaInput: 1,
      wind: { angle: ship.heading, strength: 1.2 },
      weather: 'clear',
      upgrades: prog.upgrades,
    });
  }
  assert.ok(ship.sailDeployment > 0.9, 'sails should deploy toward 1.0');
  assert.ok(ship.speed > 10, `expected cruising speed > 10, got ${ship.speed}`);
  assert.ok(Math.hypot(ship.x - startX, ship.z - startZ) > 10, 'ship should travel across ocean');

  // Steering turns heading smoothly
  const headingBefore = ship.heading;
  for (let i = 0; i < 20; i++) {
    stepShipPhysics(ship, {
      dt: 0.05,
      time: 3 + i * 0.05,
      steerInput: 1,
      sailDeltaInput: 0,
      wind: { angle: 0, strength: 1.0 },
      weather: 'clear',
      upgrades: prog.upgrades,
    });
  }
  assert.ok(ship.heading !== headingBefore, 'steering should rotate ship heading');

  // Dropping anchor brakes ship to rest
  ship.anchorDropped = true;
  for (let i = 0; i < 60; i++) {
    stepShipPhysics(ship, {
      dt: 0.05,
      time: 4 + i * 0.05,
      steerInput: 0,
      sailDeltaInput: 0,
      wind: { angle: 0, strength: 1.0 },
      weather: 'clear',
      upgrades: prog.upgrades,
    });
  }
  assert.ok(ship.speed < 0.2, 'anchored ship should decelerate to a stop');
});

test('ship damage opens leaks, floods bilge, and can be repaired & bailed', () => {
  const prog = createInitialProgression();
  const ship = createInitialShipState(prog.upgrades);

  const dmg = applyShipDamage(ship, 25);
  assert.equal(ship.hull, 75);
  assert.equal(dmg.newLeakOpened, true);
  assert.equal(dmg.sunk, false);

  // Active leak fills bilge water over time
  for (let i = 0; i < 40; i++) {
    stepShipPhysics(ship, {
      dt: 0.05,
      time: i * 0.05,
      steerInput: 0,
      sailDeltaInput: 0,
      wind: { angle: 0, strength: 1 },
      weather: 'clear',
      upgrades: prog.upgrades,
    });
  }
  assert.ok(ship.waterLevel > 3, 'active leak should fill bilge with water');

  const planksBefore = prog.planks;
  const repair = repairShipLeak(ship, prog);
  assert.equal(repair.repaired, true);
  assert.equal(prog.planks, planksBefore - 1);
  assert.equal(ship.leaks.filter((l) => l.active).length, 0);
  assert.ok(ship.hull > 75);

  const bail = bailShipWater(ship);
  assert.equal(bail.bailed, true);
  assert.equal(ship.waterLevel, 0);
});

test('treasure collection, selling, XP rank progression, upgrades, and maps work end-to-end', () => {
  const prog = createInitialProgression();
  const res1 = collectTreasure(prog, 'gold_chest', 'chest-1');
  const res2 = collectTreasure(prog, 'ancient_relic', 'chest-2');
  assert.equal(res1.added, true);
  assert.equal(res2.added, true);
  assert.equal(prog.treasures.length, 2);

  const sale = sellAllTreasures(prog);
  assert.equal(sale.soldCount, 2);
  assert.equal(sale.goldEarned, 820);
  assert.equal(prog.treasures.length, 0);
  assert.equal(prog.gold, 895);
  assert.ok(prog.level >= 2, 'selling high-value treasure should rank up from Deckhand');

  const upg = purchaseOrEquipUpgrade(prog, 'sails_crimson');
  assert.equal(upg.ok, true);
  assert.equal(upg.purchased, true);
  assert.equal(prog.upgrades.sails, 'sails_crimson');

  const mapBuy = purchaseTreasureMap(prog, 'map_skull_gold');
  assert.equal(mapBuy.ok, true);
  assert.ok(prog.maps.some((m) => m.id === 'map_skull_gold'));
});

test('quest completion grants gold, XP, and cosmetic unlocks', () => {
  const prog = createInitialProgression();
  const goldBefore = prog.gold;
  const done = advanceQuestProgress(prog, 'quest_deep_sea_nightmare', 1);
  assert.equal(done.completedNow, true);
  assert.equal(prog.gold, goldBefore + 1000);
  assert.ok(prog.upgrades.ownedIds.includes('flag_abyssal_crown'));

  const lvl = awardXp(prog, 2000);
  assert.equal(lvl.newLevel, 6);
  assert.equal(lvl.newTitle, 'Legendary Pirate');
});

test('terrain height returns solid islands and deep ocean, and waves scale with storms', () => {
  const harbor = getTerrainHeightAt(0, 0);
  assert.equal(harbor.island?.id, 'tortuga');
  assert.ok(harbor.height > 1.5);

  const openSea = getTerrainHeightAt(90, 60);
  assert.equal(openSea.island, null);
  assert.ok(openSea.height < -3);

  const calmWave = Math.abs(getWaveHeight(10, 10, 0.7, 0));
  const stormWave = Math.abs(getWaveHeight(10, 10, 0.7, 1));
  assert.ok(stormWave > calmWave);
});

test('save serialization and parsing round-trips cleanly', () => {
  const prog = createInitialProgression();
  prog.gold = 1234;
  prog.stats.skeletonsDefeated = 7;
  const ship = createInitialShipState(prog.upgrades);
  ship.x = 120;
  ship.z = 95;

  const raw = serializeSaveData(prog, ship);
  const loaded = parseSaveData(raw);
  assert.ok(loaded !== null);
  assert.equal(loaded.progression.gold, 1234);
  assert.equal(loaded.progression.stats.skeletonsDefeated, 7);
  assert.equal(loaded.shipPos.x, 120);
  assert.equal(parseSaveData('invalid-json'), null);
});
