import { WORLD_REGIONS, getRegionAtCoord } from './frontier';
import type {
  ActiveDirectorEvent,
  FactionWarConfig,
  FactionWarId,
  HarborFestivalConfig,
  HarborFestivalId,
  LeviathanBossState,
  LivingWorldHudSummary,
  LivingWorldState,
  LongTermChallengeDefinition,
  LongTermChallengeId,
  LongTermChallengeProgress,
  SeasonConfig,
  SeasonId,
  WorldBossCatalogEntry,
  WorldBossId,
  WorldEventKind,
  WorldEventTemplate,
} from './livingWorldTypes';
import type { PortId, ProgressionState, RegionId, TradeGoodId, WeatherKind } from './types';
import { findSafeOpenSeaSpawn, isSafeOpenSeaPoint } from './worldEvents';

export const SECONDS_PER_WORLD_DAY = 180;
export const DAYS_PER_SEASON = 4;
export const MAX_CONCURRENT_WORLD_EVENTS = 2;

export const SEASON_ORDER: SeasonId[] = [
  'tidal_bloom',
  'monsoon_reign',
  'golden_current',
  'haunted_tide',
];

export const SEASONS: Record<SeasonId, SeasonConfig> = {
  tidal_bloom: {
    id: 'tidal_bloom',
    name: 'Tidal Bloom',
    subtitle: 'Sunlit Currents & Abundant Reefs',
    description:
      'Clear emerald swells awaken coral shoals across the archipelago. Fishing catches surge and sunken treasure expeditions beckon.',
    accentHex: '#38d9a9',
    skyTintHex: '#84c9e0',
    fogTintHex: '#9bd2df',
    fogDensityBonus: -0.00015,
    fishingBonusPct: 25,
    tradeBonusPct: 6,
    weatherWeights: { clear: 0.56, cloudy: 0.22, foggy: 0.08, rain: 0.1, storm: 0.04 },
    eventWeightMultipliers: {
      lost_treasure_expedition: 1.7,
      abandoned_ship_discovery: 1.5,
      merchant_convoy_rescue: 1.25,
    },
    featuredBonusLabel: '+25% Fishing Catch Value · Clear Expedition Skies',
  },
  monsoon_reign: {
    id: 'monsoon_reign',
    name: 'Monsoon Reign',
    subtitle: 'Squall Fronts & Deep-Sea Awakenings',
    description:
      'Roaring monsoon fronts lash the outer sea lanes. Timber and provisions command premium prices while the Leviathan hunts in the swells.',
    accentHex: '#5fa8f5',
    skyTintHex: '#567494',
    fogTintHex: '#536c82',
    fogDensityBonus: 0.00045,
    fishingBonusPct: 10,
    tradeBonusPct: 14,
    weatherWeights: { clear: 0.14, cloudy: 0.24, foggy: 0.14, rain: 0.28, storm: 0.2 },
    eventWeightMultipliers: {
      kraken_attack: 1.85,
      volcanic_eruption: 1.45,
      royal_navy_patrol: 1.35,
    },
    featuredBonusLabel: '+14% Storm-Demand Cargo Prices · High Sea-Boss Activity',
  },
  golden_current: {
    id: 'golden_current',
    name: 'Golden Current',
    subtitle: 'Prosperous Trade Winds & Merchant Convoys',
    description:
      'Steady amber trade winds swell merchant sails between Tortuga, Palm Haven, and Crownfall. Port festivals and convoy escorts pay handsomely.',
    accentHex: '#f5b841',
    skyTintHex: '#e2b67c',
    fogTintHex: '#d1b58b',
    fogDensityBonus: -0.00008,
    fishingBonusPct: 15,
    tradeBonusPct: 18,
    weatherWeights: { clear: 0.52, cloudy: 0.26, foggy: 0.09, rain: 0.09, storm: 0.04 },
    eventWeightMultipliers: {
      merchant_convoy_rescue: 1.9,
      lost_treasure_expedition: 1.5,
      royal_navy_patrol: 1.3,
    },
    featuredBonusLabel: '+18% Trade Profit Winds · Frequent Merchant Convoys',
  },
  haunted_tide: {
    id: 'haunted_tide',
    name: 'The Haunted Tide',
    subtitle: 'Pale Sea Mist & Spectral Fleets',
    description:
      'An eerie bioluminescent mist creeps across the sea lanes. Ghost fleets emerge from the fog and rare ancient artifacts fetch top coin.',
    accentHex: '#5eead4',
    skyTintHex: '#4f6e78',
    fogTintHex: '#4b6e72',
    fogDensityBonus: 0.00062,
    fishingBonusPct: 5,
    tradeBonusPct: 12,
    weatherWeights: { clear: 0.18, cloudy: 0.22, foggy: 0.36, rain: 0.14, storm: 0.1 },
    eventWeightMultipliers: {
      ghost_fleet_sighting: 2.1,
      abandoned_ship_discovery: 1.65,
      kraken_attack: 1.4,
    },
    featuredBonusLabel: 'Spectral Fleet Surge · High Relic Demand',
  },
};

export const FESTIVAL_ORDER: HarborFestivalId[] = [
  'golden_harbor',
  'pirate_gathering',
  'naval_commemoration',
  'treasure_fair',
];

export const HARBOR_FESTIVALS: Record<HarborFestivalId, HarborFestivalConfig> = {
  golden_harbor: {
    id: 'golden_harbor',
    name: 'The Golden Harbor Festival',
    subtitle: 'Tortuga Lantern Quay Celebration',
    portId: 'tortuga',
    description:
      'Golden paper lanterns line Tortuga’s waterfront as merchants celebrate bumper trade winds with cargo premiums and festive harbor challenges.',
    lanternHex: '#ffb84d',
    bannerHex: '#d99329',
    tradeBonusPct: 14,
    taskTitle: 'Toast the Lantern Quay & Trade Manifest',
    taskHint: 'Inspect the Festival Lantern Pavilion on Tortuga Pier [E] or sell cargo during the festival.',
    taskTarget: 1,
    rewardGold: 220,
    rewardXp: 150,
    rewardNote: '+220 Gold, +150 XP & Golden Trade Standing',
  },
  pirate_gathering: {
    id: 'pirate_gathering',
    name: 'The Pirate Gathering',
    subtitle: 'Brethren Council & Corsair Games',
    portId: 'tortuga',
    description:
      'Crimson pennants flutter over Tortuga Pier as rival captains trade sea tales, boast of sunk warships, and wager on corsair trials.',
    lanternHex: '#f87171',
    bannerHex: '#b82925',
    tradeBonusPct: 10,
    taskTitle: 'Join the Brethren Council Toast',
    taskHint: 'Visit the Festival Pavilion on Tortuga Pier [E] or sink a hostile vessel during the gathering.',
    taskTarget: 1,
    rewardGold: 250,
    rewardXp: 180,
    rewardNote: '+250 Gold, +180 XP & Free Sailors Favor',
  },
  naval_commemoration: {
    id: 'naval_commemoration',
    name: 'The Naval Commemoration',
    subtitle: 'Admiralty Parade & Charter Bonuses',
    portId: 'crownfall',
    description:
      'Blue-and-gold dress flags honor maritime navigators across the harbors, increasing patrol bounty payouts and lawful cargo demand.',
    lanternHex: '#60a5fa',
    bannerHex: '#245b96',
    tradeBonusPct: 12,
    taskTitle: 'Sign the Maritime Honor Roll',
    taskHint: 'Visit the Festival Pavilion on Tortuga Pier [E] or complete a patrol event.',
    taskTarget: 1,
    rewardGold: 240,
    rewardXp: 170,
    rewardNote: '+240 Gold, +170 XP & Royal Navy Favor',
  },
  treasure_fair: {
    id: 'treasure_fair',
    name: 'The Treasure Fair',
    subtitle: 'Relic Auction & Cartographers’ Bazaar',
    portId: 'tortuga',
    description:
      'Emerald and amber garlands adorn Tortuga’s market stalls as antique brokers bid fiercely on salvaged chests, sea relics, and forgotten charts.',
    lanternHex: '#34d399',
    bannerHex: '#19876e',
    tradeBonusPct: 16,
    taskTitle: 'Appraise Relics at the Bazaar Stall',
    taskHint: 'Visit the Festival Pavilion on Tortuga Pier [E] or unearth/salvage a treasure chest.',
    taskTarget: 1,
    rewardGold: 280,
    rewardXp: 195,
    rewardNote: '+280 Gold, +195 XP & Abyssal Order Favor',
  },
};

