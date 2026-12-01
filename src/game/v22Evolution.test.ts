import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialProgression,
  HARBOR_NPCS,
  QUESTS,
  RANK_LEVELS,
  SETTLEMENT_NPC_QUEST_MAP,
  SHIP_UPGRADES,
} from './constants';
import { validateContentRegistry } from './contentRegistry';
import { SHIP_CLASS_SPECS } from './navalCombat';
import {
  collectTreasure,
  createInitialShipState,
  getUpgradeStats,
  parseSaveData,
  serializeSaveData,
} from './simulation';
import {
  computeTradeRoutes,
  getBestSellPortForGood,
  getPortGoodQuote,
  PORT_ORDER,
} from './society';
import {
  advanceNewHorizonObjective,
  claimNewHorizonReward,
  getNewHorizonsSummary,
  NEW_HORIZONS_CATALOG,
  NEW_HORIZONS_ORDER,
  startNewHorizonActivity,
} from './newHorizons';
import { buildCaptainRecommendations } from './endgame';
import { resolveExperimentVariant } from './featureFlags';
import { GAME_VERSION_INFO, CHANGELOG_ENTRIES } from './version';
import { PlaytestReportStore } from '../../server/reportStore';

test('V22 Content Registry validates all Settlement NPC quest links & New Horizons activities', () => {
  const result = validateContentRegistry();
  assert.equal(
    result.valid,
    true,
    `Registry issues: ${result.issues.map((i) => `${i.table}/${i.itemId}: ${i.message}`).join('; ')}`,
  );

  const npcIds = new Set<string>(HARBOR_NPCS.map((n) => n.id));
  const questIds = new Set<string>(QUESTS.map((q) => q.id));

  assert.ok(Object.keys(SETTLEMENT_NPC_QUEST_MAP).length >= 7);
  for (const [npcId, mappedQuestIds] of Object.entries(SETTLEMENT_NPC_QUEST_MAP)) {
    assert.ok(npcIds.has(npcId), `Settlement NPC ${npcId} missing from HARBOR_NPCS`);
    assert.ok(mappedQuestIds.length > 0, `Settlement NPC ${npcId} has no mapped quests`);
    for (const qId of mappedQuestIds) {
      assert.ok(questIds.has(qId), `Mapped quest ${qId} for ${npcId} missing from QUESTS`);
    }
  }
});

test('V22 collectTreasure respects ship class and equipment storage bonuses', () => {
  const prog = createInitialProgression();
  const baseStats = getUpgradeStats(prog.upgrades, prog);
  assert.ok(baseStats.maxStorage >= 4);

  // Switch to Brigantine (+3 storageBonus) so progression-aware maxStorage exceeds upgrade-only maxStorage
  prog.upgrades.shipClass = 'brigantine';
  prog.upgrades.ownedShipClasses.push('brigantine');
  const upgradedStats = getUpgradeStats(prog.upgrades, prog);
  assert.ok(
    upgradedStats.maxStorage > baseStats.maxStorage,
    'Upgraded ship class should raise treasure hold capacity',
  );

  // Fill to base sloop capacity, then collect one more chest -> must succeed using progression-aware maxStorage
  for (let i = 0; i < baseStats.maxStorage; i += 1) {
    const fill = collectTreasure(prog, 'gold_chest', `v22_chest_${i}`);
    assert.equal(fill.added, true);
  }
  const extra = collectTreasure(prog, 'gold_chest', 'v22_chest_extra');
  assert.equal(extra.added, true);
  assert.equal(prog.treasures.length, baseStats.maxStorage + 1);
});

test('V22 Trade Routes and Best Sell Port match live Port Market modifiers', () => {
  const prog = createInitialProgression();
  const livingWorld = prog.livingWorld;
  const fleet = prog.fleet;
  const sevenSeas = prog.sevenSeas;

  // Trigger a live blockade on tortuga so sell prices shift dynamically
  fleet.blockades.push({
    id: 'blk_test_tortuga',
    portId: 'tortuga',
    zoneId: 'core_straits',
    enforcingFaction: 'royal_navy',
    active: true,
    label: 'Royal Blockade of Tortuga',
    x: 0,
    z: 0,
    shipsRequired: 3,
    shipsDefeated: 0,
    priceSurchargePct: 22,
    timesBroken: 0,
  });

  const routes = computeTradeRoutes(prog.society, livingWorld, fleet, sevenSeas);
  assert.ok(routes.length > 0);
  for (const r of routes.slice(0, 5)) {
    const buyQ = getPortGoodQuote(prog.society, r.originPortId, r.goodId, livingWorld, fleet, sevenSeas);
    const sellQ = getPortGoodQuote(prog.society, r.destPortId, r.goodId, livingWorld, fleet, sevenSeas);
    assert.equal(r.buyPrice, buyQ.buyPrice);
    assert.equal(r.estimatedSellPrice, sellQ.sellPrice);
    assert.equal(r.profitPerUnit, sellQ.sellPrice - buyQ.buyPrice);
  }

  // Verify getBestSellPortForGood returns the maximum live sell price across all ports
  const best = getBestSellPortForGood(
    prog.society,
    'rum',
    'palm_haven',
    livingWorld,
    fleet,
    sevenSeas,
  );
  assert.ok(best !== null);
  for (const portId of PORT_ORDER) {
    if (portId === 'palm_haven') continue;
    const q = getPortGoodQuote(prog.society, portId, 'rum', livingWorld, fleet, sevenSeas);
    assert.ok(best.sellPrice >= q.sellPrice, 'Best sell port must have highest live sell price');
  }
});

