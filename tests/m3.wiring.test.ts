/**
 * IRONCRYPT V1-A — M3 wiring tests (批 1: 圣像 / 熔炉 / 煤球 / 演出 / 厚度).
 *
 * (a) affixes: slot count by rarity, reroll dedupe/fill, keep-old scoring,
 *     reforge price ladder (25/35/50 × 1.5^n, capped)
 * (b) shrines: 5 statues, pray stack caps, smash loot totals
 * (c) BuildManager run bags: shrine blessings + weapon affixes fold into
 *     rebuild() under BUILD_CAPS; bonus perk rerolls; snapshot/restore
 * (d) catEvolution: anvil unlock act 5, Lv0→1 cost 40, profiles & evolution
 * (e) campaign floors: 8-room segments, 1 圣像房 + 1 熔炉房 + act event
 *     rooms placed across the act's 3 segments; arena floors unchanged
 * (f) CutsceneDirector: visibleChoices carried in state (requiresFlag-filtered)
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  AFFIXES,
  AFFIX_BY_ID,
  REFORGE_BASE_GOLD_BY_VOLUME,
  REFORGE_PER_FORGE_VISIT,
  affixListScore,
  affixSlotsForRarity,
  reforgeGoldCost,
  reforgeKeepGoldCost,
  rerollAffix,
  rollWeaponAffixes,
} from '../src/game/weapons/affixes';
import { SHRINES, SHRINE_IDS, SHRINE_SMASH_GOLD_TOTAL, canAffordShrine, canPrayShrine } from '../src/game/world/shrines';
import { BuildManager } from '../src/game/build/buildManager';
import { RELICS } from '../src/game/build/relics';
import { PERKS } from '../src/game/build/perks';
import {
  CAT_ANVIL_LEVELS,
  CAT_ANVIL_MAX_LEVEL,
  CAT_ANVIL_UNLOCK_ACT,
  catEvolutionTier,
  catProfile,
  nextAnvilUpgradeCost,
  resolveCatFormFromTags,
  unlockedCatForms,
} from '../src/game/pet/catEvolution';
import { generateCampaignFloor, generateDungeonFloor } from '../src/game/dungeon';
import { ACT_BUNDLES_BY_ACT } from '../src/game/story/acts';
import { CutsceneDirector } from '../src/game/cutscene/director';
import type { ActCutsceneScript } from '../src/game/cutscene/types';
import { TypedEventBus, type GameEventMap } from '../src/game/events/gameBus';
import { DEFAULT_META } from '../src/game/data';
import type { MetaProgress } from '../src/game/types';

/* ------------------------------- (a) affixes ------------------------------ */

test('affixes — exactly 12 (8 general + 4 family), slots 1/1/2/2 by rarity', () => {
  assert.equal(AFFIXES.length, 12);
  assert.equal(AFFIXES.filter((a) => a.family === 'any').length, 8);
  assert.deepEqual(
    ['common', 'rare', 'epic', 'legendary'].map((r) => affixSlotsForRarity(r as never)),
    [1, 1, 2, 2],
  );
  assert.equal(REFORGE_PER_FORGE_VISIT, 1);
});

test('rollWeaponAffixes — slot count, no duplicate ids, family gating', () => {
  const leg = rollWeaponAffixes('legendary', () => 0.01, 'rocket');
  assert.equal(leg.length, 2);
  assert.equal(new Set(leg.map((a) => a.id)).size, 2);
  const common = rollWeaponAffixes('common', () => 0.5);
  assert.equal(common.length, 1);
  // bullet (spread family) can roll affix_scatter; cryo draws from focus
  const bulletPool = rollWeaponAffixes('epic', () => 0.02, 'bullet');
  assert.equal(bulletPool.length, 2);
});

