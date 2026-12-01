export type ExpeditionId =
  | 'exp_frontier_survey'
  | 'exp_ancient_navigation'
  | 'exp_deep_sea_frontier'
  | 'exp_lost_fleet'
  | 'exp_legendary_treasure';

export type ExpeditionSupplyId =
  | 'food'
  | 'water'
  | 'repairKits'
  | 'ammoCrates'
  | 'medicalKits'
  | 'divingCanisters';

export type ShipEquipmentId =
  | 'equip_advanced_compass'
  | 'equip_exploration_sonar'
  | 'equip_reinforced_hull'
  | 'equip_extended_cargo'
  | 'equip_weather_instrument'
  | 'equip_dive_support'
  | 'equip_astral_compass'
  | 'equip_star_chart_table'
  | 'equip_tidal_instrument'
  | 'equip_astral_lantern'
  | 'equip_veil_sonar';

export type ShipLanternStyle =
  | 'amber'
  | 'stormglass_cyan'
  | 'aurora_emerald'
  | 'crimson_flare';

export type ShipWakeStyle = 'standard' | 'bioluminescent' | 'frost_mist';

export type ExtremeHazardKind =
  | 'rogue_current'
  | 'dense_fog'
  | 'ice_field'
  | 'maelstrom'
  | 'lightning_storm'
  | 'abyssal_waters';

export type MarineSpeciesId =
  | 'glacier_whale'
  | 'lantern_manta'
  | 'storm_barracuda'
  | 'abyssal_stalker'
  | 'frost_leviathan_ray'
  | 'aurora_jelly';

export type AncientPuzzleId = 'stormglass_lighthouse' | 'observatory_alignment';

export type MeridianRumorId =
  | 'rumor_stormglass_beacon'
  | 'rumor_frozen_borealis'
  | 'rumor_sunken_astrolabe'
  | 'rumor_last_horizon_rings';

export interface ExpeditionSupplyStock {
  food: number;
  water: number;
  repairKits: number;
  ammoCrates: number;
  medicalKits: number;
  divingCanisters: number;
}

export interface ExpeditionObjectiveState {
  id: string;
  label: string;
  completed: boolean;
}

export interface ExpeditionProgress {
  id: ExpeditionId;
  active: boolean;
  completed: boolean;
  claimed: boolean;
  failedCount: number;
  startedAtWorldDay: number;
  objectives: ExpeditionObjectiveState[];
}

export interface ShipCustomizationState {
  shipNameplate: string;
  lanternStyle: ShipLanternStyle;
  wakeStyle: ShipWakeStyle;
  equipmentCosmeticVisible: boolean;
}

export interface ObservatoryPuzzleState {
  solarRing: number; // 0..3 (target 2)
  tidalRing: number; // 0..3 (target 1)
  polarRing: number; // 0..3 (target 3)
  solved: boolean;
}

export interface MeridianWardenBossState {
  active: boolean;
  alive: boolean;
  x: number;
  z: number;
  heading: number;
  hp: number;
  maxHp: number;
  phase: 1 | 2 | 3;
  attackCooldown: number;
  lightningTelegraph: number; // 0..1
  hitFlash: number;
}

export interface MeridianState {
  discoveredMeridianZones: string[];
  unlockedRumors: MeridianRumorId[];
  observedWildlife: MarineSpeciesId[];
  supplies: ExpeditionSupplyStock;
  ownedEquipment: ShipEquipmentId[];
  equippedEquipment: ShipEquipmentId[];
  shipCustom: ShipCustomizationState;
  expeditions: Record<ExpeditionId, ExpeditionProgress>;
  activeExpeditionId: ExpeditionId | null;
  lighthouseActivated: boolean;
  observatoryPuzzle: ObservatoryPuzzleState;
  wardenDefeatedCount: number;
  supplyDrainAccumulator: number;
}

export interface ActiveHazardFeedback {
  kind: ExtremeHazardKind;
  name: string;
  severity: 'Advisory' | 'Danger' | 'Extreme';
  detail: string;
}

export interface MeridianHudSummary {
  inFarMeridian: boolean;
  activeExpeditionId: ExpeditionId | null;
  activeExpeditionTitle: string | null;
  activeExpeditionTarget: { x: number; z: number; label: string } | null;
  activeExpeditionProgressText: string | null;
  activeHazard: ActiveHazardFeedback | null;
  weatherWarning: string | null;
  sonarPing: { label: string; distance: number; bearing: number } | null;
  compassLandmark: { label: string; distance: number; bearing: number } | null;
  supplies: ExpeditionSupplyStock;
  lowSupplies: boolean;
  shipNameplate: string;
  equippedEquipmentCount: number;
  maxEquipmentSlots: number;
  discoveredCount: number;
  totalDiscoveries: number;
  wildlifeObservedCount: number;
  totalWildlife: number;
  expeditionsCompleted: number;
  wardenPos: {
    x: number;
    z: number;
    active: boolean;
    alive: boolean;
    hp: number;
    maxHp: number;
    phase: 1 | 2 | 3;
  };
}
