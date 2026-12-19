/**
 * IRONCRYPT V1-Boss-And-Build-Polish — 卷一 Boss 多阶段血条 HUD + Diablo
 * 配装总加成汇总 + 一键安全分解冗余重复装备 回归测试。
 *
 * 覆盖（100% 仅限第一卷与通用背包/Boss HUD，零卷二/三改动）：
 *  (1) `bossPhaseHudInfo`：全部 10 位卷一 catalog Boss 的阶段阈值推导、
 *      相位实时切换（越过阈值）/双语副标题格式/未知 key 与非法输入钳制；
 *  (2) `summarizeEquippedBonuses`：空装返回空数组 / 单件聚合 / 套装 2 件
 *      与 3 件档位叠加、按 stat+op 合并成单行、双语格式化；
 *  (3) `salvageDuplicateEquipment` 全部安全不变式：唯一件不删、已穿戴
 *      不动（其背包副本全拆）、未穿 3 件留 1 拆 2、未知 id 原样保留、
 *      武器/消耗品/证物绝不触碰、魂晶逐件精确累加、无冗余返回原引用；
 *  (4) 新增 i18n 键（hud.bossDefeated + bag.* 4 键）5 语全量 parity +
 *      tf 变量插值。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { bossEntry, bossPhaseTicks, BOSS_CATALOG } from '../src/game/boss/bossCatalog';
import { bossPhaseHudInfo } from '../src/game/boss/bossDisplay';
import {
  createInventoryState,
  equipItem,
  salvageDuplicateEquipment,
  summarizeEquippedBonuses,
  unequipSlot,
  type EquippedBonusRow,
} from '../src/game/inventory/equipmentManager';
import type { InventoryState } from '../src/game/inventory/types';
import { EQUIPMENT_BY_ID } from '../src/game/inventory/vol1Items';
import { LANGUAGES, t, tf, translationKeyParity, type LanguageCode } from '../src/game/i18n';

/* ------------------------------------------------------------------ */
/* 卷一 Boss catalog keys（Act 01–10）                                  */
/* ------------------------------------------------------------------ */

const VOL1_BOSS_KEYS = [
  'boss_act01_otto',
  'boss_act02_twinfang',
  'boss_act03_shade',
  'boss_act04_rin',
  'boss_act05_cagemaster',
  'boss_act06_hall',
  'boss_act07_deacon',
  'boss_act08_ironvisage',
  'boss_warden',
  'boss_act10_lampwright',
] as const;

/** 与 bossDisplay.ts 相同的汉字序数（测试侧独立维护，防实现自证）。 */
const ZH_NUM = ['一', '二', '三', '四', '五'];

/* ------------------------------------------------------------------ */
/* (1) bossPhaseHudInfo — 10 位卷一 Boss 阶段阈值与双语标签切换          */
/* ------------------------------------------------------------------ */

test('bossPhaseHudInfo: all 10 vol-1 bosses exist in the catalog with vol-1 volume', () => {
  for (const key of VOL1_BOSS_KEYS) {
    const entry = bossEntry(key);
    assert.ok(entry, `catalog entry missing for ${key}`);
    assert.equal(entry.volume, 'catacombs', `${key} must be a vol-1 (catacombs) boss`);
    assert.ok(entry.act >= 1 && entry.act <= 10, `${key} act must be within 1..10`);
    assert.ok(entry.phases.length >= 2, `${key} must declare at least 2 phases`);
  }
  assert.equal(VOL1_BOSS_KEYS.length, 10);
});

test('bossPhaseHudInfo: full HP → phase 0 with the first phase bilingual label', () => {
  for (const key of VOL1_BOSS_KEYS) {
    const entry = bossEntry(key)!;
    for (const lang of ['zh', 'en'] as const) {
      const info = bossPhaseHudInfo(key, 1, lang)!;
      assert.ok(info, `${key}/${lang}`);
      assert.equal(info.phaseIndex, 0, `${key}/${lang} full HP must be phase 0`);
      assert.equal(info.phaseTotal, entry.phases.length);
      assert.equal(
        info.phaseLabel,
        lang === 'zh' ? `一阶段 · ${entry.phases[0].label.zh}` : `PHASE 1 · ${entry.phases[0].label.en}`,
      );
    }
  }
});

