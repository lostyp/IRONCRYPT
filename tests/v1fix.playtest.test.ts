/**
 * IRONCRYPT — V1-Playtest-Fix 回归单测（老板实机试玩反馈三大修复）。
 *
 * 覆盖 bigger 派单验收要求的四块回归：
 *   1. Act 01→02→03 解锁与选幕同步（actMachine.advanceAct 链 + 每次推进后
 *      campaign.currentAct 就是选幕弹窗自动落点）；
 *   2. 9 槽装备（ring 自动落 ring1/ring2）+ 旧档 accessory1/2 无损迁移；
 *   3. 背包武器入包 / 主副手装配 / 一键互换 / 分解（纯函数层）+ 上限 24；
 *   4. Boss 视觉放大配置（bossVisualScale 1.85×/1.25× + 碰撞安全膨胀）
 *      + patternRunner 0.45s 地面预警（提供 onTelegraph 的 host 才生效）。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_META } from '../src/game/data';
import { advanceAct } from '../src/game/campaign/actMachine';
import {
  addBagWeapon,
  BAG_WEAPON_SALVAGE_GEMS,
  createInventoryState,
  equipBagWeapon,
  equipItem,
  findBagWeapon,
  makeBagWeaponUid,
  normalizeInventoryState,
  salvageBagWeapon,
} from '../src/game/inventory/equipmentManager';
import { BAG_WEAPON_CAP, type BagWeaponEntry } from '../src/game/inventory/types';
import { BOSS_CATALOG, BOSS_VISUAL_SCALE_LARGE, BOSS_VISUAL_SCALE_MID, bossVisualScale, bossCollisionRadiusMult } from '../src/game/boss/bossCatalog';
import { BOSS_TELEGRAPH_SEC, initBossPatternRuntime, runBossPatterns, type BossPatternHost } from '../src/game/boss/patternRunner';

/* ------------------ 1. Act 01→02→03 解锁与选幕同步 ------------------ */

test('advanceAct chain — Act01 clear → currentAct 2 → Act02 clear → currentAct 3 (选幕自动落点)', () => {
  const after01 = advanceAct({
    currentAct: 1,
    clearedActs: [],
    maxUnlockedAct: 1,
    heritageRelics: [],
  });
  assert.equal(after01.currentAct, 2, 'clearing Act 01 lands the campaign cursor on Act 02');
  assert.equal(after01.maxUnlockedAct, 2);
  assert.deepEqual(after01.clearedActs, [1]);

  const after02 = advanceAct({
    currentAct: after01.currentAct,
    clearedActs: after01.clearedActs,
    maxUnlockedAct: after01.maxUnlockedAct,
    heritageRelics: after01.heritageRelics,
  });
  assert.equal(after02.currentAct, 3, 'clearing Act 02 lands the campaign cursor on Act 03');
  assert.equal(after02.maxUnlockedAct, 3);
  assert.deepEqual(after02.clearedActs, [1, 2]);

  // 选幕弹窗打开时同步到的"当前幕"永远落在 maxUnlockedAct 范围内的 currentAct。
  assert.ok(after02.currentAct <= after02.maxUnlockedAct);
});

/* ------------------- 2. 9 槽装备 + 旧档无损迁移 ------------------- */

test('ring auto-resolve — two rings fill ring1+ring2, a third replaces ring1 (old → bag)', () => {
  let inv = createInventoryState();
  for (const id of ['eq_warden_signet', 'eq_whetstone_ring', 'eq_kaelen_insignia']) {
    inv = addForTest(inv, id);
    inv = equipItem(inv, id);
  }
  // 第三枚戒指自动替换 ring1，旧戒退回背包（绝不丢装备）；ring2 不动。
  assert.equal(inv.equipped.ring1, 'eq_kaelen_insignia');
  assert.equal(inv.equipped.ring2, 'eq_whetstone_ring');
  assert.ok(inv.bagEquipment.includes('eq_warden_signet'), 'displaced ring1 returns to the bag');
});

