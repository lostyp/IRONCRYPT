/**
 * IRONCRYPT — ForgeModal (M3-C / §5): 重铸熔炉视图（词缀重铸 / 保底重抽）。
 *
 * Pure props-driven component（零 localStorage / 零 meta 写入 / 零引擎分支）——
 * 词缀抽取、扣费与武器写入全部由调用方（引擎侧）在本组件之外完成。
 *
 * Visual language（铁墓色板，禁霓虹紫）:
 *   - 青铜 #c99762 / 深铁 #242736 / 琥珀金 #fde047 / 危险暗红 #f43f5e
 *   - `.pixel-frame` / `.pixel-frame-dark` / `.weapon-slot-active` / `.pixel-btn`
 *   - 64×64 熔炉图标 `assets/icons/props/reforging_furnace.png`（`.pixelated` + 回落）
 *   - 捕获阶段键盘（不抢占按钮的原生 Enter / Space）+ 手柄轮询
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { audio } from '../game/audio';
import type { LanguageCode } from '../game/story/types';
import type { WeaponDef, WeaponRarity } from '../game/types';
import {
  AFFIX_BY_ID,
  affixSlotsForRarity,
  reforgeGoldCost,
  reforgeKeepGoldCost,
} from '../game/weapons/affixes';

export interface ForgeModalProps {
  /** Player's carried weapons + their current affix ids (slot order). */
  weapons: Array<{ weapon: WeaponDef; affixes: string[] }>;
  /** Gold the player currently holds. */
  gold: number;
  /** Act volume — drives the reforge price ladder (1/2/3 → 25/35/50 base). */
  volume: 1 | 2 | 3;
  /** Rerolls already paid (drives the price ladder). */
  rerollsUsed: number;
  /** Optional cap on rerolls in this forge visit. */
  maxRerolls?: number;
  lang: LanguageCode;
  /**
   * Reforge a slot.
   *
   * @param weaponIndex index into `weapons`
   * @param slotIndex   affix slot (omit = first empty slot, else the last one)
   * @param keepOld     true = 保底重抽：保留原词缀（双倍金币）
   */
  onReforge(weaponIndex: number, slotIndex?: number, keepOld?: boolean): void;
  onClose(): void;
}

/* ------------------------------------------------------------------ */
/* Palette                                                            */
/* ------------------------------------------------------------------ */

const RARITY_COLOR: Record<WeaponRarity, string> = {
  common: '#64748b',
  rare: '#38bdf8',
  epic: '#f59e0b',
  legendary: '#f43f5e',
};

const RARITY_LABEL: Record<WeaponRarity, { zh: string; en: string }> = {
  common: { zh: '普通', en: 'Common' },
  rare: { zh: '稀有', en: 'Rare' },
  epic: { zh: '史诗', en: 'Epic' },
  legendary: { zh: '传说', en: 'Legendary' },
};

const KIND_LABEL: Record<WeaponDef['kind'], { zh: string; en: string }> = {
  bullet: { zh: '弹丸', en: 'Bullet' },
  spread: { zh: '散射', en: 'Spread' },
  melee: { zh: '近战', en: 'Melee' },
  laser: { zh: '光束', en: 'Laser' },
  rocket: { zh: '火箭', en: 'Rocket' },
  homing: { zh: '追踪', en: 'Homing' },
  poison: { zh: '剧毒', en: 'Poison' },
  cryo: { zh: '冰霜', en: 'Cryo' },
};

/* ------------------------------------------------------------------ */
/* Component                                                          */
/* ------------------------------------------------------------------ */