export const FACTION_WAR_ORDER: FactionWarId[] = [
  'naval_blockade',
  'merchant_war',
  'pirate_uprising',
  'artifact_race',
];

export const FACTION_WARS: Record<FactionWarId, FactionWarConfig> = {
  naval_blockade: {
    id: 'naval_blockade',
    name: 'Naval Blockade of Tortuga Lanes',
    subtitle: 'Royal Navy vs. Free Sailors',
    description:
      'Royal Navy frigates tighten customs around the central lanes, driving up Rum and Weapons prices while challenging captains to break or aid the cordon.',
    aggressorFaction: 'royal_navy',
    defenderFaction: 'free_sailors',
    affectedPortId: 'tortuga',
    affectedRegionId: 'core_archipelago',
    targetGoodId: 'weapons',
    priceMultiplier: 1.24,
    conditionLabel: 'Military Blockade (+24% Weapons Demand at Tortuga)',
    objectiveText: 'Complete a Royal Navy Patrol or sink 1 hostile warship in conflict waters',
    targetCount: 1,
    rewardGold: 320,
    rewardXp: 220,
    reputationDelta: 14,
  },
  merchant_war: {
    id: 'merchant_war',
    name: 'Golden Trade Price War',
    subtitle: 'Golden Trade Co. vs. Smuggler Syndicates',
    description:
      'Rival merchant charters race to supply Skull Island and Crownfall, creating a surge in Exotic Goods & Cloth demand across eastern and western ports.',
    aggressorFaction: 'golden_trade',
    defenderFaction: 'free_sailors',
    affectedPortId: 'skull_island',
    affectedRegionId: 'shattered_archipelago',
    targetGoodId: 'exotic_goods',
    priceMultiplier: 1.26,
    conditionLabel: 'Trade Boom (+26% Exotic Goods Demand at Skull Island)',
    objectiveText: 'Rescue a Merchant Convoy or execute 1 cargo trade during the conflict',
    targetCount: 1,
    rewardGold: 300,
    rewardXp: 210,
    reputationDelta: 14,
  },
  pirate_uprising: {
    id: 'pirate_uprising',
    name: 'Corsair Uprising in Fortress Waters',
    subtitle: 'Free Sailors vs. Royal Navy',
    description:
      'Raider sloops harry Forgotten Fortress supply lines, causing acute Timber and Metal shortages and rich combat salvage opportunities.',
    aggressorFaction: 'free_sailors',
    defenderFaction: 'royal_navy',
    affectedPortId: 'forgotten_fortress',
    affectedRegionId: 'crownfall_coast',
    targetGoodId: 'metal',
    priceMultiplier: 1.25,
    conditionLabel: 'Corsair Siege (+25% Metal Demand at Forgotten Fortress)',
    objectiveText: 'Sink 1 hostile warship or complete an ocean combat event',
    targetCount: 1,
    rewardGold: 340,
    rewardXp: 240,
    reputationDelta: 15,
  },
  artifact_race: {
    id: 'artifact_race',
    name: 'The Abyssal Artifact Race',
    subtitle: 'Abyssal Order vs. Golden Trade Co.',
    description:
      'Expedition vessels compete over ancient sea-stone discoveries near Misty Island and the Sunken Kingdom, driving up Ancient Artifact valuations.',
    aggressorFaction: 'abyssal_order',
    defenderFaction: 'golden_trade',
    affectedPortId: 'misty_island',
    affectedRegionId: 'sunken_kingdom',
    targetGoodId: 'ancient_artifacts',
    priceMultiplier: 1.28,
    conditionLabel: 'Relic Rush (+28% Ancient Artifacts Demand at Misty Island)',
    objectiveText: 'Complete a Lost Treasure, Ghost Fleet, or Abandoned Ship discovery',
    targetCount: 1,
    rewardGold: 360,
    rewardXp: 260,
    reputationDelta: 16,
  },
};

export const WORLD_EVENT_CATALOG: Record<WorldEventKind, WorldEventTemplate> = {
  merchant_convoy_rescue: {
    kind: 'merchant_convoy_rescue',
    title: 'Merchant Convoy Rescue',
    subtitle: 'Distress Flares on the Trade Lane',
    difficulty: 'Moderate',
    description:
      'A Golden Trade merchant brigantine is firing distress flares while corsair raiders close in. Sail into the flare zone and hail or clear the raiders to claim a convoy reward.',
    objectiveText: 'Sail to the distressed merchant convoy and escort/secure the lane',
    targetCount: 1,
    durationSec: 420,
    cooldownSec: 210,
    minLevel: 1,
    preferredRegion: 'core_archipelago',
    rewardGold: 260,
    rewardXp: 190,
    rewardNote: '+260 Gold, +190 XP, +12 Golden Trade Rep',
    factionId: 'golden_trade',
    beaconHex: '#f5b841',
  },
  abandoned_ship_discovery: {
    kind: 'abandoned_ship_discovery',
    title: 'Abandoned Ship Discovery',
    subtitle: 'Drifting Derelict Hull',
    difficulty: 'Moderate',
    description:
      'An unmanned caravel drifts silently across the open sea with its lantern still burning. Approach and salvage its logbook and cargo hold before the hull sinks.',
    objectiveText: 'Sail close to the drifting derelict ship and salvage its cargo [E]',
    targetCount: 1,
    durationSec: 400,
    cooldownSec: 190,
    minLevel: 1,
    preferredRegion: 'core_archipelago',
    rewardGold: 230,
    rewardXp: 175,
    rewardNote: '+230 Gold, +175 XP & Salvaged Relic',
    beaconHex: '#60d6c4',
  },
  lost_treasure_expedition: {
    kind: 'lost_treasure_expedition',
    title: 'Lost Treasure Expedition',
    subtitle: 'Sunken Cache & Drift Buoy',
    difficulty: 'Moderate',
    description:
      'Tide shifts have uncovered a floating brass treasure marker over a sunken privateer strongbox. Reach the buoy and recover the expedition hoard.',
    objectiveText: 'Reach the golden tide-buoy and haul up the lost treasure [E]',
    targetCount: 1,
    durationSec: 420,
    cooldownSec: 220,
    minLevel: 1,
    preferredRegion: 'shattered_archipelago',
    rewardGold: 310,
    rewardXp: 210,
    rewardNote: '+310 Gold, +210 XP & Treasure Hold Credit',
    beaconHex: '#ffd86b',
  },
  ghost_fleet_sighting: {
    kind: 'ghost_fleet_sighting',
    title: 'Ghost Fleet Sighting',
    subtitle: 'Cursed Emerald Fog Manifestation',
    difficulty: 'Perilous',
    description:
      'Tattered spectral sails glide through a pocket of emerald fog. Enter the cursed waters and banish the spectral manifestation with cannon fire or close-range disruption.',
    objectiveText: 'Confront the spectral fleet and disrupt its phantom beacon',
    targetCount: 1,
    durationSec: 440,
    cooldownSec: 260,
    minLevel: 1,
    preferredRegion: 'core_archipelago',
    rewardGold: 390,
    rewardXp: 280,
    rewardNote: '+390 Gold, +280 XP, +14 Abyssal Order Rep',
    factionId: 'abyssal_order',
    beaconHex: '#3ef2c4',
  },
  royal_navy_patrol: {
    kind: 'royal_navy_patrol',
    title: 'Royal Navy Patrol Sweep',
    subtitle: 'Admiralty Interception Zone',
    difficulty: 'Perilous',
    description:
      'A high-value Admiralty patrol squadron is sweeping the trade corridor with sealed dispatches. Challenge the patrol perimeter or intercept their courier cache.',
    objectiveText: 'Enter the Royal Navy patrol corridor and contest the sweep',
    targetCount: 1,
    durationSec: 420,
    cooldownSec: 240,
    minLevel: 1,
    preferredRegion: 'crownfall_coast',
    rewardGold: 360,
    rewardXp: 255,
    rewardNote: '+360 Gold, +255 XP & Naval Renown',
    factionId: 'royal_navy',
    beaconHex: '#5b9df0',
  },
  volcanic_eruption: {
    kind: 'volcanic_eruption',
    title: 'Volcanic Sea Eruption',
    subtitle: 'Ashen Plume & Floating Obsidian',
    difficulty: 'Perilous',
    description:
      'Submarine volcanic vents erupt with glowing ash plumes, casting buoyant volcanic obsidian crystals onto the waves. Harvest the rare mineral drift before it cools and sinks.',
    objectiveText: 'Sail into the eruption perimeter and collect the floating obsidian drift [E]',
    targetCount: 1,
    durationSec: 400,
    cooldownSec: 280,
    minLevel: 1,
    preferredRegion: 'ashen_frontier',
    rewardGold: 420,
    rewardXp: 295,
    rewardNote: '+420 Gold, +295 XP & Rare Volcanic Obsidian',
    beaconHex: '#ff7043',
  },
  kraken_attack: {
    kind: 'kraken_attack',
    title: 'Leviathan Rising',
    subtitle: 'World Boss Sea Encounter',
    difficulty: 'Legendary',
    description:
      'Dark ink churns across the deep swell as The Leviathan rises to shatter hulls with massive tentacles! Sail to the vortex, dodge its tentacle surges, and blast its exposed weak points with cannons.',
    objectiveText: 'Confront and defeat The Leviathan with ship cannons',
    targetCount: 1,
    durationSec: 540,
    cooldownSec: 360,
    minLevel: 1,
    preferredRegion: 'core_archipelago',
    rewardGold: 850,
    rewardXp: 580,
    rewardNote: '+850 Gold, +580 XP & Leviathan Trophy',
    beaconHex: '#e11d48',
  },
};

