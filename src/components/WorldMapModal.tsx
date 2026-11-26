import React, { useState } from 'react';
import { ABYSSAL_LAIR, ISLANDS, TREASURE_SPOTS } from '../game/constants';
import type { HudSnapshot, TreasureMapItem } from '../game/types';

interface WorldMapModalProps {
  hud: HudSnapshot;
  onClose: () => void;
}

export const WorldMapModal: React.FC<WorldMapModalProps> = ({ hud, onClose }) => {
  const [selectedMap, setSelectedMap] = useState<TreasureMapItem | null>(
    hud.progression.maps.find((m) => !m.completed) ?? hud.progression.maps[0] ?? null,
  );

  // Convert world coordinates (x in [-270, 270], z in [-80, 360]) to SVG 560x440 with generous bottom margin
  const toSvg = (wx: number, wz: number) => ({
    sx: 280 + wx * 0.88,
    sy: 356 - wz * 0.88,
  });

  const playerPt = toSvg(hud.playerX, hud.playerZ);
  const shipPt = toSvg(hud.shipX, hud.shipZ);
  const enemyPt = toSvg(hud.enemyShipPos.x, hud.enemyShipPos.z);
  const lairPt = toSvg(ABYSSAL_LAIR.x, ABYSSAL_LAIR.z);

  const selectedSpot = selectedMap
    ? TREASURE_SPOTS.find((s) => s.id === selectedMap.spotId) ?? null
    : null;
  const spotPt = selectedSpot ? toSvg(selectedSpot.x, selectedSpot.z) : null;

  const islandPaths: Record<string, string> = {
    tortuga: 'M -26,-8 C -22,-26 8,-28 24,-14 C 30,-2 24,18 10,24 C -6,28 -28,16 -26,-8 Z',
    skull_island: 'M -28,-4 C -24,-28 10,-32 28,-12 C 34,6 22,26 2,28 C -18,26 -32,14 -28,-4 Z',
    forgotten_fortress: 'M -30,-10 C -20,-30 14,-28 30,-8 C 32,14 16,30 -8,28 C -26,24 -34,8 -30,-10 Z',
    misty_island: 'M -24,-12 C -12,-28 18,-26 26,-6 C 28,12 14,26 -6,24 C -24,22 -30,6 -24,-12 Z',
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060d14]/82 p-4">
      <div className="parchment-panel rounded-lg w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#c89a4d]/35">
          <div>
            <h2 className="font-display text-xl font-bold text-[#f7e5be] tracking-wide">
              Nautical Sea Chart & Treasure Maps
            </h2>
            <p className="text-xs text-[#cbbca1] mt-0.5">
              North is up · Sail to marked landmarks and dig at the red X to uncover buried treasure
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer"
          >
            Close Chart [M]
          </button>
        </div>

        {/* Chart + Treasure Map Clues Split */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-0 flex-1 overflow-y-auto">
          {/* Interactive Old-Parchment Sea Chart SVG */}
          <div className="lg:col-span-2 p-5 flex items-center justify-center bg-[#15110d]">
            <svg
              viewBox="0 0 560 440"
              className="w-full h-auto rounded border border-[#9d753b]/55 shadow-inner"
              role="img"
              aria-label="Archipelago Nautical Chart"
            >
              {/* Aged Sea Parchment Base */}
              <rect width="560" height="440" fill="#d9c398" />
              <rect x="8" y="8" width="544" height="424" fill="none" stroke="#7a582e" strokeWidth="1.5" />

              {/* Latitude / Longitude Rhumb Lines */}
              {[110, 220, 330, 440].map((x) => (
                <line key={`v${x}`} x1={x} y1="8" x2={x} y2="432" stroke="#8c6c42" strokeOpacity="0.22" strokeDasharray="4 4" />
              ))}
              {[110, 220, 330].map((y) => (
                <line key={`h${y}`} x1="8" y1={y} x2="552" y2={y} stroke="#8c6c42" strokeOpacity="0.22" strokeDasharray="4 4" />
              ))}

              {/* Decorative Compass Rose */}
              <g transform="translate(500, 62)" opacity="0.72">
                <circle r="28" fill="none" stroke="#5b3e1d" strokeWidth="1.4" />
                <polygon points="0,-24 4,-4 0,0 -4,-4" fill="#8b261d" />
                <polygon points="0,24 4,4 0,0 -4,4" fill="#5b3e1d" />
                <polygon points="24,0 4,4 0,0 4,-4" fill="#5b3e1d" />
                <polygon points="-24,0 -4,4 0,0 -4,-4" fill="#5b3e1d" />
                <text x="0" y="-29" textAnchor="middle" fontSize="10" fontWeight="700" fill="#5b3e1d">
                  N
                </text>
              </g>

              {/* Abyssal Trench Danger Zone */}
              <g transform={`translate(${lairPt.sx}, ${lairPt.sy})`}>
                <circle r="44" fill="#1e565e" fillOpacity="0.18" stroke="#1e565e" strokeDasharray="5 3" strokeWidth="1.5" />
                <text x="0" y="-1" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#18434a">
                  ABYSSAL TRENCH
                </text>
                <text x="0" y="12" textAnchor="middle" fontSize="8.5" fill="#2c5960">
                  {hud.serpentPos.alive ? 'Sea Monster Lair' : 'Serpent Vanquished'}
                </text>
              </g>

              {/* Islands with Organic Hand-Drawn Coastlines */}
              {ISLANDS.map((isl) => {
                const pt = toSvg(isl.x, isl.z);
                const discovered = hud.progression.discoveredIslands.includes(isl.id);
                const dPath = islandPaths[isl.id] ?? islandPaths.tortuga;
                return (
                  <g key={isl.id} transform={`translate(${pt.sx}, ${pt.sy})`}>
                    <path d={dPath} transform="scale(1.18)" fill="#96ab9b" fillOpacity="0.28" />
                    <path
                      d={dPath}
                      fill={isl.biome === 'misty' ? '#7b948a' : isl.biome === 'fortress' ? '#9c927d' : '#94a268'}
                      stroke="#593f22"
                      strokeWidth="2"
                    />
                    <text
                      x="0"
                      y="42"
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="700"
                      fontFamily="Cinzel, Georgia, serif"
                      fill="#2e1e0f"
                    >
                      {isl.name}
                    </text>
                    <text x="0" y="54" textAnchor="middle" fontSize="8.5" fill="#5b4328">
                      {discovered ? isl.landmark : 'Uncharted Waters'}
                    </text>
                  </g>
                );
              })}

              {/* Selected Treasure Map X Mark */}
              {spotPt && selectedMap && !selectedMap.completed && (
                <g transform={`translate(${spotPt.sx}, ${spotPt.sy})`}>
                  <circle r="12" fill="none" stroke="#a61c17" strokeWidth="1.8" strokeDasharray="3 2" />
                  <line x1="-6" y1="-6" x2="6" y2="6" stroke="#a61c17" strokeWidth="3" />
                  <line x1="6" y1="-6" x2="-6" y2="6" stroke="#a61c17" strokeWidth="3" />
                </g>
              )}

              {/* Enemy Pirate Ship */}
              {hud.enemyShipPos.alive && (
                <g transform={`translate(${enemyPt.sx}, ${enemyPt.sy})`}>
                  <circle r="6" fill="#8f1e1c" stroke="#2c0b0a" strokeWidth="1.5" />
                  <text x="10" y="3" fontSize="9" fontWeight="700" fill="#7d1715">
                    Crimson Reaver
                  </text>
                </g>
              )}

              {/* Player Ship Marker */}
              <g transform={`translate(${shipPt.sx}, ${shipPt.sy})`}>
                <polygon points="0,-9 6,7 0,3 -6,7" fill="#174c78" stroke="#f7e5be" strokeWidth="1.5" />
              </g>

              {/* Player Position Marker */}
              <g transform={`translate(${playerPt.sx}, ${playerPt.sy})`}>
                <circle r="5" fill="#d98c1e" stroke="#261708" strokeWidth="2" />
              </g>
            </svg>
          </div>

          {/* Right Sidebar: Owned Treasure Maps & Legend */}
          <div className="p-5 border-t lg:border-t-0 lg:border-l border-[#c89a4d]/30 flex flex-col gap-4">
            <div>
              <h3 className="font-display text-sm font-bold text-[#e5bb68] tracking-wide mb-2">
                Your Treasure Charts ({hud.progression.maps.length})
              </h3>
              <div className="flex flex-col gap-2">
                {hud.progression.maps.map((m) => {
                  const active = selectedMap?.id === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedMap(m)}
                      className={`text-left px-3 py-2.5 rounded border transition-colors cursor-pointer ${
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
              <div className="p-3.5 rounded bg-[#231a12] border border-[#c89a4d]/40">
                <div className="text-[11px] uppercase tracking-wider text-[#d9a441] font-semibold">
                  Chart Clue
                </div>
                <p className="text-xs text-[#efe3cb] leading-relaxed mt-1">{selectedMap.clue}</p>
                <div className="text-[11px] text-[#c4b49a] mt-2">
                  Landmark: <strong className="text-[#f7e7c6]">{selectedMap.landmarkHint}</strong>
                </div>
              </div>
            )}

            <div className="mt-auto pt-3 border-t border-[#c89a4d]/25 text-[11px] text-[#cbbca1] space-y-1">
              <div>Gold Dot: Your Captain · Blue Arrow: The Seafarer</div>
              <div>Red X: Selected Treasure · Crimson Dot: Enemy Ship</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
