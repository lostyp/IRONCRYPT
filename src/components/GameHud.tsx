import React from 'react';
import { audio } from '../game/audio';
import { RARITY_COLORS } from '../game/data';

/* M2 UI 定稿: relic-bar rarity palette (bigger) */
const RELIC_RARITY_COLORS: Record<string, string> = {
  common: '#94a3b8',
  rare: '#38bdf8',
  epic: '#f59e0b',
  legendary: '#f43f5e',
};
import { LANGUAGES, useI18n } from '../game/i18n';
import { keyHint, localizeKeyHints } from '../game/input/inputMode';
import { useInputMode } from './useInputMode';
import { getEntityIconDataUrl, getHeroPortraitDataUrl, getWeaponIconDataUrl } from '../game/sprites';
import { HubModalType, HudSnapshot } from '../game/types';
import { vol1Pick, type Vol1Objective } from '../game/campaign/vol1QuestBoard';

interface GameHudProps {
  hud: HudSnapshot;
  sfxMuted: boolean;
  musicMuted: boolean;
  onToggleSfx: () => void;
  onToggleMusic: () => void;
  onToggleAutoAim: () => void;
  onToggleMap: () => void;
  onPause: () => void;
  onSwapWeapon: (idx?: number) => void;
  onOpenModal: (modal: Exclude<HubModalType, null>) => void;
  /** V1-B: open the bag/equipment modal ([I] / HUD button). */
  onOpenInventory: () => void;
  /** V1-Exploration-Loop: 新装备/武器/证物未读数（打开背包即清零；纯 UI 状态）→ 背包按钮红点徽标。 */
  lootUnread?: number;
  /** V1-B: daily challenge unlocked (Act 03 clear) — shows the HUB entry. */
  dailyUnlocked: boolean;
  onEnterDungeon: () => void;
  onInteract: () => void;
  onTriggerSkill: () => void;
  /** V1-Playtest-Fix: 圣所续战 — 当前战役幕（仅圣所有值；无战役进度为 null）。 */
  hubCurrentAct?: number | null;
  /** V1-Playtest-Fix: 已通关幕数（圣所续战条副文案用）。 */
  hubClearedCount?: number;
  /** V1-Playtest-Fix: 圣所「继续战役 · 第 XX 幕」直达。 */
  onHubStartCampaignAct: (act: number) => void;
  /** V1-Playtest-Fix: 圣所打开「战役选幕」弹窗（App 顶层）。 */
  onHubOpenCampaignSelect: () => void;
  /** V1-Mystery-Board: 第一卷主线指引条（圣所大厅模式；null/缺省不渲染）。 */
  vol1Objective?: Vol1Objective | null;
}

