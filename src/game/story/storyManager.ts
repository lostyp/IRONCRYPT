/**
 * IRONCRYPT — StoryManager (M1): pure story runtime, NO DOM dependency.
 *
 * Sits alongside GameEngine (not inside it). The engine emits gameplay events
 * on the shared gameBus and owns the pause stack; StoryManager subscribes,
 * decides when a script should play, and asks React to show StoryOverlay via
 * its subscribe() listener. The engine is asked to pause/resume through the
 * injected pause callbacks so this class stays decoupled and testable.
 *
 * Lifecycle of one script:
 *   maybeTrigger(trigger, ctx) → start(id) → advance()* → [choose(id)] → finish()
 * On finish: seenScripts/seenEndings/storyFlags are written into MetaProgress
 * and committed immediately (story progress survives death & restarts).
 */

import type { LanguageCode, LocalizedText, StoryChoice, StoryFlags, StoryScript, StoryTrigger } from './types';
import { DEFAULT_STORY_FLAGS, type EndingId } from './types';
import { applyChoiceSet, getScript, resolveEnding, bossDefeated } from './storyData';
import type { TypedEventBus, GameEventMap } from '../events/gameBus';

export interface StoryManagerOptions {
  /** Read the current persistent meta (fresh reference each call). */
  getMeta(): MetaProgressLike;
  /** Commit mutated meta (App: setMeta(next) + saveMetaProgress). */
  commitMeta(next: MetaProgressLike): void;
  /** Pause stack hooks (engine.pushPause / engine.popPause). */
  requirePause(pause: boolean): void;
  bus?: TypedEventBus<GameEventMap>;
  /** Current display language (used to snapshot history text). */
  lang?: LanguageCode;
}

/** Structural subset of MetaProgress the story system touches. */
export interface MetaProgressLike {
  storyFlags: StoryFlags;
  seenScripts: string[];
  seenEndings: EndingId[];
  codexUnlocked: string[];
  bossesDefeated: string[];
}

export interface StoryHistoryEntry {
  speakerName?: LocalizedText;
  speaker?: string;
  text: LocalizedText;
}

export interface StoryRuntimeState {
  activeScript: StoryScript | null;
  lineIndex: number;
  /** 'lines' → walking dialogue; 'choice' → awaiting player selection. */
  phase: 'idle' | 'lines' | 'choice';
  history: StoryHistoryEntry[];
  selectedChoice: number;
}

interface TriggerContext {
  floorId?: string;
  act?: number;
  bossKey?: string;
  propId?: string;
  roomId?: number;
  roomType?: string;
  victory?: boolean;
}

/** floorId prefix → trigger script id (docs §3.1). */
const ACT_INTRO_BY_FLOOR: Record<string, string> = {
  '1-1': 'act1-intro',
  '2-1': 'act2-intro',
  '3-1': 'act3-intro',
};

const BOSS_INTRO_BY_KEY: Record<string, string> = {
  boss_warden: 'boss-warden-intro',
  boss_archlich: 'boss-archlich-intro',
  boss_overlord: 'boss-overlord-intro',
};

const BOSS_OUTRO_BY_KEY: Record<string, string> = {
  boss_warden: 'boss-warden-outro',
  boss_archlich: 'boss-archlich-outro',
  boss_overlord: 'boss-overlord-outro',
};

const HUB_INTERLUDE_BY_BOSS: Record<string, string> = {
  boss_warden: 'hub-interlude-1',
  boss_archlich: 'hub-interlude-2',
  boss_overlord: 'hub-interlude-3',
};

export class StoryManager {
  private state: StoryRuntimeState = {
    activeScript: null,
    lineIndex: 0,
    phase: 'idle',
    history: [],
    selectedChoice: 0,
  };

  private listeners = new Set<(s: StoryRuntimeState) => void>();
  private queue: string[] = []; // follow-up script ids (script.next chains)
  /** Triggers blocked by the active script, retried in order when it finishes. */
  private pendingQueue: Array<{ id: string; fire(): void }> = [];

  constructor(private opts: StoryManagerOptions) {}

  /* ----------------------------- subscription ----------------------------- */

  subscribe(listener: (s: StoryRuntimeState) => void): () => void {
    this.listeners.add(listener);
    listener(this.state); // emit current state on subscribe
    return () => this.listeners.delete(listener);
  }

  getState(): StoryRuntimeState {
    return this.state;
  }

  private setState(patch: Partial<StoryRuntimeState>): void {
    this.state = { ...this.state, ...patch };
    for (const l of this.listeners) l(this.state);
  }