export const WORLD_EVENT_KINDS: WorldEventKind[] = Object.keys(
  WORLD_EVENT_CATALOG,
) as WorldEventKind[];

export const WORLD_BOSSES: WorldBossCatalogEntry[] = [
  {
    id: 'leviathan',
    name: 'The Leviathan',
    title: 'Titan of the Living Deep',
    domain: 'Deep Open Ocean (East-North Sea Lanes)',
    locationHint: 'Surfaces during Leviathan Rising events or near the deep trench south-east of Misty Island (x: 110, z: 215)',
    phasesSummary:
      '4 Phases: Circling Stalk -> Tentacle Surge Telegraph -> Exposed Weak-Point Window (1.6× Cannon Damage) -> Phase 4 Abyssal Frenzy (<=30% HP).',
    rewardsSummary: '850 Gold, 580 XP, Leviathan Scale Trophy & Monster Hunter Challenge progress',
    spawnX: 110,
    spawnZ: 215,
  },
  {
    id: 'ghost_admiral',
    name: 'The Ghost Admiral',
    title: 'Sovereign of the Phantom Fleet',
    domain: 'Misty Sea Lanes & Outer War Lanes',
    locationHint: 'Commands The Phantom Galleon & Sovereign Doom in cursed sea waters (x: -118, z: 245)',
    phasesSummary:
      'Multi-phase flagship & spectral broadside warfare with boarding or cannon-sink resolution.',
    rewardsSummary: 'Flagship Bounty Gold, Sovereign Doom Banner & Naval Legend progress',
    spawnX: -118,
    spawnZ: 245,
  },
  {
    id: 'ancient_colossus',
    name: 'The Ancient Colossus',
    title: 'Abyssal Guardian of the Drowned Capital',
    domain: 'The Sunken Kingdom — Deep Trench',
    locationHint: 'Submerged beneath the Lost Capital at The Deep Trench (x: 335, z: 530)',
    phasesSummary:
      'Underwater multi-phase sentinel with telegraphed abyssal shockwaves and exposed core windows.',
    rewardsSummary: '1,350 Gold, 880 XP, Ancient Core Relic & Abyssal Discoverer progress',
    spawnX: 335,
    spawnZ: 530,
  },
];

export const LONG_TERM_CHALLENGES: LongTermChallengeDefinition[] = [
  {
    id: 'master_explorer',
    title: 'Master Explorer',
    description: 'Chart islands and hidden coastal landmarks across the archipelago.',
    target: 5,
    unitLabel: 'islands/sites',
    rewardGold: 350,
    rewardXp: 260,
    rewardNote: '+350 Gold, +260 XP & Explorer Title',
  },
  {
    id: 'master_trader',
    title: 'Master Trader',
    description: 'Complete profitable cargo trades or merchant deliveries across ports.',
    target: 4,
    unitLabel: 'trades',
    rewardGold: 380,
    rewardXp: 240,
    rewardNote: '+380 Gold, +240 XP & Trade Baron Renown',
  },
  {
    id: 'naval_legend',
    title: 'Naval Legend',
    description: 'Sink or board hostile pirate, ghost, or rival warships at sea.',
    target: 4,
    unitLabel: 'warships',
    rewardGold: 460,
    rewardXp: 320,
    rewardNote: '+460 Gold, +320 XP & Fleet Commander Crest',
  },
  {
    id: 'monster_hunter',
    title: 'Monster Hunter',
    description: 'Vanquish legendary sea beasts (The Leviathan, Abyssal Serpent, or Abyssal Guardian).',
    target: 1,
    unitLabel: 'sea bosses',
    rewardGold: 600,
    rewardXp: 420,
    rewardNote: '+600 Gold, +420 XP & Leviathan Bane Mark',
  },
  {
    id: 'treasure_seeker',
    title: 'Treasure Seeker',
    description: 'Unearth buried treasure chests or salvage open-ocean wrecks and events.',
    target: 5,
    unitLabel: 'treasures',
    rewardGold: 340,
    rewardXp: 250,
    rewardNote: '+340 Gold, +250 XP & Fortune Compass',
  },
  {
    id: 'faction_champion',
    title: 'Faction Champion',
    description: 'Resolve regional faction conflicts or achieve Friendly standing (+25) with any faction.',
    target: 2,
    unitLabel: 'milestones',
    rewardGold: 420,
    rewardXp: 300,
    rewardNote: '+420 Gold, +300 XP & Envoy Seal',
  },
  {
    id: 'storm_survivor',
    title: 'Storm Survivor',
    description: 'Endure open-ocean storms or complete dynamic Living Ocean world events.',
    target: 3,
    unitLabel: 'storms/events',
    rewardGold: 320,
    rewardXp: 230,
    rewardNote: '+320 Gold, +230 XP & Tempest Veteran Mark',
  },
  {
    id: 'abyssal_discoverer',
    title: 'Abyssal Discoverer',
    description: 'Chart submerged sites or recover ancient underwater relics in The Sunken Kingdom.',
    target: 3,
    unitLabel: 'deep discoveries',
    rewardGold: 480,
    rewardXp: 360,
    rewardNote: '+480 Gold, +360 XP & Sunken Cartographer Seal',
  },
];

