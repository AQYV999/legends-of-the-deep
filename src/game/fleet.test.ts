import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialProgression } from './constants';
import {
  COMMANDER_PERSONALITIES,
  FLEET_COMMAND_ORDER,
  FLEET_ROLE_ORDER,
  FLEET_ROLE_SPECS,
  FORTRESS_ORDER,
  LEGENDARY_WARSHIPS,
  LEGENDARY_WARSHIP_ORDER,
  MAX_DEPLOYED_FLEET_SHIPS,
  NAVAL_FORMATION_ORDER,
  TERRITORY_ZONE_ORDER,
  WAR_CAMPAIGN_ORDER,
  advanceWarCampaignMission,
  assignFleetShipRole,
  awardFleetXp,
  commissionLegendaryWarship,
  completeFortressLandingCapture,
  computeFleetRepairCost,
  computeFormationSlotPosition,
  computeShipSeparationVector,
  damageFortressBattery,
  damageFortressCommandCenter,
  designateFleetFlagship,
  detonateFortressAmmoDepot,
  dismissFleetShip,
  getFleetAiUpdateInterval,
  getFortressOperationalRange,
  getNavalWarPortEconomyModifier,
  isFortressLandingAvailable,
  issueFleetCommand,
  recordBlockadeShipDefeated,
  recordFleetShipSunk,
  recoverSunkFleetShip,
  recruitFleetShip,
  repairFleetShip,
  sanitizeFleetState,
  setNavalFormation,
  shiftTerritoryInfluence,
  startWarCampaignMission,
  stepFleetVesselAi,
  toggleDeployFleetShip,
} from './fleet';
import type { CommanderPersonalityId, NavalFormationId } from './fleetTypes';
import { createInitialShipState, getTerrainHeightAt, parseSaveData, serializeSaveData } from './simulation';
import { getPortGoodQuote } from './society';

test('V13 Fleet Command: 6 distinct roles, recruitment validation, deploy cap, role reassignment & flagship designation', () => {
  const prog = createInitialProgression();
  assert.equal(FLEET_ROLE_ORDER.length, 6);
  assert.equal(prog.fleet.ships.length, 1, 'Starts with 1 loyal starter escort vessel');

  // Cannot recruit without enough gold
  const failGold = recruitFleetShip(prog, 'scout');
  assert.equal(failGold.ok, false);

  // Recruit up to 4 additional ships and enforce MAX_DEPLOYED_FLEET_SHIPS = 4
  prog.gold = 6000;
  prog.level = 5;
  assert.equal(recruitFleetShip(prog, 'scout', 'Windcutter').ok, true);
  assert.equal(recruitFleetShip(prog, 'frigate', 'Corsair Lance').ok, true);
  assert.equal(recruitFleetShip(prog, 'heavy_warship', 'Iron Bastion').ok, true);
  assert.equal(recruitFleetShip(prog, 'supply_ship', 'Harbor Grace').ok, true);

  const deployedCount = prog.fleet.ships.filter((s) => s.deployed).length;
  assert.equal(deployedCount, MAX_DEPLOYED_FLEET_SHIPS, 'Deployed ships strictly capped at 4 for performance');

  // Trying to deploy a 5th vessel while 4 are active fails cleanly
  const fifth = prog.fleet.ships.find((s) => !s.deployed)!;
  assert.equal(toggleDeployFleetShip(prog.fleet, fifth.id).ok, false);

  // Role reassignment updates tactical duty cleanly without free hull-class exploit
  const scout = prog.fleet.ships.find((s) => s.name === 'Windcutter')!;
  assert.equal(assignFleetShipRole(prog.fleet, scout.id, 'frigate').ok, true);
  assert.equal(scout.role, 'frigate');
  assert.equal(scout.maxHull, FLEET_ROLE_SPECS.scout.maxHull);

  // Designate new flagship & dismiss non-last ship
  assert.equal(designateFleetFlagship(prog.fleet, fifth.id).ok, true);
  assert.equal(fifth.isFlagship, true);
  assert.equal(dismissFleetShip(prog.fleet, scout.id).ok, true);
});

