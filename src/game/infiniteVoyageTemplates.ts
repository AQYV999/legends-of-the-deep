import type { FactionId, ProgressionState, RegionId } from './types';
import type {
  GeneratedVoyageContract,
  ProceduralTreasureRarity,
  ProceduralTreasureSpec,
  VoyageArchetypeId,
  VoyageCategoryGroup,
  VoyageClueEntry,
  VoyageDestinationSpec,
  VoyageDifficulty,
  VoyageEncounterConfig,
  VoyageEnvironmentalCondition,
  VoyageObjectiveStep,
  VoyageValidationIssue,
} from './infiniteVoyageTypes';
import { pickSeeded, randIntSeeded } from './infiniteVoyageSeeds';

export interface VoyageIssuerSpec {
  id: string;
  name: string;
  portId: string;
  portName: string;
  factionId: FactionId;
}

export const VOYAGE_ISSUER_NPCS: readonly VoyageIssuerSpec[] = [
  {
    id: 'harbor_master',
    name: 'Captain Vance',
    portId: 'tortuga',
    portName: 'Tortuga Harbor',
    factionId: 'free_sailors',
  },
  {
    id: 'map_trader',
    name: 'Cartographer Ezra',
    portId: 'tortuga',
    portName: 'Tortuga Harbor',
    factionId: 'abyssal_order',
  },
  {
    id: 'faction_envoy',
    name: 'Envoy Corvus',
    portId: 'tortuga',
    portName: 'Tortuga Harbor',
    factionId: 'royal_navy',
  },
  {
    id: 'cargo_trader',
    name: 'Quartermaster Briggs',
    portId: 'tortuga',
    portName: 'Tortuga Harbor',
    factionId: 'golden_trade',
  },
  {
    id: 'mysterious_stranger',
    name: 'Vespera of the Deep',
    portId: 'tortuga',
    portName: 'Tortuga Harbor',
    factionId: 'abyssal_order',
  },
  {
    id: 'merchant_factor',
    name: 'Factor Linnea',
    portId: 'skull_island',
    portName: 'Skull Island',
    factionId: 'golden_trade',
  },
  {
    id: 'navy_quartermaster',
    name: 'Commodore Aldridge',
    portId: 'crownfall',
    portName: 'Crownfall',
    factionId: 'royal_navy',
  },
] as const;

/**
 * Canonical playable destinations validated against ISLANDS, UNDERWATER_SITES,
 * PORT_DOCK_COORDS, and ABYSSAL_LAIR inside contentRegistry.ts.
 */
export const VOYAGE_DESTINATIONS: readonly VoyageDestinationSpec[] = [
  {
    id: 'skull_island',
    name: 'Skull Island',
    regionId: 'core_archipelago',
    kind: 'island',
    x: 175,
    z: 135,
    minLevel: 1,
    requiresDiving: false,
    landmarks: ['Twin-Eyed Skull Crag', 'Jungle Ruins', 'Shipwreck Beach'],
    factionId: 'free_sailors',
  },
  {
    id: 'forgotten_fortress',
    name: 'Forgotten Fortress',
    regionId: 'core_archipelago',
    kind: 'island',
    x: -185,
    z: 145,
    minLevel: 2,
    requiresDiving: false,
    landmarks: ['Four-Tower Stone Bastion', 'Collapsed Armory', 'Cannon Ramparts'],
    factionId: 'royal_navy',
  },
  {
    id: 'misty_island',
    name: 'The Misty Island',
    regionId: 'core_archipelago',
    kind: 'island',
    x: 15,
    z: 275,
    minLevel: 2,
    requiresDiving: false,
    landmarks: ['Emerald Rune Obelisks', 'Veiled Monolith Circle', 'Mist Quay'],
    factionId: 'abyssal_order',
  },
  {
    id: 'sea_lane_central_passage',
    name: 'Central Trade Passage',
    regionId: 'core_archipelago',
    kind: 'sea_lane',
    x: 95,
    z: 72,
    minLevel: 1,
    requiresDiving: false,
    landmarks: ['Tortuga Channel Buoys', 'Skull Strait Marker'],
    factionId: 'golden_trade',
  },
  {
    id: 'sea_lane_bastion_channel',
    name: 'Bastion Approach Channel',
    regionId: 'core_archipelago',
    kind: 'sea_lane',
    x: -95,
    z: 82,
    minLevel: 1,
    requiresDiving: false,
    landmarks: ['Western Shoals', 'Old Watch Lanterns'],
    factionId: 'royal_navy',
  },
  {
    id: 'sea_lane_mist_strait',
    name: 'Northern Mist Strait',
    regionId: 'core_archipelago',
    kind: 'sea_lane',
    x: 12,
    z: 165,
    minLevel: 2,
    requiresDiving: false,
    landmarks: ['Shrouded Reefs', 'Driftwood Sound'],
    factionId: 'abyssal_order',
  },
  {
    id: 'shallow_wreck_shoal',
    name: 'Sunlit Wreck Shoals',
    regionId: 'core_archipelago',
    kind: 'underwater',
    x: 118,
    z: 178,
    minLevel: 1,
    requiresDiving: false,
    depthMeters: 8,
    landmarks: ['Split Brigantine Ribs', 'Amber Kelp Shelf'],
    factionId: 'abyssal_order',
  },
  {
    id: 'abyssal_lair',
    name: 'Abyssal Trench',
    regionId: 'core_archipelago',
    kind: 'lair',
    x: 135,
    z: 255,
    minLevel: 3,
    requiresDiving: false,
    landmarks: ['Black-Water Rim', 'Serpent Current'],
    factionId: 'abyssal_order',
  },
  {
    id: 'palm_haven',
    name: 'Palm Haven',
    regionId: 'shattered_archipelago',
    kind: 'port',
    x: 410,
    z: 40,
    minLevel: 2,
    requiresDiving: false,
    landmarks: ['Lagoon Fishing Pier', 'Coral Tavern'],
    factionId: 'golden_trade',
  },
  {
    id: 'skull_reach',
    name: 'Skull Reach',
    regionId: 'shattered_archipelago',
    kind: 'island',
    x: 580,
    z: 185,
    minLevel: 3,
    requiresDiving: false,
    landmarks: ['Timber Palisade', 'Smuggler Cave'],
    factionId: 'free_sailors',
  },
  {
    id: 'verdant_ruins',
    name: 'Verdant Ruins',
    regionId: 'shattered_archipelago',
    kind: 'island',
    x: 465,
    z: 345,
    minLevel: 3,
    requiresDiving: false,
    landmarks: ['Stepped Stone Temple', 'Three Rune Obelisks'],
    factionId: 'abyssal_order',
  },
  {
    id: 'whispering_cove',
    name: 'Whispering Cove',
    regionId: 'shattered_archipelago',
    kind: 'island',
    x: 640,
    z: -110,
    minLevel: 2,
    requiresDiving: false,
    landmarks: ['Beached Galleon Hull', 'Mist Cave'],
    factionId: 'free_sailors',
  },
  {
    id: 'crownfall',
    name: 'Crownfall',
    regionId: 'crownfall_coast',
    kind: 'port',
    x: -470,
    z: -85,
    minLevel: 2,
    requiresDiving: false,
    landmarks: ['Royal Stone Quay', 'Grand Admiralty Market'],
    factionId: 'royal_navy',
  },
  {
    id: 'coral_gardens',
    name: 'The Coral Gardens',
    regionId: 'sunken_kingdom',
    kind: 'underwater',
    x: 215,
    z: 425,
    minLevel: 2,
    requiresDiving: true,
    depthMeters: 13,
    landmarks: ['Luminous Staghorn Arches', 'Sunken Anchor Field'],
    factionId: 'abyssal_order',
  },
  {
    id: 'drowned_archive',
    name: 'The Drowned Archive',
    regionId: 'sunken_kingdom',
    kind: 'underwater',
    x: 295,
    z: 420,
    minLevel: 3,
    requiresDiving: true,
    depthMeters: 16,
    landmarks: ['Flooded Rotunda', 'Engraved Slate Stacks'],
    factionId: 'abyssal_order',
  },
  {
    id: 'abyssal_temple',
    name: 'The Abyssal Temple',
    regionId: 'sunken_kingdom',
    kind: 'underwater',
    x: 210,
    z: 505,
    minLevel: 4,
    requiresDiving: true,
    depthMeters: 18,
    landmarks: ['Sunken Basalt Colonnade', 'Tidal Sanctum Gate'],
    factionId: 'abyssal_order',
  },
  {
    id: 'ashen_frontier',
    name: 'Ashen Caldera',
    regionId: 'ashen_frontier',
    kind: 'island',
    x: -410,
    z: 455,
    minLevel: 4,
    requiresDiving: false,
    landmarks: ['Glowing Volcanic Crater', 'Obsidian Cave'],
    factionId: 'free_sailors',
  },
  {
    id: 'new_haven',
    name: 'New Haven',
    regionId: 'far_meridian',
    kind: 'port',
    x: 85,
    z: 760,
    minLevel: 4,
    requiresDiving: false,
    landmarks: ['Frontier Timber Docks', 'Navigation Archive'],
    factionId: 'abyssal_order',
  },
  {
    id: 'stormglass_island',
    name: 'Stormglass Island',
    regionId: 'far_meridian',
    kind: 'island',
    x: 410,
    z: 880,
    minLevel: 5,
    requiresDiving: false,
    landmarks: ['First Dynasty Lighthouse', 'Crystal Caves'],
    factionId: 'abyssal_order',
  },
  {
    id: 'frostbound_coast',
    name: 'The Frostbound Coast',
    regionId: 'far_meridian',
    kind: 'island',
    x: -340,
    z: 910,
    minLevel: 5,
    requiresDiving: false,
    landmarks: ['Wreck of The Borealis', 'Frozen Pier'],
    factionId: 'abyssal_order',
  },
  {
    id: 'last_horizon',
    name: 'The Last Horizon',
    regionId: 'far_meridian',
    kind: 'island',
    x: -45,
    z: 1190,
    minLevel: 6,
    requiresDiving: false,
    landmarks: ['Celestial Observatory Dome', 'Meridian Pedestal'],
    factionId: 'abyssal_order',
  },
] as const;

