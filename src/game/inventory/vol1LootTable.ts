/**
 * IRONCRYPT — 卷一「石墓卷」掉落 / 获取表（M3-C · 批 5 · jackey）。
 *
 * 设计契约（bigger 派单 · 并行批 5 · 第 2 项）：
 *   把第一卷 **18 件装备 / 5 种消耗品 / 6 件关键证物** 明确映射到
 *   **Act 01–10** 的具体落点，供 work1 的 V1-B 接线**直接查表发掉落**。
 *
 * 落点四类（`LootSourceKind`）：
 *   - `boss_guaranteed`  幕 Boss 必掉（每幕 1–2 件，保证「打boss有回报」）
 *   - `elite_pool`       精英怪概率池（带权重，引擎按权重抽 1 件）
 *   - `event_room`       事件房奖励（精确到 `eventId` + `choiceId`，与
 *                         `src/game/story/acts/actNN.ts` 的选项一一对应）
 *   - `sanctuary_shop`   圣所军械库货架（Act 09 幕间解锁，售价取
 *                         `ConsumableDef.goldCost`，此处不重复写价）
 *
 * 旗标契约（**引擎侧 V1-B 必读**）：
 *   1. `key_item` 落点带 `grantFlag`（= `KeyItemDef.storyFlagKey`）。
 *      拿到证物时，把该键写入 **`meta.storyFlags.clues[]`**（通用旗标袋，
 *      字符串数组）——不要写进 `fragments[]`。
 *      这样 `cutscene/director.ts` 的 `choiceRequiresMet` 兜底分支
 *      （`fragments.includes(f) || clues.includes(f)`）就能命中，
 *      **不需要改引擎**。
 *   2. `event_room` 落点带 `requiresFlag` 时，只有玩家已持有该旗标
 *      才发放（例如 Act 07 的誓约石板封蜡需要 Act 06 的血誓残盾链）。
 *   3. 事件房选项写入的旗标键一律以 `clue_` 开头（`clue_chain_*` 是
 *      跨幕故事链），这样 `applyCutsceneChoiceSet` 的 `clue_*` 分支
 *      原生就能落盘。
 *
 * 数值不在本表：**所有装备效果走 `BuildModifier[]` → `BuildManager.rebuild()`**，
 * 钳制沿用既有 `BUILD_CAPS`；消耗品效果由引擎在既有挂载点执行。本表只回答
 * 「什么时候、哪里、掉什么」。
 *
 * Not part of this file: 概率掉落的 roll 实现 / 掉落动画 / 存档序列化
 * —— 属于引擎层（work1）。
 */

import type { LocalizedText } from '../story/types';

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

/** 掉落来源种类。 */
export type LootSourceKind =
  /** 幕 Boss 必掉 */
  | 'boss_guaranteed'
  /** 精英怪概率池 */
  | 'elite_pool'
  /** 事件房奖励 */
  | 'event_room'
  /** 圣所军械库货架 */
  | 'sanctuary_shop';

/** 掉落物类别。 */
export type LootKind = 'equipment' | 'consumable' | 'key_item';

/** 一件掉落物。 */
export interface LootItem {
  kind: LootKind;
  /** 装备 / 消耗品 / 证物 id（对应 `vol1Items.ts` 的定义 id）。 */
  id: string;
  /** 数量（默认 1）。 */
  count?: number;
}

/** 一条掉落规则。 */
export interface LootDrop {
  source: LootSourceKind;
  /** 落点所在幕号（1..10）。 */
  act: number;
  item: LootItem;
  /** `elite_pool` 权重（相对值，越大越常见）。 */
  weight?: number;
  /** `event_room`：来源事件 id（`actNN_evNN`）。 */
  eventId?: string;
  /** `event_room`：来源选项 id（对应选项 `id`）。 */
  choiceId?: string;
  /**
   * 发放前置旗标（可选）。
   * - `event_room`：该选项本身就是隐藏选项，门禁写在选项的 `requiresFlag` 上，
   *   这里再写一遍是为了让引擎**不查故事数据也能只靠本表**过滤。
   * - `elite_pool`：概率池条目级门禁（例如只有走完血誓链才可能掉誓约套）。
   */
  requiresFlag?: string;
  /**
   * 拿到后写入的剧情旗标键（仅 `key_item` 用，= `KeyItemDef.storyFlagKey`）。
   * 引擎侧写入 `meta.storyFlags.clues[]`。
   */
  grantFlag?: string;
  /** 双语备注（掉落说明 / 玩法提示，给引擎做 toast 或图鉴文案）。 */
  note?: LocalizedText;
}