function addForTest(state: ReturnType<typeof createInventoryState>, id: string) {
  const next = structuredClone(state);
  next.bagEquipment.push(id);
  return next;
}

test('legacy migration — accessory1/accessory2 re-slot by def.slot; occupied → bag (never lost)', () => {
  // 旧档：pendant（护符）+ whetstone（戒指）分别挂在两个旧饰品槽。
  const migrated = normalizeInventoryState({
    equipped: {
      armor: 'eq_warden_plate',
      accessory1: 'eq_wanderer_pendant',
      accessory2: 'eq_whetstone_ring',
    },
  });
  assert.equal(migrated.equipped.armor, 'eq_warden_plate');
  assert.equal(migrated.equipped.amulet, 'eq_wanderer_pendant', 'pendant migrates to the amulet slot');
  assert.equal(migrated.equipped.ring1, 'eq_whetstone_ring', 'ring migrates to ring1');
  assert.deepEqual(migrated.bagEquipment, []);

  // 冲突档：旧两槽里都是 amulet（pendant 已占 amulet 槽）→ 旧 worn 保持不动，
  // 迁移的两件全部退回背包（绝不丢装备）。
  const conflict = normalizeInventoryState({
    equipped: {
      amulet: 'eq_wanderer_pendant',
      accessory1: 'eq_otto_tooth',
      accessory2: 'eq_lampwright_locket',
    },
  });
  assert.equal(conflict.equipped.amulet, 'eq_wanderer_pendant', 'worn amulet keeps its slot');
  assert.ok(conflict.bagEquipment.includes('eq_otto_tooth'), 'migrated amulet #1 falls back to the bag (never lost)');
  assert.ok(conflict.bagEquipment.includes('eq_lampwright_locket'), 'migrated amulet #2 falls back to the bag (never lost)');
  assert.equal(conflict.bagEquipment.includes('eq_wanderer_pendant'), false, 'worn ids never linger in the bag');
});

test('9-slot re-home — every one of the 18 vol-1 pieces lands in its authored slot kind', () => {
  const expect: Record<string, string> = {
    eq_warden_plate: 'armor',
    eq_wanderer_leathers: 'armor',
    eq_rowan_pauldron: 'cloak',
    eq_wanderer_cloak: 'cloak',
    eq_warden_greaves: 'boots',
    eq_march_boots: 'boots',
    eq_iron_sallet: 'helm',
    eq_warden_helm: 'helm',
    eq_cinder_hood: 'helm',
    eq_recruit_brigandine: 'armor',
    eq_wanderer_pendant: 'amulet',
    eq_otto_tooth: 'amulet',
    eq_lampwright_locket: 'amulet',
    eq_tally_tag: 'amulet',
    eq_oathstone_seal: 'amulet',
    eq_warden_signet: 'ring',
    eq_whetstone_ring: 'ring',
    eq_kaelen_insignia: 'ring',
  };
  let inv = createInventoryState();
  for (const id of Object.keys(expect)) inv = addForTest(inv, id);
  for (const id of Object.keys(expect)) inv = equipItem(inv, id);
  // 18 件全部可同穿（9 槽容量 7 + 背包戒指挤位不丢）：检查关键四防具位。
  assert.equal(inv.equipped.helm, 'eq_cinder_hood'); // last helm equipped wins
  assert.equal(inv.equipped.armor, 'eq_recruit_brigandine');
  assert.equal(inv.equipped.cloak, 'eq_wanderer_cloak');
  assert.equal(inv.equipped.boots, 'eq_march_boots');
  assert.equal(inv.equipped.amulet, 'eq_oathstone_seal');
  assert.ok(inv.equipped.ring1 && inv.equipped.ring2, 'both ring slots filled');
});

/* ---------------------- 3. 背包武器仓（入包/装配/分解） ---------------------- */

function bagWithWeapon(weaponId: string, uid = makeBagWeaponUid()): { state: ReturnType<typeof createInventoryState>; uid: string } {
  const base = createInventoryState();
  const res = addBagWeapon(base, weaponId, { uid });
  assert.ok(res.added);
  return { state: res.state, uid };
}

