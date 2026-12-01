import React, { useState } from 'react';
import {
  ABYSS_BIOME_ORDER,
  ABYSS_BIOMES,
  ABYSS_BOSS_ORDER,
  ABYSS_BOSSES,
  ABYSS_EQUIPMENT_CATALOG,
  ABYSS_EXPEDITION_ORDER,
  ABYSS_EXPEDITIONS,
  ABYSS_PUZZLE_ORDER,
  ABYSS_PUZZLES,
  ABYSS_SALVAGE_NODES,
  ABYSS_SHIPWRECKS,
  computeAbyssDiveStats,
  DIVING_BELL_STATIONS,
  MARINE_SPECIES,
  MARINE_SPECIES_ORDER,
  SUBMERGED_ARCHIVES,
} from '../game/abyss';
import type {
  AbyssEquipmentId,
  AbyssExpeditionId,
  DivingSuitTier,
} from '../game/abyssTypes';
import type { HudSnapshot } from '../game/types';

export type AbyssModalTab = 'gear' | 'expeditions' | 'wrecks' | 'journal' | 'archives';

interface AbyssDiveModalProps {
  hud: HudSnapshot;
  onBuyEquipment: (id: AbyssEquipmentId) => void;
  onEquipSuit: (tier: DivingSuitTier) => void;
  onStartExpedition: (id: AbyssExpeditionId) => void;
  onDeployToBell: (bellId: string) => void;
  onFastSurface: () => void;
  onTriggerSonar: () => void;
  onClose: () => void;
}

const BEHAVIOR_LABELS: Record<string, { label: string; color: string }> = {
  schooling: { label: 'Schooling', color: '#7ef2c2' },
  fleeing: { label: 'Evasive', color: '#93c5fd' },
  light_curious: { label: 'Light-Curious', color: '#fde047' },
  territorial: { label: 'Territorial', color: '#fb923c' },
  predator: { label: 'Apex Predator', color: '#f87171' },
  gentle_giant: { label: 'Gentle Giant', color: '#67e8f9' },
};

function formatDiveClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export const AbyssDiveModal: React.FC<AbyssDiveModalProps> = ({
  hud,
  onBuyEquipment,
  onEquipSuit,
  onStartExpedition,
  onDeployToBell,
  onFastSurface,
  onTriggerSonar,
  onClose,
}) => {
  const [tab, setTab] = useState<AbyssModalTab>('gear');
  const [sizeFilter, setSizeFilter] = useState<'all' | 'small' | 'medium' | 'large'>('all');

  const abyss = hud.progression.abyss;
  const stats = computeAbyssDiveStats(hud.progression);
  const gold = hud.progression.gold;
  const level = hud.progression.level;

  const suits = ABYSS_EQUIPMENT_CATALOG.filter((item) => item.category === 'suit');
  const supportGear = ABYSS_EQUIPMENT_CATALOG.filter((item) => item.category !== 'suit');

  const discoveredSpeciesCount = Object.keys(abyss.marineJournal).length;
  const bossesDefeatedTypes = ABYSS_BOSS_ORDER.filter(
    (id) => (abyss.defeatedBossCounts[id] ?? 0) > 0,
  ).length;

  const filteredSpecies = MARINE_SPECIES_ORDER.filter((sid) =>
    sizeFilter === 'all' ? true : MARINE_SPECIES[sid].sizeClass === sizeFilter,
  );

  return (
    <div
      data-testid="abyss-modal"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#030b14]/88 p-4"
    >
      <div className="w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden rounded-lg border border-[#22d3ee]/45 bg-[#071624] text-[#e2f4fa] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-[#22d3ee]/30 bg-[#05101b]">
          <div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-[#38e8d8] font-semibold">
              The Endless Abyss · Deep-Sea Operations
            </div>
            <h2 className="font-display text-xl font-bold text-[#ecfeff] tracking-wide mt-0.5">
              Abyssal Dive Journal &amp; Outfitter
            </h2>
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#9ac8d8] mt-1">
              <span>
                Suit: <strong className="text-[#67e8f9]">{stats.equippedSuitName}</strong> (Safe ≤{stats.safeDepthMeters}m)
              </span>
              <span>·</span>
              <span>
                O2: <strong className="font-mono-num text-[#67e8f9]">{stats.maxOxygen}</strong> (~{formatDiveClock(stats.maxOxygen / Math.max(0.2, stats.drainRatePerSec))})
              </span>
              <span>·</span>
              <span>
                Biomes <strong className="font-mono-num text-[#fde68a]">{abyss.discoveredBiomes.length}/5</strong>
              </span>
              <span>·</span>
              <span>
                Species <strong className="font-mono-num text-[#7ef2c2]">{discoveredSpeciesCount}/{MARINE_SPECIES_ORDER.length}</strong>
              </span>
              <span>·</span>
              <span>
                Salvage <strong className="font-mono-num text-[#fde68a]">{abyss.collectedSalvageIds.length}/{ABYSS_SALVAGE_NODES.length}</strong>
              </span>
              <span>·</span>
              <span>
                Bosses <strong className="font-mono-num text-[#fca5a5]">{bossesDefeatedTypes}/3</strong>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="px-3 py-1.5 rounded bg-[#0c2236] border border-[#fbbf24]/40 text-xs font-mono-num font-bold text-[#ffd86b]">
              {gold}g
            </div>
            {hud.isDiving && stats.hasComms && (
              <button
                type="button"
                data-testid="abyss-fast-surface-btn"
                onClick={() => {
                  onFastSurface();
                  onClose();
                }}
                className="px-3 py-2 rounded bg-[#0e4a61] hover:bg-[#146583] border border-[#38e8d8]/60 text-xs font-semibold text-[#ecfeff] cursor-pointer"
              >
                Surface Recall
              </button>
            )}
            <button
              type="button"
              data-testid="abyss-close-btn"
              onClick={onClose}
              className="px-4 py-2 rounded bg-[#0f2538] hover:bg-[#173651] border border-[#22d3ee]/45 text-xs font-semibold text-[#e2f4fa] cursor-pointer"
            >
              Close [B]
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-6 py-2.5 bg-[#061320] border-b border-[#22d3ee]/25 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['gear', 'Dive Suits & Gear'],
                ['expeditions', `Expeditions (${ABYSS_EXPEDITION_ORDER.filter((id) => abyss.expeditions[id]?.completed).length}/6)`],
                ['wrecks', 'Biomes, Wrecks & Bells'],
                ['journal', `Marine Journal (${discoveredSpeciesCount}/11)`],
                ['archives', `Puzzles, Bosses & Archives`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                data-abyss-tab={id}
                onClick={() => setTab(id)}
                className={`px-3.5 py-1.5 rounded text-xs font-semibold cursor-pointer transition-colors ${
                  tab === id
                    ? 'bg-[#157a94] text-[#ecfeff] border border-[#67e8f9]/65'
                    : 'bg-[#0b1e30] text-[#a7cfde] border border-[#22d3ee]/25 hover:bg-[#122d44]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {stats.hasSonar && (
            <button
              type="button"
              data-testid="abyss-modal-sonar-btn"
              onClick={() => {
                onTriggerSonar();
                onClose();
              }}
              className="px-3 py-1.5 rounded bg-[#0c3547] hover:bg-[#124b64] border border-[#38e8d8]/55 text-xs font-semibold text-[#7ef2ff] cursor-pointer"
            >
              Ping Sonar [X]
            </button>
          )}
        </div>

        {/* Main Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* TAB 1: DIVE SUITS & GEAR */}
          {tab === 'gear' && (
            <>
              {/* Live Diver Telemetry Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
                {[
                  { label: 'Safe Depth', value: `${stats.safeDepthMeters}m`, tone: 'text-[#67e8f9]' },
                  { label: 'Max O2', value: `${stats.maxOxygen}`, tone: 'text-[#38e8d8]' },
                  { label: 'O2 Drain', value: `${stats.drainRatePerSec.toFixed(1)}/s`, tone: 'text-[#93c5fd]' },
                  { label: 'Swim Speed', value: `${Math.round(stats.swimSpeedMult * 100)}%`, tone: 'text-[#7ef2c2]' },
                  { label: 'Current Res', value: `${Math.round(stats.currentResist * 100)}%`, tone: 'text-[#fde68a]' },
                  { label: 'Visibility', value: `${stats.visibilityRange}m`, tone: 'text-[#fef08a]' },
                  { label: 'Salvage Yield', value: `${Math.round(stats.salvageYieldMult * 100)}%`, tone: 'text-[#fbbf24]' },
                ].map((metric) => (
                  <div
                    key={metric.label}
                    className="rounded bg-[#0c2236] border border-[#22d3ee]/25 px-3 py-2 text-center"
                  >
                    <div className="text-[10px] uppercase tracking-wider text-[#8bb6c8]">{metric.label}</div>
                    <div className={`font-mono-num text-sm font-bold mt-0.5 ${metric.tone}`}>
                      {metric.value}
                    </div>
                  </div>
                ))}
              </div>

              {/* 4 Diving Suits */}
              <section>
                <div className="flex items-baseline justify-between mb-3">
                  <h3 className="font-display text-base font-bold text-[#ecfeff]">
                    Pressure-Rated Diving Suits (4 Tiers)
                  </h3>
                  <span className="text-xs text-[#8bb6c8]">
                    Exceeding suit safe depth increases O2 drain and inflicts hull pressure damage
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {suits.map((suit) => {
                    const owned = abyss.ownedEquipment.includes(suit.id);
                    const equipped = suit.suitTier === abyss.equippedSuit;
                    const levelMet = level >= suit.minLevel;
                    const canAfford = gold >= suit.cost;
                    return (
                      <div
                        key={suit.id}
                        data-testid={`abyss-equip-${suit.id}`}
                        className={`rounded-lg p-4 border ${
                          equipped
                            ? 'bg-[#0e2d42] border-[#38e8d8]'
                            : owned
                              ? 'bg-[#0b2033] border-[#22d3ee]/35'
                              : 'bg-[#081929] border-[#22d3ee]/20'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-display text-sm font-bold text-[#ecfeff]">{suit.name}</div>
                            <div className="text-[11px] font-semibold text-[#67e8f9] mt-0.5">
                              Safe Depth: ≤{suit.safeDepthMeters}m · Lv.{suit.minLevel}+
                            </div>
                          </div>
                          {equipped ? (
                            <span className="px-2.5 py-1 rounded bg-[#157a94] text-[11px] font-bold text-[#ecfeff]">
                              Equipped
                            </span>
                          ) : owned && suit.suitTier ? (
                            <button
                              type="button"
                              onClick={() => onEquipSuit(suit.suitTier!)}
                              className="px-3 py-1 rounded bg-[#14445e] hover:bg-[#1b5a7c] border border-[#67e8f9]/55 text-xs font-semibold text-[#ecfeff] cursor-pointer"
                            >
                              Equip
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={!levelMet || !canAfford}
                              onClick={() => onBuyEquipment(suit.id)}
                              className={`px-3 py-1 rounded text-xs font-bold ${
                                levelMet && canAfford
                                  ? 'bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] cursor-pointer'
                                  : 'bg-[#132638] text-[#6d8a9c] border border-[#22d3ee]/15 cursor-not-allowed'
                              }`}
                            >
                              {suit.cost === 0 ? 'Free' : `Buy ${suit.cost}g`}
                            </button>
                          )}
                        </div>
                        <p className="text-xs text-[#b5d6e3] mt-2 leading-relaxed">{suit.description}</p>
                        <div className="text-[11px] font-semibold text-[#fde68a] mt-2">
                          {suit.effectSummary}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* 7 Support & Tool Items */}
              <section>
                <div className="flex items-baseline justify-between mb-3">
                  <h3 className="font-display text-base font-bold text-[#ecfeff]">
                    Underwater Support &amp; Exploration Tools
                  </h3>
                  <span className="text-xs text-[#8bb6c8]">
                    Synced with your Harbor Diver gear — bonuses apply automatically underwater
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {supportGear.map((item) => {
                    const owned = abyss.ownedEquipment.includes(item.id);
                    const levelMet = level >= item.minLevel;
                    const canAfford = gold >= item.cost;
                    return (
                      <div
                        key={item.id}
                        data-testid={`abyss-equip-${item.id}`}
                        className={`rounded-lg p-3.5 border flex flex-col justify-between ${
                          owned
                            ? 'bg-[#0d273b] border-[#38e8d8]/55'
                            : 'bg-[#081929] border-[#22d3ee]/20'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="font-display text-sm font-bold text-[#ecfeff]">{item.name}</div>
                            <span className="text-[10px] uppercase tracking-wider font-semibold text-[#8bb6c8] shrink-0">
                              Lv.{item.minLevel}
                            </span>
                          </div>
                          <p className="text-xs text-[#a8cbd9] mt-1.5 leading-relaxed">{item.description}</p>
                          <div className="text-[11px] font-semibold text-[#7ef2c2] mt-2">
                            {item.effectSummary}
                          </div>
                        </div>
                        <div className="mt-3 pt-2.5 border-t border-[#22d3ee]/15 flex items-center justify-between">
                          <span className="text-[11px] uppercase tracking-wider text-[#7da9bb]">
                            {item.category}
                          </span>
                          {owned ? (
                            <span className="text-xs font-bold text-[#38e8d8]">Owned &amp; Active</span>
                          ) : (
                            <button
                              type="button"
                              disabled={!levelMet || !canAfford}
                              onClick={() => onBuyEquipment(item.id)}
                              className={`px-3 py-1 rounded text-xs font-bold ${
                                levelMet && canAfford
                                  ? 'bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] cursor-pointer'
                                  : 'bg-[#132638] text-[#6d8a9c] border border-[#22d3ee]/15 cursor-not-allowed'
                              }`}
                            >
                              Buy {item.cost}g
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {/* TAB 2: 6 UNDERWATER EXPEDITIONS */}
          {tab === 'expeditions' && (
            <section className="space-y-3.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-base font-bold text-[#ecfeff]">
                  Abyssal Underwater Expeditions (6 Missions)
                </h3>
                <span className="text-xs text-[#8bb6c8]">
                  Track an expedition to guide your compass, sonar, and Diving Bell deployments
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {ABYSS_EXPEDITION_ORDER.map((eid) => {
                  const spec = ABYSS_EXPEDITIONS[eid];
                  const prog = abyss.expeditions[eid];
                  const biome = ABYSS_BIOMES[spec.biomeId];
                  const isActive = abyss.activeExpeditionId === eid;
                  return (
                    <div
                      key={eid}
                      data-testid={`abyss-expedition-${eid}`}
                      className={`rounded-lg p-4 border flex flex-col justify-between ${
                        prog?.completed
                          ? 'bg-[#0b2a2c] border-[#4ade80]/55'
                          : isActive
                            ? 'bg-[#0e2d42] border-[#38e8d8]'
                            : 'bg-[#091c2d] border-[#22d3ee]/25'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-[10px] uppercase tracking-wider font-bold text-[#67e8f9]">
                              {spec.code} · {biome.name} ({Math.abs(biome.floorDepth)}m)
                            </div>
                            <h4 className="font-display text-sm font-bold text-[#ecfeff] mt-0.5">
                              {spec.title}
                            </h4>
                          </div>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                              prog?.completed
                                ? 'bg-[#166534] text-[#bbf7d0]'
                                : isActive
                                  ? 'bg-[#157a94] text-[#ecfeff]'
                                  : 'bg-[#10263a] text-[#9ac8d8]'
                            }`}
                          >
                            {prog?.completed ? 'Completed' : isActive ? 'Tracked' : spec.difficulty}
                          </span>
                        </div>
                        <p className="text-xs text-[#b5d6e3] mt-2 leading-relaxed">{spec.briefing}</p>

                        <div className="mt-3 space-y-1.5">
                          {spec.objectives.map((obj) => {
                            const done = prog?.objectivesDone.includes(obj.id);
                            return (
                              <div
                                key={obj.id}
                                className={`text-xs flex items-center gap-2 ${
                                  done ? 'text-[#86efac] line-through' : 'text-[#dff5fc]'
                                }`}
                              >
                                <span
                                  className={`w-3.5 h-3.5 rounded-sm border flex items-center justify-center text-[10px] shrink-0 ${
                                    done
                                      ? 'bg-[#15803d] border-[#4ade80] text-white'
                                      : 'border-[#38e8d8]/50 text-transparent'
                                  }`}
                                >
                                  ✓
                                </span>
                                <span>{obj.label}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-[#22d3ee]/20 flex items-center justify-between gap-2">
                        <div className="text-[11px] text-[#fde68a]">
                          <strong className="font-mono-num">+{spec.rewardGold}g</strong> ·{' '}
                          <strong className="font-mono-num">+{spec.rewardXp} XP</strong>
                          <div className="text-[10px] text-[#8bb6c8]">{spec.rewardTitleNote}</div>
                        </div>
                        {!prog?.completed && (
                          <button
                            type="button"
                            onClick={() => onStartExpedition(eid)}
                            className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer ${
                              isActive
                                ? 'bg-[#0f3d52] text-[#7ef2ff] border border-[#38e8d8]/60'
                                : 'bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08]'
                            }`}
                          >
                            {isActive ? 'Tracking' : 'Track Expedition'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* TAB 3: BIOMES, SHIPWRECKS & DIVING BELLS */}
          {tab === 'wrecks' && (
            <>
              <section>
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                  <h3 className="font-display text-base font-bold text-[#ecfeff]">
                    5 Underwater Biomes &amp; Diving Bell Support Stations
                  </h3>
                  <span className="text-xs text-[#8bb6c8]">
                    Deploy straight to any unlocked Diving Bell — bells replenish 100% O2 and moor your vessel overhead
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {ABYSS_BIOME_ORDER.map((bid) => {
                    const biome = ABYSS_BIOMES[bid];
                    const discovered = abyss.discoveredBiomes.includes(bid);
                    const bell = DIVING_BELL_STATIONS.find((b) => b.biomeId === bid);
                    const bellUnlocked = bell ? abyss.unlockedDivingBellIds.includes(bell.id) : false;
                    const biomeNodes = ABYSS_SALVAGE_NODES.filter((n) => n.biomeId === bid);
                    const collectedHere = biomeNodes.filter((n) =>
                      abyss.collectedSalvageIds.includes(n.id),
                    ).length;

                    return (
                      <div
                        key={bid}
                        data-testid={`abyss-biome-${bid}`}
                        className="rounded-lg p-4 bg-[#0a1f32] border flex flex-col justify-between"
                        style={{
                          borderColor: discovered ? `${biome.accentHex}88` : 'rgba(34,211,238,0.22)',
                        }}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="font-display text-sm font-bold text-[#ecfeff]">
                                {biome.name}
                              </div>
                              <div className="text-[11px] font-semibold" style={{ color: biome.accentHex }}>
                                {biome.difficulty} · Seabed {Math.abs(biome.floorDepth)}m
                                {biome.darkRegion ? ' · Pitch Dark' : ''}
                              </div>
                            </div>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                discovered
                                  ? 'bg-[#12423a] text-[#86efac]'
                                  : 'bg-[#10263a] text-[#8bb6c8]'
                              }`}
                            >
                              {discovered ? 'Charted' : 'Uncharted'}
                            </span>
                          </div>
                          <p className="text-xs text-[#a8cbd9] mt-2 leading-relaxed">{biome.description}</p>
                          <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#9ac8d8]">
                            <span>Salvage: <strong className="font-mono-num text-[#fde68a]">{collectedHere}/{biomeNodes.length}</strong></span>
                            <span>Coords: <strong className="font-mono-num">({biome.centerX}, {biome.centerZ})</strong></span>
                          </div>
                        </div>

                        {bell && (
                          <div className="mt-3 pt-3 border-t border-[#22d3ee]/20 flex items-center justify-between gap-2">
                            <span className="text-[11px] text-[#bfe7f5] truncate">{bell.name}</span>
                            {bellUnlocked ? (
                              <button
                                type="button"
                                data-testid={`deploy-bell-${bell.id}`}
                                onClick={() => {
                                  onDeployToBell(bell.id);
                                  onClose();
                                }}
                                className="px-3 py-1 rounded bg-[#157a94] hover:bg-[#1c98b8] text-xs font-bold text-[#ecfeff] cursor-pointer shrink-0"
                              >
                                Deploy to Bell
                              </button>
                            ) : (
                              <span className="text-[10px] text-[#7ca4b8] shrink-0">
                                Chart biome to unlock
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              <section>
                <h3 className="font-display text-base font-bold text-[#ecfeff] mb-3">
                  Explorable Multi-Deck Shipwrecks ({abyss.discoveredShipwrecks.length}/{ABYSS_SHIPWRECKS.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {ABYSS_SHIPWRECKS.map((wreck) => {
                    const found = abyss.discoveredShipwrecks.includes(wreck.id);
                    const biome = ABYSS_BIOMES[wreck.biomeId];
                    const wreckSalvage = ABYSS_SALVAGE_NODES.filter((n) => n.shipwreckId === wreck.id);
                    const lootedCount = wreckSalvage.filter((n) =>
                      abyss.collectedSalvageIds.includes(n.id),
                    ).length;
                    return (
                      <div
                        key={wreck.id}
                        className={`rounded-lg p-4 border ${
                          found
                            ? 'bg-[#0d2438] border-[#fbbf24]/50'
                            : 'bg-[#081929] border-[#22d3ee]/20'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-display text-sm font-bold text-[#fde68a]">
                              {wreck.name}
                            </div>
                            <div className="text-[11px] text-[#7fdcf2]">
                              {biome.name} · {Math.abs(wreck.y)}m · {wreck.era}
                            </div>
                          </div>
                          <span className="text-[11px] font-mono-num font-bold text-[#7ef2c2]">
                            Loot {lootedCount}/{wreckSalvage.length}
                          </span>
                        </div>
                        <p className="text-xs text-[#b5d6e3] mt-2 leading-relaxed">{wreck.loreNote}</p>
                        <div className="mt-2 text-[11px] text-[#8bb6c8]">
                          Guardian Species: <strong className="text-[#fca5a5]">{MARINE_SPECIES[wreck.guardSpeciesId].name}</strong>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {/* TAB 4: MARINE DISCOVERY JOURNAL (11 SPECIES) */}
          {tab === 'journal' && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-bold text-[#ecfeff]">
                    Marine Discovery Journal ({discoveredSpeciesCount}/{MARINE_SPECIES_ORDER.length} Species)
                  </h3>
                  <p className="text-xs text-[#8bb6c8]">
                    Swim near living marine life underwater to log sightings and study ecosystem behaviors
                  </p>
                </div>
                <div className="flex gap-1.5">
                  {(['all', 'small', 'medium', 'large'] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSizeFilter(sz)}
                      className={`px-2.5 py-1 rounded text-xs font-semibold capitalize cursor-pointer ${
                        sizeFilter === sz
                          ? 'bg-[#157a94] text-[#ecfeff]'
                          : 'bg-[#0b1e30] text-[#9ac8d8] border border-[#22d3ee]/25'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredSpecies.map((sid) => {
                  const spec = MARINE_SPECIES[sid];
                  const entry = abyss.marineJournal[sid];
                  const beh = BEHAVIOR_LABELS[spec.behavior] ?? { label: spec.behavior, color: '#9ac8d8' };
                  return (
                    <div
                      key={sid}
                      className={`rounded-lg p-3.5 border ${
                        entry
                          ? 'bg-[#0d263a] border-[#38e8d8]/50'
                          : 'bg-[#071624] border-[#22d3ee]/18 opacity-85'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-display text-sm font-bold text-[#ecfeff]">
                            {entry ? spec.name : `Uncharted ${spec.sizeClass.toUpperCase()} Species`}
                          </div>
                          <div className="text-[11px] flex items-center gap-1.5 mt-0.5">
                            <span className="capitalize text-[#9ac8d8]">{spec.sizeClass}</span>
                            <span>·</span>
                            <span style={{ color: beh.color }} className="font-semibold">
                              {beh.label}
                            </span>
                            <span>·</span>
                            <span className="text-[#fde68a]">{spec.rarity}</span>
                          </div>
                        </div>
                        {entry && (
                          <span className="font-mono-num text-[10px] font-bold text-[#7ef2c2] shrink-0">
                            ×{entry.sightings}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#b2d3e0] mt-2 leading-relaxed">
                        {entry
                          ? spec.description
                          : `Habitat: ${spec.biomeIds.map((b) => ABYSS_BIOMES[b].name).join(', ')}. Approach underwater to record.`}
                      </p>
                      <div className="mt-2 pt-2 border-t border-[#22d3ee]/15 text-[11px] text-[#8bb6c8]">
                        {entry ? spec.behaviorNote : `Discovery Reward: +${spec.discoveryXp} XP`}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* TAB 5: PUZZLES, BOSSES & SUBMERGED ARCHIVES */}
          {tab === 'archives' && (
            <>
              {/* 3 Underwater Bosses */}
              <section>
                <h3 className="font-display text-base font-bold text-[#ecfeff] mb-3">
                  Abyssal Guardians &amp; Boss Encounters ({bossesDefeatedTypes}/3 Vanquished)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  {ABYSS_BOSS_ORDER.map((bossId) => {
                    const boss = ABYSS_BOSSES[bossId];
                    const kills = abyss.defeatedBossCounts[bossId] ?? 0;
                    const biome = ABYSS_BIOMES[boss.biomeId];
                    return (
                      <div
                        key={bossId}
                        className={`rounded-lg p-4 border ${
                          kills > 0
                            ? 'bg-[#0c2a2e] border-[#4ade80]/50'
                            : 'bg-[#121c2c] border-[#f87171]/40'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-display text-sm font-bold text-[#fecaca]">
                              {boss.name}
                            </div>
                            <div className="text-[11px] text-[#7fdcf2]">
                              {boss.title} · {biome.name}
                            </div>
                          </div>
                          <span className="font-mono-num text-xs font-bold text-[#fde68a]">
                            {kills > 0 ? `Slain ×${kills}` : `${boss.maxHp} HP`}
                          </span>
                        </div>
                        <p className="text-xs text-[#c7d9e5] mt-2 leading-relaxed">{boss.tacticsHint}</p>
                        <div className="mt-2 text-[11px] text-[#fde68a]">
                          First Kill: +{boss.firstKillGold}g · +{boss.firstKillXp} XP
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* 3 First Dynasty Underwater Puzzles */}
              <section>
                <h3 className="font-display text-base font-bold text-[#ecfeff] mb-3">
                  First Dynasty Underwater Mechanisms ({abyss.solvedPuzzleIds.length}/{ABYSS_PUZZLE_ORDER.length} Solved)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  {ABYSS_PUZZLE_ORDER.map((pid) => {
                    const p = ABYSS_PUZZLES[pid];
                    const solved = abyss.solvedPuzzleIds.includes(pid);
                    const biome = ABYSS_BIOMES[p.biomeId];
                    let progressText = '';
                    if (pid === 'puzzle_sunken_seals') {
                      progressText = solved
                        ? 'Sequence: TIDE → STAR → CROWN'
                        : `Active Seals: ${abyss.sealSequenceProgress.length}/3`;
                    } else if (pid === 'puzzle_celestial_dial') {
                      progressText = `Dials: ${abyss.celestialDialValues.join(' · ')} (Target 2 · 1 · 3)`;
                    } else {
                      progressText = `Conduits Lit: ${abyss.energyChannelsLit.length}/3`;
                    }
                    return (
                      <div
                        key={pid}
                        className={`rounded-lg p-4 border ${
                          solved
                            ? 'bg-[#0b2a2d] border-[#4ade80]/55'
                            : 'bg-[#0a1f32] border-[#38e8d8]/35'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-display text-sm font-bold text-[#ecfeff]">{p.name}</div>
                            <div className="text-[11px] text-[#67e8f9]">{biome.name}</div>
                          </div>
                          <span className="text-[10px] font-bold text-[#fde68a]">
                            {solved ? 'Solved' : `+${p.rewardGold}g`}
                          </span>
                        </div>
                        <div className="text-[11px] font-semibold text-[#7ef2c2] mt-2">{p.clueTitle}</div>
                        <p className="text-xs text-[#b5d6e3] mt-1 leading-relaxed italic">“{p.clueText}”</p>
                        <div className="mt-2.5 pt-2 border-t border-[#22d3ee]/15 text-[11px] font-mono-num text-[#fde68a]">
                          {progressText}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* 5 Submerged Archives */}
              <section>
                <h3 className="font-display text-base font-bold text-[#ecfeff] mb-3">
                  Submerged First Dynasty Archives ({abyss.discoveredArchiveIds.length}/{SUBMERGED_ARCHIVES.length} Recovered)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {SUBMERGED_ARCHIVES.map((arc) => {
                    const found = abyss.discoveredArchiveIds.includes(arc.id);
                    const biome = ABYSS_BIOMES[arc.biomeId];
                    return (
                      <div
                        key={arc.id}
                        className={`rounded-lg p-4 border ${
                          found
                            ? 'bg-[#0d2538] border-[#fde68a]/45'
                            : 'bg-[#081726] border-[#22d3ee]/18'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-display text-sm font-bold text-[#fde68a]">
                              {found ? arc.title : `Sealed Tablet (${biome.name})`}
                            </div>
                            <div className="text-[11px] text-[#7fdcf2]">
                              {arc.perspective} · {arc.eraLabel}
                            </div>
                          </div>
                          <span className="text-[10px] font-semibold text-[#9ac8d8]">
                            {found ? arc.author : `${Math.abs(arc.y)}m`}
                          </span>
                        </div>
                        {found ? (
                          <>
                            <p className="text-xs text-[#e0f2f8] mt-2 leading-relaxed">“{arc.excerpt}”</p>
                            <div className="mt-2 pt-2 border-t border-[#22d3ee]/15 text-[11px] text-[#fca5a5]">
                              Historical Contradiction: {arc.contradictionNote}
                            </div>
                          </>
                        ) : (
                          <p className="text-xs text-[#7da4b8] mt-2">
                            Locate and inspect the glowing First Dynasty stele in {biome.name} to transcribe this witness record.
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