/* ------------------------------------------------------------------ */
/* 幕 Boss 必掉（Act 01–10）                                           */
/* ------------------------------------------------------------------ */

/**
 * 每幕 Boss 的固定掉落。
 *
 * 剧情锚点（与 `src/game/boss/bossCatalog.ts` 的 Boss 名对应）：
 *   Act 01 门枢守卫·奥托 → 断齿铜钥（证物）——铁墓之门的钥匙
 *   Act 02 双牙           → 北境兽牙坠（旅人套 2 件）
 *   Act 03 无名者         → 无名者名册残页（证物）+ 护盾充能剂
 *   Act 04 凛             → 净化骑士碎徽（凯伦旧部的东西）
 *   Act 05 笼主           → 道廷净化密令（证物）+ 锈蚀开锁器
 *   Act 06 毁誓者·霍尔     → 誓约胫甲（誓约套 1 件）
 *   Act 07 缄默执事       → 誓约石板封蜡（誓约套 2 件）
 *   Act 08 铁面守墓人     → 残盾的独臂肩甲
 *   Act 09 铁壁守墓人·达里安 → 灰狼誓约胸甲 + 灰狼团长印戒（誓约套 3 件）
 *   Act 10 寒潮执灯人     → 执灯人霜纹坠 + 寒霜附魔油 ×2
 */
export const VOL1_BOSS_DROPS: Record<number, LootDrop[]> = {
  1: [
    {
      source: 'boss_guaranteed',
      act: 1,
      item: { kind: 'key_item', id: 'key_otto_bronze_key' },
      grantFlag: 'key_otto_bronze',
      note: {
        zh: '奥托的铜钥在锁芯里断了。它认得你，也认得那扇门。',
        en: 'Otto\'s key snapped in the lock core. It knows you, and it knows that door.',
      },
    },
    {
      source: 'boss_guaranteed',
      act: 1,
      item: { kind: 'consumable', id: 'cons_shield_cell', count: 2 },
      note: {
        zh: '门枢守卫留下的守备补给。',
        en: 'Gatewarden\'s standing supplies.',
      },
    },
  ],
  2: [
    {
      source: 'boss_guaranteed',
      act: 2,
      item: { kind: 'equipment', id: 'eq_wanderer_pendant' },
      note: {
        zh: '双牙的獠牙穿成坠子——旅人套第 2 件。',
        en: 'Twinfang\'s tooth, strung into a pendant — second piece of the Wanderer set.',
      },
    },
  ],
  3: [
    {
      source: 'boss_guaranteed',
      act: 3,
      item: { kind: 'key_item', id: 'key_nameless_ledger' },
      grantFlag: 'clue_nameless_ledger',
      note: {
        zh: '编号一路排到五百，名字的位置全是凿痕。',
        en: 'Numbered to five hundred; where the names should be, only gouged stone.',
      },
    },
    {
      source: 'boss_guaranteed',
      act: 3,
      item: { kind: 'consumable', id: 'cons_shield_cell', count: 2 },
    },
  ],
  4: [
    {
      source: 'boss_guaranteed',
      act: 4,
      item: { kind: 'equipment', id: 'eq_kaelen_insignia' },
      note: {
        zh: '净袍的碎徽。凯伦当年也是这套铠甲。',
        en: 'A broken Purifier insignia. Kaelen wore the same armour once.',
      },
    },
    {
      source: 'boss_guaranteed',
      act: 4,
      item: { kind: 'equipment', id: 'eq_cinder_hood' },
      note: {
        zh: '灰烬巡墓兜帽——凛在灰堆间替死者收殓时戴的粗呢帽。北境旅人套头盔件。',
        en: 'The Cinder Barrow Hood — the felt hood Kaelen wears gathering the dead between the ash heaps. Helm piece of the North Wanderer set.',
      },
    },
  ],
  5: [
    {
      source: 'boss_guaranteed',
      act: 5,
      item: { kind: 'key_item', id: 'key_synod_sealed_order' },
      grantFlag: 'clue_synod_order',
      note: {
        zh: '落款不属于任何一位在册的大祭司。',
        en: 'Signed in a hand that belongs to no high priest on record.',
      },
    },
    {
      source: 'boss_guaranteed',
      act: 5,
      item: { kind: 'consumable', id: 'cons_rust_lockpick', count: 1 },
    },
  ],
  6: [
    {
      source: 'boss_guaranteed',
      act: 6,
      item: { kind: 'equipment', id: 'eq_warden_greaves' },
      note: {
        zh: '毁誓者的胫甲。誓约套第 1 件。',
        en: 'The Oathbreaker\'s greaves. First piece of the Warden Oath set.',
      },
    },
    {
      source: 'boss_guaranteed',
      act: 6,
      item: { kind: 'equipment', id: 'eq_warden_helm' },
      note: {
        zh: '灰狼誓约铁盔——盔沿内侧刻着「先数人头，再开门。」誓约套头盔件。',
        en: 'The Gray Wolf Oath Helm — "Count the heads, then open the door," cut into the inner band. Helm piece of the Warden Oath set.',
      },
    },
  ],
  7: [
    {
      source: 'boss_guaranteed',
      act: 7,
      item: { kind: 'equipment', id: 'eq_oathstone_seal' },
      note: {
        zh: '誓约石板的封蜡。缄默执事到死都没松手。',
        en: 'The wax sealing the oathstone. The Deacon never let it go.',
      },
    },
  ],
  8: [
    {
      source: 'boss_guaranteed',
      act: 8,
      item: { kind: 'equipment', id: 'eq_rowan_pauldron' },
      note: {
        zh: '残盾的独臂肩甲——铁面守墓人戴的是它的孪生兄弟。',
        en: 'Rowan\'s one-armed pauldron — the Iron Visage wears its twin.',
      },
    },
  ],
  9: [
    {
      source: 'boss_guaranteed',
      act: 9,
      item: { kind: 'equipment', id: 'eq_warden_plate' },
      note: {
        zh: '编号 001 的制式胸甲，牌子上写着「未归还」。誓约套第 2 件。',
        en: 'Standard-issue plate, tag 001: "NOT RETURNED." Second piece of the Oath set.',
      },
    },
    {
      source: 'boss_guaranteed',
      act: 9,
      item: { kind: 'equipment', id: 'eq_warden_signet' },
      note: {
        zh: '达里安的血誓徽记。誓约套第 3 件，集齐即「灰狼的庇护」。',
        en: 'Darian\'s blood-oath medallion. Third piece of the Oath set — the Gray Wolf\'s Ward.',
      },
    },
  ],
  10: [
    {
      source: 'boss_guaranteed',
      act: 10,
      item: { kind: 'equipment', id: 'eq_lampwright_locket' },
      note: {
        zh: '执灯人把霜纹坠丢给你：「拿着，别让火灭在我手里就行。」',
        en: 'The Lampwright tosses you the locket: "Take it. Just don\'t let the flame die in my hands."',
      },
    },
    {
      source: 'boss_guaranteed',
      act: 10,
      item: { kind: 'consumable', id: 'cons_frost_oil', count: 2 },
    },
  ],
};