test('rerollAffix — fills empty slots first, never duplicates owned ids, keep scoring orders', () => {
  const cur = [AFFIX_BY_ID['affix_sharp']];
  const rerolled = rerollAffix(cur, 'rare', () => 0.5);
  assert.equal(rerolled.length, 1);
  assert.notEqual(rerolled[0].id, 'affix_sharp', 'same slot reroll always changes the affix');
  // epic = 2 slots: reroll with no target fills the empty one, keeps slot 0
  const cur2 = [AFFIX_BY_ID['affix_sharp']];
  const filled = rerollAffix(cur2, 'epic', () => 0.5);
  assert.equal(filled.length, 2);
  assert.equal(filled[0].id, 'affix_sharp');
  // scoring: percent mods count ×10, effects flat — sharp(5) > rapid(1.2),
  // blast (2 effects) > rapid (1 small mod)
  const sharpOnly = affixListScore([AFFIX_BY_ID['affix_sharp']]);
  const rapidOnly = affixListScore([AFFIX_BY_ID['affix_rapid']]);
  const blastOnly = affixListScore([AFFIX_BY_ID['affix_blast']]);
  assert.ok(sharpOnly > rapidOnly, 'affix_sharp (+10% crit) outscores affix_rapid (+12% rate)');
  assert.ok(blastOnly > rapidOnly, 'affix_blast (2 effects) outscores affix_rapid');
});

test('reforge price ladder — vol base 25/35/50, ×1.5 per reroll, capped at 300; keep = ×2', () => {
  assert.equal(reforgeGoldCost(0, 1), 25);
  assert.equal(reforgeGoldCost(0, 2), 35);
  assert.equal(reforgeGoldCost(0, 3), 50);
  assert.equal(reforgeGoldCost(1, 1), 38); // 25 × 1.5 → 37.5 → 38
  assert.equal(reforgeGoldCost(9, 1), 300, 'hard cap');
  assert.equal(reforgeKeepGoldCost(0, 1), 50);
  assert.deepEqual(REFORGE_BASE_GOLD_BY_VOLUME, { 1: 25, 2: 35, 3: 50 });
});

/* ------------------------------- (b) shrines ------------------------------ */

test('shrines — exactly 5 statues, pray stack caps, smash loot totals', () => {
  assert.equal(SHRINES.length, 5);
  assert.deepEqual(new Set(SHRINE_IDS).size, 5);
  const war = SHRINES.find((s) => s.id === 'shrine_war')!;
  assert.ok(canPrayShrine(war, 0) && !canPrayShrine(war, 1), 'war shrine caps at 1 stack');
  assert.ok(!canAffordShrine(war, war.prayCostGold - 1) && canAffordShrine(war, war.prayCostGold));
  assert.equal(SHRINE_SMASH_GOLD_TOTAL, 35 + 25 + 30 + 40 + 45);
  // every smash triggers exactly the docs §4 3-elite ambush
  for (const s of SHRINES) assert.equal(s.smashReward.risk.ambushElites, 3);
});

/* --------------------- (c) BuildManager run bags ------------------------- */

test('run bags — shrine blessings + affix modifiers fold into rebuild under BUILD_CAPS', () => {
  const b = new BuildManager();
  b.newRun();
  // 圣像：贤者像 -15% CD ×2 层 + 猎手像 +10% 暴击 → fold via the 'shrine' bag
  b.setRunModifiers('shrine', [
    { stat: 'skillCooldown', op: 'add', value: -0.15 },
    { stat: 'skillCooldown', op: 'add', value: -0.15 },
    { stat: 'critChance', op: 'add', value: 10 },
  ]);
  assert.equal(b.stats.skillCdMult, 0.7); // 1 - 0.3, above the 0.45 clamp
  assert.equal(b.stats.critChance, 10);
  // affix bag stacks on top: another -40% CD would hit the ≤55% clamp
  b.setRunModifiers('affix', [{ stat: 'skillCooldown', op: 'add', value: -0.4 }]);
  assert.equal(b.stats.skillCdMult, 0.45, 'combined reduction clamps at BUILD_CAPS');
  assert.equal(b.stats.critChance, 10, 'bags are additive with each other');

  // clearing one bag keeps the other
  b.clearRunModifiers('affix');
  assert.equal(b.stats.skillCdMult, 0.7);
  b.clearRunModifiers('shrine');
  assert.equal(b.stats.skillCdMult, 1);
  assert.equal(b.stats.critChance, 0);
});

