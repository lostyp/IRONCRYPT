import { useCallback, useEffect, useRef, useState } from 'react';
import { CodexModal } from './components/CodexModal';
import { GameHud } from './components/GameHud';
import { HubModals } from './components/HubModals';
import { FloorMapModal, PauseModal, RunSummaryModal } from './components/Overlays';
import { PerkChoiceModal } from './components/PerkChoiceModal';
import { StoryOverlay } from './components/StoryOverlay';
import { TitleScreen } from './components/TitleScreen';
import { audio } from './game/audio';
import { loadMetaProgress, saveMetaProgress } from './game/data';
import { GameEngine } from './game/engine';
import { gameBus } from './game/events/gameBus';
import { EventOverlay } from './components/EventOverlay';
import { EVENTS_BY_ACT, type StoryEventChoice, type StoryEventDef } from './game/story/events';
import { subscribeLanguage, useI18n } from './game/i18n';
import { StoryManager, type StoryRuntimeState } from './game/story/storyManager';
import { onAssetsLoaded, preloadGameAssets } from './game/sprites';
import type { PerkOffer } from './game/build/buildManager';
import { GameScreen, HeroId, HubModalType, HudSnapshot, MetaProgress, RoomType, RunSummary } from './game/types';

export default function App() {
  const { lang } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [meta, setMeta] = useState<MetaProgress>(() => loadMetaProgress());
  const [screen, setScreen] = useState<GameScreen>('TITLE_MENU');
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [hubModal, setHubModal] = useState<HubModalType>(null);
  const [mapOpen, setMapOpen] = useState<boolean>(false);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [sfxMuted, setSfxMuted] = useState<boolean>(() => audio.isSfxMuted());
  const [musicMuted, setMusicMuted] = useState<boolean>(() => audio.isMusicMuted());
  const [, setAssetsVersion] = useState<number>(0);
  const [storyState, setStoryState] = useState<StoryRuntimeState>(() => ({
    activeScript: null,
    lineIndex: 0,
    phase: 'idle',
    history: [],
    selectedChoice: 0,
  }));
  /** M2: pending perk 3-choice (floor/boss transitions). */
  const [perkOffer, setPerkOffer] = useState<PerkOffer | null>(null);

  const metaRef = useRef<MetaProgress>(meta);
  metaRef.current = meta;
  const storyManagerRef = useRef<StoryManager | null>(null);
  const storyStateRef = useRef<StoryRuntimeState>(storyState);
  storyStateRef.current = storyState;
  const [activeEvent, setActiveEvent] = useState<StoryEventDef | null>(null);

  const screenRef = useRef<GameScreen>(screen);
  screenRef.current = screen;

  const hubModalRef = useRef<HubModalType>(hubModal);
  hubModalRef.current = hubModal;

  const mapOpenRef = useRef<boolean>(mapOpen);
  mapOpenRef.current = mapOpen;

  const lastActiveScreenRef = useRef<'HUB' | 'PLAYING'>('PLAYING');

  const handleMetaUpdate = useCallback((next: MetaProgress) => {
    metaRef.current = next; // sync BEFORE React re-renders (StoryManager reads it)
    setMeta(next);
    saveMetaProgress(next);
    engineRef.current?.updateMeta(next);
  }, []);

  const handleSelectHero = useCallback(
    (heroId: HeroId) => {
      setMeta((prev) => {
        const next: MetaProgress = { ...prev, selectedHero: heroId };
        metaRef.current = next;
        saveMetaProgress(next);
        engineRef.current?.updateMeta(next);
        return next;
      });
    },
    []
  );

  useEffect(() => {
    preloadGameAssets();
    const unsubAssets = onAssetsLoaded(() => {
      setAssetsVersion((v) => v + 1);
    });
    const unsubLang = subscribeLanguage(() => {
      engineRef.current?.refreshLanguage();
    });
    return () => {
      unsubAssets();
      unsubLang();
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new GameEngine(canvas, loadMetaProgress(), {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onOpenModal: (modal) => {
        setMapOpen(false);
        setHubModal(modal);
        engine.pushPause('modal');
      },
      onRunEnd: (summary) => {
        setMapOpen(false);
        setHubModal(null);
        setPerkOffer(null);
        setActiveEvent(null);
        setRunSummary(summary);
        setScreen(summary.victory ? 'VICTORY' : 'GAME_OVER');
      },
      onToggleMap: () => {
        if (screenRef.current !== 'PLAYING' || hubModalRef.current) return;
        const nextOpen = !mapOpenRef.current;
        setMapOpen(nextOpen);
        if (nextOpen) engine.pushPause('map');
        else engine.popPause('map');
        audio.uiClick();
      },
      onTogglePause: () => {
        if (mapOpenRef.current) {
          setMapOpen(false);
          engine.popPause('map');
          return;
        }
        if (hubModalRef.current) {
          setHubModal(null);
          engine.popPause('modal');
          return;
        }
        const cur = screenRef.current;
        if (cur === 'PLAYING' || cur === 'HUB') {
          lastActiveScreenRef.current = cur;
          engine.pushPause('pause');
          setScreen('PAUSED');
        } else if (cur === 'PAUSED') {
          engine.popPause('pause');
          setScreen(lastActiveScreenRef.current);
        }
      },
      onMetaUpdate: (nextMeta) => {
        metaRef.current = nextMeta;
        setMeta(nextMeta);
        saveMetaProgress(nextMeta);
      },
    });

    engineRef.current = engine;

    // Story runtime (M1): subscribes to gameBus, drives StoryOverlay.
    const storyManager = new StoryManager({
      getMeta: () => metaRef.current,
      commitMeta: (next) => {
        // StoryManager works on a structural subset; getMeta() always returns
        // the full MetaProgress, so this cast is sound.
        const full = next as MetaProgress;
        metaRef.current = full; // sync BEFORE React re-renders — finish() reads it right after choose()
        setMeta(full);
        saveMetaProgress(full);
        engineRef.current?.updateMeta(full);
      },
      requirePause: (pause) => {
        if (pause) engineRef.current?.pushPause('story');
        else engineRef.current?.popPause('story');
      },
      lang: 'zh',
    });
    storyManager.bindBus(gameBus, { requirePause: (p) => p ? engineRef.current?.pushPause('story') : engineRef.current?.popPause('story') });
    const unsubStory = storyManager.subscribe(setStoryState);
    storyManagerRef.current = storyManager;

    // DEV-only M2 screenshot/debug hooks (stripped from production builds).
    if (import.meta.env.DEV) {
      (window as unknown as { __m2dev: Record<string, (...a: unknown[]) => unknown> }).__m2dev = {
        offerPerk: () => {
          const offer = engine.build.offerPerkChoices('floor');
          if (offer) gameBus.emit('perk:offer', offer);
          return offer ? 'offered' : 'pool empty';
        },
        grantRelic: (id: unknown) => {
          const ok = engine.build.addRelic(String(id));
          engine.build.rebuild();
          return ok ? `granted ${String(id)}` : 'failed';
        },
        grantRandomRelic: () => engine.build.grantRandomRelic()?.id ?? 'none',
        teleportToRoom: (type: unknown) => String(engine.devTeleportToRoom(type as RoomType)),
        spawnFragment: (fid: unknown) => {
          engine.devSpawnFragmentAtPlayer(String(fid));
          return `spawned ${String(fid)}`;
        },
      };
    }

    // M2 step ④: event rooms → EventOverlay (story-mutex: defer while a
    // cutscene plays; the room:entered for an event room fires once per room).
    const unsubEventRoom = gameBus.on('room:entered', ({ type, floorId }) => {
      if (type !== 'event') return;
      const sm = storyManagerRef.current;
      if (!sm || storyStateRef.current.activeScript) return; // story-mutex
      const act = Number(floorId.split('-')[0]) as 1 | 2 | 3;
      const seen = metaRef.current.seenScripts;
      const pool = (EVENTS_BY_ACT[act] || []).filter((e) => !seen.includes(e.id));
      if (pool.length === 0) return;
      const def = pool[Math.floor(Math.random() * pool.length)];
      engineRef.current?.pushPause('event');
      setActiveEvent(def);
    });

    // M2 build runtime: perk offers on floor transitions & boss kills.
    const unsubBuildBind = engine.build.bindBus(gameBus, {
      requirePause: (p) => (p ? engineRef.current?.pushPause('perk') : engineRef.current?.popPause('perk')),
    });
    const unsubPerkOffer = gameBus.on('perk:offer', (offer) => setPerkOffer(offer));

    return () => {
      unsubStory();
      unsubPerkOffer();
      unsubBuildBind();
      gameBus.clear();
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  /** M2: resolve the perk 3-choice (pause released by BuildManager.pickPerk). */
  const handlePerkPick = useCallback((id: string) => {
    const engine = engineRef.current;
    if (!engine) return;
    const res = engine.build.pickPerk(id);
    if (res.shieldRefill > 0) engine.grantPerkShieldRefill();
    setPerkOffer(null);
  }, []);

  const handleStartRun = useCallback((startFloorIndex: number = 0, startingCoins: number = 0) => {
    // Prologue fires first; the act-1 intro arrives via floor:entered during
    // startNewRun and is queued by StoryManager until the prologue finishes.
    storyManagerRef.current?.maybeTrigger('prologue');
    setHubModal(null);
    setMapOpen(false);
    setRunSummary(null);
    setPerkOffer(null);
    setActiveEvent(null);
    lastActiveScreenRef.current = 'PLAYING';
    setScreen('PLAYING');
    engineRef.current?.startNewRun(startFloorIndex, startingCoins);
  }, []);

  const handleHubEnterCrypt = useCallback(() => {
    if (meta.unlockedBiomes.length > 1) {
      setHubModal('crypt_gate');
      engineRef.current?.pushPause('modal');
    } else {
      handleStartRun(0, 0);
    }
  }, [meta.unlockedBiomes.length, handleStartRun]);

  const handleEnterHub = useCallback(() => {
    setHubModal(null);
    setMapOpen(false);
    setRunSummary(null);
    setPerkOffer(null);
    setActiveEvent(null);
    lastActiveScreenRef.current = 'HUB';
    setScreen('HUB');
    engineRef.current?.enterHub();
  }, []);

  const handleReturnTitle = useCallback(() => {
    setHubModal(null);
    setMapOpen(false);
    setRunSummary(null);
    setPerkOffer(null);
    setActiveEvent(null);
    setScreen('TITLE_MENU');
    engineRef.current?.enterTitleMenu();
  }, []);

  const handlePause = useCallback(() => {
    if (screen === 'PLAYING' || screen === 'HUB') {
      setMapOpen(false);
      lastActiveScreenRef.current = screen;
      engineRef.current?.pushPause('pause');
      setScreen('PAUSED');
    }
  }, [screen]);

  const handleResume = useCallback(() => {
    engineRef.current?.popPause('pause');
    setScreen(lastActiveScreenRef.current);
  }, []);

  const handleOpenHubModal = useCallback((modal: Exclude<HubModalType, null>) => {
    audio.uiClick();
    setMapOpen(false);
    setHubModal(modal);
    engineRef.current?.pushPause('modal');
  }, []);

  const handleCloseHubModal = useCallback(() => {
    setHubModal(null);
    engineRef.current?.popPause('modal');
  }, []);

  const handleToggleMap = useCallback(() => {
    if (screen !== 'PLAYING') return;
    audio.uiClick();
    setMapOpen((prev) => {
      const next = !prev;
      if (next) engineRef.current?.pushPause('map');
      else engineRef.current?.popPause('map');
      return next;
    });
  }, [screen]);

  const handleToggleSfx = useCallback(() => {
    setSfxMuted(audio.toggleSfxMute());
  }, []);

  const handleToggleMusic = useCallback(() => {
    setMusicMuted(audio.toggleMusicMute());
  }, []);

  const handleToggleAutoAim = useCallback(() => {
    engineRef.current?.toggleAutoAim();
  }, []);

  const hideCursor =
    (screen === 'PLAYING' || screen === 'HUB') && !hubModal && !mapOpen && !storyState.activeScript && !perkOffer && !activeEvent;

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0f1015] select-none">
      {/* Isolated Canvas Container */}
      <div className={`w-full h-full ${hideCursor ? 'cursor-none' : 'cursor-default'}`}>
        <canvas ref={canvasRef} className="block w-full h-full" />
      </div>

      {/* Title Screen */}
      {screen === 'TITLE_MENU' && (
        <TitleScreen
          meta={meta}
          onSelectHero={handleSelectHero}
          onStartRun={() => handleStartRun(0, 0)}
          onEnterHub={handleEnterHub}
        />
      )}

      {/* Active HUD */}
      {hud && screen !== 'TITLE_MENU' && (
        <GameHud
          hud={hud}
          sfxMuted={sfxMuted}
          musicMuted={musicMuted}
          onToggleSfx={handleToggleSfx}
          onToggleMusic={handleToggleMusic}
          onToggleAutoAim={handleToggleAutoAim}
          onToggleMap={handleToggleMap}
          onPause={handlePause}
          onSwapWeapon={(idx) => engineRef.current?.swapWeapon(idx)}
          onOpenModal={handleOpenHubModal}
          onEnterDungeon={handleHubEnterCrypt}
          onInteract={() => engineRef.current?.triggerInteract()}
          onTriggerSkill={() => engineRef.current?.triggerSkill()}
        />
      )}

      {/* Full-Screen Interactive Floor Map */}
      {mapOpen && hud && screen === 'PLAYING' && (
        <FloorMapModal hud={hud} onClose={handleToggleMap} />
      )}

      {/* M2: perk 3-choice (floor/boss transitions; must pick one) */}
      {perkOffer && screen === 'PLAYING' && <PerkChoiceModal offer={perkOffer} onPick={handlePerkPick} />}

      {/* Sanctuary Hub Modals (Upgrades / Armory / Chronicle / Crypt Gate) */}
      <HubModals
        activeModal={hubModal}
        meta={meta}
        onClose={handleCloseHubModal}
        onUpdateMeta={handleMetaUpdate}
        onStartBiomeRun={handleStartRun}
      />

      {/* Pause Modal */}
      {screen === 'PAUSED' && !hubModal && !mapOpen && (
        <PauseModal
          mode={lastActiveScreenRef.current}
          autoAim={meta.autoAim}
          musicMuted={musicMuted}
          sfxMuted={sfxMuted}
          onToggleAutoAim={handleToggleAutoAim}
          onToggleMusic={handleToggleMusic}
          onToggleSfx={handleToggleSfx}
          onResume={handleResume}
          onOpenCodex={() => handleOpenHubModal('chronicle')}
          onRestart={() => handleStartRun(0, 0)}
          onReturnHub={handleEnterHub}
          onReturnTitle={handleReturnTitle}
        />
      )}

      {/* Victory / Game Over Run Summary Modal */}
      {(screen === 'VICTORY' || screen === 'GAME_OVER') && runSummary && (
        <RunSummaryModal
          summary={runSummary}
          onPlayAgain={() => handleStartRun(0, 0)}
          onReturnHub={handleEnterHub}
        />
      )}

      {/* M2 event-room overlay */}
      {activeEvent && !storyState.activeScript && (
        <EventOverlay
          event={activeEvent}
          lang={lang}
          onChoose={(choice: StoryEventChoice) => {
            engineRef.current?.applyEventEffect(choice.effect);
            if (choice.effect === 'clue') {
              handleMetaUpdate({
                ...metaRef.current,
                storyFlags: {
                  ...metaRef.current.storyFlags,
                  clues: metaRef.current.storyFlags.clues.includes(activeEvent.id)
                    ? metaRef.current.storyFlags.clues
                    : [...metaRef.current.storyFlags.clues, activeEvent.id],
                },
              });
            }
          }}
          onClose={() => {
            handleMetaUpdate({
              ...metaRef.current,
              seenScripts: metaRef.current.seenScripts.includes(activeEvent.id)
                ? metaRef.current.seenScripts
                : [...metaRef.current.seenScripts, activeEvent.id],
            });
            engineRef.current?.popPause('event');
            setActiveEvent(null);
          }}
        />
      )}

      {/* Story cutscene overlay (M1) — topmost layer */}
      {storyState.activeScript && (
        <StoryOverlay
          state={storyState}
          lang={lang}
          heroId={meta.selectedHero}
          onAdvance={() => storyManagerRef.current?.advance()}
          onSkip={() => storyManagerRef.current?.skip()}
          onChoose={(c) => storyManagerRef.current?.choose(c)}
          onMoveChoice={(d) => storyManagerRef.current?.moveChoice(d)}
        />
      )}
    </main>
  );
}