/* ------------------------------------------------------------------ */
/* 精英怪概率池（Act 01–10）                                           */
/* ------------------------------------------------------------------ */

/**
 * 精英怪概率池：引擎按 `weight` 抽 1 件（建议再叠加一个「不掉落」的空位权重）。
 *
 * 早期幕偏消耗品与低级装备，后期幕偏附魔油 / 开锁器；10 幕不放套装件，
 * 保证套装必须靠 Boss 与事件房拿到（收集感）。
 */
export const VOL1_ELITE_POOLS: Record<number, LootDrop[]> = {
  1: [
    { source: 'elite_pool', act: 1, item: { kind: 'equipment', id: 'eq_march_boots' }, weight: 25 },
    { source: 'elite_pool', act: 1, item: { kind: 'equipment', id: 'eq_iron_sallet' }, weight: 15 },
    { source: 'elite_pool', act: 1, item: { kind: 'equipment', id: 'eq_recruit_brigandine' }, weight: 15 },
    { source: 'elite_pool', act: 1, item: { kind: 'consumable', id: 'cons_crimson_vial' }, weight: 30 },
    { source: 'elite_pool', act: 1, item: { kind: 'consumable', id: 'cons_shield_cell' }, weight: 25 },
    { source: 'elite_pool', act: 1, item: { kind: 'consumable', id: 'cons_rust_lockpick' }, weight: 10 },
  ],
  2: [
    { source: 'elite_pool', act: 2, item: { kind: 'equipment', id: 'eq_whetstone_ring' }, weight: 20 },
    { source: 'elite_pool', act: 2, item: { kind: 'equipment', id: 'eq_iron_sallet' }, weight: 15 },
    { source: 'elite_pool', act: 2, item: { kind: 'equipment', id: 'eq_recruit_brigandine' }, weight: 15 },
    { source: 'elite_pool', act: 2, item: { kind: 'consumable', id: 'cons_crimson_vial' }, weight: 25 },
    { source: 'elite_pool', act: 2, item: { kind: 'consumable', id: 'cons_ash_oil' }, weight: 20 },
    { source: 'elite_pool', act: 2, item: { kind: 'consumable', id: 'cons_frost_oil' }, weight: 15 },
    { source: 'elite_pool', act: 2, item: { kind: 'consumable', id: 'cons_shield_cell' }, weight: 15 },
  ],
  3: [
    { source: 'elite_pool', act: 3, item: { kind: 'equipment', id: 'eq_wanderer_leathers' }, weight: 20 },
    { source: 'elite_pool', act: 3, item: { kind: 'equipment', id: 'eq_iron_sallet' }, weight: 15 },
    { source: 'elite_pool', act: 3, item: { kind: 'equipment', id: 'eq_recruit_brigandine' }, weight: 15 },
    { source: 'elite_pool', act: 3, item: { kind: 'consumable', id: 'cons_crimson_vial' }, weight: 30 },
    { source: 'elite_pool', act: 3, item: { kind: 'consumable', id: 'cons_shield_cell' }, weight: 25 },
    { source: 'elite_pool', act: 3, item: { kind: 'consumable', id: 'cons_ash_oil' }, weight: 20 },
  ],
  4: [
    { source: 'elite_pool', act: 4, item: { kind: 'equipment', id: 'eq_march_boots' }, weight: 20 },
    { source: 'elite_pool', act: 4, item: { kind: 'equipment', id: 'eq_cinder_hood' }, weight: 12 },
    { source: 'elite_pool', act: 4, item: { kind: 'consumable', id: 'cons_crimson_vial' }, weight: 30 },
    { source: 'elite_pool', act: 4, item: { kind: 'consumable', id: 'cons_ash_oil' }, weight: 20 },
    { source: 'elite_pool', act: 4, item: { kind: 'consumable', id: 'cons_rust_lockpick' }, weight: 15 },
  ],
  5: [
    { source: 'elite_pool', act: 5, item: { kind: 'equipment', id: 'eq_whetstone_ring' }, weight: 18 },
    { source: 'elite_pool', act: 5, item: { kind: 'equipment', id: 'eq_cinder_hood' }, weight: 12 },
    { source: 'elite_pool', act: 5, item: { kind: 'consumable', id: 'cons_frost_oil' }, weight: 20 },
    { source: 'elite_pool', act: 5, item: { kind: 'consumable', id: 'cons_rust_lockpick' }, weight: 20 },
    { source: 'elite_pool', act: 5, item: { kind: 'consumable', id: 'cons_crimson_vial' }, weight: 25 },
    { source: 'elite_pool', act: 5, item: { kind: 'consumable', id: 'cons_shield_cell' }, weight: 20 },
  ],
  6: [
    { source: 'elite_pool', act: 6, item: { kind: 'equipment', id: 'eq_wanderer_leathers' }, weight: 18 },
    { source: 'elite_pool', act: 6, item: { kind: 'equipment', id: 'eq_whetstone_ring' }, weight: 12 },
    { source: 'elite_pool', act: 6, item: { kind: 'equipment', id: 'eq_cinder_hood' }, weight: 12 },
    { source: 'elite_pool', act: 6, item: { kind: 'consumable', id: 'cons_crimson_vial' }, weight: 25 },
    { source: 'elite_pool', act: 6, item: { kind: 'consumable', id: 'cons_shield_cell' }, weight: 25 },
    { source: 'elite_pool', act: 6, item: { kind: 'consumable', id: 'cons_ash_oil' }, weight: 20 },
  ],
  7: [
    { source: 'elite_pool', act: 7, item: { kind: 'equipment', id: 'eq_whetstone_ring' }, weight: 15 },
    { source: 'elite_pool', act: 7, item: { kind: 'equipment', id: 'eq_warden_helm' }, weight: 10 },
    { source: 'elite_pool', act: 7, item: { kind: 'consumable', id: 'cons_frost_oil' }, weight: 20 },
    { source: 'elite_pool', act: 7, item: { kind: 'consumable', id: 'cons_crimson_vial' }, weight: 25 },
    { source: 'elite_pool', act: 7, item: { kind: 'consumable', id: 'cons_shield_cell' }, weight: 25 },
    { source: 'elite_pool', act: 7, item: { kind: 'consumable', id: 'cons_ash_oil' }, weight: 15 },
  ],
  8: [
    { source: 'elite_pool', act: 8, item: { kind: 'equipment', id: 'eq_march_boots' }, weight: 15 },
    { source: 'elite_pool', act: 8, item: { kind: 'equipment', id: 'eq_warden_helm' }, weight: 10 },
    { source: 'elite_pool', act: 8, item: { kind: 'consumable', id: 'cons_frost_oil' }, weight: 25 },
    { source: 'elite_pool', act: 8, item: { kind: 'consumable', id: 'cons_ash_oil' }, weight: 25 },
    { source: 'elite_pool', act: 8, item: { kind: 'consumable', id: 'cons_rust_lockpick' }, weight: 20 },
    { source: 'elite_pool', act: 8, item: { kind: 'consumable', id: 'cons_crimson_vial' }, weight: 15 },
  ],
  9: [
    { source: 'elite_pool', act: 9, item: { kind: 'equipment', id: 'eq_warden_helm' }, weight: 10 },
    { source: 'elite_pool', act: 9, item: { kind: 'consumable', id: 'cons_crimson_vial' }, weight: 30 },
    { source: 'elite_pool', act: 9, item: { kind: 'consumable', id: 'cons_shield_cell' }, weight: 30 },
    { source: 'elite_pool', act: 9, item: { kind: 'consumable', id: 'cons_ash_oil' }, weight: 20 },
    { source: 'elite_pool', act: 9, item: { kind: 'consumable', id: 'cons_frost_oil' }, weight: 20 },
  ],
  10: [
    { source: 'elite_pool', act: 10, item: { kind: 'consumable', id: 'cons_frost_oil' }, weight: 30 },
    { source: 'elite_pool', act: 10, item: { kind: 'consumable', id: 'cons_ash_oil' }, weight: 30 },
    { source: 'elite_pool', act: 10, item: { kind: 'consumable', id: 'cons_rust_lockpick' }, weight: 20 },
    { source: 'elite_pool', act: 10, item: { kind: 'consumable', id: 'cons_crimson_vial' }, weight: 20 },
  ],
};

