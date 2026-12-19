/**
 * IRONCRYPT — BuildManager (M2 step ②): run-scoped relic/perk runtime.
 *
 * Sits alongside GameEngine (same pattern as StoryManager): the engine calls
 * the decision APIs below at its existing settlement points and reads
 * `stats` for derived values. Pure logic, no DOM — unit-testable via
 * node --test (tests/build.test.ts).
 *
 * Contract: docs/M2_BUILD_ARCHITECTURE_DRAFT.md §1–§4 + bigger sign-off in
 * docs/M2_RELICS_AND_PERKS.md v1.2 (crit ×1.85, DR ≤ 50%, CD ≤ 55%, crit
 * overflow ×0.5, thorns ≤ maxShield×30, exactly 8 perk offers per run).
 *
 * Effects (triggers) are returned as data — the ENGINE executes them, so
 * this class stays free of enemies/particles/audio.
 */

import type { GameEventMap, TypedEventBus } from '../events/gameBus';
import { PERKS, PERK_BY_ID } from './perks';
import { RELICS, RELIC_BY_ID } from './relics';
import {
  BUILD_CAPS,
  type BuildHookKey,
  type BuildModifier,
  type BuildTag,
  type PerkDef,
  type RelicDef,
  type RelicRarity,
  type ResolvedBuildStats,
} from './types';
import type { LanguageCode } from '../story/types';
import { actBossKey, campaignPerkSchedule, normalizeHeritageRelics } from '../campaign/actMachine';

/* ------------------------------------------------------------------ */
/* Effect descriptors — engine executes these                          */
/* ------------------------------------------------------------------ */

export type BuildEffect =
  | { kind: 'crit_splash'; radius: number; dmgPct: number }
  | { kind: 'crit_bounce'; targets: number; dmgPct: number }
  | { kind: 'crit_energy'; energy: number }
  | { kind: 'crit_frenzy'; duration: number; fireRate: number }
  | { kind: 'chill'; duration: number; slow: number }
  | { kind: 'poison'; duration: number; dps: number }
  | { kind: 'explosive_tip'; chance: number; radius: number; dmgPct: number }
  | { kind: 'freeze_nearby'; radius: number; duration: number }
  | { kind: 'ice_shatter'; radius: number; dmgPct: number; chill: number }
  | { kind: 'poison_spread'; radius: number; pct: number }
  | { kind: 'poison_cloud'; radius: number; duration: number; dmgPct: number }
  | { kind: 'kill_energy'; energy: number }
  | { kind: 'kill_heal'; heal: number }
  | { kind: 'shockwave'; radius: number; dmgPct: number; stun: number }
  | { kind: 'soul_fire'; count: number; duration: number; dmgPct: number }
  | { kind: 'echo_cast'; delay: number; powerPct: number }
  | { kind: 'phantoms'; count: number; max: number; dmgPctEach: number }
  | { kind: 'reveal_rooms' };

/** Target state snapshot for conditional modifiers (engine fills it). */
export interface DamageTargetCtx {
  chilled: boolean;
  poisoned: boolean;
  /** hp === maxHp */
  fullHp: boolean;
  /** hp < 35% of max */
  lowHp: boolean;
}

export interface PerkOffer {
  choices: Array<PerkDef & { currentStacks: number }>;
  source: 'floor' | 'boss';
  /** V1-A: shrine-echo bonus rerolls still available for this offer (0 = none). */
  rerollsLeft: number;
}

export interface PerkPickResult {
  ok: boolean;
  /** Boss offers refill 1 shield on pick (docs v1.2 — exactly 8 offers). */
  shieldRefill: number;
}

export interface RelicBarEntry {
  id: string;
  name: string;
  desc: string;
  rarity: RelicRarity;
  tag: BuildTag;
  stacks: number;
}

/**
 * E1-b: lossless build state for segment-level retries. Captured before each
 * act segment (ActFloorConfig 1/2/3); an in-act death restores it so the
 * retry replays the segment with exactly the build it started with.
 */
export interface BuildSnapshot {
  relicStacks: Array<[string, number]>;
  perkStacks: Array<[string, number]>;
  emergencyBarrierUsed: boolean;
  phoenixEmberUsed: boolean;
  gateArmed: boolean;
  fieldRepairRooms: number;
  critKillHealsThisRoom: number;
  phantomCount: number;
  /** V1-A: run-scoped modifier bags (shrine blessings / weapon affixes). */
  runBags: Array<[string, BuildModifier[]]>;
  stats: ResolvedBuildStats;
}

/** Floors whose ENTER triggers a perk offer (6 floor transitions). */
const FLOOR_PERK_OFFERS: ReadonlySet<string> = new Set(['1-2', '1-3', '2-2', '2-3', '3-2', '3-3']);
/** Boss kills that trigger a perk offer (1-3 & 2-3 bosses; 3-3 final does NOT). */
const BOSS_PERK_OFFERS: ReadonlySet<string> = new Set(['boss_warden', 'boss_archlich']);

export class BuildManager {
  /* ------------------------------ run state ------------------------------ */
  private relicStacks = new Map<string, number>();
  private perkStacks = new Map<string, number>();