export function createInitialLivingWorldState(): LivingWorldState {
  const initialEvent = buildDirectorEventInstance('merchant_convoy_rescue', 1, 1, 74, 92);
  return {
    schemaVersion: 1,
    syncMode: 'local_singleplayer',
    worldDay: 1,
    seasonId: 'tidal_bloom',
    seasonDay: 1,
    seasonElapsedSec: 0,
    activeFestivalId: 'golden_harbor',
    festivalCycleId: 'day_1_golden_harbor',
    festivalTaskProgress: 0,
    claimedFestivalCycles: [],
    activeFactionWarId: 'naval_blockade',
    factionWarProgress: 0,
    resolvedFactionWarCount: 0,
    activeEvents: [initialEvent],
    eventCooldowns: { merchant_convoy_rescue: 180 },
    completedEventLog: [],
    trackedEventId: initialEvent.instanceId,
    bossDefeats: {
      leviathan: 0,
      ghost_admiral: 0,
      ancient_colossus: 0,
    },
    claimedChallengeIds: [],
    claimedRewardIds: [],
    eventSequence: 1,
  };
}

export function sanitizeLivingWorldState(raw: Partial<LivingWorldState> | undefined): LivingWorldState {
  const base = createInitialLivingWorldState();
  if (!raw || typeof raw !== 'object') return base;

  const seasonId: SeasonId =
    raw.seasonId && SEASON_ORDER.includes(raw.seasonId) ? raw.seasonId : base.seasonId;
  const activeFestivalId: HarborFestivalId | null =
    raw.activeFestivalId === null
      ? null
      : raw.activeFestivalId && FESTIVAL_ORDER.includes(raw.activeFestivalId)
        ? raw.activeFestivalId
        : base.activeFestivalId;
  const activeFactionWarId: FactionWarId =
    raw.activeFactionWarId && FACTION_WAR_ORDER.includes(raw.activeFactionWarId)
      ? raw.activeFactionWarId
      : base.activeFactionWarId;

  const worldDay =
    typeof raw.worldDay === 'number' && Number.isFinite(raw.worldDay) && raw.worldDay >= 1
      ? Math.floor(raw.worldDay)
      : base.worldDay;
  const seasonDay =
    typeof raw.seasonDay === 'number' && Number.isFinite(raw.seasonDay)
      ? Math.max(1, Math.min(DAYS_PER_SEASON, Math.floor(raw.seasonDay)))
      : base.seasonDay;

  const activeEvents: ActiveDirectorEvent[] = Array.isArray(raw.activeEvents)
    ? raw.activeEvents
        .filter(
          (ev): ev is ActiveDirectorEvent =>
            Boolean(ev) &&
            typeof ev.instanceId === 'string' &&
            WORLD_EVENT_KINDS.includes(ev.kind) &&
            typeof ev.x === 'number' &&
            Number.isFinite(ev.x) &&
            typeof ev.z === 'number' &&
            Number.isFinite(ev.z) &&
            typeof ev.remainingSec === 'number' &&
            ev.remainingSec > 0 &&
            !ev.completed,
        )
        .slice(0, MAX_CONCURRENT_WORLD_EVENTS)
    : base.activeEvents;

  const completedEventLog = Array.isArray(raw.completedEventLog)
    ? raw.completedEventLog
        .filter((rec) => rec && typeof rec.instanceId === 'string' && typeof rec.title === 'string')
        .slice(0, 40)
    : [];

  const bossDefeats: Record<WorldBossId, number> = {
    leviathan:
      typeof raw.bossDefeats?.leviathan === 'number' && Number.isFinite(raw.bossDefeats.leviathan)
        ? Math.max(0, Math.floor(raw.bossDefeats.leviathan))
        : 0,
    ghost_admiral:
      typeof raw.bossDefeats?.ghost_admiral === 'number' && Number.isFinite(raw.bossDefeats.ghost_admiral)
        ? Math.max(0, Math.floor(raw.bossDefeats.ghost_admiral))
        : 0,
    ancient_colossus:
      typeof raw.bossDefeats?.ancient_colossus === 'number' && Number.isFinite(raw.bossDefeats.ancient_colossus)
        ? Math.max(0, Math.floor(raw.bossDefeats.ancient_colossus))
        : 0,
  };

  return {
    schemaVersion: 1,
    syncMode: 'local_singleplayer',
    worldDay,
    seasonId,
    seasonDay,
    seasonElapsedSec:
      typeof raw.seasonElapsedSec === 'number' && Number.isFinite(raw.seasonElapsedSec)
        ? Math.max(0, raw.seasonElapsedSec)
        : 0,
    activeFestivalId,
    festivalCycleId:
      typeof raw.festivalCycleId === 'string' && raw.festivalCycleId.length > 0
        ? raw.festivalCycleId
        : `day_${worldDay}_${activeFestivalId ?? 'none'}`,
    festivalTaskProgress:
      typeof raw.festivalTaskProgress === 'number' && Number.isFinite(raw.festivalTaskProgress)
        ? Math.max(0, Math.floor(raw.festivalTaskProgress))
        : 0,
    claimedFestivalCycles: Array.isArray(raw.claimedFestivalCycles)
      ? raw.claimedFestivalCycles.filter((s): s is string => typeof s === 'string').slice(-32)
      : [],
    activeFactionWarId,
    factionWarProgress:
      typeof raw.factionWarProgress === 'number' && Number.isFinite(raw.factionWarProgress)
        ? Math.max(0, Math.floor(raw.factionWarProgress))
        : 0,
    resolvedFactionWarCount:
      typeof raw.resolvedFactionWarCount === 'number' && Number.isFinite(raw.resolvedFactionWarCount)
        ? Math.max(0, Math.floor(raw.resolvedFactionWarCount))
        : 0,
    activeEvents,
    eventCooldowns:
      raw.eventCooldowns && typeof raw.eventCooldowns === 'object' ? { ...raw.eventCooldowns } : {},
    completedEventLog,
    trackedEventId:
      typeof raw.trackedEventId === 'string' &&
      activeEvents.some((ev) => ev.instanceId === raw.trackedEventId)
        ? raw.trackedEventId
        : activeEvents[0]?.instanceId ?? null,
    bossDefeats,
    claimedChallengeIds: Array.isArray(raw.claimedChallengeIds)
      ? raw.claimedChallengeIds.filter((c): c is LongTermChallengeId =>
          LONG_TERM_CHALLENGES.some((def) => def.id === c),
        )
      : [],
    claimedRewardIds: Array.isArray(raw.claimedRewardIds)
      ? raw.claimedRewardIds.filter((s): s is string => typeof s === 'string').slice(-120)
      : [],
    eventSequence:
      typeof raw.eventSequence === 'number' && Number.isFinite(raw.eventSequence)
        ? Math.max(1, Math.floor(raw.eventSequence))
        : base.eventSequence,
  };
}

export function buildDirectorEventInstance(
  kind: WorldEventKind,
  sequence: number,
  worldDay: number,
  x: number,
  z: number,
): ActiveDirectorEvent {
  const tpl = WORLD_EVENT_CATALOG[kind];
  const regionId = getRegionAtCoord(x, z);
  const regionName = WORLD_REGIONS[regionId]?.name ?? 'Open Ocean';
  return {
    instanceId: `ev_${kind}_${sequence}`,
    kind,
    title: tpl.title,
    subtitle: tpl.subtitle,
    difficulty: tpl.difficulty,
    regionId,
    regionName,
    x: Math.round(x),
    z: Math.round(z),
    radius: kind === 'kraken_attack' ? 56 : 36,
    objectiveText: tpl.objectiveText,
    progress: 0,
    targetCount: tpl.targetCount,
    rewardGold: tpl.rewardGold,
    rewardXp: tpl.rewardXp,
    rewardNote: tpl.rewardNote,
    remainingSec: tpl.durationSec,
    durationSec: tpl.durationSec,
    completed: false,
    rewardClaimed: false,
    spawnedDay: worldDay,
    beaconHex: tpl.beaconHex,
    factionId: tpl.factionId,
  };
}

