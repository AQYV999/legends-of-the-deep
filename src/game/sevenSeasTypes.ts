import type { FactionId, IslandId, PortId, RegionId, TradeGoodId } from './types';

export type SevenSeaId =
  | 'crown_sea'
  | 'freewater_expanse'
  | 'golden_reach'
  | 'frostbound_sea'
  | 'stormglass_sea'
  | 'sunken_realm'
  | 'abyssal_frontier';

export type PoliticalPowerId =
  | 'crown_of_crownfall'
  | 'free_port_confederation'
  | 'golden_merchant_league'
  | 'northern_dominion'
  | 'abyssal_order'
  | 'pirate_lords'
  | 'sunken_legacy';

export type PoliticalRelationStatus =
  | 'ALLIED'
  | 'FRIENDLY'
  | 'NEUTRAL'
  | 'TENSE'
  | 'HOSTILE'
  | 'AT_WAR';

export type DiplomaticActionId =
  | 'request_audience'
  | 'negotiate_trade'
  | 'request_safe_passage'
  | 'offer_military_aid'
  | 'mediate_dispute'
  | 'support_alliance'
  | 'refuse_demand'
  | 'request_reward'
  | 'deliver_documents'
  | 'negotiate_exchange';

export type TreatyType =
  | 'trade_agreement'
  | 'non_aggression'
  | 'naval_access'
  | 'military_cooperation'
  | 'anti_piracy'
  | 'exploration_agreement';

export type MaritimeLegalStatus =
  | 'authorized_captain'
  | 'privateer'
  | 'independent_pirate'
  | 'wanted_outlaw'
  | 'diplomatic_envoy';

export type AccordChapterId =
  | 'accord_ch1_divided_ocean'
  | 'accord_ch2_price_of_trade'
  | 'accord_ch3_northern_accord'
  | 'accord_ch4_free_port_crisis'
  | 'accord_ch5_abyssal_secret'
  | 'accord_ch6_war_of_crowns'
  | 'accord_ch7_seven_seas_accord';

export type AccordChoiceId =
  | 'choice_a_crown_vs_freeports'
  | 'choice_b_golden_route'
  | 'choice_c_northern_sovereignty'
  | 'choice_d_ancient_knowledge'
  | 'choice_e_peace_vs_alliance';

export type AccordEndingId =
  | 'the_great_accord'
  | 'the_age_of_empires'
  | 'the_free_ocean'
  | 'the_shattered_seas'
  | 'the_forgotten_peace';

export type PoliticalConflictKind =
  | 'regional_blockade'
  | 'convoy_warfare'
  | 'territorial_defense'
  | 'diplomatic_escort'
  | 'armistice_enforcement'
  | 'declaration_of_war';

export interface SevenSeaSpec {
  id: SevenSeaId;
  numeral: string;
  name: string;
  subtitle: string;
  controllingPowerId: PoliticalPowerId;
  secondaryPowerId?: PoliticalPowerId;
  capitalName: string;
  capitalPortId: PortId | null;
  mappedRegionIds: RegionId[];
  islandIds: IslandId[];
  portIds: PortId[];
  centerX: number;
  centerZ: number;
  radius: number;
  territoryHex: string;
  accentHex: string;
  cultureSummary: string;
  politicalIdentity: string;
  uniqueShipClass: string;
  localConflictSummary: string;
  regionalStoryline: string;
  exports: TradeGoodId[];
  imports: TradeGoodId[];
}

export interface PoliticalPowerSpec {
  id: PoliticalPowerId;
  name: string;
  shortName: string;
  linkedFactionId: FactionId | null;
  homeSeaId: SevenSeaId;
  emblemKind: 'crown' | 'compass_rose' | 'scales' | 'frost_shield' | 'abyss_eye' | 'crossed_cutlasses' | 'trident_seal';
  flagPrimaryHex: string;
  flagAccentHex: string;
  mainSettlement: string;
  leaderId: string;
  leadershipStyle: string;
  interests: string[];
  militaryPresence: string;
  tradingSpecialties: string;
  summary: string;
  isAncientLegacy?: boolean;
}

export interface SevenSeasLeaderSpec {
  id: string;
  name: string;
  title: string;
  powerId: PoliticalPowerId;
  seaId: SevenSeaId;
  homePortId: PortId | null;
  personality: string;
  background: string;
  regionalGoals: string;
  storyRelevance: string;
  greetingNeutral: string;
  greetingFriendly: string;
  greetingHostile: string;
  portraitBgHex: string;
  portraitAccentHex: string;
  coatHex: string;
  allyLeaderIds: string[];
  rivalLeaderIds: string[];
}

export interface PowerRelationshipRecord {
  pairKey: string; // canonical sorted "powerA__powerB"
  powerA: PoliticalPowerId;
  powerB: PoliticalPowerId;
  score: number; // -100..+100
  status: PoliticalRelationStatus;
  lastReason: string;
  updatedDay: number;
}

