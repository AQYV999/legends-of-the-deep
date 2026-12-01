import crypto from 'node:crypto';
import type { AuthSessionResponse, PlayerAccountProfile } from '../src/shared/multiplayerTypes';
import { createDefaultProfile, type PersistentWorldStore } from './store';

interface ActiveSessionToken {
  playerId: string;
  isGuest: boolean;
  expiresAt: number;
}

const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const USERNAME_RE = /^[a-zA-Z0-9_-]{3,20}$/;

export const GUEST_LIMITATIONS_NOTICE =
  'Guest Session: Playable across all multiplayer oceans, but gold, rank, and discoveries are NOT saved after you log out or disconnect. Register a free account to persist your Captain profile.';

function sanitizeCaptainName(input: string): string {
  const cleaned = input
    .replace(/[<>&"'`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24);
  return cleaned.length >= 2 ? cleaned : 'Sea Wanderer';
}

export class AuthService {
  private readonly store: PersistentWorldStore;
  private readonly signingSecret: Buffer;
  private readonly activeTokens = new Map<string, ActiveSessionToken>();
  private readonly guestProfiles = new Map<string, PlayerAccountProfile>();
  private readonly rateHits = new Map<string, number[]>();

  constructor(store: PersistentWorldStore) {
    this.store = store;
    const envSecret = process.env.SESSION_SECRET?.trim();
    this.signingSecret = envSecret && envSecret.length >= 16
      ? Buffer.from(envSecret, 'utf8')
      : crypto.randomBytes(32);
  }

  public checkRateLimit(key: string, maxRequests = 20, windowMs = 60_000): boolean {
    const now = Date.now();
    // Periodically prune expired keys so rotating client keys cannot exhaust memory
    if (this.rateHits.size > 500) {
      for (const [k, timestamps] of this.rateHits.entries()) {
        const recent = timestamps.filter((t) => now - t < windowMs);
        if (recent.length === 0) {
          this.rateHits.delete(k);
        } else {
          this.rateHits.set(k, recent);
        }
      }
    }
    const hits = (this.rateHits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (hits.length >= maxRequests) {
      this.rateHits.set(key, hits);
      return false;
    }
    hits.push(now);
    this.rateHits.set(key, hits);
    return true;
  }

  private hashPassword(password: string, saltHex: string): string {
    return crypto.scryptSync(password, saltHex, 64).toString('hex');
  }

  private issueToken(playerId: string, isGuest: boolean): string {
    const nonce = crypto.randomBytes(18).toString('base64url');
    const payload = `${playerId}.${nonce}`;
    const sig = crypto
      .createHmac('sha256', this.signingSecret)
      .update(payload)
      .digest('base64url');
    const token = `${payload}.${sig}`;
    this.activeTokens.set(token, {
      playerId,
      isGuest,
      expiresAt: Date.now() + SESSION_TTL_MS,
    });
    return token;
  }

  public register(
    usernameRaw: string,
    passwordRaw: string,
    captainNameRaw?: string,
  ): { ok: true; data: AuthSessionResponse } | { ok: false; error: string } {
    const username = String(usernameRaw ?? '').trim();
    const password = String(passwordRaw ?? '');
    if (!USERNAME_RE.test(username)) {
      return {
        ok: false,
        error: 'Username must be 3–20 characters (letters, numbers, underscores, or hyphens).',
      };
    }
    if (password.length < 6 || password.length > 72) {
      return { ok: false, error: 'Password must be between 6 and 72 characters.' };
    }
    if (this.store.getAccountByUsername(username)) {
      return { ok: false, error: 'That username is already registered. Choose another or sign in.' };
    }

    const playerId = `ply_${crypto.randomBytes(8).toString('hex')}`;
    const saltHex = crypto.randomBytes(16).toString('hex');
    const hashHex = this.hashPassword(password, saltHex);
    const captainName = sanitizeCaptainName(captainNameRaw || `Capt. ${username}`);
    const profile = createDefaultProfile(playerId, username, captainName, false);

    this.store.createAccount({
      playerId,
      username,
      usernameLower: username.toLowerCase(),
      saltHex,
      hashHex,
      profile,
    });
    this.store.addAudit({
      category: 'auth',
      playerId,
      detail: `Registered captain account "${username}"`,
    });

    const token = this.issueToken(playerId, false);
    return { ok: true, data: { token, profile: { ...profile } } };
  }

  public login(
    usernameRaw: string,
    passwordRaw: string,
  ): { ok: true; data: AuthSessionResponse } | { ok: false; error: string } {
    const username = String(usernameRaw ?? '').trim();
    const password = String(passwordRaw ?? '');
    const rec = this.store.getAccountByUsername(username);
    if (!rec) {
      return { ok: false, error: 'Invalid username or password.' };
    }

    const computedHex = this.hashPassword(password, rec.saltHex);
    const expectedBuf = Buffer.from(rec.hashHex, 'hex');
    const computedBuf = Buffer.from(computedHex, 'hex');
    if (
      expectedBuf.length !== computedBuf.length ||
      !crypto.timingSafeEqual(expectedBuf, computedBuf)
    ) {
      this.store.addAudit({
        category: 'auth',
        playerId: rec.playerId,
        detail: `Failed password attempt for "${rec.username}"`,
      });
      return { ok: false, error: 'Invalid username or password.' };
    }

    const token = this.issueToken(rec.playerId, false);
    return { ok: true, data: { token, profile: { ...rec.profile } } };
  }

  public createGuestSession(captainNameRaw?: string): AuthSessionResponse {
    const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    const playerId = `gst_${crypto.randomBytes(6).toString('hex')}`;
    const username = `guest_${suffix}`;
    const captainName = sanitizeCaptainName(captainNameRaw || `Deckhand ${suffix}`);
    const profile = createDefaultProfile(playerId, username, captainName, true);
    this.guestProfiles.set(playerId, profile);
    const token = this.issueToken(playerId, true);
    return {
      token,
      profile: { ...profile },
      guestNotice: GUEST_LIMITATIONS_NOTICE,
    };
  }

  public verifyToken(tokenRaw: string | null | undefined): PlayerAccountProfile | null {
    if (!tokenRaw || typeof tokenRaw !== 'string') return null;
    const token = tokenRaw.trim();
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [playerId, nonce, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', this.signingSecret)
      .update(`${playerId}.${nonce}`)
      .digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }

    const session = this.activeTokens.get(token);
    if (!session || session.expiresAt < Date.now()) {
      this.activeTokens.delete(token);
      return null;
    }

    if (session.isGuest) {
      const gp = this.guestProfiles.get(session.playerId);
      return gp ? { ...gp } : null;
    }
    const rec = this.store.getAccountById(session.playerId);
    return rec ? { ...rec.profile } : null;
  }

  public getLiveProfileRef(playerId: string): PlayerAccountProfile | null {
    const gp = this.guestProfiles.get(playerId);
    if (gp) return gp;
    const rec = this.store.getAccountById(playerId);
    return rec ? rec.profile : null;
  }

  public persistProfile(profile: PlayerAccountProfile): void {
    if (profile.isGuest) {
      this.guestProfiles.set(profile.playerId, profile);
    } else {
      this.store.saveProfile(profile);
    }
  }

  public logout(tokenRaw: string | null | undefined): void {
    if (!tokenRaw) return;
    const session = this.activeTokens.get(tokenRaw.trim());
    this.activeTokens.delete(tokenRaw.trim());
    if (session?.isGuest) {
      this.guestProfiles.delete(session.playerId);
    }
  }
}