test('V22 Progression balance: Rank levels 1-9 monotonic, ship class ordering, Astral Weave Sails', () => {
  assert.equal(RANK_LEVELS.length, 9);
  for (let i = 1; i < RANK_LEVELS.length; i += 1) {
    assert.ok(
      RANK_LEVELS[i].minXp > RANK_LEVELS[i - 1].minXp,
      `Rank ${RANK_LEVELS[i].level} XP threshold must increase strictly`,
    );
  }
  // Preserve Level 6 threshold (2300 XP) for existing save/test stability
  assert.equal(RANK_LEVELS[5].level, 6);
  assert.equal(RANK_LEVELS[5].minXp, 2300);
  assert.equal(RANK_LEVELS[8].level, 9);
  assert.equal(RANK_LEVELS[8].title, 'Eternal Legend');

  // Ship class level ordering fixed: Galleon Lv.3 -> Iron Tide & Meridian Lv.4
  assert.equal(SHIP_CLASS_SPECS.galleon.minLevel, 3);
  assert.equal(SHIP_CLASS_SPECS.iron_tide.minLevel, 4);
  assert.equal(SHIP_CLASS_SPECS.meridian.minLevel, 4);

  // Astral Weave Sails outperforms Sovereign Sails
  const sovereign = SHIP_UPGRADES.find((u) => u.id === 'sails_sovereign')!;
  const astral = SHIP_UPGRADES.find((u) => u.id === 'sail_astral_weave')!;
  assert.ok(sovereign && astral);
  assert.ok(
    (astral.sailBonus ?? 0) > (sovereign.sailBonus ?? 0),
    'Astral Weave Sails must outperform Sovereign Sails',
  );
});

test('V22 New Horizons: start, level-gating, multi-step progression, anti-duplicate claim, and V1-V21 save migration', () => {
  const prog = createInitialProgression();
  const ship = createInitialShipState(prog.upgrades);
  assert.equal(NEW_HORIZONS_ORDER.length, 6);

  // Level-gated activity cannot be started at Lv.1
  const blocked = startNewHorizonActivity(prog, 'horizon_hunters_mark');
  assert.equal(blocked.ok, false);

  // Level 1 activity starts cleanly
  const started = startNewHorizonActivity(prog, 'horizon_lost_cargo');
  assert.equal(started.ok, true);
  assert.equal(prog.endgame.newHorizons.activeHorizonId, 'horizon_lost_cargo');

  // Cannot claim before objectives complete
  const earlyClaim = claimNewHorizonReward(prog, 'horizon_lost_cargo');
  assert.equal(earlyClaim.claimed, false);

  // Advance step 1 & step 2
  const step1 = advanceNewHorizonObjective(prog, 'horizon_lost_cargo', 'recover_salvage', 1);
  assert.equal(step1.progressedNow, true);
  assert.equal(step1.completedNow, false);

  const step2 = advanceNewHorizonObjective(prog, 'horizon_lost_cargo', 'settle_cargo', 1);
  assert.equal(step2.progressedNow, true);
  assert.equal(step2.completedNow, true);

  const summaryBefore = getNewHorizonsSummary(prog.endgame.newHorizons);
  assert.equal(summaryBefore.completedCount, 1);
  assert.equal(summaryBefore.claimableCount, 1);

  const goldBefore = prog.gold;
  const xpBefore = prog.xp;
  const spec = NEW_HORIZONS_CATALOG.horizon_lost_cargo;
  const claim1 = claimNewHorizonReward(prog, 'horizon_lost_cargo');
  assert.equal(claim1.claimed, true);
  assert.equal(prog.gold, goldBefore + spec.rewardGold);
  assert.equal(prog.xp, xpBefore + spec.rewardXp);

  // Duplicate claim is rejected cleanly
  const claim2 = claimNewHorizonReward(prog, 'horizon_lost_cargo');
  assert.equal(claim2.claimed, false);
  assert.equal(prog.gold, goldBefore + spec.rewardGold);

  // Simulate legacy V21 save payload lacking `endgame.newHorizons`
  const serialized = JSON.parse(serializeSaveData(prog, ship));
  delete serialized.progression.endgame.newHorizons;
  serialized.progression.endgame.lastSavedAtVersion = 21;
  const migrated = parseSaveData(JSON.stringify(serialized));
  assert.ok(migrated !== null);
  assert.equal(migrated.progression.gold, prog.gold);
  assert.ok(migrated.progression.endgame.newHorizons);
  assert.equal(
    Object.keys(migrated.progression.endgame.newHorizons.activities).length,
    NEW_HORIZONS_ORDER.length,
  );
});

