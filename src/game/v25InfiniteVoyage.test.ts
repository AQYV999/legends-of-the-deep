import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialProgression } from './constants';
import { validateContentRegistry } from './contentRegistry';
import {
  abandonInfiniteVoyage,
  acceptInfiniteVoyage,
  buildInfiniteVoyageHudSummary,
  claimInfiniteVoyageReward,
  declineInfiniteVoyage,
  detectWorldSimulationTrigger,
  generateVoyageFromSeed,
  getActiveObjectiveStep,
  isInfiniteVoyageReadyToClaim,
  progressInfiniteVoyageByEvent,
  refreshInfiniteVoyageBoard,
  revealInfiniteVoyageHint,
  sanitizeInfiniteVoyageState,
} from './infiniteVoyageDirector';
import { createSeededRng, formatVoyageSeed } from './infiniteVoyageSeeds';
import {
  buildHandcraftedFallbackContract,
  MISSION_ARCHETYPES,
  PROCEDURAL_TREASURE_TABLE,
  REWARD_BOUNDS_BY_DIFFICULTY,
  validateGeneratedContract,
  VOYAGE_ARCHETYPE_ORDER,
  VOYAGE_DESTINATION_MAP,
} from './infiniteVoyageTemplates';
import { parseSaveData } from './simulation';
import { CHANGELOG_ENTRIES, GAME_VERSION_INFO } from './version';

test('V25-1: Director initializes cleanly with 6 varied validated contracts including core 3 archetypes', () => {
  const prog = createInitialProgression();
  const iv = prog.infiniteVoyages;
  assert.equal(iv.schemaVersion, 1);
  assert.equal(iv.availableContracts.length, 6);
  const archetypes = new Set(iv.availableContracts.map((c) => c.archetypeId));
  assert.ok(archetypes.has('treasure_expedition'));
  assert.ok(archetypes.has('naval_bounty'));
  assert.ok(archetypes.has('underwater_salvage'));
  assert.ok(iv.availableContracts.some((c) => c.isLongExpedition));

  for (const contract of iv.availableContracts) {
    const res = validateGeneratedContract(contract, prog);
    assert.equal(res.valid, true, `Contract ${contract.id} failed validation: ${JSON.stringify(res.issues)}`);
  }
});

test('V25-2: All 8 mission archetypes generate valid playable contracts', () => {
  const prog = createInitialProgression();
  prog.level = 5;
  prog.frontier.unlockedRegions.push('shattered_archipelago', 'crownfall_coast', 'sunken_kingdom', 'far_meridian');
  prog.frontier.ownedDivingGear.push('diving_tank');

  for (const arch of VOYAGE_ARCHETYPE_ORDER) {
    assert.ok(MISSION_ARCHETYPES[arch]);
    const seed = formatVoyageSeed(arch, 3, 17);
    const { contract, failureLog } = generateVoyageFromSeed(seed, prog, { archetypeId: arch, worldDay: 3 });
    assert.equal(failureLog, null);
    assert.equal(contract.archetypeId, arch);
    assert.ok(VOYAGE_DESTINATION_MAP[contract.destinationId]);
    assert.ok(contract.objectives.length >= 2);
    assert.ok(contract.clues.length >= 1);
    const check = validateGeneratedContract(contract, prog);
    assert.equal(check.valid, true);
  }
});

test('V25-3: Deterministic seed reproduces identical contract while distinct seeds produce variation', () => {
  const prog = createInitialProgression();
  prog.level = 3;
  prog.frontier.unlockedRegions.push('shattered_archipelago', 'crownfall_coast');

  const seedA = 'IV-TR-D4-042-ABC';
  const run1 = generateVoyageFromSeed(seedA, prog, { archetypeId: 'treasure_expedition', worldDay: 4 });
  const run2 = generateVoyageFromSeed(seedA, prog, { archetypeId: 'treasure_expedition', worldDay: 4 });
  assert.deepEqual(run1.contract, run2.contract);

  const distinctTitles = new Set<string>();
  const distinctDests = new Set<string>();
  for (let i = 1; i <= 12; i += 1) {
    const s = formatVoyageSeed('treasure_expedition', 4, i * 7);
    const r = generateVoyageFromSeed(s, prog, { archetypeId: 'treasure_expedition', worldDay: 4 });
    distinctTitles.add(r.contract.title);
    distinctDests.add(r.contract.destinationId);
  }
  assert.ok(distinctTitles.size >= 3, 'Distinct seeds must generate varied titles');
  assert.ok(distinctDests.size >= 2, 'Distinct seeds must generate varied destinations');

  // Verify Mulberry32 PRNG determinism directly
  const rng1 = createSeededRng('TEST-SEED-99');
  const rng2 = createSeededRng('TEST-SEED-99');
  for (let i = 0; i < 10; i += 1) {
    assert.equal(rng1(), rng2());
  }
});

