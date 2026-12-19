/**
 * IRONCRYPT — PerkChoiceModal (M2): floor/boss-clear perk 3-choice overlay.
 *
 * Visual spec (bigger, M2 UI 定稿): w-64 cards on .pixel-frame-dark with a
 * 3px archetype light bar, 64×64 bronze icon frames (.pixelated, graceful
 * fallback), KEYSTONE ★ treatment for the four mechanics-rewrite perks,
 * NEW / Lv progress chips, gold glow on selection, pulsing confirm hint.
 * Focus stack order: StoryOverlay > PerkChoice > HubModal > FloorMap > Pause.
 * Esc deliberately does NOT close it — the player must pick one.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { audio } from '../game/audio';
import { useI18n } from '../game/i18n';
import type { PerkOffer } from '../game/build/buildManager';
import type { BuildTag, PerkDef } from '../game/build/types';

const TAG_COLORS: Record<BuildTag, string> = {
  crit: '#facc15',
  status: '#4ade80',
  shield: '#38bdf8',
  summon: '#fb923c', // 魂火橙金 (M2 UI 定稿 — was #c4b5fd)
  util: '#cbd5e1',
};

const TAG_LABELS: Record<BuildTag, { zh: string; en: string }> = {
  crit: { zh: '暴击', en: 'CRIT' },
  status: { zh: '异常', en: 'STATUS' },
  shield: { zh: '护盾', en: 'SHIELD' },
  summon: { zh: '召唤', en: 'SUMMON' },
  util: { zh: '通用', en: 'UTILITY' },
};

/** Mechanics-rewrite perks get the golden KEYSTONE treatment. */
const KEYSTONE_IDS = new Set([
  'perk_melee_deflect',
  'perk_bullet_bounce',
  'perk_shield_gate',
  'perk_hazard_ward',
]);

interface PerkChoiceModalProps {
  offer: PerkOffer;
  onPick: (id: string) => void;
  /** V1-A: shrine-echo bonus reroll (redraw the current 3 choices). */
  onReroll?: () => void;
}

