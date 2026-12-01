import { SHIP_CLASS_SPECS } from './navalCombat';
import type {
  ActiveHazardFeedback,
  ExpeditionId,
  ExpeditionProgress,
  ExpeditionSupplyId,
  ExpeditionSupplyStock,
  ExtremeHazardKind,
  MarineSpeciesId,
  MeridianRumorId,
  MeridianState,
  MeridianWardenBossState,
  ShipCustomizationState,
  ShipEquipmentId,
  ShipLanternStyle,
  ShipWakeStyle,
} from './meridianTypes';
import type { ProgressionState, ShipClassId } from './types';

/* ======================== 1. FAR MERIDIAN GEOGRAPHY & LANDMARKS ======================== */

export const FAR_MERIDIAN_CENTER = { x: 85, z: 980, radius: 520 };

export const SUNKEN_FRONTIER_ZONE = {
  id: 'sunken_frontier',
  name: 'The Sunken Frontier',
  x: 255,
  z: 1080,
  radius: 135,
  depth: 22,
};

export interface MeridianDiscoveryEntry {
  id: string;
  name: string;
  kind: 'settlement' | 'island' | 'ruins' | 'shipwreck' | 'underwater' | 'landmark';
  x: number;
  z: number;
  revealRadius: number;
  requiredRumorId?: MeridianRumorId;
  summary: string;
  rewardGold: number;
  rewardXp: number;
}

export const MERIDIAN_DISCOVERIES: MeridianDiscoveryEntry[] = [
  {
    id: 'disc_new_haven',
    name: 'New Haven Outpost',
    kind: 'settlement',
    x: 85,
    z: 760,
    revealRadius: 95,
    summary: 'Frontier timber harbor, Exploration Guild, Shipyard, and Navigation Archive on the edge of the Far Meridian.',
    rewardGold: 160,
    rewardXp: 150,
  },
  {
    id: 'disc_stormglass_island',
    name: 'Stormglass Island',
    kind: 'island',
    x: 410,
    z: 880,
    revealRadius: 92,
    summary: 'Towering basalt spire crowned by crystalline stormglass veins and an extinct First Dynasty Lighthouse.',
    rewardGold: 220,
    rewardXp: 190,
  },
  {
    id: 'disc_stormglass_lighthouse',
    name: 'First Dynasty Stormglass Lighthouse',
    kind: 'landmark',
    x: 414,
    z: 888,
    revealRadius: 34,
    requiredRumorId: 'rumor_stormglass_beacon',
    summary: 'An ancient prism tower built to pierce northern squalls and guide Meridian ships across rogue currents.',
    rewardGold: 250,
    rewardXp: 210,
  },
  {
    id: 'disc_frostbound_coast',
    name: 'The Frostbound Coast',
    kind: 'island',
    x: -340,
    z: 910,
    revealRadius: 96,
    summary: 'Snow-swept northern shoreline ringed by drifting sea-ice floes and an abandoned whaling hamlet.',
    rewardGold: 220,
    rewardXp: 195,
  },
  {
    id: 'disc_frozen_borealis',
    name: 'Frozen Wreck of The Borealis',
    kind: 'shipwreck',
    x: -322,
    z: 926,
    revealRadius: 34,
    requiredRumorId: 'rumor_frozen_borealis',
    summary: 'An ice-locked expedition brigantine holding intact northern timber ledgers and sealed brass chronometers.',
    rewardGold: 280,
    rewardXp: 230,
  },
  {
    id: 'disc_sunken_frontier',
    name: 'The Sunken Frontier',
    kind: 'underwater',
    x: 255,
    z: 1080,
    revealRadius: 110,
    requiredRumorId: 'rumor_sunken_astrolabe',
    summary: 'A submerged First Dynasty navigation basin littered with glowing astrolabe pillars and deep-sea caves.',
    rewardGold: 300,
    rewardXp: 250,
  },
  {
    id: 'disc_last_horizon',
    name: 'The Last Horizon',
    kind: 'island',
    x: -45,
    z: 1190,
    revealRadius: 98,
    requiredRumorId: 'rumor_last_horizon_rings',
    summary: 'Remote obsidian-and-granite isle crowned by the colossal Celestial Observatory of the First Dynasty.',
    rewardGold: 340,
    rewardXp: 290,
  },
  {
    id: 'disc_observatory_vault',
    name: 'Celestial Observatory Star-Chamber',
    kind: 'ruins',
    x: -45,
    z: 1198,
    revealRadius: 34,
    requiredRumorId: 'rumor_last_horizon_rings',
    summary: 'Inner alignment chamber connecting First Dynasty star routes to the Heart of the Abyss.',
    rewardGold: 420,
    rewardXp: 340,
  },
];

export interface MeridianRumorSpec {
  id: MeridianRumorId;
  title: string;
  giverLabel: string;
  cost: number;
  clueText: string;
  revealsDiscoveryId: string;
  loreEntry: string;
}

export const MERIDIAN_RUMORS: MeridianRumorSpec[] = [
  {
    id: 'rumor_stormglass_beacon',
    title: 'Whisper of the Silent Lighthouse',
    giverLabel: 'Archivist Selene (New Haven)',
    cost: 0,
    clueText: 'East-northeast of New Haven lies Stormglass Island (410, 880). Its crystal prism tower went dark three winters past.',
    revealsDiscoveryId: 'disc_stormglass_lighthouse',
    loreEntry: 'First Dynasty lightkeepers focused lightning through stormglass lenses to calm rogue sea currents.',
  },
  {
    id: 'rumor_frozen_borealis',
    title: 'Ledger of The Borealis',
    giverLabel: 'Factor Bram Sterling (New Haven)',
    cost: 60,
    clueText: 'Northwest across the drift ice at (-340, 910), the expedition brig Borealis froze fast with a hold of maritime instruments.',
    revealsDiscoveryId: 'disc_frozen_borealis',
    loreEntry: 'The Borealis carried four Guild surveyors seeking the northern passage before an early freeze sealed the cove.',
  },
  {
    id: 'rumor_sunken_astrolabe',
    title: 'Bathymetry of the Sunken Frontier',
    giverLabel: 'Commander Lysander Vance (New Haven)',
    cost: 85,
    clueText: 'Between Stormglass and Last Horizon (255, 1080) lies a drowned navigation basin—bring diving gear or Exploration Sonar.',
    revealsDiscoveryId: 'disc_sunken_frontier',
    loreEntry: 'Before the Great Drowning, First Dynasty waystations stood dry above the northern shelf.',
  },
  {
    id: 'rumor_last_horizon_rings',
    title: 'Star-Chart of the Last Horizon',
    giverLabel: 'Archivist Selene (New Haven)',
    cost: 120,
    clueText: 'Due north at (-45, 1190) rises the ruined Celestial Observatory. Align Solar (2), Tidal (1), and Polar (3) rings to open its vault.',
    revealsDiscoveryId: 'disc_last_horizon',
    loreEntry: 'The Last Horizon Observatory plotted the outer currents that once bridged the Core Sea and the Far Meridian.',
  },
];

/* ======================== 2. EXPEDITION SUPPLY SYSTEM ======================== */

export interface ExpeditionSupplySpec {
  id: ExpeditionSupplyId;
  name: string;
  cost: number;
  packQty: number;
  maxStock: number;
  useDescription: string;
}

