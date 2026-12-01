import { SHIP_SPECIALIZATIONS } from './endgame';
import { getNavalWarPortEconomyModifier } from './fleet';
import type { FleetState } from './fleetTypes';
import { getLivingWorldPriceModifier } from './livingWorld';
import type { LivingWorldState } from './livingWorldTypes';
import { getShipEquipmentBonuses } from './meridian';
import { SHIP_CLASS_SPECS } from './navalCombat';
import { checkSevenSeasPortAccess, getSevenSeasPortPriceModifier } from './sevenSeas';
import type { SevenSeasState } from './sevenSeasTypes';
import { getSettlementPriceMultiplier, onWorldSimTradeCompleted } from './worldSimulation';
import type { WorldSimulationState } from './worldSimulationTypes';
import type {
  AchievementId,
  ActiveWorldSocietyEvent,
  CannonAmmoType,
  CrewMember,
  CrewQuality,
  CrewRole,
  EnemyShipClassId,
  FactionId,
  NotorietyRank,
  PortId,
  PortMarketState,
  ProgressionState,
  ReputationTier,
  ShipClassId,
  SocietyState,
  TradeGoodId,
  WorldSocietyEventKind,
} from './types';

/* ======================== 1. FACTIONS & REPUTATION ======================== */

export interface FactionConfig {
  id: FactionId;
  name: string;
  motto: string;
  homePort: PortId;
  colorHex: string;
  accentHex: string;
  summary: string;
  specialization: string;
  rivalFaction: FactionId;
  unlockedCosmeticId: string;
  unlockedCosmeticTier: ReputationTier;
  factionQuestId: string;
}

export const FACTIONS: Record<FactionId, FactionConfig> = {
  free_sailors: {
    id: 'free_sailors',
    name: 'The Free Sailors',
    motto: 'No Crown, No Chain, Only the Horizon',
    homePort: 'tortuga',
    colorHex: '#c94a38',
    accentHex: '#f0b254',
    summary:
      'Independent captains, smugglers, and tavern-born buccaneers operating out of Tortuga Harbor. They prize audacity, freedom, and shared plunder.',
    specialization: 'Smuggling runs, tavern recruits, rum & pirate supplies',
    rivalFaction: 'royal_navy',
    unlockedCosmeticId: 'flag_free_sailors',
    unlockedCosmeticTier: 'Trusted',
    factionQuestId: 'quest_free_sailors_smuggle',
  },
  royal_navy: {
    id: 'royal_navy',
    name: 'The Royal Navy',
    motto: 'Order Upon Every Tide',
    homePort: 'forgotten_fortress',
    colorHex: '#2b6ca3',
    accentHex: '#e6c36a',
    summary:
      'An iron-disciplined maritime power fortifying Ironwall Bastion Port to police sea lanes, escort convoys, and hunt notorious outlaws.',
    specialization: 'Weapons, metal ordnance, bounty charters & naval patrols',
    rivalFaction: 'free_sailors',
    unlockedCosmeticId: 'sails_royal_navy',
    unlockedCosmeticTier: 'Trusted',
    factionQuestId: 'quest_royal_navy_patrol',
  },
  golden_trade: {
    id: 'golden_trade',
    name: 'The Golden Trade Company',
    motto: 'Fair Ledger, Full Hold',
    homePort: 'skull_island',
    colorHex: '#d49b35',
    accentHex: '#5ac4c9',
    summary:
      'A wealthy mercantile syndicate commanding Golden Cove Trading Post and The Golden Nautilus. They reward reliable couriers and bulk cargo haulers.',
    specialization: 'Food, cloth, timber & profitable archipelago trade routes',
    rivalFaction: 'abyssal_order',
    unlockedCosmeticId: 'sails_golden_trade',
    unlockedCosmeticTier: 'Friendly',
    factionQuestId: 'quest_golden_trade_charter',
  },
  abyssal_order: {
    id: 'abyssal_order',
    name: 'The Abyssal Order',
    motto: 'What Sleeps Beneath Remembers',
    homePort: 'misty_island',
    colorHex: '#2ba688',
    accentHex: '#9d7fe8',
    summary:
      'Secretive scholars and sea-mystics stationed at Veiled Sanctum Outpost on The Misty Island, studying ancient obelisks and mythic deep-sea relics.',
    specialization: 'Exotic curiosities, ancient artifacts & deep-sea expeditions',
    rivalFaction: 'golden_trade',
    unlockedCosmeticId: 'outfit_abyssal_scholar',
    unlockedCosmeticTier: 'Trusted',
    factionQuestId: 'quest_abyssal_relic_hunt',
  },
};

export const FACTION_ORDER: FactionId[] = [
  'free_sailors',
  'royal_navy',
  'golden_trade',
  'abyssal_order',
];

export const REPUTATION_TIERS: Array<{
  tier: ReputationTier;
  minRep: number;
  buyDiscount: number; // fraction off buy price (negative = markup)
  sellBonus: number; // fraction added to sell price
  perkSummary: string;
}> = [
  { tier: 'Hated', minRep: -100, buyDiscount: -0.25, sellBonus: -0.2, perkSummary: 'Refuses trade & dispatches hostile patrols' },
  { tier: 'Hostile', minRep: -60, buyDiscount: -0.15, sellBonus: -0.1, perkSummary: 'Harsh port tariffs & patrol warnings' },
  { tier: 'Neutral', minRep: -20, buyDiscount: 0, sellBonus: 0, perkSummary: 'Standard port tariffs & open contracts' },
  { tier: 'Friendly', minRep: 20, buyDiscount: 0.06, sellBonus: 0.05, perkSummary: '6% port discount & Guild favor' },
  { tier: 'Trusted', minRep: 45, buyDiscount: 0.12, sellBonus: 0.1, perkSummary: '12% discount, faction cosmetics & priority stock' },
  { tier: 'Honored', minRep: 70, buyDiscount: 0.18, sellBonus: 0.15, perkSummary: '18% discount & +15% cargo trade payouts' },
  { tier: 'Legendary Ally', minRep: 90, buyDiscount: 0.24, sellBonus: 0.22, perkSummary: '24% discount, elite patronage & safe passage' },
];

export function getReputationTier(rep: number): ReputationTier {
  const clamped = Math.max(-100, Math.min(100, rep));
  let matched: ReputationTier = 'Hated';
  for (const row of REPUTATION_TIERS) {
    if (clamped >= row.minRep) matched = row.tier;
  }
  return matched;
}

export function getReputationTierMeta(rep: number) {
  const tier = getReputationTier(rep);
  return REPUTATION_TIERS.find((r) => r.tier === tier) ?? REPUTATION_TIERS[2];
}

export function canTradeAtPort(
  society: SocietyState,
  portId: PortId,
  progression?: ProgressionState,
): { allowed: boolean; reason?: string; controllingFaction: FactionId } {
  const port = PORT_ECONOMY_SPECS[portId];
  const ssAccess = progression?.sevenSeas
    ? checkSevenSeasPortAccess(progression, portId)
    : { allowed: true, overrideHostileBlock: false };
  if (!ssAccess.allowed) {
    return {
      allowed: false,
      controllingFaction: port.factionId,
      reason: ssAccess.reason,
    };
  }
  const rep = society.reputation[port.factionId] ?? 0;
  const tier = getReputationTier(rep);
  if (tier === 'Hated' && !ssAccess.overrideHostileBlock) {
    return {
      allowed: false,
      controllingFaction: port.factionId,
      reason: `${FACTIONS[port.factionId].name} refuses all trade with Hated enemies at ${port.portName}.`,
    };
  }
  if (
    port.factionId === 'royal_navy' &&
    (tier === 'Hostile' || society.notoriety >= 75) &&
    !ssAccess.overrideHostileBlock
  ) {
    return {
      allowed: false,
      controllingFaction: port.factionId,
      reason: `Royal Navy officers bar infamous outlaws from trading at ${port.portName}. Clear your bounty or negotiate Safe Passage [7].`,
    };
  }
  return { allowed: true, controllingFaction: port.factionId };
}

