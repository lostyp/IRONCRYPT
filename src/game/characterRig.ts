import { getAssetsVersion, getEntitySprite, getWeaponSprite, SpriteEntry } from './sprites';
import { HeroId, WeaponKind } from './types';

export type WeaponHoldStyle =
  | 'one_hand_pistol'
  | 'melee_cleaver'
  | 'two_hand_rifle'
  | 'two_hand_compact'
  | 'two_hand_heavy'
  | 'two_hand_polearm'
  | 'two_hand_staff';

export interface Vec2 {
  x: number;
  y: number;
}

/**
 * Per-Weapon Grip Data in normalized weapon sprite bounding-box coordinates [0..1]
 * (measured directly from sheet_weapons_pack so PrimaryHand, OffHand, and MuzzlePoint
 * lock pixel-accurately onto every weapon's trigger grip, foregrip, and barrel tip).
 *
 * WeaponSprite is positioned automatically inside WeaponPivot so that PrimaryHand
 * sits at `gripReach` from the hero's Q-style chibi chest pivot — ensuring every weapon
 * (from compact pistols to long railguns) sits naturally right in the hero's hand.
 */
export interface WeaponRigSpec {
  style: WeaponHoldStyle;
  /** Distance from chibi chest WeaponPivot to PrimaryHand (trigger grip) in world units. */
  gripReach: number;
  /** Vertical tweak for WeaponPivot (in world units) for heavy/melee posture. */
  gripDrop: number;
  /** Normalized [0..1] trigger grip coordinate on the weapon sprite (PrimaryHand — ABOVE weapon). */
  primaryU: number;
  primaryV: number;
  /** Normalized [0..1] foregrip coordinate on the weapon sprite (OffHand — BEHIND weapon), or null if 1-handed. */
  offU: number | null;
  offV: number | null;
  /** Normalized [0..1] barrel tip / blade tip coordinate (MuzzlePoint). */
  muzzleU: number;
  muzzleV: number;
  recoilKick: number;
  recoilPitch: number;
  pumpAction?: boolean;
  useShield?: boolean;
}

export const WEAPON_RIG_SPECS: Record<string, WeaponRigSpec> = {
  // Curved wooden pistol grip (one-handed, OffHand hidden)
  rusty_revolver: {
    style: 'one_hand_pistol',
    gripReach: 5.4,
    gripDrop: 0.0,
    primaryU: 0.14,
    primaryV: 0.72,
    offU: null,
    offV: null,
    muzzleU: 0.97,
    muzzleV: 0.25,
    recoilKick: 2.6,
    recoilPitch: 0.28,
  },
  // Heavy cleaver wooden hilt (one-handed + off-hand chibi heater shield)
  butchers_knife: {
    style: 'melee_cleaver',
    gripReach: 5.6,
    gripDrop: 0.4,
    primaryU: 0.14,
    primaryV: 0.62,
    offU: null,
    offV: null,
    muzzleU: 0.92,
    muzzleV: 0.36,
    recoilKick: 1.8,
    recoilPitch: 0.14,
    useShield: true,
  },
  // Double-barrel shotgun: trigger stock + wooden pump foregrip
  scattergun: {
    style: 'two_hand_rifle',
    gripReach: 4.4,
    gripDrop: 0.4,
    primaryU: 0.36,
    primaryV: 0.60,
    offU: 0.72,
    offV: 0.56,
    muzzleU: 0.98,
    muzzleV: 0.32,
    recoilKick: 4.0,
    recoilPitch: 0.26,
    pumpAction: true,
  },
  // Steampunk SMG: rear pistol grip + forward drum cradle
  pulse_smg: {
    style: 'two_hand_compact',
    gripReach: 4.6,
    gripDrop: 0.3,
    primaryU: 0.16,
    primaryV: 0.76,
    offU: 0.58,
    offV: 0.64,
    muzzleU: 0.98,
    muzzleV: 0.36,
    recoilKick: 2.1,
    recoilPitch: 0.12,
  },
  // Venom crossbow: rear stock grip + front stock cradle
  venom_crossbow: {
    style: 'two_hand_rifle',
    gripReach: 4.6,
    gripDrop: 0.2,
    primaryU: 0.24,
    primaryV: 0.56,
    offU: 0.56,
    offV: 0.54,
    muzzleU: 0.96,
    muzzleV: 0.45,
    recoilKick: 2.6,
    recoilPitch: 0.14,
  },
  // Frost lance rifle: trigger grip + mid-shaft foregrip
  frost_lance: {
    style: 'two_hand_polearm',
    gripReach: 4.2,
    gripDrop: 0.4,
    primaryU: 0.30,
    primaryV: 0.66,
    offU: 0.62,
    offV: 0.56,
    muzzleU: 0.98,
    muzzleV: 0.48,
    recoilKick: -2.8,
    recoilPitch: 0.08,
  },
  // Cyan plasma pistol (one-handed, OffHand hidden)
  twin_plasma: {
    style: 'one_hand_pistol',
    gripReach: 5.4,
    gripDrop: 0.0,
    primaryU: 0.18,
    primaryV: 0.72,
    offU: null,
    offV: null,
    muzzleU: 0.97,
    muzzleV: 0.34,
    recoilKick: 2.3,
    recoilPitch: 0.20,
  },
  // Heavy arc railgun: thumbhole grip + front coil foregrip
  arc_railgun: {
    style: 'two_hand_heavy',
    gripReach: 4.0,
    gripDrop: 0.5,
    primaryU: 0.27,
    primaryV: 0.74,
    offU: 0.64,
    offV: 0.66,
    muzzleU: 0.98,
    muzzleV: 0.42,
    recoilKick: 4.2,
    recoilPitch: 0.18,
  },
  // Heavy hellfire launcher: rear grip + front vertical foregrip
  hellfire_launcher: {
    style: 'two_hand_heavy',
    gripReach: 4.2,
    gripDrop: 0.4,
    primaryU: 0.32,
    primaryV: 0.72,
    offU: 0.62,
    offV: 0.74,
    muzzleU: 0.95,
    muzzleV: 0.44,
    recoilKick: 4.5,
    recoilPitch: 0.24,
  },
  // Sunbreaker mage staff: dual shaft hands
  sunbreaker_staff: {
    style: 'two_hand_staff',
    gripReach: 4.4,
    gripDrop: 0.2,
    primaryU: 0.28,
    primaryV: 0.56,
    offU: 0.58,
    offV: 0.52,
    muzzleU: 0.92,
    muzzleV: 0.46,
    recoilKick: -2.0,
    recoilPitch: 0.12,
  },
};

export function getWeaponRigSpec(weaponId: string): WeaponRigSpec {
  return WEAPON_RIG_SPECS[weaponId] || WEAPON_RIG_SPECS.rusty_revolver;
}

export interface KnightPoseInput {
  heroId?: HeroId;
  x: number;
  y: number;
  facing: number;
  aimAngle: number;
  walkPhase: number;
  moveBlend: number;
  moveAngle: number;
  recoil: number;
  meleeSwing: number;
  meleeDir: number;
  dashTimer: number;
  skillAnim?: number;
  hasteActive?: boolean;
  worldTime: number;
  weaponId: string;
  weaponKind: WeaponKind;
  weaponColor: string;
}

