/**
 * IRONCRYPT — story overlay UI strings (M1).
 *
 * Deliberately separate from src/game/i18n.ts (bigger's contract: don't grow
 * the 1500-line UI dictionary with narrative-system keys). Story *content*
 * (scripts/fragments/events) ships inline zh/en in its data modules and does
 * NOT go through this file.
 *
 * M1: en/zh authored; ja/ko/es fall back to en until the localization pass.
 */

import type { LanguageCode } from '../i18n';

type StoryUiStrings = Record<string, string>;

const EN: StoryUiStrings = {
  'story.ui.skip': 'Skip',
  'story.ui.skipHint': 'Hold to skip',
  'story.ui.history': 'History',
  'story.ui.auto': 'Auto',
  'story.ui.continue': 'Continue',
  'story.ui.close': 'Close',
  'story.ui.choose': 'Choose',
  'story.ui.retry': 'Retry',
  'story.ui.speaker.unknown': '???',
};

const ZH: StoryUiStrings = {
  'story.ui.skip': '跳过',
  'story.ui.skipHint': '长按跳过',
  'story.ui.history': '记录',
  'story.ui.auto': '自动',
  'story.ui.continue': '继续',
  'story.ui.close': '关闭',
  'story.ui.choose': '选择',
  'story.ui.retry': '重试',
  'story.ui.speaker.unknown': '？？？',
};

const STRINGS: Partial<Record<LanguageCode, StoryUiStrings>> = {
  en: EN,
  zh: ZH,
  // ja / ko / es fall back to en until the localization pass (docs §1).
};

/** Look up a story-UI string; falls back to en, then to the key itself. */
export function tStory(key: string, lang: LanguageCode): string {
  return STRINGS[lang]?.[key] ?? EN[key] ?? key;
}
