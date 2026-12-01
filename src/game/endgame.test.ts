import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialProgression } from './constants';
import {
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENT_CATEGORY_ORDER,
  BOSS_CHALLENGE_ORDER,
  CAPTAIN_TITLE_ORDER,
  COMBAT_SPECIALIZATIONS,
  LEGENDS_TRIALS,
  LEGENDS_TRIAL_ORDER,
  MASTERY_PATH_ORDER,
  REPEATABLE_ORDER,
  SHIP_SPECIALIZATIONS,
  advanceRepeatableProgress,
  buildCaptainRecommendations,
  buildEndgameHudSummary,
  claimMasteryRankReward,
  claimRepeatableReward,
  computeMasteryPoints,
  equipCaptainTitle,
  evaluateCaptainTitleUnlocks,
  evaluateMasteryPath,
  progressLegendsTrialObjective,
  recordBossVictory,
  setCombatSpecialization,
  setShipSpecialization,
  startLegendsTrial,
  syncRepeatableCycles,
  toggleBossChallengeMode,
} from './endgame';
import {
  EXPEDITION_ORDER,
  EXPEDITION_SUPPLY_ORDER,
  ICEBERG_OBSTACLES,
  MARINE_SPECIES_ORDER,
  MERIDIAN_DISCOVERIES,
  MERIDIAN_RUMORS,
  SHIP_EQUIPMENT_ORDER,
  activateStormglassLighthouse,
  buyExpeditionSupply,
  buyOrToggleShipEquipment,
  completeExpeditionObjective,
  consumeExpeditionSupply,
  discoverMeridianZone,
  evaluateExtremeOceanHazards,
  failActiveExpedition,
  getShipEquipmentBonuses,
  observeMarineSpecies,
  resolveIcebergCollision,
  rotateObservatoryRing,
  startExpedition,
  unlockMeridianRumor,
} from './meridian';
import { SHIP_CLASS_ORDER, SHIP_CLASS_SPECS } from './navalCombat';
import { createInitialShipState, getUpgradeStats, parseSaveData, serializeSaveData } from './simulation';
import { getShipCargoCapacity } from './society';

test('V12 Captain Mastery: 5 paths scored from real gameplay stats (never gold) + anti-duplicate claim', () => {
  assert.equal(MASTERY_PATH_ORDER.length, 5);
  const prog = createInitialProgression();

  // Adding gold alone MUST NOT change mastery points in any path
  const pointsBeforeGold = MASTERY_PATH_ORDER.map((id) => computeMasteryPoints(prog, id));
  prog.gold = 999999;
  const pointsAfterGold = MASTERY_PATH_ORDER.map((id) => computeMasteryPoints(prog, id));
  assert.deepEqual(pointsAfterGold, pointsBeforeGold);

  // Performing real naval deeds advances Naval Mastery Rank & unlocks claimable rank rewards
  prog.stats.shipsSunk = 2; // 60 pts
  prog.stats.shipsBoarded = 1; // 40 pts -> 100 pts (Rank 3 threshold is 85)
  const naval = evaluateMasteryPath(prog, 'naval');
  assert.equal(naval.points, 100);
  assert.equal(naval.rank, 3);

  // Claiming Rank 4 while at Rank 3 fails cleanly
  const blocked = claimMasteryRankReward(prog, 'naval', 4);
  assert.equal(blocked.claimed, false);

  // Claiming Rank 2 grants reward once and blocks duplicate claim
  const goldBefore = prog.gold;
  const claim2 = claimMasteryRankReward(prog, 'naval', 2);
  assert.equal(claim2.claimed, true);
  assert.ok(claim2.rewardGold > 0);
  assert.equal(prog.gold, goldBefore + claim2.rewardGold);

  const dupClaim = claimMasteryRankReward(prog, 'naval', 2);
  assert.equal(dupClaim.claimed, false);
  assert.equal(prog.gold, goldBefore + claim2.rewardGold);
});

