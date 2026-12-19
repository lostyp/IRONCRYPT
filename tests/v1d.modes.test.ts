/**
 * IRONCRYPT V1-D — 第一卷复玩度 + Steam 前置扫雷回归测试。
 *
 * 覆盖（V1-D handoff 验收项，全部走纯逻辑接缝，零 DOM）：
 *   (1) 6 英雄技能二选一分支（heroes/skillBranches）：
 *       - 6 英雄 × 2 分支全表：双语名/说明、独立冷却、分支 B 全部 mechanic
 *         注册且不与 A 重复；
 *       - resolveHeroSkill：absent/未知回退 A（向后兼容）、'b' → B；
 *       - normalizeHeroSkillChoice：未知英雄/非法值丢弃、非默认 'b' 持久化；
 *       - meta 持久化：heroSkillChoice 写入 loadMetaProgress 读回一致
 *         （v4 可选字段，absent = 全 A；垃圾值钳制）；
 *       - computePlayerStats 冷却随分支切换。
 *   (2) 誓约 0–5 数值阶梯（modes/oathAndRush）：
 *       - 6 档表完整、单调（血量/弹速/精英率/魂晶倍率非递减）；
 *       - 伤害规则：L3+ Boss/精英 +1，L5 常规 +1，L0–2 全 0；
 *       - 门禁：通关第一卷（clearedActs ⊇ 1..10）解锁、effectiveOathLevel
 *         未解锁强制 0；normalizeOathLevel 钳制。
 *   (3) 第一卷 Boss Rush（modes/oathAndRush）：
 *       - 序列：恰好 10 位、act 升序、全部可解析到 BOSS_CATALOG 卷一目录
 *         （Act 09 = boss_warden 达里安），HP 阶梯连续；
 *       - 补给点：击败第 5 位后（index 5）恰一次；
 *       - 结算：settleBossRushRecord 更小成绩才落盘、normalizeBossRushRecords
 *         钳制；门禁：通关 Act 10 解锁；
 *       - meta 持久化：bossRushBestSeconds 读写一致。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setStorageProvider, getStorageProvider } from '../src/game/storage/saveStore';
import { DEFAULT_META, loadMetaProgress, computePlayerStats } from '../src/game/data';
import type { MetaProgress } from '../src/game/types';
import {
  HERO_SKILL_BRANCHES,
  HERO_SKILL_BRANCH_IDS,
  HERO_SKILL_MECHANICS,
  isAdvancedMechanic,
  normalizeHeroSkillChoice,
  resolveHeroSkill,
  heroSkillBranchOf,
} from '../src/game/heroes/skillBranches';
import {
  BOSS_RUSH_VOL1,
  bossRushClearBonusGems,
  bossRushStageLabel,
  bossRushSupplyIndex,
  effectiveOathLevel,
  isBossRushVol1Unlocked,
  isOathUnlocked,
  normalizeBossRushRecords,
  normalizeOathLevel,
  oathDamageBonus,
  oathLevelDef,
  OATH_LEVELS,
  OATH_MAX_LEVEL,
  settleBossRushRecord,
} from '../src/game/modes/oathAndRush';
import { BOSS_CATALOG } from '../src/game/boss/bossCatalog';

/* ------------------------------------------------------------------ */
/* Harness — memory storage provider（与引擎同款 saveStore 接缝）       */
/* ------------------------------------------------------------------ */

function withMemoryStorage(): void {
  const map = new Map<string, string>();
  setStorageProvider({
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  });
}

const VOL1_CLEARED = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

/* ------------------------------------------------------------------ */
/* (1) 6 英雄技能二选一分支                                            */
/* ------------------------------------------------------------------ */

