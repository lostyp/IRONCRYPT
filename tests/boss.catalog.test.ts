/**
 * IRONCRYPT E2-a / V1-A — boss catalog + pattern runner tests.
 * (a) FULL sweep: every Act 01–29 bundle boss resolves to a catalog entry +
 *     the 3 hidden bosses (32 entries)
 * (a2) V1-A HP pass: 卷一 mids 500→740, Warden 1020, Lampwright 780
 * (b) focus keys boss_act01_otto / boss_warden: 3 ordered phases, non-empty
 *     pattern tables, correct phase resolution + HP-bar tick marks
 * (c) patternRunner: ring/aimed/wall/summon fire, spiral persists, charge
 *     moves + contacts, phase transitions reset the queue
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACT_BUNDLES_BY_ACT } from '../src/game/story/acts';
import { BOSS_CATALOG, bossEntry, bossPhaseAt, bossPhaseTicks } from '../src/game/boss/bossCatalog';
import {
  initBossPatternRuntime,
  runBossPatterns,
  type BossPatternHost,
} from '../src/game/boss/patternRunner';

/* --------------------------- (a) coverage ---------------------------- */

const HIDDEN_BOSS_KEYS = ['boss_pale_mirror', 'boss_oathbroken', 'boss_abyss_echo'] as const;

/** V1-A: full sweep — every Act 01–29 bundle boss + the 3 hidden bosses. */
test('every Act 01–29 bundle boss id resolves to a catalog entry (+ 3 hidden)', () => {
  for (let act = 1; act <= 29; act++) {
    const id = ACT_BUNDLES_BY_ACT[act].boss?.id;
    assert.ok(id, `act ${act} bundle declares a boss`);
    const entry = bossEntry(id);
    assert.ok(entry, `act ${act} boss ${id} has a catalog entry`);
    assert.equal(entry.act, act);
    assert.ok(entry.phases.length >= 2, `${id} has ≥2 phases`);
    assert.ok(entry.base.hp > 0 && entry.base.speed > 0 && entry.base.radius > 0);
  }
  // Act 30 has no act boss (final trial = Boss Rush entrance)
  assert.ok(!ACT_BUNDLES_BY_ACT[30].boss, 'act 30 declares no boss');
  // 3 hidden bosses present with their own entries
  for (const key of HIDDEN_BOSS_KEYS) {
    const entry = bossEntry(key);
    assert.ok(entry, `hidden boss ${key} has a catalog entry`);
    assert.equal(entry.phases.length >= 2, true, `${key} has ≥2 phases`);
  }
  // registry integrity: unique keys, act coverage = 1..29 + hidden acts 14/24/27
  assert.equal(new Set(Object.keys(BOSS_CATALOG)).size, Object.keys(BOSS_CATALOG).length);
  const acts = Object.values(BOSS_CATALOG).map((e) => e.act).sort((a, b) => a - b);
  const expectedActs = [...Array.from({ length: 29 }, (_, i) => i + 1), 14, 24, 27].sort((a, b) => a - b);
  assert.deepEqual(acts, expectedActs);
  assert.equal(Object.keys(BOSS_CATALOG).length, 32, '29 act bosses + 3 hidden bosses');
});

/* ---------------------- (a2) V1-A volume-1 HP retune ---------------------- */

test('V1-A HP pass — Act 01–08 mids 500→740, Warden 1020, Lampwright 780 (arena untouched)', () => {
  const expected: Array<[string, number]> = [
    ['boss_act01_otto', 500],
    ['boss_act02_twinfang', 535],
    ['boss_act03_shade', 570],
    ['boss_act04_rin', 605],
    ['boss_act05_cagemaster', 640],
    ['boss_act06_hall', 675],
    ['boss_act07_deacon', 710],
    ['boss_act08_ironvisage', 740],
    ['boss_warden', 1020],
    ['boss_act10_lampwright', 780],
  ];
  for (const [key, hp] of expected) {
    assert.equal(BOSS_CATALOG[key].base.hp, hp, `${key} hp`);
  }
  // gradient strictly increasing across Act 01–08 mids
  const mids = expected.slice(0, 8).map(([key]) => BOSS_CATALOG[key].base.hp);
  for (let i = 1; i < mids.length; i++) assert.ok(mids[i] > mids[i - 1], `hp gradient at act 0${i + 1}`);
});