test('V13 Legendary Warships: 5 unique warships with balanced stats and anti-duplicate commissioning', () => {
  assert.equal(LEGENDARY_WARSHIP_ORDER.length, 5);
  const prog = createInitialProgression();
  prog.gold = 25000;
  prog.level = 6;
  awardFleetXp(prog.fleet, 500); // Reach Fleet Lv.3

  // Check balanced tradeoffs (Tempest faster than Iron Sovereign; Iron Sovereign tougher than Tempest)
  assert.ok(LEGENDARY_WARSHIPS.tempest.speed > LEGENDARY_WARSHIPS.iron_sovereign.speed);
  assert.ok(LEGENDARY_WARSHIPS.iron_sovereign.maxHull > LEGENDARY_WARSHIPS.tempest.maxHull);

  const first = commissionLegendaryWarship(prog, 'iron_sovereign');
  assert.equal(first.ok, true);
  assert.ok(prog.fleet.ships.some((s) => s.legendaryId === 'iron_sovereign'));

  // Anti-duplicate guard
  const dup = commissionLegendaryWarship(prog, 'iron_sovereign');
  assert.equal(dup.ok, false);
});

test('V13 Tactical Formations (6) & Fleet Orders (7) with anti-overlap separation', () => {
  assert.equal(NAVAL_FORMATION_ORDER.length, 6);
  assert.equal(FLEET_COMMAND_ORDER.length, 7);

  // Every formation produces distinct non-overlapping slot coordinates for 4 vessels
  for (const form of NAVAL_FORMATION_ORDER as NavalFormationId[]) {
    const slots = [0, 1, 2, 3].map((idx) => computeFormationSlotPosition(form, 100, 100, 0.4, idx, 4));
    for (let i = 0; i < slots.length; i++) {
      for (let j = i + 1; j < slots.length; j++) {
        const dist = Math.hypot(slots[i].x - slots[j].x, slots[i].z - slots[j].z);
        assert.ok(dist >= 12, `Formation ${form} slots ${i} and ${j} too close (${dist.toFixed(1)}m)`);
      }
    }
  }

  // Separation vector pushes overlapping ships apart
  const sep = computeShipSeparationVector(10, 10, [{ x: 14, z: 10, minSep: 20 }]);
  assert.ok(sep.sepX < 0, 'Ship at x=10 should be pushed away (-X) from neighbor at x=14');

  const prog = createInitialProgression();
  assert.equal(setNavalFormation(prog.fleet, 'flanking').ok, true);
  assert.equal(prog.fleet.activeFormation, 'flanking');
  assert.equal(issueFleetCommand(prog.fleet, 'attack_target', { targetId: 'enemy_1' }).ok, true);
  assert.equal(prog.fleet.fleetCommand, 'attack_target');
  assert.equal(prog.fleet.selectedTargetId, 'enemy_1');
});

test('V13 AI Commander Personalities (5) & multi-ship throttled AI performance benchmark', () => {
  const personalities: CommanderPersonalityId[] = ['aggressive', 'defensive', 'tactical', 'cautious', 'escort'];
  for (const p of personalities) {
    assert.ok(COMMANDER_PERSONALITIES[p]);
  }

  // Cautious commander retreats earlier at low HP than aggressive commander
  const cautiousLow = stepFleetVesselAi({
    x: 0,
    z: 0,
    heading: 0,
    hp: 30,
    maxHp: 100,
    speed: 18,
    cannonRange: 100,
    fireCooldown: 0,
    order: 'attack_target',
    personality: 'cautious',
    formationTargetX: 0,
    formationTargetZ: 0,
    holdX: 0,
    holdZ: 0,
    enemyTarget: { id: 'e1', x: 0, z: 60 },
    escortTarget: null,
    safeHarborX: -50,
    safeHarborZ: -50,
    neighbors: [],
    elapsed: 10,
    dt: 0.1,
  });
  assert.equal(cautiousLow.statusLabel, 'Retreating', 'Cautious AI retreats below retreat threshold');

  const aggrLow = stepFleetVesselAi({
    x: 0,
    z: 0,
    heading: 0,
    hp: 30,
    maxHp: 100,
    speed: 18,
    cannonRange: 100,
    fireCooldown: 0,
    order: 'attack_target',
    personality: 'aggressive',
    formationTargetX: 0,
    formationTargetZ: 0,
    holdX: 0,
    holdZ: 0,
    enemyTarget: { id: 'e1', x: 0, z: 60 },
    escortTarget: null,
    safeHarborX: -50,
    safeHarborZ: -50,
    neighbors: [],
    elapsed: 10,
    dt: 0.1,
  });
  assert.notEqual(aggrLow.statusLabel, 'Retreating', 'Aggressive AI keeps pressing at 30% HP');

  // Distance-based AI tick throttling scales cleanly
  assert.ok(getFleetAiUpdateInterval(50) < getFleetAiUpdateInterval(180));
  assert.ok(getFleetAiUpdateInterval(180) < getFleetAiUpdateInterval(320));

  // Performance benchmark: 1000 AI ticks across 8 vessels must complete rapidly (<200ms)
  const neighbors = Array.from({ length: 8 }, (_, i) => ({ x: i * 18, z: i * 12, minSep: 20 }));
  const t0 = performance.now();
  for (let tick = 0; tick < 1000; tick++) {
    for (let i = 0; i < 8; i++) {
      stepFleetVesselAi({
        x: neighbors[i].x,
        z: neighbors[i].z,
        heading: 0.2 * i,
        hp: 150,
        maxHp: 200,
        speed: 16,
        cannonRange: 105,
        fireCooldown: 0.5,
        order: 'attack_target',
        personality: personalities[i % personalities.length],
        formationTargetX: 0,
        formationTargetZ: 0,
        holdX: 0,
        holdZ: 0,
        enemyTarget: { id: 'e_bench', x: 80, z: 90 },
        escortTarget: null,
        safeHarborX: -20,
        safeHarborZ: -20,
        neighbors,
        elapsed: tick * 0.05,
        dt: 0.05,
      });
    }
  }
  const elapsedMs = performance.now() - t0;
  assert.ok(elapsedMs < 200, `8000 AI steps took ${elapsedMs.toFixed(1)}ms (expected <200ms)`);
});

