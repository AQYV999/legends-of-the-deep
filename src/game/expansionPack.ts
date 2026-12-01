import type { IslandConfig, RegionId } from './types';
import {
  CONSTELLATION_ORDER,
  VEIL_ACTIVITY_SITES,
  VEIL_CAMPAIGN_CHAPTERS,
  VEIL_CHARACTERS,
  VEIL_CONSTELLATIONS,
  VEIL_ENCOUNTERS,
  VEIL_HIDDEN_DISCOVERIES,
  VEIL_LORE_ENTRIES,
  VEIL_OF_STARS_CENTER,
  VEIL_TIDAL_ZONES,
} from './veilOfStars';
import type {
  ConstellationSpec,
  HiddenIslandDiscoverySpec,
  TidalZoneSpec,
  VeilActivitySiteSpec,
  VeilCampaignChapterSpec,
  VeilCharacterSpec,
  VeilEncounterSpec,
} from './veilOfStarsTypes';

/**
 * Modular Content Expansion Pack specification (V19).
 * Future regions, islands, NPCs, campaigns, navigation clues, environmental zones,
 * and encounters can register cleanly via this contract without rewriting core engine logic.
 */
export interface ContentExpansionPack {
  packId: string;
  milestone: string;
  title: string;
  version: string;
  regionId: RegionId;
  regionCenter: { x: number; z: number; radius: number };
  islands: IslandConfig[];
  constellations: ConstellationSpec[];
  tidalZones: TidalZoneSpec[];
  hiddenDiscoveries: HiddenIslandDiscoverySpec[];
  activities: VeilActivitySiteSpec[];
  campaignChapters: VeilCampaignChapterSpec[];
  characters: VeilCharacterSpec[];
  encounters: VeilEncounterSpec[];
  loreEntries: Array<{ id: string; title: string; body: string }>;
  equipmentIds: string[];
}

export interface ExpansionValidationIssue {
  packId: string;
  section: string;
  itemId: string;
  severity: 'error' | 'warning';
  message: string;
}

export const VEIL_OF_STARS_ISLANDS: IslandConfig[] = [
  {
    id: 'starfall_atoll',
    name: 'Starfall Atoll',
    subtitle: 'Glowing Atoll & Ancient Astronomical Stones',
    regionId: 'veil_of_stars',
    x: 740,
    z: 540,
    radius: 52,
    peakHeight: 21,
    biome: 'astral',
    dangerLevel: 'Moderate — Celestial Navigation & Puzzles',
    landmark: 'Starfall Stone Observatory Ring & Abandoned Tower',
  },
  {
    id: 'moonwake_island',
    name: 'Moonwake Island',
    subtitle: 'Tidal Ruins & Submerged Passage',
    regionId: 'veil_of_stars',
    x: 990,
    z: 620,
    radius: 54,
    peakHeight: 24,
    biome: 'astral',
    dangerLevel: 'High — Lunar Tides & Reef Sentinel',
    landmark: 'Moonwake Tidal Vault & Flooded Archway',
  },
  {
    id: 'broken_constellation',
    name: 'The Broken Constellation',
    subtitle: 'Fractured Islets & Rogue Currents',
    regionId: 'veil_of_stars',
    x: 840,
    z: 890,
    radius: 56,
    peakHeight: 22,
    biome: 'astral',
    dangerLevel: 'Perilous — Swirling Currents & Starless Fleet',
    landmark: 'Wreck of The Astral Dawn & Reef Beacon Spire',
  },
  {
    id: 'astral_observatory',
    name: 'The Astral Observatory',
    subtitle: 'First Dynasty Celestial Citadel',
    regionId: 'veil_of_stars',
    x: 1120,
    z: 920,
    radius: 58,
    peakHeight: 34,
    biome: 'observatory',
    dangerLevel: 'Legendary — Stellar Fog & Rival Expedition',
    landmark: 'Grand Astral Orrery Dome & Sanctum of the Last Light',
  },
];