test('v1d branches — 6 英雄 × 2 分支全表：双语名/说明 + 独立冷却 + mechanic 全注册不重复', () => {
  assert.equal(HERO_SKILL_BRANCH_IDS.length, 6, 'exactly the 6 playable heroes');
  assert.deepEqual(
    [...HERO_SKILL_BRANCH_IDS].sort(),
    [
      'aeon_summoner',
      'al_bhed_tinker',
      'blitz_striker',
      'crimson_ronin',
      'iron_knight',
      'void_arcanist',
    ],
    'branch table keys match the playable hero roster',
  );

  const seenMechanics = new Set<string>();
  for (const heroId of HERO_SKILL_BRANCH_IDS) {
    const { a, b } = HERO_SKILL_BRANCHES[heroId];
    for (const def of [a, b]) {
      // 双语名/说明完整
      for (const field of ['name', 'short', 'desc'] as const) {
        assert.ok(def[field].zh.length > 0, `${def.key}: ${field}.zh present`);
        assert.ok(def[field].en.length > 0, `${def.key}: ${field}.en present`);
      }
      // 独立冷却：正数
      assert.ok(def.cooldown > 0, `${def.key}: positive cooldown`);
      // mechanic 注册且全局不重复
      assert.ok(
        (HERO_SKILL_MECHANICS as readonly string[]).includes(def.mechanic),
        `${def.key}: mechanic ${def.mechanic} registered in HERO_SKILL_MECHANICS`,
      );
      assert.ok(!seenMechanics.has(def.mechanic), `${def.key}: mechanic ${def.mechanic} unique`);
      seenMechanics.add(def.mechanic);
    }
    // A/B 冷却独立（数值允许巧合相等，但 B 进阶技能冷却必须与 A 不同——
    // 手工拍板的 6 组数值全部拉开）
    assert.notEqual(a.cooldown, b.cooldown, `${heroId}: branch cooldowns differ (independent tuning)`);
    // A 是 legacy（resolveHeroSkill absent 回退），B 是进阶
    assert.equal(isAdvancedMechanic(a.mechanic), false, `${heroId}: branch A is legacy`);
    assert.equal(isAdvancedMechanic(b.mechanic), true, `${heroId}: branch B is advanced`);
    assert.equal(heroSkillBranchOf(undefined, heroId), 'a');
    assert.equal(heroSkillBranchOf({}, heroId), 'a');
    assert.equal(heroSkillBranchOf({ [heroId]: 'b' }, heroId), 'b');
    // 分支 B 必须携带效果参数（数据驱动执行）
    assert.ok(Object.keys(b.params).length > 0, `${heroId}: branch B carries effect params`);
  }
  assert.equal(seenMechanics.size, 12, '12 mechanics = 6 heroes × 2 branches');
});

test('v1d branches — resolveHeroSkill 回退语义（absent/未知 → A；b → B）', () => {
  assert.equal(resolveHeroSkill('iron_knight', undefined).branch, 'a');
  assert.equal(resolveHeroSkill('iron_knight', null).branch, 'a');
  assert.equal(resolveHeroSkill('iron_knight', 'garbage' as string).branch, 'a');
  assert.equal(resolveHeroSkill('iron_knight', 'a').branch, 'a');
  assert.equal(resolveHeroSkill('iron_knight', 'b').mechanic, 'bulwark_aegis');
  assert.equal(resolveHeroSkill('void_arcanist', 'b').mechanic, 'void_singularity');
  assert.equal(resolveHeroSkill('al_bhed_tinker', 'b').mechanic, 'machina_overload');
  // 未知英雄 → 铁骑士 A（不崩溃）
  assert.equal(resolveHeroSkill('bogus' as never, 'b').heroId, 'iron_knight');
});

test('v1d branches — normalizeHeroSkillChoice 持久化语义（未知英雄/非法值丢弃；只存非默认）', () => {
  assert.deepEqual(normalizeHeroSkillChoice(undefined), {});
  assert.deepEqual(normalizeHeroSkillChoice('garbage'), {});
  assert.deepEqual(
    normalizeHeroSkillChoice({ iron_knight: 'b', blitz_striker: 'a', bogus: 'b', aeon_summoner: 'x' }),
    { iron_knight: 'b' },
    'only known-hero non-default values persist',
  );
});

