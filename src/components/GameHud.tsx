import React from 'react';
import { QUESTS, RANK_LEVELS } from '../game/constants';
import type { HudSnapshot, ToastNotification } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  toasts: ToastNotification[];
  muted: boolean;
  onOpenOverlay: (overlay: 'map' | 'inventory' | 'quests') => void;
  onToggleMute: () => void;
  onPause: () => void;
}

function headingToCompassLabel(rad: number): string {
  const deg = (((rad * 180) / Math.PI) % 360 + 360) % 360;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(deg / 45) % 8];
}

function formatClock(hours: number): string {
  const h = Math.floor(hours) % 24;
  const m = Math.floor((hours - Math.floor(hours)) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  toasts,
  muted,
  onOpenOverlay,
  onToggleMute,
  onPause,
}) => {
  const activeQuestCfg = QUESTS.find((q) => q.id === hud.progression.activeQuestId) ?? QUESTS[0];
  const activeQuestProg = hud.progression.quests[activeQuestCfg.id];
  const nextRank = RANK_LEVELS.find((r) => r.level === hud.progression.level + 1);
  const hpPct = Math.max(0, Math.min(100, (hud.playerHp / hud.playerMaxHp) * 100));
  const hullPct = Math.max(0, Math.min(100, (hud.shipHull / hud.shipMaxHull) * 100));
  const showShipStats = hud.controlMode !== 'foot' || hud.activeLeakCount > 0 || hud.shipWaterLevel > 5;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-4 sm:p-5">
      {/* Critical low-HP peripheral vignette */}
      {hud.playerHp <= 30 && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 95px rgba(185, 28, 28, 0.65)',
          }}
        />
      )}

      {/* TOP PERIMETER ROW */}
      <div className="flex items-start justify-between gap-4">
        {/* TOP-LEFT: Captain Vitality, Rank & Gold */}
        <div className="brass-frame rounded px-3.5 py-2.5 min-w-[232px]">
          <div className="flex items-baseline justify-between gap-3 mb-1.5">
            <span className="font-display text-xs tracking-wider text-[#e2b969] font-semibold">
              Lv.{hud.progression.level} {hud.progression.rankTitle}
            </span>
            <span className="font-mono-num text-base font-bold text-[#ffd86b] flex items-center gap-1">
              <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                <circle cx="12" cy="12" r="9" fill="#d9a441" stroke="#332009" strokeWidth="2" />
                <circle cx="12" cy="12" r="5" fill="none" stroke="#fff0b8" strokeWidth="1.5" />
              </svg>
              {hud.progression.gold}
            </span>
          </div>

          {/* Player Health Bar */}
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[11px] font-semibold text-[#d6c7ae] w-7">HP</span>
            <div className="flex-1 h-2.5 bg-[#0a1017] rounded-sm overflow-hidden border border-[#b98c44]/35">
              <div
                className="h-full bg-[#c9382e] transition-transform duration-150 origin-left"
                style={{ transform: `scaleX(${hpPct / 100})` }}
              />
            </div>
            <span className="font-mono-num text-xs text-[#f2e6cf] w-8 text-right">
              {hud.playerHp}
            </span>
          </div>

          {/* Metadata strip (no pills!) */}
          <div className="text-[11px] text-[#c7baa2] flex items-center justify-between gap-2">
            <span>
              XP <span className="font-mono-num text-[#efe2ca]">{hud.progression.xp}</span>
              {nextRank ? `/${nextRank.minXp}` : ' MAX'}
            </span>
            <span>·</span>
            <span>
              Hold <span className="font-mono-num text-[#ffd86b]">{hud.progression.treasures.length}</span>
            </span>
          </div>
        </div>

        {/* TOP-CENTER: Nautical Brass Compass, Wind Rose & Location */}
        <div className="flex flex-col items-center gap-2 max-w-md">
          <div className="brass-frame rounded px-4 py-2 flex items-center gap-4">
            <div className="flex items-center gap-2">
              <svg viewBox="0 0 28 28" className="w-6 h-6 shrink-0" aria-hidden="true">
                <circle cx="14" cy="14" r="12" fill="#0d1722" stroke="#d4a046" strokeWidth="1.5" />
                <g transform={`rotate(${(-hud.playerHeading * 180) / Math.PI}, 14, 14)`}>
                  <polygon points="14,3 17,14 14,11 11,14" fill="#e04f3e" />
                  <polygon points="14,25 17,14 14,17 11,14" fill="#d9ccb3" />
                </g>
              </svg>
              <span className="font-mono-num text-sm font-bold text-[#f7e7c6] w-6">
                {headingToCompassLabel(hud.playerHeading)}
              </span>
            </div>

            <div className="h-5 w-px bg-[#c89a4d]/35" />

            <div className="text-center">
              <div className="font-display text-sm font-bold tracking-wide text-[#f6e8cc] leading-tight">
                {hud.currentLocation}
              </div>
              <div className="text-[11px] text-[#bfcbb8] capitalize">
                {hud.weather} · {formatClock(hud.timeOfDay)}
              </div>
            </div>

            <div className="h-5 w-px bg-[#c89a4d]/35" />

            {/* Wind Direction Indicator */}
            <div className="flex items-center gap-1.5" title="Wind Direction">
              <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
                <g transform={`rotate(${(hud.windAngle * 180) / Math.PI}, 12, 12)`}>
                  <path
                    d="M12 3 L16 11 L13 11 L13 21 L11 21 L11 11 L8 11 Z"
                    fill="#87d8f7"
                  />
                </g>
              </svg>
              <span className="text-[11px] text-[#9ed9f0]">Wind</span>
            </div>
          </div>

          {/* Boss / Enemy Ship Health Bar */}
          {hud.bossBar && (
            <div className="brass-frame rounded px-4 py-2 w-[320px] sm:w-[380px]">
              <div className="flex items-baseline justify-between mb-1">
                <span className="font-display text-xs font-bold tracking-wide text-[#ffb26b]">
                  {hud.bossBar.name}
                </span>
                <span className="font-mono-num text-xs text-[#f0e3ca]">
                  {hud.bossBar.hp} / {hud.bossBar.maxHp}
                </span>
              </div>
              <div className="h-2.5 bg-[#090e14] rounded-sm overflow-hidden border border-[#d66041]/50">
                <div
                  className="h-full bg-[#d94b2b] transition-transform duration-150 origin-left"
                  style={{ transform: `scaleX(${Math.max(0, hud.bossBar.hp / hud.bossBar.maxHp)})` }}
                />
              </div>
              <div className="text-[11px] text-[#c7b8a3] mt-0.5">{hud.bossBar.subtitle}</div>
            </div>
          )}
        </div>

        {/* TOP-RIGHT: Active Quest & Compact Utility Icon Controls */}
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              tabIndex={-1}
              aria-label="Open World Map"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenOverlay('map');
              }}
              className="brass-frame hover:bg-[#1d2e40] rounded px-2.5 py-2 text-xs font-medium text-[#f2e4c7] flex items-center gap-1.5 cursor-pointer"
            >
              <span>Map</span>
              <span className="font-mono-num text-[10px] text-[#d9a441]">[M]</span>
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Open Inventory"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenOverlay('inventory');
              }}
              className="brass-frame hover:bg-[#1d2e40] rounded px-2.5 py-2 text-xs font-medium text-[#f2e4c7] flex items-center gap-1.5 cursor-pointer"
            >
              <span>Hold</span>
              <span className="font-mono-num text-[10px] text-[#d9a441]">[I]</span>
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Open Quest Log"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenOverlay('quests');
              }}
              className="brass-frame hover:bg-[#1d2e40] rounded px-2.5 py-2 text-xs font-medium text-[#f2e4c7] flex items-center gap-1.5 cursor-pointer"
            >
              <span>Quests</span>
              <span className="font-mono-num text-[10px] text-[#d9a441]">[J]</span>
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="brass-frame hover:bg-[#1d2e40] rounded w-9 h-9 flex items-center justify-center text-[#f2e4c7] cursor-pointer"
            >
              {muted ? (
                <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 5L6 9H2v6h4l5 4V5z" />
                  <line x1="23" y1="9" x2="17" y2="15" />
                  <line x1="17" y1="9" x2="23" y2="15" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 5L6 9H2v6h4l5 4V5z" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                </svg>
              )}
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Pause Game"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="brass-frame hover:bg-[#1d2e40] rounded w-9 h-9 flex items-center justify-center text-[#f2e4c7] cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
                <rect x="6" y="4" width="4" height="16" rx="1" />
                <rect x="14" y="4" width="4" height="16" rx="1" />
              </svg>
            </button>
          </div>

          {/* Active Quest Tracker */}
          <div className="brass-frame rounded px-3.5 py-2 max-w-[265px] text-right">
            <div className="text-[10px] uppercase tracking-widest text-[#d9a441] font-semibold">
              Active Voyage
            </div>
            <div className="font-display text-xs font-bold text-[#f7ecd2] mt-0.5">
              {activeQuestCfg.title}
            </div>
            <div className="text-xs text-[#d6cab2] mt-0.5">
              {activeQuestCfg.objectiveText}{' '}
              <span className="font-mono-num text-[#ffd86b]">
                ({activeQuestProg?.progress ?? 0}/{activeQuestCfg.targetCount})
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* CENTER AIM CROSSHAIR (only when aiming Pistol or Cannon) */}
      {(hud.controlMode === 'cannon' || (hud.controlMode === 'foot' && hud.equippedWeapon === 'pistol')) && (
        <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
          <svg viewBox="0 0 36 36" className="w-9 h-9" aria-hidden="true">
            <circle cx="18" cy="18" r="10" fill="none" stroke="#ffd86b" strokeWidth="1.5" strokeOpacity="0.85" />
            <line x1="18" y1="3" x2="18" y2="10" stroke="#ffd86b" strokeWidth="1.5" />
            <line x1="18" y1="26" x2="18" y2="33" stroke="#ffd86b" strokeWidth="1.5" />
            <line x1="3" y1="18" x2="10" y2="18" stroke="#ffd86b" strokeWidth="1.5" />
            <line x1="26" y1="18" x2="33" y2="18" stroke="#ffd86b" strokeWidth="1.5" />
            <circle cx="18" cy="18" r="1.6" fill="#fff0b8" />
          </svg>
        </div>
      )}

      {/* ANIMATED TOAST NOTIFICATIONS (Upper-mid clean stack) */}
      {toasts.length > 0 && (
        <div className="fixed top-28 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 pointer-events-none z-20">
          {toasts.slice(-3).map((t) => (
            <div
              key={t.id}
              className="parchment-panel rounded px-5 py-2.5 text-center min-w-[260px]"
              style={{
                borderColor:
                  t.tone === 'danger'
                    ? 'rgba(220, 68, 55, 0.72)'
                    : t.tone === 'gold'
                      ? 'rgba(240, 196, 86, 0.78)'
                      : 'rgba(130, 210, 198, 0.65)',
              }}
            >
              <div className="font-display text-sm font-bold text-[#ffebc0]">{t.title}</div>
              {t.subtitle && <div className="text-xs text-[#d6c9b0] mt-0.5">{t.subtitle}</div>}
            </div>
          ))}
        </div>
      )}

      {/* BOTTOM PERIMETER ROW */}
      <div className="flex flex-col items-center gap-2.5">
        {/* Contextual [E] Interaction Prompt */}
        {hud.interactPrompt && (
          <div className="parchment-panel rounded px-4 py-2 flex items-center gap-3">
            <span className="font-mono-num text-xs font-bold bg-[#d9a441] text-[#171007] px-2 py-0.5 rounded">
              E
            </span>
            <div>
              <div className="text-sm font-semibold text-[#fbf0d8] leading-tight">
                {hud.interactPrompt}
              </div>
              {hud.interactSubtext && (
                <div className="text-[11px] text-[#cbbca1]">{hud.interactSubtext}</div>
              )}
            </div>
          </div>
        )}

        <div className="w-full flex items-end justify-between gap-4">
          {/* BOTTOM-LEFT: Ship Gauges (when aboard or ship damaged) */}
          <div className="min-w-[240px]">
            {showShipStats && (
              <div className="brass-frame rounded px-3.5 py-2.5">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-display text-xs font-bold text-[#f2d38a]">
                    The Seafarer
                  </span>
                  <span className="font-mono-num text-xs text-[#9bdbf5]">
                    {hud.shipSpeedKnots} kn
                  </span>
                </div>

                {/* Hull Integrity */}
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-[11px] text-[#cfbfa5] w-8">Hull</span>
                  <div className="flex-1 h-2 bg-[#090f16] rounded-sm overflow-hidden border border-[#c89a4d]/35">
                    <div
                      className="h-full bg-[#3ea672] transition-transform duration-150 origin-left"
                      style={{ transform: `scaleX(${hullPct / 100})` }}
                    />
                  </div>
                  <span className="font-mono-num text-[11px] text-[#efe2ca] w-11 text-right">
                    {hud.shipHull}/{hud.shipMaxHull}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#d6cab4] gap-3">
                  <span>
                    Sails <span className="font-mono-num text-[#ffd86b]">{hud.sailDeployment}%</span>
                  </span>
                  <span>·</span>
                  <span className={hud.anchorDropped ? 'text-[#f0a25a] font-semibold' : 'text-[#86e3b6]'}>
                    {hud.anchorDropped ? 'Anchor Down' : 'Underway'}
                  </span>
                </div>

                {(hud.activeLeakCount > 0 || hud.shipWaterLevel > 4) && (
                  <div className="mt-1.5 pt-1.5 border-t border-[#c89a4d]/25 text-[11px] text-[#ff937d] flex items-center justify-between">
                    <span>
                      Leaks: <strong className="font-mono-num">{hud.activeLeakCount}</strong> [H]
                    </span>
                    <span>
                      Bilge: <strong className="font-mono-num">{hud.shipWaterLevel}%</strong> [B]
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* BOTTOM-CENTER: Tutorial Hint or Mode Controls */}
          <div className="flex flex-col items-center gap-1.5 max-w-lg text-center">
            {hud.tutorialHint && (
              <div className="bg-[#0d1722]/90 border border-[#c89a4d]/40 rounded px-4 py-1.5 text-xs text-[#f0e4cc]">
                {hud.tutorialHint}
              </div>
            )}
            <div className="text-[11px] text-[#ded2ba]/90 hud-text-shadow whitespace-nowrap">
              {hud.controlMode === 'helm'
                ? 'W/S Sails · A/D Steer · Space Anchor · E Leave Wheel · H Patch · B Bail'
                : hud.controlMode === 'cannon'
                  ? 'Mouse/WASD Aim · Click/Space Fire · R Reload · E Leave Cannon'
                  : 'WASD Move · Shift Sprint · Space Jump · Click Attack · RMB Look/Block · 1/2 Weapons · F Lamp'}
            </div>
          </div>

          {/* BOTTOM-RIGHT: Equipped Weapon / Cannon Ordnance Readout */}
          <div className="brass-frame rounded px-3.5 py-2.5 min-w-[215px]">
            {hud.controlMode === 'cannon' ? (
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#d9a441]">
                  {hud.cannonSide === 'port' ? 'Port Cannon' : 'Starboard Cannon'}
                </div>
                <div className="flex items-baseline justify-between mt-0.5">
                  <span className="font-display text-sm font-bold text-[#f7e9cc]">
                    {hud.cannonReloading ? 'Reloading...' : hud.cannonLoaded ? 'Ready to Fire' : 'Empty [R]'}
                  </span>
                  <span className="font-mono-num text-sm font-bold text-[#ffd86b]">
                    {hud.progression.cannonballs} balls
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <div className={hud.equippedWeapon === 'cutlass' ? 'text-[#ffd86b]' : 'text-[#9aa7b0]'}>
                  <div className="text-[10px] font-mono-num">[1] Cutlass</div>
                  <div className="text-xs font-semibold">
                    {hud.isBlocking ? 'Blocking' : 'Melee'}
                  </div>
                </div>
                <div className="h-6 w-px bg-[#c89a4d]/30" />
                <div className={hud.equippedWeapon === 'pistol' ? 'text-[#ffd86b]' : 'text-[#9aa7b0]'}>
                  <div className="text-[10px] font-mono-num">[2] Pistol</div>
                  <div className="text-xs font-mono-num font-semibold">
                    {hud.pistolReloading ? 'Reload...' : `${hud.pistolLoaded}/${hud.pistolAmmo}`}
                  </div>
                </div>
                <div className="h-6 w-px bg-[#c89a4d]/30" />
                <div className={hud.lanternOn ? 'text-[#ffd86b]' : 'text-[#9aa7b0]'}>
                  <div className="text-[10px] font-mono-num">[F]</div>
                  <div className="text-xs font-semibold">{hud.lanternOn ? 'Lit' : 'Lamp'}</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