test('V22 Adaptive Captain Recommendations & Restore Dismissed', () => {
  const prog = createInitialProgression();
  prog.gold = 900; // Can afford ship class / upgrades
  const recs = buildCaptainRecommendations(prog, 'core_archipelago');
  assert.ok(recs.length > 0);
  const firstId = recs[0].id;

  prog.endgame.dismissedRecommendationIds.push(firstId);
  const afterDismiss = buildCaptainRecommendations(prog, 'core_archipelago');
  assert.equal(
    afterDismiss.some((r) => r.id === firstId),
    false,
    'Dismissed recommendation should be hidden',
  );

  prog.endgame.dismissedRecommendationIds = [];
  const afterRestore = buildCaptainRecommendations(prog, 'core_archipelago');
  assert.equal(
    afterRestore.some((r) => r.id === firstId),
    true,
    'Restoring dismissed recommendations should bring back hidden cards',
  );
});

test('V22 Controlled Experiment Registry defaults safely to control for public users', () => {
  assert.equal(
    resolveExperimentVariant('market_profit_highlight', {
      overrides: { market_profit_highlight: 'variant_a' },
      isDeveloperMode: false,
    }),
    'control',
  );
  assert.equal(
    resolveExperimentVariant('market_profit_highlight', {
      overrides: { market_profit_highlight: 'variant_a' },
      isDeveloperMode: true,
    }),
    'variant_a',
  );
});

test('V22 Feedback Response Lifecycle: planned/declined statuses & sanitized public change explanations', () => {
  const store = new PlaytestReportStore({ persistToDisk: false });
  const { issue } = store.addBugReport({
    title: 'Port market profit indicator request',
    category: 'gameplay',
    severity: 'medium',
    description: 'Hard to tell which port pays the highest price for spices.',
    reproductionSteps: 'Open Society [N] -> Port Market.',
    expectedResult: 'Show best destination port.',
    actualResult: 'Only shows local price.',
    version: GAME_VERSION_INFO.version,
    location: 'Tortuga Harbor',
    region: 'Core Archipelago',
    controlMode: 'ship',
    viewport: '1440x900',
    graphicsPreset: 'high',
    hasScreenshot: false,
  });
  assert.ok(issue.issueId.startsWith('iss_'));

  // Before publishing, public change explanations list is empty
  assert.equal(store.getPublicChangeExplanations().length, 0);

  // Operator marks issue planned with public change note and publicVisible = true
  const updated = store.updateIssueForAdmin(issue.issueId, {
    status: 'planned',
    publicVisible: true,
    publicChangeNote: 'Added Best Sell Port and Est. Profit indicators directly inside Port Market in V22.',
  });
  assert.ok(updated !== null);
  assert.equal(updated.status, 'planned');

  const publicList = store.getPublicChangeExplanations();
  assert.equal(publicList.length, 1);
  assert.equal(publicList[0].id, issue.issueId);
  assert.equal(publicList[0].status, 'planned');
  assert.ok(publicList[0].explanation.includes('Best Sell Port'));
  // Ensure zero private/diagnostic fields leak into public change explanations
  assert.equal('reproductionSteps' in publicList[0], false);
  assert.equal('viewport' in publicList[0], false);

  // Declined status works cleanly and does not count as an open issue
  store.updateIssueForAdmin(issue.issueId, {
    status: 'declined',
    publicChangeNote: 'Kept manual sailing routes to preserve exploration immersion.',
  });
  assert.equal(store.getCounts().openIssuesCount, 0);
  assert.equal(store.getPublicChangeExplanations()[0].status, 'declined');
});

test('V22 version metadata & structured changelog are synchronized', () => {
  assert.ok(['1.22.0-playtest', '1.23.0-playtest', '1.24.0-playtest', '1.25.0-playtest'].includes(GAME_VERSION_INFO.version));
  assert.ok(['V22', 'V23', 'V24', 'V25'].includes(GAME_VERSION_INFO.milestone));
  assert.equal(CHANGELOG_ENTRIES[0].version, GAME_VERSION_INFO.version);
  const v22Entry = CHANGELOG_ENTRIES.find((c) => c.version === '1.22.0-playtest');
  assert.ok(v22Entry);
  assert.ok((v22Entry.newFeatures?.length ?? 0) >= 3);
  assert.ok((v22Entry.bugFixes?.length ?? 0) >= 5);
});
