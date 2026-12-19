/**
 * IRONCRYPT — AchievementToast (M5-A).
 *
 * Right-top, non-blocking bronze+amber "achievement unlocked" banner.
 * Subscribes to `achievement:unlocked` on the shared gameBus; a FIFO queue
 * shows one banner for 3.5s then slides to the next, so bursts never stack
 * and combat/pause rendering is never blocked (pure overlay, no pause).
 */

import { useEffect, useRef, useState } from 'react';
import { gameBus } from '../game/events/gameBus';
import type { AchievementUnlockedPayload } from '../game/achievements/achievementManager';
import type { LanguageCode } from '../game/i18n';

const BANNER_MS = 3500;

export function AchievementToast({ lang }: { lang: LanguageCode }) {
  const [current, setCurrent] = useState<AchievementUnlockedPayload | null>(null);
  const [visible, setVisible] = useState(false);
  const queueRef = useRef<AchievementUnlockedPayload[]>([]);
  const busyRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const advance = () => {
      const next = queueRef.current.shift();
      if (!next) {
        busyRef.current = false;
        setVisible(false);
        setCurrent(null);
        return;
      }
      busyRef.current = true;
      setCurrent(next);
      // one frame later → slide-in transition applies
      requestAnimationFrame(() => setVisible(true));
      timerRef.current = window.setTimeout(() => {
        setVisible(false);
        // leave time for the slide-out transition before the next banner
        timerRef.current = window.setTimeout(advance, 240);
      }, BANNER_MS);
    };

    const off = gameBus.on('achievement:unlocked', (payload) => {
      queueRef.current.push(payload);
      if (!busyRef.current) advance();
    });
    return () => {
      off();
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      queueRef.current = [];
      busyRef.current = false;
    };
  }, []);

  if (!current) return null;
  const title = lang === 'zh' ? current.title.zh : current.title.en;
  const desc = lang === 'zh' ? current.desc.zh : current.desc.en;

  return (
    <div className="fixed top-14 right-4 z-50 pointer-events-none" role="status" aria-live="polite">
      <div
        className="pixel-frame-dark w-[340px] px-3.5 py-3 flex items-center gap-3 transition-all duration-300 ease-out"
        style={{
          transform: visible ? 'translateX(0)' : 'translateX(calc(100% + 24px))',
          opacity: visible ? 1 : 0,
          borderColor: '#c99762',
          boxShadow: '0 0 18px rgba(250, 204, 21, 0.25), 0 4px 0 rgba(0,0,0,0.85)',
          background: 'linear-gradient(135deg, #2b2117 0%, #1a150e 100%)',
        }}
      >
        {/* bronze trophy mark */}
        <svg viewBox="0 0 20 20" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="1" y="1" width="18" height="18" fill="#12100b" stroke="#c99762" strokeWidth="1.5" />
          <path
            d="M6 4h8v2h3v2c0 2-1.6 3.2-3.2 3.5A5 5 0 0 1 11 14v1.5h2.5V17h-7v-1.5H9V14a5 5 0 0 1-2.8-2.5C4.6 11.2 3 10 3 8V6h3V4z"
            fill="#facc15"
            stroke="#a16207"
            strokeWidth="0.8"
          />
        </svg>
        <div className="min-w-0">
          <div className="text-[9px] font-pixel-display tracking-wider text-[#c99762]">
            {lang === 'zh' ? '成就解锁' : 'ACHIEVEMENT UNLOCKED'}
          </div>
          <div className="font-pixel-display text-[11px] text-[#fde047] truncate">{title}</div>
          <div className="text-[10px] text-[#cbd5e1] leading-snug line-clamp-2">{desc}</div>
        </div>
      </div>
    </div>
  );
}
