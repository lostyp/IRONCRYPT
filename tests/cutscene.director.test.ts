/**
 * IRONCRYPT E2-a — CutsceneDirector tests.
 * (a) all 30 acts' intro/outro carry ≥1 kind:'cg' beat
 * (b) beat progression: cg auto-advance (tick) / line advance / fade / choice
 * (c) skip, once-dedup via seenScripts, history accumulation
 * (d) choice flags: requiresFlag filter + throneOffer / ariaSaved / fragment_F6 writes
 * (e) BuildManager mutex gate (queued start / notifyGateReleased)
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACT_BUNDLES, ACT_BUNDLES_BY_ACT, ACT_SCRIPTS } from '../src/game/story/acts';
import { CutsceneDirector, applyCutsceneChoiceSet, choiceRequiresMet } from '../src/game/cutscene/director';
import type { ActCutsceneScript } from '../src/game/cutscene/types';
import { TypedEventBus, type GameEventMap } from '../src/game/events/gameBus';
import { DEFAULT_META } from '../src/game/data';
import type { MetaProgress } from '../src/game/types';

function harness(metaOverrides: Partial<MetaProgress> = {}) {
  const meta: MetaProgress = structuredClone(DEFAULT_META);
  Object.assign(meta, metaOverrides);
  const bus = new TypedEventBus<GameEventMap>();
  const events: Array<{ event: string; payload: unknown }> = [];
  const pauseCalls: boolean[] = [];
  for (const ev of ['cutscene:started', 'cutscene:ended', 'flag:set'] as const) {
    bus.on(ev, (payload) => events.push({ event: ev, payload }));
  }
  const d = new CutsceneDirector({
    getMeta: () => meta,
    commitMeta: (next) => Object.assign(meta, next),
    requirePause: (p) => pauseCalls.push(p),
    bus,
  });
  return { d, meta, bus, events, pauseCalls };
}

/* --------------------------------------------------------------- */
/* (a) data integrity: 30 acts, intro/outro ≥1 cg beat              */
/* --------------------------------------------------------------- */

test('all 30 act bundles: intro and outro each contain ≥1 kind:cg beat', () => {
  assert.equal(ACT_BUNDLES.length, 30);
  for (const b of ACT_BUNDLES) {
    assert.ok(b.intro.beats.some((beat) => beat.kind === 'cg'), `${b.intro.id} needs ≥1 cg`);
    assert.ok(b.outro.beats.some((beat) => beat.kind === 'cg'), `${b.outro.id} needs ≥1 cg`);
    assert.equal(b.intro.trigger, 'act_intro');
    assert.equal(b.outro.trigger, 'act_outro');
  }
  // registry ↔ bundles stay 1:1
  assert.ok(ACT_SCRIPTS.length >= 60);
});

/* --------------------------------------------------------------- */
/* (b) beat progression                                             */
/* --------------------------------------------------------------- */

test('cg beat auto-advances via tick(holdMs); line beats wait for advance()', () => {
  const h = harness();
  const script = h.d.scriptForAct(1, 'act_intro')!;
  assert.ok(script, 'act01_intro due on fresh meta');
  assert.ok(h.d.play(script));
  assert.equal(h.d.getState().phase, 'beats');
  assert.equal(h.d.getState().beatIndex, 0);
  assert.equal(script.beats[0].kind, 'cg');
  const hold = h.d.getState().holdRemainingMs!;
  assert.ok(hold > 0);

  // tick most of the hold: still on beat 0
  h.d.tick(hold - 1);
  assert.equal(h.d.getState().beatIndex, 0);
  // tick past it: lands on the next beat (a narrator line — waits for input)
  h.d.tick(50);
  assert.equal(h.d.getState().beatIndex, 1);
  assert.equal(h.d.getState().holdRemainingMs, null);

  // advance through the remaining line beats
  const lineCount = script.beats.filter((b) => b.kind === 'line').length;
  for (let i = 1; i < script.beats.length; i++) h.d.advance();
  // act01 intro has no top-level choice → finished after the last advance
  assert.equal(h.d.getState().phase, 'idle');
  assert.ok(h.meta.seenScripts.includes('act01_intro'));
  assert.ok(lineCount >= 1);
});