  /** Resolved derived stats (rebuilt on every acquisition). */
  stats: ResolvedBuildStats = this.emptyStats();

  /* per-run consumable flags */
  private emergencyBarrierUsed = false;
  private phoenixEmberUsed = false;
  /** aegis_gate: re-armed each time the shield refills to max. */
  private gateArmed = false;
  /** field_repair counter (combat rooms cleared since last heal). */
  private fieldRepairRooms = 0;
  /** vital_siphon: crit-kill heals used in the current room. */
  private critKillHealsThisRoom = 0;

  /* dynamic bonuses (engine may query each frame) */
  private phantomCount = 0;

  /* perk-offer machinery */
  private lastOffer: PerkOffer | null = null;
  private usedFloorOffers = new Set<string>();
  private usedBossOffers = new Set<string>();
  private storyActive = false;
  private deferredOffer: (() => void) | null = null;
  private busBindings: Array<() => void> = [];
  private pauseHooks: { requirePause(pause: boolean): void } | null = null;

  /* E1-b campaign perk-offer machinery (ActFloorConfig-driven, per act) */
  private campaignAct = 0;
  private usedCampaignFloorOffers = new Set<string>(); // `${act}-seg`
  private usedCampaignBossOffers = new Set<string>(); // `${act}:${bossKey}`
  private segmentSnapshots = new Map<string, BuildSnapshot>(); // `${act}:${seg}`

  /* V1-A (M3 wiring): run-scoped modifier bags — shrine blessings fold their
   * prayModifiers here (BUILD_CAPS clamping happens in rebuild), the reforging
   * furnace folds the carried weapons' affix modifiers here too. */
  private runBags = new Map<string, BuildModifier[]>();
  /** Shrine-echo `bonus_perk_reroll` counter (whole-run perk 3-choice rerolls). */
  private bonusPerkRerolls = 0;

  /* ------------------------------ lifecycle ------------------------------ */

  newRun(): void {
    this.relicStacks.clear();
    this.perkStacks.clear();
    this.emergencyBarrierUsed = false;
    this.phoenixEmberUsed = false;
    this.gateArmed = false;
    this.fieldRepairRooms = 0;
    this.critKillHealsThisRoom = 0;
    this.phantomCount = 0;
    this.lastOffer = null;
    this.usedFloorOffers.clear();
    this.usedBossOffers.clear();
    this.storyActive = false;
    this.deferredOffer = null;
    this.stats = this.emptyStats();
    this.campaignAct = 0;
    this.usedCampaignFloorOffers.clear();
    this.usedCampaignBossOffers.clear();
    this.segmentSnapshots.clear();
    this.runBags.clear();
    this.bonusPerkRerolls = 0;
  }

  private emptyStats(): ResolvedBuildStats {
    return {
      critChance: 0,
      critDamage: 1.85, // engine baseline (docs v1.2 — NOT the old 1.75 draft value)
      damageMult: 0,
      fireRateMult: 1,
      extraProjectiles: 0,
      extraPierce: 0,
      maxHpBonus: 0,
      maxShieldBonus: 0,
      shieldRegenMult: 1,
      shieldDelayBonus: 0,
      shieldDelayMult: 1,
      maxEnergyBonus: 0,
      moveSpeedMult: 1,
      dashCdMult: 1,
      skillCdMult: 1,
      skillPowerMult: 1,
      petDamageMult: 1,
      petAttackCdMult: 1,
      statusDurationMult: 1,
      pickupRadiusMult: 1,
      goldMult: 1,
      soulGemMult: 1,
      damageReduction: 0,
      damageReductionShieldUp: 0,
      shopPriceMult: 1,
      bulletBounce: false,
      meleeDeflect: false,
      aegisGate: false,
      hazardWard: false,
      emergencyBarrier: false,
      phoenixEmber: false,
    };
  }

  /* ---------------------------- acquisitions ----------------------------- */

  relicCount(): number {
    let n = 0;
    for (const s of this.relicStacks.values()) n += s;
    return n;
  }

  perkCount(): number {
    let n = 0;
    for (const s of this.perkStacks.values()) n += s;
    return n;
  }

  stacksOf(map: Map<string, number>, id: string): number {
    return map.get(id) || 0;
  }

  addRelic(id: string): boolean {
    const def = RELIC_BY_ID[id];
    if (!def) return false;
    const cur = this.relicStacks.get(id) || 0;
    if (cur >= def.maxStacks) return false;
    this.relicStacks.set(id, cur + 1);
    this.rebuild();
    return true;
  }

  hasRelic(id: string): boolean {
    return (this.relicStacks.get(id) || 0) > 0;
  }

  hasPerk(id: string): boolean {
    return (this.perkStacks.get(id) || 0) > 0;
  }

  /** True when an owned relic/perk carries this trigger effect (e.g. cat_shot). */
  hasTriggerEffect(hook: BuildHookKey, effect: string): boolean {
    return this.triggersFor(hook).some((t) => t.effect === effect);
  }

