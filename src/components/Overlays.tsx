import React, { useEffect, useRef } from 'react';
import { audio } from '../game/audio';
import { LANGUAGES, useI18n } from '../game/i18n';
import { GameSettings, HudSnapshot, MetaProgress, RunSummary } from '../game/types';
import { MAP_ROOM_MARKS, MinimapGrid } from './GameHud';
import { vol1Pick, type Vol1ActBriefingData } from '../game/campaign/vol1QuestBoard';
import { SaveTransferSection } from './SaveTransferSection';
import { useInputMode } from './useInputMode';
import { VolumeSlider } from './VolumeSlider';
import { activateFocusedIn, moveNavFocus, useGamepadNav } from './useGamepadNav';
import { shouldSwallowSummaryKey } from './summaryGuard';

interface PauseModalProps {
  mode: 'HUB' | 'PLAYING';
  autoAim: boolean;
  musicMuted: boolean;
  sfxMuted: boolean;
  /** M5-A: current meta — save export snapshot. */
  meta: MetaProgress;
  /** M5-B: clamped user settings (volumes / screen shake). */
  settings: GameSettings;
  /** M5-B: live fullscreen state (button label follows). */
  isFullscreen: boolean;
  onToggleAutoAim: () => void;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
  /** M5-B: volume slider commit (already clamped 0–100). */
  onSetVolume: (kind: 'bgmVolume' | 'sfxVolume', value: number) => void;
  /** M5-B: accessibility / motion-sickness screen shake toggle. */
  onToggleScreenShake: () => void;
  /** M5-B: F11-equivalent fullscreen toggle. */
  onToggleFullscreen: () => void;
  /** M5-A: imported save applied through the App commit path (即时生效). */
  onImportSave: (next: MetaProgress) => void;
  onResume: () => void;
  onRestart: () => void;
  onReturnHub: () => void;
  onReturnTitle: () => void;
  onOpenCodex: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  mode,
  autoAim,
  musicMuted,
  sfxMuted,
  meta,
  settings,
  isFullscreen,
  onToggleAutoAim,
  onToggleMusic,
  onToggleSfx,
  onSetVolume,
  onToggleScreenShake,
  onToggleFullscreen,
  onImportSave,
  onResume,
  onRestart,
  onOpenCodex,
  onReturnHub,
  onReturnTitle,
}) => {
  const { lang, setLang, t } = useI18n();
  const inputMode = useInputMode(); // M5-A: controls line follows last-used device
  const panelRef = useRef<HTMLDivElement>(null);

  /* M5-B: pad left/right (and keyboard arrows) nudge the focused volume
     slider ±10 instead of walking focus when a slider owns the focus. */
  const adjustFocusedSlider = (dir: -1 | 1): boolean => {
    const el = document.activeElement as HTMLElement | null;
    const key = el?.getAttribute?.('data-slider-key');
    if (key === 'bgm') {
      audio.uiClick();
      onSetVolume('bgmVolume', Math.max(0, Math.min(100, settings.bgmVolume + dir * 10)));
      return true;
    }
    if (key === 'sfx') {
      audio.uiClick();
      onSetVolume('sfxVolume', Math.max(0, Math.min(100, settings.sfxVolume + dir * 10)));
      return true;
    }
    return false;
  };

  /* --------------- V1-E: gamepad + keyboard navigation (pad-only loop) ---
     d-pad/stick/arrows walk the buttons, A/Enter activates, B/Start resumes.
     Escape stays with the engine (it already toggles pause). */
  useGamepadNav({
    onA: () => activateFocusedIn(panelRef.current),
    onB: () => {
      audio.uiClick();
      onResume();
    },
    onStart: () => {
      audio.uiClick();
      onResume();
    },
    onUp: () => moveNavFocus(panelRef.current, -1),
    onDown: () => moveNavFocus(panelRef.current, 1),
    onLeft: () => {
      if (!adjustFocusedSlider(-1)) moveNavFocus(panelRef.current, -1);
    },
    onRight: () => {
      if (!adjustFocusedSlider(1)) moveNavFocus(panelRef.current, 1);
    },
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      e.stopPropagation();
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)
      ) {
        e.preventDefault();
        const dir = ['ArrowUp', 'KeyW', 'ArrowLeft', 'KeyA'].includes(e.code) ? -1 : 1;
        // M5-B: a focused volume slider consumes left/right as ±10 nudges.
        if (dir === 1 && adjustFocusedSlider(1)) return;
        if (dir === -1 && adjustFocusedSlider(-1)) return;
        moveNavFocus(panelRef.current, dir);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
      <div ref={panelRef} className="pixel-frame w-full max-w-sm p-6 flex flex-col items-center gap-4">
        <h2 className="font-pixel-display text-lg text-[#fde047] tracking-wider">{t('pause.title')}</h2>

        {/* Codex / Archive */}
        <button
          onClick={onOpenCodex}
          className="pixel-btn w-full py-2 text-[10px] font-pixel-display cursor-pointer bg-[#2c2418] text-[#e2c9a0]"
        >
          Codex · 档案
        </button>

        {/* Quick Settings Row */}
        <div className="w-full grid grid-cols-3 gap-2">
          <button
            onClick={onToggleAutoAim}
            className={`pixel-btn py-2 text-[9px] font-pixel-display cursor-pointer ${
              autoAim ? 'bg-[#0369a1] text-white' : 'bg-[#252834] text-[#94a3b8]'
            }`}
          >
            {autoAim ? t('pause.autoAim') : t('pause.manual')}
          </button>
          <button
            onClick={onToggleMusic}
            className={`pixel-btn py-2 text-[9px] font-pixel-display cursor-pointer ${
              !musicMuted ? 'bg-[#3c342c] text-[#fde047]' : 'bg-[#252834] text-[#94a3b8]'
            }`}
          >
            {musicMuted ? t('pause.bgmOff') : t('pause.bgmOn')}
          </button>
          <button
            onClick={onToggleSfx}
            className={`pixel-btn py-2 text-[9px] font-pixel-display cursor-pointer ${
              !sfxMuted ? 'bg-[#3c342c] text-[#f8fafc]' : 'bg-[#252834] text-[#94a3b8]'
            }`}
          >
            {sfxMuted ? t('pause.sfxOff') : t('pause.sfxOn')}
          </button>
        </div>

        {/* M5-B: Settings — volume sliders + screen shake + fullscreen */}
        <div className="w-full flex flex-col gap-1.5">
          <span className="text-[9px] font-pixel-display text-[#fde047] text-center tracking-wider">
            {t('settings.title')}
          </span>
          <VolumeSlider
            sliderKey="bgm"
            label={t('settings.bgmVolume')}
            value={settings.bgmVolume}
            accent="#fde047"
            onChange={(v) => onSetVolume('bgmVolume', v)}
          />
          <VolumeSlider
            sliderKey="sfx"
            label={t('settings.sfxVolume')}
            value={settings.sfxVolume}
            accent="#38bdf8"
            onChange={(v) => onSetVolume('sfxVolume', v)}
          />
          <div className="w-full grid grid-cols-2 gap-2">
            <button
              onClick={onToggleScreenShake}
              aria-pressed={settings.screenShake}
              title={t('settings.shakeOff')}
              className={`pixel-btn py-2 text-[9px] font-pixel-display cursor-pointer ${
                settings.screenShake ? 'bg-[#3c342c] text-[#fde047]' : 'bg-[#0369a1] text-white'
              }`}
            >
              {settings.screenShake ? t('settings.shake') : t('settings.shakeOff')}
            </button>
            <button
              onClick={onToggleFullscreen}
              className="pixel-btn py-2 text-[9px] font-pixel-display cursor-pointer bg-[#2b303c] hover:bg-[#3a4152] text-[#f8fafc]"
            >
              {isFullscreen ? t('settings.window') : t('settings.fullscreen')}
            </button>
          </div>
        </div>

        {/* Language Selector Row */}
        <div className="w-full flex flex-col gap-1.5">
          <span className="text-[9px] font-pixel-display text-[#cbd5e1] text-center tracking-wider">
            {t('pause.language')}
          </span>
          <div className="grid grid-cols-5 gap-1">
            {LANGUAGES.map((opt) => {
              const active = opt.code === lang;
              return (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => {
                    audio.uiClick();
                    setLang(opt.code);
                  }}
                  aria-pressed={active}
                  title={opt.label}
                  className={`pixel-btn py-1.5 text-[9px] font-pixel-ui cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#d97706] text-[#14110f] font-bold'
                      : 'bg-[#1f222e] hover:bg-[#2d3244] text-[#cbd5e1]'
                  }`}
                >
                  {opt.short}
                </button>
              );
            })}
          </div>
        </div>

        {/* M5-A: 存档导出 / 导入（备份 + QA） */}
        <SaveTransferSection meta={meta} onImportSave={onImportSave} />

        <div className="w-full flex flex-col gap-2.5">
          <button
            onClick={onResume}
            className="pixel-btn w-full bg-[#d97706] hover:bg-[#f59e0b] text-[#14110f] font-pixel-display text-xs py-3 cursor-pointer"
          >
            {t('pause.resume')}
          </button>

          {mode === 'PLAYING' && (
            <>
              <button
                onClick={onRestart}
                className="pixel-btn w-full bg-[#2b303c] hover:bg-[#3a4152] text-[#f8fafc] font-pixel-display text-xs py-3 cursor-pointer"
              >
                {t('pause.restart')}
              </button>
              <button
                onClick={onReturnHub}
                className="pixel-btn w-full bg-[#2b303c] hover:bg-[#3a4152] text-[#7dd3fc] font-pixel-display text-xs py-3 cursor-pointer"
              >
                {t('pause.sanctuaryHub')}
              </button>
            </>
          )}

          <button
            onClick={onReturnTitle}
            className="pixel-btn w-full bg-[#1f212a] hover:bg-[#2d303d] text-[#94a3b8] font-pixel-display text-xs py-3 cursor-pointer"
          >
            {t('pause.titleScreen')}
          </button>
        </div>

        <p className="text-[11px] text-[#94a3b8] text-center">
          {inputMode === 'gamepad' ? t('pause.controlsPad') : t('pause.controls')}
        </p>
      </div>
    </div>
  );
};

