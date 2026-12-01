import React, { useState } from 'react';
import {
  CAPTAIN_EMBLEMS,
  GUILD_RANK_LABELS,
  type CaptainProfileView,
  type FriendRequestRecord,
  type FriendSummary,
  type PlayerSearchResult,
  type PresenceStatus,
} from '../../shared/communityTypes';
import type { CommunityClient } from '../../game/communityClient';

function presenceBadge(status: PresenceStatus): { label: string; cls: string } {
  switch (status) {
    case 'in_crew':
      return { label: 'In Crew', cls: 'bg-[#12332c] text-[#5eead4] border-[#38bdf8]/40' };
    case 'in_session':
      return { label: 'In Session', cls: 'bg-[#162d3f] text-[#8adbf9] border-[#38bdf8]/40' };
    case 'online':
      return { label: 'Online', cls: 'bg-[#143322] text-[#7ef2b8] border-[#3ea672]/50' };
    default:
      return { label: 'Offline', cls: 'bg-[#1e1915] text-[#9e917d] border-[#c89a4d]/20' };
  }
}

export const FriendsSocialTab: React.FC<{
  client: CommunityClient;
  isGuest: boolean;
  friends: FriendSummary[];
  incomingRequests: FriendRequestRecord[];
  outgoingRequests: FriendRequestRecord[];
  canInviteToGuild: boolean;
  myGuildId: string | null;
  hasParty: boolean;
  onRefresh: () => void;
  onOpenDm: (friendId: string) => void;
  onNotice: (tone: 'success' | 'error' | 'info', text: string) => void;
}> = ({
  client,
  isGuest,
  friends,
  incomingRequests,
  outgoingRequests,
  canInviteToGuild,
  myGuildId,
  hasParty,
  onRefresh,
  onOpenDm,
  onNotice,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<PlayerSearchResult[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [inspectedProfile, setInspectedProfile] = useState<CaptainProfileView | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    const res = await client.searchPlayers(searchQuery.trim());
    setSearching(false);
    setHasSearched(true);
    if (!res.ok) {
      onNotice('error', res.error);
      setResults([]);
      return;
    }
    setResults(res.data);
  };

  const handleSendRequest = async (targetId: string) => {
    const res = await client.sendFriendRequest(targetId);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    onNotice('success', `Friend request sent to ${res.data.toCaptainName}.`);
    onRefresh();
    if (searchQuery.trim()) {
      const refreshed = await client.searchPlayers(searchQuery.trim());
      if (refreshed.ok) setResults(refreshed.data);
    }
  };

  const handleRespond = async (requestId: string, action: 'accept' | 'reject' | 'cancel') => {
    const res = await client.respondFriendRequest(requestId, action);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    onNotice(
      action === 'accept' ? 'success' : 'info',
      action === 'accept'
        ? 'Friend request accepted!'
        : action === 'reject'
          ? 'Friend request declined.'
          : 'Friend request cancelled.',
    );
    onRefresh();
  };

  const handleRemoveFriend = async (playerId: string, name: string) => {
    const res = await client.removeFriend(playerId);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    onNotice('info', `Removed ${name} from your friends list.`);
    onRefresh();
  };

  const handleBlock = async (playerId: string, name: string) => {
    const res = await client.blockPlayer(playerId);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    onNotice('info', `Blocked ${name}. They can no longer send requests, invites, or direct messages.`);
    onRefresh();
  };

  const handleInspectProfile = async (playerId: string) => {
    const res = await client.getPlayerProfile(playerId);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    setInspectedProfile(res.data);
  };

  const handleInviteParty = async (playerId: string, name: string) => {
    const res = await client.inviteToParty(playerId);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    onNotice('success', `Invited ${name} to your party.`);
  };

  const handleInviteGuild = async (playerId: string, name: string) => {
    if (!myGuildId) return;
    const res = await client.inviteToGuild(myGuildId, playerId);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    onNotice('success', `Sent guild invitation to ${name}.`);
  };

  return (
    <div className="space-y-5">
      {isGuest && (
        <div className="p-3 rounded bg-[#2c2212] border border-[#e2b254]/55 text-xs text-[#f8e1a6]">
          Guest sessions are temporary. Register a persistent Captain account in Shared Ocean to keep a permanent Friends List.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* LEFT: Search Captains & Pending Requests */}
        <div className="space-y-4">
          <form onSubmit={handleSearch} className="p-4 rounded bg-[#1b1510] border border-[#c89a4d]/40 space-y-2.5">
            <h3 className="font-display text-sm font-bold text-[#f7e5be]">
              Find Registered Captains
            </h3>
            <p className="text-[11px] text-[#b4a58d]">
              Search by unique Captain ID (e.g. ply_...), username, or display name.
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                data-testid="friends-search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Captain ID or username..."
                className="flex-1 px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8]"
              />
              <button
                type="submit"
                data-testid="friends-search-btn"
                disabled={searching}
                className="gold-cta px-4 py-2 rounded text-xs font-display font-bold text-[#140d06] cursor-pointer disabled:opacity-50"
              >
                {searching ? 'Searching...' : 'Search'}
              </button>
            </div>

            {hasSearched && (
              <div className="space-y-2 pt-2">
                {results.length === 0 ? (
                  <div className="text-xs text-[#a99a82] text-center py-3 bg-[#120e0a] rounded">
                    No registered captains found matching &ldquo;{searchQuery}&rdquo;.
                  </div>
                ) : (
                  results.map((p) => {
                    const badge = presenceBadge(p.presence);
                    return (
                      <div
                        key={p.playerId}
                        className="p-2.5 rounded bg-[#120e0a] border border-[#c89a4d]/25 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-[#fbf0d8] truncate">{p.captainName}</span>
                            {p.guildTag && (
                              <span className="text-[10px] font-mono-num text-[#ffd86b]">[{p.guildTag}]</span>
                            )}
                            <span className={`text-[10px] px-1.5 py-0.5 rounded border ${badge.cls}`}>
                              {badge.label}
                            </span>
                          </div>
                          <div className="text-[10px] text-[#a99a82]">
                            @{p.username} · Lv.{p.level} · {p.playerId}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleInspectProfile(p.playerId)}
                            className="px-2 py-1 rounded bg-[#231b14] border border-[#c89a4d]/35 text-[10px] text-[#f3e5c7] cursor-pointer"
                          >
                            Dossier
                          </button>
                          {p.isFriend ? (
                            <span className="text-[10px] text-[#7ef2b8] font-semibold px-1.5">Friend</span>
                          ) : p.hasPendingRequest ? (
                            <span className="text-[10px] text-[#ffd86b] font-semibold px-1.5">Pending</span>
                          ) : (
                            <button
                              type="button"
                              data-testid={`send-friend-req-${p.playerId}`}
                              disabled={isGuest}
                              onClick={() => handleSendRequest(p.playerId)}
                              className="px-2.5 py-1 rounded bg-[#244e39] hover:bg-[#2f664b] text-[10px] font-bold text-[#e6fff3] cursor-pointer disabled:opacity-40"
                            >
                              Add Friend
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </form>

          {/* Pending Requests */}
          <div className="p-4 rounded bg-[#1b1510] border border-[#c89a4d]/35 space-y-3">
            <h3 className="font-display text-sm font-bold text-[#e5bb68]">
              Pending Friend Requests ({incomingRequests.length + outgoingRequests.length})
            </h3>
            {incomingRequests.length === 0 && outgoingRequests.length === 0 ? (
              <p className="text-xs text-[#a99a82]">No pending friend requests right now.</p>
            ) : (
              <div className="space-y-2">
                {incomingRequests.map((req) => (
                  <div
                    key={req.requestId}
                    data-testid={`incoming-friend-req-${req.requestId}`}
                    className="p-2.5 rounded bg-[#120e0a] border border-[#5eead4]/40 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#fbf0d8] truncate">
                        {req.fromCaptainName}{' '}
                        <span className="text-[10px] font-normal text-[#b4a58d]">(@{req.fromUsername})</span>
                      </div>
                      <div className="text-[10px] text-[#7ef2b8]">Incoming friend request</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        data-testid={`accept-friend-req-${req.requestId}`}
                        onClick={() => handleRespond(req.requestId, 'accept')}
                        className="px-2.5 py-1 rounded bg-[#244e39] hover:bg-[#2f664b] text-[11px] font-bold text-[#e6fff3] cursor-pointer"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRespond(req.requestId, 'reject')}
                        className="px-2.5 py-1 rounded bg-[#361b18] text-[11px] text-[#ffb5ad] cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
                {outgoingRequests.map((req) => (
                  <div
                    key={req.requestId}
                    className="p-2.5 rounded bg-[#120e0a] border border-[#c89a4d]/25 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#f3e5c7] truncate">
                        {req.toCaptainName} <span className="text-[10px] text-[#a99a82]">(@{req.toUsername})</span>
                      </div>
                      <div className="text-[10px] text-[#ffd86b]">Awaiting reply</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRespond(req.requestId, 'cancel')}
                      className="px-2.5 py-1 rounded bg-[#231b14] border border-[#c89a4d]/30 text-[10px] text-[#d6cab2] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: Friends List + Optional Inspected Captain Dossier */}
        <div className="space-y-4">
          <div className="p-4 rounded bg-[#1b1510] border border-[#c89a4d]/40 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-[#f7e5be]">
                Friends Roster ({friends.length})
              </h3>
              <button
                type="button"
                onClick={onRefresh}
                className="px-2.5 py-1 rounded bg-[#231b14] border border-[#c89a4d]/30 text-[11px] text-[#e5d5bc] cursor-pointer"
              >
                Refresh
              </button>
            </div>

            {friends.length === 0 ? (
              <div className="p-5 rounded bg-[#120e0a] border border-[#c89a4d]/20 text-center text-xs text-[#a99a82]">
                No accepted friends yet. Search by Captain ID or username on the left to connect with real players.
              </div>
            ) : (
              <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                {friends.map((fr) => {
                  const badge = presenceBadge(fr.presence);
                  const emblem = CAPTAIN_EMBLEMS.find((e) => e.id === fr.emblemId)?.symbol ?? '✦';
                  return (
                    <div
                      key={fr.playerId}
                      data-testid={`friend-row-${fr.playerId}`}
                      className="p-3 rounded bg-[#120e0a] border border-[#c89a4d]/30 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[#ffd86b]">{emblem}</span>
                            <span className="text-xs font-bold text-[#fbf0d8] truncate">{fr.captainName}</span>
                            {fr.guildTag && (
                              <span className="text-[10px] font-mono-num text-[#ffd86b]">[{fr.guildTag}]</span>
                            )}
                          </div>
                          <div className="text-[10px] text-[#a99a82]">
                            @{fr.username} · Lv.{fr.level} · {fr.captainTitle}
                          </div>
                        </div>
                        <span className={`text-[10px] px-2 py-0.5 rounded border shrink-0 ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenDm(fr.playerId)}
                          className="px-2.5 py-1 rounded bg-[#182c3a] border border-[#5cb6ff]/40 text-[10px] font-semibold text-[#bce3ff] cursor-pointer"
                        >
                          Message
                        </button>
                        <button
                          type="button"
                          onClick={() => handleInspectProfile(fr.playerId)}
                          className="px-2.5 py-1 rounded bg-[#231b14] border border-[#c89a4d]/35 text-[10px] text-[#f3e5c7] cursor-pointer"
                        >
                          Profile
                        </button>
                        {hasParty && (
                          <button
                            type="button"
                            onClick={() => handleInviteParty(fr.playerId, fr.captainName)}
                            className="px-2.5 py-1 rounded bg-[#1d3126] border border-[#5eead4]/40 text-[10px] text-[#a5f5d4] cursor-pointer"
                          >
                            Party Invite
                          </button>
                        )}
                        {canInviteToGuild && myGuildId && !fr.guildName && (
                          <button
                            type="button"
                            onClick={() => handleInviteGuild(fr.playerId, fr.captainName)}
                            className="px-2.5 py-1 rounded bg-[#2c2113] border border-[#e2b45c]/45 text-[10px] text-[#ffd86b] cursor-pointer"
                          >
                            Guild Invite
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveFriend(fr.playerId, fr.captainName)}
                          className="px-2 py-1 rounded bg-[#2c1b18] text-[10px] text-[#f5b4ab] cursor-pointer ml-auto"
                        >
                          Remove
                        </button>
                        <button
                          type="button"
                          onClick={() => handleBlock(fr.playerId, fr.captainName)}
                          className="px-2 py-1 rounded bg-[#3a1614] text-[10px] text-[#ff9b8f] cursor-pointer"
                        >
                          Block
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {inspectedProfile && (
            <div className="p-4 rounded bg-[#17120d] border border-[#e2b45c]/55 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-[#e2b45c]">
                    Captain Dossier ({inspectedProfile.visibilityScope.replace('_', ' ')})
                  </div>
                  <div className="font-display text-sm font-bold text-[#fbf0d8]">
                    {inspectedProfile.captainName}{' '}
                    {inspectedProfile.guildTag && (
                      <span className="font-mono-num text-xs text-[#ffd86b]">[{inspectedProfile.guildTag}]</span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#b4a58d]">
                    Lv.{inspectedProfile.level} · {inspectedProfile.captainTitle}
                    {inspectedProfile.guildName &&
                      ` · ${inspectedProfile.guildName} (${
                        inspectedProfile.guildRank ? GUILD_RANK_LABELS[inspectedProfile.guildRank] : 'Member'
                      })`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectedProfile(null)}
                  className="px-2 py-0.5 rounded bg-[#231b14] text-[11px] text-[#d6cab2] cursor-pointer"
                >
                  Close
                </button>
              </div>
              {inspectedProfile.stats ? (
                <div className="grid grid-cols-3 gap-2 text-center text-[11px] pt-1">
                  <div className="p-1.5 rounded bg-[#120e0a]">
                    <div className="text-[#9c8f78]">Voyages</div>
                    <div className="font-mono-num font-bold text-[#f7e5be]">
                      {inspectedProfile.stats.voyagesCompleted}
                    </div>
                  </div>
                  <div className="p-1.5 rounded bg-[#120e0a]">
                    <div className="text-[#9c8f78]">Naval Wins</div>
                    <div className="font-mono-num font-bold text-[#f7e5be]">
                      {inspectedProfile.stats.navalBattlesWon}
                    </div>
                  </div>
                  <div className="p-1.5 rounded bg-[#120e0a]">
                    <div className="text-[#9c8f78]">Treasures</div>
                    <div className="font-mono-num font-bold text-[#ffd86b]">
                      {inspectedProfile.stats.treasureRecovered}
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-[11px] text-[#a99a82] italic">
                  This captain has restricted detailed maritime stats via their privacy settings.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
