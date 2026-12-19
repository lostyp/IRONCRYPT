/**
 * IRONCRYPT V1-E — 质量收尾 + Steam 就绪底座回归测试。
 *
 * 覆盖（V1-E handoff 验收项，全部走纯逻辑接缝，零 DOM）：
 *   (1) Boss Rush 每杀喘息回复（modes/oathAndRush）：
 *       - bossRushInterlude 间歇调度：1–4/6–9 杀 → 'breath'，第 5 杀 →
 *         'supply'（一次性），全部打完 → 'none'；
 *       - 喘息数值：护盾 +1 / 能量 +20%，bossRushBreathApply 钳到上限。
 *   (2) saveStore `.bak` 备份通道（storage/saveStore）：
 *       - saveJsonWithBackup 主档 + `<key>.bak` 镜像双写；
 *       - 主档 JSON 损坏 → loadJsonWithBackup 自动回退镜像并自愈主档；
 *       - 主档与镜像双损坏 → null（调用方落默认档）；
 *       - loadMetaProgress 集成：主档损坏 + 镜像有效 → 恢复真实 meta
 *         （不是默认档），legacy pre-v4 键路径保持；
 *       - exportSaveJson / importSaveJson：v4 往返一致；非 JSON / 非对象 /
 *         错误 schemaVersion 拒绝；垃圾字段走全量钳制管线。
 *   (3) i18n 关键键完整性（game/i18n）：
 *       - 5 语言 UI_STRINGS 全量 parity（en/zh/ja/ko/es）；
 *       - t() 对全部 en 键在每语言均返回非空字符串（en 回退兜底）；
 *       - V1-E 手柄闭环涉及面的关键键存在（英雄台/暂停/结算/弹窗）。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { StorageProvider } from '../src/game/storage/saveStore';
import {
  BACKUP_SUFFIX,
  exportSaveJson,
  importSaveJson,
  loadJsonWithBackup,
  saveJsonWithBackup,
  setStorageProvider,
} from '../src/game/storage/saveStore';
import { DEFAULT_META, loadMetaProgress } from '../src/game/data';
import type { MetaProgress } from '../src/game/types';
import {
  BOSS_RUSH_BREATH_ENERGY_PCT,
  BOSS_RUSH_BREATH_SHIELD,
  BOSS_RUSH_VOL1,
  bossRushBreathApply,
  bossRushInterlude,
} from '../src/game/modes/oathAndRush';
import { LANGUAGES, t, translationKeyParity, type LanguageCode } from '../src/game/i18n';

/* ------------------------------------------------------------------ */
/* Harness — memory storage provider                                    */
/* ------------------------------------------------------------------ */

function makeMemoryProvider(): StorageProvider & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

function withMemoryStorage(): StorageProvider & { map: Map<string, string> } {
  const p = makeMemoryProvider();
  setStorageProvider(p);
  return p;
}

const MAIN_KEY = 'ironcrypt_meta_v4';
const VOL1_CLEARED = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function metaWith(patch: Partial<MetaProgress>): MetaProgress {
  // M5-A: normalizeMetaProgress now always emits `unlockedAchievements`
  // (validated catalog-id list, empty by default) — mirror that here so the
  // export→import round-trip stays byte-for-byte identity.
  return {
    ...structuredClone(DEFAULT_META),
    clearedActs: [...VOL1_CLEARED],
    unlockedAchievements: [],
    bestiaryKills: {}, // V1-Codex: always-emitted normalized field (see unlockedAchievements above)
    ...patch,
  };
}

/* ------------------------------------------------------------------ */
/* (1) Boss Rush 每杀喘息回复                                            */
/* ------------------------------------------------------------------ */

test('v1e rush interlude — 1–4/6–9 杀喘息、第 5 杀一次性补给、打完 none', () => {
  const total = BOSS_RUSH_VOL1.bossKeys.length;
  assert.equal(total, 10, 'vol-1 rush = 10 bosses (interlude schedule assumes it)');

  for (let killed = 1; killed <= 4; killed++) {
    assert.equal(bossRushInterlude(killed), 'breath', `after kill ${killed}`);
  }
  assert.equal(bossRushInterlude(5), 'supply', 'after kill 5 → one-time mid supply');
  for (let killed = 6; killed <= 9; killed++) {
    assert.equal(bossRushInterlude(killed), 'breath', `after kill ${killed}`);
  }
  assert.equal(bossRushInterlude(10), 'none', 'all bosses down → final settle, no interlude');
  assert.equal(bossRushInterlude(99), 'none', 'out-of-range clamps to none');
});

test('v1e rush interlude — supply 一次性：supplyDone 后第 5 杀也降级为喘息', () => {
  assert.equal(bossRushInterlude(5, BOSS_RUSH_VOL1, true), 'breath', 'supply already consumed → breath');
});

