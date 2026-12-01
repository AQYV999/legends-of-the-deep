import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  IssueSeverity,
  IssueStatus,
  KnownIssuePublicEntry,
  PublicChangeExplanation,
  ReportCategoryId,
  StructuredIssueRecord,
} from '../src/shared/releaseTypes';

export type FeedbackCategory = ReportCategoryId;
export type BugSeverity = IssueSeverity;

export interface StoredFeedbackEntry {
  id: string;
  receivedAt: string;
  category: FeedbackCategory;
  rating: number | null;
  message: string;
  version: string;
  location: string;
  graphicsPreset: string;
}

export interface StoredBugReportEntry {
  id: string;
  issueId: string;
  receivedAt: string;
  title: string;
  category: FeedbackCategory;
  severity: BugSeverity;
  description: string;
  reproductionSteps: string;
  expectedResult: string;
  actualResult: string;
  version: string;
  location: string;
  region: string;
  controlMode: string;
  viewport: string;
  graphicsPreset: string;
  hasScreenshot: boolean;
  screenshotDataUrl?: string;
}

interface PersistedReportFile {
  schemaVersion: 2;
  updatedAt: string;
  feedback: StoredFeedbackEntry[];
  bugReports: StoredBugReportEntry[];
  issues: StructuredIssueRecord[];
}

export interface ReportStoreOptions {
  persistToDisk?: boolean;
  dataDir?: string;
}

const REPORT_FILE_NAME = 'playtest-reports.json';
const MAX_FEEDBACK_ENTRIES = 300;
const MAX_BUG_REPORT_ENTRIES = 200;
const MAX_ISSUES = 300;
const MAX_SCREENSHOT_BYTES = 320_000;
const DUPLICATE_WINDOW_MS = 60_000;

const ALLOWED_REPORT_CATEGORIES = new Set<FeedbackCategory>([
  'gameplay',
  'visuals',
  'performance',
  'controls',
  'quests',
  'ships',
  'combat',
  'saves',
  'audio',
  'suggestion',
  // V17 backward compatibility
  'ui_ux',
  'visuals_audio',
  'quest_progression',
]);

const ALLOWED_BUG_SEVERITIES = new Set<BugSeverity>(['low', 'medium', 'high', 'critical']);

const ALLOWED_ISSUE_STATUSES = new Set<IssueStatus>([
  'new',
  'under_review',
  'confirmed',
  'planned',
  'in_progress',
  'fixed',
  'verified',
  'declined',
  'closed',
]);

function cleanText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function validateScreenshotDataUrl(raw: unknown): { ok: true; value?: string } | { ok: false; error: string } {
  if (raw === undefined || raw === null || raw === '') {
    return { ok: true, value: undefined };
  }
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Screenshot payload must be a valid image data URL.' };
  }
  if (raw.length > MAX_SCREENSHOT_BYTES) {
    return { ok: false, error: 'Screenshot exceeds the 320 KB size limit.' };
  }
  if (!/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(raw)) {
    return { ok: false, error: 'Only PNG or JPEG screenshot data URLs are supported.' };
  }
  return { ok: true, value: raw };
}

function fingerprintText(parts: string[]): string {
  const normalized = parts
    .map((p) => p.toLowerCase().replace(/\s+/g, ' ').trim())
    .join('|');
  return crypto.createHash('sha256').update(normalized).digest('hex').slice(0, 20);
}

export function validateFeedbackPayload(
  raw: unknown,
): { ok: true; entry: Omit<StoredFeedbackEntry, 'id' | 'receivedAt'> } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Feedback payload must be a JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  const category = obj.category as FeedbackCategory;
  if (!ALLOWED_REPORT_CATEGORIES.has(category)) {
    return { ok: false, error: 'Please select a valid feedback category.' };
  }
  const message = cleanText(obj.message, 1200);
  if (message.length < 8) {
    return { ok: false, error: 'Please enter at least 8 characters of feedback.' };
  }
  let rating: number | null = null;
  if (obj.rating !== undefined && obj.rating !== null) {
    if (typeof obj.rating !== 'number' || !Number.isInteger(obj.rating) || obj.rating < 1 || obj.rating > 5) {
      return { ok: false, error: 'Rating must be an integer between 1 and 5.' };
    }
    rating = obj.rating;
  }

  return {
    ok: true,
    entry: {
      category,
      rating,
      message,
      version: cleanText(obj.version, 40) || 'unknown',
      location: cleanText(obj.location, 80) || 'Unknown Sea',
      graphicsPreset: cleanText(obj.graphicsPreset, 24) || 'unknown',
    },
  };
}

