/**
 * IRONCRYPT E1-b — campaign closeout tests.
 * (a) ActFloorConfig 3-segment volume progression (rooms/waves/elites/env)
 * (b) v3/v2/v1 → v4 save migration + campaign/eliteKills clamping
 * (c) BuildSnapshot — lossless snapshot & same-act segment death restore
 * (d) heritageRelics 2→3 slot cap + ActFloorConfig-driven PerkChoice nodes
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TypedEventBus, type GameEventMap } from '../src/game/events/gameBus';
import { BuildManager, type BuildSnapshot } from '../src/game/build/buildManager';
import {
  CAMPAIGN_ACTS,
  actBossKey,
  actFloorConfigs,
  campaignPerkSchedule,
  heritageSlots,
  hiddenBossKey,
  normalizeHeritageRelics,
} from '../src/game/campaign/actMachine';
import { loadMetaProgress } from '../src/game/data';
import { setStorageProvider, type StorageProvider } from '../src/game/storage/saveStore';

function memoryProvider(): StorageProvider & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

function makeBusHarness() {
  const bus = new TypedEventBus<GameEventMap>();
  const b = new BuildManager();
  b.newRun();
  let paused = 0;
  b.bindBus(bus, { requirePause: (p) => (p ? paused++ : paused--) });
  const offers: Array<{ source: string }> = [];
  const unsub = bus.on('perk:offer', (o) => offers.push({ source: o.source }));
  return { bus, b, offers, pausedCount: () => paused, unsub };
}

/* ------------------------------------------------------------------ */
/* (a) ActFloorConfig — 3-segment volume progression                   */
/* ------------------------------------------------------------------ */

test('ActFloorConfig — volume progression: rooms 24 / 24 / 26, waves, elites, env modifiers', () => {
  const catacombs = actFloorConfigs(1); // vol I · 石墓 (V1-A: 7→8 rooms/segment = 24/act)
  assert.deepEqual(catacombs.map((s) => s.rooms), [8, 8, 8]);
  assert.equal(catacombs.reduce((a, s) => a + s.rooms, 0), 24);
  assert.deepEqual(catacombs.map((s) => s.waves), [2, 2, 3]);
  assert.deepEqual(catacombs.map((s) => s.eliteCount), [0, 1, 1]);
  assert.deepEqual(catacombs.map((s) => s.envModifier), [false, false, false]);

  const frost = actFloorConfigs(11); // vol II · 霜窟
  assert.deepEqual(frost.map((s) => s.rooms), [8, 8, 8]);
  assert.equal(frost.reduce((a, s) => a + s.rooms, 0), 24);
  assert.deepEqual(frost.map((s) => s.waves), [2, 3, 3]);
  assert.deepEqual(frost.map((s) => s.eliteCount), [1, 1, 2]);
  assert.deepEqual(frost.map((s) => s.envModifier), [false, true, true]);

  const citadel = actFloorConfigs(21); // vol III · 黑曜堡 (rooms stay in 8–9 → act total 24–27)
  assert.ok(citadel.every((s) => s.rooms >= 8 && s.rooms <= 9));
  const citadelTotal = citadel.reduce((a, s) => a + s.rooms, 0);
  assert.ok(citadelTotal >= 24 && citadelTotal <= 27, `citadel rooms ${citadelTotal} ∈ [24,27]`);
  assert.deepEqual(citadel.map((s) => s.waves), [2, 3, 3]);
  assert.deepEqual(citadel.map((s) => s.eliteCount), [1, 2, 2]);
  assert.deepEqual(citadel.map((s) => s.envModifier), [false, true, true]);
});

