import React, { useCallback, useEffect, useState } from 'react';
import {
  hasGuildPermission,
  type CaptainProfileView,
  type CommunityEventView,
  type FriendRequestRecord,
  type FriendSummary,
  type GuildApplicationRecord,
  type GuildDetail,
  type GuildInviteRecord,
  type PartyInviteRecord,
  type PartyRecord,
  type SocialChatChannel,
  type SocialChatMessage,
  type SocialSafetyState,
} from '../../shared/communityTypes';
import type { CommunityClient } from '../../game/communityClient';
import type { MultiplayerClient, MultiplayerClientSnapshot } from '../../game/multiplayerClient';
import { CaptainProfileTab } from './CaptainProfileTab';
import { CompetitionsEventsTab } from './CompetitionsEventsTab';
import { FriendsSocialTab } from './FriendsSocialTab';
import { GuildDashboardTab } from './GuildDashboardTab';
import { LaunchNewsTab } from './LaunchNewsTab';
import { PartyChatTab } from './PartyChatTab';
import { ReleaseOpsTab } from './ReleaseOpsTab';
import { SafetyPrivacyTab } from './SafetyPrivacyTab';
import { SupportRulesTab } from './SupportRulesTab';

export type CommunityHubTab =
  | 'launch_news'
  | 'support_rules'
  | 'profile'
  | 'friends'
  | 'guilds'
  | 'party_chat'
  | 'competitions'
  | 'safety'
  | 'release_ops';

interface CommunityHubModalProps {
  mpClient: MultiplayerClient;
  mpState: MultiplayerClientSnapshot;
  communityClient: CommunityClient;
  initialTab?: CommunityHubTab;
  initialFocusSection?: 'announcements' | 'known_issues' | 'activities';
  onJoinPartyOcean?: (sessionId: string, inviteCode?: string) => void;
  onOpenUpdateNotes?: () => void;
  onOpenHandbook?: () => void;
  onOpenFeedback?: (tab?: 'feedback' | 'bug') => void;
  onClose: () => void;
}

