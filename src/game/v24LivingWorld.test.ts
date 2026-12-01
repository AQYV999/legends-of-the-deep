import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialProgression } from './constants';
import { validateContentRegistry } from './contentRegistry';
import { parseSaveData } from './simulation';
import { buyTradeGood, getPortGoodQuote, sellTradeGood } from './society';
import { CHANGELOG_ENTRIES, GAME_VERSION_INFO } from './version';
import {
  LIVING_NPC_DEFINITIONS,
  WORLD_SIM_PORTS,
  acceptLocalOpportunity,
  applyBoundedOfflineCatchUp,
  buildWorldSimHudSummary,
  claimLocalOpportunity,
  computeSimulationLod,
  fulfillHarborRepairOpportunity,
  getSettlementPriceMultiplier,
  getWorldTimePeriod,
  onWorldSimShipwreckOrDiscovery,
  onWorldSimWarshipDefeated,
  onWorldSimWildlifeObserved,
  sanitizeWorldSimulationState,
  stepWorldSimulationDirector,
} from './worldSimulation';

test('V24 Content Registry validates all living NPC schedules and 9 canonical ports', () => {
  const report = validateContentRegistry();
  assert.equal(report.valid, true, `Content registry issues: ${JSON.stringify(report.issues)}`);
  assert.equal(WORLD_SIM_PORTS.length, 9);
  assert.ok(LIVING_NPC_DEFINITIONS.length >= 13);
});

test('V24 World Time Phases, 4-Tier Simulation LOD, and Living NPC Schedules respond to time, storm & alert', () => {
  assert.equal(getWorldTimePeriod(7.5), 'morning');
  assert.equal(getWorldTimePeriod(12.0), 'daytime');
  assert.equal(getWorldTimePeriod(15.5), 'afternoon');
  assert.equal(getWorldTimePeriod(19.5), 'evening');
  assert.equal(getWorldTimePeriod(23.0), 'night');
  assert.equal(getWorldTimePeriod(3.0), 'night');

  assert.equal(computeSimulationLod(0, 0, 15, 10, 'core_archipelago', 'core_archipelago'), 0);
  assert.equal(computeSimulationLod(0, 0, 175, 135, 'core_archipelago', 'core_archipelago'), 1);
  assert.equal(computeSimulationLod(0, 0, 380, 380, 'core_archipelago', 'core_archipelago'), 2);
  assert.equal(computeSimulationLod(0, 0, -470, -85, 'core_archipelago', 'crownfall_coast'), 3);

  const prog = createInitialProgression();
  stepWorldSimulationDirector(prog, {
    dtSec: 1.0,
    timeOfDay: 8.0,
    weather: 'clear',
    playerX: 4,
    playerZ: 14,
    playerRegionId: 'core_archipelago',
  });
  assert.equal(prog.worldSim.timePeriod, 'morning');
  assert.equal(prog.worldSim.npcs.harbor_master.activity, 'inspecting_cargo');
  assert.equal(prog.worldSim.npcs.palm_fisherman.activity, 'fishing');
  assert.equal(prog.worldSim.npcs.palm_fisherman.shelteredForStorm, false);

  // Storm pushes fisherman & dock/merchant NPCs into shelter
  stepWorldSimulationDirector(prog, {
    dtSec: 1.0,
    timeOfDay: 11.5,
    weather: 'storm',
    playerX: 4,
    playerZ: 14,
    playerRegionId: 'core_archipelago',
  });
  assert.equal(prog.worldSim.npcs.palm_fisherman.shelteredForStorm, true);
  assert.equal(prog.worldSim.npcs.palm_fisherman.activity, 'resting');
  assert.equal(prog.worldSim.npcs.gold_merchant.shelteredForStorm, true);
  assert.equal(prog.worldSim.vessels[0].status, 'delayed_weather');

  // Active harbor festival elevates tavern keeper & merchant activity
  prog.livingWorld.activeFestivalId = 'golden_harbor';
  stepWorldSimulationDirector(prog, {
    dtSec: 1.0,
    timeOfDay: 19.5,
    weather: 'clear',
    playerX: 4,
    playerZ: 14,
    playerRegionId: 'core_archipelago',
  });
  assert.equal(prog.worldSim.timePeriod, 'evening');
  assert.equal(prog.worldSim.settlements.tortuga.condition, 'festival');
  assert.equal(prog.worldSim.npcs.tavern_recruiter.activity, 'talking');

  // Clear festival -> standard evening harbor schedule resumes
  prog.livingWorld.activeFestivalId = null;
  stepWorldSimulationDirector(prog, {
    dtSec: 1.0,
    timeOfDay: 19.5,
    weather: 'clear',
    playerX: 4,
    playerZ: 14,
    playerRegionId: 'core_archipelago',
  });
  assert.equal(prog.worldSim.npcs.tavern_recruiter.activity, 'working');
  assert.equal(prog.worldSim.npcs.gold_merchant.activity, 'talking');
});