export const EXPEDITION_SUPPLIES: Record<ExpeditionSupplyId, ExpeditionSupplySpec> = {
  food: {
    id: 'food',
    name: 'Expedition Rations',
    cost: 28,
    packQty: 4,
    maxStock: 40,
    useDescription: 'Sustains crew morale & sailing pace during long Far Meridian voyages.',
  },
  water: {
    id: 'water',
    name: 'Freshwater Barrels',
    cost: 22,
    packQty: 4,
    maxStock: 40,
    useDescription: 'Prevents crew fatigue across distant open-ocean crossings.',
  },
  repairKits: {
    id: 'repairKits',
    name: 'Timber Repair Kits',
    cost: 46,
    packQty: 2,
    maxStock: 24,
    useDescription: 'Emergency frontier hull patching after ice-field or maelstrom damage (+35 Hull).',
  },
  ammoCrates: {
    id: 'ammoCrates',
    name: 'Naval Ammo Crates',
    cost: 52,
    packQty: 2,
    maxStock: 20,
    useDescription: 'Unpacks +12 Standard Shot & +4 Heavy Shot while far from port.',
  },
  medicalKits: {
    id: 'medicalKits',
    name: 'Surgeon Medical Kits',
    cost: 44,
    packQty: 2,
    maxStock: 20,
    useDescription: 'Restores +60 Captain HP and cures hypothermia/storm fatigue in the field.',
  },
  divingCanisters: {
    id: 'divingCanisters',
    name: 'Compressed Air Canisters',
    cost: 55,
    packQty: 2,
    maxStock: 18,
    useDescription: 'Refills underwater oxygen to 100% during deep Sunken Frontier dives.',
  },
};

export const EXPEDITION_SUPPLY_ORDER: ExpeditionSupplyId[] = [
  'food',
  'water',
  'repairKits',
  'ammoCrates',
  'medicalKits',
  'divingCanisters',
];

export function createInitialSupplies(): ExpeditionSupplyStock {
  return {
    food: 6,
    water: 6,
    repairKits: 2,
    ammoCrates: 1,
    medicalKits: 2,
    divingCanisters: 2,
  };
}

export function buyExpeditionSupply(
  progression: ProgressionState,
  supplyId: ExpeditionSupplyId,
): { ok: boolean; message: string } {
  const spec = EXPEDITION_SUPPLIES[supplyId];
  const stock = progression.meridian.supplies;
  if (stock[supplyId] >= spec.maxStock) {
    return { ok: false, message: `${spec.name} locker is already full (${spec.maxStock}).` };
  }
  if (progression.gold < spec.cost) {
    return { ok: false, message: `Need ${spec.cost} Gold for ${spec.name}.` };
  }
  progression.gold -= spec.cost;
  stock[supplyId] = Math.min(spec.maxStock, stock[supplyId] + spec.packQty);
  return {
    ok: true,
    message: `Loaded +${spec.packQty} ${spec.name} (-${spec.cost}g).`,
  };
}

export function consumeExpeditionSupply(
  progression: ProgressionState,
  supplyId: ExpeditionSupplyId,
  amount = 1,
): { ok: boolean; remaining: number; message: string } {
  const spec = EXPEDITION_SUPPLIES[supplyId];
  const stock = progression.meridian.supplies;
  const qty = Math.max(1, Math.floor(amount));
  if (stock[supplyId] < qty) {
    return {
      ok: false,
      remaining: stock[supplyId],
      message: `No ${spec.name} remaining in ship stores.`,
    };
  }
  stock[supplyId] = Math.max(0, stock[supplyId] - qty);
  if (supplyId === 'ammoCrates') {
    progression.cannonballs += 12 * qty;
    progression.heavyShot += 4 * qty;
  }
  return {
    ok: true,
    remaining: stock[supplyId],
    message: `Used ${qty}× ${spec.name} (${stock[supplyId]} left).`,
  };
}

/* ======================== 3. LONG-DISTANCE EXPEDITIONS ======================== */

export interface ExpeditionSpec {
  id: ExpeditionId;
  title: string;
  category:
    | 'Frontier Survey'
    | 'Ancient Navigation'
    | 'Deep Sea'
    | 'Lost Fleet'
    | 'Legendary Treasure';
  difficulty: 'Seasoned' | 'Perilous' | 'Extreme' | 'Legendary';
  startLocation: string;
  destinationName: string;
  destX: number;
  destZ: number;
  hazards: string;
  recommendedSupplies: Partial<ExpeditionSupplyStock>;
  objectives: Array<{ id: string; label: string }>;
  rewardGold: number;
  rewardXp: number;
  rewardNote: string;
  linkedQuestId?: string;
}

export const EXPEDITION_CATALOG: Record<ExpeditionId, ExpeditionSpec> = {
  exp_frontier_survey: {
    id: 'exp_frontier_survey',
    title: 'Frontier Expedition: Chart the Far Meridian',
    category: 'Frontier Survey',
    difficulty: 'Seasoned',
    startLocation: 'New Haven Outpost',
    destinationName: 'Stormglass Island & Frostbound Coast',
    destX: 410,
    destZ: 880,
    hazards: 'Rogue Currents, Dense Fog Banks, Drift Ice',
    recommendedSupplies: { food: 4, water: 4, repairKits: 1 },
    objectives: [
      { id: 'reach_new_haven', label: 'Anchor at New Haven Outpost (85, 760)' },
      { id: 'chart_stormglass', label: 'Discover Stormglass Island (410, 880)' },
      { id: 'chart_frostbound', label: 'Discover The Frostbound Coast (-340, 910)' },
    ],
    rewardGold: 620,
    rewardXp: 460,
    rewardNote: '+620g, +460 XP & unlocks Stormglass Navigator honors',
    linkedQuestId: 'quest_beyond_known_map',
  },
  exp_ancient_navigation: {
    id: 'exp_ancient_navigation',
    title: 'Ancient Navigation Expedition',
    category: 'Ancient Navigation',
    difficulty: 'Perilous',
    startLocation: 'New Haven Navigation Archive',
    destinationName: 'Stormglass Ancient Lighthouse',
    destX: 414,
    destZ: 888,
    hazards: 'Lightning Storms, Towering Stormglass Cliffs',
    recommendedSupplies: { food: 4, water: 4, medicalKits: 1, repairKits: 2 },
    objectives: [
      { id: 'inspect_stormglass_cave', label: 'Explore the Stormglass Crystal Sea-Cave' },
      { id: 'relight_lighthouse', label: 'Reactivate the First Dynasty Stormglass Lighthouse' },
    ],
    rewardGold: 780,
    rewardXp: 540,
    rewardNote: '+780g, +540 XP & First Dynasty Prism Shard',
    linkedQuestId: 'quest_lighthouse_keepers',
  },
  exp_deep_sea_frontier: {
    id: 'exp_deep_sea_frontier',
    title: 'Deep Sea Expedition: The Sunken Frontier',
    category: 'Deep Sea',
    difficulty: 'Perilous',
    startLocation: 'New Haven Outpost',
    destinationName: 'The Sunken Frontier Basin',
    destX: 255,
    destZ: 1080,
    hazards: 'Abyssal Waters, Deep Pressure, Abyssal Stalker Sharks',
    recommendedSupplies: { food: 3, water: 3, divingCanisters: 2, medicalKits: 1 },
    objectives: [
      { id: 'arrive_sunken_frontier', label: 'Sail to The Sunken Frontier (255, 1080)' },
      { id: 'inspect_submerged_device', label: 'Dive & activate a Sunken Navigation Astrolabe' },
    ],
    rewardGold: 860,
    rewardXp: 610,
    rewardNote: '+860g, +610 XP & Sunken Astrolabe Relic',
    linkedQuestId: 'quest_sunken_frontier',
  },
  exp_lost_fleet: {
    id: 'exp_lost_fleet',
    title: 'Lost Fleet Expedition: Fate of The Borealis',
    category: 'Lost Fleet',
    difficulty: 'Extreme',
    startLocation: 'New Haven Exploration Guild',
    destinationName: 'The Frostbound Coast Ice Shelf',
    destX: -322,
    destZ: 926,
    hazards: 'Ice Fields, Freezing Fog, Rogue Currents',
    recommendedSupplies: { food: 5, water: 4, repairKits: 2, medicalKits: 2 },
    objectives: [
      { id: 'locate_borealis', label: 'Reach the Frozen Wreck of The Borealis (-322, 926)' },
      { id: 'salvage_frozen_cargo', label: 'Recover the Sealed Frozen Navigation Cargo' },
    ],
    rewardGold: 920,
    rewardXp: 680,
    rewardNote: '+920g, +680 XP & +3 Maritime Instruments cargo',
    linkedQuestId: 'quest_frozen_cargo',
  },
  exp_legendary_treasure: {
    id: 'exp_legendary_treasure',
    title: 'Legendary Treasure Expedition: The Final Meridian',
    category: 'Legendary Treasure',
    difficulty: 'Legendary',
    startLocation: 'New Haven Outpost',
    destinationName: 'The Last Horizon Celestial Observatory',
    destX: -45,
    destZ: 1190,
    hazards: 'Maelstroms, Lightning Storms, The Meridian Warden Boss',
    recommendedSupplies: { food: 6, water: 6, repairKits: 3, ammoCrates: 2, medicalKits: 2 },
    objectives: [
      { id: 'reach_last_horizon', label: 'Sail through the northern Maelstrom to The Last Horizon' },
      { id: 'solve_observatory', label: 'Align the 3 Celestial Observatory Rings (2-1-3)' },
      { id: 'defeat_meridian_warden', label: 'Defeat The Meridian Warden expedition boss' },
    ],
    rewardGold: 1650,
    rewardXp: 1100,
    rewardNote: '+1,650g, +1,100 XP & Sovereign Meridian Astrolabe Trophy',
    linkedQuestId: 'quest_final_meridian',
  },
};

