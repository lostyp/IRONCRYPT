/**
 * IRONCRYPT M1 — trigger pipeline integration test.
 * Proves gameBus events drive the StoryManager end-to-end (no DOM).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TypedEventBus, GameEventMap } from '../src/game/events/gameBus';
import { StoryManager } from '../src/game/story/storyManager';
import type { MetaProgress } from '../src/game/types';
import { DEFAULT_META } from '../src/game/data';

function walkUntilChoiceOrDone(manager: StoryManager, max = 60): void {
  for (let i = 0; i < max; i++) {
    const st = manager.getState();
    if (!st.activeScript) return;
    if (st.phase === 'choice') return;
    manager.advance();
  }
}

function makeManager() {
  const bus = new TypedEventBus<GameEventMap>();
  let meta: MetaProgress = structuredClone(DEFAULT_META);
  const pauses: string[] = [];
  const manager = new StoryManager({
    getMeta: () => meta,
    commitMeta: (next) => { meta = next as MetaProgress; },
    requirePause: (p) => { if (p) pauses.push('story'); else pauses.pop(); },
    bus,
    lang: 'zh',
  });
  return { bus, manager, getMeta: () => meta, meta, pauses };
}

test('prologue → floor:entered act1-intro queued until prologue finishes', () => {
  const { bus, manager, getMeta, meta } = makeManager();
  manager.bindBus(bus, { requirePause: () => {} });

  manager.maybeTrigger('prologue'); // explicit first-start call
  assert.equal(manager.getState().activeScript?.id, 'prologue');

  bus.emit('floor:entered', { floorId: '1-1', act: 1 }); // blocked → queued
  assert.equal(manager.getState().activeScript?.id, 'prologue');

  // walk all prologue lines to the end (no choices → finishes)
  const prologue = manager.getState().activeScript!;
  for (let i = 0; i < prologue.lines.length; i++) manager.advance();
  assert.equal(manager.getState().activeScript?.id, 'act1-intro');
  assert.ok(getMeta().seenScripts.includes('prologue'));
});

test('act intro does not replay on next floor:entered (once semantics)', () => {
  const { bus, manager } = makeManager();
  manager.bindBus(bus, { requirePause: () => {} });
  bus.emit('floor:entered', { floorId: '1-1', act: 1 });
  const s = manager.getState().activeScript!;
  for (let i = 0; i < s.lines.length; i++) manager.advance();
  bus.emit('floor:entered', { floorId: '1-1', act: 1 });
  assert.equal(manager.getState().activeScript, null);
});

test('boss:defeated triggers outro; hub:entered picks interlude 1 only after warden', () => {
  const { bus, manager, getMeta, meta } = makeManager();
  manager.bindBus(bus, { requirePause: () => {} });

  bus.emit('boss:defeated', { bossKey: 'boss_warden' });
  // engine also records the canonical boss name in meta (separate write)
  meta.bossesDefeated.push('THE IRON WARDEN');
  assert.equal(manager.getState().activeScript?.id, 'boss-warden-outro');
  const s = manager.getState().activeScript!;
  for (let i = 0; i < s.lines.length; i++) manager.advance();

  bus.emit('hub:entered', null);
  assert.equal(manager.getState().activeScript?.id, 'hub-interlude-1');
  const h = manager.getState().activeScript!;
  for (let i = 0; i < h.lines.length; i++) manager.advance();
  assert.equal(manager.getState().activeScript, null);
});

test('3-1 entry: act3-intro then queued beacon-choice; choice writes flags', () => {
  const { bus, manager, getMeta, meta } = makeManager();
  manager.bindBus(bus, { requirePause: () => {} });

  bus.emit('floor:entered', { floorId: '3-1', act: 3 });
  assert.equal(manager.getState().activeScript?.id, 'act3-intro');
  walkUntilChoiceOrDone(manager); // act3-intro → pending beacon-choice

  assert.equal(manager.getState().activeScript?.id, 'beacon-choice');
  walkUntilChoiceOrDone(manager);
  assert.equal(manager.getState().phase, 'choice');
  manager.choose('take-beacon'); // jackey's beacon-choice choice id
  assert.equal(getMeta().storyFlags.hasBeacon, true);
  assert.equal(getMeta().storyFlags.hasDarianBlessing, false);
  assert.equal(manager.getState().activeScript, null);

  // second 3-1 entry: no replay (choice consumed)
  bus.emit('floor:entered', { floorId: '3-1', act: 3 });
  assert.equal(manager.getState().activeScript, null);
});

test('victory run:ending resolves tragic (beacon, <6 fragments) and persists seenEndings', () => {
  const { bus, manager, getMeta, meta } = makeManager();
  manager.bindBus(bus, { requirePause: () => {} });

  bus.emit('floor:entered', { floorId: '3-1', act: 3 });
  walkUntilChoiceOrDone(manager); // act3-intro → beacon-choice
  walkUntilChoiceOrDone(manager); // beacon-choice lines → choice
  manager.choose('take-beacon');

  meta.bossesDefeated.push('CRIMSON OVERLORD');
  bus.emit('boss:defeated', { bossKey: 'boss_overlord' });
  walkUntilChoiceOrDone(manager); // boss-overlord-outro plays out
  assert.equal(manager.getState().activeScript, null);

  bus.emit('run:ended', { victory: true, floorId: '3-3', durationSeconds: 1500 });
  walkUntilChoiceOrDone(manager); // ending-tragic plays out fully
  assert.ok(getMeta().seenScripts.includes('ending-tragic'), 'ending-tragic seen');
  assert.deepEqual(getMeta().seenEndings, ['tragic']);
});
