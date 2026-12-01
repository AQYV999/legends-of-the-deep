import { ABYSSAL_LAIR, ISLANDS, WORLD_RADIUS } from './constants';
import type { OceanEventKind, ProgressionState } from './types';

export const SHIPWRECK_NAMES = [
  'Wreck of the Golden Hind',
  'Sunken Brig "Silver Gull"',
  'Hulk of the Black Albatross',
  'Shattered Galleon "Mariner’s Pride"',
  'Derelict Sloop "Cursed Tide"',
] as const;

/** Safe pre-vetted open-sea shipwreck coordinates far outside all islands & harbors */
export const SHIPWRECK_ANCHORS: ReadonlyArray<{ x: number; z: number; name: string }> = [
  { x: 54, z: 96, name: SHIPWRECK_NAMES[0] },
  { x: -94, z: 86, name: SHIPWRECK_NAMES[1] },
  { x: 92, z: 215, name: SHIPWRECK_NAMES[2] },
  { x: -98, z: 222, name: SHIPWRECK_NAMES[3] },
  { x: 2, z: 112, name: SHIPWRECK_NAMES[4] },
];

/** Check if an ocean coordinate is safely clear of all islands and Tortuga Harbor */
export function isSafeOpenSeaPoint(x: number, z: number, extraMargin = 32): boolean {
  if (Math.hypot(x, z) > WORLD_RADIUS - 55) return false;
  // Never spawn inside Tortuga Harbor safe zone
  if (Math.hypot(x, z) < 78) return false;
  for (const isl of ISLANDS) {
    if (Math.hypot(x - isl.x, z - isl.z) < isl.radius + extraMargin) {
      return false;
    }
  }
  return true;
}

/**
 * Find a safe open-sea spawn point ahead/around the player's ship without colliding with islands or harbors.
 */
export function findSafeOpenSeaSpawn(
  shipX: number,
  shipZ: number,
  shipHeading: number,
  minDist = 88,
  maxDist = 148,
  seedAngleOffset = 0,
): { x: number; z: number } | null {
  const angleCandidates = [0, 0.35, -0.35, 0.72, -0.72, 1.15, -1.15, 1.8, -1.8, Math.PI];
  const distMid = (minDist + maxDist) * 0.5;
  const distSteps = [distMid, maxDist, minDist];

  for (const dist of distSteps) {
    for (const offset of angleCandidates) {
      const a = shipHeading + seedAngleOffset + offset;
      const cx = shipX + Math.sin(a) * dist;
      const cz = shipZ + Math.cos(a) * dist;
      if (isSafeOpenSeaPoint(cx, cz, 34)) {
        return { x: Number(cx.toFixed(1)), z: Number(cz.toFixed(1)) };
      }
    }
  }

  // Fallback to a guaranteed open-sea anchor that isn't right on top of the ship
  for (const anchor of SHIPWRECK_ANCHORS) {
    if (Math.hypot(anchor.x - shipX, anchor.z - shipZ) >= 65) {
      return { x: anchor.x, z: anchor.z };
    }
  }
  return null;
}

export interface EventRollContext {
  playerLevel: number;
  treasureCount: number;
  isNightOrFog: boolean;
  lastEventKind: OceanEventKind | null;
  serpentAlive: boolean;
  shipX: number;
  shipZ: number;
  roll: number; // deterministic 0..1 random value
}

/**
 * Controlled probability selector for dynamic open-ocean events.
 * Prevents immediate repeats and scales ambush/monster weight sensibly by cargo & location.
 */
export function pickNextOceanEvent(ctx: EventRollContext): OceanEventKind {
  const nearAbyss = Math.hypot(ctx.shipX - ABYSSAL_LAIR.x, ctx.shipZ - ABYSSAL_LAIR.z) < 165;
  const weights: Array<{ kind: OceanEventKind; weight: number }> = [
    { kind: 'shipwreck', weight: 22 },
    { kind: 'ghost_ship', weight: ctx.isNightOrFog ? 26 : 16 },
    { kind: 'merchant_vessel', weight: 20 },
    { kind: 'pirate_ambush', weight: ctx.treasureCount > 0 ? 26 : 15 },
    { kind: 'storm_squall', weight: 14 },
    { kind: 'sea_monster', weight: ctx.serpentAlive && (nearAbyss || ctx.playerLevel >= 2) ? 14 : 6 },
  ];

  // Prevent back-to-back duplicate events
  const filtered = weights.map((w) => ({
    ...w,
    weight: w.kind === ctx.lastEventKind ? Math.max(2, Math.floor(w.weight * 0.2)) : w.weight,
  }));

  const total = filtered.reduce((acc, item) => acc + item.weight, 0);
  let target = Math.max(0, Math.min(0.9999, ctx.roll)) * total;
  for (const item of filtered) {
    target -= item.weight;
    if (target <= 0) return item.kind;
  }
  return 'shipwreck';
}

/** Scale voyage contract gold & XP smoothly with captain rank level */
export function scaleVoyageReward(
  baseGold: number,
  baseXp: number,
  playerLevel: number,
): { gold: number; xp: number } {
  const mult = 1 + Math.max(0, playerLevel - 1) * 0.18;
  return {
    gold: Math.round(baseGold * mult),
    xp: Math.round(baseXp * mult),
  };
}

/** Compute sea-merchant trade price (90% convenience payout for selling treasure right at sea) */
export function computeAtSeaSaleValue(progression: ProgressionState): {
  count: number;
  gold: number;
  xp: number;
} {
  let gold = 0;
  let xp = 0;
  for (const t of progression.treasures) {
    gold += Math.round(t.value * 0.9);
    xp += Math.round(t.xpValue * 0.95);
  }
  return { count: progression.treasures.length, gold, xp };
}
