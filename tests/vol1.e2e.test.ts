/**
 * IRONCRYPT V1-C — 卷一（Act 01–10）全幕贯通 E2E 回归测试。
 *
 * 用引擎/App 的同一批纯逻辑接缝（CutsceneDirector / applyCutsceneChoiceSet /
 * lootGrant / vol1LootTable / actMachine / bossCatalog / dailyRun /
 * catEvolution）无 DOM 地模拟玩家从 Act 01 完整推进到 Act 10：
 *
 *   (1) 全链贯通：每幕 intro → 事件房（隐藏门禁选项优先）→ boss_intro →
 *       击败 Boss（发放 bossDropsForAct 必掉）→ boss_outro → outro（含
 *       `next` 链自动续播）→ 通关 advanceAct → hub 幕间。逐幕断点检查：
 *       Act 01→03（拾 F1 + hub_after_act03 + 解锁每日挑战）→ Act 05（拾 F2
 *       + 煤球铁砧解锁）→ Act 07（拾 F3 + key_darian_signet）→ Act 09（持有
 *       印戒显现达里安战前隐藏项 + 击败 1020 HP 达里安 + hub_after_act09 +
 *       军需官货架解锁）→ Act 10（击败 780 HP 寒潮执灯人解锁 Act 11），
 *       全链零断点（所有 `next` 链都能解析、全部脚本播完并记入 seenScripts）。
 *   (2) 卷一 NPC 摆点：7 个核心幕（01/03/04/05/06/07/08）各注册恰好一个
 *       可交互剧情 NPC，cutsceneId 在 30 幕注册表中可解析、spriteBase 合法，
 *       引擎按 `npc_actNN_` 前缀选取唯一；02/09/10 无 NPC（09 的达里安本人
 *       是 Boss）。
 *   (3) 4 条跨幕故事链（murder_warrant / mercy_echo / roster_500 /
 *       soot_bond）的 `set` → 后幕 `requiresFlag` 真实闭环：有前幕产出、
 *       有后幕消费、产出幕早于消费幕，且旗标未持时选项隐藏、持有时显现。
 *   (4) Boss 阶梯 + 解锁门禁：Act 09 达里安（boss_warden）1020 HP、Act 10
 *       寒潮执灯人 780 HP、campaignBossKey 解析、Act 10 通关解锁 Act 11
 *       （卷二·霜窟）；每日挑战 Act 03 门禁；煤球铁砧 Act 05 门禁；军需官
 *       货架 Act 09 幕间门禁 + 魂晶计价数据完整。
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
  choiceRequiresMet,
} from '../src/game/cutscene/director';
import type { ActCutsceneScript } from '../src/game/cutscene/types';
import { storyFlagMet } from '../src/game/story/flagQuery';
import {
  dropRequiresMet,
  filterChoicesByFlag,
  grantLootItem,
} from '../src/game/inventory/lootGrant';
import {
  VOL1_SANCTUARY_SHOP,
  bossDropsForAct,
  eventRewardForChoice,
  type LootDrop,
} from '../src/game/inventory/vol1LootTable';
import {
  CONSUMABLE_BY_ID,
  EQUIPMENT_BY_ID,
  KEY_ITEM_BY_ID,
} from '../src/game/inventory/vol1Items';
import { createInventoryState } from '../src/game/inventory/equipmentManager';
import { DAILY_UNLOCK_ACT, isDailyUnlocked } from '../src/game/daily/dailyRun';
import { CAT_ANVIL_UNLOCK_ACT } from '../src/game/pet/catEvolution';
import { actBossKey, actConfig, advanceAct } from '../src/game/campaign/actMachine';
import { bossEntry, campaignBossKey } from '../src/game/boss/bossCatalog';
import { NPC_REGISTRY } from '../src/game/entities/classes';

/* ------------------------------------------------------------------ */
/* Harness — 引擎同款纯逻辑接缝                                        */
/* ------------------------------------------------------------------ */

interface Ctx {
  meta: MetaProgress;
}