export const EXPEDITION_ORDER: ExpeditionId[] = [
  'exp_frontier_survey',
  'exp_ancient_navigation',
  'exp_deep_sea_frontier',
  'exp_lost_fleet',
  'exp_legendary_treasure',
];

export function createInitialExpeditions(): Record<ExpeditionId, ExpeditionProgress> {
  const out = {} as Record<ExpeditionId, ExpeditionProgress>;
  for (const id of EXPEDITION_ORDER) {
    const spec = EXPEDITION_CATALOG[id];
    out[id] = {
      id,
      active: false,
      completed: false,
      claimed: false,
      failedCount: 0,
      startedAtWorldDay: 1,
      objectives: spec.objectives.map((o) => ({
        id: o.id,
        label: o.label,
        completed: false,
      })),
    };
  }
  return out;
}

export function startExpedition(
  progression: ProgressionState,
  expeditionId: ExpeditionId,
): { ok: boolean; message: string; supplyWarning: string | null } {
  const spec = EXPEDITION_CATALOG[expeditionId];
  const progress = progression.meridian.expeditions[expeditionId];
  if (!progress) return { ok: false, message: 'Unknown expedition.' , supplyWarning: null };
  if (progress.completed && progress.claimed) {
    return { ok: false, message: `${spec.title} has already been completed.`, supplyWarning: null };
  }

  // Deactivate any previous active expedition cleanly (preserving objective progress)
  for (const id of EXPEDITION_ORDER) {
    progression.meridian.expeditions[id].active = id === expeditionId;
  }
  progress.startedAtWorldDay = progression.livingWorld?.worldDay ?? 1;
  progression.meridian.activeExpeditionId = expeditionId;

  // Check recommended supplies (advisory — never blocks player unfairly)
  const missing: string[] = [];
  for (const [k, req] of Object.entries(spec.recommendedSupplies) as Array<[ExpeditionSupplyId, number]>) {
    if ((progression.meridian.supplies[k] ?? 0) < req) {
      missing.push(`${EXPEDITION_SUPPLIES[k].name} (${progression.meridian.supplies[k]}/${req})`);
    }
  }
  const supplyWarning =
    missing.length > 0
      ? `Recommended stores low: ${missing.join(', ')}. Stock up in the Supply Locker before long voyages.`
      : null;

  return {
    ok: true,
    message: `Expedition Chartered: ${spec.title}! Sail to ${spec.destinationName}.`,
    supplyWarning,
  };
}

export function completeExpeditionObjective(
  progression: ProgressionState,
  expeditionId: ExpeditionId,
  objectiveId: string,
): {
  objectiveCompletedNow: boolean;
  expeditionCompletedNow: boolean;
  rewardGold: number;
  rewardXp: number;
  title: string;
} {
  const spec = EXPEDITION_CATALOG[expeditionId];
  const progress = progression.meridian.expeditions[expeditionId];
  if (!progress || progress.claimed) {
    return {
      objectiveCompletedNow: false,
      expeditionCompletedNow: false,
      rewardGold: 0,
      rewardXp: 0,
      title: spec?.title ?? expeditionId,
    };
  }
  const obj = progress.objectives.find((o) => o.id === objectiveId);
  if (!obj || obj.completed) {
    return {
      objectiveCompletedNow: false,
      expeditionCompletedNow: false,
      rewardGold: 0,
      rewardXp: 0,
      title: spec.title,
    };
  }

  obj.completed = true;
  const allDone = progress.objectives.every((o) => o.completed);
  let expeditionCompletedNow = false;
  let rewardGold = 0;
  let rewardXp = 0;

  if (allDone && !progress.claimed) {
    progress.completed = true;
    progress.claimed = true;
    progress.active = false;
    if (progression.meridian.activeExpeditionId === expeditionId) {
      progression.meridian.activeExpeditionId = null;
    }
    rewardGold = spec.rewardGold;
    rewardXp = spec.rewardXp;
    progression.gold += rewardGold;
    progression.xp += rewardXp;
    progression.society.profile.totalGoldEarned += rewardGold;
    expeditionCompletedNow = true;
  }

  return {
    objectiveCompletedNow: true,
    expeditionCompletedNow,
    rewardGold,
    rewardXp,
    title: spec.title,
  };
}

export function failActiveExpedition(progression: ProgressionState): {
  failedTitle: string | null;
} {
  const activeId = progression.meridian.activeExpeditionId;
  if (!activeId) return { failedTitle: null };
  const prog = progression.meridian.expeditions[activeId];
  if (!prog || prog.claimed) return { failedTitle: null };
  prog.active = false;
  prog.failedCount += 1;
  progression.meridian.activeExpeditionId = null;
  // Never grant rewards on failure
  return { failedTitle: EXPEDITION_CATALOG[activeId].title };
}

/* ======================== 4. SPECIAL SHIP EQUIPMENT ======================== */

export interface ShipEquipmentSpec {
  id: ShipEquipmentId;
  name: string;
  cost: number;
  minLevel: number;
  category: 'Functional Module';
  statSummary: string;
  description: string;
  hullBonus: number;
  cargoBonus: number;
  treasureSlotBonus: number;
  iceDamageReduction: number; // 0..0.5
  stormDragReduction: number; // 0..0.35
  sonarRangeBonus: number;
  oxygenBonus: number;
  pressureDrainMult: number; // 1.0 default
}