export interface CalendarStepResult {
  dayChanged: boolean;
  seasonChanged: boolean;
  newSeasonId: SeasonId;
  festivalChanged: boolean;
  newFestivalId: HarborFestivalId | null;
  factionWarChanged: boolean;
  newFactionWarId: FactionWarId;
}

/** Advance saved game-time calendar, seasonal cycle, harbor festivals, and faction war rotations */
export function advanceWorldCalendar(
  state: LivingWorldState,
  dtSec: number,
): CalendarStepResult {
  const result: CalendarStepResult = {
    dayChanged: false,
    seasonChanged: false,
    newSeasonId: state.seasonId,
    festivalChanged: false,
    newFestivalId: state.activeFestivalId,
    factionWarChanged: false,
    newFactionWarId: state.activeFactionWarId,
  };
  if (dtSec <= 0) return result;

  state.seasonElapsedSec += dtSec;
  while (state.seasonElapsedSec >= SECONDS_PER_WORLD_DAY) {
    state.seasonElapsedSec -= SECONDS_PER_WORLD_DAY;
    state.worldDay += 1;
    state.seasonDay += 1;
    result.dayChanged = true;

    if (state.seasonDay > DAYS_PER_SEASON) {
      state.seasonDay = 1;
      const nextIdx = (SEASON_ORDER.indexOf(state.seasonId) + 1) % SEASON_ORDER.length;
      state.seasonId = SEASON_ORDER[nextIdx];
      result.seasonChanged = true;
      result.newSeasonId = state.seasonId;
    }

    // Harbor festival rotates every 2 in-game days
    const festIndex = Math.floor((state.worldDay - 1) / 2) % FESTIVAL_ORDER.length;
    const desiredFestival = FESTIVAL_ORDER[festIndex];
    const desiredCycleId = `cycle_${Math.floor((state.worldDay - 1) / 2)}_${desiredFestival}`;
    if (desiredCycleId !== state.festivalCycleId) {
      state.activeFestivalId = desiredFestival;
      state.festivalCycleId = desiredCycleId;
      state.festivalTaskProgress = 0;
      result.festivalChanged = true;
      result.newFestivalId = desiredFestival;
    }

    // Faction war rotates every 3 in-game days
    const warIdx = Math.floor((state.worldDay - 1) / 3) % FACTION_WAR_ORDER.length;
    const desiredWar = FACTION_WAR_ORDER[warIdx];
    if (desiredWar !== state.activeFactionWarId) {
      state.activeFactionWarId = desiredWar;
      state.factionWarProgress = 0;
      result.factionWarChanged = true;
      result.newFactionWarId = desiredWar;
    }
  }

  return result;
}

/** Pick weather respecting current seasonal probability weights */
export function pickSeasonalWeather(seasonId: SeasonId, roll: number): WeatherKind {
  const weights = SEASONS[seasonId].weatherWeights;
  const order: WeatherKind[] = ['clear', 'cloudy', 'foggy', 'rain', 'storm'];
  const clamped = Math.max(0, Math.min(0.9999, roll));
  let acc = 0;
  for (const w of order) {
    acc += weights[w];
    if (clamped < acc) return w;
  }
  return 'clear';
}

export interface WorldEventDirectorContext {
  playerX: number;
  playerZ: number;
  playerLevel: number;
  weather: WeatherKind;
  unlockedRegions: RegionId[];
  rng?: () => number;
}

export interface WorldEventDirectorTickResult {
  spawnedEvent: ActiveDirectorEvent | null;
  expiredEventTitles: string[];
}

/** Find a valid open-sea event position never inside islands, harbors, or right on top of the player */
export function findSafeDirectorEventLocation(
  kind: WorldEventKind,
  playerX: number,
  playerZ: number,
  unlockedRegions: RegionId[],
  rng: () => number = Math.random,
): { x: number; z: number } {
  const tpl = WORLD_EVENT_CATALOG[kind];
  const preferred = tpl.preferredRegion;
  const usePreferred =
    preferred && preferred !== 'sunken_kingdom' && unlockedRegions.includes(preferred);

  // Try region-flavored safe open-sea coordinates first
  if (usePreferred && preferred !== 'core_archipelago') {
    const reg = WORLD_REGIONS[preferred];
    for (let attempt = 0; attempt < 28; attempt++) {
      const ang = rng() * Math.PI * 2;
      const dist = 85 + rng() * Math.max(70, reg.radius * 0.58);
      const x = reg.centerX + Math.cos(ang) * dist;
      const z = reg.centerZ + Math.sin(ang) * dist;
      if (isSafeOpenSeaPoint(x, z, 28) && Math.hypot(x - playerX, z - playerZ) >= 65) {
        return { x, z };
      }
    }
  }

  // Fallback to reliable Core Archipelago open sea outside Tortuga harbor & islands
  const corePt = findSafeOpenSeaSpawn(playerX, playerZ, 85, 255, 36);
  if (corePt && isSafeOpenSeaPoint(corePt.x, corePt.z, 22)) {
    return corePt;
  }
  return { x: 86, z: 165 };
}

/** Central World Event Director step: decrements timers, cleans expired events, and spawns context-aware events */
export function tickWorldEventDirector(
  state: LivingWorldState,
  ctx: WorldEventDirectorContext,
  dtSec: number,
): WorldEventDirectorTickResult {
  const result: WorldEventDirectorTickResult = {
    spawnedEvent: null,
    expiredEventTitles: [],
  };
  if (dtSec <= 0) return result;

  // Decrement event cooldowns
  for (const kind of WORLD_EVENT_KINDS) {
    const cd = state.eventCooldowns[kind];
    if (typeof cd === 'number' && cd > 0) {
      state.eventCooldowns[kind] = Math.max(0, cd - dtSec);
    }
  }

  // Decrement remaining timers & prune expired/completed events
  const surviving: ActiveDirectorEvent[] = [];
  for (const ev of state.activeEvents) {
    if (ev.completed) continue;
    ev.remainingSec = Math.max(0, ev.remainingSec - dtSec);
    if (ev.remainingSec <= 0) {
      result.expiredEventTitles.push(ev.title);
    } else {
      surviving.push(ev);
    }
  }
  state.activeEvents = surviving;

  if (
    state.trackedEventId &&
    !state.activeEvents.some((ev) => ev.instanceId === state.trackedEventId)
  ) {
    state.trackedEventId = state.activeEvents[0]?.instanceId ?? null;
  }

  // Spawn new context-aware event if below concurrency cap
  if (state.activeEvents.length < MAX_CONCURRENT_WORLD_EVENTS) {
    const rng = ctx.rng ?? Math.random;
    const season = SEASONS[state.seasonId];
    const activeKinds = new Set(state.activeEvents.map((e) => e.kind));

    const candidates: Array<{ kind: WorldEventKind; weight: number }> = [];
    for (const kind of WORLD_EVENT_KINDS) {
      if (activeKinds.has(kind)) continue;
      if ((state.eventCooldowns[kind] ?? 0) > 0) continue;
      const tpl = WORLD_EVENT_CATALOG[kind];
      if (ctx.playerLevel < tpl.minLevel) continue;

      let weight = 1.0;
      const seasonMult = season.eventWeightMultipliers[kind];
      if (seasonMult) weight *= seasonMult;

      // Weather synergy
      if (kind === 'ghost_fleet_sighting' && ctx.weather === 'foggy') weight *= 1.8;
      if (kind === 'kraken_attack' && (ctx.weather === 'storm' || ctx.weather === 'rain')) {
        weight *= 1.75;
      }
      if (kind === 'merchant_convoy_rescue' && ctx.weather === 'clear') weight *= 1.4;
      if (kind === 'volcanic_eruption' && ctx.unlockedRegions.includes('ashen_frontier')) {
        weight *= 1.3;
      }

      candidates.push({ kind, weight });
    }

    if (candidates.length > 0) {
      const totalWeight = candidates.reduce((sum, c) => sum + c.weight, 0);
      let pickRoll = rng() * totalWeight;
      let chosenKind = candidates[0].kind;
      for (const c of candidates) {
        pickRoll -= c.weight;
        if (pickRoll <= 0) {
          chosenKind = c.kind;
          break;
        }
      }

      const pos = findSafeDirectorEventLocation(
        chosenKind,
        ctx.playerX,
        ctx.playerZ,
        ctx.unlockedRegions,
        rng,
      );
      state.eventSequence += 1;
      const spawned = buildDirectorEventInstance(
        chosenKind,
        state.eventSequence,
        state.worldDay,
        pos.x,
        pos.z,
      );
      state.activeEvents.push(spawned);
      state.eventCooldowns[chosenKind] = WORLD_EVENT_CATALOG[chosenKind].cooldownSec;
      if (!state.trackedEventId) {
        state.trackedEventId = spawned.instanceId;
      }
      result.spawnedEvent = spawned;
    }
  }

  return result;
}

