import React, { useState } from 'react';
import { CAPTAIN_TITLES } from '../game/endgame';
import {
  ACCORD_CHAPTERS,
  ACCORD_CHOICE_ORDER,
  ACCORD_CHOICES,
  ACCORD_ENDING_ORDER,
  ACCORD_ENDINGS,
  DIPLOMATIC_ACTIONS,
  LEADER_ORDER,
  LEGAL_STATUS_META,
  POLITICAL_CONFLICTS,
  POLITICAL_POWER_ORDER,
  POLITICAL_POWERS,
  RELATION_STATUS_META,
  SEVEN_SEA_ORDER,
  SEVEN_SEAS,
  SEVEN_SEAS_LEADERS,
  SEVEN_SEAS_TRADE_CONTRACTS,
  TREATY_TEMPLATES,
  TREATY_TYPE_ORDER,
  evaluateRecommendedEnding,
  getRelationshipBetween,
} from '../game/sevenSeas';
import type {
  AccordChapterId,
  AccordChoiceId,
  AccordEndingId,
  DiplomaticActionId,
  PoliticalPowerId,
  TreatyType,
} from '../game/sevenSeasTypes';
import { TRADE_GOODS } from '../game/society';
import type { HudSnapshot } from '../game/types';

export type SevenSeasTab =
  | 'overview'
  | 'leaders'
  | 'treaties'
  | 'accord'
  | 'conflicts'
  | 'legacy';

interface SevenSeasModalProps {
  hud: HudSnapshot;
  onDiplomacyAction: (
    powerId: PoliticalPowerId,
    actionId: DiplomaticActionId,
    targetPowerId?: PoliticalPowerId,
  ) => void;
  onSignTreaty: (
    treatyType: TreatyType,
    powerA: PoliticalPowerId,
    powerB: PoliticalPowerId,
  ) => void;
  onViolateTreaty: (treatyId: string, reason: string) => void;
  onAcceptContract: (contractId: string) => void;
  onCompleteContract: (contractId: string) => void;
  onResolveConflict: (conflictId: string, supportedPowerId?: PoliticalPowerId) => void;
  onProgressObjective: (chapterId: AccordChapterId, objectiveId: string) => void;
  onMakeChoice: (choiceId: AccordChoiceId, optionId: string) => void;
  onFinalizeEnding: (endingId?: AccordEndingId) => void;
  onClose: () => void;
}

const SEVEN_SEAS_TITLE_IDS = [
  'title_envoy_seven_seas',
  'title_protector_crownfall',
  'title_friend_free_ports',
  'title_master_golden_routes',
  'title_guardian_northern',
  'title_keeper_sunken_legacy',
  'title_sovereign_horizon',
] as const;

const PowerEmblemSvg: React.FC<{ powerId: PoliticalPowerId; className?: string }> = ({
  powerId,
  className = 'w-9 h-9 shrink-0',
}) => {
  const power = POLITICAL_POWERS[powerId];
  const primary = power.flagPrimaryHex;
  const accent = power.flagAccentHex;

  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect x="3" y="3" width="34" height="34" rx="5" fill={primary} stroke={accent} strokeWidth="2" />
      {power.emblemKind === 'crown' && (
        <path
          d="M9 27 L11 15 L17 20 L20 12 L23 20 L29 15 L31 27 Z"
          fill={accent}
          stroke="#1b140a"
          strokeWidth="1"
        />
      )}
      {power.emblemKind === 'compass_rose' && (
        <>
          <polygon points="20,7 23,17 33,20 23,23 20,33 17,23 7,20 17,17" fill={accent} />
          <circle cx="20" cy="20" r="3" fill={primary} />
        </>
      )}
      {power.emblemKind === 'scales' && (
        <>
          <path d="M20 9 V30 M11 15 H29" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M11 15 L8 23 H14 Z M29 15 L26 23 H32 Z" fill={accent} />
        </>
      )}
      {power.emblemKind === 'frost_shield' && (
        <>
          <path d="M20 8 L30 13 V22 C30 27 25 31 20 33 C15 31 10 27 10 22 V13 Z" fill="none" stroke={accent} strokeWidth="2.2" />
          <path d="M20 12 V28 M14 17 L26 23 M26 17 L14 23" stroke={accent} strokeWidth="1.6" />
        </>
      )}
      {power.emblemKind === 'abyss_eye' && (
        <>
          <path d="M9 20 Q20 10 31 20 Q20 30 9 20 Z" fill="none" stroke={accent} strokeWidth="2" />
          <circle cx="20" cy="20" r="4.2" fill={accent} />
        </>
      )}
      {power.emblemKind === 'crossed_cutlasses' && (
        <>
          <path d="M11 29 L29 11 M11 11 L29 29" stroke={accent} strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="20" cy="20" r="3.5" fill={primary} stroke={accent} strokeWidth="1.5" />
        </>
      )}
      {power.emblemKind === 'trident_seal' && (
        <>
          <path d="M20 9 V31 M13 13 V19 C13 22 27 22 27 19 V13" fill="none" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="20" cy="11" r="2.2" fill={accent} />
        </>
      )}
    </svg>
  );
};