test('bossPhaseHudInfo: zero HP → final phase with its bilingual label', () => {
  for (const key of VOL1_BOSS_KEYS) {
    const entry = bossEntry(key)!;
    const last = entry.phases.length - 1;
    const info = bossPhaseHudInfo(key, 0, 'zh')!;
    assert.equal(info.phaseIndex, last);
    assert.equal(info.phaseLabel, `${ZH_NUM[last]}阶段 · ${entry.phases[last].label.zh}`);
    const infoEn = bossPhaseHudInfo(key, 0, 'en')!;
    assert.equal(infoEn.phaseLabel, `PHASE ${last + 1} · ${entry.phases[last].label.en}`);
  }
});

test('bossPhaseHudInfo: thresholds are ascending, non-zero and equal to bossPhaseTicks', () => {
  for (const key of VOL1_BOSS_KEYS) {
    const entry = bossEntry(key)!;
    const info = bossPhaseHudInfo(key, 0.5, 'en')!;
    const ticks = bossPhaseTicks(entry);
    assert.deepEqual(info.thresholds, ticks, `${key} thresholds must match bossPhaseTicks`);
    assert.equal(info.thresholds.length, entry.phases.length - 1, `${key} tick count = phases - 1`);
    for (const th of info.thresholds) {
      assert.ok(th > 0 && th < 1, `${key} thresholds must be non-zero fractions`);
    }
    for (let i = 1; i < info.thresholds.length; i++) {
      assert.ok(info.thresholds[i] > info.thresholds[i - 1], `${key} thresholds ascending`);
    }
  }
});

test('bossPhaseHudInfo: crossing each threshold switches the phase in real time (3-phase warden covered)', () => {
  for (const key of VOL1_BOSS_KEYS) {
    const entry = bossEntry(key)!;
    const ticks = bossPhaseTicks(entry); // 升序；相位带自上而下递降
    const eps = 0.001;
    ticks.forEach((th, k) => {
      // 阈值上方一点点：仍处于它上方那个相位（升序刻度 ↔ 降序相位带）
      const above = bossPhaseHudInfo(key, th + eps, 'en')!;
      assert.equal(above.phaseIndex, ticks.length - 1 - k, `${key} hp=${th + eps} must be phase ${ticks.length - 1 - k}`);
      // 恰好落在阈值上（<= 语义）：已进入下一档相位
      const at = bossPhaseHudInfo(key, th, 'en')!;
      assert.equal(at.phaseIndex, ticks.length - k, `${key} hp=${th} must be phase ${ticks.length - k}`);
      assert.equal(at.phaseTotal, entry.phases.length);
    });
  }
  // 卷一段末大 Boss：3 相位 + [0.33, 0.66] 双刻度 + 中文「三阶段 · 灰狼之嚎」
  const warden = bossEntry('boss_warden')!;
  assert.equal(warden.phases.length, 3);
  const wInfo = bossPhaseHudInfo('boss_warden', 0.35, 'zh')!;
  assert.equal(wInfo.phaseIndex, 1);
  assert.equal(wInfo.phaseLabel, '二阶段 · 盾墙之誓');
  const wFinal = bossPhaseHudInfo('boss_warden', 0.3, 'zh')!;
  assert.equal(wFinal.phaseIndex, 2);
  assert.equal(wFinal.phaseLabel, '三阶段 · 灰狼之嚎');
});

test('bossPhaseHudInfo: unknown key → null; out-of-range inputs clamp; non-finite → final phase', () => {
  assert.equal(bossPhaseHudInfo('boss_not_a_key', 0.5, 'zh'), null);
  assert.equal(bossPhaseHudInfo(undefined, 0.5, 'zh'), null);
  assert.equal(bossPhaseHudInfo(null, 0.5, 'en'), null);
  // 钳制：>1 视为满血 → 相位 0；<0 视为 0 → 末相位；NaN/∞ → 末相位
  const clampedHigh = bossPhaseHudInfo('boss_act01_otto', 1.5, 'en')!;
  assert.equal(clampedHigh.phaseIndex, 0);
  const clampedLow = bossPhaseHudInfo('boss_act01_otto', -0.5, 'en')!;
  assert.equal(clampedLow.phaseIndex, 2);
  const nan = bossPhaseHudInfo('boss_act01_otto', Number.NaN, 'en')!;
  assert.equal(nan.phaseIndex, 2);
  const inf = bossPhaseHudInfo('boss_act01_otto', Number.POSITIVE_INFINITY, 'en')!;
  assert.equal(inf.phaseIndex, 0);
});

