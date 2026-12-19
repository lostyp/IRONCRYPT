/**
 * IRONCRYPT — ShrineModal (M3-C / §4): 圣像「虔诚祈祷 vs 砸碎石像」双选视图。
 *
 * Pure props-driven component（零 localStorage / 零 meta 写入 / 零引擎分支）——
 * 祝福结算、砸毁奖励与精英伏击波全部由调用方（引擎侧）在本组件之外完成。
 *
 * Visual language（铁墓色板，禁霓虹紫）:
 *   - 青铜 #c99762 / 深铁 #242736 / 琥珀金 #fde047 / 危险暗红 #f43f5e
 *   - `.pixel-frame` / `.pixel-frame-dark` / `.weapon-slot-active` / `.pixel-btn`
 *   - 64×64 圣像图标（`.pixelated`，加载失败回落到圣像首字）
 *   - 捕获阶段键盘（不抢占按钮的原生 Enter / Space）+ 手柄轮询
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { audio } from '../game/audio';
import type { BuildModifier, BuildStatKey } from '../game/build/types';
import type { LanguageCode } from '../game/story/types';
import {
  canAffordShrine,
  shrineIconSrc,
  type ShrineDef,
  type ShrinePrayEffect,
} from '../game/world/shrines';

export interface ShrineModalProps {
  /** The shrine being offered (from `SHRINES` / `SHRINE_BY_ID`). */
  shrine: ShrineDef;
  /** Gold the player currently holds. */
  gold: number;
  /** This statue was already answered this run (no options left). */
  alreadyUsed?: boolean;
  lang: LanguageCode;
  /** Pray: pay gold, gain the blessing for this run. */
  onPray(): void;
  /** Smash: take gold + soul shards, lose the blessing, trigger the ambush. */
  onSmash(): void;
  onClose(): void;
}

/* ------------------------------------------------------------------ */
/* Localized stat / effect labels                                      */
/* ------------------------------------------------------------------ */

type StatUnit = 'pct' | 'points' | 'flat';

const STAT_META: Partial<Record<BuildStatKey, { zh: string; en: string; unit: StatUnit }>> = {
  damage: { zh: '武器伤害', en: 'Weapon damage', unit: 'pct' },
  maxShield: { zh: '最大护盾', en: 'Max shield', unit: 'flat' },
  shieldRegen: { zh: '护盾回复', en: 'Shield regen', unit: 'pct' },
  skillCooldown: { zh: '技能冷却', en: 'Skill cooldown', unit: 'pct' },
  maxEnergy: { zh: '最大能量', en: 'Max energy', unit: 'flat' },
  critChance: { zh: '暴击率', en: 'Crit chance', unit: 'points' },
  statusDuration: { zh: '异常时长', en: 'Status duration', unit: 'pct' },
};

function formatModifier(m: BuildModifier, lang: LanguageCode): string {
  const meta = STAT_META[m.stat];
  const label = meta ? (lang === 'zh' ? meta.zh : meta.en) : m.stat;
  const unit: StatUnit = meta?.unit ?? 'flat';
  const v = m.value;
  const sign = v >= 0 ? '+' : '';
  let amount: string;
  if (unit === 'pct') amount = `${sign}${Math.round(v * 100)}%`;
  else if (unit === 'points') amount = `${sign}${Math.round(v)}%`;
  else amount = `${sign}${Math.round(v)}`;
  return `${label} ${amount}`;
}

const PRAY_EFFECT_LABELS: Record<
  ShrinePrayEffect['kind'],
  { zh: string; en: string }
> = {
  refill_shield: { zh: '立即回满护盾', en: 'Refill shield to full now' },
  shield_per_rooms: { zh: '每清理 2 个战斗房回 1 点护盾', en: '+1 shield per 2 combat rooms' },
  bonus_perk_reroll: { zh: '本局额外 1 次三选一重抽', en: '+1 perk reroll for the run' },
};

/* ------------------------------------------------------------------ */
/* Component                                                          */
/* ------------------------------------------------------------------ */