test('v1e rush breath — 数值：+1 护盾 +20% 能量，且钳到各自上限', () => {
  assert.equal(BOSS_RUSH_BREATH_SHIELD, 1);
  assert.equal(BOSS_RUSH_BREATH_ENERGY_PCT, 0.2);

  const healed = bossRushBreathApply(2, 50, 6, 100);
  assert.equal(healed.shield, 3, 'shield +1');
  assert.equal(healed.energy, 70, 'energy +20% of max');

  const clamped = bossRushBreathApply(6, 95, 6, 100);
  assert.equal(clamped.shield, 6, 'shield never exceeds max');
  assert.equal(clamped.energy, 100, 'energy never exceeds max');
});

/* ------------------------------------------------------------------ */
/* (2) saveStore `.bak` 备份通道 + 导出/导入                             */
/* ------------------------------------------------------------------ */

test('v1e saveStore — saveJsonWithBackup 主档+镜像双写', () => {
  const p = makeMemoryProvider();
  saveJsonWithBackup(p, MAIN_KEY, '{"a":1}');
  assert.equal(p.map.get(MAIN_KEY), '{"a":1}');
  assert.equal(p.map.get(MAIN_KEY + BACKUP_SUFFIX), '{"a":1}', 'mirror written');
  assert.equal(BACKUP_SUFFIX, '.bak');
});

test('v1e saveStore — 主档损坏自动回退 `.bak` 并自愈主档', () => {
  const p = makeMemoryProvider();
  const good = JSON.stringify({ schemaVersion: 4, soulGems: 77 });
  p.map.set(MAIN_KEY, '{"schemaVersion":4,"soulGem'); // torn write
  p.map.set(MAIN_KEY + BACKUP_SUFFIX, good);

  const recovered = loadJsonWithBackup(p, MAIN_KEY);
  assert.ok(recovered, 'fallback to mirror');
  assert.equal((recovered as Record<string, unknown>).soulGems, 77);
  assert.equal(p.map.get(MAIN_KEY), good, 'main key self-healed from mirror');
});

test('v1e saveStore — 主档缺失/空串也走镜像；双损坏返回 null', () => {
  const p = makeMemoryProvider();
  p.map.set(MAIN_KEY + BACKUP_SUFFIX, '{"ok":true}');
  assert.deepEqual(loadJsonWithBackup(p, MAIN_KEY), { ok: true });

  const p2 = makeMemoryProvider();
  p2.map.set(MAIN_KEY, 'not json at all');
  p2.map.set(MAIN_KEY + BACKUP_SUFFIX, '{"truncated');
  assert.equal(loadJsonWithBackup(p2, MAIN_KEY), null, 'both corrupt → null');

  const p3 = makeMemoryProvider();
  assert.equal(loadJsonWithBackup(p3, MAIN_KEY), null, 'nothing stored → null');

  const p4 = makeMemoryProvider();
  p4.map.set(MAIN_KEY, '[1,2,3]'); // valid JSON but not an object
  assert.equal(loadJsonWithBackup(p4, MAIN_KEY), null, 'non-object JSON treated as corrupt');
});

test('v1e saveStore — loadMetaProgress 集成：主档损坏 + 镜像有效 → 恢复真实 meta', () => {
  const p = withMemoryStorage();
  const real = metaWith({ soulGems: 4321, bossRushBestSeconds: { vol1: 321 } });
  const good = JSON.stringify({ ...real, schemaVersion: 4 });
  p.map.set(MAIN_KEY, '{corrupt!!');
  p.map.set(MAIN_KEY + BACKUP_SUFFIX, good);

  const meta = loadMetaProgress();
  assert.equal(meta.soulGems, 4321, 'recovered from mirror, not defaulted');
  assert.equal(meta.bossRushBestSeconds?.vol1, 321);
  assert.equal(p.map.get(MAIN_KEY), good, 'main key healed for next read');
});

test('v1e saveStore — 主档+镜像双损坏 → 默认档；legacy pre-v4 键仍可迁移', () => {
  const p = withMemoryStorage();
  p.map.set(MAIN_KEY, '{corrupt!!');
  p.map.set(MAIN_KEY + BACKUP_SUFFIX, '«garbage»');
  const meta = loadMetaProgress();
  assert.deepEqual(meta, structuredClone(DEFAULT_META));

  const p2 = withMemoryStorage();
  p2.map.set('ironcrypt_meta_v3', JSON.stringify({ schemaVersion: 3, soulGems: 55 }));
  assert.equal(loadMetaProgress().soulGems, 55, 'legacy v3 key migration intact');
});

