import React, { useEffect, useState } from 'react';
import {
  COMMUNITY_ACTIVITIES,
  OFFICIAL_ANNOUNCEMENTS,
} from '../../game/communityLaunchData';
import { fetchPublicReleaseStatus } from '../../game/feedbackClient';
import { CHANGELOG_ENTRIES, formatVersionBadge, GAME_VERSION_INFO } from '../../game/version';
import type {
  KnownIssuePublicEntry,
  PublicReleaseStatusResponse,
} from '../../shared/releaseTypes';

interface LaunchNewsTabProps {
  onOpenUpdateNotes?: () => void;
  onOpenReportBug?: () => void;
  onGoToSupport?: () => void;
  onGoToCompetitions?: () => void;
  initialFocusSection?: 'announcements' | 'known_issues' | 'activities';
}

const FALLBACK_KNOWN_ISSUES: KnownIssuePublicEntry[] = CHANGELOG_ENTRIES[0].knownIssues.map(
  (text, idx) => ({
    id: `KI-LOCAL-${idx + 1}`,
    title: text.slice(0, 76) + (text.length > 76 ? '…' : ''),
    category: 'general',
    severity: 'medium',
    status: 'confirmed',
    summary: text,
    affectedVersion: GAME_VERSION_INFO.version,
    source: 'curated',
  }),
);

