/**
 * IRONCRYPT — Diablo 式装备 / 武器属性差值对比（V1-Exploration-Loop · 卷一）。
 *
 * 零 DOM、零引擎依赖的纯函数层（与 equipmentManager 同目录约定一致）：
 *   - `compareEquipmentStats(candidate, current)`：候选装备 vs 同槽位当前
 *     已穿戴装备，按 `stat + op` 聚合输出差值行——`delta > 0` 正增益（绿）、
 *     `delta < 0` 负值（红）、`delta === 0` 持平（灰，**保留不隐藏**，
 *     与旧 `compareEquipment` 跳过零差不同——对比卡要展示完整数值语义）。
 *     当前槽位为空（`current` 缺省）时所有行均为正增益（纯新增）。
 *   - `resolveCompareSlot(def, state)`：候选装备将落入（或对比）的槽位。
 *     戒指双槽默认对比**空槽**优先；两戒都已被占时对比**较弱一槽**
 *     （聚合权重更小者）。
 *   - `compareWeaponStats(candidate, current)`：背包武器 vs 当前主手武器。
 *     基础伤害 / 射速 / 暴击率差值 = 候选 − 当前；**蓝耗（energyCost）
 *     反转**：差值 = 当前 − 候选（候选更省蓝 → 正 → 绿），保证
 *     「正 = 候选更优」的着色语义对所有行一致。
 *
 * 不在此文件：掉落判定（lootGrant）、穿脱状态机（equipmentManager）、
 * 渲染配色（UI 侧按 `tone` 着色）。
 */

import type { BuildModifier, BuildStatKey } from '../build/types';
import { EQUIP_SLOTS, type EquipmentDef, type EquipSlot, type InventoryState } from './types';
import { EQUIPMENT_BY_ID } from './vol1Items';

/* ------------------------------------------------------------------ */
/* Equipment compare                                                   */
/* ------------------------------------------------------------------ */

/** 一条装备属性差值行（`tone` 直接给 UI 着色：up=绿 / down=红 / flat=灰）。 */
export interface EquipmentStatDeltaRow {
  stat: BuildStatKey;
  op: 'add' | 'mul';
  /** 候选装备的聚合值。 */
  candidate: number;
  /** 当前已穿戴的聚合值（空槽 = 0）。 */
  current: number;
  /** candidate − current（带符号）。 */
  delta: number;
  tone: 'up' | 'down' | 'flat';
}

/** 把一批 modifier 聚合成「stat|op → 数值」表（纯函数）。 */
function aggregateMods(mods: BuildModifier[]): Map<string, { stat: BuildStatKey; op: 'add' | 'mul'; value: number }> {
  const map = new Map<string, { stat: BuildStatKey; op: 'add' | 'mul'; value: number }>();
  for (const m of mods) {
    const key = `${m.stat}|${m.op}`;
    const cur = map.get(key);
    if (cur) cur.value += m.value;
    else map.set(key, { stat: m.stat, op: m.op, value: m.value });
  }
  return map;
}

/** 按差值符号着色（>0 增益 / <0 负值 / =0 持平）。 */
function toneOf(delta: number): 'up' | 'down' | 'flat' {
  if (delta > 0) return 'up';
  if (delta < 0) return 'down';
  return 'flat';
}

/**
 * 候选装备 vs 同槽位当前装备的完整差值行（含持平行）。
 *
 * - 两侧都缺省 → 返回 `[]`（没有可展示的数值语义）；
 * - 当前为空（空槽）→ 所有行 `candidate − 0` 全为正增益；
 * - 候选缺省（如查看已穿戴装备的卸下损失）→ 全为负值行；
 * - 排序按 `stat` 字典序（同旧 `compareEquipment`，UI 顺序稳定）。
 */
export function compareEquipmentStats(
  candidate?: EquipmentDef | null,
  current?: EquipmentDef | null,
): EquipmentStatDeltaRow[] {
  const a = aggregateMods(candidate?.modifiers ?? []);
  const b = aggregateMods(current?.modifiers ?? []);
  if (a.size === 0 && b.size === 0) return [];

  const keys = new Set<string>([...a.keys(), ...b.keys()]);
  const out: EquipmentStatDeltaRow[] = [];
  for (const key of keys) {
    const av = a.get(key);
    const bv = b.get(key);
    const stat = (av ?? bv)!.stat;
    const op = (av ?? bv)!.op;
    const candidateValue = av?.value ?? 0;
    const currentValue = bv?.value ?? 0;
    const delta = candidateValue - currentValue;
    out.push({ stat, op, candidate: candidateValue, current: currentValue, delta, tone: toneOf(delta) });
  }
  out.sort((x, y) => (x.stat === y.stat ? x.op.localeCompare(y.op) : x.stat.localeCompare(y.stat)));
  return out;
}

/* ------------------------------------------------------------------ */
/* Ring dual-slot compare target                                       */
/* ------------------------------------------------------------------ */

