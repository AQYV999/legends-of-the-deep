import React, { useState } from 'react';
import {
  HARBOR_NPCS,
  QUESTS,
  SHIP_UPGRADES,
  TREASURE_MAPS_CATALOG,
} from '../game/constants';
import { getUpgradeStats } from '../game/simulation';
import type {
  AudioSettings,
  HudSnapshot,
  NpcId,
  UpgradeCategory,
  WeatherKind,
} from '../game/types';

/* ======================== INVENTORY MODAL ======================== */
export const InventoryModal: React.FC<{
  hud: HudSnapshot;
  onClose: () => void;
}> = ({ hud, onClose }) => {
  const { maxStorage } = getUpgradeStats(hud.progression.upgrades);
  const totalValue = hud.progression.treasures.reduce((acc, t) => acc + t.value, 0);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060d14]/82 p-4">
      <div className="parchment-panel rounded-lg w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#c89a4d]/35">
          <div>
            <h2 className="font-display text-xl font-bold text-[#f7e5be]">
              Captain&apos;s Inventory & Ship Hold
            </h2>
            <p className="text-xs text-[#cbbca1]">
              Gold: <strong className="font-mono-num text-[#ffd86b]">{hud.progression.gold}</strong> ·
              Rank: {hud.progression.rankTitle} (Lv.{hud.progression.level})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer"
          >
            Close [I]
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {/* Equipment & Supplies */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-3">
              <div className="text-[11px] text-[#baa98f]">Planks (Repair)</div>
              <div className="font-mono-num text-xl font-bold text-[#f5e7cb] mt-0.5">
                {hud.progression.planks}
              </div>
            </div>
            <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-3">
              <div className="text-[11px] text-[#baa98f]">Cannonballs</div>
              <div className="font-mono-num text-xl font-bold text-[#f5e7cb] mt-0.5">
                {hud.progression.cannonballs}
              </div>
            </div>
            <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-3">
              <div className="text-[11px] text-[#baa98f]">Pistol Rounds</div>
              <div className="font-mono-num text-xl font-bold text-[#f5e7cb] mt-0.5">
                {hud.progression.pistolLoaded + hud.progression.pistolAmmo}
              </div>
            </div>
            <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-3">
              <div className="text-[11px] text-[#baa98f]">Treasure Charts</div>
              <div className="font-mono-num text-xl font-bold text-[#f5e7cb] mt-0.5">
                {hud.progression.maps.length}
              </div>
            </div>
          </div>

          {/* Treasure Cargo Hold */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-display text-sm font-bold text-[#e5bb68]">
                Stowed Treasure ({hud.progression.treasures.length}/{maxStorage})
              </h3>
              <span className="text-xs text-[#d6c8af]">
                Total Value: <strong className="font-mono-num text-[#ffd86b]">{totalValue} Gold</strong>
              </span>
            </div>

            {hud.progression.treasures.length === 0 ? (
              <div className="bg-[#1b1510] border border-[#c89a4d]/20 rounded p-5 text-center text-xs text-[#bcae94]">
                Your cargo hold is empty. Sail to Skull Island, Forgotten Fortress, or The Misty Island to dig up buried treasure or sink rival ships.
              </div>
            ) : (
              <div className="space-y-2">
                {hud.progression.treasures.map((t) => (
                  <div
                    key={t.uid}
                    className="bg-[#211912] border border-[#c89a4d]/35 rounded px-4 py-3 flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="text-sm font-bold text-[#faf0d7]">{t.name}</div>
                      <div className="text-xs text-[#bfb096]">{t.description}</div>
                    </div>
                    <div className="font-mono-num text-sm font-bold text-[#ffd86b] whitespace-nowrap">
                      {t.value} g
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Career Log Stats */}
          <div className="pt-3 border-t border-[#c89a4d]/25 text-xs text-[#cbbca1] flex flex-wrap gap-x-5 gap-y-1">
            <span>Treasures Found: <strong className="font-mono-num text-[#f5e7cb]">{hud.progression.stats.treasuresFound}</strong></span>
            <span>Skeletons Defeated: <strong className="font-mono-num text-[#f5e7cb]">{hud.progression.stats.skeletonsDefeated}</strong></span>
            <span>Ships Sunk: <strong className="font-mono-num text-[#f5e7cb]">{hud.progression.stats.shipsSunk}</strong></span>
            <span>Abyssal Serpent: <strong className="text-[#f5e7cb]">{hud.progression.stats.serpentDefeated ? 'Slain' : 'Unslain'}</strong></span>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ======================== QUEST LOG MODAL ======================== */
export const QuestLogModal: React.FC<{
  hud: HudSnapshot;
  onTrackQuest: (id: string) => void;
  onClose: () => void;
}> = ({ hud, onTrackQuest, onClose }) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060d14]/82 p-4">
      <div className="parchment-panel rounded-lg w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#c89a4d]/35">
          <div>
            <h2 className="font-display text-xl font-bold text-[#f7e5be]">
              Captain&apos;s Voyage Log
            </h2>
            <p className="text-xs text-[#cbbca1]">
              Complete pirate contracts to earn gold, rank XP, and legendary cosmetics
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer"
          >
            Close [J]
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-3">
          {QUESTS.map((q) => {
            const prog = hud.progression.quests[q.id];
            const isTracked = hud.progression.activeQuestId === q.id;
            const completed = Boolean(prog?.completed);
            return (
              <div
                key={q.id}
                className={`rounded p-4 border ${
                  completed
                    ? 'bg-[#19241e] border-[#4ca375]/45'
                    : isTracked
                      ? 'bg-[#2a2016] border-[#e2b45c]'
                      : 'bg-[#1c1510] border-[#c89a4d]/30'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="font-display text-sm font-bold text-[#faf0d7]">
                      {q.title}
                    </div>
                    <p className="text-xs text-[#ccc0a8] mt-1 leading-relaxed">{q.description}</p>
                    <div className="text-xs text-[#e5bb68] mt-2">
                      {q.objectiveText}:{' '}
                      <span className="font-mono-num font-bold">
                        {prog?.progress ?? 0}/{q.targetCount}
                      </span>{' '}
                      · Reward: <span className="font-mono-num">{q.rewardGold}g</span> &amp;{' '}
                      <span className="font-mono-num">{q.rewardXp} XP</span>
                      {q.rewardCosmetic ? ' · Unlocks Abyssal Banner' : ''}
                    </div>
                  </div>
                  <div className="shrink-0">
                    {completed ? (
                      <span className="text-xs font-semibold text-[#7ae0a9]">Completed</span>
                    ) : isTracked ? (
                      <span className="text-xs font-semibold text-[#ffd86b]">Tracking</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onTrackQuest(q.id)}
                        className="px-3 py-1.5 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-semibold text-xs rounded cursor-pointer"
                      >
                        Track
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ======================== NPC MERCHANT / DIALOGUE MODAL ======================== */
export const NpcModal: React.FC<{
  npcId: NpcId;
  hud: HudSnapshot;
  onSellAll: () => void;
  onBuyUpgrade: (id: string) => void;
  onBuySupply: (kind: 'planks' | 'cannonballs' | 'pistol_ammo' | 'repair_hull') => void;
  onBuyMap: (mapId: string) => void;
  onTrackQuest: (questId: string) => void;
  onClose: () => void;
}> = ({
  npcId,
  hud,
  onSellAll,
  onBuyUpgrade,
  onBuySupply,
  onBuyMap,
  onTrackQuest,
  onClose,
}) => {
  const npc = HARBOR_NPCS.find((n) => n.id === npcId) ?? HARBOR_NPCS[0];
  const [shipTab, setShipTab] = useState<UpgradeCategory>('sails');

  const treasureTotal = hud.progression.treasures.reduce((sum, t) => sum + t.value, 0);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060d14]/82 p-4">
      <div className="parchment-panel rounded-lg w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#c89a4d]/35">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-[#d9a441] font-semibold">
              {npc.role}
            </div>
            <h2 className="font-display text-xl font-bold text-[#f7e5be]">{npc.name}</h2>
          </div>
          <div className="flex items-center gap-4">
            <span className="font-mono-num text-sm font-bold text-[#ffd86b]">
              {hud.progression.gold} Gold
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer"
            >
              Farewell
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          <p className="text-sm text-[#e8d9be] italic border-b border-[#c89a4d]/25 pb-4">
            &ldquo;{npc.greeting}&rdquo;
          </p>

          {/* GOLD MERCHANT */}
          {npcId === 'gold_merchant' && (
            <div className="space-y-4">
              {hud.progression.treasures.length === 0 ? (
                <div className="bg-[#1b1510] border border-[#c89a4d]/25 rounded p-5 text-sm text-[#c7baa2]">
                  You have no treasure chests aboard right now. Dig up chests on Skull Island, Forgotten Fortress, or The Misty Island, then bring them back to sell!
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    {hud.progression.treasures.map((t) => (
                      <div
                        key={t.uid}
                        className="flex items-center justify-between bg-[#211912] border border-[#c89a4d]/35 rounded px-4 py-2.5"
                      >
                        <div>
                          <div className="text-sm font-bold text-[#faf0d7]">{t.name}</div>
                          <div className="text-xs text-[#bfb096]">{t.description}</div>
                        </div>
                        <span className="font-mono-num text-sm font-bold text-[#ffd86b]">
                          +{t.value} g
                        </span>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={onSellAll}
                    className="w-full py-3 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-display font-bold text-base rounded border border-[#f5d384] cursor-pointer"
                  >
                    Sell All Treasure for {treasureTotal} Gold
                  </button>
                </>
              )}
            </div>
          )}

          {/* SHIPWRIGHT */}
          {npcId === 'shipwright' && (
            <div className="space-y-5">
              {/* Quick Supplies & Hull Repair */}
              <div>
                <h3 className="font-display text-xs uppercase tracking-wider text-[#d9a441] mb-2">
                  Ship Supplies & Drydock Repair
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onBuySupply('repair_hull')}
                    className="bg-[#211912] hover:bg-[#31241a] border border-[#c89a4d]/40 rounded p-3 text-left cursor-pointer"
                  >
                    <div className="text-xs font-bold text-[#faf0d7]">Full Hull Repair</div>
                    <div className="font-mono-num text-xs text-[#ffd86b] mt-1">40 Gold</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onBuySupply('planks')}
                    className="bg-[#211912] hover:bg-[#31241a] border border-[#c89a4d]/40 rounded p-3 text-left cursor-pointer"
                  >
                    <div className="text-xs font-bold text-[#faf0d7]">+6 Timber Planks</div>
                    <div className="font-mono-num text-xs text-[#ffd86b] mt-1">35 Gold</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onBuySupply('cannonballs')}
                    className="bg-[#211912] hover:bg-[#31241a] border border-[#c89a4d]/40 rounded p-3 text-left cursor-pointer"
                  >
                    <div className="text-xs font-bold text-[#faf0d7]">+16 Cannonballs</div>
                    <div className="font-mono-num text-xs text-[#ffd86b] mt-1">45 Gold</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onBuySupply('pistol_ammo')}
                    className="bg-[#211912] hover:bg-[#31241a] border border-[#c89a4d]/40 rounded p-3 text-left cursor-pointer"
                  >
                    <div className="text-xs font-bold text-[#faf0d7]">+12 Pistol Shot</div>
                    <div className="font-mono-num text-xs text-[#ffd86b] mt-1">30 Gold</div>
                  </button>
                </div>
              </div>

              {/* Ship Upgrades & Customization Tabs */}
              <div>
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {(['sails', 'hull', 'cannons', 'flag', 'storage'] as UpgradeCategory[]).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setShipTab(cat)}
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded capitalize cursor-pointer ${
                        shipTab === cat
                          ? 'bg-[#c98f2e] text-[#140e08]'
                          : 'bg-[#1c1510] text-[#d6c8af] border border-[#c89a4d]/30 hover:bg-[#2a2016]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="space-y-2.5">
                  {SHIP_UPGRADES.filter((u) => u.category === shipTab).map((u) => {
                    const owned = hud.progression.upgrades.ownedIds.includes(u.id);
                    const equipped = hud.progression.upgrades[u.category] === u.id;
                    const locked = !owned && hud.progression.level < u.minLevel;
                    return (
                      <div
                        key={u.id}
                        className="bg-[#211912] border border-[#c89a4d]/35 rounded px-4 py-3 flex items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className="w-5 h-5 rounded-sm border border-[#f2d699]/50 shrink-0"
                            style={{ backgroundColor: u.colorHex }}
                          />
                          <div>
                            <div className="text-sm font-bold text-[#faf0d7]">{u.name}</div>
                            <div className="text-xs text-[#bfb096]">{u.description}</div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={equipped || locked}
                          onClick={() => onBuyUpgrade(u.id)}
                          className={`px-4 py-2 rounded text-xs font-bold whitespace-nowrap cursor-pointer ${
                            equipped
                              ? 'bg-[#2a3b2e] text-[#8be3b1] cursor-default'
                              : locked
                                ? 'bg-[#1a1715] text-[#8a7d6a] cursor-not-allowed'
                                : owned
                                  ? 'bg-[#364d61] hover:bg-[#46637c] text-[#f4e8ce]'
                                  : 'bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08]'
                          }`}
                        >
                          {equipped
                            ? 'Equipped'
                            : locked
                              ? `Req Lv.${u.minLevel}`
                              : owned
                                ? 'Equip'
                                : `Buy · ${u.cost}g`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* MAP TRADER */}
          {npcId === 'map_trader' && (
            <div className="space-y-2.5">
              {TREASURE_MAPS_CATALOG.map((m) => {
                const owned = hud.progression.maps.some((om) => om.id === m.id);
                return (
                  <div
                    key={m.id}
                    className="bg-[#211912] border border-[#c89a4d]/35 rounded px-4 py-3 flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="text-sm font-bold text-[#faf0d7]">{m.title}</div>
                      <div className="text-xs text-[#bfb096]">{m.clue}</div>
                    </div>
                    <button
                      type="button"
                      disabled={owned}
                      onClick={() => onBuyMap(m.id)}
                      className={`px-4 py-2 rounded text-xs font-bold whitespace-nowrap cursor-pointer ${
                        owned
                          ? 'bg-[#2a3b2e] text-[#8be3b1] cursor-default'
                          : 'bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08]'
                      }`}
                    >
                      {owned ? 'Owned' : `Buy Chart · ${m.cost}g`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* HARBOR MASTER & MYSTERIOUS STRANGER */}
          {(npcId === 'harbor_master' || npcId === 'mysterious_stranger') && (
            <div className="space-y-2.5">
              {QUESTS.filter((q) =>
                npcId === 'mysterious_stranger'
                  ? q.id === 'quest_deep_sea_nightmare' || q.id === 'quest_pirate_hunter'
                  : true,
              ).map((q) => {
                const prog = hud.progression.quests[q.id];
                const isTracked = hud.progression.activeQuestId === q.id;
                return (
                  <div
                    key={q.id}
                    className="bg-[#211912] border border-[#c89a4d]/35 rounded px-4 py-3 flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="text-sm font-bold text-[#faf0d7]">{q.title}</div>
                      <div className="text-xs text-[#bfb096] mt-0.5">{q.description}</div>
                      <div className="text-xs text-[#e5bb68] mt-1">
                        Reward: {q.rewardGold} Gold · {q.rewardXp} XP
                      </div>
                    </div>
                    {prog?.completed ? (
                      <span className="text-xs font-bold text-[#8be3b1] whitespace-nowrap">
                        Completed
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onTrackQuest(q.id);
                          onClose();
                        }}
                        className="px-4 py-2 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-bold text-xs rounded whitespace-nowrap cursor-pointer"
                      >
                        {isTracked ? 'Active' : 'Accept Voyage'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ======================== PAUSE / SETTINGS / CREDITS / GAME OVER ======================== */
export const PauseSettingsModal: React.FC<{
  isFromTitle?: boolean;
  audioSettings: AudioSettings;
  weather: WeatherKind;
  onUpdateAudio: (partial: Partial<AudioSettings>) => void;
  onSetWeather: (w: WeatherKind) => void;
  onResume: () => void;
  onResetSave: () => void;
  onReturnTitle: () => void;
}> = ({
  isFromTitle,
  audioSettings,
  weather,
  onUpdateAudio,
  onSetWeather,
  onResume,
  onResetSave,
  onReturnTitle,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060d14]/84 p-4">
      <div className="parchment-panel rounded-lg w-full max-w-lg p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-[#c89a4d]/30 pb-3">
          <h2 className="font-display text-2xl font-bold text-[#f7e5be]">
            {isFromTitle ? 'Settings & Controls' : 'Voyage Paused'}
          </h2>
          <button
            type="button"
            onClick={onResume}
            className="px-3.5 py-1.5 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer"
          >
            {isFromTitle ? 'Back' : 'Resume'}
          </button>
        </div>

        {/* Audio Volume Sliders */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="sfx-vol" className="text-[#e7dac0]">Sound Effects Volume</label>
            <span className="font-mono-num text-[#ffd86b]">{Math.round(audioSettings.sfxVolume * 100)}%</span>
          </div>
          <input
            id="sfx-vol"
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={audioSettings.sfxVolume}
            onChange={(e) => onUpdateAudio({ sfxVolume: Number(e.target.value) })}
            className="w-full accent-[#d9a441]"
          />

          <div className="flex items-center justify-between text-xs">
            <label htmlFor="amb-vol" className="text-[#e7dac0]">Ocean & Storm Ambience</label>
            <span className="font-mono-num text-[#ffd86b]">{Math.round(audioSettings.ambienceVolume * 100)}%</span>
          </div>
          <input
            id="amb-vol"
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={audioSettings.ambienceVolume}
            onChange={(e) => onUpdateAudio({ ambienceVolume: Number(e.target.value) })}
            className="w-full accent-[#d9a441]"
          />
        </div>

        {/* Dynamic Weather Preview Toggle */}
        <div>
          <div className="text-xs text-[#e7dac0] mb-2">Sea Weather Condition</div>
          <div className="grid grid-cols-4 gap-2">
            {(['clear', 'cloudy', 'rain', 'storm'] as WeatherKind[]).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => onSetWeather(w)}
                className={`py-2 rounded text-xs font-semibold capitalize cursor-pointer ${
                  weather === w
                    ? 'bg-[#c98f2e] text-[#140e08]'
                    : 'bg-[#1c1510] text-[#d6c8af] border border-[#c89a4d]/30 hover:bg-[#2a2016]'
                }`}
              >
                {w}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Controls Reference */}
        <div className="bg-[#1b1510] border border-[#c89a4d]/25 rounded p-3.5 text-xs text-[#d6cab2] space-y-1">
          <div className="font-semibold text-[#f3e4c5] mb-1">Controls</div>
          <div>On Foot: WASD Move · Shift Sprint · Space Jump · Click Attack · Right-Click Block/Look · 1/2 Weapons · F Lantern · E Interact</div>
          <div>Ship Helm: W/S Sails · A/D Steer · Space Anchor · H Patch Leak · B Bail Water · E Leave</div>
          <div>Cannons: Mouse or WASD Aim · Click/Space Fire · R Reload · E Exit</div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={onResetSave}
            className="px-4 py-2 bg-[#4a1c19] hover:bg-[#662420] border border-[#d46055]/45 rounded text-xs font-semibold text-[#ffd8d1] cursor-pointer"
          >
            New Game / Reset Save
          </button>

          <div className="flex items-center gap-2.5">
            {!isFromTitle && (
              <button
                type="button"
                onClick={onReturnTitle}
                className="px-4 py-2 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer"
              >
                Main Menu
              </button>
            )}
            <button
              type="button"
              onClick={onResume}
              className="px-5 py-2 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-bold text-xs rounded cursor-pointer"
            >
              {isFromTitle ? 'Done' : 'Resume Voyage'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const CreditsModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060d14]/84 p-4">
    <div className="parchment-panel rounded-lg w-full max-w-md p-6 text-center space-y-4">
      <h2 className="font-display text-2xl font-bold text-[#f7e5be]">Legends of the Deep</h2>
      <p className="text-sm text-[#e1d3b9] leading-relaxed">
        An original 3D open-ocean pirate adventure featuring interactive ship navigation, dynamic weather, island treasure hunting, cutlass and naval combat, and sea monster encounters.
      </p>
      <div className="text-xs text-[#bfb096] border-t border-[#c89a4d]/25 pt-3">
        Crafted with Three.js PBR procedural rendering, deterministic ocean physics, and procedural Web Audio synthesis.
      </div>
      <button
        type="button"
        onClick={onClose}
        className="px-6 py-2.5 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-bold text-xs rounded cursor-pointer"
      >
        Return
      </button>
    </div>
  </div>
);

export const GameOverModal: React.FC<{
  hud: HudSnapshot;
  onRespawn: () => void;
  onReturnTitle: () => void;
}> = ({ hud, onRespawn, onReturnTitle }) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060d14]/86 p-4">
    <div className="parchment-panel rounded-lg w-full max-w-md p-6 text-center space-y-5">
      <div>
        <div className="text-xs uppercase tracking-widest text-[#e06553] font-semibold">
          Lost at Sea
        </div>
        <h2 className="font-display text-2xl font-bold text-[#f7e5be] mt-1">
          The Deep Claims a Captain
        </h2>
        <p className="text-xs text-[#d6cab2] mt-1.5">
          Your gold, rank, ship upgrades, and charts remain safe at Tortuga Harbor.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2.5 text-center">
        <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-2.5">
          <div className="text-[10px] text-[#baa98f]">Gold</div>
          <div className="font-mono-num text-base font-bold text-[#ffd86b]">
            {hud.progression.gold}
          </div>
        </div>
        <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-2.5">
          <div className="text-[10px] text-[#baa98f]">Rank</div>
          <div className="font-mono-num text-base font-bold text-[#f5e7cb]">
            Lv.{hud.progression.level}
          </div>
        </div>
        <div className="bg-[#1b1510] border border-[#c89a4d]/30 rounded p-2.5">
          <div className="text-[10px] text-[#baa98f]">Chests</div>
          <div className="font-mono-num text-base font-bold text-[#f5e7cb]">
            {hud.progression.stats.treasuresFound}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={onReturnTitle}
          className="px-4 py-2.5 bg-[#231b14] hover:bg-[#35281c] border border-[#c89a4d]/45 rounded text-xs font-semibold text-[#f3e5c7] cursor-pointer"
        >
          Main Menu
        </button>
        <button
          type="button"
          data-start="true"
          onClick={onRespawn}
          className="px-6 py-2.5 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-display font-bold text-sm rounded cursor-pointer"
        >
          Respawn at Tortuga
        </button>
      </div>
    </div>
  </div>
);
