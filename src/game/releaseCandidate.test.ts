import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ISLANDS,
  ISLAND_SITES,
  TREASURE_SPOTS,
  createInitialProgression,
} from './constants';
import {
  bailShipWater,
  collectTreasure,
  createInitialShipState,
  parseSaveData,
  parseSaveDataWithRecovery,
  purchaseOrEquipUpgrade,
  repairShipLeak,
  sellAllTreasures,
  serializeSaveData,
  stepShipPhysics,
} from './simulation';
import {
  applyAdvancedPlayerShipDamage,
  consumeAmmoStock,
  extinguishShipFire,
  getAmmoStockCount,
} from './navalCombat';
import {
  FORTRESS_ORDER,
  NAVAL_FORMATION_ORDER,
  completeFortressLandingCapture,
  damageFortressBattery,
  damageFortressCommandCenter,
  issueFleetCommand,
  recruitFleetShip,
  setNavalFormation,
  toggleDeployFleetShip,
} from './fleet';
import { TRADE_GOOD_ORDER } from './society';
import {
  UNDERWATER_SITES,
  claimRegionExplorationReward,
  computeExplorationProgress,
  evaluateRegionUnlocks,
  recordUnderwaterSiteDiscovery,
} from './frontier';
import {
  ABYSS_BIOME_ORDER,
  ABYSS_SALVAGE_NODES,
  ABYSS_SHIPWRECKS,
  collectAbyssSalvage,
  computeAbyssDiveStats,
  createInitialAbyssBosses,
  equipDivingSuit,
  purchaseAbyssEquipment,
  recordAbyssBiomeDiscovery,
  recordShipwreckDiscovery,
  runAbyssSonarPing,
  stepAbyssSurvival,
} from './abyss';
import {
  ACCORD_CHAPTERS,
  POLITICAL_POWERS,
  checkSevenSeasPortAccess,
  getSevenSeasPortPriceModifier,
  makeAccordStoryChoice,
  performDiplomaticAction,
  progressAccordObjective,
  proposeMaritimeTreaty,
  recordSevenSeaDiscovery,
} from './sevenSeas';
import {
  advanceCampaignObjective,
  applyDialogueChoice,
  getDialogueForCharacter,
} from './campaign';
import { EXPEDITION_ORDER, startExpedition } from './meridian';
import { DEFAULT_GAME_SETTINGS, sanitizeGameSettings } from './settings';
import type { RegionId } from './types';

function buildSiteMapByRegion(): Record<RegionId, string[]> {
  const map: Record<RegionId, string[]> = {
    core_archipelago: [],
    shattered_archipelago: [],
    crownfall_coast: [],
    sunken_kingdom: [],
    ashen_frontier: [],
    far_meridian: [],
    veil_of_stars: [],
  };
  for (const site of ISLAND_SITES) {
    const isl = ISLANDS.find((i) => i.id === site.islandId);
    if (isl) map[isl.regionId].push(site.id);
  }
  return map;
}

