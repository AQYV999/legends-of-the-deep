import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialProgression } from './constants';
import {
  advanceQuestProgress,
  applyShipDamage,
  avoidIslandShoals,
  awardXp,
  bailShipWater,
  collectTreasure,
  completeDeliveryVoyage,
  consumeProvision,
  createInitialShipState,
  getQuestTargetCoord,
  getTerrainHeightAt,
  getTimeOfDayPhase,
  getWaveHeight,
  getWeatherStormFactor,
  getWindAlignment,
  identifySpyglassTarget,
  parseSaveData,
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
} from './simulation';
import {
  computeAtSeaSaleValue,
  findSafeOpenSeaSpawn,
  isSafeOpenSeaPoint,
  pickNextOceanEvent,
  scaleVoyageReward,
} from './worldEvents';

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
  assert.ok(getWeatherStormFactor('foggy') > 0 && getWeatherStormFactor('foggy') < getWeatherStormFactor('rain'));
});

test('time-of-day phases, wind alignment, and quest guidance coordinates compute accurately', () => {
  assert.equal(getTimeOfDayPhase(6.0), 'Sunrise');
  assert.equal(getTimeOfDayPhase(10.0), 'Morning');
  assert.equal(getTimeOfDayPhase(14.5), 'Afternoon');
  assert.equal(getTimeOfDayPhase(17.5), 'Golden Hour');
  assert.equal(getTimeOfDayPhase(19.2), 'Sunset');
  assert.equal(getTimeOfDayPhase(23.0), 'Night');
  assert.equal(getTimeOfDayPhase(2.0), 'Night');

  const fullWind = getWindAlignment(1.0, 1.0);
  assert.equal(fullWind.label, 'Full Wind');
  assert.equal(fullWind.pct, 100);

  const headWind = getWindAlignment(0, Math.PI);
  assert.equal(headWind.label, 'Headwind');
  assert.equal(headWind.pct, 0);

  const crossWind = getWindAlignment(0, Math.PI / 2);
  assert.equal(crossWind.label, 'Crosswind');

  const prog = createInitialProgression();
  const target = getQuestTargetCoord('quest_first_voyage', prog, { x: 10, z: 165, alive: true });
  assert.ok(target !== null);
  assert.equal(target.label, 'Skull Island');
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

  // Backward compatibility: older V1 saves without `provisions` field default cleanly to 3
  const legacyObj = JSON.parse(raw);
  delete legacyObj.progression.provisions;
  const legacyLoaded = parseSaveData(JSON.stringify(legacyObj));
  assert.ok(legacyLoaded !== null);
  assert.equal(legacyLoaded.progression.provisions, 3);
});

test('provisions heal injured captain, respect caps, and refuse at full HP or zero stock', () => {
  const prog = createInitialProgression();
  assert.equal(prog.provisions, 3);

  const fullRes = consumeProvision(prog, 100, 100);
  assert.equal(fullRes.healed, false);
  assert.equal(prog.provisions, 3);

  const healRes = consumeProvision(prog, 40, 100);
  assert.equal(healRes.healed, true);
  assert.equal(healRes.amount, 45);
  assert.equal(healRes.newHp, 85);
  assert.equal(prog.provisions, 2);

  const cappedRes = consumeProvision(prog, 85, 100);
  assert.equal(cappedRes.healed, true);
  assert.equal(cappedRes.amount, 15);
  assert.equal(cappedRes.newHp, 100);
  assert.equal(prog.provisions, 1);

  prog.provisions = 0;
  const emptyRes = consumeProvision(prog, 50, 100);
  assert.equal(emptyRes.healed, false);
});

test('avoidIslandShoals keeps ships out of island land while leaving open ocean unchanged', () => {
  // Coordinates deep inside Skull Island (175, 135, radius 48)
  const pushed = avoidIslandShoals(180, 137, 10);
  assert.equal(pushed.deflected, true);
  const distFromSkull = Math.hypot(pushed.x - 175, pushed.z - 135);
  assert.ok(distFromSkull >= 57.9, `expected deflection >= 58m, got ${distFromSkull}`);

  // Open ocean coordinate stays untouched
  const open = avoidIslandShoals(90, 60, 10);
  assert.equal(open.deflected, false);
  assert.equal(open.x, 90);
  assert.equal(open.z, 60);
});

test('identifySpyglassTarget spots islands, rival ships, and returns null on empty horizon', () => {
  // Aim from Tortuga pier (2, 18) toward Skull Island (175, 130)
  const skullSpot = identifySpyglassTarget(
    2,
    18,
    173,
    112,
    { x: 10, z: 165, alive: true },
    { x: -165, z: -155, alive: true, active: false },
  );
  assert.ok(skullSpot !== null);
  assert.equal(skullSpot.name, 'Skull Island');
  assert.ok(skullSpot.distance > 180 && skullSpot.distance < 225);

  // Aim directly at The Crimson Reaver
  const shipSpot = identifySpyglassTarget(
    2,
    18,
    8,
    147,
    { x: 10, z: 165, alive: true },
    { x: -165, z: -155, alive: true, active: false },
  );
  assert.ok(shipSpot !== null);
  assert.equal(shipSpot.name, 'The Crimson Reaver');

  // Aim due South into empty open water
  const emptySpot = identifySpyglassTarget(
    2,
    18,
    0,
    -1,
    { x: 10, z: 165, alive: true },
    { x: -165, z: -155, alive: true, active: false },
  );
  assert.equal(emptySpot, null);
});

