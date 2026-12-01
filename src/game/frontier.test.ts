import assert from 'node:assert/strict';
import test from 'node:test';
import { ISLANDS, ISLAND_SITES, createInitialProgression } from './constants';
import {
  DIVING_GEAR_CATALOG,
  REGION_ORDER,
  UNDERWATER_RELICS,
  UNDERWATER_SITES,
  VERDANT_RUNE_PILLARS,
  VOLCANIC_MINERAL_NODES,
  WORLD_REGIONS,
  activateVerdantRune,
  checkRegionAccess,
  claimRegionExplorationReward,
  computeExplorationProgress,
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
} from './frontier';
import { createInitialShipState, parseSaveData, serializeSaveData } from './simulation';
import type { RegionId } from './types';

function buildSiteMapByRegion(): Record<RegionId, string[]> {
  const map: Record<RegionId, string[]> = {
    core_archipelago: [],
    shattered_archipelago: [],
    crownfall_coast: [],
    sunken_kingdom: [],
    ashen_frontier: [],
    far_meridian: [],
    veil_of_stars: [],
  };
  for (const site of ISLAND_SITES) {
    const isl = ISLANDS.find((i) => i.id === site.islandId);
    if (isl) map[isl.regionId].push(site.id);
  }
  return map;
}

test('V6/V11/V19 World Regions: 7 regions, 18 islands, coordinate mapping, and dynamic unlock evaluation', () => {
  assert.equal(REGION_ORDER.length, 7);
  assert.equal(ISLANDS.length, 18);

  assert.equal(getRegionAtCoord(0, 0), 'core_archipelago');
  assert.equal(getRegionAtCoord(515, 110), 'shattered_archipelago');
  assert.equal(getRegionAtCoord(-470, -85), 'crownfall_coast');
  assert.equal(getRegionAtCoord(265, 465), 'sunken_kingdom');
  assert.equal(getRegionAtCoord(-410, 455), 'ashen_frontier');

  const prog = createInitialProgression();
  assert.equal(checkRegionAccess(prog, 'core_archipelago').unlocked, true);
  assert.equal(checkRegionAccess(prog, 'shattered_archipelago').unlocked, true);
  assert.equal(checkRegionAccess(prog, 'crownfall_coast').unlocked, true);
  assert.equal(checkRegionAccess(prog, 'sunken_kingdom').unlocked, false);
  assert.equal(checkRegionAccess(prog, 'ashen_frontier').unlocked, false);

  // Discovering 4 islands unlocks Ashen Frontier
  prog.discoveredIslands.push('skull_island', 'palm_haven', 'crownfall');
  const unlocked = evaluateRegionUnlocks(prog);
  assert.ok(unlocked.includes('ashen_frontier'));
  assert.equal(checkRegionAccess(prog, 'ashen_frontier').unlocked, true);
});

test('V6 Diving Equipment: 5 upgrades, stats scaling, level/gold gating, and Sunken Kingdom unlock', () => {
  assert.equal(DIVING_GEAR_CATALOG.length, 5);
  const prog = createInitialProgression();
  const baseStats = getDivingStats(prog.frontier.ownedDivingGear);
  assert.equal(baseStats.maxOxygen, 100);
  assert.equal(baseStats.hasDetector, false);

  // Insufficient gold fails cleanly
  prog.gold = 40;
  assert.equal(purchaseDivingGear(prog, 'diving_basic').ok, false);
  assert.equal(prog.frontier.ownedDivingGear.length, 0);

  // Level-gated gear (Lv.2) fails at Lv.1
  prog.gold = 1500;
  assert.equal(purchaseDivingGear(prog, 'diving_detector').ok, false);

  // Buying Basic Diving Gear unlocks Sunken Kingdom and improves diving stats
  const basic = purchaseDivingGear(prog, 'diving_basic');
  assert.equal(basic.ok, true);
  assert.ok(basic.unlockedRegions?.includes('sunken_kingdom'));
  assert.equal(purchaseDivingGear(prog, 'diving_basic').ok, false, 'Duplicate gear purchase must fail');

  prog.level = 2;
  assert.equal(purchaseDivingGear(prog, 'diving_tank').ok, true);
  assert.equal(purchaseDivingGear(prog, 'diving_suit').ok, true);
  assert.equal(purchaseDivingGear(prog, 'diving_lantern').ok, true);
  assert.equal(purchaseDivingGear(prog, 'diving_detector').ok, true);

  const maxStats = getDivingStats(prog.frontier.ownedDivingGear);
  assert.ok(maxStats.maxOxygen > 200);
  assert.ok(maxStats.drainRatePerSec < baseStats.drainRatePerSec);
  assert.ok(maxStats.swimSpeedMult > 1.4);
  assert.equal(maxStats.hasLantern, true);
  assert.equal(maxStats.hasDetector, true);
  assert.equal(maxStats.detectorRange, 160);
});

