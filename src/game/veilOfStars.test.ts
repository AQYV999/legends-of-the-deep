import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createInitialProgression, ISLANDS } from './constants';
import { validateContentRegistry } from './contentRegistry';
import { evaluateCaptainTitleUnlocks } from './endgame';
import {
  REGISTERED_EXPANSION_PACKS,
  VEIL_OF_STARS_EXPANSION_PACK,
  validateExpansionPack,
} from './expansionPack';
import { getRegionAtCoord, WORLD_REGIONS } from './frontier';
import { getShipEquipmentBonuses } from './meridian';
import { getTerrainHeightAt, parseSaveData } from './simulation';
import {
  CONSTELLATION_ORDER,
  VEIL_ACTIVITY_SITES,
  VEIL_CAMPAIGN_CHAPTERS,
  VEIL_CONSTELLATIONS,
  VEIL_ISLAND_IDS,
  VEIL_OF_STARS_CENTER,
  buildVeilHudSummary,
  chooseVeilEnding,
  claimVeilSoloChallenge,
  completeVeilActivity,
  computeBearingDeltaDeg,
  computeMoonPhase,
  computeTideState,
  computeVeilCurrentVector,
  computeWorldBearingDeg,
  discoverHiddenVeilIsland,
  resolveVeilEncounter,
  rotateObservatoryDial,
  rotateStarfallPillar,
  sanitizeVeilState,
  talkToVeilCharacter,
  trackConstellation,
} from './veilOfStars';

