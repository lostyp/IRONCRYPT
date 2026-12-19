/**
 * IRONCRYPT V2-A — 卷二霜窟（Act 11–20）全幕贯通 E2E 回归测试。
 *
 * 与 vol1.e2e 同一批纯逻辑接缝（CutsceneDirector / applyCutsceneChoiceSet /
 * lootGrant / actMachine / bossCatalog / envModifiers / oathAndRush /
 * NPC_REGISTRY）无 DOM 地模拟玩家从 Act 11 完整推进到 Act 20：
 *
 *   (1) 全链贯通：3 槽遗物继承（heritageSlots act≥11 = 3）→ 每幕 intro →
 *       事件房 → boss_intro → 击败 Boss → boss_outro → outro（`next` 链自动
 *       续播）→ 通关 advanceAct → hub 幕间。逐幕断点检查：
 *       Act 13（拾 F4 道廷密令 + hub_after_act13）→ Act 14（隐藏 Boss 进入
 *       路径：hidden_pale_mirror 演出 + boss_pale_mirror 数据链）→ Act 15
 *       （拾 F5 信标劫持计划）→ Act 19（击败 700 HP boss_archlich +
 *       hub_after_act19）→ Act 20（通关解锁 Act 21 + vol2 Boss Rush），
 *       全链零断点；霜窟段 2/3 环境词条（frost_chill）真实开启。
 *   (2) Act 14 隐藏 Boss 双路径：进入路径（hidden_intro once 演出 + 目录
 *       数据 + P1 名牌「霜镜女妖·白魇」）与跳过路径（不触发演出、常规幕
 *       Boss boss_act14_mirror_sentinel 照常clear、hidden_pale_mirror 不入
 *       seenScripts）。
 *   (3) 卷二 NPC 摆点：7 个核心幕（11/13/14/16/18/19/20）各注册恰好一个
 *       可交互剧情 NPC（V2-A 新增），cutsceneId 可解析、spriteBase 合法；
 *       卷一 7 NPC 原样保留（零回退）。
 *   (4) Boss Rush 第二卷档（vol2）：通关 Act 20 解锁；连战序列 = Act 11–20
 *       全部 10 位霜窟 Boss（剔除隐藏 Boss，act 升序，目录可解析）；第 5 位
 *       后中场补给 + 每杀喘息回复；成绩写 meta.bossRushBestSeconds['vol2']；
 *       圣所入口档位切换数据（bossRushDef / bossRushStageLabel）齐备。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_META } from '../src/game/data';
import type { MetaProgress } from '../src/game/types';
import { ACT_BUNDLES_BY_ACT, ACT_SCRIPTS } from '../src/game/story/acts';
import type { ActBundle, ActEvent, ActEventChoice, ActTrigger } from '../src/game/story/acts/types';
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
import { FROST_CHILL_DEF, resolveEnvModifier } from '../src/game/world/envModifiers';
import {
  BOSS_RUSH_VOL1,
  BOSS_RUSH_VOL2,
  BOSS_RUSH_VOL2_ID,
  bossRushDef,
  bossRushInterlude,
  bossRushStageLabel,
  bossRushSupplyIndex,
  isBossRushTierUnlocked,
  isBossRushVol1Unlocked,
  isBossRushVol2Unlocked,
  normalizeBossRushRecords,
  settleBossRushRecord,
} from '../src/game/modes/oathAndRush';
import { bossEntry, campaignBossKey } from '../src/game/boss/bossCatalog';
import { NPC_REGISTRY } from '../src/game/entities/classes';

/* ------------------------------------------------------------------ */
/* Harness — 引擎同款纯逻辑接缝                                        */
/* ------------------------------------------------------------------ */

interface Ctx {
  meta: MetaProgress;
}

