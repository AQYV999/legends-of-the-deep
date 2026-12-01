import React, { useState } from 'react';
import { SHIP_EQUIPMENT_CATALOG } from '../game/meridian';
import type { HudSnapshot } from '../game/types';
import {
  CONSTELLATION_ORDER,
  VEIL_ACTIVITY_SITES,
  VEIL_CAMPAIGN_CHAPTERS,
  VEIL_CHARACTER_ORDER,
  VEIL_CHARACTERS,
  VEIL_CONSTELLATIONS,
  VEIL_ENCOUNTERS,
  VEIL_HIDDEN_DISCOVERIES,
  VEIL_ISLAND_IDS,
  VEIL_LORE_ENTRIES,
  VEIL_SOLO_CHALLENGES,
  computeWorldBearingDeg,
} from '../game/veilOfStars';
import type {
  ConstellationId,
  VeilCampaignEndingChoice,
  VeilCharacterId,
  VeilEncounterId,
} from '../game/veilOfStarsTypes';

interface VeilOfStarsModalProps {
  hud: HudSnapshot;
  onTrackConstellation: (id: ConstellationId | null) => void;
  onTalkCharacter: (id: VeilCharacterId) => void;
  onCompleteActivity: (activityId: string) => void;
  onRotateStarfallPillar: (pillarIndex: 0 | 1 | 2) => void;
  onRotateObservatoryDial: (dialIndex: 0 | 1 | 2) => void;
  onResolveEncounter: (encounterId: VeilEncounterId, mode: 'defeated' | 'negotiated') => void;
  onChooseEnding: (choice: VeilCampaignEndingChoice) => void;
  onClaimSoloChallenge: (challengeId: string) => void;
  onWaitForTide: (targetHour: number, label: string) => void;
  onOpenCommunity?: () => void;
  onClose: () => void;
}

type VeilTab = 'compass' | 'campaign' | 'expeditions' | 'rewards';

const VEIL_EQUIPMENT_IDS = [
  'equip_astral_compass',
  'equip_star_chart_table',
  'equip_tidal_instrument',
  'equip_astral_lantern',
  'equip_veil_sonar',
] as const;

const PILLAR_LABELS = ['Horizon Pillar', 'Zenith Pillar', 'Tide Pillar'] as const;
const DIAL_LABELS = ['Horizon Ring', 'Eclipse Ring', 'Zenith Ring'] as const;
const NOTCH_NAMES = ['0 · North', '1 · East', '2 · South', '3 · West'] as const;
const VEIL_CHAR_SHORT_LABELS: Record<VeilCharacterId, string> = {
  elias_northwind: 'Elias',
  lyra_vane: 'Lyra',
  commander_ravenholt: 'Ravenholt',
  starless_captain: 'Starless',
  last_cartographer: 'Alden',
};

