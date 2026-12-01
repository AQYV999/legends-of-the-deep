import React, { useState } from 'react';
import { STORY_WORLD_MARKERS } from '../game/campaignData';
import { ABYSSAL_LAIR, ISLANDS, ISLAND_SITES, TREASURE_SPOTS } from '../game/constants';
import {
  ABYSS_BIOME_ORDER,
  ABYSS_BIOMES,
  ABYSS_BOSS_ORDER,
  ABYSS_BOSSES,
  ABYSS_SHIPWRECKS,
  DIVING_BELL_STATIONS,
} from '../game/abyss';
import {
  REGION_ORDER,
  UNDERWATER_RELICS,
  UNDERWATER_SITES,
  WORLD_REGIONS,
} from '../game/frontier';
import {
  POLITICAL_CONFLICTS,
  POLITICAL_POWERS,
  SEVEN_SEA_ORDER,
  SEVEN_SEAS,
  SEVEN_SEAS_LEADERS,
  SEVEN_SEAS_TRADE_CONTRACTS,
} from '../game/sevenSeas';
import type { SevenSeaId } from '../game/sevenSeasTypes';
import { TRADE_GOODS } from '../game/society';
import type { HudSnapshot, RegionId, TreasureMapItem } from '../game/types';
import { VEIL_HIDDEN_DISCOVERIES, VEIL_ISLAND_IDS } from '../game/veilOfStars';
import type { NetPlayerState, NetShipState } from '../shared/multiplayerTypes';

interface WorldMapModalProps {
  hud: HudSnapshot;
  remoteShips?: NetShipState[];
  remotePlayers?: NetPlayerState[];
  selfPlayerId?: string | null;
  onClose: () => void;
}

type MapLayer = 'all' | 'political' | RegionId;

