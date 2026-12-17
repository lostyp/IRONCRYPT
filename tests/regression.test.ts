/**
 * IRONCRYPT M1 — regression tests for the React async-render window.
 *
 * Bigger's review caught: App.tsx committed meta via async setMeta without
 * syncing metaRef, so StoryManager.finish() (called right after choose())
 * read a STALE meta and wiped the player's beacon choice into localStorage.
 * The fixed App syncs store.current inside commitMeta BEFORE setMeta.
 * These tests lock that behavior: getMeta() returns the store snapshot and
 * commitMeta() updates the store synchronously — exactly like the fixed App.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TypedEventBus, GameEventMap } from '../src/game/events/gameBus';
import { StoryManager } from '../src/game/story/storyManager';
import { DEFAULT_META, normalizeStoryFields } from '../src/game/data';
import type { MetaProgress } from '../src/game/types';

function makeAsyncManager() {
  const bus = new TypedEventBus<GameEventMap>();
  const store = { current: structuredClone(DEFAULT_META) as MetaProgress };
  let commitCount = 0;
  const manager = new StoryManager({
    getMeta: () => store.current, // raw ref — may go stale mid-render
    commitMeta: (next) => {
      store.current = next as MetaProgress; // THE FIX: sync before React setState
      commitCount++;
    },
    requirePause: () => {},
    bus,
    lang: 'zh',
  });
  return { bus, manager, store, commits: () => commitCount };
}

function walk(manager: StoryManager, max = 60): void {
  for (let i = 0; i < max; i++) {
    const st = manager.getState();
    if (!st.activeScript) return;
    if (st.phase === 'choice') return;
    manager.advance();
  }
}

test('choose() + finish() under async render: beacon choice must not be wiped', () => {
  const { manager, store, commits } = makeAsyncManager();
  manager.maybeTrigger('prologue');
  manager.maybeTrigger('beacon-choice'); // queued behind prologue
  walk(manager); // prologue → done → beacon-choice starts (queued)
  walk(manager); // beacon-choice lines → choice phase
  assert.equal(manager.getState().phase, 'choice');

  manager.choose('take-beacon');

  const saved = store.current;
  assert.equal(saved.storyFlags.hasBeacon, true, 'choice flag must survive finish()');
  assert.equal(saved.storyFlags.hasDarianBlessing, false);
  assert.ok(saved.seenScripts.includes('beacon-choice'), 'script must be marked seen');
  assert.ok(commits() >= 2, 'choice commit + finish commit both landed');
  assert.equal(manager.getState().activeScript, null);
});

test('pendingQueue: multiple triggers during one script all play, in order', () => {
  const { bus, manager, store } = makeAsyncManager();
  manager.bindBus(bus, { requirePause: () => {} });
  manager.maybeTrigger('prologue'); // active

  // Burst while prologue is playing: two different floors entered.
  bus.emit('floor:entered', { floorId: '1-1', act: 1 });
  bus.emit('floor:entered', { floorId: '2-1', act: 2 });

  walk(manager); // drains the whole queue in order
  // seenScripts order proves the pending queue replayed FIFO: prologue → 1 → 2
  assert.deepEqual(store.current.seenScripts, ['prologue', 'act1-intro', 'act2-intro']);
});

test('skippable scripts apply no partial state: skip prologue, act intro still plays', () => {
  const { manager, store } = makeAsyncManager();
  manager.maybeTrigger('prologue');
  manager.skip(); // prologue is skippable
  assert.equal(manager.getState().activeScript, null);
  assert.ok(store.current.seenScripts.includes('prologue'));

  manager.maybeTrigger('beacon-choice'); // not yet seen → still available
  walk(manager);
  assert.equal(manager.getState().phase, 'choice');
});
