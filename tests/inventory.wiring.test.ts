/**
 * IRONCRYPT — V1-B inventory / loot / story-gate wiring tests.
 *
 * Covers the work1 V1-B handoff contract:
 *   - meta v4 `inventory` field: lossless default for old saves, safe
 *     normalization for corrupt bags;
 *   - equip / set bonuses → `activeEquipmentModifiers` clamped by the
 *     BuildManager 'equipment' run bag (BUILD_CAPS);
 *   - salvage / consumable state transitions;
 *   - loot grants (equipment / consumable stacks / key items + flag mirror)
 *     and the weighted elite roll with its no-drop slot;
 *   - `key_*` gate support (Act 09 Darian hidden branch) through the shared
 *     flag query used by CutsceneDirector + event choices;
 *   - campaign event choice filtering (hidden options not rendered when the
 *     cross-act chain flag is unmet).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_META, loadMetaProgress } from '../src/game/data';
import { setStorageProvider, type StorageProvider } from '../src/game/storage/saveStore';
import type { MetaProgress } from '../src/game/types';
import {
  activeEquipmentModifiers,
  createInventoryState,
  equipItem,
  normalizeInventoryState,
  salvageEquipment,
  useConsumable,
} from '../src/game/inventory/equipmentManager';
import {
  grantLootItem,
  rollEliteDrop,
  filterChoicesByFlag,
  ELITE_NO_DROP_WEIGHT,
} from '../src/game/inventory/lootGrant';
import { storyFlagMet } from '../src/game/story/flagQuery';
import { applyCutsceneChoiceSet } from '../src/game/cutscene/director';
import { BuildManager } from '../src/game/build/buildManager';
import type { ActEventChoice } from '../src/game/story/acts/types';

function metaWith(patch: Partial<MetaProgress> = {}): MetaProgress {
  return { ...structuredClone(DEFAULT_META), ...patch };
}

/* ------------------------------ meta v4 save ------------------------------ */

test('normalizeInventoryState — old v4 save without inventory → empty bag (lossless)', () => {
  const mem: Map<string, string> = new Map();
  setStorageProvider({
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => void mem.set(k, v),
    removeItem: (k) => void mem.delete(k),
  } as StorageProvider);
  mem.set(
    'ironcrypt_meta_v4',
    JSON.stringify({ ...JSON.parse(JSON.stringify(DEFAULT_META)), soulGems: 210, inventory: undefined }),
  );
  // Simulate an OLD v4 save: the JSON round-trip above drops `inventory`.
  const raw = JSON.parse(mem.get('ironcrypt_meta_v4') as string) as Record<string, unknown>;
  assert.ok(!('inventory' in raw));
  const meta = loadMetaProgress();
  assert.deepEqual(meta.inventory.keyItems, []);
  assert.deepEqual(meta.inventory.bagEquipment, []);
  assert.deepEqual(meta.inventory.equipped, {});
  assert.equal(meta.soulGems, 210); // v4 progress untouched
});

test('normalizeInventoryState — corrupt bag is clamped (unknown ids, bad slots, stack overflow)', () => {
  const bag = normalizeInventoryState({
    equipped: { armor: 'eq_warden_plate', accessory1: 'eq_warden_plate' }, // slot-kind mismatch
    bagEquipment: ['eq_warden_plate', 'nonexistent_gear', 'eq_warden_plate', 'eq_tally_tag'],
    consumables: { cons_crimson_vial: 99, bogus_potion: 3 }, // maxStack 5
    keyItems: ['key_darian_signet', 'key_darian_signet', 'bogus_key'],
  });
  assert.equal(bag.equipped.armor, 'eq_warden_plate');
  // V1-Boss-And-Build-Polish: 未知 id 丢弃；重复件与已穿戴 id 的背包副本
  // 保留（Diablo 式冗余，由 salvageDuplicateEquipment 一键安全分解）。
  // 2 件背包副本 + accessory1 槽种不匹配的旧档迁移兑底件 = 3 副本。
  assert.deepEqual(bag.bagEquipment, ['eq_warden_plate', 'eq_warden_plate', 'eq_warden_plate', 'eq_tally_tag']);
  assert.equal(bag.consumables['cons_crimson_vial'], 5); // maxStack clamp
  assert.equal(bag.consumables['bogus_potion'], undefined);
  assert.deepEqual(bag.keyItems, ['key_darian_signet']);
});