test('V13 Coastal Fortresses (3), walkable terrain, battery siege, ammo depot detonation & on-foot landing capture', () => {
  const prog = createInitialProgression();
  assert.equal(FORTRESS_ORDER.length, 3);

  const fort = prog.fleet.fortresses.fort_ashen_bastion;
  assert.equal(isFortressLandingAvailable(fort), false, 'Fortress landing initially defended');
  assert.ok(getFortressOperationalRange(fort) >= 140);

  // Fortress has solid walkable terrain plateau & landing jetty
  const courtyard = getTerrainHeightAt(fort.x, fort.z);
  assert.ok(courtyard.height >= 4.5, 'Fortress courtyard must be walkable solid ground');

  // Destroy 2 cannon batteries & detonate ammo depot
  const b0 = damageFortressBattery(fort, fort.batteries[0].id, 999);
  assert.equal(b0.destroyedNow, true);
  const b1 = damageFortressBattery(fort, fort.batteries[1].id, 999);
  assert.equal(b1.destroyedNow, true);
  assert.equal(isFortressLandingAvailable(fort), true, 'Destroying 2 batteries opens landing assault');

  const depot = detonateFortressAmmoDepot(fort);
  assert.equal(depot.detonatedNow, true);
  assert.ok(fort.commandCenterHp < fort.commandCenterMaxHp);

  // Damage command center partially then finish capture via on-foot landing assault
  damageFortressCommandCenter(fort, 40);
  const goldBefore = prog.gold;
  const cap = completeFortressLandingCapture(prog, fort.id);
  assert.equal(cap.capturedNow, true);
  assert.equal(fort.controllingFaction, 'free_sailors');
  assert.ok(prog.gold > goldBefore);
  assert.equal(prog.fleet.fortressesCaptured, 1);
});

test('V13 Harbor Blockades affect real port quotes (preserving sellPrice < buyPrice) and lift when broken', () => {
  const prog = createInitialProgression();
  const blockedPort = 'skull_island';
  const modBefore = getNavalWarPortEconomyModifier(prog.fleet, blockedPort);
  assert.equal(modBefore.blockaded, true);
  assert.ok(modBefore.priceMultiplier > 1.1);

  const quoteBlocked = getPortGoodQuote(prog.society, blockedPort, 'rum', prog.livingWorld, prog.fleet);
  assert.ok(quoteBlocked.sellPrice < quoteBlocked.buyPrice, 'Anti-arbitrage invariant preserved under blockade');

  // Break all blockading ships at Skull Cove
  const blk = prog.fleet.blockades.find((b) => b.portId === blockedPort)!;
  let broken = false;
  while (blk.active) {
    const res = recordBlockadeShipDefeated(prog, blk.id);
    if (res.brokenNow) broken = true;
  }
  assert.equal(broken, true);
  assert.equal(prog.fleet.blockadesBroken, 1);

  const modAfter = getNavalWarPortEconomyModifier(prog.fleet, blockedPort);
  assert.equal(modAfter.blockaded, false);
  const quoteOpen = getPortGoodQuote(prog.society, blockedPort, 'rum', prog.livingWorld, prog.fleet);
  assert.ok(quoteOpen.buyPrice <= quoteBlocked.buyPrice, 'Breaking blockade restores normal port prices');
});

