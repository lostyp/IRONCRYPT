/**
 * IRONCRYPT — CutsceneDirector (E2-a): pure-logic beat state machine.
 *
 * Drives `ActCutsceneScript` (= ActScript, `../story/acts/types.ts` — the
 * format all 30 acts' reviewed scripts already use) directly: beats
 * (cg / line / fade) advance in order, top-level `choice` opens after the
 * last beat, `requiresFlag` gates individual choices, `once` scripts dedupe
 * via meta.seenScripts, viewed beats accumulate into `history`.
 *
 * Pause/mutex coordination (same seam as StoryManager / BuildManager):
 *  - pause is taken through `requirePause` (App binds it to the engine's
 *    named stack with reason 'cutscene', alongside 'story' / 'perk');
 *  - `gate` (e.g. "a BuildManager perk 3-choice is open") blocks start() —
 *    the request is queued and fires on `notifyGateReleased()` so cutscene
 *    and perk offers never render on top of each other.
 *
 * No DOM/canvas here — jackey's `CutsceneOverlay.tsx` subscribes via
 * `subscribe()` and calls advance/tick/choose/skip. Unit-tested in
 * tests/cutscene.director.test.ts.
 */

import type { TypedEventBus, GameEventMap } from '../events/gameBus';
import type { MetaProgress } from '../types';
import type { LanguageCode, LocalizedText } from '../story/types';
import { storyFlagMet } from '../story/flagQuery';
import { addKeyItem } from '../inventory/equipmentManager';
import { KEY_ITEM_BY_ID } from '../inventory/vol1Items';
import type { ActCutsceneScript, CutsceneBeat, ActTrigger } from './types';
import { ACT_SCRIPTS, ACT_BUNDLES_BY_ACT } from '../story/acts';

/** Fallback hold for cg beats without an explicit holdMs (docs v2.2). */
const DEFAULT_CG_HOLD_MS = 2600;
/** Fallback fade duration for fade beats without an explicit ms. */
const DEFAULT_FADE_MS = 400;

export type CutscenePhase = 'idle' | 'beats' | 'choice';

export interface CutsceneHistoryEntry {
  kind: CutsceneBeat['kind'];
  /** cg key or fade target, for the log UI. */
  asset?: string;
  speakerId?: string;
  speakerName?: LocalizedText;
  text?: LocalizedText;
}

export interface CutsceneState {
  activeScript: ActCutsceneScript | null;
  beatIndex: number;
  phase: CutscenePhase;
  history: CutsceneHistoryEntry[];
  selectedChoice: number;
  /** ms left on the current cg/fade auto-advance; null = wait for input. */
  holdRemainingMs: number | null;
  /**
   * V1-A P2: `requiresFlag`-filtered choices for the open prompt, carried in
   * state so CutsceneOverlay renders exactly these (by id). Empty while no
   * choice phase is open.
   */
  visibleChoices: ActCutsceneChoice[];
}

/** Re-exported choice shape (ActScript['choice']['choices'][number]). */
export type ActCutsceneChoice = NonNullable<ActCutsceneScript['choice']>['choices'][number];

export interface CutsceneDirectorOptions {
  getMeta(): MetaProgress;
  commitMeta(meta: MetaProgress): void;
  /** Engine pause hook — App binds push/pop of the 'cutscene' pause reason. */
  requirePause(pause: boolean): void;
  bus?: TypedEventBus<GameEventMap>;
  /**
   * Mutex gate: return true while a perk 3-choice (or any exclusive overlay)
   * is open. Requests made while open are queued, not dropped.
   */
  gate?: () => boolean;
}

/* ------------------------------ flag application ------------------------- */

/** Campaign meta keys a choice `set` may target directly. */
type CampaignFlagKey = 'ariaSaved' | 'throneOffer';

const CAMPAIGN_FLAG_KEYS: ReadonlySet<string> = new Set(['ariaSaved', 'throneOffer']);
const STORY_BOOL_KEYS = ['hasBeacon', 'hasDarianBlessing', 'crimsonPact'] as const;

/**
 * Apply one choice's `set` map to meta. Known-key contract (same as
 * storyManager): fragment_F* → storyFlags.fragments, clue_* → storyFlags.clues,
 * hasBeacon/hasDarianBlessing/crimsonPact → storyFlags booleans,
 * ariaSaved/throneOffer → campaign meta v4 fields. Unknown keys are ignored.
 */
