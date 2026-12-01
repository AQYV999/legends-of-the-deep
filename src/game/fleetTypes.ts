import type { FactionId, PortId, RegionId } from './types';

export type FleetShipRole =
  | 'scout'
  | 'escort'
  | 'frigate'
  | 'heavy_warship'
  | 'supply_ship'
  | 'special_flagship';

export type LegendaryWarshipId =
  | 'iron_sovereign'
  | 'tempest'
  | 'dread_veil'
  | 'golden_empress'
  | 'abyssal_crown';

export type FleetHullCatalogId = FleetShipRole | LegendaryWarshipId;

export type FleetCommandId =
  | 'follow'
  | 'hold'
  | 'attack_target'
  | 'defend_target'
  | 'escort'
  | 'retreat'
  | 'patrol';

export type NavalFormationId =
  | 'line_ahead'
  | 'line_abreast'
  | 'defensive_screen'
  | 'flanking'
  | 'escort'
  | 'circular_defense';

export type CommanderPersonalityId =
  | 'aggressive'
  | 'defensive'
  | 'tactical'
  | 'cautious'
  | 'escort';

export type FleetShipStatus =
  | 'Ready'
  | 'Deployed'
  | 'Engaging'
  | 'Escorting'
  | 'Retreating'
  | 'Holding'
  | 'Patrolling'
  | 'Damaged'
  | 'Sunk';

export type BattleObjectiveKind =
  | 'destroy_flagship'
  | 'protect_convoy'
  | 'break_blockade'
  | 'defend_harbor'
  | 'eliminate_fleet'
  | 'ship_capture';

export type FortressId =
  | 'fort_ashen_bastion'
  | 'fort_iron_shoal'
  | 'fort_crown_redoubt';

export type TerritoryZoneId =
  | 'core_straits'
  | 'eastern_trade_lanes'
  | 'crownfall_approaches'
  | 'ashen_reaches';

export type WarCampaignMissionId =
  | 'war_m1_first_blockade'
  | 'war_m2_fallen_convoy'
  | 'war_m3_fortress_ash'
  | 'war_m4_royal_armada'
  | 'war_m5_broken_alliance'
  | 'war_m6_final_admiral';

export interface FleetShipRecord {
  id: string;
  name: string;
  catalogId: FleetHullCatalogId;
  role: FleetShipRole;
  legendaryId?: LegendaryWarshipId;
  hull: number;
  maxHull: number;
  speed: number; // knots scale (e.g. 12..24)
  firepower: number; // volley damage per broadside
  durability: number; // 0..0.45 damage mitigation factor
  crewRating: number; // 1..5
  ammoReserve: number;
  maxAmmoReserve: number;
  supplyReserve: number;
  maxSupplyReserve: number;
  deployed: boolean;
  isFlagship: boolean;
  order: FleetCommandId;
  status: FleetShipStatus;
  sunk: boolean;
  recoveryCost: number;
  xp: number;
  kills: number;
  hullColorHex: number;
  sailColorHex: number;
  trimColorHex: number;
}

export interface FortressBatteryState {
  id: string;
  label: string;
  offsetX: number;
  offsetZ: number;
  hp: number;
  maxHp: number;
  destroyed: boolean;
  fireCooldown: number;
}

export interface FortressState {
  id: FortressId;
  name: string;
  regionId: RegionId;
  zoneId: TerritoryZoneId;
  x: number;
  z: number;
  landingX: number;
  landingZ: number;
  controllingFaction: FactionId;
  batteries: FortressBatteryState[];
  watchtowersAlive: number;
  watchtowersMax: number;
  wallIntegrity: number; // 0..100
  ammoDepotIntact: boolean;
  commandCenterHp: number;
  commandCenterMaxHp: number;
  garrisonRemaining: number;
  commanderDefeated: boolean;
  captured: boolean;
  siegeTimesCompleted: number;
}

export interface HarborBlockadeState {
  id: string;
  portId: PortId;
  zoneId: TerritoryZoneId;
  enforcingFaction: FactionId;
  active: boolean;
  label: string;
  x: number;
  z: number;
  shipsRequired: number;
  shipsDefeated: number;
  priceSurchargePct: number; // e.g., 22% higher buy prices while blockaded
  timesBroken: number;
}

export interface TerritoryControlState {
  zoneId: TerritoryZoneId;
  name: string;
  regionId: RegionId;
  controllingFaction: FactionId;
  influence: Record<FactionId, number>; // 0..100
  tradeDiscountPct: number;
  dangerLevel: 'Low' | 'Contested' | 'High';
}

export interface WarCampaignMissionProgress {
  id: WarCampaignMissionId;
  unlocked: boolean;
  active: boolean;
  completed: boolean;
  rewardClaimed: boolean;
  progress: number;
  target: number;
}

export interface ActiveNavalBattleSummary {
  id: string;
  title: string;
  objectiveKind: BattleObjectiveKind;
  objectiveText: string;
  missionId?: WarCampaignMissionId;
  fortressId?: FortressId;
  blockadeId?: string;
  zoneId: TerritoryZoneId;
  x: number;
  z: number;
  progress: number;
  target: number;
  enemyShipsAlive: number;
  enemyShipsTotal: number;
  convoyAlive: number;
  convoyTotal: number;
  captureReadyTargetId: string | null;
  completed: boolean;
  failed: boolean;
}

export interface FleetState {
  ships: FleetShipRecord[];
  activeFormation: NavalFormationId;
  fleetCommand: FleetCommandId;
  selectedTargetId: string | null;
  holdAnchorX: number;
  holdAnchorZ: number;
  fleetXp: number;
  fleetLevel: number;
  battlesWon: number;
  fortressesCaptured: number;
  blockadesBroken: number;
  shipsCaptured: number;
  fortresses: Record<FortressId, FortressState>;
  blockades: HarborBlockadeState[];
  territories: Record<TerritoryZoneId, TerritoryControlState>;
  warCampaign: Record<WarCampaignMissionId, WarCampaignMissionProgress>;
  activeWarMissionId: WarCampaignMissionId | null;
  claimedWarRewardIds: string[];
  unlockedBlueprints: LegendaryWarshipId[];
}

export interface TacticalContactHud {
  id: string;
  name: string;
  kind: 'ally' | 'enemy' | 'convoy' | 'fortress';
  roleLabel: string;
  personality?: CommanderPersonalityId;
  order?: FleetCommandId;
  x: number;
  z: number;
  heading: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  isFlagship?: boolean;
  boardableOrCapturable?: boolean;
  batteriesAlive?: number;
  batteriesTotal?: number;
  controllingFaction?: FactionId;
}

export interface FleetHudSummary {
  deployedCount: number;
  maxDeployed: number;
  ownedCount: number;
  fleetLevel: number;
  fleetXp: number;
  activeFormation: NavalFormationId;
  fleetCommand: FleetCommandId;
  selectedTargetId: string | null;
  selectedTargetName: string | null;
  activeBattle: ActiveNavalBattleSummary | null;
  activeFortressSiege: {
    fortressId: FortressId;
    name: string;
    batteriesAlive: number;
    batteriesTotal: number;
    wallIntegrity: number;
    commandCenterHp: number;
    commandCenterMaxHp: number;
    garrisonRemaining: number;
    landingAvailable: boolean;
    captured: boolean;
  } | null;
  tacticalContacts: TacticalContactHud[];
  activeBlockadesCount: number;
  warCampaignCompletedCount: number;
  totalWarCampaignMissions: number;
}