interface FloorMapModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  /** V1-Mystery-Board: 本幕简报条（仅卷一 Act 01–10；null/缺省不渲染）。 */
  actBriefing?: Vol1ActBriefingData | null;
}

export const FloorMapModal: React.FC<FloorMapModalProps> = ({ hud, onClose, actBriefing }) => {
  const { t, tf, lang } = useI18n();

  // V1-E: pad loop — B closes (map stays mouse/Esc/M like before).
  useGamepadNav({ onB: onClose });

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/80 p-4">
      <div className="pixel-frame w-full max-w-lg p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between border-b-2 border-[#14110f] pb-3">
          <div>
            <h2 className="font-pixel-display text-sm text-[#fde047]">
              {tf('map.header', { floor: hud.floorLabel, biome: hud.biomeName.toUpperCase() })}
            </h2>
            <p className="text-xs text-[#94a3b8] mt-1 tabular-nums">
              {tf('map.stats', { cleared: hud.clearedRooms, total: hud.totalRooms, kills: hud.kills })}
            </p>
          </div>
          <button
            onClick={onClose}
            className="pixel-btn bg-[#475569] hover:bg-[#64748b] text-white font-pixel-display text-[10px] px-3 py-2 cursor-pointer"
          >
            {t('modal.closeMap')}
          </button>
        </div>

        {/* V1-Mystery-Board: 本幕简报条（幕号 + 地牢名 + 段 + 本幕图鉴 + Boss；仅卷一） */}
        {actBriefing && (
          <div
            data-testid="map-act-briefing"
            className="bg-[#121319]/90 border-2 border-[#2c3040] px-3 py-2"
          >
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="font-pixel-display text-[10px] text-[#fde047] shrink-0">{t('map.actBriefing')}</span>
              <span className="font-pixel-display text-[10px] text-[#e2c9a0] tabular-nums shrink-0">
                {String(actBriefing.act).padStart(2, '0')} · {vol1Pick(actBriefing.dungeonTitle, lang)} · {actBriefing.segment}/{actBriefing.segmentTotal}
              </span>
              <span className="font-pixel-display text-[10px] text-[#38bdf8] tabular-nums shrink-0">
                {t('map.actBestiary')} {actBriefing.bestiary.discovered}/{actBriefing.bestiary.total}
              </span>
              <span className="font-pixel-display text-[10px] text-[#fda4af] truncate min-w-0">
                {vol1Pick(actBriefing.bossName, lang)}
              </span>
            </div>
            <div className="font-pixel-ui text-[9px] text-[#64748b] leading-snug mt-0.5">
              {vol1Pick(actBriefing.bossTip, lang)}
            </div>
          </div>
        )}

        {/* Enlarged Interactive Blueprint */}
        <div className="bg-[#121319] border-2 border-[#2a2d3a] py-8 px-4 flex items-center justify-center min-h-[220px]">
          <MinimapGrid rooms={hud.minimap} scale={2.1} />
        </div>

        {/* Non-Hue-Only Room Legend */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-[10px] font-pixel-ui text-[#cbd5e1]">
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 bg-white text-[#0f1117] font-pixel-display text-[8px] flex items-center justify-center border border-[#0f1117]">
              P
            </span>
            <span>{t('map.legend.current')}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 bg-[#4ade80] text-[#0f1117] font-pixel-display text-[8px] flex items-center justify-center border border-[#0f1117]">
              S
            </span>
            <span>{t('map.legend.start')}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 bg-[#9a6b1f] text-[#0f1117] font-pixel-display text-[8px] flex items-center justify-center border border-[#0f1117]">
              T
            </span>
            <span>{t('map.legend.treasure')}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 bg-[#6d28d9] text-[#0f1117] font-pixel-display text-[8px] flex items-center justify-center border border-[#0f1117]">
              $
            </span>
            <span>{t('map.legend.merchant')}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 bg-[#0369a1] text-[#0f1117] font-pixel-display text-[8px] flex items-center justify-center border border-[#0f1117]">
              E
            </span>
            <span>{t('map.legend.portal')}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 bg-[#ef4444] text-[#0f1117] font-pixel-display text-[8px] flex items-center justify-center border border-[#0f1117]">
              B
            </span>
            <span>{t('map.legend.boss')}</span>
          </div>
          {/* V1-Exploration-Loop: 事件房 / 圣像房 / 熔炉房 / 精英房（与 MinimapGrid 同源色标） */}
          <div className="flex items-center gap-2">
            <span
              className="w-4 h-4 text-[#0f1117] font-pixel-display text-[8px] flex items-center justify-center border border-[#0f1117]"
              style={{ background: MAP_ROOM_MARKS.event.fill }}
            >
              {MAP_ROOM_MARKS.event.glyph}
            </span>
            <span>{t('map.legend.event')}</span>
          </div>
          <div className="flex items-center gap-2">
            <span
              className="w-4 h-4 text-[#0f1117] font-pixel-display text-[8px] flex items-center justify-center border border-[#0f1117]"
              style={{ background: MAP_ROOM_MARKS.shrine.fill }}
            >
              {MAP_ROOM_MARKS.shrine.glyph}
            </span>
            <span>{t('map.legend.shrine')}</span>
          </div>
          <div className="flex items-center gap-2">
            <span
              className="w-4 h-4 text-[#0f1117] font-pixel-display text-[8px] flex items-center justify-center border border-[#0f1117]"
              style={{ background: MAP_ROOM_MARKS.forge.fill }}
            >
              {MAP_ROOM_MARKS.forge.glyph}
            </span>
            <span>{t('map.legend.forge')}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 bg-[#475569] text-[#fde047] font-pixel-display text-[8px] flex items-center justify-center border border-[#0f1117]">
              {MAP_ROOM_MARKS.elite.glyph}
            </span>
            <span>{t('map.legend.elite')}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

interface RunSummaryModalProps {
  summary: RunSummary;
  onPlayAgain: () => void;
  onReturnHub: () => void;
}

export const RunSummaryModal: React.FC<RunSummaryModalProps> = ({
  summary,
  onPlayAgain,
  onReturnHub,
}) => {
  const { t, tf } = useI18n();
  const panelRef = useRef<HTMLDivElement>(null);

  /* V1-E: victory/defeat screen is pad-reachable — d-pad walks the two
     actions, A confirms, B returns to the sanctuary hub, Start replays. */
  useGamepadNav({
    onA: () => {
      const active = document.activeElement;
      const isButton = active instanceof HTMLElement && active.matches('button:not([disabled])');
      if (isButton && panelRef.current?.contains(active)) {
        (active as HTMLElement).click();
      } else {
        moveNavFocus(panelRef.current, 1);
      }
    },
    onB: () => {
      audio.uiClick();
      onReturnHub();
    },
    onStart: () => {
      audio.uiClick();
      onPlayAgain();
    },
    onUp: () => moveNavFocus(panelRef.current, -1),
    onDown: () => moveNavFocus(panelRef.current, 1),
    onLeft: () => moveNavFocus(panelRef.current, -1),
    onRight: () => moveNavFocus(panelRef.current, 1),
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      e.stopPropagation();
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)
      ) {
        e.preventDefault();
        const up = e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'ArrowLeft' || e.code === 'KeyA';
        moveNavFocus(panelRef.current, up ? -1 : 1);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  /* V1-Combat-Juice 防误触：死亡瞬间玩家往往仍按着 Space（冲刺）或在狂按
     Enter —— 聚焦按钮会把它们当点击，直接误触「返回圣殿大厅/再来一局」。
     挂载即抹掉残留按钮焦点，并在 350ms 宽限窗内（capture 阶段）吞掉
     Space/Enter/NumpadEnter 的 keydown+keyup；窗后的主动按键不受影响。 */
  useEffect(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    const openedAt = Date.now();
    const swallow = (e: KeyboardEvent) => {
      if (shouldSwallowSummaryKey(e.code, Date.now() - openedAt)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('keydown', swallow, true);
    window.addEventListener('keyup', swallow, true);
    return () => {
      window.removeEventListener('keydown', swallow, true);
      window.removeEventListener('keyup', swallow, true);
    };
  }, []);

  const mins = Math.floor(summary.timeSeconds / 60);
  const secs = summary.timeSeconds % 60;
  const timeStr = `${mins}:${secs.toString().padStart(2, '0')}`;
  const totalGems = summary.gemsEarned + summary.bonusGems;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/80 p-4">
      <div ref={panelRef} className="pixel-frame w-full max-w-md p-6 flex flex-col gap-5">
        <div className="text-center border-b-2 border-[#14110f] pb-4">
          <h2
            className={`font-pixel-display text-xl tracking-wider ${
              summary.victory ? 'text-[#fde047]' : 'text-[#ef4444]'
            }`}
          >
            {summary.victory ? t('summary.victory') : t('summary.defeat')}
          </h2>
          <p className="text-xs text-[#cbd5e1] mt-2">
            {summary.victory
              ? t('summary.victoryDesc')
              : tf('summary.defeatDesc', { floor: summary.floorLabel })}
          </p>
        </div>

        <div className="bg-[#181920] border-2 border-[#101116] p-4 flex flex-col gap-2.5 text-xs tabular-nums">
          <div className="flex justify-between">
            <span className="text-[#94a3b8]">{t('summary.floorReached')}</span>
            <span className="font-pixel-display text-[#f8fafc]">{summary.floorLabel}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#94a3b8]">{t('summary.enemiesDefeated')}</span>
            <span className="font-pixel-display text-[#f8fafc]">{summary.kills}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#94a3b8]">{t('summary.bossesSlain')}</span>
            <span className="font-pixel-display text-[#fb923c]">{summary.bossesSlain}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#94a3b8]">{t('summary.runDuration')}</span>
            <span className="font-pixel-display text-[#f8fafc]">{timeStr}</span>
          </div>
          <div className="border-t border-[#2c2f3d] my-1" />
          <div className="flex justify-between">
            <span className="text-[#7dd3fc]">{t('summary.gemsCollected')}</span>
            <span className="font-pixel-display text-[#38bdf8]">+{summary.gemsEarned}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#7dd3fc]">{t('summary.completionBonus')}</span>
            <span className="font-pixel-display text-[#38bdf8]">+{summary.bonusGems}</span>
          </div>
          <div className="flex justify-between pt-1">
            <span className="text-[#f8fafc] font-bold">{t('summary.totalGemsKept')}</span>
            <span className="font-pixel-display text-sm text-[#fde047]">+{totalGems}</span>
          </div>
        </div>

        {(summary.newlyUnlockedWeapons.length > 0 || summary.newlyUnlockedBiomes.length > 0) && (
          <div className="bg-[#1e2620] border-2 border-[#14532d] px-3.5 py-2.5 text-center flex flex-col gap-1">
            <div className="font-pixel-display text-[10px] text-[#4ade80]">
              {t('summary.permanentUnlocks')}
            </div>
            {summary.newlyUnlockedWeapons.length > 0 && (
              <div className="text-xs text-[#f8fafc]">
                {tf('summary.weapons', { list: summary.newlyUnlockedWeapons.join(' · ') })}
              </div>
            )}
            {summary.newlyUnlockedBiomes.length > 0 && (
              <div className="text-xs text-[#7dd3fc]">
                {tf('summary.shortcuts', { list: summary.newlyUnlockedBiomes.join(' · ') })}
              </div>
            )}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={onPlayAgain}
            className="pixel-btn flex-1 bg-[#d97706] hover:bg-[#f59e0b] text-[#14110f] font-pixel-display text-xs py-3 whitespace-nowrap cursor-pointer"
          >
            {t('summary.playAgain')}
          </button>
          <button
            onClick={onReturnHub}
            className="pixel-btn flex-1 bg-[#0284c7] hover:bg-[#0ea5e9] text-white font-pixel-display text-xs py-3 whitespace-nowrap cursor-pointer"
          >
            {t('summary.sanctuaryUpgrades')}
          </button>
        </div>
      </div>
    </div>
  );
};
