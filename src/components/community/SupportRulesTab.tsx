import React, { useState } from 'react';
import {
  COMMUNITY_RULES,
  SUPPORT_GUIDE_ITEMS,
} from '../../game/communityLaunchData';
import type { SupportGuideItem } from '../../shared/releaseTypes';

interface SupportRulesTabProps {
  onOpenHandbook?: () => void;
  onOpenFeedback?: (tab?: 'feedback' | 'bug') => void;
  onGoToSafety?: () => void;
}

type SupportSectionFilter = 'all' | SupportGuideItem['section'];

const SECTION_LABELS: Array<{ id: SupportSectionFilter; label: string }> = [
  { id: 'all', label: 'All Topics' },
  { id: 'controls', label: 'Controls' },
  { id: 'gameplay', label: 'Gameplay Help' },
  { id: 'account', label: 'Account Help' },
  { id: 'saves', label: 'Save Help' },
  { id: 'faq', label: 'FAQ' },
];

export const SupportRulesTab: React.FC<SupportRulesTabProps> = ({
  onOpenHandbook,
  onOpenFeedback,
  onGoToSafety,
}) => {
  const [section, setSection] = useState<SupportSectionFilter>('all');

  const filteredItems =
    section === 'all'
      ? SUPPORT_GUIDE_ITEMS
      : SUPPORT_GUIDE_ITEMS.filter((item) => item.section === section);

  return (
    <div data-testid="community-support-rules-tab" className="space-y-6">
      {/* Player Support Center */}
      <section className="rounded-lg bg-[#0e1925] border border-[#c89a4d]/40 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-[#ffd86b]">
              Player Support Center
            </h3>
            <p className="text-xs text-[#cbbca3]">
              Quick answers for controls, stuck ships, performance presets, account access, and local save recovery.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onOpenHandbook && (
              <button
                type="button"
                onClick={onOpenHandbook}
                className="px-3 py-1.5 rounded bg-[#1a2937] hover:bg-[#24384c] border border-[#c89a4d]/40 text-xs font-semibold text-[#f3e5c7] cursor-pointer"
              >
                Open Captain’s Handbook [?]
              </button>
            )}
            {onOpenFeedback && (
              <button
                type="button"
                data-testid="support-report-problem-btn"
                onClick={() => onOpenFeedback('bug')}
                className="gold-cta px-3.5 py-1.5 rounded text-xs font-display font-bold text-[#140e08] cursor-pointer"
              >
                Report a Problem
              </button>
            )}
          </div>
        </div>

        {/* Section Filter Buttons */}
        <div className="flex flex-wrap gap-1.5">
          {SECTION_LABELS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                section === item.id
                  ? 'bg-[#c98f2e] text-[#140e08]'
                  : 'bg-[#162433] text-[#d6c8af] border border-[#c89a4d]/25 hover:bg-[#1f3246]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* FAQ / Support Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="rounded bg-[#151e29] border border-[#c89a4d]/25 p-3.5 space-y-1.5"
            >
              <div className="text-[10px] uppercase tracking-wider text-[#8be3b1] font-semibold">
                {item.section}
              </div>
              <h4 className="text-xs font-bold text-[#f7e5be] leading-snug">{item.question}</h4>
              <p className="text-[11px] text-[#d6c8af] leading-relaxed">{item.answer}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Community Rules & Social Safety Guidelines */}
      <section className="rounded-lg bg-[#17130f] border border-[#c89a4d]/40 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#c89a4d]/25 pb-2.5">
          <div>
            <h3 className="font-display text-base font-bold text-[#ffd86b]">
              Community Rules &amp; Social Safety
            </h3>
            <p className="text-xs text-[#cbbca3]">
              Every Captain sailing in the Shared Ocean or Pirate Assembly agrees to uphold fair play and respectful conduct.
            </p>
          </div>
          {onGoToSafety && (
            <button
              type="button"
              onClick={onGoToSafety}
              className="px-3 py-1.5 rounded bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 text-xs font-semibold text-[#ffd86b] cursor-pointer"
            >
              Open Mute / Block / Privacy Tools
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {COMMUNITY_RULES.map((rule) => (
            <div
              key={rule.id}
              className="rounded bg-[#110e0b] border border-[#c89a4d]/25 p-3 space-y-1"
            >
              <div className="text-xs font-bold text-[#f5e7ca]">{rule.title}</div>
              <p className="text-[11px] text-[#d6c8af] leading-relaxed">{rule.rule}</p>
              <p className="text-[10px] text-[#9ed8f8]">{rule.enforcementNote}</p>
            </div>
          ))}
        </div>

        {/* Honest Moderation Limitations Notice */}
        <div className="rounded bg-[#261c12] border border-[#e2b254]/45 p-3 text-[11px] text-[#f3dfb6] leading-relaxed">
          <strong className="text-[#ffd86b]">Moderation &amp; Safety Transparency:</strong> In-game{' '}
          <strong>Mute</strong>, <strong>Block</strong>, <strong>Privacy Permissions</strong>, and server-side{' '}
          <strong>Abuse Reports</strong> work immediately. During this Closed Community Playtest, submitted player
          reports are reviewed manually by server operators — there is no automated 24/7 AI moderation or instant ban
          enforcement yet. Please mute or block disruptive players right away and file a report for operator review.
        </div>
      </section>
    </div>
  );
};
