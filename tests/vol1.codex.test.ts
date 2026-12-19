/**
 * V1-Codex batch tests:
 *  1. `meta.bestiaryKills` v4 normalization (90-mob bestiary kill counts):
 *     only VOL1_MOB_BY_ID-valid keys with positive integer counts survive;
 *     old saves default to {}; export/import roundtrip is lossless.
 *  2. Zero-orphan equipment: every one of the 18 VOL1_EQUIPMENT pieces is
 *     reachable in VOL1_LOOT_TABLE (boss / elite pool / event room / shop),
 *     with the V1-Codex placements asserted explicitly.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_META, normalizeMetaProgress } from '../src/game/data';
import { exportSaveJson } from '../src/game/storage/saveStore';
import { importSaveJson } from '../src/game/storage/saveStore';
import { normalizeBestiaryKills, VOL1_MOBS, VOL1_MOB_BY_ID } from '../src/game/entities/vol1Mobs';
import { VOL1_EQUIPMENT } from '../src/game/inventory/vol1Items';
import {
  VOL1_BOSS_DROPS,
  VOL1_ELITE_POOLS,
  VOL1_LOOT_BY_ITEM_ID,
  VOL1_LOOT_TABLE,
  VOL1_SANCTUARY_SHOP,
} from '../src/game/inventory/vol1LootTable';
import { ELITE_NO_DROP_WEIGHT } from '../src/game/inventory/lootGrant';
import type { MetaProgress } from '../src/game/types';

const itemIds = (drops: { item: { id: string } }[]) => drops.map((d) => d.item.id);

/* ---------------- 1. bestiaryKills normalization ---------------- */

test('normalizeBestiaryKills — keeps valid mob ids with positive integer counts', () => {
  const out = normalizeBestiaryKills({
    m01_gravedigger_goblin: 12,
    m10_frost_obelisk: 1,
    m03_weeping_banshee: 999999,
  });
  assert.deepEqual(out, { m01_gravedigger_goblin: 12, m10_frost_obelisk: 1, m03_weeping_banshee: 999999 });
});

test('normalizeBestiaryKills — drops unknown ids, zero/negative/NaN counts; rounds fractions', () => {
  const out = normalizeBestiaryKills({
    m01_gravedigger_goblin: 7.6, // rounds to 8
    m02_crypt_stalker: 0, // zero → dropped
    m02_wolf_hound: -3, // negative → dropped
    m03_oil_urn_crawler: Number.NaN, // NaN → dropped
    not_a_mob: 42, // unknown id → dropped
    m04_chime_phantom: 'garbage', // non-numeric → dropped
  });
  assert.deepEqual(out, { m01_gravedigger_goblin: 8 });
});

test('normalizeBestiaryKills — absent / non-object input → {} (old-save default)', () => {
  assert.deepEqual(normalizeBestiaryKills(undefined), {});
  assert.deepEqual(normalizeBestiaryKills(null), {});
  assert.deepEqual(normalizeBestiaryKills('garbage'), {});
  assert.deepEqual(normalizeBestiaryKills(42), {});
});

test('normalizeMetaProgress — old v4 save without bestiaryKills gets {}', () => {
  const meta = normalizeMetaProgress({});
  assert.deepEqual(meta.bestiaryKills, {});
});

test('normalizeMetaProgress — hand-edited bestiaryKills garbage is sanitized on load', () => {
  const meta = normalizeMetaProgress({
    bestiaryKills: { m01_gravedigger_goblin: 3, junk_key: 9, m02_bell_acolyte: -1 },
  } as Partial<MetaProgress>);
  assert.deepEqual(meta.bestiaryKills, { m01_gravedigger_goblin: 3 });
});

test('v4 export/import roundtrip preserves bestiaryKills (lossless for valid keys)', () => {
  const kills = { m01_plague_rat: 4, m05_seal_turret: 2, m09_crown_guardian: 11 };
  const meta = normalizeMetaProgress({ bestiaryKills: kills } as Partial<MetaProgress>);
  const json = exportSaveJson(meta);
  const imported = importSaveJson(json);
  assert.ok(imported.ok, 'import must succeed on a valid v4 export');
  assert.deepEqual(imported.meta.bestiaryKills, kills);
});

