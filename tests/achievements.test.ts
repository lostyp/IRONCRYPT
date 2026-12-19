/**
 * IRONCRYPT M5-A — 全路线通用商业底座回归测试（成就内核 + 存档迁移 + 输入源）。
 *
 * 覆盖（M5-A handoff 验收项，全部纯逻辑、零 DOM）：
 *   (1) 成就目录（achievements/catalog）：
 *       - 恰好 40 项；id 与 steamApiName 全局唯一；steamApiName 形如 ACH_*；
 *       - title/desc 双语（zh + en）非空；5 组每组 8 项；
 *       - 交接样例名（ACH_ACT01_CLEAR / ACH_WARDEN_OATH_SET）在册；
 *       - normalizeAchievementIds：垃圾 id 剔除、去重、保持顺序；
 *       - normalizeMetaProgress 对 unlockedAchievements 的钳制。
 *   (2) 成就管理器（achievements/achievementManager）：
 *       - init 对既有存档的追溯解锁（retroactive）；
 *       - gameBus 事件触发解锁 + achievement:unlocked 事件单次发射；
 *       - 去重：重复 evaluate / 重复事件 → 不重复提交、不重复弹（事件）；
 *       - commitUnlock 单批合并提交；meta 既有 id 不被丢弃。
 *   (3) 存档导出导入保留成就（storage/saveStore）：
 *       - exportSaveJson → importSaveJson 往返 unlockedAchievements 保持；
 *       - 外来/手改存档里的垃圾成就 id 导入时被钳掉。
 *   (4) 输入源与动态键位（input/inputMode）：
 *       - 默认 keyboard；setInputMode 切换 + 订阅通知；同值不重播；
 *       - keyHint 键位对照（[E]↔(A)、[I]↔(Y)、[Space]↔(B)、[Esc]↔(Start)）；
 *       - localizeKeyHints 把 i18n 文案里的字面 token 换成手柄标签。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_COUNT,
  ACHIEVEMENT_GROUPS,
  getAchievement,
  normalizeAchievementIds,
} from '../src/game/achievements/catalog';
import {
  AchievementManager,
  LocalAchievementProvider,
  type AchievementUnlockedPayload,
} from '../src/game/achievements/achievementManager';
import { normalizeMetaProgress } from '../src/game/data';
import { gameBus, TypedEventBus, type GameEventMap } from '../src/game/events/gameBus';
import {
  exportSaveJson,
  importSaveJson,
} from '../src/game/storage/saveStore';
import type { MetaProgress } from '../src/game/types';
import {
  getInputMode,
  keyHint,
  localizeKeyHints,
  setInputMode,
  subscribeInputMode,
  type InputMode,
} from '../src/game/input/inputMode';

/** Full default meta (clamping pipeline) with optional overrides. */
function baseMeta(overrides: Partial<MetaProgress> = {}): MetaProgress {
  return normalizeMetaProgress(overrides);
}

/* ------------------------------------------------------------------ */
/* (1) catalog                                                         */
/* ------------------------------------------------------------------ */

test('M5-A catalog: exactly 40 achievements, unique ids & steamApiNames', () => {
  assert.equal(ACHIEVEMENTS.length, 40);
  assert.equal(ACHIEVEMENT_COUNT, 40);
  const ids = new Set(ACHIEVEMENTS.map((a) => a.id));
  const names = new Set(ACHIEVEMENTS.map((a) => a.steamApiName));
  assert.equal(ids.size, 40, 'achievement ids must be unique');
  assert.equal(names.size, 40, 'steamApiNames must be unique');
  for (const a of ACHIEVEMENTS) {
    assert.match(a.steamApiName, /^ACH_[A-Z0-9_]+$/, `bad steamApiName: ${a.steamApiName}`);
    assert.ok(getAchievement(a.id), 'id lookup must resolve');
  }
});

test('M5-A catalog: bilingual title/desc, 5 groups × 8, handoff example names', () => {
  for (const a of ACHIEVEMENTS) {
    assert.ok(a.title.zh.trim() && a.title.en.trim(), `bilingual title missing on ${a.id}`);
    assert.ok(a.desc.zh.trim() && a.desc.en.trim(), `bilingual desc missing on ${a.id}`);
  }
  assert.equal(ACHIEVEMENT_GROUPS.length, 5);
  for (const g of ACHIEVEMENT_GROUPS) {
    const inGroup = ACHIEVEMENTS.filter((a) => a.group === g.id);
    assert.equal(inGroup.length, 8, `group ${g.id} must hold 8 achievements`);
  }
  // handoff-named examples
  assert.equal(getAchievement('act01_clear')?.steamApiName, 'ACH_ACT01_CLEAR');
  assert.equal(getAchievement('oath_5')?.steamApiName, 'ACH_WARDEN_OATH_SET');
  // hidden flags exist (Steam hidden-achievement channel)
  assert.ok(ACHIEVEMENTS.some((a) => a.hidden), 'hidden achievements must exist');
});

