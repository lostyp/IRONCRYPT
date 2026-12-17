/**
 * IRONCRYPT — StoryOverlay (M1): fullscreen cutscene / dialogue overlay.
 *
 * Style: .pixel-frame (bronze) / .pixel-frame-dark (dark iron) per bigger's
 * review; portraits in solid #171d29 boxes with .pixelated rendering.
 * Input: keyboard (↑↓ choices, Enter/Space advance, L history, A auto,
 * Esc closes history first, hold S/click Skip), mouse and gamepad (A advance,
 * B back, stick/dpad choice navigation).
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { LanguageCode, LocalizedText, StoryChoice } from '../game/story/types';
import type { StoryRuntimeState } from '../game/story/storyManager';
import { tStory } from '../game/story/storyI18n';
import { getHeroPortraitDataUrl } from '../game/sprites';

interface StoryOverlayProps {
  state: StoryRuntimeState;
  lang: LanguageCode;
  heroId: string;
  onAdvance(): void;
  onSkip(): void;
  onChoose(choiceIdOrIndex: string | number): void;
  onMoveChoice(delta: number): void;
}

const PORTRAIT_BOX = '#171d29';
const STORY_ASSET_BASE = 'assets/story';
const TYPE_SPEED_MS = 28; // per character
const HOLD_SKIP_MS = 650;

/** Speaker display names not covered by script speakerName fields. */
const SPEAKER_NAMES: Record<string, LocalizedText> = {
  narrator: { zh: '', en: '' },
  hero: { zh: '灰烬', en: 'Ashen' },
};