/** Advance a specific active director event and claim its reward once upon completion */
export function advanceAndClaimWorldEvent(
  progression: ProgressionState,
  instanceId: string,
  delta = 1,
): {
  completedNow: boolean;
  rewardGold: number;
  rewardXp: number;
  eventTitle?: string;
  duplicateBlocked?: boolean;
} {
  const lw = progression.livingWorld;
  const ev = lw.activeEvents.find((e) => e.instanceId === instanceId);
  if (!ev) return { completedNow: false, rewardGold: 0, rewardXp: 0 };

  if (ev.rewardClaimed || lw.claimedRewardIds.includes(instanceId)) {
    return { completedNow: false, rewardGold: 0, rewardXp: 0, duplicateBlocked: true };
  }

  ev.progress = Math.min(ev.targetCount, ev.progress + Math.max(1, delta));
  if (ev.progress < ev.targetCount) {
    return { completedNow: false, rewardGold: 0, rewardXp: 0 };
  }

  ev.completed = true;
  ev.rewardClaimed = true;
  lw.claimedRewardIds.push(instanceId);
  progression.gold += ev.rewardGold;
  progression.xp += ev.rewardXp;
  if (progression.society?.profile) {
    progression.society.profile.totalGoldEarned += ev.rewardGold;
  }

  lw.completedEventLog.unshift({
    instanceId: ev.instanceId,
    kind: ev.kind,
    title: ev.title,
    seasonId: lw.seasonId,
    completedDay: lw.worldDay,
    rewardGold: ev.rewardGold,
    rewardXp: ev.rewardXp,
    completedAt: Date.now(),
  });
  lw.completedEventLog = lw.completedEventLog.slice(0, 40);

  // Remove completed event from active list cleanly
  lw.activeEvents = lw.activeEvents.filter((e) => e.instanceId !== instanceId);
  if (lw.trackedEventId === instanceId) {
    lw.trackedEventId = lw.activeEvents[0]?.instanceId ?? null;
  }

  return {
    completedNow: true,
    rewardGold: ev.rewardGold,
    rewardXp: ev.rewardXp,
    eventTitle: ev.title,
  };
}

/** Progress and claim the active Harbor Festival interactive activity (strictly once per festival cycle) */
export function participateInHarborFestival(
  progression: ProgressionState,
  delta = 1,
): {
  completedNow: boolean;
  alreadyClaimed: boolean;
  festivalName: string;
  rewardGold: number;
  rewardXp: number;
  message: string;
} {
  const lw = progression.livingWorld;
  if (!lw.activeFestivalId) {
    return {
      completedNow: false,
      alreadyClaimed: false,
      festivalName: 'No Active Festival',
      rewardGold: 0,
      rewardXp: 0,
      message: 'No harbor festival is currently active.',
    };
  }

  const cfg = HARBOR_FESTIVALS[lw.activeFestivalId];
  if (lw.claimedFestivalCycles.includes(lw.festivalCycleId)) {
    return {
      completedNow: false,
      alreadyClaimed: true,
      festivalName: cfg.name,
      rewardGold: 0,
      rewardXp: 0,
      message: `You already claimed the ${cfg.name} reward this festival cycle.`,
    };
  }

  lw.festivalTaskProgress = Math.min(cfg.taskTarget, lw.festivalTaskProgress + Math.max(1, delta));
  if (lw.festivalTaskProgress < cfg.taskTarget) {
    return {
      completedNow: false,
      alreadyClaimed: false,
      festivalName: cfg.name,
      rewardGold: 0,
      rewardXp: 0,
      message: `${cfg.taskTitle}: ${lw.festivalTaskProgress}/${cfg.taskTarget}`,
    };
  }

  lw.claimedFestivalCycles.push(lw.festivalCycleId);
  progression.gold += cfg.rewardGold;
  progression.xp += cfg.rewardXp;
  if (progression.society?.profile) {
    progression.society.profile.totalGoldEarned += cfg.rewardGold;
  }

  return {
    completedNow: true,
    alreadyClaimed: false,
    festivalName: cfg.name,
    rewardGold: cfg.rewardGold,
    rewardXp: cfg.rewardXp,
    message: `${cfg.name} complete! Earned +${cfg.rewardGold} gold & +${cfg.rewardXp} XP.`,
  };
}

/** Progress active regional faction war and reward resolution */
export function progressActiveFactionWar(
  progression: ProgressionState,
  delta = 1,
): { resolvedNow: boolean; warName: string; rewardGold: number; rewardXp: number } {
  const lw = progression.livingWorld;
  const war = FACTION_WARS[lw.activeFactionWarId];
  lw.factionWarProgress = Math.min(war.targetCount, lw.factionWarProgress + Math.max(1, delta));
  const claimKey = `war_day_${lw.worldDay}_${war.id}_${lw.resolvedFactionWarCount}`;
  if (lw.factionWarProgress >= war.targetCount && !lw.claimedRewardIds.includes(claimKey)) {
    lw.claimedRewardIds.push(claimKey);
    lw.resolvedFactionWarCount += 1;
    lw.factionWarProgress = 0;
    progression.gold += war.rewardGold;
    progression.xp += war.rewardXp;
    // Rotate to next faction conflict cleanly
    const nextIdx = (FACTION_WAR_ORDER.indexOf(lw.activeFactionWarId) + 1) % FACTION_WAR_ORDER.length;
    lw.activeFactionWarId = FACTION_WAR_ORDER[nextIdx];
    return {
      resolvedNow: true,
      warName: war.name,
      rewardGold: war.rewardGold,
      rewardXp: war.rewardXp,
    };
  }
  return { resolvedNow: false, warName: war.name, rewardGold: 0, rewardXp: 0 };
}