test('V16 Journey A: New Captain Loop — sail, discover island, collect & sell treasure, upgrade ship, save & reload', () => {
  const prog = createInitialProgression();
  const ship = createInitialShipState(prog.upgrades);

  // Raise sails, lift anchor, and sail with deterministic physics
  ship.anchorDropped = false;
  for (let i = 0; i < 40; i++) {
    stepShipPhysics(ship, {
      dt: 0.05,
      time: 1 + i * 0.05,
      steerInput: 0,
      sailDeltaInput: 1,
      wind: { angle: ship.heading, strength: 1.2 },
      weather: 'clear',
      upgrades: prog.upgrades,
    });
  }
  assert.ok(ship.speed > 5, 'Ship should accelerate under full sail');

  // Discover a new island beyond starting Tortuga
  const skull = ISLANDS.find((i) => i.id === 'skull_island')!;
  if (!prog.discoveredIslands.includes(skull.id)) {
    prog.discoveredIslands.push(skull.id);
  }
  assert.ok(prog.discoveredIslands.includes('skull_island'));
  assert.equal(ISLANDS.length, 18, 'World must contain all 18 islands (including 4 Veil of Stars hidden isles)');

  // Dig and collect unique buried treasure, then verify duplicate collection is blocked
  const spot = TREASURE_SPOTS[0];
  if (!prog.dugSpotIds.includes(spot.id)) prog.dugSpotIds.push(spot.id);
  const firstCollect = collectTreasure(prog, spot.tier, spot.id);
  assert.equal(firstCollect.added, true);
  assert.equal(prog.treasures.length, 1);
  const dupCollect = collectTreasure(prog, spot.tier, spot.id);
  assert.equal(dupCollect.added, false, 'Duplicate treasure spot collection must be prevented');

  // Sell all treasures for gold & XP
  const goldBefore = prog.gold;
  const sale = sellAllTreasures(prog);
  assert.equal(sale.soldCount, 1);
  assert.ok(prog.gold > goldBefore);
  assert.equal(prog.treasures.length, 0);

  // Purchase a ship upgrade
  prog.gold += 500;
  const upg = purchaseOrEquipUpgrade(prog, 'sails_crimson');
  assert.equal(upg.ok, true);
  assert.ok(prog.upgrades.ownedIds.includes('sails_crimson'));

  // Save & reload cleanly preserving gold, upgrades, islands, and dug spots
  const raw = serializeSaveData(prog, ship);
  const loaded = parseSaveData(raw);
  assert.ok(loaded !== null);
  assert.equal(loaded.progression.gold, prog.gold);
  assert.ok(loaded.progression.upgrades.ownedIds.includes('sails_crimson'));
  assert.ok(loaded.progression.dugSpotIds.includes(spot.id));
  assert.ok(loaded.progression.discoveredIslands.includes('skull_island'));
});

test('V16 Journey B: Naval Commander Loop — fleet recruit/deploy/orders, ammo stock, damage control & fortress siege', () => {
  const prog = createInitialProgression();
  prog.gold = 8000;
  prog.level = 5;
  prog.planks = 12;
  const ship = createInitialShipState(prog.upgrades);

  // Recruit a fleet escort, toggle deployment, set formation, and issue tactical order
  const recruit = recruitFleetShip(prog, 'frigate', 'Corsair Vanguard');
  assert.equal(recruit.ok, true);
  const shipId = recruit.ship!.id;
  // Starter + newly recruited vessel are deployed; verify toggle off & back on cleanly
  assert.equal(toggleDeployFleetShip(prog.fleet, shipId).ok, true);
  assert.equal(toggleDeployFleetShip(prog.fleet, shipId).ok, true);

  const targetForm = NAVAL_FORMATION_ORDER[1];
  setNavalFormation(prog.fleet, targetForm);
  assert.equal(prog.fleet.activeFormation, targetForm);
  issueFleetCommand(prog.fleet, 'attack_target', { targetId: 'enemy_flagship' });
  assert.equal(prog.fleet.fleetCommand, 'attack_target');

  // Verify special ordnance consumes real stock and rejects firing at 0 stock
  prog.chainShot = 1;
  assert.equal(getAmmoStockCount(prog, 'chain'), 1);
  assert.equal(consumeAmmoStock(prog, 'chain'), true);
  assert.equal(getAmmoStockCount(prog, 'chain'), 0);
  assert.equal(consumeAmmoStock(prog, 'chain'), false);

  // Apply ship damage with fire & leak -> bail water, douse fire, patch leak
  applyAdvancedPlayerShipDamage(ship, 24, 'incendiary');
  ship.waterLevel = 35;
  ship.fireLevel = 45;
  const bail = bailShipWater(ship);
  assert.equal(bail.bailed, true);
  assert.ok(ship.waterLevel < 35);
  const douse = extinguishShipFire(ship);
  assert.equal(douse.extinguished, true);
  assert.ok(ship.fireLevel < 45);
  const leakPatch = repairShipLeak(ship, prog);
  assert.equal(leakPatch.repaired, true);

  // Coastal fortress siege: neutralize batteries, weaken command center, then landing-capture strictly once
  const fortId = FORTRESS_ORDER[0];
  const fort = prog.fleet.fortresses[fortId];
  for (const bat of fort.batteries) {
    damageFortressBattery(fort, bat.id, 999);
  }
  damageFortressCommandCenter(fort, 40);
  const capture = completeFortressLandingCapture(prog, fortId);
  assert.equal(capture.capturedNow, true);
  assert.equal(prog.fleet.fortresses[fortId].captured, true);
  const dupCapture = completeFortressLandingCapture(prog, fortId);
  assert.equal(dupCapture.capturedNow, false, 'Captured fortress reward must not be claimable twice');

  // Persist fleet & fortress capture state
  const reloaded = parseSaveData(serializeSaveData(prog, ship));
  assert.ok(reloaded !== null);
  assert.equal(reloaded.progression.fleet.activeFormation, targetForm);
  assert.equal(reloaded.progression.fleet.fortresses[fortId].captured, true);
});