export function adjustFactionReputation(
  progression: ProgressionState,
  factionId: FactionId,
  delta: number,
  reason: string,
): {
  factionId: FactionId;
  prevRep: number;
  newRep: number;
  prevTier: ReputationTier;
  newTier: ReputationTier;
  tierChanged: boolean;
  unlockedCosmetic: string | null;
  summary: string;
} {
  const society = progression.society;
  const prevRep = society.reputation[factionId] ?? 0;
  const newRep = Math.max(-100, Math.min(100, Math.round(prevRep + delta)));
  const prevTier = getReputationTier(prevRep);
  const newTier = getReputationTier(newRep);
  society.reputation[factionId] = newRep;

  let unlockedCosmetic: string | null = null;
  const cfg = FACTIONS[factionId];
  const tierRank = (t: ReputationTier) => REPUTATION_TIERS.findIndex((r) => r.tier === t);
  if (
    tierRank(newTier) >= tierRank(cfg.unlockedCosmeticTier) &&
    !progression.upgrades.ownedIds.includes(cfg.unlockedCosmeticId)
  ) {
    progression.upgrades.ownedIds.push(cfg.unlockedCosmeticId);
    unlockedCosmetic = cfg.unlockedCosmeticId;
  }

  const sign = delta >= 0 ? '+' : '';
  return {
    factionId,
    prevRep,
    newRep,
    prevTier,
    newTier,
    tierChanged: prevTier !== newTier,
    unlockedCosmetic,
    summary: `${cfg.name} ${sign}${Math.round(delta)} Rep (${reason})`,
  };
}

/* ======================== 2. LIVING ECONOMY & TRADE ROUTES ======================== */

export interface TradeGoodSpec {
  id: TradeGoodId;
  name: string;
  basePrice: number;
  minPrice: number;
  maxPrice: number;
  category: 'Material' | 'Provision' | 'Manufactured' | 'Luxury' | 'Relic';
  description: string;
}

export const TRADE_GOODS: Record<TradeGoodId, TradeGoodSpec> = {
  wood: {
    id: 'wood',
    name: 'Seasoned Timber',
    basePrice: 24,
    minPrice: 14,
    maxPrice: 44,
    category: 'Material',
    description: 'Cured hull oak and spar pine sought by shipyards and fort garrisons.',
  },
  metal: {
    id: 'metal',
    name: 'Pig Iron & Brass',
    basePrice: 38,
    minPrice: 22,
    maxPrice: 70,
    category: 'Material',
    description: 'Smelted ingots forged into cannon barrels, anchors, and fittings.',
  },
  food: {
    id: 'food',
    name: 'Salted Provisions',
    basePrice: 20,
    minPrice: 12,
    maxPrice: 38,
    category: 'Provision',
    description: 'Crates of hardtack, citrus, and salted beef sustaining long ocean voyages.',
  },
  rum: {
    id: 'rum',
    name: 'Tortuga Spiced Rum',
    basePrice: 32,
    minPrice: 18,
    maxPrice: 60,
    category: 'Provision',
    description: 'Amber cane spirit prized in taverns and merchant ports across the sea.',
  },
  cloth: {
    id: 'cloth',
    name: 'Sailcloth & Silk',
    basePrice: 34,
    minPrice: 20,
    maxPrice: 64,
    category: 'Manufactured',
    description: 'Heavy canvas bolts and dyed merchant linens used for rigging and trade.',
  },
  weapons: {
    id: 'weapons',
    name: 'Cutlasses & Flintlocks',
    basePrice: 54,
    minPrice: 32,
    maxPrice: 98,
    category: 'Manufactured',
    description: 'Naval muskets, boarding blades, and black-powder chests.',
  },
  ship_supplies: {
    id: 'ship_supplies',
    name: 'Rigging & Pitch',
    basePrice: 28,
    minPrice: 16,
    maxPrice: 52,
    category: 'Material',
    description: 'Tarred hemp rope, caulking pitch, and brass pulley blocks.',
  },
  exotic_goods: {
    id: 'exotic_goods',
    name: 'Saffron & Sea Pearls',
    basePrice: 74,
    minPrice: 44,
    maxPrice: 136,
    category: 'Luxury',
    description: 'Rare archipelago spices and deep-reef pearls commanding high margins.',
  },
  ancient_artifacts: {
    id: 'ancient_artifacts',
    name: 'Tide-Carved Artifacts',
    basePrice: 112,
    minPrice: 68,
    maxPrice: 198,
    category: 'Relic',
    description: 'Runic sea-stone fragments and pre-fleet compasses coveted by collectors.',
  },
  spiced_fish: {
    id: 'spiced_fish',
    name: 'Smoked Reef Fish',
    basePrice: 26,
    minPrice: 15,
    maxPrice: 48,
    category: 'Provision',
    description: 'Citrus-cured snapper and dorado smoked along Palm Haven piers.',
  },
  sunken_coral: {
    id: 'sunken_coral',
    name: 'Luminous Sea Coral',
    basePrice: 84,
    minPrice: 50,
    maxPrice: 154,
    category: 'Luxury',
    description: 'Bioluminescent deep-reef coral prized by Crownfall apothecaries and artisans.',
  },
  volcanic_obsidian: {
    id: 'volcanic_obsidian',
    name: 'Volcanic Obsidian',
    basePrice: 126,
    minPrice: 76,
    maxPrice: 224,
    category: 'Relic',
    description: 'Razor-edged magma glass mined from the scorching Ashen Frontier caldera.',
  },
  northern_timber: {
    id: 'northern_timber',
    name: 'Frost-Cured Northern Timber',
    basePrice: 36,
    minPrice: 21,
    maxPrice: 66,
    category: 'Material',
    description: 'Dense cold-climate spruce prized by shipyards for ice-resistant hulls.',
  },
  stormglass_crystal: {
    id: 'stormglass_crystal',
    name: 'Stormglass Crystal',
    basePrice: 96,
    minPrice: 58,
    maxPrice: 174,
    category: 'Luxury',
    description: 'Luminous blue lightning-fused crystal harvested along Stormglass Island cliffs.',
  },
  maritime_instruments: {
    id: 'maritime_instruments',
    name: 'Maritime Instruments',
    basePrice: 68,
    minPrice: 40,
    maxPrice: 124,
    category: 'Manufactured',
    description: 'Brass sextants, chronometers, and gimbaled compasses crafted in New Haven.',
  },
  deep_ambergris: {
    id: 'deep_ambergris',
    name: 'Abyssal Ambergris',
    basePrice: 118,
    minPrice: 70,
    maxPrice: 210,
    category: 'Luxury',
    description: 'Rare northern marine resin commanding premium bids in Crownfall and Tortuga.',
  },
};

export const TRADE_GOOD_ORDER: TradeGoodId[] = [
  'wood',
  'metal',
  'food',
  'rum',
  'cloth',
  'weapons',
  'ship_supplies',
  'exotic_goods',
  'ancient_artifacts',
  'spiced_fish',
  'sunken_coral',
  'volcanic_obsidian',
  'northern_timber',
  'stormglass_crystal',
  'maritime_instruments',
  'deep_ambergris',
];

export interface PortEconomySpec {
  portId: PortId;
  portName: string;
  roleTitle: string;
  factionId: FactionId;
  surplusGoods: TradeGoodId[]; // lower price, deeper stock
  demandGoods: TradeGoodId[]; // higher price, low stock
  baseDanger: 'Low' | 'Moderate' | 'High';
  description: string;
}