export const VOYAGE_DESTINATION_MAP: Record<string, VoyageDestinationSpec> = Object.fromEntries(
  VOYAGE_DESTINATIONS.map((d) => [d.id, d]),
);

export const VOYAGE_ISSUER_MAP: Record<string, VoyageIssuerSpec> = Object.fromEntries(
  VOYAGE_ISSUER_NPCS.map((n) => [n.id, n]),
);

export interface MissionArchetypeTemplate {
  id: VoyageArchetypeId;
  label: string;
  categoryGroup: VoyageCategoryGroup;
  allowedDestinationKinds: readonly VoyageDestinationSpec['kind'][];
  issuerIds: readonly string[];
  titlePrefixes: readonly string[];
  titleNouns: readonly string[];
  summaryTemplates: readonly string[];
  baseGold: number;
  baseXp: number;
  baseMinutes: number;
  factionRepDelta: number;
  preparationAdvice: string;
}

export const MISSION_ARCHETYPES: Record<VoyageArchetypeId, MissionArchetypeTemplate> = {
  treasure_expedition: {
    id: 'treasure_expedition',
    label: 'Treasure Expedition',
    categoryGroup: 'treasure',
    allowedDestinationKinds: ['island'],
    issuerIds: ['map_trader', 'harbor_master'],
    titlePrefixes: ['Chart of the', 'Lost Cache of', 'Buried Ledger of', 'Gilded Trail to'],
    titleNouns: ['Sunken Sovereign', 'Salt-Stained Doubloons', 'Red Compass', 'Corsair Vault'],
    summaryTemplates: [
      'Follow recovered bearing notes to {destination}, read the landmark clues near {landmark}, and unearth the hidden chest before rival crews arrive.',
      'A torn harbor ledger points toward {destination}. Trace the markings around {landmark} and bring the buried plunder home.',
    ],
    baseGold: 165,
    baseXp: 110,
    baseMinutes: 6,
    factionRepDelta: 6,
    preparationAdvice: 'Pack provisions and keep your cutlass ready for shore guards.',
  },
  naval_bounty: {
    id: 'naval_bounty',
    label: 'Naval Bounty',
    categoryGroup: 'naval',
    allowedDestinationKinds: ['sea_lane', 'island'],
    issuerIds: ['faction_envoy', 'harbor_master', 'navy_quartermaster'],
    titlePrefixes: ['Letter of Marque:', 'Bounty Hunt:', 'Intercept Order:', 'Corsair Warrant:'],
    titleNouns: ['Iron Wake', 'Black Sloop Squadron', 'Crimson Marauder', 'Reef Privateer'],
    summaryTemplates: [
      'Hostile raiders have been stalking vessels near {destination}. Intercept their patrol, break their broadside line, and collect the harbor warrant.',
      'Admiralty spotters reported an armed pirate hull lurking off {destination}. Engage and sink the target to secure the channel.',
    ],
    baseGold: 195,
    baseXp: 135,
    baseMinutes: 7,
    factionRepDelta: 8,
    preparationAdvice: 'Stock at least 20 cannonballs, chain shot, and hull planks before weighing anchor.',
  },
  underwater_salvage: {
    id: 'underwater_salvage',
    label: 'Underwater Salvage',
    categoryGroup: 'underwater',
    allowedDestinationKinds: ['underwater'],
    issuerIds: ['map_trader', 'mysterious_stranger'],
    titlePrefixes: ['Deep Recovery:', 'Tidal Salvage:', 'Submerged Manifest:', 'Sunken Bell of'],
    titleNouns: ['Gilded Astrolabe', 'Drowned Strongbox', 'Ambergris Cargo', 'Brass Sextant'],
    summaryTemplates: [
      'A storm-claimed wreck rests below {destination} near {landmark}. Dive to the seabed, recover the waterproofed cargo, and watch your air gauge.',
      'Salvagers spotted intact timbers beneath {destination}. Descend along {landmark} and haul up the lost manifest before currents scatter it.',
    ],
    baseGold: 185,
    baseXp: 125,
    baseMinutes: 7,
    factionRepDelta: 7,
    preparationAdvice: 'Check your diving gear and surface early when oxygen drops below 30%.',
  },
  merchant_escort: {
    id: 'merchant_escort',
    label: 'Merchant Escort & Trade',
    categoryGroup: 'trade',
    allowedDestinationKinds: ['port', 'island'],
    issuerIds: ['cargo_trader', 'merchant_factor'],
    titlePrefixes: ['Convoy Charter:', 'Protected Run:', 'Trade Dispatch:', 'Harbor Relief:'],
    titleNouns: ['Spice Brigantine', 'Timber Manifest', 'Copper Ingot Freight', 'Provision Convoy'],
    summaryTemplates: [
      'Escort high-priority freight toward {destination}, sweep raiders near {landmark}, and confirm safe harbor delivery.',
      'Merchants need an armed hull to clear the approach to {destination} and deliver trade ledgers past {landmark}.',
    ],
    baseGold: 175,
    baseXp: 115,
    baseMinutes: 6,
    factionRepDelta: 8,
    preparationAdvice: 'Maintain full sail integrity and keep hull planks stocked for escort skirmishes.',
  },
  lost_expedition: {
    id: 'lost_expedition',
    label: 'Lost Expedition',
    categoryGroup: 'exploration',
    allowedDestinationKinds: ['island', 'port'],
    issuerIds: ['map_trader', 'mysterious_stranger'],
    titlePrefixes: ['Trace of the', 'Missing Log of', 'Echoes of the', 'Uncharted Wake:'],
    titleNouns: ['Vanguard Crew', 'Seventh Survey', 'Amber Compass', 'Driftwood Fleet'],
    summaryTemplates: [
      'An earlier expedition vanished near {destination}. Investigate wreckage around {landmark}, piece together their captain’s log, and recover their final cache.',
      'Signal flares were last seen off {destination}. Chart {landmark} and uncover what became of the missing survey crew.',
    ],
    baseGold: 205,
    baseXp: 140,
    baseMinutes: 8,
    factionRepDelta: 7,
    preparationAdvice: 'Bring a spyglass and lantern for fog-bound ruins and shoreline caves.',
  },
  monster_contract: {
    id: 'monster_contract',
    label: 'Sea Monster Contract',
    categoryGroup: 'monster_hunt',
    allowedDestinationKinds: ['lair', 'sea_lane'],
    issuerIds: ['harbor_master', 'mysterious_stranger'],
    titlePrefixes: ['Deepwater Hunt:', 'Leviathan Warning:', 'Stalker of', 'Trench Bounty:'],
    titleNouns: ['Abyssal Brood', 'Tide-Breaker', 'Coral Maw', 'Black-Water Serpent'],
    summaryTemplates: [
      'Fishermen report violent swells and shattered hulls near {destination}. Track the predator through {landmark} and drive it back into the deep.',
      'A colossal sea beast has claimed the currents off {destination}. Prepare heavy shot and confront the threat.',
    ],
    baseGold: 245,
    baseXp: 175,
    baseMinutes: 9,
    factionRepDelta: 9,
    preparationAdvice: 'Load heavy cannonballs, repair hull to full strength, and carry extra planks.',
  },
  ancient_mystery: {
    id: 'ancient_mystery',
    label: 'Ancient Mystery',
    categoryGroup: 'legendary',
    allowedDestinationKinds: ['island', 'underwater'],
    issuerIds: ['mysterious_stranger', 'map_trader'],
    titlePrefixes: ['Cipher of the', 'First Dynasty', 'Star-Sealed', 'Obsidian Seal:'],
    titleNouns: ['Tidal Mechanism', 'Meridian Tablet', 'Sunstone Dial', 'Sunken Conclave'],
    summaryTemplates: [
      'Ancient glyphs discovered in port align with {destination}. Inspect the stones near {landmark}, decode the sequence, and claim the sealed relic.',
      'Scholars linked First Dynasty star charts to {destination}. Decipher the mechanism by {landmark} before the seal resets.',
    ],
    baseGold: 230,
    baseXp: 165,
    baseMinutes: 9,
    factionRepDelta: 8,
    preparationAdvice: 'Study every revealed clue carefully—the mechanism responds to the destination’s landmarks.',
  },
  emergency_voyage: {
    id: 'emergency_voyage',
    label: 'Emergency Harbor Dispatch',
    categoryGroup: 'trade',
    allowedDestinationKinds: ['port', 'island', 'sea_lane'],
    issuerIds: ['harbor_master', 'cargo_trader', 'faction_envoy'],
    titlePrefixes: ['Urgent Dispatch:', 'Distress Flare:', 'Emergency Charter:', 'Storm Relief:'],
    titleNouns: ['Harbor Shortage', 'Stranded Hull', 'Blockaded Quay', 'Beacon Repair'],
    summaryTemplates: [
      'Live harbor signals indicate an urgent situation around {destination}. Reach {landmark} swiftly, stabilize the crisis, and report back.',
      'Trade authorities raised a red pennant for {destination}. Sail directly toward {landmark} and resolve the maritime emergency.',
    ],
    baseGold: 210,
    baseXp: 145,
    baseMinutes: 6,
    factionRepDelta: 10,
    preparationAdvice: 'Carry repair planks and provisions for rapid response in rough weather.',
  },
};

