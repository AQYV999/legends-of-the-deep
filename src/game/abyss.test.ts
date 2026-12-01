import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ABYSS_BIOME_ORDER,
  ABYSS_BIOMES,
  ABYSS_BOSS_ORDER,
  ABYSS_BOSSES,
  ABYSS_EQUIPMENT_CATALOG,
  ABYSS_EXPEDITION_ORDER,
  ABYSS_EXPEDITIONS,
  ABYSS_PUZZLE_ORDER,
  ABYSS_SALVAGE_NODES,
  ABYSS_SHIPWRECKS,
  AIR_POCKETS,
  applyDamageToAbyssBoss,
  collectAbyssSalvage,
  computeAbyssDiveStats,
  createInitialAbyssBosses,
  createInitialMarineCreatures,
  DIVING_BELL_STATIONS,
  equipDivingSuit,
  evaluateCurrentForce,
  evaluateUnderwaterHazards,
  getAbyssBiomeAt,
  getAbyssSeabedDepthAt,
  getDepthZoneInfo,
  getThermalVentState,
  interactAbyssPuzzleNode,
  MARINE_SPECIES_ORDER,
  purchaseAbyssEquipment,
  recordAbyssBiomeDiscovery,
  recordMarineDiscovery,
  recordShipwreckDiscovery,
  recordSubmergedArchive,
  runAbyssSonarPing,
  sanitizeAbyssState,
  startAbyssExpedition,
  stepAbyssBoss,
  stepAbyssSurvival,
  stepMarineCreature,
  SUBMERGED_ARCHIVES,
  THERMAL_VENTS,
  UNDERWATER_CURRENTS,
} from './abyss';
import { createInitialProgression } from './constants';
import { CAPTAIN_TITLE_ORDER, evaluateCaptainTitleUnlocks } from './endgame';
import { parseSaveData } from './simulation';

test('V14 defines 5 distinct underwater biomes with depth zones down to -45m', () => {
  assert.equal(ABYSS_BIOME_ORDER.length, 5);
  assert.equal(DIVING_BELL_STATIONS.length, 5);
  assert.equal(ABYSS_SHIPWRECKS.length, 4);
  assert.equal(ABYSS_SALVAGE_NODES.length, 14);
  assert.equal(MARINE_SPECIES_ORDER.length, 11);
  assert.equal(ABYSS_PUZZLE_ORDER.length, 3);
  assert.equal(SUBMERGED_ARCHIVES.length, 5);
  assert.equal(ABYSS_BOSS_ORDER.length, 3);
  assert.equal(ABYSS_EXPEDITION_ORDER.length, 6);

  const coral = ABYSS_BIOMES.coral_veil;
  const cathedral = ABYSS_BIOMES.drowned_cathedral;
  assert.equal(getAbyssBiomeAt(coral.centerX, coral.centerZ)?.id, 'coral_veil');
  assert.equal(getAbyssBiomeAt(cathedral.centerX, cathedral.centerZ)?.id, 'drowned_cathedral');

  const coralDepth = getAbyssSeabedDepthAt(coral.centerX, coral.centerZ);
  const cathedralDepth = getAbyssSeabedDepthAt(cathedral.centerX, cathedral.centerZ);
  assert.ok(coralDepth !== null && coralDepth <= -10 && coralDepth >= -16);
  assert.ok(cathedralDepth !== null && cathedralDepth <= -41 && cathedralDepth >= -48);

  assert.equal(getDepthZoneInfo(6).zone, 'shallow');
  assert.equal(getDepthZoneInfo(18).zone, 'mid');
  assert.equal(getDepthZoneInfo(30).zone, 'deep');
  assert.equal(getDepthZoneInfo(44).zone, 'abyssal');
});

