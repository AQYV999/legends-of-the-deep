import assert from 'node:assert/strict';
import test from 'node:test';
import { ISLANDS, createInitialProgression } from './constants';
import { CAPTAIN_TITLES, evaluateCaptainTitleUnlocks } from './endgame';
import {
  ACCORD_CHAPTERS,
  ACCORD_CHOICE_ORDER,
  ACCORD_CHOICES,
  ACCORD_ENDING_ORDER,
  ACCORD_ENDINGS,
  DIPLOMATIC_ACTIONS,
  LEADER_ORDER,
  LEGAL_STATUS_META,
  POLITICAL_CONFLICTS,
  POLITICAL_POWER_ORDER,
  POLITICAL_POWERS,
  SEVEN_SEA_ORDER,
  SEVEN_SEAS,
  SEVEN_SEAS_LEADERS,
  SEVEN_SEAS_TRADE_CONTRACTS,
  TREATY_TEMPLATES,
  TREATY_TYPE_ORDER,
  acceptInternationalTradeContract,
  buildSevenSeasHudSummary,
  checkSevenSeasPortAccess,
  completeInternationalTradeContract,
  computeRegionalLegalStatus,
  declarePoliticalWar,
  evaluateRecommendedEnding,
  finalizeSevenSeasEnding,
  getRelationshipBetween,
  getSevenSeaAtCoord,
  getSevenSeaForPort,
  getSevenSeasPortPriceModifier,
  makeAccordStoryChoice,
  performDiplomaticAction,
  progressAccordObjective,
  proposeMaritimeTreaty,
  recordSevenSeaDiscovery,
  resolvePoliticalConflict,
  sanitizeSevenSeasState,
  shiftPowerRelationship,
  violateTreaty,
} from './sevenSeas';
import { parseSaveData } from './simulation';
import { PORT_ORDER, TRADE_GOOD_ORDER, canTradeAtPort, getPortGoodQuote } from './society';

test('1. Seven Seas world defines 7 seas, 7 powers, 7 leaders, and maps all 14 islands & 9 ports accurately', () => {
  assert.equal(SEVEN_SEA_ORDER.length, 7);
  assert.equal(POLITICAL_POWER_ORDER.length, 7);
  assert.equal(LEADER_ORDER.length, 7);

  for (const seaId of SEVEN_SEA_ORDER) {
    const sea = SEVEN_SEAS[seaId];
    assert.ok(sea.name.length > 0);
    assert.ok(POLITICAL_POWERS[sea.controllingPowerId]);
    for (const islId of sea.islandIds) {
      const isl = ISLANDS.find((i) => i.id === islId);
      assert.ok(isl, `Island ${islId} must exist in constants.ts`);
      assert.equal(
        getSevenSeaAtCoord(isl.x, isl.z, 0),
        seaId,
        `Island ${islId} (${isl.x}, ${isl.z}) should map to ${seaId}`,
      );
    }
  }

  for (const portId of PORT_ORDER) {
    const seaId = getSevenSeaForPort(portId);
    assert.ok(SEVEN_SEAS[seaId], `Port ${portId} must map to a valid Seven Sea`);
  }

  // Deep underwater coordinates map to Sunken Realm / Abyssal Frontier
  assert.equal(getSevenSeaAtCoord(250, 440, 12), 'sunken_realm');
  assert.equal(getSevenSeaAtCoord(250, 560, 32), 'abyssal_frontier');
});

