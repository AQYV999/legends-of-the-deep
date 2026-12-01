import React, { useState } from 'react';
import { AdventureBoardView } from './AdventureBoardView';
import { InfiniteVoyageBoardView } from './InfiniteVoyageBoardView';
import type { GrandAdventureId } from '../game/adventureTypes';
import {
  HARBOR_NPCS,
  QUESTS,
  SETTLEMENT_NPC_QUEST_MAP,
  SHIP_UPGRADES,
  TREASURE_MAPS_CATALOG,
} from '../game/constants';
import { DIVING_GEAR_CATALOG, getDivingStats } from '../game/frontier';
import { EXPEDITION_SUPPLIES, EXPEDITION_SUPPLY_ORDER } from '../game/meridian';
import { CANNON_AMMO_SPECS, SHIP_CLASS_ORDER, SHIP_CLASS_SPECS } from '../game/navalCombat';
import { getUpgradeStats } from '../game/simulation';
import {
  FACTIONS,
  getBestSellPortForGood,
  getReputationTierMeta,
  getShipCargoCapacity,
  getUsedCargoUnits,
  PORT_ECONOMY_SPECS,
  TRADE_GOODS,
} from '../game/society';
import { computeAtSeaSaleValue, scaleVoyageReward } from '../game/worldEvents';
import {
  GRAPHICS_PRESET_ORDER,
  GRAPHICS_PRESET_SPECS,
} from '../game/settings';
import type {
  AudioSettings,
  CannonAmmoType,
  DivingGearId,
  GameSettings,
  GraphicsQualityPreset,
  HudSnapshot,
  NpcId,
  PortId,
  ShipClassId,
  TimeOfDayPhase,
  UpgradeCategory,
  VoyageCategory,
  WeatherKind,
} from '../game/types';
import type { SaveSlotId, SaveSlotSummary } from '../game/saveSlots';
import { playtestMetrics } from '../game/playtestMetrics';
import { formatVersionBadge, GAME_VERSION_INFO } from '../game/version';
import type { SocietyModalTab } from './SocietyModal';

/* ======================== INVENTORY MODAL ======================== */
type InventoryFilter = 'all' | 'treasures' | 'cargo' | 'supplies' | 'ordnance';

const TREASURE_RARITY_ORDER: Record<string, number> = {
  legendary_artifact: 5,
  ancient_relic: 4,
  gold_chest: 3,
  silver_chest: 2,
  common_chest: 1,
};

