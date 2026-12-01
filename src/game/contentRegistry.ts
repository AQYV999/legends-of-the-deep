import {
  CAMPAIGN_CHAPTERS,
  CUTSCENES,
  LORE_ENTRIES,
  STORY_BOSSES,
  STORY_CHARACTERS,
} from './campaignData';
import { GRAND_ADVENTURES, GRAND_ADVENTURE_ORDER } from './adventureDefinitions';
import {
  ACHIEVEMENTS,
  HARBOR_NPCS,
  ISLANDS,
  QUESTS,
  SETTLEMENT_NPC_QUEST_MAP,
  SHIP_UPGRADES,
  TREASURE_CATALOG,
} from './constants';
import { NEW_HORIZONS_CATALOG, NEW_HORIZONS_ORDER } from './newHorizons';
import {
  HARBOR_FESTIVALS,
  LONG_TERM_CHALLENGES,
  SEASONS,
  WORLD_BOSSES,
  WORLD_EVENT_CATALOG,
} from './livingWorld';
import { CANNON_AMMO_SPECS, ENEMY_WARSHIP_SPECS, SHIP_CLASS_SPECS } from './navalCombat';
import { REGISTERED_EXPANSION_PACKS, validateExpansionPack } from './expansionPack';
import { TRADE_GOODS } from './society';
import { LIVING_NPC_DEFINITIONS, PORT_DOCK_COORDS, WORLD_SIM_PORTS } from './worldSimulation';
import { UNDERWATER_SITES } from './frontier';
import {
  MISSION_ARCHETYPES,
  PROCEDURAL_TREASURE_TABLE,
  VOYAGE_ARCHETYPE_ORDER,
  VOYAGE_DESTINATIONS,
  VOYAGE_ISSUER_NPCS,
} from './infiniteVoyageTemplates';

export interface ContentValidationIssue {
  table: string;
  itemId: string;
  severity: 'error' | 'warning';
  message: string;
}

export interface ContentValidationReport {
  valid: boolean;
  checkedCounts: {
    quests: number;
    items: number;
    ships: number;
    events: number;
    enemies: number;
    dialogues: number;
    achievements: number;
    expansionPacks: number;
  };
  issues: ContentValidationIssue[];
}

/**
 * Centralized read-only Content Registry for Legends of the Deep.
 * Wraps canonical game tables so new quests, items, ships, events, enemies,
 * narrative dialogues, and achievements can be inspected and validated safely.
 */
export const QUEST_DATA = Object.freeze({
  contracts: QUESTS,
  campaignChapters: CAMPAIGN_CHAPTERS,
  challenges: LONG_TERM_CHALLENGES,
  grandAdventures: GRAND_ADVENTURES,
});

export const ITEM_DATA = Object.freeze({
  treasures: TREASURE_CATALOG,
  tradeGoods: TRADE_GOODS,
  shipUpgrades: SHIP_UPGRADES,
  ordnance: CANNON_AMMO_SPECS,
});

export const SHIP_DATA = Object.freeze({
  playerClasses: SHIP_CLASS_SPECS,
  upgrades: SHIP_UPGRADES,
});

export const EVENT_DATA = Object.freeze({
  worldEvents: WORLD_EVENT_CATALOG,
  seasons: SEASONS,
  festivals: HARBOR_FESTIVALS,
});

export const ENEMY_DATA = Object.freeze({
  warships: ENEMY_WARSHIP_SPECS,
  storyBosses: STORY_BOSSES,
  worldBosses: WORLD_BOSSES,
});

export const DIALOGUE_DATA = Object.freeze({
  characters: STORY_CHARACTERS,
  harborNpcs: HARBOR_NPCS,
  cutscenes: CUTSCENES,
  loreEntries: LORE_ENTRIES,
});

export const ACHIEVEMENT_DATA = Object.freeze({
  achievements: ACHIEVEMENTS,
});

export const CONTENT_REGISTRY = Object.freeze({
  quests: QUEST_DATA,
  items: ITEM_DATA,
  ships: SHIP_DATA,
  events: EVENT_DATA,
  enemies: ENEMY_DATA,
  dialogues: DIALOGUE_DATA,
  achievements: ACHIEVEMENT_DATA,
  expansionPacks: REGISTERED_EXPANSION_PACKS,
});