  /** First matching trigger's params (frost_verdict hits/freeze/dmgPct …). */
  triggerParams(hook: BuildHookKey, effect: string): Record<string, number> | null {
    return this.triggersFor(hook).find((t) => t.effect === effect)?.params || null;
  }

  /** Poison DoT tick interval — venom_sac / septic_tip freq boosts. */
  poisonTickInterval(): number {
    let freq = 0;
    for (const tr of this.triggersFor('on_hit')) {
      if (tr.effect === 'poison_tick_boost') freq += tr.params.freq;
    }
    return 0.45 / (1 + freq);
  }

  /** Chill slow factor (engine base 0.52) — deep_chill strengthens by its add. */
  chillSpeedFactor(): number {
    let add = 0;
    for (const tr of this.triggersFor('on_hit')) {
      if (tr.effect === 'chill_strength') add += tr.params.add;
    }
    return Math.max(0.3, 0.52 - add);
  }

  /** Grant a random not-yet-owned relic (uniform). Returns null when all owned. */
  grantRandomRelic(rng: () => number = Math.random): RelicDef | null {
    const pool = RELICS.filter((r) => !this.hasRelic(r.id));
    if (pool.length === 0) return null;
    const def = pool[Math.floor(rng() * pool.length)];
    return this.addRelic(def.id) ? def : null;
  }

  /** Grant a random not-yet-owned relic of `rarity` (daily gift factors, V1-B). */
  grantRandomRelicOfRarity(rarity: RelicRarity, rng: () => number = Math.random): RelicDef | null {
    const pool = RELICS.filter((r) => !this.hasRelic(r.id) && r.rarity === rarity);
    if (pool.length === 0) return null;
    const def = pool[Math.floor(rng() * pool.length)];
    return this.addRelic(def.id) ? def : null;
  }

  /* --------------------------- derived stats ----------------------------- */

  /** Collect owned modifiers (relics + perks), repeated per stack. */
  ownedModifiers(): BuildModifier[] {
    const out: BuildModifier[] = [];
    for (const def of RELICS) {
      const s = this.relicStacks.get(def.id) || 0;
      for (let i = 0; i < s; i++) out.push(...(def.modifiers || []));
    }
    for (const def of PERKS) {
      const s = this.perkStacks.get(def.id) || 0;
      for (let i = 0; i < s; i++) out.push(...(def.modifiers || []));
    }
    return out;
  }

  rebuild(extra?: BuildModifier[]): void {
    const s = this.emptyStats();
    const mods = [...this.ownedModifiers(), ...this.runModifierBag(), ...(extra || [])];

    // Split conditional from unconditional.
    const uncond: BuildModifier[] = [];
    const cond: BuildModifier[] = [];
    for (const m of mods) (m.cond ? cond : uncond).push(m);

    const addSum = (stat: string, list: BuildModifier[] = uncond): number =>
      list.filter((m) => m.stat === stat && m.op === 'add').reduce((a, m) => a + m.value * 1, 0);
    const mulProd = (stat: string, list: BuildModifier[] = uncond): number =>
      list.filter((m) => m.stat === stat && m.op === 'mul').reduce((a, m) => a * (1 + m.value), 1);

    /* additive stats */
    s.critChance = addSum('critChance');
    // damage: docs §2.1 "add 累加后一次性乘" — both op values stack additively
    s.damageMult = uncond.filter((m) => m.stat === 'damage').reduce((a, m) => a + m.value, 0);
    s.extraProjectiles = Math.round(addSum('projectiles'));
    s.extraPierce = Math.round(addSum('pierce'));
    s.maxHpBonus = Math.round(addSum('maxHp'));
    s.maxShieldBonus = Math.round(addSum('maxShield'));
    s.maxEnergyBonus = addSum('maxEnergy'); // absolute (docs §3.2: +25 → +25)
    s.shieldDelayBonus = addSum('shieldDelay');
    /* multiplicative stats (additive stacking within a stat: Σv, applied once) */
    s.fireRateMult = mulProd('fireRate');
    s.shieldRegenMult = mulProd('shieldRegen');
    s.shieldDelayMult = 1 + uncond.filter((m) => m.stat === 'shieldDelay' && m.op === 'mul').reduce((a, m) => a + m.value, 0);
    s.moveSpeedMult = mulProd('moveSpeed');
    s.skillPowerMult = mulProd('skillPower');
    s.petDamageMult = mulProd('petDamage');
    s.statusDurationMult = mulProd('statusDuration');
    s.pickupRadiusMult = mulProd('pickupRadius');
    s.goldMult = mulProd('goldMult');
    s.soulGemMult = mulProd('soulGemMult');
    s.shopPriceMult = Math.max(BUILD_CAPS.shopPriceMultMin, mulProd('shopPriceMult'));

    /* cooldown families — each clamped (≤55% reduction → ≥0.45 mult)
     * skillCooldown entries are op:'add' increments (negative = reduction,
     * positive = penalty like echo_sigil); dashCooldown entries are op:'mul'. */
    s.dashCdMult = Math.max(BUILD_CAPS.skillCdMultMin, mulProd('dashCooldown'));
    s.skillCdMult = Math.max(BUILD_CAPS.skillCdMultMin, 1 + addSum('skillCooldown'));
    s.petAttackCdMult = mulProd('petDamage'); // cat_bell rides petDamage for cadence

    /* damage reduction — clamp ≤ 50%, shield_up conditional kept separate */
    s.damageReduction = Math.min(BUILD_CAPS.damageReductionMax, addSum('damageReduction'));
    const shieldUpCond = cond
      .filter((m) => m.stat === 'damageReduction' && m.cond === 'shield_up')
      .reduce((a, m) => a + m.value, 0);
    s.damageReductionShieldUp = Math.min(BUILD_CAPS.damageReductionMax, s.damageReduction + shieldUpCond);

    /* crit overflow: >100% folds ×0.005/point into critDamage (docs §3.2) */
    const overflow = Math.max(0, s.critChance - 100);
    s.critDamage = 1.85 + addSum('critDamage') + overflow * BUILD_CAPS.critOverflowToCritDamage * 0.01;

    /* mechanics booleans (perk presence) */
    s.bulletBounce = this.hasPerk('perk_bullet_bounce');
    s.meleeDeflect = this.hasPerk('perk_melee_deflect');
    s.aegisGate = this.hasPerk('perk_shield_gate');
    s.hazardWard = this.hasPerk('perk_hazard_ward');
    s.emergencyBarrier = this.hasPerk('perk_emergency_barrier') && !this.emergencyBarrierUsed;
    s.phoenixEmber = this.hasRelic('relic_phoenix_ember') && !this.phoenixEmberUsed;

    this.stats = s;
  }

