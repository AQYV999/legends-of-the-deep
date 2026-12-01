import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialProgression } from './constants';
import { createInitialShipState, parseSaveData, serializeSaveData } from './simulation';
import {
  acceptBountyContract,
  adjustFactionReputation,
  adjustNotoriety,
  applyShipSunkCargoLoss,
  assignCrewRole,
  awardCrewXp,
  BOUNTY_CONTRACTS,
  buyTradeGood,
  canTradeAtPort,
  collectCrewUpkeep,
  completeBountyContract,
  computeTradeRoutes,
  dismissCrewMember,
  evaluateSocietyAchievements,
  FACTION_ORDER,
  FACTIONS,
  getCrewBonuses,
  getMaxCrewSlots,
  getNotorietyRank,
  getPortGoodQuote,
  getReputationTier,
  getShipCargoCapacity,
  getUsedCargoUnits,
  payOffCrownPardon,
  PORT_ORDER,
  recruitCrewMember,
  rollNextWorldSocietyEvent,
  sellTradeGood,
  setCaptainName,
  shouldSpawnRoyalNavyHunter,
  tickPortMarkets,
  TRADE_GOOD_ORDER,
  TRADE_GOODS,
  upgradeCrewSkill,
} from './society';

test('V5 Factions: 4 factions, 7 reputation tiers, cosmetic unlocks, and hostile port refusal', () => {
  const prog = createInitialProgression();
  assert.equal(FACTION_ORDER.length, 4);
  assert.equal(getReputationTier(-95), 'Hated');
  assert.equal(getReputationTier(-45), 'Hostile');
  assert.equal(getReputationTier(0), 'Neutral');
  assert.equal(getReputationTier(25), 'Friendly');
  assert.equal(getReputationTier(50), 'Trusted');
  assert.equal(getReputationTier(75), 'Honored');
  assert.equal(getReputationTier(95), 'Legendary Ally');

  // Unlocking Trusted cosmetic for Free Sailors
  const repUp = adjustFactionReputation(prog, 'free_sailors', 40, 'Smuggling run');
  assert.equal(repUp.newTier, 'Trusted');
  assert.equal(repUp.unlockedCosmetic, FACTIONS.free_sailors.unlockedCosmeticId);
  assert.ok(prog.upgrades.ownedIds.includes('flag_free_sailors'));

  // Hostile/Hated refusal at Royal Navy port
  adjustFactionReputation(prog, 'royal_navy', -80, 'Attacked patrols');
  assert.equal(getReputationTier(prog.society.reputation.royal_navy), 'Hated');
  const access = canTradeAtPort(prog.society, 'forgotten_fortress');
  assert.equal(access.allowed, false);
  const blockedBuy = buyTradeGood(prog, 'forgotten_fortress', 'weapons', 1);
  assert.equal(blockedBuy.ok, false);
});