test('V12 Legends Trials: 5 trials, level gating, Bronze/Silver/Gold tiers, and 40% anti-farm repeat stipend', () => {
  assert.equal(LEGENDS_TRIAL_ORDER.length, 5);
  const prog = createInitialProgression();

  // Level-gated trial rejects Lv.1 captain
  const blocked = startLegendsTrial(prog, 'trial_last_armada', 0);
  assert.equal(blocked.ok, false);

  prog.level = 5;
  const started = startLegendsTrial(prog, 'trial_last_armada', 100);
  assert.equal(started.ok, true);
  assert.equal(prog.endgame.activeTrialId, 'trial_last_armada');

  // Step 1 objective
  const obj1 = progressLegendsTrialObjective(prog, 'trial_last_armada', 'sink_armada_1', 140);
  assert.equal(obj1.progressedNow, true);
  assert.equal(obj1.completedTrialNow, false);

  // Duplicate objective ignored
  const dupObj1 = progressLegendsTrialObjective(prog, 'trial_last_armada', 'sink_armada_1', 150);
  assert.equal(dupObj1.progressedNow, false);

  // Step 2 completes fast enough for Gold tier
  const firstClear = progressLegendsTrialObjective(prog, 'trial_last_armada', 'sink_armada_2', 190);
  assert.equal(firstClear.completedTrialNow, true);
  assert.equal(firstClear.tierEarned, 'Gold');
  assert.equal(prog.endgame.trials.trial_last_armada.completions, 1);
  assert.equal(prog.endgame.trials.trial_last_armada.bestTier, 'Gold');
  assert.equal(prog.endgame.activeTrialId, null);

  // Repeat completion pays balanced 40% stipend (anti-farm safeguard)
  startLegendsTrial(prog, 'trial_last_armada', 300);
  progressLegendsTrialObjective(prog, 'trial_last_armada', 'sink_armada_1', 350);
  const repeatClear = progressLegendsTrialObjective(prog, 'trial_last_armada', 'sink_armada_2', 390);
  assert.equal(repeatClear.completedTrialNow, true);
  assert.equal(repeatClear.tierEarned, 'Gold');
  assert.equal(repeatClear.rewardGold, Math.round(LEGENDS_TRIALS.trial_last_armada.rewardGold * 1.2 * 0.4));
  assert.ok(repeatClear.rewardGold < firstClear.rewardGold);
});

test('V11/V12 Ship & Combat Specializations, 6 Ship Classes, and 6 Special Ship Equipment Modules', () => {
  assert.equal(SHIP_CLASS_ORDER.length, 6);
  assert.equal(SHIP_EQUIPMENT_ORDER.length, 11);
  // Legendary ships have clear role identities
  assert.ok(SHIP_CLASS_SPECS.wayfarer.speedMult > SHIP_CLASS_SPECS.iron_tide.speedMult);
  assert.ok(SHIP_CLASS_SPECS.iron_tide.hullBonus > SHIP_CLASS_SPECS.wayfarer.hullBonus);
  assert.equal(SHIP_CLASS_SPECS.meridian.equipmentSlots, 3);

  const prog = createInitialProgression();
  prog.level = 5;
  prog.gold = 6000;

  const baseStats = getUpgradeStats(prog.upgrades, prog);
  const baseCargo = getShipCargoCapacity(prog);

  // Exploration Build: faster speed, slightly lower cannon damage
  assert.equal(setShipSpecialization(prog, 'exploration').ok, true);
  const expStats = getUpgradeStats(prog.upgrades, prog);
  assert.ok(expStats.sailMultiplier > baseStats.sailMultiplier);
  assert.ok(expStats.cannonMultiplier < baseStats.cannonMultiplier);

  // Naval Warfare Build: higher hull & cannon damage, lower speed & cargo
  assert.equal(setShipSpecialization(prog, 'naval').ok, true);
  const navStats = getUpgradeStats(prog.upgrades, prog);
  assert.ok(navStats.maxHull > baseStats.maxHull);
  assert.ok(navStats.cannonMultiplier > baseStats.cannonMultiplier);
  assert.ok(navStats.sailMultiplier < baseStats.sailMultiplier);

  // Trading Guild Build: significantly larger cargo capacity
  assert.equal(setShipSpecialization(prog, 'trading').ok, true);
  assert.equal(getShipCargoCapacity(prog), baseCargo + SHIP_SPECIALIZATIONS.trading.cargoBonus);

  // Combat specializations switch cleanly and expose distinct modifiers
  assert.equal(setCombatSpecialization(prog, 'cannon').ok, true);
  assert.equal(prog.endgame.combatSpecialization, 'cannon');
  assert.ok(COMBAT_SPECIALIZATIONS.cannon.cannonReloadMult < 1);
  assert.ok(COMBAT_SPECIALIZATIONS.cannon.cannonWeakPointBonus > 0);
  assert.ok(COMBAT_SPECIALIZATIONS.pistol.pistolDamageMult > 1);
  assert.ok(COMBAT_SPECIALIZATIONS.cutlass.cutlassCooldownMult < 1);
  assert.ok(COMBAT_SPECIALIZATIONS.diving.diveDamageReduction > 0);

  // Special Equipment enforces slot limit (Sloop = 1 slot)
  const b1 = buyOrToggleShipEquipment(prog, 'equip_reinforced_hull');
  assert.equal(b1.ok, true);
  assert.ok(prog.meridian.equippedEquipment.includes('equip_reinforced_hull'));
  const b2 = buyOrToggleShipEquipment(prog, 'equip_extended_cargo');
  assert.equal(b2.ok, true);
  // Sloop has 1 slot so 2nd purchased module is stowed, not simultaneously equipped
  assert.equal(prog.meridian.equippedEquipment.length, 1);
  assert.equal(getShipEquipmentBonuses(prog).hullBonus, 60);

  // Upgrading to The Meridian (3 slots) allows equipping both
  prog.upgrades.shipClass = 'meridian';
  const eq2 = buyOrToggleShipEquipment(prog, 'equip_extended_cargo');
  assert.equal(eq2.ok, true);
  assert.equal(eq2.action, 'equipped');
  assert.equal(prog.meridian.equippedEquipment.length, 2);
  assert.equal(getShipEquipmentBonuses(prog).cargoBonus, 10);
});

