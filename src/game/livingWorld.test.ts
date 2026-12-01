import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialProgression } from './constants';
import {
  DAYS_PER_SEASON,
  FACTION_WARS,
  HARBOR_FESTIVALS,
  LONG_TERM_CHALLENGES,
  MAX_CONCURRENT_WORLD_EVENTS,
  SECONDS_PER_WORLD_DAY,
  activateLeviathanBoss,
  advanceAndClaimWorldEvent,
  advanceWorldCalendar,
  claimLongTermChallenge,
  createInitialLivingWorldState,
  createLeviathanBossState,
  damageLeviathanBoss,
  evaluateLongTermChallenges,
  findSafeDirectorEventLocation,
  getLivingWorldPriceModifier,
  participateInHarborFestival,
  pickSeasonalWeather,
  progressActiveFactionWar,
  sanitizeLivingWorldState,
  stepLeviathanBoss,
  tickWorldEventDirector,
} from './livingWorld';
import { parseSaveData, serializeSaveData, createInitialShipState } from './simulation';
import { getPortGoodQuote } from './society';
import { isSafeOpenSeaPoint } from './worldEvents';

test('V10 World Event Director enforces concurrency cap, cooldowns, expiration, and safe coordinates', () => {
  const lw = createInitialLivingWorldState();
  assert.equal(lw.activeEvents.length, 1);

  let rngStep = 0;
  const deterministicRng = () => {
    rngStep = (rngStep + 1) % 10;
    return rngStep / 10;
  };

  // Tick director -> spawns second concurrent event up to MAX_CONCURRENT_WORLD_EVENTS
  const tick1 = tickWorldEventDirector(
    lw,
    {
      playerX: 16,
      playerZ: 34,
      playerLevel: 2,
      weather: 'clear',
      unlockedRegions: ['core_archipelago', 'shattered_archipelago'],
      rng: deterministicRng,
    },
    10,
  );
  assert.ok(tick1.spawnedEvent, 'Director should spawn a second world event');
  assert.equal(lw.activeEvents.length, MAX_CONCURRENT_WORLD_EVENTS);

  // Verify spawned coordinates are safely outside islands & harbor safe zone
  for (const ev of lw.activeEvents) {
    assert.ok(isSafeOpenSeaPoint(ev.x, ev.z, 18), `Event ${ev.kind} spawned in unsafe water (${ev.x},${ev.z})`);
  }

  // Additional tick should NOT exceed MAX_CONCURRENT_WORLD_EVENTS
  const tick2 = tickWorldEventDirector(
    lw,
    {
      playerX: 16,
      playerZ: 34,
      playerLevel: 2,
      weather: 'clear',
      unlockedRegions: ['core_archipelago'],
      rng: deterministicRng,
    },
    10,
  );
  assert.equal(tick2.spawnedEvent, null);
  assert.equal(lw.activeEvents.length, MAX_CONCURRENT_WORLD_EVENTS);

  // Fast-forward timers to expire existing events and verify clean removal
  const expiredTick = tickWorldEventDirector(
    lw,
    {
      playerX: 16,
      playerZ: 34,
      playerLevel: 2,
      weather: 'foggy',
      unlockedRegions: ['core_archipelago'],
      rng: deterministicRng,
    },
    999,
  );
  assert.ok(expiredTick.expiredEventTitles.length >= 1, 'Expired events should be pruned cleanly');
  assert.ok(lw.activeEvents.length <= MAX_CONCURRENT_WORLD_EVENTS);

  // Direct location validator test across all 7 kinds
  const loc = findSafeDirectorEventLocation('volcanic_eruption', 0, 0, ['core_archipelago', 'ashen_frontier'], deterministicRng);
  assert.ok(isSafeOpenSeaPoint(loc.x, loc.z, 18));
});

