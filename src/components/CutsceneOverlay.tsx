import React from 'react';
import { FastForward } from 'lucide-react';
import type { ActiveCutsceneHud } from '../game/campaignTypes';

interface CutsceneOverlayProps {
  cutscene: ActiveCutsceneHud;
  onSkip: () => void;
}

export const CutsceneOverlay: React.FC<CutsceneOverlayProps> = ({ cutscene, onSkip }) => {
  return (
    <div
      className="fixed inset-0 z-40 pointer-events-none flex flex-col justify-between"
      data-testid="cutscene-overlay"
    >
      {/* Top Cinematic Letterbox */}
      <div className="bg-gradient-to-b from-black/92 via-black/75 to-transparent px-6 pt-5 pb-8 flex items-start justify-between">
        <div>
          <div className="text-[11px] uppercase tracking-[0.26em] text-[#e3be72]">
            {cutscene.subtitle}
          </div>
          <h2 className="font-pirate text-2xl sm:text-3xl text-[#faf0d7] tracking-wide mt-0.5 drop-shadow">
            {cutscene.title}
          </h2>
        </div>

        <button
          type="button"
          data-testid="cutscene-skip-btn"
          onClick={onSkip}
          className="pointer-events-auto inline-flex items-center gap-2 rounded-lg border border-[#e3be72]/55 bg-[#0e1a29]/90 hover:bg-[#1a2e47] px-3.5 py-2 text-xs font-semibold text-[#f8e9c8] shadow-lg transition"
        >
          <FastForward className="w-3.5 h-3.5 text-[#e3be72]" />
          Skip Scene [Space / Esc]
        </button>
      </div>

      {/* Bottom Cinematic Letterbox + Atmospheric Caption + Progress */}
      <div className="bg-gradient-to-t from-black/95 via-black/80 to-transparent px-6 pt-10 pb-6">
        <div className="max-w-3xl mx-auto text-center space-y-3">
          <p className="text-sm sm:text-base italic text-[#f1e5c8] drop-shadow">
            {cutscene.caption}
          </p>
          <div className="h-1 w-full max-w-md mx-auto rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#d4a44a] to-[#5ef2c6] transition-all duration-100"
              style={{ width: `${Math.round(cutscene.progress * 100)}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
