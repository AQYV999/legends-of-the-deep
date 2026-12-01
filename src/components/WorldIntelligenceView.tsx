import React, { useState } from 'react';
import {
  PORT_DOCK_COORDS,
  SETTLEMENT_CONDITION_LABELS,
  TIME_PERIOD_LABELS,
  WORLD_SIM_PORTS,
} from '../game/worldSimulation';
import type { HudSnapshot } from '../game/types';
import type { SettlementCondition } from '../game/worldSimulationTypes';

interface WorldIntelligenceViewProps {
  hud: HudSnapshot;
  onAcceptOpportunity: (oppId: string) => void;
  onFulfillRepair: (oppId: string) => void;
  onClaimOpportunity: (oppId: string) => void;
  onObserveWildlife: (zoneId: string) => void;
}

type IntelSection = 'overview' | 'settlements' | 'shipping' | 'citizens' | 'wildlife';

const CONDITION_TEXT_CLASS: Record<SettlementCondition, string> = {
  prosperous: 'text-[#7ef2b8]',
  stable: 'text-[#d9ccb2]',
  shortage: 'text-[#fda4af]',
  military_alert: 'text-[#fbbf24]',
  damaged: 'text-[#fdba74]',
  festival: 'text-[#9be1ff]',
};

export const WorldIntelligenceView: React.FC<WorldIntelligenceViewProps> = ({
  hud,
  onAcceptOpportunity,
  onFulfillRepair,
  onClaimOpportunity,
  onObserveWildlife,
}) => {
  const [section, setSection] = useState<IntelSection>('overview');

  const ws = hud.progression.worldSim;
  const summary = hud.worldSim;
  const activeOpportunities = ws.opportunities.filter((o) => !o.claimed);
  const currentPortNpcs = Object.values(ws.npcs).filter(
    (n) => n.portId === summary.currentPortId || n.portId === 'tortuga',
  );

  return (
    <div className="space-y-5" data-testid="world-intelligence-view">
      {/* Top Summary Strip — Clean Typographic Separators, Zero Static Pills */}
      <div className="rounded-md bg-[#111922] border border-[#c89a4d]/35 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-[#f7e5be]">
              World Simulation Director · Living World Intelligence
            </h3>
            <div className="text-xs text-[#b8c4cf] mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>{TIME_PERIOD_LABELS[ws.timePeriod]}</span>
              <span aria-hidden="true">·</span>
              <span>Weather: {ws.lastWeather}</span>
              <span aria-hidden="true">·</span>
              <span>
                {summary.currentPortName}:{' '}
                <strong className={CONDITION_TEXT_CLASS[summary.currentPortCondition]}>
                  {SETTLEMENT_CONDITION_LABELS[summary.currentPortCondition]}
                </strong>
              </span>
            </div>
          </div>
          <div className="text-[11px] font-mono-num tabular-nums text-[#9eb4c2]">
            LOD 0 Active: {summary.lodCounts.lod0} · LOD 1 Regional: {summary.lodCounts.lod1} · LOD 2 Distant:{' '}
            {summary.lodCounts.lod2} · LOD 3 Inactive: {summary.lodCounts.lod3}
          </div>
        </div>

        {/* Quantitative Metrics Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-3 border-t border-[#c89a4d]/20">
          <div>
            <div className="font-mono-num tabular-nums text-lg font-bold text-[#f7e5be]">
              {summary.activeMerchantCount}
            </div>
            <div className="text-[11px] text-[#b8aa90]">Autonomous AI Ships</div>
          </div>
          <div>
            <div className="font-mono-num tabular-nums text-lg font-bold text-[#fda4af]">
              {summary.shortagePortCount}
            </div>
            <div className="text-[11px] text-[#b8aa90]">Ports in Shortage</div>
          </div>
          <div>
            <div className="font-mono-num tabular-nums text-lg font-bold text-[#fbbf24]">
              {summary.disruptedRouteCount}
            </div>
            <div className="text-[11px] text-[#b8aa90]">Disrupted Trade Lanes</div>
          </div>
          <div>
            <div className="font-mono-num tabular-nums text-lg font-bold text-[#7ef2b8]">
              {ws.totalDeliveriesCompleted}
            </div>
            <div className="text-[11px] text-[#b8aa90]">Supply Deliveries Completed</div>
          </div>
        </div>
      </div>

      {/* Sub-Section Segmented Selector */}
      <div className="flex flex-wrap items-center gap-1.5 pb-1 border-b border-[#c89a4d]/20">
        {(
          [
            { id: 'overview', label: `Opportunities & Chronicle (${activeOpportunities.length})` },
            { id: 'settlements', label: `Settlements (${WORLD_SIM_PORTS.length})` },
            { id: 'shipping', label: `AI Merchant Lanes (${ws.vessels.length})` },
            { id: 'citizens', label: `Harbor Routines (${currentPortNpcs.length})` },
            { id: 'wildlife', label: `Wildlife Ecosystems (${ws.observedWildlifeSpecies.length})` },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            data-testid={`intel-subtab-${item.id}`}
            onClick={() => setSection(item.id)}
            className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              section === item.id
                ? 'bg-[#c98f2e] text-[#140e08]'
                : 'bg-[#1a1510] text-[#d6c9b0] hover:bg-[#292017]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* SECTION 1: Opportunities & Persistent World Memory */}
      {section === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Active Local Opportunities */}
          <div className="space-y-3">
            <div>
              <h4 className="font-display text-sm font-bold text-[#f7e5be]">
                Dynamic Local Harbor Opportunities
              </h4>
              <p className="text-xs text-[#b8aa90] mt-0.5">
                Real settlement contracts generated by harbor conditions. Completing them persistently improves prosperity, supplies, and lane security.
              </p>
            </div>

            {activeOpportunities.length === 0 ? (
              <div className="rounded-md bg-[#16120e] border border-[#c89a4d]/25 p-4 text-xs text-[#cbbca1]">
                All current harbor opportunities have been resolved. New local contracts appear naturally as settlements shift or shortages emerge.
              </div>
            ) : (
              <div className="space-y-3">
                {activeOpportunities.map((opp) => {
                  const neededPlanks = opp.requiredPlanks ?? opp.targetCount;
                  const canRepairNow =
                    opp.kind === 'harbor_repair' && hud.progression.planks >= neededPlanks;
                  return (
                    <div
                      key={opp.id}
                      data-testid={`opportunity-card-${opp.id}`}
                      className="rounded-md bg-[#161310] border border-[#c89a4d]/30 p-4 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-display text-sm font-bold text-[#fbe6b5]">
                            {opp.title}
                          </div>
                          <div className="text-[11px] text-[#a9b9c7] mt-0.5">
                            {PORT_DOCK_COORDS[opp.portId]?.name ?? opp.portId} · Issued by {opp.issuerName} · Expires Day{' '}
                            {opp.expiresDay}
                          </div>
                        </div>
                        <div className="font-mono-num tabular-nums text-xs font-bold text-[#7ef2b8] shrink-0">
                          +{opp.rewardGold}g · +{opp.rewardXp} XP
                        </div>
                      </div>
                      <p className="text-xs text-[#d6cab2] leading-relaxed">{opp.description}</p>
                      <div className="text-[11px] text-[#e5bb68]">
                        Objective: {opp.objectiveText} ({Math.min(opp.progress, opp.targetCount)}/{opp.targetCount})
                      </div>
                      <div className="text-[11px] text-[#9be1ff]">{opp.impactSummary}</div>
                      <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                        {opp.kind === 'harbor_repair' ? (
                          <button
                            type="button"
                            data-testid={`fulfill-repair-${opp.id}`}
                            disabled={!canRepairNow}
                            onClick={() => onFulfillRepair(opp.id)}
                            className={`px-3.5 py-1.5 rounded text-xs font-bold cursor-pointer whitespace-nowrap ${
                              canRepairNow
                                ? 'bg-[#d4962a] hover:bg-[#e5a83c] text-[#140e08]'
                                : 'bg-[#2a241d] text-[#8a7d69] cursor-not-allowed'
                            }`}
                          >
                            Deliver {neededPlanks} Planks & Repair Harbor (Have {hud.progression.planks})
                          </button>
                        ) : opp.completed ? (
                          <button
                            type="button"
                            data-testid={`claim-opp-${opp.id}`}
                            onClick={() => onClaimOpportunity(opp.id)}
                            className="px-3.5 py-1.5 rounded bg-[#2d8a5e] hover:bg-[#36a370] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                          >
                            Claim Reward
                          </button>
                        ) : !opp.accepted ? (
                          <button
                            type="button"
                            data-testid={`accept-opp-${opp.id}`}
                            onClick={() => onAcceptOpportunity(opp.id)}
                            className="px-3.5 py-1.5 rounded bg-[#263240] hover:bg-[#314154] border border-[#56a8d6]/45 text-[#e8f4fc] text-xs font-semibold cursor-pointer whitespace-nowrap"
                          >
                            Accept Contract
                          </button>
                        ) : (
                          <span className="text-[11px] font-semibold text-[#7ef2b8]">
                            Active — complete in world to claim reward
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Persistent World Memory Chronicle */}
          <div className="space-y-3">
            <div>
              <h4 className="font-display text-sm font-bold text-[#f7e5be]">
                World Memory Chronicle
              </h4>
              <p className="text-xs text-[#b8aa90] mt-0.5">
                Persistent history of your impact on harbors, shortages, shipping lanes, and marine discovery.
              </p>
            </div>
            <div
              className="rounded-md bg-[#12161c] border border-[#c89a4d]/25 divide-y divide-[#c89a4d]/15"
              data-testid="world-memory-list"
            >
              {ws.worldMemory.slice(0, 8).map((rec) => (
                <div key={rec.id} className="px-3.5 py-2.5 text-xs">
                  <div className="text-[#f3e5c7]">{rec.summary}</div>
                  <div className="text-[11px] text-[#9eb4c2] mt-0.5">
                    Day {rec.day} · {rec.kind.replace('_', ' ')}
                    {rec.portId ? ` · ${PORT_DOCK_COORDS[rec.portId]?.name ?? rec.portId}` : ''}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: Living Settlements */}
      {section === 'settlements' && (
        <div className="space-y-3" data-testid="living-settlements-grid">
          <p className="text-xs text-[#b8aa90]">
            Every settlement tracks prosperity, security, food, and material supplies. Shortages raise affected market prices until relieved by autonomous merchant arrivals or your cargo deliveries.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {WORLD_SIM_PORTS.map((portId) => {
              const s = ws.settlements[portId];
              return (
                <div
                  key={portId}
                  data-testid={`settlement-card-${portId}`}
                  className="rounded-md bg-[#151310] border border-[#c89a4d]/30 p-3.5 space-y-2"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <h4 className="font-display text-sm font-bold text-[#f7e5be]">{s.portName}</h4>
                    <span className={`text-[11px] font-semibold ${CONDITION_TEXT_CLASS[s.condition]}`}>
                      {SETTLEMENT_CONDITION_LABELS[s.condition]}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] font-mono-num tabular-nums text-[#d6cab2]">
                    <div>Prosperity: {s.prosperity}%</div>
                    <div>Security: {s.security}%</div>
                    <div>Food: {s.foodSupply}%</div>
                    <div>Materials: {s.materialSupply}%</div>
                  </div>
                  <p className="text-[11px] text-[#b8aa90] leading-relaxed">{s.activeEventNote}</p>
                  <div className="text-[10px] text-[#8fa4b4] pt-1 border-t border-[#c89a4d]/15">
                    Repairs: {s.repairedCount} · Deliveries: {s.deliveriesReceived}
                    {s.shortageGoodId ? ` · Shortage: ${s.shortageGoodId.replace('_', ' ')}` : ''}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 3: Autonomous AI Merchant Ships & Trade Route Security */}
      {section === 'shipping' && (
        <div className="space-y-5" data-testid="living-shipping-panel">
          <div className="text-xs text-[#9be1ff] bg-[#101c26] border border-[#56a8d6]/30 rounded-md px-3.5 py-2.5">
            All merchant vessels listed below are <strong>Autonomous AI NPC Traffic</strong> operating within your single-player world simulation — never simulated online players.
          </div>

          <div className="space-y-2.5">
            <h4 className="font-display text-sm font-bold text-[#f7e5be]">
              Active Autonomous AI Merchant Vessels
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {ws.vessels.map((v) => {
                const pct = Math.round(v.progress * 100);
                return (
                  <div
                    key={v.id}
                    data-testid={`merchant-vessel-${v.id}`}
                    className="rounded-md bg-[#14171d] border border-[#c89a4d]/30 p-3.5 space-y-2"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="font-display text-sm font-bold text-[#fbe6b5]">{v.name}</div>
                      <div className="text-[11px] font-mono-num tabular-nums text-[#9be1ff]">
                        AI NPC · LOD {v.lod} · {pct}%
                      </div>
                    </div>
                    <div className="text-xs text-[#d6cab2]">
                      {PORT_DOCK_COORDS[v.originPortId].name} → {PORT_DOCK_COORDS[v.destinationPortId].name}
                    </div>
                    <div className="text-[11px] text-[#b8aa90]">
                      Cargo: {v.cargoQty} {v.cargoGoodId.replace('_', ' ')} · Hull: {v.hullPct}% · Status:{' '}
                      {v.status.replace('_', ' ')} · Trips: {v.deliveriesCompleted}
                    </div>
                    <div className="w-full h-1.5 bg-[#0b0e12] rounded-full overflow-hidden">
                      <div className="h-full bg-[#d9a441]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5">
            <h4 className="font-display text-sm font-bold text-[#f7e5be]">
              Regional Trade Lane Security
            </h4>
            <div className="rounded-md bg-[#141310] border border-[#c89a4d]/25 divide-y divide-[#c89a4d]/15">
              {ws.routes.map((r) => (
                <div
                  key={r.routeId}
                  className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-[#f3e5c7]">{r.label}</div>
                    <div className="text-[11px] text-[#a9b9c7]">
                      Status: {r.status} · Pirate Threat: {r.pirateThreat}% · Raiders Repelled: {r.raidsRepelled}
                    </div>
                  </div>
                  <div className="font-mono-num tabular-nums text-xs font-bold text-[#7ef2b8]">
                    Security {r.security}%
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 4: Living Harbor NPC Schedules */}
      {section === 'citizens' && (
        <div className="space-y-3" data-testid="living-citizens-panel">
          <p className="text-xs text-[#b8aa90]">
            Harbor citizens follow time-of-day routines and react to storms, shortages, military alerts, and festivals.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {currentPortNpcs.map((npc) => (
              <div
                key={npc.id}
                data-testid={`living-npc-${npc.id}`}
                className="rounded-md bg-[#151310] border border-[#c89a4d]/30 p-3.5 space-y-1.5"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <div className="font-display text-sm font-bold text-[#fbe6b5]">{npc.name}</div>
                  <div className="text-[11px] text-[#9be1ff]">
                    {npc.role.replace('_', ' ')} · {npc.activity.replace('_', ' ')}
                  </div>
                </div>
                <div className="text-xs text-[#d6cab2]">{npc.activityLabel}</div>
                <div className="text-[11px] italic text-[#b8aa90]">&ldquo;{npc.contextualLine}&rdquo;</div>
                <div className="text-[10px] text-[#8fa4b4]">
                  {PORT_DOCK_COORDS[npc.portId]?.name ?? npc.portId} · LOD {npc.lod}
                  {npc.shelteredForStorm ? ' · Sheltering from storm' : ''}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 5: Wildlife & Marine Ecosystems */}
      {section === 'wildlife' && (
        <div className="space-y-3" data-testid="living-wildlife-panel">
          <p className="text-xs text-[#b8aa90]">
            Coastal seabirds, beach sand crabs, shallow leaping fish, and deep-sea shoals adapt to weather, time of day, and nearby vessels. Log ecosystem observations for discovery XP.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {ws.wildlifeZones.map((zone) => (
              <div
                key={zone.zoneId}
                data-testid={`wildlife-zone-${zone.zoneId}`}
                className="rounded-md bg-[#111a21] border border-[#56a8d6]/30 p-4 space-y-2"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h4 className="font-display text-sm font-bold text-[#f7e5be]">{zone.name}</h4>
                  <span className="text-[11px] text-[#9be1ff]">
                    {zone.biome.replace('_', ' ')} · {zone.activityState}
                  </span>
                </div>
                <div className="text-xs text-[#d6cab2]">Species: {zone.species.join(' · ')}</div>
                <p className="text-[11px] text-[#b4c4d0] leading-relaxed">{zone.behaviorNote}</p>
                <div className="pt-1 flex items-center justify-between gap-2">
                  <span className="font-mono-num tabular-nums text-[11px] text-[#7ef2b8]">
                    Ecosystem Health: {zone.ecosystemHealth}%
                  </span>
                  {zone.observedByPlayer ? (
                    <span className="text-[11px] font-semibold text-[#7ef2b8]">Logged in Almanac</span>
                  ) : (
                    <button
                      type="button"
                      data-testid={`observe-wildlife-${zone.zoneId}`}
                      onClick={() => onObserveWildlife(zone.zoneId)}
                      className="px-3 py-1 rounded bg-[#1d4c63] hover:bg-[#276582] text-[#e8f6ff] text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Log Wildlife Observation (+45 XP)
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