export const LaunchNewsTab: React.FC<LaunchNewsTabProps> = ({
  onOpenUpdateNotes,
  onOpenReportBug,
  onGoToSupport,
  onGoToCompetitions,
  initialFocusSection,
}) => {
  const [releaseStatus, setReleaseStatus] = useState<PublicReleaseStatusResponse | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);

  useEffect(() => {
    let active = true;
    fetchPublicReleaseStatus().then((res) => {
      if (!active) return;
      setReleaseStatus(res);
      setLoadingStatus(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const latestChangelog = CHANGELOG_ENTRIES[0];
  const knownIssues = releaseStatus?.knownIssues ?? FALLBACK_KNOWN_ISSUES;
  const channelLabel =
    releaseStatus?.channel.channelLabel ?? GAME_VERSION_INFO.channel;
  const stageBadge =
    releaseStatus?.channel.releaseStageLabel ?? GAME_VERSION_INFO.releaseStage;

  return (
    <div data-testid="community-launch-news-tab" className="space-y-5">
      {/* Controlled Release Status Banner */}
      <div className="rounded-lg bg-[#0d1926] border border-[#c89a4d]/45 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-[#143025] border border-[#34d399]/50 text-[10px] font-bold uppercase tracking-wider text-[#7ef2b8]">
              {stageBadge}
            </span>
            <span className="font-mono-num text-xs font-bold text-[#ffd86b]">
              {formatVersionBadge()}
            </span>
            <span className="text-xs text-[#cbbca3]">
              {channelLabel}
            </span>
          </div>
          <p className="text-xs text-[#d6c8af] max-w-2xl">
            {releaseStatus?.channel.description ??
              'Controlled community playtest build. All single-player regions work offline; Shared Ocean features sync with the same-origin backend when online.'}
          </p>
          {releaseStatus?.channel.inviteGateActive && (
            <div className="text-[11px] text-[#ffd86b]">
              Playtest Invite Code gating is currently enabled on the server for new account registrations.
            </div>
          )}
          {!loadingStatus && !releaseStatus && (
            <div className="text-[11px] text-[#f2a679]">
              Offline mode: displaying embedded release notes and known issues (live server unreachable).
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenUpdateNotes && (
            <button
              type="button"
              onClick={onOpenUpdateNotes}
              className="px-3 py-1.5 rounded bg-[#1b2938] hover:bg-[#25394d] border border-[#c89a4d]/40 text-xs font-semibold text-[#f3e5c7] cursor-pointer"
            >
              Full Update Notes
            </button>
          )}
          {onGoToSupport && (
            <button
              type="button"
              onClick={onGoToSupport}
              className="px-3 py-1.5 rounded bg-[#1b2938] hover:bg-[#25394d] border border-[#c89a4d]/40 text-xs font-semibold text-[#a5e3f8] cursor-pointer"
            >
              Support &amp; FAQ
            </button>
          )}
          {onOpenReportBug && (
            <button
              type="button"
              data-testid="launch-news-report-btn"
              onClick={onOpenReportBug}
              className="gold-cta px-3.5 py-1.5 rounded text-xs font-display font-bold text-[#140e08] cursor-pointer"
            >
              Report Feedback / Bug
            </button>
          )}
        </div>
      </div>

      {/* Announcements */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#ffd86b]">
            Official Announcements
          </h3>
          <span className="text-[11px] text-[#baa98f]">Verified Release Communications</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {OFFICIAL_ANNOUNCEMENTS.map((ann) => (
            <article
              key={ann.id}
              className="rounded-lg bg-[#141a21] border border-[#c89a4d]/30 p-3.5 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#231b12] text-[#ffd86b] border border-[#c89a4d]/35">
                  {ann.tag}
                </span>
                <span className="font-mono-num text-[10px] text-[#baa98f]">{ann.date}</span>
              </div>
              <h4 className="font-display text-xs font-bold text-[#f7e5be] leading-snug">
                {ann.title}
              </h4>
              <p className="text-[11px] text-[#d6c8af] leading-relaxed">{ann.summary}</p>
              <ul className="list-disc pl-4 space-y-1 text-[11px] text-[#bfb199]">
                {ann.details.map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      {/* Latest Structured Update Notes Summary */}
      <section className="rounded-lg bg-[#16120e] border border-[#c89a4d]/35 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#c89a4d]/20 pb-2">
          <div>
            <h3 className="font-display text-sm font-bold text-[#ffd86b]">
              Latest Release Notes — v{latestChangelog.version} ({latestChangelog.codename})
            </h3>
            <p className="text-[11px] text-[#baa98f]">{latestChangelog.saveCompatibility}</p>
          </div>
          {onOpenUpdateNotes && (
            <button
              type="button"
              onClick={onOpenUpdateNotes}
              className="text-xs font-semibold text-[#8be3b1] hover:underline cursor-pointer"
            >
              View Version History →
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#8be3b1] font-bold mb-1">
              New Features
            </div>
            <ul className="list-disc pl-4 space-y-1 text-[11px] text-[#e5d8bf]">
              {(latestChangelog.newFeatures ?? latestChangelog.highlights).map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#7dd3fc] font-bold mb-1">
              Improvements
            </div>
            <ul className="list-disc pl-4 space-y-1 text-[11px] text-[#e5d8bf]">
              {(latestChangelog.improvements ?? []).map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#fde047] font-bold mb-1">
              Bug Fixes
            </div>
            <ul className="list-disc pl-4 space-y-1 text-[11px] text-[#e5d8bf]">
              {(latestChangelog.bugFixes ?? []).map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Confirmed Known Issues */}
      <section
        id="known-issues-section"
        data-testid="known-issues-section"
        className={`rounded-lg border p-4 space-y-3 ${
          initialFocusSection === 'known_issues'
            ? 'bg-[#221712] border-[#f2a679]/70'
            : 'bg-[#191310] border-[#c89a4d]/35'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-bold text-[#f7c08e]">
              Confirmed Known Issues ({knownIssues.length})
            </h3>
            <p className="text-[11px] text-[#cbbca3]">
              Transparent list of verified limitations and admin-confirmed playtest issues. Private player diagnostics are never shown here.
            </p>
          </div>
          {onOpenReportBug && (
            <button
              type="button"
              onClick={onOpenReportBug}
              className="px-2.5 py-1 rounded bg-[#2a1d15] hover:bg-[#3a281d] border border-[#f2a679]/45 text-[11px] font-semibold text-[#ffd9b8] cursor-pointer"
            >
              Report a New Issue
            </button>
          )}
        </div>
        <div className="space-y-2">
          {knownIssues.map((ki) => (
            <div
              key={ki.id}
              className="rounded bg-[#110e0c] border border-[#c89a4d]/25 p-3 space-y-1"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-num text-[10px] text-[#baa98f]">{ki.id}</span>
                <span
                  className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                    ki.severity === 'critical' || ki.severity === 'high'
                      ? 'bg-[#3b1616] text-[#ffb0a8]'
                      : ki.severity === 'medium'
                        ? 'bg-[#332412] text-[#ffd86b]'
                        : 'bg-[#172736] text-[#9ed8f8]'
                  }`}
                >
                  {ki.severity}
                </span>
                <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#18261e] text-[#8be3b1]">
                  {ki.status.replace('_', ' ')}
                </span>
                <span className="text-xs font-semibold text-[#f5e7ca]">{ki.title}</span>
              </div>
              <p className="text-[11px] text-[#d6c8af] leading-relaxed">{ki.summary}</p>
              {ki.workaround && (
                <p className="text-[11px] text-[#9ed8f8]">
                  <strong className="text-[#cdeaff]">Workaround:</strong> {ki.workaround}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Developer Responses & Change Explanations */}
      <section
        data-testid="developer-responses-section"
        className="rounded-lg bg-[#101922] border border-[#34d399]/30 p-4 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-bold text-[#8be3b1]">
              Developer Responses &amp; Change Explanations ({releaseStatus?.changeExplanations?.length ?? 0})
            </h3>
            <p className="text-[11px] text-[#cbbca3]">
              Transparent status updates on reviewed player feedback and bug reports (Planned, In Progress, Fixed, Verified, or Declined).
            </p>
          </div>
          {onOpenReportBug && (
            <button
              type="button"
              onClick={onOpenReportBug}
              className="px-2.5 py-1 rounded bg-[#142d24] hover:bg-[#1b3d31] border border-[#34d399]/40 text-[11px] font-semibold text-[#a5f3cc] cursor-pointer"
            >
              Submit Feedback
            </button>
          )}
        </div>
        {(releaseStatus?.changeExplanations?.length ?? 0) === 0 ? (
          <div className="rounded bg-[#0b131b] border border-[#c89a4d]/20 p-3 text-[11px] text-[#baa98f]">
            No published player-feedback change explanations yet. As playtesters submit feedback and bugs via the reporter, reviewed responses and explanations will appear here automatically.
          </div>
        ) : (
          <div className="space-y-2">
            {(releaseStatus?.changeExplanations ?? []).map((entry) => (
              <div
                key={entry.id}
                className="rounded bg-[#0b131b] border border-[#34d399]/25 p-3 space-y-1"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-num text-[10px] text-[#baa98f]">{entry.id}</span>
                  <span
                    className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                      entry.status === 'fixed' || entry.status === 'verified'
                        ? 'bg-[#122e22] text-[#7ef2b8]'
                        : entry.status === 'planned' || entry.status === 'in_progress'
                          ? 'bg-[#17283a] text-[#7dd3fc]'
                          : entry.status === 'declined'
                            ? 'bg-[#33221a] text-[#f2a679]'
                            : 'bg-[#2a2216] text-[#ffd86b]'
                    }`}
                  >
                    {entry.status.replace('_', ' ')}
                  </span>
                  <span className="text-xs font-semibold text-[#f5e7ca]">{entry.title}</span>
                  <span className="font-mono-num text-[10px] text-[#95a8b8] ml-auto">
                    v{entry.affectedVersion}
                  </span>
                </div>
                <p className="text-[11px] text-[#d6e8de] leading-relaxed">{entry.explanation}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Verified Community Activities */}
      <section className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#ffd86b]">
              Community Activities &amp; Challenges
            </h3>
            <p className="text-[11px] text-[#cbbca3]">
              Real playable voyages tied to existing solo expeditions, Guild Voyages, and verified server leaderboards.
            </p>
          </div>
          {onGoToCompetitions && (
            <button
              type="button"
              onClick={onGoToCompetitions}
              className="text-xs font-semibold text-[#7ef2b8] hover:underline cursor-pointer"
            >
              Open Live Leaderboards &amp; Events →
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {COMMUNITY_ACTIVITIES.map((act) => (
            <div
              key={act.id}
              className="rounded-lg bg-[#111b26] border border-[#c89a4d]/30 p-3.5 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display text-xs font-bold text-[#f7e5be]">{act.title}</h4>
                <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#1c2b3a] text-[#a5e3f8]">
                  {act.cadence}
                </span>
              </div>
              <p className="text-[11px] text-[#e2d4ba]">{act.objective}</p>
              <p className="text-[11px] text-[#b9c7d4]">
                <strong className="text-[#ffd86b]">How to join:</strong> {act.howToParticipate}
              </p>
              <p className="text-[11px] text-[#8be3b1]">
                <strong>Rewards:</strong> {act.rewardSummary}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
