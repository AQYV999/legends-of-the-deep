import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Circle,
  Compass,
  Crown,
  Film,
  Lock,
  Scale,
  ScrollText,
  Skull,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  getActiveObjective,
  getCurrentChapter,
  getObjectiveProgressText,
  getRelationshipTierLabel,
  resolveCampaignEnding,
} from '../game/campaign';
import {
  CAMPAIGN_CHAPTERS,
  CUTSCENES,
  LORE_ENTRIES,
  STORY_BOSSES,
  STORY_CHARACTERS,
  STORY_CHARACTER_ORDER,
} from '../game/campaignData';
import type { CampaignState, CutsceneId } from '../game/campaignTypes';
import { CharacterCrestSvg } from './DialogueModal';

interface CampaignJournalModalProps {
  campaign: CampaignState;
  onReplayCutscene: (id: CutsceneId) => void;
  onClose: () => void;
}

type JournalTab = 'campaign' | 'characters' | 'lore' | 'choices';

export const CampaignJournalModal: React.FC<CampaignJournalModalProps> = ({
  campaign,
  onReplayCutscene,
  onClose,
}) => {
  const [tab, setTab] = useState<JournalTab>('campaign');
  const currentChapter = getCurrentChapter(campaign);
  const activeObjective = getActiveObjective(campaign);
  const ending = resolveCampaignEnding(campaign);

  const nonSynthesisDiscovered = campaign.discoveredLoreIds.filter(
    (id) => id !== 'lore_hidden_truth_drowning',
  ).length;
  const hiddenTruthUnlocked = campaign.discoveredLoreIds.includes('lore_hidden_truth_drowning');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      data-testid="campaign-journal-modal"
    >
      <div className="w-full max-w-5xl max-h-[88vh] flex flex-col rounded-xl border border-[#d6b26a]/45 bg-[#0c1623]/97 shadow-[0_28px_80px_rgba(0,0,0,0.85)] overflow-hidden">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-4 border-b border-[#d6b26a]/25 bg-gradient-to-r from-[#16273c] via-[#101e2f] to-[#0b1521] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#e3be72]/45 bg-[#1b2f47] text-[#f0cc7c]">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-pirate text-2xl text-[#f7e7c4] tracking-wide">
                The Forgotten Legacy
              </h2>
              <p className="text-xs text-[#9cb4cb]">
                Story Campaign Journal · Chapter {campaign.currentChapterNumber} of{' '}
                {CAMPAIGN_CHAPTERS.length} · {campaign.discoveredLoreIds.length}/{LORE_ENTRIES.length} Lore
                Discovered
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Story Journal"
            className="rounded-lg border border-[#d6b26a]/30 bg-[#152436] p-2 text-[#d9c49e] hover:bg-[#1f344d] hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-[#d6b26a]/20 bg-[#0e1a29] px-6 py-2.5">
          {(
            [
              { id: 'campaign', label: 'Main Campaign', icon: Compass },
              { id: 'characters', label: `Characters (${STORY_CHARACTER_ORDER.length})`, icon: Users },
              {
                id: 'lore',
                label: `Lore Archive (${campaign.discoveredLoreIds.length}/${LORE_ENTRIES.length})`,
                icon: ScrollText,
              },
              { id: 'choices', label: `Choices (${campaign.choices.length})`, icon: Scale },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              data-testid={`journal-tab-${id}`}
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium transition border ${
                tab === id
                  ? 'border-[#e6c274]/70 bg-[#233852] text-[#fff2d2]'
                  : 'border-transparent bg-transparent text-[#9bb3ca] hover:bg-[#152538] hover:text-[#e5eef7]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* TAB 1: MAIN CAMPAIGN */}
          {tab === 'campaign' && (
            <>
              {/* Ending Summary Banner if Completed */}
              {ending && (
                <div className="rounded-xl border border-[#5eead4]/45 bg-gradient-to-br from-[#102d38] to-[#0d1c2b] p-5 space-y-2">
                  <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#6bf2d5]">
                    <Crown className="w-4 h-4" />
                    Campaign Concluded · {ending.titleReward}
                  </div>
                  <h3 className="font-pirate text-2xl text-[#fff3d1]">{ending.title}</h3>
                  <p className="text-sm text-[#dcebf4] leading-relaxed">{ending.epilogue}</p>
                  {ending.factionOutcome && (
                    <p className="text-xs text-[#9ed8cc] pt-1">{ending.factionOutcome}</p>
                  )}
                </div>
              )}

              {/* Active Chapter Card */}
              {!campaign.campaignCompleted && (
                <div className="rounded-xl border border-[#e3be72]/45 bg-gradient-to-br from-[#17283d] to-[#101c2b] p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="text-[11px] uppercase tracking-[0.2em] text-[#e3be72]">
                        Active Chapter · {currentChapter.subtitle}
                      </div>
                      <h3 className="font-pirate text-2xl text-[#fbf0d5] mt-0.5">
                        {currentChapter.title}
                      </h3>
                    </div>
                    <div className="rounded-lg border border-[#d6b26a]/30 bg-[#0d1826]/90 px-3 py-1.5 text-xs text-[#f0cf82]">
                      Reward: {currentChapter.reward.gold}g · {currentChapter.reward.xp} XP
                      {currentChapter.reward.title ? ` · "${currentChapter.reward.title}"` : ''}
                    </div>
                  </div>
                  <p className="text-sm text-[#c8d8e8] leading-relaxed">{currentChapter.summary}</p>

                  {/* Objectives Checklist */}
                  <div className="space-y-2 pt-1">
                    {currentChapter.objectives.map((obj) => {
                      const done = campaign.completedObjectiveIds.includes(obj.id);
                      const isCurrent = activeObjective?.id === obj.id;
                      const countText = getObjectiveProgressText(campaign, obj);
                      return (
                        <div
                          key={obj.id}
                          className={`flex items-start gap-3 rounded-lg border px-3.5 py-2.5 ${
                            done
                              ? 'border-[#38b89a]/35 bg-[#0e2629]/65 text-[#9fe5d3]'
                              : isCurrent
                                ? 'border-[#e6c274]/55 bg-[#1f334a]/90 text-[#fff4d8]'
                                : 'border-[#ffffff]/10 bg-[#0c1623]/60 text-[#7f97af]'
                          }`}
                        >
                          {done ? (
                            <CheckCircle2 className="w-4 h-4 mt-0.5 text-[#52f0c0] shrink-0" />
                          ) : (
                            <Circle
                              className={`w-4 h-4 mt-0.5 shrink-0 ${
                                isCurrent ? 'text-[#f0c76e]' : 'text-[#556d85]'
                              }`}
                            />
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2 text-sm font-medium">
                              <span className={done ? 'line-through opacity-80' : ''}>
                                {obj.title}
                              </span>
                              {countText && !done && (
                                <span className="text-xs text-[#f0c76e] font-semibold">
                                  {countText}
                                </span>
                              )}
                            </div>
                            <p className="text-xs opacity-80 mt-0.5">{obj.description}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Earned Story Titles & First Dynasty Relics */}
              {(campaign.earnedStoryTitles.length > 0 || campaign.collectedStoryArtifacts.length > 0) && (
                <div className="rounded-xl border border-[#d6b26a]/30 bg-[#101c2b] p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-[#e3be72] mb-2">
                      <Award className="w-3.5 h-3.5" />
                      Earned Story Titles
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {campaign.earnedStoryTitles.length > 0 ? (
                        campaign.earnedStoryTitles.map((t) => (
                          <span
                            key={t}
                            className="rounded border border-[#e3be72]/45 bg-[#1f3147] px-2.5 py-1 text-xs text-[#fff1cf] font-medium"
                          >
                            {t}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-[#7f97af]">Complete Chapter I to earn your first title.</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-[#6bf2d5] mb-2">
                      <Sparkles className="w-3.5 h-3.5" />
                      Recovered Story Artifacts
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {campaign.collectedStoryArtifacts.length > 0 ? (
                        campaign.collectedStoryArtifacts.map((art) => (
                          <span
                            key={art}
                            className="rounded border border-[#52f0c0]/40 bg-[#0d282c] px-2.5 py-1 text-xs text-[#a3f7e2]"
                          >
                            {art}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-[#7f97af]">Recover First Dynasty relics across the campaign.</span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Replayable Discovered Cutscenes */}
              {campaign.seenCutsceneIds.length > 0 && (
                <div className="rounded-xl border border-[#d6b26a]/25 bg-[#101c2b] p-4">
                  <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#c8a35f] mb-2.5">
                    <Film className="w-3.5 h-3.5" />
                    Unlocked Cinematic Moments ({campaign.seenCutsceneIds.length}/{Object.keys(CUTSCENES).length})
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {campaign.seenCutsceneIds.map((cid) => {
                      const c = CUTSCENES[cid];
                      if (!c) return null;
                      return (
                        <button
                          key={cid}
                          type="button"
                          onClick={() => {
                            onClose();
                            onReplayCutscene(cid);
                          }}
                          className="inline-flex items-center gap-2 rounded-lg border border-[#d6b26a]/35 bg-[#182a3f] hover:bg-[#233c59] px-3 py-1.5 text-xs text-[#f4e6c7] transition cursor-pointer"
                        >
                          <Film className="w-3.5 h-3.5 text-[#e3be72]" />
                          Replay: {c.title}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Campaign Story Bosses Ledger */}
              <div className="rounded-xl border border-[#d6b26a]/25 bg-[#101c2b] p-4" data-testid="story-boss-ledger">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#e3a372]">
                    <Skull className="w-3.5 h-3.5" />
                    Campaign Boss Encounters
                  </div>
                  <span className="text-xs text-[#9cb4cb]">
                    {campaign.defeatedStoryBossIds.length} / {STORY_BOSSES.length} Vanquished
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {STORY_BOSSES.map((boss) => {
                    const defeated = campaign.defeatedStoryBossIds.includes(boss.id);
                    const bypassedMorgan =
                      boss.id === 'morgan_blacktide' &&
                      (campaign.storyFlags.decision_b_morgan === 'allied' ||
                        campaign.storyFlags.decision_b_morgan === 'truce');
                    return (
                      <div
                        key={boss.id}
                        className={`rounded-lg border px-3.5 py-2.5 ${
                          defeated
                            ? 'border-[#45d9b1]/40 bg-[#0d242a]'
                            : bypassedMorgan
                              ? 'border-[#e3be72]/35 bg-[#1b2733]'
                              : 'border-white/10 bg-[#0b1522]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[#f7e7c4]">{boss.name}</span>
                          <span
                            className={`text-[10px] uppercase tracking-wider font-semibold ${
                              defeated
                                ? 'text-[#5ef2c6]'
                                : bypassedMorgan
                                  ? 'text-[#f0c76e]'
                                  : 'text-[#8ea5bc]'
                            }`}
                          >
                            {defeated ? 'Vanquished' : bypassedMorgan ? 'Parleyed' : `Ch.${boss.chapterNumber}`}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#9eb6cc] mt-0.5">{boss.locationLabel}</div>
                        <div className="text-[11px] text-[#7c97b0] mt-1">{boss.rewardNote}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Full 8-Chapter Saga Timeline */}
              <div>
                <h4 className="text-xs uppercase tracking-[0.18em] text-[#9ab2c9] mb-3">
                  Eight-Chapter Saga Progression
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {CAMPAIGN_CHAPTERS.map((ch) => {
                    const completed = campaign.completedChapterIds.includes(ch.id);
                    const isActive = !campaign.campaignCompleted && campaign.currentChapterId === ch.id;
                    const locked = ch.number > campaign.currentChapterNumber && !completed;
                    return (
                      <div
                        key={ch.id}
                        className={`rounded-lg border p-4 transition ${
                          completed
                            ? 'border-[#45d9b1]/35 bg-[#0e2329]/75'
                            : isActive
                              ? 'border-[#e6c274]/55 bg-[#16273c]'
                              : 'border-white/10 bg-[#0d1724]/70 opacity-75'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] uppercase tracking-wider text-[#d6b26a]">
                            Chapter {ch.number} · {ch.subtitle}
                          </span>
                          {completed ? (
                            <span className="text-[11px] text-[#5ef2c6] font-semibold">Completed</span>
                          ) : isActive ? (
                            <span className="text-[11px] text-[#f4cb73] font-semibold">Active</span>
                          ) : (
                            <Lock className="w-3.5 h-3.5 text-[#667d94]" />
                          )}
                        </div>
                        <h5 className="font-pirate text-lg text-[#f7e7c4] mt-1">{ch.title}</h5>
                        <p className="text-xs text-[#a5bccf] mt-1 leading-relaxed">
                          {locked
                            ? 'Complete earlier chapters to uncover this leg of the First Dynasty trail.'
                            : ch.summary}
                        </p>
                        {completed && (
                          <div className="mt-2 rounded bg-[#0a1a22] border border-[#45d9b1]/20 px-2.5 py-1.5 text-[11px] text-[#8be8d0]">
                            Revelation: {ch.revelation}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* TAB 2: CHARACTERS */}
          {tab === 'characters' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {STORY_CHARACTER_ORDER.map((id) => {
                const c = STORY_CHARACTERS[id];
                const score = campaign.relationships[id] ?? 0;
                const met = campaign.encounteredCharacters.includes(id);
                const pct = Math.round(((score + 100) / 200) * 100);
                return (
                  <div
                    key={id}
                    className="rounded-xl border border-[#d6b26a]/30 bg-[#111e2f]/90 p-4 space-y-3"
                  >
                    <div className="flex items-center gap-3.5">
                      <CharacterCrestSvg id={id} color={c.accentColor} size={52} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-pirate text-xl text-[#f7e7c4] truncate">{c.name}</h3>
                          {met && (
                            <span className="text-[10px] uppercase tracking-wider rounded border border-[#52f0c0]/40 bg-[#0d2a29] px-1.5 py-0.5 text-[#75f3cd]">
                              Met
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#9cb4cb]">
                          {c.role} · <span className="text-[#e3c17a]">{c.factionLabel}</span>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-[#cad9e6] leading-relaxed">{c.background}</p>
                    <div className="text-xs text-[#95aec5]">
                      <span className="text-[#e3be72] font-semibold">Motivation:</span> {c.motivation}
                    </div>

                    {/* Affinity Gauge */}
                    <div className="pt-1">
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-[#9bb3ca]">Relationship</span>
                        <span className="text-[#7de8ce] font-medium">
                          {getRelationshipTierLabel(score)} ({score >= 0 ? `+${score}` : score})
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#09121d] overflow-hidden border border-white/10">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: c.accentColor,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 3: LORE ARCHIVE */}
          {tab === 'lore' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#52f0c0]/30 bg-[#0d2129] p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-[#66f0c8]">
                    <Sparkles className="w-3.5 h-3.5" />
                    Hidden Truth Synthesis
                  </div>
                  <p className="text-xs text-[#b5d6dc] mt-1">
                    {hiddenTruthUnlocked
                      ? 'You have synthesized the Hidden Truth behind the Great Drowning!'
                      : `Discover 4 ancient inscriptions or secret ledgers across the islands to unlock the Hidden Truth (${Math.min(4, nonSynthesisDiscovered)}/4 found).`}
                  </p>
                </div>
                <div className="text-sm font-semibold text-[#75f5d0]">
                  {campaign.discoveredLoreIds.length} / {LORE_ENTRIES.length} Logged
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {LORE_ENTRIES.map((entry) => {
                  const found = campaign.discoveredLoreIds.includes(entry.id);
                  return (
                    <div
                      key={entry.id}
                      className={`rounded-xl border p-4 space-y-2 ${
                        found
                          ? entry.isHiddenSynthesis
                            ? 'border-[#5ef2c6]/60 bg-gradient-to-br from-[#102d34] to-[#0d1c2b]'
                            : 'border-[#d6b26a]/35 bg-[#111e2f]'
                          : 'border-white/10 bg-[#0b1521]/80 opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-wider">
                        <span className={found ? 'text-[#e3be72]' : 'text-[#6c8299]'}>
                          {entry.locationLabel}
                        </span>
                        {found ? (
                          <span className="text-[#5ef2c6]">Discovered</span>
                        ) : (
                          <span className="text-[#6c8299] inline-flex items-center gap-1">
                            <Lock className="w-3 h-3" /> Undiscovered
                          </span>
                        )}
                      </div>
                      <h4 className="font-pirate text-lg text-[#f7e7c4]">
                        {found ? entry.title : 'Uncharted First Dynasty Record'}
                      </h4>
                      <p className="text-xs text-[#c7d8e8] leading-relaxed">
                        {found
                          ? entry.body
                          : `Explore ${entry.locationLabel} and inspect glowing stone tablets or ledgers [E] to decipher this entry.`}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: CHOICES & CONSEQUENCES */}
          {tab === 'choices' && (
            <div className="space-y-3">
              {campaign.choices.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-[#101c2b] p-8 text-center space-y-2">
                  <Scale className="w-8 h-8 text-[#d6b26a]/60 mx-auto" />
                  <h4 className="font-pirate text-xl text-[#f3e3c2]">No Major Decisions Recorded Yet</h4>
                  <p className="text-xs text-[#9cb4cb] max-w-md mx-auto">
                    Your pivotal choices across Tortuga, Crownfall, Skull Reach, Misty Island, and the
                    Sunken Sanctum will be chronicled here along with their impact on factions and allies.
                  </p>
                </div>
              ) : (
                campaign.choices.map((ch) => (
                  <div
                    key={ch.decisionId}
                    className="rounded-xl border border-[#d6b26a]/35 bg-[#111f30] p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-[#e3be72]">
                      <span>Chapter {ch.chapterNumber} Decision</span>
                      <span className="text-[#7be6c9]">{ch.chosenLabel}</span>
                    </div>
                    <h4 className="font-pirate text-xl text-[#f7e7c4]">{ch.title}</h4>
                    <p className="text-xs text-[#c9d9e7] leading-relaxed">{ch.consequenceSummary}</p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