test('V25-4: Mission Validator rejects invalid destination, inaccessible region, cyclic DAG, clue mismatch, unfair beginner boss, out-of-bounds rewards, and story ID collision', () => {
  const prog = createInitialProgression();
  prog.frontier.unlockedRegions = ['core_archipelago'];
  const valid = buildHandcraftedFallbackContract('SEED-VAL-1', 1);
  assert.equal(validateGeneratedContract(valid, prog).valid, true);

  // Invalid destination
  const badDest = { ...valid, destinationId: 'nonexistent_island_xyz' };
  assert.ok(validateGeneratedContract(badDest, prog).issues.some((i) => i.code === 'INVALID_DESTINATION'));

  // Locked region
  const lockedRegion = { ...valid, destinationId: 'last_horizon', regionId: 'far_meridian' as const };
  assert.ok(validateGeneratedContract(lockedRegion, prog).issues.some((i) => i.code === 'INACCESSIBLE_REGION'));

  // Cyclic objective dependency
  const cyclic = {
    ...valid,
    objectives: [
      { ...valid.objectives[0], id: 'a', dependsOn: ['b'] },
      { ...valid.objectives[1], id: 'b', dependsOn: ['a'] },
    ],
  };
  assert.ok(validateGeneratedContract(cyclic, prog).issues.some((i) => i.code === 'CIRCULAR_DEPENDENCY'));

  // Clue destination mismatch
  const badClue = {
    ...valid,
    clues: [{ ...valid.clues[0], targetDestinationId: 'misty_island' }],
  };
  assert.ok(validateGeneratedContract(badClue, prog).issues.some((i) => i.code === 'CLUE_MISMATCH'));

  // Out-of-bounds reward (inflation check)
  const inflated = { ...valid, rewardGold: 999999 };
  assert.ok(validateGeneratedContract(inflated, prog).issues.some((i) => i.code === 'REWARD_OUT_OF_BOUNDS'));

  // Unfair Beginner boss
  const unfairBoss = {
    ...valid,
    difficulty: 'Beginner' as const,
    encounter: { ...valid.encounter, bossIncluded: true },
  };
  assert.ok(validateGeneratedContract(unfairBoss, prog).issues.some((i) => i.code === 'UNFAIR_BEGINNER_BOSS'));

  // Story ID contradiction
  const storyCollision = { ...valid, id: 'adv_crown_of_tides' };
  assert.ok(validateGeneratedContract(storyCollision, prog).issues.some((i) => i.code === 'STORY_CONTRADICTION'));
});

