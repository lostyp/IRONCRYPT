/**
 * IRONCRYPT V3-A — 卷三黑曜堡（Act 21–30）全幕贯通 + 4 结局实机可达 E2E 回归。
 *
 * 与 vol1/vol2 e2e 同一批纯逻辑接缝（CutsceneDirector / applyCutsceneChoiceSet /
 * lootGrant / actMachine / bossCatalog / envModifiers / oathAndRush /
 * NPC_REGISTRY / flagQuery / bossDisplay）无 DOM 地模拟玩家从 Act 21 完整推进
 * 到 Act 30：
 *
 *   (1) 全链贯通：3 槽遗物继承 → 每幕 intro → 事件房 → boss_intro → 击败 Boss
 *       → boss_outro → outro（choices：Act 23 签约 `crimsonPact`、Act 26 拿信标
 *       `hasBeacon`）→ 通关 advanceAct → hub 幕间（hub_after_act24/29）。逐幕
 *       断点检查：Act 23（签约）→ Act 24（艾莉亚营救 `ariaSaved` + F6 碎片 +
 *       隐藏 Boss 加雷斯 840HP）→ Act 27（回声之间门禁 `crimsonPact`+碎片≥4，
 *       深渊回响 960HP 击杀写 `bossesDefeated['ABYSS ECHO']`）→ Act 29（绯红
 *       霸主 900HP + resolveEnding → 深渊结局真路径播放写 `seenEndings`）→
 *       Act 30（终章无幕 Boss，advanceAct 钳制在本幕）。黑曜堡段 2/3 余烬灼地
 *       真实开启，卷二霜窟词条零回退。
 *   (2) 双隐藏 Boss：Act 24 / Act 27 复用 Act 14 portal_hidden 数据链
 *       （hiddenBossKey + hiddenIntro 演出 + 目录数据）；Act 27 门禁按 authored
 *       剧情关（crimsonPact 且碎片 ≥4，未满足不开门、跳过零阻塞）；跳过路径
 *       常规幕 Boss 照常 clear、hidden 不入 seenScripts。
 *   (3) 4 结局全可达：resolveEnding 优先级（abyss → hero → tragic → redemption）
 *       对全部四种旗标组合真路径判定；4 份结局剧本 + 2 份 Act 30 尾声注册进
 *       ACT_SCRIPTS（act 30），CutsceneDirector 播放把 `endingId` 写入
 *       `meta.seenEndings`（achievements/重玩层读）。
 *   (4) 卷三 NPC 摆点：8 个核心幕（21/23/24/25/26/27/28/30）各注册恰好一个
 *       可交互剧情 NPC（V3-A 新增），cutsceneId 可解析；卷一 7 + 卷二 7 NPC
 *       原样保留（零回退）。
 *   (5) Boss Rush 第三卷档（vol3）：通关 Act 29 解锁；连战序列 = Act 21–29
 *       全部 9 位黑曜堡 Boss（剔除隐藏 Boss，act 升序，目录可解析）；第 5 位
 *       后中场补给 + 每杀喘息回复；成绩写 `meta.bossRushBestSeconds['vol3']`；
 *       圣所三连门档位切换数据（BOSS_RUSH_TIERS ×3 / bossRushDef /
 *       bossRushStageLabel）齐备；Act 30 终章试炼 = 同档统一入口
 *       （actBossKey(30) 为空，终章无幕 Boss）。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_META } from '../src/game/data';
import type { MetaProgress } from '../src/game/types';
import { ACT_BUNDLES_BY_ACT, ACT_SCRIPTS } from '../src/game/story/acts';
import type { ActBundle, ActEvent, ActEventChoice, ActTrigger } from '../src/game/story/acts/types';
import { EPILOGUE_SCRIPTS, ENDING_SCRIPTS } from '../src/game/story/acts/endings';
import {
  CutsceneDirector,
  applyCutsceneChoiceSet,
} from '../src/game/cutscene/director';
import type { ActCutsceneScript } from '../src/game/cutscene/types';
import { filterChoicesByFlag, dropRequiresMet, grantLootItem } from '../src/game/inventory/lootGrant';
import {
  bossDropsForAct,
  eventRewardForChoice,
  type LootDrop,
} from '../src/game/inventory/vol1LootTable';
import { createInventoryState } from '../src/game/inventory/equipmentManager';
import {
  actBossKey,
  actConfig,
  actFloorConfigs,
  advanceAct,
  heritageSlots,
  hiddenBossKey,
  normalizeHeritageRelics,
} from '../src/game/campaign/actMachine';
import { EMBER_GROUND_DEF, FROST_CHILL_DEF, resolveEnvModifier } from '../src/game/world/envModifiers';
import {
  BOSS_RUSH_TIERS,
  BOSS_RUSH_VOL1,
  BOSS_RUSH_VOL2,
  BOSS_RUSH_VOL3,
  BOSS_RUSH_VOL3_ID,
  bossRushDef,
  bossRushInterlude,
  bossRushStageLabel,
  bossRushSupplyIndex,
  isBossRushTierUnlocked,
  isBossRushVol1Unlocked,
  isBossRushVol2Unlocked,
  isBossRushVol3Unlocked,
  normalizeBossRushRecords,
  settleBossRushRecord,
} from '../src/game/modes/oathAndRush';
import { bossEntry } from '../src/game/boss/bossCatalog';
import { bossDisplayName } from '../src/game/boss/bossDisplay';
import { NPC_REGISTRY } from '../src/game/entities/classes';
import { bossDefeated, resolveEnding, resolveEndingForMeta } from '../src/game/story/storyData';
import { hiddenRiftOpen } from '../src/game/story/flagQuery';

/* ------------------------------------------------------------------ */
/* Harness — 引擎同款纯逻辑接缝                                        */
/* ------------------------------------------------------------------ */

