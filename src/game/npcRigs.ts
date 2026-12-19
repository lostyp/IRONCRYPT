import { EnemyEntity } from './types';
import { getAssetsVersion, getEntitySprite, SpriteEntry } from './sprites';
import { VOL1_MOB_BY_ID, type Vol1RigTemplate } from './entities/vol1Mobs';

// ============================================================================
// MULTI-FRAME ARTICULATED PIXEL-SPRITE ANIMATION ENGINE
// Preserves 100% of the authentic 32-bit pixel-art sprites from the sprite
// sheets while slicing anatomical parts (head, torso, limbs, wings, capes,
// weapons, tails, crystals) into seamless, pre-baked multi-frame animation
// strips: idle (4f), walk (6f), windup (4f), attack (4f).
// ============================================================================

export type AnimClipName = 'idle' | 'walk' | 'windup' | 'attack';

interface BakedFrame {
  canvas: HTMLCanvasElement;
  w: number; // world width including padding
  h: number; // world height including padding
  anchorX: number; // local X of sprite center inside frame (world units)
  anchorY: number; // local Y of sprite center inside frame (world units)
}

interface SpriteAnimAtlas {
  version: number;
  baseW: number;
  baseH: number;
  naturalFacing: 1 | -1 | 0; // 1 = faces right in sheet, -1 = faces left, 0 = symmetric
  clips: Record<AnimClipName, BakedFrame[]>;
}

interface PartRect {
  /** Normalized region [0..1] on the trimmed source sprite */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Pivot point in normalized sprite coordinates [0..1] */
  px: number;
  py: number;
  /** Soft edge feather in source pixels so overlapping joints blend cleanly */
  feather?: number;
}

interface PartPose {
  dx?: number; // translation in normalized sprite width (-0.1..0.1)
  dy?: number; // translation in normalized sprite height
  rot?: number; // rotation in radians around part pivot
  sx?: number; // scale X
  sy?: number; // scale Y
  alpha?: number;
}

type FrameOverlayFn = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  clip: AnimClipName,
  frameIdx: number,
  frameCount: number
) => void;

interface SpriteRigSpec {
  naturalFacing: 1 | -1 | 0;
  padRatio?: number;
  /** Ordered list of named anatomical parts drawn back-to-front */
  parts: Array<{ id: string; rect: PartRect }>;
  /** Compute per-part transforms for a specific clip & frame */
  pose: (clip: AnimClipName, frameIdx: number, frameCount: number) => Record<string, PartPose | undefined>;
  /** Optional whole-body transform (squash/stretch, hover, recoil) */
  rootPose?: (clip: AnimClipName, frameIdx: number, frameCount: number) => PartPose;
  /** Optional pixel-crisp frame VFX baked onto the animation frame */
  overlay?: FrameOverlayFn;
}

const atlasCache = new Map<string, SpriteAnimAtlas>();

// Isolated 3x supersampled offscreen buffer for clean hit-flash / frost-slow / poison tinting
let npcTintCanvas: HTMLCanvasElement | null = null;
let npcTintCtx: CanvasRenderingContext2D | null = null;

function getNpcTintBuffer(minW: number, minH: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const targetW = Math.max(384, Math.ceil(minW));
  const targetH = Math.max(384, Math.ceil(minH));
  if (!npcTintCanvas || !npcTintCtx) {
    npcTintCanvas = document.createElement('canvas');
    npcTintCanvas.width = targetW;
    npcTintCanvas.height = targetH;
    npcTintCtx = npcTintCanvas.getContext('2d')!;
  } else if (npcTintCanvas.width < targetW || npcTintCanvas.height < targetH) {
    npcTintCanvas.width = Math.max(npcTintCanvas.width, targetW);
    npcTintCanvas.height = Math.max(npcTintCanvas.height, targetH);
  }
  return { canvas: npcTintCanvas, ctx: npcTintCtx };
}

/** Extract a sub-part canvas from the high-detail pixel sprite with optional soft joint overlap */
function extractPartCanvas(src: HTMLCanvasElement, rect: PartRect): HTMLCanvasElement {
  const sw = src.width;
  const sh = src.height;
  const sx = Math.max(0, Math.floor(rect.x * sw));
  const sy = Math.max(0, Math.floor(rect.y * sh));
  const ex = Math.min(sw, Math.ceil((rect.x + rect.w) * sw));
  const ey = Math.min(sh, Math.ceil((rect.y + rect.h) * sh));
  const pw = Math.max(1, ex - sx);
  const ph = Math.max(1, ey - sy);

  const c = document.createElement('canvas');
  c.width = pw;
  c.height = ph;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, sx, sy, pw, ph, 0, 0, pw, ph);
  return c;
}

/** Bake a single multi-part articulated frame from the authentic pixel-art sprite */
function bakeArticulatedFrame(
  sprite: SpriteEntry,
  extractedParts: Array<{ id: string; rect: PartRect; canvas: HTMLCanvasElement }>,
  spec: SpriteRigSpec,
  clip: AnimClipName,
  frameIdx: number,
  frameCount: number
): BakedFrame {
  const src = sprite.canvas;
  const sw = src.width;
  const sh = src.height;
  const padRatio = spec.padRatio ?? 0.28;
  const padX = Math.ceil(sw * padRatio);
  const padY = Math.ceil(sh * padRatio);
  const outW = sw + padX * 2;
  const outH = sh + padY * 2;

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const poses = spec.pose(clip, frameIdx, frameCount);
  const root = spec.rootPose ? spec.rootPose(clip, frameIdx, frameCount) : {};

  const rootDx = (root.dx ?? 0) * sw;
  const rootDy = (root.dy ?? 0) * sh;
  const rootRot = root.rot ?? 0;
  const rootSx = root.sx ?? 1;
  const rootSy = root.sy ?? 1;

  ctx.save();
  // Anchor squash/stretch near bottom-center feet (82% down) for grounded motion
  const rootPivotX = padX + sw * 0.5;
  const rootPivotY = padY + sh * 0.82;
  ctx.translate(rootPivotX + rootDx, rootPivotY + rootDy);
  if (rootRot !== 0) ctx.rotate(rootRot);
  if (rootSx !== 1 || rootSy !== 1) ctx.scale(rootSx, rootSy);
  ctx.translate(-rootPivotX, -rootPivotY);

  // Core-only inner bridge behind moving parts keeps shoulder/hip joints sealed without ghosting outer limbs
  if (extractedParts.length > 2) {
    const core = poses['torso'] || poses['body'] || {};
    const cdx = (core.dx ?? 0) * sw;
    const cdy = (core.dy ?? 0) * sh;
    const cx = Math.floor(sw * 0.28);
    const cy = Math.floor(sh * 0.30);
    const cw = Math.ceil(sw * 0.44);
    const ch = Math.ceil(sh * 0.42);
    ctx.drawImage(src, cx, cy, cw, ch, Math.round(padX + cx + cdx), Math.round(padY + cy + cdy), cw, ch);
  }

  for (const part of extractedParts) {
    const p = poses[part.id] || {};
    const px = padX + part.rect.px * sw;
    const py = padY + part.rect.py * sh;
    const drawX = padX + Math.floor(part.rect.x * sw);
    const drawY = padY + Math.floor(part.rect.y * sh);

    ctx.save();
    if (p.alpha !== undefined) ctx.globalAlpha = p.alpha;
    ctx.translate(px + (p.dx ?? 0) * sw, py + (p.dy ?? 0) * sh);
    if (p.rot) ctx.rotate(p.rot);
    if ((p.sx !== undefined && p.sx !== 1) || (p.sy !== undefined && p.sy !== 1)) {
      ctx.scale(p.sx ?? 1, p.sy ?? 1);
    }
    ctx.drawImage(part.canvas, Math.round(drawX - px), Math.round(drawY - py));
    ctx.restore();
  }

  // Optional baked frame-specific pixel VFX (eye blink, weapon glint, flame flicker, rune shimmer)
  if (spec.overlay) {
    ctx.save();
    ctx.translate(padX, padY);
    spec.overlay(ctx, sw, sh, clip, frameIdx, frameCount);
    ctx.restore();
  }

  ctx.restore();

  const scaleX = sprite.w / sw;
  const scaleY = sprite.h / sh;
  return {
    canvas,
    w: outW * scaleX,
    h: outH * scaleY,
    anchorX: (padX + sw * 0.5) * scaleX,
    anchorY: (padY + sh * 0.5) * scaleY,
  };
}

// ============================================================================
// ANATOMICAL RIG DEFINITIONS FOR ALL 14 SPRITES (MATCHED TO REAL SPRITE SHEETS)
// ============================================================================
// NOTE (V1-Tier1): the legacy 'boss_warden' entry was authored for the old 2x2
// sheet crop; it has been REPLACED by the new armored-lord rig tuned to the
// hand-drawn boss_warden.png (see the V1-Tier1 section at the bottom of this
// file — Object.assign below wins over anything declared here).

const CLIP_FRAME_COUNTS: Record<AnimClipName, number> = {
  idle: 4,
  walk: 6,
  windup: 4,
  attack: 4,
};

/**
 * Rig specs by sprite key. Exported for regression tests (vol1.tier1Rigs):
 * every hand-drawn vol-1 character must be registered here with true
 * part-based anatomy and a calibrated naturalFacing.
 */