export interface KnightRenderOptions {
  alpha?: number;
  tintColor?: string;
}

// ============================================================================
// SOUL KNIGHT Q-STYLE CHIBI HERO + CHILD-HAND NODE HIERARCHY
//
// Scene Tree:
//   PlayerBody (chunky 1.8-head-tall armless Q-style chibi: big head, squat torso, stubby boots)
//     └── WeaponPivot (anchored at chibi chest height, rotates 360° toward aim)
//           └── WeaponSprite (aligned so PrimaryHand sits cleanly at gripReach)
//                 ├── OffHand     (child sprite BEHIND WeaponSprite cradling foregrip; null if 1H)
//                 ├── PrimaryHand (child sprite ABOVE WeaponSprite clasping trigger grip)
//                 └── MuzzlePoint (child marker at barrel tip for projectiles & muzzle flashes)
// ============================================================================

type HeroClipName = 'idle' | 'walk' | 'skill' | 'attack';

interface HeroPartRect {
  x: number;
  y: number;
  w: number;
  h: number;
  px: number;
  py: number;
}

interface HeroPartPose {
  dx?: number;
  dy?: number;
  rot?: number;
  sx?: number;
  sy?: number;
}

interface ArmMaskSpec {
  yMin: number;
  yMax: number;
  keepLeftX: number;
  keepRightX: number;
}

interface BakedCompositeFrame {
  canvas: HTMLCanvasElement;
  w: number;
  h: number;
  anchorX: number;
  anchorY: number;
}

interface HeroRigSpec {
  handColor: string;
  handLight: string;
  handShadow: string;
  shieldFace: string;
  shieldRim: string;
  shieldCross: string;
  skillGlow: string;
  /** Normalized Y fraction [0..1] of this hero's chest center on the Q-style sprite. */
  chestYFrac: number;
  /** Optional subtle trim mask for heroes whose base sprite includes hanging side sleeves/hands. */
  armMask: ArmMaskSpec | null;
  parts: Array<{ id: string; rect: HeroPartRect }>;
  pose: (clip: HeroClipName, frameIdx: number, frameCount: number) => Record<string, HeroPartPose | undefined>;
  rootPose?: (clip: HeroClipName, frameIdx: number, frameCount: number) => HeroPartPose;
  overlay?: (
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    clip: HeroClipName,
    frameIdx: number,
    frameCount: number
  ) => void;
}

const HERO_CLIP_COUNTS: Record<HeroClipName, number> = {
  idle: 4,
  walk: 6,
  skill: 4,
  attack: 4,
};