test('ActFloorConfig — all 30 acts resolve to exactly 3 segments labeled 1|2|3', () => {
  assert.equal(CAMPAIGN_ACTS.length, 30);
  for (const cfg of CAMPAIGN_ACTS) {
    const segs = actFloorConfigs(cfg.act);
    assert.equal(segs.length, 3, `act ${cfg.act}`);
    assert.deepEqual(segs.map((s) => s.segment), [1, 2, 3], `act ${cfg.act}`);
    for (const s of segs) {
      assert.ok(s.rooms >= 1 && s.enemiesPerWave[0] <= s.enemiesPerWave[1], `act ${cfg.act} seg ${s.segment}`);
    }
  }
});

/* ------------------------------------------------------------------ */
/* (b) v3/v2/v1 → v4 migration + campaign/eliteKills clamping          */
/* ------------------------------------------------------------------ */

test('v3 save (no campaign keys) migrates to v4: campaign fields get neutral defaults, v3 progress kept', () => {
  const p = memoryProvider();
  setStorageProvider(p);
  p.map.set(
    'ironcrypt_meta_v3',
    JSON.stringify({
      schemaVersion: 3,
      soulGems: 999,
      bestFloorIndex: 8,
      bestFloor: '3-3',
      bossesDefeated: ['THE IRON WARDEN'],
      unlockedBiomes: ['catacombs', 'frost'],
    }),
  );
  const meta = loadMetaProgress();
  assert.equal(meta.soulGems, 999);
  assert.equal(meta.bestFloorIndex, 8);
  assert.deepEqual(meta.bossesDefeated, ['THE IRON WARDEN']);
  // campaign v4 defaults
  assert.equal(meta.currentAct, 1);
  assert.equal(meta.maxUnlockedAct, 1);
  assert.deepEqual(meta.clearedActs, []);
  assert.deepEqual(meta.heritageRelics, []);
  assert.deepEqual(meta.actBossesDefeated, []);
  assert.equal(meta.ariaSaved, false);
  assert.equal(meta.throneOffer, 'none');
  assert.deepEqual(meta.actBestSeconds, {});
  assert.equal(meta.eliteKills, 0);
});

test('v4 clamp — acts 1..30, maxUnlocked ≥ current, eliteKills ≥ 0, relic ids valid, heritage cap 3', () => {
  const p = memoryProvider();
  setStorageProvider(p);
  p.map.set(
    'ironcrypt_meta_v4',
    JSON.stringify({
      currentAct: 999,
      maxUnlockedAct: -3,
      clearedActs: [1, 2, 99, -4, 2, '17', 'bogus'],
      heritageRelics: ['relic_compass', 'relic_compass', 'relic_bone_charm', 'relic_venom_sac', 'relic_iron_plating', 'bogus_relic'],
      actBossesDefeated: ['boss_warden', 'boss_warden', '', 42],
      ariaSaved: 1,
      throneOffer: 'bogus',
      actBestSeconds: { 5: 61.5, 0: 9, 31: 5, 7: -3, bogus: 12 },
      eliteKills: -7,
    }),
  );
  const meta = loadMetaProgress();
  assert.equal(meta.currentAct, 30); // clamped to 1..30
  assert.equal(meta.maxUnlockedAct, 30); // ≥ currentAct
  assert.deepEqual(meta.clearedActs, [1, 2, 17]); // ints in range, deduped, sorted
  assert.equal(meta.heritageRelics.length, 3); // HERITAGE_SLOTS_MAX, valid ids, deduped
  assert.equal(meta.heritageRelics.includes('bogus_relic'), false);
  assert.deepEqual(meta.actBossesDefeated, ['boss_warden']);
  assert.equal(meta.ariaSaved, true);
  assert.equal(meta.throneOffer, 'none');
  assert.deepEqual(meta.actBestSeconds, { 5: 61.5 }); // keys 1..30, positive finite
  assert.equal(meta.eliteKills, 0);
});

test('v4 clamp — negative currentAct floors at 1; fractional eliteKills rounds; eliteKills keeps value', () => {
  const p = memoryProvider();
  setStorageProvider(p);
  p.map.set(
    'ironcrypt_meta_v4',
    JSON.stringify({ currentAct: 0, maxUnlockedAct: 12, eliteKills: 12.9 }),
  );
  const meta = loadMetaProgress();
  assert.equal(meta.currentAct, 1);
  assert.equal(meta.maxUnlockedAct, 12);
  assert.equal(meta.eliteKills, 13);
});