test('M5-A catalog: normalizeAchievementIds strips garbage & dedupes in order', () => {
  const out = normalizeAchievementIds(['act01_clear', 'nope', 'act01_clear', 42, null, 'oath_5']);
  assert.deepEqual(out, ['act01_clear', 'oath_5']);
  assert.deepEqual(normalizeAchievementIds('not-an-array'), []);
  assert.deepEqual(normalizeAchievementIds(undefined), []);
});

test('M5-A catalog: normalizeMetaProgress clamps unlockedAchievements', () => {
  const meta = baseMeta({ unlockedAchievements: ['act01_clear', 'garbage_id', 'act01_clear'] });
  assert.deepEqual(meta.unlockedAchievements, ['act01_clear']);
  const clean = baseMeta({});
  assert.deepEqual(clean.unlockedAchievements, []);
});

/* ------------------------------------------------------------------ */
/* (2) manager                                                         */
/* ------------------------------------------------------------------ */

interface Harness {
  provider: LocalAchievementProvider;
  commits: string[][];
  events: AchievementUnlockedPayload[];
  manager: AchievementManager;
  bus: TypedEventBus<GameEventMap>;
  /** Mutable meta state — assign to simulate App meta commits, then fire an event. */
  state: MetaProgress;
}

/** Manager + recorded commits/events against a mutable meta holder. */
function makeHarness(
  meta: MetaProgress,
  bus: TypedEventBus<GameEventMap> = new TypedEventBus<GameEventMap>(),
): Harness {
  const provider = new LocalAchievementProvider();
  const commits: string[][] = [];
  const events: AchievementUnlockedPayload[] = [];
  const h: Harness = {
    provider,
    commits,
    events,
    manager: null as unknown as AchievementManager,
    bus,
    state: meta,
  };
  h.manager = new AchievementManager({
    provider,
    getMeta: () => h.state,
    commitUnlock: (ids) => {
      commits.push(ids);
      h.state = { ...h.state, unlockedAchievements: ids };
    },
    bus,
  });
  bus.on('achievement:unlocked', (p) => events.push(p));
  return h;
}

test('M5-A manager: retroactive init unlocks from an existing save, one batch commit', () => {
  const h = makeHarness(baseMeta({ clearedActs: [1, 3], totalKills: 120 }));
  h.manager.init();
  const unlocked = h.provider.snapshot();
  for (const name of ['ACH_ACT01_CLEAR', 'ACH_ACT03_CLEAR', 'ACH_FIRST_BLOOD', 'ACH_SLAYER_100']) {
    assert.ok(unlocked.includes(name), `${name} retroactively unlocked`);
  }
  assert.ok(!unlocked.includes('ACH_ACT05_CLEAR'));
  assert.equal(h.commits.length, 1, 'single batched commitUnlock');
  assert.deepEqual(
    [...h.commits[0]].sort(),
    ['act01_clear', 'act03_clear', 'first_blood', 'kills_100'].sort(),
  );
  assert.equal(h.events.length, unlocked.length, 'exactly one bus event per new unlock');
});

test('M5-A manager: dedupe — repeated evaluate/events never re-emit or re-commit', () => {
  const h = makeHarness(baseMeta({ clearedActs: [1] }));
  h.manager.init();
  const eventCount = h.events.length;
  const commitCount = h.commits.length;
  assert.ok(eventCount >= 1);
  h.manager.evaluate();
  h.manager.evaluate();
  h.bus.emit('hub:entered', null);
  h.bus.emit('hub:entered', null);
  assert.equal(h.events.length, eventCount, 'no duplicate unlock events');
  assert.equal(h.commits.length, commitCount, 'no duplicate commits');
  // dispose + re-init (provider already knows, meta already stores) → still silent
  h.manager.dispose();
  h.manager.init();
  assert.equal(h.events.length, eventCount);
});

test('M5-A manager: meta commit + bus event triggers unlock (boss:defeated)', () => {
  const h = makeHarness(baseMeta({}));
  h.manager.init();
  assert.equal(h.events.length, 0, 'fresh save: nothing unlocked at init');
  // engine defeated the warden → App committed meta → engine emitted the event
  h.state = baseMeta({ bossesDefeated: ['THE IRON WARDEN'] });
  h.bus.emit('boss:defeated', { bossKey: 'boss_warden' });
  assert.ok(h.provider.isUnlocked('ACH_WARDEN_SLAIN'), 'bus event drives evaluation');
  assert.equal(h.events.filter((e) => e.steamApiName === 'ACH_WARDEN_SLAIN').length, 1);
  assert.deepEqual(h.events[h.events.length - 1].title.zh, '守望者陨落');
});

