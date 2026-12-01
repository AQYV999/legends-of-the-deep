import type {
  AccordChapterId,
  AccordChapterSpec,
  AccordChoiceId,
  AccordChoiceSpec,
  AccordEndingId,
  AccordEndingSpec,
  ActiveTreatyRecord,
  DiplomaticActionId,
  InternationalTradeContractSpec,
  MaritimeLegalStatus,
  PoliticalConflictSpec,
  PoliticalPowerId,
  PoliticalPowerSpec,
  PoliticalRelationStatus,
  PowerRelationshipRecord,
  RegionalWorldState,
  SevenSeaId,
  SevenSeaSpec,
  SevenSeasHudSummary,
  SevenSeasLeaderSpec,
  SevenSeasState,
  TreatyType,
} from './sevenSeasTypes';
import type { FactionId, PortId, ProgressionState, TradeGoodId } from './types';

/* ======================== 1. THE SEVEN SEAS WORLD ======================== */

export const SEVEN_SEAS: Record<SevenSeaId, SevenSeaSpec> = {
  crown_sea: {
    id: 'crown_sea',
    numeral: 'Sea I',
    name: 'The Crown Sea',
    subtitle: 'Royal Admiralty Heartlands & Western Approaches',
    controllingPowerId: 'crown_of_crownfall',
    capitalName: 'Crownfall Grand Market',
    capitalPortId: 'crownfall',
    mappedRegionIds: ['crownfall_coast'],
    islandIds: ['crownfall', 'forgotten_fortress'],
    portIds: ['crownfall', 'forgotten_fortress'],
    centerX: -395,
    centerZ: -55,
    radius: 250,
    territoryHex: '#2563eb',
    accentHex: '#60a5fa',
    cultureSummary:
      'Disciplined royal harbors, brass-domed shipyards, and limestone coastal fortresses governed by maritime charters.',
    politicalIdentity: 'Order, military strength, maritime law, and territorial control.',
    uniqueShipClass: 'Royal Sovereign First-Rate',
    localConflictSummary:
      'Crownfall tariffs and Royal Navy patrol sweeps have sparked a commercial standoff with Free Port captains.',
    regionalStoryline:
      'Balance Queen Isolde Vance’s mandate for maritime law against rising colonial resentment across the outer seas.',
    exports: ['weapons', 'metal', 'ship_supplies', 'cloth'],
    imports: ['volcanic_obsidian', 'sunken_coral', 'exotic_goods', 'northern_timber'],
  },
  freewater_expanse: {
    id: 'freewater_expanse',
    numeral: 'Sea II',
    name: 'The Freewater Expanse',
    subtitle: 'Independent Harbors, Pirate Coves & Smuggler Lanes',
    controllingPowerId: 'free_port_confederation',
    secondaryPowerId: 'pirate_lords',
    capitalName: 'Tortuga Harbor',
    capitalPortId: 'tortuga',
    mappedRegionIds: ['core_archipelago', 'shattered_archipelago'],
    islandIds: ['tortuga', 'whispering_cove', 'skull_reach'],
    portIds: ['tortuga', 'whispering_cove'],
    centerX: 165,
    centerZ: 15,
    radius: 240,
    territoryHex: '#dc2626',
    accentHex: '#f87171',
    cultureSummary:
      'Lantern-lit wooden quays, independent tavern councils, hidden reef channels, and captains loyal to no throne.',
    politicalIdentity: 'Independence, freedom, opportunity, and fragile pirate-port alliances.',
    uniqueShipClass: 'Freewater Raider Brigantine',
    localConflictSummary:
      'Naval blockades and merchant customs fees threaten Tortuga’s neutrality and divide Confederation captains from Pirate Lords.',
    regionalStoryline:
      'Help Councilor Tomas Corvo preserve Free Port sovereignty without surrendering the sea lanes to anarchy.',
    exports: ['rum', 'sunken_coral', 'exotic_goods'],
    imports: ['weapons', 'ship_supplies', 'food', 'wood'],
  },
  golden_reach: {
    id: 'golden_reach',
    numeral: 'Sea III',
    name: 'The Golden Reach',
    subtitle: 'Mercantile Straits & Commercial Archipelago',
    controllingPowerId: 'golden_merchant_league',
    capitalName: 'Golden Cove Trading Post',
    capitalPortId: 'skull_island',
    mappedRegionIds: ['core_archipelago', 'shattered_archipelago'],
    islandIds: ['skull_island', 'palm_haven'],
    portIds: ['skull_island', 'palm_haven'],
    centerX: 350,
    centerZ: 195,
    radius: 225,
    territoryHex: '#d97706',
    accentHex: '#fbbf24',
    cultureSummary:
      'Bustling warehouse districts, spice exchanges, convoy registries, and gilded merchantmen sailing between sunny straits.',
    politicalIdentity: 'Commerce, wealth, economic influence, and binding trade charters.',
    uniqueShipClass: 'Golden Galleon Merchantman',
    localConflictSummary:
      'Pirate raids along Palm Haven Strait have driven up insurance tolls and pushed the League toward monopoly contracts.',
    regionalStoryline:
      'Decide whether Arch-Factor Helena Vane’s consolidated trade corridors bring prosperity or crush independent merchants.',
    exports: ['food', 'cloth', 'wood', 'spiced_fish'],
    imports: ['metal', 'rum', 'ancient_artifacts', 'stormglass_crystal'],
  },
  frostbound_sea: {
    id: 'frostbound_sea',
    numeral: 'Sea IV',
    name: 'The Frostbound Sea',
    subtitle: 'Northern Ice Channels & Dominion Shipyards',
    controllingPowerId: 'northern_dominion',
    capitalName: 'New Haven & Frostbound Harbor',
    capitalPortId: 'new_haven',
    mappedRegionIds: ['far_meridian'],
    islandIds: ['frostbound_coast', 'new_haven'],
    portIds: ['new_haven'],
    centerX: -140,
    centerZ: 930,
    radius: 290,
    territoryHex: '#0284c7',
    accentHex: '#7dd3fc',
    cultureSummary:
      'Snow-draped fjords, heavy icebreaker timber yards, lantern beacons cutting sea fog, and fiercely self-reliant clans.',
    politicalIdentity: 'Survival, strategic northern resources, sovereignty, and naval resilience.',
    uniqueShipClass: 'Dominion Icebreaker Warship',
    localConflictSummary:
      'Southern fleets eye Frostbound timber and mineral veins while drift-ice narrows safe shipping corridors.',
    regionalStoryline:
      'Earn Jarl Astrid Halvorsen’s trust to protect northern convoys and negotiate fair southern recognition.',
    exports: ['northern_timber', 'deep_ambergris', 'metal'],
    imports: ['rum', 'food', 'cloth', 'volcanic_obsidian'],
  },
  stormglass_sea: {
    id: 'stormglass_sea',
    numeral: 'Sea V',
    name: 'The Stormglass Sea',
    subtitle: 'Crystalline Frontier & Observatory Reach',
    controllingPowerId: 'abyssal_order',
    capitalName: 'Veiled Sanctum & Stormglass Isle',
    capitalPortId: 'misty_island',
    mappedRegionIds: ['far_meridian', 'shattered_archipelago'],
    islandIds: ['stormglass_island', 'last_horizon', 'verdant_ruins', 'misty_island'],
    portIds: ['misty_island'],
    centerX: 350,
    centerZ: 950,
    radius: 280,
    territoryHex: '#7c3aed',
    accentHex: '#c4b5fd',
    cultureSummary:
      'Resonant stormglass spires, First Dynasty astronomical towers, lightning-lit shoals, and secretive scholarly lodges.',
    politicalIdentity: 'Exploration, arcane navigation, ancient discovery, and guarded knowledge.',
    uniqueShipClass: 'Stormglass Astrolabe Schooner',
    localConflictSummary:
      'Rival royal and merchant expeditions are racing the Abyssal Order to claim First Dynasty navigation crystals.',
    regionalStoryline:
      'Uncover whether Archivist Malakor Vey seeks to safeguard the oceans or monopolize First Dynasty secrets.',
    exports: ['stormglass_crystal', 'maritime_instruments', 'exotic_goods'],
    imports: ['ship_supplies', 'cloth', 'food', 'metal'],
  },
  sunken_realm: {
    id: 'sunken_realm',
    numeral: 'Sea VI',
    name: 'The Sunken Realm',
    subtitle: 'Drowned Cities of the First Dynasty',
    controllingPowerId: 'sunken_legacy',
    capitalName: 'The Lost Capital & Sunken Gardens',
    capitalPortId: null,
    mappedRegionIds: ['sunken_kingdom'],
    islandIds: [],
    portIds: [],
    centerX: 215,
    centerZ: 425,
    radius: 170,
    territoryHex: '#0d9488',
    accentHex: '#2dd4bf',
    cultureSummary:
      'Sunlit coral terraces, submerged limestone colonnades, ancient hydraulic temples, and living marine sanctuaries.',
    politicalIdentity: 'Ancient memory, preservation, isolation, and the forgotten laws of the First Dynasty.',
    uniqueShipClass: 'Diving Bell Expedition Cutter',
    localConflictSummary:
      'Surface powers plunder sunken temples for weapons and prestige, disturbing ancient seals left behind before the Deluge.',
    regionalStoryline:
      'Piece together submerged archives from the Sunken Gardens and Coral Veil to hear the Echo of Archon Thalassa.',
    exports: ['sunken_coral', 'ancient_artifacts'],
    imports: ['ship_supplies', 'maritime_instruments'],
  },
  abyssal_frontier: {
    id: 'abyssal_frontier',
    numeral: 'Sea VII',
    name: 'The Abyssal Frontier',
    subtitle: 'Deep Trenches, Volcanic Calderas & The Heart Below',
    controllingPowerId: 'abyssal_order',
    secondaryPowerId: 'sunken_legacy',
    capitalName: 'The Drowned Cathedral & Ashen Outpost',
    capitalPortId: 'ashen_frontier',
    mappedRegionIds: ['ashen_frontier', 'sunken_kingdom'],
    islandIds: ['ashen_frontier'],
    portIds: ['ashen_frontier'],
    centerX: -120,
    centerZ: 560,
    radius: 260,
    territoryHex: '#4338ca',
    accentHex: '#818cf8',
    cultureSummary:
      'Basalt trenches, thermal vents, volcanic obsidian shores, and the sunken cathedral anchoring the Heart of the Abyss.',
    politicalIdentity: 'Uncharted peril, ancient reckoning, and the final boundary of mortal empires.',
    uniqueShipClass: 'Abyssal Dreadnought & Deep-Sea Bell Rig',
    localConflictSummary:
      'Every major power covets the Heart of the Abyss—yet none realize waking it without accord repeats the First Dynasty’s fall.',
    regionalStoryline:
      'Bring the truth of the Forgotten Legacy to the Seven Seas summit and decide the fate of the ocean.',
    exports: ['volcanic_obsidian', 'ancient_artifacts', 'deep_ambergris'],
    imports: ['food', 'wood', 'ship_supplies', 'northern_timber'],
  },
};

export const SEVEN_SEA_ORDER: SevenSeaId[] = [
  'crown_sea',
  'freewater_expanse',
  'golden_reach',
  'frostbound_sea',
  'stormglass_sea',
  'sunken_realm',
  'abyssal_frontier',
];

export function getSevenSeaForPort(portId: PortId): SevenSeaId {
  for (const seaId of SEVEN_SEA_ORDER) {
    if (SEVEN_SEAS[seaId].portIds.includes(portId)) return seaId;
  }
  return 'freewater_expanse';
}

export function getSevenSeaAtCoord(x: number, z: number, underwaterDepth = 0): SevenSeaId {
  // Deep diving inside Blackwater Trench / Leviathan Graveyard / Drowned Cathedral -> Sea VII
  if (underwaterDepth >= 24 && z >= 490 && z <= 730 && x >= 55 && x <= 465) {
    return 'abyssal_frontier';
  }
  // Sunken Kingdom / Coral Veil / Sunken Gardens -> Sea VI
  if (z >= 325 && z <= 525 && x >= 110 && x <= 350) {
    return 'sunken_realm';
  }
  // Deep trenches & Ashen Caldera volcanic waters -> Sea VII
  if ((x <= -180 && z >= 300 && z <= 670) || (z >= 525 && z <= 730 && x >= 70 && x <= 460)) {
    return 'abyssal_frontier';
  }
  // Far north: Last Horizon Observatory (-45, 1190) & Stormglass Island (410, 880) -> Sea V
  if (Math.hypot(x - -45, z - 1190) < 140) {
    return 'stormglass_sea';
  }
  if (z >= 680) {
    return x < 180 ? 'frostbound_sea' : 'stormglass_sea';
  }
  // Crown Sea (West: Crownfall -470,-85 & Forgotten Fortress -185,145)
  if (x <= -130 && z < 300) {
    return 'crown_sea';
  }
  // Stormglass Mystical Pockets (Misty Island 15,275 & Verdant Ruins 465,345)
  if (Math.hypot(x - 15, z - 275) < 88 || Math.hypot(x - 465, z - 345) < 92) {
    return 'stormglass_sea';
  }
  // Golden Reach (Skull Island 175,135 & Palm Haven 410,40)
  if (
    Math.hypot(x - 175, z - 135) < 105 ||
    Math.hypot(x - 410, z - 40) < 115 ||
    (x >= 120 && x <= 490 && z >= 70 && z < 300)
  ) {
    return 'golden_reach';
  }
  // Freewater Expanse (Tortuga 0,0, Whispering Cove 640,-110, Skull Reach 580,185)
  return 'freewater_expanse';
}

/* ======================== 2. MARITIME KINGDOMS & POLITICAL POWERS ======================== */