test('V14 Diving suits, support gear, and pressure survival escalate fairly with depth', () => {
  const prog = createInitialProgression();
  prog.level = 10;
  prog.gold = 20000;

  assert.equal(ABYSS_EQUIPMENT_CATALOG.length, 11);
  const baseStats = computeAbyssDiveStats(prog);
  assert.equal(baseStats.equippedSuitTier, 'basic');
  assert.equal(baseStats.safeDepthMeters, 18);

  // Safe at 10m, Caution at 20m, Crushing at 28m in basic suit
  const safeRes = stepAbyssSurvival({
    oxygen: baseStats.maxOxygen,
    depthBelowSurface: 10,
    inWater: true,
    inAirPocket: false,
    nearDivingBell: false,
    dt: 1,
    stats: baseStats,
  });
  assert.equal(safeRes.pressureStatus, 'Safe');
  assert.equal(safeRes.pressureDamage, 0);
  assert.ok(safeRes.oxygen < baseStats.maxOxygen);
  assert.ok(safeRes.remainingDiveSeconds > 10);

  const cautionRes = stepAbyssSurvival({
    oxygen: baseStats.maxOxygen,
    depthBelowSurface: 20,
    inWater: true,
    inAirPocket: false,
    nearDivingBell: false,
    dt: 1,
    stats: baseStats,
  });
  assert.equal(cautionRes.pressureStatus, 'Caution');
  assert.equal(cautionRes.pressureDamage, 0);

  const crushRes = stepAbyssSurvival({
    oxygen: baseStats.maxOxygen,
    depthBelowSurface: 28,
    inWater: true,
    inAirPocket: false,
    nearDivingBell: false,
    dt: 1,
    stats: baseStats,
  });
  assert.equal(crushRes.pressureStatus, 'Crushing');
  assert.ok(crushRes.pressureDamage > 0);

  // Air pocket & Diving Bell refill O2 rapidly
  const pocketRes = stepAbyssSurvival({
    oxygen: 30,
    depthBelowSurface: 12,
    inWater: true,
    inAirPocket: true,
    nearDivingBell: false,
    dt: 1,
    stats: baseStats,
  });
  assert.ok(pocketRes.oxygen > 60);

  // Purchasing Exploration suit + support tools upgrades stats & syncs legacy V6 frontier gear
  assert.equal(purchaseAbyssEquipment(prog, 'suit_exploration').ok, true);
  assert.equal(purchaseAbyssEquipment(prog, 'oxygen_tank_mk2').ok, true);
  assert.equal(purchaseAbyssEquipment(prog, 'underwater_lantern').ok, true);
  assert.equal(purchaseAbyssEquipment(prog, 'sonar_device').ok, true);
  assert.equal(purchaseAbyssEquipment(prog, 'reinforced_boots').ok, true);
  assert.ok(prog.frontier.ownedDivingGear.includes('diving_suit'));
  assert.ok(prog.frontier.ownedDivingGear.includes('diving_tank'));
  assert.ok(prog.frontier.ownedDivingGear.includes('diving_lantern'));

  const upgraded = computeAbyssDiveStats(prog);
  assert.equal(upgraded.safeDepthMeters, 58);
  assert.ok(upgraded.maxOxygen > baseStats.maxOxygen + 80);
  assert.equal(upgraded.hasLantern, true);
  assert.equal(upgraded.hasSonar, true);
  assert.equal(upgraded.hasBoots, true);

  // Deep cathedral depth (45m) is Safe in Exploration Suit
  const deepRes = stepAbyssSurvival({
    oxygen: upgraded.maxOxygen,
    depthBelowSurface: 45,
    inWater: true,
    inAirPocket: false,
    nearDivingBell: false,
    dt: 1,
    stats: upgraded,
  });
  assert.equal(deepRes.pressureStatus, 'Safe');
  assert.equal(deepRes.pressureDamage, 0);

  // Can switch back to basic suit cleanly
  assert.equal(equipDivingSuit(prog, 'basic').ok, true);
  assert.equal(prog.abyss.equippedSuit, 'basic');
});

test('V14 Currents, Reinforced Boots, Thermal Vents, and Air Pockets evaluate deterministically', () => {
  const cur = UNDERWATER_CURRENTS[0];
  const depthMid = (cur.minDepth + cur.maxDepth) * 0.5;
  const unbooted = evaluateCurrentForce(cur.x, depthMid, cur.z, 0);
  const booted = evaluateCurrentForce(cur.x, depthMid, cur.z, 0.5);
  assert.equal(unbooted.zoneName, cur.name);
  assert.ok(Math.hypot(unbooted.fx, unbooted.fz) > Math.hypot(booted.fx, booted.fz) * 1.8);

  const vent = THERMAL_VENTS[0];
  // Check erupting phase vs dormant phase
  const eruptState = getThermalVentState(vent, vent.cycleSec - vent.phaseOffsetSec + 0.5);
  assert.equal(eruptState.erupting, true);

  const pocket = AIR_POCKETS[0];
  const haz = evaluateUnderwaterHazards({
    x: pocket.x,
    y: pocket.y,
    z: pocket.z,
    elapsedSec: 0,
    dt: 1,
    pressureResist: 0,
  });
  assert.equal(haz.inAirPocket, true);
});