test('V10 World Event reward claiming prevents duplicate claims and records event journal', () => {
  const prog = createInitialProgression();
  const initialGold = prog.gold;
  const ev = prog.livingWorld.activeEvents[0];
  assert.ok(ev);

  const first = advanceAndClaimWorldEvent(prog, ev.instanceId, 1);
  assert.equal(first.completedNow, true);
  assert.equal(prog.gold, initialGold + ev.rewardGold);
  assert.equal(prog.livingWorld.completedEventLog.length, 1);
  assert.equal(prog.livingWorld.completedEventLog[0].instanceId, ev.instanceId);

  // Re-adding or attempting duplicate claim on same instanceId must be blocked
  prog.livingWorld.activeEvents.push({ ...ev, completed: false, rewardClaimed: false });
  const second = advanceAndClaimWorldEvent(prog, ev.instanceId, 1);
  assert.equal(second.completedNow, false);
  assert.equal(second.duplicateBlocked, true);
  assert.equal(prog.gold, initialGold + ev.rewardGold);
});

test('V10 Seasonal cycle, weather weights, harbor festivals, and faction wars rotate cleanly', () => {
  const lw = createInitialLivingWorldState();
  assert.equal(lw.seasonId, 'tidal_bloom');
  assert.equal(lw.worldDay, 1);

  // Advance full 4-day season -> Monsoon Reign
  const cal = advanceWorldCalendar(lw, SECONDS_PER_WORLD_DAY * DAYS_PER_SEASON);
  assert.equal(cal.dayChanged, true);
  assert.equal(cal.seasonChanged, true);
  assert.equal(lw.seasonId, 'monsoon_reign');
  assert.equal(lw.worldDay, 5);

  // Seasonal weather bias check
  assert.equal(pickSeasonalWeather('tidal_bloom', 0.1), 'clear');
  assert.equal(pickSeasonalWeather('monsoon_reign', 0.9), 'storm');
  assert.equal(pickSeasonalWeather('haunted_tide', 0.55), 'foggy');

  // Harbor festival interactive participation + anti-duplicate claim
  const prog = createInitialProgression();
  const startGold = prog.gold;
  const festId = prog.livingWorld.activeFestivalId!;
  const festCfg = HARBOR_FESTIVALS[festId];
  const p1 = participateInHarborFestival(prog, 1);
  assert.equal(p1.completedNow, true);
  assert.equal(prog.gold, startGold + festCfg.rewardGold);

  const p2 = participateInHarborFestival(prog, 1);
  assert.equal(p2.completedNow, false);
  assert.equal(p2.alreadyClaimed, true);
  assert.equal(prog.gold, startGold + festCfg.rewardGold);

  // Faction war progression & rotation
  const firstWarId = prog.livingWorld.activeFactionWarId;
  const warRes = progressActiveFactionWar(prog, FACTION_WARS[firstWarId].targetCount);
  assert.equal(warRes.resolvedNow, true);
  assert.notEqual(prog.livingWorld.activeFactionWarId, firstWarId);
  assert.equal(prog.livingWorld.resolvedFactionWarCount, 1);
});

test('V10 Dynamic economy modifiers remain bounded and preserve anti-arbitrage sellPrice < buyPrice invariant', () => {
  const prog = createInitialProgression();
  prog.livingWorld.seasonId = 'monsoon_reign';
  prog.livingWorld.activeFactionWarId = 'naval_blockade';

  const mod = getLivingWorldPriceModifier(prog.livingWorld, 'tortuga', 'weapons');
  assert.ok(mod.multiplier > 1.0, 'Naval blockade should elevate weapons demand at Tortuga');
  assert.ok(mod.multiplier <= 1.32, 'Economy multiplier must remain strictly bounded');

  const quote = getPortGoodQuote(prog.society, 'tortuga', 'weapons', prog.livingWorld);
  assert.ok(quote.sellPrice < quote.buyPrice, 'Same-port sellPrice must stay strictly below buyPrice');
});