test('V12 Boss Challenges (Mythic Tide) & Calendar-Synced Repeatable Activities', () => {
  assert.equal(BOSS_CHALLENGE_ORDER.length, 3);
  assert.equal(REPEATABLE_ORDER.length, 6);
  const prog = createInitialProgression();

  // Arm Mythic Tide on Leviathan
  const toggle = toggleBossChallengeMode(prog, 'leviathan');
  assert.equal(toggle.enabled, true);

  // Fast clean victory gets Grade S + first-clear challenge bonus
  const win1 = recordBossVictory(prog, 'leviathan', 72, 0.85);
  assert.equal(win1.grade, 'S');
  assert.equal(win1.wasChallengeMode, true);
  assert.ok(win1.bonusGold > 0);
  assert.equal(prog.endgame.bossRecords.leviathan.bestGrade, 'S');
  assert.equal(prog.endgame.bossRecords.leviathan.fastestSeconds, 72);

  // Second challenge victory records stats but does NOT double-grant first-clear challenge bonus
  const win2 = recordBossVictory(prog, 'leviathan', 140, 0.5);
  assert.equal(win2.grade, 'A');
  assert.equal(win2.bonusGold, 0);
  assert.equal(prog.endgame.bossRecords.leviathan.bestGrade, 'S');
  assert.equal(prog.endgame.bossRecords.leviathan.fastestSeconds, 72);

  // Boss victory automatically progressed weekly_abyssal_cull repeatable!
  const claimWeekly = claimRepeatableReward(prog, 'weekly_abyssal_cull');
  assert.equal(claimWeekly.claimed, true);
  assert.ok(claimWeekly.rewardGold > 0);

  // Duplicate claim in same cycle is blocked
  assert.equal(claimRepeatableReward(prog, 'weekly_abyssal_cull').claimed, false);

  // Daily activity rotates cleanly when local saved worldDay advances
  advanceRepeatableProgress(prog, 'daily_horizon_run', 1);
  assert.equal(claimRepeatableReward(prog, 'daily_horizon_run').claimed, true);
  assert.equal(prog.endgame.repeatables.daily_horizon_run.cycleKey, 'day-1');

  prog.livingWorld.worldDay = 2;
  syncRepeatableCycles(prog);
  assert.equal(prog.endgame.repeatables.daily_horizon_run.cycleKey, 'day-2');
  assert.equal(prog.endgame.repeatables.daily_horizon_run.claimed, false);
  assert.equal(prog.endgame.repeatables.daily_horizon_run.progress, 0);
  // Weekly stays in season-1 until day 5
  assert.equal(prog.endgame.repeatables.weekly_abyssal_cull.cycleKey, 'season-1');
  assert.equal(prog.endgame.repeatables.weekly_abyssal_cull.claimed, true);

  prog.livingWorld.worldDay = 5;
  syncRepeatableCycles(prog);
  assert.equal(prog.endgame.repeatables.weekly_abyssal_cull.cycleKey, 'season-2');
  assert.equal(prog.endgame.repeatables.weekly_abyssal_cull.claimed, false);
});