export const SHIP_EQUIPMENT_CATALOG: Record<ShipEquipmentId, ShipEquipmentSpec> = {
  equip_advanced_compass: {
    id: 'equip_advanced_compass',
    name: 'First Dynasty Brass Compass',
    cost: 280,
    minLevel: 1,
    category: 'Functional Module',
    statSummary: 'Displays bearing & distance to nearest uncharted Frontier landmark',
    description: 'Precision gimbaled needle attuned to distant stone lighthouses and magnetic coastal shelves.',
    hullBonus: 0,
    cargoBonus: 0,
    treasureSlotBonus: 0,
    iceDamageReduction: 0,
    stormDragReduction: 0,
    sonarRangeBonus: 0,
    oxygenBonus: 0,
    pressureDrainMult: 1.0,
  },
  equip_exploration_sonar: {
    id: 'equip_exploration_sonar',
    name: 'Acoustic Exploration Sonar',
    cost: 390,
    minLevel: 2,
    category: 'Functional Module',
    statSummary: '+140m underwater relic & Sunken Frontier detection range',
    description: 'Bronze hull-mounted sounding bell that echoes off submerged ruins, wrecks, and deep-sea devices.',
    hullBonus: 0,
    cargoBonus: 0,
    treasureSlotBonus: 0,
    iceDamageReduction: 0,
    stormDragReduction: 0,
    sonarRangeBonus: 140,
    oxygenBonus: 0,
    pressureDrainMult: 1.0,
  },
  equip_reinforced_hull: {
    id: 'equip_reinforced_hull',
    name: 'Ice-Breaker Iron Strakes',
    cost: 460,
    minLevel: 2,
    category: 'Functional Module',
    statSummary: '+60 Max Hull & -35% Ice Field / Maelstrom hull damage',
    description: 'Riveted iron prow plates forged at New Haven to deflect floating sea ice and jagged reef ledges.',
    hullBonus: 60,
    cargoBonus: 0,
    treasureSlotBonus: 0,
    iceDamageReduction: 0.35,
    stormDragReduction: 0,
    sonarRangeBonus: 0,
    oxygenBonus: 0,
    pressureDrainMult: 1.0,
  },
  equip_extended_cargo: {
    id: 'equip_extended_cargo',
    name: 'Modular Expedition Hold',
    cost: 410,
    minLevel: 2,
    category: 'Functional Module',
    statSummary: '+10 Trade Cargo Capacity & +4 Treasure Chest Slots',
    description: 'Reinforced lower-deck stowage frames engineered for multi-region trade runs and relics.',
    hullBonus: 0,
    cargoBonus: 10,
    treasureSlotBonus: 4,
    iceDamageReduction: 0,
    stormDragReduction: 0,
    sonarRangeBonus: 0,
    oxygenBonus: 0,
    pressureDrainMult: 1.0,
  },
  equip_weather_instrument: {
    id: 'equip_weather_instrument',
    name: 'Stormglass Barometer Array',
    cost: 340,
    minLevel: 1,
    category: 'Functional Module',
    statSummary: 'Early Lightning/Maelstrom warnings & -25% storm headwind drag',
    description: 'Crystalline pressure gauge that predicts severe Far Meridian squalls before visibility collapses.',
    hullBonus: 0,
    cargoBonus: 0,
    treasureSlotBonus: 0,
    iceDamageReduction: 0,
    stormDragReduction: 0.25,
    sonarRangeBonus: 0,
    oxygenBonus: 0,
    pressureDrainMult: 1.0,
  },
  equip_dive_support: {
    id: 'equip_dive_support',
    name: 'Deckside Diving Bell Rig',
    cost: 490,
    minLevel: 2,
    category: 'Functional Module',
    statSummary: '+55s Underwater Oxygen & 30% slower deep-pressure drain',
    description: 'Hoisted brass diving bell and deck air-pump built specifically for Sunken Frontier expeditions.',
    hullBonus: 0,
    cargoBonus: 0,
    treasureSlotBonus: 0,
    iceDamageReduction: 0,
    stormDragReduction: 0,
    sonarRangeBonus: 35,
    oxygenBonus: 55,
    pressureDrainMult: 0.7,
  },
  equip_astral_compass: {
    id: 'equip_astral_compass',
    name: 'Astral Compass Gimbal',
    cost: 360,
    minLevel: 1,
    category: 'Functional Module',
    statSummary: 'Locks constellation bearings directly onto your ship compass & widens alignment precision',
    description: 'First Dynasty brass star-sight gimbal that projects locked constellation headings onto the helm compass.',
    hullBonus: 0,
    cargoBonus: 0,
    treasureSlotBonus: 0,
    iceDamageReduction: 0,
    stormDragReduction: 0.1,
    sonarRangeBonus: 25,
    oxygenBonus: 0,
    pressureDrainMult: 1.0,
  },
  equip_star_chart_table: {
    id: 'equip_star_chart_table',
    name: 'Celestial Star Chart Table',
    cost: 420,
    minLevel: 2,
    category: 'Functional Module',
    statSummary: 'Highlights uncharted Veil bearings on the Sea Chart & grants +45m hidden-island discovery range',
    description: 'Backlit bronze drafting table etched with pre-Drowning star coordinates linking the Seven Seas and Veil of Stars.',
    hullBonus: 0,
    cargoBonus: 4,
    treasureSlotBonus: 2,
    iceDamageReduction: 0,
    stormDragReduction: 0,
    sonarRangeBonus: 45,
    oxygenBonus: 0,
    pressureDrainMult: 1.0,
  },
  equip_tidal_instrument: {
    id: 'equip_tidal_instrument',
    name: 'Moonwake Tidal Chronometer',
    cost: 340,
    minLevel: 1,
    category: 'Functional Module',
    statSummary: 'Live countdown to Low & High Tide windows and early tidal current warnings',
    description: 'Twin-dial lunar gauge tuned to Moonwake Island that forecasts ebb and flood windows to the minute.',
    hullBonus: 0,
    cargoBonus: 0,
    treasureSlotBonus: 0,
    iceDamageReduction: 0.1,
    stormDragReduction: 0.15,
    sonarRangeBonus: 20,
    oxygenBonus: 15,
    pressureDrainMult: 0.92,
  },
  equip_astral_lantern: {
    id: 'equip_astral_lantern',
    name: 'Astral Prism Deck Lantern',
    cost: 390,
    minLevel: 2,
    category: 'Functional Module',
    statSummary: 'Pierces Stellar Fog density by 45% & illuminates bioluminescent shoals across the Veil',
    description: 'Star-glass refractor lamp built by Astral Observatory keepers to cut through luminous indigo sea fog.',
    hullBonus: 15,
    cargoBonus: 0,
    treasureSlotBonus: 0,
    iceDamageReduction: 0,
    stormDragReduction: 0.12,
    sonarRangeBonus: 35,
    oxygenBonus: 0,
    pressureDrainMult: 1.0,
  },
  equip_veil_sonar: {
    id: 'equip_veil_sonar',
    name: 'Deep Reef Harmonic Sounder',
    cost: 480,
    minLevel: 2,
    category: 'Functional Module',
    statSummary: '+165m concealed reef, tidal cave, & wreck detection across The Veil of Stars',
    description: 'Harmonic copper sounding bell calibrated for submerged reef archways and shattered Broken Constellation hulls.',
    hullBonus: 20,
    cargoBonus: 0,
    treasureSlotBonus: 0,
    iceDamageReduction: 0.15,
    stormDragReduction: 0,
    sonarRangeBonus: 165,
    oxygenBonus: 25,
    pressureDrainMult: 0.88,
  },
};

export const SHIP_EQUIPMENT_ORDER: ShipEquipmentId[] = [
  'equip_advanced_compass',
  'equip_exploration_sonar',
  'equip_reinforced_hull',
  'equip_extended_cargo',
  'equip_weather_instrument',
  'equip_dive_support',
  'equip_astral_compass',
  'equip_star_chart_table',
  'equip_tidal_instrument',
  'equip_astral_lantern',
  'equip_veil_sonar',
];

export function getShipEquipmentSlotLimit(shipClass: ShipClassId): number {
  return SHIP_CLASS_SPECS[shipClass]?.equipmentSlots ?? 1;
}

export function getShipEquipmentBonuses(progression: ProgressionState): {
  hullBonus: number;
  cargoBonus: number;
  treasureSlotBonus: number;
  iceDamageReduction: number;
  stormDragReduction: number;
  sonarRangeBonus: number;
  oxygenBonus: number;
  pressureDrainMult: number;
  hasAdvancedCompass: boolean;
  hasWeatherInstrument: boolean;
  hasExplorationSonar: boolean;
  hasAstralCompass: boolean;
  hasStarChartTable: boolean;
  hasTidalInstrument: boolean;
  hasAstralLantern: boolean;
  hasVeilSonar: boolean;
} {
  const equipped = progression.meridian?.equippedEquipment ?? [];
  let hullBonus = 0;
  let cargoBonus = 0;
  let treasureSlotBonus = 0;
  let iceDamageReduction = 0;
  let stormDragReduction = 0;
  let sonarRangeBonus = 0;
  let oxygenBonus = 0;
  let pressureDrainMult = 1.0;

  for (const id of equipped) {
    const spec = SHIP_EQUIPMENT_CATALOG[id];
    if (!spec) continue;
    hullBonus += spec.hullBonus;
    cargoBonus += spec.cargoBonus;
    treasureSlotBonus += spec.treasureSlotBonus;
    iceDamageReduction = Math.min(0.55, iceDamageReduction + spec.iceDamageReduction);
    stormDragReduction = Math.min(0.4, stormDragReduction + spec.stormDragReduction);
    sonarRangeBonus += spec.sonarRangeBonus;
    oxygenBonus += spec.oxygenBonus;
    pressureDrainMult *= spec.pressureDrainMult;
  }

  return {
    hullBonus,
    cargoBonus,
    treasureSlotBonus,
    iceDamageReduction,
    stormDragReduction,
    sonarRangeBonus,
    oxygenBonus,
    pressureDrainMult,
    hasAdvancedCompass: equipped.includes('equip_advanced_compass') || equipped.includes('equip_astral_compass'),
    hasWeatherInstrument: equipped.includes('equip_weather_instrument') || equipped.includes('equip_tidal_instrument'),
    hasExplorationSonar: equipped.includes('equip_exploration_sonar') || equipped.includes('equip_veil_sonar'),
    hasAstralCompass: equipped.includes('equip_astral_compass'),
    hasStarChartTable: equipped.includes('equip_star_chart_table'),
    hasTidalInstrument: equipped.includes('equip_tidal_instrument'),
    hasAstralLantern: equipped.includes('equip_astral_lantern'),
    hasVeilSonar: equipped.includes('equip_veil_sonar'),
  };
}