export const ForgeModal: React.FC<ForgeModalProps> = ({
  weapons,
  gold,
  volume,
  rerollsUsed,
  maxRerolls,
  lang,
  onReforge,
  onClose,
}) => {
  const isZh = lang === 'zh';
  const [weaponIndex, setWeaponIndex] = useState(0);
  const [slotIndex, setSlotIndex] = useState(0);
  const [furnaceFailed, setFurnaceFailed] = useState(false);
  const [weaponIconFailed, setWeaponIconFailed] = useState<Record<string, boolean>>({});
  const padRef = useRef({ prevA: false, prevB: false, prevX: false, prevLeft: false, prevRight: false, prevUp: false, prevDown: false });

  const safeIndex = Math.min(Math.max(0, weaponIndex), Math.max(0, weapons.length - 1));
  const current = weapons[safeIndex];
  const slots = current ? affixSlotsForRarity(current.weapon.rarity) : 0;
  const safeSlot = Math.min(Math.max(0, slotIndex), Math.max(0, slots - 1));

  // Keep the slot cursor inside the current weapon's slot count.
  useEffect(() => {
    setSlotIndex((s) => Math.min(s, Math.max(0, slots - 1)));
  }, [slots]);

  const rerollCost = useMemo(() => reforgeGoldCost(rerollsUsed, volume), [rerollsUsed, volume]);
  const keepCost = useMemo(() => reforgeKeepGoldCost(rerollsUsed, volume), [rerollsUsed, volume]);
  const atCap = maxRerolls !== undefined && rerollsUsed >= maxRerolls;
  const canReroll = !atCap && gold >= rerollCost;
  const canKeep = !atCap && gold >= keepCost;

  const doReforge = useCallback(
    (keepOld: boolean) => {
      if (!current || atCap) return;
      const cost = keepOld ? keepCost : rerollCost;
      if (gold < cost) return;
      audio.upgradeBuy();
      onReforge(safeIndex, safeSlot, keepOld);
    },
    [current, atCap, keepCost, rerollCost, gold, onReforge, safeIndex, safeSlot],
  );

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
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        setWeaponIndex((i) => (weapons.length ? (i - 1 + weapons.length) % weapons.length : 0));
        audio.uiClick();
        return;
      }
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        setWeaponIndex((i) => (weapons.length ? (i + 1) % weapons.length : 0));
        audio.uiClick();
        return;
      }
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        setSlotIndex((s) => (slots ? (s - 1 + slots) % slots : 0));
        audio.uiClick();
        return;
      }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        setSlotIndex((s) => (slots ? (s + 1) % slots : 0));
        audio.uiClick();
        return;
      }
      if (e.code === 'KeyK') {
        e.preventDefault();
        doReforge(true);
        return;
      }
      if (e.code === 'KeyR' || e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter') {
        // Never steal activation from a focused control: a focused button
        // keeps its native Enter / Space activation.
        const active = document.activeElement;
        const interactive =
          active instanceof HTMLElement &&
          Boolean(active.closest('button, a, input, select, textarea, [role="button"], [role="tab"]'));
        if (interactive && (e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter')) {
          return;
        }
        e.preventDefault();
        doReforge(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [doReforge, onClose, slots, weapons.length]);

  /* ---------------------------- gamepad polling ----------------------- */
  useEffect(() => {
    let raf = 0;
    const poll = () => {
      const pads = navigator.getGamepads?.() ?? [];
      const pad = Array.from(pads).find((p) => p && p.connected);
      if (pad) {
        const a = !!pad.buttons[0]?.pressed;
        const b = !!pad.buttons[1]?.pressed;
        const x = !!pad.buttons[2]?.pressed;
        const up = !!pad.buttons[12]?.pressed || (pad.axes[1] ?? 0) < -0.6;
        const down = !!pad.buttons[13]?.pressed || (pad.axes[1] ?? 0) > 0.6;
        const left = !!pad.buttons[14]?.pressed || (pad.axes[0] ?? 0) < -0.6;
        const right = !!pad.buttons[15]?.pressed || (pad.axes[0] ?? 0) > 0.6;

        if (b && !padRef.current.prevB) {
          audio.uiClick();
          onClose();
        } else if (x && !padRef.current.prevX) {
          doReforge(true);
        } else if (a && !padRef.current.prevA) {
          doReforge(false);
        } else if (up && !padRef.current.prevUp) {
          setWeaponIndex((i) => (weapons.length ? (i - 1 + weapons.length) % weapons.length : 0));
          audio.uiClick();
        } else if (down && !padRef.current.prevDown) {
          setWeaponIndex((i) => (weapons.length ? (i + 1) % weapons.length : 0));
          audio.uiClick();
        } else if (left && !padRef.current.prevLeft) {
          setSlotIndex((s) => (slots ? (s - 1 + slots) % slots : 0));
          audio.uiClick();
        } else if (right && !padRef.current.prevRight) {
          setSlotIndex((s) => (slots ? (s + 1) % slots : 0));
          audio.uiClick();
        }

        padRef.current = { prevA: a, prevB: b, prevX: x, prevLeft: left, prevRight: right, prevUp: up, prevDown: down };
      }
      raf = requestAnimationFrame(poll);
    };
    raf = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(raf);
  }, [doReforge, onClose, slots, weapons.length]);

  /* ------------------------------- render ------------------------------ */
  const currentAffixes = current?.affixes ?? [];
  const usageText =
    maxRerolls !== undefined
      ? isZh
        ? `重铸 ${rerollsUsed} / ${maxRerolls}`
        : `Rerolls ${rerollsUsed} / ${maxRerolls}`
      : isZh
        ? `已用重铸 ${rerollsUsed} 次`
        : `Rerolls used: ${rerollsUsed}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-3 py-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={isZh ? '重铸熔炉' : 'Reforging Furnace'}
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          audio.uiClick();
          onClose();
        }
      }}
    >
      <div className="pixel-frame w-[min(96vw,980px)] max-h-[94vh] overflow-y-auto p-4 sm:p-5 text-[#f1f5f9]">
        {/* ---------------------------- header ---------------------------- */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-4 pb-3 border-b-2 border-[#090a0f]">
          {/* 64×64 furnace icon (bronze frame, pixelated, graceful fallback) */}
          <div className="w-16 h-16 shrink-0 pixel-frame flex items-center justify-center overflow-hidden">
            {!furnaceFailed ? (
              <img
                src="assets/icons/props/reforging_furnace.png"
                alt={isZh ? '重铸熔炉' : 'Reforging furnace'}
                className="w-full h-full object-cover pixelated"
                onError={() => setFurnaceFailed(true)}
              />
            ) : (
              <span className="font-pixel-display text-xl text-[#c99762]">炉</span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="font-pixel-display text-sm sm:text-base text-[#fde047] tracking-wide">
              {isZh ? '重铸熔炉' : 'REFORGING FURNACE'}
            </h2>
            <div className="flex flex-wrap items-center gap-3 mt-1 text-[11px] font-pixel-ui tabular-nums">
              <span className="text-[#fbbf24]">
                {isZh ? `金币 ${gold}` : `Gold ${gold}`}
              </span>
              <span className="text-[#475569]">·</span>
              <span className="text-[#94a3b8]">{usageText}</span>
              <span className="text-[#475569]">·</span>
              <span className="text-[#94a3b8]">
                {isZh ? `卷 ${volume}` : `Vol ${volume}`}
              </span>
              {atCap && (
                <span className="px-1.5 py-0.5 text-[9px] font-pixel-display bg-[#2a0d12] border border-[#f43f5e] text-[#fca5a5]">
                  {isZh ? '已达上限' : 'LIMIT REACHED'}
                </span>
              )}
            </div>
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

        {weapons.length === 0 ? (
          <div className="pixel-frame-dark mt-3 px-3 py-6 text-center text-[11px] font-pixel-ui text-[#94a3b8]">
            {isZh ? '没有可重铸的武器。' : 'No weapons to reforge.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,240px)_minmax(0,1fr)] gap-3 mt-3">
            {/* ------------------------ weapon list ------------------------ */}
            <div className="pixel-frame-dark p-2.5 flex flex-col gap-1.5">
              <div className="font-pixel-display text-[10px] text-[#c99762]">
                {isZh ? '携带武器' : 'CARRIED WEAPONS'}
              </div>
              {weapons.map((entry, i) => {
                const w = entry.weapon;
                const wSlots = affixSlotsForRarity(w.rarity);
                const filled = entry.affixes.filter((a) => AFFIX_BY_ID[a]).length;
                const isSel = i === safeIndex;
                return (
                  <button
                    key={`${w.id}-${i}`}
                    type="button"
                    onMouseEnter={() => setWeaponIndex(i)}
                    onFocus={() => setWeaponIndex(i)}
                    onClick={() => setWeaponIndex(i)}
                    className={`flex items-center gap-2 p-2 text-left transition-transform cursor-pointer ${
                      isSel ? 'weapon-slot-active -translate-y-0.5' : 'pixel-frame-dark hover:border-[#64748b]'
                    }`}
                  >
                    <div className="w-10 h-10 shrink-0 bg-[#111520] border-2 border-[#090a0f] flex items-center justify-center overflow-hidden">
                      {weaponIconFailed[w.id] ? (
                        <span className="font-pixel-display text-[9px] text-[#e2c9a0] px-1 text-center leading-tight">
                          {w.name.slice(0, 4)}
                        </span>
                      ) : (
                        <img
                          src={`assets/icons/weapons/${w.id}.png`}
                          alt={w.name}
                          className="w-full h-full object-contain pixelated"
                          onError={() => setWeaponIconFailed((m) => ({ ...m, [w.id]: true }))}
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-pixel-display text-[10px] truncate" style={{ color: RARITY_COLOR[w.rarity] }}>
                        {w.name}
                      </div>
                      <div className="text-[9px] font-pixel-ui text-[#94a3b8] flex items-center gap-1.5">
                        <span style={{ color: RARITY_COLOR[w.rarity] }}>
                          {isZh ? RARITY_LABEL[w.rarity].zh : RARITY_LABEL[w.rarity].en}
                        </span>
                        <span className="text-[#475569]">·</span>
                        <span>{isZh ? KIND_LABEL[w.kind].zh : KIND_LABEL[w.kind].en}</span>
                      </div>
                      <div className="text-[9px] font-pixel-ui text-[#64748b] tabular-nums">
                        {isZh ? `词缀槽 ${filled}/${wSlots}` : `Affix slots ${filled}/${wSlots}`}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* --------------------- selected weapon ---------------------- */}
            {current && (
              <div className="pixel-frame-dark p-3 flex flex-col gap-3">
                {/* weapon header */}
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="px-1.5 py-0.5 text-[9px] font-pixel-display border"
                    style={{ color: RARITY_COLOR[current.weapon.rarity], borderColor: RARITY_COLOR[current.weapon.rarity] }}
                  >
                    {isZh ? RARITY_LABEL[current.weapon.rarity].zh : RARITY_LABEL[current.weapon.rarity].en}
                  </span>
                  <span className="font-pixel-display text-[12px] text-[#f8fafc]">{current.weapon.name}</span>
                  <span className="text-[10px] font-pixel-ui text-[#94a3b8] tabular-nums">
                    {isZh ? `伤害 ${current.weapon.damage}` : `DMG ${current.weapon.damage}`}
                    <span className="text-[#475569]"> · </span>
                    {isZh ? `暴击 ${current.weapon.critChance}%` : `CRIT ${current.weapon.critChance}%`}
                  </span>
                </div>

                {/* affix slots */}
                <div className="flex flex-col gap-1.5">
                  <div className="font-pixel-display text-[10px] text-[#c99762]">
                    {isZh
                      ? `词缀槽（${currentAffixes.filter((a) => AFFIX_BY_ID[a]).length}/${slots}）`
                      : `Affix slots (${currentAffixes.filter((a) => AFFIX_BY_ID[a]).length}/${slots})`}
                  </div>
                  {Array.from({ length: slots }).map((_, s) => {
                    const affixId = currentAffixes[s];
                    const def = affixId ? AFFIX_BY_ID[affixId] : undefined;
                    const isSelSlot = s === safeSlot;
                    return (
                      <button
                        key={s}
                        type="button"
                        onMouseEnter={() => setSlotIndex(s)}
                        onFocus={() => setSlotIndex(s)}
                        onClick={() => setSlotIndex(s)}
                        className={`flex items-center gap-2.5 p-2 text-left cursor-pointer transition-colors ${
                          isSelSlot ? 'weapon-slot-active' : 'bg-[#111520] border-2 border-[#090a0f] hover:border-[#64748b]'
                        }`}
                      >
                        <span className="font-pixel-display text-[9px] text-[#94a3b8] w-3 shrink-0">
                          {s + 1}
                        </span>
                        {def ? (
                          <>
                            <span className="font-pixel-display text-[10px] text-[#fde047] shrink-0">
                              {isZh ? def.name.zh : def.name.en}
                            </span>
                            <span className="text-[9px] font-pixel-ui text-[#cbd5e1] truncate">
                              {isZh ? def.desc.zh : def.desc.en}
                            </span>
                          </>
                        ) : (
                          <span className="text-[10px] font-pixel-ui text-[#64748b]">
                            {isZh ? '空槽 · 重铸将填入新词缀' : 'Empty slot · a reforge fills it'}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* actions */}
                <div className="flex flex-col sm:flex-row gap-2 pt-1 border-t-2 border-[#090a0f]">
                  <button
                    type="button"
                    disabled={!canReroll}
                    onClick={() => doReforge(false)}
                    className={`pixel-btn flex-1 px-3 py-2 font-pixel-display text-[10px] ${
                      canReroll
                        ? 'bg-[#d97706] hover:bg-[#f59e0b] text-[#14110f] cursor-pointer'
                        : 'bg-[#1f2430] text-[#64748b] cursor-not-allowed opacity-60'
                    }`}
                  >
                    {isZh ? `重铸所选槽 · ${rerollCost} 金币` : `Reforge slot · ${rerollCost} gold`}
                  </button>
                  <button
                    type="button"
                    disabled={!canKeep}
                    onClick={() => doReforge(true)}
                    className={`pixel-btn flex-1 px-3 py-2 font-pixel-display text-[10px] ${
                      canKeep
                        ? 'bg-[#0f766e] hover:bg-[#14b8a6] text-[#04201d] cursor-pointer'
                        : 'bg-[#1f2430] text-[#64748b] cursor-not-allowed opacity-60'
                    }`}
                  >
                    {isZh
                      ? `保底重抽 · 保留原词缀 · ${keepCost} 金币`
                      : `Keep-old reroll · ${keepCost} gold`}
                  </button>
                </div>
                <div className="text-[9px] font-pixel-ui text-[#94a3b8]">
                  {atCap
                    ? isZh
                      ? '本次熔炉的重铸次数已用尽。'
                      : 'No rerolls left in this forge visit.'
                    : gold < rerollCost
                      ? isZh
                        ? '金币不足，无法重铸。'
                        : 'Not enough gold to reforge.'
                      : isZh
                        ? `保底重抽会保留原词缀（新词缀更差时以原词缀为准），费用为普通重铸的两倍。`
                        : 'Keep-old costs double and keeps the original affix when the new roll is worse.'}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ---------------------------- footer ---------------------------- */}
        <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2 border-t-2 border-[#090a0f] text-[10px] font-pixel-ui text-[#94a3b8]">
          <span>
            {isZh
              ? '↑ ↓ (摇杆) 选武器 · ← → 选词缀槽 · Enter/R (A) 重铸 · K (X) 保底重抽 · Esc (B) 离开'
              : '↑ ↓ / Stick: weapon · ← →: slot · Enter/R (A): reforge · K (X): keep-old · Esc (B): leave'}
          </span>
          <span>
            {isZh
              ? `重铸费用随次数递增（卷 ${volume} 基础价 ${reforgeGoldCost(0, volume)} 金币）。`
              : `Reforge price rises per reroll (Vol ${volume} base ${reforgeGoldCost(0, volume)} gold).`}
          </span>
        </div>
      </div>
    </div>
  );
};