export const PORT_ECONOMY_SPECS: Record<PortId, PortEconomySpec> = {
  tortuga: {
    portId: 'tortuga',
    portName: 'Tortuga Harbor',
    roleTitle: 'Free Pirate Port',
    factionId: 'free_sailors',
    surplusGoods: ['rum', 'ship_supplies'],
    demandGoods: ['weapons', 'exotic_goods', 'food'],
    baseDanger: 'Low',
    description: 'Bustling pirate haven rich in spiced rum and rigging, hungry for arms and luxury plunder.',
  },
  skull_island: {
    portId: 'skull_island',
    portName: 'Golden Cove Post',
    roleTitle: 'Merchant Island Depot',
    factionId: 'golden_trade',
    surplusGoods: ['food', 'cloth', 'wood'],
    demandGoods: ['rum', 'ancient_artifacts', 'metal'],
    baseDanger: 'Moderate',
    description: 'Golden Trade Company anchorage exporting timber, provisions, and sailcloth across the central sea.',
  },
  forgotten_fortress: {
    portId: 'forgotten_fortress',
    portName: 'Ironwall Military Port',
    roleTitle: 'Royal Navy Garrison',
    factionId: 'royal_navy',
    surplusGoods: ['weapons', 'metal'],
    demandGoods: ['wood', 'food', 'ship_supplies'],
    baseDanger: 'High',
    description: 'Fortified naval bastion forging iron ordnance and arms, constantly resupplying hull timber and rations.',
  },
  misty_island: {
    portId: 'misty_island',
    portName: 'Veiled Sanctum Outpost',
    roleTitle: 'Forgotten Relic Outpost',
    factionId: 'abyssal_order',
    surplusGoods: ['exotic_goods', 'ancient_artifacts', 'sunken_coral'],
    demandGoods: ['cloth', 'ship_supplies', 'metal', 'rum'],
    baseDanger: 'High',
    description: 'Mysterious Abyssal Order anchorage trading rare curios and tide-stone relics for basic expedition supplies.',
  },
  palm_haven: {
    portId: 'palm_haven',
    portName: 'Palm Haven Pier',
    roleTitle: 'Tropical Fishing Village',
    factionId: 'golden_trade',
    surplusGoods: ['spiced_fish', 'food', 'wood'],
    demandGoods: ['weapons', 'metal', 'cloth'],
    baseDanger: 'Low',
    description: 'Sunlit lagoon village exporting smoked reef fish and island timber across the Shattered Archipelago.',
  },
  whispering_cove: {
    portId: 'whispering_cove',
    portName: 'Whispering Cove Landing',
    roleTitle: 'Smuggler Salvage Anchorage',
    factionId: 'free_sailors',
    surplusGoods: ['sunken_coral', 'exotic_goods', 'rum'],
    demandGoods: ['ship_supplies', 'spiced_fish', 'wood'],
    baseDanger: 'High',
    description: 'Mist-veiled eastern salvage cove where free captains barter deep-reef coral and recovered wreck cargo.',
  },
  crownfall: {
    portId: 'crownfall',
    portName: 'Crownfall Grand Market',
    roleTitle: 'Royal Maritime Capital',
    factionId: 'royal_navy',
    surplusGoods: ['cloth', 'weapons', 'ship_supplies'],
    demandGoods: ['volcanic_obsidian', 'sunken_coral', 'spiced_fish', 'exotic_goods'],
    baseDanger: 'Low',
    description: 'Great stone harbor capital of the Royal Navy—paying premier gold for frontier obsidian, coral, and rare imports.',
  },
  ashen_frontier: {
    portId: 'ashen_frontier',
    portName: 'Ashen Caldera Outpost',
    roleTitle: 'Volcanic Mining Camp',
    factionId: 'abyssal_order',
    surplusGoods: ['volcanic_obsidian', 'metal'],
    demandGoods: ['food', 'spiced_fish', 'wood', 'ship_supplies', 'northern_timber'],
    baseDanger: 'High',
    description: 'Scorched black-sand prospector camp trading freshly mined Volcanic Obsidian for vital food and hull supplies.',
  },
  new_haven: {
    portId: 'new_haven',
    portName: 'New Haven Frontier Outpost',
    roleTitle: 'Far Meridian Exploration Hub',
    factionId: 'golden_trade',
    surplusGoods: ['northern_timber', 'stormglass_crystal', 'maritime_instruments', 'deep_ambergris'],
    demandGoods: ['rum', 'food', 'volcanic_obsidian', 'exotic_goods'],
    baseDanger: 'Low',
    description: 'Remote northern timber harbor exporting Stormglass Crystal, Northern Timber, and precision Maritime Instruments.',
  },
};

export const PORT_ORDER: PortId[] = [
  'tortuga',
  'skull_island',
  'forgotten_fortress',
  'misty_island',
  'palm_haven',
  'whispering_cove',
  'crownfall',
  'ashen_frontier',
  'new_haven',
];

export function createInitialPortMarkets(): Record<PortId, PortMarketState> {
  const markets = {} as Record<PortId, PortMarketState>;
  for (const portId of PORT_ORDER) {
    const spec = PORT_ECONOMY_SPECS[portId];
    const stock = {} as Record<TradeGoodId, number>;
    const recentPressure = {} as Record<TradeGoodId, number>;
    for (const goodId of TRADE_GOOD_ORDER) {
      if (spec.surplusGoods.includes(goodId)) {
        stock[goodId] = goodId === 'ancient_artifacts' ? 8 : 22;
      } else if (spec.demandGoods.includes(goodId)) {
        stock[goodId] = goodId === 'ancient_artifacts' ? 2 : 5;
      } else {
        stock[goodId] = goodId === 'ancient_artifacts' ? 4 : 12;
      }
      recentPressure[goodId] = 0;
    }
    markets[portId] = { portId, stock, recentPressure };
  }
  return markets;
}

export function getPortMaxStock(portId: PortId, goodId: TradeGoodId): number {
  const spec = PORT_ECONOMY_SPECS[portId];
  if (spec.surplusGoods.includes(goodId)) return goodId === 'ancient_artifacts' ? 10 : 28;
  if (spec.demandGoods.includes(goodId)) return goodId === 'ancient_artifacts' ? 6 : 14;
  return goodId === 'ancient_artifacts' ? 8 : 18;
}

export function getShipCargoCapacity(progression: ProgressionState): number {
  const cls = SHIP_CLASS_SPECS[progression.upgrades.shipClass] ?? SHIP_CLASS_SPECS.sloop;
  const storageExpanded = progression.upgrades.storage === 'storage_expanded' ? 12 : 0;
  const equipBonus = getShipEquipmentBonuses(progression).cargoBonus;
  const specBonus =
    SHIP_SPECIALIZATIONS[progression.endgame?.shipSpecialization ?? 'balanced']?.cargoBonus ?? 0;
  return Math.max(
    12,
    (progression.society.cargoCapacityBase || 16) +
      cls.storageBonus * 4 +
      storageExpanded +
      equipBonus +
      specBonus,
  );
}

export function getUsedCargoUnits(society: SocietyState): number {
  return society.cargoHold.reduce((sum, item) => sum + Math.max(0, item.qty), 0);
}

/** Deterministic supply-and-demand port quote with strict price range clamping */
export function getPortGoodQuote(
  society: SocietyState,
  portId: PortId,
  goodId: TradeGoodId,
  livingWorld?: LivingWorldState,
  fleet?: FleetState,
  sevenSeas?: SevenSeasState,
  worldSim?: WorldSimulationState,
): {
  buyPrice: number;
  sellPrice: number;
  stock: number;
  maxStock: number;
  demandLabel: 'Surplus' | 'Balanced' | 'High Demand';
} {
  const good = TRADE_GOODS[goodId];
  const portSpec = PORT_ECONOMY_SPECS[portId];
  const market = society.portMarkets[portId];
  const stock = Math.max(0, market?.stock[goodId] ?? 0);
  const maxStock = getPortMaxStock(portId, goodId);
  const stockRatio = maxStock > 0 ? stock / maxStock : 0.5;

  // Regional specialization baseline
  let mult = 1.0;
  let demandLabel: 'Surplus' | 'Balanced' | 'High Demand' = 'Balanced';
  if (portSpec.surplusGoods.includes(goodId)) {
    mult *= 0.74;
    demandLabel = 'Surplus';
  } else if (portSpec.demandGoods.includes(goodId)) {
    mult *= 1.32;
    demandLabel = 'High Demand';
  }

  // Stock scarcity pushes price up; abundant stock lowers price
  mult *= 1.18 - Math.min(1.0, stockRatio) * 0.34;

  // Recent buy/sell pressure (bounded)
  const pressure = Math.max(-0.22, Math.min(0.22, market?.recentPressure[goodId] ?? 0));
  mult *= 1 + pressure;

  // World Society Event price modifiers
  const ev = society.activeWorldEvent;
  if (ev) {
    if (ev.kind === 'trade_boom' && ev.targetPortId === portId && ev.targetGoodId === goodId) {
      mult *= 1.38;
      demandLabel = 'High Demand';
    } else if (ev.kind === 'pirate_blockade' && ev.targetPortId === portId) {
      mult *= 1.18;
    } else if (ev.kind === 'rare_merchant_arrival' && ev.targetPortId === portId && (goodId === 'exotic_goods' || goodId === 'ancient_artifacts')) {
      mult *= 0.82;
    } else if (ev.kind === 'ancient_artifact_discovery' && goodId === 'ancient_artifacts') {
      mult *= 1.24;
    }
  }

  // V10 Living Ocean Season / Festival / Faction War bounded economy modifier
  if (livingWorld) {
    const lwMod = getLivingWorldPriceModifier(livingWorld, portId, goodId);
    mult *= lwMod.multiplier;
    if (lwMod.multiplier >= 1.18) {
      demandLabel = 'High Demand';
    }
  }

  // V13 Harbor Blockade & Regional Naval Conquest bounded economy modifier
  if (fleet) {
    const warMod = getNavalWarPortEconomyModifier(fleet, portId);
    mult *= warMod.priceMultiplier;
    if (warMod.blockaded) {
      demandLabel = 'High Demand';
    }
  }

  // V15 Seven Seas treaties, war surcharges & regional trade specialties (bounded)
  const ssMod = getSevenSeasPortPriceModifier(sevenSeas, portId, goodId);

  // V24 Living World settlement shortage / prosperity bounded price modifier
  if (worldSim) {
    const wsMod = getSettlementPriceMultiplier(worldSim, portId, goodId);
    mult *= wsMod.multiplier;
    if (wsMod.shortageActive) {
      demandLabel = 'High Demand';
    }
  }

  // Faction reputation discount / sell bonus + Navigator crew bonus
  const rep = society.reputation[portSpec.factionId] ?? 0;
  const repMeta = getReputationTierMeta(rep);
  const crewBonuses = getCrewBonuses(society.crew);

  const rawMid = good.basePrice * mult;
  const clampedMid = Math.max(good.minPrice, Math.min(good.maxPrice, rawMid));

  // Small bid-ask spread prevents instant same-port buy/sell arbitrage exploits
  const buyPrice = Math.max(
    good.minPrice,
    Math.min(good.maxPrice, Math.round(clampedMid * (1.05 - repMeta.buyDiscount) * ssMod.buyMult)),
  );
  const sellPrice = Math.max(
    Math.floor(good.minPrice * 0.85),
    Math.min(
      Math.round(good.maxPrice * 1.1),
      Math.round(clampedMid * (0.93 + repMeta.sellBonus + crewBonuses.tradeBonusPct / 100) * ssMod.sellMult),
    ),
  );

  // Guarantee sellPrice at the SAME port never exceeds buyPrice (anti-exploit invariant)
  const safeSellPrice = Math.min(sellPrice, Math.max(1, buyPrice - 1));

  return {
    buyPrice,
    sellPrice: safeSellPrice,
    stock,
    maxStock,
    demandLabel,
  };
}

