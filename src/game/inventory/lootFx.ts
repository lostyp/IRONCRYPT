/**
 * IRONCRYPT — 地面掉落稀有度光柱规格（V1-Exploration-Loop · 卷一）。
 *
 * 纯函数：给一条地面 pickup 判定要不要画「柔和竖向稀有度光柱」，
 * 返回颜色 / 高度 / 宽度规格（engine.renderPickups 按 spec 绘制）。
 *
 * 覆盖（ARPG 爆装爽感，bigger 派单）：
 *   - 稀有 / 史诗 / 传说武器掉落 → 蓝 #38bdf8 / 橙 #f59e0b / 红 #f43f5e；
 *   - 主线证物（档案碎片 beacon）→ 琥珀 #fde047；
 *   - 普通武器 / 金币 / 魂晶 / 补给 → 不画（`null`），保持地面整洁。
 *
 * 颜色与 InventoryModal `RARITY_COLOR` 同一套语义，不新增色板。
 */

export interface DropPillarSpec {
  /** 光柱主色（竖向渐变自下而上淡出）。 */
  color: string;
  /** 光柱像素高度。 */
  height: number;
  /** 光柱像素宽度。 */
  width: number;
}

/** 证物光柱（琥珀）——碎片 beacon 是地面上的主线关键证物。 */
export const FRAGMENT_PILLAR: DropPillarSpec = { color: '#fde047', height: 46, width: 10 };

/** 武器稀有度 → 光柱规格（普通(undefined/unknown)不发光）。 */
const WEAPON_RARITY_PILLARS: Record<string, DropPillarSpec> = {
  rare: { color: '#38bdf8', height: 40, width: 10 },
  epic: { color: '#f59e0b', height: 44, width: 10 },
  legendary: { color: '#f43f5e', height: 48, width: 12 },
};

/**
 * 掉落光柱规格：稀有/史诗/传说武器与证物碎片给 spec，其余 `null`。
 * `weaponRarity` 传该 pickup 的武器稀有度（weapon/shop_weapon 才有）。
 */
export function dropPillarSpec(p: {
  type: string;
  weaponRarity?: string;
}): DropPillarSpec | null {
  if (p.type === 'fragment') return FRAGMENT_PILLAR;
  if (p.type === 'weapon' || p.type === 'shop_weapon') {
    const r = p.weaponRarity;
    if (r && r in WEAPON_RARITY_PILLARS) return WEAPON_RARITY_PILLARS[r];
  }
  return null;
}
