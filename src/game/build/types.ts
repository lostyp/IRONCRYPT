/**
 * IRONCRYPT — Build system types (M2): relics & floor-clear perks.
 *
 * Architecture contract (bigger): effects split into `modifiers` (stat
 * stacking) and `triggers` (event hooks). Engine reads derived stats via
 * BuildManager; mechanics-rewrite perks surface as boolean effects resolved
 * through trigger/effect names. All content data-driven, zh/en inline.
 *
 * Design doc: docs/M2_RELICS_AND_PERKS.md v1.1 + M2_BUILD_ARCHITECTURE_DRAFT.md
 */

import type { LocalizedText } from '../story/types';

export type BuildTag = 'crit' | 'status' | 'shield' | 'summon' | 'util';

export type RelicRarity = 'common' | 'rare' | 'epic' | 'legendary';

export type BuildStatKey =
  | 'critChance' // percentage points (add) — overflow >100 → super-crit damage
  | 'critDamage' // multiplier increment (add), base 1.85
  | 'damage' // additive bonus folded into damageMult
  | 'fireRate' // multiplier increment (mul)
  | 'projectiles' // count (add), bullet/spread weapons only
  | 'pierce' // count (add)
  | 'maxHp' // count (add)
  | 'maxShield' // count (add)
  | 'shieldRegen' // multiplier increment (mul)
  | 'shieldDelay' // seconds (add, may be negative)
  | 'maxEnergy' // absolute (add)
  | 'moveSpeed' // multiplier increment (mul)
  | 'dashCooldown' // multiplier increment (mul, may be negative)
  | 'skillCooldown' // multiplier increment (mul, negative = reduction; total ≤ -55%)
  | 'skillPower' // multiplier increment (mul)
  | 'petDamage' // multiplier increment (mul)
  | 'statusDuration' // multiplier increment (mul — duration scaling)
  | 'pickupRadius' // multiplier increment (mul)
  | 'goldMult' // multiplier increment (mul)
  | 'soulGemMult' // multiplier increment (mul)
  | 'damageReduction' // percentage points (add), clamped ≤ 50
  | 'shopPriceMult' // multiplier increment (mul, may be negative);

/** Conditions evaluated by BuildManager.computeDamageModifier / damage intake. */
export type BuildCondition =
  | 'target_chilled'
  | 'target_poisoned'
  | 'target_low_hp' // below 35%
  | 'target_full_hp'
  | 'shield_up';

export interface BuildModifier {
  stat: BuildStatKey;
  op: 'add' | 'mul'; // add = flat stack; mul = (1 + value) multiplied
  value: number;
  /** Conditional modifiers are resolved by computeDamageModifier / intake. */
  cond?: BuildCondition;
}

export type BuildHookKey =
  | 'on_crit'
  | 'on_hit'
  | 'on_kill'
  | 'on_shield_break'
  | 'on_skill_cast'
  | 'on_fatal'
  | 'on_room_clear'
  | 'on_floor_enter'
  | 'on_player_damaged'
  | 'pet_attack';

export interface BuildTrigger {
  hook: BuildHookKey;
  /** Engine effect name (docs §5): heal / energy / splash / freeze_nearby /
   *  shockwave / summon_soul_fire / phantoms / revive / thorns / clue … */
  effect: string;
  params: Record<string, number>;
}

export interface RelicDef {
  id: string;
  name: { zh: string; en: string };
  desc: { zh: string; en: string };
  rarity: RelicRarity;
  tags: BuildTag[];
  maxStacks: number; // most are 1 (unique)
  modifiers?: BuildModifier[];
  triggers?: BuildTrigger[];
  iconKey: string;
}

export interface PerkDef {
  id: string;
  name: { zh: string; en: string };
  desc: { zh: string; en: string };
  tags: BuildTag[];
  maxStacks: number;
  modifiers?: BuildModifier[];
  triggers?: BuildTrigger[];
  /** Draw weight for the 3-choice pool (default 1). */
  weight?: number;
  iconKey: string;
}

/* ------------------------------------------------------------------ */
/* Derived stats snapshot (produced by BuildManager.rebuild)           */
/* ------------------------------------------------------------------ */

export interface ResolvedBuildStats {
  critChance: number; // percentage points, may exceed 100 (overflow → critDamage)
  critDamage: number; // includes +0.005 per point of crit overflow, base 1.85
  /** Additive bonus folded into computePlayerStats().damageMult (0 = none). */
  damageMult: number;
  fireRateMult: number;
  extraProjectiles: number;
  extraPierce: number;
  maxHpBonus: number;
  maxShieldBonus: number;
  shieldRegenMult: number;
  shieldDelayBonus: number; // seconds (negative = faster)
  shieldDelayMult: number; // multiplicative on the regen delay (quick_recharge)
  maxEnergyBonus: number; // absolute
  moveSpeedMult: number;
  dashCdMult: number; // clamped ≥ 0.45
  skillCdMult: number; // clamped ≥ 0.45 (i.e. ≤ 55% reduction)
  skillPowerMult: number;
  petDamageMult: number;
  /** Pet melee attack cadence multiplier (cat_bell cat_attack_speed). */
  petAttackCdMult: number;
  statusDurationMult: number;
  pickupRadiusMult: number;
  goldMult: number;
  soulGemMult: number;
  damageReduction: number; // clamped ≤ 0.50 (unconditional part)
  /** DR including shield_up conditional (iron_plating), clamped ≤ 0.50. */
  damageReductionShieldUp: number;
  shopPriceMult: number; // clamped ≥ 0.5
  /* mechanics (booleans from triggers) */
  bulletBounce: boolean;
  meleeDeflect: boolean;
  aegisGate: boolean;
  hazardWard: boolean;
  /* consumables (once per run) */
  emergencyBarrier: boolean;
  phoenixEmber: boolean;
}

/** Hard caps (docs M2 §1.1 / bigger sign-off). */
export const BUILD_CAPS = {
  damageReductionMax: 0.5,
  skillCdMultMin: 0.45, // ≤ 55% reduction
  shopPriceMultMin: 0.5,
  critOverflowToCritDamage: 0.5, // per point above 100%
  thornsMaxPerHit: 'maxShield * 30' as const,
};
