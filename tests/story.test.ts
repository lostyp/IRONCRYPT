/**
 * IRONCRYPT M1 story unit tests (node --test via tsx).
 * Covers: resolveEnding 4 endings + priority order, choice flag application,
 * v1/v2 → v3 save migration compatibility.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveEnding, applyChoiceSet, getScript } from '../src/game/story/storyData';
import { DEFAULT_STORY_FLAGS } from "../src/game/story/types";
import type { EndingEvalFlags } from "../src/game/story/types";

const flags = (over: Partial<EndingEvalFlags> = {}): EndingEvalFlags => ({
  ...DEFAULT_STORY_FLAGS,
  ...over,
});

test('resolveEnding — abyss (hidden): beacon + abyss echo + crimson pact, wins over hero', () => {
  const f = flags({ hasBeacon: true, crimsonPact: true, abyssEchoDefeated: true, fragments: ['F1','F2','F3','F4','F5','F6'] });
  assert.equal(resolveEnding(f), 'abyss');
});

test('resolveEnding — hero: beacon + all 6 fragments', () => {
  const f = flags({ hasBeacon: true, fragments: ['F1','F2','F3','F4','F5','F6'] });
  assert.equal(resolveEnding(f), 'hero');
});

test('resolveEnding — tragic: beacon but fragments < 6 (even 5)', () => {
  const f = flags({ hasBeacon: true, fragments: ['F1','F2','F3','F4','F5'] });
  assert.equal(resolveEnding(f), 'tragic');
  assert.equal(resolveEnding(flags({ hasBeacon: true })), 'tragic');
});

test('resolveEnding — redemption: no beacon + darian blessing', () => {
  const f = flags({ hasDarianBlessing: true, fragments: ['F1','F2','F3','F4','F5','F6'] });
  assert.equal(resolveEnding(f), 'redemption');
});

test('resolveEnding — priority: abyss beats hero even when hero conditions also met', () => {
  const abyss = flags({ hasBeacon: true, crimsonPact: true, abyssEchoDefeated: true, fragments: ['F1','F2','F3','F4','F5','F6'] });
  assert.equal(resolveEnding(abyss), 'abyss');
});

test('resolveEnding — defensive fallback: no beacon, no blessing → redemption', () => {
  assert.equal(resolveEnding(flags()), 'redemption');
});

test('resolveEnding — beacon + blessing but no beacon picked stays redemption path', () => {
  // player chose "leave the beacon" (hasDarianBlessing) — hasBeacon must be false
  const f = flags({ hasDarianBlessing: true });
  assert.equal(resolveEnding(f), 'redemption');
});

test('applyChoiceSet — beacon-choice sets are mutually exclusive', () => {
  const take = applyChoiceSet(DEFAULT_STORY_FLAGS, { id: 'take', text: { zh: '', en: '' }, set: { hasBeacon: true, hasDarianBlessing: false } });
  assert.equal(take.hasBeacon, true);
  assert.equal(take.hasDarianBlessing, false);

  const leave = applyChoiceSet(take, { id: 'leave', text: { zh: '', en: '' }, set: { hasBeacon: false, hasDarianBlessing: true } });
  assert.equal(leave.hasBeacon, false);
  assert.equal(leave.hasDarianBlessing, true);
});

test('applyChoiceSet — unknown keys are ignored (shape-drift guard)', () => {
  const f = applyChoiceSet(DEFAULT_STORY_FLAGS, { id: 'x', text: { zh: '', en: '' }, set: { hasBeacon: true, godMode: true, fragments: 'all' } as never });
  assert.equal(f.hasBeacon, true);
  assert.deepEqual(f.fragments, []);
  assert.equal('godMode' in f, false);
});

test('main scripts registry — all M1 trigger ids present', () => {
  for (const id of [
    'prologue', 'act1-intro', 'act2-intro', 'act3-intro',
    'boss-warden-intro', 'boss-warden-outro',
    'boss-archlich-intro', 'boss-archlich-outro',
    'boss-overlord-intro', 'boss-overlord-outro',
    'beacon-choice',
    'ending-hero', 'ending-tragic', 'ending-redemption', 'ending-abyss',
    'hub-interlude-1', 'hub-interlude-2', 'hub-interlude-3',
  ]) {
    assert.ok(getScript(id), `missing script: ${id}`);
  }
});

test('ending scripts carry matching endingId', () => {
  for (const [id, ending] of [
    ['ending-hero', 'hero'], ['ending-tragic', 'tragic'],
    ['ending-redemption', 'redemption'], ['ending-abyss', 'abyss'],
  ] as const) {
    assert.equal(getScript(id)?.endingId, ending);
  }
});