export const SPRITE_RIG_SPECS: Record<string, SpriteRigSpec> = {
  // --------------------------------------------------------------------------
  // 1. COMPANION BLACK CAT (faces right; tail left, paws bottom, head right)
  // --------------------------------------------------------------------------
  pet_cat: {
    naturalFacing: 1,
    padRatio: 0.28,
    parts: [
      { id: 'tail', rect: { x: 0.0, y: 0.08, w: 0.28, h: 0.62, px: 0.24, py: 0.56 } },
      { id: 'back_paw', rect: { x: 0.14, y: 0.66, w: 0.34, h: 0.34, px: 0.3, py: 0.68 } },
      { id: 'front_paw', rect: { x: 0.46, y: 0.66, w: 0.38, h: 0.34, px: 0.62, py: 0.68 } },
      { id: 'body', rect: { x: 0.16, y: 0.40, w: 0.56, h: 0.42, px: 0.46, py: 0.62 } },
      { id: 'head', rect: { x: 0.46, y: 0.0, w: 0.54, h: 0.72, px: 0.62, py: 0.54 } },
    ],
    rootPose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'walk') {
        const hop = Math.abs(Math.sin(p)) * 0.08;
        return { dy: -hop, sx: 1 + Math.sin(p) * 0.03, sy: 1 - Math.sin(p) * 0.03 };
      }
      if (clip === 'attack') {
        const arc = Math.sin((i / (n - 1)) * Math.PI);
        return { dx: arc * 0.12, dy: -arc * 0.16, rot: -arc * 0.14 };
      }
      return {};
    },
    pose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'idle') {
        const wag = Math.sin(p) * 0.22;
        const br = Math.sin(p) * 0.025;
        return {
          tail: { rot: wag },
          body: { dy: br },
          head: { dy: br * 1.2, rot: Math.sin(p - 0.5) * 0.05 },
        };
      }
      if (clip === 'walk') {
        const fStride = Math.sin(p);
        const bStride = Math.sin(p + Math.PI);
        return {
          tail: { rot: Math.sin(p * 2) * 0.28 - 0.14 },
          front_paw: { dx: fStride * 0.08, dy: -Math.max(0, Math.cos(p)) * 0.09, rot: -fStride * 0.24 },
          back_paw: { dx: bStride * 0.08, dy: -Math.max(0, Math.cos(p + Math.PI)) * 0.09, rot: -bStride * 0.24 },
          body: { rot: Math.sin(p) * 0.06 },
          head: { dy: -Math.abs(Math.sin(p)) * 0.03, rot: -Math.sin(p) * 0.05 },
        };
      }
      // Pounce / attack
      const t = i / Math.max(1, n - 1);
      const lunge = Math.sin(t * Math.PI);
      return {
        tail: { rot: -0.35 * lunge },
        front_paw: { dx: 0.12 * lunge, dy: -0.10 * lunge, rot: -0.45 * lunge },
        back_paw: { dx: -0.10 * lunge, dy: -0.05 * lunge, rot: 0.42 * lunge },
        head: { dx: 0.05 * lunge, rot: -0.08 * lunge },
      };
    },
    overlay: (ctx, w, h, clip, i) => {
      // Cute golden eye blink on idle frame 3
      if (clip === 'idle' && i === 3) {
        ctx.fillStyle = '#1b1d2b';
        ctx.fillRect(Math.round(w * 0.65), Math.round(h * 0.36), Math.round(w * 0.10), Math.round(h * 0.10));
        ctx.fillRect(Math.round(w * 0.82), Math.round(h * 0.36), Math.round(w * 0.10), Math.round(h * 0.10));
      }
    },
  },

  // --------------------------------------------------------------------------
  // 2. MYSTIC MERCHANT NPC (hooded violet cloak with glowing yellow eyes)
  // --------------------------------------------------------------------------
  merchant_npc: {
    naturalFacing: 0,
    padRatio: 0.24,
    parts: [
      { id: 'cloak_hem', rect: { x: 0.0, y: 0.52, w: 1.0, h: 0.48, px: 0.5, py: 0.55 } },
      { id: 'torso', rect: { x: 0.04, y: 0.36, w: 0.92, h: 0.32, px: 0.5, py: 0.50 } },
      { id: 'hood', rect: { x: 0.12, y: 0.0, w: 0.76, h: 0.50, px: 0.5, py: 0.44 } },
    ],
    pose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      const sway = Math.sin(p);
      if (clip === 'windup' || clip === 'attack') {
        // Welcoming nod + golden aura pulse when player approaches
        return {
          cloak_hem: { sx: 1 + sway * 0.03, sy: 1 - sway * 0.02 },
          torso: { dy: sway * 0.025, rot: sway * 0.04 },
          hood: { dy: sway * 0.035 + 0.015, rot: sway * 0.09 },
        };
      }
      return {
        cloak_hem: { sx: 1 + sway * 0.02 },
        torso: { dy: sway * 0.02 },
        hood: { dy: sway * 0.028, rot: sway * 0.04 },
      };
    },
    overlay: (ctx, w, h, clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      // Soft golden eye glow shimmer
      const glow = 0.35 + (Math.sin(p) + 1) * 0.25 + (clip === 'windup' ? 0.25 : 0);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(250, 204, 21, ${glow.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(w * 0.42, h * 0.32, w * 0.07, 0, Math.PI * 2);
      ctx.arc(w * 0.60, h * 0.32, w * 0.07, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
  },

  // --------------------------------------------------------------------------
  // 3. TRAINING DUMMY (wooden post & crossbar on round base)
  // --------------------------------------------------------------------------
  dummy: {
    naturalFacing: 0,
    padRatio: 0.28,
    parts: [
      { id: 'base', rect: { x: 0.20, y: 0.72, w: 0.60, h: 0.28, px: 0.5, py: 0.86 } },
      { id: 'body', rect: { x: 0.0, y: 0.0, w: 1.0, h: 0.80, px: 0.5, py: 0.76 } },
    ],
    pose: (clip, i, n) => {
      if (clip === 'attack') {
        const angles = [-0.26, 0.18, -0.10, 0.04];
        return { body: { rot: angles[i % angles.length] } };
      }
      const p = (i / n) * Math.PI * 2;
      return { body: { rot: Math.sin(p) * 0.025 } };
    },
  },

  // --------------------------------------------------------------------------
  // 4. GOBLIN GRUNT (faces right; spiked club on right, green legs bottom)
  // --------------------------------------------------------------------------
  goblin_grunt: {
    naturalFacing: 1,
    padRatio: 0.30,
    parts: [
      { id: 'left_leg', rect: { x: 0.02, y: 0.64, w: 0.44, h: 0.36, px: 0.26, py: 0.68 } },
      { id: 'right_leg', rect: { x: 0.38, y: 0.64, w: 0.44, h: 0.36, px: 0.54, py: 0.68 } },
      { id: 'torso', rect: { x: 0.02, y: 0.36, w: 0.68, h: 0.40, px: 0.38, py: 0.58 } },
      { id: 'head', rect: { x: 0.04, y: 0.0, w: 0.68, h: 0.48, px: 0.40, py: 0.42 } },
      { id: 'club_arm', rect: { x: 0.52, y: 0.10, w: 0.48, h: 0.68, px: 0.58, py: 0.56 } },
    ],
    rootPose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'walk') return { dy: -Math.abs(Math.sin(p)) * 0.05 };
      if (clip === 'windup') {
        const k = i / Math.max(1, n - 1);
        return { dx: -k * 0.04, dy: k * 0.03, sy: 1 - k * 0.05, sx: 1 + k * 0.04 };
      }
      if (clip === 'attack') {
        const lunge = Math.sin((i / Math.max(1, n - 1)) * Math.PI);
        return { dx: lunge * 0.12, rot: lunge * 0.08 };
      }
      return {};
    },
    pose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'idle') {
        const br = Math.sin(p) * 0.025;
        return {
          torso: { dy: br },
          head: { dy: br * 1.3, rot: Math.sin(p) * 0.04 },
          club_arm: { dy: br, rot: Math.sin(p - 0.6) * 0.09 },
        };
      }
      if (clip === 'walk') {
        const s = Math.sin(p);
        const lLift = Math.max(0, Math.cos(p));
        const rLift = Math.max(0, -Math.cos(p));
        return {
          left_leg: { dx: s * 0.08, dy: -lLift * 0.09, rot: -s * 0.22 },
          right_leg: { dx: -s * 0.08, dy: -rLift * 0.09, rot: s * 0.22 },
          torso: { rot: s * 0.05 },
          head: { rot: -s * 0.06, dy: Math.abs(s) * 0.02 },
          club_arm: { rot: -s * 0.24 - 0.06, dy: Math.abs(s) * 0.02 },
        };
      }
      if (clip === 'windup') {
        const k = (i + 1) / n;
        return {
          torso: { rot: -0.10 * k },
          head: { rot: -0.08 * k, dy: 0.02 * k },
          club_arm: { rot: -0.95 * k, dx: -0.06 * k, dy: -0.08 * k },
        };
      }
      // Attack smash!
      const swing = [0.68, 0.85, 0.35, 0.05][i % 4];
      return {
        torso: { rot: swing * 0.14 },
        head: { rot: swing * 0.08 },
        club_arm: { rot: swing, dx: swing * 0.07, dy: swing * 0.05 },
      };
    },
    overlay: (ctx, w, h, clip, i) => {
      if (clip === 'attack' && (i === 0 || i === 1)) {
        ctx.save();
        ctx.strokeStyle = i === 0 ? 'rgba(254, 240, 138, 0.88)' : 'rgba(251, 146, 60, 0.55)';
        ctx.lineWidth = Math.max(2, w * 0.06);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(w * 0.62, h * 0.48, w * 0.44, -1.25, 0.55);
        ctx.stroke();
        ctx.restore();
      }
    },
  },

  // --------------------------------------------------------------------------
  // 5. GOBLIN SNIPER (faces right; red hood top, crossbow right, legs bottom)
  // --------------------------------------------------------------------------
  goblin_sniper: {
    naturalFacing: 1,
    padRatio: 0.28,
    parts: [
      { id: 'left_leg', rect: { x: 0.0, y: 0.64, w: 0.42, h: 0.36, px: 0.22, py: 0.68 } },
      { id: 'right_leg', rect: { x: 0.36, y: 0.64, w: 0.42, h: 0.36, px: 0.52, py: 0.68 } },
      { id: 'torso', rect: { x: 0.06, y: 0.40, w: 0.54, h: 0.36, px: 0.34, py: 0.56 } },
      { id: 'head', rect: { x: 0.0, y: 0.0, w: 0.66, h: 0.52, px: 0.36, py: 0.44 } },
      { id: 'crossbow', rect: { x: 0.34, y: 0.32, w: 0.66, h: 0.42, px: 0.42, py: 0.54 } },
    ],
    rootPose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'walk') return { dy: -Math.abs(Math.sin(p)) * 0.04 };
      if (clip === 'windup') return { dy: 0.04, sy: 0.96, sx: 1.03 };
      if (clip === 'attack') {
        const kick = [1, 0.5, 0.15, 0][i % 4];
        return { dx: -kick * 0.09 };
      }
      return {};
    },
    pose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'idle') {
        const br = Math.sin(p) * 0.02;
        return {
          torso: { dy: br },
          head: { dy: br * 1.2, rot: Math.sin(p) * 0.04 },
          crossbow: { dy: br, rot: Math.sin(p) * 0.04 },
        };
      }
      if (clip === 'walk') {
        const s = Math.sin(p);
        return {
          left_leg: { dx: s * 0.08, dy: -Math.max(0, Math.cos(p)) * 0.09, rot: -s * 0.22 },
          right_leg: { dx: -s * 0.08, dy: -Math.max(0, -Math.cos(p)) * 0.09, rot: s * 0.22 },
          head: { dy: Math.abs(s) * 0.02 },
          crossbow: { rot: -0.05 + s * 0.06, dy: Math.abs(s) * 0.02 },
        };
      }
      if (clip === 'windup') {
        const k = (i + 1) / n;
        return {
          head: { dx: 0.03 * k, dy: 0.02 * k },
          crossbow: { dx: -0.04 * k, rot: -0.04 * k },
        };
      }
      const kick = [1, 0.55, 0.2, 0][i % 4];
      return {
        head: { dx: -0.03 * kick, rot: -0.08 * kick },
        crossbow: { dx: -0.11 * kick, rot: -0.22 * kick },
      };
    },
    overlay: (ctx, w, h, clip, i, n) => {
      if (clip === 'windup') {
        const k = (i + 1) / n;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(251, 146, 60, ${(0.35 + k * 0.55).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(w * 0.96, h * 0.50, w * (0.05 + k * 0.06), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (clip === 'attack' && i === 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(254, 240, 138, 0.92)';
        ctx.beginPath();
        ctx.arc(w * 0.98, h * 0.48, w * 0.14, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    },
  },

  // --------------------------------------------------------------------------
  // 6. BONE KNIGHT (naturally faces left: sword left, skull center, shield right)
  // --------------------------------------------------------------------------
  bone_knight: {
    naturalFacing: -1,
    padRatio: 0.30,
    parts: [
      { id: 'left_leg', rect: { x: 0.26, y: 0.62, w: 0.28, h: 0.38, px: 0.42, py: 0.66 } },
      { id: 'right_leg', rect: { x: 0.48, y: 0.62, w: 0.28, h: 0.38, px: 0.58, py: 0.66 } },
      { id: 'torso', rect: { x: 0.32, y: 0.34, w: 0.38, h: 0.38, px: 0.50, py: 0.54 } },
      { id: 'head', rect: { x: 0.32, y: 0.0, w: 0.38, h: 0.42, px: 0.50, py: 0.38 } },
      { id: 'sword_arm', rect: { x: 0.0, y: 0.22, w: 0.42, h: 0.48, px: 0.36, py: 0.48 } },
      { id: 'shield_arm', rect: { x: 0.58, y: 0.30, w: 0.42, h: 0.54, px: 0.66, py: 0.50 } },
    ],
    rootPose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'walk') return { dy: -Math.abs(Math.sin(p)) * 0.045 };
      if (clip === 'attack') {
        const l = Math.sin((i / Math.max(1, n - 1)) * Math.PI);
        return { dx: -l * 0.12, rot: -l * 0.07 };
      }
      return {};
    },
    pose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'idle') {
        const br = Math.sin(p) * 0.022;
        return {
          torso: { dy: br },
          head: { dy: br * 1.4, rot: Math.sin(p) * 0.05 },
          sword_arm: { dy: br, rot: Math.sin(p) * 0.08 },
          shield_arm: { dy: -br * 0.8, rot: -Math.sin(p) * 0.05 },
        };
      }
      if (clip === 'walk') {
        const s = Math.sin(p);
        return {
          left_leg: { dx: s * 0.07, dy: -Math.max(0, Math.cos(p)) * 0.08, rot: -s * 0.2 },
          right_leg: { dx: -s * 0.07, dy: -Math.max(0, -Math.cos(p)) * 0.08, rot: s * 0.2 },
          head: { rot: s * 0.05 },
          sword_arm: { rot: s * 0.24 },
          shield_arm: { rot: -s * 0.14, dx: -s * 0.03 },
        };
      }
      if (clip === 'windup') {
        const k = (i + 1) / n;
        // Hoists sword high (clockwise) & braces heater shield forward
        return {
          torso: { rot: 0.08 * k },
          sword_arm: { rot: 0.72 * k, dy: -0.07 * k },
          shield_arm: { dx: -0.10 * k, dy: -0.03 * k, rot: 0.12 * k },
        };
      }
      // Forward cleave!
      const sw = [-0.72, -0.88, -0.35, -0.05][i % 4];
      return {
        torso: { rot: sw * 0.12 },
        sword_arm: { rot: sw, dx: sw * 0.08 },
        shield_arm: { dx: 0.05, rot: -0.12 },
      };
    },
    overlay: (ctx, w, h, clip, i) => {
      if (clip === 'attack' && (i === 0 || i === 1)) {
        ctx.save();
        ctx.strokeStyle = i === 0 ? 'rgba(226, 232, 240, 0.90)' : 'rgba(148, 163, 184, 0.55)';
        ctx.lineWidth = Math.max(2, w * 0.06);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(w * 0.36, h * 0.46, w * 0.44, Math.PI - 0.55, Math.PI + 1.25);
        ctx.stroke();
        ctx.restore();
      }
    },
  },

  // --------------------------------------------------------------------------
  // 7. FLAME IMP (faces right; bat wings left/right, spade tail bottom-left)
  // --------------------------------------------------------------------------
  flame_imp: {
    naturalFacing: 1,
    padRatio: 0.32,
    parts: [
      { id: 'tail', rect: { x: 0.0, y: 0.48, w: 0.44, h: 0.42, px: 0.40, py: 0.72 } },
      { id: 'left_wing', rect: { x: 0.0, y: 0.18, w: 0.44, h: 0.42, px: 0.42, py: 0.42 } },
      { id: 'right_wing', rect: { x: 0.68, y: 0.20, w: 0.32, h: 0.38, px: 0.70, py: 0.42 } },
      { id: 'body_legs', rect: { x: 0.34, y: 0.38, w: 0.52, h: 0.62, px: 0.56, py: 0.56 } },
      { id: 'head', rect: { x: 0.32, y: 0.0, w: 0.50, h: 0.46, px: 0.56, py: 0.42 } },
    ],
    rootPose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'walk') return { dy: Math.sin(p) * 0.09 - 0.04, rot: 0.08 };
      if (clip === 'windup') return { dy: -0.07 - (i / n) * 0.04 };
      if (clip === 'attack') {
        const l = Math.sin((i / Math.max(1, n - 1)) * Math.PI);
        return { dx: l * 0.12, dy: -0.04 };
      }
      return { dy: Math.sin(p) * 0.06 - 0.03 };
    },
    pose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      const flap = Math.sin(p);
      if (clip === 'windup') {
        const k = (i + 1) / n;
        return {
          left_wing: { rot: -0.45 * k, sy: 1 + 0.12 * k },
          right_wing: { rot: 0.45 * k, sy: 1 + 0.12 * k },
          tail: { rot: Math.sin(p * 2) * 0.25 },
          head: { rot: -0.08 * k },
        };
      }
      if (clip === 'attack') {
        const snap = [0.42, 0.2, -0.1, 0][i % 4];
        return {
          left_wing: { rot: snap },
          right_wing: { rot: -snap },
          tail: { rot: -snap * 0.6 },
          body_legs: { rot: snap * 0.15 },
        };
      }
      const amp = clip === 'walk' ? 0.46 : 0.30;
      return {
        left_wing: { rot: flap * amp, sy: 1 - Math.abs(flap) * 0.14 },
        right_wing: { rot: -flap * amp, sy: 1 - Math.abs(flap) * 0.14 },
        tail: { rot: Math.sin(p - 0.9) * 0.26 },
        head: { dy: -flap * 0.02, rot: Math.sin(p) * 0.05 },
      };
    },
    overlay: (ctx, w, h, clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      // Flickering crown flame aura
      ctx.fillStyle = `rgba(251, 146, 60, ${(0.25 + (Math.sin(p) + 1) * 0.15).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(w * 0.58, h * 0.12, w * 0.14, 0, Math.PI * 2);
      ctx.fill();
      // Gathering fireball in front during windup
      if (clip === 'windup') {
        const k = (i + 1) / n;
        ctx.fillStyle = `rgba(254, 215, 170, ${(0.5 + k * 0.45).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(w * 0.88, h * 0.56, w * (0.06 + k * 0.09), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  },

  // --------------------------------------------------------------------------
  // 8. FROST MAGE (faces right; hooded ice robe, outstretched glowing sleeves)
  // --------------------------------------------------------------------------
  frost_mage: {
    naturalFacing: 1,
    padRatio: 0.30,
    parts: [
      { id: 'robe_hem', rect: { x: 0.04, y: 0.62, w: 0.90, h: 0.38, px: 0.48, py: 0.64 } },
      { id: 'torso', rect: { x: 0.18, y: 0.36, w: 0.60, h: 0.36, px: 0.48, py: 0.54 } },
      { id: 'left_arm', rect: { x: 0.0, y: 0.38, w: 0.36, h: 0.36, px: 0.30, py: 0.48 } },
      { id: 'right_arm', rect: { x: 0.62, y: 0.36, w: 0.38, h: 0.36, px: 0.66, py: 0.48 } },
      { id: 'hood', rect: { x: 0.14, y: 0.0, w: 0.66, h: 0.46, px: 0.48, py: 0.40 } },
    ],
    rootPose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      const hover = Math.sin(p) * 0.06 - 0.04;
      if (clip === 'walk') return { dy: hover, rot: 0.07 };
      if (clip === 'windup') return { dy: -0.09 - (i / n) * 0.03 };
      return { dy: hover };
    },
    pose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      const s = Math.sin(p);
      if (clip === 'windup') {
        const k = (i + 1) / n;
        return {
          robe_hem: { sx: 1 + 0.06 * k, sy: 1 + 0.05 * k },
          left_arm: { rot: 0.45 * k, dy: -0.07 * k },
          right_arm: { rot: -0.55 * k, dy: -0.08 * k },
          hood: { dy: -0.02 * k },
        };
      }
      if (clip === 'attack') {
        const thrust = [1, 0.65, 0.25, 0][i % 4];
        return {
          right_arm: { dx: 0.10 * thrust, rot: -0.25 * thrust },
          left_arm: { dx: 0.05 * thrust, rot: 0.20 * thrust },
          robe_hem: { sx: 1 + 0.08 * thrust },
        };
      }
      return {
        robe_hem: { sx: 1 + s * 0.04, rot: s * 0.04 },
        left_arm: { dy: s * 0.03, rot: s * 0.10 },
        right_arm: { dy: -s * 0.03, rot: -s * 0.12 },
        hood: { dy: s * 0.02 },
      };
    },
    overlay: (ctx, w, h, clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      if (clip === 'windup') {
        const k = (i + 1) / n;
        ctx.fillStyle = `rgba(125, 211, 252, ${(0.45 + k * 0.45).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(w * 0.88, h * 0.46, w * (0.06 + k * 0.09), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = `rgba(56, 189, 248, ${(0.22 + (Math.sin(p) + 1) * 0.14).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(w * 0.86, h * 0.50, w * 0.09, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  },

  // --------------------------------------------------------------------------
  // 9. CURSED TURRET (amethyst crystal spire levitating over stone pedestal)
  // --------------------------------------------------------------------------
  cursed_turret: {
    naturalFacing: 0,
    padRatio: 0.30,
    parts: [
      { id: 'pedestal', rect: { x: 0.0, y: 0.50, w: 1.0, h: 0.50, px: 0.5, py: 0.78 } },
      { id: 'crystal', rect: { x: 0.22, y: 0.0, w: 0.56, h: 0.56, px: 0.5, py: 0.32 } },
    ],
    pose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'windup') {
        const k = (i + 1) / n;
        const vib = (i % 2 === 0 ? 1 : -1) * 0.025 * k;
        return {
          crystal: { dx: vib, dy: -0.07 - 0.05 * k, sx: 1 + 0.07 * k, sy: 1 + 0.07 * k },
        };
      }
      if (clip === 'attack') {
        const rec = [0.06, -0.04, -0.02, 0][i % 4];
        return {
          crystal: { dy: rec, sx: i === 0 ? 1.12 : 1, sy: i === 0 ? 0.92 : 1 },
        };
      }
      return {
        crystal: { dy: Math.sin(p) * 0.055 - 0.03 },
      };
    },
    overlay: (ctx, w, h, clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      if (clip === 'windup') {
        const k = (i + 1) / n;
        ctx.strokeStyle = `rgba(216, 180, 254, ${(0.55 + k * 0.4).toFixed(2)})`;
        ctx.lineWidth = Math.max(1.5, w * 0.04);
        ctx.beginPath();
        ctx.ellipse(w * 0.5, h * 0.28, w * (0.28 + k * 0.14), h * (0.09 + k * 0.04), p * 0.5, 0, Math.PI * 2);
        ctx.stroke();
      } else if (clip === 'attack' && i === 0) {
        ctx.fillStyle = 'rgba(233, 213, 255, 0.85)';
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.24, w * 0.22, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = `rgba(192, 132, 252, ${(0.20 + (Math.sin(p) + 1) * 0.14).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.26, w * 0.16, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  },

  // --------------------------------------------------------------------------
  // 10. SLIME BOMBER (bouncy soft-body emerald gelatin + pulsing bomb core)
  // --------------------------------------------------------------------------
  slime_bomber: {
    naturalFacing: 0,
    padRatio: 0.30,
    parts: [{ id: 'body', rect: { x: 0.0, y: 0.0, w: 1.0, h: 1.0, px: 0.5, py: 0.85 } }],
    rootPose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'idle') {
        const sq = Math.sin(p) * 0.09;
        return { sx: 1 + sq, sy: 1 - sq };
      }
      if (clip === 'walk') {
        // Classic 6-frame pixel slime hop: crouch -> launch -> peak -> fall -> splat -> recover
        const frames: PartPose[] = [
          { sx: 1.16, sy: 0.84, dy: 0.04 },
          { sx: 0.88, sy: 1.15, dy: -0.10 },
          { sx: 0.94, sy: 1.08, dy: -0.20 },
          { sx: 0.92, sy: 1.10, dy: -0.10 },
          { sx: 1.22, sy: 0.78, dy: 0.05 },
          { sx: 1.04, sy: 0.96, dy: 0.0 },
        ];
        return frames[i % frames.length];
      }
      if (clip === 'windup') {
        const inflate = 1 + ((i + 1) / n) * 0.22;
        return { sx: inflate, sy: inflate * 0.96, dy: (i % 2 === 0 ? -0.02 : 0.02) };
      }
      return { sx: i === 0 ? 1.3 : 1.05, sy: i === 0 ? 0.82 : 0.98 };
    },
    pose: () => ({}),
    overlay: (ctx, w, h, clip, i, n) => {
      const pulse = clip === 'windup' ? 0.45 + ((i + 1) / n) * 0.5 : 0.18 + (i % 2) * 0.16;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(248, 113, 113, ${pulse.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(w * 0.50, h * 0.56, w * (clip === 'windup' ? 0.24 : 0.15), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
  },

  // --------------------------------------------------------------------------
  // 11. CITADEL HEAVY (naturally faces left: siege cannon left, riot shield right)
  // --------------------------------------------------------------------------
  citadel_heavy: {
    naturalFacing: -1,
    padRatio: 0.28,
    parts: [
      { id: 'left_leg', rect: { x: 0.26, y: 0.66, w: 0.26, h: 0.34, px: 0.40, py: 0.70 } },
      { id: 'right_leg', rect: { x: 0.50, y: 0.66, w: 0.28, h: 0.34, px: 0.62, py: 0.70 } },
      { id: 'torso', rect: { x: 0.24, y: 0.22, w: 0.54, h: 0.50, px: 0.50, py: 0.50 } },
      { id: 'head', rect: { x: 0.34, y: 0.02, w: 0.32, h: 0.30, px: 0.50, py: 0.26 } },
      { id: 'cannon_arm', rect: { x: 0.0, y: 0.42, w: 0.44, h: 0.42, px: 0.34, py: 0.52 } },
      { id: 'shield_arm', rect: { x: 0.68, y: 0.18, w: 0.32, h: 0.76, px: 0.74, py: 0.52 } },
    ],
    rootPose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'walk') return { dy: -Math.abs(Math.sin(p)) * 0.035 };
      if (clip === 'attack') {
        const rec = [1, 0.55, 0.2, 0][i % 4];
        return { dx: rec * 0.07 };
      }
      return {};
    },
    pose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'idle') {
        const br = Math.sin(p) * 0.018;
        return {
          torso: { dy: br },
          head: { dy: br * 1.2 },
          cannon_arm: { dy: br, rot: Math.sin(p) * 0.04 },
          shield_arm: { dy: br * 0.8 },
        };
      }
      if (clip === 'walk') {
        const s = Math.sin(p);
        return {
          left_leg: { dx: s * 0.06, dy: -Math.max(0, Math.cos(p)) * 0.07 },
          right_leg: { dx: -s * 0.06, dy: -Math.max(0, -Math.cos(p)) * 0.07 },
          torso: { rot: s * 0.04 },
          cannon_arm: { rot: s * 0.10, dy: Math.abs(s) * 0.02 },
          shield_arm: { rot: -s * 0.08, dy: Math.abs(s) * 0.02 },
        };
      }
      if (clip === 'windup') {
        const k = (i + 1) / n;
        return {
          cannon_arm: { dx: -0.05 * k, rot: 0.06 * k },
          shield_arm: { dx: -0.05 * k, rot: 0.06 * k },
        };
      }
      const rec = [1, 0.55, 0.2, 0][i % 4];
      return {
        cannon_arm: { dx: 0.11 * rec, rot: 0.18 * rec },
        torso: { rot: 0.05 * rec },
      };
    },
    overlay: (ctx, w, h, clip, i, n) => {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      // Red visor pulse
      ctx.fillStyle = `rgba(239, 68, 68, ${(0.25 + (i % 2) * 0.18).toFixed(2)})`;
      ctx.fillRect(Math.round(w * 0.44), Math.round(h * 0.15), Math.round(w * 0.12), Math.round(h * 0.04));
      if (clip === 'windup') {
        const k = (i + 1) / n;
        ctx.fillStyle = `rgba(251, 146, 60, ${(0.35 + k * 0.55).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(w * 0.06, h * 0.68, w * (0.06 + k * 0.07), 0, Math.PI * 2);
        ctx.fill();
      } else if (clip === 'attack' && i === 0) {
        ctx.fillStyle = 'rgba(254, 240, 138, 0.92)';
        ctx.beginPath();
        ctx.arc(w * 0.03, h * 0.68, w * 0.15, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  },

  // 12. BOSS 1: THE IRON WARDEN — legacy sheet spec retired in V1-Tier1;
  // the hand-drawn art now uses the armored-lord rig registered below.

  // --------------------------------------------------------------------------
  // 13. BOSS 2: CRYO ARCHLICH (skeletal frost sovereign, floating cloak, dual hands)
  // --------------------------------------------------------------------------
  boss_archlich: {
    naturalFacing: 0,
    padRatio: 0.30,
    parts: [
      { id: 'robe', rect: { x: 0.16, y: 0.46, w: 0.68, h: 0.54, px: 0.50, py: 0.50 } },
      { id: 'torso', rect: { x: 0.26, y: 0.22, w: 0.48, h: 0.34, px: 0.50, py: 0.40 } },
      { id: 'left_arm', rect: { x: 0.0, y: 0.22, w: 0.36, h: 0.44, px: 0.32, py: 0.34 } },
      { id: 'right_arm', rect: { x: 0.62, y: 0.16, w: 0.38, h: 0.46, px: 0.66, py: 0.34 } },
      { id: 'head', rect: { x: 0.28, y: 0.0, w: 0.44, h: 0.30, px: 0.50, py: 0.26 } },
    ],
    rootPose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      const floatY = Math.sin(p) * 0.055 - 0.04;
      if (clip === 'windup') return { dy: -0.09 - (i / n) * 0.03 };
      if (clip === 'walk') return { dy: floatY, rot: Math.sin(p) * 0.04 };
      return { dy: floatY };
    },
    pose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      const s = Math.sin(p);
      if (clip === 'windup') {
        const k = (i + 1) / n;
        return {
          robe: { sx: 1 + 0.08 * k, sy: 1 + 0.04 * k },
          left_arm: { rot: 0.42 * k, dy: -0.08 * k },
          right_arm: { rot: -0.45 * k, dy: -0.09 * k },
          head: { dy: -0.025 * k },
        };
      }
      if (clip === 'attack') {
        const thrust = [1, 0.6, 0.25, 0][i % 4];
        return {
          left_arm: { rot: -0.25 * thrust, dx: -0.04 * thrust },
          right_arm: { rot: 0.25 * thrust, dx: 0.04 * thrust },
          robe: { sx: 1 + 0.10 * thrust },
        };
      }
      return {
        robe: { sx: 1 + s * 0.05, rot: s * 0.04 },
        left_arm: { rot: s * 0.14, dy: -s * 0.025 },
        right_arm: { rot: -s * 0.14, dy: s * 0.025 },
        head: { dy: s * 0.018 },
      };
    },
    overlay: (ctx, w, h, clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      const glow = clip === 'windup' ? 0.55 + ((i + 1) / n) * 0.4 : 0.26 + (Math.sin(p) + 1) * 0.16;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(56, 189, 248, ${glow.toFixed(2)})`;
      // Glowing frost fire in both skeletal palms
      ctx.beginPath();
      ctx.arc(w * 0.10, h * 0.50, w * (clip === 'windup' ? 0.11 : 0.07), 0, Math.PI * 2);
      ctx.arc(w * 0.90, h * 0.36, w * (clip === 'windup' ? 0.11 : 0.07), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
  },

  // --------------------------------------------------------------------------
  // 14. BOSS 3: CRIMSON OVERLORD (horned demon lord, billowing crimson cape)
  // --------------------------------------------------------------------------
  boss_overlord: {
    naturalFacing: 0,
    padRatio: 0.28,
    parts: [
      { id: 'left_cape', rect: { x: 0.0, y: 0.34, w: 0.36, h: 0.64, px: 0.30, py: 0.40 } },
      { id: 'right_cape', rect: { x: 0.54, y: 0.34, w: 0.46, h: 0.62, px: 0.58, py: 0.40 } },
      { id: 'left_leg', rect: { x: 0.24, y: 0.64, w: 0.24, h: 0.36, px: 0.38, py: 0.68 } },
      { id: 'right_leg', rect: { x: 0.46, y: 0.64, w: 0.26, h: 0.36, px: 0.56, py: 0.68 } },
      { id: 'torso', rect: { x: 0.22, y: 0.24, w: 0.50, h: 0.48, px: 0.46, py: 0.46 } },
      { id: 'head', rect: { x: 0.26, y: 0.0, w: 0.42, h: 0.34, px: 0.46, py: 0.28 } },
    ],
    rootPose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'walk') return { dy: -Math.abs(Math.sin(p)) * 0.04 };
      if (clip === 'attack') {
        const l = Math.sin((i / Math.max(1, n - 1)) * Math.PI);
        return { dy: -l * 0.05, sx: 1 + l * 0.06, sy: 1 - l * 0.04 };
      }
      return {};
    },
    pose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      const s = Math.sin(p);
      if (clip === 'windup') {
        const k = (i + 1) / n;
        return {
          left_cape: { rot: 0.28 * k, sx: 1 + 0.10 * k },
          right_cape: { rot: -0.28 * k, sx: 1 + 0.12 * k },
          torso: { dy: -0.025 * k, sx: 1 + 0.05 * k },
          head: { dy: -0.03 * k },
        };
      }
      if (clip === 'attack') {
        const snap = [1, 0.6, 0.2, 0][i % 4];
        return {
          left_cape: { rot: -0.22 * snap },
          right_cape: { rot: 0.26 * snap },
          torso: { dy: 0.03 * snap },
        };
      }
      const stride = clip === 'walk' ? 1 : 0;
      return {
        left_cape: { rot: s * (0.12 + stride * 0.08), sx: 1 + s * 0.05 },
        right_cape: { rot: -s * (0.14 + stride * 0.10), sx: 1 - s * 0.05 },
        left_leg: stride ? { dx: s * 0.05, dy: -Math.max(0, Math.cos(p)) * 0.08 } : {},
        right_leg: stride ? { dx: -s * 0.05, dy: -Math.max(0, -Math.cos(p)) * 0.08 } : {},
        torso: { dy: s * 0.018 },
        head: { dy: s * 0.022, rot: s * 0.04 },
      };
    },
    overlay: (ctx, w, h, clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      const glow = clip === 'windup' ? 0.5 + ((i + 1) / n) * 0.4 : 0.20 + (Math.sin(p) + 1) * 0.14;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(251, 146, 60, ${glow.toFixed(2)})`;
      // Molten hellfire chest ribs pulse
      ctx.beginPath();
      ctx.ellipse(w * 0.47, h * 0.48, w * 0.12, h * 0.11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
  },
};

/** Vol 1 Bestiary: 10 articulated multi-frame rig templates shared across 90 mobs. */
const VOL1_RIG_TEMPLATES: Record<Vol1RigTemplate, SpriteRigSpec> = {
  humanoid_melee: {
    naturalFacing: 1,
    padRatio: 0.28,
    parts: [
      { id: 'legs', rect: { x: 0.22, y: 0.64, w: 0.48, h: 0.36, px: 0.46, py: 0.66 } },
      { id: 'torso', rect: { x: 0.20, y: 0.36, w: 0.48, h: 0.36, px: 0.44, py: 0.54 } },
      { id: 'head', rect: { x: 0.20, y: 0.0, w: 0.50, h: 0.44, px: 0.45, py: 0.36 } },
      { id: 'weapon_arm', rect: { x: 0.56, y: 0.18, w: 0.44, h: 0.64, px: 0.62, py: 0.50 } },
    ],
    rootPose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'walk') return { dy: -Math.abs(Math.sin(p)) * 0.055, rot: Math.sin(p) * 0.04 };
      if (clip === 'attack') {
        const l = Math.sin((i / Math.max(1, n - 1)) * Math.PI);
        return { dx: l * 0.13, rot: l * 0.08 };
      }
      return {};
    },
    pose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'idle') {
        const br = Math.sin(p) * 0.025;
        return { torso: { dy: br }, head: { dy: br * 1.4, rot: Math.sin(p) * 0.04 }, weapon_arm: { dy: br, rot: Math.sin(p) * 0.07 } };
      }
      if (clip === 'walk') {
        const s = Math.sin(p);
        return {
          legs: { rot: s * 0.16, dx: s * 0.03 },
          head: { rot: s * 0.05 },
          weapon_arm: { rot: -s * 0.22 },
        };
      }
      if (clip === 'windup') {
        const k = (i + 1) / n;
        return { torso: { rot: -0.1 * k }, head: { rot: -0.06 * k }, weapon_arm: { rot: -0.78 * k, dy: -0.08 * k } };
      }
      const sw = [0.75, 0.92, 0.36, 0.06][i % 4];
      return { torso: { rot: sw * 0.14 }, weapon_arm: { rot: sw, dx: sw * 0.08 } };
    },
  },

  humanoid_ranged: {
    naturalFacing: 1,
    padRatio: 0.26,
    parts: [
      { id: 'legs', rect: { x: 0.22, y: 0.64, w: 0.46, h: 0.36, px: 0.45, py: 0.66 } },
      { id: 'torso', rect: { x: 0.20, y: 0.36, w: 0.46, h: 0.36, px: 0.44, py: 0.54 } },
      { id: 'head', rect: { x: 0.20, y: 0.0, w: 0.48, h: 0.44, px: 0.44, py: 0.36 } },
      { id: 'weapon_arm', rect: { x: 0.54, y: 0.26, w: 0.46, h: 0.50, px: 0.60, py: 0.48 } },
    ],
    rootPose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'walk') return { dy: -Math.abs(Math.sin(p)) * 0.045 };
      if (clip === 'attack') return { dx: -[0.09, 0.05, 0.02, 0][i % 4] };
      return {};
    },
    pose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'idle') return { head: { dy: Math.sin(p) * 0.02 }, weapon_arm: { dy: Math.sin(p) * 0.02 } };
      if (clip === 'walk') return { legs: { rot: Math.sin(p) * 0.14 }, weapon_arm: { rot: -Math.sin(p) * 0.1 } };
      if (clip === 'windup') {
        const k = (i + 1) / n;
        return { torso: { dy: 0.03 * k }, weapon_arm: { dy: -0.05 * k, rot: -0.08 * k } };
      }
      const rec = [-0.24, -0.14, -0.05, 0][i % 4];
      return { weapon_arm: { rot: rec, dx: rec * 0.12 } };
    },
  },

  heavy_shield: {
    naturalFacing: 1,
    padRatio: 0.28,
    parts: [
      { id: 'legs', rect: { x: 0.24, y: 0.64, w: 0.50, h: 0.36, px: 0.48, py: 0.66 } },
      { id: 'shield_arm', rect: { x: 0.0, y: 0.30, w: 0.40, h: 0.54, px: 0.28, py: 0.52 } },
      { id: 'torso', rect: { x: 0.26, y: 0.36, w: 0.44, h: 0.36, px: 0.48, py: 0.54 } },
      { id: 'head', rect: { x: 0.26, y: 0.0, w: 0.46, h: 0.44, px: 0.48, py: 0.36 } },
      { id: 'weapon_arm', rect: { x: 0.58, y: 0.18, w: 0.42, h: 0.60, px: 0.62, py: 0.48 } },
    ],
    rootPose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'walk') return { dy: -Math.abs(Math.sin(p)) * 0.04, rot: Math.sin(p) * 0.04 };
      if (clip === 'attack') {
        const l = Math.sin((i / Math.max(1, n - 1)) * Math.PI);
        return { dx: l * 0.14 };
      }
      return {};
    },
    pose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      const s = Math.sin(p);
      if (clip === 'idle') return { torso: { dy: s * 0.02 }, shield_arm: { dy: s * 0.025 }, weapon_arm: { rot: s * 0.06 } };
      if (clip === 'walk') return { legs: { rot: s * 0.14 }, shield_arm: { dx: s * 0.03 }, weapon_arm: { rot: -s * 0.18 } };
      if (clip === 'windup') {
        const k = (i + 1) / n;
        return { shield_arm: { dx: 0.08 * k, rot: -0.14 * k }, weapon_arm: { rot: -0.6 * k, dy: -0.06 * k } };
      }
      const sw = [0.68, 0.8, 0.3, 0][i % 4];
      return { shield_arm: { dx: 0.1, rot: 0.1 }, weapon_arm: { rot: sw } };
    },
  },

  floating_mage: {
    naturalFacing: 1,
    padRatio: 0.28,
    parts: [
      { id: 'cloak', rect: { x: 0.14, y: 0.50, w: 0.62, h: 0.50, px: 0.45, py: 0.56 } },
      { id: 'torso', rect: { x: 0.20, y: 0.30, w: 0.48, h: 0.34, px: 0.44, py: 0.46 } },
      { id: 'head', rect: { x: 0.20, y: 0.0, w: 0.48, h: 0.38, px: 0.44, py: 0.30 } },
      { id: 'staff_arm', rect: { x: 0.56, y: 0.10, w: 0.44, h: 0.72, px: 0.62, py: 0.48 } },
    ],
    rootPose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'windup') return { dy: -0.07 - (i / n) * 0.04 };
      if (clip === 'attack') return { dy: -0.06, dx: [0.06, 0.03, 0, 0][i % 4] };
      return { dy: Math.sin(p) * 0.065 - 0.03 };
    },
    pose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      const s = Math.sin(p);
      if (clip === 'windup') {
        const k = (i + 1) / n;
        return { staff_arm: { dy: -0.08 * k, rot: -0.35 * k }, cloak: { sx: 1 + 0.06 * k } };
      }
      if (clip === 'attack') {
        const snap = [0.4, 0.2, -0.05, 0][i % 4];
        return { staff_arm: { rot: snap, dx: snap * 0.08 }, cloak: { rot: -snap * 0.15 } };
      }
      return { cloak: { rot: s * 0.08, sx: 1 + s * 0.04 }, head: { dy: s * 0.02 }, staff_arm: { rot: s * 0.08 } };
    },
  },

  winged_flyer: {
    naturalFacing: 1,
    padRatio: 0.30,
    parts: [
      { id: 'left_wing', rect: { x: 0.0, y: 0.10, w: 0.40, h: 0.70, px: 0.38, py: 0.44 } },
      { id: 'right_wing', rect: { x: 0.60, y: 0.10, w: 0.40, h: 0.70, px: 0.62, py: 0.44 } },
      { id: 'body', rect: { x: 0.24, y: 0.12, w: 0.52, h: 0.84, px: 0.50, py: 0.50 } },
    ],
    rootPose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'attack') return { dx: Math.sin((i / Math.max(1, n - 1)) * Math.PI) * 0.12, dy: -0.04 };
      return { dy: Math.sin(p) * 0.08 - 0.04 };
    },
    pose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      const amp = clip === 'walk' ? 0.44 : 0.30;
      if (clip === 'windup') {
        const k = (i + 1) / n;
        return { left_wing: { rot: -0.45 * k }, right_wing: { rot: 0.45 * k } };
      }
      if (clip === 'attack') {
        const snap = [0.45, 0.18, -0.1, 0][i % 4];
        return { left_wing: { rot: snap }, right_wing: { rot: -snap }, body: { rot: 0.14 } };
      }
      return { left_wing: { rot: Math.sin(p) * amp }, right_wing: { rot: -Math.sin(p) * amp } };
    },
  },

  quadruped_beast: {
    naturalFacing: 1,
    padRatio: 0.28,
    parts: [
      { id: 'tail', rect: { x: 0.0, y: 0.34, w: 0.32, h: 0.48, px: 0.28, py: 0.58 } },
      { id: 'legs', rect: { x: 0.16, y: 0.62, w: 0.64, h: 0.38, px: 0.48, py: 0.66 } },
      { id: 'body', rect: { x: 0.16, y: 0.30, w: 0.56, h: 0.44, px: 0.44, py: 0.52 } },
      { id: 'head', rect: { x: 0.50, y: 0.10, w: 0.48, h: 0.58, px: 0.58, py: 0.44 } },
    ],
    rootPose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'walk') return { dy: -Math.abs(Math.sin(p)) * 0.075, rot: Math.cos(p) * 0.06 };
      if (clip === 'attack') return { dx: Math.sin((i / Math.max(1, n - 1)) * Math.PI) * 0.16, dy: -0.04 };
      return {};
    },
    pose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      const s = Math.sin(p);
      if (clip === 'idle') return { tail: { rot: s * 0.24 }, head: { dy: s * 0.025, rot: s * 0.05 } };
      if (clip === 'walk') return { legs: { rot: s * 0.25 }, tail: { rot: -s * 0.2 }, head: { rot: s * 0.06 } };
      if (clip === 'windup') {
        const k = (i + 1) / n;
        return { body: { sy: 1 - 0.12 * k, dy: 0.05 * k }, head: { dy: 0.05 * k, rot: -0.14 * k } };
      }
      return { head: { dx: 0.08, rot: 0.22 }, tail: { rot: -0.3 } };
    },
  },

  slime_blob: {
    naturalFacing: 0,
    padRatio: 0.26,
    parts: [{ id: 'blob', rect: { x: 0.0, y: 0.0, w: 1.0, h: 1.0, px: 0.50, py: 0.85 } }],
    pose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'idle') return { blob: { sx: 1 + Math.sin(p) * 0.07, sy: 1 - Math.sin(p) * 0.06 } };
      if (clip === 'walk') {
        const hop = Math.max(0, Math.sin(p));
        return { blob: { dy: -hop * 0.14, sx: 1 - hop * 0.10, sy: 1 + hop * 0.12 } };
      }
      if (clip === 'windup') {
        const k = (i + 1) / n;
        return { blob: { sx: 1 + 0.24 * k, sy: 1 - 0.20 * k, dy: 0.06 * k } };
      }
      const b = [1.22, 0.90, 1.06, 1.0][i % 4];
      return { blob: { sx: b, sy: 2 - b } };
    },
  },

  colossus_golem: {
    naturalFacing: 1,
    padRatio: 0.28,
    parts: [
      { id: 'legs', rect: { x: 0.20, y: 0.68, w: 0.60, h: 0.32, px: 0.50, py: 0.70 } },
      { id: 'left_arm', rect: { x: 0.0, y: 0.28, w: 0.32, h: 0.56, px: 0.26, py: 0.44 } },
      { id: 'torso', rect: { x: 0.22, y: 0.28, w: 0.56, h: 0.46, px: 0.50, py: 0.52 } },
      { id: 'head', rect: { x: 0.26, y: 0.0, w: 0.48, h: 0.36, px: 0.50, py: 0.28 } },
      { id: 'right_arm', rect: { x: 0.68, y: 0.28, w: 0.32, h: 0.56, px: 0.74, py: 0.44 } },
    ],
    rootPose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'walk') return { dy: -Math.abs(Math.sin(p)) * 0.035, rot: Math.sin(p) * 0.05 };
      if (clip === 'attack') return { dy: [0.06, 0.03, 0, 0][i % 4] };
      return {};
    },
    pose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      const s = Math.sin(p);
      if (clip === 'idle') return { torso: { dy: s * 0.02 }, left_arm: { dy: s * 0.03 }, right_arm: { dy: s * 0.03 } };
      if (clip === 'walk') return { legs: { rot: s * 0.12 }, left_arm: { rot: s * 0.2 }, right_arm: { rot: -s * 0.2 } };
      if (clip === 'windup') {
        const k = (i + 1) / n;
        return { left_arm: { dy: -0.1 * k, rot: -0.5 * k }, right_arm: { dy: -0.1 * k, rot: 0.5 * k } };
      }
      return { left_arm: { dy: 0.08, rot: 0.3 }, right_arm: { dy: 0.08, rot: -0.3 } };
    },
  },

  turret_pillar: {
    naturalFacing: 0,
    padRatio: 0.26,
    parts: [
      { id: 'base', rect: { x: 0.10, y: 0.52, w: 0.80, h: 0.48, px: 0.50, py: 0.76 } },
      { id: 'crystal', rect: { x: 0.16, y: 0.0, w: 0.68, h: 0.58, px: 0.50, py: 0.36 } },
    ],
    pose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'windup') {
        const k = (i + 1) / n;
        return { crystal: { dy: -0.09 * k, sx: 1 + 0.08 * k, sy: 1 + 0.08 * k } };
      }
      if (clip === 'attack') {
        const rec = [0.06, -0.03, 0.02, 0][i % 4];
        return { crystal: { dy: rec, sx: 1.12, sy: 0.92 } };
      }
      return { crystal: { dy: Math.sin(p) * 0.06 - 0.02 } };
    },
  },

  shadow_assassin: {
    naturalFacing: 1,
    padRatio: 0.30,
    parts: [
      { id: 'cape', rect: { x: 0.0, y: 0.28, w: 0.44, h: 0.64, px: 0.34, py: 0.46 } },
      { id: 'legs', rect: { x: 0.24, y: 0.62, w: 0.44, h: 0.38, px: 0.46, py: 0.64 } },
      { id: 'torso', rect: { x: 0.22, y: 0.34, w: 0.46, h: 0.34, px: 0.45, py: 0.52 } },
      { id: 'head', rect: { x: 0.22, y: 0.0, w: 0.46, h: 0.42, px: 0.45, py: 0.34 } },
      { id: 'blades', rect: { x: 0.54, y: 0.26, w: 0.46, h: 0.56, px: 0.60, py: 0.52 } },
    ],
    rootPose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'walk') return { dy: -Math.abs(Math.sin(p)) * 0.05, rot: 0.1 };
      if (clip === 'attack') return { dx: Math.sin((i / Math.max(1, n - 1)) * Math.PI) * 0.18, rot: 0.14 };
      return {};
    },
    pose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      const s = Math.sin(p);
      if (clip === 'idle') return { cape: { rot: s * 0.14 }, blades: { dy: s * 0.025 } };
      if (clip === 'walk') return { cape: { rot: 0.2 + s * 0.12 }, legs: { rot: s * 0.22 }, blades: { rot: -s * 0.2 } };
      if (clip === 'windup') {
        const k = (i + 1) / n;
        return { torso: { dy: 0.04 * k }, blades: { rot: -0.7 * k, dx: -0.06 * k }, cape: { rot: 0.28 * k } };
      }
      return { blades: { rot: 0.85, dx: 0.1 }, cape: { rot: -0.25 } };
    },
  },
};

