import React, { useEffect, useMemo, useState } from 'react';
import { X, ChevronRight, HeartHandshake, Sparkles } from 'lucide-react';
import {
  filterVisibleChoices,
  getDialogueForCharacter,
  getRelationshipTierLabel,
} from '../game/campaign';
import { STORY_CHARACTERS } from '../game/campaignData';
import type {
  CampaignState,
  DialogueChoiceDef,
  DialogueStepDef,
  StoryCharacterId,
} from '../game/campaignTypes';

interface DialogueModalProps {
  characterId: StoryCharacterId;
  campaign: CampaignState;
  onSelectChoice: (choice: DialogueChoiceDef) => void;
  onFinishStep: (step: DialogueStepDef) => void;
  onClose: () => void;
}

export const CharacterCrestSvg: React.FC<{ id: StoryCharacterId; color: string; size?: number }> = ({
  id,
  color,
  size = 56,
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className="shrink-0"
      aria-hidden="true"
    >
      <circle cx="32" cy="32" r="29" fill="#0b1522" stroke={color} strokeWidth="2.4" />
      <circle cx="32" cy="32" r="24" fill="none" stroke={color} strokeOpacity="0.28" strokeWidth="1" strokeDasharray="3 3" />
      {id === 'adrian_vale' && (
        <g stroke={color} fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="32" cy="32" r="13" />
          <path d="M32 13 L35 29 L51 32 L35 35 L32 51 L29 35 L13 32 L29 29 Z" fill={color} fillOpacity="0.22" />
          <circle cx="32" cy="32" r="3" fill={color} />
        </g>
      )}
      {id === 'elara_wren' && (
        <g stroke={color} fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 22 h20 v22 a4 4 0 0 1 -4 4 h-12 a4 4 0 0 1 -4 -4 z" fill={color} fillOpacity="0.16" />
          <path d="M26 16 h12 l-2 6 h-8 z" />
          <circle cx="32" cy="34" r="5" fill={color} fillOpacity="0.45" />
          <path d="M32 25 v3 M32 40 v3 M24 34 h3 M37 34 h3" />
        </g>
      )}
      {id === 'admiral_thorne' && (
        <g stroke={color} fill="none" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="32" cy="18" r="4" />
          <path d="M32 22 v25 M23 27 h18" />
          <path d="M18 37 c2 9 8 12 14 12 s12 -3 14 -12" />
          <path d="M16 39 l2 -3 l3 2 M48 39 l-2 -3 l-3 2" />
        </g>
      )}
      {id === 'morgan_blacktide' && (
        <g stroke={color} fill="none" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 45 L44 19 M45 45 L20 19" />
          <path d="M16 40 l6 6 M48 40 l-6 6" />
          <polygon points="32,14 35,20 32,23 29,20" fill={color} />
        </g>
      )}
      {id === 'veiled_oracle' && (
        <g stroke={color} fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 32 C20 22 44 22 50 32 C44 42 20 42 14 32 Z" fill={color} fillOpacity="0.14" />
          <circle cx="32" cy="32" r="6" fill={color} fillOpacity="0.35" />
          <circle cx="32" cy="32" r="2.5" fill={color} />
          <path d="M32 14 v5 M32 45 v5" />
        </g>
      )}
      {id === 'drowned_king' && (
        <g stroke={color} fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17 42 L20 23 L27 32 L32 18 L37 32 L44 23 L47 42 Z" fill={color} fillOpacity="0.2" />
          <path d="M18 47 Q25 43 32 47 Q39 51 46 47" />
        </g>
      )}
    </svg>
  );
};

