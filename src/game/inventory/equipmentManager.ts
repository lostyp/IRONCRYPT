/**
 * IRONCRYPT — 背包 / 装备逻辑层 (M3-C). 零 DOM、零引擎依赖的纯函数层。
 *
 * 设计契约 (bigger 派单 · 并行批 4):
 *   - 所有函数**纯函数**：输入 `InventoryState`，输出新的 `InventoryState`
 *     （不改动入参），便于引擎侧随时重放 / 回滚。
 *   - 读档一律走 `normalizeInventoryState(raw)`：钳制非法槽位、丢弃未知
 *     装备 id、去重、按 `maxStack` 截断消耗品数量——旧档 / 手改档都不会
 *     把背包搞坏。
 *   - 数值侧：`activeEquipmentModifiers(state)` 把「护甲 + 2 饰品 + 已激活
 *     的 2/3 件套装」合并成一份 `BuildModifier[]`，引擎只需
 *     `buildManager.rebuild(activeEquipmentModifiers(state))`，钳制规则
 *     全部沿用既有 BUILD_CAPS。
 *   - UI 侧：`compareEquipment(candidateId, equippedId)` 返回逐项数值差值
 *     数组（绿 `+` / 红 `-` 对比用）。
 *
 * Not part of this file: 装备掉落、商店定价、分解音效、引擎存档写入。
 */

import type { BuildModifier, BuildStatKey } from '../build/types';
import type { LocalizedText } from '../story/types';
import {
  CONSUMABLE_BY_ID,
  EQUIPMENT_BY_ID,
  EQUIPMENT_SET_BY_ID,
  KEY_ITEM_BY_ID,
  VOL1_EQUIPMENT,
} from './vol1Items';
import {
  BAG_WEAPON_CAP,
  EQUIP_SLOTS,
  EQUIP_SLOT_KIND,
  type BagWeaponEntry,
  type EquipSlot,
  type EquipmentDef,
  type EquipmentSetDef,
  type InventoryState,
} from './types';

/** 已知关键证物 id 集合（读档校验 / addKeyItem 用）。 */
const KEY_ITEM_IDS = new Set<string>(Object.keys(KEY_ITEM_BY_ID));

/* ------------------------------------------------------------------ */
/* State helpers                                                       */
/* ------------------------------------------------------------------ */

/** 空背包（全新存档 / 首次进入）。 */
export const DEFAULT_INVENTORY_STATE: InventoryState = {
  equipped: {},
  bagEquipment: [],
  bagWeapons: [],
  consumables: {},
  keyItems: [],
};

/** 返回一份全新的空背包（避免共享引用）。 */
export function createInventoryState(): InventoryState {
  return {
    equipped: {},
    bagEquipment: [],
    bagWeapons: [],
    consumables: {},
    keyItems: [],
  };
}

/** 深拷贝背包状态（浅层够用：只有一层对象 / 数组）。 */
function cloneState(state: InventoryState): InventoryState {
  return {
    equipped: { ...state.equipped },
    bagEquipment: [...state.bagEquipment],
    bagWeapons: state.bagWeapons.map((w) => ({ ...w })),
    consumables: { ...state.consumables },
    keyItems: [...state.keyItems],
  };
}

/** 背包里是否拥有这件装备（已穿戴或未穿戴都算拥有）。 */
export function ownsEquipment(state: InventoryState, itemId: string): boolean {
  return (
    state.bagEquipment.includes(itemId) ||
    EQUIP_SLOTS.some((slot) => state.equipped[slot] === itemId)
  );
}

/* ------------------------------------------------------------------ */
/* Safe read (normalize)                                               */
/* ------------------------------------------------------------------ */

/**
 * 生成一把背包武器的稳定 uid（`bw_` + 时间戳基36 + 随机尾巴）。
 * 纯函数层不引引擎状态，用 `Date.now()` + `rng` 保证同毫秒内也不撞号。
 */
export function makeBagWeaponUid(rng: () => number = Math.random): string {
  return `bw_${Date.now().toString(36)}_${Math.floor(rng() * 0xffffff).toString(36)}`;
}

