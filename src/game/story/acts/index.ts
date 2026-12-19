/**
 * IRONCRYPT — 30-act campaign scripts registry (authoring batches).
 *
 * Batch 1 (P0): Act 01–05 (卷一 · 石墓卷 前半) — zh + en.
 * Batch 2 (P0): Act 06–10 (卷一 · 石墓卷 后半) — zh + en.
 * Batch 3 (P0): Act 11–15 (卷二 · 霜窟卷 前半) — zh + en.
 * Batch 4 (P0): Act 16–20 (卷二 · 霜窟卷 后半) — zh + en.
 * Batch 5 (P0): Act 21–25 (卷三 · 黑曜堡卷 前半) — zh + en.
 * Batch 6 (P0): Act 26–30 (卷三 · 黑曜堡卷 后半) + endings (4) + epilogues (2) — zh + en.
 *               (Act 30 has no act boss; its Final Trial = Boss Rush tier entrance.)
 *
 * Wiring (work1 E2/E3): each bundle's `intro/outro` carry `presentation`
 * and `beats` per docs/STORY_AND_PROGRESSION.md §7.2 v2.1; the CutsceneDirector
 * consumes `beats` directly and requires ≥1 `kind:'cg'` in intro/outro.
 */

import type { ActBundle, ActEvent, ActScript } from './types';
import { ACT01 } from './act01';
import { ACT02 } from './act02';
import { ACT03 } from './act03';
import { ACT04 } from './act04';
import { ACT05 } from './act05';
import { ACT06 } from './act06';
import { ACT07 } from './act07';
import { ACT08 } from './act08';
import { ACT09 } from './act09';
import { ACT10 } from './act10';
import { ACT11 } from './act11';
import { ACT12 } from './act12';
import { ACT13 } from './act13';
import { ACT14 } from './act14';
import { ACT15 } from './act15';
import { ACT16 } from './act16';
import { ACT17 } from './act17';
import { ACT18 } from './act18';
import { ACT19 } from './act19';
import { ACT20 } from './act20';
import { ACT21 } from './act21';
import { ACT22 } from './act22';
import { ACT23 } from './act23';
import { ACT24 } from './act24';
import { ACT25 } from './act25';
import { ACT26 } from './act26';
import { ACT27 } from './act27';
import { ACT28 } from './act28';
import { ACT29 } from './act29';
import { ACT30 } from './act30';
import { ENDING_SCRIPTS, EPILOGUE_SCRIPTS, validateEndingScripts } from './endings';

export const ACT_BUNDLES: ActBundle[] = [
  ACT01, ACT02, ACT03, ACT04, ACT05,
  ACT06, ACT07, ACT08, ACT09, ACT10,
  ACT11, ACT12, ACT13, ACT14, ACT15,
  ACT16, ACT17, ACT18, ACT19, ACT20,
  ACT21, ACT22, ACT23, ACT24, ACT25,
  ACT26, ACT27, ACT28, ACT29, ACT30,
];

export { ENDING_SCRIPTS, EPILOGUE_SCRIPTS, validateEndingScripts };
export type { EndingScript, EpilogueScript } from './endings';

export const ACT_BUNDLES_BY_ACT: Record<number, ActBundle> = Object.fromEntries(
  ACT_BUNDLES.map((b) => [b.act, b]),
);

function collectScripts(b: ActBundle): ActScript[] {
  return [b.intro, b.bossIntro, b.bossOutro, b.outro, b.hubAfter, b.hiddenIntro].filter(
    (s): s is ActScript => Boolean(s),
  );
}

/**
 * All resolvable scripts (V3-A): the 30-act bundle scripts PLUS the 4 ending
 * scripts and 2 Act 30 epilogues (ids `ending_*` / `epilogue_act30_*`), so
 * `CutsceneDirector.scriptById` / `playById` resolve the finale chain too.
 * Endings/epilogues are Act 30 finale scripts — they carry `act: 30`.
 */
export const ACT_SCRIPTS: ActScript[] = [
  ...ACT_BUNDLES.flatMap(collectScripts),
  ...ENDING_SCRIPTS.map((s) => ({ ...s, act: 30 })),
  ...EPILOGUE_SCRIPTS.map((s) => ({ ...s, act: 30 })),
];

export const ACT_EVENTS: ActEvent[] = ACT_BUNDLES.flatMap((b) => b.events);

/** Data-integrity checks used by tests / authoring CI (not runtime). */
export function validateActBundles(bundles: ActBundle[] = ACT_BUNDLES): string[] {
  const errors: string[] = [];
  const scriptIds = new Set<string>();
  const eventIds = new Set<string>();
  for (const b of bundles) {
    if (b.act < 1 || b.act > 30) errors.push(`act ${b.act}: act out of range 1..30`);
    if (b.events.length < 2 || b.events.length > 3) {
      errors.push(`act ${b.act}: expected 2–3 events, got ${b.events.length}`);
    }
    const hasCg = (s: ActScript) => s.beats.some((beat) => beat.kind === 'cg');
    if (!hasCg(b.intro)) errors.push(`${b.intro.id}: intro must contain ≥1 cg beat`);
    if (!hasCg(b.outro)) errors.push(`${b.outro.id}: outro must contain ≥1 cg beat`);
    for (const s of collectScripts(b)) {
      if (scriptIds.has(s.id)) errors.push(`duplicate script id ${s.id}`);
      scriptIds.add(s.id);
      for (const beat of s.beats) {
        if (beat.kind === 'line' && (!beat.text.zh || !beat.text.en)) {
          errors.push(`${s.id}: line beat missing zh/en text`);
        }
        if (beat.kind === 'cg' && !beat.cg) errors.push(`${s.id}: empty cg key`);
      }
    }
    for (const e of b.events) {
      if (eventIds.has(e.id)) errors.push(`duplicate event id ${e.id}`);
      eventIds.add(e.id);
      if (e.choices.length < 2) errors.push(`${e.id}: needs ≥2 choices`);
      for (const c of e.choices) {
        if (!c.text.zh || !c.text.en || !c.outcome.zh || !c.outcome.en) {
          errors.push(`${e.id}/${c.id}: missing zh/en text or outcome`);
        }
      }
    }
  }
  return errors;
}

export type { ActBundle, ActEvent, ActScript, CutsceneBeat } from './types';
