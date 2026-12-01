import React, { useMemo, useState } from 'react';
import { GRAND_ADVENTURES, GRAND_ADVENTURE_ORDER } from '../game/adventureDefinitions';
import { MISSION_ARCHETYPES } from '../game/infiniteVoyageTemplates';
import { ACHIEVEMENTS, ISLANDS, ISLAND_SITES, QUESTS } from '../game/constants';
import {
  computeExplorationProgress,
  DIVING_GEAR_CATALOG,
  getDivingStats,
  UNDERWATER_RELICS,
  UNDERWATER_SITES,
  WORLD_REGIONS,
} from '../game/frontier';
import { scaleVoyageReward } from '../game/worldEvents';
import type { EnemyBestiaryId, HudSnapshot, RegionId } from '../game/types';

type LogbookTab =
  | 'regions'
  | 'islands'
  | 'sunken'
  | 'voyages'
  | 'adventures'
  | 'bestiary'
  | 'wrecks'
  | 'achievements';

const BESTIARY_ENTRIES: Array<{
  id: EnemyBestiaryId;
  name: string;
  habitat: string;
  threat: string;
  notes: string;
}> = [
  {
    id: 'skeleton_pirate',
    name: 'Cursed Skeleton Cutlassman',
    habitat: 'Skull Island, Forgotten Fortress, Skull Reach & The Misty Island',
    threat: 'Standard Melee',
    notes: 'Risen deckhands guarding buried treasure and ancient stone ramparts. Telegraph their cutlass swing before lunging.',
  },
  {
    id: 'skeleton_skirmisher',
    name: 'Skeleton Flintlock Marksman',
    habitat: 'Skull Island, Skull Reach & Forgotten Fortress',
    threat: 'Ranged Gunner',
    notes: 'Bony marksmen carrying rusted flintlocks that hold their distance and fire steady volleys across coastal dunes.',
  },
  {
    id: 'captain_marrow',
    name: 'Captain Marrow',
    habitat: 'Forgotten Fortress Bastion',
    threat: 'Island Boss',
    notes: 'Undead commander of the four-tower stone bastion. Guards the fortress war ledger and high-value plunder.',
  },
  {
    id: 'verdant_guardian',
    name: 'Verdant Temple Guardian',
    habitat: 'Verdant Ruins (The Shattered Archipelago)',
    threat: 'Ancient Ruin Guardian',
    notes: 'Awakens when all three glowing rune obelisks of Verdant Ruins are aligned. Guards the temple relic cache.',
  },
  {
    id: 'reef_shark',
    name: 'Silverfin Reef Shark',
    habitat: 'The Sunken Kingdom Reefs & Coral Gardens',
    threat: 'Underwater Predator',
    notes: 'Swift ocean predator circling sunken colonnades. Strike with cutlass slashes or waterproof flintlock fire while watching oxygen.',
  },
  {
    id: 'moray_eel',
    name: 'Abyssal Moray Eel',
    habitat: 'The Abyssal Temple & Lost Capital',
    threat: 'Underwater Ambush Predator',
    notes: 'Luminous green sea-serpent weaving between submerged columns. Keep moving horizontally to dodge its lunge.',
  },
  {
    id: 'abyssal_guardian',
    name: 'The Abyssal Guardian',
    habitat: 'The Deep Trench (The Sunken Kingdom)',
    threat: 'Underwater Ancient Boss',
    notes: 'Colossal stone-and-coral sentinel of the drowned capital. Evade its glowing charge and shockwave pulse, then strike during its vulnerable recovery window.',
  },
  {
    id: 'pirate_sloop',
    name: 'Blackwake Raider',
    habitat: 'Eastern Archipelago Channels',
    threat: 'Fast Pirate Sloop',
    notes: 'Agile single-mast flanker that weaves around trade lanes. Chain Shot quickly strips its sails and sets up boarding.',
  },
  {
    id: 'crimson_reaver',
    name: 'The Crimson Reaver',
    habitat: 'Central Sea Patrol Lanes',
    threat: 'Hostile Pirate Brigantine',
    notes: 'A blood-sailed twin-mast vanguard firing twin chain-shot broadsides to slow prey carrying stowed treasure.',
  },
  {
    id: 'pirate_galleon',
    name: 'Iron Sovereign',
    habitat: 'Western Fortress Corridor',
    threat: 'Heavy Pirate Galleon',
    notes: 'Armored three-gun broadside escort firing heavy iron volleys. Outmaneuver its stern or ignite its decks with Incendiary Shot.',
  },
  {
    id: 'dread_admiral',
    name: 'The Sovereign Doom (Dread Admiral)',
    habitat: 'Outer North-West War Waters',
    threat: '3-Phase Fleet Boss Flagship',
    notes: 'Supreme dreadnought of the Pirate Armada. Shifts from heavy broadsides to incendiary flanking before becoming crippled and boardable in Phase III.',
  },
  {
    id: 'phantom_galleon',
    name: 'The Phantom Galleon',
    habitat: 'Mist-Shrouded Open Ocean',
    threat: 'Spectral Boss Vessel',
    notes: 'An eerie emerald-lit ghost ship emerging from sea fog. Vanquishing it yields rare spectral relics and the Spectral Lantern figurehead.',
  },
  {
    id: 'abyssal_serpent',
    name: 'The Abyssal Serpent',
    habitat: 'Abyssal Trench (North-East Waters)',
    threat: 'Apex Sea Monster',
    notes: 'Colossal horned leviathan haunting the northern deep. Broadside cannon volleys break its armored scales.',
  },
];