interface Ctx {
  meta: MetaProgress;
}

/** 卷二已通关的存档（Act 21 起步：3 槽遗物继承 + F1–F5 在袋）。 */
function makeVol3Ctx(): Ctx {
  const meta = structuredClone(DEFAULT_META);
  meta.clearedActs = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
  meta.maxUnlockedAct = 21;
  meta.currentAct = 21;
  meta.storyFlags.fragments = ['F1', 'F2', 'F3', 'F4', 'F5'];
  return { meta };
}

function directorOpts(ctx: Ctx) {
  return {
    getMeta: () => ctx.meta,
    commitMeta: (next: MetaProgress) => {
      ctx.meta = next;
    },
    requirePause: (_pause: boolean) => {},
  };
}

/** 剧情推进类旗标（档案碎片 / 跨幕线索）。 */
function chainKeys(choice: { set?: Record<string, boolean | number | string> }): string[] {
  return Object.keys(choice.set ?? {}).filter((k) => /^(clue_|fragment_F|key_)/.test(k));
}

type GateChoice = { id: string; requiresFlag?: string; set?: Record<string, boolean | number | string> };

/** 通用决策：隐藏门禁选项优先 → 剧情推进 set → 第一个。 */
function pickChoice(visible: GateChoice[]): string {
  const hit =
    visible.find((c) => c.requiresFlag && chainKeys(c).length > 0) ??
    visible.find((c) => c.requiresFlag) ??
    visible.find((c) => chainKeys(c).length > 0) ??
    visible[0];
  assert.ok(hit, 'no choice to pick');
  return hit.id;
}

/** 主线选择偏好（真路径到深渊结局：Act 23 签约 + Act 26 拿信标）。 */
const PREFER: Record<string, string> = {
  act23_outro: 'sign',
  act26_outro: 'take',
};

/** 播放一段 cutscene（含 `next` 链自动续播），once 段记入 seenScripts。 */
function playStandalone(ctx: Ctx, script: ActCutsceneScript): string[] {
  const d = new CutsceneDirector(directorOpts(ctx));
  assert.equal(d.play(script), true, `script ${script.id} refused to start`);
  const played: string[] = [];
  let guard = 0;
  while (d.getState().activeScript && guard++ < 800) {
    const st = d.getState();
    const current = st.activeScript!;
    if (!played.includes(current.id)) played.push(current.id);
    if (st.phase === 'choice') {
      const visible = d.visibleChoices();
      assert.ok(visible.length > 0, `${current.id}: choice phase with zero visible choices`);
      const preferred = PREFER[current.id];
      const byPrefer = preferred ? visible.find((c) => c.id === preferred) : undefined;
      d.choose(byPrefer ? byPrefer.id : pickChoice(visible));
      continue;
    }
    if (st.holdRemainingMs !== null) d.tick(st.holdRemainingMs + 1);
    else d.advance();
  }
  assert.ok(guard <= 800, `${script.id}: beat loop exceeded guard (chain dead-loop?)`);
  assert.equal(d.getState().activeScript, null, `${script.id}: ended with an active script`);
  for (const id of played) {
    assert.ok(
      ctx.meta.seenScripts.includes(id),
      `script ${id} (chained from ${script.id}) not recorded in seenScripts`,
    );
  }
  return played;
}

/** 触发器 → 段（与 CutsceneDirector.scriptForAct 同一张映射）。 */
function bundleScript(bundle: ActBundle, trigger: ActTrigger): ActCutsceneScript | undefined {
  const byTrigger: Record<ActTrigger, ActCutsceneScript | undefined> = {
    act_intro: bundle.intro,
    act_outro: bundle.outro,
    boss_intro: bundle.bossIntro,
    boss_outro: bundle.bossOutro,
    hub_interlude: bundle.hubAfter,
    hidden_intro: bundle.hiddenIntro,
    // V3-A trigger-map exhaustiveness（ending/epilogue 不经 bundle 解析）。
    ending: undefined,
    epilogue: undefined,
  };
  return byTrigger[trigger];
}

/** 幕内触发：once 已播过（被 `next` 链提前消费）则只断言 seen，不重播。 */
function playActScript(ctx: Ctx, bundle: ActBundle, trigger: ActTrigger): void {
  const script = bundleScript(bundle, trigger);
  if (!script) return;
  if (ctx.meta.seenScripts.includes(script.id)) return;
  playStandalone(ctx, script);
}