test('V14 Marine Ecosystem exhibits non-uniform species behavior and anti-duplicate Journal logging', () => {
  const prog = createInitialProgression();
  const creatures = createInitialMarineCreatures();
  assert.ok(creatures.length >= 16);

  const fleeCreature = creatures.find((c) => c.speciesId === 'crimson_reef_fish');
  const curiousCreature = creatures.find((c) => c.speciesId === 'azure_moon_jelly');
  const territorialCreature = creatures.find((c) => c.speciesId === 'silvertip_reef_shark');
  const predatorCreature = creatures.find((c) => c.speciesId === 'blackwater_angler');
  assert.ok(fleeCreature && curiousCreature && territorialCreature && predatorCreature);

  // Fleeing fish flees when diver approaches closely
  stepMarineCreature(fleeCreature, {
    playerX: fleeCreature.x + 2,
    playerY: fleeCreature.y,
    playerZ: fleeCreature.z,
    playerSubmerged: true,
    playerLanternOn: false,
    dt: 0.2,
  });
  assert.equal(fleeCreature.state, 'flee');

  // Light-curious jellyfish approaches lantern
  stepMarineCreature(curiousCreature, {
    playerX: curiousCreature.x + 8,
    playerY: curiousCreature.y,
    playerZ: curiousCreature.z,
    playerSubmerged: true,
    playerLanternOn: true,
    dt: 0.2,
  });
  assert.equal(curiousCreature.state, 'approach_light');

  // Territorial shark warns at edge of territory before chasing
  stepMarineCreature(territorialCreature, {
    playerX: territorialCreature.x + 13,
    playerY: territorialCreature.y,
    playerZ: territorialCreature.z,
    playerSubmerged: true,
    playerLanternOn: false,
    dt: 0.2,
  });
  assert.equal(territorialCreature.state, 'warn');

  // Predator angler chases diver in aggro range
  stepMarineCreature(predatorCreature, {
    playerX: predatorCreature.x + 10,
    playerY: predatorCreature.y,
    playerZ: predatorCreature.z,
    playerSubmerged: true,
    playerLanternOn: false,
    dt: 0.2,
  });
  assert.ok(predatorCreature.state === 'chase' || predatorCreature.state === 'attack');

  // Marine Discovery Journal records XP once and increments sightings on repeat
  const xpBefore = prog.xp;
  const first = recordMarineDiscovery(prog, 'crimson_reef_fish', 'coral_veil');
  assert.equal(first.discoveredNow, true);
  assert.ok(prog.xp > xpBefore);
  const xpAfterFirst = prog.xp;
  const second = recordMarineDiscovery(prog, 'crimson_reef_fish', 'coral_veil');
  assert.equal(second.discoveredNow, false);
  assert.equal(prog.xp, xpAfterFirst);
  assert.equal(prog.abyss.marineJournal.crimson_reef_fish?.sightings, 2);
});