/**
 * 安全读档：把任意（可能损坏 / 旧版 / 手改过的）数据钳制成合法背包。
 *
 * 处理规则：
 *   - 槽位只保留 7 个合法槽，且装备 id 必须存在、槽位种类必须匹配；
 *   - **旧档迁移（V1-Playtest-Fix）**：读到旧 `accessory1` / `accessory2`
 *     时，按物品新 `def.slot` 自动迁移到对应新槽（helm/cloak/boots/
 *     amulet/ring→ring1/ring2）；目标槽已被占则退回 `bagEquipment`，
 *     **绝不丢装备**；
 *   - 背包列表丢弃未知 id、去重、剔除已穿戴的 id；
 *   - `bagWeapons` 形状钳制（uid 必填、去重、上限 `BAG_WEAPON_CAP`），
 *     传入 `validWeaponId` 时额外丢弃未知武器 id（引擎侧提供目录校验）；
 *   - 消耗品只保留已知 id，数量取整且上限 `maxStack`；
 *   - 关键证物只保留已知 id 并去重。
 */
export function normalizeInventoryState(
  raw: unknown,
  opts?: { validWeaponId?: (id: string) => boolean },
): InventoryState {
  const out = createInventoryState();
  if (!raw || typeof raw !== 'object') return out;
  const src = raw as Partial<InventoryState> & Record<string, unknown>;

  /* ------------------------------ equipped ----------------------------- */
  const equippedRaw =
    src.equipped && typeof src.equipped === 'object'
      ? (src.equipped as Record<string, unknown>)
      : {};

  const migrateLegacy = (slotValue: unknown): void => {
    if (typeof slotValue !== 'string' || !slotValue) return;
    const def = EQUIPMENT_BY_ID[slotValue];
    if (!def) return;
    // 按物品新槽位落位；目标槽已被占则退回背包（绝不丢装备）。
    const target = resolveEquipSlot(def, out, undefined);
    if (target && !out.equipped[target]) out.equipped[target] = slotValue;
    else if (!out.bagEquipment.includes(slotValue)) out.bagEquipment.push(slotValue);
  };

  for (const slot of EQUIP_SLOTS) {
    const id = equippedRaw[slot];
    if (typeof id !== 'string' || !id) continue;
    const def = EQUIPMENT_BY_ID[id];
    if (!def) continue;
    if (def.slot !== EQUIP_SLOT_KIND[slot]) continue;
    out.equipped[slot] = id;
  }
  // 旧档 accessory1 / accessory2 → 按 def.slot 迁移（V1-Playtest-Fix）。
  migrateLegacy(equippedRaw.accessory1);
  migrateLegacy(equippedRaw.accessory2);

  /* ----------------------------- bag gear ----------------------------- */
  const bagRaw = Array.isArray(src.bagEquipment) ? src.bagEquipment : [];
  for (const id of bagRaw) {
    if (typeof id !== 'string' || !id) continue;
    if (!EQUIPMENT_BY_ID[id]) continue;
    // V1-Boss-And-Build-Polish: 允许重复件入包（Diablo 式冗余副本）——不再去重、
    // 不再剔除已穿戴 id 的背包副本；冗余交给 salvageDuplicateEquipment 一键安全分解。
    out.bagEquipment.push(id);
  }

  /* ---------------------------- bag weapons ---------------------------- */
  const seenUids = new Set<string>();
  const bagWeaponsRaw = Array.isArray(src.bagWeapons) ? src.bagWeapons : [];
  for (const entryRaw of bagWeaponsRaw) {
    if (!entryRaw || typeof entryRaw !== 'object') continue;
    const entry = entryRaw as Partial<BagWeaponEntry>;
    if (typeof entry.weaponId !== 'string' || !entry.weaponId) continue;
    if (opts?.validWeaponId && !opts.validWeaponId(entry.weaponId)) continue;
    const uid = typeof entry.uid === 'string' && entry.uid ? entry.uid : makeBagWeaponUid();
    if (seenUids.has(uid)) continue;
    if (out.bagWeapons.length >= BAG_WEAPON_CAP) break;
    seenUids.add(uid);
    out.bagWeapons.push({
      uid,
      weaponId: entry.weaponId,
      ...(Array.isArray(entry.affixes)
        ? { affixes: entry.affixes.filter((a): a is string => typeof a === 'string') }
        : {}),
    });
  }

  /* ---------------------------- consumables ---------------------------- */
  const consRaw =
    src.consumables && typeof src.consumables === 'object'
      ? (src.consumables as Record<string, unknown>)
      : {};
  for (const [id, countRaw] of Object.entries(consRaw)) {
    const def = CONSUMABLE_BY_ID[id];
    if (!def) continue;
    const n = Math.floor(Number(countRaw));
    if (!Number.isFinite(n) || n <= 0) continue;
    out.consumables[id] = Math.min(n, def.maxStack);
  }

  /* ----------------------------- key items ---------------------------- */
  const keyRaw = Array.isArray(src.keyItems) ? src.keyItems : [];
  for (const id of keyRaw) {
    if (typeof id !== 'string' || !id) continue;
    if (!KEY_ITEM_IDS.has(id)) continue;
    if (out.keyItems.includes(id)) continue;
    out.keyItems.push(id);
  }

  return out;
}