/** Validated, atomic-style trade purchase (prevents invalid qty, negative gold, over-buying stock, or overfilling hold) */
export function buyTradeGood(
  progression: ProgressionState,
  portId: PortId,
  goodId: TradeGoodId,
  rawQty: number,
): { ok: boolean; totalCost: number; qtyBought: number; message: string } {
  const qty = Math.floor(rawQty);
  if (!Number.isFinite(rawQty) || qty <= 0) {
    return { ok: false, totalCost: 0, qtyBought: 0, message: 'Select a valid positive quantity.' };
  }

  const access = canTradeAtPort(progression.society, portId, progression);
  if (!access.allowed) {
    return { ok: false, totalCost: 0, qtyBought: 0, message: access.reason ?? 'Port refuses trade.' };
  }

  const market = progression.society.portMarkets[portId];
  if (!market) {
    return { ok: false, totalCost: 0, qtyBought: 0, message: 'Unknown trading port.' };
  }

  const quote = getPortGoodQuote(
    progression.society,
    portId,
    goodId,
    progression.livingWorld,
    progression.fleet,
    progression.sevenSeas,
    progression.worldSim,
  );
  if (quote.stock < qty) {
    return {
      ok: false,
      totalCost: 0,
      qtyBought: 0,
      message: `Only ${quote.stock} ${TRADE_GOODS[goodId].name} available at ${PORT_ECONOMY_SPECS[portId].portName}.`,
    };
  }

  const capacity = getShipCargoCapacity(progression);
  const used = getUsedCargoUnits(progression.society);
  if (used + qty > capacity) {
    return {
      ok: false,
      totalCost: 0,
      qtyBought: 0,
      message: `Cargo hold space full (${used}/${capacity}). Free hold space or upgrade your ship.`,
    };
  }

  const totalCost = quote.buyPrice * qty;
  if (progression.gold < totalCost) {
    return {
      ok: false,
      totalCost: 0,
      qtyBought: 0,
      message: `Need ${totalCost} Gold (you have ${progression.gold}g).`,
    };
  }

  // Commit transaction
  progression.gold -= totalCost;
  market.stock[goodId] = Math.max(0, market.stock[goodId] - qty);
  market.recentPressure[goodId] = Math.min(0.22, (market.recentPressure[goodId] ?? 0) + qty * 0.025);

  const existing = progression.society.cargoHold.find((c) => c.goodId === goodId);
  if (existing) {
    const newQty = existing.qty + qty;
    existing.avgCost = Math.round((existing.avgCost * existing.qty + totalCost) / newQty);
    existing.qty = newQty;
  } else {
    progression.society.cargoHold.push({ goodId, qty, avgCost: quote.buyPrice });
  }

  if (progression.worldSim) {
    onWorldSimTradeCompleted(progression, portId, goodId, qty, false);
  }

  return {
    ok: true,
    totalCost,
    qtyBought: qty,
    message: `Bought ${qty}x ${TRADE_GOODS[goodId].name} for ${totalCost}g.`,
  };
}

/** Validated cargo sale (prevents selling nonexistent items or invalid qty; tracks profit, routes & faction rep) */
export function sellTradeGood(
  progression: ProgressionState,
  portId: PortId,
  goodId: TradeGoodId,
  rawQty: number,
): {
  ok: boolean;
  revenue: number;
  profit: number;
  qtySold: number;
  repDelta: number;
  factionId: FactionId;
  message: string;
} {
  const portSpec = PORT_ECONOMY_SPECS[portId];
  const qty = Math.floor(rawQty);
  if (!Number.isFinite(rawQty) || qty <= 0) {
    return { ok: false, revenue: 0, profit: 0, qtySold: 0, repDelta: 0, factionId: portSpec.factionId, message: 'Select a valid quantity to sell.' };
  }

  const access = canTradeAtPort(progression.society, portId, progression);
  if (!access.allowed) {
    return {
      ok: false,
      revenue: 0,
      profit: 0,
      qtySold: 0,
      repDelta: 0,
      factionId: portSpec.factionId,
      message: access.reason ?? 'Port refuses trade.',
    };
  }

  const cargoItem = progression.society.cargoHold.find((c) => c.goodId === goodId);
  if (!cargoItem || cargoItem.qty < qty) {
    return {
      ok: false,
      revenue: 0,
      profit: 0,
      qtySold: 0,
      repDelta: 0,
      factionId: portSpec.factionId,
      message: `Not enough ${TRADE_GOODS[goodId].name} in your cargo hold.`,
    };
  }

  const market = progression.society.portMarkets[portId];
  const quote = getPortGoodQuote(
    progression.society,
    portId,
    goodId,
    progression.livingWorld,
    progression.fleet,
    progression.sevenSeas,
    progression.worldSim,
  );
  const revenue = quote.sellPrice * qty;
  const costBasis = cargoItem.avgCost * qty;
  const profit = revenue - costBasis;

  if (progression.worldSim) {
    onWorldSimTradeCompleted(progression, portId, goodId, qty, true);
  }

  // Commit transaction
  progression.gold += revenue;
  progression.society.profile.totalGoldEarned += revenue;
  progression.society.profile.tradeDealsCompleted += 1;
  progression.society.profile.tradeProfitTotal += profit;

  cargoItem.qty -= qty;
  if (cargoItem.qty <= 0) {
    progression.society.cargoHold = progression.society.cargoHold.filter((c) => c.goodId !== goodId);
  }

  const maxStock = getPortMaxStock(portId, goodId);
  market.stock[goodId] = Math.min(maxStock + 8, market.stock[goodId] + qty);
  market.recentPressure[goodId] = Math.max(-0.22, (market.recentPressure[goodId] ?? 0) - qty * 0.025);

  // Profitable delivery earns faction standing & logs route discovery
  let repDelta = 0;
  if (profit > 0) {
    repDelta = Math.min(8, Math.max(2, Math.round(profit / 45)));
    adjustFactionReputation(progression, portSpec.factionId, repDelta, `Supplied ${TRADE_GOODS[goodId].name}`);
    const routeKey = `profit:${portId}:${goodId}`;
    if (!progression.society.discoveredRoutes.includes(routeKey)) {
      progression.society.discoveredRoutes.push(routeKey);
    }
  }

  return {
    ok: true,
    revenue,
    profit,
    qtySold: qty,
    repDelta,
    factionId: portSpec.factionId,
    message: `Sold ${qty}x ${TRADE_GOODS[goodId].name} for ${revenue}g (${profit >= 0 ? `+${profit}g profit` : `${profit}g loss`}).`,
  };
}

