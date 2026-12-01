import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import {
  CreditsModal,
  GameOverModal,
  InventoryModal,
  MerchantVesselModal,
  NpcModal,
  PauseSettingsModal,
  QuestLogModal,
} from './components/GamePanels';
import { AbyssDiveModal } from './components/AbyssDiveModal';
import { AdventureEncounterModal } from './components/AdventureEncounterModal';
import { CampaignJournalModal } from './components/CampaignJournalModal';
import { CutsceneOverlay } from './components/CutsceneOverlay';
import { DialogueModal } from './components/DialogueModal';
import { CrewProfileModal } from './components/CrewProfileModal';
import { FleetCommandModal } from './components/FleetCommandModal';
import { LegendsMasteryModal } from './components/LegendsMasteryModal';
import { LivingOceanModal } from './components/LivingOceanModal';
import { LogbookModal } from './components/LogbookModal';
import { MultiplayerHudPanel } from './components/MultiplayerHudPanel';
import { MultiplayerLobbyModal } from './components/MultiplayerLobbyModal';
import { SocietyModal, type SocietyModalTab } from './components/SocietyModal';
import { SevenSeasModal } from './components/SevenSeasModal';
import { TitleScreen } from './components/TitleScreen';
import { VeilOfStarsModal } from './components/VeilOfStarsModal';
import { WorldMapModal } from './components/WorldMapModal';
import { DevPerfMonitor } from './components/DevPerfMonitor';
import { FeedbackBugModal } from './components/FeedbackBugModal';
import { HandbookModal } from './components/HandbookModal';
import { UpdateNotesModal } from './components/UpdateNotesModal';
import {
  buildReturningCaptainSummary,
  WelcomeModal,
} from './components/WelcomeModal';
import {
  CommunityHubModal,
  type CommunityHubTab,
} from './components/community/CommunityHubModal';
import type { StoryCharacterId } from './game/campaignTypes';
import { CommunityClient } from './game/communityClient';
import { QUESTS } from './game/constants';
import { isDevPerfMonitorRequested } from './game/featureFlags';
import {
  MultiplayerClient,
  type MultiplayerClientSnapshot,
} from './game/multiplayerClient';
import { PirateGameEngine } from './game/PirateGameEngine';
import { playtestMetrics } from './game/playtestMetrics';
import {
  getActiveSaveSlot,
  hasAnySavedVoyage,
  listSaveSlotSummaries,
  type SaveSlotId,
  type SaveSlotSummary,
} from './game/saveSlots';
import { loadGameSettings, saveGameSettings } from './game/settings';
import { GAME_VERSION_INFO } from './game/version';
import type {
  AudioSettings,
  GameMode,
  GameSettings,
  HudSnapshot,
  NpcId,
  PortId,
  ToastNotification,
  WeatherKind,
} from './game/types';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<PirateGameEngine | null>(null);
  const mpClientRef = useRef<MultiplayerClient | null>(null);
  if (!mpClientRef.current) {
    mpClientRef.current = new MultiplayerClient();
  }
  const mpClient = mpClientRef.current;
  const communityClientRef = useRef<CommunityClient | null>(null);
  if (!communityClientRef.current) {
    communityClientRef.current = new CommunityClient(() => mpClient.getAuthToken());
  }
  const communityClient = communityClientRef.current;

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [mode, setMode] = useState<GameMode>('title');
  const [activeOverlay, setActiveOverlay] = useState<
    | 'map'
    | 'inventory'
    | 'quests'
    | 'logbook'
    | 'society'
    | 'crew'
    | 'campaign'
    | 'living_world'
    | 'endgame'
    | 'fleet'
    | 'abyss'
    | 'seven_seas'
    | 'veil'
    | null
  >(null);
  const [societyInitialTab, setSocietyInitialTab] = useState<SocietyModalTab>('factions');
  const [societyInitialPort, setSocietyInitialPort] = useState<PortId | undefined>(undefined);
  const [activeNpc, setActiveNpc] = useState<NpcId | null>(null);
  const [activeDialogueChar, setActiveDialogueChar] = useState<StoryCharacterId | null>(null);
  const [merchantVesselOpen, setMerchantVesselOpen] = useState(false);
  const [adventureEncounterOpen, setAdventureEncounterOpen] = useState(false);
  const [showTitleSettings, setShowTitleSettings] = useState(false);
  const [showCredits, setShowCredits] = useState(false);
  const [showHandbook, setShowHandbook] = useState(false);
  const [feedbackModalTab, setFeedbackModalTab] = useState<'feedback' | 'bug' | null>(null);
  const [showUpdateNotes, setShowUpdateNotes] = useState(false);
  const [devPerfEnabled, setDevPerfEnabled] = useState<boolean>(() => isDevPerfMonitorRequested());
  const [saveSlots, setSaveSlots] = useState<SaveSlotSummary[]>(() => listSaveSlotSummaries());
  const [mpLobbyOpen, setMpLobbyOpen] = useState(false);
  const [mpHudOpen, setMpHudOpen] = useState(false);
  const [communityOpen, setCommunityOpen] = useState(false);
  const [communityInitialTab, setCommunityInitialTab] = useState<CommunityHubTab | undefined>(undefined);
  const [communityFocusSection, setCommunityFocusSection] = useState<
    'announcements' | 'known_issues' | 'activities' | undefined
  >(undefined);
  const [mpState, setMpState] = useState<MultiplayerClientSnapshot>(() => mpClient.getState());
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const [engineReady, setEngineReady] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [gameSettings, setGameSettings] = useState<GameSettings>(() => loadGameSettings());
  const [showWelcome, setShowWelcome] = useState<boolean>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return false;
      const loaded = loadGameSettings();
      return loaded.welcomeDismissedVersion !== GAME_VERSION_INFO.version;
    } catch {
      return false;
    }
  });

  const hasSavedVoyage = hasAnySavedVoyage();
  const hasUnreadNotes = gameSettings.lastSeenChangelogVersion !== GAME_VERSION_INFO.version;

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

    let engine: PirateGameEngine | null = null;
    try {
      engine = new PirateGameEngine(mount, {
        onHudUpdate: (snapshot) => {
          setHud(snapshot);
        },
        onNotify: (toast) => {
          pushToast(toast);
        },
        onOpenNpc: (npcId) => {
          setActiveOverlay(null);
          setActiveDialogueChar(null);
          setMerchantVesselOpen(false);
          setActiveNpc(npcId);
        },
        onOpenDialogue: (characterId) => {
          setActiveOverlay(null);
          setActiveNpc(null);
          setMerchantVesselOpen(false);
          setActiveDialogueChar(characterId);
        },
        onOpenOverlay: (overlay) => {
          setActiveNpc(null);
          setActiveDialogueChar(null);
          setMerchantVesselOpen(false);
          setActiveOverlay((prev) => (overlay === null || prev === overlay ? null : overlay));
        },
        onOpenMerchantVessel: () => {
          setActiveOverlay(null);
          setActiveNpc(null);
          setActiveDialogueChar(null);
          setAdventureEncounterOpen(false);
          setMerchantVesselOpen(true);
        },
        onOpenAdventureEncounter: () => {
          setActiveOverlay(null);
          setActiveNpc(null);
          setActiveDialogueChar(null);
          setMerchantVesselOpen(false);
          setAdventureEncounterOpen(true);
        },
        onModeChange: (nextMode) => {
          setMode(nextMode);
          if (nextMode !== 'playing') {
            setActiveOverlay(null);
            setActiveNpc(null);
            setActiveDialogueChar(null);
            setMerchantVesselOpen(false);
            setAdventureEncounterOpen(false);
          }
        },
        onReady: () => {
          setEngineReady(true);
        },
        onWebGlError: (message) => {
          setWebglError(message);
        },
      });
      engineRef.current = engine;

      // Support ?autostart=1 for instant gameplay testing
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        engine.startGame();
      }
    } catch {
      setEngineReady(true);
      setWebglError('WebGL2 hardware or software rendering could not initialize in this browser.');
    }

    return () => {
      engine?.dispose();
      engineRef.current = null;
    };
  }, [pushToast]);

  // Subscribe to MultiplayerClient state & bridge authoritative server events into the 3D engine
  useEffect(() => {
    const unsub = mpClient.subscribe((next) => setMpState(next));
    mpClient.setHooks({
      onSnapshot: (snapshot) => {
        engineRef.current?.enterMultiplayerSession(mpClient, snapshot);
      },
      onWorldDelta: (delta) => {
        engineRef.current?.applyMultiplayerDelta(delta);
      },
      onProjectile: (proj) => {
        engineRef.current?.handleMultiplayerProjectile(proj);
      },
      onCombatHit: (hit) => {
        engineRef.current?.handleMultiplayerCombatHit(hit);
      },
      onShipSunk: (ev) => {
        pushToast({
          id: Date.now() + Math.floor(Math.random() * 1000),
          title: `${ev.shipName} Sunk!`,
          subtitle: `${ev.attackerName} claimed +${ev.bountyGold}g naval bounty`,
          tone: 'danger',
        });
      },
      onTreasureClaimed: (ev) => {
        engineRef.current?.handleMultiplayerTreasureClaimed(ev);
      },
      onProfileUpdated: (profile) => {
        engineRef.current?.applyMultiplayerProfile(profile);
      },
      onActionRejected: (_code, reason) => {
        pushToast({
          id: Date.now() + Math.floor(Math.random() * 1000),
          title: 'Server Notice',
          subtitle: reason,
          tone: 'danger',
        });
      },
    });
    return () => {
      unsub();
      mpClient.disconnect(true);
      communityClient.disconnectSocialSocket();
    };
  }, [mpClient, communityClient, pushToast]);

  // Keep /ws/social aligned with auth session and surface live social notifications as toasts when hub is closed
  useEffect(() => {
    if (mpState.profile) {
      communityClient.connectSocialSocket();
    } else {
      communityClient.disconnectSocialSocket();
    }
  }, [mpState.profile, communityClient]);

  useEffect(() => {
    return communityClient.subscribeRealtime((ev) => {
      if (ev.type === 'notification' && ev.notification && !communityOpen) {
        pushToast({
          id: Date.now() + Math.floor(Math.random() * 1000),
          title: ev.notification.title,
          subtitle: ev.notification.detail,
          tone: 'info',
        });
      }
    });
  }, [communityClient, communityOpen, pushToast]);

  // [P] toggles Multiplayer Lobby/HUD, [? / /] toggles Captain's Handbook
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.code === 'Escape') {
        if (feedbackModalTab) {
          setFeedbackModalTab(null);
          return;
        }
        if (showHandbook) {
          setShowHandbook(false);
          return;
        }
        if (showUpdateNotes) {
          setShowUpdateNotes(false);
          return;
        }
        if (showWelcome) {
          setShowWelcome(false);
          return;
        }
        if (communityOpen) {
          setCommunityOpen(false);
          return;
        }
        if (mpLobbyOpen) {
          setMpLobbyOpen(false);
          return;
        }
        if (mpHudOpen) {
          setMpHudOpen(false);
          return;
        }
      }
      if (mode !== 'playing') return;
      if (e.code === 'Digit8') {
        e.preventDefault();
        setActiveOverlay(null);
        setActiveNpc(null);
        setActiveDialogueChar(null);
        setMerchantVesselOpen(false);
        setShowHandbook(false);
        setMpLobbyOpen(false);
        setMpHudOpen(false);
        setCommunityOpen((prev) => !prev);
        return;
      }
      if (e.code === 'Slash') {
        e.preventDefault();
        setShowHandbook((prev) => {
          const next = !prev;
          if (next) {
            playtestMetrics.record('handbook_opened', 'hotkey');
          }
          return next;
        });
        return;
      }
      if (e.code === 'KeyP') {
        e.preventDefault();
        setActiveOverlay(null);
        setActiveNpc(null);
        setMerchantVesselOpen(false);
        setShowHandbook(false);
        setCommunityOpen(false);
        if (mpClient.getState().session) {
          setMpHudOpen((prev) => !prev);
        } else {
          setMpLobbyOpen((prev) => !prev);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    mode,
    mpClient,
    mpLobbyOpen,
    mpHudOpen,
    communityOpen,
    showHandbook,
    feedbackModalTab,
    showUpdateNotes,
    showWelcome,
  ]);

  // Synchronize open modal/NPC state with the 3D engine so keys/clicks never leak while reading menus
  useEffect(() => {
    engineRef.current?.setUiOverlayOpen(
      Boolean(
        activeOverlay ||
          activeNpc ||
          activeDialogueChar ||
          merchantVesselOpen ||
          adventureEncounterOpen ||
          mpLobbyOpen ||
          mpHudOpen ||
          communityOpen ||
          showHandbook ||
          feedbackModalTab ||
          showUpdateNotes ||
          showWelcome,
      ),
    );
  }, [
    activeOverlay,
    activeNpc,
    activeDialogueChar,
    merchantVesselOpen,
    adventureEncounterOpen,
    mpLobbyOpen,
    mpHudOpen,
    communityOpen,
    showHandbook,
    feedbackModalTab,
    showUpdateNotes,
    showWelcome,
  ]);

  const handleStart = useCallback(() => {
    setShowTitleSettings(false);
    setShowCredits(false);
    setMpLobbyOpen(false);
    setCommunityOpen(false);
    setShowWelcome(false);
    engineRef.current?.startGame();
  }, []);

  const handleJoinPartyOcean = useCallback(
    async (sessionId: string, inviteCode?: string) => {
      try {
        await mpClient.connectToSession(sessionId, inviteCode);
        setCommunityOpen(false);
        if (mode === 'title') {
          engineRef.current?.startGame();
        }
        pushToast({
          id: Date.now() + Math.floor(Math.random() * 1000),
          title: 'Joined Party Voyage',
          subtitle: 'Connected to your party Shared Ocean session.',
          tone: 'info',
        });
      } catch (err) {
        pushToast({
          id: Date.now() + Math.floor(Math.random() * 1000),
          title: 'Session Join Failed',
          subtitle: err instanceof Error ? err.message : 'Unable to join party ocean session.',
          tone: 'danger',
        });
      }
    },
    [mpClient, mode, pushToast],
  );

  const handleLeaveMultiplayerSession = useCallback(() => {
    mpClient.disconnect(true);
    setMpHudOpen(false);
    engineRef.current?.leaveMultiplayerSession();
    pushToast({
      id: Date.now() + Math.floor(Math.random() * 1000),
      title: 'Left Shared Ocean',
      subtitle: 'Returned cleanly to your solo voyage.',
      tone: 'info',
    });
  }, [mpClient, pushToast]);

  const handleUpdateSettings = useCallback((partial: Partial<GameSettings>) => {
    setGameSettings((prev) => {
      const next: GameSettings = {
        ...prev,
        ...partial,
        audio: partial.audio ? { ...prev.audio, ...partial.audio } : { ...prev.audio },
      };
      saveGameSettings(next);
      engineRef.current?.applyGameSettings(next);
      return next;
    });
  }, []);

  const handleUpdateAudio = useCallback((partial: Partial<AudioSettings>) => {
    setGameSettings((prev) => {
      const next: GameSettings = {
        ...prev,
        audio: { ...prev.audio, ...partial },
      };
      saveGameSettings(next);
      engineRef.current?.updateAudioSettings(next.audio);
      return next;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    setGameSettings((prev) => {
      const next: GameSettings = {
        ...prev,
        audio: { ...prev.audio, masterMuted: !prev.audio.masterMuted },
      };
      saveGameSettings(next);
      engineRef.current?.updateAudioSettings(next.audio);
      return next;
    });
  }, []);

  const handleSetWeather = useCallback((w: WeatherKind) => {
    engineRef.current?.setWeather(w);
  }, []);

  const handleSetTimeOfDay = useCallback((hours: number) => {
    engineRef.current?.setTimeOfDay(hours);
  }, []);

  const handleExportSave = useCallback(() => {
    const json = engineRef.current?.exportSaveJson();
    if (!json) return;
    try {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `legends-of-the-deep-save-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      pushToast({
        id: Date.now() + Math.floor(Math.random() * 1000),
        title: 'Save Backup Exported',
        subtitle: 'Downloaded JSON backup of your captain, fleet, and discoveries.',
        tone: 'info',
      });
    } catch {
      pushToast({
        id: Date.now() + Math.floor(Math.random() * 1000),
        title: 'Export Blocked',
        subtitle: 'Browser restricted file download in this window.',
        tone: 'danger',
      });
    }
  }, [pushToast]);

  const handleImportSave = useCallback((rawJson: string) => {
    const res = engineRef.current?.importSaveJson(rawJson);
    setSaveSlots(listSaveSlotSummaries());
    return res;
  }, []);

  const handleSwitchSaveSlot = useCallback((slotId: SaveSlotId) => {
    engineRef.current?.switchSaveSlotAction(slotId);
    setSaveSlots(listSaveSlotSummaries());
  }, []);

  const handleOpenUpdateNotes = useCallback(() => {
    setShowUpdateNotes(true);
    if (gameSettings.lastSeenChangelogVersion !== GAME_VERSION_INFO.version) {
      handleUpdateSettings({ lastSeenChangelogVersion: GAME_VERSION_INFO.version });
    }
  }, [gameSettings.lastSeenChangelogVersion, handleUpdateSettings]);

  const handleOpenHandbook = useCallback(() => {
    playtestMetrics.record('handbook_opened', 'button');
    setShowHandbook(true);
  }, []);

  const handleToggleDevPerf = useCallback(() => {
    setDevPerfEnabled((prev) => {
      const next = !prev;
      engineRef.current?.setDevPerfEnabled(next);
      return next;
    });
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#081521]">
      {/* Isolated WebGL Canvas Container (never re-rendered on HUD state ticks) */}
      <div
        ref={canvasMountRef}
        data-testid="game-canvas-container"
        className="fixed inset-0 w-full h-full"
      />

      {/* NAUTICAL LOADING OVERLAY (fades out immediately once WebGL world is built) */}
      {!engineReady && !webglError && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#06101b] text-[#f3e5c7]">
          <div className="w-12 h-12 rounded-full border-2 border-[#c89a4d]/35 border-t-[#ffd86b] animate-spin mb-4" />
          <div className="font-display text-xl font-bold tracking-wider text-[#f7e5be]">
            Charting the Endless Sea
          </div>
          <div className="text-xs text-[#c7b699] mt-1">
            Preparing Tortuga Harbor, trade winds, and horizon waves...
          </div>
        </div>
      )}

      {/* WEBGL CONTEXT / INITIALIZATION FALLBACK */}
      {webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060d14]/92 p-4">
          <div className="parchment-panel rounded-lg w-full max-w-md p-6 text-center space-y-4">
            <h2 className="font-display text-xl font-bold text-[#ffd8d1]">
              Ocean Renderer Interrupted
            </h2>
            <p className="text-xs text-[#d6cab2] leading-relaxed">{webglError}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-bold text-xs rounded cursor-pointer"
            >
              Reload Voyage
            </button>
          </div>
        </div>
      )}

      {/* TITLE SCREEN */}
      {engineReady &&
        !webglError &&
        mode === 'title' &&
        !showWelcome &&
        !showTitleSettings &&
        !showCredits &&
        !mpLobbyOpen &&
        !communityOpen &&
        !showUpdateNotes &&
        !showHandbook &&
        !feedbackModalTab && (
          <TitleScreen
            hasSave={hasSavedVoyage}
            hasUnreadNotes={hasUnreadNotes}
            onStart={handleStart}
            onOpenMultiplayer={() => setMpLobbyOpen(true)}
            onOpenCommunity={() => {
              setCommunityInitialTab(undefined);
              setCommunityFocusSection(undefined);
              setCommunityOpen(true);
            }}
            onOpenSettings={() => {
              setSaveSlots(listSaveSlotSummaries());
              setShowTitleSettings(true);
            }}
            onOpenCredits={() => setShowCredits(true)}
            onOpenUpdateNotes={handleOpenUpdateNotes}
            onOpenWelcome={() => {
              setSaveSlots(listSaveSlotSummaries());
              setShowWelcome(true);
            }}
          />
        )}

      {/* V21 FIRST-TIME WELCOME & RETURNING CAPTAIN SUMMARY MODAL */}
      {engineReady &&
        !webglError &&
        mode === 'title' &&
        showWelcome &&
        !showTitleSettings &&
        !showCredits &&
        !mpLobbyOpen &&
        !communityOpen &&
        !showUpdateNotes &&
        !showHandbook &&
        !feedbackModalTab && (
          <WelcomeModal
            returningSummary={buildReturningCaptainSummary(
              saveSlots.find((s) => s.slotId === getActiveSaveSlot()) ?? saveSlots.find((s) => s.hasData),
              hud
                ? {
                    activeQuestTitle: QUESTS.find((q) => q.id === hud.progression.activeQuestId)?.title,
                    veilDiscoveredCount: hud.progression.veilOfStars?.discoveredHiddenIslands.length,
                    abyssDiscoveredCount: hud.progression.abyss?.discoveredBiomes.length,
                    campaignChapter: hud.progression.campaign?.currentChapterNumber,
                  }
                : undefined,
            )}
            hasUnreadVersionUpdate={hasUnreadNotes}
            onStartAdventure={() => {
              handleUpdateSettings({ welcomeDismissedVersion: GAME_VERSION_INFO.version });
              handleStart();
            }}
            onOpenControls={() => {
              handleUpdateSettings({ welcomeDismissedVersion: GAME_VERSION_INFO.version });
              setShowWelcome(false);
              handleOpenHandbook();
            }}
            onOpenHandbook={() => {
              handleUpdateSettings({ welcomeDismissedVersion: GAME_VERSION_INFO.version });
              setShowWelcome(false);
              handleOpenHandbook();
            }}
            onOpenUpdateNotes={() => {
              handleUpdateSettings({ welcomeDismissedVersion: GAME_VERSION_INFO.version });
              setShowWelcome(false);
              handleOpenUpdateNotes();
            }}
            onOpenKnownIssues={() => {
              handleUpdateSettings({ welcomeDismissedVersion: GAME_VERSION_INFO.version });
              setShowWelcome(false);
              setCommunityInitialTab('launch_news');
              setCommunityFocusSection('known_issues');
              setCommunityOpen(true);
            }}
            onOpenCommunityHub={() => {
              handleUpdateSettings({ welcomeDismissedVersion: GAME_VERSION_INFO.version });
              setShowWelcome(false);
              setCommunityInitialTab('launch_news');
              setCommunityFocusSection(undefined);
              setCommunityOpen(true);
            }}
            onDismiss={(dontShowAgain) => {
              if (dontShowAgain) {
                handleUpdateSettings({ welcomeDismissedVersion: GAME_VERSION_INFO.version });
              }
              setShowWelcome(false);
            }}
          />
        )}

      {/* TITLE SETTINGS & CREDITS */}
      {mode === 'title' && showTitleSettings && (
        <PauseSettingsModal
          isFromTitle
          gameSettings={gameSettings}
          weather={hud?.weather ?? 'clear'}
          timePhase={hud?.timePhase ?? 'Morning'}
          activeSaveSlot={hud?.activeSaveSlot ?? 1}
          saveSlots={saveSlots}
          devPerfEnabled={devPerfEnabled}
          onUpdateSettings={handleUpdateSettings}
          onUpdateAudio={handleUpdateAudio}
          onSetWeather={handleSetWeather}
          onSetTimeOfDay={handleSetTimeOfDay}
          onSwitchSaveSlot={handleSwitchSaveSlot}
          onExportSave={handleExportSave}
          onImportSave={handleImportSave}
          onOpenHandbook={() => {
            setShowTitleSettings(false);
            handleOpenHandbook();
          }}
          onOpenFeedback={(t) => {
            setShowTitleSettings(false);
            setFeedbackModalTab(t ?? 'feedback');
          }}
          onOpenUpdateNotes={() => {
            setShowTitleSettings(false);
            handleOpenUpdateNotes();
          }}
          onToggleDevPerf={handleToggleDevPerf}
          onResume={() => setShowTitleSettings(false)}
          onResetSave={() => {
            engineRef.current?.resetNewGame();
            setSaveSlots(listSaveSlotSummaries());
          }}
          onReturnTitle={() => setShowTitleSettings(false)}
        />
      )}

      {mode === 'title' && showCredits && (
        <CreditsModal onClose={() => setShowCredits(false)} />
      )}

      {/* V9 IN-ENGINE CINEMATIC CUTSCENE OVERLAY (always skippable) */}
      {mode === 'playing' && hud?.activeCutscene && (
        <CutsceneOverlay
          cutscene={hud.activeCutscene}
          onSkip={() => engineRef.current?.skipCutscene(false)}
        />
      )}

      {/* ACTIVE GAMEPLAY HUD (hidden cleanly during cinematic cutscenes) */}
      {mode === 'playing' && hud && !hud.activeCutscene && (
        <GameHud
          hud={hud}
          toasts={toasts}
          muted={gameSettings.audio.masterMuted}
          showTutorialHints={gameSettings.showTutorialHints}
          hudScale={gameSettings.hudScale}
          highContrastHud={gameSettings.highContrastHud}
          mpState={mpState}
          onOpenOverlay={(ov) => {
            setActiveNpc(null);
            setActiveDialogueChar(null);
            setMerchantVesselOpen(false);
            setMpHudOpen(false);
            setMpLobbyOpen(false);
            setShowHandbook(false);
            setActiveOverlay((prev) => (prev === ov ? null : ov));
          }}
          onOpenHandbook={handleOpenHandbook}
          onOpenMultiplayer={() => {
            setActiveNpc(null);
            setActiveDialogueChar(null);
            setMerchantVesselOpen(false);
            setActiveOverlay(null);
            setShowHandbook(false);
            setCommunityOpen(false);
            if (mpState.session) {
              setMpHudOpen((prev) => !prev);
            } else {
              setMpLobbyOpen(true);
            }
          }}
          onOpenCommunity={() => {
            setActiveNpc(null);
            setActiveDialogueChar(null);
            setMerchantVesselOpen(false);
            setActiveOverlay(null);
            setShowHandbook(false);
            setMpLobbyOpen(false);
            setMpHudOpen(false);
            setCommunityOpen((prev) => !prev);
          }}
          onToggleMute={handleToggleMute}
          onSkipOnboarding={() => engineRef.current?.skipOnboardingAction()}
          onDismissTutorialHints={() => handleUpdateSettings({ showTutorialHints: false })}
          onPause={() => {
            setSaveSlots(listSaveSlotSummaries());
            engineRef.current?.pauseGame();
          }}
          onSelectAmmo={(ammo) => engineRef.current?.selectAmmoAction(ammo)}
          onQuickFleetCommand={(cmd) => engineRef.current?.issueFleetCommandAction(cmd)}
          onTriggerSonar={() => engineRef.current?.triggerAbyssSonarAction()}
          onFastSurface={() => engineRef.current?.fastSurfaceFromAbyssAction()}
        />
      )}

      {/* V23 ACTIVE GRAND ADVENTURE COMPACT HUD STRIP */}
      {mode === 'playing' &&
        hud &&
        !hud.activeCutscene &&
        !activeOverlay &&
        !activeNpc &&
        !adventureEncounterOpen &&
        hud.adventureSummary.activeAdventureId && (
          <div
            data-testid="active-adventure-hud-strip"
            className="fixed bottom-24 right-4 z-20 w-80 bg-[#140f0b]/92 border border-[#c89a4d]/55 rounded px-3.5 py-2.5 text-xs shadow-lg"
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[10px] uppercase tracking-widest text-[#d9a441] font-semibold">
                Grand Adventure · Stage {hud.adventureSummary.currentStageNumber}/
                {hud.adventureSummary.totalStages}
              </span>
              {hud.adventureSummary.distanceToTarget !== null && (
                <span className="font-mono-num text-[11px] text-[#ffd86b] font-bold">
                  {hud.adventureSummary.distanceToTarget}m
                </span>
              )}
            </div>
            <div className="font-display text-sm font-bold text-[#faf0d7] mt-0.5">
              {hud.adventureSummary.activeTitle} — {hud.adventureSummary.currentStageTitle}
            </div>
            <div className="text-[11px] text-[#cbbca1] mt-0.5 line-clamp-2">
              {hud.adventureSummary.currentObjectiveText}
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setActiveOverlay('quests')}
                className="text-[11px] text-[#e5bb68] hover:text-[#ffd86b] font-semibold cursor-pointer"
              >
                Open Board [J]
              </button>
              {hud.adventureSummary.canInteractStageEncounter && (
                <button
                  type="button"
                  data-hud-open-encounter="true"
                  onClick={() => setAdventureEncounterOpen(true)}
                  className="px-2.5 py-1 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-bold text-[11px] rounded cursor-pointer"
                >
                  Engage Stage Encounter
                </button>
              )}
            </div>
          </div>
        )}

      {/* IN-GAME MODALS: MAP, INVENTORY, VOYAGES, LOGBOOK, MERCHANTS */}
      {mode === 'playing' && hud && activeOverlay === 'map' && (
        <WorldMapModal
          hud={hud}
          remoteShips={mpState.session ? mpState.ships : []}
          remotePlayers={mpState.session ? mpState.players : []}
          selfPlayerId={mpState.profile?.playerId ?? null}
          onClose={() => setActiveOverlay(null)}
        />
      )}

      {mode === 'playing' && hud && activeOverlay === 'inventory' && (
        <InventoryModal hud={hud} onClose={() => setActiveOverlay(null)} />
      )}

      {mode === 'playing' && hud && activeOverlay === 'quests' && (
        <QuestLogModal
          hud={hud}
          onTrackQuest={(id) => engineRef.current?.setActiveQuestAction(id)}
          onAcceptAdventure={(id) => engineRef.current?.acceptGrandAdventureAction(id)}
          onLaunchAdventure={(id) => engineRef.current?.launchGrandAdventureAction(id)}
          onPauseAdventure={() => engineRef.current?.pauseGrandAdventureAction()}
          onResumeAdventure={(id) => engineRef.current?.resumeGrandAdventureAction(id)}
          onAbandonAdventure={(id) => engineRef.current?.abandonGrandAdventureAction(id)}
          onOpenAdventureEncounter={() => setAdventureEncounterOpen(true)}
          onAcceptInfiniteVoyage={(contractId) =>
            engineRef.current?.acceptInfiniteVoyageAction(contractId)
          }
          onDeclineInfiniteVoyage={(contractId) =>
            engineRef.current?.declineInfiniteVoyageAction(contractId)
          }
          onRefreshInfiniteVoyages={() => engineRef.current?.refreshInfiniteVoyageBoardAction()}
          onAbandonInfiniteVoyage={() => engineRef.current?.abandonInfiniteVoyageAction()}
          onRevealInfiniteVoyageHint={() => engineRef.current?.revealInfiniteVoyageHintAction()}
          onResolveInfiniteVoyageCheckpoint={() =>
            engineRef.current?.resolveInfiniteVoyageCheckpointAction()
          }
          onClaimInfiniteVoyageReward={() => engineRef.current?.claimInfiniteVoyageRewardAction()}
          onClose={() => setActiveOverlay(null)}
        />
      )}

      {mode === 'playing' && hud && adventureEncounterOpen && (
        <AdventureEncounterModal
          hud={hud}
          onSubmitPuzzle={(ans) =>
            engineRef.current?.submitAdventurePuzzleAction(ans) ?? {
              solved: false,
              message: 'Engine not ready.',
            }
          }
          onResolveDecision={(optId) =>
            engineRef.current?.resolveAdventureDecisionAction(optId) ?? {
              ok: false,
              message: 'Engine not ready.',
              adventureCompleted: false,
            }
          }
          onStartBoss={() => engineRef.current?.startAdventureBossAction()}
          onBossAction={(act) =>
            engineRef.current?.executeAdventureBossTurnAction(act) ?? {
              ok: false,
              victory: false,
              defeated: false,
              log: 'Engine not ready.',
            }
          }
          onClose={() => setAdventureEncounterOpen(false)}
        />
      )}

      {mode === 'playing' && hud && activeOverlay === 'logbook' && (
        <LogbookModal
          hud={hud}
          onClaimRegionReward={(regionId) => engineRef.current?.claimRegionRewardAction(regionId)}
          onClose={() => setActiveOverlay(null)}
        />
      )}

      {mode === 'playing' && hud && activeOverlay === 'society' && (
        <SocietyModal
          hud={hud}
          initialTab={societyInitialTab}
          initialPortId={societyInitialPort}
          onBuyGood={(portId, goodId, qty) => engineRef.current?.buyTradeGoodAction(portId, goodId, qty)}
          onSellGood={(portId, goodId, qty) => engineRef.current?.sellTradeGoodAction(portId, goodId, qty)}
          onAcceptBounty={(bountyId) => engineRef.current?.acceptBountyAction(bountyId)}
          onPayPardon={() => engineRef.current?.payOffPardonAction()}
          onTrackQuest={(qId) => engineRef.current?.setActiveQuestAction(qId)}
          onClose={() => {
            setActiveOverlay(null);
            setSocietyInitialTab('factions');
            setSocietyInitialPort(undefined);
          }}
        />
      )}

      {mode === 'playing' && hud && activeOverlay === 'crew' && (
        <CrewProfileModal
          hud={hud}
          onRecruit={(candidateId) => engineRef.current?.recruitCrewAction(candidateId)}
          onDismiss={(memberId) => engineRef.current?.dismissCrewAction(memberId)}
          onAssignRole={(memberId, role) => engineRef.current?.assignCrewRoleAction(memberId, role)}
          onUpgradeSkill={(memberId) => engineRef.current?.upgradeCrewSkillAction(memberId)}
          onSetCaptainName={(name) => engineRef.current?.setCaptainNameAction(name)}
          onOpenMastery={() => setActiveOverlay('endgame')}
          onClose={() => setActiveOverlay(null)}
        />
      )}

      {mode === 'playing' && hud && activeOverlay === 'campaign' && (
        <CampaignJournalModal
          campaign={hud.progression.campaign}
          onReplayCutscene={(id) => engineRef.current?.playCutscene(id)}
          onClose={() => setActiveOverlay(null)}
        />
      )}

      {mode === 'playing' && hud && activeOverlay === 'living_world' && (
        <LivingOceanModal
          hud={hud}
          onTrackEvent={(id) => engineRef.current?.trackLivingWorldEvent(id)}
          onParticipateFestival={() => engineRef.current?.participateFestivalAction()}
          onClaimChallenge={(cid) => engineRef.current?.claimLivingWorldChallengeAction(cid)}
          onSummonLeviathan={() => engineRef.current?.summonLeviathanEncounter()}
          onAcceptOpportunity={(oid) => engineRef.current?.acceptLocalOpportunityAction(oid)}
          onFulfillRepair={(oid) => engineRef.current?.fulfillHarborRepairAction(oid)}
          onClaimOpportunity={(oid) => engineRef.current?.claimLocalOpportunityAction(oid)}
          onObserveWildlife={(zid) => engineRef.current?.observeWildlifeAction(zid)}
          onClose={() => setActiveOverlay(null)}
        />
      )}

      {mode === 'playing' && hud && activeOverlay === 'endgame' && (
        <LegendsMasteryModal
          hud={hud}
          onClaimMasteryRank={(pathId, rank) => engineRef.current?.claimMasteryRankAction(pathId, rank)}
          onStartTrial={(trialId) => engineRef.current?.startLegendsTrialAction(trialId)}
          onSetShipSpec={(specId) => engineRef.current?.setShipSpecializationAction(specId)}
          onSetCombatSpec={(specId) => engineRef.current?.setCombatSpecializationAction(specId)}
          onToggleBossChallenge={(bossId) => engineRef.current?.toggleBossChallengeModeAction(bossId)}
          onClaimRepeatable={(actId) => engineRef.current?.claimRepeatableActivityAction(actId)}
          onEquipTitle={(titleId) => engineRef.current?.equipCaptainTitleAction(titleId)}
          onDismissRecommendation={(recId) => engineRef.current?.dismissRecommendationAction(recId)}
          onRestoreRecommendations={() => engineRef.current?.restoreDismissedRecommendationsAction()}
          onStartNewHorizon={(hid) => engineRef.current?.startNewHorizonAction(hid)}
          onClaimNewHorizon={(hid) => engineRef.current?.claimNewHorizonAction(hid)}
          onBuySupply={(sid) => engineRef.current?.buyExpeditionSupplyAction(sid)}
          onUseSupply={(sid) => engineRef.current?.useExpeditionSupplyAction(sid)}
          onStartExpedition={(eid) => engineRef.current?.startExpeditionAction(eid)}
          onBuyOrToggleEquipment={(eqId) => engineRef.current?.buyOrToggleShipEquipmentAction(eqId)}
          onUpdateShipCustom={(patch) => engineRef.current?.updateShipCustomizationAction(patch)}
          onUnlockRumor={(rId) => engineRef.current?.unlockMeridianRumorAction(rId)}
          onActivateLighthouse={() => engineRef.current?.activateStormglassLighthouseAction()}
          onRotateObservatoryRing={(ring) => engineRef.current?.rotateObservatoryRingAction(ring)}
          onClose={() => setActiveOverlay(null)}
        />
      )}

      {mode === 'playing' && hud && activeOverlay === 'fleet' && (
        <FleetCommandModal
          hud={hud}
          onRecruitShip={(role) => engineRef.current?.recruitFleetShipAction(role)}
          onCommissionLegendary={(id) => engineRef.current?.commissionLegendaryWarshipAction(id)}
          onToggleDeploy={(shipId) => engineRef.current?.toggleDeployFleetShipAction(shipId)}
          onAssignRole={(shipId, role) => engineRef.current?.assignFleetShipRoleAction(shipId, role)}
          onDesignateFlagship={(shipId) => engineRef.current?.designateFleetFlagshipAction(shipId)}
          onDismissShip={(shipId) => engineRef.current?.dismissFleetShipAction(shipId)}
          onRepairShip={(shipId) => engineRef.current?.repairFleetShipAction(shipId)}
          onRecoverShip={(shipId) => engineRef.current?.recoverSunkFleetShipAction(shipId)}
          onIssueCommand={(cmd, targetId) => engineRef.current?.issueFleetCommandAction(cmd, targetId)}
          onSetFormation={(form) => engineRef.current?.setNavalFormationAction(form)}
          onSelectTarget={(targetId) => engineRef.current?.selectTacticalTargetAction(targetId)}
          onLaunchWarMission={(mId) => engineRef.current?.launchWarCampaignMissionAction(mId)}
          onLaunchFortressSiege={(fId) => engineRef.current?.launchFortressSiegeAction(fId)}
          onLaunchBlockadeBattle={(bId) => engineRef.current?.launchBlockadeBattleAction(bId)}
          onCaptureFortress={(fId) => engineRef.current?.captureFortressAssaultAction(fId)}
          onCaptureDisabledShip={(eId) => engineRef.current?.captureDisabledShipAction(eId)}
          onClose={() => setActiveOverlay(null)}
        />
      )}

      {mode === 'playing' && hud && activeOverlay === 'abyss' && (
        <AbyssDiveModal
          hud={hud}
          onBuyEquipment={(id) => engineRef.current?.purchaseAbyssEquipmentAction(id)}
          onEquipSuit={(tier) => engineRef.current?.equipDivingSuitAction(tier)}
          onStartExpedition={(id) => engineRef.current?.startAbyssExpeditionAction(id)}
          onDeployToBell={(bellId) => engineRef.current?.deployToDivingBellAction(bellId)}
          onFastSurface={() => engineRef.current?.fastSurfaceFromAbyssAction()}
          onTriggerSonar={() => engineRef.current?.triggerAbyssSonarAction()}
          onClose={() => setActiveOverlay(null)}
        />
      )}

      {mode === 'playing' && hud && activeOverlay === 'seven_seas' && (
        <SevenSeasModal
          hud={hud}
          onDiplomacyAction={(powerId, actionId, targetPowerId) =>
            engineRef.current?.performDiplomacyAction(powerId, actionId, targetPowerId)
          }
          onSignTreaty={(treatyType, powerA, powerB) =>
            engineRef.current?.signMaritimeTreatyAction(treatyType, powerA, powerB)
          }
          onViolateTreaty={(treatyId, reason) =>
            engineRef.current?.violateMaritimeTreatyAction(treatyId, reason)
          }
          onAcceptContract={(contractId) =>
            engineRef.current?.acceptSevenSeasContractAction(contractId)
          }
          onCompleteContract={(contractId) =>
            engineRef.current?.completeSevenSeasContractAction(contractId)
          }
          onResolveConflict={(conflictId, supportedPowerId) =>
            engineRef.current?.resolvePoliticalConflictAction(conflictId, supportedPowerId)
          }
          onProgressObjective={(chapterId, objectiveId) =>
            engineRef.current?.progressAccordObjectiveAction(chapterId, objectiveId)
          }
          onMakeChoice={(choiceId, optionId) =>
            engineRef.current?.makeAccordChoiceAction(choiceId, optionId)
          }
          onFinalizeEnding={(endingId) =>
            engineRef.current?.finalizeAccordEndingAction(endingId)
          }
          onClose={() => setActiveOverlay(null)}
        />
      )}

      {mode === 'playing' && hud && activeOverlay === 'veil' && (
        <VeilOfStarsModal
          hud={hud}
          onTrackConstellation={(cid) => engineRef.current?.trackVeilConstellationAction(cid)}
          onTalkCharacter={(charId) => engineRef.current?.talkVeilCharacterAction(charId)}
          onCompleteActivity={(actId) => engineRef.current?.completeVeilActivityAction(actId)}
          onRotateStarfallPillar={(idx) => engineRef.current?.rotateStarfallPillarAction(idx)}
          onRotateObservatoryDial={(idx) => engineRef.current?.rotateObservatoryDialAction(idx)}
          onResolveEncounter={(encId, encMode) =>
            engineRef.current?.resolveVeilEncounterAction(encId, encMode)
          }
          onChooseEnding={(choice) => engineRef.current?.chooseVeilEndingAction(choice)}
          onClaimSoloChallenge={(id) => engineRef.current?.claimVeilSoloChallengeAction(id)}
          onWaitForTide={(hour, label) => engineRef.current?.waitForTideWindowAction(hour, label)}
          onOpenCommunity={() => {
            setActiveOverlay(null);
            setCommunityOpen(true);
          }}
          onClose={() => setActiveOverlay(null)}
        />
      )}

      {mode === 'playing' && hud && activeDialogueChar && (
        <DialogueModal
          key={activeDialogueChar}
          characterId={activeDialogueChar}
          campaign={hud.progression.campaign}
          onSelectChoice={(choice) => engineRef.current?.applyStoryDialogueChoiceAction(choice)}
          onFinishStep={(step) => engineRef.current?.applyStoryDialogueStepFinishAction(step)}
          onClose={() => setActiveDialogueChar(null)}
        />
      )}

      {mode === 'playing' && hud && merchantVesselOpen && (
        <MerchantVesselModal
          hud={hud}
          onSellAtSea={() => engineRef.current?.sellAtMerchantVesselAction()}
          onDeliverCargo={() => engineRef.current?.deliverCargoToMerchantAction()}
          onBuySupply={(kind) => engineRef.current?.buyAtMerchantVesselAction(kind)}
          onBuyOrdnance={(ammo) => engineRef.current?.buyOrdnanceAction(ammo, true)}
          onClose={() => setMerchantVesselOpen(false)}
        />
      )}

      {mode === 'playing' && hud && activeNpc && (
        <NpcModal
          npcId={activeNpc}
          hud={hud}
          onSellAll={() => engineRef.current?.sellAllTreasureAction()}
          onBuyUpgrade={(id) => engineRef.current?.buyOrEquipUpgradeAction(id)}
          onBuyDivingGear={(id) => engineRef.current?.buyDivingGearAction(id)}
          onBuySupply={(kind) => engineRef.current?.buySuppliesAction(kind)}
          onBuyShipClass={(cls) => engineRef.current?.buyOrSwitchShipClassAction(cls)}
          onBuyOrdnance={(ammo) => engineRef.current?.buyOrdnanceAction(ammo, false)}
          onBuyMap={(mapId) => engineRef.current?.buyTreasureMapAction(mapId)}
          onTrackQuest={(qId) => engineRef.current?.setActiveQuestAction(qId)}
          onOpenSociety={(tab, portId) => {
            setSocietyInitialTab(tab);
            setSocietyInitialPort(portId);
            setActiveOverlay('society');
          }}
          onOpenCrew={() => setActiveOverlay('crew')}
          onOpenMastery={() => setActiveOverlay('endgame')}
          onClose={() => setActiveNpc(null)}
        />
      )}

      {/* PAUSE MODAL */}
      {mode === 'paused' && !showHandbook && !feedbackModalTab && !showUpdateNotes && (
        <PauseSettingsModal
          gameSettings={gameSettings}
          weather={hud?.weather ?? 'clear'}
          timePhase={hud?.timePhase ?? 'Morning'}
          activeSaveSlot={hud?.activeSaveSlot ?? 1}
          saveSlots={saveSlots}
          devPerfEnabled={devPerfEnabled}
          onUpdateSettings={handleUpdateSettings}
          onUpdateAudio={handleUpdateAudio}
          onSetWeather={handleSetWeather}
          onSetTimeOfDay={handleSetTimeOfDay}
          onManualSave={() => {
            engineRef.current?.manualSaveVoyage();
            setSaveSlots(listSaveSlotSummaries());
          }}
          onSwitchSaveSlot={handleSwitchSaveSlot}
          onExportSave={handleExportSave}
          onImportSave={handleImportSave}
          onUnstuckShip={() => engineRef.current?.unstuckToSafeWater()}
          onReplayTutorialHints={() => engineRef.current?.replayTutorialHintsAction()}
          onOpenHandbook={handleOpenHandbook}
          onOpenFeedback={(t) => setFeedbackModalTab(t ?? 'feedback')}
          onOpenUpdateNotes={handleOpenUpdateNotes}
          onToggleDevPerf={handleToggleDevPerf}
          onResume={() => engineRef.current?.resumeGame()}
          onResetSave={() => {
            engineRef.current?.resetNewGame();
            setSaveSlots(listSaveSlotSummaries());
            engineRef.current?.resumeGame();
          }}
          onReturnTitle={() => engineRef.current?.returnToTitle()}
        />
      )}

      {/* V17 CAPTAIN'S HANDBOOK MODAL */}
      {showHandbook && (
        <HandbookModal
          onOpenOverlay={
            mode === 'playing'
              ? (ov) => {
                  setShowHandbook(false);
                  setActiveOverlay(ov);
                }
              : undefined
          }
          onOpenFeedback={() => {
            setShowHandbook(false);
            setFeedbackModalTab('feedback');
          }}
          onClose={() => setShowHandbook(false)}
        />
      )}

      {/* V17 PLAYER FEEDBACK & BUG REPORT MODAL */}
      {feedbackModalTab && (
        <FeedbackBugModal
          initialTab={feedbackModalTab}
          hud={hud}
          graphicsPreset={gameSettings.graphicsPreset}
          onCaptureScreenshot={() => engineRef.current?.captureSafeScreenshot() ?? null}
          onClose={() => setFeedbackModalTab(null)}
        />
      )}

      {/* V17 UPDATE NOTES & PLAYTEST CHECKLIST MODAL */}
      {showUpdateNotes && (
        <UpdateNotesModal
          onOpenFeedback={() => setFeedbackModalTab('feedback')}
          onClose={() => setShowUpdateNotes(false)}
        />
      )}

      {/* V17 DEVELOPER-ONLY PERFORMANCE MONITOR (disabled in normal gameplay) */}
      {hud?.devPerf && (
        <DevPerfMonitor
          perf={hud.devPerf}
          onClose={() => {
            setDevPerfEnabled(false);
            engineRef.current?.setDevPerfEnabled(false);
          }}
        />
      )}

      {/* V18 / V21 THE PIRATE ASSEMBLY & COMMUNITY HUB MODAL */}
      {communityOpen && (
        <CommunityHubModal
          mpClient={mpClient}
          mpState={mpState}
          communityClient={communityClient}
          initialTab={communityInitialTab}
          initialFocusSection={communityFocusSection}
          onJoinPartyOcean={(sessionId, inviteCode) => {
            void handleJoinPartyOcean(sessionId, inviteCode);
          }}
          onOpenUpdateNotes={() => {
            setCommunityOpen(false);
            handleOpenUpdateNotes();
          }}
          onOpenHandbook={() => {
            setCommunityOpen(false);
            handleOpenHandbook();
          }}
          onOpenFeedback={(tab) => {
            setCommunityOpen(false);
            setFeedbackModalTab(tab ?? 'bug');
          }}
          onClose={() => {
            setCommunityOpen(false);
            setCommunityInitialTab(undefined);
            setCommunityFocusSection(undefined);
          }}
        />
      )}

      {/* V7 SHARED OCEAN MULTIPLAYER LOBBY MODAL */}
      {mpLobbyOpen && (
        <MultiplayerLobbyModal
          client={mpClient}
          mpState={mpState}
          onSessionJoined={() => {
            setMpLobbyOpen(false);
          }}
          onClose={() => setMpLobbyOpen(false)}
        />
      )}

      {/* V7 IN-GAME MULTIPLAYER CREW / CHAT / TRADE PANEL */}
      {mode === 'playing' && mpHudOpen && mpState.session && (
        <MultiplayerHudPanel
          client={mpClient}
          mpState={mpState}
          onLeaveSession={handleLeaveMultiplayerSession}
          onClose={() => setMpHudOpen(false)}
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