  /** Dynamic damage bonus from live summons (phantoms), folded by the engine. */
  dynamicDamageBonus(): number {
    return this.phantomCount * 0.12;
  }

  setPhantomCount(n: number): void {
    this.phantomCount = Math.max(0, Math.min(3, n));
  }

  /* --------------------- conditional damage pipeline --------------------- */

  /** Product of conditional damage bonuses matching the target state (+15% hazard_ward vs chilled/poisoned). */
  damageModifier(t: DamageTargetCtx): number {
    let mult = 1;
    for (const m of this.ownedModifiers()) {
      if (m.stat !== 'damage') continue;
      const match =
        (m.cond === 'target_chilled' && t.chilled) ||
        (m.cond === 'target_poisoned' && t.poisoned) ||
        (m.cond === 'target_full_hp' && t.fullHp) ||
        (m.cond === 'target_low_hp' && t.lowHp);
      if (match) mult *= 1 + m.value;
    }
    if (this.stats.hazardWard && (t.chilled || t.poisoned)) mult *= 1.15;
    return mult;
  }

  /** Sum of conditional critDamage increments matching the target state. */
  critDamageBonus(t: DamageTargetCtx): number {
    let bonus = 0;
    for (const m of this.ownedModifiers()) {
      if (m.stat !== 'critDamage' || !m.cond) continue;
      const match =
        (m.cond === 'target_low_hp' && t.lowHp) ||
        (m.cond === 'target_chilled' && t.chilled) ||
        (m.cond === 'target_poisoned' && t.poisoned) ||
        (m.cond === 'target_full_hp' && t.fullHp);
      if (match) bonus += m.value;
    }
    return bonus;
  }

  /* --------------------- V1-A run-scoped modifier bags -------------------- */

  /** Concatenated run bags (shrine blessings + weapon affixes). */
  runModifierBag(): BuildModifier[] {
    const out: BuildModifier[] = [];
    for (const mods of this.runBags.values()) out.push(...mods);
    return out;
  }

  /** Replace one named run bag (id like `shrine` / `affix`) and rebuild. */
  setRunModifiers(id: string, mods: BuildModifier[]): void {
    this.runBags.set(id, [...mods]);
    this.rebuild();
  }

  /** Drop one named run bag (e.g. a smashed shrine's blessing forfeited) and rebuild. */
  clearRunModifiers(id: string): void {
    if (this.runBags.delete(id)) this.rebuild();
  }

  /** Shrine-echo reroll budget: grant `count`, consume one, query. */
  grantBonusPerkRerolls(count: number): void {
    this.bonusPerkRerolls += Math.max(0, Math.floor(count));
  }

  /** True when a bonus reroll was available (and consumed). */
  consumeBonusPerkReroll(): boolean {
    if (this.bonusPerkRerolls <= 0) return false;
    this.bonusPerkRerolls--;
    return true;
  }

  get bonusRerollCount(): number {
    return this.bonusPerkRerolls;
  }

  /** Owned tag weights (relics ×0.5 + perks ×0.5 per stack) — cat form auto-resolve. */
  ownedTagWeights(): Partial<Record<BuildTag, number>> {
    const w: Partial<Record<BuildTag, number>> = {};
    const bump = (tags: BuildTag[]): void => {
      for (const tg of tags) w[tg] = (w[tg] ?? 0) + 0.5;
    };
    for (const def of RELICS) {
      const s = this.relicStacks.get(def.id) || 0;
      for (let i = 0; i < s; i++) bump(def.tags);
    }
    for (const def of PERKS) {
      const s = this.perkStacks.get(def.id) || 0;
      for (let i = 0; i < s; i++) bump(def.tags);
    }
    return w;
  }

