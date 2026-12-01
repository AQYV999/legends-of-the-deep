import type {
  AdminReleasePanelResponse,
  IssueSeverity,
  IssueStatus,
  PublicReleaseStatusResponse,
  ReportCategoryId,
  StructuredIssueRecord,
} from '../shared/releaseTypes';
import { gameDiagnostics } from './diagnostics';
import { playtestMetrics } from './playtestMetrics';
import { GAME_VERSION_INFO } from './version';

export type FeedbackCategory = ReportCategoryId;
export type BugSeverity = IssueSeverity;

export interface FeedbackSubmissionInput {
  category: FeedbackCategory;
  rating: number | null;
  message: string;
  location: string;
  graphicsPreset: string;
}

export interface BugReportSubmissionInput {
  title: string;
  category?: FeedbackCategory;
  severity: BugSeverity;
  description: string;
  reproductionSteps: string;
  expectedResult?: string;
  actualResult?: string;
  location: string;
  region: string;
  controlMode: string;
  viewport: string;
  graphicsPreset: string;
  screenshotDataUrl?: string;
}

export interface SubmissionResult {
  ok: boolean;
  storedOnServer: boolean;
  savedLocally: boolean;
  id?: string;
  issueId?: string;
  duplicate?: boolean;
  receivedAt?: string;
  message: string;
}

export interface LocalDraftReport {
  id: string;
  issueId?: string;
  kind: 'feedback' | 'bug_report';
  createdAt: string;
  status: 'submitted_to_server' | 'saved_locally_only';
  payload: Record<string, unknown>;
}

export const LOCAL_REPORT_DRAFTS_KEY = 'legends_of_the_deep_report_drafts_v1';
const MAX_LOCAL_DRAFTS = 25;
const SUBMIT_COOLDOWN_MS = 3500;

let lastSubmitTimestamp = 0;
let lastSubmittedSignature = '';
let lastSubmittedSignatureAt = 0;

// Strictly in-memory operator token (never persisted in localStorage)
let inMemoryAdminToken: string | null = null;

export const FEEDBACK_CATEGORIES: Array<{ id: FeedbackCategory; label: string }> = [
  { id: 'gameplay', label: 'Gameplay' },
  { id: 'visuals', label: 'Visuals' },
  { id: 'performance', label: 'Performance' },
  { id: 'controls', label: 'Controls' },
  { id: 'quests', label: 'Quests & Story' },
  { id: 'ships', label: 'Ships & Sailing' },
  { id: 'combat', label: 'Combat' },
  { id: 'saves', label: 'Saves & Progression' },
  { id: 'audio', label: 'Audio' },
  { id: 'suggestion', label: 'Feature Suggestion' },
];

export const BUG_SEVERITIES: Array<{ id: BugSeverity; label: string; hint: string }> = [
  { id: 'low', label: 'Low', hint: 'Minor visual typo or cosmetic polish' },
  { id: 'medium', label: 'Medium', hint: 'Noticeable issue with an easy workaround' },
  { id: 'high', label: 'High', hint: 'Breaks a quest, combat encounter, or UI panel' },
  { id: 'critical', label: 'Critical', hint: 'Crash, freeze, soft-lock, or save loss' },
];

export function loadLocalReportDrafts(): LocalDraftReport[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(LOCAL_REPORT_DRAFTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(-MAX_LOCAL_DRAFTS) : [];
  } catch {
    return [];
  }
}

