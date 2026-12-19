/**
 * IRONCRYPT — EventOverlay (M2 step ④): event-room encounter panel.
 *
 * Visual language matches StoryOverlay (.pixel-frame parchment on black).
 * Flow: intro lines (Enter/click to advance) → choices → outcome → close.
 * The engine effect for the chosen option is applied by the parent at
 * choose-time; the outcome line is display-only.
 */

import { useEffect, useState } from 'react';
import { audio } from '../game/audio';
import type { LanguageCode } from '../game/i18n';
import type { LocalizedText } from '../game/story/types';
import type { StoryEventChoice, StoryEventDef } from '../game/story/events';
import { t } from '../game/i18n';
import { useGamepadNav } from './useGamepadNav';

interface EventOverlayProps {
  event: StoryEventDef;
  lang: LanguageCode;
  /** Applies the chosen option's effect via the engine. */
  onChoose(choice: StoryEventChoice): void;
  onClose(): void;
}

const pick = (text: LocalizedText, lang: LanguageCode): string => text[lang] ?? text.en;

export function EventOverlay({ event, lang, onChoose, onClose }: EventOverlayProps) {
  const [lineIdx, setLineIdx] = useState(0);
  const [phase, setPhase] = useState<'lines' | 'choices' | 'outcome'>('lines');
  const [chosen, setChosen] = useState<StoryEventChoice | null>(null);
  const [selectedChoice, setSelectedChoice] = useState(0);

  const advance = () => {
    if (lineIdx < event.lines.length - 1) {
      setLineIdx((i) => i + 1);
      audio.uiClick();
    } else {
      setPhase('choices');
      audio.uiClick();
    }
  };

  const choose = (c: StoryEventChoice) => {
    setChosen(c);
    setPhase('outcome');
    audio.pickupGem();
    onChoose(c);
  };

  /* V1-E: gamepad — A advances/chooses/closes, d-pad walks choices (mirrors
     the keyboard handler below so event rooms are pad-only playable). */
  useGamepadNav({
    onA: () => {
      if (phase === 'lines') advance();
      else if (phase === 'choices') {
        const c = event.choices[selectedChoice];
        if (c) choose(c);
      } else onClose();
    },
    onB: () => {
      if (phase === 'lines') advance();
      else if (phase === 'outcome') onClose();
    },
    onUp: () => {
      if (phase === 'choices') {
        audio.uiClick();
        setSelectedChoice((s) => Math.max(0, s - 1));
      }
    },
    onDown: () => {
      if (phase === 'choices') {
        audio.uiClick();
        setSelectedChoice((s) => Math.min(event.choices.length - 1, s + 1));
      }
    },
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      e.stopPropagation();
      if (phase === 'lines') {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
          e.preventDefault();
          advance();
        }
      } else if (phase === 'choices') {
        if (e.key === 'ArrowUp') { e.preventDefault(); setSelectedChoice((s) => Math.max(0, s - 1)); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); setSelectedChoice((s) => Math.min(event.choices.length - 1, s + 1)); }
        else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          const c = event.choices[selectedChoice];
          if (c) choose(c);
        }
      } else if (phase === 'outcome') {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
          e.preventDefault();
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  });

  const line = event.lines[Math.min(lineIdx, event.lines.length - 1)];

  return (
    <div className="absolute inset-0 z-40 bg-black/80 flex items-center justify-center p-4">
      <div className="pixel-frame w-[min(92vw,720px)] max-h-[84vh] overflow-y-auto p-5">
        <div className="font-pixel-display text-xs text-[#fde047] mb-3 tracking-wider">
          {pick(event.title, lang)}
        </div>

        {phase === 'lines' && (
          <>
            <p className="text-sm text-[#e2e8f0] leading-relaxed min-h-[96px]">{pick(line, lang)}</p>
            <div className="text-right mt-3">
              <button
                className="pixel-btn px-3 py-1 text-[10px] font-pixel-display cursor-pointer"
                onClick={advance}
              >
                ▶ {lang === 'zh' ? '继续 (Enter)' : 'Continue (Enter)'}
              </button>
            </div>
          </>
        )}

        {phase === 'choices' && (
          <div className="flex flex-col gap-2 mt-1">
            {event.choices.map((c, i) => (
              <button
                key={c.id}
                className={`text-left px-4 py-2.5 font-pixel-display text-sm border-2 transition-colors ${
                  i === selectedChoice
                    ? 'border-[#facc15] bg-[#3a2c14] text-[#fde047]'
                    : 'border-[#6b4728] bg-[#241b12] text-[#e2c9a0] hover:border-[#facc15]'
                }`}
                onClick={() => choose(c)}
              >
                {pick(c.text, lang)}
              </button>
            ))}
          </div>
        )}

        {phase === 'outcome' && chosen && (
          <>
            <p className="text-sm text-[#4ade80] leading-relaxed min-h-[72px]">{pick(chosen.outcome, lang)}</p>
            <div className="text-right mt-3">
              <button
                className="pixel-btn px-4 py-1.5 text-[10px] font-pixel-display cursor-pointer"
                onClick={onClose}
              >
                {lang === 'zh' ? '离开 (Enter)' : 'Leave (Enter)'}
              </button>
            </div>
          </>
        )}

        {/* event id for QA */}
        <div className="text-right text-[8px] text-[#475569] font-pixel-display mt-2">{event.id}</div>
      </div>
    </div>
  );
}

// keep t() referenced for future label keys
void t;
