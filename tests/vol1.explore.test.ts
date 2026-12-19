/**
 * IRONCRYPT — V1-Exploration-Loop batch tests (bigger 派单 msg_f83df7c24e2d).
 *
 * 覆盖验收三组：
 *  (1) `compareEquipmentStats` / `compareWeaponStats` 纯函数——正增益绿 /
 *      负值红 / 持平灰（零差保留）、空槽纯新增、卸下损失、蓝耗反转
 *      （越低越优 → 正=更优）、戒指双槽对比（空槽优先 / 双占比弱槽）、
 *      主手空槽语义（蓝耗恒持平不伪造增益）；
 *  (2) 新掉落未读计数状态机——gameBus `loot:unread` 类型/回路 + App 累加
 *      `Math.min(99, c+1)` / 打开背包清零 / 卸订清理 + engine 三处发射点
 *      （grantLoot 仅装备/证物、grantBagWeaponDrop、handleInteract 拾取武器；
 *      消耗品不发射）+ GameHud 徽标（data-testid / 99+ 钳制 / 纯 UI prop）；
 *  (3) 小地图 / 全屏地图图例完备性——MAP_ROOM_MARKS 事件?/圣像/熔炉/精英★
 *      色标字形齐全且互异、Overlays 图例四项补齐、MinimapGrid 同源接线、
 *      5 语 i18n parity、精英星标仅第一卷（卷二/三红线）、
 *      `dropPillarSpec` 稀有度光柱（蓝/橙/红/琥珀）+ 普通掉落不发光 +
 *      renderPickups 接线与证物靠近双语文本标签。
 *
 * 引擎本体依赖 canvas/DOM（仓库无既有单测实例化 GameEngine），按仓库既有
 * 惯例用源码契约测试（readFileSync + methodBody，同 vol1.juice.test.ts）。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  compareEquipmentStats,
  compareWeaponStats,
  resolveCompareSlot,
  weakerOccupiedRing,
} from '../src/game/inventory/compareStats';
import { dropPillarSpec } from '../src/game/inventory/lootFx';
import {
  DEFAULT_INVENTORY_STATE,
  addEquipment,
  equipItem,
} from '../src/game/inventory/equipmentManager';
import { EQUIPMENT_BY_ID } from '../src/game/inventory/vol1Items';
import type { InventoryState } from '../src/game/inventory/types';
import { gameBus, type GameEventMap } from '../src/game/events/gameBus';
import { MAP_ROOM_MARKS } from '../src/components/GameHud';
import { t, translationKeyParity } from '../src/game/i18n';
import { WEAPONS } from '../src/game/data';

const ENGINE_SRC = readFileSync(new URL('../src/game/engine.ts', import.meta.url), 'utf8');
const BUS_SRC = readFileSync(new URL('../src/game/events/gameBus.ts', import.meta.url), 'utf8');
const APP_SRC = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const HUD_SRC = readFileSync(new URL('../src/components/GameHud.tsx', import.meta.url), 'utf8');
const OVERLAYS_SRC = readFileSync(new URL('../src/components/Overlays.tsx', import.meta.url), 'utf8');

/** Slice a class-method body (signature line → its 2-space closing brace). */
function methodBody(src: string, signature: string): string {
  const start = src.indexOf(signature);
  assert.ok(start >= 0, `source contract: "${signature}" not found`);
  const end = src.indexOf('\n  }', start);
  assert.ok(end > start, `source contract: "${signature}" closing brace not found`);
  return src.slice(start, end);
}

/* ------------------------------------------------------------------ */
/* (1) compareStats pure functions                                     */
/* ------------------------------------------------------------------ */