/* ------------------------------------------------------------------ */
/* Equip / unequip / salvage                                           */
/* ------------------------------------------------------------------ */

/**
 * 解析目标槽位（9 槽分型 · V1-Playtest-Fix）：
 *   - helm / cloak / armor / boots / amulet → 固定对应槽；
 *   - ring → 指定槽位优先，否则填空槽（ring1 → ring2），
 *     都满了则替换 ring1（换装语义）。
 */
function resolveEquipSlot(
  def: EquipmentDef,
  state: InventoryState,
  targetSlot?: EquipSlot,
): EquipSlot | null {
  switch (def.slot) {
    case 'helm':
      return 'helm';
    case 'cloak':
      return 'cloak';
    case 'armor':
      return 'armor';
    case 'boots':
      return 'boots';
    case 'amulet':
      return 'amulet';
    case 'ring':
      if (targetSlot === 'ring1' || targetSlot === 'ring2') return targetSlot;
      if (!state.equipped.ring1) return 'ring1';
      if (!state.equipped.ring2) return 'ring2';
      return 'ring1';
    default:
      return null;
  }
}

/**
 * 装备一件背包里的装备。
 *
 * - 目标槽已有装备时，旧装备退回背包（换装）。
 * - 目标槽由 `targetSlot` 指定时按指定；否则按 `resolveEquipSlot` 自动。
 * - 物品不存在 / 槽位非法时原样返回入参（不抛错，引擎侧省心）。
 */
export function equipItem(
  state: InventoryState,
  itemId: string,
  targetSlot?: EquipSlot,
): InventoryState {
  const def = EQUIPMENT_BY_ID[itemId];
  if (!def) return state;

  const next = cloneState(state);

  // 先把该装备从任何槽位上摘下来（换槽穿戴）。
  for (const slot of EQUIP_SLOTS) {
    if (next.equipped[slot] === itemId) delete next.equipped[slot];
  }

  const slot = resolveEquipSlot(def, next, targetSlot);
  if (!slot) return state;

  const displaced = next.equipped[slot];
  next.equipped[slot] = itemId;

  // V1-Boss-And-Build-Polish: 被替换的旧装备始终退回背包（允许与背包已有副本
  // 并存——副本数 +1，绝不丢失）。
  if (displaced && displaced !== itemId) {
    next.bagEquipment.push(displaced);
  }

  // 穿戴消费恰好**一件**背包副本（重复件安全：绝不全量清除）。
  // displaced === itemId（同件重落位，如戒指重选同一槽）时不消费副本。
  if (displaced !== itemId) {
    const ownIdx = next.bagEquipment.indexOf(itemId);
    if (ownIdx >= 0) next.bagEquipment.splice(ownIdx, 1);
  }
  return next;
}

/** 卸下某个槽位的装备（退回背包；允许与背包已有副本并存，副本数 +1）。 */
export function unequipSlot(state: InventoryState, slot: EquipSlot): InventoryState {
  const id = state.equipped[slot];
  if (!id) return state;
  const next = cloneState(state);
  delete next.equipped[slot];
  next.bagEquipment.push(id);
  return next;
}

/** 分解结果。`soulGems` = 0 表示没分解成（未装备 / 未知 id）。 */
export interface SalvageResult {
  state: InventoryState;
  soulGems: number;
}

/**
 * 分解一件装备，换取魂晶碎片。
 * 已装备的装备不可分解（先卸下）。
 */