// ============================================================================
// V1-TIER1: 22 HAND-DRAWN VOL-1 CHARACTERS (12 STORY NPCS + 10 ACT BOSSES)
//
// True anatomical part-based rigs authored against the actual hand-drawn
// transparent PNGs (public/assets/sprites/vol1/{npcs,bosses}). Four distinct
// boss body-plans (armored shield/axe lord, twin-headed quadruped, floating
// specter/caster, heavy war-machine) plus one humanoid story-NPC builder —
// every character gets its own part rects, pose flavor and baked frame VFX.
// Absolutely NO whole-image rigid scaling anywhere.
//
// naturalFacing calibration (verified against the art):
//   bosses: otto 1 / twinfang 1 / shade -1 / rin 1 / cagemaster 1 /
//           hall -1 / deacon 1 / ironvisage 1 / lampwright 1 / warden 1
//   npcs  : all front-facing chibi -> 0 (symmetric)
// ============================================================================

const RIG_TAU = Math.PI * 2;

interface StoryNpcOpts {
  /** Held item part, drawn in front of the torso (lantern/letter/hammer/...). */
  prop?: { id: string; rect: PartRect };
  /** Cape / backpack, drawn BEHIND the torso. */
  back?: { id: string; rect: PartRect };
  /** Overlay glow color at the prop (lantern amber, ember orange, ...). */
  glow?: string;
}