export const SevenSeasModal: React.FC<SevenSeasModalProps> = ({
  hud,
  onDiplomacyAction,
  onSignTreaty,
  onViolateTreaty,
  onAcceptContract,
  onCompleteContract,
  onResolveConflict,
  onProgressObjective,
  onMakeChoice,
  onFinalizeEnding,
  onClose,
}) => {
  const [tab, setTab] = useState<SevenSeasTab>('overview');
  const [selectedLeaderId, setSelectedLeaderId] = useState<string>(LEADER_ORDER[0]);
  const [partnerPowerId, setPartnerPowerId] = useState<PoliticalPowerId>('free_port_confederation');
  const [treatyType, setTreatyType] = useState<TreatyType>('trade_agreement');
  const [treatyPowerA, setTreatyPowerA] = useState<PoliticalPowerId>('crown_of_crownfall');
  const [treatyPowerB, setTreatyPowerB] = useState<PoliticalPowerId>('golden_merchant_league');

  const ss = hud.progression.sevenSeas;
  const summary = hud.sevenSeas;
  const legalMeta = LEGAL_STATUS_META[summary.legalStatus];
  const recommendedEndingId = evaluateRecommendedEnding(hud.progression);

  const selectedLeader = SEVEN_SEAS_LEADERS[selectedLeaderId] ?? SEVEN_SEAS_LEADERS[LEADER_ORDER[0]];
  const selectedPower = POLITICAL_POWERS[selectedLeader.powerId];
  const selectedTrust = ss.leaderTrust[selectedLeader.id] ?? 0;
  const hasAudience = ss.audiencesGranted.includes(selectedLeader.id);
  const leaderGreeting =
    selectedTrust >= 20
      ? selectedLeader.greetingFriendly
      : selectedTrust <= -20
        ? selectedLeader.greetingHostile
        : selectedLeader.greetingNeutral;

  const activeTreaties = ss.treaties.filter((t) => t.active);
  const breachedTreaties = ss.treaties.filter((t) => t.violated);
  const choicesMadeCount = Object.keys(ss.accordChoices).length;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#060d14]/84 p-3 sm:p-4"
      data-testid="seven-seas-modal"
    >
      <div className="parchment-panel rounded-lg w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#c89a4d]/35 gap-4 bg-[#18120c]">
          <div className="min-w-0">
            <div className="text-[11px] uppercase tracking-widest text-[#d9a441] font-semibold">
              Seven Seas Admiralty Chancellery &amp; Diplomatic Accord
            </div>
            <h2 className="font-display text-xl font-bold text-[#f7e5be] truncate">
              Legacy of the Seven Seas
            </h2>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <div className="text-right text-xs hidden sm:block">
              <div className="font-semibold" style={{ color: summary.currentSeaAccentHex }}>
                {summary.currentSeaName} · {summary.controllingPowerName}
              </div>
              <div className="text-[11px]" style={{ color: legalMeta.colorHex }}>
                Legal Standing: {summary.legalStatusLabel} · {hud.progression.gold}g
              </div>
            </div>
            <button
              type="button"
              data-testid="close-seven-seas-btn"
              onClick={onClose}
              className="px-4 py-2 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer"
            >
              Close [7]
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 py-2.5 bg-[#15100b] border-b border-[#c89a4d]/25 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'overview', label: 'World & Relations' },
                { id: 'leaders', label: 'Leaders & Diplomacy' },
                { id: 'treaties', label: `Treaties (${activeTreaties.length}) & Trade` },
                { id: 'accord', label: `The Accord (Ch.${summary.accordChapterNumber})` },
                { id: 'conflicts', label: `Conflicts (${ss.resolvedConflictIds.length}/${POLITICAL_CONFLICTS.length})` },
                { id: 'legacy', label: 'Powers & Legacy' },
              ] as Array<{ id: SevenSeasTab; label: string }>
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                data-seven-seas-tab={t.id}
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer transition-colors ${
                  tab === t.id
                    ? 'bg-[#c98f2e] text-[#140e08]'
                    : 'bg-[#211912] text-[#d6c8af] border border-[#c89a4d]/30 hover:bg-[#2d2218]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="text-[11px] font-mono-num text-[#cbbca1]">
            Seas Charted: <strong className="text-[#ffd86b]">{summary.discoveredSeasCount}/7</strong> · Wars:{' '}
            <strong className={summary.activeWarsCount > 0 ? 'text-[#f87171]' : 'text-[#7ef2b8]'}>
              {summary.activeWarsCount}
            </strong>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* TAB 1: OVERVIEW — WORLD STATE, LEGAL STATUS, 7x7 RELATION MATRIX & LOG */}
          {tab === 'overview' && (
            <div className="space-y-5">
              {/* Top Status Strip */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="bg-[#1b150f] border border-[#c89a4d]/35 rounded p-3.5">
                  <div className="text-[10px] uppercase tracking-wider text-[#d9a441] font-semibold">
                    Current Maritime Jurisdiction
                  </div>
                  <div className="font-display text-base font-bold mt-0.5" style={{ color: summary.currentSeaAccentHex }}>
                    {summary.currentSeaName}
                  </div>
                  <div className="text-xs text-[#d6cab2] mt-1">
                    {SEVEN_SEAS[summary.currentSeaId].politicalIdentity}
                  </div>
                </div>
                <div className="bg-[#1b150f] border border-[#c89a4d]/35 rounded p-3.5">
                  <div className="text-[10px] uppercase tracking-wider text-[#d9a441] font-semibold">
                    Maritime Legal Standing
                  </div>
                  <div
                    className="font-display text-base font-bold mt-0.5"
                    style={{ color: legalMeta.colorHex }}
                    data-testid="seven-seas-legal-status"
                  >
                    {legalMeta.label}
                  </div>
                  <div className="text-xs text-[#d6cab2] mt-1">{legalMeta.description}</div>
                </div>
                <div className="bg-[#1b150f] border border-[#c89a4d]/35 rounded p-3.5">
                  <div className="text-[10px] uppercase tracking-wider text-[#d9a441] font-semibold">
                    Grand Diplomatic Campaign
                  </div>
                  <div className="font-display text-base font-bold text-[#f7e5be] mt-0.5">
                    {summary.accordCompleted
                      ? `Sealed: ${summary.accordEndingTitle}`
                      : `Ch. ${summary.accordChapterNumber}: ${summary.accordChapterTitle}`}
                  </div>
                  <div className="text-xs text-[#8adbf9] mt-1">
                    {summary.nextObjectiveLabel ?? 'The political order of the Seven Seas is sealed.'}
                  </div>
                </div>
              </div>

              {/* 7x7 Political Relationship Matrix */}
              <div className="bg-[#19130e] border border-[#c89a4d]/30 rounded p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#f5d588]">
                      Seven Powers Diplomatic Matrix
                    </h3>
                    <p className="text-[11px] text-[#baa98f]">
                      6-Tier standing (Allied, Friendly, Neutral, Tense, Hostile, At War) driven by treaties, mediation &amp; choices.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-[10px]">
                    {(['ALLIED', 'FRIENDLY', 'NEUTRAL', 'TENSE', 'HOSTILE', 'AT_WAR'] as const).map((st) => (
                      <span
                        key={st}
                        className="px-1.5 py-0.5 rounded font-semibold border"
                        style={{
                          color: RELATION_STATUS_META[st].colorHex,
                          backgroundColor: RELATION_STATUS_META[st].bgHex,
                          borderColor: `${RELATION_STATUS_META[st].colorHex}55`,
                        }}
                      >
                        {RELATION_STATUS_META[st].label}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-[11px] border-collapse">
                    <thead>
                      <tr>
                        <th className="text-left p-1.5 text-[#cbbca1] font-semibold border-b border-[#c89a4d]/25">
                          Power
                        </th>
                        {POLITICAL_POWER_ORDER.map((pid) => (
                          <th
                            key={pid}
                            className="p-1.5 text-center text-[#e5bb68] font-semibold border-b border-[#c89a4d]/25 whitespace-nowrap"
                          >
                            {POLITICAL_POWERS[pid].shortName}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {POLITICAL_POWER_ORDER.map((rowId) => (
                        <tr key={rowId} className="border-b border-[#c89a4d]/15">
                          <td className="p-1.5 font-semibold text-[#f5e7ca] whitespace-nowrap">
                            {POLITICAL_POWERS[rowId].shortName}
                          </td>
                          {POLITICAL_POWER_ORDER.map((colId) => {
                            if (rowId === colId) {
                              return (
                                <td key={colId} className="p-1.5 text-center text-[#7a6b57] font-mono-num">
                                  —
                                </td>
                              );
                            }
                            const rel = getRelationshipBetween(ss, rowId, colId);
                            if (!rel) {
                              return (
                                <td key={colId} className="p-1.5 text-center text-[#7a6b57] font-mono-num">
                                  —
                                </td>
                              );
                            }
                            const meta = RELATION_STATUS_META[rel.status];
                            return (
                              <td key={colId} className="p-1 text-center">
                                <div
                                  className="px-1.5 py-0.5 rounded font-semibold text-[10px] whitespace-nowrap"
                                  style={{
                                    color: meta.colorHex,
                                    backgroundColor: meta.bgHex,
                                  }}
                                  title={`${POLITICAL_POWERS[rowId].name} ↔ ${POLITICAL_POWERS[colId].name}: ${rel.score} (${rel.lastReason})`}
                                >
                                  {meta.label} ({rel.score > 0 ? `+${rel.score}` : rel.score})
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Regional World State Cards */}
              <div>
                <h3 className="font-display text-sm font-bold text-[#f5d588] mb-2">
                  The Seven Seas — Regional World State
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {SEVEN_SEA_ORDER.map((seaId) => {
                    const sea = SEVEN_SEAS[seaId];
                    const reg = ss.regionalState[seaId];
                    const charted = ss.discoveredSeas.includes(seaId);
                    const power = POLITICAL_POWERS[sea.controllingPowerId];
                    return (
                      <div
                        key={seaId}
                        className="bg-[#1b150f] border border-[#c89a4d]/30 rounded p-3 flex flex-col justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-sm font-bold" style={{ color: sea.accentHex }}>
                              {sea.numeral}: {sea.name}
                            </span>
                            <span
                              className={`text-[10px] font-semibold ${
                                charted ? 'text-[#7ef2b8]' : 'text-[#9ca3af]'
                              }`}
                            >
                              {charted ? 'Charted' : 'Uncharted'}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#cbbca1] mt-0.5">
                            {power.name} · Capital: {sea.capitalName}
                          </div>
                          <div className="grid grid-cols-3 gap-1.5 mt-2 text-center text-[10px]">
                            <div className="bg-[#130f0b] rounded py-1 border border-[#c89a4d]/20">
                              <div className="text-[#9e8d76]">Stability</div>
                              <div className="font-mono-num font-bold text-[#f5e7ca]">{reg.stability}%</div>
                            </div>
                            <div className="bg-[#130f0b] rounded py-1 border border-[#c89a4d]/20">
                              <div className="text-[#9e8d76]">Commerce</div>
                              <div className="font-mono-num font-bold text-[#ffd86b]">
                                {reg.commercialActivity >= 0 ? `+${reg.commercialActivity}` : reg.commercialActivity}
                              </div>
                            </div>
                            <div className="bg-[#130f0b] rounded py-1 border border-[#c89a4d]/20">
                              <div className="text-[#9e8d76]">Patrols</div>
                              <div className="font-mono-num font-bold text-[#8adbf9]">{reg.patrolDensity}%</div>
                            </div>
                          </div>
                        </div>
                        <div className="text-[11px] text-[#d4c4a8] pt-1.5 border-t border-[#c89a4d]/20">
                          {reg.activeConflictLabel ? (
                            <span className="text-[#fca5a5] font-semibold">Alert: {reg.activeConflictLabel}</span>
                          ) : (
                            <span className="text-[#9fe3c2]">{reg.lastChangeReason}</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Diplomatic Ledger Log */}
              <div className="bg-[#17120d] border border-[#c89a4d]/30 rounded p-4">
                <h3 className="font-display text-sm font-bold text-[#f5d588] mb-2">
                  Recent Diplomatic Dispatches
                </h3>
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {ss.diplomaticLog.map((entry) => (
                    <div
                      key={entry.id}
                      className="text-xs flex items-start justify-between gap-3 py-1 border-b border-[#c89a4d]/15"
                    >
                      <div>
                        <span
                          className={`font-semibold ${
                            entry.tone === 'treaty'
                              ? 'text-[#ffd86b]'
                              : entry.tone === 'war' || entry.tone === 'negative'
                                ? 'text-[#f87171]'
                                : entry.tone === 'positive'
                                  ? 'text-[#7ef2b8]'
                                  : 'text-[#e5d5b7]'
                          }`}
                        >
                          {entry.title}:
                        </span>{' '}
                        <span className="text-[#cbbca1]">{entry.detail}</span>
                      </div>
                      <span className="font-mono-num text-[10px] text-[#8f7e67] shrink-0">
                        Day {entry.worldDay}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: LEADERS & 10 DIPLOMATIC ACTIONS */}
          {tab === 'leaders' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Left Column: 7 Regional Leaders List */}
              <div className="lg:col-span-4 space-y-2">
                <div className="text-[11px] uppercase tracking-wider text-[#d9a441] font-semibold mb-1">
                  7 Regional Rulers &amp; Envoys
                </div>
                {LEADER_ORDER.map((lid) => {
                  const ldr = SEVEN_SEAS_LEADERS[lid];
                  const trust = ss.leaderTrust[lid] ?? 0;
                  const audience = ss.audiencesGranted.includes(lid);
                  const active = lid === selectedLeader.id;
                  return (
                    <button
                      key={lid}
                      type="button"
                      data-leader-id={lid}
                      onClick={() => setSelectedLeaderId(lid)}
                      className={`w-full text-left p-3 rounded border transition-colors cursor-pointer flex items-center gap-3 ${
                        active
                          ? 'bg-[#2c2116] border-[#e2b45c] text-[#faf0d7]'
                          : 'bg-[#1a140f] border-[#c89a4d]/25 text-[#d6c8af] hover:bg-[#241b13]'
                      }`}
                    >
                      <PowerEmblemSvg powerId={ldr.powerId} className="w-9 h-9 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold truncate">{ldr.name}</div>
                        <div className="text-[10px] text-[#d9a441] truncate">{ldr.title}</div>
                        <div className="flex items-center justify-between text-[10px] mt-1">
                          <span className={audience ? 'text-[#7ef2b8]' : 'text-[#9ca3af]'}>
                            {audience ? 'Audience Open' : 'No Audience'}
                          </span>
                          <span className="font-mono-num font-bold text-[#ffd86b]">
                            Trust {trust >= 0 ? `+${trust}` : trust}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Right Column: Active Leader Dossier & 10 Diplomatic Actions */}
              <div className="lg:col-span-8 space-y-4">
                <div className="bg-[#1b150f] border border-[#c89a4d]/40 rounded p-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <PowerEmblemSvg powerId={selectedLeader.powerId} className="w-12 h-12 shrink-0" />
                      <div>
                        <h3 className="font-display text-lg font-bold text-[#faf0d7]">
                          {selectedLeader.name}
                        </h3>
                        <div className="text-xs text-[#e5bb68]">
                          {selectedLeader.title} · {selectedPower.name} ({SEVEN_SEAS[selectedLeader.seaId].name})
                        </div>
                        <div className="text-[11px] text-[#9ad9cf] mt-0.5">
                          Temperament: {selectedLeader.personality}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] text-[#cbbca1]">Diplomatic Trust</div>
                      <div
                        className="font-mono-num text-xl font-bold text-[#ffd86b]"
                        data-testid="selected-leader-trust"
                      >
                        {selectedTrust >= 0 ? `+${selectedTrust}` : selectedTrust} / 100
                      </div>
                      <div
                        className={`text-[11px] font-semibold ${
                          hasAudience ? 'text-[#7ef2b8]' : 'text-[#fca5a5]'
                        }`}
                        data-testid="selected-leader-audience"
                      >
                        {hasAudience ? 'Formal Audience Established' : 'Audience Required First'}
                      </div>
                    </div>
                  </div>

                  {/* Greeting Quote */}
                  <blockquote className="mt-3 p-3 rounded bg-[#130f0b] border-l-2 border-[#d9a441] text-xs italic text-[#efe3cb]">
                    &ldquo;{leaderGreeting}&rdquo;
                  </blockquote>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 text-[11px] text-[#cbbca1]">
                    <div>
                      <span className="text-[#e5bb68] font-semibold">Background:</span> {selectedLeader.background}
                    </div>
                    <div>
                      <span className="text-[#e5bb68] font-semibold">Regional Goals:</span> {selectedLeader.regionalGoals}
                    </div>
                  </div>
                </div>

                {/* Partner Power Selector for Bilateral Diplomacy */}
                <div className="bg-[#18120d] border border-[#c89a4d]/30 rounded px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-[#e5d5b7] font-semibold">
                    Partner Power (for Trade / Mediation / Alliance):
                  </span>
                  <select
                    value={partnerPowerId}
                    onChange={(e) => setPartnerPowerId(e.target.value as PoliticalPowerId)}
                    className="bg-[#231b13] border border-[#c89a4d]/45 rounded px-2.5 py-1 text-xs text-[#faf0d7]"
                  >
                    {POLITICAL_POWER_ORDER.filter((pid) => pid !== selectedLeader.powerId).map((pid) => (
                      <option key={pid} value={pid}>
                        {POLITICAL_POWERS[pid].name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* All 10 Diplomatic Actions */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {DIPLOMATIC_ACTIONS.map((action) => {
                    const needsAudience = action.requiresAudience && !hasAudience;
                    const needsTrust = selectedTrust < action.minTrust;
                    const needsGold = hud.progression.gold < action.goldCost;
                    const blocked = needsAudience || needsTrust || needsGold;
                    const targetForAction =
                      partnerPowerId !== selectedLeader.powerId
                        ? partnerPowerId
                        : POLITICAL_POWER_ORDER.find((p) => p !== selectedLeader.powerId);

                    return (
                      <div
                        key={action.id}
                        className="bg-[#1b150f] border border-[#c89a4d]/30 rounded p-3 flex flex-col justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#faf0d7]">{action.label}</span>
                            {action.goldCost > 0 && (
                              <span className="font-mono-num text-[10px] text-[#ffd86b]">
                                {action.goldCost}g
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#cbbca1] mt-1 leading-relaxed">{action.summary}</p>
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#c89a4d]/20">
                          <span className="text-[10px] text-[#9e8d76]">
                            {needsAudience
                              ? 'Requires Audience'
                              : needsTrust
                                ? `Need ${action.minTrust}+ Trust`
                                : needsGold
                                  ? `Need ${action.goldCost}g`
                                  : 'Available Now'}
                          </span>
                          <button
                            type="button"
                            data-diplomacy-action={action.id}
                            disabled={blocked}
                            onClick={() =>
                              onDiplomacyAction(selectedLeader.powerId, action.id, targetForAction)
                            }
                            className={`px-3 py-1 rounded text-[11px] font-bold cursor-pointer ${
                              blocked
                                ? 'bg-[#1a1612] text-[#6d6253] cursor-not-allowed'
                                : 'bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08]'
                            }`}
                          >
                            Execute
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: TREATIES & INTERNATIONAL TRADE CONTRACTS */}
          {tab === 'treaties' && (
            <div className="space-y-5">
              {/* Treaty Proposal Desk */}
              <div className="bg-[#1b150f] border border-[#c89a4d]/40 rounded p-4 space-y-3">
                <div>
                  <h3 className="font-display text-base font-bold text-[#f7e5be]">
                    Maritime Treaty Ratification Desk
                  </h3>
                  <p className="text-xs text-[#cbbca1]">
                    Ratified treaties immediately reshape port tariffs, harbor access, patrol density, and bilateral relations.
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider text-[#d9a441] font-semibold mb-1">
                      Treaty Type
                    </label>
                    <select
                      value={treatyType}
                      onChange={(e) => setTreatyType(e.target.value as TreatyType)}
                      className="w-full bg-[#241c14] border border-[#c89a4d]/45 rounded px-2.5 py-1.5 text-xs text-[#faf0d7]"
                    >
                      {TREATY_TYPE_ORDER.map((tt) => (
                        <option key={tt} value={tt}>
                          {TREATY_TEMPLATES[tt].label} (Trust {TREATY_TEMPLATES[tt].minTrust}+)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider text-[#d9a441] font-semibold mb-1">
                      Signatory A (Requires Audience)
                    </label>
                    <select
                      value={treatyPowerA}
                      onChange={(e) => setTreatyPowerA(e.target.value as PoliticalPowerId)}
                      className="w-full bg-[#241c14] border border-[#c89a4d]/45 rounded px-2.5 py-1.5 text-xs text-[#faf0d7]"
                    >
                      {POLITICAL_POWER_ORDER.map((pid) => (
                        <option key={pid} value={pid}>
                          {POLITICAL_POWERS[pid].name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider text-[#d9a441] font-semibold mb-1">
                      Signatory B
                    </label>
                    <select
                      value={treatyPowerB}
                      onChange={(e) => setTreatyPowerB(e.target.value as PoliticalPowerId)}
                      className="w-full bg-[#241c14] border border-[#c89a4d]/45 rounded px-2.5 py-1.5 text-xs text-[#faf0d7]"
                    >
                      {POLITICAL_POWER_ORDER.map((pid) => (
                        <option key={pid} value={pid}>
                          {POLITICAL_POWERS[pid].name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    data-testid="ratify-treaty-btn"
                    onClick={() => onSignTreaty(treatyType, treatyPowerA, treatyPowerB)}
                    className="px-4 py-2 bg-[#c98f2e] hover:bg-[#dfa43f] rounded text-xs font-bold text-[#140e08] cursor-pointer"
                  >
                    Ratify Treaty
                  </button>
                </div>
                <div className="text-[11px] text-[#9ad9cf] bg-[#13100c] rounded p-2.5 border border-[#c89a4d]/20">
                  <strong>{TREATY_TEMPLATES[treatyType].label}:</strong> {TREATY_TEMPLATES[treatyType].benefitSummary}{' '}
                  <span className="text-[#fca5a5]">Violation: {TREATY_TEMPLATES[treatyType].violationPenalty}</span>
                </div>
              </div>

              {/* Active Treaties */}
              <div>
                <h3 className="font-display text-sm font-bold text-[#f5d588] mb-2">
                  Active Maritime Treaties ({activeTreaties.length})
                </h3>
                {activeTreaties.length === 0 ? (
                  <div className="bg-[#19130e] border border-[#c89a4d]/25 rounded p-4 text-xs text-[#baa98f]">
                    No active treaties yet. Request an audience with a regional leader, build trust, and negotiate a Trade, Naval Access, or Peace treaty.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {activeTreaties.map((tr) => (
                      <div
                        key={tr.id}
                        data-active-treaty={tr.type}
                        className="bg-[#1b150f] border border-[#7ef2b8]/40 rounded p-3.5 flex flex-col justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#faf0d7]">{tr.title}</span>
                            <span className="text-[10px] font-mono-num text-[#7ef2b8]">
                              Day {tr.signedDay}–{tr.reviewDay}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#d6cab2] mt-1">{tr.benefitSummary}</p>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-[#c89a4d]/20">
                          <span className="text-[10px] text-[#cbbca1]">{tr.conditions}</span>
                          <button
                            type="button"
                            onClick={() => onViolateTreaty(tr.id, 'Captain repudiated treaty terms.')}
                            className="px-2.5 py-1 bg-[#4a1c19] hover:bg-[#662420] border border-[#d46055]/45 rounded text-[10px] font-semibold text-[#ffd8d1] cursor-pointer shrink-0"
                          >
                            Breach Treaty
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {breachedTreaties.length > 0 && (
                  <div className="mt-2 text-[11px] text-[#fca5a5]">
                    Breached Treaties on Record: {breachedTreaties.map((t) => t.title).join(' · ')}
                  </div>
                )}
              </div>

              {/* International Trade Contracts */}
              <div>
                <h3 className="font-display text-sm font-bold text-[#f5d588] mb-2">
                  International Shipping Contracts ({ss.completedTradeContractIds.length}/{SEVEN_SEAS_TRADE_CONTRACTS.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {SEVEN_SEAS_TRADE_CONTRACTS.map((c) => {
                    const done = ss.completedTradeContractIds.includes(c.id);
                    const active = ss.activeTradeContractId === c.id;
                    const held = hud.progression.society.cargoHold.find((h) => h.goodId === c.goodId)?.qty ?? 0;
                    const canDeliver = !done && held >= c.requiredQty;
                    return (
                      <div
                        key={c.id}
                        className={`bg-[#1b150f] border rounded p-3.5 flex flex-col justify-between gap-2 ${
                          done
                            ? 'border-[#7ef2b8]/40 opacity-85'
                            : active
                              ? 'border-[#ffd86b]/65'
                              : 'border-[#c89a4d]/30'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#faf0d7]">{c.title}</span>
                            <span className="font-mono-num text-[11px] font-bold text-[#ffd86b]">
                              +{c.rewardGold}g · +{c.rewardXp} XP
                            </span>
                          </div>
                          <div className="text-[11px] text-[#8adbf9] mt-0.5">
                            {SEVEN_SEAS[c.fromSeaId].name} → {SEVEN_SEAS[c.toSeaId].name} ({POLITICAL_POWERS[c.sponsorPowerId].shortName})
                          </div>
                          <p className="text-[11px] text-[#cbbca1] mt-1">{c.summary}</p>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-[#c89a4d]/20">
                          <span className="text-[11px] text-[#e5d5b7]">
                            Cargo: <strong>{TRADE_GOODS[c.goodId].name}</strong> ({held}/{c.requiredQty} in hold)
                          </span>
                          {done ? (
                            <span className="text-[11px] font-bold text-[#7ef2b8]">Completed</span>
                          ) : (
                            <div className="flex gap-1.5">
                              {!active && (
                                <button
                                  type="button"
                                  onClick={() => onAcceptContract(c.id)}
                                  className="px-2.5 py-1 bg-[#2a2016] hover:bg-[#3a2c1e] border border-[#c89a4d]/40 rounded text-[11px] font-semibold text-[#f3e5c7] cursor-pointer"
                                >
                                  Accept
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={!canDeliver}
                                onClick={() => onCompleteContract(c.id)}
                                className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                                  canDeliver
                                    ? 'bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08]'
                                    : 'bg-[#1a1612] text-[#6d6253] cursor-not-allowed'
                                }`}
                              >
                                Deliver Cargo
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: THE SEVEN SEAS ACCORD — 7 CHAPTERS, 5 MAJOR CHOICES, 5 ENDINGS */}
          {tab === 'accord' && (
            <div className="space-y-5">
              {/* 7 Chapters */}
              <div>
                <h3 className="font-display text-base font-bold text-[#f7e5be] mb-2">
                  The Seven Seas Accord — 7-Chapter Diplomatic Campaign
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {ACCORD_CHAPTERS.map((chap) => {
                    const claimed = ss.accordClaimedChapters.includes(chap.id);
                    const doneCount = chap.objectives.filter((o) =>
                      ss.accordCompletedObjectives.includes(o.id),
                    ).length;
                    return (
                      <div
                        key={chap.id}
                        className={`bg-[#1b150f] border rounded p-3.5 space-y-2 ${
                          claimed
                            ? 'border-[#7ef2b8]/45'
                            : chap.number === ss.accordChapterNumber
                              ? 'border-[#e2b45c]/70'
                              : 'border-[#c89a4d]/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-bold text-[#faf0d7]">
                            {chap.title}
                          </span>
                          <span className="font-mono-num text-[10px] text-[#ffd86b]">
                            {doneCount}/{chap.objectives.length} · +{chap.rewardGold}g
                          </span>
                        </div>
                        <p className="text-[11px] text-[#cbbca1]">{chap.summary}</p>
                        <div className="space-y-1 pt-1">
                          {chap.objectives.map((obj) => {
                            const isDone = ss.accordCompletedObjectives.includes(obj.id);
                            return (
                              <div
                                key={obj.id}
                                className="flex items-center justify-between gap-2 text-[11px] bg-[#14100b] rounded px-2.5 py-1.5"
                              >
                                <div className="min-w-0">
                                  <span className={isDone ? 'text-[#7ef2b8] line-through' : 'text-[#efe3cb]'}>
                                    {isDone ? '✓ ' : '• '}
                                    {obj.label}
                                  </span>
                                </div>
                                {!isDone && (
                                  <button
                                    type="button"
                                    data-accord-objective={obj.id}
                                    onClick={() => onProgressObjective(chap.id, obj.id)}
                                    className="px-2 py-0.5 bg-[#2a2117] hover:bg-[#3d2f1e] border border-[#c89a4d]/40 rounded text-[10px] font-semibold text-[#ffd86b] cursor-pointer shrink-0"
                                  >
                                    Log Dispatch
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 5 Major Political Choices */}
              <div>
                <h3 className="font-display text-base font-bold text-[#f7e5be] mb-2">
                  Major Political Decisions ({choicesMadeCount}/5 Decided)
                </h3>
                <div className="space-y-3">
                  {ACCORD_CHOICE_ORDER.map((cid) => {
                    const choice = ACCORD_CHOICES[cid];
                    const decided = ss.accordChoices[cid];
                    return (
                      <div
                        key={cid}
                        className="bg-[#1b150f] border border-[#c89a4d]/35 rounded p-4 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-display text-sm font-bold text-[#ffd86b]">
                            {choice.code}: {choice.title}
                          </span>
                          {decided && (
                            <span className="text-[11px] font-semibold text-[#7ef2b8]">
                              Decided: {decided.label} (Day {decided.decidedDay})
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#e5d5b7]">{choice.prompt}</p>
                        {decided ? (
                          <div className="text-xs text-[#9ad9cf] bg-[#13100c] rounded p-2.5 border border-[#7ef2b8]/30">
                            Outcome: {decided.consequence}
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                            {choice.options.map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                data-accord-choice={`${cid}__${opt.id}`}
                                onClick={() => onMakeChoice(cid, opt.id)}
                                className="text-left p-3 rounded bg-[#231a12] hover:bg-[#312418] border border-[#c89a4d]/45 cursor-pointer transition-colors"
                              >
                                <div className="text-xs font-bold text-[#faf0d7]">{opt.label}</div>
                                <div className="text-[11px] text-[#d9a441] mt-0.5">{opt.sublabel}</div>
                                <div className="text-[10px] text-[#cbbca1] mt-1">{opt.consequenceSummary}</div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 5 World-Altering Endings */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <h3 className="font-display text-base font-bold text-[#f7e5be]">
                    Final Summit — Five World-Altering Endings
                  </h3>
                  <span className="text-xs text-[#8adbf9]">
                    Recommended Path: <strong>{ACCORD_ENDINGS[recommendedEndingId].title}</strong>
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {ACCORD_ENDING_ORDER.map((eid) => {
                    const end = ACCORD_ENDINGS[eid];
                    const isSealed = ss.accordEndingId === eid;
                    const isRec = recommendedEndingId === eid;
                    const lockedSecret =
                      eid === 'the_forgotten_peace' &&
                      ss.accordChoices.choice_d_ancient_knowledge?.optionId !== 'reveal_to_all_powers';
                    const canSeal = !ss.accordCompleted && choicesMadeCount >= 3 && !lockedSecret;
                    return (
                      <div
                        key={eid}
                        className={`bg-[#1b150f] border rounded p-3.5 flex flex-col justify-between gap-2.5 ${
                          isSealed
                            ? 'border-[#7ef2b8] bg-[#132620]'
                            : isRec
                              ? 'border-[#ffd86b]'
                              : 'border-[#c89a4d]/30'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] uppercase tracking-wider font-bold text-[#d9a441]">
                              {end.code}
                            </span>
                            {isSealed ? (
                              <span className="text-[10px] font-bold text-[#7ef2b8]">SEALED ENDING</span>
                            ) : isRec ? (
                              <span className="text-[10px] font-bold text-[#ffd86b]">RECOMMENDED</span>
                            ) : null}
                          </div>
                          <div className="font-display text-sm font-bold text-[#faf0d7] mt-0.5">
                            {end.title}
                          </div>
                          <div className="text-[11px] text-[#9ad9cf]">{end.subtitle}</div>
                          <p className="text-[11px] text-[#cbbca1] mt-1.5 leading-relaxed">{end.epilogue}</p>
                          <ul className="mt-2 space-y-0.5 text-[10px] text-[#e5d5b7]">
                            {end.worldEffects.map((eff) => (
                              <li key={eff}>• {eff}</li>
                            ))}
                          </ul>
                        </div>
                        <button
                          type="button"
                          data-seal-ending={eid}
                          disabled={!canSeal}
                          onClick={() => onFinalizeEnding(eid)}
                          className={`w-full py-1.5 rounded text-xs font-bold cursor-pointer ${
                            isSealed
                              ? 'bg-[#1b4d3e] text-[#a7f3d0] cursor-default'
                              : canSeal
                                ? 'bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08]'
                                : 'bg-[#1a1612] text-[#6d6253] cursor-not-allowed'
                          }`}
                        >
                          {isSealed
                            ? 'World Order Sealed'
                            : lockedSecret
                              ? 'Requires Choice D: Reveal Warning'
                              : choicesMadeCount < 3
                                ? `Make ${3 - choicesMadeCount} More Choice(s)`
                                : `Ratify ${end.title}`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: POLITICAL NAVAL CONFLICTS */}
          {tab === 'conflicts' && (
            <div className="space-y-3">
              <div className="text-xs text-[#cbbca1]">
                Intervene in regional maritime flashpoints to lift harbor blockades, escort diplomatic envoys, or reshape regional control.
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {POLITICAL_CONFLICTS.map((conf) => {
                  const resolved = ss.resolvedConflictIds.includes(conf.id);
                  const sea = SEVEN_SEAS[conf.seaId];
                  const defPower = POLITICAL_POWERS[conf.defenderPowerId];
                  const aggPower = POLITICAL_POWERS[conf.aggressorPowerId];
                  return (
                    <div
                      key={conf.id}
                      className={`bg-[#1b150f] border rounded p-4 flex flex-col justify-between gap-3 ${
                        resolved ? 'border-[#7ef2b8]/40 opacity-85' : 'border-[#f87171]/45'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-bold text-[#faf0d7]">
                            {conf.title}
                          </span>
                          <span className="font-mono-num text-[11px] font-bold text-[#ffd86b]">
                            +{conf.rewardGold}g · +{conf.rewardXp} XP
                          </span>
                        </div>
                        <div className="text-[11px] mt-0.5" style={{ color: sea.accentHex }}>
                          {sea.name} · {aggPower.shortName} vs {defPower.shortName}
                        </div>
                        <p className="text-xs text-[#d6cab2] mt-1.5">{conf.description}</p>
                        <div className="text-[11px] text-[#baa98f] mt-1.5">
                          <strong>Cause:</strong> {conf.causeSummary}
                        </div>
                        <div className="text-[11px] text-[#9ad9cf] mt-0.5">
                          <strong>Outcome:</strong> {conf.outcomeSummary}
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#c89a4d]/20">
                        {resolved ? (
                          <span className="text-xs font-bold text-[#7ef2b8]">Conflict Resolved</span>
                        ) : (
                          <>
                            <button
                              type="button"
                              data-resolve-conflict={`${conf.id}__defender`}
                              onClick={() => onResolveConflict(conf.id, conf.defenderPowerId)}
                              className="flex-1 py-1.5 px-2.5 bg-[#c98f2e] hover:bg-[#dfa43f] rounded text-[11px] font-bold text-[#140e08] cursor-pointer"
                            >
                              Support {defPower.shortName}
                            </button>
                            <button
                              type="button"
                              data-resolve-conflict={`${conf.id}__aggressor`}
                              onClick={() => onResolveConflict(conf.id, conf.aggressorPowerId)}
                              className="flex-1 py-1.5 px-2.5 bg-[#2a1d19] hover:bg-[#3d2822] border border-[#f87171]/45 rounded text-[11px] font-semibold text-[#fecaca] cursor-pointer"
                            >
                              Back {aggPower.shortName}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 6: 7 POLITICAL POWERS, LEGACY METRICS & 7 PRESTIGE TITLES */}
          {tab === 'legacy' && (
            <div className="space-y-5">
              {/* Captain's Political Legacy Ledger */}
              <div className="bg-[#1b150f] border border-[#c89a4d]/40 rounded p-4">
                <h3 className="font-display text-base font-bold text-[#f7e5be] mb-3">
                  Captain&apos;s Seven Seas Political Legacy
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  {[
                    { label: 'Seas Charted', value: `${ss.discoveredSeas.length}/7` },
                    { label: 'Kingdoms Assisted', value: String(ss.legacy.kingdomsAssisted.length) },
                    { label: 'Treaties Negotiated', value: String(ss.legacy.treatiesNegotiated) },
                    { label: 'Conflicts Resolved', value: String(ss.legacy.conflictsResolved) },
                    { label: 'Trade Agreements', value: String(ss.legacy.tradeAgreementsCompleted) },
                    { label: 'Harbors Protected', value: String(ss.legacy.harborsProtected) },
                    { label: 'Faction Alliances', value: String(ss.legacy.factionAlliances) },
                    { label: 'Major Choices', value: `${ss.legacy.politicalChoicesCount}/5` },
                  ].map((m) => (
                    <div
                      key={m.label}
                      className="bg-[#14100b] border border-[#c89a4d]/25 rounded p-2.5"
                    >
                      <div className="text-[10px] uppercase tracking-wider text-[#baa98f]">{m.label}</div>
                      <div className="font-mono-num text-lg font-bold text-[#ffd86b] mt-0.5">{m.value}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 7 Prestigious Seven Seas Titles */}
              <div>
                <h3 className="font-display text-sm font-bold text-[#f5d588] mb-2">
                  Seven Seas Prestige Titles (Earned Through Gameplay)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {SEVEN_SEAS_TITLE_IDS.map((tid) => {
                    const spec = CAPTAIN_TITLES[tid];
                    const unlocked = hud.progression.endgame.unlockedTitles.includes(tid);
                    return (
                      <div
                        key={tid}
                        className={`p-3 rounded border ${
                          unlocked
                            ? 'bg-[#1c231c] border-[#7ef2b8]/55'
                            : 'bg-[#18130e] border-[#c89a4d]/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold" style={{ color: spec.colorHex }}>
                            {spec.label}
                          </span>
                          <span
                            className={`text-[10px] font-semibold ${
                              unlocked ? 'text-[#7ef2b8]' : 'text-[#8f7e67]'
                            }`}
                          >
                            {unlocked ? 'Earned' : 'Locked'}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#cbbca1] mt-1">{spec.requirementText}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 7 Political Powers Dossier */}
              <div>
                <h3 className="font-display text-sm font-bold text-[#f5d588] mb-2">
                  The Seven Maritime Powers
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {POLITICAL_POWER_ORDER.map((pid) => {
                    const p = POLITICAL_POWERS[pid];
                    const linkedRep = p.linkedFactionId
                      ? hud.progression.society.reputation[p.linkedFactionId]
                      : null;
                    return (
                      <div
                        key={pid}
                        className="bg-[#1b150f] border border-[#c89a4d]/30 rounded p-3.5 flex items-start gap-3"
                      >
                        <PowerEmblemSvg powerId={pid} className="w-10 h-10 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-sm font-bold text-[#faf0d7]">{p.name}</span>
                            {linkedRep !== null && (
                              <span className="font-mono-num text-[10px] text-[#8adbf9]">
                                Faction Rep: {linkedRep >= 0 ? `+${linkedRep}` : linkedRep}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[#d9a441]">
                            {p.mainSettlement} · {p.leadershipStyle}
                          </div>
                          <p className="text-[11px] text-[#cbbca1] mt-1">{p.summary}</p>
                          <div className="text-[10px] text-[#9ad9cf] mt-1">
                            Specialties: {p.tradingSpecialties}
                          </div>
                        </div>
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
