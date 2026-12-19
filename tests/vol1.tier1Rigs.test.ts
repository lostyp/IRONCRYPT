/**
 * V1-Tier1-Sprites-And-Rigs regression tests.
 *
 * Locks the hand-drawn vol-1 character batch to main:
 *   1. all 22 transparent PNGs exist on disk, size > 0;
 *   2. sprites.ts preloads all 22 under their own keys (source contract) and
 *      boss_warden deterministically overwrites the legacy sheet slice;
 *   3. npcRigs registers true part-based rigs for all 12 story NPCs + 10 act
 *      bosses with calibrated naturalFacing (shade/hall = -1) and ≥3 parts
 *      (zero whole-image rigid scaling);
 *   4. EnemyType + createEnemy configs accept all 21 new sprite keys;
 *   5. bossCatalog vol-1 (acts 01–10 + boss_warden) uses the new boss_* keys;
 *      vol-2/3 catalogs have ZERO new-key adoption (红线: no vol-2/3 drift);
 *   6. NPC_REGISTRY: every vol-1 act 01–10 has exactly one dedicated real
 *      story NPC on an npc_* sprite (zero mob shells); vol-2/3 entries keep
 *      their original spriteBases (zero regression);
 *   7. the 4 hub NPCs sit on verified free floor: inside the hall, outside
 *      every solid prop, and ≥ 76 world units from every interactive prop
 *      (E-key priority means closer placement would eat facility inputs);
 *   8. hubStory dialogue: every hub NPC has a non-empty bilingual line for
 *      every progress tier, tier clamps at vol-1 completion.
 *
 * Node-only (tsx --test): pure data + source contracts, no DOM.
 */

import { readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { SPRITE_RIG_SPECS } from '../src/game/npcRigs';
import { BOSS_CATALOG } from '../src/game/boss/bossCatalog';
import { NPC_REGISTRY, HUB_NPC_REGISTRY } from '../src/game/entities/classes';
import { buildHubWorld } from '../src/game/dungeon';
import { hubNpcLine, hubDialogueNpcIds, hubDialogueTier } from '../src/game/hubStory';

const ROOT = join(import.meta.dirname, '..');

const VOL1_NPC_KEYS = [
  'npc_vigil',
  'npc_archivist',
  'npc_quartermaster',
  'npc_mera',
  'npc_kaelen',
  'npc_brokenshield',
  'npc_courier',
  'npc_darian_echo',
  'npc_lampwright_talk',
  'npc_blacksmith',
  'npc_aria',
  'npc_peddler',
] as const;

const VOL1_BOSS_KEYS = [
  'boss_act01_otto',
  'boss_act02_twinfang',
  'boss_act03_shade',
  'boss_act04_rin',
  'boss_act05_cagemaster',
  'boss_act06_hall',
  'boss_act07_deacon',
  'boss_act08_ironvisage',
  'boss_act10_lampwright',
  'boss_warden',
] as const;

/** naturalFacing calibration verified against the actual hand-drawn art. */
const BOSS_FACING: Record<string, 1 | -1> = {
  boss_act01_otto: 1,
  boss_act02_twinfang: 1,
  boss_act03_shade: -1,
  boss_act04_rin: 1,
  boss_act05_cagemaster: 1,
  boss_act06_hall: -1,
  boss_act07_deacon: 1,
  boss_act08_ironvisage: 1,
  boss_act10_lampwright: 1,
  boss_warden: 1,
};

const PNG_PATHS = [
  ...VOL1_NPC_KEYS.map((k) => join('public', 'assets', 'sprites', 'vol1', 'npcs', `${k}.png`)),
  ...VOL1_BOSS_KEYS.map((k) => join('public', 'assets', 'sprites', 'vol1', 'bosses', `${k}.png`)),
];

/* ------------------------------------------------------------------ */
/* (1) 22 张精绘 PNG 落盘且非空                                         */
/* ------------------------------------------------------------------ */

test('tier1 assets — all 22 hand-drawn PNGs exist on disk with size > 0', () => {
  for (const rel of PNG_PATHS) {
    const abs = join(ROOT, rel);
    assert.ok(existsSync(abs), `missing asset: ${rel}`);
    assert.ok(statSync(abs).size > 0, `empty asset: ${rel}`);
  }
  assert.equal(PNG_PATHS.length, 22, 'exactly 22 hand-drawn assets');
});

/* ------------------------------------------------------------------ */
/* (2) sprites.ts 预加载接线（source contract）                          */
/* ------------------------------------------------------------------ */

test('tier1 loader — sprites.ts preloads all 22 paths; boss_warden chains after legacy sheet', () => {
  const src = readFileSync(join(ROOT, 'src/game/sprites.ts'), 'utf8');
  for (const rel of PNG_PATHS) {
    const url = `/${rel.replace(/\\/g, '/').replace(/^public\//, '')}`;
    assert.ok(src.includes(`'${url}'`), `loader must reference ${url}`);
  }
  // boss_warden shares its cache key with the legacy 2x2 sheet slice — the
  // hand-drawn art must apply strictly AFTER the legacy sheet resolves.
  const chainAnchor = src.indexOf("key === 'boss_warden'");
  const legacyIdx = src.indexOf('sheet_bosses_heavy');
  assert.ok(legacyIdx >= 0, 'legacy boss sheet still loaded');
  assert.ok(chainAnchor > legacyIdx, 'boss_warden overwrite chains on the legacy sheet promise');
  const chainBlock = src.slice(chainAnchor, chainAnchor + 420);
  assert.ok(
    chainBlock.includes('.then(() => loadImage(path))'),
    'boss_warden PNG applies after legacyBossSheetLoaded resolves',
  );
});

/* ------------------------------------------------------------------ */
/* (3) npcRigs：22 位角色全部注册真分部件骨骼                             */
/* ------------------------------------------------------------------ */

test('tier1 rigs — all 22 hand-drawn characters registered with real part anatomy', () => {
  for (const key of [...VOL1_NPC_KEYS, ...VOL1_BOSS_KEYS]) {
    const spec = SPRITE_RIG_SPECS[key];
    assert.ok(spec, `${key} must be registered in SPRITE_RIG_SPECS`);
    assert.ok(
      spec.parts.length >= 3,
      `${key}: part-based rig required (got ${spec.parts.length} parts — whole-image scaling is forbidden)`,
    );
    const ids = new Set(spec.parts.map((p) => p.id));
    assert.equal(ids.size, spec.parts.length, `${key}: part ids must be unique`);
  }
});

test('tier1 rigs — naturalFacing calibrated per hand-drawn art (shade/hall face left)', () => {
  for (const [key, facing] of Object.entries(BOSS_FACING)) {
    assert.equal(
      SPRITE_RIG_SPECS[key]?.naturalFacing,
      facing,
      `${key}: naturalFacing must be ${facing}`,
    );
  }
  // All 12 story NPCs are front-facing chibi art → symmetric (0).
  for (const key of VOL1_NPC_KEYS) {
    assert.equal(SPRITE_RIG_SPECS[key]?.naturalFacing, 0, `${key}: front-facing art → facing 0`);
  }
});

test('tier1 rigs — 4 distinct boss body-plans with per-plan signatures', () => {
  const partIds = (k: string) => SPRITE_RIG_SPECS[k].parts.map((p) => p.id).join(',');
  // Lords carry weapon + optional shield/cape anatomy
  for (const k of ['boss_act01_otto', 'boss_act04_rin', 'boss_act06_hall', 'boss_warden']) {
    assert.ok(partIds(k).includes('weapon'), `${k}: lord plan needs a weapon part`);
  }
  assert.ok(partIds('boss_act01_otto').includes('shield'), 'otto carries his tower shield');
  assert.ok(partIds('boss_warden').includes('shield'), 'warden carries his shield');
  // Quadruped: two heads + legs + tail
  const tf = partIds('boss_act02_twinfang');
  for (const id of ['head_a', 'head_b', 'tail', 'front_legs', 'hind_legs']) {
    assert.ok(tf.includes(id), `twinfang quadruped plan needs ${id}`);
  }
  // Specters: robe tails + hood + weapon
  for (const k of ['boss_act03_shade', 'boss_act07_deacon', 'boss_act10_lampwright']) {
    const ids = partIds(k);
    assert.ok(ids.includes('robe_tails') && ids.includes('hood') && ids.includes('weapon'), `${k}: specter plan anatomy`);
  }
  // War machines
  assert.ok(partIds('boss_act05_cagemaster').includes('flail'), 'cagemaster: flail plan');
  assert.ok(
    partIds('boss_act08_ironvisage').includes('left_blade') && partIds('boss_act08_ironvisage').includes('right_blade'),
    'ironvisage: twin arm-blade plan',
  );
});

/* ------------------------------------------------------------------ */
/* (4) EnemyType + createEnemy configs 接受全部新键                      */
/* ------------------------------------------------------------------ */

test('tier1 engine — EnemyType union + createEnemy configs cover all 21 new keys', () => {
  const typesSrc = readFileSync(join(ROOT, 'src/game/types.ts'), 'utf8');
  const engineSrc = readFileSync(join(ROOT, 'src/game/engine.ts'), 'utf8');
  const newKeys = [...VOL1_NPC_KEYS, ...VOL1_BOSS_KEYS.filter((k) => k !== 'boss_warden')];
  for (const key of newKeys) {
    assert.ok(typesSrc.includes(`'${key}'`), `EnemyType union must include ${key}`);
    assert.ok(engineSrc.includes(`${key}: { name:`), `createEnemy configs must cover ${key}`);
  }
});

/* ------------------------------------------------------------------ */
/* (5) bossCatalog：卷一 10 Boss 换新精绘键；卷二/三零回退               */
/* ------------------------------------------------------------------ */

test('tier1 bosses — all 10 vol-1 catalog entries use their own hand-drawn sprite', () => {
  const expected: Record<string, string> = {};
  for (const k of VOL1_BOSS_KEYS) expected[k] = k; // spriteBase === catalog key (boss_warden keeps its key)
  for (const [key, sprite] of Object.entries(expected)) {
    const entry = BOSS_CATALOG[key];
    assert.ok(entry, `${key} present in catalog`);
    assert.equal(entry.volume, 'catacombs', `${key} stays vol-1`);
    assert.equal(entry.spriteBase, sprite, `${key}: spriteBase → ${sprite}`);
  }
});

test('tier1 red line — vol-2/3 catalogs adopt ZERO new keys (sprites untouched)', () => {
  // NOTE: 'boss_warden' is NOT a new key — vol-2's boss_act18_crownwarden has
  // always borrowed that shell and keeps doing so. Only the 21 genuinely new
  // keys are forbidden outside vol-1.
  const newKeys = new Set<string>([...VOL1_NPC_KEYS, ...VOL1_BOSS_KEYS.filter((k) => k !== 'boss_warden')]);
  for (const [key, entry] of Object.entries(BOSS_CATALOG)) {
    if (entry.volume === 'catacombs') continue;
    assert.ok(
      !newKeys.has(entry.spriteBase),
      `${key} (vol ${entry.volume}) must keep its legacy spriteBase, got ${entry.spriteBase}`,
    );
  }
  // The pre-existing vol-2 warden borrow is locked as-is.
  assert.equal(BOSS_CATALOG.boss_act18_crownwarden.spriteBase, 'boss_warden');
});

/* ------------------------------------------------------------------ */
/* (6) NPC_REGISTRY：Act 01–10 每幕一个专属真剧情 NPC；卷二/三零回退      */
/* ------------------------------------------------------------------ */

const VOL23_SPRITE_LOCK: Record<string, string> = {
  npc_act11_lampwright: 'frost_mage',
  npc_act13_herald: 'bone_knight',
  npc_act14_mirrorguide: 'goblin_sniper',
  npc_act16_yurian: 'boss_archlich',
  npc_act18_flamekeeper: 'flame_imp',
  npc_act19_acolyte: 'frost_mage',
  npc_act20_scout: 'goblin_sniper',
  npc_act21_rin: 'citadel_heavy',
  npc_act23_vaelor: 'bone_knight',
  npc_act24_aria: 'goblin_sniper',
  npc_act25_oathbound: 'bone_knight',
  npc_act26_lyra: 'cursed_turret',
  npc_act27_shade: 'frost_mage',
  npc_act28_evangel: 'citadel_heavy',
  npc_act30_keeper: 'frost_mage',
};

test('tier1 npcs — acts 01-10 each have exactly one dedicated npc_* story NPC (zero mob shells)', () => {
  const ids = Object.keys(NPC_REGISTRY);
  for (let act = 1; act <= 10; act++) {
    const prefix = `npc_act${String(act).padStart(2, '0')}_`;
    const matches = ids.filter((id) => id.startsWith(prefix));
    assert.equal(matches.length, 1, `act ${act}: engine prefix pick must be unique`);
    const def = NPC_REGISTRY[matches[0]];
    assert.ok(
      def.spriteBase.startsWith('npc_'),
      `${def.id}: spriteBase ${def.spriteBase} must be a hand-drawn story npc key (no mob shells)`,
    );
    assert.ok(
      (VOL1_NPC_KEYS as readonly string[]).includes(def.spriteBase),
      `${def.id}: spriteBase ${def.spriteBase} must be one of the 12 hand-drawn npcs`,
    );
    assert.ok((SPRITE_RIG_SPECS[def.spriteBase]?.parts.length ?? 0) >= 3, `${def.id}: rig is part-based`);
  }
});

test('tier1 npcs — vol-2/3 registry spriteBases unchanged (zero regression)', () => {
  for (const [id, sprite] of Object.entries(VOL23_SPRITE_LOCK)) {
    const def = NPC_REGISTRY[id];
    assert.ok(def, `${id} still registered`);
    assert.equal(def.spriteBase, sprite, `${id}: vol-2/3 spriteBase locked to ${sprite}`);
  }
});

/* ------------------------------------------------------------------ */
/* (7) 圣殿 4 位常驻 NPC：实测空位，零遮挡                               */
/* ------------------------------------------------------------------ */

test('tier1 hub — 4 permanent npcs on verified free floor, zero [E] blocking', () => {
  const hubDefs = Object.values(HUB_NPC_REGISTRY);
  assert.equal(hubDefs.length, 4, 'exactly 4 hub npcs');
  assert.equal(new Set(hubDefs.map((d) => d.spriteBase)).size, 4, 'distinct hand-drawn sprites');

  const floor = buildHubWorld();
  for (const def of hubDefs) {
    // Inside the sanctuary hall (floor tiles tx 2..16, ty 4..10 → px 64..544 / 128..352)
    assert.ok(def.x > 64 + 8 && def.x < 544 - 8, `${def.id}: x ${def.x} inside hall`);
    assert.ok(def.y > 128 + 4 && def.y < 352 - 8, `${def.id}: y ${def.y} inside hall`);
    // Not inside any solid prop (visual overlap guard, 8px pad)
    for (const prop of floor.props) {
      if (!prop.solid) continue;
      const inside =
        Math.abs(def.x - prop.x) < prop.w / 2 + 8 && Math.abs(def.y - prop.y) < prop.h / 2 + 8;
      assert.ok(!inside, `${def.id} must not overlap solid prop ${prop.type}`);
    }
    // [E] priority: an npc closer than 76 to an interactive prop could eat
    // its input (npc scan runs before props in handleInteract).
    for (const prop of floor.props) {
      if (!prop.interactAction) continue;
      const d = Math.hypot(def.x - prop.x, def.y - prop.y);
      assert.ok(d >= 76, `${def.id} must stay ≥76 from interactive ${prop.type} (${prop.interactAction}), got ${d.toFixed(1)}`);
    }
  }
  // Spread: no two hub npcs stacked on the same spot
  for (let i = 0; i < hubDefs.length; i++) {
    for (let j = i + 1; j < hubDefs.length; j++) {
      const d = Math.hypot(hubDefs[i].x - hubDefs[j].x, hubDefs[i].y - hubDefs[j].y);
      assert.ok(d >= 60, `hub npcs ${hubDefs[i].id}/${hubDefs[j].id} must be ≥60 apart, got ${d.toFixed(1)}`);
    }
  }
});

/* ------------------------------------------------------------------ */
/* (8) hubStory：双语文案按进度分档                                      */
/* ------------------------------------------------------------------ */

test('tier1 hub dialogue — every hub npc speaks a bilingual line on every tier', () => {
  const ids = hubDialogueNpcIds();
  assert.equal(ids.length, 4, '4 hub npcs with dialogue');
  assert.deepEqual([...ids].sort(), [...Object.keys(HUB_NPC_REGISTRY)].sort(), 'dialogue table matches the hub registry');
  for (const id of ids) {
    for (const cleared of [0, 1, 5, 9, 10]) {
      const line = hubNpcLine(id, { vol1Cleared: cleared, vol2Started: false });
      assert.ok(line.zh.length > 4, `${id}@cleared=${cleared}: zh line non-trivial`);
      assert.ok(line.en.length > 4, `${id}@cleared=${cleared}: en line non-trivial`);
    }
  }
});

test('tier1 hub dialogue — tier progression monotonic, clamped at vol-1 completion', () => {
  assert.equal(hubDialogueTier({ vol1Cleared: 0, vol2Started: false }), 0);
  assert.equal(hubDialogueTier({ vol1Cleared: 2, vol2Started: false }), 1);
  assert.equal(hubDialogueTier({ vol1Cleared: 7, vol2Started: false }), 2);
  assert.equal(hubDialogueTier({ vol1Cleared: 9, vol2Started: false }), 2);
  assert.equal(hubDialogueTier({ vol1Cleared: 10, vol2Started: false }), 3);
  assert.equal(hubDialogueTier({ vol1Cleared: 3, vol2Started: true }), 3);
  // Post-vol-1 flavor swap is a real line change
  const before = hubNpcLine('hub_peddler', { vol1Cleared: 10, vol2Started: false });
  const after = hubNpcLine('hub_peddler', { vol1Cleared: 12, vol2Started: true });
  assert.notEqual(before.en, after.en, 'vol-2 start swaps the peddler line');
});