const HERO_RIG_SPECS: Record<HeroId, HeroRigSpec> = {
  // 1. Sir Rowan — Q-Style Chibi Iron Knight (armless steel pauldrons, huge helmet + red plume)
  iron_knight: {
    handColor: '#94a3b8',
    handLight: '#e2e8f0',
    handShadow: '#475569',
    shieldFace: '#64748b',
    shieldRim: '#cbd5e1',
    shieldCross: '#f59e0b',
    skillGlow: 'rgba(56, 189, 248, 0.72)',
    chestYFrac: 0.72,
    armMask: null,
    parts: [
      { id: 'left_leg', rect: { x: 0.18, y: 0.80, w: 0.34, h: 0.20, px: 0.38, py: 0.82 } },
      { id: 'right_leg', rect: { x: 0.48, y: 0.80, w: 0.36, h: 0.20, px: 0.64, py: 0.82 } },
      { id: 'torso', rect: { x: 0.12, y: 0.56, w: 0.76, h: 0.32, px: 0.50, py: 0.70 } },
      { id: 'head', rect: { x: 0.04, y: 0.0, w: 0.92, h: 0.64, px: 0.52, py: 0.58 } },
    ],
    rootPose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'walk') return { dy: -Math.abs(Math.sin(p)) * 0.075 };
      if (clip === 'skill') return { rot: 0.16, dx: 0.08, sx: 1.08, sy: 0.93 };
      if (clip === 'attack') {
        const kick = [1, 0.5, 0.15, 0][i % 4];
        return { dx: -kick * 0.055 };
      }
      return {};
    },
    pose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      const s = Math.sin(p);
      if (clip === 'walk') {
        return {
          left_leg: { dx: s * 0.09, dy: -Math.max(0, Math.cos(p)) * 0.08, rot: -s * 0.24 },
          right_leg: { dx: -s * 0.09, dy: -Math.max(0, -Math.cos(p)) * 0.08, rot: s * 0.24 },
          torso: { rot: s * 0.05 },
          head: { dy: Math.abs(s) * 0.025, rot: -s * 0.045 },
        };
      }
      if (clip === 'skill') {
        return {
          left_leg: { dx: -0.09, rot: 0.30 },
          right_leg: { dx: 0.08, dy: -0.05, rot: -0.24 },
          head: { dx: 0.03, rot: 0.06 },
        };
      }
      if (clip === 'attack') {
        const k = [1, 0.5, 0.15, 0][i % 4];
        return { torso: { rot: -0.06 * k }, head: { dx: -0.025 * k } };
      }
      const br = s * 0.025;
      return { torso: { dy: br }, head: { dy: br * 1.2, rot: s * 0.03 } };
    },
  },

  // 2. Kaelen — Q-Style Chibi Blitz Striker (big spiky blonde hair, bright blue eyes, armless tunic)
  blitz_striker: {
    handColor: '#f5b88a',
    handLight: '#fde0c2',
    handShadow: '#b87a52',
    shieldFace: '#0284c7',
    shieldRim: '#fde047',
    shieldCross: '#e0f2fe',
    skillGlow: 'rgba(56, 189, 248, 0.80)',
    chestYFrac: 0.69,
    armMask: null,
    parts: [
      { id: 'left_leg', rect: { x: 0.20, y: 0.80, w: 0.32, h: 0.20, px: 0.38, py: 0.82 } },
      { id: 'right_leg', rect: { x: 0.50, y: 0.80, w: 0.34, h: 0.20, px: 0.64, py: 0.82 } },
      { id: 'torso', rect: { x: 0.16, y: 0.55, w: 0.68, h: 0.32, px: 0.50, py: 0.70 } },
      { id: 'head', rect: { x: 0.04, y: 0.0, w: 0.92, h: 0.60, px: 0.52, py: 0.54 } },
    ],
    rootPose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'walk') return { dy: -Math.abs(Math.sin(p)) * 0.085, rot: 0.05 };
      if (clip === 'skill') return { rot: 0.18, dx: 0.09, dy: -0.04, sx: 1.08, sy: 0.93 };
      if (clip === 'attack') {
        const k = [1, 0.45, 0.1, 0][i % 4];
        return { dx: k * 0.045 };
      }
      return {};
    },
    pose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      const s = Math.sin(p);
      if (clip === 'walk') {
        return {
          left_leg: { dx: s * 0.10, dy: -Math.max(0, Math.cos(p)) * 0.09, rot: -s * 0.28 },
          right_leg: { dx: -s * 0.10, dy: -Math.max(0, -Math.cos(p)) * 0.09, rot: s * 0.28 },
          torso: { rot: s * 0.06 },
          head: { dy: Math.abs(s) * 0.025, rot: -s * 0.055 },
        };
      }
      if (clip === 'skill') {
        return {
          left_leg: { dx: -0.10, rot: 0.34 },
          right_leg: { dx: 0.09, dy: -0.06, rot: -0.28 },
          head: { dx: 0.03, rot: 0.05 },
        };
      }
      const br = s * 0.025;
      return { torso: { dy: br }, head: { dy: br * 1.25, rot: s * 0.035 } };
    },
    overlay: (ctx, w, h, clip, i) => {
      if (clip === 'skill') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(56, 189, 248, 0.85)' : 'rgba(250, 204, 21, 0.80)';
        ctx.lineWidth = Math.max(2, w * 0.045);
        ctx.beginPath();
        ctx.moveTo(w * 0.05, h * 0.42);
        ctx.lineTo(w * 0.45, h * 0.42);
        ctx.moveTo(w * 0.0, h * 0.68);
        ctx.lineTo(w * 0.38, h * 0.68);
        ctx.stroke();
        ctx.restore();
      }
    },
  },

  // 3. Seraphina — Q-Style Chibi Spirit Summoner (heterochromia eyes, floral kimono, pleated skirt)
  aeon_summoner: {
    handColor: '#fbd4b4',
    handLight: '#ffefe0',
    handShadow: '#c78f6c',
    shieldFace: '#0891b2',
    shieldRim: '#e0f2fe',
    shieldCross: '#fde047',
    skillGlow: 'rgba(34, 211, 238, 0.82)',
    chestYFrac: 0.67,
    armMask: { yMin: 0.60, yMax: 0.84, keepLeftX: 0.28, keepRightX: 0.76 },
    parts: [
      { id: 'skirt', rect: { x: 0.18, y: 0.72, w: 0.68, h: 0.28, px: 0.52, py: 0.74 } },
      { id: 'torso', rect: { x: 0.16, y: 0.54, w: 0.72, h: 0.28, px: 0.52, py: 0.66 } },
      { id: 'head', rect: { x: 0.04, y: 0.0, w: 0.92, h: 0.59, px: 0.52, py: 0.53 } },
    ],
    rootPose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'walk') return { dy: -Math.abs(Math.sin(p)) * 0.065 };
      if (clip === 'skill') {
        const lift = Math.sin(((i + 1) / n) * Math.PI);
        return { dy: -lift * 0.11 };
      }
      return {};
    },
    pose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      const s = Math.sin(p);
      if (clip === 'walk') {
        return {
          skirt: { rot: s * 0.09, sx: 1 + Math.abs(s) * 0.04 },
          torso: { rot: -s * 0.04, dy: Math.abs(s) * 0.015 },
          head: { rot: s * 0.035, dy: Math.abs(s) * 0.025 },
        };
      }
      if (clip === 'skill') {
        const k = (i + 1) / n;
        return {
          skirt: { sx: 1 + 0.08 * k, sy: 1 + 0.04 * k },
          torso: { dy: -0.03 * k },
          head: { dy: -0.04 * k, rot: -0.05 * k },
        };
      }
      const br = s * 0.022;
      return {
        skirt: { sx: 1 + s * 0.02 },
        torso: { dy: br },
        head: { dy: br * 1.25, rot: s * 0.03 },
      };
    },
    overlay: (ctx, w, h, clip, i, n) => {
      if (clip === 'skill') {
        const k = (i + 1) / n;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = `rgba(103, 232, 249, ${(0.55 + k * 0.4).toFixed(2)})`;
        ctx.lineWidth = Math.max(2, w * 0.045);
        ctx.beginPath();
        ctx.ellipse(w * 0.5, h * 0.90, w * (0.40 + k * 0.18), h * 0.12, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    },
  },

  // 4. Vaelor — Q-Style Chibi Crimson Ronin (round shades, cheek scar, high-collared crimson coat)
  crimson_ronin: {
    handColor: '#475569',
    handLight: '#94a3b8',
    handShadow: '#1e293b',
    shieldFace: '#7f1d1d',
    shieldRim: '#fbbf24',
    shieldCross: '#f87171',
    skillGlow: 'rgba(239, 68, 68, 0.85)',
    chestYFrac: 0.69,
    armMask: { yMin: 0.60, yMax: 0.88, keepLeftX: 0.25, keepRightX: 0.77 },
    parts: [
      { id: 'left_leg', rect: { x: 0.20, y: 0.82, w: 0.30, h: 0.18, px: 0.38, py: 0.84 } },
      { id: 'right_leg', rect: { x: 0.50, y: 0.82, w: 0.32, h: 0.18, px: 0.64, py: 0.84 } },
      { id: 'torso', rect: { x: 0.10, y: 0.54, w: 0.80, h: 0.36, px: 0.50, py: 0.70 } },
      { id: 'head', rect: { x: 0.04, y: 0.0, w: 0.90, h: 0.59, px: 0.50, py: 0.53 } },
    ],
    rootPose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'walk') return { dy: -Math.abs(Math.sin(p)) * 0.065 };
      if (clip === 'skill') {
        const slam = [0.07, -0.02, 0.02, 0][i % 4];
        return { dy: slam, sx: 1 + slam * 1.2, sy: 1 - slam * 1.0 };
      }
      return {};
    },
    pose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      const s = Math.sin(p);
      if (clip === 'walk') {
        return {
          left_leg: { dx: s * 0.08, dy: -Math.max(0, Math.cos(p)) * 0.08 },
          right_leg: { dx: -s * 0.08, dy: -Math.max(0, -Math.cos(p)) * 0.08 },
          torso: { rot: s * 0.05 },
          head: { dy: Math.abs(s) * 0.02, rot: -s * 0.03 },
        };
      }
      if (clip === 'skill') {
        const burst = [1, 0.7, 0.3, 0][i % 4];
        return {
          torso: { dy: 0.03 * burst, sx: 1 + 0.08 * burst },
          head: { dy: 0.03 * burst },
        };
      }
      const br = s * 0.02;
      return { torso: { dy: br }, head: { dy: br * 1.2 } };
    },
    overlay: (ctx, w, h, clip, i) => {
      if (clip === 'skill' && i < 2) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = i === 0 ? 'rgba(248, 113, 113, 0.92)' : 'rgba(251, 146, 60, 0.65)';
        ctx.lineWidth = Math.max(2.5, w * 0.06);
        ctx.beginPath();
        ctx.ellipse(w * 0.5, h * 0.88, w * (0.46 + i * 0.14), h * 0.14, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    },
  },

  // 5. Nyxara — Q-Style Chibi Void Arcanist (gold hairsticks, crimson eyes, fur collar & gothic gown)
  void_arcanist: {
    handColor: '#e9d5ff',
    handLight: '#faf5ff',
    handShadow: '#a78bfa',
    shieldFace: '#3b0764',
    shieldRim: '#c084fc',
    shieldCross: '#fbbf24',
    skillGlow: 'rgba(192, 132, 252, 0.85)',
    chestYFrac: 0.68,
    armMask: { yMin: 0.61, yMax: 0.82, keepLeftX: 0.31, keepRightX: 0.77 },
    parts: [
      { id: 'gown', rect: { x: 0.12, y: 0.70, w: 0.78, h: 0.30, px: 0.50, py: 0.72 } },
      { id: 'torso', rect: { x: 0.16, y: 0.54, w: 0.70, h: 0.26, px: 0.50, py: 0.66 } },
      { id: 'head', rect: { x: 0.04, y: 0.0, w: 0.92, h: 0.59, px: 0.50, py: 0.52 } },
    ],
    rootPose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'walk') return { dy: Math.sin(p) * 0.05 - 0.02, rot: 0.04 };
      if (clip === 'skill') return { dy: -0.09 };
      return { dy: Math.sin(p) * 0.028 };
    },
    pose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      const s = Math.sin(p);
      if (clip === 'walk') {
        return {
          gown: { rot: s * 0.08, sx: 1 + s * 0.04 },
          torso: { dy: -s * 0.015 },
          head: { rot: -s * 0.03 },
        };
      }
      if (clip === 'skill') {
        const k = (i + 1) / n;
        return {
          gown: { sx: 1 + 0.09 * k, rot: Math.sin(p * 2) * 0.06 },
          torso: { dy: -0.03 * k },
          head: { dy: -0.04 * k },
        };
      }
      return {
        gown: { sx: 1 + s * 0.025 },
        torso: { dy: s * 0.02 },
        head: { dy: s * 0.025, rot: s * 0.03 },
      };
    },
    overlay: (ctx, w, h, clip, i) => {
      if (clip === 'skill') {
        const cols = ['#fb923c', '#38bdf8', '#c084fc'];
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 3; k++) {
          const a = i * 0.9 + (k * Math.PI * 2) / 3;
          ctx.fillStyle = cols[k];
          ctx.beginPath();
          ctx.arc(w * 0.5 + Math.cos(a) * w * 0.42, h * 0.50 + Math.sin(a) * h * 0.16, w * 0.08, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    },
  },

  // 6. Lyra — Q-Style Chibi Machina Tinkerer (oversized green goggles, blonde braids, armless olive vest)
  al_bhed_tinker: {
    handColor: '#92400e',
    handLight: '#d97706',
    handShadow: '#451a03',
    shieldFace: '#166534',
    shieldRim: '#f59e0b',
    shieldCross: '#4ade80',
    skillGlow: 'rgba(74, 222, 128, 0.85)',
    chestYFrac: 0.70,
    armMask: null,
    parts: [
      { id: 'left_leg', rect: { x: 0.22, y: 0.81, w: 0.30, h: 0.19, px: 0.40, py: 0.83 } },
      { id: 'right_leg', rect: { x: 0.50, y: 0.81, w: 0.34, h: 0.19, px: 0.64, py: 0.83 } },
      { id: 'torso', rect: { x: 0.16, y: 0.56, w: 0.68, h: 0.32, px: 0.52, py: 0.70 } },
      { id: 'head', rect: { x: 0.04, y: 0.0, w: 0.92, h: 0.62, px: 0.52, py: 0.54 } },
    ],
    rootPose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      if (clip === 'walk') return { dy: -Math.abs(Math.sin(p)) * 0.085, rot: 0.04 };
      if (clip === 'skill') {
        const hop = Math.sin(((i + 0.5) / n) * Math.PI);
        return { dy: -hop * 0.15, dx: -hop * 0.06, rot: -hop * 0.16 };
      }
      return {};
    },
    pose: (clip, i, n) => {
      const p = (i / n) * Math.PI * 2;
      const s = Math.sin(p);
      if (clip === 'walk') {
        return {
          left_leg: { dx: s * 0.09, dy: -Math.max(0, Math.cos(p)) * 0.09, rot: -s * 0.28 },
          right_leg: { dx: -s * 0.09, dy: -Math.max(0, -Math.cos(p)) * 0.09, rot: s * 0.28 },
          torso: { rot: s * 0.06 },
          head: { dy: Math.abs(s) * 0.025, rot: -s * 0.05 },
        };
      }
      if (clip === 'skill') {
        return {
          left_leg: { rot: 0.30 },
          right_leg: { rot: -0.24 },
          head: { rot: 0.08 },
        };
      }
      const br = s * 0.025;
      return {
        torso: { dy: br },
        head: { dy: br * 1.25, rot: s * 0.04 },
      };
    },
  },
};

