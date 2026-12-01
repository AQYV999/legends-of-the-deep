import React, { useEffect, useState } from 'react';
import type {
  OceanSessionSummary,
  SessionVisibility,
} from '../shared/multiplayerTypes';
import type {
  MultiplayerClient,
  MultiplayerClientSnapshot,
} from '../game/multiplayerClient';

interface MultiplayerLobbyModalProps {
  client: MultiplayerClient;
  mpState: MultiplayerClientSnapshot;
  onSessionJoined: () => void;
  onClose: () => void;
}

export const MultiplayerLobbyModal: React.FC<MultiplayerLobbyModalProps> = ({
  client,
  mpState,
  onSessionJoined,
  onClose,
}) => {
  const [authTab, setAuthTab] = useState<'login' | 'register' | 'guest'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [captainName, setCaptainName] = useState('');
  const [guestName, setGuestName] = useState('');
  const [playtestInviteCode, setPlaytestInviteCode] = useState('');

  const [sessions, setSessions] = useState<OceanSessionSummary[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [newSessionName, setNewSessionName] = useState('');
  const [newSessionVis, setNewSessionVis] = useState<SessionVisibility>('public');
  const [inviteCodeInput, setInviteCodeInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'error' | 'info' | 'success'; text: string } | null>(null);

  const refreshSessions = async () => {
    setLoadingSessions(true);
    const healthy = await client.checkHealth();
    if (healthy) {
      const list = await client.listPublicSessions();
      setSessions(list);
    } else {
      setSessions([]);
    }
    setLoadingSessions(false);
  };

  useEffect(() => {
    refreshSessions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    const res = await client.register(
      username,
      password,
      captainName || undefined,
      playtestInviteCode.trim() || undefined,
    );
    setBusy(false);
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error });
    } else {
      setFeedback({
        tone: 'success',
        text: `Welcome aboard, ${res.profile.captainName}! Your persistent Captain profile is ready.`,
      });
      refreshSessions();
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    const res = await client.login(username, password);
    setBusy(false);
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error });
    } else {
      setFeedback({
        tone: 'success',
        text: `Signed in as ${res.profile.captainName} (Lv.${res.profile.level} · ${res.profile.gold}g).`,
      });
      refreshSessions();
    }
  };

  const handleGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    const res = await client.loginGuest(
      guestName || undefined,
      playtestInviteCode.trim() || undefined,
    );
    setBusy(false);
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error });
    } else {
      setFeedback({
        tone: 'info',
        text: `Entered as temporary guest ${res.profile.captainName}.`,
      });
      refreshSessions();
    }
  };

  const handleJoinSession = async (sessionId: string, inviteCode?: string) => {
    setBusy(true);
    setFeedback(null);
    try {
      await client.connectToSession(sessionId, inviteCode);
      setBusy(false);
      onSessionJoined();
    } catch (err) {
      setBusy(false);
      setFeedback({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Unable to connect to that ocean session.',
      });
    }
  };

  const handleCreateAndJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    const created = await client.createSession(
      newSessionName.trim() || `${mpState.profile?.captainName ?? 'Captain'}'s Ocean`,
      newSessionVis,
    );
    if (!created.ok) {
      setBusy(false);
      setFeedback({ tone: 'error', text: created.error });
      return;
    }
    await handleJoinSession(created.session.sessionId, created.session.inviteCode);
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCodeInput.trim()) return;
    setBusy(true);
    setFeedback(null);
    const found = await client.resolveInviteCode(inviteCodeInput.trim());
    if (!found.ok) {
      setBusy(false);
      setFeedback({ tone: 'error', text: found.error });
      return;
    }
    await handleJoinSession(found.session.sessionId, inviteCodeInput.trim().toUpperCase());
  };

  return (
    <div
      data-testid="multiplayer-lobby-modal"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#060d14]/86 p-4"
    >
      <div className="parchment-panel rounded-lg w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#c89a4d]/35 gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#f7e5be] tracking-wide">
              The Shared Ocean — Multiplayer Harbor
            </h2>
            <p className="text-xs text-[#cbbca1] mt-0.5">
              Authoritative WebSocket server · Real-time cooperative crews, naval PvP, unique treasure &amp; player trading
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer shrink-0"
          >
            Back
          </button>
        </div>

        {/* Honest Backend Unavailable Warning */}
        {!mpState.backendAvailable && (
          <div
            data-testid="mp-backend-unavailable"
            className="mx-6 mt-4 p-3.5 rounded bg-[#361515] border border-[#dc4c41]/70 text-xs text-[#ffd7d2] flex items-center justify-between gap-3"
          >
            <div>
              <div className="font-bold text-[#ff9f94]">Multiplayer Server Offline</div>
              <div className="mt-0.5">
                {mpState.backendError ?? 'The authoritative ocean server is unreachable. Single-player voyages remain fully playable.'}
              </div>
            </div>
            <button
              type="button"
              onClick={refreshSessions}
              className="px-3 py-1.5 rounded bg-[#4c201e] hover:bg-[#662b28] border border-[#f59e0b]/40 text-[#ffe6c4] font-semibold cursor-pointer shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {/* Guest Limitations Notice */}
        {mpState.profile?.isGuest && mpState.guestNotice && (
          <div className="mx-6 mt-4 p-3 rounded bg-[#2c2212] border border-[#e2b254]/60 text-xs text-[#f8e1a6]">
            <strong>Guest Notice:</strong> {mpState.guestNotice}
          </div>
        )}

        {/* Session Expiration or Auth Notice */}
        {!feedback && mpState.lastError && !mpState.profile && (
          <div className="mx-6 mt-4 px-3.5 py-2.5 rounded text-xs border bg-[#361515] border-[#dc4c41]/70 text-[#ffd7d2]">
            {mpState.lastError}
          </div>
        )}

        {/* Feedback Banner */}
        {feedback && (
          <div
            className={`mx-6 mt-4 px-3.5 py-2.5 rounded text-xs border ${
              feedback.tone === 'error'
                ? 'bg-[#361515] border-[#dc4c41]/70 text-[#ffd7d2]'
                : feedback.tone === 'success'
                  ? 'bg-[#122d22] border-[#3ea672]/70 text-[#c9f7df]'
                  : 'bg-[#162534] border-[#5a9fc2]/60 text-[#d4eefc]'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Body */}
        <div className="p-6 overflow-y-auto grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* LEFT COLUMN: Captain Account & Identity */}
          <div className="lg:col-span-2 flex flex-col gap-4">
            {mpState.profile ? (
              <div className="p-4 rounded bg-[#1d1711] border border-[#c89a4d]/40 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-[#d9a441] font-semibold">
                      {mpState.profile.isGuest ? 'Temporary Guest Identity' : 'Persistent Captain Account'}
                    </div>
                    <div
                      data-testid="mp-profile-name"
                      className="font-display text-lg font-bold text-[#fbf0d8] mt-0.5"
                    >
                      {mpState.profile.captainName}
                    </div>
                    <div className="text-xs text-[#b8aa92]">@{mpState.profile.username}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => client.logout()}
                    className="px-2.5 py-1 rounded bg-[#2d1d17] hover:bg-[#41281f] border border-[#c89a4d]/35 text-[11px] text-[#f0d8b2] cursor-pointer"
                  >
                    Sign Out
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#c89a4d]/25 text-center">
                  <div className="p-2 rounded bg-[#14100c]">
                    <div className="text-[10px] text-[#b4a58d]">Rank</div>
                    <div className="font-mono-num text-sm font-bold text-[#f7e5be]">
                      Lv.{mpState.profile.level}
                    </div>
                  </div>
                  <div className="p-2 rounded bg-[#14100c]">
                    <div className="text-[10px] text-[#b4a58d]">Gold</div>
                    <div className="font-mono-num text-sm font-bold text-[#ffd86b]">
                      {mpState.profile.gold}g
                    </div>
                  </div>
                  <div className="p-2 rounded bg-[#14100c]">
                    <div className="text-[10px] text-[#b4a58d]">Vessel</div>
                    <div className="text-xs font-bold text-[#8adbf9] uppercase mt-0.5">
                      {mpState.profile.activeShipClass}
                    </div>
                  </div>
                </div>

                <div className="text-[11px] text-[#cbbca1] flex items-center justify-between pt-1">
                  <span>Planks: <strong className="font-mono-num text-[#f5e7cb]">{mpState.profile.planks}</strong></span>
                  <span>Cannonballs: <strong className="font-mono-num text-[#f5e7cb]">{mpState.profile.cannonballs}</strong></span>
                  <span>Grog: <strong className="font-mono-num text-[#f5e7cb]">{mpState.profile.provisions}</strong></span>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded bg-[#1d1711] border border-[#c89a4d]/40">
                <div className="flex gap-1.5 mb-4">
                  {(['login', 'register', 'guest'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      data-auth-tab={tab}
                      onClick={() => {
                        setAuthTab(tab);
                        setFeedback(null);
                      }}
                      className={`flex-1 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                        authTab === tab
                          ? 'bg-[#c98f2e] text-[#140e08]'
                          : 'bg-[#251d15] text-[#d6c8af] border border-[#c89a4d]/25 hover:bg-[#31261b]'
                      }`}
                    >
                      {tab === 'login' ? 'Sign In' : tab === 'register' ? 'Register' : 'Guest'}
                    </button>
                  ))}
                </div>

                {authTab === 'login' && (
                  <form onSubmit={handleLogin} className="space-y-3">
                    <div>
                      <label className="block text-[11px] text-[#d6c8af] mb-1">Username</label>
                      <input
                        type="text"
                        required
                        minLength={3}
                        maxLength={20}
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="blackbeard"
                        className="w-full px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8] focus:outline-none focus:border-[#ffd86b]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#d6c8af] mb-1">Password</label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••"
                        className="w-full px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8] focus:outline-none focus:border-[#ffd86b]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={busy || !mpState.backendAvailable}
                      className="w-full gold-cta py-2.5 rounded text-xs font-display font-bold text-[#140d06] cursor-pointer disabled:opacity-50"
                    >
                      {busy ? 'Signing In...' : 'Sign In Captain'}
                    </button>
                    <p className="text-[11px] text-[#baa98f] leading-relaxed">
                      Password recovery notice: automated email resets are not configured in this playtest build. Keep your credentials saved safely or use Guest Mode for temporary voyages.
                    </p>
                  </form>
                )}

                {authTab === 'register' && (
                  <form onSubmit={handleRegister} className="space-y-3">
                    <div>
                      <label className="block text-[11px] text-[#d6c8af] mb-1">Username (3–20 chars)</label>
                      <input
                        type="text"
                        required
                        minLength={3}
                        maxLength={20}
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="anne_bonny"
                        className="w-full px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8] focus:outline-none focus:border-[#ffd86b]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#d6c8af] mb-1">Captain Display Name</label>
                      <input
                        type="text"
                        maxLength={24}
                        value={captainName}
                        onChange={(e) => setCaptainName(e.target.value)}
                        placeholder="Capt. Anne Bonny"
                        className="w-full px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8] focus:outline-none focus:border-[#ffd86b]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#d6c8af] mb-1">Password (6+ chars)</label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••"
                        className="w-full px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8] focus:outline-none focus:border-[#ffd86b]"
                      />
                    </div>
                    {mpState.inviteGateActive && (
                      <div>
                        <label className="block text-[11px] text-[#ffd86b] mb-1">Playtest Invite Code</label>
                        <input
                          type="text"
                          required
                          value={playtestInviteCode}
                          onChange={(e) => setPlaytestInviteCode(e.target.value)}
                          placeholder="Enter Closed Playtest invite code"
                          className="w-full px-3 py-2 rounded bg-[#120e0a] border border-[#e2b254]/60 text-xs text-[#fbf0d8] focus:outline-none focus:border-[#ffd86b]"
                        />
                      </div>
                    )}
                    <button
                      type="submit"
                      disabled={busy || !mpState.backendAvailable}
                      className="w-full gold-cta py-2.5 rounded text-xs font-display font-bold text-[#140d06] cursor-pointer disabled:opacity-50"
                    >
                      {busy ? 'Creating Account...' : 'Create Persistent Account'}
                    </button>
                  </form>
                )}

                {authTab === 'guest' && (
                  <form onSubmit={handleGuest} className="space-y-3">
                    <p className="text-[11px] text-[#d6c8af] leading-relaxed">
                      Sail immediately with a temporary guest session. Progress earned as a guest is cleared on sign-out, and guest accounts cannot charter guilds.
                    </p>
                    <div>
                      <label className="block text-[11px] text-[#d6c8af] mb-1">Guest Captain Name (optional)</label>
                      <input
                        type="text"
                        maxLength={24}
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        placeholder="Capt. Flint"
                        className="w-full px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8] focus:outline-none focus:border-[#ffd86b]"
                      />
                    </div>
                    {mpState.inviteGateActive && (
                      <div>
                        <label className="block text-[11px] text-[#ffd86b] mb-1">Playtest Invite Code</label>
                        <input
                          type="text"
                          required
                          value={playtestInviteCode}
                          onChange={(e) => setPlaytestInviteCode(e.target.value)}
                          placeholder="Enter Closed Playtest invite code"
                          className="w-full px-3 py-2 rounded bg-[#120e0a] border border-[#e2b254]/60 text-xs text-[#fbf0d8] focus:outline-none focus:border-[#ffd86b]"
                        />
                      </div>
                    )}
                    <button
                      type="submit"
                      data-testid="guest-signin-btn"
                      disabled={busy || !mpState.backendAvailable}
                      className="w-full gold-cta py-2.5 rounded text-xs font-display font-bold text-[#140d06] cursor-pointer disabled:opacity-50"
                    >
                      {busy ? 'Preparing Berth...' : 'Play as Guest'}
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* Join Private Ocean by Invite Code */}
            <form
              onSubmit={handleJoinByCode}
              className="p-4 rounded bg-[#1d1711] border border-[#c89a4d]/35 space-y-2.5"
            >
              <div className="font-display text-xs font-bold text-[#e5bb68] tracking-wide">
                Join Private Session by Code
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={10}
                  value={inviteCodeInput}
                  onChange={(e) => setInviteCodeInput(e.target.value.toUpperCase())}
                  placeholder="A1B2C3"
                  disabled={!mpState.profile || busy}
                  className="flex-1 px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs font-mono-num uppercase text-[#fbf0d8] focus:outline-none focus:border-[#ffd86b] disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={!mpState.profile || busy || !inviteCodeInput.trim()}
                  className="px-3.5 py-2 rounded bg-[#2b2218] hover:bg-[#3d3021] border border-[#c89a4d]/50 text-xs font-semibold text-[#f7e5be] cursor-pointer disabled:opacity-45"
                >
                  Join
                </button>
              </div>
            </form>
          </div>

          {/* RIGHT COLUMN: Public Ocean Sessions & Create Session */}
          <div className="lg:col-span-3 flex flex-col gap-4">
            <div className="p-4 rounded bg-[#1d1711] border border-[#c89a4d]/40 flex-1 flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#f7e5be]">
                    Live Public Ocean Sessions
                  </h3>
                  <p className="text-[11px] text-[#b4a58d]">
                    Live connected player counts only — zero simulated bots
                  </p>
                </div>
                <button
                  type="button"
                  onClick={refreshSessions}
                  disabled={loadingSessions}
                  className="px-3 py-1 rounded bg-[#251d15] hover:bg-[#33281d] border border-[#c89a4d]/35 text-[11px] text-[#e8d5b3] cursor-pointer"
                >
                  {loadingSessions ? 'Refreshing...' : 'Refresh'}
                </button>
              </div>

              <div className="space-y-2 flex-1 max-h-56 overflow-y-auto pr-1">
                {sessions.length === 0 ? (
                  <div className="p-4 text-center text-xs text-[#b4a58d] bg-[#14100c] rounded border border-[#c89a4d]/20">
                    {mpState.backendAvailable
                      ? 'No public oceans open yet. Create one below!'
                      : 'Server offline — start the multiplayer server to browse sessions.'}
                  </div>
                ) : (
                  sessions.map((sess) => {
                    const isFull = sess.playerCount >= sess.maxPlayers;
                    return (
                      <div
                        key={sess.sessionId}
                        data-session-id={sess.sessionId}
                        className="p-3 rounded bg-[#14100c] border border-[#c89a4d]/30 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="font-display text-sm font-bold text-[#fbf0d8] truncate">
                            {sess.name}
                          </div>
                          <div className="text-[11px] text-[#b8aa92] mt-0.5 flex items-center gap-2">
                            <span>Host: {sess.hostCaptainName}</span>
                            <span>·</span>
                            <span className="font-mono-num text-[#8adbf9]">
                              {sess.playerCount}/{sess.maxPlayers} Captains
                            </span>
                            <span>·</span>
                            <span className="capitalize">{sess.weather}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          data-join-session={sess.sessionId}
                          disabled={!mpState.profile || isFull || busy}
                          onClick={() => handleJoinSession(sess.sessionId)}
                          className="gold-cta px-4 py-2 rounded text-xs font-display font-bold text-[#140d06] cursor-pointer disabled:opacity-45 shrink-0"
                        >
                          {isFull ? 'Full' : 'Set Sail'}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Create New Ocean Session */}
            <form
              onSubmit={handleCreateAndJoin}
              className="p-4 rounded bg-[#1d1711] border border-[#c89a4d]/40 space-y-3"
            >
              <div className="font-display text-sm font-bold text-[#e5bb68]">
                Host a New Ocean Session
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  maxLength={36}
                  value={newSessionName}
                  onChange={(e) => setNewSessionName(e.target.value)}
                  placeholder="Coral Sea Expedition"
                  disabled={!mpState.profile || busy}
                  className="sm:col-span-2 px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8] focus:outline-none focus:border-[#ffd86b] disabled:opacity-50"
                />
                <select
                  value={newSessionVis}
                  onChange={(e) => setNewSessionVis(e.target.value as SessionVisibility)}
                  disabled={!mpState.profile || busy}
                  className="px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8] focus:outline-none focus:border-[#ffd86b] disabled:opacity-50"
                >
                  <option value="public">Public Ocean</option>
                  <option value="private">Private (Code)</option>
                </select>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-[#b4a58d]">
                  {mpState.profile
                    ? 'Up to 8 players (4 per cooperative crew).'
                    : 'Sign in or enter as Guest on the left to create or join an ocean.'}
                </span>
                <button
                  type="submit"
                  disabled={!mpState.profile || busy}
                  className="px-4 py-2 rounded bg-[#2f5a44] hover:bg-[#3a7055] border border-[#6ee7b7]/45 text-xs font-semibold text-[#e6fff3] cursor-pointer disabled:opacity-45 shrink-0"
                >
                  Create &amp; Launch
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