test('compareEquipmentStats — 正/负差值行与 tone 着色语义（绿升/红降）', () => {
  const candidate = EQUIPMENT_BY_ID['eq_warden_plate'];
  const current = EQUIPMENT_BY_ID['eq_recruit_brigandine'];
  assert.ok(candidate && current, 'fixtures: both gear defs exist');

  const rows = compareEquipmentStats(candidate, current);
  assert.ok(rows.length > 0, 'produces delta rows');

  // 行按 stat|op 聚合：candidate/current/delta 三元组自洽。
  for (const row of rows) {
    assert.equal(row.delta, Number((row.candidate - row.current).toFixed(10)));
    if (row.delta > 0) assert.equal(row.tone, 'up');
    else if (row.delta < 0) assert.equal(row.tone, 'down');
    else assert.equal(row.tone, 'flat');
  }
  // 与手工聚合一致（伤害 add 维度）。
  const sum = (mods: typeof candidate.modifiers, stat: string) =>
    mods.filter((m) => m.stat === stat && m.op === 'add').reduce((s, m) => s + m.value, 0);
  const dmgRow = rows.find((r) => r.stat === 'damage' && r.op === 'add');
  assert.ok(dmgRow, 'damage add row present');
  assert.ok(
    Math.abs(dmgRow.candidate - sum(candidate.modifiers, 'damage')) < 1e-9,
    'candidate value = aggregated candidate modifiers',
  );
  assert.ok(
    Math.abs(dmgRow.delta - (sum(candidate.modifiers, 'damage') - sum(current.modifiers, 'damage'))) < 1e-9,
    'delta = candidate - current',
  );
});

test('compareEquipmentStats — 空槽全为纯新增正增益；持平灰行保留不隐藏', () => {
  const def = EQUIPMENT_BY_ID['eq_warden_plate'];
  assert.ok(def);

  // 空槽：所有行 delta = candidate - 0 > 0 → up（纯新增）。
  const vsEmpty = compareEquipmentStats(def, null);
  assert.ok(vsEmpty.length >= 3, 'all modifier families surface');
  assert.ok(vsEmpty.every((r) => r.tone === 'up' && r.delta > 0 && r.current === 0));

  // 同件对比：全部持平 → flat 行保留（旧 compareEquipment 会丢弃零差）。
  const vsSelf = compareEquipmentStats(def, def);
  assert.equal(vsSelf.length, vsEmpty.length, 'tie rows retained, not dropped');
  assert.ok(vsSelf.every((r) => r.tone === 'flat' && r.delta === 0));

  // 两侧都空 → 空数组（没有可展示语义）。
  assert.deepEqual(compareEquipmentStats(null, undefined), []);

  // 已穿戴装备 vs 空槽候选 = 卸下损失 → 全部为负。
  const loss = compareEquipmentStats(undefined, def);
  assert.ok(loss.length >= 3);
  assert.ok(loss.every((r) => r.tone === 'down' && r.delta < 0));

  // 排序稳定：stat 字典序（localeCompare 同实现内比较器）。
  const stats = vsEmpty.map((r) => `${r.stat}|${r.op}`);
  assert.deepEqual(stats, [...stats].sort((a, b) => a.localeCompare(b)));
});

test('resolveCompareSlot / weakerOccupiedRing — 戒指空槽优先，双占比弱槽', () => {
  const ring = EQUIPMENT_BY_ID['eq_warden_signet'];
  const kaelen = EQUIPMENT_BY_ID['eq_kaelen_insignia'];
  const whetstone = EQUIPMENT_BY_ID['eq_whetstone_ring'];
  const armor = EQUIPMENT_BY_ID['eq_warden_plate'];
  assert.ok(ring && kaelen && whetstone && armor, 'ring fixtures exist');

  // 空背包 → ring1。
  const empty: InventoryState = { ...DEFAULT_INVENTORY_STATE };
  assert.equal(resolveCompareSlot(ring, empty), 'ring1');

  // ring1 已占 → ring2（空槽优先）。
  const s1 = equipItem(empty, ring.id);
  assert.equal(s1.equipped.ring1, ring.id);
  assert.equal(resolveCompareSlot(ring, s1), 'ring2');

  // 双占：signet(权重 5.21) vs kaelen(10.11) → 弱槽 = ring1（signet 所在）。
  const s2 = equipItem(equipItem(s1, kaelen.id), ring.id); // 归位后两戒都在
  const bothRings: InventoryState = {
    ...DEFAULT_INVENTORY_STATE,
    equipped: { ring1: ring.id, ring2: kaelen.id },
  };
  assert.equal(bothRings.equipped.ring2, kaelen.id);
  assert.equal(weakerOccupiedRing(bothRings), 'ring1', 'weaker (5.21) beats heavier (10.11)');
  assert.equal(resolveCompareSlot(ring, bothRings), 'ring1');

  // whetstone(0.88) 远弱于 signet → 弱槽 = whetstone 所在槽。
  const withWhetstone: InventoryState = {
    ...DEFAULT_INVENTORY_STATE,
    equipped: { ring1: ring.id, ring2: whetstone.id },
  };
  assert.equal(weakerOccupiedRing(withWhetstone), 'ring2');

  // 只占一槽时 weakerOccupiedRing 返回 null（调用方直接用空槽）。
  assert.equal(weakerOccupiedRing(s1), null);

  // 非 ring 类直接映射同种槽位。
  assert.equal(resolveCompareSlot(armor, empty), 'armor');
});

