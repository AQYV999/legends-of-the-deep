import React, { useState } from 'react';
import { ACHIEVEMENTS, ISLANDS } from '../game/constants';
import { SHIP_CLASS_SPECS } from '../game/navalCombat';
import {
  CREW_ROLE_SPECS,
  FACTION_ORDER,
  FACTIONS,
  getMaxCrewSlots,
  getReputationTierMeta,
} from '../game/society';
import type { CrewRole, HudSnapshot } from '../game/types';

export type CrewProfileTab = 'crew' | 'profile';

const CREW_ROLES: CrewRole[] = ['sailor', 'gunner', 'repairer', 'navigator', 'mercenary'];

interface CrewProfileModalProps {
  hud: HudSnapshot;
  initialTab?: CrewProfileTab;
  onRecruit: (candidateId: string) => void;
  onDismiss: (memberId: string) => void;
  onAssignRole: (memberId: string, role: CrewRole) => void;
  onUpgradeSkill: (memberId: string) => void;
  onSetCaptainName: (name: string) => void;
  onOpenMastery?: () => void;
  onClose: () => void;
}

export const CrewProfileModal: React.FC<CrewProfileModalProps> = ({
  hud,
  initialTab = 'crew',
  onRecruit,
  onDismiss,
  onAssignRole,
  onUpgradeSkill,
  onSetCaptainName,
  onOpenMastery,
  onClose,
}) => {
  const [tab, setTab] = useState<CrewProfileTab>(initialTab);
  const [nameInput, setNameInput] = useState(hud.progression.society.profile.captainName);

  const society = hud.progression.society;
  const maxSlots = getMaxCrewSlots(hud.shipClass);
  const shipSpec = SHIP_CLASS_SPECS[hud.shipClass] ?? SHIP_CLASS_SPECS.sloop;
  const bonuses = hud.crewBonusSummary;
  const unlockedAchs = hud.progression.logbook.unlockedAchievements;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060d14]/84 p-4">
      <div className="parchment-panel rounded-lg w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#c89a4d]/35 gap-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-widest font-semibold">
              <span className="text-[#d9a441]">Ship Articles, Crew Roster &amp; Career Record</span>
              <span className="text-[#8a7d6a]">·</span>
              <span style={{ color: hud.endgame.equippedTitleColor }}>
                {hud.endgame.equippedTitleLabel}
              </span>
            </div>
            <h2 className="font-display text-xl font-bold text-[#f7e5be]">
              {society.profile.captainName} · {shipSpec.name}
            </h2>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="font-mono-num text-sm font-bold text-[#ffd86b]">
              {hud.progression.gold} Gold
            </span>
            {onOpenMastery && (
              <button
                type="button"
                onClick={onOpenMastery}
                className="px-3 py-2 bg-[#c98f2e] hover:bg-[#dfa43f] rounded text-xs font-bold text-[#140e08] cursor-pointer"
              >
                Mastery [Y]
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer"
            >
              Close [K]
            </button>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="px-6 py-2.5 bg-[#18120d] border-b border-[#c89a4d]/25 flex items-center justify-between gap-3">
          <div className="flex gap-1.5">
            <button
              type="button"
              data-crew-tab="crew"
              onClick={() => setTab('crew')}
              className={`px-3.5 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                tab === 'crew'
                  ? 'bg-[#c98f2e] text-[#140e08]'
                  : 'bg-[#211912] text-[#d6c8af] border border-[#c89a4d]/30 hover:bg-[#2d2218]'
              }`}
            >
              Crew Roster &amp; Tavern ({society.crew.length}/{maxSlots})
            </button>
            <button
              type="button"
              data-crew-tab="profile"
              onClick={() => setTab('profile')}
              className={`px-3.5 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                tab === 'profile'
                  ? 'bg-[#c98f2e] text-[#140e08]'
                  : 'bg-[#211912] text-[#d6c8af] border border-[#c89a4d]/30 hover:bg-[#2d2218]'
              }`}
            >
              Captain Profile &amp; Achievements
            </button>
          </div>
          <span className="text-xs text-[#cbbca1]">
            Lv.{hud.progression.level} {hud.progression.rankTitle}
          </span>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {/* TAB 1: CREW ROSTER & TAVERN */}
          {tab === 'crew' && (
            <div className="space-y-5">
              {/* Live Crew Ship Bonus Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
                <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-2.5">
                  <div className="text-[10px] text-[#baa98f]">Berths</div>
                  <div className="font-mono-num text-base font-bold text-[#f7e5be]">
                    {society.crew.length}/{maxSlots}
                  </div>
                </div>
                <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-2.5">
                  <div className="text-[10px] text-[#baa98f]">Sail Speed</div>
                  <div className="font-mono-num text-base font-bold text-[#9bdbf5]">
                    +{bonuses.speedPct}%
                  </div>
                </div>
                <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-2.5">
                  <div className="text-[10px] text-[#baa98f]">Reload Boost</div>
                  <div className="font-mono-num text-base font-bold text-[#ffb26b]">
                    +{bonuses.reloadPct}%
                  </div>
                </div>
                <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-2.5">
                  <div className="text-[10px] text-[#baa98f]">Auto Repair</div>
                  <div className="font-mono-num text-base font-bold text-[#7ef2b8]">
                    +{bonuses.repairPerSec}/s
                  </div>
                </div>
                <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-2.5">
                  <div className="text-[10px] text-[#baa98f]">Trade Margin</div>
                  <div className="font-mono-num text-base font-bold text-[#ffd86b]">
                    +{bonuses.tradeBonusPct}%
                  </div>
                </div>
                <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-2.5">
                  <div className="text-[10px] text-[#baa98f]">Shore Escort</div>
                  <div className="text-xs font-bold mt-1 text-[#f5e7cb]">
                    {bonuses.mercenaryActive ? 'Active' : 'None'}
                  </div>
                </div>
              </div>

              {/* Active Crew Members */}
              <div>
                <div className="flex items-baseline justify-between mb-2">
                  <h3 className="font-display text-sm font-bold text-[#e5bb68]">
                    Active Ship Crew
                  </h3>
                  <span className="text-xs text-[#b9aa90]">
                    Crew Share: up to <strong className="font-mono-num text-[#ffd86b]">{bonuses.totalWages}g</strong> per voyage payout (capped at 25%)
                  </span>
                </div>

                {society.crew.length === 0 ? (
                  <div className="bg-[#1b1510] border border-[#c89a4d]/25 rounded p-4 text-xs text-[#c7baa2]">
                    You are currently sailing solo. Hire sailors, gunners, repairers, navigators, or a shore mercenary from the Tavern Recruits below to boost ship performance!
                  </div>
                ) : (
                  <div className="space-y-3">
                    {society.crew.map((member) => {
                      const trainCost = 110 + member.skillLevel * 85;
                      const maxLevel = member.skillLevel >= 5;
                      const canTrain = !maxLevel && hud.progression.gold >= trainCost;
                      return (
                        <div
                          key={member.id}
                          data-active-crew={member.id}
                          className="bg-[#211912] border border-[#c89a4d]/35 rounded p-4 space-y-2.5"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <div
                                className="w-9 h-9 rounded border border-[#f2d699]/60 flex items-center justify-center font-display text-sm font-bold text-[#faf0d7] shrink-0"
                                style={{ backgroundColor: member.coatHex }}
                              >
                                {member.name.slice(0, 1)}
                              </div>
                              <div>
                                <div className="flex items-baseline gap-2 flex-wrap">
                                  <span className="font-display text-sm font-bold text-[#faf0d7]">
                                    {member.name}
                                  </span>
                                  <span className="text-xs font-semibold text-[#ffd86b]">
                                    {member.quality} · Lv.{member.skillLevel}/5
                                  </span>
                                  <span className="text-[11px] font-mono-num text-[#b9aa90]">
                                    XP {member.xp}/{member.skillLevel * 130} · Share {member.wage}g
                                  </span>
                                </div>
                                <div className="text-xs text-[#cbbca1] mt-0.5">
                                  {member.trait} — {CREW_ROLE_SPECS[member.role].detail}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                disabled={!canTrain}
                                onClick={() => onUpgradeSkill(member.id)}
                                className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer ${
                                  maxLevel
                                    ? 'bg-[#2a3b2e] text-[#8be3b1] cursor-default'
                                    : canTrain
                                      ? 'bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08]'
                                      : 'bg-[#1a1612] text-[#6d6253] cursor-not-allowed'
                                }`}
                              >
                                {maxLevel ? 'Elite Max' : `Train · ${trainCost}g`}
                              </button>
                              <button
                                type="button"
                                onClick={() => onDismiss(member.id)}
                                className="px-3 py-1.5 bg-[#4a1c19] hover:bg-[#662420] border border-[#d46055]/45 rounded text-xs font-semibold text-[#ffd8d1] cursor-pointer"
                              >
                                Dismiss
                              </button>
                            </div>
                          </div>

                          {/* Role Assignment Strip */}
                          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#c89a4d]/20">
                            <span className="text-[11px] text-[#baa98f] mr-1">Assign Role:</span>
                            {CREW_ROLES.map((role) => (
                              <button
                                key={role}
                                type="button"
                                onClick={() => onAssignRole(member.id, role)}
                                className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                                  member.role === role
                                    ? 'bg-[#c98f2e] text-[#140e08]'
                                    : 'bg-[#18120d] text-[#d6c8af] border border-[#c89a4d]/25 hover:bg-[#2a2016]'
                                }`}
                              >
                                {CREW_ROLE_SPECS[role].label}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Tavern Recruits */}
              <div>
                <h3 className="font-display text-sm font-bold text-[#e5bb68] mb-2">
                  Harbor Tavern Recruits ({society.recruitPool.length} Available)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {society.recruitPool.map((cand) => {
                    const berthsFull = society.crew.length >= maxSlots;
                    const canAfford = hud.progression.gold >= cand.hireCost;
                    const canHire = !berthsFull && canAfford;
                    return (
                      <div
                        key={cand.id}
                        className="bg-[#1c1510] border border-[#c89a4d]/30 rounded p-3.5 flex flex-col justify-between gap-2.5"
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className="w-8 h-8 rounded border border-[#f2d699]/50 flex items-center justify-center font-display text-xs font-bold text-[#faf0d7] shrink-0"
                            style={{ backgroundColor: cand.coatHex }}
                          >
                            {cand.name.slice(0, 1)}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-[#faf0d7]">{cand.name}</div>
                            <div className="text-[11px] text-[#d9a441]">
                              {CREW_ROLE_SPECS[cand.role].label} · {cand.quality} Lv.{cand.skillLevel} ·{' '}
                              <span className="text-[#8adbf9]">{CREW_ROLE_SPECS[cand.role].shortEffect}</span>
                            </div>
                            <div className="text-[11px] text-[#b9aa90] mt-0.5">{cand.trait}</div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-[#c89a4d]/20">
                          <span className="text-[11px] font-mono-num text-[#cbbca1]">
                            Share {cand.wage}g/payout
                          </span>
                          <button
                            type="button"
                            data-recruit-crew={cand.id}
                            disabled={!canHire}
                            onClick={() => onRecruit(cand.id)}
                            className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer ${
                              canHire
                                ? 'bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08]'
                                : 'bg-[#1a1612] text-[#6d6253] cursor-not-allowed'
                            }`}
                          >
                            {berthsFull ? 'Berths Full' : `Recruit · ${cand.hireCost}g`}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: CAPTAIN PROFILE & ACHIEVEMENTS */}
          {tab === 'profile' && (
            <div className="space-y-5">
              {/* Captain Identity & Name Editor */}
              <div className="bg-[#1c1510] border border-[#c89a4d]/35 rounded p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-[#d9a441] font-semibold">
                    Captain&apos;s Commission
                  </div>
                  <div className="font-display text-lg font-bold text-[#faf0d7]">
                    {society.profile.captainName}
                  </div>
                  <div className="text-xs text-[#cbbca1]">
                    Lv.{hud.progression.level} {hud.progression.rankTitle} · {hud.notorietyRank} ·{' '}
                    Bounty <strong className="font-mono-num text-[#ffd86b]">{society.playerBounty}g</strong>
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onSetCaptainName(nameInput);
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    aria-label="Captain Name"
                    data-testid="captain-name-input"
                    maxLength={28}
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    className="bg-[#120e0b] border border-[#c89a4d]/45 rounded px-3 py-1.5 text-xs text-[#faf0d7] w-48 focus:outline-none focus:border-[#ffd86b]"
                    placeholder="Enter captain name"
                  />
                  <button
                    type="submit"
                    data-testid="save-captain-name"
                    className="px-3.5 py-1.5 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-bold text-xs rounded cursor-pointer"
                  >
                    Rename
                  </button>
                </form>
              </div>

              {/* Career Statistics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Total Gold Earned', value: `${society.profile.totalGoldEarned}g` },
                  { label: 'Voyages Completed', value: `${society.profile.voyagesCompleted}` },
                  { label: 'Bounties Claimed', value: `${society.profile.bountiesCompleted}` },
                  { label: 'Trade Deals', value: `${society.profile.tradeDealsCompleted}` },
                  { label: 'Net Trade Profit', value: `${society.profile.tradeProfitTotal >= 0 ? '+' : ''}${society.profile.tradeProfitTotal}g` },
                  { label: 'Ships Sunk / Boarded', value: `${hud.progression.stats.shipsSunk} / ${hud.progression.stats.shipsBoarded}` },
                  { label: 'Treasures Unearthed', value: `${hud.progression.stats.treasuresFound}` },
                  { label: 'Islands Charted', value: `${hud.progression.discoveredIslands.length}/${ISLANDS.length}` },
                ].map((stat) => (
                  <div key={stat.label} className="bg-[#1b1510] border border-[#c89a4d]/25 rounded p-3">
                    <div className="text-[10px] uppercase tracking-wider text-[#baa98f]">{stat.label}</div>
                    <div className="font-mono-num text-base font-bold text-[#f7e5be] mt-1">{stat.value}</div>
                  </div>
                ))}
              </div>

              {/* Faction Standing Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {FACTION_ORDER.map((fid) => {
                  const rep = society.reputation[fid] ?? 0;
                  const meta = getReputationTierMeta(rep);
                  return (
                    <div key={fid} className="bg-[#18120d] border border-[#c89a4d]/25 rounded px-3 py-2">
                      <div className="text-[11px] font-bold text-[#faf0d7] truncate">{FACTIONS[fid].name}</div>
                      <div className="text-xs font-mono-num text-[#ffd86b] mt-0.5">
                        {meta.tier} ({rep >= 0 ? `+${rep}` : rep})
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Seven Seas Political Legacy */}
              <div
                className="bg-[#1b150f] border border-[#e2b45c]/40 rounded p-4 space-y-2.5"
                data-testid="profile-seven-seas-legacy"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#f5d588]">
                      Seven Seas Political Legacy
                    </h3>
                    <div className="text-[11px] text-[#cbbca1]">
                      Legal Standing: <strong className="text-[#ffd86b]">{hud.sevenSeas.legalStatusLabel}</strong>
                      {hud.sevenSeas.accordEndingTitle && (
                        <>
                          {' '}· Accord Outcome:{' '}
                          <strong className="text-[#7ef2b8]">{hud.sevenSeas.accordEndingTitle}</strong>
                        </>
                      )}
                    </div>
                  </div>
                  <span className="font-mono-num text-[11px] text-[#8adbf9]">
                    Accord Ch.{hud.sevenSeas.accordChapterNumber}/7
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  {[
                    { label: 'Seas Charted', value: `${hud.progression.sevenSeas.discoveredSeas.length}/7` },
                    { label: 'Kingdoms Assisted', value: String(hud.progression.sevenSeas.legacy.kingdomsAssisted.length) },
                    { label: 'Treaties Signed', value: String(hud.progression.sevenSeas.legacy.treatiesNegotiated) },
                    { label: 'Conflicts Resolved', value: String(hud.progression.sevenSeas.legacy.conflictsResolved) },
                    { label: 'Trade Contracts', value: String(hud.progression.sevenSeas.legacy.tradeAgreementsCompleted) },
                    { label: 'Harbors Protected', value: String(hud.progression.sevenSeas.legacy.harborsProtected) },
                    { label: 'Political Choices', value: `${hud.progression.sevenSeas.legacy.politicalChoicesCount}/5` },
                    { label: 'Active Treaties', value: String(hud.sevenSeas.activeTreatiesCount) },
                  ].map((item) => (
                    <div key={item.label} className="bg-[#14100b] border border-[#c89a4d]/20 rounded px-2 py-1.5">
                      <div className="text-[10px] text-[#baa98f]">{item.label}</div>
                      <div className="font-mono-num text-sm font-bold text-[#f7e5be]">{item.value}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Achievements & Pirate Titles */}
              <div>
                <div className="flex items-baseline justify-between mb-2">
                  <h3 className="font-display text-sm font-bold text-[#e5bb68]">
                    Captain&apos;s Achievements &amp; Titles
                  </h3>
                  <span className="font-mono-num text-xs text-[#ffd86b]">
                    {unlockedAchs.length} / {ACHIEVEMENTS.length} Unlocked
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {ACHIEVEMENTS.map((ach) => {
                    const done = unlockedAchs.includes(ach.id);
                    return (
                      <div
                        key={ach.id}
                        className={`rounded px-3.5 py-2.5 border ${
                          done
                            ? 'bg-[#19261e] border-[#4ca375]/50'
                            : 'bg-[#1a140f] border-[#c89a4d]/20 opacity-75'
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-bold text-[#faf0d7]">{ach.title}</span>
                          <span className={`text-[10px] font-semibold ${done ? 'text-[#7ef2b8]' : 'text-[#8c7f6c]'}`}>
                            {done ? 'Unlocked' : 'Locked'}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#cbbca1] mt-0.5">{ach.description}</div>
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
