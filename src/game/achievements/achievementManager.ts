/**
 * IRONCRYPT — achievement manager (M5-A, Steam 商业底座).
 *
 * Architecture (bigger's contract):
 *   - `AchievementProvider` abstracts the unlock backend. The web build uses
 *     `LocalAchievementProvider` (in-memory set mirrored into
 *     `meta.unlockedAchievements`, a v4 optional field — old saves load
 *     unchanged). The future Steam build swaps in a steamworks-rs provider
 *     without touching call sites:
 *
 *       provider: AchievementProvider = new SteamAchievementProvider(); // 5-line seam
 *
 *   - The manager subscribes to `gameBus` gameplay events and re-evaluates
 *     the catalog against the latest `MetaProgress` (also driven manually
 *     after every meta commit). Unlocks are deduped (no repeat toasts),
 *     persisted through `commitUnlock`, and announced once via the
 *     `achievement:unlocked` bus event (AchievementToast listens).
 *
 * Zero DOM / zero storage imports — everything rides injected callbacks, so
 * node tests can drive it with a bare TypedEventBus.
 */

import {
  ACHIEVEMENTS,
  getAchievement,
  type AchievementContext,
  type AchievementDef,
} from './catalog';
import { UPGRADES, WEAPONS } from '../data';
import { gameBus, type GameEventMap, type TypedEventBus } from '../events/gameBus';
import type { MetaProgress } from '../types';

/* ------------------------------------------------------------------ */
/* Provider seam                                                       */
/* ------------------------------------------------------------------ */

export interface AchievementProvider {
  /** Steam API name already unlocked? */
  isUnlocked(steamApiName: string): boolean;
  /** Fire the backend unlock (Steam: SetAchievement; local: in-memory set). */
  unlock(steamApiName: string): void;
}

/** Web default: in-memory set, mirrored into meta by the manager. */
export class LocalAchievementProvider implements AchievementProvider {
  private unlocked = new Set<string>();

  /** Seed from `meta.unlockedAchievements` (already catalog-validated). */
  restore(ids: readonly string[]): void {
    this.unlocked = new Set(ids);
  }

  isUnlocked(steamApiName: string): boolean {
    return this.unlocked.has(steamApiName);
  }

  unlock(steamApiName: string): void {
    this.unlocked.add(steamApiName);
  }

  /** Current ids (meta persistence + tests). */
  snapshot(): string[] {
    return [...this.unlocked];
  }
}

/* ------------------------------------------------------------------ */
/* Manager                                                             */
/* ------------------------------------------------------------------ */

/** Payload of the `achievement:unlocked` bus event (consumed by the toast). */
export interface AchievementUnlockedPayload {
  id: string;
  steamApiName: string;
  title: AchievementDef['title'];
  desc: AchievementDef['desc'];
}

export interface AchievementManagerOptions {
  /** Unlock backend (LocalAchievementProvider on web; steamworks-rs later). */
  provider: AchievementProvider;
  /** Latest meta snapshot (the manager never owns meta state). */
  getMeta(): MetaProgress;
  /**
   * Persist newly unlocked ids into meta.unlockedAchievements + save.
   * App wires this to its standard commit path (setMeta + saveMetaProgress
   * + engine.updateMeta). Called at most once per evaluation batch.
   */
  commitUnlock(ids: string[]): void;
  /** Bus to listen on / announce through (defaults to the shared gameBus). */
  bus?: TypedEventBus<GameEventMap>;
  /** Catalog context overrides (tests); default to live data.ts sizes. */
  weaponsTotal?: number;
  maxUpgradeRank?: number;
}

/** Bus events that may complete achievements → re-evaluate on each. */
const EVAL_EVENTS = [
  'campaign:boss_defeated',
  'campaign:segment_entered',
  'boss:defeated',
  'run:ended',
  'relic:acquired',
  'skill:cast',
  'pickup:collected',
  'hub:entered',
  'story:ended',
  'flag:set',
  'bossrush:started',
] as const satisfies ReadonlyArray<keyof GameEventMap>;

export class AchievementManager {
  private readonly provider: AchievementProvider;
  private readonly getMeta: () => MetaProgress;
  private readonly commitUnlock: (ids: string[]) => void;
  private readonly bus: TypedEventBus<GameEventMap>;
  private readonly weaponsTotal: number;
  private readonly maxUpgradeRank: number;
  private offs: Array<() => void> = [];
  /** Reentry guard: commitUnlock → meta commit → evaluate() must no-op. */
  private evaluating = false;
  private inited = false;

  constructor(opts: AchievementManagerOptions) {
    this.provider = opts.provider;
    this.getMeta = opts.getMeta;
    this.commitUnlock = opts.commitUnlock;
    this.bus = opts.bus ?? gameBus;
    this.weaponsTotal = opts.weaponsTotal ?? WEAPONS.length;
    this.maxUpgradeRank =
      opts.maxUpgradeRank ?? Math.max(...UPGRADES.map((u) => u.maxRank));
  }

  /**
   * Bind bus subscriptions + retroactive evaluation against the current meta
   * (an old save that already beat Act 01 unlocks on first launch — Steam
   * callers get the same behavior via the provider sync).
   */
  init(): void {
    if (this.inited) return;
    this.inited = true;
    if (this.provider instanceof LocalAchievementProvider) {
      // meta stores catalog ids; the provider tracks steamApiName — translate.
      this.provider.restore(
        (this.getMeta().unlockedAchievements ?? []).flatMap(
          (id) => {
            const name = getAchievement(id)?.steamApiName;
            return name ? [name] : [];
          },
        ),
      );
    }
    for (const event of EVAL_EVENTS) {
      this.offs.push(this.bus.on(event, () => this.evaluate()));
    }
    this.evaluate();
  }

  /**
   * Run every locked achievement's check against the latest meta.
   * Emits `achievement:unlocked` once per new unlock and commits the id list
   * back into meta in a single batch. Deduped by the provider (an already
   * unlocked name never re-fires, so toasts never repeat).
   */
  evaluate(): void {
    if (this.evaluating) return;
    this.evaluating = true;
    try {
      const meta = this.getMeta();
      const ctx: AchievementContext = {
        meta,
        weaponsTotal: this.weaponsTotal,
        maxUpgradeRank: this.maxUpgradeRank,
      };
      const ids = new Set<string>([
        ...(meta.unlockedAchievements ?? []),
        ...(this.provider instanceof LocalAchievementProvider
          ? this.provider.snapshot()
          : []),
      ]);
      let changed = false;
      for (const def of ACHIEVEMENTS) {
        if (this.provider.isUnlocked(def.steamApiName)) continue;
        if (!def.check(ctx)) continue;
        this.provider.unlock(def.steamApiName);
        ids.add(def.steamApiName);
        changed = true;
        this.bus.emit('achievement:unlocked', {
          id: def.id,
          steamApiName: def.steamApiName,
          title: def.title,
          desc: def.desc,
        });
      }
      if (changed) {
        // Full id list in catalog order: provider-known ∪ meta-known (meta
        // stores catalog ids, the provider stores steamApiName — union so a
        // foreign backend never drops ids an existing save already had).
        this.commitUnlock(
          ACHIEVEMENTS.filter((a) => this.provider.isUnlocked(a.steamApiName) || ids.has(a.id)).map((a) => a.id),
        );
      }
    } finally {
      this.evaluating = false;
    }
  }

  /** Unbind bus listeners (App unmount). */
  dispose(): void {
    for (const off of this.offs) off();
    this.offs = [];
    this.inited = false;
  }
}
