import React, { useMemo, useState } from 'react';
import type { ProgressionState, RegionId } from '../game/types';
import type {
  GeneratedVoyageContract,
  VoyageCategoryGroup,
  VoyageDifficulty,
} from '../game/infiniteVoyageTypes';
import {
  getActiveObjectiveStep,
  isInfiniteVoyageReadyToClaim,
} from '../game/infiniteVoyageDirector';
import { MISSION_ARCHETYPES } from '../game/infiniteVoyageTemplates';

interface InfiniteVoyageBoardViewProps {
  progression: ProgressionState;
  playerX: number;
  playerZ: number;
  onAccept: (contractId: string) => void;
  onDecline: (contractId: string) => void;
  onRefreshBoard: () => void;
  onAbandon: () => void;
  onRevealHint: () => void;
  onResolveCheckpoint: () => void;
  onClaimReward: () => void;
}

const CATEGORY_OPTIONS: Array<{ id: 'all' | VoyageCategoryGroup; label: string }> = [
  { id: 'all', label: 'All Categories' },
  { id: 'treasure', label: 'Treasure' },
  { id: 'naval', label: 'Naval' },
  { id: 'underwater', label: 'Underwater' },
  { id: 'trade', label: 'Trade & Relief' },
  { id: 'exploration', label: 'Exploration' },
  { id: 'monster_hunt', label: 'Monster Hunt' },
  { id: 'legendary', label: 'Long & Ancient' },
];

const DIFFICULTY_OPTIONS: Array<'all' | VoyageDifficulty> = [
  'all',
  'Beginner',
  'Intermediate',
  'Advanced',
  'Expert',
  'Legendary',
];

const REGION_LABELS: Record<RegionId, string> = {
  core_archipelago: 'Core Archipelago',
  shattered_archipelago: 'Shattered Archipelago',
  crownfall_coast: 'Crownfall Coast',
  sunken_kingdom: 'Sunken Kingdom',
  ashen_frontier: 'Ashen Frontier',
  far_meridian: 'Far Meridian',
  veil_of_stars: 'Veil of Stars',
};

function difficultyColor(diff: VoyageDifficulty): string {
  switch (diff) {
    case 'Beginner':
      return 'text-emerald-300';
    case 'Intermediate':
      return 'text-sky-300';
    case 'Advanced':
      return 'text-amber-300';
    case 'Expert':
      return 'text-orange-300';
    case 'Legendary':
      return 'text-rose-300';
  }
}

function formatDistance(px: number, pz: number, tx: number, tz: number): string {
  return `${Math.round(Math.hypot(tx - px, tz - pz))}m`;
}