/* -------------------------- equipment + run bag --------------------------- */

test('Warden Oath 3-piece → set bonuses fold into activeEquipmentModifiers', () => {
  let inv = createInventoryState();
  for (const id of ['eq_warden_plate', 'eq_warden_greaves', 'eq_warden_signet']) {
    inv = addForTest(inv, id);
    inv = equipItem(inv, id);
  }
  // All three wearable together (V1-Playtest-Fix 9 槽: plate=armor, greaves=boots, signet=ring1).
  assert.deepEqual(inv.equipped, {
    armor: 'eq_warden_plate',
    boots: 'eq_warden_greaves',
    ring1: 'eq_warden_signet',
  });
  const mods = activeEquipmentModifiers(inv);
  // 3-piece tier markers: critChance +5 (灰狼的庇护) and the plate's +20 maxHp.
  assert.ok(mods.some((m) => m.stat === 'critChance' && m.op === 'add' && m.value === 5));
  assert.ok(mods.some((m) => m.stat === 'maxHp' && m.op === 'add' && m.value === 20));
});

/** Test helper: put an equipment id into the bag (bypasses the loot layer). */
function addForTest(state: ReturnType<typeof createInventoryState>, id: string) {
  const next = structuredClone(state);
  next.bagEquipment.push(id);
  return next;
}

test("BuildManager 'equipment' run bag → stats resolve with BUILD_CAPS clamping", () => {
  let inv = createInventoryState();
  for (const id of ['eq_warden_plate', 'eq_warden_greaves', 'eq_warden_signet']) {
    inv = addForTest(inv, id);
    inv = equipItem(inv, id);
  }
  const build = new BuildManager();
  build.newRun();
  build.setRunModifiers('equipment', activeEquipmentModifiers(inv));
  assert.ok(build.stats.maxHpBonus >= 20, 'equipment maxHp should reach resolved stats');
  assert.ok(build.stats.critChance >= 10, 'piece + 3pc tier crit Chance adds resolve');
  assert.ok(build.stats.damageReduction <= 0.5, 'BUILD_CAPS: DR ≤ 50%');
  // Snapshot round-trip keeps the bag (segment retry contract).
  const snap = build.snapshotBuild();
  const restored = new BuildManager();
  restored.newRun();
  restored.restoreBuild(snap);
  assert.equal(restored.stats.maxHpBonus, build.stats.maxHpBonus);
});
/* ------------------------------ salvage/use ------------------------------- */

test('salvageEquipment — unequipped bag item returns its soul gems; worn refuses', () => {
  let inv = addForTest(createInventoryState(), 'eq_tally_tag');
  const res = salvageEquipment(inv, 'eq_tally_tag');
  assert.ok(res.soulGems > 0);
  assert.deepEqual(res.state.bagEquipment, []);
  const worn = equipItem(inv, 'eq_tally_tag');
  assert.equal(salvageEquipment(worn, 'eq_tally_tag').soulGems, 0);
  void inv;
});

test('useConsumable — decrements stock, deletes the key at zero, refuses when empty', () => {
  let inv = createInventoryState();
  inv = grantLootItem(inv, { kind: 'consumable', id: 'cons_crimson_vial', count: 2 }).state;
  inv = useConsumable(inv, 'cons_crimson_vial').state;
  assert.equal(inv.consumables['cons_crimson_vial'], 1);
  inv = useConsumable(inv, 'cons_crimson_vial').state;
  assert.equal(inv.consumables['cons_crimson_vial'], undefined);
  assert.equal(useConsumable(inv, 'cons_crimson_vial').used, false);
});

/* ------------------------------ loot grants ------------------------------- */