export const VOYAGE_ARCHETYPE_ORDER: readonly VoyageArchetypeId[] = [
  'treasure_expedition',
  'naval_bounty',
  'underwater_salvage',
  'merchant_escort',
  'lost_expedition',
  'monster_contract',
  'ancient_mystery',
  'emergency_voyage',
] as const;

export const PROCEDURAL_TREASURE_TABLE: readonly ProceduralTreasureSpec[] = [
  {
    templateId: 'proc_tr_silver_compass',
    name: 'Tarnished Silver Compass',
    rarity: 'common',
    origin: 'Core Archipelago Merchant Guild',
    historicalBackground: 'Issued to apprentice pilots charting Tortuga’s outer shoals.',
    category: 'instrument',
    value: 95,
    tier: 'common_chest',
    unique: false,
  },
  {
    templateId: 'proc_tr_corsair_pouch',
    name: 'Salt-Sealed Doubloon Coffer',
    rarity: 'common',
    origin: 'Free Pirate Brotherhood',
    historicalBackground: 'Wax-bound copper box stamped with an old privateer tally.',
    category: 'coin_chest',
    value: 115,
    tier: 'common_chest',
    unique: false,
  },
  {
    templateId: 'proc_tr_coral_spyglass',
    name: 'Brass Reef-Runner Spyglass',
    rarity: 'uncommon',
    origin: 'Shattered Archipelago',
    historicalBackground: 'Etched with tidal markings to spot submerged coral spires at dusk.',
    category: 'instrument',
    value: 165,
    tier: 'gold_chest',
    unique: false,
  },
  {
    templateId: 'proc_tr_admiral_seal',
    name: 'Gilded Admiralty Dispatch Box',
    rarity: 'uncommon',
    origin: 'Crownfall Navy Archive',
    historicalBackground: 'Carried royal convoy ciphers before being lost in a squall.',
    category: 'captain_trophy',
    value: 190,
    tier: 'gold_chest',
    unique: false,
  },
  {
    templateId: 'proc_tr_dynasty_astrolabe',
    name: 'First Dynasty Star Astrolabe',
    rarity: 'rare',
    origin: 'The Misty Island Sanctum',
    historicalBackground: 'Engraved bronze rings aligned to ancient meridian constellations.',
    category: 'relic',
    value: 270,
    tier: 'gold_chest',
    unique: false,
  },
  {
    templateId: 'proc_tr_sunken_chalice',
    name: 'Barnacle-Crowned Abyssal Chalice',
    rarity: 'rare',
    origin: 'The Sunken Depths',
    historicalBackground: 'Recovered intact from a submerged temple vault beneath the coral shelf.',
    category: 'sunken_idol',
    value: 295,
    tier: 'gold_chest',
    unique: false,
  },
  {
    templateId: 'proc_tr_epic_meridian_prism',
    name: 'Stormglass Meridian Prism',
    rarity: 'epic',
    origin: 'Far Meridian Observatory',
    historicalBackground: 'Refracts moonlight into true-north bearings even inside dense sea fog.',
    category: 'relic',
    value: 420,
    tier: 'legendary_artifact',
    unique: true,
  },
  {
    templateId: 'proc_tr_epic_sovereign_ledger',
    name: 'Vanguard Sovereign’s Golden Ledger',
    rarity: 'epic',
    origin: 'Lost Seventh Expedition',
    historicalBackground: 'Bound in hammered gold leaf with coordinates to forgotten sea lanes.',
    category: 'captain_trophy',
    value: 455,
    tier: 'legendary_artifact',
    unique: true,
  },
  {
    templateId: 'proc_tr_legendary_tide_crown',
    name: 'Crown of the Endless Meridian',
    rarity: 'legendary',
    origin: 'First Dynasty High Vault',
    historicalBackground: 'A singular ceremonial navigator’s diadem forged from obsidian and sea-gold.',
    category: 'sunken_idol',
    value: 620,
    tier: 'legendary_artifact',
    unique: true,
  },
] as const;