/**
 * Humanoid story-NPC rig: head / torso / cloak-tails / legs + held prop arm.
 * idle = breathing + cloak sway + prop micro-motion; walk = stepping gait +
 * billowing cloak; windup/attack = conversation gestures (hand raise, nod) —
 * the staging base for the upcoming in-engine pixel-play acting pass.
 */
function storyNpcSpec(opts: StoryNpcOpts = {}): SpriteRigSpec {
  const back = opts.back;
  const prop = opts.prop;
  const parts: Array<{ id: string; rect: PartRect }> = [];
  if (back) parts.push(back);
  parts.push(
    { id: 'legs', rect: { x: 0.12, y: 0.70, w: 0.76, h: 0.30, px: 0.50, py: 0.76 } },
    { id: 'torso', rect: { x: 0.04, y: 0.33, w: 0.92, h: 0.40, px: 0.50, py: 0.52 } },
    { id: 'head', rect: { x: 0.12, y: 0.0, w: 0.76, h: 0.36, px: 0.50, py: 0.30 } },
  );
  if (prop) parts.push(prop);
  return {
    naturalFacing: 0,
    padRatio: 0.30,
    parts,
    pose: (clip, i, n) => {
      const p = (i / n) * RIG_TAU;
      const s = Math.sin(p);
      // Calm, natural idle: gentle breathing amplitudes (no 6x-driven jitter
      // on top — see renderArticulatedEnemy idle cadence note).
      const idle: Record<string, PartPose | undefined> = {
        torso: { dy: s * 0.008 },
        head: { dy: s * 0.012, rot: s * 0.014 },
        legs: { sy: 1 - Math.max(0, s) * 0.006 },
      };
      if (back) idle[back.id] = { rot: s * 0.025, sx: 1 + s * 0.02 };
      if (prop) idle[prop.id] = { rot: s * 0.022, dy: s * 0.007 };
      if (clip === 'idle') return idle;
      if (clip === 'walk') {
        const liftL = Math.max(0, Math.cos(p));
        const liftR = Math.max(0, -Math.cos(p));
        const out: Record<string, PartPose | undefined> = {
          legs: { dx: s * 0.07, dy: -liftL * 0.08, rot: -s * 0.2 },
          torso: { dy: s * 0.02 - Math.abs(s) * 0.015, rot: s * 0.05 },
          head: { dy: Math.abs(s) * 0.022, rot: -s * 0.05 },
        };
        if (back) out[back.id] = { rot: 0.16 + s * 0.1, sx: 1 + s * 0.04 };
        if (prop) out[prop.id] = { rot: -s * 0.18 - 0.04, dy: Math.abs(s) * 0.02 };
        return out;
      }
      if (clip === 'windup') {
        // Conversation gesture: prop hand rises, head tilts, slight lean in
        const k = (i + 1) / n;
        const out: Record<string, PartPose | undefined> = {
          torso: { dy: 0.015 * k, rot: 0.04 * k },
          head: { rot: 0.08 * k, dy: 0.02 * k },
        };
        if (back) out[back.id] = { rot: 0.08 * k };
        if (prop) out[prop.id] = { rot: -0.55 * k, dy: -0.05 * k, dx: 0.02 * k };
        return out;
      }
      // attack: spoken emphasis — quick nod + hand flick
      const flick = [0.5, 0.28, 0.08, 0][i % 4];
      const out: Record<string, PartPose | undefined> = {
        head: { rot: flick * 0.12, dy: flick * 0.02 },
        torso: { rot: flick * 0.05 },
      };
      if (prop) out[prop.id] = { rot: -flick * 0.9, dy: -flick * 0.04 };
      if (back) out[back.id] = { rot: -flick * 0.12 };
      return out;
    },
    overlay: opts.glow
      ? (ctx, w, h, clip, i, n) => {
          if (!prop) return;
          const p = (i / n) * RIG_TAU;
          const pulse = 0.3 + (Math.sin(p) + 1) * 0.16 + (clip === 'windup' || clip === 'attack' ? 0.22 : 0);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = opts.glow!;
          ctx.globalAlpha = pulse;
          ctx.beginPath();
          ctx.arc(w * prop.rect.px, h * (prop.rect.py + 0.16), w * 0.14, 0, RIG_TAU);
          ctx.fill();
          ctx.restore();
        }
      : undefined,
  };
}

