/**
 * IRONCRYPT — boss catalog (E2-a): data-driven phase & bullet-pattern tables.
 *
 * Architecture (docs/ACT30_ENGINEERING_PLAN §4): new act bosses reuse the
 * existing boss framework — NO per-boss engine branches. Each entry declares
 * phases with pattern steps; the engine runs a single generic interpreter
 * (`runBossCatalogPatterns`) over them. Legacy arena bosses (hardcoded AI)
 * are untouched; campaign act bosses spawn with `catalogKey` set and are
 * driven from here.
 *
 * Coverage (E2-a): 卷一 Act 01–10, focus keys `boss_act01_otto` (Gatewarden
 * Otto) and `boss_warden` (The Iron Warden, Act 09). Acts 11–30 follow the
 * same template in E3/E4.
 */

import type { LocalizedText } from '../story/types';
import { BOSS_CATALOG_VOL23 } from './bossCatalogVol23';

export type BossProjKind = 'orb' | 'needle' | 'fire' | 'ice';

export type BossPatternStep =
  | { kind: 'ring'; count: number; speed: number; damage: number; proj?: BossProjKind; color?: string }
  | { kind: 'aimed'; count: number; spreadDeg: number; speed: number; damage: number; proj?: BossProjKind; color?: string }
  | {
      kind: 'spiral';
      streams: number;
      speed: number;
      damage: number;
      durationSec: number;
      spinRad?: number;
      proj?: BossProjKind;
      color?: string;
    }
  | { kind: 'wall'; count: number; gapIndex: number; speed: number; damage: number; proj?: BossProjKind; color?: string }
  | { kind: 'summon'; enemy: string; count: number }
  | { kind: 'charge'; speed: number; damage: number; recoverSec?: number }
  | { kind: 'pause'; sec: number };

export interface BossPhaseDef {
  /** Exclusive LOWER bound of this phase's hp band (declared descending; last is 0). */
  untilHpPct: number;
  label: LocalizedText;
  /** Steps run in order, looping within the phase. */
  patterns: BossPatternStep[];
}

export interface BossCatalogEntry {
  key: string;
  act: number;
  volume: 'catacombs' | 'frost' | 'citadel';
  name: string;
  subtitle: string;
  accentColor: string;
  /** EnemyType used for the articulated sprite (visual base only). */
  spriteBase: string;
  base: { hp: number; speed: number; radius: number };
  /**
   * 体型档（V1-Playtest-Fix · Boss 压迫感重塑）：'large' = 已有压迫体型
   * 的巨型 Boss（守墓人 / 执灯人等，1.25× 增益），缺省 'mid' = 中型 Boss
   * （1.85× 放大，彻底区别于普通怪）。
   */
  sizeClass?: 'mid' | 'large';
  phases: BossPhaseDef[];
}

/* ---------------- V1-Playtest-Fix: Boss 视觉放大配置 ---------------- */

/** 中型 Boss 视觉放大倍率（老板派单：1.85×）。 */
export const BOSS_VISUAL_SCALE_MID = 1.85;
/** 大型 Boss 视觉放大倍率（守墓人/执灯人等压迫体型，1.25× 增益）。 */
export const BOSS_VISUAL_SCALE_LARGE = 1.25;

/**
 * Boss 视觉放大倍率：sizeClass 'large' → 1.25×，缺省（中 Boss）→ 1.85×。
 * 引擎渲染层对 entityClass 'boss' 强制走此缩放的专属分支。
 */
export function bossVisualScale(entry?: BossCatalogEntry | null): number {
  return entry?.sizeClass === 'large' ? BOSS_VISUAL_SCALE_LARGE : BOSS_VISUAL_SCALE_MID;
}

/**
 * 碰撞半径随视觉倍率的**安全增益**：只按放大幅度的 22% 膨胀
 * （1.85× → ×1.187，1.25× → ×1.055），留安全边距防卡墙——视觉放大
 * 全额吃进碰撞会把中型 Boss 卡死在走廊里。
 */
export function bossCollisionRadiusMult(visualScale: number): number {
  return 1 + (visualScale - 1) * 0.22;
}