  /* ------------------------ trigger → effect lists ----------------------- */

  private triggersFor(hook: BuildHookKey): Array<{ effect: string; params: Record<string, number> }> {
    const out: Array<{ effect: string; params: Record<string, number> }> = [];
    for (const def of RELICS) {
      const s = this.relicStacks.get(def.id) || 0;
      if (s <= 0) continue;
      for (const tr of def.triggers || []) if (tr.hook === hook) out.push({ effect: tr.effect, params: tr.params });
    }
    for (const def of PERKS) {
      const s = this.perkStacks.get(def.id) || 0;
      if (s <= 0) continue;
      for (const tr of def.triggers || []) if (tr.hook === hook) out.push({ effect: tr.effect, params: tr.params });
    }
    return out;
  }

  onCritHit(): BuildEffect[] {
    const out: BuildEffect[] = [];
    for (const tr of this.triggersFor('on_crit')) {
      if (tr.effect === 'crit_splash')
        out.push({ kind: 'crit_splash', radius: tr.params.radius, dmgPct: tr.params.dmgPct });
      else if (tr.effect === 'crit_bounce')
        out.push({ kind: 'crit_bounce', targets: tr.params.targets, dmgPct: tr.params.dmgPct });
      else if (tr.effect === 'crit_energy') out.push({ kind: 'crit_energy', energy: tr.params.energy });
      else if (tr.effect === 'crit_frenzy')
        out.push({ kind: 'crit_frenzy', duration: tr.params.duration, fireRate: tr.params.fireRate });
    }
    return out;
  }

  /** Direct hits only (not AoE/pet) — chill/poison coatings, explosive tips. */
  onDirectHit(isCrit: boolean): BuildEffect[] {
    const out: BuildEffect[] = [];
    for (const tr of this.triggersFor('on_hit')) {
      if (tr.effect === 'apply_chill')
        out.push({ kind: 'chill', duration: tr.params.duration * this.stats.statusDurationMult, slow: tr.params.slow });
      else if (tr.effect === 'apply_poison')
        out.push({ kind: 'poison', duration: tr.params.duration * this.stats.statusDurationMult, dps: tr.params.dps });
      else if (tr.effect === 'explosive_tips')
        out.push({ kind: 'explosive_tip', chance: tr.params.chance, radius: tr.params.radius, dmgPct: tr.params.dmgPct });
      // bullet_bounce / melee_deflect / hazard_ward are passive booleans on stats.
    }
    return out;
  }

  onKill(t: DamageTargetCtx, isCrit: boolean): BuildEffect[] {
    const out: BuildEffect[] = [];
    for (const tr of this.triggersFor('on_kill')) {
      if (tr.effect === 'freeze_nearby' && (!tr.params.requireChilled || t.chilled))
        out.push({ kind: 'freeze_nearby', radius: tr.params.radius, duration: tr.params.duration });
      else if (tr.effect === 'ice_shatter')
        out.push({
          kind: 'ice_shatter',
          radius: tr.params.radius,
          dmgPct: tr.params.dmgPct,
          chill: tr.params.chill || 0,
        });
      else if (tr.effect === 'ice_explosion')
        out.push({ kind: 'ice_shatter', radius: tr.params.radius, dmgPct: tr.params.dmgPct, chill: 0 });
      else if (tr.effect === 'poison_spread' && (!tr.params.pct || t.poisoned))
        out.push({ kind: 'poison_spread', radius: tr.params.radius, pct: tr.params.pct || 1 });
      else if (tr.effect === 'poison_cloud' && t.poisoned)
        out.push({ kind: 'poison_cloud', radius: tr.params.radius, duration: tr.params.duration, dmgPct: tr.params.dmgPct });
      else if (tr.effect === 'kill_energy' && (!tr.params.requirePoisoned || t.poisoned))
        out.push({ kind: 'kill_energy', energy: tr.params.energy });
      else if (tr.effect === 'crit_kill_heal' && isCrit && this.critKillHealsThisRoom < tr.params.perRoom) {
        this.critKillHealsThisRoom++;
        out.push({ kind: 'kill_heal', heal: tr.params.heal });
      }
    }
    return out;
  }

  onSkillCast(): BuildEffect[] {
    const out: BuildEffect[] = [];
    for (const tr of this.triggersFor('on_skill_cast')) {
      if (tr.effect === 'summon_soul_fire')
        out.push({ kind: 'soul_fire', count: tr.params.count, duration: tr.params.duration, dmgPct: tr.params.dmgPct });
      else if (tr.effect === 'echo_cast')
        out.push({ kind: 'echo_cast', delay: tr.params.delay, powerPct: tr.params.powerPct });
      else if (tr.effect === 'phantoms')
        out.push({ kind: 'phantoms', count: tr.params.count, max: tr.params.max, dmgPctEach: tr.params.dmgPctEach });
    }
    return out;
  }