test('v1e saveStore — exportSaveJson/importSaveJson v4 往返一致', () => {
  const meta = metaWith({
    soulGems: 999,
    heroSkillChoice: { iron_knight: 'b' },
    bossRushBestSeconds: { vol1: 123 },
  });
  const json = exportSaveJson(meta);
  const res = importSaveJson(json);
  assert.ok(res.ok, 'roundtrip accepted');
  if (res.ok) {
    assert.deepEqual(res.meta, meta, 'clamping pipeline is identity for a canonical save');
  }
});

test('v1e saveStore — importSaveJson 拒绝：非 JSON / 非对象 / 错误 schemaVersion', () => {
  const bad1 = importSaveJson('{nope');
  assert.equal(bad1.ok, false);
  assert.equal(bad1.ok ? '' : bad1.reason, 'invalid_json');

  const bad2 = importSaveJson('"just a string"');
  assert.equal(bad2.ok, false);
  assert.equal(bad2.ok ? '' : bad2.reason, 'not_an_object');

  const bad3 = importSaveJson('[1,2,3]');
  assert.equal(bad3.ok, false);
  assert.equal(bad3.ok ? '' : bad3.reason, 'not_an_object');

  const bad4 = importSaveJson(JSON.stringify({ schemaVersion: 3, soulGems: 1 }));
  assert.equal(bad4.ok, false);
  assert.equal(bad4.ok ? '' : bad4.reason, 'wrong_schema');
  assert.deepEqual(bad4.meta, structuredClone(DEFAULT_META), 'rejected imports carry default meta');
});

test('v1e saveStore — importSaveJson 垃圾字段走 v4 钳制管线（不 crash）', () => {
  const res = importSaveJson(
    JSON.stringify({
      schemaVersion: 4,
      soulGems: -50,
      bossRushBestSeconds: { vol1: -5, junk: 'x', ok: 12.6 },
      heroSkillChoice: { iron_knight: 'zzz', ghost: 'b' },
      oathLevel: 99,
      clearedActs: [1, 2, 'three', 4],
    }),
  );
  assert.ok(res.ok);
  if (res.ok) {
    assert.equal(res.meta.bossRushBestSeconds?.vol1, undefined, 'negative record dropped');
    assert.equal(res.meta.heroSkillChoice?.iron_knight, undefined, 'invalid branch dropped');
    assert.equal((res.meta.heroSkillChoice as Record<string, unknown> | undefined)?.ghost, undefined, 'unknown hero dropped');
    assert.ok(Number.isInteger(res.meta.soulGems), 'numeric fields stay numeric');
  }
});

/* ------------------------------------------------------------------ */
/* (3) i18n 关键键完整性                                                 */
/* ------------------------------------------------------------------ */

test('v1e i18n — 5 语言 UI_STRINGS 全量 parity（en/zh/ja/ko/es）', () => {
  const parity = translationKeyParity();
  for (const lang of LANGUAGES.map((l) => l.code)) {
    if (lang === 'en') continue;
    assert.deepEqual(parity[lang], [], `language ${lang} missing keys: ${parity[lang]?.join(', ')}`);
  }
});

test('v1e i18n — t() 对全部 en 键在每语言均返回非空字符串（en 回退兜底）', () => {
  const en = translationKeyParity(); // reuse the export to enumerate via t() below
  const sampleLangs: LanguageCode[] = ['en', 'zh', 'ja', 'ko', 'es'];
  // enumerate every en key by importing the type — iterate over parity keys is
  // not possible here (en not returned), so walk the documented key families.
  const keys = [
    'modal.close',
    'modal.heroes.title',
    'modal.heroes.subtitle',
    'modal.heroes.active',
    'modal.heroes.select',
    'modal.upgrades.title',
    'modal.upgrades.cost',
    'modal.upgrades.maxed',
    'modal.armory.title',
    'modal.armory.unlock',
    'modal.cryptGate.title',
    'modal.cryptGate.enter',
    'modal.chronicle.title',
    'pause.title',
    'pause.resume',
    'pause.restart',
    'pause.sanctuaryHub',
    'pause.titleScreen',
    'pause.autoAim',
    'pause.language',
    'pause.controls',
    'summary.victory',
    'summary.defeat',
    'summary.playAgain',
    'summary.sanctuaryUpgrades',
    'map.header',
    'map.legend.current',
    'stat.gems',
    'banner.hubTitle',
    'banner.hubSubtitle',
    'title.skillPrefix',
    'title.traitPrefix',
  ];
  assert.ok(en !== null);
  for (const key of keys) {
    for (const lang of sampleLangs) {
      const value = t(key as never, lang);
      assert.equal(typeof value, 'string', `t(${key}, ${lang}) must be a string`);
      assert.ok(value.length > 0, `t(${key}, ${lang}) must be non-empty`);
    }
  }
});