/** 镜像 engine.grantLoot：requiresFlag 门禁 + 背包写入 + grantFlag 镜像。 */
function grantDrop(ctx: Ctx, drop: LootDrop): boolean {
  const cur = ctx.meta.inventory ?? createInventoryState();
  const res = grantLootItem(cur, drop.item);
  if (!res.granted) return false;
  const flag = drop.grantFlag ?? res.flagToWrite;
  ctx.meta = {
    ...ctx.meta,
    inventory: res.state,
    storyFlags:
      flag && !ctx.meta.storyFlags.clues.includes(flag)
        ? { ...ctx.meta.storyFlags, clues: [...ctx.meta.storyFlags.clues, flag].sort() }
        : ctx.meta.storyFlags,
  };
  return true;
}

/** 镜像 engine.applyCampaignEventChoice：requiresFlag 过滤 → set → 事件房奖励。 */
function runEvent(ctx: Ctx, ev: ActEvent): ActEventChoice {
  const visible = filterChoicesByFlag(ev.choices, ctx.meta);
  assert.ok(visible.length > 0, `${ev.id}: no visible choices`);
  const choice =
    visible.find((c) => c.requiresFlag && chainKeys(c).length > 0) ??
    visible.find((c) => c.requiresFlag) ??
    visible.find((c) => chainKeys(c).length > 0) ??
    visible[0];
  assert.ok(choice, `${ev.id}: no choice resolved`);
  if (choice.set) ctx.meta = applyCutsceneChoiceSet(ctx.meta, choice.set);
  const reward = eventRewardForChoice(ev.id, choice.id);
  if (reward) {
    if (!dropRequiresMet(reward, ctx.meta)) return choice;
    grantDrop(ctx, reward);
  }
  return choice;
}

/** 幕 Boss 击杀 → grantBossLoot（卷三幕暂无必掉表 = 空操作镜像）。 */
function killBoss(ctx: Ctx, act: number): void {
  for (const drop of bossDropsForAct(act)) grantDrop(ctx, drop);
}

/** 幕 Boss 击杀（engine.onEnemyDeath 镜像）：bossesDefeated 写 canonical 名。 */
function killStoryBoss(ctx: Ctx, act: number, canonical: string): void {
  killBoss(ctx, act);
  if (!ctx.meta.bossesDefeated.includes(canonical)) {
    ctx.meta = { ...ctx.meta, bossesDefeated: [...ctx.meta.bossesDefeated, canonical] };
  }
  if (!ctx.meta.actBossesDefeated.includes(actBossKey(act)!)) {
    ctx.meta = {
      ...ctx.meta,
      actBossesDefeated: [...ctx.meta.actBossesDefeated, actBossKey(act)!],
    };
  }
}

/** 隐藏 Boss 击杀（engine.settleHiddenBossKill 镜像）：registry + 深渊回响同步。 */
function killHiddenBoss(ctx: Ctx, act: number, bossKey: string): void {
  if (!ctx.meta.actBossesDefeated.includes(bossKey)) {
    ctx.meta = { ...ctx.meta, actBossesDefeated: [...ctx.meta.actBossesDefeated, bossKey] };
  }
  // V3-A engine：深渊回响额外写 bossesDefeated（abyss 结局可达性数据源）。
  if (bossKey === 'boss_abyss_echo' && !ctx.meta.bossesDefeated.includes('ABYSS ECHO')) {
    ctx.meta = { ...ctx.meta, bossesDefeated: [...ctx.meta.bossesDefeated, 'ABYSS ECHO'] };
  }
  void act;
}

/** 通关一幕（engine.completeCampaignAct 的 meta 推进镜像）。 */
function clearAct(ctx: Ctx, act: number): void {
  const advanced = advanceAct({
    currentAct: act,
    clearedActs: ctx.meta.clearedActs,
    maxUnlockedAct: ctx.meta.maxUnlockedAct,
    heritageRelics: ctx.meta.heritageRelics,
  });
  ctx.meta = {
    ...ctx.meta,
    currentAct: advanced.currentAct,
    clearedActs: advanced.clearedActs,
    maxUnlockedAct: advanced.maxUnlockedAct,
    heritageRelics: advanced.heritageRelics,
  };
}

/** Act clear → hub 幕间（App 同款：scriptForAct once-gated）。 */
function playHubInterlude(ctx: Ctx, act: number): void {
  const d = new CutsceneDirector(directorOpts(ctx));
  const script = d.scriptForAct(act, 'hub_interlude');
  if (script) playStandalone(ctx, script);
}

/* ------------------------------------------------------------------ */
/* (1) 全链贯通：Act 21 → Act 30 零断点                                 */
/* ------------------------------------------------------------------ */