test('V12/V13/V14/V15 Categorized Achievements, 22 Captain Titles, and State-Driven Captain Recommendations', () => {
  assert.equal(ACHIEVEMENT_CATEGORY_ORDER.length, 7);
  assert.equal(CAPTAIN_TITLE_ORDER.length, 27);
  assert.ok(Object.keys(ACHIEVEMENT_CATEGORIES).length >= 35);

  const prog = createInitialProgression();

  // Locked title cannot be equipped
  const locked = equipCaptainTitle(prog, 'title_far_voyager');
  assert.equal(locked.ok, false);

  // Discovering New Haven unlocks The Far Voyager
  prog.discoveredIslands.push('new_haven');
  const newlyUnlocked = evaluateCaptainTitleUnlocks(prog);
  assert.ok(newlyUnlocked.includes('title_far_voyager'));
  assert.equal(equipCaptainTitle(prog, 'title_far_voyager').ok, true);
  assert.equal(prog.endgame.equippedTitleId, 'title_far_voyager');

  // HUD summary exposes equipped title & mastery rank
  const hudSummary = buildEndgameHudSummary(prog, 'core_archipelago');
  assert.equal(hudSummary.equippedTitleLabel, 'The Far Voyager');
  assert.ok(hudSummary.totalMasteryRank >= 5);

  // Recommendations are driven by real state and respect dismissals
  const recs = buildCaptainRecommendations(prog, 'core_archipelago');
  assert.ok(recs.length >= 1);
  const firstId = recs[0].id;
  prog.endgame.dismissedRecommendationIds.push(firstId);
  const afterDismiss = buildCaptainRecommendations(prog, 'core_archipelago');
  assert.equal(afterDismiss.some((r) => r.id === firstId), false);
});

test('V11 Far Meridian: Expeditions, Supplies, Hazards, Icebergs, Wildlife, Rumors & Ancient Puzzles', () => {
  assert.equal(EXPEDITION_ORDER.length, 5);
  assert.equal(EXPEDITION_SUPPLY_ORDER.length, 6);
  assert.equal(MARINE_SPECIES_ORDER.length, 6);
  assert.equal(MERIDIAN_DISCOVERIES.length, 8);
  assert.equal(MERIDIAN_RUMORS.length, 4);

  const prog = createInitialProgression();
  prog.gold = 1000;

  // Expedition supplies: buy + consume never go negative
  const foodBefore = prog.meridian.supplies.food;
  assert.equal(buyExpeditionSupply(prog, 'food').ok, true);
  assert.equal(prog.meridian.supplies.food, foodBefore + 4);
  const consumeTooMuch = consumeExpeditionSupply(prog, 'food', 999);
  assert.equal(consumeTooMuch.ok, false);
  assert.equal(prog.meridian.supplies.food, foodBefore + 4);

  // Ammo crate unpacks cannonballs + heavyShot
  const cbBefore = prog.cannonballs;
  assert.equal(consumeExpeditionSupply(prog, 'ammoCrates', 1).ok, true);
  assert.equal(prog.cannonballs, cbBefore + 12);

  // Expedition start, progress, completion, and failure without rewards
  assert.equal(startExpedition(prog, 'exp_ancient_navigation').ok, true);
  assert.equal(completeExpeditionObjective(prog, 'exp_ancient_navigation', 'inspect_stormglass_cave').objectiveCompletedNow, true);
  const finish = completeExpeditionObjective(prog, 'exp_ancient_navigation', 'relight_lighthouse');
  assert.equal(finish.expeditionCompletedNow, true);
  assert.ok(finish.rewardGold > 0);
  // Completed expedition cannot be farmed again
  assert.equal(startExpedition(prog, 'exp_ancient_navigation').ok, false);

  // Failing an active expedition clears active flag without granting rewards
  assert.equal(startExpedition(prog, 'exp_lost_fleet').ok, true);
  const goldBeforeFail = prog.gold;
  const failed = failActiveExpedition(prog);
  assert.ok(failed.failedTitle);
  assert.equal(prog.gold, goldBeforeFail);
  assert.equal(prog.meridian.activeExpeditionId, null);

  // Extreme Ocean Hazards & Iceberg Collision mitigation
  const maelstrom = evaluateExtremeOceanHazards(55, 1055, true, 0.35);
  assert.equal(maelstrom.activeHazard?.kind, 'maelstrom');
  assert.ok(Math.hypot(maelstrom.driftX, maelstrom.driftZ) > 0);

  const berg = ICEBERG_OBSTACLES[0];
  const rawHit = resolveIcebergCollision(berg.x + 2, berg.z, 12, 0);
  const armorHit = resolveIcebergCollision(berg.x + 2, berg.z, 12, 0.35);
  assert.equal(rawHit.hit, true);
  assert.ok(armorHit.damage < rawHit.damage);

  // Ancient Puzzles: Lighthouse + 2-1-3 Observatory
  const lh = activateStormglassLighthouse(prog);
  assert.equal(lh.activatedNow, true);
  assert.equal(activateStormglassLighthouse(prog).activatedNow, false);

  // Rotate rings to 2, 1, 3
  rotateObservatoryRing(prog, 'solarRing');
  rotateObservatoryRing(prog, 'solarRing'); // 2
  rotateObservatoryRing(prog, 'tidalRing'); // 1
  rotateObservatoryRing(prog, 'polarRing');
  rotateObservatoryRing(prog, 'polarRing');
  const obsSolved = rotateObservatoryRing(prog, 'polarRing'); // 3 -> solved!
  assert.equal(obsSolved.solvedNow, true);
  assert.equal(prog.meridian.observatoryPuzzle.solved, true);

  // Rumors, discoveries, wildlife observations deduplicate cleanly
  assert.equal(unlockMeridianRumor(prog, 'rumor_stormglass_beacon').ok, false); // starter rumor already recorded
  assert.equal(unlockMeridianRumor(prog, 'rumor_frozen_borealis').ok, true);
  assert.equal(unlockMeridianRumor(prog, 'rumor_frozen_borealis').ok, false);
  assert.equal(discoverMeridianZone(prog, 'disc_new_haven').newlyDiscovered, true);
  assert.equal(discoverMeridianZone(prog, 'disc_new_haven').newlyDiscovered, false);
  assert.equal(observeMarineSpecies(prog, 'glacier_whale').newlyObserved, true);
  assert.equal(observeMarineSpecies(prog, 'glacier_whale').newlyObserved, false);
});