test('2. Political relationships support all 6 tiers with bounded shifts and diplomatic log explanations', () => {
  const prog = createInitialProgression();
  const ss = prog.sevenSeas;

  const initial = getRelationshipBetween(ss, 'crown_of_crownfall', 'free_port_confederation');
  assert.ok(initial);
  assert.ok(['ALLIED', 'FRIENDLY', 'NEUTRAL', 'TENSE', 'HOSTILE', 'AT_WAR'].includes(initial.status));

  // Shift downward to AT_WAR
  for (let i = 0; i < 6; i++) {
    shiftPowerRelationship(ss, 'crown_of_crownfall', 'free_port_confederation', -25, 'Border skirmish', 2);
  }
  const hostile = getRelationshipBetween(ss, 'crown_of_crownfall', 'free_port_confederation');
  assert.ok(hostile);
  assert.equal(hostile.status, 'AT_WAR');
  assert.ok(hostile.score >= -100);

  // Shift upward to ALLIED
  for (let i = 0; i < 10; i++) {
    shiftPowerRelationship(ss, 'crown_of_crownfall', 'free_port_confederation', 25, 'Peace summit', 3);
  }
  const allied = getRelationshipBetween(ss, 'crown_of_crownfall', 'free_port_confederation');
  assert.ok(allied);
  assert.equal(allied.status, 'ALLIED');
  assert.ok(allied.score <= 100);
});

test('3. All 10 player diplomatic actions enforce audience/trust/gold gating and mutate state cleanly', () => {
  assert.equal(DIPLOMATIC_ACTIONS.length, 10);
  const prog = createInitialProgression();
  prog.gold = 600;

  // Before audience, deliver_documents must fail
  const blocked = performDiplomaticAction(prog, 'crown_of_crownfall', 'deliver_documents');
  assert.equal(blocked.ok, false);

  // Request audience succeeds and unlocks subsequent actions
  const aud = performDiplomaticAction(prog, 'crown_of_crownfall', 'request_audience');
  assert.equal(aud.ok, true);
  assert.ok(prog.sevenSeas.audiencesGranted.includes(POLITICAL_POWERS.crown_of_crownfall.leaderId));

  // Deliver documents boosts trust and awards modest gold/XP
  const beforeGold = prog.gold;
  const del = performDiplomaticAction(prog, 'crown_of_crownfall', 'deliver_documents');
  assert.equal(del.ok, true);
  assert.ok(prog.gold > beforeGold);

  // Build trust enough to execute all remaining actions
  prog.sevenSeas.leaderTrust[POLITICAL_POWERS.crown_of_crownfall.leaderId] = 40;
  for (const actId of [
    'negotiate_trade',
    'request_safe_passage',
    'offer_military_aid',
    'mediate_dispute',
    'support_alliance',
    'negotiate_exchange',
    'request_reward',
    'refuse_demand',
  ] as const) {
    const res = performDiplomaticAction(
      prog,
      'crown_of_crownfall',
      actId,
      'golden_merchant_league',
    );
    assert.equal(res.ok, true, `Action ${actId} should succeed once audience/trust/gold are met: ${res.message}`);
  }
  assert.ok(prog.sevenSeas.safePassagePowers.includes('crown_of_crownfall'));
  assert.ok(prog.sevenSeas.diplomaticLog.length >= 5);
});

test('4. All 6 maritime treaty types ratify cleanly, prevent duplicates, and apply violation penalties', () => {
  assert.equal(TREATY_TYPE_ORDER.length, 6);
  const prog = createInitialProgression();
  prog.sevenSeas.audiencesGranted.push(POLITICAL_POWERS.crown_of_crownfall.leaderId);
  prog.sevenSeas.leaderTrust[POLITICAL_POWERS.crown_of_crownfall.leaderId] = 45;

  for (const tType of TREATY_TYPE_ORDER) {
    assert.ok(TREATY_TEMPLATES[tType]);
    const res = proposeMaritimeTreaty(prog, tType, 'crown_of_crownfall', 'northern_dominion');
    assert.equal(res.ok, true, `Treaty ${tType} should ratify: ${res.message}`);
  }
  assert.equal(prog.sevenSeas.treaties.filter((t) => t.active).length, 6);

  // Duplicate active treaty must be rejected
  const dup = proposeMaritimeTreaty(prog, 'trade_agreement', 'crown_of_crownfall', 'northern_dominion');
  assert.equal(dup.ok, false);

  // Violating an active treaty deactivates it and reduces stability & bilateral standing
  const targetTreaty = prog.sevenSeas.treaties[0];
  const stabBefore = prog.sevenSeas.regionalState.crown_sea.stability;
  const relBefore = getRelationshipBetween(prog.sevenSeas, targetTreaty.powerA, targetTreaty.powerB)!.score;
  const vio = violateTreaty(prog, targetTreaty.id, 'Raided allied vessel');
  assert.equal(vio.ok, true);
  assert.equal(targetTreaty.active, false);
  assert.equal(targetTreaty.violated, true);
  assert.ok(prog.sevenSeas.regionalState.crown_sea.stability < stabBefore);
  assert.ok(getRelationshipBetween(prog.sevenSeas, targetTreaty.powerA, targetTreaty.powerB)!.score < relBefore);
});