test('compareWeaponStats — 蓝耗反转（越低越优→正），伤害/射速/暴击正向', () => {
  const candidate = { damage: 12, fireRate: 4.5, critChance: 10, energyCost: 6 };
  const current = { damage: 10, fireRate: 4.0, critChance: 8, energyCost: 8 };
  const rows = compareWeaponStats(candidate, current);

  assert.deepEqual(
    rows.map((r) => r.key),
    ['damage', 'fireRate', 'critChance', 'energyCost'],
    'row order fixed: damage → fireRate → critChance → energyCost',
  );
  assert.equal(rows[0].delta, 2);
  assert.equal(rows[1].delta, 0.5);
  assert.equal(rows[2].delta, 2);
  // 蓝耗：候选 6 < 当前 8 → 反转后 delta = +2 → up（省蓝为正增益）。
  assert.equal(rows[3].delta, 2);
  assert.equal(rows[3].tone, 'up');
  assert.equal(rows[3].lowerIsBetter, true);
  assert.ok(rows.slice(0, 3).every((r) => !r.lowerIsBetter && r.tone === 'up'));

  // 反向：候选全面更差（蓝耗更高）→ 全部 down。
  const worse = compareWeaponStats(current, candidate);
  assert.ok(worse.every((r) => r.tone === 'down' && r.delta < 0));
  assert.equal(worse[3].delta, -2);

  // 同一把武器 → 全持平（灰）。
  const tie = compareWeaponStats(candidate, { ...candidate });
  assert.ok(tie.every((r) => r.tone === 'flat' && r.delta === 0));
});

test('compareWeaponStats — 主手空槽：三向纯新增、蓝耗恒持平不伪造增益', () => {
  const candidate = { damage: 9, fireRate: 3.2, critChance: 5, energyCost: 4 };
  const rows = compareWeaponStats(candidate, null);
  assert.ok(rows.slice(0, 3).every((r) => r.tone === 'up' && r.current === 0));
  assert.equal(rows[3].tone, 'flat', 'no current energy cost → tie, not a fake gain');
  assert.equal(rows[3].delta, 0);
  assert.equal(rows[3].lowerIsBetter, true, 'lower-is-better flag kept for the tooltip');
});

test('compareWeaponStats — 真实武器目录冒烟（rusty_revolver vs 次把）', () => {
  const a = WEAPONS[0];
  const b = WEAPONS[1];
  assert.ok(a && b, 'weapon catalog non-empty');
  const rows = compareWeaponStats(a, b);
  assert.equal(rows.length, 4);
  const dmg = rows[0];
  assert.equal(dmg.delta, a.damage - b.damage);
  assert.equal(dmg.tone, dmg.delta > 0 ? 'up' : dmg.delta < 0 ? 'down' : 'flat');
});

/* ------------------------------------------------------------------ */
/* (2) loot:unread 未读计数状态机                                       */
/* ------------------------------------------------------------------ */

test('gameBus loot:unread — 类型化回路 + 订阅可卸载（纯 UI 事件）', () => {
  const seen: GameEventMap['loot:unread'][] = [];
  const off = gameBus.on('loot:unread', (p) => seen.push(p));
  gameBus.emit('loot:unread', { kind: 'equipment', itemId: 'eq_warden_plate' });
  gameBus.emit('loot:unread', { kind: 'weapon', itemId: 'rusty_revolver' });
  off();
  gameBus.emit('loot:unread', { kind: 'key_item', itemId: 'clue_x' });
  assert.equal(seen.length, 2, 'handler detached after off()');
  assert.deepEqual(seen[0], { kind: 'equipment', itemId: 'eq_warden_plate' });
  assert.deepEqual(seen[1], { kind: 'weapon', itemId: 'rusty_revolver' });
});