function saveLocalDraft(entry: LocalDraftReport): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const existing = loadLocalReportDrafts();
    const sanitizedPayload = { ...entry.payload };
    if (typeof sanitizedPayload.screenshotDataUrl === 'string') {
      sanitizedPayload.screenshotAttached = true;
      delete sanitizedPayload.screenshotDataUrl;
    }
    const next = [...existing, { ...entry, payload: sanitizedPayload }].slice(-MAX_LOCAL_DRAFTS);
    window.localStorage.setItem(LOCAL_REPORT_DRAFTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function resetClientSubmitCooldownForTest(): void {
  lastSubmitTimestamp = 0;
  lastSubmittedSignature = '';
  lastSubmittedSignatureAt = 0;
}

export function validateFeedbackInput(input: FeedbackSubmissionInput): string | null {
  if (input.message.trim().length < 8) {
    return 'Please write at least 8 characters of feedback before submitting.';
  }
  if (input.message.trim().length > 1200) {
    return 'Feedback message must be 1200 characters or fewer.';
  }
  return null;
}

export function validateBugReportInput(input: BugReportSubmissionInput): string | null {
  if (input.title.trim().length < 5) {
    return 'Bug title must be at least 5 characters.';
  }
  if (input.description.trim().length < 10) {
    return 'Please describe what went wrong (at least 10 characters).';
  }
  if (input.screenshotDataUrl && input.screenshotDataUrl.length > 320_000) {
    return 'Attached screenshot is too large (max 320 KB). Try submitting without screenshot.';
  }
  return null;
}

export async function submitPlayerFeedback(
  input: FeedbackSubmissionInput,
): Promise<SubmissionResult> {
  const err = validateFeedbackInput(input);
  if (err) {
    return { ok: false, storedOnServer: false, savedLocally: false, message: err };
  }

  const now = Date.now();
  const sig = `fb:${input.category}:${input.message.trim().toLowerCase().replace(/\s+/g, ' ')}`;
  if (sig === lastSubmittedSignature && now - lastSubmittedSignatureAt < 60_000) {
    return {
      ok: false,
      storedOnServer: false,
      savedLocally: false,
      duplicate: true,
      message: 'This exact feedback was already submitted moments ago.',
    };
  }
  if (now - lastSubmitTimestamp < SUBMIT_COOLDOWN_MS) {
    return {
      ok: false,
      storedOnServer: false,
      savedLocally: false,
      message: 'Please wait a moment before sending another submission.',
    };
  }
  lastSubmitTimestamp = now;

  const payload = {
    category: input.category,
    rating: input.rating,
    message: input.message.trim(),
    version: GAME_VERSION_INFO.version,
    location: input.location,
    graphicsPreset: input.graphicsPreset,
  };

  try {
    const res = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const body = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      id?: string;
      receivedAt?: string;
      duplicate?: boolean;
      error?: string;
    };
    if (res.ok && body.ok && body.id) {
      lastSubmittedSignature = sig;
      lastSubmittedSignatureAt = now;
      saveLocalDraft({
        id: body.id,
        kind: 'feedback',
        createdAt: body.receivedAt ?? new Date().toISOString(),
        status: 'submitted_to_server',
        payload,
      });
      playtestMetrics.record('feedback_submitted', input.category);
      return {
        ok: true,
        storedOnServer: true,
        savedLocally: true,
        id: body.id,
        receivedAt: body.receivedAt,
        message: `Feedback received by playtest server (Ref: ${body.id}).`,
      };
    }
    if (res.status >= 400 && res.status < 500) {
      return {
        ok: false,
        storedOnServer: false,
        savedLocally: false,
        duplicate: Boolean(body.duplicate),
        message: body.error || 'Submission rejected by validation.',
      };
    }
  } catch {
    gameDiagnostics.record(
      'WARNING',
      'network',
      'FEEDBACK_OFFLINE',
      'Feedback endpoint unreachable; stored as local draft.',
    );
  }

  lastSubmittedSignature = sig;
  lastSubmittedSignatureAt = now;
  const localId = `local_fb_${Date.now().toString(36)}`;
  saveLocalDraft({
    id: localId,
    kind: 'feedback',
    createdAt: new Date().toISOString(),
    status: 'saved_locally_only',
    payload,
  });
  return {
    ok: true,
    storedOnServer: false,
    savedLocally: true,
    id: localId,
    message:
      'Playtest server unavailable — saved locally in your browser so you can export it as JSON.',
  };
}