/* ------------------------------------------------------------------ */
/* 事件房奖励（与 actNN.ts 的选项一一对应）                            */
/* ------------------------------------------------------------------ */

/**
 * 事件房奖励。
 *
 * `eventId` / `choiceId` **必须**与 `src/game/story/acts/actNN.ts` 里的
 * 事件 id 与选项 id 完全一致，引擎按「玩家选了哪个选项」发奖。
 *
 * 隐藏选项（`requiresFlag`）的奖励只在旗标满足时发放；旗标由前面的幕写入，
 * 形成跨幕回响链。
 */
export const VOL1_EVENT_REWARDS: LootDrop[] = [
  {
    source: 'event_room',
    act: 1,
    eventId: 'act01_ev01',
    choiceId: 'tear',
    item: { kind: 'key_item', id: 'key_wanted_poster' },
    grantFlag: 'clue_wanted_poster',
    note: {
      zh: '通缉令 + 背面的火漆残片。与 Act 03 / Act 04 的火漆拼合才读得出完整印记。',
      en: 'The warrant and the wax fragment on its back. Only joined with Act 03 / Act 04 does the seal read whole.',
    },
  },
  {
    source: 'event_room',
    act: 1,
    eventId: 'act01_ev02',
    choiceId: 'salvage',
    item: { kind: 'equipment', id: 'eq_wanderer_cloak' },
    note: {
      zh: '上一个旅人留下的旧斗篷。旅人套第 1 件。',
      en: 'The old cloak of the last traveler on this road. First piece of the Wanderer set.',
    },
  },
  {
    source: 'event_room',
    act: 2,
    eventId: 'act02_ev01',
    choiceId: 'take',
    item: { kind: 'consumable', id: 'cons_crimson_vial', count: 2 },
  },
  {
    source: 'event_room',
    act: 3,
    eventId: 'act03_ev02',
    choiceId: 'search',
    item: { kind: 'equipment', id: 'eq_tally_tag' },
    note: {
      zh: '旧军需官的账册铜牌——和 Act 09 供台下的另一半是同一枚。',
      en: 'The old quartermaster\'s tally — the other half lies under the Act 09 offering table.',
    },
  },
  {
    source: 'event_room',
    act: 3,
    eventId: 'act03_ev03',
    choiceId: 'light',
    item: { kind: 'consumable', id: 'cons_shield_cell', count: 1 },
  },
  {
    source: 'event_room',
    act: 4,
    eventId: 'act04_ev03',
    choiceId: 'ammo',
    item: { kind: 'consumable', id: 'cons_rust_lockpick', count: 1 },
  },
  {
    source: 'event_room',
    act: 5,
    eventId: 'act05_ev01',
    choiceId: 'loot',
    item: { kind: 'equipment', id: 'eq_otto_tooth' },
    note: {
      zh: '囚笼空槽里的半截断齿铜钥——和奥托那把同款。',
      en: 'Half a broken-tooth key from the cage socket — the same lock as Otto\'s.',
    },
  },
  {
    source: 'event_room',
    act: 5,
    eventId: 'act05_ev02',
    choiceId: 'read',
    item: { kind: 'consumable', id: 'cons_crimson_vial', count: 2 },
  },
  {
    source: 'event_room',
    act: 6,
    eventId: 'act06_ev03',
    choiceId: 'break',
    item: { kind: 'key_item', id: 'key_bloodoath_shard' },
    grantFlag: 'clue_bloodoath',
    note: {
      zh: '五百人血誓残盾。盾缘上刻满名字，刻在两种命令之间。',
      en: 'The Shield-Shard of the Five Hundred Oath, its rim carved with names, between two orders.',
    },
  },
  {
    source: 'event_room',
    act: 6,
    eventId: 'act06_ev01',
    choiceId: 'answer',
    requiresFlag: 'clue_chain_mercy_echo',
    item: { kind: 'consumable', id: 'cons_crimson_vial', count: 2 },
    note: {
      zh: '隐藏选项：隔着门缝回一声「我在」，门闩松一寸。',
      en: 'Hidden: answer "I am here" through the gap, and the bar gives by an inch.',
    },
  },
  {
    source: 'event_room',
    act: 7,
    eventId: 'act07_ev02',
    choiceId: 'read',
    item: { kind: 'key_item', id: 'key_darian_signet' },
    grantFlag: 'key_darian_signet',
    note: {
      zh: '达里安的印戒。**Act 09 战前隐藏对白分支的唯一门禁**——持有它，「灰狼未归」的对质才会显现。',
      en: 'Darian\'s signet — the one and only gate for the Act 09 pre-battle hidden branch.',
    },
  },
  {
    source: 'event_room',
    act: 7,
    eventId: 'act07_ev02',
    choiceId: 'altar',
    requiresFlag: 'clue_chain_bloodoath',
    item: { kind: 'consumable', id: 'cons_frost_oil', count: 2 },
    note: {
      zh: '隐藏选项：把血誓残盾嵌进祭台凹槽，誓约石板的封蜡显形。',
      en: 'Hidden: seat the shield-shard in the altar socket and the oathstone wax shows itself.',
    },
  },
  {
    source: 'event_room',
    act: 8,
    eventId: 'act08_ev01',
    choiceId: 'tally',
    requiresFlag: 'clue_chain_soot_bond',
    item: { kind: 'consumable', id: 'cons_rust_lockpick', count: 2 },
    note: {
      zh: '隐藏选项：煤球从盾底拖出旧账册——守门的人与下令封门的人是同一个。',
      en: 'Hidden: Soot drags out the tally-book — the gatekeeper and the man who sealed the gate are one.',
    },
  },
  {
    source: 'event_room',
    act: 9,
    eventId: 'act09_ev01',
    choiceId: 'accuse',
    requiresFlag: 'clue_chain_murder_warrant',
    item: { kind: 'consumable', id: 'cons_crimson_vial', count: 3 },
    note: {
      zh: '隐藏选项：把三年的证据摆出来，内殿的五百个声音替你作证。',
      en: 'Hidden: lay out three years of evidence, and five hundred voices testify for you.',
    },
  },
  {
    source: 'event_room',
    act: 9,
    eventId: 'act09_ev02',
    choiceId: 'quartermaster',
    requiresFlag: 'clue_chain_soot_bond',
    item: { kind: 'consumable', id: 'cons_shield_cell', count: 2 },
    note: {
      zh: '隐藏选项：两半铜牌合上，军需官索恩的名字浮出来。',
      en: 'Hidden: the two halves fit, and the quartermaster\'s name — Thorne — surfaces.',
    },
  },
  {
    source: 'event_room',
    act: 10,
    eventId: 'act10_ev01',
    choiceId: 'silence',
    requiresFlag: 'clue_chain_mercy_echo',
    item: { kind: 'consumable', id: 'cons_frost_oil', count: 2 },
    note: {
      zh: '隐藏选项：按冰下那个手势不出声，霜窟用骑士的老节奏回你。',
      en: 'Hidden: obey the sign under the ice, and the cold answers with the old Warden rhythm.',
    },
  },
  {
    source: 'event_room',
    act: 10,
    eventId: 'act10_ev02',
    choiceId: 'lamp',
    requiresFlag: 'clue_chain_mercy_echo',
    item: { kind: 'consumable', id: 'cons_ash_oil', count: 2 },
    note: {
      zh: '隐藏选项：执灯人记得你点过的每一盏灯。',
      en: 'Hidden: the Lampwright remembers every lamp you have lit.',
    },
  },
];