describe('V19 The Expanding Ocean — The Veil of Stars', () => {
  it('registers Veil of Stars as a valid modular ContentExpansionPack and passes global ContentRegistry validation', () => {
    const packIssues = validateExpansionPack(VEIL_OF_STARS_EXPANSION_PACK);
    assert.equal(packIssues.length, 0, packIssues.map((i) => i.message).join('; '));
    assert.ok(REGISTERED_EXPANSION_PACKS.some((p) => p.packId === 'exp_v19_veil_of_stars'));

    const registryCheck = validateContentRegistry();
    assert.equal(registryCheck.valid, true, registryCheck.issues.map((i) => i.message).join('; '));
    assert.ok(registryCheck.checkedCounts.expansionPacks >= 1);

    assert.ok(WORLD_REGIONS.veil_of_stars);
    assert.equal(getRegionAtCoord(VEIL_OF_STARS_CENTER.x, VEIL_OF_STARS_CENTER.z), 'veil_of_stars');
    assert.equal(getRegionAtCoord(740, 540), 'veil_of_stars');
    assert.equal(getRegionAtCoord(1120, 920), 'veil_of_stars');

    for (const islId of VEIL_ISLAND_IDS) {
      const isl = ISLANDS.find((i) => i.id === islId);
      assert.ok(isl, `Missing Veil island ${islId} in ISLANDS`);
      assert.ok(
        getTerrainHeightAt(isl.x, isl.z).height > 1.0,
        `Veil island ${islId} must rise above sea level`,
      );
    }
  });

  it('computes deterministic celestial bearings, 8-day moon phases, and predictable semi-diurnal tides', () => {
    // North (+Z) is 0°, East (+X) is 90°, South (-Z) is 180°, West (-X) is 270°
    assert.equal(Math.round(computeWorldBearingDeg(0, 0, 0, 100)), 0);
    assert.equal(Math.round(computeWorldBearingDeg(0, 0, 100, 0)), 90);
    assert.equal(Math.round(computeWorldBearingDeg(0, 0, 0, -100)), 180);
    assert.equal(Math.round(computeWorldBearingDeg(0, 0, -100, 0)), 270);

    // Shortest signed turn delta across 350° -> 10° should be +20° starboard
    assert.equal(Math.round(computeBearingDeltaDeg(350, 10)), 20);
    assert.equal(Math.round(computeBearingDeltaDeg(10, 350)), -20);

    // 8-day lunar cycle produces distinct moon phases
    const phases = new Set<string>();
    for (let day = 1; day <= 8; day++) {
      const m = computeMoonPhase(day, 22);
      phases.add(m.phaseId);
      assert.ok(m.illumination >= 0 && m.illumination <= 1);
    }
    assert.equal(phases.size, 8);

    // Predictable semi-diurnal tide windows
    const lowTide = computeTideState(3.0, 5);
    assert.equal(lowTide.lowTidePassagesOpen, true);
    assert.equal(lowTide.highTideChannelsOpen, false);
    assert.ok(lowTide.waterOffsetMeters < 0);

    const highTide = computeTideState(9.0, 5);
    assert.equal(highTide.highTideChannelsOpen, true);
    assert.equal(highTide.lowTidePassagesOpen, false);
    assert.ok(highTide.waterOffsetMeters > 0);
  });

  it('enforces real Low Tide and High Tide gating on Moonwake Island tidal sites', () => {
    const prog = createInitialProgression();
    const highTide = computeTideState(9.0, 5);
    const lowTide = computeTideState(3.0, 5);

    // Low-Tide Sea Cave must reject entry at High Tide
    const blockedLow = completeVeilActivity(prog, 'act_moonwake_tidal_cave', highTide);
    assert.equal(blockedLow.ok, false);
    assert.equal(blockedLow.blockedByTide, true);

    // And succeed at Low Tide
    const okLow = completeVeilActivity(prog, 'act_moonwake_tidal_cave', lowTide);
    assert.equal(okLow.ok, true);
    assert.ok(okLow.goldAwarded > 0);
    assert.ok(prog.veilOfStars.exploredTidalCaveIds.includes('act_moonwake_tidal_cave'));

    // High-Tide Submerged Reef Archway must reject entry at Low Tide and succeed at High Tide
    const blockedHigh = completeVeilActivity(prog, 'act_moonwake_underwater_arch', lowTide);
    assert.equal(blockedHigh.ok, false);
    assert.equal(blockedHigh.blockedByTide, true);

    const okHigh = completeVeilActivity(prog, 'act_moonwake_underwater_arch', highTide);
    assert.equal(okHigh.ok, true);
    assert.ok(okHigh.goldAwarded > 0);
  });

  it('supports hidden island discovery with anti-duplicate rewards and Starfall/Observatory puzzles', () => {
    const prog = createInitialProgression();
    const startGold = prog.gold;

    const first = discoverHiddenVeilIsland(prog, 'starfall_atoll', 'celestial_navigation');
    assert.equal(first.discovered, true);
    assert.ok(first.goldAwarded > 0);
    assert.equal(prog.gold, startGold + first.goldAwarded);

    // Second discovery call must be idempotent and grant 0 duplicate gold
    const second = discoverHiddenVeilIsland(prog, 'starfall_atoll', 'ocean_landmark');
    assert.equal(second.discovered, false);
    assert.equal(second.goldAwarded, 0);
    assert.equal(prog.gold, startGold + first.goldAwarded);

    // Solve Starfall 3-pillar puzzle: target [1, 3, 2]
    rotateStarfallPillar(prog, 0); // 1
    rotateStarfallPillar(prog, 1); // 1
    rotateStarfallPillar(prog, 1); // 2
    rotateStarfallPillar(prog, 1); // 3
    rotateStarfallPillar(prog, 2); // 1
    const starfallSolved = rotateStarfallPillar(prog, 2); // 2 -> solved!
    assert.equal(starfallSolved.solvedNow, true);
    assert.equal(prog.veilOfStars.starfallPuzzle.solved, true);

    // Solve Astral Observatory 3-dial mechanism: target [2, 0, 3]
    rotateObservatoryDial(prog, 0); // 1
    rotateObservatoryDial(prog, 0); // 2
    rotateObservatoryDial(prog, 2); // 1
    rotateObservatoryDial(prog, 2); // 2
    const orrerySolved = rotateObservatoryDial(prog, 2); // 3 -> solved!
    assert.equal(orrerySolved.solvedNow, true);
    assert.equal(prog.veilOfStars.observatoryMechanism.solved, true);
    assert.ok(prog.veilOfStars.discoveredConstellations.includes('last_light'));
  });

  it('completes all 6 chapters of The Cartographers Last Light campaign, unlocks V19 gear & titles, and records final ending choice', () => {
    const prog = createInitialProgression();
    const lowTide = computeTideState(3.0, 5);
    const highTide = computeTideState(9.0, 5);

    // Ch 1: Meet Elias, recover wreckage fragment, lock Navigator's Crown
    talkToVeilCharacter(prog, 'elias_northwind');
    completeVeilActivity(prog, 'act_chart_tortuga_wreck', lowTide);
    const trackRes = trackConstellation(prog, 'navigators_crown');
    assert.equal(trackRes.ok, true);
    assert.ok(prog.veilOfStars.completedChapters.includes(1));

    // Verify V19 equipment bonuses activate
    const eq = getShipEquipmentBonuses(prog);
    assert.equal(eq.hasAstralCompass, true);
    assert.equal(eq.hasStarChartTable, true);

    // Ch 2: Discover Starfall, meet Lyra & inspect markers, solve Starfall puzzle & restore Starfall Lighthouse
    discoverHiddenVeilIsland(prog, 'starfall_atoll', 'celestial_navigation');
    talkToVeilCharacter(prog, 'lyra_vane');
    completeVeilActivity(prog, 'act_starfall_markers', lowTide);
    completeVeilActivity(prog, 'act_starfall_lighthouse', lowTide);
    rotateStarfallPillar(prog, 0);
    rotateStarfallPillar(prog, 1);
    rotateStarfallPillar(prog, 1);
    rotateStarfallPillar(prog, 1);
    rotateStarfallPillar(prog, 2);
    rotateStarfallPillar(prog, 2);
    assert.ok(prog.veilOfStars.completedChapters.includes(2));

    // Ch 3: Discover Moonwake, enter Low-Tide Cave & High-Tide Archway
    discoverHiddenVeilIsland(prog, 'moonwake_island', 'celestial_navigation');
    completeVeilActivity(prog, 'act_moonwake_tidal_cave', lowTide);
    completeVeilActivity(prog, 'act_moonwake_underwater_arch', highTide);
    assert.ok(prog.veilOfStars.completedChapters.includes(3));

    // Ch 4: Discover Broken Constellation, search Astral Dawn wreck, restore Reef Beacon, defeat Starless Fleet
    discoverHiddenVeilIsland(prog, 'broken_constellation', 'celestial_navigation');
    completeVeilActivity(prog, 'act_broken_constellation_wreck', lowTide);
    completeVeilActivity(prog, 'act_broken_constellation_spire', lowTide);
    const starlessRes = resolveVeilEncounter(prog, 'starless_fleet', 'defeated');
    assert.equal(starlessRes.ok, true);
    assert.ok(prog.veilOfStars.completedChapters.includes(4));

    // Ch 5: Discover Observatory, parley with Ravenholt, align Grand Orrery
    discoverHiddenVeilIsland(prog, 'astral_observatory', 'celestial_navigation');
    const parleyRes = resolveVeilEncounter(prog, 'rival_expedition', 'negotiated');
    assert.equal(parleyRes.ok, true);
    assert.equal(prog.veilOfStars.rivalExpeditionOutcome, 'negotiated');
    rotateObservatoryDial(prog, 0);
    rotateObservatoryDial(prog, 0);
    rotateObservatoryDial(prog, 2);
    rotateObservatoryDial(prog, 2);
    rotateObservatoryDial(prog, 2);
    assert.ok(prog.veilOfStars.completedChapters.includes(5));

    // Ch 6: Sanctum of Last Light, Starless Captain, Final Decision
    completeVeilActivity(prog, 'act_last_light_sanctum', highTide);
    talkToVeilCharacter(prog, 'starless_captain');
    const endRes = chooseVeilEnding(prog, 'share_free_seas');
    assert.equal(endRes.ok, true);
    assert.equal(prog.veilOfStars.completedChapters.length, VEIL_CAMPAIGN_CHAPTERS.length);

    // Solo survey challenge now claimable (all 4 hidden islands discovered)
    const claimRes = claimVeilSoloChallenge(prog, 'solo_veil_survey');
    assert.equal(claimRes.ok, true);

    // Captain Titles unlock cleanly
    evaluateCaptainTitleUnlocks(prog);
    assert.ok(prog.endgame.unlockedTitles.includes('title_star_navigator'));
    assert.ok(prog.endgame.unlockedTitles.includes('title_master_tides'));
    assert.ok(prog.endgame.unlockedTitles.includes('title_keeper_last_chart'));
    assert.ok(prog.endgame.unlockedTitles.includes('title_cartographer_seven_seas'));

    // HUD Summary reflects completed expansion state
    const hud = buildVeilHudSummary(prog, 1120, 920, 0, 22, 5);
    assert.equal(hud.inVeilOfStars, true);
    assert.equal(hud.campaignCompleted, true);
    assert.equal(hud.discoveredHiddenCount, 4);
  });

  it('computes Broken Constellation currents and migrates legacy V1-V18 saves safely without data loss', () => {
    const strong = computeVeilCurrentVector(840 + 80, 890, false);
    const calmed = computeVeilCurrentVector(840 + 80, 890, true);
    assert.equal(strong.inDangerousCurrent, true);
    assert.ok(Math.hypot(strong.vx, strong.vz) > Math.hypot(calmed.vx, calmed.vz));

    // Simulate legacy V18 save payload lacking progression.veilOfStars entirely
    const legacyProg = createInitialProgression();
    const rawLegacy = JSON.stringify({
      version: 3,
      savedAt: Date.now(),
      progression: {
        ...legacyProg,
        gold: 1850,
        veilOfStars: undefined,
      },
      ship: { x: 10, z: 20, heading: 0, hull: 120 },
      weather: 'clear',
      timeOfDay: 11,
    });

    const parsed = parseSaveData(rawLegacy);
    assert.ok(parsed);
    assert.equal(parsed.progression.gold, 1850);
    assert.ok(parsed.progression.veilOfStars);
    assert.deepEqual(parsed.progression.veilOfStars.discoveredConstellations, ['navigators_crown']);
    assert.equal(parsed.progression.veilOfStars.currentChapter, 1);

    // Sanitizer strips invalid IDs and clamps puzzle indices
    const sanitized = sanitizeVeilState({
      discoveredHiddenIslands: ['starfall_atoll', 'nonexistent_island' as never],
      starfallPuzzle: { pillars: [9, -2, 6], solved: false },
    });
    assert.deepEqual(sanitized.discoveredHiddenIslands, ['starfall_atoll']);
    assert.equal(sanitized.starfallPuzzle.pillars.every((n) => n >= 0 && n <= 3), true);
    assert.equal(CONSTELLATION_ORDER.length, 6);
    assert.equal(Object.keys(VEIL_CONSTELLATIONS).length, 6);
    assert.equal(VEIL_ACTIVITY_SITES.length, 10);
  });
});
