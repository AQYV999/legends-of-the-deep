import type { NpcConfig, PortId, TradeGoodId, WeatherKind } from './types';

export type WorldTimePeriod = 'morning' | 'daytime' | 'afternoon' | 'evening' | 'night';

/**
 * 4-tier Simulation Level of Detail (LOD):
 * 0: Active Player Area (full visual animation, detailed schedule & proximity reactions)
 * 1: Visible Regional Area (simplified ship/NPC movement, regional events)
 * 2: Distant Region (abstract supply chain, merchant transit & route security)
 * 3: Inactive World (minimal persistence & bounded offline catch-up)
 */
export type SimulationLod = 0 | 1 | 2 | 3;

export type NpcRoleId =
  | 'harbor_master'
  | 'merchant'
  | 'fisherman'
  | 'dock_worker'
  | 'sailor'
  | 'guard'
  | 'tavern_keeper'
  | 'explorer';

export type NpcActivityKind =
  | 'walking'
  | 'standing'
  | 'working'
  | 'trading'
  | 'talking'
  | 'resting'
  | 'fishing'
  | 'guarding'
  | 'inspecting_cargo'
  | 'harbor_tasks';

export interface NpcScheduleSlot {
  period: WorldTimePeriod;
  activity: NpcActivityKind;
  offsetX: number;
  offsetZ: number;
  openForService: boolean;
  activityLabel: string;
}

export interface LivingNpcRuntimeState {
  id: NpcConfig['id'];
  name: string;
  role: NpcRoleId;
  portId: PortId;
  homeX: number;
  homeZ: number;
  targetX: number;
  targetZ: number;
  activity: NpcActivityKind;
  activityLabel: string;
  openForService: boolean;
  shelteredForStorm: boolean;
  contextualLine: string;
  lod: SimulationLod;
}

export type SettlementCondition =
  | 'prosperous'
  | 'stable'
  | 'shortage'
  | 'military_alert'
  | 'damaged'
  | 'festival';

export interface SettlementState {
  portId: PortId;
  portName: string;
  condition: SettlementCondition;
  prosperity: number; // 0..100
  security: number; // 0..100
  foodSupply: number; // 0..100
  materialSupply: number; // 0..100
  tradingActivity: number; // 0..100
  populationActivity: number; // 0..100
  merchantAvailability: number; // 0..100
  factionInfluence: number; // 0..100
  shortageGoodId: TradeGoodId | null;
  activeEventNote: string;
  repairedCount: number;
  deliveriesReceived: number;
  lastUpdatedDay: number;
}

export type MerchantVesselStatus =
  | 'docked_loading'
  | 'sailing'
  | 'delayed_weather'
  | 'under_attack'
  | 'unloading';

export interface MerchantVesselRouteState {
  id: string;
  name: string;
  vesselType: 'merchant_sloop' | 'cargo_brigantine' | 'supply_barque' | 'royal_courier';
  /** Explicitly documents single-player autonomous AI NPC traffic (never fake online players). */
  isAiAutonomous: true;
  routeId: string;
  originPortId: PortId;
  destinationPortId: PortId;
  cargoGoodId: TradeGoodId;
  cargoQty: number;
  hullPct: number; // 25..100
  status: MerchantVesselStatus;
  progress: number; // 0..1 along current leg
  x: number;
  z: number;
  heading: number;
  lod: SimulationLod;
  deliveriesCompleted: number;
  disruptionCooldownSec: number;
  statusNote: string;
}

export type TradeRouteStatus = 'safe' | 'contested' | 'disrupted';

export interface TradeRouteSecurityState {
  routeId: string;
  label: string;
  fromPortId: PortId;
  toPortId: PortId;
  security: number; // 0..100
  pirateThreat: number; // 0..100
  status: TradeRouteStatus;
  securedUntilDay: number;
  raidsRepelled: number;
}

export type WildlifeBiomeKind = 'coastal' | 'shallow' | 'open_ocean' | 'deep_ocean';

export type WildlifeActivityState =
  | 'feeding'
  | 'schooling'
  | 'migrating'
  | 'fleeing'
  | 'territorial';

export interface WildlifeZoneState {
  zoneId: string;
  name: string;
  biome: WildlifeBiomeKind;
  species: string[];
  activityState: WildlifeActivityState;
  ecosystemHealth: number; // 0..100
  observedByPlayer: boolean;
  behaviorNote: string;
}

export type LocalOpportunityKind =
  | 'supply_delivery'
  | 'harbor_repair'
  | 'route_escort'
  | 'storm_rescue';

export interface LocalOpportunityDef {
  id: string;
  portId: PortId;
  issuerNpcId: NpcConfig['id'];
  issuerName: string;
  kind: LocalOpportunityKind;
  title: string;
  description: string;
  objectiveText: string;
  requiredGoodId?: TradeGoodId;
  requiredPlanks?: number;
  targetRouteId?: string;
  targetCount: number;
  progress: number;
  accepted: boolean;
  completed: boolean;
  claimed: boolean;
  rewardGold: number;
  rewardXp: number;
  expiresDay: number;
  impactSummary: string;
}

export interface WorldMemoryRecord {
  id: string;
  day: number;
  portId?: PortId;
  kind: 'settlement_repair' | 'supply_relief' | 'route_secured' | 'shipwreck_intel' | 'wildlife_study' | 'world_event';
  summary: string;
}

export interface WorldSimulationState {
  schemaVersion: 1;
  lastSimTimestamp: number;
  lastWorldDay: number;
  timePeriod: WorldTimePeriod;
  lastWeather: WeatherKind;
  simulationTicks: number;
  settlements: Record<PortId, SettlementState>;
  vessels: MerchantVesselRouteState[];
  routes: TradeRouteSecurityState[];
  npcs: Record<string, LivingNpcRuntimeState>;
  wildlifeZones: WildlifeZoneState[];
  opportunities: LocalOpportunityDef[];
  worldMemory: WorldMemoryRecord[];
  observedWildlifeSpecies: string[];
  totalDeliveriesCompleted: number;
  totalOpportunitiesCompleted: number;
  offlineCatchUpTicksApplied: number;
}

export interface WorldSimulationHudSummary {
  timePeriod: WorldTimePeriod;
  timePeriodLabel: string;
  currentPortId: PortId;
  currentPortName: string;
  currentPortCondition: SettlementCondition;
  currentPortConditionLabel: string;
  activeMerchantCount: number;
  disruptedRouteCount: number;
  shortagePortCount: number;
  activeOpportunityCount: number;
  readyToClaimOpportunityCount: number;
  observedSpeciesCount: number;
  totalWildlifeZones: number;
  lodCounts: {
    lod0: number;
    lod1: number;
    lod2: number;
    lod3: number;
  };
}