test('V14 Shipwrecks, Salvage Tool gate, anti-duplicate loot, and Expeditions work end-to-end', () => {
  const prog = createInitialProgression();
  prog.level = 10;
  prog.gold = 8000;

  assert.equal(startAbyssExpedition(prog, 'exp_1_silent_depths').ok, true);
  const bio = recordAbyssBiomeDiscovery(prog, 'coral_veil');
  assert.equal(bio.discoveredNow, true);
  const wreck = recordShipwreckDiscovery(prog, 'wreck_merchants_last');
  assert.equal(wreck.discoveredNow, true);

  // Salvage requiring Hydraulic Salvage Cutter is blocked without tool
  const mineralNode = ABYSS_SALVAGE_NODES.find((n) => n.requiresSalvageTool);
  assert.ok(mineralNode);
  const blocked = collectAbyssSalvage(prog, mineralNode.id);
  assert.equal(blocked.ok, false);

  // Purchase Salvage Cutter and collect mineral node
  assert.equal(purchaseAbyssEquipment(prog, 'salvage_tool').ok, true);
  const mined = collectAbyssSalvage(prog, mineralNode.id);
  assert.equal(mined.ok, true);
  assert.ok(mined.goldEarned > 0);
  // Anti-duplicate guard
  const dup = collectAbyssSalvage(prog, mineralNode.id);
  assert.equal(dup.ok, false);
  assert.equal(dup.alreadyCollected, true);

  // Completing final objective of Expedition 1 completes expedition & grants reward once
  const goldBeforeExp = prog.gold;
  const holdLoot = collectAbyssSalvage(prog, 'salv_merchants_hold');
  assert.equal(holdLoot.ok, true);
  assert.equal(holdLoot.expeditionCompleted, true);
  assert.equal(prog.abyss.expeditions.exp_1_silent_depths.completed, true);
  assert.ok(prog.gold >= goldBeforeExp + holdLoot.goldEarned + ABYSS_EXPEDITIONS.exp_1_silent_depths.rewardGold);
});

test('V14 All 3 First Dynasty underwater puzzles & 5 Submerged Archives solve cleanly', () => {
  const prog = createInitialProgression();

  // Puzzle 1: Ancient Seals (wrong order resets, TIDE -> STAR -> CROWN solves)
  const wrong = interactAbyssPuzzleNode(prog, 'puzzle_sunken_seals', 'seal_star');
  assert.equal(wrong.reset, true);
  assert.equal(prog.abyss.sealSequenceProgress.length, 0);

  interactAbyssPuzzleNode(prog, 'puzzle_sunken_seals', 'seal_tide');
  interactAbyssPuzzleNode(prog, 'puzzle_sunken_seals', 'seal_star');
  const solved1 = interactAbyssPuzzleNode(prog, 'puzzle_sunken_seals', 'seal_crown');
  assert.equal(solved1.solvedNow, true);
  assert.ok(prog.abyss.solvedPuzzleIds.includes('puzzle_sunken_seals'));

  // Puzzle 2: Celestial Dial (starts [1, 3, 1], target [2, 1, 3])
  interactAbyssPuzzleNode(prog, 'puzzle_celestial_dial', 'dial_0'); // 1 -> 2
  interactAbyssPuzzleNode(prog, 'puzzle_celestial_dial', 'dial_1'); // 3 -> 1
  interactAbyssPuzzleNode(prog, 'puzzle_celestial_dial', 'dial_2'); // 1 -> 2
  const solved2 = interactAbyssPuzzleNode(prog, 'puzzle_celestial_dial', 'dial_2'); // 2 -> 3
  assert.equal(solved2.solvedNow, true);
  assert.ok(prog.abyss.solvedPuzzleIds.includes('puzzle_celestial_dial'));

  // Puzzle 3: Energy Channels (3 conduits)
  interactAbyssPuzzleNode(prog, 'puzzle_energy_channels', 'chan_west');
  interactAbyssPuzzleNode(prog, 'puzzle_energy_channels', 'chan_east');
  const solved3 = interactAbyssPuzzleNode(prog, 'puzzle_energy_channels', 'chan_apex');
  assert.equal(solved3.solvedNow, true);
  assert.equal(prog.abyss.solvedPuzzleIds.length, 3);

  // Submerged Archives anti-duplicate
  const arc = SUBMERGED_ARCHIVES[0];
  const r1 = recordSubmergedArchive(prog, arc.id);
  const r2 = recordSubmergedArchive(prog, arc.id);
  assert.equal(r1.discoveredNow, true);
  assert.equal(r2.discoveredNow, false);
});