export const InventoryModal: React.FC<{
  hud: HudSnapshot;
  onClose: () => void;
}> = ({ hud, onClose }) => {
  const [filter, setFilter] = useState<InventoryFilter>('all');
  const [sortBy, setSortBy] = useState<'value' | 'rarity' | 'name'>('value');
  const { maxStorage } = getUpgradeStats(hud.progression.upgrades, hud.progression);
  const totalValue = hud.progression.treasures.reduce((acc, t) => acc + t.value, 0);
  const sortedTreasures = [...hud.progression.treasures].sort((a, b) => {
    if (sortBy === 'value') return b.value - a.value;
    if (sortBy === 'rarity') {
      const diff = (TREASURE_RARITY_ORDER[b.tier] ?? 0) - (TREASURE_RARITY_ORDER[a.tier] ?? 0);
      return diff !== 0 ? diff : b.value - a.value;
    }
    return a.name.localeCompare(b.name);
  });

  return (
    <div
      data-testid="inventory-modal"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#060d14]/82 p-4"
    >
      <div className="parchment-panel rounded-lg w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#c89a4d]/35">
          <div>
            <h2 className="font-display text-xl font-bold text-[#f7e5be]">
              Captain&apos;s Inventory &amp; Ship Hold
            </h2>
            <p className="text-xs text-[#cbbca1]">
              Gold: <strong className="font-mono-num text-[#ffd86b]">{hud.progression.gold}</strong> ·
              Rank: {hud.progression.rankTitle} (Lv.{hud.progression.level})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer"
          >
            Close [I]
          </button>
        </div>

        {/* Category Filter & Sort Bar */}
        <div className="px-6 py-2.5 bg-[#18120d] border-b border-[#c89a4d]/25 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'treasures', label: 'Treasures' },
                { id: 'cargo', label: 'Trade Cargo' },
                { id: 'supplies', label: 'Expedition Stores' },
                { id: 'ordnance', label: 'Ordnance' },
              ] as Array<{ id: InventoryFilter; label: string }>
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                data-inv-filter={f.id}
                onClick={() => setFilter(f.id)}
                className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                  filter === f.id
                    ? 'bg-[#c98f2e] text-[#140e08]'
                    : 'bg-[#211912] text-[#d6c8af] border border-[#c89a4d]/30 hover:bg-[#2d2218]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-[#cbbca1]">
            <span>Sort:</span>
            <button
              type="button"
              data-inv-sort="value"
              onClick={() => setSortBy('value')}
              className={`px-2 py-0.5 rounded cursor-pointer ${
                sortBy === 'value' ? 'bg-[#35281c] text-[#ffd86b] font-bold' : 'text-[#bcae94]'
              }`}
            >
              Value
            </button>
            <button
              type="button"
              data-inv-sort="rarity"
              onClick={() => setSortBy('rarity')}
              className={`px-2 py-0.5 rounded cursor-pointer ${
                sortBy === 'rarity' ? 'bg-[#35281c] text-[#ffd86b] font-bold' : 'text-[#bcae94]'
              }`}
            >
              Rarity
            </button>
            <button
              type="button"
              data-inv-sort="name"
              onClick={() => setSortBy('name')}
              className={`px-2 py-0.5 rounded cursor-pointer ${
                sortBy === 'name' ? 'bg-[#35281c] text-[#ffd86b] font-bold' : 'text-[#bcae94]'
              }`}
            >
              Name
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {/* Core Deck Equipment & Supplies */}
          {(filter === 'all' || filter === 'supplies') && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-3">
                <div className="text-[11px] text-[#baa98f]">Grog [V]</div>
                <div className="font-mono-num text-xl font-bold text-[#7ef2b8] mt-0.5">
                  {hud.progression.provisions}/6
                </div>
              </div>
              <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-3">
                <div className="text-[11px] text-[#baa98f]">Planks (Repair)</div>
                <div className="font-mono-num text-xl font-bold text-[#f5e7cb] mt-0.5">
                  {hud.progression.planks}
                </div>
              </div>
              <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-3">
                <div className="text-[11px] text-[#baa98f]">Cannonballs</div>
                <div className="font-mono-num text-xl font-bold text-[#f5e7cb] mt-0.5">
                  {hud.progression.cannonballs}
                </div>
              </div>
              <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-3">
                <div className="text-[11px] text-[#baa98f]">Pistol Rounds</div>
                <div className="font-mono-num text-xl font-bold text-[#f5e7cb] mt-0.5">
                  {hud.progression.pistolLoaded + hud.progression.pistolAmmo}
                </div>
              </div>
              <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-3">
                <div className="text-[11px] text-[#baa98f]">Treasure Charts</div>
                <div className="font-mono-num text-xl font-bold text-[#f5e7cb] mt-0.5">
                  {hud.progression.maps.length}
                </div>
              </div>
            </div>
          )}

          {/* Far Meridian Expedition Supply Locker */}
          {(filter === 'all' || filter === 'supplies') && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-display text-sm font-bold text-[#67e8f9]">
                  Expedition Supply Locker
                </h3>
                <span className="text-xs text-[#a5cad6]">Restock &amp; use in Mastery [Y]</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {EXPEDITION_SUPPLY_ORDER.map((sid) => {
                  const spec = EXPEDITION_SUPPLIES[sid];
                  return (
                    <div
                      key={sid}
                      className="bg-[#151c22] border border-[#3b6a7a]/35 rounded px-3 py-2 flex items-center justify-between text-xs"
                    >
                      <span className="text-[#d8f6ff] truncate">{spec.name}</span>
                      <span className="font-mono-num font-bold text-[#ffd86b] ml-2">
                        {hud.progression.meridian.supplies[sid]}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Treasure Cargo Hold */}
          {(filter === 'all' || filter === 'treasures') && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-display text-sm font-bold text-[#e5bb68]">
                  Stowed Treasure ({hud.progression.treasures.length}/{maxStorage})
                </h3>
                <span className="text-xs text-[#d6c8af]">
                  Total Value: <strong className="font-mono-num text-[#ffd86b]">{totalValue} Gold</strong>
                </span>
              </div>

              {sortedTreasures.length === 0 ? (
                <div className="bg-[#1b1510] border border-[#c89a4d]/20 rounded p-5 text-center text-xs text-[#bcae94]">
                  Your cargo hold is empty. Sail to Skull Island, Forgotten Fortress, or The Misty Island to dig up buried treasure or sink rival ships.
                </div>
              ) : (
                <div className="space-y-2">
                  {sortedTreasures.map((t) => (
                    <div
                      key={t.uid}
                      className="bg-[#211912] border border-[#c89a4d]/35 rounded px-4 py-3 flex items-center justify-between gap-4"
                    >
                      <div>
                        <div className="text-sm font-bold text-[#faf0d7]">{t.name}</div>
                        <div className="text-xs text-[#bfb096]">{t.description}</div>
                      </div>
                      <div className="font-mono-num text-sm font-bold text-[#ffd86b] whitespace-nowrap">
                        {t.value} g
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Trade Cargo Crates */}
          {(filter === 'all' || filter === 'cargo') && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-display text-sm font-bold text-[#e5bb68]">
                  Commercial Trade Cargo ({getUsedCargoUnits(hud.progression.society)}/{getShipCargoCapacity(hud.progression)} Crates)
                </h3>
                <span className="text-xs text-[#cbbca1]">Trade via Society [N] at ports</span>
              </div>
              {hud.progression.society.cargoHold.length === 0 ? (
                <div className="bg-[#1b1510] border border-[#c89a4d]/20 rounded p-3.5 text-xs text-[#bcae94]">
                  No trade commodities stowed. Buy surplus goods at Tortuga, Golden Cove, Ironwall, Veiled Sanctum, or New Haven to run profitable trade routes.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {hud.progression.society.cargoHold.map((item) => {
                    const bestSell = getBestSellPortForGood(
                      hud.progression.society,
                      item.goodId,
                      undefined,
                      hud.progression.livingWorld,
                      hud.progression.fleet,
                      hud.progression.sevenSeas,
                    );
                    const estDelta = bestSell.sellPrice - item.avgCost;
                    return (
                      <div
                        key={item.goodId}
                        className="bg-[#211912] border border-[#c89a4d]/30 rounded px-3.5 py-2 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#faf0d7]">{TRADE_GOODS[item.goodId].name}</div>
                          <div className="text-[11px] text-[#bfb096]">Avg Paid: {item.avgCost}g/crate</div>
                          <div className="text-[10px] text-[#8be3b1] truncate">
                            Best Sell: {bestSell.portName} ({bestSell.sellPrice}g ·{' '}
                            {estDelta >= 0 ? `+${estDelta}g` : `${estDelta}g`}/u)
                          </div>
                        </div>
                        <span className="font-mono-num text-sm font-bold text-[#ffd86b] shrink-0">x{item.qty}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Special Naval Ordnance Magazine */}
          {(filter === 'all' || filter === 'ordnance') && (
            <div className="grid grid-cols-3 gap-2.5">
              {(['chain', 'incendiary', 'heavy'] as CannonAmmoType[]).map((ammo) => {
                const spec = CANNON_AMMO_SPECS[ammo];
                const count = hud.ammoStock[ammo] ?? 0;
                return (
                  <div key={ammo} className="bg-[#18120d] border border-[#c89a4d]/25 rounded px-3 py-2 flex items-center justify-between">
                    <div>
                      <div className="text-[11px] font-semibold" style={{ color: spec.colorHex }}>{spec.name}</div>
                      <div className="text-[10px] text-[#baa98f]">{spec.roleHint}</div>
                    </div>
                    <div className="font-mono-num text-base font-bold text-[#f5e7cb]">{count}</div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Career Log Stats */}
          <div className="pt-3 border-t border-[#c89a4d]/25 text-xs text-[#cbbca1] flex flex-wrap gap-x-5 gap-y-1">
            <span>Treasures: <strong className="font-mono-num text-[#f5e7cb]">{hud.progression.stats.treasuresFound}</strong></span>
            <span>Skeletons: <strong className="font-mono-num text-[#f5e7cb]">{hud.progression.stats.skeletonsDefeated}</strong></span>
            <span>Ships Sunk: <strong className="font-mono-num text-[#f5e7cb]">{hud.progression.stats.shipsSunk}</strong></span>
            <span>Boarded: <strong className="font-mono-num text-[#f5e7cb]">{hud.progression.stats.shipsBoarded}</strong></span>
            <span>Dread Admiral: <strong className="text-[#ffd86b]">{hud.progression.stats.dreadAdmiralDefeated ? 'Defeated' : 'At Large'}</strong></span>
            <span>Serpent: <strong className="text-[#f5e7cb]">{hud.progression.stats.serpentDefeated ? 'Slain' : 'Unslain'}</strong></span>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ======================== HARBOR VOYAGE CONTRACT BOARD ======================== */
const VOYAGE_FILTER_TABS: Array<{ id: 'all' | VoyageCategory; label: string }> = [
  { id: 'all', label: 'All Voyages' },
  { id: 'legendary', label: 'Legendary Voyages' },
  { id: 'faction', label: 'Faction' },
  { id: 'treasure', label: 'Treasure' },
  { id: 'bounty', label: 'Bounty' },
  { id: 'delivery', label: 'Delivery' },
  { id: 'exploration', label: 'Exploration' },
  { id: 'monster_hunt', label: 'Monster Hunt' },
];

export const QuestLogModal: React.FC<{
  hud: HudSnapshot;
  onTrackQuest: (id: string) => void;
  onAcceptAdventure?: (id: GrandAdventureId) => void;
  onLaunchAdventure?: (id: GrandAdventureId) => void;
  onPauseAdventure?: () => void;
  onResumeAdventure?: (id: GrandAdventureId) => void;
  onAbandonAdventure?: (id: GrandAdventureId) => void;
  onOpenAdventureEncounter?: () => void;
  onAcceptInfiniteVoyage?: (contractId: string) => void;
  onDeclineInfiniteVoyage?: (contractId: string) => void;
  onRefreshInfiniteVoyages?: () => void;
  onAbandonInfiniteVoyage?: () => void;
  onRevealInfiniteVoyageHint?: () => void;
  onResolveInfiniteVoyageCheckpoint?: () => void;
  onClaimInfiniteVoyageReward?: () => void;
  onClose: () => void;
}> = ({
  hud,
  onTrackQuest,
  onAcceptAdventure,
  onLaunchAdventure,
  onPauseAdventure,
  onResumeAdventure,
  onAbandonAdventure,
  onOpenAdventureEncounter,
  onAcceptInfiniteVoyage,
  onDeclineInfiniteVoyage,
  onRefreshInfiniteVoyages,
  onAbandonInfiniteVoyage,
  onRevealInfiniteVoyageHint,
  onResolveInfiniteVoyageCheckpoint,
  onClaimInfiniteVoyageReward,
  onClose,
}) => {
  const [boardTab, setBoardTab] = useState<'contracts' | 'infinite' | 'adventures'>('contracts');
  const [categoryFilter, setCategoryFilter] = useState<'all' | VoyageCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'completed'>('all');
  const filteredQuests = QUESTS.filter((q) => {
    if (categoryFilter !== 'all' && q.category !== categoryFilter) return false;
    const isCompleted = Boolean(hud.progression.quests[q.id]?.completed);
    if (statusFilter === 'active' && isCompleted) return false;
    if (statusFilter === 'completed' && !isCompleted) return false;
    return true;
  });
  const completedTotal = QUESTS.filter((q) => hud.progression.quests[q.id]?.completed).length;
  const advSummary = hud.adventureSummary;
  const ivSummary = hud.infiniteVoyage;

  return (
    <div data-testid="quest-log-modal" className="fixed inset-0 z-30 flex items-center justify-center bg-[#060d14]/82 p-4">
      <div className="parchment-panel rounded-lg w-full max-w-4xl max-h-[89vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#c89a4d]/35 gap-4">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-[#d9a441] font-semibold">
              Tortuga Harbor Contract Board · {completedTotal}/{QUESTS.length} Contracts ·{' '}
              {ivSummary?.completedCount ?? 0} Infinite Voyages ·{' '}
              {advSummary.completedCount}/{advSummary.totalCount} Grand Adventures
            </div>
            <h2 className="font-display text-xl font-bold text-[#f7e5be]">
              {boardTab === 'adventures'
                ? 'The Great Adventures Board'
                : boardTab === 'infinite'
                  ? 'Infinite Voyage Procedural Board'
                  : "Captain's Voyage Contracts"}
            </h2>
            <p className="text-xs text-[#cbbca1]">
              {boardTab === 'adventures'
                ? 'Multi-stage maritime expeditions combining investigation, navigation, diving, naval warfare, and fateful choices.'
                : boardTab === 'infinite'
                  ? 'Seed-verified procedural expeditions tailored to your unlocked seas, rank, and live world conditions.'
                  : `Payouts scale with your pirate rank (Lv.${hud.progression.level} ${hud.progression.rankTitle})`}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
            <button
              type="button"
              data-quest-board-tab="contracts"
              onClick={() => setBoardTab('contracts')}
              className={`px-3 py-2 rounded text-xs font-semibold cursor-pointer ${
                boardTab === 'contracts'
                  ? 'bg-[#c98f2e] text-[#140e08]'
                  : 'bg-[#211912] text-[#d6c8af] border border-[#c89a4d]/35 hover:bg-[#2d2218]'
              }`}
            >
              Voyage Contracts
            </button>
            <button
              type="button"
              data-quest-board-tab="infinite"
              onClick={() => setBoardTab('infinite')}
              className={`px-3 py-2 rounded text-xs font-semibold cursor-pointer ${
                boardTab === 'infinite'
                  ? 'bg-[#c98f2e] text-[#140e08]'
                  : 'bg-[#211912] text-[#d6c8af] border border-[#c89a4d]/35 hover:bg-[#2d2218]'
              }`}
            >
              Infinite Voyages ({ivSummary?.availableCount ?? 0})
            </button>
            <button
              type="button"
              data-quest-board-tab="adventures"
              onClick={() => setBoardTab('adventures')}
              className={`px-3 py-2 rounded text-xs font-semibold cursor-pointer ${
                boardTab === 'adventures'
                  ? 'bg-[#c98f2e] text-[#140e08]'
                  : 'bg-[#211912] text-[#d6c8af] border border-[#c89a4d]/35 hover:bg-[#2d2218]'
              }`}
            >
              Grand Adventures ({advSummary.completedCount}/{advSummary.totalCount})
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer"
            >
              Close [J]
            </button>
          </div>
        </div>

        {boardTab === 'adventures' ? (
          <AdventureBoardView
            hud={hud}
            onAcceptAdventure={(id) => onAcceptAdventure?.(id)}
            onLaunchAdventure={(id) => onLaunchAdventure?.(id)}
            onPauseAdventure={() => onPauseAdventure?.()}
            onResumeAdventure={(id) => onResumeAdventure?.(id)}
            onAbandonAdventure={(id) => onAbandonAdventure?.(id)}
            onOpenEncounter={() => {
              onClose();
              onOpenAdventureEncounter?.();
            }}
          />
        ) : boardTab === 'infinite' ? (
          <div className="flex-1 overflow-y-auto px-6 py-4 bg-[#120f0c]">
            <InfiniteVoyageBoardView
              progression={hud.progression}
              playerX={hud.playerX}
              playerZ={hud.playerZ}
              onAccept={(contractId) => onAcceptInfiniteVoyage?.(contractId)}
              onDecline={(contractId) => onDeclineInfiniteVoyage?.(contractId)}
              onRefreshBoard={() => onRefreshInfiniteVoyages?.()}
              onAbandon={() => onAbandonInfiniteVoyage?.()}
              onRevealHint={() => onRevealInfiniteVoyageHint?.()}
              onResolveCheckpoint={() => onResolveInfiniteVoyageCheckpoint?.()}
              onClaimReward={() => onClaimInfiniteVoyageReward?.()}
            />
          </div>
        ) : (
          <>
            {/* Mission Category & Status Filter Bar */}
            <div className="px-6 pt-3 pb-2.5 border-b border-[#c89a4d]/25 bg-[#18120d] flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {VOYAGE_FILTER_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCategoryFilter(tab.id)}
                    className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                      categoryFilter === tab.id
                        ? 'bg-[#c98f2e] text-[#140e08]'
                        : 'bg-[#211912] text-[#d6c8af] border border-[#c89a4d]/30 hover:bg-[#2d2218]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1 text-[11px]">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'active', label: 'Open' },
                    { id: 'completed', label: 'Completed' },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    data-quest-status-filter={st.id}
                    onClick={() => setStatusFilter(st.id)}
                    className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                      statusFilter === st.id
                        ? 'bg-[#35281c] text-[#ffd86b] border border-[#c89a4d]/60'
                        : 'text-[#bcae94] hover:text-[#f5e7cb]'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-6 overflow-y-auto space-y-3">
              {filteredQuests.length === 0 ? (
                <div className="bg-[#1b1510] border border-[#c89a4d]/25 rounded p-5 text-center text-xs text-[#bcae94]">
                  No voyage contracts match the current category and status filter.
                </div>
              ) : (
            filteredQuests.map((q) => {
              const prog = hud.progression.quests[q.id];
              const isTracked = hud.progression.activeQuestId === q.id;
              const completed = Boolean(prog?.completed);
              const scaled = scaleVoyageReward(q.rewardGold, q.rewardXp, hud.progression.level);
              const cosmeticName = q.rewardCosmetic
                ? SHIP_UPGRADES.find((u) => u.id === q.rewardCosmetic)?.name ?? q.rewardCosmetic
                : null;
              const hasDeliveryCargo =
                q.id === 'quest_merchant_delivery' && hud.progression.deliveryCargoActive && !completed;
              return (
                <div
                  key={q.id}
                  className={`rounded p-4 border ${
                    completed
                      ? 'bg-[#19241e] border-[#4ca375]/45'
                      : isTracked
                        ? 'bg-[#2a2016] border-[#e2b45c]'
                        : 'bg-[#1c1510] border-[#c89a4d]/30'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span className="font-display text-sm font-bold text-[#faf0d7]">{q.title}</span>
                        <span className="text-[11px] text-[#d9a441] capitalize">
                          {q.category.replace('_', ' ')} · {q.difficulty} · {q.destination}
                        </span>
                      </div>
                      <p className="text-xs text-[#ccc0a8] mt-1 leading-relaxed">{q.description}</p>
                      <div className="text-xs text-[#e5bb68] mt-2">
                        {q.objectiveText}:{' '}
                        <span className="font-mono-num font-bold">
                          {prog?.progress ?? 0}/{q.targetCount}
                        </span>{' '}
                        · Reward: <span className="font-mono-num">{scaled.gold}g</span> &amp;{' '}
                        <span className="font-mono-num">{scaled.xp} XP</span>
                        {cosmeticName ? ` · Unlocks ${cosmeticName}` : ''}
                      </div>
                      {hasDeliveryCargo && (
                        <div className="text-[11px] text-[#8be3b1] mt-1 font-semibold">
                          Sealed Tortuga Courier Cargo stowed aboard — hail The Golden Nautilus at sea to deliver.
                        </div>
                      )}
                    </div>
                    <div className="shrink-0">
                      {completed ? (
                        <span className="text-xs font-semibold text-[#7ae0a9]">Completed</span>
                      ) : isTracked ? (
                        <span className="text-xs font-semibold text-[#ffd86b]">Tracking</span>
                      ) : (
                        <button
                          type="button"
                          data-track-quest={q.id}
                          onClick={() => onTrackQuest(q.id)}
                          className="px-3 py-1.5 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-semibold text-xs rounded cursor-pointer"
                        >
                          Track
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

/* ======================== AT-SEA MERCHANT VESSEL MODAL ======================== */
export const MerchantVesselModal: React.FC<{
  hud: HudSnapshot;
  onSellAtSea: () => void;
  onDeliverCargo: () => void;
  onBuySupply: (kind: 'planks' | 'cannonballs' | 'provisions') => void;
  onBuyOrdnance?: (ammo: CannonAmmoType) => void;
  onClose: () => void;
}> = ({ hud, onSellAtSea, onDeliverCargo, onBuySupply, onBuyOrdnance, onClose }) => {
  const seaQuote = computeAtSeaSaleValue(hud.progression);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060d14]/82 p-4">
      <div className="parchment-panel rounded-lg w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#c89a4d]/35">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-[#7ed6e6] font-semibold">
              Guild Trading Brigantine · Open Sea Rendezvous
            </div>
            <h2 className="font-display text-xl font-bold text-[#f7e5be]">The Golden Nautilus</h2>
          </div>
          <div className="flex items-center gap-4">
            <span className="font-mono-num text-sm font-bold text-[#ffd86b]">
              {hud.progression.gold} Gold
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer"
            >
              Cast Off
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          <p className="text-sm text-[#e8d9be] italic border-b border-[#c89a4d]/25 pb-4">
            &ldquo;Ahoy, Captain! No need to haul plunder all the way back to port — we pay honest coin right off the rail and carry fresh sea supplies.&rdquo;
          </p>

          {/* Active Courier Delivery Contract */}
          {hud.progression.deliveryCargoActive && (
            <div className="bg-[#192822] border border-[#52a67a]/55 rounded p-4 flex items-center justify-between gap-4">
              <div>
                <div className="font-display text-sm font-bold text-[#a6f4ca]">
                  Sealed Tortuga Courier Crate Ready
                </div>
                <div className="text-xs text-[#cde8da] mt-0.5">
                  Hand over the sealed harbor dispatch to complete your Sea Courier voyage contract.
                </div>
              </div>
              <button
                type="button"
                onClick={onDeliverCargo}
                className="px-4 py-2 bg-[#49a375] hover:bg-[#5ab888] text-[#0c1a12] font-bold text-xs rounded whitespace-nowrap cursor-pointer"
              >
                Deliver Cargo
              </button>
            </div>
          )}

          {/* At-Sea Treasure Trade */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xs uppercase tracking-wider text-[#d9a441]">
                Trade Stowed Plunder at Sea (90% Convenience Payout)
              </h3>
              <span className="font-mono-num text-xs text-[#ffd86b]">
                {seaQuote.count} items · {seaQuote.gold}g
              </span>
            </div>
            {seaQuote.count === 0 ? (
              <div className="bg-[#1b1510] border border-[#c89a4d]/25 rounded p-4 text-xs text-[#bfb096]">
                No treasure chests aboard to trade. Salvage shipwrecks or dig island chests to sell at sea.
              </div>
            ) : (
              <>
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {hud.progression.treasures.map((t) => (
                    <div
                      key={t.uid}
                      className="bg-[#211912] border border-[#c89a4d]/30 rounded px-3.5 py-2 flex items-center justify-between text-xs"
                    >
                      <span className="font-semibold text-[#faf0d7]">{t.name}</span>
                      <span className="font-mono-num text-[#ffd86b] font-bold">
                        +{Math.round(t.value * 0.9)}g
                      </span>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={onSellAtSea}
                  className="w-full py-2.5 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-display font-bold text-sm rounded border border-[#f5d384] cursor-pointer"
                >
                  Trade All Cargo at Sea for {seaQuote.gold} Gold
                </button>
              </>
            )}
          </div>

          {/* Discounted Open-Sea Provisions & Ordnance */}
          <div>
            <h3 className="font-display text-xs uppercase tracking-wider text-[#d9a441] mb-2">
              Merchant Brig Sea Supplies
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => onBuySupply('planks')}
                className="bg-[#211912] hover:bg-[#31241a] border border-[#c89a4d]/40 rounded p-3 text-left cursor-pointer"
              >
                <div className="text-xs font-bold text-[#faf0d7]">+6 Timber Planks</div>
                <div className="text-[11px] text-[#b9aa90] mt-0.5">Stock: {hud.progression.planks}</div>
                <div className="font-mono-num text-xs text-[#ffd86b] mt-1">28 Gold</div>
              </button>
              <button
                type="button"
                onClick={() => onBuySupply('cannonballs')}
                className="bg-[#211912] hover:bg-[#31241a] border border-[#c89a4d]/40 rounded p-3 text-left cursor-pointer"
              >
                <div className="text-xs font-bold text-[#faf0d7]">+16 Cannonballs</div>
                <div className="text-[11px] text-[#b9aa90] mt-0.5">Stock: {hud.progression.cannonballs}</div>
                <div className="font-mono-num text-xs text-[#ffd86b] mt-1">36 Gold</div>
              </button>
              <button
                type="button"
                onClick={() => onBuySupply('provisions')}
                className="bg-[#211912] hover:bg-[#31241a] border border-[#c89a4d]/40 rounded p-3 text-left cursor-pointer"
              >
                <div className="text-xs font-bold text-[#7ef2b8]">+3 Grog Provisions</div>
                <div className="text-[11px] text-[#b9aa90] mt-0.5">Stock: {hud.progression.provisions}/6</div>
                <div className="font-mono-num text-xs text-[#ffd86b] mt-1">20 Gold</div>
              </button>
            </div>
            {onBuyOrdnance && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-2.5">
                {(['chain', 'incendiary', 'heavy'] as CannonAmmoType[]).map((ammo) => {
                  const spec = CANNON_AMMO_SPECS[ammo];
                  const seaCost = Math.round(spec.shopPackCost * 0.85);
                  return (
                    <button
                      key={ammo}
                      type="button"
                      onClick={() => onBuyOrdnance(ammo)}
                      className="bg-[#211912] hover:bg-[#31241a] border border-[#c89a4d]/40 rounded p-3 text-left cursor-pointer"
                    >
                      <div className="text-xs font-bold" style={{ color: spec.colorHex }}>
                        +{spec.shopPackCount} {spec.name}
                      </div>
                      <div className="text-[11px] text-[#b9aa90] mt-0.5">
                        {spec.roleHint} · Stock: {hud.ammoStock[ammo]}
                      </div>
                      <div className="font-mono-num text-xs text-[#ffd86b] mt-1">{seaCost} Gold</div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ======================== NPC MERCHANT / DIALOGUE MODAL ======================== */
export const NpcModal: React.FC<{
  npcId: NpcId;
  hud: HudSnapshot;
  onSellAll: () => void;
  onBuyUpgrade: (id: string) => void;
  onBuyDivingGear?: (id: DivingGearId) => void;
  onBuySupply: (kind: 'planks' | 'cannonballs' | 'pistol_ammo' | 'repair_hull' | 'provisions') => void;
  onBuyShipClass?: (shipClass: ShipClassId) => void;
  onBuyOrdnance?: (ammo: CannonAmmoType) => void;
  onBuyMap: (mapId: string) => void;
  onTrackQuest: (questId: string) => void;
  onOpenSociety?: (tab: SocietyModalTab, portId?: PortId) => void;
  onOpenCrew?: () => void;
  onOpenMastery?: () => void;
  onClose: () => void;
}> = ({
  npcId,
  hud,
  onSellAll,
  onBuyUpgrade,
  onBuyDivingGear,
  onBuySupply,
  onBuyShipClass,
  onBuyOrdnance,
  onBuyMap,
  onTrackQuest,
  onOpenSociety,
  onOpenCrew,
  onOpenMastery,
  onClose,
}) => {
  const npc = HARBOR_NPCS.find((n) => n.id === npcId) ?? HARBOR_NPCS[0];
  const [shipTab, setShipTab] = useState<UpgradeCategory>('sails');

  const treasureTotal = hud.progression.treasures.reduce((sum, t) => sum + t.value, 0);
  const divingStats = getDivingStats(hud.progression.frontier.ownedDivingGear);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060d14]/82 p-4">
      <div className="parchment-panel rounded-lg w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#c89a4d]/35">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-[#d9a441] font-semibold">
              {npc.role}
            </div>
            <h2 className="font-display text-xl font-bold text-[#f7e5be]">{npc.name}</h2>
          </div>
          <div className="flex items-center gap-4">
            <span className="font-mono-num text-sm font-bold text-[#ffd86b]">
              {hud.progression.gold} Gold
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer"
            >
              Farewell
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          <div className="border-b border-[#c89a4d]/25 pb-4 space-y-1.5">
            <p className="text-sm text-[#e8d9be] italic">
              &ldquo;{npc.greeting}&rdquo;
            </p>
            {hud.progression.worldSim?.npcs?.[npc.id] && (
              <div className="text-xs text-[#9be1ff] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span>
                  Routine: {hud.progression.worldSim.npcs[npc.id].activityLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-[#c7d3dc]">
                  {hud.progression.worldSim.npcs[npc.id].contextualLine}
                </span>
              </div>
            )}
          </div>

          {/* GOLD MERCHANT */}
          {npcId === 'gold_merchant' && (
            <div className="space-y-4">
              {hud.progression.treasures.length === 0 ? (
                <div className="bg-[#1b1510] border border-[#c89a4d]/25 rounded p-5 text-sm text-[#c7baa2]">
                  You have no treasure chests aboard right now. Dig up chests on Skull Island, Forgotten Fortress, or The Misty Island, then bring them back to sell!
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    {hud.progression.treasures.map((t) => (
                      <div
                        key={t.uid}
                        className="flex items-center justify-between bg-[#211912] border border-[#c89a4d]/35 rounded px-4 py-2.5"
                      >
                        <div>
                          <div className="text-sm font-bold text-[#faf0d7]">{t.name}</div>
                          <div className="text-xs text-[#bfb096]">{t.description}</div>
                        </div>
                        <span className="font-mono-num text-sm font-bold text-[#ffd86b]">
                          +{t.value} g
                        </span>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={onSellAll}
                    className="w-full py-3 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-display font-bold text-base rounded border border-[#f5d384] cursor-pointer"
                  >
                    Sell All Treasure for {treasureTotal} Gold
                  </button>
                </>
              )}
            </div>
          )}

          {/* SHIPWRIGHT, CROWNFALL & NEW HAVEN SHIPWRIGHT */}
          {(npcId === 'shipwright' || npcId === 'crownfall_shipwright' || npcId === 'newhaven_shipwright') && (() => {
            const shipStats = getUpgradeStats(hud.progression.upgrades, hud.progression);
            return (
            <div className="space-y-5">
              {/* Current Ship Performance Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <div className="bg-[#18130e] border border-[#c89a4d]/30 rounded px-3 py-2">
                  <div className="text-[10px] uppercase tracking-wider text-[#b6a68c]">Sail Speed</div>
                  <div className="font-mono-num text-sm font-bold text-[#9bdbf5] mt-0.5">
                    {Math.round(shipStats.sailMultiplier * 100)}%
                  </div>
                </div>
                <div className="bg-[#18130e] border border-[#c89a4d]/30 rounded px-3 py-2">
                  <div className="text-[10px] uppercase tracking-wider text-[#b6a68c]">Max Hull</div>
                  <div className="font-mono-num text-sm font-bold text-[#8be3b1] mt-0.5">
                    {shipStats.maxHull} HP
                  </div>
                </div>
                <div className="bg-[#18130e] border border-[#c89a4d]/30 rounded px-3 py-2">
                  <div className="text-[10px] uppercase tracking-wider text-[#b6a68c]">Broadside</div>
                  <div className="font-mono-num text-sm font-bold text-[#ffb26b] mt-0.5">
                    {shipStats.salvoSize}x · {Math.round(shipStats.cannonMultiplier * 100)}%
                  </div>
                </div>
                <div className="bg-[#18130e] border border-[#c89a4d]/30 rounded px-3 py-2">
                  <div className="text-[10px] uppercase tracking-wider text-[#b6a68c]">Agility</div>
                  <div className="font-mono-num text-sm font-bold text-[#e5bb68] mt-0.5">
                    {Math.round(shipStats.turnMultiplier * 100)}%
                  </div>
                </div>
                <div className="bg-[#18130e] border border-[#c89a4d]/30 rounded px-3 py-2">
                  <div className="text-[10px] uppercase tracking-wider text-[#b6a68c]">Cargo Hold</div>
                  <div className="font-mono-num text-sm font-bold text-[#ffd86b] mt-0.5">
                    {shipStats.maxStorage} Chests
                  </div>
                </div>
              </div>

              {/* Shipyard Vessel Classes (3 Core + 3 Legendary Far Meridian Classes) */}
              {onBuyShipClass && (
                <div>
                  <h3 className="font-display text-xs uppercase tracking-wider text-[#d9a441] mb-2">
                    Shipyard Warship &amp; Legendary Expedition Classes (Functional Stats)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {SHIP_CLASS_ORDER.map((cls) => {
                      const spec = SHIP_CLASS_SPECS[cls];
                      const owned = hud.progression.upgrades.ownedShipClasses.includes(cls);
                      const active = hud.progression.upgrades.shipClass === cls;
                      const locked = !owned && hud.progression.level < spec.minLevel;
                      const isLegendary = cls === 'wayfarer' || cls === 'iron_tide' || cls === 'meridian';
                      return (
                        <div
                          key={cls}
                          className={`rounded p-3 border flex flex-col justify-between gap-2 ${
                            active
                              ? 'bg-[#2a2016] border-[#e2b45c]'
                              : isLegendary
                                ? 'bg-[#172029] border-[#38e8ff]/40'
                                : 'bg-[#1c1510] border-[#c89a4d]/30'
                          }`}
                        >
                          <div>
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="font-display text-xs font-bold text-[#faf0d7]">{spec.name}</span>
                              <span className="text-[10px] text-[#9bdbf5] font-mono-num">{spec.salvoSize}x Salvo</span>
                            </div>
                            <div className="text-[11px] text-[#d9a441] mt-0.5">
                              {isLegendary ? 'Legendary Class · ' : ''}{spec.tagline}
                            </div>
                            <p className="text-[11px] text-[#bfb096] mt-1 leading-snug">{spec.description}</p>
                            <div className="text-[10px] text-[#cbbca1] mt-1.5 font-mono-num">
                              Hull +{spec.hullBonus} · Speed {Math.round(spec.speedMult * 100)}% · Turn {Math.round(spec.turnMult * 100)}% · Hold +{spec.storageBonus} · {spec.equipmentSlots} Mod Slot{spec.equipmentSlots > 1 ? 's' : ''}
                            </div>
                            {!active && (() => {
                              const curSpec = SHIP_CLASS_SPECS[hud.progression.upgrades.shipClass] ?? SHIP_CLASS_SPECS.sloop;
                              const hullDiff = spec.hullBonus - curSpec.hullBonus;
                              const speedDiff = Math.round((spec.speedMult - curSpec.speedMult) * 100);
                              const salvoDiff = spec.salvoSize - curSpec.salvoSize;
                              return (
                                <div className="text-[10px] font-mono-num mt-1 flex flex-wrap gap-2">
                                  <span className={hullDiff >= 0 ? 'text-[#7ef2b8]' : 'text-[#ff8f7d]'}>
                                    vs Current: {hullDiff >= 0 ? `+${hullDiff}` : hullDiff} Hull
                                  </span>
                                  <span className={speedDiff >= 0 ? 'text-[#7ef2b8]' : 'text-[#ff8f7d]'}>
                                    {speedDiff >= 0 ? `+${speedDiff}%` : `${speedDiff}%`} Speed
                                  </span>
                                  {salvoDiff !== 0 && (
                                    <span className={salvoDiff > 0 ? 'text-[#ffd86b]' : 'text-[#ff8f7d]'}>
                                      {salvoDiff > 0 ? `+${salvoDiff}` : salvoDiff} Salvo
                                    </span>
                                  )}
                                </div>
                              );
                            })()}
                          </div>
                          <button
                            type="button"
                            disabled={active || locked}
                            onClick={() => onBuyShipClass(cls)}
                            className={`w-full py-1.5 rounded text-xs font-bold cursor-pointer ${
                              active
                                ? 'bg-[#2a3b2e] text-[#8be3b1] cursor-default'
                                : locked
                                  ? 'bg-[#1a1715] text-[#8a7d6a] cursor-not-allowed'
                                  : owned
                                    ? 'bg-[#364d61] hover:bg-[#46637c] text-[#f4e8ce]'
                                    : 'bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08]'
                            }`}
                          >
                            {active
                              ? 'Commanding'
                              : locked
                                ? `Requires Lv.${spec.minLevel}`
                                : owned
                                  ? 'Take Command'
                                  : `Commission · ${spec.cost}g`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Quick Supplies, Drydock Repair & Naval Ordnance */}
              <div>
                <h3 className="font-display text-xs uppercase tracking-wider text-[#d9a441] mb-2">
                  Ship Supplies, Drydock Repair &amp; Special Ordnance
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onBuySupply('provisions')}
                    className="bg-[#211912] hover:bg-[#31241a] border border-[#c89a4d]/40 rounded p-3 text-left cursor-pointer"
                  >
                    <div className="text-xs font-bold text-[#7ef2b8]">+3 Grog (Heal)</div>
                    <div className="font-mono-num text-xs text-[#ffd86b] mt-1">25 Gold</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onBuySupply('repair_hull')}
                    className="bg-[#211912] hover:bg-[#31241a] border border-[#c89a4d]/40 rounded p-3 text-left cursor-pointer"
                  >
                    <div className="text-xs font-bold text-[#faf0d7]">Full Ship Repair</div>
                    <div className="font-mono-num text-xs text-[#ffd86b] mt-1">40 Gold</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onBuySupply('planks')}
                    className="bg-[#211912] hover:bg-[#31241a] border border-[#c89a4d]/40 rounded p-3 text-left cursor-pointer"
                  >
                    <div className="text-xs font-bold text-[#faf0d7]">+6 Timber Planks</div>
                    <div className="font-mono-num text-xs text-[#ffd86b] mt-1">35 Gold</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onBuySupply('cannonballs')}
                    className="bg-[#211912] hover:bg-[#31241a] border border-[#c89a4d]/40 rounded p-3 text-left cursor-pointer"
                  >
                    <div className="text-xs font-bold text-[#faf0d7]">+16 Standard Shot</div>
                    <div className="font-mono-num text-xs text-[#ffd86b] mt-1">45 Gold</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onBuySupply('pistol_ammo')}
                    className="bg-[#211912] hover:bg-[#31241a] border border-[#c89a4d]/40 rounded p-3 text-left cursor-pointer"
                  >
                    <div className="text-xs font-bold text-[#faf0d7]">+12 Pistol Shot</div>
                    <div className="font-mono-num text-xs text-[#ffd86b] mt-1">30 Gold</div>
                  </button>
                </div>

                {onBuyOrdnance && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-2.5">
                    {(['chain', 'incendiary', 'heavy'] as CannonAmmoType[]).map((ammo) => {
                      const spec = CANNON_AMMO_SPECS[ammo];
                      return (
                        <button
                          key={ammo}
                          type="button"
                          onClick={() => onBuyOrdnance(ammo)}
                          className="bg-[#211912] hover:bg-[#31241a] border border-[#c89a4d]/40 rounded p-3 text-left cursor-pointer"
                        >
                          <div className="text-xs font-bold" style={{ color: spec.colorHex }}>
                            +{spec.shopPackCount} {spec.name}
                          </div>
                          <div className="text-[11px] text-[#b9aa90] mt-0.5">
                            {spec.roleHint} · Stock: {hud.ammoStock[ammo]}
                          </div>
                          <div className="font-mono-num text-xs text-[#ffd86b] mt-1">{spec.shopPackCost} Gold</div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Ship Upgrades & Customization Tabs */}
              <div>
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {(['sails', 'hull', 'cannons', 'flag', 'storage', 'figurehead', 'outfit'] as UpgradeCategory[]).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setShipTab(cat)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded capitalize cursor-pointer ${
                        shipTab === cat
                          ? 'bg-[#c98f2e] text-[#140e08]'
                          : 'bg-[#1c1510] text-[#d6c8af] border border-[#c89a4d]/30 hover:bg-[#2a2016]'
                      }`}
                    >
                      {cat === 'figurehead' ? 'Figurehead' : cat === 'outfit' ? 'Captain Outfit' : cat}
                    </button>
                  ))}
                </div>

                <div className="space-y-2.5">
                  {SHIP_UPGRADES.filter((u) => u.category === shipTab).map((u) => {
                    const owned = hud.progression.upgrades.ownedIds.includes(u.id);
                    const equipped = hud.progression.upgrades[u.category] === u.id;
                    const locked = !owned && hud.progression.level < u.minLevel;
                    return (
                      <div
                        key={u.id}
                        className="bg-[#211912] border border-[#c89a4d]/35 rounded px-4 py-3 flex items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className="w-5 h-5 rounded-sm border border-[#f2d699]/50 shrink-0"
                            style={{ backgroundColor: u.colorHex }}
                          />
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-[#faf0d7]">{u.name}</span>
                              <span
                                className={`text-[10px] font-bold uppercase ${
                                  u.category === 'flag' || u.category === 'figurehead' || u.category === 'outfit'
                                    ? 'text-[#c9b896]'
                                    : 'text-[#67e8f9]'
                                }`}
                              >
                                {u.category === 'flag' || u.category === 'figurehead' || u.category === 'outfit'
                                  ? 'Visual Only'
                                  : 'Functional Stat'}
                              </span>
                            </div>
                            <div className="text-xs text-[#bfb096]">{u.description}</div>
                            {!equipped && (() => {
                              const curItem = SHIP_UPGRADES.find((x) => x.id === hud.progression.upgrades[u.category]);
                              if (!curItem) return null;
                              let deltaText: string | null = null;
                              let positive = true;
                              if (u.category === 'sails' && u.sailBonus !== undefined && curItem.sailBonus !== undefined) {
                                const d = Math.round((u.sailBonus - curItem.sailBonus) * 100);
                                if (d !== 0) {
                                  positive = d > 0;
                                  deltaText = `${d > 0 ? `+${d}%` : `${d}%`} Sail Speed vs equipped`;
                                }
                              } else if (u.category === 'hull' && u.hullBonus !== undefined && curItem.hullBonus !== undefined) {
                                const d = u.hullBonus - curItem.hullBonus;
                                if (d !== 0) {
                                  positive = d > 0;
                                  deltaText = `${d > 0 ? `+${d}` : d} Max Hull vs equipped`;
                                }
                              } else if (u.category === 'cannons' && u.cannonBonus !== undefined && curItem.cannonBonus !== undefined) {
                                const d = Math.round((u.cannonBonus - curItem.cannonBonus) * 100);
                                if (d !== 0) {
                                  positive = d > 0;
                                  deltaText = `${d > 0 ? `+${d}%` : `${d}%`} Cannon Damage vs equipped`;
                                }
                              } else if (u.category === 'storage' && u.storageBonus !== undefined && curItem.storageBonus !== undefined) {
                                const d = u.storageBonus - curItem.storageBonus;
                                if (d !== 0) {
                                  positive = d > 0;
                                  deltaText = `${d > 0 ? `+${d}` : d} Treasure Hold slots vs equipped`;
                                }
                              }
                              return deltaText ? (
                                <div className={`text-[10px] font-mono-num mt-0.5 ${positive ? 'text-[#7ef2b8]' : 'text-[#ff8f7d]'}`}>
                                  {deltaText}
                                </div>
                              ) : null;
                            })()}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={equipped || locked}
                          onClick={() => onBuyUpgrade(u.id)}
                          className={`px-4 py-2 rounded text-xs font-bold whitespace-nowrap cursor-pointer ${
                            equipped
                              ? 'bg-[#2a3b2e] text-[#8be3b1] cursor-default'
                              : locked
                                ? 'bg-[#1a1715] text-[#8a7d6a] cursor-not-allowed'
                                : owned
                                  ? 'bg-[#364d61] hover:bg-[#46637c] text-[#f4e8ce]'
                                  : 'bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08]'
                          }`}
                        >
                          {equipped
                            ? 'Equipped'
                            : locked
                              ? `Req Lv.${u.minLevel}`
                              : owned
                                ? 'Equip'
                                : `Buy · ${u.cost}g`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* V6 Deep-Sea Diving Equipment Outfitter */}
              {onBuyDivingGear && (
                <div className="pt-4 border-t border-[#22d3ee]/30 space-y-2.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-display text-xs uppercase tracking-wider text-[#67e8f9]">
                      Deep-Sea Diving Outfitter (The Sunken Kingdom)
                    </h3>
                    <span className="font-mono-num text-[11px] text-[#a5f3fc]">
                      O2 {divingStats.maxOxygen} · Swim {Math.round(divingStats.swimSpeedMult * 100)}% · Vis {divingStats.visibilityRange}m
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {DIVING_GEAR_CATALOG.map((gear) => {
                      const owned = hud.progression.frontier.ownedDivingGear.includes(gear.id);
                      const locked = !owned && hud.progression.level < gear.minLevel;
                      return (
                        <div
                          key={gear.id}
                          className={`rounded p-3 border flex items-center justify-between gap-3 ${
                            owned
                              ? 'bg-[#122b35] border-[#22d3ee]/55'
                              : 'bg-[#161c22] border-[#3b6a7a]/40'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#ecfeff]">{gear.name}</div>
                            <div className="text-[11px] text-[#a5cad6] mt-0.5 leading-snug">
                              {gear.description}
                            </div>
                          </div>
                          <button
                            type="button"
                            data-buy-diving={gear.id}
                            disabled={owned || locked}
                            onClick={() => onBuyDivingGear(gear.id)}
                            className={`px-3 py-1.5 rounded text-xs font-bold whitespace-nowrap cursor-pointer shrink-0 ${
                              owned
                                ? 'bg-[#1f4754] text-[#7ef2b8] cursor-default'
                                : locked
                                  ? 'bg-[#181d22] text-[#7a8b94] cursor-not-allowed'
                                  : 'bg-[#1b9ab3] hover:bg-[#22b8d6] text-[#051821]'
                            }`}
                          >
                            {owned ? 'Equipped' : locked ? `Lv.${gear.minLevel}` : `${gear.cost}g`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
            );
          })()}

          {/* MAP TRADER */}
          {npcId === 'map_trader' && (
            <div className="space-y-2.5">
              {TREASURE_MAPS_CATALOG.map((m) => {
                const owned = hud.progression.maps.some((om) => om.id === m.id);
                return (
                  <div
                    key={m.id}
                    className="bg-[#211912] border border-[#c89a4d]/35 rounded px-4 py-3 flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="text-sm font-bold text-[#faf0d7]">{m.title}</div>
                      <div className="text-xs text-[#bfb096]">{m.clue}</div>
                    </div>
                    <button
                      type="button"
                      disabled={owned}
                      onClick={() => onBuyMap(m.id)}
                      className={`px-4 py-2 rounded text-xs font-bold whitespace-nowrap cursor-pointer ${
                        owned
                          ? 'bg-[#2a3b2e] text-[#8be3b1] cursor-default'
                          : 'bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08]'
                      }`}
                    >
                      {owned ? 'Owned' : `Buy Chart · ${m.cost}g`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* HARBOR MASTER & MYSTERIOUS STRANGER */}
          {(npcId === 'harbor_master' || npcId === 'mysterious_stranger') && (
            <div className="space-y-2.5">
              {QUESTS.filter((q) =>
                npcId === 'mysterious_stranger'
                  ? q.id === 'quest_deep_sea_nightmare' || q.id === 'quest_pirate_hunter'
                  : true,
              ).map((q) => {
                const prog = hud.progression.quests[q.id];
                const isTracked = hud.progression.activeQuestId === q.id;
                const scaled = scaleVoyageReward(q.rewardGold, q.rewardXp, hud.progression.level);
                return (
                  <div
                    key={q.id}
                    className="bg-[#211912] border border-[#c89a4d]/35 rounded px-4 py-3 flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span className="text-sm font-bold text-[#faf0d7]">{q.title}</span>
                        <span className="text-[11px] text-[#d9a441] capitalize">
                          {q.category.replace('_', ' ')} · {q.difficulty} · {q.destination}
                        </span>
                      </div>
                      <div className="text-xs text-[#bfb096] mt-0.5">{q.description}</div>
                      <div className="text-xs text-[#e5bb68] mt-1">
                        Reward: {scaled.gold} Gold · {scaled.xp} XP
                      </div>
                    </div>
                    {prog?.completed ? (
                      <span className="text-xs font-bold text-[#8be3b1] whitespace-nowrap">
                        Completed
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onTrackQuest(q.id);
                          onClose();
                        }}
                        className="px-4 py-2 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-bold text-xs rounded whitespace-nowrap cursor-pointer"
                      >
                        {isTracked ? 'Active' : 'Accept Voyage'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* V5, V6 & V11 SETTLEMENT NPCS: TAVERN, CARGO TRADERS, FACTION ENVOYS, CROWNFALL, FRONTIER & NEW HAVEN */}
          {(npcId === 'tavern_recruiter' ||
            npcId === 'cargo_trader' ||
            npcId === 'faction_envoy' ||
            npcId === 'merchant_factor' ||
            npcId === 'navy_quartermaster' ||
            npcId === 'abyssal_archivist' ||
            npcId === 'palm_fisherman' ||
            npcId === 'palm_trader' ||
            npcId === 'crownfall_harbormaster' ||
            npcId === 'crownfall_merchant' ||
            npcId === 'crownfall_admiral' ||
            npcId === 'crownfall_archivist' ||
            npcId === 'ashen_prospector' ||
            npcId === 'newhaven_expedition_master' ||
            npcId === 'newhaven_trader' ||
            npcId === 'newhaven_archivist') && (() => {
              const portMap: Partial<Record<NpcId, PortId>> = {
                cargo_trader: 'tortuga',
                merchant_factor: 'skull_island',
                navy_quartermaster: 'forgotten_fortress',
                abyssal_archivist: 'misty_island',
                palm_trader: 'palm_haven',
                palm_fisherman: 'palm_haven',
                crownfall_harbormaster: 'crownfall',
                crownfall_merchant: 'crownfall',
                crownfall_admiral: 'crownfall',
                crownfall_archivist: 'crownfall',
                ashen_prospector: 'ashen_frontier',
                newhaven_expedition_master: 'new_haven',
                newhaven_trader: 'new_haven',
                newhaven_archivist: 'new_haven',
              };
              const linkedPort = portMap[npcId];
              const linkedFaction = linkedPort ? PORT_ECONOMY_SPECS[linkedPort].factionId : 'free_sailors';
              const rep = hud.progression.society.reputation[linkedFaction] ?? 0;
              const tierMeta = getReputationTierMeta(rep);
              const offeredQuestIds = SETTLEMENT_NPC_QUEST_MAP[npcId] ?? [];
              const offeredQuests = QUESTS.filter((q) => offeredQuestIds.includes(q.id));
              const sellsTreasure =
                npcId === 'crownfall_merchant' ||
                npcId === 'palm_trader' ||
                npcId === 'newhaven_trader';
              const offersDiving =
                npcId === 'palm_trader' ||
                npcId === 'crownfall_archivist' ||
                npcId === 'newhaven_archivist';
              const offersMasteryShortcut =
                npcId === 'newhaven_expedition_master' || npcId === 'newhaven_archivist';

              return (
                <div className="space-y-4">
                  <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-[#faf0d7]">
                        {FACTIONS[linkedFaction].name} Standing:{' '}
                        <span className="text-[#ffd86b]">
                          {tierMeta.tier} ({rep >= 0 ? `+${rep}` : rep})
                        </span>
                      </div>
                      <div className="text-xs text-[#cbbca1] mt-0.5">{tierMeta.perkSummary}</div>
                    </div>
                    {linkedPort && (
                      <div className="text-xs text-[#8adbf9] font-semibold">
                        {PORT_ECONOMY_SPECS[linkedPort].portName}
                      </div>
                    )}
                  </div>

                  {/* Regional Quests offered by Frontier & Crownfall NPCs */}
                  {offeredQuests.length > 0 && (
                    <div className="space-y-2">
                      <div className="font-display text-xs uppercase tracking-wider text-[#d9a441]">
                        Regional Expeditions &amp; Contracts
                      </div>
                      {offeredQuests.map((q) => {
                        const prog = hud.progression.quests[q.id];
                        const isTracked = hud.progression.activeQuestId === q.id;
                        const scaled = scaleVoyageReward(q.rewardGold, q.rewardXp, hud.progression.level);
                        return (
                          <div
                            key={q.id}
                            className="bg-[#211912] border border-[#c89a4d]/35 rounded px-4 py-3 flex items-center justify-between gap-3"
                          >
                            <div>
                              <div className="text-sm font-bold text-[#faf0d7]">{q.title}</div>
                              <div className="text-xs text-[#bfb096] mt-0.5">{q.objectiveText}</div>
                              <div className="text-[11px] text-[#e5bb68] mt-1">
                                Reward: {scaled.gold}g · {scaled.xp} XP
                              </div>
                            </div>
                            {prog?.completed ? (
                              <span className="text-xs font-bold text-[#8be3b1] shrink-0">Completed</span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  onTrackQuest(q.id);
                                  onClose();
                                }}
                                className="px-3.5 py-1.5 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-bold text-xs rounded whitespace-nowrap cursor-pointer shrink-0"
                              >
                                {isTracked ? 'Active' : 'Track Voyage'}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Quick Treasure Turn-in at Crownfall / Palm Haven Traders */}
                  {sellsTreasure && hud.progression.treasures.length > 0 && (
                    <button
                      type="button"
                      onClick={onSellAll}
                      className="w-full py-2.5 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-display font-bold text-sm rounded border border-[#f5d384] cursor-pointer"
                    >
                      Sell All Stowed Treasure ({hud.progression.treasures.length}) for {treasureTotal} Gold
                    </button>
                  )}

                  {/* Diving Gear Outfitter for Palm Haven Trader & Royal Archivist */}
                  {offersDiving && onBuyDivingGear && (
                    <div className="space-y-2 pt-2 border-t border-[#22d3ee]/30">
                      <div className="font-display text-xs uppercase tracking-wider text-[#67e8f9]">
                        Diving Gear Outfitter
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {DIVING_GEAR_CATALOG.map((gear) => {
                          const owned = hud.progression.frontier.ownedDivingGear.includes(gear.id);
                          const locked = !owned && hud.progression.level < gear.minLevel;
                          return (
                            <div
                              key={gear.id}
                              className="bg-[#13222b] border border-[#22d3ee]/35 rounded p-2.5 flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-[#ecfeff]">{gear.name}</div>
                                <div className="text-[10px] text-[#9ec4d1] truncate">{gear.description}</div>
                              </div>
                              <button
                                type="button"
                                disabled={owned || locked}
                                onClick={() => onBuyDivingGear(gear.id)}
                                className={`px-2.5 py-1 rounded text-[11px] font-bold shrink-0 cursor-pointer ${
                                  owned
                                    ? 'bg-[#1f4754] text-[#7ef2b8] cursor-default'
                                    : locked
                                      ? 'bg-[#181d22] text-[#7a8b94] cursor-not-allowed'
                                      : 'bg-[#1b9ab3] hover:bg-[#22b8d6] text-[#051821]'
                                }`}
                              >
                                {owned ? 'Owned' : locked ? `Lv.${gear.minLevel}` : `${gear.cost}g`}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(npcId === 'tavern_recruiter' || npcId === 'crownfall_harbormaster') && onOpenCrew && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenCrew();
                        }}
                        className="py-3 px-4 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-display font-bold text-sm rounded cursor-pointer"
                      >
                        Open Tavern Crew Recruitment [K]
                      </button>
                    )}

                    {offersMasteryShortcut && onOpenMastery && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenMastery();
                        }}
                        className="py-3 px-4 bg-[#193342] hover:bg-[#23485c] border border-[#38e8ff]/50 text-[#d8f6ff] font-display font-bold text-sm rounded cursor-pointer"
                      >
                        Expeditions, Supply Locker &amp; New Horizons [Y]
                      </button>
                    )}

                    {linkedPort && onOpenSociety && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenSociety('market', linkedPort);
                        }}
                        className="py-3 px-4 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-display font-bold text-sm rounded cursor-pointer"
                      >
                        Trade at {PORT_ECONOMY_SPECS[linkedPort].portName} Market
                      </button>
                    )}

                    {onOpenSociety && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenSociety(
                            npcId === 'faction_envoy' || npcId === 'crownfall_admiral'
                              ? 'bounties'
                              : 'factions',
                            linkedPort,
                          );
                        }}
                        className="py-3 px-4 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/50 text-[#f7e5be] font-display font-bold text-sm rounded cursor-pointer"
                      >
                        {npcId === 'faction_envoy' || npcId === 'crownfall_admiral'
                          ? 'Inspect Bounties & Wanted Ledger'
                          : 'View Factions & Trade Routes [N]'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}
        </div>
      </div>
    </div>
  );
};

/* ======================== PAUSE / SETTINGS / CREDITS / GAME OVER ======================== */
const TIME_PRESETS: Array<{ label: TimeOfDayPhase; hour: number }> = [
  { label: 'Sunrise', hour: 6.2 },
  { label: 'Morning', hour: 10.0 },
  { label: 'Afternoon', hour: 14.0 },
  { label: 'Golden Hour', hour: 17.5 },
  { label: 'Sunset', hour: 19.2 },
  { label: 'Night', hour: 23.0 },
];

type SettingsTab = 'graphics' | 'audio' | 'controls' | 'world';

export const PauseSettingsModal: React.FC<{
  isFromTitle?: boolean;
  gameSettings: GameSettings;
  weather: WeatherKind;
  timePhase: TimeOfDayPhase;
  activeSaveSlot?: SaveSlotId;
  saveSlots?: SaveSlotSummary[];
  devPerfEnabled?: boolean;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onUpdateAudio: (partial: Partial<AudioSettings>) => void;
  onSetWeather: (w: WeatherKind) => void;
  onSetTimeOfDay: (hours: number) => void;
  onManualSave?: () => void;
  onSwitchSaveSlot?: (slotId: SaveSlotId) => void;
  onExportSave?: () => void;
  onImportSave?: (rawJson: string) => { ok: boolean; message: string } | undefined;
  onUnstuckShip?: () => void;
  onReplayTutorialHints?: () => void;
  onOpenHandbook?: () => void;
  onOpenFeedback?: (tab?: 'feedback' | 'bug') => void;
  onOpenUpdateNotes?: () => void;
  onToggleDevPerf?: () => void;
  onResume: () => void;
  onResetSave: () => void;
  onReturnTitle: () => void;
}> = ({
  isFromTitle,
  gameSettings,
  weather,
  timePhase,
  activeSaveSlot = 1,
  saveSlots = [],
  devPerfEnabled = false,
  onUpdateSettings,
  onUpdateAudio,
  onSetWeather,
  onSetTimeOfDay,
  onManualSave,
  onSwitchSaveSlot,
  onExportSave,
  onImportSave,
  onUnstuckShip,
  onReplayTutorialHints,
  onOpenHandbook,
  onOpenFeedback,
  onOpenUpdateNotes,
  onToggleDevPerf,
  onResume,
  onResetSave,
  onReturnTitle,
}) => {
  const [tab, setTab] = useState<SettingsTab>('graphics');
  const [confirmReset, setConfirmReset] = useState(false);
  const [importStatus, setImportStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(
    typeof document !== 'undefined' && Boolean(document.fullscreenElement),
  );

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onImportSave) return;
    try {
      const text = await file.text();
      const res = onImportSave(text);
      if (res) setImportStatus(res);
    } catch {
      setImportStatus({ ok: false, message: 'Could not read the selected backup file.' });
    }
  };

  const audioSettings = gameSettings.audio;
  const activePresetSpec = GRAPHICS_PRESET_SPECS[gameSettings.graphicsPreset];

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen?.();
        setIsFullscreen(false);
      }
    } catch {
      // Fullscreen may be restricted inside nested preview iframes
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
  };

  return (
    <div
      data-testid="settings-modal"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#060d14]/84 p-4"
    >
      <div className="parchment-panel rounded-lg w-full max-w-2xl max-h-[92vh] overflow-y-auto p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-[#c89a4d]/30 pb-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#f7e5be]">
              {isFromTitle ? 'Captain’s Settings' : 'Voyage Paused'}
            </h2>
            <p className="text-xs text-[#c7b699] mt-0.5">
              {formatVersionBadge()} · Graphics quality, audio mix, camera feel, and multi-slot saves.
            </p>
          </div>
          <button
            type="button"
            onClick={onResume}
            className="px-3.5 py-1.5 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer"
          >
            {isFromTitle ? 'Back' : 'Resume'}
          </button>
        </div>

        {/* Playtest & Help Quick Links */}
        {(onOpenHandbook || onOpenFeedback || onOpenUpdateNotes) && (
          <div className="flex flex-wrap items-center gap-2">
            {onOpenHandbook && (
              <button
                type="button"
                data-testid="pause-handbook-btn"
                onClick={onOpenHandbook}
                className="px-3 py-1.5 bg-[#1b1510] hover:bg-[#2a2016] border border-[#c89a4d]/40 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer"
              >
                Captain&apos;s Handbook [?]
              </button>
            )}
            {onOpenFeedback && (
              <button
                type="button"
                data-testid="pause-feedback-btn"
                onClick={() => onOpenFeedback('feedback')}
                className="px-3 py-1.5 bg-[#182633] hover:bg-[#213647] border border-[#5cb6ff]/45 rounded text-xs font-semibold text-[#bce3ff] cursor-pointer"
              >
                Send Feedback / Report Bug
              </button>
            )}
            {onOpenUpdateNotes && (
              <button
                type="button"
                data-testid="pause-update-notes-btn"
                onClick={onOpenUpdateNotes}
                className="px-3 py-1.5 bg-[#1b1510] hover:bg-[#2a2016] border border-[#c89a4d]/40 rounded text-xs font-semibold text-[#ffd86b] cursor-pointer"
              >
                Update Notes &amp; Playtest Guide
              </button>
            )}
          </div>
        )}

        {/* Clean 4-Tab Settings Navigation */}
        <div className="grid grid-cols-4 gap-1.5 bg-[#120e0a] p-1 rounded border border-[#c89a4d]/25">
          {(
            [
              { id: 'graphics', label: 'Graphics' },
              { id: 'audio', label: 'Audio' },
              { id: 'controls', label: 'Controls' },
              { id: 'world', label: 'World & Save' },
            ] as Array<{ id: SettingsTab; label: string }>
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              data-testid={`settings-tab-${item.id}`}
              onClick={() => {
                setTab(item.id);
                setConfirmReset(false);
              }}
              className={`py-2 rounded text-xs font-semibold cursor-pointer ${
                tab === item.id
                  ? 'bg-[#c98f2e] text-[#140e08]'
                  : 'text-[#d6c8af] hover:bg-[#221912]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* GRAPHICS & DISPLAY TAB */}
        {tab === 'graphics' && (
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between text-xs text-[#e7dac0] mb-2">
                <span className="font-semibold">Graphics Quality Preset</span>
                <span className="font-mono-num text-[#ffd86b] uppercase">
                  {activePresetSpec.label}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {GRAPHICS_PRESET_ORDER.map((preset: GraphicsQualityPreset) => (
                  <button
                    key={preset}
                    type="button"
                    data-testid={`graphics-preset-${preset}`}
                    onClick={() => onUpdateSettings({ graphicsPreset: preset })}
                    className={`py-2.5 rounded text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                      gameSettings.graphicsPreset === preset
                        ? 'bg-[#c98f2e] text-[#140e08]'
                        : 'bg-[#1c1510] text-[#d6c8af] border border-[#c89a4d]/30 hover:bg-[#2a2016]'
                    }`}
                  >
                    {GRAPHICS_PRESET_SPECS[preset].label}
                  </button>
                ))}
              </div>
              <div className="mt-2 bg-[#1b1510] border border-[#c89a4d]/25 rounded px-3.5 py-2.5 text-xs text-[#d6cab2]">
                {activePresetSpec.summary}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="bg-[#1b1510] border border-[#c89a4d]/25 rounded p-2.5">
                <div className="text-[10px] uppercase tracking-wider text-[#b3a286]">Render Scale</div>
                <div className="font-mono-num text-sm font-bold text-[#f7e5be] mt-0.5">
                  {activePresetSpec.pixelRatioCap.toFixed(2)}x
                </div>
              </div>
              <div className="bg-[#1b1510] border border-[#c89a4d]/25 rounded p-2.5">
                <div className="text-[10px] uppercase tracking-wider text-[#b3a286]">Shadow Maps</div>
                <div className="font-mono-num text-sm font-bold text-[#f7e5be] mt-0.5">
                  {activePresetSpec.shadowMapEnabled ? `${activePresetSpec.shadowMapSize}px` : 'Off'}
                </div>
              </div>
              <div className="bg-[#1b1510] border border-[#c89a4d]/25 rounded p-2.5">
                <div className="text-[10px] uppercase tracking-wider text-[#b3a286]">Horizon Range</div>
                <div className="font-mono-num text-sm font-bold text-[#f7e5be] mt-0.5">
                  {activePresetSpec.cameraFar}m
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between bg-[#1b1510] border border-[#c89a4d]/25 rounded px-3.5 py-2.5">
              <div>
                <div className="text-xs font-semibold text-[#f3e4c5]">Display Mode</div>
                <div className="text-[11px] text-[#bdb097]">Toggle borderless fullscreen for maximum ocean visibility.</div>
              </div>
              <button
                type="button"
                onClick={handleToggleFullscreen}
                className="px-3.5 py-1.5 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer whitespace-nowrap"
              >
                {isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
              </button>
            </div>
          </div>
        )}

        {/* AUDIO MIX TAB */}
        {tab === 'audio' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-[#1b1510] border border-[#c89a4d]/25 rounded px-3.5 py-2.5">
              <div>
                <div className="text-xs font-semibold text-[#f3e4c5]">Master Audio Output</div>
                <div className="text-[11px] text-[#bdb097]">Mute or unmute all procedural SFX, ocean surf, and music.</div>
              </div>
              <button
                type="button"
                onClick={() => onUpdateAudio({ masterMuted: !audioSettings.masterMuted })}
                className={`px-3.5 py-1.5 rounded text-xs font-bold cursor-pointer ${
                  audioSettings.masterMuted
                    ? 'bg-[#5c231e] text-[#ffd8d1] border border-[#d46055]/50'
                    : 'bg-[#1d3a2f] text-[#9ff3cf] border border-[#4dd4a0]/45'
                }`}
              >
                {audioSettings.masterMuted ? 'Muted' : 'Active'}
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label htmlFor="sfx-vol" className="text-[#e7dac0]">Sound Effects (Cannons, Cutlass, Bell)</label>
                  <span className="font-mono-num text-[#ffd86b]">{Math.round(audioSettings.sfxVolume * 100)}%</span>
                </div>
                <input
                  id="sfx-vol"
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={audioSettings.sfxVolume}
                  onChange={(e) => onUpdateAudio({ sfxVolume: Number(e.target.value) })}
                  className="w-full accent-[#d9a441]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label htmlFor="amb-vol" className="text-[#e7dac0]">Ocean Surf, Wind &amp; Ship Creaks</label>
                  <span className="font-mono-num text-[#ffd86b]">{Math.round(audioSettings.ambienceVolume * 100)}%</span>
                </div>
                <input
                  id="amb-vol"
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={audioSettings.ambienceVolume}
                  onChange={(e) => onUpdateAudio({ ambienceVolume: Number(e.target.value) })}
                  className="w-full accent-[#d9a441]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label htmlFor="music-vol" className="text-[#e7dac0]">Nautical Sea Shanty Music</label>
                  <span className="font-mono-num text-[#ffd86b]">{Math.round((audioSettings.musicVolume ?? 0.34) * 100)}%</span>
                </div>
                <input
                  id="music-vol"
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={audioSettings.musicVolume ?? 0.34}
                  onChange={(e) => onUpdateAudio({ musicVolume: Number(e.target.value) })}
                  className="w-full accent-[#d9a441]"
                />
              </div>
            </div>
          </div>
        )}

        {/* CONTROLS & CAMERA TAB */}
        {tab === 'controls' && (
          <div className="space-y-4">
            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label htmlFor="mouse-sens" className="text-[#e7dac0]">Mouse &amp; Camera Sensitivity</label>
                  <span className="font-mono-num text-[#ffd86b]">{Math.round(gameSettings.mouseSensitivity * 100)}%</span>
                </div>
                <input
                  id="mouse-sens"
                  type="range"
                  min="0.4"
                  max="2.2"
                  step="0.1"
                  value={gameSettings.mouseSensitivity}
                  onChange={(e) => onUpdateSettings({ mouseSensitivity: Number(e.target.value) })}
                  className="w-full accent-[#d9a441]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ invertY: !gameSettings.invertY })}
                  className={`px-3 py-2.5 rounded text-xs font-semibold text-left border cursor-pointer ${
                    gameSettings.invertY
                      ? 'bg-[#2a2013] border-[#d9a441] text-[#ffe3a3]'
                      : 'bg-[#1b1510] border-[#c89a4d]/25 text-[#d6cab2]'
                  }`}
                >
                  Invert Vertical Look: <span className="font-mono-num">{gameSettings.invertY ? 'ON' : 'OFF'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ showTutorialHints: !gameSettings.showTutorialHints })}
                  className={`px-3 py-2.5 rounded text-xs font-semibold text-left border cursor-pointer ${
                    gameSettings.showTutorialHints
                      ? 'bg-[#2a2013] border-[#d9a441] text-[#ffe3a3]'
                      : 'bg-[#1b1510] border-[#c89a4d]/25 text-[#d6cab2]'
                  }`}
                >
                  Voyage Guidance Hints: <span className="font-mono-num">{gameSettings.showTutorialHints ? 'ON' : 'OFF'}</span>
                </button>
                <button
                  type="button"
                  data-testid="toggle-reduced-motion"
                  onClick={() => onUpdateSettings({ reducedCameraMotion: !gameSettings.reducedCameraMotion })}
                  className={`px-3 py-2.5 rounded text-xs font-semibold text-left border cursor-pointer ${
                    gameSettings.reducedCameraMotion
                      ? 'bg-[#2a2013] border-[#d9a441] text-[#ffe3a3]'
                      : 'bg-[#1b1510] border-[#c89a4d]/25 text-[#d6cab2]'
                  }`}
                >
                  Reduced Camera Shake: <span className="font-mono-num">{gameSettings.reducedCameraMotion ? 'ON' : 'OFF'}</span>
                </button>
                <button
                  type="button"
                  data-testid="toggle-high-contrast"
                  onClick={() => onUpdateSettings({ highContrastHud: !gameSettings.highContrastHud })}
                  className={`px-3 py-2.5 rounded text-xs font-semibold text-left border cursor-pointer ${
                    gameSettings.highContrastHud
                      ? 'bg-[#2a2013] border-[#d9a441] text-[#ffe3a3]'
                      : 'bg-[#1b1510] border-[#c89a4d]/25 text-[#d6cab2]'
                  }`}
                >
                  High-Contrast HUD: <span className="font-mono-num">{gameSettings.highContrastHud ? 'ON' : 'OFF'}</span>
                </button>
              </div>

              <div className="bg-[#1b1510] border border-[#c89a4d]/25 rounded px-3.5 py-2.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-[#f3e4c5]">HUD Readability Scale</div>
                  <div className="text-[11px] text-[#bdb097]">Adjust on-screen overlay density and text size.</div>
                </div>
                <div className="flex items-center gap-1.5">
                  {(['compact', 'standard', 'large'] as const).map((scale) => (
                    <button
                      key={scale}
                      type="button"
                      data-testid={`hud-scale-${scale}`}
                      onClick={() => onUpdateSettings({ hudScale: scale })}
                      className={`px-2.5 py-1.5 rounded text-[11px] font-bold capitalize cursor-pointer ${
                        gameSettings.hudScale === scale
                          ? 'bg-[#c98f2e] text-[#140e08]'
                          : 'bg-[#120e0a] text-[#d6c8af] border border-[#c89a4d]/30 hover:bg-[#231b14]'
                      }`}
                    >
                      {scale}
                    </button>
                  ))}
                </div>
              </div>

              {!isFromTitle && onReplayTutorialHints && (
                <button
                  type="button"
                  data-testid="replay-tutorial-btn"
                  onClick={() => {
                    onUpdateSettings({ showTutorialHints: true });
                    onReplayTutorialHints();
                  }}
                  className="w-full px-3 py-2 rounded text-xs font-semibold bg-[#1b2b34] hover:bg-[#233a47] border border-[#38e8ff]/40 text-[#a5f3fc] cursor-pointer"
                >
                  Replay Tutorial Guidance &amp; Restore Captain Recommendations
                </button>
              )}
            </div>

            <div className="bg-[#1b1510] border border-[#c89a4d]/25 rounded p-3.5 text-xs text-[#d6cab2] space-y-2">
              <div className="font-semibold text-[#f3e4c5]">Captain’s Control Reference</div>
              <div>
                <span className="text-[#ffd86b] font-semibold">Exploration &amp; Diving:</span> WASD Move/Swim · Shift Sprint · Space Jump/Surface · C/Ctrl Dive · E Interact · F Lantern · Z Spyglass · X Abyss Sonar (or Douse Fire)
              </div>
              <div>
                <span className="text-[#ffd86b] font-semibold">Combat:</span> Left Click Cutlass / Flintlock · Right Click Block · 1/2 Switch Weapon · R Reload · V Grog Heal
              </div>
              <div>
                <span className="text-[#ffd86b] font-semibold">Ship Command:</span> W/S Sails · A/D Rudder · Space Anchor · H Patch Leaks · X Douse Fire · B Bail Water (when flooded) · G Board / Ring Bell · F1–F4 Station Role
              </div>
              <div>
                <span className="text-[#ffd86b] font-semibold">Broadsides &amp; Ledgers:</span> Mouse/WASD Aim · Click/Space Fire · 1–4 / Q Ammo · M Map · I Hold · J Voyages · N Society · K Crew · L Logbook · O Story · U World · Y Mastery · T Fleet · B Abyss · 7 Seven Seas · 8 Community · 9 Veil of Stars · P Shared Ocean · ? Handbook · Esc Pause
              </div>
            </div>
          </div>
        )}

        {/* WORLD & SAVE TAB */}
        {tab === 'world' && (
          <div className="space-y-4">
            <div>
              <div className="text-xs text-[#e7dac0] mb-2">Sea Weather Condition</div>
              <div className="grid grid-cols-5 gap-1.5">
                {(['clear', 'cloudy', 'foggy', 'rain', 'storm'] as WeatherKind[]).map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => onSetWeather(w)}
                    className={`py-2 rounded text-xs font-semibold capitalize cursor-pointer ${
                      weather === w
                        ? 'bg-[#c98f2e] text-[#140e08]'
                        : 'bg-[#1c1510] text-[#d6c8af] border border-[#c89a4d]/30 hover:bg-[#2a2016]'
                    }`}
                  >
                    {w}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs text-[#e7dac0] mb-2">
                <span>Time of Day</span>
                <span className="text-[#ffd86b] font-semibold">{timePhase}</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {TIME_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => onSetTimeOfDay(preset.hour)}
                    className={`py-2 rounded text-xs font-semibold cursor-pointer ${
                      timePhase === preset.label
                        ? 'bg-[#c98f2e] text-[#140e08]'
                        : 'bg-[#1c1510] text-[#d6c8af] border border-[#c89a4d]/30 hover:bg-[#2a2016]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-[#1b1510] border border-[#c89a4d]/25 rounded p-3.5 space-y-3">
              {/* V17 Multi-Slot Local Save Selector */}
              {saveSlots.length > 0 && onSwitchSaveSlot && (
                <div className="space-y-2 pb-3 border-b border-[#c89a4d]/20">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-semibold text-[#f3e4c5]">Local Voyage Save Slots (1–3)</div>
                    <span className="text-[11px] font-mono-num text-[#ffd86b]">
                      Active: Slot {activeSaveSlot}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {saveSlots.map((slot) => {
                      const isActive = slot.slotId === activeSaveSlot;
                      return (
                        <button
                          key={slot.slotId}
                          type="button"
                          data-testid={`save-slot-${slot.slotId}`}
                          onClick={() => onSwitchSaveSlot(slot.slotId)}
                          className={`rounded p-2.5 text-left border cursor-pointer transition-colors ${
                            isActive
                              ? 'bg-[#2a2013] border-[#e2b45c] text-[#fff2cf]'
                              : 'bg-[#14100c] border-[#c89a4d]/30 text-[#d6cab2] hover:bg-[#221a12]'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[11px] font-bold">
                            <span>Slot {slot.slotId}</span>
                            <span className={isActive ? 'text-[#7ef2b8]' : 'text-[#9e8e74]'}>
                              {isActive ? 'Active' : slot.hasData ? 'Load' : 'Empty'}
                            </span>
                          </div>
                          {slot.hasData ? (
                            <div className="mt-1 space-y-0.5 text-[10px] text-[#cbbca1]">
                              <div className="font-semibold text-[#f7e5be] truncate">
                                {slot.captainName ?? 'Captain'} · Lv.{slot.level}
                              </div>
                              <div className="font-mono-num">
                                {slot.gold}g · {slot.islandsCharted} Islands
                              </div>
                            </div>
                          ) : (
                            <div className="mt-1 text-[10px] text-[#8f826c]">
                              {slot.corrupted ? 'Corrupt slot (resets safely)' : 'Start a fresh voyage'}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-[#f3e4c5]">Voyage Log, Backup &amp; Save Data</div>
                  <div className="text-[11px] text-[#bdb097]">Progress saves locally in Slot {activeSaveSlot} with automatic rolling backup protection.</div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {!isFromTitle && onManualSave && (
                    <button
                      type="button"
                      data-testid="manual-save-btn"
                      onClick={onManualSave}
                      className="px-3.5 py-2 bg-[#1d3a2f] hover:bg-[#254b3d] border border-[#4dd4a0]/45 rounded text-xs font-semibold text-[#a5f5d4] cursor-pointer"
                    >
                      Save Voyage Now
                    </button>
                  )}
                  {onExportSave && (
                    <button
                      type="button"
                      data-testid="export-save-btn"
                      onClick={onExportSave}
                      className="px-3 py-2 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer"
                    >
                      Export Backup
                    </button>
                  )}
                  {onImportSave && (
                    <label className="px-3 py-2 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer">
                      Import Backup
                      <input
                        type="file"
                        accept="application/json,.json"
                        data-testid="import-save-input"
                        onChange={handleImportFile}
                        className="sr-only"
                      />
                    </label>
                  )}
                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="px-3.5 py-2 bg-[#4a1c19] hover:bg-[#662420] border border-[#d46055]/45 rounded text-xs font-semibold text-[#ffd8d1] cursor-pointer"
                    >
                      Reset Slot {activeSaveSlot}
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmReset(false);
                          onResetSave();
                        }}
                        className="px-3 py-2 bg-[#8f241d] hover:bg-[#a82b23] rounded text-xs font-bold text-white cursor-pointer"
                      >
                        Confirm Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="px-2.5 py-2 bg-[#231b14] border border-[#c89a4d]/35 rounded text-xs text-[#d6cab2] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {importStatus && (
                <div
                  data-testid="import-save-status"
                  className={`text-xs rounded px-3 py-2 border ${
                    importStatus.ok
                      ? 'bg-[#132920] border-[#4dd4a0]/45 text-[#a5f5d4]'
                      : 'bg-[#361614] border-[#d46055]/45 text-[#ffd8d1]'
                  }`}
                >
                  {importStatus.message}
                </div>
              )}

              {!isFromTitle && onUnstuckShip && (
                <div className="pt-2.5 border-t border-[#c89a4d]/20 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-[#f3e4c5]">Emergency Harbor Tow</div>
                    <div className="text-[11px] text-[#bdb097]">
                      Stuck on a reef, cliff, or deep trench? Safely return to Tortuga anchorage with all progress kept.
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid="unstuck-ship-btn"
                    onClick={() => {
                      onUnstuckShip();
                      onResume();
                    }}
                    className="px-3.5 py-2 bg-[#1c2b3a] hover:bg-[#24394d] border border-[#5cb6ff]/45 rounded text-xs font-semibold text-[#bce3ff] cursor-pointer"
                  >
                    Unstuck to Safe Water
                  </button>
                </div>
              )}

              {/* Privacy-First Local Playtest Metrics Opt-In/Out */}
              <div className="pt-2.5 border-t border-[#c89a4d]/20 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-[#f3e4c5]">
                    Local Playtest Milestones (Anonymous, Local Only)
                  </div>
                  <div className="text-[11px] text-[#bdb097]">
                    Logs non-personal gameplay milestones locally in your browser. Never sent externally unless you export JSON.
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid="toggle-playtest-metrics"
                    onClick={() =>
                      onUpdateSettings({ playtestMetricsEnabled: !gameSettings.playtestMetricsEnabled })
                    }
                    className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer border ${
                      gameSettings.playtestMetricsEnabled
                        ? 'bg-[#1d3a2f] text-[#9ff3cf] border-[#4dd4a0]/45'
                        : 'bg-[#2a2018] text-[#c7b699] border-[#c89a4d]/30'
                    }`}
                  >
                    {gameSettings.playtestMetricsEnabled ? 'Enabled' : 'Opted Out'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        const blob = new Blob([playtestMetrics.exportJson()], { type: 'application/json' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `legends-playtest-metrics-${new Date().toISOString().slice(0, 10)}.json`;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        URL.revokeObjectURL(url);
                      } catch {
                        // Ignore restricted download
                      }
                    }}
                    className="px-2.5 py-1.5 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/40 rounded text-xs text-[#f3e5c7] cursor-pointer"
                  >
                    Export JSON
                  </button>
                </div>
              </div>

              {/* Developer-Only Performance Overlay Toggle (hidden in production unless ?devperf=1) */}
              {import.meta.env.DEV && onToggleDevPerf && (
                <div className="pt-2.5 border-t border-[#5cb6ff]/25 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-[#7fd5ff]">
                      Developer Performance Monitor (Dev Build Only)
                    </div>
                    <div className="text-[11px] text-[#a5cad6]">
                      Show lightweight FPS, draw call, triangle, and memory readout.
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid="toggle-dev-perf-btn"
                    onClick={onToggleDevPerf}
                    className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer border ${
                      devPerfEnabled
                        ? 'bg-[#163447] text-[#7fd5ff] border-[#5cb6ff]/60'
                        : 'bg-[#161c22] text-[#a5cad6] border-[#3b6a7a]/40'
                    }`}
                  >
                    {devPerfEnabled ? 'Shown' : 'Hidden'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Footer Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#c89a4d]/25">
          <div className="text-[11px] text-[#b3a286]">
            {isFromTitle ? 'Press Done to return to the harbor.' : 'Press Esc anytime to resume sailing.'}
          </div>

          <div className="flex items-center gap-2.5">
            {!isFromTitle && (
              <button
                type="button"
                onClick={onReturnTitle}
                className="px-4 py-2 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer"
              >
                Main Menu
              </button>
            )}
            <button
              type="button"
              onClick={onResume}
              className="px-5 py-2 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-bold text-xs rounded cursor-pointer"
            >
              {isFromTitle ? 'Done' : 'Resume Voyage'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const CreditsModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div
    data-testid="credits-modal"
    className="fixed inset-0 z-30 flex items-center justify-center bg-[#060d14]/84 p-4"
  >
    <div className="parchment-panel rounded-lg w-full max-w-xl p-6 text-center space-y-4 max-h-[88vh] overflow-y-auto">
      <div>
        <div className="text-[11px] uppercase tracking-widest text-[#e2b45c] font-semibold">
          v{GAME_VERSION_INFO.version} · {GAME_VERSION_INFO.releaseStage} · {GAME_VERSION_INFO.codename}
        </div>
        <h2 className="font-display text-2xl font-bold text-[#f7e5be] mt-1">Legends of the Deep</h2>
      </div>
      <p className="text-sm text-[#e1d3b9] leading-relaxed">
        An original 3D open-ocean pirate adventure spanning the Seven Seas and The Veil of Stars—featuring wind-driven ship command, naval fleet warfare &amp; coastal fortress sieges, deep-sea abyssal diving, dynamic world events, celestial navigation &amp; lunar tides, multi-chapter story campaigns, sovereign diplomacy, and authoritative WebSocket shared-ocean multiplayer &amp; community guilds.
      </p>
      <div className="bg-[#18120d] border border-[#c89a4d]/25 rounded p-3.5 text-left text-xs text-[#cbbca1] space-y-2">
        <div>
          <span className="text-[#ffd86b] font-semibold">3D World, Shaders &amp; Audio (Original Assets):</span> All 3D vessels, islands, underwater ruins, celestial skies, procedural Canvas textures, SVG emblems, and Web Audio soundscapes are 100% original procedural code with zero unverified third-party binary assets.
        </div>
        <div>
          <span className="text-[#ffd86b] font-semibold">Open-Source Libraries:</span> Three.js (MIT), React &amp; ReactDOM (MIT), Tailwind CSS (MIT), Lucide Icons (ISC), Motion (MIT), Express (MIT), and ws (MIT).
        </div>
        <div>
          <span className="text-[#ffd86b] font-semibold">Typography:</span> Cinzel, Plus Jakarta Sans, and JetBrains Mono served via Google Fonts under the SIL Open Font License (OFL 1.1).
        </div>
        <div>
          <span className="text-[#ffd86b] font-semibold">Save &amp; Privacy Notice:</span> Solo voyage saves (Slots 1–3) and settings remain locally in your browser with rolling backup protection and JSON export/import. Multiplayer accounts, guilds, and playtest reports are stored on the game server only when explicitly submitted; session auth tokens are kept in memory only.
        </div>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="px-6 py-2.5 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-bold text-xs rounded cursor-pointer"
      >
        Return
      </button>
    </div>
  </div>
);

export const GameOverModal: React.FC<{
  hud: HudSnapshot;
  onRespawn: () => void;
  onReturnTitle: () => void;
}> = ({ hud, onRespawn, onReturnTitle }) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060d14]/86 p-4">
    <div className="parchment-panel rounded-lg w-full max-w-md p-6 text-center space-y-5">
      <div>
        <div className="text-xs uppercase tracking-widest text-[#e06553] font-semibold">
          Lost at Sea
        </div>
        <h2 className="font-display text-2xl font-bold text-[#f7e5be] mt-1">
          The Deep Claims a Captain
        </h2>
        <p className="text-xs text-[#d6cab2] mt-1.5">
          Your gold, rank, ship upgrades, and charts remain safe at Tortuga Harbor.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2.5 text-center">
        <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-2.5">
          <div className="text-[10px] text-[#baa98f]">Gold</div>
          <div className="font-mono-num text-base font-bold text-[#ffd86b]">
            {hud.progression.gold}
          </div>
        </div>
        <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-2.5">
          <div className="text-[10px] text-[#baa98f]">Rank</div>
          <div className="font-mono-num text-base font-bold text-[#f5e7cb]">
            Lv.{hud.progression.level}
          </div>
        </div>
        <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-2.5">
          <div className="text-[10px] text-[#baa98f]">Chests</div>
          <div className="font-mono-num text-base font-bold text-[#f5e7cb]">
            {hud.progression.stats.treasuresFound}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={onReturnTitle}
          className="px-4 py-2.5 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer"
        >
          Main Menu
        </button>
        <button
          type="button"
          data-start="true"
          onClick={onRespawn}
          className="px-6 py-2.5 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-display font-bold text-sm rounded cursor-pointer"
        >
          Respawn at Tortuga
        </button>
      </div>
    </div>
  </div>
);