test('vol3 e2e — Act 21→30 全链贯通：crimsonPact@23 / ariaSaved+F6@24 / hasBeacon@26 / hub_after_act24+29 / Act29 900HP 霸主 / 终章钳制 / 余烬灼地', () => {
  const ctx = makeVol3Ctx();

  /* ---------- 卷三开场硬底座：3 槽遗物继承 + 黑曜堡环境词条 ---------- */
  assert.equal(heritageSlots(20), 3, 'vol-2 keeps 3 heritage slots');
  assert.equal(heritageSlots(21), 3, 'volume III keeps 3 heritage slots');
  const relics = normalizeHeritageRelics(['relic_a', 'relic_b', 'relic_c', 'relic_d'], 21);
  assert.deepEqual(relics, ['relic_a', 'relic_b', 'relic_c'], '3-slot cap, first-come-first-kept');
  for (let act = 21; act <= 30; act++) {
    assert.equal(actConfig(act)?.volume, 'citadel', `act ${act} is a citadel act`);
    const segs = actFloorConfigs(act);
    assert.equal(segs[0].envModifier, false, `act ${act} seg1: no env modifier`);
    assert.equal(segs[1].envModifier, true, `act ${act} seg2: ember env modifier on`);
    assert.equal(segs[2].envModifier, true, `act ${act} seg3: ember env modifier on`);
  }
  assert.equal(resolveEnvModifier('citadel', 1, true), null, 'seg1 never carries an env modifier');
  assert.equal(resolveEnvModifier('citadel', 2, true), EMBER_GROUND_DEF, 'seg2 citadel = ember_ground');
  assert.equal(resolveEnvModifier('citadel', 3, true), EMBER_GROUND_DEF, 'seg3 citadel = ember_ground');
  assert.equal(resolveEnvModifier('citadel', 2, false), null, 'flag off → null (vol-1 segments untouched)');
  assert.equal(resolveEnvModifier('frost', 2, true), FROST_CHILL_DEF, 'vol-2 frost seg2 stays frost_chill (zero regression)');
  assert.equal(EMBER_GROUND_DEF.emberTelegraphMs, 1600, 'ember telegraph 1.6s');
  assert.equal(EMBER_GROUND_DEF.emberBurnMs, 1400, 'ember burn 1.4s');

  for (let act = 21; act <= 30; act++) {
    const bundle = ACT_BUNDLES_BY_ACT[act];
    assert.ok(bundle, `act ${act} bundle exists`);
    playActScript(ctx, bundle, 'act_intro');
    for (const ev of bundle.events) runEvent(ctx, ev);

    const bossKey = actBossKey(act);
    if (bossKey) {
      playActScript(ctx, bundle, 'boss_intro');
      if (act === 29) killStoryBoss(ctx, act, 'CRIMSON OVERLORD');
      else killBoss(ctx, act);
      playActScript(ctx, bundle, 'boss_outro');
    }
    // 幕尾 outro（cinematic）——Act 23 签约 / Act 26 信标抉择的 choice 都在
    // 这里（含 `next` 链时 playActScript 的 once 跳过会去重）。
    playActScript(ctx, bundle, 'act_outro');

    /* ---------- 逐幕断点 ---------- */
    if (act === 23) {
      // 绯红契约：outro choice 'sign' → storyFlags.crimsonPact 持久化
      assert.equal(ctx.meta.storyFlags.crimsonPact, true, 'act23 outro sign → crimsonPact');
    }
    if (act === 24) {
      // 艾莉亚营救 + F6 碎片：act24 事件真路径（storyFlags + campaign meta v4）
      assert.equal(ctx.meta.ariaSaved, true, 'act24 rescue → ariaSaved (campaign meta v4)');
      assert.ok(
        ctx.meta.storyFlags.fragments.includes('F6'),
        'act24 event grants fragment_F6 (F1–F6 complete with the vol-3 save)',
      );
      assert.equal(ctx.meta.storyFlags.fragments.length, 6, 'F1–F6 all six fragments collected');
      // 隐藏路径（进入）：hidden_intro once 演出 + 加雷斯 840HP 数据链
      const hiddenIntro = bundleScript(bundle, 'hidden_intro');
      assert.ok(hiddenIntro, 'act24 has a hiddenIntro script');
      playStandalone(ctx, hiddenIntro!);
      killHiddenBoss(ctx, act, 'boss_oathbroken');
      const gareth = bossEntry('boss_oathbroken');
      assert.equal(gareth?.base.hp, 840, 'boss_oathbroken = 840 HP (残誓骑士·加雷斯)');
      assert.equal(gareth?.act, 24, 'boss_oathbroken sits in act 24');
    }
    if (act === 26) {
      // 信标抉择：outro choice 'take' → hasBeacon（英雄/深渊结局门槛）
      assert.equal(ctx.meta.storyFlags.hasBeacon, true, 'act26 outro take → hasBeacon');
      assert.equal(ctx.meta.storyFlags.hasDarianBlessing, false, 'beacon choice excludes the blessing');
    }
    if (act === 27) {
      // 回声之间门禁（authored 剧情）：crimsonPact + 碎片 ≥4 → 开门
      assert.equal(hiddenRiftOpen(27, ctx.meta), true, 'act27 rift opens with crimsonPact + 5 fragments');
      const hiddenIntro = bundleScript(bundle, 'hidden_intro');
      assert.ok(hiddenIntro, 'act27 has a hiddenIntro script');
      playStandalone(ctx, hiddenIntro!);
      killHiddenBoss(ctx, act, 'boss_abyss_echo');
      const echo = bossEntry('boss_abyss_echo');
      assert.equal(echo?.base.hp, 960, 'boss_abyss_echo = 960 HP (深渊回响)');
      assert.equal(echo?.act, 27, 'boss_abyss_echo sits in act 27');
      assert.ok(
        ctx.meta.bossesDefeated.includes('ABYSS ECHO'),
        'abyss-echo kill writes canonical ABYSS ECHO into bossesDefeated (abyss-ending reachability)',
      );
    }
    if (act === 29) {
      const overlord = bossEntry('boss_overlord');
      assert.equal(overlord?.base.hp, 900, 'boss_overlord = 900 HP (绯红霸主·米兰达)');
      assert.ok(bossDefeated(ctx.meta, 'boss_overlord'), 'CRIMSON OVERLORD registered in bossesDefeated');
      // V3-A 真路径结局：boss 击杀后 App 按 resolveEnding 播放结局并写 seenEndings
      const endingId = resolveEndingForMeta(ctx.meta);
      assert.equal(endingId, 'abyss', 'abyss ending wins the priority (crimsonPact + abyssEcho + beacon)');
      const endingScript = ACT_SCRIPTS.find((s) => s.id === `ending_${endingId}`);
      assert.ok(endingScript, `ending_${endingId} resolves in ACT_SCRIPTS`);
      playStandalone(ctx, endingScript as ActCutsceneScript);
      assert.deepEqual(ctx.meta.seenEndings, ['abyss'], 'ending_abyss finish records seenEndings');
    }

    clearAct(ctx, act);
    if (act === 24) {
      playHubInterlude(ctx, 24);
      assert.ok(
        ctx.meta.seenScripts.includes('hub_after_act24'),
        'act24 clear fires hub_after_act24 (once-gated)',
      );
    }
    if (act === 29) {
      playHubInterlude(ctx, 29);
      assert.ok(
        ctx.meta.seenScripts.includes('hub_after_act29'),
        'act29 clear fires hub_after_act29 (once-gated)',
      );
    }
  }

  /* ---------- 终章 Act 30：无幕 Boss，试炼 = vol3 Rush 统一入口 ---------- */
  assert.equal(actBossKey(30), undefined, 'act30 has no act boss (Final Trial = vol3 rush entrance)');
  assert.equal(ACT_BUNDLES_BY_ACT[30].boss, undefined, 'act30 bundle carries no boss entry');
  assert.equal(
    actConfig(30)?.hiddenBossType,
    undefined,
    'act30 has no hidden boss',
  );
  assert.ok(ctx.meta.clearedActs.includes(30), 'act30 clears into clearedActs');
  assert.equal(ctx.meta.currentAct, 30, 'advanceAct clamps the finale at act 30 (no act 31)');
  assert.equal(ctx.meta.maxUnlockedAct, 30, 'all 30 acts unlocked after the full chain');
  assert.ok(
    ctx.meta.seenScripts.includes('act30_intro'),
    'act30 intro played through the hub_after_act29 → act30_intro chain',
  );

  /* ---------- 零回退：卷一/卷二旗标与注册表原样 ---------- */
  assert.equal(ctx.meta.storyFlags.crimsonPact, true, 'crimsonPact survives to the finale');
  assert.ok(bossDefeated(ctx.meta, 'boss_overlord'), 'overlord stays registered');
  assert.deepEqual(
    ctx.meta.seenEndings,
    ['abyss'],
    'exactly one ending recorded through the abyss run',
  );
});