test('v1d branches — meta 持久化闭环：heroSkillChoice 写入读回一致；absent = 全 A（向后兼容）', () => {
  withMemoryStorage();
  const prev = getStorageProvider();

  // 旧 v4 存档（无 heroSkillChoice 字段）→ 读档全 A，不崩溃
  const oldSave = { ...structuredClone(DEFAULT_META) } as Partial<MetaProgress>;
  delete (oldSave as Partial<MetaProgress>).heroSkillChoice;
  delete (oldSave as Partial<MetaProgress>).bossRushBestSeconds;
  prev.setItem('ironcrypt_meta_v4', JSON.stringify(oldSave));
  const loaded = loadMetaProgress();
  assert.deepEqual(loaded.heroSkillChoice ?? {}, {}, 'old save: no branch choices (all default A)');
  assert.equal(resolveHeroSkill(loaded.selectedHero, loaded.heroSkillChoice?.[loaded.selectedHero]).branch, 'a');

  // 切换分支 → 读档读回同一分支（computePlayerStats 冷却随之切换）
  const meta = structuredClone(DEFAULT_META);
  meta.heroSkillChoice = normalizeHeroSkillChoice({ iron_knight: 'b', void_arcanist: 'b' });
  prev.setItem('ironcrypt_meta_v4', JSON.stringify(meta));
  const reloaded = loadMetaProgress();
  assert.equal(heroSkillBranchOf(reloaded.heroSkillChoice, 'iron_knight'), 'b', 'iron_knight branch persists');
  assert.equal(heroSkillBranchOf(reloaded.heroSkillChoice, 'void_arcanist'), 'b', 'void_arcanist branch persists');
  assert.equal(heroSkillBranchOf(reloaded.heroSkillChoice, 'blitz_striker'), 'a', 'untouched heroes stay A');

  const statsB = computePlayerStats(reloaded);
  const cooldownB = statsB.dashCooldown;
  assert.ok(
    Math.abs(cooldownB - resolveHeroSkill('iron_knight', 'b').cooldown) < 0.76,
    'cooldown follows branch B resolution (quickstep 0 → base cooldown ±0.75 clamp)',
  );

  // 垃圾值钳制：未知英雄键与非法分支被丢弃
  prev.setItem(
    'ironcrypt_meta_v4',
    JSON.stringify({
      ...structuredClone(DEFAULT_META),
      heroSkillChoice: { iron_knight: 'b', bogus: 'b', blitz_striker: 42 as never },
    }),
  );
  const clamped = loadMetaProgress();
  assert.deepEqual(clamped.heroSkillChoice, { iron_knight: 'b' }, 'garbage keys/values dropped');
});

/* ------------------------------------------------------------------ */
/* (2) 誓约 0–5 数值阶梯                                               */
/* ------------------------------------------------------------------ */

test('v1d oath — 6 档表完整且数值单调（血量/弹速/精英率/魂晶倍率非递减）', () => {
  assert.equal(OATH_LEVELS.length, OATH_MAX_LEVEL + 1, 'levels 0..5 present');
  OATH_LEVELS.forEach((l, i) => assert.equal(l.level, i, `level index ${i}`));
  for (let i = 1; i < OATH_LEVELS.length; i++) {
    const prev = OATH_LEVELS[i - 1];
    const cur = OATH_LEVELS[i];
    assert.ok(cur.enemyHpMult > prev.enemyHpMult, `L${i}: enemyHpMult strictly increasing`);
    assert.ok(cur.projSpeedMult >= prev.projSpeedMult, `L${i}: projSpeedMult non-decreasing`);
    assert.ok(cur.eliteChanceAdd >= prev.eliteChanceAdd, `L${i}: eliteChanceAdd non-decreasing`);
    assert.ok(cur.gemRewardMult > prev.gemRewardMult, `L${i}: gemRewardMult strictly increasing`);
    // 平滑阶梯：无跳变超过 1.3×（离散但平滑）
    assert.ok(cur.enemyHpMult / prev.enemyHpMult <= 1.3, `L${i}: hp step stays smooth`);
  }
  // L0 = 完全关闭
  assert.equal(OATH_LEVELS[0].enemyHpMult, 1);
  assert.equal(OATH_LEVELS[0].projSpeedMult, 1);
  assert.equal(OATH_LEVELS[0].eliteChanceAdd, 0);
  assert.equal(OATH_LEVELS[0].gemRewardMult, 1);
});