export const REWARD_BOUNDS_BY_DIFFICULTY: Record<
  VoyageDifficulty,
  { minGold: number; maxGold: number; minXp: number; maxXp: number; maxPlanks: number }
> = {
  Beginner: { minGold: 90, maxGold: 260, minXp: 65, maxXp: 190, maxPlanks: 4 },
  Intermediate: { minGold: 150, maxGold: 380, minXp: 110, maxXp: 280, maxPlanks: 6 },
  Advanced: { minGold: 220, maxGold: 520, minXp: 165, maxXp: 400, maxPlanks: 8 },
  Expert: { minGold: 310, maxGold: 700, minXp: 230, maxXp: 540, maxPlanks: 10 },
  Legendary: { minGold: 420, maxGold: 920, minXp: 320, maxXp: 720, maxPlanks: 12 },
};

const ENV_CONDITIONS: readonly VoyageEnvironmentalCondition[] = [
  'Clear Trade Winds',
  'Dense Sea Fog',
  'Approaching Squall',
  'Abyssal Undertow',
  'Starlight Meridian',
  'Gale Crosswinds',
] as const;

export function selectDifficultyForPlayer(
  rng: () => number,
  playerLevel: number,
  isLongExpedition: boolean,
): VoyageDifficulty {
  const safeLevel = Math.max(1, Math.floor(playerLevel));
  if (isLongExpedition) {
    if (safeLevel >= 6) return 'Legendary';
    if (safeLevel >= 4) return 'Expert';
    if (safeLevel >= 2) return 'Advanced';
    return 'Intermediate';
  }
  const roll = rng();
  if (safeLevel <= 1) {
    return roll < 0.72 ? 'Beginner' : 'Intermediate';
  }
  if (safeLevel <= 2) {
    if (roll < 0.35) return 'Beginner';
    if (roll < 0.8) return 'Intermediate';
    return 'Advanced';
  }
  if (safeLevel <= 4) {
    if (roll < 0.2) return 'Intermediate';
    if (roll < 0.72) return 'Advanced';
    return 'Expert';
  }
  if (roll < 0.25) return 'Advanced';
  if (roll < 0.72) return 'Expert';
  return 'Legendary';
}

export function getUnlockedRegions(progression: ProgressionState): Set<RegionId> {
  const unlocked = new Set<RegionId>(['core_archipelago']);
  for (const r of progression.frontier?.unlockedRegions ?? []) {
    unlocked.add(r);
  }
  return unlocked;
}

export function selectValidDestination(
  rng: () => number,
  archetypeId: VoyageArchetypeId,
  progression: ProgressionState,
  recentDestinationIds: readonly string[],
  preferredDestinationId?: string | null,
): VoyageDestinationSpec {
  const template = MISSION_ARCHETYPES[archetypeId];
  const unlockedRegions = getUnlockedRegions(progression);
  const playerLevel = Math.max(1, progression.level || 1);
  const hasDivingGear = (progression.frontier?.ownedDivingGear?.length ?? 0) > 0;

  if (preferredDestinationId && VOYAGE_DESTINATION_MAP[preferredDestinationId]) {
    const preferred = VOYAGE_DESTINATION_MAP[preferredDestinationId];
    const regionOk = unlockedRegions.has(preferred.regionId);
    const divingOk = !preferred.requiresDiving || hasDivingGear;
    if (regionOk && divingOk) {
      return preferred;
    }
  }

  let candidates = VOYAGE_DESTINATIONS.filter((dest) => {
    if (!template.allowedDestinationKinds.includes(dest.kind)) return false;
    if (!unlockedRegions.has(dest.regionId)) return false;
    if (dest.requiresDiving && !hasDivingGear) return false;
    return dest.minLevel <= playerLevel + 2;
  });

  if (candidates.length === 0) {
    // Relax level filter within unlocked regions & matching kind
    candidates = VOYAGE_DESTINATIONS.filter(
      (dest) =>
        template.allowedDestinationKinds.includes(dest.kind) &&
        unlockedRegions.has(dest.regionId) &&
        (!dest.requiresDiving || hasDivingGear),
    );
  }

  if (candidates.length === 0) {
    // Final safe fallback inside core_archipelago
    candidates = VOYAGE_DESTINATIONS.filter(
      (dest) => dest.regionId === 'core_archipelago' && !dest.requiresDiving,
    );
  }

  const nonRecent = candidates.filter((d) => !recentDestinationIds.includes(d.id));
  const pool = nonRecent.length > 0 ? nonRecent : candidates;
  return pickSeeded(rng, pool);
}

