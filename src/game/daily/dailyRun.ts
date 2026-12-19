/**
 * IRONCRYPT — daily run glue (V1-B · work1).
 *
 * Bridges the reviewed factor pool (`daily/factors.ts`) into the engine:
 *   - today's UTC date key → `pickDailyFactorSet` (deterministic, no clock
 *     inside the picker — the clock lives HERE, one call per run);
 *   - Act 03 clear gate (`meta.clearedActs.includes(3)` → 每日挑战解锁);
 *   - factor → BuildModifier folding for the stat-expressible debuffs
 *     (`mod:goldMult` / `mod:maxHp` / `mod:skillCooldown` / `mod:shieldDelay`),
 *     so they ride the BuildManager `'daily'` run bag and get BUILD_CAPS
 *     clamping for free;
 *   - factor → engine params for the rule-side factors (`mod:enemyCount` /
 *     `mod:enemySpeed` / `mod:extraElites` / `mod:poisonPools`);
 *   - localStorage-backed LeaderboardStore for LocalLeaderboardProvider.
 *
 * Pure helpers are unit-testable; the store is the only DOM-adjacent piece.
 */

import type { BuildModifier } from '../build/types';
import {
  LOCAL_LEADERBOARD_DAYS,
  type DailyFactorDef,
  type DailyFactorSet,
  type LeaderboardStore,
} from './factors';
import { storage } from '../storage/saveStore';
import type { MetaProgress } from '../types';

/** Act 03 clear unlocks the daily challenge entry (docs §7). */
export const DAILY_UNLOCK_ACT = 3;

/** True when the daily challenge entry should be visible / startable. */
export function isDailyUnlocked(meta: Pick<MetaProgress, 'clearedActs'>): boolean {
  return (meta.clearedActs ?? []).includes(DAILY_UNLOCK_ACT);
}

/** Today's UTC date key ('YYYY-MM-DD') — daily reset happens at UTC midnight. */
export function todayDateKey(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/**
 * Stat-expressible factors → BuildModifier[] for the BuildManager `'daily'`
 * run bag. Buff factors already carry `modifiers`; debuffs express half of
 * their rules as `mod:*` params — the numeric-stat ones are folded here so
 * the whole daily set applies through ONE clamped channel.
 */
export function dailyBuildModifiers(factors: DailyFactorDef[]): BuildModifier[] {
  const out: BuildModifier[] = [];
  for (const f of factors) {
    out.push(...(f.modifiers ?? []));
    const p = f.params;
    if (!p) continue;
    if (p.goldMult) out.push({ stat: 'goldMult', op: 'mul', value: p.goldMult });
    if (p.maxHp) out.push({ stat: 'maxHp', op: 'add', value: p.maxHp });
    if (p.skillCooldown) out.push({ stat: 'skillCooldown', op: 'mul', value: p.skillCooldown });
    if (p.shieldDelay) out.push({ stat: 'shieldDelay', op: 'add', value: p.shieldDelay });
  }
  return out;
}

/** Engine-rule params carried by the picked factors (0 = rule inactive). */
export interface DailyEngineParams {
  /** mod:enemyCount — wave size multiplier (+0.30 → ×1.30, rounded). */
  enemyCountMult: number;
  /** mod:enemySpeed — enemy move-speed multiplier (+0.15 → ×1.15). */
  enemySpeedMult: number;
  /** mod:extraElites — extra elites spawned per elite wave. */
  extraElites: number;
  /** mod:poisonPools — toxic pools spawned at each wave start. */
  poisonPools: number;
}

export const NEUTRAL_DAILY_PARAMS: DailyEngineParams = {
  enemyCountMult: 1,
  enemySpeedMult: 1,
  extraElites: 0,
  poisonPools: 0,
};

/** Collect engine-rule params from the picked factors. */
export function dailyEngineParams(factors: DailyFactorDef[]): DailyEngineParams {
  const out: DailyEngineParams = { ...NEUTRAL_DAILY_PARAMS };
  for (const f of factors) {
    const p = f.params;
    if (!p) continue;
    if (p.enemyCount) out.enemyCountMult += p.enemyCount;
    if (p.enemySpeed) out.enemySpeedMult += p.enemySpeed;
    if (p.extraElites) out.extraElites += p.extraElites;
    if (p.poisonPools) out.poisonPools += p.poisonPools;
  }
  return out;
}

/** Which factors grant a start relic (gift-of-talent style). */
export function dailyStartRelics(factors: DailyFactorDef[]): Array<{ rarity: string; count: number }> {
  return factors
    .filter((f) => f.startRelic)
    .map((f) => ({ rarity: f.startRelic!.rarity, count: f.startRelic!.count }));
}

/**
 * Daily score for the local board (docs §7 keeps the exact Steam formula for
 * M5 — the local board uses this simple additive formula, then the factor
 * multipliers): gems + kills×2 + boss kills×60, × Πfactor scoreMult.
 */
export function dailyScore(input: {
  gemsEarned: number;
  kills: number;
  bossKills: number;
  scoreMult: number;
}): number {
  return Math.max(
    0,
    Math.round((input.gemsEarned + input.kills * 2 + input.bossKills * 60) * input.scoreMult),
  );
}

/**
 * localStorage-backed store (web build) for LocalLeaderboardProvider.
 * Keys: `ironcrypt_daily_board_<YYYY-MM-DD>`; an index key keeps the day
 * list (the StorageProvider contract is get/set/remove only), and retention
 * prunes entries beyond LOCAL_LEADERBOARD_DAYS on every write.
 */
const BOARD_INDEX_KEY = 'ironcrypt_daily_board_index';

function boardIndex(): string[] {
  const raw = storage.getItem(BOARD_INDEX_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((d): d is string => typeof d === 'string') : [];
  } catch {
    return [];
  }
}

export function createWebLeaderboardStore(): LeaderboardStore {
  const keyOf = (dateKey: string) => `ironcrypt_daily_board_${dateKey}`;
  return {
    read: (dateKey) => storage.getItem(keyOf(dateKey)),
    write: (dateKey, payload) => {
      storage.setItem(keyOf(dateKey), payload);
      const dates = Array.from(new Set([...boardIndex(), dateKey])).sort();
      // Retention: keep the last LOCAL_LEADERBOARD_DAYS days only.
      while (dates.length > LOCAL_LEADERBOARD_DAYS) {
        storage.removeItem(keyOf(dates.shift() as string));
      }
      storage.setItem(BOARD_INDEX_KEY, JSON.stringify(dates));
    },
    listDates: () => boardIndex(),
  };
}

/** Re-export so the engine/App import surface stays single-sourced. */
export type { DailyFactorSet };
