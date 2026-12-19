/**
 * IRONCRYPT — story data aggregation & pure helpers (M1).
 *
 * Aggregates the content modules jackey authors (mainScripts / fragments /
 * events / heroQuests) and exposes the pure functions the engine and tests
 * consume: `resolveEnding`, `bossDefeated`, trigger lookups and choice-flag
 * application.
 *
 * Keep this file logic-only: no DOM, no engine imports.
 */

import type { EndingId, StoryBossId, StoryChoice, StoryFlags, StoryScript, StoryTrigger } from './types';
import { MAIN_SCRIPTS } from './mainScripts';

/* ------------------------------------------------------------------ */
/* Script registry                                                     */
/* ------------------------------------------------------------------ */

/** All known scripts by id (main line for M1; events/hero quests join in M2). */
export const STORY_SCRIPTS: Record<string, StoryScript> = { ...MAIN_SCRIPTS };

export function getScript(id: string): StoryScript | undefined {
  return STORY_SCRIPTS[id];
}

/** All script ids bound to a given trigger, in registry order. */
export function scriptsForTrigger(trigger: StoryTrigger): StoryScript[] {
  return Object.values(STORY_SCRIPTS).filter((s) => s.trigger === trigger);
}

/* ------------------------------------------------------------------ */
/* Boss progress (single source of truth: MetaProgress.bossesDefeated) */
/* ------------------------------------------------------------------ */

/** Story boss id → canonical name stored in MetaProgress.bossesDefeated. */
export const BOSS_STORY_NAMES: Record<StoryBossId, string> = {
  boss_warden: 'THE IRON WARDEN',
  boss_archlich: 'CRYO ARCHLICH',
  boss_overlord: 'CRIMSON OVERLORD',
  boss_abyss_echo: 'ABYSS ECHO', // hidden boss, lands in M3
};

export function bossDefeated(
  meta: Pick<Record<'bossesDefeated', string[]>, 'bossesDefeated'>,
  boss: StoryBossId,
): boolean {
  return meta.bossesDefeated.includes(BOSS_STORY_NAMES[boss]);
}

/* ------------------------------------------------------------------ */
/* Ending resolution — order: abyss → hero → tragic → redemption       */
/* ------------------------------------------------------------------ */

/**
 * Input to resolveEnding. `abyssEchoDefeated` is derived from
 * `bossDefeated(meta, 'boss_abyss_echo')` by the caller (engine) so the
 * pure function stays serializable and trivially testable.
 */
export type EndingEvalFlags = StoryFlags & { abyssEchoDefeated?: boolean };

/**
 * Decide which of the four endings plays after the final boss.
 *
 * Order (docs §3.3): abyss → hero → tragic → redemption.
 *  - abyss:      hasBeacon && abyssEchoDefeated && crimsonPact (hidden)
 *  - hero:       hasBeacon && fragments >= 6
 *  - tragic:     hasBeacon && fragments < 6
 *  - redemption: !hasBeacon && hasDarianBlessing
 *
 * Defensive fallback: if the beacon choice somehow never ran (corrupted
 * save), redemption is the least-lossy ending.
 */
export function resolveEnding(flags: EndingEvalFlags): EndingId {
  if (flags.hasBeacon) {
    if (flags.abyssEchoDefeated && flags.crimsonPact) return 'abyss';
    return flags.fragments.length >= 6 ? 'hero' : 'tragic';
  }
  return 'redemption';
}

/**
 * V3-A: resolve the ending for a live meta — the exact call the engine/App
 * make after the Act 29 `boss_overlord` kill: abyssEchoDefeated is derived
 * from `bossesDefeated` (the hidden-boss registry canonical name), the rest
 * from the persisted storyFlags. Pure, testable, no engine import.
 */
export function resolveEndingForMeta(
  meta: Pick<Record<'bossesDefeated', string[]>, 'bossesDefeated'> & {
    storyFlags: StoryFlags;
  },
): EndingId {
  return resolveEnding({
    ...meta.storyFlags,
    abyssEchoDefeated: bossDefeated(meta, 'boss_abyss_echo'),
  });
}

/* ------------------------------------------------------------------ */
/* Choice application                                                  */
/* ------------------------------------------------------------------ */

/** Whitelisted boolean story flags a choice `set` may write. */
const CHOICE_FLAG_KEYS = ['hasBeacon', 'hasDarianBlessing', 'crimsonPact'] as const;

/**
 * Apply a story choice's `set` block to a mutable flags object.
 * Unknown keys are ignored (guards against data/shape drift), and
 * `false` values win over stale `true` so choice pairs stay consistent.
 */
export function applyChoiceSet(flags: StoryFlags, choice: StoryChoice): StoryFlags {
  const out: StoryFlags = { ...flags, fragments: [...flags.fragments] };
  for (const [key, value] of Object.entries(choice.set ?? {})) {
    if ((CHOICE_FLAG_KEYS as readonly string[]).includes(key) && typeof value === 'boolean') {
      (out as unknown as Record<string, boolean>)[key] = value;
    }
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Fragments & codex unlocks (data lives in fragments.ts)              */
/* ------------------------------------------------------------------ */

export {
  FRAGMENTS,
  FRAGMENT_BY_ID,
  CODEX_WORLDVIEW,
  CODEX_CHRONICLE,
  CODEX_BESTIARY,
  CODEX_MIRANDA_LOG,
  CODEX_META,
} from './fragments';
export type { FragmentDef, FragmentId, CodexEntry } from './fragments';