  /** Shockwaves on shield break (shield_burst / retribution_aegis). */
  onShieldBreak(): BuildEffect[] {
    const out: BuildEffect[] = [];
    for (const tr of this.triggersFor('on_shield_break')) {
      if (tr.effect === 'shockwave')
        out.push({ kind: 'shockwave', radius: tr.params.radius, dmgPct: tr.params.dmgPct, stun: tr.params.stun || 0 });
      // aegis_gate is resolved inside onPlayerDamaged (overflow interception).
    }
    return out;
  }

  onFloorEnter(): BuildEffect[] {
    const out: BuildEffect[] = [];
    for (const tr of this.triggersFor('on_floor_enter')) {
      if (tr.effect === 'reveal_rooms') out.push({ kind: 'reveal_rooms' });
      // magnet_all is folded into stats.pickupRadiusMult.
    }
    return out;
  }

  /* --------------------------- damage intake ----------------------------- */

  /** Thorns reflection (percentage-based, capped at maxShield × 30). */
  computeThorns(amount: number, maxShield: number): number {
    let pct = 0;
    for (const def of RELICS) {
      const s = this.relicStacks.get(def.id) || 0;
      for (let i = 0; i < s; i++)
        for (const tr of def.triggers || [])
          if (tr.hook === 'on_player_damaged' && tr.effect === 'thorns') pct += tr.params.pct;
    }
    for (const def of PERKS) {
      const s = this.perkStacks.get(def.id) || 0;
      for (let i = 0; i < s; i++)
        for (const tr of def.triggers || [])
          if (tr.hook === 'on_player_damaged' && tr.effect === 'thorns') pct += tr.params.pct;
    }
    const cap = maxShield * 30;
    return Math.min(cap, amount * pct);
  }

  /**
   * Resolve aegis_gate for overflow damage. Engine flow: shield absorbs first;
   * if overflow remains and the gate is armed → overflow is nullified.
   * Gate re-arms when the shield refills (armGate).
   */
  tryAegisGate(hasOverflow: boolean): boolean {
    if (!hasOverflow || !this.stats.aegisGate || !this.gateArmed) return false;
    this.gateArmed = false;
    return true;
  }

  armGate(): void {
    this.gateArmed = true;
  }

  /**
   * Fatal damage save, strict order (docs §2.2):
   * emergency_barrier (perk, 1/run) → phoenix_ember (relic, 1/run) → death.
   */
  onFatal(maxHp: number): { healTo: number; invuln: number; source: string } | null {
    if (this.stats.emergencyBarrier && !this.emergencyBarrierUsed) {
      this.emergencyBarrierUsed = true;
      this.rebuild(); // refresh consumable flag
      return { healTo: 1, invuln: 1.5, source: 'perk_emergency_barrier' };
    }
    if (this.stats.phoenixEmber && !this.phoenixEmberUsed) {
      this.phoenixEmberUsed = true;
      this.rebuild();
      return { healTo: Math.max(1, Math.floor(maxHp * 0.5)), invuln: 2, source: 'relic_phoenix_ember' };
    }
    return null;
  }

  /** field_repair: every 2 combat rooms → 1 HP (combat rooms only, 1 stack max). */
  onRoomCleared(roomType: string): number {
    this.critKillHealsThisRoom = 0; // per-room counters reset
    if (roomType !== 'combat') return 0;
    if (!this.hasPerk('perk_field_repair')) return 0;
    this.fieldRepairRooms++;
    if (this.fieldRepairRooms >= 2) {
      this.fieldRepairRooms = 0;
      return 1;
    }
    return 0;
  }

  /* ------------------- E1-b campaign act lifecycle ----------------------- */

  /**
   * Enter an act from the Sanctuary: fresh run, then apply the player-checked
   * heritage relics clamped to heritageSlots(act) (volume 1: 2, volume 2+: 3).
   * Returns the applied ids (clamped/deduped — persist THIS list to meta).
   */
  startCampaignAct(act: number, heritageIds: string[] = []): string[] {
    this.newRun();
    this.enterCampaignAct(act);
    const valid = new Set(Object.keys(RELIC_BY_ID));
    const applied = normalizeHeritageRelics(
      heritageIds.filter((id) => valid.has(id)),
      act,
    );
    for (const id of applied) this.addRelic(id);
    return applied;
  }

  /** Arm campaign context for an act; resets that act's perk nodes + snapshots (fresh attempt). */
  enterCampaignAct(act: number): void {
    this.campaignAct = act;
    const floorPrefix = `${act}-`;
    for (const key of [...this.usedCampaignFloorOffers]) if (key.startsWith(floorPrefix)) this.usedCampaignFloorOffers.delete(key);
    const bossPrefix = `${act}:`;
    for (const key of [...this.usedCampaignBossOffers]) if (key.startsWith(bossPrefix)) this.usedCampaignBossOffers.delete(key);
    for (const key of [...this.segmentSnapshots.keys()]) if (key.startsWith(bossPrefix)) this.segmentSnapshots.delete(key);
  }

