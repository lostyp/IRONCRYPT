/**
 * IRONCRYPT — BestiaryToast (V1-Combat-Juice).
 *
 * Right side, BELOW the AchievementToast column (top-44 vs top-14 — the two
 * banners never overlap), non-blocking "new bestiary discovery" micro-toast.
 * Subscribes to `bestiary:discovered` on the shared gameBus (fired exactly
 * once per mob on its first kill); a FIFO queue shows one banner for 2.6s
 * then slides to the next, so bursts never stack and combat/pause rendering
 * is never blocked (pure overlay, pointer-events-none, no pause).
 */

import { useEffect, useRef, useState } from 'react';
import { gameBus } from '../game/events/gameBus';
import { VOL1_MOB_BY_ID } from '../game/entities/vol1Mobs';
import type { LanguageCode } from '../game/i18n';

const BANNER_MS = 2600;

interface DiscoveryPayload {
  mobId: string;
  discoveredCount: number;
  total: number;
}

export function BestiaryToast({ lang }: { lang: LanguageCode }) {
  const [current, setCurrent] = useState<DiscoveryPayload | null>(null);
  const [visible, setVisible] = useState(false);
  const queueRef = useRef<DiscoveryPayload[]>([]);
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
        timerRef.current = window.setTimeout(advance, 220);
      }, BANNER_MS);
    };

    const off = gameBus.on('bestiary:discovered', (payload) => {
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
  const def = VOL1_MOB_BY_ID[current.mobId];
  const name = def ? (lang === 'zh' ? def.name.zh : def.name.en) : current.mobId;
  const header = lang === 'zh' ? '新图鉴发现' : 'NEW BESTIARY ENTRY';
  const progress = lang === 'zh' ? `已发现 ${current.discoveredCount}/${current.total}` : `Discovered ${current.discoveredCount}/${current.total}`;

  return (
    <div className="fixed top-44 right-4 z-50 pointer-events-none" role="status" aria-live="polite">
      <div
        className="pixel-frame-dark w-[300px] px-3.5 py-2.5 flex items-center gap-3 transition-all duration-300 ease-out"
        style={{
          transform: visible ? 'translateX(0)' : 'translateX(calc(100% + 24px))',
          opacity: visible ? 1 : 0,
          borderColor: '#3fbfae',
          boxShadow: '0 0 16px rgba(56, 224, 200, 0.22), 0 4px 0 rgba(0,0,0,0.85)',
          background: 'linear-gradient(135deg, #12231f 0%, #0e1613 100%)',
        }}
      >
        {/* teal codex page mark */}
        <svg viewBox="0 0 20 20" className="w-8 h-8 shrink-0" aria-hidden="true">
          <rect x="1" y="1" width="18" height="18" fill="#0c1512" stroke="#3fbfae" strokeWidth="1.5" />
          <path d="M10 4l1.9 3.9 4.3.6-3.1 3 .7 4.2-3.8-2-3.8 2 .7-4.2-3.1-3 4.3-.6L10 4z" fill="#5eead4" stroke="#2dd4bf" strokeWidth="0.6" />
        </svg>
        <div className="min-w-0">
          <div className="text-[9px] font-pixel-display tracking-wider text-[#3fbfae]">{header}</div>
          <div className="font-pixel-display text-[11px] text-[#a7f3e5] truncate">{name}</div>
          <div className="text-[10px] text-[#cbd5e1] tabular-nums">{progress}</div>
        </div>
      </div>
    </div>
  );
}
