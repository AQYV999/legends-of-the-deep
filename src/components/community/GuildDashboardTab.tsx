import React, { useEffect, useState } from 'react';
import {
  CAPTAIN_EMBLEMS,
  GUILD_CATEGORIES,
  GUILD_HQ_THEMES,
  GUILD_LEVEL_TABLE,
  GUILD_RANK_LABELS,
  GUILD_VOYAGE_TEMPLATES,
  canManageTargetRank,
  hasGuildPermission,
  type CaptainEmblemId,
  type GuildApplicationRecord,
  type GuildCategory,
  type GuildDetail,
  type GuildHqThemeId,
  type GuildInviteRecord,
  type GuildJoinPolicy,
  type GuildRank,
  type GuildSummary,
  type GuildVoyageType,
} from '../../shared/communityTypes';
import type { CommunityClient } from '../../game/communityClient';

const ASSIGNABLE_RANKS: GuildRank[] = ['admiral', 'officer', 'veteran', 'member', 'recruit'];

export const GuildDashboardTab: React.FC<{
  client: CommunityClient;
  selfPlayerId: string | null;
  isGuest: boolean;
  myGuild: GuildDetail | null;
  guildInvites: GuildInviteRecord[];
  myApplications: GuildApplicationRecord[];
  onGuildChanged: (next: GuildDetail | null) => void;
  onRefreshAll: () => void;
  onNotice: (tone: 'success' | 'error' | 'info', text: string) => void;
}> = ({
  client,
  selfPlayerId,
  isGuest,
  myGuild,
  guildInvites,
  myApplications,
  onGuildChanged,
  onRefreshAll,
  onNotice,
}) => {
  const [subTab, setSubTab] = useState<'overview' | 'roster' | 'voyages' | 'notices'>('overview');

  // Browser state
  const [browseQuery, setBrowseQuery] = useState('');
  const [browseCat, setBrowseCat] = useState('');
  const [guildList, setGuildList] = useState<GuildSummary[]>([]);
  const [loadingList, setLoadingList] = useState(false);

  // Create guild form
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newTag, setNewTag] = useState('');
  const [newCategory, setNewCategory] = useState<GuildCategory>('explorers');
  const [newPolicy, setNewPolicy] = useState<GuildJoinPolicy>('application');
  const [newEmblem, setNewEmblem] = useState<CaptainEmblemId>('assembly_seal');
  const [newMotto, setNewMotto] = useState('');
  const [newDesc, setNewDesc] = useState('');

  // Management forms
  const [inviteTarget, setInviteTarget] = useState('');
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeMsg, setNoticeMsg] = useState('');
  const [editMotto, setEditMotto] = useState(myGuild?.motto ?? '');
  const [editPolicy, setEditPolicy] = useState<GuildJoinPolicy>(myGuild?.joinPolicy ?? 'application');
  const [confirmDisbandName, setConfirmDisbandName] = useState('');
  const [showDisbandBox, setShowDisbandBox] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadDirectory = async (q = browseQuery, cat = browseCat) => {
    setLoadingList(true);
    const res = await client.listGuilds({ q: q || undefined, category: cat || undefined });
    setLoadingList(false);
    if (res.ok) setGuildList(res.data.guilds);
  };

  useEffect(() => {
    if (!myGuild) {
      loadDirectory();
    } else {
      setEditMotto(myGuild.motto);
      setEditPolicy(myGuild.joinPolicy);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myGuild?.guildId]);

  const handleCreateGuild = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await client.createGuild({
      name: newName,
      tag: newTag,
      category: newCategory,
      joinPolicy: newPolicy,
      emblemId: newEmblem,
      motto: newMotto,
      description: newDesc,
    });
    setBusy(false);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    setShowCreateForm(false);
    setNewName('');
    setNewTag('');
    setNewMotto('');
    setNewDesc('');
    onGuildChanged(res.data);
    onNotice('success', `Chartered Pirate Guild "${res.data.name}" [${res.data.tag}] at The Pirate Assembly!`);
  };

  const handleApply = async (guildId: string, guildName: string) => {
    setBusy(true);
    const res = await client.applyToGuild(guildId, 'Ready to sail under the guild banner!');
    setBusy(false);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    if (res.data.joinedImmediately && res.data.guild) {
      onGuildChanged(res.data.guild);
      onNotice('success', `Joined ${guildName}!`);
    } else {
      onNotice('success', `Application submitted to ${guildName}.`);
      onRefreshAll();
    }
  };

  const handleRespondInvite = async (inviteId: string, action: 'accept' | 'decline') => {
    setBusy(true);
    const res = await client.respondGuildInvite(inviteId, action);
    setBusy(false);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    if (res.data.guild) {
      onGuildChanged(res.data.guild);
      onNotice('success', `Joined ${res.data.guild.name}!`);
    } else {
      onNotice('info', 'Guild invitation declined.');
      onRefreshAll();
    }
  };

  /* ---- NOT IN A GUILD: THE PIRATE ASSEMBLY DIRECTORY & CHARTER DESK ---- */
  if (!myGuild) {
    return (
      <div className="space-y-4">
        {/* Pirate Assembly Neutral Harbor Banner */}
        <div className="p-4 rounded bg-[#16202a] border border-[#c89a4d]/50 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[10px] uppercase tracking-widest text-[#e2b45c] font-semibold">
              Neutral Harbor Sanctuary · Organization Registry
            </div>
            <h3 className="font-display text-base font-bold text-[#fbf0d8]">
              The Pirate Assembly — Guild Hall &amp; Charter Desk
            </h3>
            <p className="text-xs text-[#cbbca1] mt-0.5">
              Browse real player-founded pirate guilds, answer recruitment charters, or establish your own organization.
            </p>
          </div>
          {selfPlayerId && !isGuest && (
            <button
              type="button"
              data-testid="toggle-create-guild-btn"
              onClick={() => setShowCreateForm((v) => !v)}
              className="gold-cta px-4 py-2 rounded text-xs font-display font-bold text-[#140d06] cursor-pointer shrink-0"
            >
              {showCreateForm ? 'Browse Guilds' : 'Charter New Guild'}
            </button>
          )}
        </div>

        {/* Pending Invitations */}
        {guildInvites.length > 0 && (
          <div className="p-3.5 rounded bg-[#1b241d] border border-[#5eead4]/45 space-y-2">
            <div className="text-xs font-bold text-[#7ef2b8]">
              Pending Guild Invitations ({guildInvites.length})
            </div>
            {guildInvites.map((inv) => (
              <div
                key={inv.inviteId}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded bg-[#120e0a] text-xs"
              >
                <div>
                  <strong className="text-[#fbf0d8]">
                    {inv.guildName} [{inv.guildTag}]
                  </strong>{' '}
                  <span className="text-[#b4a58d]">invited by {inv.invitedByCaptainName}</span>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleRespondInvite(inv.inviteId, 'accept')}
                    className="px-3 py-1 rounded bg-[#244e39] text-[#e6fff3] font-bold cursor-pointer"
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRespondInvite(inv.inviteId, 'decline')}
                    className="px-2.5 py-1 rounded bg-[#361b18] text-[#ffb5ad] cursor-pointer"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {showCreateForm ? (
          <form
            onSubmit={handleCreateGuild}
            data-testid="create-guild-form"
            className="p-4 rounded bg-[#1b1510] border border-[#c89a4d]/45 space-y-3.5"
          >
            <h4 className="font-display text-sm font-bold text-[#ffd86b]">
              Charter a New Pirate Guild
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label htmlFor="cg-name" className="block text-xs font-semibold text-[#e7dac0] mb-1">
                  Guild Name (3–28 chars)
                </label>
                <input
                  id="cg-name"
                  data-testid="create-guild-name"
                  type="text"
                  required
                  minLength={3}
                  maxLength={28}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Golden Compass Syndicate"
                  className="w-full px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8]"
                />
              </div>
              <div>
                <label htmlFor="cg-tag" className="block text-xs font-semibold text-[#e7dac0] mb-1">
                  Guild Tag (2–5 chars)
                </label>
                <input
                  id="cg-tag"
                  data-testid="create-guild-tag"
                  type="text"
                  required
                  minLength={2}
                  maxLength={5}
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value.toUpperCase())}
                  placeholder="GCS"
                  className="w-full px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs font-mono-num uppercase text-[#ffd86b]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="cg-cat" className="block text-xs font-semibold text-[#e7dac0] mb-1">
                  Guild Category
                </label>
                <select
                  id="cg-cat"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as GuildCategory)}
                  className="w-full px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8]"
                >
                  {GUILD_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="cg-pol" className="block text-xs font-semibold text-[#e7dac0] mb-1">
                  Membership Policy
                </label>
                <select
                  id="cg-pol"
                  value={newPolicy}
                  onChange={(e) => setNewPolicy(e.target.value as GuildJoinPolicy)}
                  className="w-full px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8]"
                >
                  <option value="open">Open Enrollment</option>
                  <option value="application">Application Review</option>
                  <option value="invite_only">Invite Only (Private)</option>
                </select>
              </div>
              <div>
                <label htmlFor="cg-emb" className="block text-xs font-semibold text-[#e7dac0] mb-1">
                  Guild Emblem
                </label>
                <select
                  id="cg-emb"
                  value={newEmblem}
                  onChange={(e) => setNewEmblem(e.target.value as CaptainEmblemId)}
                  className="w-full px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8]"
                >
                  {CAPTAIN_EMBLEMS.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.symbol} {e.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="cg-motto" className="block text-xs font-semibold text-[#e7dac0] mb-1">
                Guild Motto
              </label>
              <input
                id="cg-motto"
                data-testid="create-guild-motto"
                type="text"
                maxLength={80}
                value={newMotto}
                onChange={(e) => setNewMotto(e.target.value)}
                placeholder="Every horizon belongs to the bold."
                className="w-full px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8]"
              />
            </div>

            <div>
              <label htmlFor="cg-desc" className="block text-xs font-semibold text-[#e7dac0] mb-1">
                Guild Description &amp; Charter
              </label>
              <textarea
                id="cg-desc"
                rows={2}
                maxLength={280}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Describe your organization's voyages, naval code, and recruitment goals..."
                className="w-full px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8]"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="px-3.5 py-2 rounded bg-[#231b14] text-xs text-[#d6cab2] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                data-testid="create-guild-submit-btn"
                disabled={busy}
                className="gold-cta px-5 py-2 rounded text-xs font-display font-bold text-[#140d06] cursor-pointer disabled:opacity-50"
              >
                {busy ? 'Sealing Charter...' : 'Seal Guild Charter'}
              </button>
            </div>
          </form>
        ) : (
          <div className="p-4 rounded bg-[#1b1510] border border-[#c89a4d]/35 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={browseQuery}
                onChange={(e) => setBrowseQuery(e.target.value)}
                placeholder="Search guilds by name, tag, or motto..."
                className="flex-1 min-w-[200px] px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8]"
              />
              <select
                value={browseCat}
                onChange={(e) => {
                  setBrowseCat(e.target.value);
                  loadDirectory(browseQuery, e.target.value);
                }}
                className="px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8]"
              >
                <option value="">All Categories</option>
                {GUILD_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => loadDirectory(browseQuery, browseCat)}
                className="px-3.5 py-2 rounded bg-[#251d15] hover:bg-[#34281d] border border-[#c89a4d]/40 text-xs font-semibold text-[#f3e5c7] cursor-pointer"
              >
                {loadingList ? 'Loading...' : 'Search'}
              </button>
            </div>

            {guildList.length === 0 ? (
              <div className="p-6 rounded bg-[#120e0a] border border-[#c89a4d]/20 text-center text-xs text-[#a99a82]">
                No registered player guilds exist on this server yet — zero simulated guilds are shown. Charter the first Pirate Guild above!
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {guildList.map((g) => {
                  const emb = CAPTAIN_EMBLEMS.find((e) => e.id === g.emblemId)?.symbol ?? '✪';
                  const hasApplied = myApplications.some((a) => a.guildId === g.guildId);
                  return (
                    <div
                      key={g.guildId}
                      className="p-3.5 rounded bg-[#120e0a] border border-[#c89a4d]/30 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-display text-sm font-bold text-[#fbf0d8] truncate">
                            <span className="text-[#ffd86b] mr-1.5">{emb}</span>
                            {g.name}{' '}
                            <span className="font-mono-num text-xs text-[#e2b45c]">[{g.tag}]</span>
                          </div>
                          <div className="text-[11px] text-[#b4a58d]">
                            Lv.{g.level} {g.levelTitle} · {g.memberCount}/{g.maxMembers} Members ·{' '}
                            <span className="capitalize">{g.joinPolicy.replace('_', ' ')}</span>
                          </div>
                        </div>
                        {selfPlayerId && !isGuest && g.joinPolicy !== 'invite_only' && (
                          <button
                            type="button"
                            disabled={busy || hasApplied}
                            onClick={() => handleApply(g.guildId, g.name)}
                            className="px-3 py-1 rounded bg-[#244e39] hover:bg-[#2f664b] text-[11px] font-bold text-[#e6fff3] cursor-pointer disabled:opacity-45 shrink-0"
                          >
                            {hasApplied ? 'Applied' : g.joinPolicy === 'open' ? 'Join' : 'Apply'}
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-[#d6cab2] italic">&ldquo;{g.motto}&rdquo;</p>
                      <p className="text-[11px] text-[#a99a82] line-clamp-2">{g.description}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  /* ---- MEMBER OF A GUILD: FULL PIRATE GUILD DASHBOARD ---- */
  const myMember = myGuild.members.find((m) => m.playerId === selfPlayerId) ?? null;
  const myRank: GuildRank = myMember?.rank ?? 'recruit';
  const canManageSettings = hasGuildPermission(myRank, 'manage_settings');
  const canPromote = hasGuildPermission(myRank, 'promote_demote');
  const canRemove = hasGuildPermission(myRank, 'remove_member');
  const canInvite = hasGuildPermission(myRank, 'invite_member');
  const canReviewApps = hasGuildPermission(myRank, 'review_applications');
  const canManageVoyages = hasGuildPermission(myRank, 'manage_voyages');
  const canPostNotice = hasGuildPermission(myRank, 'publish_notice');
  const canDeleteNotice = hasGuildPermission(myRank, 'delete_notice');
  const isMaster = myRank === 'guild_master';

  const emblemSymbol = CAPTAIN_EMBLEMS.find((e) => e.id === myGuild.emblemId)?.symbol ?? '✪';
  const currentLevelSpec = GUILD_LEVEL_TABLE.find((l) => l.level === myGuild.level) ?? GUILD_LEVEL_TABLE[0];
  const xpProgressPct = myGuild.nextLevelXp
    ? Math.min(
        100,
        Math.round(
          ((myGuild.xp - currentLevelSpec.minXp) / Math.max(1, myGuild.nextLevelXp - currentLevelSpec.minXp)) *
            100,
        ),
      )
    : 100;
  const hqSpec = GUILD_HQ_THEMES.find((h) => h.id === myGuild.hqTheme) ?? GUILD_HQ_THEMES[0];

  const handlePublishNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await client.publishGuildNotice(myGuild.guildId, noticeTitle, noticeMsg);
    setBusy(false);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    setNoticeTitle('');
    setNoticeMsg('');
    onGuildChanged(res.data);
    onNotice('success', 'Guild announcement pinned to Notice Board.');
  };

  const handleDeleteNotice = async (noticeId: string) => {
    const res = await client.deleteGuildNotice(myGuild.guildId, noticeId);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    onGuildChanged(res.data);
  };

  const handleStartVoyage = async (type: GuildVoyageType) => {
    setBusy(true);
    const res = await client.startGuildVoyage(myGuild.guildId, type);
    setBusy(false);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    onGuildChanged(res.data);
    onNotice('success', 'Guild Voyage launched! All members can contribute progress.');
  };

  const handleContributeVoyage = async (voyageId: string) => {
    setBusy(true);
    const res = await client.contributeGuildVoyage(myGuild.guildId, voyageId);
    setBusy(false);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    onGuildChanged(res.data.guild);
    onNotice(
      'success',
      res.data.completedNow
        ? `Guild Voyage Complete! Earned +${res.data.guildXpAwarded} Guild XP. Claim your share below!`
        : 'Logged verified contribution toward the Guild Voyage.',
    );
  };

  const handleClaimVoyage = async (voyageId: string) => {
    setBusy(true);
    const res = await client.claimGuildVoyageReward(myGuild.guildId, voyageId);
    setBusy(false);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    onGuildChanged(res.data.guild);
    onNotice('success', `Claimed +${res.data.goldAwarded}g guild voyage share!`);
  };

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteTarget.trim()) return;
    setBusy(true);
    const res = await client.inviteToGuild(myGuild.guildId, inviteTarget.trim());
    setBusy(false);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    setInviteTarget('');
    onNotice('success', 'Guild invitation sent!');
  };

  const handleRankChange = async (playerId: string, rank: GuildRank) => {
    const res = await client.changeGuildMemberRank(myGuild.guildId, playerId, rank);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    onGuildChanged(res.data);
    onNotice('success', `Updated rank to ${GUILD_RANK_LABELS[rank]}.`);
  };

  const handleRemoveMember = async (playerId: string, name: string) => {
    const res = await client.removeGuildMember(myGuild.guildId, playerId);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    onGuildChanged(res.data);
    onNotice('info', `Removed ${name} from ${myGuild.name}.`);
  };

  const handleTransferLeader = async (playerId: string, name: string) => {
    const res = await client.transferGuildLeadership(myGuild.guildId, playerId);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    onGuildChanged(res.data);
    onNotice('success', `Transferred Guild Master command to ${name}.`);
  };

  const handleReviewApp = async (appId: string, decision: 'accept' | 'reject') => {
    const res = await client.reviewGuildApplication(myGuild.guildId, appId, decision);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    onGuildChanged(res.data);
    onNotice(decision === 'accept' ? 'success' : 'info', `Application ${decision}ed.`);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await client.updateGuildSettings(myGuild.guildId, {
      motto: editMotto,
      joinPolicy: editPolicy,
    });
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    onGuildChanged(res.data);
    onNotice('success', 'Guild settings saved.');
  };

  const handleSelectHq = async (theme: GuildHqThemeId) => {
    const res = await client.updateGuildSettings(myGuild.guildId, { hqTheme: theme });
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    onGuildChanged(res.data);
    onNotice('success', 'Guild Headquarters theme updated!');
  };

  const handleLeaveGuild = async () => {
    const res = await client.leaveGuild(myGuild.guildId);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    onGuildChanged(null);
    onNotice('info', res.data.disbanded ? 'Guild disbanded as last member.' : 'You left the guild.');
  };

  const handleDisbandGuild = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await client.disbandGuild(myGuild.guildId, confirmDisbandName);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    setShowDisbandBox(false);
    setConfirmDisbandName('');
    onGuildChanged(null);
    onNotice('info', 'Pirate Guild disbanded.');
  };

  return (
    <div className="space-y-4">
      {/* Guild Identity Banner */}
      <div className="p-4 rounded bg-[#16202a] border border-[#c89a4d]/50 space-y-2.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl text-[#ffd86b]">{emblemSymbol}</span>
              <h3 data-testid="my-guild-name" className="font-display text-lg font-bold text-[#fbf0d8]">
                {myGuild.name}
              </h3>
              <span className="px-2 py-0.5 rounded bg-[#2d2214] border border-[#e2b45c]/50 font-mono-num text-xs font-bold text-[#ffd86b]">
                [{myGuild.tag}]
              </span>
            </div>
            <p className="text-xs text-[#e5d5bc] italic mt-0.5">&ldquo;{myGuild.motto}&rdquo;</p>
            <div className="text-[11px] text-[#b4a58d] mt-1">
              Lv.{myGuild.level} {myGuild.levelTitle} · HQ: <strong className="text-[#8adbf9]">{hqSpec.label}</strong> ·{' '}
              {myGuild.memberCount}/{myGuild.maxMembers} Members · Your Rank:{' '}
              <strong className="text-[#ffd86b]">{GUILD_RANK_LABELS[myRank]}</strong>
            </div>
          </div>

          <div className="w-48">
            <div className="flex justify-between text-[10px] text-[#cbbca1] mb-1">
              <span>Guild XP</span>
              <span className="font-mono-num text-[#ffd86b]">
                {myGuild.xp}
                {myGuild.nextLevelXp ? ` / ${myGuild.nextLevelXp}` : ' MAX'}
              </span>
            </div>
            <div className="h-2 rounded bg-[#0c1118] border border-[#c89a4d]/35 overflow-hidden">
              <div className="h-full bg-[#d9a441]" style={{ width: `${xpProgressPct}%` }} />
            </div>
          </div>
        </div>

        {/* Guild Sub-Navigation */}
        <div className="flex flex-wrap gap-1.5 pt-1" role="tablist">
          {(
            [
              { id: 'overview', label: 'Hall & HQ' },
              {
                id: 'roster',
                label: `Roster (${myGuild.members.length})${
                  myGuild.pendingApplications.length > 0 ? ` · ${myGuild.pendingApplications.length} Apps` : ''
                }`,
              },
              { id: 'voyages', label: `Guild Voyages (${myGuild.activeVoyages.length})` },
              { id: 'notices', label: `Notice Board & Feed (${myGuild.notices.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={subTab === t.id}
              data-testid={`guild-subtab-${t.id}`}
              onClick={() => setSubTab(t.id)}
              className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                subTab === t.id
                  ? 'bg-[#c98f2e] text-[#140e08]'
                  : 'bg-[#120e0a] text-[#d6c8af] border border-[#c89a4d]/25 hover:bg-[#221912]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* SUBTAB 1: OVERVIEW, PROGRESSION & HEADQUARTERS */}
      {subTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="p-4 rounded bg-[#1b1510] border border-[#c89a4d]/35 space-y-3">
            <h4 className="font-display text-sm font-bold text-[#e5bb68]">
              Pirate Assembly Headquarters &amp; Unlocks
            </h4>
            <p className="text-xs text-[#d6cab2]">{myGuild.description}</p>

            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-[#f3e5c7]">Headquarters Themes</div>
              {GUILD_HQ_THEMES.map((theme) => {
                const unlocked = myGuild.level >= theme.minGuildLevel;
                const active = myGuild.hqTheme === theme.id;
                return (
                  <div
                    key={theme.id}
                    className={`p-2.5 rounded border text-xs flex items-center justify-between gap-2 ${
                      active
                        ? 'bg-[#2a2013] border-[#ffd86b]'
                        : 'bg-[#120e0a] border-[#c89a4d]/25'
                    }`}
                  >
                    <div>
                      <div className="font-semibold text-[#fbf0d8]">
                        {theme.label}{' '}
                        <span className="text-[10px] text-[#e2b45c]">(Lv.{theme.minGuildLevel}+)</span>
                      </div>
                      <div className="text-[10px] text-[#a99a82]">{theme.summary}</div>
                    </div>
                    {canManageSettings && unlocked && !active && (
                      <button
                        type="button"
                        onClick={() => handleSelectHq(theme.id)}
                        className="px-2.5 py-1 rounded bg-[#231b14] border border-[#c89a4d]/40 text-[10px] font-semibold text-[#ffd86b] cursor-pointer shrink-0"
                      >
                        Activate
                      </button>
                    )}
                    {active && <span className="text-[10px] font-bold text-[#7ef2b8]">Active</span>}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-4">
            {canManageSettings && (
              <form
                onSubmit={handleSaveSettings}
                className="p-4 rounded bg-[#1b1510] border border-[#c89a4d]/35 space-y-3"
              >
                <h4 className="font-display text-sm font-bold text-[#e5bb68]">Guild Administration</h4>
                <div>
                  <label className="block text-[11px] text-[#e7dac0] mb-1">Guild Motto</label>
                  <input
                    type="text"
                    maxLength={80}
                    value={editMotto}
                    onChange={(e) => setEditMotto(e.target.value)}
                    className="w-full px-3 py-1.5 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#e7dac0] mb-1">Recruitment Policy</label>
                  <select
                    value={editPolicy}
                    onChange={(e) => setEditPolicy(e.target.value as GuildJoinPolicy)}
                    className="w-full px-3 py-1.5 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8]"
                  >
                    <option value="open">Open Enrollment</option>
                    <option value="application">Application Review</option>
                    <option value="invite_only">Invite Only</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-[#c98f2e] text-[#140e08] font-bold text-xs cursor-pointer"
                >
                  Save Settings
                </button>
              </form>
            )}

            <div className="p-4 rounded bg-[#1b1510] border border-[#c89a4d]/35 space-y-2.5">
              <h4 className="font-display text-sm font-bold text-[#e5bb68]">Membership Actions</h4>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleLeaveGuild}
                  className="px-3.5 py-1.5 rounded bg-[#361b18] border border-[#dc4c41]/50 text-xs text-[#ffb5ad] cursor-pointer"
                >
                  Leave Guild
                </button>
                {isMaster && (
                  <button
                    type="button"
                    onClick={() => setShowDisbandBox((v) => !v)}
                    className="px-3.5 py-1.5 rounded bg-[#4a1815] border border-[#ef4444]/55 text-xs font-bold text-[#ffd7d2] cursor-pointer"
                  >
                    Disband Guild
                  </button>
                )}
              </div>
              {showDisbandBox && isMaster && (
                <form onSubmit={handleDisbandGuild} className="pt-2 space-y-2 border-t border-[#dc4c41]/30">
                  <p className="text-[11px] text-[#ffb5ad]">
                    Type <strong>{myGuild.name}</strong> to permanently disband this Pirate Guild:
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={confirmDisbandName}
                      onChange={(e) => setConfirmDisbandName(e.target.value)}
                      placeholder={myGuild.name}
                      className="flex-1 px-3 py-1.5 rounded bg-[#120c0b] border border-[#dc4c41]/45 text-xs text-[#fbf0d8]"
                    />
                    <button
                      type="submit"
                      className="px-3.5 py-1.5 rounded bg-[#c9382b] text-xs font-bold text-white cursor-pointer"
                    >
                      Confirm Disband
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: ROSTER, RANKS, APPLICATIONS & INVITES */}
      {subTab === 'roster' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 p-4 rounded bg-[#1b1510] border border-[#c89a4d]/35 space-y-2.5">
            <h4 className="font-display text-sm font-bold text-[#e5bb68]">
              Guild Roster &amp; Rank Hierarchy
            </h4>
            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {myGuild.members.map((m) => {
                const isSelf = m.playerId === selfPlayerId;
                const canEditThis = !isSelf && canPromote && canManageTargetRank(myRank, m.rank);
                const canKickThis = !isSelf && canRemove && canManageTargetRank(myRank, m.rank);
                return (
                  <div
                    key={m.playerId}
                    className="p-2.5 rounded bg-[#120e0a] border border-[#c89a4d]/25 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-bold text-[#fbf0d8]">
                        {m.captainName}{' '}
                        <span className="font-normal text-[10px] text-[#b4a58d]">(@{m.username})</span>
                      </div>
                      <div className="text-[10px] text-[#a99a82]">
                        Lv.{m.level} · {GUILD_RANK_LABELS[m.rank]} · {m.contributionXp} Guild XP ·{' '}
                        <span className="capitalize text-[#7ef2b8]">{(m.presence ?? 'offline').replace('_', ' ')}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {canEditThis ? (
                        <select
                          aria-label={`Change rank for ${m.captainName}`}
                          value={m.rank}
                          onChange={(e) => handleRankChange(m.playerId, e.target.value as GuildRank)}
                          className="px-2 py-1 rounded bg-[#1e1711] border border-[#c89a4d]/35 text-[11px] text-[#f3e5c7]"
                        >
                          {ASSIGNABLE_RANKS.filter((r) => canManageTargetRank(myRank, r)).map((r) => (
                            <option key={r} value={r}>
                              {GUILD_RANK_LABELS[r]}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-[#231b14] text-[10px] text-[#ffd86b] font-semibold">
                          {GUILD_RANK_LABELS[m.rank]}
                        </span>
                      )}
                      {isMaster && !isSelf && (
                        <button
                          type="button"
                          onClick={() => handleTransferLeader(m.playerId, m.captainName)}
                          className="px-2 py-1 rounded bg-[#2a2013] border border-[#e2b45c]/45 text-[10px] text-[#ffd86b] cursor-pointer"
                        >
                          Make Master
                        </button>
                      )}
                      {canKickThis && (
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(m.playerId, m.captainName)}
                          className="px-2 py-1 rounded bg-[#3a1917] text-[10px] text-[#ffb5ad] cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-4">
            {canInvite && (
              <form
                onSubmit={handleInviteMember}
                className="p-4 rounded bg-[#1b1510] border border-[#c89a4d]/35 space-y-2.5"
              >
                <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[#e5bb68]">
                  Invite Captain
                </h4>
                <input
                  type="text"
                  value={inviteTarget}
                  onChange={(e) => setInviteTarget(e.target.value)}
                  placeholder="Captain ID or username"
                  className="w-full px-3 py-1.5 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8]"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-1.5 rounded bg-[#c98f2e] text-[#140e08] font-bold text-xs cursor-pointer"
                >
                  Send Guild Invite
                </button>
              </form>
            )}

            {canReviewApps && (
              <div className="p-4 rounded bg-[#1b1510] border border-[#c89a4d]/35 space-y-2.5">
                <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[#e5bb68]">
                  Pending Applications ({myGuild.pendingApplications.length})
                </h4>
                {myGuild.pendingApplications.length === 0 ? (
                  <p className="text-[11px] text-[#a99a82]">No pending applications.</p>
                ) : (
                  myGuild.pendingApplications.map((app) => (
                    <div key={app.applicationId} className="p-2.5 rounded bg-[#120e0a] border border-[#c89a4d]/25 space-y-1.5 text-xs">
                      <div className="font-bold text-[#fbf0d8]">
                        {app.captainName} <span className="text-[10px] text-[#a99a82]">Lv.{app.level}</span>
                      </div>
                      <p className="text-[11px] text-[#cbbca1]">{app.message}</p>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleReviewApp(app.applicationId, 'accept')}
                          className="px-2.5 py-1 rounded bg-[#244e39] text-[10px] font-bold text-[#e6fff3] cursor-pointer"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReviewApp(app.applicationId, 'reject')}
                          className="px-2.5 py-1 rounded bg-[#361b18] text-[10px] text-[#ffb5ad] cursor-pointer"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB 3: COOPERATIVE GUILD VOYAGES */}
      {subTab === 'voyages' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="p-4 rounded bg-[#1b1510] border border-[#c89a4d]/35 space-y-3">
            <h4 className="font-display text-sm font-bold text-[#e5bb68]">
              Active &amp; Completed Guild Voyages
            </h4>
            {myGuild.activeVoyages.length === 0 ? (
              <p className="text-xs text-[#a99a82]">
                No guild voyages active yet. Veterans and Officers can launch a mission from the Assembly board on the right.
              </p>
            ) : (
              myGuild.activeVoyages.map((v) => {
                const done = v.completedAt !== null;
                const pct = Math.min(100, Math.round((v.currentProgress / v.targetProgress) * 100));
                const contributed = Boolean(selfPlayerId && v.contributors[selfPlayerId]);
                const claimed = Boolean(selfPlayerId && v.claimedRewardPlayerIds.includes(selfPlayerId));
                return (
                  <div
                    key={v.voyageId}
                    data-testid={`guild-voyage-${v.voyageId}`}
                    className="p-3 rounded bg-[#120e0a] border border-[#c89a4d]/30 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="font-display text-xs font-bold text-[#fbf0d8]">{v.title}</div>
                        <div className="text-[10px] text-[#b4a58d]">
                          {v.difficulty} · +{v.guildXpReward} Guild XP · +{v.captainGoldReward}g share
                        </div>
                      </div>
                      <span className="font-mono-num text-xs font-bold text-[#ffd86b]">
                        {v.currentProgress}/{v.targetProgress}
                      </span>
                    </div>
                    <div className="h-1.5 rounded bg-[#0c1118] overflow-hidden">
                      <div className="h-full bg-[#3ea672]" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] text-[#a99a82]">
                        {Object.keys(v.contributors).length} contributing captain(s)
                      </span>
                      {!done ? (
                        <button
                          type="button"
                          data-testid={`contribute-voyage-${v.voyageId}`}
                          disabled={busy}
                          onClick={() => handleContributeVoyage(v.voyageId)}
                          className="px-3 py-1 rounded bg-[#182c3a] border border-[#5cb6ff]/45 text-[11px] font-semibold text-[#bce3ff] cursor-pointer disabled:opacity-45"
                        >
                          Log Progress (+1)
                        </button>
                      ) : contributed && !claimed ? (
                        <button
                          type="button"
                          data-testid={`claim-voyage-${v.voyageId}`}
                          disabled={busy}
                          onClick={() => handleClaimVoyage(v.voyageId)}
                          className="gold-cta px-3 py-1 rounded text-[11px] font-bold text-[#140d06] cursor-pointer"
                        >
                          Claim +{v.captainGoldReward}g
                        </button>
                      ) : (
                        <span className="text-[10px] font-bold text-[#7ef2b8]">
                          {claimed ? 'Reward Claimed' : 'Completed'}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="p-4 rounded bg-[#1b1510] border border-[#c89a4d]/35 space-y-2.5">
            <h4 className="font-display text-sm font-bold text-[#e5bb68]">
              Available Assembly Contracts
            </h4>
            <p className="text-[11px] text-[#a99a82]">
              Guild Level {myGuild.level} supports up to {currentLevelSpec.activeVoyageSlots} active voyage(s) simultaneously.
            </p>
            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {GUILD_VOYAGE_TEMPLATES.map((tpl) => (
                <div
                  key={tpl.type}
                  className="p-3 rounded bg-[#120e0a] border border-[#c89a4d]/25 flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#fbf0d8]">{tpl.title}</div>
                    <div className="text-[10px] text-[#d6cab2] mt-0.5">{tpl.summary}</div>
                    <div className="text-[10px] text-[#ffd86b] mt-1">
                      {tpl.difficulty} · Goal: {tpl.targetProgress} {tpl.unitLabel} · +{tpl.guildXpReward} Guild XP · +{tpl.captainGoldReward}g
                    </div>
                  </div>
                  {canManageVoyages && (
                    <button
                      type="button"
                      data-testid={`start-guild-voyage-${tpl.type}`}
                      disabled={busy}
                      onClick={() => handleStartVoyage(tpl.type)}
                      className="px-2.5 py-1 rounded bg-[#2c2113] hover:bg-[#3e2f1b] border border-[#e2b45c]/50 text-[11px] font-bold text-[#ffd86b] cursor-pointer shrink-0"
                    >
                      Launch
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 4: GUILD NOTICE BOARD & ACTIVITY FEED */}
      {subTab === 'notices' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-3">
            {canPostNotice && (
              <form
                onSubmit={handlePublishNotice}
                className="p-4 rounded bg-[#1b1510] border border-[#c89a4d]/40 space-y-2.5"
              >
                <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[#e5bb68]">
                  Pin Guild Notice
                </h4>
                <input
                  type="text"
                  data-testid="guild-notice-title"
                  required
                  minLength={3}
                  maxLength={64}
                  value={noticeTitle}
                  onChange={(e) => setNoticeTitle(e.target.value)}
                  placeholder="Announcement title..."
                  className="w-full px-3 py-1.5 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8]"
                />
                <textarea
                  rows={2}
                  data-testid="guild-notice-message"
                  required
                  minLength={5}
                  maxLength={320}
                  value={noticeMsg}
                  onChange={(e) => setNoticeMsg(e.target.value)}
                  placeholder="Rally time, voyage orders, or Assembly news..."
                  className="w-full px-3 py-1.5 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8]"
                />
                <button
                  type="submit"
                  data-testid="guild-notice-submit"
                  disabled={busy}
                  className="gold-cta px-4 py-1.5 rounded text-xs font-display font-bold text-[#140d06] cursor-pointer"
                >
                  Publish Notice
                </button>
              </form>
            )}

            <div className="p-4 rounded bg-[#1b1510] border border-[#c89a4d]/35 space-y-2.5">
              <h4 className="font-display text-sm font-bold text-[#f7e5be]">Guild Notice Board</h4>
              {myGuild.notices.length === 0 ? (
                <p className="text-xs text-[#a99a82]">No notices pinned yet.</p>
              ) : (
                myGuild.notices.map((n) => (
                  <div
                    key={n.noticeId}
                    className="p-3 rounded bg-[#120e0a] border border-[#c89a4d]/30 space-y-1"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-display text-xs font-bold text-[#ffd86b]">{n.title}</div>
                      {canDeleteNotice && (
                        <button
                          type="button"
                          onClick={() => handleDeleteNotice(n.noticeId)}
                          className="text-[10px] text-[#f59c90] hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-[#e8dcc4]">{n.message}</p>
                    <div className="text-[10px] text-[#9c8f78]">
                      Posted by {n.authorCaptainName} ({GUILD_RANK_LABELS[n.authorRank]}) ·{' '}
                      {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="p-4 rounded bg-[#1b1510] border border-[#c89a4d]/35 space-y-2.5">
            <h4 className="font-display text-sm font-bold text-[#f7e5be]">
              Guild Activity Feed
            </h4>
            <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-1">
              {myGuild.activityFeed.map((act) => (
                <div
                  key={act.activityId}
                  className="px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/20 text-xs"
                >
                  <div className="text-[#e8dcc4]">{act.summary}</div>
                  <div className="text-[10px] text-[#9c8f78] mt-0.5">
                    {new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