export function applyCutsceneChoiceSet(meta: MetaProgress, set: Record<string, boolean | number | string>): MetaProgress {
  const next: MetaProgress = structuredClone(meta);
  let flagsChanged = false;

  for (const [key, rawValue] of Object.entries(set)) {
    const truthy = rawValue === true || rawValue === 1 || rawValue === 'true';

    if (key.startsWith('fragment_F')) {
      const fid = key.slice('fragment_'.length);
      if (truthy && !next.storyFlags.fragments.includes(fid)) {
        next.storyFlags.fragments = [...next.storyFlags.fragments, fid].sort();
        flagsChanged = true;
      }
      continue;
    }
    if (key.startsWith('clue_')) {
      if (truthy && !next.storyFlags.clues.includes(key)) {
        next.storyFlags.clues = [...next.storyFlags.clues, key].sort();
        flagsChanged = true;
      }
      continue;
    }
    if (key.startsWith('key_')) {
      // V1-B: `key_<itemId>` grants the key item INTO THE BAG and mirrors its
      // storyFlagKey into clues[] (the generic flag bag) — same write path as
      // loot-table key-item grants, so event `set` maps can hand out证物 too.
      if (!truthy) continue;
      const itemId = KEY_ITEM_BY_ID[key] ? key : key.slice('key_'.length);
      const def = KEY_ITEM_BY_ID[itemId];
      if (!def) continue; // unknown id → ignored (data contract)
      const bag = next.inventory ?? { equipped: {}, bagEquipment: [], consumables: {}, keyItems: [] };
      const added = addKeyItem(bag, itemId);
      if (added.keyItems.includes(itemId) && !bag.keyItems.includes(itemId)) {
        next.inventory = added;
        if (!next.storyFlags.clues.includes(def.storyFlagKey)) {
          next.storyFlags.clues = [...next.storyFlags.clues, def.storyFlagKey].sort();
        }
        flagsChanged = true;
      }
      continue;
    }
    if ((STORY_BOOL_KEYS as readonly string[]).includes(key)) {
      const boolKey = key as (typeof STORY_BOOL_KEYS)[number];
      if (next.storyFlags[boolKey] !== truthy) {
        next.storyFlags[boolKey] = truthy;
        flagsChanged = true;
      }
      continue;
    }
    if (CAMPAIGN_FLAG_KEYS.has(key)) {
      if (key === 'ariaSaved') {
        next.ariaSaved = truthy;
      } else if (
        rawValue === 'accepted' ||
        rawValue === 'refused' ||
        rawValue === 'stalled' ||
        rawValue === 'none'
      ) {
        next.throneOffer = rawValue;
      }
    }
    // Unknown keys are intentionally ignored (data contract, types.ts §choice).
  }

  // Keep storyFlags identity stable when nothing changed (avoids meta churn).
  if (!flagsChanged) next.storyFlags = meta.storyFlags;
  return next;
}

/**
 * Evaluate a choice's `requiresFlag` against meta. Lookup order:
 * campaign meta key (ariaSaved) → storyFlags boolean → storyFlags.fragments
 * ('fragment_F6' form or bare 'F6') → storyFlags.clues ('clue_*' form) →
 * bag key items ('key_*' form, V1-B).
 *
 * V1-B: the full resolution lives in `story/flagQuery.ts` (shared with the
 * engine's event-room filtering and the loot table's `requiresFlag` gates);
 * this wrapper keeps the historical export signature.
 */
export function choiceRequiresMet(meta: MetaProgress, requiresFlag: string): boolean {
  return storyFlagMet(meta, requiresFlag);
}

/* ------------------------------ the director ----------------------------- */

export class CutsceneDirector {
  private state: CutsceneState = {
    activeScript: null,
    beatIndex: 0,
    phase: 'idle',
    history: [],
    selectedChoice: 0,
    holdRemainingMs: null,
    visibleChoices: [],
  };

  private listeners = new Set<(s: CutsceneState) => void>();
  /** Script ids requested while the gate was closed / a script was active. */
  private pendingQueue: Array<ActCutsceneScript> = [];
  /** `next`-chain follow-ups (mirrors StoryManager). */
  private followUps: string[] = [];

  constructor(private opts: CutsceneDirectorOptions) {}

  /* ----------------------------- subscription ---------------------------- */

  subscribe(listener: (s: CutsceneState) => void): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  getState(): CutsceneState {
    return this.state;
  }

  private setState(patch: Partial<CutsceneState>): void {
    this.state = { ...this.state, ...patch };
    for (const l of this.listeners) l(this.state);
  }

  /* ------------------------------ triggers ------------------------------- */

