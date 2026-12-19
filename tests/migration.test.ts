/** v1/v2 → v3 save migration compatibility tests. */
import type { MetaProgress } from "../src/game/types";
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_META, normalizeStoryFields } from '../src/game/data';

test('normalizeStoryFields — v2 save (no story keys) gets neutral defaults, keeps v2 progress', () => {
  const n = normalizeStoryFields({} as unknown as Partial<MetaProgress>);
  assert.equal(n.storyFlags.hasBeacon, false);
  assert.deepEqual(n.storyFlags.fragments, []);
  assert.deepEqual(n.seenScripts, []);
  assert.equal(n.oathLevel, 0);
  for (const id of Object.keys(n.heroQuestStage)) assert.equal(n.heroQuestStage[id as keyof typeof n.heroQuestStage], 0);
});

test('normalizeStoryFields — partial v3 save keeps existing values', () => {
  const n = normalizeStoryFields({
    storyFlags: { fragments: ['F1', 'F2'], hasBeacon: true } as Partial<MetaProgress>['storyFlags'],
    seenScripts: ['prologue', 'act1-intro', 42 as never],
    seenEndings: ['hero', 'bogus' as never],
    codexUnlocked: ['worldview'],
    heroQuestStage: { iron_knight: 2, bogus: 9 as never },
    oathLevel: 3,
  } as unknown as Partial<MetaProgress>);
  assert.deepEqual(n.storyFlags.fragments, ['F1', 'F2']);
  assert.equal(n.storyFlags.hasBeacon, true);
  assert.equal(n.storyFlags.crimsonPact, false);
  assert.deepEqual(n.seenScripts, ['prologue', 'act1-intro']);
  assert.deepEqual(n.seenEndings, ['hero']);
  assert.equal(n.heroQuestStage.iron_knight, 2);
  assert.equal(n.oathLevel, 3);
});

test('normalizeStoryFields — out-of-range values are clamped', () => {
  const n = normalizeStoryFields({ heroQuestStage: { iron_knight: 99 }, oathLevel: -4 } as unknown as Partial<MetaProgress>);
  assert.equal(n.heroQuestStage.iron_knight, 3);
  assert.equal(n.oathLevel, 0);
});

test('DEFAULT_META carries schemaVersion 4 (ironcrypt_meta_v4) and playtime counter', () => {
  assert.equal(DEFAULT_META.schemaVersion, 4);
  assert.equal(DEFAULT_META.totalPlaySeconds, 0);
});