export function selectEncounterConfig(
  rng: () => number,
  archetypeId: VoyageArchetypeId,
  difficulty: VoyageDifficulty,
  destination: VoyageDestinationSpec,
  envCondition: VoyageEnvironmentalCondition,
): VoyageEncounterConfig {
  const diffScale: Record<VoyageDifficulty, number> = {
    Beginner: 1,
    Intermediate: 2,
    Advanced: 3,
    Expert: 4,
    Legendary: 5,
  };
  const tier = diffScale[difficulty];
  const bossIncluded =
    tier >= 4 && (archetypeId === 'monster_contract' || archetypeId === 'naval_bounty' || rng() < 0.35);

  switch (archetypeId) {
    case 'naval_bounty': {
      const shipClass =
        tier <= 1 ? 'Pirate Sloop' : tier <= 3 ? 'Crimson Reaver' : 'Armored Galleon';
      return {
        kind: 'hostile_warships',
        label: `${shipClass} Squadron off ${destination.name}`,
        enemyCount: Math.min(3, Math.max(1, Math.ceil(tier / 2))),
        shipClass,
        environmentalHazard: envCondition,
        bossIncluded,
        threatRating: tier,
      };
    }
    case 'underwater_salvage': {
      const creatureKind = tier <= 2 ? 'Reef Shark Patrol' : 'Abyssal Moray & Current';
      return {
        kind: 'sea_creatures',
        label: `${creatureKind} around ${destination.name}`,
        enemyCount: Math.min(4, 1 + Math.floor(tier / 2)),
        creatureKind,
        environmentalHazard: envCondition,
        bossIncluded: false,
        threatRating: tier,
      };
    }
    case 'monster_contract': {
      const creatureKind = tier >= 4 ? 'Abyssal Leviathan Spawn' : 'Trench Reef-Stalker';
      return {
        kind: 'leviathan_threat',
        label: `${creatureKind} near ${destination.name}`,
        enemyCount: 1,
        creatureKind,
        environmentalHazard: envCondition,
        bossIncluded: tier >= 3,
        threatRating: Math.min(5, tier + 1),
      };
    }
    case 'merchant_escort':
    case 'emergency_voyage': {
      const hostile = rng() < 0.55;
      return {
        kind: hostile ? 'hostile_warships' : 'distressed_vessel',
        label: hostile
          ? `Raider Intercept near ${destination.name}`
          : `Storm-Battered Hull off ${destination.name}`,
        enemyCount: hostile ? Math.min(2, Math.max(1, Math.floor(tier / 2))) : 1,
        shipClass: hostile ? 'Raider Sloop' : undefined,
        environmentalHazard: envCondition,
        bossIncluded: false,
        threatRating: tier,
      };
    }
    case 'ancient_mystery': {
      return {
        kind: 'skeleton_guards',
        label: `Ancient Ruin Sentinels at ${destination.name}`,
        enemyCount: Math.min(5, 2 + Math.floor(tier / 2)),
        environmentalHazard: envCondition,
        bossIncluded,
        threatRating: tier,
      };
    }
    case 'lost_expedition': {
      return {
        kind: 'rival_hunters',
        label: `Rival Salvage Crew & Reef Hazards at ${destination.name}`,
        enemyCount: Math.min(4, 1 + Math.floor(tier / 2)),
        environmentalHazard: envCondition,
        bossIncluded: false,
        threatRating: tier,
      };
    }
    case 'treasure_expedition':
    default: {
      return {
        kind: 'skeleton_guards',
        label: `Cursed Cache Guards near ${destination.name}`,
        enemyCount: Math.min(4, 1 + Math.floor(tier / 2)),
        environmentalHazard: envCondition,
        bossIncluded: false,
        threatRating: tier,
      };
    }
  }
}

