/**
 * IRONCRYPT — CutsceneDirector type surface (E2).
 * SINGLE SOURCE OF TRUTH is `../story/acts/types.ts` (ActScript/CutsceneBeat
 * — the format all 30 acts' 127 reviewed scripts use). This module only
 * re-exports the director/UI surface; no parallel definitions here.
 */

export type {
  ActScript as ActCutsceneScript,
  ActPresentation as Presentation,
  ActTrigger,
  ActTrigger as ActCutsceneTrigger,
  ActVolume,
  CutsceneBeat,
  AmbientFx,
  KenBurnsDir,
  ActLineSide,
  ActEventEffect,
} from '../story/acts/types';