export const VeilOfStarsModal: React.FC<VeilOfStarsModalProps> = ({
  hud,
  onTrackConstellation,
  onTalkCharacter,
  onCompleteActivity,
  onRotateStarfallPillar,
  onRotateObservatoryDial,
  onResolveEncounter,
  onChooseEnding,
  onClaimSoloChallenge,
  onWaitForTide,
  onOpenCommunity,
  onClose,
}) => {
  const [tab, setTab] = useState<VeilTab>('compass');
  const [selectedCharId, setSelectedCharId] = useState<VeilCharacterId>('elias_northwind');

  const veil = hud.progression.veilOfStars;
  const summary = hud.veilOfStars;
  const headingDeg = (((hud.playerHeading * 180) / Math.PI) % 360 + 360) % 360;

  const selectedChar = VEIL_CHARACTERS[selectedCharId];
  const eligibleLines = selectedChar.dialogueLines.filter((d) => d.chapterMin <= veil.currentChapter);
  const activeDialogue = eligibleLines[eligibleLines.length - 1]?.text ?? selectedChar.greeting;

  const starfallDist = Math.round(Math.hypot(hud.playerX - 744, hud.playerZ - 526));
  const observatoryDist = Math.round(Math.hypot(hud.playerX - 1120, hud.playerZ - 916));

  return (
    <div
      data-testid="veil-of-stars-modal"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#040914]/86 p-4"
    >
      <div className="parchment-panel rounded-lg w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden border border-[#67e8f9]/45">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-3.5 bg-[#0c1528] border-b border-[#67e8f9]/30 gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="font-display text-xl font-bold text-[#e6f6ff] tracking-wide">
                The Veil of Stars — Astral Compass &amp; Expedition Atlas
              </h2>
              <span className="font-mono-num text-[11px] font-semibold px-2 py-0.5 rounded bg-[#142645] border border-[#67e8f9]/45 text-[#8beeff]">
                {summary.discoveredHiddenCount}/{summary.totalHiddenIslands} Hidden Islands
              </span>
            </div>
            <p className="text-xs text-[#b7cde0] mt-0.5">
              {summary.moonPhase.label} ({Math.round(summary.moonPhase.illumination * 100)}% Moon) ·{' '}
              <span className="text-[#7ef2ff] font-semibold">{summary.tide.label}</span> ({summary.tide.nextWindowLabel}) ·
              Chapter {summary.activeChapterNumber}: {summary.activeChapterTitle}
            </p>
          </div>
          <button
            type="button"
            data-testid="veil-modal-close"
            onClick={onClose}
            className="px-4 py-2 bg-[#162238] hover:bg-[#223456] border border-[#67e8f9]/45 rounded text-xs font-semibold text-[#e6f6ff] cursor-pointer shrink-0"
          >
            Close [9]
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-6 py-2.5 bg-[#10192b] border-b border-[#c89a4d]/25 flex flex-wrap gap-2">
          {(
            [
              ['compass', 'Astral Compass & Star Chart'],
              ['campaign', `Campaign (${veil.completedChapters.length}/6)`],
              ['expeditions', `Puzzles, Sites & Encounters (${summary.completedActivitiesCount}/${summary.totalActivities})`],
              ['rewards', 'Islands, Gear & Challenges'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              data-testid={`veil-tab-${id}`}
              onClick={() => setTab(id)}
              className={`px-3.5 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                tab === id
                  ? 'bg-[#c98f2e] text-[#140e08]'
                  : 'bg-[#19243b] text-[#d6e4f2] border border-[#67e8f9]/25 hover:bg-[#243454]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-5 bg-[#0e1522] text-[#e8eef7]">
          {/* TAB 1: ASTRAL COMPASS & STAR CHART */}
          {tab === 'compass' && (
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
              {/* Left: Interactive Celestial Star-Dome SVG + Tide Chronometer */}
              <div className="lg:col-span-2 space-y-4">
                <div className="rounded-lg bg-[#080f1d] border border-[#67e8f9]/35 p-4 flex flex-col items-center">
                  <div className="w-full flex items-center justify-between mb-2">
                    <span className="font-display text-sm font-bold text-[#ffd86b]">
                      Celestial Sky-Dome
                    </span>
                    <span className="font-mono-num text-[11px] text-[#8beeff]">
                      Heading {String(Math.round(headingDeg)).padStart(3, '0')}°
                    </span>
                  </div>
                  <svg
                    viewBox="0 0 260 260"
                    className="w-full max-w-[260px] h-auto"
                    role="img"
                    aria-label="Astral Compass Celestial Star Chart"
                  >
                    <defs>
                      <radialGradient id="veilSkyGrad" cx="50%" cy="50%" r="55%">
                        <stop offset="0%" stopColor="#13294d" />
                        <stop offset="70%" stopColor="#0a162e" />
                        <stop offset="100%" stopColor="#050b18" />
                      </radialGradient>
                    </defs>
                    <circle cx="130" cy="130" r="118" fill="url(#veilSkyGrad)" stroke="#c89a4d" strokeWidth="2.2" />
                    <circle cx="130" cy="130" r="82" fill="none" stroke="#67e8f9" strokeOpacity="0.22" strokeDasharray="3 4" />
                    <circle cx="130" cy="130" r="44" fill="none" stroke="#67e8f9" strokeOpacity="0.18" strokeDasharray="2 4" />
                    <line x1="130" y1="14" x2="130" y2="246" stroke="#67e8f9" strokeOpacity="0.14" />
                    <line x1="14" y1="130" x2="246" y2="130" stroke="#67e8f9" strokeOpacity="0.14" />

                    {/* Cardinal Labels */}
                    <text x="130" y="25" textAnchor="middle" fontSize="10" fontWeight="700" fill="#ff8f73">N</text>
                    <text x="237" y="134" textAnchor="middle" fontSize="10" fontWeight="700" fill="#e8d6b2">E</text>
                    <text x="130" y="244" textAnchor="middle" fontSize="10" fontWeight="700" fill="#e8d6b2">S</text>
                    <text x="23" y="134" textAnchor="middle" fontSize="10" fontWeight="700" fill="#e8d6b2">W</text>

                    {/* Player Heading Arrow */}
                    <g transform={`rotate(${headingDeg}, 130, 130)`}>
                      <line x1="130" y1="130" x2="130" y2="34" stroke="#ffd86b" strokeWidth="1.8" strokeDasharray="3 3" />
                      <polygon points="130,28 135,40 125,40" fill="#ffd86b" />
                    </g>

                    {/* 6 Deterministic Constellations */}
                    {CONSTELLATION_ORDER.map((cid, idx) => {
                      const c = VEIL_CONSTELLATIONS[cid];
                      const discovered = veil.discoveredConstellations.includes(cid);
                      const tracked = veil.trackedConstellationId === cid;
                      const primaryAz = c.guideBearingDeg;
                      const rad = (primaryAz * Math.PI) / 180;
                      const r = 34 + idx * 14;
                      const cx = 130 + Math.sin(rad) * r;
                      const cy = 130 - Math.cos(rad) * r;
                      return (
                        <g
                          key={cid}
                          className={discovered ? 'cursor-pointer' : undefined}
                          onClick={() => discovered && onTrackConstellation(tracked ? null : cid)}
                        >
                          {tracked && (
                            <line
                              x1="130"
                              y1="130"
                              x2={cx}
                              y2={cy}
                              stroke={c.accentHex}
                              strokeWidth="2.2"
                              strokeOpacity="0.85"
                            />
                          )}
                          <circle
                            cx={cx}
                            cy={cy}
                            r={tracked ? 8.5 : discovered ? 6 : 3.8}
                            fill={discovered ? c.accentHex : '#334155'}
                            fillOpacity={discovered ? 0.28 : 0.32}
                            stroke={tracked ? '#ffffff' : discovered ? c.accentHex : '#64748b'}
                            strokeWidth={tracked ? '2' : '1.2'}
                          />
                          <circle
                            cx={cx}
                            cy={cy}
                            r={tracked ? 3.2 : discovered ? 2.4 : 1.6}
                            fill={discovered ? c.accentHex : '#64748b'}
                          />
                          {discovered && (
                            <text
                              x={cx}
                              y={cy - 11}
                              textAnchor="middle"
                              fontSize="7.6"
                              fontWeight="700"
                              fill="#f1f5f9"
                              paintOrder="stroke"
                              stroke="#081020"
                              strokeWidth="2.2"
                            >
                              {c.name.replace('The ', '')}
                            </text>
                          )}
                        </g>
                      );
                    })}
                  </svg>

                  {/* Tracked Bearing Readout */}
                  {summary.trackedConstellation ? (
                    <div
                      data-testid="veil-tracked-bearing-card"
                      className="w-full mt-3 p-2.5 rounded bg-[#12223d] border border-[#67e8f9]/45 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-bold text-[#ffd86b]">
                          Locked: {summary.trackedConstellation.name}
                        </span>
                        <span
                          className={`font-mono-num font-bold text-[11px] px-1.5 py-0.5 rounded ${
                            summary.trackedConstellation.aligned
                              ? 'bg-[#14532d] text-[#86efac]'
                              : 'bg-[#1e293b] text-[#7ef2ff]'
                          }`}
                        >
                          {summary.trackedConstellation.aligned
                            ? 'ALIGNED'
                            : `${summary.trackedConstellation.headingDeltaDeg > 0 ? 'Starboard' : 'Port'} ${Math.abs(summary.trackedConstellation.headingDeltaDeg)}°`}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#cfe4f7] mt-1">
                        Bearing{' '}
                        <strong className="font-mono-num text-[#ffd86b]">
                          {String(summary.trackedConstellation.guideBearingDeg).padStart(3, '0')}°
                        </strong>{' '}
                        toward <strong>{summary.trackedConstellation.targetName}</strong> ({summary.trackedConstellation.distanceMeters}m)
                      </div>
                      <button
                        type="button"
                        onClick={() => onTrackConstellation(null)}
                        className="mt-2 w-full py-1 rounded bg-[#1c2b45] hover:bg-[#273c61] border border-[#67e8f9]/30 text-[11px] font-semibold text-[#d6e9f8] cursor-pointer"
                      >
                        Clear Locked Bearing
                      </button>
                    </div>
                  ) : (
                    <p className="text-[11px] text-[#9eb7cf] text-center mt-2">
                      Select a charted constellation on the right to project its live sailing bearing onto your HUD compass.
                    </p>
                  )}
                </div>

                {/* Lunar Phase & Tidal Chronometer */}
                <div className="rounded-lg bg-[#101c30] border border-[#c89a4d]/35 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-bold text-[#ffd86b]">
                      Lunar &amp; Tidal Chronometer
                    </span>
                    <span className="font-mono-num text-[11px] text-[#8beeff]">
                      {summary.tide.waterOffsetMeters >= 0 ? '+' : ''}
                      {summary.tide.waterOffsetMeters.toFixed(2)}m Tide
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="p-2 rounded bg-[#0a1324] border border-[#67e8f9]/20">
                      <div className="text-[#8ea8c2]">Moon Phase</div>
                      <div className="font-semibold text-[#e8f6ff]">{summary.moonPhase.label}</div>
                    </div>
                    <div className="p-2 rounded bg-[#0a1324] border border-[#67e8f9]/20">
                      <div className="text-[#8ea8c2]">Tide State</div>
                      <div className="font-semibold text-[#7ef2ff]">{summary.tide.label}</div>
                    </div>
                  </div>
                  <div className="text-[11px] text-[#c7d9ea] space-y-0.5">
                    <div>
                      Low-Tide Sea Caves:{' '}
                      <strong className={summary.tide.lowTidePassagesOpen ? 'text-[#86efac]' : 'text-[#fca5a5]'}>
                        {summary.tide.lowTidePassagesOpen ? 'OPEN NOW' : `Submerged (~${summary.tide.hoursToNextLowTide}h)`}
                      </strong>
                    </div>
                    <div>
                      High-Tide Reef Channels:{' '}
                      <strong className={summary.tide.highTideChannelsOpen ? 'text-[#86efac]' : 'text-[#fcd34d]'}>
                        {summary.tide.highTideChannelsOpen ? 'NAVIGABLE NOW' : `Shallow (~${summary.tide.hoursToNextHighTide}h)`}
                      </strong>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 pt-1">
                    <button
                      type="button"
                      data-testid="veil-wait-low-tide"
                      onClick={() => onWaitForTide(3.0, 'Low Tide (03:00)')}
                      className="py-1.5 px-2 rounded bg-[#163047] hover:bg-[#1e4363] border border-[#67e8f9]/40 text-[10px] font-semibold text-[#cfefff] cursor-pointer"
                    >
                      Wait Low Tide
                    </button>
                    <button
                      type="button"
                      data-testid="veil-wait-high-tide"
                      onClick={() => onWaitForTide(9.0, 'High Tide (09:00)')}
                      className="py-1.5 px-2 rounded bg-[#163047] hover:bg-[#1e4363] border border-[#67e8f9]/40 text-[10px] font-semibold text-[#cfefff] cursor-pointer"
                    >
                      Wait High Tide
                    </button>
                    <button
                      type="button"
                      data-testid="veil-wait-night"
                      onClick={() => onWaitForTide(22.0, 'Starlit Night (22:00)')}
                      className="py-1.5 px-2 rounded bg-[#1c2345] hover:bg-[#293363] border border-[#a5b4fc]/45 text-[10px] font-semibold text-[#e0e7ff] cursor-pointer"
                    >
                      Wait Night Sky
                    </button>
                  </div>
                </div>
              </div>

              {/* Right: 6 Constellations Star Chart Catalog */}
              <div className="lg:col-span-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-[#ffd86b] tracking-wide">
                    Charted Constellations ({summary.discoveredConstellationsCount}/{summary.totalConstellations})
                  </h3>
                  <span className="text-[11px] text-[#9eb7cf]">
                    Magnetic compasses drift in the Veil — steer by stars
                  </span>
                </div>
                {CONSTELLATION_ORDER.map((cid) => {
                  const spec = VEIL_CONSTELLATIONS[cid];
                  const discovered = veil.discoveredConstellations.includes(cid);
                  const tracked = veil.trackedConstellationId === cid;
                  const liveBearing = Math.round(
                    computeWorldBearingDeg(hud.playerX, hud.playerZ, spec.targetX, spec.targetZ),
                  );
                  const liveDist = Math.round(Math.hypot(spec.targetX - hud.playerX, spec.targetZ - hud.playerZ));
                  return (
                    <div
                      key={cid}
                      data-testid={`veil-constellation-${cid}`}
                      className={`p-3.5 rounded-lg border ${
                        tracked
                          ? 'bg-[#142744] border-[#67e8f9]/80'
                          : discovered
                            ? 'bg-[#121d30] border-[#c89a4d]/30'
                            : 'bg-[#0c1220] border-[#334155]/50 opacity-80'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: discovered ? spec.accentHex : '#64748b' }}
                            />
                            <span className="font-display text-sm font-bold text-[#f4f8ff]">
                              {discovered ? spec.name : 'Uncharted Constellation'}
                            </span>
                            <span className="text-[11px] text-[#9ab4ce]">
                              {discovered ? `· ${spec.subtitle}` : '· Recover Star-Chart Fragments or Explore Veil'}
                            </span>
                          </div>
                          <p className="text-xs text-[#c7d7e8] mt-1 leading-relaxed">
                            {discovered
                              ? spec.navigationClue
                              : 'Follow earlier star-lanes or restore Veil lighthouses to record this constellation.'}
                          </p>
                          {discovered && (
                            <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[11px] font-mono-num text-[#8beeff]">
                              <span>Target: {spec.targetName}</span>
                              <span>Bearing: {String(liveBearing).padStart(3, '0')}°</span>
                              <span>Distance: {liveDist}m</span>
                            </div>
                          )}
                        </div>
                        {discovered && (
                          <button
                            type="button"
                            data-testid={`veil-lock-${cid}`}
                            onClick={() => onTrackConstellation(tracked ? null : cid)}
                            className={`px-3 py-1.5 rounded text-xs font-bold shrink-0 cursor-pointer ${
                              tracked
                                ? 'bg-[#67e8f9] text-[#081224]'
                                : 'bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08]'
                            }`}
                          >
                            {tracked ? 'Tracking' : 'Lock Bearing'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: 6-CHAPTER CAMPAIGN & 5 CHARACTERS */}
          {tab === 'campaign' && (
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
              {/* Chapters List */}
              <div className="lg:col-span-3 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-bold text-[#ffd86b]">
                    The Cartographer&apos;s Last Light
                  </h3>
                  <span className="text-xs font-mono-num text-[#8beeff]">
                    {veil.completedChapters.length} / 6 Chapters Complete
                  </span>
                </div>
                {VEIL_CAMPAIGN_CHAPTERS.map((ch) => {
                  const completed = veil.completedChapters.includes(ch.chapterNumber);
                  const active = veil.currentChapter === ch.chapterNumber;
                  return (
                    <div
                      key={ch.id}
                      className={`p-3.5 rounded-lg border ${
                        completed
                          ? 'bg-[#102421] border-[#34d399]/45'
                          : active
                            ? 'bg-[#13223b] border-[#ffd86b]/65'
                            : 'bg-[#101829] border-[#334155]/45'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[#f7e7c6]">
                          Ch.{ch.chapterNumber}: {ch.title}
                        </span>
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider ${
                            completed ? 'text-[#6ee7b7]' : active ? 'text-[#ffd86b]' : 'text-[#94a3b8]'
                          }`}
                        >
                          {completed ? 'Completed' : active ? 'Active' : 'Upcoming'}
                        </span>
                      </div>
                      <p className="text-xs text-[#bdd0e3] mt-1">{ch.summary}</p>
                      <div className="mt-2 space-y-1">
                        {ch.objectives.map((obj) => {
                          const done = veil.completedObjectiveIds.includes(obj.id);
                          return (
                            <div key={obj.id} className="flex items-start gap-2 text-xs">
                              <span className={done ? 'text-[#6ee7b7] font-bold' : 'text-[#ffd86b]'}>
                                {done ? '✓' : '○'}
                              </span>
                              <div className="min-w-0">
                                <div className={done ? 'line-through text-[#8ca3b8]' : 'text-[#eef5fc] font-medium'}>
                                  {obj.title}
                                </div>
                                {!done && <div className="text-[11px] text-[#9bb3cb]">{obj.hint}</div>}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      <div className="mt-2 pt-2 border-t border-[#c89a4d]/20 text-[11px] text-[#ffd86b]">
                        Reward: +{ch.rewardGold}g · +{ch.rewardXp} XP · {ch.rewardSummary}
                      </div>
                    </div>
                  );
                })}

                {/* Chapter 6 Final Narrative Decision */}
                <div className="p-4 rounded-lg bg-[#161c33] border border-[#f5c542]/55 space-y-2.5">
                  <div className="font-display text-sm font-bold text-[#ffe59c]">
                    Chapter 6 Final Decision: Fate of the Ancient Star-Charts
                  </div>
                  {veil.endingChoice ? (
                    <p className="text-xs text-[#86efac]">
                      Decision Sealed: <strong>{veil.endingChoice.replace(/_/g, ' ')}</strong>. Alden Thorne&apos;s legacy now shapes the Seven Seas.
                    </p>
                  ) : (
                    <>
                      <p className="text-xs text-[#c7d7e8]">
                        Once you reach the Sanctum of the Last Light (Chapter 6), decide how the First Dynasty celestial routes will shape the future:
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {(
                          [
                            ['share_free_seas', 'Publish to Free Ports', '+22 Free Sailors Rep'],
                            ['entrust_dynasty_archive', 'Entrust to Archive', '+24 Abyssal Order Rep'],
                            ['seal_the_veil', 'Seal the Outer Veil', '+12 Golden Trade Rep'],
                          ] as const
                        ).map(([choiceId, title, effect]) => (
                          <button
                            key={choiceId}
                            type="button"
                            disabled={veil.currentChapter < 6 && veil.completedChapters.length < 5}
                            onClick={() => onChooseEnding(choiceId)}
                            className="p-2.5 rounded text-left bg-[#1d2847] hover:bg-[#2a3a66] disabled:opacity-45 disabled:cursor-not-allowed border border-[#ffd86b]/45 cursor-pointer"
                          >
                            <div className="text-xs font-bold text-[#ffe59c]">{title}</div>
                            <div className="text-[10px] text-[#9fd7f5] mt-0.5">{effect}</div>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Right: 5 Expedition Characters */}
              <div className="lg:col-span-2 space-y-3">
                <h3 className="font-display text-base font-bold text-[#ffd86b]">
                  Expedition Characters ({veil.metCharacters.length}/5 Met)
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {VEIL_CHARACTER_ORDER.map((cid) => {
                    const c = VEIL_CHARACTERS[cid];
                    const met = veil.metCharacters.includes(cid);
                    return (
                      <button
                        key={cid}
                        type="button"
                        data-testid={`veil-char-tab-${cid}`}
                        onClick={() => setSelectedCharId(cid)}
                        className={`px-2.5 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                          selectedCharId === cid
                            ? 'bg-[#c98f2e] text-[#140e08]'
                            : 'bg-[#142038] text-[#d6e4f2] border border-[#67e8f9]/25 hover:bg-[#1e3154]'
                        }`}
                      >
                        {VEIL_CHAR_SHORT_LABELS[cid]} {met ? '✓' : ''}
                      </button>
                    );
                  })}
                </div>

                <div className="p-4 rounded-lg bg-[#121e33] border border-[#67e8f9]/35 space-y-2.5">
                  <div>
                    <div className="font-display text-base font-bold text-[#f7e7c6]">
                      {selectedChar.name}
                    </div>
                    <div className="text-xs text-[#8beeff]">{selectedChar.title}</div>
                    <div className="text-[11px] text-[#9eb5cc] mt-0.5">
                      Demeanor: {selectedChar.personality} · Location: {selectedChar.locationLabel} ({selectedChar.x}, {selectedChar.z})
                    </div>
                  </div>
                  <p className="text-xs text-[#e5eef7] italic leading-relaxed p-3 rounded bg-[#0a1324] border border-[#c89a4d]/25">
                    &ldquo;{activeDialogue}&rdquo;
                  </p>
                  <p className="text-[11px] text-[#aebfd1]">{selectedChar.loreNote}</p>
                  <button
                    type="button"
                    data-testid={`veil-talk-${selectedCharId}`}
                    onClick={() => onTalkCharacter(selectedCharId)}
                    className="w-full py-2 rounded bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-bold text-xs cursor-pointer"
                  >
                    Speak / Hail {selectedChar.name}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: PUZZLES, ACTIVITIES & WORLD ENCOUNTERS */}
          {tab === 'expeditions' && (
            <div className="space-y-5">
              {/* Celestial Puzzles Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Starfall Atoll 3-Pillar Puzzle */}
                <div className="p-4 rounded-lg bg-[#121e33] border border-[#67e8f9]/40 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-bold text-[#ffd86b]">
                      Starfall Atoll Celestial Pillars
                    </span>
                    <span className="text-[11px] font-mono-num text-[#8beeff]">
                      {veil.starfallPuzzle.solved ? 'SOLVED' : `${starfallDist}m away`}
                    </span>
                  </div>
                  <p className="text-xs text-[#c7d7e8]">
                    Align the three engraved basalt pillars to match First Dynasty solstice notation: <strong>Horizon 1 · Zenith 3 · Tide 2</strong>.
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {([0, 1, 2] as const).map((idx) => (
                      <button
                        key={idx}
                        type="button"
                        data-testid={`veil-starfall-pillar-${idx}`}
                        disabled={veil.starfallPuzzle.solved}
                        onClick={() => onRotateStarfallPillar(idx)}
                        className="p-2.5 rounded bg-[#0c1629] hover:bg-[#192b4d] disabled:opacity-60 border border-[#67e8f9]/40 text-center cursor-pointer"
                      >
                        <div className="text-[10px] text-[#9eb5cc]">{PILLAR_LABELS[idx]}</div>
                        <div className="font-mono-num text-sm font-bold text-[#ffd86b] mt-0.5">
                          {NOTCH_NAMES[veil.starfallPuzzle.pillars[idx]]}
                        </div>
                        <div className="text-[10px] text-[#7ef2ff] mt-0.5">Rotate +1</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Astral Observatory Orrery Mechanism */}
                <div className="p-4 rounded-lg bg-[#121e33] border border-[#f5c542]/40 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-bold text-[#ffe59c]">
                      Grand Astral Orrery Mechanism
                    </span>
                    <span className="text-[11px] font-mono-num text-[#8beeff]">
                      {veil.observatoryMechanism.solved ? 'ALIGNED' : `${observatoryDist}m away`}
                    </span>
                  </div>
                  <p className="text-xs text-[#c7d7e8]">
                    Rotate the three brass celestial rings inside the Observatory dome to <strong>Horizon 2 · Eclipse 0 · Zenith 3</strong>.
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {([0, 1, 2] as const).map((idx) => (
                      <button
                        key={idx}
                        type="button"
                        data-testid={`veil-orrery-dial-${idx}`}
                        disabled={veil.observatoryMechanism.solved}
                        onClick={() => onRotateObservatoryDial(idx)}
                        className="p-2.5 rounded bg-[#0c1629] hover:bg-[#192b4d] disabled:opacity-60 border border-[#f5c542]/40 text-center cursor-pointer"
                      >
                        <div className="text-[10px] text-[#9eb5cc]">{DIAL_LABELS[idx]}</div>
                        <div className="font-mono-num text-sm font-bold text-[#ffe59c] mt-0.5">
                          {NOTCH_NAMES[veil.observatoryMechanism.dials[idx]]}
                        </div>
                        <div className="text-[10px] text-[#7ef2ff] mt-0.5">Turn Ring</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* 3 Veil World Encounters */}
              <div>
                <h3 className="font-display text-sm font-bold text-[#ffd86b] mb-2">
                  Veil of Stars World Encounters
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {(['starless_fleet', 'tidal_guardian', 'rival_expedition'] as VeilEncounterId[]).map((encId) => {
                    const enc = VEIL_ENCOUNTERS[encId];
                    const dist = Math.round(Math.hypot(hud.playerX - enc.x, hud.playerZ - enc.z));
                    const statusLabel =
                      encId === 'starless_fleet'
                        ? veil.starlessFleetDefeatedCount > 0
                          ? `Defeated (${veil.starlessFleetDefeatedCount}x)`
                          : 'Active at Sea'
                        : encId === 'tidal_guardian'
                          ? veil.tidalGuardianDefeatedCount > 0
                            ? `Defeated (${veil.tidalGuardianDefeatedCount}x)`
                            : 'Patrolling Moonwake'
                          : veil.rivalExpeditionOutcome !== 'unresolved'
                            ? `Resolved (${veil.rivalExpeditionOutcome})`
                            : 'Rival Frigate Active';
                    return (
                      <div
                        key={encId}
                        className="p-3.5 rounded-lg bg-[#121b2e] border border-[#c89a4d]/30 flex flex-col justify-between gap-2"
                      >
                        <div>
                          <div className="font-display text-sm font-bold text-[#f7e7c6]">{enc.name}</div>
                          <div className="text-[11px] text-[#8beeff]">{enc.subtitle} · {dist}m</div>
                          <p className="text-xs text-[#c1d2e3] mt-1">{enc.description}</p>
                        </div>
                        <div className="space-y-1.5 pt-2 border-t border-[#c89a4d]/20">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-[#ffd86b]">+{enc.rewardGold}g · {enc.rewardItem}</span>
                            <span className="font-semibold text-[#86efac]">{statusLabel}</span>
                          </div>
                          {enc.canNegotiate && veil.rivalExpeditionOutcome === 'unresolved' && (
                            <button
                              type="button"
                              data-testid="veil-parley-ravenholt"
                              onClick={() => onResolveEncounter('rival_expedition', 'negotiated')}
                              className="w-full py-1.5 rounded bg-[#1d3e5e] hover:bg-[#27527d] border border-[#67e8f9]/45 text-xs font-semibold text-[#e6f7ff] cursor-pointer"
                            >
                              Diplomatic Parley (Share Observatory Findings)
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 10 Veil Exploration Activity Sites */}
              <div>
                <h3 className="font-display text-sm font-bold text-[#ffd86b] mb-2">
                  Veil Exploration Sites &amp; Tidal Landmarks
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {VEIL_ACTIVITY_SITES.map((site) => {
                    const done = veil.completedActivityIds.includes(site.id);
                    const dist = Math.round(Math.hypot(hud.playerX - site.x, hud.playerZ - site.z));
                    const tideLocked =
                      (site.requiredTide === 'low' && !summary.tide.lowTidePassagesOpen) ||
                      (site.requiredTide === 'high' && !summary.tide.highTideChannelsOpen);
                    return (
                      <div
                        key={site.id}
                        className={`p-3 rounded-lg border flex items-start justify-between gap-3 ${
                          done
                            ? 'bg-[#102421] border-[#34d399]/40'
                            : 'bg-[#111b2e] border-[#67e8f9]/25'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#f7e7c6]">
                            {site.name} {done && <span className="text-[#6ee7b7]">✓</span>}
                          </div>
                          <div className="text-[11px] text-[#8beeff] mt-0.5 capitalize">
                            {site.islandId.replace(/_/g, ' ')} · {dist}m ·{' '}
                            {site.requiredTide === 'low'
                              ? 'Low Tide Only'
                              : site.requiredTide === 'high'
                                ? 'High Tide Channel'
                                : 'Any Tide'}
                          </div>
                          <div className="text-[11px] text-[#bfd0e0] mt-0.5">{site.description}</div>
                        </div>
                        {!done && (
                          <button
                            type="button"
                            disabled={tideLocked || dist > 55}
                            onClick={() => onCompleteActivity(site.id)}
                            title={
                              tideLocked
                                ? 'Wait for the required tide window in the Astral Chronometer.'
                                : dist > 55
                                  ? 'Sail or walk within 55m of this site to investigate.'
                                  : 'Investigate this site'
                            }
                            className="px-2.5 py-1.5 rounded bg-[#c98f2e] hover:bg-[#dfa43f] disabled:bg-[#1f2937] disabled:text-[#94a3b8] disabled:cursor-not-allowed text-[#140e08] text-[11px] font-bold shrink-0 cursor-pointer"
                          >
                            {tideLocked ? 'Tide Lock' : dist > 55 ? `${dist}m` : 'Inspect'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: HIDDEN ISLANDS, GEAR, SOLO CHALLENGES, GUILD VOYAGES & LORE */}
          {tab === 'rewards' && (
            <div className="space-y-5">
              {/* Hidden Islands Discovery Grid */}
              <div>
                <h3 className="font-display text-sm font-bold text-[#ffd86b] mb-2">
                  Hidden Islands of The Veil of Stars ({summary.discoveredHiddenCount}/4)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {VEIL_ISLAND_IDS.map((islId) => {
                    const spec = VEIL_HIDDEN_DISCOVERIES[islId];
                    const found = veil.discoveredHiddenIslands.includes(islId);
                    return (
                      <div
                        key={islId}
                        className={`p-3.5 rounded-lg border ${
                          found
                            ? 'bg-[#10262b] border-[#67e8f9]/55'
                            : 'bg-[#101829] border-[#334155]/55'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-bold text-[#f7e7c6]">
                            {found ? spec.name : 'Uncharted Veil Island'}
                          </span>
                          <span className={`text-[11px] font-semibold ${found ? 'text-[#6ee7b7]' : 'text-[#94a3b8]'}`}>
                            {found ? 'Charted' : 'Hidden'}
                          </span>
                        </div>
                        <p className="text-xs text-[#c5d6e6] mt-1">
                          {found
                            ? `Discovered via ${(veil.discoveryMethods[islId] ?? 'exploration').replace(/_/g, ' ')} · +${spec.rewardGold}g / +${spec.rewardXp} XP`
                            : spec.clueText}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* V19 Celestial Equipment */}
              <div>
                <h3 className="font-display text-sm font-bold text-[#ffd86b] mb-2">
                  Veil Exploration Ship Equipment
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {VEIL_EQUIPMENT_IDS.map((eqId) => {
                    const eq = SHIP_EQUIPMENT_CATALOG[eqId];
                    const owned = hud.progression.meridian.ownedEquipment.includes(eqId);
                    return (
                      <div
                        key={eqId}
                        className={`p-3 rounded-lg border ${
                          owned
                            ? 'bg-[#122638] border-[#67e8f9]/50'
                            : 'bg-[#0f1726] border-[#334155]/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#f4f8ff]">{eq.name}</span>
                          <span className={`text-[10px] font-bold ${owned ? 'text-[#6ee7b7]' : 'text-[#fcd34d]'}`}>
                            {owned ? 'Equipped' : `${eq.cost}g / Campaign`}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#9eb7cf] mt-1">{eq.statSummary}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Solo Challenges vs V18 Cooperative Guild Voyages */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-[#111c30] border border-[#c89a4d]/35 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm font-bold text-[#ffd86b]">
                      Solo Expedition Challenges
                    </h3>
                    <span className="text-[10px] uppercase tracking-wider text-[#9eb7cf]">
                      Single-Player / Offline
                    </span>
                  </div>
                  {VEIL_SOLO_CHALLENGES.map((ch) => {
                    const claimed = veil.completedSoloChallengeIds.includes(ch.id);
                    const ready = !claimed && ch.isComplete(veil);
                    return (
                      <div
                        key={ch.id}
                        className="p-2.5 rounded bg-[#0a1324] border border-[#67e8f9]/20 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#f7e7c6]">{ch.title}</div>
                          <div className="text-[11px] text-[#b8cce0]">{ch.requirementText}</div>
                          <div className="text-[10px] text-[#ffd86b] mt-0.5">
                            +{ch.rewardGold}g · +{ch.rewardXp} XP
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!ready}
                          onClick={() => onClaimSoloChallenge(ch.id)}
                          className="px-2.5 py-1.5 rounded bg-[#c98f2e] hover:bg-[#dfa43f] disabled:bg-[#1e293b] disabled:text-[#94a3b8] disabled:cursor-not-allowed text-[#140e08] text-[11px] font-bold shrink-0 cursor-pointer"
                        >
                          {claimed ? 'Claimed' : ready ? 'Claim' : 'In Progress'}
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="p-4 rounded-lg bg-[#112233] border border-[#67e8f9]/40 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-sm font-bold text-[#8beeff]">
                        Cooperative Guild Voyages (V18 Community)
                      </h3>
                      <span className="text-[10px] uppercase tracking-wider text-[#6ee7b7]">
                        Server-Verified
                      </span>
                    </div>
                    <p className="text-xs text-[#c7d9ea] mt-1.5 leading-relaxed">
                      Pirate Guilds can launch two new cooperative Veil of Stars Guild Voyages in the Community Hub:
                    </p>
                    <ul className="mt-2 space-y-1.5 text-xs text-[#e3f2ff]">
                      <li>
                        <strong>• Celestial Star-Lane Expedition:</strong> Chart 3 Veil star-lanes together (+620g · +185 Guild XP).
                      </li>
                      <li>
                        <strong>• Veil Lighthouse Restoration:</strong> Restore 2 ancient navigation beacons across the Veil (+540g · +165 Guild XP).
                      </li>
                    </ul>
                  </div>
                  {onOpenCommunity && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenCommunity();
                      }}
                      className="w-full py-2 rounded bg-[#1b4a68] hover:bg-[#246187] border border-[#67e8f9]/55 text-xs font-bold text-[#ecfeff] cursor-pointer"
                    >
                      Open Community &amp; Guild Voyages [8]
                    </button>
                  )}
                </div>
              </div>

              {/* Unlocked Veil Lore */}
              <div>
                <h3 className="font-display text-sm font-bold text-[#ffd86b] mb-2">
                  Veil Cartography Lore ({veil.unlockedLoreIds.length}/{Object.keys(VEIL_LORE_ENTRIES).length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {Object.values(VEIL_LORE_ENTRIES).map((entry) => {
                    const unlocked = veil.unlockedLoreIds.includes(entry.id);
                    return (
                      <div
                        key={entry.id}
                        className="p-3 rounded-lg bg-[#10192b] border border-[#c89a4d]/25"
                      >
                        <div className="text-xs font-bold text-[#ffe59c]">
                          {unlocked ? entry.title : 'Undiscovered Lore Entry'}
                        </div>
                        <p className="text-[11px] text-[#bfd0e0] mt-1 leading-relaxed">
                          {unlocked
                            ? entry.body
                            : 'Continue The Cartographer’s Last Light campaign to uncover this chronicle.'}
                        </p>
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