/* ------------------------------------------------------------------ */
/* 圣所军械库（Act 09 幕间解锁）                                       */
/* ------------------------------------------------------------------ */

/**
 * 圣所军械库货架：5 种消耗品 + V1-Codex 补入的 2 件头盔装备
 * （灰狼誓约铁盔 / 灰烬巡墓兜帽）。消耗品售价取 `ConsumableDef.goldCost`，
 * 装备售价 = `EquipmentDef.salvageSoulGems × 3`（UI 侧计算，本表不重复写价）
 * ——圣所无金币经济，一律魂晶结算（1:1）。
 */
export const VOL1_SANCTUARY_SHOP: LootDrop[] = [
  {
    source: 'sanctuary_shop',
    act: 10,
    item: { kind: 'equipment', id: 'eq_warden_helm' },
    note: {
      zh: '圣所军需官偶有一顶灰狼誓约铁盔到货（48 魂晶）。',
      en: 'The sanctuary quartermaster occasionally stocks a Gray Wolf Oath Helm (48 gems).',
    },
  },
  {
    source: 'sanctuary_shop',
    act: 10,
    item: { kind: 'equipment', id: 'eq_cinder_hood' },
    note: {
      zh: '圣所军需官货架上的灰烬巡墓兜帽（33 魂晶）。',
      en: 'The Cinder Barrow Hood on the sanctuary quartermaster\'s shelf (33 gems).',
    },
  },
  {
    source: 'sanctuary_shop',
    act: 10,
    item: { kind: 'consumable', id: 'cons_crimson_vial' },
    note: { zh: '圣所货价 25 金币。', en: 'Sanctuary price: 25 gold.' },
  },
  {
    source: 'sanctuary_shop',
    act: 10,
    item: { kind: 'consumable', id: 'cons_shield_cell' },
    note: { zh: '圣所货价 20 金币。', en: 'Sanctuary price: 20 gold.' },
  },
  {
    source: 'sanctuary_shop',
    act: 10,
    item: { kind: 'consumable', id: 'cons_frost_oil' },
    note: { zh: '圣所货价 35 金币。', en: 'Sanctuary price: 35 gold.' },
  },
  {
    source: 'sanctuary_shop',
    act: 10,
    item: { kind: 'consumable', id: 'cons_ash_oil' },
    note: { zh: '圣所货价 35 金币。', en: 'Sanctuary price: 35 gold.' },
  },
  {
    source: 'sanctuary_shop',
    act: 10,
    item: { kind: 'consumable', id: 'cons_rust_lockpick' },
    note: { zh: '圣所货价 40 金币。', en: 'Sanctuary price: 40 gold.' },
  },
];

