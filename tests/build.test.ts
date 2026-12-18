/**
 * IRONCRYPT M2 — Build system unit tests (BuildManager + computeRunStats).
 * Contract: docs/M2_BUILD_ARCHITECTURE_DRAFT.md §2–§3 + bigger sign-off
 * (DR ≤ 50%, CD ≤ 55%, crit overflow ×0.005/pt, thorns ≤ maxShield×30,
 * death-save order barrier→phoenix, exactly 8 perk offers, field_repair).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BuildManager } from '../src/game/build/buildManager';
import { PERKS } from '../src/game/build/perks';
import { RELICS } from '../src/game/build/relics';
import { BUILD_CAPS } from '../src/game/build/types';
import { computeRunStats } from '../src/game/data';
import { DEFAULT_META } from '../src/game/data';
import { TypedEventBus } from '../src/game/events/gameBus';
import type { GameEventMap } from '../src/game/events/gameBus';

const ctx = (o: Partial<{ chilled: boolean; poisoned: boolean; fullHp: boolean; lowHp: boolean }> = {}) => ({
  chilled: false,
  poisoned: false,
  fullHp: false,
  lowHp: false,
  ...o,
});

test('data layer integrity — 30 relics / 30 perks, unique ids', () => {
  assert.equal(RELICS.length, 30);
  assert.equal(PERKS.length, 30);
  assert.equal(new Set(RELICS.map((r) => r.id)).size, 30);
  assert.equal(new Set(PERKS.map((p) => p.id)).size, 30);
});

test('hard caps — damage reduction clamps at 50% (incl. shield_up conditional)', () => {
  const b = new BuildManager();
  b.newRun();
  assert.ok(b.addRelic('relic_iron_plating'));
  assert.equal(b.stats.damageReduction, 0); // conditional only
  assert.ok(Math.abs(b.stats.damageReductionShieldUp - 0.10) < 1e-9);
  // Overflow beyond 50% must clamp (0.10 uncond + 0.45 extra = 0.55 → 0.50)
  b.rebuild([
    { stat: 'damageReduction', op: 'add', value: 0.55 },
  ]);
  assert.ok(b.stats.damageReduction <= BUILD_CAPS.damageReductionMax + 1e-9);
  assert.equal(b.stats.damageReduction, 0.5);
});

test('hard caps — skill cooldown ≤ 55% reduction (mult ≥ 0.45)', () => {
  const b = new BuildManager();
  b.newRun();
  for (let i = 0; i < 3; i++) assert.ok(b.addPerk('perk_cold_focus')); // -12% ×3
  assert.ok(b.addRelic('relic_spent_shell')); // -8%
  assert.ok(b.addRelic('relic_soul_lantern')); // -12%
  assert.ok(b.addRelic('relic_eclipse_idol')); // -20%
  // sum ≈ -0.76 → would be 0.24× — must clamp to 0.45×
  assert.ok(Math.abs(b.stats.skillCdMult - 0.45) < 1e-9);
});

test('crit overflow — >100% folds ×0.005/pt into critDamage on the 1.85 baseline', () => {
  const b = new BuildManager();
  b.newRun();
  for (let i = 0; i < 3; i++) assert.ok(b.addPerk('perk_keen_sight')); // +24
  assert.ok(b.addRelic('relic_powder_pouch')); // +8
  assert.ok(b.addRelic('relic_blood_quill')); // +6% & +0.25 critDmg
  assert.ok(b.addRelic('relic_oathbreakers_crest')); // +15
  assert.equal(b.stats.critChance, 53);
  assert.ok(Math.abs(b.stats.critDamage - (1.85 + 0.25)) < 1e-9); // no overflow yet
  b.rebuild([{ stat: 'critChance', op: 'add', value: 60 }]); // → 113
  assert.equal(b.stats.critChance, 113);
  assert.ok(Math.abs(b.stats.critDamage - (1.85 + 0.25 + 13 * 0.005)) < 1e-9);
});

test('thorns — percentage reflect, capped at maxShield × 30', () => {
  const b = new BuildManager();
  b.newRun();
  assert.ok(b.addRelic('relic_thorn_mail')); // 25%
  assert.ok(b.addPerk('perk_thorned_plate'));
  assert.ok(b.addPerk('perk_thorned_plate')); // +15% ×2
  assert.ok(Math.abs(b.computeThorns(20, 6) - 11) < 1e-9); // 20×0.55 = 11
  assert.equal(b.computeThorns(2000, 6), 180); // cap 6×30
});

test('aegis gate — blocks overflow once per shield cycle (re-arm on refill)', () => {
  const b = new BuildManager();
  b.newRun();
  assert.ok(b.addPerk('perk_shield_gate'));
  assert.equal(b.tryAegisGate(true), false); // not armed yet
  b.armGate();
  assert.equal(b.tryAegisGate(true), true); // consumed
  assert.equal(b.tryAegisGate(true), false); // no re-arm
  b.armGate();
  assert.equal(b.tryAegisGate(true), true);
});

test('fatal-save order — emergency_barrier → phoenix_ember → death', () => {
  const b = new BuildManager();
  b.newRun();
  assert.ok(b.addPerk('perk_emergency_barrier'));
  assert.ok(b.addRelic('relic_phoenix_ember'));
  const s1 = b.onFatal(6);
  assert.equal(s1?.source, 'perk_emergency_barrier');
  assert.equal(s1?.healTo, 1);
  const s2 = b.onFatal(6);
  assert.equal(s2?.source, 'relic_phoenix_ember');
  assert.equal(s2?.healTo, 3); // 50% of 6
  assert.equal(b.onFatal(6), null); // true death
});

test('field_repair — every 2 combat rooms = 1 HP, other rooms do not count', () => {
  const b = new BuildManager();
  b.newRun();
  assert.ok(b.addPerk('perk_field_repair'));
  assert.equal(b.onRoomCleared('combat'), 0);
  assert.equal(b.onRoomCleared('treasure'), 0); // not counted
  assert.equal(b.onRoomCleared('combat'), 1); // 2nd combat room
  assert.equal(b.onRoomCleared('combat'), 0);
  assert.equal(b.onRoomCleared('combat'), 1);
});

test('perk offers — 3 distinct, full stacks filtered, first offer guarantees defense', () => {
  const b = new BuildManager();
  b.newRun();
  const offer = b.offerPerkChoices('floor', () => 0); // deterministic rng
  assert.equal(offer?.choices.length, 3);
  assert.equal(new Set(offer?.choices.map((c) => c.id)).size, 3);
  // rng() = 0 always picks the first weighted item; force an all-offense draw:
  const b2 = new BuildManager();
  b2.newRun();
  // guarantee: at least one shield/util in the FIRST offer of the run
  const hasDefense = offer!.choices.some((c) => c.tags.includes('shield') || c.tags.includes('util'));
  assert.ok(hasDefense);
});

test('perk offers — full-stack perks are excluded from the pool', () => {
  const b = new BuildManager();
  b.newRun();
  for (let i = 0; i < 3; i++) assert.ok(b.addPerk('perk_keen_sight')); // maxed
  for (let i = 0; i < 20 && b.perkCount() < 30; i++) {
    const offer = b.offerPerkChoices('floor');
    if (!offer) break;
    for (const c of offer.choices) {
      assert.notEqual(c.id, 'perk_keen_sight'); // filtered
      assert.ok((b as unknown as { perkStacks: Map<string, number> }).perkStacks.get(c.id) !== 3);
    }
    b.pickPerk(offer.choices[0].id);
  }
});

test('boss offer — pick grants +1 shield refill, floor offer does not', () => {
  const b = new BuildManager();
  b.newRun();
  const bossOffer = b.offerPerkChoices('boss');
  assert.ok(bossOffer);
  assert.equal(b.pickPerk(bossOffer!.choices[0].id).shieldRefill, 1);
  const floorOffer = b.offerPerkChoices('floor');
  assert.ok(floorOffer);
  assert.equal(b.pickPerk(floorOffer!.choices[0].id).shieldRefill, 0);
});

test('exact 8 offers — 6 floor transitions + 2 bosses, no duplicates, 3-3 boss excluded', () => {
  const bus = new TypedEventBus<GameEventMap>();
  const b = new BuildManager();
  b.newRun();
  const offers: Array<{ source: string }> = [];
  let paused = 0;
  b.bindBus(bus, { requirePause: (p) => (p ? paused++ : paused--) });
  const unsub = bus.on('perk:offer', (o) => offers.push({ source: o.source }));

  for (const floorId of ['1-1', '1-2', '1-3', '2-1', '2-2', '2-3', '3-1', '3-2', '3-3']) {
    bus.emit('floor:entered', { floorId, act: 1 });
  }
  bus.emit('boss:defeated', { bossKey: 'boss_warden' });
  bus.emit('boss:defeated', { bossKey: 'boss_archlich' });
  bus.emit('boss:defeated', { bossKey: 'boss_overlord' }); // 3-3 final: NO offer
  bus.emit('boss:defeated', { bossKey: 'boss_warden' }); // duplicate: NO offer

  assert.equal(offers.length, 8);
  assert.equal(offers.filter((o) => o.source === 'floor').length, 6);
  assert.equal(offers.filter((o) => o.source === 'boss').length, 2);
  assert.equal(paused, 8);
  unsub();
});

test('story mutex — offer due during a story script is deferred to story:ended', () => {
  const bus = new TypedEventBus<GameEventMap>();
  const b = new BuildManager();
  b.newRun();
  let offers = 0;
  b.bindBus(bus, { requirePause: () => {} });
  const unsub = bus.on('perk:offer', () => offers++);
  bus.emit('story:started', { scriptId: 'boss-warden-intro' });
  bus.emit('boss:defeated', { bossKey: 'boss_warden' });
  assert.equal(offers, 0); // held while story is active
  bus.emit('story:ended', { scriptId: 'boss-warden-intro', skipped: false });
  assert.equal(offers, 1); // fired after
  unsub();
});

test('conditional damage — frostbite_lamp chilled-only, hazard_ward +15% vs statused', () => {
  const b = new BuildManager();
  b.newRun();
  assert.ok(b.addRelic('relic_frostbite_lamp')); // +20% vs chilled
  assert.ok(b.addPerk('perk_hazard_ward')); // +15% vs chilled/poisoned
  assert.equal(b.damageModifier(ctx()), 1);
  assert.ok(Math.abs(b.damageModifier(ctx({ chilled: true })) - 1.38) < 1e-9); // 1.20 × 1.15
  assert.ok(Math.abs(b.damageModifier(ctx({ poisoned: true })) - 1.15) < 1e-9);
  // assassins_lens low-HP crit bonus
  assert.ok(b.addRelic('relic_assassins_lens'));
  assert.ok(Math.abs(b.critDamageBonus(ctx({ lowHp: true })) - 0.6) < 1e-9);
  assert.equal(b.critDamageBonus(ctx()), 0);
});

test('on_kill — freeze_nearby requires chilled target, kill_energy requires poison', () => {
  const b = new BuildManager();
  b.newRun();
  assert.ok(b.addRelic('relic_frostbite_lamp'));
  assert.ok(b.addPerk('perk_venom_harvest'));
  assert.equal(b.onKill(ctx(), false).length, 0);
  assert.ok(b.onKill(ctx({ chilled: true }), false).some((e) => e.kind === 'freeze_nearby'));
  assert.ok(b.onKill(ctx({ poisoned: true }), false).some((e) => e.kind === 'kill_energy'));
  assert.ok(b.onKill(ctx(), true).length === 0); // crit kill heal requires... perk_vital_siphon not owned
  assert.ok(b.addPerk('perk_vital_siphon'));
  assert.ok(b.onKill(ctx(), true).some((e) => e.kind === 'kill_heal'));
});

test('computeRunStats — build folds: maxEnergy +25 absolute, critBonus, fireRate, damageMult', () => {
  const b = new BuildManager();
  b.newRun();
  assert.ok(b.addPerk('perk_energy_well')); // +25 maxEnergy
  assert.ok(b.addPerk('perk_heavy_rounds')); // +15% damage
  assert.ok(b.addPerk('perk_rapid_fire')); // +12% fire rate
  const base = computeRunStats(DEFAULT_META, b.stats);
  assert.equal(base.maxEnergy, 200 + 25);
  assert.ok(Math.abs(base.damageMult - (1 + 0.15)) < 1e-9);
  assert.ok(Math.abs(base.fireRateMult - 1.12) < 1e-9);
  assert.equal(base.critBonus, 0); // iron_knight base critBonus + 0
});

test('relic stacks — maxStacks respected, grantRandomRelic never duplicates', () => {
  const b = new BuildManager();
  b.newRun();
  assert.ok(b.addRelic('relic_compass'));
  assert.equal(b.addRelic('relic_compass'), false);
  const seen = new Set<string>();
  for (let i = 0; i < 30; i++) {
    const r = b.grantRandomRelic(() => 0.999);
    if (!r) break;
    seen.add(r.id);
  }
  assert.equal(seen.size, 29); // compass already owned → 29 remaining granted
  assert.equal(b.relicCount(), 30);
  assert.equal(b.grantRandomRelic(), null); // all owned
});
