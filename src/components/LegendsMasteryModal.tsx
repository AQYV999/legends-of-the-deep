import React, { useMemo, useState } from 'react';
import { ACHIEVEMENTS } from '../game/constants';
import {
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENT_CATEGORY_ORDER,
  BOSS_CHALLENGE_ORDER,
  BOSS_CHALLENGE_SPECS,
  CAPTAIN_TITLE_ORDER,
  CAPTAIN_TITLES,
  COMBAT_SPEC_ORDER,
  COMBAT_SPECIALIZATIONS,
  LEGENDS_TRIAL_ORDER,
  LEGENDS_TRIALS,
  MASTERY_PATH_ORDER,
  MASTERY_PATHS,
  REPEATABLE_ACTIVITIES,
  REPEATABLE_ORDER,
  SHIP_SPEC_ORDER,
  SHIP_SPECIALIZATIONS,
  buildCaptainRecommendations,
  evaluateMasteryPath,
} from '../game/endgame';
import type {
  AchievementCategory,
  BossChallengeId,
  CaptainTitleId,
  CombatSpecializationId,
  LegendsTrialId,
  MasteryPathId,
  RepeatableActivityId,
  ShipSpecializationId,
} from '../game/endgameTypes';
import {
  EXPEDITION_CATALOG,
  EXPEDITION_ORDER,
  EXPEDITION_SUPPLIES,
  EXPEDITION_SUPPLY_ORDER,
  MERIDIAN_RUMORS,
  SHIP_EQUIPMENT_CATALOG,
  SHIP_EQUIPMENT_ORDER,
  SHIP_LANTERN_STYLES,
  SHIP_NAMEPLATE_PRESETS,
  SHIP_WAKE_STYLES,
  getShipEquipmentSlotLimit,
} from '../game/meridian';
import type {
  ExpeditionId,
  ExpeditionSupplyId,
  MeridianRumorId,
  ShipEquipmentId,
  ShipLanternStyle,
  ShipWakeStyle,
} from '../game/meridianTypes';
import {
  NEW_HORIZONS_CATALOG,
  NEW_HORIZONS_ORDER,
  type NewHorizonId,
} from '../game/newHorizons';
import { getUpgradeStats } from '../game/simulation';
import type { HudSnapshot } from '../game/types';

export type MasteryModalTab = 'mastery' | 'trials' | 'specs' | 'bosses' | 'titles';

interface LegendsMasteryModalProps {
  hud: HudSnapshot;
  initialTab?: MasteryModalTab;
  onClaimMasteryRank: (pathId: MasteryPathId, rank: number) => void;
  onStartTrial: (trialId: LegendsTrialId) => void;
  onSetShipSpec: (specId: ShipSpecializationId) => void;
  onSetCombatSpec: (specId: CombatSpecializationId) => void;
  onToggleBossChallenge: (bossId: BossChallengeId) => void;
  onClaimRepeatable: (activityId: RepeatableActivityId) => void;
  onEquipTitle: (titleId: CaptainTitleId) => void;
  onDismissRecommendation: (recId: string) => void;
  onRestoreRecommendations?: () => void;
  onStartNewHorizon?: (horizonId: NewHorizonId) => void;
  onClaimNewHorizon?: (horizonId: NewHorizonId) => void;
  onBuySupply: (supplyId: ExpeditionSupplyId) => void;
  onUseSupply: (supplyId: ExpeditionSupplyId) => void;
  onStartExpedition: (expeditionId: ExpeditionId) => void;
  onBuyOrToggleEquipment: (equipmentId: ShipEquipmentId) => void;
  onUpdateShipCustom: (patch: {
    shipNameplate?: string;
    lanternStyle?: ShipLanternStyle;
    wakeStyle?: ShipWakeStyle;
  }) => void;
  onUnlockRumor: (rumorId: MeridianRumorId) => void;
  onActivateLighthouse: () => void;
  onRotateObservatoryRing: (ring: 'solarRing' | 'tidalRing' | 'polarRing') => void;
  onClose: () => void;
}

const MODAL_TABS: Array<{ id: MasteryModalTab; label: string }> = [
  { id: 'mastery', label: 'Mastery & Goals' },
  { id: 'trials', label: 'Trials & Expeditions' },
  { id: 'specs', label: 'Ship & Combat Specs' },
  { id: 'bosses', label: 'Bosses & Daily' },
  { id: 'titles', label: 'Titles & Achievements' },
];