export const PerkChoiceModal: React.FC<PerkChoiceModalProps> = ({ offer, onPick, onReroll }) => {
  const { lang, t } = useI18n();
  const [selected, setSelected] = useState(0);
  const [iconFailed, setIconFailed] = useState<Record<string, boolean>>({});
  const padRef = useRef({ prevA: false, prevLeft: false, prevRight: false });

  useEffect(() => {
    setSelected(0);
    setIconFailed({});
  }, [offer]);

  const confirm = useCallback(
    (idx: number) => {
      const def = offer.choices[idx];
      if (def) {
        audio.pickupGem();
        onPick(def.id);
      }
    },
    [offer, onPick],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Capture phase + stopPropagation: no key leaks into the paused engine
      // (Esc / Space / M must not trigger map, pause or firing behind us).
      e.stopPropagation();
      if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        setSelected((s) => (s + 1) % offer.choices.length);
        audio.uiClick();
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        setSelected((s) => (s - 1 + offer.choices.length) % offer.choices.length);
        audio.uiClick();
      } else if (e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter') {
        e.preventDefault();
        confirm(selected);
      }
    };
    // Capture phase (3rd arg true) — bigger's M2 UI 定稿 requirement.
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [offer, selected, confirm]);

  /* ------------------------- gamepad navigation ------------------------- */
  const padRefLocal = padRef;
  useEffect(() => {
    let raf = 0;
    const poll = () => {
      const pads = navigator.getGamepads?.() ?? [];
      const pad = Array.from(pads).find((p) => p && p.connected);
      if (pad) {
        const a = pad.buttons[0]?.pressed;
        const dpadLeft = pad.buttons[14]?.pressed || pad.axes[0] < -0.6;
        const dpadRight = pad.buttons[15]?.pressed || pad.axes[0] > 0.6;
        if (dpadRight && !padRefLocal.current.prevRight) {
          setSelected((s) => (s + 1) % offer.choices.length);
          audio.uiClick();
        }
        if (dpadLeft && !padRefLocal.current.prevLeft) {
          setSelected((s) => (s - 1 + offer.choices.length) % offer.choices.length);
          audio.uiClick();
        }
        if (a && !padRefLocal.current.prevA) confirm(selected);
        padRefLocal.current = { prevA: !!a, prevLeft: !!dpadLeft, prevRight: !!dpadRight };
      }
      raf = requestAnimationFrame(poll);
    };
    raf = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(raf);
  }, [offer, selected, confirm, padRefLocal]);

  const loc = (def: PerkDef) =>
    lang === 'zh' ? { name: def.name.zh, desc: def.desc.zh } : { name: def.name.en, desc: def.desc.en };

  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-black/80 p-4 gap-4">
      <h2 className="font-pixel-display text-lg text-[#fde047] tracking-wider">{t('perk.title')}</h2>
      {offer.source === 'boss' && (
        <div className="text-[10px] font-pixel-display text-[#38bdf8]">{t('perk.bossRefill')}</div>
      )}
      {/* V1-A: 圣像回声 bonus reroll — redraws the current offer, stays paused */}
      {(offer.rerollsLeft ?? 0) > 0 && onReroll && (
        <button
          type="button"
          onClick={() => {
            audio.uiClick();
            onReroll();
          }}
          className="pixel-frame-dark px-3 py-1.5 text-[10px] font-pixel-display text-[#7dd3fc] hover:text-[#bae6fd] cursor-pointer"
        >
          {lang === 'zh' ? `↻ 回声重抽（余 ${offer.rerollsLeft}）` : `↻ Echo reroll (${offer.rerollsLeft} left)`}
        </button>
      )}
      <div className="flex flex-wrap justify-center gap-4 max-w-4xl">
        {offer.choices.map((def, i) => {
          const l = loc(def);
          const active = i === selected;
          const keystone = KEYSTONE_IDS.has(def.id);
          const cur = def.currentStacks;
          const isNew = cur === 0;
          const tagColor = TAG_COLORS[def.tags[0]] ?? '#cbd5e1';
          const iconSrc = `assets/icons/perks/${def.id}.png`;
          const failed = iconFailed[def.id];

          return (
            <button
              key={def.id}
              onMouseEnter={() => setSelected(i)}
              onClick={() => confirm(i)}
              className={`relative w-64 p-4 pt-5 text-left cursor-pointer transition-transform duration-150 ${
                keystone ? 'weapon-slot-active' : 'pixel-frame-dark'
              } ${
                active
                  ? '-translate-y-1.5 scale-[1.03] brightness-110'
                  : 'opacity-85 hover:opacity-100'
              }`}
              style={
                active
                  ? { boxShadow: '0 0 0 2px #facc15, 0 0 18px rgba(250, 204, 21, 0.45), 0 8px 16px rgba(0,0,0,0.75)' }
                  : undefined
              }
            >
              {/* top 3px archetype light bar */}
              <span
                className="absolute inset-x-0 top-0 h-[3px]"
                style={{ background: tagColor }}
                aria-hidden="true"
              />

              {/* KEYSTONE badge */}
              {keystone && (
                <span className="absolute -top-2.5 left-3 px-1.5 py-0.5 text-[8px] font-pixel-display bg-[#3a2c14] border border-[#facc15] text-[#fde047]">
                  ★ 质变 / KEYSTONE
                </span>
              )}

              <div className="flex items-start gap-3 mb-2">
                {/* 64×64 bronze icon frame (falls back to tag-colored initial) */}
                <div className="w-16 h-16 shrink-0 pixel-frame flex items-center justify-center overflow-hidden">
                  {!failed ? (
                    <img
                      src={`assets/icons/perks/${def.id}.png`}
                      alt=""
                      className="w-full h-full object-cover pixelated"
                      onError={() => setIconFailed((m) => ({ ...m, [def.id]: true }))}
                    />
                  ) : (
                    <span className="font-pixel-display text-2xl" style={{ color: tagColor }}>
                      {(l.name || '?').charAt(0)}
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-pixel-display text-[11px] text-[#e2c9a0] leading-tight">{l.name}</div>
                  <div className="flex gap-1 mt-1 flex-wrap">
                    {def.tags.map((tg) => (
                      <span
                        key={tg}
                        className="text-[8px] font-pixel-display px-1 py-0.5 border"
                        style={{ color: TAG_COLORS[tg], borderColor: TAG_COLORS[tg] }}
                      >
                        {lang === 'zh' ? TAG_LABELS[tg].zh : TAG_LABELS[tg].en}
                      </span>
                    ))}
                  </div>
                </div>
                {/* stack progress: NEW / Lv cur → cur+1 / max */}
                <span
                  className={`absolute top-2 right-2 text-[8px] font-pixel-display px-1 py-0.5 border ${
                    isNew
                      ? 'border-[#4ade80] text-[#4ade80]'
                      : 'border-[#94a3b8] text-[#94a3b8]'
                  }`}
                >
                  {isNew
                    ? 'NEW'
                    : `Lv ${cur} → ${cur + 1} / ${def.maxStacks}`}
                </span>
              </div>

              <p className="text-[10px] text-[#cbd5e1] leading-relaxed min-h-[42px]">{l.desc}</p>

              {active && (
                <div className="mt-2 text-[9px] font-pixel-display text-[#fde047] text-center animate-pulse">
                  ▶ {t('perk.hint')} [Enter / A]
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
