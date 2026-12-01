import assert from 'node:assert/strict';
import test from 'node:test';
import { GRAND_ADVENTURES, GRAND_ADVENTURE_ORDER } from './adventureDefinitions';
import {
  abandonGrandAdventure,
  acceptGrandAdventure,
  buildAdventureHudSummary,
  evaluateAdventurePreparation,
  executeAdventureBossTurn,
  getActiveAdventureStage,
  getActiveAdventureWaypoint,
  grantAdventureCompletionRewardOnce,
  launchGrandAdventureFromPrep,
  onAdventureCombatProgress,
  onAdventureLocationUpdated,
  onAdventureNpcTalked,
  onAdventureSalvageOrRelic,
  pauseGrandAdventure,
  pickAdventureVariation,
  resolveAdventureDecision,
  resumeGrandAdventure,
  startOrGetAdventureBossEncounter,
  submitAdventurePuzzleAttempt,
} from './adventureDirector';
import { createInitialProgression } from './constants';
import { validateContentRegistry } from './contentRegistry';
import { parseSaveData } from './simulation';
import { CHANGELOG_ENTRIES, GAME_VERSION_INFO } from './version';
import { GUILD_VOYAGE_TEMPLATES } from '../shared/communityTypes';

/** Helper: plays a 3-phase boss to victory using the exact phase counter-actions + strikes */
function defeatActiveBossTactically(progression: ReturnType<typeof createInitialProgression>): void {
  const start = startOrGetAdventureBossEncounter(progression);
  assert.equal(start.ok, true, 'Boss encounter should start once site is reached');
  assert.ok(start.bossDef && start.bossState);

  let won = false;
  for (let turn = 0; turn < 25; turn += 1) {
    const ctx = getActiveAdventureStage(progression);
    if (!ctx || ctx.stage.actionKind !== 'boss_encounter' || !ctx.stage.boss) {
      won = true;
      break;
    }
    const bossState = ctx.progress.activeBoss;
    assert.ok(bossState, 'Boss state should remain active during combat');
    const phaseSpec = ctx.stage.boss.phases[bossState.phase - 1];
    // Drink grog if vitality dips low so test stays deterministic
    const action =
      bossState.playerVitality <= 38 && progression.provisions > 0
        ? 'use_provision'
        : phaseSpec.counterAction;
    const res = executeAdventureBossTurn(progression, action);
    assert.equal(res.ok, true);
    if (res.victory) {
      won = true;
      break;
    }
  }
  assert.equal(won, true, 'Tactical counter-play should defeat the 3-phase boss');
}

test('V23 Content Registry validates all 3 Grand Adventures, NPCs, puzzles, decisions, and 3-phase bosses', () => {
  const report = validateContentRegistry();
  const advErrors = report.issues.filter(
    (i) => i.severity === 'error' && i.table.includes('grandAdventures'),
  );
  assert.equal(advErrors.length, 0, `Unexpected Grand Adventure errors: ${JSON.stringify(advErrors)}`);
  assert.equal(report.valid, true);
  assert.equal(GRAND_ADVENTURE_ORDER.length, 3);
  assert.equal(GRAND_ADVENTURES.crown_of_tides.stages.length, 6);
  assert.equal(GRAND_ADVENTURES.last_fleet.stages.length, 8);
  assert.equal(GRAND_ADVENTURES.hollow_king.stages.length, 9);
});

test('V23 Expedition Preparation distinguishes mandatory vs recommended checks accurately', () => {
  const prog = createInitialProgression();
  // Level 1 can accept Crown of Tides, but NOT Last Fleet (Lv.2) or Hollow King (Lv.3)
  const cotPrep = evaluateAdventurePreparation(prog, 'crown_of_tides');
  assert.equal(cotPrep.canLaunch, true);
  assert.equal(cotPrep.mandatoryMetCount, cotPrep.mandatoryTotalCount);

  const lfPrepLv1 = evaluateAdventurePreparation(prog, 'last_fleet');
  assert.equal(lfPrepLv1.canLaunch, false);
  const blockedAccept = acceptGrandAdventure(prog, 'last_fleet');
  assert.equal(blockedAccept.ok, false);

  const hkPrepLv1 = evaluateAdventurePreparation(prog, 'hollow_king');
  assert.equal(hkPrepLv1.canLaunch, false);

  // Level up + equip diving gear -> all recommended & mandatory checks update live
  prog.level = 3;
  prog.frontier.ownedDivingGear.push('diving_basic');
  const hkPrepLv3 = evaluateAdventurePreparation(prog, 'hollow_king');
  assert.equal(hkPrepLv3.canLaunch, true);
  const divingCheck = hkPrepLv3.checks.find((c) => c.check.category === 'diving');
  assert.equal(divingCheck?.met, true);
});

