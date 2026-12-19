/**
 * IRONCRYPT — 重铸熔炉武器词缀池 (M3-A / A2). Pure data layer, zero DOM.
 *
 * Design contract: docs/M3_CONTENT_DESIGN.md §5 (重铸熔炉 · 武器词缀池) +
 * docs/M3_ARCHITECTURE_PLAN.md §2 A2 + M3-A 拍板 (v2.1):
 *   - **恰 12 条**武器词缀 = 8 通用 + 4 武器族。
 *   - 槽位：Common/Rare = 1 槽，Epic/Legendary = 2 槽（`affixSlotsForRarity`）。
 *   - 通用池全武器可出；武器族词缀只出匹配族别（通用池 8 条保证任何武器
 *     至少有 2 条候选，2 槽也能凑满）。
 *   - 同一次重铸内 **同 id 不可重复**（`rollWeaponAffixes` 去重）。
 *   - 重铸费用按重铸次数递增（`reforgeGoldCost`），卷内基础价
 *     25 / 35 / 50（卷 1/2/3，docs §5 表）。
 *
 * 效果分两类（沿用 M2 的 modifiers / triggers 二分法）：
 *   - `modifiers: BuildModifier[]` → 纯数值，直接进 `BuildManager.rebuild()`，
 *     由 BUILD_CAPS 统一钳制（DR ≤ 50%、CD ≤ 55% 等）。
 *   - `effects: AffixEffect[]` → 引擎在既有挂载点（命中 / 暴击 / 开火）执行的
 *     机制效果，**引擎不新增每词缀分支**：按 `kind` 分派即可。
 *
 * Engine wiring (owned by work1): ForgeModal → `rollWeaponAffixes()` →
 * 写入武器槽位 → `rebuild()` 结算。熔炉 UI / 消耗结算不在本文件。
 */

import type { BuildModifier, BuildTag } from '../build/types';
import type { LocalizedText } from '../story/types';
import type { WeaponKind, WeaponRarity } from '../types';

/* ------------------------------------------------------------------ */
/* Types                                                              */
/* ------------------------------------------------------------------ */

/** Weapon families that unlock the 4 family-specific affixes. */
export type AffixFamily = 'rocket' | 'melee' | 'spread' | 'focus';

/** Engine-executed affix effects (resolved at existing engine mount points). */
export type AffixEffect =
  /** Apply poison on hit (dps / duration in seconds). */
  | { kind: 'poison_on_hit'; dps: number; duration: number }
  /** Apply a chill (slow) on hit. */
  | { kind: 'chill_on_hit'; duration: number; slow: number }
  /** Gain energy on crit (with a per-target cooldown in seconds). */
  | { kind: 'energy_on_crit'; amount: number; cooldown: number }
  /** Explosive radius multiplier (fractional). */
  | { kind: 'blast_radius_pct'; pct: number }
  /** Explosive / burn damage multiplier (fractional). */
  | { kind: 'blast_damage_pct'; pct: number }
  /** Melee deflect window widened by a fraction. */
  | { kind: 'deflect_window_pct'; pct: number }
  /** Charge / continuous-fire damage multiplier (fractional). */
  | { kind: 'charge_damage_pct'; pct: number }
  /** Energy cost multiplier (fractional, negative = cheaper). */
  | { kind: 'energy_cost_pct'; pct: number };

export interface AffixDef {
  id: string;
  name: LocalizedText;
  desc: LocalizedText;
  /** Build tags (crit / status / shield / summon / util) for UI grouping. */
  tags: BuildTag[];
  /** 'any' = general pool; otherwise the weapon family it may roll on. */
  family: AffixFamily | 'any';
  /** Pure stat modifiers → BuildManager. */
  modifiers?: BuildModifier[];
  /** Mechanism effects → engine mount points. */
  effects?: AffixEffect[];
  /** Icon file stem under `assets/icons/weapons/` (affix icons ship with M3 art). */
  iconKey: string;
}

/* ------------------------------------------------------------------ */
/* Data — 12 affixes (8 general + 4 family), docs §5 table            */
/* ------------------------------------------------------------------ */