export const DialogueModal: React.FC<DialogueModalProps> = ({
  characterId,
  campaign,
  onSelectChoice,
  onFinishStep,
  onClose,
}) => {
  // Capture the dialogue sequence when opened so mid-sequence objective completion doesn't abruptly swap steps
  const [sequence] = useState(() => getDialogueForCharacter(characterId, campaign));
  const [stepIndex, setStepIndex] = useState(0);

  const step = sequence.steps[Math.min(stepIndex, sequence.steps.length - 1)];
  const speaker = STORY_CHARACTERS[step.speakerId] ?? STORY_CHARACTERS[characterId];
  const relationship = campaign.relationships[speaker.id] ?? 0;
  const relTier = getRelationshipTierLabel(relationship);

  const visibleChoices = useMemo(
    () => filterVisibleChoices(step.choices, campaign),
    [step.choices, campaign],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleAdvance = () => {
    onFinishStep(step);
    if (stepIndex + 1 < sequence.steps.length) {
      setStepIndex(stepIndex + 1);
    } else {
      onClose();
    }
  };

  const handleChoice = (choice: DialogueChoiceDef) => {
    onSelectChoice(choice);
    if (typeof choice.nextStepIndex === 'number' && choice.nextStepIndex < sequence.steps.length) {
      setStepIndex(choice.nextStepIndex);
    } else if (stepIndex + 1 < sequence.steps.length) {
      setStepIndex(stepIndex + 1);
    } else {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-[2px] p-5 sm:p-8"
      data-testid="dialogue-modal"
    >
      <div className="w-full max-w-3xl rounded-xl border border-[#d6b26a]/45 bg-[#0c1623]/96 shadow-[0_24px_65px_rgba(0,0,0,0.8)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#d6b26a]/25 bg-gradient-to-r from-[#142336] via-[#111e2f] to-[#0d1724] px-5 py-3.5">
          <div className="flex items-center gap-3.5 min-w-0">
            <CharacterCrestSvg id={speaker.id} color={speaker.accentColor} size={54} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-pirate text-xl sm:text-2xl text-[#f7e7c4] tracking-wide truncate">
                  {speaker.name}
                </h2>
                {step.speakerMood && (
                  <span className="rounded border border-[#d6b26a]/30 bg-[#1a2c42] px-2 py-0.5 text-[11px] uppercase tracking-wider text-[#d9c193]">
                    {step.speakerMood}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#9cb4cb] mt-0.5">
                <span>{speaker.role}</span>
                <span className="text-[#d6b26a]/50">•</span>
                <span className="text-[#c9d9e8]">{speaker.factionLabel}</span>
                <span className="text-[#d6b26a]/50">•</span>
                <span className="inline-flex items-center gap-1 text-[#7de8ce]">
                  <HeartHandshake className="w-3.5 h-3.5" />
                  {relTier} ({relationship >= 0 ? `+${relationship}` : relationship})
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialogue"
            className="rounded-lg border border-[#d6b26a]/30 bg-[#152436] p-2 text-[#d9c49e] hover:bg-[#1f344d] hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-5">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.18em] text-[#c8a35f]">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              {sequence.title}
            </span>
            <span className="text-[#7c95ad]">
              {stepIndex + 1} / {sequence.steps.length}
            </span>
          </div>

          <p className="text-[16px] sm:text-[17px] leading-relaxed text-[#f3ead6] font-normal">
            “{step.text}”
          </p>

          {/* Choices OR Continue */}
          {visibleChoices.length > 0 ? (
            <div className="space-y-2.5 pt-1" data-testid="dialogue-choices">
              {visibleChoices.map((choice, idx) => (
                <button
                  key={choice.id}
                  type="button"
                  data-testid={`dialogue-choice-${choice.id}`}
                  onClick={() => handleChoice(choice)}
                  className="w-full text-left group rounded-lg border border-[#d6b26a]/35 bg-[#122234]/90 hover:bg-[#1c334c] hover:border-[#f0cb7e]/75 px-4 py-3 transition flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-sm sm:text-[15px] font-medium text-[#f8ecd1] group-hover:text-white">
                      <span className="text-[#e3b963] mr-2 font-semibold">{idx + 1}.</span>
                      {choice.label}
                    </div>
                    {choice.sublabel && (
                      <div className="text-xs text-[#88c8be] mt-0.5 pl-5">{choice.sublabel}</div>
                    )}
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#d6b26a] shrink-0 group-hover:translate-x-0.5 transition-transform" />
                </button>
              ))}
            </div>
          ) : (
            <div className="flex justify-end pt-1">
              <button
                type="button"
                data-testid="dialogue-continue-btn"
                onClick={handleAdvance}
                className="inline-flex items-center gap-2 rounded-lg border border-[#e3be72]/60 bg-gradient-to-b from-[#b48332] to-[#875e1d] hover:from-[#c7943d] hover:to-[#996b21] px-5 py-2.5 text-sm font-semibold text-[#fff7e3] shadow-md transition"
              >
                {stepIndex + 1 < sequence.steps.length ? 'Continue' : 'Farewell'}
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