export function salvageEquipment(state: InventoryState, itemId: string): SalvageResult {
  const def = EQUIPMENT_BY_ID[itemId];
  if (!def) return { state, soulGems: 0 };
  const worn = EQUIP_SLOTS.some((slot) => state.equipped[slot] === itemId);
  if (worn) return { state, soulGems: 0 };
  const idx = state.bagEquipment.indexOf(itemId);
  if (idx < 0) return { state, soulGems: 0 };

  const next = cloneState(state);
  next.bagEquipment.splice(idx, 1);
  return { state: next, soulGems: def.salvageSoulGems };
}

/* ------------------------------------------------------------------ */
/* Add / use consumables & key items                                    */
/* ------------------------------------------------------------------ */

/**
 * 把一件装备放进背包。**V1-Boss-And-Build-Polish：允许重复件**（Diablo 式
 * 冗余副本可积累，交给「一键安全分解」清理），未知 id 仍然拒绝。
 */
export function addEquipment(state: InventoryState, itemId: string): InventoryState {
  if (!EQUIPMENT_BY_ID[itemId]) return state;
  const next = cloneState(state);
  next.bagEquipment.push(itemId);
  return next;
}

/**
 * 获得消耗品（叠加上限 = `maxStack`）。
 * 未知 id 或数量非法时原样返回。
 */
export function addConsumable(
  state: InventoryState,
  itemId: string,
  count = 1,
): InventoryState {
  const def = CONSUMABLE_BY_ID[itemId];
  if (!def) return state;
  const n = Math.floor(count);
  if (!Number.isFinite(n) || n <= 0) return state;

  const next = cloneState(state);
  const current = next.consumables[itemId] ?? 0;
  next.consumables[itemId] = Math.min(current + n, def.maxStack);
  return next;
}

/** 消耗品使用结果。`used` = false 表示没有库存或 id 非法。 */
export interface UseConsumableResult {
  state: InventoryState;
  used: boolean;
}

/**
 * 使用一件消耗品（扣 1 个）。扣到 0 时从 `consumables` 里移除该键。
 * 注意：**效果执行在引擎侧**，本函数只改库存。
 */
export function useConsumable(state: InventoryState, itemId: string): UseConsumableResult {
  const def = CONSUMABLE_BY_ID[itemId];
  if (!def) return { state, used: false };
  const count = state.consumables[itemId] ?? 0;
  if (count <= 0) return { state, used: false };

  const next = cloneState(state);
  const left = count - 1;
  if (left <= 0) delete next.consumables[itemId];
  else next.consumables[itemId] = left;
  return { state: next, used: true };
}

/** 获得一件关键证物（去重）。 */
export function addKeyItem(state: InventoryState, itemId: string): InventoryState {
  if (!KEY_ITEM_IDS.has(itemId)) return state;
  if (state.keyItems.includes(itemId)) return state;
  const next = cloneState(state);
  next.keyItems.push(itemId);
  return next;
}

/** 是否已获得某件关键证物。 */
export function hasKeyItem(state: InventoryState, itemId: string): boolean {
  return state.keyItems.includes(itemId);
}

/* ------------------------------------------------------------------ */
/* Active modifiers / set bonuses                                      */
/* ------------------------------------------------------------------ */

/** 套装增益的激活结果。 */
export interface ActiveSetBonus {
  set: EquipmentSetDef;
  /** 当前已穿戴的套装件数。 */
  pieces: number;
  /** 激活档位（2 或 3）；未激活为 null。 */
  tier: 2 | 3 | null;
  /** 档位名（双语）。 */
  tierName: LocalizedText;
  /** 档位效果说明（双语）。 */
  tierDesc: LocalizedText;
  /** 档位数值效果。 */
  modifiers: BuildModifier[];
  /** 参与计数的装备 id。 */
  pieceIds: string[];
}

/**
 * 计算当前已激活的套装增益（2 件套 / 3 件套）。
 * 只有**已穿戴**的套装件计数（背包里的不算）。
 */