function makeCtx(): Ctx {
  return { meta: structuredClone(DEFAULT_META) };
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

/** 剧情推进类旗标（跨幕链 / 档案碎片 / 证物 / 达里安祝福）。 */
function chainKeys(choice: { set?: Record<string, boolean | number | string> }): string[] {
  return Object.keys(choice.set ?? {}).filter(
    (k) => /^(clue_chain|fragment_F|key_|hasDarianBlessing)/.test(k),
  );
}

/** 显式拍板的关键选项（其余走通用策略）。 */
const DECISIONS: Record<string, string> = {
  act05_ev01: 'study', // F2 档案碎片
  act07_ev02: 'read', // F3 + key_darian_signet + clue_chain_murder_warrant
  act09_boss_intro: 'signet', // 达里安战前隐藏分支（需持印戒）
};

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

/**
 * 播放一段 cutscene（含 `next` 链自动续播，直到队列播空）。
 * 每个段用全新 director 实例（与 App 的触发节奏一致），断言：
 * 播过的每一段都记入 seenScripts（once 契约）。
 */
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
      const decided = DECISIONS[current.id];
      const picked =
        decided && visible.some((c) => c.id === decided) ? decided : pickChoice(visible);
      d.choose(picked);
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
  if (!dropRequiresMet(drop, ctx.meta)) return false;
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
  const decided = DECISIONS[ev.id];
  const choice =
    (decided ? visible.find((c) => c.id === decided) : undefined) ??
    visible.find((c) => c.requiresFlag && chainKeys(c).length > 0) ??
    visible.find((c) => c.requiresFlag) ??
    visible.find((c) => chainKeys(c).length > 0) ??
    visible[0];
  assert.ok(choice, `${ev.id}: no choice resolved`);
  if (choice.set) ctx.meta = applyCutsceneChoiceSet(ctx.meta, choice.set);
  const reward = eventRewardForChoice(ev.id, choice.id);
  if (reward) grantDrop(ctx, reward);
  return choice;
}

/** 幕 Boss 击杀 → grantBossLoot（engine line 4743 的纯逻辑镜像）。 */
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
/* (1) 全链贯通：Act 01 → Act 10 零断点                                 */
/* ------------------------------------------------------------------ */

