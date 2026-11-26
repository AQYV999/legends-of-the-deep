import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import {
  CreditsModal,
  GameOverModal,
  InventoryModal,
  NpcModal,
  PauseSettingsModal,
  QuestLogModal,
} from './components/GamePanels';
import { TitleScreen } from './components/TitleScreen';
import { WorldMapModal } from './components/WorldMapModal';
import { PirateGameEngine } from './game/PirateGameEngine';
import { SAVE_STORAGE_KEY } from './game/simulation';
import type {
  AudioSettings,
  GameMode,
  HudSnapshot,
  NpcId,
  ToastNotification,
  WeatherKind,
} from './game/types';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<PirateGameEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [mode, setMode] = useState<GameMode>('title');
  const [activeOverlay, setActiveOverlay] = useState<'map' | 'inventory' | 'quests' | null>(null);
  const [activeNpc, setActiveNpc] = useState<NpcId | null>(null);
  const [showTitleSettings, setShowTitleSettings] = useState(false);
  const [showCredits, setShowCredits] = useState(false);
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>({
    masterMuted: false,
    sfxVolume: 0.72,
    ambienceVolume: 0.42,
  });

  const hasSavedVoyage = (() => {
    try {
      return Boolean(window.localStorage.getItem(SAVE_STORAGE_KEY));
    } catch {
      return false;
    }
  })();

  const pushToast = useCallback((toast: ToastNotification) => {
    setToasts((prev) => [...prev.slice(-3), toast]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== toast.id));
    }, 3800);
  }, []);

  // Mount Three.js engine ONCE inside isolated canvas container
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new PirateGameEngine(mount, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onNotify: (toast) => {
        pushToast(toast);
      },
      onOpenNpc: (npcId) => {
        setActiveOverlay(null);
        setActiveNpc(npcId);
      },
      onOpenOverlay: (overlay) => {
        setActiveNpc(null);
        setActiveOverlay((prev) => (prev === overlay ? null : overlay));
      },
      onModeChange: (nextMode) => {
        setMode(nextMode);
        if (nextMode !== 'playing') {
          setActiveOverlay(null);
          setActiveNpc(null);
        }
      },
    });
    engineRef.current = engine;

    // Support ?autostart=1 for instant gameplay testing
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      engine.startGame();
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [pushToast]);

  const handleStart = useCallback(() => {
    setShowTitleSettings(false);
    setShowCredits(false);
    engineRef.current?.startGame();
  }, []);

  const handleUpdateAudio = useCallback((partial: Partial<AudioSettings>) => {
    setAudioSettings((prev) => {
      const next = { ...prev, ...partial };
      engineRef.current?.updateAudioSettings(next);
      return next;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    setAudioSettings((prev) => {
      const next = { ...prev, masterMuted: !prev.masterMuted };
      engineRef.current?.updateAudioSettings(next);
      return next;
    });
  }, []);

  const handleSetWeather = useCallback((w: WeatherKind) => {
    engineRef.current?.setWeather(w);
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#081521]">
      {/* Isolated WebGL Canvas Container (never re-rendered on HUD state ticks) */}
      <div
        ref={canvasMountRef}
        data-testid="game-canvas-container"
        className="fixed inset-0 w-full h-full"
      />

      {/* TITLE SCREEN */}
      {mode === 'title' && !showTitleSettings && !showCredits && (
        <TitleScreen
          hasSave={hasSavedVoyage}
          onStart={handleStart}
          onOpenSettings={() => setShowTitleSettings(true)}
          onOpenCredits={() => setShowCredits(true)}
        />
      )}

      {/* TITLE SETTINGS & CREDITS */}
      {mode === 'title' && showTitleSettings && (
        <PauseSettingsModal
          isFromTitle
          audioSettings={audioSettings}
          weather={hud?.weather ?? 'clear'}
          onUpdateAudio={handleUpdateAudio}
          onSetWeather={handleSetWeather}
          onResume={() => setShowTitleSettings(false)}
          onResetSave={() => engineRef.current?.resetNewGame()}
          onReturnTitle={() => setShowTitleSettings(false)}
        />
      )}

      {mode === 'title' && showCredits && (
        <CreditsModal onClose={() => setShowCredits(false)} />
      )}

      {/* ACTIVE GAMEPLAY HUD */}
      {mode === 'playing' && hud && (
        <GameHud
          hud={hud}
          toasts={toasts}
          muted={audioSettings.masterMuted}
          onOpenOverlay={(ov) => {
            setActiveNpc(null);
            setActiveOverlay((prev) => (prev === ov ? null : ov));
          }}
          onToggleMute={handleToggleMute}
          onPause={() => engineRef.current?.pauseGame()}
        />
      )}

      {/* IN-GAME MODALS: MAP, INVENTORY, QUESTS, MERCHANTS */}
      {mode === 'playing' && hud && activeOverlay === 'map' && (
        <WorldMapModal hud={hud} onClose={() => setActiveOverlay(null)} />
      )}

      {mode === 'playing' && hud && activeOverlay === 'inventory' && (
        <InventoryModal hud={hud} onClose={() => setActiveOverlay(null)} />
      )}

      {mode === 'playing' && hud && activeOverlay === 'quests' && (
        <QuestLogModal
          hud={hud}
          onTrackQuest={(id) => engineRef.current?.setActiveQuestAction(id)}
          onClose={() => setActiveOverlay(null)}
        />
      )}

      {mode === 'playing' && hud && activeNpc && (
        <NpcModal
          npcId={activeNpc}
          hud={hud}
          onSellAll={() => engineRef.current?.sellAllTreasureAction()}
          onBuyUpgrade={(id) => engineRef.current?.buyOrEquipUpgradeAction(id)}
          onBuySupply={(kind) => engineRef.current?.buySuppliesAction(kind)}
          onBuyMap={(mapId) => engineRef.current?.buyTreasureMapAction(mapId)}
          onTrackQuest={(qId) => engineRef.current?.setActiveQuestAction(qId)}
          onClose={() => setActiveNpc(null)}
        />
      )}

      {/* PAUSE MODAL */}
      {mode === 'paused' && (
        <PauseSettingsModal
          audioSettings={audioSettings}
          weather={hud?.weather ?? 'clear'}
          onUpdateAudio={handleUpdateAudio}
          onSetWeather={handleSetWeather}
          onResume={() => engineRef.current?.resumeGame()}
          onResetSave={() => {
            engineRef.current?.resetNewGame();
            engineRef.current?.resumeGame();
          }}
          onReturnTitle={() => engineRef.current?.returnToTitle()}
        />
      )}

      {/* GAME OVER / RESPAWN MODAL */}
      {mode === 'gameover' && hud && (
        <GameOverModal
          hud={hud}
          onRespawn={() => engineRef.current?.respawnAtHarbor()}
          onReturnTitle={() => engineRef.current?.returnToTitle()}
        />
      )}
    </div>
  );
}