test('V14 Underwater Bosses enforce shield/vulnerability phases, darkness shroud, and Sonar targeting', () => {
  const prog = createInitialProgression();
  prog.level = 10;
  prog.gold = 10000;
  const bosses = createInitialAbyssBosses();

  // Abyssal Warden shield mitigates damage; vulnerable phase amplifies damage
  const warden = bosses.abyssal_warden;
  warden.shieldActive = true;
  const shieldedHit = applyDamageToAbyssBoss(prog, warden, 100);
  assert.ok(shieldedHit.damageDealt <= 30);

  warden.shieldActive = false;
  warden.phase = 'vulnerable';
  const vulnHit = applyDamageToAbyssBoss(prog, warden, 100);
  assert.equal(vulnHit.damageDealt, 150);

  // Defeat Hollow Maw -> firstKill reward > repeat reward
  const maw = bosses.hollow_maw;
  const kill1 = applyDamageToAbyssBoss(prog, maw, maw.maxHp * 2);
  assert.equal(kill1.defeatedNow, true);
  assert.equal(kill1.firstKill, true);
  assert.equal(kill1.rewardGold, ABYSS_BOSSES.hollow_maw.firstKillGold);
  assert.equal(prog.abyss.defeatedBossCounts.hollow_maw, 1);

  // Step boss activates when player dives near
  const heir = bosses.leviathans_heir;
  stepAbyssBoss(heir, {
    playerX: heir.x + 12,
    playerY: heir.y,
    playerZ: heir.z,
    playerSubmerged: true,
    dt: 0.25,
  });
  assert.equal(heir.active, true);

  // Sonar ping requires sonar or artifact detector, then locks onto nearest target
  assert.equal(
    runAbyssSonarPing({ x: 155, y: -10, z: 355, progression: prog, bosses }),
    null,
  );
  purchaseAbyssEquipment(prog, 'sonar_device');
  const ping = runAbyssSonarPing({ x: 155, y: -10, z: 355, progression: prog, bosses });
  assert.ok(ping !== null);
  assert.ok(ping.distance >= 0 && ping.distance <= 150);
});

test('V14 Depth Exploration Captain Titles unlock and V1-V13 saves migrate cleanly to V14', () => {
  assert.equal(CAPTAIN_TITLE_ORDER.length, 27);
  const prog = createInitialProgression();
  prog.abyss.discoveredBiomes = [...ABYSS_BIOME_ORDER];
  prog.abyss.discoveredShipwrecks = ABYSS_SHIPWRECKS.map((w) => w.id);
  prog.abyss.solvedPuzzleIds = [...ABYSS_PUZZLE_ORDER];
  prog.abyss.discoveredArchiveIds = SUBMERGED_ARCHIVES.slice(0, 3).map((a) => a.id);
  prog.abyss.defeatedBossCounts = { hollow_maw: 1, abyssal_warden: 1, leviathans_heir: 1 };
  for (const eid of ABYSS_EXPEDITION_ORDER) {
    prog.abyss.expeditions[eid].completed = true;
  }

  const newlyUnlocked = evaluateCaptainTitleUnlocks(prog);
  assert.ok(newlyUnlocked.includes('title_reef_explorer'));
  assert.ok(newlyUnlocked.includes('title_wreck_diver'));
  assert.ok(newlyUnlocked.includes('title_abyss_walker'));
  assert.ok(newlyUnlocked.includes('title_guardian_slayer'));
  assert.ok(newlyUnlocked.includes('title_keeper_deep'));
  assert.ok(newlyUnlocked.includes('title_legend_beneath_waves'));

  // Simulate legacy V13 save lacking `abyss` key entirely
  const legacyRaw = JSON.stringify({
    version: 1,
    savedAt: Date.now(),
    progression: {
      gold: 1450,
      xp: 900,
      level: 4,
      rankTitle: 'Corsair',
      shipClass: 'brigantine',
    },
  });
  const migrated = parseSaveData(legacyRaw);
  assert.ok(migrated !== null);
  assert.equal(migrated.progression.gold, 1450);
  assert.equal(migrated.progression.abyss.equippedSuit, 'basic');
  assert.ok(migrated.progression.abyss.ownedEquipment.includes('suit_basic'));
  assert.ok(migrated.progression.abyss.unlockedDivingBellIds.includes('bell_coral_veil'));

  // Sanitizer rejects malformed equipment ids while guaranteeing suit_basic
  const sanitized = sanitizeAbyssState({
    ownedEquipment: ['invalid_id' as never, 'sonar_device'],
    equippedSuit: 'invalid' as never,
  });
  assert.ok(sanitized.ownedEquipment.includes('suit_basic'));
  assert.ok(sanitized.ownedEquipment.includes('sonar_device'));
  assert.equal(sanitized.ownedEquipment.length, 2);
  assert.equal(sanitized.equippedSuit, 'basic');
});
