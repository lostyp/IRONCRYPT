import React, { useEffect } from 'react';
import { audio } from '../game/audio';
import { getHeroDef, HEROES, WEAPONS } from '../game/data';
import { LANGUAGES, useI18n } from '../game/i18n';
import { getHeroPortraitDataUrl } from '../game/sprites';
import { GameSettings, HeroId, MetaProgress } from '../game/types';
import { CampaignSelectModal } from './CampaignSelectModal';
import { SaveTransferSection } from './SaveTransferSection';
import { VolumeSlider } from './VolumeSlider';
import { useInputMode } from './useInputMode';
import type { CampaignState } from '../game/campaign/actMachine';
import { useGamepadNav } from './useGamepadNav';

interface TitleScreenProps {
  meta: MetaProgress;
  /** E2-b campaign select (30 acts + heritage relic loadout). */
  campaign: CampaignState;
  actBestSeconds?: Record<number, number>;
  availableRelicIds: string[];
  campaignSelectOpen: boolean;
  onToggleCampaignSelect(): void;
  onSelectCampaignAct(act: number): void;
  onUpdateHeritage(relicIds: string[]): void;
  onSelectHero: (heroId: HeroId) => void;
  /** M5-A: imported save applied through the App commit path (即时生效). */
  onImportSave: (next: MetaProgress) => void;
  /** M5-B: clamped user settings (volumes / screen shake). */
  settings: GameSettings;
  /** M5-B: live fullscreen state (button label follows). */
  isFullscreen: boolean;
  /** M5-B: volume slider commit (already clamped 0–100). */
  onSetVolume: (kind: 'bgmVolume' | 'sfxVolume', value: number) => void;
  /** M5-B: accessibility / motion-sickness screen shake toggle. */
  onToggleScreenShake: () => void;
  /** M5-B: F11-equivalent fullscreen toggle. */
  onToggleFullscreen: () => void;
  onStartRun: () => void;
  onEnterHub: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  meta,
  campaign,
  actBestSeconds,
  availableRelicIds,
  campaignSelectOpen,
  onToggleCampaignSelect,
  onSelectCampaignAct,
  onUpdateHeritage,
  onSelectHero,
  onImportSave,
  settings,
  isFullscreen,
  onSetVolume,
  onToggleScreenShake,
  onToggleFullscreen,
  onStartRun,
  onEnterHub,
}) => {
  const { lang, setLang, t, tf, tHero } = useI18n();
  const inputMode = useInputMode(); // M5-A: controls line follows last-used device
  const activeHero = getHeroDef(meta.selectedHero);
  const activeHeroLoc = tHero(activeHero);

  /* M5-B: a focused settings control consumes A / arrows before the global
     title actions fire (otherwise pad A on a slider would launch the run). */
  const activateFocusedSettingsControl = (): boolean => {
    const el = document.activeElement as HTMLElement | null;
    if (el && el.matches?.('button[data-settings-control]')) {
      el.click();
      return true;
    }
    return false;
  };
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

  /* V1-E: title screen pad loop — A/Start launches (unless a settings
     control owns the focus), stick/d-pad cycles heroes / walks settings. */
  useGamepadNav({
    onA: () => {
      if (campaignSelectOpen) return;
      if (!activateFocusedSettingsControl()) onStartRun();
    },
    onStart: () => {
      if (campaignSelectOpen) return;
      if (!activateFocusedSettingsControl()) onStartRun();
    },
    onLeft: () => {
      if (campaignSelectOpen) return;
      if (adjustFocusedSlider(-1)) return;
      const idx = HEROES.findIndex((h) => h.id === activeHero.id);
      audio.uiClick();
      onSelectHero(HEROES[(idx - 1 + HEROES.length) % HEROES.length].id);
    },
    onRight: () => {
      if (campaignSelectOpen) return;
      if (adjustFocusedSlider(1)) return;
      const idx = HEROES.findIndex((h) => h.id === activeHero.id);
      audio.uiClick();
      onSelectHero(HEROES[(idx + 1) % HEROES.length].id);
    },
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Campaign select owns the keyboard while open (its own capture-phase
      // handler drives act grid / relic slots / launch).
      if (campaignSelectOpen) return;
      if (e.code === 'Enter') {
        e.preventDefault();
        if (!activateFocusedSettingsControl()) onStartRun();
      } else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
        e.preventDefault();
        const dir = e.code === 'ArrowRight' ? 1 : -1;
        // M5-B: a focused volume slider consumes left/right as ±10 nudges.
        if (adjustFocusedSlider(dir as -1 | 1)) return;
        const idx = HEROES.findIndex((h) => h.id === activeHero.id);
        const next = HEROES[(idx + dir + HEROES.length) % HEROES.length];
        audio.uiClick();
        onSelectHero(next.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeHero.id, onSelectHero, onStartRun, campaignSelectOpen, settings.bgmVolume, settings.sfxVolume]);

  return (
    <div className="fixed inset-0 z-20 flex flex-col items-center justify-between px-4 sm:px-6 py-5 sm:py-7 pointer-events-none overflow-y-auto">
      <div
        className="fixed inset-0 -z-10"
        style={{
          background:
            'radial-gradient(circle at 50% 38%, rgba(16,17,22,0.18) 0%, rgba(13,14,19,0.78) 65%, rgba(10,11,15,0.94) 100%)',
        }}
      />

      {/* Quiet top meta progress strip + Language Selector */}
      <div className="w-full max-w-5xl flex flex-wrap items-center justify-between gap-3 pointer-events-auto">
        <div className="flex flex-wrap items-center justify-center gap-3 text-xs tracking-wider text-[#cbd5e1] font-pixel-ui tabular-nums">
          <span>{tf('title.bestFloor', { floor: meta.bestFloor })}</span>
          <span aria-hidden="true" className="text-[#64748b]">·</span>
          <span className="text-[#38bdf8]">{tf('title.soulGems', { gems: meta.soulGems })}</span>
          <span aria-hidden="true" className="text-[#64748b]">·</span>
          <span>{tf('title.heroesCount', { count: HEROES.length, total: HEROES.length })}</span>
          <span aria-hidden="true" className="text-[#64748b]">·</span>
          <span>{tf('title.weaponsCount', { count: meta.unlockedWeapons.length, total: WEAPONS.length })}</span>
        </div>

        <div className="flex items-center gap-1" role="group" aria-label={t('pause.language')}>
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
                className={`pixel-btn px-2 py-1 text-[10px] font-pixel-ui cursor-pointer whitespace-nowrap ${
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

      {/* Centerpiece Title Lockup + Multi-Actor Hero Roster + Actions */}
      <div className="flex flex-col items-center gap-4 sm:gap-5 max-w-3xl w-full pointer-events-auto my-auto py-2">
        <div className="flex flex-col items-center gap-1.5">
          <svg
            viewBox="0 0 460 116"
            className="w-[290px] sm:w-[400px] h-auto drop-shadow-[0_6px_0_rgba(0,0,0,0.85)]"
            aria-label="IRONCRYPT"
            role="img"
          >
            <g transform="translate(230, 22)">
              <rect x="-24" y="-12" width="48" height="4" fill="#101116" />
              <rect x="-20" y="-10" width="40" height="4" fill="#cbd5e1" />
              <rect x="-6" y="-18" width="12" height="20" fill="#101116" />
              <rect x="-4" y="-16" width="8" height="16" fill="#dc2626" />
              <rect x="-2" y="-14" width="4" height="6" fill="#fca5a5" />
            </g>

            <rect x="14" y="28" width="432" height="68" fill="#14110f" />
            <rect x="18" y="32" width="424" height="60" fill="#2b2621" />
            <rect x="22" y="36" width="416" height="52" fill="#1c1d24" />
            <rect x="18" y="32" width="424" height="4" fill="#8b7355" />
            <rect x="18" y="88" width="424" height="4" fill="#4a3e31" />
            <rect x="26" y="40" width="6" height="6" fill="#f59e0b" />
            <rect x="428" y="40" width="6" height="6" fill="#f59e0b" />
            <rect x="26" y="78" width="6" height="6" fill="#f59e0b" />
            <rect x="428" y="78" width="6" height="6" fill="#f59e0b" />

            <text
              x="230"
              y="74"
              textAnchor="middle"
              fill="#0a0b0e"
              style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '36px', letterSpacing: '4px' }}
              dx="4"
              dy="4"
            >
              IRONCRYPT
            </text>
            <text
              x="230"
              y="74"
              textAnchor="middle"
              fill="#f8fafc"
              style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '36px', letterSpacing: '4px' }}
            >
              IRONCRYPT
            </text>

            <rect x="96" y="102" width="268" height="4" fill="#101116" />
            <rect x="100" y="103" width="260" height="2" fill="#f59e0b" />
          </svg>

          <p className="text-xs text-[#cbd5e1] text-center tracking-wide">
            {t('title.subtitle')}
          </p>
        </div>

        {/* Multi-Actor Hero Selection Panel */}
        <div className="pixel-frame w-full p-3.5 sm:p-4 flex flex-col gap-3.5">
          {/* 6 Playable Hero Portraits Row */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {HEROES.map((hero) => {
              const selected = hero.id === activeHero.id;
              const loc = tHero(hero);
              return (
                <button
                  key={hero.id}
                  onClick={() => {
                    audio.uiClick();
                    onSelectHero(hero.id);
                  }}
                  aria-pressed={selected}
                  className={`flex flex-col items-center gap-1.5 p-1.5 border-2 transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-[#fde047] ${
                    selected
                      ? 'bg-[#2a241d] border-[#facc15] -translate-y-0.5 shadow-[0_0_12px_rgba(250,204,21,0.3)]'
                      : 'bg-[#151722] border-[#2d3242] hover:border-[#64748b] opacity-85 hover:opacity-100'
                  }`}
                >
                  <div className="w-14 h-14 sm:w-16 sm:h-16 bg-[#11131d] border border-[#2a2f40] overflow-hidden shrink-0">
                    <img
                      src={getHeroPortraitDataUrl(hero.id)}
                      alt={`${loc.name} — ${loc.title}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover pixelated"
                    />
                  </div>
                  <span
                    className="font-pixel-display text-[8px] sm:text-[9px] truncate max-w-full"
                    style={{ color: selected ? '#fef08a' : '#cbd5e1' }}
                  >
                    {loc.name}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Hero Detail Spotlight */}
          <div className="bg-[#141620] border border-[#2d3244] p-3 flex flex-col sm:flex-row items-start sm:items-center gap-3.5">
            <div
              className="w-20 h-20 bg-[#0f1119] border-2 shrink-0 overflow-hidden"
              style={{ borderColor: activeHero.accentColor }}
            >
              <img
                src={getHeroPortraitDataUrl(activeHero.id)}
                alt={activeHeroLoc.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover pixelated"
              />
            </div>

            <div className="flex-1 min-w-0 flex flex-col gap-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-2">
                  <span
                    className="font-pixel-display text-xs sm:text-sm"
                    style={{ color: activeHero.accentColor }}
                  >
                    {activeHeroLoc.name}
                  </span>
                  <span className="text-xs text-[#94a3b8]">{activeHeroLoc.title}</span>
                </div>
                <div className="flex items-center gap-2.5 text-[10px] font-pixel-display text-[#e2e8f0] tabular-nums">
                  <span>{t('stat.hp')} {activeHero.baseHp}</span>
                  <span aria-hidden="true" className="text-[#475569]">·</span>
                  <span>{t('stat.shd')} {activeHero.baseShield}</span>
                  <span aria-hidden="true" className="text-[#475569]">·</span>
                  <span>{t('stat.en')} {activeHero.baseEnergy}</span>
                  <span aria-hidden="true" className="text-[#475569]">·</span>
                  <span>{t('stat.spd')} {activeHero.baseSpeed}</span>
                </div>
              </div>

              <p className="text-[11px] text-[#cbd5e1] leading-snug">
                <span className="text-[#fde047] font-semibold">
                  {tf('title.skillPrefix', { name: activeHeroLoc.skillName })}
                </span>{' '}
                {activeHeroLoc.skillDesc}
              </p>

              <p className="text-[11px] text-[#94a3b8] leading-snug">
                <span className="text-[#e2e8f0]">
                  {tf('title.traitPrefix', { name: activeHeroLoc.traitName })}
                </span>{' '}
                {activeHeroLoc.traitDesc}
              </p>
            </div>
          </div>
        </div>

        {/* Primary Action Row */}
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <button
            onClick={onStartRun}
            className="pixel-btn bg-[#d97706] hover:bg-[#f59e0b] text-[#14110f] font-pixel-display text-xs sm:text-sm px-8 py-3.5 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#fde047]"
          >
            {tf('title.startRunAs', { hero: activeHeroLoc.name })}
          </button>
          <button
            onClick={() => {
              audio.uiClick();
              onToggleCampaignSelect();
            }}
            className="pixel-btn bg-[#5a3e28] hover:bg-[#7a5636] text-[#fde047] font-pixel-display text-xs px-6 py-3.5 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#fde047]"
          >
            {lang === 'zh' ? '战役模式 · 30 幕' : 'CAMPAIGN · 30 ACTS'}
          </button>
          <button
            onClick={onEnterHub}
            className="pixel-btn bg-[#2b303c] hover:bg-[#383f4f] text-[#f1f5f9] font-pixel-display text-xs px-6 py-3.5 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#38bdf8]"
          >
            {t('title.sanctuaryHub')}
          </button>
        </div>
      </div>

      {/* M5-A: 存档导出 / 导入 + M5-B 设置区（音量 / 震动 / 全屏）+ 设备感知按键提示 */}
      <div className="flex flex-col items-center gap-2 pointer-events-auto">
        <div className="pixel-frame px-3 py-2.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-4 w-full max-w-3xl">
          <div className="flex flex-col sm:flex-row gap-1.5 sm:gap-3 sm:flex-1">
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
          </div>
          <div className="flex gap-2 justify-center">
            <button
              type="button"
              data-settings-control
              onClick={onToggleScreenShake}
              aria-pressed={settings.screenShake}
              title={t('settings.shakeOff')}
              className={`pixel-btn px-2.5 py-1.5 text-[9px] font-pixel-display whitespace-nowrap cursor-pointer ${
                settings.screenShake ? 'bg-[#3c342c] text-[#fde047]' : 'bg-[#0369a1] text-white'
              }`}
            >
              {settings.screenShake ? t('settings.shake') : t('settings.shakeOff')}
            </button>
            <button
              type="button"
              data-settings-control
              onClick={onToggleFullscreen}
              className="pixel-btn px-2.5 py-1.5 text-[9px] font-pixel-display whitespace-nowrap cursor-pointer bg-[#2b303c] hover:bg-[#3a4152] text-[#f8fafc]"
            >
              {isFullscreen ? t('settings.window') : t('settings.fullscreen')}
            </button>
          </div>
        </div>
        <SaveTransferSection meta={meta} onImportSave={onImportSave} />
        <div className="text-[11px] text-[#94a3b8] tracking-wide text-center font-pixel-ui">
          {inputMode === 'gamepad' ? t('title.controlsPad') : t('title.controls')}
        </div>
      </div>

      {/* E2-b campaign select: 30-act grid + heritage relic loadout (v4 meta) */}
      {campaignSelectOpen && (
        <CampaignSelectModal
          campaign={campaign}
          lang={lang}
          availableRelicIds={availableRelicIds}
          actBestSeconds={actBestSeconds}
          onSelectAct={onSelectCampaignAct}
          onUpdateHeritage={onUpdateHeritage}
          onClose={() => {
            audio.uiClick();
            onToggleCampaignSelect();
          }}
        />
      )}
    </div>
  );
};