  /* ------------------------------ triggers -------------------------------- */

  /**
   * Evaluate a trigger point and start the matching script if one is due.
   * Returns the started script id, or null when nothing should play.
   */
  maybeTrigger(trigger: StoryTrigger, ctx: TriggerContext = {}): string | null {
    if (this.state.activeScript) {
      // Blocked: queue every resolvable candidate (not just the first) so
      // multi-trigger bursts (3-3 boss outro + run:ended → ending) keep order.
      const id = this.pickScriptId(trigger, ctx, this.opts.getMeta());
      if (id && !this.pendingQueue.some((p) => p.id === id)) {
        this.pendingQueue.push({ id, fire: () => { this.start(id); } });
      }
      return null;
    }

    const meta = this.opts.getMeta();
    const id = this.pickScriptId(trigger, ctx, meta);
    if (!id) return null;
    return this.start(id) ? id : null;
  }

  /** Resolve the candidate script id for a trigger, or null. */
  private pickScriptId(trigger: StoryTrigger, ctx: TriggerContext, meta: MetaProgressLike): string | null {
    const seen = (id: string) => meta.seenScripts.includes(id);

    switch (trigger) {
      case 'prologue':
        return seen('prologue') ? null : 'prologue';

      case 'act-intro': {
        const floor = ctx.floorId || '';
        const id = ACT_INTRO_BY_FLOOR[floor];
        return id && !seen(id) ? id : null;
      }

      case 'boss-intro': {
        const key = ctx.bossKey || '';
        const id = BOSS_INTRO_BY_KEY[key];
        return id && !seen(id) ? id : null;
      }

      case 'boss-outro': {
        const key = ctx.bossKey || '';
        const id = BOSS_OUTRO_BY_KEY[key];
        return id && !seen(id) ? id : null;
      }

      case 'beacon-choice':
        // One-time fork; neither flag set yet and not already seen.
        return !meta.storyFlags.hasBeacon && !meta.storyFlags.hasDarianBlessing && !seen('beacon-choice')
          ? 'beacon-choice'
          : null;

      case 'ending': {
        // Only after the final boss is defeated (callers pass victory ctx).
        if (!ctx.victory) return null;
        if (!bossDefeated(meta, 'boss_overlord')) return null;
        const abyssEcho = bossDefeated(meta, 'boss_abyss_echo');
        const ending = resolveEnding({ ...meta.storyFlags, abyssEchoDefeated: abyssEcho });
        const id = `ending-${ending}`;
        // Endings are re-watchable: no seen() gate, but they are recorded.
        return id;
      }

      case 'hub-interlude': {
        // After each main boss returns to the hub: pick the first unseen one,
        // gated on its boss having been defeated.
        for (const [boss, id] of Object.entries(HUB_INTERLUDE_BY_BOSS)) {
          if (bossDefeated(meta, boss as Parameters<typeof bossDefeated>[1]) && !seen(id)) return id;
        }
        return null;
      }

      case 'event':
      case 'hero-quest':
        // M2: wired against events.ts / heroQuests.ts registries.
        return null;

      default:
        return null;
    }
  }

  /* ------------------------------ runtime --------------------------------- */

  /** Start a script by id. Returns false when unknown/already active. */
  start(id: string): boolean {
    const script = getScript(id);
    if (!script || this.state.activeScript) return false;

    this.queue.push(...(script.next ? [script.next] : []));
    this.setState({
      activeScript: script,
      lineIndex: 0,
      phase: 'lines',
      history: [],
      selectedChoice: 0,
    });
    this.opts.requirePause(true);
    this.opts.bus?.emit('story:started', { scriptId: id });
    return true;
  }

  /** Advance to the next line; at the end either open choices or finish. */
  advance(): void {
    const script = this.state.activeScript;
    if (!script || this.state.phase === 'choice') return;

    const current = script.lines[this.state.lineIndex];
    const history = current
      ? [...this.state.history, { speaker: current.speaker, speakerName: current.speakerName, text: current.text }]
      : this.state.history;

    const nextIndex = this.state.lineIndex + 1;
    if (nextIndex < script.lines.length) {
      this.setState({ lineIndex: nextIndex, history });
      return;
    }
    if (script.choice && script.choice.length > 0) {
      this.setState({ phase: 'choice', history, selectedChoice: this.firstEnabledChoice(script) });
      return;
    }
    this.finish(script);
  }