/** Gentle periodic market restock & pressure decay so trade lanes stay alive without runaway inflation */
export function tickPortMarkets(society: SocietyState): void {
  for (const portId of PORT_ORDER) {
    const market = society.portMarkets[portId];
    const spec = PORT_ECONOMY_SPECS[portId];
    if (!market) continue;
    for (const goodId of TRADE_GOOD_ORDER) {
      const target = spec.surplusGoods.includes(goodId)
        ? goodId === 'ancient_artifacts'
          ? 8
          : 22
        : spec.demandGoods.includes(goodId)
          ? goodId === 'ancient_artifacts'
            ? 2
            : 5
          : goodId === 'ancient_artifacts'
            ? 4
            : 12;
      if (market.stock[goodId] < target) {
        market.stock[goodId] += 1;
      } else if (market.stock[goodId] > target + 4) {
        market.stock[goodId] -= 1;
      }
      const p = market.recentPressure[goodId] ?? 0;
      if (Math.abs(p) > 0.01) {
        market.recentPressure[goodId] = Number((p * 0.8).toFixed(3));
      } else {
        market.recentPressure[goodId] = 0;
      }
    }
  }
}

/** Balanced trade risk: when the player's ship sinks, 50% of stowed trade cargo is lost to the deep */
export function applyShipSunkCargoLoss(society: SocietyState): { unitsLost: number } {
  let unitsLost = 0;
  for (const item of society.cargoHold) {
    const drop = Math.ceil(item.qty * 0.5);
    item.qty = Math.max(0, item.qty - drop);
    unitsLost += drop;
  }
  society.cargoHold = society.cargoHold.filter((c) => c.qty > 0);
  return { unitsLost };
}

export interface TradeRouteRecommendation {
  id: string;
  originPortId: PortId;
  destPortId: PortId;
  goodId: TradeGoodId;
  buyPrice: number;
  estimatedSellPrice: number;
  profitPerUnit: number;
  originStock: number;
  dangerLevel: 'Low' | 'Moderate' | 'High' | 'Extreme';
  eventNote?: string;
}

export function computeTradeRoutes(
  society: SocietyState,
  livingWorld?: LivingWorldState,
  fleet?: FleetState,
  sevenSeas?: SevenSeasState,
): TradeRouteRecommendation[] {
  const routes: TradeRouteRecommendation[] = [];
  const ev = society.activeWorldEvent;

  for (const origin of PORT_ORDER) {
    for (const dest of PORT_ORDER) {
      if (origin === dest) continue;
      for (const goodId of TRADE_GOOD_ORDER) {
        const buyQ = getPortGoodQuote(society, origin, goodId, livingWorld, fleet, sevenSeas);
        if (buyQ.stock <= 0) continue;
        const sellQ = getPortGoodQuote(society, dest, goodId, livingWorld, fleet, sevenSeas);
        const profitPerUnit = sellQ.sellPrice - buyQ.buyPrice;
        if (profitPerUnit < 4) continue;

        let dangerLevel: TradeRouteRecommendation['dangerLevel'] =
          PORT_ECONOMY_SPECS[origin].baseDanger === 'High' || PORT_ECONOMY_SPECS[dest].baseDanger === 'High'
            ? 'High'
            : PORT_ECONOMY_SPECS[origin].baseDanger === 'Moderate' || PORT_ECONOMY_SPECS[dest].baseDanger === 'Moderate'
              ? 'Moderate'
              : 'Low';

        let eventNote: string | undefined;
        if (ev?.kind === 'pirate_blockade' && (ev.targetPortId === dest || ev.targetPortId === origin)) {
          dangerLevel = 'Extreme';
          eventNote = 'Pirate Blockade — High Ambush Risk';
        } else if (ev?.kind === 'trade_boom' && ev.targetPortId === dest && ev.targetGoodId === goodId) {
          eventNote = 'Trade Boom Surge';
        } else if (ev?.kind === 'military_patrol' && (ev.targetPortId === dest || ev.targetPortId === origin)) {
          eventNote = society.notoriety >= 40 ? 'Heavy Navy Patrols (Risky for Outlaws)' : 'Navy Escort Active';
        }

        routes.push({
          id: `${origin}:${dest}:${goodId}`,
          originPortId: origin,
          destPortId: dest,
          goodId,
          buyPrice: buyQ.buyPrice,
          estimatedSellPrice: sellQ.sellPrice,
          profitPerUnit,
          originStock: buyQ.stock,
          dangerLevel,
          eventNote,
        });
      }
    }
  }

  routes.sort((a, b) => b.profitPerUnit - a.profitPerUnit);
  return routes.slice(0, 10);
}

/**
 * Find the highest-paying destination port for a specific commodity using the same
 * live price quotes as Port Market (honoring active seasons, festivals, blockades, and treaties).
 */
export function getBestSellPortForGood(
  society: SocietyState,
  goodId: TradeGoodId,
  excludePortId?: PortId,
  livingWorld?: LivingWorldState,
  fleet?: FleetState,
  sevenSeas?: SevenSeasState,
): { portId: PortId; portName: string; sellPrice: number } {
  let bestPort: PortId = PORT_ORDER[0];
  let bestPrice = -1;
  for (const pid of PORT_ORDER) {
    if (pid === excludePortId) continue;
    const q = getPortGoodQuote(society, pid, goodId, livingWorld, fleet, sevenSeas);
    if (q.sellPrice > bestPrice) {
      bestPrice = q.sellPrice;
      bestPort = pid;
    }
  }
  return {
    portId: bestPort,
    portName: PORT_ECONOMY_SPECS[bestPort].portName,
    sellPrice: Math.max(0, bestPrice),
  };
}

/* ======================== 3. NOTORIETY & BOUNTY HUNTING ======================== */

export const NOTORIETY_TIERS: Array<{ rank: NotorietyRank; minNotoriety: number; bountyFloor: number }> = [
  { rank: 'Unknown Sailor', minNotoriety: 0, bountyFloor: 0 },
  { rank: 'Suspicious Pirate', minNotoriety: 15, bountyFloor: 150 },
  { rank: 'Wanted Outlaw', minNotoriety: 35, bountyFloor: 450 },
  { rank: 'Notorious Captain', minNotoriety: 55, bountyFloor: 900 },
  { rank: 'Infamous Raider', minNotoriety: 75, bountyFloor: 1600 },
  { rank: 'Legendary Enemy of the Crown', minNotoriety: 92, bountyFloor: 2800 },
];

export function getNotorietyRank(notoriety: number): NotorietyRank {
  const clamped = Math.max(0, Math.min(100, notoriety));
  let rank: NotorietyRank = 'Unknown Sailor';
  for (const row of NOTORIETY_TIERS) {
    if (clamped >= row.minNotoriety) rank = row.rank;
  }
  return rank;
}

export function adjustNotoriety(
  society: SocietyState,
  delta: number,
  crimeLabel?: string,
): {
  prevNotoriety: number;
  newNotoriety: number;
  prevRank: NotorietyRank;
  newRank: NotorietyRank;
  newBounty: number;
} {
  const prevNotoriety = society.notoriety;
  const prevRank = getNotorietyRank(prevNotoriety);
  const newNotoriety = Math.max(0, Math.min(100, Math.round(prevNotoriety + delta)));
  society.notoriety = newNotoriety;
  const newRank = getNotorietyRank(newNotoriety);

  if (delta > 0) {
    const bountyGain = Math.round(delta * 22);
    const tierFloor = NOTORIETY_TIERS.find((t) => t.rank === newRank)?.bountyFloor ?? 0;
    society.playerBounty = Math.max(tierFloor, society.playerBounty + bountyGain);
    if (crimeLabel && !society.knownCrimes.includes(crimeLabel)) {
      society.knownCrimes = [crimeLabel, ...society.knownCrimes].slice(0, 6);
    }
  } else if (delta < 0) {
    society.playerBounty = Math.max(0, society.playerBounty + Math.round(delta * 18));
    if (newNotoriety < 15) {
      society.playerBounty = 0;
    }
  }

  return {
    prevNotoriety,
    newNotoriety,
    prevRank,
    newRank,
    newBounty: society.playerBounty,
  };
}

