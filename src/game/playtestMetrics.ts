import { GAME_VERSION_INFO } from './version';

export type PlaytestMilestoneKind =
  | 'new_game_started'
  | 'onboarding_step_completed'
  | 'onboarding_completed'
  | 'onboarding_skipped'
  | 'first_ship_boarded'
  | 'first_ocean_voyage'
  | 'first_treasure_found'
  | 'first_naval_battle'
  | 'first_underwater_dive'
  | 'quest_completed'
  | 'save_success'
  | 'save_failure'
  | 'handbook_opened'
  | 'feedback_submitted'
  | 'bug_report_submitted';

export interface PlaytestMetricEvent {
  id: number;
  kind: PlaytestMilestoneKind;
  timestamp: string;
  detail?: string;
  version: string;
}

export const PLAYTEST_METRICS_STORAGE_KEY = 'legends_of_the_deep_playtest_metrics_v1';
const MAX_LOCAL_METRIC_EVENTS = 160;

export class PlaytestMetricsRecorder {
  private enabled = true;
  private events: PlaytestMetricEvent[] = [];
  private nextId = 1;
  private onceRecorded = new Set<string>();

  constructor(loadExisting = true) {
    if (loadExisting) {
      this.loadFromStorage();
    }
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public record(kind: PlaytestMilestoneKind, detail?: string, onceKey?: string): boolean {
    if (!this.enabled) return false;
    if (onceKey && this.onceRecorded.has(onceKey)) return false;
    if (onceKey) this.onceRecorded.add(onceKey);

    const ev: PlaytestMetricEvent = {
      id: this.nextId++,
      kind,
      timestamp: new Date().toISOString(),
      detail: detail ? detail.replace(/[\r\n]+/g, ' ').slice(0, 120) : undefined,
      version: GAME_VERSION_INFO.version,
    };
    this.events.push(ev);
    if (this.events.length > MAX_LOCAL_METRIC_EVENTS) {
      this.events = this.events.slice(-MAX_LOCAL_METRIC_EVENTS);
    }
    this.persistToStorage();
    return true;
  }

  public getEvents(): PlaytestMetricEvent[] {
    return [...this.events];
  }

  public getSummaryCounts(): Partial<Record<PlaytestMilestoneKind, number>> {
    const counts: Partial<Record<PlaytestMilestoneKind, number>> = {};
    for (const ev of this.events) {
      counts[ev.kind] = (counts[ev.kind] ?? 0) + 1;
    }
    return counts;
  }

  public clear(): void {
    this.events = [];
    this.onceRecorded.clear();
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(PLAYTEST_METRICS_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors cleanly
    }
  }

  public exportJson(): string {
    return JSON.stringify(
      {
        storageScope: 'local_only',
        privacyNote: 'Anonymous gameplay milestones only. No personal data, IP, or credentials collected.',
        version: GAME_VERSION_INFO.version,
        exportedAt: new Date().toISOString(),
        summary: this.getSummaryCounts(),
        events: this.events,
      },
      null,
      2,
    );
  }

  private loadFromStorage(): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      const raw = window.localStorage.getItem(PLAYTEST_METRICS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return;
      this.events = parsed.slice(-MAX_LOCAL_METRIC_EVENTS);
      const maxId = this.events.reduce((m, e) => Math.max(m, typeof e.id === 'number' ? e.id : 0), 0);
      this.nextId = maxId + 1;
    } catch {
      this.events = [];
    }
  }

  private persistToStorage(): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      window.localStorage.setItem(
        PLAYTEST_METRICS_STORAGE_KEY,
        JSON.stringify(this.events.slice(-MAX_LOCAL_METRIC_EVENTS)),
      );
    } catch {
      // Ignore storage quota errors
    }
  }
}

export const playtestMetrics = new PlaytestMetricsRecorder();