export async function submitBugReport(
  input: BugReportSubmissionInput,
): Promise<SubmissionResult> {
  const err = validateBugReportInput(input);
  if (err) {
    return { ok: false, storedOnServer: false, savedLocally: false, message: err };
  }

  const now = Date.now();
  const sig = `bug:${input.title.trim().toLowerCase()}:${input.description.trim().toLowerCase().replace(/\s+/g, ' ')}`;
  if (sig === lastSubmittedSignature && now - lastSubmittedSignatureAt < 60_000) {
    return {
      ok: false,
      storedOnServer: false,
      savedLocally: false,
      duplicate: true,
      message: 'This exact bug report was already submitted moments ago.',
    };
  }
  if (now - lastSubmitTimestamp < SUBMIT_COOLDOWN_MS) {
    return {
      ok: false,
      storedOnServer: false,
      savedLocally: false,
      message: 'Please wait a moment before sending another report.',
    };
  }
  lastSubmitTimestamp = now;

  const payload = {
    title: input.title.trim(),
    category: input.category ?? 'gameplay',
    severity: input.severity,
    description: input.description.trim(),
    reproductionSteps: input.reproductionSteps.trim(),
    expectedResult: (input.expectedResult ?? '').trim(),
    actualResult: (input.actualResult ?? '').trim(),
    version: GAME_VERSION_INFO.version,
    location: input.location,
    region: input.region,
    controlMode: input.controlMode,
    viewport: input.viewport,
    graphicsPreset: input.graphicsPreset,
    screenshotDataUrl: input.screenshotDataUrl,
  };

  try {
    const res = await fetch('/api/bug-reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const body = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      id?: string;
      issueId?: string;
      receivedAt?: string;
      duplicate?: boolean;
      error?: string;
    };
    if (res.ok && body.ok && body.id) {
      lastSubmittedSignature = sig;
      lastSubmittedSignatureAt = now;
      saveLocalDraft({
        id: body.id,
        issueId: body.issueId,
        kind: 'bug_report',
        createdAt: body.receivedAt ?? new Date().toISOString(),
        status: 'submitted_to_server',
        payload,
      });
      playtestMetrics.record('bug_report_submitted', input.severity);
      return {
        ok: true,
        storedOnServer: true,
        savedLocally: true,
        id: body.id,
        issueId: body.issueId,
        receivedAt: body.receivedAt,
        message: body.issueId
          ? `Bug report stored and tracked on server (Ticket: ${body.id} · Issue: ${body.issueId}).`
          : `Bug report stored on playtest server (Ticket: ${body.id}).`,
      };
    }
    if (res.status >= 400 && res.status < 500) {
      return {
        ok: false,
        storedOnServer: false,
        savedLocally: false,
        duplicate: Boolean(body.duplicate),
        message: body.error || 'Bug report rejected by validation.',
      };
    }
  } catch {
    gameDiagnostics.record(
      'WARNING',
      'network',
      'BUG_REPORT_OFFLINE',
      'Bug report endpoint unreachable; stored as local draft.',
    );
  }

  lastSubmittedSignature = sig;
  lastSubmittedSignatureAt = now;
  const localId = `local_bug_${Date.now().toString(36)}`;
  saveLocalDraft({
    id: localId,
    kind: 'bug_report',
    createdAt: new Date().toISOString(),
    status: 'saved_locally_only',
    payload,
  });
  return {
    ok: true,
    storedOnServer: false,
    savedLocally: true,
    id: localId,
    message:
      'Playtest server unavailable — bug report saved locally in your browser for JSON export.',
  };
}

/* ======================== RELEASE STATUS & ADMIN ISSUE OPS API ======================== */

export async function fetchPublicReleaseStatus(): Promise<PublicReleaseStatusResponse | null> {
  try {
    const res = await fetch('/api/release/status');
    if (!res.ok) return null;
    const data = (await res.json()) as PublicReleaseStatusResponse;
    return data && data.ok ? data : null;
  } catch {
    return null;
  }
}