export function validateBugReportPayload(
  raw: unknown,
):
  | { ok: true; entry: Omit<StoredBugReportEntry, 'id' | 'issueId' | 'receivedAt'> }
  | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Bug report payload must be a JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  const title = cleanText(obj.title, 120);
  if (title.length < 5) {
    return { ok: false, error: 'Bug title must be at least 5 characters.' };
  }
  const rawCategory = (obj.category as FeedbackCategory | undefined) ?? 'gameplay';
  const category: FeedbackCategory = ALLOWED_REPORT_CATEGORIES.has(rawCategory) ? rawCategory : 'gameplay';
  const severity = obj.severity as BugSeverity;
  if (!ALLOWED_BUG_SEVERITIES.has(severity)) {
    return { ok: false, error: 'Please select a valid bug severity.' };
  }
  const description = cleanText(obj.description, 1600);
  if (description.length < 10) {
    return { ok: false, error: 'Please provide at least 10 characters describing the issue.' };
  }
  const reproductionSteps = cleanText(obj.reproductionSteps, 1200);
  const expectedResult = cleanText(obj.expectedResult, 600);
  const actualResult = cleanText(obj.actualResult, 600);
  const screenshotCheck = validateScreenshotDataUrl(obj.screenshotDataUrl);
  if (!screenshotCheck.ok) {
    return { ok: false, error: screenshotCheck.error };
  }

  return {
    ok: true,
    entry: {
      title,
      category,
      severity,
      description,
      reproductionSteps,
      expectedResult,
      actualResult,
      version: cleanText(obj.version, 40) || 'unknown',
      location: cleanText(obj.location, 80) || 'Unknown Sea',
      region: cleanText(obj.region, 64) || 'unknown',
      controlMode: cleanText(obj.controlMode, 24) || 'unknown',
      viewport: cleanText(obj.viewport, 32) || 'unknown',
      graphicsPreset: cleanText(obj.graphicsPreset, 24) || 'unknown',
      hasScreenshot: Boolean(screenshotCheck.value),
      screenshotDataUrl: screenshotCheck.value,
    },
  };
}

export function validateIssueUpdatePayload(raw: unknown):
  | {
      ok: true;
      patch: {
        status?: IssueStatus;
        severity?: BugSeverity;
        resolutionNotes?: string;
        publicChangeNote?: string;
        publicVisible?: boolean;
      };
    }
  | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Issue update payload must be a JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  const patch: {
    status?: IssueStatus;
    severity?: BugSeverity;
    resolutionNotes?: string;
    publicChangeNote?: string;
    publicVisible?: boolean;
  } = {};

  if (obj.status !== undefined) {
    if (typeof obj.status !== 'string' || !ALLOWED_ISSUE_STATUSES.has(obj.status as IssueStatus)) {
      return { ok: false, error: 'Invalid issue status.' };
    }
    patch.status = obj.status as IssueStatus;
  }
  if (obj.severity !== undefined) {
    if (typeof obj.severity !== 'string' || !ALLOWED_BUG_SEVERITIES.has(obj.severity as BugSeverity)) {
      return { ok: false, error: 'Invalid issue severity.' };
    }
    patch.severity = obj.severity as BugSeverity;
  }
  if (obj.resolutionNotes !== undefined) {
    patch.resolutionNotes = cleanText(obj.resolutionNotes, 1000);
  }
  if (obj.publicChangeNote !== undefined) {
    patch.publicChangeNote = cleanText(obj.publicChangeNote, 500);
  }
  if (obj.publicVisible !== undefined) {
    if (typeof obj.publicVisible !== 'boolean') {
      return { ok: false, error: 'publicVisible must be a boolean.' };
    }
    patch.publicVisible = obj.publicVisible;
  }
  if (Object.keys(patch).length === 0) {
    return { ok: false, error: 'No valid update fields were provided.' };
  }
  return { ok: true, patch };
}

export class PlaytestReportStore {
  private readonly persistToDisk: boolean;
  private readonly filePath: string | null;
  private feedback: StoredFeedbackEntry[] = [];
  private bugReports: StoredBugReportEntry[] = [];
  private issues: StructuredIssueRecord[] = [];
  private recentFingerprints = new Map<string, number>();

