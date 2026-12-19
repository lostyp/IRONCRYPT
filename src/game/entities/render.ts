/**
 * IRONCRYPT — entity-class render helpers (E2-a).
 *
 * Canvas-only drawing used by the engine's render loop (thin mount points):
 *  - elites: rotating rune ring underfoot + gold-framed HP bar + ★ nameplate;
 *  - npcs: head bubble ('!' near player / '…' idle).
 * Pure canvas math, no engine state.
 */

import type { EnemyEntity, Projectile } from '../types';
import type { Vol1ProjectileStyle } from './vol1Mobs';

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

/** ★ nameplate above an elite (V1-Combat-Juice: crisp bilingual tag). */
export function drawEliteNameplate(ctx: CanvasRenderingContext2D, e: EnemyEntity): void {
  // e.name may already carry the star prefix (engine nameplate at spawn:
  // vol-1 mobId elites use `★ 苔藓史莱姆 [铁壁]`, legacy elites `★ X · Affix`).
  const label = e.name.startsWith('★ ') ? e.name : `★ ${e.name}`;
  const plateY = e.y - e.radius * e.scaleMult! - 30;
  ctx.save();
  ctx.font = '600 10px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = ctx.measureText(label).width + 10;
  // compact dark plate above the gold HP bar — never covers the fight view
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(e.x - w / 2, plateY, w, 14);
  // black outline so the tag stays readable over bright tiles
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.strokeText(label, e.x, plateY + 8);
  ctx.fillStyle = '#fbbf24';
  ctx.fillText(label, e.x, plateY + 8);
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

/* ----------------------------------------------------------------------- */
/* Vol 1 Bestiary: Elite Body-Part Features + Affix VFX                    */
/* ----------------------------------------------------------------------- */

/**
 * Draw animated sprite-level structural additions on Elites (back war-cape,
 * spiked shoulder pauldrons, gilded horns/crest, glowing eyes) plus affix VFX.
 */
export function drawEliteBackCape(
  ctx: CanvasRenderingContext2D,
  e: EnemyEntity,
  worldTime: number,
): void {
  const s = e.scaleMult ?? 1.28;
  const dir = e.facing < 0 ? -1 : 1;
  const sway = Math.sin(worldTime * 5.5 + (e.walkPhase ?? 0)) * 3.5;
  ctx.save();
  // Dark crimson-trimmed elite war cloak fluttering behind torso
  ctx.fillStyle = e.enraged ? 'rgba(153, 27, 27, 0.88)' : 'rgba(67, 20, 34, 0.86)';
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(e.x - dir * 5 * s, e.y - 6 * s);
  ctx.lineTo(e.x - dir * (17 * s + Math.abs(sway) * 0.5), e.y + (13 + sway * 0.3) * s);
  ctx.lineTo(e.x + dir * 4 * s, e.y + 11 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawEliteTraitsAndVfx(
  ctx: CanvasRenderingContext2D,
  e: EnemyEntity,
  worldTime: number,
): void {
  const s = e.scaleMult ?? 1.28;
  const affixes = e.affixes ?? [];
  const headY = e.y - 14 * s;
  ctx.save();

  // 1) Distinct Golden War Horns + Spiked Shoulder Pauldrons on sprite
  ctx.fillStyle = '#fbbf24';
  ctx.strokeStyle = '#090a0f';
  ctx.lineWidth = 1.1;
  for (const side of [-1, 1]) {
    // Curved elite horn
    ctx.beginPath();
    ctx.moveTo(e.x + side * 5 * s, headY);
    ctx.quadraticCurveTo(e.x + side * 12 * s, headY - 8 * s, e.x + side * 8 * s, headY - 12 * s);
    ctx.quadraticCurveTo(e.x + side * 7 * s, headY - 5 * s, e.x + side * 3 * s, headY + 1 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Shoulder spike trim
    ctx.fillStyle = '#c99762';
    ctx.beginPath();
    ctx.moveTo(e.x + side * 9 * s, e.y - 5 * s);
    ctx.lineTo(e.x + side * 15 * s, e.y - 9 * s);
    ctx.lineTo(e.x + side * 11 * s, e.y + 1 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
  }

  // Glowing crimson eye-sparks
  ctx.globalCompositeOperation = 'lighter';
  const eyePulse = 0.65 + 0.35 * Math.sin(worldTime * 8);
  ctx.fillStyle = `rgba(244, 63, 94, ${eyePulse})`;
  ctx.fillRect(e.x + (e.facing < 0 ? -5 : 1) * s, headY + 5 * s, 2.5, 2);

  // 2) Affix-specific orbiting / trailing VFX
  for (const af of affixes) {
    if (af === 'affix_bulwark') {
      // Orbiting iron mini-shields
      for (let i = 0; i < 3; i++) {
        const a = worldTime * 2.1 + (i * Math.PI * 2) / 3;
        const sx = e.x + Math.cos(a) * (e.radius + 9);
        const sy = e.y + Math.sin(a) * 6;
        ctx.fillStyle = 'rgba(226, 232, 240, 0.9)';
        ctx.fillRect(sx - 3, sy - 4, 6, 8);
      }
    } else if (af === 'affix_vampiric') {
      // Orbiting crimson blood orbs
      for (let i = 0; i < 3; i++) {
        const a = -worldTime * 2.6 + (i * Math.PI * 2) / 3;
        const bx = e.x + Math.cos(a) * (e.radius + 7);
        const by = e.y - 4 + Math.sin(a) * 7;
        ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
        ctx.beginPath();
        ctx.arc(bx, by, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (af === 'affix_swift') {
      // Golden speed echo trail behind movement
      const dir = e.facing < 0 ? 1 : -1;
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
      ctx.lineWidth = 1.8;
      for (let k = -1; k <= 1; k++) {
        const sy = e.y + k * 7;
        ctx.beginPath();
        ctx.moveTo(e.x + dir * 10, sy);
        ctx.lineTo(e.x + dir * (22 + Math.sin(worldTime * 14 + k) * 5), sy);
        ctx.stroke();
      }
    } else if (af === 'affix_barrage') {
      // Orbiting golden barrage pips
      for (let i = 0; i < 4; i++) {
        const a = worldTime * 3.4 + (i * Math.PI) / 2;
        ctx.fillStyle = '#fde047';
        ctx.fillRect(e.x + Math.cos(a) * (e.radius + 8) - 1.5, e.y - 5 + Math.sin(a) * 6 - 1.5, 3, 3);
      }
    } else if (af === 'affix_vital') {
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(e.x, e.y - 2, e.radius + 5 + Math.sin(worldTime * 5) * 2, 0, Math.PI * 2);
      ctx.stroke();
    } else if (af === 'affix_frenzy') {
      const fAlpha = e.enraged ? 0.78 : 0.32;
      ctx.strokeStyle = `rgba(249, 115, 22, ${fAlpha})`;
      ctx.lineWidth = e.enraged ? 2.6 : 1.5;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.radius + 4 + Math.abs(Math.sin(worldTime * 10)) * 4, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/* ----------------------------------------------------------------------- */
/* Vol 1 Bestiary: 14 Distinct Enemy Projectile Visual Renderers           */
/* ----------------------------------------------------------------------- */

export function renderVol1Projectile(
  ctx: CanvasRenderingContext2D,
  p: Projectile,
  style: Vol1ProjectileStyle,
  ang: number,
  worldTime: number,
): void {
  ctx.save();
  ctx.translate(p.x, p.y);
  const rot = style === 'spinning_axe' || style === 'rock_boulder' || style === 'arc_orb'
    ? (p.spin ?? worldTime * 12)
    : ang;
  ctx.rotate(rot);

  switch (style) {
    case 'bone_spear': {
      ctx.fillStyle = '#e7e5e4';
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(2, -3.5);
      ctx.lineTo(-9, -1.2);
      ctx.lineTo(-9, 1.2);
      ctx.lineTo(2, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'iron_bolt': {
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-8, -1.5, 14, 3);
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(4, -3.5);
      ctx.lineTo(4, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-9, -3, 3, 6);
      break;
    }
    case 'venom_glob': {
      const g = ctx.createRadialGradient(0, 0, 1, 0, 0, p.radius * 2);
      g.addColorStop(0, '#bef264');
      g.addColorStop(0.5, '#22c55e');
      g.addColorStop(1, 'rgba(34, 197, 94, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.ellipse(0, 0, p.radius + 2, p.radius * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'holy_lance': {
      ctx.shadowColor = '#fde047';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(13, 0);
      ctx.lineTo(0, -4);
      ctx.lineTo(-11, 0);
      ctx.lineTo(0, 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-5, -1, 13, 2);
      break;
    }
    case 'crimson_crescent': {
      ctx.shadowColor = '#f43f5e';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.quadraticCurveTo(0, -10, -8, -8);
      ctx.quadraticCurveTo(0, 0, -8, 8);
      ctx.quadraticCurveTo(0, 10, 10, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffe4e6';
      ctx.beginPath();
      ctx.arc(3, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'spinning_axe': {
      ctx.fillStyle = '#92400e';
      ctx.fillRect(-2, -9, 4, 18);
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 9, -0.9, 0.9);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 9, Math.PI - 0.9, Math.PI + 0.9);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'frost_icicle': {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(-2, -4.5);
      ctx.lineTo(-9, 0);
      ctx.lineTo(-2, 4.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(-3, -1, 11, 2);
      break;
    }
    case 'oil_bomb': {
      ctx.fillStyle = '#7c2d12';
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius + 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-2, -p.radius - 3, 4, 4);
      break;
    }
    case 'ghost_wisp': {
      const g = ctx.createRadialGradient(0, 0, 1, 0, 0, p.radius * 2.4);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.45, p.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(-8, -4);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-8, 4);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'arc_orb': {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius + 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 0.75, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-p.radius - 3, -1, 4, 2);
      ctx.fillRect(p.radius - 1, -1, 4, 2);
      break;
    }
    case 'shadow_wave': {
      ctx.fillStyle = '#090a0f';
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.quadraticCurveTo(-2, -9, -8, -5);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-8, 5);
      ctx.quadraticCurveTo(-2, 9, 9, 0);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'sniper_beam': {
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 8;
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-12, -2, 24, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-10, -0.8, 22, 1.6);
      break;
    }
    case 'ember_flame': {
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.quadraticCurveTo(0, -6, -9, 0);
      ctx.quadraticCurveTo(0, 6, 9, 0);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(2, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'rock_boulder': {
      ctx.fillStyle = '#78716c';
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(p.radius, -2);
      ctx.lineTo(3, -p.radius);
      ctx.lineTo(-p.radius, -3);
      ctx.lineTo(-4, p.radius);
      ctx.lineTo(5, p.radius - 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}
