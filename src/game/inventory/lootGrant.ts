/**
 * IRONCRYPT — vol-1 loot grant layer (V1-B · work1).
 *
 * Sits between the reviewed loot table (`vol1LootTable.ts`, jackey batch 5)
 * and the engine: pure functions that turn a `LootDrop` into inventory
 * mutations + the story flag that must be mirrored, and pick weighted elite
 * drops. Zero DOM / zero engine imports — unit-testable via node --test.
 *
 * Contract (bigger handoff · V1-B):
 *   - `key_item` acquisitions write `grantFlag` (= KeyItemDef.storyFlagKey)
 *     into `meta.storyFlags.clues[]` (generic flag bag), so cutscene and
 *     event `requiresFlag` gates hit without extra engine branches;
 *   - `event_room` / `elite_pool` entries with `requiresFlag` only grant
 *     while the flag is met (`storyFlagMet`);
 *   - elite pools roll ONE entry per elite kill; a "no drop" empty weight is
 *     part of the roll (docs: 建议叠加空位权重).
 */

import type { InventoryState } from './types';
import {
  addConsumable,
  addEquipment,
  addKeyItem,
} from './equipmentManager';
import {
  CONSUMABLE_BY_ID,
  EQUIPMENT_BY_ID,
  KEY_ITEM_BY_ID,
} from './vol1Items';
import {
  elitePoolForAct,
  type LootDrop,
  type LootItem,
} from './vol1LootTable';
import { storyFlagMet } from '../story/flagQuery';
import type { MetaProgress } from '../types';

/** Elite-pool "nothing dropped" weight (vs. per-item `weight`, typical 8–30).
 *  V1-Codex: 55 → 45 — vol-1 elite kills feel more rewarding (装备爆率上调). */
export const ELITE_NO_DROP_WEIGHT = 45;

/** Result of applying one loot item to a bag. */
export interface GrantLootResult {
  state: InventoryState;
  /** false when the id is unknown / already owned (equipment, key items). */
  granted: boolean;
  /**
   * Story flag to mirror into `meta.storyFlags.clues[]` (key items only).
   * null for equipment / consumables.
   */
  flagToWrite: string | null;
}

/** Apply one loot item (equipment / consumable ×count / key item) to a bag. */
export function grantLootItem(state: InventoryState, item: LootItem): GrantLootResult {
  const count = Math.max(1, Math.floor(item.count ?? 1));
  if (item.kind === 'equipment') {
    if (!EQUIPMENT_BY_ID[item.id]) return { state, granted: false, flagToWrite: null };
    return { state: addEquipment(state, item.id), granted: true, flagToWrite: null };
  }
  if (item.kind === 'consumable') {
    if (!CONSUMABLE_BY_ID[item.id]) return { state, granted: false, flagToWrite: null };
    let next = state;
    for (let i = 0; i < count; i++) next = addConsumable(next, item.id, 1);
    return { state: next, granted: true, flagToWrite: null };
  }
  // key_item
  const def = KEY_ITEM_BY_ID[item.id];
  if (!def) return { state, granted: false, flagToWrite: null };
  const next = addKeyItem(state, item.id);
  const granted = next.keyItems.includes(item.id) && !state.keyItems.includes(item.id);
  return {
    state: next,
    granted,
    // Loot-table grantFlag normally equals the def's storyFlagKey; the def is
    // the source of truth so a stale table entry can't fork the flag.
    flagToWrite: granted ? def.storyFlagKey : null,
  };
}

/** True when a drop's `requiresFlag` (if any) is satisfied by meta. */
export function dropRequiresMet(drop: LootDrop, meta: MetaProgress): boolean {
  return !drop.requiresFlag || storyFlagMet(meta, drop.requiresFlag);
}

/**
 * Weighted elite-pool roll for one elite kill in `act`.
 * Entries with unmet `requiresFlag` are excluded; an empty slot
 * (`ELITE_NO_DROP_WEIGHT`) competes against the remaining weights.
 * Returns null on no-drop / empty pool.
 */
export function rollEliteDrop(
  act: number,
  meta: MetaProgress,
  rng: () => number = Math.random,
): LootDrop | null {
  const pool = elitePoolForAct(act).filter((d) => dropRequiresMet(d, meta) && d.weight !== undefined);
  if (pool.length === 0) return null;
  const total = pool.reduce((a, d) => a + (d.weight ?? 0), 0) + ELITE_NO_DROP_WEIGHT;
  let roll = rng() * total;
  for (const d of pool) {
    roll -= d.weight ?? 0;
    if (roll <= 0) return d;
  }
  return null; // landed in the no-drop slot
}

/**
 * Filter event choices by their `requiresFlag` gate (hidden options must NOT
 * render at all when unmet — same semantics as cutscene choices).
 * Choices without `requiresFlag` always pass.
 */
export function filterChoicesByFlag<T extends { requiresFlag?: string }>(
  choices: T[],
  meta: MetaProgress,
): T[] {
  return choices.filter((c) => !c.requiresFlag || storyFlagMet(meta, c.requiresFlag));
}