export function StoryOverlay({ state, lang, heroId, onAdvance, onSkip, onChoose, onMoveChoice }: StoryOverlayProps) {
  const script = state.activeScript;
  const line = script?.lines[state.lineIndex];
  const [typedCount, setTypedCount] = useState(0);
  const [showHistory, setShowHistory] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [bgFailed, setBgFailed] = useState<Record<string, boolean>>({});
  const [portraitFailed, setPortraitFailed] = useState<Record<string, boolean>>({});
  const holdTimerRef = useRef<number | null>(null);
  const skipTriggeredRef = useRef(false);

  const text = line ? line.text[lang] ?? line.text.en : '';
  const speakerName = line
    ? line.speakerName
      ? line.speakerName[lang] ?? line.speakerName.en
      : line.speaker
        ? SPEAKER_NAMES[line.speaker]
          ? SPEAKER_NAMES[line.speaker][lang] || SPEAKER_NAMES[line.speaker].en
          : line.speaker
        : tStory('story.ui.speaker.unknown', lang)
    : '';

  /* ------------------------- typewriter ------------------------- */
  useEffect(() => {
    setTypedCount(0);
    if (!text) return;
    const timer = window.setInterval(() => {
      setTypedCount((n) => {
        if (n >= text.length) {
          window.clearInterval(timer);
          return n;
        }
        return n + 1;
      });
    }, TYPE_SPEED_MS);
    return () => window.clearInterval(timer);
  }, [text]);

  const lineFullyTyped = typedCount >= text.length;

  /* ------------------------- auto play --------------------------- */
  useEffect(() => {
    if (!autoPlay || !line) return;
    const wait = Math.max(text.length * TYPE_SPEED_MS + 800, 1400);
    const t = window.setTimeout(() => onAdvance(), wait);
    return () => window.clearTimeout(t);
  }, [autoPlay, line, state.lineIndex, text, onAdvance]);

  const revealOrAdvance = useCallback(() => {
    if (!lineFullyTyped) setTypedCount(text.length);
    else onAdvance();
  }, [lineFullyTyped, text.length, onAdvance]);

  /* --------------------- keyboard handling ----------------------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Capture-phase: swallow all keys while the story owns the screen so the
      // engine (map/pause/skill hotkeys) never reacts behind the overlay.
      e.stopPropagation();
      if (showHistory) {
        if (e.key === 'Escape' || e.key === 'l' || e.key === 'L') setShowHistory(false);
        e.preventDefault();
        return;
      }
      switch (e.key) {
        case 'Enter':
        case ' ':
          e.preventDefault();
          if (state.phase === 'choice') onChoose(state.selectedChoice);
          else revealOrAdvance();
          break;
        case 'ArrowUp':
          if (state.phase === 'choice') { e.preventDefault(); onMoveChoice(-1); }
          break;
        case 'ArrowDown':
          if (state.phase === 'choice') { e.preventDefault(); onMoveChoice(1); }
          break;
        case 'l':
        case 'L':
          setShowHistory(true);
          break;
        case 'a':
        case 'A':
          setAutoPlay((v) => !v);
          break;
        case 'Escape':
          e.preventDefault();
          if (state.phase !== 'choice') onSkip();
          break;
        default:
          break;
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [showHistory, state.phase, state.selectedChoice, revealOrAdvance, onChoose, onMoveChoice, onSkip]);

  /* ---------------------- gamepad handling ----------------------- */
  useEffect(() => {
    let raf = 0;
    let prevA = false;
    let prevB = false;
    let prevUp = false;
    let prevDown = false;
    let prevY = false;
    const poll = () => {
      const pads = navigator.getGamepads?.() ?? [];
      const pad = Array.from(pads).find((p) => p && p.connected);
      if (pad) {
        const a = pad.buttons[0]?.pressed;
        const b = pad.buttons[1]?.pressed;
        const y = pad.buttons[3]?.pressed;
        const up = pad.buttons[12]?.pressed || pad.axes[1] < -0.6;
        const down = pad.buttons[13]?.pressed || pad.axes[1] > 0.6;
        if (a && !prevA) {
          if (showHistory) setShowHistory(false);
          else if (state.phase === 'choice') onChoose(state.selectedChoice);
          else revealOrAdvance();
        }
        if (b && !prevB && showHistory) setShowHistory(false);
        if (y && !prevY) setAutoPlay((v) => !v);
        if (up && !prevUp && state.phase === 'choice') onMoveChoice(-1);
        if (down && !prevDown && state.phase === 'choice') onMoveChoice(1);
        prevA = !!a; prevB = !!b; prevY = !!y; prevUp = !!up; prevDown = !!down;
      }
      raf = requestAnimationFrame(poll);
    };
    raf = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(raf);
  }, [showHistory, state.phase, state.selectedChoice, revealOrAdvance, onChoose, onMoveChoice]);

  /* ------------------- skip: click + hold-to-skip ----------------- */
  const triggerSkip = useCallback(() => {
    if (skipTriggeredRef.current) return;
    skipTriggeredRef.current = true;
    onSkip();
    window.setTimeout(() => { skipTriggeredRef.current = false; }, 300);
  }, [onSkip]);

  const startHold = () => {
    if (holdTimerRef.current) return;
    holdTimerRef.current = window.setTimeout(triggerSkip, HOLD_SKIP_MS);
  };
  const cancelHold = () => {
    if (holdTimerRef.current) { window.clearTimeout(holdTimerRef.current); holdTimerRef.current = null; }
  };

  if (!script) return null;

  const currentChoice: StoryChoice | undefined = script.choice?.[state.selectedChoice];
  const isNarration = line?.side === 'narrator' || !line?.side;
  const portraitKey = line?.portrait;
  const isHeroSpeaker = line?.speaker !== undefined && ['hero'].includes(line.speaker);
  const portraitSrc = portraitKey
    ? `${STORY_ASSET_BASE}/${portraitKey}.png`
    : isHeroSpeaker
      ? getHeroPortraitDataUrl(heroId as never)
      : null;
  const portraitFailedKey = portraitKey ?? '__hero__';

  const bgKey = (() => {
    // Sticky: scan backwards from the current line so a line without `bg`
    // keeps the most recent cutscene art instead of jumping back to frame 0.
    if (!script) return undefined;
    for (let i = Math.min(state.lineIndex, script.lines.length - 1); i >= 0; i--) {
      const b = script.lines[i]?.bg;
      if (b) return b;
    }
    return undefined;
  })();
  const bgSrc = bgKey && !bgFailed[bgKey] ? `${STORY_ASSET_BASE}/${bgKey}.png` : null;

  const advanceOrRevealClick = () => {
    if (state.phase === 'choice') return;
    revealOrAdvance();
  };

  return (
    <div
      className="absolute inset-0 z-50 flex flex-col items-center justify-end bg-black/70"
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onMouseUp={(e) => e.stopPropagation()}
    >
      {/* 16:9 CG / background frame */}
      <div
        className="absolute inset-0 flex items-start justify-center pt-[3vh]"
        onClick={advanceOrRevealClick}
      >
        <div className="relative w-[min(92vw,calc(84vh*16/9))] aspect-video pixelated overflow-hidden bg-[#0b0d14] border-4 border-[#090a0f]">
          {bgSrc && (
            <img
              src={bgSrc}
              alt=""
              className="w-full h-full object-cover pixelated"
              onError={() => setBgFailed((m) => ({ ...m, [bgKey as string]: true }))}
            />
          )}
          {!bgSrc && <div className="absolute inset-0 bg-gradient-to-b from-[#171d29] to-[#0b0d14]" />}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/30" />
        </div>
      </div>

      {/* Top-right controls: Skip (hold) / History (L) / Auto (A) */}
      {!showHistory && (
        <div className="absolute top-3 right-3 flex items-center gap-2 z-10">
          {state.phase !== 'choice' && script.skippable !== false && (
            <button
              className="pixel-frame-dark px-3 py-1.5 text-[10px] font-pixel-display text-[#e2c9a0] active:translate-y-[1px] select-none"
              onMouseDown={startHold}
              onMouseUp={cancelHold}
              onMouseLeave={cancelHold}
              onTouchStart={startHold}
              onTouchEnd={cancelHold}
              onClick={(e) => { e.stopPropagation(); }}
              title={tStory('story.ui.skipHint', lang)}
            >
              {tStory('story.ui.skip', lang)} »
            </button>
          )}
          <button
            className="pixel-frame-dark px-3 py-1.5 text-[10px] font-pixel-display text-[#e2c9a0] active:translate-y-[1px]"
            onClick={(e) => { e.stopPropagation(); setShowHistory(true); }}
          >
            {tStory('story.ui.history', lang)} (L)
          </button>
          <button
            className={`px-3 py-1.5 text-[10px] font-pixel-display border-2 active:translate-y-[1px] ${
              autoPlay
                ? 'pixel-frame text-[#fde047] border-[#facc15]'
                : 'pixel-frame-dark text-[#e2c9a0]'
            }`}
            onClick={(e) => { e.stopPropagation(); setAutoPlay((v) => !v); }}
          >
            {tStory('story.ui.auto', lang)} (A)
          </button>
        </div>
      )}

      {/* Dialogue box */}
      {!showHistory && line && (
        <div
          className="relative z-10 w-[min(94vw,880px)] mb-[3vh] cursor-pointer"
          onClick={advanceOrRevealClick}
        >
          {/* portraits: only for left/right speakers with an art source —
              center/title cards (e.g. chapter titles) get no empty ? box */}
          {line && (line.side === 'left' || line.side === 'right') && (
            <div
              className={`absolute -top-16 ${line.side === 'right' ? 'right-4' : 'left-4'} w-32 h-32 flex items-center justify-center border-4 border-[#090a0f]`}
              style={{ background: PORTRAIT_BOX }}
            >
              {portraitSrc && !portraitFailed[portraitFailedKey] ? (
                <img
                  src={portraitSrc}
                  alt={speakerName}
                  className="w-full h-full object-cover pixelated"
                  onError={() => setPortraitFailed((m) => ({ ...m, [portraitFailedKey]: true }))}
                />
              ) : (
                <span className="font-pixel-display text-3xl text-[#e2c9a0]">
                  {(speakerName || '?').charAt(0)}
                </span>
              )}
            </div>
          )}

          <div className="pixel-frame px-5 pt-8 pb-4 min-h-[132px]">
            {!isNarration && speakerName && (
              <div className="font-pixel-display text-xs text-[#fde047] mb-2 tracking-wide">
                {speakerName}
              </div>
            )}
            <p
              className={`font-pixel-display leading-relaxed ${
                isNarration ? 'text-[#cbd5e1] text-sm italic' : 'text-[#f8fafc] text-base'
              } min-h-[3.2em] whitespace-pre-wrap`}
            >
              {text.slice(0, typedCount)}
              {!lineFullyTyped && <span className="text-[#facc15]">▌</span>}
            </p>

            {/* choices */}
            {state.phase === 'choice' && script.choice && (
              <div className="mt-4 flex flex-col gap-2">
                {script.choice.map((c, i) => (
                  <button
                    key={c.id}
                    className={`text-left px-4 py-2.5 font-pixel-display text-sm border-2 transition-colors ${
                      i === state.selectedChoice
                        ? 'border-[#facc15] bg-[#3a2c14] text-[#fde047]'
                        : 'border-[#6b4728] bg-[#241b12] text-[#e2c9a0] hover:border-[#facc15]'
                    }`}
                    onClick={(e) => { e.stopPropagation(); onChoose(c.id); }}
                    onMouseEnter={() => {
                      if (i !== state.selectedChoice) onMoveChoice(i - state.selectedChoice);
                    }}
                  >
                    {c.text[lang] ?? c.text.en}
                  </button>
                ))}
              </div>
            )}

            {state.phase !== 'choice' && lineFullyTyped && (
              <div className="text-right text-[10px] font-pixel-display text-[#facc15] animate-pulse">
                {autoPlay ? '…' : `▾ ${tStory('story.ui.continue', lang)} (Enter)`}
              </div>
            )}
          </div>
        </div>
      )}

      {/* History panel */}
      {showHistory && (
        <div className="absolute inset-0 z-20 bg-black/85 flex items-center justify-center p-6">
          <div className="pixel-frame-dark w-[min(92vw,720px)] max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between px-4 pt-3 pb-2 border-b-2 border-[#090a0f]">
              <h3 className="font-pixel-display text-sm text-[#e2c9a0]">
                {tStory('story.ui.history', lang)}
              </h3>
              <button
                className="pixel-frame px-3 py-1 text-[10px] font-pixel-display text-[#fde047]"
                onClick={() => setShowHistory(false)}
              >
                {tStory('story.ui.close', lang)} (Esc)
              </button>
            </div>
            <div className="overflow-y-auto px-4 py-3 flex flex-col gap-3">
              {state.history.length === 0 && (
                <p className="text-xs text-[#94a3b8] font-pixel-display">…</p>
              )}
              {state.history.map((h, i) => {
                const name = h.speakerName
                  ? h.speakerName[lang] ?? h.speakerName.en
                  : h.speaker
                    ? SPEAKER_NAMES[h.speaker]?.[lang] || SPEAKER_NAMES[h.speaker]?.en || h.speaker
                    : '';
                return (
                  <div key={i} className="text-sm">
                    {name && (
                      <span className="font-pixel-display text-[#fde047] mr-2">{name}</span>
                    )}
                    <span className="text-[#e2e8f0]">{h.text[lang] ?? h.text.en}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
