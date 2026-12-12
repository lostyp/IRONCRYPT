import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { HubModals } from './components/HubModals';
import { FloorMapModal, PauseModal, RunSummaryModal } from './components/Overlays';
import { TitleScreen } from './components/TitleScreen';
import { audio } from './game/audio';
import { loadMetaProgress, saveMetaProgress } from './game/data';
import { GameEngine } from './game/engine';
import { subscribeLanguage } from './game/i18n';
import { onAssetsLoaded, preloadGameAssets } from './game/sprites';
import { GameScreen, HeroId, HubModalType, HudSnapshot, MetaProgress, RunSummary } from './game/types';

export default function App() {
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

  const screenRef = useRef<GameScreen>(screen);
  screenRef.current = screen;

  const hubModalRef = useRef<HubModalType>(hubModal);
  hubModalRef.current = hubModal;

  const mapOpenRef = useRef<boolean>(mapOpen);
  mapOpenRef.current = mapOpen;

  const lastActiveScreenRef = useRef<'HUB' | 'PLAYING'>('PLAYING');

  const handleMetaUpdate = useCallback((next: MetaProgress) => {
    setMeta(next);
    saveMetaProgress(next);
    engineRef.current?.updateMeta(next);
  }, []);

  const handleSelectHero = useCallback(
    (heroId: HeroId) => {
      setMeta((prev) => {
        const next: MetaProgress = { ...prev, selectedHero: heroId };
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
        engine.setPaused(true);
      },
      onRunEnd: (summary) => {
        setMapOpen(false);
        setHubModal(null);
        setRunSummary(summary);
        setScreen(summary.victory ? 'VICTORY' : 'GAME_OVER');
      },
      onToggleMap: () => {
        if (screenRef.current !== 'PLAYING' || hubModalRef.current) return;
        const nextOpen = !mapOpenRef.current;
        setMapOpen(nextOpen);
        engine.setPaused(nextOpen);
        audio.uiClick();
      },
      onTogglePause: () => {
        if (mapOpenRef.current) {
          setMapOpen(false);
          engine.setPaused(false);
          return;
        }
        if (hubModalRef.current) {
          setHubModal(null);
          engine.setPaused(false);
          return;
        }
        const cur = screenRef.current;
        if (cur === 'PLAYING' || cur === 'HUB') {
          lastActiveScreenRef.current = cur;
          engine.setPaused(true);
          setScreen('PAUSED');
        } else if (cur === 'PAUSED') {
          engine.setPaused(false);
          setScreen(lastActiveScreenRef.current);
        }
      },
      onMetaUpdate: (nextMeta) => {
        setMeta(nextMeta);
        saveMetaProgress(nextMeta);
      },
    });

    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleStartRun = useCallback((startFloorIndex: number = 0, startingCoins: number = 0) => {
    setHubModal(null);
    setMapOpen(false);
    setRunSummary(null);
    lastActiveScreenRef.current = 'PLAYING';
    setScreen('PLAYING');
    engineRef.current?.startNewRun(startFloorIndex, startingCoins);
  }, []);

  const handleHubEnterCrypt = useCallback(() => {
    if (meta.unlockedBiomes.length > 1) {
      setHubModal('crypt_gate');
      engineRef.current?.setPaused(true);
    } else {
      handleStartRun(0, 0);
    }
  }, [meta.unlockedBiomes.length, handleStartRun]);

  const handleEnterHub = useCallback(() => {
    setHubModal(null);
    setMapOpen(false);
    setRunSummary(null);
    lastActiveScreenRef.current = 'HUB';
    setScreen('HUB');
    engineRef.current?.enterHub();
  }, []);

  const handleReturnTitle = useCallback(() => {
    setHubModal(null);
    setMapOpen(false);
    setRunSummary(null);
    setScreen('TITLE_MENU');
    engineRef.current?.enterTitleMenu();
  }, []);

  const handlePause = useCallback(() => {
    if (screen === 'PLAYING' || screen === 'HUB') {
      setMapOpen(false);
      lastActiveScreenRef.current = screen;
      engineRef.current?.setPaused(true);
      setScreen('PAUSED');
    }
  }, [screen]);

  const handleResume = useCallback(() => {
    engineRef.current?.setPaused(false);
    setScreen(lastActiveScreenRef.current);
  }, []);

  const handleOpenHubModal = useCallback((modal: Exclude<HubModalType, null>) => {
    audio.uiClick();
    setMapOpen(false);
    setHubModal(modal);
    engineRef.current?.setPaused(true);
  }, []);

  const handleCloseHubModal = useCallback(() => {
    setHubModal(null);
    engineRef.current?.setPaused(false);
  }, []);

  const handleToggleMap = useCallback(() => {
    if (screen !== 'PLAYING') return;
    audio.uiClick();
    setMapOpen((prev) => {
      const next = !prev;
      engineRef.current?.setPaused(next);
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

  const hideCursor = (screen === 'PLAYING' || screen === 'HUB') && !hubModal && !mapOpen;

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
    </main>
  );
}
