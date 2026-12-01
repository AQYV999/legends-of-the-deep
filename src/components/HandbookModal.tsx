import React, { useMemo, useState } from 'react';
import {
  HANDBOOK_CATEGORIES,
  searchHandbookTopics,
  type HandbookCategoryId,
  type HandbookOverlayLink,
} from '../game/handbookData';

export const HandbookModal: React.FC<{
  onOpenOverlay?: (overlay: HandbookOverlayLink) => void;
  onOpenFeedback?: () => void;
  onClose: () => void;
}> = ({ onOpenOverlay, onOpenFeedback, onClose }) => {
  const [selectedCategory, setSelectedCategory] = useState<HandbookCategoryId | 'all'>('all');
  const [query, setQuery] = useState('');

  const filteredTopics = useMemo(
    () => searchHandbookTopics(query, selectedCategory),
    [query, selectedCategory],
  );

  return (
    <div
      data-testid="handbook-modal"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#060d14]/86 p-4"
    >
      <div className="parchment-panel rounded-lg w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-[#c89a4d]/35">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-[#e2b45c] font-semibold">
              In-Game Knowledge Reference
            </div>
            <h2 className="font-display text-xl font-bold text-[#f7e5be]">
              Captain&apos;s Handbook
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {onOpenFeedback && (
              <button
                type="button"
                onClick={onOpenFeedback}
                className="px-3.5 py-2 bg-[#1a2b38] hover:bg-[#233a4b] border border-[#5cb6ff]/45 rounded text-xs font-semibold text-[#bce3ff] cursor-pointer"
              >
                Send Feedback / Bug Report
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer"
            >
              Close [?]
            </button>
          </div>
        </div>

        {/* Search & Category Bar */}
        <div className="px-6 py-3 bg-[#17120d] border-b border-[#c89a4d]/25 space-y-2.5">
          <div className="flex items-center gap-2">
            <label htmlFor="handbook-search" className="sr-only">
              Search Captain Handbook
            </label>
            <input
              id="handbook-search"
              data-testid="handbook-search-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search controls, sailing, cannons, diving, treasure, fleet, saves..."
              className="w-full px-3.5 py-2 rounded bg-[#0e0b08] border border-[#c89a4d]/40 text-xs text-[#f5e7cb] placeholder-[#9c8c73]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="px-3 py-2 bg-[#241b13] hover:bg-[#33261a] border border-[#c89a4d]/35 rounded text-xs text-[#d6cab2] cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Handbook categories">
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'all'}
              onClick={() => setSelectedCategory('all')}
              className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-[#c98f2e] text-[#140e08]'
                  : 'bg-[#211912] text-[#d6c8af] border border-[#c89a4d]/30 hover:bg-[#2d2218]'
              }`}
            >
              All Topics
            </button>
            {HANDBOOK_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                data-handbook-cat={cat.id}
                aria-selected={selectedCategory === cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-[#c98f2e] text-[#140e08]'
                    : 'bg-[#211912] text-[#d6c8af] border border-[#c89a4d]/30 hover:bg-[#2d2218]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Topic List */}
        <div className="p-6 overflow-y-auto space-y-3.5 flex-1">
          {filteredTopics.length === 0 ? (
            <div className="bg-[#1b1510] border border-[#c89a4d]/25 rounded p-6 text-center space-y-2">
              <div className="font-display text-sm font-bold text-[#f7e5be]">
                No matching handbook entries
              </div>
              <p className="text-xs text-[#bfb096]">
                Try searching for a keyword like &quot;helm&quot;, &quot;cannon&quot;, &quot;oxygen&quot;, &quot;trade&quot;, or &quot;fleet&quot;.
              </p>
            </div>
          ) : (
            filteredTopics.map((topic) => (
              <article
                key={topic.id}
                data-handbook-topic={topic.id}
                className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-[#d9a441] font-semibold">
                      {HANDBOOK_CATEGORIES.find((c) => c.id === topic.category)?.label ?? topic.category}
                    </div>
                    <h3 className="font-display text-base font-bold text-[#faf0d7]">
                      {topic.title}
                    </h3>
                    <p className="text-xs text-[#d6cab2] mt-0.5">{topic.summary}</p>
                  </div>
                  {topic.openOverlay && onOpenOverlay && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenOverlay(topic.openOverlay!.id);
                      }}
                      className="px-3 py-1.5 bg-[#292017] hover:bg-[#3a2c1e] border border-[#c89a4d]/50 rounded text-[11px] font-semibold text-[#ffe3a3] cursor-pointer shrink-0"
                    >
                      {topic.openOverlay.label}
                    </button>
                  )}
                </div>

                <ul className="list-disc pl-5 space-y-1 text-xs text-[#e2d6be] leading-relaxed">
                  {topic.details.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>

                {topic.controls.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#c89a4d]/20">
                    <span className="text-[10px] uppercase tracking-wider text-[#b3a286] mr-1">
                      Keys:
                    </span>
                    {topic.controls.map((ctrl) => (
                      <span
                        key={ctrl}
                        className="font-mono-num text-[11px] px-2 py-0.5 rounded bg-[#100c09] border border-[#c89a4d]/35 text-[#ffd86b]"
                      >
                        {ctrl}
                      </span>
                    ))}
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
