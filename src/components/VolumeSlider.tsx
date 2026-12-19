import React from 'react';

/**
 * M5-B — commercial settings slider (BGM / SFX volume, 0–100).
 *
 * Composed of three buttons (− · track · +) so the existing pad navigation
 * (`moveNavFocus` walks `button` elements) reaches it. The owning panel
 * reads `data-slider-key` off the focused element to turn pad left/right —
 * and the capture-phase arrow handler — into ±10 nudges, so 手柄左右微调
 * works without touching the shared nav helper.
 */

const STEP = 10;

function clampPct(v: number): number {
  return Math.max(0, Math.min(100, Math.round(v)));
}

interface VolumeSliderProps {
  /** Slider channel id — exposed as `data-slider-key` for pad adjust. */
  sliderKey: 'bgm' | 'sfx';
  label: string;
  /** Current value 0–100 (already clamped by the caller). */
  value: number;
  onChange(next: number): void;
  /** Fill/accent color (BGM amber vs SFX cyan). */
  accent?: string;
}

export const VolumeSlider: React.FC<VolumeSliderProps> = ({
  sliderKey,
  label,
  value,
  onChange,
  accent = '#38bdf8',
}) => {
  const pct = clampPct(value);
  const nudge = (dir: -1 | 1) => {
    const next = clampPct(pct + dir * STEP);
    if (next !== pct) onChange(next);
  };
  const trackSet = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const p = ((e.clientX - rect.left) / rect.width) * 100;
    const next = clampPct(p);
    if (next !== pct) onChange(next);
  };
  const stepBtn =
    'pixel-btn px-1.5 py-0.5 text-[10px] font-pixel-display leading-none cursor-pointer bg-[#1f222e] hover:bg-[#2d3244] text-[#cbd5e1] focus-visible:outline-2 focus-visible:outline-[#fde047]';

  return (
    <div className="flex items-center gap-1.5 w-full" data-slider-key={sliderKey}>
      <span
        className="text-[9px] font-pixel-display text-[#cbd5e1] whitespace-nowrap shrink-0"
        style={{ minWidth: 64 }}
      >
        {label}
      </span>
      <button
        type="button"
        data-slider-key={sliderKey}
        data-settings-control
        aria-label={`${label} -${STEP}`}
        onClick={() => nudge(-1)}
        className={stepBtn}
      >
        −
      </button>
      <button
        type="button"
        data-slider-key={sliderKey}
        data-settings-control
        role="slider"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        onClick={trackSet}
        title={`${label}: ${pct}%`}
        className="relative flex-1 h-4 min-w-[56px] bg-[#12131c] border-2 border-[#2a2d3a] overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-[#fde047]"
      >
        <span
          className="absolute inset-y-0 left-0 block"
          style={{ width: `${pct}%`, background: accent, opacity: 0.85 }}
        />
        <span
          className="absolute top-0 bottom-0 w-[3px] bg-[#f8fafc]"
          style={{ left: `calc(${pct}% - 1px)`, opacity: 0.9 }}
        />
      </button>
      <button
        type="button"
        data-slider-key={sliderKey}
        data-settings-control
        aria-label={`${label} +${STEP}`}
        onClick={() => nudge(1)}
        className={stepBtn}
      >
        +
      </button>
      <span className="text-[9px] font-pixel-ui tabular-nums text-[#94a3b8] w-8 text-right shrink-0">
        {pct}%
      </span>
    </div>
  );
};