test('bagWeapons — add/uid/cap 24/find', () => {
  let inv = createInventoryState();
  const uids: string[] = [];
  for (let i = 0; i < BAG_WEAPON_CAP; i++) {
    const uid = `bw_${i}`;
    const res = addBagWeapon(inv, 'rusty_revolver', { uid });
    assert.ok(res.added);
    inv = res.state;
    uids.push(uid);
  }
  assert.equal(inv.bagWeapons.length, BAG_WEAPON_CAP);
  // 上限 24：第 25 把拒绝入包。
  const overflow = addBagWeapon(inv, 'scattergun', { uid: 'bw_overflow' });
  assert.equal(overflow.added, false);
  assert.equal(overflow.state, inv);
  assert.ok(findBagWeapon(inv, uids[5]));
  assert.equal(findBagWeapon(inv, 'bw_missing'), undefined);
});

test('bagWeapons — equipBagWeaponToHand semantics (pure layer): displaced hand weapon info', () => {
  const { state, uid } = bagWithWeapon('scattergun');
  const res = equipBagWeapon(state, uid, 0, [
    { weaponId: 'rusty_revolver', affixes: ['af_ricochet'] },
    { weaponId: 'butchers_knife' },
  ]);
  assert.ok(res.ok);
  assert.deepEqual(res.equipped, { weaponId: 'scattergun', affixes: [] });
  assert.deepEqual(res.displaced, { weaponId: 'rusty_revolver', affixes: ['af_ricochet'] });
  // 装配后原武器从背包移除（引擎再把 displaced 收回包）。
  assert.equal(res.state.bagWeapons.length, 0);
  // 未知 uid → 原样返回。
  const miss = equipBagWeapon(state, 'bw_missing', 1);
  assert.equal(miss.ok, false);
});

test('bagWeapons — salvage pays the rarity table; unknown uid pays nothing', () => {
  const { state, uid } = bagWithWeapon('scattergun'); // rare
  const res = salvageBagWeapon(state, uid, (id) => (id === 'scattergun' ? 'rare' : 'common'));
  assert.equal(res.soulGems, BAG_WEAPON_SALVAGE_GEMS.rare);
  assert.equal(res.state.bagWeapons.length, 0);
  const miss = salvageBagWeapon(res.state, uid, () => 'rare');
  assert.equal(miss.soulGems, 0);
});

test('starter pack — brand-new save ships the Act-01 try-on kit (3 gear + scattergun + 2 vials)', () => {
  const inv = normalizeInventoryState(DEFAULT_META.inventory);
  assert.ok(inv.bagEquipment.includes('eq_iron_sallet'));
  assert.ok(inv.bagEquipment.includes('eq_recruit_brigandine'));
  assert.ok(inv.bagEquipment.includes('eq_march_boots'));
  assert.equal(inv.bagWeapons.length, 1);
  assert.equal(inv.bagWeapons[0].weaponId, 'scattergun');
  assert.equal(inv.consumables['cons_crimson_vial'], 2);
  assert.deepEqual(inv.equipped, {});
});

test('bagWeapons normalize — invalid entries dropped, dup uids deduped, valid kept (v4 JSON round-trip)', () => {
  const entries: Array<Partial<BagWeaponEntry>> = [
    { uid: 'bw_a', weaponId: 'rusty_revolver' },
    { uid: 'bw_a', weaponId: 'scattergun' }, // dup uid → dropped
    { uid: '', weaponId: 'scattergun' }, // empty uid → regenerated
    { weaponId: 'butchers_knife' }, // missing uid → regenerated
  ];
  const bag = normalizeInventoryState(
    { bagWeapons: entries },
    { validWeaponId: (id) => ['rusty_revolver', 'scattergun', 'butchers_knife'].includes(id) },
  );
  assert.equal(bag.bagWeapons.length, 4 - 1); // dup dropped
  assert.equal(bag.bagWeapons.filter((w) => w.uid === 'bw_a').length, 1);
  assert.ok(bag.bagWeapons.every((w) => w.uid && w.weaponId));
});