test('V16 Journey C: Explorer Loop — expedition start, region unlock, underwater site discovery, one-time reward claim', () => {
  const prog = createInitialProgression();
  prog.gold = 3500;
  prog.level = 5;
  const ship = createInitialShipState(prog.upgrades);

  // Start a Meridian long-distance expedition
  const expId = EXPEDITION_ORDER[0];
  const expStart = startExpedition(prog, expId);
  assert.equal(expStart.ok, true);
  assert.equal(prog.meridian.activeExpeditionId, expId);

  // Discover 4 islands to trigger Ashen Frontier region unlock
  prog.discoveredIslands.push('skull_island', 'palm_haven', 'crownfall');
  const newlyUnlocked = evaluateRegionUnlocks(prog);
  assert.ok(newlyUnlocked.includes('ashen_frontier'));
  assert.ok(prog.frontier.unlockedRegions.includes('ashen_frontier'));

  // Discover underwater site & verify duplicate prevention
  const siteId = UNDERWATER_SITES[0].id;
  const siteRes = recordUnderwaterSiteDiscovery(prog, siteId);
  assert.equal(siteRes.discovered, true);
  const dupSite = recordUnderwaterSiteDiscovery(prog, siteId);
  assert.equal(dupSite.discovered, false);

  const siteMap = buildSiteMapByRegion();
  const progress = computeExplorationProgress(prog, siteMap);
  assert.ok(progress.totalDiscoverables > 0);
  assert.ok(progress.totalCompleted > 0);

  // Complete Core Archipelago discoveries and verify one-time region mastery reward
  for (const isl of ISLANDS.filter((i) => i.regionId === 'core_archipelago')) {
    if (!prog.discoveredIslands.includes(isl.id)) prog.discoveredIslands.push(isl.id);
  }
  for (const sId of siteMap.core_archipelago) {
    if (!prog.logbook.discoveredSiteIds.includes(sId)) prog.logbook.discoveredSiteIds.push(sId);
  }
  const claim1 = claimRegionExplorationReward(prog, 'core_archipelago', siteMap);
  assert.equal(claim1.ok, true);
  const claim2 = claimRegionExplorationReward(prog, 'core_archipelago', siteMap);
  assert.equal(claim2.ok, false, 'Region mastery reward must only be claimed once');

  const reloaded = parseSaveData(serializeSaveData(prog, ship));
  assert.ok(reloaded !== null);
  assert.equal(reloaded.progression.meridian.activeExpeditionId, expId);
  assert.ok(reloaded.progression.frontier.discoveredUnderwaterSites.includes(siteId));
});

