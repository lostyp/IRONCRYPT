/**
 * IRONCRYPT — entity-class render helpers (E2-a).
 *
 * Canvas-only drawing used by the engine's render loop (thin mount points):
 *  - elites: rotating rune ring underfoot + gold-framed HP bar + ★ nameplate;
 *  - npcs: head bubble ('!' near player / '…' idle).
 * Pure canvas math, no engine state.
 */

import type { EnemyEntity } from '../types';

/* --------------------------------- elites -------------------------------- */

/** Rotating rune ring under an elite's feet. */
export function drawEliteRuneRing(ctx: CanvasRenderingContext2D, e: EnemyEntity, worldTime: number): void {
  const r = e.radius * 1.5;
  const y = e.y + e.radius * 0.55;
  ctx.save();
  ctx.globalAlpha = 0.75;
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(e.x, y, r, r * 0.42, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Rotating rune ticks (4 marks)
  const rot = worldTime * 1.6;
  for (let i = 0; i < 4; i++) {
    const ang = rot + (i * Math.PI) / 2;
    const px = e.x + Math.cos(ang) * r;
    const py = y + Math.sin(ang) * r * 0.42;
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
  }
  ctx.restore();
}

/** Gold-framed HP bar for elites (called instead of the plain red bar). */
export function drawEliteHpBar(ctx: CanvasRenderingContext2D, e: EnemyEntity, screenScale: number): void {
  const bw = Math.max(30, e.radius * 2.4 * screenScale);
  const bh = 5;
  const bx = e.x - bw / 2;
  const by = e.y - e.radius * e.scaleMult! - 14;
  const pct = Math.max(0, e.hp / e.maxHp);

  ctx.save();
  // gold frame
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(bx, by, bw * pct, bh);
  // shine
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(bx, by, bw * pct, 1.5);
  ctx.restore();
}

/** ★ nameplate above an elite. */
export function drawEliteNameplate(ctx: CanvasRenderingContext2D, e: EnemyEntity): void {
  // e.name may already carry the star prefix (engine eliteNameplate at spawn).
  const label = e.name.startsWith('★ ') ? e.name : `★ ${e.name}`;
  ctx.save();
  ctx.font = '600 10px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  const w = ctx.measureText(label).width + 10;
  ctx.fillRect(e.x - w / 2, e.y - e.radius * e.scaleMult! - 30, w, 14);
  ctx.fillStyle = '#fbbf24';
  ctx.fillText(label, e.x, e.y - e.radius * e.scaleMult! - 20);
  ctx.restore();
}

/* ---------------------------------- npcs --------------------------------- */

/** Head bubble for story npcs: '!' prompt near player, '…' idle. */
export function drawNpcBubble(ctx: CanvasRenderingContext2D, e: EnemyEntity, worldTime: number): void {
  if (!e.bubble) return;
  const bob = Math.sin(worldTime * 3 + e.id) * 2.5;
  const bx = e.x;
  const by = e.y - e.radius - 26 + bob;
  const label = e.bubble;

  ctx.save();
  ctx.font = '700 13px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'center';
  const w = Math.max(18, ctx.measureText(label).width + 12);
  // bubble
  ctx.fillStyle = label === '!' ? '#fde047' : 'rgba(15,23,42,0.85)';
  ctx.strokeStyle = label === '!' ? '#92400e' : '#94a3b8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(bx - w / 2, by - 12, w, 18, 5);
  ctx.fill();
  ctx.stroke();
  // tail
  ctx.beginPath();
  ctx.moveTo(bx - 4, by + 6);
  ctx.lineTo(bx + 4, by + 6);
  ctx.lineTo(bx, by + 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = label === '!' ? '#78350f' : '#cbd5e1';
  ctx.fillText(label, bx, by + 2);
  ctx.restore();
}

/* ----------------------------------------------------------------------- */
/* V1-Playtest-Fix: BOSS 专属视觉层（压迫感重塑）                            */
/* ----------------------------------------------------------------------- */

/**
 * Boss 脚下旋转魔法符文法阵（catalog.accentColor）+ 双层脉冲光环。
 * `pulseBoost > 0`（转阶段窗口）时脉冲加速加亮。
 */
export function drawBossRuneCircle(
  ctx: CanvasRenderingContext2D,
  e: EnemyEntity,
  worldTime: number,
  accent: string,
  pulseBoost = 0,
): void {
  const y = e.y + e.radius * 0.5;
  const speed = 1.5 + pulseBoost * 2.4;
  const alpha = 0.62 + pulseBoost * 0.3;
  ctx.save();

  // 双层脉冲光环（外圈呼吸 / 内圈反向）
  const pulse = 0.5 + 0.5 * Math.sin(worldTime * (3 + pulseBoost * 5) * Math.PI);
  for (let layer = 0; layer < 2; layer++) {
    const lr = e.radius * (1.35 + layer * 0.45) + pulse * (6 + pulseBoost * 10);
    ctx.globalAlpha = alpha * (layer === 0 ? 0.55 : 0.32) + pulseBoost * 0.15;
    ctx.strokeStyle = layer === 0 ? accent : '#fde047';
    ctx.lineWidth = layer === 0 ? 2.4 : 1.6;
    ctx.beginPath();
    ctx.ellipse(e.x, y, lr, lr * 0.4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 旋转符文法阵：外圈刻度 + 内圈几何符文（8 + 4 组，无需字体支持）
  const r = e.radius * 1.55;
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(e.x, y, r, r * 0.42, 0, 0, Math.PI * 2);
  ctx.stroke();

  const rot = worldTime * speed;
  for (let i = 0; i < 8; i++) {
    const ang = rot + (i * Math.PI) / 4;
    const px = e.x + Math.cos(ang) * r;
    const py = y + Math.sin(ang) * r * 0.42;
    // 外圈刻度线
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(e.x + Math.cos(ang) * r * 0.86, y + Math.sin(ang) * r * 0.36);
    ctx.stroke();
  }
  for (let i = 0; i < 4; i++) {
    // 内圈几何符文（小三角 / 方块交替）
    const ang = -rot * 0.8 + (i * Math.PI) / 2;
    const px = e.x + Math.cos(ang) * r * 0.55;
    const py = y + Math.sin(ang) * r * 0.23;
    ctx.fillStyle = i % 2 === 0 ? accent : '#fde047';
    if (i % 2 === 0) {
      ctx.beginPath();
      ctx.moveTo(px, py - 3.5);
      ctx.lineTo(px + 3, py + 2.5);
      ctx.lineTo(px - 3, py + 2.5);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(px - 2.5, py - 2.5, 5, 5);
    }
  }
  ctx.restore();
}

/** Boss 身体外发光轮廓光晕（转阶段闪白由引擎 hitFlash 承担）。 */
export function drawBossGlowOutline(
  ctx: CanvasRenderingContext2D,
  e: EnemyEntity,
  accent: string,
  flash: number,
): void {
  const boost = Math.max(0, Math.min(1, flash));
  ctx.save();
  ctx.globalAlpha = 0.34 + boost * 0.5;
  ctx.strokeStyle = boost > 0.35 ? '#fef9c3' : accent;
  ctx.lineWidth = 2 + boost * 3;
  ctx.shadowColor = boost > 0.35 ? '#fef08a' : accent;
  ctx.shadowBlur = 14 + boost * 22;
  ctx.beginPath();
  ctx.ellipse(e.x, e.y - e.radius * 0.15, e.radius * 0.95, e.radius * 1.1, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** 冲锋残影拖尾（引擎按帧采样位置；ghost = 世界坐标 + 剩余寿命）。 */
export function drawBossChargeTrail(
  ctx: CanvasRenderingContext2D,
  ghosts: Array<{ x: number; y: number; life: number }>,
  accent: string,
): void {
  ctx.save();
  for (const g of ghosts) {
    const t = Math.max(0, Math.min(1, g.life / 0.28));
    ctx.globalAlpha = 0.3 * t;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.ellipse(g.x, g.y - 8, 16 * t + 6, 24 * t + 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** 头顶金色 Boss 王冠 / 双角徽标 + 中文名号小牌。 */
export function drawBossCrownPlate(
  ctx: CanvasRenderingContext2D,
  e: EnemyEntity,
  name: string,
): void {
  const top = e.y - e.radius * (e.scaleMult ?? 1) * 1.5 - 16;
  ctx.save();

  // 金色王冠 + 双角徽标（几何绘制，无字体依赖）
  const cw = 18;
  ctx.fillStyle = '#fde047';
  ctx.strokeStyle = '#090a0f';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(e.x - cw / 2, top);
  ctx.lineTo(e.x - cw / 2, top - 7);
  ctx.lineTo(e.x - cw / 4, top - 3);
  ctx.lineTo(e.x, top - 9);
  ctx.lineTo(e.x + cw / 4, top - 3);
  ctx.lineTo(e.x + cw / 2, top - 7);
  ctx.lineTo(e.x + cw / 2, top);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // 双角
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.moveTo(e.x - cw / 2 - 3, top);
  ctx.quadraticCurveTo(e.x - cw / 2 - 7, top - 9, e.x - cw / 2 - 1, top - 7);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(e.x + cw / 2 + 3, top);
  ctx.quadraticCurveTo(e.x + cw / 2 + 7, top - 9, e.x + cw / 2 + 1, top - 7);
  ctx.closePath();
  ctx.fill();
  // 宝石
  ctx.fillStyle = '#f43f5e';
  ctx.fillRect(e.x - 2, top - 4, 4, 3);

  // 中文名号小牌
  ctx.font = '600 10px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'center';
  const label = name;
  const w = ctx.measureText(label).width + 12;
  ctx.fillStyle = 'rgba(9, 10, 15, 0.78)';
  ctx.fillRect(e.x - w / 2, top + 3, w, 15);
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
  ctx.lineWidth = 1;
  ctx.strokeRect(e.x - w / 2, top + 3, w, 15);
  ctx.fillStyle = '#fde047';
  ctx.fillText(label, e.x, top + 14);
  ctx.restore();
}

export interface BossTelegraphFx {
  /** 预警种类：charge（路径线）/ ring（地面冲击圈）/ wall（横向弹墙线）/ aimed（瞄准扇形）/ spiral（旋转圈） */
  kind: string;
  angle: number;
  /** 剩余秒数（引擎每帧衰减；<= 0 不画） */
  timeLeft: number;
  total: number;
  accent: string;
}

/**
 * 攻击前 0.45s 红金色地面预警圈 + 路径指示线（冲锋/弹幕环/弹墙/瞄准/螺旋）。
 */
export function drawBossTelegraph(
  ctx: CanvasRenderingContext2D,
  e: EnemyEntity,
  fx: BossTelegraphFx,
): void {
  const t = Math.max(0, fx.timeLeft / Math.max(0.05, fx.total));
  const blink = 0.45 + 0.55 * Math.abs(Math.sin(fx.timeLeft * 22));
  const red = `rgba(239, 68, 68, ${0.5 * blink + 0.15})`;
  const gold = `rgba(253, 224, 71, ${0.65 * blink})`;
  ctx.save();

  const groundRing = (radius: number) => {
    ctx.strokeStyle = red;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(e.x, e.y + e.radius * 0.5, radius, radius * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = gold;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(e.x, e.y + e.radius * 0.5, radius * (1 - t * 0.25), radius * (1 - t * 0.25) * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
  };

  if (fx.kind === 'charge') {
    // 路径指示线 + 终点冲击圈
    const len = 300;
    ctx.strokeStyle = red;
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.moveTo(e.x, e.y + e.radius * 0.5);
    ctx.lineTo(e.x + Math.cos(fx.angle) * len, e.y + e.radius * 0.5 + Math.sin(fx.angle) * len);
    ctx.stroke();
    ctx.setLineDash([]);
    groundRing(e.radius * 1.3);
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.ellipse(
      e.x + Math.cos(fx.angle) * len,
      e.y + e.radius * 0.5 + Math.sin(fx.angle) * len,
      18 * (1 - t) + 6,
      (18 * (1 - t) + 6) * 0.42,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  } else if (fx.kind === 'wall') {
    // 横向弹墙线（垂直于施法朝向）
    const px = Math.cos(fx.angle + Math.PI / 2);
    const py = Math.sin(fx.angle + Math.PI / 2);
    const half = 170;
    const fwd = 120;
    ctx.strokeStyle = red;
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 7]);
    ctx.beginPath();
    ctx.moveTo(e.x + px * -half + Math.cos(fx.angle) * fwd, e.y + py * -half + Math.sin(fx.angle) * fwd);
    ctx.lineTo(e.x + px * half + Math.cos(fx.angle) * fwd, e.y + py * half + Math.sin(fx.angle) * fwd);
    ctx.stroke();
    ctx.setLineDash([]);
    groundRing(e.radius * 1.25);
  } else {
    // ring / aimed / spiral → 地面冲击圈（aimed 加瞄准线）
    groundRing(e.radius * (fx.kind === 'aimed' ? 1.15 : 1.5));
    if (fx.kind === 'aimed') {
      ctx.strokeStyle = gold;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(e.x, e.y + e.radius * 0.5);
      ctx.lineTo(e.x + Math.cos(fx.angle) * 190, e.y + e.radius * 0.5 + Math.sin(fx.angle) * 190);
      ctx.stroke();
    }
  }
  ctx.restore();
}
