import React, { useEffect, useState } from 'react';
import {
  CAPTAIN_EMBLEMS,
  COMMUNITY_REWARDS,
  type CommunityEventId,
  type CommunityEventView,
  type LeaderboardCategory,
  type LeaderboardEntry,
  type LeaderboardPeriod,
} from '../../shared/communityTypes';
import type { CommunityClient } from '../../game/communityClient';

const LB_CATEGORIES: Array<{ id: LeaderboardCategory; label: string }> = [
  { id: 'top_captains', label: 'Top Captains' },
  { id: 'top_guilds', label: 'Top Guilds' },
  { id: 'top_explorers', label: 'Top Explorers' },
  { id: 'top_naval', label: 'Top Naval' },
  { id: 'top_treasure', label: 'Top Treasure' },
  { id: 'top_traders', label: 'Top Traders' },
  { id: 'top_monster_hunters', label: 'Monster Hunters' },
];

const LB_PERIODS: Array<{ id: LeaderboardPeriod; label: string }> = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'seasonal', label: 'Seasonal' },
  { id: 'all_time', label: 'All-Time' },
];

export const CompetitionsEventsTab: React.FC<{
  client: CommunityClient;
  signedIn: boolean;
  isGuest: boolean;
  events: CommunityEventView[];
  onEventsUpdated: (next: CommunityEventView[]) => void;
  onNotice: (tone: 'success' | 'error' | 'info', text: string) => void;
}> = ({ client, signedIn, isGuest, events, onEventsUpdated, onNotice }) => {
  const [section, setSection] = useState<'leaderboards' | 'events'>('leaderboards');
  const [category, setCategory] = useState<LeaderboardCategory>('top_captains');
  const [period, setPeriod] = useState<LeaderboardPeriod>('all_time');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loadingLb, setLoadingLb] = useState(false);
  const [busyEvent, setBusyEvent] = useState<string | null>(null);

  const loadLeaderboard = async (cat = category, per = period) => {
    setLoadingLb(true);
    const res = await client.getLeaderboard(cat, per);
    setLoadingLb(false);
    if (res.ok) setEntries(res.data.entries);
  };

  useEffect(() => {
    loadLeaderboard(category, period);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, period]);

  const handleEnroll = async (eventId: CommunityEventId) => {
    setBusyEvent(eventId);
    const res = await client.enrollCommunityEvent(eventId);
    setBusyEvent(null);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    onEventsUpdated(res.data);
    onNotice('success', 'Enrolled in Community Event!');
  };

  const handleContribute = async (eventId: CommunityEventId) => {
    setBusyEvent(eventId);
    const res = await client.contributeCommunityEvent(eventId);
    setBusyEvent(null);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    onEventsUpdated(res.data);
    onNotice('success', 'Verified objective recorded for this Community Event.');
  };

  const handleClaim = async (eventId: CommunityEventId) => {
    setBusyEvent(eventId);
    const res = await client.claimCommunityEventReward(eventId);
    setBusyEvent(null);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    onEventsUpdated(res.data.events);
    onNotice('success', `Unlocked "${res.data.rewardName}" and +${res.data.goldBonus}g!`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={section === 'leaderboards'}
            data-testid="comp-subtab-leaderboards"
            onClick={() => setSection('leaderboards')}
            className={`px-4 py-1.5 rounded text-xs font-bold cursor-pointer ${
              section === 'leaderboards'
                ? 'bg-[#c98f2e] text-[#140e08]'
                : 'bg-[#1b1510] text-[#d6c8af] border border-[#c89a4d]/30'
            }`}
          >
            Maritime Leaderboards
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === 'events'}
            data-testid="comp-subtab-events"
            onClick={() => setSection('events')}
            className={`px-4 py-1.5 rounded text-xs font-bold cursor-pointer ${
              section === 'events'
                ? 'bg-[#c98f2e] text-[#140e08]'
                : 'bg-[#1b1510] text-[#d6c8af] border border-[#c89a4d]/30'
            }`}
          >
            Community Events &amp; Rewards ({events.length})
          </button>
        </div>
        <span className="text-[11px] text-[#a99a82]">
          Server-validated records only · Zero simulated rankings
        </span>
      </div>

      {section === 'leaderboards' && (
        <div className="p-4 rounded bg-[#1b1510] border border-[#c89a4d]/40 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {LB_CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                    category === c.id
                      ? 'bg-[#2c2113] border border-[#ffd86b] text-[#ffd86b]'
                      : 'bg-[#120e0a] border border-[#c89a4d]/25 text-[#cbbca1]'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div className="flex gap-1">
              {LB_PERIODS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPeriod(p.id)}
                  className={`px-2 py-1 rounded text-[10px] font-semibold cursor-pointer ${
                    period === p.id
                      ? 'bg-[#c98f2e] text-[#140e08]'
                      : 'bg-[#120e0a] text-[#cbbca1] border border-[#c89a4d]/25'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {loadingLb ? (
            <div className="py-8 text-center text-xs text-[#b4a58d]">Loading verified rankings...</div>
          ) : entries.length === 0 ? (
            <div className="p-6 rounded bg-[#120e0a] border border-[#c89a4d]/20 text-center text-xs text-[#a99a82]">
              No verified entries recorded for this category and period yet. Complete Shared Ocean voyages, naval battles, trades, or Guild Voyages to earn a verified ranking.
            </div>
          ) : (
            <div className="space-y-1.5">
              {entries.map((row) => {
                const sym = CAPTAIN_EMBLEMS.find((e) => e.id === row.emblemId)?.symbol ?? '✦';
                return (
                  <div
                    key={row.entityId}
                    className="px-3.5 py-2.5 rounded bg-[#120e0a] border border-[#c89a4d]/25 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono-num text-sm font-bold text-[#ffd86b] w-6">
                        #{row.rank}
                      </span>
                      <span className="text-[#e2b45c]">{sym}</span>
                      <div className="min-w-0">
                        <div className="font-bold text-[#fbf0d8] truncate">
                          {row.displayName}{' '}
                          {row.guildTag && category !== 'top_guilds' && (
                            <span className="font-mono-num text-[10px] text-[#ffd86b]">
                              [{row.guildTag}]
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-[#a99a82]">{row.subtitle}</div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono-num text-sm font-bold text-[#7ef2b8]">{row.score}</div>
                      <div className="text-[10px] text-[#9c8f78]">{row.metricLabel}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {section === 'events' && (
        <div className="space-y-4">
          {!signedIn || isGuest ? (
            <div className="p-4 rounded bg-[#2c2212] border border-[#e2b254]/50 text-xs text-[#f8e1a6]">
              Sign in with a registered Captain account to enroll in Community Events and earn persistent recognition trophies.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {events.map((ev) => {
                const pct = Math.min(100, Math.round((ev.personalProgress / ev.personalGoal) * 100));
                return (
                  <div
                    key={ev.eventId}
                    data-testid={`community-event-${ev.eventId}`}
                    className="p-4 rounded bg-[#1b1510] border border-[#c89a4d]/35 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-[#e2b45c]">
                          {ev.scheduleLabel}
                        </div>
                        <h4 className="font-display text-sm font-bold text-[#fbf0d8]">{ev.title}</h4>
                      </div>
                      <span className="font-mono-num text-[10px] px-2 py-0.5 rounded bg-[#120e0a] text-[#8adbf9]">
                        {ev.participantCount} Enrolled
                      </span>
                    </div>

                    <p className="text-[11px] text-[#d6cab2] leading-relaxed">{ev.rules}</p>

                    <div className="text-[11px] text-[#b4a58d] space-y-1">
                      <div className="flex justify-between">
                        <span>
                          Your Goal: {ev.personalProgress}/{ev.personalGoal} {ev.objectiveLabel}
                        </span>
                        <span className="font-mono-num text-[#ffd86b]">
                          Community: {ev.communityProgress}/{ev.communityGoal}
                        </span>
                      </div>
                      <div className="h-1.5 rounded bg-[#120e0a] overflow-hidden">
                        <div className="h-full bg-[#c98f2e]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[10px] text-[#ffd86b]">
                        Reward: {ev.rewardTitle} (+{ev.goldBonus}g)
                      </span>
                      {!ev.enrolled ? (
                        <button
                          type="button"
                          disabled={busyEvent === ev.eventId}
                          onClick={() => handleEnroll(ev.eventId)}
                          className="px-3 py-1 rounded bg-[#244e39] hover:bg-[#2f664b] text-[11px] font-bold text-[#e6fff3] cursor-pointer"
                        >
                          Enroll
                        </button>
                      ) : ev.rewardClaimed ? (
                        <span className="text-[10px] font-bold text-[#7ef2b8]">Claimed</span>
                      ) : ev.completedByPlayer ? (
                        <button
                          type="button"
                          disabled={busyEvent === ev.eventId}
                          onClick={() => handleClaim(ev.eventId)}
                          className="gold-cta px-3 py-1 rounded text-[11px] font-bold text-[#140d06] cursor-pointer"
                        >
                          Claim Reward
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busyEvent === ev.eventId}
                          onClick={() => handleContribute(ev.eventId)}
                          className="px-2.5 py-1 rounded bg-[#182c3a] border border-[#5cb6ff]/45 text-[11px] font-semibold text-[#bce3ff] cursor-pointer"
                        >
                          Log Verified Action
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Community Recognition Rewards Showcase */}
          <div className="p-4 rounded bg-[#17120d] border border-[#c89a4d]/30 space-y-2">
            <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[#e5bb68]">
              Cosmetic Community Recognition Rewards (Earned Through Play Only — Zero Pay-to-Win)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {COMMUNITY_REWARDS.map((r) => (
                <div key={r.id} className="p-2.5 rounded bg-[#120e0a] border border-[#c89a4d]/20 text-[11px]">
                  <div className="font-bold text-[#f7e5be]">{r.name}</div>
                  <div className="text-[10px] text-[#e2b45c] capitalize">
                    {r.kind.replace('_', ' ')} · {r.source}
                  </div>
                  <div className="text-[10px] text-[#a99a82] mt-0.5">{r.description}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