test('App 未读状态机 — 拾取累加(min 99) / 打开背包清零 / 传入 GameHud / 卸订', () => {
  const sub = methodBody(APP_SRC, "gameBus.on('inventory:open'");
  assert.ok(sub.includes('setLootUnread(0)'), 'opening the bag clears the unread badge');
  const lootSub = methodBody(APP_SRC, "gameBus.on('loot:unread'");
  assert.ok(lootSub.includes('Math.min(99, c + 1)'), 'accumulates with a 99 cap');
  assert.ok(APP_SRC.includes('const [lootUnread, setLootUnread] = useState<number>(0)'), 'pure UI state, not in meta/save');
  assert.ok(APP_SRC.includes('lootUnread={lootUnread}'), 'badge count passed into GameHud');
  assert.ok(APP_SRC.includes('unsubLootUnread();'), 'subscription cleaned up on unmount');
});

test('engine 发射点 — grantLoot 仅装备/证物、背包武器、拾取武器；消耗品不发射', () => {
  const grantLoot = methodBody(ENGINE_SRC, 'private grantLoot(drop: LootDrop): boolean {');
  assert.ok(grantLoot.includes("this.emitLootUnread(drop.item.kind, drop.item.id)"), 'emits inside grantLoot');
  assert.ok(
    grantLoot.includes("drop.item.kind === 'equipment' || drop.item.kind === 'key_item'"),
    'gated to equipment + key items',
  );
  assert.ok(!grantLoot.includes("'consumable'") || !grantLoot.includes("kind === 'consumable'"), 'consumables never emit');

  const bagWeapon = methodBody(ENGINE_SRC, 'public grantBagWeaponDrop(): boolean {');
  assert.ok(bagWeapon.includes("this.emitLootUnread('weapon', pick.id)"), 'bag weapon drop pings');

  const interact = methodBody(ENGINE_SRC, 'private handleInteract() {');
  assert.ok(
    interact.includes("this.emitLootUnread('weapon', pickup.weaponId)"),
    'ground weapon pickup pings',
  );

  const devConsumable = methodBody(ENGINE_SRC, 'public devGrantConsumable(itemId: string, count = 1): string {');
  assert.ok(!devConsumable.includes('emitLootUnread'), 'consumable grants never ping the badge');

  const helper = methodBody(ENGINE_SRC, "private emitLootUnread(kind: 'equipment' | 'weapon' | 'key_item'");
  assert.ok(helper.includes("gameBus.emit('loot:unread'"), 'single emission seam');
});

test('GameHud 徽标 — 纯 UI prop / 99+ 钳制 / 归零隐藏', () => {
  assert.ok(HUD_SRC.includes('lootUnread?: number'), 'optional prop (default 0)');
  assert.ok(HUD_SRC.includes('lootUnread = 0'), 'defaults to hidden');
  assert.ok(HUD_SRC.includes('data-testid="loot-unread-badge"'), 'badge element present');
  assert.equal(
    (HUD_SRC.match(/data-testid="loot-unread-badge"/g) ?? []).length,
    2,
    'badge lives on BOTH bag buttons (Sanctuary hub + in-run dungeon HUD)',
  );
  assert.equal(
    (HUD_SRC.match(/onOpenInventory\(\);/g) ?? []).length,
    2,
    'a bag button exists in the run HUD where loot drops happen',
  );
  assert.ok(HUD_SRC.includes("lootUnread > 99 ? '99+' : lootUnread"), 'display clamps at 99+');
  assert.ok(HUD_SRC.includes('{!!lootUnread && lootUnread > 0 && ('), 'hidden when count is 0');
  assert.ok(HUD_SRC.includes('animate-pulse'), 'eye-catching pulse animation');
});

test('gameBus 类型契约 — loot:unread 三类载荷（equipment/weapon/key_item）', () => {
  assert.ok(
    BUS_SRC.includes("'loot:unread': { kind: 'equipment' | 'weapon' | 'key_item'; itemId: string }"),
    'typed payload contract',
  );
});

