/**
 * IRONCRYPT — InventoryModal (M3-C / 卷一支柱): 背包 + 装备 + 关键证物。
 *
 * Pure props-driven component（零 localStorage / 零 meta 写入 / 零引擎分支）——
 * 穿脱、分解、使用消耗品全部通过回调交给调用方（引擎侧）在本组件之外完成。
 *
 * 布局：
 *   - 左栏「纸娃娃」：主手 / 副手武器**只读摘要** + 护甲槽 + 2 个饰品槽
 *     + 已激活套装高亮。
 *   - 右栏 3 页签：**装备栏**（穿脱 / 绿红属性对比 / 世界观小传 / 分解换
 *     魂晶）、**消耗品**（点击使用 / 堆叠数）、**关键证物**（完整线索阅读器
 *     + 主线呼应提示）。
 *
 * Visual language（铁墓色板，禁霓虹紫）:
 *   - 青铜 #c99762 / 深铁 #242736 / 琥珀金 #fde047 / 危险暗红 #f43f5e
 *   - `.pixel-frame` / `.pixel-frame-dark` / `.weapon-slot-active` /
 *     `.weapon-slot-idle` / `.pixel-btn`
 *   - 捕获阶段键盘（不抢占按钮的原生 Enter / Space）+ 手柄轮询
 *
 * 批 5 追加（jackey · 目检实机图后的 3 处打磨）:
 *   1. **图标位**：14 装备 / 5 消耗品 / 6 证物统一走
 *      `assets/icons/inventory/<id>.png`，缺图 / 加载失败自动回退成首字母徽标
 *      （不引 404、不破版式）。
 *   2. **纸娃娃**：`heroId?` 有值时展示英雄像素立绘，替代 3 个灰线框；
 *      装备槽名称**只显示当前语言**，改为 2 行折行（不再出现 `...` 截断）。
 *   3. **证物阅读器**：隐藏面向开发者的原始旗标键（`CLUE_*` / `key_*`），
 *      保持纯沉浸叙事体验。
 *
 * V1-C（高清主图升级 · work1）：图标全部换 256×256 本地 SD 主图（制作：bigger）——
 *   - 列表行缩略图 16px → **40×40**，带稀有度细框（清晰缩显，平滑插值）；
 *   - 详情卡主图 64px → **112×112**，去 `pixelated`，改平滑锐利 `object-cover`；
 *   - 纸娃娃 3 个已装备槽位嵌入 **28×28** 装备小图标。
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { audio } from '../game/audio';
import type { BuildModifier, BuildStatKey } from '../game/build/types';
import {
  activeSetBonuses,
  compareEquipment,
  type EquipmentStatDelta,
} from '../game/inventory/equipmentManager';
import {
  CONSUMABLE_BY_ID,
  EQUIPMENT_BY_ID,
  EQUIPMENT_SET_BY_ID,
  KEY_ITEM_BY_ID,
} from '../game/inventory/vol1Items';
import {
  EQUIP_SLOTS,
  EQUIP_SLOT_LABELS,
  EQUIP_SLOT_SHORT_LABELS,
  type EquipSlot,
  type EquipmentDef,
  type EquipmentRarity,
  type InventoryState,
} from '../game/inventory/types';
import type { LanguageCode } from '../game/story/types';
import { getHeroPortraitDataUrl } from '../game/sprites';
import type { WeaponDef } from '../game/types';
import { AFFIX_BY_ID } from '../game/weapons/affixes';

/* ------------------------------------------------------------------ */
/* Props                                                               */
/* ------------------------------------------------------------------ */

export interface InventoryModalProps {
  /** Current bag state (pure JSON, normalized by the caller). */
  inventory: InventoryState;
  /** Carried weapons (main + off-hand) — **read-only** summary in the paper doll. */
  equippedWeapons: Array<{ weapon: WeaponDef; affixes?: string[] }>;
  lang: LanguageCode;
  /**
   * Optional hero id (`HeroId`): when present the paper doll shows the hero's
   * pixel portrait instead of the three grey silhouette boxes. Omit it to keep
   * the neutral silhouette (e.g. inside the Sanctuary, before a hero is picked).
   */
  heroId?: string;
  /** Opened inside the Sanctuary hub (shows a "safe to organize" hint). */
  inSanctuary?: boolean;
  /** Equip an item (slot omitted = auto-resolve: accessory1 → accessory2 → replace). */
  onEquip(itemId: string, slot?: EquipSlot): void;
  onUnequip(slot: EquipSlot): void;
  /** Salvage a bag item → soul gems. */
  onSalvage(itemId: string): void;
  onUseConsumable(itemId: string): void;
  onClose(): void;
}

/* ------------------------------------------------------------------ */
/* Icons                                                               */
/* ------------------------------------------------------------------ */

/**
 * 背包 / 装备 / 消耗品 / 证物图标：256×256 PNG 主图（V1-C），位于
 * `public/assets/icons/inventory/<id>.png`（制作：bigger · 本地 SD 定稿）。
 *
 * - 缺失 / 加载失败 → 回退成**首字母徽标**（不引 404 噪音，不破版式）。
 * - 高清主图走平滑缩显（`object-cover`，不用 `pixelated` 硬插值）；
 *   小尺寸（28–40px）下浏览器平滑降采样依旧锐利。
 * - `frameColor`：细框描边（装备传稀有度色，其余传中性铜色）。
 */
const INVENTORY_ICON_BASE = 'assets/icons/inventory';

