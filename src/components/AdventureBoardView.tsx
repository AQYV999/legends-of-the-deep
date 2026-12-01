import React, { useMemo, useState } from 'react';
import { GRAND_ADVENTURES, GRAND_ADVENTURE_ORDER } from '../game/adventureDefinitions';
import {
  evaluateAdventurePreparation,
  pickAdventureVariation,
} from '../game/adventureDirector';
import type { GrandAdventureId } from '../game/adventureTypes';
import type { HudSnapshot } from '../game/types';

export interface AdventureBoardProps {
  hud: HudSnapshot;
  onAcceptAdventure: (id: GrandAdventureId) => void;
  onLaunchAdventure: (id: GrandAdventureId) => void;
  onPauseAdventure: () => void;
  onResumeAdventure: (id: GrandAdventureId) => void;
  onAbandonAdventure: (id: GrandAdventureId) => void;
  onOpenEncounter: () => void;
}

const STATUS_LABELS: Record<string, string> = {
  available: 'Available',
  accepted: 'Accepted',
  preparation: 'In Preparation',
  in_progress: 'Underway',
  stage_completed: 'Stage Cleared',
  final_encounter: 'Final Encounter',
  completed: 'Completed',
  failed: 'Retreated — Ready to Retry',
  abandoned: 'Suspended',
};