test('V13 Territory Control, 6-Mission War Campaign (anti-duplicate rewards) & Fleet Salvage/Repair', () => {
  const prog = createInitialProgression();
  assert.equal(TERRITORY_ZONE_ORDER.length, 4);
  assert.equal(WAR_CAMPAIGN_ORDER.length, 6);

  // Territory influence shifts controlling faction cleanly
  const zone = prog.fleet.territories.eastern_trade_lanes;
  shiftTerritoryInfluence(prog.fleet, 'eastern_trade_lanes', 'free_sailors', 45);
  shiftTerritoryInfluence(prog.fleet, 'eastern_trade_lanes', 'free_sailors', 45);
  assert.equal(zone.controllingFaction, 'free_sailors');

  // War campaign mission progression & anti-duplicate reward check
  assert.equal(startWarCampaignMission(prog, 'war_m1_first_blockade').ok, true);
  // Mission 2 locked until Mission 1 finishes
  assert.equal(startWarCampaignMission(prog, 'war_m2_fallen_convoy').ok, false);

  const goldBefore = prog.gold;
  const done1 = advanceWarCampaignMission(prog, 'war_m1_first_blockade', 99);
  assert.equal(done1.completedNow, true);
  assert.ok(prog.gold > goldBefore);

  const goldAfter = prog.gold;
  const dupReward = advanceWarCampaignMission(prog, 'war_m1_first_blockade', 99);
  assert.equal(dupReward.completedNow, false);
  assert.equal(prog.gold, goldAfter, 'War campaign rewards cannot be claimed twice');

  // Now Mission 2 unlocks!
  assert.equal(startWarCampaignMission(prog, 'war_m2_fallen_convoy').ok, true);

  // Paid repair & sunk salvage preserve ship record cleanly
  const starter = prog.fleet.ships[0];
  starter.hull = Math.floor(starter.maxHull * 0.4);
  const cost = computeFleetRepairCost(starter);
  assert.ok(cost.gold > 0);
  prog.gold = 2000;
  assert.equal(repairFleetShip(prog, starter.id).ok, true);
  assert.equal(starter.hull, starter.maxHull);

  recordFleetShipSunk(prog.fleet, starter.id);
  assert.equal(starter.sunk, true);
  assert.equal(starter.deployed, false);
  assert.equal(recoverSunkFleetShip(prog, starter.id).ok, true);
  assert.equal(starter.sunk, false);
});

test('V13 Save Migration & Round-Trip: older V1-V12 save safely hydrates fleet state without data loss', () => {
  const prog = createInitialProgression();
  const ship = createInitialShipState(prog.upgrades);
  const legacyRaw = JSON.parse(serializeSaveData(prog, ship));
  delete legacyRaw.progression.fleet; // Simulate V12 save with no V13 fleet field

  const migrated = parseSaveData(JSON.stringify(legacyRaw));
  assert.ok(migrated);
  assert.equal(migrated.progression.fleet.ships.length, 1);
  assert.equal(migrated.progression.fleet.activeFormation, 'defensive_screen');

  // Round-trip V13 fleet state changes
  setNavalFormation(migrated.progression.fleet, 'circular_defense');
  issueFleetCommand(migrated.progression.fleet, 'patrol');
  const roundTripped = parseSaveData(serializeSaveData(migrated.progression, ship));
  assert.ok(roundTripped);
  assert.equal(roundTripped.progression.fleet.activeFormation, 'circular_defense');
  assert.equal(roundTripped.progression.fleet.fleetCommand, 'patrol');

  // Sanitizer guards against corrupt/partial fleet inputs
  const safe = sanitizeFleetState({ activeFormation: 'invalid' as NavalFormationId, ships: [] });
  assert.equal(safe.activeFormation, 'defensive_screen');
  assert.equal(safe.ships.length, 1);
});
