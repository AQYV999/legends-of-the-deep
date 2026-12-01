import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceCampaignObjective,
  applyDialogueChoice,
  createInitialCampaignState,
  discoverLoreEntry,
  getActiveObjective,
  getCurrentChapter,
  getDialogueForCharacter,
  recordStoryBossDefeat,
  resolveCampaignEnding,
  sanitizeCampaignState,
} from './campaign';
import {
  activateDrownedKingBoss,
  activateMorganBoss,
  createDrownedKingBossState,
  createMorganBossState,
  damageDrownedKingBoss,
  damageMorganBoss,
  stepDrownedKingBoss,
  stepMorganBoss,
} from './campaignBosses';
import {
  CAMPAIGN_CHAPTERS,
  CUTSCENES,
  LORE_ENTRIES,
  STORY_BOSSES,
  STORY_CHARACTER_ORDER,
} from './campaignData';

test('V9 initial campaign state starts cleanly at Chapter 1 with all 6 characters initialized', () => {
  const state = createInitialCampaignState();
  assert.equal(state.currentChapterId, 'ch1_whisper');
  assert.equal(state.currentChapterNumber, 1);
  assert.equal(state.campaignCompleted, false);
  assert.equal(CAMPAIGN_CHAPTERS.length, 8);
  assert.equal(STORY_CHARACTER_ORDER.length, 6);
  for (const id of STORY_CHARACTER_ORDER) {
    assert.equal(state.relationships[id], 0);
  }
  const active = getActiveObjective(state);
  assert.ok(active);
  assert.equal(active.id, 'ch1_meet_vale');
});

test('V9 Chapter 1 full vertical slice advances end-to-end and prevents duplicate rewards', () => {
  let state = createInitialCampaignState();

  // 1. Meet Adrian Vale via branching dialogue choice
  const valeSeq = getDialogueForCharacter('adrian_vale', state);
  const introChoice = valeSeq.steps[1].choices?.[0];
  assert.ok(introChoice);
  const r1 = applyDialogueChoice(state, introChoice);
  state = r1.nextState;
  assert.equal(r1.objectiveResult.objectiveCompleted?.id, 'ch1_meet_vale');
  assert.equal(state.relationships.adrian_vale, 10);
  assert.equal(getActiveObjective(state)?.id, 'ch1_inspect_artifact');

  // 2. Consult Elara Wren -> inspects artifact & unlocks resonator lore
  const elaraSeq = getDialogueForCharacter('elara_wren', state);
  const elaraChoice = elaraSeq.steps[1].choices?.[0];
  assert.ok(elaraChoice);
  const r2 = applyDialogueChoice(state, elaraChoice);
  state = r2.nextState;
  assert.equal(r2.objectiveResult.objectiveCompleted?.id, 'ch1_inspect_artifact');
  assert.equal(r2.loreResult.newlyDiscovered?.id, 'lore_first_dynasty_resonator');
  assert.equal(getActiveObjective(state)?.id, 'ch1_investigate_sea');

  // 3. Investigate glowing sea anomaly
  const r3 = advanceCampaignObjective(state, 'ch1_investigate_sea');
  state = r3.nextState;
  assert.equal(r3.objectiveCompleted?.id, 'ch1_investigate_sea');
  assert.equal(getActiveObjective(state)?.id, 'ch1_shipwreck_symbol');

  // 4. Examine shipwreck ancient symbol
  const r4 = advanceCampaignObjective(state, 'ch1_shipwreck_symbol');
  state = r4.nextState;
  assert.equal(r4.objectiveCompleted?.id, 'ch1_shipwreck_symbol');
  assert.equal(getActiveObjective(state)?.id, 'ch1_report_vale');

  // 5. Return to Adrian Vale & make Chapter 1 secret decision
  const valeFinale = getDialogueForCharacter('adrian_vale', state);
  const secretChoice = valeFinale.steps[1].choices?.[0]; // Keep secret
  assert.ok(secretChoice);
  const r5 = applyDialogueChoice(state, secretChoice);
  state = r5.nextState;
  assert.equal(r5.objectiveResult.objectiveCompleted?.id, 'ch1_report_vale');
  assert.equal(r5.objectiveResult.chapterCompleted?.id, 'ch1_whisper');
  assert.equal(r5.objectiveResult.chapterReward?.gold, 220);
  assert.equal(r5.objectiveResult.advancedToChapter?.id, 'ch2_cartographer');
  assert.equal(state.currentChapterId, 'ch2_cartographer');
  assert.equal(state.currentChapterNumber, 2);
  assert.ok(state.earnedStoryTitles.includes('Seeker of the Deep'));
  assert.equal(state.choices.length, 1);
  assert.equal(state.choices[0].decisionId, 'decision_ch1_secret');

  // Re-applying same objective or choice must NOT duplicate rewards
  const dup = advanceCampaignObjective(state, 'ch1_report_vale');
  assert.equal(dup.changed, false);
  assert.equal(dup.chapterReward, null);
});