// ============================================================================
// ARMLESS Q-STYLE PLAYERBODY EXTRACTOR
// ============================================================================

interface HeroTorsoMetrics {
  /** Normalized horizontal center [0..1] of the hero's actual chest pixels (ignoring protruding hair/braids). */
  torsoCenterU: number;
  /** Half-width of the hero's chest in world units. */
  torsoHalfW: number;
  /** Vertical world-space offset of the hero's chest center relative to hero origin (0, 0). */
  chestYWorld: number;
}

interface HeroExtractedParts {
  version: number;
  sprite: SpriteEntry;
  bodyCanvas: HTMLCanvasElement;
  torsoMetrics: HeroTorsoMetrics;
  parts: Array<{ id: string; rect: HeroPartRect; canvas: HTMLCanvasElement }>;
}

const heroPartsCache = new Map<HeroId, HeroExtractedParts>();

const COMPOSITE_CACHE_MAX = 420;
const compositeFrameCache = new Map<string, BakedCompositeFrame>();
let compositeCacheVersion = -1;

/**
 * Scans the cleaned armless PlayerBody at chest height (`chestYFrac`) and locates the widest
 * contiguous opaque horizontal pixel run (automatically ignoring detached braids or hair spikes).
 * Guarantees every hero's torso centers cleanly over originX and their weapon hugs their exact chest!
 */
function measureTorsoMetrics(
  canvas: HTMLCanvasElement,
  logicalW: number,
  logicalH: number,
  chestYFrac: number
): HeroTorsoMetrics {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d')!;
  const data = ctx.getImageData(0, 0, w, h).data;
  const yCenter = Math.max(0, Math.min(h - 1, Math.round(chestYFrac * h)));

  let sumCenter = 0;
  let sumHalfW = 0;
  let samples = 0;

  for (let dy = -2; dy <= 2; dy++) {
    const y = Math.max(0, Math.min(h - 1, yCenter + dy));
    let bestL = -1;
    let bestR = -1;
    let bestLen = 0;
    let curL = -1;
    for (let x = 0; x < w; x++) {
      const a = data[(y * w + x) * 4 + 3];
      if (a > 120) {
        if (curL === -1) curL = x;
      } else if (curL !== -1) {
        const len = x - curL;
        if (len > bestLen) {
          bestLen = len;
          bestL = curL;
          bestR = x - 1;
        }
        curL = -1;
      }
    }
    if (curL !== -1) {
      const len = w - curL;
      if (len > bestLen) {
        bestLen = len;
        bestL = curL;
        bestR = w - 1;
      }
    }
    if (bestLen > 0) {
      sumCenter += (bestL + bestR) * 0.5;
      sumHalfW += (bestR - bestL) * 0.5;
      samples++;
    }
  }

  const torsoCenterU = samples > 0 ? sumCenter / samples / Math.max(1, w) : 0.5;
  const rawHalfW = samples > 0 ? (sumHalfW / samples / Math.max(1, w)) * logicalW : 6.0;
  const torsoHalfW = Math.max(4.4, Math.min(7.4, rawHalfW));
  const chestYWorld = (chestYFrac - 0.5) * logicalH - 1.0;

  return { torsoCenterU, torsoHalfW, chestYWorld };
}