export const POLITICAL_POWERS: Record<PoliticalPowerId, PoliticalPowerSpec> = {
  crown_of_crownfall: {
    id: 'crown_of_crownfall',
    name: 'The Crown of Crownfall',
    shortName: 'Crownfall',
    linkedFactionId: 'royal_navy',
    homeSeaId: 'crown_sea',
    emblemKind: 'crown',
    flagPrimaryHex: '#1d4ed8',
    flagAccentHex: '#f5c542',
    mainSettlement: 'Crownfall Grand Market',
    leaderId: 'queen_isolde_vance',
    leadershipStyle: 'Royal Monarchy & Admiralty Council',
    interests: [
      'Protect international shipping lanes',
      'Enforce uniform maritime law',
      'Maintain naval supremacy around strategic ports',
      'Contain unlicensed First Dynasty relic extraction',
    ],
    militaryPresence: 'Heavy — Royal Navy Frigates, Ironwall Bastion & Crown Redoubt',
    tradingSpecialties: 'Weapons, forged ordnance, ship supplies, and luxury cloth',
    summary:
      'The preeminent maritime monarchy ruling the Crown Sea through the Royal Navy, defending lawful commerce while asserting imperial authority.',
  },
  free_port_confederation: {
    id: 'free_port_confederation',
    name: 'The Free Port Confederation',
    shortName: 'Free Ports',
    linkedFactionId: 'free_sailors',
    homeSeaId: 'freewater_expanse',
    emblemKind: 'compass_rose',
    flagPrimaryHex: '#b91c1c',
    flagAccentHex: '#f4c76b',
    mainSettlement: 'Tortuga Harbor',
    leaderId: 'councilor_tomas_corvo',
    leadershipStyle: 'Elected Council of Harbor Representatives',
    interests: [
      'Preserve harbor independence and self-governance',
      'Protect free captains from royal occupation',
      'Maintain open pirate and smuggler markets',
      'Broker pragmatic truces to prevent coastal sieges',
    ],
    militaryPresence: 'Agile — Fast Freewater Brigantines, militia piers & allied privateers',
    tradingSpecialties: 'Tortuga rum, salvaged coral, exotic curios, and independent freight',
    summary:
      'A proud federation of independent ports anchored at Tortuga Harbor, united with the Free Sailors to defend liberty on the open sea.',
  },
  golden_merchant_league: {
    id: 'golden_merchant_league',
    name: 'The Golden Merchant League',
    shortName: 'Golden League',
    linkedFactionId: 'golden_trade',
    homeSeaId: 'golden_reach',
    emblemKind: 'scales',
    flagPrimaryHex: '#b45309',
    flagAccentHex: '#fde047',
    mainSettlement: 'Golden Cove Trading Post',
    leaderId: 'arch_factor_helena_vane',
    leadershipStyle: 'Commercial Directorate & Charter Guilds',
    interests: [
      'Standardize shipping lanes across all seven seas',
      'Secure exclusive merchant escorts and trade tariffs',
      'Open Frostbound and Stormglass resource imports',
      'Prevent destructive naval wars that halt cargo',
    ],
    militaryPresence: 'Commercial — Armed Merchantmen, hired escort frigates & Golden Nautilus',
    tradingSpecialties: 'Bulk provisions, sailcloth, timber, smoked fish, and trade charters',
    summary:
      'The commercial powerhouse behind the Golden Trade Company, binding ports together through credit, convoys, and lucrative charters.',
  },
  northern_dominion: {
    id: 'northern_dominion',
    name: 'The Northern Dominion',
    shortName: 'Northern Dominion',
    linkedFactionId: null,
    homeSeaId: 'frostbound_sea',
    emblemKind: 'frost_shield',
    flagPrimaryHex: '#0369a1',
    flagAccentHex: '#bae6fd',
    mainSettlement: 'New Haven & Frostbound Harbor',
    leaderId: 'jarl_astrid_halvorsen',
    leadershipStyle: 'Maritime Shield-Regent & Northern Ting',
    interests: [
      'Defend northern waters from southern taxation',
      'Safeguard Frostbound timber and deep ambergris harvests',
      'Keep icebound supply channels open through winter',
      'Maintain military self-reliance in the Far Meridian',
    ],
    militaryPresence: 'Resilient — Heavy hull icebreakers & coastal hearth-guards',
    tradingSpecialties: 'Northern timber, cold-water ambergris, iron ore, and winter gear',
    summary:
      'Hardened northern mariners guarding the Frostbound Sea, welcoming honest trade while fiercely resisting foreign domination.',
  },
  abyssal_order: {
    id: 'abyssal_order',
    name: 'The Abyssal Order',
    shortName: 'Abyssal Order',
    linkedFactionId: 'abyssal_order',
    homeSeaId: 'stormglass_sea',
    emblemKind: 'abyss_eye',
    flagPrimaryHex: '#5b21b6',
    flagAccentHex: '#5eead4',
    mainSettlement: 'Veiled Sanctum & Stormglass Spire',
    leaderId: 'archivist_malakor_vey',
    leadershipStyle: 'Secretive Conclave of Sea-Scholars',
    interests: [
      'Recover First Dynasty artifacts before weaponization',
      'Decode the navigation towers of Stormglass Sea',
      'Study the Heart of the Abyss in secret',
      'Navigate internal rifts between preservationists and zealots',
    ],
    militaryPresence: 'Clandestine — Stormglass cutters, veiled sentinels & relic wardens',
    tradingSpecialties: 'Stormglass crystals, maritime instruments, obsidian, and relics',
    summary:
      'The enigmatic keepers of ancient maritime lore, balancing scholarly duty against fierce factional ambition over the First Dynasty.',
  },
  pirate_lords: {
    id: 'pirate_lords',
    name: 'The Independent Pirate Lords',
    shortName: 'Pirate Lords',
    linkedFactionId: 'free_sailors',
    homeSeaId: 'freewater_expanse',
    emblemKind: 'crossed_cutlasses',
    flagPrimaryHex: '#7f1d1d',
    flagAccentHex: '#f59e0b',
    mainSettlement: 'Whispering Cove Landing',
    leaderId: 'captain_kaelen_redhand',
    leadershipStyle: 'Rival Captain Territories & Blood Compacts',
    interests: [
      'Claim rich plunder along contested shipping lanes',
      'Defy Royal Navy admiralty courts',
      'Control hidden salvage reefs and black-market coves',
      'Respect only captains who prove strength at sea',
    ],
    militaryPresence: 'Unpredictable — Raiding squadrons, cove ambushes & corsair flagships',
    tradingSpecialties: 'Salvaged ship cargo, contraband rum, rare treasures & black-market arms',
    summary:
      'Autonomous corsair warlords ruling hidden anchorages like Whispering Cove and Skull Reach—allies to the bold, perils to complacent convoys.',
  },
  sunken_legacy: {
    id: 'sunken_legacy',
    name: 'The Sunken Legacy',
    shortName: 'Sunken Legacy',
    linkedFactionId: 'abyssal_order',
    homeSeaId: 'sunken_realm',
    emblemKind: 'trident_seal',
    flagPrimaryHex: '#0f766e',
    flagAccentHex: '#67e8f9',
    mainSettlement: 'The Lost Capital & Drowned Cathedral',
    leaderId: 'echo_archon_thalassa',
    leadershipStyle: 'Preserved First Dynasty Resonance & Memory',
    interests: [
      'Reveal the true cause of the ancient maritime cataclysm',
      'Prevent modern kingdoms from repeating imperial hubris',
      'Protect the balance of the Heart of the Abyss',
      'Guide worthy navigators toward a lasting oceanic accord',
    ],
    militaryPresence: 'Ancient — Submerged wardens, seal vaults & Abyssal guardians',
    tradingSpecialties: 'Submerged archives, First Dynasty relics & deep-sea coral',
    summary:
      'Not a living modern state, but the enduring political and moral testament of the First Dynasty preserved across the Sunken Realm and Drowned Cathedral.',
    isAncientLegacy: true,
  },
};

export const POLITICAL_POWER_ORDER: PoliticalPowerId[] = [
  'crown_of_crownfall',
  'free_port_confederation',
  'golden_merchant_league',
  'northern_dominion',
  'abyssal_order',
  'pirate_lords',
  'sunken_legacy',
];

/* ======================== 3. REGIONAL LEADERS ======================== */

export const SEVEN_SEAS_LEADERS: Record<string, SevenSeasLeaderSpec> = {
  queen_isolde_vance: {
    id: 'queen_isolde_vance',
    name: 'Queen Isolde Vance',
    title: 'Sovereign of the Crown Sea',
    powerId: 'crown_of_crownfall',
    seaId: 'crown_sea',
    homePortId: 'crownfall',
    personality: 'Composed, exacting, duty-bound, deeply wary of chaos',
    background:
      'Ascending Crownfall’s throne after Admiral Thorne warned of First Dynasty tremors, Isolde vowed no maritime civil war would drown her coastal towns.',
    regionalGoals: 'Unify naval law, stabilize western trade routes, and bring rogue harbors under formal charter.',
    storyRelevance:
      'Architect of the Royal Charter who must decide whether to crush Tortuga or sign an equal Seven Seas Accord.',
    greetingNeutral:
      'Captain. The Crown Sea endures by law, not luck. State your business before my Admiralty Council.',
    greetingFriendly:
      'Welcome back to Crownfall, Captain. Your conduct proves honor can survive even beyond royal waters.',
    greetingHostile:
      'You stand inside Crownfall’s jurisdiction under dark rumor. Speak carefully—my batteries are loaded.',
    portraitBgHex: '#10254a',
    portraitAccentHex: '#f5c542',
    coatHex: '#1e40af',
    allyLeaderIds: ['arch_factor_helena_vane'],
    rivalLeaderIds: ['councilor_tomas_corvo', 'captain_kaelen_redhand'],
  },
  councilor_tomas_corvo: {
    id: 'councilor_tomas_corvo',
    name: 'Councilor Tomas Corvo',
    title: 'Speaker of the Free Port Confederation',
    powerId: 'free_port_confederation',
    seaId: 'freewater_expanse',
    homePortId: 'tortuga',
    personality: 'Wry, fiercely egalitarian, pragmatic diplomat',
    background:
      'Once a merchant mate who helped Captain Adrian Vale chart the eastern reefs, Tomas turned Tortuga’s fractious docklords into a voting harbor council.',
    regionalGoals: 'Defend Free Port autonomy, keep Tortuga neutral, and prevent Crownfall or League taxation.',
    storyRelevance:
      'Co-anchor of the Chapter 1 vertical slice dispute—caught between Crown ultimatums and reckless Pirate Lords.',
    greetingNeutral:
      'Pull up a chair, Captain. Tortuga stays free because sailors talk straight before reaching for cutlasses.',
    greetingFriendly:
      'Good wind at your back, friend. The Free Ports remember who stood at the quay when warships gathered.',
    greetingHostile:
      'You’ve been running errands for tyrants, Captain. The harbor bell won’t ring warm for you today.',
    portraitBgHex: '#3b1518',
    portraitAccentHex: '#f4c76b',
    coatHex: '#991b1b',
    allyLeaderIds: ['jarl_astrid_halvorsen'],
    rivalLeaderIds: ['queen_isolde_vance', 'arch_factor_helena_vane'],
  },
  arch_factor_helena_vane: {
    id: 'arch_factor_helena_vane',
    name: 'Arch-Factor Helena Vane',
    title: 'Director of the Golden Merchant League',
    powerId: 'golden_merchant_league',
    seaId: 'golden_reach',
    homePortId: 'skull_island',
    personality: 'Sharp-minded, calculating, genuinely believes commerce prevents war',
    background:
      'Built the Golden Reach convoy network from a single brigantine after watching famine strike blockaded islands during the last naval clash.',
    regionalGoals: 'Secure interregional shipping treaties, open northern timber routes, and eliminate piracy losses.',
    storyRelevance:
      'Drives Chapter 2 (The Price of Trade), offering huge commercial wealth in exchange for controversial route exclusivity.',
    greetingNeutral:
      'Every cannonball fired costs three shiploads of grain, Captain. Let us discuss terms that profit us both.',
    greetingFriendly:
      'Ah, a captain whose ledger balances in gold and reliability! The Golden Reach welcomes your hull.',
    greetingHostile:
      'Your recklessness has cost our factors dearly. Unless you bring restitution, our warehouses stay barred.',
    portraitBgHex: '#3a2409',
    portraitAccentHex: '#fde047',
    coatHex: '#b45309',
    allyLeaderIds: ['queen_isolde_vance'],
    rivalLeaderIds: ['captain_kaelen_redhand', 'archivist_malakor_vey'],
  },
  jarl_astrid_halvorsen: {
    id: 'jarl_astrid_halvorsen',
    name: 'Jarl Astrid Halvorsen',
    title: 'Shield-Regent of the Northern Dominion',
    powerId: 'northern_dominion',
    seaId: 'frostbound_sea',
    homePortId: 'new_haven',
    personality: 'Stoic, blunt, fiercely loyal to sworn oaths',
    background:
      'Defended Frostbound Harbor through three winter storms and led the treaty opening New Haven Outpost to southern explorers.',
    regionalGoals: 'Protect northern shipping routes, bar imperial garrisons from the ice, and earn fair value for northern timber.',
    storyRelevance:
      'Centerpiece of Chapter 3 (The Northern Accord)—her fleet decides the balance in the War of Crowns.',
    greetingNeutral:
      'Southern sails rarely reach our ice without wanting something. Show respect for the north, Captain.',
    greetingFriendly:
      'Hail, steady navigator. You’ve proven your word holds like oak in winter frost—our shipyards are open.',
    greetingHostile:
      'The Dominion remembers broken promises longer than the ice remembers a keel. Turn about.',
    portraitBgHex: '#0c2d48',
    portraitAccentHex: '#7dd3fc',
    coatHex: '#0369a1',
    allyLeaderIds: ['councilor_tomas_corvo'],
    rivalLeaderIds: ['queen_isolde_vance'],
  },
  archivist_malakor_vey: {
    id: 'archivist_malakor_vey',
    name: 'Archivist Malakor Vey',
    title: 'Senior Conclave Keeper of the Abyssal Order',
    powerId: 'abyssal_order',
    seaId: 'stormglass_sea',
    homePortId: 'misty_island',
    personality: 'Cryptic, scholarly, haunted by what the First Dynasty unleashed',
    background:
      'Collaborated quietly with Elara Wren’s mentors before the Conclave split over whether to conceal or share the Heart of the Abyss.',
    regionalGoals: 'Decode submerged First Dynasty tablets, guard Stormglass towers, and halt reckless relic looting.',
    storyRelevance:
      'Reveals the truth in Chapter 5 (The Abyssal Secret) connecting The Forgotten Legacy to the Seven Seas conflict.',
    greetingNeutral:
      'Kings quarrel over shorelines while the deep ocean remembers every empire it swallowed. Listen well.',
    greetingFriendly:
      'You have walked both stormglass shoals and sunken stone, Captain. The Conclave trusts your judgment.',
    greetingHostile:
      'You peddle ancient relics to merchants like trinkets. You invite the very deluge that drowned the First Dynasty.',
    portraitBgHex: '#251346',
    portraitAccentHex: '#5eead4',
    coatHex: '#5b21b6',
    allyLeaderIds: ['echo_archon_thalassa'],
    rivalLeaderIds: ['arch_factor_helena_vane'],
  },
  captain_kaelen_redhand: {
    id: 'captain_kaelen_redhand',
    name: 'Captain Red-Handed Kaelen',
    title: 'First Blade of the Independent Pirate Lords',
    powerId: 'pirate_lords',
    seaId: 'freewater_expanse',
    homePortId: 'whispering_cove',
    personality: 'Bold, irreverent, respects daring and straight dealing',
    background:
      'Former rival of Captain Morgan Blacktide who carved an independent corsair sanctuary out of Whispering Cove.',
    regionalGoals: 'Keep smuggling lanes open, raid arrogant royal convoys, and stop Tortuga from bowing to Crownfall.',
    storyRelevance:
      'Offers an outlaw path through Chapter 4 and Chapter 6, proving pirate sovereignty can rival formal crowns.',
    greetingNeutral:
      'Hah! Another captain with salt in their boots. Show me spine, not parchment, and we’ll talk.',
    greetingFriendly:
      'Now there’s a captain worth pouring spiced rum for! The coves stand ready whenever you raise the black.',
    greetingHostile:
      'Royal lapdogs don’t walk out of Whispering Cove with their purses intact. Make your plea quick.',
    portraitBgHex: '#2f1111',
    portraitAccentHex: '#fbbf24',
    coatHex: '#7f1d1d',
    allyLeaderIds: ['councilor_tomas_corvo'],
    rivalLeaderIds: ['queen_isolde_vance', 'arch_factor_helena_vane'],
  },
  echo_archon_thalassa: {
    id: 'echo_archon_thalassa',
    name: 'Echo of Archon Thalassa',
    title: 'Resonant Chronicler of The Sunken Legacy',
    powerId: 'sunken_legacy',
    seaId: 'sunken_realm',
    homePortId: null,
    personality: 'Serene, solemn, speaks from across drowned centuries',
    background:
      'Preserved in stormglass resonance within the Sunken Gardens and Drowned Cathedral—last peace-weaver of the First Dynasty before the Heart ruptured.',
    regionalGoals: 'Prevent a second War of Crowns and reveal the Forgotten Peace covenant to a worthy navigator.',
    storyRelevance:
      'Unlocks the secret Fifth Ending (The Forgotten Peace) when the player combines Abyssal discoveries with Seven Seas diplomacy.',
    greetingNeutral:
      'Surface navigator... you carry the echo of our compass shards. Hear why the First Dynasty fell to pride.',
    greetingFriendly:
      'Keeper of the deep archives—your restraint honors the fallen tides. The Forgotten Peace lies within reach.',
    greetingHostile:
      'Blood and greed wake the Heart beneath the cathedral. Turn from ruin before the waters claim your age too.',
    portraitBgHex: '#072c36',
    portraitAccentHex: '#67e8f9',
    coatHex: '#0f766e',
    allyLeaderIds: ['archivist_malakor_vey'],
    rivalLeaderIds: [],
  },
};

export const LEADER_ORDER: string[] = [
  'queen_isolde_vance',
  'councilor_tomas_corvo',
  'arch_factor_helena_vane',
  'jarl_astrid_halvorsen',
  'archivist_malakor_vey',
  'captain_kaelen_redhand',
  'echo_archon_thalassa',
];

/* ======================== 4. POLITICAL RELATIONSHIP SYSTEM ======================== */

export function getPowerPairKey(a: PoliticalPowerId, b: PoliticalPowerId): string {
  return a < b ? `${a}__${b}` : `${b}__${a}`;
}

export function getRelationStatusFromScore(score: number): PoliticalRelationStatus {
  if (score <= -65) return 'AT_WAR';
  if (score <= -30) return 'HOSTILE';
  if (score <= -10) return 'TENSE';
  if (score < 20) return 'NEUTRAL';
  if (score < 55) return 'FRIENDLY';
  return 'ALLIED';
}

export const RELATION_STATUS_META: Record<
  PoliticalRelationStatus,
  { label: string; colorHex: string; bgHex: string }
> = {
  ALLIED: { label: 'Allied', colorHex: '#4ade80', bgHex: '#0d3321' },
  FRIENDLY: { label: 'Friendly', colorHex: '#67e8f9', bgHex: '#0d2e3d' },
  NEUTRAL: { label: 'Neutral', colorHex: '#cbd5e1', bgHex: '#1e293b' },
  TENSE: { label: 'Tense', colorHex: '#fbbf24', bgHex: '#3b280b' },
  HOSTILE: { label: 'Hostile', colorHex: '#fb923c', bgHex: '#3f1e0c' },
  AT_WAR: { label: 'At War', colorHex: '#f87171', bgHex: '#451215' },
};