export function buyOrToggleShipEquipment(
  progression: ProgressionState,
  equipmentId: ShipEquipmentId,
): { ok: boolean; action: 'bought' | 'equipped' | 'unequipped' | 'blocked'; message: string } {
  const spec = SHIP_EQUIPMENT_CATALOG[equipmentId];
  const m = progression.meridian;
  const maxSlots = getShipEquipmentSlotLimit(progression.upgrades.shipClass);

  if (m.ownedEquipment.includes(equipmentId)) {
    if (m.equippedEquipment.includes(equipmentId)) {
      m.equippedEquipment = m.equippedEquipment.filter((id) => id !== equipmentId);
      return { ok: true, action: 'unequipped', message: `Stowed ${spec.name}.` };
    }
    if (m.equippedEquipment.length >= maxSlots) {
      return {
        ok: false,
        action: 'blocked',
        message: `All ${maxSlots} equipment slot(s) on your ship are full. Stow a module or upgrade to The Meridian (3 slots).`,
      };
    }
    m.equippedEquipment.push(equipmentId);
    return { ok: true, action: 'equipped', message: `Installed ${spec.name} (${spec.statSummary}).` };
  }

  if (progression.level < spec.minLevel) {
    return {
      ok: false,
      action: 'blocked',
      message: `Requires Captain Level ${spec.minLevel} to purchase ${spec.name}.`,
    };
  }
  if (progression.gold < spec.cost) {
    return {
      ok: false,
      action: 'blocked',
      message: `Need ${spec.cost} Gold to purchase ${spec.name}.`,
    };
  }

  progression.gold -= spec.cost;
  m.ownedEquipment.push(equipmentId);
  if (m.equippedEquipment.length < maxSlots) {
    m.equippedEquipment.push(equipmentId);
    return {
      ok: true,
      action: 'bought',
      message: `Purchased & installed ${spec.name}!`,
    };
  }
  return {
    ok: true,
    action: 'bought',
    message: `Purchased ${spec.name} (stowed — equipment slots full).`,
  };
}

/* ======================== 5. VISUAL-ONLY SHIP CUSTOMIZATION ======================== */

export const SHIP_LANTERN_STYLES: Record<
  ShipLanternStyle,
  { name: string; colorHex: string; emissiveHex: number; note: string }
> = {
  amber: {
    name: 'Classic Brass Lanterns',
    colorHex: '#ffb84d',
    emissiveHex: 0xffb84d,
    note: 'Visual Only — Warm tallow harbor glow',
  },
  stormglass_cyan: {
    name: 'Stormglass Prism Lanterns',
    colorHex: '#38e8ff',
    emissiveHex: 0x38e8ff,
    note: 'Visual Only — Luminous Stormglass crystal lamps',
  },
  aurora_emerald: {
    name: 'Northern Aurora Lamps',
    colorHex: '#4be3be',
    emissiveHex: 0x4be3be,
    note: 'Visual Only — Deep emerald First Dynasty glow',
  },
  crimson_flare: {
    name: 'Corsair Crimson Beacons',
    colorHex: '#ff5d47',
    emissiveHex: 0xff5d47,
    note: 'Visual Only — Intimidating battle-deck lanterns',
  },
};

export const SHIP_WAKE_STYLES: Record<
  ShipWakeStyle,
  { name: string; colorHex: number; note: string }
> = {
  standard: {
    name: 'Natural Seafoam Wake',
    colorHex: 0xe6f4fa,
    note: 'Visual Only — Crisp white Atlantic sea-spray',
  },
  bioluminescent: {
    name: 'Bioluminescent Meridian Wake',
    colorHex: 0x43f2d6,
    note: 'Visual Only — Glowing deep-sea plankton trail',
  },
  frost_mist: {
    name: 'Frostbound Glacial Mist',
    colorHex: 0xbde8ff,
    note: 'Visual Only — Pale northern ice-spray wake',
  },
};

export const SHIP_NAMEPLATE_PRESETS = [
  'The Seafarer',
  'Star of New Haven',
  'Stormglass Runner',
  'Iron Meridian',
  'Aurora Borealis',
  'Horizon Sovereign',
] as const;

/* ======================== 6. EXTREME OCEAN CONDITIONS ======================== */

export interface ExtremeHazardZone {
  id: string;
  kind: ExtremeHazardKind;
  name: string;
  x: number;
  z: number;
  radius: number;
  // For rogue current: flow direction vector (m/s)
  flowX?: number;
  flowZ?: number;
  // For maelstrom: swirl angular pull
  swirlStrength?: number;
  severity: 'Advisory' | 'Danger' | 'Extreme';
  detail: string;
}

export const EXTREME_OCEAN_ZONES: ExtremeHazardZone[] = [
  {
    id: 'hz_meridian_current',
    kind: 'rogue_current',
    name: 'Meridian Eastward Current',
    x: 245,
    z: 810,
    radius: 105,
    flowX: 5.4,
    flowZ: 1.6,
    severity: 'Advisory',
    detail: 'Swift northeast ocean current pushing vessels toward Stormglass Island.',
  },
  {
    id: 'hz_frost_fog',
    kind: 'dense_fog',
    name: 'Shroud of the North Fog Bank',
    x: -145,
    z: 885,
    radius: 110,
    severity: 'Advisory',
    detail: 'Dense freezing sea fog cutting visibility—rely on compass and landmarks.',
  },
  {
    id: 'hz_frost_ice_field',
    kind: 'ice_field',
    name: 'Frostbound Drift-Ice Field',
    x: -295,
    z: 840,
    radius: 105,
    severity: 'Danger',
    detail: 'Jagged sea-ice floes ahead! Reduce sail or install Ice-Breaker Iron Strakes.',
  },
  {
    id: 'hz_northern_maelstrom',
    kind: 'maelstrom',
    name: 'The Meridian Maelstrom',
    x: 55,
    z: 1045,
    radius: 95,
    swirlStrength: 7.2,
    severity: 'Extreme',
    detail: 'Massive rotating ocean vortex! Steer tangentially at full sail to break free.',
  },
  {
    id: 'hz_stormglass_squall',
    kind: 'lightning_storm',
    name: 'Stormglass Lightning Squall',
    x: 385,
    z: 965,
    radius: 115,
    severity: 'Danger',
    detail: 'Crackling electrical squall drawn to Stormglass crystal spires.',
  },
  {
    id: 'hz_sunken_abyss',
    kind: 'abyssal_waters',
    name: 'Sunken Frontier Abyssal Basin',
    x: 255,
    z: 1080,
    radius: 135,
    severity: 'Advisory',
    detail: 'Deep indigo abyssal waters rich with bioluminescent fauna and sunken ruins.',
  },
];

export interface IcebergObstacle {
  id: string;
  x: number;
  z: number;
  radius: number;
  height: number;
}