const SITE_KIND_LABELS: Record<string, string> = {
  cave: 'Sea Cave',
  ruins: 'Ancient Ruins',
  shipwreck_beach: 'Wreck Shore',
  camp: 'Smuggler Camp',
  sanctum: 'Rune Sanctum',
};

function formatDiscoveryTime(ts?: number): string {
  if (!ts || !Number.isFinite(ts)) return '';
  try {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export const LogbookModal: React.FC<{
  hud: HudSnapshot;
  onClaimRegionReward?: (regionId: RegionId) => void;
  onClose: () => void;
}> = ({ hud, onClaimRegionReward, onClose }) => {
  const [tab, setTab] = useState<LogbookTab>('regions');
  const log = hud.progression.logbook;
  const frontier = hud.progression.frontier;

  const allSiteIdsByRegion = useMemo(() => {
    const map: Record<RegionId, string[]> = {
      core_archipelago: [],
      shattered_archipelago: [],
      crownfall_coast: [],
      sunken_kingdom: [],
      ashen_frontier: [],
      far_meridian: [],
      veil_of_stars: [],
    };
    for (const site of ISLAND_SITES) {
      const isl = ISLANDS.find((i) => i.id === site.islandId);
      if (isl) map[isl.regionId].push(site.id);
    }
    return map;
  }, []);

  const exploration = useMemo(
    () => computeExplorationProgress(hud.progression, allSiteIdsByRegion),
    [hud.progression, allSiteIdsByRegion],
  );
  const divingStats = useMemo(
    () => getDivingStats(frontier.ownedDivingGear),
    [frontier.ownedDivingGear],
  );

  const completedVoyages = QUESTS.filter((q) => hud.progression.quests[q.id]?.completed).length;
  const advState = hud.progression.adventures;
  const completedGrandAdventures = GRAND_ADVENTURE_ORDER.filter(
    (id) => advState.adventures[id]?.status === 'completed',
  ).length;
  const totalDefeated = Object.values(log.defeatedEnemies).reduce((sum, n) => sum + n, 0);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060d14]/84 p-4">
      <div className="parchment-panel rounded-lg w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#c89a4d]/35 gap-4">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-[#d9a441] font-semibold">
              Captain&apos;s Frontier Exploration Journal
            </div>
            <h2 className="font-display text-xl font-bold text-[#f7e5be] tracking-wide">
              Logbook of The Seafarer
            </h2>
            <p className="text-xs text-[#cbbca1] mt-0.5">
              World Mastery:{' '}
              <span className="font-mono-num text-[#ffd86b] font-bold">{exploration.overallPercent}%</span> ·{' '}
              <span className="font-mono-num text-[#8be3b1]">
                {hud.progression.discoveredIslands.length}/{ISLANDS.length}
              </span>{' '}
              Islands ·{' '}
              <span className="font-mono-num text-[#67e8f9]">
                {frontier.discoveredUnderwaterSites.length}/{UNDERWATER_SITES.length}
              </span>{' '}
              Sunken Sites ·{' '}
              <span className="font-mono-num text-[#ffd86b]">
                {log.unlockedAchievements.length}/{ACHIEVEMENTS.length}
              </span>{' '}
              Commendations
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer shrink-0"
          >
            Close [L]
          </button>
        </div>

        {/* Section Tabs */}
        <div className="px-6 pt-3 pb-2 border-b border-[#c89a4d]/25 bg-[#18120d] flex flex-wrap gap-1.5">
          {(
            [
              ['regions', `Progress (${exploration.overallPercent}%)`],
              ['islands', `Islands (${hud.progression.discoveredIslands.length}/${ISLANDS.length})`],
              ['sunken', `Sunken (${frontier.discoveredUnderwaterSites.length}/${UNDERWATER_SITES.length})`],
              ['voyages', `Voyages (${completedVoyages}/${QUESTS.length})`],
              ['adventures', `Adventures (${completedGrandAdventures}/${GRAND_ADVENTURE_ORDER.length})`],
              ['bestiary', `Bestiary (${totalDefeated})`],
              ['wrecks', 'Relics'],
              ['achievements', `Medals (${log.unlockedAchievements.length}/${ACHIEVEMENTS.length})`],
            ] as Array<[LogbookTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              data-logbook-tab={id}
              onClick={() => setTab(id)}
              className={`px-2.5 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                tab === id
                  ? 'bg-[#c98f2e] text-[#140e08]'
                  : 'bg-[#211912] text-[#d6c8af] border border-[#c89a4d]/30 hover:bg-[#2d2218]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* TAB 0: REGIONAL EXPLORATION PROGRESS & MASTERY REWARDS */}
          {tab === 'regions' && (
            <div className="space-y-4">
              <div className="bg-[#1b1510] border border-[#c89a4d]/40 rounded p-4">
                <div className="flex items-center justify-between gap-4 mb-2">
                  <div>
                    <div className="font-display text-sm font-bold text-[#f7e5be]">
                      Overall Frontier Completion
                    </div>
                    <div className="text-xs text-[#cbbca1]">
                      Chart all 6 frontier regions, ancient underwater ruins, and volcanic seams across the Seven Seas to claim mastery titles and gold.
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono-num text-xl font-bold text-[#ffd86b]">
                      {exploration.overallPercent}%
                    </div>
                    <div className="font-mono-num text-[11px] text-[#cbbca1]">
                      {exploration.totalCompleted}/{exploration.totalDiscoverables} Discoveries
                    </div>
                  </div>
                </div>
                <div className="h-2.5 bg-[#090f16] rounded-sm overflow-hidden border border-[#c89a4d]/40">
                  <div
                    className="h-full bg-[#e5bb68] origin-left"
                    style={{ width: `${exploration.overallPercent}%` }}
                  />
                </div>
              </div>

              <div className="space-y-3">
                {exploration.regions.map((reg) => {
                  const cfg = WORLD_REGIONS[reg.regionId];
                  return (
                    <div
                      key={reg.regionId}
                      className={`rounded p-4 border ${
                        reg.percent >= 100
                          ? 'bg-[#18241d] border-[#52a67a]/55'
                          : 'bg-[#1c1510] border-[#c89a4d]/30'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline gap-2 flex-wrap">
                            <span className="font-display text-sm font-bold text-[#faf0d7]">
                              {cfg.name}
                            </span>
                            <span className="text-[11px]" style={{ color: cfg.accentHex }}>
                              {cfg.subtitle} · {cfg.dangerLabel}
                            </span>
                            {!reg.unlocked && (
                              <span className="text-[10px] font-semibold text-[#ffb26b]">
                                (Locked)
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#cbbca1] mt-1">{cfg.description}</p>
                          <div className="text-[11px] text-[#8adbf9] mt-1.5">
                            Next Discovery Hint: <span className="text-[#e8dfc8]">{reg.nextHint}</span>
                          </div>
                          {!reg.unlocked && (
                            <div className="text-[11px] text-[#ffd86b] mt-1">
                              Unlock Requirement: {cfg.unlockRequirementText}
                            </div>
                          )}
                        </div>

                        <div className="shrink-0 text-right space-y-1.5 min-w-[140px]">
                          <div className="font-mono-num text-sm font-bold text-[#ffd86b]">
                            {reg.percent}% ({reg.completedPoints}/{reg.totalPoints})
                          </div>
                          <div className="text-[10px] text-[#cbbca1]">
                            Mastery: +{cfg.completionRewardGold}g · {cfg.completionRewardXp} XP
                          </div>
                          {reg.canClaimReward && onClaimRegionReward ? (
                            <button
                              type="button"
                              onClick={() => onClaimRegionReward(reg.regionId)}
                              className="px-3 py-1.5 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-bold text-xs rounded cursor-pointer"
                            >
                              Claim Mastery Reward
                            </button>
                          ) : reg.rewardClaimed ? (
                            <div className="text-[11px] font-semibold text-[#8be3b1]">
                              Title Earned: {cfg.completionRewardTitle}
                            </div>
                          ) : null}
                        </div>
                      </div>

                      <div className="h-1.5 bg-[#090f16] rounded-sm overflow-hidden border border-[#c89a4d]/25 mt-3">
                        <div
                          className="h-full origin-left"
                          style={{ width: `${reg.percent}%`, backgroundColor: cfg.accentHex }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 1: ISLANDS & HIDDEN SITES */}
          {tab === 'islands' && (
            <div className="space-y-5">
              <div>
                <h3 className="font-display text-sm font-bold text-[#e5bb68] mb-2.5">
                  Charted Frontier Islands ({hud.progression.discoveredIslands.length}/{ISLANDS.length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {ISLANDS.map((isl) => {
                    const discovered = hud.progression.discoveredIslands.includes(isl.id);
                    const reg = WORLD_REGIONS[isl.regionId];
                    const ts = formatDiscoveryTime(frontier.discoveryTimestamps[isl.id]);
                    return (
                      <div
                        key={isl.id}
                        className={`rounded p-3.5 border ${
                          discovered
                            ? 'bg-[#211912] border-[#c89a4d]/45'
                            : 'bg-[#17120e] border-[#c89a4d]/20 opacity-80'
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-display text-sm font-bold text-[#faf0d7]">{isl.name}</span>
                          <span
                            className={`text-[11px] font-semibold ${
                              discovered ? 'text-[#8be3b1]' : 'text-[#9e917c]'
                            }`}
                          >
                            {discovered ? (ts ? `Charted · ${ts}` : 'Charted') : 'Uncharted'}
                          </span>
                        </div>
                        <div className="text-[10px] font-semibold mt-0.5" style={{ color: reg.accentHex }}>
                          {reg.name}
                        </div>
                        <div className="text-xs text-[#cbbca1] mt-1">
                          {discovered ? isl.subtitle : 'Sail within sight of these waters to chart this island.'}
                        </div>
                        <div className="text-[11px] text-[#e5bb68] mt-1.5">
                          Landmark: <span className="text-[#f3e5c7]">{discovered ? isl.landmark : 'Unknown'}</span> ·{' '}
                          <span className="text-[#c8b99f]">{isl.dangerLevel}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="font-display text-sm font-bold text-[#e5bb68] mb-2.5">
                  Hidden Island Landmarks &amp; Secret Sites ({log.discoveredSiteIds.length}/{ISLAND_SITES.length})
                </h3>
                <div className="space-y-2.5">
                  {ISLAND_SITES.map((site) => {
                    const found = log.discoveredSiteIds.includes(site.id);
                    const island = ISLANDS.find((i) => i.id === site.islandId);
                    return (
                      <div
                        key={site.id}
                        className={`rounded p-3.5 border flex items-start justify-between gap-4 ${
                          found
                            ? 'bg-[#1b241d] border-[#52a67a]/45'
                            : 'bg-[#1b1510] border-[#c89a4d]/25'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-display text-sm font-bold text-[#faf0d7]">
                              {found ? site.name : 'Undiscovered Landmark'}
                            </span>
                            <span className="text-[11px] text-[#d9a441]">
                              {island?.name} · {SITE_KIND_LABELS[site.kind] ?? site.kind}
                            </span>
                          </div>
                          <p className="text-xs text-[#ccc0a8] mt-1 leading-relaxed">
                            {found
                              ? site.description
                              : `Rumors tell of a hidden ${SITE_KIND_LABELS[site.kind]?.toLowerCase() ?? 'landmark'} somewhere on ${island?.name ?? 'the frontier'}.`}
                          </p>
                          {found && (
                            <div className="text-[11px] text-[#8be3b1] mt-1.5">
                              Recovered Collectible: <strong className="text-[#e8faef]">{site.collectibleName}</strong>
                            </div>
                          )}
                        </div>
                        <div className="shrink-0 text-right">
                          <span
                            className={`text-xs font-semibold ${
                              found ? 'text-[#8be3b1]' : 'text-[#9e917c]'
                            }`}
                          >
                            {found ? 'Explored' : 'Hidden'}
                          </span>
                          <div className="font-mono-num text-[11px] text-[#ffd86b] mt-0.5">
                            +{site.rewardGold}g
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: THE SUNKEN KINGDOM & DIVING EQUIPMENT */}
          {tab === 'sunken' && (
            <div className="space-y-5">
              {/* Active Diving Gear Specs */}
              <div className="bg-[#10242e] border border-[#22d3ee]/40 rounded p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <div className="font-display text-sm font-bold text-[#cffafe]">
                      Deep-Sea Diving Rig &amp; Equipment ({frontier.ownedDivingGear.length}/{DIVING_GEAR_CATALOG.length})
                    </div>
                    <div className="text-xs text-[#9ed6e4]">
                      Purchase diving gear from Shipwrights (Tortuga or Crownfall) or the Palm Haven Trader. Hold [C] in water to dive, [Space] to surface.
                    </div>
                  </div>
                  <span className="font-mono-num text-xs text-[#ffd86b] font-semibold">
                    Max O2: {divingStats.maxOxygen} · Swim: {Math.round(divingStats.swimSpeedMult * 100)}%
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                  {DIVING_GEAR_CATALOG.map((g) => {
                    const owned = frontier.ownedDivingGear.includes(g.id);
                    return (
                      <div
                        key={g.id}
                        className={`rounded p-2.5 border text-xs ${
                          owned
                            ? 'bg-[#133845] border-[#22d3ee]/60 text-[#ecfeff]'
                            : 'bg-[#0c1b24] border-[#335463]/40 text-[#88a8b5]'
                        }`}
                      >
                        <div className="font-semibold leading-tight">{g.name}</div>
                        <div className="text-[10px] mt-1 font-mono-num">
                          {owned ? 'Equipped' : `${g.cost}g`}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 5 Underwater Destinations */}
              <div>
                <h3 className="font-display text-sm font-bold text-[#67e8f9] mb-2.5">
                  Submerged Landmarks of The Sunken Kingdom ({frontier.discoveredUnderwaterSites.length}/{UNDERWATER_SITES.length})
                </h3>
                <div className="space-y-2.5">
                  {UNDERWATER_SITES.map((site) => {
                    const found = frontier.discoveredUnderwaterSites.includes(site.id);
                    const ts = formatDiscoveryTime(frontier.discoveryTimestamps[`uw_${site.id}`]);
                    return (
                      <div
                        key={site.id}
                        className={`rounded p-3.5 border flex items-start justify-between gap-4 ${
                          found
                            ? 'bg-[#112c36] border-[#22d3ee]/50'
                            : 'bg-[#141b20] border-[#426675]/35'
                        }`}
                      >
                        <div>
                          <div className="flex items-baseline gap-2 flex-wrap">
                            <span className="font-display text-sm font-bold text-[#ecfeff]">
                              {site.name}
                            </span>
                            <span className="text-[11px] text-[#67e8f9]">
                              {site.subtitle} · Depth {Math.abs(site.y)}m
                            </span>
                          </div>
                          <p className="text-xs text-[#c7dfe6] mt-1">
                            {found ? site.description : 'Dive into the Sunken Kingdom caldera northeast of Misty Island to explore this ruin.'}
                          </p>
                          <div className="text-[11px] text-[#ffd86b] mt-1">
                            Lore Clue: {site.loreClue}
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <span
                            className={`text-xs font-semibold ${
                              found ? 'text-[#7ef2b8]' : 'text-[#88a8b5]'
                            }`}
                          >
                            {found ? (ts ? `Charted · ${ts}` : 'Charted') : 'Uncharted'}
                          </span>
                          <div className="font-mono-num text-[11px] text-[#ffd86b] mt-0.5">
                            +{site.rewardGold}g
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Sunken Relics Recovery Ledger */}
              <div>
                <h3 className="font-display text-sm font-bold text-[#e5bb68] mb-2">
                  Ancient Sunken Relics ({frontier.collectedUnderwaterRelicIds.length}/{UNDERWATER_RELICS.length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {UNDERWATER_RELICS.map((rel) => {
                    const got = frontier.collectedUnderwaterRelicIds.includes(rel.id);
                    return (
                      <div
                        key={rel.id}
                        className={`rounded p-3 border flex items-center justify-between gap-3 ${
                          got
                            ? 'bg-[#1a2921] border-[#52a67a]/50'
                            : 'bg-[#171512] border-[#c89a4d]/25'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-bold text-[#faf0d7]">{rel.name}</div>
                          <div className="text-[11px] text-[#bfb096]">{rel.description}</div>
                        </div>
                        <span
                          className={`text-[11px] font-semibold shrink-0 ${
                            got ? 'text-[#7ef2b8]' : 'text-[#9e917c]'
                          }`}
                        >
                          {got ? 'Recovered' : `${rel.bonusGold}g+`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: VOYAGES RECORD */}
          {tab === 'voyages' && (
            <div className="space-y-2.5">
              {QUESTS.map((q) => {
                const prog = hud.progression.quests[q.id];
                const scaled = scaleVoyageReward(q.rewardGold, q.rewardXp, hud.progression.level);
                const isDone = Boolean(prog?.completed);
                const isActive = hud.progression.activeQuestId === q.id && !isDone;
                return (
                  <div
                    key={q.id}
                    className={`rounded p-3.5 border flex items-start justify-between gap-4 ${
                      isDone
                        ? 'bg-[#1b241d] border-[#52a67a]/45'
                        : isActive
                          ? 'bg-[#2a2016] border-[#e2b45c]'
                          : 'bg-[#1b1510] border-[#c89a4d]/25'
                    }`}
                  >
                    <div>
                      <div className="font-display text-sm font-bold text-[#faf0d7]">{q.title}</div>
                      <div className="text-[11px] text-[#d9a441] mt-0.5 capitalize">
                        {q.category.replace('_', ' ')} · {q.difficulty} · Destination: {q.destination}
                      </div>
                      <p className="text-xs text-[#ccc0a8] mt-1">{q.objectiveText}</p>
                      <div className="text-[11px] text-[#cbbca1] mt-1">
                        Progress:{' '}
                        <strong className="font-mono-num text-[#ffd86b]">
                          {prog?.progress ?? 0}/{q.targetCount}
                        </strong>{' '}
                        · Rank-Scaled Payout:{' '}
                        <strong className="font-mono-num text-[#ffd86b]">{scaled.gold}g</strong> &amp;{' '}
                        <strong className="font-mono-num text-[#9bdbf5]">{scaled.xp} XP</strong>
                      </div>
                    </div>
                    <span
                      className={`text-xs font-semibold shrink-0 ${
                        isDone ? 'text-[#8be3b1]' : isActive ? 'text-[#ffd86b]' : 'text-[#9e917c]'
                      }`}
                    >
                      {isDone ? 'Completed' : isActive ? 'Active' : 'Open'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 4: BESTIARY & DEFEATED FOES */}
          {tab === 'bestiary' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {BESTIARY_ENTRIES.map((entry) => {
                const count = log.defeatedEnemies[entry.id] ?? 0;
                return (
                  <div
                    key={entry.id}
                    className={`rounded p-4 border ${
                      count > 0
                        ? 'bg-[#211912] border-[#c89a4d]/45'
                        : 'bg-[#18130e] border-[#c89a4d]/20'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-display text-sm font-bold text-[#faf0d7]">{entry.name}</span>
                      <span className="font-mono-num text-xs font-bold text-[#ffd86b]">
                        Defeated: {count}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#d9a441] mt-0.5">
                      {entry.threat} · {entry.habitat}
                    </div>
                    <p className="text-xs text-[#ccc0a8] mt-1.5 leading-relaxed">{entry.notes}</p>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 5: SHIPWRECKS, COLLECTIBLES & RARE TREASURES */}
          {tab === 'wrecks' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-3">
                  <div className="text-[11px] text-[#baa98f]">Wrecks Salvaged</div>
                  <div className="font-mono-num text-xl font-bold text-[#ffd86b] mt-0.5">
                    {log.discoveredShipwrecks}
                  </div>
                </div>
                <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-3">
                  <div className="text-[11px] text-[#baa98f]">Island Relics</div>
                  <div className="font-mono-num text-xl font-bold text-[#8be3b1] mt-0.5">
                    {log.collectiblesFound.length}
                  </div>
                </div>
                <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-3">
                  <div className="text-[11px] text-[#baa98f]">Sunken Relics</div>
                  <div className="font-mono-num text-xl font-bold text-[#67e8f9] mt-0.5">
                    {frontier.collectedUnderwaterRelicIds.length}/{UNDERWATER_RELICS.length}
                  </div>
                </div>
                <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-3">
                  <div className="text-[11px] text-[#baa98f]">Obsidian Mined</div>
                  <div className="font-mono-num text-xl font-bold text-[#fb923c] mt-0.5">
                    {frontier.volcanicMineralsHarvested}
                  </div>
                </div>
                <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-3">
                  <div className="text-[11px] text-[#baa98f]">Fish Caught</div>
                  <div className="font-mono-num text-xl font-bold text-[#9bdbf5] mt-0.5">
                    {frontier.fishCaughtCount}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-4">
                  <h3 className="font-display text-xs uppercase tracking-wider text-[#e5bb68] mb-2">
                    Salvaged Shipwrecks
                  </h3>
                  {log.shipwreckNames.length === 0 ? (
                    <p className="text-xs text-[#aba08a]">
                      Watch for circling seabirds on the open sea to locate sunken wrecks and dive for salvage.
                    </p>
                  ) : (
                    <ul className="space-y-1.5 text-xs text-[#f2e4c7]">
                      {log.shipwreckNames.map((name) => (
                        <li key={name} className="border-b border-[#c89a4d]/15 pb-1 last:border-b-0">
                          {name}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-4">
                  <h3 className="font-display text-xs uppercase tracking-wider text-[#e5bb68] mb-2">
                    Rare Treasures &amp; Curiosities
                  </h3>
                  {log.rareTreasuresLogged.length === 0 && log.collectiblesFound.length === 0 ? (
                    <p className="text-xs text-[#aba08a]">
                      Gold chests, ancient relics, legendary artifacts, and island curiosities you uncover will be chronicled here.
                    </p>
                  ) : (
                    <ul className="space-y-1.5 text-xs text-[#f2e4c7]">
                      {log.rareTreasuresLogged.map((item) => (
                        <li
                          key={`rare-${item}`}
                          className="flex items-center justify-between border-b border-[#c89a4d]/15 pb-1 last:border-b-0"
                        >
                          <span>{item}</span>
                          <span className="text-[10px] text-[#ffd86b]">Rare Plunder</span>
                        </li>
                      ))}
                      {log.collectiblesFound.map((item) => (
                        <li
                          key={`col-${item}`}
                          className="flex items-center justify-between border-b border-[#c89a4d]/15 pb-1 last:border-b-0"
                        >
                          <span>{item}</span>
                          <span className="text-[10px] text-[#8be3b1]">Landmark Relic</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: ACHIEVEMENTS / COMMENDATIONS */}
          {tab === 'achievements' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ACHIEVEMENTS.map((ach) => {
                const unlocked = log.unlockedAchievements.includes(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`rounded p-4 border ${
                      unlocked
                        ? 'bg-[#1b251e] border-[#52a67a]/55'
                        : 'bg-[#18130e] border-[#c89a4d]/25'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-display text-sm font-bold text-[#faf0d7]">{ach.title}</span>
                      <span
                        className={`text-[11px] font-semibold ${
                          unlocked ? 'text-[#8be3b1]' : 'text-[#9e917c]'
                        }`}
                      >
                        {unlocked ? 'Unlocked' : 'Locked'}
                      </span>
                    </div>
                    <p className="text-xs text-[#ccc0a8] mt-1 leading-relaxed">{ach.description}</p>
                    <div className="text-[11px] text-[#ffd86b] mt-1.5">{ach.rewardNote}</div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 7: V23 ADVENTURE JOURNAL */}
          {tab === 'adventures' && (
            <div data-testid="logbook-adventure-journal" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {GRAND_ADVENTURE_ORDER.map((id) => {
                  const def = GRAND_ADVENTURES[id];
                  const prog = advState.adventures[id];
                  const decisionEntries = Object.entries(prog.decisionsMade);
                  return (
                    <div
                      key={id}
                      className={`rounded p-4 border space-y-1.5 ${
                        prog.status === 'completed'
                          ? 'bg-[#17231d] border-[#4ca375]/50'
                          : advState.activeAdventureId === id
                            ? 'bg-[#281f14] border-[#e2b45c]'
                            : 'bg-[#18130e] border-[#c89a4d]/25'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[#faf0d7]">{def.title}</span>
                        <span className="text-[11px] font-mono-num text-[#ffd86b]">
                          {prog.completedStageIds.length}/{def.stages.length}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#d9a441] capitalize">
                        Status: {prog.status.replace('_', ' ')} · Clues: {prog.cluesFound.length} · Met:{' '}
                        {prog.charactersMet.length}
                      </div>
                      {prog.cluesFound.length > 0 && (
                        <div className="text-[11px] text-[#cbbca1] pt-1 border-t border-[#c89a4d]/15">
                          <span className="text-[#f3e5c7] font-semibold">Latest Clue:</span>{' '}
                          {prog.cluesFound[prog.cluesFound.length - 1]}
                        </div>
                      )}
                      {decisionEntries.length > 0 && (
                        <div className="text-[11px] text-[#8be3b1]">
                          Decisions Recorded: {decisionEntries.length}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {advState.acquiredAdventureRewards.length > 0 && (
                <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-4">
                  <div className="text-[11px] uppercase tracking-wider text-[#d9a441] font-semibold mb-1.5">
                    Earned Adventure Relics &amp; Titles
                  </div>
                  <div className="text-xs text-[#faf0d7]">
                    {advState.acquiredAdventureRewards.join('  ·  ')}
                  </div>
                </div>
              )}

              <div className="bg-[#18120d] border border-[#c89a4d]/30 rounded p-4 space-y-2.5">
                <div className="flex items-baseline justify-between">
                  <h4 className="font-display text-sm font-bold text-[#f7e5be]">
                    Chronicle &amp; Adventure Journal ({advState.journal.length})
                  </h4>
                  <span className="text-[11px] text-[#bcae94]">
                    Open Voyage Contracts [J] → Grand Adventures to accept or continue expeditions
                  </span>
                </div>
                {advState.journal.length === 0 ? (
                  <p className="text-xs text-[#9e917c] py-3">
                    No Grand Adventure entries recorded yet. Accept an expedition from the Grand Adventures
                    Board [J] to begin logging clues, characters, decisions, and victories.
                  </p>
                ) : (
                  <div className="divide-y divide-[#c89a4d]/15">
                    {[...advState.journal].reverse().map((entry) => (
                      <div key={entry.id} className="py-2.5 text-xs space-y-0.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-semibold text-[#faf0d7]">
                            {entry.title}{' '}
                            <span className="text-[10px] font-normal text-[#d9a441] uppercase">
                              · {GRAND_ADVENTURES[entry.adventureId]?.title ?? entry.adventureId} ·{' '}
                              {entry.kind}
                            </span>
                          </span>
                          <span className="text-[10px] font-mono-num text-[#9e917c]">
                            {formatDiscoveryTime(entry.timestamp)}
                          </span>
                        </div>
                        <p className="text-[#cbbca1] leading-relaxed">{entry.detail}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* V25 Infinite Voyage History & Active Clue Archive */}
              {(() => {
                const iv = hud.progression.infiniteVoyages;
                const activeIv = iv?.activeVoyage ?? null;
                const history = iv?.history ?? [];
                return (
                  <div
                    data-testid="logbook-infinite-voyage-history"
                    className="bg-[#18120d] border border-[#c89a4d]/30 rounded p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h4 className="font-display text-sm font-bold text-[#f7e5be]">
                        Infinite Voyage Expedition Archive ({iv?.completedCount ?? 0} Completed ·{' '}
                        {history.length} Logged)
                      </h4>
                      <span className="text-[11px] text-[#bcae94]">
                        Open Voyage Contracts [J] → Infinite Voyages for seed-verified procedural dispatches
                      </span>
                    </div>

                    {activeIv && (
                      <div className="rounded border border-[#c89a4d]/45 bg-[#201811] p-3 text-xs space-y-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="font-semibold text-[#ffd86b]">
                            Active Charter: {activeIv.title}
                          </span>
                          <span className="font-mono-num text-[11px] text-[#d6c8af]">
                            Seed {activeIv.seed} · {activeIv.difficulty}
                          </span>
                        </div>
                        <div className="text-[#cbbca1]">
                          {activeIv.originPortName} → {activeIv.destinationName} ·{' '}
                          {MISSION_ARCHETYPES[activeIv.archetypeId]?.label ?? activeIv.archetypeId} ·{' '}
                          {activeIv.clues.filter((c) => c.revealed).length}/{activeIv.clues.length} clues
                          revealed
                        </div>
                      </div>
                    )}

                    {history.length === 0 ? (
                      <p className="text-xs text-[#9e917c] py-2">
                        No completed or abandoned Infinite Voyages logged yet. Accept a procedural charter from
                        Voyage Contracts [J] → Infinite Voyages to begin building your expedition record.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#c89a4d]/15">
                        {history.map((entry) => (
                          <div key={`${entry.id}_${entry.finishedDay}`} className="py-2.5 text-xs space-y-1">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <span className="font-semibold text-[#faf0d7]">
                                {entry.title}{' '}
                                <span className="text-[10px] font-normal uppercase text-[#d9a441]">
                                  · {MISSION_ARCHETYPES[entry.archetypeId]?.label ?? entry.archetypeId} ·{' '}
                                  {entry.difficulty} · {entry.status}
                                </span>
                              </span>
                              <span className="font-mono-num text-[10px] text-[#9e917c]">
                                Seed {entry.seed} · Day {entry.startedDay}–{entry.finishedDay}
                              </span>
                            </div>
                            <div className="text-[#cbbca1]">
                              Destination: {entry.destinationName} · Encounters:{' '}
                              {entry.encountersFaced.join(', ')} · Clues: {entry.cluesFound} · Bonus Objectives:{' '}
                              {entry.optionalCompleted}
                            </div>
                            {entry.status === 'completed' && (
                              <div className="font-mono-num text-[11px] text-[#ffd86b]">
                                Earned {entry.rewardGold} Gold · {entry.rewardXp} XP
                                {entry.treasureName ? ` · Treasure: ${entry.treasureName}` : ''}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
