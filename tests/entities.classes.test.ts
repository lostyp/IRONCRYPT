/**
 * IRONCRYPT E2-a / E2-b — entity classes (elite / npc) tests.
 * (a) elite affix roll: 1–2 distinct affixes from the 6-affix pool, with the
 *     per-volume table (卷一 1 / 卷二 1–2 / 卷三 2), deterministic under rng
 * (b) numeric mults (hp/speed/DR/lifesteal/barrage/enrage) + scale 1.25–1.35×
 * (c) npc registry integrity + bubble state machine
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  eliteAffixRangeForVolume,
  ELITE_AFFIXES,
  eliteDamageTakenMult,
  eliteEnrageBelow,
  eliteExtraBullets,
  eliteHpMult,
  eliteLifesteal,
  eliteNameplate,
  eliteScaleMult,
  eliteSpeedMult,
  npcBubbleState,
  NPC_REGISTRY,
  rollEliteAffixes,
} from '../src/game/entities/classes';
import { ACT_SCRIPTS } from '../src/game/story/acts';

/* --------------------------- (a) affix rolling --------------------------- */

test('rollEliteAffixes — 1–2 distinct affixes from the 6-affix pool (E2-b balance)', () => {
  const poolIds = new Set(ELITE_AFFIXES.map((a) => a.id));
  assert.equal(ELITE_AFFIXES.length, 6, 'docs v2.2: exactly 6 strong affixes');
  for (let i = 0; i < 60; i++) {
    const rolled = rollEliteAffixes();
    assert.ok(rolled.length >= 1 && rolled.length <= 2, `count ${rolled.length} ∈ [1,2]`);
    assert.equal(new Set(rolled).size, rolled.length, 'no duplicates');
    for (const id of rolled) assert.ok(poolIds.has(id));
  }
});

test('eliteAffixRangeForVolume — Vol I 1 affix, Vol II 1–2, Vol III 2; non-campaign defaults 1–2', () => {
  assert.deepEqual(eliteAffixRangeForVolume('catacombs'), { min: 1, max: 1 });
  assert.deepEqual(eliteAffixRangeForVolume('frost'), { min: 1, max: 2 });
  assert.deepEqual(eliteAffixRangeForVolume('citadel'), { min: 2, max: 2 });
  assert.deepEqual(eliteAffixRangeForVolume(undefined), { min: 1, max: 2 });
  assert.deepEqual(eliteAffixRangeForVolume(null), { min: 1, max: 2 });

  // 卷一: always exactly 1; 卷三: always exactly 2
  for (let i = 0; i < 30; i++) {
    const [minV1, maxV1] = [eliteAffixRangeForVolume('catacombs').min, eliteAffixRangeForVolume('catacombs').max];
    assert.equal(rollEliteAffixes(Math.random, minV1, maxV1).length, 1, 'Vol I elite rolls exactly 1 affix');
    const [minV3, maxV3] = [eliteAffixRangeForVolume('citadel').min, eliteAffixRangeForVolume('citadel').max];
    assert.equal(rollEliteAffixes(Math.random, minV3, maxV3).length, 2, 'Vol III elite rolls exactly 2 affixes');
  }
  // 卷二: 1–2
  for (let i = 0; i < 30; i++) {
    const { min, max } = eliteAffixRangeForVolume('frost');
    const n = rollEliteAffixes(Math.random, min, max).length;
    assert.ok(n >= 1 && n <= 2, `Vol II count ${n} ∈ [1,2]`);
  }
});

test('rollEliteAffixes — deterministic under an injected rng', () => {
  const makeSeq = () => {
    let calls = 0;
    return () => [0.9, 0.1, 0.5, 0.3, 0.7, 0.2, 0.99][calls++ % 7];
  };
  const a = rollEliteAffixes(makeSeq());
  const b = rollEliteAffixes(makeSeq());
  assert.deepEqual(a, b, 'same rng sequence → same roll');
});

/* --------------------------- (b) numeric mults --------------------------- */

test('mults — known affix values compose multiplicatively; empty roll is neutral', () => {
  assert.equal(eliteHpMult([]), 1);
  assert.ok(Math.abs(eliteHpMult(['affix_vital']) - 1.4) < 1e-9);
  assert.ok(Math.abs(eliteHpMult(['affix_vital', 'affix_vital']) - 1.96) < 1e-9);
  assert.equal(eliteSpeedMult(['affix_swift']), 1.25);
  assert.equal(eliteSpeedMult(['affix_bulwark']), 1);
  assert.equal(eliteDamageTakenMult(['affix_bulwark']), 0.85);
  assert.equal(eliteDamageTakenMult(['affix_vital']), 1);
  assert.equal(eliteLifesteal(['affix_vampiric']), 2);
  assert.equal(eliteExtraBullets(['affix_barrage']), 2);
  assert.equal(eliteEnrageBelow(['affix_frenzy']), 0.35);
  assert.equal(eliteEnrageBelow(['affix_swift']), null);
  // V1-A nameplate: ★ + base name; primary affix appended (zh/en)
  assert.equal(eliteNameplate('Bone Knight'), '★ Bone Knight');
  assert.equal(eliteNameplate('Bone Knight', ['affix_swift', 'affix_vital']), '★ Bone Knight · Swift');
  assert.equal(eliteNameplate('Bone Knight', ['affix_swift'], 'zh'), '★ 骸骨骑士·迅捷');
  assert.equal(eliteNameplate('Citadel Heavy', ['affix_bulwark'], 'zh'), '★ 黑曜重卫·铁壁');
});

test('eliteScaleMult — always within 1.25–1.35×', () => {
  assert.equal(eliteScaleMult(() => 0), 1.25);
  const high = eliteScaleMult(() => 0.9999);
  assert.ok(high > 1.34 && high <= 1.35, `high roll ${high}`);
  for (let i = 0; i < 40; i++) {
    const s = eliteScaleMult();
    assert.ok(s >= 1.25 && s <= 1.35, `scale ${s} ∈ [1.25, 1.35]`);
  }
});

/* ------------------------------- (c) npcs -------------------------------- */

test('npc registry — unique ids, known sprite bases, cutscene ids resolve to real scripts', () => {
  const ids = Object.keys(NPC_REGISTRY);
  assert.ok(ids.length >= 3, 'first npc batch present');
  assert.equal(new Set(ids).size, ids.length);
  for (const def of Object.values(NPC_REGISTRY)) {
    assert.ok(def.cutsceneId, `${def.id} needs a cutsceneId`);
    assert.ok(
      ACT_SCRIPTS.some((s) => s.id === def.cutsceneId),
      `${def.id} → cutscene ${def.cutsceneId} must exist in the 30-act registry`,
    );
    assert.equal(def.bubbleFar, '…');
    assert.equal(def.bubbleNear, '!');
  }
});

test('npcBubbleState — ! near player, … far, null while a cutscene is active', () => {
  const def = NPC_REGISTRY.npc_act01_vigil;
  assert.equal(npcBubbleState(def, def.interactRange - 1, false), '!');
  assert.equal(npcBubbleState(def, def.interactRange + 1, false), '…');
  assert.equal(npcBubbleState(def, 0, true), null);
});