const INITIAL_PAIR_SEEDS: Array<[PoliticalPowerId, PoliticalPowerId, number, string]> = [
  ['crown_of_crownfall', 'free_port_confederation', -24, 'Royal customs tariffs and patrol sweeps near Tortuga.'],
  ['crown_of_crownfall', 'golden_merchant_league', 36, 'Shared royal charters protecting western shipping lanes.'],
  ['crown_of_crownfall', 'northern_dominion', -14, 'Disputed shipping rights along the Frostbound approaches.'],
  ['crown_of_crownfall', 'abyssal_order', -6, 'Crownfall suspects the Conclave conceals ancient weapons.'],
  ['crown_of_crownfall', 'pirate_lords', -58, 'Standing Royal Navy warrants against Whispering Cove raiders.'],
  ['crown_of_crownfall', 'sunken_legacy', 0, 'The Crown views First Dynasty ruins as strategic relics.'],
  ['free_port_confederation', 'golden_merchant_league', -12, 'Disputes over trade exclusivity vs independent harbor fees.'],
  ['free_port_confederation', 'northern_dominion', 22, 'Mutual respect between independent maritime councils.'],
  ['free_port_confederation', 'abyssal_order', 6, 'Occasional salvage exchanges out of Tortuga and Misty Island.'],
  ['free_port_confederation', 'pirate_lords', 26, 'Shared roots in free ports, strained by reckless raiding.'],
  ['free_port_confederation', 'sunken_legacy', 4, 'Free divers revere the drowned cities with cautious awe.'],
  ['golden_merchant_league', 'northern_dominion', 10, 'Lucrative northern timber trade tempered by tariff haggling.'],
  ['golden_merchant_league', 'abyssal_order', -18, 'Clashes over commercial relic auctions vs Order secrecy.'],
  ['golden_merchant_league', 'pirate_lords', -42, 'Merchant convoys face recurring pirate interception.'],
  ['golden_merchant_league', 'sunken_legacy', -4, 'League factors prize First Dynasty artifacts for commerce.'],
  ['northern_dominion', 'abyssal_order', 12, 'Shared watch over Stormglass and Far Meridian waters.'],
  ['northern_dominion', 'pirate_lords', -15, 'Dominion captains repel corsairs near northern lanes.'],
  ['northern_dominion', 'sunken_legacy', 8, 'Northern skalds preserve oral legends of the Deluge.'],
  ['abyssal_order', 'pirate_lords', -8, 'Occasional skirmishes over salvaged stormglass shards.'],
  ['abyssal_order', 'sunken_legacy', 44, 'Generations of study dedicated to First Dynasty archives.'],
  ['pirate_lords', 'sunken_legacy', 0, 'Corsairs treat sunken ruins as mythic treasure vaults.'],
];

export function createInitialRelationships(): Record<string, PowerRelationshipRecord> {
  const map: Record<string, PowerRelationshipRecord> = {};
  for (const [a, b, score, reason] of INITIAL_PAIR_SEEDS) {
    const key = getPowerPairKey(a, b);
    const [powerA, powerB] = a < b ? [a, b] : [b, a];
    map[key] = {
      pairKey: key,
      powerA,
      powerB,
      score,
      status: getRelationStatusFromScore(score),
      lastReason: reason,
      updatedDay: 1,
    };
  }
  return map;
}

export function getRelationshipBetween(
  state: SevenSeasState,
  powerA: PoliticalPowerId,
  powerB: PoliticalPowerId,
): PowerRelationshipRecord | null {
  if (powerA === powerB) return null;
  const key = getPowerPairKey(powerA, powerB);
  return state.relationships[key] ?? null;
}

