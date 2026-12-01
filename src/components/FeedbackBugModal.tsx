import React, { useEffect, useRef, useState } from 'react';
import {
  BUG_SEVERITIES,
  FEEDBACK_CATEGORIES,
  loadLocalReportDrafts,
  submitBugReport,
  submitPlayerFeedback,
  validateBugReportInput,
  type BugSeverity,
  type FeedbackCategory,
  type LocalDraftReport,
  type SubmissionResult,
} from '../game/feedbackClient';
import type { GraphicsQualityPreset, HudSnapshot } from '../game/types';
import { GAME_VERSION_INFO } from '../game/version';

export const FeedbackBugModal: React.FC<{
  initialTab?: 'feedback' | 'bug';
  hud: HudSnapshot | null;
  graphicsPreset: GraphicsQualityPreset;
  onCaptureScreenshot?: () => string | null;
  onClose: () => void;
}> = ({ initialTab = 'feedback', hud, graphicsPreset, onCaptureScreenshot, onClose }) => {
  const [tab, setTab] = useState<'feedback' | 'bug' | 'history'>(initialTab);

  // Feedback form state
  const [fbCategory, setFbCategory] = useState<FeedbackCategory>('gameplay');
  const [fbRating, setFbRating] = useState<number | null>(5);
  const [fbMessage, setFbMessage] = useState('');
  const [fbSubmitting, setFbSubmitting] = useState(false);
  const [fbResult, setFbResult] = useState<SubmissionResult | null>(null);

  // Bug report form state
  const [bugTitle, setBugTitle] = useState('');
  const [bugCategory, setBugCategory] = useState<FeedbackCategory>('gameplay');
  const [bugSeverity, setBugSeverity] = useState<BugSeverity>('medium');
  const [bugDesc, setBugDesc] = useState('');
  const [bugExpected, setBugExpected] = useState('');
  const [bugActual, setBugActual] = useState('');
  const [bugSteps, setBugSteps] = useState('');
  const [bugScreenshot, setBugScreenshot] = useState<string | null>(null);
  const [bugConfirmOpen, setBugConfirmOpen] = useState(false);
  const [bugSubmitting, setBugSubmitting] = useState(false);
  const [bugResult, setBugResult] = useState<SubmissionResult | null>(null);

  const [history, setHistory] = useState<LocalDraftReport[]>(() => loadLocalReportDrafts());
  const confirmPanelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (bugConfirmOpen && confirmPanelRef.current) {
      confirmPanelRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [bugConfirmOpen]);

  const locationLabel = hud?.currentLocation ?? 'Title Screen';
  const regionLabel = hud?.currentRegionName ?? 'Tortuga Harbor';
  const controlLabel = hud?.controlMode ?? 'title';
  const viewportLabel =
    typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : 'unknown';

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fbSubmitting) return;
    setFbSubmitting(true);
    setFbResult(null);
    const res = await submitPlayerFeedback({
      category: fbCategory,
      rating: fbRating,
      message: fbMessage,
      location: locationLabel,
      graphicsPreset,
    });
    setFbResult(res);
    setFbSubmitting(false);
    if (res.ok) {
      setFbMessage('');
      setHistory(loadLocalReportDrafts());
    }
  };

  const handleCaptureScreenshot = () => {
    const dataUrl = onCaptureScreenshot?.() ?? null;
    if (dataUrl) {
      setBugScreenshot(dataUrl);
      setBugResult(null);
    } else {
      setBugResult({
        ok: false,
        storedOnServer: false,
        savedLocally: false,
        message: 'Could not capture a canvas frame in this browser window. You can still submit without a screenshot.',
      });
    }
  };

  const handleRequestBugConfirmation = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateBugReportInput({
      title: bugTitle,
      category: bugCategory,
      severity: bugSeverity,
      description: bugDesc,
      reproductionSteps: bugSteps,
      expectedResult: bugExpected,
      actualResult: bugActual,
      location: locationLabel,
      region: regionLabel,
      controlMode: controlLabel,
      viewport: viewportLabel,
      graphicsPreset,
      screenshotDataUrl: bugScreenshot ?? undefined,
    });
    if (err) {
      setBugResult({ ok: false, storedOnServer: false, savedLocally: false, message: err });
      setBugConfirmOpen(false);
      return;
    }
    setBugResult(null);
    setBugConfirmOpen(true);
  };

  const handleConfirmBugSubmit = async () => {
    if (bugSubmitting) return;
    setBugSubmitting(true);
    const res = await submitBugReport({
      title: bugTitle,
      category: bugCategory,
      severity: bugSeverity,
      description: bugDesc,
      reproductionSteps: bugSteps,
      expectedResult: bugExpected,
      actualResult: bugActual,
      location: locationLabel,
      region: regionLabel,
      controlMode: controlLabel,
      viewport: viewportLabel,
      graphicsPreset,
      screenshotDataUrl: bugScreenshot ?? undefined,
    });
    setBugResult(res);
    setBugSubmitting(false);
    setBugConfirmOpen(false);
    if (res.ok) {
      setBugTitle('');
      setBugDesc('');
      setBugExpected('');
      setBugActual('');
      setBugSteps('');
      setBugScreenshot(null);
      setHistory(loadLocalReportDrafts());
    }
  };

  const handleExportDraftsJson = () => {
    try {
      const blob = new Blob([JSON.stringify(history, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `legends-playtest-reports-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      // Ignore browser download restriction
    }
  };

  return (
    <div
      data-testid="feedback-bug-modal"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#060d14]/86 p-4"
    >
      <div className="parchment-panel rounded-lg w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#c89a4d]/35">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-[#e2b45c] font-semibold">
              Playtest Communication · v{GAME_VERSION_INFO.version}
            </div>
            <h2 className="font-display text-xl font-bold text-[#f7e5be]">
              Feedback &amp; Bug Reporting
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer"
          >
            Close
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 py-2.5 bg-[#17120d] border-b border-[#c89a4d]/25 flex gap-2" role="tablist">
          <button
            type="button"
            role="tab"
            data-testid="tab-player-feedback"
            aria-selected={tab === 'feedback'}
            onClick={() => setTab('feedback')}
            className={`px-3.5 py-1.5 rounded text-xs font-bold cursor-pointer ${
              tab === 'feedback'
                ? 'bg-[#c98f2e] text-[#140e08]'
                : 'bg-[#211912] text-[#d6c8af] border border-[#c89a4d]/30 hover:bg-[#2d2218]'
            }`}
          >
            Player Feedback
          </button>
          <button
            type="button"
            role="tab"
            data-testid="tab-bug-report"
            aria-selected={tab === 'bug'}
            onClick={() => setTab('bug')}
            className={`px-3.5 py-1.5 rounded text-xs font-bold cursor-pointer ${
              tab === 'bug'
                ? 'bg-[#c98f2e] text-[#140e08]'
                : 'bg-[#211912] text-[#d6c8af] border border-[#c89a4d]/30 hover:bg-[#2d2218]'
            }`}
          >
            Report a Bug
          </button>
          <button
            type="button"
            role="tab"
            data-testid="tab-report-history"
            aria-selected={tab === 'history'}
            onClick={() => {
              setHistory(loadLocalReportDrafts());
              setTab('history');
            }}
            className={`px-3.5 py-1.5 rounded text-xs font-bold cursor-pointer ${
              tab === 'history'
                ? 'bg-[#c98f2e] text-[#140e08]'
                : 'bg-[#211912] text-[#d6c8af] border border-[#c89a4d]/30 hover:bg-[#2d2218]'
            }`}
          >
            Saved Log ({history.length})
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {tab === 'feedback' && (
            <form onSubmit={handleFeedbackSubmit} className="space-y-4">
              <p className="text-xs text-[#d6cab2]">
                Share impressions about controls, pacing, clarity, or ideas. Only your message, selected category, game version, and current sea location are sent—no personal information is collected.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="fb-category" className="block text-xs font-semibold text-[#f3e4c5] mb-1">
                    Category
                  </label>
                  <select
                    id="fb-category"
                    data-testid="feedback-category-select"
                    value={fbCategory}
                    onChange={(e) => setFbCategory(e.target.value as FeedbackCategory)}
                    className="w-full px-3 py-2 rounded bg-[#0f0c09] border border-[#c89a4d]/40 text-xs text-[#f5e7cb]"
                  >
                    {FEEDBACK_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="text-xs font-semibold text-[#f3e4c5] mb-1">
                    Optional Experience Rating (1–5)
                  </div>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setFbRating(fbRating === star ? null : star)}
                        className={`px-2.5 py-1.5 rounded text-xs font-mono-num font-bold cursor-pointer border ${
                          fbRating !== null && star <= fbRating
                            ? 'bg-[#c98f2e] text-[#140e08] border-[#fae096]'
                            : 'bg-[#1b1510] text-[#bcae94] border-[#c89a4d]/30'
                        }`}
                      >
                        {star}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="fb-message" className="block text-xs font-semibold text-[#f3e4c5] mb-1">
                  Your Feedback
                </label>
                <textarea
                  id="fb-message"
                  data-testid="feedback-message-input"
                  rows={4}
                  maxLength={1200}
                  value={fbMessage}
                  onChange={(e) => setFbMessage(e.target.value)}
                  placeholder="Tell us what felt great, what felt confusing, or what you would improve..."
                  className="w-full px-3 py-2 rounded bg-[#0f0c09] border border-[#c89a4d]/40 text-xs text-[#f5e7cb] placeholder-[#9c8c73]"
                />
                <div className="text-[10px] text-[#a99a82] mt-1 flex justify-between">
                  <span>Context attached: {locationLabel} · {graphicsPreset.toUpperCase()} preset</span>
                  <span className="font-mono-num">{fbMessage.length}/1200</span>
                </div>
              </div>

              {fbResult && (
                <div
                  data-testid="feedback-submit-status"
                  className={`rounded px-3.5 py-2.5 text-xs border ${
                    fbResult.ok && fbResult.storedOnServer
                      ? 'bg-[#132920] border-[#4dd4a0]/50 text-[#a5f5d4]'
                      : fbResult.ok
                        ? 'bg-[#2a2212] border-[#e2b45c]/50 text-[#ffe3a3]'
                        : 'bg-[#361614] border-[#d46055]/50 text-[#ffd8d1]'
                  }`}
                >
                  {fbResult.message}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  data-testid="feedback-submit-btn"
                  disabled={fbSubmitting}
                  className="px-5 py-2.5 bg-[#c98f2e] hover:bg-[#dfa43f] disabled:opacity-50 text-[#140e08] font-bold text-xs rounded cursor-pointer"
                >
                  {fbSubmitting ? 'Sending...' : 'Submit Feedback'}
                </button>
              </div>
            </form>
          )}

          {tab === 'bug' && (
            <form onSubmit={handleRequestBugConfirmation} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label htmlFor="bug-title" className="block text-xs font-semibold text-[#f3e4c5] mb-1">
                    Bug Summary Title
                  </label>
                  <input
                    id="bug-title"
                    data-testid="bug-title-input"
                    type="text"
                    maxLength={120}
                    value={bugTitle}
                    onChange={(e) => setBugTitle(e.target.value)}
                    placeholder="e.g., Ship collided with dock pier when weighing anchor"
                    className="w-full px-3 py-2 rounded bg-[#0f0c09] border border-[#c89a4d]/40 text-xs text-[#f5e7cb] placeholder-[#9c8c73]"
                  />
                </div>
                <div>
                  <label htmlFor="bug-category" className="block text-xs font-semibold text-[#f3e4c5] mb-1">
                    Category
                  </label>
                  <select
                    id="bug-category"
                    data-testid="bug-category-select"
                    value={bugCategory}
                    onChange={(e) => setBugCategory(e.target.value as FeedbackCategory)}
                    className="w-full px-3 py-2 rounded bg-[#0f0c09] border border-[#c89a4d]/40 text-xs text-[#f5e7cb]"
                  >
                    {FEEDBACK_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="bug-severity" className="block text-xs font-semibold text-[#f3e4c5] mb-1">
                    Severity
                  </label>
                  <select
                    id="bug-severity"
                    data-testid="bug-severity-select"
                    value={bugSeverity}
                    onChange={(e) => setBugSeverity(e.target.value as BugSeverity)}
                    className="w-full px-3 py-2 rounded bg-[#0f0c09] border border-[#c89a4d]/40 text-xs text-[#f5e7cb]"
                  >
                    {BUG_SEVERITIES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="bug-desc" className="block text-xs font-semibold text-[#f3e4c5] mb-1">
                  What Happened?
                </label>
                <textarea
                  id="bug-desc"
                  data-testid="bug-desc-input"
                  rows={3}
                  maxLength={1600}
                  value={bugDesc}
                  onChange={(e) => setBugDesc(e.target.value)}
                  placeholder="Describe the issue clearly..."
                  className="w-full px-3 py-2 rounded bg-[#0f0c09] border border-[#c89a4d]/40 text-xs text-[#f5e7cb] placeholder-[#9c8c73]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="bug-expected" className="block text-xs font-semibold text-[#f3e4c5] mb-1">
                    Expected Result (Optional)
                  </label>
                  <input
                    id="bug-expected"
                    data-testid="bug-expected-input"
                    type="text"
                    maxLength={600}
                    value={bugExpected}
                    onChange={(e) => setBugExpected(e.target.value)}
                    placeholder="What should have happened?"
                    className="w-full px-3 py-2 rounded bg-[#0f0c09] border border-[#c89a4d]/40 text-xs text-[#f5e7cb] placeholder-[#9c8c73]"
                  />
                </div>
                <div>
                  <label htmlFor="bug-actual" className="block text-xs font-semibold text-[#f3e4c5] mb-1">
                    Actual Result (Optional)
                  </label>
                  <input
                    id="bug-actual"
                    data-testid="bug-actual-input"
                    type="text"
                    maxLength={600}
                    value={bugActual}
                    onChange={(e) => setBugActual(e.target.value)}
                    placeholder="What actually happened?"
                    className="w-full px-3 py-2 rounded bg-[#0f0c09] border border-[#c89a4d]/40 text-xs text-[#f5e7cb] placeholder-[#9c8c73]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="bug-steps" className="block text-xs font-semibold text-[#f3e4c5] mb-1">
                  Steps to Reproduce (Optional)
                </label>
                <textarea
                  id="bug-steps"
                  rows={2}
                  maxLength={1200}
                  value={bugSteps}
                  onChange={(e) => setBugSteps(e.target.value)}
                  placeholder="1. Board ship at Tortuga  2. Press Space  3. ..."
                  className="w-full px-3 py-2 rounded bg-[#0f0c09] border border-[#c89a4d]/40 text-xs text-[#f5e7cb] placeholder-[#9c8c73]"
                />
              </div>

              {/* Automatic non-PII diagnostic snapshot + optional screenshot */}
              <div className="bg-[#17120d] border border-[#c89a4d]/25 rounded p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[11px] text-[#cbbca1]">
                    <span className="text-[#ffd86b] font-semibold">Auto-Context:</span> v{GAME_VERSION_INFO.version} · {locationLabel} ({regionLabel}) · Mode: {controlLabel} · {viewportLabel} · {graphicsPreset.toUpperCase()}
                  </div>
                  {onCaptureScreenshot && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        data-testid="bug-capture-screenshot-btn"
                        onClick={handleCaptureScreenshot}
                        className="px-3 py-1.5 bg-[#1b2b34] hover:bg-[#243947] border border-[#5cb6ff]/45 rounded text-[11px] font-semibold text-[#bce3ff] cursor-pointer"
                      >
                        {bugScreenshot ? 'Retake Screenshot' : 'Attach Scene Screenshot'}
                      </button>
                      {bugScreenshot && (
                        <button
                          type="button"
                          onClick={() => setBugScreenshot(null)}
                          className="px-2 py-1.5 bg-[#361614] text-[#ffd8d1] rounded text-[11px] cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {bugScreenshot && (
                  <div className="pt-1 flex items-center gap-3">
                    <img
                      src={bugScreenshot}
                      alt="Attached game viewport preview"
                      className="max-h-24 rounded border border-[#c89a4d]/40"
                    />
                    <span className="text-[11px] text-[#cbbca1]">
                      Viewport snapshot attached (downscaled JPEG, no personal metadata).
                    </span>
                  </div>
                )}
              </div>

              {bugResult && (
                <div
                  data-testid="bug-submit-status"
                  className={`rounded px-3.5 py-2.5 text-xs border ${
                    bugResult.ok && bugResult.storedOnServer
                      ? 'bg-[#132920] border-[#4dd4a0]/50 text-[#a5f5d4]'
                      : bugResult.ok
                        ? 'bg-[#2a2212] border-[#e2b45c]/50 text-[#ffe3a3]'
                        : 'bg-[#361614] border-[#d46055]/50 text-[#ffd8d1]'
                  }`}
                >
                  {bugResult.message}
                </div>
              )}

              {!bugConfirmOpen ? (
                <div className="flex justify-end">
                  <button
                    type="submit"
                    data-testid="bug-review-btn"
                    className="px-5 py-2.5 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-bold text-xs rounded cursor-pointer"
                  >
                    Review &amp; Submit Bug Report
                  </button>
                </div>
              ) : (
                <div
                  ref={confirmPanelRef}
                  data-testid="bug-confirm-panel"
                  className="bg-[#241b12] border border-[#e2b45c]/60 rounded p-3.5 space-y-2.5"
                >
                  <div className="text-xs font-bold text-[#ffe3a3]">
                    Confirm Bug Report Submission
                  </div>
                  <p className="text-[11px] text-[#e1d3b9]">
                    Ready to submit &quot;{bugTitle.trim()}&quot; ({bugSeverity.toUpperCase()}) with build metadata{bugScreenshot ? ' and attached viewport screenshot' : ''}? No personal data or credentials are included.
                  </p>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setBugConfirmOpen(false)}
                      className="px-3.5 py-1.5 bg-[#1b1510] border border-[#c89a4d]/35 rounded text-xs text-[#d6cab2] cursor-pointer"
                    >
                      Edit Report
                    </button>
                    <button
                      type="button"
                      data-testid="bug-confirm-submit-btn"
                      disabled={bugSubmitting}
                      onClick={handleConfirmBugSubmit}
                      className="px-4 py-1.5 bg-[#c98f2e] hover:bg-[#dfa43f] disabled:opacity-50 text-[#140e08] font-bold text-xs rounded cursor-pointer"
                    >
                      {bugSubmitting ? 'Submitting...' : 'Confirm & Send'}
                    </button>
                  </div>
                </div>
              )}
            </form>
          )}

          {tab === 'history' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-[#d6cab2]">
                  Recent feedback and bug reports sent from this browser (shows clearly whether each item reached the playtest server or was saved locally).
                </p>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={handleExportDraftsJson}
                    className="px-3 py-1.5 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer shrink-0"
                  >
                    Export JSON
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <div className="bg-[#1b1510] border border-[#c89a4d]/25 rounded p-5 text-center text-xs text-[#bcae94]">
                  No feedback or bug reports logged in this browser yet.
                </div>
              ) : (
                <div className="space-y-2">
                  {[...history].reverse().map((item) => (
                    <div
                      key={item.id}
                      className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs font-bold text-[#faf0d7]">
                          <span className="uppercase text-[10px] text-[#ffd86b]">
                            {item.kind === 'bug_report' ? 'Bug' : 'Feedback'}
                          </span>
                          <span className="font-mono-num text-[11px] text-[#cbbca1]">{item.id}</span>
                          {item.issueId && (
                            <span className="font-mono-num text-[10px] text-[#8be3b1]">
                              ({item.issueId})
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#d6cab2] truncate mt-0.5">
                          {String(item.payload.title || item.payload.message || '')}
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded shrink-0 ${
                          item.status === 'submitted_to_server'
                            ? 'bg-[#173629] text-[#8ef0c0]'
                            : 'bg-[#362814] text-[#ffd86b]'
                        }`}
                      >
                        {item.status === 'submitted_to_server' ? 'Server Saved' : 'Local Only'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