function InventoryIcon({
  id,
  size = 40,
  frameColor = '#3f4a63',
  className = '',
}: {
  id: string;
  /** Rendered box size in px (icons are authored at 256×256). */
  size?: number;
  /** Fine frame color（稀有度细框 / 中性铜框）。 */
  frameColor?: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 overflow-hidden bg-[#0b0d14] ${className}`}
      style={{
        width: size,
        height: size,
        border: `1px solid ${frameColor}`,
        boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.55)',
        padding: 1,
      }}
    >
      {failed ? (
        <span
          className="font-pixel-display leading-none text-[#c99762]"
          style={{ fontSize: Math.max(8, Math.round(size * 0.55)) }}
        >
          {id.charAt(0).toUpperCase()}
        </span>
      ) : (
        <img
          src={`${INVENTORY_ICON_BASE}/${id}.png`}
          alt=""
          className="w-full h-full object-cover"
          style={{ imageRendering: 'auto' }}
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

/** 绝对值（对比面板里 "现值 → 候选值" 用，不带符号）。 */
function formatAbs(value: number, unit: StatUnit): string {
  if (unit === 'pct') return `${Math.round(Math.abs(value) * 100)}%`;
  if (unit === 'points') return `${Math.round(Math.abs(value))}%`;
  if (unit === 'sec') return `${Math.round(Math.abs(value) * 10) / 10}s`;
  return `${Math.round(Math.abs(value))}`;
}

/** 带符号的差值（绿色 + / 红色 -）。 */
function formatSigned(value: number, unit: StatUnit): string {
  const sign = value < 0 ? '-' : '+';
  if (unit === 'pct') return `${sign}${Math.round(Math.abs(value) * 100)}%`;
  if (unit === 'points') return `${sign}${Math.round(Math.abs(value))}%`;
  if (unit === 'sec') return `${sign}${Math.round(Math.abs(value) * 10) / 10}s`;
  return `${sign}${Math.round(Math.abs(value))}`;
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

type TabId = 'gear' | 'supplies' | 'clues';

const TAB_LABEL: Record<TabId, { zh: string; en: string }> = {
  gear: { zh: '装备栏', en: 'Gear' },
  supplies: { zh: '消耗品', en: 'Supplies' },
  clues: { zh: '关键证物', en: 'Key Items' },
};

const TAB_ORDER: TabId[] = ['gear', 'supplies', 'clues'];

/** 消耗品效果类型的双语文案（避免在 UI 里露出生英文枚举）。 */
const EFFECT_LABEL: Record<string, { zh: string; en: string }> = {
  heal: { zh: '回血', en: 'Heal' },
  shield: { zh: '回盾', en: 'Shield' },
  enchant_frost: { zh: '寒霜附魔', en: 'Frost enchant' },
  enchant_ash: { zh: '灰烬附魔', en: 'Ash enchant' },
  lockpick: { zh: '开锁', en: 'Lockpick' },
};

/* ------------------------------------------------------------------ */
/* Rows                                                                */
/* ------------------------------------------------------------------ */

type GearRow =
  | { kind: 'equipped'; slot: EquipSlot; id: string }
  | { kind: 'bag'; id: string };

/** Which slot would this item land in (auto-resolve, mirrors equipmentManager). */
function autoTargetSlot(def: EquipmentDef, inventory: InventoryState): EquipSlot {
  if (def.slot === 'armor') return 'armor';
  if (!inventory.equipped.accessory1) return 'accessory1';
  if (!inventory.equipped.accessory2) return 'accessory2';
  return 'accessory1';
}

/* ------------------------------------------------------------------ */
/* Component                                                          */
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
  onUseConsumable,
  onClose,
}) => {
  const isZh = lang === 'zh';
  const [tab, setTab] = useState<TabId>('gear');
  const [cursor, setCursor] = useState(0);
  const padRef = useRef({
    prevA: false,
    prevB: false,
    prevUp: false,
    prevDown: false,
    prevLeft: false,
    prevRight: false,
  });

  const t = useCallback(
    (x: { zh: string; en: string }) => (isZh ? x.zh : x.en),
    [isZh],
  );

  /**
   * Hero portrait data URL (paper doll). `sprites.ts` draws into a DOM canvas,
   * so this can throw in a non-DOM context (SSR / unit test) — fall back to the
   * neutral silhouette instead of taking the whole modal down.
   */
  const heroPortrait = useMemo(() => {
    if (!heroId) return null;
    try {
      return getHeroPortraitDataUrl(heroId);
    } catch {
      return null;
    }
  }, [heroId]);

  /* ------------------------------ data rows ----------------------------- */
  const gearRows = useMemo<GearRow[]>(() => {
    const rows: GearRow[] = [];
    for (const slot of EQUIP_SLOTS) {
      const id = inventory.equipped[slot];
      if (id && EQUIPMENT_BY_ID[id]) rows.push({ kind: 'equipped', slot, id });
    }
    for (const id of inventory.bagEquipment) {
      if (EQUIPMENT_BY_ID[id]) rows.push({ kind: 'bag', id });
    }
    return rows;
  }, [inventory]);

  const supplyRows = useMemo(
    () =>
      Object.entries(inventory.consumables)
        .filter(([id, count]) => CONSUMABLE_BY_ID[id] && count > 0)
        .map(([id, count]) => ({ id, count })),
    [inventory.consumables],
  );

  const clueRows = useMemo(
    () => inventory.keyItems.filter((id) => KEY_ITEM_BY_ID[id]),
    [inventory.keyItems],
  );

  const rows: Array<{ kind: TabId; id?: string; count?: number }> =
    tab === 'gear'
      ? gearRows.map((r) => ({ kind: 'gear', id: r.id }))
      : tab === 'supplies'
        ? supplyRows.map((r) => ({ kind: 'supplies', id: r.id, count: r.count }))
        : clueRows.map((id) => ({ kind: 'clues', id }));

  const safeCursor = rows.length ? Math.min(Math.max(0, cursor), rows.length - 1) : 0;
  const current = rows[safeCursor];

  const setBonus = useMemo(() => activeSetBonuses(inventory), [inventory]);

  /* ------------------------------ actions ------------------------------- */
  const activateCurrent = useCallback(() => {
    if (!current?.id) return;
    if (tab === 'supplies') {
      audio.upgradeBuy();
      onUseConsumable(current.id);
      return;
    }
    if (tab === 'clues') return; // reading only
    // gear tab
    const row = gearRows[safeCursor];
    if (!row) return;
    if (row.kind === 'equipped') {
      audio.uiClick();
      onUnequip(row.slot);
      return;
    }
    const def = EQUIPMENT_BY_ID[row.id];
    if (!def) return;
    audio.upgradeBuy();
    onEquip(row.id, def.slot === 'armor' ? 'armor' : undefined);
  }, [current, tab, gearRows, safeCursor, onUseConsumable, onUnequip, onEquip]);

  const switchTab = useCallback((dir: number) => {
    setCursor(0);
    setTab((prev) => {
      const idx = TAB_ORDER.indexOf(prev);
      const next = (idx + dir + TAB_ORDER.length) % TAB_ORDER.length;
      return TAB_ORDER[next];
    });
  }, []);

  /* ------------------------- capture-phase keyboard ------------------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Capture phase + stopPropagation: keys must not leak into the paused
      // engine (Esc / Space / M must not trigger map, pause or firing).
      e.stopPropagation();

      if (e.code === 'Escape') {
        e.preventDefault();
        audio.uiClick();
        onClose();
        return;
      }
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        switchTab(-1);
        audio.uiClick();
        return;
      }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        switchTab(1);
        audio.uiClick();
        return;
      }
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        setCursor((c) => (rows.length ? (c - 1 + rows.length) % rows.length : 0));
        audio.uiClick();
        return;
      }
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        setCursor((c) => (rows.length ? (c + 1) % rows.length : 0));
        audio.uiClick();
        return;
      }
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter') {
        // Never steal activation from a focused control: a focused button
        // keeps its native Enter / Space activation.
        const active = document.activeElement;
        const interactive =
          active instanceof HTMLElement &&
          Boolean(active.closest('button, a, input, select, textarea, [role="button"], [role="tab"]'));
        if (interactive) return;
        e.preventDefault();
        activateCurrent();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [activateCurrent, rows.length, switchTab, onClose]);

  /* ---------------------------- gamepad polling ----------------------- */
  useEffect(() => {
    let raf = 0;
    const poll = () => {
      const pads = navigator.getGamepads?.() ?? [];
      const pad = Array.from(pads).find((p) => p && p.connected);
      if (pad) {
        const a = !!pad.buttons[0]?.pressed;
        const b = !!pad.buttons[1]?.pressed;
        const up = !!pad.buttons[12]?.pressed || (pad.axes[1] ?? 0) < -0.6;
        const down = !!pad.buttons[13]?.pressed || (pad.axes[1] ?? 0) > 0.6;
        const left = !!pad.buttons[14]?.pressed || (pad.axes[0] ?? 0) < -0.6;
        const right = !!pad.buttons[15]?.pressed || (pad.axes[0] ?? 0) > 0.6;

        if (b && !padRef.current.prevB) {
          audio.uiClick();
          onClose();
        } else if (a && !padRef.current.prevA) {
          activateCurrent();
        } else if (up && !padRef.current.prevUp) {
          setCursor((c) => (rows.length ? (c - 1 + rows.length) % rows.length : 0));
          audio.uiClick();
        } else if (down && !padRef.current.prevDown) {
          setCursor((c) => (rows.length ? (c + 1) % rows.length : 0));
          audio.uiClick();
        } else if (left && !padRef.current.prevLeft) {
          switchTab(-1);
          audio.uiClick();
        } else if (right && !padRef.current.prevRight) {
          switchTab(1);
          audio.uiClick();
        }

        padRef.current = {
          prevA: a,
          prevB: b,
          prevUp: up,
          prevDown: down,
          prevLeft: left,
          prevRight: right,
        };
      }
      raf = requestAnimationFrame(poll);
    };
    raf = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(raf);
  }, [activateCurrent, rows.length, switchTab, onClose]);

  /* ------------------------------ render ------------------------------- */
  const currentGear: GearRow | undefined =
    tab === 'gear' && current?.id ? gearRows[safeCursor] : undefined;
  const currentDef = currentGear ? EQUIPMENT_BY_ID[currentGear.id] : undefined;
  const compareSlot: EquipSlot | null =
    currentGear && currentGear.kind === 'bag' && currentDef
      ? autoTargetSlot(currentDef, inventory)
      : null;
  const compareRows: EquipmentStatDelta[] =
    currentGear && currentGear.kind === 'bag' && compareSlot
      ? compareEquipment(currentGear.id, inventory.equipped[compareSlot])
      : [];

  const currentConsumable = tab === 'supplies' && current?.id ? CONSUMABLE_BY_ID[current.id] : undefined;
  const currentClue = tab === 'clues' && current?.id ? KEY_ITEM_BY_ID[current.id] : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 px-3 py-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={isZh ? '背包' : 'Inventory'}
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          audio.uiClick();
          onClose();
        }
      }}
    >
      <div className="pixel-frame w-[min(96vw,1140px)] max-h-[94vh] overflow-hidden p-3 sm:p-4 text-[#f1f5f9] flex flex-col">
        {/* ---------------------------- header ---------------------------- */}
        <div className="flex flex-wrap items-center gap-3 pb-3 border-b-2 border-[#090a0f]">
          <div className="min-w-0 flex-1">
            <h2 className="font-pixel-display text-sm sm:text-base text-[#fde047] tracking-wide">
              {isZh ? '背包 · 装备 · 证物' : 'Pack · Gear · Evidence'}
            </h2>
            <p className="text-[10px] font-pixel-ui text-[#94a3b8] mt-1">
              {inSanctuary
                ? isZh
                  ? '圣所中：可随时整理背包与装备。'
                  : 'In the Sanctuary: organize your pack and gear freely.'
                : isZh
                  ? '战斗间隙：装备即时生效，证物用于触发主线分支。'
                  : 'Between fights: gear applies at once; evidence triggers story branches.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              audio.uiClick();
              onClose();
            }}
            className="pixel-frame-dark px-3 py-1.5 text-[10px] font-pixel-display text-[#e2c9a0] hover:text-[#fde047] cursor-pointer shrink-0"
          >
            {isZh ? '离开 (Esc)' : 'Leave (Esc)'}
          </button>
        </div>

        {/* ---------------------------- body ------------------------------ */}
        <div className="grid grid-cols-1 lg:grid-cols-[286px_1fr] gap-3 mt-3 flex-1 min-h-0">
          {/* ------------------------- paper doll ------------------------ */}
          <div className="pixel-frame-dark p-3 flex flex-col gap-3">
            <div className="font-pixel-display text-[11px] text-[#c99762] tracking-wide">
              {isZh ? '纸娃娃' : 'Paper Doll'}
            </div>

            {/* silhouette + armor / accessory slots */}
            <div className="relative w-full h-[248px] pixel-buff-slot overflow-hidden">
              {/* hero portrait (optional) — replaces the neutral silhouette.
                  Full figure, top-aligned: the head stays above the armor
                  ghost frame and the torso sits behind it. */}
              {heroPortrait ? (
                <div className="absolute left-1/2 -translate-x-1/2 top-[10px] w-[132px] h-[180px]">
                  <img
                    src={heroPortrait}
                    alt=""
                    className="w-full h-full object-contain object-top pixelated"
                  />
                </div>
              ) : (
                <>
                  {/* silhouette */}
                  <div className="absolute left-1/2 -translate-x-1/2 top-[16px] w-[28px] h-[28px] bg-[#2b3145] border-2 border-[#475569]" />
                  <div className="absolute left-1/2 -translate-x-1/2 top-[48px] w-[78px] h-[82px] bg-[#232838] border-2 border-[#475569]" />
                  <div className="absolute left-1/2 -translate-x-1/2 top-[134px] w-[48px] h-[60px] bg-[#1b1f2c] border-2 border-[#3f4a63]" />
                  <div className="absolute left-1/2 -translate-x-1/2 top-[196px] w-[64px] h-[6px] bg-[#c99762]/60" />
                </>
              )}

              {/* armor slot (ghost frame over the torso) */}
              <SlotBox
                ghost
                label={t(EQUIP_SLOT_SHORT_LABELS.armor)}
                name={
                  inventory.equipped.armor
                    ? t(EQUIPMENT_BY_ID[inventory.equipped.armor]?.name ?? { zh: '', en: '' })
                    : undefined
                }
                filled={Boolean(inventory.equipped.armor)}
                iconId={inventory.equipped.armor}
                iconFrameColor={
                  inventory.equipped.armor
                    ? RARITY_COLOR[EQUIPMENT_BY_ID[inventory.equipped.armor]?.rarity ?? 'common']
                    : undefined
                }
                onClick={() => {
                  if (inventory.equipped.armor) {
                    audio.uiClick();
                    onUnequip('armor');
                  }
                }}
                className="absolute left-1/2 -translate-x-1/2 top-[62px] w-[108px]"
              />

              {/* accessory slots */}
              <SlotBox
                label={t(EQUIP_SLOT_SHORT_LABELS.accessory1)}
                name={
                  inventory.equipped.accessory1
                    ? t(EQUIPMENT_BY_ID[inventory.equipped.accessory1]?.name ?? { zh: '', en: '' })
                    : undefined
                }
                filled={Boolean(inventory.equipped.accessory1)}
                iconId={inventory.equipped.accessory1}
                iconFrameColor={
                  inventory.equipped.accessory1
                    ? RARITY_COLOR[EQUIPMENT_BY_ID[inventory.equipped.accessory1]?.rarity ?? 'common']
                    : undefined
                }
                onClick={() => {
                  if (inventory.equipped.accessory1) {
                    audio.uiClick();
                    onUnequip('accessory1');
                  }
                }}
                className="absolute left-[6px] bottom-[6px] w-[112px]"
              />
              <SlotBox
                label={t(EQUIP_SLOT_SHORT_LABELS.accessory2)}
                name={
                  inventory.equipped.accessory2
                    ? t(EQUIPMENT_BY_ID[inventory.equipped.accessory2]?.name ?? { zh: '', en: '' })
                    : undefined
                }
                filled={Boolean(inventory.equipped.accessory2)}
                iconId={inventory.equipped.accessory2}
                iconFrameColor={
                  inventory.equipped.accessory2
                    ? RARITY_COLOR[EQUIPMENT_BY_ID[inventory.equipped.accessory2]?.rarity ?? 'common']
                    : undefined
                }
                onClick={() => {
                  if (inventory.equipped.accessory2) {
                    audio.uiClick();
                    onUnequip('accessory2');
                  }
                }}
                className="absolute right-[6px] bottom-[6px] w-[112px]"
              />
            </div>

            {/* weapons — read-only summary */}
            <div className="pixel-frame-dark p-2">
              <div className="font-pixel-display text-[10px] text-[#c99762]">
                {isZh ? '武器（只读）' : 'Weapons (read-only)'}
              </div>
              <div className="mt-1.5 space-y-1.5">
                {equippedWeapons.length === 0 && (
                  <div className="text-[10px] font-pixel-ui text-[#64748b]">
                    {isZh ? '未携带武器' : 'No weapon carried'}
                  </div>
                )}
                {equippedWeapons.slice(0, 2).map((entry, i) => (
                  <div key={`${entry.weapon.id}-${i}`} className="text-[10px] font-pixel-ui">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[#64748b]">
                        {i === 0 ? (isZh ? '主手' : 'Main') : isZh ? '副手' : 'Off'}
                      </span>
                      <span
                        className="truncate"
                        style={{ color: RARITY_COLOR[entry.weapon.rarity] }}
                        title={entry.weapon.description}
                      >
                        {entry.weapon.name}
                      </span>
                    </div>
                    {entry.affixes && entry.affixes.length > 0 && (
                      <div className="text-[9px] text-[#7dd3fc] truncate">
                        {entry.affixes
                          .map((id) => (AFFIX_BY_ID[id] ? t(AFFIX_BY_ID[id].name) : id))
                          .join(' · ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* active set bonuses */}
            <div className="pixel-frame-dark p-2">
              <div className="font-pixel-display text-[10px] text-[#c99762]">
                {isZh ? '已激活套装' : 'Active sets'}
              </div>
              <div className="mt-1.5 space-y-1.5">
                {setBonus.length === 0 && (
                  <div className="text-[10px] font-pixel-ui text-[#64748b]">
                    {isZh ? '尚未激活任何套装（2 件 / 3 件）' : 'No set active yet (2 / 3 pieces)'}
                  </div>
                )}
                {setBonus.map((b) => (
                  <div
                    key={b.set.id}
                    className="px-2 py-1 border-2"
                    style={{
                      borderColor: b.set.accent ?? '#c99762',
                      background: 'rgba(0,0,0,0.28)',
                    }}
                  >
                    <div className="text-[10px] font-pixel-display" style={{ color: b.set.accent ?? '#fde047' }}>
                      {t(b.set.name)} <span className="text-[#94a3b8]">{b.pieces}/3</span>
                    </div>
                    <div className="text-[9px] font-pixel-ui text-[#cbd5e1] leading-snug">
                      {b.tier ? t(b.tierName) : isZh ? '再装备 1 件激活' : 'Equip 1 more to activate'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* -------------------------- right panel ----------------------- */}
          <div className="flex flex-col gap-3 min-h-0">
            {/* tabs */}
            <div className="flex flex-wrap gap-2">
              {TAB_ORDER.map((id) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setTab(id);
                      setCursor(0);
                      audio.uiClick();
                    }}
                    className={`px-3 py-1.5 text-[10px] font-pixel-display cursor-pointer ${
                      active ? 'weapon-slot-active text-[#fde047]' : 'pixel-frame-dark text-[#94a3b8] hover:text-[#c99762]'
                    }`}
                  >
                    {t(TAB_LABEL[id])}
                    <span className="ml-1.5 text-[9px] text-[#64748b]">
                      {id === 'gear'
                        ? gearRows.length
                        : id === 'supplies'
                          ? supplyRows.length
                          : clueRows.length}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* content */}
            <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] gap-3 min-h-0">
              {/* list */}
              <div className="pixel-frame-dark p-2 overflow-y-auto pixel-scroll max-h-[46vh]">
                {rows.length === 0 && (
                  <div className="text-[10px] font-pixel-ui text-[#64748b] px-1 py-2">
                    {tab === 'gear'
                      ? isZh
                        ? '背包里还没有装备。'
                        : 'No gear in the pack yet.'
                      : tab === 'supplies'
                        ? isZh
                          ? '没有消耗品。'
                          : 'No supplies.'
                        : isZh
                          ? '尚未获得关键证物。'
                          : 'No key items yet.'}
                  </div>
                )}
                <ul className="space-y-1">
                  {tab === 'gear' &&
                    gearRows.map((row, i) => {
                      const def = EQUIPMENT_BY_ID[row.id];
                      if (!def) return null;
                      const active = i === safeCursor;
                      return (
                        <li key={`${row.kind}-${row.id}-${i}`}>
                          <button
                            type="button"
                            onMouseEnter={() => setCursor(i)}
                            onFocus={() => setCursor(i)}
                            onClick={() => {
                              setCursor(i);
                              if (row.kind === 'equipped') {
                                audio.uiClick();
                                onUnequip(row.slot);
                              } else {
                                audio.upgradeBuy();
                                onEquip(row.id, def.slot === 'armor' ? 'armor' : undefined);
                              }
                            }}
                            className={`w-full text-left px-2 py-1.5 text-[10px] font-pixel-ui ${
                              active ? 'weapon-slot-active' : 'pixel-frame-dark hover:text-[#fde047]'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <InventoryIcon id={def.id} size={40} frameColor={RARITY_COLOR[def.rarity]} />
                              {row.kind === 'equipped' && (
                                <span className="text-[9px] text-[#fde047] shrink-0">
                                  {t(EQUIP_SLOT_LABELS[row.slot])}
                                </span>
                              )}
                              <span className="truncate" style={{ color: RARITY_COLOR[def.rarity] }} title={t(def.name)}>
                                {t(def.name)}
                              </span>
                            </div>
                            <div className="text-[9px] text-[#94a3b8] truncate">{t(def.desc)}</div>
                          </button>
                        </li>
                      );
                    })}

                  {tab === 'supplies' &&
                    supplyRows.map((row, i) => {
                      const def = CONSUMABLE_BY_ID[row.id];
                      if (!def) return null;
                      const active = i === safeCursor;
                      return (
                        <li key={row.id}>
                          <button
                            type="button"
                            onMouseEnter={() => setCursor(i)}
                            onFocus={() => setCursor(i)}
                            onClick={() => {
                              setCursor(i);
                              audio.upgradeBuy();
                              onUseConsumable(row.id);
                            }}
                            className={`w-full text-left px-2 py-1.5 text-[10px] font-pixel-ui ${
                              active ? 'weapon-slot-active' : 'pixel-frame-dark hover:text-[#fde047]'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <InventoryIcon id={def.id} size={40} frameColor="#c99762" />
                              <span className="text-[#c99762] truncate" title={t(def.name)}>
                                {t(def.name)}
                              </span>
                              <span className="text-[#fde047] tabular-nums shrink-0">×{row.count}</span>
                            </div>
                            <div className="text-[9px] text-[#94a3b8] truncate">{t(def.desc)}</div>
                          </button>
                        </li>
                      );
                    })}

                  {tab === 'clues' &&
                    clueRows.map((id, i) => {
                      const def = KEY_ITEM_BY_ID[id];
                      if (!def) return null;
                      const active = i === safeCursor;
                      return (
                        <li key={id}>
                          <button
                            type="button"
                            onMouseEnter={() => setCursor(i)}
                            onFocus={() => setCursor(i)}
                            onClick={() => {
                              setCursor(i);
                              audio.uiClick();
                            }}
                            className={`w-full text-left px-2 py-1.5 text-[10px] font-pixel-ui ${
                              active ? 'weapon-slot-active' : 'pixel-frame-dark hover:text-[#fde047]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="flex items-center gap-2 min-w-0">
                                <InventoryIcon id={def.id} size={40} frameColor="#facc15" />
                                <span className="text-[#c99762] truncate" title={t(def.name)}>
                                  {t(def.name)}
                                </span>
                              </span>
                              <span className="text-[9px] text-[#fde047] shrink-0">
                                {isZh ? `第 ${def.actSource} 幕` : `Act ${def.actSource}`}
                              </span>
                            </div>
                            <div className="text-[9px] text-[#94a3b8] truncate">{t(def.desc)}</div>
                          </button>
                        </li>
                      );
                    })}
                </ul>
              </div>

              {/* detail */}
              <div className="pixel-frame-dark p-3 overflow-y-auto pixel-scroll max-h-[46vh]">
                {/* ---------------------- gear detail ---------------------- */}
                {tab === 'gear' &&
                  (currentDef && currentGear ? (
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <InventoryIcon id={currentDef.id} size={112} frameColor={RARITY_COLOR[currentDef.rarity]} />
                        <h3 className="font-pixel-display text-[12px]" style={{ color: RARITY_COLOR[currentDef.rarity] }}>
                          {t(currentDef.name)}
                        </h3>
                        <span
                          className="px-1.5 py-0.5 text-[9px] font-pixel-display"
                          style={{ color: RARITY_COLOR[currentDef.rarity], border: `1px solid ${RARITY_COLOR[currentDef.rarity]}` }}
                        >
                          {t(RARITY_LABEL[currentDef.rarity])}
                        </span>
                        <span className="text-[9px] font-pixel-display text-[#94a3b8]">
                          {currentGear.kind === 'equipped'
                            ? t(EQUIP_SLOT_LABELS[currentGear.slot])
                            : currentDef.slot === 'armor'
                              ? t(EQUIP_SLOT_LABELS.armor)
                              : t(EQUIP_SLOT_LABELS.accessory1)}
                        </span>
                        {currentDef.setId && EQUIPMENT_SET_BY_ID[currentDef.setId] && (
                          <span className="text-[9px] font-pixel-display text-[#fde047]">
                            {t(EQUIPMENT_SET_BY_ID[currentDef.setId].name)}
                          </span>
                        )}
                      </div>

                      <p className="text-[10px] font-pixel-ui text-[#cbd5e1] mt-1.5">{t(currentDef.desc)}</p>

                      {/* modifiers */}
                      <ul className="mt-2 space-y-1">
                        {currentDef.modifiers.map((m, i) => (
                          <li key={i} className="text-[10px] font-pixel-ui text-[#4ade80]">
                            ▸ {formatModifier(m, lang)}
                          </li>
                        ))}
                      </ul>

                      {/* comparison */}
                      {currentGear.kind === 'bag' && compareSlot && (
                        <div className="mt-3 px-2 py-2 border-2 border-[#3f4a63] bg-[#11131b]">
                          <div className="text-[9px] font-pixel-display text-[#c99762]">
                            {isZh
                              ? `与「${t(EQUIP_SLOT_LABELS[compareSlot])}」当前装备对比`
                              : `vs. current ${t(EQUIP_SLOT_LABELS[compareSlot])}`}
                          </div>
                          {compareRows.length === 0 ? (
                            <div className="text-[10px] font-pixel-ui text-[#94a3b8] mt-1">
                              {isZh ? '数值无差异' : 'No stat difference'}
                            </div>
                          ) : (
                            <ul className="mt-1 space-y-1">
                              {compareRows.map((d, i) => (
                                <li
                                  key={`${d.stat}-${d.op}-${i}`}
                                  className="text-[10px] font-pixel-ui tabular-nums flex items-center gap-1.5 flex-wrap"
                                >
                                  <span className="text-[#94a3b8]">{statLabel(d.stat, lang)}</span>
                                  <span className="text-[#cbd5e1]">{formatAbs(d.candidate, statUnit(d.stat))}</span>
                                  <span className="text-[#475569]">→</span>
                                  <span className="text-[#94a3b8]">{formatAbs(d.equipped, statUnit(d.stat))}</span>
                                  <span
                                    className="font-pixel-display"
                                    style={{
                                      color: d.delta > 0 ? '#4ade80' : d.delta < 0 ? '#f87171' : '#94a3b8',
                                    }}
                                  >
                                    {formatSigned(d.delta, statUnit(d.stat))}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}

                      {/* lore */}
                      <div className="mt-3 px-2 py-2 border-l-2 border-[#c99762] bg-[#0f1016]">
                        <div className="text-[9px] font-pixel-display text-[#c99762]">
                          {isZh ? '出处' : 'Origin'}
                        </div>
                        <p className="text-[10px] font-pixel-ui text-[#cbd5e1] leading-relaxed mt-1">
                          {t(currentDef.lore)}
                        </p>
                      </div>

                      {/* actions */}
                      <div className="mt-3 flex flex-wrap gap-2">
                        {currentGear.kind === 'equipped' ? (
                          <button
                            type="button"
                            onClick={() => {
                              audio.uiClick();
                              onUnequip(currentGear.slot);
                            }}
                            className="pixel-btn px-3 py-1.5 text-[10px] font-pixel-display bg-[#3d2a1b] text-[#e2c9a0] hover:text-[#fde047] cursor-pointer"
                          >
                            {isZh ? '卸下' : 'Unequip'}
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                audio.upgradeBuy();
                                onEquip(currentGear.id, currentDef.slot === 'armor' ? 'armor' : undefined);
                              }}
                              className="pixel-btn px-3 py-1.5 text-[10px] font-pixel-display bg-[#4b311e] text-[#fde047] hover:text-[#fef08a] cursor-pointer"
                            >
                              {isZh ? '装备' : 'Equip'}
                            </button>
                            {currentDef.slot === 'accessory' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    audio.upgradeBuy();
                                    onEquip(currentGear.id, 'accessory1');
                                  }}
                                  className="pixel-btn px-2 py-1.5 text-[9px] font-pixel-display bg-[#242736] text-[#7dd3fc] hover:text-[#bae6fd] cursor-pointer"
                                >
                                  {t(EQUIP_SLOT_LABELS.accessory1)}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    audio.upgradeBuy();
                                    onEquip(currentGear.id, 'accessory2');
                                  }}
                                  className="pixel-btn px-2 py-1.5 text-[9px] font-pixel-display bg-[#242736] text-[#7dd3fc] hover:text-[#bae6fd] cursor-pointer"
                                >
                                  {t(EQUIP_SLOT_LABELS.accessory2)}
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                audio.pickupCoin();
                                onSalvage(currentGear.id);
                              }}
                              className="pixel-btn px-3 py-1.5 text-[10px] font-pixel-display bg-[#2a0d12] text-[#fca5a5] hover:text-[#f87171] cursor-pointer"
                            >
                              {isZh ? `分解 → +${currentDef.salvageSoulGems} 魂晶` : `Salvage → +${currentDef.salvageSoulGems} gems`}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="text-[10px] font-pixel-ui text-[#64748b]">
                      {isZh ? '选择一件装备查看详情。' : 'Select a piece of gear to inspect it.'}
                    </div>
                  ))}

                {/* -------------------- supplies detail --------------------- */}
                {tab === 'supplies' &&
                  (currentConsumable ? (
                    <div>
                      <div className="flex items-center gap-2">
                        <InventoryIcon id={currentConsumable.id} size={112} frameColor="#c99762" />
                        <h3 className="font-pixel-display text-[12px] text-[#c99762]">
                          {t(currentConsumable.name)}
                        </h3>
                        <span className="text-[10px] font-pixel-ui text-[#fde047] tabular-nums">
                          ×{inventory.consumables[currentConsumable.id] ?? 0} / {currentConsumable.maxStack}
                        </span>
                      </div>
                      <p className="text-[10px] font-pixel-ui text-[#cbd5e1] mt-1.5">
                        {t(currentConsumable.desc)}
                      </p>
                      <div className="mt-2 space-y-1 text-[10px] font-pixel-ui text-[#94a3b8]">
                        <div>
                          {isZh ? '效果类型' : 'Effect'}:{' '}
                          <span className="text-[#7dd3fc]">
                            {t(EFFECT_LABEL[currentConsumable.effect.kind] ?? { zh: currentConsumable.effect.kind, en: currentConsumable.effect.kind })}
                          </span>
                        </div>
                        {currentConsumable.effect.amount !== undefined && (
                          <div>
                            {isZh ? '数值' : 'Amount'}: {currentConsumable.effect.amount}
                          </div>
                        )}
                        {currentConsumable.effect.duration !== undefined && (
                          <div>
                            {isZh ? '持续' : 'Duration'}: {currentConsumable.effect.duration}s
                          </div>
                        )}
                        {currentConsumable.effect.charges !== undefined && (
                          <div>
                            {isZh ? '次数' : 'Charges'}: {currentConsumable.effect.charges}
                          </div>
                        )}
                        <div>
                          {isZh ? '商店价' : 'Shop price'}: {currentConsumable.goldCost} {isZh ? '金币' : 'gold'}
                        </div>
                      </div>
                      <div className="mt-3">
                        <button
                          type="button"
                          onClick={() => {
                            audio.upgradeBuy();
                            onUseConsumable(currentConsumable.id);
                          }}
                          className="pixel-btn px-3 py-1.5 text-[10px] font-pixel-display bg-[#4b311e] text-[#fde047] hover:text-[#fef08a] cursor-pointer"
                        >
                          {isZh ? '使用' : 'Use'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-[10px] font-pixel-ui text-[#64748b]">
                      {isZh ? '选择一件消耗品。' : 'Select a supply.'}
                    </div>
                  ))}

                {/* ----------------------- clues detail --------------------- */}
                {tab === 'clues' &&
                  (currentClue ? (
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <InventoryIcon id={currentClue.id} size={112} frameColor="#facc15" />
                        <h3 className="font-pixel-display text-[12px] text-[#c99762]">
                          {t(currentClue.name)}
                        </h3>
                        <span className="text-[9px] font-pixel-display text-[#fde047]">
                          {isZh ? `第 ${currentClue.actSource} 幕` : `Act ${currentClue.actSource}`}
                        </span>
                      </div>
                      <p className="text-[10px] font-pixel-ui text-[#cbd5e1] mt-1.5">
                        {t(currentClue.desc)}
                      </p>
                      <div className="mt-3 px-2 py-2 border-l-2 border-[#c99762] bg-[#0f1016]">
                        <div className="text-[9px] font-pixel-display text-[#c99762]">
                          {isZh ? '线索全文' : 'Full clue'}
                        </div>
                        <p className="text-[10px] font-pixel-ui text-[#cbd5e1] leading-relaxed mt-1">
                          {t(currentClue.lore)}
                        </p>
                      </div>
                      <div className="mt-3 px-2 py-2 border-2 border-[#3f4a63] bg-[#11131b]">
                        <div className="text-[9px] font-pixel-display text-[#c99762]">
                          {isZh ? '主线呼应' : 'Story thread'}
                        </div>
                        <p className="text-[10px] font-pixel-ui text-[#cbd5e1] leading-relaxed mt-1">
                          {t(currentClue.bindsHint)}
                        </p>
                        {/* 旗标键（CLUE_* / key_*）是开发细节，不进沉浸式阅读器。 */}
                      </div>
                    </div>
                  ) : (
                    <div className="text-[10px] font-pixel-ui text-[#64748b]">
                      {isZh ? '选择一件关键证物阅读。' : 'Select an evidence item to read it.'}
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>

        {/* ---------------------------- footer ---------------------------- */}
        <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2 border-t-2 border-[#090a0f] text-[10px] font-pixel-ui text-[#94a3b8]">
          <span>
            {isZh
              ? '← → (摇杆) 切换页签 · ↑ ↓ 选择 · Enter (A) 确认 · Esc (B) 离开'
              : '← → / Stick: tabs · ↑ ↓: select · Enter (A): confirm · Esc (B): leave'}
          </span>
          <span>
            {isZh
              ? '武器 2 槽只读；护甲 1 槽 + 饰品 2 槽可穿脱。'
              : 'Weapon slots are read-only; 1 armor + 2 accessory slots are editable.'}
          </span>
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Small slot box (paper doll)                                        */
/* ------------------------------------------------------------------ */

function SlotBox({
  label,
  name,
  filled,
  ghost = false,
  /** Equipped item id — renders a 28×28 icon beside the label (V1-C). */
  iconId,
  iconFrameColor = '#fde047',
  onClick,
  className = '',
}: {
  label: string;
  /** Localized item name (already resolved to the active language). */
  name?: string;
  filled: boolean;
  /** Ghost frame: the paper-doll body stays visible behind the slot. */
  ghost?: boolean;
  iconId?: string;
  iconFrameColor?: string;
  onClick?: () => void;
  className?: string;
}) {
  const content = (
    <div className="px-1.5 py-1 text-center flex items-center gap-1.5">
      {iconId && filled && (
        <InventoryIcon id={iconId} size={28} frameColor={iconFrameColor} />
      )}
      <div className="min-w-0 flex-1 text-center">
        <div className="text-[8px] font-pixel-display text-[#94a3b8] leading-none">{label}</div>
        {/* Item name: current language only (never "zh / en"), wraps fully —
            no ellipsis, so a long name stays readable instead of "...". */}
        <div
          className="text-[9px] font-pixel-ui leading-tight mt-0.5 break-words"
          style={{ color: filled ? '#fde047' : '#64748b' }}
        >
          {name || '—'}
        </div>
      </div>
    </div>
  );
  const skin = ghost
    ? 'bg-black/45 border-2 border-dashed border-[#facc15]'
    : filled
      ? 'weapon-slot-active'
      : 'weapon-slot-idle';
  if (!onClick) {
    return <div className={`${skin} ${className}`}>{content}</div>;
  }
  return (
    <button type="button" onClick={onClick} className={`${skin} ${className} cursor-pointer`}>
      {content}
    </button>
  );
}