/** 卷一已通关的存档（Act 11 起步：3 槽遗物继承 + F1–F3 在袋）。 */
function makeVol2Ctx(): Ctx {
  const meta = structuredClone(DEFAULT_META);
  meta.clearedActs = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  meta.maxUnlockedAct = 11;
  meta.currentAct = 11;
  meta.storyFlags.fragments = ['F1', 'F2', 'F3'];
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

/** 通用决策：隐藏门禁选项优先（真实走到链路闭环）→ 剧情推进 set → 第一个。 */
function pickChoice(visible: GateChoice[]): string {
  const hit =
    visible.find((c) => c.requiresFlag && chainKeys(c).length > 0) ??
    visible.find((c) => c.requiresFlag) ??
    visible.find((c) => chainKeys(c).length > 0) ??
    visible[0];
  assert.ok(hit, 'no choice to pick');
  return hit.id;
}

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
      d.choose(pickChoice(visible));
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
    // V3-A trigger-map exhaustiveness (endings/epilogues never resolve via bundles).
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

/** 幕 Boss 击杀 → grantBossLoot（卷二幕暂无必掉表 = 空操作镜像）。 */
function killBoss(ctx: Ctx, act: number): void {
  for (const drop of bossDropsForAct(act)) grantDrop(ctx, drop);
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

/* ------------------------------------------------------------------ */
/* (1) 全链贯通：Act 11 → Act 20 零断点                                 */
/* ------------------------------------------------------------------ */

test('vol2 e2e — Act 11→20 全链贯通：F4@13/F5@15、hub_after_act13/19、Act19 700HP 大巫妖、通关解锁 Act21 + vol2 Rush', () => {
  const ctx = makeVol2Ctx();

  /* ---------- 卷二开场硬底座：3 槽遗物继承 + 霜窟环境词条 ---------- */
  assert.equal(heritageSlots(10), 2, 'vol-1 keeps 2 heritage slots');
  assert.equal(heritageSlots(11), 3, 'volume II raises heritage to 3 slots');
  const relics = normalizeHeritageRelics(['relic_a', 'relic_b', 'relic_c', 'relic_d'], 11);
  assert.deepEqual(relics, ['relic_a', 'relic_b', 'relic_c'], '3-slot cap, first-come-first-kept');
  for (let act = 11; act <= 20; act++) {
    assert.equal(actConfig(act)?.volume, 'frost', `act ${act} is a frost act`);
    const segs = actFloorConfigs(act);
    assert.equal(segs[0].envModifier, false, `act ${act} seg1: no env modifier`);
    assert.equal(segs[1].envModifier, true, `act ${act} seg2: frost env modifier on`);
    assert.equal(segs[2].envModifier, true, `act ${act} seg3: frost env modifier on`);
  }
  assert.equal(resolveEnvModifier('frost', 1, true), null, 'seg1 never carries an env modifier');
  assert.equal(resolveEnvModifier('frost', 2, true), FROST_CHILL_DEF, 'seg2 frost = frost_chill surge');
  assert.equal(resolveEnvModifier('frost', 3, true), FROST_CHILL_DEF, 'seg3 frost = frost_chill surge');
  assert.equal(resolveEnvModifier('frost', 2, false), null, 'flag off → null (vol-1 segments untouched)');

  for (let act = 11; act <= 20; act++) {
    const bundle = ACT_BUNDLES_BY_ACT[act];
    assert.ok(bundle, `act ${act} bundle exists`);
    playActScript(ctx, bundle, 'act_intro');
    for (const ev of bundle.events) runEvent(ctx, ev);

    if (act === 13) {
      // 「拾 F4」：act13_ev03 'take' → 道廷密令档案碎片（storyFlags.fragments 持久化）
      assert.ok(
        ctx.meta.storyFlags.fragments.includes('F4'),
        `Act 13 should grant fragment F4, got [${ctx.meta.storyFlags.fragments}]`,
      );
      assert.ok(ctx.meta.storyFlags.clues.includes('clue_act13_secret_order'));
    }
    if (act === 14) {
      // ---- Act 14 隐藏 Boss「进入路径」：hiddenIntro 演出 + 数据链 ----
      assert.equal(hiddenBossKey(14), 'boss_pale_mirror', 'act14 optional hidden boss key');
      assert.equal(actBossKey(14), 'boss_act14_mirror_sentinel', 'act14 regular act boss untouched');
      assert.equal(
        campaignBossKey(14, actBossKey, bundle.boss?.id),
        'boss_act14_mirror_sentinel',
        'engine key chain: regular boss first, hidden never hijacks the act node',
      );
      const hiddenIntro = bundle.hiddenIntro;
      assert.ok(hiddenIntro, 'act14 bundle carries hiddenIntro');
      assert.equal(hiddenIntro!.id, 'hidden_pale_mirror');
      assert.equal(hiddenIntro!.trigger, 'hidden_intro');
      assert.equal(hiddenIntro!.presentation, 'boss_entrance');
      // P1 名牌：首个非 ash speakerName =「霜镜女妖·白魇 / The Pale Mare」
      const p1 = hiddenIntro!.beats.find(
        (b) => b.kind === 'line' && (b as { speakerId?: string }).speakerId !== 'ash' && Boolean((b as { speakerName?: unknown }).speakerName),
      ) as { speakerName: { zh: string; en: string } } | undefined;
      assert.ok(p1, 'hiddenIntro carries a non-ash speaker line for the P1 name card');
      assert.equal(p1!.speakerName.zh, '霜镜女妖·白魇');
      assert.equal(p1!.speakerName.en, 'The Pale Mare');
      // 目录数据：680 HP / 3 阶段 / 可解析
      const entry = bossEntry('boss_pale_mirror');
      assert.ok(entry, 'boss_pale_mirror resolves in BOSS_CATALOG');
      assert.equal(entry!.base.hp, 680);
      assert.equal(entry!.act, 14);
      assert.equal(entry!.volume, 'frost');
      assert.ok(entry!.phases.length === 3, 'hidden boss has 3 phases');
      playActScript(ctx, bundle, 'hidden_intro');
      assert.ok(
        ctx.meta.seenScripts.includes('hidden_pale_mirror'),
        'entering the rift plays hidden_pale_mirror (once)',
      );
    }
    if (act === 15) {
      // 「拾 F5」：act15_ev03 'take' → 信标劫持计划档案碎片
      assert.ok(
        ctx.meta.storyFlags.fragments.includes('F5'),
        `Act 15 should grant fragment F5, got [${ctx.meta.storyFlags.fragments}]`,
      );
      assert.ok(ctx.meta.storyFlags.clues.includes('clue_act15_hijack_plan'));
    }

    playActScript(ctx, bundle, 'boss_intro');
    if (act === 19) {
      // 「击败 700 HP 冰霜大巫妖」：目录 HP + 卷末 Boss 身份
      assert.equal(bossEntry('boss_archlich')?.base.hp, 700, 'Cryo Archlich (Act 19) 700 HP');
      assert.equal(actBossKey(19), 'boss_archlich', 'act19 boss stays bossType-driven');
    }
    if (act === 20) {
      assert.equal(bossEntry('boss_act20_fusebearer')?.base.hp, 620, 'Fusebearer (Act 20) 620 HP');
    }
    killBoss(ctx, act);
    playActScript(ctx, bundle, 'boss_outro');
    playActScript(ctx, bundle, 'act_outro');
    clearAct(ctx, act);
    playActScript(ctx, bundle, 'hub_interlude');

    if (act === 13) {
      // 「hub_after_act13」：通关返回圣所自动触发（once）
      assert.ok(
        ctx.meta.seenScripts.includes('hub_after_act13'),
        'act13 clear → hub_after_act13 must have played',
      );
      // 卷二 authored 链：act13 outro → act14 intro（零断点直通下一幕）
      assert.ok(
        ctx.meta.seenScripts.includes('act14_intro'),
        'act13 outro.next chains straight into act14_intro (zero breakpoints)',
      );
    }
    if (act === 19) {
      assert.ok(
        ctx.meta.seenScripts.includes('hub_after_act19'),
        'act19 clear → hub_after_act19 must have played',
      );
    }
    assert.ok(ctx.meta.clearedActs.includes(act), `act ${act} recorded as cleared`);
  }

  /* --------------------------- 终盘整卷断言 --------------------------- */
  assert.deepEqual(
    ctx.meta.clearedActs,
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
    'vol-2 fully cleared (vol-1 untouched)',
  );
  assert.equal(ctx.meta.maxUnlockedAct, 21, 'Act 20 clear unlocks Act 21');
  assert.equal(ctx.meta.currentAct, 21);
  assert.equal(actConfig(21)?.volume, 'citadel', 'Act 21 opens volume III (citadel)');
  // 碎片 F1–F5 全部持久化在袋
  assert.deepEqual(ctx.meta.storyFlags.fragments, ['F1', 'F2', 'F3', 'F4', 'F5']);
  // 卷二两条 hub 幕间全部已播
  assert.ok(ctx.meta.seenScripts.includes('hub_after_act13'));
  assert.ok(ctx.meta.seenScripts.includes('hub_after_act19'));
  // 通关 Act 20 → vol2 Boss Rush 门禁打开
  assert.equal(isBossRushVol2Unlocked(ctx.meta), true, 'vol2 Boss Rush unlocked by Act 20 clear');
});

/* ------------------------------------------------------------------ */
/* (2) Act 14 隐藏 Boss「跳过路径」                                     */
/* ------------------------------------------------------------------ */

test('vol2 hidden — Act 14 跳过路径：不触发 hidden_intro、常规幕 Boss 照常clear、hidden 不入 seenScripts', () => {
  const ctx = makeVol2Ctx();
  for (let act = 11; act <= 14; act++) {
    const bundle = ACT_BUNDLES_BY_ACT[act];
    assert.ok(bundle, `act ${act} bundle exists`);
    playActScript(ctx, bundle, 'act_intro');
    for (const ev of bundle.events) runEvent(ctx, ev);
    playActScript(ctx, bundle, 'boss_intro');
    killBoss(ctx, act);
    playActScript(ctx, bundle, 'boss_outro');
    playActScript(ctx, bundle, 'act_outro');
    clearAct(ctx, act);
    playActScript(ctx, bundle, 'hub_interlude');
  }
  assert.ok(ctx.meta.clearedActs.includes(14), 'act14 clears via the regular boss alone');
  assert.equal(ctx.meta.currentAct, 15, 'run advances to act 15');
  assert.ok(
    !ctx.meta.seenScripts.includes('hidden_pale_mirror'),
    'skipping the rift never plays hidden_pale_mirror',
  );
  // once 门禁：跳过后再进入也只播一次（scriptForAct 在播后返回 null）
  const bundle = ACT_BUNDLES_BY_ACT[14];
  const director = new CutsceneDirector(directorOpts(ctx));
  const script = director.scriptForAct(14, 'hidden_intro');
  assert.ok(script, 'hidden intro still resolvable after skipping (optional, not lost)');
  const played = playStandalone(ctx, script!);
  assert.ok(played.includes('hidden_pale_mirror'));
  assert.equal(
    director.scriptForAct(14, 'hidden_intro'),
    null,
    'once-gating: scriptForAct returns null after the play',
  );
});

/* ------------------------------------------------------------------ */
/* (3) 卷二 NPC 摆点                                                    */
/* ------------------------------------------------------------------ */

const VALID_SPRITE_BASES = [
  'goblin_grunt',
  'goblin_sniper',
  'bone_knight',
  'flame_imp',
  'frost_mage',
  'cursed_turret',
  'slime_bomber',
  'citadel_heavy',
  'boss_warden',
  'boss_archlich',
  'boss_overlord',
] as const;

test('vol2 npcs — 7 核心幕（11/13/14/16/18/19/20）各一个可交互 NPC，cutscene 可解析、spriteBase 合法、卷一 NPC 零回退', () => {
  const ids = Object.keys(NPC_REGISTRY);
  const vol2Acts = [11, 13, 14, 16, 18, 19, 20];
  let vol2Count = 0;
  for (const act of vol2Acts) {
    const prefix = `npc_act${String(act).padStart(2, '0')}_`;
    const matches = ids.filter((id) => id.startsWith(prefix));
    // 引擎 loadCampaignSegment 用 startsWith 前缀选取 —— 必须恰好命中一个
    assert.equal(matches.length, 1, `act ${act}: engine prefix pick must be unique`);
    const def = NPC_REGISTRY[matches[0]];
    assert.ok(
      ACT_SCRIPTS.some((s) => s.id === def.cutsceneId),
      `${def.id} → cutscene ${def.cutsceneId} must resolve in the 30-act registry`,
    );
    assert.ok(
      (VALID_SPRITE_BASES as readonly string[]).includes(def.spriteBase),
      `${def.id}: spriteBase ${def.spriteBase} must be a known rig`,
    );
    assert.equal(def.bubbleFar, '…');
    assert.equal(def.bubbleNear, '!');
    // 生成点偏移（spawn +118）大于交互距离 → 出生点不被贴脸
    assert.ok(def.interactRange < 118, `${def.id}: interactRange keeps spawn clear`);
    vol2Count++;
  }
  assert.equal(vol2Count, 7, 'exactly 7 vol-2 core-act npcs');
  // 卷一 NPC 原样保留（零回退；V1-Tier1 起为全 10 幕覆盖）
  const vol1Ids = ids.filter((id) => /^npc_act(0[1-9]|10)_/.test(id));
  assert.equal(vol1Ids.length, 10, 'vol-1 keeps exactly its 10 act npcs (V1-Tier1 full coverage)');
  for (const act of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
    assert.equal(ids.filter((id) => id.startsWith(`npc_act${String(act).padStart(2, '0')}_`)).length, 1, `vol-1 act ${act} npc intact`);
  }
  // 卷二无 NPC 幕次（12/15/17）保持空
  for (const act of [12, 15, 17]) {
    assert.equal(ids.filter((id) => id.startsWith(`npc_act${String(act).padStart(2, '0')}_`)).length, 0, `act ${act}: no npc by design`);
  }
});

/* ------------------------------------------------------------------ */
/* (4) Boss Rush 第二卷档（vol2）                                       */
/* ------------------------------------------------------------------ */

test('vol2 rush — vol2 档数据：10 位霜窟 Boss（剔除隐藏）、门禁 Act 20、补给点/喘息/结算、档位切换数据齐备', () => {
  // 连战序列：Act 11–20 全部 10 位霜窟 Boss，act 升序，目录全部可解析
  const keys = BOSS_RUSH_VOL2.bossKeys;
  assert.equal(keys.length, 10, 'vol2 rush = exactly 10 frost bosses');
  assert.ok(!keys.includes('boss_pale_mirror'), 'hidden boss excluded from the rush sequence');
  assert.equal(keys[0], 'boss_act11_gatekeeper', 'sequence opens with the act11 boss');
  assert.equal(keys[9], 'boss_act20_fusebearer', 'sequence closes with the act20 boss');
  const acts = keys.map((k) => bossEntry(k)?.act);
  assert.deepEqual(acts, [11, 12, 13, 14, 15, 16, 17, 18, 19, 20], 'act ascending 11..20');
  for (const k of keys) {
    const entry = bossEntry(k);
    assert.ok(entry, `${k} resolves in BOSS_CATALOG`);
    assert.equal(entry!.volume, 'frost', `${k} is a frost boss`);
    assert.ok(entry!.phases.length >= 3, `${k} has full phases`);
  }
  // 卷一档零回退
  assert.equal(BOSS_RUSH_VOL1.bossKeys.length, 10);
  assert.equal(bossRushDef('vol1'), BOSS_RUSH_VOL1);
  assert.equal(bossRushDef('vol2'), BOSS_RUSH_VOL2);
  assert.equal(bossRushDef(BOSS_RUSH_VOL2_ID), BOSS_RUSH_VOL2);
  assert.equal(bossRushDef(undefined), BOSS_RUSH_VOL1, 'unknown id falls back to vol1');
  assert.equal(bossRushStageLabel('vol1'), 'BOSS RUSH · VOL.1');
  assert.equal(bossRushStageLabel('vol2'), 'BOSS RUSH · VOL.2');
  assert.equal(bossRushStageLabel(), 'BOSS RUSH · VOL.1', 'default label unchanged');

  // 门禁：通关 Act 20 解锁 vol2；vol1 门禁（Act 10）不变
  const mid = { clearedActs: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19] };
  assert.equal(isBossRushVol2Unlocked(mid), false, '19 acts cleared is not enough');
  assert.equal(isBossRushVol1Unlocked(mid), true, 'vol1 gate stays open (act 10 cleared)');
  const done = { clearedActs: [...mid.clearedActs, 20] };
  assert.equal(isBossRushVol2Unlocked(done), true, 'Act 20 clear unlocks vol2');
  assert.equal(isBossRushTierUnlocked('vol2', mid), false);
  assert.equal(isBossRushTierUnlocked('vol2', done), true);
  assert.equal(isBossRushTierUnlocked('vol1', { clearedActs: [1, 2, 3, 4, 5, 6, 7, 8, 9] }), false);

  // 节奏：第 5 位后一次性中场补给，其余每杀喘息回复，打完 none
  assert.equal(bossRushSupplyIndex(BOSS_RUSH_VOL2), 5, 'supply fires after boss #5');
  assert.equal(bossRushInterlude(1, BOSS_RUSH_VOL2), 'breath');
  assert.equal(bossRushInterlude(4, BOSS_RUSH_VOL2), 'breath');
  assert.equal(bossRushInterlude(5, BOSS_RUSH_VOL2), 'supply', 'mid-run supply after #5');
  assert.equal(bossRushInterlude(6, BOSS_RUSH_VOL2), 'breath');
  assert.equal(bossRushInterlude(9, BOSS_RUSH_VOL2), 'breath');
  assert.equal(bossRushInterlude(10, BOSS_RUSH_VOL2), 'none', 'final settle after the 10th boss');
  assert.equal(bossRushInterlude(5, BOSS_RUSH_VOL2, true), 'breath', 'supplyDone downgrades to breath');

  // 结算：更小成绩才落盘；vol2 键持久化往返一致
  assert.equal(settleBossRushRecord(undefined, 301), 301);
  assert.equal(settleBossRushRecord(300, 301), 300);
  const records = normalizeBossRushRecords({ vol1: 205, vol2: 342.4, junk: -3 });
  assert.deepEqual(records, { vol1: 205, vol2: 342 }, 'vol2 key survives normalization');
});