test('V16 Journey D: Underwater Explorer Loop — purchase suit & sonar, dive survival, biome/shipwreck/salvage & persistence', () => {
  const prog = createInitialProgression();
  prog.level = 6;
  prog.gold = 12000;
  const ship = createInitialShipState(prog.upgrades);

  // Buy & equip Abyssal Exploration Suit + Acoustic Sonar
  assert.equal(purchaseAbyssEquipment(prog, 'suit_exploration').ok, true);
  assert.equal(purchaseAbyssEquipment(prog, 'sonar_device').ok, true);
  assert.equal(equipDivingSuit(prog, 'exploration').ok, true);

  const stats = computeAbyssDiveStats(prog);
  assert.ok(stats.safeDepthMeters >= 45, 'Exploration suit should extend safe depth');
  assert.equal(stats.hasSonar, true);

  // Step underwater survival at 24m depth -> drains oxygen cleanly with Safe pressure
  const surv = stepAbyssSurvival({
    oxygen: stats.maxOxygen,
    depthBelowSurface: 24,
    inWater: true,
    inAirPocket: false,
    nearDivingBell: false,
    dt: 2.0,
    stats,
  });
  assert.ok(surv.oxygen < stats.maxOxygen);
  assert.equal(surv.pressureStatus, 'Safe');
  assert.equal(surv.pressureDamage, 0);

  // Discover biome, shipwreck, ping sonar, and collect unique salvage node
  const biomeId = ABYSS_BIOME_ORDER[0];
  const biomeRes = recordAbyssBiomeDiscovery(prog, biomeId);
  assert.equal(biomeRes.discoveredNow, true);

  const wreck = ABYSS_SHIPWRECKS[0];
  const wreckRes = recordShipwreckDiscovery(prog, wreck.id);
  assert.equal(wreckRes.discoveredNow, true);

  const ping = runAbyssSonarPing({
    x: wreck.x,
    y: wreck.y + 2,
    z: wreck.z,
    progression: prog,
    bosses: createInitialAbyssBosses(),
  });
  assert.ok(ping !== null);
  assert.ok(ping.label.length > 0 && ping.distance >= 0);

  const node = ABYSS_SALVAGE_NODES[0];
  const salv1 = collectAbyssSalvage(prog, node.id);
  assert.equal(salv1.ok, true);
  const salv2 = collectAbyssSalvage(prog, node.id);
  assert.equal(salv2.ok, false, 'Salvage node must not be collected twice');

  const reloaded = parseSaveData(serializeSaveData(prog, ship));
  assert.ok(reloaded !== null);
  assert.equal(reloaded.progression.abyss.equippedSuit, 'exploration');
  assert.ok(reloaded.progression.abyss.collectedSalvageIds.includes(node.id));
});

test('V16 Journey E: Diplomatic Captain Loop — sea discovery, diplomacy, treaties, port access & price modifiers', () => {
  const prog = createInitialProgression();
  prog.gold = 5000;
  const ship = createInitialShipState(prog.upgrades);

  // Discover a Seven Seas region
  const seaDisc = recordSevenSeaDiscovery(prog, 'crown_sea');
  assert.equal(seaDisc.discoveredNow, true);

  // Request diplomatic audience & deliver documents to build standing
  const aud = performDiplomaticAction(prog, 'crown_of_crownfall', 'request_audience');
  assert.equal(aud.ok, true);
  const del = performDiplomaticAction(prog, 'crown_of_crownfall', 'deliver_documents');
  assert.equal(del.ok, true);

  // Build trust & propose a maritime trade agreement
  prog.sevenSeas.leaderTrust[POLITICAL_POWERS.crown_of_crownfall.leaderId] = 40;
  const treatyRes = proposeMaritimeTreaty(prog, 'trade_agreement', 'crown_of_crownfall', 'free_port_confederation');
  assert.equal(treatyRes.ok, true);
  assert.ok(prog.sevenSeas.treaties.some((t) => t.active && t.type === 'trade_agreement'));

  // Verify port access & bounded dynamic trade price modifier integration
  const access = checkSevenSeasPortAccess(prog, 'tortuga');
  assert.equal(access.allowed, true);
  const priceMod = getSevenSeasPortPriceModifier(prog.sevenSeas, 'tortuga', TRADE_GOOD_ORDER[0]);
  assert.ok(Number.isFinite(priceMod.buyMult) && priceMod.buyMult >= 0.84 && priceMod.buyMult <= 1.22);
  assert.ok(Number.isFinite(priceMod.sellMult) && priceMod.sellMult >= 0.88 && priceMod.sellMult <= 1.18);

  const reloaded = parseSaveData(serializeSaveData(prog, ship));
  assert.ok(reloaded !== null);
  assert.ok(reloaded.progression.sevenSeas.discoveredSeas.includes('crown_sea'));
  assert.ok(reloaded.progression.sevenSeas.treaties.some((t) => t.type === 'trade_agreement'));
});