export const ICEBERG_OBSTACLES: IcebergObstacle[] = [
  { id: 'ice_1', x: -245, z: 815, radius: 9.5, height: 7.5 },
  { id: 'ice_2', x: -285, z: 792, radius: 11.0, height: 9.2 },
  { id: 'ice_3', x: -335, z: 825, radius: 10.0, height: 8.0 },
  { id: 'ice_4', x: -272, z: 868, radius: 8.5, height: 6.5 },
  { id: 'ice_5', x: -368, z: 855, radius: 12.0, height: 10.5 },
  { id: 'ice_6', x: -315, z: 978, radius: 9.5, height: 7.8 },
  { id: 'ice_7', x: -222, z: 882, radius: 8.0, height: 6.2 },
];

export interface HazardPhysicsEffect {
  driftX: number; // world m/s applied to ship
  driftZ: number;
  fogBoost: number; // 0..1 extra fog density
  lightningIntensity: number; // 0..1
  hullDamagePerSec: number;
  activeHazard: ActiveHazardFeedback | null;
  weatherWarning: string | null;
}

/** Deterministic evaluation of Extreme Ocean Conditions at ship position (x, z) */
export function evaluateExtremeOceanHazards(
  x: number,
  z: number,
  hasWeatherInstrument: boolean,
  iceDamageReduction: number,
): HazardPhysicsEffect {
  let driftX = 0;
  let driftZ = 0;
  let fogBoost = 0;
  let lightningIntensity = 0;
  let hullDamagePerSec = 0;
  let activeHazard: ActiveHazardFeedback | null = null;
  let weatherWarning: string | null = null;

  const warningPad = hasWeatherInstrument ? 95 : 35;

  for (const hz of EXTREME_OCEAN_ZONES) {
    const dx = x - hz.x;
    const dz = z - hz.z;
    const dist = Math.hypot(dx, dz);

    if (dist <= hz.radius) {
      const falloff = Math.max(0.15, 1 - dist / hz.radius);
      if (hz.kind === 'rogue_current') {
        driftX += (hz.flowX ?? 4) * falloff;
        driftZ += (hz.flowZ ?? 1) * falloff;
      } else if (hz.kind === 'dense_fog') {
        fogBoost = Math.max(fogBoost, 0.72 * falloff);
      } else if (hz.kind === 'maelstrom') {
        const safeDist = Math.max(12, dist);
        const nx = dx / safeDist;
        const nz = dz / safeDist;
        // Tangential swirl + manageable inward pull (always escapable with full sails!)
        const swirl = (hz.swirlStrength ?? 7.0) * (0.45 + 0.55 * falloff);
        const inward = 2.4 * falloff;
        driftX += -nz * swirl - nx * inward;
        driftZ += nx * swirl - nz * inward;
        if (dist < 28) {
          hullDamagePerSec += 2.6 * (1 - iceDamageReduction);
        }
      } else if (hz.kind === 'lightning_storm') {
        lightningIntensity = Math.max(lightningIntensity, 0.55 + 0.45 * falloff);
        fogBoost = Math.max(fogBoost, 0.25 * falloff);
      }
      if (!activeHazard || hz.severity === 'Extreme' || activeHazard.severity === 'Advisory') {
        activeHazard = {
          kind: hz.kind,
          name: hz.name,
          severity: hz.severity,
          detail: hz.detail,
        };
      }
    } else if (dist <= hz.radius + warningPad && hz.severity !== 'Advisory') {
      weatherWarning = `${hz.name} ahead (${Math.round(dist - hz.radius)}m)`;
    }
  }

  return {
    driftX,
    driftZ,
    fogBoost,
    lightningIntensity,
    hullDamagePerSec,
    activeHazard,
    weatherWarning,
  };
}

/** Check ship collision against Frostbound icebergs; returns push-out vector & mitigated hull damage */
export function resolveIcebergCollision(
  shipX: number,
  shipZ: number,
  shipSpeed: number,
  iceDamageReduction: number,
): { hit: boolean; pushX: number; pushZ: number; damage: number; icebergId: string | null } {
  const shipRadius = 5.4;
  for (const berg of ICEBERG_OBSTACLES) {
    const dx = shipX - berg.x;
    const dz = shipZ - berg.z;
    const dist = Math.hypot(dx, dz);
    const minDist = berg.radius + shipRadius;
    if (dist < minDist) {
      const safeDist = Math.max(0.1, dist);
      const overlap = minDist - safeDist;
      const nx = dx / safeDist;
      const nz = dz / safeDist;
      const rawDamage = Math.max(4, Math.min(18, Math.abs(shipSpeed) * 1.15));
      const damage = Math.round(rawDamage * (1 - Math.min(0.55, iceDamageReduction)));
      return {
        hit: true,
        pushX: nx * (overlap + 1.1),
        pushZ: nz * (overlap + 1.1),
        damage,
        icebergId: berg.id,
      };
    }
  }
  return { hit: false, pushX: 0, pushZ: 0, damage: 0, icebergId: null };
}

/* ======================== 7. NEW MARINE LIFE & CREATURES ======================== */

export interface MarineSpeciesSpec {
  id: MarineSpeciesId;
  name: string;
  regionLabel: string;
  behavior: 'Peaceful Pod (Avoids Ships)' | 'Attracted to Ship Lanterns' | 'Schooling Reef Fish' | 'Territorial Predator' | 'Ancient Glider' | 'Luminous Drifter';
  homeX: number;
  homeZ: number;
  depthY: number;
  colorHex: string;
  rewardXp: number;
  journalNote: string;
}

export const MARINE_SPECIES_CATALOG: Record<MarineSpeciesId, MarineSpeciesSpec> = {
  glacier_whale: {
    id: 'glacier_whale',
    name: 'Frostbound Glacier Whale',
    regionLabel: 'Frostbound Coast',
    behavior: 'Peaceful Pod (Avoids Ships)',
    homeX: -215,
    homeZ: 955,
    depthY: -1.8,
    colorHex: '#93c5fd',
    rewardXp: 85,
    journalNote: 'Massive pale-backed baleen giants migrating along northern ice shelves; they gently veer away from approaching hulls.',
  },
  lantern_manta: {
    id: 'lantern_manta',
    name: 'Stormglass Lantern Manta',
    regionLabel: 'New Haven – Stormglass Channel',
    behavior: 'Attracted to Ship Lanterns',
    homeX: 255,
    homeZ: 845,
    depthY: -1.4,
    colorHex: '#38e8ff',
    rewardXp: 80,
    journalNote: 'Bioluminescent rays whose wingtips flare cyan when gliding beside lit ship lanterns at dusk or night.',
  },
  storm_barracuda: {
    id: 'storm_barracuda',
    name: 'Silver Storm-Barracuda',
    regionLabel: 'Stormglass Island Shoals',
    behavior: 'Schooling Reef Fish',
    homeX: 350,
    homeZ: 855,
    depthY: -1.2,
    colorHex: '#cbd5e1',
    rewardXp: 65,
    journalNote: 'Sleek silver predators hunting in tight synchronized schools around Stormglass crystal reefs.',
  },
  abyssal_stalker: {
    id: 'abyssal_stalker',
    name: 'Abyssal Stalker Shark',
    regionLabel: 'The Sunken Frontier',
    behavior: 'Territorial Predator',
    homeX: 255,
    homeZ: 1080,
    depthY: -11.0,
    colorHex: '#f87171',
    rewardXp: 120,
    journalNote: 'Deep-sea apex shark patrolling submerged First Dynasty vaults; defends its territory fiercely against divers.',
  },
  frost_leviathan_ray: {
    id: 'frost_leviathan_ray',
    name: 'Meridian Ancient Manta',
    regionLabel: 'Last Horizon Approaches',
    behavior: 'Ancient Glider',
    homeX: -12,
    homeZ: 1125,
    depthY: -2.6,
    colorHex: '#a78bfa',
    rewardXp: 110,
    journalNote: 'Rare violet-crested ocean glider revered by First Dynasty navigators as a living omen of calm passage.',
  },
  aurora_jelly: {
    id: 'aurora_jelly',
    name: 'Aurora Crown Jellyfish',
    regionLabel: 'Abyssal Basin',
    behavior: 'Luminous Drifter',
    homeX: 220,
    homeZ: 1055,
    depthY: -8.0,
    colorHex: '#4be3be',
    rewardXp: 75,
    journalNote: 'Translucent bell-drifters pulsing with emerald light above sunken navigation beacons.',
  },
};