  /** Choose an option (keyboard/gamepad index or click). Applies flags, finishes. */
  choose(choiceIdOrIndex: string | number): void {
    const script = this.state.activeScript;
    if (!script || this.state.phase !== 'choice' || !script.choice) return;
    const choice =
      typeof choiceIdOrIndex === 'number'
        ? script.choice[choiceIdOrIndex]
        : script.choice.find((c) => c.id === choiceIdOrIndex);
    if (!choice) return;
    this.applyChoice(choice);
    this.finish(script);
  }

  /** Move the highlighted choice (keyboard ↑/↓ / stick). */
  moveChoice(delta: number): void {
    const script = this.state.activeScript;
    if (!script || this.state.phase !== 'choice' || !script.choice) return;
    const count = script.choice.length;
    let idx = (this.state.selectedChoice + delta) % count;
    if (idx < 0) idx += count;
    this.setState({ selectedChoice: idx });
  }

  /** Skip: jump straight to the end. Choices still resolve (default = first enabled). */
  skip(): void {
    const script = this.state.activeScript;
    if (!script) return;
    if (script.skippable === false) return; // e.g. beacon-choice
    if (this.state.phase === 'choice') return; // must choose — no silent defaults
    this.finish(script);
  }

  /* ------------------------------ internals ------------------------------- */

  private firstEnabledChoice(script: StoryScript): number {
    const meta = this.opts.getMeta();
    const idx = script.choice?.findIndex((c) => !c.requires || c.requires(meta.storyFlags));
    return idx === undefined || idx < 0 ? 0 : idx;
  }

  private applyChoice(choice: StoryChoice): void {
    const meta = this.opts.getMeta();
    const nextFlags = applyChoiceSet(meta.storyFlags, choice);
    for (const key of ['hasBeacon', 'hasDarianBlessing', 'crimsonPact'] as const) {
      if (nextFlags[key] !== meta.storyFlags[key]) {
        this.opts.bus?.emit('flag:set', { key, value: nextFlags[key] });
      }
    }
    this.opts.commitMeta({ ...meta, storyFlags: nextFlags });
  }

  private finish(script: StoryScript): void {
    const meta = this.opts.getMeta();

    const seenScripts = meta.seenScripts.includes(script.id)
      ? meta.seenScripts
      : [...meta.seenScripts, script.id];

    let seenEndings = meta.seenEndings;
    let codexUnlocked = meta.codexUnlocked;
    if (script.trigger === 'ending' && script.endingId && !seenEndings.includes(script.endingId)) {
      seenEndings = [...seenEndings, script.endingId];
      const badge = `ending_${script.endingId}`;
      if (!codexUnlocked.includes(badge)) codexUnlocked = [...codexUnlocked, badge];
    }

    this.opts.commitMeta({ ...meta, seenScripts, seenEndings, codexUnlocked });
    this.opts.requirePause(false);
    this.opts.bus?.emit('story:ended', { scriptId: script.id, skipped: false });

    const followUp = this.queue.shift();
    this.setState({ activeScript: null, lineIndex: 0, phase: 'idle', history: [], selectedChoice: 0 });

    if (followUp) {
      this.start(followUp);
      return;
    }
    if (this.pendingQueue.length > 0) {
      const next = this.pendingQueue.shift()!;
      next.fire();
    }
  }

  /* ------------------------- convenience helpers -------------------------- */

  /** Localized text for the current display language (StoryOverlay helper). */
  pickText(text: LocalizedText, lang: LanguageCode): string {
    return text[lang] ?? text.en;
  }

  /* --------------------------- gameBus binding ----------------------------- */

  /**
   * Subscribe to gameplay events so triggers fire without App-level glue.
   * Also wires the engine pause callbacks for a bus-driven lifecycle.
   */
  bindBus(
    bus: TypedEventBus<GameEventMap>,
    pause: { requirePause(pause: boolean): void },
  ): void {
    this.opts.bus = bus;
    this.opts.requirePause = pause.requirePause;

    bus.on('floor:entered', ({ floorId, act }) => {
      this.maybeTrigger('act-intro', { floorId, act });
      if (floorId === '3-1') this.maybeTrigger('beacon-choice', { floorId });
    });
    bus.on('boss:intro', ({ bossKey }) => this.maybeTrigger('boss-intro', { bossKey }));
    bus.on('boss:defeated', ({ bossKey }) => this.maybeTrigger('boss-outro', { bossKey }));
    bus.on('hub:entered', () => this.maybeTrigger('hub-interlude', {}));
    bus.on('run:ended', ({ victory, floorId }) => {
      if (victory) this.maybeTrigger('ending', { victory, floorId });
    });
  }
}
