import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import WebSocket from 'ws';
import { createOceanServer, type OceanServerHandle } from '../server';
import {
  canManageTargetRank,
  computeGuildLevel,
  hasGuildPermission,
  type CaptainProfileView,
  type CommunityEventView,
  type FriendRequestRecord,
  type GuildDetail,
  type LeaderboardEntry,
  type PartyInviteRecord,
  type PartyRecord,
  type SocialChatMessage,
  type SocialWsServerMessage,
} from '../src/shared/communityTypes';
import type { AuthSessionResponse } from '../src/shared/multiplayerTypes';

async function api<T>(
  port: number,
  urlPath: string,
  opts: { method?: string; token?: string; body?: unknown } = {},
): Promise<{ status: number; data: T }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
  const res = await fetch(`http://127.0.0.1:${port}${urlPath}`, {
    method: opts.method ?? 'GET',
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  const data = (await res.json()) as T;
  return { status: res.status, data };
}

class TestSocialSocket {
  public readonly ws: WebSocket;
  public readonly inbox: SocialWsServerMessage[] = [];
  private waiters: Array<{
    pred: (m: SocialWsServerMessage) => boolean;
    resolve: (m: SocialWsServerMessage) => void;
    reject: (e: Error) => void;
    timer: ReturnType<typeof setTimeout>;
  }> = [];

  private constructor(ws: WebSocket) {
    this.ws = ws;
    ws.on('message', (raw) => {
      const msg = JSON.parse(raw.toString('utf8')) as SocialWsServerMessage;
      this.inbox.push(msg);
      const next = [];
      for (const w of this.waiters) {
        if (w.pred(msg)) {
          clearTimeout(w.timer);
          w.resolve(msg);
        } else {
          next.push(w);
        }
      }
      this.waiters = next;
    });
  }

  public static async connect(port: number, token: string): Promise<TestSocialSocket> {
    const ws = new WebSocket(`ws://127.0.0.1:${port}/ws/social`);
    await new Promise<void>((resolve, reject) => {
      ws.once('open', () => resolve());
      ws.once('error', reject);
    });
    const sock = new TestSocialSocket(ws);
    ws.send(JSON.stringify({ type: 'social:auth', token }));
    await sock.waitFor((m): m is Extract<SocialWsServerMessage, { type: 'social:ready' }> => m.type === 'social:ready');
    return sock;
  }

  public waitFor<T extends SocialWsServerMessage>(
    pred: (m: SocialWsServerMessage) => m is T,
    timeoutMs = 3000,
  ): Promise<T> {
    const found = this.inbox.find(pred);
    if (found) return Promise.resolve(found);
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Social WS wait timeout')), timeoutMs);
      this.waiters.push({ pred, resolve: resolve as (m: SocialWsServerMessage) => void, reject, timer });
    });
  }

  public close(): Promise<void> {
    return new Promise((resolve) => {
      if (this.ws.readyState === WebSocket.CLOSED) return resolve();
      this.ws.once('close', () => resolve());
      this.ws.close(1000, 'done');
    });
  }
}

test('V18 Pure Guild RBAC & Level Curve Unit Checks', () => {
  assert.equal(hasGuildPermission('guild_master', 'disband_guild'), true);
  assert.equal(hasGuildPermission('admiral', 'disband_guild'), false);
  assert.equal(hasGuildPermission('admiral', 'promote_demote'), true);
  assert.equal(hasGuildPermission('officer', 'publish_notice'), true);
  assert.equal(hasGuildPermission('officer', 'remove_member'), false);
  assert.equal(hasGuildPermission('member', 'publish_notice'), false);
  assert.equal(hasGuildPermission('recruit', 'participate_voyage'), true);

  assert.equal(canManageTargetRank('guild_master', 'admiral'), true);
  assert.equal(canManageTargetRank('admiral', 'admiral'), false);
  assert.equal(canManageTargetRank('officer', 'veteran'), true);
  assert.equal(canManageTargetRank('member', 'recruit'), true);

  assert.equal(computeGuildLevel(0).level, 1);
  assert.equal(computeGuildLevel(300).level, 2);
  assert.equal(computeGuildLevel(3600).level, 6);
});