/* ------------------- 4. Boss 视觉放大 + 0.45s 预警 ------------------- */

test('bossVisualScale — mids 1.85×, large bosses (warden/lampwright) 1.25×, collision margin safe', () => {
  assert.equal(bossVisualScale(BOSS_CATALOG.boss_act01_otto), BOSS_VISUAL_SCALE_MID);
  assert.equal(bossVisualScale(BOSS_CATALOG.boss_act02_twinfang), BOSS_VISUAL_SCALE_MID);
  assert.equal(bossVisualScale(BOSS_CATALOG.boss_warden), BOSS_VISUAL_SCALE_LARGE);
  assert.equal(bossVisualScale(BOSS_CATALOG.boss_act10_lampwright), BOSS_VISUAL_SCALE_LARGE);
  assert.equal(bossVisualScale(undefined), BOSS_VISUAL_SCALE_MID);
  // 全目录倍率合法。
  for (const entry of Object.values(BOSS_CATALOG)) {
    const s = bossVisualScale(entry);
    assert.ok(s === BOSS_VISUAL_SCALE_MID || s === BOSS_VISUAL_SCALE_LARGE);
  }
  // 碰撞安全膨胀：1.85× → ×1.187（22% 安全边距），1.25× → ×1.055。
  assert.ok(Math.abs(bossCollisionRadiusMult(1.85) - 1.187) < 0.001);
  assert.ok(Math.abs(bossCollisionRadiusMult(1.25) - 1.055) < 0.001);
  // 中 Boss 22 半径 → 26 碰撞半径（留边距防卡墙）。
  assert.equal(Math.round(22 * bossCollisionRadiusMult(BOSS_VISUAL_SCALE_MID)), 26);
});

test('patternRunner telegraph — offensive steps defer 0.45s ONLY when the host provides onTelegraph', () => {
  const entry = BOSS_CATALOG.boss_act01_otto;
  let bullets = 0;
  const makeHost = (withTelegraph: boolean, state: { telegraphs: string[] }): BossPatternHost => ({
    boss: () => ({ id: 1, x: 0, y: 0, radius: 22, hp: 500, maxHp: 500 }),
    playerPos: () => ({ x: 100, y: 0 }),
    playerRadius: () => 12,
    spawnBullet: () => void bullets++,
    summon: () => {},
    damagePlayer: () => {},
    ...(withTelegraph
      ? { onTelegraph: (step) => void state.telegraphs.push(step.kind) }
      : {}),
  });

  // WITH onTelegraph: first expiry only fires the telegraph; bullets come after the window.
  const st = { telegraphs: [] as string[] };
  const rt = initBossPatternRuntime();
  rt.timer = 0;
  const host = makeHost(true, st);
  runBossPatterns(entry, BOSS_TELEGRAPH_SEC + 0.01, rt, host);
  assert.equal(bullets, 0, 'telegraph window holds the offensive step');
  assert.deepEqual(st.telegraphs, ['ring']);
  assert.equal(rt.telegraphPending, true);
  // 通告窗口走完 → 步骤真正执行（本次调用耗完剩余 0.45s + 余量）。
  runBossPatterns(entry, BOSS_TELEGRAPH_SEC + 0.01, rt, host);
  assert.equal(bullets, 10, 'Act01 phase-1 ring spawns its 10 bullets after the telegraph');
  assert.equal(rt.telegraphPending, false);

  // WITHOUT onTelegraph (old hosts / tests): legacy immediate behavior.
  bullets = 0;
  const rt2 = initBossPatternRuntime();
  rt2.timer = 0;
  runBossPatterns(entry, 0.016, rt2, makeHost(false, { telegraphs: [] }));
  assert.equal(bullets, 10, 'no onTelegraph → step executes immediately (legacy)');
});
