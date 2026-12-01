import type {
  ActiveNavalBattleSummary,
  BattleObjectiveKind,
  CommanderPersonalityId,
  FleetCommandId,
  FleetHudSummary,
  FleetShipRecord,
  FleetShipRole,
  FleetState,
  FortressId,
  FortressState,
  HarborBlockadeState,
  LegendaryWarshipId,
  NavalFormationId,
  TacticalContactHud,
  TerritoryControlState,
  TerritoryZoneId,
  WarCampaignMissionId,
  WarCampaignMissionProgress,
} from './fleetTypes';
import type { FactionId, PortId, ProgressionState, RegionId } from './types';

export const MAX_DEPLOYED_FLEET_SHIPS = 4;
export const MAX_OWNED_FLEET_SHIPS = 10;

/* ======================== 1. FLEET ROLES & LEGENDARY WARSHIPS ======================== */

export interface FleetRoleSpec {
  id: FleetShipRole;
  name: string;
  tagline: string;
  recruitCost: number;
  minLevel: number;
  maxHull: number;
  speed: number;
  firepower: number;
  durability: number; // 0..0.4
  crewRating: number;
  maxAmmo: number;
  maxSupply: number;
  cannonRange: number;
  reloadSec: number;
  hullColorHex: number;
  sailColorHex: number;
  trimColorHex: number;
  defaultNames: string[];
}

export const FLEET_ROLE_SPECS: Record<FleetShipRole, FleetRoleSpec> = {
  scout: {
    id: 'scout',
    name: 'Fleet Scout',
    tagline: 'Swift Reconnaissance & Flank Skirmisher',
    recruitCost: 260,
    minLevel: 1,
    maxHull: 110,
    speed: 22,
    firepower: 16,
    durability: 0.08,
    crewRating: 2,
    maxAmmo: 40,
    maxSupply: 18,
    cannonRange: 88,
    reloadSec: 3.1,
    hullColorHex: 0x3f2e22,
    sailColorHex: 0xe6f0f5,
    trimColorHex: 0x38bdf8,
    defaultNames: ['Sea Swift', 'Horizon Tern', 'Windcutter', 'Mist Runner'],
  },
  escort: {
    id: 'escort',
    name: 'Escort Brig',
    tagline: 'Convoy Protector & Anti-Raider Screen',
    recruitCost: 340,
    minLevel: 1,
    maxHull: 145,
    speed: 18,
    firepower: 22,
    durability: 0.14,
    crewRating: 3,
    maxAmmo: 50,
    maxSupply: 24,
    cannonRange: 96,
    reloadSec: 3.4,
    hullColorHex: 0x453123,
    sailColorHex: 0xf4ecd8,
    trimColorHex: 0x22c55e,
    defaultNames: ['Sea Sparrow', 'Harbor Ward', 'Gale Shield', 'Tide Sentinel'],
  },
  frigate: {
    id: 'frigate',
    name: 'Line Frigate',
    tagline: 'Balanced Broadside Warship',
    recruitCost: 560,
    minLevel: 2,
    maxHull: 205,
    speed: 17,
    firepower: 34,
    durability: 0.2,
    crewRating: 4,
    maxAmmo: 70,
    maxSupply: 28,
    cannonRange: 112,
    reloadSec: 3.6,
    hullColorHex: 0x2b2421,
    sailColorHex: 0xf1e5cc,
    trimColorHex: 0xf59e0b,
    defaultNames: ['Vanguard', 'Corsair Lance', 'Meridian Blade', 'Stormcrest'],
  },
  heavy_warship: {
    id: 'heavy_warship',
    name: 'Heavy Warship',
    tagline: 'Armored Siege & Line-of-Battle Hull',
    recruitCost: 880,
    minLevel: 3,
    maxHull: 310,
    speed: 13,
    firepower: 48,
    durability: 0.3,
    crewRating: 5,
    maxAmmo: 95,
    maxSupply: 32,
    cannonRange: 122,
    reloadSec: 4.3,
    hullColorHex: 0x1d1c22,
    sailColorHex: 0xe3d2b4,
    trimColorHex: 0xef4444,
    defaultNames: ['Iron Bastion', 'Broadside Monarch', 'Thunderkeep', 'Sea Rampart'],
  },
  supply_ship: {
    id: 'supply_ship',
    name: 'Fleet Supply Tender',
    tagline: 'Munitions, Field Repair & Cargo Support',
    recruitCost: 420,
    minLevel: 1,
    maxHull: 175,
    speed: 14,
    firepower: 12,
    durability: 0.16,
    crewRating: 3,
    maxAmmo: 120,
    maxSupply: 65,
    cannonRange: 74,
    reloadSec: 4.6,
    hullColorHex: 0x5c3e26,
    sailColorHex: 0xfaf0d7,
    trimColorHex: 0xfbbf24,
    defaultNames: ['Golden Cask', 'Harbor Mule', 'Provision Star', 'Crown Tender'],
  },
  special_flagship: {
    id: 'special_flagship',
    name: 'Admiralty Flagship',
    tagline: 'Prestigious Command Galleon with Aura',
    recruitCost: 1250,
    minLevel: 4,
    maxHull: 340,
    speed: 16,
    firepower: 52,
    durability: 0.32,
    crewRating: 5,
    maxAmmo: 110,
    maxSupply: 44,
    cannonRange: 128,
    reloadSec: 3.9,
    hullColorHex: 0x192536,
    sailColorHex: 0xfff3d1,
    trimColorHex: 0xd9a845,
    defaultNames: ['Sovereign Dawn', 'Sea Regent', 'Admiral Pride'],
  },
};

export const FLEET_ROLE_ORDER: FleetShipRole[] = [
  'scout',
  'escort',
  'frigate',
  'heavy_warship',
  'supply_ship',
  'special_flagship',
];

export interface LegendaryWarshipSpec {
  id: LegendaryWarshipId;
  name: string;
  role: FleetShipRole;
  title: string;
  strengths: string;
  weaknesses: string;
  acquisitionText: string;
  cost: number;
  minFleetLevel: number;
  requiredMissionId?: WarCampaignMissionId;
  maxHull: number;
  speed: number;
  firepower: number;
  durability: number;
  crewRating: number;
  maxAmmo: number;
  maxSupply: number;
  hullColorHex: number;
  sailColorHex: number;
  trimColorHex: number;
}

export const LEGENDARY_WARSHIPS: Record<LegendaryWarshipId, LegendaryWarshipSpec> = {
  iron_sovereign: {
    id: 'iron_sovereign',
    name: 'The Iron Sovereign',
    role: 'heavy_warship',
    title: 'Armored Siege Dreadnought',
    strengths: '380 Hull, 36% Armor Plating & 56 Siege Broadside Firepower.',
    weaknesses: 'Heavy draft (12.5 kn) and wider turning arc.',
    acquisitionText: 'Fleet Lv.2+ or Mission 3 (The Fortress of Ash) blueprint · 1,180g',
    cost: 1180,
    minFleetLevel: 2,
    maxHull: 380,
    speed: 12.5,
    firepower: 56,
    durability: 0.36,
    crewRating: 5,
    maxAmmo: 115,
    maxSupply: 36,
    hullColorHex: 0x1c2026,
    sailColorHex: 0xcbd5e1,
    trimColorHex: 0xd97706,
  },
  tempest: {
    id: 'tempest',
    name: 'The Tempest',
    role: 'scout',
    title: 'Storm-Sail Flanking Interceptor',
    strengths: '25 kn top speed, rapid flanking volleys & nimble rudder.',
    weaknesses: 'Lighter 165 Hull — vulnerable to sustained fortress fire.',
    acquisitionText: 'Fleet Lv.1+ or Mission 1 (The First Blockade) · 760g',
    cost: 760,
    minFleetLevel: 1,
    maxHull: 165,
    speed: 25,
    firepower: 32,
    durability: 0.14,
    crewRating: 4,
    maxAmmo: 65,
    maxSupply: 24,
    hullColorHex: 0x2c1b22,
    sailColorHex: 0xdc2626,
    trimColorHex: 0xf87171,
  },
  dread_veil: {
    id: 'dread_veil',
    name: 'The Dread Veil',
    role: 'frigate',
    title: 'Spectral Ghost-Fleet Frigate',
    strengths: '46 Ghostfire Broadsides, 19.5 kn speed & ambush demoralization.',
    weaknesses: 'Moderate 235 Hull & higher repair maintenance.',
    acquisitionText: 'Fleet Lv.2+ or Mission 4 (The Royal Armada) · 1,040g',
    cost: 1040,
    minFleetLevel: 2,
    maxHull: 235,
    speed: 19.5,
    firepower: 46,
    durability: 0.22,
    crewRating: 5,
    maxAmmo: 85,
    maxSupply: 30,
    hullColorHex: 0x122629,
    sailColorHex: 0x2dd4bf,
    trimColorHex: 0x34d399,
  },
  golden_empress: {
    id: 'golden_empress',
    name: 'The Golden Empress',
    role: 'supply_ship',
    title: 'Grand Merchant Command Flagship',
    strengths: '95 Fleet Supplies, 160 Munitions, field hull-patch aura & 250 Hull.',
    weaknesses: 'Modest 26 defensive broadside — needs escort in heavy fire.',
    acquisitionText: 'Fleet Lv.1+ or Mission 2 (The Fallen Convoy) · 920g',
    cost: 920,
    minFleetLevel: 1,
    maxHull: 250,
    speed: 16,
    firepower: 26,
    durability: 0.24,
    crewRating: 4,
    maxAmmo: 160,
    maxSupply: 95,
    hullColorHex: 0x4c2f17,
    sailColorHex: 0xfef3c7,
    trimColorHex: 0xfbbf24,
  },
  abyssal_crown: {
    id: 'abyssal_crown',
    name: 'The Abyssal Crown',
    role: 'special_flagship',
    title: 'First Dynasty Stormglass Warship',
    strengths: '330 Hull, 54 Long-Range Precision Cannons & 18.5 kn Stormglass speed.',
    weaknesses: 'Requires high Fleet Command Prestige (Fleet Lv.3+ or Campaign victory).',
    acquisitionText: 'Fleet Lv.3+ or Mission 6 (The Final Admiral) · 1,450g',
    cost: 1450,
    minFleetLevel: 3,
    maxHull: 330,
    speed: 18.5,
    firepower: 54,
    durability: 0.31,
    crewRating: 5,
    maxAmmo: 120,
    maxSupply: 52,
    hullColorHex: 0x0f293b,
    sailColorHex: 0xbae6fd,
    trimColorHex: 0x38bdf8,
  },
};