test('V24 Dynamic Settlement Conditions, Bounded Market Shortage Multipliers & Player Supply Relief', () => {
  const prog = createInitialProgression();
  prog.gold = 1200;

  // Initial vertical slice: Tortuga needs pier repair ('damaged'), Skull Island has a real 'food' shortage
  assert.equal(prog.worldSim.settlements.tortuga.condition, 'damaged');
  assert.equal(prog.worldSim.settlements.skull_island.condition, 'shortage');
  assert.equal(prog.worldSim.settlements.skull_island.shortageGoodId, 'food');

  const shortageMod = getSettlementPriceMultiplier(prog.worldSim, 'skull_island', 'food');
  assert.ok(shortageMod.multiplier > 1.15 && shortageMod.multiplier <= 1.24);
  assert.equal(shortageMod.shortageActive, true);

  // Market quote reflects shortage elevation cleanly while keeping sellPrice < buyPrice anti-exploit invariant
  const quoteWithShortage = getPortGoodQuote(
    prog.society,
    'skull_island',
    'food',
    prog.livingWorld,
    prog.fleet,
    prog.sevenSeas,
    prog.worldSim,
  );
  const quoteWithoutWorldSim = getPortGoodQuote(
    prog.society,
    'skull_island',
    'food',
    prog.livingWorld,
    prog.fleet,
    prog.sevenSeas,
    undefined,
  );
  assert.ok(quoteWithShortage.buyPrice >= quoteWithoutWorldSim.buyPrice);
  assert.ok(quoteWithShortage.sellPrice < quoteWithShortage.buyPrice);
  assert.equal(quoteWithShortage.demandLabel, 'High Demand');

  // Buy food at Palm Haven and sell at Skull Island to relieve shortage and complete supply opportunity
  const buyRes = buyTradeGood(prog, 'palm_haven', 'food', 4);
  assert.equal(buyRes.ok, true);
  const sellRes = sellTradeGood(prog, 'skull_island', 'food', 4);
  assert.equal(sellRes.ok, true);
  assert.ok(prog.worldSim.settlements.skull_island.foodSupply > 50);
  assert.notEqual(prog.worldSim.settlements.skull_island.condition, 'shortage');

  const foodOpp = prog.worldSim.opportunities.find((o) => o.id === 'opp_skull_food_relief');
  assert.ok(foodOpp);
  assert.equal(foodOpp.completed, true);
  const goldBefore = prog.gold;
  const claim1 = claimLocalOpportunity(prog, foodOpp.id);
  assert.equal(claim1.ok, true);
  assert.equal(prog.gold, goldBefore + foodOpp.rewardGold);

  // Anti-duplicate claim protection
  const claim2 = claimLocalOpportunity(prog, foodOpp.id);
  assert.equal(claim2.ok, false);
  assert.equal(prog.gold, goldBefore + foodOpp.rewardGold);
});

