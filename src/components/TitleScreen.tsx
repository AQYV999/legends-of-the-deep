import React, { useEffect } from 'react';

interface TitleScreenProps {
  hasSave: boolean;
  onStart: () => void;
  onOpenSettings: () => void;
  onOpenCredits: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSave,
  onStart,
  onOpenSettings,
  onOpenCredits,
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
          'linear-gradient(100deg, rgba(6, 15, 24, 0.78) 0%, rgba(7, 17, 27, 0.42) 38%, rgba(6, 14, 22, 0.04) 72%)',
      }}
    >
      {/* Upper negative-space title & crest lockup (left-third composition leaving live 3D ship & bay open on right) */}
      <div className="flex-1 flex items-center px-8 sm:px-14 lg:px-20">
        <div className="max-w-xl pointer-events-auto">
          {/* Bespoke inline SVG Nautical Crest & Title Lockup */}
          <svg
            viewBox="0 0 540 165"
            className="w-full max-w-[520px] h-auto mb-3 overflow-visible"
            role="img"
            aria-label="Legends of the Deep"
          >
            <defs>
              <linearGradient id="goldLeaf" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#fff0b8" />
                <stop offset="52%" stopColor="#d9a441" />
                <stop offset="100%" stopColor="#8c5b1c" />
              </linearGradient>
            </defs>

            {/* Decorative Compass & Crossed Cutlass Crest */}
            <g transform="translate(46, 78)">
              <circle cx="0" cy="0" r="38" fill="#101c28" stroke="#d9a441" strokeWidth="2.5" />
              <circle cx="0" cy="0" r="31" fill="none" stroke="rgba(217,164,65,0.45)" strokeWidth="1" />
              {/* Compass Rose Points */}
              <polygon points="0,-32 6,-6 0,0 -6,-6" fill="#f7d57c" />
              <polygon points="0,32 6,6 0,0 -6,6" fill="#a67228" />
              <polygon points="32,0 6,6 0,0 6,-6" fill="#d9a441" />
              <polygon points="-32,0 -6,6 0,0 -6,-6" fill="#d9a441" />
              {/* Anchor centerpiece */}
              <path
                d="M0,-12 L0,14 M-9,-5 L9,-5 M-14,7 C-12,16 12,16 14,7"
                stroke="#fff0b8"
                strokeWidth="2.4"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="0" cy="-14" r="3" fill="#fff0b8" />
            </g>

            {/* Primary Title Display Typography */}
            <text
              x="104"
              y="72"
              fontFamily="Cinzel, Georgia, serif"
              fontSize="44"
              fontWeight="800"
              letterSpacing="3"
              fill="url(#goldLeaf)"
              stroke="#0a121b"
              strokeWidth="4"
              paintOrder="stroke fill"
            >
              LEGENDS
            </text>
            <text
              x="106"
              y="112"
              fontFamily="Cinzel, Georgia, serif"
              fontSize="28"
              fontWeight="700"
              letterSpacing="6.5"
              fill="#f3e7cf"
              stroke="#0a121b"
              strokeWidth="3.5"
              paintOrder="stroke fill"
            >
              OF THE DEEP
            </text>

            {/* Brass Divider Hairline */}
            <line x1="106" y1="128" x2="480" y2="128" stroke="#c89643" strokeWidth="1.5" strokeOpacity="0.65" />
            <polygon points="486,128 478,124 478,132" fill="#d9a441" />
          </svg>

          <p className="text-[#e7d8bc] text-base sm:text-lg tracking-wide mb-8 hud-text-shadow max-w-md">
            The ocean is endless. Your legend is yours to write.
          </p>

          {/* Menu Actions (<= 3 primary actions) */}
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="px-8 py-3.5 bg-[#c98f2e] hover:bg-[#dfa43f] active:scale-[0.98] text-[#140e08] font-display font-bold text-lg tracking-wider rounded border border-[#f5d384] shadow-lg transition-transform duration-150 cursor-pointer whitespace-nowrap"
            >
              {hasSave ? 'Continue Voyage' : 'Play'}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="px-5 py-3.5 bg-[#121e2b]/90 hover:bg-[#1b2d40] text-[#f0e2c4] font-medium text-sm tracking-wide rounded border border-[#c89a4d]/45 transition-colors duration-150 cursor-pointer whitespace-nowrap"
            >
              Settings
            </button>

            <button
              type="button"
              onClick={onOpenCredits}
              className="px-5 py-3.5 bg-[#121e2b]/90 hover:bg-[#1b2d40] text-[#f0e2c4] font-medium text-sm tracking-wide rounded border border-[#c89a4d]/45 transition-colors duration-150 cursor-pointer whitespace-nowrap"
            >
              Credits
            </button>
          </div>
        </div>
      </div>

      {/* Single flat borderless control-hint line in bottom safe margin */}
      <div className="px-8 sm:px-14 lg:px-20 pb-6 text-xs sm:text-sm text-[#d9ccb3]/90 hud-text-shadow tracking-wide">
        WASD Move · Mouse Look · Space Jump / Anchor · E Interact · Click Attack · M Map · Esc Pause
      </div>
    </div>
  );
};