export const ShrineModal: React.FC<ShrineModalProps> = ({
  shrine,
  gold,
  alreadyUsed = false,
  lang,
  onPray,
  onSmash,
  onClose,
}) => {
  const isZh = lang === 'zh';
  const [selected, setSelected] = useState<0 | 1>(0); // 0 = pray, 1 = smash
  const [iconFailed, setIconFailed] = useState(false);
  const padRef = useRef({ prevA: false, prevB: false, prevLeft: false, prevRight: false });

  const canPray = !alreadyUsed && canAffordShrine(shrine, gold);
  const canSmash = !alreadyUsed;

  const activate = useCallback(
    (which: 0 | 1) => {
      if (alreadyUsed) return;
      if (which === 0) {
        if (!canAffordShrine(shrine, gold)) return;
        audio.upgradeBuy();
        onPray();
      } else {
        audio.pickupCoin();
        onSmash();
      }
    },
    [alreadyUsed, shrine, gold, onPray, onSmash],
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
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        setSelected(0);
        audio.uiClick();
        return;
      }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        setSelected(1);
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
        activate(selected);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [activate, selected, onClose]);

  /* ---------------------------- gamepad polling ----------------------- */
  useEffect(() => {
    let raf = 0;
    const poll = () => {
      const pads = navigator.getGamepads?.() ?? [];
      const pad = Array.from(pads).find((p) => p && p.connected);
      if (pad) {
        const a = !!pad.buttons[0]?.pressed;
        const b = !!pad.buttons[1]?.pressed;
        const left = !!pad.buttons[14]?.pressed || (pad.axes[0] ?? 0) < -0.6;
        const right = !!pad.buttons[15]?.pressed || (pad.axes[0] ?? 0) > 0.6;

        if (b && !padRef.current.prevB) {
          audio.uiClick();
          onClose();
        } else if (a && !padRef.current.prevA) {
          activate(selected);
        } else if (left && !padRef.current.prevLeft) {
          setSelected(0);
          audio.uiClick();
        } else if (right && !padRef.current.prevRight) {
          setSelected(1);
          audio.uiClick();
        }

        padRef.current = { prevA: a, prevB: b, prevLeft: left, prevRight: right };
      }
      raf = requestAnimationFrame(poll);
    };
    raf = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(raf);
  }, [activate, selected, onClose]);

  /* ------------------------------- render ------------------------------ */
  const name = isZh ? shrine.name.zh : shrine.name.en;
  const desc = isZh ? shrine.desc.zh : shrine.desc.en;
  const prayText = isZh ? shrine.prayText.zh : shrine.prayText.en;
  const smashText = isZh ? shrine.smashText.zh : shrine.smashText.en;
  const warning = isZh ? shrine.smashReward.risk.warning.zh : shrine.smashReward.risk.warning.en;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-3 py-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={name}
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          audio.uiClick();
          onClose();
        }
      }}
    >
      <div className="pixel-frame w-[min(96vw,720px)] max-h-[94vh] overflow-y-auto p-4 sm:p-5 text-[#f1f5f9]">
        {/* ---------------------------- header ---------------------------- */}
        <div className="flex flex-wrap items-start gap-3 sm:gap-4 pb-3 border-b-2 border-[#090a0f]">
          {/* 64×64 shrine icon (bronze frame, pixelated, graceful fallback) */}
          <div className="w-16 h-16 shrink-0 pixel-frame flex items-center justify-center overflow-hidden">
            {!iconFailed ? (
              <img
                src={shrineIconSrc(shrine.id)} // assets/icons/shrines/<shrine.id>.png
                alt={name}
                className="w-full h-full object-cover pixelated"
                onError={() => setIconFailed(true)}
              />
            ) : (
              <span className="font-pixel-display text-2xl text-[#c99762]">{name.charAt(0)}</span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="font-pixel-display text-sm sm:text-base text-[#fde047] tracking-wide">
              {name}
            </h2>
            <p className="text-[11px] font-pixel-ui text-[#cbd5e1] leading-relaxed mt-1">{desc}</p>
            <div className="flex flex-wrap items-center gap-3 mt-2 text-[11px] font-pixel-ui tabular-nums">
              <span className="text-[#fbbf24]">
                {isZh ? `金币 ${gold}` : `Gold ${gold}`}
              </span>
              <span className="text-[#475569]">·</span>
              <span className="text-[#94a3b8]">
                {isZh ? '祈祷花费' : 'Pray cost'}{' '}
                <span className="text-[#fbbf24]">{shrine.prayCostGold}</span>
              </span>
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

        {/* --------------------------- used banner ------------------------- */}
        {alreadyUsed && (
          <div className="mt-3 pixel-frame-dark px-3 py-2 text-[11px] font-pixel-ui text-[#94a3b8]">
            {isZh
              ? '这座圣像已经被回应过了——祝福与碎石都随它一同碎掉了。'
              : 'This shrine has already been answered — both the blessing and the stones are gone.'}
          </div>
        )}

        {/* --------------------------- two options ------------------------ */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
          {/* ------------------------- PRAY card ------------------------- */}
          <button
            type="button"
            data-shrine-option="pray"
            disabled={!canPray}
            onMouseEnter={() => setSelected(0)}
            onFocus={() => setSelected(0)}
            onClick={() => activate(0)}
            className={`relative p-3.5 text-left transition-transform ${
              canPray ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'
            } ${selected === 0 && canPray ? 'weapon-slot-active -translate-y-0.5' : 'pixel-frame-dark'}`}
            style={
              selected === 0 && canPray
                ? { boxShadow: '0 0 0 2px #facc15, 0 0 18px rgba(250,204,21,0.4), 0 8px 16px rgba(0,0,0,0.75)' }
                : undefined
            }
          >
            <span
              className="absolute inset-x-0 top-0 h-[3px]"
              style={{ background: '#facc15' }}
              aria-hidden="true"
            />
            <div className="font-pixel-display text-[11px] text-[#fde047]">
              {isZh ? '虔诚祈祷' : 'Pray'}
              <span className="ml-1 text-[9px] text-[#fbbf24]">
                {isZh ? `· ${shrine.prayCostGold} 金币` : `· ${shrine.prayCostGold} gold`}
              </span>
            </div>
            <p className="text-[10px] font-pixel-ui text-[#cbd5e1] leading-relaxed mt-1.5">{prayText}</p>

            {/* Blessing breakdown (modifiers + engine effects) */}
            <ul className="mt-2 space-y-1">
              {shrine.prayModifiers.map((m, i) => (
                <li key={`m${i}`} className="text-[10px] font-pixel-ui text-[#4ade80]">
                  ▸ {formatModifier(m, lang)}
                </li>
              ))}
              {(shrine.prayEffects ?? []).map((e, i) => {
                const l = PRAY_EFFECT_LABELS[e.kind];
                const extra =
                  e.kind === 'shield_per_rooms' && 'rooms' in e
                    ? ` ×${e.rooms}`
                    : e.kind === 'bonus_perk_reroll' && 'count' in e
                      ? ` ×${e.count}`
                      : '';
                return (
                  <li key={`e${i}`} className="text-[10px] font-pixel-ui text-[#4ade80]">
                    ▸ {isZh ? l.zh : l.en}
                    {extra}
                  </li>
                );
              })}
            </ul>

            {!canPray && !alreadyUsed && (
              <div className="mt-2 text-[9px] font-pixel-display text-[#f87171]">
                {isZh ? '金币不足' : 'Not enough gold'}
              </div>
            )}
            {selected === 0 && canPray && (
              <div className="mt-2 text-[9px] font-pixel-display text-[#fde047] animate-pulse">
                ▶ {isZh ? '确认祈祷 [Enter / A]' : 'Confirm pray [Enter / A]'}
              </div>
            )}
          </button>

          {/* ------------------------ SMASH card ------------------------- */}
          <button
            type="button"
            data-shrine-option="smash"
            disabled={!canSmash}
            onMouseEnter={() => setSelected(1)}
            onFocus={() => setSelected(1)}
            onClick={() => activate(1)}
            className={`relative p-3.5 text-left transition-transform ${
              canSmash ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'
            } ${selected === 1 && canSmash ? 'weapon-slot-active -translate-y-0.5' : 'pixel-frame-dark'}`}
            style={
              selected === 1 && canSmash
                ? { boxShadow: '0 0 0 2px #f43f5e, 0 0 18px rgba(244,63,94,0.4), 0 8px 16px rgba(0,0,0,0.75)' }
                : undefined
            }
          >
            <span
              className="absolute inset-x-0 top-0 h-[3px]"
              style={{ background: '#f43f5e' }}
              aria-hidden="true"
            />
            <div className="font-pixel-display text-[11px] text-[#fca5a5]">
              {isZh ? '砸碎石像' : 'Smash the statue'}
            </div>
            <p className="text-[10px] font-pixel-ui text-[#cbd5e1] leading-relaxed mt-1.5">{smashText}</p>

            <ul className="mt-2 space-y-1">
              <li className="text-[10px] font-pixel-ui text-[#fbbf24]">
                ▸ {isZh ? `+${shrine.smashReward.gold} 金币` : `+${shrine.smashReward.gold} gold`}
              </li>
              <li className="text-[10px] font-pixel-ui text-[#7dd3fc]">
                ▸{' '}
                {isZh
                  ? `+${shrine.smashReward.soulGems} 魂晶碎片`
                  : `+${shrine.smashReward.soulGems} soul shards`}
              </li>
            </ul>

            {/* RED 3-elite ambush warning */}
            <div className="mt-2 px-2 py-1.5 border-2 border-[#f43f5e] bg-[#2a0d12]">
              <div className="text-[9px] font-pixel-display text-[#f87171]">
                ⚠ {isZh ? '精英伏击' : 'ELITE AMBUSH'} ×{shrine.smashReward.risk.ambushElites}
              </div>
              <div className="text-[10px] font-pixel-ui text-[#fda4af] leading-snug mt-0.5">{warning}</div>
            </div>

            {selected === 1 && canSmash && (
              <div className="mt-2 text-[9px] font-pixel-display text-[#fca5a5] animate-pulse">
                ▶ {isZh ? '确认砸毁 [Enter / A]' : 'Confirm smash [Enter / A]'}
              </div>
            )}
          </button>
        </div>

        {/* ---------------------------- footer ---------------------------- */}
        <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2 border-t-2 border-[#090a0f] text-[10px] font-pixel-ui text-[#94a3b8]">
          <span>
            {isZh
              ? '← → (摇杆) 选择 · Enter (A) 确认 · Esc (B) 离开'
              : '← → / Stick: choose · Enter (A): confirm · Esc (B): leave'}
          </span>
          <span>
            {isZh
              ? '祝福本局持续；砸毁会失去该祝福选项。'
              : 'Blessings last the run; smashing forfeits the blessing.'}
          </span>
        </div>
      </div>
    </div>
  );
};