  constructor(options: ReportStoreOptions = {}) {
    this.persistToDisk = options.persistToDisk ?? true;
    if (this.persistToDisk) {
      const baseRoot = path.resolve(process.cwd());
      const rawDir = options.dataDir ?? process.env.DATA_DIR ?? './data';
      const resolvedDir = path.resolve(baseRoot, rawDir);
      if (
        !resolvedDir.startsWith(baseRoot + path.sep) &&
        resolvedDir !== baseRoot &&
        !path.isAbsolute(rawDir)
      ) {
        throw new Error('Invalid DATA_DIR outside workspace root.');
      }
      fs.mkdirSync(resolvedDir, { recursive: true });
      const resolvedFile = path.resolve(resolvedDir, REPORT_FILE_NAME);
      if (!resolvedFile.startsWith(resolvedDir + path.sep)) {
        throw new Error('Invalid report store file path.');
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
      const parsed = JSON.parse(raw) as Partial<PersistedReportFile>;
      if (!parsed || typeof parsed !== 'object') return;
      if (Array.isArray(parsed.feedback)) {
        this.feedback = parsed.feedback.slice(-MAX_FEEDBACK_ENTRIES);
      }
      if (Array.isArray(parsed.bugReports)) {
        this.bugReports = parsed.bugReports.slice(-MAX_BUG_REPORT_ENTRIES);
      }
      if (Array.isArray(parsed.issues)) {
        this.issues = parsed.issues.slice(-MAX_ISSUES);
      } else if (this.bugReports.length > 0) {
        // Migrate V17 bug reports cleanly into V21 structured issues
        this.issues = this.bugReports.map((b) => ({
          issueId: b.issueId ?? `iss_${b.id.replace(/^bug_/, '')}`,
          bugReportId: b.id,
          title: b.title,
          category: b.category ?? 'gameplay',
          severity: b.severity,
          description: b.description,
          reproductionSteps: b.reproductionSteps,
          expectedResult: b.expectedResult ?? '',
          actualResult: b.actualResult ?? '',
          affectedVersion: b.version,
          location: b.location,
          region: b.region,
          controlMode: b.controlMode,
          viewport: b.viewport,
          graphicsPreset: b.graphicsPreset,
          hasScreenshot: b.hasScreenshot,
          createdAt: b.receivedAt,
          updatedAt: b.receivedAt,
          status: 'new',
          resolutionNotes: '',
          publicVisible: false,
        }));
      }
    } catch {
      // Corrupt report file starts cleanly without blocking server boot
    }
  }

  private flushSync(): void {
    if (!this.persistToDisk || !this.filePath) return;
    const payload: PersistedReportFile = {
      schemaVersion: 2,
      updatedAt: new Date().toISOString(),
      feedback: this.feedback.slice(-MAX_FEEDBACK_ENTRIES),
      bugReports: this.bugReports.slice(-MAX_BUG_REPORT_ENTRIES),
      issues: this.issues.slice(-MAX_ISSUES),
    };
    const tmpPath = `${this.filePath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2), 'utf8');
    fs.renameSync(tmpPath, this.filePath);
  }

  public isRecentDuplicate(kind: 'feedback' | 'bug', parts: string[], now = Date.now()): boolean {
    const key = `${kind}:${fingerprintText(parts)}`;
    for (const [k, ts] of this.recentFingerprints.entries()) {
      if (now - ts > DUPLICATE_WINDOW_MS) {
        this.recentFingerprints.delete(k);
      }
    }
    const prev = this.recentFingerprints.get(key);
    if (prev !== undefined && now - prev <= DUPLICATE_WINDOW_MS) {
      return true;
    }
    this.recentFingerprints.set(key, now);
    return false;
  }

  public addFeedback(data: Omit<StoredFeedbackEntry, 'id' | 'receivedAt'>): StoredFeedbackEntry {
    const entry: StoredFeedbackEntry = {
      id: `fb_${crypto.randomBytes(5).toString('hex')}`,
      receivedAt: new Date().toISOString(),
      ...data,
    };
    this.feedback.push(entry);
    if (this.feedback.length > MAX_FEEDBACK_ENTRIES) {
      this.feedback = this.feedback.slice(-MAX_FEEDBACK_ENTRIES);
    }
    this.flushSync();
    return entry;
  }

  public addBugReport(
    data: Omit<StoredBugReportEntry, 'id' | 'issueId' | 'receivedAt'>,
  ): { report: StoredBugReportEntry; issue: StructuredIssueRecord } {
    const suffix = crypto.randomBytes(5).toString('hex');
    const nowIso = new Date().toISOString();
    const issueId = `iss_${suffix}`;
    const report: StoredBugReportEntry = {
      id: `bug_${suffix}`,
      issueId,
      receivedAt: nowIso,
      ...data,
    };
    const issue: StructuredIssueRecord = {
      issueId,
      bugReportId: report.id,
      title: report.title,
      category: report.category,
      severity: report.severity,
      description: report.description,
      reproductionSteps: report.reproductionSteps,
      expectedResult: report.expectedResult,
      actualResult: report.actualResult,
      affectedVersion: report.version,
      location: report.location,
      region: report.region,
      controlMode: report.controlMode,
      viewport: report.viewport,
      graphicsPreset: report.graphicsPreset,
      hasScreenshot: report.hasScreenshot,
      createdAt: nowIso,
      updatedAt: nowIso,
      status: 'new',
      resolutionNotes: '',
      publicVisible: false,
    };
    this.bugReports.push(report);
    if (this.bugReports.length > MAX_BUG_REPORT_ENTRIES) {
      this.bugReports = this.bugReports.slice(-MAX_BUG_REPORT_ENTRIES);
    }
    this.issues.push(issue);
    if (this.issues.length > MAX_ISSUES) {
      this.issues = this.issues.slice(-MAX_ISSUES);
    }
    this.flushSync();
    return { report, issue };
  }

  public listIssuesForAdmin(): StructuredIssueRecord[] {
    return [...this.issues].reverse();
  }

  public listFeedbackForAdmin(limit = 50): StoredFeedbackEntry[] {
    return [...this.feedback].slice(-limit).reverse();
  }

  public updateIssueForAdmin(
    issueId: string,
    patch: {
      status?: IssueStatus;
      severity?: BugSeverity;
      resolutionNotes?: string;
      publicChangeNote?: string;
      publicVisible?: boolean;
    },
  ): StructuredIssueRecord | null {
    const target = this.issues.find((i) => i.issueId === issueId);
    if (!target) return null;
    if (patch.status !== undefined) target.status = patch.status;
    if (patch.severity !== undefined) target.severity = patch.severity;
    if (patch.resolutionNotes !== undefined) target.resolutionNotes = patch.resolutionNotes;
    if (patch.publicChangeNote !== undefined) target.publicChangeNote = patch.publicChangeNote;
    if (patch.publicVisible !== undefined) target.publicVisible = patch.publicVisible;
    target.updatedAt = new Date().toISOString();
    this.flushSync();
    return { ...target };
  }

  /**
   * Public sanitized known issues derived from admin-confirmed reports.
   * Never exposes private player diagnostics, screenshots, or stack traces.
   */
  public getPublicConfirmedKnownIssues(): KnownIssuePublicEntry[] {
    return this.issues
      .filter(
        (i) =>
          i.publicVisible &&
          (i.status === 'confirmed' ||
            i.status === 'planned' ||
            i.status === 'in_progress' ||
            i.status === 'fixed'),
      )
      .slice(-25)
      .reverse()
      .map((i) => ({
        id: i.issueId,
        title: i.title,
        category: i.category,
        severity: i.severity,
        status: i.status,
        summary: i.publicChangeNote || i.resolutionNotes || i.description.slice(0, 220),
        affectedVersion: i.affectedVersion,
        source: 'confirmed_report' as const,
      }));
  }

  /**
   * Public sanitized Developer Responses & Change Explanations published by operators
   * (e.g. planned changes, completed fixes, or clear rationale for declined items).
   */
  public getPublicChangeExplanations(): PublicChangeExplanation[] {
    return this.issues
      .filter(
        (i) =>
          i.publicVisible &&
          Boolean((i.publicChangeNote ?? '').trim()) &&
          (i.status === 'planned' ||
            i.status === 'in_progress' ||
            i.status === 'fixed' ||
            i.status === 'verified' ||
            i.status === 'declined'),
      )
      .slice(-20)
      .reverse()
      .map((i) => ({
        id: i.issueId,
        title: i.title,
        category: i.category,
        status: i.status,
        explanation: (i.publicChangeNote ?? '').trim(),
        updatedAt: i.updatedAt,
        affectedVersion: i.affectedVersion,
      }));
  }

  public getCounts(): {
    feedbackCount: number;
    bugReportCount: number;
    openIssuesCount: number;
    confirmedIssuesCount: number;
    fixedIssuesCount: number;
  } {
    const openIssuesCount = this.issues.filter(
      (i) =>
        i.status !== 'fixed' &&
        i.status !== 'verified' &&
        i.status !== 'declined' &&
        i.status !== 'closed',
    ).length;
    const confirmedIssuesCount = this.issues.filter(
      (i) => i.status === 'confirmed' || i.status === 'planned' || i.status === 'in_progress',
    ).length;
    const fixedIssuesCount = this.issues.filter(
      (i) => i.status === 'fixed' || i.status === 'verified' || i.status === 'closed',
    ).length;
    return {
      feedbackCount: this.feedback.length,
      bugReportCount: this.bugReports.length,
      openIssuesCount,
      confirmedIssuesCount,
      fixedIssuesCount,
    };
  }
}
