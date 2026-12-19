/**
 * IRONCRYPT — M5-B: ActFloorConfig.envModifier 的真实机制（纯模块）。
 *
 * 卷二霜窟段 2/3：间歇寒潮（周期性微减速）+ 冰雾视觉粒子；
 * 卷三黑曜堡段 2/3：余烬灼地（预警圈 → 灼烧伤害循环）。
 * 卷一（envModifier: false）永远解析为 null —— 零行为改动。
 *
 * 设计约束（与 buildManager / actMachine 同风格）：
 *   - 纯函数 + 确定性：同一 elapsedMs / seed 永远得到同一结果，测试无需引擎；
 *   - 引擎侧只做消费（engine.loadCampaignSegment 落地、update/render 读取），
 *     机制数值与相位计算全部收敛在本模块，便于平衡与回归。
 */

import type { VolumeId } from '../campaign/actMachine';

export type EnvModifierKind = 'frost_chill' | 'ember_ground';

export interface EnvModifierDef {
  kind: EnvModifierKind;
  /** Which campaign volume the modifier belongs to. */
  volume: Exclude<VolumeId, 'catacombs'>;
  /* ---- frost_chill：间歇寒潮 ---- */
  /** 寒潮激活期玩家/敌人速度乘数（微减速，不做硬控）。 */
  surgeSlowMult: number;
  /** 寒潮激活时长（ms）。 */
  surgeActiveMs: number;
  /** 寒潮间歇时长（ms）。 */
  surgeLullMs: number;
  /** 寒潮激活期冰雾粒子生成速率（粒/秒）。 */
  mistParticlesPerSecond: number;
  /* ---- ember_ground：余烬灼地 ---- */
  /** 预警圈时长（ms）：只渲染不伤害。 */
  emberTelegraphMs: number;
  /** 灼烧窗口时长（ms）：圈内持续掉血。 */
  emberBurnMs: number;
  /** 每个灼烧 tick 的接触伤害。 */
  emberTickDamage: number;
  /** 灼烧 tick 间隔（ms）。 */
  emberTickIntervalMs: number;
  /** 每间战斗房生成的灼地数。 */
  zonesPerRoom: number;
  /** 灼地半径（世界单位）。 */
  zoneRadius: number;
}

/** 卷二霜窟段 2/3 —— 间歇寒潮：2s 激活（×0.82 微减速）/ 4s 间歇。 */
export const FROST_CHILL_DEF: EnvModifierDef = {
  kind: 'frost_chill',
  volume: 'frost',
  surgeSlowMult: 0.82,
  surgeActiveMs: 2000,
  surgeLullMs: 4000,
  mistParticlesPerSecond: 9,
  emberTelegraphMs: 0,
  emberBurnMs: 0,
  emberTickDamage: 0,
  emberTickIntervalMs: 0,
  zonesPerRoom: 0,
  zoneRadius: 0,
};

/** 卷三黑曜堡段 2/3 —— 余烬灼地：1.6s 预警 → 1.4s 灼烧（0.45s/tick，1 点）。 */
export const EMBER_GROUND_DEF: EnvModifierDef = {
  kind: 'ember_ground',
  volume: 'citadel',
  surgeSlowMult: 1,
  surgeActiveMs: 0,
  surgeLullMs: 0,
  mistParticlesPerSecond: 0,
  emberTelegraphMs: 1600,
  emberBurnMs: 1400,
  emberTickDamage: 1,
  emberTickIntervalMs: 450,
  zonesPerRoom: 2,
  zoneRadius: 44,
};

/** 完整灼地循环 = 预警 + 灼烧（秒，供 HazardZone.maxTimer 使用）。 */
export function emberCycleSec(def: EnvModifierDef = EMBER_GROUND_DEF): number {
  return (def.emberTelegraphMs + def.emberBurnMs) / 1000;
}

/**
 * ActFloorConfig.envModifier → 本幕本段的环境词条（无词条 → null）。
 *
 * 规则（与 VOLUME_FLOOR_CFG 的 envModifier 布尔一一对应）：
 *   - flag false（卷一全部 + 卷二/三段 1）→ 永远 null；
 *   - frost 段 2/3 → frost_chill；
 *   - citadel 段 2/3 → ember_ground。
 */
