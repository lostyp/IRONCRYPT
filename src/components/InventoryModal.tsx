/**
 * IRONCRYPT — InventoryModal (V1-Playtest-Fix): 经典 Diablo 双栏背包重做。
 *
 * 老板实机试玩反馈的根治（bigger 派单 · V1-Playtest-Fix）：
 *   - **左栏 · 9 槽对称人形纸娃娃（3×3 环绕英雄立绘）**
 *       上排：[披风/肩甲] [头盔] [项链]
 *       中排：[主手武器] [英雄立绘/胸甲] [副手武器]
 *       下排：[戒指 I]  [靴子] [戒指 II]
 *     每槽 58–64px 暗黑方格：256×256 高清主图（`assets/icons/inventory/
 *     <id>.png`，武器走 `wpn_<weaponId>.png`）+ 稀有度发光边框；
 *     下方展示已激活套装（2/3 件高亮）与攻防总览。
 *   - **右栏 · 经典 6×4（24 格）可视图标格子背包 + 底部详情对比卡**
 *     页签：全部 / 武器 / 防具饰品 / 消耗品 / 证物档案；可视图标方格网格
 *     （含空白格子占位、稀有度边框、部位小标签、堆叠角标）；单击选中在
 *     底部展示 96–112px 高清主图 + 与当前已装备同部位的绿升红降对比 +
 *     「装备(主/副手或对应槽)/使用/分解」按钮；双击快速装备/使用。
 *
 * Pure props-driven（零 localStorage / 零 meta 写入）——穿脱、入包武器
 * 装配、主副手互换、分解全部通过回调交给引擎侧完成。
 *
 * Visual language（铁墓色板，禁霓虹紫）:
 *   青铜 #c99762 / 深铁 #242736 / 琥珀金 #fde047 / 危险暗红 #f43f5e
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { audio } from '../game/audio';
import { tWeapon } from '../game/i18n';
import { t as tKey, tf as tFmt } from '../game/i18n';
import {
  salvageDuplicateEquipment,
  summarizeEquippedBonuses,
} from '../game/inventory/equipmentManager';
import type { BuildModifier, BuildStatKey } from '../game/build/types';
import { activeSetBonuses } from '../game/inventory/equipmentManager';
import {
  compareEquipmentStats,
  compareWeaponStats,
  resolveCompareSlot,
  type EquipmentStatDeltaRow,
  type WeaponStatDeltaRow,
} from '../game/inventory/compareStats';
import {
  CONSUMABLE_BY_ID,
  EQUIPMENT_BY_ID,
  KEY_ITEM_BY_ID,
} from '../game/inventory/vol1Items';
import {
  BAG_WEAPON_CAP,
  EQUIP_SLOTS,
  EQUIP_SLOT_LABELS,
  EQUIP_SLOT_SHORT_LABELS,
  PAPER_DOLL_LAYOUT,
  type BagWeaponEntry,
  type EquipSlot,
  type EquipmentDef,
  type EquipmentRarity,
  type InventoryState,
} from '../game/inventory/types';
import type { LanguageCode } from '../game/story/types';
import { getHeroPortraitDataUrl } from '../game/sprites';
import type { WeaponDef } from '../game/types';
import { WEAPONS } from '../game/data';
import { AFFIX_BY_ID } from '../game/weapons/affixes';
import { activateFocusedIn, moveNavFocus, useGamepadNav } from './useGamepadNav';

/** 全武器目录表（背包武器详情卡用 — 武器不一定在手）。 */
const WEAPON_CATALOG: Record<string, WeaponDef> = Object.fromEntries(
  WEAPONS.map((w) => [w.id, w]),
);

/* ------------------------------------------------------------------ */
/* Props                                                               */
/* ------------------------------------------------------------------ */

export interface InventoryModalProps {
  /** Current bag state (pure JSON, normalized by the caller). */
  inventory: InventoryState;
  /** Carried weapons (main + off-hand). */
  equippedWeapons: Array<{ weapon: WeaponDef; affixes?: string[] }>;
  lang: LanguageCode;
  /** Optional hero id: paper doll shows the hero's portrait in the center. */
  heroId?: string;
  /** Opened inside the Sanctuary hub (shows a "safe to organize" hint). */
  inSanctuary?: boolean;
  /** Equip a bag equipment (slot omitted = auto-resolve). */
  onEquip(itemId: string, slot?: EquipSlot): void;
  onUnequip(slot: EquipSlot): void;
  /** Salvage a bag equipment → soul gems. */
  onSalvage(itemId: string): void;
  /** V1-Boss-And-Build-Polish: salvage ALL redundant duplicate bag equipment → soul gems. */
  onSalvageDuplicates(): void;
  onUseConsumable(itemId: string): void;
  /** V1-Playtest-Fix: equip a bag weapon to main (0) / off (1) hand. */
  onEquipBagWeapon(uid: string, hand: 0 | 1): void;
  /** V1-Playtest-Fix: swap main/off hands. */
  onSwapHands(): void;
  /** V1-Playtest-Fix: salvage a bag weapon → soul gems. */
  onSalvageBagWeapon(uid: string): void;
  onClose(): void;
}

/* ------------------------------------------------------------------ */
/* Icons                                                               */
/* ------------------------------------------------------------------ */

const INVENTORY_ICON_BASE = 'assets/icons/inventory';

/**
 * 256×256 高清主图（制作：bigger · 本地 SD 定稿）。装备/消耗品/证物走
 * `<id>.png`，背包武器走 `wpn_<weaponId>.png`；缺图回落首字母徽标。
 */