/* ------------------------ (b) focus keys + phases ------------------------ */

test('boss_act01_otto & boss_warden — 3 ordered phases, patterns non-empty, ticks', () => {
  for (const key of ['boss_act01_otto', 'boss_warden']) {
    const entry = BOSS_CATALOG[key];
    assert.equal(entry.phases.length, 3, `${key} has 3 phases`);
    const pct = entry.phases.map((p) => p.untilHpPct);
    assert.deepEqual(pct, [...pct].sort((a, b) => b - a), 'untilHpPct descending');
    for (const [i, phase] of entry.phases.entries()) {
      assert.ok(phase.patterns.length > 0, `${key} phase ${i} has patterns`);
      assert.ok(phase.label.zh && phase.label.en, `${key} phase ${i} labeled zh/en`);
    }
    const ticks = bossPhaseTicks(entry);
    assert.deepEqual(ticks, pct.filter((v) => v > 0).sort((a, b) => a - b), 'interior phase bounds, ascending');
    assert.equal(ticks.length, entry.phases.length - 1, 'one tick per phase boundary');
  }
  assert.deepEqual(bossPhaseTicks(BOSS_CATALOG.boss_act01_otto), [0.3, 0.6]);
  assert.deepEqual(bossPhaseTicks(BOSS_CATALOG.boss_warden), [0.33, 0.66]);
  // Act 09 Iron Warden keeps its canonical key & Act mapping
  assert.equal(BOSS_CATALOG.boss_warden.act, 9);
  assert.equal(BOSS_CATALOG.boss_act01_otto.name, 'GATEWARDEN OTTO');
});

test('bossPhaseAt — resolves the active phase by hp fraction', () => {
  const entry = BOSS_CATALOG.boss_act01_otto;
  assert.equal(bossPhaseAt(entry, 1.0), entry.phases[0]);
  assert.equal(bossPhaseAt(entry, 0.8), entry.phases[0]); // > 0.6
  assert.equal(bossPhaseAt(entry, 0.6), entry.phases[1]); // 0.6 not > 0.6 → phase 2
  assert.equal(bossPhaseAt(entry, 0.31), entry.phases[1]); // 0.31 > 0.3 → still phase 2
  assert.equal(bossPhaseAt(entry, 0.29), entry.phases[2]); // ≤ 0.3 → phase 3
  const warden = BOSS_CATALOG.boss_warden;
  assert.equal(bossPhaseAt(warden, 0.34), warden.phases[1]);
  assert.equal(bossPhaseAt(warden, 0.33), warden.phases[2]);
});

/* --------------------------- (c) pattern runner --------------------------- */

interface Bullet {
  x: number;
  y: number;
  angle: number;
  speed: number;
  damage: number;
  color: string;
  radius: number;
}
function makeHost(boss: { x: number; y: number; hp: number; maxHp: number }) {
  const calls = { bullets: [] as Bullet[], summons: [] as string[], playerHits: [] as number[], phaseChanges: [] as number[] };
  const player = { x: boss.x + 200, y: boss.y };
  // stable actor — the runner mutates x/y on charge, tests read them back
  const actor = { id: 1, radius: 22, ...boss };
  const host: BossPatternHost = {
    boss: () => actor,
    playerPos: () => player,
    playerRadius: () => 11,
    spawnBullet: (x, y, angle, speed, damage, color, radius) => void calls.bullets.push({ x, y, angle, speed, damage, color, radius }),
    summon: (type) => void calls.summons.push(type),
    damagePlayer: (amount) => void calls.playerHits.push(amount),
    onPhaseChange: (idx) => void calls.phaseChanges.push(idx),
  };
  return { host, calls, player, actor };
}

test('ring step spawns exactly `count` bullets around the boss', () => {
  const entry = BOSS_CATALOG.boss_act01_otto;
  const rt = initBossPatternRuntime();
  const { host, calls, actor } = makeHost({ x: 0, y: 0, hp: 300, maxHp: 340 }); // phase 1
  rt.timer = 0; // fire immediately
  // Phase 1 first step is a 10-ring; run one frame after timer expiry.
  for (let i = 0; i < 30 && calls.bullets.length === 0; i++) runBossPatterns(entry, 0.016, rt, host);
  assert.equal(calls.bullets.length, 10);
  assert.equal(calls.bullets.every((b) => b.speed === 170), true, 'phase-1 ring speed');
  assert.ok(Math.abs(actor.x) < 1e-9 && Math.abs(actor.y) < 1e-9, 'ring does not move the boss');
});