export const LEGENDARY_WARSHIP_ORDER: LegendaryWarshipId[] = [
  'iron_sovereign',
  'tempest',
  'dread_veil',
  'golden_empress',
  'abyssal_crown',
];

/* ======================== 2. TACTICAL COMMANDS, FORMATIONS & AI PERSONALITIES ======================== */

export interface FleetCommandSpec {
  id: FleetCommandId;
  label: string;
  shortLabel: string;
  description: string;
}

export const FLEET_COMMANDS: Record<FleetCommandId, FleetCommandSpec> = {
  follow: {
    id: 'follow',
    label: 'Follow My Ship',
    shortLabel: 'Follow',
    description: 'Allied ships sail in active formation around your flagship.',
  },
  hold: {
    id: 'hold',
    label: 'Hold Position',
    shortLabel: 'Hold',
    description: 'Vessels drop sail and guard their current maritime anchor.',
  },
  attack_target: {
    id: 'attack_target',
    label: 'Attack Target',
    shortLabel: 'Attack',
    description: 'Press broadside assault on the designated hostile warship or fortress.',
  },
  defend_target: {
    id: 'defend_target',
    label: 'Defend Target',
    shortLabel: 'Defend',
    description: 'Intercept hostiles threatening your flagship, port, or selected ally.',
  },
  escort: {
    id: 'escort',
    label: 'Escort Convoy',
    shortLabel: 'Escort',
    description: 'Maintain a tight protective screen around allied merchant ships.',
  },
  retreat: {
    id: 'retreat',
    label: 'Retreat & Regroup',
    shortLabel: 'Retreat',
    description: 'Disengage from enemy fire and withdraw toward Tortuga or safe water.',
  },
  patrol: {
    id: 'patrol',
    label: 'Patrol Waters',
    shortLabel: 'Patrol',
    description: 'Sweep a local defensive perimeter and fire on approaching raiders.',
  },
};

export const FLEET_COMMAND_ORDER: FleetCommandId[] = [
  'follow',
  'hold',
  'attack_target',
  'defend_target',
  'escort',
  'retreat',
  'patrol',
];

export interface NavalFormationSpec {
  id: NavalFormationId;
  name: string;
  shortName: string;
  description: string;
  tacticalEffect: string;
}

export const NAVAL_FORMATIONS: Record<NavalFormationId, NavalFormationSpec> = {
  line_ahead: {
    id: 'line_ahead',
    name: 'Line Ahead',
    shortName: 'Line Ahead',
    description: 'Ships sail astern in a single disciplined battle column.',
    tacticalEffect: 'Clean channel navigation & sequential broadsides.',
  },
  line_abreast: {
    id: 'line_abreast',
    name: 'Line Abreast',
    shortName: 'Line Abreast',
    description: 'Vessels advance side-by-side in a wide frontal sweep.',
    tacticalEffect: 'Wide blockade-breaking front & simultaneous bow charge.',
  },
  defensive_screen: {
    id: 'defensive_screen',
    name: 'Defensive Screen',
    shortName: 'Screen',
    description: 'Ships form a protective forward & flank arc shielding the flagship.',
    tacticalEffect: 'Absorbs incoming pressure & blocks flanking raiders.',
  },
  flanking: {
    id: 'flanking',
    name: 'Flanking Pincer',
    shortName: 'Flanking',
    description: 'Split port and starboard wings swing wide around enemy hulls.',
    tacticalEffect: 'Crossfire broadsides from opposing bearings (+12% crit angle).',
  },
  escort: {
    id: 'escort',
    name: 'Escort Diamond',
    shortName: 'Escort',
    description: 'Tight four-point protective diamond around merchant or command hulls.',
    tacticalEffect: 'Ideal for keeping convoy ships safe through contested waters.',
  },
  circular_defense: {
    id: 'circular_defense',
    name: 'Circular Defense',
    shortName: 'Circle',
    description: 'Vessels hold an all-around defensive ring facing outward.',
    tacticalEffect: '360-degree fire coverage when surrounded by enemy squadrons.',
  },
};

export const NAVAL_FORMATION_ORDER: NavalFormationId[] = [
  'line_ahead',
  'line_abreast',
  'defensive_screen',
  'flanking',
  'escort',
  'circular_defense',
];

export interface CommanderPersonalitySpec {
  id: CommanderPersonalityId;
  name: string;
  description: string;
  preferredRange: number;
  retreatHpRatio: number;
  flankBias: number;
  targetFlagshipWeight: number;
}

export const COMMANDER_PERSONALITIES: Record<CommanderPersonalityId, CommanderPersonalitySpec> = {
  aggressive: {
    id: 'aggressive',
    name: 'Aggressive Commander',
    description: 'Closes hard and focuses broadsides on the player flagship.',
    preferredRange: 44,
    retreatHpRatio: 0.14,
    flankBias: 0.25,
    targetFlagshipWeight: 1.6,
  },
  defensive: {
    id: 'defensive',
    name: 'Defensive Commander',
    description: 'Holds near allied fortresses or flagships and punishes close approaches.',
    preferredRange: 58,
    retreatHpRatio: 0.22,
    flankBias: 0.1,
    targetFlagshipWeight: 1.0,
  },
  tactical: {
    id: 'tactical',
    name: 'Tactical Commander',
    description: 'Swings wide to cross the T and flank formation edges.',
    preferredRange: 54,
    retreatHpRatio: 0.24,
    flankBias: 0.85,
    targetFlagshipWeight: 1.25,
  },
  cautious: {
    id: 'cautious',
    name: 'Cautious Commander',
    description: 'Keeps long cannon range and withdraws when hull falls below 42%.',
    preferredRange: 74,
    retreatHpRatio: 0.42,
    flankBias: 0.4,
    targetFlagshipWeight: 0.9,
  },
  escort: {
    id: 'escort',
    name: 'Escort Commander',
    description: 'Stays tightly bound to convoy or flagship hulls and intercepts threats.',
    preferredRange: 48,
    retreatHpRatio: 0.18,
    flankBias: 0.2,
    targetFlagshipWeight: 0.85,
  },
};

/** Compute formation target coordinate (x, z) for ship slot index around anchor (anchorX, anchorZ, heading) */
export function computeFormationSlotPosition(
  formation: NavalFormationId,
  anchorX: number,
  anchorZ: number,
  anchorHeading: number,
  slotIndex: number,
  totalSlots: number,
): { x: number; z: number } {
  const fwdX = Math.sin(anchorHeading);
  const fwdZ = Math.cos(anchorHeading);
  const rightX = Math.cos(anchorHeading);
  const rightZ = -Math.sin(anchorHeading);

  let localRight = 0;
  let localForward = 0;

  switch (formation) {
    case 'line_ahead': {
      // Ships trail cleanly astern of the flagship at 30m spacing
      localForward = -(slotIndex + 1) * 30;
      localRight = (slotIndex % 2 === 0 ? 1 : -1) * 4;
      break;
    }
    case 'line_abreast': {
      // Ships fan left and right abreast of the flagship
      const side = slotIndex % 2 === 0 ? -1 : 1;
      const tier = Math.floor(slotIndex / 2) + 1;
      localRight = side * tier * 32;
      localForward = -4 * tier;
      break;
    }
    case 'defensive_screen': {
      // Forward & bow-quarter screen protecting the flagship
      const offsets: Array<[number, number]> = [
        [-26, 26],
        [26, 26],
        [-38, -8],
        [38, -8],
      ];
      const [rx, fx] = offsets[slotIndex % offsets.length];
      localRight = rx;
      localForward = fx;
      break;
    }
    case 'flanking': {
      // Wide port/starboard pincer wings ahead and outward
      const side = slotIndex % 2 === 0 ? -1 : 1;
      const tier = Math.floor(slotIndex / 2) + 1;
      localRight = side * (36 + tier * 16);
      localForward = 24 - tier * 12;
      break;
    }
    case 'escort': {
      // Four-point escort diamond around the protected vessel
      const offsets: Array<[number, number]> = [
        [0, 32],
        [-28, 0],
        [28, 0],
        [0, -32],
      ];
      const [rx, fx] = offsets[slotIndex % offsets.length];
      localRight = rx;
      localForward = fx;
      break;
    }
    case 'circular_defense': {
      const count = Math.max(1, totalSlots);
      const ang = (slotIndex / count) * Math.PI * 2 + Math.PI * 0.25;
      const radius = 34;
      localRight = Math.cos(ang) * radius;
      localForward = Math.sin(ang) * radius;
      break;
    }
  }

  return {
    x: anchorX + rightX * localRight + fwdX * localForward,
    z: anchorZ + rightZ * localRight + fwdZ * localForward,
  };
}

/** Anti-overlap separation vector so allied/enemy ships don't stack or block the player */
export function computeShipSeparationVector(
  selfX: number,
  selfZ: number,
  neighbors: ReadonlyArray<{ x: number; z: number; minSep?: number }>,
): { sepX: number; sepZ: number } {
  let sepX = 0;
  let sepZ = 0;
  for (const n of neighbors) {
    const dx = selfX - n.x;
    const dz = selfZ - n.z;
    const dist = Math.hypot(dx, dz);
    const minSep = n.minSep ?? 22;
    if (dist > 0.01 && dist < minSep) {
      const push = ((minSep - dist) / minSep) * 1.4;
      sepX += (dx / dist) * push;
      sepZ += (dz / dist) * push;
    }
  }
  return { sepX, sepZ };
}

/** Distance-based AI tick interval for browser scalability (distant ships step slower) */
export function getFleetAiUpdateInterval(distToPlayer: number): number {
  if (distToPlayer < 130) return 0; // Full 60fps local tactical combat
  if (distToPlayer < 260) return 0.12; // Mid-range reduced cadence
  return 0.28; // Distant simplified fleet simulation
}