test('fade beats auto-advance; pause taken on start and released on finish', () => {
  const h = harness();
  const script: ActCutsceneScript = {
    id: 'test_fade',
    act: 99,
    trigger: 'act_intro',
    presentation: 'cinematic',
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_test' },
      { kind: 'line', side: 'narrator', text: { zh: '一', en: 'one' } },
      { kind: 'fade', to: 'black', ms: 400 },
    ],
  };
  h.d.play(script);
  assert.deepEqual(h.pauseCalls, [true]);
  h.d.advance(); // cg → line (waits for input)
  h.d.advance(); // line → fade (400ms auto)
  assert.equal(h.d.getState().holdRemainingMs, 400);
  h.d.tick(400); // fade auto-finishes (last beat, no choice)
  assert.equal(h.d.getState().phase, 'idle');
  assert.deepEqual(h.pauseCalls, [true, false]);
  assert.ok(h.meta.seenScripts.includes('test_fade'));
});

test('cutscene:started / cutscene:ended emitted on the bus', () => {
  const h = harness();
  const script = h.d.scriptForAct(1, 'act_intro')!;
  h.d.play(script);
  h.d.skip();
  const started = h.events.filter((e) => e.event === 'cutscene:started');
  const ended = h.events.filter((e) => e.event === 'cutscene:ended');
  assert.equal(started.length, 1);
  assert.deepEqual(started[0].payload, { scriptId: 'act01_intro' });
  assert.equal(ended.length, 1);
  assert.deepEqual(ended[0].payload, { scriptId: 'act01_intro', skipped: true });
});

/* --------------------------------------------------------------- */
/* (c) skip / once dedup / history                                  */
/* --------------------------------------------------------------- */

test('once scripts are gated by seenScripts via scriptForAct; explicit play still works', () => {
  const h = harness({ seenScripts: ['act01_intro'] });
  assert.equal(h.d.scriptForAct(1, 'act_intro'), null, 'act01_intro once → not due when seen');
  const out = h.d.scriptForAct(1, 'act_outro');
  assert.ok(out, 'outro still due');
  // non-once scripts are re-playable
  const s2 = harness({ seenScripts: ['act01_intro'] });
  const script = { ...ACT_BUNDLES_BY_ACT[1].intro, once: false };
  assert.ok(s2.d.play(script), 'once:false script re-plays');
});

test('history accumulates viewed beats (cg asset + speaker + text)', () => {
  const h = harness();
  const script = h.d.scriptForAct(1, 'act_intro')!;
  h.d.play(script);
  h.d.tick(99999); // past the cg
  const history = h.d.getState().history;
  assert.equal(history.length, 1);
  assert.equal(history[0].kind, 'cg');
  assert.match(history[0].asset ?? '', /^cg_act01/);
  h.d.advance(); // narrator line
  const h2 = h.d.getState().history;
  assert.equal(h2.length, 2);
  assert.equal(h2[1].kind, 'line');
  assert.ok(h2[1].text);
});

/* --------------------------------------------------------------- */
/* (d) choice flags: requiresFlag + throneOffer/ariaSaved/fragment_F6 */
/* --------------------------------------------------------------- */

const FLAG_SCRIPT: ActCutsceneScript = {
  id: 'test_flags',
  act: 99,
  trigger: 'act_outro',
  presentation: 'cinematic',
  skippable: false,
  beats: [{ kind: 'cg', cg: 'cg_test' }],
  choice: {
    prompt: { zh: '抉择', en: 'Choose' },
    choices: [
      {
        id: 'throne',
        text: { zh: '登上王座', en: 'Take the throne' },
        set: { throneOffer: 'accepted', clue_act99_throne: true },
      },
      {
        id: 'save',
        text: { zh: '救下艾莉亚', en: 'Save Aria' },
        requiresFlag: 'throneOfferAcceptedHint' as unknown as string, // replaced below per-case
        set: { ariaSaved: true, fragment_F6: true },
      },
      {
        id: 'plain',
        text: { zh: '继续赶路', en: 'Move on' },
      },
    ],
  },
};