function ItemIcon({
  id,
  size = 48,
  frameColor = '#3f4a63',
  glow = false,
  smooth = true,
}: {
  id: string;
  size?: number;
  frameColor?: string;
  glow?: boolean;
  smooth?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <span
      className="inline-flex items-center justify-center shrink-0 overflow-hidden bg-[#0b0d14]"
      style={{
        width: size,
        height: size,
        border: `1px solid ${frameColor}`,
        boxShadow: glow
          ? `inset 0 0 0 1px rgba(0,0,0,0.55), 0 0 ${Math.round(size * 0.22)}px ${frameColor}66`
          : 'inset 0 0 0 1px rgba(0,0,0,0.55)',
        padding: 1,
      }}
    >
      {failed ? (
        <span
          className="font-pixel-display leading-none text-[#c99762]"
          style={{ fontSize: Math.max(8, Math.round(size * 0.5)) }}
        >
          {id.replace(/^wpn_/, '').charAt(0).toUpperCase()}
        </span>
      ) : (
        <img
          src={`${INVENTORY_ICON_BASE}/${id}.png`}
          alt=""
          className="w-full h-full object-cover"
          style={{ imageRendering: smooth ? 'auto' : 'pixelated' }}
          onError={() => setFailed(true)}
        />
      )}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Palette / labels                                                    */
/* ------------------------------------------------------------------ */

const RARITY_COLOR: Record<EquipmentRarity, string> = {
  common: '#94a3b8',
  rare: '#38bdf8',
  epic: '#f59e0b',
  legendary: '#f43f5e',
};

const RARITY_LABEL: Record<EquipmentRarity, { zh: string; en: string }> = {
  common: { zh: '普通', en: 'Common' },
  rare: { zh: '稀有', en: 'Rare' },
  epic: { zh: '史诗', en: 'Epic' },
  legendary: { zh: '传说', en: 'Legendary' },
};

type StatUnit = 'pct' | 'points' | 'flat' | 'sec';

const STAT_META: Record<BuildStatKey, { zh: string; en: string; unit: StatUnit }> = {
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

function formatValue(value: number, unit: StatUnit): string {
  const sign = value > 0 ? '+' : '';
  if (unit === 'pct') return `${sign}${Math.round(value * 100)}%`;
  if (unit === 'points') return `${sign}${Math.round(value)}%`;
  if (unit === 'sec') return `${sign}${Math.round(value * 10) / 10}s`;
  return `${sign}${Math.round(value)}`;
}

function statUnit(stat: BuildStatKey): StatUnit {
  return (STAT_META[stat] ?? { unit: 'flat' as StatUnit }).unit;
}

function statLabel(stat: BuildStatKey, lang: LanguageCode): string {
  const meta = STAT_META[stat];
  if (!meta) return stat;
  return lang === 'zh' ? meta.zh : meta.en;
}

function formatModifier(m: BuildModifier, lang: LanguageCode): string {
  const meta = STAT_META[m.stat] ?? { zh: m.stat, en: m.stat, unit: 'flat' as StatUnit };
  const label = lang === 'zh' ? meta.zh : meta.en;
  return `${label} ${formatValue(m.value, meta.unit)}`;
}

/** 攻防总览：把一批 modifier 聚合成按 stat+op 的稳定列表。 */
function aggregateForSummary(mods: BuildModifier[]): BuildModifier[] {
  const map = new Map<string, BuildModifier>();
  for (const m of mods) {
    const key = `${m.stat}|${m.op}`;
    const cur = map.get(key);
    if (cur) cur.value += m.value;
    else map.set(key, { ...m });
  }
  return Array.from(map.values()).sort(
    (a, b) => a.stat.localeCompare(b.stat) || a.op.localeCompare(b.op),
  );
}

type TabId = 'all' | 'weapons' | 'gear' | 'supplies' | 'clues';

const TAB_LABEL: Record<TabId, { zh: string; en: string }> = {
  all: { zh: '全部', en: 'All' },
  weapons: { zh: '武器', en: 'Weapons' },
  gear: { zh: '防具饰品', en: 'Gear' },
  supplies: { zh: '消耗品', en: 'Supplies' },
  clues: { zh: '证物档案', en: 'Evidence' },
};

const TAB_ORDER: TabId[] = ['all', 'weapons', 'gear', 'supplies', 'clues'];

/** 部位小标签（可视格子右下角，防具/饰品 2 字、武器「武」）。 */
const SLOT_PART_TAG: Record<EquipSlot, { zh: string; en: string }> = {
  helm: { zh: '盔', en: 'HLM' },
  cloak: { zh: '披', en: 'CLK' },
  armor: { zh: '甲', en: 'ARM' },
  boots: { zh: '靴', en: 'BTS' },
  amulet: { zh: '坠', en: 'AML' },
  ring1: { zh: '戒', en: 'RG1' },
  ring2: { zh: '戒', en: 'RG2' },
};

/** 消耗品效果类型双语文案。 */
const EFFECT_LABEL: Record<string, { zh: string; en: string }> = {
  heal: { zh: '回血', en: 'Heal' },
  shield: { zh: '回盾', en: 'Shield' },
  enchant_frost: { zh: '寒霜附魔', en: 'Frost enchant' },
  enchant_ash: { zh: '灰烬附魔', en: 'Ash enchant' },
  lockpick: { zh: '开锁', en: 'Lockpick' },
};

/* ------------------------------------------------------------------ */
/* Bag cells                                                           */
/* ------------------------------------------------------------------ */

type BagCell =
  | { kind: 'bag_weapon'; uid: string; weaponId: string; affixes?: string[] }
  | { kind: 'equipment'; id: string }
  | { kind: 'consumable'; id: string; count: number }
  | { kind: 'key'; id: string }
  | { kind: 'worn'; slot: EquipSlot; id: string };

/** ring 类物品的自动落位（镜像 equipmentManager.resolveEquipSlot）。 */
function ringTargetSlot(inventory: InventoryState): EquipSlot {
  if (!inventory.equipped.ring1) return 'ring1';
  if (!inventory.equipped.ring2) return 'ring2';
  return 'ring1';
}

/** 候选装备将落入（或已占据）的槽位。 */
function targetSlotOf(def: EquipmentDef, inventory: InventoryState): EquipSlot {
  if (def.slot === 'ring') return ringTargetSlot(inventory);
  return (EQUIP_SLOTS.find((s) => s === def.slot) ?? 'armor') as EquipSlot;
}

/** 同槽位当前已穿戴的装备 id（对比卡用）。 */
function equippedIdForSlot(slot: EquipSlot, inventory: InventoryState): string | undefined {
  return inventory.equipped[slot];
}

/** 差值行着色（V1-Exploration-Loop：正增益绿 / 负值红 / 持平灰）。 */
function deltaToneColor(tone: 'up' | 'down' | 'flat'): string {
  if (tone === 'up') return '#4ade80';
  if (tone === 'down') return '#f87171';
  return '#94a3b8';
}

/** 武器差值行数值格式（伤害/蓝耗取整、射速一位小数、暴击率带 %）。 */
function formatWeaponDelta(row: WeaponStatDeltaRow): string {
  const abs = Math.abs(row.delta);
  const sign = row.delta > 0 ? '+' : row.delta < 0 ? '-' : '±';
  if (row.key === 'critChance') return `${sign}${Math.round(abs)}%`;
  if (row.key === 'fireRate') return `${sign}${Math.round(abs * 10) / 10}`;
  return `${sign}${Math.round(abs)}`;
}

function cellRarityColor(cell: BagCell): string {
  if (cell.kind === 'bag_weapon') {
    // 武器稀有度不在 cell 内 — UI 从 equippedWeapons 同款表外取（引擎传 id 查）；
    // 这里用中性铜色兜底，具体稀有度由详情卡展示。
    return '#3f4a63';
  }
  if (cell.kind === 'equipment') {
    const def = EQUIPMENT_BY_ID[cell.id];
    return def ? RARITY_COLOR[def.rarity] : '#3f4a63';
  }
  return '#3f4a63';
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export const InventoryModal: React.FC<InventoryModalProps> = ({
  inventory,
  equippedWeapons,
  lang,
  heroId,
  inSanctuary = false,
  onEquip,
  onUnequip,
  onSalvage,
  onSalvageDuplicates,
  onUseConsumable,
  onEquipBagWeapon,
  onSwapHands,
  onSalvageBagWeapon,
  onClose,
}) => {
  const isZh = lang === 'zh';
  const t = useCallback((x: { zh: string; en: string }) => (isZh ? x.zh : x.en), [isZh]);

  const [tab, setTab] = useState<TabId>('all');
  const [sel, setSel] = useState<BagCell | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  /* V1-E: gamepad/keyboard loop — dpad walks buttons in DOM order, A activates, B closes. */
  useGamepadNav(
    {
      onA: () => activateFocusedIn(bodyRef.current),
      onB: () => {
        audio.uiClick();
        onClose();
      },
      onUp: () => moveNavFocus(bodyRef.current, -1),
      onDown: () => moveNavFocus(bodyRef.current, 1),
      onLeft: () => moveNavFocus(bodyRef.current, -1),
      onRight: () => moveNavFocus(bodyRef.current, 1),
    },
    true,
  );

  /* Esc close (capture; never leaks into the paused engine). */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      e.stopPropagation();
      if (e.code === 'Escape' || e.code === 'KeyI') {
        e.preventDefault();
        audio.uiClick();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  /* ---------------------------- derived data ---------------------------- */

  const setBonuses = useMemo(() => activeSetBonuses(inventory), [inventory]);

  const statSummary = useMemo(
    () => aggregateForSummary(
      // 已装备 7 槽 + 套装（activeSetBonuses 已含套装档位数值）。
      EQUIP_SLOTS.flatMap((slot) => {
        const id = inventory.equipped[slot];
        const def = id ? EQUIPMENT_BY_ID[id] : undefined;
        return def ? def.modifiers : [];
      }),
    ),
    [inventory],
  );
  const activeTierMods = useMemo(
    () => setBonuses.flatMap((b) => (b.tier ? b.modifiers : [])),
    [setBonuses],
  );

  // V1-Boss-And-Build-Polish: 配装总加成汇总（7 槽 + 套装按 stat+op 合并）+ 冗余重复预览。
  const bonusRows = useMemo(() => summarizeEquippedBonuses(inventory), [inventory]);
  const dupes = useMemo(() => salvageDuplicateEquipment(inventory), [inventory]);

  const bagCells = useMemo<BagCell[]>(() => {
    const cells: BagCell[] = [];
    for (const w of inventory.bagWeapons) {
      cells.push({ kind: 'bag_weapon', uid: w.uid, weaponId: w.weaponId, affixes: w.affixes });
    }
    for (const id of inventory.bagEquipment) {
      cells.push({ kind: 'equipment', id });
    }
    for (const [id, count] of Object.entries(inventory.consumables)) {
      if (count > 0) cells.push({ kind: 'consumable', id, count });
    }
    for (const id of inventory.keyItems) {
      cells.push({ kind: 'key', id });
    }
    return cells;
  }, [inventory]);

  const shownCells = useMemo<BagCell[]>(() => {
    if (tab === 'all') return bagCells;
    return bagCells.filter((c) =>
      tab === 'weapons'
        ? c.kind === 'bag_weapon'
        : tab === 'gear'
          ? c.kind === 'equipment'
          : tab === 'supplies'
            ? c.kind === 'consumable'
            : c.kind === 'key',
    );
  }, [bagCells, tab]);

  const weaponById = useCallback(
    (id: string): WeaponDef | undefined => WEAPON_CATALOG[id],
    [],
  );

  /* ------------------------------ actions ------------------------------ */

  const quickAction = useCallback(
    (cell: BagCell) => {
      switch (cell.kind) {
        case 'bag_weapon':
          audio.pickupWeapon();
          onEquipBagWeapon(cell.uid, 0);
          break;
        case 'equipment':
          audio.pickupWeapon();
          onEquip(cell.id);
          break;
        case 'consumable':
          onUseConsumable(cell.id);
          break;
        default:
          break;
      }
    },
    [onEquip, onEquipBagWeapon, onUseConsumable],
  );

  /* --------------------------- detail card data ------------------------- */

  const detail = useMemo(() => {
    if (!sel) return null;
    if (sel.kind === 'bag_weapon') {
      const w = WEAPON_CATALOG[sel.weaponId];
      // V1-Exploration-Loop: 与当前主手武器四行差值（蓝耗越低越优，行内已反转符号）。
      const main = equippedWeapons[0]?.weapon ?? null;
      return {
        kind: 'bag_weapon' as const,
        uid: sel.uid,
        weaponId: sel.weaponId,
        affixes: sel.affixes ?? [],
        weaponCompareRows: w ? compareWeaponStats(w, main) : [],
        mainWeaponName: main ? tWeapon(main, lang).name : null,
      };
    }
    if (sel.kind === 'equipment') {
      const def = EQUIPMENT_BY_ID[sel.id];
      if (!def) return null;
      // V1-Exploration-Loop: 戒指空槽优先、双占比弱槽；含持平行（灰）。
      const slot = resolveCompareSlot(def, inventory);
      const currentId = equippedIdForSlot(slot, inventory);
      const currentDef = currentId ? EQUIPMENT_BY_ID[currentId] : undefined;
      return { kind: 'equipment' as const, def, slot, compareRows: compareEquipmentStats(def, currentDef), worn: false };
    }
    if (sel.kind === 'worn') {
      const def = EQUIPMENT_BY_ID[sel.id];
      if (!def) return null;
      // 已穿戴装备：vs 空槽 → 全为负值（卸下损失）。
      return { kind: 'equipment' as const, def, slot: sel.slot, compareRows: compareEquipmentStats(undefined, def), worn: true };
    }
    if (sel.kind === 'consumable') {
      const def = CONSUMABLE_BY_ID[sel.id];
      return def ? { kind: 'consumable' as const, def, count: sel.count } : null;
    }
    const def = KEY_ITEM_BY_ID[sel.id];
    return def ? { kind: 'key' as const, def } : null;
  }, [sel, inventory, equippedWeapons, lang]);

  /* ------------------------------ render ------------------------------- */

  const renderDollSlot = (slot: EquipSlot) => {
    const id = inventory.equipped[slot];
    const def = id ? EQUIPMENT_BY_ID[id] : undefined;
    const frame = def ? RARITY_COLOR[def.rarity] : '#334155';
    return (
      <button
        key={slot}
        type="button"
        onClick={() => {
          audio.uiClick();
          if (def) setSel({ kind: 'worn', slot, id: def.id });
        }}
        title={def ? `${t(def.name)} — ${t(EQUIP_SLOT_LABELS[slot])}` : t(EQUIP_SLOT_LABELS[slot])}
        className={`relative w-[60px] h-[60px] flex flex-col items-center justify-center overflow-hidden cursor-pointer transition-transform ${
          def
            ? 'bg-[#14151f] weapon-slot-active hover:-translate-y-0.5'
            : 'bg-[#0f111a] border-2 border-dashed border-[#2c3140] hover:border-[#47506b] cursor-default'
        }`}
        style={def ? { borderColor: frame } : undefined}
      >
        {def ? (
          <>
            <ItemIcon id={def.id} size={52} frameColor={frame} glow={def.rarity === 'epic' || def.rarity === 'legendary'} />
            <span
              className="absolute bottom-0 inset-x-0 text-[7px] font-pixel-display bg-black/80 text-center leading-tight py-0.5"
              style={{ color: frame }}
            >
              {t(EQUIP_SLOT_SHORT_LABELS[slot])}
            </span>
          </>
        ) : (
          <>
            <span className="font-pixel-display text-[9px] text-[#3d4459]">
              {t(EQUIP_SLOT_SHORT_LABELS[slot])}
            </span>
            <span className="text-[7px] font-pixel-ui text-[#2c3140] mt-0.5">{t({ zh: '空', en: 'empty' })}</span>
          </>
        )}
      </button>
    );
  };

  const renderHandSlot = (hand: 0 | 1) => {
    const entry = equippedWeapons[hand];
    const w = entry?.weapon;
    const frame = w ? RARITY_COLOR[w.rarity as EquipmentRarity] ?? '#c99762' : '#334155';
    return (
      <div className="flex flex-col items-center gap-1">
        <div
          className={`relative w-[60px] h-[60px] flex flex-col items-center justify-center overflow-hidden ${
            w ? 'bg-[#14151f] weapon-slot-active' : 'bg-[#0f111a] border-2 border-dashed border-[#2c3140]'
          }`}
          style={w ? { borderColor: frame } : undefined}
          title={w ? tWeapon(w, lang).name : hand === 0 ? t({ zh: '主手武器', en: 'Main hand' }) : t({ zh: '副手武器', en: 'Off hand' })}
        >
          {w ? (
            <>
              <ItemIcon id={`wpn_${w.id}`} size={52} frameColor={frame} glow />
              <span className="absolute top-0 left-1 text-[7px] font-pixel-display text-[#94a3b8]">
                {hand === 0 ? (isZh ? '主' : 'M') : isZh ? '副' : 'O'}
              </span>
            </>
          ) : (
            <span className="font-pixel-display text-[9px] text-[#3d4459]">{hand === 0 ? (isZh ? '主手' : 'MAIN') : isZh ? '副手' : 'OFF'}</span>
          )}
        </div>
        <span className="text-[8px] font-pixel-display text-[#c99762] truncate max-w-[64px] text-center">
          {w ? tWeapon(w, lang).name : '—'}
        </span>
      </div>
    );
  };

  const renderBagGridCell = (cell: BagCell | null, idx: number) => {
    if (!cell) {
      return (
        <div
          key={`empty-${idx}`}
          className="w-[46px] h-[46px] bg-[#0b0d13] border border-dashed border-[#232839]"
          title={t({ zh: '空格子', en: 'Empty slot' })}
        />
      );
    }
    const frame = cellRarityColor(cell);
    const iconId =
      cell.kind === 'bag_weapon'
        ? `wpn_${cell.weaponId}`
        : cell.kind === 'equipment'
          ? cell.id
          : cell.kind === 'consumable'
            ? cell.id
            : cell.id;
    const partTag =
      cell.kind === 'bag_weapon'
        ? t({ zh: '武', en: 'WPN' })
        : cell.kind === 'equipment'
          ? t(SLOT_PART_TAG[targetSlotOf(EQUIPMENT_BY_ID[cell.id] ?? ({ slot: 'armor' } as EquipmentDef), inventory)])
          : cell.kind === 'consumable'
            ? t({ zh: '耗', en: 'USE' })
            : t({ zh: '证', en: 'EV' });
    const selected =
      sel &&
      ((sel.kind === 'bag_weapon' && cell.kind === 'bag_weapon' && sel.uid === cell.uid) ||
        (sel.kind === 'equipment' && cell.kind === 'equipment' && sel.id === cell.id) ||
        (sel.kind === 'consumable' && cell.kind === 'consumable' && sel.id === cell.id) ||
        (sel.kind === 'key' && cell.kind === 'key' && sel.id === cell.id));
    return (
      <button
        // V1-Boss-And-Build-Polish: 重复件入包后 id 可重复，拼 idx 保 key 唯一
        key={cell.kind === 'bag_weapon' ? `bw-${cell.uid}-${idx}` : `${cell.kind}-${cell.id}-${idx}`}
        type="button"
        onClick={() => {
          audio.uiClick();
          setSel(cell);
        }}
        onDoubleClick={() => quickAction(cell)}
        onContextMenu={(e) => {
          // V1-Exploration-Loop: 右键速装/切换 — 武器装副手，装备直接穿戴，消耗品使用。
          e.preventDefault();
          switch (cell.kind) {
            case 'bag_weapon':
              audio.pickupWeapon();
              onEquipBagWeapon(cell.uid, 1);
              break;
            case 'equipment':
              audio.pickupWeapon();
              onEquip(cell.id);
              break;
            case 'consumable':
              onUseConsumable(cell.id);
              break;
            default:
              break; // 证物档案不可使用
          }
        }}
        title={
          cell.kind === 'bag_weapon'
            ? (weaponById(cell.weaponId)?.name ?? cell.weaponId)
            : cell.kind === 'equipment'
              ? t(EQUIPMENT_BY_ID[cell.id]?.name ?? { zh: cell.id, en: cell.id })
              : cell.kind === 'consumable'
                ? t(CONSUMABLE_BY_ID[cell.id]?.name ?? { zh: cell.id, en: cell.id })
                : t(KEY_ITEM_BY_ID[cell.id]?.name ?? { zh: cell.id, en: cell.id })
        }
        className={`relative w-[46px] h-[46px] bg-[#10121b] border flex items-center justify-center overflow-hidden cursor-pointer transition-transform hover:-translate-y-0.5 ${
          selected ? 'weapon-slot-active -translate-y-0.5' : ''
        }`}
        style={{ borderColor: selected ? '#facc15' : frame }}
      >
        <ItemIcon id={iconId} size={40} frameColor={frame} />
        <span className="absolute bottom-0 right-0 px-0.5 text-[7px] font-pixel-display bg-black/80 text-[#cbd5e1] leading-tight">
          {partTag}
        </span>
        {cell.kind === 'consumable' && (
          <span className="absolute top-0 right-0 px-1 text-[8px] font-pixel-display bg-black/85 text-[#fde047] border border-[#3f4a63] leading-tight tabular-nums">
            ×{cell.count}
          </span>
        )}
      </button>
    );
  };

  // 6×4 = 24 可视格子（不足补空白占位；超出自然扩展）。
  const gridCells: Array<BagCell | null> = [...shownCells];
  while (gridCells.length < 24) gridCells.push(null);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-3 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label={t({ zh: '背包与装备', en: 'Inventory & Equipment' })}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          audio.uiClick();
          onClose();
        }
      }}
    >
      <div className="pixel-frame w-[min(98vw,1040px)] max-h-[94vh] flex flex-col overflow-hidden text-[#f1f5f9]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 bg-[#1d1a17] border-b-2 border-[#12100e] shrink-0">
          <div>
            <h2 className="font-pixel-display text-sm sm:text-base text-[#fde047]">
              {t({ zh: '背包 · 装备 · 证物', en: 'BAG · GEAR · EVIDENCE' })}
            </h2>
            <p className="text-xs text-[#94a3b8] mt-1">
              {inSanctuary
                ? t({ zh: '圣所内整理装备，出墓即刻生效', en: 'Organize in the Sanctuary — takes effect on entry' })
                : t({ zh: '局内换装即时生效 · 双击快速装备/使用', en: 'Live-effective in runs · double-click to equip/use' })}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-pixel-display text-[10px] text-[#94a3b8] tabular-nums">
              {t({ zh: '武器仓', en: 'Stash' })} {inventory.bagWeapons.length}/{BAG_WEAPON_CAP}
            </span>
            <button
              type="button"
              onClick={() => {
                audio.uiClick();
                onClose();
              }}
              className="pixel-btn bg-[#475569] hover:bg-[#64748b] text-white font-pixel-display text-[10px] px-3 py-2 cursor-pointer"
            >
              {t({ zh: '关闭 (Esc/I)', en: 'Close (Esc/I)' })}
            </button>
          </div>
        </div>

        {/* Body: paper doll left / icon grid right */}
        <div ref={bodyRef} className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-4 p-4 overflow-y-auto pixel-scroll">
          {/* ------------------- LEFT: 9-slot paper doll ------------------- */}
          <div className="flex flex-col gap-3 lg:w-[268px]">
            <div className="pixel-frame-dark p-3 flex flex-col items-center gap-2">
              <div className="font-pixel-display text-[11px] text-[#fde047] self-start">
                {t({ zh: '纸娃娃 · 9 槽', en: 'PAPER DOLL · 9 SLOTS' })}
              </div>

              {/* 上排：披风 / 头盔 / 项链 */}
              <div className="grid grid-cols-3 gap-2">
                {renderDollSlot('cloak')}
                {renderDollSlot('helm')}
                {renderDollSlot('amulet')}
              </div>
              {/* 中排：主手 / 英雄立绘+胸甲 / 副手 */}
              <div className="grid grid-cols-3 gap-2 items-center">
                {renderHandSlot(0)}
                <div className="relative flex flex-col items-center">
                  <div
                    className="w-[92px] h-[108px] bg-[#0f1119] border-2 overflow-hidden"
                    style={{ borderColor: heroId ? '#c99762' : '#2c3140' }}
                  >
                    {heroId ? (
                      <img
                        src={getHeroPortraitDataUrl(heroId)}
                        alt={t({ zh: '英雄立绘', en: 'Hero' })}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover pixelated"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center font-pixel-display text-[10px] text-[#3d4459]">
                        {t({ zh: '英雄', en: 'HERO' })}
                      </div>
                    )}
                  </div>
                </div>
                {renderHandSlot(1)}
              </div>
              {/* 胸甲槽（立绘下方，3 列网格居中列） */}
              <div className="grid grid-cols-3 gap-2 w-full">
                <div className="col-start-2 flex justify-center">{renderDollSlot('armor')}</div>
              </div>
              {/* 下排：戒指 I / 靴子 / 戒指 II */}
              <div className="grid grid-cols-3 gap-2">
                {renderDollSlot('ring1')}
                {renderDollSlot('boots')}
                {renderDollSlot('ring2')}
              </div>

              <button
                type="button"
                onClick={() => {
                  audio.uiClick();
                  onSwapHands();
                }}
                className="pixel-btn w-full bg-[#5a3e28] hover:bg-[#7a5636] text-[#fde047] font-pixel-display text-[10px] py-2 cursor-pointer"
              >
                {t({ zh: '⇄ 一键互换主副手', en: '⇄ SWAP HANDS' })}
              </button>
            </div>

            {/* 套装（2/3 件高亮） */}
            <div className="pixel-frame-dark p-3 flex flex-col gap-1.5">
              <div className="font-pixel-display text-[11px] text-[#fde047]">
                {t({ zh: '套装加成', en: 'SET BONUSES' })}
              </div>
              {setBonuses.length === 0 ? (
                <div className="text-[10px] font-pixel-ui text-[#64748b]">
                  {t({ zh: '穿戴同套装 2/3 件激活', en: 'Wear 2/3 pieces of a set to activate' })}
                </div>
              ) : (
                setBonuses.map((b) => (
                  <div
                    key={b.set.id}
                    className={`px-2 py-1.5 border ${b.tier ? 'border-[#facc15]/70 bg-[#1d1a14]' : 'border-[#232839] bg-[#12141c] opacity-70'}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="font-pixel-display text-[10px]"
                        style={{ color: b.tier ? '#fde047' : b.set.accent ?? '#c99762' }}
                      >
                        {t(b.set.name)}
                      </span>
                      <span className="font-pixel-display text-[9px] text-[#94a3b8] tabular-nums">
                        {b.pieces}/3 {b.tier ? '✓' : ''}
                      </span>
                    </div>
                    <div className="text-[9px] font-pixel-ui text-[#94a3b8] leading-snug mt-0.5">
                      {b.tier ? t(b.tierDesc) : t(b.set.desc)}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* 攻防总览 */}
            <div className="pixel-frame-dark p-3 flex flex-col gap-1">
              <div className="font-pixel-display text-[11px] text-[#fde047]">
                {t({ zh: '攻防总览', en: 'STAT OVERVIEW' })}
              </div>
              {statSummary.length === 0 && activeTierMods.length === 0 ? (
                <div className="text-[10px] font-pixel-ui text-[#64748b]">
                  {t({ zh: '尚未穿戴装备', en: 'No gear worn' })}
                </div>
              ) : (
                <>
                  {statSummary.map((m) => (
                    <div key={`${m.stat}-${m.op}`} className="text-[10px] font-pixel-ui text-[#cbd5e1] tabular-nums">
                      {formatModifier(m, lang)}
                    </div>
                  ))}
                  {activeTierMods.map((m, i) => (
                    <div key={`set-${i}`} className="text-[10px] font-pixel-ui text-[#fde047] tabular-nums">
                      {formatModifier(m, lang)}
                    </div>
                  ))}
                </>
              )}
            </div>

            {/* V1-Boss-And-Build-Polish: 当前配装总加成（合并汇总标签条，空装显示提示不撑高） */}
            <div className="pixel-frame-dark p-3 flex flex-col gap-1.5">
              <div className="font-pixel-display text-[11px] text-[#fde047]">
                {tKey('bag.bonusTitle', lang)}
              </div>
              {bonusRows.length === 0 ? (
                <div className="text-[10px] font-pixel-ui text-[#64748b]">
                  {tKey('bag.bonusEmpty', lang)}
                </div>
              ) : (
                <div className="flex flex-wrap gap-1">
                  {bonusRows.map((row) => (
                    <span
                      key={`${row.stat}-${row.op}`}
                      title={row.op === 'mul' ? '×' : '+'}
                      className="px-1.5 py-0.5 bg-[#10141f] border border-[#2c3140] text-[9px] font-pixel-ui text-[#7dd3fc] tabular-nums whitespace-nowrap"
                    >
                      {lang === 'zh' ? row.zh : row.en}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ------------------- RIGHT: icon grid + detail ------------------- */}
          <div className="flex flex-col gap-3 min-w-0">
            {/* Tabs */}
            <div className="flex flex-wrap items-center gap-1.5">
              {TAB_ORDER.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    audio.uiClick();
                    setTab(id);
                    setSel(null);
                  }}
                  className={`px-3 py-1.5 font-pixel-display text-[10px] border-2 cursor-pointer ${
                    tab === id
                      ? 'weapon-slot-active text-[#fef08a]'
                      : 'pixel-frame-dark text-[#cbd5e1] hover:border-[#64748b]'
                  }`}
                >
                  {t(TAB_LABEL[id])}
                </button>
              ))}
              <span className="ml-auto text-[10px] font-pixel-ui text-[#64748b] tabular-nums">
                {shownCells.length} / 24+
              </span>
            </div>

            {/* V1-Boss-And-Build-Polish: 一键安全分解多余重复装备（无冗余时不渲染，零视觉干扰） */}
            {dupes.salvagedCount > 0 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  title={tKey('bag.salvageDuplicatesTip', lang)}
                  onClick={() => {
                    audio.uiClick();
                    onSalvageDuplicates();
                  }}
                  className="pixel-btn bg-[#4a2a2a] hover:bg-[#6a3a3a] text-[#fca5a5] font-pixel-display text-[10px] px-3 py-1.5 cursor-pointer whitespace-nowrap"
                >
                  {tFmt('bag.salvageDuplicates', { n: dupes.salvagedCount, gems: dupes.soulGems }, lang)}
                </button>
                <span className="text-[9px] font-pixel-ui text-[#64748b] truncate">
                  {tKey('bag.salvageDuplicatesTip', lang)}
                </span>
              </div>
            )}

            {/* 6×4 visible icon grid */}
            <div className="pixel-frame-dark p-3">
              <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
                {gridCells.map((c, i) => renderBagGridCell(c, i))}
              </div>
              {/* V1-Exploration-Loop: 极简操作提示 */}
              <div className="mt-2 text-[9px] font-pixel-ui text-[#64748b]">
                {t({ zh: '双击速装 · 右键装副手/穿戴 · 单击看详情对比', en: 'Double-click quick-equip · Right-click off-hand/equip · Click for compare' })}
              </div>
            </div>

            {/* Detail / compare card */}
            <div className="pixel-frame-dark p-3 flex-1 min-h-[150px]">
              {!detail ? (
                <div className="h-full flex items-center justify-center text-[11px] font-pixel-ui text-[#64748b] text-center">
                  {t({
                    zh: '单击物品查看详情与对比 · 双击快速装备/使用',
                    en: 'Click an item for details & compare · double-click to equip/use',
                  })}
                </div>
              ) : detail.kind === 'bag_weapon' ? (
                (() => {
                  const w = weaponById(detail.weaponId);
                  const frame = w ? RARITY_COLOR[w.rarity as EquipmentRarity] ?? '#c99762' : '#c99762';
                  return (
                    <div className="flex flex-col sm:flex-row gap-3">
                      <ItemIcon id={`wpn_${detail.weaponId}`} size={104} frameColor={frame} glow />
                      <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <span className="font-pixel-display text-xs" style={{ color: frame }}>
                            {w ? tWeapon(w, lang).name : detail.weaponId}
                          </span>
                          {w && (
                            <span className="text-[9px] font-pixel-display text-[#94a3b8]">
                              {t(RARITY_LABEL[w.rarity as EquipmentRarity] ?? { zh: '', en: '' })}
                            </span>
                          )}
                        </div>
                        {w && (
                          <div className="flex items-center gap-3 text-[10px] font-pixel-display text-[#e2e8f0] tabular-nums">
                            <span>{t({ zh: '伤害', en: 'DMG' })} {w.damage}</span>
                            <span>{t({ zh: '能量', en: 'EN' })} {w.energyCost}</span>
                            <span>{t({ zh: '暴击', en: 'CRT' })} {w.critChance}%</span>
                          </div>
                        )}
                        {detail.affixes.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {detail.affixes.map((af) => {
                              const ad = AFFIX_BY_ID[af];
                              return ad ? (
                                <span key={af} className="px-1.5 py-0.5 text-[9px] font-pixel-display border border-[#3f4a63] text-[#7dd3fc]">
                                  {t({ zh: ad.name.zh, en: ad.name.en })}
                                </span>
                              ) : null;
                            })}
                          </div>
                        )}
                        {/* V1-Exploration-Loop: vs 当前主手四行差值（蓝耗越低越优） */}
                        {detail.weaponCompareRows.length > 0 && (
                          <div className="flex flex-col gap-0.5">
                            <div className="text-[9px] font-pixel-display text-[#94a3b8]">
                              {detail.mainWeaponName
                                ? t({ zh: `对比主手 · ${detail.mainWeaponName}`, en: `VS MAIN · ${detail.mainWeaponName}` })
                                : t({ zh: '对比主手 · 空槽（纯新增）', en: 'VS MAIN · empty (pure gain)' })}
                            </div>
                            <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                              {detail.weaponCompareRows.map((row) => (
                                <span
                                  key={row.key}
                                  className="text-[10px] font-pixel-display tabular-nums"
                                  style={{ color: deltaToneColor(row.tone) }}
                                  title={row.lowerIsBetter ? t({ zh: '蓝耗越低越优', en: 'Lower energy cost is better' }) : undefined}
                                >
                                  {t(row.label)} {formatWeaponDelta(row)}
                                  {row.lowerIsBetter ? t({ zh: '（低优）', en: ' (lower=better)' }) : ''}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                        {w?.description && (
                          <p className="text-[10px] font-pixel-ui text-[#94a3b8] leading-snug">{w.description}</p>
                        )}
                        <div className="flex flex-wrap gap-2 mt-auto pt-2">
                          <button
                            type="button"
                            onClick={() => {
                              audio.pickupWeapon();
                              onEquipBagWeapon(detail.uid, 0);
                            }}
                            className="pixel-btn bg-[#d97706] hover:bg-[#f59e0b] text-[#14110f] font-pixel-display text-[10px] px-3 py-1.5 cursor-pointer"
                          >
                            {t({ zh: '装至主手', en: '→ MAIN' })}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              audio.pickupWeapon();
                              onEquipBagWeapon(detail.uid, 1);
                            }}
                            className="pixel-btn bg-[#2b303c] hover:bg-[#383f4f] text-[#f1f5f9] font-pixel-display text-[10px] px-3 py-1.5 cursor-pointer"
                          >
                            {t({ zh: '装至副手', en: '→ OFF' })}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              audio.uiClick();
                              onSalvageBagWeapon(detail.uid);
                              setSel(null);
                            }}
                            className="pixel-btn bg-[#3f1d2b] hover:bg-[#572637] text-[#fda4af] font-pixel-display text-[10px] px-3 py-1.5 cursor-pointer"
                          >
                            {t({ zh: '分解换魂晶', en: 'SALVAGE' })}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })()
              ) : detail.kind === 'equipment' ? (
                <div className="flex flex-col sm:flex-row gap-3">
                  <ItemIcon id={detail.def.id} size={104} frameColor={RARITY_COLOR[detail.def.rarity]} glow />
                  <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="font-pixel-display text-xs" style={{ color: RARITY_COLOR[detail.def.rarity] }}>
                        {t(detail.def.name)}
                      </span>
                      <span className="text-[9px] font-pixel-display text-[#94a3b8]">
                        {t(RARITY_LABEL[detail.def.rarity])} · {t(EQUIP_SLOT_LABELS[detail.slot])}
                      </span>
                    </div>
                    <div className="text-[10px] font-pixel-ui text-[#cbd5e1] leading-snug">
                      {detail.def.modifiers.map((m, i) => (
                        <span key={i} className="mr-2">{formatModifier(m, lang)}</span>
                      ))}
                    </div>
                    {/* V1-Exploration-Loop: 对比当前装备（绿升 / 红降 / 灰持平；空槽 = 纯新增） */}
                    {detail.compareRows.length > 0 && (
                      <div className="flex flex-col gap-0.5">
                        <div className="text-[9px] font-pixel-display text-[#94a3b8]">
                          {detail.worn
                            ? t({ zh: '卸下损失（vs 空槽）', en: 'UNEQUIP LOSS (vs empty slot)' })
                            : t({ zh: '对比当前装备', en: 'VS EQUIPPED' })}
                        </div>
                        <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                          {detail.compareRows.map((row) => (
                            <span
                              key={`${row.stat}-${row.op}`}
                              className="text-[10px] font-pixel-display tabular-nums"
                              style={{ color: deltaToneColor(row.tone) }}
                            >
                              {statLabel(row.stat, lang)} {formatValue(row.delta, statUnit(row.stat))}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    <p className="text-[10px] font-pixel-ui text-[#94a3b8] leading-snug line-clamp-3">
                      {t(detail.def.lore)}
                    </p>
                    <div className="flex flex-wrap gap-2 mt-auto pt-2">
                      {detail.worn ? (
                        <button
                          type="button"
                          onClick={() => {
                            audio.uiClick();
                            onUnequip(detail.slot);
                            setSel(null);
                          }}
                          className="pixel-btn bg-[#2b303c] hover:bg-[#383f4f] text-[#f1f5f9] font-pixel-display text-[10px] px-3 py-1.5 cursor-pointer"
                        >
                          {t({ zh: '卸下', en: 'UNEQUIP' })}
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              audio.pickupWeapon();
                              onEquip(detail.def.id);
                            }}
                            className="pixel-btn bg-[#d97706] hover:bg-[#f59e0b] text-[#14110f] font-pixel-display text-[10px] px-3 py-1.5 cursor-pointer"
                          >
                            {t({ zh: '装备', en: 'EQUIP' })}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              audio.uiClick();
                              onSalvage(detail.def.id);
                              setSel(null);
                            }}
                            className="pixel-btn bg-[#3f1d2b] hover:bg-[#572637] text-[#fda4af] font-pixel-display text-[10px] px-3 py-1.5 cursor-pointer"
                          >
                            {t({ zh: `分解 +${detail.def.salvageSoulGems}◆`, en: `SALVAGE +${detail.def.salvageSoulGems}◆` })}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ) : detail.kind === 'consumable' ? (
                <div className="flex flex-col sm:flex-row gap-3">
                  <ItemIcon id={detail.def.id} size={104} frameColor="#c99762" />
                  <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="font-pixel-display text-xs text-[#f8fafc]">{t(detail.def.name)}</span>
                      <span className="text-[9px] font-pixel-display text-[#94a3b8]">
                        ×{detail.count} · {t(EFFECT_LABEL[detail.def.effect.kind] ?? { zh: '', en: '' })}
                      </span>
                    </div>
                    <p className="text-[10px] font-pixel-ui text-[#cbd5e1] leading-snug">{t(detail.def.desc)}</p>
                    <div className="mt-auto pt-2">
                      <button
                        type="button"
                        disabled={detail.count <= 0}
                        onClick={() => {
                          onUseConsumable(detail.def.id);
                        }}
                        className="pixel-btn bg-[#0284c7] hover:bg-[#0ea5e9] text-white font-pixel-display text-[10px] px-3 py-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        {t({ zh: '使用', en: 'USE' })}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row gap-3">
                  <ItemIcon id={detail.def.id} size={104} frameColor="#fde047" glow />
                  <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="font-pixel-display text-xs text-[#fde047]">{t(detail.def.name)}</span>
                      <span className="text-[9px] font-pixel-display text-[#94a3b8]">
                        {t({ zh: '证物 · 最早见于第', en: 'Evidence · first seen in act' })} {String(detail.def.actSource).padStart(2, '0')}
                      </span>
                    </div>
                    <p className="text-[10px] font-pixel-ui text-[#cbd5e1] leading-snug">{t(detail.def.desc)}</p>
                    <p className="text-[10px] font-pixel-ui text-[#94a3b8] leading-snug line-clamp-4">{t(detail.def.lore)}</p>
                    <div className="text-[10px] font-pixel-ui text-[#7dd3fc] leading-snug mt-auto pt-1">
                      {t({ zh: '线索指向：', en: 'Leads to: ' })}
                      {t(detail.def.bindsHint)}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/** BagWeaponEntry re-export guard (keeps the type import meaningful for docs). */
export type { BagWeaponEntry };