test('V6 Underwater Oxygen: depletion, deep pressure, low-O2 warning, drowning damage, and surface refill', () => {
  const stats = getDivingStats([]);
  // Submerge at 16m for 5 seconds
  const step1 = stepUnderwaterOxygen({ oxygen: 100, depthBelowSurface: 16, dt: 5, stats });
  assert.equal(step1.isSubmerged, true);
  assert.ok(step1.oxygen < 100 && step1.oxygen > 50);
  assert.equal(step1.drowningDamage, 0);

  // Low oxygen warning below 25%
  const lowStep = stepUnderwaterOxygen({ oxygen: 20, depthBelowSurface: 10, dt: 0.5, stats });
  assert.equal(lowStep.lowWarning, true);
  assert.equal(lowStep.drowningDamage, 0);

  // At 0 oxygen, drowning deals bounded positive damage
  const drownStep = stepUnderwaterOxygen({ oxygen: 0, depthBelowSurface: 15, dt: 1.0, stats });
  assert.equal(drownStep.oxygen, 0);
  assert.ok(drownStep.drowningDamage > 0 && drownStep.drowningDamage < 12);

  // Surfacing rapidly restores oxygen up to maxOxygen
  const refillStep = stepUnderwaterOxygen({ oxygen: 20, depthBelowSurface: 0.2, dt: 3.0, stats });
  assert.equal(refillStep.isSubmerged, false);
  assert.equal(refillStep.oxygen, stats.maxOxygen);
  assert.equal(refillStep.lowWarning, false);
});

test('V6/V11 Sunken Kingdom & Far Meridian: bathymetry depth, 8 underwater sites, relics, and achievements', () => {
  assert.equal(UNDERWATER_SITES.length, 8);
  assert.equal(UNDERWATER_RELICS.length, 8);

  const openDepth = getSeabedHeightAt(0, 0);
  const capitalDepth = getSeabedHeightAt(275, 485);
  const trenchDepth = getSeabedHeightAt(335, 530);
  assert.ok(capitalDepth < openDepth, 'Lost Capital should lie deeper than open seabed');
  assert.ok(trenchDepth < capitalDepth, 'Deep Trench should be the deepest point');

  const prog = createInitialProgression();
  const first = recordUnderwaterSiteDiscovery(prog, 'coral_gardens');
  assert.equal(first.discovered, true);
  assert.ok(prog.logbook.unlockedAchievements.includes('deep_diver'));
  assert.equal(recordUnderwaterSiteDiscovery(prog, 'coral_gardens').discovered, false);

  for (const s of UNDERWATER_SITES.slice(1)) {
    recordUnderwaterSiteDiscovery(prog, s.id);
  }
  assert.ok(prog.logbook.unlockedAchievements.includes('sunken_scholar'));
});

test('V6 Abyssal Guardian Boss: telegraph AI, vulnerable 1.5x damage multiplier, and defeat state', () => {
  const boss = createAbyssalGuardianState();
  const initialHp = boss.hp;

  // Player submerged within aggro radius activates boss
  stepAbyssalGuardianAi(boss, { x: boss.x + 12, y: boss.y, z: boss.z, isSubmerged: true }, 0.1, 1);
  assert.equal(boss.active, true);

  // Normal hit deals 1x damage
  const hitNormal = damageAbyssalGuardian(boss, 40);
  assert.equal(hitNormal.dealt, 40);
  assert.equal(boss.hp, initialHp - 40);

  // Vulnerable phase amplifies player strikes by 1.5x
  boss.phase = 'vulnerable';
  const hitVuln = damageAbyssalGuardian(boss, 40);
  assert.equal(hitVuln.dealt, 60);

  // Lethal blow defeats boss cleanly
  const kill = damageAbyssalGuardian(boss, 500);
  assert.equal(kill.defeatedNow, true);
  assert.equal(boss.alive, false);
  assert.equal(boss.phase, 'defeated');
});