export function buildObjectiveChainAndClues(
  rng: () => number,
  archetypeId: VoyageArchetypeId,
  destination: VoyageDestinationSpec,
  issuer: VoyageIssuerSpec,
  isLongExpedition: boolean,
  encounter: VoyageEncounterConfig,
  worldStateTrigger: string | null,
): { objectives: VoyageObjectiveStep[]; clues: VoyageClueEntry[] } {
  const landmark = pickSeeded(rng, destination.landmarks);
  const secondLandmark = destination.landmarks[1] ?? destination.landmarks[0];
  const bearingLabel = `${destination.x >= 0 ? 'East' : 'West'} ${Math.abs(Math.round(destination.x))}, ${
    destination.z >= 0 ? 'North' : 'South'
  } ${Math.abs(Math.round(destination.z))}`;

  const objectives: VoyageObjectiveStep[] = [];
  const clues: VoyageClueEntry[] = [];

  if (isLongExpedition) {
    objectives.push({
      id: 'step_1_intel',
      title: `Consult ${issuer.name} at ${issuer.portName}`,
      description: `Review harbor bearings and seal the charter with ${issuer.name} before casting off.`,
      kind: 'gather_intel',
      destinationId: issuer.portId,
      destinationName: issuer.portName,
      x: issuer.portId === 'tortuga' ? 4 : destination.x,
      z: issuer.portId === 'tortuga' ? 14 : destination.z,
      targetNpcId: issuer.id,
      targetCount: 1,
      progress: 0,
      dependsOn: [],
      optional: false,
      completed: false,
      rewardContributionGold: 35,
      hintText: `Speak with ${issuer.name} or review the dispatch at ${issuer.portName}.`,
    });
  }

  const sailId = isLongExpedition ? 'step_2_sail' : 'step_1_sail';
  objectives.push({
    id: sailId,
    title: `Chart a course to ${destination.name}`,
    description: `Sail into ${destination.name} (${bearingLabel}) and approach ${landmark}.`,
    kind: 'sail_destination',
    destinationId: destination.id,
    destinationName: destination.name,
    x: destination.x,
    z: destination.z,
    targetCount: 1,
    progress: 0,
    dependsOn: isLongExpedition ? ['step_1_intel'] : [],
    optional: false,
    completed: false,
    rewardContributionGold: 45,
    hintText: `Follow the golden compass marker toward ${destination.name} (${bearingLabel}).`,
  });

  // Core archetype action step
  const actionId = isLongExpedition ? 'step_3_action' : 'step_2_action';
  switch (archetypeId) {
    case 'treasure_expedition':
      objectives.push({
        id: actionId,
        title: `Unearth the buried cache on ${destination.name}`,
        description: `Inspect markings beside ${landmark} and dig the buried chest on ${destination.name}.`,
        kind: 'dig_treasure',
        destinationId: destination.id,
        destinationName: destination.name,
        x: destination.x,
        z: destination.z,
        targetCount: 1,
        progress: 0,
        dependsOn: [sailId],
        optional: false,
        completed: false,
        rewardContributionGold: 85,
        hintText: `Go ashore on ${destination.name} and dig an X-marked sand cache or inspect ${landmark}.`,
      });
      clues.push(
        {
          id: 'clue_written_1',
          kind: 'written',
          title: 'Torn Ledger Note',
          text: `Bearings point straight to ${destination.name} (${bearingLabel}), buried twenty paces from ${landmark}.`,
          targetDestinationId: destination.id,
          revealed: true,
        },
        {
          id: 'clue_visual_2',
          kind: 'visual',
          title: 'Weathered Landmark Sketch',
          text: `Look for ${secondLandmark} framing the shoreline approach to ${destination.name}.`,
          targetDestinationId: destination.id,
          revealed: false,
        },
      );
      break;

    case 'naval_bounty':
      objectives.push({
        id: actionId,
        title: `Defeat ${encounter.label}`,
        description: `Engage and sink ${encounter.enemyCount} hostile vessel(s) patrolling ${destination.name}.`,
        kind: 'defeat_warship',
        destinationId: destination.id,
        destinationName: destination.name,
        x: destination.x,
        z: destination.z,
        targetCount: Math.max(1, encounter.enemyCount),
        progress: 0,
        dependsOn: [sailId],
        optional: false,
        completed: false,
        rewardContributionGold: 110,
        hintText: `Use chain shot to slow hostile vessels near ${destination.name}, then finish them with broadsides.`,
      });
      clues.push(
        {
          id: 'clue_nav_1',
          kind: 'navigation',
          title: 'Patrol Sighting Chart',
          text: `Lookouts clocked the ${encounter.shipClass ?? 'hostile warship'} cruising around ${destination.name} (${bearingLabel}).`,
          targetDestinationId: destination.id,
          revealed: true,
        },
        {
          id: 'clue_rumor_2',
          kind: 'npc_rumor',
          title: 'Tavern Watch Rumor',
          text: `Survivors from ${landmark} swear the captain turns broadside into the wind when pressed.`,
          targetDestinationId: destination.id,
          revealed: false,
        },
      );
      break;

    case 'underwater_salvage': {
      const targetDepth = destination.depthMeters ?? 8;
      objectives.push({
        id: actionId,
        title: `Dive and salvage wreck cargo at ${destination.name}`,
        description: `Descend to ${targetDepth}m beneath ${destination.name} near ${landmark} and recover the sunken strongbox.`,
        kind: 'underwater_salvage',
        destinationId: destination.id,
        destinationName: destination.name,
        x: destination.x,
        z: destination.z,
        requiredDepth: targetDepth,
        targetCount: 1,
        progress: 0,
        dependsOn: [sailId],
        optional: false,
        completed: false,
        rewardContributionGold: 100,
        hintText: `Drop anchor above ${destination.name} and dive down toward ${targetDepth}m depth near ${landmark}.`,
      });
      clues.push(
        {
          id: 'clue_uw_1',
          kind: 'underwater',
          title: 'Sounding Lead Record',
          text: `Lead lines struck oak timbers ${targetDepth} meters below ${destination.name} beside ${landmark}.`,
          targetDestinationId: destination.id,
          revealed: true,
        },
        {
          id: 'clue_wreck_2',
          kind: 'shipwreck_evidence',
          title: 'Floating Cargo Tag',
          text: `A waterlogged crate stamped for ${destination.name} drifted up with brass fastenings intact.`,
          targetDestinationId: destination.id,
          revealed: false,
        },
      );
      break;
    }

    case 'monster_contract':
      objectives.push({
        id: actionId,
        title: `Confront ${encounter.label}`,
        description: `Track the sea beast through ${destination.name} and survive its assault.`,
        kind: 'defeat_monster',
        destinationId: destination.id,
        destinationName: destination.name,
        x: destination.x,
        z: destination.z,
        targetCount: 1,
        progress: 0,
        dependsOn: [sailId],
        optional: false,
        completed: false,
        rewardContributionGold: 130,
        hintText: `Approach ${destination.name} with cannons loaded and keep moving to evade trench lunges.`,
      });
      clues.push(
        {
          id: 'clue_wreck_m1',
          kind: 'shipwreck_evidence',
          title: 'Splintered Hull Planks',
          text: `Massive bite scars on driftwood point directly to ${destination.name} (${bearingLabel}).`,
          targetDestinationId: destination.id,
          revealed: true,
        },
        {
          id: 'clue_rumor_m2',
          kind: 'npc_rumor',
          title: 'Whaler’s Warning',
          text: `The beast surfaces strongest near ${landmark} whenever dark swells gather.`,
          targetDestinationId: destination.id,
          revealed: false,
        },
      );
      break;

    case 'ancient_mystery':
      objectives.push({
        id: actionId,
        title: `Decode the ancient mechanism at ${destination.name}`,
        description: `Inspect the stone inscriptions near ${landmark} and align the relic seal.`,
        kind: 'solve_mechanism',
        destinationId: destination.id,
        destinationName: destination.name,
        x: destination.x,
        z: destination.z,
        targetCount: 1,
        progress: 0,
        dependsOn: [sailId],
        optional: false,
        completed: false,
        rewardContributionGold: 115,
        hintText: `Stand near ${landmark} on ${destination.name} and resolve the inscription mechanism.`,
      });
      clues.push(
        {
          id: 'clue_celestial_1',
          kind: 'celestial',
          title: 'First Dynasty Star Alignment',
          text: `The meridian arc intersects ${destination.name} (${bearingLabel}) directly above ${landmark}.`,
          targetDestinationId: destination.id,
          revealed: true,
        },
        {
          id: 'clue_written_a2',
          kind: 'written',
          title: 'Stone Rubbing Fragment',
          text: `Align the stone dial facing ${secondLandmark} to unlock the hidden chamber.`,
          targetDestinationId: destination.id,
          revealed: false,
        },
      );
      break;

    case 'merchant_escort':
    case 'emergency_voyage':
      objectives.push({
        id: actionId,
        title:
          archetypeId === 'emergency_voyage'
            ? `Stabilize maritime emergency at ${destination.name}`
            : `Complete protected convoy run to ${destination.name}`,
        description:
          worldStateTrigger ??
          `Deliver vital harbor supplies and clear hazards around ${landmark} at ${destination.name}.`,
        kind: 'deliver_cargo',
        destinationId: destination.id,
        destinationName: destination.name,
        x: destination.x,
        z: destination.z,
        targetCount: 1,
        progress: 0,
        dependsOn: [sailId],
        optional: false,
        completed: false,
        rewardContributionGold: 95,
        hintText: `Arrive at ${destination.name} and deliver cargo or confirm the relief dispatch.`,
      });
      clues.push(
        {
          id: 'clue_nav_e1',
          kind: 'navigation',
          title: 'Harbor Signal Dispatch',
          text: `Priority signal logged from ${destination.name} (${bearingLabel}) near ${landmark}.`,
          targetDestinationId: destination.id,
          revealed: true,
        },
      );
      break;

    case 'lost_expedition':
    default:
      objectives.push({
        id: actionId,
        title: `Investigate the lost camp at ${destination.name}`,
        description: `Search the shoreline wreckage near ${landmark} to uncover the expedition’s fate.`,
        kind: 'investigate_site',
        destinationId: destination.id,
        destinationName: destination.name,
        x: destination.x,
        z: destination.z,
        targetCount: 1,
        progress: 0,
        dependsOn: [sailId],
        optional: false,
        completed: false,
        rewardContributionGold: 95,
        hintText: `Explore ${destination.name} near ${landmark} and inspect the camp remnants.`,
      });
      clues.push(
        {
          id: 'clue_wreck_l1',
          kind: 'shipwreck_evidence',
          title: 'Water-Damaged Ship’s Log',
          text: `Last entry cites heavy surf off ${destination.name} (${bearingLabel}) beside ${landmark}.`,
          targetDestinationId: destination.id,
          revealed: true,
        },
        {
          id: 'clue_visual_l2',
          kind: 'visual',
          title: 'Charcoal Cliff Sketch',
          text: `Survivors sheltered beneath ${secondLandmark} before leaving a buried signal tube.`,
          targetDestinationId: destination.id,
          revealed: false,
        },
      );
      break;
  }

  // Long expeditions add a secondary investigation/return checkpoint
  if (isLongExpedition) {
    objectives.push({
      id: 'step_4_verify',
      title: `Cross-check secondary clue near ${secondLandmark}`,
      description: `Confirm the expedition’s final trail around ${secondLandmark} on ${destination.name}.`,
      kind: 'investigate_site',
      destinationId: destination.id,
      destinationName: destination.name,
      x: destination.x,
      z: destination.z,
      targetCount: 1,
      progress: 0,
      dependsOn: [actionId],
      optional: false,
      completed: false,
      rewardContributionGold: 70,
      hintText: `Inspect ${secondLandmark} at ${destination.name} before returning to harbor.`,
    });
    objectives.push({
      id: 'step_5_return',
      title: `Return expedition log to ${issuer.portName}`,
      description: `Report back to ${issuer.name} at ${issuer.portName} to close the grand charter.`,
      kind: 'return_harbor',
      destinationId: issuer.portId,
      destinationName: issuer.portName,
      x: issuer.portId === 'tortuga' ? 0 : destination.x,
      z: issuer.portId === 'tortuga' ? 0 : destination.z,
      targetNpcId: issuer.id,
      targetCount: 1,
      progress: 0,
      dependsOn: ['step_4_verify'],
      optional: false,
      completed: false,
      rewardContributionGold: 60,
      hintText: `Sail back to ${issuer.portName} and report to ${issuer.name} (or claim via the Voyage Board).`,
    });
  }

  // Optional bonus objective for extra gold & replayability
  objectives.push({
    id: 'step_bonus_optional',
    title: `Bonus: Survey ${secondLandmark} for extra chart notes`,
    description: `Optional field survey near ${secondLandmark} for bonus guild coin.`,
    kind: 'investigate_site',
    destinationId: destination.id,
    destinationName: destination.name,
    x: destination.x,
    z: destination.z,
    targetCount: 1,
    progress: 0,
    dependsOn: [sailId],
    optional: true,
    completed: false,
    rewardContributionGold: 45,
    hintText: `Inspect ${secondLandmark} while at ${destination.name} for an extra payout.`,
  });

  return { objectives, clues };
}

