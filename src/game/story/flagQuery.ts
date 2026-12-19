/**
 * IRONCRYPT — story flag query (V1-B · work1).
 *
 * Single source of truth for `requiresFlag` resolution, shared by:
 *   - `cutscene/director.ts` `choiceRequiresMet` (act cutscene choices);
 *   - campaign event-room choices (`engine.campaignEventForRoom` filtering);
 *   - the vol-1 loot table (`vol1LootTable.ts` `requiresFlag` entries).
 *
 * Lookup order (docs v2.2 + vol-1 loot contract §旗标契约):
 *   1. `ariaSaved` / `throneOffer`          → campaign meta v4 fields
 *   2. `hasBeacon` / `hasDarianBlessing` / `crimsonPact` → StoryFlags booleans
 *   3. `fragment_F*`                        → StoryFlags.fragments[]
 *   4. `clue_*`                             → StoryFlags.clues[]
 *   5. `key_*`                              → meta.inventory.keyItems (V1-B:
 *      key items live in the bag; each acquisition ALSO mirrors its
 *      `storyFlagKey` into `clues[]`, so the fallback branch keeps working
 *      even for callers that only read flags)
 *   6. fallback                             → fragments[] / clues[] / keyItems[]
 *
 * Pure meta read — no side effects, no engine dependency (unit-testable).
 */

import type { MetaProgress } from '../types';

const CAMPAIGN_FLAG_KEYS: ReadonlySet<string> = new Set(['ariaSaved', 'throneOffer']);
const STORY_BOOL_KEYS = ['hasBeacon', 'hasDarianBlessing', 'crimsonPact'] as const;

/**
 * True when the player currently satisfies `flag`.
 * Unknown keys resolve through the generic flag-bag fallback (→ false).
 */
export function storyFlagMet(meta: MetaProgress, flag: string): boolean {
  if (CAMPAIGN_FLAG_KEYS.has(flag)) {
    return flag === 'ariaSaved' ? meta.ariaSaved === true : meta.throneOffer !== 'none';
  }
  if ((STORY_BOOL_KEYS as readonly string[]).includes(flag)) {
    return meta.storyFlags[flag as (typeof STORY_BOOL_KEYS)[number]] === true;
  }
  if (flag.startsWith('fragment_')) {
    return meta.storyFlags.fragments.includes(flag.slice('fragment_'.length));
  }
  if (flag.startsWith('clue_')) {
    return meta.storyFlags.clues.includes(flag);
  }
  if (flag.startsWith('key_')) {
    // Bag ids (`key_darian_signet`) AND mirrored storyFlagKeys
    // (`key_otto_bronze` ← item `key_otto_bronze_key`) both resolve.
    return (
      (meta.inventory?.keyItems ?? []).includes(flag) ||
      meta.storyFlags.clues.includes(flag)
    );
  }
  return (
    meta.storyFlags.fragments.includes(flag) ||
    meta.storyFlags.clues.includes(flag) ||
    (meta.inventory?.keyItems ?? []).includes(flag)
  );
}

/**
 * V3-A: Act 27 hidden rift gate (回声之间). Authored story gate (act27 ev
 * text): the abyss-echo door only opens for a crimson-pact bearer carrying
 * ≥4 archive fragments. Acts 14 / 24 rifts are unconditional (跳过仍可推进，
 * 主线零阻塞). Pure meta read — engine checks this before spawning the
 * `portal_hidden` prop for the act.
 */
export function hiddenRiftOpen(act: number, meta: MetaProgress): boolean {
  if (act === 27) {
    return (
      storyFlagMet(meta, 'crimsonPact') && meta.storyFlags.fragments.length >= 4
    );
  }
  return true;
}