export const VEIL_OF_STARS_EXPANSION_PACK: ContentExpansionPack = Object.freeze({
  packId: 'exp_v19_veil_of_stars',
  milestone: 'V19',
  title: 'The Expanding Ocean — The Veil of Stars',
  version: '1.19.0',
  regionId: 'veil_of_stars',
  regionCenter: VEIL_OF_STARS_CENTER,
  islands: VEIL_OF_STARS_ISLANDS,
  constellations: CONSTELLATION_ORDER.map((id) => VEIL_CONSTELLATIONS[id]),
  tidalZones: VEIL_TIDAL_ZONES,
  hiddenDiscoveries: Object.values(VEIL_HIDDEN_DISCOVERIES),
  activities: VEIL_ACTIVITY_SITES,
  campaignChapters: VEIL_CAMPAIGN_CHAPTERS,
  characters: Object.values(VEIL_CHARACTERS),
  encounters: Object.values(VEIL_ENCOUNTERS),
  loreEntries: Object.values(VEIL_LORE_ENTRIES),
  equipmentIds: [
    'equip_astral_compass',
    'equip_star_chart_table',
    'equip_tidal_instrument',
    'equip_astral_lantern',
    'equip_veil_sonar',
  ],
});

export const REGISTERED_EXPANSION_PACKS: readonly ContentExpansionPack[] = Object.freeze([
  VEIL_OF_STARS_EXPANSION_PACK,
]);

/** Validates an expansion pack's stable IDs, island cross-references, and numeric bounds */
export function validateExpansionPack(pack: ContentExpansionPack): ExpansionValidationIssue[] {
  const issues: ExpansionValidationIssue[] = [];
  const islandIds = new Set<string>(pack.islands.map((i) => i.id));
  const constellationIds = new Set<string>(pack.constellations.map((c) => c.id));

  const checkUnique = (section: string, ids: string[]) => {
    const seen = new Set<string>();
    for (const id of ids) {
      if (!id || !id.trim()) {
        issues.push({ packId: pack.packId, section, itemId: String(id), severity: 'error', message: 'Empty ID.' });
      } else if (seen.has(id)) {
        issues.push({ packId: pack.packId, section, itemId: id, severity: 'error', message: `Duplicate ID "${id}".` });
      }
      seen.add(id);
    }
  };

  checkUnique('islands', pack.islands.map((i) => i.id));
  checkUnique('constellations', pack.constellations.map((c) => c.id));
  checkUnique('tidalZones', pack.tidalZones.map((t) => t.id));
  checkUnique('activities', pack.activities.map((a) => a.id));
  checkUnique('campaignChapters', pack.campaignChapters.map((c) => c.id));
  checkUnique('characters', pack.characters.map((c) => c.id));
  checkUnique('encounters', pack.encounters.map((e) => e.id));
  checkUnique('loreEntries', pack.loreEntries.map((l) => l.id));

  for (const hd of pack.hiddenDiscoveries) {
    if (!islandIds.has(hd.islandId)) {
      issues.push({
        packId: pack.packId,
        section: 'hiddenDiscoveries',
        itemId: hd.islandId,
        severity: 'error',
        message: `Hidden discovery references unknown island "${hd.islandId}".`,
      });
    }
    if (!constellationIds.has(hd.constellationId)) {
      issues.push({
        packId: pack.packId,
        section: 'hiddenDiscoveries',
        itemId: hd.islandId,
        severity: 'error',
        message: `Hidden discovery references unknown constellation "${hd.constellationId}".`,
      });
    }
  }

  for (const ch of pack.campaignChapters) {
    if (ch.objectives.length < 1) {
      issues.push({
        packId: pack.packId,
        section: 'campaignChapters',
        itemId: ch.id,
        severity: 'error',
        message: 'Campaign chapter must define at least one playable objective.',
      });
    }
  }

  return issues;
}