export function payOffCrownPardon(progression: ProgressionState): { ok: boolean; cost: number; message: string } {
  const society = progression.society;
  if (society.playerBounty <= 0 && society.notoriety < 15) {
    return { ok: false, cost: 0, message: 'You have no active Crown bounty to clear.' };
  }
  const repTier = getReputationTier(society.reputation.royal_navy);
  if (repTier === 'Hated') {
    return { ok: false, cost: 0, message: 'The Royal Navy refuses pardon to Hated enemies. Hunt pirate bounties first.' };
  }
  const cost = Math.max(120, Math.round(society.playerBounty * 0.65));
  if (progression.gold < cost) {
    return { ok: false, cost, message: `Need ${cost} Gold to purchase a Royal Pardon.` };
  }
  progression.gold -= cost;
  society.notoriety = Math.max(0, society.notoriety - 40);
  society.playerBounty = Math.max(0, Math.round(society.playerBounty * 0.25));
  if (society.notoriety < 15) {
    society.playerBounty = 0;
    society.knownCrimes = [];
  }
  adjustFactionReputation(progression, 'royal_navy', 12, 'Paid Crown Pardon');
  return { ok: true, cost, message: `Crown Pardon signed for ${cost}g. Wanted heat reduced!` };
}

export interface BountyContractSpec {
  id: string;
  targetName: string;
  vesselName: string;
  shipClass: EnemyShipClassId;
  specialty: string;
  preferredAmmo: CannonAmmoType;
  difficulty: 'Seasoned' | 'Perilous' | 'Legendary';
  issuerFaction: FactionId;
  regionHint: string;
  spawnX: number;
  spawnZ: number;
  rewardGold: number;
  rewardXp: number;
  repGain: number;
  notorietyDelta: number; // lawful bounties reduce heat
  bonusCollectible: string;
}

export const BOUNTY_CONTRACTS: BountyContractSpec[] = [
  {
    id: 'bounty_redbeard_hal',
    targetName: 'Captain "Redbeard" Hal',
    vesselName: 'The Cinder Cutter',
    shipClass: 'sloop',
    specialty: 'Incendiary Broadside Specialist',
    preferredAmmo: 'incendiary',
    difficulty: 'Seasoned',
    issuerFaction: 'golden_trade',
    regionHint: 'South-East Trade Channel between Tortuga & Skull Island',
    spawnX: 118,
    spawnZ: 68,
    rewardGold: 290,
    rewardXp: 240,
    repGain: 16,
    notorietyDelta: -10,
    bonusCollectible: "Redbeard's Charred Brass Compass",
  },
  {
    id: 'bounty_viper_vance',
    targetName: 'Viper-Tongue Mireille',
    vesselName: 'The Snare Brig',
    shipClass: 'brigantine',
    specialty: 'Chain-Shot Rigging Hunter',
    preferredAmmo: 'chain',
    difficulty: 'Perilous',
    issuerFaction: 'royal_navy',
    regionHint: 'Central Archipelago Channel North of Tortuga',
    spawnX: -48,
    spawnZ: 158,
    rewardGold: 460,
    rewardXp: 360,
    repGain: 22,
    notorietyDelta: -16,
    bonusCollectible: "Mireille's Silver Whistle",
  },
  {
    id: 'bounty_ironclad_orlov',
    targetName: 'Commodore-Turncoat Orlov',
    vesselName: 'The Iron Gallows',
    shipClass: 'galleon',
    specialty: 'Heavy Triple-Volley Dreadnought',
    preferredAmmo: 'heavy',
    difficulty: 'Legendary',
    issuerFaction: 'royal_navy',
    regionHint: 'Western War Waters North of Ironwall Bastion',
    spawnX: -145,
    spawnZ: 215,
    rewardGold: 740,
    rewardXp: 540,
    repGain: 28,
    notorietyDelta: -22,
    bonusCollectible: "Orlov's Admiralty Signet Ring",
  },
  {
    id: 'bounty_bloodtide_cora',
    targetName: 'Cora of the Mist',
    vesselName: 'The Pale Revenant',
    shipClass: 'ghost',
    specialty: 'Spectral Mist Ambusher',
    preferredAmmo: 'incendiary',
    difficulty: 'Legendary',
    issuerFaction: 'abyssal_order',
    regionHint: 'Foggy Northern Shoals East of The Misty Island',
    spawnX: 98,
    spawnZ: 235,
    rewardGold: 680,
    rewardXp: 510,
    repGain: 26,
    notorietyDelta: -8,
    bonusCollectible: "Cora's Sea-Glass Astrolabe",
  },
  {
    id: 'bounty_skull_reach_rorke',
    targetName: 'Captain Blackwater Rorke',
    vesselName: 'The Skull Reach Corsair',
    shipClass: 'brigantine',
    specialty: 'Shattered Archipelago Raider',
    preferredAmmo: 'chain',
    difficulty: 'Perilous',
    issuerFaction: 'royal_navy',
    regionHint: 'Eastern Reefs off Skull Reach Fortification',
    spawnX: 525,
    spawnZ: 230,
    rewardGold: 590,
    rewardXp: 440,
    repGain: 24,
    notorietyDelta: -18,
    bonusCollectible: "Rorke's Obsidian Spyglass",
  },
];

export function acceptBountyContract(
  society: SocietyState,
  bountyId: string,
): { ok: boolean; contract?: BountyContractSpec; message: string } {
  const spec = BOUNTY_CONTRACTS.find((b) => b.id === bountyId);
  if (!spec) return { ok: false, message: 'Bounty contract not found.' };
  const prog = society.bounties[bountyId] ?? { id: bountyId, accepted: false, completed: false, claimedCount: 0 };
  prog.accepted = true;
  prog.completed = false;
  society.bounties[bountyId] = prog;
  society.activeBountyId = bountyId;
  return {
    ok: true,
    contract: spec,
    message: `Bounty accepted: Hunt ${spec.targetName} (${spec.vesselName}) near ${spec.regionHint}.`,
  };
}

export function completeBountyContract(
  progression: ProgressionState,
  bountyId: string,
): {
  ok: boolean;
  gold: number;
  xp: number;
  repGain: number;
  factionId?: FactionId;
  collectible?: string;
  message: string;
} {
  const spec = BOUNTY_CONTRACTS.find((b) => b.id === bountyId);
  if (!spec) return { ok: false, gold: 0, xp: 0, repGain: 0, message: 'Unknown bounty.' };
  const society = progression.society;
  const prog = society.bounties[bountyId] ?? { id: bountyId, accepted: true, completed: false, claimedCount: 0 };
  prog.completed = true;
  prog.accepted = false;
  prog.claimedCount += 1;
  society.bounties[bountyId] = prog;
  if (society.activeBountyId === bountyId) {
    society.activeBountyId = null;
  }

  progression.gold += spec.rewardGold;
  society.profile.totalGoldEarned += spec.rewardGold;
  society.profile.bountiesCompleted += 1;
  adjustFactionReputation(progression, spec.issuerFaction, spec.repGain, `Bounty: ${spec.targetName}`);
  adjustNotoriety(society, spec.notorietyDelta);
  if (!progression.logbook.collectiblesFound.includes(spec.bonusCollectible)) {
    progression.logbook.collectiblesFound.push(spec.bonusCollectible);
  }
  awardCrewXp(society.crew, 55);

  return {
    ok: true,
    gold: spec.rewardGold,
    xp: spec.rewardXp,
    repGain: spec.repGain,
    factionId: spec.issuerFaction,
    collectible: spec.bonusCollectible,
    message: `Bounty claimed for ${spec.targetName}: +${spec.rewardGold}g, +${spec.repGain} ${FACTIONS[spec.issuerFaction].name} Rep!`,
  };
}

/** Whether Royal Navy bounty-hunter interceptors should pursue the player at sea */
export function shouldSpawnRoyalNavyHunter(society: SocietyState): boolean {
  return society.notoriety >= 45 || getReputationTier(society.reputation.royal_navy) === 'Hated';
}

/* ======================== 4. CREW RECRUITMENT & PROGRESSION ======================== */

export const CREW_ROLE_SPECS: Record<
  CrewRole,
  { label: string; shortEffect: string; detail: string }