test('V9 Lore discovery prevents duplicates and unlocks Hidden Truth at 4+ discoveries', () => {
  let state = createInitialCampaignState();
  const baseLore = LORE_ENTRIES.filter((l) => !l.isHiddenSynthesis);
  assert.ok(baseLore.length >= 4);

  for (let i = 0; i < 3; i++) {
    const res = discoverLoreEntry(state, baseLore[i].id);
    assert.ok(res.newlyDiscovered);
    assert.equal(res.hiddenTruthUnlocked, null);
    state = res.nextState;
  }

  // Duplicate discovery returns 0 gold/xp
  const dup = discoverLoreEntry(state, baseLore[0].id);
  assert.equal(dup.newlyDiscovered, null);
  assert.equal(dup.goldReward, 0);

  // 4th discovery triggers automatic Hidden Truth synthesis
  const fourth = discoverLoreEntry(state, baseLore[3].id);
  assert.ok(fourth.newlyDiscovered);
  assert.ok(fourth.hiddenTruthUnlocked);
  assert.equal(fourth.hiddenTruthUnlocked.id, 'lore_hidden_truth_drowning');
  assert.ok(fourth.nextState.discoveredLoreIds.includes('lore_hidden_truth_drowning'));
  assert.ok(fourth.goldReward > baseLore[3].rewardGold);
});