test('V24 Tortuga Living Harbor Repair Opportunity persists prosperity, materialSupply, and World Memory', () => {
  const prog = createInitialProgression();
  const initialPlanks = prog.planks;
  const initialProsperity = prog.worldSim.settlements.tortuga.prosperity;
  const initialGold = prog.gold;

  // Reject if insufficient planks
  prog.planks = 2;
  const failRes = fulfillHarborRepairOpportunity(prog, 'opp_tortuga_pier_repair');
  assert.equal(failRes.ok, false);
  assert.equal(prog.worldSim.settlements.tortuga.repairedCount, 0);

  // Succeed with real planks
  prog.planks = initialPlanks;
  const okRes = fulfillHarborRepairOpportunity(prog, 'opp_tortuga_pier_repair');
  assert.equal(okRes.ok, true);
  assert.equal(prog.planks, initialPlanks - 4);
  assert.equal(prog.gold, initialGold + okRes.goldAwarded);
  assert.equal(prog.worldSim.settlements.tortuga.repairedCount, 1);
  assert.ok(prog.worldSim.settlements.tortuga.prosperity >= initialProsperity + 14);
  assert.notEqual(prog.worldSim.settlements.tortuga.condition, 'damaged');
  assert.ok(prog.worldSim.worldMemory.some((m) => m.kind === 'settlement_repair'));

  // Duplicate repair claim blocked
  const dupRes = fulfillHarborRepairOpportunity(prog, 'opp_tortuga_pier_repair');
  assert.equal(dupRes.ok, false);
});

test('V24 Autonomous AI Merchant Ships deliver bounded cargo & never produce negative or runaway stock', () => {
  const prog = createInitialProgression();
  assert.equal(prog.worldSim.vessels.length, 5);
  assert.ok(prog.worldSim.vessels.every((v) => v.isAiAutonomous === true));

  // Push The Golden Nautilus near destination to verify real arrival + cargo transfer + return leg
  const nautilus = prog.worldSim.vessels[0];
  const destBefore = nautilus.destinationPortId;
  const cargoGood = nautilus.cargoGoodId;
  const stockBefore = prog.society.portMarkets[destBefore].stock[cargoGood];
  nautilus.progress = 0.99;

  stepWorldSimulationDirector(prog, {
    dtSec: 2.0,
    timeOfDay: 11.0,
    weather: 'clear',
    playerX: 120,
    playerZ: 96,
    playerRegionId: 'core_archipelago',
  });

  assert.equal(nautilus.deliveriesCompleted, 1);
  assert.equal(nautilus.originPortId, destBefore);
  assert.equal(prog.worldSim.totalDeliveriesCompleted, 1);
  const stockAfter = prog.society.portMarkets[destBefore].stock[cargoGood];
  assert.ok(stockAfter >= stockBefore && stockAfter <= 36);

  // Stress 120 director ticks to verify strict clamping and zero NaN/negative/runaway economy values
  for (let i = 0; i < 120; i++) {
    stepWorldSimulationDirector(prog, {
      dtSec: 5.0,
      timeOfDay: (i * 0.5) % 24,
      weather: i % 15 === 0 ? 'storm' : 'clear',
      playerX: 0,
      playerZ: 0,
      playerRegionId: 'core_archipelago',
    });
  }

  for (const portId of WORLD_SIM_PORTS) {
    const s = prog.worldSim.settlements[portId];
    assert.ok(s.prosperity >= 10 && s.prosperity <= 100);
    assert.ok(s.security >= 10 && s.security <= 100);
    assert.ok(s.foodSupply >= 5 && s.foodSupply <= 100);
    assert.ok(s.materialSupply >= 5 && s.materialSupply <= 100);
    for (const qty of Object.values(prog.society.portMarkets[portId].stock)) {
      assert.ok(Number.isFinite(qty) && qty >= 0 && qty <= 36);
    }
  }
});