export interface DiplomaticLogEntry {
  id: string;
  worldDay: number;
  title: string;
  detail: string;
  tone: 'positive' | 'negative' | 'neutral' | 'treaty' | 'war';
}

export interface ActiveTreatyRecord {
  id: string;
  type: TreatyType;
  title: string;
  powerA: PoliticalPowerId;
  powerB: PoliticalPowerId;
  signedDay: number;
  reviewDay: number;
  active: boolean;
  violated: boolean;
  conditions: string;
  benefitSummary: string;
  violationPenalty: string;
}

export interface RegionalWorldState {
  seaId: SevenSeaId;
  commercialActivity: number; // -30..+40 (affects stock & prosperity)
  patrolDensity: number; // 0..100 (high during war/imperial ending)
  stability: number; // 0..100
  restrictedAccess: boolean; // unlocked via diplomacy / Naval Access treaty
  activeConflictLabel: string | null;
  lastChangeReason: string;
}

export interface InternationalTradeContractSpec {
  id: string;
  title: string;
  fromSeaId: SevenSeaId;
  toSeaId: SevenSeaId;
  fromPortId: PortId;
  toPortId: PortId;
  sponsorPowerId: PoliticalPowerId;
  goodId: TradeGoodId;
  requiredQty: number;
  rewardGold: number;
  rewardXp: number;
  repBonus: number;
  summary: string;
}

export interface PoliticalConflictSpec {
  id: string;
  kind: PoliticalConflictKind;
  title: string;
  seaId: SevenSeaId;
  aggressorPowerId: PoliticalPowerId;
  defenderPowerId: PoliticalPowerId;
  targetPortId: PortId | null;
  x: number;
  z: number;
  rewardGold: number;
  rewardXp: number;
  description: string;
  causeSummary: string;
  outcomeSummary: string;
}

export interface AccordObjectiveSpec {
  id: string;
  label: string;
  actionHint: string;
  seaId: SevenSeaId;
}

export interface AccordChapterSpec {
  id: AccordChapterId;
  number: number;
  title: string;
  seaId: SevenSeaId;
  summary: string;
  objectives: AccordObjectiveSpec[];
  choiceId?: AccordChoiceId;
  rewardGold: number;
  rewardXp: number;
}

export interface AccordChoiceOption {
  id: string;
  label: string;
  sublabel: string;
  favoredPowerId: PoliticalPowerId;
  opposedPowerId: PoliticalPowerId;
  endingWeight: AccordEndingId;
  consequenceSummary: string;
}

export interface AccordChoiceSpec {
  id: AccordChoiceId;
  chapterId: AccordChapterId;
  code: string;
  title: string;
  prompt: string;
  options: [AccordChoiceOption, AccordChoiceOption];
}

export interface AccordEndingSpec {
  id: AccordEndingId;
  code: string;
  title: string;
  subtitle: string;
  epilogue: string;
  worldEffects: string[];
  tradeMultiplier: number;
  patrolShift: number;
  stabilityShift: number;
  rewardTitleId: string;
}

export interface PoliticalLegacyMetrics {
  kingdomsAssisted: PoliticalPowerId[];
  treatiesNegotiated: number;
  conflictsResolved: number;
  tradeAgreementsCompleted: number;
  harborsProtected: number;
  regionalDiscoveries: SevenSeaId[];
  factionAlliances: number;
  politicalChoicesCount: number;
}

export interface SevenSeasState {
  schemaVersion: 1;
  discoveredSeas: SevenSeaId[];
  relationships: Record<string, PowerRelationshipRecord>;
  leaderTrust: Record<string, number>; // -100..+100 per leaderId
  audiencesGranted: string[]; // leaderIds
  safePassagePowers: PoliticalPowerId[];
  diplomaticEnvoyUntilDay: number;
  treaties: ActiveTreatyRecord[];
  regionalState: Record<SevenSeaId, RegionalWorldState>;
  activeTradeContractId: string | null;
  completedTradeContractIds: string[];
  resolvedConflictIds: string[];
  activeWarPairs: string[]; // canonical pairKeys in formal war
  accordChapterNumber: number; // 1..7
  accordCompletedObjectives: string[];
  accordClaimedChapters: AccordChapterId[];
  accordChoices: Partial<Record<AccordChoiceId, { optionId: string; label: string; consequence: string; decidedDay: number }>>;
  accordCompleted: boolean;
  accordEndingId: AccordEndingId | null;
  legacy: PoliticalLegacyMetrics;
  diplomaticLog: DiplomaticLogEntry[];
}

export interface SevenSeasHudSummary {
  currentSeaId: SevenSeaId;
  currentSeaName: string;
  currentSeaAccentHex: string;
  controllingPowerName: string;
  legalStatus: MaritimeLegalStatus;
  legalStatusLabel: string;
  activeTreatiesCount: number;
  activeWarsCount: number;
  discoveredSeasCount: number;
  accordChapterNumber: number;
  accordChapterTitle: string;
  accordCompleted: boolean;
  accordEndingTitle: string | null;
  nextObjectiveLabel: string | null;
}