  /** Lossless copy of the whole build state (stacks, consumable flags, stats). */
  snapshotBuild(): BuildSnapshot {
    return {
      relicStacks: [...this.relicStacks],
      perkStacks: [...this.perkStacks],
      emergencyBarrierUsed: this.emergencyBarrierUsed,
      phoenixEmberUsed: this.phoenixEmberUsed,
      gateArmed: this.gateArmed,
      fieldRepairRooms: this.fieldRepairRooms,
      critKillHealsThisRoom: this.critKillHealsThisRoom,
      phantomCount: this.phantomCount,
      runBags: [...this.runBags].map(([id, mods]) => [id, [...mods]] as [string, BuildModifier[]]),
      stats: structuredClone(this.stats),
    };
  }

  /** Restore a snapshot verbatim; stats are rebuilt from the restored stacks. */
  restoreBuild(snap: BuildSnapshot): void {
    this.relicStacks = new Map(snap.relicStacks);
    this.perkStacks = new Map(snap.perkStacks);
    this.emergencyBarrierUsed = snap.emergencyBarrierUsed;
    this.phoenixEmberUsed = snap.phoenixEmberUsed;
    this.gateArmed = snap.gateArmed;
    this.fieldRepairRooms = snap.fieldRepairRooms;
    this.critKillHealsThisRoom = snap.critKillHealsThisRoom;
    this.phantomCount = snap.phantomCount;
    this.runBags = new Map(snap.runBags?.map(([id, mods]) => [id, [...mods]] as [string, BuildModifier[]]) ?? []);
    this.stats = structuredClone(snap.stats);
    this.rebuild();
  }

  /** Segment start: remember the build for this act's segment retry. */
  markSegmentSnapshot(act: number, segment: 1 | 2 | 3): void {
    if (act !== this.campaignAct) return;
    this.segmentSnapshots.set(`${act}:${segment}`, this.snapshotBuild());
  }

  /**
   * In-act death → retry the segment: restore the build captured at segment
   * start and re-arm that segment's perk node (the rolled-back pick must
   * re-offer on re-entry). True when a snapshot existed.
   */
  restoreSegmentSnapshot(act: number, segment: 1 | 2 | 3): boolean {
    const snap = this.segmentSnapshots.get(`${act}:${segment}`);
    if (!snap || act !== this.campaignAct) return false;
    this.restoreBuild(snap);
    this.usedCampaignFloorOffers.delete(`${act}-${segment}`);
    return true;
  }

  /* --------------------------- perk offers ------------------------------- */

  /**
   * Exactly 8 offers per run: 6 floor transitions + 2 boss kills (docs v1.2).
   * Pool: filter full stacks, weight by owned tags, first offer guarantees a
   * defensive option (shield/util).
   */
  offerPerkChoices(source: 'floor' | 'boss', rng: () => number = Math.random): PerkOffer | null {
    const pool = PERKS.filter((p) => (this.perkStacks.get(p.id) || 0) < p.maxStacks);
    if (pool.length === 0) return null;

    // Owned tag profile (relics + perks) for the slight weighting.
    const tagWeight = new Map<string, number>();
    for (const def of RELICS)
      for (let i = 0; i < (this.relicStacks.get(def.id) || 0); i++)
        for (const tg of def.tags) tagWeight.set(tg, (tagWeight.get(tg) || 0) + 0.5);
    for (const def of PERKS)
      for (let i = 0; i < (this.perkStacks.get(def.id) || 0); i++)
        for (const tg of def.tags) tagWeight.set(tg, (tagWeight.get(tg) || 0) + 0.5);

    const weightOf = (p: PerkDef): number =>
      (p.weight || 1) + p.tags.reduce((a, tg) => a + (tagWeight.get(tg) || 0), 0);

    const picked: Array<PerkDef & { currentStacks: number }> = [];
    const rest = [...pool];
    while (picked.length < 3 && rest.length > 0) {
      const total = rest.reduce((a, p) => a + weightOf(p), 0);
      let roll = rng() * total;
      let idx = 0;
      for (; idx < rest.length; idx++) {
        roll -= weightOf(rest[idx]);
        if (roll <= 0) break;
      }
      idx = Math.min(idx, rest.length - 1);
      const def = rest[idx];
      picked.push({ ...def, currentStacks: this.perkStacks.get(def.id) || 0 });
      rest.splice(idx, 1);
    }

    // First offer of the run: guarantee ≥1 defensive/sustain option.
    if (this.perkCount() === 0 && !picked.some((p) => p.tags.includes('shield') || p.tags.includes('util'))) {
      const defensive = pool.filter(
        (p) => (p.tags.includes('shield') || p.tags.includes('util')) && !picked.some((q) => q.id === p.id),
      );
      if (defensive.length > 0) {
        const swap = defensive[Math.floor(rng() * defensive.length)];
        picked[picked.length - 1] = { ...swap, currentStacks: this.perkStacks.get(swap.id) || 0 };
      }
    }

    this.lastOffer = { choices: picked, source, rerollsLeft: this.bonusPerkRerolls };
    return this.lastOffer;
  }

