import React, { useMemo, useState } from 'react';
import {
  COMMANDER_PERSONALITIES,
  FLEET_COMMANDS,
  FLEET_COMMAND_ORDER,
  FLEET_ROLE_ORDER,
  FLEET_ROLE_SPECS,
  FORTRESS_ORDER,
  LEGENDARY_WARSHIPS,
  LEGENDARY_WARSHIP_ORDER,
  MAX_DEPLOYED_FLEET_SHIPS,
  NAVAL_FORMATIONS,
  NAVAL_FORMATION_ORDER,
  PORT_TO_TERRITORY_ZONE,
  TERRITORY_ZONE_ORDER,
  WAR_CAMPAIGN_MISSIONS,
  WAR_CAMPAIGN_ORDER,
  computeFleetRepairCost,
  computeFormationSlotPosition,
  isFortressLandingAvailable,
} from '../game/fleet';
import type {
  FleetCommandId,
  FleetShipRole,
  FortressId,
  LegendaryWarshipId,
  NavalFormationId,
  WarCampaignMissionId,
} from '../game/fleetTypes';
import { FACTIONS, FACTION_ORDER } from '../game/society';
import type { FactionId, HudSnapshot } from '../game/types';

export type FleetModalTab = 'roster' | 'tactical' | 'fortresses' | 'campaign' | 'territory';

interface FleetCommandModalProps {
  hud: HudSnapshot;
  onRecruitShip: (role: FleetShipRole) => void;
  onCommissionLegendary: (id: LegendaryWarshipId) => void;
  onToggleDeploy: (shipId: string) => void;
  onAssignRole: (shipId: string, role: FleetShipRole) => void;
  onDesignateFlagship: (shipId: string) => void;
  onDismissShip: (shipId: string) => void;
  onRepairShip: (shipId: string) => void;
  onRecoverShip: (shipId: string) => void;
  onIssueCommand: (command: FleetCommandId, targetId?: string | null) => void;
  onSetFormation: (formation: NavalFormationId) => void;
  onSelectTarget: (targetId: string | null) => void;
  onLaunchWarMission: (missionId: WarCampaignMissionId) => void;
  onLaunchFortressSiege: (fortressId: FortressId) => void;
  onLaunchBlockadeBattle: (blockadeId: string) => void;
  onCaptureFortress: (fortressId: FortressId) => void;
  onCaptureDisabledShip: (enemyId: string) => void;
  onClose: () => void;
}

const TABS: Array<{ id: FleetModalTab; label: string }> = [
  { id: 'roster', label: 'Fleet & Shipyard' },
  { id: 'tactical', label: 'Tactical Map & Orders' },
  { id: 'fortresses', label: 'Fortresses & Blockades' },
  { id: 'campaign', label: 'War of the Seven Seas' },
  { id: 'territory', label: 'Territory Control' },
];

const FACTION_COLORS: Record<FactionId, string> = {
  free_sailors: '#38bdf8',
  royal_navy: '#3b82f6',
  golden_trade: '#f59e0b',
  abyssal_order: '#a855f7',
};