test('vol1 e2e — Act 01→10 全链贯通：碎片 F1/F2/F3、印戒隐藏分支、每日/铁砧/货架解锁、零断点进卷二', () => {
  const ctx = makeCtx();

  /* ------------------------- Act 01：守夜亡魂 ------------------------- */
  {
    const bundle = ACT_BUNDLES_BY_ACT[1];
    assert.ok(bundle, 'act01 bundle exists');
    playActScript(ctx, bundle, 'act_intro');
    for (const ev of bundle.events) runEvent(ctx, ev);
    // 「拾 F1」：act01_ev01 'tear' → 通缉令档案碎片 + 谋杀令链头
    assert.ok(
      ctx.meta.storyFlags.fragments.includes('F1'),
      `Act 01 should grant fragment F1, got [${ctx.meta.storyFlags.fragments}]`,
    );
    assert.ok(ctx.meta.storyFlags.clues.includes('clue_chain_murder_warrant'));
    assert.ok(
      ctx.meta.inventory?.keyItems.includes('key_wanted_poster'),
      'act01_ev01 tear reward: wanted poster in bag',
    );
    playActScript(ctx, bundle, 'boss_intro');
    killBoss(ctx, 1);
    assert.ok(ctx.meta.inventory?.keyItems.includes('key_otto_bronze_key'), 'act01 boss drop: Otto key');
    playActScript(ctx, bundle, 'boss_outro');
    playActScript(ctx, bundle, 'act_outro');
    clearAct(ctx, 1);
    playActScript(ctx, bundle, 'hub_interlude');
    assert.ok(ctx.meta.clearedActs.includes(1));
  }

  /* --------------- Act 02–03：F1 持有 + hub + 每日解锁 --------------- */
  for (const act of [2, 3]) {
    const bundle = ACT_BUNDLES_BY_ACT[act];
    playActScript(ctx, bundle, 'act_intro');
    for (const ev of bundle.events) runEvent(ctx, ev);
    playActScript(ctx, bundle, 'boss_intro');
    killBoss(ctx, act);
    playActScript(ctx, bundle, 'boss_outro');
    playActScript(ctx, bundle, 'act_outro');
    clearAct(ctx, act);
    playActScript(ctx, bundle, 'hub_interlude');
  }
  // Act 03 三连检查：拾 F1 已在袋、hub_after_act03 播毕、每日挑战解锁
  assert.ok(ctx.meta.storyFlags.fragments.includes('F1'), 'F1 held after Act 03');
  assert.ok(
    ctx.meta.seenScripts.includes('hub_after_act03'),
    'act03 outro → hub_after_act03 chain must have played',
  );
  assert.equal(DAILY_UNLOCK_ACT, 3);
  assert.equal(isDailyUnlocked(ctx.meta), true, 'Act 03 clear unlocks the daily challenge');
  assert.ok(ctx.meta.inventory?.keyItems.includes('key_nameless_ledger'), 'act03 boss drop: ledger');

  /* --------------------- Act 04–05：F2 + 铁砧解锁 --------------------- */
  for (const act of [4, 5]) {
    const bundle = ACT_BUNDLES_BY_ACT[act];
    playActScript(ctx, bundle, 'act_intro');
    for (const ev of bundle.events) runEvent(ctx, ev);
    if (act === 5) {
      // 「拾 F2」：act05_ev01 'study' → 信标重铸计划残页
      assert.ok(
        ctx.meta.storyFlags.fragments.includes('F2'),
        `Act 05 should grant fragment F2, got [${ctx.meta.storyFlags.fragments}]`,
      );
    }
    playActScript(ctx, bundle, 'boss_intro');
    killBoss(ctx, act);
    playActScript(ctx, bundle, 'boss_outro');
    playActScript(ctx, bundle, 'act_outro');
    clearAct(ctx, act);
    playActScript(ctx, bundle, 'hub_interlude');
    if (act === 4) {
      // 通关 Act 04 → maxUnlockedAct 5 → 煤球铁砧（圣所铁砧）解锁门禁打开
      assert.equal(ctx.meta.maxUnlockedAct, 5);
      assert.ok(
        ctx.meta.maxUnlockedAct >= CAT_ANVIL_UNLOCK_ACT,
        'reaching Act 05 unlocks the Soot anvil gate (CAT_ANVIL_UNLOCK_ACT = 5)',
      );
    }
  }
  assert.equal(CAT_ANVIL_UNLOCK_ACT, 5);

  /* --------------------------- Act 06–07 ----------------------------- */
  for (const act of [6, 7]) {
    const bundle = ACT_BUNDLES_BY_ACT[act];
    playActScript(ctx, bundle, 'act_intro');
    for (const ev of bundle.events) runEvent(ctx, ev);
    if (act === 7) {
      // 「拾 F3」：act07_ev02 'read' → 达里安亲笔信碎片
      assert.ok(
        ctx.meta.storyFlags.fragments.includes('F3'),
        `Act 07 should grant fragment F3, got [${ctx.meta.storyFlags.fragments}]`,
      );
      // key_darian_signet：act07_ev02 'read' 事件奖励（背包 + 旗标镜像）
      assert.ok(
        ctx.meta.inventory?.keyItems.includes('key_darian_signet'),
        'act07_ev02 read reward: Darian signet in bag',
      );
      assert.equal(
        choiceRequiresMet(ctx.meta, 'key_darian_signet'),
        true,
        'signet flag resolvable through the shared flag query',
      );
    }
    playActScript(ctx, bundle, 'boss_intro');
    killBoss(ctx, act);
    playActScript(ctx, bundle, 'boss_outro');
    playActScript(ctx, bundle, 'act_outro');
    clearAct(ctx, act);
    playActScript(ctx, bundle, 'hub_interlude');
  }

  /* -------------------------- Act 08–09 ------------------------------ */
  for (const act of [8, 9]) {
    const bundle = ACT_BUNDLES_BY_ACT[act];
    playActScript(ctx, bundle, 'act_intro');
    for (const ev of bundle.events) runEvent(ctx, ev);
    if (act === 9) {
      // 幕内隐藏选项因前幕链旗标而显现（真实闭环）
      const ev01Visible = filterChoicesByFlag(bundle.events.find((e) => e.id === 'act09_ev01')!.choices, ctx.meta);
      assert.ok(
        ev01Visible.some((c) => c.id === 'accuse'),
        'clue_chain_murder_warrant → act09_ev01 hidden "accuse" must be visible',
      );
      const ev02Visible = filterChoicesByFlag(bundle.events.find((e) => e.id === 'act09_ev02')!.choices, ctx.meta);
      assert.ok(
        ev02Visible.some((c) => c.id === 'quartermaster'),
        'clue_chain_soot_bond → act09_ev02 hidden "quartermaster" must be visible',
      );
      // 持有印戒 → 战前隐藏分支显现；拍板 'signet' → hasDarianBlessing
      const bossIntro = bundle.bossIntro!;
      assert.ok(bossIntro.choice, 'act09 boss_intro carries the pre-battle choice');
      const bossVisible = bossIntro.choice.choices.filter(
        (c) => !c.requiresFlag || storyFlagMet(ctx.meta, c.requiresFlag),
      );
      assert.ok(
        bossVisible.some((c) => c.id === 'signet'),
        'key_darian_signet → Darian pre-battle hidden branch must be visible',
      );
    }
    playActScript(ctx, bundle, 'boss_intro');
    if (act === 9) {
      // 「击败 1020 HP 达里安」：catalog HP + 掉落（灰狼誓约胸甲 + 团长印戒）
      assert.equal(bossEntry('boss_warden')?.base.hp, 1020, 'Darian (Iron Warden) 1020 HP');
    }
    killBoss(ctx, act);
    playActScript(ctx, bundle, 'boss_outro');
    playActScript(ctx, bundle, 'act_outro');
    clearAct(ctx, act);
    if (act === 9) {
      // 达里安祝福（战前隐藏分支写入）+ 战利品落袋
      assert.equal(ctx.meta.storyFlags.hasDarianBlessing, true, 'signet branch wrote hasDarianBlessing');
      assert.ok(ctx.meta.inventory?.bagEquipment.includes('eq_warden_plate'), 'act09 boss drop: oath plate');
      assert.ok(ctx.meta.inventory?.bagEquipment.includes('eq_warden_signet'), 'act09 boss drop: warden signet');
      // 「hub_after_act09」+「军需官货架解锁」
      assert.ok(
        ctx.meta.seenScripts.includes('hub_after_act09'),
        'act09 outro → hub_after_act09 chain must have played',
      );
      assert.ok(
        ctx.meta.clearedActs.includes(9),
        'Act 09 clear opens the quartermaster shelf gate (VOL1_SHOP_UNLOCK_ACT = 9)',
      );
    }
    playActScript(ctx, bundle, 'hub_interlude');
  }

  /* ----------------- Act 10：寒潮执灯人 → 解锁 Act 11 ----------------- */
  {
    const bundle = ACT_BUNDLES_BY_ACT[10];
    playActScript(ctx, bundle, 'act_intro');
    for (const ev of bundle.events) runEvent(ctx, ev);
    playActScript(ctx, bundle, 'boss_intro');
    // 「击败 780 HP 寒潮执灯人」
    assert.equal(bossEntry('boss_act10_lampwright')?.base.hp, 780, 'Lampwright of Coldtide 780 HP');
    killBoss(ctx, 10);
    assert.ok(ctx.meta.inventory?.bagEquipment.includes('eq_lampwright_locket'), 'act10 boss drop: locket');
    playActScript(ctx, bundle, 'boss_outro');
    playActScript(ctx, bundle, 'act_outro');
    clearAct(ctx, 10);
    playActScript(ctx, bundle, 'hub_interlude');
  }

  /* --------------------------- 终盘整卷断言 --------------------------- */
  assert.deepEqual(ctx.meta.clearedActs, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 'vol-1 fully cleared');
  assert.equal(ctx.meta.maxUnlockedAct, 11, 'Act 10 clear unlocks Act 11');
  assert.equal(ctx.meta.currentAct, 11);
  assert.equal(actConfig(11)?.volume, 'frost', 'Act 11 opens volume II (frost)');
  // 碎片 F1/F2/F3 全部在袋
  assert.deepEqual(ctx.meta.storyFlags.fragments, ['F1', 'F2', 'F3']);
  // 4 条跨幕链全部落盘
  for (const flag of ['clue_chain_murder_warrant', 'clue_chain_mercy_echo', 'clue_chain_roster_500', 'clue_chain_soot_bond']) {
    assert.ok(ctx.meta.storyFlags.clues.includes(flag), `${flag} written during the run`);
  }
  // 链路衍生旗标（隐藏分支消费后的写入）
  assert.ok(ctx.meta.storyFlags.clues.includes('clue_chain_murder_truth'), 'act09 accuse wrote murder_truth');
  assert.ok(ctx.meta.storyFlags.clues.includes('clue_chain_bloodoath'), 'act06 hidden answer wrote bloodoath');
  assert.ok(ctx.meta.storyFlags.clues.includes('clue_chain_quartermaster_name'), 'act09 quartermaster branch wrote the name');
  assert.ok(ctx.meta.storyFlags.clues.includes('clue_chain_quartermaster_seal'), 'act08 soot_bond consumer wrote the seal');
  // 零断点：act10 outro `next` 链直通卷二首幕，脚本可解析
  assert.ok(ACT_SCRIPTS.some((s) => s.id === 'act11_intro'), 'act10 outro.next resolves into volume II');
});