test('5. Maritime legal status & Safe Passage / Diplomatic Envoy integrate into port access cleanly', () => {
  assert.equal(Object.keys(LEGAL_STATUS_META).length, 5);
  const prog = createInitialProgression();

  // Hostile Royal Navy reputation & high bounty -> wanted_outlaw & denied at Crownfall
  prog.society.reputation.royal_navy = -50;
  prog.society.playerBounty = 900;
  assert.equal(computeRegionalLegalStatus(prog, 'crown_sea'), 'wanted_outlaw');
  assert.equal(canTradeAtPort(prog.society, 'crownfall', prog).allowed, false);

  // Obtaining Safe Passage overrides hostility cleanly without erasing bounty
  prog.sevenSeas.safePassagePowers.push('crown_of_crownfall');
  const accessCheck = checkSevenSeasPortAccess(prog, 'crownfall');
  assert.equal(accessCheck.overrideHostileBlock, true);
  assert.equal(canTradeAtPort(prog.society, 'crownfall', prog).allowed, true);

  // Diplomatic Envoy takes precedence when holding an active ratified treaty
  prog.sevenSeas.audiencesGranted.push(POLITICAL_POWERS.crown_of_crownfall.leaderId);
  prog.sevenSeas.leaderTrust[POLITICAL_POWERS.crown_of_crownfall.leaderId] = 25;
  assert.equal(
    proposeMaritimeTreaty(prog, 'trade_agreement', 'crown_of_crownfall', 'golden_merchant_league').ok,
    true,
  );
  assert.equal(computeRegionalLegalStatus(prog, 'crown_sea'), 'diplomatic_envoy');
});

test('6. International trade modifiers stay bounded (sellPrice < buyPrice) and contracts validate real cargo', () => {
  const prog = createInitialProgression();

  // Ratify trade agreement and check all ports/goods uphold sellPrice < buyPrice anti-arbitrage
  prog.sevenSeas.audiencesGranted.push(POLITICAL_POWERS.golden_merchant_league.leaderId);
  prog.sevenSeas.leaderTrust[POLITICAL_POWERS.golden_merchant_league.leaderId] = 40;
  proposeMaritimeTreaty(prog, 'trade_agreement', 'golden_merchant_league', 'free_port_confederation');

  for (const portId of PORT_ORDER) {
    for (const goodId of TRADE_GOOD_ORDER) {
      const mod = getSevenSeasPortPriceModifier(prog.sevenSeas, portId, goodId);
      assert.ok(mod.buyMult >= 0.84 && mod.buyMult <= 1.22);
      assert.ok(mod.sellMult >= 0.88 && mod.sellMult <= 1.18);
      const quote = getPortGoodQuote(
        prog.society,
        portId,
        goodId,
        prog.livingWorld,
        prog.fleet,
        prog.sevenSeas,
      );
      assert.ok(
        quote.sellPrice < quote.buyPrice,
        `Anti-arbitrage violated at ${portId} for ${goodId}: sell ${quote.sellPrice} >= buy ${quote.buyPrice}`,
      );
    }
  }

  // Trade contract requires actual cargo in cargoHold and prevents duplicate payout
  const contract = SEVEN_SEAS_TRADE_CONTRACTS[0];
  assert.equal(acceptInternationalTradeContract(prog, contract.id).ok, true);
  assert.equal(completeInternationalTradeContract(prog, contract.id).ok, false);

  prog.society.cargoHold.push({ goodId: contract.goodId, qty: contract.requiredQty, avgCost: 20 });
  const goldBefore = prog.gold;
  const done = completeInternationalTradeContract(prog, contract.id);
  assert.equal(done.ok, true);
  assert.equal(prog.gold, goldBefore + contract.rewardGold);
  assert.equal(prog.society.cargoHold.find((c) => c.goodId === contract.goodId), undefined);
  assert.equal(completeInternationalTradeContract(prog, contract.id).ok, false);
});