interface ArmoredLordOpts {
  facing: 1 | -1;
  /** Held weapon (axe/spear/sword), drawn in front. */
  weapon: PartRect;
  /** Off-hand shield, drawn behind the torso. */
  shield?: PartRect;
  cape?: PartRect;
  glow: string;
}

/**
 * Plan 1 — heavy armored shield/sword/halberd lords: raised-weapon windup
 * overhead chop + billowing cape + ponderous ground-pounding walk.
 */
function armoredLordSpec(opts: ArmoredLordOpts): SpriteRigSpec {
  const parts: Array<{ id: string; rect: PartRect }> = [];
  if (opts.cape) parts.push({ id: 'cape', rect: opts.cape });
  if (opts.shield) parts.push({ id: 'shield', rect: opts.shield });
  parts.push(
    { id: 'legs', rect: { x: 0.30, y: 0.64, w: 0.42, h: 0.36, px: 0.50, py: 0.68 } },
    { id: 'torso', rect: { x: 0.26, y: 0.24, w: 0.48, h: 0.46, px: 0.50, py: 0.42 } },
    { id: 'head', rect: { x: 0.34, y: 0.0, w: 0.34, h: 0.30, px: 0.50, py: 0.26 } },
    { id: 'weapon', rect: opts.weapon },
  );
  return {
    naturalFacing: opts.facing,
    padRatio: 0.30,
    parts,
    rootPose: (clip, i, n) => {
      const p = (i / n) * RIG_TAU;
      if (clip === 'walk') return { dy: -Math.abs(Math.sin(p)) * 0.045 };
      if (clip === 'windup') {
        const k = (i + 1) / n;
        return { dy: -0.035 * k, sy: 1 + 0.02 * k };
      }
      if (clip === 'attack') {
        const slam = [0.05, 0.02, 0, 0][i % 4];
        return { dy: slam, sx: 1 + slam * 1.4, sy: 1 - slam * 1.2 };
      }
      return {};
    },
    pose: (clip, i, n) => {
      const p = (i / n) * RIG_TAU;
      const s = Math.sin(p);
      if (clip === 'idle') {
        const br = s * 0.02;
        const out: Record<string, PartPose | undefined> = {
          torso: { dy: br },
          head: { dy: br * 1.3, rot: s * 0.03 },
          weapon: { rot: Math.sin(p - 0.5) * 0.05, dy: br },
        };
        if (opts.cape) out.cape = { rot: s * 0.06 };
        if (opts.shield) out.shield = { dy: br };
        return out;
      }
      if (clip === 'walk') {
        const lift = Math.max(0, Math.cos(p));
        const lift2 = Math.max(0, -Math.cos(p));
        const out: Record<string, PartPose | undefined> = {
          legs: { dx: s * 0.075, dy: -lift * 0.085, rot: -s * 0.18 },
          torso: { rot: s * 0.05, dy: -lift2 * 0.012 },
          head: { rot: -s * 0.04 },
          weapon: { rot: -s * 0.16, dy: Math.abs(s) * 0.02 },
        };
        if (opts.cape) out.cape = { rot: 0.2 + s * 0.12 };
        if (opts.shield) out.shield = { dy: lift2 * 0.02 };
        return out;
      }
      if (clip === 'windup') {
        const k = (i + 1) / n;
        const out: Record<string, PartPose | undefined> = {
          torso: { dy: -0.02 * k, rot: -0.06 * k },
          head: { dy: -0.015 * k },
          weapon: { rot: -1.05 * k, dx: -0.05 * k, dy: -0.06 * k },
        };
        if (opts.cape) out.cape = { rot: 0.26 * k };
        if (opts.shield) out.shield = { dy: -0.02 * k };
        return out;
      }
      // Overhead chop!
      const swing = [0.85, 0.95, 0.4, 0.06][i % 4];
      const out: Record<string, PartPose | undefined> = {
        torso: { rot: swing * 0.12 },
        head: { rot: swing * 0.06 },
        weapon: { rot: swing, dx: swing * 0.06, dy: swing * 0.06 },
      };
      if (opts.cape) out.cape = { rot: -0.22 * swing };
      if (opts.shield) out.shield = { rot: -swing * 0.08 };
      return out;
    },
    overlay: (ctx, w, h, clip, i, n) => {
      const p = (i / n) * RIG_TAU;
      const intensity = clip === 'windup' ? 0.5 + ((i + 1) / n) * 0.42 : 0.18 + (Math.sin(p) + 1) * 0.12;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = intensity;
      ctx.fillStyle = opts.glow;
      ctx.beginPath();
      ctx.arc(w * opts.weapon.px, h * (opts.weapon.py - 0.1), w * (clip === 'windup' ? 0.15 : 0.09), 0, RIG_TAU);
      ctx.fill();
      ctx.restore();
    },
  };
}