test('v4 export/import roundtrip sanitizes invalid keys both ways', () => {
  const meta = normalizeMetaProgress({
    bestiaryKills: { m01_moss_slime: 2, bogus: 100 },
  } as Partial<MetaProgress>);
  const imported = importSaveJson(exportSaveJson(meta));
  assert.ok(imported.ok);
  assert.deepEqual(imported.meta.bestiaryKills, { m01_moss_slime: 2 });
});

test('DEFAULT_META.bestiaryKills stays empty (fresh saves discover nothing)', () => {
  assert.deepEqual(DEFAULT_META.bestiaryKills ?? {}, {});
});

/* ---------------- 2. zero-orphan equipment in the loot table ---------------- */

test('VOL1_EQUIPMENT has exactly 18 pieces (regression lock for the orphan check)', () => {
  assert.equal(VOL1_EQUIPMENT.length, 18);
  for (const def of VOL1_EQUIPMENT) assert.ok(VOL1_MOB_BY_ID['m01_gravedigger_goblin']); // registry sanity
});

test('zero-orphan equipment — all 18 pieces reachable in VOL1_LOOT_TABLE', () => {
  for (const def of VOL1_EQUIPMENT) {
    const drops = VOL1_LOOT_BY_ITEM_ID[def.id] ?? [];
    assert.ok(
      drops.length >= 1,
      `${def.id} is an orphan: no boss_guaranteed / elite_pool / event_room / sanctuary_shop entry`,
    );
  }
  // sanity the other direction: every equipment drop resolves to a real def
  const eqIds = new Set(VOL1_EQUIPMENT.map((d) => d.id));
  for (const drop of VOL1_LOOT_TABLE) {
    if (drop.item.kind === 'equipment') {
      assert.ok(eqIds.has(drop.item.id), `loot table references unknown equipment ${drop.item.id}`);
    }
  }
});

test('V1-Codex placements — eq_warden_helm: Act06 boss + Act07–09 elite pools + shop', () => {
  assert.ok(itemIds(VOL1_BOSS_DROPS[6]).includes('eq_warden_helm'), 'Act 06 boss guarantee');
  for (const act of [7, 8, 9]) {
    assert.ok(
      itemIds(VOL1_ELITE_POOLS[act]).includes('eq_warden_helm'),
      `Act ${act} elite pool must include eq_warden_helm`,
    );
  }
  assert.ok(itemIds(VOL1_SANCTUARY_SHOP).includes('eq_warden_helm'), 'sanctuary shelf');
});

test('V1-Codex placements — eq_cinder_hood: Act04 boss + Act04–06 elite pools + shop', () => {
  assert.ok(itemIds(VOL1_BOSS_DROPS[4]).includes('eq_cinder_hood'), 'Act 04 boss guarantee');
  for (const act of [4, 5, 6]) {
    assert.ok(
      itemIds(VOL1_ELITE_POOLS[act]).includes('eq_cinder_hood'),
      `Act ${act} elite pool must include eq_cinder_hood`,
    );
  }
  assert.ok(itemIds(VOL1_SANCTUARY_SHOP).includes('eq_cinder_hood'), 'sanctuary shelf');
});

test('V1-Codex placements — eq_iron_sallet / eq_recruit_brigandine in Act01–03 elite pools', () => {
  for (const act of [1, 2, 3]) {
    const pool = itemIds(VOL1_ELITE_POOLS[act]);
    assert.ok(pool.includes('eq_iron_sallet'), `Act ${act} elite pool must include eq_iron_sallet`);
    assert.ok(pool.includes('eq_recruit_brigandine'), `Act ${act} elite pool must include eq_recruit_brigandine`);
  }
});

test('elite no-drop weight lowered to 45 (V1-Codex 爆装爽感)', () => {
  assert.equal(ELITE_NO_DROP_WEIGHT, 45);
});

/* ---------------- 3. bestiary registry invariants ---------------- */

test('bestiary registry — exactly 90 mobs, 9 per act × 10 acts, unique ids', () => {
  assert.equal(VOL1_MOBS.length, 90);
  const ids = new Set(VOL1_MOBS.map((m) => m.id));
  assert.equal(ids.size, 90);
  for (let act = 1; act <= 10; act++) {
    assert.equal(VOL1_MOBS.filter((m) => m.act === act).length, 9, `Act ${act} must field 9 mobs`);
  }
});
