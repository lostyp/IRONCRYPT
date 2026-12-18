import React, { useEffect, useState } from 'react';
import { audio } from '../game/audio';
import { useI18n } from '../game/i18n';
import type { PerkOffer } from '../game/build/buildManager';
import type { BuildTag, PerkDef } from '../game/build/types';

/**
 * M2 floor/boss-clear perk 3-choice modal (docs/M2_BUILD_ARCHITECTURE_DRAFT §5).
 * Focus stack order: StoryOverlay > PerkChoice > HubModal > FloorMap > Pause.
 * Esc deliberately does NOT close it — the player must pick one.
 */

const TAG_COLORS: Record<BuildTag, string> = {
  crit: '#fde047',
  status: '#4ade80',
  shield: '#38bdf8',
  summon: '#c4b5fd',
  util: '#94a3b8',
};

const TAG_LABELS: Record<BuildTag, { zh: string; en: string }> = {
  crit: { zh: '暴击', en: 'CRIT' },
  status: { zh: '异常', en: 'STATUS' },
  shield: { zh: '护盾', en: 'SHIELD' },
  summon: { zh: '召唤', en: 'SUMMON' },
  util: { zh: '通用', en: 'UTILITY' },
};

interface PerkChoiceModalProps {
  offer: PerkOffer;
  onPick: (id: string) => void;
}

export const PerkChoiceModal: React.FC<PerkChoiceModalProps> = ({ offer, onPick }) => {
  const { lang, t } = useI18n();
  const [selected, setSelected] = useState(0);

  useEffect(() => {
    setSelected(0);
  }, [offer]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        setSelected((s) => (s + 1) % offer.choices.length);
        audio.uiClick();
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        setSelected((s) => (s - 1 + offer.choices.length) % offer.choices.length);
        audio.uiClick();
      } else if (e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter') {
        e.preventDefault();
        const def = offer.choices[selected];
        if (def) {
          audio.pickupGem();
          onPick(def.id);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [offer, selected, onPick]);

  const loc = (def: PerkDef) => (lang === 'zh' ? { name: def.name.zh, desc: def.desc.zh } : { name: def.name.en, desc: def.desc.en });

  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-black/80 p-4 gap-4">
      <h2 className="font-pixel-display text-lg text-[#fde047] tracking-wider">
        {t('perk.title')}
      </h2>
      {offer.source === 'boss' && (
        <div className="text-[10px] font-pixel-display text-[#38bdf8]">{t('perk.bossRefill')}</div>
      )}
      <div className="flex flex-wrap justify-center gap-4 max-w-4xl">
        {offer.choices.map((def, i) => {
          const l = loc(def);
          const active = i === selected;
          return (
            <button
              key={def.id}
              onMouseEnter={() => setSelected(i)}
              onClick={() => {
                audio.pickupGem();
                onPick(def.id);
              }}
              className={`pixel-frame w-56 p-4 text-left cursor-pointer transition-transform ${
                active ? 'scale-105 ring-2 ring-[#fde047]' : 'opacity-85'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-pixel-display text-[11px] text-[#e2c9a0] leading-tight">{l.name}</span>
                {def.maxStacks > 1 && (
                  <span className="text-[9px] font-pixel-display text-[#94a3b8]">×{def.maxStacks}</span>
                )}
              </div>
              <div className="flex gap-1 mb-2 flex-wrap">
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
              <p className="text-[10px] text-[#cbd5e1] leading-relaxed min-h-[42px]">{l.desc}</p>
              {active && (
                <div className="mt-2 text-[9px] font-pixel-display text-[#fde047] text-center">▶ {t('perk.hint')}</div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