  /**
   * V1-A: spend a shrine-echo bonus reroll — re-rolls the CURRENT offer's
   * choices in place (same source/node, one fewer reroll left).
   */
  rerollCurrentOffer(rng: () => number = Math.random): PerkOffer | null {
    if (!this.lastOffer || this.bonusPerkRerolls <= 0) return null;
    this.consumeBonusPerkReroll();
    const source = this.lastOffer.source;
    const fresh = this.offerPerkChoices(source, rng);
    return fresh ? { ...fresh, rerollsLeft: this.bonusPerkRerolls } : null;
  }

  pickPerk(id: string): PerkPickResult {
    const shieldRefill = this.lastOffer?.source === 'boss' ? 1 : 0;
    const ok = this.addPerk(id);
    this.lastOffer = null;
    // Release the 'perk' pause pushed when the offer was emitted.
    this.pauseHooks?.requirePause(false);
    return { ok, shieldRefill: ok ? shieldRefill : 0 };
  }

  addPerk(id: string): boolean {
    const def = PERK_BY_ID[id];
    if (!def) return false;
    const cur = this.perkStacks.get(id) || 0;
    if (cur >= def.maxStacks) return false;
    this.perkStacks.set(id, cur + 1);
    this.rebuild();
    return true;
  }

  /* ------------------------ bus wiring (optional) ------------------------ */

  /**
   * Same pattern as StoryManager.bindBus: listens for floor/boss/story events
   * and emits 'perk:offer' + pause hooks. Story and Perk are mutually
   * exclusive — offers due during a script are deferred to story:ended.
   */
  bindBus(
    bus: TypedEventBus<GameEventMap>,
    hooks: { requirePause(pause: boolean): void },
  ): () => void {
    this.unbindBus();
    this.pauseHooks = hooks;
    const offs: Array<() => void> = [];

    const maybeOffer = (source: 'floor' | 'boss', key: string, used: Set<string>): void => {
      if (used.has(key)) return;
      used.add(key);
      const fire = (): void => {
        const offer = this.offerPerkChoices(source);
        if (!offer) return;
        this.deferredOffer = null;
        bus.emit('perk:offer', offer);
        hooks.requirePause(true);
      };
      if (this.storyActive) {
        this.deferredOffer = fire; // fired on story:ended
      } else {
        fire();
      }
    };

    /* E1-b: campaign nodes are DERIVED from ActFloorConfig via
     * campaignPerkSchedule(act) — segments 2/3 entries + the act's boss node
     * (act boss or hidden boss). One offer per node per attempt; re-entering
     * the act (campaign:act_entered) re-arms them. */
    const campaignOffer = (source: 'floor' | 'boss', key: string, used: Set<string>): void => {
      if (this.campaignAct === 0) return; // not in a campaign act
      const schedule = campaignPerkSchedule(this.campaignAct);
      const allowed = source === 'floor' ? schedule.floorKeys : schedule.bossKeys;
      if (!allowed.includes(key)) return;
      maybeOffer(source, key, used);
    };

    offs.push(
      bus.on('floor:entered', (p) => {
        if (FLOOR_PERK_OFFERS.has(p.floorId)) maybeOffer('floor', p.floorId, this.usedFloorOffers);
      }),
    );
    offs.push(
      bus.on('boss:defeated', (p) => {
        if (BOSS_PERK_OFFERS.has(p.bossKey)) maybeOffer('boss', p.bossKey, this.usedBossOffers);
      }),
    );
    offs.push(bus.on('campaign:act_entered', (p) => this.enterCampaignAct(p.act)));
    offs.push(
      bus.on('campaign:segment_entered', (p) => {
        if (p.segment >= 2) campaignOffer('floor', `${p.act}-${p.segment}`, this.usedCampaignFloorOffers);
      }),
    );
    offs.push(
      bus.on('campaign:boss_defeated', (p) => {
        if (p.act === this.campaignAct && p.bossKey === actBossKey(p.act))
          campaignOffer('boss', `${p.act}:${p.bossKey}`, this.usedCampaignBossOffers);
      }),
    );
    offs.push(bus.on('story:started', () => (this.storyActive = true)));
    offs.push(
      bus.on('story:ended', () => {
        this.storyActive = false;
        const fire = this.deferredOffer;
        this.deferredOffer = null;
        fire?.();
      }),
    );
    // A run ending with an open offer (edge case) must not leave the game paused.
    offs.push(
      bus.on('run:ended', () => {
        if (this.lastOffer || this.deferredOffer) {
          this.lastOffer = null;
          this.deferredOffer = null;
          hooks.requirePause(false);
        }
      }),
    );

    this.busBindings = offs;
    return () => this.unbindBus();
  }

  unbindBus(): void {
    for (const off of this.busBindings) off();
    this.busBindings = [];
    this.pauseHooks = null;
  }

  /* ------------------------------ HUD data ------------------------------- */

  listRelics(lang: LanguageCode): RelicBarEntry[] {
    const out: RelicBarEntry[] = [];
    for (const def of RELICS) {
      const s = this.relicStacks.get(def.id) || 0;
      if (s > 0) {
        const loc = lang === 'zh' ? 'zh' : 'en';
        out.push({
          id: def.id,
          name: def.name[loc],
          desc: def.desc[loc],
          rarity: def.rarity,
          tag: def.tags[0],
          stacks: s,
        });
      }
    }
    return out;
  }
}