  /** Resolve an act script by id from the 30-act registry. */
  scriptById(id: string): ActCutsceneScript | undefined {
    return ACT_SCRIPTS.find((s) => s.id === id) as ActCutsceneScript | undefined;
  }

  /**
   * Resolve the due script for an act trigger (act_intro / act_outro /
   * boss_intro / boss_outro / hub_interlude / hidden_intro), honoring `once`
   * via meta.seenScripts. Null = nothing should play.
   */
  scriptForAct(act: number, trigger: ActTrigger): ActCutsceneScript | null {
    const bundle = ACT_BUNDLES_BY_ACT[act];
    if (!bundle) return null;
    const byTrigger: Record<ActTrigger, ActCutsceneScript | undefined> = {
      act_intro: bundle.intro,
      act_outro: bundle.outro,
      boss_intro: bundle.bossIntro,
      boss_outro: bundle.bossOutro,
      hub_interlude: bundle.hubAfter,
      hidden_intro: bundle.hiddenIntro,
      // V3-A: endings/epilogues never resolve through act bundles — the
      // App/engine fire them by id (scriptById/playById) at the finale.
      ending: undefined,
      epilogue: undefined,
    };
    const script = byTrigger[trigger];
    if (!script) return null;
    if (script.once !== false && this.opts.getMeta().seenScripts.includes(script.id)) return null;
    return script as ActCutsceneScript;
  }

  /** Play a script by id (seen-gating only applies via scriptForAct). */
  playById(id: string): boolean {
    const script = this.scriptById(id);
    return script ? this.play(script) : false;
  }

  /**
   * Start a script. False when busy or the mutex gate is closed — in the
   * gate case the request is queued and fires on `notifyGateReleased()`.
   */
  play(script: ActCutsceneScript): boolean {
    if (this.state.activeScript) return false;
    if (this.opts.gate?.()) {
      if (!this.pendingQueue.some((s) => s.id === script.id)) this.pendingQueue.push(script);
      return false;
    }
    return this.start(script);
  }

  /** The mutex gate opened — start the first queued script, if any. */
  notifyGateReleased(): void {
    if (this.state.activeScript || this.pendingQueue.length === 0) return;
    const next = this.pendingQueue.shift()!;
    this.start(next);
  }

  /* ------------------------------- runtime ------------------------------- */

  private start(script: ActCutsceneScript): boolean {
    this.followUps.push(...(script.next ? [script.next] : []));
    this.setState({
      activeScript: script,
      beatIndex: 0,
      phase: 'beats',
      history: [],
      selectedChoice: 0,
      holdRemainingMs: this.holdFor(script.beats[0]),
      visibleChoices: [],
    });
    this.opts.requirePause(true);
    this.opts.bus?.emit('cutscene:started', { scriptId: script.id });
    return true;
  }

  /** Auto-advance hold for a beat (cg → holdMs, fade → ms; lines wait for input). */
  private holdFor(beat: CutsceneBeat | undefined): number | null {
    if (!beat) return null;
    if (beat.kind === 'cg') return beat.holdMs ?? DEFAULT_CG_HOLD_MS;
    if (beat.kind === 'fade') return beat.ms ?? DEFAULT_FADE_MS;
    return null;
  }

  /** Advance to the next beat; at the end open choices or finish. */
  advance(): void {
    const script = this.state.activeScript;
    if (!script || this.state.phase === 'choice') return;

    const current = script.beats[this.state.beatIndex];
    const history = current
      ? [
          ...this.state.history,
          {
            kind: current.kind,
            ...(current.kind === 'cg' ? { asset: current.cg } : {}),
            ...(current.kind === 'fade' ? { asset: current.to } : {}),
            ...(current.kind === 'line'
              ? { speakerId: current.speakerId, speakerName: current.speakerName, text: current.text }
              : {}),
          },
        ]
      : this.state.history;

    const nextIndex = this.state.beatIndex + 1;
    if (nextIndex < script.beats.length) {
      this.setState({ beatIndex: nextIndex, history, holdRemainingMs: this.holdFor(script.beats[nextIndex]) });
      return;
    }
    if (script.choice && script.choice.choices.length > 0) {
      this.setState({
        phase: 'choice',
        history,
        holdRemainingMs: null,
        selectedChoice: this.firstEnabledChoice(script),
        visibleChoices: this.visibleChoices(),
      });
      return;
    }
    this.finish(script);
  }