function buildCleanPlayerBody(src: HTMLCanvasElement, mask: ArmMaskSpec | null): HTMLCanvasElement {
  if (!mask) return src;
  const w = src.width;
  const h = src.height;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, 0, 0);

  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const yStart = Math.floor(mask.yMin * h);
  const yEnd = Math.ceil(mask.yMax * h);
  const keepL = Math.floor(mask.keepLeftX * w);
  const keepR = Math.ceil(mask.keepRightX * w);

  for (let y = yStart; y < yEnd && y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (x < keepL || x > keepR) {
        d[(y * w + x) * 4 + 3] = 0;
      }
    }
    const sealEdge = (ex: number) => {
      if (ex < 0 || ex >= w) return;
      const idx = (y * w + ex) * 4;
      if (d[idx + 3] > 140) {
        d[idx] = 18;
        d[idx + 1] = 19;
        d[idx + 2] = 26;
      }
    };
    sealEdge(keepL);
    sealEdge(keepL + 1);
    sealEdge(keepR);
    sealEdge(keepR - 1);
  }

  ctx.putImageData(img, 0, 0);
  return c;
}

function extractHeroPart(src: HTMLCanvasElement, rect: HeroPartRect): HTMLCanvasElement {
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

function getHeroExtractedParts(heroId: HeroId): HeroExtractedParts {
  const version = getAssetsVersion();
  const cached = heroPartsCache.get(heroId);
  if (cached && cached.version === version) return cached;

  const sprite = getEntitySprite(`hero_${heroId}`);
  const spec = HERO_RIG_SPECS[heroId] || HERO_RIG_SPECS.iron_knight;
  const bodyCanvas = buildCleanPlayerBody(sprite.canvas, spec.armMask);
  const torsoMetrics = measureTorsoMetrics(bodyCanvas, sprite.w, sprite.h, spec.chestYFrac);
  const parts = spec.parts.map((p) => ({
    id: p.id,
    rect: p.rect,
    canvas: extractHeroPart(bodyCanvas, p.rect),
  }));
  const entry: HeroExtractedParts = { version, sprite, bodyCanvas, torsoMetrics, parts };
  heroPartsCache.set(heroId, entry);
  return entry;
}

// ============================================================================
// WEAPONPIVOT -> WEAPONSPRITE -> { OFFHAND, PRIMARYHAND, MUZZLEPOINT }
// ============================================================================

const AIM_SECTORS = 16;

function quantizeLocalAim(localAim: number): { sector: number; angle: number } {
  const clamped = Math.max(-Math.PI * 0.49, Math.min(Math.PI * 0.49, localAim));
  const norm = (clamped + Math.PI * 0.5) / Math.PI;
  const sector = Math.max(0, Math.min(AIM_SECTORS - 1, Math.round(norm * (AIM_SECTORS - 1))));
  const angle = (sector / (AIM_SECTORS - 1)) * Math.PI - Math.PI * 0.5;
  return { sector, angle };
}

interface WeaponHierarchyTransform {
  pivotX: number;
  pivotY: number;
  weaponAngle: number;
  spriteLocalX: number;
  spriteLocalY: number;
  primaryHandLocal: Vec2;
  offHandLocal: Vec2 | null;
  muzzleLocal: Vec2;
  muzzleHero: Vec2;
  spriteW: number;
  spriteH: number;
  swingProg: number;
  aimingUp: boolean;
  showShield: boolean;
  shieldPos: Vec2;
}

function weaponLocalToHeroSpace(
  pivotX: number,
  pivotY: number,
  weaponAngle: number,
  spriteLocalX: number,
  spriteLocalY: number,
  childLocal: Vec2
): Vec2 {
  const lx = spriteLocalX + childLocal.x;
  const ly = spriteLocalY + childLocal.y;
  const cosA = Math.cos(weaponAngle);
  const sinA = Math.sin(weaponAngle);
  return {
    x: pivotX + lx * cosA - ly * sinA,
    y: pivotY + lx * sinA + ly * cosA,
  };
}

function evaluateWeaponHierarchy(
  heroId: HeroId,
  weaponId: string,
  localAim: number,
  clip: HeroClipName,
  frameIdx: number,
  frameCount: number,
  meleeDir: number
): WeaponHierarchyTransform {
  const { torsoMetrics } = getHeroExtractedParts(heroId);
  const spec = getWeaponRigSpec(weaponId);
  const wSpr = getWeaponSprite(weaponId);

  const phase = (frameIdx / Math.max(1, frameCount)) * Math.PI * 2;
  const breathe = clip === 'idle' ? Math.sin(phase) * 0.45 : 0;
  const walkBob = clip === 'walk' ? Math.abs(Math.sin(phase)) * 1.35 : 0;
  const walkSwayX = clip === 'walk' ? Math.sin(phase) * 0.55 : 0;
  const walkSwayAngle = clip === 'walk' ? Math.sin(phase) * 0.05 : 0;

  let recoilVal = 0;
  let swingProg = 0;
  if (clip === 'attack') {
    if (spec.style === 'melee_cleaver') {
      swingProg = (frameIdx + 0.5) / Math.max(1, frameCount);
    } else {
      recoilVal = [1.0, 0.55, 0.2, 0.0][frameIdx % 4];
    }
  }

  // Exact local grip coordinates relative to WeaponSprite's center (pixel-accurate for actual wSpr.w x wSpr.h!)
  const primaryHandLocal: Vec2 = {
    x: (spec.primaryU - 0.5) * wSpr.w,
    y: (spec.primaryV - 0.5) * wSpr.h,
  };
  let offHandLocal: Vec2 | null =
    spec.offU !== null && spec.offV !== null
      ? {
          x: (spec.offU - 0.5) * wSpr.w,
          y: (spec.offV - 0.5) * wSpr.h,
        }
      : null;
  if (offHandLocal && spec.pumpAction && clip === 'attack' && frameIdx === 1) {
    offHandLocal = { x: offHandLocal.x - 3.2, y: offHandLocal.y };
  }
  const muzzleLocal: Vec2 = {
    x: (spec.muzzleU - 0.5) * wSpr.w,
    y: (spec.muzzleV - 0.5) * wSpr.h,
  };

  let weaponAngle = localAim + walkSwayAngle;
  // Scale gripReach cleanly to THIS hero's measured chest half-width so PrimaryHand hugs EVERY hero's body
  // with the exact same snug contact as Iron Knight!
  let reach = torsoMetrics.torsoHalfW * 0.72 + (spec.gripReach - 4.5);

  if (spec.style === 'melee_cleaver') {
    if (clip === 'attack') {
      const sweepCurve = [0.08, 0.54, 0.88, 1.0][frameIdx % 4];
      const sweepOffset = meleeDir * (-1.35 + sweepCurve * 2.7);
      weaponAngle = localAim + sweepOffset;
      reach += Math.sin(sweepCurve * Math.PI) * 3.8;
    } else if (clip === 'skill') {
      weaponAngle = localAim - 0.58 * meleeDir;
      reach += 1.2;
    } else {
      weaponAngle = localAim - 0.34 * meleeDir + walkSwayAngle * 1.2;
    }
  } else {
    const recoilCurve = Math.sin(recoilVal * Math.PI * 0.72);
    weaponAngle = localAim - recoilCurve * spec.recoilPitch + walkSwayAngle;
    reach -= recoilCurve * spec.recoilKick;
    if (clip === 'skill') {
      reach += 0.9;
    }
  }

  const spriteLocalX = reach - primaryHandLocal.x;
  const spriteLocalY = -primaryHandLocal.y;

  // Pivot anchored directly to this hero's measured chest center!
  const pivotX = torsoMetrics.torsoHalfW * 0.16 + walkSwayX;
  const pivotY = torsoMetrics.chestYWorld + spec.gripDrop + breathe - walkBob * 0.5;

  const muzzleHero = weaponLocalToHeroSpace(
    pivotX,
    pivotY,
    weaponAngle,
    spriteLocalX,
    spriteLocalY,
    muzzleLocal
  );

  const showShield = Boolean(spec.useShield || spec.style === 'melee_cleaver');
  const shieldPos: Vec2 = {
    x: -torsoMetrics.torsoHalfW * 0.88 + (clip === 'walk' ? -Math.sin(phase) * 0.65 : 0) + (clip === 'skill' ? 1.2 : 0),
    y: torsoMetrics.chestYWorld + 0.3 + breathe * 0.5 - walkBob * 0.4,
  };

  return {
    pivotX,
    pivotY,
    weaponAngle,
    spriteLocalX,
    spriteLocalY,
    primaryHandLocal,
    offHandLocal,
    muzzleLocal,
    muzzleHero,
    spriteW: wSpr.w,
    spriteH: wSpr.h,
    swingProg,
    aimingUp: localAim < -0.62 && spec.style !== 'melee_cleaver',
    showShield,
    shieldPos,
  };
}

function selectActiveClipAndFrame(pose: KnightPoseInput): { clip: HeroClipName; frameIdx: number } {
  if (pose.dashTimer > 0 || (pose.skillAnim ?? 0) > 0.05) {
    const prog =
      pose.dashTimer > 0
        ? 1 - Math.max(0, Math.min(1, pose.dashTimer / 0.2))
        : 1 - Math.max(0, Math.min(1, pose.skillAnim ?? 0));
    return {
      clip: 'skill',
      frameIdx: Math.min(HERO_CLIP_COUNTS.skill - 1, Math.floor(prog * HERO_CLIP_COUNTS.skill)),
    };
  }
  if (pose.meleeSwing > 0 || pose.recoil > 0.12) {
    const prog =
      pose.meleeSwing > 0
        ? 1 - Math.max(0, Math.min(1, pose.meleeSwing / 0.22))
        : 1 - Math.max(0, Math.min(1, pose.recoil));
    return {
      clip: 'attack',
      frameIdx: Math.min(HERO_CLIP_COUNTS.attack - 1, Math.floor(prog * HERO_CLIP_COUNTS.attack)),
    };
  }
  if (pose.moveBlend > 0.12) {
    const norm = ((pose.walkPhase / (Math.PI * 2)) % 1 + 1) % 1;
    return {
      clip: 'walk',
      frameIdx: Math.floor(norm * HERO_CLIP_COUNTS.walk),
    };
  }
  return {
    clip: 'idle',
    frameIdx: Math.floor(pose.worldTime * 5.2) % HERO_CLIP_COUNTS.idle,
  };
}

// ============================================================================
// SOUL KNIGHT ROUND CHIBI CHILD-HAND SPRITES & COMPACT HEATER SHIELD
// ============================================================================

/**
 * Draws a crisp Soul Knight-style round chibi hand/gauntlet directly in WeaponSprite's local space.
 * Zero connecting tubes/sockets: the child hands stay 100% locked onto the weapon's trigger grip
 * and foregrip through every rotation, recoil kick, pump animation, and melee cleave!
 */
function drawChibiChildHand(
  ctx: CanvasRenderingContext2D,
  lx: number,
  ly: number,
  spec: HeroRigSpec,
  pxScale: number,
  isOffHand: boolean
) {
  const p = Math.max(1, Math.round(pxScale * 0.85));
  const r = Math.round((isOffHand ? 1.8 : 2.05) * pxScale);
  const cx = Math.round(lx);
  const cy = Math.round(ly);

  // Rounded pixel-art circle silhouette with crisp 1px dark outline
  ctx.fillStyle = '#101116';
  ctx.fillRect(cx - r - p, cy - r, (r + p) * 2, r * 2);
  ctx.fillRect(cx - r, cy - r - p, r * 2, (r + p) * 2);

  // Shaded underside
  ctx.fillStyle = isOffHand ? spec.handShadow : spec.handColor;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  // Top-left specular chibi hand highlight
  ctx.fillStyle = isOffHand ? spec.handColor : spec.handLight;
  ctx.fillRect(cx - r, cy - r, Math.max(p, Math.round(r * 1.4)), Math.max(p, Math.round(r * 1.0)));
}

function drawChibiHeaterShield(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  spec: HeroRigSpec,
  pxScale: number
) {
  const w = Math.round(9.6 * pxScale);
  const h = Math.round(11.6 * pxScale);
  const ox = Math.round(x - w * 0.5);
  const oy = Math.round(y - h * 0.5);
  const p = Math.max(1, Math.round(pxScale));

  ctx.fillStyle = '#101116';
  ctx.fillRect(ox - p, oy - p, w + p * 2, Math.round(h * 0.68) + p);
  ctx.fillRect(ox, oy + Math.round(h * 0.65), w, Math.round(h * 0.22));
  ctx.fillRect(ox + p * 2, oy + Math.round(h * 0.84), w - p * 4, Math.round(h * 0.2));

  ctx.fillStyle = spec.shieldRim;
  ctx.fillRect(ox, oy, w, Math.round(h * 0.62));
  ctx.fillRect(ox + p, oy + Math.round(h * 0.60), w - p * 2, Math.round(h * 0.20));
  ctx.fillRect(ox + p * 3, oy + Math.round(h * 0.78), w - p * 6, Math.round(h * 0.14));

  ctx.fillStyle = spec.shieldFace;
  ctx.fillRect(ox + p, oy + p, w - p * 2, Math.round(h * 0.52));
  ctx.fillRect(ox + p * 2, oy + Math.round(h * 0.58), w - p * 4, Math.round(h * 0.16));

  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = 0.35;
  ctx.fillRect(ox + p, oy + p, Math.round((w - p * 2) * 0.45), Math.round(h * 0.28));
  ctx.globalAlpha = 1;

  ctx.fillStyle = spec.shieldCross;
  ctx.fillRect(Math.round(x - p * 0.75), oy + p * 2, Math.round(p * 1.5), Math.round(h * 0.46));
  ctx.fillRect(ox + p * 2, Math.round(y - p * 1.0), w - p * 4, Math.round(p * 1.3));
}

// ============================================================================
// COMPOSITE PIXEL FRAME BAKER (CACHED PER HERO + WEAPON + CLIP + AIM SECTOR)
// ============================================================================

function bakeCompositeHeroWeaponFrame(
  heroId: HeroId,
  weaponId: string,
  weaponColor: string,
  clip: HeroClipName,
  frameIdx: number,
  localAimAngle: number,
  meleeDir: number
): BakedCompositeFrame {
  const extracted = getHeroExtractedParts(heroId);
  const spec = HERO_RIG_SPECS[heroId] || HERO_RIG_SPECS.iron_knight;
  const wRig = getWeaponRigSpec(weaponId);
  const wSpr = getWeaponSprite(weaponId);

  const src = extracted.bodyCanvas;
  const sw = src.width;
  const sh = src.height;
  const pxScaleX = sw / Math.max(1, extracted.sprite.w);
  const pxScaleY = sh / Math.max(1, extracted.sprite.h);
  const pxScale = (pxScaleX + pxScaleY) * 0.5;

  const worldCanvasW = 100;
  const worldCanvasH = 84;
  const outW = Math.round(worldCanvasW * pxScale);
  const outH = Math.round(worldCanvasH * pxScale);
  const originX = outW * 0.5;
  const originY = outH * 0.54;

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const frameCount = HERO_CLIP_COUNTS[clip];
  const poses = spec.pose(clip, frameIdx, frameCount);
  const root = spec.rootPose ? spec.rootPose(clip, frameIdx, frameCount) : {};
  const wt = evaluateWeaponHierarchy(heroId, weaponId, localAimAngle, clip, frameIdx, frameCount, meleeDir);

  const bodyShiftX = (root.dx ?? 0) * sw;
  const bodyShiftY = (root.dy ?? 0) * sh;
  const rootRot =
    (root.rot ?? 0) +
    (clip === 'attack' && wRig.style === 'melee_cleaver' ? meleeDir * (wt.swingProg - 0.4) * 0.16 : 0);

  // Auto-center every hero's measured torso center directly on originX so wide hair/braids never offset weapon contact!
  const spriteTopLeftX = originX - extracted.torsoMetrics.torsoCenterU * sw;
  const spriteTopLeftY = originY - sh * 0.5 - 1.0 * pxScale;
  const rootPivotX = originX;
  const rootPivotY = spriteTopLeftY + sh * 0.88;

  const drawPlayerBody = () => {
    ctx.save();
    ctx.translate(rootPivotX + bodyShiftX, rootPivotY + bodyShiftY);
    if (rootRot) ctx.rotate(rootRot);
    if ((root.sx && root.sx !== 1) || (root.sy && root.sy !== 1)) {
      ctx.scale(root.sx ?? 1, root.sy ?? 1);
    }
    ctx.translate(-rootPivotX, -rootPivotY);

    // Core chibi torso seam-bridge behind moving head/legs so zero gaps ever appear
    const core = poses['torso'] || {};
    const cx = Math.floor(sw * 0.26);
    const cy = Math.floor(sh * 0.55);
    const cw = Math.ceil(sw * 0.48);
    const ch = Math.ceil(sh * 0.30);
    ctx.drawImage(
      src,
      cx,
      cy,
      cw,
      ch,
      Math.round(spriteTopLeftX + cx + (core.dx ?? 0) * sw),
      Math.round(spriteTopLeftY + cy + (core.dy ?? 0) * sh),
      cw,
      ch
    );

    for (const part of extracted.parts) {
      const p = poses[part.id] || {};
      const px = spriteTopLeftX + part.rect.px * sw;
      const py = spriteTopLeftY + part.rect.py * sh;
      const drawX = spriteTopLeftX + Math.floor(part.rect.x * sw);
      const drawY = spriteTopLeftY + Math.floor(part.rect.y * sh);
      ctx.save();
      ctx.translate(px + (p.dx ?? 0) * sw, py + (p.dy ?? 0) * sh);
      if (p.rot) ctx.rotate(p.rot);
      if ((p.sx && p.sx !== 1) || (p.sy && p.sy !== 1)) {
        ctx.scale(p.sx ?? 1, p.sy ?? 1);
      }
      ctx.drawImage(part.canvas, Math.round(drawX - px), Math.round(drawY - py));
      ctx.restore();
    }

    if (spec.overlay) {
      ctx.save();
      ctx.translate(spriteTopLeftX, spriteTopLeftY);
      spec.overlay(ctx, sw, sh, clip, frameIdx, frameCount);
      ctx.restore();
    }
    ctx.restore();
  };

  /**
   * Renders WeaponPivot -> WeaponSprite -> { OffHand (behind), WeaponSprite, PrimaryHand (above) }
   * Pure Soul Knight child-hand parenting: hands inherit 100% of weapon rotation & recoil!
   */
  const drawWeaponHierarchyNode = () => {
    if (wRig.style === 'melee_cleaver' && clip === 'attack' && frameIdx >= 1 && frameIdx <= 2) {
      ctx.save();
      ctx.globalAlpha = frameIdx === 1 ? 0.82 : 0.45;
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = Math.round(4.0 * pxScale);
      ctx.lineCap = 'round';
      ctx.beginPath();
      const arcStart = wt.weaponAngle - meleeDir * 1.15;
      ctx.arc(
        originX + wt.pivotX * pxScale,
        originY + wt.pivotY * pxScale,
        19.5 * pxScale,
        Math.min(arcStart, wt.weaponAngle),
        Math.max(arcStart, wt.weaponAngle)
      );
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.round(1.6 * pxScale);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(originX + wt.pivotX * pxScale, originY + wt.pivotY * pxScale);
    ctx.rotate(wt.weaponAngle);
    ctx.translate(wt.spriteLocalX * pxScale, wt.spriteLocalY * pxScale);

    // 1. OffHand (Z-index slightly BEHIND WeaponSprite — cradles the barrel/foregrip)
    if (wt.offHandLocal) {
      drawChibiChildHand(
        ctx,
        wt.offHandLocal.x * pxScale,
        wt.offHandLocal.y * pxScale,
        spec,
        pxScale,
        true
      );
    }

    // 2. WeaponSprite
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      wSpr.canvas,
      Math.round(-wt.spriteW * 0.5 * pxScale),
      Math.round(-wt.spriteH * 0.5 * pxScale),
      Math.round(wt.spriteW * pxScale),
      Math.round(wt.spriteH * pxScale)
    );

    // 3. PrimaryHand (Z-index slightly ABOVE WeaponSprite — grips trigger/hilt)
    drawChibiChildHand(
      ctx,
      wt.primaryHandLocal.x * pxScale,
      wt.primaryHandLocal.y * pxScale,
      spec,
      pxScale,
      false
    );

    ctx.restore();
  };

  // ==================== DEPTH-SORTED SOUL KNIGHT COMPOSITE ====================
  if (wt.aimingUp) {
    drawWeaponHierarchyNode();
    drawPlayerBody();
  } else {
    drawPlayerBody();
    drawWeaponHierarchyNode();

    if (wt.showShield) {
      drawChibiHeaterShield(
        ctx,
        originX + wt.shieldPos.x * pxScale,
        originY + wt.shieldPos.y * pxScale,
        spec,
        pxScale
      );
    }
  }

  // Muzzle Rim-Light Spill cast from MuzzlePoint across chibi visor/chest on fire frame 0
  if (clip === 'attack' && frameIdx === 0 && wRig.style !== 'melee_cleaver') {
    const mx = originX + wt.muzzleHero.x * pxScale;
    const my = originY + wt.muzzleHero.y * pxScale;
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    const rim = ctx.createRadialGradient(mx, my, 2 * pxScale, mx, my, 26 * pxScale);
    rim.addColorStop(0, 'rgba(255, 250, 210, 0.56)');
    rim.addColorStop(0.42, `${weaponColor}44`);
    rim.addColorStop(1, 'rgba(255, 200, 100, 0)');
    ctx.fillStyle = rim;
    ctx.fillRect(0, 0, outW, outH);
    ctx.restore();
  }

  return {
    canvas,
    w: worldCanvasW,
    h: worldCanvasH,
    anchorX: worldCanvasW * 0.5,
    anchorY: worldCanvasH * 0.54,
  };
}

function getCompositeHeroFrame(
  pose: KnightPoseInput,
  clip: HeroClipName,
  frameIdx: number
): BakedCompositeFrame {
  const version = getAssetsVersion();
  if (compositeCacheVersion !== version) {
    compositeFrameCache.clear();
    compositeCacheVersion = version;
  }

  const heroId: HeroId = pose.heroId || 'iron_knight';
  const dx = Math.cos(pose.aimAngle) * pose.facing;
  const dy = Math.sin(pose.aimAngle);
  const rawLocalAim = Math.atan2(dy, Math.max(0.05, dx));
  const { sector, angle } = quantizeLocalAim(rawLocalAim);
  const mDir = pose.meleeDir >= 0 ? 1 : -1;

  const key = `${heroId}|${pose.weaponId}|${clip}|${frameIdx}|${sector}|${mDir}`;
  const cached = compositeFrameCache.get(key);
  if (cached) {
    compositeFrameCache.delete(key);
    compositeFrameCache.set(key, cached);
    return cached;
  }

  const frame = bakeCompositeHeroWeaponFrame(
    heroId,
    pose.weaponId,
    pose.weaponColor,
    clip,
    frameIdx,
    angle,
    mDir
  );

  if (compositeFrameCache.size >= COMPOSITE_CACHE_MAX) {
    const oldestKey = compositeFrameCache.keys().next().value;
    if (oldestKey !== undefined) {
      compositeFrameCache.delete(oldestKey);
    }
  }
  compositeFrameCache.set(key, frame);
  return frame;
}

export function getKnightWeaponMuzzleWorldPos(pose: KnightPoseInput): { x: number; y: number } {
  const heroId: HeroId = pose.heroId || 'iron_knight';
  const dx = Math.cos(pose.aimAngle) * pose.facing;
  const dy = Math.sin(pose.aimAngle);
  const rawLocalAim = Math.atan2(dy, Math.max(0.05, dx));
  const { clip, frameIdx } = selectActiveClipAndFrame(pose);
  const wt = evaluateWeaponHierarchy(
    heroId,
    pose.weaponId,
    rawLocalAim,
    clip,
    frameIdx,
    HERO_CLIP_COUNTS[clip],
    pose.meleeDir >= 0 ? 1 : -1
  );
  return {
    x: pose.x + wt.muzzleHero.x * pose.facing,
    y: pose.y + wt.muzzleHero.y,
  };
}

let rigOverlayCanvas: HTMLCanvasElement | null = null;
let rigOverlayCtx: CanvasRenderingContext2D | null = null;

function getRigOverlayBuffer(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  if (!rigOverlayCanvas || !rigOverlayCtx) {
    rigOverlayCanvas = document.createElement('canvas');
    rigOverlayCanvas.width = 260;
    rigOverlayCanvas.height = 240;
    rigOverlayCtx = rigOverlayCanvas.getContext('2d')!;
  }
  return { canvas: rigOverlayCanvas, ctx: rigOverlayCtx };
}

function drawCompositeHero(ctx: CanvasRenderingContext2D, pose: KnightPoseInput): void {
  const { clip, frameIdx } = selectActiveClipAndFrame(pose);
  const frame = getCompositeHeroFrame(pose, clip, frameIdx);
  const prevSmooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;

  ctx.save();
  ctx.scale(pose.facing, 1);

  if (pose.hasteActive) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const pulse = 17 + Math.sin(pose.worldTime * 16) * 2.5;
    const g = ctx.createRadialGradient(0, 3, 2, 0, 3, pulse);
    g.addColorStop(0, 'rgba(56, 189, 248, 0.36)');
    g.addColorStop(0.6, 'rgba(250, 204, 21, 0.22)');
    g.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 3, pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.drawImage(frame.canvas, -frame.anchorX, -frame.anchorY, frame.w, frame.h);
  ctx.restore();
  ctx.imageSmoothingEnabled = prevSmooth;
}

export function renderArticulatedKnight(
  ctx: CanvasRenderingContext2D,
  pose: KnightPoseInput,
  opts?: KnightRenderOptions
): void {
  const alpha = opts?.alpha ?? 1;

  if (opts?.tintColor) {
    const { canvas: buf, ctx: bctx } = getRigOverlayBuffer();
    bctx.clearRect(0, 0, buf.width, buf.height);
    bctx.save();
    bctx.translate(buf.width / 2, buf.height / 2);
    bctx.scale(2.4, 2.4);
    drawCompositeHero(bctx, pose);
    bctx.restore();

    bctx.save();
    bctx.globalCompositeOperation = 'source-atop';
    bctx.fillStyle = opts.tintColor;
    bctx.fillRect(0, 0, buf.width, buf.height);
    bctx.restore();

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(buf, pose.x - buf.width / 4.8, pose.y - buf.height / 4.8, buf.width / 2.4, buf.height / 2.4);
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.translate(pose.x, pose.y);
  if (alpha < 1) ctx.globalAlpha = alpha;
  drawCompositeHero(ctx, pose);
  ctx.restore();
}
