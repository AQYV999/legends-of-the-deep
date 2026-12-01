import React from 'react';
import { COMMUNITY_ACTIVITIES } from '../game/communityLaunchData';
import type { SaveSlotSummary } from '../game/saveSlots';
import { CHANGELOG_ENTRIES, formatVersionBadge, GAME_VERSION_INFO } from '../game/version';

export interface ReturningCaptainSummary {
  captainName: string;
  slotId: number;
  level: number;
  gold: number;
  rankTitle: string;
  islandsCharted: number;
  savedAt: number | null;
  activeQuestTitle?: string;
  unfinishedHighlights: string[];
}

interface WelcomeModalProps {
  returningSummary: ReturningCaptainSummary | null;
  hasUnreadVersionUpdate: boolean;
  onStartAdventure: () => void;
  onOpenControls: () => void;
  onOpenHandbook: () => void;
  onOpenUpdateNotes: () => void;
  onOpenKnownIssues: () => void;
  onOpenCommunityHub: () => void;
  onDismiss: (dontShowAgainForVersion: boolean) => void;
}

export function buildReturningCaptainSummary(
  activeSlot: SaveSlotSummary | undefined,
  extra?: {
    activeQuestTitle?: string;
    veilDiscoveredCount?: number;
    abyssDiscoveredCount?: number;
    campaignChapter?: number;
  },
): ReturningCaptainSummary | null {
  if (!activeSlot || !activeSlot.hasData) return null;
  const unfinishedHighlights: string[] = [];
  if (extra?.activeQuestTitle) {
    unfinishedHighlights.push(`Active Voyage: ${extra.activeQuestTitle}`);
  }
  if (typeof extra?.campaignChapter === 'number' && extra.campaignChapter < 6) {
    unfinishedHighlights.push(`Story Campaign: Chapter ${extra.campaignChapter} in progress`);
  }
  if (typeof extra?.veilDiscoveredCount === 'number' && extra.veilDiscoveredCount < 4) {
    unfinishedHighlights.push(
      `The Veil of Stars [9]: ${extra.veilDiscoveredCount}/4 hidden astral islands charted`,
    );
  }
  if (typeof extra?.abyssDiscoveredCount === 'number' && extra.abyssDiscoveredCount < 5) {
    unfinishedHighlights.push(
      `The Endless Abyss [B]: ${extra.abyssDiscoveredCount}/5 deep-sea biomes explored`,
    );
  }
  if (unfinishedHighlights.length === 0) {
    unfinishedHighlights.push('All core seas open — chart Veil constellations [9], dive the Abyss [B], or command your Fleet [T].');
  }
  return {
    captainName: activeSlot.captainName ?? 'Captain',
    slotId: activeSlot.slotId,
    level: activeSlot.level ?? 1,
    gold: activeSlot.gold ?? 0,
    rankTitle: activeSlot.rankTitle ?? 'Sailor',
    islandsCharted: activeSlot.islandsCharted ?? 1,
    savedAt: activeSlot.savedAt,
    activeQuestTitle: extra?.activeQuestTitle,
    unfinishedHighlights,
  };
}

