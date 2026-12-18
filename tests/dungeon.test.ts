/**
 * IRONCRYPT M2 step ④ — dungeon generation tests:
 * event rooms, hidden rooms + secret walls, fragment points, Boss HP ladder.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateDungeonFloor } from '../src/game/dungeon';

test('every floor has exactly one event room (safe, no waves)', () => {
  for (let f = 0; f < 9; f++) {
    const floor = generateDungeonFloor(f, []);
    const events = floor.rooms.filter((r) => r.type === 'event');
    assert.equal(events.length, 1, `floor ${f}: expected 1 event room, got ${events.length}`);
    assert.equal(events[0].cleared, true, 'event room must be safe');
    assert.equal(events[0].maxWaves, 0, 'event room must have no waves');
  }
});

test('hidden rooms exist on 2-2 (floor 4) and 3-2 (floor 7) with secret walls', () => {
  for (const f of [4, 7]) {
    const floor = generateDungeonFloor(f, []);
    const hidden = floor.rooms.find((r) => r.hidden);
    assert.ok(hidden, `floor ${f}: hidden room missing`);
    const walls = floor.props.filter((p) => p.type === 'secret_wall');
    assert.equal(walls.length, 3, `floor ${f}: expected 3 secret wall blocks`);
  }
  // control floors have none
  for (const f of [0, 1, 2, 3, 5, 6, 8]) {
    const floor = generateDungeonFloor(f, []);
    assert.ok(!floor.rooms.some((r) => r.hidden), `floor ${f} should not have a hidden room`);
    assert.equal(floor.props.filter((p) => p.type === 'secret_wall').length, 0);
  }
});

test('fragment points: F1@1-1, F3@event room 2-1, F4@2-2 hidden, F5@3-1, F6@3-2 hidden, F2@1-3 boss', () => {
  const expect: Record<number, string> = { 0: 'F1', 2: 'F2', 3: 'F3', 4: 'F4', 6: 'F5', 7: 'F6' };
  for (const [floorStr, fid] of Object.entries(expect)) {
    const f = Number(floorStr);
    const floor = generateDungeonFloor(f, []);
    const point = floor.fragmentPoints.find((p) => p.id === fid);
    assert.ok(point, `floor ${f}: fragment point ${fid} missing`);
  }
  // control: floors without fragments have no points
  const f1 = generateDungeonFloor(1, []);
  assert.equal(f1.fragmentPoints.length, 0, 'floor 1-2 should have no fragment point');
});

test('Boss HP ladder 520/700/900 (bigger decision, M2 gate §7.1)', () => {
  const engineSrc = readFileSync(new URL('../src/game/engine.ts', import.meta.url), 'utf8');
  assert.match(engineSrc, /boss_warden: \{ name: 'THE IRON WARDEN', hp: 520,/);
  assert.match(engineSrc, /boss_archlich: \{ name: 'CRYO ARCHLICH', hp: 700,/);
  assert.match(engineSrc, /boss_overlord: \{ name: 'CRIMSON OVERLORD', hp: 900,/);
});
