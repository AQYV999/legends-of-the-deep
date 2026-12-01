import React from 'react';
import { QUESTS, RANK_LEVELS } from '../game/constants';
import {
  CANNON_AMMO_ORDER,
  CANNON_AMMO_SPECS,
  SHIP_CLASS_SPECS,
  STATION_ROLE_META,
} from '../game/navalCombat';
import type { FleetCommandId } from '../game/fleetTypes';
import { ONBOARDING_STEPS, getOnboardingStepConfig } from '../game/onboarding';
import type { CannonAmmoType, HudScaleMode, HudSnapshot, ToastNotification } from '../game/types';
import type { MultiplayerClientSnapshot } from '../game/multiplayerClient';

interface GameHudProps {
  hud: HudSnapshot;
  toasts: ToastNotification[];
  muted: boolean;
  showTutorialHints?: boolean;
  hudScale?: HudScaleMode;
  highContrastHud?: boolean;
  mpState?: MultiplayerClientSnapshot | null;
  onOpenOverlay: (
    overlay:
      | 'map'
      | 'inventory'
      | 'quests'
      | 'logbook'
      | 'society'
      | 'crew'
      | 'campaign'
      | 'living_world'
      | 'endgame'
      | 'fleet'
      | 'abyss'
      | 'seven_seas'
      | 'veil',
  ) => void;
  onOpenHandbook?: () => void;
  onOpenMultiplayer?: () => void;
  onOpenCommunity?: () => void;
  onToggleMute: () => void;
  onSkipOnboarding?: () => void;
  onDismissTutorialHints?: () => void;
  onPause: () => void;
  onSelectAmmo?: (ammo: CannonAmmoType) => void;
  onQuickFleetCommand?: (command: FleetCommandId) => void;
  onTriggerSonar?: () => void;
  onFastSurface?: () => void;
}

const COMPASS_TICKS: Array<{ label: string; deg: number; major: boolean }> = [
  { label: 'N', deg: 0, major: true },
  { label: 'NE', deg: 45, major: false },
  { label: 'E', deg: 90, major: true },
  { label: 'SE', deg: 135, major: false },
  { label: 'S', deg: 180, major: true },
  { label: 'SW', deg: 225, major: false },
  { label: 'W', deg: 270, major: true },
  { label: 'NW', deg: 315, major: false },
];