export const WelcomeModal: React.FC<WelcomeModalProps> = ({
  returningSummary,
  hasUnreadVersionUpdate,
  onStartAdventure,
  onOpenControls,
  onOpenHandbook,
  onOpenUpdateNotes,
  onOpenKnownIssues,
  onOpenCommunityHub,
  onDismiss,
}) => {
  const isReturning = Boolean(returningSummary);
  const latestNotes = CHANGELOG_ENTRIES[0];

  return (
    <div
      data-testid="welcome-modal"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#040a11]/86 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isReturning ? 'Welcome Back, Captain' : 'Welcome to Legends of the Deep'}
    >
      <div className="parchment-panel rounded-lg w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden border border-[#c89a4d]/60 shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 bg-[#0c1622] border-b border-[#c89a4d]/40 flex items-start justify-between gap-4">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-[#7ef2b8] font-semibold">
              {formatVersionBadge()} · {GAME_VERSION_INFO.releaseStage} · {GAME_VERSION_INFO.codename}
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#f7e5be] tracking-wide mt-0.5">
              {isReturning
                ? `Welcome Back, ${returningSummary!.captainName}`
                : 'WELCOME TO LEGENDS OF THE DEEP'}
            </h2>
          </div>
          <button
            type="button"
            data-testid="welcome-dismiss-btn"
            onClick={() => onDismiss(true)}
            className="px-3 py-1.5 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer shrink-0"
          >
            Close
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs text-[#e5d8bf] leading-relaxed">
          {!isReturning ? (
            <>
              <p className="text-sm text-[#f3e5c8] leading-relaxed">
                Chart an open 3D pirate ocean from Tortuga Harbor to the Shattered Isles, the Endless Abyss, and the starlit Veil of Stars. Sail solo at your own pace or join fellow captains on the Shared Ocean.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded bg-[#141c24] border border-[#c89a4d]/30 space-y-1">
                  <div className="font-display text-xs font-bold text-[#ffd86b]">Sailing &amp; Exploration</div>
                  <p className="text-[11px] text-[#d3c5aa]">
                    Board your vessel with <strong className="text-[#fff0cc]">[E]</strong>, raise anchor with <strong className="text-[#fff0cc]">[Space]</strong>, harness the wind with <strong className="text-[#fff0cc]">[W/S/A/D]</strong>, and chart hidden islands.
                  </p>
                </div>
                <div className="p-3.5 rounded bg-[#141c24] border border-[#c89a4d]/30 space-y-1">
                  <div className="font-display text-xs font-bold text-[#ffd86b]">Treasure &amp; Progression</div>
                  <p className="text-[11px] text-[#d3c5aa]">
                    Unearth buried chests, dive deep-sea wrecks <strong className="text-[#fff0cc]">[C]</strong>, sell hauls at port, upgrade hull &amp; cannons, and recruit a loyal crew.
                  </p>
                </div>
                <div className="p-3.5 rounded bg-[#141c24] border border-[#c89a4d]/30 space-y-1">
                  <div className="font-display text-xs font-bold text-[#ffd86b]">Fleets, Campaigns &amp; Stars</div>
                  <p className="text-[11px] text-[#d3c5aa]">
                    Command pirate fleets <strong className="text-[#fff0cc]">[T]</strong>, shape Seven Seas diplomacy <strong className="text-[#fff0cc]">[7]</strong>, and navigate lunar tides in The Veil of Stars <strong className="text-[#fff0cc]">[9]</strong>.
                  </p>
                </div>
                <div className="p-3.5 rounded bg-[#141c24] border border-[#c89a4d]/30 space-y-1">
                  <div className="font-display text-xs font-bold text-[#ffd86b]">Community &amp; Support</div>
                  <p className="text-[11px] text-[#d3c5aa]">
                    Open Community Hub <strong className="text-[#fff0cc]">[8]</strong> anytime for guilds, leaderboards, playtest news, FAQ guides, and bug reporting.
                  </p>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Returning Captain Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 rounded bg-[#141c24] border border-[#c89a4d]/30 text-center">
                  <div className="text-[10px] uppercase tracking-wider text-[#baa98f]">Captain Level</div>
                  <div className="font-mono-num text-base font-bold text-[#f7e5be] mt-0.5">
                    Lv.{returningSummary!.level}
                  </div>
                </div>
                <div className="p-3 rounded bg-[#141c24] border border-[#c89a4d]/30 text-center">
                  <div className="text-[10px] uppercase tracking-wider text-[#baa98f]">Treasury</div>
                  <div className="font-mono-num text-base font-bold text-[#ffd86b] mt-0.5">
                    {returningSummary!.gold}g
                  </div>
                </div>
                <div className="p-3 rounded bg-[#141c24] border border-[#c89a4d]/30 text-center">
                  <div className="text-[10px] uppercase tracking-wider text-[#baa98f]">Captain Rank</div>
                  <div className="text-xs font-bold text-[#8adbf9] mt-1 truncate">
                    {returningSummary!.rankTitle}
                  </div>
                </div>
                <div className="p-3 rounded bg-[#141c24] border border-[#c89a4d]/30 text-center">
                  <div className="text-[10px] uppercase tracking-wider text-[#baa98f]">Islands Charted</div>
                  <div className="font-mono-num text-base font-bold text-[#8be3b1] mt-0.5">
                    {returningSummary!.islandsCharted}
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded bg-[#1b1510] border border-[#c89a4d]/30 space-y-1.5">
                <div className="text-[11px] uppercase tracking-wider text-[#ffd86b] font-semibold">
                  Active Voyage &amp; Unfinished Expeditions (Save Slot {returningSummary!.slotId})
                </div>
                <ul className="list-disc pl-5 space-y-1 text-xs text-[#e5d8bf]">
                  {returningSummary!.unfinishedHighlights.map((line, idx) => (
                    <li key={idx}>{line}</li>
                  ))}
                </ul>
              </div>

              {hasUnreadVersionUpdate && latestNotes && (
                <div className="p-3.5 rounded bg-[#10241d] border border-[#34d399]/35 space-y-1.5">
                  <div className="text-[11px] uppercase tracking-wider text-[#8be3b1] font-semibold">
                    What’s New in v{latestNotes.version} ({latestNotes.codename})
                  </div>
                  <ul className="list-disc pl-5 space-y-1 text-xs text-[#d6f5e6]">
                    {(latestNotes.newFeatures ?? latestNotes.highlights).slice(0, 3).map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="p-3 rounded bg-[#141c24] border border-[#c89a4d]/25 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="text-[#d6c6ac]">
                  <strong className="text-[#ffd86b]">Featured Activity:</strong> {COMMUNITY_ACTIVITIES[0].title} —{' '}
                  {COMMUNITY_ACTIVITIES[0].objective}
                </span>
              </div>
            </>
          )}

          {/* Quick Links Row */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
            <button
              type="button"
              data-testid="welcome-controls-btn"
              onClick={onOpenControls}
              className="px-3 py-2 rounded bg-[#1b1510] hover:bg-[#2a2017] border border-[#c89a4d]/35 text-xs font-semibold text-[#f3e5c7] cursor-pointer text-left"
            >
              Learn the Controls
            </button>
            <button
              type="button"
              data-testid="welcome-handbook-btn"
              onClick={onOpenHandbook}
              className="px-3 py-2 rounded bg-[#1b1510] hover:bg-[#2a2017] border border-[#c89a4d]/35 text-xs font-semibold text-[#f3e5c7] cursor-pointer text-left"
            >
              Captain’s Handbook [?]
            </button>
            <button
              type="button"
              data-testid="welcome-updates-btn"
              onClick={onOpenUpdateNotes}
              className="px-3 py-2 rounded bg-[#1b1510] hover:bg-[#2a2017] border border-[#c89a4d]/35 text-xs font-semibold text-[#f3e5c7] cursor-pointer text-left"
            >
              Latest Updates
            </button>
            <button
              type="button"
              data-testid="welcome-known-issues-btn"
              onClick={onOpenKnownIssues}
              className="px-3 py-2 rounded bg-[#1b1510] hover:bg-[#2a2017] border border-[#c89a4d]/35 text-xs font-semibold text-[#f2a679] cursor-pointer text-left"
            >
              Known Issues
            </button>
            <button
              type="button"
              data-testid="welcome-community-btn"
              onClick={onOpenCommunityHub}
              className="px-3 py-2 rounded bg-[#1b1510] hover:bg-[#2a2017] border border-[#c89a4d]/35 text-xs font-semibold text-[#ffe394] cursor-pointer text-left sm:col-span-2"
            >
              Open Community Hub &amp; Support Center [8]
            </button>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="px-6 py-3.5 bg-[#0c1622] border-t border-[#c89a4d]/35 flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] text-[#baa98f]">
            Reopen anytime via Community Hub [8] or Title Screen.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onDismiss(true)}
              className="px-3.5 py-2 rounded bg-[#1c2836] hover:bg-[#263649] border border-[#c89a4d]/35 text-xs font-semibold text-[#e5d8bf] cursor-pointer"
            >
              Title Screen
            </button>
            <button
              type="button"
              data-testid="welcome-start-btn"
              onClick={onStartAdventure}
              className="gold-cta px-5 py-2 rounded text-xs font-display font-bold text-[#140e08] tracking-wide cursor-pointer"
            >
              {isReturning ? 'Continue Voyage' : 'Start Adventure'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