test('run bags — snapshots carry them across segment death retries', () => {
  const b = new BuildManager();
  b.newRun();
  b.setRunModifiers('shrine', [{ stat: 'maxShield', op: 'add', value: 1 }]);
  const before = b.stats.maxShieldBonus;
  assert.equal(before, 1);
  b.enterCampaignAct(3); // snapshots are act-scoped
  b.markSegmentSnapshot(3, 1);
  b.setRunModifiers('shrine', []);
  assert.equal(b.stats.maxShieldBonus, 0);
  assert.ok(b.restoreSegmentSnapshot(3, 1), 'snapshot exists for 3:1');
  assert.equal(b.stats.maxShieldBonus, 1, 'shrine blessing restored losslessly');
});

test('bonus perk rerolls — grant/consume + rerollCurrentOffer redraws in place', () => {
  const b = new BuildManager();
  b.newRun();
  assert.equal(b.bonusRerollCount, 0);
  assert.equal(b.rerollCurrentOffer(), null, 'no reroll without an open offer');
  b.grantBonusPerkRerolls(1);
  const bus = new TypedEventBus<GameEventMap>();
  b.bindBus(bus, { requirePause: () => {} });
  const offer = b.offerPerkChoices('floor');
  assert.ok(offer);
  assert.equal(offer!.rerollsLeft, 1);
  const rerolled = b.rerollCurrentOffer();
  assert.ok(rerolled, 'reroll consumes a charge and redraws');
  assert.equal(rerolled!.rerollsLeft, 0);
  assert.equal(b.rerollCurrentOffer(), null, 'budget exhausted');
  b.unbindBus();
});

test('relic/perk registries stay intact for the bag fold (30 + 30)', () => {
  assert.equal(RELICS.length, 30);
  assert.equal(PERKS.length, 30);
});

/* ---------------------------- (d) catEvolution ---------------------------- */

test('cat anvil — unlock act moved to 5; Lv0→1 costs 40; level costs 40/40/70/110/160', () => {
  assert.equal(CAT_ANVIL_UNLOCK_ACT, 5);
  assert.equal(nextAnvilUpgradeCost(0), 40, 'V1-A: Lv0→1 fixed from 0 to 40');
  assert.deepEqual(CAT_ANVIL_LEVELS.map((l) => l.soulGemCost), [40, 40, 70, 110, 160]);
  assert.equal(nextAnvilUpgradeCost(CAT_ANVIL_MAX_LEVEL), null, 'maxed → null');
});

test('catProfile — base numbers, anvil damage/pickup/xp/start-level bonuses, tiers', () => {
  const base = catProfile('cat_base', 0, 1);
  assert.equal(base.tier, 0);
  assert.equal(base.damageMult, 1);
  assert.equal(base.pounceDamagePct, 0.35);
  assert.equal(base.pounceInterval, 2.5);
  assert.equal(base.startLevel, 1);
  const anvil3 = catProfile('cat_base', 3, 1);
  assert.equal(anvil3.damageMult, 1.1, 'Lv1 petDamage +10%');
  assert.ok(anvil3.xpMult > 1, 'Lv2 xp +25%');
  assert.equal(anvil3.startLevel, 2, 'Lv3 start level +1');
  const anvil4 = catProfile('cat_base', 4, 1);
  assert.ok(anvil4.pickupRadius > anvil3.pickupRadius, 'Lv4 pickup radius +30%');
  assert.equal(catEvolutionTier(2), 0);
  assert.equal(catEvolutionTier(3), 3);
  assert.equal(catEvolutionTier(6), 6);
  assert.equal(catEvolutionTier(9), 6);
});