test('V9 Chapters 3–8 major decisions (A–D), counter objectives, and ending resolution work cleanly', () => {
  // Fast-forward cleanly to Chapter 3
  let state = sanitizeCampaignState({
    ...createInitialCampaignState(),
    completedChapterIds: ['ch1_whisper', 'ch2_cartographer'],
    completedObjectiveIds: [
      'ch1_meet_vale',
      'ch1_inspect_artifact',
      'ch1_investigate_sea',
      'ch1_shipwreck_symbol',
      'ch1_report_vale',
      'ch2_visit_palm_haven',
      'ch2_verdant_ruins_puzzle',
      'ch2_recover_map_fragment',
    ],
  });
  assert.equal(state.currentChapterId, 'ch3_crownfall');

  // Ch3 meet Thorne + archives + Decision A (leak to Guild)
  state = advanceCampaignObjective(state, 'ch3_meet_thorne').nextState;
  state = advanceCampaignObjective(state, 'ch3_inspect_archives').nextState;
  const thorneSeq = getDialogueForCharacter('admiral_thorne', state);
  const leakChoice = thorneSeq.steps[0].choices?.find((c) => c.id === 'navy_leak_guild');
  assert.ok(leakChoice);
  const decA = applyDialogueChoice(state, leakChoice);
  state = decA.nextState;
  assert.equal(decA.factionDelta.golden_trade, 18);
  assert.equal(state.currentChapterId, 'ch4_pirates_debt');

  // Ch4 inspect cargo + Decision B (challenge Morgan triggers Boss B duel; victory completes Ch4)
  state = advanceCampaignObjective(state, 'ch4_inspect_cargo').nextState;
  const morganSeq = getDialogueForCharacter('morgan_blacktide', state);
  const duelChoice = morganSeq.steps[0].choices?.find((c) => c.id === 'morgan_challenge');
  assert.ok(duelChoice);
  const decB = applyDialogueChoice(state, duelChoice);
  state = decB.nextState;
  assert.equal(decB.spawnEncounter, 'morgan_duel');
  // Still in Chapter 4 until Boss B is actually defeated!
  assert.equal(state.currentChapterId, 'ch4_pirates_debt');
  state = recordStoryBossDefeat(state, 'morgan_blacktide');
  state = advanceCampaignObjective(state, 'ch4_confront_morgan').nextState;
  assert.equal(state.currentChapterId, 'ch5_sunken_kingdom');

  // Ch5 -> Ch6
  state = advanceCampaignObjective(state, 'ch5_acquire_diving_gear').nextState;
  state = advanceCampaignObjective(state, 'ch5_explore_sunken_site').nextState;
  state = recordStoryBossDefeat(state, 'drowned_guardian');
  state = advanceCampaignObjective(state, 'ch5_defeat_drowned_guardian').nextState;
  assert.equal(state.currentChapterId, 'ch6_abyssal_order');

  // Ch6 Decision C (Aid Veiled Wardens)
  const oracleSeq = getDialogueForCharacter('veiled_oracle', state);
  const aidChoice = oracleSeq.steps[1].choices?.find((c) => c.id === 'order_aid');
  assert.ok(aidChoice);
  state = applyDialogueChoice(state, aidChoice).nextState;
  assert.equal(state.currentChapterId, 'ch7_dread_fleet');

  // Ch7 counter objective requires 2 ships sunk
  const ship1 = advanceCampaignObjective(state, 'ch7_sink_dread_vessels', 1);
  assert.equal(ship1.changed, true);
  assert.equal(ship1.objectiveCompleted, null);
  state = ship1.nextState;
  assert.equal(state.objectiveCounts.ch7_sink_dread_vessels, 1);

  state = recordStoryBossDefeat(state, 'ghost_admiral');
  const ship2 = advanceCampaignObjective(state, 'ch7_sink_dread_vessels', 1);
  assert.equal(ship2.objectiveCompleted?.id, 'ch7_sink_dread_vessels');
  state = ship2.nextState;
  assert.equal(state.currentChapterId, 'ch8_heart_of_abyss');

  // Ch8 Step 1: Trial dialogue summons Boss D (Vaelor, The Drowned King)
  const trialSeq = getDialogueForCharacter('drowned_king', state);
  assert.equal(trialSeq.id, 'drowned_king_ch8_trial');
  const trialChoice = trialSeq.steps[1].choices?.[0];
  assert.ok(trialChoice);
  assert.equal(applyDialogueChoice(state, trialChoice).spawnEncounter, 'drowned_king_summon');

  // Defeat Boss D -> unlocks final Decision D confrontation
  state = recordStoryBossDefeat(state, 'drowned_king');
  state = advanceCampaignObjective(state, 'ch8_defeat_drowned_king').nextState;
  assert.equal(getActiveObjective(state)?.id, 'ch8_final_confrontation');
  assert.equal(state.defeatedStoryBossIds.length, 4);

  // Ch8 Step 2: Decision D (Seal the Heart) -> Campaign Completed + Ending Summary
  const kingSeq = getDialogueForCharacter('drowned_king', state);
  assert.equal(kingSeq.id, 'drowned_king_ch8_finale');
  const sealChoice = kingSeq.steps[1].choices?.find((c) => c.id === 'heart_seal');
  assert.ok(sealChoice);
  state = applyDialogueChoice(state, sealChoice).nextState;
  assert.equal(state.campaignCompleted, true);
  assert.equal(state.endingId, 'sealed');
  assert.equal(getActiveObjective(state), null);
  assert.equal(kingSeq.steps[2].onFinishTriggerCutsceneId, 'final_confrontation_ending');

  const ending = resolveCampaignEnding(state);
  assert.ok(ending);
  assert.equal(ending.id, 'sealed');
  assert.match(ending.factionOutcome, /Golden Trade/i);
  assert.match(ending.factionOutcome, /Skull Reach/i);
  assert.match(ending.factionOutcome, /Misty Island/i);
});

test('V9 legacy V1–V8 saves and corrupted campaign payloads migrate safely without getting stuck', () => {
  // Undefined (legacy V1–V8 save)
  const fromLegacy = sanitizeCampaignState(undefined);
  assert.equal(fromLegacy.currentChapterId, 'ch1_whisper');
  assert.equal(fromLegacy.currentChapterNumber, 1);

  // Corrupted chapter ID, out-of-range relationships, invalid lore/objective IDs
  const recovered = sanitizeCampaignState({
    currentChapterId: 'invalid_chapter_99',
    completedChapterIds: ['ch1_whisper', 'bogus_chapter'],
    completedObjectiveIds: ['ch1_meet_vale', 'nonexistent_obj'],
    relationships: { adrian_vale: 9999, morgan_blacktide: -5000 },
    discoveredLoreIds: ['lore_tortuga_ledger', 'fake_lore'],
  });

  // Automatically reconciles to Chapter 2 since Chapter 1 is completed
  assert.equal(recovered.currentChapterId, 'ch2_cartographer');
  assert.equal(getCurrentChapter(recovered).number, 2);
  assert.equal(recovered.relationships.adrian_vale, 100);
  assert.equal(recovered.relationships.morgan_blacktide, -100);
  assert.deepEqual(recovered.discoveredLoreIds, ['lore_tortuga_ledger']);
});