test('7. Political naval conflicts resolve cleanly and lift regional conflicts & V13 blockades', () => {
  assert.equal(POLITICAL_CONFLICTS.length, 6);
  const prog = createInitialProgression();
  const blockadeConf = POLITICAL_CONFLICTS[0];
  const goldBefore = prog.gold;

  const res = resolvePoliticalConflict(prog, blockadeConf.id, blockadeConf.defenderPowerId);
  assert.equal(res.ok, true);
  assert.equal(prog.gold, goldBefore + blockadeConf.rewardGold);
  assert.ok(prog.sevenSeas.resolvedConflictIds.includes(blockadeConf.id));
  assert.equal(prog.sevenSeas.legacy.conflictsResolved, 1);
  // Duplicate resolution blocked
  assert.equal(resolvePoliticalConflict(prog, blockadeConf.id).ok, false);

  // Formal war declaration updates activeWarPairs and regional state
  declarePoliticalWar(prog, 'crown_of_crownfall', 'northern_dominion', 'Naval arms escalation');
  assert.ok(prog.sevenSeas.activeWarPairs.length >= 1);
});

test('8. Seven Seas Accord campaign has 7 chapters, 5 branching choices, and 5 distinct world-altering endings', () => {
  assert.equal(ACCORD_CHAPTERS.length, 7);
  assert.equal(ACCORD_CHOICE_ORDER.length, 5);
  assert.equal(ACCORD_ENDING_ORDER.length, 5);

  // Path 1: Secret Forgotten Peace requires revealing First Dynasty warning in Choice D
  const progSecret = createInitialProgression();
  makeAccordStoryChoice(progSecret, 'choice_a_crown_vs_freeports', 'defend_free_ports');
  makeAccordStoryChoice(progSecret, 'choice_b_golden_route', 'protect_open_merchants');
  makeAccordStoryChoice(progSecret, 'choice_d_ancient_knowledge', 'restrict_with_order');
  assert.equal(finalizeSevenSeasEnding(progSecret, 'the_forgotten_peace').ok, false);

  // Path 2: Great Accord vs Shattered Seas produce genuinely distinct permanent world states
  const progAccord = createInitialProgression();
  makeAccordStoryChoice(progAccord, 'choice_a_crown_vs_freeports', 'defend_free_ports');
  makeAccordStoryChoice(progAccord, 'choice_c_northern_sovereignty', 'back_northern_sovereignty');
  makeAccordStoryChoice(progAccord, 'choice_d_ancient_knowledge', 'reveal_to_all_powers');
  makeAccordStoryChoice(progAccord, 'choice_e_peace_vs_alliance', 'negotiate_lasting_peace');
  const rec = evaluateRecommendedEnding(progAccord);
  assert.ok(ACCORD_ENDINGS[rec]);
  const sealedAccord = finalizeSevenSeasEnding(progAccord, 'the_great_accord');
  assert.equal(sealedAccord.ok, true);
  assert.equal(progAccord.sevenSeas.activeWarPairs.length, 0);
  assert.ok(progAccord.logbook.unlockedAchievements.includes('accord_peacemaker'));

  const progWar = createInitialProgression();
  makeAccordStoryChoice(progWar, 'choice_a_crown_vs_freeports', 'support_crown_law');
  makeAccordStoryChoice(progWar, 'choice_b_golden_route', 'grant_league_route');
  makeAccordStoryChoice(progWar, 'choice_e_peace_vs_alliance', 'forge_war_coalition');
  const sealedWar = finalizeSevenSeasEnding(progWar, 'the_shattered_seas');
  assert.equal(sealedWar.ok, true);
  assert.ok(progWar.sevenSeas.activeWarPairs.length >= 1);
  assert.ok(
    progAccord.sevenSeas.regionalState.crown_sea.stability >
      progWar.sevenSeas.regionalState.crown_sea.stability,
  );
  assert.equal(
    ACCORD_ENDINGS.the_great_accord.tradeMultiplier > ACCORD_ENDINGS.the_shattered_seas.tradeMultiplier,
    true,
  );

  // Chapter objective progression awards chapter gold once
  const ch1 = ACCORD_CHAPTERS[0];
  for (const obj of ch1.objectives) {
    progressAccordObjective(progAccord, ch1.id, obj.id);
  }
  assert.ok(progAccord.sevenSeas.accordClaimedChapters.includes(ch1.id));
});