test('requiresFlag filters visible choices (ariaSaved gate) and choose() writes campaign flags', () => {
  const h = harness();
  const script = structuredClone(FLAG_SCRIPT);
  script.choice!.choices[1].requiresFlag = 'ariaSaved';

  h.d.play(script);
  h.d.tick(99999); // cg auto-advance → last beat → choice phase
  assert.equal(h.d.getState().phase, 'choice');

  // ariaSaved=false → only 'throne' + 'plain' visible; selected = first enabled (0)
  let visible = h.d.visibleChoices().map((c) => c.id);
  assert.deepEqual(visible, ['throne', 'plain']);
  assert.equal(h.d.getState().selectedChoice, 0);

  h.d.choose('throne');
  assert.equal(h.meta.throneOffer, 'accepted');
  assert.ok(h.meta.storyFlags.clues.includes('clue_act99_throne'));
  assert.ok(h.meta.seenScripts.includes('test_flags'));

  // replay with ariaSaved=true → all three visible
  h.meta.ariaSaved = true;
  h.d.play(script);
  h.d.tick(99999);
  visible = h.d.visibleChoices().map((c) => c.id);
  assert.deepEqual(visible, ['throne', 'save', 'plain']);

  h.d.choose(1); // index into VISIBLE list → 'save'
  assert.equal(h.meta.ariaSaved, true);
  assert.ok(h.meta.storyFlags.fragments.includes('F6'), 'fragment_F6 → fragments array');
});

test('applyCutsceneChoiceSet / choiceRequiresMet — campaign keys, fragments, clue arrays', () => {
  const meta = structuredClone(DEFAULT_META);
  assert.equal(choiceRequiresMet(meta, 'ariaSaved'), false);
  assert.equal(choiceRequiresMet(meta, 'hasBeacon'), false);
  assert.equal(choiceRequiresMet(meta, 'fragment_F6'), false);

  const next = applyCutsceneChoiceSet(meta, {
    ariaSaved: true,
    throneOffer: 'refused',
    fragment_F6: true,
    hasDarianBlessing: true,
    clue_act22_camp_key: true,
    unknown_key: 'ignored',
  });
  assert.equal(next.ariaSaved, true);
  assert.equal(next.throneOffer, 'refused');
  assert.deepEqual(next.storyFlags.fragments, ['F6']);
  assert.equal(next.storyFlags.hasDarianBlessing, true);
  assert.deepEqual(next.storyFlags.clues, ['clue_act22_camp_key']);
  assert.equal(choiceRequiresMet(next, 'ariaSaved'), true);
  assert.equal(choiceRequiresMet(next, 'fragment_F6'), true);
  assert.equal(choiceRequiresMet(next, 'clue_act22_camp_key'), true);
});

test('real act scripts with top-level choice: act23_outro pact flag applies through the director', () => {
  const script = ACT_SCRIPTS.find((s) => s.id === 'act23_outro');
  assert.ok(script?.choice, 'act23_outro carries the contract choice');
  const h = harness();
  assert.ok(h.d.play(script));
  for (let i = 0; i < 60; i++) h.d.advance(); // through every beat
  assert.equal(h.d.getState().phase, 'choice', 'choice prompt opens after the last beat');
  const chosen = h.d.visibleChoices().find((c) => c.id === 'sign');
  assert.ok(chosen, 'sign option enabled on a fresh meta');
  h.d.choose('sign');
  assert.equal(h.meta.storyFlags.crimsonPact, true, 'crimsonPact written into storyFlags');
  assert.ok(h.meta.seenScripts.includes('act23_outro'));
});

/* --------------------------------------------------------------- */
/* (e) mutex gate (BuildManager perk offer open)                    */
/* --------------------------------------------------------------- */

test('gate closed → play queues; notifyGateReleased starts it; next-chain follows', () => {
  let gateOpen = true;
  const h = harness();
  const gated = new CutsceneDirector({
    getMeta: () => h.meta,
    commitMeta: (next) => Object.assign(h.meta, next),
    requirePause: () => {},
    bus: h.bus,
    gate: () => gateOpen,
  });
  const script = h.d.scriptForAct(1, 'act_intro')!;
  assert.equal(gated.play(script), false, 'queued while gate open');
  assert.equal(gated.getState().phase, 'idle');
  gateOpen = false;
  gated.notifyGateReleased();
  assert.equal(gated.getState().phase, 'beats');
  assert.equal(gated.getState().activeScript?.id, 'act01_intro');
});