export const AFFIXES: AffixDef[] = [
  /* ------------------------- general pool (8) ------------------------- */
  {
    id: 'affix_sharp',
    name: { zh: '锐利', en: 'Sharp' },
    desc: { zh: '暴击率 +10%。', en: '+10% crit chance.' },
    tags: ['crit'],
    family: 'any',
    modifiers: [{ stat: 'critChance', op: 'add', value: 10 }],
    iconKey: 'affix_sharp',
  },
  {
    id: 'affix_rapid',
    name: { zh: '疾速', en: 'Rapid' },
    desc: { zh: '射速 +12%。', en: '+12% fire rate.' },
    tags: ['crit'],
    family: 'any',
    modifiers: [{ stat: 'fireRate', op: 'mul', value: 0.12 }],
    iconKey: 'affix_rapid',
  },
  {
    id: 'affix_heavy',
    name: { zh: '重型', en: 'Heavy' },
    desc: { zh: '伤害 +15%，射速 -5%。', en: '+15% damage, -5% fire rate.' },
    tags: ['crit'],
    family: 'any',
    modifiers: [
      { stat: 'damage', op: 'add', value: 0.15 },
      { stat: 'fireRate', op: 'mul', value: -0.05 },
    ],
    iconKey: 'affix_heavy',
  },
  {
    id: 'affix_piercing',
    name: { zh: '破甲', en: 'Piercing' },
    desc: { zh: '子弹穿透 +1。', en: '+1 projectile pierce.' },
    tags: ['crit'],
    family: 'any',
    modifiers: [{ stat: 'pierce', op: 'add', value: 1 }],
    iconKey: 'affix_piercing',
  },
  {
    id: 'affix_venom',
    name: { zh: '淬毒', en: 'Venomous' },
    desc: {
      zh: '命中施加中毒（2 点/秒，持续 3 秒）。',
      en: 'Hits apply poison (2 dps for 3s).',
    },
    tags: ['status'],
    family: 'any',
    effects: [{ kind: 'poison_on_hit', dps: 2, duration: 3 }],
    iconKey: 'affix_venom',
  },
  {
    id: 'affix_frost',
    name: { zh: '霜附', en: 'Frostbound' },
    desc: {
      zh: '命中施加 1 秒 12% 减速。',
      en: 'Hits apply a 12% slow for 1s.',
    },
    tags: ['status'],
    family: 'any',
    effects: [{ kind: 'chill_on_hit', duration: 1, slow: 0.12 }],
    iconKey: 'affix_frost',
  },
  {
    id: 'affix_leech',
    name: { zh: '汲取', en: 'Leech' },
    desc: {
      zh: '每次暴击回复 1 点能量（0.5 秒冷却）。',
      en: 'Each crit restores 1 energy (0.5s cooldown).',
    },
    tags: ['util'],
    family: 'any',
    effects: [{ kind: 'energy_on_crit', amount: 1, cooldown: 0.5 }],
    iconKey: 'affix_leech',
  },
  {
    id: 'affix_arcane',
    name: { zh: '奥能', en: 'Arcane' },
    desc: {
      zh: '技能冷却 -8%，能量消耗 -15%。',
      en: '-8% skill cooldown, -15% energy cost.',
    },
    tags: ['summon'],
    family: 'any',
    modifiers: [{ stat: 'skillCooldown', op: 'add', value: -0.08 }],
    effects: [{ kind: 'energy_cost_pct', pct: -0.15 }],
    iconKey: 'affix_arcane',
  },

  /* ------------------------- family pool (4) --------------------------- */
  {
    id: 'affix_blast',
    name: { zh: '爆裂', en: 'Blast' },
    desc: {
      zh: '爆炸半径 +25%，爆炸/燃烧伤害 +15%。',
      en: '+25% blast radius, +15% explosive / burn damage.',
    },
    tags: ['crit'],
    family: 'rocket',
    effects: [
      { kind: 'blast_radius_pct', pct: 0.25 },
      { kind: 'blast_damage_pct', pct: 0.15 },
    ],
    iconKey: 'affix_blast',
  },
  {
    id: 'affix_guard',
    name: { zh: '护佑', en: 'Warded' },
    desc: {
      zh: '持有该武器时受伤 -6%，近战弹反窗口 +15%。',
      en: '-6% damage taken while wielding; melee deflect window +15%.',
    },
    tags: ['shield'],
    family: 'melee',
    modifiers: [{ stat: 'damageReduction', op: 'add', value: 0.06 }],
    effects: [{ kind: 'deflect_window_pct', pct: 0.15 }],
    iconKey: 'affix_guard',
  },
  {
    id: 'affix_scatter',
    name: { zh: '散射', en: 'Scatter' },
    desc: {
      zh: '弹丸 +1，单发伤害 -10%。',
      en: '+1 projectile, -10% damage per shot.',
    },
    tags: ['crit'],
    family: 'spread',
    modifiers: [
      { stat: 'projectiles', op: 'add', value: 1 },
      { stat: 'damage', op: 'add', value: -0.1 },
    ],
    iconKey: 'affix_scatter',
  },
  {
    id: 'affix_focus',
    name: { zh: '聚焦', en: 'Focus' },
    desc: {
      zh: '持续/蓄力伤害 +15%，命中减速 +10%。',
      en: '+15% charge / continuous damage, hits slow by 10%.',
    },
    tags: ['crit', 'status'],
    family: 'focus',
    modifiers: [{ stat: 'damage', op: 'add', value: 0.15 }],
    effects: [
      { kind: 'charge_damage_pct', pct: 0.15 },
      { kind: 'chill_on_hit', duration: 1, slow: 0.1 },
    ],
    iconKey: 'affix_focus',
  },
];