> = {
  sailor: {
    label: 'Sailor',
    shortEffect: '+Speed & Trim',
    detail: 'Trims yardarms and sheet lines, adding +6% sailing speed per skill level.',
  },
  gunner: {
    label: 'Gunner',
    shortEffect: '+Cannon Reload',
    detail: 'Preps powder charges rapidly, improving broadside reload speed by +8% per skill level.',
  },
  repairer: {
    label: 'Repairer',
    shortEffect: '+Auto Hull/Bilge Care',
    detail: 'Steadily caulks seams and bails bilge water underway (+0.45 hull/s & -0.8 bilge/s per level).',
  },
  navigator: {
    label: 'Navigator',
    shortEffect: '+Trade Margins & Sight',
    detail: 'Charts optimal sea lanes and port prices, adding +3% cargo sale bonus per skill level.',
  },
  mercenary: {
    label: 'Mercenary',
    shortEffect: '+Island Combat Ally',
    detail: 'Escorts you ashore on islands and engages hostile skeletons alongside you (+damage per level).',
  },
};

export const INITIAL_RECRUIT_CANDIDATES: CrewMember[] = [
  {
    id: 'crew_tomas_gale',
    name: 'Tomas "Fairwind" Gale',
    role: 'sailor',
    quality: 'Novice',
    skillLevel: 1,
    xp: 0,
    hireCost: 95,
    wage: 12,
    trait: 'Topmast Climber — steadies canvas in gusts',
    coatHex: '#2f5a75',
    hatHex: '#1f2830',
    assigned: true,
  },
  {
    id: 'crew_brenna_flint',
    name: 'Brenna "Powderkeg" Flint',
    role: 'gunner',
    quality: 'Experienced',
    skillLevel: 2,
    xp: 110,
    hireCost: 165,
    wage: 18,
    trait: 'Master Loader — keeps port & starboard hot',
    coatHex: '#7d2922',
    hatHex: '#261a14',
    assigned: true,
  },
  {
    id: 'crew_ollie_oak',
    name: 'Ollie Ironplank',
    role: 'repairer',
    quality: 'Novice',
    skillLevel: 1,
    xp: 0,
    hireCost: 115,
    wage: 14,
    trait: 'Ship Carpenter — stops leaks before bilge floods',
    coatHex: '#5c4329',
    hatHex: '#2e2115',
    assigned: true,
  },
  {
    id: 'crew_sable_meridian',
    name: 'Sable Meridian',
    role: 'navigator',
    quality: 'Experienced',
    skillLevel: 2,
    xp: 105,
    hireCost: 175,
    wage: 16,
    trait: 'Chart Broker — spots high-margin harbor trades',
    coatHex: '#265c52',
    hatHex: '#162925',
    assigned: true,
  },
  {
    id: 'crew_diego_cutlass',
    name: 'Diego "Saltscar" Reyes',
    role: 'mercenary',
    quality: 'Experienced',
    skillLevel: 2,
    xp: 120,
    hireCost: 190,
    wage: 20,
    trait: 'Shore Duelist — fights beside you on hostile islands',
    coatHex: '#4f2238',
    hatHex: '#1c1218',
    assigned: true,
  },
  {
    id: 'crew_marta_squall',
    name: 'Marta Stormrig',
    role: 'sailor',
    quality: 'Veteran',
    skillLevel: 3,
    xp: 260,
    hireCost: 260,
    wage: 24,
    trait: 'Gale Helmswoman — keeps speed in heavy chop',
    coatHex: '#244761',
    hatHex: '#182430',
    assigned: true,
  },
  {
    id: 'crew_gideon_brace',
    name: 'Gideon Coppernail',
    role: 'repairer',
    quality: 'Veteran',
    skillLevel: 3,
    xp: 255,
    hireCost: 270,
    wage: 24,
    trait: 'Damage Control Chief — rapid fire & hull triage',
    coatHex: '#694b2d',
    hatHex: '#2b2016',
    assigned: true,
  },
  {
    id: 'crew_kestrel_vane',
    name: 'Kestrel Vane',
    role: 'gunner',
    quality: 'Veteran',
    skillLevel: 3,
    xp: 270,
    hireCost: 285,
    wage: 26,
    trait: 'Broadside Veteran — disciplined rapid salvos',
    coatHex: '#8a3224',
    hatHex: '#241612',
    assigned: true,
  },
];

export function getMaxCrewSlots(shipClass: ShipClassId): number {
  if (shipClass === 'galleon' || shipClass === 'iron_tide' || shipClass === 'meridian') return 4;
  if (shipClass === 'brigantine' || shipClass === 'wayfarer') return 3;
  return 2;
}

export function getCrewQualityForLevel(level: number): CrewQuality {
  if (level >= 4) return 'Elite';
  if (level === 3) return 'Veteran';
  if (level === 2) return 'Experienced';
  return 'Novice';
}

export function recruitCrewMember(
  progression: ProgressionState,
  candidateId: string,
): { ok: boolean; member?: CrewMember; message: string } {
  const society = progression.society;
  const maxSlots = getMaxCrewSlots(progression.upgrades.shipClass);
  if (society.crew.length >= maxSlots) {
    return {
      ok: false,
      message: `Crew berths full (${society.crew.length}/${maxSlots}). Upgrade to a Brigantine or Galleon for more berths.`,
    };
  }
  const idx = society.recruitPool.findIndex((c) => c.id === candidateId);
  if (idx === -1) {
    return { ok: false, message: 'Recruit is no longer available in the tavern.' };
  }
  const candidate = society.recruitPool[idx];
  if (society.crew.some((c) => c.id === candidate.id)) {
    return { ok: false, message: `${candidate.name} is already aboard your ship.` };
  }
  if (progression.gold < candidate.hireCost) {
    return { ok: false, message: `Need ${candidate.hireCost} Gold to hire ${candidate.name}.` };
  }

  progression.gold -= candidate.hireCost;
  const hired: CrewMember = { ...candidate, assigned: true };
  society.crew.push(hired);
  society.recruitPool.splice(idx, 1);

  return {
    ok: true,
    member: hired,
    message: `${hired.name} (${CREW_ROLE_SPECS[hired.role].label}) signed articles for ${hired.hireCost}g!`,
  };
}

export function dismissCrewMember(
  society: SocietyState,
  memberId: string,
): { ok: boolean; message: string } {
  const idx = society.crew.findIndex((c) => c.id === memberId);
  if (idx === -1) return { ok: false, message: 'Crew member not found.' };
  const [removed] = society.crew.splice(idx, 1);
  society.recruitPool.push({ ...removed, assigned: false });
  return { ok: true, message: `${removed.name} was paid off and left the crew at port.` };
}

export function assignCrewRole(
  society: SocietyState,
  memberId: string,
  newRole: CrewRole,
): { ok: boolean; message: string } {
  const member = society.crew.find((c) => c.id === memberId);
  if (!member) return { ok: false, message: 'Crew member not found.' };
  member.role = newRole;
  member.assigned = true;
  return { ok: true, message: `${member.name} reassigned as ${CREW_ROLE_SPECS[newRole].label}.` };
}

export function upgradeCrewSkill(
  progression: ProgressionState,
  memberId: string,
): { ok: boolean; cost: number; message: string } {
  const member = progression.society.crew.find((c) => c.id === memberId);
  if (!member) return { ok: false, cost: 0, message: 'Crew member not found.' };
  if (member.skillLevel >= 5) {
    return { ok: false, cost: 0, message: `${member.name} has already reached Elite mastery (Lv.5).` };
  }
  const cost = 110 + member.skillLevel * 85;
  if (progression.gold < cost) {
    return { ok: false, cost, message: `Need ${cost} Gold to train ${member.name} to Lv.${member.skillLevel + 1}.` };
  }
  progression.gold -= cost;
  member.skillLevel += 1;
  member.quality = getCrewQualityForLevel(member.skillLevel);
  member.wage += 4;
  return {
    ok: true,
    cost,
    message: `${member.name} promoted to ${member.quality} (Lv.${member.skillLevel})!`,
  };
}

/** Award crew XP after voyages, battles, or contracts; promotes quality cleanly */
export function awardCrewXp(crew: CrewMember[], amount: number): string[] {
  const promotions: string[] = [];
  if (amount <= 0) return promotions;
  for (const m of crew) {
    if (!m.assigned) continue;
    m.xp += amount;
    const nextThreshold = m.skillLevel * 130;
    if (m.skillLevel < 5 && m.xp >= nextThreshold) {
      m.skillLevel += 1;
      m.quality = getCrewQualityForLevel(m.skillLevel);
      m.wage += 3;
      promotions.push(`${m.name} reached ${m.quality} (Lv.${m.skillLevel})`);
    }
  }
  return promotions;
}

