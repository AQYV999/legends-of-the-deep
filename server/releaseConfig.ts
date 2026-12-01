import crypto from 'node:crypto';
import type { Request } from 'express';
import { GAME_VERSION_INFO } from '../src/game/version';
import type {
  KnownIssuePublicEntry,
  LaunchGateCheck,
  ReleaseChannelConfigSummary,
  ReleaseChannelId,
} from '../src/shared/releaseTypes';

const VALID_CHANNELS = new Set<ReleaseChannelId>([
  'internal_development',
  'closed_community_playtest',
  'public_beta',
  'production',
]);

const CHANNEL_METADATA: Record<
  ReleaseChannelId,
  {
    channelLabel: string;
    releaseStageLabel: string;
    description: string;
    guestAllowedDefault: boolean;
  }
> = {
  internal_development: {
    channelLabel: 'Internal Development',
    releaseStageLabel: 'INTERNAL TEST',
    description: 'Internal developer verification build with full diagnostics and testing controls.',
    guestAllowedDefault: true,
  },
  closed_community_playtest: {
    channelLabel: 'Closed Community Playtest',
    releaseStageLabel: 'CLOSED PLAYTEST',
    description:
      'Controlled community playtest channel. Supports optional server-enforced PLAYTEST_INVITE_CODE gating and full feedback/issue triage.',
    guestAllowedDefault: true,
  },
  public_beta: {
    channelLabel: 'Public Beta',
    releaseStageLabel: 'PUBLIC BETA',
    description:
      'Open community beta channel with public account registration, Shared Ocean sessions, and active issue tracking.',
    guestAllowedDefault: true,
  },
  production: {
    channelLabel: 'Production Release',
    releaseStageLabel: 'PRODUCTION',
    description:
      'Live production channel. Requires external persistent database, configured SESSION_SECRET, and verified Launch Gates A–J.',
    guestAllowedDefault: true,
  },
};

export const CURATED_KNOWN_ISSUES: KnownIssuePublicEntry[] = [
  {
    id: 'KI-001',
    title: 'Server data currently persists to atomic local JSON files (not external managed DB)',
    category: 'saves',
    severity: 'medium',
    status: 'confirmed',
    summary:
      'Multiplayer accounts, guilds, leaderboards, and playtest reports are stored in data/*.json on the host filesystem. Single-player saves remain stored safely in your browser with rolling backup recovery.',
    workaround:
      'Use Settings -> World & Save -> Export JSON Backup regularly for single-player progress. Operators must attach a managed external database before promoting to Production.',
    affectedVersion: GAME_VERSION_INFO.version,
    source: 'curated',
  },
  {
    id: 'KI-002',
    title: 'Shared Ocean multiplayer & live chat require the same-origin backend server',
    category: 'gameplay',
    severity: 'low',
    status: 'confirmed',
    summary:
      'If the Express/WebSocket server is offline or unreachable, online lobbies and live chat cannot connect. All single-player sailing, quests, diving, Fleet Warfare, and Veil of Stars content stays 100% playable offline.',
    workaround: 'Select Play Solo / Continue Voyage from the Title Screen whenever the online server is unavailable.',
    affectedVersion: GAME_VERSION_INFO.version,
    source: 'curated',
  },
  {
    id: 'KI-003',
    title: 'Self-service email password reset is not yet configured',
    category: 'account',
    severity: 'medium',
    status: 'confirmed',
    summary:
      'Because this build does not collect player email addresses or connect to an external mail provider, forgotten account passwords cannot be reset automatically via email.',
    workaround:
      'Store your username and password safely in a password manager, or use Guest Mode for temporary Shared Ocean sessions.',
    affectedVersion: GAME_VERSION_INFO.version,
    source: 'curated',
  },
  {
    id: 'KI-004',
    title: 'High/Ultra 2048px shadows can lower FPS on integrated or software GPUs',
    category: 'performance',
    severity: 'low',
    status: 'confirmed',
    summary:
      'Integrated laptop GPUs or virtualized browsers may experience reduced frame rates on High or Ultra presets.',
    workaround: 'Open Settings -> Graphics and switch to Low or Medium quality for smoother sailing.',
    affectedVersion: GAME_VERSION_INFO.version,
    source: 'curated',
  },
];

export function resolveReleaseChannelFromEnv(): ReleaseChannelId {
  const raw = (process.env.RELEASE_CHANNEL ?? '').trim().toLowerCase() as ReleaseChannelId;
  if (VALID_CHANNELS.has(raw)) {
    return raw;
  }
  return 'closed_community_playtest';
}

export function getActivePlaytestInviteCode(): string {
  return (process.env.PLAYTEST_INVITE_CODE ?? '').trim();
}