test('V25-5: Full voyage lifecycle — accept, dependency order enforcement, progressive clues, optional bonus, anti-duplicate claim, procedural treasure, and Logbook history', () => {
  const prog = createInitialProgression();
  const goldBefore = prog.gold;
  const xpBefore = prog.xp;
  const treasureContract = prog.infiniteVoyages.availableContracts.find(
    (c) => c.archetypeId === 'treasure_expedition',
  )!;
  assert.ok(treasureContract);

  const acc = acceptInfiniteVoyage(prog, treasureContract.id);
  assert.equal(acc.ok, true);
  assert.equal(prog.infiniteVoyages.activeVoyage?.id, treasureContract.id);

  // Attempting to claim before completion must fail
  assert.equal(claimInfiniteVoyageReward(prog).ok, false);

  // Dependency enforcement: digging before arriving should NOT complete step_2_action
  const active = prog.infiniteVoyages.activeVoyage!;
  const step1 = getActiveObjectiveStep(active);
  assert.equal(step1?.kind, 'sail_destination');
  const prematureDig = progressInfiniteVoyageByEvent(prog, {
    kind: 'dig_treasure',
    x: active.objectives[1].x,
    z: active.objectives[1].z,
  });
  assert.equal(prematureDig.advanced, false);

  // Progressive hint reveal works
  const hintRes = revealInfiniteVoyageHint(prog);
  assert.equal(hintRes.ok, true);
  assert.ok(hintRes.hint.length > 5);
  assert.equal(active.hintsUsed, 1);

  // Step 1: Reach destination
  const reachRes = progressInfiniteVoyageByEvent(prog, {
    kind: 'reach_location',
    x: step1!.x,
    z: step1!.z,
  });
  assert.equal(reachRes.advanced, true);
  assert.equal(reachRes.readyToClaim, false);

  // Step 2: Dig treasure at destination
  const step2 = getActiveObjectiveStep(active);
  assert.equal(step2?.kind, 'dig_treasure');
  const digRes = progressInfiniteVoyageByEvent(prog, {
    kind: 'dig_treasure',
    x: step2!.x,
    z: step2!.z,
  });
  assert.equal(digRes.advanced, true);
  assert.equal(digRes.readyToClaim, true);
  assert.equal(isInfiniteVoyageReadyToClaim(active), true);

  // Claim reward
  const claimRes = claimInfiniteVoyageReward(prog);
  assert.equal(claimRes.ok, true);
  assert.ok(claimRes.goldGranted >= REWARD_BOUNDS_BY_DIFFICULTY[active.difficulty].minGold);
  assert.ok(prog.gold > goldBefore);
  assert.ok(prog.xp > xpBefore);
  assert.equal(prog.infiniteVoyages.activeVoyage, null);
  assert.equal(prog.infiniteVoyages.completedCount, 1);
  assert.equal(prog.infiniteVoyages.history.length, 1);
  assert.equal(prog.infiniteVoyages.history[0].seed, treasureContract.seed);
  assert.equal(prog.infiniteVoyages.history[0].status, 'completed');

  // If treasure was granted, verify it integrated directly into progression.treasures
  if (claimRes.treasureGranted) {
    assert.ok(prog.treasures.some((t) => t.name === claimRes.treasureGranted));
  }

  // Re-claiming must be rejected (anti-duplicate guard)
  assert.equal(claimInfiniteVoyageReward(prog).ok, false);
});

test('V25-6: Safe abandon preserves inventory, gold, and story quests while logging history', () => {
  const prog = createInitialProgression();
  prog.gold = 320;
  prog.planks = 12;
  const contract = prog.infiniteVoyages.availableContracts[0];
  acceptInfiniteVoyage(prog, contract.id);

  const ab = abandonInfiniteVoyage(prog);
  assert.equal(ab.ok, true);
  assert.equal(prog.infiniteVoyages.activeVoyage, null);
  assert.equal(prog.gold, 320);
  assert.equal(prog.planks, 12);
  assert.equal(prog.activeQuestId, 'quest_first_voyage');
  assert.equal(prog.infiniteVoyages.history[0]?.status, 'abandoned');
  assert.equal(prog.infiniteVoyages.history[0]?.seed, contract.seed);
});

test('V25-7: Live V24 World Simulation shortages and disrupted routes trigger reactive procedural dispatches', () => {
  const prog = createInitialProgression();
  // Force a disrupted route in V24 worldSim
  prog.worldSim.routes[0].status = 'disrupted';
  const trig = detectWorldSimulationTrigger(prog);
  assert.ok(trig);
  assert.equal(trig?.archetypeId, 'naval_bounty');

  const refreshed = refreshInfiniteVoyageBoard(prog);
  assert.equal(refreshed.ok, true);
  assert.ok(
    prog.infiniteVoyages.availableContracts.some((c) => Boolean(c.worldStateTrigger)),
    'Board refresh should include a World-Sim reactive dispatch',
  );

  // Decline replaces the contract cleanly
  const firstId = prog.infiniteVoyages.availableContracts[0].id;
  const dec = declineInfiniteVoyage(prog, firstId);
  assert.equal(dec.ok, true);
  assert.equal(prog.infiniteVoyages.availableContracts.length, 6);
});

