/**
 * IRONCRYPT — boss catalog pattern runner (E2-a).
 *
 * Generic interpreter for `BossPatternStep` tables (bossCatalog.ts). The
 * engine provides a narrow host (bullet/summon/player primitives) and keeps
 * a per-boss `BossPatternRuntime`; NO per-boss branches live in the engine.
 * Pure logic apart from the host calls — unit-testable with a mock host.
 */

import type { BossCatalogEntry, BossPatternStep, BossProjKind } from './bossCatalog';
import { BOSS_STEP_GAP_SEC, bossPhaseAt } from './bossCatalog';

/** V1-Playtest-Fix: 进攻步骤前的地面预警时长（红金色预警圈 + 路径线）。 */
export const BOSS_TELEGRAPH_SEC = 0.45;

/** 进攻型步骤（需要地面预警圈/路径线的步骤）。 */
function isOffensiveStep(step: BossPatternStep): boolean {
  return (
    step.kind === 'charge' ||
    step.kind === 'ring' ||
    step.kind === 'wall' ||
    step.kind === 'aimed' ||
    step.kind === 'spiral'
  );
}

export interface BossPatternActor {
  id: number;
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
}

export interface BossPatternRuntime {
  phaseIdx: number;
  stepIdx: number;
  /** countdown to the next step execution */
  timer: number;
  /** spiral emission clock */
  spiralElapsed: number;
  spiralAngle: number;
  spiralTick: number;
  /** charge time left (>0 = charging) */
  chargeLeft: number;
  chargeVx: number;
  chargeVy: number;
  chargeDamage: number;
  /**
   * V1-Playtest-Fix: 攻击前预警窗口已开启（下一步是进攻步骤且已广播
   * `onTelegraph`；窗口结束后才真正执行该步骤）。不提供 `onTelegraph`
   * 的 host（旧测试 / 无 UI 路径）完全不走这条分支，行为与旧版一致。
   */
  telegraphPending: boolean;
}

export function initBossPatternRuntime(): BossPatternRuntime {
  return { phaseIdx: 0, stepIdx: 0, timer: 0.6, spiralElapsed: 0, spiralAngle: 0, spiralTick: 0, chargeLeft: 0, chargeVx: 0, chargeVy: 0, chargeDamage: 0, telegraphPending: false };
}

export interface BossPatternHost {
  boss(): BossPatternActor;
  playerPos(): { x: number; y: number };
  playerRadius(): number;
  spawnBullet(
    x: number,
    y: number,
    angle: number,
    speed: number,
    damage: number,
    color: string,
    radius: number,
    kind?: BossProjKind,
  ): void;
  summon(type: string, x: number, y: number): void;
  damagePlayer(amount: number): void;
  /** Enrage/phase-change juice hook (optional). */
  onPhaseChange?(phaseIdx: number): void;
  /**
   * V1-Playtest-Fix: 进攻步骤（charge/ring/wall/aimed/spiral）执行前
   * `BOSS_TELEGRAPH_SEC` 秒地面预警广播（可选——不提供则行为不变）。
   * 引擎据此画红金色预警圈 + 路径指示线。
   */
  onTelegraph?(step: BossPatternStep, sec: number): void;
}

/** Map catalog proj ids to engine bullet radius/colors defaults. */
function bulletRadius(kind: BossProjKind | undefined): number {
  switch (kind) {
    case 'needle':
      return 4;
    case 'ice':
      return 6;
    default:
      return 5;
  }
}

/**
 * Advance one catalog boss's patterns by dt. Handles phase transitions
 * (hp-fraction based) and executes step primitives in order, looping.
 */