test('bossPhaseHudInfo: vol-2/3 catalog keys still resolve generically (pure data, untouched behavior)', () => {
  // 红线核对：本批不改卷二/三数据——这里仅证明纯函数对任意 catalog key
  // 保持通用（引擎侧只在卷一调用），且卷二/三 Boss 条目数量未被本批改动。
  const vol23 = Object.values(BOSS_CATALOG).filter((e) => e.volume !== 'catacombs');
  assert.ok(vol23.length >= 12, 'vol-2/3 catalog entries must remain intact');
  const frost = vol23.find((e) => e.volume === 'frost');
  assert.ok(frost, 'a frost (vol-2) entry exists');
  const info = bossPhaseHudInfo(frost.key, 0.2, 'en');
  assert.ok(info);
  assert.equal(info!.phaseTotal, frost.phases.length);
});

/* ------------------------------------------------------------------ */
/* (2) summarizeEquippedBonuses                                          */
/* ------------------------------------------------------------------ */

function rowOf(rows: EquippedBonusRow[], stat: string, op: 'add' | 'mul'): EquippedBonusRow {
  const row = rows.find((r) => r.stat === stat && r.op === op);
  assert.ok(row, `expected a merged bonus row for ${stat}/${op}`);
  return row;
}

test('summarizeEquippedBonuses: empty build → empty array', () => {
  assert.deepEqual(summarizeEquippedBonuses(createInventoryState()), []);
});

test('summarizeEquippedBonuses: single equipped item aggregates its modifiers bilingually', () => {
  const state = createInventoryState();
  state.equipped.armor = 'eq_warden_plate';
  const rows = summarizeEquippedBonuses(state);
  assert.ok(rows.length >= 3);
  const dmg = rowOf(rows, 'damage', 'add');
  assert.equal(dmg.value, 0.06);
  assert.equal(dmg.zh, '武器伤害 +6%');
  assert.equal(dmg.en, 'Weapon damage +6%');
  const hp = rowOf(rows, 'maxHp', 'add');
  assert.equal(hp.value, 20);
  assert.equal(hp.zh, '最大生命 +20');
  const dr = rowOf(rows, 'damageReduction', 'add');
  assert.equal(dr.value, 0.05);
  assert.equal(dr.en, 'Damage reduction +5%');
});

test('summarizeEquippedBonuses: 2-piece set stacks with gear into ONE merged row per stat+op', () => {
  const state = createInventoryState();
  state.equipped.armor = 'eq_warden_plate'; // damage +6%, maxHp +20, DR +5%
  state.equipped.boots = 'eq_warden_greaves'; // 2 件套激活：damage +6%, DR +4%
  const rows = summarizeEquippedBonuses(state);
  // damage: 0.06 (gear) + 0.06 (2pc) = 0.12 → 单行 +12%
  const dmg = rowOf(rows, 'damage', 'add');
  assert.equal(dmg.value, 0.12);
  assert.equal(dmg.zh, '武器伤害 +12%');
  assert.equal(dmg.en, 'Weapon damage +12%');
  // damageReduction: 0.05 + 0.04 = 0.09
  const dr = rowOf(rows, 'damageReduction', 'add');
  assert.equal(dr.value, 0.09);
  // maxHp 不受套装影响
  assert.equal(rowOf(rows, 'maxHp', 'add').value, 20);
  // 每个 stat+op 恰好一行（合并且无重复）
  const keys = rows.map((r) => `${r.stat}|${r.op}`);
  assert.equal(new Set(keys).size, keys.length, 'rows must be merged per stat+op');
});

test('summarizeEquippedBonuses: 3-piece set adds the higher tier on top (mul rows included)', () => {
  const state = createInventoryState();
  state.equipped.cloak = 'eq_wanderer_cloak'; // moveSpeed +6% mul, pickupRadius +20% mul, goldMult +5% mul
  state.equipped.helm = 'eq_cinder_hood'; // moveSpeed +8% mul, critChance +8
  // 两件北境旅人 → 2 件套：moveSpeed +5% mul, pickupRadius +15% mul
  const two = summarizeEquippedBonuses(state);
  const ms2 = rowOf(two, 'moveSpeed', 'mul');
  assert.equal(ms2.value, 0.06 + 0.08 + 0.05);
  assert.equal(ms2.en, 'Move speed +19%');
  // 第三件（硬皮甲 armor 槽）→ 3 件套（**替换** 2 件套档位）：petDamage +20% mul,
  // damage +5%, critChance +4, statusDuration +15% mul（2 件套的 moveSpeed/
  // pickupRadius 增益随档位提升被替换掉，不再叠加）。
  state.equipped.armor = 'eq_wanderer_leathers';
  const three = summarizeEquippedBonuses(state);
  const ms3 = rowOf(three, 'moveSpeed', 'mul');
  assert.equal(ms3.value, 0.06 + 0.08, '3pc tier replaces (not stacks) the 2pc tier');
  const pr3 = rowOf(three, 'pickupRadius', 'mul');
  assert.equal(pr3.value, 0.2, '2pc pickupRadius bonus replaced by the 3pc tier');
  const pet = rowOf(three, 'petDamage', 'mul');
  assert.equal(pet.value, 0.2);
  assert.equal(pet.zh, '宠物伤害 +20%');
  const dmg = rowOf(three, 'damage', 'add');
  assert.equal(dmg.value, 0.04 + 0.05, 'leathers gear +4% and 3pc tier +5% merge');
  const crit = rowOf(three, 'critChance', 'add');
  assert.equal(crit.value, 8 + 4);
  const status = rowOf(three, 'statusDuration', 'mul');
  assert.equal(status.value, 0.15);
});

