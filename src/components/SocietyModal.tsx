import React, { useMemo, useState } from 'react';
import { QUESTS, SHIP_UPGRADES } from '../game/constants';
import {
  BOUNTY_CONTRACTS,
  canTradeAtPort,
  computeTradeRoutes,
  FACTION_ORDER,
  FACTIONS,
  getBestSellPortForGood,
  getPortGoodQuote,
  getReputationTierMeta,
  getShipCargoCapacity,
  getUsedCargoUnits,
  PORT_ECONOMY_SPECS,
  PORT_ORDER,
  shouldSpawnRoyalNavyHunter,
  TRADE_GOOD_ORDER,
  TRADE_GOODS,
} from '../game/society';
import type { FactionId, HudSnapshot, PortId, TradeGoodId } from '../game/types';

export type SocietyModalTab = 'factions' | 'market' | 'routes' | 'bounties';

interface SocietyModalProps {
  hud: HudSnapshot;
  initialTab?: SocietyModalTab;
  initialPortId?: PortId;
  onBuyGood: (portId: PortId, goodId: TradeGoodId, qty: number) => void;
  onSellGood: (portId: PortId, goodId: TradeGoodId, qty: number) => void;
  onAcceptBounty: (bountyId: string) => void;
  onPayPardon: () => void;
  onTrackQuest: (questId: string) => void;
  onClose: () => void;
}

export const FactionEmblem: React.FC<{ factionId: FactionId; className?: string }> = ({
  factionId,
  className = 'w-10 h-10 shrink-0',
}) => {
  if (factionId === 'free_sailors') {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <circle cx="20" cy="20" r="18" fill="#2b1412" stroke="#c94a38" strokeWidth="2" />
        <path d="M11 29 L29 11 M11 11 L29 29" stroke="#f0b254" strokeWidth="2.6" strokeLinecap="round" />
        <polygon points="20,7 22.5,16 31,20 22.5,24 20,33 17.5,24 9,20 17.5,16" fill="#c94a38" stroke="#f7e4b8" strokeWidth="1" />
        <circle cx="20" cy="20" r="3.2" fill="#f7e4b8" />
      </svg>
    );
  }
  if (factionId === 'royal_navy') {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <path d="M20 4 L34 10 V22 C34 29 27.5 34.5 20 37 C12.5 34.5 6 29 6 22 V10 Z" fill="#13253b" stroke="#2b6ca3" strokeWidth="2" />
        <path d="M20 11 V29 M14 16 H26 M12 24 C13.5 28 16.5 30 20 30 C23.5 30 26.5 28 28 24" fill="none" stroke="#e6c36a" strokeWidth="2.3" strokeLinecap="round" />
        <circle cx="20" cy="11" r="2.2" fill="#e6c36a" />
      </svg>
    );
  }
  if (factionId === 'golden_trade') {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <circle cx="20" cy="20" r="18" fill="#261e10" stroke="#d49b35" strokeWidth="2" />
        <path d="M20 9 V30 M11 16 H29" stroke="#f2cf78" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M11 16 L8.5 23 H13.5 Z M29 16 L26.5 23 H31.5 Z" fill="#5ac4c9" stroke="#f2cf78" strokeWidth="1.1" />
        <circle cx="20" cy="30" r="2.5" fill="#d49b35" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <polygon points="20,3 35,12 35,28 20,37 5,28 5,12" fill="#102521" stroke="#2ba688" strokeWidth="2" />
      <path d="M10 20 Q20 11 30 20 Q20 29 10 20 Z" fill="none" stroke="#9d7fe8" strokeWidth="2" />
      <circle cx="20" cy="20" r="4.2" fill="#2ba688" stroke="#d8fff4" strokeWidth="1.2" />
      <circle cx="20" cy="20" r="1.6" fill="#0b1714" />
    </svg>
  );
};