test('V23 Complete 6-stage playthrough of The Crown of Tides (puzzles, depth check, boss retreat/retry, 4-way ending, anti-duplicate rewards)', () => {
  const prog = createInitialProgression();
  prog.provisions = 6;

  // Accept & enter preparation -> launch
  const accepted = acceptGrandAdventure(prog, 'crown_of_tides', 42);
  assert.equal(accepted.ok, true);
  assert.equal(prog.adventures.adventures.crown_of_tides.status, 'preparation');

  const launched = launchGrandAdventureFromPrep(prog, 'crown_of_tides');
  assert.equal(launched.ok, true);
  assert.equal(prog.adventures.adventures.crown_of_tides.status, 'in_progress');

  // Cannot skip Stage 1 puzzle before talking to Barnaby Goldtooth / arriving!
  const earlyAttempt = submitAdventurePuzzleAttempt(prog, ['first_dynasty_tide_seal']);
  assert.equal(earlyAttempt.solved, false);

  // Stage 1: Talk to Barnaby Goldtooth -> unlocks archaeological puzzle
  const npcRes = onAdventureNpcTalked(prog, 'gold_merchant');
  assert.equal(npcRes.updated, true);
  assert.equal(npcRes.openEncounterModal, true);

  // Wrong deduction rejected with helpful hint
  const wrongPuz = submitAdventurePuzzleAttempt(prog, ['royal_charter']);
  assert.equal(wrongPuz.solved, false);
  // Correct deduction advances to Stage 2
  const solved1 = submitAdventurePuzzleAttempt(prog, ['first_dynasty_tide_seal']);
  assert.equal(solved1.solved, true);
  assert.equal(solved1.stageCompleted, true);
  assert.equal(prog.adventures.adventures.crown_of_tides.currentStageIndex, 1);

  // Stage 2: Sail to Misty Island waypoint & solve azimuth sequence puzzle
  const wp2 = getActiveAdventureWaypoint(prog);
  assert.ok(wp2);
  const arr2 = onAdventureLocationUpdated(prog, wp2.x, wp2.z, 2, false);
  assert.equal(arr2.siteJustReached, true);
  const wrongSeq = submitAdventurePuzzleAttempt(prog, ['misty_spire', 'harbor_south', 'sunken_gardens']);
  assert.equal(wrongSeq.solved, false);
  const solved2 = submitAdventurePuzzleAttempt(prog, ['harbor_south', 'misty_spire', 'sunken_gardens']);
  assert.equal(solved2.solved, true);
  assert.equal(prog.adventures.adventures.crown_of_tides.currentStageIndex, 2);

  // Stage 3: Reach Coral Veil & resolve Rival Expedition decision with faction consequences
  const wp3 = getActiveAdventureWaypoint(prog);
  assert.ok(wp3);
  onAdventureLocationUpdated(prog, wp3.x, wp3.z, 0, false);
  const repBefore = prog.society.reputation.golden_trade;
  const dec3 = resolveAdventureDecision(prog, 'negotiate_truce');
  assert.equal(dec3.ok, true);
  assert.equal(prog.society.reputation.golden_trade, repBefore + 8);
  assert.ok(prog.adventures.storyFlags.includes('cot_rival_negotiated'));

  // Stage 4: Sunken Gardens underwater dive enforces real depth <= -6m & inWater === true
  const wp4 = getActiveAdventureWaypoint(prog);
  assert.ok(wp4);
  const surfaceAttempt = onAdventureLocationUpdated(prog, wp4.x, wp4.z, 0, true);
  assert.equal(surfaceAttempt.stageCompleted, false, 'Surface position must not complete underwater dive stage');
  const shallowAttempt = onAdventureLocationUpdated(prog, wp4.x, wp4.z, -3, true);
  assert.equal(shallowAttempt.stageCompleted, false, 'Depth shallower than -6m must not complete dive stage');
  const deepDive = onAdventureLocationUpdated(prog, wp4.x, wp4.z, -8, true);
  assert.equal(deepDive.stageCompleted, true);
  assert.equal(prog.adventures.adventures.crown_of_tides.status, 'final_encounter');

  // Stage 5: Reach Tidal Guardian vault -> verify safe failure/retreat preserves gold/ships -> retry & win!
  const wp5 = getActiveAdventureWaypoint(prog);
  assert.ok(wp5);
  onAdventureLocationUpdated(prog, wp5.x, wp5.z, 0, false);
  const goldBeforeFail = prog.gold;
  const shipClassBeforeFail = prog.upgrades.shipClass;
  const bossStart = startOrGetAdventureBossEncounter(prog);
  assert.equal(bossStart.ok, true);
  // Simulate player losing boss battle
  prog.adventures.adventures.crown_of_tides.activeBoss!.playerVitality = 5;
  const failTurn = executeAdventureBossTurn(prog, 'strike');
  assert.equal(failTurn.defeated, true);
  assert.equal(prog.adventures.adventures.crown_of_tides.status, 'failed');
  assert.equal(prog.gold, goldBeforeFail, 'Ordinary boss defeat must never deduct player gold');
  assert.equal(prog.upgrades.shipClass, shipClassBeforeFail, 'Ordinary boss defeat must preserve ships');

  // Resume/Retry cleanly and defeat The Tidal Guardian across all 3 phases
  const resumed = resumeGrandAdventure(prog, 'crown_of_tides');
  assert.equal(resumed.ok, true);
  defeatActiveBossTactically(prog);
  assert.equal(prog.adventures.adventures.crown_of_tides.bossDefeated, true);
  assert.equal(prog.adventures.adventures.crown_of_tides.currentStageIndex, 5);

  // Stage 6: Final 4-way Decision (SEAL) completes adventure & grants anti-duplicate rewards
  const abyssRepBefore = prog.society.reputation.abyssal_order;
  const finalChoice = resolveAdventureDecision(prog, 'seal');
  assert.equal(finalChoice.ok, true);
  assert.equal(finalChoice.adventureCompleted, true);
  assert.equal(prog.adventures.adventures.crown_of_tides.status, 'completed');
  assert.equal(prog.adventures.activeAdventureId, null);
  assert.ok(prog.society.reputation.abyssal_order > abyssRepBefore);
  assert.ok(prog.adventures.storyFlags.includes('cot_ending_seal'));
  assert.ok(
    prog.logbook.collectiblesFound.includes(
      GRAND_ADVENTURES.crown_of_tides.rewards.rareCollectibleName,
    ),
  );

  // Anti-duplicate reward claim check
  const goldAfterComplete = prog.gold;
  const dupClaim = grantAdventureCompletionRewardOnce(prog, 'crown_of_tides');
  assert.equal(dupClaim.granted, false);
  assert.equal(prog.gold, goldAfterComplete);

  // Journal recorded full expedition arc
  const kinds = new Set(prog.adventures.journal.map((j) => j.kind));
  assert.ok(kinds.has('started'));
  assert.ok(kinds.has('clue'));
  assert.ok(kinds.has('decision'));
  assert.ok(kinds.has('boss'));
  assert.ok(kinds.has('reward'));
  assert.ok(kinds.has('completed'));
});