test('V5/V6/V11 Economy: 16 goods, 9 ports, bounded pricing, same-port anti-arbitrage, and strict transaction validation', () => {
  const prog = createInitialProgression();
  prog.gold = 600;
  assert.equal(TRADE_GOOD_ORDER.length, 16);
  assert.equal(PORT_ORDER.length, 9);

  // Verify bounded quotes and same-port sellPrice < buyPrice across all ports & goods
  for (const portId of PORT_ORDER) {
    for (const goodId of TRADE_GOOD_ORDER) {
      const q = getPortGoodQuote(prog.society, portId, goodId);
      const spec = TRADE_GOODS[goodId];
      assert.ok(q.buyPrice >= spec.minPrice && q.buyPrice <= spec.maxPrice);
      assert.ok(q.sellPrice < q.buyPrice, `Expected sellPrice < buyPrice at ${portId} for ${goodId}`);
    }
  }

  // Edge cases: invalid quantities (0, negative, NaN)
  assert.equal(buyTradeGood(prog, 'tortuga', 'rum', 0).ok, false);
  assert.equal(buyTradeGood(prog, 'tortuga', 'rum', -3).ok, false);
  assert.equal(buyTradeGood(prog, 'tortuga', 'rum', Number.NaN).ok, false);

  // Selling unowned goods fails cleanly
  assert.equal(sellTradeGood(prog, 'tortuga', 'rum', 1).ok, false);

  // Overbuying port stock or cargo hold capacity fails cleanly
  const cap = getShipCargoCapacity(prog);
  assert.equal(buyTradeGood(prog, 'tortuga', 'rum', cap + 10).ok, false);

  // Insufficient gold fails without mutating gold or stock
  prog.gold = 5;
  const stockBefore = prog.society.portMarkets.tortuga.stock.rum;
  assert.equal(buyTradeGood(prog, 'tortuga', 'rum', 1).ok, false);
  assert.equal(prog.gold, 5);
  assert.equal(prog.society.portMarkets.tortuga.stock.rum, stockBefore);

  // Valid cross-port profitable trade route: Buy Tortuga surplus Rum -> Sell at Golden Cove (high demand)
  prog.gold = 500;
  const buyRes = buyTradeGood(prog, 'tortuga', 'rum', 4);
  assert.equal(buyRes.ok, true);
  assert.equal(getUsedCargoUnits(prog.society), 4);
  assert.equal(prog.society.portMarkets.tortuga.stock.rum, stockBefore - 4);

  const sellRes = sellTradeGood(prog, 'skull_island', 'rum', 4);
  assert.equal(sellRes.ok, true);
  assert.ok(sellRes.profit > 0, 'Expected profitable margin selling Tortuga rum at Golden Cove');
  assert.equal(getUsedCargoUnits(prog.society), 0);
  assert.equal(prog.society.profile.tradeDealsCompleted, 1);
  assert.ok(prog.society.discoveredRoutes.length >= 1);

  // Periodic market tick decays pressure & restores stock
  tickPortMarkets(prog.society);
  assert.ok(prog.society.portMarkets.tortuga.stock.rum >= stockBefore - 4);
});

test('V5 Economy Risk & Trade Routes: 50% cargo loss on sink and route profitability ranking', () => {
  const prog = createInitialProgression();
  prog.gold = 1000;
  buyTradeGood(prog, 'tortuga', 'rum', 6);
  const loss = applyShipSunkCargoLoss(prog.society);
  assert.equal(loss.unitsLost, 3);
  assert.equal(getUsedCargoUnits(prog.society), 3);

  const routes = computeTradeRoutes(prog.society);
  assert.ok(routes.length > 0);
  for (let i = 1; i < routes.length; i++) {
    assert.ok(routes[i - 1].profitPerUnit >= routes[i].profitPerUnit);
  }
});

test('V5 Notoriety, Wanted Poster, Royal Pardon, and NPC Bounty Contracts', () => {
  const prog = createInitialProgression();
  prog.gold = 1200;

  assert.equal(getNotorietyRank(0), 'Unknown Sailor');
  assert.equal(getNotorietyRank(20), 'Suspicious Pirate');
  assert.equal(getNotorietyRank(40), 'Wanted Outlaw');
  assert.equal(getNotorietyRank(60), 'Notorious Captain');
  assert.equal(getNotorietyRank(80), 'Infamous Raider');
  assert.equal(getNotorietyRank(95), 'Legendary Enemy of the Crown');

  const nRes = adjustNotoriety(prog.society, 50, 'Attacked Golden Nautilus Merchant');
  assert.equal(nRes.newRank, 'Wanted Outlaw');
  assert.ok(nRes.newBounty >= 450);
  assert.equal(shouldSpawnRoyalNavyHunter(prog.society), true);
  assert.ok(prog.society.knownCrimes.includes('Attacked Golden Nautilus Merchant'));

  // Accept & complete an NPC bounty contract
  const target = BOUNTY_CONTRACTS[0];
  const acc = acceptBountyContract(prog.society, target.id);
  assert.equal(acc.ok, true);
  assert.equal(prog.society.activeBountyId, target.id);

  const goldBefore = prog.gold;
  const done = completeBountyContract(prog, target.id);
  assert.equal(done.ok, true);
  assert.equal(prog.gold, goldBefore + target.rewardGold);
  assert.equal(prog.society.activeBountyId, null);
  assert.equal(prog.society.profile.bountiesCompleted, 1);

  // Pay off Crown Pardon
  const pardon = payOffCrownPardon(prog);
  assert.equal(pardon.ok, true);
  assert.ok(prog.society.notoriety < 50);
});

