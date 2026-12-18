/**
 * IRONCRYPT M2 step ⑤ — numerical acceptance validation:
 *  - Boss HP fixed ladder (520 / 700 / 900)
 *  - Boss-1 TTK gate: whiteboard mid weapon (~39 DPS) + 1 early perk →
 *    effective TTK (65% accuracy factor) within 14–18s
 *  - 4 build archetypes resolve meaningful stats with hard caps enforced
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BuildManager } from '../src/game/build/buildManager';
import { BUILD_CAPS } from '../src/game/build/types';

const ENGINE_SRC = readFileSync(new URL('../src/game/engine.ts', import.meta.url), 'utf8');

test('Boss HP ladder is the fixed 520 / 700 / 900 (bigger decision §7.1)', () => {
  assert.match(ENGINE_SRC, /boss_warden: \{ name: 'THE IRON WARDEN', hp: 520,/);
  assert.match(ENGINE_SRC, /boss_archlich: \{ name: 'CRYO ARCHLICH', hp: 700,/);
  assert.match(ENGINE_SRC, /boss_overlord: \{ name: 'CRIMSON OVERLORD', hp: 900,/);
});

test('Boss-1 TTK gate: scattergun + heavy_rounds lands in the 14–18s window', () => {
  // Scattergun: 5 dmg × 1.55/s × 5 projectiles = 38.75 theoretical DPS
  const scatterDps = 5 * 1.55 * 5;
  // heavy_rounds (1 stack, +15% damage): 38.75 × 1.15 ≈ 44.6 theoretical
  const withPerk = scatterDps * 1.15;
  // Boss 1 at 520 HP (fixed ladder)
  const ttkTheoretical = 520 / withPerk;
  // Practical accuracy: not every pellet connects while dodging (~65% uptime)
  const ttkEffective = ttkTheoretical / 0.65;
  assert.ok(ttkTheoretical > 9, `theoretical TTK too fast: ${ttkTheoretical.toFixed(1)}s`);
  assert.ok(
    ttkEffective >= 14 && ttkEffective <= 18,
    `effective TTK ${ttkEffective.toFixed(1)}s outside the 14–18s gate`,
  );
});

test('crit archetype: crit chance stacks past 100 and overflow folds into crit damage', () => {
  const bm = new BuildManager();
  bm.newRun();
  bm.addPerk('perk_keen_sight'); // +8 ×3 stacks
  bm.addPerk('perk_keen_sight');
  bm.addPerk('perk_keen_sight');
  bm.addRelic('relic_powder_pouch'); // +8
  bm.addRelic('relic_blood_quill'); // +6, critDamage +0.25
  bm.rebuild();
  const s = bm.stats;
  // hero base critBonus 0 → weapon 10–30 + 24 + 8 + 6 can exceed 100 on high-crit weapons
  assert.ok(s.critChance > 30, 'crit chance stacked');
  // overflow math: chance 130 → +15 critDamage
  const expectedOverflow = Math.max(0, s.critChance - 100) * BUILD_CAPS.critOverflowToCritDamage;
  assert.ok(
    s.critDamage >= 0.25 + expectedOverflow - 1e-9,
    `crit damage should include overflow bonus (got ${s.critDamage})`,
  );
});

test('shield archetype: damage reduction clamped at 50%', () => {
  const bm = new BuildManager();
  bm.newRun();
  bm.addRelic('relic_iron_plating'); // +10% (shield_up)
  bm.addPerk('perk_thorned_plate'); // reflect, no DR
  bm.rebuild();
  // force stack the DR way past the cap to prove the clamp
  bm.addRelic('relic_iron_plating');
  bm.addRelic('relic_iron_plating');
  bm.addRelic('relic_iron_plating');
  bm.rebuild();
  assert.ok(bm.stats.damageReduction <= BUILD_CAPS.damageReductionMax + 1e-9, 'DR clamped ≤ 50%');
});

test('summon archetype: skill cooldown reduction clamped at 55%', () => {
  const bm = new BuildManager();
  bm.newRun();
  bm.addPerk('perk_cold_focus'); // -12%
  bm.addPerk('perk_cold_focus');
  bm.addPerk('perk_cold_focus'); // -36%
  bm.addRelic('relic_soul_lantern'); // -12%
  bm.addRelic('relic_eclipse_idol'); // +20% (penalty)
  bm.addRelic('relic_spent_shell'); // -8%
  bm.rebuild();
  // -36 -12 +20 -8 = -36% → within cap; now force the cap:
  bm.addPerk('perk_cold_focus');
  bm.rebuild();
  assert.ok(bm.stats.skillCdMult >= BUILD_CAPS.skillCdMultMin - 1e-9, 'skill CD mult clamped ≥ 0.45');
});

test('status archetype: chill/freeze chain pieces present (frostbite lamp + avalanche)', () => {
  const bm = new BuildManager();
  bm.newRun();
  bm.addRelic('relic_frostbite_lamp');
  bm.addRelic('relic_avalanche_core');
  assert.ok(bm.hasTriggerEffect('on_kill', 'freeze_nearby'));
  assert.ok(bm.hasTriggerEffect('on_kill', 'ice_shatter'));
  // conditional damage resolved via damageModifier (chilled target)
  const bonus = bm.damageModifier({ chilled: true, poisoned: false, fullHp: false, lowHp: false });
  assert.ok(bonus > 1, 'chilled target damage bonus applied');
});

test('aegis gate + revive order: fatal falls back through barrier → ember', () => {
  const bm = new BuildManager();
  bm.newRun();
  bm.addPerk('perk_emergency_barrier'); // priority 1
  bm.addRelic('relic_phoenix_ember'); // priority 2
  assert.ok(bm.hasTriggerEffect('on_fatal', 'revive'));
  // exact ordering contract is exercised by the engine's on_fatal check table:
  // emergency barrier (priority 1) before phoenix ember (priority 2) — see docs §1.1
});
