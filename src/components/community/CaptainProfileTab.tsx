import React, { useEffect, useState } from 'react';
import {
  CAPTAIN_EMBLEMS,
  CAPTAIN_PORTRAITS,
  COMMUNITY_REWARDS,
  GUILD_RANK_LABELS,
  type CaptainEmblemId,
  type CaptainPortraitId,
  type CaptainProfileView,
  type ProfileVisibility,
} from '../../shared/communityTypes';
import type { CommunityClient } from '../../game/communityClient';

const SHIP_SHOWCASE_OPTIONS = [
  { id: 'sloop', label: 'Sloop' },
  { id: 'brigantine', label: 'Brigantine' },
  { id: 'galleon', label: 'Galleon' },
  { id: 'frigate', label: 'Frigate' },
  { id: 'man_o_war', label: "Man-o'-War" },
  { id: 'ghost_ship', label: 'Phantom Vessel' },
];

export const CaptainProfileTab: React.FC<{
  client: CommunityClient;
  profile: CaptainProfileView | null;
  onProfileUpdated: (next: CaptainProfileView) => void;
  onNotice: (tone: 'success' | 'error' | 'info', text: string) => void;
}> = ({ client, profile, onProfileUpdated, onNotice }) => {
  const [captainName, setCaptainName] = useState(profile?.captainName ?? '');
  const [captainTitle, setCaptainTitle] = useState(profile?.captainTitle ?? 'Free Sailor');
  const [portraitId, setPortraitId] = useState<CaptainPortraitId>(profile?.portraitId ?? 'corsair');
  const [emblemId, setEmblemId] = useState<CaptainEmblemId>(profile?.emblemId ?? 'compass_rose');
  const [preferredShipClass, setPreferredShipClass] = useState<string>(profile?.preferredShipClass ?? 'sloop');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [visibility, setVisibility] = useState<ProfileVisibility>(
    profile?.privacy?.profileVisibility ?? 'public',
  );
  const [showOnlineStatus, setShowOnlineStatus] = useState<boolean>(
    profile?.privacy?.showOnlineStatus ?? true,
  );
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setCaptainName(profile.captainName);
    setCaptainTitle(profile.captainTitle);
    setPortraitId(profile.portraitId);
    setEmblemId(profile.emblemId);
    setPreferredShipClass(profile.preferredShipClass);
    setBio(profile.bio);
    if (profile.privacy) {
      setVisibility(profile.privacy.profileVisibility);
      setShowOnlineStatus(profile.privacy.showOnlineStatus);
    }
  }, [profile]);

  if (!profile) {
    return (
      <div className="p-6 text-center text-xs text-[#cbbca1]">
        Loading Captain Identity dossier...
      </div>
    );
  }

  const portraitMeta = CAPTAIN_PORTRAITS.find((p) => p.id === portraitId) ?? CAPTAIN_PORTRAITS[0];
  const emblemMeta = CAPTAIN_EMBLEMS.find((e) => e.id === emblemId) ?? CAPTAIN_EMBLEMS[0];

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(profile.playerId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotice('info', `Captain ID: ${profile.playerId}`);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await client.updateMyProfile({
      captainName,
      captainTitle,
      portraitId,
      emblemId,
      preferredShipClass,
      bio,
      privacy: {
        profileVisibility: visibility,
        showOnlineStatus,
      },
    });
    setSaving(false);
    if (!res.ok) {
      onNotice('error', res.error);
      return;
    }
    onProfileUpdated(res.data);
    onNotice('success', 'Captain Profile and visibility settings updated.');
  };

  const stats = profile.stats;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
      {/* LEFT: Live Captain Identity Card + Verified Career Stats */}
      <div className="lg:col-span-2 space-y-4">
        <div className="p-4 rounded bg-[#1b1510] border border-[#c89a4d]/45 space-y-3">
          <div className="flex items-center gap-3.5">
            <div
              className="w-14 h-14 rounded-lg flex flex-col items-center justify-center border-2 shrink-0"
              style={{
                backgroundColor: '#120e0a',
                borderColor: portraitMeta.accent,
              }}
            >
              <span className="text-lg leading-none" style={{ color: portraitMeta.accent }}>
                {emblemMeta.symbol}
              </span>
              <span className="font-mono-num text-[10px] font-bold text-[#f7e5be] mt-0.5">
                {portraitMeta.glyph}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3
                  data-testid="community-profile-name"
                  className="font-display text-base font-bold text-[#fbf0d8] truncate"
                >
                  {profile.captainName}
                </h3>
                {profile.guildTag && (
                  <span className="px-1.5 py-0.5 rounded bg-[#2d2214] border border-[#e2b45c]/50 font-mono-num text-[10px] font-bold text-[#ffd86b]">
                    [{profile.guildTag}]
                  </span>
                )}
              </div>
              <div className="text-xs text-[#e2b45c] font-semibold">{profile.captainTitle}</div>
              <div className="text-[11px] text-[#b4a58d] mt-0.5">
                @{profile.username} · Lv.{profile.level}
                {profile.guildName && (
                  <span>
                    {' '}
                    · {profile.guildName} ({profile.guildRank ? GUILD_RANK_LABELS[profile.guildRank] : 'Member'})
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-[#120e0a] border border-[#c89a4d]/25 text-[11px]">
            <span className="text-[#b4a58d] truncate">
              Captain ID:{' '}
              <strong data-testid="community-captain-id" className="font-mono-num text-[#f7e5be]">
                {profile.playerId}
              </strong>
            </span>
            <button
              type="button"
              onClick={handleCopyId}
              className="px-2 py-0.5 rounded bg-[#251d15] hover:bg-[#34281d] border border-[#c89a4d]/35 text-[10px] font-semibold text-[#ffd86b] cursor-pointer shrink-0"
            >
              {copied ? 'Copied' : 'Copy ID'}
            </button>
          </div>

          {profile.bio && (
            <p className="text-xs text-[#d6cab2] italic leading-relaxed border-t border-[#c89a4d]/20 pt-2.5">
              &ldquo;{profile.bio}&rdquo;
            </p>
          )}

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#c89a4d]/20 text-center">
            <div className="p-2 rounded bg-[#120e0a]">
              <div className="text-[10px] text-[#a99a82]">Ship Showcase</div>
              <div className="text-xs font-bold text-[#8adbf9] capitalize mt-0.5">
                {profile.preferredShipClass.replace('_', ' ')}
              </div>
            </div>
            <div className="p-2 rounded bg-[#120e0a]">
              <div className="text-[10px] text-[#a99a82]">Visibility</div>
              <div className="text-xs font-bold text-[#ffd86b] capitalize mt-0.5">
                {visibility.replace('_', ' ')}
              </div>
            </div>
            <div className="p-2 rounded bg-[#120e0a]">
              <div className="text-[10px] text-[#a99a82]">Status</div>
              <div className="text-xs font-bold text-[#7ef2b8] capitalize mt-0.5">
                {profile.presence.replace('_', ' ')}
              </div>
            </div>
          </div>
        </div>

        {/* Verified Career Stats */}
        {stats && (
          <div className="p-4 rounded bg-[#1b1510] border border-[#c89a4d]/35 space-y-2.5">
            <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[#e5bb68]">
              Verified Maritime Record
            </h4>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="px-2.5 py-1.5 rounded bg-[#120e0a] flex justify-between">
                <span className="text-[#b8aa92]">Total XP</span>
                <span className="font-mono-num font-bold text-[#f7e5be]">{stats.totalXp}</span>
              </div>
              <div className="px-2.5 py-1.5 rounded bg-[#120e0a] flex justify-between">
                <span className="text-[#b8aa92]">Gold Earned</span>
                <span className="font-mono-num font-bold text-[#ffd86b]">{stats.totalGoldEarned}g</span>
              </div>
              <div className="px-2.5 py-1.5 rounded bg-[#120e0a] flex justify-between">
                <span className="text-[#b8aa92]">Voyages</span>
                <span className="font-mono-num font-bold text-[#f7e5be]">{stats.voyagesCompleted}</span>
              </div>
              <div className="px-2.5 py-1.5 rounded bg-[#120e0a] flex justify-between">
                <span className="text-[#b8aa92]">Islands</span>
                <span className="font-mono-num font-bold text-[#f7e5be]">{stats.islandsDiscovered}</span>
              </div>
              <div className="px-2.5 py-1.5 rounded bg-[#120e0a] flex justify-between">
                <span className="text-[#b8aa92]">Treasures</span>
                <span className="font-mono-num font-bold text-[#f7e5be]">{stats.treasureRecovered}</span>
              </div>
              <div className="px-2.5 py-1.5 rounded bg-[#120e0a] flex justify-between">
                <span className="text-[#b8aa92]">Naval Wins</span>
                <span className="font-mono-num font-bold text-[#f7e5be]">{stats.navalBattlesWon}</span>
              </div>
              <div className="px-2.5 py-1.5 rounded bg-[#120e0a] flex justify-between">
                <span className="text-[#b8aa92]">Bosses</span>
                <span className="font-mono-num font-bold text-[#f7e5be]">{stats.bossesDefeated}</span>
              </div>
              <div className="px-2.5 py-1.5 rounded bg-[#120e0a] flex justify-between">
                <span className="text-[#b8aa92]">Trades</span>
                <span className="font-mono-num font-bold text-[#f7e5be]">{stats.tradesCompleted}</span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-1.5 pt-1 text-center text-[11px]">
              <div className="p-1.5 rounded bg-[#120e0a]">
                <div className="text-[10px] text-[#9c8f78]">Explore</div>
                <div className="font-mono-num font-bold text-[#7ef2b8]">{stats.explorationMastery}</div>
              </div>
              <div className="p-1.5 rounded bg-[#120e0a]">
                <div className="text-[10px] text-[#9c8f78]">Naval</div>
                <div className="font-mono-num font-bold text-[#f87171]">{stats.navalMastery}</div>
              </div>
              <div className="p-1.5 rounded bg-[#120e0a]">
                <div className="text-[10px] text-[#9c8f78]">Trading</div>
                <div className="font-mono-num font-bold text-[#ffd86b]">{stats.tradingMastery}</div>
              </div>
            </div>
          </div>
        )}

        {/* Earned Community Recognition Rewards */}
        <div className="p-4 rounded bg-[#1b1510] border border-[#c89a4d]/35 space-y-2">
          <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[#e5bb68]">
            Community Trophies &amp; Honors ({profile.unlockedCommunityRewards.length}/{COMMUNITY_REWARDS.length})
          </h4>
          {profile.unlockedCommunityRewards.length === 0 ? (
            <p className="text-[11px] text-[#a99a82]">
              Participate in Community Events and Guild Voyages to earn banners, figureheads, and cosmetic titles.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {profile.unlockedCommunityRewards.map((rid) => {
                const def = COMMUNITY_REWARDS.find((r) => r.id === rid);
                return (
                  <span
                    key={rid}
                    className="px-2 py-1 rounded bg-[#2a2013] border border-[#e2b45c]/45 text-[11px] text-[#ffe3a3]"
                  >
                    {def?.name ?? rid}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT: Customize Captain Presentation & Visibility */}
      <form
        onSubmit={handleSave}
        className="lg:col-span-3 p-4 rounded bg-[#1b1510] border border-[#c89a4d]/40 space-y-4 h-fit"
      >
        <div>
          <h3 className="font-display text-sm font-bold text-[#f7e5be]">
            Customize Captain Presentation
          </h3>
          <p className="text-[11px] text-[#b4a58d]">
            Visible to other captains according to your profile privacy setting. Sensitive credentials are never shared.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="cp-name" className="block text-xs font-semibold text-[#e7dac0] mb-1">
              Captain Name
            </label>
            <input
              id="cp-name"
              data-testid="profile-captain-name-input"
              type="text"
              minLength={2}
              maxLength={24}
              value={captainName}
              onChange={(e) => setCaptainName(e.target.value)}
              className="w-full px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8]"
            />
          </div>
          <div>
            <label htmlFor="cp-title" className="block text-xs font-semibold text-[#e7dac0] mb-1">
              Captain Title
            </label>
            <input
              id="cp-title"
              data-testid="profile-captain-title-input"
              type="text"
              minLength={2}
              maxLength={32}
              value={captainTitle}
              onChange={(e) => setCaptainTitle(e.target.value)}
              className="w-full px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8]"
            />
          </div>
        </div>

        <div>
          <div className="text-xs font-semibold text-[#e7dac0] mb-1.5">Captain Portrait Style</div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {CAPTAIN_PORTRAITS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPortraitId(p.id)}
                className={`px-2.5 py-2 rounded text-xs text-left flex items-center gap-2 cursor-pointer border ${
                  portraitId === p.id
                    ? 'bg-[#2c2113] border-[#ffd86b] text-[#fbf0d8]'
                    : 'bg-[#120e0a] border-[#c89a4d]/25 text-[#cbbca1] hover:bg-[#1f1812]'
                }`}
              >
                <span
                  className="w-5 h-5 rounded flex items-center justify-center font-mono-num text-[10px] font-bold"
                  style={{ backgroundColor: `${p.accent}28`, color: p.accent }}
                >
                  {p.glyph}
                </span>
                <span className="truncate">{p.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="text-xs font-semibold text-[#e7dac0] mb-1.5">Profile Emblem</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {CAPTAIN_EMBLEMS.map((em) => (
              <button
                key={em.id}
                type="button"
                onClick={() => setEmblemId(em.id)}
                className={`px-2.5 py-1.5 rounded text-xs flex items-center gap-1.5 cursor-pointer border ${
                  emblemId === em.id
                    ? 'bg-[#2c2113] border-[#ffd86b] text-[#ffd86b] font-semibold'
                    : 'bg-[#120e0a] border-[#c89a4d]/25 text-[#cbbca1] hover:bg-[#1f1812]'
                }`}
              >
                <span>{em.symbol}</span>
                <span className="truncate text-[11px]">{em.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="cp-ship" className="block text-xs font-semibold text-[#e7dac0] mb-1">
              Preferred Ship Showcase
            </label>
            <select
              id="cp-ship"
              value={preferredShipClass}
              onChange={(e) => setPreferredShipClass(e.target.value)}
              className="w-full px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8]"
            >
              {SHIP_SHOWCASE_OPTIONS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="cp-vis" className="block text-xs font-semibold text-[#e7dac0] mb-1">
              Profile Visibility
            </label>
            <select
              id="cp-vis"
              data-testid="profile-visibility-select"
              value={visibility}
              onChange={(e) => setVisibility(e.target.value as ProfileVisibility)}
              className="w-full px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8]"
            >
              <option value="public">Public Profile (Visible to all captains)</option>
              <option value="friends_only">Friends Only (Visible to accepted friends)</option>
              <option value="private">Private (Minimal identity only)</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="cp-bio" className="block text-xs font-semibold text-[#e7dac0] mb-1">
            Captain Bio &amp; Motto (Optional)
          </label>
          <textarea
            id="cp-bio"
            rows={2}
            maxLength={180}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Share your favorite sea lanes, guild goals, or maritime tales..."
            className="w-full px-3 py-2 rounded bg-[#120e0a] border border-[#c89a4d]/35 text-xs text-[#fbf0d8]"
          />
        </div>

        <label className="flex items-center gap-2 text-xs text-[#d6cab2] cursor-pointer">
          <input
            type="checkbox"
            checked={showOnlineStatus}
            onChange={(e) => setShowOnlineStatus(e.target.checked)}
            className="accent-[#c98f2e]"
          />
          Display my online / session presence to eligible captains
        </label>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            data-testid="profile-save-btn"
            disabled={saving}
            className="gold-cta px-5 py-2 rounded text-xs font-display font-bold text-[#140d06] cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Captain Profile'}
          </button>
        </div>
      </form>
    </div>
  );
};
