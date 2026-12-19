import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  VOL1_MOBS,
  VOL1_MOBS_BY_ACT,
  VOL1_MOB_BY_ID,
  pickVol1MobForAct,
  type Vol1BehaviorId,
  type Vol1ProjectileStyle,
  type Vol1RigTemplate,
} from '../src/game/entities/vol1Mobs';
import { VOL1_DUNGEON_THEMES, getVol1DungeonTheme } from '../src/game/world/vol1DungeonThemes';

const ALL_RIGS: Vol1RigTemplate[] = [
  'humanoid_melee',
  'humanoid_ranged',
  'heavy_shield',
  'floating_mage',
  'winged_flyer',
  'quadruped_beast',
  'slime_blob',
  'colossus_golem',
  'turret_pillar',
  'shadow_assassin',
];

const ALL_BEHAVIORS: Vol1BehaviorId[] = [
  'slash_rush',
  'shield_bash',
  'spread_3',
  'sniper_line',
  'lob_pool',
  'boomerang_axe',
  'ring_8',
  'spiral_volley',
  'wall_charge',
  'blink_backstab',
  'suicide_burst',
  'cross_turret',
  'summon_adds',
  'support_buff',
  'cone_spray',
  'homing_arc',
];

const ALL_PROJECTILES: Vol1ProjectileStyle[] = [
  'bone_spear',
  'iron_bolt',
  'venom_glob',
  'holy_lance',
  'crimson_crescent',
  'spinning_axe',
  'frost_icicle',
  'oil_bomb',
  'ghost_wisp',
  'arc_orb',
  'shadow_wave',
  'sniper_beam',
  'ember_flame',
  'rock_boulder',
];

test('Vol 1 bestiary contains exactly 90 unique mobs (10 acts × 9 mobs each)', () => {
  assert.equal(VOL1_MOBS.length, 90);
  const ids = new Set(VOL1_MOBS.map((m) => m.id));
  assert.equal(ids.size, 90);

  for (let act = 1; act <= 10; act++) {
    const actMobs = VOL1_MOBS_BY_ACT[act];
    assert.ok(actMobs, `Missing mobs for Act ${act}`);
    assert.equal(actMobs.length, 9, `Act ${act} should have 9 mobs`);
    const cells = new Set(actMobs.map((m) => `${m.cellCol},${m.cellRow}`));
    assert.equal(cells.size, 9, `Act ${act} should occupy all 9 cells of 3x3 sheet`);
    assert.ok(VOL1_MOB_BY_ID[pickVol1MobForAct(act, () => 0.5).id]);
  }
});

test('Vol 1 bestiary covers all 10 rig templates, 16 behaviors, and 14 projectile styles', () => {
  const rigs = new Set(VOL1_MOBS.map((m) => m.rigTemplate));
  const behaviors = new Set(VOL1_MOBS.map((m) => m.behavior));
  const projs = new Set(VOL1_MOBS.map((m) => m.projectileStyle));

  for (const r of ALL_RIGS) assert.ok(rigs.has(r), `Missing rig template ${r}`);
  for (const b of ALL_BEHAVIORS) assert.ok(behaviors.has(b), `Missing behavior ${b}`);
  for (const p of ALL_PROJECTILES) assert.ok(projs.has(p), `Missing projectile style ${p}`);
});

test('Vol 1 10-Act sprite sheets and 10-Act dungeon tilesets all exist on disk and are distinct', () => {
  const root = process.cwd();
  const seenFloorColors = new Set<string>();

  for (let act = 1; act <= 10; act++) {
    const pad = String(act).padStart(2, '0');
    const mobPng = path.join(root, `public/assets/sprites/vol1/act${pad}_mobs.png`);
    const tilePng = path.join(root, `public/assets/tiles/vol1/act${pad}_tiles.png`);
    assert.ok(fs.existsSync(mobPng), `Missing sprite sheet ${mobPng}`);
    assert.ok(fs.existsSync(tilePng), `Missing tileset ${tilePng}`);

    const theme = getVol1DungeonTheme(act);
    assert.ok(theme, `Missing dungeon theme for Act ${act}`);
    assert.equal(theme.themeKey, `vol1_act${pad}`);
    seenFloorColors.add(`${theme.palette.floorA}|${theme.palette.wallTrim}|${theme.ambientParticle}`);
  }
  assert.equal(Object.keys(VOL1_DUNGEON_THEMES).length, 10);
  assert.equal(seenFloorColors.size, 10, 'Every Act 1..10 should have a distinct visual palette & atmosphere');
});