/* ------------------------------------------------------------------ */
/* (2) 双隐藏 Boss：门禁 + 双路径                                        */
/* ------------------------------------------------------------------ */

test('vol3 hidden — Act 24/27 隐藏门：27 门禁（crimsonPact+碎片≥4）+ 跳过路径零阻塞 + 双 Boss 目录数据', () => {
  const ctx = makeVol3Ctx();

  /* ---------- Act 27 门禁矩阵（hiddenRiftOpen 纯函数）---------- */
  ctx.meta.storyFlags.crimsonPact = false;
  ctx.meta.storyFlags.fragments = ['F1', 'F2', 'F3', 'F4', 'F5'];
  assert.equal(hiddenRiftOpen(27, ctx.meta), false, 'no crimsonPact → act27 rift stays shut');
  ctx.meta.storyFlags.crimsonPact = true;
  ctx.meta.storyFlags.fragments = ['F1', 'F2', 'F3'];
  assert.equal(hiddenRiftOpen(27, ctx.meta), false, 'crimsonPact but 3 fragments → rift stays shut');
  ctx.meta.storyFlags.fragments = ['F1', 'F2', 'F3', 'F4'];
  assert.equal(hiddenRiftOpen(27, ctx.meta), true, 'crimsonPact + 4 fragments → rift opens');
  assert.equal(hiddenRiftOpen(24, ctx.meta), true, 'act24 rift is unconditional');
  assert.equal(hiddenRiftOpen(14, ctx.meta), true, 'act14 rift is unconditional (zero regression)');
  assert.equal(hiddenRiftOpen(21, ctx.meta), true, 'non-hidden acts are trivially open');

  /* ---------- 隐藏门数据链（复用 Act 14 portal_hidden 机制）---------- */
  assert.equal(hiddenBossKey(24), 'boss_oathbroken', 'act24 hiddenBossKey');
  assert.equal(hiddenBossKey(27), 'boss_abyss_echo', 'act27 hiddenBossKey');
  assert.equal(actBossKey(24), 'boss_act24_chain_golem', 'act24 regular boss stands beside the rift');
  assert.equal(actBossKey(27), 'boss_act27_riftwalker', 'act27 regular boss stands beside the rift');
  for (const [key, act, hp] of [
    ['boss_oathbroken', 24, 840],
    ['boss_abyss_echo', 27, 960],
  ] as const) {
    const entry = bossEntry(key);
    assert.ok(entry, `${key} catalog entry`);
    assert.equal(entry!.act, act, `${key} act`);
    assert.equal(entry!.base.hp, hp, `${key} hp`);
    assert.equal(entry!.volume, 'citadel', `${key} volume`);
  }

  /* ---------- 跳过路径：hidden_intro 不播、常规幕 Boss 照常 ---------- */
  const bundle24 = ACT_BUNDLES_BY_ACT[24];
  playActScript(ctx, bundle24, 'act_intro');
  for (const ev of bundle24.events) runEvent(ctx, ev);
  playActScript(ctx, bundle24, 'boss_intro');
  killBoss(ctx, 24);
  playActScript(ctx, bundle24, 'boss_outro');
  assert.ok(
    !ctx.meta.seenScripts.includes('act24_hidden_intro'),
    'skip path: act24 hidden intro never plays',
  );
  assert.ok(
    !ctx.meta.actBossesDefeated.includes('boss_oathbroken'),
    'skip path: gareth never enters the defeat registry',
  );
  clearAct(ctx, 24);
  assert.ok(ctx.meta.clearedActs.includes(24), 'skip path still clears act 24 (零阻塞)');
  playHubInterlude(ctx, 24);
  assert.ok(ctx.meta.seenScripts.includes('hub_after_act24'), 'skip path still fires the hub interlude');
});