/** 一个槽位上已穿戴装备的聚合权重（全部 modifier 绝对值求和）。 */
function equippedWeight(itemId: string | undefined): number {
  if (!itemId) return 0;
  const def = EQUIPMENT_BY_ID[itemId];
  if (!def) return 0;
  return def.modifiers.reduce((sum, m) => sum + Math.abs(m.value), 0);
}

/**
 * 两枚戒指都已被占时，返回**较弱**（聚合权重更小）的那枚槽位；
 * 权重持平（含双方都未知 id）→ 固定返回 `ring1`（稳定可测）。
 * 至少一枚空槽时返回 `null`（调用方直接用空槽，纯新增语义）。
 */
export function weakerOccupiedRing(state: InventoryState): EquipSlot | null {
  const has1 = Boolean(state.equipped.ring1);
  const has2 = Boolean(state.equipped.ring2);
  if (!has1 || !has2) return null;
  const w1 = equippedWeight(state.equipped.ring1);
  const w2 = equippedWeight(state.equipped.ring2);
  return w2 < w1 ? 'ring2' : 'ring1';
}

/**
 * 候选装备将落入 / 对比的槽位（戒指：空槽优先，其次较弱一槽）。
 * 非 ring 类直接映射同种槽位（helm/cloak/armor/boots/amulet）。
 */
export function resolveCompareSlot(def: EquipmentDef, state: InventoryState): EquipSlot {
  if (def.slot !== 'ring') {
    const direct = EQUIP_SLOTS.find((s) => s === def.slot);
    return (direct ?? 'armor') as EquipSlot;
  }
  if (!state.equipped.ring1) return 'ring1';
  if (!state.equipped.ring2) return 'ring2';
  return weakerOccupiedRing(state) ?? 'ring1';
}

/* ------------------------------------------------------------------ */
/* Weapon compare                                                      */
/* ------------------------------------------------------------------ */

/** 武器对比所需的最小字段（`WeaponDef` 的结构子集，零引擎依赖）。 */
export interface WeaponCompareSource {
  damage: number;
  fireRate: number;
  critChance: number;
  energyCost: number;
}

export type WeaponCompareKey = 'damage' | 'fireRate' | 'critChance' | 'energyCost';

/** 一条武器属性差值行（`delta > 0` 恒等于「候选更优」）。 */
export interface WeaponStatDeltaRow {
  key: WeaponCompareKey;
  label: { zh: string; en: string };
  candidate: number;
  current: number;
  /** damage/fireRate/crit: candidate − current；energyCost: current − candidate（越低越优）。 */
  delta: number;
  tone: 'up' | 'down' | 'flat';
  /** true = 蓝耗等「越低越优」的反转行（UI 提示用）。 */
  lowerIsBetter: boolean;
}

/**
 * 背包武器 vs 当前主手武器的四行差值：基础伤害 / 射速 / 暴击率 / 蓝耗。
 * - `current` 缺省（主手空）→ 三项正向为纯新增，蓝耗恒为持平灰
 *   （无当前蓝耗可省，不伪造增益）；
 * - 蓝耗行 delta 符号已反转：候选蓝耗更低 → 正（绿）。
 * - 行序固定：伤害 → 射速 → 暴击 → 蓝耗（UI 顺序稳定可测）。
 */
export function compareWeaponStats(
  candidate: WeaponCompareSource,
  current?: WeaponCompareSource | null,
): WeaponStatDeltaRow[] {
  const rows: Array<{
    key: WeaponCompareKey;
    label: { zh: string; en: string };
    candidate: number;
    current: number;
    delta: number;
    lowerIsBetter: boolean;
  }> = [
    {
      key: 'damage',
      label: { zh: '伤害', en: 'Damage' },
      candidate: candidate.damage,
      current: current?.damage ?? 0,
      delta: candidate.damage - (current?.damage ?? 0),
      lowerIsBetter: false,
    },
    {
      key: 'fireRate',
      label: { zh: '射速', en: 'Fire rate' },
      candidate: candidate.fireRate,
      current: current?.fireRate ?? 0,
      delta: candidate.fireRate - (current?.fireRate ?? 0),
      lowerIsBetter: false,
    },
    {
      key: 'critChance',
      label: { zh: '暴击率', en: 'Crit chance' },
      candidate: candidate.critChance,
      current: current?.critChance ?? 0,
      delta: candidate.critChance - (current?.critChance ?? 0),
      lowerIsBetter: false,
    },
    {
      key: 'energyCost',
      label: { zh: '蓝耗', en: 'Energy cost' },
      candidate: candidate.energyCost,
      current: current?.energyCost ?? 0,
      // 反转：候选更省蓝（更低）→ 正差值 → 绿。
      delta: current ? (current.energyCost ?? 0) - candidate.energyCost : 0,
      lowerIsBetter: true,
    },
  ];
  return rows.map((r) => ({ ...r, tone: toneOf(r.delta) }));
}
