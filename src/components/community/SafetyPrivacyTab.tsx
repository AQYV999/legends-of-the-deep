import React, { useEffect, useState } from 'react';
import type {
  AbuseReportTargetType,
  CaptainPrivacySettings,
  ProfileVisibility,
  SocialPermissionScope,
  SocialSafetyState,
} from '../../shared/communityTypes';
import type { CommunityClient } from '../../game/communityClient';

export const SafetyPrivacyTab: React.FC<{
  client: CommunityClient;
  safety: SocialSafetyState | null;
  onRefresh: () => void;
  onNotice: (tone: 'success' | 'error' | 'info', text: string) => void;
}> = ({ client, safety, onRefresh, onNotice }) => {
  const [privacy, setPrivacy] = useState<CaptainPrivacySettings>(
    safety?.privacy ?? {
      profileVisibility: 'public',
      showOnlineStatus: true,
      dmPermission: 'everyone',
      invitePermission: 'everyone',
      showFriendsList: true,
    },
  );
  const [reportType, setReportType] = useState<AbuseReportTargetType>('player');
  const [reportTargetId, setReportTargetId] = useState('');
  const [reportReason, setReportReason] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (safety?.privacy) {
      setPrivacy(safety.privacy);
    }
  }, [safety]);

  const handleSavePrivacy = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await client.updateMyProfile({ privacy });
    setBusy(false);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    onNotice('success', 'Privacy and communication permissions updated.');
    onRefresh();
  };

  const handleUnblock = async (playerId: string) => {
    const res = await client.unblockPlayer(playerId);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    onNotice('info', 'Captain removed from your block list.');
    onRefresh();
  };

  const handleUnmute = async (playerId: string) => {
    const res = await client.setMutePlayer(playerId, false);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    onNotice('info', 'Captain unmuted.');
    onRefresh();
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await client.submitAbuseReport(reportType, reportTargetId, reportReason);
    setBusy(false);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    setReportTargetId('');
    setReportReason('');
    onNotice('success', `${res.data.message} (Ref: ${res.data.reportId})`);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* LEFT: Privacy & Communication Controls */}
      <form
        onSubmit={handleSavePrivacy}
        className="p-4 rounded bg-[#1b1510] border border-[#c89a4d]/40 space-y-3.5 h-fit"
      >
        <div>
          <h3 className="font-display text-sm font-bold text-[#f7e5be]">
            Privacy &amp; Communication Permissions
          </h3>
          <p className="text-[11px] text-[#b4a58d]">
            Enforced server-side before returning your profile, presence, or delivering direct messages and invites.
          </p>
        </div>

        <div>
          <label htmlFor="sp-vis" className="block text-xs font-semibold text-[#e7dac0] mb-1">
            Profile Visibility
          </label>
          <select
            id="sp-vis"
            value={privacy.profileVisibility}
            onChange={(e) =>
              setPrivacy((p) => ({ ...p, profileVisibility: e.target.value as ProfileVisibility }))
            }
            className="w-full px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8]"
          >
            <option value="public">Public — Visible to all captains</option>
            <option value="friends_only">Friends Only — Full dossier for accepted friends only</option>
            <option value="private">Private — Hide detailed stats &amp; guild info</option>
          </select>
        </div>

        <div>
          <label htmlFor="sp-dm" className="block text-xs font-semibold text-[#e7dac0] mb-1">
            Who Can Send Direct Messages
          </label>
          <select
            id="sp-dm"
            value={privacy.dmPermission}
            onChange={(e) =>
              setPrivacy((p) => ({ ...p, dmPermission: e.target.value as SocialPermissionScope }))
            }
            className="w-full px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8]"
          >
            <option value="everyone">Everyone</option>
            <option value="friends_only">Accepted Friends Only</option>
            <option value="nobody">Disable All Direct Messages</option>
          </select>
        </div>

        <div>
          <label htmlFor="sp-inv" className="block text-xs font-semibold text-[#e7dac0] mb-1">
            Who Can Send Friend, Guild &amp; Party Invitations
          </label>
          <select
            id="sp-inv"
            value={privacy.invitePermission}
            onChange={(e) =>
              setPrivacy((p) => ({ ...p, invitePermission: e.target.value as SocialPermissionScope }))
            }
            className="w-full px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8]"
          >
            <option value="everyone">Everyone</option>
            <option value="friends_only">Friends Only</option>
            <option value="nobody">Block All New Invitations</option>
          </select>
        </div>

        <label className="flex items-center gap-2 text-xs text-[#d6cab2] cursor-pointer">
          <input
            type="checkbox"
            checked={privacy.showOnlineStatus}
            onChange={(e) => setPrivacy((p) => ({ ...p, showOnlineStatus: e.target.checked }))}
            className="accent-[#c98f2e]"
          />
          Show my online / in-session status
        </label>

        <label className="flex items-center gap-2 text-xs text-[#d6cab2] cursor-pointer">
          <input
            type="checkbox"
            checked={privacy.showFriendsList}
            onChange={(e) => setPrivacy((p) => ({ ...p, showFriendsList: e.target.checked }))}
            className="accent-[#c98f2e]"
          />
          Allow friends to see mutual friendships
        </label>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={busy}
            className="gold-cta px-4 py-2 rounded text-xs font-display font-bold text-[#140d06] cursor-pointer disabled:opacity-50"
          >
            Save Privacy Settings
          </button>
        </div>
      </form>

      {/* RIGHT: Blocked / Muted Lists + Abuse Report Form */}
      <div className="space-y-4">
        <div className="p-4 rounded bg-[#1b1510] border border-[#c89a4d]/35 space-y-2.5">
          <h3 className="font-display text-sm font-bold text-[#f7e5be]">
            Blocked &amp; Muted Captains
          </h3>
          {(!safety || (safety.blockedPlayers.length === 0 && safety.mutedPlayerIds.length === 0)) ? (
            <p className="text-xs text-[#a99a82]">No blocked or muted players.</p>
          ) : (
            <div className="space-y-2">
              {safety.blockedPlayers.map((bp) => (
                <div
                  key={bp.playerId}
                  className="px-3 py-2 rounded bg-[#120e0a] border border-[#dc4c41]/35 flex items-center justify-between text-xs"
                >
                  <span>
                    <strong className="text-[#ffd7d2]">{bp.captainName}</strong>{' '}
                    <span className="text-[10px] text-[#a99a82]">(Blocked · @{bp.username})</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleUnblock(bp.playerId)}
                    className="px-2.5 py-1 rounded bg-[#231b14] border border-[#c89a4d]/35 text-[10px] text-[#f3e5c7] cursor-pointer"
                  >
                    Unblock
                  </button>
                </div>
              ))}
              {safety.mutedPlayerIds.map((mp) => (
                <div
                  key={mp}
                  className="px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/25 flex items-center justify-between text-xs"
                >
                  <span className="font-mono-num text-[#d6cab2]">Muted: {mp}</span>
                  <button
                    type="button"
                    onClick={() => handleUnmute(mp)}
                    className="px-2.5 py-1 rounded bg-[#231b14] border border-[#c89a4d]/35 text-[10px] text-[#f3e5c7] cursor-pointer"
                  >
                    Unmute
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <form
          onSubmit={handleSubmitReport}
          className="p-4 rounded bg-[#211514] border border-[#dc4c41]/45 space-y-3"
        >
          <div>
            <h3 className="font-display text-sm font-bold text-[#ffb5ad]">
              Submit Safety &amp; Moderation Report
            </h3>
            <p className="text-[11px] text-[#d6b7b2]">
              Reports are recorded for review and never trigger automated punishment without verification.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value as AbuseReportTargetType)}
              className="px-2.5 py-2 rounded bg-[#120c0b] border border-[#dc4c41]/40 text-xs text-[#fbf0d8]"
            >
              <option value="player">Report Player</option>
              <option value="message">Report Message</option>
              <option value="guild">Report Guild</option>
            </select>
            <input
              type="text"
              required
              value={reportTargetId}
              onChange={(e) => setReportTargetId(e.target.value)}
              placeholder="Captain ID, Guild ID, or Message ID"
              className="sm:col-span-2 px-3 py-2 rounded bg-[#120c0b] border border-[#dc4c41]/40 text-xs text-[#fbf0d8]"
            />
          </div>
          <textarea
            rows={2}
            required
            minLength={5}
            maxLength={260}
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            placeholder="Describe the harassment, spam, or inappropriate content..."
            className="w-full px-3 py-2 rounded bg-[#120c0b] border border-[#dc4c41]/40 text-xs text-[#fbf0d8]"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              data-testid="safety-report-submit-btn"
              disabled={busy}
              className="px-4 py-1.5 rounded bg-[#a83228] hover:bg-[#c03b30] text-xs font-bold text-white cursor-pointer disabled:opacity-50"
            >
              Submit Report for Review
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