function appendDiplomaticLog(
  state: SevenSeasState,
  worldDay: number,
  title: string,
  detail: string,
  tone: 'positive' | 'negative' | 'neutral' | 'treaty' | 'war',
): void {
  state.diplomaticLog.unshift({
    id: `dlog_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    worldDay,
    title,
    detail,
    tone,
  });
  if (state.diplomaticLog.length > 24) {
    state.diplomaticLog.length = 24;
  }
}

/**
 * Controlled event-driven relationship shift between two political powers.
 * Per-action delta is bounded to [-24, +24] so no single minor action instantly
 * flips an entire civilization without justified narrative escalation.
 */
export function shiftPowerRelationship(
  state: SevenSeasState,
  powerA: PoliticalPowerId,
  powerB: PoliticalPowerId,
  rawDelta: number,
  reason: string,
  worldDay = 1,
  allowMajorShift = false,
): {
  changed: boolean;
  prevStatus: PoliticalRelationStatus;
  newStatus: PoliticalRelationStatus;
  score: number;
} | null {
  if (powerA === powerB) return null;
  const key = getPowerPairKey(powerA, powerB);
  const existing = state.relationships[key];
  if (!existing) return null;

  const cap = allowMajorShift ? 40 : 22;
  const delta = Math.max(-cap, Math.min(cap, Math.round(rawDelta)));
  const prevStatus = existing.status;
  existing.score = Math.max(-100, Math.min(100, existing.score + delta));
  existing.status = getRelationStatusFromScore(existing.score);
  existing.lastReason = reason;
  existing.updatedDay = worldDay;

  if (existing.status === 'AT_WAR' && !state.activeWarPairs.includes(key)) {
    state.activeWarPairs.push(key);
  } else if (existing.status !== 'AT_WAR') {
    state.activeWarPairs = state.activeWarPairs.filter((k) => k !== key);
  }

  const nameA = POLITICAL_POWERS[powerA].shortName;
  const nameB = POLITICAL_POWERS[powerB].shortName;
  const sign = delta >= 0 ? '+' : '';
  appendDiplomaticLog(
    state,
    worldDay,
    `${nameA} ↔ ${nameB} (${sign}${delta} → ${RELATION_STATUS_META[existing.status].label})`,
    reason,
    existing.status === 'AT_WAR' ? 'war' : delta >= 0 ? 'positive' : 'negative',
  );

  return {
    changed: prevStatus !== existing.status,
    prevStatus,
    newStatus: existing.status,
    score: existing.score,
  };
}

/* ======================== 5. MARITIME LAW & LEGAL STATUS ======================== */

export const LEGAL_STATUS_META: Record<
  MaritimeLegalStatus,
  { label: string; colorHex: string; description: string; tariffBonus: number }
> = {
  diplomatic_envoy: {
    label: 'Diplomatic Envoy',
    colorHex: '#67e8f9',
    description: 'Granted formal safe-conduct privileges across major harbors and reduced diplomatic port tariffs.',
    tariffBonus: 0.08,
  },
  authorized_captain: {
    label: 'Authorized Captain',
    colorHex: '#7ef2b8',
    description: 'Recognized captain in good standing—full shipyard access, lawful contracts, and favorable harbor tariffs.',
    tariffBonus: 0.05,
  },
  privateer: {
    label: 'Licensed Privateer',
    colorHex: '#fde047',
    description: 'Independent captain sailing under recognized maritime contract—legal access to friendly ports and combat bounties.',
    tariffBonus: 0.02,
  },
  independent_pirate: {
    label: 'Independent Pirate',
    colorHex: '#f59e0b',
    description: 'Unaligned captain operating freely outside royal charters—welcomed in Free Ports and pirate coves.',
    tariffBonus: 0,
  },
  wanted_outlaw: {
    label: 'Wanted Outlaw',
    colorHex: '#f87171',
    description: 'Pursued by local naval patrols—lawful ports impose steep surcharges unless you hold Safe Passage or pay a pardon.',
    tariffBonus: -0.08,
  },
};

export function computeRegionalLegalStatus(
  progression: ProgressionState,
  seaId: SevenSeaId,
): MaritimeLegalStatus {
  const ss = progression.sevenSeas;
  const worldDay = progression.livingWorld?.worldDay ?? 1;
  const sea = SEVEN_SEAS[seaId];
  const power = POLITICAL_POWERS[sea.controllingPowerId];
  const factionRep = power.linkedFactionId
    ? progression.society.reputation[power.linkedFactionId] ?? 0
    : ss.leaderTrust[power.leaderId] ?? 0;
  const trust = ss.leaderTrust[power.leaderId] ?? 0;

  if (ss.diplomaticEnvoyUntilDay >= worldDay && ss.treaties.some((t) => t.active)) {
    return 'diplomatic_envoy';
  }
  if (
    sea.controllingPowerId === 'crown_of_crownfall' &&
    progression.society.notoriety >= 65 &&
    !ss.safePassagePowers.includes('crown_of_crownfall')
  ) {
    return 'wanted_outlaw';
  }
  if (factionRep <= -45 && !ss.safePassagePowers.includes(sea.controllingPowerId)) {
    return 'wanted_outlaw';
  }
  if (factionRep >= 35 || trust >= 35 || ss.safePassagePowers.includes(sea.controllingPowerId)) {
    return 'authorized_captain';
  }
  if (
    seaId === 'freewater_expanse' &&
    progression.society.reputation.free_sailors >= 15
  ) {
    return 'privateer';
  }
  if (progression.society.notoriety >= 25) {
    return 'independent_pirate';
  }
  if (ss.treaties.some((t) => t.active && (t.powerA === sea.controllingPowerId || t.powerB === sea.controllingPowerId))) {
    return 'privateer';
  }
  return 'independent_pirate';
}

export function checkSevenSeasPortAccess(
  progression: ProgressionState,
  portId: PortId,
): { allowed: boolean; overrideHostileBlock: boolean; reason?: string } {
  const ss = progression.sevenSeas;
  const seaId = getSevenSeaForPort(portId);
  const sea = SEVEN_SEAS[seaId];
  const powerId = sea.controllingPowerId;
  const worldDay = progression.livingWorld?.worldDay ?? 1;

  const hasNavalAccess = ss.treaties.some(
    (t) =>
      t.active &&
      t.type === 'naval_access' &&
      (t.powerA === powerId || t.powerB === powerId),
  );
  const hasSafePassage = ss.safePassagePowers.includes(powerId);
  const isEnvoy = ss.diplomaticEnvoyUntilDay >= worldDay;

  if (hasNavalAccess || hasSafePassage || isEnvoy) {
    return { allowed: true, overrideHostileBlock: true };
  }

  const regState = ss.regionalState[seaId];
  if (regState?.restrictedAccess) {
    return {
      allowed: false,
      overrideHostileBlock: false,
      reason: `${sea.name} authorities restrict port entry. Negotiate Safe Passage or a Naval Access Agreement in Seven Seas Diplomacy [7].`,
    };
  }
  return { allowed: true, overrideHostileBlock: false };
}

/* ======================== 6. MARITIME TREATIES & AGREEMENTS ======================== */

export interface TreatyTemplate {
  type: TreatyType;
  label: string;
  minTrust: number;
  durationDays: number;
  conditions: string;
  benefitSummary: string;
  violationPenalty: string;
}

export const TREATY_TEMPLATES: Record<TreatyType, TreatyTemplate> = {
  trade_agreement: {
    type: 'trade_agreement',
    label: 'Trade Agreement',
    minTrust: 10,
    durationDays: 14,
    conditions: 'Audience granted with signatory leader & non-hostile standing.',
    benefitSummary: '+8% favorable trade pricing & +12 regional commercial activity at signatory ports.',
    violationPenalty: 'Attacking signatory convoys breaks treaty (-22 relationship, -15 faction rep).',
  },
  non_aggression: {
    type: 'non_aggression',
    label: 'Non-Aggression Pact',
    minTrust: 12,
    durationDays: 16,
    conditions: 'Powers are not currently in declared total war (or mediation completed).',
    benefitSummary: 'Halves patrol hostility, improves bilateral relations (+16), stabilizes regional waters.',
    violationPenalty: 'Unprovoked naval assault ends pact immediately (-24 bilateral score).',
  },
  naval_access: {
    type: 'naval_access',
    label: 'Naval Access Agreement',
    minTrust: 15,
    durationDays: 18,
    conditions: 'Positive leader trust (15+) with host sea power.',
    benefitSummary: 'Unlocks restricted harbors, shipyard repairs, and Safe Passage across host sea.',
    violationPenalty: 'Harbor revocation & immediate Outlaw status within host sea.',
  },
  military_cooperation: {
    type: 'military_cooperation',
    label: 'Military Cooperation Pact',
    minTrust: 25,
    durationDays: 18,
    conditions: 'Friendly standing or completed regional conflict defense.',
    benefitSummary: '+15% naval conflict payouts, allied reinforcement readiness, +18 mutual alliance.',
    violationPenalty: 'Severed fleet coordination and -20 reputation with participating admirals.',
  },
  anti_piracy: {
    type: 'anti_piracy',
    label: 'Anti-Piracy Accord',
    minTrust: 18,
    durationDays: 15,
    conditions: 'Captain notoriety below 55 & audience granted.',
    benefitSummary: 'Cuts blockade price surcharges by 40% & boosts security contract gold by +20%.',
    violationPenalty: 'Raiding merchant ships voids accord & raises Crown bounty.',
  },
  exploration_agreement: {
    type: 'exploration_agreement',
    label: 'Exploration Agreement',
    minTrust: 12,
    durationDays: 20,
    conditions: 'Audience with Stormglass, Frostbound, or Sunken scholars.',
    benefitSummary: 'Lifts frontier restrictions & grants +20% discovery XP across frontier seas.',
    violationPenalty: 'Selling restricted First Dynasty relics revokes scholarly backing.',
  },
};

export const TREATY_TYPE_ORDER: TreatyType[] = [
  'trade_agreement',
  'non_aggression',
  'naval_access',
  'military_cooperation',
  'anti_piracy',
  'exploration_agreement',
];

export function proposeMaritimeTreaty(
  progression: ProgressionState,
  treatyType: TreatyType,
  powerA: PoliticalPowerId,
  powerB: PoliticalPowerId,
): { ok: boolean; message: string; treaty?: ActiveTreatyRecord } {
  const ss = progression.sevenSeas;
  if (powerA === powerB) {
    return { ok: false, message: 'Select two distinct maritime powers for a treaty.' };
  }
  const tpl = TREATY_TEMPLATES[treatyType];
  const worldDay = progression.livingWorld?.worldDay ?? 1;

  const dup = ss.treaties.find(
    (t) =>
      t.active &&
      t.type === treatyType &&
      ((t.powerA === powerA && t.powerB === powerB) || (t.powerA === powerB && t.powerB === powerA)),
  );
  if (dup) {
    return { ok: false, message: `${dup.title} is already active.` };
  }

  const leaderA = POLITICAL_POWERS[powerA].leaderId;
  const trustA = ss.leaderTrust[leaderA] ?? 0;
  const hasAudienceA = ss.audiencesGranted.includes(leaderA);

  if (!hasAudienceA) {
    return {
      ok: false,
      message: `Request an audience with ${SEVEN_SEAS_LEADERS[leaderA].name} first before proposing a ${tpl.label}.`,
    };
  }
  if (trustA < tpl.minTrust) {
    return {
      ok: false,
      message: `Need ${tpl.minTrust}+ trust with ${SEVEN_SEAS_LEADERS[leaderA].name} (current: ${trustA}). Deliver documents or assist their sea first.`,
    };
  }
  if (treatyType === 'anti_piracy' && progression.society.notoriety >= 55) {
    return {
      ok: false,
      message: 'Your Notoriety is too high (55+) to co-sign an Anti-Piracy Accord. Lower your bounty first.',
    };
  }

  const pA = POLITICAL_POWERS[powerA];
  const pB = POLITICAL_POWERS[powerB];
  const treaty: ActiveTreatyRecord = {
    id: `treaty_${treatyType}_${powerA}_${powerB}_${Date.now()}`,
    type: treatyType,
    title: `${pA.shortName}–${pB.shortName} ${tpl.label}`,
    powerA,
    powerB,
    signedDay: worldDay,
    reviewDay: worldDay + tpl.durationDays,
    active: true,
    violated: false,
    conditions: tpl.conditions,
    benefitSummary: tpl.benefitSummary,
    violationPenalty: tpl.violationPenalty,
  };
  ss.treaties.push(treaty);
  ss.legacy.treatiesNegotiated += 1;
  if (treatyType === 'trade_agreement') ss.legacy.tradeAgreementsCompleted += 1;
  if (treatyType === 'military_cooperation') ss.legacy.factionAlliances += 1;
  if (!ss.legacy.kingdomsAssisted.includes(powerA)) ss.legacy.kingdomsAssisted.push(powerA);
  if (!ss.legacy.kingdomsAssisted.includes(powerB)) ss.legacy.kingdomsAssisted.push(powerB);

  // Grant temporary Diplomatic Envoy status upon ratifying a treaty
  ss.diplomaticEnvoyUntilDay = Math.max(ss.diplomaticEnvoyUntilDay, worldDay + 5);

  // Real regional world-state changes!
  const seaA = ss.regionalState[pA.homeSeaId];
  const seaB = ss.regionalState[pB.homeSeaId];
  if (treatyType === 'trade_agreement') {
    seaA.commercialActivity = Math.min(40, seaA.commercialActivity + 12);
    seaB.commercialActivity = Math.min(40, seaB.commercialActivity + 12);
    seaA.lastChangeReason = `${treaty.title} expanded port trade volume.`;
    seaB.lastChangeReason = `${treaty.title} expanded port trade volume.`;
  } else if (treatyType === 'naval_access' || treatyType === 'exploration_agreement') {
    seaA.restrictedAccess = false;
    seaB.restrictedAccess = false;
    if (!ss.safePassagePowers.includes(powerA)) ss.safePassagePowers.push(powerA);
    if (!ss.safePassagePowers.includes(powerB)) ss.safePassagePowers.push(powerB);
    seaA.lastChangeReason = `${treaty.title} opened harbor & sea lane access.`;
    seaB.lastChangeReason = `${treaty.title} opened harbor & sea lane access.`;
  } else if (treatyType === 'non_aggression' || treatyType === 'anti_piracy') {
    seaA.stability = Math.min(100, seaA.stability + 12);
    seaB.stability = Math.min(100, seaB.stability + 12);
    seaA.patrolDensity = Math.max(15, seaA.patrolDensity - 10);
    seaB.patrolDensity = Math.max(15, seaB.patrolDensity - 10);
    seaA.lastChangeReason = `${treaty.title} eased naval patrols and raised stability.`;
    seaB.lastChangeReason = `${treaty.title} eased naval patrols and raised stability.`;
  }

  // Shift bilateral relationship & linked existing faction reputation
  shiftPowerRelationship(
    ss,
    powerA,
    powerB,
    treatyType === 'military_cooperation' ? 18 : 14,
    `Ratified ${treaty.title}`,
    worldDay,
  );
  if (pA.linkedFactionId) {
    progression.society.reputation[pA.linkedFactionId] = Math.min(
      100,
      (progression.society.reputation[pA.linkedFactionId] ?? 0) + 6,
    );
  }
  if (pB.linkedFactionId) {
    progression.society.reputation[pB.linkedFactionId] = Math.min(
      100,
      (progression.society.reputation[pB.linkedFactionId] ?? 0) + 6,
    );
  }

  // Reward modest diplomatic honorarium & XP
  progression.gold += 140;
  progression.xp += 110;
  progression.society.profile.totalGoldEarned += 140;

  appendDiplomaticLog(ss, worldDay, `Treaty Signed: ${treaty.title}`, tpl.benefitSummary, 'treaty');

  // Auto-progress matching Seven Seas Accord objectives
  if (
    (powerA === 'northern_dominion' || powerB === 'northern_dominion') &&
    ss.accordChapterNumber >= 3
  ) {
    progressAccordObjective(progression, 'accord_ch3_northern_accord', 'ch3_negotiate_northern_treaty');
  }
  if (treatyType === 'trade_agreement') {
    progressAccordObjective(progression, 'accord_ch2_price_of_trade', 'ch2_negotiate_port_terms');
  }
  if (ss.legacy.treatiesNegotiated >= 3) {
    progressAccordObjective(progression, 'accord_ch7_seven_seas_accord', 'ch7_complete_diplomatic_tasks');
  }
  if (
    ss.legacy.treatiesNegotiated >= 3 &&
    !progression.logbook.unlockedAchievements.includes('treaty_architect')
  ) {
    progression.logbook.unlockedAchievements.push('treaty_architect');
  }

  return {
    ok: true,
    treaty,
    message: `Signed ${treaty.title}! +140g, +110 XP, Diplomatic Envoy status granted.`,
  };
}

export function violateTreaty(
  progression: ProgressionState,
  treatyId: string,
  reason: string,
): { ok: boolean; message: string } {
  const ss = progression.sevenSeas;
  const treaty = ss.treaties.find((t) => t.id === treatyId && t.active);
  if (!treaty) return { ok: false, message: 'Active treaty not found.' };
  const worldDay = progression.livingWorld?.worldDay ?? 1;

  treaty.active = false;
  treaty.violated = true;
  shiftPowerRelationship(ss, treaty.powerA, treaty.powerB, -22, `Treaty violated: ${reason}`, worldDay);
  const pA = POLITICAL_POWERS[treaty.powerA];
  if (pA.linkedFactionId) {
    progression.society.reputation[pA.linkedFactionId] = Math.max(
      -100,
      (progression.society.reputation[pA.linkedFactionId] ?? 0) - 14,
    );
  }
  ss.regionalState[pA.homeSeaId].stability = Math.max(10, ss.regionalState[pA.homeSeaId].stability - 12);
  appendDiplomaticLog(ss, worldDay, `Treaty Broken: ${treaty.title}`, reason, 'negative');
  return { ok: true, message: `${treaty.title} was violated and dissolved.` };
}

/* ======================== 7. PLAYER DIPLOMACY SYSTEM (10 ACTIONS) ======================== */

export interface DiplomaticActionSpec {
  id: DiplomaticActionId;
  label: string;
  requiresAudience: boolean;
  minTrust: number;
  goldCost: number;
  summary: string;
}

export const DIPLOMATIC_ACTIONS: DiplomaticActionSpec[] = [
  {
    id: 'request_audience',
    label: 'Request Audience',
    requiresAudience: false,
    minTrust: -40,
    goldCost: 0,
    summary: 'Present your captain’s papers to establish formal diplomatic channel (+8 trust).',
  },
  {
    id: 'deliver_documents',
    label: 'Deliver Diplomatic Documents',
    requiresAudience: true,
    minTrust: -15,
    goldCost: 0,
    summary: 'Carry sealed harbor dispatches between regional councils (+10 trust, +85g, +65 XP).',
  },
  {
    id: 'negotiate_trade',
    label: 'Negotiate Trade Terms',
    requiresAudience: true,
    minTrust: 5,
    goldCost: 0,
    summary: 'Propose reciprocal port tariffs & sign a Trade Agreement with the Golden League or Free Ports.',
  },
  {
    id: 'request_safe_passage',
    label: 'Request Safe Passage',
    requiresAudience: true,
    minTrust: 8,
    goldCost: 60,
    summary: 'Obtain sealed harbor Safe Passage permitting lawful docking & bypassing patrol hostility.',
  },
  {
    id: 'offer_military_aid',
    label: 'Offer Military Assistance',
    requiresAudience: true,
    minTrust: 10,
    goldCost: 0,
    summary: 'Pledge fleet support for regional security (+12 trust, +8 faction rep, strengthens stability).',
  },
  {
    id: 'mediate_dispute',
    label: 'Mediate Regional Dispute',
    requiresAudience: true,
    minTrust: 12,
    goldCost: 0,
    summary: 'De-escalate tension between this power and a rival (+14 bilateral relation, +100 XP).',
  },
  {
    id: 'support_alliance',
    label: 'Support Formal Alliance',
    requiresAudience: true,
    minTrust: 22,
    goldCost: 0,
    summary: 'Back a Military Cooperation Pact between aligned powers (+16 bilateral score).',
  },
  {
    id: 'negotiate_exchange',
    label: 'Negotiate Resource Exchange',
    requiresAudience: true,
    minTrust: 10,
    goldCost: 90,
    summary: 'Fund regional harbor supplies to boost commercial prosperity (+10 commerce, +10 trust).',
  },
  {
    id: 'request_reward',
    label: 'Request Diplomatic Honorarium',
    requiresAudience: true,
    minTrust: 25,
    goldCost: 0,
    summary: 'Claim a modest diplomatic stipend from a trusting ruler (+150g, consumes 10 favor).',
  },
  {
    id: 'refuse_demand',
    label: 'Refuse Political Demand',
    requiresAudience: true,
    minTrust: -100,
    goldCost: 0,
    summary: 'Defy imperial/guild pressure (-12 trust here, +10 Free Port & Pirate Lord standing).',
  },
];

export function performDiplomaticAction(
  progression: ProgressionState,
  powerId: PoliticalPowerId,
  actionId: DiplomaticActionId,
  targetPowerId?: PoliticalPowerId,
): { ok: boolean; message: string } {
  const ss = progression.sevenSeas;
  const power = POLITICAL_POWERS[powerId];
  const leader = SEVEN_SEAS_LEADERS[power.leaderId];
  const spec = DIPLOMATIC_ACTIONS.find((a) => a.id === actionId);
  if (!power || !leader || !spec) {
    return { ok: false, message: 'Diplomatic action not recognized.' };
  }

  const worldDay = progression.livingWorld?.worldDay ?? 1;
  const hasAudience = ss.audiencesGranted.includes(leader.id);
  const currentTrust = ss.leaderTrust[leader.id] ?? 0;

  if (spec.requiresAudience && !hasAudience) {
    return {
      ok: false,
      message: `Request an audience with ${leader.name} first before using "${spec.label}".`,
    };
  }
  if (currentTrust < spec.minTrust) {
    return {
      ok: false,
      message: `${leader.name} requires ${spec.minTrust}+ Trust for "${spec.label}" (current: ${currentTrust}).`,
    };
  }
  if (spec.goldCost > 0 && progression.gold < spec.goldCost) {
    return {
      ok: false,
      message: `Requires ${spec.goldCost}g (you have ${progression.gold}g).`,
    };
  }

  const partnerPower: PoliticalPowerId =
    targetPowerId && targetPowerId !== powerId
      ? targetPowerId
      : powerId === 'crown_of_crownfall'
        ? 'free_port_confederation'
        : powerId === 'free_port_confederation'
          ? 'crown_of_crownfall'
          : powerId === 'northern_dominion'
            ? 'golden_merchant_league'
            : 'free_port_confederation';

  const adjustTrust = (delta: number) => {
    ss.leaderTrust[leader.id] = Math.max(-100, Math.min(100, (ss.leaderTrust[leader.id] ?? 0) + delta));
  };

  const adjustLinkedFaction = (pid: PoliticalPowerId, delta: number) => {
    const fId = POLITICAL_POWERS[pid].linkedFactionId;
    if (!fId) return;
    progression.society.reputation[fId] = Math.max(
      -100,
      Math.min(100, (progression.society.reputation[fId] ?? 0) + delta),
    );
  };

  if (spec.goldCost > 0) {
    progression.gold -= spec.goldCost;
  }

  let message = '';
  switch (actionId) {
    case 'request_audience': {
      if (!hasAudience) {
        ss.audiencesGranted.push(leader.id);
        adjustTrust(10);
        progression.xp += 45;
        appendDiplomaticLog(
          ss,
          worldDay,
          `Audience Granted: ${leader.name}`,
          `Formal diplomatic channel opened with ${power.name}.`,
          'positive',
        );
        if (ss.audiencesGranted.length >= 2) {
          progressAccordObjective(progression, 'accord_ch1_divided_ocean', 'ch1_meet_representatives');
        }
        if (powerId === 'northern_dominion') {
          progressAccordObjective(progression, 'accord_ch3_northern_accord', 'ch3_meet_northern_leaders');
        }
        if (powerId === 'free_port_confederation' || powerId === 'pirate_lords') {
          progressAccordObjective(progression, 'accord_ch4_free_port_crisis', 'ch4_meet_independent_captains');
        }
        if (
          ss.audiencesGranted.length >= 4 &&
          !progression.logbook.unlockedAchievements.includes('seven_seas_envoy')
        ) {
          progression.logbook.unlockedAchievements.push('seven_seas_envoy');
        }
        message = `${leader.name} granted you a formal diplomatic audience (+10 Trust, +45 XP).`;
      } else {
        adjustTrust(4);
        message = `Reaffirmed diplomatic greetings with ${leader.name} (+4 Trust).`;
      }
      break;
    }
    case 'deliver_documents': {
      adjustTrust(10);
      adjustLinkedFaction(powerId, 5);
      progression.gold += 85;
      progression.xp += 65;
      progression.society.profile.totalGoldEarned += 85;
      if (!ss.legacy.kingdomsAssisted.includes(powerId)) ss.legacy.kingdomsAssisted.push(powerId);
      shiftPowerRelationship(ss, powerId, partnerPower, 6, `Diplomatic dispatches delivered by captain.`, worldDay);
      progressAccordObjective(progression, 'accord_ch1_divided_ocean', 'ch1_investigate_dispute');
      message = `Delivered sealed diplomatic dispatches to ${leader.name} (+10 Trust, +85g, +65 XP).`;
      break;
    }
    case 'negotiate_trade': {
      adjustTrust(8);
      const treatyRes = proposeMaritimeTreaty(progression, 'trade_agreement', powerId, partnerPower);
      if (treatyRes.ok) {
        message = treatyRes.message;
      } else {
        ss.regionalState[power.homeSeaId].commercialActivity = Math.min(
          40,
          ss.regionalState[power.homeSeaId].commercialActivity + 6,
        );
        ss.regionalState[power.homeSeaId].lastChangeReason = `Trade delegation improved harbor outlook in ${SEVEN_SEAS[power.homeSeaId].name}.`;
        progression.xp += 55;
        progressAccordObjective(progression, 'accord_ch2_price_of_trade', 'ch2_negotiate_port_terms');
        message = `Opened trade tariff talks with ${leader.name} (+8 Trust, +6 Regional Commerce).`;
      }
      break;
    }
    case 'request_safe_passage': {
      if (!ss.safePassagePowers.includes(powerId)) {
        ss.safePassagePowers.push(powerId);
      }
      ss.regionalState[power.homeSeaId].restrictedAccess = false;
      ss.regionalState[power.homeSeaId].lastChangeReason = `Safe Passage charter issued for ${SEVEN_SEAS[power.homeSeaId].name}.`;
      ss.diplomaticEnvoyUntilDay = Math.max(ss.diplomaticEnvoyUntilDay, worldDay + 4);
      adjustTrust(6);
      appendDiplomaticLog(
        ss,
        worldDay,
        `Safe Passage Granted: ${power.shortName}`,
        `Port restrictions lifted and naval patrols instructed to honor your colors in ${SEVEN_SEAS[power.homeSeaId].name}.`,
        'treaty',
      );
      message = `${leader.name} issued Safe Passage across ${SEVEN_SEAS[power.homeSeaId].name}!`;
      break;
    }
    case 'offer_military_aid': {
      adjustTrust(12);
      adjustLinkedFaction(powerId, 8);
      ss.regionalState[power.homeSeaId].stability = Math.min(
        100,
        ss.regionalState[power.homeSeaId].stability + 10,
      );
      ss.regionalState[power.homeSeaId].lastChangeReason = `Captain pledged naval assistance to ${power.shortName}.`;
      if (!ss.legacy.kingdomsAssisted.includes(powerId)) ss.legacy.kingdomsAssisted.push(powerId);
      progression.xp += 80;
      progressAccordObjective(progression, 'accord_ch6_war_of_crowns', 'ch6_form_alliance');
      appendDiplomaticLog(
        ss,
        worldDay,
        `Military Pledge: ${power.shortName}`,
        `Your fleet’s backing raised regional stability in ${SEVEN_SEAS[power.homeSeaId].name}.`,
        'positive',
      );
      message = `${leader.name} welcomed your naval pledge (+12 Trust, +10 Regional Stability, +80 XP).`;
      break;
    }
    case 'mediate_dispute': {
      adjustTrust(10);
      const shift = shiftPowerRelationship(
        ss,
        powerId,
        partnerPower,
        14,
        `Captain mediated maritime dispute between ${power.shortName} and ${POLITICAL_POWERS[partnerPower].shortName}.`,
        worldDay,
      );
      ss.regionalState[power.homeSeaId].stability = Math.min(
        100,
        ss.regionalState[power.homeSeaId].stability + 8,
      );
      ss.regionalState[power.homeSeaId].lastChangeReason = `Diplomatic mediation calmed tensions with ${POLITICAL_POWERS[partnerPower].shortName}.`;
      ss.legacy.conflictsResolved += 1;
      progression.xp += 100;
      progressAccordObjective(progression, 'accord_ch4_free_port_crisis', 'ch4_support_negotiations');
      progressAccordObjective(progression, 'accord_ch6_war_of_crowns', 'ch6_negotiate_rivals');
      progressAccordObjective(progression, 'accord_ch7_seven_seas_accord', 'ch7_resolve_disputes');
      message = `Mediated dispute between ${power.shortName} & ${POLITICAL_POWERS[partnerPower].shortName} (${shift ? RELATION_STATUS_META[shift.newStatus].label : 'Improved'}, +100 XP).`;
      break;
    }
    case 'support_alliance': {
      const treatyRes = proposeMaritimeTreaty(progression, 'military_cooperation', powerId, partnerPower);
      if (treatyRes.ok) {
        progressAccordObjective(progression, 'accord_ch6_war_of_crowns', 'ch6_form_alliance');
        message = treatyRes.message;
      } else {
        adjustTrust(8);
        shiftPowerRelationship(ss, powerId, partnerPower, 10, `Supported cooperative alliance talks.`, worldDay);
        message = `Backed alliance initiative between ${power.shortName} & ${POLITICAL_POWERS[partnerPower].shortName} (+10 relation).`;
      }
      break;
    }
    case 'negotiate_exchange': {
      adjustTrust(10);
      ss.regionalState[power.homeSeaId].commercialActivity = Math.min(
        40,
        ss.regionalState[power.homeSeaId].commercialActivity + 10,
      );
      ss.regionalState[power.homeSeaId].lastChangeReason = `Harbor supply exchange boosted port commerce.`;
      progression.xp += 75;
      appendDiplomaticLog(
        ss,
        worldDay,
        `Supply Exchange: ${power.shortName}`,
        `Funded harbor cargo exchange in ${SEVEN_SEAS[power.homeSeaId].name} (+10 Commercial Activity).`,
        'positive',
      );
      message = `Completed harbor supply exchange with ${leader.name} (+10 Trust, +10 Commerce, +75 XP).`;
      break;
    }
    case 'request_reward': {
      adjustTrust(-10);
      progression.gold += 150;
      progression.society.profile.totalGoldEarned += 150;
      appendDiplomaticLog(
        ss,
        worldDay,
        `Diplomatic Honorarium: ${power.shortName}`,
        `${leader.name} granted 150g in recognition of your services.`,
        'neutral',
      );
      message = `${leader.name} awarded a 150g diplomatic honorarium (-10 favor).`;
      break;
    }
    case 'refuse_demand': {
      adjustTrust(-12);
      adjustLinkedFaction(powerId, -8);
      adjustLinkedFaction('free_port_confederation', 8);
      ss.leaderTrust.councilor_tomas_corvo = Math.min(100, (ss.leaderTrust.councilor_tomas_corvo ?? 0) + 8);
      ss.leaderTrust.captain_kaelen_redhand = Math.min(100, (ss.leaderTrust.captain_kaelen_redhand ?? 0) + 10);
      shiftPowerRelationship(
        ss,
        powerId,
        'free_port_confederation',
        -10,
        `Captain openly refused ${power.shortName}’s political demand.`,
        worldDay,
      );
      appendDiplomaticLog(
        ss,
        worldDay,
        `Demand Refused: ${power.shortName}`,
        `Defied ${leader.name}’s pressure—independent captains applaud your nerve.`,
        'negative',
      );
      message = `Refused ${leader.name}’s demand (-12 Trust here, +10 Pirate Lord & Free Port respect).`;
      break;
    }
  }

  return { ok: true, message };
}

/* ======================== 8. INTERNATIONAL TRADE INTEGRATION ======================== */

export const SEVEN_SEAS_TRADE_CONTRACTS: InternationalTradeContractSpec[] = [
  {
    id: 'contract_crown_freewater_rum',
    title: 'Crown–Tortuga Tariff Relief Shipment',
    fromSeaId: 'freewater_expanse',
    toSeaId: 'crown_sea',
    fromPortId: 'tortuga',
    toPortId: 'crownfall',
    sponsorPowerId: 'free_port_confederation',
    goodId: 'rum',
    requiredQty: 4,
    rewardGold: 290,
    rewardXp: 150,
    repBonus: 10,
    summary: 'Deliver 4 Tortuga Spiced Rum to Crownfall Grand Market to prove peaceful commerce between Sea II and Sea I.',
  },
  {
    id: 'contract_golden_northern_cloth',
    title: 'Golden Reach Winter Provisioning',
    fromSeaId: 'golden_reach',
    toSeaId: 'frostbound_sea',
    fromPortId: 'skull_island',
    toPortId: 'new_haven',
    sponsorPowerId: 'golden_merchant_league',
    goodId: 'cloth',
    requiredQty: 4,
    rewardGold: 360,
    rewardXp: 185,
    repBonus: 12,
    summary: 'Haul 4 Fine Sailcloth from Golden Cove to New Haven Outpost to supply Northern Dominion shipyards.',
  },
  {
    id: 'contract_northern_crown_timber',
    title: 'Dominion Oak Charter',
    fromSeaId: 'frostbound_sea',
    toSeaId: 'crown_sea',
    fromPortId: 'new_haven',
    toPortId: 'forgotten_fortress',
    sponsorPowerId: 'northern_dominion',
    goodId: 'northern_timber',
    requiredQty: 3,
    rewardGold: 420,
    rewardXp: 210,
    repBonus: 14,
    summary: 'Deliver 3 Northern Timber from Frostbound Sea to Ironwall Military Port under northern shipping sovereignty.',
  },
  {
    id: 'contract_stormglass_golden_crystal',
    title: 'Stormglass Navigation Exchange',
    fromSeaId: 'stormglass_sea',
    toSeaId: 'golden_reach',
    fromPortId: 'new_haven',
    toPortId: 'palm_haven',
    sponsorPowerId: 'abyssal_order',
    goodId: 'stormglass_crystal',
    requiredQty: 2,
    rewardGold: 460,
    rewardXp: 230,
    repBonus: 12,
    summary: 'Deliver 2 Stormglass Crystal to Palm Haven Pier to stabilize storm-season lighthouses.',
  },
  {
    id: 'contract_sunken_abyssal_coral',
    title: 'Sunken Realm Coral Preservation',
    fromSeaId: 'sunken_realm',
    toSeaId: 'stormglass_sea',
    fromPortId: 'whispering_cove',
    toPortId: 'misty_island',
    sponsorPowerId: 'sunken_legacy',
    goodId: 'sunken_coral',
    requiredQty: 3,
    rewardGold: 390,
    rewardXp: 210,
    repBonus: 12,
    summary: 'Bring 3 Sunken Reef Coral to Veiled Sanctum Outpost for First Dynasty preservation archives.',
  },
  {
    id: 'contract_abyssal_crown_obsidian',
    title: 'Ashen Frontier Forge Contract',
    fromSeaId: 'abyssal_frontier',
    toSeaId: 'crown_sea',
    fromPortId: 'ashen_frontier',
    toPortId: 'crownfall',
    sponsorPowerId: 'crown_of_crownfall',
    goodId: 'volcanic_obsidian',
    requiredQty: 3,
    rewardGold: 520,
    rewardXp: 260,
    repBonus: 14,
    summary: 'Transport 3 Volcanic Obsidian from Ashen Caldera to Crownfall Grand Market.',
  },
];

export function acceptInternationalTradeContract(
  progression: ProgressionState,
  contractId: string,
): { ok: boolean; message: string } {
  const ss = progression.sevenSeas;
  const spec = SEVEN_SEAS_TRADE_CONTRACTS.find((c) => c.id === contractId);
  if (!spec) return { ok: false, message: 'Trade contract not found.' };
  if (ss.completedTradeContractIds.includes(contractId)) {
    return { ok: false, message: `${spec.title} is already completed.` };
  }
  ss.activeTradeContractId = contractId;
  return { ok: true, message: `Accepted International Trade Contract: ${spec.title}.` };
}

/**
 * Validated delivery of real cargo from player's existing cargoHold (no free item generation,
 * no duplicate reward claims).
 */
export function completeInternationalTradeContract(
  progression: ProgressionState,
  contractId: string,
  atPortId?: PortId,
): { ok: boolean; message: string; goldEarned: number } {
  const ss = progression.sevenSeas;
  const spec = SEVEN_SEAS_TRADE_CONTRACTS.find((c) => c.id === contractId);
  if (!spec) return { ok: false, message: 'Trade contract not found.', goldEarned: 0 };
  if (ss.completedTradeContractIds.includes(contractId)) {
    return { ok: false, message: 'Contract reward already claimed.', goldEarned: 0 };
  }
  if (atPortId && atPortId !== spec.toPortId) {
    return { ok: false, message: `Deliver this cargo to ${spec.toPortId} port to complete the contract.`, goldEarned: 0 };
  }

  const held = progression.society.cargoHold.find((c) => c.goodId === spec.goodId);
  if (!held || held.qty < spec.requiredQty) {
    return {
      ok: false,
      message: `Need ${spec.requiredQty} units of ${spec.goodId.replace('_', ' ')} in your cargo hold (have ${held?.qty ?? 0}).`,
      goldEarned: 0,
    };
  }

  // Deduct actual cargo cleanly
  held.qty -= spec.requiredQty;
  if (held.qty <= 0) {
    progression.society.cargoHold = progression.society.cargoHold.filter((c) => c.goodId !== spec.goodId);
  }

  ss.completedTradeContractIds.push(contractId);
  if (ss.activeTradeContractId === contractId) ss.activeTradeContractId = null;
  ss.legacy.tradeAgreementsCompleted += 1;

  const worldDay = progression.livingWorld?.worldDay ?? 1;
  const sponsor = POLITICAL_POWERS[spec.sponsorPowerId];
  const destSeaPower = SEVEN_SEAS[spec.toSeaId].controllingPowerId;

  progression.gold += spec.rewardGold;
  progression.xp += spec.rewardXp;
  progression.society.profile.totalGoldEarned += spec.rewardGold;
  progression.society.profile.tradeDealsCompleted += 1;

  ss.leaderTrust[sponsor.leaderId] = Math.min(100, (ss.leaderTrust[sponsor.leaderId] ?? 0) + 10);
  if (sponsor.linkedFactionId) {
    progression.society.reputation[sponsor.linkedFactionId] = Math.min(
      100,
      (progression.society.reputation[sponsor.linkedFactionId] ?? 0) + spec.repBonus,
    );
  }
  shiftPowerRelationship(
    ss,
    spec.sponsorPowerId,
    destSeaPower,
    8,
    `Completed ${spec.title} shipping contract.`,
    worldDay,
  );
  ss.regionalState[spec.toSeaId].commercialActivity = Math.min(
    40,
    ss.regionalState[spec.toSeaId].commercialActivity + 8,
  );
  ss.regionalState[spec.toSeaId].lastChangeReason = `${spec.title} supplied local merchants.`;

  // Progress Chapter 1 / Chapter 2 / Chapter 7 trade route objectives
  progressAccordObjective(progression, 'accord_ch1_divided_ocean', 'ch1_discover_trade_route');
  progressAccordObjective(progression, 'accord_ch2_price_of_trade', 'ch2_recover_stolen_cargo');
  progressAccordObjective(progression, 'accord_ch7_seven_seas_accord', 'ch7_protect_trade_routes');

  return {
    ok: true,
    goldEarned: spec.rewardGold,
    message: `Completed ${spec.title}! +${spec.rewardGold}g, +${spec.rewardXp} XP, improved ${sponsor.shortName} relations.`,
  };
}

/**
 * Bounded price modifier integrated directly into existing society.ts:getPortGoodQuote
 * so treaties, regional prosperity, wars, and endings affect real market prices
 * without breaking anti-arbitrage bounds.
 */
export function getSevenSeasPortPriceModifier(
  sevenSeas: SevenSeasState | undefined,
  portId: PortId,
  goodId: TradeGoodId,
): { buyMult: number; sellMult: number; note: string | null } {
  if (!sevenSeas) return { buyMult: 1, sellMult: 1, note: null };
  const seaId = getSevenSeaForPort(portId);
  const sea = SEVEN_SEAS[seaId];
  const powerId = sea.controllingPowerId;
  const regState = sevenSeas.regionalState[seaId];

  let buyMult = 1.0;
  let sellMult = 1.0;
  let note: string | null = null;

  // Regional export/import specialty slight tuning
  if (sea.exports.includes(goodId)) {
    buyMult *= 0.96;
  } else if (sea.imports.includes(goodId)) {
    sellMult *= 1.05;
  }

  // Active Trade Agreement involving this sea's controlling power
  const hasTradeTreaty = sevenSeas.treaties.some(
    (t) => t.active && t.type === 'trade_agreement' && (t.powerA === powerId || t.powerB === powerId),
  );
  if (hasTradeTreaty) {
    buyMult *= 0.94;
    sellMult *= 1.06;
    note = 'Active Trade Agreement';
  }

  // Regional war increases buy costs (scarcity)
  const inWar = sevenSeas.activeWarPairs.some((pair) => pair.includes(powerId));
  if (inWar) {
    buyMult *= 1.12;
    note = 'Regional War Surcharge';
  }

  // Regional commercial activity shifts stock affordability modestly
  if (regState && regState.commercialActivity >= 15) {
    buyMult *= 0.97;
    sellMult *= 1.03;
  }

  // Campaign Ending permanent world trade effect
  if (sevenSeas.accordEndingId) {
    const ending = ACCORD_ENDINGS[sevenSeas.accordEndingId];
    if (ending) {
      sellMult *= ending.tradeMultiplier;
    }
  }

  return {
    buyMult: Math.max(0.84, Math.min(1.22, buyMult)),
    sellMult: Math.max(0.88, Math.min(1.18, sellMult)),
    note,
  };
}

/* ======================== 9. POLITICAL NAVAL CONFLICTS ======================== */

export const POLITICAL_CONFLICTS: PoliticalConflictSpec[] = [
  {
    id: 'conflict_tortuga_customs_blockade',
    kind: 'regional_blockade',
    title: 'Tortuga Outer Channel Customs Blockade',
    seaId: 'freewater_expanse',
    aggressorPowerId: 'crown_of_crownfall',
    defenderPowerId: 'free_port_confederation',
    targetPortId: 'tortuga',
    x: 45,
    z: 85,
    rewardGold: 340,
    rewardXp: 190,
    description: 'Royal Navy sloops have established a customs cordon outside Tortuga Harbor following disputed salvage seizures.',
    causeSummary: 'Escalating tariff disagreement between Crownfall Admiralty and Tortuga harbor council.',
    outcomeSummary: 'Lifting or negotiating past the cordon restores Tortuga shipping and advances the Free Port crisis.',
  },
  {
    id: 'conflict_golden_convoy_raid',
    kind: 'convoy_warfare',
    title: 'Palm Haven Merchant Convoy Ambush',
    seaId: 'golden_reach',
    aggressorPowerId: 'pirate_lords',
    defenderPowerId: 'golden_merchant_league',
    targetPortId: 'palm_haven',
    x: 375,
    z: 195,
    rewardGold: 380,
    rewardXp: 210,
    description: 'Pirate Lord raiders are intercepting Golden Merchant League grain and sailcloth convoys near Palm Haven.',
    causeSummary: 'Corsairs retaliate against League exclusivity contracts shutting out independent haulers.',
    outcomeSummary: 'Escorting the convoy strengthens Golden League stability; siding with raiders boosts Pirate Lord leverage.',
  },
  {
    id: 'conflict_frostbound_timber_defense',
    kind: 'territorial_defense',
    title: 'Frostbound Shipping Lane Defense',
    seaId: 'frostbound_sea',
    aggressorPowerId: 'crown_of_crownfall',
    defenderPowerId: 'northern_dominion',
    targetPortId: 'new_haven',
    x: -185,
    z: 920,
    rewardGold: 450,
    rewardXp: 245,
    description: 'Southern privateers and reconnaissance frigates are pressing into Frostbound timber lanes.',
    causeSummary: 'Competition for cured northern hull oak ahead of the naval arms buildup.',
    outcomeSummary: 'Defending northern waters earns Jarl Astrid’s gratitude and secures the Northern Accord.',
  },
  {
    id: 'conflict_stormglass_envoy_escort',
    kind: 'diplomatic_escort',
    title: 'Stormglass Conclave Envoy Escort',
    seaId: 'stormglass_sea',
    aggressorPowerId: 'golden_merchant_league',
    defenderPowerId: 'abyssal_order',
    targetPortId: 'misty_island',
    x: 340,
    z: 895,
    rewardGold: 430,
    rewardXp: 235,
    description: 'Escort Archivist Malakor’s courier cutter through contested Stormglass shoals carrying First Dynasty translations.',
    causeSummary: 'Rival expeditions seek to seize the Order’s newly recovered cathedral coordinates.',
    outcomeSummary: 'Safe delivery unlocks Chapter 5 Abyssal evidence and deepens Order trust.',
  },
  {
    id: 'conflict_crownfall_armistice_patrol',
    kind: 'armistice_enforcement',
    title: 'Crown Sea Armistice Enforcement',
    seaId: 'crown_sea',
    aggressorPowerId: 'pirate_lords',
    defenderPowerId: 'crown_of_crownfall',
    targetPortId: 'crownfall',
    x: -410,
    z: -45,
    rewardGold: 480,
    rewardXp: 270,
    description: 'Enforce a fragile truce line outside Crownfall while envoys gather for the Seven Seas summit.',
    causeSummary: 'Hardline captains on both sides try to sabotage peace negotiations.',
    outcomeSummary: 'Preserving the armistice prevents total naval war across Sea I and Sea II.',
  },
  {
    id: 'conflict_war_of_crowns_clash',
    kind: 'declaration_of_war',
    title: 'The Straits of Ironwall Fleet Clash',
    seaId: 'crown_sea',
    aggressorPowerId: 'crown_of_crownfall',
    defenderPowerId: 'free_port_confederation',
    targetPortId: 'forgotten_fortress',
    x: -190,
    z: 105,
    rewardGold: 620,
    rewardXp: 350,
    description: 'Open fleet engagement erupts near Ironwall Bastion as rival maritime coalitions test the balance of power.',
    causeSummary: 'Broken treaties and competing claims to First Dynasty ruins ignite open naval warfare.',
    outcomeSummary: 'Your command determines territorial control entering the final Seven Seas Accord.',
  },
];

export function resolvePoliticalConflict(
  progression: ProgressionState,
  conflictId: string,
  supportedPowerId?: PoliticalPowerId,
): { ok: boolean; message: string } {
  const ss = progression.sevenSeas;
  const spec = POLITICAL_CONFLICTS.find((c) => c.id === conflictId);
  if (!spec) return { ok: false, message: 'Political conflict not found.' };
  if (ss.resolvedConflictIds.includes(conflictId)) {
    return { ok: false, message: `${spec.title} has already been resolved.` };
  }

  const chosenPower = supportedPowerId ?? spec.defenderPowerId;
  const opposedPower =
    chosenPower === spec.defenderPowerId ? spec.aggressorPowerId : spec.defenderPowerId;
  const worldDay = progression.livingWorld?.worldDay ?? 1;

  ss.resolvedConflictIds.push(conflictId);
  ss.legacy.conflictsResolved += 1;
  if (spec.kind === 'regional_blockade' || spec.kind === 'territorial_defense') {
    ss.legacy.harborsProtected += 1;
  }
  if (!ss.legacy.kingdomsAssisted.includes(chosenPower)) {
    ss.legacy.kingdomsAssisted.push(chosenPower);
  }

  progression.gold += spec.rewardGold;
  progression.xp += spec.rewardXp;
  progression.society.profile.totalGoldEarned += spec.rewardGold;

  const chosenSpec = POLITICAL_POWERS[chosenPower];
  const opposedSpec = POLITICAL_POWERS[opposedPower];
  ss.leaderTrust[chosenSpec.leaderId] = Math.min(100, (ss.leaderTrust[chosenSpec.leaderId] ?? 0) + 14);
  ss.leaderTrust[opposedSpec.leaderId] = Math.max(-100, (ss.leaderTrust[opposedSpec.leaderId] ?? 0) - 6);
  if (chosenSpec.linkedFactionId) {
    progression.society.reputation[chosenSpec.linkedFactionId] = Math.min(
      100,
      (progression.society.reputation[chosenSpec.linkedFactionId] ?? 0) + 10,
    );
  }

  // Update regional world state & V13 blockade state if applicable
  const regState = ss.regionalState[spec.seaId];
  regState.stability = Math.min(100, regState.stability + 14);
  regState.activeConflictLabel = null;
  regState.lastChangeReason = `${spec.title} resolved in favor of ${chosenSpec.shortName}.`;

  if (spec.kind === 'regional_blockade' && spec.targetPortId && progression.fleet?.blockades) {
    const matchingBlockade = progression.fleet.blockades.find(
      (b) => b.portId === spec.targetPortId && b.active,
    );
    if (matchingBlockade) {
      matchingBlockade.active = false;
      matchingBlockade.timesBroken += 1;
    }
  }

  // Shift bilateral relationship realistically (armistice/escort heals; clash sharpens)
  const relDelta =
    spec.kind === 'armistice_enforcement' || spec.kind === 'diplomatic_escort' ? 12 : -8;
  shiftPowerRelationship(
    ss,
    spec.aggressorPowerId,
    spec.defenderPowerId,
    relDelta,
    `${spec.title} concluded with ${chosenSpec.shortName} prevailing.`,
    worldDay,
  );

  // Progress matching Seven Seas Accord chapter objectives
  if (conflictId === 'conflict_golden_convoy_raid') {
    progressAccordObjective(progression, 'accord_ch2_price_of_trade', 'ch2_escort_merchant_ships');
  } else if (conflictId === 'conflict_frostbound_timber_defense') {
    progressAccordObjective(progression, 'accord_ch3_northern_accord', 'ch3_protect_northern_route');
  } else if (conflictId === 'conflict_tortuga_customs_blockade') {
    progressAccordObjective(progression, 'accord_ch4_free_port_crisis', 'ch4_break_blockade');
  } else if (conflictId === 'conflict_stormglass_envoy_escort') {
    progressAccordObjective(progression, 'accord_ch5_abyssal_secret', 'ch5_confront_expeditions');
  } else if (conflictId === 'conflict_war_of_crowns_clash') {
    progressAccordObjective(progression, 'accord_ch6_war_of_crowns', 'ch6_lead_naval_missions');
  } else if (conflictId === 'conflict_crownfall_armistice_patrol') {
    progressAccordObjective(progression, 'accord_ch7_seven_seas_accord', 'ch7_protect_trade_routes');
  }

  return {
    ok: true,
    message: `Resolved ${spec.title} for ${chosenSpec.shortName}! +${spec.rewardGold}g, +${spec.rewardXp} XP.`,
  };
}

export function declarePoliticalWar(
  progression: ProgressionState,
  powerA: PoliticalPowerId,
  powerB: PoliticalPowerId,
  cause: string,
): { ok: boolean; message: string } {
  const ss = progression.sevenSeas;
  const worldDay = progression.livingWorld?.worldDay ?? 1;
  const key = getPowerPairKey(powerA, powerB);
  const rel = ss.relationships[key];
  if (!rel) return { ok: false, message: 'Invalid political pairing.' };

  rel.score = Math.min(rel.score, -75);
  rel.status = 'AT_WAR';
  rel.lastReason = cause;
  rel.updatedDay = worldDay;
  if (!ss.activeWarPairs.includes(key)) ss.activeWarPairs.push(key);

  // Break any active Non-Aggression or Military Cooperation treaties between warring powers
  for (const t of ss.treaties) {
    if (
      t.active &&
      ((t.powerA === powerA && t.powerB === powerB) || (t.powerA === powerB && t.powerB === powerA))
    ) {
      t.active = false;
      t.violated = true;
    }
  }

  const pA = POLITICAL_POWERS[powerA];
  const pB = POLITICAL_POWERS[powerB];
  ss.regionalState[pA.homeSeaId].patrolDensity = Math.min(100, ss.regionalState[pA.homeSeaId].patrolDensity + 25);
  ss.regionalState[pA.homeSeaId].stability = Math.max(15, ss.regionalState[pA.homeSeaId].stability - 20);
  ss.regionalState[pA.homeSeaId].activeConflictLabel = `War with ${pB.shortName}`;
  ss.regionalState[pB.homeSeaId].patrolDensity = Math.min(100, ss.regionalState[pB.homeSeaId].patrolDensity + 25);
  ss.regionalState[pB.homeSeaId].stability = Math.max(15, ss.regionalState[pB.homeSeaId].stability - 20);
  ss.regionalState[pB.homeSeaId].activeConflictLabel = `War with ${pA.shortName}`;

  appendDiplomaticLog(
    ss,
    worldDay,
    `WAR DECLARED: ${pA.shortName} vs ${pB.shortName}`,
    cause,
    'war',
  );
  return { ok: true, message: `${pA.name} and ${pB.name} are now AT WAR (${cause}).` };
}

/* ======================== 10. THE SEVEN SEAS ACCORD (7 CHAPTERS, 5 CHOICES, 5 ENDINGS) ======================== */

export const ACCORD_CHAPTERS: AccordChapterSpec[] = [
  {
    id: 'accord_ch1_divided_ocean',
    number: 1,
    title: 'Chapter 1: The Divided Ocean',
    seaId: 'freewater_expanse',
    summary:
      'Following the First Dynasty discoveries of The Forgotten Legacy, tensions flare between Crownfall and the Free Ports around neutral Tortuga Harbor.',
    objectives: [
      { id: 'ch1_visit_diplomatic_harbor', label: 'Visit Tortuga Harbor or Crownfall diplomatic quay', actionHint: 'Sail into Tortuga or Crownfall waters (or survey from Sea Map).', seaId: 'freewater_expanse' },
      { id: 'ch1_meet_representatives', label: 'Meet representatives of at least 2 maritime powers', actionHint: 'Request Audience with Queen Isolde & Councilor Tomas in Leaders tab.', seaId: 'crown_sea' },
      { id: 'ch1_investigate_dispute', label: 'Investigate the Crown–Free Port tariff dispute', actionHint: 'Deliver Diplomatic Documents to a regional leader.', seaId: 'freewater_expanse' },
      { id: 'ch1_discover_trade_route', label: 'Examine the damaged interregional trade route', actionHint: 'Complete an International Trade Contract or inspect Trade Routes.', seaId: 'golden_reach' },
      { id: 'ch1_recover_evidence', label: 'Recover evidence of an unknown maritime operation', actionHint: 'Investigate maritime intelligence in Chapter 1 briefing.', seaId: 'freewater_expanse' },
    ],
    rewardGold: 260,
    rewardXp: 210,
  },
  {
    id: 'accord_ch2_price_of_trade',
    number: 2,
    title: 'Chapter 2: The Price of Trade',
    seaId: 'golden_reach',
    summary:
      'Commercial rivalries paralyze Golden Reach shipping lanes as the Golden Merchant League pushes for exclusive charters.',
    objectives: [
      { id: 'ch2_escort_merchant_ships', label: 'Escort or resolve the Palm Haven convoy ambush', actionHint: 'Resolve Palm Haven Merchant Convoy Ambush in Conflicts tab.', seaId: 'golden_reach' },
      { id: 'ch2_examine_routes', label: 'Audit disrupted Golden Reach trade routes', actionHint: 'Inspect Golden Reach trade ledger.', seaId: 'golden_reach' },
      { id: 'ch2_negotiate_port_terms', label: 'Negotiate trade terms with port representatives', actionHint: 'Use Negotiate Trade Terms or sign a Trade Agreement.', seaId: 'golden_reach' },
      { id: 'ch2_recover_stolen_cargo', label: 'Recover & deliver disrupted commercial cargo', actionHint: 'Complete a Trade Contract or salvage lost freight.', seaId: 'golden_reach' },
      { id: 'ch2_decide_commercial_support', label: 'Decide which commercial interests to support (Choice B)', actionHint: 'Record Choice B in the Seven Seas Accord tab.', seaId: 'golden_reach' },
    ],
    choiceId: 'choice_b_golden_route',
    rewardGold: 340,
    rewardXp: 260,
  },
  {
    id: 'accord_ch3_northern_accord',
    number: 3,
    title: 'Chapter 3: The Northern Accord',
    seaId: 'frostbound_sea',
    summary:
      'Sail north into the Frostbound Sea to meet Jarl Astrid Halvorsen and prevent southern expansion from igniting a winter war.',
    objectives: [
      { id: 'ch3_meet_northern_leaders', label: 'Meet Jarl Astrid Halvorsen of the Northern Dominion', actionHint: 'Request Audience with Jarl Astrid in Leaders tab.', seaId: 'frostbound_sea' },
      { id: 'ch3_investigate_tensions', label: 'Investigate northern military patrol tensions', actionHint: 'Review Frostbound Sea intelligence.', seaId: 'frostbound_sea' },
      { id: 'ch3_explore_frozen_settlement', label: 'Chart Frostbound Coast or New Haven Outpost', actionHint: 'Discover Frostbound Sea waters or harbor.', seaId: 'frostbound_sea' },
      { id: 'ch3_protect_northern_route', label: 'Protect the northern timber shipping route', actionHint: 'Resolve Frostbound Shipping Lane Defense in Conflicts tab.', seaId: 'frostbound_sea' },
      { id: 'ch3_negotiate_northern_treaty', label: 'Negotiate a Northern maritime agreement (Choice C)', actionHint: 'Sign a treaty with Northern Dominion & make Choice C.', seaId: 'frostbound_sea' },
    ],
    choiceId: 'choice_c_northern_sovereignty',
    rewardGold: 420,
    rewardXp: 310,
  },
  {
    id: 'accord_ch4_free_port_crisis',
    number: 4,
    title: 'Chapter 4: The Free Port Crisis',
    seaId: 'freewater_expanse',
    summary:
      'Pressure mounts on Tortuga Harbor as customs blockades tighten and independent captains threaten open rebellion.',
    objectives: [
      { id: 'ch4_investigate_harbor', label: 'Investigate the threatened Free Port harbor', actionHint: 'Survey Freewater Expanse crisis status.', seaId: 'freewater_expanse' },
      { id: 'ch4_meet_independent_captains', label: 'Meet Councilor Tomas & Pirate Lord Kaelen', actionHint: 'Grant audiences with Free Port or Pirate Lord leaders.', seaId: 'freewater_expanse' },
      { id: 'ch4_support_negotiations', label: 'Mediate the harbor sovereignty negotiations', actionHint: 'Use Mediate Regional Dispute in Leaders tab.', seaId: 'freewater_expanse' },
      { id: 'ch4_break_blockade', label: 'Break the Tortuga customs blockade', actionHint: 'Resolve Tortuga Outer Channel Customs Blockade.', seaId: 'freewater_expanse' },
      { id: 'ch4_decide_independence', label: 'Determine whether Free Port independence survives (Choice A)', actionHint: 'Record Choice A in the Seven Seas Accord tab.', seaId: 'freewater_expanse' },
    ],
    choiceId: 'choice_a_crown_vs_freeports',
    rewardGold: 480,
    rewardXp: 360,
  },
  {
    id: 'accord_ch5_abyssal_secret',
    number: 5,
    title: 'Chapter 5: The Abyssal Secret',
    seaId: 'sunken_realm',
    summary:
      'The Abyssal Order reveals First Dynasty treaties submerged beneath the Sunken Realm—linking ancient history directly to today’s war.',
    objectives: [
      { id: 'ch5_investigate_ruins', label: 'Investigate underwater ruins of the Sunken Realm', actionHint: 'Discover any Endless Abyss biome or deploy to Coral Veil Bell [B].', seaId: 'sunken_realm' },
      { id: 'ch5_recover_records', label: 'Recover ancient First Dynasty records', actionHint: 'Transcribe a Submerged Archive or consult Echo of Archon Thalassa.', seaId: 'sunken_realm' },
      { id: 'ch5_examine_evidence', label: 'Examine First Dynasty evidence with Archivist Malakor', actionHint: 'Review Abyssal Secret findings in Accord tab.', seaId: 'stormglass_sea' },
      { id: 'ch5_confront_expeditions', label: 'Confront rival expedition fleets in Stormglass Sea', actionHint: 'Resolve Stormglass Conclave Envoy Escort.', seaId: 'stormglass_sea' },
      { id: 'ch5_decide_knowledge', label: 'Decide whether to reveal or guard ancient knowledge (Choice D)', actionHint: 'Record Choice D in the Seven Seas Accord tab.', seaId: 'abyssal_frontier' },
    ],
    choiceId: 'choice_d_ancient_knowledge',
    rewardGold: 560,
    rewardXp: 420,
  },
  {
    id: 'accord_ch6_war_of_crowns',
    number: 6,
    title: 'Chapter 6: The War of Crowns',
    seaId: 'crown_sea',
    summary:
      'Diplomatic patience fractures into open fleet engagements across Ironwall Straits; rival powers demand you choose your banner.',
    objectives: [
      { id: 'ch6_investigate_clash', label: 'Investigate the opening fleet confrontation', actionHint: 'Review War of Crowns battle dispatch.', seaId: 'crown_sea' },
      { id: 'ch6_form_alliance', label: 'Form or back a maritime military alliance', actionHint: 'Offer Military Aid or sign Military Cooperation.', seaId: 'crown_sea' },
      { id: 'ch6_lead_naval_missions', label: 'Command the Straits of Ironwall naval engagement', actionHint: 'Resolve The Straits of Ironwall Fleet Clash.', seaId: 'crown_sea' },
      { id: 'ch6_negotiate_rivals', label: 'Negotiate terms with rival admiralty envoys', actionHint: 'Use Mediate Regional Dispute with a warring power.', seaId: 'crown_sea' },
      { id: 'ch6_decide_peace_or_alliance', label: 'Determine the future of maritime territories (Choice E)', actionHint: 'Record Choice E in the Seven Seas Accord tab.', seaId: 'crown_sea' },
    ],
    choiceId: 'choice_e_peace_vs_alliance',
    rewardGold: 650,
    rewardXp: 480,
  },
  {
    id: 'accord_ch7_seven_seas_accord',
    number: 7,
    title: 'Chapter 7: The Seven Seas Accord',
    seaId: 'abyssal_frontier',
    summary:
      'All seven maritime powers gather at the final summit. Your treaties, alliances, and discoveries decide the lasting era of the Seven Seas.',
    objectives: [
      { id: 'ch7_complete_diplomatic_tasks', label: 'Ratify at least 3 active Maritime Treaties', actionHint: 'Sign 3 treaties across the Seven Seas.', seaId: 'crown_sea' },
      { id: 'ch7_resolve_disputes', label: 'Resolve remaining regional political disputes', actionHint: 'Mediate disputes or settle regional conflicts.', seaId: 'freewater_expanse' },
      { id: 'ch7_protect_trade_routes', label: 'Secure international shipping & armistice lanes', actionHint: 'Complete Crown Sea Armistice Enforcement or trade contract.', seaId: 'golden_reach' },
      { id: 'ch7_uncover_true_source', label: 'Uncover the true First Dynasty root of the conflict', actionHint: 'Synthesize Echo of Archon Thalassa’s testimony.', seaId: 'abyssal_frontier' },
      { id: 'ch7_seal_future', label: 'Ratify the Final Destiny of the Seven Seas', actionHint: 'Select your earned Seven Seas Ending below.', seaId: 'abyssal_frontier' },
    ],
    rewardGold: 950,
    rewardXp: 650,
  },
];

export const ACCORD_CHOICES: Record<AccordChoiceId, AccordChoiceSpec> = {
  choice_a_crown_vs_freeports: {
    id: 'choice_a_crown_vs_freeports',
    chapterId: 'accord_ch4_free_port_crisis',
    code: 'Choice A',
    title: 'Crown Law vs. Free Port Sovereignty',
    prompt: 'Crownfall demands Tortuga submit to Admiralty inspection; Councilor Tomas asks you to guarantee Free Port independence.',
    options: [
      {
        id: 'support_crown_law',
        label: 'Support the Royal Navy Charter',
        sublabel: 'Centralizes maritime law; strengthens Crownfall patrols & order.',
        favoredPowerId: 'crown_of_crownfall',
        opposedPowerId: 'free_port_confederation',
        endingWeight: 'the_age_of_empires',
        consequenceSummary: 'Crownfall gains regional leverage; Free Port captains grow guarded.',
      },
      {
        id: 'defend_free_ports',
        label: 'Defend Free Port Independence',
        sublabel: 'Preserves Tortuga self-rule; empowers Free Sailors & Pirate Lords.',
        favoredPowerId: 'free_port_confederation',
        opposedPowerId: 'crown_of_crownfall',
        endingWeight: 'the_free_ocean',
        consequenceSummary: 'Tortuga stays sovereign and vibrant; Crownfall raises naval vigilance.',
      },
    ],
  },
  choice_b_golden_route: {
    id: 'choice_b_golden_route',
    chapterId: 'accord_ch2_price_of_trade',
    code: 'Choice B',
    title: 'Golden League Monopoly vs. Open Routes',
    prompt: 'Arch-Factor Helena offers guaranteed convoy protection if the League receives exclusive rights over Palm Haven Strait.',
    options: [
      {
        id: 'grant_league_route',
        label: 'Grant Golden Merchant League Charter',
        sublabel: 'Boosts Golden Reach trade volume & convoy security.',
        favoredPowerId: 'golden_merchant_league',
        opposedPowerId: 'pirate_lords',
        endingWeight: 'the_age_of_empires',
        consequenceSummary: 'Golden League prosperity surges; Pirate Lords intensify coastal raids.',
      },
      {
        id: 'protect_open_merchants',
        label: 'Protect Regional Merchant Independence',
        sublabel: 'Keeps straits open to small harbors and independent traders.',
        favoredPowerId: 'free_port_confederation',
        opposedPowerId: 'golden_merchant_league',
        endingWeight: 'the_great_accord',
        consequenceSummary: 'Balanced tariffs emerge across Freewater & Golden Reach harbors.',
      },
    ],
  },
  choice_c_northern_sovereignty: {
    id: 'choice_c_northern_sovereignty',
    chapterId: 'accord_ch3_northern_accord',
    code: 'Choice C',
    title: 'Northern Sovereignty vs. Imperial Expansion',
    prompt: 'Jarl Astrid seeks recognition of Dominion ice-lanes while southern envoys push for joint imperial outposts.',
    options: [
      {
        id: 'back_northern_sovereignty',
        label: 'Guarantee Northern Sovereignty',
        sublabel: 'Wins Jarl Astrid’s enduring alliance & opens northern shipyards.',
        favoredPowerId: 'northern_dominion',
        opposedPowerId: 'crown_of_crownfall',
        endingWeight: 'the_great_accord',
        consequenceSummary: 'Northern Dominion commits its fleet to balanced regional diplomacy.',
      },
      {
        id: 'assist_southern_expansion',
        label: 'Back Southern Imperial Garrison',
        sublabel: 'Secures Crownfall timber supply at the cost of northern trust.',
        favoredPowerId: 'crown_of_crownfall',
        opposedPowerId: 'northern_dominion',
        endingWeight: 'the_shattered_seas',
        consequenceSummary: 'Northern tensions spike; patrol density rises across Frostbound Sea.',
      },
    ],
  },
  choice_d_ancient_knowledge: {
    id: 'choice_d_ancient_knowledge',
    chapterId: 'accord_ch5_abyssal_secret',
    code: 'Choice D',
    title: 'The First Dynasty Secret',
    prompt: 'The submerged tablets reveal how the First Dynasty’s rivalry shattered the Heart of the Abyss. Who should hold this truth?',
    options: [
      {
        id: 'reveal_to_all_powers',
        label: 'Reveal the Ancient Warning to All Seven Seas',
        sublabel: 'Unlocks the Forgotten Peace diplomatic path across rival courts.',
        favoredPowerId: 'sunken_legacy',
        opposedPowerId: 'abyssal_order',
        endingWeight: 'the_forgotten_peace',
        consequenceSummary: 'All courts learn the true history of the Deluge; ancient wisdom tempers war.',
      },
      {
        id: 'restrict_with_order',
        label: 'Seal the Archives Under Abyssal Order Guard',
        sublabel: 'Prevents weaponization but deepens suspicion among surface crowns.',
        favoredPowerId: 'abyssal_order',
        opposedPowerId: 'golden_merchant_league',
        endingWeight: 'the_shattered_seas',
        consequenceSummary: 'Abyssal Order fortifies Stormglass Sea; surface kingdoms fear hidden weapons.',
      },
    ],
  },
  choice_e_peace_vs_alliance: {
    id: 'choice_e_peace_vs_alliance',
    chapterId: 'accord_ch6_war_of_crowns',
    code: 'Choice E',
    title: 'Lasting Peace vs. Military Coalition',
    prompt: 'At the brink of the War of Crowns, you can summon an all-sea peace summit or lead a decisive war coalition.',
    options: [
      {
        id: 'negotiate_lasting_peace',
        label: 'Convene the Seven Seas Peace Summit',
        sublabel: 'De-escalates wars and paves the road to The Great Accord or Forgotten Peace.',
        favoredPowerId: 'free_port_confederation',
        opposedPowerId: 'pirate_lords',
        endingWeight: 'the_great_accord',
        consequenceSummary: 'Warring admirals accept a ceasefire pending your final Accord.',
      },
      {
        id: 'forge_war_coalition',
        label: 'Forge a Decisive Military Alliance',
        sublabel: 'Drives rival fleets out by force—leading toward Empire, Free Ocean, or Shattered Seas.',
        favoredPowerId: 'crown_of_crownfall',
        opposedPowerId: 'northern_dominion',
        endingWeight: 'the_shattered_seas',
        consequenceSummary: 'Fleet mobilization peaks; naval conquest reshapes the seven seas.',
      },
    ],
  },
};

export const ACCORD_CHOICE_ORDER: AccordChoiceId[] = [
  'choice_b_golden_route',
  'choice_c_northern_sovereignty',
  'choice_a_crown_vs_freeports',
  'choice_d_ancient_knowledge',
  'choice_e_peace_vs_alliance',
];

export const ACCORD_ENDINGS: Record<AccordEndingId, AccordEndingSpec> = {
  the_great_accord: {
    id: 'the_great_accord',
    code: 'Ending A',
    title: 'The Great Accord',
    subtitle: 'Treaty of the Seven Seas',
    epilogue:
      'Guided by your tireless diplomacy, Crownfall, the Free Ports, the Golden League, and the Northern Dominion sign the Seven Seas Accord—ending tariff wars and ushering in an era of lawful freedom.',
    worldEffects: [
      'Hostile naval tensions drop across all seven seas (+18 bilateral stability).',
      'International trade payouts rise (+8%) with stable shipping lanes.',
      'Diplomatic Envoy harbor access remains permanently honored.',
    ],
    tradeMultiplier: 1.08,
    patrolShift: -15,
    stabilityShift: 22,
    rewardTitleId: 'title_envoy_seven_seas',
  },
  the_age_of_empires: {
    id: 'the_age_of_empires',
    code: 'Ending B',
    title: 'The Age of Empires',
    subtitle: 'Sovereign Maritime Hegemony',
    epilogue:
      'Backed by your decisive charters, Crownfall and the Golden Merchant League unify the central trade lanes under centralized admiralty authority—bringing rigid order, heavy patrols, and imperial patronage.',
    worldEffects: [
      'Centralized Crown & League authority raises patrol density (+20) across core seas.',
      'Royal & League port trade gains +6% reliability; pirate coves face stricter pressure.',
      'Authorized Captain privileges grant premier shipyard standing.',
    ],
    tradeMultiplier: 1.06,
    patrolShift: 20,
    stabilityShift: 12,
    rewardTitleId: 'title_protector_crownfall',
  },
  the_free_ocean: {
    id: 'the_free_ocean',
    code: 'Ending C',
    title: 'The Free Ocean',
    subtitle: 'Sovereignty of Independent Sails',
    epilogue:
      'Tortuga Harbor and the independent ports stand unbroken. No crown claims the horizon; free captains, northern fleets, and open markets flourish across unfettered trade winds.',
    worldEffects: [
      'Freewater Expanse and independent ports reach peak commercial vitality (+10% free trade).',
      'Imperial patrol density recedes (-18) across outer seas.',
      'All restricted harbor barriers open to independent captains.',
    ],
    tradeMultiplier: 1.1,
    patrolShift: -18,
    stabilityShift: 8,
    rewardTitleId: 'title_friend_free_ports',
  },
  the_shattered_seas: {
    id: 'the_shattered_seas',
    code: 'Ending D',
    title: 'The Shattered Seas',
    subtitle: 'Age of Endless Naval Conflict',
    epilogue:
      'Negotiations collapse amid old grudges and imperial ambition. Warships prowl every strait, blockades multiply, and only captains forged in iron and cannon smoke rule the contested waters.',
    worldEffects: [
      'Naval patrol density surges (+28) and regional war tension rises across contested straits.',
      'Wartime scarcity raises combat bounties and risky smuggling margins.',
      'New naval conflict opportunities stay active across the Seven Seas.',
    ],
    tradeMultiplier: 0.96,
    patrolShift: 28,
    stabilityShift: -18,
    rewardTitleId: 'title_sovereign_horizon',
  },
  the_forgotten_peace: {
    id: 'the_forgotten_peace',
    code: 'Ending E',
    title: 'The Forgotten Peace',
    subtitle: 'Covenant of the First Dynasty',
    epilogue:
      'By uniting the submerged archives of the Sunken Realm with surface diplomacy, you fulfill Echo of Archon Thalassa’s ancient covenant—preserving the Heart of the Abyss and binding all seven seas in shared stewardship.',
    worldEffects: [
      'Ancient First Dynasty knowledge is preserved peacefully across Stormglass & Sunken realms.',
      'All 7 seas achieve maximum stability (+25) and +10% expedition & trade prosperity.',
      'Unlocks Keeper of the Sunken Legacy distinction and permanent harmony with the Abyssal Order.',
    ],
    tradeMultiplier: 1.1,
    patrolShift: -12,
    stabilityShift: 25,
    rewardTitleId: 'title_keeper_sunken_legacy',
  },
};

export const ACCORD_ENDING_ORDER: AccordEndingId[] = [
  'the_great_accord',
  'the_age_of_empires',
  'the_free_ocean',
  'the_shattered_seas',
  'the_forgotten_peace',
];

export function evaluateRecommendedEnding(progression: ProgressionState): AccordEndingId {
  const ss = progression.sevenSeas;
  const scores: Record<AccordEndingId, number> = {
    the_great_accord: ss.legacy.treatiesNegotiated * 2,
    the_age_of_empires: 0,
    the_free_ocean: 0,
    the_shattered_seas: ss.activeWarPairs.length * 3,
    the_forgotten_peace:
      (progression.abyss?.discoveredArchiveIds?.length ?? 0) >= 2 &&
      ss.accordChoices.choice_d_ancient_knowledge?.optionId === 'reveal_to_all_powers'
        ? 6
        : 0,
  };

  for (const cid of ACCORD_CHOICE_ORDER) {
    const picked = ss.accordChoices[cid];
    if (!picked) continue;
    const opt = ACCORD_CHOICES[cid].options.find((o) => o.id === picked.optionId);
    if (opt) scores[opt.endingWeight] += 3;
  }

  let best: AccordEndingId = 'the_great_accord';
  let bestVal = -1;
  for (const eid of ACCORD_ENDING_ORDER) {
    if (scores[eid] > bestVal) {
      bestVal = scores[eid];
      best = eid;
    }
  }
  return best;
}

export function progressAccordObjective(
  progression: ProgressionState,
  chapterId: AccordChapterId,
  objectiveId: string,
): { progressedNow: boolean; chapterCompletedNow: boolean; rewardGold: number; rewardXp: number } {
  const ss = progression.sevenSeas;
  const chapter = ACCORD_CHAPTERS.find((c) => c.id === chapterId);
  if (!chapter) return { progressedNow: false, chapterCompletedNow: false, rewardGold: 0, rewardXp: 0 };
  if (!chapter.objectives.some((o) => o.id === objectiveId)) {
    return { progressedNow: false, chapterCompletedNow: false, rewardGold: 0, rewardXp: 0 };
  }
  if (ss.accordCompletedObjectives.includes(objectiveId)) {
    return { progressedNow: false, chapterCompletedNow: false, rewardGold: 0, rewardXp: 0 };
  }

  ss.accordCompletedObjectives.push(objectiveId);
  const allDone = chapter.objectives.every((o) => ss.accordCompletedObjectives.includes(o.id));
  if (allDone && !ss.accordClaimedChapters.includes(chapterId)) {
    ss.accordClaimedChapters.push(chapterId);
    progression.gold += chapter.rewardGold;
    progression.xp += chapter.rewardXp;
    progression.society.profile.totalGoldEarned += chapter.rewardGold;
    if (chapter.number < 7 && ss.accordChapterNumber <= chapter.number) {
      ss.accordChapterNumber = chapter.number + 1;
    }
    return {
      progressedNow: true,
      chapterCompletedNow: true,
      rewardGold: chapter.rewardGold,
      rewardXp: chapter.rewardXp,
    };
  }

  return { progressedNow: true, chapterCompletedNow: false, rewardGold: 0, rewardXp: 0 };
}

export function makeAccordStoryChoice(
  progression: ProgressionState,
  choiceId: AccordChoiceId,
  optionId: string,
): { ok: boolean; message: string } {
  const ss = progression.sevenSeas;
  const spec = ACCORD_CHOICES[choiceId];
  if (!spec) return { ok: false, message: 'Story choice not found.' };
  if (ss.accordChoices[choiceId]) {
    return { ok: false, message: `${spec.code} has already been decided (${ss.accordChoices[choiceId]!.label}).` };
  }
  const opt = spec.options.find((o) => o.id === optionId);
  if (!opt) return { ok: false, message: 'Invalid option.' };

  const worldDay = progression.livingWorld?.worldDay ?? 1;
  ss.accordChoices[choiceId] = {
    optionId: opt.id,
    label: opt.label,
    consequence: opt.consequenceSummary,
    decidedDay: worldDay,
  };
  ss.legacy.politicalChoicesCount += 1;

  const fav = POLITICAL_POWERS[opt.favoredPowerId];
  const opp = POLITICAL_POWERS[opt.opposedPowerId];
  ss.leaderTrust[fav.leaderId] = Math.min(100, (ss.leaderTrust[fav.leaderId] ?? 0) + 15);
  ss.leaderTrust[opp.leaderId] = Math.max(-100, (ss.leaderTrust[opp.leaderId] ?? 0) - 10);
  if (fav.linkedFactionId) {
    progression.society.reputation[fav.linkedFactionId] = Math.min(
      100,
      (progression.society.reputation[fav.linkedFactionId] ?? 0) + 12,
    );
  }
  if (opp.linkedFactionId) {
    progression.society.reputation[opp.linkedFactionId] = Math.max(
      -100,
      (progression.society.reputation[opp.linkedFactionId] ?? 0) - 8,
    );
  }
  if (!ss.legacy.kingdomsAssisted.includes(opt.favoredPowerId)) {
    ss.legacy.kingdomsAssisted.push(opt.favoredPowerId);
  }

  // Trigger realistic world-state ripple from major political choice
  if (choiceId === 'choice_e_peace_vs_alliance' && optionId === 'forge_war_coalition') {
    declarePoliticalWar(
      progression,
      'crown_of_crownfall',
      'free_port_confederation',
      'Military coalition choice escalated the War of Crowns.',
    );
  } else {
    shiftPowerRelationship(
      ss,
      opt.favoredPowerId,
      opt.opposedPowerId,
      opt.endingWeight === 'the_great_accord' || opt.endingWeight === 'the_forgotten_peace' ? 12 : -14,
      `${spec.code}: ${opt.label}`,
      worldDay,
    );
  }

  // Mark corresponding chapter choice objective complete
  const objMap: Record<AccordChoiceId, [AccordChapterId, string]> = {
    choice_b_golden_route: ['accord_ch2_price_of_trade', 'ch2_decide_commercial_support'],
    choice_c_northern_sovereignty: ['accord_ch3_northern_accord', 'ch3_negotiate_northern_treaty'],
    choice_a_crown_vs_freeports: ['accord_ch4_free_port_crisis', 'ch4_decide_independence'],
    choice_d_ancient_knowledge: ['accord_ch5_abyssal_secret', 'ch5_decide_knowledge'],
    choice_e_peace_vs_alliance: ['accord_ch6_war_of_crowns', 'ch6_decide_peace_or_alliance'],
  };
  const [chapId, objId] = objMap[choiceId];
  progressAccordObjective(progression, chapId, objId);

  appendDiplomaticLog(ss, worldDay, `${spec.code}: ${opt.label}`, opt.consequenceSummary, 'treaty');
  return { ok: true, message: `${spec.code} recorded: ${opt.label} — ${opt.consequenceSummary}` };
}

export function finalizeSevenSeasEnding(
  progression: ProgressionState,
  requestedEndingId?: AccordEndingId,
): { ok: boolean; ending?: AccordEndingSpec; message: string } {
  const ss = progression.sevenSeas;
  if (ss.accordCompleted && ss.accordEndingId) {
    return {
      ok: false,
      ending: ACCORD_ENDINGS[ss.accordEndingId],
      message: `The Seven Seas Accord has already concluded (${ACCORD_ENDINGS[ss.accordEndingId].title}).`,
    };
  }
  const choicesMade = Object.keys(ss.accordChoices).length;
  if (choicesMade < 3) {
    return {
      ok: false,
      message: `Make at least 3 major Seven Seas Accord choices before sealing the final ending (${choicesMade}/3 made).`,
    };
  }

  const chosenId = requestedEndingId ?? evaluateRecommendedEnding(progression);
  if (
    chosenId === 'the_forgotten_peace' &&
    ss.accordChoices.choice_d_ancient_knowledge?.optionId !== 'reveal_to_all_powers'
  ) {
    return {
      ok: false,
      message: 'The Forgotten Peace requires revealing the First Dynasty warning in Choice D.',
    };
  }

  const ending = ACCORD_ENDINGS[chosenId];
  const worldDay = progression.livingWorld?.worldDay ?? 1;
  ss.accordCompleted = true;
  ss.accordEndingId = chosenId;
  ss.accordChapterNumber = 7;
  progressAccordObjective(progression, 'accord_ch7_seven_seas_accord', 'ch7_seal_future');

  // Apply genuine world-state consequences across all 7 seas!
  for (const seaId of SEVEN_SEA_ORDER) {
    const reg = ss.regionalState[seaId];
    reg.stability = Math.max(10, Math.min(100, reg.stability + ending.stabilityShift));
    reg.patrolDensity = Math.max(10, Math.min(100, reg.patrolDensity + ending.patrolShift));
    if (chosenId === 'the_great_accord' || chosenId === 'the_free_ocean' || chosenId === 'the_forgotten_peace') {
      reg.restrictedAccess = false;
      reg.activeConflictLabel = null;
      reg.commercialActivity = Math.min(40, reg.commercialActivity + 12);
    }
    if (chosenId === 'the_shattered_seas') {
      reg.activeConflictLabel = 'Post-Summit Naval Escalation';
    }
    reg.lastChangeReason = `${ending.title}: ${ending.subtitle}`;
  }

  if (chosenId === 'the_great_accord' || chosenId === 'the_forgotten_peace') {
    ss.activeWarPairs = [];
    for (const rel of Object.values(ss.relationships)) {
      rel.score = Math.min(100, rel.score + 18);
      rel.status = getRelationStatusFromScore(rel.score);
      rel.lastReason = `${ending.title} established lasting diplomatic peace.`;
      rel.updatedDay = worldDay;
    }
    ss.diplomaticEnvoyUntilDay = Math.max(ss.diplomaticEnvoyUntilDay, worldDay + 999);
  } else if (chosenId === 'the_shattered_seas') {
    declarePoliticalWar(
      progression,
      'crown_of_crownfall',
      'free_port_confederation',
      'Collapse of the Seven Seas summit ignited open war.',
    );
  }

  if (!progression.logbook.unlockedAchievements.includes('accord_peacemaker')) {
    progression.logbook.unlockedAchievements.push('accord_peacemaker');
  }

  appendDiplomaticLog(ss, worldDay, `CAMPAIGN ENDING: ${ending.title}`, ending.epilogue, 'treaty');
  return {
    ok: true,
    ending,
    message: `${ending.title} sealed! The political order of the Seven Seas has permanently shifted.`,
  };
}

/* ======================== 11. DISCOVERY, INITIAL STATE, HUD SUMMARY & MIGRATION ======================== */

export function recordSevenSeaDiscovery(
  progression: ProgressionState,
  seaId: SevenSeaId,
): { discoveredNow: boolean; sea: SevenSeaSpec } {
  const ss = progression.sevenSeas;
  const sea = SEVEN_SEAS[seaId];
  if (seaId === 'freewater_expanse' || seaId === 'crown_sea') {
    progressAccordObjective(progression, 'accord_ch1_divided_ocean', 'ch1_visit_diplomatic_harbor');
  } else if (seaId === 'frostbound_sea') {
    progressAccordObjective(progression, 'accord_ch3_northern_accord', 'ch3_explore_frozen_settlement');
  } else if (seaId === 'sunken_realm' || seaId === 'abyssal_frontier') {
    progressAccordObjective(progression, 'accord_ch5_abyssal_secret', 'ch5_investigate_ruins');
  }

  if (ss.discoveredSeas.includes(seaId)) {
    return { discoveredNow: false, sea };
  }
  ss.discoveredSeas.push(seaId);
  if (!ss.legacy.regionalDiscoveries.includes(seaId)) {
    ss.legacy.regionalDiscoveries.push(seaId);
  }
  progression.xp += 120;
  return { discoveredNow: true, sea };
}

export function createInitialRegionalStates(): Record<SevenSeaId, RegionalWorldState> {
  return {
    crown_sea: {
      seaId: 'crown_sea',
      commercialActivity: 12,
      patrolDensity: 65,
      stability: 72,
      restrictedAccess: false,
      activeConflictLabel: 'Customs Standoff with Free Ports',
      lastChangeReason: 'Royal Navy patrols maintain maritime tariffs.',
    },
    freewater_expanse: {
      seaId: 'freewater_expanse',
      commercialActivity: 10,
      patrolDensity: 35,
      stability: 58,
      restrictedAccess: false,
      activeConflictLabel: 'Tortuga Outer Channel Customs Blockade',
      lastChangeReason: 'Tortuga Harbor council resists royal customs sweeps.',
    },
    golden_reach: {
      seaId: 'golden_reach',
      commercialActivity: 18,
      patrolDensity: 45,
      stability: 64,
      restrictedAccess: false,
      activeConflictLabel: 'Palm Haven Convoy Ambush',
      lastChangeReason: 'Merchant convoys request escort through Palm Haven Strait.',
    },
    frostbound_sea: {
      seaId: 'frostbound_sea',
      commercialActivity: 4,
      patrolDensity: 50,
      stability: 62,
      restrictedAccess: false,
      activeConflictLabel: 'Southern Reconnaissance Tensions',
      lastChangeReason: 'Northern Dominion guards its frozen timber channels.',
    },
    stormglass_sea: {
      seaId: 'stormglass_sea',
      commercialActivity: 6,
      patrolDensity: 40,
      stability: 55,
      restrictedAccess: false,
      activeConflictLabel: 'Competing First Dynasty Expeditions',
      lastChangeReason: 'Abyssal Order monitors stormglass beacon activity.',
    },
    sunken_realm: {
      seaId: 'sunken_realm',
      commercialActivity: 0,
      patrolDensity: 20,
      stability: 70,
      restrictedAccess: false,
      activeConflictLabel: 'Unauthorized Surface Relic Looting',
      lastChangeReason: 'Ancient submerged temples remain guarded by deep currents.',
    },
    abyssal_frontier: {
      seaId: 'abyssal_frontier',
      commercialActivity: 2,
      patrolDensity: 30,
      stability: 45,
      restrictedAccess: false,
      activeConflictLabel: 'Race for the Heart of the Abyss',
      lastChangeReason: 'Deep trenches stir following First Dynasty discoveries.',
    },
  };
}

export function createInitialSevenSeasState(): SevenSeasState {
  const leaderTrust: Record<string, number> = {};
  for (const id of LEADER_ORDER) {
    leaderTrust[id] = id === 'councilor_tomas_corvo' ? 12 : 0;
  }
  return {
    schemaVersion: 1,
    discoveredSeas: ['freewater_expanse'],
    relationships: createInitialRelationships(),
    leaderTrust,
    audiencesGranted: ['councilor_tomas_corvo'],
    safePassagePowers: [],
    diplomaticEnvoyUntilDay: 0,
    treaties: [],
    regionalState: createInitialRegionalStates(),
    activeTradeContractId: 'contract_crown_freewater_rum',
    completedTradeContractIds: [],
    resolvedConflictIds: [],
    activeWarPairs: [],
    accordChapterNumber: 1,
    accordCompletedObjectives: [],
    accordClaimedChapters: [],
    accordChoices: {},
    accordCompleted: false,
    accordEndingId: null,
    legacy: {
      kingdomsAssisted: [],
      treatiesNegotiated: 0,
      conflictsResolved: 0,
      tradeAgreementsCompleted: 0,
      harborsProtected: 0,
      regionalDiscoveries: ['freewater_expanse'],
      factionAlliances: 0,
      politicalChoicesCount: 0,
    },
    diplomaticLog: [
      {
        id: 'dlog_init_1',
        worldDay: 1,
        title: 'The Seven Seas Stir',
        detail: 'First Dynasty discoveries have unsettled maritime powers. Councilor Tomas Corvo awaits at Tortuga Harbor.',
        tone: 'neutral',
      },
    ],
  };
}

export function buildSevenSeasHudSummary(params: {
  progression: ProgressionState;
  playerX: number;
  playerZ: number;
  underwaterDepth: number;
}): SevenSeasHudSummary {
  const { progression, playerX, playerZ, underwaterDepth } = params;
  const ss = progression.sevenSeas;
  const currentSeaId = getSevenSeaAtCoord(playerX, playerZ, underwaterDepth);
  const sea = SEVEN_SEAS[currentSeaId];
  const power = POLITICAL_POWERS[sea.controllingPowerId];
  const legalStatus = computeRegionalLegalStatus(progression, currentSeaId);
  const activeChapter =
    ACCORD_CHAPTERS.find((c) => c.number === ss.accordChapterNumber) ?? ACCORD_CHAPTERS[0];
  const nextObj = activeChapter.objectives.find(
    (o) => !ss.accordCompletedObjectives.includes(o.id),
  );

  return {
    currentSeaId,
    currentSeaName: sea.name,
    currentSeaAccentHex: sea.accentHex,
    controllingPowerName: power.shortName,
    legalStatus,
    legalStatusLabel: LEGAL_STATUS_META[legalStatus].label,
    activeTreatiesCount: ss.treaties.filter((t) => t.active).length,
    activeWarsCount: ss.activeWarPairs.length,
    discoveredSeasCount: ss.discoveredSeas.length,
    accordChapterNumber: ss.accordChapterNumber,
    accordChapterTitle: activeChapter.title,
    accordCompleted: ss.accordCompleted,
    accordEndingTitle: ss.accordEndingId ? ACCORD_ENDINGS[ss.accordEndingId].title : null,
    nextObjectiveLabel: ss.accordCompleted ? null : nextObj?.label ?? null,
  };
}

export function sanitizeSevenSeasState(raw: Partial<SevenSeasState> | undefined): SevenSeasState {
  const base = createInitialSevenSeasState();
  if (!raw || typeof raw !== 'object') return base;

  const validSeas = new Set<SevenSeaId>(SEVEN_SEA_ORDER);
  const validPowers = new Set<PoliticalPowerId>(POLITICAL_POWER_ORDER);
  const validEndings = new Set<AccordEndingId>(ACCORD_ENDING_ORDER);

  const discoveredSeas = Array.isArray(raw.discoveredSeas)
    ? raw.discoveredSeas.filter((id): id is SevenSeaId => validSeas.has(id))
    : base.discoveredSeas;
  if (!discoveredSeas.includes('freewater_expanse')) discoveredSeas.unshift('freewater_expanse');

  const relationships = createInitialRelationships();
  if (raw.relationships && typeof raw.relationships === 'object') {
    for (const key of Object.keys(relationships)) {
      const saved = raw.relationships[key];
      if (saved && typeof saved.score === 'number' && Number.isFinite(saved.score)) {
        const clamped = Math.max(-100, Math.min(100, Math.round(saved.score)));
        relationships[key] = {
          ...relationships[key],
          score: clamped,
          status: getRelationStatusFromScore(clamped),
          lastReason: typeof saved.lastReason === 'string' ? saved.lastReason : relationships[key].lastReason,
          updatedDay: typeof saved.updatedDay === 'number' ? saved.updatedDay : 1,
        };
      }
    }
  }

  const leaderTrust = { ...base.leaderTrust };
  if (raw.leaderTrust && typeof raw.leaderTrust === 'object') {
    for (const lid of LEADER_ORDER) {
      const val = raw.leaderTrust[lid];
      if (typeof val === 'number' && Number.isFinite(val)) {
        leaderTrust[lid] = Math.max(-100, Math.min(100, Math.round(val)));
      }
    }
  }

  const regionalState = createInitialRegionalStates();
  if (raw.regionalState && typeof raw.regionalState === 'object') {
    for (const sid of SEVEN_SEA_ORDER) {
      const s = raw.regionalState[sid];
      if (s && typeof s === 'object') {
        regionalState[sid] = {
          seaId: sid,
          commercialActivity:
            typeof s.commercialActivity === 'number'
              ? Math.max(-30, Math.min(40, Math.round(s.commercialActivity)))
              : regionalState[sid].commercialActivity,
          patrolDensity:
            typeof s.patrolDensity === 'number'
              ? Math.max(0, Math.min(100, Math.round(s.patrolDensity)))
              : regionalState[sid].patrolDensity,
          stability:
            typeof s.stability === 'number'
              ? Math.max(0, Math.min(100, Math.round(s.stability)))
              : regionalState[sid].stability,
          restrictedAccess: Boolean(s.restrictedAccess),
          activeConflictLabel: typeof s.activeConflictLabel === 'string' ? s.activeConflictLabel : null,
          lastChangeReason:
            typeof s.lastChangeReason === 'string' ? s.lastChangeReason : regionalState[sid].lastChangeReason,
        };
      }
    }
  }

  return {
    schemaVersion: 1,
    discoveredSeas,
    relationships,
    leaderTrust,
    audiencesGranted: Array.isArray(raw.audiencesGranted)
      ? raw.audiencesGranted.filter((id): id is string => typeof id === 'string' && id in SEVEN_SEAS_LEADERS)
      : base.audiencesGranted,
    safePassagePowers: Array.isArray(raw.safePassagePowers)
      ? raw.safePassagePowers.filter((p): p is PoliticalPowerId => validPowers.has(p))
      : [],
    diplomaticEnvoyUntilDay:
      typeof raw.diplomaticEnvoyUntilDay === 'number' && Number.isFinite(raw.diplomaticEnvoyUntilDay)
        ? Math.max(0, Math.floor(raw.diplomaticEnvoyUntilDay))
        : 0,
    treaties: Array.isArray(raw.treaties)
      ? raw.treaties.filter(
          (t): t is ActiveTreatyRecord =>
            Boolean(t && typeof t.id === 'string' && validPowers.has(t.powerA) && validPowers.has(t.powerB)),
        )
      : [],
    regionalState,
    activeTradeContractId:
      typeof raw.activeTradeContractId === 'string' &&
      SEVEN_SEAS_TRADE_CONTRACTS.some((c) => c.id === raw.activeTradeContractId)
        ? raw.activeTradeContractId
        : null,
    completedTradeContractIds: Array.isArray(raw.completedTradeContractIds)
      ? raw.completedTradeContractIds.filter((id): id is string => typeof id === 'string')
      : [],
    resolvedConflictIds: Array.isArray(raw.resolvedConflictIds)
      ? raw.resolvedConflictIds.filter((id): id is string => typeof id === 'string')
      : [],
    activeWarPairs: Array.isArray(raw.activeWarPairs)
      ? raw.activeWarPairs.filter((k): k is string => typeof k === 'string')
      : [],
    accordChapterNumber:
      typeof raw.accordChapterNumber === 'number'
        ? Math.max(1, Math.min(7, Math.floor(raw.accordChapterNumber)))
        : 1,
    accordCompletedObjectives: Array.isArray(raw.accordCompletedObjectives)
      ? raw.accordCompletedObjectives.filter((id): id is string => typeof id === 'string')
      : [],
    accordClaimedChapters: Array.isArray(raw.accordClaimedChapters)
      ? raw.accordClaimedChapters.filter((id): id is AccordChapterId => typeof id === 'string')
      : [],
    accordChoices: raw.accordChoices && typeof raw.accordChoices === 'object' ? { ...raw.accordChoices } : {},
    accordCompleted: Boolean(raw.accordCompleted),
    accordEndingId:
      raw.accordEndingId && validEndings.has(raw.accordEndingId) ? raw.accordEndingId : null,
    legacy: {
      kingdomsAssisted: Array.isArray(raw.legacy?.kingdomsAssisted)
        ? raw.legacy.kingdomsAssisted.filter((p): p is PoliticalPowerId => validPowers.has(p))
        : [],
      treatiesNegotiated: Math.max(0, Number(raw.legacy?.treatiesNegotiated) || 0),
      conflictsResolved: Math.max(0, Number(raw.legacy?.conflictsResolved) || 0),
      tradeAgreementsCompleted: Math.max(0, Number(raw.legacy?.tradeAgreementsCompleted) || 0),
      harborsProtected: Math.max(0, Number(raw.legacy?.harborsProtected) || 0),
      regionalDiscoveries: discoveredSeas.slice(),
      factionAlliances: Math.max(0, Number(raw.legacy?.factionAlliances) || 0),
      politicalChoicesCount: Math.max(0, Number(raw.legacy?.politicalChoicesCount) || 0),
    },
    diplomaticLog:
      Array.isArray(raw.diplomaticLog) && raw.diplomaticLog.length > 0
        ? raw.diplomaticLog.slice(0, 24)
        : base.diplomaticLog,
  };
}
