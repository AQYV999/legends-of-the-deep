import type {
  NpcConfig,
  PortId,
  ProgressionState,
  TradeGoodId,
  WeatherKind,
} from './types';
import type {
  LivingNpcRuntimeState,
  LocalOpportunityDef,
  MerchantVesselRouteState,
  NpcActivityKind,
  NpcRoleId,
  NpcScheduleSlot,
  SettlementCondition,
  SettlementState,
  SimulationLod,
  TradeRouteSecurityState,
  WildlifeZoneState,
  WorldMemoryRecord,
  WorldSimulationHudSummary,
  WorldSimulationState,
  WorldTimePeriod,
} from './worldSimulationTypes';

// ============================================================================
// LEGENDS OF THE DEEP V24 — CENTRAL WORLD SIMULATION DIRECTOR
// ============================================================================
// Connects existing NPCs, 9 ports, trade markets, autonomous AI merchant ships,
// route security, weather/time cycles, world events, wildlife ecosystems, and
// local opportunities into one bounded, performance-disciplined living world.
// ============================================================================

export const WORLD_SIM_PORTS: readonly PortId[] = [
  'tortuga',
  'skull_island',
  'forgotten_fortress',
  'misty_island',
  'palm_haven',
  'whispering_cove',
  'crownfall',
  'ashen_frontier',
  'new_haven',
] as const;

/** Safe harbor approach/dock coordinates (open water just outside each island's pier) */
export const PORT_DOCK_COORDS: Record<PortId, { name: string; x: number; z: number; dockX: number; dockZ: number; region: string }> = {
  tortuga: { name: 'Tortuga Harbor', x: 0, z: 0, dockX: 16, dockZ: 56, region: 'core_archipelago' },
  skull_island: { name: 'Golden Cove (Skull Island)', x: 175, z: 135, dockX: 122, dockZ: 96, region: 'core_archipelago' },
  forgotten_fortress: { name: 'Ironwall Port (Forgotten Fortress)', x: -185, z: 145, dockX: -124, dockZ: 108, region: 'core_archipelago' },
  misty_island: { name: 'Veiled Sanctum (Misty Island)', x: 15, z: 275, dockX: 15, dockZ: 215, region: 'core_archipelago' },
  palm_haven: { name: 'Palm Haven', x: 410, z: 40, dockX: 356, dockZ: 74, region: 'shattered_archipelago' },
  whispering_cove: { name: 'Whispering Cove', x: 640, z: -110, dockX: 584, dockZ: -74, region: 'shattered_archipelago' },
  crownfall: { name: 'Crownfall Capital', x: -470, z: -85, dockX: -410, dockZ: -20, region: 'crownfall_coast' },
  ashen_frontier: { name: 'Ashen Caldera', x: -410, z: 455, dockX: -355, dockZ: 392, region: 'ashen_frontier' },
  new_haven: { name: 'New Haven', x: 85, z: 760, dockX: 85, dockZ: 692, region: 'far_meridian' },
};

const PORT_EXPORTS: Record<PortId, TradeGoodId> = {
  tortuga: 'rum',
  skull_island: 'wood',
  forgotten_fortress: 'metal',
  misty_island: 'ancient_artifacts',
  palm_haven: 'food',
  whispering_cove: 'exotic_goods',
  crownfall: 'weapons',
  ashen_frontier: 'metal',
  new_haven: 'cloth',
};

const PORT_IMPORTS: Record<PortId, TradeGoodId> = {
  tortuga: 'wood',
  skull_island: 'food',
  forgotten_fortress: 'food',
  misty_island: 'cloth',
  palm_haven: 'rum',
  whispering_cove: 'wood',
  crownfall: 'exotic_goods',
  ashen_frontier: 'food',
  new_haven: 'metal',
};

interface LivingNpcDefinition {
  id: NpcConfig['id'];
  name: string;
  role: NpcRoleId;
  portId: PortId;
  homeX: number;
  homeZ: number;
  shelterOffsetX: number;
  shelterOffsetZ: number;
  schedule: Record<WorldTimePeriod, Omit<NpcScheduleSlot, 'period'>>;
}

/**
 * Structured schedules for the Tortuga Living Harbor vertical slice (all 8 harbor NPCs)
 * plus key regional harbor anchors so distant ports also live and breathe.
 * Offsets are strictly bounded inside solid harbor terrain (Tortuga pier & market plaza).
 */
