import { useEffect, useRef } from 'react';

/**
 * V1-E — shared gamepad navigation for overlay modals (rAF polling +
 * press-edge dispatch). Completes the pad-only loop on every surface that
 * previously required a mouse (HubModals 英雄台/誓约/每日挑战, pause/map/
 * run-summary overlays, event overlay, title screen).
 *
 * Handlers may be inline closures: they are kept in a ref and always read
 * fresh at press time. Pass `enabled=false` to park the loop.
 */
export interface GamepadNavHandlers {
  onA?: () => void;
  onB?: () => void;
  onX?: () => void;
  onY?: () => void;
  onLb?: () => void;
  onRb?: () => void;
  onStart?: () => void;
  onSelect?: () => void;
  onUp?: () => void;
  onDown?: () => void;
  onLeft?: () => void;
  onRight?: () => void;
}

interface PrevEdges {
  a: boolean; b: boolean; x: boolean; y: boolean;
  lb: boolean; rb: boolean; start: boolean; select: boolean;
  up: boolean; down: boolean; left: boolean; right: boolean;
}

const NO_EDGES: PrevEdges = {
  a: false, b: false, x: false, y: false,
  lb: false, rb: false, start: false, select: false,
  up: false, down: false, left: false, right: false,
};

export function useGamepadNav(handlers: GamepadNavHandlers, enabled = true): void {
  const ref = useRef(handlers);
  ref.current = handlers;

  useEffect(() => {
    if (!enabled) return;
    let prev: PrevEdges = { ...NO_EDGES };
    let raf = 0;
    const poll = () => {
      const pads = navigator.getGamepads?.() ?? [];
      const pad = Array.from(pads).find((p) => p && p.connected);
      if (pad) {
        const h = ref.current;
        const btn = (i: number) => !!pad.buttons[i]?.pressed;
        const a = btn(0);
        const b = btn(1);
        const x = btn(2);
        const y = btn(3);
        const lb = btn(4);
        const rb = btn(5);
        const start = btn(9);
        const select = btn(8);
        const up = btn(12) || (pad.axes[1] ?? 0) < -0.6;
        const down = btn(13) || (pad.axes[1] ?? 0) > 0.6;
        const left = btn(14) || (pad.axes[0] ?? 0) < -0.6;
        const right = btn(15) || (pad.axes[0] ?? 0) > 0.6;
        const press = (now: boolean, before: boolean, fn?: () => void) => {
          if (now && !before) fn?.();
        };
        press(a, prev.a, h.onA);
        press(b, prev.b, h.onB);
        press(x, prev.x, h.onX);
        press(y, prev.y, h.onY);
        press(lb, prev.lb, h.onLb);
        press(rb, prev.rb, h.onRb);
        press(start, prev.start, h.onStart);
        press(select, prev.select, h.onSelect);
        press(up, prev.up, h.onUp);
        press(down, prev.down, h.onDown);
        press(left, prev.left, h.onLeft);
        press(right, prev.right, h.onRight);
        prev = { a, b, x, y, lb, rb, start, select, up, down, left, right };
      } else {
        prev = { ...NO_EDGES };
      }
      raf = requestAnimationFrame(poll);
    };
    raf = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(raf);
  }, [enabled]);
}

/**
 * Focus-based d-pad navigation inside a modal container: moves DOM focus
 * across every visible, enabled button in DOM order (wraps around).
 * Keyboard users get the same via the modals' capture-phase arrow handling.
 */
export function moveNavFocus(root: HTMLElement | null, dir: -1 | 1): void {
  if (!root) return;
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('button:not([disabled])')).filter(
    (el) => el.offsetParent !== null, // visible only (skips display:none sections)
  );
  if (buttons.length === 0) return;
  const active = document.activeElement as HTMLButtonElement | null;
  let idx = active ? buttons.indexOf(active) : -1;
  if (idx === -1) {
    // nothing focused yet → land on the first (dir=1) or last (dir=-1) button
    idx = dir > 0 ? -1 : 0;
  }
  const next = buttons[(idx + dir + buttons.length) % buttons.length];
  next.focus();
  next.scrollIntoView({ block: 'nearest' });
}

/** Clicks the focused button, if it is a control inside `root`. */
export function activateFocusedIn(root: HTMLElement | null): void {
  const active = document.activeElement;
  if (!root || !(active instanceof HTMLElement)) return;
  if (root.contains(active) && active.matches('button:not([disabled])')) {
    active.click();
  }
}
