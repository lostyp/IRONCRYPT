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