export const FleetCommandModal: React.FC<FleetCommandModalProps> = ({
  hud,
  onRecruitShip,
  onCommissionLegendary,
  onToggleDeploy,
  onAssignRole,
  onDesignateFlagship,
  onDismissShip,
  onRepairShip,
  onRecoverShip,
  onIssueCommand,
  onSetFormation,
  onSelectTarget,
  onLaunchWarMission,
  onLaunchFortressSiege,
  onLaunchBlockadeBattle,
  onCaptureFortress,
  onCaptureDisabledShip,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<FleetModalTab>('roster');
  const fleet = hud.progression.fleet;
  const summary = hud.fleet;

  const deployedShips = useMemo(
    () => fleet.ships.filter((s) => s.deployed && !s.sunk),
    [fleet.ships],
  );
  const selectedContact = useMemo(
    () => summary.tacticalContacts.find((c) => c.id === fleet.selectedTargetId) ?? null,
    [summary.tacticalContacts, fleet.selectedTargetId],
  );
  const disabledCapturable = useMemo(
    () => summary.tacticalContacts.find((c) => c.kind === 'enemy' && c.boardableOrCapturable) ?? null,
    [summary.tacticalContacts],
  );

  // Tactical Map Projection centered cleanly around core naval theater (-520..520, -260..540)
  const mapW = 480;
  const mapH = 340;
  const minX = -520;
  const maxX = 520;
  const minZ = -260;
  const maxZ = 540;
  const toMap = (wx: number, wz: number) => ({
    sx: Math.max(16, Math.min(mapW - 16, 20 + ((wx - minX) / (maxX - minX)) * (mapW - 40))),
    sy: Math.max(16, Math.min(mapH - 16, mapH - 20 - ((wz - minZ) / (maxZ - minZ)) * (mapH - 40))),
  });

  const playerPt = toMap(hud.shipX, hud.shipZ);
  const previewSlots = useMemo(() => {
    const count = Math.max(1, deployedShips.length);
    return Array.from({ length: count }, (_, idx) => {
      const s = computeFormationSlotPosition(
        fleet.activeFormation,
        hud.shipX,
        hud.shipZ,
        hud.shipHeading,
        idx,
        count,
      );
      return toMap(s.x, s.z);
    });
  }, [fleet.activeFormation, hud.shipX, hud.shipZ, hud.shipHeading, deployedShips.length]);

  const activeBlockadesCount = fleet.blockades.filter((b) => b.active).length;

  return (
    <div
      data-testid="fleet-command-modal"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#050c14]/86 p-3 sm:p-4"
    >
      <div className="parchment-panel rounded-lg w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Top Admiralty Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[#c89a4d]/35 bg-[#121a24]">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#f7e5be] tracking-wide">
                Admiralty Fleet Command
              </h2>
              <span className="text-[11px] font-mono-num font-bold px-2 py-0.5 rounded bg-[#223142] border border-[#c89a4d]/45 text-[#ffd86b]">
                Fleet Lv.{fleet.fleetLevel}
              </span>
            </div>
            <p className="text-xs text-[#cbbca1] mt-0.5">
              Squadron {deployedShips.length}/{MAX_DEPLOYED_FLEET_SHIPS} Deployed ·{' '}
              <span className="text-[#8adbf9] font-semibold">
                {NAVAL_FORMATIONS[fleet.activeFormation].name}
              </span>{' '}
              · Order:{' '}
              <span className="text-[#ffd86b] font-semibold">
                {FLEET_COMMANDS[fleet.fleetCommand].label}
              </span>
              {activeBlockadesCount > 0 && (
                <span className="text-[#ff9c7a] ml-2">
                  · {activeBlockadesCount} Active Blockade{activeBlockadesCount === 1 ? '' : 's'}
                </span>
              )}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider text-[#b7a98d]">Treasury</div>
              <div className="font-mono-num text-sm font-bold text-[#ffd86b]">
                {hud.progression.gold} Gold
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer"
            >
              Close [T]
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 py-2.5 bg-[#16120d] border-b border-[#c89a4d]/25 flex flex-wrap gap-1.5">
          {TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                data-fleet-tab={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`px-3.5 py-1.5 rounded text-xs font-semibold cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#c98f2e] text-[#140e08]'
                    : 'bg-[#211a12] text-[#d6c8af] border border-[#c89a4d]/30 hover:bg-[#2d2318]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Main Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 bg-[#11151c]">
          {/* ==================== TAB 1: FLEET & SHIPYARD ==================== */}
          {activeTab === 'roster' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left 7 cols: Active Squadron & Drydock */}
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-[#f7e5be] tracking-wide">
                    Your Pirate Squadron ({fleet.ships.length}/10 Vessels · {deployedShips.length}/{MAX_DEPLOYED_FLEET_SHIPS} At Sea)
                  </h3>
                  <span className="text-[11px] text-[#9eb2be]">
                    Fleet Victories: <strong className="font-mono-num text-[#ffd86b]">{fleet.battlesWon}</strong>
                  </span>
                </div>

                <div className="space-y-2.5">
                  {fleet.ships.map((ship) => {
                    const roleSpec = FLEET_ROLE_SPECS[ship.role];
                    const hullPct = Math.round((ship.hull / Math.max(1, ship.maxHull)) * 100);
                    const repairInfo = computeFleetRepairCost(ship);
                    const isFlagship = ship.isFlagship;
                    const persKey =
                      ship.role === 'escort' || ship.role === 'supply_ship'
                        ? 'escort'
                        : ship.role === 'scout' || ship.role === 'heavy_warship'
                          ? 'aggressive'
                          : 'tactical';
                    const pers = COMMANDER_PERSONALITIES[persKey];
                    return (
                      <div
                        key={ship.id}
                        data-testid={`fleet-ship-card-${ship.id}`}
                        className={`rounded border p-3.5 ${
                          ship.sunk
                            ? 'bg-[#241315] border-[#b84038]/55'
                            : ship.deployed
                              ? 'bg-[#15222e] border-[#4ca9c9]/55'
                              : 'bg-[#181714] border-[#c89a4d]/30'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-display text-sm font-bold text-[#fcf0d6]">
                                {ship.name}
                              </span>
                              {isFlagship && (
                                <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#d9a441] text-[#140e08]">
                                  Flagship
                                </span>
                              )}
                              {ship.legendaryId && (
                                <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#3b214f] text-[#e9b8ff] border border-[#c084fc]/50">
                                  Legendary
                                </span>
                              )}
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#232b36] text-[#9adcf5]">
                                {roleSpec.name}
                              </span>
                            </div>
                            <div className="text-[11px] text-[#b8c4cc] mt-0.5">
                              AI Commander: <span className="text-[#f0d9a8]">{pers.name}</span> · Speed{' '}
                              <span className="font-mono-num text-[#8adbf9]">{ship.speed}</span> · Guns{' '}
                              <span className="font-mono-num text-[#ffad73]">{ship.firepower}</span> · Armor{' '}
                              <span className="font-mono-num text-[#8be3b1]">{Math.round(ship.durability * 100)}%</span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {ship.sunk ? (
                              <button
                                type="button"
                                onClick={() => onRecoverShip(ship.id)}
                                className="px-2.5 py-1 rounded text-[11px] font-bold bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] cursor-pointer"
                              >
                                Salvage &amp; Refloat
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onToggleDeploy(ship.id)}
                                  className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                                    ship.deployed
                                      ? 'bg-[#1f4d61] text-[#dcf7ff] border border-[#56c3e6]/50'
                                      : 'bg-[#2a2117] text-[#f2e2c2] border border-[#c89a4d]/40 hover:bg-[#3a2d1f]'
                                  }`}
                                >
                                  {ship.deployed ? 'Deployed' : 'Deploy'}
                                </button>
                                {!isFlagship && (
                                  <button
                                    type="button"
                                    onClick={() => onDesignateFlagship(ship.id)}
                                    className="px-2 py-1 rounded text-[11px] bg-[#241d15] hover:bg-[#34291d] border border-[#c89a4d]/35 text-[#e8c67c] cursor-pointer"
                                  >
                                    Flagship
                                  </button>
                                )}
                                {repairInfo.missingHull > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => onRepairShip(ship.id)}
                                    className="px-2.5 py-1 rounded text-[11px] font-semibold bg-[#204531] hover:bg-[#2a5c41] text-[#baf7d0] border border-[#4ade80]/45 cursor-pointer"
                                  >
                                    Repair ({repairInfo.gold}g)
                                  </button>
                                )}
                                {!ship.legendaryId && (
                                  <select
                                    aria-label={`Assign role for ${ship.name}`}
                                    value={ship.role}
                                    onChange={(e) => onAssignRole(ship.id, e.target.value as FleetShipRole)}
                                    className="px-2 py-1 rounded text-[11px] bg-[#1a222c] border border-[#c89a4d]/35 text-[#e6dac3]"
                                  >
                                    {FLEET_ROLE_ORDER.filter((r) => r !== 'special_flagship').map((r) => (
                                      <option key={r} value={r}>
                                        {FLEET_ROLE_SPECS[r].name}
                                      </option>
                                    ))}
                                  </select>
                                )}
                                {fleet.ships.length > 1 && !ship.legendaryId && (
                                  <button
                                    type="button"
                                    onClick={() => onDismissShip(ship.id)}
                                    className="px-2 py-1 rounded text-[11px] bg-[#2e1818] hover:bg-[#422020] text-[#fca5a5] border border-[#ef4444]/35 cursor-pointer"
                                  >
                                    Dismiss
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </div>

                        {/* Hull Bar */}
                        <div className="mt-2.5 flex items-center gap-2">
                          <span className="text-[10px] uppercase tracking-wider text-[#b5a78e] w-9">
                            {ship.sunk ? 'SUNK' : 'HULL'}
                          </span>
                          <div className="flex-1 h-2 bg-[#090e14] rounded-sm overflow-hidden border border-[#c89a4d]/30">
                            <div
                              className={`h-full ${
                                ship.sunk ? 'bg-[#991b1b]' : hullPct < 45 ? 'bg-[#dc5336]' : 'bg-[#3ea672]'
                              }`}
                              style={{ width: `${hullPct}%` }}
                            />
                          </div>
                          <span className="font-mono-num text-[11px] text-[#f0e2c6] w-16 text-right">
                            {Math.round(ship.hull)}/{ship.maxHull}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right 5 cols: Naval Shipyard & 5 Legendary Warships */}
              <div className="lg:col-span-5 space-y-5">
                <div className="rounded border border-[#c89a4d]/35 bg-[#171410] p-4">
                  <h3 className="font-display text-sm font-bold text-[#e8bf70] mb-2.5">
                    Fleet Recruitment Shipyard (6 Roles)
                  </h3>
                  <div className="space-y-2">
                    {FLEET_ROLE_ORDER.filter((r) => r !== 'special_flagship').map((roleId) => {
                      const spec = FLEET_ROLE_SPECS[roleId];
                      const canAfford = hud.progression.gold >= spec.recruitCost && hud.progression.level >= spec.minLevel;
                      return (
                        <div
                          key={roleId}
                          className="flex items-center justify-between gap-2 p-2.5 rounded bg-[#201a14] border border-[#c89a4d]/25"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#f7e8ca]">
                              {spec.name}{' '}
                              <span className="text-[10px] font-normal text-[#9eb2be]">Lv.{spec.minLevel}+</span>
                            </div>
                            <div className="text-[11px] text-[#bfb199] truncate">{spec.tagline}</div>
                            <div className="text-[10px] font-mono-num text-[#98c6d4] mt-0.5">
                              HP {spec.maxHull} · Spd {spec.speed} · Fire {spec.firepower}
                            </div>
                          </div>
                          <button
                            type="button"
                            data-recruit-role={roleId}
                            onClick={() => onRecruitShip(roleId)}
                            className={`px-3 py-1.5 rounded text-xs font-bold shrink-0 cursor-pointer ${
                              canAfford
                                ? 'bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08]'
                                : 'bg-[#2a231c] text-[#9b8d77] border border-[#c89a4d]/25'
                            }`}
                          >
                            {spec.recruitCost}g
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded border border-[#a855f7]/45 bg-[#171221] p-4">
                  <h3 className="font-display text-sm font-bold text-[#e9b8ff] mb-2.5">
                    5 Legendary Warships
                  </h3>
                  <div className="space-y-2">
                    {LEGENDARY_WARSHIP_ORDER.map((legId) => {
                      const spec = LEGENDARY_WARSHIPS[legId];
                      const owned = fleet.ships.some((s) => s.legendaryId === legId);
                      return (
                        <div
                          key={legId}
                          className="p-2.5 rounded bg-[#21192e] border border-[#c084fc]/30 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#f8e6ff]">{spec.name}</div>
                            <div className="text-[10px] text-[#cbb6de]">{spec.strengths}</div>
                            <div className="text-[10px] font-mono-num text-[#ffd86b] mt-0.5">
                              HP {spec.maxHull} · Spd {spec.speed} · Fire {spec.firepower} · Fleet Lv.{spec.minFleetLevel}+
                            </div>
                          </div>
                          {owned ? (
                            <span className="text-[10px] font-bold uppercase px-2 py-1 rounded bg-[#1d4231] text-[#86efac] shrink-0">
                              Owned
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onCommissionLegendary(legId)}
                              className="px-2.5 py-1.5 rounded text-[11px] font-bold bg-[#9333ea] hover:bg-[#a855f7] text-white shrink-0 cursor-pointer"
                            >
                              {spec.cost}g
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 2: TACTICAL MAP & ORDERS ==================== */}
          {activeTab === 'tactical' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left 7 cols: Live Interactive Tactical Battle Map */}
              <div className="lg:col-span-7 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-[#f7e5be]">
                    Live Tactical Naval Chart (Click Enemy or Fortress to Designate Target)
                  </h3>
                  {summary.activeBattle && (
                    <span className="text-[11px] font-bold text-[#ff9f7f]">
                      LIVE BATTLE: {summary.activeBattle.title}
                    </span>
                  )}
                </div>

                <div className="rounded border border-[#9d753b]/60 bg-[#0b1824] p-2">
                  <svg
                    viewBox={`0 0 ${mapW} ${mapH}`}
                    data-testid="fleet-tactical-svg"
                    className="w-full h-auto rounded"
                    role="img"
                    aria-label="Live Tactical Fleet Map"
                  >
                    <rect width={mapW} height={mapH} fill="#0c1d2b" />
                    {[96, 192, 288, 384].map((gx) => (
                      <line key={gx} x1={gx} y1="0" x2={gx} y2={mapH} stroke="#38bdf8" strokeOpacity="0.12" strokeDasharray="4 4" />
                    ))}
                    {[85, 170, 255].map((gy) => (
                      <line key={gy} x1="0" y1={gy} x2={mapW} y2={gy} stroke="#38bdf8" strokeOpacity="0.12" strokeDasharray="4 4" />
                    ))}

                    {/* Formation Preview Vectors around Player Flagship */}
                    {previewSlots.map((slot, i) => (
                      <g key={`slot_${i}`}>
                        <line
                          x1={playerPt.sx}
                          y1={playerPt.sy}
                          x2={slot.sx}
                          y2={slot.sy}
                          stroke="#38bdf8"
                          strokeOpacity="0.4"
                          strokeWidth="1.2"
                          strokeDasharray="3 3"
                        />
                        <circle cx={slot.sx} cy={slot.sy} r="3.2" fill="none" stroke="#38bdf8" strokeOpacity="0.65" />
                      </g>
                    ))}

                    {/* Player Flagship Marker */}
                    <g transform={`translate(${playerPt.sx}, ${playerPt.sy})`}>
                      <polygon
                        points="0,-8 6,6 0,2.5 -6,6"
                        fill="#ffd86b"
                        stroke="#09131c"
                        strokeWidth="1.4"
                        transform={`rotate(${(hud.shipHeading * 180) / Math.PI})`}
                      />
                      <text
                        x="0"
                        y="17"
                        textAnchor="middle"
                        fontSize="8.5"
                        fontWeight="800"
                        fill="#ffe599"
                        paintOrder="stroke"
                        stroke="#09131c"
                        strokeWidth="2.4"
                      >
                        Your Flagship
                      </text>
                    </g>

                    {/* Active Harbor Blockade Rings */}
                    {fleet.blockades
                      .filter((b) => b.active)
                      .map((blk) => {
                        const pt = toMap(blk.x, blk.z);
                        return (
                          <g key={`tac_blk_${blk.id}`} transform={`translate(${pt.sx}, ${pt.sy})`}>
                            <circle r="8.5" fill="#f97316" fillOpacity="0.28" stroke="#f97316" strokeWidth="1.8" strokeDasharray="3 2" />
                            <text
                              x="0"
                              y="18"
                              textAnchor="middle"
                              fontSize="7.5"
                              fontWeight="700"
                              fill="#fdba74"
                              paintOrder="stroke"
                              stroke="#09131c"
                              strokeWidth="2.2"
                            >
                              Blockade
                            </text>
                          </g>
                        );
                      })}

                    {/* Live Contacts */}
                    {summary.tacticalContacts.map((c) => {
                      const pt = toMap(c.x, c.z);
                      const isSelected = fleet.selectedTargetId === c.id;
                      const clickable = c.kind === 'enemy' || c.kind === 'fortress';
                      const fill =
                        c.kind === 'ally'
                          ? '#38bdf8'
                          : c.kind === 'convoy'
                            ? '#4ade80'
                            : c.kind === 'fortress'
                              ? FACTION_COLORS[c.controllingFaction ?? 'royal_navy']
                              : '#ef4444';

                      return (
                        <g
                          key={c.id}
                          transform={`translate(${pt.sx}, ${pt.sy})`}
                          onClick={clickable ? () => onSelectTarget(c.id) : undefined}
                          className={clickable ? 'cursor-pointer' : undefined}
                        >
                          {isSelected && (
                            <circle r="13" fill="none" stroke="#ffd86b" strokeWidth="2" strokeDasharray="3 2" />
                          )}
                          {c.kind === 'fortress' ? (
                            <rect
                              x="-7"
                              y="-7"
                              width="14"
                              height="14"
                              fill={fill}
                              stroke="#f7e5be"
                              strokeWidth="1.6"
                            />
                          ) : (
                            <polygon
                              points="0,-7 5,5 0,2 -5,5"
                              fill={fill}
                              stroke="#09131c"
                              strokeWidth="1.2"
                              transform={`rotate(${(c.heading * 180) / Math.PI})`}
                            />
                          )}
                          <text
                            x="0"
                            y="-10"
                            textAnchor="middle"
                            fontSize="8.5"
                            fontWeight="700"
                            fill="#eef4f8"
                            paintOrder="stroke"
                            stroke="#09131c"
                            strokeWidth="2.4"
                          >
                            {c.name.length > 22 ? c.name.slice(0, 20) + '…' : c.name}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {/* Selected Target / Capture Strip */}
                <div className="rounded border border-[#c89a4d]/30 bg-[#181511] p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="text-[#b8aa92]">Designated Target: </span>
                    <strong className="text-[#ffd86b]">
                      {selectedContact ? `${selectedContact.name} (${selectedContact.hp}/${selectedContact.maxHp} HP)` : 'Auto-Acquire Nearest Hostile'}
                    </strong>
                  </div>
                  <div className="flex items-center gap-2">
                    {disabledCapturable && (
                      <button
                        type="button"
                        onClick={() => onCaptureDisabledShip(disabledCapturable.id)}
                        className="px-3 py-1 rounded bg-[#22c55e] text-[#081a0f] font-bold text-xs cursor-pointer"
                      >
                        Capture {disabledCapturable.name}
                      </button>
                    )}
                    {fleet.selectedTargetId && (
                      <button
                        type="button"
                        onClick={() => onSelectTarget(null)}
                        className="px-2.5 py-1 rounded bg-[#292118] text-[#dfd1b8] border border-[#c89a4d]/35 text-[11px] cursor-pointer"
                      >
                        Clear Lock
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Right 5 cols: 6 Naval Formations + 7 Tactical Orders */}
              <div className="lg:col-span-5 space-y-4">
                <div className="rounded border border-[#c89a4d]/35 bg-[#171410] p-4">
                  <h4 className="font-display text-sm font-bold text-[#8adbf9] mb-2">
                    Naval Formations (6)
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    {NAVAL_FORMATION_ORDER.map((formId) => {
                      const f = NAVAL_FORMATIONS[formId];
                      const active = fleet.activeFormation === formId;
                      return (
                        <button
                          key={formId}
                          type="button"
                          data-formation-id={formId}
                          onClick={() => onSetFormation(formId)}
                          className={`text-left p-2.5 rounded border cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#1a3d52] border-[#56c3e6] text-[#ecfbff]'
                              : 'bg-[#211b15] border-[#c89a4d]/25 text-[#d7c9b0] hover:bg-[#2c231a]'
                          }`}
                        >
                          <div className="text-xs font-bold">{f.name}</div>
                          <div className="text-[10px] opacity-80 mt-0.5 leading-snug">{f.tacticalEffect}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded border border-[#c89a4d]/35 bg-[#171410] p-4">
                  <h4 className="font-display text-sm font-bold text-[#ffd86b] mb-2">
                    Tactical Fleet Orders (7)
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    {FLEET_COMMAND_ORDER.map((cmdId) => {
                      const cmd = FLEET_COMMANDS[cmdId];
                      const active = fleet.fleetCommand === cmdId;
                      return (
                        <button
                          key={cmdId}
                          type="button"
                          data-command-id={cmdId}
                          onClick={() => onIssueCommand(cmdId, fleet.selectedTargetId)}
                          className={`text-left p-2.5 rounded border cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#c98f2e] border-[#ffe394] text-[#140e08]'
                              : 'bg-[#211b15] border-[#c89a4d]/25 text-[#d7c9b0] hover:bg-[#2c231a]'
                          }`}
                        >
                          <div className="text-xs font-bold">{cmd.label}</div>
                          <div className="text-[10px] opacity-85 mt-0.5 leading-snug">{cmd.description}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 3: FORTRESSES & BLOCKADES ==================== */}
          {activeTab === 'fortresses' && (
            <div className="space-y-5">
              <div>
                <h3 className="font-display text-sm font-bold text-[#f7e5be] mb-2.5">
                  Coastal Fortresses (3 Destructible Bastions · Naval Bombardment &amp; On-Foot Capture)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {FORTRESS_ORDER.map((fId) => {
                    const fort = fleet.fortresses[fId];
                    const intactBat = fort.batteries.filter((b) => !b.destroyed).length;
                    const landingReady = isFortressLandingAvailable(fort);
                    const ownedByPlayer = fort.controllingFaction === 'free_sailors';
                    const factionName = FACTIONS[fort.controllingFaction].name;
                    return (
                      <div
                        key={fId}
                        data-testid={`fortress-card-${fId}`}
                        className="rounded border border-[#c89a4d]/35 bg-[#181511] p-4 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="font-display text-sm font-bold text-[#fcf0d6]">
                                {fort.name}
                              </div>
                              <div className="text-[11px] text-[#9eb2be] capitalize">
                                {fort.regionId.replace(/_/g, ' ')} · ({fort.x}, {fort.z})
                              </div>
                            </div>
                            <span
                              className="text-[10px] font-bold px-2 py-0.5 rounded text-white shrink-0"
                              style={{ backgroundColor: FACTION_COLORS[fort.controllingFaction] }}
                            >
                              {factionName}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                            <div className="p-2 rounded bg-[#211b15]">
                              <div className="text-[#b5a78e]">Cannon Batteries</div>
                              <div className="font-mono-num font-bold text-[#ffad73]">
                                {intactBat} / {fort.batteries.length} Active
                              </div>
                            </div>
                            <div className="p-2 rounded bg-[#211b15]">
                              <div className="text-[#b5a78e]">Ammo Depot</div>
                              <div className={`font-bold ${!fort.ammoDepotIntact ? 'text-[#86efac]' : 'text-[#fca5a5]'}`}>
                                {!fort.ammoDepotIntact ? 'Detonated' : 'Intact'}
                              </div>
                            </div>
                            <div className="p-2 rounded bg-[#211b15]">
                              <div className="text-[#b5a78e]">Command Keep</div>
                              <div className="font-mono-num font-bold text-[#f7e5be]">
                                {Math.round(fort.commandCenterHp)}/{fort.commandCenterMaxHp}
                              </div>
                            </div>
                            <div className="p-2 rounded bg-[#211b15]">
                              <div className="text-[#b5a78e]">Landing Beach</div>
                              <div className={`font-bold ${landingReady ? 'text-[#86efac]' : 'text-[#fbbf24]'}`}>
                                {ownedByPlayer ? 'Secured' : landingReady ? 'Open Assault' : 'Defended'}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 pt-2 border-t border-[#c89a4d]/20">
                          {ownedByPlayer ? (
                            <span className="text-xs font-semibold text-[#86efac]">
                              Controlled by Your Fleet · Safe Repair Wharf Active
                            </span>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  onLaunchFortressSiege(fort.id);
                                  onClose();
                                }}
                                className="flex-1 px-3 py-1.5 rounded bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-bold text-xs cursor-pointer"
                              >
                                Launch Siege
                              </button>
                              {landingReady && (
                                <button
                                  type="button"
                                  onClick={() => onCaptureFortress(fort.id)}
                                  className="px-3 py-1.5 rounded bg-[#22c55e] hover:bg-[#4ade80] text-[#081a0f] font-bold text-xs cursor-pointer"
                                >
                                  Capture Keep
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="font-display text-sm font-bold text-[#ffad73] mb-2.5">
                  Harbor Blockades (Affect Real Port Trade Prices Until Broken)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {fleet.blockades.map((blk) => {
                    const remaining = Math.max(0, blk.shipsRequired - blk.shipsDefeated);
                    return (
                      <div
                        key={blk.id}
                        data-testid={`blockade-card-${blk.id}`}
                        className={`rounded border p-4 flex flex-col justify-between gap-2.5 ${
                          blk.active
                            ? 'bg-[#241614] border-[#ea580c]/55'
                            : 'bg-[#14201a] border-[#22c55e]/40'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-sm font-bold text-[#fcf0d6]">
                              {blk.label}
                            </span>
                            <span
                              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                                blk.active ? 'bg-[#9a3412] text-[#ffedd5]' : 'bg-[#166534] text-[#dcfce7]'
                              }`}
                            >
                              {blk.active ? 'Blockaded' : 'Open Sea'}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#cbbca1] mt-1">
                            {blk.active
                              ? `${FACTIONS[blk.enforcingFaction].name} warships enforcing +${blk.priceSurchargePct}% port trade surcharge (${remaining}/${blk.shipsRequired} ships left).`
                              : 'Blockade broken! Trade routes and standard port prices restored.'}
                          </p>
                        </div>
                        {blk.active && (
                          <button
                            type="button"
                            onClick={() => {
                              onLaunchBlockadeBattle(blk.id);
                              onClose();
                            }}
                            className="w-full py-1.5 rounded bg-[#ea580c] hover:bg-[#f97316] text-white font-bold text-xs cursor-pointer"
                          >
                            Engage Blockade (+340g)
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 4: WAR OF THE SEVEN SEAS ==================== */}
          {activeTab === 'campaign' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-bold text-[#ffd86b]">
                    The War of the Seven Seas — 6-Mission Naval War Campaign
                  </h3>
                  <p className="text-xs text-[#cbbca1]">
                    Command your pirate squadron across blockades, convoy escorts, fortress sieges, ship captures, and the Supreme Armada.
                  </p>
                </div>
                <span className="font-mono-num text-xs font-bold px-3 py-1 rounded bg-[#1d2834] text-[#8adbf9] border border-[#38bdf8]/40">
                  {WAR_CAMPAIGN_ORDER.filter((id) => fleet.warCampaign[id]?.completed).length} / 6 Completed
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {WAR_CAMPAIGN_ORDER.map((mId, idx) => {
                  const spec = WAR_CAMPAIGN_MISSIONS[mId];
                  const prog = fleet.warCampaign[mId];
                  const prevCompleted = idx === 0 || Boolean(fleet.warCampaign[WAR_CAMPAIGN_ORDER[idx - 1]]?.completed);
                  const unlocked = prevCompleted || Boolean(prog?.completed);
                  const isActive = fleet.activeWarMissionId === mId && !prog?.completed;
                  return (
                    <div
                      key={mId}
                      data-testid={`war-mission-${mId}`}
                      className={`rounded border p-4 flex flex-col justify-between gap-3 ${
                        prog?.completed
                          ? 'bg-[#14231c] border-[#22c55e]/45'
                          : isActive
                            ? 'bg-[#1a2533] border-[#ffd86b]/70'
                            : unlocked
                              ? 'bg-[#1a1612] border-[#c89a4d]/35'
                              : 'bg-[#141312] border-[#52493d]/30 opacity-70'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-[10px] uppercase tracking-wider font-bold text-[#e2b254]">
                              Mission {spec.number} · {spec.objectiveKind.replace(/_/g, ' ')}
                            </div>
                            <h4 className="font-display text-sm font-bold text-[#fcf0d6]">
                              {spec.title}
                            </h4>
                          </div>
                          <span className="font-mono-num text-xs font-bold text-[#ffd86b] shrink-0">
                            +{spec.rewardGold}g · +{spec.rewardXp} XP
                          </span>
                        </div>
                        <p className="text-xs text-[#d6cab2] leading-relaxed">{spec.briefing}</p>
                        <div className="text-[11px] text-[#8adbf9]">
                          Objective: {spec.objectiveText}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-[#c89a4d]/20">
                        <span className="text-[11px] text-[#b8aa92]">
                          Orders From: <strong className="text-[#f2e2c2]">{spec.giver}</strong>
                        </span>
                        {prog?.completed ? (
                          <span className="text-xs font-bold text-[#86efac]">Completed</span>
                        ) : unlocked ? (
                          <button
                            type="button"
                            data-launch-mission={mId}
                            onClick={() => onLaunchWarMission(mId)}
                            className="px-3.5 py-1.5 rounded bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-bold text-xs cursor-pointer"
                          >
                            {isActive ? 'Relaunch Battle' : 'Launch Mission'}
                          </button>
                        ) : (
                          <span className="text-[11px] text-[#9c8f7a]">Complete Mission {spec.number - 1}</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== TAB 5: TERRITORY CONTROL ==================== */}
          {activeTab === 'territory' && (
            <div className="space-y-4">
              <div className="rounded border border-[#38bdf8]/35 bg-[#12202d] p-3.5 text-xs text-[#cde7f5]">
                <strong className="text-[#ffd86b]">Persistent Maritime Control (Single-Player Campaign State):</strong>{' '}
                Capturing coastal fortresses, breaking harbor blockades, and winning War of the Seven Seas battles shifts faction influence across all 4 strategic sea zones, altering port tariffs and regional security.
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {TERRITORY_ZONE_ORDER.map((zId) => {
                  const zone = fleet.territories[zId];
                  const ctrlFaction = FACTIONS[zone.controllingFaction];
                  const zonePorts = Object.entries(PORT_TO_TERRITORY_ZONE)
                    .filter(([, z]) => z === zId)
                    .map(([p]) => p.replace(/_/g, ' '));
                  return (
                    <div
                      key={zId}
                      data-testid={`territory-card-${zId}`}
                      className="rounded border border-[#c89a4d]/35 bg-[#181511] p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-display text-sm font-bold text-[#fcf0d6]">{zone.name}</h4>
                          <div className="text-[11px] text-[#b8aa92] capitalize">
                            Ports: {zonePorts.join(', ')} · Threat: {zone.dangerLevel}
                          </div>
                        </div>
                        <span
                          className="text-[10px] font-bold px-2 py-0.5 rounded text-white shrink-0"
                          style={{ backgroundColor: FACTION_COLORS[zone.controllingFaction] }}
                        >
                          {ctrlFaction.name}
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        {FACTION_ORDER.map((fId) => {
                          const val = Math.round(zone.influence[fId] ?? 0);
                          return (
                            <div key={fId} className="flex items-center gap-2 text-[11px]">
                              <span className="w-32 text-[#d6cab2] truncate">{FACTIONS[fId].name}</span>
                              <div className="flex-1 h-2 bg-[#0a0f15] rounded-sm overflow-hidden">
                                <div
                                  className="h-full"
                                  style={{ width: `${val}%`, backgroundColor: FACTION_COLORS[fId] }}
                                />
                              </div>
                              <span className="font-mono-num w-9 text-right text-[#f7e5be]">{val}%</span>
                            </div>
                          );
                        })}
                      </div>

                      <div className="text-[11px] text-[#9eb2be] pt-2 border-t border-[#c89a4d]/20">
                        {zone.controllingFaction === 'free_sailors'
                          ? 'Free Sailors Dominance: Favorable port discounts & friendly harbor patrols.'
                          : zone.controllingFaction === 'golden_trade'
                            ? 'Golden Trade Dominance: Stable mercantile markets & convoy trade.'
                            : `${ctrlFaction.name} Dominance: Elevated tariffs & hostile patrols until contested.`}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