export function activeSetBonuses(state: InventoryState): ActiveSetBonus[] {
  const counts = new Map<string, string[]>();
  for (const slot of EQUIP_SLOTS) {
    const id = state.equipped[slot];
    if (!id) continue;
    const def = EQUIPMENT_BY_ID[id];
    if (!def?.setId) continue;
    const list = counts.get(def.setId) ?? [];
    list.push(id);
    counts.set(def.setId, list);
  }

  const out: ActiveSetBonus[] = [];
  for (const [setId, pieceIds] of counts) {
    const set = EQUIPMENT_SET_BY_ID[setId];
    if (!set) continue;
    const pieces = pieceIds.length;
    const tier: 2 | 3 | null = pieces >= 3 ? 3 : pieces >= 2 ? 2 : null;
    const tierData = tier === 3 ? set.threePiece : tier === 2 ? set.twoPiece : null;
    out.push({
      set,
      pieces,
      tier,
      tierName: tierData?.name ?? set.name,
      tierDesc: tierData?.desc ?? set.desc,
      modifiers: tierData ? tierData.modifiers : [],
      pieceIds,
    });
  }
  // 件数多的排前面（UI 纸娃娃高亮顺序稳定）。
  out.sort((a, b) => b.pieces - a.pieces || a.set.id.localeCompare(b.set.id));
  return out;
}

/**
 * 当前生效的全部装备数值效果：
 * 护甲 + 饰品 1 + 饰品 2 + 已激活的套装增益。
 *
 * 引擎接线：`buildManager.rebuild(activeEquipmentModifiers(state))`。
 */
export function activeEquipmentModifiers(state: InventoryState): BuildModifier[] {
  const mods: BuildModifier[] = [];
  for (const slot of EQUIP_SLOTS) {
    const id = state.equipped[slot];
    if (!id) continue;
    const def = EQUIPMENT_BY_ID[id];
    if (!def) continue;
    mods.push(...def.modifiers);
  }
  for (const bonus of activeSetBonuses(state)) {
    mods.push(...bonus.modifiers);
  }
  return mods;
}

/* ------------------------------------------------------------------ */
/* V1-Boss-And-Build-Polish: 配装总加成汇总 + 一键安全分解冗余重复       */
/* ------------------------------------------------------------------ */

/** 双语属性名 + 展示单位（与 InventoryModal 侧 STAT_META 同口径）。 */
const BONUS_STAT_META: Record<BuildStatKey, { zh: string; en: string; unit: 'pct' | 'points' | 'flat' | 'sec' }> = {
  critChance: { zh: '暴击率', en: 'Crit chance', unit: 'points' },
  critDamage: { zh: '暴击伤害', en: 'Crit damage', unit: 'pct' },
  damage: { zh: '武器伤害', en: 'Weapon damage', unit: 'pct' },
  fireRate: { zh: '射速', en: 'Fire rate', unit: 'pct' },
  projectiles: { zh: '额外弹丸', en: 'Extra projectiles', unit: 'flat' },
  pierce: { zh: '穿透', en: 'Pierce', unit: 'flat' },
  maxHp: { zh: '最大生命', en: 'Max HP', unit: 'flat' },
  maxShield: { zh: '最大护盾', en: 'Max shield', unit: 'flat' },
  shieldRegen: { zh: '护盾回复', en: 'Shield regen', unit: 'pct' },
  shieldDelay: { zh: '护盾回复延迟', en: 'Shield regen delay', unit: 'sec' },
  maxEnergy: { zh: '最大能量', en: 'Max energy', unit: 'flat' },
  moveSpeed: { zh: '移动速度', en: 'Move speed', unit: 'pct' },
  dashCooldown: { zh: '冲刺冷却', en: 'Dash cooldown', unit: 'sec' },
  skillCooldown: { zh: '技能冷却', en: 'Skill cooldown', unit: 'pct' },
  skillPower: { zh: '技能强度', en: 'Skill power', unit: 'pct' },
  petDamage: { zh: '宠物伤害', en: 'Pet damage', unit: 'pct' },
  statusDuration: { zh: '异常状态持续', en: 'Status duration', unit: 'pct' },
  pickupRadius: { zh: '拾取范围', en: 'Pickup radius', unit: 'pct' },
  goldMult: { zh: '金币获取', en: 'Gold gain', unit: 'pct' },
  soulGemMult: { zh: '魂晶获取', en: 'Soul gem gain', unit: 'pct' },
  damageReduction: { zh: '减伤', en: 'Damage reduction', unit: 'pct' },
  shopPriceMult: { zh: '商店折扣', en: 'Shop prices', unit: 'pct' },
};

