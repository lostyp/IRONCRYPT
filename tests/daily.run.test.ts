/**
 * IRONCRYPT — V1-B daily challenge wiring tests (Act 03 unlock + factor mount).
 *
 * The daily pool itself (16 factors, deterministic picking, conflicts) is
 * covered by its own contract; here we test the RUN-side glue:
 *   - Act 03 clear gate (`isDailyUnlocked`);
 *   - UTC date key stability;
 *   - factor modifiers + stat-expressible debuff params fold into
 *     `dailyBuildModifiers` and reach resolved BuildManager stats through the
 *     'daily' run bag with BUILD_CAPS clamping;
 *   - engine-rule params (`mod:enemyCount` / `mod:enemySpeed` /
 *     `mod:extraElites` / `mod:poisonPools`) collect into DailyEngineParams;
 *   - the local board store round-trips entries through an isolated storage
 *     provider (30-day retention).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_META } from '../src/game/data';
import type { MetaProgress } from '../src/game/types';
import {
  dailyBuildModifiers,
  dailyEngineParams,
  dailyScore,
  createWebLeaderboardStore,
  isDailyUnlocked,
  NEUTRAL_DAILY_PARAMS,
  todayDateKey,
} from '../src/game/daily/dailyRun';
import { pickDailyFactorSet } from '../src/game/daily/factors';
import { setStorageProvider, type StorageProvider } from '../src/game/storage/saveStore';import { BuildManager } from '../src/game/build/buildManager';

function metaWith(patch: Partial<MetaProgress> = {}): MetaProgress {
  return { ...structuredClone(DEFAULT_META), ...patch };
}

/* -------------------------------- unlock gate ----------------------------- */

test('isDailyUnlocked — locked at start, unlocked by clearing Act 03', () => {
  assert.equal(isDailyUnlocked(metaWith()), false);
  assert.equal(isDailyUnlocked(metaWith({ clearedActs: [1, 2] })), false);
  assert.equal(isDailyUnlocked(metaWith({ clearedActs: [1, 2, 3] })), true);
  assert.equal(isDailyUnlocked(metaWith({ clearedActs: [3] })), true);
});

test('todayDateKey — UTC YYYY-MM-DD shape and stability', () => {
  const key = todayDateKey(new Date(Date.UTC(2026, 11, 30, 23, 30))); // just before UTC rollover
  assert.equal(key, '2026-12-30');
  assert.equal(todayDateKey(new Date(Date.UTC(2027, 0, 1, 0, 1))), '2027-01-01');
});

/* ---------------------------- factor mounting ----------------------------- */

test('pickDailyFactorSet — 3 factors (2 buff + 1 debuff), deterministic per date', () => {
  const a = pickDailyFactorSet('2026-12-30');
  const b = pickDailyFactorSet('2026-12-30');
  assert.equal(a.factors.length, 3);
  assert.deepEqual(a.factors.map((f) => f.id), b.factors.map((f) => f.id));
  assert.equal(a.buffFactors.length, 2);
  assert.equal(a.debuffFactors.length, 1);
  assert.ok(a.scoreMult > 1);
});

test("dailyBuildModifiers — buff modifiers + stat-debuff params fold into one clamped 'daily' bag", () => {
  const set = pickDailyFactorSet('2026-12-30');
  const mods = dailyBuildModifiers(set.factors);
  assert.ok(mods.length >= 2, 'daily bag must carry the picked factors');
  const build = new BuildManager();
  build.newRun();
  build.setRunModifiers('daily', mods);
  // BUILD_CAPS still clamp whatever the day rolled.
  assert.ok(build.stats.skillCdMult >= 0.45, 'skill CD reduction ≤ 55%');
  assert.ok(Number.isFinite(build.stats.fireRateMult));
});

test('dailyEngineParams — rule-side debuffs collect into engine params (neutral when absent)', () => {
  assert.deepEqual(dailyEngineParams([]), NEUTRAL_DAILY_PARAMS);
  const crowded = { id: 'fac_crowded', params: { enemyCount: 0.3 } } as never;
  const berserk = { id: 'fac_berserk_blood', params: { enemySpeed: 0.15 } } as never;
  const ambush = { id: 'fac_ambush_elites', params: { extraElites: 1 } } as never;
  const miasma = { id: 'fac_miasma', params: { poisonPools: 1 } } as never;
  const p = dailyEngineParams([crowded, berserk, ambush, miasma]);
  assert.deepEqual(p, { enemyCountMult: 1.3, enemySpeedMult: 1.15, extraElites: 1, poisonPools: 1 });
});

test('dailyScore — additive formula scaled by factor multipliers, never negative', () => {
  assert.equal(dailyScore({ gemsEarned: 100, kills: 10, bossKills: 2, scoreMult: 1 }), 100 + 20 + 120);
  assert.equal(dailyScore({ gemsEarned: 100, kills: 10, bossKills: 2, scoreMult: 1.3 }), Math.round(240 * 1.3));
  assert.equal(dailyScore({ gemsEarned: 0, kills: 0, bossKills: 0, scoreMult: 1.5 }), 0);
});

/* ------------------------------ local board ------------------------------- */

test('createWebLeaderboardStore — entries round-trip per day; retention keeps 30 days', () => {
  const mem: Map<string, string> = new Map();
  setStorageProvider({
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => void mem.set(k, v),
    removeItem: (k) => void mem.delete(k),
  } as StorageProvider);
  const store = createWebLeaderboardStore();
  store.write('2026-12-29', JSON.stringify([{ score: 10 }]));
  store.write('2026-12-30', JSON.stringify([{ score: 20 }]));
  assert.deepEqual(JSON.parse(store.read('2026-12-30') ?? '[]'), [{ score: 20 }]);
  assert.deepEqual(store.listDates(), ['2026-12-29', '2026-12-30']);
  for (let d = 1; d <= 35; d++) {
    const key = `2027-01-${String(d).padStart(2, '0')}`;
    store.write(key, '[]');
  }
  const dates = store.listDates();
  assert.equal(dates.length, 30); // LOCAL_LEADERBOARD_DAYS retention
  assert.ok(dates.includes('2027-01-30')); // newest kept
  assert.ok(!dates.includes('2026-12-29')); // oldest pruned
});
