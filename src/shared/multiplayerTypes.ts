import type {
  AchievementId,
  CannonAmmoType,
  FactionId,
  IslandId,
  ShipClassId,
  WeatherKind,
} from '../game/types';

export type SessionVisibility = 'public' | 'private';

export type CrewRoleMp =
  | 'captain'
  | 'gunner'
  | 'repairer'
  | 'navigator'
  | 'crew_member';

export type ShipStationId =
  | 'none'
  | 'helm'
  | 'cannon_port'
  | 'cannon_starboard'
  | 'repair';

export type PlayerAnimState =
  | 'idle'
  | 'walk'
  | 'sprint'
  | 'swim'
  | 'dive'
  | 'attack'
  | 'helm'
  | 'cannon';

export interface PlayerAccountProfile {
  playerId: string;
  username: string;
  captainName: string;
  isGuest: boolean;
  level: number;
  xp: number;
  gold: number;
  planks: number;
  cannonballs: number;
  chainShot: number;
  incendiaryShot: number;
  heavyShot: number;
  provisions: number;
  ownedShipClasses: ShipClassId[];
  activeShipClass: ShipClassId;
  ownedCosmetics: string[];
  achievements: AchievementId[];
  factionReputation: Record<FactionId, number>;
  notoriety: number;
  completedVoyages: string[];
  discoveredIslands: IslandId[];
  createdAt: number;
  updatedAt: number;
}

export interface AuthSessionResponse {
  token: string;
  profile: PlayerAccountProfile;
  guestNotice?: string;
}

export interface OceanSessionSummary {
  sessionId: string;
  name: string;
  visibility: SessionVisibility;
  inviteCode?: string;
  playerCount: number;
  maxPlayers: number;
  crewCount: number;
  hostCaptainName: string;
  weather: WeatherKind;
  createdAt: number;
}

export interface CrewMemberInfo {
  playerId: string;
  captainName: string;
  level: number;
  role: CrewRoleMp;
  connected: boolean;
  station: ShipStationId;
}

export interface CrewState {
  crewId: string;
  name: string;
  captainId: string;
  shipId: string;
  maxMembers: number;
  activeVoyageId: string;
  sharedGoldPool: number;
  members: CrewMemberInfo[];
}

export interface NetPlayerState {
  playerId: string;
  captainName: string;
  level: number;
  isGuest: boolean;
  crewId: string | null;
  role: CrewRoleMp;
  x: number;
  y: number;
  z: number;
  heading: number;
  anim: PlayerAnimState;
  hp: number;
  maxHp: number;
  alive: boolean;
  aboardShipId: string | null;
  station: ShipStationId;
  connected: boolean;
  outfitId: string;
}

export interface NetShipState {
  shipId: string;
  name: string;
  crewId: string;
  ownerPlayerId: string;
  shipClass: ShipClassId;
  x: number;
  z: number;
  heading: number;
  speed: number;
  sailTarget: number;
  sailDeployment: number;
  anchorDropped: boolean;
  hull: number;
  maxHull: number;
  leaks: number;
  waterLevel: number;
  fireLevel: number;
  sailIntegrity: number;
  sunk: boolean;
  helmOperatorId: string | null;
  portCannonOperatorId: string | null;
  starboardCannonOperatorId: string | null;
  lastPortFireAt: number;
  lastStarboardFireAt: number;
  cargoPlanks: number;
  cargoCannonballs: number;
  flagColorHex: string;
  sailColorHex: string;
  hullColorHex: string;
}

export interface NetProjectileEvent {
  projectileId: string;
  shipId: string;
  shooterId: string;
  side: 'port' | 'starboard';
  ammoType: CannonAmmoType;
  originX: number;
  originY: number;
  originZ: number;
  vx: number;
  vy: number;
  vz: number;
  firedAt: number;
}

export interface NetCombatHitEvent {
  attackerId: string;
  attackerName: string;
  targetType: 'ship' | 'player';
  targetId: string;
  damage: number;
  ammoType?: CannonAmmoType;
  remainingHp: number;
  leaksOpened?: number;
  fireAdded?: number;
  sunk?: boolean;
  x: number;
  y: number;
  z: number;
}

export interface NetTreasureSpotState {
  spotId: string;
  islandId: IslandId;
  x: number;
  z: number;
  tierName: string;
  goldValue: number;
  claimedByPlayerId: string | null;
  claimedByName: string | null;
  claimedAt: number | null;
}

export interface NetChatMessage {
  id: string;
  channel: 'session' | 'crew' | 'system';
  senderId: string;
  senderName: string;
  text: string;
  timestamp: number;
}

export interface NetTradeOffer {
  tradeId: string;
  fromPlayerId: string;
  fromCaptainName: string;
  toPlayerId: string;
  toCaptainName: string;
  offerGold: number;
  offerPlanks: number;
  offerCannonballs: number;
  requestGold: number;
  requestPlanks: number;
  requestCannonballs: number;
  status: 'pending' | 'accepted' | 'cancelled' | 'rejected';
  createdAt: number;
}