/** 汇总行数值格式（带符号；百分比取整、秒一位小数——同 UI formatValue 口径）。 */
function formatBonusValue(value: number, unit: 'pct' | 'points' | 'flat' | 'sec'): string {
  const sign = value > 0 ? '+' : '';
  if (unit === 'pct') return `${sign}${Math.round(value * 100)}%`;
  if (unit === 'points') return `${sign}${Math.round(value)}%`;
  if (unit === 'sec') return `${sign}${Math.round(value * 10) / 10}s`;
  return `${sign}${Math.round(value)}`;
}

/** 一条配装总加成汇总行（按 stat + op 合并后的紧凑双语行）。 */
export interface EquippedBonusRow {
  stat: BuildStatKey;
  op: 'add' | 'mul';
  /** 合并后的总值（add 直接累加；mul 为增量累加，展示 (1+Σ)× 语义）。 */
  value: number;
  /** 中文格式化行（如 `最大生命 +20`）。 */
  zh: string;
  /** 英文格式化行（如 `Max HP +20`）。 */
  en: string;
}

/**
 * 当前配装总加成汇总（纯函数）：聚合 7 个防具/饰品槽已穿戴装备 +
 * 已激活套装（2/3 件）的全部 `BuildModifier`，按 stat + op 合并成紧凑
 * 双语摘要行（含可选 `extraModifiers`，供武器等其他来源追加）。
 * 空装返回空数组。排序按 stat 字典序稳定输出。
 */
export function summarizeEquippedBonuses(
  state: InventoryState,
  opts?: { extraModifiers?: BuildModifier[] },
): EquippedBonusRow[] {
  const mods = [...activeEquipmentModifiers(state), ...(opts?.extraModifiers ?? [])];
  const agg = aggregateMods(mods);
  const rows: EquippedBonusRow[] = [];
  for (const { stat, op, value } of agg.values()) {
    const meta = BONUS_STAT_META[stat] ?? { zh: stat, en: stat, unit: 'flat' as const };
    const formatted = formatBonusValue(value, meta.unit);
    rows.push({ stat, op, value, zh: `${meta.zh} ${formatted}`, en: `${meta.en} ${formatted}` });
  }
  rows.sort((a, b) => a.stat.localeCompare(b.stat) || a.op.localeCompare(b.op));
  return rows;
}

/** `salvageDuplicateEquipment` 的返回。 */
export interface SalvageDuplicatesResult {
  /** 分解后的新背包状态（入参不变；无冗余时 === 入参引用）。 */
  next: InventoryState;
  /** 实际分解件数。 */
  salvagedCount: number;
  /** 魂晶总返还（逐件 `EquipmentDef.salvageSoulGems` 累加）。 */
  soulGems: number;
}

/**
 * 一键安全分解背包里未穿戴的冗余重复装备（纯函数，V1-Boss-And-Build-Polish）。
 *
 * 绝对安全不变式：
 *   - 绝不触碰已穿戴槽位、背包武器、消耗品、主线证物（只处理 `bagEquipment`）；
 *   - 某 defId 已穿在身上 → 背包里所有同 defId 均视为冗余，全部分解；
 *   - 某 defId 未穿在身上 → 背包里**必须至少保留 1 件**，只分解多出来的 n−1 件
 *     （绝不删光任何唯一收集件）；
 *   - 未知 id 原样保留（不分解、不丢弃）；
 *   - 魂晶按 `EquipmentDef.salvageSoulGems` 逐件累加。
 *
 * 无冗余时返回入参原引用（`salvagedCount: 0`），调用方零成本跳过。
 */
export function salvageDuplicateEquipment(state: InventoryState): SalvageDuplicatesResult {
  const wornIds = new Set<string>();
  for (const slot of EQUIP_SLOTS) {
    const id = state.equipped[slot];
    if (id) wornIds.add(id);
  }

  const keep: string[] = [];
  const keptPerDef = new Map<string, number>();
  let salvagedCount = 0;
  let soulGems = 0;
  for (const id of state.bagEquipment) {
    const def = EQUIPMENT_BY_ID[id];
    // 未知 id：原样保留（读档钳制归 normalizeInventoryState 管）。
    if (!def) {
      keep.push(id);
      continue;
    }
    // 已穿戴的同 defId：背包内所有副本均为冗余，全部分解。
    if (wornIds.has(id)) {
      salvagedCount += 1;
      soulGems += def.salvageSoulGems;
      continue;
    }
    // 未穿戴：每种至少保留 1 件，只分解多出来的 n−1 件。
    const kept = keptPerDef.get(id) ?? 0;
    if (kept >= 1) {
      salvagedCount += 1;
      soulGems += def.salvageSoulGems;
      continue;
    }
    keptPerDef.set(id, 1);
    keep.push(id);
  }

  if (salvagedCount === 0) return { next: state, salvagedCount: 0, soulGems: 0 };
  const next = cloneState(state);
  next.bagEquipment = keep;
  return { next, salvagedCount, soulGems };
}