export function resolveEnvModifier(
  volume: VolumeId | undefined,
  segment: number | undefined,
  envModifierFlag: boolean | undefined,
): EnvModifierDef | null {
  if (!envModifierFlag) return null;
  if (segment !== 2 && segment !== 3) return null;
  if (volume === 'frost') return FROST_CHILL_DEF;
  if (volume === 'citadel') return EMBER_GROUND_DEF;
  return null;
}

export type FrostSurgeState = {
  /** true = 寒潮激活期（微减速 + 冰雾粒子）；false = 间歇期。 */
  surging: boolean;
  /** 本帧速度乘数（激活期 surgeSlowMult，间歇期 1）。 */
  speedMult: number;
  /** 激活期进度 0..1（间歇期为 0），供 HUD/渲染插值。 */
  progress: number;
};

/**
 * 寒潮相位机：以 floor 进入后的 elapsedMs 为时钟的确定性循环。
 * 负数 / 超大值都安全（先取模再映射）。
 */
export function frostSurgeAt(
  elapsedMs: number,
  def: EnvModifierDef = FROST_CHILL_DEF,
): FrostSurgeState {
  const cycle = Math.max(1, def.surgeActiveMs + def.surgeLullMs);
  const t = ((Math.round(elapsedMs) % cycle) + cycle) % cycle;
  const surging = t < def.surgeActiveMs;
  return {
    surging,
    speedMult: surging ? def.surgeSlowMult : 1,
    progress: surging ? t / def.surgeActiveMs : 0,
  };
}

export type EmberPhase = {
  phase: 'telegraph' | 'burn';
  /** 相位内进度 0..1。 */
  progress: number;
  /** 灼烧窗口内 true（伤害只在 true 的 tick 结算）。 */
  damaging: boolean;
};

/**
 * 灼地相位：HazardZone.timer 从满周期向下倒数（秒）。
 * timer > burnSec → telegraph（预警圈，不伤害）；否则 burn（灼烧，可伤害）。
 */
export function emberPhaseFromTimer(
  timerSec: number,
  def: EnvModifierDef = EMBER_GROUND_DEF,
): EmberPhase {
  const cycle = emberCycleSec(def);
  const burnSec = def.emberBurnMs / 1000;
  const t = Math.min(cycle, Math.max(0, timerSec));
  if (t > burnSec) {
    const elapsed = cycle - t;
    return { phase: 'telegraph', progress: elapsed / Math.max(1e-6, def.emberTelegraphMs / 1000), damaging: false };
  }
  return { phase: 'burn', progress: burnSec > 0 ? 1 - t / burnSec : 1, damaging: def.emberBurnMs > 0 };
}

/* ------------------------------------------------------------------ */
/* 灼地布局：确定性伪随机（mulberry32），同 seed 永远同布局              */
/* ------------------------------------------------------------------ */

export interface EmberZoneSpot {
  x: number;
  y: number;
  radius: number;
  /** 相位偏移（秒）：相邻灼地错峰点火，避免整房同烧。 */
  phaseOffsetSec: number;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 一间战斗房的灼地布局：spot 均匀散在房内（含 margin 内缩），
 * 同一 (seed, room) 永远得到同一组点位（确定性回归友好）。
 */
export function emberZoneLayout(
  seed: number,
  room: { x: number; y: number; w: number; h: number },
  def: EnvModifierDef = EMBER_GROUND_DEF,
): EmberZoneSpot[] {
  const rand = mulberry32(seed >>> 0);
  const margin = def.zoneRadius + 14;
  const minX = room.x + margin;
  const maxX = room.x + room.w - margin;
  const minY = room.y + margin;
  const maxY = room.y + room.h - margin;
  const spots: EmberZoneSpot[] = [];
  for (let i = 0; i < def.zonesPerRoom; i++) {
    const x = minX < maxX ? minX + rand() * (maxX - minX) : room.x + room.w / 2;
    const y = minY < maxY ? minY + rand() * (maxY - minY) : room.y + room.h / 2;
    spots.push({
      x: Math.round(x),
      y: Math.round(y),
      radius: def.zoneRadius,
      phaseOffsetSec: Math.round(rand() * emberCycleSec(def) * 10) / 10,
    });
  }
  return spots;
}
