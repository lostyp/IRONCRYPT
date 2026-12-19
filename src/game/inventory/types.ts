/**
 * IRONCRYPT — 背包 / 装备系统类型契约 (M3-C · 卷一「石墓卷」支柱).
 *
 * 设计契约 (bigger 派单 · 并行批 4; V1-Playtest-Fix 扩展):
 *   - **V1-Playtest-Fix（老板实机试玩反馈）**：装备槽从「护甲 + 2 饰品」
 *     升级为经典 Diablo **9 槽人形纸娃娃**——防具/饰品 7 槽
 *     （helm / cloak / armor / boots / amulet / ring1 / ring2）+
 *     引擎既有主/副手武器 2 槽。旧档 `accessory1` / `accessory2`
 *     由 `normalizeInventoryState` 按物品新槽位无损迁移。
 *   - 背包可储藏武器：`InventoryState.bagWeapons`（纯 JSON，上限 24），
 *     局内换下的武器自动入包，背包界面可自由装配主/副手。
 *   - 装备效果一律折算为 `BuildModifier[]`（复用 `../build/types`），这样
 *     `BuildManager.rebuild(extra)` 可以用既有 BUILD_CAPS 统一钳制
 *     （DR ≤ 50%、技能 CD ≤ 55% …），引擎不新增数值通道、不新增分支。
 *   - 消耗品与关键证物是**纯数据 + 纯状态**：效果由引擎侧在既有挂载点执行，
 *     本目录只描述"做什么"和"怎么写回状态"。
 *   - `InventoryState` 必须是**纯 JSON 可序列化**结构（无函数、无 Map、无
 *     Set），供后续无损挂进 meta v4（campaign 存档）时不需要迁移代码。
 *
 * 文案一律 zh + en 双语（`LocalizedText`），世界观出处小传写在 `lore`。
 *
 * Not part of this file: 装备掉落点（Act 编号绑定）、商店定价、圣所军械库
 * 扩充规则 —— 属于引擎 / 内容接线层（work1）。
 */

import type { BuildModifier } from '../build/types';
import type { LocalizedText } from '../story/types';

/* ------------------------------------------------------------------ */
/* Slots                                                               */
/* ------------------------------------------------------------------ */

/**
 * 防具/饰品 7 槽（主/副手武器 2 槽由引擎持有，不在本类型内）。
 * - `helm`   头盔
 * - `cloak`  披风 / 肩甲
 * - `armor`  胸甲 / 衣服
 * - `boots`  靴子 / 胫甲
 * - `amulet` 项链 / 护符
 * - `ring1`  戒指 I
 * - `ring2`  戒指 II
 */
export type EquipSlot =
  | 'helm'
  | 'cloak'
  | 'armor'
  | 'boots'
  | 'amulet'
  | 'ring1'
  | 'ring2';

/** 全部装备槽（顺序即 UI 纸娃娃自上而下顺序）。 */
export const EQUIP_SLOTS: readonly EquipSlot[] = [
  'helm',
  'cloak',
  'armor',
  'boots',
  'amulet',
  'ring1',
  'ring2',
];

/** 装备槽位种类：`ring` 类物品自动落入空余的 ring1 / ring2。 */
export type EquipmentSlotKind = 'helm' | 'cloak' | 'armor' | 'boots' | 'amulet' | 'ring';

/** 装备稀有度（与武器稀有度同一套语义，UI 共用配色）。 */
export type EquipmentRarity = 'common' | 'rare' | 'epic' | 'legendary';

/** 槽位双语文案（UI 纸娃娃 / 列表表头用）。 */
export const EQUIP_SLOT_LABELS: Record<EquipSlot, LocalizedText> = {
  helm: { zh: '头盔', en: 'Helm' },
  cloak: { zh: '披风', en: 'Cloak' },
  armor: { zh: '胸甲', en: 'Armor' },
  boots: { zh: '靴子', en: 'Boots' },
  amulet: { zh: '项链', en: 'Amulet' },
  ring1: { zh: '戒指 I', en: 'Ring I' },
  ring2: { zh: '戒指 II', en: 'Ring II' },
};

/** 槽位短标签（纸娃娃小槽位用，避免英文换行）。 */
export const EQUIP_SLOT_SHORT_LABELS: Record<EquipSlot, LocalizedText> = {
  helm: { zh: '头盔', en: 'Helm' },
  cloak: { zh: '披风', en: 'Cloak' },
  armor: { zh: '胸甲', en: 'Armor' },
  boots: { zh: '靴子', en: 'Boots' },
  amulet: { zh: '项链', en: 'Amulet' },
  ring1: { zh: '戒 I', en: 'Rng I' },
  ring2: { zh: '戒 II', en: 'Rng II' },
};