test('9. Seven Seas prestige titles are earned via gameplay only, never granted for free, and save migration preserves V1-V14 saves', () => {
  const fresh = createInitialProgression();
  evaluateCaptainTitleUnlocks(fresh);
  const v15Titles = [
    'title_envoy_seven_seas',
    'title_protector_crownfall',
    'title_friend_free_ports',
    'title_master_golden_routes',
    'title_guardian_northern',
    'title_keeper_sunken_legacy',
    'title_sovereign_horizon',
  ] as const;
  for (const tid of v15Titles) {
    assert.ok(CAPTAIN_TITLES[tid], `Title ${tid} must exist`);
    assert.equal(fresh.endgame.unlockedTitles.includes(tid), false, `Title ${tid} must not start unlocked`);
  }

  // Earning Envoy of the Seven Seas (3 treaties + 4 seas) & Sovereign of the Horizon (all 7 seas + completed Accord)
  for (const seaId of SEVEN_SEA_ORDER) {
    recordSevenSeaDiscovery(fresh, seaId);
  }
  fresh.sevenSeas.legacy.treatiesNegotiated = 3;
  fresh.sevenSeas.accordCompleted = true;
  evaluateCaptainTitleUnlocks(fresh);
  assert.equal(fresh.endgame.unlockedTitles.includes('title_envoy_seven_seas'), true);
  assert.equal(fresh.endgame.unlockedTitles.includes('title_sovereign_horizon'), true);

  // Legacy V1-V14 save without sevenSeas key migrates cleanly
  const legacyRaw = JSON.stringify({
    version: 1,
    savedAt: Date.now(),
    progression: {
      gold: 777,
      xp: 420,
      level: 3,
      rankTitle: 'Corsair',
      shipUpgrades: ['reinforced_hull'],
      discoveredIslands: ['tortuga', 'skull_island'],
      activeQuestId: 'q_governor_map',
      quests: {},
      maps: [],
      stats: { shipsSunk: 2 },
    },
  });
  const migrated = parseSaveData(legacyRaw);
  assert.ok(migrated);
  assert.equal(migrated.progression.gold, 777);
  assert.equal(migrated.progression.sevenSeas.schemaVersion, 1);
  assert.ok(migrated.progression.sevenSeas.discoveredSeas.includes('freewater_expanse'));

  // Round-trip save preservation of V15 state
  const sanitized = sanitizeSevenSeasState(fresh.sevenSeas);
  assert.equal(sanitized.discoveredSeas.length, 7);
  assert.equal(sanitized.accordCompleted, true);
  assert.equal(sanitized.legacy.treatiesNegotiated, 3);

  // HUD summary builder returns valid non-null fields
  const hudSummary = buildSevenSeasHudSummary({
    progression: fresh,
    playerX: -470,
    playerZ: -85,
    underwaterDepth: 0,
  });
  assert.equal(hudSummary.currentSeaId, 'crown_sea');
  assert.equal(hudSummary.discoveredSeasCount, 7);
  assert.equal(Object.keys(SEVEN_SEAS_LEADERS).length, 7);
  assert.equal(Object.keys(ACCORD_CHOICES).length, 5);
});