test('V6 Regional Activities: Verdant Ruins 3-rune puzzle, Palm Haven fishing, and Ashen volcanic mining/hazards', () => {
  const prog = createInitialProgression();

  // Verdant Ruins 3-rune alignment puzzle
  assert.equal(VERDANT_RUNE_PILLARS.length, 3);
  const r1 = activateVerdantRune(prog, VERDANT_RUNE_PILLARS[0].id);
  assert.equal(r1.activated, true);
  assert.equal(r1.solvedNow, false);
  const r2 = activateVerdantRune(prog, VERDANT_RUNE_PILLARS[1].id);
  assert.equal(r2.solvedNow, false);
  const r3 = activateVerdantRune(prog, VERDANT_RUNE_PILLARS[2].id);
  assert.equal(r3.solvedNow, true);
  assert.equal(prog.frontier.verdantPuzzleSolved, true);
  assert.ok(prog.logbook.collectiblesFound.includes('Verdant Temple Seal'));

  // Palm Haven fishing adds gold, provisions, and spiced_fish cargo
  const goldBeforeFish = prog.gold;
  const catchRes = performFishingCatch(prog, 0.9);
  assert.equal(catchRes.catchName, 'Golden Dorado');
  assert.equal(prog.gold, goldBeforeFish + catchRes.goldBonus);
  assert.equal(prog.frontier.fishCaughtCount, 1);
  assert.ok(prog.society.cargoHold.some((c) => c.goodId === 'spiced_fish'));

  // Ashen Frontier lava & steam vent hazards
  const lavaHit = evaluateVolcanicHazard(-412, 458, 1.0);
  assert.equal(lavaHit.inHazard, true);
  assert.ok(lavaHit.damagePerSec > 0);
  const safeSpot = evaluateVolcanicHazard(-380, 420, 1.0);
  assert.equal(safeSpot.inHazard, false);

  // Volcanic Obsidian mining
  assert.equal(VOLCANIC_MINERAL_NODES.length, 4);
  const m1 = harvestVolcanicMineral(prog, VOLCANIC_MINERAL_NODES[0].id);
  const m2 = harvestVolcanicMineral(prog, VOLCANIC_MINERAL_NODES[1].id);
  assert.equal(m1.harvested, true);
  assert.equal(m2.harvested, true);
  assert.equal(harvestVolcanicMineral(prog, VOLCANIC_MINERAL_NODES[0].id).harvested, false);
  assert.ok(prog.society.cargoHold.some((c) => c.goodId === 'volcanic_obsidian'));
  assert.ok(prog.logbook.unlockedAchievements.includes('ashen_prospector'));
});

test('V6 Exploration Completion % & Mastery Reward Claiming + Save Schema v3 Round-trip & Legacy Migration', () => {
  const siteMap = buildSiteMapByRegion();
  const prog = createInitialProgression();

  // Complete 100% of Crownfall Coast (discover crownfall + crownfall_archive_vault site)
  prog.discoveredIslands.push('crownfall');
  for (const sid of siteMap.crownfall_coast) {
    prog.logbook.discoveredSiteIds.push(sid);
  }
  const summary = computeExplorationProgress(prog, siteMap);
  const crown = summary.regions.find((r) => r.regionId === 'crownfall_coast');
  assert.ok(crown);
  assert.equal(crown.percent, 100);
  assert.equal(crown.canClaimReward, true);

  const goldBefore = prog.gold;
  const claim = claimRegionExplorationReward(prog, 'crownfall_coast', siteMap);
  assert.equal(claim.ok, true);
  assert.equal(prog.gold, goldBefore + WORLD_REGIONS.crownfall_coast.completionRewardGold);
  assert.equal(claimRegionExplorationReward(prog, 'crownfall_coast', siteMap).ok, false);

  // Schema v3 round-trip preserves frontier state
  prog.frontier.ownedDivingGear.push('diving_basic', 'diving_tank');
  prog.frontier.discoveredUnderwaterSites.push('coral_gardens');
  const shipState = { ...createInitialShipState(prog.upgrades), x: 265, z: 465, heading: 1.2, hull: 120 };
  const raw = serializeSaveData(prog, shipState);
  const loaded = parseSaveData(raw);
  assert.ok(loaded);
  assert.equal(loaded.version, 3);
  assert.deepEqual(loaded.progression.frontier.ownedDivingGear, ['diving_basic', 'diving_tank']);
  assert.ok(loaded.progression.frontier.discoveredUnderwaterSites.includes('coral_gardens'));
  assert.ok(loaded.progression.frontier.claimedRegionRewardIds.includes('crownfall_coast'));

  // Legacy V2 save (without frontier object) migrates cleanly to V3
  const v2Raw = JSON.stringify({
    version: 2,
    savedAt: Date.now(),
    progression: {
      gold: 880,
      xp: 600,
      level: 3,
      rankTitle: 'Buccaneer',
    },
    shipPos: { x: 10, z: 20, heading: 0, hull: 110 },
  });
  const migrated = parseSaveData(v2Raw);
  assert.ok(migrated);
  assert.equal(migrated.version, 3);
  assert.equal(migrated.progression.gold, 880);
  assert.ok(Array.isArray(migrated.progression.frontier.unlockedRegions));
  assert.ok(migrated.progression.frontier.unlockedRegions.includes('sunken_kingdom'));
});