test('v1d oath — 伤害规则：L3+ Boss/精英 +1；L5 常规 +1；L0–2 全 0', () => {
  for (const level of [0, 1, 2]) {
    assert.equal(oathDamageBonus(level, 'boss'), 0, `L${level} boss no bonus`);
    assert.equal(oathDamageBonus(level, 'elite'), 0, `L${level} elite no bonus`);
    assert.equal(oathDamageBonus(level, 'enemy'), 0, `L${level} normal no bonus`);
    assert.equal(oathDamageBonus(level, undefined), 0, `L${level} sourceless no bonus`);
  }
  for (const level of [3, 4]) {
    assert.equal(oathDamageBonus(level, 'boss'), 1, `L${level} boss +1`);
    assert.equal(oathDamageBonus(level, 'elite'), 1, `L${level} elite +1`);
    assert.equal(oathDamageBonus(level, 'enemy'), 0, `L${level} normal unchanged`);
  }
  assert.equal(oathDamageBonus(5, 'boss'), 1, 'L5 boss +1');
  assert.equal(oathDamageBonus(5, 'elite'), 1, 'L5 elite +1');
  assert.equal(oathDamageBonus(5, 'enemy'), 1, 'L5 normal +1');
  assert.equal(oathDamageBonus(5, undefined), 1, 'L5 sourceless (poison pools etc.) +1');
});

test('v1d oath — 门禁与钳制：通关第一卷解锁；effectiveOathLevel 未解锁强制 0', () => {
  assert.equal(isOathUnlocked({ clearedActs: [] }), false, 'fresh save locked');
  assert.equal(isOathUnlocked({ clearedActs: [1, 2, 3, 4, 5, 6, 7, 8, 9] }), false, 'missing act 10 locked');
  assert.equal(isOathUnlocked({ clearedActs: VOL1_CLEARED }), true, 'vol-1 clear unlocks');
  assert.equal(isOathUnlocked({}), false, 'absent clearedActs locked');

  // 未解锁：即使 meta.oathLevel = 5，局内生效 0
  assert.equal(effectiveOathLevel({ clearedActs: [], oathLevel: 5 }), 0);
  // 解锁：读档值生效
  assert.equal(effectiveOathLevel({ clearedActs: VOL1_CLEARED, oathLevel: 3 }), 3);
  assert.equal(effectiveOathLevel({ clearedActs: VOL1_CLEARED, oathLevel: 0 }), 0);
  // 钳制：越界/垃圾 → 0..5
  assert.equal(normalizeOathLevel(99), 5);
  assert.equal(normalizeOathLevel(-4), 0);
  assert.equal(normalizeOathLevel('garbage'), 0);
  assert.equal(oathLevelDef(99).level, 5);
  assert.equal(oathLevelDef(-1).level, 0);
  assert.equal(oathLevelDef(2).enemyHpMult, OATH_LEVELS[2].enemyHpMult);
});

/* ------------------------------------------------------------------ */
/* (3) 第一卷 Boss Rush                                                */
/* ------------------------------------------------------------------ */

test('v1d rush — 序列：恰好 10 位 Boss、act 升序、全部解析到卷一目录（Act 09 = 达里安）', () => {
  assert.equal(BOSS_RUSH_VOL1.bossKeys.length, 10, 'exactly the 10 vol-1 bosses');
  assert.equal(BOSS_RUSH_VOL1.id, 'vol1');

  let prevAct = 0;
  for (const key of BOSS_RUSH_VOL1.bossKeys) {
    const entry = BOSS_CATALOG[key];
    assert.ok(entry, `${key} resolves in BOSS_CATALOG`);
    assert.equal(entry.volume, 'catacombs', `${key}: vol-1 boss`);
    assert.ok(entry.act > prevAct, `${key}: acts strictly ascending (${entry.act} > ${prevAct})`);
    prevAct = entry.act;
  }
  assert.deepEqual(prevAct, 10, 'sequence covers acts 1..10');
  assert.equal(BOSS_RUSH_VOL1.bossKeys[8], 'boss_warden', 'Act 09 = THE IRON WARDEN (Darian)');
  assert.equal(BOSS_CATALOG.boss_warden.base.hp, 1020, 'Darian keeps his 1020 HP gate');
  assert.equal(BOSS_CATALOG.boss_act10_lampwright.base.hp, 780, 'Act 10 Lampwright keeps 780 HP');
  // 卷一 HP 阶梯连续（500 → 1020）
  assert.equal(BOSS_CATALOG[BOSS_RUSH_VOL1.bossKeys[0]].base.hp, 500, 'Act 01 Otto opens at 500 HP');
  // 名称非空（boss intro splash 数据源）
  for (const key of BOSS_RUSH_VOL1.bossKeys) {
    assert.ok(BOSS_CATALOG[key].name.length > 0, `${key} name present`);
    assert.ok(BOSS_CATALOG[key].accentColor.length > 0, `${key} accent present`);
  }
});

