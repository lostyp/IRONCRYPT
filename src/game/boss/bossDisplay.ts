/**
 * IRONCRYPT V3-A — boss display names (localized, zh/en).
 *
 * The boss catalog stores canonical ENGLISH names (`'THE PALE MARE'`,
 * `'CRIMSON OVERLORD'`…). Those are the single source of truth for
 * `meta.bossesDefeated` and `tBossByName` — but the in-fight HP bar and the
 * boss-intro card must show the LOCALIZED name (中文模式不再恒显英文).
 *
 * Resolution order (engine-side):
 *   1. `tBossByName(canonical)` — 5-language locales for the 3 story bosses
 *      (boss_warden / boss_archlich / boss_overlord);
 *   2. `bossDisplayName(catalogKey)` — this module: the ActBundle
 *      `boss.name` LocalizedText for every act boss (id == catalog key),
 *      plus the three hidden bosses (whose bundle scripts carry the names).
 *
 * Pure data lookup — no DOM, no engine import.
 */

import type { LocalizedText } from '../story/types';
import { ACT_BUNDLES } from '../story/acts';
import { bossEntry, bossPhaseTicks } from './bossCatalog';

/**
 * Hidden bosses have no `ActBundle.boss` entry — their localized names are
 * pinned here (matching the hiddenIntro P1 speaker names exactly).
 */
const HIDDEN_NAME_LOCALES: Record<string, LocalizedText> = {
  boss_pale_mirror: { zh: '霜镜女妖·白魇', en: 'THE PALE MARE' },
  boss_oathbroken: { zh: '残誓骑士·加雷斯', en: 'GARETH, THE OATHBROKEN KNIGHT' },
  boss_abyss_echo: { zh: '深渊回响', en: 'THE ABYSS ECHO' },
};

/** Catalog key → bundle boss id lookup (built once). */
const NAME_BY_BOSS_KEY: Record<string, LocalizedText> = (() => {
  const out: Record<string, LocalizedText> = { ...HIDDEN_NAME_LOCALES };
  for (const bundle of ACT_BUNDLES) {
    if (bundle.boss?.id && !(bundle.boss.id in out)) {
      out[bundle.boss.id] = bundle.boss.name;
    }
  }
  return out;
})();

/** Localized display name for a boss catalog key, or undefined (fallback). */
export function bossDisplayName(bossKey: string | undefined | null): LocalizedText | undefined {
  if (!bossKey) return undefined;
  return NAME_BY_BOSS_KEY[bossKey];
}

/** Language-picked display name (falls back to `fallbackName` when unmapped). */
export function bossDisplayText(
  bossKey: string | undefined | null,
  lang: 'zh' | 'en',
  fallbackName: string,
): string {
  const loc = bossDisplayName(bossKey);
  if (!loc) return fallbackName;
  return lang === 'zh' ? loc.zh : loc.en;
}

/* ------------------------------------------------------------------ */
/* V1-Boss-And-Build-Polish — 多阶段血条 HUD 信息                        */
/* ------------------------------------------------------------------ */

/** 汉字序数（阶段副标题用；卷一 Boss 最多 3 相位，超出兜底数字）。 */
const ZH_PHASE_NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'] as const;

/** `bossPhaseHudInfo` 的返回：当前阶段 + 总阶段数 + 紧凑双语副标题 + 切换阈值。 */
export interface BossPhaseHudInfo {
  /** 当前相位下标（0 起，随 hpFraction 实时变化）。 */
  phaseIndex: number;
  /** 总相位数（= catalog phases.length）。 */
  phaseTotal: number;
  /** 紧凑双语副标题（zh: `二阶段 · 裂盾狂怒` / en: `PHASE 2 · Oath-Lock Fury`）。 */
  phaseLabel: string;
  /** 非零阶段切换阈值（maxHp 分数，升序，如 [0.3, 0.66]）。 */
  thresholds: number[];
}

/**
 * 卷一 Boss 血条 HUD 信息推导（纯函数，零 DOM/引擎依赖）。
 *
 * 输入 catalog key + 当前血量分数 + 语言，输出当前相位下标 / 总相位数 /
 * 双语阶段副标题 / 升序非零切换阈值。未知 key 或非法输入返回 `null`
 * （HUD 侧隐藏阶段副标题，维持旧渲染）。
 *
 * 引擎只在**卷一**（volume 'catacombs'）Boss 战调用本函数——卷二/三
 * Boss HUD 维持原样（红线：绝不触碰卷二/卷三逻辑与数据）。
 */
export function bossPhaseHudInfo(
  bossKey: string | undefined | null,
  hpFraction: number,
  lang: 'zh' | 'en',
): BossPhaseHudInfo | null {
  const entry = bossEntry(bossKey);
  if (!entry || entry.phases.length === 0) return null;

  // 钳制血量分数到 [0, 1]，再沿 catalog 相位带定位（与 bossPhaseAt 同一带判定）。
  // 非法值：NaN / -∞ 视为 0（末相位），+∞ 视为满血（相位 0）。
  const hp = Number.isFinite(hpFraction)
    ? Math.min(1, Math.max(0, hpFraction))
    : hpFraction > 0
      ? 1
      : 0;
  let phaseIndex = entry.phases.length - 1;
  for (let i = 0; i < entry.phases.length; i++) {
    if (hp > entry.phases[i].untilHpPct) {
      phaseIndex = i;
      break;
    }
  }

  const phaseNo = phaseIndex + 1;
  const label = entry.phases[phaseIndex].label;
  const phaseLabel =
    lang === 'zh'
      ? `${ZH_PHASE_NUM[Math.min(phaseNo - 1, ZH_PHASE_NUM.length - 1)]}阶段 · ${label.zh}`
      : `PHASE ${phaseNo} · ${label.en}`;

  return {
    phaseIndex,
    phaseTotal: entry.phases.length,
    phaseLabel,
    thresholds: bossPhaseTicks(entry),
  };
}