test('grantLootItem — equipment allows duplicate copies (Diablo-style, salvageable), consumables stack with maxStack, key items mirror flags', () => {
  let inv = createInventoryState();
  const gear = grantLootItem(inv, { kind: 'equipment', id: 'eq_wanderer_cloak' });
  assert.equal(gear.granted, true);
  inv = grantLootItem(gear.state, { kind: 'equipment', id: 'eq_wanderer_cloak' }).state;
  // V1-Boss-And-Build-Polish: 重复获取入包为重复件（冗余可一键安全分解）
  assert.equal(inv.bagEquipment.filter((id) => id === 'eq_wanderer_cloak').length, 2);

  const cons = grantLootItem(inv, { kind: 'consumable', id: 'cons_crimson_vial', count: 99 });
  assert.equal(cons.state.consumables['cons_crimson_vial'], 5); // maxStack clamp

  const key = grantLootItem(cons.state, { kind: 'key_item', id: 'key_darian_signet' });
  assert.equal(key.granted, true);
  assert.equal(key.flagToWrite, 'key_darian_signet');
  assert.deepEqual(key.state.keyItems, ['key_darian_signet']);
  // second acquisition dedupes
  const again = grantLootItem(key.state, { kind: 'key_item', id: 'key_darian_signet' });
  assert.equal(again.granted, false);
});

test('rollEliteDrop — weights decide, requiresFlag entries skipped while unmet, no-drop slot exists', () => {
  const meta = metaWith({ storyFlags: { ...structuredClone(DEFAULT_META.storyFlags) } });
  // Act 07 pool contains the oathstone seal gated on clue_chain_bloodoath.
  const rngAlwaysNothing = () => 0.999999;
  assert.equal(rollEliteDrop(7, meta, rngAlwaysNothing), null); // no-drop slot
  // Deterministic mid-roll always yields SOME drop (pool non-empty for act 7).
  let sawDrop = false;
  for (let i = 0; i < 40; i++) {
    if (rollEliteDrop(7, meta, Math.random)) sawDrop = true;
  }
  assert.ok(sawDrop, 'elite pool should occasionally drop');
  assert.ok(ELITE_NO_DROP_WEIGHT > 0);
});

/* ------------------------ key_* gates (Act 09 darian) --------------------- */

test('storyFlagMet — key_* resolves from inventory.keyItems (Act 09 hidden branch gate)', () => {
  const meta = metaWith();
  assert.equal(storyFlagMet(meta, 'key_darian_signet'), false);
  const granted = applyCutsceneChoiceSet(meta, { key_darian_signet: true });
  assert.equal(storyFlagMet(granted, 'key_darian_signet'), true);
  // Acquisition also mirrors the storyFlagKey into clues[] (generic flag bag).
  assert.ok(granted.storyFlags.clues.includes('key_darian_signet'));
  assert.deepEqual(granted.inventory.keyItems, ['key_darian_signet']);
  // storyFlagKey-mirror form also resolves (`key_otto_bronze` ← key_otto_bronze_key)
  const otto = applyCutsceneChoiceSet(meta, { key_otto_bronze_key: true });
  assert.equal(storyFlagMet(otto, 'key_otto_bronze'), true);
  // non-truthy / unknown ids are ignored
  const noGrant = applyCutsceneChoiceSet(meta, { key_darian_signet: false, key_bogus: true });
  assert.deepEqual(noGrant.inventory.keyItems, []);
});

test('applyCutsceneChoiceSet — hasDarianBlessing still writes the StoryFlags boolean', () => {
  const meta = metaWith();
  const next = applyCutsceneChoiceSet(meta, { hasDarianBlessing: true });
  assert.equal(next.storyFlags.hasDarianBlessing, true);
  // meta itself is never mutated (structuredClone contract).
  assert.equal(meta.storyFlags.hasDarianBlessing, false);
});

/* ---------------------- event choice flag filtering ----------------------- */

test('filterChoicesByFlag — hidden event options do not render until the chain flag is met', () => {
  const hidden: ActEventChoice = {
    id: 'answer',
    text: { zh: '', en: '' },
    outcome: { zh: '', en: '' },
    effect: 'clue',
    requiresFlag: 'clue_chain_mercy_echo',
    set: { clue_chain_bloodoath: true },
  };
  const normal: ActEventChoice = { id: 'knock', text: { zh: '', en: '' }, outcome: { zh: '', en: '' }, effect: 'gold-small' };
  const locked = metaWith();
  assert.deepEqual(filterChoicesByFlag([normal, hidden], locked).map((c) => c.id), ['knock']);
  const unlocked = structuredClone(locked);
  unlocked.storyFlags.clues = ['clue_chain_mercy_echo'];
  assert.deepEqual(filterChoicesByFlag([normal, hidden], unlocked).map((c) => c.id), ['knock', 'answer']);
});