function checkDuplicateIds(
  table: string,
  ids: string[],
  issues: ContentValidationIssue[],
): void {
  const seen = new Set<string>();
  for (const id of ids) {
    if (!id || typeof id !== 'string' || !id.trim()) {
      issues.push({
        table,
        itemId: String(id),
        severity: 'error',
        message: 'Missing or empty stable ID.',
      });
      continue;
    }
    if (seen.has(id)) {
      issues.push({
        table,
        itemId: id,
        severity: 'error',
        message: `Duplicate ID "${id}" detected.`,
      });
    }
    seen.add(id);
  }
}

/**
 * Validates all registered content tables for duplicate IDs, required fields,
 * numeric bounds, and valid cross-table references.
 */
export function validateContentRegistry(): ContentValidationReport {
  const issues: ContentValidationIssue[] = [];

  // 1. Quests
  checkDuplicateIds(
    'QUEST_DATA.contracts',
    QUEST_DATA.contracts.map((q) => q.id),
    issues,
  );
  const npcIds = new Set(DIALOGUE_DATA.harborNpcs.map((n) => n.id));
  for (const q of QUEST_DATA.contracts) {
    if (!q.title.trim() || !q.objectiveText.trim()) {
      issues.push({
        table: 'QUEST_DATA.contracts',
        itemId: q.id,
        severity: 'error',
        message: 'Quest title or objectiveText is empty.',
      });
    }
    if (!Number.isFinite(q.targetCount) || q.targetCount < 1) {
      issues.push({
        table: 'QUEST_DATA.contracts',
        itemId: q.id,
        severity: 'error',
        message: `Invalid targetCount (${q.targetCount}).`,
      });
    }
    if (!Number.isFinite(q.rewardGold) || q.rewardGold < 0 || !Number.isFinite(q.rewardXp) || q.rewardXp < 0) {
      issues.push({
        table: 'QUEST_DATA.contracts',
        itemId: q.id,
        severity: 'error',
        message: 'Negative or non-finite quest reward.',
      });
    }
    if (!npcIds.has(q.giver)) {
      issues.push({
        table: 'QUEST_DATA.contracts',
        itemId: q.id,
        severity: 'warning',
        message: `Quest giver "${q.giver}" not found in HARBOR_NPCS.`,
      });
    }
  }

  // Validate settlement NPC quest offers against canonical QUESTS & HARBOR_NPCS
  const questIdSet = new Set(QUEST_DATA.contracts.map((q) => q.id));
  for (const [npcKey, qIds] of Object.entries(SETTLEMENT_NPC_QUEST_MAP)) {
    if (!npcIds.has(npcKey as (typeof HARBOR_NPCS)[number]['id'])) {
      issues.push({
        table: 'DIALOGUE_DATA.settlementQuestMap',
        itemId: npcKey,
        severity: 'error',
        message: `Settlement quest map references unknown NPC "${npcKey}".`,
      });
    }
    for (const qid of qIds ?? []) {
      if (!questIdSet.has(qid)) {
        issues.push({
          table: 'DIALOGUE_DATA.settlementQuestMap',
          itemId: `${npcKey}:${qid}`,
          severity: 'error',
          message: `NPC "${npcKey}" references nonexistent quest ID "${qid}".`,
        });
      }
    }
  }

  // Validate V22 New Horizons catalog
  checkDuplicateIds('QUEST_DATA.newHorizons', NEW_HORIZONS_ORDER, issues);
  for (const hid of NEW_HORIZONS_ORDER) {
    const spec = NEW_HORIZONS_CATALOG[hid];
    if (!spec || !spec.title.trim() || spec.objectives.length === 0 || spec.rewardGold < 0) {
      issues.push({
        table: 'QUEST_DATA.newHorizons',
        itemId: hid,
        severity: 'error',
        message: 'New Horizons activity missing title, objectives, or valid reward.',
      });
    }
  }

  checkDuplicateIds(
    'QUEST_DATA.campaignChapters',
    QUEST_DATA.campaignChapters.map((c) => c.id),
    issues,
  );

  // Validate V23 Grand Adventures
  checkDuplicateIds('QUEST_DATA.grandAdventures', [...GRAND_ADVENTURE_ORDER], issues);
  const islandIdSet = new Set(ISLANDS.map((isl) => isl.id));
  for (const advId of GRAND_ADVENTURE_ORDER) {
    const adv = GRAND_ADVENTURES[advId];
    if (!adv || !adv.title.trim() || adv.stages.length === 0) {
      issues.push({
        table: 'QUEST_DATA.grandAdventures',
        itemId: advId,
        severity: 'error',
        message: 'Grand Adventure missing title or stages.',
      });
      continue;
    }
    if (!npcIds.has(adv.startingNpcId)) {
      issues.push({
        table: 'QUEST_DATA.grandAdventures',
        itemId: advId,
        severity: 'error',
        message: `Unknown startingNpcId "${adv.startingNpcId}".`,
      });
    }
    if (!adv.variations || adv.variations.length === 0) {
      issues.push({
        table: 'QUEST_DATA.grandAdventures',
        itemId: advId,
        severity: 'error',
        message: 'Grand Adventure must define at least one seeded variation preset.',
      });
    }
    checkDuplicateIds(
      `QUEST_DATA.grandAdventures.${advId}.stages`,
      adv.stages.map((s) => s.id),
      issues,
    );
    for (const stage of adv.stages) {
      if (stage.targetNpcId && !npcIds.has(stage.targetNpcId)) {
        issues.push({
          table: `QUEST_DATA.grandAdventures.${advId}`,
          itemId: stage.id,
          severity: 'error',
          message: `Stage "${stage.id}" references unknown NPC "${stage.targetNpcId}".`,
        });
      }
      if (stage.islandId && !islandIdSet.has(stage.islandId)) {
        issues.push({
          table: `QUEST_DATA.grandAdventures.${advId}`,
          itemId: stage.id,
          severity: 'error',
          message: `Stage "${stage.id}" references unknown islandId "${stage.islandId}".`,
        });
      }
      if (stage.actionKind === 'puzzle') {
        if (!stage.puzzle || stage.puzzle.solution.length === 0) {
          issues.push({
            table: `QUEST_DATA.grandAdventures.${advId}`,
            itemId: stage.id,
            severity: 'error',
            message: `Puzzle stage "${stage.id}" missing puzzle definition or solution.`,
          });
        } else {
          const optIds = new Set(stage.puzzle.options.map((o) => o.id));
          for (const solId of stage.puzzle.solution) {
            if (!optIds.has(solId)) {
              issues.push({
                table: `QUEST_DATA.grandAdventures.${advId}`,
                itemId: stage.id,
                severity: 'error',
                message: `Puzzle "${stage.puzzle.id}" solution references nonexistent option "${solId}".`,
              });
            }
          }
        }
      }
      if (stage.actionKind === 'decision') {
        if (!stage.decision || stage.decision.options.length < 2) {
          issues.push({
            table: `QUEST_DATA.grandAdventures.${advId}`,
            itemId: stage.id,
            severity: 'error',
            message: `Decision stage "${stage.id}" must have at least 2 meaningful choices.`,
          });
        }
      }
      if (stage.actionKind === 'boss_encounter') {
        if (!stage.boss || stage.boss.phases.length !== 3 || stage.boss.maxHp <= 0) {
          issues.push({
            table: `QUEST_DATA.grandAdventures.${advId}`,
            itemId: stage.id,
            severity: 'error',
            message: `Boss stage "${stage.id}" must define a 3-phase boss with positive maxHp.`,
          });
        }
      }
    }
  }

  // 2. Items (treasures, upgrades, trade goods, ordnance)
  checkDuplicateIds(
    'ITEM_DATA.shipUpgrades',
    ITEM_DATA.shipUpgrades.map((u) => u.id),
    issues,
  );
  for (const u of ITEM_DATA.shipUpgrades) {
    if (!u.name.trim()) {
      issues.push({
        table: 'ITEM_DATA.shipUpgrades',
        itemId: u.id,
        severity: 'error',
        message: 'Upgrade missing name.',
      });
    }
    if (!Number.isFinite(u.cost) || u.cost < 0) {
      issues.push({
        table: 'ITEM_DATA.shipUpgrades',
        itemId: u.id,
        severity: 'error',
        message: `Invalid upgrade cost (${u.cost}).`,
      });
    }
  }
  const treasureEntries = Object.entries(ITEM_DATA.treasures);
  for (const [tierKey, spec] of treasureEntries) {
    if (!spec.name.trim() || !Number.isFinite(spec.value) || spec.value <= 0) {
      issues.push({
        table: 'ITEM_DATA.treasures',
        itemId: tierKey,
        severity: 'error',
        message: 'Treasure catalog entry missing name or positive value.',
      });
    }
  }

  // 3. Ships
  const shipEntries = Object.values(SHIP_DATA.playerClasses);
  checkDuplicateIds(
    'SHIP_DATA.playerClasses',
    shipEntries.map((s) => s.id),
    issues,
  );
  for (const ship of shipEntries) {
    if (!ship.name.trim() || ship.cost < 0 || ship.salvoSize < 1) {
      issues.push({
        table: 'SHIP_DATA.playerClasses',
        itemId: ship.id,
        severity: 'error',
        message: 'Ship class spec has invalid name, cost, or salvoSize.',
      });
    }
  }

  // 4. Events
  const eventEntries = Object.values(EVENT_DATA.worldEvents);
  checkDuplicateIds(
    'EVENT_DATA.worldEvents',
    eventEntries.map((e) => e.kind),
    issues,
  );
  for (const ev of eventEntries) {
    if (!ev.title.trim() || ev.durationSec <= 0) {
      issues.push({
        table: 'EVENT_DATA.worldEvents',
        itemId: ev.kind,
        severity: 'error',
        message: 'World event template missing title or positive duration.',
      });
    }
  }

  // 5. Enemies
  const enemyShips = Object.values(ENEMY_DATA.warships);
  checkDuplicateIds(
    'ENEMY_DATA.warships',
    enemyShips.map((e) => e.shipClass),
    issues,
  );
  for (const enemy of enemyShips) {
    if (!enemy.label.trim() || enemy.maxHp <= 0) {
      issues.push({
        table: 'ENEMY_DATA.warships',
        itemId: enemy.shipClass,
        severity: 'error',
        message: 'Enemy warship spec missing label or positive maxHp.',
      });
    }
  }
  checkDuplicateIds(
    'ENEMY_DATA.worldBosses',
    ENEMY_DATA.worldBosses.map((b) => b.id),
    issues,
  );

  // 6. Dialogue & Narrative
  const storyCharEntries = Object.values(DIALOGUE_DATA.characters);
  checkDuplicateIds(
    'DIALOGUE_DATA.characters',
    storyCharEntries.map((c) => c.id),
    issues,
  );
  checkDuplicateIds(
    'DIALOGUE_DATA.harborNpcs',
    DIALOGUE_DATA.harborNpcs.map((n) => n.id),
    issues,
  );
  checkDuplicateIds(
    'DIALOGUE_DATA.loreEntries',
    DIALOGUE_DATA.loreEntries.map((l) => l.id),
    issues,
  );

  // 7. Achievements
  checkDuplicateIds(
    'ACHIEVEMENT_DATA.achievements',
    ACHIEVEMENT_DATA.achievements.map((a) => a.id),
    issues,
  );
  for (const ach of ACHIEVEMENT_DATA.achievements) {
    if (!ach.title.trim() || !ach.description.trim()) {
      issues.push({
        table: 'ACHIEVEMENT_DATA.achievements',
        itemId: ach.id,
        severity: 'error',
        message: 'Achievement missing title or description.',
      });
    }
  }

  // 8. Modular Expansion Packs (V19+)
  checkDuplicateIds(
    'CONTENT_REGISTRY.expansionPacks',
    REGISTERED_EXPANSION_PACKS.map((p) => p.packId),
    issues,
  );
  for (const pack of REGISTERED_EXPANSION_PACKS) {
    const packIssues = validateExpansionPack(pack);
    for (const pi of packIssues) {
      issues.push({
        table: `EXPANSION_PACK.${pi.packId}.${pi.section}`,
        itemId: pi.itemId,
        severity: pi.severity,
        message: pi.message,
      });
    }
  }

  // 9. V24 Living World Simulation Tables
  checkDuplicateIds(
    'WORLD_SIM.livingNpcs',
    LIVING_NPC_DEFINITIONS.map((n) => n.id),
    issues,
  );
  const validPortSet = new Set(WORLD_SIM_PORTS);
  for (const def of LIVING_NPC_DEFINITIONS) {
    if (!npcIds.has(def.id)) {
      issues.push({
        table: 'WORLD_SIM.livingNpcs',
        itemId: def.id,
        severity: 'error',
        message: `Living NPC schedule "${def.id}" does not match any HARBOR_NPCS entry.`,
      });
    }
    if (!validPortSet.has(def.portId) || !PORT_DOCK_COORDS[def.portId]) {
      issues.push({
        table: 'WORLD_SIM.livingNpcs',
        itemId: def.id,
        severity: 'error',
        message: `Living NPC "${def.id}" references invalid portId "${def.portId}".`,
      });
    }
  }

  // 10. V25 Infinite Voyage Procedural Director Tables
  checkDuplicateIds(
    'INFINITE_VOYAGE.destinations',
    VOYAGE_DESTINATIONS.map((d) => d.id),
    issues,
  );
  const islandIdCheckSet = new Set<string>(ISLANDS.map((isl) => isl.id));
  const underwaterIdSet = new Set<string>(UNDERWATER_SITES.map((s) => s.id));
  for (const dest of VOYAGE_DESTINATIONS) {
    const validRealPlace =
      dest.kind === 'sea_lane' ||
      dest.id === 'abyssal_lair' ||
      dest.id === 'shallow_wreck_shoal' ||
      islandIdCheckSet.has(dest.id) ||
      underwaterIdSet.has(dest.id);
    if (!validRealPlace) {
      issues.push({
        table: 'INFINITE_VOYAGE.destinations',
        itemId: dest.id,
        severity: 'error',
        message: `Procedural destination "${dest.id}" does not match any playable island, underwater site, or sea lane.`,
      });
    }
  }
  for (const issuer of VOYAGE_ISSUER_NPCS) {
    if (!npcIds.has(issuer.id as (typeof HARBOR_NPCS)[number]['id'])) {
      issues.push({
        table: 'INFINITE_VOYAGE.issuers',
        itemId: issuer.id,
        severity: 'error',
        message: `Procedural voyage issuer "${issuer.id}" not found in HARBOR_NPCS.`,
      });
    }
  }
  checkDuplicateIds(
    'INFINITE_VOYAGE.treasures',
    PROCEDURAL_TREASURE_TABLE.map((t) => t.templateId),
    issues,
  );
  for (const archId of VOYAGE_ARCHETYPE_ORDER) {
    const arch = MISSION_ARCHETYPES[archId];
    if (!arch || arch.titlePrefixes.length === 0 || arch.baseGold <= 0) {
      issues.push({
        table: 'INFINITE_VOYAGE.archetypes',
        itemId: archId,
        severity: 'error',
        message: `Voyage archetype "${archId}" is missing templates or valid baseGold.`,
      });
    }
  }

  const hasError = issues.some((i) => i.severity === 'error');
  return {
    valid: !hasError,
    checkedCounts: {
      quests:
        QUEST_DATA.contracts.length +
        QUEST_DATA.campaignChapters.length +
        GRAND_ADVENTURE_ORDER.length,
      items:
        treasureEntries.length +
        Object.keys(ITEM_DATA.tradeGoods).length +
        ITEM_DATA.shipUpgrades.length +
        Object.keys(ITEM_DATA.ordnance).length,
      ships: shipEntries.length,
      events:
        eventEntries.length +
        Object.keys(EVENT_DATA.seasons).length +
        Object.keys(EVENT_DATA.festivals).length,
      enemies: enemyShips.length + ENEMY_DATA.storyBosses.length + ENEMY_DATA.worldBosses.length,
      dialogues:
        storyCharEntries.length +
        DIALOGUE_DATA.harborNpcs.length +
        Object.keys(DIALOGUE_DATA.cutscenes).length +
        DIALOGUE_DATA.loreEntries.length,
      achievements: ACHIEVEMENT_DATA.achievements.length,
      expansionPacks: REGISTERED_EXPANSION_PACKS.length,
    },
    issues,
  };
}