/* ------------------------------------------------------------------ */
/* Lookups                                                            */
/* ------------------------------------------------------------------ */

export const AFFIX_BY_ID: Record<string, AffixDef> = AFFIXES.reduce(
  (acc, a) => {
    acc[a.id] = a;
    return acc;
  },
  {} as Record<string, AffixDef>,
);

export const AFFIX_IDS: string[] = AFFIXES.map((a) => a.id);

/** The 8 general affixes — every weapon may roll from them. */
export const GENERAL_AFFIXES: AffixDef[] = AFFIXES.filter((a) => a.family === 'any');

/** Weapon kind → affix family (docs §5: rocket / melee / bullet+spread / homing+laser+cryo). */
export const AFFIX_FAMILY_BY_KIND: Record<WeaponKind, AffixFamily | null> = {
  rocket: 'rocket',
  melee: 'melee',
  bullet: 'spread',
  spread: 'spread',
  homing: 'focus',
  laser: 'focus',
  cryo: 'focus',
  poison: null, // poison weapons draw from the general pool only
};

/** All affixes legal on a given weapon kind (general + matching family). */
export function affixesForKind(kind: WeaponKind): AffixDef[] {
  const family = AFFIX_FAMILY_BY_KIND[kind];
  return family ? [...GENERAL_AFFIXES, ...AFFIXES.filter((a) => a.family === family)] : [...GENERAL_AFFIXES];
}

/* ------------------------------------------------------------------ */
/* Slots & rolling                                                    */
/* ------------------------------------------------------------------ */

/** Affix slot count by weapon rarity (M3-A 拍板: Common/Rare 1, Epic/Legendary 2). */
export const AFFIX_SLOTS_BY_RARITY: Record<WeaponRarity, number> = {
  common: 1,
  rare: 1,
  epic: 2,
  legendary: 2,
};

export function affixSlotsForRarity(rarity: WeaponRarity): number {
  return AFFIX_SLOTS_BY_RARITY[rarity] ?? 1;
}

/**
 * Roll the affixes for one weapon.
 *
 * - slot count from the weapon rarity,
 * - pool = general affixes + (optional) the weapon family's affix,
 * - never rolls the same affix id twice in one roll,
 * - deterministic for a given `rng` (injectable for tests / replay).
 */
export function rollWeaponAffixes(
  rarity: WeaponRarity,
  rng: () => number = Math.random,
  weaponKind?: WeaponKind,
): AffixDef[] {
  const slots = affixSlotsForRarity(rarity);
  const pool = weaponKind ? affixesForKind(weaponKind) : [...GENERAL_AFFIXES];
  const picked: AffixDef[] = [];
  const used = new Set<string>();

  // Fisher-Yates over a copy so the input pool order is never mutated.
  const bag = [...pool];
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = bag[i];
    bag[i] = bag[j];
    bag[j] = tmp;
  }

  for (const affix of bag) {
    if (picked.length >= slots) break;
    if (used.has(affix.id)) continue;
    used.add(affix.id);
    picked.push(affix);
  }
  return picked;
}