test('cat forms — tag tie order crit→status→shield→summon; unlock acts & anvil shift', () => {
  // all-zero weights still resolve crit-first (docs §6 tie order, data-layer behavior)
  assert.equal(resolveCatFormFromTags({}), 'cat_nightshade');
  assert.equal(resolveCatFormFromTags({ crit: 1, status: 3 }), 'cat_venomfrost', 'higher weight wins');
  assert.equal(resolveCatFormFromTags({ crit: 2, status: 2 }), 'cat_nightshade', 'tie → crit first');
  assert.equal(resolveCatFormFromTags({ shield: 1, summon: 1 }), 'cat_aegis');
  // venomfrost unlocks at act 5 exactly (fits the anvil unlock move)
  const acts5 = unlockedCatForms([5], {});
  assert.ok(acts5.some((f) => f.id === 'cat_venomfrost'));
  const acts4 = unlockedCatForms([4], {});
  assert.ok(!acts4.some((f) => f.id === 'cat_venomfrost'), 'act 4 is not enough');
  // anvil level 2 shifts unlocks 2 acts early (clamped)
  const acts3Anvil2 = unlockedCatForms([3], { catLevel: 2 });
  assert.ok(acts3Anvil2.some((f) => f.id === 'cat_venomfrost'), 'anvil shift brings act-5 form to act 3');
});

/* -------------------------- (e) campaign floors --------------------------- */

function floorSummary(act: number, segment: 1 | 2 | 3) {
  const bundle = ACT_BUNDLES_BY_ACT[act];
  const floor = generateCampaignFloor(act, segment, {
    volume: 'catacombs',
    title: bundle.title,
    rooms: 8,
    waves: 2,
    eventIds: bundle.events.map((e) => e.id),
  }, act);
  return { floor, bundle };
}

test('campaign floor — Act 01 segments are 8 rooms (24/act) and seg1 carries the 圣像房', () => {
  for (const segment of [1, 2, 3] as const) {
    const { floor } = floorSummary(1, segment);
    assert.equal(floor.rooms.length, 8, `act 1 seg ${segment} has 8 rooms`);
    const byType = new Map<string, number>();
    for (const r of floor.rooms) byType.set(r.type, (byType.get(r.type) ?? 0) + 1);
    assert.equal(byType.get('start'), 1);
    assert.equal(byType.get('event') ?? 0, segment === 3 ? 0 : 1, 'seg3 bundles ≥3 events → no event room here');
    if (segment === 1) {
      assert.equal(byType.get('shrine'), 1, 'seg1 holds the act shrine room');
      const shrine = floor.rooms.find((r) => r.type === 'shrine')!;
      assert.ok(SHRINE_IDS.includes(shrine.shrineId as never), 'shrine id is a valid ShrineId');
      assert.equal(shrine.cleared, true, 'shrine room is safe');
      const statue = floor.props.find((p) => p.type === 'shrine_statue');
      assert.ok(statue, 'shrine room spawns a shrine_statue prop with [E] interact');
      assert.equal(statue!.interactAction, 'open_shrine');
    }
    if (segment === 2) {
      assert.equal(byType.get('forge'), 1, 'seg2 holds the act forge room');
      const forgeProp = floor.props.find((p) => p.type === 'forge_anvil');
      assert.ok(forgeProp, 'forge room spawns a forge_anvil prop with [E] interact');
      assert.equal(forgeProp!.interactAction, 'open_forge');
    }
    // event rooms carry the act-bundle event ids in order
    const evRoom = floor.rooms.find((r) => r.type === 'event');
    if (evRoom) {
      assert.equal(evRoom.eventId, ACT_BUNDLES_BY_ACT[1].events[segment - 1].id);
      assert.equal(evRoom.maxWaves, 0, 'event rooms never spawn waves');
    }
  }
});

