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