export const SocietyModal: React.FC<SocietyModalProps> = ({
  hud,
  initialTab = 'factions',
  initialPortId,
  onBuyGood,
  onSellGood,
  onAcceptBounty,
  onPayPardon,
  onTrackQuest,
  onClose,
}) => {
  const [tab, setTab] = useState<SocietyModalTab>(initialTab);
  const [selectedPort, setSelectedPort] = useState<PortId>(
    initialPortId ?? hud.nearestPortId ?? 'tortuga',
  );
  const [marketFilter, setMarketFilter] = useState<'all' | 'surplus' | 'high_demand' | 'in_hold'>('all');

  const society = hud.progression.society;
  const cargoCapacity = getShipCargoCapacity(hud.progression);
  const cargoUsed = getUsedCargoUnits(society);
  const routes = useMemo(
    () =>
      computeTradeRoutes(
        society,
        hud.progression.livingWorld,
        hud.progression.fleet,
        hud.progression.sevenSeas,
      ),
    [society, hud.progression.livingWorld, hud.progression.fleet, hud.progression.sevenSeas],
  );
  const portAccess = canTradeAtPort(society, selectedPort, hud.progression);
  const isDockedAtSelected = hud.nearestPortId === selectedPort;
  const canTransactHere = isDockedAtSelected && portAccess.allowed;
  const navyHunting = shouldSpawnRoyalNavyHunter(society);
  const pardonCost = Math.max(120, Math.round(society.playerBounty * 0.65));

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060d14]/84 p-4">
      <div className="parchment-panel rounded-lg w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#c89a4d]/35 gap-4">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-[#d9a441] font-semibold">
              Archipelago Society, Commerce &amp; Admiralty Ledger
            </div>
            <h2 className="font-display text-xl font-bold text-[#f7e5be]">
              Pirate Society &amp; Trade Exchange
            </h2>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <div className="text-right text-xs">
              <div className="font-mono-num font-bold text-[#ffd86b]">{hud.progression.gold} Gold</div>
              <div className="text-[11px] text-[#cbbca1]">
                Cargo <span className="font-mono-num text-[#f5e7cb]">{cargoUsed}/{cargoCapacity}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer"
            >
              Close [N]
            </button>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="px-6 py-2.5 bg-[#18120d] border-b border-[#c89a4d]/25 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'factions', label: 'Factions & Standing' },
                { id: 'market', label: 'Port Market' },
                { id: 'routes', label: 'Trade Routes' },
                { id: 'bounties', label: 'Bounties & Wanted' },
              ] as Array<{ id: SocietyModalTab; label: string }>
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                data-society-tab={item.id}
                onClick={() => setTab(item.id)}
                className={`px-3.5 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                  tab === item.id
                    ? 'bg-[#c98f2e] text-[#140e08]'
                    : 'bg-[#211912] text-[#d6c8af] border border-[#c89a4d]/30 hover:bg-[#2d2218]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {hud.activeSocietyEvent && (
            <div className="text-[11px] text-[#8adbf9] flex items-center gap-1.5">
              <span className="font-semibold text-[#ffd86b]">World Event:</span>
              <span>{hud.activeSocietyEvent.title}</span>
              <span className="font-mono-num text-[#cbbca1]">
                ({Math.max(1, Math.ceil(hud.activeSocietyEvent.remainingSeconds))}s)
              </span>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {/* TAB 1: FACTIONS */}
          {tab === 'factions' && (
            <div className="space-y-4">
              {hud.activeSocietyEvent && (
                <div className="bg-[#19232c] border border-[#5a9fc2]/45 rounded px-4 py-3 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-[#8adbf9] font-semibold">
                      Active Archipelago Event
                    </div>
                    <div className="font-display text-sm font-bold text-[#f7e7c6]">
                      {hud.activeSocietyEvent.title}
                    </div>
                    <div className="text-xs text-[#d6cab2] mt-0.5">
                      {hud.activeSocietyEvent.description}
                    </div>
                  </div>
                  <div className="font-mono-num text-xs text-[#ffd86b] shrink-0">
                    {Math.max(1, Math.ceil(hud.activeSocietyEvent.remainingSeconds))}s left
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {FACTION_ORDER.map((fid) => {
                  const cfg = FACTIONS[fid];
                  const rep = society.reputation[fid] ?? 0;
                  const tierMeta = getReputationTierMeta(rep);
                  const pct = Math.max(0, Math.min(100, ((rep + 100) / 200) * 100));
                  const cosmetic = SHIP_UPGRADES.find((u) => u.id === cfg.unlockedCosmeticId);
                  const cosmeticOwned = hud.progression.upgrades.ownedIds.includes(cfg.unlockedCosmeticId);
                  const fQuest = QUESTS.find((q) => q.id === cfg.factionQuestId);
                  const fQuestProg = fQuest ? hud.progression.quests[fQuest.id] : undefined;
                  const isTracking = fQuest && hud.progression.activeQuestId === fQuest.id;

                  return (
                    <div
                      key={fid}
                      className="bg-[#1c1510] border border-[#c89a4d]/35 rounded-md p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start gap-3">
                          <FactionEmblem factionId={fid} />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-2">
                              <h3 className="font-display text-base font-bold text-[#faf0d7] truncate">
                                {cfg.name}
                              </h3>
                              <span
                                className="font-mono-num text-xs font-bold shrink-0"
                                style={{ color: rep < -20 ? '#ff7d6b' : rep >= 20 ? '#7ef2b8' : '#ffd86b' }}
                              >
                                {tierMeta.tier} ({rep >= 0 ? `+${rep}` : rep})
                              </span>
                            </div>
                            <div className="text-[11px] italic text-[#d9a441]">{cfg.motto}</div>
                            <div className="text-[11px] text-[#b9aa90] mt-0.5">
                              Port: {PORT_ECONOMY_SPECS[cfg.homePort].portName} · Rival: {FACTIONS[cfg.rivalFaction].name}
                            </div>
                          </div>
                        </div>

                        {/* Reputation Bar (-100 to +100 with 0 center notch) */}
                        <div className="relative h-2 bg-[#0d1117] rounded-sm overflow-hidden border border-[#c89a4d]/30">
                          <div className="absolute left-1/2 top-0 bottom-0 w-px bg-[#f7e5be]/45 z-10" />
                          <div
                            className="h-full origin-left"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: rep < -20 ? '#c94a38' : cfg.colorHex,
                            }}
                          />
                        </div>

                        <p className="text-xs text-[#d6c8af] leading-relaxed">{cfg.summary}</p>

                        <div className="text-[11px] text-[#cbbca1] space-y-0.5 pt-1 border-t border-[#c89a4d]/20">
                          <div>
                            <span className="text-[#e5bb68] font-semibold">Standing Effect:</span>{' '}
                            {tierMeta.perkSummary}
                          </div>
                          <div>
                            <span className="text-[#e5bb68] font-semibold">Specialty:</span>{' '}
                            {cfg.specialization}
                          </div>
                          {cosmetic && (
                            <div>
                              <span className="text-[#e5bb68] font-semibold">Faction Reward:</span>{' '}
                              {cosmetic.name}{' '}
                              <span className={cosmeticOwned ? 'text-[#7ef2b8] font-semibold' : 'text-[#b9aa90]'}>
                                ({cosmeticOwned ? 'Unlocked in Shipyard' : `Unlocks at ${cfg.unlockedCosmeticTier}`})
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {fQuest && (
                        <div className="pt-2.5 border-t border-[#c89a4d]/25 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[11px] font-semibold text-[#f7e5be] truncate">
                              Contract: {fQuest.title}
                            </div>
                            <div className="text-[10px] text-[#baa98f]">
                              {fQuest.objectiveText} ({fQuestProg?.progress ?? 0}/{fQuest.targetCount})
                            </div>
                          </div>
                          {fQuestProg?.completed ? (
                            <span className="text-xs font-semibold text-[#7ef2b8] shrink-0">Completed</span>
                          ) : isTracking ? (
                            <span className="text-xs font-semibold text-[#ffd86b] shrink-0">Tracking</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onTrackQuest(fQuest.id)}
                              className="px-3 py-1.5 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-bold text-xs rounded shrink-0 cursor-pointer"
                            >
                              Track
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: PORT MARKET */}
          {tab === 'market' && (
            <div className="space-y-4">
              {/* Port Selector Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {PORT_ORDER.map((pid) => {
                  const spec = PORT_ECONOMY_SPECS[pid];
                  const active = selectedPort === pid;
                  const docked = hud.nearestPortId === pid;
                  return (
                    <button
                      key={pid}
                      type="button"
                      data-market-port={pid}
                      onClick={() => setSelectedPort(pid)}
                      className={`p-2.5 rounded border text-left cursor-pointer ${
                        active
                          ? 'bg-[#2e2316] border-[#e2b45c] text-[#faf0d7]'
                          : 'bg-[#1c1510] border-[#c89a4d]/30 text-[#d6c8af] hover:bg-[#271e16]'
                      }`}
                    >
                      <div className="text-xs font-bold truncate">{spec.portName}</div>
                      <div className="text-[10px] text-[#cbbca1] mt-0.5 flex items-center justify-between gap-1">
                        <span className="truncate">{spec.roleTitle}</span>
                        {docked && <span className="text-[#7ef2b8] font-semibold shrink-0">Docked</span>}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Port Summary & Trade Access Notice */}
              <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="font-display text-sm font-bold text-[#f7e5be]">
                      {PORT_ECONOMY_SPECS[selectedPort].portName}
                    </span>
                    <span className="text-xs text-[#d9a441]">
                      {FACTIONS[PORT_ECONOMY_SPECS[selectedPort].factionId].name} ·{' '}
                      {getReputationTierMeta(society.reputation[PORT_ECONOMY_SPECS[selectedPort].factionId] ?? 0).tier}
                    </span>
                  </div>
                  <p className="text-xs text-[#c7baa2] mt-0.5">
                    {PORT_ECONOMY_SPECS[selectedPort].description}
                  </p>
                </div>
                <div className="text-xs text-right">
                  {!portAccess.allowed ? (
                    <div className="text-[#ff8573] font-semibold max-w-xs">{portAccess.reason}</div>
                  ) : isDockedAtSelected ? (
                    <div className="text-[#7ef2b8] font-semibold">Anchored in Port · Live Trading Open</div>
                  ) : (
                    <div className="text-[#ffd86b]">
                      Price Intel Only — Sail to {PORT_ECONOMY_SPECS[selectedPort].portName} to trade
                    </div>
                  )}
                </div>
              </div>

              {/* Port Market Quick Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'all', label: 'All Goods' },
                      { id: 'surplus', label: 'Surplus (Best Buys)' },
                      { id: 'high_demand', label: 'High Demand (Top Sells)' },
                      { id: 'in_hold', label: 'In My Hold' },
                    ] as const
                  ).map((mf) => (
                    <button
                      key={mf.id}
                      type="button"
                      data-market-filter={mf.id}
                      onClick={() => setMarketFilter(mf.id)}
                      className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                        marketFilter === mf.id
                          ? 'bg-[#c98f2e] text-[#140e08]'
                          : 'bg-[#211912] text-[#d6c8af] border border-[#c89a4d]/30 hover:bg-[#2d2218]'
                      }`}
                    >
                      {mf.label}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] text-[#baa98f]">
                  Prices reflect active Seasons, Festivals, Blockades &amp; Treaties
                </span>
              </div>

              {/* Commodities Ledger */}
              <div className="space-y-2">
                {TRADE_GOOD_ORDER.filter((gid) => {
                  if (marketFilter === 'all') return true;
                  const q = getPortGoodQuote(
                    society,
                    selectedPort,
                    gid,
                    hud.progression.livingWorld,
                    hud.progression.fleet,
                    hud.progression.sevenSeas,
                  );
                  if (marketFilter === 'surplus') return q.demandLabel === 'Surplus';
                  if (marketFilter === 'high_demand') return q.demandLabel === 'High Demand';
                  return (society.cargoHold.find((c) => c.goodId === gid)?.qty ?? 0) > 0;
                }).map((gid) => {
                  const good = TRADE_GOODS[gid];
                  const quote = getPortGoodQuote(
                    society,
                    selectedPort,
                    gid,
                    hud.progression.livingWorld,
                    hud.progression.fleet,
                    hud.progression.sevenSeas,
                  );
                  const bestSell = getBestSellPortForGood(
                    society,
                    gid,
                    selectedPort,
                    hud.progression.livingWorld,
                    hud.progression.fleet,
                    hud.progression.sevenSeas,
                  );
                  const estRouteProfit = bestSell.sellPrice - quote.buyPrice;
                  const held = society.cargoHold.find((c) => c.goodId === gid);
                  const heldQty = held?.qty ?? 0;
                  const unitProfit = held ? quote.sellPrice - held.avgCost : null;
                  const canBuy1 =
                    canTransactHere &&
                    quote.stock >= 1 &&
                    cargoUsed + 1 <= cargoCapacity &&
                    hud.progression.gold >= quote.buyPrice;
                  const maxBuyQty = Math.min(
                    5,
                    quote.stock,
                    cargoCapacity - cargoUsed,
                    Math.floor(hud.progression.gold / Math.max(1, quote.buyPrice)),
                  );
                  const canSell = canTransactHere && heldQty > 0;

                  return (
                    <div
                      key={gid}
                      data-market-good={gid}
                      className="bg-[#211912] border border-[#c89a4d]/30 rounded px-4 py-2.5 grid grid-cols-1 md:grid-cols-12 items-center gap-3"
                    >
                      <div className="md:col-span-4 min-w-0">
                        <div className="flex items-baseline gap-2">
                          <span className="text-sm font-bold text-[#faf0d7]">{good.name}</span>
                          <span
                            className={`text-[10px] font-semibold ${
                              quote.demandLabel === 'High Demand'
                                ? 'text-[#ffd86b]'
                                : quote.demandLabel === 'Surplus'
                                  ? 'text-[#7ef2b8]'
                                  : 'text-[#b9aa90]'
                            }`}
                          >
                            {quote.demandLabel}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#b9aa90] truncate">{good.description}</div>
                        <div className="text-[10px] mt-0.5 text-[#8adbf9] truncate">
                          Best Sell: {bestSell.portName} ({bestSell.sellPrice}g
                          {estRouteProfit > 0 ? (
                            <span className="text-[#7ef2b8] font-semibold"> · +{estRouteProfit}g/u</span>
                          ) : (
                            ''
                          )}
                          )
                        </div>
                      </div>

                      <div className="md:col-span-4 grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <div className="text-[10px] text-[#a89a82]">Stock</div>
                          <div className="font-mono-num font-semibold text-[#f5e7cb]">
                            {quote.stock}/{quote.maxStock}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-[#a89a82]">Buy / Sell</div>
                          <div className="font-mono-num font-bold text-[#ffd86b]">
                            {quote.buyPrice}g{' '}
                            <span className="text-[#8be3b1]">/ {quote.sellPrice}g</span>
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-[#a89a82]">In Hold</div>
                          <div className="font-mono-num font-semibold text-[#f5e7cb]">
                            {heldQty}
                            {unitProfit !== null && (
                              <span
                                className={`ml-1 text-[10px] ${
                                  unitProfit >= 0 ? 'text-[#7ef2b8]' : 'text-[#ff8573]'
                                }`}
                              >
                                ({unitProfit >= 0 ? `+${unitProfit}` : unitProfit}g)
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="md:col-span-4 flex items-center justify-end gap-1.5 flex-wrap">
                        {canTransactHere ? (
                          <>
                            <button
                              type="button"
                              data-buy-good={`${gid}:1`}
                              disabled={!canBuy1}
                              onClick={() => onBuyGood(selectedPort, gid, 1)}
                              className={`px-2.5 py-1.5 rounded text-xs font-bold cursor-pointer ${
                                canBuy1
                                  ? 'bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08]'
                                  : 'bg-[#1a1612] text-[#6d6253] cursor-not-allowed'
                              }`}
                            >
                              Buy 1
                            </button>
                            <button
                              type="button"
                              disabled={maxBuyQty < 2}
                              onClick={() => onBuyGood(selectedPort, gid, maxBuyQty)}
                              className={`px-2.5 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                                maxBuyQty >= 2
                                  ? 'bg-[#3b2c1a] hover:bg-[#4e3a22] border border-[#c89a4d]/50 text-[#f7e5be]'
                                  : 'bg-[#1a1612] text-[#6d6253] cursor-not-allowed'
                              }`}
                            >
                              Buy {maxBuyQty >= 2 ? maxBuyQty : 5}
                            </button>
                            <button
                              type="button"
                              data-sell-good={`${gid}:1`}
                              disabled={!canSell}
                              onClick={() => onSellGood(selectedPort, gid, 1)}
                              className={`px-2.5 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                                canSell
                                  ? 'bg-[#244235] hover:bg-[#2f5745] border border-[#5ac48e]/50 text-[#d8ffea]'
                                  : 'bg-[#1a1612] text-[#6d6253] cursor-not-allowed'
                              }`}
                            >
                              Sell 1
                            </button>
                            <button
                              type="button"
                              disabled={!canSell}
                              onClick={() => onSellGood(selectedPort, gid, heldQty)}
                              className={`px-2.5 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                                canSell
                                  ? 'bg-[#1f3b2e] hover:bg-[#2a503f] border border-[#5ac48e]/50 text-[#8be3b1]'
                                  : 'bg-[#1a1612] text-[#6d6253] cursor-not-allowed'
                              }`}
                            >
                              Sell All
                            </button>
                          </>
                        ) : (
                          <span className="text-[11px] text-[#a89a82] italic">
                            {!portAccess.allowed ? 'Trade Refused' : 'Sail here to trade'}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: TRADE ROUTES */}
          {tab === 'routes' && (
            <div className="space-y-4">
              <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#f7e5be]">
                    Archipelago Profitable Trade Lanes
                  </h3>
                  <p className="text-xs text-[#c7baa2] mt-0.5">
                    Buy surplus cargo at origin ports and sail to high-demand harbors. Higher danger routes pay larger margins.
                  </p>
                </div>
                <div className="text-xs text-[#e5bb68]">
                  Routes Proven:{' '}
                  <strong className="font-mono-num text-[#ffd86b]">{society.discoveredRoutes.length}</strong> ·
                  Net Trade Profit:{' '}
                  <strong className="font-mono-num text-[#7ef2b8]">
                    {society.profile.tradeProfitTotal >= 0
                      ? `+${society.profile.tradeProfitTotal}g`
                      : `${society.profile.tradeProfitTotal}g`}
                  </strong>
                </div>
              </div>

              <div className="space-y-2">
                {routes.map((rt) => (
                  <div
                    key={rt.id}
                    className="bg-[#211912] border border-[#c89a4d]/30 rounded px-4 py-3 grid grid-cols-1 sm:grid-cols-12 items-center gap-3"
                  >
                    <div className="sm:col-span-5">
                      <div className="text-sm font-bold text-[#faf0d7]">
                        {TRADE_GOODS[rt.goodId].name}
                      </div>
                      <div className="text-xs text-[#d6c8af] mt-0.5">
                        {PORT_ECONOMY_SPECS[rt.originPortId].portName} →{' '}
                        <strong className="text-[#ffd86b]">
                          {PORT_ECONOMY_SPECS[rt.destPortId].portName}
                        </strong>
                      </div>
                      {rt.eventNote && (
                        <div className="text-[11px] text-[#8adbf9] mt-0.5">{rt.eventNote}</div>
                      )}
                    </div>

                    <div className="sm:col-span-4 grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <div className="text-[10px] text-[#a89a82]">Buy</div>
                        <div className="font-mono-num text-[#f5e7cb]">{rt.buyPrice}g</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#a89a82]">Est. Sell</div>
                        <div className="font-mono-num text-[#ffd86b]">{rt.estimatedSellPrice}g</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#a89a82]">Profit/Unit</div>
                        <div className="font-mono-num font-bold text-[#7ef2b8]">+{rt.profitPerUnit}g</div>
                      </div>
                    </div>

                    <div className="sm:col-span-3 flex items-center justify-end gap-3 text-xs">
                      <span className="text-[#b9aa90] font-mono-num">Stock {rt.originStock}</span>
                      <span
                        className={`font-semibold ${
                          rt.dangerLevel === 'Extreme'
                            ? 'text-[#ff6b57]'
                            : rt.dangerLevel === 'High'
                              ? 'text-[#ffb26b]'
                              : rt.dangerLevel === 'Moderate'
                                ? 'text-[#ffd86b]'
                                : 'text-[#7ef2b8]'
                        }`}
                      >
                        {rt.dangerLevel} Risk
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: BOUNTIES & WANTED POSTER */}
          {tab === 'bounties' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left: Authentic Aged-Parchment Wanted Poster */}
              <div
                data-testid="wanted-poster"
                className="lg:col-span-5 rounded-md border-2 border-[#a87c3e] bg-[#dfca9c] text-[#281b0e] p-5 flex flex-col justify-between shadow-inner"
              >
                <div className="text-center space-y-2">
                  <div className="text-[10px] uppercase tracking-[0.24em] font-bold text-[#6e2418]">
                    By Royal Admiralty Decree
                  </div>
                  <div className="font-display text-3xl font-extrabold tracking-widest text-[#2b180b] border-y-2 border-[#75532a] py-1">
                    WANTED
                  </div>
                  <div className="font-display text-lg font-bold text-[#1f1309] pt-1">
                    {society.profile.captainName}
                  </div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#6e2418]">
                    {hud.notorietyRank}
                  </div>

                  {/* Bounty Amount */}
                  <div className="py-2">
                    <div className="text-[10px] uppercase tracking-widest text-[#593f22] font-semibold">
                      Reward Dead or Captured
                    </div>
                    <div className="font-mono-num text-3xl font-extrabold text-[#472408]">
                      {society.playerBounty} Gold
                    </div>
                  </div>

                  {/* Notoriety Gauge */}
                  <div className="text-left space-y-1 pt-1">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#473119]">
                      <span>Notoriety Level</span>
                      <span className="font-mono-num">{society.notoriety}/100</span>
                    </div>
                    <div className="h-2 bg-[#bfa574] rounded-sm overflow-hidden border border-[#6e4e27]">
                      <div
                        className="h-full bg-[#8f1f19]"
                        style={{ width: `${Math.min(100, society.notoriety)}%` }}
                      />
                    </div>
                  </div>

                  {/* Known Crimes */}
                  <div className="text-left pt-3 border-t border-[#75532a]/50">
                    <div className="text-[11px] uppercase tracking-wider font-bold text-[#4d341a] mb-1">
                      Recorded Offenses
                    </div>
                    {society.knownCrimes.length === 0 ? (
                      <div className="text-xs italic text-[#5c452b]">
                        No acts of piracy recorded against the Crown or Trade Company.
                      </div>
                    ) : (
                      <ul className="text-xs space-y-0.5 text-[#382311] list-disc pl-4">
                        {society.knownCrimes.map((crime) => (
                          <li key={crime}>{crime}</li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {navyHunting && (
                    <div className="mt-2 px-3 py-1.5 rounded bg-[#7c1d18] text-[#fcebd2] text-[11px] font-semibold">
                      HMS Sovereign Guard is actively hunting you on the open sea!
                    </div>
                  )}
                </div>

                <div className="pt-4 mt-4 border-t border-[#75532a]/50">
                  {society.playerBounty > 0 || society.notoriety >= 15 ? (
                    <button
                      type="button"
                      onClick={onPayPardon}
                      className="w-full py-2.5 bg-[#261a0e] hover:bg-[#3b2917] text-[#f5dfad] font-display font-bold text-xs rounded cursor-pointer"
                    >
                      Purchase Royal Pardon ({pardonCost} Gold)
                    </button>
                  ) : (
                    <div className="text-center text-[11px] font-semibold text-[#473119]">
                      Free Passage across Royal Navy &amp; Merchant Ports
                    </div>
                  )}
                </div>
              </div>

              {/* Right: NPC Bounty Hunting Contracts */}
              <div className="lg:col-span-7 space-y-3">
                <div className="flex items-baseline justify-between">
                  <h3 className="font-display text-base font-bold text-[#f7e5be]">
                    Archipelago Bounty Board
                  </h3>
                  <span className="text-xs text-[#cbbca1]">
                    Bounties Claimed:{' '}
                    <strong className="font-mono-num text-[#ffd86b]">
                      {society.profile.bountiesCompleted}
                    </strong>
                  </span>
                </div>

                {BOUNTY_CONTRACTS.map((b) => {
                  const prog = society.bounties[b.id];
                  const isActive = society.activeBountyId === b.id;
                  const liveTarget =
                    isActive && hud.activeBountyTarget?.id === b.id ? hud.activeBountyTarget : null;

                  return (
                    <div
                      key={b.id}
                      className={`rounded p-4 border ${
                        isActive
                          ? 'bg-[#2b2015] border-[#e8b959]'
                          : 'bg-[#1c1510] border-[#c89a4d]/30'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-baseline gap-2 flex-wrap">
                            <span className="font-display text-sm font-bold text-[#faf0d7]">
                              {b.targetName}
                            </span>
                            <span className="text-[11px] text-[#d9a441]">
                              {b.vesselName} · {b.difficulty}
                            </span>
                          </div>
                          <div className="text-xs text-[#d6c8af] mt-0.5">
                            {b.specialty} · Issued by {FACTIONS[b.issuerFaction].name}
                          </div>
                          <div className="text-[11px] text-[#b9aa90] mt-1">
                            Last Sighted: {b.regionHint}
                          </div>
                          <div className="text-xs text-[#e5bb68] mt-1.5">
                            Reward: <strong className="font-mono-num">{b.rewardGold}g</strong> ·{' '}
                            <span className="font-mono-num">{b.rewardXp} XP</span> · +{b.repGain} Rep ·{' '}
                            <span className="text-[#8adbf9]">{b.bonusCollectible}</span>
                          </div>
                          {liveTarget && liveTarget.alive && (
                            <div className="text-[11px] text-[#ff9f7f] font-semibold mt-1">
                              Live Target on Sea Chart: {liveTarget.distance}m away (Hull {liveTarget.hp}/{liveTarget.maxHp})
                            </div>
                          )}
                        </div>

                        <div className="shrink-0 flex flex-col items-end gap-1">
                          {isActive ? (
                            <span className="px-3 py-1.5 rounded bg-[#4a2b17] text-[#ffd86b] text-xs font-bold">
                              Hunting
                            </span>
                          ) : (
                            <button
                              type="button"
                              data-accept-bounty={b.id}
                              onClick={() => onAcceptBounty(b.id)}
                              className="px-3.5 py-1.5 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-bold text-xs rounded cursor-pointer"
                            >
                              {prog?.claimedCount ? 'Hunt Again' : 'Accept Bounty'}
                            </button>
                          )}
                          {prog && prog.claimedCount > 0 && (
                            <span className="text-[10px] text-[#7ef2b8] font-mono-num">
                              Claimed x{prog.claimedCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
