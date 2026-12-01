import React, { useEffect } from 'react';
import { formatVersionBadge, GAME_VERSION_INFO } from '../game/version';

interface TitleScreenProps {
  hasSave: boolean;
  hasUnreadNotes?: boolean;
  onStart: () => void;
  onOpenMultiplayer: () => void;
  onOpenCommunity?: () => void;
  onOpenSettings: () => void;
  onOpenCredits: () => void;
  onOpenUpdateNotes?: () => void;
  onOpenWelcome?: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSave,
  hasUnreadNotes = false,
  onStart,
  onOpenMultiplayer,
  onOpenCommunity,
  onOpenSettings,
  onOpenCredits,
  onOpenUpdateNotes,
  onOpenWelcome,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStart]);

  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none"
      style={{
        background:
          'linear-gradient(102deg, rgba(6, 14, 24, 0.82) 0%, rgba(8, 18, 29, 0.46) 36%, rgba(6, 14, 22, 0.02) 70%)',
      }}
    >
      {/* Upper negative-space title & crest lockup (left-third composition leaving live 3D ship & bay open on right) */}
      <div className="flex-1 flex items-center px-8 sm:px-14 lg:px-20">
        <div className="max-w-2xl pointer-events-auto">
          {/* Bespoke inline SVG Nautical Crest & Title Lockup */}
          <svg
            viewBox="0 0 560 176"
            className="w-full max-w-[530px] h-auto mb-3 overflow-visible"
            role="img"
            aria-label="Legends of the Deep"
          >
            <defs>
              <linearGradient id="goldLeaf" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#fff4c4" />
                <stop offset="48%" stopColor="#e2ad46" />
                <stop offset="100%" stopColor="#8d5a1a" />
              </linearGradient>
              <linearGradient id="crestRing" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fae096" />
                <stop offset="50%" stopColor="#c88d32" />
                <stop offset="100%" stopColor="#7a4e16" />
              </linearGradient>
            </defs>

            {/* Decorative Compass, Crossed Cutlasses & Anchor Crest */}
            <g transform="translate(50, 82)">
              {/* Crossed Cutlass Blades behind compass */}
              <path d="M-34,-34 L34,34" stroke="#b9c6d1" strokeWidth="3.2" strokeLinecap="round" opacity="0.72" />
              <path d="M34,-34 L-34,34" stroke="#b9c6d1" strokeWidth="3.2" strokeLinecap="round" opacity="0.72" />
              <circle cx="0" cy="0" r="41" fill="#0d1824" stroke="url(#crestRing)" strokeWidth="2.8" />
              <circle cx="0" cy="0" r="34" fill="none" stroke="rgba(232,188,104,0.45)" strokeWidth="1" strokeDasharray="3 3" />
              {/* Compass Rose Points */}
              <polygon points="0,-35 6,-7 0,0 -6,-7" fill="#fae096" />
              <polygon points="0,35 6,7 0,0 -6,7" fill="#9e6c24" />
              <polygon points="35,0 7,6 0,0 7,-6" fill="#dca442" />
              <polygon points="-35,0 -7,6 0,0 -7,-6" fill="#dca442" />
              {/* Anchor centerpiece */}
              <path
                d="M0,-13 L0,15 M-10,-5 L10,-5 M-15,7 C-12,17 12,17 15,7"
                stroke="#fff4c8"
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="0" cy="-15" r="3.2" fill="#fff4c8" />
            </g>

            {/* Primary Title Display Typography */}
            <text
              x="110"
              y="74"
              fontFamily="Cinzel, Georgia, serif"
              fontSize="46"
              fontWeight="800"
              letterSpacing="3.5"
              fill="url(#goldLeaf)"
              stroke="#081019"
              strokeWidth="4.5"
              paintOrder="stroke fill"
            >
              LEGENDS
            </text>
            <text
              x="112"
              y="115"
              fontFamily="Cinzel, Georgia, serif"
              fontSize="28"
              fontWeight="700"
              letterSpacing="7"
              fill="#f6ebd3"
              stroke="#081019"
              strokeWidth="3.8"
              paintOrder="stroke fill"
            >
              OF THE DEEP
            </text>

            {/* Brass Divider & Compass Spear */}
            <line x1="112" y1="133" x2="494" y2="133" stroke="#d49e47" strokeWidth="1.6" strokeOpacity="0.72" />
            <polygon points="502,133 492,128 492,138" fill="#e8b85a" />
            <circle cx="112" cy="133" r="2.8" fill="#e8b85a" />
          </svg>

          <p className="text-[#eee0c4] text-base sm:text-lg tracking-wide mb-8 hud-text-shadow max-w-md leading-relaxed">
            The ocean is endless. Your legend is yours to write.
          </p>

          {/* Menu Actions */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="gold-cta active:scale-[0.98] px-6 py-3.5 text-[#140d06] font-display font-bold text-base tracking-wider rounded transition-transform duration-150 cursor-pointer whitespace-nowrap"
            >
              {hasSave ? 'Continue Voyage' : 'Play Solo'}
            </button>

            <button
              type="button"
              data-testid="open-multiplayer-btn"
              onClick={onOpenMultiplayer}
              className="brass-frame hover:bg-[#1a3340] border-[#5eead4]/55 px-4 py-3.5 text-[#a7f3d0] font-display font-bold text-sm tracking-wide rounded transition-colors duration-150 cursor-pointer whitespace-nowrap"
            >
              Shared Ocean
            </button>

            {onOpenCommunity && (
              <button
                type="button"
                data-testid="open-community-btn"
                onClick={onOpenCommunity}
                className="brass-frame hover:bg-[#2a2214] border-[#f5c542]/60 px-4 py-3.5 text-[#ffe394] font-display font-bold text-sm tracking-wide rounded transition-colors duration-150 cursor-pointer whitespace-nowrap"
              >
                Community
              </button>
            )}

            <button
              type="button"
              onClick={onOpenSettings}
              className="brass-frame hover:bg-[#1a2c3e] px-3.5 py-3.5 text-[#f3e5c8] font-medium text-sm tracking-wide rounded transition-colors duration-150 cursor-pointer whitespace-nowrap"
            >
              Settings
            </button>

            <button
              type="button"
              onClick={onOpenCredits}
              className="brass-frame hover:bg-[#1a2c3e] px-3.5 py-3.5 text-[#f3e5c8] font-medium text-sm tracking-wide rounded transition-colors duration-150 cursor-pointer whitespace-nowrap"
            >
              Credits
            </button>
          </div>
        </div>
      </div>

      {/* Bottom safe margin: control-hint line + subtle version / release stage / update notes link */}
      <div className="px-8 sm:px-14 lg:px-20 pb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs sm:text-sm text-[#e2d4ba]/90 hud-text-shadow tracking-wide">
          WASD Move · Mouse Look · Space Jump / Anchor · E Interact · Click Attack · M Map · 8 Community · 9 Veil · ? Handbook · Esc Pause
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          {onOpenWelcome && (
            <button
              type="button"
              data-testid="title-welcome-btn"
              onClick={onOpenWelcome}
              className="brass-frame hover:bg-[#1a2c3e] rounded px-3 py-1.5 text-[11px] font-semibold text-[#e8dac0] cursor-pointer"
            >
              Welcome Guide
            </button>
          )}
          {onOpenUpdateNotes && (
            <button
              type="button"
              data-testid="title-update-notes-btn"
              onClick={onOpenUpdateNotes}
              className="brass-frame hover:bg-[#1a2c3e] rounded px-3 py-1.5 text-[11px] font-mono-num text-[#f0e2c6] flex items-center gap-2 cursor-pointer"
            >
              <span>{formatVersionBadge()}</span>
              <span className="text-[#c89a4d]">·</span>
              <span className="font-sans font-semibold text-[#7ef2b8] uppercase tracking-wider text-[10px]">
                {GAME_VERSION_INFO.releaseStage}
              </span>
              <span className="text-[#c89a4d]">·</span>
              <span className="font-sans font-semibold text-[#ffd86b]">Update Notes</span>
              {hasUnreadNotes && (
                <span
                  className="w-2 h-2 rounded-full bg-[#4dd4a0]"
                  title="New update notes available"
                />
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
