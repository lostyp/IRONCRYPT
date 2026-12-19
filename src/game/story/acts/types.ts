/**
 * IRONCRYPT — 30-act campaign script data contract (v2.1).
 *
 * Authored by jackey (P0: Act 01–05 first batch, zh + en) and consumed by
 * work1's E2 CutsceneDirector / E3 act wiring. Field shapes follow
 * docs/STORY_AND_PROGRESSION.md §7.2 v2.1:
 *   presentation: 'cinematic' | 'boss_entrance' | 'letterbox_banner'
 *   CutsceneBeat: cg (+ ambientFx) | line | fade  (choose via top-level choice)
 */

import type { LocalizedText } from '../types';

export type ActVolume = 'catacombs' | 'frost' | 'citadel';

export type ActPresentation = 'cinematic' | 'boss_entrance' | 'letterbox_banner';

export type AmbientFx = 'snow' | 'embers' | 'ash' | 'mist' | 'rift';

export type KenBurnsDir = 'in' | 'out' | 'left' | 'right' | 'up' | 'down';

export type ActLineSide = 'left' | 'right' | 'center' | 'narrator';

export type CutsceneBeat =
  | {
      kind: 'cg';
      cg: string;
      holdMs?: number;
      kenBurns?: KenBurnsDir;
      ambientFx?: AmbientFx;
      sfx?: string;
    }
  | {
      kind: 'line';
      speakerId?: string;
      speakerName?: LocalizedText;
      portrait?: string;
      side?: ActLineSide;
      text: LocalizedText;
      effect?: 'shake' | 'flash' | 'fade' | string;
    }
  | {
      kind: 'fade';
      to: 'black' | 'clear';
      ms?: number;
    };

export type ActTrigger =
  | 'act_intro'
  | 'boss_intro'
  | 'boss_outro'
  | 'act_outro'
  | 'hub_interlude'
  | 'hidden_intro'
  // V3-A: 4 endings (resolveEnding-selected) + Act 30 after-credit epilogues.
  // These never fire via scriptForAct — the App/engine play them by id after
  // the Act 29 overlord kill / the Act 30 Final Trial.
  | 'ending'
  | 'epilogue';

export interface ActScript {
  /** e.g. 'act01_intro' / 'act01_boss_intro' / 'hub_after_act03' */
  id: string;
  act: number;
  trigger: ActTrigger;
  presentation: ActPresentation;
  once?: boolean;
  skippable?: boolean;
  /** At least one kind:'cg' beat is REQUIRED for act intro/outro scripts. */
  beats: CutsceneBeat[];
  /**
   * V3-A: ending scripts carry their docs §9 endingId; when the director
   * finishes such a script it records it into `meta.seenEndings`.
   */
  endingId?: 'hero' | 'tragic' | 'redemption' | 'abyss';
  /** Optional post-cutscene choice (written into storyFlags by work1 wiring). */
  choice?: {
    prompt: LocalizedText;
    choices: {
      id: string;
      text: LocalizedText;
      requiresFlag?: string;
      set?: Record<string, boolean | number | string>;
      outcome?: LocalizedText;
    }[];
  };
  next?: string;
}

export type ActEventEffect =
  | 'heal-small'
  | 'energy-small'
  | 'gold-small'
  | 'buff-damage'
  | 'buff-shield'
  | 'ambush'
  | 'clue'
  | 'none';

export interface ActEventChoice {
  id: string;
  text: LocalizedText;
  outcome: LocalizedText;
  effect: ActEventEffect;
  /** Optional flag/clue hints for work1 wiring (e.g. { clue_act01_otto: true }). */
  set?: Record<string, boolean | number | string>;
  /**
   * 隐藏选项门禁（跨幕回响链用）。
   *
   * 语义与 `ActScript.choice.choices[].requiresFlag` **完全一致**：不满足时
   * 该选项**不渲染**（不是灰掉，是不出现）。
   *
   * 旗标解析顺序（引擎侧沿用 `cutscene/director.ts` 的 `choiceRequiresMet`）：
   *   1. `ariaSaved` / `throneOffer`  → campaign meta v4 字段
   *   2. `hasBeacon` / `hasDarianBlessing` / `crimsonPact` → `StoryFlags` 布尔
   *   3. `fragment_F*` → `StoryFlags.fragments[]`
   *   4. `clue_*` → `StoryFlags.clues[]`
   *   5. 其它（例：`key_darian_signet`）→ `fragments[]` 或 `clues[]` 兜底命中
   *
   * 写作约定（jackey · 卷一批 5）：
   *   - 剧情线索旗标一律用 `clue_` 前缀（例如 `clue_chain_murder_warrant`），
   *     这样引擎可以直接复用 `applyCutsceneChoiceSet` 的 `clue_*` 分支落盘。
   *   - 关键证物旗标用 `key_*` 前缀（例如 `key_darian_signet`），由**背包层**
   *     在获得证物时写入 `StoryFlags.clues[]`（通用旗标袋），同样能被兜底命中。
   */
  requiresFlag?: string;
}

export interface ActEvent {
  /** e.g. 'act01_ev01' */
  id: string;
  act: number;
  title: LocalizedText;
  lines: LocalizedText[];
  choices: ActEventChoice[];
}

export interface ActBundle {
  act: number;
  volume: ActVolume;
  title: LocalizedText;
  /** Boss display metadata (matches M3_CONTENT_DESIGN.md §3.2). */
  boss?: {
    id: string;
    name: LocalizedText;
    kind: 'mid' | 'large' | 'hidden';
  };
  /** Act-entry cutscene (`actNN_intro`), must contain ≥1 cg beat. */
  intro: ActScript;
  /** 2–3 in-act event rooms (`actNN_ev01..`). */
  events: ActEvent[];
  bossIntro?: ActScript;
  bossOutro?: ActScript;
  /** Act-end cutscene (`actNN_outro`), must contain ≥1 cg beat. */
  outro: ActScript;
  /** Large hub interlude after key acts (03 / 09 / 13 / 19 / 24 / 29). */
  hubAfter?: ActScript;
  /** Hidden boss entrance script (acts 14 / 24 / 27). */
  hiddenIntro?: ActScript;
}