export const LIVING_NPC_DEFINITIONS: LivingNpcDefinition[] = [
  {
    id: 'harbor_master',
    name: 'Captain Vance',
    role: 'harbor_master',
    portId: 'tortuga',
    homeX: 4.5,
    homeZ: 14.5,
    shelterOffsetX: -1.5,
    shelterOffsetZ: -4.0,
    schedule: {
      morning: { activity: 'inspecting_cargo', offsetX: 1.5, offsetZ: 1.2, openForService: true, activityLabel: 'Logging dawn arrivals at the main pier' },
      daytime: { activity: 'harbor_tasks', offsetX: 0, offsetZ: 0, openForService: true, activityLabel: 'Directing harbor berths & voyage charters' },
      afternoon: { activity: 'walking', offsetX: -2.2, offsetZ: -1.0, openForService: true, activityLabel: 'Inspecting pier pilings & tide markers' },
      evening: { activity: 'talking', offsetX: -3.0, offsetZ: -4.5, openForService: true, activityLabel: 'Reviewing manifests near the lantern square' },
      night: { activity: 'guarding', offsetX: 0.5, offsetZ: -2.5, openForService: true, activityLabel: 'Keeping night watch over the harbor beacon' },
    },
  },
  {
    id: 'gold_merchant',
    name: 'Barnaby Goldtooth',
    role: 'merchant',
    portId: 'tortuga',
    homeX: -9.5,
    homeZ: 13.5,
    shelterOffsetX: -1.0,
    shelterOffsetZ: -3.5,
    schedule: {
      morning: { activity: 'working', offsetX: -0.8, offsetZ: -0.6, openForService: true, activityLabel: 'Unpacking assay scales & strongboxes' },
      daytime: { activity: 'trading', offsetX: 0, offsetZ: 0, openForService: true, activityLabel: 'Weighing plunder & trading gold coin' },
      afternoon: { activity: 'trading', offsetX: 1.4, offsetZ: -0.8, openForService: true, activityLabel: 'Haggling with returning sloop crews' },
      evening: { activity: 'talking', offsetX: -1.2, offsetZ: -6.0, openForService: true, activityLabel: 'Sharing market rumors near the tavern' },
      night: { activity: 'resting', offsetX: -0.5, offsetZ: -3.0, openForService: true, activityLabel: 'Guarding his locked vault by lantern light' },
    },
  },
  {
    id: 'shipwright',
    name: 'Maren Ironhull',
    role: 'dock_worker',
    portId: 'tortuga',
    homeX: 15.5,
    homeZ: 11.0,
    shelterOffsetX: -3.0,
    shelterOffsetZ: -2.5,
    schedule: {
      morning: { activity: 'working', offsetX: -1.0, offsetZ: 0.8, openForService: true, activityLabel: 'Checking oak timber stacks & pitch kettles' },
      daytime: { activity: 'working', offsetX: 0, offsetZ: 0, openForService: true, activityLabel: 'Refitting hulls & caulking ship seams' },
      afternoon: { activity: 'harbor_tasks', offsetX: -2.4, offsetZ: 1.0, openForService: true, activityLabel: 'Inspecting pier repairs & rigging lines' },
      evening: { activity: 'talking', offsetX: -3.5, offsetZ: -2.5, openForService: true, activityLabel: 'Comparing hull blueprints with dockhands' },
      night: { activity: 'resting', offsetX: -1.5, offsetZ: -2.0, openForService: true, activityLabel: 'Banking the shipyard forge for the night' },
    },
  },
  {
    id: 'map_trader',
    name: 'Cartographer Ezra',
    role: 'explorer',
    portId: 'tortuga',
    homeX: -14.5,
    homeZ: 5.5,
    shelterOffsetX: 2.0,
    shelterOffsetZ: -1.5,
    schedule: {
      morning: { activity: 'working', offsetX: 0.6, offsetZ: -0.4, openForService: true, activityLabel: 'Inking fresh reef soundings onto parchment' },
      daytime: { activity: 'trading', offsetX: 0, offsetZ: 0, openForService: true, activityLabel: 'Trading charted treasure maps & bearings' },
      afternoon: { activity: 'walking', offsetX: 2.8, offsetZ: 2.0, openForService: true, activityLabel: 'Surveying horizon bearings from the plaza' },
      evening: { activity: 'talking', offsetX: 2.2, offsetZ: -3.5, openForService: true, activityLabel: 'Debating star charts by tavern lantern' },
      night: { activity: 'standing', offsetX: 0.5, offsetZ: -1.0, openForService: true, activityLabel: 'Plotting celestial altitudes under the stars' },
    },
  },
  {
    id: 'mysterious_stranger',
    name: 'Vespera of the Deep',
    role: 'explorer',
    portId: 'tortuga',
    homeX: -3.5,
    homeZ: -4.5,
    shelterOffsetX: 0,
    shelterOffsetZ: 1.5,
    schedule: {
      morning: { activity: 'standing', offsetX: 1.2, offsetZ: 0.8, openForService: true, activityLabel: 'Watching low mist drift off the sea' },
      daytime: { activity: 'standing', offsetX: 0, offsetZ: 0, openForService: true, activityLabel: 'Studying sea-worn First Dynasty relics' },
      afternoon: { activity: 'walking', offsetX: 2.5, offsetZ: 2.2, openForService: true, activityLabel: 'Pacing the watch terrace above the docks' },
      evening: { activity: 'talking', offsetX: -1.5, offsetZ: 1.8, openForService: true, activityLabel: 'Listening to sailors tell tales of the deep' },
      night: { activity: 'standing', offsetX: 0, offsetZ: 0.5, openForService: true, activityLabel: 'Reading lunar tides over the dark harbor' },
    },
  },
  {
    id: 'tavern_recruiter',
    name: "Madge O'Malley",
    role: 'tavern_keeper',
    portId: 'tortuga',
    homeX: -11.5,
    homeZ: -2.0,
    shelterOffsetX: 0.5,
    shelterOffsetZ: 0.5,
    schedule: {
      morning: { activity: 'harbor_tasks', offsetX: 1.5, offsetZ: 1.8, openForService: true, activityLabel: 'Rolling fresh rum casks onto the porch' },
      daytime: { activity: 'working', offsetX: 0, offsetZ: 0, openForService: true, activityLabel: 'Matching able deckhands with captains' },
      afternoon: { activity: 'talking', offsetX: 1.8, offsetZ: 1.2, openForService: true, activityLabel: 'Greeting off-duty sailors by the tavern door' },
      evening: { activity: 'working', offsetX: -0.4, offsetZ: 0.6, openForService: true, activityLabel: 'Hosting a lively evening tavern crowd' },
      night: { activity: 'working', offsetX: 0, offsetZ: 0, openForService: true, activityLabel: 'Pouring late-watch grog & trading news' },
    },
  },
  {
    id: 'cargo_trader',
    name: 'Quartermaster Briggs',
    role: 'dock_worker',
    portId: 'tortuga',
    homeX: -4.5,
    homeZ: 11.5,
    shelterOffsetX: -1.0,
    shelterOffsetZ: -4.0,
    schedule: {
      morning: { activity: 'inspecting_cargo', offsetX: 1.8, offsetZ: 1.0, openForService: true, activityLabel: 'Tallying crates off the morning tide' },
      daytime: { activity: 'trading', offsetX: 0, offsetZ: 0, openForService: true, activityLabel: 'Running the Tortuga Cargo Exchange' },
      afternoon: { activity: 'inspecting_cargo', offsetX: -1.8, offsetZ: 0.8, openForService: true, activityLabel: 'Weighing spiced rum & pitch shipments' },
      evening: { activity: 'harbor_tasks', offsetX: 0.6, offsetZ: -2.5, openForService: true, activityLabel: 'Securing tarps over dockside cargo stacks' },
      night: { activity: 'resting', offsetX: -1.0, offsetZ: -3.5, openForService: true, activityLabel: 'Balancing the day’s trade ledger' },
    },
  },
  {
    id: 'faction_envoy',
    name: 'Envoy Corvus',
    role: 'guard',
    portId: 'tortuga',
    homeX: 11.5,
    homeZ: 4.5,
    shelterOffsetX: -2.0,
    shelterOffsetZ: -1.0,
    schedule: {
      morning: { activity: 'guarding', offsetX: -1.5, offsetZ: 2.0, openForService: true, activityLabel: 'Posting fresh bounty & security notices' },
      daytime: { activity: 'standing', offsetX: 0, offsetZ: 0, openForService: true, activityLabel: 'Hearing faction dispatches & admiralty writs' },
      afternoon: { activity: 'guarding', offsetX: -2.5, offsetZ: 3.5, openForService: true, activityLabel: 'Patrolling the eastern harbor watch lane' },
      evening: { activity: 'guarding', offsetX: -1.0, offsetZ: 1.5, openForService: true, activityLabel: 'Coordinating harbor militia patrols' },
      night: { activity: 'guarding', offsetX: 0.8, offsetZ: 2.5, openForService: true, activityLabel: 'Standing lantern patrol along the eastern quay' },
    },
  },
  // Regional Harbor Anchors (LOD 1/2 when player is in Tortuga, LOD 0 when visiting their island)
  {
    id: 'merchant_factor',
    name: 'Factor Linnea',
    role: 'merchant',
    portId: 'skull_island',
    homeX: 147,
    homeZ: 109,
    shelterOffsetX: -2,
    shelterOffsetZ: -2,
    schedule: {
      morning: { activity: 'inspecting_cargo', offsetX: 1.5, offsetZ: 1.0, openForService: true, activityLabel: 'Checking Golden Cove timber shipments' },
      daytime: { activity: 'trading', offsetX: 0, offsetZ: 0, openForService: true, activityLabel: 'Managing the Golden Cove Trading Post' },
      afternoon: { activity: 'trading', offsetX: -1.5, offsetZ: 1.2, openForService: true, activityLabel: 'Negotiating supply prices with captains' },
      evening: { activity: 'harbor_tasks', offsetX: -1.0, offsetZ: -1.5, openForService: true, activityLabel: 'Securing warehouse manifests for nightfall' },
      night: { activity: 'resting', offsetX: -1.5, offsetZ: -2.0, openForService: true, activityLabel: 'Tending oil lamps at the factor house' },
    },
  },
  {
    id: 'navy_quartermaster',
    name: 'Commodore Aldridge',
    role: 'guard',
    portId: 'forgotten_fortress',
    homeX: -158,
    homeZ: 115,
    shelterOffsetX: 2,
    shelterOffsetZ: -1,
    schedule: {
      morning: { activity: 'guarding', offsetX: 2.0, offsetZ: 0.5, openForService: true, activityLabel: 'Inspecting Ironwall cannon batteries' },
      daytime: { activity: 'guarding', offsetX: 0, offsetZ: 0, openForService: true, activityLabel: 'Directing Royal Navy patrol rotations' },
      afternoon: { activity: 'inspecting_cargo', offsetX: -1.5, offsetZ: 1.5, openForService: true, activityLabel: 'Auditing naval powder & iron stores' },
      evening: { activity: 'guarding', offsetX: 1.2, offsetZ: -1.0, openForService: true, activityLabel: 'Briefing dusk watch captains' },
      night: { activity: 'guarding', offsetX: 0.5, offsetZ: 0.5, openForService: true, activityLabel: 'Holding Ironwall night garrison watch' },
    },
  },
  {
    id: 'abyssal_archivist',
    name: 'Archivist Nyx',
    role: 'explorer',
    portId: 'misty_island',
    homeX: 15,
    homeZ: 244,
    shelterOffsetX: 0,
    shelterOffsetZ: 2,
    schedule: {
      morning: { activity: 'working', offsetX: 1.5, offsetZ: 0.5, openForService: true, activityLabel: 'Cataloging tidal anomalies in the mist' },
      daytime: { activity: 'trading', offsetX: 0, offsetZ: 0, openForService: true, activityLabel: 'Exchanging relics & chart lore at the sanctum' },
      afternoon: { activity: 'walking', offsetX: -1.8, offsetZ: 1.0, openForService: true, activityLabel: 'Measuring rune resonance along the shore' },
      evening: { activity: 'standing', offsetX: 0.5, offsetZ: -0.5, openForService: true, activityLabel: 'Lighting emerald sanctuary braziers' },
      night: { activity: 'working', offsetX: 0, offsetZ: 1.0, openForService: true, activityLabel: 'Transcribing star-tide inscriptions' },
    },
  },
  {
    id: 'palm_fisherman',
    name: 'Old Mateo',
    role: 'fisherman',
    portId: 'palm_haven',
    homeX: 410,
    homeZ: 70,
    shelterOffsetX: -3.5,
    shelterOffsetZ: -12.0,
    schedule: {
      morning: { activity: 'fishing', offsetX: 0, offsetZ: 1.8, openForService: true, activityLabel: 'Casting dawn nets off Palm Haven pier' },
      daytime: { activity: 'fishing', offsetX: 0.8, offsetZ: 1.0, openForService: true, activityLabel: 'Hauling reef snapper from the lagoon' },
      afternoon: { activity: 'harbor_tasks', offsetX: -1.5, offsetZ: -3.0, openForService: true, activityLabel: 'Mending seine nets along the timber quay' },
      evening: { activity: 'talking', offsetX: -3.0, offsetZ: -9.0, openForService: true, activityLabel: 'Swapping catch tales by the coral tavern' },
      night: { activity: 'resting', offsetX: -3.5, offsetZ: -11.0, openForService: true, activityLabel: 'Resting in the sheltered pier boathouse' },
    },
  },
  {
    id: 'palm_trader',
    name: 'Marisol Vega',
    role: 'merchant',
    portId: 'palm_haven',
    homeX: 400,
    homeZ: 51,
    shelterOffsetX: 1.0,
    shelterOffsetZ: -2.5,
    schedule: {
      morning: { activity: 'working', offsetX: 1.0, offsetZ: 1.0, openForService: true, activityLabel: 'Packing smoked reef fish for export' },
      daytime: { activity: 'trading', offsetX: 0, offsetZ: 0, openForService: true, activityLabel: 'Outfitting captains for the Shattered Isles' },
      afternoon: { activity: 'trading', offsetX: -1.2, offsetZ: 0.8, openForService: true, activityLabel: 'Trading timber & diving supplies' },
      evening: { activity: 'talking', offsetX: 1.5, offsetZ: -2.0, openForService: true, activityLabel: 'Settling accounts with local fishermen' },
      night: { activity: 'resting', offsetX: 0.5, offsetZ: -2.0, openForService: true, activityLabel: 'Securing the lagoon market stall' },
    },
  },
];

export const TIME_PERIOD_LABELS: Record<WorldTimePeriod, string> = {
  morning: 'Morning Watch (06:00–10:00)',
  daytime: 'High Day (10:00–14:00)',
  afternoon: 'Afternoon Tide (14:00–18:00)',
  evening: 'Evening Lanterns (18:00–21:00)',
  night: 'Night Watch (21:00–06:00)',
};