export const InfiniteVoyageBoardView: React.FC<InfiniteVoyageBoardViewProps> = ({
  progression,
  playerX,
  playerZ,
  onAccept,
  onDecline,
  onRefreshBoard,
  onAbandon,
  onRevealHint,
  onResolveCheckpoint,
  onClaimReward,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'all' | VoyageCategoryGroup>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | VoyageDifficulty>('all');
  const [regionFilter, setRegionFilter] = useState<'all' | RegionId>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const ivState = progression.infiniteVoyages;
  const active = ivState?.activeVoyage ?? null;
  const activeStep = getActiveObjectiveStep(active);
  const readyToClaim = isInfiniteVoyageReadyToClaim(active);
  const available = ivState?.availableContracts ?? [];

  const availableRegions = useMemo(() => {
    const set = new Set<RegionId>();
    for (const c of available) set.add(c.regionId);
    return Array.from(set);
  }, [available]);

  const filteredContracts = useMemo(() => {
    return available.filter((c) => {
      if (categoryFilter !== 'all' && c.categoryGroup !== categoryFilter) return false;
      if (difficultyFilter !== 'all' && c.difficulty !== difficultyFilter) return false;
      if (regionFilter !== 'all' && c.regionId !== regionFilter) return false;
      return true;
    });
  }, [available, categoryFilter, difficultyFilter, regionFilter]);

  return (
    <div className="space-y-5 text-slate-100" data-infinite-voyage-board="true">
      {/* Header & Board Summary */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-300/20 pb-3">
        <div>
          <h3 className="font-serif text-base font-bold tracking-wide text-amber-200">
            Infinite Voyage Dispatch Board
          </h3>
          <p className="text-xs text-slate-300">
            Deterministic, world-validated procedural charters · Completed:{' '}
            <span className="font-mono tabular-nums text-amber-200">
              {ivState?.completedCount ?? 0}
            </span>{' '}
            · Last Refreshed Day{' '}
            <span className="font-mono tabular-nums text-slate-200">
              {ivState?.lastRefreshedDay ?? 1}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={onRefreshBoard}
          data-infinite-refresh="true"
          className="cursor-pointer rounded border border-amber-300/45 bg-amber-950/50 px-3 py-1.5 text-xs font-semibold text-amber-100 transition hover:bg-amber-900/70"
        >
          Refresh Harbor Contracts
        </button>
      </div>

      {/* Active Procedural Voyage Panel */}
      {active ? (
        <section
          className="rounded-lg border border-amber-400/55 bg-slate-900/90 p-4 shadow-inner"
          data-active-infinite-voyage={active.seed}
        >
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-700/80 pb-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                Active Charter · {MISSION_ARCHETYPES[active.archetypeId]?.label ?? active.archetypeId}
                {active.isLongExpedition ? ' · Long Expedition' : ''}
              </div>
              <h4 className="mt-0.5 font-serif text-lg font-bold text-amber-100">{active.title}</h4>
              <div className="mt-1 flex flex-wrap gap-x-2 text-xs text-slate-300">
                <span>
                  {active.originPortName} → <strong className="text-slate-100">{active.destinationName}</strong>
                </span>
                <span>·</span>
                <span className={difficultyColor(active.difficulty)}>{active.difficulty}</span>
                <span>·</span>
                <span>{active.environmentalCondition}</span>
                <span>·</span>
                <span className="font-mono tabular-nums text-amber-200/90">Seed {active.seed}</span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onRevealHint}
                data-infinite-hint="true"
                className="cursor-pointer rounded border border-sky-400/45 bg-sky-950/60 px-2.5 py-1.5 text-xs font-semibold text-sky-100 hover:bg-sky-900/70"
              >
                Reveal Clue ({active.hintsUsed})
              </button>
              {activeStep && (
                <button
                  type="button"
                  onClick={onResolveCheckpoint}
                  data-infinite-checkpoint="true"
                  className="cursor-pointer rounded border border-emerald-400/50 bg-emerald-950/60 px-2.5 py-1.5 text-xs font-semibold text-emerald-100 hover:bg-emerald-900/70"
                >
                  Investigate Site ({formatDistance(playerX, playerZ, activeStep.x, activeStep.z)})
                </button>
              )}
              {readyToClaim && (
                <button
                  type="button"
                  onClick={onClaimReward}
                  data-infinite-claim="true"
                  className="cursor-pointer rounded border border-amber-300 bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
                >
                  Claim Payout
                </button>
              )}
              <button
                type="button"
                onClick={onAbandon}
                data-infinite-abandon="true"
                className="cursor-pointer rounded border border-rose-400/40 bg-rose-950/40 px-2.5 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-900/60"
              >
                Abandon
              </button>
            </div>
          </div>

          <p className="mt-2.5 text-xs leading-relaxed text-slate-200">{active.summary}</p>
          {active.worldStateTrigger && (
            <p className="mt-1.5 text-xs text-amber-300/95">{active.worldStateTrigger}</p>
          )}

          {/* Objective Dependency Chain */}
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <div>
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Expedition Objectives
              </div>
              <ul className="space-y-1.5">
                {active.objectives.map((step) => {
                  const isCurrent = activeStep?.id === step.id;
                  return (
                    <li
                      key={step.id}
                      className={`rounded border px-2.5 py-2 text-xs ${
                        step.completed
                          ? 'border-emerald-500/35 bg-emerald-950/25 text-emerald-200'
                          : isCurrent
                            ? 'border-amber-400/60 bg-amber-950/30 text-amber-100'
                            : 'border-slate-700/70 bg-slate-950/50 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">
                          {step.completed ? '[DONE]' : isCurrent ? '[ACTIVE]' : step.optional ? '[BONUS]' : '[NEXT]'}{' '}
                          {step.title}
                        </span>
                        <span className="font-mono text-[11px] tabular-nums">
                          {step.progress}/{step.targetCount}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] opacity-85">{step.description}</p>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Revealed Clues & Expected Threats */}
            <div className="space-y-3">
              <div>
                <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Navigation Clues ({active.clues.filter((c) => c.revealed).length}/{active.clues.length})
                </div>
                <div className="space-y-1.5">
                  {active.clues
                    .filter((c) => c.revealed)
                    .map((clue) => (
                      <div
                        key={clue.id}
                        className="rounded border border-slate-700/70 bg-slate-950/60 px-2.5 py-2 text-xs"
                      >
                        <div className="font-semibold text-amber-200">{clue.title}</div>
                        <p className="mt-0.5 text-[11px] text-slate-300">{clue.text}</p>
                      </div>
                    ))}
                </div>
              </div>

              <div className="rounded border border-slate-700/70 bg-slate-950/60 px-3 py-2 text-xs">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Encounter & Payout Preview
                </div>
                <div className="mt-1 text-slate-200">
                  Threat: <strong>{active.encounter.label}</strong>
                </div>
                <div className="mt-1 font-mono text-[11px] tabular-nums text-amber-200">
                  {active.rewardGold} Gold · {active.rewardXp} XP · +{active.rewardPlanks} Planks
                  {active.rewardTreasure
                    ? ` · ${active.rewardTreasure.name} (${active.rewardTreasure.rarity})`
                    : ''}
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <div className="rounded border border-slate-700/70 bg-slate-950/50 px-3 py-2.5 text-xs text-slate-300">
          No active procedural charter. Select any validated harbor voyage below to set your compass beacon.
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2 border-y border-slate-700/70 py-2.5 text-xs">
        <label className="flex items-center gap-1.5 text-slate-300">
          <span>Category</span>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | VoyageCategoryGroup)}
            data-infinite-filter-category="true"
            className="rounded border border-slate-600 bg-slate-900 px-2 py-1 text-xs text-slate-100"
          >
            {CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-1.5 text-slate-300">
          <span>Difficulty</span>
          <select
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value as 'all' | VoyageDifficulty)}
            data-infinite-filter-difficulty="true"
            className="rounded border border-slate-600 bg-slate-900 px-2 py-1 text-xs text-slate-100"
          >
            {DIFFICULTY_OPTIONS.map((d) => (
              <option key={d} value={d}>
                {d === 'all' ? 'All Difficulties' : d}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-1.5 text-slate-300">
          <span>Region</span>
          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value as 'all' | RegionId)}
            data-infinite-filter-region="true"
            className="rounded border border-slate-600 bg-slate-900 px-2 py-1 text-xs text-slate-100"
          >
            <option value="all">All Unlocked Regions</option>
            {availableRegions.map((reg) => (
              <option key={reg} value={reg}>
                {REGION_LABELS[reg] ?? reg}
              </option>
            ))}
          </select>
        </label>

        <span className="ml-auto font-mono text-[11px] tabular-nums text-slate-400">
          Showing {filteredContracts.length} / {available.length}
        </span>
      </div>

      {/* Available Contracts List */}
      {filteredContracts.length === 0 ? (
        <div className="rounded border border-slate-700/70 bg-slate-950/60 p-4 text-center text-xs text-slate-400">
          No posted contracts match the selected filters. Adjust filters or refresh the harbor board.
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filteredContracts.map((contract: GeneratedVoyageContract) => {
            const expanded = expandedId === contract.id;
            const requiredSteps = contract.objectives.filter((o) => !o.optional);
            const optionalSteps = contract.objectives.filter((o) => o.optional);
            return (
              <article
                key={contract.id}
                data-infinite-contract-card={contract.archetypeId}
                className="flex flex-col justify-between rounded-lg border border-slate-700/80 bg-slate-900/80 p-3.5 transition hover:border-amber-400/45"
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2 text-[11px]">
                    <span className="font-semibold uppercase tracking-wider text-amber-300/90">
                      {MISSION_ARCHETYPES[contract.archetypeId]?.label ?? contract.archetypeId}
                      {contract.isLongExpedition ? ' · Long' : ''}
                    </span>
                    <span className={`font-semibold ${difficultyColor(contract.difficulty)}`}>
                      {contract.difficulty}
                    </span>
                  </div>

                  <h4 className="mt-1 font-serif text-sm font-bold text-slate-100">
                    {contract.title}
                  </h4>

                  <div className="mt-1 flex flex-wrap gap-x-1.5 text-[11px] text-slate-400">
                    <span>
                      {contract.originPortName} → <span className="text-slate-200">{contract.destinationName}</span>
                    </span>
                    <span>·</span>
                    <span>{REGION_LABELS[contract.regionId] ?? contract.regionId}</span>
                    <span>·</span>
                    <span className="tabular-nums">~{contract.estimatedMinutes} min</span>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-slate-300">{contract.summary}</p>

                  {contract.worldStateTrigger && (
                    <div className="mt-1.5 text-[11px] font-medium text-amber-300">
                      {contract.worldStateTrigger}
                    </div>
                  )}

                  <div className="mt-2 space-y-1 border-t border-slate-800 pt-2 text-[11px] text-slate-300">
                    <div>
                      Conditions: <span className="text-slate-100">{contract.environmentalCondition}</span> · Threat:{' '}
                      <span className="text-slate-100">{contract.encounter.label}</span>
                    </div>
                    <div>
                      Stages: <span className="font-mono tabular-nums">{requiredSteps.length}</span> required
                      {optionalSteps.length > 0 ? ` + ${optionalSteps.length} optional` : ''} · Issuer:{' '}
                      {contract.issuerName}
                    </div>
                    <div className="font-mono tabular-nums text-amber-200">
                      {contract.rewardGold} Gold · {contract.rewardXp} XP · +{contract.rewardPlanks} Planks
                      {contract.rewardTreasure
                        ? ` · ${contract.rewardTreasure.name} (${contract.rewardTreasure.rarity})`
                        : ''}
                    </div>
                  </div>

                  {expanded && (
                    <div className="mt-2.5 space-y-1.5 rounded border border-slate-700/70 bg-slate-950/70 p-2.5 text-[11px] text-slate-300">
                      <div>
                        <strong className="text-amber-200">Preparation:</strong> {contract.preparationAdvice}
                      </div>
                      <div>
                        <strong className="text-amber-200">Seed:</strong>{' '}
                        <span className="font-mono tabular-nums">{contract.seed}</span> · Expires Day{' '}
                        <span className="font-mono tabular-nums">{contract.expiresDay}</span>
                      </div>
                      <div>
                        <strong className="text-amber-200">Initial Clue:</strong>{' '}
                        {contract.clues[0]?.text ?? 'Check harbor bearings upon departure.'}
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-2.5">
                  <button
                    type="button"
                    onClick={() => setExpandedId(expanded ? null : contract.id)}
                    className="cursor-pointer text-xs font-medium text-slate-300 underline decoration-slate-600 underline-offset-2 hover:text-amber-200"
                  >
                    {expanded ? 'Hide Details' : 'Inspect Charter'}
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onDecline(contract.id)}
                      className="cursor-pointer rounded border border-slate-600/80 px-2.5 py-1 text-xs text-slate-300 hover:border-slate-400 hover:text-slate-100"
                    >
                      Decline
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(active)}
                      onClick={() => onAccept(contract.id)}
                      data-infinite-accept={contract.id}
                      className={`rounded px-3 py-1 text-xs font-bold transition ${
                        active
                          ? 'cursor-not-allowed border border-slate-700 bg-slate-800 text-slate-500'
                          : 'cursor-pointer border border-amber-300/70 bg-amber-500 text-slate-950 hover:bg-amber-400'
                      }`}
                    >
                      Accept Voyage
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