test('cascade read — v4 wins over v3; missing v4 falls back to v3, then v1', () => {
  const p = memoryProvider();
  setStorageProvider(p);
  p.map.set('ironcrypt_meta_v4', JSON.stringify({ soulGems: 400 }));
  p.map.set('ironcrypt_meta_v3', JSON.stringify({ soulGems: 300 }));
  assert.equal(loadMetaProgress().soulGems, 400); // v4 preferred

  p.map.delete('ironcrypt_meta_v4');
  assert.equal(loadMetaProgress().soulGems, 300); // → v3

  p.map.delete('ironcrypt_meta_v3');
  p.map.set('ironcrypt_meta_v1', JSON.stringify({ soulGems: 100 }));
  assert.equal(loadMetaProgress().soulGems, 100); // → v1

  p.map.clear();
  assert.equal(loadMetaProgress().soulGems, 75); // empty → DEFAULT_META
});

/* ------------------------------------------------------------------ */
/* (c) BuildSnapshot — lossless snapshot & segment death restore       */
/* ------------------------------------------------------------------ */

test('BuildSnapshot — snapshot/restore is lossless (stacks, stats, consumable flags)', () => {
  const b = new BuildManager();
  b.newRun();
  assert.ok(b.addRelic('relic_compass'));
  assert.ok(b.addPerk('perk_field_repair'));
  assert.ok(b.addPerk('perk_emergency_barrier'));
  const snap: BuildSnapshot = b.snapshotBuild();

  // mutate everything reachable
  assert.ok(b.addRelic('relic_iron_plating'));
  assert.ok(b.addPerk('perk_keen_sight'));
  b.setPhantomCount(2);
  b.onRoomCleared('combat');
  const fatal = b.onFatal(10);
  assert.ok(fatal, 'emergency barrier consumed by fatal hit');
  assert.equal(b.relicCount(), 2);
  assert.notDeepEqual([...(b as unknown as { perkStacks: Map<string, number> }).perkStacks].sort(), [...snap.perkStacks].sort());

  b.restoreBuild(snap);
  assert.equal(b.relicCount(), 1);
  assert.equal(b.perkCount(), 2);
  assert.deepEqual([...(b as unknown as { relicStacks: Map<string, number> }).relicStacks], snap.relicStacks);
  assert.deepEqual([...(b as unknown as { perkStacks: Map<string, number> }).perkStacks], snap.perkStacks);
  assert.deepEqual(b.stats, snap.stats);
  assert.equal((b as unknown as { emergencyBarrierUsed: boolean }).emergencyBarrierUsed, false);
  assert.equal(b.dynamicDamageBonus(), 0); // phantomCount restored
  assert.ok(b.onFatal(10), 'emergency barrier re-armed after restore');
});

test('segment snapshot — same-act death restores the segment-start build; act change clears snapshots', () => {
  const b = new BuildManager();
  const applied = b.startCampaignAct(4, ['relic_compass', 'relic_venom_sac', 'relic_iron_plating', 'relic_cat_bell']);
  assert.deepEqual(applied, ['relic_compass', 'relic_venom_sac']); // vol I cap = 2
  assert.equal(b.relicCount(), 2);

  b.markSegmentSnapshot(4, 1);
  assert.ok(b.addPerk('perk_field_repair'));
  assert.ok(b.restoreSegmentSnapshot(4, 1), 'retry segment 1 → snapshot exists');
  assert.equal(b.perkCount(), 0);
  assert.equal(b.relicCount(), 2);

  assert.equal(b.restoreSegmentSnapshot(4, 2), false, 'no snapshot for unmarked segment 2');
  assert.equal(b.restoreSegmentSnapshot(5, 1), false, 'no snapshot for another act');

  b.markSegmentSnapshot(4, 3);
  b.startCampaignAct(5, []);
  assert.equal(b.restoreSegmentSnapshot(4, 3), false, 'entering a new act drops prior act snapshots');
  assert.equal(b.relicCount(), 0);
});