/** 槽位种类 → 装备定义里的 `slot` 字段（用于读档钳制）。 */
export const EQUIP_SLOT_KIND: Record<EquipSlot, EquipmentSlotKind> = {
  helm: 'helm',
  cloak: 'cloak',
  armor: 'armor',
  boots: 'boots',
  amulet: 'amulet',
  ring1: 'ring',
  ring2: 'ring',
};

/**
 * 经典 Diablo 3×3 人形纸娃娃布局（行 × 列；武器两槽由 UI 用引擎数据填充）。
 *   上排：[披风/肩甲] [头盔] [项链]
 *   中排：[主手武器] [英雄立绘/胸甲] [副手武器]
 *   下排：[戒指 I]  [靴子] [戒指 II]
 */
export const PAPER_DOLL_LAYOUT: ReadonlyArray<Array<EquipSlot | null>> = [
  ['cloak', 'helm', 'amulet'],
  [null, 'armor', null], // null = 主手 / 英雄立绘 / 副手（UI 侧填充）
  ['ring1', 'boots', 'ring2'],
];

/* ------------------------------------------------------------------ */
/* Equipment                                                           */
/* ------------------------------------------------------------------ */

/**
 * 一件装备（护甲或饰品）。
 *
 * `modifiers` 直接进 `BuildManager.rebuild(extra)`；套装增益同样如此。
 * `salvageSoulGems` 是分解返还的魂晶碎片数（0 = 不可分解）。
 */
export interface EquipmentDef {
  id: string;
  /** 槽位种类：'armor' → armor 槽；'accessory' → 两个饰品槽之一。 */
  slot: EquipmentSlotKind;
  rarity: EquipmentRarity;
  /** 所属套装 id（见 `EquipmentSetDef.id`）；无套装则省略。 */
  setId?: string;
  name: LocalizedText;
  /** 一行效果摘要（UI 列表 / 对比面板用）。 */
  desc: LocalizedText;
  /** 世界观出处小传：这件东西在铁墓卷里是谁的、从哪来、为什么在这里。 */
  lore: LocalizedText;
  /** 数值效果 → BuildManager 统一钳制。 */
  modifiers: BuildModifier[];
  /** 分解返还魂晶碎片数。 */
  salvageSoulGems: number;
  /** 美术图标文件名（`assets/icons/equipment/<iconKey>.png`）；缺图时 UI 回落字形。 */
  iconKey?: string;
}

/** 套装的一档增益（2 件套 / 3 件套）。 */
export interface EquipmentSetTier {
  /** 档位名（例如「灰狼的庇护」）。 */
  name: LocalizedText;
  /** 档位效果说明（双语文案）。 */
  desc: LocalizedText;
  /** 数值效果 → BuildManager。 */
  modifiers: BuildModifier[];
}

/**
 * 装备套装。卷一有 2 套标志套装：
 *   - `set_warden_oath`      守墓骑士誓约套（3 件）
 *   - `set_north_wanderer`   北境旅人套（3 件）
 *
 * 2 件套 / 3 件套分别给一组 `BuildModifier[]`；件数按**已装备**的套装件
 * 计数（背包里未穿戴的不算）。
 */
export interface EquipmentSetDef {
  id: string;
  name: LocalizedText;
  /** 套装整体小传（纸娃娃高亮时展示）。 */
  desc: LocalizedText;
  /** 穿满 2 件时的增益。 */
  twoPiece: EquipmentSetTier;
  /** 穿满 3 件时的增益（在 2 件套之上叠加）。 */
  threePiece: EquipmentSetTier;
  /** 纸娃娃高亮色（青铜 / 琥珀系，禁霓虹紫）。 */
  accent?: string;
}

/* ------------------------------------------------------------------ */
/* Consumables                                                         */
/* ------------------------------------------------------------------ */

/** 消耗品效果种类。 */
export type ConsumableEffectKind =
  /** 回血（`amount` 点生命）。 */
  | 'heal'
  /** 回盾（`amount` 点护盾）。 */
  | 'shield'
  /** 冰霜附魔油（`duration` 秒；引擎在命中挂载点挂 chill）。 */
  | 'enchant_frost'
  /** 灰烬附魔油（`duration` 秒；引擎在命中挂载点挂 burn）。 */
  | 'enchant_ash'
  /** 锈蚀开锁器（`charges` 次；引擎在开锁挂载点消费）。 */
  | 'lockpick';

