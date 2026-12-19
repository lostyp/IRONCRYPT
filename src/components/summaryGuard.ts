/**
 * IRONCRYPT — death/summary panel mistouch guard (V1-Combat-Juice).
 *
 * Pure helpers (unit-tested in tests/vol1.juice.test.ts). When the player
 * dies mid-dash they are often STILL HOLDING Space (or mashing Enter); the
 * browser turns those keys into clicks on whichever button holds focus, so
 * the summary panel can swallow them for a short grace window.
 *
 * RunSummaryModal mounts with: blur activeElement (no hidden HUD button
 * keeps focus) + a capture-phase swallow of Space/Enter keydown+keyup for
 * SUMMARY_KEY_GUARD_MS — deliberate presses after the window still work.
 */

/** Grace window (ms) after the panel opens during which submit keys are swallowed. */
export const SUMMARY_KEY_GUARD_MS = 350;

/** Keys that activate a focused <button> (click on keydown / keyup). */
export function isMistouchRiskKey(code: string): boolean {
  return code === 'Space' || code === 'Enter' || code === 'NumpadEnter';
}

/** True while the grace window is still open (elapsed since mount). */
export function isSummaryGuardActive(elapsedMs: number): boolean {
  return elapsedMs >= 0 && elapsedMs < SUMMARY_KEY_GUARD_MS;
}

/** A key event must be swallowed while the guard is active and the key is a risk key. */
export function shouldSwallowSummaryKey(code: string, elapsedMs: number): boolean {
  return isSummaryGuardActive(elapsedMs) && isMistouchRiskKey(code);
}
