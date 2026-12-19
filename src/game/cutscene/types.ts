/**
 * IRONCRYPT — CutsceneDirector data contract (E2, bigger 定稿).
 * jackey's CutsceneOverlay renders against these types; director.ts drives them.
 */
import type { LocalizedText, StoryChoice } from '../story/types';

export type Presentation = 'cinematic' | 'boss_entrance' | 'letterbox_banner';
export type AmbientFx = 'snow' | 'embers' | 'ash' | 'mist' | 'rift';
export type Transition = 'cut' | 'crossfade' | 'fade_black';

export interface CutsceneShot {
  bg: string; // cg key → public/assets/story/<key>.png; per-volume fallback in director
  durationMs: number;
  camera?: { fromScale: number; toScale: number; fromX?: number; toX?: number; fromY?: number; toY?: number }; // Ken Burns, scale 1.0→1.08 max
  transition?: Transition;
  ambientFx?: AmbientFx;
  fx?: 'shake' | 'flash';
  sfx?: string;
  bgm?: string;
  lines?: Array<{ speaker?: string; speakerName?: LocalizedText; portrait?: string; side?: 'left' | 'right' | 'center' | 'narrator'; text: LocalizedText }>;
  choice?: StoryChoice[];
  fade?: { to: 'black' | 'clear'; ms?: number };
}

export interface ActCutsceneScript {
  id: string; // 'actNN_intro' | 'actNN_outro' | 'boss_actNN_intro' | …
  act: number;
  presentation: Presentation;
  shots: CutsceneShot[];
  /** Unit-test gate: intro/outro scripts must contain ≥1 kind:'cg' shot. */
}

export interface CampaignStateView {
  currentAct: number;
  maxUnlockedAct: number;
  clearedActs: number[];
  heritageRelics: string[];
}