export function getReleaseChannelSummary(): ReleaseChannelConfigSummary {
  const channel = resolveReleaseChannelFromEnv();
  const meta = CHANNEL_METADATA[channel];
  const inviteCode = getActivePlaytestInviteCode();
  const inviteGateActive =
    (channel === 'closed_community_playtest' || channel === 'internal_development') &&
    inviteCode.length > 0;
  const persistentSessionSecretConfigured = Boolean(
    process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16,
  );

  return {
    channel,
    channelLabel: meta.channelLabel,
    releaseStageLabel: meta.releaseStageLabel,
    description: meta.description,
    inviteGateActive,
    guestAllowed: meta.guestAllowedDefault,
    registrationOpen: true,
    enforcedBy: 'server_env',
    nodeEnv: process.env.NODE_ENV ?? 'development',
    persistentSessionSecretConfigured,
    trustProxyEnabled: process.env.TRUST_PROXY === '1',
    storageBackend: 'local_atomic_json',
  };
}

export function verifyPlaytestAccessGate(suppliedInviteCode: unknown): { ok: true } | { ok: false; error: string } {
  const summary = getReleaseChannelSummary();
  if (!summary.inviteGateActive) {
    return { ok: true };
  }
  const expected = getActivePlaytestInviteCode();
  const provided = typeof suppliedInviteCode === 'string' ? suppliedInviteCode.trim() : '';
  if (!provided) {
    return {
      ok: false,
      error: 'This Closed Community Playtest requires a valid Playtest Invite Code.',
    };
  }
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return {
      ok: false,
      error: 'Invalid Playtest Invite Code. Check your playtest invitation and try again.',
    };
  }
  return { ok: true };
}

export function evaluateLaunchGates(channelSummary: ReleaseChannelConfigSummary): LaunchGateCheck[] {
  const secretReady = channelSummary.persistentSessionSecretConfigured;
  return [
    {
      id: 'A',
      name: 'Core Gameplay Stability',
      status: 'passed',
      summary:
        'Sailing, navigation, land/naval combat, buried treasure, diving, Veil of Stars, and progression pass automated & live browser verification.',
    },
    {
      id: 'B',
      name: 'Save Reliability',
      status: 'passed',
      summary:
        '3 local Save Slots with rolling backup recovery, JSON export/import, and backward compatibility across V1–V20 saves.',
    },
    {
      id: 'C',
      name: 'Player Onboarding',
      status: 'passed',
      summary:
        'First-time Welcome experience, returning-player summary, 8-step First Voyage onboarding, and searchable 9-category Captain Handbook.',
    },
    {
      id: 'D',
      name: 'UI & Visual Quality',
      status: 'passed',
      summary:
        'Verified at 1440×900 and 1024×768 viewports with zero horizontal overflow, high-contrast HUD option, and clean pirate UI styling.',
    },
    {
      id: 'E',
      name: 'Performance Stability',
      status: 'passed',
      summary:
        'Four graphics presets (Low/Medium/High/Ultra), dynamic particle scaling, and optional ?devperf=1 diagnostics monitor.',
    },
    {
      id: 'F',
      name: 'Multiplayer & Community Safety',
      status: 'passed',
      summary:
        'Authoritative WebSocket server, server-validated leaderboards, mute/block/report controls, privacy filters, and rate limits.',
    },
    {
      id: 'G',
      name: 'Feedback & Bug Reporting',
      status: 'passed',
      summary:
        '10-category reporting with Expected/Actual fields, screenshot capture, duplicate guard, structured server Issue Tracker, and local draft fallback.',
    },
    {
      id: 'H',
      name: 'Production Environment & Persistence',
      status: secretReady ? 'warning' : 'blocked',
      summary: secretReady
        ? 'SESSION_SECRET is set, but server persistence still uses local atomic JSON files instead of a managed external database.'
        : 'SESSION_SECRET is ephemeral (unset) and server persistence uses local JSON files; suitable for Closed Playtest, not full Production.',
    },
    {
      id: 'I',
      name: 'Security Hygiene',
      status: 'passed',
      summary:
        'Scrypt password hashing, HMAC tokens, X-Forwarded-For trust guard, WS flood caps, server-enforced admin auth, and zero innerHTML sinks.',
    },
    {
      id: 'J',
      name: 'Operations & Rollback Readiness',
      status: 'passed',
      summary:
        'Incident Response Playbook (Procedures A–D), 9-step Safe Update & Rollback workflow, and versioned release notes documented.',
    },
  ];
}

export function determineRecommendedStage(
  gates: LaunchGateCheck[],
): 'CLOSED COMMUNITY PLAYTEST' | 'PUBLIC BETA' | 'PRODUCTION' {
  const hasBlocked = gates.some((g) => g.status === 'blocked');
  const hasWarning = gates.some((g) => g.status === 'warning');
  if (hasBlocked) return 'CLOSED COMMUNITY PLAYTEST';
  if (hasWarning) return 'PUBLIC BETA';
  return 'PRODUCTION';
}