export interface CrewBonuses {
  speedPct: number;
  reloadPct: number;
  repairPerSec: number;
  bilgeDrainPerSec: number;
  tradeBonusPct: number;
  mercenaryActive: boolean;
  mercenaryDamage: number;
  totalWages: number;
}

export function getCrewBonuses(crew: CrewMember[]): CrewBonuses {
  let speedPct = 0;
  let reloadPct = 0;
  let repairPerSec = 0;
  let bilgeDrainPerSec = 0;
  let tradeBonusPct = 0;
  let mercenaryActive = false;
  let mercenaryDamage = 0;
  let totalWages = 0;

  for (const m of crew) {
    if (!m.assigned) continue;
    totalWages += m.wage;
    const lv = Math.max(1, Math.min(5, m.skillLevel));
    if (m.role === 'sailor') speedPct += lv * 6;
    else if (m.role === 'gunner') reloadPct += lv * 8;
    else if (m.role === 'repairer') {
      repairPerSec += lv * 0.45;
      bilgeDrainPerSec += lv * 0.85;
    } else if (m.role === 'navigator') {
      tradeBonusPct += lv * 3;
    } else if (m.role === 'mercenary') {
      mercenaryActive = true;
      mercenaryDamage = Math.max(mercenaryDamage, 14 + lv * 5);
    }
  }

  return {
    speedPct: Math.min(30, speedPct),
    reloadPct: Math.min(36, reloadPct),
    repairPerSec: Number(Math.min(3.0, repairPerSec).toFixed(2)),
    bilgeDrainPerSec: Number(Math.min(5.0, bilgeDrainPerSec).toFixed(2)),
    tradeBonusPct: Math.min(18, tradeBonusPct),
    mercenaryActive,
    mercenaryDamage,
    totalWages,
  };
}

/** Collect modest crew wages from voyage/trade payouts — capped at 30% of payout so wages never bankrupt the player */
export function collectCrewUpkeep(
  progression: ProgressionState,
  payoutGold: number,
): { wagesPaid: number; message: string | null } {
  const totalWages = getCrewBonuses(progression.society.crew).totalWages;
  if (totalWages <= 0 || payoutGold <= 0) {
    return { wagesPaid: 0, message: null };
  }
  const capped = Math.min(totalWages, Math.floor(payoutGold * 0.25), progression.gold);
  if (capped <= 0) return { wagesPaid: 0, message: null };
  progression.gold -= capped;
  return {
    wagesPaid: capped,
    message: `Crew share paid: -${capped}g`,
  };
}

/* ======================== 5. WORLD SOCIETY EVENTS ======================== */

const SOCIETY_EVENT_TEMPLATES: Array<Omit<ActiveWorldSocietyEvent, 'id' | 'remainingSeconds'>> = [
  {
    kind: 'trade_boom',
    title: 'Trade Boom: Ironwall Timber Shortage',
    description: 'Ironwall Military Port urgently needs Seasoned Timber (+38% sell price).',
    targetPortId: 'forgotten_fortress',
    targetGoodId: 'wood',
    targetFactionId: 'royal_navy',
    durationSeconds: 180,
  },
  {
    kind: 'trade_boom',
    title: 'Trade Boom: Golden Cove Rum Festival',
    description: 'Golden Cove Post is paying premium rates for Tortuga Spiced Rum (+38% price).',
    targetPortId: 'skull_island',
    targetGoodId: 'rum',
    targetFactionId: 'golden_trade',
    durationSeconds: 180,
  },
  {
    kind: 'pirate_blockade',
    title: 'Pirate Blockade near Golden Cove',
    description: 'Raiders contest the Skull Island trade lane — higher ambush danger, +18% scarcity prices.',
    targetPortId: 'skull_island',
    targetFactionId: 'free_sailors',
    durationSeconds: 165,
  },
  {
    kind: 'military_patrol',
    title: 'Royal Navy Sweeps Central Waters',
    description: 'Extra naval patrols guard cargo routes; notorious captains face heightened pursuit.',
    targetPortId: 'forgotten_fortress',
    targetFactionId: 'royal_navy',
    durationSeconds: 170,
  },
  {
    kind: 'rare_merchant_arrival',
    title: 'Rare Merchant Arrival at Veiled Sanctum',
    description: 'Exotic pearls and tide-carved relics are stocked at 18% discount on The Misty Island.',
    targetPortId: 'misty_island',
    targetGoodId: 'exotic_goods',
    targetFactionId: 'abyssal_order',
    durationSeconds: 180,
  },
  {
    kind: 'ancient_artifact_discovery',
    title: 'Abyssal Relic Rush Across Archipelago',
    description: 'Collectors bid +24% higher for Tide-Carved Artifacts at every harbor.',
    targetPortId: 'misty_island',
    targetGoodId: 'ancient_artifacts',
    targetFactionId: 'abyssal_order',
    durationSeconds: 190,
  },
  {
    kind: 'trade_boom',
    title: 'Crownfall Royal Forge Demand',
    description: 'Crownfall Grand Market pays +38% surge prices for Ashen Volcanic Obsidian!',
    targetPortId: 'crownfall',
    targetGoodId: 'volcanic_obsidian',
    targetFactionId: 'royal_navy',
    durationSeconds: 185,
  },
];

export function rollNextWorldSocietyEvent(
  seedIndex: number,
  prevKind?: WorldSocietyEventKind,
): ActiveWorldSocietyEvent {
  const candidates = SOCIETY_EVENT_TEMPLATES.filter((t) => t.kind !== prevKind);
  const pool = candidates.length > 0 ? candidates : SOCIETY_EVENT_TEMPLATES;
  const pick = pool[Math.abs(seedIndex) % pool.length];
  return {
    ...pick,
    id: `soc_ev_${pick.kind}_${seedIndex}`,
    remainingSeconds: pick.durationSeconds,
  };
}

export function createInitialSocietyState(): SocietyState {
  const bounties: SocietyState['bounties'] = {};
  for (const b of BOUNTY_CONTRACTS) {
    bounties[b.id] = { id: b.id, accepted: false, completed: false, claimedCount: 0 };
  }
  return {
    reputation: {
      free_sailors: 10, // Tortuga starter goodwill
      royal_navy: 0,
      golden_trade: 5,
      abyssal_order: 0,
    },
    notoriety: 0,
    playerBounty: 0,
    knownCrimes: [],
    cargoHold: [],
    cargoCapacityBase: 16,
    portMarkets: createInitialPortMarkets(),
    discoveredRoutes: [],
    bounties,
    activeBountyId: null,
    crew: [],
    recruitPool: INITIAL_RECRUIT_CANDIDATES.map((c) => ({ ...c })),
    activeWorldEvent: rollNextWorldSocietyEvent(0),
    profile: {
      captainName: 'Captain Hawk',
      totalGoldEarned: 75,
      voyagesCompleted: 0,
      bountiesCompleted: 0,
      tradeDealsCompleted: 0,
      tradeProfitTotal: 0,
    },
  };
}

/* ======================== 6. V5 ACHIEVEMENTS & PROFILE ======================== */

export function evaluateSocietyAchievements(progression: ProgressionState): AchievementId[] {
  const unlockedNow: AchievementId[] = [];
  const list = progression.logbook.unlockedAchievements;
  const grant = (id: AchievementId) => {
    if (!list.includes(id)) {
      list.push(id);
      unlockedNow.push(id);
    }
  };

  if (progression.stats.treasuresFound >= 4) grant('the_treasure_seeker');
  if (progression.stats.shipsSunk >= 3) grant('the_naval_commander');
  if (progression.society.profile.tradeDealsCompleted >= 3) grant('the_merchant_captain');
  if (progression.stats.serpentDefeated) grant('the_sea_legend');
  if (progression.society.notoriety >= 55) grant('the_outlaw');

  return unlockedNow;
}

export function setCaptainName(society: SocietyState, rawName: string): { ok: boolean; name: string } {
  const cleaned = rawName.trim().replace(/\s+/g, ' ').slice(0, 28);
  if (cleaned.length < 2) {
    return { ok: false, name: society.profile.captainName };
  }
  society.profile.captainName = cleaned;
  return { ok: true, name: cleaned };
}