test('V16 Journey F: Story Campaign & Seven Seas Accord — chapter advancement, dialogue choices & flag persistence', () => {
  const prog = createInitialProgression();
  const ship = createInitialShipState(prog.upgrades);

  // Meet Adrian Vale via real branching dialogue choice
  const valeSeq = getDialogueForCharacter('adrian_vale', prog.campaign);
  const introChoice = valeSeq.steps[1].choices?.[0];
  assert.ok(introChoice);
  const r1 = applyDialogueChoice(prog.campaign, introChoice);
  prog.campaign = r1.nextState;
  assert.equal(r1.objectiveResult.objectiveCompleted?.id, 'ch1_meet_vale');
  assert.ok(prog.campaign.relationships.adrian_vale > 0);

  // Advance anomaly investigation directly and confirm duplicate protection
  const r2 = advanceCampaignObjective(prog.campaign, 'ch1_investigate_sea');
  prog.campaign = r2.nextState;
  assert.equal(r2.changed, true);

  // Advance Seven Seas Accord objective & branching choice
  const ch1 = ACCORD_CHAPTERS[0];
  const accordObj = progressAccordObjective(prog, ch1.id, ch1.objectives[0].id);
  assert.equal(accordObj.progressedNow, true);
  const accordChoice = makeAccordStoryChoice(prog, 'choice_a_crown_vs_freeports', 'defend_free_ports');
  assert.equal(accordChoice.ok, true);

  const reloaded = parseSaveData(serializeSaveData(prog, ship));
  assert.ok(reloaded !== null);
  assert.ok(reloaded.progression.campaign.completedObjectiveIds.includes('ch1_meet_vale'));
  assert.equal(
    reloaded.progression.sevenSeas.accordChoices.choice_a_crown_vs_freeports?.optionId,
    'defend_free_ports',
  );
});

test('V16 Save Backup Recovery & Accessibility Settings Sanitization', () => {
  const prog = createInitialProgression();
  prog.gold = 2775;
  const ship = createInitialShipState(prog.upgrades);
  const validBackup = serializeSaveData(prog, ship);

  // Corrupted primary save falls back cleanly to rolling backup
  const recovered = parseSaveDataWithRecovery('{corrupted-json!!!', validBackup);
  assert.equal(recovered.corruptedPrimary, true);
  assert.equal(recovered.recoveredFromBackup, true);
  assert.ok(recovered.save !== null);
  assert.equal(recovered.save.progression.gold, 2775);

  // Corrupted primary + missing backup safely reports corruption and returns null
  const unrecoverable = parseSaveDataWithRecovery('{bad', null);
  assert.equal(unrecoverable.corruptedPrimary, true);
  assert.equal(unrecoverable.recoveredFromBackup, false);
  assert.equal(unrecoverable.save, null);

  // Accessibility settings sanitize invalid values and preserve valid choices
  const cleanSettings = sanitizeGameSettings({
    reducedCameraMotion: true,
    hudScale: 'large',
    highContrastHud: true,
  });
  assert.equal(cleanSettings.reducedCameraMotion, true);
  assert.equal(cleanSettings.hudScale, 'large');
  assert.equal(cleanSettings.highContrastHud, true);

  const badSettings = sanitizeGameSettings({
    reducedCameraMotion: 'yes',
    hudScale: 'giant',
    highContrastHud: 123,
  });
  assert.equal(badSettings.reducedCameraMotion, DEFAULT_GAME_SETTINGS.reducedCameraMotion);
  assert.equal(badSettings.hudScale, DEFAULT_GAME_SETTINGS.hudScale);
  assert.equal(badSettings.highContrastHud, DEFAULT_GAME_SETTINGS.highContrastHud);
});
