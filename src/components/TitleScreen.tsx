import React, { useEffect } from 'react';
import { MetaProgress } from '../game/types';

interface TitleScreenProps {
  meta: MetaProgress;
  onStartRun: () => void;
  onEnterHub: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({ meta, onStartRun, onEnterHub }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onStartRun();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStartRun]);

  return (
    <div className="fixed inset-0 z-20 flex flex-col items-center justify-between px-6 py-10 pointer-events-none">
      {/* Subtle top-to-bottom vignette scrim (no backdrop-blur over live canvas) */}
      <div
        className="fixed inset-0 -z-10"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(16,17,22,0.18) 0%, rgba(13,14,19,0.72) 68%, rgba(10,11,15,0.92) 100%)',
        }}
      />

      {/* Quiet top meta progress strip */}
      <div className="flex items-center gap-4 text-xs tracking-wider text-[#cbd5e1] font-pixel-ui tabular-nums">
        <span>BEST FLOOR {meta.bestFloor}</span>
        <span aria-hidden="true" className="text-[#64748b]">·</span>
        <span className="text-[#38bdf8]">{meta.soulGems} SOUL GEMS</span>
        <span aria-hidden="true" className="text-[#64748b]">·</span>
        <span>WEAPONS {meta.unlockedWeapons.length}/10</span>
      </div>

      {/* Centerpiece bespoke pixel-art SVG Title Lockup & Actions */}
      <div className="flex flex-col items-center gap-8 max-w-2xl w-full pointer-events-auto">
        <div className="flex flex-col items-center gap-3">
          <svg
            viewBox="0 0 460 116"
            className="w-[340px] sm:w-[460px] h-auto drop-shadow-[0_6px_0_rgba(0,0,0,0.85)]"
            aria-label="IRONCRYPT"
            role="img"
          >
            {/* Crossed Pixel Swords Crest behind title */}
            <g transform="translate(230, 22)">
              <rect x="-24" y="-12" width="48" height="4" fill="#101116" />
              <rect x="-20" y="-10" width="40" height="4" fill="#cbd5e1" />
              <rect x="-6" y="-18" width="12" height="20" fill="#101116" />
              <rect x="-4" y="-16" width="8" height="16" fill="#dc2626" />
              <rect x="-2" y="-14" width="4" height="6" fill="#fca5a5" />
            </g>

            {/* Pixel bevel plaque */}
            <rect x="14" y="28" width="432" height="68" fill="#14110f" />
            <rect x="18" y="32" width="424" height="60" fill="#2b2621" />
            <rect x="22" y="36" width="416" height="52" fill="#1c1d24" />
            <rect x="18" y="32" width="424" height="4" fill="#8b7355" />
            <rect x="18" y="88" width="424" height="4" fill="#4a3e31" />
            {/* Corner rivets */}
            <rect x="26" y="40" width="6" height="6" fill="#f59e0b" />
            <rect x="428" y="40" width="6" height="6" fill="#f59e0b" />
            <rect x="26" y="78" width="6" height="6" fill="#f59e0b" />
            <rect x="428" y="78" width="6" height="6" fill="#f59e0b" />

            {/* Title text with crisp retro drop shadow */}
            <text
              x="230"
              y="74"
              textAnchor="middle"
              fill="#0a0b0e"
              style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '36px', letterSpacing: '4px' }}
              dx="4"
              dy="4"
            >
              IRONCRYPT
            </text>
            <text
              x="230"
              y="74"
              textAnchor="middle"
              fill="#f8fafc"
              style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '36px', letterSpacing: '4px' }}
            >
              IRONCRYPT
            </text>

            {/* Accent underline */}
            <rect x="96" y="102" width="268" height="4" fill="#101116" />
            <rect x="100" y="103" width="260" height="2" fill="#f59e0b" />
          </svg>

          <p className="text-xs sm:text-sm text-[#cbd5e1] text-center tracking-wide">
            Procedural Pixel Roguelite Dungeon Shooter
          </p>
        </div>

        {/* Primary & Secondary CTAs */}
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <button
            onClick={onStartRun}
            className="pixel-btn bg-[#d97706] hover:bg-[#f59e0b] text-[#14110f] font-pixel-display text-sm px-8 py-4 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#fde047]"
          >
            Start Run
          </button>
          <button
            onClick={onEnterHub}
            className="pixel-btn bg-[#2b303c] hover:bg-[#383f4f] text-[#f1f5f9] font-pixel-display text-xs px-6 py-4 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#38bdf8]"
          >
            Sanctuary Hub
          </button>
        </div>
      </div>

      {/* Single flat control-hint line */}
      <div className="text-[11px] sm:text-xs text-[#94a3b8] tracking-wide text-center font-pixel-ui">
        WASD Move · Mouse Aim &amp; Fire · Space Dash · Q Swap Weapon · E Interact · Esc Pause
      </div>
    </div>
  );
};
