import { GAME_VERSION_INFO } from './version';

export type DiagnosticSeverity = 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL';

export type DiagnosticCategory =
  | 'init'
  | 'webgl'
  | 'save'
  | 'network'
  | 'auth'
  | 'asset'
  | 'state'
  | 'performance';

export interface DiagnosticEvent {
  id: string;
  timestamp: string;
  severity: DiagnosticSeverity;
  category: DiagnosticCategory;
  code: string;
  message: string;
  context?: Record<string, string | number | boolean>;
}

const MAX_DIAGNOSTIC_EVENTS = 120;
const DEDUP_COOLDOWN_MS = 4000;

const BLOCKED_CONTEXT_KEYS = new Set([
  'token',
  'password',
  'authorization',
  'secret',
  'cookie',
  'email',
  'adminKey',
  'adminToken',
  'playtestInviteCode',
]);

function sanitizeContext(
  raw?: Record<string, unknown>,
): Record<string, string | number | boolean> | undefined {
  if (!raw) return undefined;
  const clean: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(raw)) {
    const lower = k.toLowerCase();
    if (
      BLOCKED_CONTEXT_KEYS.has(k) ||
      lower.includes('token') ||
      lower.includes('secret') ||
      lower.includes('password')
    ) {
      continue;
    }
    if (typeof v === 'string') {
      clean[k] = v.slice(0, 140);
    } else if (typeof v === 'number' && Number.isFinite(v)) {
      clean[k] = Math.round(v * 100) / 100;
    } else if (typeof v === 'boolean') {
      clean[k] = v;
    }
  }
  return Object.keys(clean).length > 0 ? clean : undefined;
}

export class GameDiagnosticsLogger {
  private events: DiagnosticEvent[] = [];
  private lastCodeTimestamps = new Map<string, number>();
  private counter = 0;

  public record(
    severity: DiagnosticSeverity,
    category: DiagnosticCategory,
    code: string,
    message: string,
    context?: Record<string, unknown>,
    nowMs = Date.now(),
  ): DiagnosticEvent | null {
    const dedupKey = `${category}:${code}`;
    if (severity !== 'CRITICAL') {
      const prev = this.lastCodeTimestamps.get(dedupKey);
      if (prev !== undefined && nowMs - prev < DEDUP_COOLDOWN_MS) {
        return null;
      }
      this.lastCodeTimestamps.set(dedupKey, nowMs);
    }

    this.counter += 1;
    const ev: DiagnosticEvent = {
      id: `diag_${this.counter}`,
      timestamp: new Date(nowMs).toISOString(),
      severity,
      category,
      code: code.slice(0, 48),
      message: message.slice(0, 220),
      context: sanitizeContext(context),
    };

    this.events.push(ev);
    if (this.events.length > MAX_DIAGNOSTIC_EVENTS) {
      this.events = this.events.slice(-MAX_DIAGNOSTIC_EVENTS);
    }
    return ev;
  }

  public getEvents(): DiagnosticEvent[] {
    return [...this.events];
  }

  public getErrorCount(): number {
    return this.events.filter((e) => e.severity === 'ERROR' || e.severity === 'CRITICAL').length;
  }

  public getSummaryByCategory(): Record<
    DiagnosticCategory,
    { info: number; warn: number; error: number }
  > {
    const summary: Record<DiagnosticCategory, { info: number; warn: number; error: number }> = {
      init: { info: 0, warn: 0, error: 0 },
      webgl: { info: 0, warn: 0, error: 0 },
      save: { info: 0, warn: 0, error: 0 },
      network: { info: 0, warn: 0, error: 0 },
      auth: { info: 0, warn: 0, error: 0 },
      asset: { info: 0, warn: 0, error: 0 },
      state: { info: 0, warn: 0, error: 0 },
      performance: { info: 0, warn: 0, error: 0 },
    };
    for (const ev of this.events) {
      if (ev.severity === 'INFO') summary[ev.category].info += 1;
      else if (ev.severity === 'WARNING') summary[ev.category].warn += 1;
      else summary[ev.category].error += 1;
    }
    return summary;
  }

  public clear(): void {
    this.events = [];
    this.lastCodeTimestamps.clear();
  }

  public exportSafeJson(): string {
    const counts: Record<DiagnosticSeverity, number> = {
      INFO: 0,
      WARNING: 0,
      ERROR: 0,
      CRITICAL: 0,
    };
    for (const ev of this.events) {
      counts[ev.severity] += 1;
    }
    return JSON.stringify(
      {
        version: GAME_VERSION_INFO.version,
        releaseStage: GAME_VERSION_INFO.releaseStage,
        exportedAt: new Date().toISOString(),
        eventCount: this.events.length,
        counts,
        categorySummary: this.getSummaryByCategory(),
        events: this.events,
      },
      null,
      2,
    );
  }
}

export const gameDiagnostics = new GameDiagnosticsLogger();