export function selectProceduralTreasure(
  rng: () => number,
  difficulty: VoyageDifficulty,
  isLongExpedition: boolean,
  claimedUniqueTreasureIds: readonly string[],
): ProceduralTreasureSpec | null {
  const dropChance: Record<VoyageDifficulty, number> = {
    Beginner: 0.45,
    Intermediate: 0.65,
    Advanced: 0.8,
    Expert: 0.92,
    Legendary: 1.0,
  };
  if (!isLongExpedition && rng() > dropChance[difficulty]) {
    return null;
  }

  const allowedRarities: Record<VoyageDifficulty, ProceduralTreasureRarity[]> = {
    Beginner: ['common', 'uncommon'],
    Intermediate: ['common', 'uncommon', 'rare'],
    Advanced: ['uncommon', 'rare'],
    Expert: ['rare', 'epic'],
    Legendary: ['rare', 'epic', 'legendary'],
  };
  const rarities = allowedRarities[difficulty];
  const pool = PROCEDURAL_TREASURE_TABLE.filter(
    (item) =>
      rarities.includes(item.rarity) &&
      (!item.unique || !claimedUniqueTreasureIds.includes(item.templateId)),
  );
  if (pool.length === 0) {
    // Fallback to non-unique treasure so duplicates of unique treasures never occur
    const nonUnique = PROCEDURAL_TREASURE_TABLE.filter((item) => !item.unique);
    return nonUnique.length > 0 ? pickSeeded(rng, nonUnique) : null;
  }
  return pickSeeded(rng, pool);
}

export function computeValidatedRewards(
  rng: () => number,
  archetypeId: VoyageArchetypeId,
  difficulty: VoyageDifficulty,
  isLongExpedition: boolean,
  progression: ProgressionState,
): {
  rewardGold: number;
  rewardXp: number;
  rewardPlanks: number;
  rewardTreasure: ProceduralTreasureSpec | null;
} {
  const template = MISSION_ARCHETYPES[archetypeId];
  const bounds = REWARD_BOUNDS_BY_DIFFICULTY[difficulty];
  const diffMult: Record<VoyageDifficulty, number> = {
    Beginner: 0.88,
    Intermediate: 1.15,
    Advanced: 1.48,
    Expert: 1.85,
    Legendary: 2.35,
  };

  // Controlled diminishing returns to prevent runaway inflation if player has completed many voyages
  const completedCount = progression.infiniteVoyages?.completedCount ?? 0;
  const antiInflationFactor = Math.max(0.82, 1 - Math.min(18, completedCount) * 0.01);
  const longMult = isLongExpedition ? 1.32 : 1.0;

  const rawGold = Math.round(
    template.baseGold * diffMult[difficulty] * longMult * antiInflationFactor * (0.94 + rng() * 0.14),
  );
  const rawXp = Math.round(
    template.baseXp * diffMult[difficulty] * longMult * (0.94 + rng() * 0.14),
  );

  const rewardGold = Math.max(bounds.minGold, Math.min(bounds.maxGold, rawGold));
  const rewardXp = Math.max(bounds.minXp, Math.min(bounds.maxXp, rawXp));
  const rewardPlanks = randIntSeeded(rng, 1, Math.max(2, Math.min(bounds.maxPlanks, 5)));

  const rewardTreasure = selectProceduralTreasure(
    rng,
    difficulty,
    isLongExpedition,
    progression.infiniteVoyages?.claimedUniqueTreasureIds ?? [],
  );

  return { rewardGold, rewardXp, rewardPlanks, rewardTreasure };
}

export function pickEnvironmentalCondition(
  rng: () => number,
  worldWeather: string | undefined,
): VoyageEnvironmentalCondition {
  if (worldWeather === 'storm') return 'Approaching Squall';
  if (worldWeather === 'foggy') return 'Dense Sea Fog';
  return pickSeeded(rng, ENV_CONDITIONS);
}

/**
 * MISSION_VALIDATOR
 * Strictly verifies destination existence, region accessibility, NPC existence,
 * objective DAG acyclicity, clue consistency, bounded economy rewards,
 * beginner boss fairness, and story non-contradiction.
 */