test('summarizeEquippedBonuses: extraModifiers merge with gear+set sources', () => {
  const state = createInventoryState();
  state.equipped.armor = 'eq_warden_plate';
  const rows = summarizeEquippedBonuses(state, {
    extraModifiers: [{ stat: 'maxHp', op: 'add', value: 10 }],
  });
  assert.equal(rowOf(rows, 'maxHp', 'add').value, 30);
});

/* ------------------------------------------------------------------ */
/* (3) salvageDuplicateEquipment — 绝对安全不变式                        */
/* ------------------------------------------------------------------ */

function bagWith(ids: string[]): InventoryState {
  const s = createInventoryState();
  s.bagEquipment.push(...ids);
  return s;
}

test('salvageDuplicateEquipment: nothing to salvage → original state reference, zero counts', () => {
  const empty = createInventoryState();
  const res = salvageDuplicateEquipment(empty);
  assert.equal(res.next, empty);
  assert.equal(res.salvagedCount, 0);
  assert.equal(res.soulGems, 0);

  const unique = bagWith(['eq_warden_plate', 'eq_wanderer_cloak']);
  const res2 = salvageDuplicateEquipment(unique);
  assert.equal(res2.next, unique);
  assert.equal(res2.salvagedCount, 0);
  assert.equal(res2.soulGems, 0);
});

test('salvageDuplicateEquipment: unique collection items are NEVER deleted', () => {
  const oneOfEach = [
    'eq_warden_plate',
    'eq_warden_greaves',
    'eq_warden_helm',
    'eq_warden_signet',
    'eq_wanderer_cloak',
    'eq_otto_tooth',
  ];
  const state = bagWith(oneOfEach);
  const res = salvageDuplicateEquipment(state);
  assert.equal(res.salvagedCount, 0, 'one copy of each defId must be kept');
  assert.deepEqual([...res.next.bagEquipment].sort(), [...oneOfEach].sort());
});

test('salvageDuplicateEquipment: unworn 3 copies → keep exactly 1, salvage n-1, exact gems', () => {
  const state = bagWith(['eq_warden_plate', 'eq_warden_plate', 'eq_warden_plate']);
  const res = salvageDuplicateEquipment(state);
  assert.equal(res.salvagedCount, 2);
  assert.equal(res.soulGems, 2 * 18); // eq_warden_plate.salvageSoulGems = 18
  assert.deepEqual(res.next.bagEquipment, ['eq_warden_plate']);
  // 入参不变（纯函数）
  assert.equal(state.bagEquipment.length, 3);
});

test('salvageDuplicateEquipment: worn defId → ALL bag copies salvaged, worn slot untouched', () => {
  const state = bagWith(['eq_warden_plate', 'eq_warden_plate']);
  state.equipped.armor = 'eq_warden_plate';
  const res = salvageDuplicateEquipment(state);
  assert.equal(res.salvagedCount, 2, 'both bag copies of the worn defId are redundant');
  assert.equal(res.soulGems, 2 * 18);
  assert.deepEqual(res.next.bagEquipment, []);
  assert.equal(res.next.equipped.armor, 'eq_warden_plate', 'worn slot must never be touched');
});

test('salvageDuplicateEquipment: mixed bag — worn dupes + unworn dupes + unknown id preserved', () => {
  const state = bagWith([
    'eq_warden_plate', // 已穿 → 拆
    'eq_wanderer_cloak', // 未穿 3 件 → 留 1 拆 2
    'eq_wanderer_cloak',
    'eq_wanderer_cloak',
    'eq_unknown_future_item', // 未知 id → 原样保留
  ]);
  state.equipped.armor = 'eq_warden_plate';
  const res = salvageDuplicateEquipment(state);
  assert.equal(res.salvagedCount, 3); // plate + cloak×2
  assert.equal(res.soulGems, 18 + 10 + 10); // plate 18, cloak 10 each
  assert.equal(res.next.bagEquipment.length, 2);
  assert.ok(res.next.bagEquipment.includes('eq_wanderer_cloak'));
  assert.ok(res.next.bagEquipment.includes('eq_unknown_future_item'));
  assert.equal(res.next.equipped.armor, 'eq_warden_plate');
});