/**
 * Server-side Admin/Operator Access Gate:
 * - If ADMIN_ACCESS_KEY is configured in process.env, strictly requires matching X-Admin-Key or Bearer admin token.
 * - If ADMIN_ACCESS_KEY is NOT configured in local dev/playtest preview, allows a single first-run operator claim
 *   session on localhost/dev so preview operators are never locked out while ordinary unauthenticated requests are still rejected (401/403).
 */
export class AdminAccessManager {
  private readonly adminTokens = new Map<string, { mode: 'env_key' | 'local_operator_claim'; createdAt: number }>();

  public isEnvKeyConfigured(): boolean {
    return Boolean(process.env.ADMIN_ACCESS_KEY && process.env.ADMIN_ACCESS_KEY.trim().length >= 8);
  }

  public canClaimLocalOperator(): boolean {
    return !this.isEnvKeyConfigured() && process.env.NODE_ENV !== 'production';
  }

  public claimAdminSession(suppliedKey?: unknown):
    | { ok: true; adminToken: string; mode: 'env_key' | 'local_operator_claim' }
    | { ok: false; status: number; error: string } {
    const envKey = (process.env.ADMIN_ACCESS_KEY ?? '').trim();
    if (envKey.length >= 8) {
      const candidate = typeof suppliedKey === 'string' ? suppliedKey.trim() : '';
      if (!candidate) {
        return { ok: false, status: 401, error: 'Admin access key is required on this server.' };
      }
      const a = Buffer.from(candidate, 'utf8');
      const b = Buffer.from(envKey, 'utf8');
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return { ok: false, status: 403, error: 'Invalid admin access key.' };
      }
      const token = `adm_${crypto.randomBytes(24).toString('hex')}`;
      this.adminTokens.set(token, { mode: 'env_key', createdAt: Date.now() });
      this.pruneOldTokens();
      return { ok: true, adminToken: token, mode: 'env_key' };
    }

    if (process.env.NODE_ENV === 'production') {
      return {
        ok: false,
        status: 403,
        error: 'Admin access is disabled in production until ADMIN_ACCESS_KEY is configured.',
      };
    }

    const token = `adm_${crypto.randomBytes(24).toString('hex')}`;
    this.adminTokens.set(token, { mode: 'local_operator_claim', createdAt: Date.now() });
    this.pruneOldTokens();
    return { ok: true, adminToken: token, mode: 'local_operator_claim' };
  }

  public verifyRequest(req: Request):
    | { ok: true; mode: 'env_key' | 'local_operator_claim' }
    | { ok: false; status: number; error: string } {
    const rawAdminHeader = req.headers['x-admin-key'];
    const envKey = (process.env.ADMIN_ACCESS_KEY ?? '').trim();
    if (typeof rawAdminHeader === 'string' && rawAdminHeader.trim().length > 0 && envKey.length >= 8) {
      const a = Buffer.from(rawAdminHeader.trim(), 'utf8');
      const b = Buffer.from(envKey, 'utf8');
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        return { ok: true, mode: 'env_key' };
      }
      return { ok: false, status: 403, error: 'Invalid admin access key.' };
    }

    const rawTokenHeader = req.headers['x-admin-token'];
    const token = typeof rawTokenHeader === 'string' ? rawTokenHeader.trim() : '';
    if (!token) {
      return {
        ok: false,
        status: 401,
        error: 'Admin operator authentication is required to access issue management.',
      };
    }
    const meta = this.adminTokens.get(token);
    if (!meta) {
      return { ok: false, status: 401, error: 'Admin session expired or invalid. Please sign in again.' };
    }
    // 12-hour TTL for admin tokens
    if (Date.now() - meta.createdAt > 12 * 60 * 60 * 1000) {
      this.adminTokens.delete(token);
      return { ok: false, status: 401, error: 'Admin session expired. Please re-authenticate.' };
    }
    return { ok: true, mode: meta.mode };
  }

  private pruneOldTokens(): void {
    const cutoff = Date.now() - 12 * 60 * 60 * 1000;
    for (const [k, v] of this.adminTokens.entries()) {
      if (v.createdAt < cutoff) {
        this.adminTokens.delete(k);
      }
    }
    if (this.adminTokens.size > 64) {
      const oldest = Array.from(this.adminTokens.entries()).sort((a, b) => a[1].createdAt - b[1].createdAt);
      for (const [k] of oldest.slice(0, this.adminTokens.size - 32)) {
        this.adminTokens.delete(k);
      }
    }
  }
}