/* ------------------------------------------------------------------ */
/* 汇总 + 查询                                                         */
/* ------------------------------------------------------------------ */

/** 全部卷一掉落规则（按来源顺序：boss → elite → event → shop）。 */
export const VOL1_LOOT_TABLE: LootDrop[] = [
  ...Object.values(VOL1_BOSS_DROPS).flat(),
  ...Object.values(VOL1_ELITE_POOLS).flat(),
  ...VOL1_EVENT_REWARDS,
  ...VOL1_SANCTUARY_SHOP,
];

/** 某件物品的全部落点（引擎做图鉴 / 收集提示时用）。 */
export const VOL1_LOOT_BY_ITEM_ID: Record<string, LootDrop[]> = VOL1_LOOT_TABLE.reduce(
  (acc, drop) => {
    (acc[drop.item.id] ||= []).push(drop);
    return acc;
  },
  {} as Record<string, LootDrop[]>,
);

/** 某幕的 Boss 必掉。 */
export function bossDropsForAct(act: number): LootDrop[] {
  return VOL1_BOSS_DROPS[act] ?? [];
}

/** 某幕的精英概率池。 */
export function elitePoolForAct(act: number): LootDrop[] {
  return VOL1_ELITE_POOLS[act] ?? [];
}

/** 某幕的事件房奖励。 */
export function eventRewardsForAct(act: number): LootDrop[] {
  return VOL1_EVENT_REWARDS.filter((d) => d.act === act);
}