export function runBossPatterns(
  entry: BossCatalogEntry,
  dt: number,
  rt: BossPatternRuntime,
  host: BossPatternHost,
): void {
  const boss = host.boss();
  if (boss.hp <= 0) return;

  /* ---- phase tracking ---- */
  const hpPct = boss.hp / Math.max(1, boss.maxHp);
  const phase = bossPhaseAt(entry, hpPct);
  const phaseIdx = entry.phases.indexOf(phase);
  if (phaseIdx !== rt.phaseIdx) {
    rt.phaseIdx = phaseIdx;
    rt.stepIdx = 0;
    rt.timer = 0.35;
    rt.spiralElapsed = 0;
    host.onPhaseChange?.(phaseIdx);
  }
  const steps = phase.patterns;
  if (steps.length === 0) return;

  /* ---- charge movement/contact ---- */
  if (rt.chargeLeft > 0) {
    rt.chargeLeft -= dt;
    boss.x += rt.chargeVx * dt;
    boss.y += rt.chargeVy * dt;
    const p = host.playerPos();
    const d = Math.hypot(p.x - boss.x, p.y - boss.y);
    if (d <= boss.radius + host.playerRadius() + 4) {
      host.damagePlayer(rt.chargeDamage);
      rt.chargeLeft = 0; // spent on hit
    }
    if (rt.chargeLeft <= 0) rt.timer = 0.5;
    return;
  }

  rt.timer -= dt;
  if (rt.timer > 0) return;

  const step = steps[rt.stepIdx % steps.length];

  // V1-Playtest-Fix: 进攻步骤先广播 0.45s 地面预警（可选 hook），窗口
  // 结束后才真正执行——玩家看得见预警圈/路径线再躲。host 未提供
  // `onTelegraph` 时完全不走这条分支（行为与旧版一致）。
  if (host.onTelegraph && isOffensiveStep(step) && !rt.telegraphPending) {
    rt.telegraphPending = true;
    rt.timer = BOSS_TELEGRAPH_SEC;
    host.onTelegraph(step, BOSS_TELEGRAPH_SEC);
    return;
  }
  rt.telegraphPending = false;
  rt.stepIdx += 1;

  const angleToPlayer = () => Math.atan2(host.playerPos().y - boss.y, host.playerPos().x - boss.x);

  switch (step.kind) {
    case 'pause':
      rt.timer = step.sec;
      break;

    case 'ring': {
      const base = angleToPlayer();
      for (let i = 0; i < step.count; i++) {
        const ang = base + (i * Math.PI * 2) / step.count;
        host.spawnBullet(boss.x, boss.y, ang, step.speed, step.damage, step.color ?? '#f59e0b', bulletRadius(step.proj), step.proj);
      }
      rt.timer = BOSS_STEP_GAP_SEC;
      break;
    }

    case 'aimed': {
      const base = angleToPlayer();
      const spread = (step.spreadDeg * Math.PI) / 180;
      for (let i = 0; i < step.count; i++) {
        const t = step.count === 1 ? 0.5 : i / (step.count - 1);
        host.spawnBullet(boss.x, boss.y, base - spread / 2 + spread * t, step.speed, step.damage, step.color ?? '#ef4444', bulletRadius(step.proj), step.proj);
      }
      rt.timer = BOSS_STEP_GAP_SEC;
      break;
    }

    case 'spiral': {
      // Emit one volley now; the runtime keeps rotating until durationSec elapses.
      rt.spiralElapsed += BOSS_STEP_GAP_SEC;
      rt.spiralAngle += step.spinRad ?? 1.9;
      for (let s = 0; s < step.streams; s++) {
        const ang = rt.spiralAngle + (s * Math.PI * 2) / step.streams;
        host.spawnBullet(boss.x, boss.y, ang, step.speed, step.damage, step.color ?? '#c084fc', bulletRadius(step.proj), step.proj);
      }
      if (rt.spiralElapsed < step.durationSec) {
        rt.stepIdx -= 1; // stay on the spiral step
        rt.timer = 0.12;
      } else {
        rt.spiralElapsed = 0;
        rt.timer = BOSS_STEP_GAP_SEC;
      }
      break;
    }

    case 'wall': {
      const base = angleToPlayer();
      // Wall perpendicular to the player direction, centered on the boss,
      // one gap at gapIndex.
      const px = Math.cos(base + Math.PI / 2);
      const py = Math.sin(base + Math.PI / 2);
      const spacing = 34;
      const offset = ((step.count - 1) / 2) * spacing;
      const forward = 40;
      for (let i = 0; i < step.count; i++) {
        if (i === step.gapIndex) continue;
        const bx = boss.x + px * (i * spacing - offset) + Math.cos(base) * forward;
        const by = boss.y + py * (i * spacing - offset) + Math.sin(base) * forward;
        host.spawnBullet(bx, by, base + Math.PI, step.speed, step.damage, step.color ?? '#94a3b8', bulletRadius(step.proj), step.proj);
      }
      rt.timer = BOSS_STEP_GAP_SEC + 0.25;
      break;
    }

    case 'summon': {
      for (let i = 0; i < step.count; i++) {
        const ang = Math.random() * Math.PI * 2;
        host.summon(step.enemy, boss.x + Math.cos(ang) * 70, boss.y + Math.sin(ang) * 70);
      }
      rt.timer = BOSS_STEP_GAP_SEC + 0.35;
      break;
    }

    case 'charge': {
      const base = angleToPlayer();
      rt.chargeVx = Math.cos(base) * step.speed;
      rt.chargeVy = Math.sin(base) * step.speed;
      rt.chargeDamage = step.damage;
      rt.chargeLeft = 0.55;
      break;
    }
  }
}
