import React, { useEffect, useState } from 'react';
import {
  getActiveAdventureStage,
  type BossTacticalAction,
} from '../game/adventureDirector';
import type { HudSnapshot } from '../game/types';

export interface AdventureEncounterModalProps {
  hud: HudSnapshot;
  onSubmitPuzzle: (answer: string[]) => { solved: boolean; message: string };
  onResolveDecision: (
    optionId: string,
  ) => { ok: boolean; message: string; adventureCompleted: boolean };
  onStartBoss: () => void;
  onBossAction: (
    action: BossTacticalAction,
  ) => { ok: boolean; victory: boolean; defeated: boolean; log: string };
  onClose: () => void;
}

export const AdventureEncounterModal: React.FC<AdventureEncounterModalProps> = ({
  hud,
  onSubmitPuzzle,
  onResolveDecision,
  onStartBoss,
  onBossAction,
  onClose,
}) => {
  const ctx = getActiveAdventureStage(hud.progression);
  const [selectedSequence, setSelectedSequence] = useState<string[]>([]);
  const [selectedDeduction, setSelectedDeduction] = useState<string>('');
  const [feedback, setFeedback] = useState<{ tone: 'info' | 'ok' | 'err'; text: string } | null>(
    null,
  );
  const [bossLog, setBossLog] = useState<string | null>(null);

  const stageId = ctx?.stage.id ?? '';
  useEffect(() => {
    setSelectedSequence([]);
    setSelectedDeduction('');
    setFeedback(null);
    setBossLog(null);
  }, [stageId]);

  useEffect(() => {
    if (ctx?.stage.actionKind === 'boss_encounter' && ctx.progress.stageSiteReached && !ctx.progress.activeBoss) {
      onStartBoss();
    }
  }, [ctx?.stage.actionKind, ctx?.progress.stageSiteReached, ctx?.progress.activeBoss, onStartBoss]);

  if (!ctx) {
    return null;
  }

  const { def, progress, stage } = ctx;

  const handleToggleSequence = (optId: string) => {
    if (!stage.puzzle) return;
    setSelectedSequence((prev) => {
      if (prev.includes(optId)) {
        return prev.filter((id) => id !== optId);
      }
      if (prev.length >= stage.puzzle!.solution.length) return prev;
      return [...prev, optId];
    });
  };

  const handlePuzzleSubmit = () => {
    if (!stage.puzzle) return;
    const answer =
      stage.puzzle.mode === 'sequence'
        ? selectedSequence
        : selectedDeduction
          ? [selectedDeduction]
          : [];
    if (answer.length === 0) {
      setFeedback({ tone: 'err', text: 'Select your answer from the clues before submitting.' });
      return;
    }
    const res = onSubmitPuzzle(answer);
    setFeedback({ tone: res.solved ? 'ok' : 'err', text: res.message });
    if (res.solved) {
      window.setTimeout(() => onClose(), 1100);
    }
  };

  const handleDecisionPick = (optId: string) => {
    const res = onResolveDecision(optId);
    setFeedback({ tone: res.ok ? 'ok' : 'err', text: res.message });
    if (res.ok) {
      window.setTimeout(() => onClose(), 1100);
    }
  };

  const handleBossMove = (action: BossTacticalAction) => {
    const res = onBossAction(action);
    setBossLog(res.log);
    if (res.victory || res.defeated) {
      setFeedback({ tone: res.victory ? 'ok' : 'err', text: res.log });
    }
  };

  return (
    <div
      data-testid="adventure-encounter-modal"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#060d14]/86 p-4"
    >
      <div className="parchment-panel rounded-lg w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#c89a4d]/35 gap-4">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-[#d9a441] font-semibold">
              {def.title} · Stage {stage.stageNumber} of {def.stages.length} · {stage.destinationLabel}
            </div>
            <h2 className="font-display text-xl font-bold text-[#f7e5be]">{stage.title}</h2>
            <p className="text-xs text-[#cbbca1]">{stage.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer shrink-0"
          >
            Close
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          {/* PUZZLE ENCOUNTER */}
          {stage.actionKind === 'puzzle' && stage.puzzle && (
            <div className="space-y-4">
              <div className="bg-[#1c1510] border border-[#c89a4d]/30 rounded p-4 space-y-2">
                <div className="text-[11px] uppercase tracking-wider text-[#d9a441] font-semibold">
                  {stage.puzzle.type} Puzzle · {stage.puzzle.title}
                </div>
                <p className="text-sm text-[#f7e5be] leading-relaxed">{stage.puzzle.prompt}</p>
                <div className="pt-2 border-t border-[#c89a4d]/20 space-y-1">
                  <div className="text-[11px] uppercase tracking-wider text-[#bcae94] font-semibold">
                    Discovered Clues
                  </div>
                  <ul className="list-disc list-inside space-y-1 text-xs text-[#d6c8af]">
                    {stage.puzzle.clues.map((clue, i) => (
                      <li key={i}>{clue}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {stage.puzzle.mode === 'sequence' && (
                <div className="bg-[#18120d] border border-[#c89a4d]/25 rounded p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="text-[#d9a441] font-semibold">Selected Order:</span>{' '}
                    {selectedSequence.length === 0 ? (
                      <span className="text-[#9e917c]">
                        Choose {stage.puzzle.solution.length} symbols in exact order
                      </span>
                    ) : (
                      <span className="text-[#faf0d7] font-semibold">
                        {selectedSequence
                          .map((id) => stage.puzzle!.options.find((o) => o.id === id)?.label ?? id)
                          .join('  →  ')}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedSequence([])}
                    className="px-2.5 py-1 bg-[#251d15] hover:bg-[#35281c] border border-[#c89a4d]/35 rounded text-[11px] text-[#d6c8af] cursor-pointer"
                  >
                    Clear Order
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {stage.puzzle.options.map((opt) => {
                  const seqIdx = selectedSequence.indexOf(opt.id);
                  const isPicked =
                    stage.puzzle!.mode === 'sequence'
                      ? seqIdx !== -1
                      : selectedDeduction === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-puzzle-option={opt.id}
                      onClick={() =>
                        stage.puzzle!.mode === 'sequence'
                          ? handleToggleSequence(opt.id)
                          : setSelectedDeduction(opt.id)
                      }
                      className={`text-left rounded p-3.5 border transition-colors cursor-pointer ${
                        isPicked
                          ? 'bg-[#2e2316] border-[#e2b45c]'
                          : 'bg-[#1b1510] border-[#c89a4d]/30 hover:bg-[#251d15]'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[#faf0d7]">
                          {opt.label}
                        </span>
                        {isPicked && (
                          <span className="font-mono-num text-xs font-bold text-[#ffd86b]">
                            {stage.puzzle!.mode === 'sequence' ? `#${seqIdx + 1}` : 'Selected'}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#cbbca1] mt-1">{opt.detail}</p>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  data-puzzle-submit="true"
                  onClick={handlePuzzleSubmit}
                  className="px-5 py-2 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-bold text-xs rounded cursor-pointer"
                >
                  Confirm Solution
                </button>
              </div>
            </div>
          )}

          {/* BRANCHING DECISION ENCOUNTER */}
          {stage.actionKind === 'decision' && stage.decision && (
            <div className="space-y-4">
              <div className="bg-[#1c1510] border border-[#c89a4d]/30 rounded p-4 space-y-1.5">
                <div className="text-[11px] uppercase tracking-wider text-[#d9a441] font-semibold">
                  {stage.decision.speaker} · {stage.decision.title}
                </div>
                <p className="text-sm text-[#f7e5be] leading-relaxed">{stage.decision.prompt}</p>
              </div>

              <div className="space-y-2.5">
                {stage.decision.options.map((opt) => {
                  const repSummary = Object.entries(opt.factionRepChanges)
                    .map(([f, d]) => `${f.replace(/_/g, ' ')} ${(d ?? 0) > 0 ? `+${d}` : d}`)
                    .join(' · ');
                  return (
                    <div
                      key={opt.id}
                      className="bg-[#1a140f] border border-[#c89a4d]/30 rounded p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <span className="font-display text-sm font-bold text-[#faf0d7]">
                            {opt.label}
                          </span>
                          <span className="text-[11px] text-[#d9a441]">{opt.tagline}</span>
                        </div>
                        <p className="text-xs text-[#d6c8af] leading-relaxed">{opt.description}</p>
                        <div className="text-[11px] text-[#e5bb68]">
                          Consequence: {opt.consequenceSummary}
                          {repSummary ? ` · Reputation: ${repSummary}` : ''}
                          {opt.bonusGold > 0 ? ` · +${opt.bonusGold}g` : ''}
                          {opt.bonusXp > 0 ? ` · +${opt.bonusXp} XP` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        data-decision-option={opt.id}
                        onClick={() => handleDecisionPick(opt.id)}
                        className="px-4 py-2 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-bold text-xs rounded cursor-pointer shrink-0"
                      >
                        Choose Path
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3-PHASE TACTICAL BOSS ENCOUNTER */}
          {stage.actionKind === 'boss_encounter' && stage.boss && (
            <div className="space-y-4">
              {(() => {
                const b = progress.activeBoss;
                const bossDef = stage.boss!;
                if (!b) {
                  return (
                    <div className="bg-[#1c1510] border border-[#c89a4d]/30 rounded p-5 text-center space-y-3">
                      <div className="font-display text-lg font-bold text-[#f7e5be]">
                        {bossDef.name} — {bossDef.title}
                      </div>
                      <p className="text-xs text-[#cbbca1]">{bossDef.summary}</p>
                      <button
                        type="button"
                        onClick={onStartBoss}
                        className="px-5 py-2 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-bold text-xs rounded cursor-pointer"
                      >
                        Engage {bossDef.name}
                      </button>
                    </div>
                  );
                }
                const phaseSpec = bossDef.phases[b.phase - 1];
                const bossPct = Math.max(0, Math.min(100, Math.round((b.hp / b.maxHp) * 100)));
                const playerPct = Math.max(
                  0,
                  Math.min(100, Math.round((b.playerVitality / b.maxPlayerVitality) * 100)),
                );

                return (
                  <>
                    {/* Boss Status & Health */}
                    <div className="bg-[#1b1410] border border-[#c89a4d]/35 rounded p-4 space-y-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div>
                          <div className="text-[11px] uppercase tracking-widest text-[#e58c73] font-semibold">
                            Phase {b.phase} of 3 · {phaseSpec.name}
                            {b.shielded ? ' · Barrier Active' : ''}
                            {b.vulnerable ? ' · Core Exposed' : ''}
                          </div>
                          <h3 className="font-display text-lg font-bold text-[#faf0d7]">
                            {bossDef.name}{' '}
                            <span className="text-xs font-normal text-[#cbbca1]">
                              — {bossDef.title}
                            </span>
                          </h3>
                        </div>
                        <span className="font-mono-num text-sm font-bold text-[#f29d93]">
                          {b.hp} / {b.maxHp} HP ({bossPct}%)
                        </span>
                      </div>

                      <div className="w-full h-2.5 bg-[#0e0a07] rounded overflow-hidden border border-[#c89a4d]/25">
                        <div
                          className="h-full bg-[#c94a38] transition-all duration-300"
                          style={{ width: `${bossPct}%` }}
                        />
                      </div>

                      {/* Telegraphed Attack & Counter Hint */}
                      <div className="bg-[#281913] border border-[#d66d57]/45 rounded p-3 space-y-1 text-xs">
                        <div className="font-semibold text-[#ffd1c4]">
                          Telegraphed Attack ({phaseSpec.attackName}): {phaseSpec.telegraphText}
                        </div>
                        <div className="text-[#e5bb68]">
                          Tactical Counter: {phaseSpec.vulnerabilityHint}
                        </div>
                      </div>

                      {/* Captain Vitality */}
                      <div className="space-y-1 pt-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[#cbbca1] font-semibold">
                            Captain &amp; Vessel Vitality (Turn {b.turnNumber})
                          </span>
                          <span className="font-mono-num font-bold text-[#8be3b1]">
                            {b.playerVitality} / {b.maxPlayerVitality}
                          </span>
                        </div>
                        <div className="w-full h-2 bg-[#0e0a07] rounded overflow-hidden border border-[#c89a4d]/25">
                          <div
                            className="h-full bg-[#4ca375] transition-all duration-300"
                            style={{ width: `${playerPct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Combat Log */}
                    <div className="bg-[#15100c] border border-[#c89a4d]/25 rounded p-3 text-xs text-[#e2d4bc]">
                      {bossLog ?? b.lastActionLog}
                    </div>

                    {/* Tactical Actions */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      <button
                        type="button"
                        data-boss-action="strike"
                        onClick={() => handleBossMove('strike')}
                        className="p-3 bg-[#241c14] hover:bg-[#33271c] border border-[#c89a4d]/40 rounded text-left cursor-pointer"
                      >
                        <div className="text-xs font-bold text-[#faf0d7]">Cutlass Strike</div>
                        <div className="text-[11px] text-[#bcae94]">Steady direct assault</div>
                      </button>
                      <button
                        type="button"
                        data-boss-action="cannon_volley"
                        onClick={() => handleBossMove('cannon_volley')}
                        className="p-3 bg-[#241c14] hover:bg-[#33271c] border border-[#c89a4d]/40 rounded text-left cursor-pointer"
                      >
                        <div className="text-xs font-bold text-[#faf0d7]">Cannon Volley</div>
                        <div className="text-[11px] text-[#bcae94]">
                          Heavy broadside ({hud.progression.cannonballs} shot)
                        </div>
                      </button>
                      <button
                        type="button"
                        data-boss-action="evade"
                        onClick={() => handleBossMove('evade')}
                        className="p-3 bg-[#1b2429] hover:bg-[#24323a] border border-[#6ca8c4]/45 rounded text-left cursor-pointer"
                      >
                        <div className="text-xs font-bold text-[#bfe9ff]">Evade &amp; Counter</div>
                        <div className="text-[11px] text-[#9ec2d4]">Dodge telegraphed surge</div>
                      </button>
                      <button
                        type="button"
                        data-boss-action="disrupt_seal"
                        onClick={() => handleBossMove('disrupt_seal')}
                        className="p-3 bg-[#261d2b] hover:bg-[#35283d] border border-[#b28cd6]/45 rounded text-left cursor-pointer"
                      >
                        <div className="text-xs font-bold text-[#e6d1ff]">Disrupt Seal</div>
                        <div className="text-[11px] text-[#bda6d4]">Shatter protective shields</div>
                      </button>
                      <button
                        type="button"
                        data-boss-action="exploit_vulnerability"
                        onClick={() => handleBossMove('exploit_vulnerability')}
                        className="p-3 bg-[#2e2214] hover:bg-[#3f2e1a] border border-[#e2b45c]/60 rounded text-left cursor-pointer"
                      >
                        <div className="text-xs font-bold text-[#ffd86b]">Exploit Vulnerability</div>
                        <div className="text-[11px] text-[#d9bc7a]">Strike exposed Phase III core</div>
                      </button>
                      <button
                        type="button"
                        data-boss-action="use_provision"
                        disabled={hud.progression.provisions <= 0}
                        onClick={() => handleBossMove('use_provision')}
                        className={`p-3 rounded text-left border ${
                          hud.progression.provisions > 0
                            ? 'bg-[#1a261e] hover:bg-[#24362a] border-[#52a67a]/50 cursor-pointer'
                            : 'bg-[#181410] border-[#c89a4d]/20 opacity-50 cursor-not-allowed'
                        }`}
                      >
                        <div className="text-xs font-bold text-[#8be3b1]">
                          Drink Grog ({hud.progression.provisions})
                        </div>
                        <div className="text-[11px] text-[#a5ccb4]">Restore +42 Vitality</div>
                      </button>
                    </div>
                  </>
                );
              })()}
            </div>
          )}

          {feedback && (
            <div
              className={`rounded p-3 border text-xs font-semibold ${
                feedback.tone === 'ok'
                  ? 'bg-[#17261e] border-[#52a67a]/55 text-[#98ebb9]'
                  : feedback.tone === 'err'
                    ? 'bg-[#2a1715] border-[#c95c4f]/55 text-[#f7bdb6]'
                    : 'bg-[#1e1812] border-[#c89a4d]/35 text-[#f3e5c7]'
              }`}
            >
              {feedback.text}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