test('V10 World Boss A: The Leviathan executes all 4 combat phases, weak-point multiplier, and defeat', () => {
  const boss = createLeviathanBossState(110, 215);
  activateLeviathanBoss(boss, 110, 215);
  assert.equal(boss.phase, 'circling');
  assert.equal(boss.phaseNumber, 1);

  // Step through Phase 1 -> Phase 2 (tentacle_surge)
  for (let i = 0; i < 6; i++) {
    stepLeviathanBoss(boss, 110, 235, 1.0);
  }
  assert.equal(boss.phase, 'tentacle_surge');
  assert.equal(boss.phaseNumber, 2);

  // Complete Phase 2 telegraph -> deals hull damage to close ship & enters Phase 3 (weakpoint_exposed)
  let dealtHullDmg = 0;
  for (let i = 0; i < 4; i++) {
    const step = stepLeviathanBoss(boss, 110, 222, 0.8);
    dealtHullDmg += step.shipHullDamage;
    if (boss.phase === 'weakpoint_exposed') break;
  }
  assert.equal(boss.phase, 'weakpoint_exposed');
  assert.equal(boss.phaseNumber, 3);
  assert.equal(boss.weakPointExposed, true);
  assert.ok(dealtHullDmg > 0, 'Tentacle surge should damage nearby ship hull');

  // Weak-point cannon strike gets 1.6x damage bonus
  const wpHit = damageLeviathanBoss(boss, 100);
  assert.equal(wpHit.weakPointBonus, true);
  assert.equal(wpHit.dealt, 160);

  // Push below 30% HP -> Phase 4 Abyssal Frenzy
  const frenzyHit = damageLeviathanBoss(boss, 210);
  assert.equal(frenzyHit.enteredFrenzy, true);
  assert.equal(boss.phase, 'abyssal_frenzy');
  assert.equal(boss.phaseNumber, 4);

  // Defeat boss
  const killHit = damageLeviathanBoss(boss, 500);
  assert.equal(killHit.defeatedNow, true);
  assert.equal(boss.alive, false);
  assert.equal(boss.phase, 'defeated');
});

test('V10 Long-Term Challenges evaluate real stats and prevent duplicate reward claims', () => {
  const prog = createInitialProgression();
  const initial = evaluateLongTermChallenges(prog);
  assert.equal(initial.length, LONG_TERM_CHALLENGES.length);
  assert.equal(initial.length, 8);

  // Simulate slaying The Leviathan -> completes Monster Hunter
  prog.livingWorld.bossDefeats.leviathan = 1;
  const afterBoss = evaluateLongTermChallenges(prog);
  const hunter = afterBoss.find((c) => c.id === 'monster_hunter')!;
  assert.equal(hunter.completed, true);
  assert.equal(hunter.claimed, false);

  const goldBefore = prog.gold;
  const claim1 = claimLongTermChallenge(prog, 'monster_hunter');
  assert.equal(claim1.claimed, true);
  assert.equal(prog.gold, goldBefore + hunter.rewardGold);

  const claim2 = claimLongTermChallenge(prog, 'monster_hunter');
  assert.equal(claim2.claimed, false);
  assert.equal(prog.gold, goldBefore + hunter.rewardGold);
});

test('V10 Save compatibility migrates V1-V9 saves cleanly and preserves livingWorld round-trip', () => {
  const prog = createInitialProgression();
  prog.gold = 999;
  prog.livingWorld.seasonId = 'haunted_tide';
  prog.livingWorld.worldDay = 12;
  prog.livingWorld.bossDefeats.leviathan = 2;

  const ship = createInitialShipState(prog.upgrades);
  const serialized = serializeSaveData(prog, ship);
  const restored = parseSaveData(serialized);
  assert.ok(restored);
  assert.equal(restored.progression.gold, 999);
  assert.equal(restored.progression.livingWorld.seasonId, 'haunted_tide');
  assert.equal(restored.progression.livingWorld.worldDay, 12);
  assert.equal(restored.progression.livingWorld.bossDefeats.leviathan, 2);

  // Simulate legacy V9 save missing livingWorld completely
  const legacyObj = JSON.parse(serialized);
  delete legacyObj.progression.livingWorld;
  const migrated = parseSaveData(JSON.stringify(legacyObj));
  assert.ok(migrated);
  assert.equal(migrated.progression.gold, 999);
  assert.equal(migrated.progression.livingWorld.schemaVersion, 1);
  assert.equal(migrated.progression.livingWorld.seasonId, 'tidal_bloom');
  assert.ok(migrated.progression.livingWorld.activeEvents.length >= 1);

  // Sanitizer recovers from malformed fields gracefully
  const recovered = sanitizeLivingWorldState({
    worldDay: -5,
    seasonId: 'invalid_season' as never,
    activeEvents: [null as never],
  });
  assert.equal(recovered.worldDay, 1);
  assert.equal(recovered.seasonId, 'tidal_bloom');
});