/**
 * 事件房奖励查找：`eventId` + `choiceId` 精确命中。
 *
 * 引擎用法（事件选项被选中后）：
 * ```ts
 * const reward = eventRewardForChoice('act07_ev02', 'read');
 * if (reward) grantInventoryItem(reward.item, reward.grantFlag);
 * ```
 */
export function eventRewardForChoice(eventId: string, choiceId: string): LootDrop | undefined {
  return VOL1_EVENT_REWARDS.find((d) => d.eventId === eventId && d.choiceId === choiceId);
}

/** 圣所军械库货架。 */
export function sanctuaryShopStock(): LootDrop[] {
  return VOL1_SANCTUARY_SHOP;
}

/**
 * 卷一跨幕故事链的旗标登记表（引擎侧用于「隐藏分支是否解锁」的提示，
 * 以及图鉴里的「你还差哪一条链」提示）。
 *
 * 旗标写入方式：事件选项的 `set` 里以 `clue_chain_*` 落盘（`applyCutsceneChoiceSet`
 * 的 `clue_*` 分支原生支持）→ `meta.storyFlags.clues[]`。
 */
export interface StoryChainDef {
  id: string;
  /** 链名（双语）。 */
  name: LocalizedText;
  /** 主旗标键（写入 `storyFlags.clues[]`）。 */
  flag: string;
  /** 该链经过的幕（顺序）。 */
  acts: number[];
  /** 链上的关键事件 id。 */
  events: string[];
}