test('V25-8: Save reload preserves active voyage original seed and progress verbatim without regenerating, and V1-V24 saves migrate cleanly', () => {
  const prog = createInitialProgression();
  const target = prog.infiniteVoyages.availableContracts[1];
  acceptInfiniteVoyage(prog, target.id);
  const originalSeed = prog.infiniteVoyages.activeVoyage!.seed;
  const originalTitle = prog.infiniteVoyages.activeVoyage!.title;
  prog.infiniteVoyages.activeVoyage!.objectives[0].completed = true;
  prog.infiniteVoyages.activeVoyage!.objectives[0].progress = 1;

  const serialized = JSON.stringify({
    version: 3,
    savedAt: Date.now(),
    progression: prog,
    shipPos: { x: 16, z: 33, heading: 0.9, hull: 100 },
  });
  const parsed = parseSaveData(serialized);
  assert.ok(parsed);
  assert.equal(parsed!.progression.infiniteVoyages.activeVoyage?.seed, originalSeed);
  assert.equal(parsed!.progression.infiniteVoyages.activeVoyage?.title, originalTitle);
  assert.equal(parsed!.progression.infiniteVoyages.activeVoyage?.objectives[0].completed, true);

  // Legacy V1-V24 save without infiniteVoyages field migrates cleanly
  const legacyProg = { ...createInitialProgression() } as Record<string, unknown>;
  delete legacyProg.infiniteVoyages;
  const legacyParsed = parseSaveData(
    JSON.stringify({
      version: 2,
      savedAt: Date.now(),
      progression: legacyProg,
      shipPos: { x: 16, z: 33, heading: 0.9, hull: 100 },
    }),
  );
  assert.ok(legacyParsed);
  assert.equal(legacyParsed!.progression.infiniteVoyages.availableContracts.length, 6);
  assert.equal(legacyParsed!.progression.infiniteVoyages.activeVoyage, null);
  assert.equal(sanitizeInfiniteVoyageState(null).availableContracts.length, 6);
});

test('V25-9: Unique procedural treasures are never duplicated, HUD summary is accurate, Content Registry validates 100%, and V25 version metadata is complete', () => {
  const prog = createInitialProgression();
  const uniqueIds = PROCEDURAL_TREASURE_TABLE.filter((t) => t.unique).map((t) => t.templateId);
  assert.ok(uniqueIds.length >= 2);
  prog.infiniteVoyages.claimedUniqueTreasureIds = [...uniqueIds];
  prog.level = 6;

  // Generating legendary contracts when all unique relics are claimed must never re-issue a claimed unique relic
  for (let i = 1; i <= 10; i += 1) {
    const { contract } = generateVoyageFromSeed(`LEG-UNIQ-${i}`, prog, {
      archetypeId: 'ancient_mystery',
      overrideDifficulty: 'Legendary',
      worldDay: 10,
    });
    if (contract.rewardTreasure) {
      assert.equal(
        uniqueIds.includes(contract.rewardTreasure.templateId),
        false,
        'Claimed unique treasure must never be generated again',
      );
    }
  }

  // HUD summary accuracy
  const c = prog.infiniteVoyages.availableContracts[0];
  acceptInfiniteVoyage(prog, c.id);
  const hud = buildInfiniteVoyageHudSummary(prog);
  assert.equal(hud.activeId, c.id);
  assert.equal(hud.activeSeed, c.seed);
  assert.equal(typeof hud.activeTargetX, 'number');
  assert.equal(typeof hud.activeTargetZ, 'number');

  // Content registry validation passes with zero errors
  const reg = validateContentRegistry();
  assert.equal(reg.valid, true, JSON.stringify(reg.issues));

  // Version metadata & changelog
  assert.equal(GAME_VERSION_INFO.version, '1.25.0-playtest');
  assert.equal(GAME_VERSION_INFO.milestone, 'V25');
  assert.equal(GAME_VERSION_INFO.codename, 'The Infinite Voyage');
  const latest = CHANGELOG_ENTRIES[0];
  assert.equal(latest.version, '1.25.0-playtest');
  assert.ok((latest.newFeatures?.length ?? 0) >= 3);
  assert.ok((latest.bugFixes?.length ?? 0) >= 2);
});