/** Bounded dynamic economy price modifier driven by Season + Harbor Festival + Faction War */
export function getLivingWorldPriceModifier(
  livingWorld: LivingWorldState | undefined,
  portId: PortId,
  goodId: TradeGoodId,
): { multiplier: number; reason: string | null } {
  if (!livingWorld) return { multiplier: 1.0, reason: null };

  let mult = 1.0;
  const reasons: string[] = [];

  // Seasonal trade pulse
  const season = SEASONS[livingWorld.seasonId];
  if (livingWorld.seasonId === 'golden_current' && (goodId === 'exotic_goods' || goodId === 'cloth')) {
    mult *= 1.12;
    reasons.push('Golden Current Demand');
  } else if (
    livingWorld.seasonId === 'monsoon_reign' &&
    (goodId === 'wood' || goodId === 'food' || goodId === 'ship_supplies')
  ) {
    mult *= 1.14;
    reasons.push('Monsoon Supply Shortage');
  } else if (livingWorld.seasonId === 'haunted_tide' && goodId === 'ancient_artifacts') {
    mult *= 1.15;
    reasons.push('Haunted Tide Relic Surge');
  } else if (
    livingWorld.seasonId === 'tidal_bloom' &&
    (goodId === 'sunken_coral' || goodId === 'spiced_fish')
  ) {
    mult *= 1.1;
    reasons.push('Tidal Bloom Harvest');
  }

  // Active Harbor Festival demand boost at host port
  if (livingWorld.activeFestivalId) {
    const fest = HARBOR_FESTIVALS[livingWorld.activeFestivalId];
    if (fest.portId === portId) {
      mult *= 1 + fest.tradeBonusPct / 200; // gentle bounded +5%..+8% demand premium
      reasons.push(`${fest.name}`);
    }
  }

  // Active Faction War supply disruption
  const war = FACTION_WARS[livingWorld.activeFactionWarId];
  if (war.affectedPortId === portId && war.targetGoodId === goodId) {
    mult *= war.priceMultiplier;
    reasons.push(war.conditionLabel);
  }

  // Strictly bounded [0.8, 1.32] to keep trade balanced and prevent runaway inflation
  const bounded = Math.max(0.8, Math.min(1.32, mult));
  return {
    multiplier: bounded,
    reason: reasons.length > 0 ? reasons.join(' · ') : season.name,
  };
}

/* ======================== WORLD BOSS A: THE LEVIATHAN (4-PHASE STATE MACHINE) ======================== */

export function createLeviathanBossState(homeX = 110, homeZ = 215): LeviathanBossState {
  return {
    active: false,
    alive: true,
    x: homeX,
    y: -4.2,
    z: homeZ,
    homeX,
    homeZ,
    heading: 0,
    orbitAngle: 0,
    hp: 620,
    maxHp: 620,
    phase: 'dormant',
    phaseNumber: 1,
    phaseTimer: 0,
    attackCooldown: 3.0,
    hitFlash: 0,
    weakPointExposed: false,
    tentaclesRaised: 0,
    surgeWaveProgress: 0,
    telegraphLabel: null,
  };
}

export function activateLeviathanBoss(
  boss: LeviathanBossState,
  spawnX: number,
  spawnZ: number,
): void {
  boss.active = true;
  boss.alive = true;
  boss.homeX = spawnX;
  boss.homeZ = spawnZ;
  boss.x = spawnX;
  boss.z = spawnZ;
  boss.y = -0.35;
  boss.hp = boss.maxHp;
  boss.phase = 'circling';
  boss.phaseNumber = 1;
  boss.phaseTimer = 4.2;
  boss.attackCooldown = 2.6;
  boss.hitFlash = 0;
  boss.weakPointExposed = false;
  boss.tentaclesRaised = 0;
  boss.surgeWaveProgress = 0;
  boss.telegraphLabel = 'THE LEVIATHAN CIRCLES YOUR HULL — PREPARE CANNONS!';
}

export interface LeviathanStepResult {
  shipHullDamage: number;
  waterSplashTriggered: boolean;
  enteredFrenzy: boolean;
  telegraphLabel: string | null;
}

export function stepLeviathanBoss(
  boss: LeviathanBossState,
  shipX: number,
  shipZ: number,
  dt: number,
): LeviathanStepResult {
  const res: LeviathanStepResult = {
    shipHullDamage: 0,
    waterSplashTriggered: false,
    enteredFrenzy: false,
    telegraphLabel: null,
  };
  if (!boss.active || !boss.alive || boss.phase === 'defeated') return res;

  boss.hitFlash = Math.max(0, boss.hitFlash - dt);
  const dx = shipX - boss.x;
  const dz = shipZ - boss.z;
  const distToShip = Math.hypot(dx, dz);

  // Check Phase 4 Abyssal Frenzy threshold (<= 30% HP)
  const isFrenzyHp = boss.hp <= boss.maxHp * 0.3;
  if (isFrenzyHp && boss.phaseNumber < 4 && boss.phase !== 'abyssal_frenzy') {
    boss.phase = 'abyssal_frenzy';
    boss.phaseNumber = 4;
    boss.phaseTimer = 3.2;
    boss.weakPointExposed = true;
    res.enteredFrenzy = true;
  }

  // Orbit around encounter zone / ship
  const orbitRate = boss.phase === 'abyssal_frenzy' ? 0.72 : boss.phase === 'weakpoint_exposed' ? 0.2 : 0.45;
  boss.orbitAngle += orbitRate * dt;
  const anchorX = distToShip < 130 ? shipX : boss.homeX;
  const anchorZ = distToShip < 130 ? shipZ : boss.homeZ;
  const orbitR = boss.phase === 'tentacle_surge' ? 24 : boss.phase === 'abyssal_frenzy' ? 22 : 34;

  const targetX = anchorX + Math.cos(boss.orbitAngle) * orbitR;
  const targetZ = anchorZ + Math.sin(boss.orbitAngle) * orbitR;
  const moveSpeed = boss.phase === 'abyssal_frenzy' ? 14 : 9.5;
  const mx = targetX - boss.x;
  const mz = targetZ - boss.z;
  const mDist = Math.hypot(mx, mz);
  if (mDist > 0.25) {
    boss.x += (mx / mDist) * Math.min(mDist, moveSpeed * dt);
    boss.z += (mz / mDist) * Math.min(mDist, moveSpeed * dt);
    boss.heading = Math.atan2(mx, mz);
  }

  if (boss.phase === 'circling') {
    boss.phaseNumber = 1;
    boss.weakPointExposed = false;
    boss.tentaclesRaised = Math.max(0, boss.tentaclesRaised - dt * 1.4);
    boss.surgeWaveProgress = 0;
    boss.y = -0.35 + Math.sin(boss.orbitAngle * 3) * 0.3;
    boss.phaseTimer -= dt;
    boss.telegraphLabel = 'PHASE 1 · CIRCLING — KEEP BROADSIDE ALIGNED';
    if (boss.phaseTimer <= 0 && distToShip < 115) {
      boss.phase = 'tentacle_surge';
      boss.phaseNumber = 2;
      boss.phaseTimer = 2.4;
      boss.surgeWaveProgress = 0.05;
    }
  } else if (boss.phase === 'tentacle_surge') {
    boss.phaseNumber = 2;
    boss.weakPointExposed = false;
    boss.tentaclesRaised = Math.min(1, boss.tentaclesRaised + dt * 1.6);
    boss.surgeWaveProgress = Math.min(1, boss.surgeWaveProgress + dt * 0.42);
    boss.y = 0.35;
    boss.phaseTimer -= dt;
    boss.telegraphLabel = 'PHASE 2 · TENTACLE SURGE — STEER AWAY FROM VORTEX!';
    if (boss.phaseTimer <= 0) {
      res.waterSplashTriggered = true;
      if (distToShip < 34) {
        res.shipHullDamage = 18;
      }
      boss.phase = 'weakpoint_exposed';
      boss.phaseNumber = 3;
      boss.phaseTimer = 4.6;
      boss.weakPointExposed = true;
      boss.surgeWaveProgress = 0;
    }
  } else if (boss.phase === 'weakpoint_exposed') {
    boss.phaseNumber = 3;
    boss.weakPointExposed = true;
    boss.tentaclesRaised = Math.max(0.25, boss.tentaclesRaised - dt * 0.8);
    boss.y = 0.95;
    boss.phaseTimer -= dt;
    boss.telegraphLabel = 'PHASE 3 · GLOWING WEAK POINTS EXPOSED — FIRE CANNONS (1.6× DMG)!';
    if (boss.phaseTimer <= 0) {
      boss.phase = 'circling';
      boss.phaseNumber = 1;
      boss.phaseTimer = 3.8;
      boss.weakPointExposed = false;
    }
  } else if (boss.phase === 'abyssal_frenzy') {
    boss.phaseNumber = 4;
    boss.weakPointExposed = true;
    boss.tentaclesRaised = 1;
    boss.y = 0.65 + Math.sin(boss.orbitAngle * 5) * 0.35;
    boss.surgeWaveProgress = (boss.surgeWaveProgress + dt * 0.55) % 1;
    boss.phaseTimer -= dt;
    boss.telegraphLabel = 'PHASE 4 · ABYSSAL FRENZY — WEAK POINTS EXPOSED, BRACE FOR SURGE!';
    if (boss.phaseTimer <= 0) {
      res.waterSplashTriggered = true;
      if (distToShip < 38) {
        res.shipHullDamage = 22;
      }
      boss.phaseTimer = 3.1;
    }
  }

  res.telegraphLabel = boss.telegraphLabel;
  return res;
}