export interface SessionSnapshotPayload {
  session: OceanSessionSummary;
  selfPlayerId: string;
  profile: PlayerAccountProfile;
  players: NetPlayerState[];
  ships: NetShipState[];
  crews: CrewState[];
  treasures: NetTreasureSpotState[];
  trades: NetTradeOffer[];
  recentChat: NetChatMessage[];
  windAngle: number;
  weather: WeatherKind;
  timeOfDay: number;
  serverTime: number;
}

export interface WorldDeltaPayload {
  serverTime: number;
  windAngle: number;
  weather: WeatherKind;
  timeOfDay: number;
  players: NetPlayerState[];
  ships: NetShipState[];
  crews: CrewState[];
}

/* ======================== CLIENT -> SERVER INTENTS ======================== */

export type ClientMessage =
  | { type: 'auth'; token: string; sessionId: string; inviteCode?: string }
  | {
      type: 'player:move';
      x: number;
      y: number;
      z: number;
      heading: number;
      anim: PlayerAnimState;
      aboardShipId: string | null;
      seq: number;
    }
  | {
      type: 'ship:station_claim';
      shipId: string;
      station: Exclude<ShipStationId, 'none'>;
    }
  | { type: 'ship:station_release' }
  | {
      type: 'ship:control_input';
      shipId: string;
      sailDelta?: number;
      sailTarget?: number;
      steerInput?: number; // -1..1
      toggleAnchor?: boolean;
    }
  | {
      type: 'ship:cannon_fire';
      shipId: string;
      side: 'port' | 'starboard';
      ammoType: CannonAmmoType;
      aimYawOffset: number;
      aimPitch: number;
    }
  | { type: 'ship:repair'; shipId: string }
  | { type: 'ship:bail'; shipId: string }
  | { type: 'ship:extinguish'; shipId: string }
  | { type: 'ship:board_attempt'; targetShipId: string }
  | { type: 'combat:melee_attack'; targetPlayerId: string }
  | { type: 'crew:join'; crewId: string }
  | { type: 'crew:leave' }
  | { type: 'crew:assign_role'; targetPlayerId: string; role: CrewRoleMp }
  | { type: 'crew:kick'; targetPlayerId: string }
  | { type: 'crew:select_voyage'; voyageId: string }
  | { type: 'treasure:claim'; spotId: string }
  | { type: 'economy:supply_buy'; kind: 'planks' | 'cannonballs' | 'provisions' | 'chain' | 'incendiary' | 'heavy' }
  | {
      type: 'trade:offer';
      requestId: string;
      toPlayerId: string;
      offerGold: number;
      offerPlanks: number;
      offerCannonballs: number;
      requestGold: number;
      requestPlanks: number;
      requestCannonballs: number;
    }
  | { type: 'trade:accept'; tradeId: string; requestId: string }
  | { type: 'trade:cancel'; tradeId: string }
  | { type: 'chat:send'; channel: 'session' | 'crew'; text: string }
  | { type: 'player:report'; targetPlayerId: string; reason: string }
  | { type: 'ping'; clientTime: number };

/* ======================== SERVER -> CLIENT BROADCASTS ======================== */

export type ServerMessage =
  | { type: 'session:snapshot'; payload: SessionSnapshotPayload }
  | { type: 'world:delta'; payload: WorldDeltaPayload }
  | { type: 'profile:updated'; profile: PlayerAccountProfile }
  | { type: 'projectile:spawned'; projectile: NetProjectileEvent }
  | { type: 'combat:hit'; hit: NetCombatHitEvent }
  | { type: 'ship:sunk'; shipId: string; shipName: string; attackerName: string; bountyGold: number }
  | {
      type: 'treasure:claimed';
      spotId: string;
      claimedByPlayerId: string;
      claimedByName: string;
      goldAwarded: number;
      crewBonusEach: number;
    }
  | { type: 'crew:updated'; crews: CrewState[]; ships: NetShipState[] }
  | { type: 'trade:updated'; trades: NetTradeOffer[]; notice?: string }
  | { type: 'chat:message'; message: NetChatMessage }
  | { type: 'action:rejected'; code: string; reason: string }
  | { type: 'pong'; clientTime: number; serverTime: number };

export const MP_CONSTANTS = {
  MAX_SESSION_PLAYERS: 8,
  MAX_CREW_SIZE: 4,
  SERVER_TICK_HZ: 20,
  CLIENT_MOVE_HZ: 15,
  INTEREST_RADIUS_METERS: 340,
  BOARDING_MAX_DISTANCE: 26,
  TREASURE_CLAIM_DISTANCE: 14,
  MELEE_MAX_DISTANCE: 4.5,
  MAX_PLAYER_SPEED_MPS: 18.5,
  CHAT_MAX_LENGTH: 200,
  CANNON_COOLDOWN_MS: 2200,
} as const;