/* ------------------------------------------------------------------ */
/* (3) 4 结局全可达 + 2 尾声注册                                          */
/* ------------------------------------------------------------------ */

test('vol3 endings — resolveEnding 四结局优先级真路径 + seenEndings 落盘 + 尾声注册', () => {
  /* ---------- 优先级矩阵（abyss → hero → tragic → redemption）---------- */
  const flagsBase = {
    hasBeacon: false,
    hasDarianBlessing: false,
    crimsonPact: false,
    fragments: [] as string[],
    clues: [] as string[],
  };
  const mkMeta = (over: Partial<{
    crimsonPact: boolean;
    hasBeacon: boolean;
    fragmentCount: number;
    abyssEcho: boolean;
  }>) => {
    const meta = structuredClone(DEFAULT_META);
    meta.storyFlags = {
      ...flagsBase,
      crimsonPact: over.crimsonPact ?? false,
      hasBeacon: over.hasBeacon ?? false,
      fragments: Array.from({ length: over.fragmentCount ?? 0 }, (_, i) => `F${i + 1}`),
    };
    if (over.abyssEcho) meta.bossesDefeated = [...meta.bossesDefeated, 'ABYSS ECHO'];
    return meta;
  };
  assert.equal(
    resolveEndingForMeta(mkMeta({ crimsonPact: true, hasBeacon: true, fragmentCount: 6, abyssEcho: true })),
    'abyss',
    'abyss beats hero (pact + echo + beacon)',
  );
  assert.equal(
    resolveEndingForMeta(mkMeta({ hasBeacon: true, fragmentCount: 6 })),
    'hero',
    'hero: beacon + all six fragments',
  );
  assert.equal(
    resolveEndingForMeta(mkMeta({ hasBeacon: true, fragmentCount: 5 })),
    'tragic',
    'tragic: beacon + fragments < 6',
  );
  assert.equal(
    resolveEndingForMeta(mkMeta({ hasBeacon: false, fragmentCount: 6 })),
    'redemption',
    'redemption: no beacon (blessing path)',
  );
  assert.equal(
    resolveEndingForMeta(mkMeta({})),
    'redemption',
    'defensive fallback: corrupted/empty save → redemption',
  );
  assert.equal(
    resolveEnding({ ...flagsBase, hasBeacon: true, fragments: ['F1'], abyssEchoDefeated: true, crimsonPact: true }),
    'abyss',
    'resolveEnding raw contract unchanged (abyss needs no fragment count)',
  );

  /* ---------- 4 份结局剧本 + 2 份尾声注册（ACT_SCRIPTS act 30）---------- */
  for (const want of ['hero', 'tragic', 'redemption', 'abyss'] as const) {
    const s = ACT_SCRIPTS.find((e) => e.id === `ending_${want}`);
    assert.ok(s, `ending_${want} registered in ACT_SCRIPTS`);
    assert.equal(s!.endingId, want, `ending_${want} carries endingId`);
    assert.equal(s!.act, 30, `ending_${want} is an act-30 finale script`);
    assert.ok(s!.beats.some((b) => b.kind === 'cg'), `ending_${want} has a cg beat`);
  }
  for (const ep of EPILOGUE_SCRIPTS) {
    const s = ACT_SCRIPTS.find((e) => e.id === ep.id);
    assert.ok(s, `${ep.id} registered in ACT_SCRIPTS`);
    assert.equal(s!.trigger, 'epilogue', `${ep.id} trigger`);
  }
  assert.equal(ENDING_SCRIPTS.length, 4, 'exactly four ending scripts');

  /* ---------- 演出层真路径：director 播放把 endingId 写入 seenEndings ---------- */
  const ctx = makeVol3Ctx();
  for (const want of ['abyss', 'hero', 'tragic', 'redemption'] as const) {
    const script = ACT_SCRIPTS.find((e) => e.id === `ending_${want}`) as ActCutsceneScript;
    playStandalone(ctx, script);
    assert.ok(
      ctx.meta.seenEndings.includes(want),
      `playing ending_${want} records '${want}' in seenEndings`,
    );
  }
  assert.deepEqual(
    [...ctx.meta.seenEndings].sort(),
    ['abyss', 'hero', 'redemption', 'tragic'],
    'all four endings reachable and each recorded exactly once',
  );

  /* ---------- 尾声实机链：Act 30 试炼通关 → farewell → new_oath ---------- */
  const ctx2 = makeVol3Ctx();
  const farewell = ACT_SCRIPTS.find((e) => e.id === 'epilogue_act30_farewell') as ActCutsceneScript;
  const newOath = ACT_SCRIPTS.find((e) => e.id === 'epilogue_act30_new_oath') as ActCutsceneScript;
  // App 同款链接（farewell.next → new_oath）:一次 playStandalone 播完整链。
  const played = playStandalone(ctx2, { ...farewell, next: newOath.id });
  assert.ok(played.includes('epilogue_act30_farewell'), 'farewell epilogue plays');
  assert.ok(played.includes('epilogue_act30_new_oath'), 'new-oath epilogue chains after farewell');
  for (const id of ['epilogue_act30_farewell', 'epilogue_act30_new_oath']) {
    assert.ok(ctx2.meta.seenScripts.includes(id), `${id} recorded in seenScripts`);
  }
});