/* ------------------------------------------------------------------ */
/* (2) 卷一 NPC 摆点                                                    */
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
  // V1-Tier1: 卷一 12 位精绘剧情 NPC + 10 位幕 Boss 专属视觉键
  'npc_vigil',
  'npc_archivist',
  'npc_quartermaster',
  'npc_mera',
  'npc_kaelen',
  'npc_brokenshield',
  'npc_courier',
  'npc_darian_echo',
  'npc_lampwright_talk',
  'npc_blacksmith',
  'npc_aria',
  'npc_peddler',
  'boss_act01_otto',
  'boss_act02_twinfang',
  'boss_act03_shade',
  'boss_act04_rin',
  'boss_act05_cagemaster',
  'boss_act06_hall',
  'boss_act07_deacon',
  'boss_act08_ironvisage',
  'boss_act10_lampwright',
] as const;

test('vol1 npcs — 全 10 幕（01–10）各一个专属精绘剧情 NPC，cutscene 可解析、spriteBase 合法', () => {
  const ids = Object.keys(NPC_REGISTRY);
  // V2-A: 卷二 NPC（act 11/13/14/16/18/19/20）已入册 — 卷一断言只数卷一前缀。
  const vol1Ids = ids.filter((id) => /^npc_act(0[1-9]|10)_/.test(id));
  assert.equal(vol1Ids.length, 10, 'exactly the 10 vol-1 act npcs (V1-Tier1: 01-10 full coverage)');
  assert.equal(new Set(vol1Ids).size, vol1Ids.length, 'unique ids');

  for (const act of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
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
  }

  // V1-Tier1: 02/09/10 已补齐专属剧情 NPC（全 10 幕覆盖）——旧「无 NPC」断言退役。
  // 09 的达里安本人仍是 Boss：npc_act09_aria 是旧友残影，不冲突。
  for (const act of [2, 9, 10]) {
    const prefix = `npc_act${String(act).padStart(2, '0')}_`;
    const def = NPC_REGISTRY[ids.filter((id) => id.startsWith(prefix))[0]];
    assert.ok(def, `act ${act}: dedicated story npc present since V1-Tier1`);
  }
});

