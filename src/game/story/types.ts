/**
 * IRONCRYPT — canonical story/narrative type definitions.
 *
 * Single source of truth for story type shapes (bigger's M1 architecture
 * contract). Field shapes mirror the ones originally declared inline in
 * `mainScripts.ts` / `fragments.ts`; those files now import from here.
 *
 * NOTE for content authors: keep StoryLine/StoryScript shapes unchanged when
 * adding scripts — extend via optional fields only.
 */

import type { LanguageCode } from '../i18n';

export type { LanguageCode };

/** Inline localized text: zh + en required, other languages optional (fallback en). */
export type LocalizedText = { zh: string; en: string } & Partial<Record<LanguageCode, string>>;

export type EndingId = 'hero' | 'tragic' | 'redemption' | 'abyss';

/**
 * Persistent story flags (meta v3).
 *
 * Boss kill progress (darian / archlich / overlord / abyss echo) is
 * intentionally NOT stored here — `MetaProgress.bossesDefeated` is the single
 * source of truth; use `bossDefeated()` / `resolveEnding()` helpers in
 * `storyData.ts` instead of double-writing.
 */
export interface StoryFlags {
  fragments: string[]; // 'F1'..'F6'
  hasBeacon: boolean;
  hasDarianBlessing: boolean;
  crimsonPact: boolean; // hidden-ending prerequisite (event rooms / hidden floor)
  /** Clue ids gathered from event-room 'clue' effects (crimsonPact pre-wiring). */
  clues: string[];
}

export const DEFAULT_STORY_FLAGS: StoryFlags = {
  fragments: [],
  hasBeacon: false,
  hasDarianBlessing: false,
  crimsonPact: false,
  clues: [],
};

export type StoryTrigger =
  | 'prologue'
  | 'act-intro'
  | 'boss-intro'
  | 'boss-outro'
  | 'beacon-choice'
  | 'ending'
  | 'hub-interlude'
  | 'hero-quest'
  | 'event';

export interface StoryLine {
  speaker?: string;
  speakerName?: LocalizedText;
  portrait?: string; // SD art key under public/assets/story/, falls back to sprite
  side?: 'left' | 'right' | 'center' | 'narrator';
  /** Cutscene background key (SD asset list, docs §7): cg_prologue_mountain … */
  bg?: string;
  text: LocalizedText;
  /** 'shake' | 'flash' | 'sfx:xxx' | 'bgm:xxx' | 'bg:<key>' — string by design (data-driven). */
  effect?: string;
}

export interface StoryChoice {
  id: string;
  text: LocalizedText;
  /** Gate a choice behind story flags (evaluated when the prompt opens). */
  requires?: (flags: StoryFlags) => boolean;
  /** Applied to StoryFlags when chosen. Known keys only; unknown keys are ignored. */
  set?: Record<string, boolean | number | string>;
}

export interface StoryScript {
  id: string; // 'prologue' | 'act1-intro' | 'boss-warden-outro' | …
  trigger: StoryTrigger;
  once?: boolean; // default true: skip if already seen
  skippable?: boolean; // default true; choice prompts are not skippable
  lines: StoryLine[];
  choice?: StoryChoice[]; // shown after the last line; result written into flags
  /** Ending scripts are selected by resolveEnding(flags). */
  endingId?: EndingId;
  /** Optional follow-up script id, queued after this one finishes. */
  next?: string;
}

/** Canonical Boss ids used by story triggers (mapped to bossesDefeated names). */
export type StoryBossId = 'boss_warden' | 'boss_archlich' | 'boss_overlord' | 'boss_abyss_echo';

/** Input to resolveEnding (see storyData.ts): flags + hidden-boss kill state. */
export type EndingEvalFlags = StoryFlags & { abyssEchoDefeated?: boolean };
