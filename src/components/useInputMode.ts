/**
 * IRONCRYPT — React binding for the input-source module (M5-A).
 *
 * useSyncExternalStore-style subscription: components re-render when the
 * active input source flips between keyboard and gamepad, so key hints
 * ([E] ↔ (A) …) follow the device the player actually touched last.
 */

import { useEffect, useState } from 'react';
import { getInputMode, subscribeInputMode, type InputMode } from '../game/input/inputMode';

export function useInputMode(): InputMode {
  const [mode, setMode] = useState<InputMode>(getInputMode());
  useEffect(() => subscribeInputMode(setMode), []);
  return mode;
}