/**
 * Plan 2 — twin-headed quadruped beast: two wolf heads snap independently,
 * four legs scamper, tail lashes. walk = gallop bob; windup = rear + coil;
 * attack = alternating lunge bites with crimson breath wisps.
 */
const twinfangSpec: SpriteRigSpec = {
  naturalFacing: 1,
  padRatio: 0.26,
  parts: [
    { id: 'tail', rect: { x: 0.0, y: 0.30, w: 0.20, h: 0.44, px: 0.14, py: 0.48 } },
    { id: 'hind_legs', rect: { x: 0.12, y: 0.58, w: 0.32, h: 0.42, px: 0.26, py: 0.64 } },
    { id: 'torso', rect: { x: 0.22, y: 0.26, w: 0.50, h: 0.50, px: 0.46, py: 0.50 } },
    { id: 'front_legs', rect: { x: 0.42, y: 0.56, w: 0.32, h: 0.44, px: 0.56, py: 0.62 } },
    { id: 'head_a', rect: { x: 0.60, y: 0.0, w: 0.40, h: 0.36, px: 0.70, py: 0.22 } },
    { id: 'head_b', rect: { x: 0.54, y: 0.18, w: 0.38, h: 0.40, px: 0.66, py: 0.36 } },
  ],
  rootPose: (clip, i, n) => {
    const p = (i / n) * RIG_TAU;
    if (clip === 'walk') return { dy: -Math.abs(Math.sin(p)) * 0.05, rot: Math.sin(p) * 0.02 };
    if (clip === 'windup') {
      const k = (i + 1) / n;
      return { dx: -0.05 * k, sy: 1 - 0.04 * k, sx: 1 + 0.03 * k };
    }
    if (clip === 'attack') {
      const lunge = Math.sin((i / Math.max(1, n - 1)) * Math.PI);
      return { dx: lunge * 0.1 };
    }
    return { dy: Math.sin(p) * 0.012 };
  },
  pose: (clip, i, n) => {
    const p = (i / n) * RIG_TAU;
    const s = Math.sin(p);
    if (clip === 'idle') {
      return {
        torso: { dy: s * 0.015 },
        head_a: { rot: s * 0.09, dy: s * 0.02 },
        head_b: { rot: -s * 0.09, dy: -s * 0.02 },
        tail: { rot: s * 0.18 },
        front_legs: { dy: Math.max(0, s) * 0.01 },
        hind_legs: { dy: Math.max(0, -s) * 0.01 },
      };
    }
    if (clip === 'walk') {
      return {
        front_legs: { dx: s * 0.09, dy: -Math.max(0, Math.cos(p)) * 0.1, rot: -s * 0.3 },
        hind_legs: { dx: -s * 0.09, dy: -Math.max(0, -Math.cos(p)) * 0.1, rot: s * 0.3 },
        torso: { rot: s * 0.04 },
        head_a: { dy: Math.abs(s) * 0.03, rot: -s * 0.1 },
        head_b: { dy: Math.abs(s) * 0.024, rot: -s * 0.12 },
        tail: { rot: -s * 0.3 },
      };
    }
    if (clip === 'windup') {
      const k = (i + 1) / n;
      return {
        head_a: { rot: -0.38 * k, dx: -0.07 * k, dy: -0.04 * k },
        head_b: { rot: -0.3 * k, dx: -0.06 * k, dy: -0.02 * k },
        torso: { sy: 1 - 0.03 * k },
        tail: { rot: 0.3 * k },
        front_legs: { dy: -0.02 * k },
      };
    }
    // Alternating twin snap — head_a strikes first, head_b follows!
    const strikes = [
      { head_a: { rot: 0.42, dx: 0.12, dy: 0.03 }, head_b: { rot: 0.1, dx: 0.05 } },
      { head_a: { rot: 0.18, dx: 0.07 }, head_b: { rot: 0.46, dx: 0.13, dy: 0.04 } },
      { head_a: { rot: 0.05, dx: 0.02 }, head_b: { rot: 0.16, dx: 0.05 } },
      { head_a: { rot: -0.04 }, head_b: { rot: -0.04 } },
    ][i % 4];
    return { ...strikes, tail: { rot: -0.42 } };
  },
  overlay: (ctx, w, h, clip, i, n) => {
    const p = (i / n) * RIG_TAU;
    const hot = clip === 'attack' && i < 2;
    const intensity = hot ? 0.6 : 0.16 + (Math.sin(p) + 1) * 0.1;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = intensity;
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(w * 0.93, h * 0.2, w * (hot ? 0.07 : 0.04), 0, RIG_TAU);
    ctx.arc(w * 0.88, h * 0.42, w * (hot ? 0.07 : 0.04), 0, RIG_TAU);
    ctx.fill();
    ctx.restore();
  },
};

interface SpecterOpts {
  facing: 1 | -1;
  /** Staff / giant sword, drawn in front of the robe. */
  weapon: PartRect;
  /** Primary mist / aura color (baked per-frame rune shimmer). */
  mist: string;
  /** Optional secondary lantern glow color (lampwright). */
  lantern?: string;
}

/**
 * Plan 3 — floating specter / robed caster: whole-body hover rhythm + ragged
 * robe-tail wave + weapon brandish + rune-glow overlay. Root never touches
 * the ground (walk = drift glide).
 */
function floatingSpecterSpec(opts: SpecterOpts): SpriteRigSpec {
  return {
    naturalFacing: opts.facing,
    padRatio: 0.3,
    parts: [
      { id: 'robe_tails', rect: { x: 0.12, y: 0.6, w: 0.76, h: 0.4, px: 0.5, py: 0.66 } },
      { id: 'robe', rect: { x: 0.18, y: 0.22, w: 0.64, h: 0.52, px: 0.5, py: 0.42 } },
      { id: 'hood', rect: { x: 0.28, y: 0.0, w: 0.44, h: 0.32, px: 0.5, py: 0.26 } },
      { id: 'weapon', rect: opts.weapon },
    ],
    rootPose: (clip, i, n) => {
      const p = (i / n) * RIG_TAU;
      if (clip === 'idle') return { dy: Math.sin(p) * 0.045 };
      if (clip === 'walk') return { dy: Math.sin(p) * 0.05, dx: Math.sin(p * 0.5) * 0.01 };
      if (clip === 'windup') {
        const k = (i + 1) / n;
        return { dy: -0.07 * k };
      }
      return { dy: 0.02 + Math.sin(p) * 0.01 };
    },
    pose: (clip, i, n) => {
      const p = (i / n) * RIG_TAU;
      const s = Math.sin(p);
      const base: Record<string, PartPose | undefined> = {
        robe_tails: { sx: 1 + s * 0.035, sy: 1 - s * 0.02, rot: s * 0.04 },
        robe: { dy: s * 0.012 },
        hood: { rot: s * 0.05, dy: s * 0.018 },
        weapon: { rot: Math.sin(p - 0.6) * 0.05 },
      };
      if (clip === 'idle' || clip === 'walk') return base;
      if (clip === 'windup') {
        const k = (i + 1) / n;
        return {
          ...base,
          robe_tails: { sx: 1 + s * 0.05, sy: 1 - 0.04 * k, rot: s * 0.06 },
          hood: { rot: s * 0.05 - 0.06 * k, dy: -0.01 * k },
          weapon: { rot: -0.85 * k, dy: -0.05 * k },
        };
      }
      // Cast / sweep!
      const swing = [0.7, 0.85, 0.35, 0.05][i % 4];
      return {
        ...base,
        robe_tails: { sx: 1 + swing * 0.04, rot: -swing * 0.08 },
        weapon: { rot: swing, dx: swing * 0.06, dy: -swing * 0.02 },
      };
    },
    overlay: (ctx, w, h, clip, i, n) => {
      const p = (i / n) * RIG_TAU;
      const intensity = clip === 'windup' ? 0.45 + ((i + 1) / n) * 0.4 : 0.2 + (Math.sin(p) + 1) * 0.12;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = intensity;
      // Cold mist wisps drifting across the robe hem
      ctx.fillStyle = opts.mist;
      for (let k = 0; k < 3; k++) {
        const wx = w * (0.24 + 0.26 * k) + Math.sin(p + k * 2.1) * w * 0.02;
        const wy = h * (0.72 + 0.06 * Math.sin(p * 1.3 + k));
        ctx.beginPath();
        ctx.arc(wx, wy, w * 0.055, 0, RIG_TAU);
        ctx.fill();
      }
      if (opts.lantern) {
        ctx.globalAlpha = clip === 'attack' ? 0.75 : 0.4 + (Math.sin(p * 1.7) + 1) * 0.18;
        ctx.fillStyle = opts.lantern;
        ctx.beginPath();
        ctx.arc(w * opts.weapon.px, h * (opts.weapon.py + 0.2), w * 0.12, 0, RIG_TAU);
        ctx.fill();
      }
      ctx.restore();
    },
  };
}

interface WarMachineOpts {
  variant: 'flail' | 'blades';
  facing: 1 | -1;
  glow: string;
}

/**
 * Plan 4 — heavy war-machines: chain-flail whirl & slam (Cage-Master) or
 * twin arm-blade cross X-slash (Iron-Visage) + rune-cage / violet-crack
 * pulse overlays. Heavy stomp gait.
 */