export const LegendsMasteryModal: React.FC<LegendsMasteryModalProps> = ({
  hud,
  initialTab = 'mastery',
  onClaimMasteryRank,
  onStartTrial,
  onSetShipSpec,
  onSetCombatSpec,
  onToggleBossChallenge,
  onClaimRepeatable,
  onEquipTitle,
  onDismissRecommendation,
  onRestoreRecommendations,
  onStartNewHorizon,
  onClaimNewHorizon,
  onBuySupply,
  onUseSupply,
  onStartExpedition,
  onBuyOrToggleEquipment,
  onUpdateShipCustom,
  onUnlockRumor,
  onActivateLighthouse,
  onRotateObservatoryRing,
  onClose,
}) => {
  const [tab, setTab] = useState<MasteryModalTab>(initialTab);
  const [achCategory, setAchCategory] = useState<'All' | AchievementCategory>('All');

  const eg = hud.progression.endgame;
  const mer = hud.progression.meridian;
  const shipStats = useMemo(
    () => getUpgradeStats(hud.progression.upgrades, hud.progression),
    [hud.progression],
  );
  const recommendations = useMemo(
    () => buildCaptainRecommendations(hud.progression, hud.currentRegionId),
    [hud.progression, hud.currentRegionId],
  );
  const masteryProgressList = useMemo(
    () => MASTERY_PATH_ORDER.map((id) => evaluateMasteryPath(hud.progression, id)),
    [hud.progression],
  );
  const maxEquipSlots = getShipEquipmentSlotLimit(hud.progression.upgrades.shipClass);
  const unlockedAchSet = useMemo(
    () => new Set(hud.progression.logbook.unlockedAchievements),
    [hud.progression.logbook.unlockedAchievements],
  );
  const filteredAchievements = useMemo(
    () =>
      achCategory === 'All'
        ? ACHIEVEMENTS
        : ACHIEVEMENTS.filter((a) => ACHIEVEMENT_CATEGORIES[a.id] === achCategory),
    [achCategory],
  );

  return (
    <div
      data-testid="endgame-mastery-modal"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#060d14]/84 p-4"
    >
      <div className="parchment-panel rounded-lg w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#c89a4d]/35 gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-widest font-semibold">
              <span className="text-[#d9a441]">Captain Mastery &amp; Endgame Ledger</span>
              <span className="text-[#8e7d63]">·</span>
              <span style={{ color: hud.endgame.equippedTitleColor }}>
                {hud.endgame.equippedTitleLabel}
              </span>
            </div>
            <h2 className="font-display text-xl font-bold text-[#f7e5be] truncate">
              {hud.progression.society.profile.captainName} — Mastery Rank{' '}
              {hud.endgame.totalMasteryRank}/{hud.endgame.maxMasteryRank}
            </h2>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="text-right hidden sm:block">
              <div className="font-mono-num text-sm font-bold text-[#ffd86b]">
                {hud.progression.gold} Gold
              </div>
              <div className="text-[11px] text-[#cbbca1]">
                Lv.{hud.progression.level} {hud.progression.rankTitle}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer"
            >
              Close [Y]
            </button>
          </div>
        </div>

        {/* 5-Tab Bar */}
        <div className="px-6 py-2.5 bg-[#18120d] border-b border-[#c89a4d]/25 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {MODAL_TABS.map((t) => {
              const active = tab === t.id;
              const badgeCount =
                t.id === 'mastery'
                  ? hud.endgame.claimableMasteryCount
                  : t.id === 'trials'
                    ? hud.endgame.newHorizonsClaimableCount
                    : t.id === 'bosses'
                      ? hud.endgame.claimableRepeatableCount
                      : 0;
              return (
                <button
                  key={t.id}
                  type="button"
                  data-mastery-tab={t.id}
                  onClick={() => setTab(t.id)}
                  className={`px-3.5 py-1.5 rounded text-xs font-semibold cursor-pointer flex items-center gap-1.5 ${
                    active
                      ? 'bg-[#c98f2e] text-[#140e08]'
                      : 'bg-[#211912] text-[#d6c8af] border border-[#c89a4d]/30 hover:bg-[#2d2218]'
                  }`}
                >
                  <span>{t.label}</span>
                  {badgeCount > 0 && (
                    <span
                      className={`font-mono-num text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        active ? 'bg-[#140e08] text-[#ffd86b]' : 'bg-[#c98f2e] text-[#140e08]'
                      }`}
                    >
                      {badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <span className="text-[11px] text-[#baa98f]">
            {hud.endgame.shipSpecName} · {hud.endgame.combatSpecName}
          </span>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* ================= TAB 1: MASTERY & GOALS ================= */}
          {tab === 'mastery' && (
            <div className="space-y-6">
              {/* Captain's Recommendations */}
              {(recommendations.length > 0 || eg.dismissedRecommendationIds.length > 0) && (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-[#e5bb68] uppercase tracking-wider">
                      Captain&apos;s Next-Step Recommendations
                    </h3>
                    <div className="flex items-center gap-3">
                      <span className="text-[11px] text-[#bcae94]">
                        Tailored to your rank, gold, upgrades &amp; charted seas
                      </span>
                      {eg.dismissedRecommendationIds.length > 0 && onRestoreRecommendations && (
                        <button
                          type="button"
                          data-testid="restore-recommendations-btn"
                          onClick={onRestoreRecommendations}
                          className="text-[11px] font-semibold text-[#8be3b1] hover:underline cursor-pointer"
                        >
                          Restore Dismissed ({eg.dismissedRecommendationIds.length})
                        </button>
                      )}
                    </div>
                  </div>
                  {recommendations.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {recommendations.map((rec) => (
                        <div
                          key={rec.id}
                          data-recommendation-id={rec.id}
                          className="bg-[#1c1510] border border-[#c89a4d]/35 rounded p-3.5 flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-[#9bdbf5]">
                                {rec.category}
                              </span>
                              <span className="font-display text-xs font-bold text-[#faf0d7] truncate">
                                {rec.title}
                              </span>
                            </div>
                            <p className="text-xs text-[#cbbca1] mt-1 leading-snug">{rec.subtitle}</p>
                            <div className="text-[11px] text-[#e5bb68] mt-1.5">{rec.actionHint}</div>
                          </div>
                          <button
                            type="button"
                            data-dismiss-rec={rec.id}
                            aria-label={`Dismiss ${rec.title}`}
                            onClick={() => onDismissRecommendation(rec.id)}
                            className="text-xs text-[#a5947a] hover:text-[#ffe59c] px-1.5 py-0.5 rounded bg-[#261d15] border border-[#c89a4d]/25 cursor-pointer shrink-0"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 5 Captain Mastery Paths */}
              <div className="space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#e5bb68] uppercase tracking-wider">
                    5 Captain Mastery Paths (Experience-Driven — Never Sold for Gold)
                  </h3>
                  <span className="text-[11px] text-[#bcae94]">
                    Reach Rank III on any path to unlock its Prestige Title
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {masteryProgressList.map((mp) => {
                    const spec = MASTERY_PATHS[mp.id];
                    return (
                      <div
                        key={mp.id}
                        className="bg-[#1b1510] border border-[#c89a4d]/35 rounded p-4 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="flex items-baseline gap-2">
                              <span
                                className="font-display text-sm font-bold"
                                style={{ color: spec.colorHex }}
                              >
                                {mp.name}
                              </span>
                              <span className="font-mono-num text-xs font-bold text-[#f7e5be]">
                                Rank {mp.rank}/{mp.maxRank}
                              </span>
                            </div>
                            <div className="text-xs text-[#cbbca1]">{mp.tagline}</div>
                          </div>
                          <div className="text-right font-mono-num text-xs text-[#ffd86b]">
                            {mp.points} pts
                            {mp.nextRankPoints !== null ? ` / ${mp.nextRankPoints}` : ' (MAX)'}
                          </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="h-2 bg-[#0b1016] rounded-sm overflow-hidden border border-[#c89a4d]/30">
                          <div
                            className="h-full transition-transform duration-200 origin-left"
                            style={{
                              backgroundColor: spec.colorHex,
                              transform: `scaleX(${mp.progressPct / 100})`,
                            }}
                          />
                        </div>

                        <div className="text-[11px] text-[#bcae94]">{spec.howToEarn}</div>

                        {/* Rank Rewards Row */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                          {spec.rankRewards.map((rw) => {
                            const unlocked = mp.rank >= rw.rank;
                            const claimed = mp.claimedRanks.includes(rw.rank);
                            return (
                              <div
                                key={rw.rank}
                                className={`rounded p-2.5 border flex flex-col justify-between gap-2 ${
                                  claimed
                                    ? 'bg-[#17261d] border-[#4ca375]/45'
                                    : unlocked
                                      ? 'bg-[#2a2013] border-[#e2b45c]'
                                      : 'bg-[#14100d] border-[#c89a4d]/20'
                                }`}
                              >
                                <div>
                                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#d9a441]">
                                    Rank {rw.rank}
                                  </div>
                                  <div className="text-[11px] text-[#e7dac0] mt-0.5 leading-snug">
                                    {rw.note}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  data-claim-mastery={`${mp.id}_${rw.rank}`}
                                  disabled={!unlocked || claimed}
                                  onClick={() => onClaimMasteryRank(mp.id, rw.rank)}
                                  className={`w-full py-1 rounded text-[11px] font-bold cursor-pointer ${
                                    claimed
                                      ? 'bg-[#244232] text-[#8be3b1] cursor-default'
                                      : unlocked
                                        ? 'bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08]'
                                        : 'bg-[#1b1612] text-[#7c705f] cursor-not-allowed'
                                  }`}
                                >
                                  {claimed ? 'Claimed' : unlocked ? 'Claim Reward' : 'Locked'}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 2: LEGENDS TRIALS & FAR MERIDIAN EXPEDITIONS ================= */}
          {tab === 'trials' && (
            <div className="space-y-6">
              {/* 5 Legends Trials */}
              <div className="space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#e5bb68] uppercase tracking-wider">
                    Endgame Legends Trials ({hud.endgame.trialsCompletedCount}/5 Cleared)
                  </h3>
                  <span className="text-[11px] text-[#bcae94]">
                    Bronze / Silver / Gold speed tiers · Anti-farm balanced repeat payouts
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {LEGENDS_TRIAL_ORDER.map((id) => {
                    const spec = LEGENDS_TRIALS[id];
                    const prog = eg.trials[id];
                    const locked = hud.progression.level < spec.minLevel;
                    return (
                      <div
                        key={id}
                        className={`rounded p-4 border flex flex-col justify-between gap-3 ${
                          prog.active
                            ? 'bg-[#2a2016] border-[#ffd86b]'
                            : prog.completions > 0
                              ? 'bg-[#18241d] border-[#4ca375]/45'
                              : 'bg-[#1c1510] border-[#c89a4d]/30'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#d9a441]">
                              {spec.code} · {spec.difficulty}
                            </span>
                            <span className="font-mono-num text-[11px] font-bold text-[#ffd86b]">
                              {prog.bestTier !== 'None'
                                ? `${prog.bestTier} (${prog.bestTimeSec ?? '--'}s)`
                                : `Lv.${spec.minLevel}+`}
                            </span>
                          </div>
                          <div className="font-display text-sm font-bold text-[#faf0d7]">
                            {spec.title}
                          </div>
                          <div className="text-xs text-[#cbbca1]">{spec.mechanicsNote}</div>
                          <div className="space-y-1 pt-1">
                            {spec.objectives.map((o) => {
                              const done = prog.objectivesDone.includes(o.id);
                              return (
                                <div
                                  key={o.id}
                                  className={`text-[11px] flex items-center gap-1.5 ${
                                    done ? 'text-[#7ef2b8] line-through' : 'text-[#e5d7bd]'
                                  }`}
                                >
                                  <span>{done ? '✓' : '•'}</span>
                                  <span>{o.label}</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#c89a4d]/20">
                          <span className="text-[11px] text-[#ffd86b] font-mono-num">
                            {spec.rewardGold}g · {spec.rewardXp} XP
                          </span>
                          <button
                            type="button"
                            data-start-trial={id}
                            disabled={locked || prog.active}
                            onClick={() => onStartTrial(id)}
                            className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer ${
                              prog.active
                                ? 'bg-[#3b2f16] text-[#ffd86b] cursor-default'
                                : locked
                                  ? 'bg-[#1b1612] text-[#7c705f] cursor-not-allowed'
                                  : 'bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08]'
                            }`}
                          >
                            {prog.active
                              ? 'Active Trial'
                              : locked
                                ? `Req Lv.${spec.minLevel}`
                                : prog.completions > 0
                                  ? `Replay (${prog.completions}x)`
                                  : 'Begin Trial'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* V22 Content Refresh: The Captain's New Horizons (6 Optional Playable Activities) */}
              <div data-testid="new-horizons-section" className="pt-4 border-t border-[#c89a4d]/30 space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#ffd86b] uppercase tracking-wider">
                      The Captain&apos;s New Horizons ({hud.endgame.newHorizonsCompletedCount}/{NEW_HORIZONS_ORDER.length} Completed)
                    </h3>
                    <p className="text-[11px] text-[#cbbca1]">
                      Optional, replay-friendly maritime stories integrated across salvage, bounty hunting, lighthouses, deep diving, trade, and cartography.
                    </p>
                  </div>
                  {hud.endgame.newHorizonsCompletedCount === NEW_HORIZONS_ORDER.length && (
                    <span className="text-[11px] font-bold text-[#7ef2b8]">
                      Horizon Pioneer Complete
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {NEW_HORIZONS_ORDER.map((hid) => {
                    const spec = NEW_HORIZONS_CATALOG[hid];
                    const prog = eg.newHorizons?.activities?.[hid];
                    const locked = hud.progression.level < spec.minLevel && !prog?.completed;
                    const readyToClaim = Boolean(prog?.completed && !prog?.claimed);
                    return (
                      <div
                        key={hid}
                        data-horizon-id={hid}
                        className={`rounded p-4 border flex flex-col justify-between gap-3 ${
                          prog?.claimed
                            ? 'bg-[#17251d] border-[#4ca375]/45'
                            : readyToClaim
                              ? 'bg-[#2b2213] border-[#ffd86b]'
                              : prog?.active
                                ? 'bg-[#162834] border-[#38e8ff]/70'
                                : 'bg-[#1c1510] border-[#c89a4d]/30'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#9bdbf5]">
                              {spec.code} · {spec.category}
                            </span>
                            <span className="font-mono-num text-[10px] text-[#e5bb68]">
                              {prog?.claimed
                                ? 'Claimed'
                                : readyToClaim
                                  ? 'Ready to Claim'
                                  : `Lv.${spec.minLevel}+ · ${spec.regionHint}`}
                            </span>
                          </div>
                          <div className="font-display text-sm font-bold text-[#faf0d7]">
                            {spec.title}
                          </div>
                          <p className="text-xs text-[#cbbca1] leading-snug">{spec.description}</p>
                          <div className="space-y-1 pt-1">
                            {spec.objectives.map((obj) => {
                              const cur = prog?.objectiveProgress?.[obj.id] ?? 0;
                              const done = cur >= obj.target || Boolean(prog?.completed);
                              return (
                                <div
                                  key={obj.id}
                                  className={`text-[11px] flex items-center justify-between gap-2 ${
                                    done ? 'text-[#7ef2b8]' : 'text-[#e5d7bd]'
                                  }`}
                                >
                                  <span>
                                    {done ? '✓' : '•'} {obj.label}
                                  </span>
                                  <span className="font-mono-num shrink-0">
                                    {Math.min(obj.target, cur)}/{obj.target}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#c89a4d]/20">
                          <span className="text-[11px] text-[#ffd86b] font-mono-num">
                            +{spec.rewardGold}g · +{spec.rewardXp} XP
                          </span>
                          {prog?.claimed ? (
                            <span className="text-xs font-bold text-[#7ef2b8]">Completed</span>
                          ) : readyToClaim ? (
                            <button
                              type="button"
                              data-claim-horizon={hid}
                              onClick={() => onClaimNewHorizon?.(hid)}
                              className="px-3 py-1.5 rounded text-xs font-bold bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] cursor-pointer"
                            >
                              Claim Reward
                            </button>
                          ) : (
                            <button
                              type="button"
                              data-start-horizon={hid}
                              disabled={locked || prog?.active}
                              onClick={() => onStartNewHorizon?.(hid)}
                              className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer ${
                                prog?.active
                                  ? 'bg-[#1f3b4a] text-[#9bdbf5] cursor-default'
                                  : locked
                                    ? 'bg-[#1b1612] text-[#7c705f] cursor-not-allowed'
                                    : 'bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08]'
                              }`}
                            >
                              {prog?.active ? 'Chartered' : locked ? `Req Lv.${spec.minLevel}` : 'Charter Voyage'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Far Meridian Expeditions & Supply Locker */}
              <div className="pt-4 border-t border-[#c89a4d]/30 space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#67e8f9] uppercase tracking-wider">
                    Far Meridian Expeditions &amp; Supply Locker ({hud.meridian.discoveredCount}/{hud.meridian.totalDiscoveries} Charted)
                  </h3>
                  <span className="text-[11px] text-[#a5cad6]">
                    Wildlife Logged: {hud.meridian.wildlifeObservedCount}/{hud.meridian.totalWildlife}
                  </span>
                </div>

                {/* 6 Expedition Supplies */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {EXPEDITION_SUPPLY_ORDER.map((sid) => {
                    const spec = EXPEDITION_SUPPLIES[sid];
                    const stock = mer.supplies[sid];
                    const usable =
                      sid === 'repairKits' ||
                      sid === 'ammoCrates' ||
                      sid === 'medicalKits' ||
                      sid === 'divingCanisters';
                    return (
                      <div
                        key={sid}
                        className="bg-[#151c22] border border-[#3b6a7a]/45 rounded p-3 flex flex-col justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#ecfeff]">{spec.name}</span>
                            <span className="font-mono-num text-xs font-bold text-[#ffd86b]">
                              {stock}/{spec.maxStock}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#a5cad6] mt-0.5 leading-snug">
                            {spec.useDescription}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            data-buy-supply={sid}
                            onClick={() => onBuySupply(sid)}
                            className="flex-1 py-1.5 bg-[#1b7f96] hover:bg-[#239ab5] text-[#ecfeff] font-bold text-[11px] rounded cursor-pointer"
                          >
                            +{spec.packQty} ({spec.cost}g)
                          </button>
                          {usable && (
                            <button
                              type="button"
                              data-use-supply={sid}
                              disabled={stock <= 0}
                              onClick={() => onUseSupply(sid)}
                              className={`px-2.5 py-1.5 rounded text-[11px] font-bold cursor-pointer ${
                                stock > 0
                                  ? 'bg-[#2a3b2e] hover:bg-[#354d3b] text-[#8be3b1]'
                                  : 'bg-[#1a1d20] text-[#6d7a82] cursor-not-allowed'
                              }`}
                            >
                              Use
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* 5 Expeditions */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {EXPEDITION_ORDER.map((eid) => {
                    const spec = EXPEDITION_CATALOG[eid];
                    const prog = mer.expeditions[eid];
                    const doneCount = prog.objectives.filter((o) => o.completed).length;
                    return (
                      <div
                        key={eid}
                        className={`rounded p-3.5 border flex items-center justify-between gap-3 ${
                          prog.completed
                            ? 'bg-[#17261d] border-[#4ca375]/45'
                            : prog.active
                              ? 'bg-[#162b36] border-[#38e8ff]/70'
                              : 'bg-[#1b1510] border-[#c89a4d]/30'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-[10px] uppercase tracking-wider text-[#67e8f9] font-bold">
                            {spec.category} · {spec.difficulty} ({doneCount}/{prog.objectives.length})
                          </div>
                          <div className="font-display text-xs font-bold text-[#faf0d7] mt-0.5">
                            {spec.title}
                          </div>
                          <div className="text-[11px] text-[#cbbca1] mt-0.5">
                            Hazards: {spec.hazards}
                          </div>
                        </div>
                        <button
                          type="button"
                          data-start-expedition={eid}
                          disabled={prog.completed || prog.active}
                          onClick={() => onStartExpedition(eid)}
                          className={`px-3 py-1.5 rounded text-xs font-bold shrink-0 cursor-pointer ${
                            prog.completed
                              ? 'bg-[#244232] text-[#8be3b1] cursor-default'
                              : prog.active
                                ? 'bg-[#1c4b59] text-[#a5f3fc] cursor-default'
                                : 'bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08]'
                          }`}
                        >
                          {prog.completed ? 'Completed' : prog.active ? 'Charted' : 'Charter'}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Far Meridian Rumors & Ancient Navigation Puzzles */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="bg-[#18130e] border border-[#c89a4d]/30 rounded p-3.5 space-y-2">
                    <div className="text-xs font-display font-bold text-[#e5bb68]">
                      New Haven Navigation Rumors
                    </div>
                    {MERIDIAN_RUMORS.map((r) => {
                      const unlocked = mer.unlockedRumors.includes(r.id);
                      return (
                        <div
                          key={r.id}
                          className="flex items-start justify-between gap-2 text-xs border-t border-[#c89a4d]/15 pt-2"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-[#f7e5be]">{r.title}</div>
                            <div className="text-[11px] text-[#bcae94]">
                              {unlocked ? r.clueText : `${r.giverLabel} — Acquire chart clue`}
                            </div>
                          </div>
                          {!unlocked && (
                            <button
                              type="button"
                              onClick={() => onUnlockRumor(r.id)}
                              className="px-2.5 py-1 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-bold text-[11px] rounded shrink-0 cursor-pointer"
                            >
                              {r.cost}g
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="bg-[#18130e] border border-[#c89a4d]/30 rounded p-3.5 space-y-3">
                    <div className="text-xs font-display font-bold text-[#67e8f9]">
                      First Dynasty Ancient Mechanism Controls
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="font-semibold text-[#f7e5be]">Stormglass Lighthouse Beacon</div>
                        <div className="text-[11px] text-[#bcae94]">
                          {mer.lighthouseActivated
                            ? 'Rekindled — northern squalls illuminated.'
                            : 'Restore prism lens on Stormglass Island (+350g, +280 XP).'}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={mer.lighthouseActivated}
                        onClick={onActivateLighthouse}
                        className={`px-3 py-1.5 rounded text-[11px] font-bold shrink-0 cursor-pointer ${
                          mer.lighthouseActivated
                            ? 'bg-[#244232] text-[#8be3b1] cursor-default'
                            : 'bg-[#1b9ab3] hover:bg-[#22b8d6] text-[#051821]'
                        }`}
                      >
                        {mer.lighthouseActivated ? 'Lit' : 'Rekindle'}
                      </button>
                    </div>

                    <div className="border-t border-[#c89a4d]/20 pt-2.5 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#f7e5be]">
                          Last Horizon Observatory Rings (Target: 2-1-3)
                        </span>
                        <span
                          className={`font-mono-num text-[11px] font-bold ${
                            mer.observatoryPuzzle.solved ? 'text-[#7ef2b8]' : 'text-[#ffd86b]'
                          }`}
                        >
                          {mer.observatoryPuzzle.solved
                            ? 'ALIGNED'
                            : `${mer.observatoryPuzzle.solarRing}-${mer.observatoryPuzzle.tidalRing}-${mer.observatoryPuzzle.polarRing}`}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            { key: 'solarRing', label: 'Solar Ring', val: mer.observatoryPuzzle.solarRing },
                            { key: 'tidalRing', label: 'Tidal Ring', val: mer.observatoryPuzzle.tidalRing },
                            { key: 'polarRing', label: 'Polar Ring', val: mer.observatoryPuzzle.polarRing },
                          ] as const
                        ).map((ring) => (
                          <button
                            key={ring.key}
                            type="button"
                            disabled={mer.observatoryPuzzle.solved}
                            onClick={() => onRotateObservatoryRing(ring.key)}
                            className="py-1.5 px-2 rounded bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/40 text-[11px] font-semibold text-[#f3e5c7] cursor-pointer disabled:opacity-60"
                          >
                            {ring.label}: <span className="font-mono-num text-[#ffd86b]">{ring.val}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 3: SHIP & COMBAT SPECIALIZATIONS + EQUIPMENT + VISUALS ================= */}
          {tab === 'specs' && (
            <div className="space-y-6">
              {/* Live Ship Stat Preview */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <div className="bg-[#18130e] border border-[#c89a4d]/30 rounded px-3 py-2">
                  <div className="text-[10px] uppercase text-[#b6a68c]">Sail Speed</div>
                  <div className="font-mono-num text-sm font-bold text-[#9bdbf5]">
                    {Math.round(shipStats.sailMultiplier * 100)}%
                  </div>
                </div>
                <div className="bg-[#18130e] border border-[#c89a4d]/30 rounded px-3 py-2">
                  <div className="text-[10px] uppercase text-[#b6a68c]">Max Hull</div>
                  <div className="font-mono-num text-sm font-bold text-[#8be3b1]">
                    {shipStats.maxHull} HP
                  </div>
                </div>
                <div className="bg-[#18130e] border border-[#c89a4d]/30 rounded px-3 py-2">
                  <div className="text-[10px] uppercase text-[#b6a68c]">Broadside</div>
                  <div className="font-mono-num text-sm font-bold text-[#ffb26b]">
                    {shipStats.salvoSize}× · {Math.round(shipStats.cannonMultiplier * 100)}%
                  </div>
                </div>
                <div className="bg-[#18130e] border border-[#c89a4d]/30 rounded px-3 py-2">
                  <div className="text-[10px] uppercase text-[#b6a68c]">Equipment Slots</div>
                  <div className="font-mono-num text-sm font-bold text-[#67e8f9]">
                    {mer.equippedEquipment.length}/{maxEquipSlots}
                  </div>
                </div>
                <div className="bg-[#18130e] border border-[#c89a4d]/30 rounded px-3 py-2">
                  <div className="text-[10px] uppercase text-[#b6a68c]">Vessel Nameplate</div>
                  <div className="text-xs font-bold text-[#ffd86b] truncate mt-0.5">
                    {mer.shipCustom.shipNameplate}
                  </div>
                </div>
              </div>

              {/* 5 Ship Specializations */}
              <div className="space-y-2.5">
                <h3 className="font-display text-sm font-bold text-[#e5bb68] uppercase tracking-wider">
                  Ship Specialization Builds (Functional Trade-Offs)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {SHIP_SPEC_ORDER.map((id) => {
                    const spec = SHIP_SPECIALIZATIONS[id];
                    const active = eg.shipSpecialization === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        data-ship-spec={id}
                        onClick={() => onSetShipSpec(id)}
                        className={`text-left rounded p-3.5 border cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#2a2016] border-[#ffd86b]'
                            : 'bg-[#1c1510] border-[#c89a4d]/30 hover:bg-[#241b13]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-xs font-bold" style={{ color: spec.colorHex }}>
                            {spec.name}
                          </span>
                          {active && (
                            <span className="text-[10px] font-bold uppercase text-[#7ef2b8]">Active</span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#8be3b1] mt-1">Pros: {spec.pros}</div>
                        <div className="text-[11px] text-[#f2957a] mt-0.5">Cons: {spec.cons}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 4 Combat Specializations */}
              <div className="space-y-2.5">
                <h3 className="font-display text-sm font-bold text-[#e5bb68] uppercase tracking-wider">
                  Combat Mastery Stances (Tactical Perks)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {COMBAT_SPEC_ORDER.map((id) => {
                    const spec = COMBAT_SPECIALIZATIONS[id];
                    const active = eg.combatSpecialization === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        data-combat-spec={id}
                        onClick={() => onSetCombatSpec(id)}
                        className={`text-left rounded p-3.5 border cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#2a2016] border-[#ffd86b]'
                            : 'bg-[#1c1510] border-[#c89a4d]/30 hover:bg-[#241b13]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-xs font-bold" style={{ color: spec.colorHex }}>
                            {spec.name}
                          </span>
                          {active && (
                            <span className="text-[10px] font-bold uppercase text-[#7ef2b8]">Active</span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#f5e7cb] mt-1">{spec.perkSummary}</div>
                        <div className="text-[10px] text-[#bcae94] mt-0.5">{spec.limitNote}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 6 Special Ship Equipment Modules (Functional) */}
              <div className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#67e8f9] uppercase tracking-wider">
                    Special Ship Equipment Modules (Functional — {mer.equippedEquipment.length}/{maxEquipSlots} Slots)
                  </h3>
                  <span className="text-[11px] text-[#a5cad6]">
                    Upgrade hull class at Shipyard for up to 3 module slots
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {SHIP_EQUIPMENT_ORDER.map((eqId) => {
                    const spec = SHIP_EQUIPMENT_CATALOG[eqId];
                    const owned = mer.ownedEquipment.includes(eqId);
                    const equipped = mer.equippedEquipment.includes(eqId);
                    const locked = !owned && hud.progression.level < spec.minLevel;
                    return (
                      <div
                        key={eqId}
                        className={`rounded p-3 border flex items-center justify-between gap-3 ${
                          equipped
                            ? 'bg-[#142a33] border-[#38e8ff]/65'
                            : 'bg-[#1c1510] border-[#c89a4d]/30'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-[#faf0d7]">{spec.name}</span>
                            <span className="text-[10px] font-semibold text-[#67e8f9]">
                              Functional
                            </span>
                          </div>
                          <div className="text-[11px] text-[#cbbca1] mt-0.5">{spec.statSummary}</div>
                        </div>
                        <button
                          type="button"
                          data-equip-module={eqId}
                          disabled={locked}
                          onClick={() => onBuyOrToggleEquipment(eqId)}
                          className={`px-3 py-1.5 rounded text-xs font-bold shrink-0 cursor-pointer ${
                            equipped
                              ? 'bg-[#2a3b2e] text-[#8be3b1]'
                              : locked
                                ? 'bg-[#1b1612] text-[#7c705f] cursor-not-allowed'
                                : owned
                                  ? 'bg-[#364d61] hover:bg-[#46637c] text-[#f4e8ce]'
                                  : 'bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08]'
                          }`}
                        >
                          {equipped ? 'Installed' : locked ? `Lv.${spec.minLevel}` : owned ? 'Install' : `${spec.cost}g`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Visual-Only Ship Customization */}
              <div className="bg-[#18130e] border border-[#c89a4d]/30 rounded p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xs font-bold text-[#e5bb68] uppercase tracking-wider">
                    Visual-Only Ship Customization
                  </h3>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#cbbca1]">
                    Cosmetic Only · Zero Stat Advantage
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <div className="text-[11px] text-[#bcae94] mb-1.5">Ship Nameplate</div>
                    <div className="flex flex-wrap gap-1.5">
                      {SHIP_NAMEPLATE_PRESETS.map((name) => (
                        <button
                          key={name}
                          type="button"
                          onClick={() => onUpdateShipCustom({ shipNameplate: name })}
                          className={`px-2 py-1 rounded text-[11px] cursor-pointer ${
                            mer.shipCustom.shipNameplate === name
                              ? 'bg-[#c98f2e] text-[#140e08] font-bold'
                              : 'bg-[#231b14] text-[#d6c8af] border border-[#c89a4d]/25'
                          }`}
                        >
                          {name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] text-[#bcae94] mb-1.5">Deck Lantern Glow</div>
                    <div className="space-y-1">
                      {(Object.keys(SHIP_LANTERN_STYLES) as ShipLanternStyle[]).map((styleId) => {
                        const s = SHIP_LANTERN_STYLES[styleId];
                        return (
                          <button
                            key={styleId}
                            type="button"
                            onClick={() => onUpdateShipCustom({ lanternStyle: styleId })}
                            className={`w-full px-2.5 py-1.5 rounded text-left text-[11px] flex items-center gap-2 cursor-pointer ${
                              mer.shipCustom.lanternStyle === styleId
                                ? 'bg-[#2a2016] border border-[#ffd86b] text-[#faf0d7] font-bold'
                                : 'bg-[#211912] border border-[#c89a4d]/20 text-[#cbbca1]'
                            }`}
                          >
                            <span
                              className="w-3 h-3 rounded-full shrink-0"
                              style={{ backgroundColor: s.colorHex }}
                            />
                            <span className="truncate">{s.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] text-[#bcae94] mb-1.5">Ocean Wake Trail</div>
                    <div className="space-y-1">
                      {(Object.keys(SHIP_WAKE_STYLES) as ShipWakeStyle[]).map((wakeId) => {
                        const w = SHIP_WAKE_STYLES[wakeId];
                        return (
                          <button
                            key={wakeId}
                            type="button"
                            onClick={() => onUpdateShipCustom({ wakeStyle: wakeId })}
                            className={`w-full px-2.5 py-1.5 rounded text-left text-[11px] cursor-pointer ${
                              mer.shipCustom.wakeStyle === wakeId
                                ? 'bg-[#2a2016] border border-[#ffd86b] text-[#faf0d7] font-bold'
                                : 'bg-[#211912] border border-[#c89a4d]/20 text-[#cbbca1]'
                            }`}
                          >
                            {w.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 4: BOSS CHALLENGES & DAILY/SEASONAL REPEATABLES ================= */}
          {tab === 'bosses' && (
            <div className="space-y-6">
              {/* Boss Challenge Modes */}
              <div className="space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#f87171] uppercase tracking-wider">
                    Apex Boss Challenge System (Standard vs. Mythic Tide)
                  </h3>
                  <span className="text-[11px] text-[#bcae94]">
                    Records victories, fastest time &amp; S / A / B combat grades
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {BOSS_CHALLENGE_ORDER.map((id) => {
                    const spec = BOSS_CHALLENGE_SPECS[id];
                    const rec = eg.bossRecords[id];
                    return (
                      <div
                        key={id}
                        className={`rounded p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                          rec.challengeModeEnabled
                            ? 'bg-[#2d1717] border-[#f87171]/70'
                            : 'bg-[#1c1510] border-[#c89a4d]/30'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-display text-sm font-bold text-[#faf0d7]">
                              {spec.name}
                            </span>
                            <span className="text-[11px] text-[#9bdbf5]">{spec.location}</span>
                          </div>
                          <div className="text-xs text-[#cbbca1]">{spec.standardSummary}</div>
                          <div className="text-xs text-[#ffb26b]">{spec.mythicVariation}</div>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#dfd2b8] pt-1 font-mono-num">
                            <span>Victories: {rec.victories}</span>
                            <span>Mythic Clears: {rec.challengeVictories}</span>
                            <span>Best Time: {rec.fastestSeconds ? `${rec.fastestSeconds}s` : '--'}</span>
                            <span>Best Grade: {rec.bestGrade}</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          data-toggle-boss={id}
                          onClick={() => onToggleBossChallenge(id)}
                          className={`px-3.5 py-2 rounded text-xs font-bold shrink-0 cursor-pointer ${
                            rec.challengeModeEnabled
                              ? 'bg-[#c93a32] hover:bg-[#df473e] text-[#fff2ef]'
                              : 'bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 text-[#f3e5c7]'
                          }`}
                        >
                          {rec.challengeModeEnabled ? 'Mythic Tide: ARMED' : 'Arm Mythic Tide'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Calendar-Synced Repeatable Activities */}
              <div className="space-y-3 pt-4 border-t border-[#c89a4d]/30">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#e5bb68] uppercase tracking-wider">
                    Daily Voyages &amp; Seasonal Expeditions (World Day {hud.livingWorld.worldDay})
                  </h3>
                  <span className="text-[11px] text-[#bcae94]">
                    Synced to saved local game calendar · One claim per cycle
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {REPEATABLE_ORDER.map((id) => {
                    const spec = REPEATABLE_ACTIVITIES[id];
                    const st = eg.repeatables[id];
                    const ready = !st.claimed && st.progress >= st.target;
                    return (
                      <div
                        key={id}
                        className={`rounded p-3.5 border flex flex-col justify-between gap-2.5 ${
                          st.claimed
                            ? 'bg-[#17261d] border-[#4ca375]/45'
                            : ready
                              ? 'bg-[#2a2013] border-[#ffd86b]'
                              : 'bg-[#1c1510] border-[#c89a4d]/30'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#9bdbf5]">
                              {spec.cadence} · {st.cycleKey}
                            </span>
                            <span className="font-mono-num text-xs font-bold text-[#ffd86b]">
                              {st.progress}/{st.target}
                            </span>
                          </div>
                          <div className="font-display text-xs font-bold text-[#faf0d7] mt-0.5">
                            {spec.title}
                          </div>
                          <div className="text-[11px] text-[#cbbca1] mt-0.5">{spec.description}</div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#c89a4d]/20">
                          <span className="font-mono-num text-[11px] text-[#ffd86b]">
                            +{spec.rewardGold}g · +{spec.rewardXp} XP
                          </span>
                          <button
                            type="button"
                            data-claim-repeatable={id}
                            disabled={!ready}
                            onClick={() => onClaimRepeatable(id)}
                            className={`px-3 py-1 rounded text-[11px] font-bold cursor-pointer ${
                              st.claimed
                                ? 'bg-[#244232] text-[#8be3b1] cursor-default'
                                : ready
                                  ? 'bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08]'
                                  : 'bg-[#1b1612] text-[#7c705f] cursor-not-allowed'
                            }`}
                          >
                            {st.claimed ? 'Claimed' : ready ? 'Claim Reward' : 'In Progress'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 5: CAPTAIN TITLES & CATEGORIZED ACHIEVEMENTS ================= */}
          {tab === 'titles' && (
            <div className="space-y-6">
              {/* 7 Equippable Captain Titles */}
              <div className="space-y-3">
                <h3 className="font-display text-sm font-bold text-[#e5bb68] uppercase tracking-wider">
                  Equippable Captain Titles ({eg.unlockedTitles.length}/{CAPTAIN_TITLE_ORDER.length} Unlocked)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {CAPTAIN_TITLE_ORDER.map((tid) => {
                    const spec = CAPTAIN_TITLES[tid];
                    const unlocked = eg.unlockedTitles.includes(tid);
                    const equipped = eg.equippedTitleId === tid;
                    return (
                      <div
                        key={tid}
                        className={`rounded p-3 border flex flex-col justify-between gap-2 ${
                          equipped
                            ? 'bg-[#2a2016] border-[#ffd86b]'
                            : unlocked
                              ? 'bg-[#1c1510] border-[#c89a4d]/40'
                              : 'bg-[#14100d] border-[#c89a4d]/20 opacity-80'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="font-display text-xs font-bold"
                              style={{ color: spec.colorHex }}
                            >
                              {spec.label}
                            </span>
                            <span className="text-[10px] uppercase text-[#bcae94]">{spec.rarity}</span>
                          </div>
                          <div className="text-[11px] text-[#cbbca1] mt-1">{spec.requirementText}</div>
                        </div>
                        <button
                          type="button"
                          data-equip-title={tid}
                          disabled={!unlocked || equipped}
                          onClick={() => onEquipTitle(tid)}
                          className={`w-full py-1.5 rounded text-[11px] font-bold cursor-pointer ${
                            equipped
                              ? 'bg-[#244232] text-[#8be3b1] cursor-default'
                              : unlocked
                                ? 'bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08]'
                                : 'bg-[#1b1612] text-[#7c705f] cursor-not-allowed'
                          }`}
                        >
                          {equipped ? 'Equipped on HUD' : unlocked ? 'Equip Title' : 'Locked'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 7-Category Achievement Browser */}
              <div className="space-y-3 pt-4 border-t border-[#c89a4d]/30">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#e5bb68] uppercase tracking-wider">
                    Pirate Achievements ({unlockedAchSet.size}/{ACHIEVEMENTS.length} Unlocked)
                  </h3>
                  <div className="flex flex-wrap gap-1">
                    {(['All', ...ACHIEVEMENT_CATEGORY_ORDER] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        data-ach-cat={cat}
                        onClick={() => setAchCategory(cat)}
                        className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                          achCategory === cat
                            ? 'bg-[#c98f2e] text-[#140e08]'
                            : 'bg-[#211912] text-[#d6c8af] border border-[#c89a4d]/25'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {filteredAchievements.map((ach) => {
                    const earned = unlockedAchSet.has(ach.id);
                    const cat = ACHIEVEMENT_CATEGORIES[ach.id];
                    return (
                      <div
                        key={ach.id}
                        className={`rounded p-3 border flex items-start justify-between gap-3 ${
                          earned
                            ? 'bg-[#19261f] border-[#4ca375]/55'
                            : 'bg-[#18130e] border-[#c89a4d]/20'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-display text-xs font-bold text-[#faf0d7]">
                              {ach.title}
                            </span>
                            <span className="text-[10px] text-[#9bdbf5] uppercase">{cat}</span>
                          </div>
                          <div className="text-[11px] text-[#cbbca1] mt-0.5">{ach.description}</div>
                        </div>
                        <span
                          className={`text-[10px] font-bold uppercase shrink-0 ${
                            earned ? 'text-[#7ef2b8]' : 'text-[#8a7d6a]'
                          }`}
                        >
                          {earned ? 'Earned' : 'Locked'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