export interface FleetShipAiInput {
  x: number;
  z: number;
  heading: number;
  hp: number;
  maxHp: number;
  speed: number;
  cannonRange: number;
  fireCooldown: number;
  order: FleetCommandId;
  personality: CommanderPersonalityId;
  formationTargetX: number;
  formationTargetZ: number;
  holdX: number;
  holdZ: number;
  enemyTarget: { x: number; z: number; id: string } | null;
  escortTarget: { x: number; z: number } | null;
  safeHarborX: number;
  safeHarborZ: number;
  neighbors: ReadonlyArray<{ x: number; z: number; minSep?: number }>;
  elapsed: number;
  dt: number;
}

export interface FleetShipAiOutput {
  x: number;
  z: number;
  heading: number;
  speedNow: number;
  fireCooldown: number;
  wantsFire: boolean;
  fireTargetX: number;
  fireTargetZ: number;
  statusLabel: 'Engaging' | 'Escorting' | 'Retreating' | 'Holding' | 'Patrolling' | 'Deployed';
}

function wrapAngle(a: number): number {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

/** Deterministic finite-state / utility steering & firing step for allied and enemy fleet vessels */
export function stepFleetVesselAi(input: FleetShipAiInput): FleetShipAiOutput {
  const pSpec = COMMANDER_PERSONALITIES[input.personality];
  const hpRatio = input.maxHp > 0 ? input.hp / input.maxHp : 0;
  let goalX = input.formationTargetX;
  let goalZ = input.formationTargetZ;
  let desiredSpeed = input.speed;
  let statusLabel: FleetShipAiOutput['statusLabel'] = 'Deployed';
  let wantsFire = false;
  let fireTargetX = input.x;
  let fireTargetZ = input.z;

  const distEnemy = input.enemyTarget
    ? Math.hypot(input.enemyTarget.x - input.x, input.enemyTarget.z - input.z)
    : Infinity;

  const forcedRetreat =
    input.order === 'retreat' ||
    (input.order !== 'hold' && hpRatio < pSpec.retreatHpRatio && distEnemy < input.cannonRange * 1.4);

  if (forcedRetreat) {
    statusLabel = 'Retreating';
    goalX = input.safeHarborX;
    goalZ = input.safeHarborZ;
    desiredSpeed = input.speed * 1.05;
  } else if (input.order === 'hold') {
    statusLabel = 'Holding';
    goalX = input.holdX;
    goalZ = input.holdZ;
    const distHold = Math.hypot(goalX - input.x, goalZ - input.z);
    desiredSpeed = distHold > 14 ? input.speed * 0.72 : input.speed * 0.08;
  } else if (input.order === 'escort' && input.escortTarget) {
    statusLabel = 'Escorting';
    goalX = input.formationTargetX;
    goalZ = input.formationTargetZ;
    const distGoal = Math.hypot(goalX - input.x, goalZ - input.z);
    desiredSpeed = distGoal > 24 ? input.speed : input.speed * Math.max(0.28, distGoal / 24);
  } else if (input.order === 'patrol') {
    statusLabel = 'Patrolling';
    const patrolAngle = input.elapsed * 0.24;
    goalX = input.holdX + Math.cos(patrolAngle) * 58;
    goalZ = input.holdZ + Math.sin(patrolAngle) * 58;
    desiredSpeed = input.speed * 0.78;
  } else if ((input.order === 'attack_target' || input.order === 'defend_target') && input.enemyTarget) {
    statusLabel = 'Engaging';
    const dx = input.enemyTarget.x - input.x;
    const dz = input.enemyTarget.z - input.z;
    const bearingToEnemy = Math.atan2(dx, dz);
    const prefRange = pSpec.preferredRange;
    if (distEnemy > prefRange + 16) {
      // Advance with flank offset for tactical commanders
      const flankAng = bearingToEnemy + pSpec.flankBias * 0.42;
      goalX = input.x + Math.sin(flankAng) * 50;
      goalZ = input.z + Math.cos(flankAng) * 50;
    } else {
      // Orbit broadside around enemy target
      const orbitAng = bearingToEnemy + Math.PI * 0.52;
      goalX = input.enemyTarget.x + Math.sin(orbitAng) * prefRange;
      goalZ = input.enemyTarget.z + Math.cos(orbitAng) * prefRange;
    }
    desiredSpeed = input.speed * 0.92;
  } else {
    // 'follow' formation around flagship
    const distForm = Math.hypot(goalX - input.x, goalZ - input.z);
    desiredSpeed =
      distForm > 40 ? input.speed * 1.12 : distForm > 12 ? input.speed * 0.85 : input.speed * 0.22;
    statusLabel = distEnemy < input.cannonRange ? 'Engaging' : 'Deployed';
  }

  // Apply anti-overlap separation
  const sep = computeShipSeparationVector(input.x, input.z, input.neighbors);
  const steerDx = goalX - input.x + sep.sepX * 26;
  const steerDz = goalZ - input.z + sep.sepZ * 26;
  const steerDist = Math.hypot(steerDx, steerDz);

  let nextHeading = input.heading;
  if (steerDist > 1.5) {
    const desiredHeading = Math.atan2(steerDx, steerDz);
    const diff = wrapAngle(desiredHeading - input.heading);
    const maxTurn = (1.15 + (input.speed / 25) * 0.55) * input.dt;
    nextHeading = wrapAngle(input.heading + Math.max(-maxTurn, Math.min(maxTurn, diff)));
  }

  const speedNow = Math.max(0, desiredSpeed);
  const nextX = input.x + Math.sin(nextHeading) * speedNow * input.dt;
  const nextZ = input.z + Math.cos(nextHeading) * speedNow * input.dt;

  let nextCooldown = Math.max(0, input.fireCooldown - input.dt);
  if (!forcedRetreat && input.enemyTarget && distEnemy <= input.cannonRange && nextCooldown <= 0) {
    wantsFire = true;
    fireTargetX = input.enemyTarget.x;
    fireTargetZ = input.enemyTarget.z;
    nextCooldown = 3.6;
  }

  return {
    x: nextX,
    z: nextZ,
    heading: nextHeading,
    speedNow,
    fireCooldown: nextCooldown,
    wantsFire,
    fireTargetX,
    fireTargetZ,
    statusLabel,
  };
}

/* ======================== 3. COASTAL FORTRESSES, BLOCKADES & TERRITORY ======================== */

export const FORTRESS_ORDER: FortressId[] = [
  'fort_ashen_bastion',
  'fort_iron_shoal',
  'fort_crown_redoubt',
];

export function createInitialFortresses(): Record<FortressId, FortressState> {
  return {
    fort_ashen_bastion: {
      id: 'fort_ashen_bastion',
      name: 'Fortress of Ash',
      regionId: 'ashen_frontier',
      zoneId: 'ashen_reaches',
      x: -310,
      z: 350,
      landingX: -274,
      landingZ: 332,
      controllingFaction: 'royal_navy',
      batteries: [
        { id: 'ash_bat_n', label: 'North Sea Battery', offsetX: -14, offsetZ: -16, hp: 140, maxHp: 140, destroyed: false, fireCooldown: 2.0 },
        { id: 'ash_bat_e', label: 'Harbor Gate Battery', offsetX: 16, offsetZ: -4, hp: 140, maxHp: 140, destroyed: false, fireCooldown: 3.1 },
        { id: 'ash_bat_s', label: 'South Bastion Battery', offsetX: 2, offsetZ: 16, hp: 140, maxHp: 140, destroyed: false, fireCooldown: 4.0 },
      ],
      watchtowersAlive: 2,
      watchtowersMax: 2,
      wallIntegrity: 100,
      ammoDepotIntact: true,
      commandCenterHp: 220,
      commandCenterMaxHp: 220,
      garrisonRemaining: 3,
      commanderDefeated: false,
      captured: false,
      siegeTimesCompleted: 0,
    },
    fort_iron_shoal: {
      id: 'fort_iron_shoal',
      name: 'Iron Shoal Citadel',
      regionId: 'shattered_archipelago',
      zoneId: 'eastern_trade_lanes',
      x: 345,
      z: 215,
      landingX: 312,
      landingZ: 196,
      controllingFaction: 'royal_navy',
      batteries: [
        { id: 'shoal_bat_w', label: 'West Reef Battery', offsetX: -15, offsetZ: -10, hp: 130, maxHp: 130, destroyed: false, fireCooldown: 2.4 },
        { id: 'shoal_bat_s', label: 'Channel Gate Battery', offsetX: 14, offsetZ: -8, hp: 130, maxHp: 130, destroyed: false, fireCooldown: 3.3 },
        { id: 'shoal_bat_n', label: 'Citadel Keep Battery', offsetX: 0, offsetZ: 15, hp: 150, maxHp: 150, destroyed: false, fireCooldown: 4.2 },
      ],
      watchtowersAlive: 2,
      watchtowersMax: 2,
      wallIntegrity: 100,
      ammoDepotIntact: true,
      commandCenterHp: 200,
      commandCenterMaxHp: 200,
      garrisonRemaining: 3,
      commanderDefeated: false,
      captured: false,
      siegeTimesCompleted: 0,
    },
    fort_crown_redoubt: {
      id: 'fort_crown_redoubt',
      name: 'Bastion of the Strait',
      regionId: 'crownfall_coast',
      zoneId: 'crownfall_approaches',
      x: -335,
      z: -165,
      landingX: -302,
      landingZ: -148,
      controllingFaction: 'abyssal_order',
      batteries: [
        { id: 'crown_bat_e', label: 'East Strait Battery', offsetX: 16, offsetZ: -10, hp: 145, maxHp: 145, destroyed: false, fireCooldown: 2.2 },
        { id: 'crown_bat_s', label: 'Tidewall Battery', offsetX: -12, offsetZ: 14, hp: 145, maxHp: 145, destroyed: false, fireCooldown: 3.2 },
        { id: 'crown_bat_n', label: 'Outer Tower Battery', offsetX: -14, offsetZ: -14, hp: 145, maxHp: 145, destroyed: false, fireCooldown: 4.1 },
      ],
      watchtowersAlive: 2,
      watchtowersMax: 2,
      wallIntegrity: 100,
      ammoDepotIntact: true,
      commandCenterHp: 230,
      commandCenterMaxHp: 230,
      garrisonRemaining: 3,
      commanderDefeated: false,
      captured: false,
      siegeTimesCompleted: 0,
    },
  };
}

export function createInitialBlockades(): HarborBlockadeState[] {
  return [
    {
      id: 'blockade_skull_cove',
      portId: 'skull_island',
      zoneId: 'core_straits',
      enforcingFaction: 'royal_navy',
      active: true,
      label: 'Royal Navy Blockade of Golden Cove',
      x: 92,
      z: 96,
      shipsRequired: 3,
      shipsDefeated: 0,
      priceSurchargePct: 20,
      timesBroken: 0,
    },
    {
      id: 'blockade_palm_haven',
      portId: 'palm_haven',
      zoneId: 'eastern_trade_lanes',
      enforcingFaction: 'abyssal_order',
      active: true,
      label: 'Corsair Blockade of Palm Haven',
      x: 390,
      z: 65,
      shipsRequired: 3,
      shipsDefeated: 0,
      priceSurchargePct: 18,
      timesBroken: 0,
    },
    {
      id: 'blockade_crownfall',
      portId: 'crownfall',
      zoneId: 'crownfall_approaches',
      enforcingFaction: 'royal_navy',
      active: false,
      label: 'Strait Quarantine off Crownfall',
      x: -360,
      z: -95,
      shipsRequired: 4,
      shipsDefeated: 0,
      priceSurchargePct: 22,
      timesBroken: 0,
    },
  ];
}

export const TERRITORY_ZONE_ORDER: TerritoryZoneId[] = [
  'core_straits',
  'eastern_trade_lanes',
  'crownfall_approaches',
  'ashen_reaches',
];

export const PORT_TO_TERRITORY_ZONE: Record<PortId, TerritoryZoneId> = {
  tortuga: 'core_straits',
  skull_island: 'core_straits',
  misty_island: 'core_straits',
  forgotten_fortress: 'core_straits',
  palm_haven: 'eastern_trade_lanes',
  whispering_cove: 'eastern_trade_lanes',
  crownfall: 'crownfall_approaches',
  ashen_frontier: 'ashen_reaches',
  new_haven: 'eastern_trade_lanes',
};

export function createInitialTerritories(): Record<TerritoryZoneId, TerritoryControlState> {
  return {
    core_straits: {
      zoneId: 'core_straits',
      name: 'Tortuga & Core Straits',
      regionId: 'core_archipelago',
      controllingFaction: 'free_sailors',
      influence: { free_sailors: 58, royal_navy: 24, golden_trade: 14, abyssal_order: 4 },
      tradeDiscountPct: 5,
      dangerLevel: 'Low',
    },
    eastern_trade_lanes: {
      zoneId: 'eastern_trade_lanes',
      name: 'Eastern Trade Lanes',
      regionId: 'shattered_archipelago',
      controllingFaction: 'golden_trade',
      influence: { free_sailors: 18, royal_navy: 28, golden_trade: 42, abyssal_order: 12 },
      tradeDiscountPct: 4,
      dangerLevel: 'Contested',
    },
    crownfall_approaches: {
      zoneId: 'crownfall_approaches',
      name: 'Crownfall Approaches',
      regionId: 'crownfall_coast',
      controllingFaction: 'royal_navy',
      influence: { free_sailors: 12, royal_navy: 52, golden_trade: 22, abyssal_order: 14 },
      tradeDiscountPct: 0,
      dangerLevel: 'Contested',
    },
    ashen_reaches: {
      zoneId: 'ashen_reaches',
      name: 'Ashen Frontier Reaches',
      regionId: 'ashen_frontier',
      controllingFaction: 'royal_navy',
      influence: { free_sailors: 10, royal_navy: 48, golden_trade: 10, abyssal_order: 32 },
      tradeDiscountPct: 0,
      dangerLevel: 'High',
    },
  };
}

/* ======================== 4. NAVAL WAR CAMPAIGN: THE WAR OF THE SEVEN SEAS ======================== */

export interface WarCampaignMissionSpec {
  id: WarCampaignMissionId;
  number: number;
  title: string;
  subtitle: string;
  giver: string;
  briefing: string;
  objectiveKind: BattleObjectiveKind;
  objectiveText: string;
  zoneId: TerritoryZoneId;
  x: number;
  z: number;
  target: number;
  enemyCount: number;
  convoyCount: number;
  fortressId?: FortressId;
  blockadeId?: string;
  rewardGold: number;
  rewardXp: number;
  rewardFleetXp: number;
  rewardBlueprint?: LegendaryWarshipId;
  factionRepBoost: { factionId: FactionId; delta: number };
}

export const WAR_CAMPAIGN_MISSIONS: Record<WarCampaignMissionId, WarCampaignMissionSpec> = {
  war_m1_first_blockade: {
    id: 'war_m1_first_blockade',
    number: 1,
    title: 'Mission 1: The First Blockade',
    subtitle: 'Break the Disrupted Tortuga–Golden Cove Trade Lane',
    giver: 'Commodore Helena Vance',
    briefing: 'Royal Navy picket brigs have thrown an iron cordon across Golden Cove, choking Tortuga spice shipments. Deploy your fleet and shatter all 3 blockade warships.',
    objectiveKind: 'break_blockade',
    objectiveText: 'Sink 3 Blockade Warships off Golden Cove (92, 96)',
    zoneId: 'core_straits',
    x: 92,
    z: 96,
    target: 3,
    enemyCount: 3,
    convoyCount: 0,
    blockadeId: 'blockade_skull_cove',
    rewardGold: 460,
    rewardXp: 340,
    rewardFleetXp: 160,
    rewardBlueprint: 'tempest',
    factionRepBoost: { factionId: 'free_sailors', delta: 15 },
  },
  war_m2_fallen_convoy: {
    id: 'war_m2_fallen_convoy',
    number: 2,
    title: 'Mission 2: The Fallen Convoy',
    subtitle: 'Protect the Golden Trade Merchant Supply Fleet',
    giver: 'Factor Sterling of the Golden Trade',
    briefing: 'Raider frigates are closing on two laden merchantmen sailing toward Palm Haven. Order your fleet into Escort formation and eliminate the 3 attacking warships before the convoy sinks.',
    objectiveKind: 'protect_convoy',
    objectiveText: 'Defeat 3 Convoy Raiders while keeping at least 1 Merchant Ship afloat (280, 90)',
    zoneId: 'eastern_trade_lanes',
    x: 280,
    z: 90,
    target: 3,
    enemyCount: 3,
    convoyCount: 2,
    rewardGold: 620,
    rewardXp: 440,
    rewardFleetXp: 210,
    rewardBlueprint: 'golden_empress',
    factionRepBoost: { factionId: 'golden_trade', delta: 18 },
  },
  war_m3_fortress_ash: {
    id: 'war_m3_fortress_ash',
    number: 3,
    title: 'Mission 3: The Fortress of Ash',
    subtitle: 'Coastal Siege & Landing Assault on Ashen Bastion',
    giver: 'Quartermaster Briggs',
    briefing: 'The Royal Navy’s volcanic bastion controls the Ashen Reaches. Silence its 3 coastal cannon batteries with your fleet, then destroy or storm the Command Center on foot to claim the fortress!',
    objectiveKind: 'destroy_flagship',
    objectiveText: 'Neutralize Fortress of Ash Batteries & Capture/Destroy Command Center (-310, 350)',
    zoneId: 'ashen_reaches',
    x: -310,
    z: 350,
    target: 1,
    enemyCount: 2,
    convoyCount: 0,
    fortressId: 'fort_ashen_bastion',
    rewardGold: 860,
    rewardXp: 620,
    rewardFleetXp: 300,
    rewardBlueprint: 'iron_sovereign',
    factionRepBoost: { factionId: 'free_sailors', delta: 20 },
  },
  war_m4_royal_armada: {
    id: 'war_m4_royal_armada',
    number: 4,
    title: 'Mission 4: The Royal Armada',
    subtitle: 'Fleet Battle Against the Crownfall Battle Group',
    giver: 'Captain Adrian Vale',
    briefing: 'Four Royal Navy warships led by Rear Admiral Corvus have massed along the Crownfall Approaches. Coordinate flanking broadsides and eliminate the armada.',
    objectiveKind: 'eliminate_fleet',
    objectiveText: 'Defeat all 4 Royal Armada Warships (-260, -70)',
    zoneId: 'crownfall_approaches',
    x: -260,
    z: -70,
    target: 4,
    enemyCount: 4,
    convoyCount: 0,
    rewardGold: 980,
    rewardXp: 720,
    rewardFleetXp: 340,
    rewardBlueprint: 'dread_veil',
    factionRepBoost: { factionId: 'free_sailors', delta: 22 },
  },
  war_m5_broken_alliance: {
    id: 'war_m5_broken_alliance',
    number: 5,
    title: 'Mission 5: The Broken Alliance',
    subtitle: 'Defend Tortuga Harbor & Capture the Rogue Instigator',
    giver: 'Governor Bellamy',
    briefing: 'An Abyssal Order false-flag frigate is sowing war between the Free Sailors and Golden Trade right outside Tortuga Harbor! Sink its 2 escorts and disable/capture the instigator vessel.',
    objectiveKind: 'ship_capture',
    objectiveText: 'Defend Tortuga Approaches & Disable/Capture the Rogue Frigate (40, -140)',
    zoneId: 'core_straits',
    x: 40,
    z: -140,
    target: 3,
    enemyCount: 3,
    convoyCount: 1,
    rewardGold: 1120,
    rewardXp: 820,
    rewardFleetXp: 380,
    factionRepBoost: { factionId: 'golden_trade', delta: 24 },
  },
  war_m6_final_admiral: {
    id: 'war_m6_final_admiral',
    number: 6,
    title: 'Mission 6: The Final Admiral',
    subtitle: 'Decisive Battle Against Grand Admiral Blackwake',
    giver: 'Fleet Council of Tortuga',
    briefing: 'Grand Admiral Blackwake commands the last dread fleet off Iron Shoal. Lead your full allied squadron into the decisive engagement of the Great Naval Age and sink his flagship!',
    objectiveKind: 'destroy_flagship',
    objectiveText: 'Destroy Grand Admiral Blackwake’s Flagship & Escorts (240, 260)',
    zoneId: 'eastern_trade_lanes',
    x: 240,
    z: 260,
    target: 4,
    enemyCount: 4,
    convoyCount: 0,
    rewardGold: 1650,
    rewardXp: 1200,
    rewardFleetXp: 520,
    rewardBlueprint: 'abyssal_crown',
    factionRepBoost: { factionId: 'free_sailors', delta: 30 },
  },
};

export const WAR_CAMPAIGN_ORDER: WarCampaignMissionId[] = [
  'war_m1_first_blockade',
  'war_m2_fallen_convoy',
  'war_m3_fortress_ash',
  'war_m4_royal_armada',
  'war_m5_broken_alliance',
  'war_m6_final_admiral',
];

export function createInitialWarCampaign(): Record<WarCampaignMissionId, WarCampaignMissionProgress> {
  const out = {} as Record<WarCampaignMissionId, WarCampaignMissionProgress>;
  for (let i = 0; i < WAR_CAMPAIGN_ORDER.length; i++) {
    const id = WAR_CAMPAIGN_ORDER[i];
    const spec = WAR_CAMPAIGN_MISSIONS[id];
    out[id] = {
      id,
      unlocked: i === 0,
      active: false,
      completed: false,
      rewardClaimed: false,
      progress: 0,
      target: spec.target,
    };
  }
  return out;
}

export function createStarterEscortShip(): FleetShipRecord {
  const spec = FLEET_ROLE_SPECS.escort;
  return {
    id: 'fleet_starter_sparrow',
    name: 'HMS Sea Sparrow',
    catalogId: 'escort',
    role: 'escort',
    hull: spec.maxHull,
    maxHull: spec.maxHull,
    speed: spec.speed,
    firepower: spec.firepower,
    durability: spec.durability,
    crewRating: spec.crewRating,
    ammoReserve: spec.maxAmmo,
    maxAmmoReserve: spec.maxAmmo,
    supplyReserve: spec.maxSupply,
    maxSupplyReserve: spec.maxSupply,
    deployed: true,
    isFlagship: true,
    order: 'follow',
    status: 'Deployed',
    sunk: false,
    recoveryCost: 140,
    xp: 0,
    kills: 0,
    hullColorHex: spec.hullColorHex,
    sailColorHex: spec.sailColorHex,
    trimColorHex: spec.trimColorHex,
  };
}

export function createInitialFleetState(): FleetState {
  return {
    ships: [createStarterEscortShip()],
    activeFormation: 'defensive_screen',
    fleetCommand: 'follow',
    selectedTargetId: null,
    holdAnchorX: 0,
    holdAnchorZ: 0,
    fleetXp: 0,
    fleetLevel: 1,
    battlesWon: 0,
    fortressesCaptured: 0,
    blockadesBroken: 0,
    shipsCaptured: 0,
    fortresses: createInitialFortresses(),
    blockades: createInitialBlockades(),
    territories: createInitialTerritories(),
    warCampaign: createInitialWarCampaign(),
    activeWarMissionId: null,
    claimedWarRewardIds: [],
    unlockedBlueprints: [],
  };
}

/* ======================== 5. FLEET MANAGEMENT & LOGISTICS ACTIONS ======================== */

export function awardFleetXp(fleet: FleetState, xp: number): { leveledUp: boolean; newLevel: number } {
  const add = Math.max(0, Math.round(xp));
  fleet.fleetXp += add;
  const nextLevel = Math.min(10, 1 + Math.floor(fleet.fleetXp / 220));
  const leveledUp = nextLevel > fleet.fleetLevel;
  fleet.fleetLevel = nextLevel;
  return { leveledUp, newLevel: fleet.fleetLevel };
}

export function recruitFleetShip(
  progression: ProgressionState,
  role: FleetShipRole,
  customName?: string,
): { ok: boolean; ship?: FleetShipRecord; message: string } {
  const fleet = progression.fleet;
  const spec = FLEET_ROLE_SPECS[role];
  if (fleet.ships.length >= MAX_OWNED_FLEET_SHIPS) {
    return { ok: false, message: `Fleet roster full (${MAX_OWNED_FLEET_SHIPS} vessels maximum).` };
  }
  if (progression.level < spec.minLevel) {
    return { ok: false, message: `${spec.name} requires Captain Level ${spec.minLevel}.` };
  }
  if (progression.gold < spec.recruitCost) {
    return { ok: false, message: `Need ${spec.recruitCost} Gold to commission ${spec.name}.` };
  }

  progression.gold -= spec.recruitCost;
  const existingNames = new Set(fleet.ships.map((s) => s.name));
  const fallbackName =
    spec.defaultNames.find((n) => !existingNames.has(n)) ?? `${spec.name} #${fleet.ships.length + 1}`;
  const cleanName = (customName?.trim() || fallbackName).slice(0, 28);
  const deployedCount = fleet.ships.filter((s) => s.deployed && !s.sunk).length;
  const autoDeploy = deployedCount < MAX_DEPLOYED_FLEET_SHIPS;

  const ship: FleetShipRecord = {
    id: `fleet_${role}_${Date.now()}_${fleet.ships.length}`,
    name: cleanName,
    catalogId: role,
    role,
    hull: spec.maxHull,
    maxHull: spec.maxHull,
    speed: spec.speed,
    firepower: spec.firepower,
    durability: spec.durability,
    crewRating: spec.crewRating,
    ammoReserve: spec.maxAmmo,
    maxAmmoReserve: spec.maxAmmo,
    supplyReserve: spec.maxSupply,
    maxSupplyReserve: spec.maxSupply,
    deployed: autoDeploy,
    isFlagship: fleet.ships.every((s) => !s.isFlagship),
    order: fleet.fleetCommand,
    status: autoDeploy ? 'Deployed' : 'Ready',
    sunk: false,
    recoveryCost: Math.round(spec.recruitCost * 0.42),
    xp: 0,
    kills: 0,
    hullColorHex: spec.hullColorHex,
    sailColorHex: spec.sailColorHex,
    trimColorHex: spec.trimColorHex,
  };
  fleet.ships.push(ship);
  return {
    ok: true,
    ship,
    message: `Commissioned ${ship.name} (${spec.name})${autoDeploy ? ' — Deployed to active squadron!' : ' — Docked in reserve.'}`,
  };
}

export function commissionLegendaryWarship(
  progression: ProgressionState,
  legendaryId: LegendaryWarshipId,
): { ok: boolean; ship?: FleetShipRecord; message: string } {
  const fleet = progression.fleet;
  const spec = LEGENDARY_WARSHIPS[legendaryId];
  if (fleet.ships.some((s) => s.legendaryId === legendaryId)) {
    return { ok: false, message: `${spec.name} is already commissioned in your fleet.` };
  }
  if (fleet.ships.length >= MAX_OWNED_FLEET_SHIPS) {
    return { ok: false, message: `Fleet roster full (${MAX_OWNED_FLEET_SHIPS} vessels maximum).` };
  }
  const hasBlueprint = fleet.unlockedBlueprints.includes(legendaryId);
  if (!hasBlueprint && fleet.fleetLevel < spec.minFleetLevel) {
    return {
      ok: false,
      message: `Requires Fleet Level ${spec.minFleetLevel} or Campaign Blueprint for ${spec.name}.`,
    };
  }
  if (progression.gold < spec.cost) {
    return { ok: false, message: `Need ${spec.cost} Gold to commission ${spec.name}.` };
  }

  progression.gold -= spec.cost;
  const deployedCount = fleet.ships.filter((s) => s.deployed && !s.sunk).length;
  const autoDeploy = deployedCount < MAX_DEPLOYED_FLEET_SHIPS;
  const ship: FleetShipRecord = {
    id: `legendary_${legendaryId}`,
    name: spec.name,
    catalogId: legendaryId,
    role: spec.role,
    legendaryId,
    hull: spec.maxHull,
    maxHull: spec.maxHull,
    speed: spec.speed,
    firepower: spec.firepower,
    durability: spec.durability,
    crewRating: spec.crewRating,
    ammoReserve: spec.maxAmmo,
    maxAmmoReserve: spec.maxAmmo,
    supplyReserve: spec.maxSupply,
    maxSupplyReserve: spec.maxSupply,
    deployed: autoDeploy,
    isFlagship: true,
    order: fleet.fleetCommand,
    status: autoDeploy ? 'Deployed' : 'Ready',
    sunk: false,
    recoveryCost: Math.round(spec.cost * 0.3),
    xp: 0,
    kills: 0,
    hullColorHex: spec.hullColorHex,
    sailColorHex: spec.sailColorHex,
    trimColorHex: spec.trimColorHex,
  };
  for (const s of fleet.ships) s.isFlagship = false;
  fleet.ships.push(ship);
  return { ok: true, ship, message: `Legendary Warship Commissioned: ${spec.name}!` };
}

export function toggleDeployFleetShip(
  fleet: FleetState,
  shipId: string,
): { ok: boolean; message: string } {
  const ship = fleet.ships.find((s) => s.id === shipId);
  if (!ship) return { ok: false, message: 'Ship not found in fleet.' };
  if (ship.sunk) {
    return { ok: false, message: `${ship.name} is sunk — recover it from drydock first.` };
  }
  if (ship.deployed) {
    ship.deployed = false;
    ship.status = ship.hull < ship.maxHull * 0.65 ? 'Damaged' : 'Ready';
    return { ok: true, message: `${ship.name} stood down to harbor reserve.` };
  }
  const activeCount = fleet.ships.filter((s) => s.deployed && !s.sunk).length;
  if (activeCount >= MAX_DEPLOYED_FLEET_SHIPS) {
    return {
      ok: false,
      message: `Maximum ${MAX_DEPLOYED_FLEET_SHIPS} active fleet vessels may deploy at sea simultaneously.`,
    };
  }
  ship.deployed = true;
  ship.order = fleet.fleetCommand;
  ship.status = 'Deployed';
  return { ok: true, message: `${ship.name} deployed into active squadron!` };
}

export function assignFleetShipRole(
  fleet: FleetState,
  shipId: string,
  newRole: FleetShipRole,
): { ok: boolean; message: string } {
  const ship = fleet.ships.find((s) => s.id === shipId);
  if (!ship) return { ok: false, message: 'Ship not found.' };
  ship.role = newRole;
  const spec = FLEET_ROLE_SPECS[newRole];
  return { ok: true, message: `${ship.name} reassigned to ${spec.name} duty.` };
}

export function designateFleetFlagship(
  fleet: FleetState,
  shipId: string,
): { ok: boolean; message: string } {
  const ship = fleet.ships.find((s) => s.id === shipId);
  if (!ship) return { ok: false, message: 'Ship not found.' };
  if (ship.sunk) return { ok: false, message: 'Cannot designate a sunk vessel as fleet flagship.' };
  for (const s of fleet.ships) s.isFlagship = s.id === shipId;
  return { ok: true, message: `${ship.name} designated as Squadron Flagship!` };
}

export function dismissFleetShip(
  fleet: FleetState,
  shipId: string,
): { ok: boolean; message: string } {
  const idx = fleet.ships.findIndex((s) => s.id === shipId);
  if (idx < 0) return { ok: false, message: 'Ship not found.' };
  const target = fleet.ships[idx];
  if (target.legendaryId) {
    return {
      ok: false,
      message: `Legendary Warships like ${target.name} cannot be permanently scrapped (stand down instead).`,
    };
  }
  fleet.ships.splice(idx, 1);
  if (target.isFlagship && fleet.ships.length > 0) {
    const next = fleet.ships.find((s) => !s.sunk) ?? fleet.ships[0];
    next.isFlagship = true;
  }
  return { ok: true, message: `${target.name} released from fleet commission.` };
}

export function computeFleetRepairCost(ship: FleetShipRecord): { gold: number; missingHull: number } {
  const missingHull = Math.max(0, Math.round(ship.maxHull - ship.hull));
  if (missingHull <= 0) return { gold: 0, missingHull: 0 };
  const gold = Math.max(18, Math.round(missingHull * 0.85));
  return { gold, missingHull };
}

/** Repair damaged fleet vessel (consumes real Gold; never auto-heals for free) */
export function repairFleetShip(
  progression: ProgressionState,
  shipId: string,
): { ok: boolean; costGold: number; message: string } {
  const ship = progression.fleet.ships.find((s) => s.id === shipId);
  if (!ship) return { ok: false, costGold: 0, message: 'Ship not found.' };
  if (ship.sunk) {
    return { ok: false, costGold: 0, message: `${ship.name} is sunk — use Drydock Recovery.` };
  }
  const { gold, missingHull } = computeFleetRepairCost(ship);
  if (missingHull <= 0 && ship.ammoReserve >= ship.maxAmmoReserve && ship.supplyReserve >= ship.maxSupplyReserve) {
    return { ok: false, costGold: 0, message: `${ship.name} is already at 100% battle readiness.` };
  }
  const totalCost = Math.max(15, gold + (ship.ammoReserve < ship.maxAmmoReserve ? 15 : 0));
  if (progression.gold < totalCost) {
    return { ok: false, costGold: totalCost, message: `Need ${totalCost} Gold to repair & rearm ${ship.name}.` };
  }
  progression.gold -= totalCost;
  ship.hull = ship.maxHull;
  ship.ammoReserve = ship.maxAmmoReserve;
  ship.supplyReserve = ship.maxSupplyReserve;
  ship.status = ship.deployed ? 'Deployed' : 'Ready';
  return {
    ok: true,
    costGold: totalCost,
    message: `${ship.name} fully repaired & rearmed (-${totalCost}g).`,
  };
}

/** Record fleet ship loss cleanly; legendary vessels are preserved in damaged recovery dock */
export function recordFleetShipSunk(
  fleet: FleetState,
  shipId: string,
): { sunkNow: boolean; isLegendary: boolean; shipName: string } {
  const ship = fleet.ships.find((s) => s.id === shipId);
  if (!ship || ship.sunk) return { sunkNow: false, isLegendary: false, shipName: ship?.name ?? '' };
  ship.hull = 0;
  ship.sunk = true;
  ship.deployed = false;
  ship.status = 'Sunk';
  return { sunkNow: true, isLegendary: Boolean(ship.legendaryId), shipName: ship.name };
}

/** Recover a sunk fleet ship from drydock for salvage fee (prevents duplicate ownership) */
export function recoverSunkFleetShip(
  progression: ProgressionState,
  shipId: string,
): { ok: boolean; costGold: number; message: string } {
  const ship = progression.fleet.ships.find((s) => s.id === shipId);
  if (!ship) return { ok: false, costGold: 0, message: 'Ship not found.' };
  if (!ship.sunk) return { ok: false, costGold: 0, message: `${ship.name} is afloat.` };
  const cost = Math.max(60, ship.recoveryCost);
  if (progression.gold < cost) {
    return { ok: false, costGold: cost, message: `Need ${cost} Gold for drydock salvage of ${ship.name}.` };
  }
  progression.gold -= cost;
  ship.sunk = false;
  ship.hull = Math.round(ship.maxHull * 0.75);
  ship.ammoReserve = Math.round(ship.maxAmmoReserve * 0.75);
  ship.supplyReserve = Math.round(ship.maxSupplyReserve * 0.75);
  ship.status = 'Damaged';
  return {
    ok: true,
    costGold: cost,
    message: `${ship.name} raised and refitted at drydock (75% Hull, -${cost}g).`,
  };
}

export function issueFleetCommand(
  fleet: FleetState,
  command: FleetCommandId,
  options?: { shipId?: string; targetId?: string | null; anchorX?: number; anchorZ?: number },
): { ok: boolean; affectedCount: number; message: string } {
  const spec = FLEET_COMMANDS[command];
  if (options?.targetId !== undefined) {
    fleet.selectedTargetId = options.targetId;
  }
  if (typeof options?.anchorX === 'number' && typeof options?.anchorZ === 'number') {
    fleet.holdAnchorX = options.anchorX;
    fleet.holdAnchorZ = options.anchorZ;
  }

  let affected = 0;
  if (options?.shipId) {
    const ship = fleet.ships.find((s) => s.id === options.shipId && !s.sunk);
    if (!ship) return { ok: false, affectedCount: 0, message: 'Selected vessel is unavailable.' };
    ship.order = command;
    ship.status =
      command === 'hold'
        ? 'Holding'
        : command === 'retreat'
          ? 'Retreating'
          : command === 'escort'
            ? 'Escorting'
            : command === 'patrol'
              ? 'Patrolling'
              : command === 'attack_target'
                ? 'Engaging'
                : 'Deployed';
    affected = 1;
    return { ok: true, affectedCount: 1, message: `${ship.name} ordered: ${spec.label}.` };
  }

  fleet.fleetCommand = command;
  for (const ship of fleet.ships) {
    if (!ship.deployed || ship.sunk) continue;
    ship.order = command;
    ship.status =
      command === 'hold'
        ? 'Holding'
        : command === 'retreat'
          ? 'Retreating'
          : command === 'escort'
            ? 'Escorting'
            : command === 'patrol'
              ? 'Patrolling'
              : command === 'attack_target'
                ? 'Engaging'
                : 'Deployed';
    affected += 1;
  }
  return {
    ok: true,
    affectedCount: affected,
    message:
      affected > 0
        ? `Fleet Order Issued: ${spec.label} (${affected} active vessel${affected > 1 ? 's' : ''}).`
        : `Default Fleet Order set to ${spec.label} (deploy vessels to execute at sea).`,
  };
}

export function setNavalFormation(
  fleet: FleetState,
  formation: NavalFormationId,
): { ok: boolean; message: string } {
  if (!(formation in NAVAL_FORMATIONS)) return { ok: false, message: 'Unknown formation.' };
  fleet.activeFormation = formation;
  return {
    ok: true,
    message: `Squadron Formation: ${NAVAL_FORMATIONS[formation].name} — ${NAVAL_FORMATIONS[formation].tacticalEffect}`,
  };
}

/* ======================== 6. FORTRESS SIEGE, BLOCKADE & TERRITORY LOGIC ======================== */

export function getFortressOperationalRange(fort: FortressState): number {
  // Watchtowers expand early targeting range from 125m up to 165m
  return 125 + fort.watchtowersAlive * 20;
}

export function isFortressLandingAvailable(fort: FortressState): boolean {
  const aliveBatteries = fort.batteries.filter((b) => !b.destroyed).length;
  return !fort.captured && (aliveBatteries <= 1 || fort.wallIntegrity <= 55);
}

export function damageFortressBattery(
  fort: FortressState,
  batteryId: string,
  rawDamage: number,
): { hit: boolean; destroyedNow: boolean; allBatteriesDown: boolean; wallDrop: number } {
  const bat = fort.batteries.find((b) => b.id === batteryId);
  if (!bat || bat.destroyed || fort.captured) {
    return { hit: false, destroyedNow: false, allBatteriesDown: false, wallDrop: 0 };
  }
  bat.hp = Math.max(0, Math.round(bat.hp - Math.max(1, rawDamage)));
  let destroyedNow = false;
  let wallDrop = 4;
  if (bat.hp <= 0) {
    bat.destroyed = true;
    destroyedNow = true;
    wallDrop = 20;
    if (fort.watchtowersAlive > 0 && fort.batteries.filter((b) => b.destroyed).length >= 2) {
      fort.watchtowersAlive = Math.max(0, fort.watchtowersAlive - 1);
    }
  }
  fort.wallIntegrity = Math.max(10, fort.wallIntegrity - wallDrop);
  const allBatteriesDown = fort.batteries.every((b) => b.destroyed);
  return { hit: true, destroyedNow, allBatteriesDown, wallDrop };
}

export function detonateFortressAmmoDepot(fort: FortressState): {
  detonatedNow: boolean;
  bonusDamage: number;
} {
  if (!fort.ammoDepotIntact || fort.captured) return { detonatedNow: false, bonusDamage: 0 };
  fort.ammoDepotIntact = false;
  const bonusDamage = 85;
  fort.wallIntegrity = Math.max(0, fort.wallIntegrity - 28);
  fort.commandCenterHp = Math.max(20, fort.commandCenterHp - bonusDamage);
  for (const bat of fort.batteries) {
    if (!bat.destroyed) {
      bat.hp = Math.max(0, bat.hp - 50);
      if (bat.hp <= 0) bat.destroyed = true;
    }
  }
  return { detonatedNow: true, bonusDamage };
}

export function damageFortressCommandCenter(
  fort: FortressState,
  rawDamage: number,
): { hit: boolean; capturedNow: boolean } {
  if (fort.captured) return { hit: false, capturedNow: false };
  // Defensive walls mitigate damage until batteries are weakened
  const aliveBats = fort.batteries.filter((b) => !b.destroyed).length;
  const mitigation = aliveBats >= 2 ? 0.55 : aliveBats === 1 ? 0.78 : 1.0;
  const eff = Math.max(1, Math.round(rawDamage * mitigation));
  fort.commandCenterHp = Math.max(0, fort.commandCenterHp - eff);
  if (fort.commandCenterHp <= 0) {
    fort.captured = true;
    fort.commanderDefeated = true;
    fort.garrisonRemaining = 0;
    fort.controllingFaction = 'free_sailors';
    fort.siegeTimesCompleted += 1;
    return { hit: true, capturedNow: true };
  }
  return { hit: true, capturedNow: false };
}

export function completeFortressLandingCapture(
  progression: ProgressionState,
  fortressId: FortressId,
): { capturedNow: boolean; rewardGold: number; rewardXp: number; message: string } {
  const fort = progression.fleet.fortresses[fortressId];
  if (!fort || fort.captured) {
    return { capturedNow: false, rewardGold: 0, rewardXp: 0, message: 'Fortress already secured.' };
  }
  fort.captured = true;
  fort.commanderDefeated = true;
  fort.garrisonRemaining = 0;
  fort.commandCenterHp = 0;
  for (const b of fort.batteries) {
    b.hp = 0;
    b.destroyed = true;
  }
  fort.controllingFaction = 'free_sailors';
  fort.siegeTimesCompleted += 1;
  progression.fleet.fortressesCaptured += 1;
  shiftTerritoryInfluence(progression.fleet, fort.zoneId, 'free_sailors', 32);

  const rewardKey = `fortress_first_${fortressId}`;
  const isFirst = !progression.fleet.claimedWarRewardIds.includes(rewardKey);
  if (isFirst) progression.fleet.claimedWarRewardIds.push(rewardKey);

  const rewardGold = isFirst ? 680 : 240;
  const rewardXp = isFirst ? 480 : 180;
  progression.gold += rewardGold;
  progression.xp += rewardXp;
  progression.society.profile.totalGoldEarned += rewardGold;
  awardFleetXp(progression.fleet, isFirst ? 220 : 85);

  return {
    capturedNow: true,
    rewardGold,
    rewardXp,
    message: `${fort.name} Captured! Territory shifted to Free Sailors (+${rewardGold}g, +${rewardXp} XP).`,
  };
}

/** Shift faction influence in a strategic sea zone and recalculate controller + economy perk */
export function shiftTerritoryInfluence(
  fleet: FleetState,
  zoneId: TerritoryZoneId,
  factionId: FactionId,
  delta: number,
): { newController: FactionId; controllerChanged: boolean } {
  const zone = fleet.territories[zoneId];
  const prevController = zone.controllingFaction;
  const clampedDelta = Math.max(-40, Math.min(45, Math.round(delta)));
  zone.influence[factionId] = Math.max(0, Math.min(100, zone.influence[factionId] + clampedDelta));

  // Slightly reduce competing factions proportionally to keep total balanced around 100
  if (clampedDelta > 0) {
    const others = (['free_sailors', 'royal_navy', 'golden_trade', 'abyssal_order'] as FactionId[]).filter(
      (f) => f !== factionId,
    );
    const share = Math.max(1, Math.round(clampedDelta / others.length));
    for (const o of others) {
      zone.influence[o] = Math.max(0, zone.influence[o] - share);
    }
  }

  let topFaction: FactionId = factionId;
  let topScore = -1;
  let secondScore = -1;
  for (const f of ['free_sailors', 'royal_navy', 'golden_trade', 'abyssal_order'] as FactionId[]) {
    const sc = zone.influence[f];
    if (sc > topScore) {
      secondScore = topScore;
      topScore = sc;
      topFaction = f;
    } else if (sc > secondScore) {
      secondScore = sc;
    }
  }

  zone.controllingFaction = topFaction;
  zone.tradeDiscountPct = topFaction === 'free_sailors' || topFaction === 'golden_trade' ? 6 : 0;
  zone.dangerLevel =
    topFaction === 'abyssal_order'
      ? 'High'
      : topScore - secondScore < 14
        ? 'Contested'
        : topFaction === 'royal_navy'
          ? 'Contested'
          : 'Low';

  return {
    newController: topFaction,
    controllerChanged: topFaction !== prevController,
  };
}

/** Economic impact of active Harbor Blockades & Regional Territory Control (bounded, never breaks anti-arbitrage) */
export function getNavalWarPortEconomyModifier(
  fleet: FleetState | undefined,
  portId: PortId,
): { priceMultiplier: number; blockaded: boolean; blockadeLabel: string | null; controllerFaction: FactionId | null } {
  if (!fleet) {
    return { priceMultiplier: 1.0, blockaded: false, blockadeLabel: null, controllerFaction: null };
  }
  const activeBlockade = fleet.blockades.find((b) => b.active && b.portId === portId);
  const zoneId = PORT_TO_TERRITORY_ZONE[portId];
  const territory = fleet.territories[zoneId];

  let mult = 1.0;
  if (activeBlockade) {
    mult *= 1 + activeBlockade.priceSurchargePct / 100;
  }
  if (territory) {
    if (territory.controllingFaction === 'golden_trade' || territory.controllingFaction === 'free_sailors') {
      mult *= 1 - territory.tradeDiscountPct / 100;
    } else if (territory.controllingFaction === 'abyssal_order') {
      mult *= 1.08;
    }
  }

  return {
    priceMultiplier: Math.max(0.84, Math.min(1.26, mult)),
    blockaded: Boolean(activeBlockade),
    blockadeLabel: activeBlockade?.label ?? null,
    controllerFaction: territory?.controllingFaction ?? null,
  };
}

export function recordBlockadeShipDefeated(
  progression: ProgressionState,
  blockadeId: string,
): { brokenNow: boolean; rewardGold: number; rewardXp: number } {
  const b = progression.fleet.blockades.find((item) => item.id === blockadeId);
  if (!b || !b.active) return { brokenNow: false, rewardGold: 0, rewardXp: 0 };
  b.shipsDefeated = Math.min(b.shipsRequired, b.shipsDefeated + 1);
  if (b.shipsDefeated >= b.shipsRequired) {
    b.active = false;
    b.timesBroken += 1;
    progression.fleet.blockadesBroken += 1;
    shiftTerritoryInfluence(progression.fleet, b.zoneId, 'free_sailors', 24);
    const rewardKey = `blockade_first_${b.id}`;
    const isFirst = !progression.fleet.claimedWarRewardIds.includes(rewardKey);
    if (isFirst) progression.fleet.claimedWarRewardIds.push(rewardKey);
    const rewardGold = isFirst ? 340 : 120;
    const rewardXp = isFirst ? 240 : 90;
    progression.gold += rewardGold;
    progression.xp += rewardXp;
    progression.society.profile.totalGoldEarned += rewardGold;
    awardFleetXp(progression.fleet, isFirst ? 130 : 45);
    return { brokenNow: true, rewardGold, rewardXp };
  }
  return { brokenNow: false, rewardGold: 0, rewardXp: 0 };
}

/* ======================== 7. WAR OF THE SEVEN SEAS CAMPAIGN PROGRESSION ======================== */

export function startWarCampaignMission(
  progression: ProgressionState,
  missionId: WarCampaignMissionId,
): { ok: boolean; spec: WarCampaignMissionSpec; message: string } {
  const spec = WAR_CAMPAIGN_MISSIONS[missionId];
  const prog = progression.fleet.warCampaign[missionId];
  if (!prog.unlocked) {
    return {
      ok: false,
      spec,
      message: `Complete the prior Naval War Campaign mission to unlock ${spec.title}.`,
    };
  }
  for (const id of WAR_CAMPAIGN_ORDER) {
    progression.fleet.warCampaign[id].active = id === missionId;
  }
  prog.progress = 0;
  progression.fleet.activeWarMissionId = missionId;
  return {
    ok: true,
    spec,
    message: `${spec.title} Launched! ${spec.objectiveText}`,
  };
}

export function advanceWarCampaignMission(
  progression: ProgressionState,
  missionId: WarCampaignMissionId,
  amount = 1,
): {
  progressed: boolean;
  completedNow: boolean;
  rewardGold: number;
  rewardXp: number;
  unlockedBlueprint?: LegendaryWarshipId;
  nextMissionTitle?: string;
} {
  const spec = WAR_CAMPAIGN_MISSIONS[missionId];
  const prog = progression.fleet.warCampaign[missionId];
  if (!prog || !prog.active) {
    return { progressed: false, completedNow: false, rewardGold: 0, rewardXp: 0 };
  }
  prog.progress = Math.min(prog.target, prog.progress + Math.max(1, Math.floor(amount)));
  if (prog.progress < prog.target) {
    return { progressed: true, completedNow: false, rewardGold: 0, rewardXp: 0 };
  }

  prog.active = false;
  prog.completed = true;
  if (progression.fleet.activeWarMissionId === missionId) {
    progression.fleet.activeWarMissionId = null;
  }
  progression.fleet.battlesWon += 1;

  // Unlock next campaign mission in sequence
  const idx = WAR_CAMPAIGN_ORDER.indexOf(missionId);
  let nextMissionTitle: string | undefined;
  if (idx >= 0 && idx + 1 < WAR_CAMPAIGN_ORDER.length) {
    const nextId = WAR_CAMPAIGN_ORDER[idx + 1];
    progression.fleet.warCampaign[nextId].unlocked = true;
    nextMissionTitle = WAR_CAMPAIGN_MISSIONS[nextId].title;
  }

  // Anti-duplicate reward enforcement
  const rewardKey = `war_mission_${missionId}`;
  let rewardGold = 0;
  let rewardXp = 0;
  let unlockedBlueprint: LegendaryWarshipId | undefined;
  if (!prog.rewardClaimed && !progression.fleet.claimedWarRewardIds.includes(rewardKey)) {
    prog.rewardClaimed = true;
    progression.fleet.claimedWarRewardIds.push(rewardKey);
    rewardGold = spec.rewardGold;
    rewardXp = spec.rewardXp;
    progression.gold += rewardGold;
    progression.xp += rewardXp;
    progression.society.profile.totalGoldEarned += rewardGold;
    awardFleetXp(progression.fleet, spec.rewardFleetXp);
    shiftTerritoryInfluence(progression.fleet, spec.zoneId, spec.factionRepBoost.factionId, 28);
    if (spec.rewardBlueprint && !progression.fleet.unlockedBlueprints.includes(spec.rewardBlueprint)) {
      progression.fleet.unlockedBlueprints.push(spec.rewardBlueprint);
      unlockedBlueprint = spec.rewardBlueprint;
    }
  }

  return {
    progressed: true,
    completedNow: true,
    rewardGold,
    rewardXp,
    unlockedBlueprint,
    nextMissionTitle,
  };
}

/* ======================== 8. HUD SUMMARY & SAVE SANITIZATION ======================== */

export function buildFleetHudSummary(
  fleet: FleetState,
  tacticalContacts: TacticalContactHud[],
  activeBattle: ActiveNavalBattleSummary | null,
  nearestFortress: FortressState | null,
): FleetHudSummary {
  const deployedCount = fleet.ships.filter((s) => s.deployed && !s.sunk).length;
  const selectedContact = tacticalContacts.find((c) => c.id === fleet.selectedTargetId) ?? null;
  const activeBlockadesCount = fleet.blockades.filter((b) => b.active).length;
  const warCampaignCompletedCount = WAR_CAMPAIGN_ORDER.filter(
    (id) => fleet.warCampaign[id]?.completed,
  ).length;

  return {
    deployedCount,
    maxDeployed: MAX_DEPLOYED_FLEET_SHIPS,
    ownedCount: fleet.ships.length,
    fleetLevel: fleet.fleetLevel,
    fleetXp: fleet.fleetXp,
    activeFormation: fleet.activeFormation,
    fleetCommand: fleet.fleetCommand,
    selectedTargetId: fleet.selectedTargetId,
    selectedTargetName: selectedContact?.name ?? null,
    activeBattle,
    activeFortressSiege: nearestFortress
      ? {
          fortressId: nearestFortress.id,
          name: nearestFortress.name,
          batteriesAlive: nearestFortress.batteries.filter((b) => !b.destroyed).length,
          batteriesTotal: nearestFortress.batteries.length,
          wallIntegrity: nearestFortress.wallIntegrity,
          commandCenterHp: nearestFortress.commandCenterHp,
          commandCenterMaxHp: nearestFortress.commandCenterMaxHp,
          garrisonRemaining: nearestFortress.garrisonRemaining,
          landingAvailable: isFortressLandingAvailable(nearestFortress),
          captured: nearestFortress.captured,
        }
      : null,
    tacticalContacts,
    activeBlockadesCount,
    warCampaignCompletedCount,
    totalWarCampaignMissions: WAR_CAMPAIGN_ORDER.length,
  };
}

/** Safely migrate & sanitize V1–V12 saves into V13 FleetState without losing any data */
export function sanitizeFleetState(raw: Partial<FleetState> | undefined): FleetState {
  const base = createInitialFleetState();
  if (!raw || typeof raw !== 'object') return base;

  const ships: FleetShipRecord[] = Array.isArray(raw.ships) && raw.ships.length > 0
    ? raw.ships
        .filter((s): s is FleetShipRecord => Boolean(s && typeof s.id === 'string' && typeof s.name === 'string'))
        .slice(0, MAX_OWNED_FLEET_SHIPS)
        .map((s) => {
          const role: FleetShipRole = s.role in FLEET_ROLE_SPECS ? s.role : 'escort';
          const roleSpec = FLEET_ROLE_SPECS[role];
          const maxHull = typeof s.maxHull === 'number' && s.maxHull >= 60 ? Math.round(s.maxHull) : roleSpec.maxHull;
          const hull = typeof s.hull === 'number' && Number.isFinite(s.hull)
            ? Math.max(0, Math.min(maxHull, Math.round(s.hull)))
            : maxHull;
          const sunk = Boolean(s.sunk || hull <= 0);
          return {
            ...s,
            role,
            catalogId: s.catalogId ?? role,
            hull: sunk ? 0 : hull,
            maxHull,
            speed: typeof s.speed === 'number' && Number.isFinite(s.speed) ? s.speed : roleSpec.speed,
            firepower: typeof s.firepower === 'number' && Number.isFinite(s.firepower) ? s.firepower : roleSpec.firepower,
            durability: typeof s.durability === 'number' && Number.isFinite(s.durability) ? s.durability : roleSpec.durability,
            crewRating: typeof s.crewRating === 'number' ? Math.max(1, Math.min(5, Math.round(s.crewRating))) : roleSpec.crewRating,
            ammoReserve: typeof s.ammoReserve === 'number' ? Math.max(0, Math.round(s.ammoReserve)) : roleSpec.maxAmmo,
            maxAmmoReserve: typeof s.maxAmmoReserve === 'number' ? Math.max(20, Math.round(s.maxAmmoReserve)) : roleSpec.maxAmmo,
            supplyReserve: typeof s.supplyReserve === 'number' ? Math.max(0, Math.round(s.supplyReserve)) : roleSpec.maxSupply,
            maxSupplyReserve: typeof s.maxSupplyReserve === 'number' ? Math.max(10, Math.round(s.maxSupplyReserve)) : roleSpec.maxSupply,
            deployed: sunk ? false : Boolean(s.deployed),
            isFlagship: Boolean(s.isFlagship),
            order: s.order in FLEET_COMMANDS ? s.order : 'follow',
            status: sunk ? 'Sunk' : s.status ?? (s.deployed ? 'Deployed' : 'Ready'),
            sunk,
            recoveryCost: typeof s.recoveryCost === 'number' ? Math.max(50, Math.round(s.recoveryCost)) : 140,
            xp: typeof s.xp === 'number' ? Math.max(0, Math.round(s.xp)) : 0,
            kills: typeof s.kills === 'number' ? Math.max(0, Math.round(s.kills)) : 0,
            hullColorHex: typeof s.hullColorHex === 'number' ? s.hullColorHex : roleSpec.hullColorHex,
            sailColorHex: typeof s.sailColorHex === 'number' ? s.sailColorHex : roleSpec.sailColorHex,
            trimColorHex: typeof s.trimColorHex === 'number' ? s.trimColorHex : roleSpec.trimColorHex,
          };
        })
    : base.ships;

  // Enforce deployed cap cleanly
  let deployedSeen = 0;
  for (const s of ships) {
    if (s.deployed) {
      deployedSeen += 1;
      if (deployedSeen > MAX_DEPLOYED_FLEET_SHIPS) {
        s.deployed = false;
        s.status = 'Ready';
      }
    }
  }

  const fortresses = { ...base.fortresses };
  if (raw.fortresses && typeof raw.fortresses === 'object') {
    for (const fId of FORTRESS_ORDER) {
      const rf = raw.fortresses[fId];
      if (!rf) continue;
      fortresses[fId] = {
        ...base.fortresses[fId],
        ...rf,
        batteries: Array.isArray(rf.batteries) && rf.batteries.length === base.fortresses[fId].batteries.length
          ? rf.batteries.map((b, i) => ({ ...base.fortresses[fId].batteries[i], ...b }))
          : base.fortresses[fId].batteries,
      };
    }
  }

  const blockades = Array.isArray(raw.blockades) && raw.blockades.length > 0
    ? base.blockades.map((b) => {
        const match = raw.blockades?.find((rb) => rb && rb.id === b.id);
        return match ? { ...b, ...match } : b;
      })
    : base.blockades;

  const territories = { ...base.territories };
  if (raw.territories && typeof raw.territories === 'object') {
    for (const zId of TERRITORY_ZONE_ORDER) {
      const rt = raw.territories[zId];
      if (!rt) continue;
      territories[zId] = {
        ...base.territories[zId],
        ...rt,
        influence: {
          ...base.territories[zId].influence,
          ...(rt.influence ?? {}),
        },
      };
    }
  }

  const warCampaign = { ...base.warCampaign };
  if (raw.warCampaign && typeof raw.warCampaign === 'object') {
    for (const mId of WAR_CAMPAIGN_ORDER) {
      const rm = raw.warCampaign[mId];
      if (!rm) continue;
      warCampaign[mId] = { ...base.warCampaign[mId], ...rm };
    }
  }

  const fleetXp = typeof raw.fleetXp === 'number' && Number.isFinite(raw.fleetXp) ? Math.max(0, Math.round(raw.fleetXp)) : 0;
  const fleetLevel = Math.min(10, Math.max(1, 1 + Math.floor(fleetXp / 220)));

  return {
    ships,
    activeFormation: raw.activeFormation && raw.activeFormation in NAVAL_FORMATIONS ? raw.activeFormation : base.activeFormation,
    fleetCommand: raw.fleetCommand && raw.fleetCommand in FLEET_COMMANDS ? raw.fleetCommand : base.fleetCommand,
    selectedTargetId: typeof raw.selectedTargetId === 'string' ? raw.selectedTargetId : null,
    holdAnchorX: typeof raw.holdAnchorX === 'number' && Number.isFinite(raw.holdAnchorX) ? raw.holdAnchorX : 0,
    holdAnchorZ: typeof raw.holdAnchorZ === 'number' && Number.isFinite(raw.holdAnchorZ) ? raw.holdAnchorZ : 0,
    fleetXp,
    fleetLevel,
    battlesWon: typeof raw.battlesWon === 'number' ? Math.max(0, Math.floor(raw.battlesWon)) : 0,
    fortressesCaptured: typeof raw.fortressesCaptured === 'number' ? Math.max(0, Math.floor(raw.fortressesCaptured)) : 0,
    blockadesBroken: typeof raw.blockadesBroken === 'number' ? Math.max(0, Math.floor(raw.blockadesBroken)) : 0,
    shipsCaptured: typeof raw.shipsCaptured === 'number' ? Math.max(0, Math.floor(raw.shipsCaptured)) : 0,
    fortresses,
    blockades,
    territories,
    warCampaign,
    activeWarMissionId:
      raw.activeWarMissionId && raw.activeWarMissionId in WAR_CAMPAIGN_MISSIONS ? raw.activeWarMissionId : null,
    claimedWarRewardIds: Array.isArray(raw.claimedWarRewardIds)
      ? raw.claimedWarRewardIds.filter((id): id is string => typeof id === 'string')
      : [],
    unlockedBlueprints: Array.isArray(raw.unlockedBlueprints)
      ? raw.unlockedBlueprints.filter((id): id is LegendaryWarshipId => id in LEGENDARY_WARSHIPS)
      : [],
  };
}