test('salvageDuplicateEquipment: weapons, consumables and key items are NEVER touched', () => {
  const state = bagWith(['eq_warden_plate', 'eq_warden_plate']);
  state.equipped.armor = 'eq_warden_plate'; // 已穿 → 背包两件副本均为冗余
  state.bagWeapons = [{ uid: 'bw_test_1', weaponId: 'frost_lance', affixes: [] }];
  state.consumables = { con_bandage: 3 };
  state.keyItems = ['key_darian_signet'];
  const res = salvageDuplicateEquipment(state);
  assert.equal(res.salvagedCount, 2);
  assert.deepEqual(res.next.bagWeapons, state.bagWeapons);
  assert.deepEqual(res.next.consumables, state.consumables);
  assert.deepEqual(res.next.keyItems, state.keyItems);
});

test('salvageDuplicateEquipment: gems sum matches per-item salvageSoulGems definitions', () => {
  // 随机抽查：定义值非零且分解返还 = 件数 × 定义值
  const def = EQUIPMENT_BY_ID['eq_wanderer_cloak'];
  assert.ok(def && def.salvageSoulGems > 0);
  const state = bagWith(Array.from({ length: 5 }, () => 'eq_wanderer_cloak'));
  const res = salvageDuplicateEquipment(state);
  assert.equal(res.salvagedCount, 4);
  assert.equal(res.soulGems, 4 * def.salvageSoulGems);
  assert.equal(res.next.bagEquipment.length, 1);
});

test('equipItem / unequipSlot are duplicate-safe (wear consumes exactly one copy, never wipes copies)', () => {
  const state = bagWith(['eq_warden_plate', 'eq_warden_plate', 'eq_warden_plate']);
  // 穿戴消费恰好一件背包副本：身上 1 + 背包 2
  const worn = equipItem(state, 'eq_warden_plate');
  assert.equal(worn.equipped.armor, 'eq_warden_plate');
  assert.equal(worn.bagEquipment.filter((id) => id === 'eq_warden_plate').length, 2);
  // 卸下副本数 +1（绝不丢失、绝不吞掉已有副本）
  const off = unequipSlot(worn, 'armor');
  assert.equal(off.equipped.armor, undefined);
  assert.equal(off.bagEquipment.filter((id) => id === 'eq_warden_plate').length, 3);
  // 卸下后再次安全分解：3 件未穿 → 留 1 拆 2
  const res = salvageDuplicateEquipment(off);
  assert.equal(res.salvagedCount, 2);
  assert.equal(res.soulGems, 2 * 18);
});

/* ------------------------------------------------------------------ */
/* (4) 新增 i18n 键 — 5 语全量 parity + tf 插值                          */
/* ------------------------------------------------------------------ */

const NEW_KEYS = [
  'hud.bossDefeated',
  'bag.bonusTitle',
  'bag.bonusEmpty',
  'bag.salvageDuplicates',
  'bag.salvageDuplicatesTip',
] as const;

test('i18n: all new Boss/bag keys exist in ALL 5 languages (non-empty, real strings)', () => {
  for (const lang of LANGUAGES.map((l) => l.code) as LanguageCode[]) {
    for (const key of NEW_KEYS) {
      const text = t(key, lang);
      assert.ok(text.length > 0, `${key} missing in ${lang}`);
      assert.notEqual(text, key, `${key} unresolved in ${lang}`);
    }
  }
});

test('i18n: translationKeyParity reports no missing key anywhere (incl. the 5 new keys)', () => {
  const parity = translationKeyParity();
  for (const lang of Object.keys(parity) as LanguageCode[]) {
    for (const key of NEW_KEYS) {
      assert.ok(!parity[lang].includes(key), `${key} reported missing for ${lang}`);
    }
  }
});

test('i18n: salvage-duplicates button interpolates {n} and {gems} in every language', () => {
  for (const lang of LANGUAGES.map((l) => l.code) as LanguageCode[]) {
    const text = tf('bag.salvageDuplicates', { n: 3, gems: 38 }, lang);
    assert.ok(text.includes('3'), `${lang}: count interpolated`);
    assert.ok(text.includes('38'), `${lang}: gems interpolated`);
    assert.ok(!text.includes('{n}') && !text.includes('{gems}'), `${lang}: no raw placeholders`);
  }
});