/* ------------------------------------------------------------------ */
/* (d) heritage slots 2→3 + ActFloorConfig-driven PerkChoice           */
/* ------------------------------------------------------------------ */

test('heritageSlots — 2 in volume 1, 3 from volume 2 (act ≥ 11)', () => {
  for (let act = 1; act <= 10; act++) assert.equal(heritageSlots(act), 2, `act ${act}`);
  for (let act = 11; act <= 30; act++) assert.equal(heritageSlots(act), 3, `act ${act}`);
});

test('normalizeHeritageRelics — dedupe, drop non-strings, cap to the act slot count', () => {
  const ids = ['relic_compass', 'relic_venom_sac', 'relic_iron_plating', 'relic_cat_bell', 'relic_compass', 42];
  assert.deepEqual(normalizeHeritageRelics(ids, 5).length, 2); // vol I: 2 slots
  assert.deepEqual(normalizeHeritageRelics(ids, 15).length, 3); // vol II+: 3 slots
  assert.deepEqual(normalizeHeritageRelics(ids, 15), ['relic_compass', 'relic_venom_sac', 'relic_iron_plating']);
  assert.deepEqual(normalizeHeritageRelics('bogus' as never, 11), []);
});

test('startCampaignAct — heritage relics applied per heritageSlots(act) onto a fresh build', () => {
  const b = new BuildManager();
  const ids = ['relic_compass', 'relic_venom_sac', 'relic_iron_plating', 'bogus_relic'];
  const vol1 = b.startCampaignAct(5, ids);
  assert.equal(vol1.length, 2);
  assert.ok(b.hasRelic('relic_compass') && b.hasRelic('relic_venom_sac'));
  assert.equal(b.hasRelic('relic_iron_plating'), false);

  const vol2 = b.startCampaignAct(15, ids);
  assert.equal(vol2.length, 3);
  assert.ok(b.hasRelic('relic_iron_plating'));
  assert.equal(b.perkCount(), 0, 'act entry starts from a clean build + heritage only');
});

test('campaignPerkSchedule — derived from ActFloorConfig: segments 2/3 + boss node (incl. hidden)', () => {
  for (const cfg of CAMPAIGN_ACTS) {
    const s = campaignPerkSchedule(cfg.act);
    assert.deepEqual(s.floorKeys, [`${cfg.act}-2`, `${cfg.act}-3`], `act ${cfg.act}`);
    const boss = actBossKey(cfg.act);
    if (boss) assert.deepEqual(s.bossKeys, [`${cfg.act}:${boss}`], `act ${cfg.act}`);
    else assert.deepEqual(s.bossKeys, [], `act ${cfg.act}`);
  }
  assert.equal(actBossKey(9), 'boss_warden');
  assert.equal(actBossKey(19), 'boss_archlich');
  assert.equal(actBossKey(29), 'boss_overlord');
  // V2-A: hidden-boss acts carry a REGULAR act boss (perk node + act clear);
  // the hidden fight is optional and never replaces it.
  assert.equal(actBossKey(14), 'boss_act14_mirror_sentinel');
  assert.equal(hiddenBossKey(14), 'boss_pale_mirror');
  assert.equal(actBossKey(24), 'boss_act24_chain_golem');
  assert.equal(hiddenBossKey(24), 'boss_oathbroken');
  assert.equal(actBossKey(27), 'boss_act27_riftwalker');
  assert.equal(hiddenBossKey(27), 'boss_abyss_echo');
  assert.equal(actBossKey(1), undefined);
});

