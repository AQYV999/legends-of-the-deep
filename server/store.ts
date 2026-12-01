import fs from 'node:fs';
import path from 'node:path';
import type { PlayerAccountProfile } from '../src/shared/multiplayerTypes';

export interface StoredAccountRecord {
  playerId: string;
  username: string;
  usernameLower: string;
  saltHex: string;
  hashHex: string;
  profile: PlayerAccountProfile;
}

export interface PlayerReportRecord {
  reportId: string;
  reporterId: string;
  targetPlayerId: string;
  reason: string;
  timestamp: number;
}

export interface AuditLogEntry {
  timestamp: number;
  category: 'auth' | 'economy' | 'combat' | 'anticheat' | 'moderation';
  playerId: string;
  detail: string;
}

interface PersistedDatabaseSchema {
  schemaVersion: number;
  savedAt: number;
  accounts: Record<string, StoredAccountRecord>;
  reports: PlayerReportRecord[];
  auditLog: AuditLogEntry[];
}

export interface StoreOptions {
  persistToDisk?: boolean;
  dataDir?: string;
}

const DEFAULT_STORE_FILE = 'world-store.json';
const MAX_AUDIT_ENTRIES = 500;
const MAX_REPORT_ENTRIES = 200;

export function createDefaultProfile(
  playerId: string,
  username: string,
  captainName: string,
  isGuest: boolean,
): PlayerAccountProfile {
  const now = Date.now();
  return {
    playerId,
    username,
    captainName,
    isGuest,
    level: 1,
    xp: 0,
    gold: 150,
    planks: 8,
    cannonballs: 28,
    chainShot: 6,
    incendiaryShot: 4,
    heavyShot: 4,
    provisions: 4,
    ownedShipClasses: ['sloop'],
    activeShipClass: 'sloop',
    ownedCosmetics: ['sails_cream', 'hull_oak', 'cannons_iron', 'flag_classic'],
    achievements: [],
    factionReputation: {
      free_sailors: 10,
      royal_navy: 0,
      golden_trade: 5,
      abyssal_order: 0,
    },
    notoriety: 0,
    completedVoyages: [],
    discoveredIslands: ['tortuga'],
    createdAt: now,
    updatedAt: now,
  };
}

export class PersistentWorldStore {
  private readonly persistToDisk: boolean;
  private readonly filePath: string | null;
  private accountsByUsername = new Map<string, StoredAccountRecord>();
  private accountsById = new Map<string, StoredAccountRecord>();
  private reports: PlayerReportRecord[] = [];
  private auditLog: AuditLogEntry[] = [];
  private flushTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(options: StoreOptions = {}) {
    this.persistToDisk = options.persistToDisk ?? true;
    if (this.persistToDisk) {
      const baseRoot = path.resolve(process.cwd());
      const rawDir = options.dataDir ?? process.env.DATA_DIR ?? './data';
      const resolvedDir = path.resolve(baseRoot, rawDir);
      // Confinement check: keep store inside workspace or explicit safe data dir
      if (!resolvedDir.startsWith(baseRoot + path.sep) && resolvedDir !== baseRoot && !path.isAbsolute(rawDir)) {
        throw new Error('Invalid DATA_DIR outside workspace root.');
      }
      fs.mkdirSync(resolvedDir, { recursive: true });
      const resolvedFile = path.resolve(resolvedDir, DEFAULT_STORE_FILE);
      if (!resolvedFile.startsWith(resolvedDir + path.sep)) {
        throw new Error('Invalid store file path.');
      }
      this.filePath = resolvedFile;
      this.loadFromDisk();
    } else {
      this.filePath = null;
    }
  }

  private loadFromDisk(): void {
    if (!this.filePath || !fs.existsSync(this.filePath)) return;
    try {
      const raw = fs.readFileSync(this.filePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<PersistedDatabaseSchema>;
      if (!parsed || typeof parsed !== 'object') return;
      if (parsed.accounts && typeof parsed.accounts === 'object') {
        for (const rec of Object.values(parsed.accounts)) {
          if (!rec || !rec.playerId || !rec.usernameLower || !rec.profile) continue;
          this.accountsByUsername.set(rec.usernameLower, rec);
          this.accountsById.set(rec.playerId, rec);
        }
      }
      if (Array.isArray(parsed.reports)) {
        this.reports = parsed.reports.slice(-MAX_REPORT_ENTRIES);
      }
      if (Array.isArray(parsed.auditLog)) {
        this.auditLog = parsed.auditLog.slice(-MAX_AUDIT_ENTRIES);
      }
    } catch {
      // Corrupt store file starts cleanly rather than crashing server boot
    }
  }

  public scheduleFlush(): void {
    if (!this.persistToDisk || !this.filePath) return;
    if (this.flushTimer) return;
    this.flushTimer = setTimeout(() => {
      this.flushTimer = null;
      this.flushSync();
    }, 350);
  }

  public flushSync(): void {
    if (!this.persistToDisk || !this.filePath) return;
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    const payload: PersistedDatabaseSchema = {
      schemaVersion: 1,
      savedAt: Date.now(),
      accounts: Object.fromEntries(this.accountsByUsername.entries()),
      reports: this.reports.slice(-MAX_REPORT_ENTRIES),
      auditLog: this.auditLog.slice(-MAX_AUDIT_ENTRIES),
    };
    const tmpPath = `${this.filePath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2), 'utf8');
    fs.renameSync(tmpPath, this.filePath);
  }

  public getAccountByUsername(username: string): StoredAccountRecord | null {
    return this.accountsByUsername.get(username.trim().toLowerCase()) ?? null;
  }

  public getAccountById(playerId: string): StoredAccountRecord | null {
    return this.accountsById.get(playerId) ?? null;
  }

  public listAllAccountProfiles(): PlayerAccountProfile[] {
    const out: PlayerAccountProfile[] = [];
    for (const rec of this.accountsById.values()) {
      out.push({ ...rec.profile });
    }
    return out;
  }

  public createAccount(record: StoredAccountRecord): void {
    this.accountsByUsername.set(record.usernameLower, record);
    this.accountsById.set(record.playerId, record);
    this.flushSync();
  }

  public saveProfile(profile: PlayerAccountProfile): void {
    if (profile.isGuest) return; // Guest accounts are intentionally ephemeral
    const existing = this.accountsById.get(profile.playerId);
    if (!existing) return;
    existing.profile = {
      ...profile,
      updatedAt: Date.now(),
    };
    this.scheduleFlush();
  }

  public addReport(report: PlayerReportRecord): void {
    this.reports.push(report);
    if (this.reports.length > MAX_REPORT_ENTRIES) {
      this.reports = this.reports.slice(-MAX_REPORT_ENTRIES);
    }
    this.scheduleFlush();
  }

  public addAudit(entry: Omit<AuditLogEntry, 'timestamp'>): void {
    this.auditLog.push({ ...entry, timestamp: Date.now() });
    if (this.auditLog.length > MAX_AUDIT_ENTRIES) {
      this.auditLog = this.auditLog.slice(-MAX_AUDIT_ENTRIES);
    }
    this.scheduleFlush();
  }

  public getAuditLog(limit = 50): AuditLogEntry[] {
    return this.auditLog.slice(-limit);
  }

  public getReportCount(): number {
    return this.reports.length;
  }
}