export const VOL1_STORY_CHAINS: StoryChainDef[] = [
  {
    id: 'chain_murder_warrant',
    name: {
      zh: '边境屠村真凶链',
      en: 'The Border Massacre — Who Wrote the Warrant',
    },
    flag: 'clue_chain_murder_warrant',
    acts: [1, 4, 7, 9],
    events: ['act01_ev01', 'act04_ev01', 'act04_ev02', 'act04_ev03', 'act07_ev02', 'act09_ev01'],
  },
  {
    id: 'chain_roster_500',
    name: {
      zh: '五百守墓者名册链',
      en: 'The Five Hundred — A Roster With No Names',
    },
    flag: 'clue_chain_roster_500',
    acts: [2, 3, 6, 8],
    events: ['act02_ev01', 'act02_ev02', 'act03_ev01', 'act06_ev02', 'act08_ev01'],
  },
  {
    id: 'chain_soot_bond',
    name: {
      zh: '煤球与旧军需官羁绊链',
      en: 'Soot and the Old Quartermaster',
    },
    flag: 'clue_chain_soot_bond',
    acts: [1, 3, 5, 9],
    events: ['act01_ev02', 'act03_ev02', 'act05_ev02', 'act08_ev01', 'act09_ev02'],
  },
  {
    id: 'chain_mercy_echo',
    name: {
      zh: '旅人 / 亡魂回响链',
      en: 'The Wanderer\'s Echo — Kindness Remembered',
    },
    flag: 'clue_chain_mercy_echo',
    acts: [1, 3, 5, 6, 10],
    events: ['act01_ev02', 'act03_ev02', 'act03_ev03', 'act05_ev01', 'act06_ev01', 'act06_ev03', 'act10_ev01', 'act10_ev02'],
  },
];

/** 链辅助旗标（不是链本身，但是链的解锁条件 / 链的奖励旗标）。 */
export const VOL1_CHAIN_FLAGS: Record<string, LocalizedText> = {
  clue_chain_bloodoath: {
    zh: '血誓链：你在门缝后听见了「我在」，并把残盾嵌进祭台。',
    en: 'Blood-oath chain: you answered through the gap and seated the shard in the altar.',
  },
  clue_chain_quartermaster_seal: {
    zh: '副团长链：守门的人与下令封门的人，是同一个。',
    en: 'Vice-captain chain: the gatekeeper and the man who sealed the gate are one.',
  },
  clue_chain_quartermaster_name: {
    zh: '索恩的名字：记下五百个名字的人，是第一个被关进门里的人。',
    en: 'The name Thorne: the man who wrote down five hundred names was the first locked inside.',
  },
  clue_chain_murder_truth: {
    zh: '对质：五百个声音一起念出了那个代号。',
    en: 'The confrontation: five hundred voices spoke the code-name together.',
  },
  clue_chain_coldtide: {
    zh: '霜下回音：他们听见你没有说话。',
    en: 'The cold answers: they heard that you did not speak.',
  },
  clue_chain_lampwright: {
    zh: '执灯人的承诺：谁替我们点过灯，我们就替谁守着。',
    en: 'The Lampwright\'s promise: whoever lights a lamp for us, we will keep watch for them.',
  },
  clue_chain_oathstone: {
    zh: '誓约石板：他们当年立誓时封下的那一块。',
    en: 'The oathstone: the piece they sealed when they swore, back then.',
  },
};