function wrapDeg180(deg: number): number {
  let d = ((deg % 360) + 360) % 360;
  if (d > 180) d -= 360;
  return d;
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
  showTutorialHints = true,
  hudScale = 'standard',
  highContrastHud = false,
  mpState,
  onOpenOverlay,
  onOpenHandbook,
  onOpenMultiplayer,
  onOpenCommunity,
  onToggleMute,
  onSkipOnboarding,
  onDismissTutorialHints,
  onPause,
  onSelectAmmo,
  onQuickFleetCommand,
  onTriggerSonar,
  onFastSurface,
}) => {
  const onboardingStepCfg = getOnboardingStepConfig(hud.onboardingStep);
  const activeQuestCfg = QUESTS.find((q) => q.id === hud.progression.activeQuestId) ?? QUESTS[0];
  const activeQuestProg = hud.progression.quests[activeQuestCfg.id];
  const currentRank = RANK_LEVELS.find((r) => r.level === hud.progression.level) ?? RANK_LEVELS[0];
  const nextRank = RANK_LEVELS.find((r) => r.level === hud.progression.level + 1);

  const hpPct = Math.max(0, Math.min(100, (hud.playerHp / hud.playerMaxHp) * 100));
  const staminaPct = Math.max(0, Math.min(100, (hud.playerStamina / 100) * 100));
  const hullPct = Math.max(0, Math.min(100, (hud.shipHull / hud.shipMaxHull) * 100));
  const xpPct = nextRank
    ? Math.max(
        0,
        Math.min(
          100,
          ((hud.progression.xp - currentRank.minXp) / Math.max(1, nextRank.minXp - currentRank.minXp)) * 100,
        ),
      )
    : 100;

  const shipClassSpec = SHIP_CLASS_SPECS[hud.shipClass] ?? SHIP_CLASS_SPECS.sloop;
  const stationMeta = STATION_ROLE_META[hud.activeStationRole] ?? STATION_ROLE_META.captain;
  const showShipStats =
    hud.aboardShip ||
    hud.controlMode !== 'foot' ||
    hud.activeLeakCount > 0 ||
    hud.shipWaterLevel > 5 ||
    hud.shipFireLevel > 0 ||
    hud.boardingActive;

  // Heading in degrees (0 = North/+Z, 90 = East/+X)
  const headingDeg = (((hud.playerHeading * 180) / Math.PI) % 360 + 360) % 360;
  const questBearingDeg =
    hud.activeQuestBearing !== null
      ? (((hud.activeQuestBearing * 180) / Math.PI) % 360 + 360) % 360
      : null;
  const questRelDeg = questBearingDeg !== null ? wrapDeg180(questBearingDeg - headingDeg) : null;
  const questClampedPct =
    questRelDeg !== null ? Math.max(6, Math.min(94, 50 + (questRelDeg / 95) * 44)) : null;

  const windColor =
    hud.windAlignment === 'Full Wind'
      ? 'text-[#7be3b3]'
      : hud.windAlignment === 'Crosswind'
        ? 'text-[#ffd86b]'
        : 'text-[#f2957a]';

  const hudScaleClass =
    hudScale === 'compact'
      ? 'p-2.5 sm:p-3 text-[92%]'
      : hudScale === 'large'
        ? 'p-4 sm:p-5 text-[108%]'
        : 'p-4 sm:p-5';

  return (
    <div
      data-hud-scale={hudScale}
      data-high-contrast={highContrastHud ? 'true' : 'false'}
      className={`fixed inset-0 z-10 pointer-events-none flex flex-col justify-between ${hudScaleClass} ${
        highContrastHud ? 'hud-high-contrast' : ''
      }`}
    >
      {/* Brass Spyglass Optical Vignette & Target Reticle */}
      {hud.spyglassActive && (
        <div
          className="fixed inset-0 pointer-events-none z-0 flex items-center justify-center"
          style={{
            background:
              'radial-gradient(circle at center, rgba(12, 18, 24, 0) 31%, rgba(8, 12, 16, 0.72) 45%, rgba(4, 7, 10, 0.96) 62%)',
          }}
        >
          <div className="relative w-[min(68vh,68vw)] h-[min(68vh,68vw)] rounded-full border-[3px] border-[#c89a4d]/85 shadow-[0_0_0_2px_rgba(32,20,8,0.85),inset_0_0_32px_rgba(0,0,0,0.65)]">
            <div className="absolute left-1/2 top-2 -translate-x-1/2 w-px h-4 bg-[#ffd86b]/70" />
            <div className="absolute left-1/2 bottom-2 -translate-x-1/2 w-px h-4 bg-[#ffd86b]/70" />
            <div className="absolute top-1/2 left-2 -translate-y-1/2 h-px w-4 bg-[#ffd86b]/70" />
            <div className="absolute top-1/2 right-2 -translate-y-1/2 h-px w-4 bg-[#ffd86b]/70" />
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full border border-[#ffd86b]/85" />
          </div>

          <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-20 brass-frame rounded px-4 py-2 text-center min-w-[260px]">
            {hud.spyglassTarget ? (
              <>
                <div className="flex items-baseline justify-center gap-2">
                  <span className="font-display text-sm font-bold text-[#ffe59c]">
                    {hud.spyglassTarget.name}
                  </span>
                  <span className="font-mono-num text-xs font-semibold text-[#8adbf9]">
                    {hud.spyglassTarget.distance}m
                  </span>
                </div>
                <div className="text-[11px] text-[#d6cab2] mt-0.5">{hud.spyglassTarget.subtitle}</div>
              </>
            ) : (
              <div className="text-xs text-[#d6cab2]">
                Scanning horizon... <span className="font-mono-num text-[#ffd86b]">[Z]</span> Lower Spyglass
              </div>
            )}
          </div>
        </div>
      )}

      {/* Subtle Underwater Screen Tint when swimming or diving deep */}
      {(hud.inWater || hud.isDiving) && (
        <div
          className="fixed inset-0 pointer-events-none z-0"
          style={{
            background: hud.isDiving
              ? 'radial-gradient(circle at center, rgba(10, 88, 122, 0.22) 18%, rgba(4, 34, 58, 0.56) 100%)'
              : 'radial-gradient(circle at center, rgba(16, 108, 134, 0.14) 20%, rgba(8, 62, 86, 0.34) 100%)',
          }}
        />
      )}

      {/* Critical low-HP or low-Oxygen peripheral vignette */}
      {(hud.playerHp <= 30 || hud.oxygenLow) && (
        <div
          className="fixed inset-0 pointer-events-none z-0"
          style={{
            boxShadow: hud.playerHp <= 30
              ? 'inset 0 0 95px rgba(185, 28, 28, 0.65)'
              : 'inset 0 0 95px rgba(24, 154, 198, 0.62)',
          }}
        />
      )}

      {/* TOP PERIMETER ROW */}
      <div className="relative z-10 flex items-start justify-between gap-4">
        {/* TOP-LEFT: Captain Vitality, Stamina, Rank & Gold */}
        <div className="brass-frame rounded px-3.5 py-2.5 min-w-[238px]">
          <div className="flex items-baseline justify-between gap-3 mb-0.5">
            <span className="font-display text-xs tracking-wider text-[#e8bf70] font-semibold">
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
          <div
            data-testid="hud-captain-title"
            className="text-[10px] font-semibold tracking-wide mb-1.5 truncate"
            style={{ color: hud.endgame.equippedTitleColor }}
          >
            {hud.endgame.equippedTitleLabel}
          </div>

          {/* Player Health Bar */}
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#d6c7ae] w-7">HP</span>
            <div className="flex-1 h-2.5 bg-[#090f16] rounded-sm overflow-hidden border border-[#c89a4d]/35">
              <div
                className="h-full bg-[#cf3c31] transition-transform duration-150 origin-left"
                style={{ transform: `scaleX(${hpPct / 100})` }}
              />
            </div>
            <span className="font-mono-num text-xs text-[#f2e6cf] w-8 text-right">
              {hud.playerHp}
            </span>
          </div>

          {/* Player Stamina Bar */}
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#9db6be] w-7">STM</span>
            <div className="flex-1 h-1.5 bg-[#090f16] rounded-sm overflow-hidden border border-[#72a9b5]/30">
              <div
                className="h-full bg-[#52b8c9] transition-transform duration-100 origin-left"
                style={{ transform: `scaleX(${staminaPct / 100})` }}
              />
            </div>
            <span className="font-mono-num text-[10px] text-[#a7c2c9] w-8 text-right">
              {hud.playerStamina}
            </span>
          </div>

          {/* Rank XP Progress + Cargo Hold */}
          <div className="text-[11px] text-[#c7baa2] flex items-center justify-between gap-2 pt-0.5">
            <div className="flex items-center gap-1.5 flex-1">
              <span>XP</span>
              <div className="flex-1 h-1 bg-[#090f16] rounded-sm overflow-hidden max-w-[78px]">
                <div
                  className="h-full bg-[#dfb050] origin-left"
                  style={{ transform: `scaleX(${xpPct / 100})` }}
                />
              </div>
              <span className="font-mono-num text-[10px] text-[#efe2ca]">
                {hud.progression.xp}
                {nextRank ? `/${nextRank.minXp}` : ''}
              </span>
            </div>
            <span>
              Hold <span className="font-mono-num text-[#ffd86b] font-semibold">{hud.progression.treasures.length}</span>
              {hud.progression.society.crew.length > 0 && (
                <span className="ml-2">
                  Crew <span className="font-mono-num text-[#8adbf9] font-semibold">{hud.progression.society.crew.length}</span>
                </span>
              )}
            </span>
          </div>
          {hud.progression.society.notoriety >= 15 && (
            <div className="mt-1 pt-1 border-t border-[#c89a4d]/25 flex items-center justify-between text-[10px]">
              <span className="text-[#ff8573] font-semibold uppercase tracking-wider">
                {hud.notorietyRank}
              </span>
              <span className="font-mono-num font-bold text-[#ffd86b]">
                Bounty {hud.progression.society.playerBounty}g
              </span>
            </div>
          )}

          {/* V14 Endless Abyss Underwater Oxygen, Depth, Pressure & Suit Telemetry */}
          {(hud.inWater || hud.isDiving || hud.oxygen < hud.maxOxygen) && (() => {
            const o2Pct = Math.max(0, Math.min(100, (hud.oxygen / Math.max(1, hud.maxOxygen)) * 100));
            const remSec = Math.max(0, Math.floor(hud.abyss.remainingDiveSeconds));
            const remClock = `${Math.floor(remSec / 60)}:${String(remSec % 60).padStart(2, '0')}`;
            const pressureColor =
              hud.abyss.pressureStatus === 'Crushing'
                ? 'text-[#ff6b57]'
                : hud.abyss.pressureStatus === 'Caution'
                  ? 'text-[#fbbf24]'
                  : 'text-[#7ef2c2]';
            return (
              <div
                data-testid="oxygen-meter"
                className={`mt-1.5 pt-1.5 border-t ${
                  hud.abyss.pressureStatus === 'Crushing' || hud.oxygenLow
                    ? 'border-[#ff6b57]/75'
                    : 'border-[#38e8d8]/45'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] mb-1 gap-2">
                  <span
                    className={
                      hud.oxygenLow
                        ? 'text-[#ff7d6b] font-bold uppercase tracking-wider'
                        : hud.abyss.inAirPocket
                          ? 'text-[#7ef2c2] font-bold uppercase tracking-wider'
                          : 'text-[#7fdcf2] font-semibold uppercase tracking-wider'
                    }
                  >
                    {hud.abyss.inAirPocket
                      ? 'Air Pocket — Refilling O2'
                      : hud.oxygenLow
                        ? 'Low O2 — Ascend [Space]!'
                        : 'Oxygen Reserve'}
                  </span>
                  <span className="font-mono-num text-[#d8f6ff] font-semibold">
                    {hud.isDiving ? `-${hud.underwaterDepth.toFixed(1)}m` : 'Surface'} · {remClock}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7fdcf2] w-7">O2</span>
                  <div className="flex-1 h-2 bg-[#07131c] rounded-sm overflow-hidden border border-[#4ec3d9]/45">
                    <div
                      className={`h-full transition-transform duration-100 origin-left ${
                        hud.oxygenLow ? 'bg-[#ff5f4c]' : hud.abyss.inAirPocket ? 'bg-[#4ade80]' : 'bg-[#22d3ee]'
                      }`}
                      style={{ transform: `scaleX(${o2Pct / 100})` }}
                    />
                  </div>
                  <span className="font-mono-num text-[11px] text-[#dff8ff] w-9 text-right">
                    {Math.round(o2Pct)}%
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[10px] gap-2">
                  <span className="text-[#9fd6e6] truncate">
                    {hud.abyss.biomeName ?? hud.abyss.depthZoneLabel}
                  </span>
                  <span data-testid="hud-pressure-status" className={`font-semibold shrink-0 ${pressureColor}`}>
                    {hud.abyss.pressureStatus} (≤{hud.abyss.safeDepthMeters}m)
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-1 text-[10px] text-[#8abcc9]">
                  <span className="truncate">{hud.abyss.equippedSuitName}</span>
                  <span className="font-mono-num text-[#7ef2ff]">{hud.abyss.depthZoneLabel}</span>
                </div>
                {(hud.abyss.inThermalVent ||
                  hud.abyss.inCoralHazard ||
                  hud.abyss.inCurrentName ||
                  hud.abyss.darknessShroudActive) && (
                  <div className="mt-1 text-[10px] font-bold text-[#ff9f7f]">
                    {hud.abyss.darknessShroudActive
                      ? 'Hollow Maw Darkness Shroud!'
                      : hud.abyss.inThermalVent
                        ? 'Scalding Thermal Vent Plume!'
                        : hud.abyss.inCoralHazard
                          ? 'Venomous Fire Coral!'
                          : `Current: ${hud.abyss.inCurrentName}`}
                  </div>
                )}
                {(hud.abyss.hasSonar || hud.abyss.hasComms) && (
                  <div className="mt-1.5 flex items-center gap-1.5 pointer-events-auto">
                    {hud.abyss.hasSonar && onTriggerSonar && (
                      <button
                        type="button"
                        tabIndex={-1}
                        data-testid="hud-sonar-btn"
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onTriggerSonar();
                        }}
                        className="flex-1 py-0.5 px-1.5 rounded bg-[#0c3345] hover:bg-[#144c66] border border-[#38e8d8]/55 text-[10px] font-semibold text-[#7ef2ff] cursor-pointer"
                      >
                        {hud.abyss.sonarCooldownSec > 0
                          ? `Sonar ${Math.ceil(hud.abyss.sonarCooldownSec)}s`
                          : 'Sonar [X]'}
                      </button>
                    )}
                    {hud.abyss.hasComms && hud.isDiving && onFastSurface && (
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onFastSurface();
                        }}
                        className="py-0.5 px-2 rounded bg-[#14374a] hover:bg-[#1c4f69] border border-[#67e8f9]/45 text-[10px] font-semibold text-[#e2f8ff] cursor-pointer"
                      >
                        Surface
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        {/* TOP-CENTER: Horizontal Nautical Brass Compass Ribbon + Quest Bearing + Weather/Time */}
        <div className="flex flex-col items-center gap-1.5">
          <div className="brass-frame rounded px-3.5 py-2 w-[310px] sm:w-[372px]">
            {/* Horizontal Compass Strip */}
            <div className="relative h-6 overflow-hidden border-b border-[#c89a4d]/25 mb-1.5">
              {/* Center brass heading pip */}
              <div className="absolute left-1/2 top-0 -translate-x-1/2 w-0 h-0 border-l-[4px] border-r-[4px] border-t-[5px] border-l-transparent border-r-transparent border-t-[#ffd86b] z-10" />

              {COMPASS_TICKS.map((tick) => {
                const rel = wrapDeg180(tick.deg - headingDeg);
                if (Math.abs(rel) > 105) return null;
                const leftPct = 50 + (rel / 95) * 44;
                return (
                  <div
                    key={tick.label}
                    className="absolute top-1 -translate-x-1/2 flex flex-col items-center"
                    style={{ left: `${leftPct}%` }}
                  >
                    <span
                      className={
                        tick.label === 'N'
                          ? 'font-mono-num text-xs font-bold text-[#ff735c]'
                          : tick.major
                            ? 'font-mono-num text-[11px] font-bold text-[#f7e7c6]'
                            : 'font-mono-num text-[10px] text-[#9eb0bc]'
                      }
                    >
                      {tick.label}
                    </span>
                  </div>
                );
              })}

              {/* Golden Diamond Quest Bearing Waypoint Marker */}
              {questClampedPct !== null && (
                <div
                  className="absolute top-0.5 -translate-x-1/2 flex items-center gap-0.5 z-10"
                  style={{ left: `${questClampedPct}%` }}
                  title="Active Voyage Bearing"
                >
                  <svg viewBox="0 0 14 14" className="w-3.5 h-3.5 drop-shadow" aria-hidden="true">
                    <polygon
                      points="7,1 13,7 7,13 1,7"
                      fill="#ffd86b"
                      stroke="#2a1b08"
                      strokeWidth="1.5"
                    />
                  </svg>
                </div>
              )}
            </div>

            {/* Location, Region, Time Phase, Weather & Wind Rose */}
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <div className="flex items-baseline gap-1.5 min-w-0">
                  <span className="font-display text-xs sm:text-sm font-bold tracking-wide text-[#f8ead0] leading-tight truncate">
                    {hud.currentLocation}
                  </span>
                  <span className="text-[10px] text-[#8adbf9] font-semibold truncate shrink-0">
                    · {hud.currentRegionName}
                  </span>
                </div>
                <div className="text-[11px] text-[#bdd0c4] flex flex-wrap items-center gap-1.5">
                  <span>{hud.timePhase}</span>
                  <span>·</span>
                  <span className="capitalize">{hud.weather}</span>
                  <span>·</span>
                  <span className="font-mono-num text-[#dfd2b8]">{formatClock(hud.timeOfDay)}</span>
                  <span>·</span>
                  <span
                    data-testid="hud-season-badge"
                    className="font-semibold"
                    style={{ color: hud.livingWorld.seasonAccentHex }}
                  >
                    {hud.livingWorld.seasonName} · D{hud.livingWorld.worldDay}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 pl-2 border-l border-[#c89a4d]/30">
                {hud.activeQuestDistance !== null && (
                  <span className="font-mono-num text-[11px] text-[#ffd86b]" title="Distance to Active Voyage">
                    {hud.activeQuestDistance}m
                  </span>
                )}
                <div className="flex items-center gap-1" title="Wind Direction">
                  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                    <g transform={`rotate(${(hud.windAngle * 180) / Math.PI}, 12, 12)`}>
                      <path
                        d="M12 3 L16 11 L13 11 L13 21 L11 21 L11 11 L8 11 Z"
                        fill="#8adbf9"
                      />
                    </g>
                  </svg>
                </div>
              </div>
            </div>
          </div>

          {/* V19 Astral Compass Locked Constellation Bearing Strip */}
          {hud.veilOfStars?.trackedConstellation && (
            <div
              data-testid="hud-astral-bearing"
              className="brass-frame rounded px-3.5 py-1.5 w-[310px] sm:w-[372px] flex items-center justify-between gap-2"
              style={{ borderColor: 'rgba(103, 232, 249, 0.78)' }}
            >
              <div className="min-w-0">
                <div className="font-display text-xs font-bold tracking-wide text-[#8beeff] truncate">
                  ★ {hud.veilOfStars.trackedConstellation.name} → {hud.veilOfStars.trackedConstellation.targetName}
                </div>
                <div className="text-[11px] text-[#d5e8f8] truncate">
                  Bearing {String(hud.veilOfStars.trackedConstellation.guideBearingDeg).padStart(3, '0')}° ·{' '}
                  {hud.veilOfStars.trackedConstellation.distanceMeters}m · {hud.veilOfStars.tide.label}
                </div>
              </div>
              <span
                className={`font-mono-num text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                  hud.veilOfStars.trackedConstellation.aligned
                    ? 'bg-[#14532d] text-[#86efac]'
                    : 'bg-[#122645] text-[#7ef2ff]'
                }`}
              >
                {hud.veilOfStars.trackedConstellation.aligned
                  ? 'ALIGNED'
                  : `${hud.veilOfStars.trackedConstellation.headingDeltaDeg > 0 ? 'Stbd' : 'Port'} ${Math.abs(hud.veilOfStars.trackedConstellation.headingDeltaDeg)}°`}
              </span>
            </div>
          )}

          {/* V19 Veil of Stars Environmental & Tide Condition Banner */}
          {hud.veilOfStars?.activeEnvironmentalCondition && (
            <div
              data-testid="hud-veil-condition"
              className="brass-frame rounded px-3.5 py-1.5 w-[310px] sm:w-[372px] flex items-center justify-between gap-2"
              style={{
                borderColor:
                  hud.veilOfStars.activeEnvironmentalCondition.severity === 'Danger'
                    ? 'rgba(248, 113, 113, 0.82)'
                    : 'rgba(129, 140, 248, 0.78)',
              }}
            >
              <div className="min-w-0">
                <div className="font-display text-xs font-bold tracking-wide text-[#c7d2fe] truncate">
                  {hud.veilOfStars.activeEnvironmentalCondition.title}
                </div>
                <div className="text-[11px] text-[#dbe8f7] truncate">
                  {hud.veilOfStars.activeEnvironmentalCondition.detail}
                </div>
              </div>
              <span className="text-[10px] uppercase tracking-wider font-semibold text-[#8beeff] shrink-0">
                {hud.veilOfStars.activeEnvironmentalCondition.severity}
              </span>
            </div>
          )}

          {/* V11 Extreme Ocean Hazard Banner */}
          {hud.meridian?.activeHazard && (
            <div
              data-testid="hud-meridian-hazard"
              className="brass-frame rounded px-3.5 py-1.5 w-[310px] sm:w-[372px] flex items-center justify-between gap-2"
              style={{ borderColor: 'rgba(240, 126, 94, 0.8)' }}
            >
              <div className="min-w-0">
                <div className="font-display text-xs font-bold tracking-wide text-[#ff9f84] truncate">
                  {hud.meridian.activeHazard.name}
                </div>
                <div className="text-[11px] text-[#f2dcc0]/90 truncate">
                  {hud.meridian.activeHazard.detail}
                </div>
              </div>
              <span className="text-[10px] uppercase tracking-wider font-semibold text-[#ff9f84] shrink-0">
                {hud.meridian.activeHazard.severity}
              </span>
            </div>
          )}

          {/* V12 Active Legends Trial Progress Banner */}
          {hud.endgame?.activeTrialTitle && (
            <div
              data-testid="hud-active-trial"
              className="brass-frame rounded px-3.5 py-1.5 w-[310px] sm:w-[372px] flex items-center justify-between gap-2"
              style={{ borderColor: 'rgba(244, 200, 102, 0.78)' }}
            >
              <div className="min-w-0">
                <div className="font-display text-xs font-bold tracking-wide text-[#ffd86b] truncate">
                  Trial: {hud.endgame.activeTrialTitle}
                </div>
                <div className="text-[11px] text-[#e8dcc8]/85 truncate">
                  {hud.endgame.activeTrialProgressText}
                </div>
              </div>
              <span className="text-[10px] uppercase tracking-wider font-semibold text-[#ffd86b] shrink-0">
                [Y]
              </span>
            </div>
          )}

          {/* V13 Active Naval Battle / Fortress Siege HUD Banner */}
          {hud.fleet?.activeBattle && (
            <div
              data-testid="hud-fleet-battle"
              className="brass-frame rounded px-3.5 py-2 w-[310px] sm:w-[372px] pointer-events-auto"
              style={{ borderColor: 'rgba(239, 98, 68, 0.85)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-display text-xs font-bold tracking-wide text-[#ffad73] truncate">
                    {hud.fleet.activeBattle.title}
                  </div>
                  <div className="text-[11px] text-[#e8dcc8]/90 truncate">
                    {hud.fleet.activeBattle.objectiveText}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono-num text-[10px] font-bold text-[#fca5a5]">
                    Hostiles {hud.fleet.activeBattle.enemyShipsAlive}/{hud.fleet.activeBattle.enemyShipsTotal}
                  </div>
                  <div className="font-mono-num text-[10px] font-bold text-[#8adbf9]">
                    Fleet {hud.fleet.deployedCount}
                  </div>
                </div>
              </div>
              {onQuickFleetCommand && (
                <div className="mt-1.5 flex items-center gap-1">
                  {(
                    [
                      ['follow', 'Follow'],
                      ['attack_target', 'Attack'],
                      ['defend_target', 'Defend'],
                      ['retreat', 'Retreat'],
                    ] as const
                  ).map(([cmdId, label]) => (
                    <button
                      key={cmdId}
                      type="button"
                      tabIndex={-1}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onQuickFleetCommand(cmdId);
                      }}
                      className={`flex-1 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                        hud.fleet.fleetCommand === cmdId
                          ? 'bg-[#c98f2e] text-[#140e08]'
                          : 'bg-[#1a2430] text-[#dfd4bf] border border-[#c89a4d]/35 hover:bg-[#243242]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {!hud.fleet?.activeBattle && hud.fleet?.activeFortressSiege && (
            <div
              data-testid="hud-nearest-fortress"
              className="brass-frame rounded px-3.5 py-1.5 w-[310px] sm:w-[372px] flex items-center justify-between gap-2"
              style={{ borderColor: 'rgba(217, 164, 65, 0.72)' }}
            >
              <div className="min-w-0">
                <div className="font-display text-xs font-bold tracking-wide text-[#ffd86b] truncate">
                  {hud.fleet.activeFortressSiege.name}
                </div>
                <div className="text-[11px] text-[#d6cab2] truncate">
                  Batteries: {hud.fleet.activeFortressSiege.batteriesAlive}/{hud.fleet.activeFortressSiege.batteriesTotal} ·{' '}
                  {hud.fleet.activeFortressSiege.captured
                    ? 'Controlled by Your Fleet'
                    : hud.fleet.activeFortressSiege.landingAvailable
                      ? 'Landing Beach Open!'
                      : 'Bombard Batteries'}
                </div>
              </div>
              <span className="font-mono-num text-xs font-bold text-[#8adbf9] shrink-0">
                Walls {hud.fleet.activeFortressSiege.wallIntegrity}%
              </span>
            </div>
          )}

          {/* Nearby Dynamic Ocean Event Banner */}
          {hud.nearbyEventBanner && (
            <div
              className="brass-frame rounded px-3.5 py-1.5 w-[310px] sm:w-[372px] flex items-center justify-between gap-2"
              style={{
                borderColor:
                  hud.nearbyEventBanner.kind === 'ghost_ship'
                    ? 'rgba(84, 224, 166, 0.72)'
                    : hud.nearbyEventBanner.kind === 'merchant_vessel'
                      ? 'rgba(116, 208, 232, 0.72)'
                      : 'rgba(232, 182, 84, 0.72)',
              }}
            >
              <div className="min-w-0">
                <div
                  className={`font-display text-xs font-bold tracking-wide truncate ${
                    hud.nearbyEventBanner.kind === 'ghost_ship'
                      ? 'text-[#7ef2c2]'
                      : hud.nearbyEventBanner.kind === 'merchant_vessel'
                        ? 'text-[#8adbf9]'
                        : 'text-[#ffd86b]'
                  }`}
                >
                  {hud.nearbyEventBanner.name}
                </div>
                <div className="text-[11px] text-[#d6cab2] truncate">
                  {hud.nearbyEventBanner.subtitle}
                </div>
              </div>
              <span className="font-mono-num text-xs font-bold text-[#f7e7c6] shrink-0">
                {hud.nearbyEventBanner.distance}m
              </span>
            </div>
          )}

          {/* Active Boarding Combat Status Banner */}
          {hud.boardingActive && hud.boardingTargetName && (
            <div
              className="brass-frame rounded px-3.5 py-1.5 w-[310px] sm:w-[372px] flex items-center justify-between gap-2"
              style={{ borderColor: 'rgba(235, 92, 66, 0.82)' }}
            >
              <div className="min-w-0">
                <div className="font-display text-xs font-bold tracking-wide text-[#ff9f7f] truncate">
                  Boarding: {hud.boardingTargetName}
                </div>
                <div className="text-[11px] text-[#e5d5bc] truncate">
                  Clear enemy deck for +35% capture bounty · [E] at rope to retreat
                </div>
              </div>
              <span className="font-mono-num text-xs font-bold text-[#ffd86b] shrink-0">
                {hud.boardingCrewRemaining} left
              </span>
            </div>
          )}

          {/* V14 Underwater Sonar Ping Readout */}
          {hud.abyss.lastSonarPing && (
            <div
              data-testid="hud-sonar-ping"
              className="brass-frame rounded px-3.5 py-1.5 w-[310px] sm:w-[372px] flex items-center justify-between gap-2"
              style={{ borderColor: 'rgba(56, 232, 216, 0.82)' }}
            >
              <div className="min-w-0">
                <div className="font-display text-xs font-bold tracking-wide text-[#7ef2ff] truncate">
                  Sonar Lock: {hud.abyss.lastSonarPing.label}
                </div>
                <div className="text-[11px] text-[#cfeaf2] truncate">
                  Depth {hud.abyss.lastSonarPing.depthMeters}m · Press [X] to re-ping
                </div>
              </div>
              <span className="font-mono-num text-xs font-bold text-[#ffd86b] shrink-0">
                {hud.abyss.lastSonarPing.distance}m
              </span>
            </div>
          )}

          {/* V6 Underwater Treasure Detector Ping */}
          {hud.detectorPing && !hud.abyss.lastSonarPing && (
            <div
              className="brass-frame rounded px-3.5 py-1.5 w-[310px] sm:w-[372px] flex items-center justify-between gap-2"
              style={{ borderColor: 'rgba(34, 211, 238, 0.78)' }}
            >
              <div className="min-w-0">
                <div className="font-display text-xs font-bold tracking-wide text-[#7ef2ff] truncate">
                  Relic Ping: {hud.detectorPing.label}
                </div>
                <div className="text-[11px] text-[#cfeaf2] truncate">
                  Underwater Treasure Detector locking onto sunken artifact
                </div>
              </div>
              <span className="font-mono-num text-xs font-bold text-[#ffd86b] shrink-0">
                {hud.detectorPing.distance}m
              </span>
            </div>
          )}

          {/* V6 Volcanic Heat / Steam Hazard Warning */}
          {hud.inVolcanicHazard && (
            <div
              className="brass-frame rounded px-3.5 py-1.5 w-[310px] sm:w-[372px] flex items-center justify-between gap-2"
              style={{ borderColor: 'rgba(249, 115, 22, 0.86)' }}
            >
              <div className="min-w-0">
                <div className="font-display text-xs font-bold tracking-wide text-[#ffb169] truncate">
                  Volcanic Hazard — Intense Heat!
                </div>
                <div className="text-[11px] text-[#f3d4b8] truncate">
                  Step clear of glowing magma pools and erupting steam vents
                </div>
              </div>
              <span className="font-mono-num text-xs font-bold text-[#ff735c] shrink-0">
                BURN
              </span>
            </div>
          )}

          {/* Boss / Enemy Warship Health Bar */}
          {hud.bossBar && (
            <div className="brass-frame rounded px-4 py-2 w-[310px] sm:w-[372px]">
              <div className="flex items-baseline justify-between mb-1">
                <span className="font-display text-xs font-bold tracking-wide text-[#ffb26b]">
                  {hud.bossBar.name}
                </span>
                <span className="font-mono-num text-xs text-[#f0e3ca]">
                  {hud.bossBar.hp} / {hud.bossBar.maxHp}
                </span>
              </div>
              <div className="h-2.5 bg-[#090e14] rounded-sm overflow-hidden border border-[#d66041]/55">
                <div
                  className="h-full bg-[#d94b2b] transition-transform duration-150 origin-left"
                  style={{ transform: `scaleX(${Math.max(0, hud.bossBar.hp / hud.bossBar.maxHp)})` }}
                />
              </div>
              <div className="text-[11px] text-[#c7b8a3] mt-0.5">{hud.bossBar.subtitle}</div>
            </div>
          )}
        </div>

        {/* TOP-RIGHT: Active Quest & Compact Utility Controls */}
        <div className="flex flex-col items-end gap-2 shrink min-w-0 max-w-[440px]">
          <div className="flex flex-wrap items-center justify-end gap-1 pointer-events-auto">
            <button
              type="button"
              tabIndex={-1}
              aria-label="Open World Map"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenOverlay('map');
              }}
              className="brass-frame hover:bg-[#1d2e40] rounded px-1.5 py-1.5 text-[11px] font-medium text-[#f2e4c7] flex items-center gap-1 cursor-pointer"
            >
              <span>Map</span>
              <span className="font-mono-num text-[10px] text-[#e2b254]">[M]</span>
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Open Inventory"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenOverlay('inventory');
              }}
              className="brass-frame hover:bg-[#1d2e40] rounded px-1.5 py-1.5 text-[11px] font-medium text-[#f2e4c7] flex items-center gap-1 cursor-pointer"
            >
              <span>Hold</span>
              <span className="font-mono-num text-[10px] text-[#e2b254]">[I]</span>
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Open Voyage Contracts"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenOverlay('quests');
              }}
              className="brass-frame hover:bg-[#1d2e40] rounded px-1.5 py-1.5 text-[11px] font-medium text-[#f2e4c7] flex items-center gap-1 cursor-pointer"
            >
              <span>Voyages</span>
              <span className="font-mono-num text-[10px] text-[#e2b254]">[J]</span>
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Open Pirate Society and Trade"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenOverlay('society');
              }}
              className="brass-frame hover:bg-[#1d2e40] rounded px-1.5 py-1.5 text-[11px] font-medium text-[#f2e4c7] flex items-center gap-1 cursor-pointer"
            >
              <span>Society</span>
              <span className="font-mono-num text-[10px] text-[#e2b254]">[N]</span>
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Open Crew and Captain Profile"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenOverlay('crew');
              }}
              className="brass-frame hover:bg-[#1d2e40] rounded px-1.5 py-1.5 text-[11px] font-medium text-[#f2e4c7] flex items-center gap-1 cursor-pointer"
            >
              <span>Crew</span>
              <span className="font-mono-num text-[10px] text-[#e2b254]">[K]</span>
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Open Captain Logbook"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenOverlay('logbook');
              }}
              className="brass-frame hover:bg-[#1d2e40] rounded px-1.5 py-1.5 text-[11px] font-medium text-[#f2e4c7] flex items-center gap-1 cursor-pointer"
            >
              <span>Log</span>
              <span className="font-mono-num text-[10px] text-[#e2b254]">[L]</span>
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-story-btn"
              aria-label="Open Story Campaign Journal"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenOverlay('campaign');
              }}
              className="brass-frame hover:bg-[#1a3340] rounded px-1.5 py-1.5 text-[11px] font-medium text-[#f9eccf] border-[#66f0c8]/50 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Story</span>
              <span className="font-mono-num text-[10px] text-[#66f0c8]">[O]</span>
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-living-world-btn"
              aria-label="Open Living Ocean World Almanac"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenOverlay('living_world');
              }}
              className="brass-frame hover:bg-[#1a3340] rounded px-1.5 py-1.5 text-[11px] font-medium text-[#f9eccf] border-[#f5b841]/55 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>World</span>
              <span className="font-mono-num text-[10px] text-[#ffd86b]">[U]</span>
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-mastery-btn"
              aria-label="Open Captain Mastery and Endgame"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenOverlay('endgame');
              }}
              className="brass-frame hover:bg-[#23192e] rounded px-1.5 py-1.5 text-[11px] font-medium text-[#f9eccf] border-[#e879f9]/55 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Mastery</span>
              <span className="font-mono-num text-[10px] text-[#f0abfc]">[Y]</span>
              {hud.endgame.claimableMasteryCount + hud.endgame.claimableRepeatableCount > 0 && (
                <span className="font-mono-num text-[9px] font-bold bg-[#c98f2e] text-[#140e08] px-1 rounded">
                  {hud.endgame.claimableMasteryCount + hud.endgame.claimableRepeatableCount}
                </span>
              )}
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-fleet-btn"
              aria-label="Open Admiralty Fleet Command"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenOverlay('fleet');
              }}
              className="brass-frame hover:bg-[#192b3b] rounded px-1.5 py-1.5 text-[11px] font-medium text-[#f9eccf] border-[#38bdf8]/60 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Fleet</span>
              <span className="font-mono-num text-[10px] text-[#7dd3fc]">[T]</span>
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-abyss-btn"
              aria-label="Open Endless Abyss Dive Journal"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenOverlay('abyss');
              }}
              className="brass-frame hover:bg-[#0d2d3d] rounded px-1.5 py-1.5 text-[11px] font-medium text-[#e2f8ff] border-[#22d3ee]/65 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Abyss</span>
              <span className="font-mono-num text-[10px] text-[#67e8f9]">[B]</span>
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-seven-seas-btn"
              aria-label="Open Legacy of the Seven Seas Diplomacy and Accord"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenOverlay('seven_seas');
              }}
              className="brass-frame hover:bg-[#2a2013] rounded px-1.5 py-1.5 text-[11px] font-medium text-[#fef0c7] border-[#f5c542]/70 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>7 Seas</span>
              <span className="font-mono-num text-[10px] text-[#ffd86b]">[7]</span>
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-veil-btn"
              aria-label="Open The Veil of Stars Astral Compass and Expedition Atlas"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenOverlay('veil');
              }}
              className="brass-frame hover:bg-[#132345] rounded px-1.5 py-1.5 text-[11px] font-medium text-[#e0f2fe] border-[#67e8f9]/70 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Veil</span>
              <span className="font-mono-num text-[10px] text-[#8beeff]">[9]</span>
            </button>
            {onOpenMultiplayer && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-mp-btn"
                aria-label="Open Shared Ocean Multiplayer Panel"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenMultiplayer();
                }}
                className={`brass-frame hover:bg-[#1a3340] rounded px-1.5 py-1.5 text-[11px] font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                  mpState?.session ? 'border-[#5eead4]/65 text-[#99f6e4]' : 'text-[#f2e4c7]'
                }`}
              >
                <span>
                  {mpState?.session
                    ? `Ocean(${mpState.players.filter((p) => p.connected).length})`
                    : 'Online'}
                </span>
                <span className="font-mono-num text-[10px] text-[#5eead4]">
                  {mpState?.session && mpState.pingMs !== null ? `${mpState.pingMs}ms` : '[P]'}
                </span>
              </button>
            )}
            {onOpenCommunity && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-community-btn"
                aria-label="Open The Pirate Assembly and Community Hub"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenCommunity();
                }}
                className="brass-frame hover:bg-[#2a2214] border-[#f5c542]/65 rounded px-1.5 py-1.5 text-[11px] font-medium text-[#ffe394] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Community</span>
                <span className="font-mono-num text-[10px] text-[#ffd86b]">[8]</span>
              </button>
            )}
            {onOpenHandbook && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-handbook-btn"
                aria-label="Open Captain Handbook"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenHandbook();
                }}
                className="brass-frame hover:bg-[#1d2e40] rounded px-1.5 py-1.5 text-[11px] font-medium text-[#f2e4c7] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Help</span>
                <span className="font-mono-num text-[10px] text-[#ffd86b]">[?]</span>
              </button>
            )}
            {hud.saveStatusMessage && (
              <span
                data-testid="hud-save-status"
                className="brass-frame rounded px-2 py-1 text-[10px] font-mono-num text-[#8be3b1] border-[#4dd4a0]/50 whitespace-nowrap"
              >
                {hud.saveStatusMessage}
              </span>
            )}
            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="brass-frame hover:bg-[#1d2e40] rounded w-7 h-7 flex items-center justify-center text-[#f2e4c7] cursor-pointer"
            >
              {muted ? (
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 5L6 9H2v6h4l5 4V5z" />
                  <line x1="23" y1="9" x2="17" y2="15" />
                  <line x1="17" y1="9" x2="23" y2="15" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2">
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
              className="brass-frame hover:bg-[#1d2e40] rounded w-7 h-7 flex items-center justify-center text-[#f2e4c7] cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor">
                <rect x="6" y="4" width="4" height="16" rx="1" />
                <rect x="14" y="4" width="4" height="16" rx="1" />
              </svg>
            </button>
          </div>

          {/* V9 Story Campaign Active Objective Tracker */}
          {hud.activeCampaignObjective && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-campaign-tracker"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenOverlay('campaign');
              }}
              className="pointer-events-auto brass-frame hover:bg-[#172a3d] rounded px-3.5 py-2 max-w-[288px] text-right cursor-pointer transition"
              style={{ borderColor: 'rgba(102, 240, 200, 0.52)' }}
            >
              <div className="flex items-center justify-end gap-2 text-[10px] uppercase tracking-wider text-[#66f0c8] font-semibold">
                <span>Story · Ch.{hud.activeCampaignObjective.chapterNumber}</span>
                {hud.activeCampaignObjective.distance !== null &&
                  hud.activeCampaignObjective.distance !== undefined && (
                    <span className="font-mono-num text-[#ffd86b]">
                      {hud.activeCampaignObjective.distance}m
                    </span>
                  )}
              </div>
              <div className="font-display text-xs font-bold text-[#fbf0d5] mt-0.5 leading-snug">
                {hud.activeCampaignObjective.title}
                {hud.activeCampaignObjective.progressText && (
                  <span className="ml-1.5 font-mono-num text-[#ffd86b]">
                    ({hud.activeCampaignObjective.progressText})
                  </span>
                )}
              </div>
              {hud.activeCampaignObjective.locationName && (
                <div className="text-[11px] text-[#a8d8d0] mt-0.5">
                  {hud.activeCampaignObjective.locationName} · Journal [O]
                </div>
              )}
            </button>
          )}

          {/* V14 Active Underwater Expedition Tracker (when diving or tracked) */}
          {hud.abyss.activeExpeditionTitle && (hud.inWater || hud.isDiving || hud.abyss.biomeId) && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-abyss-expedition"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenOverlay('abyss');
              }}
              className="pointer-events-auto brass-frame hover:bg-[#0c2939] rounded px-3.5 py-2 max-w-[288px] text-right cursor-pointer transition"
              style={{ borderColor: 'rgba(56, 232, 216, 0.65)' }}
            >
              <div className="text-[10px] uppercase tracking-wider text-[#67e8f9] font-semibold">
                Abyss Expedition · {hud.abyss.activeExpeditionProgress}
              </div>
              <div className="font-display text-xs font-bold text-[#ecfeff] mt-0.5 leading-snug">
                {hud.abyss.activeExpeditionTitle}
              </div>
              <div className="text-[11px] text-[#9ad9e8] mt-0.5">
                {hud.abyss.activeExpeditionTarget?.label ?? 'Deep Ocean'} · Journal [B]
              </div>
            </button>
          )}

          {/* Active Voyage Tracker */}
          <div className="brass-frame rounded px-3.5 py-2 max-w-[278px] text-right">
            <div className="text-[10px] uppercase tracking-wider text-[#e2b254] font-semibold">
              {activeQuestCfg.category.replace('_', ' ')} · {activeQuestCfg.destination}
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
            {hud.progression.deliveryCargoActive && activeQuestCfg.id === 'quest_merchant_delivery' && (
              <div className="text-[10px] text-[#8be3b1] mt-0.5 font-semibold">
                Sealed Courier Cargo Aboard
              </div>
            )}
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

      {/* COMBAT & HEAL FEEDBACK POP */}
      {hud.damageFeedback && (
        <div
          key={hud.damageFeedback.id}
          className="fixed left-1/2 top-[41%] -translate-x-1/2 pointer-events-none z-20 animate-damage-pop"
        >
          <div
            className={`font-display font-bold tracking-wide hud-text-shadow text-base ${
              hud.damageFeedback.isHeal
                ? 'text-[#7ef2b8]'
                : hud.damageFeedback.isPlayerHit
                  ? 'text-[#ff6b57]'
                  : 'text-[#ffe078]'
            }`}
          >
            {hud.damageFeedback.isHeal ? '+' : '-'}
            {hud.damageFeedback.amount}{' '}
            <span className="text-xs font-sans font-semibold opacity-90">{hud.damageFeedback.label}</span>
          </div>
        </div>
      )}

      {/* ANIMATED TOAST NOTIFICATIONS (Upper-mid clean stack) */}
      {toasts.length > 0 && (
        <div className="fixed top-28 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 pointer-events-none z-20">
          {toasts.slice(-3).map((t) => (
            <div
              key={t.id}
              className="parchment-panel animate-toast-in rounded px-5 py-2.5 text-center min-w-[260px]"
              style={{
                borderColor:
                  t.tone === 'danger'
                    ? 'rgba(220, 68, 55, 0.78)'
                    : t.tone === 'gold'
                      ? 'rgba(240, 196, 86, 0.82)'
                      : 'rgba(130, 210, 198, 0.68)',
              }}
            >
              <div className="font-display text-sm font-bold text-[#ffebc0]">{t.title}</div>
              {t.subtitle && <div className="text-xs text-[#d6c9b0] mt-0.5">{t.subtitle}</div>}
            </div>
          ))}
        </div>
      )}

      {/* BOTTOM PERIMETER ROW */}
      <div className="relative z-10 flex flex-col items-center gap-2.5">
        {/* Contextual [E] Interaction Prompt */}
        {hud.interactPrompt && (
          <div className="parchment-panel rounded px-4 py-2 flex items-center gap-3">
            <span className="font-mono-num text-xs font-bold bg-[#dfa43f] text-[#171007] px-2 py-0.5 rounded">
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

        <div className="w-full flex items-end justify-between gap-3">
          {/* BOTTOM-LEFT: V4 Ship Telemetry (Class, Hull, Sails, Fire, Crew, Station Role & Damage Control) */}
          <div className={showShipStats ? 'min-w-[236px] xl:min-w-[266px] shrink-0' : 'hidden xl:block xl:min-w-[220px]'}>
            {showShipStats && (
              <div className="brass-frame rounded px-3.5 py-2.5">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="min-w-0">
                    <span className="font-display text-xs font-bold text-[#f2d38a]">
                      {shipClassSpec.name}
                    </span>
                    <span className="ml-2 text-[10px] text-[#9bdbf5] font-semibold">
                      {stationMeta.label}
                    </span>
                  </div>
                  <span className="font-mono-num text-xs text-[#9bdbf5] font-semibold shrink-0">
                    {hud.shipSpeedKnots} kn
                  </span>
                </div>

                {/* Hull Integrity */}
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[11px] text-[#cfbfa5] w-8">Hull</span>
                  <div className="flex-1 h-2 bg-[#090f16] rounded-sm overflow-hidden border border-[#c89a4d]/35">
                    <div
                      className={`h-full transition-transform duration-150 origin-left ${
                        hullPct < 35 ? 'bg-[#d94b2b]' : 'bg-[#3ea672]'
                      }`}
                      style={{ transform: `scaleX(${hullPct / 100})` }}
                    />
                  </div>
                  <span className="font-mono-num text-[11px] text-[#efe2ca] w-14 text-right">
                    {hud.shipHull}/{hud.shipMaxHull}
                  </span>
                </div>

                {/* Sails, Wind Alignment, Crew & Anchor */}
                <div className="flex items-center justify-between text-[11px] text-[#d6cab4] gap-2">
                  <span>
                    Sail <span className="font-mono-num text-[#ffd86b]">{hud.sailDeployment}%</span>
                    {hud.shipSailIntegrity < 95 && (
                      <span className="font-mono-num text-[#f2957a] ml-1">({hud.shipSailIntegrity}%)</span>
                    )}
                  </span>
                  <span className={`font-semibold ${windColor}`} title="Wind Alignment Bonus">
                    {hud.windAlignment}
                  </span>
                  <span className={hud.anchorDropped ? 'text-[#f0a25a] font-semibold' : 'text-[#86e3b6]'}>
                    {hud.anchorDropped ? 'Anchored' : 'Underway'}
                  </span>
                </div>

                {/* Crew Readiness & Active Damage Control Alerts */}
                {(hud.activeLeakCount > 0 ||
                  hud.shipWaterLevel > 4 ||
                  hud.shipFireLevel > 0 ||
                  hud.shipSailIntegrity < 85 ||
                  hud.shipCrewReadiness < 95) && (
                  <div className="mt-1.5 pt-1.5 border-t border-[#c89a4d]/25 text-[11px] flex flex-wrap items-center justify-between gap-x-2.5 gap-y-0.5">
                    {hud.shipFireLevel > 0 && (
                      <span className="text-[#ff8a3d] font-semibold">
                        Fire <strong className="font-mono-num">{hud.shipFireLevel}%</strong> [X]
                      </span>
                    )}
                    {hud.activeLeakCount > 0 && (
                      <span className="text-[#ff937d]">
                        Leaks <strong className="font-mono-num">{hud.activeLeakCount}</strong> [H]
                      </span>
                    )}
                    {hud.shipWaterLevel > 4 && (
                      <span className="text-[#7fd5ff]">
                        Bilge <strong className="font-mono-num">{hud.shipWaterLevel}%</strong> [B]
                      </span>
                    )}
                    {hud.shipSailIntegrity < 85 && (
                      <span className="text-[#f2c879]">
                        Torn Sails [H]
                      </span>
                    )}
                    {hud.shipCrewReadiness < 95 && (
                      <span className="text-[#c7baa2]">
                        Crew <strong className="font-mono-num">{hud.shipCrewReadiness}%</strong>
                      </span>
                    )}
                  </div>
                )}

                {/* Timed Damage Control Progress Bar */}
                {hud.repairActionLabel && (
                  <div className="mt-1.5 pt-1.5 border-t border-[#c89a4d]/25">
                    <div className="flex items-center justify-between text-[10px] text-[#ffe082] mb-0.5">
                      <span>{hud.repairActionLabel}</span>
                      <span className="font-mono-num">{Math.round(hud.repairActionProgress * 100)}%</span>
                    </div>
                    <div className="h-1.5 bg-[#090f16] rounded-sm overflow-hidden border border-[#e5bb68]/40">
                      <div
                        className="h-full bg-[#e5bb68] origin-left"
                        style={{ transform: `scaleX(${hud.repairActionProgress})` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* BOTTOM-CENTER: Onboarding 2.0 ("Your First Voyage") or Mode Controls */}
          <div className="flex flex-col items-center gap-1.5 flex-1 min-w-0 max-w-xl text-center">
            {showTutorialHints && (hud.isDiving || onboardingStepCfg) && (
              <div
                data-testid="onboarding-hud-banner"
                className="brass-frame rounded px-3.5 py-2 text-xs text-[#f4e8cf] pointer-events-auto max-w-xl w-full space-y-1.5"
              >
                {hud.isDiving ? (
                  <div className="flex items-center justify-between gap-2.5">
                    <span>
                      Hold [C] to dive deeper, [Space] to ascend, [E] to salvage wrecks or use Diving Bells, [X] for Sonar, [B] for Dive Journal.
                    </span>
                    {onDismissTutorialHints && (
                      <button
                        type="button"
                        onClick={onDismissTutorialHints}
                        aria-label="Hide guidance hints"
                        className="text-[#bda884] hover:text-[#ffe3a3] text-xs font-bold leading-none px-1 cursor-pointer"
                      >
                        ×
                      </button>
                    )}
                  </div>
                ) : onboardingStepCfg ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase tracking-wider font-bold text-[#ffd86b]">
                          Your First Voyage · {onboardingStepCfg.index + 1}/{ONBOARDING_STEPS.length}
                        </span>
                        <span className="font-display text-xs font-bold text-[#faf0d7]">
                          {onboardingStepCfg.shortLabel}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono-num text-[10px] text-[#7ef2b8] bg-[#102420] border border-[#4dd4a0]/35 px-1.5 py-0.5 rounded">
                          {onboardingStepCfg.keyHint}
                        </span>
                        {onSkipOnboarding && (
                          <button
                            type="button"
                            data-testid="onboarding-skip-btn"
                            onClick={onSkipOnboarding}
                            className="text-[10px] text-[#c7b699] hover:text-[#ffe3a3] underline cursor-pointer px-1"
                          >
                            Skip
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="text-[11px] text-[#e8dcc4] text-left leading-snug">
                      {onboardingStepCfg.instruction}
                    </div>
                    <div className="flex items-center gap-1" aria-label="Onboarding progress">
                      {ONBOARDING_STEPS.map((s) => (
                        <span
                          key={s.id}
                          className={`h-1 flex-1 rounded-sm ${
                            s.index < onboardingStepCfg.index
                              ? 'bg-[#4dd4a0]'
                              : s.index === onboardingStepCfg.index
                                ? 'bg-[#ffd86b]'
                                : 'bg-[#2a3440]'
                          }`}
                        />
                      ))}
                    </div>
                  </>
                ) : null}
              </div>
            )}
            <div className="text-[11px] text-[#e3d7be]/92 hud-text-shadow leading-tight">
              {hud.isDiving || (hud.inWater && !hud.aboardShip && hud.controlMode === 'foot')
                ? 'WASD Swim · C/Ctrl Dive · Space Surface · Click Attack · E Salvage/Bell · X Sonar · F Lamp · B Abyss'
                : hud.boardingActive
                  ? 'WASD Move · Click Cutlass / Pistol · Shift Sprint · [E] at Ropes to Retreat'
                  : hud.controlMode === 'helm'
                    ? 'W/S Sails · A/D Steer · Space Anchor · H Patch · B Bail · X Fire · G Board/Bell · E Leave'
                    : hud.controlMode === 'cannon'
                      ? 'Mouse/WASD Aim · Click/Space Fire · 1-4 / Q Ammo · R Reload · E Leave Cannon'
                      : hud.aboardShip
                        ? 'WASD Deck · E Helm / Broadside / Chart · H Patch · X Fire · B Bail · Z Spyglass'
                        : 'WASD Move · Shift Sprint · Space Jump · C Dive (in water) · Click Attack · Z Spyglass · V Grog'}
            </div>
          </div>

          {/* BOTTOM-RIGHT: Equipped Weapon / Digging / V4 4-Ammo Cannon Ordnance Readout */}
          <div className="brass-frame rounded px-3 xl:px-3.5 py-2.5 shrink-0 min-w-[252px] xl:min-w-[280px]">
            {hud.controlMode === 'cannon' ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] uppercase tracking-wider text-[#e2b254] font-semibold">
                    {hud.cannonSide === 'port' ? 'Port Broadside' : 'Starboard Broadside'} ({shipClassSpec.salvoSize}x)
                  </span>
                  <span className="font-mono-num text-[11px] font-bold text-[#f7e9cc]">
                    {hud.cannonReloading ? 'Reloading' : hud.cannonLoaded ? 'Ready' : 'Empty [R]'}
                  </span>
                </div>

                {/* Smooth Cannon Reload Progress Bar */}
                <div className="h-1.5 bg-[#090f16] rounded-sm overflow-hidden border border-[#c89a4d]/35">
                  <div
                    className={`h-full origin-left ${hud.cannonLoaded ? 'bg-[#54c78d]' : 'bg-[#e5bb68]'}`}
                    style={{ transform: `scaleX(${hud.cannonReloadProgress})` }}
                  />
                </div>

                {/* 4 Cannonball Ammo Selector */}
                <div className="grid grid-cols-4 gap-1 pointer-events-auto">
                  {CANNON_AMMO_ORDER.map((ammo, idx) => {
                    const spec = CANNON_AMMO_SPECS[ammo];
                    const active = hud.selectedAmmo === ammo;
                    const count = hud.ammoStock[ammo] ?? 0;
                    return (
                      <button
                        key={ammo}
                        type="button"
                        tabIndex={-1}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onSelectAmmo?.(ammo);
                        }}
                        className={`rounded px-1.5 py-1 text-left border cursor-pointer ${
                          active
                            ? 'bg-[#2e2316] border-[#ffd86b] text-[#fff2cf]'
                            : 'bg-[#121a22] border-[#c89a4d]/25 text-[#a7b3bd] hover:bg-[#1a2632]'
                        }`}
                        title={`${spec.name} — ${spec.roleHint}`}
                      >
                        <div className="flex items-center justify-between text-[9px] font-mono-num">
                          <span style={{ color: spec.colorHex }}>[{idx + 1}]</span>
                          <span className={count > 0 ? 'text-[#ffd86b]' : 'text-[#e06553]'}>{count}</span>
                        </div>
                        <div className="text-[10px] font-semibold truncate">{spec.shortLabel}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : hud.isDigging ? (
              <div className="text-center py-0.5">
                <div className="text-[10px] uppercase tracking-widest text-[#e2b254]">Treasure Hunt</div>
                <div className="font-display text-sm font-bold text-[#ffe59c]">Digging for Gold...</div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2.5">
                <div className={hud.equippedWeapon === 'cutlass' ? 'text-[#ffd86b]' : 'text-[#8e9da8]'}>
                  <div className="text-[10px] font-mono-num">[1] Cutlass</div>
                  <div className="text-xs font-semibold">
                    {hud.isBlocking ? 'Blocking' : 'Melee'}
                  </div>
                </div>
                <div className="h-6 w-px bg-[#c89a4d]/30" />
                <div className={hud.equippedWeapon === 'pistol' ? 'text-[#ffd86b]' : 'text-[#8e9da8]'}>
                  <div className="text-[10px] font-mono-num">[2] Pistol</div>
                  <div className="text-xs font-mono-num font-semibold">
                    {hud.pistolReloading ? 'Reload...' : `${hud.pistolLoaded}/${hud.pistolAmmo}`}
                  </div>
                </div>
                <div className="h-6 w-px bg-[#c89a4d]/30" />
                <div className={hud.progression.provisions > 0 ? 'text-[#7ef2b8]' : 'text-[#8e9da8]'}>
                  <div className="text-[10px] font-mono-num">[V] Grog</div>
                  <div className="text-xs font-mono-num font-semibold">{hud.progression.provisions}</div>
                </div>
                <div className="h-6 w-px bg-[#c89a4d]/30" />
                <div className={hud.lanternOn ? 'text-[#ffd86b]' : 'text-[#8e9da8]'}>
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