export const SETTLEMENT_CONDITION_LABELS: Record<SettlementCondition, string> = {
  prosperous: 'Prosperous',
  stable: 'Stable',
  shortage: 'Supply Shortage',
  military_alert: 'Military Alert',
  damaged: 'Harbor Repairs Needed',
  festival: 'Harbor Festival',
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function getWorldTimePeriod(timeOfDay: number): WorldTimePeriod {
  const h = ((Number.isFinite(timeOfDay) ? timeOfDay : 10) % 24 + 24) % 24;
  if (h >= 6 && h < 10) return 'morning';
  if (h >= 10 && h < 14) return 'daytime';
  if (h >= 14 && h < 18) return 'afternoon';
  if (h >= 18 && h < 21) return 'evening';
  return 'night';
}

export function computeSimulationLod(
  playerX: number,
  playerZ: number,
  targetX: number,
  targetZ: number,
  playerRegionId?: string,
  targetRegionId?: string,
): SimulationLod {
  const dist = Math.hypot(playerX - targetX, playerZ - targetZ);
  if (dist <= 95) return 0;
  if (dist <= 320) return 1;
  if (playerRegionId && targetRegionId && playerRegionId === targetRegionId) return 2;
  return 3;
}

function createInitialSettlements(): Record<PortId, SettlementState> {
  return {
    tortuga: {
      portId: 'tortuga',
      portName: PORT_DOCK_COORDS.tortuga.name,
      condition: 'damaged',
      prosperity: 66,
      security: 68,
      foodSupply: 72,
      materialSupply: 46,
      tradingActivity: 76,
      populationActivity: 80,
      merchantAvailability: 84,
      factionInfluence: 74,
      shortageGoodId: null,
      activeEventNote: 'Recent squall loosened outer pier pilings — Shipwright Maren seeks oak planks for harbor repair.',
      repairedCount: 0,
      deliveriesReceived: 0,
      lastUpdatedDay: 1,
    },
    skull_island: {
      portId: 'skull_island',
      portName: PORT_DOCK_COORDS.skull_island.name,
      condition: 'shortage',
      prosperity: 54,
      security: 52,
      foodSupply: 26,
      materialSupply: 78,
      tradingActivity: 68,
      populationActivity: 62,
      merchantAvailability: 72,
      factionInfluence: 64,
      shortageGoodId: 'food',
      activeEventNote: 'Provisions running low at Golden Cove Post; food & supplies command elevated prices until resupplied.',
      repairedCount: 0,
      deliveriesReceived: 0,
      lastUpdatedDay: 1,
    },
    forgotten_fortress: {
      portId: 'forgotten_fortress',
      portName: PORT_DOCK_COORDS.forgotten_fortress.name,
      condition: 'military_alert',
      prosperity: 60,
      security: 78,
      foodSupply: 64,
      materialSupply: 74,
      tradingActivity: 58,
      populationActivity: 64,
      merchantAvailability: 66,
      factionInfluence: 82,
      shortageGoodId: null,
      activeEventNote: 'Ironwall Garrison on heightened patrol against western raider squadrons.',
      repairedCount: 0,
      deliveriesReceived: 0,
      lastUpdatedDay: 1,
    },
    misty_island: {
      portId: 'misty_island',
      portName: PORT_DOCK_COORDS.misty_island.name,
      condition: 'stable',
      prosperity: 58,
      security: 62,
      foodSupply: 56,
      materialSupply: 58,
      tradingActivity: 52,
      populationActivity: 48,
      merchantAvailability: 60,
      factionInfluence: 76,
      shortageGoodId: null,
      activeEventNote: 'Veiled Sanctum fog steady; relic brokers exchanging charts and sailcloth.',
      repairedCount: 0,
      deliveriesReceived: 0,
      lastUpdatedDay: 1,
    },
    palm_haven: {
      portId: 'palm_haven',
      portName: PORT_DOCK_COORDS.palm_haven.name,
      condition: 'prosperous',
      prosperity: 82,
      security: 76,
      foodSupply: 90,
      materialSupply: 72,
      tradingActivity: 78,
      populationActivity: 76,
      merchantAvailability: 84,
      factionInfluence: 70,
      shortageGoodId: null,
      activeEventNote: 'Rich lagoon fish hauls feeding eastern archipelago trade lanes.',
      repairedCount: 0,
      deliveriesReceived: 0,
      lastUpdatedDay: 1,
    },
    whispering_cove: {
      portId: 'whispering_cove',
      portName: PORT_DOCK_COORDS.whispering_cove.name,
      condition: 'stable',
      prosperity: 52,
      security: 48,
      foodSupply: 58,
      materialSupply: 50,
      tradingActivity: 56,
      populationActivity: 46,
      merchantAvailability: 58,
      factionInfluence: 55,
      shortageGoodId: null,
      activeEventNote: 'Salvagers trading exotic wreckage finds beneath drifting cove fog.',
      repairedCount: 0,
      deliveriesReceived: 0,
      lastUpdatedDay: 1,
    },
    crownfall: {
      portId: 'crownfall',
      portName: PORT_DOCK_COORDS.crownfall.name,
      condition: 'prosperous',
      prosperity: 86,
      security: 88,
      foodSupply: 82,
      materialSupply: 84,
      tradingActivity: 88,
      populationActivity: 86,
      merchantAvailability: 92,
      factionInfluence: 90,
      shortageGoodId: null,
      activeEventNote: 'Crownfall Grand Market humming with convoys from the western sea lanes.',
      repairedCount: 0,
      deliveriesReceived: 0,
      lastUpdatedDay: 1,
    },
    ashen_frontier: {
      portId: 'ashen_frontier',
      portName: PORT_DOCK_COORDS.ashen_frontier.name,
      condition: 'stable',
      prosperity: 56,
      security: 54,
      foodSupply: 46,
      materialSupply: 86,
      tradingActivity: 60,
      populationActivity: 50,
      merchantAvailability: 62,
      factionInfluence: 60,
      shortageGoodId: null,
      activeEventNote: 'Obsidian prospectors smelting volcanic iron for passing barques.',
      repairedCount: 0,
      deliveriesReceived: 0,
      lastUpdatedDay: 1,
    },
    new_haven: {
      portId: 'new_haven',
      portName: PORT_DOCK_COORDS.new_haven.name,
      condition: 'stable',
      prosperity: 68,
      security: 72,
      foodSupply: 66,
      materialSupply: 68,
      tradingActivity: 70,
      populationActivity: 66,
      merchantAvailability: 74,
      factionInfluence: 72,
      shortageGoodId: null,
      activeEventNote: 'Far Meridian guild docks provisioning northern expedition hulls.',
      repairedCount: 0,
      deliveriesReceived: 0,
      lastUpdatedDay: 1,
    },
  };
}

function createInitialRoutes(): TradeRouteSecurityState[] {
  return [
    {
      routeId: 'route_core_golden',
      label: 'Tortuga ↔ Golden Cove Lane',
      fromPortId: 'tortuga',
      toPortId: 'skull_island',
      security: 62,
      pirateThreat: 38,
      status: 'contested',
      securedUntilDay: 0,
      raidsRepelled: 0,
    },
    {
      routeId: 'route_coral_passage',
      label: 'Palm Haven ↔ Tortuga Fish Route',
      fromPortId: 'palm_haven',
      toPortId: 'tortuga',
      security: 76,
      pirateThreat: 24,
      status: 'safe',
      securedUntilDay: 0,
      raidsRepelled: 0,
    },
    {
      routeId: 'route_iron_convoy',
      label: 'Crownfall ↔ Ironwall Supply Line',
      fromPortId: 'crownfall',
      toPortId: 'forgotten_fortress',
      security: 74,
      pirateThreat: 26,
      status: 'safe',
      securedUntilDay: 0,
      raidsRepelled: 0,
    },
    {
      routeId: 'route_meridian_run',
      label: 'Crownfall ↔ New Haven Northern Run',
      fromPortId: 'crownfall',
      toPortId: 'new_haven',
      security: 64,
      pirateThreat: 36,
      status: 'contested',
      securedUntilDay: 0,
      raidsRepelled: 0,
    },
    {
      routeId: 'route_ember_track',
      label: 'Ashen Caldera ↔ Whispering Cove Track',
      fromPortId: 'ashen_frontier',
      toPortId: 'whispering_cove',
      security: 46,
      pirateThreat: 54,
      status: 'disrupted',
      securedUntilDay: 0,
      raidsRepelled: 0,
    },
  ];
}

function computeVesselPosition(
  originPortId: PortId,
  destinationPortId: PortId,
  progress: number,
): { x: number; z: number; heading: number } {
  const a = PORT_DOCK_COORDS[originPortId];
  const b = PORT_DOCK_COORDS[destinationPortId];
  const t = clamp(progress, 0, 1);
  // Subtle curved sea lane arc so ships steer cleanly clear of island centers
  const midX = (a.dockX + b.dockX) * 0.5;
  const midZ = (a.dockZ + b.dockZ) * 0.5;
  const dx = b.dockX - a.dockX;
  const dz = b.dockZ - a.dockZ;
  const len = Math.max(1, Math.hypot(dx, dz));
  const bend = Math.min(44, len * 0.14);
  const ctrlX = midX - (dz / len) * bend;
  const ctrlZ = midZ + (dx / len) * bend;

  const inv = 1 - t;
  const x = inv * inv * a.dockX + 2 * inv * t * ctrlX + t * t * b.dockX;
  const z = inv * inv * a.dockZ + 2 * inv * t * ctrlZ + t * t * b.dockZ;

  const tx = 2 * inv * (ctrlX - a.dockX) + 2 * t * (b.dockX - ctrlX);
  const tz = 2 * inv * (ctrlZ - a.dockZ) + 2 * t * (b.dockZ - ctrlZ);
  const heading = Math.atan2(tx, tz);
  return { x, z, heading };
}

function createInitialVessels(): MerchantVesselRouteState[] {
  const specs: Array<{
    id: string;
    name: string;
    vesselType: MerchantVesselRouteState['vesselType'];
    routeId: string;
    originPortId: PortId;
    destinationPortId: PortId;
    cargoGoodId: TradeGoodId;
    cargoQty: number;
    progress: number;
  }> = [
    {
      id: 'vessel_golden_nautilus',
      name: 'The Golden Nautilus',
      vesselType: 'merchant_sloop',
      routeId: 'route_core_golden',
      originPortId: 'tortuga',
      destinationPortId: 'skull_island',
      cargoGoodId: 'food',
      cargoQty: 6,
      progress: 0.35,
    },
    {
      id: 'vessel_coral_wind',
      name: 'The Coral Wind',
      vesselType: 'supply_barque',
      routeId: 'route_coral_passage',
      originPortId: 'palm_haven',
      destinationPortId: 'tortuga',
      cargoGoodId: 'food',
      cargoQty: 8,
      progress: 0.55,
    },
    {
      id: 'vessel_crown_courier',
      name: 'HMS Crown Courier',
      vesselType: 'royal_courier',
      routeId: 'route_iron_convoy',
      originPortId: 'crownfall',
      destinationPortId: 'forgotten_fortress',
      cargoGoodId: 'weapons',
      cargoQty: 5,
      progress: 0.25,
    },
    {
      id: 'vessel_meridian_star',
      name: 'The Meridian Star',
      vesselType: 'cargo_brigantine',
      routeId: 'route_meridian_run',
      originPortId: 'crownfall',
      destinationPortId: 'new_haven',
      cargoGoodId: 'metal',
      cargoQty: 7,
      progress: 0.65,
    },
    {
      id: 'vessel_ember_barque',
      name: 'The Ember Barque',
      vesselType: 'supply_barque',
      routeId: 'route_ember_track',
      originPortId: 'ashen_frontier',
      destinationPortId: 'whispering_cove',
      cargoGoodId: 'metal',
      cargoQty: 6,
      progress: 0.42,
    },
  ];

  return specs.map((s) => {
    const pos = computeVesselPosition(s.originPortId, s.destinationPortId, s.progress);
    return {
      ...s,
      isAiAutonomous: true,
      hullPct: 100,
      status: 'sailing',
      x: pos.x,
      z: pos.z,
      heading: pos.heading,
      lod: s.id === 'vessel_golden_nautilus' ? 1 : 2,
      deliveriesCompleted: 0,
      disruptionCooldownSec: 0,
      statusNote: `Autonomous AI merchant sailing ${PORT_DOCK_COORDS[s.originPortId].name} → ${PORT_DOCK_COORDS[s.destinationPortId].name}`,
    };
  });
}

function createInitialWildlifeZones(): WildlifeZoneState[] {
  return [
    {
      zoneId: 'wildlife_coastal_harbor',
      name: 'Tortuga & Archipelago Shorelines',
      biome: 'coastal',
      species: ['Harbor Seagulls', 'Coral Sand Crabs', 'Tidepool Terns'],
      activityState: 'feeding',
      ecosystemHealth: 86,
      observedByPlayer: false,
      behaviorNote: 'Seabirds wheel over harbor piers and shipwrecks; sand crabs scatter when sailors step close.',
    },
    {
      zoneId: 'wildlife_shallow_reefs',
      name: 'Lagoon & Reef Shallows',
      biome: 'shallow',
      species: ['Silver Flying Fish', 'Lagoon Snapper', 'Reef Rays'],
      activityState: 'schooling',
      ecosystemHealth: 84,
      observedByPlayer: false,
      behaviorNote: 'Silver fish leap along warm sunlit reefs and dart aside when hulls pass overhead.',
    },
    {
      zoneId: 'wildlife_open_ocean',
      name: 'Central Trade Lanes & Open Sea',
      biome: 'open_ocean',
      species: ['Pelagic Albatross', 'Bluefin Pods', 'Storm Petrels'],
      activityState: 'migrating',
      ecosystemHealth: 80,
      observedByPlayer: false,
      behaviorNote: 'Albatrosses ride trade winds ahead of merchant sails; storm petrels gather before squalls.',
    },
    {
      zoneId: 'wildlife_deep_abyss',
      name: 'Sunken Kingdom & Abyssal Trench',
      biome: 'deep_ocean',
      species: ['Luminous Jellies', 'Reef Sharks', 'Deep Trench Eels'],
      activityState: 'territorial',
      ecosystemHealth: 78,
      observedByPlayer: false,
      behaviorNote: 'Bioluminescent shoals drift above sunken temples while reef predators patrol trench rims.',
    },
  ];
}

function createInitialOpportunities(worldDay: number): LocalOpportunityDef[] {
  return [
    {
      id: 'opp_tortuga_pier_repair',
      portId: 'tortuga',
      issuerNpcId: 'shipwright',
      issuerName: 'Maren Ironhull',
      kind: 'harbor_repair',
      title: 'Reinforce Tortuga Outer Pier',
      description: 'Recent swells cracked two mooring pilings at Tortuga Harbor. Supply oak planks to help Maren repair the quay and restore full harbor prosperity.',
      objectiveText: 'Deliver 4 Oak Planks to Tortuga Harbor Shipyard',
      requiredPlanks: 4,
      targetCount: 4,
      progress: 0,
      accepted: false,
      completed: false,
      claimed: false,
      rewardGold: 95,
      rewardXp: 85,
      expiresDay: worldDay + 12,
      impactSummary: '+14 Tortuga Prosperity · +18 Material Supply · Harbor Condition restored',
    },
    {
      id: 'opp_skull_food_relief',
      portId: 'skull_island',
      issuerNpcId: 'merchant_factor',
      issuerName: 'Factor Linnea',
      kind: 'supply_delivery',
      title: 'Relieve Golden Cove Food Shortage',
      description: 'Golden Cove Post on Skull Island is running dangerously low on food stores. Sell Provisions (Food) at Golden Cove Post to stabilize the settlement.',
      objectiveText: 'Sell 3 Food crates at Golden Cove Post (Skull Island)',
      requiredGoodId: 'food',
      targetCount: 3,
      progress: 0,
      accepted: false,
      completed: false,
      claimed: false,
      rewardGold: 135,
      rewardXp: 110,
      expiresDay: worldDay + 10,
      impactSummary: '+22 Skull Island Food Supply · Relieves Settlement Shortage',
    },
    {
      id: 'opp_core_route_patrol',
      portId: 'tortuga',
      issuerNpcId: 'faction_envoy',
      issuerName: 'Envoy Corvus',
      kind: 'route_escort',
      title: 'Secure the Tortuga–Golden Cove Lane',
      description: 'Raider sloops have been stalking merchant traffic between Tortuga and Skull Island. Sink or board 1 hostile warship to improve lane security.',
      objectiveText: 'Sink or board 1 hostile warship along the sea lanes',
      targetRouteId: 'route_core_golden',
      targetCount: 1,
      progress: 0,
      accepted: false,
      completed: false,
      claimed: false,
      rewardGold: 150,
      rewardXp: 120,
      expiresDay: worldDay + 10,
      impactSummary: '+18 Trade Route Security · Lower merchant raid disruption risk',
    },
  ];
}

function buildInitialNpcs(
  period: WorldTimePeriod,
  weather: WeatherKind,
  settlements: Record<PortId, SettlementState>,
): Record<string, LivingNpcRuntimeState> {
  const npcs: Record<string, LivingNpcRuntimeState> = {};
  for (const def of LIVING_NPC_DEFINITIONS) {
    const slot = def.schedule[period];
    const portState = settlements[def.portId];
    const storm = weather === 'storm';
    const sheltered = storm && (def.role === 'fisherman' || def.role === 'merchant' || def.role === 'dock_worker');
    const ox = sheltered ? def.shelterOffsetX : slot.offsetX;
    const oz = sheltered ? def.shelterOffsetZ : slot.offsetZ;
    npcs[def.id] = {
      id: def.id,
      name: def.name,
      role: def.role,
      portId: def.portId,
      homeX: def.homeX,
      homeZ: def.homeZ,
      targetX: def.homeX + ox,
      targetZ: def.homeZ + oz,
      activity: sheltered ? 'resting' : slot.activity,
      activityLabel: sheltered ? 'Sheltering from storm squalls' : slot.activityLabel,
      openForService: slot.openForService,
      shelteredForStorm: sheltered,
      contextualLine: buildNpcContextualLine(def, period, weather, portState),
      lod: def.portId === 'tortuga' ? 0 : 2,
    };
  }
  return npcs;
}

export function buildNpcContextualLine(
  def: Pick<LivingNpcDefinition, 'role' | 'name'>,
  period: WorldTimePeriod,
  weather: WeatherKind,
  settlement: SettlementState,
): string {
  if (weather === 'storm') {
    if (def.role === 'fisherman') return 'No sane angler stays on the outer planks in a gale — waiting out the squall under shelter.';
    if (def.role === 'guard') return 'Keep your lantern high, Captain. Raiders love using storm squalls for cover.';
    return 'Squalls are delaying merchant sails across the archipelago — lash your cargo tight.';
  }
  if (settlement.condition === 'festival') {
    return `${settlement.portName} is alive with festival lanterns! Trade is brisk and every tavern mug is full.`;
  }
  if (settlement.condition === 'shortage' && settlement.shortageGoodId) {
    return `${settlement.portName} is short on ${settlement.shortageGoodId.replace('_', ' ')} — captains bringing fresh crates will earn top gold.`;
  }
  if (settlement.condition === 'military_alert') {
    return `Harbor watches are doubled across ${settlement.portName}. Keep a sharp eye on the sea lanes.`;
  }
  if (settlement.condition === 'damaged') {
    return 'Outer pier pilings took a beating in the last blow — fresh oak planks would put the harbor right back at full strength.';
  }
  if (period === 'morning') return 'Morning tide is clear and the harbor ledgers are freshly opened.';
  if (period === 'evening') return 'Lanterns are coming up along the quay; sailors are gathering at the tavern.';
  if (period === 'night') return 'Quiet night watch over the harbor — only the beacon and night sentries stir.';
  return `${settlement.portName} is steady and active along the docks today.`;
}

export function createInitialWorldSimulationState(): WorldSimulationState {
  const settlements = createInitialSettlements();
  const period: WorldTimePeriod = 'daytime';
  const weather: WeatherKind = 'clear';
  return {
    schemaVersion: 1,
    lastSimTimestamp: Date.now(),
    lastWorldDay: 1,
    timePeriod: period,
    lastWeather: weather,
    simulationTicks: 0,
    settlements,
    vessels: createInitialVessels(),
    routes: createInitialRoutes(),
    npcs: buildInitialNpcs(period, weather, settlements),
    wildlifeZones: createInitialWildlifeZones(),
    opportunities: createInitialOpportunities(1),
    worldMemory: [
      {
        id: 'mem_init_living_world',
        day: 1,
        portId: 'tortuga',
        kind: 'world_event',
        summary: 'Tortuga Harbor pier pilings await repair while Golden Cove Post reports a provisions shortage.',
      },
    ],
    observedWildlifeSpecies: [],
    totalDeliveriesCompleted: 0,
    totalOpportunitiesCompleted: 0,
    offlineCatchUpTicksApplied: 0,
  };
}

/**
 * Backward-compatible V1–V23 save sanitizer for V24 World Simulation state.
 * Guarantees every settlement, vessel, route, NPC, wildlife zone, and opportunity is strictly bounded.
 */
export function sanitizeWorldSimulationState(raw: unknown): WorldSimulationState {
  const base = createInitialWorldSimulationState();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<WorldSimulationState>;

  const settlements = { ...base.settlements };
  if (r.settlements && typeof r.settlements === 'object') {
    for (const portId of WORLD_SIM_PORTS) {
      const rs = (r.settlements as Record<string, Partial<SettlementState>>)[portId];
      if (!rs) continue;
      const b = base.settlements[portId];
      const cond: SettlementCondition =
        rs.condition && rs.condition in SETTLEMENT_CONDITION_LABELS ? rs.condition : b.condition;
      settlements[portId] = {
        ...b,
        condition: cond,
        prosperity: clamp(Number.isFinite(rs.prosperity) ? Math.round(rs.prosperity!) : b.prosperity, 10, 100),
        security: clamp(Number.isFinite(rs.security) ? Math.round(rs.security!) : b.security, 10, 100),
        foodSupply: clamp(Number.isFinite(rs.foodSupply) ? Math.round(rs.foodSupply!) : b.foodSupply, 5, 100),
        materialSupply: clamp(Number.isFinite(rs.materialSupply) ? Math.round(rs.materialSupply!) : b.materialSupply, 5, 100),
        tradingActivity: clamp(Number.isFinite(rs.tradingActivity) ? Math.round(rs.tradingActivity!) : b.tradingActivity, 10, 100),
        populationActivity: clamp(Number.isFinite(rs.populationActivity) ? Math.round(rs.populationActivity!) : b.populationActivity, 10, 100),
        merchantAvailability: clamp(Number.isFinite(rs.merchantAvailability) ? Math.round(rs.merchantAvailability!) : b.merchantAvailability, 15, 100),
        factionInfluence: clamp(Number.isFinite(rs.factionInfluence) ? Math.round(rs.factionInfluence!) : b.factionInfluence, 10, 100),
        shortageGoodId: typeof rs.shortageGoodId === 'string' ? (rs.shortageGoodId as TradeGoodId) : null,
        activeEventNote: typeof rs.activeEventNote === 'string' && rs.activeEventNote.trim() ? rs.activeEventNote : b.activeEventNote,
        repairedCount: Math.max(0, Math.floor(Number.isFinite(rs.repairedCount) ? rs.repairedCount! : 0)),
        deliveriesReceived: Math.max(0, Math.floor(Number.isFinite(rs.deliveriesReceived) ? rs.deliveriesReceived! : 0)),
        lastUpdatedDay: Math.max(1, Math.floor(Number.isFinite(rs.lastUpdatedDay) ? rs.lastUpdatedDay! : 1)),
      };
    }
  }

  const routes = base.routes.map((bRoute) => {
    const found = Array.isArray(r.routes) ? r.routes.find((x) => x && x.routeId === bRoute.routeId) : undefined;
    if (!found) return bRoute;
    const sec = clamp(Number.isFinite(found.security) ? Math.round(found.security) : bRoute.security, 10, 100);
    const threat = clamp(100 - sec, 0, 90);
    return {
      ...bRoute,
      security: sec,
      pirateThreat: threat,
      status: sec >= 70 ? 'safe' : sec >= 48 ? 'contested' : 'disrupted',
      securedUntilDay: Math.max(0, Math.floor(Number.isFinite(found.securedUntilDay) ? found.securedUntilDay : 0)),
      raidsRepelled: Math.max(0, Math.floor(Number.isFinite(found.raidsRepelled) ? found.raidsRepelled : 0)),
    } as TradeRouteSecurityState;
  });

  const vessels = base.vessels.map((bVessel) => {
    const found = Array.isArray(r.vessels) ? r.vessels.find((x) => x && x.id === bVessel.id) : undefined;
    if (!found) return bVessel;
    const originPortId = WORLD_SIM_PORTS.includes(found.originPortId) ? found.originPortId : bVessel.originPortId;
    const destinationPortId = WORLD_SIM_PORTS.includes(found.destinationPortId)
      ? found.destinationPortId
      : bVessel.destinationPortId;
    const progress = clamp(Number.isFinite(found.progress) ? found.progress : bVessel.progress, 0, 1);
    const pos = computeVesselPosition(originPortId, destinationPortId, progress);
    return {
      ...bVessel,
      originPortId,
      destinationPortId,
      cargoGoodId: typeof found.cargoGoodId === 'string' ? (found.cargoGoodId as TradeGoodId) : bVessel.cargoGoodId,
      cargoQty: clamp(Math.floor(Number.isFinite(found.cargoQty) ? found.cargoQty : bVessel.cargoQty), 1, 14),
      hullPct: clamp(Math.round(Number.isFinite(found.hullPct) ? found.hullPct : 100), 25, 100),
      status: found.status ?? 'sailing',
      progress,
      x: pos.x,
      z: pos.z,
      heading: pos.heading,
      deliveriesCompleted: Math.max(0, Math.floor(Number.isFinite(found.deliveriesCompleted) ? found.deliveriesCompleted : 0)),
      disruptionCooldownSec: Math.max(0, Math.floor(Number.isFinite(found.disruptionCooldownSec) ? found.disruptionCooldownSec : 0)),
      statusNote: typeof found.statusNote === 'string' ? found.statusNote : bVessel.statusNote,
    };
  });

  const wildlifeZones = base.wildlifeZones.map((bz) => {
    const found = Array.isArray(r.wildlifeZones) ? r.wildlifeZones.find((x) => x && x.zoneId === bz.zoneId) : undefined;
    if (!found) return bz;
    return {
      ...bz,
      activityState: found.activityState ?? bz.activityState,
      ecosystemHealth: clamp(Number.isFinite(found.ecosystemHealth) ? Math.round(found.ecosystemHealth) : bz.ecosystemHealth, 35, 100),
      observedByPlayer: Boolean(found.observedByPlayer),
      behaviorNote: typeof found.behaviorNote === 'string' ? found.behaviorNote : bz.behaviorNote,
    };
  });

  const seenOppIds = new Set<string>();
  const opportunities: LocalOpportunityDef[] = Array.isArray(r.opportunities)
    ? r.opportunities
        .filter((o): o is LocalOpportunityDef => Boolean(o && typeof o.id === 'string' && !seenOppIds.has(o.id)))
        .slice(0, 6)
        .map((o) => {
          seenOppIds.add(o.id);
          return {
            ...o,
            portId: WORLD_SIM_PORTS.includes(o.portId) ? o.portId : 'tortuga',
            targetCount: Math.max(1, Math.floor(Number.isFinite(o.targetCount) ? o.targetCount : 1)),
            progress: Math.max(0, Math.floor(Number.isFinite(o.progress) ? o.progress : 0)),
            accepted: Boolean(o.accepted),
            completed: Boolean(o.completed),
            claimed: Boolean(o.claimed),
            rewardGold: clamp(Math.floor(Number.isFinite(o.rewardGold) ? o.rewardGold : 80), 0, 500),
            rewardXp: clamp(Math.floor(Number.isFinite(o.rewardXp) ? o.rewardXp : 70), 0, 500),
            expiresDay: Math.max(1, Math.floor(Number.isFinite(o.expiresDay) ? o.expiresDay : 10)),
          };
        })
    : base.opportunities;

  const worldMemory: WorldMemoryRecord[] = Array.isArray(r.worldMemory)
    ? r.worldMemory
        .filter((m): m is WorldMemoryRecord => Boolean(m && typeof m.id === 'string' && typeof m.summary === 'string'))
        .slice(0, 24)
    : base.worldMemory;

  const period: WorldTimePeriod = r.timePeriod && r.timePeriod in TIME_PERIOD_LABELS ? r.timePeriod : base.timePeriod;
  const weather: WeatherKind = r.lastWeather ?? 'clear';

  return {
    schemaVersion: 1,
    lastSimTimestamp: Number.isFinite(r.lastSimTimestamp) ? r.lastSimTimestamp! : Date.now(),
    lastWorldDay: Math.max(1, Math.floor(Number.isFinite(r.lastWorldDay) ? r.lastWorldDay! : 1)),
    timePeriod: period,
    lastWeather: weather,
    simulationTicks: Math.max(0, Math.floor(Number.isFinite(r.simulationTicks) ? r.simulationTicks! : 0)),
    settlements,
    vessels,
    routes,
    npcs: buildInitialNpcs(period, weather, settlements),
    wildlifeZones,
    opportunities: opportunities.length > 0 ? opportunities : base.opportunities,
    worldMemory,
    observedWildlifeSpecies: Array.isArray(r.observedWildlifeSpecies)
      ? Array.from(new Set(r.observedWildlifeSpecies.filter((s): s is string => typeof s === 'string'))).slice(0, 32)
      : [],
    totalDeliveriesCompleted: Math.max(0, Math.floor(Number.isFinite(r.totalDeliveriesCompleted) ? r.totalDeliveriesCompleted! : 0)),
    totalOpportunitiesCompleted: Math.max(0, Math.floor(Number.isFinite(r.totalOpportunitiesCompleted) ? r.totalOpportunitiesCompleted! : 0)),
    offlineCatchUpTicksApplied: Math.max(0, Math.floor(Number.isFinite(r.offlineCatchUpTicksApplied) ? r.offlineCatchUpTicksApplied! : 0)),
  };
}

/**
 * Bounded offline catch-up:
 * When loading a saved game after real-world absence, caps catch-up strictly to at most
 * 2 mild abstract supply-chain steps so markets gently normalize without punishing the player.
 */
export function applyBoundedOfflineCatchUp(
  worldSim: WorldSimulationState,
  savedAtMs: number,
  nowMs: number = Date.now(),
): number {
  const elapsedSec = Math.max(0, (nowMs - savedAtMs) / 1000);
  if (elapsedSec < 300) {
    worldSim.lastSimTimestamp = nowMs;
    return 0;
  }
  const catchUpTicks = Math.min(2, Math.floor(elapsedSec / 600));
  if (catchUpTicks <= 0) {
    worldSim.lastSimTimestamp = nowMs;
    return 0;
  }

  for (let i = 0; i < catchUpTicks; i++) {
    // Advance autonomous vessels mildly without destroying player progress or causing runaway inflation
    for (const v of worldSim.vessels) {
      v.progress = (v.progress + 0.22) % 1;
      const pos = computeVesselPosition(v.originPortId, v.destinationPortId, v.progress);
      v.x = pos.x;
      v.z = pos.z;
      v.heading = pos.heading;
      if (v.status === 'delayed_weather' || v.status === 'under_attack') {
        v.status = 'sailing';
      }
    }
    // Gently pull extreme settlement supplies toward healthy middle ground (never destroys settlements)
    for (const portId of WORLD_SIM_PORTS) {
      const s = worldSim.settlements[portId];
      if (s.condition !== 'shortage' && s.foodSupply < 60) {
        s.foodSupply = clamp(s.foodSupply + 3, 5, 100);
      }
      if (s.condition !== 'damaged' && s.materialSupply < 60) {
        s.materialSupply = clamp(s.materialSupply + 3, 5, 100);
      }
    }
  }

  worldSim.offlineCatchUpTicksApplied += catchUpTicks;
  worldSim.lastSimTimestamp = nowMs;
  return catchUpTicks;
}

function recordWorldMemory(
  worldSim: WorldSimulationState,
  entry: Omit<WorldMemoryRecord, 'id'>,
): void {
  const id = `mem_${entry.day}_${entry.kind}_${worldSim.worldMemory.length + 1}`;
  worldSim.worldMemory.unshift({ id, ...entry });
  if (worldSim.worldMemory.length > 20) {
    worldSim.worldMemory.length = 20;
  }
}

function refreshSettlementCondition(
  s: SettlementState,
  festivalActive: boolean,
  militaryWarActive: boolean,
): void {
  if (festivalActive) {
    s.condition = 'festival';
    s.activeEventNote = `Harbor festival in full swing across ${s.portName}! Trade stalls and taverns are bustling.`;
    return;
  }
  if (s.portId === 'tortuga' && s.repairedCount === 0 && s.materialSupply < 55) {
    s.condition = 'damaged';
    s.activeEventNote = 'Outer pier pilings still await repair planks from Maren Ironhull’s shipyard request.';
    return;
  }
  if (s.foodSupply <= 34 || s.materialSupply <= 30) {
    s.condition = 'shortage';
    s.shortageGoodId = s.foodSupply <= 34 ? 'food' : 'wood';
    s.activeEventNote = `${s.portName} faces a ${s.shortageGoodId} shortage — inbound cargo deliveries earn strong margins.`;
    return;
  }
  s.shortageGoodId = null;
  if (militaryWarActive || s.security <= 42) {
    s.condition = 'military_alert';
    s.activeEventNote = `${s.portName} harbor militia and naval patrols are on alert against nearby raiders.`;
    return;
  }
  if (s.prosperity >= 76 && s.foodSupply >= 65 && s.materialSupply >= 62) {
    s.condition = 'prosperous';
    s.activeEventNote = `${s.portName} is thriving with strong supplies, busy piers, and healthy merchant stock.`;
    return;
  }
  s.condition = 'stable';
  s.activeEventNote = `${s.portName} harbor trade and daily routines are operating steadily.`;
}

function applyAutonomousCargoArrival(
  progression: ProgressionState,
  vessel: MerchantVesselRouteState,
  worldDay: number,
): void {
  const dest = vessel.destinationPortId;
  const settlement = progression.worldSim.settlements[dest];
  const market = progression.society.portMarkets[dest];

  // Bounded stock update on real port markets (never negative, strictly clamped to <= 36)
  if (market) {
    const cur = Math.max(0, market.stock[vessel.cargoGoodId] ?? 0);
    const maxCap = 36;
    const delivered = clamp(vessel.cargoQty, 1, 10);
    market.stock[vessel.cargoGoodId] = clamp(cur + delivered, 0, maxCap);
    // Reduce scarcity pressure mildly on delivery
    const prevP = market.recentPressure[vessel.cargoGoodId] ?? 0;
    market.recentPressure[vessel.cargoGoodId] = clamp(prevP - 0.04, -0.22, 0.22);
  }

  if (settlement) {
    if (vessel.cargoGoodId === 'food') {
      settlement.foodSupply = clamp(settlement.foodSupply + 9, 5, 100);
    } else if (vessel.cargoGoodId === 'wood' || vessel.cargoGoodId === 'metal' || vessel.cargoGoodId === 'cloth') {
      settlement.materialSupply = clamp(settlement.materialSupply + 8, 5, 100);
    } else {
      settlement.prosperity = clamp(settlement.prosperity + 2, 10, 100);
    }
    settlement.tradingActivity = clamp(settlement.tradingActivity + 4, 10, 100);
    settlement.deliveriesReceived += 1;
    settlement.lastUpdatedDay = worldDay;
  }

  vessel.deliveriesCompleted += 1;
  progression.worldSim.totalDeliveriesCompleted += 1;

  // Swap leg for continuous return voyage with bounded cargo
  const prevOrigin = vessel.originPortId;
  vessel.originPortId = dest;
  vessel.destinationPortId = prevOrigin;
  vessel.cargoGoodId = PORT_EXPORTS[dest] ?? 'rum';
  vessel.cargoQty = clamp(4 + (vessel.deliveriesCompleted % 5), 4, 8);
  vessel.progress = 0;
  vessel.status = 'sailing';
  vessel.statusNote = `Autonomous AI merchant departed ${PORT_DOCK_COORDS[vessel.originPortId].name} for ${PORT_DOCK_COORDS[vessel.destinationPortId].name}`;
}

export interface WorldSimStepContext {
  dtSec: number;
  timeOfDay: number;
  weather: WeatherKind;
  playerX: number;
  playerZ: number;
  playerRegionId: string;
}

/**
 * Centralized periodic tick for the World Simulation Director (~1.0s interval).
 * No per-NPC browser timers; all LOD assignment, schedules, autonomous ships,
 * settlement shifts, wildlife states, and opportunity expiry run here cleanly.
 */
export function stepWorldSimulationDirector(
  progression: ProgressionState,
  ctx: WorldSimStepContext,
): { announcements: string[] } {
  const ws = progression.worldSim;
  const announcements: string[] = [];
  const dt = clamp(Number.isFinite(ctx.dtSec) ? ctx.dtSec : 1, 0.1, 10);
  const worldDay = Math.max(1, progression.livingWorld?.worldDay ?? ws.lastWorldDay ?? 1);
  const period = getWorldTimePeriod(ctx.timeOfDay);

  ws.timePeriod = period;
  ws.lastWeather = ctx.weather;
  ws.lastWorldDay = worldDay;
  ws.simulationTicks += 1;
  ws.lastSimTimestamp = Date.now();

  const activeFestival = progression.livingWorld?.activeFestivalId ?? null;
  const activeFactionWar = progression.livingWorld?.activeFactionWarId ?? null;
  const activeSocEvent = progression.society?.activeWorldEvent ?? null;

  // 1. Update Trade Route Security (decay player security boost gently after expiry)
  for (const route of ws.routes) {
    const warAffected =
      Boolean(activeFactionWar) &&
      (route.fromPortId === 'forgotten_fortress' ||
        route.toPortId === 'forgotten_fortress' ||
        route.fromPortId === 'tortuga');
    if (worldDay <= route.securedUntilDay) {
      route.security = clamp(route.security, 72, 100);
    } else if (warAffected && ws.simulationTicks % 18 === 0) {
      route.security = clamp(route.security - 1, 28, 95);
    } else if (ws.simulationTicks % 24 === 0 && route.security < 64) {
      route.security = clamp(route.security + 1, 20, 95);
    }
    route.pirateThreat = clamp(100 - route.security, 0, 90);
    route.status = route.security >= 70 ? 'safe' : route.security >= 48 ? 'contested' : 'disrupted';
  }

  // 2. Update Autonomous AI Merchant Vessels across LOD tiers
  for (const vessel of ws.vessels) {
    const originMeta = PORT_DOCK_COORDS[vessel.originPortId];
    vessel.lod = computeSimulationLod(
      ctx.playerX,
      ctx.playerZ,
      vessel.x,
      vessel.z,
      ctx.playerRegionId,
      originMeta.region,
    );

    if (vessel.disruptionCooldownSec > 0) {
      vessel.disruptionCooldownSec = Math.max(0, vessel.disruptionCooldownSec - dt);
    }

    const route = ws.routes.find((r) => r.routeId === vessel.routeId);
    const isStorm = ctx.weather === 'storm';

    if (isStorm) {
      vessel.status = 'delayed_weather';
      vessel.statusNote = `Autonomous AI merchant holding headway in storm swells (${PORT_DOCK_COORDS[vessel.originPortId].name} → ${PORT_DOCK_COORDS[vessel.destinationPortId].name})`;
      // Slow crawl during storm instead of teleporting
      vessel.progress = clamp(vessel.progress + dt * 0.0022, 0, 1);
    } else {
      // Check bounded pirate raid disruption on low-security routes (with cooldown)
      if (
        route &&
        route.status === 'disrupted' &&
        vessel.disruptionCooldownSec <= 0 &&
        vessel.progress > 0.28 &&
        vessel.progress < 0.72 &&
        (ws.simulationTicks + vessel.id.length) % 29 === 0
      ) {
        vessel.status = 'under_attack';
        vessel.hullPct = clamp(vessel.hullPct - 12, 35, 100);
        vessel.disruptionCooldownSec = 95;
        vessel.statusNote = `Autonomous AI merchant harassed by raiders on ${route.label} — slowing transit`;
      } else {
        if (vessel.status === 'under_attack' && vessel.disruptionCooldownSec < 75) {
          vessel.status = 'sailing';
          vessel.hullPct = clamp(vessel.hullPct + 6, 35, 100);
        } else if (vessel.status !== 'under_attack') {
          vessel.status = 'sailing';
        }
        const speedFactor = vessel.status === 'under_attack' ? 0.0035 : 0.0085;
        vessel.progress = clamp(vessel.progress + dt * speedFactor, 0, 1);
        vessel.statusNote = `Autonomous AI merchant carrying ${vessel.cargoQty} ${vessel.cargoGoodId.replace('_', ' ')} (${PORT_DOCK_COORDS[vessel.originPortId].name} → ${PORT_DOCK_COORDS[vessel.destinationPortId].name})`;
      }
    }

    const pos = computeVesselPosition(vessel.originPortId, vessel.destinationPortId, vessel.progress);
    vessel.x = pos.x;
    vessel.z = pos.z;
    vessel.heading = pos.heading;

    if (vessel.progress >= 0.995) {
      applyAutonomousCargoArrival(progression, vessel, worldDay);
      if (vessel.lod <= 1) {
        announcements.push(
          `${vessel.name} (AI merchant) delivered ${vessel.cargoGoodId.replace('_', ' ')} to ${PORT_DOCK_COORDS[vessel.originPortId].name}.`,
        );
      }
    }
  }

  // 3. Update Settlement Conditions & Bounded Supply/Activity Curves
  const periodActivityBonus =
    period === 'daytime' ? 12 : period === 'morning' ? 6 : period === 'afternoon' ? 8 : period === 'evening' ? 2 : -18;
  const stormPenalty = ctx.weather === 'storm' ? -14 : ctx.weather === 'rain' ? -5 : 0;

  for (const portId of WORLD_SIM_PORTS) {
    const s = ws.settlements[portId];
    const festivalHere = Boolean(activeFestival && (portId === 'tortuga' || portId === 'palm_haven'));
    const blockadeHere = Boolean(
      activeSocEvent && activeSocEvent.kind === 'pirate_blockade' && activeSocEvent.targetPortId === portId,
    );
    const tradeBoomHere = Boolean(
      activeSocEvent && activeSocEvent.kind === 'trade_boom' && activeSocEvent.targetPortId === portId,
    );
    const warHere = Boolean(activeFactionWar && (portId === 'forgotten_fortress' || blockadeHere));

    // Gentle bounded daily consumption on tick cadence (never collapses below safe floor)
    if (ws.simulationTicks % 36 === 0) {
      s.foodSupply = clamp(s.foodSupply - 1, 18, 100);
      s.materialSupply = clamp(s.materialSupply - 1, 18, 100);
    }

    const baseTrade = 62 + periodActivityBonus + stormPenalty + (festivalHere ? 16 : 0) + (tradeBoomHere ? 14 : 0) - (blockadeHere ? 18 : 0);
    s.tradingActivity = clamp(Math.round(baseTrade), 15, 100);
    s.populationActivity = clamp(
      Math.round(64 + (period === 'evening' ? 14 : periodActivityBonus) + stormPenalty + (festivalHere ? 18 : 0)),
      15,
      100,
    );
    s.merchantAvailability = clamp(
      Math.round((period === 'night' ? 48 : 82) + stormPenalty - (blockadeHere ? 20 : 0) + (festivalHere ? 10 : 0)),
      20,
      100,
    );

    refreshSettlementCondition(s, festivalHere, warHere);
  }

  // 4. Update Living NPC Schedules & Contextual Lines
  for (const def of LIVING_NPC_DEFINITIONS) {
    const portMeta = PORT_DOCK_COORDS[def.portId];
    const settlement = ws.settlements[def.portId];
    const slot = def.schedule[period];
    const lod = computeSimulationLod(
      ctx.playerX,
      ctx.playerZ,
      def.homeX,
      def.homeZ,
      ctx.playerRegionId,
      portMeta.region,
    );

    const isStorm = ctx.weather === 'storm';
    const sheltered = isStorm && (def.role === 'fisherman' || def.role === 'merchant' || def.role === 'dock_worker');

    let activity: NpcActivityKind = slot.activity;
    let activityLabel = slot.activityLabel;
    let ox = slot.offsetX;
    let oz = slot.offsetZ;

    if (sheltered) {
      activity = 'resting';
      activityLabel = 'Sheltering from heavy storm squalls';
      ox = def.shelterOffsetX;
      oz = def.shelterOffsetZ;
    } else if (settlement.condition === 'military_alert' && def.role === 'guard') {
      activity = 'guarding';
      activityLabel = 'Heightened harbor patrol during military alert';
      ox = slot.offsetX * 1.25;
      oz = slot.offsetZ * 1.25;
    } else if (settlement.condition === 'festival' && (def.role === 'tavern_keeper' || def.role === 'merchant')) {
      activity = def.role === 'tavern_keeper' ? 'talking' : 'trading';
      activityLabel = `Hosting lively ${settlement.portName} festival traffic`;
    } else if (settlement.condition === 'shortage' && def.role === 'merchant') {
      activity = 'inspecting_cargo';
      activityLabel = `Seeking ${settlement.shortageGoodId ?? 'supply'} shipments to ease local shortage`;
    }

    ws.npcs[def.id] = {
      id: def.id,
      name: def.name,
      role: def.role,
      portId: def.portId,
      homeX: def.homeX,
      homeZ: def.homeZ,
      targetX: def.homeX + ox,
      targetZ: def.homeZ + oz,
      activity,
      activityLabel,
      openForService: slot.openForService,
      shelteredForStorm: sheltered,
      contextualLine: buildNpcContextualLine(def, period, ctx.weather, settlement),
      lod,
    };
  }

  // 5. Update Wildlife Ecosystem States with Weather & Time
  for (const wz of ws.wildlifeZones) {
    if (ctx.weather === 'storm') {
      wz.activityState = wz.biome === 'coastal' ? 'fleeing' : wz.biome === 'deep_ocean' ? 'territorial' : 'migrating';
      wz.behaviorNote =
        wz.biome === 'coastal'
          ? 'Shore birds hunker behind coastal rocks and sand crabs burrow ahead of storm waves.'
          : 'Open-sea shoals dive deeper beneath churning storm swells.';
    } else if (period === 'night') {
      wz.activityState = wz.biome === 'deep_ocean' ? 'territorial' : 'schooling';
      wz.behaviorNote =
        wz.biome === 'deep_ocean'
          ? 'Bioluminescent trench shoals brighten in the nocturnal currents.'
          : 'Coastal wildlife settles into quiet nocturnal feeding along sheltered coves.';
    } else if (period === 'morning' || period === 'afternoon') {
      wz.activityState = wz.biome === 'coastal' ? 'feeding' : wz.biome === 'shallow' ? 'schooling' : 'migrating';
      wz.behaviorNote =
        wz.biome === 'coastal'
          ? 'Seabirds circle over piers and shipwrecks while crabs forage near the surf line.'
          : wz.biome === 'shallow'
            ? 'Flying fish and reef snapper school brightly in shallow sunlit water.'
            : 'Migratory sea birds and ocean pods follow the trade winds.';
    }
  }

  // 6. Cleanly expire old unaccepted opportunities & replenish if needed (strictly bounded max 4)
  ws.opportunities = ws.opportunities.filter(
    (o) => o.claimed === false && (o.accepted || o.expiresDay >= worldDay),
  );
  if (ws.opportunities.length < 2) {
    const shortagePort = WORLD_SIM_PORTS.find((pid) => ws.settlements[pid].condition === 'shortage');
    if (shortagePort && !ws.opportunities.some((o) => o.kind === 'supply_delivery' && o.portId === shortagePort)) {
      const good = ws.settlements[shortagePort].shortageGoodId ?? PORT_IMPORTS[shortagePort] ?? 'food';
      ws.opportunities.push({
        id: `opp_supply_${shortagePort}_d${worldDay}`,
        portId: shortagePort,
        issuerNpcId: 'cargo_trader',
        issuerName: 'Quartermaster Briggs',
        kind: 'supply_delivery',
        title: `Supply Run to ${PORT_DOCK_COORDS[shortagePort].name}`,
        description: `${PORT_DOCK_COORDS[shortagePort].name} is running short on ${good.replace('_', ' ')}. Sell 3 units at port to stabilize local stores.`,
        objectiveText: `Sell 3 ${good.replace('_', ' ')} at ${PORT_DOCK_COORDS[shortagePort].name}`,
        requiredGoodId: good,
        targetCount: 3,
        progress: 0,
        accepted: false,
        completed: false,
        claimed: false,
        rewardGold: 130,
        rewardXp: 105,
        expiresDay: worldDay + 10,
        impactSummary: `+20 Supply at ${PORT_DOCK_COORDS[shortagePort].name} · Stabilizes prices`,
      });
    }
  }

  return { announcements };
}

/**
 * Bounded settlement price multiplier integrated directly into `getPortGoodQuote()` in society.ts.
 * Shortages raise affected good prices (+16%..+22%); prosperous/festival ports offer favorable stock terms.
 * Strictly clamped to [0.88, 1.24] to preserve economic balance and anti-exploit invariants.
 */
export function getSettlementPriceMultiplier(
  worldSim: WorldSimulationState | undefined,
  portId: PortId,
  goodId: TradeGoodId,
): { multiplier: number; shortageActive: boolean } {
  if (!worldSim) return { multiplier: 1.0, shortageActive: false };
  const s = worldSim.settlements[portId];
  if (!s) return { multiplier: 1.0, shortageActive: false };

  let mult = 1.0;
  let shortageActive = false;

  if (s.condition === 'shortage' && s.shortageGoodId === goodId) {
    mult *= 1.2;
    shortageActive = true;
  } else if (s.condition === 'damaged' && (goodId === 'wood' || goodId === 'metal')) {
    mult *= 1.14;
    shortageActive = true;
  } else if (s.condition === 'military_alert' && (goodId === 'weapons' || goodId === 'metal')) {
    mult *= 1.12;
  } else if (s.condition === 'festival') {
    mult *= goodId === 'rum' || goodId === 'food' ? 1.08 : 0.96;
  } else if (s.condition === 'prosperous' && PORT_EXPORTS[portId] === goodId) {
    mult *= 0.93;
  }

  return {
    multiplier: clamp(mult, 0.88, 1.24),
    shortageActive,
  };
}

// ============================================================================
// PLAYER IMPACT & LOCAL OPPORTUNITY ACTIONS
// ============================================================================

export function acceptLocalOpportunity(
  progression: ProgressionState,
  oppId: string,
): { ok: boolean; message: string } {
  const opp = progression.worldSim.opportunities.find((o) => o.id === oppId);
  if (!opp) return { ok: false, message: 'Local harbor opportunity not found.' };
  if (opp.claimed) return { ok: false, message: 'This opportunity has already been completed.' };
  if (opp.accepted) return { ok: false, message: `"${opp.title}" is already active.` };
  opp.accepted = true;
  return { ok: true, message: `Accepted "${opp.title}" from ${opp.issuerName}.` };
}

/**
 * Fulfill a Harbor Repair local opportunity using real Oak Planks from player inventory.
 * Persistently improves settlement prosperity, material supply, repairedCount, and World Memory.
 */
export function fulfillHarborRepairOpportunity(
  progression: ProgressionState,
  oppId: string,
): { ok: boolean; message: string; goldAwarded: number; xpAwarded: number } {
  const opp = progression.worldSim.opportunities.find((o) => o.id === oppId);
  if (!opp || opp.kind !== 'harbor_repair') {
    return { ok: false, message: 'Harbor repair contract not found.', goldAwarded: 0, xpAwarded: 0 };
  }
  if (opp.claimed) {
    return { ok: false, message: 'Harbor repair has already been completed and claimed.', goldAwarded: 0, xpAwarded: 0 };
  }
  const needed = opp.requiredPlanks ?? opp.targetCount;
  if (progression.planks < needed) {
    return {
      ok: false,
      message: `Need ${needed} Oak Planks (you have ${progression.planks}).`,
      goldAwarded: 0,
      xpAwarded: 0,
    };
  }

  progression.planks -= needed;
  opp.accepted = true;
  opp.progress = opp.targetCount;
  opp.completed = true;
  return claimLocalOpportunity(progression, opp.id);
}

/**
 * Claim rewards for any completed local opportunity (anti-duplicate guarded).
 * Applies real persistent improvements to the target settlement or trade route.
 */
export function claimLocalOpportunity(
  progression: ProgressionState,
  oppId: string,
): { ok: boolean; message: string; goldAwarded: number; xpAwarded: number } {
  const opp = progression.worldSim.opportunities.find((o) => o.id === oppId);
  if (!opp) return { ok: false, message: 'Opportunity not found.', goldAwarded: 0, xpAwarded: 0 };
  if (opp.claimed) return { ok: false, message: 'Reward already claimed.', goldAwarded: 0, xpAwarded: 0 };
  if (!opp.completed) return { ok: false, message: 'Complete the objective before claiming.', goldAwarded: 0, xpAwarded: 0 };

  opp.claimed = true;
  progression.gold += opp.rewardGold;
  progression.xp += opp.rewardXp;
  progression.worldSim.totalOpportunitiesCompleted += 1;

  const day = Math.max(1, progression.livingWorld?.worldDay ?? progression.worldSim.lastWorldDay ?? 1);
  const settlement = progression.worldSim.settlements[opp.portId];

  if (opp.kind === 'harbor_repair' && settlement) {
    settlement.repairedCount += 1;
    settlement.prosperity = clamp(settlement.prosperity + 14, 10, 100);
    settlement.materialSupply = clamp(settlement.materialSupply + 18, 5, 100);
    settlement.tradingActivity = clamp(settlement.tradingActivity + 10, 10, 100);
    refreshSettlementCondition(settlement, false, false);
    recordWorldMemory(progression.worldSim, {
      day,
      portId: opp.portId,
      kind: 'settlement_repair',
      summary: `Repaired ${settlement.portName} harbor piers with ${opp.requiredPlanks ?? 4} oak planks (+14 Prosperity).`,
    });
  } else if (opp.kind === 'supply_delivery' && settlement) {
    settlement.foodSupply = clamp(settlement.foodSupply + 24, 5, 100);
    settlement.materialSupply = clamp(settlement.materialSupply + 14, 5, 100);
    settlement.prosperity = clamp(settlement.prosperity + 10, 10, 100);
    settlement.shortageGoodId = null;
    refreshSettlementCondition(settlement, false, false);
    recordWorldMemory(progression.worldSim, {
      day,
      portId: opp.portId,
      kind: 'supply_relief',
      summary: `Delivered emergency supplies to ${settlement.portName}, ending the local shortage.`,
    });
  } else if (opp.kind === 'route_escort') {
    const route = progression.worldSim.routes.find((r) => r.routeId === opp.targetRouteId) ?? progression.worldSim.routes[0];
    if (route) {
      route.security = clamp(route.security + 18, 10, 100);
      route.pirateThreat = clamp(100 - route.security, 0, 90);
      route.status = route.security >= 70 ? 'safe' : route.security >= 48 ? 'contested' : 'disrupted';
      route.securedUntilDay = Math.max(route.securedUntilDay, day + 5);
      route.raidsRepelled += 1;
      recordWorldMemory(progression.worldSim, {
        day,
        portId: opp.portId,
        kind: 'route_secured',
        summary: `Secured ${route.label} against raiders (Route Security now ${route.security}%).`,
      });
    }
  }

  return {
    ok: true,
    message: `Completed "${opp.title}"! +${opp.rewardGold}g, +${opp.rewardXp} XP.`,
    goldAwarded: opp.rewardGold,
    xpAwarded: opp.rewardXp,
  };
}

/**
 * Player Hook: Defeating/boarding hostile warships improves regional trade route security
 * and progresses active route escort opportunities.
 */
export function onWorldSimWarshipDefeated(
  progression: ProgressionState,
  x: number,
  z: number,
): { routeLabel: string; newSecurity: number } {
  const ws = progression.worldSim;
  const day = Math.max(1, progression.livingWorld?.worldDay ?? ws.lastWorldDay ?? 1);

  // Pick nearest trade route midpoint to the battle
  let nearest = ws.routes[0];
  let bestDist = Infinity;
  for (const r of ws.routes) {
    const a = PORT_DOCK_COORDS[r.fromPortId];
    const b = PORT_DOCK_COORDS[r.toPortId];
    const d = Math.hypot(x - (a.x + b.x) * 0.5, z - (a.z + b.z) * 0.5);
    if (d < bestDist) {
      bestDist = d;
      nearest = r;
    }
  }

  nearest.security = clamp(nearest.security + 12, 10, 100);
  nearest.pirateThreat = clamp(100 - nearest.security, 0, 90);
  nearest.status = nearest.security >= 70 ? 'safe' : nearest.security >= 48 ? 'contested' : 'disrupted';
  nearest.securedUntilDay = Math.max(nearest.securedUntilDay, day + 4);
  nearest.raidsRepelled += 1;

  // Also lift nearby port security
  const fromSettlement = ws.settlements[nearest.fromPortId];
  if (fromSettlement) {
    fromSettlement.security = clamp(fromSettlement.security + 5, 10, 100);
  }

  for (const opp of ws.opportunities) {
    if (!opp.claimed && opp.kind === 'route_escort') {
      opp.accepted = true;
      opp.progress = Math.min(opp.targetCount, opp.progress + 1);
      if (opp.progress >= opp.targetCount) opp.completed = true;
    }
  }

  recordWorldMemory(ws, {
    day,
    portId: nearest.fromPortId,
    kind: 'route_secured',
    summary: `Defeated raiders near ${nearest.label}, lifting lane security to ${nearest.security}%.`,
  });

  return { routeLabel: nearest.label, newSecurity: nearest.security };
}

/**
 * Player Hook: Selling or buying trade cargo updates settlement supplies, can relieve shortages,
 * and advances local supply-delivery opportunities.
 */
export function onWorldSimTradeCompleted(
  progression: ProgressionState,
  portId: PortId,
  goodId: TradeGoodId,
  qty: number,
  isSell: boolean,
): { shortageRelieved: boolean } {
  const ws = progression.worldSim;
  const s = ws.settlements[portId];
  if (!s || qty <= 0) return { shortageRelieved: false };

  const wasShortage = s.condition === 'shortage';
  const day = Math.max(1, progression.livingWorld?.worldDay ?? ws.lastWorldDay ?? 1);

  if (isSell) {
    if (goodId === 'food') s.foodSupply = clamp(s.foodSupply + qty * 8, 5, 100);
    if (goodId === 'wood' || goodId === 'metal' || goodId === 'cloth') {
      s.materialSupply = clamp(s.materialSupply + qty * 7, 5, 100);
    }
    s.prosperity = clamp(s.prosperity + Math.min(8, qty * 2), 10, 100);
    s.deliveriesReceived += 1;
    s.lastUpdatedDay = day;

    for (const opp of ws.opportunities) {
      if (!opp.claimed && opp.kind === 'supply_delivery' && opp.portId === portId) {
        if (!opp.requiredGoodId || opp.requiredGoodId === goodId) {
          opp.accepted = true;
          opp.progress = Math.min(opp.targetCount, opp.progress + qty);
          if (opp.progress >= opp.targetCount) opp.completed = true;
        }
      }
    }
  } else {
    // Buying reduces local surplus gently without collapsing it
    if (goodId === 'food') s.foodSupply = clamp(s.foodSupply - Math.min(6, qty), 15, 100);
    if (goodId === 'wood' || goodId === 'metal') {
      s.materialSupply = clamp(s.materialSupply - Math.min(6, qty), 15, 100);
    }
  }

  refreshSettlementCondition(s, false, false);
  const shortageRelieved = wasShortage && s.condition !== 'shortage';
  if (shortageRelieved) {
    recordWorldMemory(ws, {
      day,
      portId,
      kind: 'supply_relief',
      summary: `Your ${goodId.replace('_', ' ')} delivery ended the shortage at ${s.portName}!`,
    });
  }
  return { shortageRelieved };
}

/**
 * Player Hook: Salvaging shipwrecks or inspecting ocean anomalies logs maritime intelligence.
 */
export function onWorldSimShipwreckOrDiscovery(
  progression: ProgressionState,
  label: string,
  nearestPortId?: PortId,
): void {
  const ws = progression.worldSim;
  const day = Math.max(1, progression.livingWorld?.worldDay ?? ws.lastWorldDay ?? 1);
  recordWorldMemory(ws, {
    day,
    portId: nearestPortId,
    kind: 'shipwreck_intel',
    summary: `Recovered shipping intelligence from ${label}, charting safer currents.`,
  });
}

/**
 * Player Hook: Observing wildlife ecosystems awards one-time naturalist discovery XP.
 */
export function onWorldSimWildlifeObserved(
  progression: ProgressionState,
  zoneId: string,
): { ok: boolean; newlyObserved: boolean; xpAwarded: number; message: string } {
  const ws = progression.worldSim;
  const zone = ws.wildlifeZones.find((z) => z.zoneId === zoneId);
  if (!zone) return { ok: false, newlyObserved: false, xpAwarded: 0, message: 'Wildlife zone not found.' };

  let added = 0;
  for (const sp of zone.species) {
    if (!ws.observedWildlifeSpecies.includes(sp)) {
      ws.observedWildlifeSpecies.push(sp);
      added += 1;
    }
  }

  if (zone.observedByPlayer && added === 0) {
    return {
      ok: true,
      newlyObserved: false,
      xpAwarded: 0,
      message: `${zone.name} wildlife is already logged in your Almanac.`,
    };
  }

  zone.observedByPlayer = true;
  const xpAwarded = 45;
  progression.xp += xpAwarded;
  const day = Math.max(1, progression.livingWorld?.worldDay ?? ws.lastWorldDay ?? 1);
  recordWorldMemory(ws, {
    day,
    kind: 'wildlife_study',
    summary: `Logged ${zone.name} ecosystem (${zone.species.join(', ')}) in the World Almanac.`,
  });

  return {
    ok: true,
    newlyObserved: true,
    xpAwarded,
    message: `Wildlife observed: ${zone.name} (+${xpAwarded} XP).`,
  };
}

export function buildWorldSimHudSummary(
  worldSim: WorldSimulationState,
  nearestPortId: PortId | null,
): WorldSimulationHudSummary {
  const portId: PortId = nearestPortId && worldSim.settlements[nearestPortId] ? nearestPortId : 'tortuga';
  const currentSettlement = worldSim.settlements[portId];

  const lodCounts = { lod0: 0, lod1: 0, lod2: 0, lod3: 0 };
  for (const npc of Object.values(worldSim.npcs)) {
    if (npc.lod === 0) lodCounts.lod0 += 1;
    else if (npc.lod === 1) lodCounts.lod1 += 1;
    else if (npc.lod === 2) lodCounts.lod2 += 1;
    else lodCounts.lod3 += 1;
  }
  for (const v of worldSim.vessels) {
    if (v.lod === 0) lodCounts.lod0 += 1;
    else if (v.lod === 1) lodCounts.lod1 += 1;
    else if (v.lod === 2) lodCounts.lod2 += 1;
    else lodCounts.lod3 += 1;
  }

  const activeOpps = worldSim.opportunities.filter((o) => !o.claimed);
  return {
    timePeriod: worldSim.timePeriod,
    timePeriodLabel: TIME_PERIOD_LABELS[worldSim.timePeriod],
    currentPortId: portId,
    currentPortName: currentSettlement.portName,
    currentPortCondition: currentSettlement.condition,
    currentPortConditionLabel: SETTLEMENT_CONDITION_LABELS[currentSettlement.condition],
    activeMerchantCount: worldSim.vessels.length,
    disruptedRouteCount: worldSim.routes.filter((r) => r.status === 'disrupted').length,
    shortagePortCount: WORLD_SIM_PORTS.filter((p) => worldSim.settlements[p].condition === 'shortage').length,
    activeOpportunityCount: activeOpps.length,
    readyToClaimOpportunityCount: activeOpps.filter((o) => o.completed && !o.claimed).length,
    observedSpeciesCount: worldSim.observedWildlifeSpecies.length,
    totalWildlifeZones: worldSim.wildlifeZones.length,
    lodCounts,
  };
}