function warMachineSpec(opts: WarMachineOpts): SpriteRigSpec {
  const flail = opts.variant === 'flail';
  const parts: Array<{ id: string; rect: PartRect }> = flail
    ? [
        { id: 'flail', rect: { x: 0.0, y: 0.24, w: 0.34, h: 0.64, px: 0.26, py: 0.36 } },
        { id: 'cage_head', rect: { x: 0.30, y: 0.0, w: 0.40, h: 0.32, px: 0.50, py: 0.26 } },
        { id: 'torso', rect: { x: 0.28, y: 0.26, w: 0.44, h: 0.44, px: 0.50, py: 0.44 } },
        { id: 'power_arm', rect: { x: 0.64, y: 0.24, w: 0.36, h: 0.48, px: 0.72, py: 0.34 } },
        { id: 'legs', rect: { x: 0.32, y: 0.64, w: 0.38, h: 0.36, px: 0.50, py: 0.68 } },
      ]
    : [
        { id: 'left_blade', rect: { x: 0.0, y: 0.2, w: 0.32, h: 0.62, px: 0.24, py: 0.34 } },
        { id: 'right_blade', rect: { x: 0.68, y: 0.2, w: 0.32, h: 0.62, px: 0.76, py: 0.34 } },
        { id: 'cage_head', rect: { x: 0.34, y: 0.0, w: 0.32, h: 0.3, px: 0.50, py: 0.24 } },
        { id: 'torso', rect: { x: 0.26, y: 0.24, w: 0.48, h: 0.46, px: 0.50, py: 0.44 } },
        { id: 'legs', rect: { x: 0.30, y: 0.64, w: 0.40, h: 0.36, px: 0.50, py: 0.68 } },
      ];
  return {
    naturalFacing: opts.facing,
    padRatio: 0.3,
    parts,
    rootPose: (clip, i, n) => {
      const p = (i / n) * RIG_TAU;
      if (clip === 'walk') return { dy: -Math.abs(Math.sin(p)) * 0.05, rot: Math.sin(p) * 0.025 };
      if (clip === 'windup') {
        const k = (i + 1) / n;
        return { dy: -0.03 * k, sy: 1 + 0.025 * k };
      }
      if (clip === 'attack') {
        const slam = [0.055, 0.02, 0, 0][i % 4];
        return { dy: slam, sx: 1 + slam * 1.2, sy: 1 - slam * 1.1 };
      }
      return { dy: Math.sin(p) * 0.012 };
    },
    pose: (clip, i, n) => {
      const p = (i / n) * RIG_TAU;
      const s = Math.sin(p);
      if (clip === 'idle') {
        const out: Record<string, PartPose | undefined> = {
          torso: { dy: s * 0.016 },
          cage_head: { dy: s * 0.02, rot: s * 0.03 },
          legs: { sy: 1 - Math.max(0, s) * 0.012 },
        };
        if (flail) {
          out.flail = { rot: s * 0.12 };
          out.power_arm = { rot: -s * 0.05, dy: s * 0.014 };
        } else {
          out.left_blade = { rot: s * 0.06 };
          out.right_blade = { rot: -s * 0.06 };
        }
        return out;
      }
      if (clip === 'walk') {
        const out: Record<string, PartPose | undefined> = {
          legs: { dx: s * 0.07, dy: -Math.max(0, Math.cos(p)) * 0.09, rot: -s * 0.16 },
          torso: { rot: s * 0.05 },
          cage_head: { rot: -s * 0.04 },
        };
        if (flail) {
          out.flail = { rot: -s * 0.24, dy: Math.abs(s) * 0.02 };
          out.power_arm = { rot: -s * 0.16 };
        } else {
          out.left_blade = { rot: -s * 0.18 };
          out.right_blade = { rot: -s * 0.18, dy: Math.abs(s) * 0.02 };
        }
        return out;
      }
      if (clip === 'windup') {
        const k = (i + 1) / n;
        const out: Record<string, PartPose | undefined> = {
          torso: { dy: -0.02 * k },
          cage_head: { dy: -0.015 * k },
        };
        if (flail) {
          // Chain-flail whirls overhead, faster every frame!
          out.flail = { rot: -1.35 * k, dy: -0.06 * k };
          out.power_arm = { rot: -0.3 * k, dy: -0.02 * k };
        } else {
          // Both arm-blades coil inward for the cross slash
          out.left_blade = { rot: 0.55 * k, dx: 0.03 * k };
          out.right_blade = { rot: -0.55 * k, dx: -0.03 * k };
        }
        return out;
      }
      const out: Record<string, PartPose | undefined> = {
        torso: { rot: flail ? 0.1 : 0.05 },
        cage_head: { dy: 0.02 },
      };
      if (flail) {
        const slamRot = [0.95, 1.05, 0.45, 0.08][i % 4];
        out.flail = { rot: slamRot, dy: slamRot * 0.06, dx: slamRot * 0.05 };
        out.power_arm = { rot: slamRot * 0.4 };
      } else {
        // Crossing X-slash: blades sweep through each other
        const x = [0.75, 0.9, 0.4, 0.06][i % 4];
        out.left_blade = { rot: x, dx: x * 0.06 };
        out.right_blade = { rot: -x, dx: -x * 0.06 };
      }
      return out;
    },
    overlay: (ctx, w, h, clip, i, n) => {
      const p = (i / n) * RIG_TAU;
      const charging = clip === 'windup';
      const intensity = charging ? 0.4 + ((i + 1) / n) * 0.5 : 0.16 + (Math.sin(p) + 1) * 0.1;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = intensity;
      ctx.fillStyle = opts.glow;
      if (flail) {
        // Rune-cage halo above the cage helmet + hot flail head
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.14, w * (charging ? 0.16 : 0.1), 0, RIG_TAU);
        ctx.fill();
        ctx.globalAlpha = intensity * 0.8;
        ctx.beginPath();
        ctx.arc(w * 0.12, h * (flail ? 0.62 : 0.5), w * 0.07, 0, RIG_TAU);
        ctx.fill();
      } else {
        // Violet crack pulses across the chest plating
        for (let k = 0; k < 3; k++) {
          const cy = h * (0.34 + 0.12 * k);
          const cw = w * (0.14 + 0.06 * Math.sin(p + k * 1.9));
          ctx.fillRect(w * 0.5 - cw / 2, cy, cw, Math.max(1.5, h * 0.012));
        }
      }
      ctx.restore();
    },
  };
}

/* ---- 12 story NPCs (front-facing chibi humans, per-character props) ---- */
Object.assign(SPRITE_RIG_SPECS, {
  npc_vigil: storyNpcSpec({
    prop: { id: 'prop', rect: { x: 0.56, y: 0.44, w: 0.40, h: 0.44, px: 0.62, py: 0.52 } },
    glow: 'rgba(251, 191, 36, 0.85)',
  }),
  npc_archivist: storyNpcSpec({
    prop: { id: 'prop', rect: { x: 0.58, y: 0.2, w: 0.38, h: 0.44, px: 0.63, py: 0.34 } },
    glow: 'rgba(147, 197, 253, 0.5)',
  }),
  npc_quartermaster: storyNpcSpec({
    prop: { id: 'prop', rect: { x: 0.06, y: 0.36, w: 0.42, h: 0.38, px: 0.30, py: 0.46 } },
  }),
  npc_mera: storyNpcSpec({
    prop: { id: 'prop', rect: { x: 0.32, y: 0.5, w: 0.36, h: 0.38, px: 0.50, py: 0.6 } },
    glow: 'rgba(253, 224, 71, 0.85)',
  }),
  npc_kaelen: storyNpcSpec({
    back: { id: 'cape', rect: { x: 0.22, y: 0.28, w: 0.56, h: 0.58, px: 0.50, py: 0.32 } },
    prop: { id: 'prop', rect: { x: 0.0, y: 0.42, w: 0.36, h: 0.36, px: 0.18, py: 0.5 } },
    glow: 'rgba(248, 113, 113, 0.4)',
  }),
  npc_brokenshield: storyNpcSpec({
    prop: { id: 'prop', rect: { x: 0.0, y: 0.3, w: 0.38, h: 0.52, px: 0.20, py: 0.44 } },
  }),
  npc_courier: storyNpcSpec({
    prop: { id: 'prop', rect: { x: 0.56, y: 0.32, w: 0.40, h: 0.32, px: 0.63, py: 0.42 } },
  }),
  npc_darian_echo: storyNpcSpec({
    prop: { id: 'prop', rect: { x: 0.6, y: 0.08, w: 0.36, h: 0.66, px: 0.66, py: 0.3 } },
    glow: 'rgba(125, 211, 252, 0.6)',
  }),
  npc_lampwright_talk: storyNpcSpec({
    prop: { id: 'prop', rect: { x: 0.56, y: 0.44, w: 0.38, h: 0.44, px: 0.63, py: 0.54 } },
    glow: 'rgba(196, 181, 253, 0.8)',
  }),
  npc_blacksmith: storyNpcSpec({
    prop: { id: 'prop', rect: { x: 0.58, y: 0.32, w: 0.42, h: 0.46, px: 0.64, py: 0.42 } },
    glow: 'rgba(251, 146, 60, 0.85)',
  }),
  npc_aria: storyNpcSpec({
    back: { id: 'cape', rect: { x: 0.24, y: 0.26, w: 0.52, h: 0.6, px: 0.50, py: 0.3 } },
    glow: 'rgba(224, 242, 254, 0.45)',
  }),
  npc_peddler: storyNpcSpec({
    back: { id: 'pack', rect: { x: 0.14, y: 0.02, w: 0.72, h: 0.48, px: 0.50, py: 0.3 } },
  }),
});

/* ---- 10 act bosses: 4 dedicated body-plans, zero shared template ---- */
Object.assign(SPRITE_RIG_SPECS, {
  // Plan 1 — armored shield/axe & halberd lords
  boss_act01_otto: armoredLordSpec({
    facing: 1,
    weapon: { x: 0.6, y: 0.26, w: 0.40, h: 0.56, px: 0.66, py: 0.42 },
    shield: { x: 0.0, y: 0.2, w: 0.28, h: 0.58, px: 0.14, py: 0.5 },
    cape: { x: 0.34, y: 0.24, w: 0.32, h: 0.5, px: 0.49, py: 0.28 },
    glow: 'rgba(245, 158, 11, 0.9)',
  }),
  boss_act04_rin: armoredLordSpec({
    facing: 1,
    weapon: { x: 0.64, y: 0.0, w: 0.34, h: 0.94, px: 0.72, py: 0.4 },
    cape: { x: 0.24, y: 0.2, w: 0.46, h: 0.56, px: 0.44, py: 0.26 },
    glow: 'rgba(56, 189, 248, 0.9)',
  }),
  boss_act06_hall: armoredLordSpec({
    facing: -1,
    weapon: { x: 0.0, y: 0.28, w: 0.42, h: 0.62, px: 0.36, py: 0.44 },
    cape: { x: 0.44, y: 0.18, w: 0.44, h: 0.6, px: 0.56, py: 0.26 },
    glow: 'rgba(249, 115, 22, 0.9)',
  }),
  boss_warden: armoredLordSpec({
    facing: 1,
    weapon: { x: 0.56, y: 0.22, w: 0.44, h: 0.64, px: 0.63, py: 0.4 },
    shield: { x: 0.0, y: 0.24, w: 0.28, h: 0.54, px: 0.15, py: 0.48 },
    cape: { x: 0.32, y: 0.22, w: 0.36, h: 0.54, px: 0.47, py: 0.28 },
    glow: 'rgba(251, 146, 60, 0.95)',
  }),

  // Plan 2 — twin-headed barrow hound
  boss_act02_twinfang: twinfangSpec,

  // Plan 3 — floating specters / robed casters
  boss_act03_shade: floatingSpecterSpec({
    facing: -1,
    weapon: { x: 0.0, y: 0.16, w: 0.44, h: 0.74, px: 0.34, py: 0.4 },
    mist: 'rgba(167, 139, 250, 0.75)',
  }),
  boss_act07_deacon: floatingSpecterSpec({
    facing: 1,
    weapon: { x: 0.6, y: 0.0, w: 0.32, h: 0.96, px: 0.70, py: 0.36 },
    mist: 'rgba(239, 68, 68, 0.7)',
  }),
  boss_act10_lampwright: floatingSpecterSpec({
    facing: 1,
    weapon: { x: 0.0, y: 0.02, w: 0.36, h: 0.92, px: 0.26, py: 0.36 },
    mist: 'rgba(125, 211, 252, 0.7)',
    lantern: 'rgba(251, 191, 36, 0.9)',
  }),

  // Plan 4 — heavy war-machines
  boss_act05_cagemaster: warMachineSpec({ variant: 'flail', facing: 1, glow: 'rgba(192, 132, 252, 0.9)' }),
  boss_act08_ironvisage: warMachineSpec({ variant: 'blades', facing: 1, glow: 'rgba(168, 85, 247, 0.95)' }),
});

function getOrBuildAnimAtlas(spriteKey: string, templateKey?: Vol1RigTemplate): SpriteAnimAtlas {
  const version = getAssetsVersion();
  const existing = atlasCache.get(spriteKey);
  if (existing && existing.version === version) {
    return existing;
  }

  const sprite = getEntitySprite(spriteKey);
  const spec: SpriteRigSpec =
    SPRITE_RIG_SPECS[spriteKey] ||
    (templateKey ? VOL1_RIG_TEMPLATES[templateKey] : undefined) || {
      naturalFacing: 1,
      parts: [{ id: 'body', rect: { x: 0, y: 0, w: 1, h: 1, px: 0.5, py: 0.5 } }],
      pose: () => ({}),
    };

  const extractedParts = spec.parts.map((p) => ({
    id: p.id,
    rect: p.rect,
    canvas: extractPartCanvas(sprite.canvas, p.rect),
  }));

  const clips: Record<AnimClipName, BakedFrame[]> = {
    idle: [],
    walk: [],
    windup: [],
    attack: [],
  };

  (Object.keys(CLIP_FRAME_COUNTS) as AnimClipName[]).forEach((clipName) => {
    const count = CLIP_FRAME_COUNTS[clipName];
    for (let f = 0; f < count; f++) {
      clips[clipName].push(bakeArticulatedFrame(sprite, extractedParts, spec, clipName, f, count));
    }
  });

  const atlas: SpriteAnimAtlas = {
    version,
    baseW: sprite.w,
    baseH: sprite.h,
    naturalFacing: spec.naturalFacing,
    clips,
  };
  atlasCache.set(spriteKey, atlas);
  return atlas;
}