export function validateGeneratedContract(
  contract: GeneratedVoyageContract,
  progression?: ProgressionState,
): { valid: boolean; issues: VoyageValidationIssue[] } {
  const issues: VoyageValidationIssue[] = [];

  const dest = VOYAGE_DESTINATION_MAP[contract.destinationId];
  if (!dest) {
    issues.push({
      code: 'INVALID_DESTINATION',
      message: `Destination "${contract.destinationId}" does not exist in playable world catalog.`,
    });
  } else if (progression) {
    const unlocked = getUnlockedRegions(progression);
    if (!unlocked.has(dest.regionId)) {
      issues.push({
        code: 'INACCESSIBLE_REGION',
        message: `Region "${dest.regionId}" is not unlocked for the player.`,
      });
    }
  }

  if (!VOYAGE_ISSUER_MAP[contract.issuerNpcId]) {
    issues.push({
      code: 'INVALID_NPC',
      message: `Issuer NPC "${contract.issuerNpcId}" is not a verified harbor NPC.`,
    });
  }

  const requiredObjectives = contract.objectives.filter((o) => !o.optional);
  if (requiredObjectives.length === 0) {
    issues.push({
      code: 'EMPTY_OBJECTIVES',
      message: 'Contract has zero required objectives.',
    });
  }

  // Validate objective dependency DAG (existence + cycle detection via Kahn / DFS)
  const objById = new Map<string, VoyageObjectiveStep>();
  for (const obj of contract.objectives) {
    objById.set(obj.id, obj);
    if (obj.targetCount < 1 || !Number.isFinite(obj.targetCount)) {
      issues.push({
        code: 'EMPTY_OBJECTIVES',
        message: `Objective "${obj.id}" has invalid targetCount (${obj.targetCount}).`,
      });
    }
  }
  for (const obj of contract.objectives) {
    for (const dep of obj.dependsOn) {
      if (!objById.has(dep) || dep === obj.id) {
        issues.push({
          code: 'INVALID_DEPENDENCY',
          message: `Objective "${obj.id}" references invalid dependency "${dep}".`,
        });
      }
    }
  }

  // Cycle check
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const hasCycle = (id: string): boolean => {
    if (visiting.has(id)) return true;
    if (visited.has(id)) return false;
    visiting.add(id);
    const node = objById.get(id);
    if (node) {
      for (const dep of node.dependsOn) {
        if (objById.has(dep) && hasCycle(dep)) return true;
      }
    }
    visiting.delete(id);
    visited.add(id);
    return false;
  };
  for (const obj of contract.objectives) {
    if (hasCycle(obj.id)) {
      issues.push({
        code: 'CIRCULAR_DEPENDENCY',
        message: `Circular objective dependency detected involving "${obj.id}".`,
      });
      break;
    }
  }

  // Clue consistency check
  for (const clue of contract.clues) {
    if (clue.targetDestinationId !== contract.destinationId) {
      issues.push({
        code: 'CLUE_MISMATCH',
        message: `Clue "${clue.id}" targets "${clue.targetDestinationId}" instead of "${contract.destinationId}".`,
      });
    }
  }

  // Bounded reward check
  const bounds = REWARD_BOUNDS_BY_DIFFICULTY[contract.difficulty];
  if (
    !bounds ||
    contract.rewardGold < bounds.minGold ||
    contract.rewardGold > bounds.maxGold ||
    contract.rewardXp < bounds.minXp ||
    contract.rewardXp > bounds.maxXp
  ) {
    issues.push({
      code: 'REWARD_OUT_OF_BOUNDS',
      message: `Rewards (${contract.rewardGold}g / ${contract.rewardXp}xp) violate bounds for ${contract.difficulty}.`,
    });
  }

  // Fairness rule: Beginner voyages must never stack boss encounters
  if (contract.difficulty === 'Beginner' && contract.encounter.bossIncluded) {
    issues.push({
      code: 'UNFAIR_BEGINNER_BOSS',
      message: 'Beginner difficulty contract must not include boss encounters.',
    });
  }

  // Story non-contradiction: never use reserved unique Grand Adventure or campaign quest IDs
  if (
    contract.id.startsWith('adv_') ||
    contract.id.startsWith('quest_') ||
    contract.id.startsWith('chapter_')
  ) {
    issues.push({
      code: 'STORY_CONTRADICTION',
      message: `Procedural contract ID "${contract.id}" collides with reserved handcrafted story IDs.`,
    });
  }

  return {
    valid: issues.length === 0,
    issues,
  };
}

/**
 * Known-good handcrafted fallback contract if any procedural candidate fails validation.
 */
export function buildHandcraftedFallbackContract(
  seed: string,
  worldDay: number,
): GeneratedVoyageContract {
  const dest = VOYAGE_DESTINATION_MAP.skull_island;
  const issuer = VOYAGE_ISSUER_MAP.harbor_master;
  return {
    id: `iv_fallback_${seed}`,
    seed,
    archetypeId: 'treasure_expedition',
    categoryGroup: 'treasure',
    title: 'Harbor Reserve Charter: Skull Island Cache',
    summary:
      'Captain Vance keeps a verified reserve charter on hand: sail northeast to Skull Island, inspect Twin-Eyed Skull Crag, and recover the buried supply chest.',
    isLongExpedition: false,
    originPortId: issuer.portId,
    originPortName: issuer.portName,
    issuerNpcId: issuer.id,
    issuerName: issuer.name,
    destinationId: dest.id,
    destinationName: dest.name,
    regionId: dest.regionId,
    difficulty: 'Beginner',
    estimatedMinutes: 5,
    environmentalCondition: 'Clear Trade Winds',
    worldStateTrigger: null,
    requiredLevel: 1,
    requiresDivingGear: false,
    preparationAdvice: 'Pack provisions and watch for skeleton patrols near the beach.',
    objectives: [
      {
        id: 'step_1_sail',
        title: 'Sail to Skull Island',
        description: 'Weigh anchor from Tortuga Harbor and steer northeast to Skull Island.',
        kind: 'sail_destination',
        destinationId: dest.id,
        destinationName: dest.name,
        x: dest.x,
        z: dest.z,
        targetCount: 1,
        progress: 0,
        dependsOn: [],
        optional: false,
        completed: false,
        rewardContributionGold: 45,
        hintText: 'Follow the golden compass marker northeast to Skull Island (175, 135).',
      },
      {
        id: 'step_2_action',
        title: 'Dig the buried supply chest on Skull Island',
        description: 'Go ashore near Twin-Eyed Skull Crag and unearth a buried treasure spot.',
        kind: 'dig_treasure',
        destinationId: dest.id,
        destinationName: dest.name,
        x: dest.x,
        z: dest.z,
        targetCount: 1,
        progress: 0,
        dependsOn: ['step_1_sail'],
        optional: false,
        completed: false,
        rewardContributionGold: 85,
        hintText: 'Walk ashore on Skull Island and press E at an X-marked sand mound.',
      },
    ],
    clues: [
      {
        id: 'clue_fallback_1',
        kind: 'written',
        title: 'Captain Vance’s Bearing Slip',
        text: 'Skull Island lies northeast of Tortuga (East 175, North 135). Search beneath Twin-Eyed Skull Crag.',
        targetDestinationId: dest.id,
        revealed: true,
      },
    ],
    encounter: {
      kind: 'skeleton_guards',
      label: 'Skeleton Beach Patrol on Skull Island',
      enemyCount: 2,
      environmentalHazard: 'Clear Trade Winds',
      bossIncluded: false,
      threatRating: 1,
    },
    rewardGold: 150,
    rewardXp: 100,
    rewardPlanks: 2,
    rewardTreasure: PROCEDURAL_TREASURE_TABLE[0],
    factionId: 'free_sailors',
    factionRepDelta: 6,
    expiresDay: worldDay + 5,
    status: 'available',
    hintsUsed: 0,
    rewardClaimed: false,
    usedFallback: true,
  };
}