test('V18 Multi-Client Community Era Integration (Profiles, Friends, Guilds, RBAC, Persistence, Party, Chat, Leaderboards, Events & Safety)', async (t) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lotd-v18-test-'));
  let handle: OceanServerHandle | null = null;
  const openSockets: TestSocialSocket[] = [];

  t.after(async () => {
    for (const s of openSockets) await s.close();
    if (handle) await handle.stop();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  handle = createOceanServer({
    port: 0,
    host: '127.0.0.1',
    persistToDisk: true,
    dataDir: tmpDir,
    attachFrontend: false,
    tickMs: 50,
  });
  let port = await handle.start();

  // Register 3 independent Captain accounts
  const regA = await api<AuthSessionResponse>(port, '/api/auth/register', {
    method: 'POST',
    body: { username: 'blackthorne', password: 'password123', captainName: 'Capt. Blackthorne' },
  });
  const regB = await api<AuthSessionResponse>(port, '/api/auth/register', {
    method: 'POST',
    body: { username: 'anne_vane', password: 'password123', captainName: 'Capt. Vane' },
  });
  const regC = await api<AuthSessionResponse>(port, '/api/auth/register', {
    method: 'POST',
    body: { username: 'rook_rogue', password: 'password123', captainName: 'Capt. Rook' },
  });
  assert.equal(regA.status, 201);
  assert.equal(regB.status, 201);
  assert.equal(regC.status, 201);

  const tokA = regA.data.token;
  const tokB = regB.data.token;
  const tokC = regC.data.token;
  const idA = regA.data.profile.playerId;
  const idB = regB.data.profile.playerId;
  const idC = regC.data.profile.playerId;

  // Connect live /ws/social sockets for all 3 clients
  const sockA = await TestSocialSocket.connect(port, tokA);
  const sockB = await TestSocialSocket.connect(port, tokB);
  const sockC = await TestSocialSocket.connect(port, tokC);
  openSockets.push(sockA, sockB, sockC);

  /* ---- 1–4. CAPTAIN PROFILES & PRIVACY ---- */
  const updA = await api<CaptainProfileView>(port, '/api/community/profile/me', {
    method: 'PATCH',
    token: tokA,
    body: {
      captainTitle: 'Master Navigator',
      portraitId: 'navigator',
      emblemId: 'golden_kraken',
      preferredShipClass: 'brigantine',
      bio: 'Charting the Meridian Frontier.',
      privacy: { profileVisibility: 'private', showOnlineStatus: false },
    },
  });
  assert.equal(updA.status, 200);
  assert.equal(updA.data.captainTitle, 'Master Navigator');
  assert.equal(updA.data.portraitId, 'navigator');

  // Verify Client B cannot see Client A's private stats or online status
  const viewAPrivate = await api<CaptainProfileView>(port, `/api/community/profile/${idA}`, { token: tokB });
  assert.equal(viewAPrivate.status, 200);
  assert.equal(viewAPrivate.data.stats, null, 'Private profile must hide detailed stats');
  assert.equal(viewAPrivate.data.bio, '', 'Private profile must hide bio');
  assert.equal(viewAPrivate.data.presence, 'offline', 'Private profile must hide presence');

  // Switch Client A to friends_only and showOnlineStatus: true
  await api(port, '/api/community/profile/me', {
    method: 'PATCH',
    token: tokA,
    body: { privacy: { profileVisibility: 'friends_only', showOnlineStatus: true } },
  });
  const viewAFriendsBefore = await api<CaptainProfileView>(port, `/api/community/profile/${idA}`, { token: tokB });
  assert.equal(viewAFriendsBefore.data.stats, null, 'Non-friend must not see friends_only stats');

  /* ---- 5–11. FRIENDS, REQUESTS & BLOCK ENFORCEMENT ---- */
  const searchB = await api<Array<{ playerId: string }>>(port, `/api/community/players/search?q=${encodeURIComponent(idB)}`, {
    token: tokA,
  });
  assert.equal(searchB.status, 200);
  assert.equal(searchB.data.some((p) => p.playerId === idB), true);

  // Self-friend request rejected
  const selfReq = await api(port, '/api/community/friends/request', {
    method: 'POST',
    token: tokA,
    body: { target: idA },
  });
  assert.equal(selfReq.status, 400);

  // Client A sends friend request to Client B -> Client B accepts
  const reqAB = await api<FriendRequestRecord>(port, '/api/community/friends/request', {
    method: 'POST',
    token: tokA,
    body: { target: idB },
  });
  assert.equal(reqAB.status, 201);
  // Duplicate request blocked
  const dupReq = await api(port, '/api/community/friends/request', {
    method: 'POST',
    token: tokA,
    body: { target: idB },
  });
  assert.equal(dupReq.status, 409);

  const accAB = await api<FriendRequestRecord>(
    port,
    `/api/community/friends/requests/${reqAB.data.requestId}/respond`,
    { method: 'POST', token: tokB, body: { action: 'accept' } },
  );
  assert.equal(accAB.status, 200);
  assert.equal(accAB.data.status, 'accepted');

  // Now Client B CAN see Client A's friends_only stats & live online presence!
  const viewAFriendsAfter = await api<CaptainProfileView>(port, `/api/community/profile/${idA}`, { token: tokB });
  assert.ok(viewAFriendsAfter.data.stats !== null, 'Accepted friend must see friends_only stats');
  assert.equal(viewAFriendsAfter.data.presence, 'online');

  // Client C sends request to A -> A rejects
  const reqCA = await api<FriendRequestRecord>(port, '/api/community/friends/request', {
    method: 'POST',
    token: tokC,
    body: { target: idA },
  });
  assert.equal(reqCA.status, 201);
  const rejCA = await api<FriendRequestRecord>(
    port,
    `/api/community/friends/requests/${reqCA.data.requestId}/respond`,
    { method: 'POST', token: tokA, body: { action: 'reject' } },
  );
  assert.equal(rejCA.status, 200);
  assert.equal(rejCA.data.status, 'rejected');

  // Block test: Client A blocks Client C -> C cannot send friend requests or DMs
  const blockC = await api(port, '/api/community/safety/block', {
    method: 'POST',
    token: tokA,
    body: { targetPlayerId: idC },
  });
  assert.equal(blockC.status, 200);
  const blockedFriendAttempt = await api(port, '/api/community/friends/request', {
    method: 'POST',
    token: tokC,
    body: { target: idA },
  });
  assert.equal(blockedFriendAttempt.status, 403);
  const blockedDmAttempt = await api(port, '/api/community/chat', {
    method: 'POST',
    token: tokC,
    body: { channel: 'dm', targetPlayerId: idA, text: 'Sneaking past block' },
  });
  assert.equal(blockedDmAttempt.status, 403);

  /* ---- 12–22. PIRATE GUILD VERTICAL SLICE, RBAC, VOYAGES, NOTICE BOARD & PERSISTENCE ---- */
  const createGuild = await api<GuildDetail>(port, '/api/community/guilds', {
    method: 'POST',
    token: tokA,
    body: {
      name: 'Golden Compass Syndicate',
      tag: 'GCS',
      emblemId: 'compass_rose',
      motto: 'Every horizon belongs to the bold.',
      description: 'Explorers and naval commanders of the Pirate Assembly.',
      category: 'explorers',
      joinPolicy: 'application',
    },
  });
  assert.equal(createGuild.status, 201);
  const guildId = createGuild.data.guildId;
  assert.equal(createGuild.data.memberCount, 1);
  assert.equal(createGuild.data.members[0].rank, 'guild_master');

  // Client B applies to join -> Client A (Guild Master) accepts
  const applyB = await api<{ joinedImmediately: boolean; application: { applicationId: string } }>(
    port,
    `/api/community/guilds/${guildId}/apply`,
    { method: 'POST', token: tokB, body: { message: 'Ready to navigate the frontier!' } },
  );
  assert.equal(applyB.status, 201);
  assert.equal(applyB.data.joinedImmediately, false);

  const acceptB = await api<GuildDetail>(
    port,
    `/api/community/guilds/${guildId}/applications/${applyB.data.application.applicationId}/review`,
    { method: 'POST', token: tokA, body: { decision: 'accept' } },
  );
  assert.equal(acceptB.status, 200);
  assert.equal(acceptB.data.memberCount, 2);

  // Server-side RBAC check: Client B is Recruit -> MUST be rejected (403) when trying to post notice or promote
  const recruitNoticeDeny = await api(port, `/api/community/guilds/${guildId}/notices`, {
    method: 'POST',
    token: tokB,
    body: { title: 'Unauthorized', message: 'Recruits cannot post notices.' },
  });
  assert.equal(recruitNoticeDeny.status, 403);

  // Promote Client B to Officer -> now Client B CAN publish a guild notice!
  const promoteB = await api<GuildDetail>(port, `/api/community/guilds/${guildId}/members/${idB}/rank`, {
    method: 'PATCH',
    token: tokA,
    body: { rank: 'officer' },
  });
  assert.equal(promoteB.status, 200);
  assert.equal(promoteB.data.members.find((m) => m.playerId === idB)?.rank, 'officer');

  const postNoticeB = await api<GuildDetail>(port, `/api/community/guilds/${guildId}/notices`, {
    method: 'POST',
    token: tokB,
    body: { title: 'Frontier Muster', message: 'All captains gather at The Pirate Assembly at dawn!' },
  });
  assert.equal(postNoticeB.status, 201);
  assert.equal(postNoticeB.data.notices.some((n) => n.title === 'Frontier Muster'), true);

  // Guild Voyage cooperative completion + Guild XP + anti-duplicate reward claim
  const startVoyage = await api<GuildDetail>(port, `/api/community/guilds/${guildId}/voyages`, {
    method: 'POST',
    token: tokB,
    body: { type: 'guild_monster_hunt' }, // targetProgress = 2
  });
  assert.equal(startVoyage.status, 201);
  const voyageId = startVoyage.data.activeVoyages[0].voyageId;

  const contribA = await api<{ completedNow: boolean }>(
    port,
    `/api/community/guilds/${guildId}/voyages/${voyageId}/contribute`,
    { method: 'POST', token: tokA },
  );
  assert.equal(contribA.status, 200);
  assert.equal(contribA.data.completedNow, false);

  const contribB = await api<{ completedNow: boolean; guildXpAwarded: number; guild: GuildDetail }>(
    port,
    `/api/community/guilds/${guildId}/voyages/${voyageId}/contribute`,
    { method: 'POST', token: tokB },
  );
  assert.equal(contribB.status, 200);
  assert.equal(contribB.data.completedNow, true);
  assert.equal(contribB.data.guildXpAwarded, 260);
  assert.equal(contribB.data.guild.xp, 260);

  // Claim voyage reward once succeeds; duplicate claim rejected (409)
  const claimA1 = await api<{ goldAwarded: number }>(
    port,
    `/api/community/guilds/${guildId}/voyages/${voyageId}/claim`,
    { method: 'POST', token: tokA },
  );
  assert.equal(claimA1.status, 200);
  assert.equal(claimA1.data.goldAwarded, 220);

  const claimA2 = await api(port, `/api/community/guilds/${guildId}/voyages/${voyageId}/claim`, {
    method: 'POST',
    token: tokA,
  });
  assert.equal(claimA2.status, 409, 'Duplicate guild voyage reward must be blocked');

  /* ---- 23–26. PARTY + MULTI-CHANNEL REAL-TIME CHAT + UNAUTHORIZED ACCESS REJECTION ---- */
  const createParty = await api<PartyRecord>(port, '/api/community/party', {
    method: 'POST',
    token: tokA,
    body: { name: 'Vanguard Squad' },
  });
  assert.equal(createParty.status, 201);

  const invParty = await api<PartyInviteRecord>(port, '/api/community/party/invite', {
    method: 'POST',
    token: tokA,
    body: { target: idB },
  });
  assert.equal(invParty.status, 201);

  const accParty = await api<{ party: PartyRecord }>(
    port,
    `/api/community/party/invites/${invParty.data.inviteId}/respond`,
    { method: 'POST', token: tokB, body: { action: 'accept' } },
  );
  assert.equal(accParty.status, 200);
  assert.equal(accParty.data.party.members.length, 2);

  // Launch Shared Ocean Session from Party
  const launchParty = await api<{ party: PartyRecord; session: { sessionId: string; inviteCode?: string } }>(
    port,
    '/api/community/party/launch-session',
    { method: 'POST', token: tokA },
  );
  assert.equal(launchParty.status, 201);
  assert.ok(launchParty.data.session.sessionId);

  // Real-time Guild Chat delivered to Client B via /ws/social, NOT to outsider Client C
  const waitGuildB = sockB.waitFor(
    (m): m is Extract<SocialWsServerMessage, { type: 'social:chat_message' }> =>
      m.type === 'social:chat_message' && m.message.channel === 'guild' && m.message.text === 'Set sails for Skull Island!',
  );
  const sendGuildMsg = await api<SocialChatMessage>(port, '/api/community/chat', {
    method: 'POST',
    token: tokA,
    body: { channel: 'guild', text: 'Set sails for Skull Island!' },
  });
  assert.equal(sendGuildMsg.status, 201);
  const recvGuildB = await waitGuildB;
  assert.equal(recvGuildB.message.senderGuildTag, 'GCS');
  assert.equal(
    sockC.inbox.some((m) => m.type === 'social:chat_message' && m.message.channel === 'guild'),
    false,
    'Non-member Client C must NEVER receive Guild Chat',
  );
  // Unauthorized Guild Chat history read by Client C -> 403
  const stealGuildHistory = await api(port, `/api/community/chat?channel=guild&guildId=${guildId}`, {
    token: tokC,
  });
  assert.equal(stealGuildHistory.status, 403);

  // Real-time DM between Friends A and B
  const waitDmB = sockB.waitFor(
    (m): m is Extract<SocialWsServerMessage, { type: 'social:chat_message' }> =>
      m.type === 'social:chat_message' && m.message.channel === 'dm' && m.message.text === 'Meet at Tortuga dock',
  );
  const sendDm = await api<SocialChatMessage>(port, '/api/community/chat', {
    method: 'POST',
    token: tokA,
    body: { channel: 'dm', targetPlayerId: idB, text: 'Meet at Tortuga dock' },
  });
  assert.equal(sendDm.status, 201);
  await waitDmB;

  /* ---- 27–30. LEADERBOARDS (ANTI-MANIPULATION) & COMMUNITY EVENTS ---- */
  // Client score tampering rejected with 403
  const cheatScore = await api(port, '/api/community/leaderboards/submit', {
    method: 'POST',
    token: tokA,
    body: { category: 'top_captains', score: 999999 },
  });
  assert.equal(cheatScore.status, 403, 'Client score manipulation must be rejected');

  // Top Guilds leaderboard includes Golden Compass Syndicate with verified 260 XP
  const guildLb = await api<{ entries: LeaderboardEntry[] }>(
    port,
    '/api/community/leaderboards?category=top_guilds&period=all_time',
  );
  assert.equal(guildLb.status, 200);
  assert.equal(guildLb.data.entries.length, 1);
  assert.equal(guildLb.data.entries[0].score, 260);

  // Community Event enrollment, verified milestone, reward claim, and duplicate prevention
  const enrollRes = await api<CommunityEventView[]>(port, '/api/community/events/great_treasure_race/enroll', {
    method: 'POST',
    token: tokB,
  });
  assert.equal(enrollRes.status, 200);
  // Server-verified gameplay events advance enrolled player's event & leaderboard cleanly
  handle.community.recordVerifiedGameplayEvent(idB, 'treasure_claimed', 2, 'test_verified_ocean');
  const claimEv1 = await api<{ rewardName: string; goldBonus: number }>(
    port,
    '/api/community/events/great_treasure_race/claim',
    { method: 'POST', token: tokB },
  );
  assert.equal(claimEv1.status, 200);
  assert.equal(claimEv1.data.goldBonus, 120);
  const claimEv2 = await api(port, '/api/community/events/great_treasure_race/claim', {
    method: 'POST',
    token: tokB,
  });
  assert.equal(claimEv2.status, 409, 'Duplicate community event reward claim must be blocked');

  const treasureLb = await api<{ entries: LeaderboardEntry[] }>(
    port,
    '/api/community/leaderboards?category=top_treasure&period=weekly',
  );
  assert.equal(treasureLb.status, 200);
  assert.equal(treasureLb.data.entries[0]?.entityId, idB);
  assert.equal(treasureLb.data.entries[0]?.score, 2);

  /* ---- 31–35. SAFETY: MUTE & ABUSE REPORT ---- */
  const muteC = await api(port, '/api/community/safety/mute', {
    method: 'POST',
    token: tokB,
    body: { targetPlayerId: idC, muted: true },
  });
  assert.equal(muteC.status, 200);
  const reportC = await api<{ reportId: string; status: string }>(port, '/api/community/safety/report', {
    method: 'POST',
    token: tokB,
    body: { targetType: 'player', targetId: idC, reason: 'Harassing captains in global harbor chat' },
  });
  assert.equal(reportC.status, 201);
  assert.equal(reportC.data.status, 'pending_review');

  /* ---- 18–20. LEADERSHIP TRANSFER + SERVER RESTART PERSISTENCE CHECK ---- */
  const transferRes = await api<GuildDetail>(port, `/api/community/guilds/${guildId}/transfer-leadership`, {
    method: 'POST',
    token: tokA,
    body: { newLeaderPlayerId: idB },
  });
  assert.equal(transferRes.status, 200);
  assert.equal(transferRes.data.leaderPlayerId, idB);

  // Close sockets & restart server against the exact same tmpDir to verify full persistence!
  for (const s of openSockets) await s.close();
  openSockets.length = 0;
  await handle.stop();

  handle = createOceanServer({
    port: 0,
    host: '127.0.0.1',
    persistToDisk: true,
    dataDir: tmpDir,
    attachFrontend: false,
    tickMs: 50,
  });
  port = await handle.start();

  // Sign back in as Client B and verify guild, leadership, friends, and notices survived restart!
  const reloginB = await api<AuthSessionResponse>(port, '/api/auth/login', {
    method: 'POST',
    body: { username: 'anne_vane', password: 'password123' },
  });
  assert.equal(reloginB.status, 200);
  const tokB2 = reloginB.data.token;

  const myGuildAfter = await api<{ guild: GuildDetail | null }>(port, '/api/community/guilds/mine', {
    token: tokB2,
  });
  assert.equal(myGuildAfter.status, 200);
  assert.ok(myGuildAfter.data.guild, 'Guild must persist across server restart');
  assert.equal(myGuildAfter.data.guild.name, 'Golden Compass Syndicate');
  assert.equal(myGuildAfter.data.guild.leaderPlayerId, idB);
  assert.equal(myGuildAfter.data.guild.xp, 260);
  assert.equal(myGuildAfter.data.guild.notices.some((n) => n.title === 'Frontier Muster'), true);

  const friendsAfter = await api<{ friends: Array<{ playerId: string }> }>(port, '/api/community/friends', {
    token: tokB2,
  });
  assert.equal(friendsAfter.data.friends.some((f) => f.playerId === idA), true, 'Friendship must persist across restart');

  // Remove friend & verify clean removal
  const unfriend = await api(port, `/api/community/friends/${idA}`, { method: 'DELETE', token: tokB2 });
  assert.equal(unfriend.status, 200);

  // Disband guild requires exact confirmation name
  const badDisband = await api(port, `/api/community/guilds/${guildId}/disband`, {
    method: 'POST',
    token: tokB2,
    body: { confirmGuildName: 'Wrong Name' },
  });
  assert.equal(badDisband.status, 400);
  const okDisband = await api<{ disbanded: boolean }>(port, `/api/community/guilds/${guildId}/disband`, {
    method: 'POST',
    token: tokB2,
    body: { confirmGuildName: 'Golden Compass Syndicate' },
  });
  assert.equal(okDisband.status, 200);
  assert.equal(okDisband.data.disbanded, true);
});