export const CommunityHubModal: React.FC<CommunityHubModalProps> = ({
  mpClient,
  mpState,
  communityClient,
  initialTab,
  initialFocusSection,
  onJoinPartyOcean,
  onOpenUpdateNotes,
  onOpenHandbook,
  onOpenFeedback,
  onClose,
}) => {
  const signedIn = Boolean(mpState.profile);
  const selfPlayerId = mpState.profile?.playerId ?? null;
  const isGuest = Boolean(mpState.profile?.isGuest);

  const [tab, setTab] = useState<CommunityHubTab>(
    initialTab ?? (signedIn ? 'profile' : 'launch_news'),
  );
  const [notice, setNotice] = useState<{ tone: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  // Inline Auth Form State (when signed out)
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'guest'>('register');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [captainName, setCaptainName] = useState('');
  const [playtestInviteCode, setPlaytestInviteCode] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Community Domain State
  const [profile, setProfile] = useState<CaptainProfileView | null>(null);
  const [friends, setFriends] = useState<FriendSummary[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<FriendRequestRecord[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<FriendRequestRecord[]>([]);
  const [myGuild, setMyGuild] = useState<GuildDetail | null>(null);
  const [guildInvites, setGuildInvites] = useState<GuildInviteRecord[]>([]);
  const [myApplications, setMyApplications] = useState<GuildApplicationRecord[]>([]);
  const [party, setParty] = useState<PartyRecord | null>(null);
  const [partyInvites, setPartyInvites] = useState<PartyInviteRecord[]>([]);
  const [events, setEvents] = useState<CommunityEventView[]>([]);
  const [safety, setSafety] = useState<SocialSafetyState | null>(null);
  const [liveMessages, setLiveMessages] = useState<SocialChatMessage[]>([]);
  const [chatInitialChannel, setChatInitialChannel] = useState<SocialChatChannel>('global');
  const [chatInitialDmPeerId, setChatInitialDmPeerId] = useState<string | null>(null);
  const [socialConnected, setSocialConnected] = useState<boolean>(() => communityClient.isSocketConnected());

  const showNotice = useCallback((tone: 'success' | 'error' | 'info', text: string) => {
    setNotice({ tone, text });
  }, []);

  const refreshSignedInData = useCallback(async () => {
    if (!mpClient.getAuthToken()) return;
    setLoading(true);
    const [profRes, frRes, guildRes, partyRes, evRes, safetyRes] = await Promise.all([
      communityClient.getMyProfile(),
      communityClient.getFriends(),
      communityClient.getMyGuild(),
      communityClient.getParty(),
      communityClient.getCommunityEvents(),
      communityClient.getSafetyState(),
    ]);
    setLoading(false);

    if (profRes.ok) setProfile(profRes.data);
    if (frRes.ok) {
      setFriends(frRes.data.friends);
      setIncomingRequests(frRes.data.incomingRequests);
      setOutgoingRequests(frRes.data.outgoingRequests);
    }
    if (guildRes.ok) {
      setMyGuild(guildRes.data.guild);
      setGuildInvites(guildRes.data.invites);
      setMyApplications(guildRes.data.myApplications);
    }
    if (partyRes.ok) {
      setParty(partyRes.data.party);
      setPartyInvites(partyRes.data.invites);
    }
    if (evRes.ok) setEvents(evRes.data.events);
    if (safetyRes.ok) setSafety(safetyRes.data);
  }, [communityClient, mpClient]);

  const refreshFriends = useCallback(async () => {
    const res = await communityClient.getFriends();
    if (res.ok) {
      setFriends(res.data.friends);
      setIncomingRequests(res.data.incomingRequests);
      setOutgoingRequests(res.data.outgoingRequests);
    }
  }, [communityClient]);

  const refreshParty = useCallback(async () => {
    const res = await communityClient.getParty();
    if (res.ok) {
      setParty(res.data.party);
      setPartyInvites(res.data.invites);
    }
  }, [communityClient]);

  const refreshSafety = useCallback(async () => {
    const [safetyRes, profRes] = await Promise.all([
      communityClient.getSafetyState(),
      communityClient.getMyProfile(),
    ]);
    if (safetyRes.ok) setSafety(safetyRes.data);
    if (profRes.ok) setProfile(profRes.data);
  }, [communityClient]);

  // Connect live social socket and fetch full community state whenever signed in
  useEffect(() => {
    if (!signedIn) {
      setProfile(null);
      setFriends([]);
      setIncomingRequests([]);
      setOutgoingRequests([]);
      setMyGuild(null);
      setGuildInvites([]);
      setMyApplications([]);
      setParty(null);
      setPartyInvites([]);
      setEvents([]);
      setSafety(null);
      setLiveMessages([]);
      setSocialConnected(false);
      return;
    }
    communityClient.connectSocialSocket();
    void refreshSignedInData();
  }, [signedIn, selfPlayerId, communityClient, refreshSignedInData]);

  // Subscribe to real-time WebSocket social pushes
  useEffect(() => {
    const unsub = communityClient.subscribeRealtime((ev) => {
      if (ev.type === 'ready') {
        setSocialConnected(true);
      } else if (ev.type === 'chat' && ev.message) {
        const msg = ev.message;
        setLiveMessages((prev) => {
          if (prev.some((m) => m.id === msg.id)) return prev;
          return [...prev.slice(-79), msg];
        });
      } else if (ev.type === 'notification' && ev.notification) {
        showNotice('info', `${ev.notification.title}: ${ev.notification.detail}`);
        if (ev.notification.kind === 'friend_request' || ev.notification.kind === 'friend_accepted') {
          void refreshFriends();
        } else if (ev.notification.kind === 'party_invite' || ev.notification.kind === 'party_update') {
          void refreshParty();
        } else if (ev.notification.kind === 'guild_update') {
          void refreshSignedInData();
        }
      } else if (ev.type === 'error' && ev.error) {
        showNotice('error', ev.error);
      }
    });
    return unsub;
  }, [communityClient, refreshFriends, refreshParty, refreshSignedInData, showNotice]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setNotice(null);
    let res;
    if (authMode === 'register') {
      res = await mpClient.register(
        username.trim(),
        password,
        captainName.trim() || undefined,
        playtestInviteCode.trim() || undefined,
      );
    } else if (authMode === 'login') {
      res = await mpClient.login(username.trim(), password);
    } else {
      res = await mpClient.loginGuest(
        captainName.trim() || undefined,
        playtestInviteCode.trim() || undefined,
      );
    }
    setAuthBusy(false);
    if (!res.ok) {
      showNotice('error', res.error);
      return;
    }
    setPassword('');
    setTab('profile');
    showNotice('success', `Welcome aboard, ${res.profile.captainName}.`);
  };

  const handleSignOut = async () => {
    communityClient.disconnectSocialSocket();
    await mpClient.logout();
    setTab('launch_news');
    showNotice('info', 'Signed out of your Captain account.');
  };

  const handleOpenDm = (friendId: string) => {
    setChatInitialChannel('dm');
    setChatInitialDmPeerId(friendId);
    setTab('party_chat');
  };

  const myGuildMember = myGuild?.members.find((m) => m.playerId === selfPlayerId) ?? null;
  const canInviteToGuild = Boolean(
    myGuildMember && hasGuildPermission(myGuildMember.rank, 'invite_member'),
  );
  const pendingOfficerApps =
    myGuild && myGuildMember && hasGuildPermission(myGuildMember.rank, 'review_applications')
      ? myGuild.pendingApplications.length
      : 0;
  const guildBadgeCount = guildInvites.length + pendingOfficerApps;

  const tabs: Array<{ id: CommunityHubTab; label: string; requiresAuth?: boolean; badge?: number }> = [
    { id: 'launch_news', label: 'Launch & News' },
    { id: 'support_rules', label: 'Support & Rules' },
    { id: 'profile', label: 'Captain Profile', requiresAuth: true },
    { id: 'friends', label: 'Friends', requiresAuth: true, badge: incomingRequests.length },
    { id: 'guilds', label: 'Pirate Assembly', badge: guildBadgeCount },
    { id: 'party_chat', label: 'Party & Chat', requiresAuth: true, badge: partyInvites.length },
    { id: 'competitions', label: 'Leaderboards & Events' },
    { id: 'safety', label: 'Safety & Privacy', requiresAuth: true },
    { id: 'release_ops', label: 'Release & Ops' },
  ];

  const showAuthPanel = !signedIn && tab !== 'launch_news' && tab !== 'support_rules' && tab !== 'release_ops';

  return (
    <div
      data-testid="community-hub-modal"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#040a11]/82 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="The Pirate Assembly and Community Hub"
    >
      <div className="parchment-panel rounded-lg w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden border border-[#c89a4d]/55 shadow-2xl">
        {/* TOP HEADER */}
        <div className="px-5 py-3.5 bg-[#0c1622] border-b border-[#c89a4d]/35 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-bold tracking-wide text-[#f7e5be] leading-tight">
              The Pirate Assembly &amp; Community
            </h2>
            <p className="text-[11px] text-[#cbbca3] mt-0.5">
              Captain profiles, friends, guilds, cooperative voyages, real-time chat &amp; verified leaderboards
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {mpState.profile && (
              <div className="flex items-center gap-2 px-2.5 py-1.5 rounded bg-[#101e2d] border border-[#c89a4d]/30 text-xs">
                <span
                  className={`w-2 h-2 rounded-full ${socialConnected ? 'bg-[#4ade80]' : 'bg-[#fbbf24]'}`}
                  title={socialConnected ? 'Live social feed connected' : 'Connecting social feed'}
                />
                <span className="font-semibold text-[#f7e6c4]">
                  {myGuild ? `[${myGuild.tag}] ` : ''}
                  {profile?.captainName ?? mpState.profile.captainName}
                </span>
                {isGuest && (
                  <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#362814] text-[#ffd86b]">
                    Guest
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="ml-1 text-[11px] text-[#fca5a5] hover:text-[#fecaca] underline cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            )}
            <button
              type="button"
              data-testid="community-close-btn"
              onClick={onClose}
              aria-label="Close Community Hub"
              className="brass-frame hover:bg-[#1e2f42] rounded px-3 py-1.5 text-xs font-semibold text-[#f5e7ca] cursor-pointer"
            >
              Close <span className="font-mono-num text-[#ffd86b] ml-1">[Esc]</span>
            </button>
          </div>
        </div>

        {/* NAVIGATION TABS */}
        <div
          role="tablist"
          aria-label="Community Sections"
          className="px-4 py-2 bg-[#0a131d] border-b border-[#c89a4d]/25 flex flex-wrap items-center gap-1.5 shrink-0"
        >
          {tabs.map((t) => {
            const active = tab === t.id;
            const locked = Boolean(t.requiresAuth && !signedIn);
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`community-tab-${t.id}`}
                onClick={() => setTab(t.id)}
                className={`px-2.5 py-1.5 rounded text-[11px] font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#c98f2e] text-[#140e08]'
                    : locked
                      ? 'bg-[#121c27] text-[#9b907f] border border-[#c89a4d]/15 hover:bg-[#192634]'
                      : 'bg-[#13202e] text-[#e8dac0] border border-[#c89a4d]/25 hover:bg-[#1c2e41]'
                }`}
              >
                <span>{t.label}</span>
                {t.badge && t.badge > 0 ? (
                  <span
                    className={`font-mono-num text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                      active ? 'bg-[#140e08] text-[#ffd86b]' : 'bg-[#c98f2e] text-[#140e08]'
                    }`}
                  >
                    {t.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
          {signedIn && (
            <button
              type="button"
              onClick={() => void refreshSignedInData()}
              disabled={loading}
              className="ml-auto px-2.5 py-1.5 rounded bg-[#13202e] hover:bg-[#1d3043] border border-[#c89a4d]/25 text-[11px] text-[#d8cab0] cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Syncing...' : 'Refresh'}
            </button>
          )}
        </div>

        {/* INLINE ACTION NOTICE */}
        {notice && (
          <div
            data-testid="community-notice"
            className={`px-5 py-2 text-xs flex items-center justify-between gap-3 border-b shrink-0 ${
              notice.tone === 'error'
                ? 'bg-[#2b1416] text-[#ffb8b0] border-[#ef4444]/40'
                : notice.tone === 'success'
                  ? 'bg-[#10261d] text-[#8ef0c0] border-[#34d399]/35'
                  : 'bg-[#112232] text-[#a5e3f8] border-[#38bdf8]/35'
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-[11px] opacity-80 hover:opacity-100 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* MAIN SCROLLABLE BODY */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* SIGNED-OUT CAPTAIN SIGN-IN / REGISTER PANEL (shown on multiplayer social tabs only) */}
          {showAuthPanel && (
            <div
              data-testid="community-auth-panel"
              className="rounded-lg bg-[#0d1825] border border-[#c89a4d]/40 p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#ffd86b]">
                    Captain Registry — Sign In or Charter an Account
                  </h3>
                  <p className="text-[11px] text-[#cbbca3]">
                    Register a persistent Captain account for profiles, friends, guilds, voyages, and community rewards. Launch &amp; News, Support, Public Guilds, and Leaderboards can be browsed without signing in.
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      ['register', 'Register'],
                      ['login', 'Sign In'],
                      ['guest', 'Guest'],
                    ] as const
                  ).map(([m, label]) => (
                    <button
                      key={m}
                      type="button"
                      data-testid={`community-auth-mode-${m}`}
                      onClick={() => setAuthMode(m)}
                      className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                        authMode === m
                          ? 'bg-[#c98f2e] text-[#140e08]'
                          : 'bg-[#162433] text-[#e6d8be] border border-[#c89a4d]/25'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {mpState.lastError && (
                <div className="p-2.5 rounded bg-[#361515] border border-[#dc4c41]/60 text-[11px] text-[#ffd7d2]">
                  {mpState.lastError}
                </div>
              )}

              <form onSubmit={handleAuthSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end">
                {authMode !== 'guest' && (
                  <label className="block text-[11px] text-[#d8cab0]">
                    <span className="block mb-1 font-semibold">Username</span>
                    <input
                      type="text"
                      data-testid="community-auth-username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="captain_vayne"
                      required
                      minLength={3}
                      maxLength={24}
                      className="w-full px-2.5 py-1.5 rounded bg-[#08101a] border border-[#c89a4d]/35 text-xs text-[#f7ebd2]"
                    />
                  </label>
                )}
                {authMode !== 'guest' && (
                  <label className="block text-[11px] text-[#d8cab0]">
                    <span className="block mb-1 font-semibold">Password</span>
                    <input
                      type="password"
                      data-testid="community-auth-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="6+ characters"
                      required
                      minLength={6}
                      className="w-full px-2.5 py-1.5 rounded bg-[#08101a] border border-[#c89a4d]/35 text-xs text-[#f7ebd2]"
                    />
                  </label>
                )}
                {authMode !== 'login' && (
                  <label className="block text-[11px] text-[#d8cab0]">
                    <span className="block mb-1 font-semibold">Captain Name</span>
                    <input
                      type="text"
                      data-testid="community-auth-captain-name"
                      value={captainName}
                      onChange={(e) => setCaptainName(e.target.value)}
                      placeholder="Captain Aurelia"
                      maxLength={28}
                      className="w-full px-2.5 py-1.5 rounded bg-[#08101a] border border-[#c89a4d]/35 text-xs text-[#f7ebd2]"
                    />
                  </label>
                )}
                {mpState.inviteGateActive && authMode !== 'login' && (
                  <label className="block text-[11px] text-[#ffd86b]">
                    <span className="block mb-1 font-semibold">Playtest Invite Code</span>
                    <input
                      type="text"
                      data-testid="community-auth-invite-code"
                      value={playtestInviteCode}
                      onChange={(e) => setPlaytestInviteCode(e.target.value)}
                      placeholder="Required for playtest"
                      required
                      className="w-full px-2.5 py-1.5 rounded bg-[#08101a] border border-[#e2b254]/60 text-xs text-[#f7ebd2]"
                    />
                  </label>
                )}
                <button
                  type="submit"
                  data-testid="community-auth-submit"
                  disabled={authBusy}
                  className="gold-cta px-4 py-2 rounded text-xs font-display font-bold text-[#140e08] cursor-pointer disabled:opacity-60"
                >
                  {authBusy
                    ? 'Connecting...'
                    : authMode === 'register'
                      ? 'Register Captain'
                      : authMode === 'login'
                        ? 'Sign In'
                        : 'Enter as Guest'}
                </button>
              </form>

              {authMode === 'login' && (
                <div className="text-[11px] text-[#baa98f]">
                  Forgot your password? Self-service email resets are not configured in this playtest build — contact the playtest operator or use Guest Mode for temporary Shared Ocean access.
                </div>
              )}
            </div>
          )}

          {/* TAB CONTENT */}
          {tab === 'launch_news' && (
            <LaunchNewsTab
              initialFocusSection={initialFocusSection}
              onOpenUpdateNotes={onOpenUpdateNotes}
              onOpenReportBug={onOpenFeedback ? () => onOpenFeedback('bug') : undefined}
              onGoToSupport={() => setTab('support_rules')}
              onGoToCompetitions={() => setTab('competitions')}
            />
          )}

          {tab === 'support_rules' && (
            <SupportRulesTab
              onOpenHandbook={onOpenHandbook}
              onOpenFeedback={onOpenFeedback}
              onGoToSafety={() => setTab('safety')}
            />
          )}

          {tab === 'release_ops' && <ReleaseOpsTab onNotice={showNotice} />}
          {tab === 'profile' && signedIn && (
            <CaptainProfileTab
              client={communityClient}
              profile={profile}
              onProfileUpdated={(next) => setProfile(next)}
              onNotice={showNotice}
            />
          )}

          {tab === 'friends' && signedIn && (
            <FriendsSocialTab
              client={communityClient}
              isGuest={isGuest}
              friends={friends}
              incomingRequests={incomingRequests}
              outgoingRequests={outgoingRequests}
              canInviteToGuild={canInviteToGuild}
              myGuildId={myGuild?.guildId ?? null}
              hasParty={Boolean(party)}
              onRefresh={() => void refreshFriends()}
              onOpenDm={handleOpenDm}
              onNotice={showNotice}
            />
          )}

          {tab === 'guilds' && (
            <GuildDashboardTab
              client={communityClient}
              selfPlayerId={selfPlayerId}
              isGuest={isGuest}
              myGuild={myGuild}
              guildInvites={guildInvites}
              myApplications={myApplications}
              onGuildChanged={(next) => setMyGuild(next)}
              onRefreshAll={() => void refreshSignedInData()}
              onNotice={showNotice}
            />
          )}

          {tab === 'party_chat' && signedIn && selfPlayerId && (
            <PartyChatTab
              client={communityClient}
              selfPlayerId={selfPlayerId}
              party={party}
              partyInvites={partyInvites}
              friends={friends}
              myGuild={myGuild}
              liveMessages={liveMessages}
              initialChannel={chatInitialChannel}
              initialDmPeerId={chatInitialDmPeerId}
              onRefreshParty={() => void refreshParty()}
              onJoinPartyOcean={onJoinPartyOcean}
              onNotice={showNotice}
            />
          )}

          {tab === 'competitions' && (
            <CompetitionsEventsTab
              client={communityClient}
              signedIn={signedIn}
              isGuest={isGuest}
              events={events}
              onEventsUpdated={(next) => setEvents(next)}
              onNotice={showNotice}
            />
          )}

          {tab === 'safety' && signedIn && (
            <SafetyPrivacyTab
              client={communityClient}
              safety={safety}
              onRefresh={() => void refreshSafety()}
              onNotice={showNotice}
            />
          )}
        </div>
      </div>
    </div>
  );
};