/* ------------------------------------------------------------------ */
/* Compare (UI 绿 + / 红 - 对比)                                        */
/* ------------------------------------------------------------------ */

/** 一条属性差值。 */
export interface EquipmentStatDelta {
  stat: BuildStatKey;
  op: 'add' | 'mul';
  /** 候选装备的聚合值。 */
  candidate: number;
  /** 当前已装备的聚合值。 */
  equipped: number;
  /** candidate - equipped（UI 直接显示带符号）。 */
  delta: number;
}

/** 把一批 modifier 聚合成「按 stat + op」的数值表。 */
function aggregateMods(
  mods: BuildModifier[],
): Map<string, { stat: BuildStatKey; op: 'add' | 'mul'; value: number }> {
  const map = new Map<string, { stat: BuildStatKey; op: 'add' | 'mul'; value: number }>();
  for (const m of mods) {
    const key = `${m.stat}|${m.op}`;
    const cur = map.get(key);
    if (cur) cur.value += m.value;
    else map.set(key, { stat: m.stat, op: m.op, value: m.value });
  }
  return map;
}

/**
 * 比较「候选装备」与「当前已装备的同槽装备」。
 *
 * 返回逐项数值差值数组（按 stat 字典序稳定排序）：
 *   - `delta > 0` → 绿色 `+`
 *   - `delta < 0` → 红色 `-`
 *   - `delta = 0` → 中性（不显示）
 *
 * 任一侧为 undefined（该槽为空 / 候选不存在）时，仍返回另一侧的数值，
 * 便于 UI 显示"空槽 → 装备 +X"。
 */
export function compareEquipment(
  candidateId: string | undefined | null,
  equippedId: string | undefined | null,
): EquipmentStatDelta[] {
  const candidate = candidateId ? EQUIPMENT_BY_ID[candidateId] : undefined;
  const equipped = equippedId ? EQUIPMENT_BY_ID[equippedId] : undefined;

  const a = aggregateMods(candidate?.modifiers ?? []);
  const b = aggregateMods(equipped?.modifiers ?? []);

  const keys = new Set<string>([...a.keys(), ...b.keys()]);
  const out: EquipmentStatDelta[] = [];
  for (const key of keys) {
    const av = a.get(key);
    const bv = b.get(key);
    const stat = (av ?? bv)!.stat;
    const op = (av ?? bv)!.op;
    const candidateValue = av?.value ?? 0;
    const equippedValue = bv?.value ?? 0;
    const delta = candidateValue - equippedValue;
    if (delta === 0) continue; // 无差异不显示
    out.push({ stat, op, candidate: candidateValue, equipped: equippedValue, delta });
  }

  out.sort((x, y) =>
    x.stat === y.stat ? x.op.localeCompare(y.op) : x.stat.localeCompare(y.stat),
  );
  return out;
}

/* ------------------------------------------------------------------ */
/* Catalog helpers                                                     */
/* ------------------------------------------------------------------ */

/** 全部可装备物品（当前 = 卷一 14 件）。 */
export function allEquipment(): EquipmentDef[] {
  return VOL1_EQUIPMENT;
}

/** 按槽位种类筛装备（UI 列表分组用）。 */
export function equipmentBySlotKind(kind: EquipmentDef['slot']): EquipmentDef[] {
  return VOL1_EQUIPMENT.filter((e) => e.slot === kind);
}

/* ------------------------------------------------------------------ */
/* Bag weapons (V1-Playtest-Fix): 储藏 / 装配 / 分解                    */
/* ------------------------------------------------------------------ */

/** 背包武器分解返还魂晶（按武器稀有度；装备分解走 EquipmentDef.salvageSoulGems）。 */
export const BAG_WEAPON_SALVAGE_GEMS: Record<string, number> = {
  common: 4,
  rare: 8,
  epic: 14,
  legendary: 24,
};