export const MARINE_SPECIES_ORDER: MarineSpeciesId[] = [
  'glacier_whale',
  'lantern_manta',
  'storm_barracuda',
  'abyssal_stalker',
  'frost_leviathan_ray',
  'aurora_jelly',
];

export function observeMarineSpecies(
  progression: ProgressionState,
  speciesId: MarineSpeciesId,
): { newlyObserved: boolean; rewardXp: number; name: string } {
  const spec = MARINE_SPECIES_CATALOG[speciesId];
  if (progression.meridian.observedWildlife.includes(speciesId)) {
    return { newlyObserved: false, rewardXp: 0, name: spec.name };
  }
  progression.meridian.observedWildlife.push(speciesId);
  progression.xp += spec.rewardXp;
  return { newlyObserved: true, rewardXp: spec.rewardXp, name: spec.name };
}

/* ======================== 8. UNCHARTED DISCOVERY & RUMORS ======================== */

export function discoverMeridianZone(
  progression: ProgressionState,
  discoveryId: string,
): { newlyDiscovered: boolean; rewardGold: number; rewardXp: number; entry: MeridianDiscoveryEntry | null } {
  const entry = MERIDIAN_DISCOVERIES.find((d) => d.id === discoveryId) ?? null;
  if (!entry) {
    return { newlyDiscovered: false, rewardGold: 0, rewardXp: 0, entry: null };
  }
  if (progression.meridian.discoveredMeridianZones.includes(discoveryId)) {
    return { newlyDiscovered: false, rewardGold: 0, rewardXp: 0, entry };
  }
  progression.meridian.discoveredMeridianZones.push(discoveryId);
  progression.gold += entry.rewardGold;
  progression.xp += entry.rewardXp;
  progression.society.profile.totalGoldEarned += entry.rewardGold;
  progression.frontier.discoveryTimestamps[discoveryId] = Date.now();
  return {
    newlyDiscovered: true,
    rewardGold: entry.rewardGold,
    rewardXp: entry.rewardXp,
    entry,
  };
}

export function unlockMeridianRumor(
  progression: ProgressionState,
  rumorId: MeridianRumorId,
): { ok: boolean; message: string } {
  const spec = MERIDIAN_RUMORS.find((r) => r.id === rumorId);
  if (!spec) return { ok: false, message: 'Unknown rumor.' };
  if (progression.meridian.unlockedRumors.includes(rumorId)) {
    return { ok: false, message: `Chart clue already recorded: ${spec.title}` };
  }
  if (progression.gold < spec.cost) {
    return { ok: false, message: `Need ${spec.cost} Gold for ${spec.title}.` };
  }
  progression.gold -= spec.cost;
  progression.meridian.unlockedRumors.push(rumorId);
  return {
    ok: true,
    message: `Chart Clue Acquired: ${spec.title} — marked on your Far Meridian Nautical Chart [M]!`,
  };
}

/* ======================== 9. ANCIENT NAVIGATION PUZZLES & EXPEDITION BOSS ======================== */

export function activateStormglassLighthouse(progression: ProgressionState): {
  activatedNow: boolean;
  rewardGold: number;
  rewardXp: number;
} {
  if (progression.meridian.lighthouseActivated) {
    return { activatedNow: false, rewardGold: 0, rewardXp: 0 };
  }
  progression.meridian.lighthouseActivated = true;
  progression.gold += 350;
  progression.xp += 280;
  progression.society.profile.totalGoldEarned += 350;
  return { activatedNow: true, rewardGold: 350, rewardXp: 280 };
}

export const OBSERVATORY_TARGET_CODE = { solarRing: 2, tidalRing: 1, polarRing: 3 } as const;

export function rotateObservatoryRing(
  progression: ProgressionState,
  ring: 'solarRing' | 'tidalRing' | 'polarRing',
): {
  newValue: number;
  solvedNow: boolean;
  rewardGold: number;
  rewardXp: number;
} {
  const puzzle = progression.meridian.observatoryPuzzle;
  if (puzzle.solved) {
    return { newValue: puzzle[ring], solvedNow: false, rewardGold: 0, rewardXp: 0 };
  }
  puzzle[ring] = (puzzle[ring] + 1) % 4;
  const isMatch =
    puzzle.solarRing === OBSERVATORY_TARGET_CODE.solarRing &&
    puzzle.tidalRing === OBSERVATORY_TARGET_CODE.tidalRing &&
    puzzle.polarRing === OBSERVATORY_TARGET_CODE.polarRing;

  if (isMatch) {
    puzzle.solved = true;
    progression.gold += 550;
    progression.xp += 420;
    progression.society.profile.totalGoldEarned += 550;
    return { newValue: puzzle[ring], solvedNow: true, rewardGold: 550, rewardXp: 420 };
  }
  return { newValue: puzzle[ring], solvedNow: false, rewardGold: 0, rewardXp: 0 };
}

export function createInitialWardenBossState(): MeridianWardenBossState {
  return {
    active: false,
    alive: true,
    x: -45,
    z: 1275,
    heading: Math.PI,
    hp: 620,
    maxHp: 620,
    phase: 1,
    attackCooldown: 3.5,
    lightningTelegraph: 0,
    hitFlash: 0,
  };
}

export function activateMeridianWarden(boss: MeridianWardenBossState): void {
  boss.active = true;
  boss.alive = true;
  boss.hp = boss.maxHp;
  boss.phase = 1;
  boss.x = -45;
  boss.z = 1275;
  boss.attackCooldown = 3.0;
  boss.lightningTelegraph = 0;
  boss.hitFlash = 0;
}

export function damageMeridianWarden(
  boss: MeridianWardenBossState,
  rawDamage: number,
): { hit: boolean; defeatedNow: boolean; phaseChanged: boolean; appliedDamage: number } {
  if (!boss.active || !boss.alive) {
    return { hit: false, defeatedNow: false, phaseChanged: false, appliedDamage: 0 };
  }
  const appliedDamage = Math.max(6, Math.round(rawDamage));
  const prevPhase = boss.phase;
  boss.hp = Math.max(0, boss.hp - appliedDamage);
  boss.hitFlash = 0.22;

  const hpRatio = boss.hp / boss.maxHp;
  if (hpRatio <= 0.35) boss.phase = 3;
  else if (hpRatio <= 0.68) boss.phase = 2;

  const defeatedNow = boss.hp <= 0;
  if (defeatedNow) {
    boss.alive = false;
    boss.active = false;
  }

  return {
    hit: true,
    defeatedNow,
    phaseChanged: boss.phase !== prevPhase,
    appliedDamage,
  };
}

export function stepMeridianWarden(
  boss: MeridianWardenBossState,
  playerX: number,
  playerZ: number,
  dt: number,
): { fireBarrage: boolean; lightningStrike: boolean } {
  if (!boss.active || !boss.alive) {
    return { fireBarrage: false, lightningStrike: false };
  }
  boss.hitFlash = Math.max(0, boss.hitFlash - dt);

  const dx = playerX - boss.x;
  const dz = playerZ - boss.z;
  const dist = Math.max(1, Math.hypot(dx, dz));
  const desiredRange = boss.phase === 3 ? 42 : 56;
  const tangentAngle = Math.atan2(dx, dz) + Math.PI / 2;
  const approach = dist > desiredRange + 8 ? 0.5 : dist < desiredRange - 8 ? -0.4 : 0;
  const speed = boss.phase === 3 ? 11.2 : boss.phase === 2 ? 9.4 : 7.8;

  const moveX = (Math.sin(tangentAngle) + (dx / dist) * approach) * speed;
  const moveZ = (Math.cos(tangentAngle) + (dz / dist) * approach) * speed;
  boss.x += moveX * dt;
  boss.z += moveZ * dt;
  boss.heading = Math.atan2(moveX, moveZ);

  let fireBarrage = false;
  let lightningStrike = false;
  boss.attackCooldown -= dt;

  if (boss.phase >= 2 && boss.attackCooldown < 1.1 && boss.attackCooldown > 0) {
    boss.lightningTelegraph = Math.min(1, 1 - boss.attackCooldown / 1.1);
  } else {
    boss.lightningTelegraph = 0;
  }

  if (boss.attackCooldown <= 0 && dist < 125) {
    fireBarrage = true;
    lightningStrike = boss.phase >= 2;
    boss.attackCooldown = boss.phase === 3 ? 2.4 : boss.phase === 2 ? 3.2 : 4.0;
  }

  return { fireBarrage, lightningStrike };
}