test('M5-A manager: oath + boss-rush thresholds unlock via event after commit', () => {
  const h = makeHarness(baseMeta({}));
  h.manager.init();
  h.events.length = 0;
  h.state = baseMeta({ oathLevel: 5, bossRushBestSeconds: { vol1: 205 } });
  h.bus.emit('bossrush:started', { bossCount: 5, oathLevel: 5 });
  const snap = h.provider.snapshot();
  assert.ok(snap.includes('ACH_WARDEN_OATH_SET'), 'oath 5 unlocks');
  assert.ok(snap.includes('ACH_BOSSRUSH_VOL1'), 'vol-1 rush record unlocks');
  assert.ok(!snap.includes('ACH_BOSSRUSH_SPEED'), '205s > 180s: speed run stays locked');
});

test('M5-A manager: shared gameBus wiring + meta-kept ids survive commits', () => {
  const provider = new LocalAchievementProvider();
  const h: { state: MetaProgress } = {
    state: baseMeta({ unlockedAchievements: ['act01_clear'], totalKills: 1 }),
  };
  const commits: string[][] = [];
  const manager = new AchievementManager({
    provider,
    getMeta: () => h.state,
    commitUnlock: (ids) => {
      commits.push(ids);
      h.state = { ...h.state, unlockedAchievements: ids };
    },
    bus: gameBus,
  });
  manager.init();
  manager.dispose();
  const ids = h.state.unlockedAchievements ?? [];
  assert.ok(ids.includes('act01_clear'), 'pre-existing save id must survive');
  assert.ok(ids.includes('first_blood'), 'totalKills 1 → first blood joins the same batch');
  assert.ok(commits.length >= 1, 'one commit for the merged id list');
});

/* ------------------------------------------------------------------ */
/* (3) save export/import keeps achievements                           */
/* ------------------------------------------------------------------ */

test('M5-A save transfer: export → import round-trips unlockedAchievements', () => {
  const meta = baseMeta({ unlockedAchievements: ['act01_clear', 'oath_5', 'rush_vol1'] });
  const res = importSaveJson(exportSaveJson(meta));
  assert.equal(res.ok, true);
  if (res.ok) assert.deepEqual(res.meta.unlockedAchievements, ['act01_clear', 'oath_5', 'rush_vol1']);
});

test('M5-A save transfer: garbage achievement ids from foreign saves are clamped', () => {
  const foreign = JSON.stringify({
    ...baseMeta({ unlockedAchievements: ['act01_clear'] }),
    unlockedAchievements: ['act01_clear', 'hax_all_achievements', 123],
    schemaVersion: 4,
  });
  const res = importSaveJson(foreign);
  assert.equal(res.ok, true);
  if (res.ok) assert.deepEqual(res.meta.unlockedAchievements, ['act01_clear']);
});

/* ------------------------------------------------------------------ */
/* (4) input mode + dynamic key hints                                  */
/* ------------------------------------------------------------------ */

test('M5-A inputMode: default keyboard, switch + subscribe, same-value silence', () => {
  setInputMode('keyboard');
  assert.equal(getInputMode(), 'keyboard');
  const seen: InputMode[] = [];
  const off = subscribeInputMode((m) => seen.push(m));
  setInputMode('gamepad');
  assert.equal(getInputMode(), 'gamepad');
  setInputMode('gamepad'); // same value → no re-notify
  assert.deepEqual(seen, ['gamepad']);
  off();
  setInputMode('keyboard');
  assert.deepEqual(seen, ['gamepad'], 'listener removed after unsubscribe');
  assert.equal(getInputMode(), 'keyboard');
});

test('M5-A keyHint: Steam Deck style label pairs per action', () => {
  assert.equal(keyHint('interact', 'keyboard'), '[E]');
  assert.equal(keyHint('interact', 'gamepad'), '(A)');
  assert.equal(keyHint('inventory', 'keyboard'), '[I]');
  assert.equal(keyHint('inventory', 'gamepad'), '(Y)');
  assert.equal(keyHint('dash', 'keyboard'), '[Space]');
  assert.equal(keyHint('dash', 'gamepad'), '(B)');
  assert.equal(keyHint('pause', 'keyboard'), '[Esc]');
  assert.equal(keyHint('pause', 'gamepad'), '(Start)');
});

test('M5-A localizeKeyHints: literal i18n tokens swap to pad labels', () => {
  assert.equal(
    localizeKeyHints('Interact [E] · Menu [ESC] · Map [M] · Daily [B]', 'gamepad'),
    'Interact (A) · Menu (Start) · Map (Select) · Daily (X)',
  );
  assert.equal(
    localizeKeyHints('交互 [E] · 菜单 [ESC]', 'keyboard'),
    '交互 [E] · 菜单 [ESC]',
  );
});