test('dynamic ocean event spawn safety and probability selector avoid islands and harbors', () => {
  // Tortuga Harbor and island centers must never be valid open-sea event spawns
  assert.equal(isSafeOpenSeaPoint(0, 0), false);
  assert.equal(isSafeOpenSeaPoint(175, 135), false); // Skull Island
  assert.equal(isSafeOpenSeaPoint(-185, 145), false); // Forgotten Fortress
  assert.equal(isSafeOpenSeaPoint(15, 275), false); // Misty Island

  // Mid-channel open sea must be valid
  assert.equal(isSafeOpenSeaPoint(96, 76), true);

  const spawn = findSafeOpenSeaSpawn(18, 35, 0.5, 88, 148, 0.2);
  assert.ok(spawn !== null);
  assert.equal(isSafeOpenSeaPoint(spawn.x, spawn.z, 30), true);

  // Event picker spans valid event kinds across deterministic rolls
  const seen = new Set<string>();
  for (let i = 0; i < 10; i++) {
    const kind = pickNextOceanEvent({
      playerLevel: 3,
      treasureCount: 2,
      isNightOrFog: i % 2 === 0,
      lastEventKind: 'shipwreck',
      serpentAlive: true,
      shipX: 110,
      shipZ: 210,
      roll: i / 10,
    });
    seen.add(kind);
  }
  assert.ok(seen.size >= 4, `expected diverse dynamic ocean events, got ${Array.from(seen).join(', ')}`);
});

test('hidden island sites, shipwrecks, and bestiary defeats update Logbook and unlock rewards', () => {
  const prog = createInitialProgression();
  const gold0 = prog.gold;

  const s1 = recordSiteDiscovery(prog, 'site_tortuga_smuggler_cove');
  assert.equal(s1.discovered, true);
  assert.equal(s1.collectibleName, 'Bottle of Navigator Notes');
  assert.ok(prog.gold > gold0);

  // Duplicate discovery is ignored
  const dup = recordSiteDiscovery(prog, 'site_tortuga_smuggler_cove');
  assert.equal(dup.discovered, false);

  // 3rd landmark discovery unlocks Master Explorer + Admiral Coat
  recordSiteDiscovery(prog, 'site_skull_sea_cave');
  const s3 = recordSiteDiscovery(prog, 'site_fortress_armory');
  assert.equal(s3.achievementTitle, 'Master Explorer');
  assert.ok(prog.logbook.unlockedAchievements.includes('master_explorer'));
  assert.ok(prog.upgrades.ownedIds.includes('outfit_admiral'));

  // Shipwreck salvage records name and unlocks Wreck Salvager
  const wreck = recordShipwreckSalvage(prog, 'Wreck of the Golden Hind');
  assert.equal(prog.logbook.discoveredShipwrecks, 1);
  assert.ok(prog.logbook.shipwreckNames.includes('Wreck of the Golden Hind'));
  assert.equal(wreck.achievementTitle, 'Wreck Salvager');

  // Ghost ship defeat unlocks Spectral Bane + Spectral Lantern figurehead
  const ghost = recordEnemyDefeat(prog, 'phantom_galleon');
  assert.equal(prog.logbook.defeatedEnemies.phantom_galleon, 1);
  assert.equal(ghost.achievementTitle, 'Spectral Bane');
  assert.equal(ghost.unlockedCosmetic, 'figurehead_spectral');
  assert.ok(prog.upgrades.ownedIds.includes('figurehead_spectral'));
});

test('at-sea merchant trading, courier delivery, rank-scaled voyage rewards, and V1 save migration work cleanly', () => {
  const prog = createInitialProgression();
  const scaledLv1 = scaleVoyageReward(200, 150, 1);
  const scaledLv4 = scaleVoyageReward(200, 150, 4);
  assert.equal(scaledLv1.gold, 200);
  assert.ok(scaledLv4.gold > scaledLv1.gold);

  // At-sea trade pays 90% convenience gold and unlocks Friend of the Guild
  collectTreasure(prog, 'gold_chest', 'sea-chest-1'); // 340g value -> 306g at sea
  const quote = computeAtSeaSaleValue(prog);
  assert.equal(quote.count, 1);
  assert.equal(quote.gold, 306);

  const seaSale = sellTreasuresAtSea(prog);
  assert.equal(seaSale.soldCount, 1);
  assert.equal(seaSale.goldEarned, 306);
  assert.equal(prog.treasures.length, 0);
  assert.ok(prog.logbook.unlockedAchievements.includes('merchant_friend'));

  // Delivery contract completes when courier cargo is handed over
  prog.deliveryCargoActive = true;
  const delivery = completeDeliveryVoyage(prog);
  assert.equal(delivery.delivered, true);
  assert.equal(prog.deliveryCargoActive, false);
  assert.equal(prog.quests.quest_merchant_delivery.completed, true);

  // V1 save missing V3 fields migrates cleanly without losing existing gold/upgrades
  const ship = createInitialShipState(prog.upgrades);
  const raw = serializeSaveData(prog, ship);
  const legacyV1 = JSON.parse(raw);
  delete legacyV1.progression.logbook;
  delete legacyV1.progression.deliveryCargoActive;
  delete legacyV1.progression.upgrades.figurehead;
  delete legacyV1.progression.upgrades.outfit;

  const migrated = parseSaveData(JSON.stringify(legacyV1));
  assert.ok(migrated !== null);
  assert.equal(migrated.progression.deliveryCargoActive, false);
  assert.equal(migrated.progression.upgrades.figurehead, 'figurehead_compass');
  assert.equal(migrated.progression.upgrades.outfit, 'outfit_corsair');
  assert.deepEqual(migrated.progression.logbook.discoveredSiteIds, []);
  assert.equal(migrated.progression.logbook.defeatedEnemies.phantom_galleon, 0);
});