  /** UI per-frame tick: drives cg/fade auto-advance (lines never auto-advance). */
  tick(dtMs: number): void {
    if (this.state.phase !== 'beats' || this.state.holdRemainingMs === null) return;
    const rem = this.state.holdRemainingMs - dtMs;
    if (rem > 0) {
      this.setState({ holdRemainingMs: rem });
      return;
    }
    this.advance();
  }

  /** Choices visible for the open prompt (requiresFlag-filtered). */
  visibleChoices(): Array<ActCutsceneScript['choice'] extends undefined ? never : NonNullable<ActCutsceneScript['choice']>['choices'][number]> {
    const script = this.state.activeScript;
    if (!script?.choice) return [];
    const meta = this.opts.getMeta();
    return script.choice.choices.filter((c) => !c.requiresFlag || choiceRequiresMet(meta, c.requiresFlag));
  }

  /** Choose an option (keyboard index or click id). Applies flags, finishes. */
  choose(choiceIdOrIndex: string | number): void {
    const script = this.state.activeScript;
    if (!script || this.state.phase !== 'choice' || !script.choice) return;
    const visible = this.visibleChoices();
    const choice =
      typeof choiceIdOrIndex === 'number'
        ? visible[choiceIdOrIndex]
        : visible.find((c) => c.id === choiceIdOrIndex);
    if (!choice) return;
    if (choice.set) {
      const meta = this.opts.getMeta();
      const before = meta;
      const next = applyCutsceneChoiceSet(meta, choice.set);
      for (const key of STORY_BOOL_KEYS) {
        if (next.storyFlags[key] !== before.storyFlags[key]) {
          this.opts.bus?.emit('flag:set', { key, value: next.storyFlags[key] });
        }
      }
      for (const key of CAMPAIGN_FLAG_KEYS) {
        const rec = next as unknown as Record<string, unknown>;
        const beforeRec = before as unknown as Record<string, unknown>;
        if (rec[key] !== beforeRec[key]) this.opts.bus?.emit('flag:set', { key, value: rec[key] as boolean | string });
      }
      this.opts.commitMeta(next);
    }
    this.finish(script);
  }

  /** Move the highlighted choice (keyboard ↑/↓ / stick). */
  moveChoice(delta: number): void {
    const script = this.state.activeScript;
    if (!script || this.state.phase !== 'choice') return;
    const count = this.visibleChoices().length;
    if (count === 0) return;
    let idx = (this.state.selectedChoice + delta) % count;
    if (idx < 0) idx += count;
    this.setState({ selectedChoice: idx });
  }

  /** Skip: jump straight to the end. Choices still resolve (no silent defaults). */
  skip(): void {
    const script = this.state.activeScript;
    if (!script) return;
    if (script.skippable === false) return;
    if (this.state.phase === 'choice') return;
    this.finish(script, true);
  }

  /** Localized text for the current display language (CutsceneOverlay helper). */
  pickText(text: LocalizedText, lang: LanguageCode): string {
    return text[lang] ?? text.en;
  }

  /* ------------------------------ internals ------------------------------ */

  private firstEnabledChoice(script: NonNullable<ActCutsceneScript>): number {
    const meta = this.opts.getMeta();
    const idx = script.choice?.choices.findIndex((c) => !c.requiresFlag || choiceRequiresMet(meta, c.requiresFlag));
    return idx === undefined || idx < 0 ? 0 : idx;
  }

  private finish(script: ActCutsceneScript, skipped: boolean = false): void {
    const meta = this.opts.getMeta();
    const seenScripts = meta.seenScripts.includes(script.id)
      ? meta.seenScripts
      : [...meta.seenScripts, script.id];
    // V3-A: ending scripts record their endingId (abyss/hero/tragic/redemption)
    // into meta.seenEndings — the achievement + replay layer reads this.
    const endingId = script.endingId;
    const seenEndings =
      endingId && !meta.seenEndings.includes(endingId)
        ? [...meta.seenEndings, endingId]
        : meta.seenEndings;
    this.opts.commitMeta({ ...meta, seenScripts, seenEndings });
    this.opts.requirePause(false);
    this.opts.bus?.emit('cutscene:ended', { scriptId: script.id, skipped });

    const followUp = this.followUps.shift();
    this.setState({
      activeScript: null,
      beatIndex: 0,
      phase: 'idle',
      history: [],
      selectedChoice: 0,
      holdRemainingMs: null,
      visibleChoices: [],
    });

    if (followUp) {
      const nextScript = this.scriptById(followUp);
      if (nextScript) {
        this.start(nextScript);
        return;
      }
    }
    this.notifyGateReleased();
  }
}