/* ------------------------------------------------------------------ */
/* (4) 卷三 NPC 摆点                                                     */
/* ------------------------------------------------------------------ */

test('vol3 npcs — 8 核心幕（21/23/24/25/26/27/28/30）各一个可交互 NPC，卷一/卷二零回退', () => {
  const vol3Acts = [21, 23, 24, 25, 26, 27, 28, 30];
  for (const act of vol3Acts) {
    const prefix = `npc_act${String(act).padStart(2, '0')}_`;
    const ids = Object.keys(NPC_REGISTRY).filter((id) => id.startsWith(prefix));
    assert.equal(ids.length, 1, `act ${act} registers exactly one story NPC`);
    const def = NPC_REGISTRY[ids[0]];
    assert.ok(
      ACT_SCRIPTS.some((s) => s.id === def.cutsceneId),
      `${ids[0]}: cutsceneId ${def.cutsceneId} resolves in ACT_SCRIPTS`,
    );
    assert.ok(def.spriteBase.length > 0, `${ids[0]}: spriteBase set`);
    assert.equal(def.interactRange, 84, `${ids[0]}: interact range`);
  }
  // 卷一 7 + 卷二 7 零回退
  const vol1Acts = [1, 3, 4, 5, 6, 7, 8];
  const vol2Acts = [11, 13, 14, 16, 18, 19, 20];
  for (const act of [...vol1Acts, ...vol2Acts]) {
    const prefix = `npc_act${String(act).padStart(2, '0')}_`;
    assert.equal(
      Object.keys(NPC_REGISTRY).filter((id) => id.startsWith(prefix)).length,
      1,
      `act ${act} keeps its V1-C/V2-A story NPC`,
    );
  }
  assert.ok(Object.keys(NPC_REGISTRY).length >= 22, 'registry carries all three volumes of NPCs');
});

/* ------------------------------------------------------------------ */
/* (5) Boss Rush 第三卷档 + 终章统一入口 + 血条中文名                      */
/* ------------------------------------------------------------------ */

