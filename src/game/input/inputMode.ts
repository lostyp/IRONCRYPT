/**
 * IRONCRYPT — input source tracking + dynamic key hints (M5-A).
 *
 * Steam Deck Verified 前置：记录最近活跃输入源（手柄任意按键/摇杆输入 →
 * 'gamepad'；键鼠操作 → 'keyboard'），HUD 底部与交互提示按当前输入源
 * 动态切换按键标签（[E] ↔ (A) 等）。
 *
 * Zero DOM: the engine (and anything else) reports input; React subscribes
 * via useInputMode(). Framework-free like gameBus — a future native build
 * swaps the reporter without touching call sites.
 */

export type InputMode = 'keyboard' | 'gamepad';

let currentMode: InputMode = 'keyboard';
const listeners = new Set<(mode: InputMode) => void>();

export function getInputMode(): InputMode {
  return currentMode;
}

export function setInputMode(mode: InputMode): void {
  if (currentMode === mode) return;
  currentMode = mode;
  for (const fn of listeners) {
    try {
      fn(mode);
    } catch (err) {
      console.error('[inputMode] listener error', err);
    }
  }
}

export function subscribeInputMode(fn: (mode: InputMode) => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/* ------------------------------------------------------------------ */
/* Key hint labels (Steam Deck style: keyboard ↔ gamepad)              */
/* ------------------------------------------------------------------ */

export type HintAction =
  | 'interact' // [E] ↔ (A)   圣像/誓约碑/Boss Rush 门/NPC
  | 'inventory' // [I] ↔ (Y)   背包/装备
  | 'dash' // [Space] ↔ (B)   冲刺/专属技能
  | 'pause' // [Esc] ↔ (Start) 暂停
  | 'map' // [M] ↔ (Select)  地图
  | 'autoAim' // [Tab] ↔ (Select) 自动瞄准
  | 'swap' // [Q] ↔ (LB/RB)   切换武器
  | 'daily'; // [B] ↔ (X)     每日挑战（圣所）

const KEY_HINTS: Record<HintAction, Record<InputMode, string>> = {
  interact: { keyboard: '[E]', gamepad: '(A)' },
  inventory: { keyboard: '[I]', gamepad: '(Y)' },
  dash: { keyboard: '[Space]', gamepad: '(B)' },
  pause: { keyboard: '[Esc]', gamepad: '(Start)' },
  map: { keyboard: '[M]', gamepad: '(Select)' },
  autoAim: { keyboard: '[Tab]', gamepad: '(Select)' },
  swap: { keyboard: '[Q]', gamepad: '(LB/RB)' },
  daily: { keyboard: '[B]', gamepad: '(X)' },
};

/** Key label for an action under the given input mode. */
export function keyHint(action: HintAction, mode: InputMode = getInputMode()): string {
  return KEY_HINTS[action][mode];
}

/**
 * i18n 文案里的字面键位 token → 当前输入源的键位标签（M5-A）。
 * 现有 5 语言字符串（hud.interactKey / menuKey / mapKey / pauseTitle 等）
 * 内嵌 [E]/[ESC]/[M] 字面量，逐键位渲染时统一走这里切换，
 * 避免为每种输入源各存一份 5 语言文案。
 */
export function localizeKeyHints(text: string, mode: InputMode = getInputMode()): string {
  if (mode === 'keyboard') return text; // keyboard labels are the i18n source of truth
  return text
    .replace('[E]', KEY_HINTS.interact[mode])
    .replace('[I]', KEY_HINTS.inventory[mode])
    .replace('[ESC]', KEY_HINTS.pause[mode])
    .replace('(Esc)', KEY_HINTS.pause[mode])
    .replace('(ESC)', KEY_HINTS.pause[mode])
    .replace('[M]', KEY_HINTS.map[mode])
    .replace('[B]', KEY_HINTS.daily[mode])
    .replace('[Space]', KEY_HINTS.dash[mode])
    .replace('[Tab]', KEY_HINTS.autoAim[mode])
    .replace('[Q]', KEY_HINTS.swap[mode]);
}