test('V12 Save Persistence & Legacy V1-V10 -> V12 Migration Round-Trip', () => {
  const prog = createInitialProgression();
  prog.level = 5;
  prog.gold = 2400;
  setShipSpecialization(prog, 'exploration');
  setCombatSpecialization(prog, 'cannon');
  toggleBossChallengeMode(prog, 'leviathan');
  buyExpeditionSupply(prog, 'repairKits');
  prog.discoveredIslands.push('new_haven');
  evaluateCaptainTitleUnlocks(prog);
  equipCaptainTitle(prog, 'title_far_voyager');

  const shipState = { ...createInitialShipState(prog.upgrades), x: 85, z: 760, heading: 0.4, hull: 130 };
  const raw = serializeSaveData(prog, shipState);
  const loaded = parseSaveData(raw);
  assert.ok(loaded);
  assert.equal(loaded.progression.endgame.shipSpecialization, 'exploration');
  assert.equal(loaded.progression.endgame.combatSpecialization, 'cannon');
  assert.equal(loaded.progression.endgame.bossRecords.leviathan.challengeModeEnabled, true);
  assert.equal(loaded.progression.endgame.equippedTitleId, 'title_far_voyager');
  assert.equal(loaded.progression.meridian.supplies.repairKits, 4);

  // Legacy V10 save (missing meridian & endgame fields) migrates safely with intact defaults
  const legacyV10Raw = JSON.stringify({
    version: 3,
    savedAt: Date.now(),
    progression: {
      gold: 1350,
      xp: 900,
      level: 4,
      rankTitle: 'Corsair Captain',
      discoveredIslands: ['tortuga', 'skull_island'],
      livingWorld: { worldDay: 3 },
    },
    shipPos: { x: 20, z: 40, heading: 0, hull: 120 },
  });
  const migrated = parseSaveData(legacyV10Raw);
  assert.ok(migrated);
  assert.equal(migrated.progression.gold, 1350);
  assert.equal(migrated.progression.endgame.shipSpecialization, 'balanced');
  assert.equal(migrated.progression.endgame.combatSpecialization, 'cutlass');
  assert.equal(migrated.progression.endgame.equippedTitleId, 'title_seafarer');
  assert.equal(migrated.progression.endgame.repeatables.daily_horizon_run.cycleKey, 'day-3');
  assert.equal(migrated.progression.meridian.supplies.food, 6);
});