/** Render a single baked multi-frame sprite with optional isolated hit-flash / status tint */
function drawBakedFrame(
  ctx: CanvasRenderingContext2D,
  frame: BakedFrame,
  x: number,
  y: number,
  flipX: number,
  scaleX: number,
  scaleY: number,
  rotation: number,
  tintColor: string | null
): void {
  const prevSmooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;

  if (!tintColor) {
    ctx.save();
    ctx.translate(x, y);
    if (rotation !== 0) ctx.rotate(rotation);
    ctx.scale(flipX * scaleX, scaleY);
    ctx.drawImage(frame.canvas, -frame.anchorX, -frame.anchorY, frame.w, frame.h);
    ctx.restore();
    ctx.imageSmoothingEnabled = prevSmooth;
    return;
  }

  // Render onto isolated offscreen buffer so source-atop tint never leaks onto floor tiles
  const fw = frame.canvas.width;
  const fh = frame.canvas.height;
  const { canvas: buf, ctx: bctx } = getNpcTintBuffer(fw + 8, fh + 8);
  bctx.clearRect(0, 0, fw + 8, fh + 8);
  bctx.imageSmoothingEnabled = false;
  bctx.globalCompositeOperation = 'source-over';
  bctx.drawImage(frame.canvas, 0, 0);
  bctx.globalCompositeOperation = 'source-atop';
  bctx.fillStyle = tintColor;
  bctx.fillRect(0, 0, fw, fh);
  bctx.globalCompositeOperation = 'source-over';

  ctx.save();
  ctx.translate(x, y);
  if (rotation !== 0) ctx.rotate(rotation);
  ctx.scale(flipX * scaleX, scaleY);
  ctx.drawImage(buf, 0, 0, fw, fh, -frame.anchorX, -frame.anchorY, frame.w, frame.h);
  ctx.restore();
  ctx.imageSmoothingEnabled = prevSmooth;
}

// ============================================================================
// PUBLIC NPC / MONSTER / BOSS RENDERERS (PRESERVING ALL ENGINE INTERFACES)
// ============================================================================

export interface PetRenderState {
  x: number;
  y: number;
  facing: number;
  walkPhase: number;
  moveBlend: number;
  pounceTimer: number;
  worldTime: number;
}

export function renderArticulatedCat(ctx: CanvasRenderingContext2D, pet: PetRenderState): void {
  const atlas = getOrBuildAnimAtlas('pet_cat');
  let clip: AnimClipName = 'idle';
  let frameIdx = 0;

  if (pet.pounceTimer > 0) {
    clip = 'attack';
    const progress = 1 - Math.max(0, Math.min(1, pet.pounceTimer / 0.24));
    frameIdx = Math.min(atlas.clips.attack.length - 1, Math.floor(progress * atlas.clips.attack.length));
  } else if (pet.moveBlend > 0.14) {
    clip = 'walk';
    const norm = ((pet.walkPhase / (Math.PI * 2)) % 1 + 1) % 1;
    frameIdx = Math.floor(norm * atlas.clips.walk.length);
  } else {
    clip = 'idle';
    frameIdx = Math.floor(pet.worldTime * 4.5) % atlas.clips.idle.length;
  }

  const frame = atlas.clips[clip][frameIdx];
  const flipX = pet.facing < 0 ? -1 : 1;
  drawBakedFrame(ctx, frame, pet.x, pet.y - 1, flipX, 1, 1, 0, null);
}

export function renderArticulatedMerchant(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  playerX: number,
  playerY: number,
  worldTime: number
): void {
  const atlas = getOrBuildAnimAtlas('merchant_npc');
  const dist = Math.hypot(playerX - x, playerY - y);
  const near = dist < 115;
  const clip: AnimClipName = near ? 'windup' : 'idle';
  const fps = near ? 6 : 4;
  const frames = atlas.clips[clip];
  const frame = frames[Math.floor(worldTime * fps) % frames.length];
  const flipX = playerX < x - 8 ? -1 : 1;

  // Soft arcane lantern aura behind the merchant
  const auraR = 20 + Math.sin(worldTime * 4.2) * 2.5 + (near ? 4 : 0);
  const grad = ctx.createRadialGradient(x, y - 4, 2, x, y - 4, auraR);
  grad.addColorStop(0, near ? 'rgba(250, 204, 21, 0.32)' : 'rgba(168, 85, 247, 0.24)');
  grad.addColorStop(1, 'rgba(168, 85, 247, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y - 4, auraR, 0, Math.PI * 2);
  ctx.fill();

  drawBakedFrame(ctx, frame, x, y, flipX, 1, 1, 0, null);

  // Orbiting miniature golden arcane motes
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    const a = worldTime * 2.2 + (i * Math.PI * 2) / 3;
    const mx = x + Math.cos(a) * 16;
    const my = y - 8 + Math.sin(a) * 5;
    ctx.fillStyle = near ? 'rgba(254, 240, 138, 0.85)' : 'rgba(216, 180, 254, 0.72)';
    ctx.fillRect(Math.round(mx) - 1, Math.round(my) - 1, 2, 2);
  }
  ctx.restore();
}

export function renderArticulatedDummy(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  hitFlash: number,
  worldTime: number
): void {
  const atlas = getOrBuildAnimAtlas('dummy');
  const clip: AnimClipName = hitFlash > 0 ? 'attack' : 'idle';
  const frames = atlas.clips[clip];
  const frameIdx =
    hitFlash > 0
      ? Math.min(frames.length - 1, Math.floor((1 - Math.min(1, hitFlash / 0.16)) * frames.length))
      : Math.floor(worldTime * 2.5) % frames.length;
  const frame = frames[frameIdx];
  const wobbleRot = hitFlash > 0 ? Math.sin(hitFlash * 55) * 0.18 : 0;

  drawBakedFrame(
    ctx,
    frame,
    x,
    y,
    1,
    1,
    1,
    wobbleRot,
    hitFlash > 0 ? 'rgba(255, 255, 255, 0.55)' : null
  );
}

/** Deterministic djb2-style string hash for per-entity idle phase staggering. */
function stableIdHash(id: string): number {
  let h = 5381;
  for (let i = 0; i < id.length; i++) {
    h = ((h << 5) + h + id.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

/**
 * Static per-entity idle phase offset (0..3.663s). Same-screen rigs start
 * their breathing cycle at different points without any rate change.
 */
function idlePhaseOffset(entityId: number): number {
  return (stableIdHash(String(entityId)) % 100) * 0.037;
}

/** Main unified multi-frame sprite renderer for all standard, Vol 1 90-mob, and boss sprites */
export function renderArticulatedEnemy(ctx: CanvasRenderingContext2D, e: EnemyEntity, worldTime: number): void {
  const vol1Def = e.mobId ? VOL1_MOB_BY_ID[e.mobId] : undefined;
  const atlasKey = e.mobId && vol1Def ? e.mobId : e.type;
  const atlas = getOrBuildAnimAtlas(atlasKey, vol1Def?.rigTemplate);
  const move = e.moveBlend ?? 0;
  const attackAnim = e.attackAnim ?? 0;

  // Choose active multi-frame animation clip & frame index
  let clip: AnimClipName = 'idle';
  let frameIdx = 0;

  const isTurret = e.type === 'cursed_turret' || vol1Def?.rigTemplate === 'turret_pillar';
  const isBlob = e.type === 'slime_bomber' || vol1Def?.rigTemplate === 'slime_blob';

  if (attackAnim > 0.02) {
    clip = 'attack';
    const progress = 1 - Math.max(0, Math.min(1, attackAnim));
    frameIdx = Math.min(atlas.clips.attack.length - 1, Math.floor(progress * atlas.clips.attack.length));
  } else if (e.state === 'windup' || e.state === 'charge') {
    clip = 'windup';
    if (e.state === 'charge') {
      frameIdx = Math.floor(worldTime * 11) % atlas.clips.windup.length;
    } else {
      const windupProgress = 1 - Math.max(0, Math.min(1, e.stateTimer / 0.72));
      frameIdx = Math.min(atlas.clips.windup.length - 1, Math.floor(windupProgress * atlas.clips.windup.length));
    }
  } else if (move > 0.12 && !isTurret) {
    clip = 'walk';
    const wp = e.walkPhase ?? worldTime * 7;
    const norm = ((wp / (Math.PI * 2)) % 1 + 1) % 1;
    frameIdx = Math.floor(norm * atlas.clips.walk.length);
  } else {
    clip = 'idle';
    // Idle cadence: e.animTime is engine-internal bookkeeping advanced at 6x
    // speed (engine.ts updateEnemies), so it must NEVER feed the idle frame
    // index — mixing it in made idle run at (1+6)*fps ≈ 40fps (the reported
    // high-frequency jitter). Derive the index from worldTime alone at a
    // calm, class-tiered rate, plus a static phase offset hashed from e.id
    // so same-screen NPCs breathe out of step without speeding up.
    //   story npc 2.2fps (4 frames ≈ 1.82s per breathing cycle)
    //   boss      3.8fps (heavy, stately)
    //   mob/elite 4.4fps (lively but not hyperactive)
    const fps = e.entityClass === 'npc' ? 2.2 : e.isBoss ? 3.8 : 4.4;
    frameIdx =
      Math.floor((worldTime + idlePhaseOffset(e.id)) * fps) % atlas.clips.idle.length;
  }

  const frame = atlas.clips[clip][frameIdx];

  // Respect the sprite sheet's natural facing direction so weapons/cannons always point toward the target
  let flipX = 1;
  if (atlas.naturalFacing === 1) {
    flipX = e.facing < 0 ? -1 : 1;
  } else if (atlas.naturalFacing === -1) {
    flipX = e.facing > 0 ? -1 : 1;
  } else if (!isTurret && !isBlob) {
    flipX = e.facing < 0 ? -1 : 1;
  }

  // Enraged boss subtle fiery aura behind sprite
  if (e.isBoss && e.enraged) {
    const auraR = e.radius * 1.45 + Math.sin(worldTime * 9) * 3;
    const col =
      e.type === 'boss_archlich'
        ? 'rgba(56, 189, 248, 0.34)'
        : e.type === 'boss_warden'
        ? 'rgba(251, 146, 60, 0.34)'
        : 'rgba(239, 68, 68, 0.38)';
    const g = ctx.createRadialGradient(e.x, e.y, e.radius * 0.25, e.x, e.y, auraR);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(e.x, e.y, auraR, 0, Math.PI * 2);
    ctx.fill();
  }

  // Status / hit-flash tinting (cleanly isolated via offscreen buffer)
  let tintColor: string | null = null;
  if (e.hitFlash > 0) {
    tintColor = 'rgba(255, 255, 255, 0.72)';
  } else if (e.slowTimer > 0) {
    tintColor = 'rgba(56, 189, 248, 0.42)';
  } else if (e.poisonTimer > 0) {
    tintColor = 'rgba(74, 222, 128, 0.38)';
  }

  // Slight dynamic scale / spawn materialization
  let sx = 1;
  let sy = 1;
  let yOff = 0;
  if (e.state === 'spawning') {
    const prog = Math.max(0.15, 1 - e.stateTimer / 0.55);
    sx = 0.75 + prog * 0.25;
    sy = 0.75 + prog * 0.25;
    yOff = -(1 - prog) * 10;
  } else if (e.hitFlash > 0) {
    // Crisp impact hit-squash feedback
    sx = 1.07;
    sy = 0.93;
  }

  ctx.save();
  if (e.state === 'spawning') {
    ctx.globalAlpha = Math.max(0.2, 1 - e.stateTimer / 0.55);
  }
  drawBakedFrame(ctx, frame, e.x, e.y + yOff, flipX, sx, sy, 0, tintColor);
  ctx.restore();

  // Boss & caster orbiting elemental satellites (adds lively depth without obscuring pixel art)
  if (e.type === 'boss_archlich') {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const count = e.enraged ? 5 : 3;
    for (let i = 0; i < count; i++) {
      const a = worldTime * (e.state === 'windup' ? 5.2 : 2.6) + (i * Math.PI * 2) / count;
      const rx = e.x + Math.cos(a) * (e.radius * 1.15);
      const ry = e.y - 6 + Math.sin(a) * (e.radius * 0.45);
      ctx.fillStyle = 'rgba(186, 230, 253, 0.9)';
      ctx.beginPath();
      ctx.moveTo(rx, ry - 5);
      ctx.lineTo(rx + 3, ry);
      ctx.lineTo(rx, ry + 5);
      ctx.lineTo(rx - 3, ry);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else if (e.type === 'cursed_turret') {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const a = worldTime * (e.state === 'windup' ? 6.5 : 3.0) + (i * Math.PI * 2) / 3;
      const rx = e.x + Math.cos(a) * 16;
      const ry = e.y - 10 + Math.sin(a) * 6;
      ctx.fillStyle = 'rgba(216, 180, 254, 0.85)';
      ctx.fillRect(Math.round(rx) - 1, Math.round(ry) - 2, 3, 4);
    }
    ctx.restore();
  }
}