test('V5 Crew Management: berth caps, recruiting, role switching, training, XP promotion, bonuses, and capped upkeep', () => {
  const prog = createInitialProgression();
  prog.gold = 1200;
  assert.equal(getMaxCrewSlots('sloop'), 2);
  assert.equal(getMaxCrewSlots('brigantine'), 3);
  assert.equal(getMaxCrewSlots('galleon'), 4);

  // Recruit 2 crew members into Sloop (cap 2)
  const r1 = recruitCrewMember(prog, 'crew_tomas_gale');
  const r2 = recruitCrewMember(prog, 'crew_brenna_flint');
  const r3 = recruitCrewMember(prog, 'crew_ollie_oak');
  assert.equal(r1.ok, true);
  assert.equal(r2.ok, true);
  assert.equal(r3.ok, false, 'Sloop should cap active crew at 2 berths');

  const bonuses = getCrewBonuses(prog.society.crew);
  assert.ok(bonuses.speedPct > 0);
  assert.ok(bonuses.reloadPct > 0);

  // Reassign role & verify live bonus change
  const roleRes = assignCrewRole(prog.society, 'crew_tomas_gale', 'mercenary');
  assert.equal(roleRes.ok, true);
  assert.equal(getCrewBonuses(prog.society.crew).mercenaryActive, true);

  // Train skill + XP promotion
  const trainRes = upgradeCrewSkill(prog, 'crew_tomas_gale');
  assert.equal(trainRes.ok, true);
  const promos = awardCrewXp(prog.society.crew, 300);
  assert.ok(promos.length >= 1);

  // Upkeep deduction is safely capped at <= 25% of payout and never goes negative
  const goldBeforeUpkeep = prog.gold;
  const upkeep = collectCrewUpkeep(prog, 40);
  assert.ok(upkeep.wagesPaid <= 10);
  assert.equal(prog.gold, goldBeforeUpkeep - upkeep.wagesPaid);

  // Dismiss returns member to tavern pool
  const dis = dismissCrewMember(prog.society, 'crew_tomas_gale');
  assert.equal(dis.ok, true);
  assert.equal(prog.society.crew.length, 1);
  assert.ok(prog.society.recruitPool.some((c) => c.id === 'crew_tomas_gale'));
});

test('V5 World Events, Captain Profile, Achievements, and V1 -> V5 Save Migration', () => {
  const prog = createInitialProgression();
  const nextEv = rollNextWorldSocietyEvent(2, prog.society.activeWorldEvent?.kind);
  assert.notEqual(nextEv.kind, prog.society.activeWorldEvent?.kind);

  const rename = setCaptainName(prog.society, '  Captain Sterling Vance  ');
  assert.equal(rename.ok, true);
  assert.equal(prog.society.profile.captainName, 'Captain Sterling Vance');

  prog.stats.treasuresFound = 5;
  prog.society.profile.tradeDealsCompleted = 3;
  const achs = evaluateSocietyAchievements(prog);
  assert.ok(achs.includes('the_treasure_seeker'));
  assert.ok(achs.includes('the_merchant_captain'));

  // Serialize V6 save (version 3) and restore cleanly
  const shipState = { ...createInitialShipState(prog.upgrades), x: 12, z: 34, heading: 0.5, hull: 120 };
  const rawV3 = serializeSaveData(prog, shipState);
  const loadedV3 = parseSaveData(rawV3);
  assert.ok(loadedV3);
  assert.equal(loadedV3.version, 3);
  assert.equal(loadedV3.progression.society.profile.captainName, 'Captain Sterling Vance');

  // Legacy V1 save (without society object) migrates cleanly without crashing or losing gold
  const legacyRaw = JSON.stringify({
    version: 1,
    savedAt: Date.now(),
    progression: {
      gold: 420,
      xp: 300,
      level: 2,
      rankTitle: 'Deckhand',
    },
    shipPos: { x: 5, z: 10, heading: 0, hull: 100 },
  });
  const migrated = parseSaveData(legacyRaw);
  assert.ok(migrated);
  assert.equal(migrated.progression.gold, 420);
  assert.equal(migrated.progression.society.reputation.free_sailors, 10);
  assert.equal(migrated.progression.society.portMarkets.tortuga.portId, 'tortuga');
});
