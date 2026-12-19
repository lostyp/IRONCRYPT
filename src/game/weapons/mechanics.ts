/**
 * IRONCRYPT — weapon mechanics framework (M3-A).
 *
 * The 10 new weapons (docs/M3_CONTENT_DESIGN.md §2) each carry a `mechanic`
 * key. This module keeps the per-run runtime STATE and pure decisions; the
 * engine calls into it at the existing fire/hit/kill/wall mount points and
 * implements the listed effects with its own services (damageEnemy, hazards,
 * projectiles, soul-fire summon). Zero DOM dependency.
 *
 * M3-A mechanics in scope:
 *   thunder_halberd      chain_lightning (every 3rd melee hit → chain 3 × 60%)
 *   cinderflask_launcher burn_pool (rocket land → 4s burning pool, 8 dmg / 0.5s)
 *   frost_nova_shard     frost_stack (3 hits on same target → freeze 1.2s)
 *   ricochet_chakram     ricochet (walls ×4, 80% dmg per bounce)
 *   spirit_whistle       spirit_on_kill (kill → 6s spirit summon)
 *   bloodletter_whip     crit_kill_heal (crit kill → +1 HP, 2 per room)
 *   gravity_censer       gravity_well (pull 90px 1.5s → explode 60 / 120px)
 *   obsidian_fan         crit_extra_projectile (crit → +1 free projectile)
 *   echo_longbow         charge_pierce (hold 0.6s → piercing beam; kill → boom)
 *   solar_thurible       orbit_shots (3 orbit flames 5s; +8% damage while up)
 */

export type WeaponMechanicKey =
  | 'chain_lightning'
  | 'burn_pool'
  | 'frost_stack'
  | 'ricochet'
  | 'spirit_on_kill'
  | 'crit_kill_heal'
  | 'gravity_well'
  | 'crit_extra_projectile'
  | 'charge_pierce'
  | 'orbit_shots';

export const WEAPON_MECHANICS: Record<string, WeaponMechanicKey> = {
  thunder_halberd: 'chain_lightning',
  cinderflask_launcher: 'burn_pool',
  frost_nova_shard: 'frost_stack',
  ricochet_chakram: 'ricochet',
  spirit_whistle: 'spirit_on_kill',
  bloodletter_whip: 'crit_kill_heal',
  gravity_censer: 'gravity_well',
  obsidian_fan: 'crit_extra_projectile',
  echo_longbow: 'charge_pierce',
  solar_thurible: 'orbit_shots',
};

export interface BurnPoolState {
  x: number;
  y: number;
  t: number;
  duration: number;
  radius: number;
  tickTimer: number;
  tick: number;
  dps: number;
}

export interface GravityWellState {
  x: number;
  y: number;
  t: number; // elapsed
  duration: number; // pull phase length
  radius: number;
  explodeDamage: number;
  explodeRadius: number;
}

const CHAIN_EVERY = 3;
const CHAIN_TARGETS = 3;
const FROZEN_HITS = 3;

export class WeaponMechanics {
  private meleeHitCount = 0; // thunder_halberd chain counter (per run, resets on swap? per doc: 3rd hit)
  private frostHits = new Map<number, number>(); // enemyId → hits with frost_nova_shard
  private chakramBounces = new Map<number, number>(); // projectileId → bounces
  private whipRoomHeals = 0; // bloodletter_whip per-room heal count
  private chargeT = 0; // echo_longbow hold time (s)
  private chargeArmed = false;
  wells: GravityWellState[] = [];
  burnPools: BurnPoolState[] = [];
  orbitTimer = 0; // solar_thurible flame lifetime remaining
  orbitDamageMult = 0; // +8% while flames active

  reset(): void {
    this.meleeHitCount = 0;
    this.frostHits.clear();
    this.chakramBounces.clear();
    this.whipRoomHeals = 0;
    this.chargeT = 0;
    this.chargeArmed = false;
    this.wells = [];
    this.orbitTimer = 0;
    this.orbitDamageMult = 0;
  }

  onRoomEnter(): void {
    this.whipRoomHeals = 0; // per-room counters reset
  }

  /* ------------------------- thunder_halberd ------------------------------ */

  /** Called per melee hit. Returns targets to chain when the 3rd hit lands. */
  meleeHitForChain(weaponId: string): { chain: boolean; targets: number; dmgPct: number } {
    if (WEAPON_MECHANICS[weaponId] !== 'chain_lightning') return { chain: false, targets: 0, dmgPct: 0 };
    this.meleeHitCount++;
    if (this.meleeHitCount % CHAIN_EVERY === 0) {
      return { chain: true, targets: CHAIN_TARGETS, dmgPct: 0.6 };
    }
    return { chain: false, targets: 0, dmgPct: 0 };
  }

  /* ------------------------ cinderflask_launcher -------------------------- */

  rocketImpactEffect(weaponId: string): 'burn_pool' | 'gravity_well' | null {
    const key = WEAPON_MECHANICS[weaponId];
    if (key === 'burn_pool') return 'burn_pool';
    if (key === 'gravity_well') return 'gravity_well';
    return null;
  }

  spawnBurnPool(x: number, y: number): void {
    // cinderflask_launcher: 4s burning pool, 8 dmg every 0.5s, blocks the path
    this.burnPools.push({ x, y, t: 0, duration: 4, radius: 70, tickTimer: 0, tick: 0.5, dps: 8 });
  }