/**
 * Replace one affix slot with a fresh roll (docs §5: 替换所选槽位，或填充空槽).
 *
 * @param current   affixes currently on the weapon
 * @param rarity    weapon rarity (slot count)
 * @param rng       injected randomness (deterministic in tests)
 * @param weaponKind weapon kind (decides whether family affixes may roll)
 * @param slotIndex slot to replace; default = first empty slot, else the last one
 */
export function rerollAffix(
  current: AffixDef[],
  rarity: WeaponRarity,
  rng: () => number = Math.random,
  weaponKind?: WeaponKind,
  slotIndex?: number,
): AffixDef[] {
  const slots = affixSlotsForRarity(rarity);
  const next = current.slice(0, slots);
  const target =
    slotIndex !== undefined
      ? Math.min(slots - 1, Math.max(0, Math.floor(slotIndex)))
      : Math.min(next.length, slots - 1);

  const pool = weaponKind ? affixesForKind(weaponKind) : [...GENERAL_AFFIXES];
  // Every other affix stays owned; the target slot's current affix is
  // released so the reroll always produces a visible change.
  const taken = new Set(next.filter((_, i) => i !== target).map((a) => a.id));
  const candidates = pool.filter((a) => !taken.has(a.id));
  if (candidates.length === 0) return next;

  const pick = candidates[Math.floor(rng() * candidates.length)];
  if (next[target]) next[target] = pick;
  else next.push(pick);
  return next;
}

/* ------------------------------------------------------------------ */
/* Reforge cost                                                       */
/* ------------------------------------------------------------------ */

/** Base gold per reforge by act volume (docs §5: 卷 1/2/3 = 25 / 35 / 50). */
export const REFORGE_BASE_GOLD_BY_VOLUME: Record<1 | 2 | 3, number> = { 1: 25, 2: 35, 3: 50 };

/** Each extra reroll on the same weapon multiplies the price by this factor. */
export const REFORGE_GOLD_STEP = 1.5;

/** Hard cap so a reroll chain can never bankrupt a run. */
export const REFORGE_GOLD_MAX = 300;

/** Keeping the original affix and redrawing costs double (docs §5). */
export const REFORGE_KEEP_MULTIPLIER = 2;

/** Engine-side limits (docs §5): 1 reforge per weapon per forge visit. */
export const REFORGE_PER_FORGE_VISIT = 1;

/** Engine-side limit (docs §5): a weapon can be upgraded once per run. */
export const ENHANCE_PER_RUN = 1;

/**
 * Gold price of the next reforge.
 *
 * @param rerollCount rerolls already paid for on this weapon (0 = first reforge)
 * @param volume      act volume (1/2/3) — base price 25 / 35 / 50
 */
export function reforgeGoldCost(rerollCount: number, volume: 1 | 2 | 3 = 1): number {
  const n = Math.max(0, Math.floor(rerollCount));
  const base = REFORGE_BASE_GOLD_BY_VOLUME[volume] ?? REFORGE_BASE_GOLD_BY_VOLUME[1];
  return Math.min(REFORGE_GOLD_MAX, Math.round(base * Math.pow(REFORGE_GOLD_STEP, n)));
}

/** Price of redrawing while KEEPING the current affix (double). */
export function reforgeKeepGoldCost(rerollCount: number, volume: 1 | 2 | 3 = 1): number {
  return Math.min(REFORGE_GOLD_MAX * REFORGE_KEEP_MULTIPLIER, reforgeGoldCost(rerollCount, volume) * REFORGE_KEEP_MULTIPLIER);
}

/**
 * Rough affix "power score" for the keep-old reroll guarantee (docs §5:
 * 保底重抽，新词缀更差时以原词缀为准). Modifier magnitude counts ×1 per 10%,
 * mechanism effects count as a flat 1 each — enough ordering for
 * "worse than the original" without pretending to be real DPS math.
 */
export function affixScore(affix: AffixDef): number {
  let score = 0;
  for (const m of affix.modifiers ?? []) {
    // Percent-style values (|v| < 1) count ×10; flat counts (pierce/energy …)
    // count at half weight so +1 pierce ≈ +10% of anything.
    score += Math.abs(m.value) < 1 ? Math.abs(m.value) * 10 : Math.abs(m.value) * 0.5;
  }
  score += (affix.effects ?? []).length;
  return score;
}

/** Sum of `affixScore` over a slot list (slot-count aware). */
export function affixListScore(affixes: AffixDef[]): number {
  return affixes.reduce((a, affix) => a + affixScore(affix), 0);
}