test('phase transition resets the queue and fires onPhaseChange', () => {
  const entry = BOSS_CATALOG.boss_act01_otto;
  const rt = initBossPatternRuntime();
  const { host, calls, actor } = makeHost({ x: 0, y: 0, hp: 340, maxHp: 340 });
  // run phase 1 for a while, then drop hp below 0.3 → phase 3
  for (let i = 0; i < 240; i++) runBossPatterns(entry, 0.016, rt, host);
  actor.hp = 100; // ~29% → phase 3
  runBossPatterns(entry, 0.016, rt, host);
  assert.ok(calls.phaseChanges.includes(2), `phase 3 entered: ${calls.phaseChanges}`);
  assert.equal(rt.stepIdx % entry.phases[2].patterns.length, Math.min(1, rt.stepIdx), 'queue restarted in the new phase');
});

test('charge step moves the boss and damages the player on contact', () => {
  const entry = BOSS_CATALOG.boss_act01_otto;
  const rt = initBossPatternRuntime();
  const { host, calls, player, actor } = makeHost({ x: 0, y: 0, hp: 100, maxHp: 340 }); // phase 3
  player.x = 90; // player close on the +x axis
  player.y = 0;
  // drive until a charge begins (step 2 in phase-3 queue)
  let guard = 0;
  while (rt.chargeLeft <= 0 && guard++ < 400) runBossPatterns(entry, 0.016, rt, host);
  assert.ok(rt.chargeLeft > 0, 'charge engaged');
  const xBefore = actor.x;
  runBossPatterns(entry, 0.05, rt, host);
  assert.ok(actor.x > xBefore, 'boss moved toward the player');
  // keep charging until contact (player radius 11 + boss 22 + 4 ⇒ contact at x≈37)
  guard = 0;
  while (rt.chargeLeft > 0 && guard++ < 200) runBossPatterns(entry, 0.016, rt, host);
  assert.equal(calls.playerHits.length, 1);
  assert.equal(calls.playerHits[0], 2, 'charge damage');
});

test('spiral persists for its duration (multiple volleys before advancing)', () => {
  const entry = BOSS_CATALOG.boss_act01_otto;
  const rt = initBossPatternRuntime();
  const { host, calls } = makeHost({ x: 0, y: 0, hp: 100, maxHp: 340 }); // phase 3: spiral is step 1
  // phase-3 queue: spiral(1.6s) → charge → wall → ring → pause; count spiral volleys
  let volleys = 0;
  let sawNonSpiral = false;
  let guard = 0;
  const bulletsAfterSpiralStart = () => calls.bullets.length;
  let mark = -1;
  while (guard++ < 300) {
    runBossPatterns(entry, 0.016, rt, host);
    if (rt.stepIdx % entry.phases[2].patterns.length === 1) {
      // left the spiral step
      sawNonSpiral = true;
      break;
    }
    if (mark === -1) mark = bulletsAfterSpiralStart();
    else if (calls.bullets.length > mark) volleys++;
  }
  assert.ok(sawNonSpiral, 'advanced past the spiral');
  assert.ok(volleys >= 3, `spiral persisted across ≥3 volleys (got ${volleys + 1})`);
});

test('summon step requests minions via the host', () => {
  // Use a catalog entry whose phase 1 summons (act03 shade or act05 cagemaster)
  const entry = BOSS_CATALOG.boss_act05_cagemaster;
  const rt = initBossPatternRuntime();
  const { host, calls } = makeHost({ x: 0, y: 0, hp: 420, maxHp: 420 });
  let guard = 0;
  while (calls.summons.length === 0 && guard++ < 300) runBossPatterns(entry, 0.016, rt, host);
  assert.equal(calls.summons.length, 2, 'cagemaster summons 2 turrets');
  assert.equal(calls.summons[0], 'cursed_turret');
});