const BuffMicroIcon: React.FC<{ icon: 'sword' | 'shield' | 'coin' | 'bolt' | 'frost' | 'ash'; color: string }> = ({
  icon,
  color,
}) => {
  if (icon === 'sword') {
    return (
      <svg viewBox="0 0 12 12" className="w-4 h-4" aria-hidden="true">
        <path d="M9 1h2v2L6 8H4V6l5-5z" fill="#e2e8f0" />
        <path d="M9 1h1v2L5 7H4V6l5-5z" fill="#f8fafc" />
        <rect x="2" y="7" width="3" height="1.5" fill={color} />
        <rect x="1" y="9" width="2" height="2" fill="#d97706" />
      </svg>
    );
  }
  if (icon === 'shield') {
    return (
      <svg viewBox="0 0 12 12" className="w-4 h-4" aria-hidden="true">
        <path d="M2 1h8v5H9v2H8v1H7v1H5V9H4V8H3V6H2V1z" fill="#0ea5e9" />
        <path d="M3 2h3v7H5V8H4V6H3V2z" fill="#7dd3fc" />
        <rect x="4" y="3" width="2" height="2" fill="#e0f2fe" />
      </svg>
    );
  }
  if (icon === 'coin') {
    return (
      <svg viewBox="0 0 12 12" className="w-4 h-4" aria-hidden="true">
        <rect x="3" y="1" width="6" height="10" fill="#eab308" />
        <rect x="2" y="2" width="8" height="8" fill="#facc15" />
        <rect x="4" y="3" width="2" height="2" fill="#fef9c3" />
        <rect x="5" y="4" width="2" height="4" fill="#ca8a04" />
      </svg>
    );
  }
  if (icon === 'frost') {
    // V1-C: 寒霜油 buff 六角雪片
    return (
      <svg viewBox="0 0 12 12" className="w-4 h-4" aria-hidden="true">
        <g stroke="#7dd3fc" strokeWidth="1.4" strokeLinecap="round">
          <path d="M6 1v10M1.7 3.5l8.6 5M10.3 3.5l-8.6 5" />
        </g>
        <path d="M6 4.2L7 6 6 7.8 5 6z" fill="#e0f2fe" />
        <circle cx="6" cy="6" r="1.1" fill={color} />
      </svg>
    );
  }
  if (icon === 'ash') {
    // V1-C: 灰烬油 buff 余烬火苗
    return (
      <svg viewBox="0 0 12 12" className="w-4 h-4" aria-hidden="true">
        <path d="M6 1c2 2.2 4 3.4 4 6a4 4 0 11-8 0c0-2.6 2-3.8 4-6z" fill="#f97316" />
        <path d="M6 4.5c1 1.2 2 1.9 2 3.4a2 2 0 11-4 0c0-1.5 1-2.2 2-3.4z" fill="#fde047" />
        <circle cx="6" cy="8" r="0.9" fill="#fef9c3" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 12 12" className="w-4 h-4" aria-hidden="true">
      <path d="M6 1h4L7 5h3l-5 6 1-4H3l3-6z" fill={color} />
      <path d="M6.2 1.6h2.2L6.6 5H5l1.2-3.4z" fill="#e0f2fe" />
    </svg>
  );
};

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  sfxMuted,
  musicMuted,
  onToggleSfx,
  onToggleMusic,
  onToggleAutoAim,
  onToggleMap,
  onPause,
  onSwapWeapon,
  onOpenModal,
  onOpenInventory,
  lootUnread = 0,
  dailyUnlocked,
  onEnterDungeon,
  onInteract,
  onTriggerSkill,
  hubCurrentAct,
  hubClearedCount,
  onHubStartCampaignAct,
  onHubOpenCampaignSelect,
  vol1Objective,
}) => {
  const { lang, cycleLang, t, tf, tWeapon, tRoomStatus } = useI18n();
  // V1-Mystery-Board: 指引条双语文案（按当前语言取侧，lang 由 useI18n 驱动）。
  const vol1ObjTitle = vol1Objective ? vol1Pick(vol1Objective.title, lang) : '';
  const vol1ObjHint = vol1Objective ? vol1Pick(vol1Objective.hint, lang) : '';
  const inputMode = useInputMode(); // M5-A: [E]/[I]/[Space] hints follow last-used device
  const currentLangShort = LANGUAGES.find((l) => l.code === lang)?.short ?? 'EN';
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const shieldPct = Math.max(0, Math.min(100, (hud.shield / Math.max(1, hud.maxShield)) * 100));
  const energyPct = Math.max(0, Math.min(100, (hud.energy / Math.max(1, hud.maxEnergy)) * 100));

  return (
    <div
      className="fixed inset-0 z-10 pointer-events-none p-3 sm:p-4 flex flex-col justify-between"
      /* V1-hotfix（试玩 P0）：阻止任意 HUD 按钮在 mousedown 时抢焦点 ——
       * 残留焦点 + 战斗中 Space 冲刺 keyup 会被浏览器当成对按钮的点击
       * （误暂停/误返回大厅）。容器级 preventDefault 一次覆盖全部按钮
       * （点击事件照常触发，仅取消获焦/选中默认行为），新增按钮也自动受益。 */
      onMouseDown={(e) => {
        if ((e.target as HTMLElement).closest('button')) e.preventDefault();
      }}
    >
      {/* TOP BAR ROW */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left: Retro Bronze Framed Vitals Box + Active Hero Portrait + Buff Micro-Slots */}
        <div className="flex flex-col gap-2 shrink-0">
          <div className="pixel-frame px-2.5 py-2.5 w-[278px] sm:w-[312px] relative flex items-center gap-2.5">
            {/* Decorative bronze corner rivets */}
            <span className="absolute top-1 left-1 w-1.5 h-1.5 bg-[#e2b57e] border border-[#1a1009]" aria-hidden="true" />
            <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-[#e2b57e] border border-[#1a1009]" aria-hidden="true" />
            <span className="absolute bottom-1 left-1 w-1.5 h-1.5 bg-[#c99762] border border-[#1a1009]" aria-hidden="true" />
            <span className="absolute bottom-1 right-1 w-1.5 h-1.5 bg-[#c99762] border border-[#1a1009]" aria-hidden="true" />

            {/* Active Hero 32-Bit Portrait */}
            <button
              type="button"
              onClick={() => {
                if (hud.mode === 'HUB') onOpenModal('heroes');
              }}
              title={
                hud.mode === 'HUB'
                  ? tf('hud.switchHeroHint', { name: hud.heroName, title: hud.heroTitle })
                  : `${hud.heroName} · ${hud.heroTitle}`
              }
              className={`w-[58px] h-[58px] bg-[#12141e] border-2 shrink-0 overflow-hidden pointer-events-auto shadow-[inset_0_0_6px_rgba(0,0,0,0.75)] ${
                hud.mode === 'HUB' ? 'cursor-pointer hover:brightness-110' : 'cursor-default'
              }`}
              style={{ borderColor: hud.heroAccent }}
            >
              <img
                src={getHeroPortraitDataUrl(hud.heroId)}
                alt={hud.heroName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover pixelated"
              />
            </button>

            <div className="flex-1 min-w-0">
              {/* HP Bar */}
              <div className="flex items-center gap-1.5 mb-1.5">
                <svg viewBox="0 0 14 14" className="w-[17px] h-[17px] shrink-0 drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]" aria-hidden="true">
                  <path d="M3 2h3v1h2V2h3v1h1v4h-1v1h-1v1H9v1H8v1H6v-1H5V9H4V8H3V7H2V3h1V2z" fill="#180a0a" />
                  <path d="M3 3h3v1h2V3h3v4h-1v1H9v1H8v1H6V9H5V8H4V7H3V3z" fill="#dc2626" />
                  <path d="M3 3h3v1h2V3h3v2H3V3z" fill="#ef4444" />
                  <rect x="4" y="4" width="2" height="1.5" fill="#fecaca" />
                  <path d="M6 8h2v2H6V8z" fill="#991b1b" />
                </svg>
                <div className="relative flex-1 h-[18px] bg-[#2a1b1e] border-2 border-[#120b09] shadow-[inset_0_2px_3px_rgba(0,0,0,0.8)] overflow-hidden">
                  <div
                    className="relative h-full bg-gradient-to-b from-[#f43f5e] via-[#dc2626] to-[#991b1b] transition-[width] duration-150"
                    style={{ width: `${hpPct}%` }}
                  >
                    <div className="absolute inset-x-0 top-0 h-[3px] bg-white/30" />
                    <div className="absolute inset-x-0 bottom-0 h-[2px] bg-black/30" />
                  </div>
                  <span className="absolute inset-0 flex items-center justify-center text-[10px] font-pixel-display text-white drop-shadow-[1px_1px_0_#000] tabular-nums">
                    {tf('hud.hpLabel', { hp: hud.hp, maxHp: hud.maxHp })}
                  </span>
                </div>
              </div>

              {/* Shield Bar */}
              <div className="flex items-center gap-1.5 mb-1.5">
                <svg viewBox="0 0 14 14" className="w-[17px] h-[17px] shrink-0 drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]" aria-hidden="true">
                  <path d="M2 1h10v6h-1v2h-1v1H9v1H8v1H6v-1H5v-1H4V9H3V7H2V1z" fill="#12161f" />
                  <path d="M3 2h8v5h-1v2H9v1H8v1H6v-1H5V9H4V7H3V2z" fill="#94a3b8" />
                  <path d="M3 2h4v8H6V9H5V8H4V7H3V2z" fill="#cbd5e1" />
                  <rect x="4" y="3" width="2" height="2.5" fill="#f8fafc" />
                  <path d="M7 2h4v5h-1v2H9v1H7V2z" fill="#64748b" />
                </svg>
                <div className="relative flex-1 h-[18px] bg-[#21222b] border-2 border-[#120b09] shadow-[inset_0_2px_3px_rgba(0,0,0,0.8)] overflow-hidden">
                  <div
                    className={`relative h-full transition-[width] duration-150 ${
                      hud.mode === 'HUB'
                        ? 'bg-gradient-to-b from-[#fde047] via-[#eab308] to-[#b45309]'
                        : hud.boss
                          ? 'bg-gradient-to-b from-[#60a5fa] via-[#2563eb] to-[#1d4ed8]'
                          : 'bg-gradient-to-b from-[#e2e8f0] via-[#94a3b8] to-[#526074]'
                    }`}
                    style={{ width: `${shieldPct}%` }}
                  >
                    <div className="absolute inset-x-0 top-0 h-[3px] bg-white/40" />
                    <div className="absolute inset-x-0 bottom-0 h-[2px] bg-black/30" />
                  </div>
                  <span className="absolute inset-0 flex items-center justify-center text-[10px] font-pixel-display text-white drop-shadow-[1px_1px_0_#000] tabular-nums">
                    {hud.shield}/{hud.maxShield}
                  </span>
                </div>
              </div>

              {/* Energy Bar */}
              <div className="flex items-center gap-1.5">
                <svg viewBox="0 0 14 14" className="w-[17px] h-[17px] shrink-0 drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]" aria-hidden="true">
                  <path d="M6 1h5L8 6h4l-7 7 1.5-5H3L6 1z" fill="#0b172a" stroke="#0b172a" strokeWidth="1.5" strokeLinejoin="round" />
                  <path d="M6 1.5h4.2L7.6 6h3.4l-5.6 5.8L6.8 7.5H3.8L6 1.5z" fill={hud.boss ? '#facc15' : '#38bdf8'} />
                  <path d="M6.3 2.2h2.2L6.6 5.5H5L6.3 2.2z" fill="#fef9c3" />
                </svg>
                <div className="relative flex-1 h-[18px] bg-[#162030] border-2 border-[#120b09] shadow-[inset_0_2px_3px_rgba(0,0,0,0.8)] overflow-hidden">
                  <div
                    className={`relative h-full transition-[width] duration-150 ${
                      hud.boss
                        ? 'bg-gradient-to-b from-[#fde047] via-[#eab308] to-[#a16207]'
                        : 'bg-gradient-to-b from-[#38bdf8] via-[#0284c7] to-[#1d4ed8]'
                    }`}
                    style={{ width: `${energyPct}%` }}
                  >
                    <div className="absolute inset-x-0 top-0 h-[3px] bg-white/35" />
                    <div className="absolute inset-x-0 bottom-0 h-[2px] bg-black/30" />
                  </div>
                  <span className="absolute inset-0 flex items-center justify-center text-[10px] font-pixel-display text-white drop-shadow-[1px_1px_0_#000] tabular-nums">
                    {hud.energy}/{hud.maxEnergy}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Active Buff Micro-Slots (README Screenshot 2) + Aim Mode Toggle (combat floors only so Hub forge stays unobstructed) */}
          {hud.mode === 'PLAYING' && (
            <div className="flex items-center gap-2 pointer-events-auto">
              {hud.activeBuffs.length > 0 && (
                <div className="flex items-center gap-1.5">
                  {hud.activeBuffs.map((buff) => (
                    <div
                      key={buff.id}
                      title={buff.label}
                      className="pixel-buff-slot w-7 h-7 flex items-center justify-center shrink-0 relative"
                    >
                      <BuffMicroIcon icon={buff.icon} color={buff.color} />
                      {buff.seconds !== undefined && (
                        <span
                          className="absolute -bottom-0.5 -right-0.5 px-0.5 text-[8px] font-pixel-display leading-none text-white bg-black/75 border border-[#3f4a63] tabular-nums"
                        >
                          {buff.seconds}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <button
                onClick={onToggleAutoAim}
                title={t('hud.toggleAimTitle')}
                className={`pixel-btn px-2.5 py-1 text-[9px] font-pixel-display whitespace-nowrap cursor-pointer ${
                  hud.autoAim
                    ? 'bg-[#0369a1] hover:bg-[#0284c7] text-[#e0f2fe]'
                    : 'bg-[#252834] hover:bg-[#333849] text-[#cbd5e1]'
                }`}
              >
                {hud.autoAim ? t('hud.aimAuto') : t('hud.aimManual')}
              </button>
            </div>
          )}
        </div>

        {/* Top-Center: Ornate Bronze Boss Health Bar (README Screenshot 2) OR Boss Intro Splash OR Floor Banner */}
        <div className="flex-1 flex flex-col items-center max-w-lg mx-auto">
          {/* V1-Playtest-Fix: 圣所顶部续战条 — 打完 Act 01/02 回圣所后一眼可见
              「继续战役 · 第 XX 幕」直达 + 战役选幕入口（Act 01→圣所→Act 02 丝滑衔接）。 */}
          {hud.mode === 'HUB' && hubCurrentAct != null && hubCurrentAct >= 2 && (
            <div className="w-full flex items-center justify-center gap-2 mb-2">
              <button
                type="button"
                onClick={() => onHubStartCampaignAct(hubCurrentAct)}
                className="pixel-btn bg-[#d97706] hover:bg-[#f59e0b] text-[#14110f] font-pixel-display text-[10px] px-4 py-2 cursor-pointer whitespace-nowrap"
                title={lang === 'zh' ? `直接进入第 ${String(hubCurrentAct).padStart(2, '0')} 幕` : `Enter Act ${String(hubCurrentAct).padStart(2, '0')} directly`}
              >
                {lang === 'zh'
                  ? `▶ 继续战役 · 第 ${String(hubCurrentAct).padStart(2, '0')} 幕`
                  : `▶ CAMPAIGN · ACT ${String(hubCurrentAct).padStart(2, '0')}`}
              </button>
              <button
                type="button"
                onClick={onHubOpenCampaignSelect}
                className="pixel-btn bg-[#5a3e28] hover:bg-[#7a5636] text-[#fde047] font-pixel-display text-[10px] px-3 py-2 cursor-pointer whitespace-nowrap"
              >
                {lang === 'zh' ? '战役选幕' : 'ACT SELECT'}
              </button>
              {typeof hubClearedCount === 'number' && (
                <span className="font-pixel-ui text-[10px] text-[#94a3b8] tabular-nums">
                  {lang === 'zh' ? `已通关 ${hubClearedCount}/30 幕` : `Cleared ${hubClearedCount}/30`}
                </span>
              )}
            </div>
          )}
          {hud.boss && (
            <div className="w-full flex flex-col items-center px-3">
              <div className="flex items-center justify-center gap-2.5 w-full mb-1">
                <span className="font-pixel-display text-xs sm:text-sm text-[#ffffff] drop-shadow-[2px_2px_0_#000] tracking-wider uppercase truncate">
                  {hud.boss.name}
                </span>
                {/* V1-Boss-And-Build-Polish: 当前阶段紧凑双语副标题（随血量越过阈值实时切换） */}
                {hud.boss.phaseLabel && (
                  <span className="font-pixel-display text-[9px] text-[#fbbf24] drop-shadow-[1px_1px_0_#000] tracking-wider whitespace-nowrap">
                    {hud.boss.phaseLabel}
                  </span>
                )}
                {hud.boss.enraged && (
                  <span className="font-pixel-display text-[9px] text-[#fca5a5] drop-shadow-[1px_1px_0_#000] uppercase">
                    {t('hud.enraged')}
                  </span>
                )}
              </div>

              {/* Bronze Boss Bar with Pointed Diamond End-Caps */}
              <div className="w-full relative flex items-center">
                {/* Left Bronze Diamond End-Cap */}
                <svg
                  viewBox="0 0 18 28"
                  className="w-[18px] h-[28px] -mr-[5px] z-10 shrink-0 drop-shadow-[0_3px_4px_rgba(0,0,0,0.85)]"
                  aria-hidden="true"
                >
                  <polygon points="0,14 11,1 18,8 18,20 11,27" fill="#120c08" />
                  <polygon points="2.5,14 11,3.5 16,8.5 16,19.5 11,24.5" fill="#9a683a" />
                  <polygon points="4.5,14 11,6 15,10 15,14" fill="#dfa971" />
                  <polygon points="11,14 15,14 15,18 11,22" fill="#5e3c1f" />
                </svg>

                {/* Central Bronze Trough */}
                <div className="flex-1 pixel-frame px-1.5 py-1.5 relative">
                  <div className="relative w-full h-[18px] bg-[#1a0d12] border-2 border-[#0c0709] shadow-[inset_0_2px_4px_rgba(0,0,0,0.88)] overflow-hidden">
                    <div
                      className={`relative h-full transition-[width] duration-100 ${
                        hud.boss.enraged
                          ? 'bg-gradient-to-b from-[#fb7185] via-[#ef4444] to-[#991b1b]'
                          : 'bg-gradient-to-b from-[#f87171] via-[#dc2626] to-[#7f1d1d]'
                      }`}
                      style={{ width: `${Math.max(0, (hud.boss.hp / Math.max(1, hud.boss.maxHp)) * 100)}%` }}
                    >
                      <div className="absolute inset-x-0 top-0 h-[3px] bg-white/30" />
                      <div className="absolute inset-x-0 bottom-0 h-[2px] bg-black/35" />
                    </div>
                    <span className="absolute inset-0 flex items-center justify-end pr-2 text-[8px] font-pixel-display text-white/90 drop-shadow-[1px_1px_0_#000] tabular-nums">
                      {Math.ceil(hud.boss.hp)}/{hud.boss.maxHp}
                    </span>
                    {/* E2: phase-change tick marks (bossCatalog phases) — V1-Boss-And-Build-Polish 提亮：黑描边竖向分割刻度更清晰 */}
                    {(hud.boss.phaseMarks ?? []).map((m) => (
                      <div
                        key={`pm-${m}`}
                        className="absolute top-0 bottom-0 w-[3px] -translate-x-1/2"
                        style={{
                          left: `${m * 100}%`,
                          background: 'linear-gradient(to bottom, #fde68a, #fbbf24)',
                          boxShadow: '0 0 4px rgba(251,191,36,0.95), 0 0 0 1px rgba(0,0,0,0.85)',
                        }}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                </div>

                {/* Right Bronze Diamond End-Cap */}
                <svg
                  viewBox="0 0 18 28"
                  className="w-[18px] h-[28px] -ml-[5px] z-10 shrink-0 drop-shadow-[0_3px_4px_rgba(0,0,0,0.85)]"
                  aria-hidden="true"
                >
                  <polygon points="18,14 7,1 0,8 0,20 7,27" fill="#120c08" />
                  <polygon points="15.5,14 7,3.5 2,8.5 2,19.5 7,24.5" fill="#9a683a" />
                  <polygon points="13.5,14 7,6 3,10 3,14" fill="#dfa971" />
                  <polygon points="7,14 3,14 3,18 7,22" fill="#5e3c1f" />
                </svg>
              </div>
            </div>
          )}

          {hud.bossIntro && (
            <div className="mt-4 pixel-frame-dark px-5 py-3.5 flex items-center gap-4 border-2 border-[#ef4444]">
              <div className="bg-[#121319] border-2 border-[#2f3344] p-2 shrink-0">
                <img
                  src={getEntityIconDataUrl(hud.bossIntro.bossType)}
                  alt={hud.bossIntro.name}
                  className="w-14 h-14 pixelated object-contain"
                />
              </div>
              <div>
                <div className="text-[9px] font-pixel-display text-[#f87171] tracking-widest">
                  {t('hud.bossEncounter')}
                </div>
                <div
                  className="font-pixel-display text-sm sm:text-base mt-1"
                  style={{ color: hud.bossIntro.accentColor }}
                >
                  {hud.bossIntro.name}
                </div>
                <div className="text-xs text-[#cbd5e1] mt-1">{hud.bossIntro.subtitle}</div>
              </div>
            </div>
          )}

          {hud.bannerText && !hud.boss && !hud.bossIntro && (
            <div className="mt-2 pixel-frame-dark px-5 py-2.5 text-center">
              <div className="font-pixel-display text-xs sm:text-sm text-[#fde047] tracking-wider">
                {hud.bannerText}
              </div>
              {hud.bannerSubtext && (
                <div className="text-[11px] text-[#cbd5e1] mt-1">{hud.bannerSubtext}</div>
              )}
            </div>
          )}
        </div>

        {/* Top-Right: Context-Matched Dungeon (Screenshots 1 & 2) vs Sanctuary Hub (Screenshot 3) */}
        <div className="flex flex-col items-end gap-2 shrink-0">
          {hud.mode === 'HUB' ? (
            <>
              {/* Screenshot 3 Header: Purple Crystal + Soul Gems + Bronze Gem Counter + Compact Audio/Lang/Pause */}
              <div className="flex items-center gap-1.5 pointer-events-auto">
                <div className="flex items-center gap-1.5 drop-shadow-[2px_2px_0_#000]" title={t('hud.totalSoulGems')}>
                  <svg viewBox="0 0 12 14" className="w-4 h-4 shrink-0" aria-hidden="true">
                    <path d="M5 1h2l3 4-1 6-3 2-3-2-1-6 3-4z" fill="#180b29" />
                    <path d="M5.5 2h1l2.5 3.5-0.8 4.8L6 12l-2.2-1.7L3 5.5 5.5 2z" fill="#a855f7" />
                    <path d="M5.5 2.5h1L5 6v4l-1.2-0.9L3.4 5.5 5.5 2.5z" fill="#e9d5ff" />
                  </svg>
                  <span className="font-pixel-ui text-sm sm:text-base font-bold text-[#f8fafc] tracking-wide">
                    {t('hud.soulGems')}
                  </span>
                </div>

                <div className="pixel-bronze-badge px-2.5 py-1 flex items-center gap-2" title={t('hud.totalSoulGems')}>
                  <svg viewBox="0 0 12 12" className="w-4 h-4 shrink-0" aria-hidden="true">
                    <path d="M5 1h2l4 5-4 5H5L1 6l4-5z" fill="#0c2340" />
                    <path d="M5.2 2h1.6L10 6l-3.2 4H5.2L2 6l3.2-4z" fill="#38bdf8" />
                    <path d="M5.2 2.4h1.2L4.2 6l1.4 2.4L3 6l2.2-3.6z" fill="#e0f2fe" />
                  </svg>
                  <span className="font-pixel-display text-[11px] text-[#f8fafc] drop-shadow-[1px_1px_0_#000] tabular-nums">
                    {hud.totalGems}
                  </span>
                </div>

                <button
                  onClick={() => {
                    audio.uiClick();
                    cycleLang();
                  }}
                  title={t('hud.langTitle')}
                  className="pixel-btn bg-[#3c342c] hover:bg-[#52473c] text-[#fde047] h-8 px-1.5 text-[9px] font-pixel-ui flex items-center justify-center cursor-pointer whitespace-nowrap"
                >
                  {currentLangShort}
                </button>

                {/* V1-B: 背包 [I] ↔ 手柄 (Y) — M5-A 动态提示 */}
                <button
                  onClick={() => {
                    audio.uiClick();
                    onOpenInventory();
                  }}
                  aria-label={lang === 'zh' ? `背包 ${keyHint('inventory', inputMode)}` : `Inventory ${keyHint('inventory', inputMode)}`}
                  title={lang === 'zh' ? `背包 / 装备 ${keyHint('inventory', inputMode)}` : `Inventory / Equipment ${keyHint('inventory', inputMode)}`}
                  className="pixel-btn bg-[#4a3b28] hover:bg-[#63513a] text-[#e2b57e] w-8 h-8 relative flex items-center justify-center cursor-pointer"
                >
                  <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" aria-hidden="true">
                    <path d="M6 2h4v2h3v10H3V4h3V2zm1 1v1h2V3H7z" fill="currentColor" />
                    <rect x="6" y="8" width="4" height="3" fill="#0c2340" />
                  </svg>
                  {/* V1-Exploration-Loop: 新掉落未读徽标（琥珀边红底数字，纯 UI 状态） */}
                  {!!lootUnread && lootUnread > 0 && (
                    <span
                      data-testid="loot-unread-badge"
                      aria-label={lang === 'zh' ? `背包有 ${lootUnread} 件新掉落` : `${lootUnread} new loot unread`}
                      className="absolute -top-1.5 -right-1.5 min-w-[14px] h-[14px] px-0.5 flex items-center justify-center rounded-full bg-[#f43f5e] border border-[#fde047] text-[8px] font-pixel-display text-white leading-none animate-pulse tabular-nums"
                    >
                      {lootUnread > 99 ? '99+' : lootUnread}
                    </span>
                  )}
                </button>

                {/* Compact Audio / Pause Controls */}
                <button
                  onClick={onToggleMusic}
                  aria-label={musicMuted ? t('hud.musicOff') : t('hud.musicOn')}
                  title={musicMuted ? t('hud.musicOff') : t('hud.musicOn')}
                  className={`pixel-btn w-8 h-8 flex items-center justify-center cursor-pointer ${
                    musicMuted
                      ? 'bg-[#2a2420] text-[#64748b]'
                      : 'bg-[#3c342c] hover:bg-[#52473c] text-[#fde047]'
                  }`}
                >
                  <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 fill-current">
                    <path d="M6 2h8v9.5a2.5 2.5 0 1 1-1.5-2.3V5H7.5v7.5a2.5 2.5 0 1 1-1.5-2.3V2z" />
                    {musicMuted && <path d="M2 2l12 12-1 1L1 3l1-1z" fill="#ef4444" />}
                  </svg>
                </button>
                <button
                  onClick={onToggleSfx}
                  aria-label={sfxMuted ? t('hud.sfxOff') : t('hud.sfxOn')}
                  title={sfxMuted ? t('hud.sfxOff') : t('hud.sfxOn')}
                  className={`pixel-btn w-8 h-8 flex items-center justify-center cursor-pointer ${
                    sfxMuted
                      ? 'bg-[#2a2420] text-[#64748b]'
                      : 'bg-[#3c342c] hover:bg-[#52473c] text-[#f1f5f9]'
                  }`}
                >
                  {sfxMuted ? (
                    <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 fill-current">
                      <path d="M2 6h3l4-3v10l-4-3H2V6zm9.5 0.5L13 8l1.5-1.5 1 1L14 9l1.5 1.5-1 1L13 10l-1.5 1.5-1-1L12 9l-1.5-1.5 1-1z" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 fill-current">
                      <path d="M2 6h3l4-3v10l-4-3H2V6zm9-1h1.5v6H11V5zm2.5-2H15v10h-1.5V3z" />
                    </svg>
                  )}
                </button>
                <button
                  onClick={onPause}
                  aria-label={localizeKeyHints(t('hud.pauseTitle'), inputMode)}
                  title={localizeKeyHints(t('hud.pauseTitle'), inputMode)}
                  className="pixel-btn bg-[#5c4f3e] hover:bg-[#74634e] text-[#f8fafc] w-8 h-8 flex items-center justify-center cursor-pointer"
                >
                  <svg viewBox="0 0 14 14" className="w-3.5 h-3.5 fill-current">
                    <rect x="3" y="2" width="3" height="10" />
                    <rect x="8" y="2" width="3" height="10" />
                  </svg>
                </button>
              </div>

              {/* Screenshot 3 Sanctuary Hub Title, Day Counter & Right-Aligned Keybind Hints */}
              <div className="flex flex-col items-end gap-0.5 text-right drop-shadow-[2px_2px_0_#000] pointer-events-auto">
                <div className="font-pixel-ui text-base sm:text-lg font-bold text-[#f8fafc] leading-tight">
                  {t('hud.sanctuaryHub')}
                </div>
                <div className="font-pixel-ui text-sm sm:text-base font-bold text-[#f8fafc] leading-tight mb-1.5">
                  {tf('hud.day', { day: hud.dayNumber })}
                </div>
                <button
                  type="button"
                  onClick={onInteract}
                  className="font-pixel-ui text-xs sm:text-sm font-bold text-[#f1f5f9] hover:text-[#fde047] cursor-pointer leading-snug"
                >
                  {localizeKeyHints(t('hud.interactKey'), inputMode)}
                </button>
                <button
                  type="button"
                  onClick={onPause}
                  className="font-pixel-ui text-xs sm:text-sm font-bold text-[#f1f5f9] hover:text-[#fde047] cursor-pointer leading-snug"
                >
                  {localizeKeyHints(t('hud.menuKey'), inputMode)}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenModal('chronicle')}
                  className="font-pixel-ui text-xs sm:text-sm font-bold text-[#f1f5f9] hover:text-[#fde047] cursor-pointer leading-snug"
                >
                  {localizeKeyHints(t('hud.mapKey'), inputMode)}
                </button>
                {/* V1-B: 每日挑战入口（圣所；Act 03 通关解锁） */}
                {hud.mode === 'HUB' && dailyUnlocked && (
                  <button
                    type="button"
                    onClick={() => onOpenModal('daily')}
                    className="font-pixel-ui text-xs sm:text-sm font-bold text-[#fde047] hover:text-[#fbbf24] cursor-pointer leading-snug"
                  >
                    {localizeKeyHints(lang === 'zh' ? '[B] 每日挑战' : '[B] Daily', inputMode)}
                  </button>
                )}
                {/* V1-Mystery-Board: 第一卷主线指引条（圣所大厅模式，视觉克制不抢画面） */}
                {vol1Objective && (
                  <div
                    data-testid="vol1-objective-bar"
                    title={vol1ObjHint}
                    className="mt-1 max-w-[240px] sm:max-w-[300px] bg-[#121319]/85 border border-[#2c3040] px-2 py-1.5 text-left pointer-events-auto"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="font-pixel-display text-[9px] text-[#fde047] shrink-0">{t('hud.vol1Guide')}</span>
                      <span className="font-pixel-display text-[9px] text-[#94a3b8] tabular-nums shrink-0">
                        {vol1Objective.progress.cleared}/{vol1Objective.progress.total} · {vol1Objective.progress.keyItems}/{vol1Objective.progress.totalKeyItems}
                      </span>
                    </div>
                    <div className="font-pixel-ui text-[10px] text-[#e2c9a0] leading-tight mt-0.5 truncate">
                      {vol1ObjTitle}
                    </div>
                    <div className="font-pixel-ui text-[9px] text-[#64748b] leading-snug mt-0.5">{vol1ObjHint}</div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              {/* Dungeon Top-Right (Screenshots 1 & 2): Gold Coin 245G + Controls + FLOOR: 1-1 | DANGER + Bronze Minimap */}
              <div className="flex items-center gap-1.5 pointer-events-auto">
                {/* Gold Coins (245G matching Screenshot 2) */}
                <div className="flex items-center gap-1.5 px-2 py-1 drop-shadow-[2px_2px_0_#000]" title={t('hud.dungeonGold')}>
                  <svg viewBox="0 0 12 12" className="w-4 h-4 shrink-0" aria-hidden="true">
                    <rect x="3" y="1" width="6" height="10" fill="#1f1406" />
                    <rect x="1" y="3" width="10" height="6" fill="#1f1406" />
                    <rect x="3" y="2" width="6" height="8" fill="#eab308" />
                    <rect x="2" y="3" width="8" height="6" fill="#facc15" />
                    <rect x="4" y="3" width="2" height="2" fill="#fef9c3" />
                    <rect x="5" y="4" width="2" height="4" fill="#ca8a04" />
                  </svg>
                  <span className="font-pixel-display text-xs text-[#fef9c3] tabular-nums">
                    {hud.coins}G
                  </span>
                </div>

                {/* Soul Gems */}
                <div className="pixel-frame-dark px-2 py-1 flex items-center gap-1.5" title="Permanent Soul Gems">
                  <svg viewBox="0 0 10 10" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
                    <path d="M4 1h2v1h1v1h1v2H7v2H6v1H4V7H3V5H2V3h1V2h1V1z" fill="#38bdf8" />
                    <rect x="4" y="2" width="1" height="2" fill="#e0f2fe" />
                  </svg>
                  <span className="font-pixel-display text-[9px] text-[#7dd3fc] tabular-nums">
                    {hud.totalGems}
                  </span>
                </div>

                {/* Music / SFX / Pause */}
                {/* V1-Exploration-Loop: 背包按钮进驻局内 HUD（原仅圣所有）+ 新掉落未读徽标 */}
                <button
                  onClick={() => {
                    audio.uiClick();
                    onOpenInventory();
                  }}
                  aria-label={lang === 'zh' ? `背包 ${keyHint('inventory', inputMode)}` : `Inventory ${keyHint('inventory', inputMode)}`}
                  title={lang === 'zh' ? `背包 / 装备 ${keyHint('inventory', inputMode)}` : `Inventory / Equipment ${keyHint('inventory', inputMode)}`}
                  className="pixel-btn bg-[#4a3b28] hover:bg-[#63513a] text-[#e2b57e] w-8 h-8 relative flex items-center justify-center cursor-pointer"
                >
                  <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" aria-hidden="true">
                    <path d="M6 2h4v2h3v10H3V4h3V2zm1 1v1h2V3H7z" fill="currentColor" />
                    <rect x="6" y="8" width="4" height="3" fill="#0c2340" />
                  </svg>
                  {!!lootUnread && lootUnread > 0 && (
                    <span
                      data-testid="loot-unread-badge"
                      aria-label={lang === 'zh' ? `背包有 ${lootUnread} 件新掉落` : `${lootUnread} new loot unread`}
                      className="absolute -top-1.5 -right-1.5 min-w-[14px] h-[14px] px-0.5 flex items-center justify-center rounded-full bg-[#f43f5e] border border-[#fde047] text-[8px] font-pixel-display text-white leading-none animate-pulse tabular-nums"
                    >
                      {lootUnread > 99 ? '99+' : lootUnread}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => {
                    audio.uiClick();
                    cycleLang();
                  }}
                  title={t('hud.langTitle')}
                  className="pixel-btn bg-[#3c342c] hover:bg-[#52473c] text-[#fde047] h-8 px-1.5 text-[9px] font-pixel-ui flex items-center justify-center cursor-pointer whitespace-nowrap"
                >
                  {currentLangShort}
                </button>

                <button
                  onClick={onToggleMusic}
                  aria-label={musicMuted ? t('hud.musicOff') : t('hud.musicOn')}
                  title={musicMuted ? t('hud.musicOff') : t('hud.musicOn')}
                  className={`pixel-btn w-8 h-8 flex items-center justify-center cursor-pointer ${
                    musicMuted
                      ? 'bg-[#2a2420] text-[#64748b]'
                      : 'bg-[#3c342c] hover:bg-[#52473c] text-[#fde047]'
                  }`}
                >
                  <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 fill-current">
                    <path d="M6 2h8v9.5a2.5 2.5 0 1 1-1.5-2.3V5H7.5v7.5a2.5 2.5 0 1 1-1.5-2.3V2z" />
                    {musicMuted && <path d="M2 2l12 12-1 1L1 3l1-1z" fill="#ef4444" />}
                  </svg>
                </button>

                <button
                  onClick={onToggleSfx}
                  aria-label={sfxMuted ? t('hud.sfxOff') : t('hud.sfxOn')}
                  title={sfxMuted ? t('hud.sfxOff') : t('hud.sfxOn')}
                  className={`pixel-btn w-8 h-8 flex items-center justify-center cursor-pointer ${
                    sfxMuted
                      ? 'bg-[#2a2420] text-[#64748b]'
                      : 'bg-[#3c342c] hover:bg-[#52473c] text-[#f1f5f9]'
                  }`}
                >
                  {sfxMuted ? (
                    <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 fill-current">
                      <path d="M2 6h3l4-3v10l-4-3H2V6zm9.5 0.5L13 8l1.5-1.5 1 1L14 9l1.5 1.5-1 1L13 10l-1.5 1.5-1-1L12 9l-1.5-1.5 1-1z" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 fill-current">
                      <path d="M2 6h3l4-3v10l-4-3H2V6zm9-1h1.5v6H11V5zm2.5-2H15v10h-1.5V3z" />
                    </svg>
                  )}
                </button>

                <button
                  onClick={onPause}
                  aria-label={localizeKeyHints(t('hud.pauseTitle'), inputMode)}
                  title={localizeKeyHints(t('hud.pauseTitle'), inputMode)}
                  className="pixel-btn bg-[#5c4f3e] hover:bg-[#74634e] text-[#f8fafc] w-8 h-8 flex items-center justify-center cursor-pointer"
                >
                  <svg viewBox="0 0 14 14" className="w-3.5 h-3.5 fill-current">
                    <rect x="3" y="2" width="3" height="10" />
                    <rect x="8" y="2" width="3" height="10" />
                  </svg>
                </button>
              </div>

              {/* Clickable Bronze-Framed Pixel Minimap */}
              {hud.minimap.length > 0 && (
                <div className="flex flex-col items-end gap-1 pointer-events-auto">
                  <div className="flex items-center gap-1.5 text-[10px] font-pixel-display drop-shadow-[2px_2px_0_#000] tabular-nums">
                    <span className="text-[#f8fafc]">{tf('hud.floorLabel', { floor: hud.floorLabel })}</span>
                    <span aria-hidden="true" className="text-[#94a3b8]">|</span>
                    <span
                      className={
                        hud.roomStatus === 'BOSS'
                          ? 'text-[#ef4444]'
                          : hud.roomStatus === 'DANGER'
                            ? 'text-[#f87171]'
                            : 'text-[#4ade80]'
                      }
                    >
                      {tRoomStatus(hud.roomStatus)}
                    </span>
                  </div>

                  <button
                    onClick={onToggleMap}
                    title={t('hud.openMapTitle')}
                    className="bg-[#090a10]/92 hover:bg-[#141724]/95 border-2 border-[#a87544] shadow-[inset_0_0_0_1px_#261a10,0_0_0_2px_#0c0907,0_6px_14px_rgba(0,0,0,0.8)] p-2.5 cursor-pointer transition-transform active:scale-95 min-w-[116px]"
                  >
                    <MinimapGrid rooms={hud.minimap} />
                  </button>

                  {/* Centered floor index directly beneath minimap (Screenshot 2) */}
                  <div className="w-full flex items-center justify-between px-0.5 text-[9px] font-pixel-display text-[#e2e8f0] drop-shadow-[1px_1px_0_#000] tabular-nums">
                    <span className="text-[8px] font-pixel-ui text-[#94a3b8]">{t('hud.mapHint')}</span>
                    <span>{hud.floorLabel}</span>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* BOTTOM BAR ROW */}
      <div className="flex items-end justify-between gap-4">
        {/* Bottom-Left: Bronze-Framed Active Hero Signature Special Skill Bar */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={onTriggerSkill}
            title={tf('hud.skillTitle', { skill: hud.skillName })}
            className="pixel-frame px-3 py-2 flex items-center gap-2.5 cursor-pointer hover:brightness-110 active:scale-95 transition-transform relative"
          >
            <span className="absolute top-1 left-1 w-1 h-1 bg-[#e2b57e]" aria-hidden="true" />
            <span className="absolute top-1 right-1 w-1 h-1 bg-[#e2b57e]" aria-hidden="true" />
            <span
              className="font-pixel-display text-[9px] whitespace-nowrap drop-shadow-[1px_1px_0_#000]"
              style={{ color: hud.dashCooldownRatio <= 0.01 ? '#fef9c3' : '#cbd5e1' }}
            >
              {hud.skillName.toUpperCase()}
            </span>
            <div className="w-20 h-3 bg-[#150f0d] border-2 border-[#0d0806] overflow-hidden shadow-[inset_0_1px_2px_rgba(0,0,0,0.85)]">
              {hud.skillActiveRatio > 0 ? (
                <div
                  className="h-full bg-gradient-to-b from-[#fef08a] to-[#eab308]"
                  style={{ width: `${Math.round(hud.skillActiveRatio * 100)}%` }}
                />
              ) : (
                <div
                  className="h-full transition-[width] duration-75"
                  style={{
                    width: `${Math.round((1 - hud.dashCooldownRatio) * 100)}%`,
                    backgroundColor: hud.dashCooldownRatio <= 0.01 ? '#4ade80' : hud.heroAccent,
                  }}
                />
              )}
            </div>
            <span className="text-[9px] text-[#fde68a] font-pixel-display whitespace-nowrap drop-shadow-[1px_1px_0_#000]">
              {hud.skillActiveRatio > 0 ? t('hud.active') : keyHint('dash', inputMode)}
            </span>
          </button>
        </div>

        {/* Bottom-Center: Ground Weapon Inspect Strip OR Interact Prompt */}
        <div className="flex flex-col items-center gap-1.5 pointer-events-auto">
          {hud.interactPrompt && (
            <button
              onClick={onInteract}
              className={`pixel-btn px-3.5 py-1.5 text-[10px] font-pixel-display flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                hud.interactPrompt.canAfford === false
                  ? 'bg-[#451a1a] text-[#fca5a5]'
                  : 'bg-[#2a2f3d] hover:bg-[#373e50] text-[#fde047]'
              }`}
            >
              <span className="text-white">{keyHint('interact', inputMode)}</span>
              <span>{hud.interactPrompt.label}</span>
              {hud.interactPrompt.price ? (
                <span className="text-[#facc15] tabular-nums">{hud.interactPrompt.price}G</span>
              ) : null}
            </button>
          )}

          {hud.groundWeapon && (
            <div className="pixel-frame-dark px-4 py-1.5 flex items-center gap-4 text-[11px] font-pixel-display tabular-nums">
              <span className="flex items-center gap-1 text-[#f8fafc]" title={t('stat.dmg')}>
                <span className="text-[#fb923c]">{t('stat.dmg')}</span> {hud.groundWeapon.weapon.damage}
              </span>
              <span className="flex items-center gap-1 text-[#7dd3fc]" title={t('stat.en')}>
                <span className="text-[#38bdf8]">{t('stat.en')}</span> {hud.groundWeapon.weapon.energyCost}
              </span>
              <span className="flex items-center gap-1 text-[#fde047]" title={t('stat.crt')}>
                <span className="text-[#facc15]">{t('stat.crt')}</span> {hud.groundWeapon.weapon.critChance}%
              </span>
              <span className="flex items-center gap-1 text-[#cbd5e1]" title={t('stat.spr')}>
                <span className="text-[#f87171]">{t('stat.spr')}</span> {hud.groundWeapon.weapon.spread}
              </span>
            </div>
          )}
          {hud.mode === 'HUB' && (
            <div className="flex flex-wrap justify-center items-center gap-1.5 pointer-events-auto">
              <button
                onClick={() => onOpenModal('heroes')}
                className="pixel-btn bg-[#312e45] hover:bg-[#413d5c] text-[#fef08a] text-[9px] font-pixel-ui px-2.5 py-1 whitespace-nowrap cursor-pointer"
              >
                {t('hud.btnHeroes')}
              </button>
              <button
                onClick={() => onOpenModal('upgrades')}
                className="pixel-btn bg-[#2b303c] hover:bg-[#3a4152] text-[#f8fafc] text-[9px] font-pixel-ui px-2.5 py-1 whitespace-nowrap cursor-pointer"
              >
                {t('hud.btnUpgrades')}
              </button>
              <button
                onClick={() => onOpenModal('armory')}
                className="pixel-btn bg-[#2b303c] hover:bg-[#3a4152] text-[#f8fafc] text-[9px] font-pixel-ui px-2.5 py-1 whitespace-nowrap cursor-pointer"
              >
                {t('hud.btnArmory')}
              </button>
              <button
                onClick={() => onOpenModal('chronicle')}
                className="pixel-btn bg-[#2b303c] hover:bg-[#3a4152] text-[#cbd5e1] text-[9px] font-pixel-ui px-2.5 py-1 whitespace-nowrap cursor-pointer"
              >
                {t('hud.btnChronicle')}
              </button>
              <button
                onClick={onEnterDungeon}
                className="pixel-btn bg-[#d97706] hover:bg-[#f59e0b] text-[#14110f] text-[9px] font-pixel-display px-2.5 py-1 whitespace-nowrap cursor-pointer"
              >
                {t('hud.btnCryptGate')}
              </button>
            </div>
          )}
        </div>

        {/* M2 relic bar (M2 UI 定稿): bottom-left above the skill bar — 28×28
            .pixelated icons with rarity borders, hover tooltip, +N overflow */}
        {hud.relics.length > 0 && (
          <div className="absolute left-4 bottom-[96px] flex flex-col items-start gap-1 pointer-events-auto">
            <div className="flex items-center gap-1.5">
              {hud.relics.slice(0, 6).map((r) => {
                const color = RELIC_RARITY_COLORS[r.rarity] || '#94a3b8';
                const rarityLabel =
                  lang === 'zh'
                    ? r.rarity === 'legendary'
                      ? '传说'
                      : r.rarity === 'epic'
                        ? '史诗'
                        : r.rarity === 'rare'
                          ? '稀有'
                          : '普通'
                    : r.rarity.toUpperCase();
                return (
                  <div key={r.id} className="relative group">
                    <div
                      className="w-7 h-7 flex items-center justify-center border-2 bg-[#14100c] overflow-hidden"
                      style={{ borderColor: color }}
                    >
                      <img
                        src={`assets/icons/relics/${r.id}.png`}
                        alt={r.name}
                        className="w-full h-full object-cover pixelated"
                        onError={(ev) => {
                          const el = ev.target as HTMLImageElement;
                          el.style.display = 'none';
                          el.nextElementSibling?.classList.remove('hidden');
                        }}
                      />
                      <span
                        className={`hidden text-[10px] font-pixel-display`}
                        style={{ color }}
                      >
                        {r.name.slice(0, 1)}
                      </span>
                    </div>
                    {/* hover tooltip — dark bronze */}
                    <div className="hidden group-hover:block absolute bottom-full mb-2 left-0 z-30 w-52 pixel-frame-dark px-3 py-2">
                      <div className="font-pixel-display text-[10px] text-[#e2c9a0]">
                        {r.name}
                        {r.stacks > 1 ? ` ×${r.stacks}` : ''}
                      </div>
                      <div className="text-[8px] font-pixel-display mt-0.5" style={{ color }}>
                        {rarityLabel}
                      </div>
                      <p className="text-[9px] text-[#cbd5e1] mt-1 leading-relaxed">{r.desc}</p>
                    </div>
                  </div>
                );
              })}
              {hud.relics.length > 6 && (
                <span className="w-7 h-7 flex items-center justify-center text-[10px] font-pixel-display text-[#94a3b8] bg-[#14100c] border-2 border-[#2c3040]">
                  +{hud.relics.length - 6}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Bottom-Right: Equipped Weapons (Screenshot 1 Oversized Gold & Slate Square RPG Cards; compact in Hub) */}
        <div className="flex items-end gap-2.5 pointer-events-auto shrink-0">
          {hud.weapons.map((w, idx) => {
            const active = idx === hud.activeWeaponIdx;
            const iconUrl = getWeaponIconDataUrl(w.id);
            const isHub = hud.mode === 'HUB';
            const wName = tWeapon(w).name;
            return (
              <button
                key={`${w.id}-${idx}`}
                onClick={() => onSwapWeapon(idx)}
                className="flex flex-col items-center gap-1 cursor-pointer group"
                title={tf('hud.weaponTitle', { name: wName, cost: w.energyCost, slot: idx + 1 })}
              >
                <div
                  className={`relative ${
                    isHub ? 'w-[64px] h-[56px] px-1.5 py-1' : 'w-[88px] h-[80px] px-2 py-1.5'
                  } flex flex-col items-center justify-center transition-transform ${
                    active
                      ? 'weapon-slot-active -translate-y-1'
                      : 'weapon-slot-idle opacity-90 group-hover:opacity-100 group-hover:-translate-y-0.5'
                  }`}
                >
                  <span className="absolute top-1 left-1.5 text-[8px] font-pixel-display text-[#cbd5e1]/80">
                    {idx + 1}
                  </span>
                  <span className="absolute top-1 right-1.5 text-[8px] font-pixel-display text-[#38bdf8] tabular-nums">
                    {w.energyCost}
                  </span>
                  <img
                    src={iconUrl}
                    alt={wName}
                    className={`${
                      isHub ? 'h-8 max-w-[48px]' : 'h-11 max-w-[70px]'
                    } w-auto object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.85)] mt-1 pixelated`}
                  />
                </div>
                <span
                  className={`${
                    isHub ? 'text-[8px] max-w-[72px]' : 'text-[9px] max-w-[100px]'
                  } font-pixel-display uppercase tracking-wide truncate drop-shadow-[2px_2px_0_#000]`}
                  style={{ color: active ? '#ffffff' : RARITY_COLORS[w.rarity] }}
                >
                  {wName}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/**
 * V1-Exploration-Loop: 事件房 / 圣像房 / 熔炉房 / 精英房的地图色标与字形
 * （MinimapGrid 与全屏 [M] 地图图例同源，图例完备性由
 * tests/vol1.explore.test.ts 校验）。精英房是战斗房底色 + ★ 星标。
 */
export const MAP_ROOM_MARKS: Record<'event' | 'shrine' | 'forge' | 'elite', { fill: string; glyph: string }> = {
  event: { fill: '#b45309', glyph: '?' },
  shrine: { fill: '#0e7490', glyph: 'A' },
  forge: { fill: '#7c2d12', glyph: 'F' },
  elite: { fill: '#fde047', glyph: '★' },
};

export const MinimapGrid: React.FC<{ rooms: HudSnapshot['minimap']; scale?: number }> = ({
  rooms,
  scale = 1,
}) => {
  const cell = Math.round(15 * scale);
  const gap = Math.round(5 * scale);
  const step = cell + gap;
  const pad = Math.round(5 * scale);

  const maxGx = Math.max(0, ...rooms.map((r) => r.gx));
  const maxGy = Math.max(0, ...rooms.map((r) => r.gy));
  const width = (maxGx + 1) * step - gap + pad * 2;
  const height = (maxGy + 1) * step - gap + pad * 2;

  return (
    <svg width={width} height={height} className="block mx-auto">
      {rooms.map((r) =>
        r.connections.map((c, idx) => (
          <line
            key={`${r.id}-c-${idx}`}
            x1={pad + r.gx * step + cell / 2}
            y1={pad + r.gy * step + cell / 2}
            x2={pad + c.gx * step + cell / 2}
            y2={pad + c.gy * step + cell / 2}
            stroke="#64748b"
            strokeWidth={Math.max(3, Math.round(3 * scale))}
          />
        ))
      )}

      {rooms.map((r) => {
        const x = pad + r.gx * step;
        const y = pad + r.gy * step;
        let fill = '#475569';
        if (r.type === 'boss') fill = r.current ? '#451218' : '#311116';
        else if (r.current) fill = '#64748b';
        else if (r.type === 'start') fill = '#3b6e52';
        else if (r.type === 'treasure') fill = '#9a6b1f';
        else if (r.type === 'merchant') fill = '#6d28d9';
        else if (r.type === 'portal') fill = '#0369a1';
        else if (r.type === 'event') fill = MAP_ROOM_MARKS.event.fill;
        else if (r.type === 'shrine') fill = MAP_ROOM_MARKS.shrine.fill;
        else if (r.type === 'forge') fill = MAP_ROOM_MARKS.forge.fill;
        else if (r.cleared) fill = '#64748b';

        const strokeCol = r.current ? '#f8fafc' : r.type === 'boss' ? '#ef4444' : '#94a3b8';

        const label =
          r.current
            ? 'P'
            : r.type === 'boss'
              ? 'B'
              : r.type === 'treasure'
                ? 'T'
                : r.type === 'merchant'
                  ? '$'
                  : r.type === 'portal'
                    ? 'E'
                    : r.type === 'start'
                      ? 'S'
                      : r.type === 'event'
                        ? MAP_ROOM_MARKS.event.glyph
                        : r.type === 'shrine'
                          ? MAP_ROOM_MARKS.shrine.glyph
                          : r.type === 'forge'
                            ? MAP_ROOM_MARKS.forge.glyph
                            : '';

        return (
          <g key={r.id}>
            <rect
              x={x}
              y={y}
              width={cell}
              height={cell}
              fill={fill}
              stroke={strokeCol}
              strokeWidth={r.current ? Math.max(2, scale * 1.4) : Math.max(1.2, scale * 0.9)}
            />

            {/* Crisp Pixel Crimson Boss Skull Icon inside Boss Rooms (Screenshot 2) */}
            {r.type === 'boss' && (
              <g transform={`translate(${x + cell * 0.16}, ${y + cell * 0.14}) scale(${(cell * 0.68) / 10})`}>
                <rect x="2" y="1" width="6" height="5" fill="#ef4444" />
                <rect x="1" y="2" width="8" height="4" fill="#f87171" />
                <rect x="2" y="6" width="6" height="2" fill="#ef4444" />
                <rect x="3" y="8" width="4" height="1.5" fill="#dc2626" />
                <rect x="2.5" y="3.2" width="1.8" height="1.8" fill="#14090b" />
                <rect x="5.7" y="3.2" width="1.8" height="1.8" fill="#14090b" />
                <rect x="4.5" y="5.5" width="1" height="1" fill="#14090b" />
              </g>
            )}

            {/* Current Player Marker Dot when compact */}
            {scale < 1.5 && r.current && r.type !== 'boss' && (
              <rect
                x={x + cell / 2 - 2}
                y={y + cell / 2 - 2}
                width={4}
                height={4}
                fill="#fde047"
              />
            )}

            {/* Treasure Chest Pip */}
            {scale < 1.5 && r.type === 'treasure' && !r.current && (
              <rect x={x + 4} y={y + 5} width={cell - 8} height={cell - 10} fill="#fde047" />
            )}

            {/* V1-Exploration-Loop: 精英房 ★ 星标（两个缩放档都显示） */}
            {r.elite && (
              <text
                x={x + cell - 2}
                y={y + 7}
                textAnchor="end"
                fill={MAP_ROOM_MARKS.elite.fill}
                style={{ fontFamily: "'Press Start 2P', 'PingFang SC', monospace", fontSize: Math.max(7, Math.round(8 * Math.min(1.4, scale))) }}
              >
                {MAP_ROOM_MARKS.elite.glyph}
              </text>
            )}

            {/* Large Map Labels */}
            {scale >= 1.5 && label && r.type !== 'boss' && (
              <text
                x={x + cell / 2}
                y={y + cell / 2 + 4}
                textAnchor="middle"
                fill="#f8fafc"
                style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '10px' }}
              >
                {label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
};
