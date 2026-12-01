import React, { useEffect, useState } from 'react';
import { gameDiagnostics } from '../../game/diagnostics';
import {
  claimAdminOperatorSession,
  clearInMemoryAdminToken,
  fetchAdminAccessInfo,
  fetchAdminReleasePanel,
  hasInMemoryAdminToken,
  updateAdminIssue,
} from '../../game/feedbackClient';
import type {
  AdminReleasePanelResponse,
  IssueStatus,
  StructuredIssueRecord,
} from '../../shared/releaseTypes';

const ISSUE_STATUS_OPTIONS: IssueStatus[] = [
  'new',
  'under_review',
  'confirmed',
  'planned',
  'in_progress',
  'fixed',
  'verified',
  'declined',
  'closed',
];

export const ReleaseOpsTab: React.FC<{
  onNotice?: (tone: 'info' | 'success' | 'error', text: string) => void;
}> = ({ onNotice }) => {
  const [accessInfo, setAccessInfo] = useState<{
    envKeyConfigured: boolean;
    canClaimLocalOperator: boolean;
  } | null>(null);
  const [adminKeyInput, setAdminKeyInput] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [panel, setPanel] = useState<AdminReleasePanelResponse | null>(null);
  const [loadingPanel, setLoadingPanel] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | IssueStatus>('all');
  const [savingIssueId, setSavingIssueId] = useState<string | null>(null);
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [draftPublicNotes, setDraftPublicNotes] = useState<Record<string, string>>({});

  const loadPanel = async () => {
    setLoadingPanel(true);
    const res = await fetchAdminReleasePanel();
    setLoadingPanel(false);
    if (!res.ok) {
      setPanel(null);
      if (!res.unauthorized) {
        setAuthError(res.error);
      }
      return;
    }
    setAuthError(null);
    setPanel(res.data);
  };

  useEffect(() => {
    fetchAdminAccessInfo().then((info) => {
      setAccessInfo(info);
    });
    if (hasInMemoryAdminToken()) {
      void loadPanel();
    }
  }, []);

  const handleOperatorSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError(null);
    const res = await claimAdminOperatorSession(adminKeyInput);
    setAuthBusy(false);
    if (!res.ok) {
      setAuthError(res.error);
      return;
    }
    setAdminKeyInput('');
    onNotice?.('success', 'Server verified operator access for Release & Issue Operations.');
    await loadPanel();
  };

  const handleOperatorSignOut = () => {
    clearInMemoryAdminToken();
    setPanel(null);
    onNotice?.('info', 'Signed out of operator session.');
  };

  const handleUpdateIssue = async (
    issue: StructuredIssueRecord,
    patch: {
      status?: IssueStatus;
      publicVisible?: boolean;
      resolutionNotes?: string;
      publicChangeNote?: string;
    },
  ) => {
    setSavingIssueId(issue.issueId);
    const res = await updateAdminIssue(issue.issueId, patch);
    setSavingIssueId(null);
    if (!res.ok) {
      onNotice?.('error', res.error);
      return;
    }
    setPanel((prev) =>
      prev
        ? {
            ...prev,
            issues: prev.issues.map((i) => (i.issueId === res.issue.issueId ? res.issue : i)),
          }
        : prev,
    );
    onNotice?.('success', `Updated ${res.issue.issueId} -> ${res.issue.status.replace('_', ' ')}.`);
  };

  const clientDiagSummary = gameDiagnostics.getSummaryByCategory();

  if (!panel) {
    return (
      <div data-testid="release-ops-auth-gate" className="space-y-4">
        <div className="rounded-lg bg-[#0e1824] border border-[#c89a4d]/45 p-5 space-y-3 max-w-xl">
          <div className="text-[10px] uppercase tracking-widest text-[#f2a679] font-bold">
            Server-Enforced Operator Area
          </div>
          <h3 className="font-display text-base font-bold text-[#f7e5be]">
            Release Status &amp; Structured Issue Management
          </h3>
          <p className="text-xs text-[#cbbca3] leading-relaxed">
            Issue triage, server counts, and full Launch Gate diagnostics are restricted to authenticated server
            operators. Release channels are configured strictly via server environment variables (
            <code className="text-[#ffd86b]">RELEASE_CHANNEL</code>,{' '}
            <code className="text-[#ffd86b]">PLAYTEST_INVITE_CODE</code>).
          </p>

          {authError && (
            <div className="p-2.5 rounded bg-[#361515] border border-[#dc4c41]/70 text-xs text-[#ffd7d2]">
              {authError}
            </div>
          )}

          {accessInfo === null ? (
            <div className="text-xs text-[#f2a679]">
              Unable to reach backend server — operator issue management requires a live server connection.
            </div>
          ) : (
            <form onSubmit={handleOperatorSignIn} className="space-y-3">
              {accessInfo.envKeyConfigured ? (
                <label className="block text-xs text-[#e5d8bf]">
                  <span className="block mb-1 font-semibold">Server Admin Access Key</span>
                  <input
                    type="password"
                    data-testid="admin-key-input"
                    value={adminKeyInput}
                    onChange={(e) => setAdminKeyInput(e.target.value)}
                    placeholder="Enter ADMIN_ACCESS_KEY from server environment"
                    required
                    className="w-full px-3 py-2 rounded bg-[#08101a] border border-[#c89a4d]/40 text-xs text-[#f7ebd2]"
                  />
                </label>
              ) : accessInfo.canClaimLocalOperator ? (
                <div className="p-3 rounded bg-[#14251e] border border-[#34d399]/35 text-[11px] text-[#c7f5df]">
                  <strong>Local Development / Preview Mode:</strong>{' '}
                  <code>ADMIN_ACCESS_KEY</code> is not set in this non-production environment. Click below to claim a
                  server-signed operator token for local triage testing.
                </div>
              ) : (
                <div className="p-3 rounded bg-[#361515] border border-[#dc4c41]/60 text-[11px] text-[#ffd7d2]">
                  Admin operations are disabled in production until <code>ADMIN_ACCESS_KEY</code> is configured on the
                  server.
                </div>
              )}

              {(accessInfo.envKeyConfigured || accessInfo.canClaimLocalOperator) && (
                <button
                  type="submit"
                  data-testid="admin-claim-btn"
                  disabled={authBusy}
                  className="gold-cta px-4 py-2 rounded text-xs font-display font-bold text-[#140e08] cursor-pointer disabled:opacity-60"
                >
                  {authBusy
                    ? 'Verifying...'
                    : accessInfo.envKeyConfigured
                      ? 'Verify Operator Key'
                      : 'Claim Local Operator Session'}
                </button>
              )}
            </form>
          )}
        </div>
      </div>
    );
  }

  const visibleIssues =
    statusFilter === 'all'
      ? panel.issues
      : panel.issues.filter((i) => i.status === statusFilter);

  return (
    <div data-testid="release-ops-panel" className="space-y-5">
      {/* Top Operator Bar */}
      <div className="rounded-lg bg-[#0d1825] border border-[#c89a4d]/45 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[10px] uppercase tracking-widest text-[#7ef2b8] font-bold">
            Operator Verified ({panel.adminMode === 'env_key' ? 'ADMIN_ACCESS_KEY' : 'Local Dev Operator'})
          </div>
          <h3 className="font-display text-base font-bold text-[#f7e5be]">
            Active Channel: {panel.channel.channelLabel} ({panel.channel.channel})
          </h3>
          <p className="text-[11px] text-[#cbbca3]">
            Env: {panel.channel.nodeEnv} · Persistence: {panel.channel.storageBackend} · Persistent Secret:{' '}
            {panel.channel.persistentSessionSecretConfigured ? 'Configured' : 'Ephemeral'} · Invite Gate:{' '}
            {panel.channel.inviteGateActive ? 'Active' : 'Open'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadPanel()}
            disabled={loadingPanel}
            className="px-3 py-1.5 rounded bg-[#182736] hover:bg-[#23374c] border border-[#c89a4d]/35 text-xs text-[#e5d8bf] cursor-pointer"
          >
            {loadingPanel ? 'Refreshing...' : 'Refresh'}
          </button>
          <button
            type="button"
            onClick={handleOperatorSignOut}
            className="px-3 py-1.5 rounded bg-[#2c1919] hover:bg-[#3f2323] border border-[#ef4444]/40 text-xs text-[#ffb8b0] cursor-pointer"
          >
            Lock Ops Panel
          </button>
        </div>
      </div>

      {/* Live Server Counts */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5 text-center">
        {[
          { label: 'Registered Accounts', val: panel.counts.registeredAccounts },
          { label: 'Live Ocean Players', val: panel.counts.connectedOceanPlayers },
          { label: 'Live Social Clients', val: panel.counts.connectedSocialPlayers },
          { label: 'Feedback Entries', val: panel.counts.feedbackCount },
          { label: 'Open Issues', val: panel.counts.openIssuesCount },
          { label: 'Fixed / Verified', val: panel.counts.fixedIssuesCount },
        ].map((stat) => (
          <div key={stat.label} className="rounded bg-[#131d28] border border-[#c89a4d]/25 p-2.5">
            <div className="text-[10px] text-[#baa98f]">{stat.label}</div>
            <div className="font-mono-num text-base font-bold text-[#ffd86b] mt-0.5">{stat.val}</div>
          </div>
        ))}
      </div>

      {/* Launch Gates A–J */}
      <section className="rounded-lg bg-[#141a21] border border-[#c89a4d]/35 p-4 space-y-2.5">
        <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[#ffd86b]">
          Server-Evaluated Launch Gates (A–J)
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {panel.gates.map((gate) => (
            <div
              key={gate.id}
              className="rounded bg-[#0e141b] border border-[#c89a4d]/20 p-2.5 flex items-start gap-2.5"
            >
              <span
                className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded shrink-0 mt-0.5 ${
                  gate.status === 'passed'
                    ? 'bg-[#122e22] text-[#7ef2b8]'
                    : gate.status === 'warning'
                      ? 'bg-[#332610] text-[#ffd86b]'
                      : 'bg-[#3b1515] text-[#ffa8a0]'
                }`}
              >
                Gate {gate.id}: {gate.status}
              </span>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#f5e7ca]">{gate.name}</div>
                <div className="text-[11px] text-[#cbbca3] leading-snug">{gate.summary}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Structured Issue Tracker */}
      <section className="rounded-lg bg-[#16120e] border border-[#c89a4d]/40 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="font-display text-sm font-bold text-[#ffd86b]">
              Structured Issue Tracker ({panel.issues.length})
            </h4>
            <p className="text-[11px] text-[#cbbca3]">
              Triage incoming bug reports, update workflow status, record resolution notes, and publish confirmed issues to the public Known Issues list.
            </p>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | IssueStatus)}
            className="px-2.5 py-1.5 rounded bg-[#0c1219] border border-[#c89a4d]/35 text-xs text-[#f5e7ca]"
          >
            <option value="all">All Statuses</option>
            {ISSUE_STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {st.replace('_', ' ')}
              </option>
            ))}
          </select>
        </div>

        {visibleIssues.length === 0 ? (
          <div className="text-xs text-[#baa98f] italic py-4 text-center">
            No structured bug issues match this filter yet.
          </div>
        ) : (
          <div className="space-y-3">
            {visibleIssues.map((issue) => {
              const noteVal = draftNotes[issue.issueId] ?? issue.resolutionNotes;
              const publicNoteVal = draftPublicNotes[issue.issueId] ?? issue.publicChangeNote ?? '';
              return (
                <div
                  key={issue.issueId}
                  data-testid={`admin-issue-${issue.issueId}`}
                  className="rounded bg-[#110d0a] border border-[#c89a4d]/30 p-3.5 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-num text-[11px] text-[#ffd86b]">{issue.issueId}</span>
                      <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-[#271c13] text-[#f2a679]">
                        {issue.severity}
                      </span>
                      <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-[#182532] text-[#9ed8f8]">
                        {issue.category}
                      </span>
                      <span className="text-xs font-bold text-[#f7e5be]">{issue.title}</span>
                    </div>
                    <span className="font-mono-num text-[10px] text-[#baa98f]">
                      v{issue.affectedVersion} · {issue.location}
                    </span>
                  </div>

                  <p className="text-[11px] text-[#e2d4ba]">{issue.description}</p>
                  {(issue.expectedResult || issue.actualResult) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] bg-[#19140f] p-2 rounded">
                      <div>
                        <strong className="text-[#8be3b1]">Expected:</strong> {issue.expectedResult || '—'}
                      </div>
                      <div>
                        <strong className="text-[#f2a679]">Actual:</strong> {issue.actualResult || '—'}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <select
                      aria-label={`Status for ${issue.issueId}`}
                      value={issue.status}
                      disabled={savingIssueId === issue.issueId}
                      onChange={(e) =>
                        void handleUpdateIssue(issue, { status: e.target.value as IssueStatus })
                      }
                      className="px-2 py-1 rounded bg-[#0c1219] border border-[#c89a4d]/35 text-[11px] text-[#f5e7ca]"
                    >
                      {ISSUE_STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st.replace('_', ' ')}
                        </option>
                      ))}
                    </select>

                    <label className="flex items-center gap-1.5 text-[11px] text-[#d6c8af] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={issue.publicVisible}
                        disabled={savingIssueId === issue.issueId}
                        onChange={(e) =>
                          void handleUpdateIssue(issue, { publicVisible: e.target.checked })
                        }
                      />
                      <span>Show in Public Known Issues</span>
                    </label>

                    <input
                      type="text"
                      value={noteVal}
                      onChange={(e) =>
                        setDraftNotes((prev) => ({ ...prev, [issue.issueId]: e.target.value }))
                      }
                      placeholder="Internal resolution / triage notes..."
                      className="flex-1 min-w-[180px] px-2.5 py-1 rounded bg-[#0c1219] border border-[#c89a4d]/30 text-[11px] text-[#f5e7ca]"
                    />
                    <button
                      type="button"
                      disabled={savingIssueId === issue.issueId}
                      onClick={() => void handleUpdateIssue(issue, { resolutionNotes: noteVal })}
                      className="px-2.5 py-1 rounded bg-[#233242] hover:bg-[#2f4459] border border-[#c89a4d]/35 text-[11px] font-semibold text-[#f5e7ca] cursor-pointer"
                    >
                      Save Note
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#c89a4d]/15">
                    <span className="text-[10px] uppercase tracking-wider text-[#8be3b1] font-semibold">
                      Public Change Explanation:
                    </span>
                    <input
                      type="text"
                      value={publicNoteVal}
                      onChange={(e) =>
                        setDraftPublicNotes((prev) => ({ ...prev, [issue.issueId]: e.target.value }))
                      }
                      placeholder="Short player-facing explanation (shown in Launch & News when Public is checked)..."
                      className="flex-1 min-w-[220px] px-2.5 py-1 rounded bg-[#0c1219] border border-[#34d399]/30 text-[11px] text-[#d6f5e6]"
                    />
                    <button
                      type="button"
                      disabled={savingIssueId === issue.issueId}
                      onClick={() =>
                        void handleUpdateIssue(issue, { publicChangeNote: publicNoteVal })
                      }
                      className="px-2.5 py-1 rounded bg-[#143025] hover:bg-[#1b4032] border border-[#34d399]/40 text-[11px] font-semibold text-[#8be3b1] cursor-pointer"
                    >
                      Save Public Response
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Local Session Runtime Diagnostics Summary */}
      <section className="rounded-lg bg-[#101822] border border-[#c89a4d]/25 p-3.5 space-y-2">
        <div className="text-[11px] font-bold uppercase tracking-wider text-[#9ed8f8]">
          Current Client Session Diagnostics (Local Privacy-Filtered)
        </div>
        <div className="flex flex-wrap gap-2 text-[11px] font-mono-num">
          {Object.entries(clientDiagSummary).map(([cat, counts]) => (
            <span
              key={cat}
              className="px-2 py-1 rounded bg-[#162230] border border-[#c89a4d]/20 text-[#d6c8af]"
            >
              {cat}: {counts.error}E / {counts.warn}W / {counts.info}I
            </span>
          ))}
        </div>
      </section>
    </div>
  );
};