test('V23 Complete 8-stage playthrough of The Last Fleet & 9-stage playthrough of The Hollow King', () => {
  const prog = createInitialProgression();
  prog.level = 4;
  prog.provisions = 6;
  prog.cannonballs = 40;

  // --- THE LAST FLEET (8 stages) ---
  assert.equal(acceptGrandAdventure(prog, 'last_fleet', 17).ok, true);
  assert.equal(launchGrandAdventureFromPrep(prog, 'last_fleet').ok, true);
  // S1: Talk to Captain Vance
  assert.equal(onAdventureNpcTalked(prog, 'harbor_master').updated, true);
  // S2: Reach Forgotten Fortress shoals
  const lfWp2 = getActiveAdventureWaypoint(prog)!;
  assert.equal(onAdventureLocationUpdated(prog, lfWp2.x, lfWp2.z, 0, false).stageCompleted, true);
  // S3: Whispering Cove fog lantern sequence puzzle
  const lfWp3 = getActiveAdventureWaypoint(prog)!;
  onAdventureLocationUpdated(prog, lfWp3.x, lfWp3.z, 0, false);
  assert.equal(
    submitAdventurePuzzleAttempt(prog, ['amber_bow', 'emerald_mast', 'stern_bell']).solved,
    true,
  );
  // S4: Sink 1 ghost ship / warship
  assert.equal(onAdventureCombatProgress(prog, 'ghost_ship', 1).stageCompleted, true);
  // S5: Great Naval Ambush (2 warships)
  const amb1 = onAdventureCombatProgress(prog, 'warship', 1);
  assert.equal(amb1.stageCompleted, false);
  const amb2 = onAdventureCombatProgress(prog, 'warship', 1);
  assert.equal(amb2.stageCompleted, true);
  // S6: Reach NW storm flagship waters
  const lfWp6 = getActiveAdventureWaypoint(prog)!;
  assert.equal(onAdventureLocationUpdated(prog, lfWp6.x, lfWp6.z, 0, false).stageCompleted, true);
  // S7: Reach Ghost Admiral arena & win 3-phase naval boss battle
  const lfWp7 = getActiveAdventureWaypoint(prog)!;
  onAdventureLocationUpdated(prog, lfWp7.x, lfWp7.z, 0, false);
  defeatActiveBossTactically(prog);
  // S8: Final Historical Record choice
  const lfEnd = resolveAdventureDecision(prog, 'publish_openly');
  assert.equal(lfEnd.adventureCompleted, true);
  assert.equal(prog.adventures.adventures.last_fleet.status, 'completed');

  // --- THE HOLLOW KING (9 stages) ---
  assert.equal(acceptGrandAdventure(prog, 'hollow_king', 99).ok, true);
  assert.equal(launchGrandAdventureFromPrep(prog, 'hollow_king').ok, true);
  // S1: Talk to Vespera of the Deep
  assert.equal(onAdventureNpcTalked(prog, 'mysterious_stranger').updated, true);
  // S2: Talk to Master Shipwright
  assert.equal(onAdventureNpcTalked(prog, 'shipwright').updated, true);
  // S3: Blackwater Trench dive (-8m+)
  const hkWp3 = getActiveAdventureWaypoint(prog)!;
  assert.equal(onAdventureLocationUpdated(prog, hkWp3.x, hkWp3.z, -5, true).stageCompleted, false);
  assert.equal(onAdventureLocationUpdated(prog, hkWp3.x, hkWp3.z, -9, true).stageCompleted, true);
  // S4: Leviathan Graveyard dive (-6m+)
  const hkWp4 = getActiveAdventureWaypoint(prog)!;
  assert.equal(onAdventureLocationUpdated(prog, hkWp4.x, hkWp4.z, -7, true).stageCompleted, true);
  // S5: Relic recovery + optional variation discovery bonus (claimed once)
  const goldBeforeBonus = prog.gold;
  const relRes = onAdventureSalvageOrRelic(prog, 'underwater_relic');
  assert.equal(relRes.stageCompleted, true);
  assert.ok(relRes.optionalBonusMessage);
  assert.equal(prog.adventures.adventures.hollow_king.optionalDiscoveryClaimed, true);
  assert.ok(prog.gold > goldBeforeBonus);
  // Second salvage must NOT re-grant optional discovery bonus
  const relRes2 = onAdventureSalvageOrRelic(prog, 'shipwreck');
  assert.equal(relRes2.optionalBonusMessage, undefined);
  // S6: Reach Drowned Cathedral Outer Gate
  const hkWp6 = getActiveAdventureWaypoint(prog)!;
  assert.equal(onAdventureLocationUpdated(prog, hkWp6.x, hkWp6.z, 0, false).stageCompleted, true);
  // S7: Buried Royal Chamber conduit sequence puzzle
  const hkWp7 = getActiveAdventureWaypoint(prog)!;
  onAdventureLocationUpdated(prog, hkWp7.x, hkWp7.z, 0, false);
  assert.equal(
    submitAdventurePuzzleAttempt(prog, ['tide_conduit', 'star_conduit', 'heart_conduit']).solved,
    true,
  );
  // S8: Hollow King's Sentinel 3-phase boss
  const hkWp8 = getActiveAdventureWaypoint(prog)!;
  onAdventureLocationUpdated(prog, hkWp8.x, hkWp8.z, 0, false);
  defeatActiveBossTactically(prog);
  // S9: Truth of the Hollow King choice
  const hkEnd = resolveAdventureDecision(prog, 'honor_legacy');
  assert.equal(hkEnd.adventureCompleted, true);
  assert.equal(prog.adventures.adventures.hollow_king.status, 'completed');
  assert.ok(prog.adventures.storyFlags.includes('hk_covenant_honored'));

  const hudSum = buildAdventureHudSummary(prog, 0, 0);
  assert.equal(hudSum.completedCount, 2);
});