export const AdventureBoardView: React.FC<AdventureBoardProps> = ({
  hud,
  onAcceptAdventure,
  onLaunchAdventure,
  onPauseAdventure,
  onResumeAdventure,
  onAbandonAdventure,
  onOpenEncounter,
}) => {
  const advState = hud.progression.adventures;
  const defaultSelected: GrandAdventureId =
    advState.activeAdventureId ?? advState.pausedAdventureId ?? 'crown_of_tides';
  const [selectedId, setSelectedId] = useState<GrandAdventureId>(defaultSelected);

  const def = GRAND_ADVENTURES[selectedId];
  const prog = advState.adventures[selectedId];
  const isActive = advState.activeAdventureId === selectedId;
  const isPaused = advState.pausedAdventureId === selectedId;

  const prepReport = useMemo(
    () => evaluateAdventurePreparation(hud.progression, selectedId),
    [hud.progression, selectedId],
  );
  const variation = useMemo(
    () =>
      def.variations.find((v) => v.id === prog.variationId) ??
      pickAdventureVariation(selectedId, prog.seed),
    [def.variations, prog.variationId, prog.seed, selectedId],
  );

  const currentStage = def.stages[prog.currentStageIndex];
  const canOpenEncounterNow =
    isActive && hud.adventureSummary.canInteractStageEncounter;

  return (
    <div data-testid="grand-adventure-board" className="p-6 overflow-y-auto space-y-5">
      {/* Adventure Selection Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {GRAND_ADVENTURE_ORDER.map((id) => {
          const itemDef = GRAND_ADVENTURES[id];
          const itemProg = advState.adventures[id];
          const selected = id === selectedId;
          const itemActive = advState.activeAdventureId === id;
          const itemDone = itemProg.status === 'completed';

          return (
            <button
              key={id}
              type="button"
              data-adventure-card={id}
              onClick={() => setSelectedId(id)}
              className={`text-left rounded p-3.5 border transition-colors cursor-pointer ${
                selected
                  ? 'bg-[#2a2015] border-[#e2b45c]'
                  : itemDone
                    ? 'bg-[#17231d] border-[#4ca375]/45 hover:bg-[#1d2c24]'
                    : 'bg-[#1a140f] border-[#c89a4d]/30 hover:bg-[#241b13]'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[10px] uppercase tracking-widest text-[#d9a441] font-semibold">
                  {itemDef.code} · {itemDef.difficulty}
                </span>
                <span
                  className={`text-[11px] font-semibold ${
                    itemDone
                      ? 'text-[#8be3b1]'
                      : itemActive
                        ? 'text-[#ffd86b]'
                        : 'text-[#bcae94]'
                  }`}
                >
                  {itemActive ? 'Active' : STATUS_LABELS[itemProg.status] ?? itemProg.status}
                </span>
              </div>
              <div className="font-display text-sm font-bold text-[#faf0d7] mt-1">
                {itemDef.title}
              </div>
              <div className="text-[11px] text-[#c4b49a] mt-0.5 line-clamp-2">
                {itemDef.subtitle}
              </div>
              <div className="text-[11px] text-[#e5bb68] mt-2 font-mono-num">
                {itemProg.completedStageIds.length}/{itemDef.stages.length} Stages ·{' '}
                {itemDef.rewards.baseGold}g Base
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Grand Adventure Dossier */}
      <div className="bg-[#18120d] border border-[#c89a4d]/35 rounded p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#c89a4d]/25 pb-4">
          <div className="space-y-1 max-w-2xl">
            <div className="text-[11px] uppercase tracking-widest text-[#d9a441] font-semibold">
              {def.code} · {def.difficulty} · {def.stages.length} Stages · Start: {def.startingLocationLabel}
            </div>
            <h3 className="font-display text-xl font-bold text-[#f7e5be]">{def.title}</h3>
            <p className="text-xs text-[#e2d4bc] leading-relaxed">{def.premise}</p>
            <p className="text-xs text-[#bcae94] leading-relaxed">{def.storyBackground}</p>
          </div>

          <div className="text-right space-y-1 shrink-0">
            <div className="text-[11px] uppercase tracking-wider text-[#bcae94]">Status</div>
            <div
              data-testid="adventure-selected-status"
              className={`text-sm font-bold ${
                prog.status === 'completed'
                  ? 'text-[#8be3b1]'
                  : isActive
                    ? 'text-[#ffd86b]'
                    : 'text-[#f3e5c7]'
              }`}
            >
              {STATUS_LABELS[prog.status] ?? prog.status}
            </div>
            <div className="text-[11px] text-[#cbbca1] font-mono-num">
              {prog.completedStageIds.length}/{def.stages.length} Stages Cleared
            </div>
          </div>
        </div>

        {/* Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#201811] border border-[#c89a4d]/25 rounded p-3.5">
          <div className="text-xs text-[#d6c8af] space-y-0.5">
            <div>
              <span className="text-[#d9a441] font-semibold">Expected Danger:</span>{' '}
              {def.expectedDanger}
            </div>
            <div>
              <span className="text-[#d9a441] font-semibold">Legendary Rewards:</span>{' '}
              <span className="font-mono-num text-[#ffd86b]">
                {def.rewards.baseGold}g · {def.rewards.baseXp} XP
              </span>{' '}
              · {def.rewards.rareCollectibleName} · Title: {def.rewards.legendaryTitle}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {(prog.status === 'available' || prog.status === 'abandoned') && (
              <button
                type="button"
                data-adventure-action="accept"
                disabled={!prepReport.canLaunch}
                onClick={() => onAcceptAdventure(selectedId)}
                className={`px-4 py-2 rounded text-xs font-bold cursor-pointer ${
                  prepReport.canLaunch
                    ? 'bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08]'
                    : 'bg-[#2a221a] text-[#8d7f6a] border border-[#c89a4d]/25 cursor-not-allowed'
                }`}
              >
                Accept Grand Adventure
              </button>
            )}

            {prog.status === 'preparation' && (
              <button
                type="button"
                data-adventure-action="launch"
                disabled={!prepReport.canLaunch}
                onClick={() => onLaunchAdventure(selectedId)}
                className={`px-4 py-2 rounded text-xs font-bold cursor-pointer ${
                  prepReport.canLaunch
                    ? 'bg-[#3b8a5c] hover:bg-[#49a36f] text-[#f8f5ec]'
                    : 'bg-[#2a221a] text-[#8d7f6a] border border-[#c89a4d]/25 cursor-not-allowed'
                }`}
              >
                Launch Expedition
              </button>
            )}

            {canOpenEncounterNow && currentStage && (
              <button
                type="button"
                data-adventure-action="open-encounter"
                onClick={onOpenEncounter}
                className="px-4 py-2 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] rounded text-xs font-bold cursor-pointer"
              >
                Open Stage Encounter: {currentStage.title}
              </button>
            )}

            {isActive &&
              (prog.status === 'in_progress' ||
                prog.status === 'final_encounter' ||
                prog.status === 'preparation') && (
                <button
                  type="button"
                  data-adventure-action="pause"
                  onClick={onPauseAdventure}
                  className="px-3 py-2 bg-[#251d15] hover:bg-[#35281c] border border-[#c89a4d]/40 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer"
                >
                  Pause
                </button>
              )}

            {!isActive &&
              (isPaused ||
                prog.status === 'in_progress' ||
                prog.status === 'final_encounter' ||
                prog.status === 'failed') && (
                <button
                  type="button"
                  data-adventure-action="resume"
                  onClick={() => onResumeAdventure(selectedId)}
                  className="px-4 py-2 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] rounded text-xs font-bold cursor-pointer"
                >
                  {prog.status === 'failed' ? 'Retry Stage' : 'Resume Adventure'}
                </button>
              )}

            {prog.status !== 'available' &&
              prog.status !== 'abandoned' &&
              prog.status !== 'completed' && (
                <button
                  type="button"
                  data-adventure-action="abandon"
                  onClick={() => onAbandonAdventure(selectedId)}
                  className="px-3 py-2 bg-[#2a1715] hover:bg-[#3d211d] border border-[#a84e43]/50 rounded text-xs font-semibold text-[#f2b5ae] cursor-pointer"
                >
                  Abandon
                </button>
              )}
          </div>
        </div>

        {/* Expedition Preparation & Seeded Conditions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-[#1d1610] border border-[#c89a4d]/25 rounded p-4 space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <h4 className="font-display text-sm font-bold text-[#f7e5be]">
                Expedition Preparation
              </h4>
              <span className="text-[11px] font-mono-num text-[#cbbca1]">
                Mandatory {prepReport.mandatoryMetCount}/{prepReport.mandatoryTotalCount} ·
                Recommended {prepReport.recommendedMetCount}/{prepReport.recommendedTotalCount}
              </span>
            </div>
            <div className="divide-y divide-[#c89a4d]/15">
              {prepReport.checks.map((item) => (
                <div
                  key={item.check.id}
                  className="py-2 flex items-start justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="text-[#f3e5c7] font-semibold">
                      {item.check.label}{' '}
                      <span className="text-[10px] font-normal text-[#bcae94]">
                        · {item.check.mandatory ? 'Mandatory' : 'Recommended'}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#a99a82]">{item.check.hint}</div>
                  </div>
                  <div
                    className={`shrink-0 font-mono-num text-[11px] font-semibold text-right ${
                      item.met
                        ? 'text-[#8be3b1]'
                        : item.check.mandatory
                          ? 'text-[#f29d93]'
                          : 'text-[#e5bb68]'
                    }`}
                  >
                    {item.met ? 'Ready' : item.check.mandatory ? 'Missing' : 'Optional'}
                    <div className="text-[10px] font-normal text-[#cbbca1]">
                      {item.currentLabel}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#1d1610] border border-[#c89a4d]/25 rounded p-4 space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <h4 className="font-display text-sm font-bold text-[#f7e5be]">
                Voyage Conditions &amp; Intelligence
              </h4>
              <span className="text-[11px] font-mono-num text-[#bcae94]">
                Chart Seed #{prog.seed}
              </span>
            </div>
            <div className="text-xs space-y-2 text-[#d6c8af]">
              <div>
                <span className="text-[#d9a441] font-semibold">Active Sea Pattern:</span>{' '}
                {variation.label} — {variation.weatherNote}
              </div>
              <div>
                <span className="text-[#d9a441] font-semibold">Harbor Rumor:</span>{' '}
                {variation.clueVariant}
              </div>
              <div>
                <span className="text-[#d9a441] font-semibold">Enemy Patrol Intel:</span>{' '}
                {variation.enemyCompositionNote}
              </div>
              <div className="pt-1 border-t border-[#c89a4d]/15">
                <span className="text-[#8be3b1] font-semibold">Optional Discovery Bonus:</span>{' '}
                {variation.optionalDiscoveryTitle} (+{variation.optionalDiscoveryBonusGold}g) —{' '}
                <span className="text-[#cbbca1]">
                  {prog.optionalDiscoveryClaimed
                    ? 'Recovered!'
                    : 'Salvage a wreck, relic, or buried chest during this expedition.'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Multi-Stage Progression Timeline */}
        <div className="space-y-2">
          <div className="flex items-baseline justify-between">
            <h4 className="font-display text-sm font-bold text-[#f7e5be]">
              Expedition Stages ({prog.completedStageIds.length}/{def.stages.length})
            </h4>
            {isActive && hud.adventureSummary.distanceToTarget !== null && (
              <span className="text-xs font-mono-num text-[#ffd86b]">
                Compass Bearing Locked · {hud.adventureSummary.distanceToTarget}m to Objective
              </span>
            )}
          </div>

          <div className="space-y-2">
            {def.stages.map((stage, idx) => {
              const done = prog.completedStageIds.includes(stage.id);
              const isCurrent =
                prog.status !== 'completed' &&
                prog.status !== 'available' &&
                prog.status !== 'abandoned' &&
                idx === prog.currentStageIndex;
              const lockedFuture =
                !done &&
                !isCurrent &&
                (prog.status === 'available' ||
                  prog.status === 'abandoned' ||
                  idx > prog.currentStageIndex);

              return (
                <div
                  key={stage.id}
                  className={`rounded p-3 border text-xs ${
                    done
                      ? 'bg-[#16221b] border-[#4ca375]/45'
                      : isCurrent
                        ? 'bg-[#292014] border-[#e2b45c]'
                        : 'bg-[#16110c] border-[#c89a4d]/20 opacity-80'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <div className="font-semibold text-[#faf0d7]">
                      Stage {stage.stageNumber}: {stage.title}{' '}
                      <span className="text-[11px] font-normal text-[#d9a441]">
                        · {stage.subtitle}
                      </span>
                    </div>
                    <span
                      className={`text-[11px] font-semibold shrink-0 ${
                        done
                          ? 'text-[#8be3b1]'
                          : isCurrent
                            ? 'text-[#ffd86b]'
                            : 'text-[#8f826d]'
                      }`}
                    >
                      {done ? 'Completed' : isCurrent ? 'Current Objective' : 'Locked'}
                    </span>
                  </div>
                  <p className="text-[#cbbca1] mt-1 leading-relaxed">
                    {lockedFuture
                      ? `Destination: ${stage.destinationLabel} — Unlocks upon clearing Stage ${stage.stageNumber - 1}.`
                      : stage.objectiveText}
                  </p>
                  {isCurrent && (
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#e5bb68]">
                      <span>
                        Destination: {stage.destinationLabel}
                        {stage.requiresUnderwaterDepth
                          ? ` · Dive Depth ${Math.abs(stage.requiresUnderwaterDepth)}m+`
                          : ''}
                        {stage.requiredCount && stage.requiredCount > 1
                          ? ` · Progress ${prog.stageObjectiveProgress}/${stage.requiredCount}`
                          : ''}
                      </span>
                      {canOpenEncounterNow && (
                        <button
                          type="button"
                          onClick={onOpenEncounter}
                          className="px-2.5 py-1 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] rounded font-bold cursor-pointer"
                        >
                          Engage Now
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