  spawnGravityWell(x: number, y: number): void {
    // gravity_censer: pull 1.5s within 90px, then explode 60 dmg / 120px
    this.wells.push({
      x,
      y,
      t: 0,
      duration: 1.5,
      radius: 90,
      explodeDamage: 60,
      explodeRadius: 120,
    });
  }

  /** Advance wells; returns wells whose pull phase just ended (explode now). */
  updateWells(
    dt: number,
    pullEnemy: (x: number, y: number, radius: number) => void,
  ): GravityWellState[] {
    const exploded: GravityWellState[] = [];
    for (const w of this.wells) {
      w.t += dt;
      if (w.t < w.duration) pullEnemy(w.x, w.y, w.radius);
    }
    this.wells = this.wells.filter((w) => {
      if (w.t >= w.duration) {
        exploded.push(w);
        return false;
      }
      return true;
    });
    return exploded;
  }

  /* -------------------------- frost_nova_shard ---------------------------- */

  /** Called per projectile hit on an enemy. Returns true on the 3rd stack (freeze). */
  frostHit(weaponId: string, enemyId: number): { freeze: boolean } {
    if (WEAPON_MECHANICS[weaponId] !== 'frost_stack') return { freeze: false };
    const n = (this.frostHits.get(enemyId) || 0) + 1;
    this.frostHits.set(enemyId, n);
    if (n >= FROZEN_HITS) {
      this.frostHits.set(enemyId, 0);
      return { freeze: true };
    }
    return { freeze: false };
  }

  /* --------------------------- ricochet_chakram --------------------------- */

  /** Wall hit: keep bouncing up to 4 times at 80% damage. */
  wallBounce(weaponId: string, projectileId: number): { keep: boolean; dmgMul: number } {
    if (WEAPON_MECHANICS[weaponId] !== 'ricochet') return { keep: false, dmgMul: 1 };
    const n = this.chakramBounces.get(projectileId) || 0;
    if (n >= 4) return { keep: false, dmgMul: 1 };
    this.chakramBounces.set(projectileId, n + 1);
    return { keep: true, dmgMul: 0.8 };
  }

  /** Advance burning pools; returns tick damage events at (x, y). */
  updateBurnPools(dt: number, hitEnemiesAt: (x: number, y: number, radius: number, dmg: number) => void): void {
    for (const pool of this.burnPools) {
      pool.t += dt;
      pool.tickTimer += dt;
      if (pool.tickTimer >= pool.tick) {
        pool.tickTimer -= pool.tick;
        hitEnemiesAt(pool.x, pool.y, pool.radius, pool.dps);
      }
    }
    this.burnPools = this.burnPools.filter((p) => p.t < p.duration);
  }

  /* --------------------------- spirit_whistle ----------------------------- */

  killEffect(weaponId: string): 'spirit_summon' | null {
    return WEAPON_MECHANICS[weaponId] === 'spirit_on_kill' ? 'spirit_summon' : null;
  }

  /* -------------------------- bloodletter_whip ---------------------------- */

  /** Crit kill: +1 HP up to 2 per room. */
  critKillHeal(weaponId: string): number {
    if (WEAPON_MECHANICS[weaponId] !== 'crit_kill_heal') return 0;
    if (this.whipRoomHeals >= 2) return 0;
    this.whipRoomHeals++;
    return 1;
  }

  /* ---------------------------- obsidian_fan ------------------------------ */

  /** Crit on a spread fan: +1 free projectile. */
  critExtraProjectile(weaponId: string, crit: boolean): boolean {
    return WEAPON_MECHANICS[weaponId] === 'crit_extra_projectile' && crit;
  }

  /* ----------------------------- echo_longbow ----------------------------- */

  /** Track hold time while mouseDown; returns true when fully charged. */
  chargeUpdate(weaponId: string, holding: boolean, dt: number): boolean {
    if (WEAPON_MECHANICS[weaponId] !== 'charge_pierce') return false;
    if (holding) {
      this.chargeT += dt;
      if (this.chargeT >= 0.6) this.chargeArmed = true;
    } else {
      const fire = this.chargeArmed;
      this.chargeT = 0;
      this.chargeArmed = false;
      return fire;
    }
    return false;
  }

  /* ---------------------------- solar_thurible ---------------------------- */

  /** On fire: activate 3 orbit flames for 5s (+8% damage while active). */
  orbitActivate(weaponId: string): { active: boolean; duration: number; dmgBonus: number } {
    if (WEAPON_MECHANICS[weaponId] !== 'orbit_shots') return { active: false, duration: 0, dmgBonus: 0 };
    this.orbitTimer = 5;
    this.orbitDamageMult = 0.08;
    return { active: true, duration: 5, dmgBonus: 0.08 };
  }

  updateOrbit(dt: number): { active: boolean } {
    if (this.orbitTimer > 0) {
      this.orbitTimer -= dt;
      if (this.orbitTimer <= 0) {
        this.orbitTimer = 0;
        this.orbitDamageMult = 0;
      }
    }
    return { active: this.orbitTimer > 0 };
  }

  /* ------------------------------ integration ----------------------------- */

  /** Damage multiplier from active orbit flames (folded into fire calc). */
  activeDamageMult(): number {
    return 1 + this.orbitDamageMult;
  }
}

export const weaponMechanics = new WeaponMechanics();