interface MapViewport {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

const LAYER_TABS: Array<{ id: MapLayer; label: string }> = [
  { id: 'all', label: 'All World' },
  { id: 'political', label: 'Seven Seas (Political)' },
  { id: 'core_archipelago', label: 'Core Sea' },
  { id: 'shattered_archipelago', label: 'Shattered Isles' },
  { id: 'crownfall_coast', label: 'Crownfall' },
  { id: 'sunken_kingdom', label: 'Sunken (Underwater)' },
  { id: 'ashen_frontier', label: 'Ashen Frontier' },
  { id: 'far_meridian', label: 'Far Meridian' },
  { id: 'veil_of_stars', label: 'Veil of Stars' },
];

const LAYER_VIEWPORTS: Record<MapLayer, MapViewport> = {
  all: { minX: -640, maxX: 1260, minZ: -240, maxZ: 1320 },
  political: { minX: -640, maxX: 1260, minZ: -240, maxZ: 1320 },
  core_archipelago: { minX: -300, maxX: 310, minZ: -110, maxZ: 380 },
  shattered_archipelago: { minX: 300, maxX: 770, minZ: -120, maxZ: 360 },
  crownfall_coast: { minX: -660, maxX: -240, minZ: -250, maxZ: 120 },
  sunken_kingdom: { minX: 55, maxX: 470, minZ: 295, maxZ: 785 },
  ashen_frontier: { minX: -600, maxX: -220, minZ: 300, maxZ: 610 },
  far_meridian: { minX: -480, maxX: 540, minZ: 650, maxZ: 1320 },
  veil_of_stars: { minX: 600, maxX: 1260, minZ: 430, maxZ: 1080 },
};

const ISLAND_PATHS: Record<string, string> = {
  tortuga: 'M -24,-8 C -20,-24 8,-26 22,-12 C 28,-2 22,16 10,22 C -6,26 -26,14 -24,-8 Z',
  skull_island: 'M -26,-4 C -22,-26 10,-28 26,-10 C 30,6 20,24 2,26 C -16,24 -28,12 -26,-4 Z',
  forgotten_fortress: 'M -28,-8 C -18,-28 12,-26 28,-8 C 30,12 14,28 -8,26 C -24,22 -30,8 -28,-8 Z',
  misty_island: 'M -22,-10 C -10,-26 16,-24 24,-6 C 26,10 12,24 -6,22 C -22,20 -28,6 -22,-10 Z',
  palm_haven: 'M -24,-6 C -16,-22 14,-24 26,-8 C 28,10 12,22 -8,20 C -24,18 -28,4 -24,-6 Z',
  skull_reach: 'M -26,-10 C -14,-26 18,-22 26,-4 C 24,14 8,24 -12,22 C -26,18 -30,2 -26,-10 Z',
  verdant_ruins: 'M -22,-14 C -4,-28 20,-20 26,-2 C 24,16 6,26 -14,20 C -26,14 -28,-2 -22,-14 Z',
  whispering_cove: 'M -25,-6 C -14,-24 12,-24 24,-10 C 20,6 26,18 6,24 C -14,26 -28,12 -25,-6 Z',
  crownfall: 'M -34,-12 C -24,-32 18,-34 34,-14 C 38,8 22,30 -8,30 C -30,28 -40,8 -34,-12 Z',
  ashen_frontier: 'M -28,-12 C -14,-30 16,-28 28,-8 C 32,12 16,28 -10,26 C -28,22 -34,4 -28,-12 Z',
  new_haven: 'M -26,-8 C -16,-26 14,-26 28,-10 C 30,8 14,24 -10,22 C -26,20 -32,4 -26,-8 Z',
  stormglass_island: 'M -22,-14 C -4,-30 22,-22 26,-2 C 22,18 4,28 -16,22 C -28,16 -30,-2 -22,-14 Z',
  frostbound_coast: 'M -30,-8 C -18,-26 16,-24 30,-6 C 28,14 10,26 -14,24 C -30,20 -36,4 -30,-8 Z',
  last_horizon: 'M -24,-12 C -8,-28 18,-26 26,-6 C 24,14 8,26 -12,24 C -26,18 -30,0 -24,-12 Z',
  starfall_atoll: 'M -24,-10 C -12,-26 16,-24 24,-6 C 22,14 8,24 -12,22 C -26,16 -30,2 -24,-10 Z',
  moonwake_island: 'M -26,-8 C -10,-26 18,-22 26,-4 C 24,16 4,26 -14,22 C -28,16 -32,0 -26,-8 Z',
  broken_constellation: 'M -22,-14 C -6,-26 16,-20 26,-2 C 20,16 2,26 -16,18 C -28,10 -28,-4 -22,-14 Z',
  astral_observatory: 'M -26,-10 C -12,-28 18,-26 28,-6 C 26,14 10,28 -12,24 C -28,18 -32,2 -26,-10 Z',
};

export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  hud,
  remoteShips = [],
  remotePlayers = [],
  selfPlayerId = null,
  onClose,
}) => {
  const [layer, setLayer] = useState<MapLayer>('all');
  const [selectedPoliticalSea, setSelectedPoliticalSea] = useState<SevenSeaId>(
    hud.sevenSeas.currentSeaId,
  );
  const [selectedMap, setSelectedMap] = useState<TreasureMapItem | null>(
    hud.progression.maps.find((m) => !m.completed) ?? hud.progression.maps[0] ?? null,
  );

  const isUnderwaterView = layer === 'sunken_kingdom';
  const isPoliticalView = layer === 'political';
  const vp = LAYER_VIEWPORTS[layer];
  const svgW = 580;
  const svgH = 440;
  const padX = 28;
  const padY = 26;

  const toSvg = (wx: number, wz: number) => ({
    sx: padX + ((wx - vp.minX) / Math.max(1, vp.maxX - vp.minX)) * (svgW - padX * 2),
    sy: svgH - padY - ((wz - vp.minZ) / Math.max(1, vp.maxZ - vp.minZ)) * (svgH - padY * 2),
  });
  const scaleRadius = (worldR: number) =>
    (worldR / Math.max(1, vp.maxX - vp.minX)) * (svgW - padX * 2);

  const playerPt = toSvg(hud.playerX, hud.playerZ);
  const shipPt = toSvg(hud.shipX, hud.shipZ);
  const lairPt = toSvg(ABYSSAL_LAIR.x, ABYSSAL_LAIR.z);

  const selectedSpot = selectedMap
    ? TREASURE_SPOTS.find((s) => s.id === selectedMap.spotId) ?? null
    : null;
  const spotPt = selectedSpot ? toSvg(selectedSpot.x, selectedSpot.z) : null;
  const spotDistMeters = selectedSpot
    ? Math.round(Math.hypot(selectedSpot.x - hud.playerX, selectedSpot.z - hud.playerZ))
    : null;
  const shipHeadingDeg = (hud.shipHeading * 180) / Math.PI;
  const islandScale = layer === 'all' || layer === 'political' ? 0.56 : 1.05;

  const inView = (pt: { sx: number; sy: number }, margin = 42) =>
    pt.sx >= -margin && pt.sx <= svgW + margin && pt.sy >= -margin && pt.sy <= svgH + margin;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060d14]/84 p-4">
      <div className="parchment-panel rounded-lg w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-[#c89a4d]/35 gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#f7e5be] tracking-wide">
              Frontier Sea Chart &amp; Bathymetric Atlas
            </h2>
            <p className="text-xs text-[#cbbca1] mt-0.5">
              7 Regions · 18 Islands (4 Hidden Veil Isles) · 5 Abyss Biomes · Switch layers to chart Veil star-lanes &amp; deep ruins
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer shrink-0"
          >
            Close Chart [M]
          </button>
        </div>

        {/* Region Layer Selector */}
        <div className="px-6 py-2.5 bg-[#18120d] border-b border-[#c89a4d]/25 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {LAYER_TABS.map((t) => {
              const unlocked =
                t.id === 'all' ||
                t.id === 'political' ||
                hud.progression.frontier.unlockedRegions.includes(t.id);
              const active = layer === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  data-map-layer={t.id}
                  onClick={() => setLayer(t.id)}
                  className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                    active
                      ? t.id === 'sunken_kingdom'
                        ? 'bg-[#1a7f96] text-[#ecfeff]'
                        : t.id === 'political'
                          ? 'bg-[#e2b45c] text-[#140e08]'
                          : 'bg-[#c98f2e] text-[#140e08]'
                      : 'bg-[#211912] text-[#d6c8af] border border-[#c89a4d]/30 hover:bg-[#2d2218]'
                  }`}
                >
                  {t.label}
                  {!unlocked && ' (Locked)'}
                </button>
              );
            })}
          </div>
          <span className="text-[11px] text-[#8adbf9] font-semibold">
            Current Region: {hud.currentRegionName}
          </span>
        </div>

        {/* Chart + Treasure Map Clues Split */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-0 flex-1 overflow-y-auto">
          {/* Interactive Multi-Region Sea Chart SVG */}
          <div className="lg:col-span-2 p-4 flex flex-col items-center justify-start lg:sticky lg:top-0 self-start bg-[#15110d]">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full h-auto rounded border border-[#9d753b]/60 shadow-inner"
              role="img"
              aria-label="Frontier World Nautical Chart"
            >
              <defs>
                <radialGradient id="parchmentGlow" cx="50%" cy="50%" r="65%">
                  <stop offset="0%" stopColor="#e3cf9f" />
                  <stop offset="100%" stopColor="#c5aa78" />
                </radialGradient>
                <radialGradient id="sunkenGlow" cx="50%" cy="50%" r="70%">
                  <stop offset="0%" stopColor="#144b61" />
                  <stop offset="100%" stopColor="#092130" />
                </radialGradient>
              </defs>

              {/* Base Layer: Aged Parchment OR Deep Bathymetric Chart */}
              <rect
                width={svgW}
                height={svgH}
                fill={isUnderwaterView ? 'url(#sunkenGlow)' : 'url(#parchmentGlow)'}
              />
              <rect
                x="8"
                y="8"
                width={svgW - 16}
                height={svgH - 16}
                fill="none"
                stroke={isUnderwaterView ? '#3bbad4' : '#7a582e'}
                strokeOpacity={isUnderwaterView ? '0.6' : '1'}
                strokeWidth="1.6"
              />
              <rect
                x="13"
                y="13"
                width={svgW - 26}
                height={svgH - 26}
                fill="none"
                stroke={isUnderwaterView ? '#3bbad4' : '#7a582e'}
                strokeOpacity="0.32"
                strokeWidth="0.8"
              />

              {/* Rhumb / Bathymetry Grid Lines */}
              {[120, 235, 350, 465].map((x) => (
                <line
                  key={`v${x}`}
                  x1={x}
                  y1="8"
                  x2={x}
                  y2={svgH - 8}
                  stroke={isUnderwaterView ? '#67e8f9' : '#8c6c42'}
                  strokeOpacity={isUnderwaterView ? '0.16' : '0.22'}
                  strokeDasharray="4 4"
                />
              ))}
              {[110, 220, 330].map((y) => (
                <line
                  key={`h${y}`}
                  x1="8"
                  y1={y}
                  x2={svgW - 8}
                  y2={y}
                  stroke={isUnderwaterView ? '#67e8f9' : '#8c6c42'}
                  strokeOpacity={isUnderwaterView ? '0.16' : '0.22'}
                  strokeDasharray="4 4"
                />
              ))}

              {/* Decorative Compass Rose */}
              <g transform={`translate(${svgW - 56}, 58)`} opacity="0.82">
                <circle r="26" fill="none" stroke={isUnderwaterView ? '#67e8f9' : '#5b3e1d'} strokeWidth="1.3" />
                <polygon points="0,-22 4,-4 0,0 -4,-4" fill={isUnderwaterView ? '#fbbf24' : '#8b261d'} />
                <polygon points="0,22 4,4 0,0 -4,4" fill={isUnderwaterView ? '#67e8f9' : '#5b3e1d'} />
                <polygon points="22,0 4,4 0,0 4,-4" fill={isUnderwaterView ? '#67e8f9' : '#5b3e1d'} />
                <polygon points="-22,0 -4,4 0,0 -4,-4" fill={isUnderwaterView ? '#67e8f9' : '#5b3e1d'} />
                <text
                  x="0"
                  y="-28"
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="700"
                  fill={isUnderwaterView ? '#cffafe' : '#5b3e1d'}
                >
                  N
                </text>
              </g>

              {/* Seven Seas Political Layer: 7 Territories, Trade Corridors, Treaties & Conflicts */}
              {isPoliticalView && (
                <g>
                  {/* 7 Territorial Seas */}
                  {SEVEN_SEA_ORDER.map((seaId) => {
                    const sea = SEVEN_SEAS[seaId];
                    const pt = toSvg(sea.centerX, sea.centerZ);
                    const rPx = Math.max(38, Math.min(82, scaleRadius(sea.radius * 0.72)));
                    const isSelected = selectedPoliticalSea === seaId;
                    const power = POLITICAL_POWERS[sea.controllingPowerId];
                    return (
                      <g
                        key={seaId}
                        transform={`translate(${pt.sx}, ${pt.sy})`}
                        data-political-sea={seaId}
                        onClick={() => setSelectedPoliticalSea(seaId)}
                        className="cursor-pointer"
                      >
                        <circle
                          r={rPx}
                          fill={sea.territoryHex}
                          fillOpacity={isSelected ? '0.46' : '0.26'}
                          stroke={isSelected ? '#fff2c2' : sea.accentHex}
                          strokeWidth={isSelected ? '2.6' : '1.5'}
                          strokeDasharray={isSelected ? undefined : '5 3'}
                        />
                        <text
                          x="0"
                          y={-rPx + 13}
                          textAnchor="middle"
                          fontSize="8.2"
                          fontWeight="800"
                          fill="#1b1208"
                          stroke="#f5e7c8"
                          strokeWidth="2.4"
                          paintOrder="stroke"
                        >
                          {sea.numeral}. {sea.name}
                        </text>
                        <text
                          x="0"
                          y={-rPx + 23}
                          textAnchor="middle"
                          fontSize="7"
                          fontWeight="700"
                          fill="#2e1d0c"
                          stroke="#f5e7c8"
                          strokeWidth="2"
                          paintOrder="stroke"
                        >
                          {power.shortName}
                        </text>
                      </g>
                    );
                  })}

                  {/* Interregional Trade Corridor Lines */}
                  <g pointerEvents="none">
                    {SEVEN_SEAS_TRADE_CONTRACTS.map((contract) => {
                      const s1 = SEVEN_SEAS[contract.fromSeaId];
                      const s2 = SEVEN_SEAS[contract.toSeaId];
                      const p1 = toSvg(s1.centerX, s1.centerZ);
                      const p2 = toSvg(s2.centerX, s2.centerZ);
                      return (
                        <line
                          key={contract.id}
                          x1={p1.sx}
                          y1={p1.sy}
                          x2={p2.sx}
                          y2={p2.sy}
                          stroke="#7c4f13"
                          strokeWidth="1.2"
                          strokeOpacity="0.65"
                          strokeDasharray="3 4"
                        />
                      );
                    })}

                    {/* Active Diplomatic Treaty Arcs */}
                    {hud.progression.sevenSeas.treaties
                      .filter((t) => t.active)
                      .map((tr) => {
                        const sA = SEVEN_SEAS[POLITICAL_POWERS[tr.powerA].homeSeaId];
                        const sB = SEVEN_SEAS[POLITICAL_POWERS[tr.powerB].homeSeaId];
                        const pA = toSvg(sA.centerX, sA.centerZ);
                        const pB = toSvg(sB.centerX, sB.centerZ);
                        return (
                          <line
                            key={tr.id}
                            x1={pA.sx}
                            y1={pA.sy}
                            x2={pB.sx}
                            y2={pB.sy}
                            stroke="#10b981"
                            strokeWidth="2.4"
                            strokeOpacity="0.88"
                          />
                        );
                      })}

                    {/* Unresolved Political Conflict Flashpoint Pins */}
                    {POLITICAL_CONFLICTS.filter(
                      (c) => !hud.progression.sevenSeas.resolvedConflictIds.includes(c.id),
                    ).map((conf) => {
                      const pt = toSvg(conf.x, conf.z);
                      if (!inView(pt, 20)) return null;
                      return (
                        <g key={conf.id} transform={`translate(${pt.sx}, ${pt.sy})`}>
                          <circle r="6" fill="#991b1b" fillOpacity="0.88" stroke="#fecaca" strokeWidth="1.4" />
                          <text
                            x="0"
                            y="2.8"
                            textAnchor="middle"
                            fontSize="8"
                            fontWeight="800"
                            fill="#fff"
                          >
                            !
                          </text>
                        </g>
                      );
                    })}
                  </g>
                </g>
              )}

              {/* Regional Zone Rings (in All World view) */}
              {layer === 'all' &&
                REGION_ORDER.map((rid) => {
                  const reg = WORLD_REGIONS[rid];
                  const pt = toSvg(reg.centerX, reg.centerZ);
                  const rPx = Math.max(36, scaleRadius(reg.radius * 0.85));
                  const unlocked = hud.progression.frontier.unlockedRegions.includes(rid);
                  return (
                    <g key={rid} transform={`translate(${pt.sx}, ${pt.sy})`}>
                      <circle
                        r={rPx}
                        fill={rid === 'sunken_kingdom' ? '#0f6a82' : reg.accentHex}
                        fillOpacity={rid === 'sunken_kingdom' ? '0.2' : unlocked ? '0.09' : '0.14'}
                        stroke={rid === 'sunken_kingdom' ? '#0c5b70' : '#6c4d27'}
                        strokeOpacity="0.48"
                        strokeDasharray="5 4"
                        strokeWidth="1.2"
                      />
                      <text
                        x="0"
                        y={-rPx - 5}
                        textAnchor="middle"
                        fontSize="8.2"
                        fontWeight="700"
                        letterSpacing="0.06em"
                        fill={rid === 'sunken_kingdom' ? '#0e4c5c' : '#4a3016'}
                        paintOrder="stroke"
                        stroke="#dfca9c"
                        strokeWidth="2.4"
                      >
                        {reg.name.toUpperCase()}
                        {!unlocked ? ' (LOCKED)' : ''}
                      </text>
                    </g>
                  );
                })}

              {/* Abyssal Serpent Lair (surface views) */}
              {!isUnderwaterView && inView(lairPt, 45) && (
                <g transform={`translate(${lairPt.sx}, ${lairPt.sy})`}>
                  <circle
                    r={layer === 'all' ? 20 : 38}
                    fill="#1e565e"
                    fillOpacity="0.18"
                    stroke="#1e565e"
                    strokeDasharray="5 3"
                    strokeWidth="1.3"
                  />
                  <text
                    x="0"
                    y="3"
                    textAnchor="middle"
                    fontSize={layer === 'all' ? '7.2' : '9'}
                    fontWeight="700"
                    fill="#18434a"
                  >
                    {hud.serpentPos.alive ? 'SERPENT LAIR' : 'SERPENT SLAIN'}
                  </text>
                </g>
              )}

              {/* Sunken Kingdom Submerged Sites & Relics (highlighted in Underwater layer, subtle rings in All World) */}
              {(isUnderwaterView || layer === 'all') &&
                UNDERWATER_SITES.map((site) => {
                  const pt = toSvg(site.x, site.z);
                  if (!inView(pt, 30)) return null;
                  const found = hud.progression.frontier.discoveredUnderwaterSites.includes(site.id);
                  return (
                    <g key={site.id} transform={`translate(${pt.sx}, ${pt.sy})`}>
                      <circle
                        r={isUnderwaterView ? 18 : 6.5}
                        fill={found ? '#22d3ee' : '#0f6a82'}
                        fillOpacity={isUnderwaterView ? '0.26' : '0.35'}
                        stroke={found ? '#a5f3fc' : '#22d3ee'}
                        strokeWidth={isUnderwaterView ? '1.8' : '1.1'}
                        strokeDasharray={found ? undefined : '3 2'}
                      />
                      <circle r={isUnderwaterView ? 4.2 : 2.2} fill={found ? '#fef08a' : '#67e8f9'} />
                      {isUnderwaterView && (
                        <>
                          <text
                            x="0"
                            y="30"
                            textAnchor="middle"
                            fontSize="10"
                            fontWeight="700"
                            fontFamily="Cinzel, Georgia, serif"
                            fill="#ecfeff"
                          >
                            {site.name}
                          </text>
                          <text
                            x="0"
                            y="41"
                            textAnchor="middle"
                            fontSize="8.2"
                            fill={found ? '#86efac' : '#93c5fd'}
                          >
                            {found ? `${Math.abs(site.y)}m · Charted` : `${Math.abs(site.y)}m · Uncharted`}
                          </text>
                        </>
                      )}
                    </g>
                  );
                })}

              {/* Sunken Relics + Abyssal Guardian Boss Marker in Underwater Layer */}
              {isUnderwaterView && (
                <>
                  {UNDERWATER_RELICS.map((rel) => {
                    const pt = toSvg(rel.x, rel.z);
                    const collected = hud.progression.frontier.collectedUnderwaterRelicIds.includes(rel.id);
                    if (collected) return null;
                    return (
                      <g key={rel.id} transform={`translate(${pt.sx}, ${pt.sy})`}>
                        <polygon
                          points="0,-5 5,0 0,5 -5,0"
                          fill="#ffd86b"
                          stroke="#140e08"
                          strokeWidth="1.2"
                        />
                      </g>
                    );
                  })}
                  {/* V14 Endless Abyss 5 Biomes, 4 Shipwrecks, 5 Diving Bells & 3 Abyssal Bosses */}
                  {ABYSS_BIOME_ORDER.map((bid) => {
                    const biome = ABYSS_BIOMES[bid];
                    const pt = toSvg(biome.centerX, biome.centerZ);
                    const rPx = Math.max(24, scaleRadius(biome.radius * 0.68));
                    const discovered = hud.progression.abyss.discoveredBiomes.includes(bid);
                    return (
                      <g
                        key={`abyss_biome_${bid}`}
                        data-testid={`map-abyss-biome-${bid}`}
                        transform={`translate(${pt.sx}, ${pt.sy})`}
                      >
                        <circle
                          r={rPx}
                          fill={biome.accentHex}
                          fillOpacity={discovered ? '0.18' : '0.09'}
                          stroke={biome.accentHex}
                          strokeWidth="1.6"
                          strokeDasharray={discovered ? undefined : '4 3'}
                        />
                        <text
                          x="0"
                          y={-rPx - 4}
                          textAnchor="middle"
                          fontSize="8.8"
                          fontWeight="800"
                          fontFamily="Cinzel, Georgia, serif"
                          fill={biome.accentHex}
                          paintOrder="stroke"
                          stroke="#071d2c"
                          strokeWidth="2.8"
                        >
                          {biome.name.toUpperCase()} ({Math.abs(biome.floorDepth)}m)
                        </text>
                      </g>
                    );
                  })}

                  {ABYSS_SHIPWRECKS.map((wreck) => {
                    const pt = toSvg(wreck.x, wreck.z);
                    const found = hud.progression.abyss.discoveredShipwrecks.includes(wreck.id);
                    return (
                      <g key={`wreck_${wreck.id}`} transform={`translate(${pt.sx}, ${pt.sy})`}>
                        <rect
                          x="-4.5"
                          y="-3"
                          width="9"
                          height="6"
                          rx="1"
                          fill={found ? '#fbbf24' : '#92400e'}
                          stroke="#071624"
                          strokeWidth="1.2"
                        />
                        <text
                          x="0"
                          y="11"
                          textAnchor="middle"
                          fontSize="6.8"
                          fontWeight="700"
                          fill="#fde68a"
                          paintOrder="stroke"
                          stroke="#071d2c"
                          strokeWidth="2.2"
                        >
                          Wreck
                        </text>
                      </g>
                    );
                  })}

                  {DIVING_BELL_STATIONS.map((bell) => {
                    const pt = toSvg(bell.x, bell.z);
                    const unlocked = hud.progression.abyss.unlockedDivingBellIds.includes(bell.id);
                    return (
                      <g key={`bell_${bell.id}`} transform={`translate(${pt.sx}, ${pt.sy})`}>
                        <polygon
                          points="0,-5 4.5,3.5 -4.5,3.5"
                          fill={unlocked ? '#38e8d8' : '#475569'}
                          stroke="#071624"
                          strokeWidth="1.2"
                        />
                      </g>
                    );
                  })}

                  {ABYSS_BOSS_ORDER.map((bossId) => {
                    const boss = ABYSS_BOSSES[bossId];
                    const pt = toSvg(boss.homeX, boss.homeZ);
                    const slain = (hud.progression.abyss.defeatedBossCounts[bossId] ?? 0) > 0;
                    return (
                      <g key={`boss_${bossId}`} transform={`translate(${pt.sx}, ${pt.sy})`}>
                        <circle
                          r="7.5"
                          fill={slain ? '#15803d' : '#dc2626'}
                          fillOpacity="0.82"
                          stroke="#fde68a"
                          strokeWidth="1.4"
                        />
                        <text
                          x="0"
                          y="-10"
                          textAnchor="middle"
                          fontSize="7.4"
                          fontWeight="800"
                          fill={slain ? '#86efac' : '#fecaca'}
                          paintOrder="stroke"
                          stroke="#071d2c"
                          strokeWidth="2.4"
                        >
                          {boss.name}
                        </text>
                      </g>
                    );
                  })}

                  {hud.abyssalGuardianPos && (
                    <g
                      transform={`translate(${toSvg(hud.abyssalGuardianPos.x, hud.abyssalGuardianPos.z).sx}, ${toSvg(hud.abyssalGuardianPos.x, hud.abyssalGuardianPos.z).sy})`}
                    >
                      <circle
                        r="9"
                        fill={hud.abyssalGuardianPos.alive ? '#be123c' : '#15803d'}
                        fillOpacity="0.82"
                        stroke="#fde68a"
                        strokeWidth="1.5"
                      />
                      <text
                        x="0"
                        y="18"
                        textAnchor="middle"
                        fontSize="7.8"
                        fontWeight="700"
                        fill="#fde68a"
                        paintOrder="stroke"
                        stroke="#092130"
                        strokeWidth="2.4"
                      >
                        {hud.abyssalGuardianPos.alive ? 'ABYSSAL GUARDIAN' : 'GUARDIAN VANQUISHED'}
                      </text>
                    </g>
                  )}
                </>
              )}

              {/* Surface Islands (including hidden V19 Veil of Stars islands masked until discovered) */}
              {!isUnderwaterView &&
                ISLANDS.map((isl) => {
                  const pt = toSvg(isl.x, isl.z);
                  if (!inView(pt, 48)) return null;
                  const isHiddenVeil = VEIL_ISLAND_IDS.includes(isl.id);
                  const veilDiscovered = hud.progression.veilOfStars.discoveredHiddenIslands.includes(isl.id);
                  const discovered = isHiddenVeil
                    ? veilDiscovered
                    : hud.progression.discoveredIslands.includes(isl.id);

                  if (isHiddenVeil && !veilDiscovered) {
                    const spec = VEIL_HIDDEN_DISCOVERIES[isl.id];
                    return (
                      <g
                        key={isl.id}
                        data-testid={`map-hidden-veil-${isl.id}`}
                        transform={`translate(${pt.sx}, ${pt.sy})`}
                      >
                        <circle
                          r={layer === 'veil_of_stars' ? 22 : 13}
                          fill="#1c2a4d"
                          fillOpacity="0.42"
                          stroke="#67e8f9"
                          strokeOpacity="0.72"
                          strokeWidth="1.5"
                          strokeDasharray="4 3"
                        />
                        <text
                          x="0"
                          y="4"
                          textAnchor="middle"
                          fontSize={layer === 'veil_of_stars' ? '14' : '10'}
                          fontWeight="800"
                          fill="#8beeff"
                        >
                          ?
                        </text>
                        {layer === 'veil_of_stars' && (
                          <text
                            x="0"
                            y="34"
                            textAnchor="middle"
                            fontSize="8.5"
                            fontWeight="700"
                            fill="#223254"
                            paintOrder="stroke"
                            stroke="#dfca9c"
                            strokeWidth="2.4"
                          >
                            {spec ? 'Uncharted Star-Bearing' : 'Hidden Island'}
                          </text>
                        )}
                      </g>
                    );
                  }

                  const dPath = ISLAND_PATHS[isl.id] ?? ISLAND_PATHS.tortuga;
                  const biomeFill =
                    isl.biome === 'astral'
                      ? '#3b4e78'
                      : isl.biome === 'volcanic'
                        ? '#5b4039'
                        : isl.biome === 'capital'
                          ? '#b8ab8e'
                          : isl.biome === 'misty'
                            ? '#7b948a'
                            : isl.biome === 'fortress'
                              ? '#9c927d'
                              : '#94a268';
                  return (
                    <g key={isl.id} transform={`translate(${pt.sx}, ${pt.sy})`}>
                      <g transform={`scale(${islandScale})`}>
                        <path
                          d={dPath}
                          transform="scale(1.26)"
                          fill="none"
                          stroke={isl.biome === 'astral' ? '#67e8f9' : '#6c8982'}
                          strokeOpacity={isl.biome === 'astral' ? '0.62' : '0.35'}
                          strokeDasharray="3 3"
                        />
                        <path
                          d={dPath}
                          fill={biomeFill}
                          stroke={
                            isl.biome === 'astral'
                              ? '#8beeff'
                              : isl.biome === 'volcanic'
                                ? '#b8421e'
                                : '#593f22'
                          }
                          strokeWidth="2.2"
                        />
                      </g>
                      <text
                        x="0"
                        y={layer === 'all' ? 23 : 38}
                        textAnchor="middle"
                        fontSize={layer === 'all' ? '8.5' : '11'}
                        fontWeight="700"
                        fontFamily="Cinzel, Georgia, serif"
                        fill="#2a1a0c"
                        paintOrder="stroke"
                        stroke="#dfca9c"
                        strokeWidth="2.6"
                      >
                        {isl.name}
                      </text>
                      {layer !== 'all' && (
                        <text x="0" y="50" textAnchor="middle" fontSize="8.5" fill="#5b4328">
                          {discovered ? isl.landmark : 'Uncharted Waters'}
                        </text>
                      )}
                    </g>
                  );
                })}

              {/* Discovered Hidden Island Landmarks */}
              {!isUnderwaterView &&
                ISLAND_SITES.filter((site) =>
                  hud.progression.logbook.discoveredSiteIds.includes(site.id),
                ).map((site) => {
                  const pt = toSvg(site.x, site.z);
                  if (!inView(pt, 20)) return null;
                  return (
                    <g key={site.id} transform={`translate(${pt.sx}, ${pt.sy})`}>
                      <circle r="3.4" fill="#2d9e6b" stroke="#f7e5be" strokeWidth="1.2" />
                    </g>
                  );
                })}

              {/* Dynamic Open-Ocean Events */}
              {!isUnderwaterView &&
                hud.activeEvents.map((ev) => {
                  const pt = toSvg(ev.x, ev.z);
                  if (!inView(pt, 25)) return null;
                  const fill =
                    ev.kind === 'shipwreck'
                      ? ev.looted
                        ? '#7b6c57'
                        : '#c77f1d'
                      : ev.kind === 'merchant_vessel'
                        ? '#1f7b8a'
                        : '#1b8c6b';
                  const label =
                    ev.kind === 'shipwreck'
                      ? ev.looted
                        ? 'Salvaged'
                        : 'Wreck'
                      : ev.kind === 'merchant_vessel'
                        ? 'Nautilus'
                        : 'Phantom';
                  return (
                    <g key={ev.id} transform={`translate(${pt.sx}, ${pt.sy})`}>
                      <polygon
                        points="0,-5.5 5.5,0 0,5.5 -5.5,0"
                        fill={fill}
                        stroke="#2d1a08"
                        strokeWidth="1.2"
                      />
                      <text
                        x="0"
                        y="-8"
                        textAnchor="middle"
                        fontSize="7.6"
                        fontWeight="700"
                        fill="#2d1a08"
                        paintOrder="stroke"
                        stroke="#dfca9c"
                        strokeWidth="2.4"
                      >
                        {label}
                      </text>
                    </g>
                  );
                })}

              {/* V10 Living Ocean Dynamic World Events & Surfaced Leviathan Marker */}
              {!isUnderwaterView &&
                hud.livingWorld.activeEvents.map((lwEv) => {
                  const pt = toSvg(lwEv.x, lwEv.z);
                  if (!inView(pt, 28)) return null;
                  const tracked = hud.livingWorld.trackedEventId === lwEv.instanceId;
                  return (
                    <g
                      key={lwEv.instanceId}
                      data-testid={`map-living-event-${lwEv.kind}`}
                      transform={`translate(${pt.sx}, ${pt.sy})`}
                    >
                      <circle
                        r={tracked ? 11 : 8.5}
                        fill="none"
                        stroke={lwEv.beaconHex}
                        strokeWidth={tracked ? '2' : '1.3'}
                        strokeDasharray="3 2"
                      />
                      <polygon
                        points="0,-6 6,0 0,6 -6,0"
                        fill={lwEv.beaconHex}
                        stroke="#1b1208"
                        strokeWidth="1.2"
                      />
                      <text
                        x="0"
                        y="-10"
                        textAnchor="middle"
                        fontSize="7.8"
                        fontWeight="800"
                        fill="#1e1307"
                        paintOrder="stroke"
                        stroke="#f2dfaf"
                        strokeWidth="2.6"
                      >
                        {lwEv.title}
                      </text>
                    </g>
                  );
                })}
              {!isUnderwaterView &&
                hud.livingWorld.leviathanActive &&
                hud.livingWorld.leviathanAlive &&
                (() => {
                  const pt = toSvg(hud.livingWorld.leviathanX, hud.livingWorld.leviathanZ);
                  if (!inView(pt, 28)) return null;
                  return (
                    <g data-testid="map-leviathan-pin" transform={`translate(${pt.sx}, ${pt.sy})`}>
                      <circle r="12" fill="#be123c" fillOpacity="0.26" stroke="#f43f5e" strokeWidth="1.8" />
                      <circle r="4.5" fill="#f43f5e" stroke="#fde68a" strokeWidth="1.4" />
                      <text
                        x="0"
                        y="-15"
                        textAnchor="middle"
                        fontSize="8.4"
                        fontWeight="800"
                        fill="#7f1d1d"
                        paintOrder="stroke"
                        stroke="#f2dfaf"
                        strokeWidth="2.6"
                      >
                        THE LEVIATHAN
                      </text>
                    </g>
                  );
                })()}

              {/* Selected Treasure Map X Mark */}
              {!isUnderwaterView && spotPt && selectedMap && !selectedMap.completed && inView(spotPt, 24) && (
                <g transform={`translate(${spotPt.sx}, ${spotPt.sy})`}>
                  <circle r="11" fill="none" stroke="#a61c17" strokeWidth="1.8" strokeDasharray="3 2" />
                  <line x1="-5.5" y1="-5.5" x2="5.5" y2="5.5" stroke="#a61c17" strokeWidth="2.8" />
                  <line x1="5.5" y1="-5.5" x2="-5.5" y2="5.5" stroke="#a61c17" strokeWidth="2.8" />
                </g>
              )}

              {/* V9 Discovered First Dynasty Campaign Landmarks */}
              {!isUnderwaterView &&
                (
                  [
                    {
                      id: 'ch1Shipwreck',
                      x: STORY_WORLD_MARKERS.ch1Shipwreck.x,
                      z: STORY_WORLD_MARKERS.ch1Shipwreck.z,
                      label: 'Dynasty Wreck',
                      unlocked:
                        hud.progression.campaign.completedObjectiveIds.includes('ch1_inspect_artifact') ||
                        hud.progression.campaign.currentChapterNumber > 1,
                    },
                    {
                      id: 'ch3ArchiveDesk',
                      x: STORY_WORLD_MARKERS.ch3ArchiveDesk.x,
                      z: STORY_WORLD_MARKERS.ch3ArchiveDesk.z,
                      label: 'Admiralty Archives',
                      unlocked: hud.progression.campaign.currentChapterNumber >= 3,
                    },
                    {
                      id: 'ch4StolenCargo',
                      x: STORY_WORLD_MARKERS.ch4StolenCargo.x,
                      z: STORY_WORLD_MARKERS.ch4StolenCargo.z,
                      label: 'Blacktide Cache',
                      unlocked: hud.progression.campaign.currentChapterNumber >= 4,
                    },
                  ] as const
                )
                  .filter((lm) => lm.unlocked)
                  .map((lm) => {
                    const pt = toSvg(lm.x, lm.z);
                    if (!inView(pt, 24)) return null;
                    return (
                      <g key={lm.id} transform={`translate(${pt.sx}, ${pt.sy})`}>
                        <polygon
                          points="0,-4.5 4.5,0 0,4.5 -4.5,0"
                          fill="#38e8bd"
                          stroke="#0b2826"
                          strokeWidth="1.1"
                        />
                        {layer !== 'all' && (
                          <text
                            x="0"
                            y="13"
                            textAnchor="middle"
                            fontSize="7.4"
                            fontWeight="700"
                            fill="#0e453e"
                            paintOrder="stroke"
                            stroke="#e7d6ad"
                            strokeWidth="2.2"
                          >
                            {lm.label}
                          </text>
                        )}
                      </g>
                    );
                  })}

              {/* V9 Active Story Campaign Objective Star Marker */}
              {hud.activeCampaignObjective &&
                typeof hud.activeCampaignObjective.targetX === 'number' &&
                typeof hud.activeCampaignObjective.targetZ === 'number' &&
                (() => {
                  const pt = toSvg(
                    hud.activeCampaignObjective.targetX,
                    hud.activeCampaignObjective.targetZ,
                  );
                  if (!inView(pt, 28)) return null;
                  return (
                    <g
                      data-testid="map-campaign-pin"
                      transform={`translate(${pt.sx}, ${pt.sy})`}
                    >
                      <circle
                        r="11.5"
                        fill="none"
                        stroke="#2ce6b8"
                        strokeWidth="1.8"
                        strokeDasharray="3 2"
                      />
                      <polygon
                        points="0,-8 2.4,-2.4 8,0 2.4,2.4 0,8 -2.4,2.4 -8,0 -2.4,-2.4"
                        fill="#ffd86b"
                        stroke="#0d2626"
                        strokeWidth="1.2"
                      />
                      <text
                        x="0"
                        y="-12"
                        textAnchor="middle"
                        fontSize="8.2"
                        fontWeight="800"
                        fill={isUnderwaterView ? '#7ef7d6' : '#0f3d38'}
                        paintOrder="stroke"
                        stroke={isUnderwaterView ? '#061a24' : '#f2dfaf'}
                        strokeWidth="2.8"
                      >
                        ★ Story Ch.{hud.activeCampaignObjective.chapterNumber}
                      </text>
                    </g>
                  );
                })()}

              {/* Live Hostile Fleet, Bounties & Royal Navy Patrols */}
              {!isUnderwaterView &&
                hud.fleetContacts
                  .filter((ship) => ship.alive)
                  .map((ship) => {
                    const pt = toSvg(ship.x, ship.z);
                    if (!inView(pt, 24)) return null;
                    const fill = ship.isBountyTarget
                      ? '#c96b14'
                      : ship.isRoyalNavyPatrol
                        ? '#1d4d82'
                        : ship.shipClass === 'dread_admiral'
                          ? '#221116'
                          : '#8f1e1c';
                    return (
                      <g key={ship.id} transform={`translate(${pt.sx}, ${pt.sy})`}>
                        <circle r={ship.isBountyTarget ? 5.6 : 4.2} fill={fill} stroke="#f7e5be" strokeWidth="1.2" />
                        {layer !== 'all' && (
                          <text
                            x="0"
                            y="-8"
                            textAnchor="middle"
                            fontSize="8"
                            fontWeight="700"
                            fill="#4d0b10"
                            paintOrder="stroke"
                            stroke="#e3cf9f"
                            strokeWidth="2.5"
                          >
                            {ship.name}
                          </text>
                        )}
                      </g>
                    );
                  })}

              {/* V13 Coastal Fortresses, Active Harbor Blockades & Deployed Allied Fleet Squadron */}
              {!isUnderwaterView &&
                hud.fleet?.tacticalContacts
                  .filter((c) => c.kind === 'fortress' || c.kind === 'ally')
                  .map((c) => {
                    const pt = toSvg(c.x, c.z);
                    if (!inView(pt, 26)) return null;
                    if (c.kind === 'fortress') {
                      const fortColor =
                        c.controllingFaction === 'free_sailors'
                          ? '#0284c7'
                          : c.controllingFaction === 'abyssal_order'
                            ? '#7e22ce'
                            : c.controllingFaction === 'golden_trade'
                              ? '#b45309'
                              : '#1d4ed8';
                      return (
                        <g
                          key={`wm_${c.id}`}
                          data-testid={`map-fortress-${c.id}`}
                          transform={`translate(${pt.sx}, ${pt.sy})`}
                        >
                          <rect
                            x="-6"
                            y="-6"
                            width="12"
                            height="12"
                            fill={fortColor}
                            stroke="#f7e5be"
                            strokeWidth="1.5"
                          />
                          <text
                            x="0"
                            y="-9"
                            textAnchor="middle"
                            fontSize="7.6"
                            fontWeight="800"
                            fill="#1e1307"
                            paintOrder="stroke"
                            stroke="#f2dfaf"
                            strokeWidth="2.4"
                          >
                            {c.name}
                          </text>
                        </g>
                      );
                    }
                    return (
                      <g
                        key={`wm_${c.id}`}
                        transform={`translate(${pt.sx}, ${pt.sy}) rotate(${(c.heading * 180) / Math.PI})`}
                      >
                        <polygon points="0,-6 4,4 0,1.5 -4,4" fill="#0ea5e9" stroke="#f7e5be" strokeWidth="1.1" />
                      </g>
                    );
                  })}
              {!isUnderwaterView &&
                hud.progression.fleet?.blockades
                  .filter((b) => b.active)
                  .map((blk) => {
                    const pt = toSvg(blk.x, blk.z);
                    if (!inView(pt, 26)) return null;
                    return (
                      <g
                        key={`wm_${blk.id}`}
                        data-testid={`map-blockade-${blk.id}`}
                        transform={`translate(${pt.sx}, ${pt.sy})`}
                      >
                        <circle
                          r="8.5"
                          fill="#ea580c"
                          fillOpacity="0.24"
                          stroke="#c2410c"
                          strokeWidth="1.6"
                          strokeDasharray="3 2"
                        />
                        <circle r="3" fill="#ea580c" />
                      </g>
                    );
                  })}

              {/* Live Multiplayer Remote Ships & Captains */}
              {!isUnderwaterView &&
                remoteShips
                  .filter((sh) => !sh.sunk)
                  .map((sh) => {
                    const pt = toSvg(sh.x, sh.z);
                    if (!inView(pt, 24)) return null;
                    return (
                      <g
                        key={`mp_ship_${sh.shipId}`}
                        transform={`translate(${pt.sx}, ${pt.sy}) rotate(${(sh.heading * 180) / Math.PI})`}
                      >
                        <polygon
                          points="0,-8 5,5.5 0,2.5 -5,5.5"
                          fill="#14b8a6"
                          stroke="#f7e5be"
                          strokeWidth="1.4"
                        />
                      </g>
                    );
                  })}

              {!isUnderwaterView &&
                remotePlayers
                  .filter((p) => p.connected && p.playerId !== selfPlayerId)
                  .map((p) => {
                    const pt = toSvg(p.x, p.z);
                    if (!inView(pt, 24)) return null;
                    return (
                      <g key={`mp_ply_${p.playerId}`} transform={`translate(${pt.sx}, ${pt.sy})`}>
                        <circle r="4.2" fill="#2dd4bf" stroke="#082f2e" strokeWidth="1.4" />
                        <text
                          x="0"
                          y="-8"
                          textAnchor="middle"
                          fontSize="7.6"
                          fontWeight="700"
                          fill="#0f3d39"
                          paintOrder="stroke"
                          stroke="#e3cf9f"
                          strokeWidth="2.4"
                        >
                          {p.captainName}
                        </text>
                      </g>
                    );
                  })}

              {/* Player Ship Marker */}
              {inView(shipPt, 24) && (
                <g transform={`translate(${shipPt.sx}, ${shipPt.sy}) rotate(${shipHeadingDeg})`}>
                  <polygon
                    points="0,-9 5.8,6.8 0,3 -5.8,6.8"
                    fill="#174c78"
                    stroke="#f7e5be"
                    strokeWidth="1.5"
                  />
                </g>
              )}

              {/* Player Position Marker */}
              {inView(playerPt, 24) && (
                <g transform={`translate(${playerPt.sx}, ${playerPt.sy})`}>
                  <circle r="4.6" fill="#f59e0b" stroke="#261708" strokeWidth="1.8" />
                </g>
              )}
            </svg>
          </div>

          {/* Right Sidebar: Active Story, Region Info, Owned Treasure Maps & Legend */}
          <div className="p-5 border-t lg:border-t-0 lg:border-l border-[#c89a4d]/30 flex flex-col gap-4">
            {hud.activeCampaignObjective && (
              <div
                className="p-3 rounded bg-[#0f242c] border border-[#4be3be]/45"
                data-testid="map-story-objective-card"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] uppercase tracking-wider font-bold text-[#6ef5d2]">
                    ★ Story · Chapter {hud.activeCampaignObjective.chapterNumber}
                  </span>
                  {hud.activeCampaignObjective.distance !== null && (
                    <span className="font-mono-num text-[11px] text-[#ffd86b]">
                      {hud.activeCampaignObjective.distance}m
                    </span>
                  )}
                </div>
                <div className="text-xs font-bold text-[#f9ecd1] mt-1">
                  {hud.activeCampaignObjective.title}
                </div>
                {hud.activeCampaignObjective.locationName && (
                  <div className="text-[11px] text-[#9ad9cf] mt-0.5">
                    Destination: {hud.activeCampaignObjective.locationName}
                  </div>
                )}
              </div>
            )}
            <div
              className="p-3 rounded bg-[#181610] border border-[#d9a441]/40"
              data-testid="map-living-world-card"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-[10px] uppercase tracking-wider font-bold"
                  style={{ color: hud.livingWorld.seasonAccentHex }}
                >
                  {hud.livingWorld.seasonName} · Day {hud.livingWorld.worldDay}
                </span>
                <span className="font-mono-num text-[10px] text-[#ffd86b]">
                  {hud.livingWorld.activeEvents.length} Live Event{hud.livingWorld.activeEvents.length === 1 ? '' : 's'}
                </span>
              </div>
              {hud.livingWorld.activeFestivalName && (
                <div className="text-[11px] text-[#f7e5be] font-semibold mt-1">
                  Festival: {hud.livingWorld.activeFestivalName}
                </div>
              )}
              <div className="text-[10px] text-[#cbbca1] mt-0.5">
                {hud.livingWorld.economyConditionLabel}
              </div>
            </div>
            {layer === 'political' && (() => {
              const sea = SEVEN_SEAS[selectedPoliticalSea];
              const power = POLITICAL_POWERS[sea.controllingPowerId];
              const leader = SEVEN_SEAS_LEADERS[power.leaderId];
              const regState = hud.progression.sevenSeas.regionalState[selectedPoliticalSea];
              const trust = hud.progression.sevenSeas.leaderTrust[leader.id] ?? 0;
              return (
                <div
                  className="p-3.5 rounded bg-[#1d1812] border border-[#e2b45c]/50 space-y-2"
                  data-testid="political-sea-dossier"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-sm font-bold" style={{ color: sea.accentHex }}>
                      {sea.numeral}: {sea.name}
                    </span>
                    <span className="text-[10px] font-semibold text-[#ffd86b]">
                      {power.shortName}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#e5d5b7]">
                    Ruler: <strong>{leader.name}</strong> (Trust {trust >= 0 ? `+${trust}` : trust}) · Capital:{' '}
                    <strong>{sea.capitalName}</strong>
                  </div>
                  <p className="text-[11px] text-[#cbbca1] leading-relaxed">{sea.politicalIdentity}</p>
                  <div className="grid grid-cols-3 gap-1.5 text-center text-[10px]">
                    <div className="bg-[#130f0b] rounded py-1 border border-[#c89a4d]/25">
                      <div className="text-[#9e8d76]">Stability</div>
                      <div className="font-mono-num font-bold text-[#f5e7ca]">{regState.stability}%</div>
                    </div>
                    <div className="bg-[#130f0b] rounded py-1 border border-[#c89a4d]/25">
                      <div className="text-[#9e8d76]">Commerce</div>
                      <div className="font-mono-num font-bold text-[#ffd86b]">
                        {regState.commercialActivity >= 0 ? `+${regState.commercialActivity}` : regState.commercialActivity}
                      </div>
                    </div>
                    <div className="bg-[#130f0b] rounded py-1 border border-[#c89a4d]/25">
                      <div className="text-[#9e8d76]">Patrols</div>
                      <div className="font-mono-num font-bold text-[#8adbf9]">{regState.patrolDensity}%</div>
                    </div>
                  </div>
                  <div className="text-[10px] text-[#9ad9cf]">
                    Exports: {sea.exports.map((g) => TRADE_GOODS[g].name).join(', ')} · Imports:{' '}
                    {sea.imports.map((g) => TRADE_GOODS[g].name).join(', ')}
                  </div>
                  {regState.activeConflictLabel && (
                    <div className="text-[10px] text-[#fca5a5] font-semibold">
                      Flashpoint: {regState.activeConflictLabel}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-1 pt-1.5 border-t border-[#c89a4d]/25">
                    {SEVEN_SEA_ORDER.map((sid) => (
                      <button
                        key={sid}
                        type="button"
                        onClick={() => setSelectedPoliticalSea(sid)}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                          sid === selectedPoliticalSea
                            ? 'bg-[#c98f2e] text-[#140e08]'
                            : 'bg-[#15110d] text-[#cbbca1] border border-[#c89a4d]/25 hover:bg-[#261d14]'
                        }`}
                      >
                        {SEVEN_SEAS[sid].numeral}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()}
            {layer !== 'all' && layer !== 'political' && (() => {
              const reg = WORLD_REGIONS[layer];
              const unlocked = hud.progression.frontier.unlockedRegions.includes(layer);
              return (
                <div className="p-3.5 rounded bg-[#1d2229] border border-[#5a9fc2]/40">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-sm font-bold text-[#f7e5be]">{reg.name}</span>
                    <span
                      className={`text-[10px] font-semibold ${
                        unlocked ? 'text-[#7ef2b8]' : 'text-[#ffb26b]'
                      }`}
                    >
                      {unlocked ? 'Charted' : 'Locked'}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#8adbf9] mt-0.5">{reg.subtitle} · {reg.dangerLabel}</div>
                  <p className="text-xs text-[#d6cab2] mt-1.5 leading-relaxed">{reg.description}</p>
                  {!unlocked && (
                    <div className="text-[11px] text-[#ffd86b] mt-1.5 font-semibold">
                      Unlock: {reg.unlockRequirementText}
                    </div>
                  )}
                  {layer === 'sunken_kingdom' && (
                    <div className="mt-2 pt-2 border-t border-[#22d3ee]/25 text-[11px] text-[#9adcf0] space-y-0.5">
                      <div>
                        Abyss Biomes:{' '}
                        <strong className="font-mono-num text-[#fde68a]">
                          {hud.progression.abyss.discoveredBiomes.length}/5
                        </strong>{' '}
                        · Salvage:{' '}
                        <strong className="font-mono-num text-[#7ef2c2]">
                          {hud.abyss.salvageCount}/{hud.abyss.totalSalvageCount}
                        </strong>
                      </div>
                      <div>
                        Suit: <strong className="text-[#67e8f9]">{hud.abyss.equippedSuitName}</strong> (≤{hud.abyss.safeDepthMeters}m) · Press [B] for Dive Journal
                      </div>
                    </div>
                  )}
                  {layer === 'veil_of_stars' && (
                    <div
                      data-testid="map-veil-status-box"
                      className="mt-2 pt-2 border-t border-[#67e8f9]/30 text-[11px] text-[#bfefff] space-y-0.5"
                    >
                      <div>
                        Hidden Isles Charted:{' '}
                        <strong className="font-mono-num text-[#ffd86b]">
                          {hud.veilOfStars.discoveredHiddenCount}/{hud.veilOfStars.totalHiddenIslands}
                        </strong>{' '}
                        · Constellations:{' '}
                        <strong className="font-mono-num text-[#8beeff]">
                          {hud.veilOfStars.discoveredConstellationsCount}/{hud.veilOfStars.totalConstellations}
                        </strong>
                      </div>
                      <div>
                        Moon: <strong className="text-[#e0f2fe]">{hud.veilOfStars.moonPhase.label}</strong> · Tide:{' '}
                        <strong className="text-[#7ef2ff]">{hud.veilOfStars.tide.label}</strong> ({hud.veilOfStars.tide.nextWindowLabel})
                      </div>
                      <div className="text-[#9bb8d4]">
                        Press [9] to open the Astral Compass &amp; Star Chart Table.
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            <div>
              <h3 className="font-display text-sm font-bold text-[#e5bb68] tracking-wide mb-2">
                Your Treasure Charts ({hud.progression.maps.length})
              </h3>
              <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-1">
                {hud.progression.maps.map((m) => {
                  const active = selectedMap?.id === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedMap(m)}
                      className={`text-left px-3 py-2 rounded border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#33261a] border-[#e2b45c] text-[#fcf1d8]'
                          : 'bg-[#1d1610] border-[#c89a4d]/25 text-[#d6c8af] hover:bg-[#291f16]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold">{m.title}</span>
                        <span className="text-[11px] font-mono-num text-[#d9a441]">
                          {m.completed ? 'Dug' : 'Active'}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#b9aa90] mt-0.5">{m.landmarkHint}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedMap && (
              <div className="p-3 rounded bg-[#231a12] border border-[#c89a4d]/40">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-wider text-[#d9a441] font-semibold">
                    Chart Clue
                  </span>
                  {spotDistMeters !== null && !selectedMap.completed && (
                    <span className="font-mono-num text-[11px] text-[#ffd86b]">
                      {spotDistMeters}m away
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#efe3cb] leading-relaxed mt-1">{selectedMap.clue}</p>
              </div>
            )}

            <div className="mt-auto pt-3 border-t border-[#c89a4d]/25 text-[11px] text-[#cbbca1] space-y-1">
              <div>Gold Dot: Captain · Blue Arrow: Your Ship · Red X: Treasure</div>
              <div>Abyss Rings: 5 Biomes · Cyan Triangles: Diving Bells · Amber Squares: Shipwrecks</div>
              <div>Crimson Circles: Abyssal Bosses / Pirates · Navy Square: Coastal Fortress</div>
              <div>Cyan Chevrons: Your Deployed Fleet Squadron</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