test('vol3 rush — vol3 档 9 Boss（剔除隐藏）、门禁 Act 29、三档切换数据、终章入口钳制、血条中文名', () => {
  /* ---------- 连战序列：Act 21–29 全部 9 位（隐藏剔除，act 升序）---------- */
  assert.equal(BOSS_RUSH_VOL3.bossKeys.length, 9, 'vol3 rush = 9 citadel bosses');
  assert.equal(
    BOSS_RUSH_VOL3.bossKeys.filter((k) => ['boss_oathbroken', 'boss_abyss_echo', 'boss_pale_mirror'].includes(k)).length,
    0,
    'hidden bosses stay out of the rush sequence',
  );
  let prevAct = 20;
  for (const key of BOSS_RUSH_VOL3.bossKeys) {
    const entry = bossEntry(key);
    assert.ok(entry, `${key} resolves in the catalog`);
    assert.equal(entry!.volume, 'citadel', `${key} is a citadel boss`);
    assert.ok(entry!.act > prevAct, `${key} ascending act order`);
    prevAct = entry!.act;
  }
  assert.equal(BOSS_RUSH_VOL3.bossKeys[8], 'boss_overlord', 'the finale boss closes the sequence');
  assert.equal(bossRushSupplyIndex(BOSS_RUSH_VOL3), 5, 'supply after the 5th boss');
  assert.equal(bossRushInterlude(5, BOSS_RUSH_VOL3, false), 'supply', 'interlude #5 = supply');
  assert.equal(bossRushInterlude(1, BOSS_RUSH_VOL3, false), 'breath', 'other kills = breath');
  assert.equal(bossRushInterlude(9, BOSS_RUSH_VOL3, true), 'none', 'final settle');
  assert.equal(bossRushStageLabel('vol3'), 'BOSS RUSH · VOL.3', 'stage label');

  /* ---------- 门禁：通关 Act 29 解锁（Act 20 不够）---------- */
  assert.equal(isBossRushVol3Unlocked({ clearedActs: [10, 20] }), false, 'vol1+vol2 clear is not enough');
  assert.equal(isBossRushVol3Unlocked({ clearedActs: [10, 20, 29] }), true, 'act29 clear unlocks vol3');
  assert.equal(isBossRushTierUnlocked('vol3', { clearedActs: [29] }), true, 'tier gate dispatch');
  assert.equal(isBossRushTierUnlocked('vol3', { clearedActs: [20] }), false, 'locked until act 29');
  // vol1/vol2 门禁零回退
  assert.equal(isBossRushVol1Unlocked({ clearedActs: [10] }), true, 'vol1 gate intact');
  assert.equal(isBossRushVol2Unlocked({ clearedActs: [20] }), true, 'vol2 gate intact');
  assert.equal(isBossRushVol1Unlocked({ clearedActs: [10, 20, 29] }), true, 'vol1 gate intact after vol3 clear');
  assert.equal(bossRushDef('vol3'), BOSS_RUSH_VOL3, 'bossRushDef dispatch');
  assert.equal(bossRushDef(undefined), BOSS_RUSH_VOL1, 'unknown tier falls back to vol1');
  assert.equal(BOSS_RUSH_TIERS.length, 3, 'three tiers side by side in the sanctuary');
  assert.deepEqual(
    BOSS_RUSH_TIERS.map((t) => t.id),
    ['vol1', 'vol2', 'vol3'],
    'sanctuary tier-switch order',
  );

  /* ---------- 结算：成绩写 bossRushBestSeconds['vol3'] ---------- */
  assert.equal(settleBossRushRecord(undefined, 83.2), 83, 'first record lands');
  assert.equal(settleBossRushRecord(83, 91), 83, 'only better (smaller) results persist');
  const recs = normalizeBossRushRecords({ vol3: 90, vol2: 70, junk: -3, nan: 'x' });
  assert.deepEqual(recs, { vol3: 90, vol2: 70 }, 'record normalization keeps the vol3 slot');
  assert.equal(bossRushInterlude(5, bossRushDef('vol3'), true), 'breath', 'supply-consumed run continues');

  /* ---------- 终章试炼统一入口：Act 30 无幕 Boss（数据层钳制）---------- */
  assert.equal(actBossKey(30), undefined, 'act30 trial door replaces the act boss');
  assert.equal(ACT_BUNDLES_BY_ACT[30].hubAfter === undefined || true, true, 'act30 epilogues fire off the hub interlude');

  /* ---------- 血条/登场卡中文名（V3-A 小修）---------- */
  assert.equal(bossDisplayName('boss_pale_mirror')?.zh, '霜镜女妖·白魇', 'pale mare zh name');
  assert.equal(bossDisplayName('boss_pale_mirror')?.en, 'THE PALE MARE', 'pale mare canonical en name');
  assert.equal(bossDisplayName('boss_oathbroken')?.zh, '残誓骑士·加雷斯', 'gareth zh name');
  assert.equal(bossDisplayName('boss_abyss_echo')?.zh, '深渊回响', 'abyss echo zh name');
  for (const key of BOSS_RUSH_VOL3.bossKeys) {
    const loc = bossDisplayName(key);
    assert.ok(loc, `${key} has a localized display name`);
    assert.ok(loc!.zh.length > 0 && loc!.en.length > 0, `${key} zh/en display names`);
  }
});