/** 消耗品效果载荷（按 kind 解释字段）。 */
export interface ConsumableEffect {
  kind: ConsumableEffectKind;
  /** heal / shield：恢复量（点）。 */
  amount?: number;
  /** 附魔油：持续时间（秒）。 */
  duration?: number;
  /** 开锁器：可开次数。 */
  charges?: number;
  /** 附魔强度倍率（可选，默认 1）。 */
  potency?: number;
}

/**
 * 实战消耗品（5 种）。`effect` 描述"做什么"，**具体执行在引擎侧**；
 * 本目录只负责状态增删（`addConsumable` / `useConsumable`）。
 */
export interface ConsumableDef {
  id: string;
  name: LocalizedText;
  desc: LocalizedText;
  effect: ConsumableEffect;
  /** 最大堆叠数（超出即拒绝再加）。 */
  maxStack: number;
  /** 商店 / 商人处购买价（金币）。 */
  goldCost: number;
}

/* ------------------------------------------------------------------ */
/* Key items                                                           */
/* ------------------------------------------------------------------ */

/**
 * 绑定第一卷主线的关键证物。
 *
 * - `actSource`  首次可能获得的幕号（1..10）；跨幕补全的证物写最早来源幕。
 * - `lore`       详细线索小传（证物阅读器正文）。
 * - `storyFlagKey` 拿到即写入的剧情旗标键（如 `clue_*` / `key_*`），
 *   引擎侧用它写 `StoryFlags` / campaign flag。
 * - `bindsHint`  可触发隐藏分支的幕 / 圣所提示（给玩家"带去哪里"）。
 */
export interface KeyItemDef {
  id: string;
  /** 首次可能获得的幕号（1..10）。 */
  actSource: number;
  name: LocalizedText;
  /** 一行摘要（证物列表用）。 */
  desc: LocalizedText;
  /** 详细线索小传（证物阅读器正文）。 */
  lore: LocalizedText;
  /**
   * 拿到即写入的剧情旗标键。
   *
   * 约定（引擎侧执行，供 work1 接线参考 · 批 5 已拍板）：
   *   - `clue_*` → 追加进 `StoryFlags.clues`（字符串数组，存档字段已存在）；
   *   - `key_*`  → **同样**追加进 `StoryFlags.clues`（通用旗标袋）。
   *
   * 为什么 `key_*` 也写 `clues[]`：隐藏分支的门禁由
   * `cutscene/director.ts` 的 `choiceRequiresMet` 判定，它的兜底分支是
   * `storyFlags.fragments.includes(f) || storyFlags.clues.includes(f)`——
   * 只要旗标键（不论前缀）出现在 `clues[]` 里就能命中，
   * **引擎不需要为 `key_*` 新增分支**。
   *
   * 注意：证物旗标与「档案碎片」`fragment_F1..F6` 是两套状态，别混写
   * （例：通缉令证物 `clue_wanted_poster` ≠ Act 03 幕尾掉落的 `fragment_F1`）。
   */
  storyFlagKey: string;
  /** 隐藏分支触发提示（在哪一幕 / 圣所使用）。 */
  bindsHint: LocalizedText;
}

/* ------------------------------------------------------------------ */
/* Inventory state                                                     */
/* ------------------------------------------------------------------ */

/**
 * 背包里的一把储藏武器（纯 JSON；`uid` 是本条目的稳定键）。
 *
 * 局内 [E] 拾取新武器且主副手已满 2 把时，被换下的武器自动收入本列表
 * （上限 `BAG_WEAPON_CAP` = 24）；背包界面可将其装配至主手 / 副手
 * （原手武器自动退回本列表），或分解换魂晶。
 */
export interface BagWeaponEntry {
  uid: string;
  weaponId: string;
  /** 重铸熔炉词条快照（跟随武器入包 / 出包）。 */
  affixes?: string[];
}

/** 背包武器储藏上限。 */
export const BAG_WEAPON_CAP = 24;

/**
 * 背包状态：**纯 JSON 可序列化**（供 v4 meta 无损挂载）。
 *
 * - `equipped`      7 个防具/饰品槽 → 装备 id（缺槽即该槽为空）。
 * - `bagEquipment`  背包里的装备 id 列表（未穿戴）。
 * - `bagWeapons`    背包里的储藏武器（上限 24，V1-Playtest-Fix 新增）。
 * - `consumables`   消耗品 id → 持有数量。
 * - `keyItems`      已获得的关键证物 id 列表。
 *
 * 读档请一律走 `normalizeInventoryState()`（安全钳制 + 去重 + 旧档迁移）。
 */
export interface InventoryState {
  equipped: Partial<Record<EquipSlot, string>>;
  bagEquipment: string[];
  bagWeapons: BagWeaponEntry[];
  consumables: Record<string, number>;
  keyItems: string[];
}