test('V24 Player Combat Impact, Shipwreck Intel, Wildlife Ecosystem Observations & Opportunity Accept', () => {
  const prog = createInitialProgression();
  const acceptRes = acceptLocalOpportunity(prog, 'opp_core_route_patrol');
  assert.equal(acceptRes.ok, true);

  const coreBefore = prog.worldSim.routes[0].security;
  const secRes = onWorldSimWarshipDefeated(prog, 85, 65);
  assert.ok(secRes.newSecurity > coreBefore);
  const patrolOpp = prog.worldSim.opportunities.find((o) => o.id === 'opp_core_route_patrol');
  assert.ok(patrolOpp && patrolOpp.completed);

  onWorldSimShipwreckOrDiscovery(prog, 'Wreck of The Sea Lark', 'tortuga');
  assert.ok(prog.worldSim.worldMemory.some((m) => m.kind === 'shipwreck_intel'));

  const xpBefore = prog.xp;
  const obs1 = onWorldSimWildlifeObserved(prog, 'wildlife_coastal_harbor');
  assert.equal(obs1.ok, true);
  assert.equal(obs1.newlyObserved, true);
  assert.equal(prog.xp, xpBefore + 45);
  assert.ok(prog.worldSim.observedWildlifeSpecies.length >= 3);

  // Duplicate observation awards 0 XP
  const obs2 = onWorldSimWildlifeObserved(prog, 'wildlife_coastal_harbor');
  assert.equal(obs2.newlyObserved, false);
  assert.equal(obs2.xpAwarded, 0);
  assert.equal(prog.xp, xpBefore + 45);

  const hudSum = buildWorldSimHudSummary(prog.worldSim, 'tortuga');
  assert.equal(hudSum.currentPortId, 'tortuga');
  assert.equal(hudSum.activeMerchantCount, 5);
  assert.ok(hudSum.observedSpeciesCount >= 3);
});

test('V24 Bounded Offline Catch-Up & 100% V1–V23 Save Compatibility', () => {
  const fresh = createInitialProgression();
  // Simulate a 30-day offline absence: catch-up MUST remain strictly capped at 2 mild ticks
  const ticksApplied = applyBoundedOfflineCatchUp(
    fresh.worldSim,
    Date.now() - 30 * 24 * 60 * 60 * 1000,
    Date.now(),
  );
  assert.equal(ticksApplied, 2);
  assert.equal(fresh.worldSim.offlineCatchUpTicksApplied, 2);

  // Sanitizer handles null/corrupt payloads cleanly
  const sanitized = sanitizeWorldSimulationState({
    settlements: { tortuga: { prosperity: 9999, foodSupply: -50 } },
    vessels: [{ id: 'vessel_golden_nautilus', progress: Number.NaN, cargoQty: -10 }],
  });
  assert.equal(sanitized.settlements.tortuga.prosperity, 100);
  assert.equal(sanitized.settlements.tortuga.foodSupply, 5);
  assert.ok(sanitized.vessels[0].cargoQty >= 1);

  // Legacy V1–V23 save without worldSim migrates seamlessly through parseSaveData()
  const legacyPayload = JSON.stringify({
    version: 3,
    savedAt: Date.now() - 48 * 60 * 60 * 1000,
    progression: {
      gold: 420,
      xp: 310,
      level: 2,
      planks: 6,
      discoveredIslands: ['tortuga', 'skull_island'],
    },
    shipPos: { x: 20, z: 34, heading: 0.5, hull: 100 },
  });
  const migrated = parseSaveData(legacyPayload);
  assert.ok(migrated);
  assert.equal(migrated.progression.gold, 420);
  assert.equal(migrated.progression.worldSim.schemaVersion, 1);
  assert.equal(migrated.progression.worldSim.vessels.length, 5);
  assert.equal(migrated.progression.worldSim.offlineCatchUpTicksApplied, 2);
});

test('V24 Version Metadata & Structured Changelog Synchronization', () => {
  assert.ok(['1.24.0-playtest', '1.25.0-playtest'].includes(GAME_VERSION_INFO.version));
  assert.ok(['V24', 'V25'].includes(GAME_VERSION_INFO.milestone));
  assert.equal(CHANGELOG_ENTRIES[0].version, GAME_VERSION_INFO.version);
  const v24Entry = CHANGELOG_ENTRIES.find((c) => c.version === '1.24.0-playtest');
  assert.ok(v24Entry);
  assert.ok(v24Entry.newFeatures && v24Entry.newFeatures.length >= 3);
  assert.ok(v24Entry.bugFixes && v24Entry.bugFixes.length >= 2);
});