export function damageLeviathanBoss(
  boss: LeviathanBossState,
  rawCannonDamage: number,
): {
  dealt: number;
  weakPointBonus: boolean;
  enteredFrenzy: boolean;
  defeatedNow: boolean;
} {
  if (!boss.active || !boss.alive || rawCannonDamage <= 0) {
    return { dealt: 0, weakPointBonus: false, enteredFrenzy: false, defeatedNow: false };
  }
  const weakPointBonus = boss.weakPointExposed;
  const dealt = Math.max(1, Math.round(rawCannonDamage * (weakPointBonus ? 1.6 : 1.0)));
  const wasFrenzy = boss.phaseNumber === 4;
  boss.hp = Math.max(0, boss.hp - dealt);
  boss.hitFlash = 0.24;

  let enteredFrenzy = false;
  if (!wasFrenzy && boss.hp > 0 && boss.hp <= boss.maxHp * 0.3) {
    boss.phase = 'abyssal_frenzy';
    boss.phaseNumber = 4;
    boss.phaseTimer = 3.0;
    boss.weakPointExposed = true;
    enteredFrenzy = true;
  }

  let defeatedNow = false;
  if (boss.hp <= 0) {
    boss.alive = false;
    boss.active = false;
    boss.phase = 'defeated';
    boss.weakPointExposed = false;
    boss.telegraphLabel = null;
    defeatedNow = true;
  }

  return { dealt, weakPointBonus, enteredFrenzy, defeatedNow };
}

/* ======================== LONG-TERM EXPLORATION CHALLENGES ======================== */

export function evaluateLongTermChallenges(
  progression: ProgressionState,
): LongTermChallengeProgress[] {
  const lw = progression.livingWorld;
  const maxFactionRep = Math.max(
    ...Object.values(progression.society?.reputation ?? { free_sailors: 0 }),
  );
  const friendlyFactions = Object.values(progression.society?.reputation ?? {}).filter(
    (v) => v >= 25,
  ).length;

  const progressMap: Record<LongTermChallengeId, number> = {
    master_explorer:
      progression.discoveredIslands.length + progression.logbook.discoveredSiteIds.length,
    master_trader:
      (progression.society?.profile?.tradeDealsCompleted ?? 0) +
      progression.logbook.merchantTrades,
    naval_legend:
      progression.stats.shipsSunk + progression.stats.shipsBoarded,
    monster_hunter:
      lw.bossDefeats.leviathan +
      (progression.stats.serpentDefeated ? 1 : 0) +
      (progression.frontier?.abyssalGuardianDefeated ? 1 : 0),
    treasure_seeker:
      progression.stats.treasuresFound +
      progression.logbook.discoveredShipwrecks +
      lw.completedEventLog.length,
    faction_champion:
      lw.resolvedFactionWarCount + friendlyFactions + (maxFactionRep >= 50 ? 1 : 0),
    storm_survivor:
      progression.logbook.stormsSurvived + lw.completedEventLog.length,
    abyssal_discoverer:
      (progression.frontier?.discoveredUnderwaterSites?.length ?? 0) +
      (progression.frontier?.collectedUnderwaterRelicIds?.length ?? 0),
  };

  return LONG_TERM_CHALLENGES.map((def) => {
    const current = Math.max(0, progressMap[def.id] ?? 0);
    const completed = current >= def.target;
    const claimed = lw.claimedChallengeIds.includes(def.id);
    return {
      ...def,
      current,
      completed,
      claimed,
    };
  });
}

export function claimLongTermChallenge(
  progression: ProgressionState,
  challengeId: LongTermChallengeId,
): { claimed: boolean; message: string; rewardGold: number; rewardXp: number } {
  const evaluated = evaluateLongTermChallenges(progression).find((c) => c.id === challengeId);
  if (!evaluated) {
    return { claimed: false, message: 'Challenge not found.', rewardGold: 0, rewardXp: 0 };
  }
  if (evaluated.claimed) {
    return { claimed: false, message: 'Reward already claimed.', rewardGold: 0, rewardXp: 0 };
  }
  if (!evaluated.completed) {
    return {
      claimed: false,
      message: `Progress ${evaluated.current}/${evaluated.target} ${evaluated.unitLabel} required.`,
      rewardGold: 0,
      rewardXp: 0,
    };
  }
  progression.livingWorld.claimedChallengeIds.push(challengeId);
  progression.gold += evaluated.rewardGold;
  progression.xp += evaluated.rewardXp;
  if (progression.society?.profile) {
    progression.society.profile.totalGoldEarned += evaluated.rewardGold;
  }
  return {
    claimed: true,
    message: `${evaluated.title} claimed! +${evaluated.rewardGold} gold & +${evaluated.rewardXp} XP.`,
    rewardGold: evaluated.rewardGold,
    rewardXp: evaluated.rewardXp,
  };
}

export function buildLivingWorldHudSummary(
  lw: LivingWorldState,
  leviathan: LeviathanBossState,
): LivingWorldHudSummary {
  const season = SEASONS[lw.seasonId];
  const fest = lw.activeFestivalId ? HARBOR_FESTIVALS[lw.activeFestivalId] : null;
  const war = FACTION_WARS[lw.activeFactionWarId];
  return {
    syncMode: lw.syncMode,
    worldDay: lw.worldDay,
    seasonId: lw.seasonId,
    seasonName: season.name,
    seasonAccentHex: season.accentHex,
    seasonDay: lw.seasonDay,
    daysPerSeason: DAYS_PER_SEASON,
    seasonBonusLabel: season.featuredBonusLabel,
    activeFestivalId: lw.activeFestivalId,
    activeFestivalName: fest?.name ?? null,
    activeFestivalTaskLabel: fest?.taskTitle ?? null,
    festivalTaskProgress: lw.festivalTaskProgress,
    festivalTaskTarget: fest?.taskTarget ?? 1,
    festivalRewardClaimed: lw.claimedFestivalCycles.includes(lw.festivalCycleId),
    activeFactionWarId: lw.activeFactionWarId,
    activeFactionWarName: war.name,
    economyConditionLabel: war.conditionLabel,
    activeEvents: lw.activeEvents,
    trackedEventId: lw.trackedEventId,
    bossDefeats: { ...lw.bossDefeats },
    leviathanActive: leviathan.active,
    leviathanX: leviathan.x,
    leviathanZ: leviathan.z,
    leviathanAlive: leviathan.alive,
    completedEventCount: lw.completedEventLog.length,
  };
}