export async function fetchAdminAccessInfo(): Promise<{
  envKeyConfigured: boolean;
  canClaimLocalOperator: boolean;
} | null> {
  try {
    const res = await fetch('/api/admin/access-info');
    if (!res.ok) return null;
    const data = (await res.json()) as {
      ok?: boolean;
      envKeyConfigured?: boolean;
      canClaimLocalOperator?: boolean;
    };
    if (!data?.ok) return null;
    return {
      envKeyConfigured: Boolean(data.envKeyConfigured),
      canClaimLocalOperator: Boolean(data.canClaimLocalOperator),
    };
  } catch {
    return null;
  }
}

export function hasInMemoryAdminToken(): boolean {
  return Boolean(inMemoryAdminToken);
}

export function clearInMemoryAdminToken(): void {
  inMemoryAdminToken = null;
}

export async function claimAdminOperatorSession(
  adminKey?: string,
): Promise<{ ok: true; mode: 'env_key' | 'local_operator_claim' } | { ok: false; error: string }> {
  try {
    const res = await fetch('/api/admin/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adminKey: adminKey ?? '' }),
    });
    const body = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      adminToken?: string;
      mode?: 'env_key' | 'local_operator_claim';
      error?: string;
    };
    if (!res.ok || !body.ok || !body.adminToken) {
      return { ok: false, error: body.error || `Operator authentication failed (${res.status}).` };
    }
    inMemoryAdminToken = body.adminToken;
    return { ok: true, mode: body.mode ?? 'local_operator_claim' };
  } catch {
    return { ok: false, error: 'Unable to reach server for operator authentication.' };
  }
}

export async function fetchAdminReleasePanel(): Promise<
  { ok: true; data: AdminReleasePanelResponse } | { ok: false; error: string; unauthorized?: boolean }
> {
  if (!inMemoryAdminToken) {
    return { ok: false, error: 'Operator sign-in required.', unauthorized: true };
  }
  try {
    const res = await fetch('/api/admin/release-panel', {
      headers: { 'X-Admin-Token': inMemoryAdminToken },
    });
    const body = (await res.json().catch(() => ({}))) as AdminReleasePanelResponse & { error?: string };
    if (res.status === 401 || res.status === 403) {
      inMemoryAdminToken = null;
      return {
        ok: false,
        error: body.error || 'Admin session expired. Please authenticate again.',
        unauthorized: true,
      };
    }
    if (!res.ok || !body.ok) {
      return { ok: false, error: body.error || 'Failed to load release operations panel.' };
    }
    return { ok: true, data: body };
  } catch {
    return { ok: false, error: 'Unable to reach release operations endpoint.' };
  }
}

export async function updateAdminIssue(
  issueId: string,
  patch: {
    status?: IssueStatus;
    severity?: IssueSeverity;
    resolutionNotes?: string;
    publicChangeNote?: string;
    publicVisible?: boolean;
  },
): Promise<{ ok: true; issue: StructuredIssueRecord } | { ok: false; error: string }> {
  if (!inMemoryAdminToken) {
    return { ok: false, error: 'Operator sign-in required.' };
  }
  try {
    const res = await fetch(`/api/admin/issues/${encodeURIComponent(issueId)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Token': inMemoryAdminToken,
      },
      body: JSON.stringify(patch),
    });
    const body = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      issue?: StructuredIssueRecord;
      error?: string;
    };
    if (res.status === 401 || res.status === 403) {
      inMemoryAdminToken = null;
    }
    if (!res.ok || !body.ok || !body.issue) {
      return { ok: false, error: body.error || 'Failed to update issue.' };
    }
    return { ok: true, issue: body.issue };
  } catch {
    return { ok: false, error: 'Unable to reach server to update issue.' };
  }
}
