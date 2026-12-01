import React, { useState } from 'react';
import type { CrewRoleMp } from '../shared/multiplayerTypes';
import type {
  MultiplayerClient,
  MultiplayerClientSnapshot,
} from '../game/multiplayerClient';

interface MultiplayerHudPanelProps {
  client: MultiplayerClient;
  mpState: MultiplayerClientSnapshot;
  onLeaveSession: () => void;
  onClose: () => void;
}

const ROLE_OPTIONS: Array<{ id: CrewRoleMp; label: string }> = [
  { id: 'captain', label: 'Captain' },
  { id: 'navigator', label: 'Navigator' },
  { id: 'gunner', label: 'Gunner' },
  { id: 'repairer', label: 'Repairer' },
  { id: 'crew_member', label: 'Crew Member' },
];

export const MultiplayerHudPanel: React.FC<MultiplayerHudPanelProps> = ({
  client,
  mpState,
  onLeaveSession,
  onClose,
}) => {
  const [tab, setTab] = useState<'crews' | 'chat' | 'trade'>('crews');
  const [chatChannel, setChatChannel] = useState<'session' | 'crew'>('session');
  const [chatText, setChatText] = useState('');
  const [confirmLeave, setConfirmLeave] = useState(false);

  // Trade form state
  const [tradeTargetId, setTradeTargetId] = useState('');
  const [offerGold, setOfferGold] = useState(25);
  const [offerPlanks, setOfferPlanks] = useState(0);
  const [requestGold, setRequestGold] = useState(0);
  const [requestPlanks, setRequestPlanks] = useState(2);

  // Report state
  const [reportTarget, setReportTarget] = useState<{ id: string; name: string } | null>(null);
  const [reportReason, setReportReason] = useState('');

  const selfId = mpState.profile?.playerId ?? '';
  const selfPlayer = mpState.players.find((p) => p.playerId === selfId) ?? null;
  const selfCrew = mpState.crews.find((c) => c.crewId === selfPlayer?.crewId) ?? null;
  const isCaptain = selfCrew?.captainId === selfId;
  const otherOnlinePlayers = mpState.players.filter((p) => p.playerId !== selfId && p.connected);
  const rivalShips = mpState.ships.filter((s) => s.crewId !== selfCrew?.crewId && !s.sunk);

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatText.trim();
    if (!trimmed) return;
    client.send({ type: 'chat:send', channel: chatChannel, text: trimmed });
    setChatText('');
  };

  const handleSendTrade = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = tradeTargetId || otherOnlinePlayers[0]?.playerId;
    if (!targetId) return;
    client.send({
      type: 'trade:offer',
      requestId: `req_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      toPlayerId: targetId,
      offerGold: Math.max(0, Number(offerGold) || 0),
      offerPlanks: Math.max(0, Number(offerPlanks) || 0),
      offerCannonballs: 0,
      requestGold: Math.max(0, Number(requestGold) || 0),
      requestPlanks: Math.max(0, Number(requestPlanks) || 0),
      requestCannonballs: 0,
    });
  };

  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget || !reportReason.trim()) return;
    client.send({
      type: 'player:report',
      targetPlayerId: reportTarget.id,
      reason: reportReason.trim(),
    });
    setReportTarget(null);
    setReportReason('');
  };

  return (
    <div
      data-testid="multiplayer-hud-panel"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#060d14]/76 p-4"
    >
      <div className="parchment-panel rounded-lg w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between px-5 py-3.5 border-b border-[#c89a4d]/35 gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="font-display text-lg font-bold text-[#f7e5be]">
                {mpState.session?.name ?? 'Shared Ocean'}
              </h2>
              <span
                className={`text-[10px] font-mono-num px-2 py-0.5 rounded font-bold ${
                  mpState.connectionState === 'connected'
                    ? 'bg-[#133325] text-[#7ef2b8] border border-[#3ea672]/50'
                    : 'bg-[#3b2514] text-[#ffd86b] border border-[#e2b254]/50'
                }`}
              >
                {mpState.connectionState === 'connected'
                  ? `ONLINE · ${mpState.pingMs ?? '--'}ms`
                  : mpState.connectionState.toUpperCase()}
              </span>
              {mpState.session?.inviteCode && (
                <span className="text-[11px] font-mono-num px-2 py-0.5 rounded bg-[#1d1711] border border-[#c89a4d]/40 text-[#ffd86b]">
                  Code: {mpState.session.inviteCode}
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#cbbca1] mt-0.5">
              {mpState.players.filter((p) => p.connected).length} Captains online ·{' '}
              {mpState.profile?.captainName} ({selfPlayer?.role.replace('_', ' ') ?? 'captain'}) ·{' '}
              <span className="font-mono-num text-[#ffd86b]">{mpState.profile?.gold ?? 0}g</span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            {confirmLeave ? (
              <div className="flex items-center gap-1.5 bg-[#361515] border border-[#dc4c41]/70 rounded px-2.5 py-1">
                <span className="text-[11px] text-[#ffd7d2]">Leave ocean?</span>
                <button
                  type="button"
                  onClick={onLeaveSession}
                  className="px-2 py-0.5 rounded bg-[#c9382b] text-[11px] font-bold text-white cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmLeave(false)}
                  className="px-2 py-0.5 rounded bg-[#231b14] text-[11px] text-[#e2d4ba] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmLeave(true)}
                className="px-3 py-1.5 rounded bg-[#361b18] hover:bg-[#4a2420] border border-[#dc4c41]/55 text-xs font-semibold text-[#ffb5ad] cursor-pointer"
              >
                Leave Session
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer"
            >
              Close [P]
            </button>
          </div>
        </div>

        {/* Last server action notice */}
        {mpState.lastError && (
          <div className="mx-5 mt-3 px-3 py-2 rounded bg-[#361c14] border border-[#e07a44]/60 text-xs text-[#ffdcc8]">
            {mpState.lastError}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="px-5 py-2 bg-[#18120d] border-b border-[#c89a4d]/25 flex gap-2">
          {(
            [
              { id: 'crews', label: `Crews & Ships (${mpState.crews.length})` },
              { id: 'chat', label: `Ocean Chat (${mpState.chat.length})` },
              { id: 'trade', label: `Player Trade & Supplies (${mpState.trades.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              data-mp-tab={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                tab === t.id
                  ? 'bg-[#c98f2e] text-[#140e08]'
                  : 'bg-[#211912] text-[#d6c8af] border border-[#c89a4d]/30 hover:bg-[#2d2218]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="p-5 flex-1 overflow-y-auto">
          {tab === 'crews' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Active Crews & Role Management */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-[#e5bb68]">
                    Crews in This Ocean
                  </h3>
                  {selfCrew && selfCrew.members.length > 1 && (
                    <button
                      type="button"
                      onClick={() => client.send({ type: 'crew:leave' })}
                      className="px-2.5 py-1 rounded bg-[#2e2015] hover:bg-[#3e2b1c] border border-[#c89a4d]/40 text-[11px] text-[#f5dfb3] cursor-pointer"
                    >
                      Launch Own Vessel
                    </button>
                  )}
                </div>

                {mpState.crews.map((crew) => {
                  const ship = mpState.ships.find((s) => s.shipId === crew.shipId);
                  const isMine = crew.crewId === selfCrew?.crewId;
                  return (
                    <div
                      key={crew.crewId}
                      data-crew-id={crew.crewId}
                      className={`p-3.5 rounded border ${
                        isMine
                          ? 'bg-[#1c2320] border-[#5eead4]/50'
                          : 'bg-[#1b1510] border-[#c89a4d]/35'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div>
                          <div className="font-display text-sm font-bold text-[#fbf0d8]">
                            {crew.name} {isMine && <span className="text-[#5eead4] text-[11px]">(Your Crew)</span>}
                          </div>
                          {ship && (
                            <div className="text-[11px] text-[#b9aa90]">
                              {ship.name} · Hull {Math.round(ship.hull)}/{ship.maxHull} · Leaks {ship.leaks}
                            </div>
                          )}
                        </div>
                        {!isMine && crew.members.length < crew.maxMembers && (
                          <button
                            type="button"
                            data-join-crew={crew.crewId}
                            onClick={() => client.send({ type: 'crew:join', crewId: crew.crewId })}
                            className="gold-cta px-3 py-1 rounded text-[11px] font-bold text-[#140d06] cursor-pointer"
                          >
                            Join Crew
                          </button>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        {crew.members.map((m) => (
                          <div
                            key={m.playerId}
                            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-[#120e0a] text-xs"
                          >
                            <div className="min-w-0">
                              <span className="font-semibold text-[#f7e9cc]">{m.captainName}</span>
                              <span className="ml-2 text-[10px] text-[#8adbf9]">Lv.{m.level}</span>
                              {!m.connected && (
                                <span className="ml-2 text-[10px] text-[#f59e0b]">(Reconnecting)</span>
                              )}
                              {m.station !== 'none' && (
                                <span className="ml-2 text-[10px] text-[#7ef2b8] uppercase">
                                  [{m.station.replace('_', ' ')}]
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {isMine && isCaptain ? (
                                <select
                                  value={m.role}
                                  onChange={(e) =>
                                    client.send({
                                      type: 'crew:assign_role',
                                      targetPlayerId: m.playerId,
                                      role: e.target.value as CrewRoleMp,
                                    })
                                  }
                                  className="px-1.5 py-0.5 rounded bg-[#1e1711] border border-[#c89a4d]/35 text-[11px] text-[#f3e5c7]"
                                >
                                  {ROLE_OPTIONS.map((r) => (
                                    <option key={r.id} value={r.id}>
                                      {r.label}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <span className="text-[11px] text-[#d6c8af] capitalize">
                                  {m.role.replace('_', ' ')}
                                </span>
                              )}

                              {isMine && isCaptain && m.playerId !== selfId && (
                                <button
                                  type="button"
                                  onClick={() => client.send({ type: 'crew:kick', targetPlayerId: m.playerId })}
                                  className="px-1.5 py-0.5 rounded bg-[#3a1917] text-[10px] text-[#ffb5ad] cursor-pointer"
                                >
                                  Kick
                                </button>
                              )}

                              {m.playerId !== selfId && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => client.toggleMutePlayer(m.playerId)}
                                    className="px-1.5 py-0.5 rounded bg-[#231b14] border border-[#c89a4d]/30 text-[10px] text-[#d6c8af] cursor-pointer"
                                  >
                                    {mpState.mutedPlayerIds.includes(m.playerId) ? 'Unmute' : 'Mute'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setReportTarget({ id: m.playerId, name: m.captainName })}
                                    className="px-1.5 py-0.5 rounded bg-[#2d1814] text-[10px] text-[#f5a398] cursor-pointer"
                                  >
                                    Report
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Right Column: Rival Boarding & Moderation */}
              <div className="space-y-4">
                <div className="p-3.5 rounded bg-[#1b1510] border border-[#c89a4d]/35 space-y-2">
                  <h3 className="font-display text-sm font-bold text-[#e5bb68]">
                    Cooperative Stations &amp; Naval PvP
                  </h3>
                  <p className="text-xs text-[#cbbca1] leading-relaxed">
                    Walk to the Helm or Broadside cannons aboard your vessel and press <strong className="text-[#ffd86b]">[E]</strong> to claim a station lock.
                    Captains and Navigators steer; Gunners operate port &amp; starboard cannons simultaneously; Repairers patch leaks &amp; douse fire faster.
                  </p>
                  {rivalShips.length > 0 && (
                    <div className="pt-2 border-t border-[#c89a4d]/25 space-y-1.5">
                      <div className="text-[11px] font-semibold text-[#ffb26b]">Rival Vessels in Ocean:</div>
                      {rivalShips.map((rs) => (
                        <div
                          key={rs.shipId}
                          className="flex items-center justify-between px-2.5 py-1.5 rounded bg-[#120e0a] text-xs"
                        >
                          <div>
                            <span className="font-semibold text-[#f7e9cc]">{rs.name}</span>
                            <span className="ml-2 text-[11px] text-[#f87171]">
                              Hull {Math.round(rs.hull)}/{rs.maxHull}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => client.send({ type: 'ship:board_attempt', targetShipId: rs.shipId })}
                            className="px-2.5 py-1 rounded bg-[#4a201b] hover:bg-[#612a24] border border-[#f87171]/45 text-[11px] text-[#ffe1dc] cursor-pointer"
                          >
                            Grapple Board
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {reportTarget && (
                  <form
                    onSubmit={handleSubmitReport}
                    className="p-3.5 rounded bg-[#2d1715] border border-[#dc4c41]/60 space-y-2"
                  >
                    <div className="text-xs font-bold text-[#ffb5ad]">
                      Report Player: {reportTarget.name}
                    </div>
                    <input
                      type="text"
                      required
                      maxLength={160}
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      placeholder="Describe abusive chat or cheating behavior..."
                      className="w-full px-3 py-1.5 rounded bg-[#150c0b] border border-[#dc4c41]/45 text-xs text-[#fbf0d8]"
                    />
                    <div className="flex gap-2 justify-end">
                      <button
                        type="button"
                        onClick={() => setReportTarget(null)}
                        className="px-2.5 py-1 rounded bg-[#231b14] text-xs text-[#d6c8af] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-3 py-1 rounded bg-[#c9382b] text-xs font-bold text-white cursor-pointer"
                      >
                        Submit Report
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}

          {tab === 'chat' && (
            <div className="flex flex-col h-[340px]">
              <div className="flex-1 overflow-y-auto space-y-1.5 p-3 rounded bg-[#120e0a] border border-[#c89a4d]/30 mb-3">
                {mpState.chat.length === 0 ? (
                  <div className="text-xs text-[#9c8f78] text-center py-6">
                    No messages yet. Hail fellow captains below!
                  </div>
                ) : (
                  mpState.chat.map((m) => (
                    <div key={m.id} className="text-xs leading-relaxed">
                      <span
                        className={`text-[10px] font-mono-num uppercase mr-1.5 ${
                          m.channel === 'system'
                            ? 'text-[#ffd86b]'
                            : m.channel === 'crew'
                              ? 'text-[#5eead4]'
                              : 'text-[#8adbf9]'
                        }`}
                      >
                        [{m.channel}]
                      </span>
                      <span className="font-bold text-[#f7e5be] mr-1.5">{m.senderName}:</span>
                      <span className="text-[#e8dcc4]">{m.text}</span>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleSendChat} className="flex gap-2">
                <select
                  value={chatChannel}
                  onChange={(e) => setChatChannel(e.target.value as 'session' | 'crew')}
                  className="px-2.5 py-2 rounded bg-[#1a140e] border border-[#c89a4d]/35 text-xs text-[#f3e5c7]"
                >
                  <option value="session">Ocean</option>
                  <option value="crew">Crew Only</option>
                </select>
                <input
                  type="text"
                  data-testid="mp-chat-input"
                  maxLength={200}
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="Ahoy captains! Meet at Skull Island..."
                  className="flex-1 px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8] focus:outline-none focus:border-[#ffd86b]"
                />
                <button
                  type="submit"
                  data-testid="mp-chat-send"
                  className="gold-cta px-4 py-2 rounded text-xs font-display font-bold text-[#140d06] cursor-pointer"
                >
                  Send
                </button>
              </form>
            </div>
          )}

          {tab === 'trade' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Server-Validated P2P Trade Composer */}
              <div className="space-y-3">
                <form
                  onSubmit={handleSendTrade}
                  className="p-3.5 rounded bg-[#1b1510] border border-[#c89a4d]/35 space-y-2.5"
                >
                  <h3 className="font-display text-sm font-bold text-[#e5bb68]">
                    Propose Player-to-Player Trade
                  </h3>
                  {otherOnlinePlayers.length === 0 ? (
                    <p className="text-xs text-[#b4a58d]">
                      No other connected captains in this session to trade with yet.
                    </p>
                  ) : (
                    <>
                      <select
                        value={tradeTargetId || otherOnlinePlayers[0].playerId}
                        onChange={(e) => setTradeTargetId(e.target.value)}
                        className="w-full px-3 py-1.5 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8]"
                      >
                        {otherOnlinePlayers.map((p) => (
                          <option key={p.playerId} value={p.playerId}>
                            {p.captainName} (Lv.{p.level})
                          </option>
                        ))}
                      </select>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <label className="block text-[10px] text-[#cbbca1] mb-0.5">Offer Gold</label>
                          <input
                            type="number"
                            min={0}
                            value={offerGold}
                            onChange={(e) => setOfferGold(Number(e.target.value))}
                            className="w-full px-2.5 py-1 rounded bg-[#120e0a] border border-[#c89a4d]/30 text-[#ffd86b] font-mono-num"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-[#cbbca1] mb-0.5">Offer Planks</label>
                          <input
                            type="number"
                            min={0}
                            value={offerPlanks}
                            onChange={(e) => setOfferPlanks(Number(e.target.value))}
                            className="w-full px-2.5 py-1 rounded bg-[#120e0a] border border-[#c89a4d]/30 text-[#fbf0d8] font-mono-num"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-[#cbbca1] mb-0.5">Request Gold</label>
                          <input
                            type="number"
                            min={0}
                            value={requestGold}
                            onChange={(e) => setRequestGold(Number(e.target.value))}
                            className="w-full px-2.5 py-1 rounded bg-[#120e0a] border border-[#c89a4d]/30 text-[#ffd86b] font-mono-num"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-[#cbbca1] mb-0.5">Request Planks</label>
                          <input
                            type="number"
                            min={0}
                            value={requestPlanks}
                            onChange={(e) => setRequestPlanks(Number(e.target.value))}
                            className="w-full px-2.5 py-1 rounded bg-[#120e0a] border border-[#c89a4d]/30 text-[#fbf0d8] font-mono-num"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="w-full gold-cta py-2 rounded text-xs font-display font-bold text-[#140d06] cursor-pointer"
                      >
                        Send Server-Validated Offer
                      </button>
                    </>
                  )}
                </form>

                {/* Pending Trades */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-[#e5bb68]">
                    Pending Offers ({mpState.trades.length})
                  </div>
                  {mpState.trades.map((tr) => {
                    const isRecipient = tr.toPlayerId === selfId;
                    return (
                      <div
                        key={tr.tradeId}
                        className="p-3 rounded bg-[#14100c] border border-[#c89a4d]/35 text-xs space-y-1.5"
                      >
                        <div className="font-semibold text-[#fbf0d8]">
                          {tr.fromCaptainName} → {tr.toCaptainName}
                        </div>
                        <div className="text-[11px] text-[#cbbca1]">
                          Gives: {tr.offerGold}g, {tr.offerPlanks} planks · Wants: {tr.requestGold}g, {tr.requestPlanks} planks
                        </div>
                        <div className="flex gap-2">
                          {isRecipient && (
                            <button
                              type="button"
                              onClick={() =>
                                client.send({
                                  type: 'trade:accept',
                                  tradeId: tr.tradeId,
                                  requestId: `acc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                                })
                              }
                              className="px-3 py-1 rounded bg-[#2a5c41] text-[#e6fff3] font-semibold cursor-pointer"
                            >
                              Accept Trade
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => client.send({ type: 'trade:cancel', tradeId: tr.tradeId })}
                            className="px-3 py-1 rounded bg-[#361b18] text-[#ffb5ad] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Authoritative Harbor Quartermaster Shop */}
              <div className="p-3.5 rounded bg-[#1b1510] border border-[#c89a4d]/35 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-[#e5bb68]">
                    Authoritative Quartermaster
                  </h3>
                  <span className="font-mono-num text-xs font-bold text-[#ffd86b]">
                    {mpState.profile?.gold ?? 0}g
                  </span>
                </div>
                <p className="text-[11px] text-[#b4a58d]">
                  Purchases are validated and persisted directly on the ocean server.
                </p>
                {(
                  [
                    { kind: 'planks', label: '+6 Timber Planks', cost: 35, owned: mpState.profile?.planks ?? 0 },
                    { kind: 'cannonballs', label: '+12 Standard Shot', cost: 45, owned: mpState.profile?.cannonballs ?? 0 },
                    { kind: 'chain', label: '+6 Chain Shot', cost: 55, owned: mpState.profile?.chainShot ?? 0 },
                    { kind: 'incendiary', label: '+4 Incendiary Shot', cost: 65, owned: mpState.profile?.incendiaryShot ?? 0 },
                    { kind: 'heavy', label: '+4 Heavy Iron Shot', cost: 70, owned: mpState.profile?.heavyShot ?? 0 },
                    { kind: 'provisions', label: '+3 Grog Provisions', cost: 25, owned: mpState.profile?.provisions ?? 0 },
                  ] as const
                ).map((item) => (
                  <div
                    key={item.kind}
                    className="flex items-center justify-between px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/25 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-[#fbf0d8]">{item.label}</div>
                      <div className="text-[10px] text-[#9c8f78]">Owned: {item.owned}</div>
                    </div>
                    <button
                      type="button"
                      disabled={(mpState.profile?.gold ?? 0) < item.cost}
                      onClick={() => client.send({ type: 'economy:supply_buy', kind: item.kind })}
                      className="px-3 py-1 rounded bg-[#2c2116] hover:bg-[#3f2f1f] border border-[#e2b254]/50 text-[#ffd86b] font-mono-num font-bold cursor-pointer disabled:opacity-40"
                    >
                      {item.cost}g
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