test('V9 serializeSaveData & parseSaveData persist campaign state and migrate legacy V1–V8 saves', async () => {
  const { createInitialProgression } = await import('./constants');
  const { createInitialShipState, parseSaveData, serializeSaveData } = await import('./simulation');

  const prog = createInitialProgression();
  prog.campaign = advanceCampaignObjective(prog.campaign, 'ch1_meet_vale').nextState;
  prog.campaign = discoverLoreEntry(prog.campaign, 'lore_tortuga_ledger').nextState;
  const ship = createInitialShipState(prog.upgrades);

  const raw = serializeSaveData(prog, ship);
  const parsed = parseSaveData(raw);
  assert.ok(parsed);
  assert.ok(parsed.progression.campaign.completedObjectiveIds.includes('ch1_meet_vale'));
  assert.ok(parsed.progression.campaign.discoveredLoreIds.includes('lore_tortuga_ledger'));

  // Simulate legacy V8 save missing `campaign` field completely
  const legacyObj = JSON.parse(raw);
  delete legacyObj.progression.campaign;
  const migrated = parseSaveData(JSON.stringify(legacyObj));
  assert.ok(migrated);
  assert.equal(migrated.progression.campaign.currentChapterId, 'ch1_whisper');
  assert.equal(migrated.progression.campaign.schemaVersion, 1);
});

test('V9 Boss B (Morgan Blacktide) and Boss D (Vaelor, The Drowned King) run full telegraph, phase 2, and defeat loops', () => {
  assert.equal(STORY_BOSSES.length, 4);
  assert.equal(Object.keys(CUTSCENES).length, 8);

  // Boss B: Morgan Blacktide
  const morgan = createMorganBossState(562, 162, 1.6);
  activateMorganBoss(morgan, 562, 1.6, 162);
  assert.equal(morgan.active, true);
  // Advance past initial cooldown into telegraph
  stepMorganBoss(morgan, 565, 162, 1.7);
  const tele = stepMorganBoss(morgan, 565, 162, 0.2);
  assert.equal(morgan.phase, 'telegraph');
  assert.ok(tele.telegraphLabel);
  // Complete telegraph -> strike deals damage when player is in melee range
  const strike = stepMorganBoss(morgan, 565, 162, 1.2);
  assert.equal(strike.shockwaveTriggered, true);
  assert.ok(strike.damagePlayer > 0);
  // Enter vulnerable window -> counter-attack deals 1.4x damage and triggers Phase II
  stepMorganBoss(morgan, 565, 162, 0.3);
  assert.equal(morgan.phase, 'vulnerable');
  const hit1 = damageMorganBoss(morgan, 100);
  assert.equal(hit1.vulnerableBonus, true);
  assert.equal(hit1.dealt, 140);
  assert.equal(hit1.enteredPhase2, true);
  assert.equal(morgan.enraged, true);
  const kill = damageMorganBoss(morgan, 200);
  assert.equal(kill.defeatedNow, true);
  assert.equal(morgan.alive, false);

  // Boss D: Vaelor, The Drowned King
  const king = createDrownedKingBossState();
  activateDrownedKingBoss(king);
  assert.equal(king.active, true);
  // Advance patrol -> telegraph -> strike -> vulnerable
  stepDrownedKingBoss(king, king.homeX + 4, king.homeY, king.homeZ, 2.2);
  const kTele = stepDrownedKingBoss(king, king.homeX + 4, king.homeY, king.homeZ, 0.2);
  assert.equal(king.phase, 'telegraph');
  assert.ok(kTele.telegraphLabel);
  const kStrike = stepDrownedKingBoss(king, king.homeX + 4, king.homeY, king.homeZ, 1.5);
  assert.equal(kStrike.shockwaveTriggered, true);
  assert.ok(kStrike.damagePlayer > 0);
  stepDrownedKingBoss(king, king.homeX + 4, king.homeY, king.homeZ, 0.4);
  assert.equal(king.phase, 'vulnerable');
  const kCrit = damageDrownedKingBoss(king, 200);
  assert.equal(kCrit.vulnerableBonus, true);
  assert.equal(kCrit.dealt, 300);
  assert.equal(kCrit.enteredPhase2, true);
  assert.equal(king.enraged, true);
  const kFinish = damageDrownedKingBoss(king, 300);
  assert.equal(kFinish.defeatedNow, true);
  assert.equal(king.alive, false);
});

