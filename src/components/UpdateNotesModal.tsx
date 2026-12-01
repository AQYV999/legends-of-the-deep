import React, { useState } from 'react';
import {
  CHANGELOG_ENTRIES,
  GAME_VERSION_INFO,
  PLAYTEST_CHECKLIST,
} from '../game/version';

export const UpdateNotesModal: React.FC<{
  onOpenFeedback?: () => void;
  onClose: () => void;
}> = ({ onOpenFeedback, onClose }) => {
  const [tab, setTab] = useState<'notes' | 'playtest'>('notes');

  return (
    <div
      data-testid="update-notes-modal"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#060d14]/86 p-4"
    >
      <div className="parchment-panel rounded-lg w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-[#c89a4d]/35">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-[#e2b45c] font-semibold">
              {GAME_VERSION_INFO.releaseStage} · {GAME_VERSION_INFO.channel} · Build {GAME_VERSION_INFO.buildDate}
            </div>
            <h2 className="font-display text-xl font-bold text-[#f7e5be]">
              Update Notes — v{GAME_VERSION_INFO.version} ({GAME_VERSION_INFO.codename})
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

        <div className="px-6 py-2.5 bg-[#17120d] border-b border-[#c89a4d]/25 flex items-center justify-between gap-2">
          <div className="flex gap-2" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'notes'}
              onClick={() => setTab('notes')}
              className={`px-3.5 py-1.5 rounded text-xs font-bold cursor-pointer ${
                tab === 'notes'
                  ? 'bg-[#c98f2e] text-[#140e08]'
                  : 'bg-[#211912] text-[#d6c8af] border border-[#c89a4d]/30'
              }`}
            >
              Changelog &amp; Known Issues
            </button>
            <button
              type="button"
              role="tab"
              data-testid="tab-playtest-checklist"
              aria-selected={tab === 'playtest'}
              onClick={() => setTab('playtest')}
              className={`px-3.5 py-1.5 rounded text-xs font-bold cursor-pointer ${
                tab === 'playtest'
                  ? 'bg-[#c98f2e] text-[#140e08]'
                  : 'bg-[#211912] text-[#d6c8af] border border-[#c89a4d]/30'
              }`}
            >
              Playtest Checklist
            </button>
          </div>
          {onOpenFeedback && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFeedback();
              }}
              className="px-3 py-1.5 bg-[#1a2b38] hover:bg-[#243c4e] border border-[#5cb6ff]/45 rounded text-[11px] font-semibold text-[#bce3ff] cursor-pointer"
            >
              Submit Feedback / Bug
            </button>
          )}
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {tab === 'notes' &&
            CHANGELOG_ENTRIES.map((entry) => {
              const hasStructured =
                (entry.newFeatures && entry.newFeatures.length > 0) ||
                (entry.improvements && entry.improvements.length > 0) ||
                (entry.bugFixes && entry.bugFixes.length > 0);

              return (
                <section
                  key={entry.version}
                  className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#c89a4d]/20 pb-2">
                    <h3 className="font-display text-base font-bold text-[#ffd86b]">
                      v{entry.version} — {entry.codename}
                    </h3>
                    <span className="font-mono-num text-[11px] text-[#baa98f]">{entry.date}</span>
                  </div>

                  {hasStructured ? (
                    <div className="space-y-3">
                      {entry.newFeatures && entry.newFeatures.length > 0 && (
                        <div>
                          <div className="text-[11px] uppercase tracking-wider text-[#8be3b1] font-semibold mb-1">
                            New Features
                          </div>
                          <ul className="list-disc pl-5 space-y-1 text-xs text-[#e5d8bf] leading-relaxed">
                            {entry.newFeatures.map((item, i) => (
                              <li key={i}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {entry.improvements && entry.improvements.length > 0 && (
                        <div>
                          <div className="text-[11px] uppercase tracking-wider text-[#7dd3fc] font-semibold mb-1">
                            Improvements
                          </div>
                          <ul className="list-disc pl-5 space-y-1 text-xs text-[#e5d8bf] leading-relaxed">
                            {entry.improvements.map((item, i) => (
                              <li key={i}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {entry.bugFixes && entry.bugFixes.length > 0 && (
                        <div>
                          <div className="text-[11px] uppercase tracking-wider text-[#fde047] font-semibold mb-1">
                            Bug Fixes
                          </div>
                          <ul className="list-disc pl-5 space-y-1 text-xs text-[#e5d8bf] leading-relaxed">
                            {entry.bugFixes.map((item, i) => (
                              <li key={i}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-[#8be3b1] font-semibold mb-1.5">
                        Verified Highlights
                      </div>
                      <ul className="list-disc pl-5 space-y-1 text-xs text-[#e5d8bf] leading-relaxed">
                        {entry.highlights.map((h, i) => (
                          <li key={i}>{h}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {entry.knownIssues.length > 0 && (
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-[#f2a679] font-semibold mb-1.5">
                        Known Issues &amp; Environment Notes
                      </div>
                      <ul className="list-disc pl-5 space-y-1 text-xs text-[#d6c6ac] leading-relaxed">
                        {entry.knownIssues.map((issue, i) => (
                          <li key={i}>{issue}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="text-[11px] text-[#bcae94] pt-1 border-t border-[#c89a4d]/20">
                    <span className="text-[#ffd86b] font-semibold">Save Compatibility:</span>{' '}
                    {entry.saveCompatibility}
                  </div>
                </section>
              );
            })}

          {tab === 'playtest' && (
            <div className="space-y-4">
              {PLAYTEST_CHECKLIST.map((section) => (
                <section
                  key={section.id}
                  className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-4 space-y-2"
                >
                  <h3 className="font-display text-base font-bold text-[#ffd86b]">
                    {section.title}
                  </h3>
                  <ul className="list-disc pl-5 space-y-1.5 text-xs text-[#e5d8bf] leading-relaxed">
                    {section.items.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