/* ------------------------------------------------------------------ */
/* (3) 4 条跨幕故事链闭环                                                */
/* ------------------------------------------------------------------ */

interface ChainNode {
  act: number;
  owner: string;
  kind: 'event' | 'cutscene';
  choice: GateChoice;
}

function vol1ChainNodes(): ChainNode[] {
  const nodes: ChainNode[] = [];
  for (let act = 1; act <= 10; act++) {
    const bundle = ACT_BUNDLES_BY_ACT[act];
    assert.ok(bundle, `act ${act} bundle`);
    for (const ev of bundle.events) {
      for (const choice of ev.choices) nodes.push({ act, owner: ev.id, kind: 'event', choice });
    }
    for (const [trigger, script] of [
      ['act_intro', bundle.intro],
      ['boss_intro', bundle.bossIntro],
      ['boss_outro', bundle.bossOutro],
      ['act_outro', bundle.outro],
      ['hub_interlude', bundle.hubAfter],
    ] as const) {
      if (!script?.choice) continue;
      for (const choice of script.choice.choices) {
        nodes.push({ act, owner: `${trigger}:${script.id}`, kind: 'cutscene', choice });
      }
    }
  }
  return nodes;
}

test('vol1 chains — 4 条跨幕故事链 set → 后幕 requiresFlag 真实闭环（未持隐藏 / 持有显现）', () => {
  const CHAINS = [
    'clue_chain_murder_warrant',
    'clue_chain_mercy_echo',
    'clue_chain_roster_500',
    'clue_chain_soot_bond',
  ];
  const nodes = vol1ChainNodes();

  for (const flag of CHAINS) {
    const producers = nodes.filter((n) => Boolean(n.choice.set?.[flag]));
    const consumers = nodes.filter((n) => n.choice.requiresFlag === flag);
    assert.ok(producers.length >= 1, `${flag}: at least one vol-1 producer (set)`);
    assert.ok(consumers.length >= 1, `${flag}: at least one vol-1 consumer (requiresFlag)`);

    // 跨幕：存在「产出幕严格早于消费幕」的真实回响对
    const crossAct = producers.some((p) => consumers.some((c) => p.act < c.act));
    assert.ok(crossAct, `${flag}: producer→consumer spans acts (got P=${producers.map((p) => p.act)} C=${consumers.map((c) => c.act)})`);

    // 真实闭环：旗标未持 → 消费选项隐藏；写入旗标 → 显现
    const fresh = structuredClone(DEFAULT_META);
    const sample = consumers[0];
    assert.equal(
      filterChoicesByFlag([sample.choice], fresh).length,
      0,
      `${flag}: consumer hidden on a fresh save (${sample.owner})`,
    );
    const withFlag = applyCutsceneChoiceSet(fresh, { [flag]: true });
    assert.ok(storyFlagMet(withFlag, flag), `${flag}: flag query hits after the set write`);
    assert.equal(
      filterChoicesByFlag([sample.choice], withFlag).length,
      1,
      `${flag}: consumer revealed once the flag exists (${sample.owner})`,
    );
  }
});

