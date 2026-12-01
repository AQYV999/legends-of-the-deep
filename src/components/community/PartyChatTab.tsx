import React, { useEffect, useState } from 'react';
import type {
  FriendSummary,
  GuildDetail,
  PartyInviteRecord,
  PartyRecord,
  SocialChatChannel,
  SocialChatMessage,
} from '../../shared/communityTypes';
import type { CommunityClient } from '../../game/communityClient';

const CHANNELS: Array<{ id: SocialChatChannel; label: string }> = [
  { id: 'global', label: 'Global' },
  { id: 'guild', label: 'Guild' },
  { id: 'party', label: 'Party' },
  { id: 'dm', label: 'Direct' },
  { id: 'proximity', label: 'Proximity' },
];

export const PartyChatTab: React.FC<{
  client: CommunityClient;
  selfPlayerId: string;
  party: PartyRecord | null;
  partyInvites: PartyInviteRecord[];
  friends: FriendSummary[];
  myGuild: GuildDetail | null;
  liveMessages: SocialChatMessage[];
  initialChannel?: SocialChatChannel;
  initialDmPeerId?: string | null;
  onRefreshParty: () => void;
  onJoinPartyOcean?: (sessionId: string, inviteCode?: string) => void;
  onNotice: (tone: 'success' | 'error' | 'info', text: string) => void;
}> = ({
  client,
  selfPlayerId,
  party,
  partyInvites,
  friends,
  myGuild,
  liveMessages,
  initialChannel = 'global',
  initialDmPeerId = null,
  onRefreshParty,
  onJoinPartyOcean,
  onNotice,
}) => {
  const [partyNameInput, setPartyNameInput] = useState('');
  const [inviteInput, setInviteInput] = useState('');
  const [channel, setChannel] = useState<SocialChatChannel>(initialChannel);
  const [dmPeerId, setDmPeerId] = useState<string>(initialDmPeerId ?? friends[0]?.playerId ?? '');
  const [history, setHistory] = useState<SocialChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (initialDmPeerId) {
      setDmPeerId(initialDmPeerId);
      setChannel('dm');
    }
  }, [initialDmPeerId]);

  const loadHistory = async (ch = channel, peer = dmPeerId) => {
    if (ch === 'guild' && !myGuild) {
      setHistory([]);
      return;
    }
    if (ch === 'party' && !party) {
      setHistory([]);
      return;
    }
    if (ch === 'dm' && !peer) {
      setHistory([]);
      return;
    }
    if (ch === 'proximity') {
      setHistory([]);
      return;
    }
    const res = await client.getChatHistory(ch, {
      guildId: myGuild?.guildId,
      partyId: party?.partyId,
      peerId: peer,
    });
    if (res.ok) setHistory(res.data);
  };

  useEffect(() => {
    loadHistory(channel, dmPeerId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channel, dmPeerId, myGuild?.guildId, party?.partyId]);

  // Merge history + live WebSocket messages for the active channel deduplicated by id
  const mergedMessages = React.useMemo(() => {
    const map = new Map<string, SocialChatMessage>();
    for (const m of history) map.set(m.id, m);
    for (const m of liveMessages) {
      if (m.channel !== channel) continue;
      if (channel === 'guild' && m.guildId !== myGuild?.guildId) continue;
      if (channel === 'party' && m.partyId !== party?.partyId) continue;
      if (channel === 'dm') {
        if (!dmPeerId || !m.dmPeerIds?.includes(dmPeerId)) continue;
      }
      map.set(m.id, m);
    }
    return Array.from(map.values()).sort((a, b) => a.timestamp - b.timestamp);
  }, [history, liveMessages, channel, myGuild?.guildId, party?.partyId, dmPeerId]);

  const handleCreateParty = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await client.createParty(partyNameInput || undefined);
    setBusy(false);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    setPartyNameInput('');
    onNotice('success', `Formed party "${res.data.name}".`);
    onRefreshParty();
  };

  const handleInviteParty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteInput.trim()) return;
    setBusy(true);
    const res = await client.inviteToParty(inviteInput.trim());
    setBusy(false);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    setInviteInput('');
    onNotice('success', 'Party invitation sent!');
  };

  const handleRespondPartyInvite = async (inviteId: string, action: 'accept' | 'decline') => {
    const res = await client.respondPartyInvite(inviteId, action);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    onNotice(action === 'accept' ? 'success' : 'info', action === 'accept' ? 'Joined party!' : 'Declined party invite.');
    onRefreshParty();
  };

  const handleLaunchPartyOcean = async () => {
    setBusy(true);
    const res = await client.launchPartyOceanSession();
    setBusy(false);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    onNotice('success', `Cooperative ocean ready! Code: ${res.data.session.inviteCode ?? 'OPEN'}`);
    onRefreshParty();
    if (onJoinPartyOcean) {
      onJoinPartyOcean(res.data.session.sessionId, res.data.session.inviteCode);
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    setBusy(true);
    const res = await client.sendChat(channel, chatInput.trim(), channel === 'dm' ? dmPeerId : undefined);
    setBusy(false);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    setChatInput('');
    setHistory((prev) => (prev.some((m) => m.id === res.data.id) ? prev : [...prev, res.data]));
  };

  const handleMuteSender = async (senderId: string, senderName: string) => {
    const res = await client.setMutePlayer(senderId, true);
    if (res.ok) {
      setHistory((prev) => prev.filter((m) => m.senderId !== senderId));
      onNotice('info', `Muted ${senderName}. Manage muted captains in Safety & Privacy.`);
    }
  };

  const handleReportMessage = async (m: SocialChatMessage) => {
    const res = await client.submitAbuseReport('message', m.id, `Reported chat message from ${m.senderName}`, m.text);
    if (res.ok) {
      onNotice('info', `${res.data.message}`);
    } else {
      onNotice('error', res.error);
    }
  };

  const isPartyLeader = party?.leaderPlayerId === selfPlayerId;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
      {/* LEFT (2 cols): Party & Cooperative Voyage Session */}
      <div className="lg:col-span-2 space-y-3">
        {partyInvites.length > 0 && (
          <div className="p-3 rounded bg-[#1b241d] border border-[#5eead4]/45 space-y-2">
            <div className="text-xs font-bold text-[#7ef2b8]">
              Party Invitations ({partyInvites.length})
            </div>
            {partyInvites.map((inv) => (
              <div key={inv.inviteId} className="p-2 rounded bg-[#120e0a] text-xs space-y-1.5">
                <div>
                  <strong className="text-[#fbf0d8]">{inv.partyName}</strong> from {inv.fromCaptainName}
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleRespondPartyInvite(inv.inviteId, 'accept')}
                    className="px-2.5 py-1 rounded bg-[#244e39] text-[#e6fff3] text-[11px] font-bold cursor-pointer"
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRespondPartyInvite(inv.inviteId, 'decline')}
                    className="px-2.5 py-1 rounded bg-[#361b18] text-[#ffb5ad] text-[11px] cursor-pointer"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="p-4 rounded bg-[#1b1510] border border-[#c89a4d]/40 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[#f7e5be]">
              Captain Party (Up to 4)
            </h3>
            {party && (
              <button
                type="button"
                onClick={async () => {
                  await client.leaveParty();
                  onRefreshParty();
                }}
                className="px-2.5 py-1 rounded bg-[#361b18] text-[10px] text-[#ffb5ad] cursor-pointer"
              >
                Leave Party
              </button>
            )}
          </div>

          {!party ? (
            <form onSubmit={handleCreateParty} className="space-y-2.5">
              <p className="text-xs text-[#b4a58d]">
                Form a small party with friends and launch directly into a shared cooperative ocean session.
              </p>
              <input
                type="text"
                maxLength={32}
                value={partyNameInput}
                onChange={(e) => setPartyNameInput(e.target.value)}
                placeholder="Party name (optional)"
                className="w-full px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8]"
              />
              <button
                type="submit"
                data-testid="create-party-btn"
                disabled={busy}
                className="w-full gold-cta py-2 rounded text-xs font-display font-bold text-[#140d06] cursor-pointer"
              >
                Create Party
              </button>
            </form>
          ) : (
            <div className="space-y-3">
              <div className="text-xs text-[#e5d5bc]">
                <strong className="text-[#ffd86b]">{party.name}</strong> ({party.members.length}/{party.maxMembers})
              </div>

              <div className="space-y-1.5">
                {party.members.map((m) => (
                  <div
                    key={m.playerId}
                    className="px-2.5 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/25 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[#fbf0d8] truncate">
                        {m.captainName}{' '}
                        {m.role === 'leader' && <span className="text-[10px] text-[#ffd86b]">(Leader)</span>}
                      </div>
                      <div className="text-[10px] text-[#9c8f78] capitalize">
                        Lv.{m.level} · {m.presence.replace('_', ' ')}
                      </div>
                    </div>
                    {isPartyLeader && m.playerId !== selfPlayerId && (
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={async () => {
                            await client.transferPartyLeader(m.playerId);
                            onRefreshParty();
                          }}
                          className="px-2 py-0.5 rounded bg-[#2a2013] text-[10px] text-[#ffd86b] cursor-pointer"
                        >
                          Promote
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await client.kickPartyMember(m.playerId);
                            onRefreshParty();
                          }}
                          className="px-2 py-0.5 rounded bg-[#3a1917] text-[10px] text-[#ffb5ad] cursor-pointer"
                        >
                          Kick
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {isPartyLeader && (
                <form onSubmit={handleInviteParty} className="flex gap-1.5">
                  <input
                    type="text"
                    value={inviteInput}
                    onChange={(e) => setInviteInput(e.target.value)}
                    placeholder="Captain ID or username"
                    className="flex-1 px-2.5 py-1.5 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8]"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded bg-[#244e39] text-[11px] font-bold text-[#e6fff3] cursor-pointer"
                  >
                    Invite
                  </button>
                </form>
              )}

              <div className="pt-2 border-t border-[#c89a4d]/25 space-y-2">
                {party.sessionId ? (
                  <div className="p-2.5 rounded bg-[#122624] border border-[#5eead4]/45 space-y-1.5 text-xs">
                    <div className="font-semibold text-[#7ef2b8]">
                      Cooperative Session Active
                      {party.sessionInviteCode && (
                        <span className="ml-2 font-mono-num text-[#ffd86b]">
                          Code: {party.sessionInviteCode}
                        </span>
                      )}
                    </div>
                    {onJoinPartyOcean && (
                      <button
                        type="button"
                        onClick={() =>
                          onJoinPartyOcean(party.sessionId!, party.sessionInviteCode ?? undefined)
                        }
                        className="w-full gold-cta py-1.5 rounded text-xs font-display font-bold text-[#140d06] cursor-pointer"
                      >
                        Join Cooperative Ocean
                      </button>
                    )}
                  </div>
                ) : (
                  isPartyLeader && (
                    <button
                      type="button"
                      data-testid="launch-party-session-btn"
                      disabled={busy}
                      onClick={handleLaunchPartyOcean}
                      className="w-full py-2 rounded bg-[#1d4635] hover:bg-[#255943] border border-[#5eead4]/45 text-xs font-bold text-[#e6fff3] cursor-pointer"
                    >
                      Launch Cooperative Shared Ocean
                    </button>
                  )
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT (3 cols): Multi-Channel Live Social Chat */}
      <div className="lg:col-span-3 p-4 rounded bg-[#1b1510] border border-[#c89a4d]/40 flex flex-col h-[430px]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div className="flex flex-wrap gap-1" role="tablist">
            {CHANNELS.map((ch) => (
              <button
                key={ch.id}
                type="button"
                role="tab"
                aria-selected={channel === ch.id}
                data-testid={`chat-channel-${ch.id}`}
                onClick={() => setChannel(ch.id)}
                className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                  channel === ch.id
                    ? 'bg-[#c98f2e] text-[#140e08]'
                    : 'bg-[#120e0a] text-[#d6c8af] border border-[#c89a4d]/25 hover:bg-[#221912]'
                }`}
              >
                {ch.label}
              </button>
            ))}
          </div>

          {channel === 'dm' && (
            <select
              aria-label="Direct Message Recipient"
              value={dmPeerId}
              onChange={(e) => setDmPeerId(e.target.value)}
              className="px-2.5 py-1 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8]"
            >
              <option value="">Select a friend...</option>
              {friends.map((f) => (
                <option key={f.playerId} value={f.playerId}>
                  {f.captainName} (@{f.username})
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-3 rounded bg-[#120e0a] border border-[#c89a4d]/25 space-y-2 mb-3">
          {channel === 'guild' && !myGuild ? (
            <div className="text-xs text-[#a99a82] text-center py-8">
              Join or charter a Pirate Guild to access private Guild Chat.
            </div>
          ) : channel === 'party' && !party ? (
            <div className="text-xs text-[#a99a82] text-center py-8">
              Create or join a Party to talk with your squad.
            </div>
          ) : channel === 'dm' && !dmPeerId ? (
            <div className="text-xs text-[#a99a82] text-center py-8">
              Select a friend above to start a private conversation.
            </div>
          ) : mergedMessages.length === 0 ? (
            <div className="text-xs text-[#a99a82] text-center py-8">
              No messages in #{channel} yet. Real captain messages appear here live via WebSocket.
            </div>
          ) : (
            mergedMessages.map((m) => (
              <div
                key={m.id}
                className="text-xs leading-relaxed flex items-start justify-between gap-2 group"
              >
                <div className="min-w-0">
                  <span className="font-mono-num text-[10px] text-[#8d806c] mr-1.5">
                    {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  {m.senderGuildTag && (
                    <span className="font-mono-num text-[10px] text-[#ffd86b] mr-1">
                      [{m.senderGuildTag}]
                    </span>
                  )}
                  <span className="font-bold text-[#f7e5be] mr-1.5">{m.senderName}:</span>
                  <span className="text-[#e8dcc4] break-words">{m.text}</span>
                </div>
                {m.senderId !== selfPlayerId && (
                  <div className="flex items-center gap-1 opacity-75 hover:opacity-100 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleMuteSender(m.senderId, m.senderName)}
                      className="px-1.5 py-0.5 rounded bg-[#231b14] text-[10px] text-[#cbbca1] cursor-pointer"
                    >
                      Mute
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReportMessage(m)}
                      className="px-1.5 py-0.5 rounded bg-[#361b18] text-[10px] text-[#ffb5ad] cursor-pointer"
                    >
                      Report
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleSendChat} className="flex gap-2">
          <input
            type="text"
            data-testid="community-chat-input"
            maxLength={240}
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder={`Message #${channel} (rate-limited, text only)...`}
            className="flex-1 px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8]"
          />
          <button
            type="submit"
            data-testid="community-chat-send"
            disabled={busy || !chatInput.trim()}
            className="gold-cta px-4 py-2 rounded text-xs font-display font-bold text-[#140d06] cursor-pointer disabled:opacity-45"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
};
