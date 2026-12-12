import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { HubModals } from './components/HubModals';
import { PauseModal, RunSummaryModal } from './components/Overlays';
import { TitleScreen } from './components/TitleScreen';
import { audio } from './game/audio';
import { loadMetaProgress, saveMetaProgress } from './game/data';
import { GameEngine } from './game/engine';
import { GameScreen, HudSnapshot, MetaProgress, RunSummary } from './game/types';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [meta, setMeta] = useState<MetaProgress>(() => loadMetaProgress());
  const [screen, setScreen] = useState<GameScreen>('TITLE_MENU');
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [hubModal, setHubModal] = useState<'upgrades' | 'armory' | null>(null);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [muted, setMuted] = useState<boolean>(() => audio.isMuted());

  const screenRef = useRef<GameScreen>(screen);
  screenRef.current = screen;

  const hubModalRef = useRef<'upgrades' | 'armory' | null>(hubModal);
  hubModalRef.current = hubModal;

  const handleMetaUpdate = useCallback((next: MetaProgress) => {
    setMeta(next);
    saveMetaProgress(next);
    engineRef.current?.updateMeta(next);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new GameEngine(canvas, loadMetaProgress(), {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onOpenModal: (modal) => {
        setHubModal(modal);
        engine.setPaused(true);
      },
      onRunEnd: (summary) => {
        setRunSummary(summary);
        setScreen(summary.victory ? 'VICTORY' : 'GAME_OVER');
      },
      onTogglePause: () => {
        if (hubModalRef.current) {
          setHubModal(null);
          engine.setPaused(false);
          return;
        }
        const cur = screenRef.current;
        if (cur === 'PLAYING' || cur === 'HUB') {
          engine.setPaused(true);
          setScreen('PAUSED');
        } else if (cur === 'PAUSED') {
          engine.setPaused(false);
          setScreen(hudModeFallback(engine));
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

  // Track last active playable screen so Resume restores HUB vs PLAYING accurately
  const lastActiveScreenRef = useRef<'HUB' | 'PLAYING'>('PLAYING');

  const hudModeFallback = (_engine: GameEngine): 'HUB' | 'PLAYING' => {
    return lastActiveScreenRef.current;
  };

  const handleStartRun = useCallback(() => {
    setHubModal(null);
    setRunSummary(null);
    lastActiveScreenRef.current = 'PLAYING';
    setScreen('PLAYING');
    engineRef.current?.startNewRun();
  }, []);

  const handleEnterHub = useCallback(() => {
    setHubModal(null);
    setRunSummary(null);
    lastActiveScreenRef.current = 'HUB';
    setScreen('HUB');
    engineRef.current?.enterHub();
  }, []);

  const handleReturnTitle = useCallback(() => {
    setHubModal(null);
    setRunSummary(null);
    setScreen('TITLE_MENU');
    engineRef.current?.enterTitleMenu();
  }, []);

  const handlePause = useCallback(() => {
    if (screen === 'PLAYING' || screen === 'HUB') {
      lastActiveScreenRef.current = screen;
      engineRef.current?.setPaused(true);
      setScreen('PAUSED');
    }
  }, [screen]);

  const handleResume = useCallback(() => {
    engineRef.current?.setPaused(false);
    setScreen(lastActiveScreenRef.current);
  }, []);

  const handleOpenHubModal = useCallback((modal: 'upgrades' | 'armory') => {
    setHubModal(modal);
    engineRef.current?.setPaused(true);
  }, []);

  const handleCloseHubModal = useCallback(() => {
    setHubModal(null);
    engineRef.current?.setPaused(false);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted(audio.toggleMute());
  }, []);

  const hideCursor = (screen === 'PLAYING' || screen === 'HUB') && !hubModal;

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#111217] select-none">
      {/* Isolated Canvas Container */}
      <div className={`w-full h-full ${hideCursor ? 'cursor-none' : 'cursor-default'}`}>
        <canvas ref={canvasRef} className="block w-full h-full pixelated" />
      </div>

      {/* Title Screen */}
      {screen === 'TITLE_MENU' && (
        <TitleScreen meta={meta} onStartRun={handleStartRun} onEnterHub={handleEnterHub} />
      )}

      {/* Active HUD */}
      {hud && screen !== 'TITLE_MENU' && (
        <GameHud
          hud={hud}
          muted={muted}
          onToggleMute={handleToggleMute}
          onPause={handlePause}
          onSwapWeapon={(idx) => engineRef.current?.swapWeapon(idx)}
          onOpenModal={handleOpenHubModal}
          onEnterDungeon={handleStartRun}
          onInteract={() => engineRef.current?.triggerInteract()}
        />
      )}

      {/* Sanctuary Hub Modals (Upgrades / Armory) */}
      <HubModals
        activeModal={hubModal}
        meta={meta}
        onClose={handleCloseHubModal}
        onUpdateMeta={handleMetaUpdate}
      />

      {/* Pause Modal */}
      {screen === 'PAUSED' && !hubModal && (
        <PauseModal
          mode={lastActiveScreenRef.current}
          onResume={handleResume}
          onRestart={handleStartRun}
          onReturnHub={handleEnterHub}
          onReturnTitle={handleReturnTitle}
        />
      )}

      {/* Victory / Game Over Run Summary Modal */}
      {(screen === 'VICTORY' || screen === 'GAME_OVER') && runSummary && (
        <RunSummaryModal
          summary={runSummary}
          onPlayAgain={handleStartRun}
          onReturnHub={handleEnterHub}
        />
      )}
    </main>
  );
}