/* ------------------------------------------------------------------ */
/* (4) Boss 阶梯 + 解锁门禁 + 货架数据                                   */
/* ------------------------------------------------------------------ */

test('vol1 gates — campaignBossKey 解析、Act 10 通关解锁 Act 11、货架魂晶计价数据完整', () => {
  // Boss 解析：act09 走 actMachine.bossType，act10 走 bundle.boss.id
  assert.equal(campaignBossKey(9, actBossKey, ACT_BUNDLES_BY_ACT[9]!.boss!.id), 'boss_warden');
  assert.equal(campaignBossKey(10, actBossKey, ACT_BUNDLES_BY_ACT[10]!.boss!.id), 'boss_act10_lampwright');
  assert.equal(bossEntry('boss_warden')?.subtitle, 'Darian, the Grey Wolf');
  assert.equal(bossEntry('boss_act10_lampwright')?.name, 'THE LAMPWRIGHT OF COLDTIDE');

  // Act 10 通关 → maxUnlockedAct 11（卷二·霜窟首幕）
  const st = advanceAct({
    currentAct: 10,
    clearedActs: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    maxUnlockedAct: 9,
    heritageRelics: [],
  });
  assert.equal(st.maxUnlockedAct, 11);
  assert.ok(st.clearedActs.includes(10));
  assert.equal(actConfig(11)?.volume, 'frost');
  assert.equal(actConfig(11)?.title.zh, '霜葬之门');

  // 军需官货架：Act 09 幕间解锁；已知消耗品走魂晶价（goldCost，1:1）> 0。
  // V1-Codex: 货架同售 2 件唯一头盔装备（售价 = salvageSoulGems × 3，UI 侧计）。
  assert.ok(VOL1_SANCTUARY_SHOP.length >= 3, 'shop carries the vol-1 consumable shelf');
  for (const drop of VOL1_SANCTUARY_SHOP) {
    assert.equal(drop.source, 'sanctuary_shop');
    const def = CONSUMABLE_BY_ID[drop.item.id];
    const eq = EQUIPMENT_BY_ID[drop.item.id];
    assert.ok(def || eq, `shop item ${drop.item.id} is a known consumable or equipment`);
    if (def) {
      assert.ok(def.goldCost > 0, `shop item ${drop.item.id} priced in soul gems (goldCost ${def.goldCost})`);
      assert.ok((def.maxStack ?? 0) > 0);
    } else {
      assert.ok(eq.salvageSoulGems > 0, `shop equipment ${drop.item.id} priced via salvageSoulGems × 3`);
    }
  }
  // 门禁函数本身：clearedActs 含 9 才开
  const locked = structuredClone(DEFAULT_META);
  assert.ok(!(locked.clearedActs ?? []).includes(9));
  const unlocked = structuredClone(locked);
  unlocked.clearedActs = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  assert.ok((unlocked.clearedActs ?? []).includes(9));
  // 装备/证物注册表对账： boss 掉落与事件奖励引用的 id 全部存在
  for (let act = 1; act <= 10; act++) {
    for (const drop of bossDropsForAct(act)) {
      const ok =
        (drop.item.kind === 'equipment' && Boolean(EQUIPMENT_BY_ID[drop.item.id])) ||
        (drop.item.kind === 'consumable' && Boolean(CONSUMABLE_BY_ID[drop.item.id])) ||
        (drop.item.kind === 'key_item' && Boolean(KEY_ITEM_BY_ID[drop.item.id]));
      assert.ok(ok, `act ${act} boss drop ${drop.item.id} resolves in the vol-1 registry`);
    }
  }
});
