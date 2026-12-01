import type { VoyageArchetypeId } from './infiniteVoyageTypes';

/**
 * Deterministic 32-bit FNV-1a string hash.
 * Identical seed strings always yield identical unsigned 32-bit integers.
 */
export function hashSeedString(seed: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Deterministic Mulberry32 PRNG seeded by string.
 * Produces repeatable floats in [0, 1) across sessions and reloads.
 */
export function createSeededRng(seed: string): () => number {
  let state = hashSeedString(seed) || 0x9e3779b9;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickSeeded<T>(rng: () => number, items: readonly T[]): T {
  if (items.length === 0) {
    throw new Error('Cannot pick from an empty array.');
  }
  const index = Math.min(items.length - 1, Math.floor(rng() * items.length));
  return items[index];
}

export function randIntSeeded(rng: () => number, min: number, max: number): number {
  const low = Math.ceil(Math.min(min, max));
  const high = Math.floor(Math.max(min, max));
  return low + Math.floor(rng() * (high - low + 1));
}

export function formatVoyageSeed(
  archetypeId: VoyageArchetypeId,
  worldDay: number,
  counter: number,
): string {
  const shortTagMap: Record<VoyageArchetypeId, string> = {
    treasure_expedition: 'TR',
    naval_bounty: 'NB',
    underwater_salvage: 'UW',
    merchant_escort: 'ME',
    lost_expedition: 'LE',
    monster_contract: 'MC',
    ancient_mystery: 'AM',
    emergency_voyage: 'EM',
  };
  const tag = shortTagMap[archetypeId] ?? 'VY';
  const safeDay = Math.max(1, Math.floor(worldDay));
  const safeCounter = Math.max(1, Math.floor(counter));
  const checksum = (hashSeedString(`${tag}-${safeDay}-${safeCounter}`) % 9973)
    .toString(36)
    .toUpperCase()
    .padStart(3, '0');
  return `IV-${tag}-D${safeDay}-${String(safeCounter).padStart(3, '0')}-${checksum}`;
}