/** 背包是否还有空位（上限 BAG_WEAPON_CAP）。 */
export function bagWeaponCapReached(state: InventoryState): boolean {
  return state.bagWeapons.length >= BAG_WEAPON_CAP;
}

/** 按 uid 找一把背包武器。 */
export function findBagWeapon(state: InventoryState, uid: string): BagWeaponEntry | undefined {
  return state.bagWeapons.find((w) => w.uid === uid);
}

/** 加入一件背包武器的结果。 */
export interface AddBagWeaponResult {
  state: InventoryState;
  /** false = 未知 uid / 背包已满（BAG_WEAPON_CAP）。 */
  added: boolean;
}

/**
 * 把一把武器收入背包（生成稳定 uid；词条快照跟随入包）。
 * 上限 `BAG_WEAPON_CAP`（24）满了则拒绝——引擎侧自行兜底（掉回地面等）。
 */
export function addBagWeapon(
  state: InventoryState,
  weaponId: string,
  entryOpts?: { uid?: string; affixes?: string[]; rng?: () => number },
): AddBagWeaponResult {
  if (!weaponId) return { state, added: false };
  if (bagWeaponCapReached(state)) return { state, added: false };
  const next = cloneState(state);
  next.bagWeapons.push({
    uid: entryOpts?.uid ?? makeBagWeaponUid(entryOpts?.rng),
    weaponId,
    ...(entryOpts?.affixes?.length ? { affixes: [...entryOpts.affixes] } : {}),
  });
  return { state: next, added: true };
}

/** 从背包移除一把武器（不退回；装配 / 分解内部用）。 */
function removeBagWeaponInternal(state: InventoryState, uid: string): InventoryState {
  const next = cloneState(state);
  next.bagWeapons = next.bagWeapons.filter((w) => w.uid !== uid);
  return next;
}

/** 装配一把背包武器到主/副手的结果。 */
export interface EquipBagWeaponResult {
  state: InventoryState;
  /** true = uid 命中且已从背包移除。 */
  ok: boolean;
  /** 被装配的武器（引擎据此写入主/副手槽 + 词条表）。 */
  equipped: { weaponId: string; affixes: string[] } | null;
  /** 原手武器（引擎据此自动退回背包——由调用方再调 addBagWeapon）。 */
  displaced: { weaponId: string; affixes: string[] } | null;
}

/**
 * 从背包装配一把武器到主手（hand=0）或副手（hand=1）。
 * 原手武器信息随 `displaced` 返回，由引擎侧退回背包（本函数不知道引擎
 * 的词条表，无法替它打包词条——纯函数层只搬运背包状态）。
 */
export function equipBagWeapon(
  state: InventoryState,
  uid: string,
  hand: 0 | 1,
  currentHands?: Array<{ weaponId?: string; affixes?: string[] }>,
): EquipBagWeaponResult {
  const entry = findBagWeapon(state, uid);
  if (!entry) return { state, ok: false, equipped: null, displaced: null };
  const removed = removeBagWeaponInternal(state, uid);
  const cur = currentHands?.[hand];
  return {
    state: removed,
    ok: true,
    equipped: { weaponId: entry.weaponId, affixes: entry.affixes ?? [] },
    displaced: cur?.weaponId ? { weaponId: cur.weaponId, affixes: cur.affixes ?? [] } : null,
  };
}

/** 分解一把背包武器的结果（gems 按稀有度表；uid 未命中 = 0）。 */
export interface SalvageBagWeaponResult {
  state: InventoryState;
  soulGems: number;
}

/**
 * 分解一把背包武器换魂晶（稀有度表 `BAG_WEAPON_SALVAGE_GEMS`）。
 * 装配中的武器不在背包里，天然不可分解（先卸下 / 先换装）。
 */
export function salvageBagWeapon(
  state: InventoryState,
  uid: string,
  rarityOf: (weaponId: string) => keyof typeof BAG_WEAPON_SALVAGE_GEMS | undefined,
): SalvageBagWeaponResult {
  const entry = findBagWeapon(state, uid);
  if (!entry) return { state, soulGems: 0 };
  const rarity = rarityOf(entry.weaponId);
  const gems = rarity ? (BAG_WEAPON_SALVAGE_GEMS[rarity] ?? 4) : 4;
  return { state: removeBagWeaponInternal(state, uid), soulGems: gems };
}