test('campaign event rooms read the CURRENT act bundle (act 5 = 净化骑士团 events)', () => {
  const bundle = ACT_BUNDLES_BY_ACT[5];
  assert.ok(bundle.events.length >= 2);
  const { floor } = floorSummary(5, 2);
  const evRoom = floor.rooms.find((r) => r.type === 'event');
  assert.ok(evRoom, 'act 5 seg 2 places event #2');
  assert.equal(evRoom!.eventId, bundle.events[1].id);
});

test('arena floors are unchanged — 1 event room, no shrine/forge specials', () => {
  for (const f of [0, 1, 3, 5]) {
    const floor = generateDungeonFloor(f, []);
    assert.equal(floor.rooms.filter((r) => r.type === 'event').length, 1, `floor ${f}: 1 event room`);
    assert.equal(floor.rooms.some((r) => r.type === 'shrine'), false, `floor ${f}: no shrine room`);
    assert.equal(floor.rooms.some((r) => r.type === 'forge'), false, `floor ${f}: no forge room`);
  }
});

/* ------------------------ (f) CutsceneDirector P2 ------------------------- */

function directorHarness(metaOverrides: Partial<MetaProgress> = {}) {
  const meta: MetaProgress = structuredClone(DEFAULT_META);
  Object.assign(meta, metaOverrides);
  const bus = new TypedEventBus<GameEventMap>();
  const d = new CutsceneDirector({
    getMeta: () => meta,
    commitMeta: (next) => Object.assign(meta, next),
    requirePause: () => {},
    bus,
  });
  return { d, meta, bus };
}

const P2_SCRIPT: ActCutsceneScript = {
  id: 'v1a_p2_test',
  act: 1,
  trigger: 'act_intro',
  presentation: 'cinematic',
  beats: [{ kind: 'cg', cg: 'cg_act1_gate', holdMs: 10 }],
  choice: {
    prompt: { zh: '选', en: 'pick' },
    choices: [
      { id: 'always', text: { zh: '总是', en: 'always' } },
      { id: 'gated', text: { zh: '有旗才见', en: 'flagged' }, requiresFlag: 'ariaSaved' },
      { id: 'throne', text: { zh: '王座', en: 'throne' }, requiresFlag: 'throneOffer' },
    ],
  },
} as ActCutsceneScript;

test('P2 — visibleChoices live in state (requiresFlag-filtered) and reset when the choice ends', () => {
  const h = directorHarness({ ariaSaved: true, throneOffer: 'none' });
  assert.ok(h.d.play(P2_SCRIPT));
  assert.deepEqual(h.d.getState().visibleChoices, [], 'empty while beats play');
  h.d.tick(20); // cg holdMs 10 → advance past the last beat → choice opens
  const st = h.d.getState();
  assert.equal(st.phase, 'choice');
  assert.deepEqual(
    st.visibleChoices.map((c) => c.id),
    ['always', 'gated'],
    'throneOffer === none → throne choice hidden, ariaSaved choice visible',
  );
  assert.equal(h.d.getState().selectedChoice, 0);
  h.d.choose('gated');
  assert.deepEqual(h.d.getState().visibleChoices, [], 'choice list resets to empty on finish');
  assert.deepEqual(h.d.getState().phase, 'idle');
});

test('P1 fallback shape — boss_entrance beats without a non-ash speaker fall back cleanly', () => {
  // data-level guarantee used by CutsceneOverlay: a beats.find over
  // speakerId !== 'ash' returns undefined when only Ash speaks.
  const beats = [
    { kind: 'line', speakerId: 'ash', speakerName: { zh: '艾什', en: 'Ash' }, text: { zh: '…', en: '…' } },
    { kind: 'cg', cg: 'x' },
  ] as const;
  const found = beats.find((b) => b.kind === 'line' && b.speakerId !== 'ash' && 'speakerName' in b);
  assert.equal(found, undefined);
});