test('v1d rush — 补给点与结算：第 5 位 Boss 后恰一次；更小成绩才落盘', () => {
  assert.equal(bossRushSupplyIndex(), 5, 'supply fires at index 5 (after boss #5, before boss #6)');
  assert.ok(bossRushSupplyIndex() < BOSS_RUSH_VOL1.bossKeys.length, 'supply before the last boss');

  // 结算：首胜落盘；更好（更小）成绩更新；更差成绩保留
  assert.equal(settleBossRushRecord(undefined, 931.4), 931, 'first clear rounds and records');
  assert.equal(settleBossRushRecord(931, 870.2), 870, 'better (smaller) run replaces the record');
  assert.equal(settleBossRushRecord(870, 999), 870, 'worse run keeps the record');
  assert.equal(settleBossRushRecord(0, 500), 500, 'zeroed/corrupt record is replaced');
  assert.equal(settleBossRushRecord(undefined, 0), 1, 'degenerate time clamps to 1s');

  // 记录归一化：垃圾钳制
  assert.deepEqual(normalizeBossRushRecords({ vol1: 931, bogus: -5, empty: 0 }), { vol1: 931 });
  assert.deepEqual(normalizeBossRushRecords(undefined), {});

  // 结算奖金：破纪录 200，常规 120
  assert.equal(bossRushClearBonusGems(870, 870), 200, 'record-equaling clear pays the bonus');
  assert.equal(bossRushClearBonusGems(500, 870), 200, 'new record pays the bonus');
  assert.equal(bossRushClearBonusGems(999, 870), 120, 'non-record clear pays the base bonus');

  // 门禁：通关 Act 10 解锁
  assert.equal(isBossRushVol1Unlocked({ clearedActs: [1, 2, 3, 4, 5, 6, 7, 8, 9] }), false);
  assert.equal(isBossRushVol1Unlocked({ clearedActs: VOL1_CLEARED }), true);
  assert.equal(isBossRushVol1Unlocked({}), false);
  assert.equal(bossRushStageLabel(), 'BOSS RUSH · VOL.1');
});

test('v1d rush — meta 持久化闭环：bossRushBestSeconds 写入读回一致（v4 可选字段）', () => {
  withMemoryStorage();
  const prev = getStorageProvider();
  const meta = structuredClone(DEFAULT_META);
  meta.bossRushBestSeconds = normalizeBossRushRecords({ vol1: 902 });
  prev.setItem('ironcrypt_meta_v4', JSON.stringify(meta));
  const reloaded = loadMetaProgress();
  assert.equal(reloaded.bossRushBestSeconds?.vol1, 902, 'vol1 best-seconds persists');

  // 旧存档无该字段 → 读档 undefined（无纪录），不崩溃
  const oldSave = structuredClone(DEFAULT_META) as Partial<MetaProgress>;
  delete oldSave.bossRushBestSeconds;
  prev.setItem('ironcrypt_meta_v4', JSON.stringify(oldSave));
  const old = loadMetaProgress();
  assert.equal(old.bossRushBestSeconds?.vol1, undefined, 'old save: no rush record');
  assert.equal(
    settleBossRushRecord(old.bossRushBestSeconds?.vol1, 815),
    815,
    'first rush clear records through the meta seam',
  );
});