/* ======================== 10. INITIAL STATE & SAVE SANITIZATION ======================== */

export function createInitialShipCustomization(): ShipCustomizationState {
  return {
    shipNameplate: 'The Seafarer',
    lanternStyle: 'amber',
    wakeStyle: 'standard',
    equipmentCosmeticVisible: true,
  };
}

export function createInitialMeridianState(): MeridianState {
  return {
    discoveredMeridianZones: [],
    unlockedRumors: ['rumor_stormglass_beacon'],
    observedWildlife: [],
    supplies: createInitialSupplies(),
    ownedEquipment: [],
    equippedEquipment: [],
    shipCustom: createInitialShipCustomization(),
    expeditions: createInitialExpeditions(),
    activeExpeditionId: null,
    lighthouseActivated: false,
    observatoryPuzzle: {
      solarRing: 0,
      tidalRing: 0,
      polarRing: 0,
      solved: false,
    },
    wardenDefeatedCount: 0,
    supplyDrainAccumulator: 0,
  };
}

/** Migrate V1–V10 saves cleanly into V11 MeridianState without resetting any prior progress */
export function sanitizeMeridianState(raw: unknown): MeridianState {
  const base = createInitialMeridianState();
  if (!raw || typeof raw !== 'object') return base;
  const src = raw as Partial<MeridianState>;

  const discoveredMeridianZones = Array.isArray(src.discoveredMeridianZones)
    ? Array.from(new Set(src.discoveredMeridianZones.filter((id): id is string => typeof id === 'string')))
    : base.discoveredMeridianZones;

  const validRumors = new Set(MERIDIAN_RUMORS.map((r) => r.id));
  const unlockedRumors: MeridianRumorId[] = Array.isArray(src.unlockedRumors)
    ? Array.from(
        new Set(
          src.unlockedRumors.filter((id): id is MeridianRumorId =>
            typeof id === 'string' && validRumors.has(id as MeridianRumorId),
          ),
        ),
      )
    : base.unlockedRumors;
  if (!unlockedRumors.includes('rumor_stormglass_beacon')) {
    unlockedRumors.unshift('rumor_stormglass_beacon');
  }

  const validSpecies = new Set(MARINE_SPECIES_ORDER);
  const observedWildlife: MarineSpeciesId[] = Array.isArray(src.observedWildlife)
    ? Array.from(
        new Set(
          src.observedWildlife.filter((id): id is MarineSpeciesId =>
            typeof id === 'string' && validSpecies.has(id as MarineSpeciesId),
          ),
        ),
      )
    : [];

  const supplies = createInitialSupplies();
  if (src.supplies && typeof src.supplies === 'object') {
    for (const key of EXPEDITION_SUPPLY_ORDER) {
      const val = (src.supplies as Partial<ExpeditionSupplyStock>)[key];
      if (typeof val === 'number' && Number.isFinite(val)) {
        supplies[key] = Math.max(0, Math.min(EXPEDITION_SUPPLIES[key].maxStock, Math.floor(val)));
      }
    }
  }

  const validEquip = new Set(SHIP_EQUIPMENT_ORDER);
  const ownedEquipment: ShipEquipmentId[] = Array.isArray(src.ownedEquipment)
    ? Array.from(
        new Set(
          src.ownedEquipment.filter((id): id is ShipEquipmentId =>
            typeof id === 'string' && validEquip.has(id as ShipEquipmentId),
          ),
        ),
      )
    : [];
  const equippedEquipment: ShipEquipmentId[] = Array.isArray(src.equippedEquipment)
    ? Array.from(
        new Set(
          src.equippedEquipment.filter(
            (id): id is ShipEquipmentId =>
              typeof id === 'string' && validEquip.has(id as ShipEquipmentId) && ownedEquipment.includes(id as ShipEquipmentId),
          ),
        ),
      ).slice(0, 3)
    : [];

  const shipCustom = createInitialShipCustomization();
  if (src.shipCustom && typeof src.shipCustom === 'object') {
    const rawName = src.shipCustom.shipNameplate;
    if (typeof rawName === 'string' && rawName.trim().length > 0) {
      shipCustom.shipNameplate = rawName.trim().slice(0, 28);
    }
    if (src.shipCustom.lanternStyle && src.shipCustom.lanternStyle in SHIP_LANTERN_STYLES) {
      shipCustom.lanternStyle = src.shipCustom.lanternStyle;
    }
    if (src.shipCustom.wakeStyle && src.shipCustom.wakeStyle in SHIP_WAKE_STYLES) {
      shipCustom.wakeStyle = src.shipCustom.wakeStyle;
    }
    if (typeof src.shipCustom.equipmentCosmeticVisible === 'boolean') {
      shipCustom.equipmentCosmeticVisible = src.shipCustom.equipmentCosmeticVisible;
    }
  }

  const expeditions = createInitialExpeditions();
  if (src.expeditions && typeof src.expeditions === 'object') {
    for (const id of EXPEDITION_ORDER) {
      const rawExp = (src.expeditions as Partial<Record<ExpeditionId, ExpeditionProgress>>)[id];
      if (!rawExp) continue;
      expeditions[id].active = Boolean(rawExp.active);
      expeditions[id].completed = Boolean(rawExp.completed);
      expeditions[id].claimed = Boolean(rawExp.claimed);
      expeditions[id].failedCount =
        typeof rawExp.failedCount === 'number' && Number.isFinite(rawExp.failedCount)
          ? Math.max(0, Math.floor(rawExp.failedCount))
          : 0;
      expeditions[id].startedAtWorldDay =
        typeof rawExp.startedAtWorldDay === 'number' && Number.isFinite(rawExp.startedAtWorldDay)
          ? Math.max(1, Math.floor(rawExp.startedAtWorldDay))
          : 1;
      if (Array.isArray(rawExp.objectives)) {
        for (const obj of expeditions[id].objectives) {
          const savedObj = rawExp.objectives.find((o) => o?.id === obj.id);
          if (savedObj && typeof savedObj.completed === 'boolean') {
            obj.completed = savedObj.completed;
          }
        }
      }
    }
  }

  const activeExpeditionId =
    src.activeExpeditionId && EXPEDITION_ORDER.includes(src.activeExpeditionId)
      ? src.activeExpeditionId
      : null;

  const obs = src.observatoryPuzzle;
  const observatoryPuzzle = {
    solarRing: typeof obs?.solarRing === 'number' ? ((Math.floor(obs.solarRing) % 4) + 4) % 4 : 0,
    tidalRing: typeof obs?.tidalRing === 'number' ? ((Math.floor(obs.tidalRing) % 4) + 4) % 4 : 0,
    polarRing: typeof obs?.polarRing === 'number' ? ((Math.floor(obs.polarRing) % 4) + 4) % 4 : 0,
    solved: Boolean(obs?.solved),
  };

  return {
    discoveredMeridianZones,
    unlockedRumors,
    observedWildlife,
    supplies,
    ownedEquipment,
    equippedEquipment,
    shipCustom,
    expeditions,
    activeExpeditionId,
    lighthouseActivated: Boolean(src.lighthouseActivated),
    observatoryPuzzle,
    wardenDefeatedCount:
      typeof src.wardenDefeatedCount === 'number' && Number.isFinite(src.wardenDefeatedCount)
        ? Math.max(0, Math.floor(src.wardenDefeatedCount))
        : 0,
    supplyDrainAccumulator:
      typeof src.supplyDrainAccumulator === 'number' && Number.isFinite(src.supplyDrainAccumulator)
        ? Math.max(0, src.supplyDrainAccumulator)
        : 0,
  };
}
