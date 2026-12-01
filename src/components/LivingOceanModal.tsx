import React, { useState } from 'react';
import {
  DAYS_PER_SEASON,
  FACTION_WARS,
  HARBOR_FESTIVALS,
  SEASON_ORDER,
  SEASONS,
  WORLD_BOSSES,
  evaluateLongTermChallenges,
} from '../game/livingWorld';
import type { LongTermChallengeId } from '../game/livingWorldTypes';
import type { HudSnapshot } from '../game/types';
import { WorldIntelligenceView } from './WorldIntelligenceView';

interface LivingOceanModalProps {
  hud: HudSnapshot;
  onTrackEvent: (instanceId: string | null) => void;
  onParticipateFestival: () => void;
  onClaimChallenge: (challengeId: LongTermChallengeId) => void;
  onSummonLeviathan: () => void;
  onAcceptOpportunity: (oppId: string) => void;
  onFulfillRepair: (oppId: string) => void;
  onClaimOpportunity: (oppId: string) => void;
  onObserveWildlife: (zoneId: string) => void;
  onClose: () => void;
}

type LivingTab = 'active' | 'intelligence' | 'bosses' | 'challenges' | 'journal';

function formatCountdown(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export const LivingOceanModal: React.FC<LivingOceanModalProps> = ({
  hud,
  onTrackEvent,
  onParticipateFestival,
  onClaimChallenge,
  onSummonLeviathan,
  onAcceptOpportunity,
  onFulfillRepair,
  onClaimOpportunity,
  onObserveWildlife,
  onClose,
}) => {
  const [tab, setTab] = useState<LivingTab>('active');

  const lw = hud.progression.livingWorld;
  const lwSummary = hud.livingWorld;
  const currentSeason = SEASONS[lw.seasonId];
  const activeFestival = lw.activeFestivalId ? HARBOR_FESTIVALS[lw.activeFestivalId] : null;
  const activeWar = FACTION_WARS[lw.activeFactionWarId];
  const challenges = evaluateLongTermChallenges(hud.progression);
  const claimableChallenges = challenges.filter((c) => c.completed && !c.claimed).length;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#050c14]/84 p-4"
      data-testid="living-ocean-modal"
    >
      <div className="parchment-panel rounded-lg w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-[#c89a4d]/35 bg-[#121922]/90">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-xl font-bold text-[#f7e5be] tracking-wide">
                The Living Ocean · World Almanac
              </h2>
              <span className="px-2 py-0.5 rounded bg-[#183142] border border-[#56a8d6]/45 text-[10px] font-semibold uppercase tracking-wider text-[#9be1ff]">
                Local Single-Player World
              </span>
            </div>
            <p className="text-xs text-[#c7baa0] mt-0.5">
              Day {lw.worldDay} · {currentSeason.name} (Day {lw.seasonDay}/{DAYS_PER_SEASON}) ·{' '}
              {lw.activeEvents.length} Active World Event{lw.activeEvents.length === 1 ? '' : 's'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer"
          >
            Close [U]
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 px-6 py-2.5 bg-[#16120e] border-b border-[#c89a4d]/25">
          {(
            [
              { id: 'active', label: `Active World (${lw.activeEvents.length})` },
              {
                id: 'intelligence',
                label: `World Intelligence (${hud.worldSim.activeOpportunityCount})`,
              },
              { id: 'bosses', label: 'World Bosses (3)' },
              {
                id: 'challenges',
                label:
                  claimableChallenges > 0
                    ? `Challenges (${claimableChallenges} Ready)`
                    : 'Long-Term Challenges (8)',
              },
              { id: 'journal', label: `Event Journal (${lw.completedEventLog.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              data-testid={`living-tab-${t.id}`}
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-1.5 rounded text-xs font-semibold cursor-pointer transition-colors ${
                tab === t.id
                  ? 'bg-[#c98f2e] text-[#140e08]'
                  : 'bg-[#211a13] text-[#d9ccb2] border border-[#c89a4d]/30 hover:bg-[#2d2319]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {tab === 'intelligence' && (
            <WorldIntelligenceView
              hud={hud}
              onAcceptOpportunity={onAcceptOpportunity}
              onFulfillRepair={onFulfillRepair}
              onClaimOpportunity={onClaimOpportunity}
              onObserveWildlife={onObserveWildlife}
            />
          )}

          {tab === 'active' && (
            <>
              {/* Top Row: Current Season + Active Harbor Festival */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Season Card */}
                <div
                  className="rounded-md bg-[#111c26] border border-[#56a8d6]/35 p-4"
                  data-testid="living-season-card"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[10px] uppercase tracking-widest text-[#94b8cc] font-semibold">
                        Current Ocean Season
                      </div>
                      <h3
                        className="font-display text-lg font-bold mt-0.5"
                        style={{ color: currentSeason.accentHex }}
                      >
                        {currentSeason.name}
                      </h3>
                      <div className="text-xs text-[#d6c9b0]">{currentSeason.subtitle}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono-num text-xs font-bold text-[#f7e5be]">
                        Day {lw.seasonDay} / {DAYS_PER_SEASON}
                      </div>
                      <div className="text-[10px] text-[#9eb4c2]">World Day {lw.worldDay}</div>
                    </div>
                  </div>
                  <p className="text-xs text-[#c7d3dc] leading-relaxed mt-2.5">
                    {currentSeason.description}
                  </p>
                  <div className="mt-3 px-2.5 py-1.5 rounded bg-[#0c141c] border border-[#56a8d6]/25 text-[11px] font-semibold text-[#9be1ff]">
                    {currentSeason.featuredBonusLabel}
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 mt-3">
                    {SEASON_ORDER.map((sid) => {
                      const s = SEASONS[sid];
                      const active = sid === lw.seasonId;
                      return (
                        <div
                          key={sid}
                          className={`px-2 py-1 rounded text-center text-[10px] font-semibold border ${
                            active
                              ? 'bg-[#1c3142] border-[#78c6ee] text-[#f4f9fc]'
                              : 'bg-[#0c131a] border-[#2c3f4f]/50 text-[#7c93a3]'
                          }`}
                        >
                          {s.name.replace('The ', '')}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Harbor Festival Card */}
                <div
                  className="rounded-md bg-[#1c1610] border border-[#d9a441]/40 p-4 flex flex-col justify-between"
                  data-testid="living-festival-card"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[10px] uppercase tracking-widest text-[#d9a441] font-semibold">
                          Active Harbor Festival
                        </div>
                        <h3 className="font-display text-lg font-bold text-[#fbe7b8] mt-0.5">
                          {activeFestival ? activeFestival.name : 'Calm Harbor Interlude'}
                        </h3>
                        {activeFestival && (
                          <div className="text-xs text-[#cbbba0]">{activeFestival.subtitle}</div>
                        )}
                      </div>
                      {activeFestival && (
                        <span className="px-2 py-0.5 rounded bg-[#2b2012] border border-[#d9a441]/45 text-[10px] font-bold text-[#ffd86b]">
                          +{activeFestival.tradeBonusPct}% Festival Trade
                        </span>
                      )}
                    </div>
                    {activeFestival && (
                      <>
                        <p className="text-xs text-[#d6cab2] leading-relaxed mt-2">
                          {activeFestival.description}
                        </p>
                        <div className="mt-3 p-2.5 rounded bg-[#140f0b] border border-[#c89a4d]/25 text-xs">
                          <div className="font-semibold text-[#f7e5be]">
                            Activity: {activeFestival.taskTitle}
                          </div>
                          <div className="text-[11px] text-[#bfa989] mt-0.5">
                            {activeFestival.taskHint}
                          </div>
                          <div className="text-[11px] text-[#7ef2b8] font-semibold mt-1">
                            Reward: {activeFestival.rewardNote}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                  {activeFestival && (
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#cbbca1]">
                        Tortuga Pier Lantern Pavilion decorated in 3D
                      </span>
                      <button
                        type="button"
                        data-testid="festival-participate-btn"
                        disabled={lwSummary.festivalRewardClaimed}
                        onClick={onParticipateFestival}
                        className={`px-3 py-1.5 rounded text-xs font-bold transition-colors ${
                          lwSummary.festivalRewardClaimed
                            ? 'bg-[#263329] text-[#86efac] border border-[#4ade80]/35 cursor-default'
                            : 'bg-[#d4962a] hover:bg-[#e5a83c] text-[#140e08] cursor-pointer'
                        }`}
                      >
                        {lwSummary.festivalRewardClaimed
                          ? 'Festival Claimed'
                          : 'Celebrate & Claim'}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Regional Faction Conflict & Dynamic Economy Strip */}
              <div
                className="rounded-md bg-[#1d1414] border border-[#c95343]/40 p-4 flex flex-wrap items-center justify-between gap-4"
                data-testid="living-faction-war-card"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] uppercase tracking-widest font-bold text-[#ff8b7b]">
                      Regional Faction Conflict &amp; Market Shift
                    </span>
                    <span className="text-[11px] font-mono-num text-[#ffd86b]">
                      Conflicts Resolved: {lw.resolvedFactionWarCount}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[#fce4df] mt-0.5">
                    {activeWar.name} · <span className="text-[#f0b4a8] font-normal">{activeWar.subtitle}</span>
                  </h3>
                  <p className="text-xs text-[#d6bdb8] mt-1">{activeWar.description}</p>
                </div>
                <div className="bg-[#120c0c] border border-[#c95343]/35 rounded px-3.5 py-2.5 text-xs shrink-0 max-w-xs">
                  <div className="text-[10px] uppercase tracking-wider text-[#ff9f7f] font-bold">
                    Live Economy Impact
                  </div>
                  <div className="font-semibold text-[#ffe3b3] mt-0.5">
                    {activeWar.conditionLabel}
                  </div>
                  <div className="text-[11px] text-[#cbb6b2] mt-1">
                    Objective: {activeWar.objectiveText}
                  </div>
                </div>
              </div>

              {/* Active World Events List */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <h3 className="font-display text-base font-bold text-[#f7e5be] tracking-wide">
                    Active Dynamic Ocean Events ({lw.activeEvents.length})
                  </h3>
                  <span className="text-[11px] text-[#b9aa90]">
                    Sail to the glowing sea beacon and press [E] (or fire cannons on The Leviathan)
                  </span>
                </div>

                {lw.activeEvents.length === 0 ? (
                  <div className="p-4 rounded bg-[#18130e] border border-[#c89a4d]/25 text-xs text-[#cbbca1]">
                    The horizon is calm right now — the World Event Director will chart a new ocean encounter shortly.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {lw.activeEvents.map((ev) => {
                      const dist = Math.round(
                        Math.hypot(ev.x - hud.playerX, ev.z - hud.playerZ),
                      );
                      const isTracked = lw.trackedEventId === ev.instanceId;
                      return (
                        <div
                          key={ev.instanceId}
                          data-testid={`living-event-card-${ev.kind}`}
                          className={`rounded-md p-4 border transition-colors ${
                            isTracked
                              ? 'bg-[#1a222b] border-[#f5b841]/70'
                              : 'bg-[#171310] border-[#c89a4d]/30'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <span
                                  className="inline-block w-2.5 h-2.5 rounded-full shrink-0"
                                  style={{ backgroundColor: ev.beaconHex }}
                                />
                                <h4 className="font-display text-sm font-bold text-[#f7e5be]">
                                  {ev.title}
                                </h4>
                              </div>
                              <div className="text-[11px] text-[#9be1ff] mt-0.5">
                                {ev.regionName} · {ev.difficulty} · {dist}m away
                              </div>
                            </div>
                            <span className="font-mono-num text-xs font-bold text-[#ffd86b] bg-[#120e0a] px-2 py-0.5 rounded border border-[#c89a4d]/30">
                              {formatCountdown(ev.remainingSec)}
                            </span>
                          </div>
                          <p className="text-xs text-[#d6cab2] mt-2 leading-relaxed">
                            {ev.objectiveText}
                          </p>
                          <div className="mt-3 pt-2.5 border-t border-[#c89a4d]/20 flex items-center justify-between gap-2">
                            <span className="text-[11px] text-[#7ef2b8] font-semibold">
                              {ev.rewardNote}
                            </span>
                            <button
                              type="button"
                              onClick={() => onTrackEvent(isTracked ? null : ev.instanceId)}
                              className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                                isTracked
                                  ? 'bg-[#2a3b4d] text-[#9be1ff] border border-[#56a8d6]/45'
                                  : 'bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08]'
                              }`}
                            >
                              {isTracked ? 'Tracked' : 'Track'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {tab === 'bosses' && (
            <div className="space-y-4">
              <div className="text-xs text-[#cbbca1]">
                Legendary titans stalk the Living Ocean. Defeating them records permanent victories in your World Boss Registry and unlocks Monster Hunter &amp; Naval Legend challenges.
              </div>
              <div className="grid grid-cols-1 gap-4">
                {WORLD_BOSSES.map((boss) => {
                  const defeats = lw.bossDefeats[boss.id] ?? 0;
                  const isLeviathan = boss.id === 'leviathan';
                  return (
                    <div
                      key={boss.id}
                      data-testid={`world-boss-card-${boss.id}`}
                      className="rounded-md bg-[#131921] border border-[#c89a4d]/35 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 flex-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="font-display text-base font-bold text-[#fbe6b5]">
                            {boss.name}
                          </h3>
                          <span className="text-xs text-[#8adbf9] font-semibold">{boss.title}</span>
                          <span className="px-2 py-0.5 rounded bg-[#211912] border border-[#c89a4d]/35 font-mono-num text-[11px] text-[#ffd86b]">
                            Defeats: {defeats}
                          </span>
                          {isLeviathan && lwSummary.leviathanActive && (
                            <span className="px-2 py-0.5 rounded bg-[#4a1622] border border-[#f43f5e]/60 text-[10px] font-bold uppercase text-[#fda4af]">
                              Surfaced Now
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#a9c2d4]">
                          Domain: {boss.domain} · {boss.locationHint}
                        </div>
                        <p className="text-xs text-[#d6cab2] leading-relaxed">{boss.phasesSummary}</p>
                        <div className="text-[11px] font-semibold text-[#7ef2b8]">
                          Rewards: {boss.rewardsSummary}
                        </div>
                      </div>
                      {isLeviathan && (
                        <div className="shrink-0">
                          <button
                            type="button"
                            data-testid="summon-leviathan-btn"
                            onClick={onSummonLeviathan}
                            className="px-4 py-2 rounded bg-[#b91c1c] hover:bg-[#dc2626] border border-[#fca5a5]/45 text-xs font-bold text-[#fff5f5] cursor-pointer"
                          >
                            {lwSummary.leviathanActive ? 'Leviathan Active' : 'Awaken Leviathan'}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'challenges' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {challenges.map((ch) => {
                const pct = Math.min(100, Math.round((ch.current / Math.max(1, ch.target)) * 100));
                return (
                  <div
                    key={ch.id}
                    data-testid={`challenge-card-${ch.id}`}
                    className={`rounded-md p-4 border ${
                      ch.claimed
                        ? 'bg-[#122019] border-[#4ade80]/35'
                        : ch.completed
                          ? 'bg-[#241d11] border-[#f5b841]/65'
                          : 'bg-[#171310] border-[#c89a4d]/30'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-display text-sm font-bold text-[#f7e5be]">{ch.title}</h4>
                        <p className="text-xs text-[#cbbca1] mt-0.5">{ch.description}</p>
                      </div>
                      <span className="font-mono-num text-xs font-bold text-[#ffd86b] shrink-0">
                        {Math.min(ch.current, ch.target)}/{ch.target}
                      </span>
                    </div>
                    <div className="w-full h-2 bg-[#0d0a08] rounded-full overflow-hidden mt-3 border border-[#c89a4d]/20">
                      <div
                        className={`h-full transition-all ${
                          ch.completed ? 'bg-[#34d399]' : 'bg-[#d9a441]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#7ef2b8] font-semibold">{ch.rewardNote}</span>
                      {ch.claimed ? (
                        <span className="text-[11px] font-bold text-[#86efac]">Claimed</span>
                      ) : ch.completed ? (
                        <button
                          type="button"
                          onClick={() => onClaimChallenge(ch.id)}
                          className="px-3 py-1 rounded bg-[#d4962a] hover:bg-[#e5a83c] text-[#140e08] text-xs font-bold cursor-pointer"
                        >
                          Claim Reward
                        </button>
                      ) : (
                        <span className="text-[11px] text-[#9b8d75]">
                          {ch.current}/{ch.target} {ch.unitLabel}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'journal' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded bg-[#171310] border border-[#c89a4d]/30 p-3 text-center">
                  <div className="font-mono-num text-lg font-bold text-[#ffd86b]">
                    {lw.completedEventLog.length}
                  </div>
                  <div className="text-[11px] text-[#cbbca1]">Events Completed</div>
                </div>
                <div className="rounded bg-[#171310] border border-[#c89a4d]/30 p-3 text-center">
                  <div className="font-mono-num text-lg font-bold text-[#7ef2b8]">
                    {lw.claimedFestivalCycles.length}
                  </div>
                  <div className="text-[11px] text-[#cbbca1]">Festivals Celebrated</div>
                </div>
                <div className="rounded bg-[#171310] border border-[#c89a4d]/30 p-3 text-center">
                  <div className="font-mono-num text-lg font-bold text-[#9be1ff]">
                    {lw.resolvedFactionWarCount}
                  </div>
                  <div className="text-[11px] text-[#cbbca1]">Faction Conflicts</div>
                </div>
                <div className="rounded bg-[#171310] border border-[#c89a4d]/30 p-3 text-center">
                  <div className="font-mono-num text-lg font-bold text-[#fda4af]">
                    {lw.bossDefeats.leviathan +
                      lw.bossDefeats.ghost_admiral +
                      lw.bossDefeats.ancient_colossus}
                  </div>
                  <div className="text-[11px] text-[#cbbca1]">World Bosses Slain</div>
                </div>
              </div>

              <div>
                <h3 className="font-display text-sm font-bold text-[#e5bb68] mb-2">
                  Completed World Events Chronicle
                </h3>
                {lw.completedEventLog.length === 0 ? (
                  <div className="p-4 rounded bg-[#16120e] border border-[#c89a4d]/25 text-xs text-[#cbbca1]">
                    No dynamic world events completed yet. Track an active event from the Active World tab and sail to its sea beacon to begin your chronicle.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {lw.completedEventLog.map((rec) => (
                      <div
                        key={rec.instanceId}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded bg-[#18130e] border border-[#c89a4d]/25 text-xs"
                      >
                        <div>
                          <div className="font-bold text-[#f7e5be]">{rec.title}</div>
                          <div className="text-[11px] text-[#b9aa90]">
                            Day {rec.completedDay} · {SEASONS[rec.seasonId]?.name ?? rec.seasonId}
                          </div>
                        </div>
                        <div className="font-mono-num text-xs font-bold text-[#7ef2b8]">
                          +{rec.rewardGold}g · +{rec.rewardXp} XP
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