/** Shared default cadence the interpreter waits between offensive steps. */
export const BOSS_STEP_GAP_SEC = 1.05;

/**
 * Full boss catalog: 卷一 (this file, V1-A retune: mid-boss hp gradient
 * 500 → 740, Act 09 Iron Warden 1020, Act 10 Lampwright 780; legacy arena
 * bosses 520/700/900 in the engine configs stay untouched) one-line merged
 * with 卷二/卷三 + the 3 hidden bosses (`bossCatalogVol23.ts`).
 */
export const BOSS_CATALOG: Record<string, BossCatalogEntry> = {
  ...BOSS_CATALOG_VOL23,
  boss_act01_otto: {
    key: 'boss_act01_otto',
    act: 1,
    volume: 'catacombs',
    name: 'GATEWARDEN OTTO',
    subtitle: 'Keeper of the Hinge',
    accentColor: '#f59e0b',
    spriteBase: 'boss_act01_otto',
    base: { hp: 500, speed: 58, radius: 22 },
    phases: [
      {
        untilHpPct: 0.6,
        label: { zh: '守门', en: 'Gatekeep' },
        patterns: [
          { kind: 'ring', count: 10, speed: 170, damage: 1, color: '#f59e0b' },
          { kind: 'aimed', count: 2, spreadDeg: 14, speed: 265, damage: 1, color: '#ef4444' },
          { kind: 'pause', sec: 0.9 },
        ],
      },
      {
        untilHpPct: 0.3,
        label: { zh: '枢击', en: 'Hinge Slam' },
        patterns: [
          { kind: 'charge', speed: 330, damage: 2, recoverSec: 0.8 },
          { kind: 'ring', count: 14, speed: 185, damage: 1, color: '#f59e0b' },
          { kind: 'aimed', count: 3, spreadDeg: 18, speed: 280, damage: 1, proj: 'needle', color: '#ef4444' },
          { kind: 'pause', sec: 0.8 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '血誓怒锁', en: 'Oath-Lock Fury' },
        patterns: [
          { kind: 'spiral', streams: 3, speed: 165, damage: 1, durationSec: 1.6, spinRad: 2.1, color: '#fb923c' },
          { kind: 'charge', speed: 350, damage: 2, recoverSec: 0.7 },
          { kind: 'wall', count: 9, gapIndex: 4, speed: 150, damage: 1, color: '#f59e0b' },
          { kind: 'ring', count: 16, speed: 195, damage: 1, color: '#ef4444' },
          { kind: 'pause', sec: 0.7 },
        ],
      },
    ],
  },

  boss_act02_twinfang: {
    key: 'boss_act02_twinfang',
    act: 2,
    volume: 'catacombs',
    name: 'TWINFANG',
    subtitle: 'The Barrow Hound',
    accentColor: '#f43f5e',
    spriteBase: 'boss_act02_twinfang',
    base: { hp: 535, speed: 84, radius: 20 },
    phases: [
      {
        untilHpPct: 0.55,
        label: { zh: '巡墓', en: 'Barrow Prowl' },
        patterns: [
          { kind: 'charge', speed: 360, damage: 1, recoverSec: 0.6 },
          { kind: 'aimed', count: 2, spreadDeg: 10, speed: 290, damage: 1, color: '#f43f5e' },
          { kind: 'pause', sec: 0.7 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '双牙撕咬', en: 'Twin Snap' },
        patterns: [
          { kind: 'aimed', count: 4, spreadDeg: 26, speed: 300, damage: 1, proj: 'needle', color: '#fb7185' },
          { kind: 'charge', speed: 380, damage: 2, recoverSec: 0.5 },
          { kind: 'ring', count: 12, speed: 175, damage: 1, color: '#f43f5e' },
          { kind: 'pause', sec: 0.6 },
        ],
      },
    ],
  },

  boss_act03_shade: {
    key: 'boss_act03_shade',
    act: 3,
    volume: 'catacombs',
    name: 'THE NAMELESS SHADE',
    subtitle: 'Chiseller of Graves',
    accentColor: '#a78bfa',
    spriteBase: 'boss_act03_shade',
    base: { hp: 570, speed: 62, radius: 21 },
    phases: [
      {
        untilHpPct: 0.5,
        label: { zh: '凿名', en: 'Name-Chisel' },
        patterns: [
          { kind: 'spiral', streams: 2, speed: 150, damage: 1, durationSec: 1.4, spinRad: -1.7, color: '#a78bfa' },
          { kind: 'summon', enemy: 'goblin_sniper', count: 2 },
          { kind: 'pause', sec: 1.0 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '无名之雾', en: 'Nameless Mist' },
        patterns: [
          { kind: 'wall', count: 10, gapIndex: 3, speed: 145, damage: 1, color: '#c4b5fd' },
          { kind: 'ring', count: 16, speed: 180, damage: 1, color: '#a78bfa' },
          { kind: 'charge', speed: 300, damage: 2, recoverSec: 0.7 },
          { kind: 'pause', sec: 0.8 },
        ],
      },
    ],
  },

  boss_act04_rin: {
    key: 'boss_act04_rin',
    act: 4,
    volume: 'catacombs',
    name: 'WARDEN-CAPTAIN RIN',
    subtitle: 'Centurion of the Pure Robe',
    accentColor: '#38bdf8',
    spriteBase: 'boss_act04_rin',
    base: { hp: 605, speed: 70, radius: 21 },
    phases: [
      {
        untilHpPct: 0.55,
        label: { zh: '净化齐射', en: 'Purifier Volley' },
        patterns: [
          { kind: 'aimed', count: 3, spreadDeg: 12, speed: 300, damage: 1, proj: 'needle', color: '#38bdf8' },
          { kind: 'charge', speed: 340, damage: 1, recoverSec: 0.6 },
          { kind: 'pause', sec: 0.8 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '百人刃阵', en: 'Hundred-Blade Formation' },
        patterns: [
          { kind: 'ring', count: 18, speed: 190, damage: 1, color: '#7dd3fc' },
          { kind: 'wall', count: 11, gapIndex: 5, speed: 160, damage: 1, color: '#38bdf8' },
          { kind: 'aimed', count: 5, spreadDeg: 30, speed: 310, damage: 1, color: '#e0f2fe' },
          { kind: 'pause', sec: 0.7 },
        ],
      },
    ],
  },

  boss_act05_cagemaster: {
    key: 'boss_act05_cagemaster',
    act: 5,
    volume: 'catacombs',
    name: 'CAGE-MASTER',
    subtitle: 'Hand of Runework',
    accentColor: '#c084fc',
    spriteBase: 'boss_act05_cagemaster',
    base: { hp: 640, speed: 34, radius: 23 },
    phases: [
      {
        untilHpPct: 0.5,
        label: { zh: '符文囚笼', en: 'Runework Cages' },
        patterns: [
          { kind: 'summon', enemy: 'cursed_turret', count: 2 },
          { kind: 'ring', count: 12, speed: 165, damage: 1, color: '#c084fc' },
          { kind: 'pause', sec: 1.0 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '万符归一', en: 'Runeflux Convergence' },
        patterns: [
          { kind: 'spiral', streams: 4, speed: 170, damage: 1, durationSec: 2.0, spinRad: 1.9, color: '#e9d5ff' },
          { kind: 'wall', count: 12, gapIndex: 6, speed: 155, damage: 1, color: '#c084fc' },
          { kind: 'summon', enemy: 'goblin_grunt', count: 2 },
          { kind: 'pause', sec: 0.8 },
        ],
      },
    ],
  },

  boss_act06_hall: {
    key: 'boss_act06_hall',
    act: 6,
    volume: 'catacombs',
    name: 'HALL THE OATHBREAKER',
    subtitle: 'Sealer of Five Hundred',
    accentColor: '#f97316',
    spriteBase: 'boss_act06_hall',
    base: { hp: 675, speed: 56, radius: 24 },
    phases: [
      {
        untilHpPct: 0.5,
        label: { zh: '断盟锁链', en: 'Broken-Oath Chains' },
        patterns: [
          { kind: 'wall', count: 10, gapIndex: 4, speed: 150, damage: 1, color: '#f97316' },
          { kind: 'charge', speed: 320, damage: 2, recoverSec: 0.8 },
          { kind: 'pause', sec: 0.9 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '五百空甲', en: 'Five Hundred Empty Suits' },
        patterns: [
          { kind: 'summon', enemy: 'bone_knight', count: 3 },
          { kind: 'ring', count: 20, speed: 185, damage: 1, color: '#fb923c' },
          { kind: 'aimed', count: 4, spreadDeg: 20, speed: 295, damage: 1, color: '#fdba74' },
          { kind: 'pause', sec: 0.7 },
        ],
      },
    ],
  },

  boss_act07_deacon: {
    key: 'boss_act07_deacon',
    act: 7,
    volume: 'catacombs',
    name: 'DEACON SILENCE',
    subtitle: 'Keeper of the Blood Oath',
    accentColor: '#ef4444',
    spriteBase: 'boss_act07_deacon',
    base: { hp: 710, speed: 60, radius: 21 },
    phases: [
      {
        untilHpPct: 0.5,
        label: { zh: '缄默祷言', en: 'Silent Litany' },
        patterns: [
          { kind: 'spiral', streams: 3, speed: 160, damage: 1, durationSec: 1.5, spinRad: -2.0, color: '#ef4444' },
          { kind: 'aimed', count: 2, spreadDeg: 8, speed: 320, damage: 1, proj: 'needle', color: '#fca5a5' },
          { kind: 'pause', sec: 0.9 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '血誓回响', en: 'Blood-Oath Echo' },
        patterns: [
          { kind: 'ring', count: 18, speed: 190, damage: 1, color: '#dc2626' },
          { kind: 'summon', enemy: 'flame_imp', count: 2 },
          { kind: 'wall', count: 11, gapIndex: 5, speed: 165, damage: 1, color: '#ef4444' },
          { kind: 'pause', sec: 0.7 },
        ],
      },
    ],
  },

  boss_act08_ironvisage: {
    key: 'boss_act08_ironvisage',
    act: 8,
    volume: 'catacombs',
    name: 'IRON-VISAGE WARDEN',
    subtitle: 'The Corrupted Mirror',
    accentColor: '#94a3b8',
    spriteBase: 'boss_act08_ironvisage',
    base: { hp: 740, speed: 64, radius: 23 },
    phases: [
      {
        untilHpPct: 0.45,
        label: { zh: '铁面压制', en: 'Iron Press' },
        patterns: [
          { kind: 'aimed', count: 3, spreadDeg: 16, speed: 290, damage: 1, color: '#e2e8f0' },
          { kind: 'ring', count: 14, speed: 175, damage: 1, color: '#94a3b8' },
          { kind: 'charge', speed: 330, damage: 2, recoverSec: 0.7 },
          { kind: 'pause', sec: 0.8 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '侵蚀爆发', en: 'Corruption Burst' },
        patterns: [
          { kind: 'spiral', streams: 4, speed: 175, damage: 1, durationSec: 1.8, spinRad: 2.3, color: '#a3b3c2' },
          { kind: 'wall', count: 12, gapIndex: 4, speed: 160, damage: 1, color: '#94a3b8' },
          { kind: 'ring', count: 22, speed: 195, damage: 1, color: '#f87171' },
          { kind: 'pause', sec: 0.6 },
        ],
      },
    ],
  },

  /* Act 09 — 卷一段末大 Boss：钢铁守望者·达里安（The Iron Warden, Darian）.
     Campaign spawns use this catalog table (3 phases with tick marks); the
     legacy arena AI stays for classic runs. */
  boss_warden: {
    key: 'boss_warden',
    act: 9,
    volume: 'catacombs',
    name: 'THE IRON WARDEN',
    subtitle: 'Darian, the Grey Wolf',
    accentColor: '#38bdf8',
    spriteBase: 'boss_warden',
    base: { hp: 1020, speed: 70, radius: 24 },
    sizeClass: 'large',
    phases: [
      {
        untilHpPct: 0.66,
        label: { zh: '守门三载', en: 'Three Years at the Gate' },
        patterns: [
          { kind: 'ring', count: 10, speed: 200, damage: 1, color: '#f59e0b' },
          { kind: 'aimed', count: 3, spreadDeg: 14, speed: 300, damage: 1, proj: 'fire', color: '#ef4444' },
          { kind: 'charge', speed: 340, damage: 2, recoverSec: 0.7 },
          { kind: 'pause', sec: 0.8 },
        ],
      },
      {
        untilHpPct: 0.33,
        label: { zh: '盾墙之誓', en: 'Shieldwall Oath' },
        patterns: [
          { kind: 'wall', count: 12, gapIndex: 5, speed: 170, damage: 1, color: '#7dd3fc' },
          { kind: 'ring', count: 16, speed: 210, damage: 1, color: '#38bdf8' },
          { kind: 'spiral', streams: 3, speed: 180, damage: 1, durationSec: 1.5, spinRad: 2.0, proj: 'ice', color: '#bae6fd' },
          { kind: 'pause', sec: 0.7 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '灰狼之嚎', en: "Grey Wolf's Howl" },
        patterns: [
          { kind: 'ring', count: 24, speed: 215, damage: 1, color: '#0ea5e9' },
          { kind: 'charge', speed: 380, damage: 2, recoverSec: 0.5 },
          { kind: 'aimed', count: 6, spreadDeg: 34, speed: 320, damage: 1, proj: 'needle', color: '#ef4444' },
          { kind: 'spiral', streams: 4, speed: 185, damage: 1, durationSec: 2.0, spinRad: -2.2, color: '#7dd3fc' },
          { kind: 'pause', sec: 0.55 },
        ],
      },
    ],
  },

  boss_act10_lampwright: {
    key: 'boss_act10_lampwright',
    act: 10,
    volume: 'catacombs',
    name: 'THE LAMPWRIGHT OF COLDTIDE',
    subtitle: 'Light Below the Frost',
    accentColor: '#fbbf24',
    spriteBase: 'boss_act10_lampwright',
    base: { hp: 780, speed: 66, radius: 22 },
    sizeClass: 'large',
    phases: [
      {
        untilHpPct: 0.5,
        label: { zh: '提灯引路', en: 'Lantern Path' },
        patterns: [
          { kind: 'ring', count: 12, speed: 170, damage: 1, color: '#fbbf24' },
          { kind: 'spiral', streams: 2, speed: 160, damage: 1, durationSec: 1.4, spinRad: 1.8, color: '#fde68a' },
          { kind: 'pause', sec: 0.9 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '寒潮涨灯', en: 'Coldtide Surge' },
        patterns: [
          { kind: 'wall', count: 12, gapIndex: 6, speed: 165, damage: 1, color: '#fbbf24' },
          { kind: 'aimed', count: 4, spreadDeg: 24, speed: 300, damage: 1, color: '#fef08a' },
          { kind: 'summon', enemy: 'frost_mage', count: 2 },
          { kind: 'ring', count: 18, speed: 195, damage: 1, color: '#f59e0b' },
          { kind: 'pause', sec: 0.7 },
        ],
      },
    ],
  },
};

/** Catalog entry for a boss key, or undefined (legacy arena path). */
export function bossEntry(key: string | undefined | null): BossCatalogEntry | undefined {
  return key ? BOSS_CATALOG[key] : undefined;
}

/** Phase active at an hp fraction: first declared band whose bound is below it. */
export function bossPhaseAt(entry: BossCatalogEntry, hpPct: number): BossPhaseDef {
  for (const phase of entry.phases) {
    if (hpPct > phase.untilHpPct) return phase;
  }
  return entry.phases[entry.phases.length - 1];
}

/**
 * Phase tick marks for the boss HP bar: thresholds (as fractions of maxHp)
 * where a later phase begins, ascending for HUD rendering. 2 ticks = 3 phases.
 */
export function bossPhaseTicks(entry: BossCatalogEntry): number[] {
  return entry.phases
    .filter((p) => p.untilHpPct > 0 && p.untilHpPct < 1)
    .map((p) => p.untilHpPct)
    .sort((a, b) => a - b);
}

/** Campaign act boss key: actMachine big-boss key first, then the bundle's mid boss. */
export function campaignBossKey(act: number, actBossKeyFn: (act: number) => string | undefined, bundleBossId: string | undefined): string | undefined {
  return actBossKeyFn(act) ?? bundleBossId;
}