test('V23 Deterministic seeded variation, pause/resume/abandon safety, and V1-V22 save migration', () => {
  // Deterministic seed always picks the exact same variation
  assert.equal(
    pickAdventureVariation('crown_of_tides', 123).id,
    pickAdventureVariation('crown_of_tides', 123).id,
  );

  const prog = createInitialProgression();
  prog.gold = 555;
  acceptGrandAdventure(prog, 'crown_of_tides', 77);
  launchGrandAdventureFromPrep(prog, 'crown_of_tides');

  // Pause & resume cleanly
  assert.equal(pauseGrandAdventure(prog).ok, true);
  assert.equal(prog.adventures.activeAdventureId, null);
  assert.equal(prog.adventures.pausedAdventureId, 'crown_of_tides');
  assert.equal(resumeGrandAdventure(prog, 'crown_of_tides').ok, true);
  assert.equal(prog.adventures.activeAdventureId, 'crown_of_tides');

  // Mid-adventure save & reload roundtrip
  const savedJson = JSON.stringify({
    version: 3,
    savedAt: Date.now(),
    progression: prog,
    shipPos: { x: 20, z: 30, heading: 0.5, hull: 100 },
  });
  const reloaded = parseSaveData(savedJson);
  assert.ok(reloaded);
  assert.equal(reloaded.progression.adventures.activeAdventureId, 'crown_of_tides');
  assert.equal(reloaded.progression.adventures.adventures.crown_of_tides.seed, 77);
  assert.equal(reloaded.progression.adventures.adventures.crown_of_tides.status, 'in_progress');

  // Abandoning preserves gold & ships safely
  const abRes = abandonGrandAdventure(reloaded.progression, 'crown_of_tides');
  assert.equal(abRes.ok, true);
  assert.equal(reloaded.progression.gold, 555);
  assert.equal(reloaded.progression.adventures.adventures.crown_of_tides.status, 'abandoned');
  assert.equal(reloaded.progression.adventures.adventures.crown_of_tides.timesAbandoned, 1);

  // Legacy V1-V22 save (no `adventures` field at all) migrates cleanly without losing gold or quests
  const legacySave = JSON.stringify({
    version: 2,
    savedAt: Date.now() - 86400_000,
    progression: {
      gold: 880,
      xp: 420,
      level: 3,
      upgrades: { shipClass: 'brigantine', ownedShipClasses: ['sloop', 'brigantine'] },
    },
    shipPos: { x: 16.5, z: 31.5, heading: 0.72, hull: 120 },
  });
  const migrated = parseSaveData(legacySave);
  assert.ok(migrated);
  assert.equal(migrated.progression.gold, 880);
  assert.equal(migrated.progression.upgrades.shipClass, 'brigantine');
  assert.equal(migrated.progression.adventures.activeAdventureId, null);
  assert.equal(migrated.progression.adventures.adventures.crown_of_tides.status, 'available');
});

test('V23 Community Grand Adventure Guild Voyages & version metadata synchronization', () => {
  const voyageTypes = new Set(GUILD_VOYAGE_TEMPLATES.map((t) => t.type));
  assert.ok(voyageTypes.has('guild_crown_expedition'));
  assert.ok(voyageTypes.has('guild_ghost_fleet_hunt'));
  assert.ok(['1.23.0-playtest', '1.24.0-playtest', '1.25.0-playtest'].includes(GAME_VERSION_INFO.version));
  assert.ok(['V23', 'V24', 'V25'].includes(GAME_VERSION_INFO.milestone));
  assert.equal(CHANGELOG_ENTRIES[0].version, GAME_VERSION_INFO.version);
  const v23Entry = CHANGELOG_ENTRIES.find((c) => c.version === '1.23.0-playtest');
  assert.ok(v23Entry);
  assert.equal(v23Entry.codename, 'The Great Adventures');
});
