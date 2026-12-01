import type { Express, Request, Response } from 'express';
import type { PlayerAccountProfile } from '../src/shared/multiplayerTypes';
import type {
  AbuseReportTargetType,
  CommunityEventId,
  GuildRank,
  GuildVoyageType,
  LeaderboardCategory,
  LeaderboardPeriod,
  SocialChatChannel,
} from '../src/shared/communityTypes';
import type { CommunityService, SocialResult } from './communityService';

const VALID_LB_CATEGORIES = new Set<string>([
  'top_captains',
  'top_explorers',
  'top_naval',
  'top_treasure',
  'top_traders',
  'top_guilds',
  'top_monster_hunters',
]);

const VALID_LB_PERIODS = new Set<string>(['daily', 'weekly', 'seasonal', 'all_time']);
const VALID_CHAT_CHANNELS = new Set<string>(['global', 'proximity', 'guild', 'dm', 'party']);

function sendResult<T>(res: Response, result: SocialResult<T>, okStatus = 200): void {
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.status(okStatus).json(result.data);
}

export function registerCommunityRoutes(
  app: Express,
  community: CommunityService,
  requireAuth: (req: Request, res: Response) => PlayerAccountProfile | null,
): void {
  /* ======================== 1. CAPTAIN PROFILES ======================== */

  app.get('/api/community/profile/me', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(res, community.getProfileForViewer(actor.playerId, actor.playerId));
  });

  app.get('/api/community/profile/:playerId', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(res, community.getProfileForViewer(req.params.playerId, actor.playerId));
  });

  app.patch('/api/community/profile/me', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(res, community.updateOwnProfile(actor, req.body ?? {}));
  });

  /* ======================== 2. FRIENDS & SEARCH ======================== */

  app.get('/api/community/players/search', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    sendResult(res, community.searchPlayers(actor.playerId, q));
  });

  app.get('/api/community/friends', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    res.json(community.getFriendsAndRequests(actor.playerId));
  });

  app.post('/api/community/friends/request', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    const target = String(req.body?.target ?? '');
    sendResult(res, community.sendFriendRequest(actor, target), 201);
  });

  app.post('/api/community/friends/requests/:requestId/respond', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    const action = req.body?.action;
    if (action !== 'accept' && action !== 'reject' && action !== 'cancel') {
      res.status(400).json({ error: 'Invalid friend request action.' });
      return;
    }
    sendResult(res, community.respondFriendRequest(actor, req.params.requestId, action));
  });

  app.delete('/api/community/friends/:playerId', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(res, community.removeFriend(actor, req.params.playerId));
  });

  /* ======================== 3–8. PIRATE GUILDS ======================== */

  app.get('/api/community/guilds', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const page = Number(req.query.page) || 1;
    const pageSize = Number(req.query.pageSize) || 12;
    res.json(community.listGuilds(q, category, page, pageSize));
  });

  app.get('/api/community/guilds/mine', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    res.json(community.getMyGuildAndInvites(actor.playerId));
  });

  app.get('/api/community/guilds/:guildId', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(res, community.getGuildDetail(req.params.guildId, actor.playerId));
  });

  app.post('/api/community/guilds', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(res, community.createGuild(actor, req.body ?? {}), 201);
  });

  app.patch('/api/community/guilds/:guildId/settings', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(res, community.updateGuildSettings(actor, req.params.guildId, req.body ?? {}));
  });

  app.post('/api/community/guilds/:guildId/apply', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(res, community.applyToGuild(actor, req.params.guildId, req.body?.message), 201);
  });

  app.post('/api/community/guilds/:guildId/applications/:applicationId/review', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    const decision = req.body?.decision;
    if (decision !== 'accept' && decision !== 'reject') {
      res.status(400).json({ error: 'Decision must be accept or reject.' });
      return;
    }
    sendResult(res, community.reviewGuildApplication(actor, req.params.guildId, req.params.applicationId, decision));
  });

  app.post('/api/community/guilds/:guildId/invite', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(res, community.inviteToGuild(actor, req.params.guildId, String(req.body?.target ?? '')), 201);
  });

  app.post('/api/community/guilds/invites/:inviteId/respond', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    const action = req.body?.action;
    if (action !== 'accept' && action !== 'decline') {
      res.status(400).json({ error: 'Action must be accept or decline.' });
      return;
    }
    sendResult(res, community.respondGuildInvite(actor, req.params.inviteId, action));
  });

  app.patch('/api/community/guilds/:guildId/members/:playerId/rank', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(
      res,
      community.changeMemberRank(actor, req.params.guildId, req.params.playerId, req.body?.rank as GuildRank),
    );
  });

  app.delete('/api/community/guilds/:guildId/members/:playerId', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(res, community.removeGuildMember(actor, req.params.guildId, req.params.playerId));
  });

  app.post('/api/community/guilds/:guildId/transfer-leadership', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(
      res,
      community.transferLeadership(actor, req.params.guildId, String(req.body?.newLeaderPlayerId ?? '')),
    );
  });

  app.post('/api/community/guilds/:guildId/leave', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(res, community.leaveGuild(actor, req.params.guildId));
  });

  app.post('/api/community/guilds/:guildId/disband', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(res, community.disbandGuild(actor, req.params.guildId, String(req.body?.confirmGuildName ?? '')));
  });

  app.post('/api/community/guilds/:guildId/notices', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(
      res,
      community.publishGuildNotice(
        actor,
        req.params.guildId,
        String(req.body?.title ?? ''),
        String(req.body?.message ?? ''),
        typeof req.body?.expiresInHours === 'number' ? req.body.expiresInHours : undefined,
      ),
      201,
    );
  });

  app.delete('/api/community/guilds/:guildId/notices/:noticeId', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(res, community.deleteGuildNotice(actor, req.params.guildId, req.params.noticeId));
  });

  app.post('/api/community/guilds/:guildId/voyages', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(res, community.startGuildVoyage(actor, req.params.guildId, req.body?.type as GuildVoyageType), 201);
  });

  app.post('/api/community/guilds/:guildId/voyages/:voyageId/contribute', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(res, community.contributeToGuildVoyage(actor, req.params.guildId, req.params.voyageId));
  });

  app.post('/api/community/guilds/:guildId/voyages/:voyageId/claim', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(res, community.claimGuildVoyageReward(actor, req.params.guildId, req.params.voyageId));
  });

  /* ======================== 10. PARTIES ======================== */

  app.get('/api/community/party', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    res.json(community.getPartyAndInvites(actor.playerId));
  });

  app.post('/api/community/party', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(res, community.createParty(actor, req.body?.name), 201);
  });

  app.post('/api/community/party/invite', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(res, community.inviteToParty(actor, String(req.body?.target ?? '')), 201);
  });

  app.post('/api/community/party/invites/:inviteId/respond', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    const action = req.body?.action;
    if (action !== 'accept' && action !== 'decline') {
      res.status(400).json({ error: 'Action must be accept or decline.' });
      return;
    }
    sendResult(res, community.respondPartyInvite(actor, req.params.inviteId, action));
  });

  app.post('/api/community/party/leave', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(res, community.leaveParty(actor));
  });

  app.post('/api/community/party/kick', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(res, community.kickPartyMember(actor, String(req.body?.targetPlayerId ?? '')));
  });

  app.post('/api/community/party/transfer', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(res, community.transferPartyLeader(actor, String(req.body?.targetPlayerId ?? '')));
  });

  app.post('/api/community/party/launch-session', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(res, community.launchPartyOceanSession(actor), 201);
  });

  /* ======================== 9. SOCIAL CHAT ======================== */

  app.get('/api/community/chat', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    const channel = String(req.query.channel ?? 'global');
    if (!VALID_CHAT_CHANNELS.has(channel)) {
      res.status(400).json({ error: 'Invalid chat channel.' });
      return;
    }
    sendResult(
      res,
      community.getChatHistory(actor, channel as SocialChatChannel, {
        guildId: typeof req.query.guildId === 'string' ? req.query.guildId : undefined,
        partyId: typeof req.query.partyId === 'string' ? req.query.partyId : undefined,
        peerId: typeof req.query.peerId === 'string' ? req.query.peerId : undefined,
        limit: Number(req.query.limit) || 40,
      }),
    );
  });

  app.post('/api/community/chat', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    const channel = String(req.body?.channel ?? '');
    if (!VALID_CHAT_CHANNELS.has(channel)) {
      res.status(400).json({ error: 'Invalid chat channel.' });
      return;
    }
    sendResult(
      res,
      community.sendSocialChat(
        actor,
        channel as SocialChatChannel,
        String(req.body?.text ?? ''),
        typeof req.body?.targetPlayerId === 'string' ? req.body.targetPlayerId : undefined,
      ),
      201,
    );
  });

  /* ======================== 11 & 12. LEADERBOARDS & EVENTS ======================== */

  app.get('/api/community/leaderboards', (req, res) => {
    const cat = String(req.query.category ?? 'top_captains');
    const period = String(req.query.period ?? 'all_time');
    if (!VALID_LB_CATEGORIES.has(cat)) {
      res.status(400).json({ error: 'Invalid leaderboard category.' });
      return;
    }
    if (!VALID_LB_PERIODS.has(period)) {
      res.status(400).json({ error: 'Invalid leaderboard period.' });
      return;
    }
    res.json({
      category: cat,
      period,
      entries: community.getLeaderboard(cat as LeaderboardCategory, period as LeaderboardPeriod),
    });
  });

  // Explicitly rejects client-submitted raw score manipulation
  app.post('/api/community/leaderboards/submit', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    res.status(403).json({
      error:
        'Direct client leaderboard score submission is rejected. Rankings update exclusively from server-verified gameplay events.',
    });
  });

  app.get('/api/community/events', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    res.json({ events: community.getCommunityEvents(actor.playerId) });
  });

  app.post('/api/community/events/:eventId/enroll', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(res, community.enrollCommunityEvent(actor, req.params.eventId as CommunityEventId));
  });

  app.post('/api/community/events/:eventId/contribute', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(res, community.logVerifiedCommunityEventAction(actor, req.params.eventId as CommunityEventId));
  });

  app.post('/api/community/events/:eventId/claim', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(res, community.claimCommunityEventReward(actor, req.params.eventId as CommunityEventId));
  });

  /* ======================== 14. SAFETY & MODERATION ======================== */

  app.get('/api/community/safety', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    res.json(community.getSafetyState(actor.playerId));
  });

  app.post('/api/community/safety/block', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(res, community.blockPlayer(actor, String(req.body?.targetPlayerId ?? '')));
  });

  app.delete('/api/community/safety/block/:playerId', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(res, community.unblockPlayer(actor, req.params.playerId));
  });

  app.post('/api/community/safety/mute', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(
      res,
      community.setMutePlayer(actor, String(req.body?.targetPlayerId ?? ''), Boolean(req.body?.muted)),
    );
  });

  app.post('/api/community/safety/report', (req, res) => {
    const actor = requireAuth(req, res);
    if (!actor) return;
    sendResult(
      res,
      community.submitAbuseReport(
        actor,
        req.body?.targetType as AbuseReportTargetType,
        String(req.body?.targetId ?? ''),
        String(req.body?.reason ?? ''),
        typeof req.body?.excerpt === 'string' ? req.body.excerpt : undefined,
      ),
      201,
    );
  });
}