test('PerkChoice — 30-act sweep: every act triggers segments 2/3 + boss node, no duplicates', () => {
  const { bus, offers, pausedCount, unsub } = makeBusHarness();
  let bossSeen = 0;
  for (const cfg of CAMPAIGN_ACTS) {
    bus.emit('campaign:act_entered', { act: cfg.act });
    bus.emit('campaign:segment_entered', { act: cfg.act, segment: 1 });
    assert.equal(offers.length, (cfg.act - 1) * 2 + bossSeen, `act ${cfg.act} segment 1 → no offer`);
    bus.emit('campaign:segment_entered', { act: cfg.act, segment: 2 });
    bus.emit('campaign:segment_entered', { act: cfg.act, segment: 3 });
    bus.emit('campaign:segment_entered', { act: cfg.act, segment: 3 }); // duplicate entry
    const boss = actBossKey(cfg.act);
    if (boss) {
      bus.emit('campaign:boss_defeated', { act: cfg.act, bossKey: 'wrong_boss' }); // not this act's node
      bus.emit('campaign:boss_defeated', { act: cfg.act, bossKey: boss });
      bus.emit('campaign:boss_defeated', { act: cfg.act, bossKey: boss }); // duplicate kill
      bossSeen++;
    } else {
      bus.emit('campaign:boss_defeated', { act: cfg.act, bossKey: 'boss_warden' }); // no boss node in act
    }
    assert.equal(offers.length, (cfg.act - 1) * 2 + 2 + bossSeen, `act ${cfg.act} cumulative offers`);
  }
  const bossActs = CAMPAIGN_ACTS.filter((c) => actBossKey(c.act)).length;
  assert.equal(bossActs, 6); // 9/19/29 act bosses + 14/24/27 hidden bosses
  assert.equal(bossSeen, bossActs);
  assert.equal(offers.length, 30 * 2 + bossActs);
  assert.equal(offers.filter((o) => o.source === 'floor').length, 60);
  assert.equal(offers.filter((o) => o.source === 'boss').length, bossActs);
  assert.equal(pausedCount(), offers.length);
  unsub();
});

test('PerkChoice — segment retry re-arms the node; stray events outside a campaign act never offer', () => {
  const { bus, b, offers, unsub } = makeBusHarness();

  bus.emit('campaign:segment_entered', { act: 3, segment: 2 });
  assert.equal(offers.length, 0, 'no campaign context → never offers');

  b.startCampaignAct(3, []);
  bus.emit('campaign:segment_entered', { act: 3, segment: 2 });
  assert.equal(offers.length, 1);
  bus.emit('campaign:segment_entered', { act: 3, segment: 2 }); // same attempt: no duplicate
  assert.equal(offers.length, 1);

  // death in segment 2 → restore + re-entry must re-offer (rolled-back pick)
  b.markSegmentSnapshot(3, 2);
  assert.ok(b.restoreSegmentSnapshot(3, 2));
  bus.emit('campaign:segment_entered', { act: 3, segment: 2 });
  assert.equal(offers.length, 2, 'retry re-arms the segment node');

  // fresh attempt (re-enter act): all nodes re-arm
  bus.emit('campaign:act_entered', { act: 3 });
  bus.emit('campaign:segment_entered', { act: 3, segment: 2 });
  bus.emit('campaign:segment_entered', { act: 3, segment: 3 });
  assert.equal(offers.length, 4);
  unsub();
});

test('PerkChoice — campaign offer during a story script defers to story:ended (shared mutex)', () => {
  const bus = new TypedEventBus<GameEventMap>();
  const b = new BuildManager();
  b.newRun();
  let offers = 0;
  b.bindBus(bus, { requirePause: () => {} });
  bus.on('perk:offer', () => offers++);
  b.startCampaignAct(7, []);
  bus.emit('story:started', { scriptId: 'act7-mid' });
  bus.emit('campaign:segment_entered', { act: 7, segment: 2 });
  assert.equal(offers, 0);
  bus.emit('story:ended', { scriptId: 'act7-mid', skipped: false });
  assert.equal(offers, 1);
  bus.clear();
});