/* ------------------------------------------------------------------ */
/* (3) 小地图图例完备性 + 掉落光柱                                       */
/* ------------------------------------------------------------------ */

test('MAP_ROOM_MARKS — 事件?/圣像/熔炉/精英★ 色标字形齐全且互异', () => {
  assert.deepEqual(Object.keys(MAP_ROOM_MARKS).sort(), ['elite', 'event', 'forge', 'shrine']);
  assert.equal(MAP_ROOM_MARKS.event.glyph, '?');
  assert.equal(MAP_ROOM_MARKS.shrine.glyph, 'A');
  assert.equal(MAP_ROOM_MARKS.forge.glyph, 'F');
  assert.equal(MAP_ROOM_MARKS.elite.glyph, '★');
  const fills = Object.values(MAP_ROOM_MARKS).map((m) => m.fill);
  assert.equal(new Set(fills).size, fills.length, 'all mark colors pairwise distinct');
  assert.ok(fills.every((c) => /^#[0-9a-f]{6}$/i.test(c)), 'hex colors');
});

test('全屏 [M] 地图图例 — 事件/圣像/熔炉/精英四项补齐（Overlays）', () => {
  assert.ok(OVERLAYS_SRC.includes("t('map.legend.event')"), 'event legend entry');
  assert.ok(OVERLAYS_SRC.includes("t('map.legend.shrine')"), 'shrine legend entry');
  assert.ok(OVERLAYS_SRC.includes("t('map.legend.forge')"), 'forge legend entry');
  assert.ok(OVERLAYS_SRC.includes("t('map.legend.elite')"), 'elite legend entry');
  assert.ok(OVERLAYS_SRC.includes('MAP_ROOM_MARKS'), 'legend swatches sourced from the same mark table');
  // 布局比例不变：地图仍走 MinimapGrid scale={2.1}。
  assert.ok(OVERLAYS_SRC.includes('scale={2.1}'), 'fullscreen map scale untouched');
});

test('MinimapGrid 接线 — 新房型同源色标 + 精英★双缩放档可见', () => {
  assert.ok(HUD_SRC.includes("MAP_ROOM_MARKS.event.fill"), 'event fill from mark table');
  assert.ok(HUD_SRC.includes("MAP_ROOM_MARKS.shrine.fill"), 'shrine fill from mark table');
  assert.ok(HUD_SRC.includes("MAP_ROOM_MARKS.forge.fill"), 'forge fill from mark table');
  assert.ok(HUD_SRC.includes("{r.elite && ("), 'elite star gated on room flag');
  assert.ok(HUD_SRC.includes("MAP_ROOM_MARKS.elite.glyph"), 'star glyph from mark table');
});

test('i18n — 图例新键 5 语 parity（en/zh/ja/ko/es）', () => {
  const parity = translationKeyParity();
  for (const lang of Object.keys(parity)) {
    assert.deepEqual(parity[lang as keyof typeof parity], [], `language ${lang} missing keys`);
  }
  assert.equal(t('map.legend.event'), 'Event Room');
  assert.equal(t('map.legend.shrine'), 'Shrine Statue');
  assert.equal(t('map.legend.forge'), 'Reforging Furnace');
  assert.equal(t('map.legend.elite'), 'Elite Wave Room');
  assert.equal(t('map.legend.event', 'zh'), '事件房');
  assert.equal(t('map.legend.shrine', 'zh'), '圣像房');
  assert.equal(t('map.legend.forge', 'zh'), '熔炉房');
  assert.equal(t('map.legend.elite', 'zh'), '精英房');
});

test('精英星标 — 仅第一卷战役房（卷二/三地图不受影响的红线）', () => {
  const minimap = methodBody(ENGINE_SRC, 'const minimap: MinimapRoom[] = this.floor.isHub');
  assert.ok(minimap.includes('elite:'), 'minimap rooms carry the elite flag');
  assert.ok(minimap.includes('this.campaignAct <= 10'), 'vol-1 only (acts 1..10)');
  assert.ok(minimap.includes('this.campaignEliteRooms.has(r.id)'), 'driven by campaign elite rooms');
});

test('dropPillarSpec — 稀有蓝/史诗橙/传说红 + 证物琥珀 + 普通不发光', () => {
  assert.equal(dropPillarSpec({ type: 'weapon', weaponRarity: 'rare' })?.color, '#38bdf8');
  assert.equal(dropPillarSpec({ type: 'weapon', weaponRarity: 'epic' })?.color, '#f59e0b');
  assert.equal(dropPillarSpec({ type: 'weapon', weaponRarity: 'legendary' })?.color, '#f43f5e');
  assert.equal(dropPillarSpec({ type: 'shop_weapon', weaponRarity: 'epic' })?.color, '#f59e0b');
  assert.equal(dropPillarSpec({ type: 'fragment' })?.color, '#fde047', 'story fragment → amber pillar');

  // 传说 ≥ 史诗 ≥ 稀有（光柱高度随稀有度抬升）。
  const rare = dropPillarSpec({ type: 'weapon', weaponRarity: 'rare' })!;
  const epic = dropPillarSpec({ type: 'weapon', weaponRarity: 'epic' })!;
  const legendary = dropPillarSpec({ type: 'weapon', weaponRarity: 'legendary' })!;
  assert.ok(rare.height < epic.height && epic.height < legendary.height);

  // 普通武器 / 金币 / 魂晶 / 补给 → 不发光。
  assert.equal(dropPillarSpec({ type: 'weapon', weaponRarity: 'common' }), null);
  assert.equal(dropPillarSpec({ type: 'weapon' }), null);
  assert.equal(dropPillarSpec({ type: 'coin' }), null);
  assert.equal(dropPillarSpec({ type: 'gem' }), null);
  assert.equal(dropPillarSpec({ type: 'heart' }), null);
  assert.equal(dropPillarSpec({ type: 'energy' }), null);
});

test('renderPickups 接线 — 光柱规格函数 + 证物碎片靠近双语文本标签', () => {
  const render = methodBody(ENGINE_SRC, 'private renderPickups(ctx: CanvasRenderingContext2D) {');
  assert.ok(render.includes('dropPillarSpec({'), 'pillar spec resolved per pickup');
  assert.ok(render.includes('weaponRarity: p.weaponId ? WEAPON_MAP[p.weaponId]?.rarity : undefined'), 'weapon rarity fed in');
  assert.ok(render.includes('碎片 ${p.fragmentId}'), 'zh fragment label');
  assert.ok(render.includes('FRAGMENT ${p.fragmentId}'), 'en fragment label');
  assert.ok(render.includes('dist < 64'), 'label only when the player is close');
  assert.ok(render.includes('#fde047'), 'amber label color');
});

test('InventoryModal — 右键速装/副手 + 双击 + 操作提示 + 对比行（源码契约）', () => {
  const MODAL_SRC = readFileSync(new URL('../src/components/InventoryModal.tsx', import.meta.url), 'utf8');
  assert.ok(MODAL_SRC.includes('onContextMenu='), 'right-click quick actions');
  assert.ok(MODAL_SRC.includes('e.preventDefault();'), 'context menu suppressed');
  assert.ok(MODAL_SRC.includes('onEquipBagWeapon(cell.uid, 1)'), 'right-click weapon → off-hand');
  assert.ok(MODAL_SRC.includes('onDoubleClick={() => quickAction(cell)}'), 'double-click kept');
  assert.ok(MODAL_SRC.includes('双击速装 · 右键装副手/穿戴'), 'zh hint line');
  assert.ok(MODAL_SRC.includes('Right-click off-hand/equip'), 'en hint line');
  assert.ok(MODAL_SRC.includes('compareEquipmentStats('), 'equipment delta rows via new pure fn');
  assert.ok(MODAL_SRC.includes('compareWeaponStats('), 'weapon vs main-hand delta rows');
  assert.ok(MODAL_SRC.includes('resolveCompareSlot('), 'ring-aware compare slot');
  assert.ok(MODAL_SRC.includes('VS EQUIPPED'), 'compare header (en)');
  assert.ok(MODAL_SRC.includes('对比当前装备'), 'compare header (zh)');
});
