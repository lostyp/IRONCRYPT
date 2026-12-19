/**
 * IRONCRYPT — boss catalog, volume 2 & 3 (E3-b data drop).
 *
 * Companion file to `bossCatalog.ts` (卷一 Act 01–10). Same entry shape, same
 * data-driven phase/pattern interpreter (`boss/patternRunner.ts`) — NO
 * per-boss engine branches, NO new engine code required.
 *
 * Coverage (E3-b):
 *   - 卷二·霜窟 (frost) Act 11–20: 9 mid bosses + the volume boss
 *     `boss_archlich` (Act 19).
 *   - 卷三·黑曜堡 (citadel) Act 21–30: 8 mid bosses + the volume boss
 *     `boss_overlord` (Act 29).
 *   - 3 hidden bosses: `boss_pale_mirror` (Act 14), `boss_oathbroken`
 *     (Act 24), `boss_abyss_echo` (Act 27).
 *   - Act 30 has no act boss (终章试炼 = Boss Rush entrance) — no entry.
 *
 * Keys are EXACTLY the `ACT_BUNDLES[act].boss.id` strings for acts 11–29
 * plus the three hidden-boss keys, so `bossEntry(bundle.boss.id)` resolves
 * without a lookup table.
 *
 * Design contract:
 *   - Every boss: 3 phases, `untilHpPct` strictly descending, last phase 0,
 *     bilingual `{ zh, en }` phase labels, non-empty pattern tables.
 *   - `spriteBase` and every `summon.enemy` are legal `EnemyType` values
 *     (enforced at compile time by the strict types below).
 *   - Volume 2 (frost) mid bosses: hp gradient 460 → 620, bullet vocabulary
 *     `ice` / `needle` + `spiral` / `wall` / `aimed`, ice-blue / cyan-grey
 *     palette.
 *   - Volume 3 (citadel) mid bosses: hp gradient 640 → 815, bullet vocabulary
 *     `fire` / `orb` + `charge` / `ring` / `aimed` / `summon`, crimson /
 *     amber-gold palette (no neon purple).
 *
 * E3 merge (owned by work1, one line in `bossCatalog.ts`):
 *   import { BOSS_CATALOG_VOL23 } from './bossCatalogVol23';
 *   export const BOSS_CATALOG: Record<string, BossCatalogEntry> = {
 *     ...BOSS_CATALOG,   // keep the 卷一 entries above
 *     ...BOSS_CATALOG_VOL23,
 *   };
 */

import type { BossCatalogEntry, BossPatternStep } from './bossCatalog';
import type { EnemyType } from '../types';

/**
 * Catalog step with `summon.enemy` narrowed to the legal `EnemyType` union.
 * Re-declaring the union here makes an illegal summon id a compile error.
 */
type StrictStep =
  | Extract<BossPatternStep, { kind: 'ring' }>
  | Extract<BossPatternStep, { kind: 'aimed' }>
  | Extract<BossPatternStep, { kind: 'spiral' }>
  | Extract<BossPatternStep, { kind: 'wall' }>
  | { kind: 'summon'; enemy: EnemyType; count: number }
  | Extract<BossPatternStep, { kind: 'charge' }>
  | Extract<BossPatternStep, { kind: 'pause' }>;

type StrictPhase = Omit<BossCatalogEntry['phases'][number], 'patterns'> & { patterns: StrictStep[] };

/** `spriteBase` narrowed to `EnemyType` so an illegal visual base fails the build. */
interface StrictEntry extends Omit<BossCatalogEntry, 'spriteBase' | 'phases'> {
  spriteBase: EnemyType;
  phases: StrictPhase[];
}

/* ------------------------------------------------------------------ *
 *  卷二 · 霜窟 (frost) — Act 11–20
 *  冰蓝 / 青灰；ice·needle 弹道，spiral·wall·aimed 为主
 * ------------------------------------------------------------------ */

const FROST_ENTRIES = {
  /* Act 11 霜葬之门 — 霜铠守门人（重甲冰骑，冰墙） */
  boss_act11_gatekeeper: {
    key: 'boss_act11_gatekeeper',
    act: 11,
    volume: 'frost',
    name: 'FROSTMAIL GATEKEEPER',
    subtitle: 'Warden of the Frostburial Gate',
    accentColor: '#38bdf8',
    spriteBase: 'citadel_heavy',
    base: { hp: 460, speed: 52, radius: 23 },
    phases: [
      {
        untilHpPct: 0.65,
        label: { zh: '霜门封锁', en: 'Frostlock' },
        patterns: [
          { kind: 'wall', count: 10, gapIndex: 4, speed: 150, damage: 1, proj: 'ice', color: '#7dd3fc' },
          { kind: 'aimed', count: 2, spreadDeg: 12, speed: 280, damage: 1, proj: 'needle', color: '#e0f2fe' },
          { kind: 'ring', count: 12, speed: 170, damage: 1, proj: 'ice', color: '#bae6fd' },
          { kind: 'pause', sec: 0.8 },
        ],
      },
      {
        untilHpPct: 0.32,
        label: { zh: '霜铠推进', en: 'Frostmail Advance' },
        patterns: [
          { kind: 'wall', count: 12, gapIndex: 5, speed: 160, damage: 1, proj: 'ice', color: '#38bdf8' },
          { kind: 'spiral', streams: 3, speed: 165, damage: 1, durationSec: 1.6, spinRad: 2.0, proj: 'ice', color: '#7dd3fc' },
          { kind: 'aimed', count: 3, spreadDeg: 16, speed: 300, damage: 1, proj: 'needle', color: '#cffafe' },
          { kind: 'pause', sec: 0.75 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '冻门永闭', en: 'The Gate Sealed Forever' },
        patterns: [
          { kind: 'spiral', streams: 4, speed: 175, damage: 1, durationSec: 2.0, spinRad: -2.3, proj: 'ice', color: '#38bdf8' },
          { kind: 'wall', count: 14, gapIndex: 6, speed: 165, damage: 1, proj: 'ice', color: '#bae6fd' },
          { kind: 'ring', count: 18, speed: 190, damage: 1, proj: 'ice', color: '#e0f2fe' },
          { kind: 'summon', enemy: 'bone_knight', count: 2 },
          { kind: 'pause', sec: 0.7 },
        ],
      },
    ],
  },

  /* Act 12 深坑回廊 — 溺魂（水渠伏击者，召唤水牢） */
  boss_act12_drowned: {
    key: 'boss_act12_drowned',
    act: 12,
    volume: 'frost',
    name: 'THE DROWNED WRAITH',
    subtitle: 'Ambusher of the Frozen Conduits',
    accentColor: '#22d3ee',
    spriteBase: 'slime_bomber',
    base: { hp: 480, speed: 64, radius: 21 },
    phases: [
      {
        untilHpPct: 0.62,
        label: { zh: '水牢伏击', en: 'Conduit Ambush' },
        patterns: [
          { kind: 'aimed', count: 3, spreadDeg: 14, speed: 290, damage: 1, proj: 'needle', color: '#a5f3fc' },
          { kind: 'wall', count: 11, gapIndex: 4, speed: 155, damage: 1, proj: 'ice', color: '#67e8f9' },
          { kind: 'pause', sec: 0.85 },
        ],
      },
      {
        untilHpPct: 0.3,
        label: { zh: '沉流回旋', en: 'Sinking Spiral' },
        patterns: [
          { kind: 'spiral', streams: 3, speed: 160, damage: 1, durationSec: 1.7, spinRad: -1.9, proj: 'ice', color: '#22d3ee' },
          { kind: 'wall', count: 13, gapIndex: 5, speed: 160, damage: 1, proj: 'ice', color: '#a5f3fc' },
          { kind: 'summon', enemy: 'slime_bomber', count: 2 },
          { kind: 'pause', sec: 0.8 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '溺声灌耳', en: 'Drowning Chorus' },
        patterns: [
          { kind: 'spiral', streams: 4, speed: 175, damage: 1, durationSec: 2.1, spinRad: 2.4, proj: 'ice', color: '#67e8f9' },
          { kind: 'ring', count: 20, speed: 190, damage: 1, proj: 'ice', color: '#cffafe' },
          { kind: 'aimed', count: 4, spreadDeg: 22, speed: 305, damage: 1, proj: 'needle', color: '#e0f2fe' },
          { kind: 'wall', count: 15, gapIndex: 7, speed: 170, damage: 1, proj: 'ice', color: '#38bdf8' },
          { kind: 'pause', sec: 0.65 },
        ],
      },
    ],
  },

  /* Act 13 冰封骑士 — 冰封骑士长·凛霜（冰封骑士，霜刃） */
  boss_act13_frostblade: {
    key: 'boss_act13_frostblade',
    act: 13,
    volume: 'frost',
    name: 'FROSTBLADE RIN',
    subtitle: 'Captain of the Frozen Vanguard',
    accentColor: '#7dd3fc',
    spriteBase: 'bone_knight',
    base: { hp: 500, speed: 74, radius: 22 },
    phases: [
      {
        untilHpPct: 0.62,
        label: { zh: '霜刃三连', en: 'Frostblade Triad' },
        patterns: [
          { kind: 'aimed', count: 3, spreadDeg: 12, speed: 320, damage: 1, proj: 'needle', color: '#e0f2fe' },
          { kind: 'ring', count: 14, speed: 175, damage: 1, proj: 'ice', color: '#7dd3fc' },
          { kind: 'pause', sec: 0.7 },
        ],
      },
      {
        untilHpPct: 0.3,
        label: { zh: '冰封阵列', en: 'Frozen Ranks' },
        patterns: [
          { kind: 'wall', count: 12, gapIndex: 5, speed: 165, damage: 1, proj: 'ice', color: '#38bdf8' },
          { kind: 'aimed', count: 4, spreadDeg: 18, speed: 310, damage: 1, proj: 'needle', color: '#cffafe' },
          { kind: 'summon', enemy: 'bone_knight', count: 2 },
          { kind: 'pause', sec: 0.75 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '凛霜之刃', en: "Rin's Frostblade" },
        patterns: [
          { kind: 'spiral', streams: 4, speed: 180, damage: 1, durationSec: 2.0, spinRad: 2.2, proj: 'ice', color: '#bae6fd' },
          { kind: 'aimed', count: 5, spreadDeg: 26, speed: 330, damage: 1, proj: 'needle', color: '#f0f9ff' },
          { kind: 'wall', count: 15, gapIndex: 6, speed: 170, damage: 1, proj: 'ice', color: '#7dd3fc' },
          { kind: 'ring', count: 22, speed: 195, damage: 1, proj: 'ice', color: '#e0f2fe' },
          { kind: 'pause', sec: 0.6 },
        ],
      },
    ],
  },

  /* Act 14 镜中的另一人 — 镜影哨兵（镜中幻影） */
  boss_act14_mirror_sentinel: {
    key: 'boss_act14_mirror_sentinel',
    act: 14,
    volume: 'frost',
    name: 'MIRROR SENTINEL',
    subtitle: 'The Reflection That Learned to Kill',
    accentColor: '#94a3b8',
    spriteBase: 'cursed_turret',
    base: { hp: 520, speed: 46, radius: 22 },
    phases: [
      {
        untilHpPct: 0.6,
        label: { zh: '镜面列阵', en: 'Mirror Formation' },
        patterns: [
          { kind: 'ring', count: 14, speed: 175, damage: 1, proj: 'ice', color: '#cbd5e1' },
          { kind: 'aimed', count: 2, spreadDeg: 10, speed: 300, damage: 1, proj: 'needle', color: '#e2e8f0' },
          { kind: 'wall', count: 11, gapIndex: 4, speed: 155, damage: 1, proj: 'ice', color: '#94a3b8' },
          { kind: 'pause', sec: 0.8 },
        ],
      },
      {
        untilHpPct: 0.3,
        label: { zh: '双生倒影', en: 'Twin Reflections' },
        patterns: [
          { kind: 'summon', enemy: 'frost_mage', count: 2 },
          { kind: 'spiral', streams: 3, speed: 165, damage: 1, durationSec: 1.6, spinRad: 2.1, proj: 'ice', color: '#bae6fd' },
          { kind: 'wall', count: 13, gapIndex: 5, speed: 160, damage: 1, proj: 'ice', color: '#cbd5e1' },
          { kind: 'pause', sec: 0.75 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '镜裂千刃', en: 'Shattered Mirrors' },
        patterns: [
          { kind: 'spiral', streams: 5, speed: 180, damage: 1, durationSec: 2.2, spinRad: -2.4, proj: 'ice', color: '#e2e8f0' },
          { kind: 'wall', count: 16, gapIndex: 7, speed: 170, damage: 1, proj: 'ice', color: '#94a3b8' },
          { kind: 'ring', count: 24, speed: 195, damage: 1, proj: 'ice', color: '#f1f5f9' },
          { kind: 'aimed', count: 4, spreadDeg: 24, speed: 315, damage: 1, proj: 'needle', color: '#cffafe' },
          { kind: 'pause', sec: 0.6 },
        ],
      },
    ],
  },

  /* Act 15 信仰的裂口 — 焚典大祭司·伊格尼斯（火已熄灭，只剩霜） */
  boss_act15_ignis: {
    key: 'boss_act15_ignis',
    act: 15,
    volume: 'frost',
    name: 'PYRE-PRIEST IGNIS',
    subtitle: 'The Guttering Faith',
    accentColor: '#67e8f9',
    spriteBase: 'flame_imp',
    base: { hp: 540, speed: 58, radius: 21 },
    phases: [
      {
        untilHpPct: 0.62,
        label: { zh: '冻火经文', en: 'Frostbitten Litany' },
        patterns: [
          { kind: 'spiral', streams: 3, speed: 160, damage: 1, durationSec: 1.5, spinRad: 1.9, proj: 'ice', color: '#67e8f9' },
          { kind: 'wall', count: 12, gapIndex: 5, speed: 160, damage: 1, proj: 'ice', color: '#a5f3fc' },
          { kind: 'aimed', count: 3, spreadDeg: 14, speed: 300, damage: 1, proj: 'needle', color: '#e0f2fe' },
          { kind: 'pause', sec: 0.8 },
        ],
      },
      {
        untilHpPct: 0.3,
        label: { zh: '熄灭的火墙', en: 'The Firewall Extinguished' },
        patterns: [
          { kind: 'wall', count: 15, gapIndex: 6, speed: 170, damage: 1, proj: 'ice', color: '#38bdf8' },
          { kind: 'ring', count: 18, speed: 185, damage: 1, proj: 'ice', color: '#cffafe' },
          { kind: 'aimed', count: 4, spreadDeg: 20, speed: 310, damage: 1, proj: 'needle', color: '#a5f3fc' },
          { kind: 'summon', enemy: 'flame_imp', count: 2 },
          { kind: 'pause', sec: 0.75 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '无焰之祭', en: 'Ritual Without Flame' },
        patterns: [
          { kind: 'spiral', streams: 4, speed: 175, damage: 1, durationSec: 2.1, spinRad: -2.3, proj: 'ice', color: '#22d3ee' },
          { kind: 'wall', count: 16, gapIndex: 7, speed: 170, damage: 1, proj: 'ice', color: '#7dd3fc' },
          { kind: 'ring', count: 22, speed: 195, damage: 1, proj: 'ice', color: '#e0f2fe' },
          { kind: 'aimed', count: 5, spreadDeg: 26, speed: 320, damage: 1, proj: 'needle', color: '#f0f9ff' },
          { kind: 'pause', sec: 0.6 },
        ],
      },
    ],
  },

  /* Act 16 初代锚定者 — 祭魂使·无面（魂火祭司，召唤魂火） */
  boss_act16_faceless: {
    key: 'boss_act16_faceless',
    act: 16,
    volume: 'frost',
    name: 'THE FACELESS',
    subtitle: 'Soul-offering Herald',
    accentColor: '#a5f3fc',
    spriteBase: 'frost_mage',
    base: { hp: 555, speed: 62, radius: 21 },
    phases: [
      {
        untilHpPct: 0.6,
        label: { zh: '魂火阶梯', en: 'Stair of Soulflames' },
        patterns: [
          { kind: 'aimed', count: 3, spreadDeg: 12, speed: 305, damage: 1, proj: 'needle', color: '#cffafe' },
          { kind: 'spiral', streams: 3, speed: 165, damage: 1, durationSec: 1.6, spinRad: 2.0, proj: 'ice', color: '#a5f3fc' },
          { kind: 'pause', sec: 0.85 },
        ],
      },
      {
        untilHpPct: 0.3,
        label: { zh: '献祭回响', en: 'Offering Echo' },
        patterns: [
          { kind: 'summon', enemy: 'flame_imp', count: 2 },
          { kind: 'wall', count: 13, gapIndex: 5, speed: 165, damage: 1, proj: 'ice', color: '#7dd3fc' },
          { kind: 'ring', count: 18, speed: 185, damage: 1, proj: 'ice', color: '#e0f2fe' },
          { kind: 'pause', sec: 0.75 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '无面之礼', en: 'The Faceless Rite' },
        patterns: [
          { kind: 'spiral', streams: 5, speed: 180, damage: 1, durationSec: 2.2, spinRad: -2.5, proj: 'ice', color: '#67e8f9' },
          { kind: 'ring', count: 24, speed: 195, damage: 1, proj: 'ice', color: '#cffafe' },
          { kind: 'aimed', count: 5, spreadDeg: 28, speed: 325, damage: 1, proj: 'needle', color: '#f0f9ff' },
          { kind: 'wall', count: 15, gapIndex: 6, speed: 170, damage: 1, proj: 'ice', color: '#38bdf8' },
          { kind: 'pause', sec: 0.6 },
        ],
      },
    ],
  },

  /* Act 17 王陵铸坊 — 熔芯巨偶（机巧巨偶，熔火锤） */
  boss_act17_core: {
    key: 'boss_act17_core',
    act: 17,
    volume: 'frost',
    name: 'CORE-FURNACE GOLEM',
    subtitle: 'The Prototype Meant to Mend the Seal',
    accentColor: '#38bdf8',
    spriteBase: 'citadel_heavy',
    base: { hp: 575, speed: 40, radius: 25 },
    phases: [
      {
        untilHpPct: 0.62,
        label: { zh: '炉心启动', en: 'Furnace Core Online' },
        patterns: [
          { kind: 'ring', count: 16, speed: 180, damage: 1, proj: 'ice', color: '#7dd3fc' },
          { kind: 'wall', count: 12, gapIndex: 4, speed: 160, damage: 1, proj: 'ice', color: '#bae6fd' },
          { kind: 'aimed', count: 2, spreadDeg: 12, speed: 295, damage: 1, proj: 'needle', color: '#e0f2fe' },
          { kind: 'pause', sec: 0.8 },
        ],
      },
      {
        untilHpPct: 0.3,
        label: { zh: '熔锤锻打', en: 'Hammerfall Furnace' },
        patterns: [
          { kind: 'wall', count: 16, gapIndex: 7, speed: 175, damage: 1, proj: 'ice', color: '#38bdf8' },
          { kind: 'spiral', streams: 4, speed: 170, damage: 1, durationSec: 1.8, spinRad: 2.2, proj: 'ice', color: '#a5f3fc' },
          { kind: 'summon', enemy: 'cursed_turret', count: 2 },
          { kind: 'pause', sec: 0.75 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '重铸之炉', en: 'The Reforge' },
        patterns: [
          { kind: 'spiral', streams: 5, speed: 180, damage: 1, durationSec: 2.3, spinRad: -2.4, proj: 'ice', color: '#22d3ee' },
          { kind: 'wall', count: 18, gapIndex: 8, speed: 175, damage: 1, proj: 'ice', color: '#7dd3fc' },
          { kind: 'ring', count: 26, speed: 200, damage: 1, proj: 'ice', color: '#e0f2fe' },
          { kind: 'aimed', count: 4, spreadDeg: 24, speed: 320, damage: 1, proj: 'needle', color: '#cffafe' },
          { kind: 'summon', enemy: 'cursed_turret', count: 2 },
          { kind: 'pause', sec: 0.6 },
        ],
      },
    ],
  },

  /* Act 18 黎明之火 — 黎明守卫·焰冠骑士（未燃的焰冠） */
  boss_act18_crownwarden: {
    key: 'boss_act18_crownwarden',
    act: 18,
    volume: 'frost',
    name: 'DAWNWARDEN, THE FLAME-CROWNED',
    subtitle: 'Last Warden of the Dawnfire',
    accentColor: '#7dd3fc',
    spriteBase: 'boss_warden',
    base: { hp: 595, speed: 68, radius: 23 },
    phases: [
      {
        untilHpPct: 0.62,
        label: { zh: '焰冠试炼', en: 'Trial of the Crown' },
        patterns: [
          { kind: 'aimed', count: 4, spreadDeg: 16, speed: 315, damage: 1, proj: 'needle', color: '#e0f2fe' },
          { kind: 'ring', count: 16, speed: 180, damage: 1, proj: 'ice', color: '#7dd3fc' },
          { kind: 'spiral', streams: 3, speed: 165, damage: 1, durationSec: 1.6, spinRad: 2.0, proj: 'ice', color: '#bae6fd' },
          { kind: 'pause', sec: 0.75 },
        ],
      },
      {
        untilHpPct: 0.3,
        label: { zh: '寒枪列阵', en: 'Frostlance Formation' },
        patterns: [
          { kind: 'wall', count: 14, gapIndex: 6, speed: 168, damage: 1, proj: 'ice', color: '#38bdf8' },
          { kind: 'aimed', count: 5, spreadDeg: 22, speed: 325, damage: 1, proj: 'needle', color: '#cffafe' },
          { kind: 'summon', enemy: 'bone_knight', count: 2 },
          { kind: 'pause', sec: 0.7 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '黎明之火·冻', en: 'The Frozen Dawnfire' },
        patterns: [
          { kind: 'spiral', streams: 5, speed: 182, damage: 1, durationSec: 2.3, spinRad: -2.4, proj: 'ice', color: '#22d3ee' },
          { kind: 'wall', count: 18, gapIndex: 8, speed: 175, damage: 1, proj: 'ice', color: '#7dd3fc' },
          { kind: 'ring', count: 26, speed: 200, damage: 1, proj: 'ice', color: '#e0f2fe' },
          { kind: 'aimed', count: 6, spreadDeg: 30, speed: 335, damage: 1, proj: 'needle', color: '#f0f9ff' },
          { kind: 'pause', sec: 0.55 },
        ],
      },
    ],
  },

  /* Act 19 冰霜大巫妖 — 卷末大型 Boss（尤里安残魂） */
  boss_archlich: {
    key: 'boss_archlich',
    act: 19,
    volume: 'frost',
    name: 'CRYO ARCHLICH',
    subtitle: "Yurian's Remnant",
    accentColor: '#38bdf8',
    spriteBase: 'boss_archlich',
    base: { hp: 700, speed: 74, radius: 24 },
    phases: [
      {
        untilHpPct: 0.66,
        label: { zh: '霜骨苏醒', en: 'Frostbone Wakes' },
        patterns: [
          { kind: 'ring', count: 14, speed: 200, damage: 1, proj: 'ice', color: '#bae6fd' },
          { kind: 'aimed', count: 4, spreadDeg: 16, speed: 310, damage: 1, proj: 'needle', color: '#e0f2fe' },
          { kind: 'wall', count: 13, gapIndex: 5, speed: 170, damage: 1, proj: 'ice', color: '#7dd3fc' },
          { kind: 'pause', sec: 0.8 },
        ],
      },
      {
        untilHpPct: 0.33,
        label: { zh: '永冬之环', en: 'Ring of Everwinter' },
        patterns: [
          { kind: 'spiral', streams: 4, speed: 180, damage: 1, durationSec: 2.0, spinRad: 2.1, proj: 'ice', color: '#38bdf8' },
          { kind: 'wall', count: 17, gapIndex: 7, speed: 175, damage: 1, proj: 'ice', color: '#a5f3fc' },
          { kind: 'summon', enemy: 'frost_mage', count: 2 },
          { kind: 'ring', count: 20, speed: 200, damage: 1, proj: 'ice', color: '#e0f2fe' },
          { kind: 'pause', sec: 0.7 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '魂薪未熄', en: 'The Soul-Fuel Never Dies' },
        patterns: [
          { kind: 'spiral', streams: 6, speed: 190, damage: 1, durationSec: 2.6, spinRad: -2.5, proj: 'ice', color: '#22d3ee' },
          { kind: 'charge', speed: 380, damage: 2, recoverSec: 0.5 },
          { kind: 'aimed', count: 6, spreadDeg: 32, speed: 330, damage: 1, proj: 'needle', color: '#f0f9ff' },
          { kind: 'wall', count: 20, gapIndex: 9, speed: 180, damage: 1, proj: 'ice', color: '#7dd3fc' },
          { kind: 'ring', count: 28, speed: 210, damage: 1, proj: 'ice', color: '#cffafe' },
          { kind: 'pause', sec: 0.5 },
        ],
      },
    ],
  },

  /* Act 20 导火之线 — 导火使者·绯红先驱（引线未燃，霜中先驱） */
  boss_act20_fusebearer: {
    key: 'boss_act20_fusebearer',
    act: 20,
    volume: 'frost',
    name: 'FUSEBEARER, SCARLET VANGUARD',
    subtitle: 'The Line That Was Never Lit',
    accentColor: '#22d3ee',
    spriteBase: 'flame_imp',
    base: { hp: 620, speed: 78, radius: 21 },
    phases: [
      {
        untilHpPct: 0.6,
        label: { zh: '引线低鸣', en: 'The Fuse Hums Low' },
        patterns: [
          { kind: 'aimed', count: 4, spreadDeg: 14, speed: 320, damage: 1, proj: 'needle', color: '#cffafe' },
          { kind: 'spiral', streams: 3, speed: 170, damage: 1, durationSec: 1.5, spinRad: 2.2, proj: 'ice', color: '#67e8f9' },
          { kind: 'pause', sec: 0.7 },
        ],
      },
      {
        untilHpPct: 0.3,
        label: { zh: '寒焰推进', en: 'Coldflame Advance' },
        patterns: [
          { kind: 'wall', count: 13, gapIndex: 5, speed: 165, damage: 1, proj: 'ice', color: '#38bdf8' },
          { kind: 'ring', count: 20, speed: 185, damage: 1, proj: 'ice', color: '#a5f3fc' },
          { kind: 'aimed', count: 5, spreadDeg: 24, speed: 330, damage: 1, proj: 'needle', color: '#e0f2fe' },
          { kind: 'summon', enemy: 'flame_imp', count: 2 },
          { kind: 'pause', sec: 0.7 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '深渊之门', en: 'The Gate Begins to Open' },
        patterns: [
          { kind: 'spiral', streams: 5, speed: 185, damage: 1, durationSec: 2.3, spinRad: -2.4, proj: 'ice', color: '#22d3ee' },
          { kind: 'wall', count: 17, gapIndex: 8, speed: 175, damage: 1, proj: 'ice', color: '#7dd3fc' },
          { kind: 'ring', count: 26, speed: 200, damage: 1, proj: 'ice', color: '#cffafe' },
          { kind: 'aimed', count: 6, spreadDeg: 30, speed: 335, damage: 1, proj: 'needle', color: '#f0f9ff' },
          { kind: 'pause', sec: 0.55 },
        ],
      },
    ],
  },
} satisfies Record<string, StrictEntry>;

/* ------------------------------------------------------------------ *
 *  隐藏 Boss（Act 14 / 24 / 27）
 * ------------------------------------------------------------------ */

const HIDDEN_ENTRIES = {
  /* Act 14 隐藏层 2-H 镜冰回廊 — 霜镜女妖·白魇
     P1 复制主手弹道 · P2 2 冰镜分身 · P3 镜面旋转 + 冰环收缩 */
  boss_pale_mirror: {
    key: 'boss_pale_mirror',
    act: 14,
    volume: 'frost',
    name: 'THE PALE MARE',
    subtitle: 'Pale Maiden of the Frost Mirror',
    accentColor: '#e2e8f0',
    spriteBase: 'frost_mage',
    base: { hp: 680, speed: 70, radius: 22 },
    phases: [
      {
        untilHpPct: 0.66,
        label: { zh: '镜中复写', en: 'The Mirror Rewrites' },
        patterns: [
          { kind: 'aimed', count: 5, spreadDeg: 20, speed: 315, damage: 1, proj: 'needle', color: '#f1f5f9' },
          { kind: 'ring', count: 18, speed: 185, damage: 1, proj: 'ice', color: '#cbd5e1' },
          { kind: 'pause', sec: 0.8 },
        ],
      },
      {
        untilHpPct: 0.33,
        label: { zh: '双镜分身', en: 'Twin Mirrors' },
        patterns: [
          { kind: 'summon', enemy: 'frost_mage', count: 2 },
          { kind: 'spiral', streams: 4, speed: 175, damage: 1, durationSec: 1.8, spinRad: 2.2, proj: 'ice', color: '#bae6fd' },
          { kind: 'wall', count: 14, gapIndex: 6, speed: 168, damage: 1, proj: 'ice', color: '#94a3b8' },
          { kind: 'pause', sec: 0.7 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '霜镜收拢', en: 'The Frost Mirror Closes' },
        patterns: [
          { kind: 'spiral', streams: 6, speed: 185, damage: 1, durationSec: 2.5, spinRad: -2.6, proj: 'ice', color: '#e2e8f0' },
          { kind: 'wall', count: 18, gapIndex: 8, speed: 175, damage: 1, proj: 'ice', color: '#cbd5e1' },
          { kind: 'ring', count: 28, speed: 205, damage: 1, proj: 'ice', color: '#f1f5f9' },
          { kind: 'aimed', count: 6, spreadDeg: 32, speed: 335, damage: 1, proj: 'needle', color: '#f8fafc' },
          { kind: 'pause', sec: 0.5 },
        ],
      },
    ],
  },

  /* Act 24 隐藏层 守誓者之厅 — 残誓骑士·加雷斯
     P1 举盾反伤 · P2 战戟横扫 + 召 2 残影 · P3 断誓冲锋 */
  boss_oathbroken: {
    key: 'boss_oathbroken',
    act: 24,
    volume: 'citadel',
    name: 'GARETH, THE OATHBROKEN KNIGHT',
    subtitle: 'The Second-in-Command Who Never Came',
    accentColor: '#d97706',
    spriteBase: 'bone_knight',
    base: { hp: 840, speed: 68, radius: 23 },
    phases: [
      {
        untilHpPct: 0.66,
        label: { zh: '举盾守誓', en: 'The Shield Is Raised' },
        patterns: [
          { kind: 'ring', count: 20, speed: 190, damage: 1, proj: 'orb', color: '#94a3b8' },
          { kind: 'aimed', count: 4, spreadDeg: 16, speed: 305, damage: 1, proj: 'fire', color: '#fbbf24' },
          { kind: 'charge', speed: 340, damage: 2, recoverSec: 0.75 },
          { kind: 'pause', sec: 0.8 },
        ],
      },
      {
        untilHpPct: 0.33,
        label: { zh: '战戟横扫', en: 'Halberd Sweep' },
        patterns: [
          { kind: 'charge', speed: 365, damage: 2, recoverSec: 0.6 },
          { kind: 'aimed', count: 6, spreadDeg: 26, speed: 330, damage: 1, proj: 'fire', color: '#f97316' },
          { kind: 'summon', enemy: 'bone_knight', count: 2 },
          { kind: 'ring', count: 24, speed: 195, damage: 1, proj: 'orb', color: '#cbd5e1' },
          { kind: 'pause', sec: 0.7 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '断誓冲锋', en: 'The Broken-Oath Charge' },
        patterns: [
          { kind: 'charge', speed: 405, damage: 2, recoverSec: 0.45 },
          { kind: 'ring', count: 32, speed: 215, damage: 1, proj: 'fire', color: '#ef4444' },
          { kind: 'aimed', count: 8, spreadDeg: 34, speed: 355, damage: 1, proj: 'fire', color: '#fde68a' },
          { kind: 'summon', enemy: 'bone_knight', count: 3 },
          { kind: 'pause', sec: 0.5 },
        ],
      },
    ],
  },

  /* Act 27 隐藏层 回声之间 — 深渊回响
     P1 镜像玩家招式 · P2 历代守护者残影 · P3 深渊拷问 */
  boss_abyss_echo: {
    key: 'boss_abyss_echo',
    act: 27,
    volume: 'citadel',
    name: 'THE ABYSS ECHO',
    subtitle: 'Three Thousand Years of Answers',
    accentColor: '#fbbf24',
    spriteBase: 'boss_warden',
    base: { hp: 960, speed: 72, radius: 25 },
    phases: [
      {
        untilHpPct: 0.66,
        label: { zh: '回声低语', en: 'The Echo Whispers' },
        patterns: [
          { kind: 'aimed', count: 6, spreadDeg: 18, speed: 320, damage: 1, proj: 'orb', color: '#fbbf24' },
          { kind: 'ring', count: 22, speed: 195, damage: 1, proj: 'fire', color: '#f59e0b' },
          { kind: 'charge', speed: 380, damage: 2, recoverSec: 0.7 },
          { kind: 'pause', sec: 0.8 },
        ],
      },
      {
        untilHpPct: 0.33,
        label: { zh: '历代残影', en: 'Shades of Guardians Past' },
        patterns: [
          { kind: 'summon', enemy: 'boss_warden', count: 1 },
          { kind: 'summon', enemy: 'bone_knight', count: 2 },
          { kind: 'spiral', streams: 5, speed: 190, damage: 1, durationSec: 2.2, spinRad: 2.4, proj: 'ice', color: '#7dd3fc' },
          { kind: 'aimed', count: 7, spreadDeg: 30, speed: 345, damage: 1, proj: 'fire', color: '#fbbf24' },
          { kind: 'pause', sec: 0.7 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '深渊拷问', en: 'The Abyss Interrogation' },
        patterns: [
          { kind: 'spiral', streams: 6, speed: 200, damage: 1, durationSec: 2.6, spinRad: -2.5, proj: 'fire', color: '#f97316' },
          { kind: 'charge', speed: 415, damage: 2, recoverSec: 0.45 },
          { kind: 'ring', count: 34, speed: 215, damage: 1, proj: 'fire', color: '#ef4444' },
          { kind: 'aimed', count: 9, spreadDeg: 38, speed: 360, damage: 1, proj: 'orb', color: '#fde68a' },
          { kind: 'summon', enemy: 'boss_warden', count: 2 },
          { kind: 'pause', sec: 0.45 },
        ],
      },
    ],
  },
} satisfies Record<string, StrictEntry>;

/* ------------------------------------------------------------------ *
 *  卷三 · 黑曜堡 (citadel) — Act 21–30
 *  赤红 / 琥珀金；fire·orb 弹道，charge·ring·aimed·summon 为主（禁霓虹紫）
 * ------------------------------------------------------------------ */

const CITADEL_ENTRIES = {
  /* Act 21 黑曜堡外环 — 裁决者·奥瑞恩（道廷巡逻官，符戒） */
  boss_act21_orrin: {
    key: 'boss_act21_orrin',
    act: 21,
    volume: 'citadel',
    name: 'JUSTICAR ORRIN',
    subtitle: 'Warden of the Obsidian Ring',
    accentColor: '#f59e0b',
    spriteBase: 'bone_knight',
    base: { hp: 640, speed: 66, radius: 22 },
    phases: [
      {
        untilHpPct: 0.64,
        label: { zh: '符文裁决', en: 'Runic Judgment' },
        patterns: [
          { kind: 'aimed', count: 4, spreadDeg: 16, speed: 300, damage: 1, proj: 'fire', color: '#fbbf24' },
          { kind: 'ring', count: 16, speed: 185, damage: 1, proj: 'fire', color: '#ef4444' },
          { kind: 'charge', speed: 340, damage: 2, recoverSec: 0.7 },
          { kind: 'pause', sec: 0.8 },
        ],
      },
      {
        untilHpPct: 0.3,
        label: { zh: '戒律封锁', en: 'Discipline Lockdown' },
        patterns: [
          { kind: 'charge', speed: 360, damage: 2, recoverSec: 0.6 },
          { kind: 'aimed', count: 5, spreadDeg: 22, speed: 320, damage: 1, proj: 'fire', color: '#f97316' },
          { kind: 'summon', enemy: 'bone_knight', count: 2 },
          { kind: 'ring', count: 20, speed: 190, damage: 1, proj: 'fire', color: '#fb923c' },
          { kind: 'pause', sec: 0.7 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '终审判决', en: 'Sentence of the Ring' },
        patterns: [
          { kind: 'charge', speed: 390, damage: 2, recoverSec: 0.5 },
          { kind: 'ring', count: 26, speed: 200, damage: 1, proj: 'fire', color: '#ef4444' },
          { kind: 'aimed', count: 6, spreadDeg: 30, speed: 335, damage: 1, proj: 'fire', color: '#fbbf24' },
          { kind: 'summon', enemy: 'bone_knight', count: 3 },
          { kind: 'pause', sec: 0.55 },
        ],
      },
    ],
  },

  /* Act 22 净化者的低语 — 招降官·索恩（幻音法师，魅惑 + 屏障） */
  boss_act22_thorne: {
    key: 'boss_act22_thorne',
    act: 22,
    volume: 'citadel',
    name: 'HERALD THORNE',
    subtitle: 'He Who Offers Co-Rulership',
    accentColor: '#d97706',
    spriteBase: 'cursed_turret',
    base: { hp: 665, speed: 44, radius: 23 },
    phases: [
      {
        untilHpPct: 0.62,
        label: { zh: '招降之音', en: 'The Herald’s Pitch' },
        patterns: [
          { kind: 'ring', count: 18, speed: 180, damage: 1, proj: 'orb', color: '#fbbf24' },
          { kind: 'aimed', count: 3, spreadDeg: 12, speed: 290, damage: 1, proj: 'fire', color: '#f97316' },
          { kind: 'pause', sec: 0.85 },
        ],
      },
      {
        untilHpPct: 0.3,
        label: { zh: '共治幻幕', en: 'Curtain of Co-Rulership' },
        patterns: [
          { kind: 'summon', enemy: 'flame_imp', count: 2 },
          { kind: 'aimed', count: 5, spreadDeg: 24, speed: 320, damage: 1, proj: 'fire', color: '#fb923c' },
          { kind: 'ring', count: 22, speed: 190, damage: 1, proj: 'orb', color: '#f59e0b' },
          { kind: 'charge', speed: 330, damage: 2, recoverSec: 0.7 },
          { kind: 'pause', sec: 0.75 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '最后通牒', en: 'The Final Offer' },
        patterns: [
          { kind: 'charge', speed: 370, damage: 2, recoverSec: 0.55 },
          { kind: 'ring', count: 28, speed: 205, damage: 1, proj: 'fire', color: '#ef4444' },
          { kind: 'aimed', count: 6, spreadDeg: 32, speed: 340, damage: 1, proj: 'fire', color: '#fde68a' },
          { kind: 'summon', enemy: 'flame_imp', count: 2 },
          { kind: 'pause', sec: 0.6 },
        ],
      },
    ],
  },

  /* Act 23 深渊的价码 — 绯红使徒（契约代行者，血火双系） */
  boss_act23_cinder: {
    key: 'boss_act23_cinder',
    act: 23,
    volume: 'citadel',
    name: 'CINDER APOSTLE',
    subtitle: 'Bearer of the Crimson Contract',
    accentColor: '#dc2626',
    spriteBase: 'flame_imp',
    base: { hp: 690, speed: 60, radius: 21 },
    phases: [
      {
        untilHpPct: 0.62,
        label: { zh: '血火契约', en: 'The Blood-Fire Contract' },
        patterns: [
          { kind: 'aimed', count: 4, spreadDeg: 18, speed: 310, damage: 1, proj: 'fire', color: '#ef4444' },
          { kind: 'ring', count: 16, speed: 185, damage: 1, proj: 'orb', color: '#f97316' },
          { kind: 'summon', enemy: 'flame_imp', count: 2 },
          { kind: 'pause', sec: 0.8 },
        ],
      },
      {
        untilHpPct: 0.3,
        label: { zh: '代价索偿', en: 'The Price Is Named' },
        patterns: [
          { kind: 'charge', speed: 350, damage: 2, recoverSec: 0.65 },
          { kind: 'aimed', count: 5, spreadDeg: 24, speed: 325, damage: 1, proj: 'fire', color: '#fb923c' },
          { kind: 'ring', count: 22, speed: 190, damage: 1, proj: 'fire', color: '#dc2626' },
          { kind: 'pause', sec: 0.7 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '契约归位', en: 'The Contract Seals' },
        patterns: [
          { kind: 'charge', speed: 385, damage: 2, recoverSec: 0.5 },
          { kind: 'ring', count: 28, speed: 205, damage: 1, proj: 'fire', color: '#ef4444' },
          { kind: 'aimed', count: 7, spreadDeg: 34, speed: 345, damage: 1, proj: 'fire', color: '#fbbf24' },
          { kind: 'summon', enemy: 'flame_imp', count: 3 },
          { kind: 'pause', sec: 0.55 },
        ],
      },
    ],
  },

  /* Act 24 囚禁之塔 — 塔守·锁链巨偶（塔守） */
  boss_act24_chain_golem: {
    key: 'boss_act24_chain_golem',
    act: 24,
    volume: 'citadel',
    name: 'TOWER WARDEN, CHAIN GOLEM',
    subtitle: 'Keeper of the Prison Tower',
    accentColor: '#b91c1c',
    spriteBase: 'citadel_heavy',
    base: { hp: 715, speed: 38, radius: 25 },
    phases: [
      {
        untilHpPct: 0.64,
        label: { zh: '锁链囚笼', en: 'Chain-Locked Cage' },
        patterns: [
          { kind: 'ring', count: 18, speed: 180, damage: 1, proj: 'orb', color: '#f97316' },
          { kind: 'aimed', count: 3, spreadDeg: 14, speed: 295, damage: 1, proj: 'fire', color: '#fbbf24' },
          { kind: 'pause', sec: 0.85 },
        ],
      },
      {
        untilHpPct: 0.3,
        label: { zh: '铁链横扫', en: 'Iron Chain Sweep' },
        patterns: [
          { kind: 'charge', speed: 320, damage: 2, recoverSec: 0.75 },
          { kind: 'aimed', count: 5, spreadDeg: 26, speed: 325, damage: 1, proj: 'fire', color: '#fb923c' },
          { kind: 'charge', speed: 340, damage: 2, recoverSec: 0.6 },
          { kind: 'summon', enemy: 'bone_knight', count: 2 },
          { kind: 'pause', sec: 0.75 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '囚牢合围', en: 'The Cell Closes' },
        patterns: [
          { kind: 'charge', speed: 375, damage: 2, recoverSec: 0.55 },
          { kind: 'ring', count: 28, speed: 205, damage: 1, proj: 'fire', color: '#ef4444' },
          { kind: 'aimed', count: 6, spreadDeg: 30, speed: 340, damage: 1, proj: 'fire', color: '#fde68a' },
          { kind: 'summon', enemy: 'bone_knight', count: 3 },
          { kind: 'pause', sec: 0.55 },
        ],
      },
    ],
  },

  /* Act 25 五百个空位 — 聚合亡魂·五百誓约（召唤亡魂潮） */
  boss_act25_oathbound: {
    key: 'boss_act25_oathbound',
    act: 25,
    volume: 'citadel',
    name: 'OATHBOUND AGGREGATE',
    subtitle: 'Five Hundred Oaths in One Body',
    accentColor: '#f59e0b',
    spriteBase: 'bone_knight',
    base: { hp: 740, speed: 50, radius: 24 },
    phases: [
      {
        untilHpPct: 0.62,
        label: { zh: '空席点名', en: 'Roll Call of Empty Seats' },
        patterns: [
          { kind: 'aimed', count: 5, spreadDeg: 18, speed: 305, damage: 1, proj: 'fire', color: '#fbbf24' },
          { kind: 'ring', count: 20, speed: 185, damage: 1, proj: 'orb', color: '#f97316' },
          { kind: 'summon', enemy: 'bone_knight', count: 3 },
          { kind: 'pause', sec: 0.8 },
        ],
      },
      {
        untilHpPct: 0.3,
        label: { zh: '亡魂潮涌', en: 'The Tide of Empty Oaths' },
        patterns: [
          { kind: 'summon', enemy: 'bone_knight', count: 3 },
          { kind: 'charge', speed: 340, damage: 2, recoverSec: 0.7 },
          { kind: 'aimed', count: 6, spreadDeg: 26, speed: 330, damage: 1, proj: 'fire', color: '#ef4444' },
          { kind: 'ring', count: 24, speed: 195, damage: 1, proj: 'fire', color: '#fb923c' },
          { kind: 'pause', sec: 0.7 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '誓约回响', en: 'The Oath Answers' },
        patterns: [
          { kind: 'charge', speed: 380, damage: 2, recoverSec: 0.55 },
          { kind: 'ring', count: 30, speed: 210, damage: 1, proj: 'fire', color: '#ef4444' },
          { kind: 'aimed', count: 7, spreadDeg: 34, speed: 350, damage: 1, proj: 'fire', color: '#fde68a' },
          { kind: 'summon', enemy: 'bone_knight', count: 3 },
          { kind: 'pause', sec: 0.5 },
        ],
      },
    ],
  },

  /* Act 26 信标之间 — 桥守·黑曜巨像（门桥巨像，符文炮） */
  boss_act26_colossus: {
    key: 'boss_act26_colossus',
    act: 26,
    volume: 'citadel',
    name: 'BRIDGE-WARDEN, OBSIDIAN COLOSSUS',
    subtitle: 'Gatekeeper of the Seal',
    accentColor: '#dc2626',
    spriteBase: 'boss_warden',
    base: { hp: 765, speed: 34, radius: 26 },
    phases: [
      {
        untilHpPct: 0.64,
        label: { zh: '符文炮击', en: 'Rune Barrage' },
        patterns: [
          { kind: 'ring', count: 22, speed: 190, damage: 1, proj: 'orb', color: '#f59e0b' },
          { kind: 'aimed', count: 5, spreadDeg: 20, speed: 315, damage: 1, proj: 'fire', color: '#fb923c' },
          { kind: 'summon', enemy: 'cursed_turret', count: 2 },
          { kind: 'pause', sec: 0.85 },
        ],
      },
      {
        untilHpPct: 0.3,
        label: { zh: '巨像碾压', en: 'Colossus Crush' },
        patterns: [
          { kind: 'charge', speed: 310, damage: 2, recoverSec: 0.8 },
          { kind: 'aimed', count: 6, spreadDeg: 28, speed: 335, damage: 1, proj: 'fire', color: '#ef4444' },
          { kind: 'ring', count: 24, speed: 195, damage: 1, proj: 'fire', color: '#f97316' },
          { kind: 'charge', speed: 330, damage: 2, recoverSec: 0.65 },
          { kind: 'pause', sec: 0.75 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '封印之门', en: "The Seal's Door" },
        patterns: [
          { kind: 'charge', speed: 360, damage: 2, recoverSec: 0.5 },
          { kind: 'ring', count: 32, speed: 215, damage: 1, proj: 'fire', color: '#dc2626' },
          { kind: 'aimed', count: 7, spreadDeg: 34, speed: 350, damage: 1, proj: 'fire', color: '#fbbf24' },
          { kind: 'summon', enemy: 'cursed_turret', count: 3 },
          { kind: 'pause', sec: 0.55 },
        ],
      },
    ],
  },

  /* Act 27 门后的门 — 裂隙巡行者（两界边界游魂） */
  boss_act27_riftwalker: {
    key: 'boss_act27_riftwalker',
    act: 27,
    volume: 'citadel',
    name: 'RIFT WALKER',
    subtitle: 'Strider of the Twofold Boundary',
    accentColor: '#f97316',
    spriteBase: 'frost_mage',
    base: { hp: 790, speed: 72, radius: 21 },
    phases: [
      {
        untilHpPct: 0.62,
        label: { zh: '裂隙徘徊', en: 'Prowl Along the Rift' },
        patterns: [
          { kind: 'aimed', count: 5, spreadDeg: 16, speed: 320, damage: 1, proj: 'fire', color: '#f97316' },
          { kind: 'ring', count: 20, speed: 185, damage: 1, proj: 'orb', color: '#fbbf24' },
          { kind: 'charge', speed: 360, damage: 2, recoverSec: 0.65 },
          { kind: 'pause', sec: 0.75 },
        ],
      },
      {
        untilHpPct: 0.3,
        label: { zh: '界火喷涌', en: 'Boundary-Fire Eruption' },
        patterns: [
          { kind: 'charge', speed: 385, damage: 2, recoverSec: 0.55 },
          { kind: 'aimed', count: 6, spreadDeg: 28, speed: 340, damage: 1, proj: 'fire', color: '#ef4444' },
          { kind: 'summon', enemy: 'flame_imp', count: 3 },
          { kind: 'ring', count: 24, speed: 195, damage: 1, proj: 'fire', color: '#dc2626' },
          { kind: 'pause', sec: 0.7 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '门后回响', en: 'Echo Beyond the Door' },
        patterns: [
          { kind: 'charge', speed: 400, damage: 2, recoverSec: 0.45 },
          { kind: 'ring', count: 32, speed: 215, damage: 1, proj: 'fire', color: '#ef4444' },
          { kind: 'aimed', count: 8, spreadDeg: 36, speed: 355, damage: 1, proj: 'fire', color: '#fbbf24' },
          { kind: 'summon', enemy: 'flame_imp', count: 3 },
          { kind: 'pause', sec: 0.5 },
        ],
      },
    ],
  },

  /* Act 28 米兰达的福音 — 福音骑士长（圣座守卫，剑盾 + 圣火） */
  boss_act28_evangel: {
    key: 'boss_act28_evangel',
    act: 28,
    volume: 'citadel',
    name: 'EVANGEL CAPTAIN',
    subtitle: 'Captain of the Holy Seat',
    accentColor: '#fbbf24',
    spriteBase: 'citadel_heavy',
    base: { hp: 815, speed: 62, radius: 24 },
    phases: [
      {
        untilHpPct: 0.64,
        label: { zh: '圣火洗礼', en: 'Baptism of Holy Fire' },
        patterns: [
          { kind: 'ring', count: 22, speed: 190, damage: 1, proj: 'fire', color: '#fbbf24' },
          { kind: 'aimed', count: 5, spreadDeg: 18, speed: 320, damage: 1, proj: 'fire', color: '#f97316' },
          { kind: 'charge', speed: 350, damage: 2, recoverSec: 0.7 },
          { kind: 'pause', sec: 0.8 },
        ],
      },
      {
        untilHpPct: 0.3,
        label: { zh: '剑盾圣裁', en: 'Blade-and-Shield Verdict' },
        patterns: [
          { kind: 'charge', speed: 370, damage: 2, recoverSec: 0.6 },
          { kind: 'summon', enemy: 'bone_knight', count: 3 },
          { kind: 'aimed', count: 6, spreadDeg: 26, speed: 335, damage: 1, proj: 'fire', color: '#ef4444' },
          { kind: 'ring', count: 26, speed: 200, damage: 1, proj: 'orb', color: '#f59e0b' },
          { kind: 'pause', sec: 0.7 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '福音终章', en: "The Gospel's Last Verse" },
        patterns: [
          { kind: 'charge', speed: 395, damage: 2, recoverSec: 0.5 },
          { kind: 'ring', count: 34, speed: 215, damage: 1, proj: 'fire', color: '#dc2626' },
          { kind: 'aimed', count: 8, spreadDeg: 34, speed: 350, damage: 1, proj: 'fire', color: '#fde68a' },
          { kind: 'summon', enemy: 'flame_imp', count: 3 },
          { kind: 'pause', sec: 0.5 },
        ],
      },
    ],
  },

  /* Act 29 两界交汇点 — 卷末大型 Boss（绯红霸主·米兰达） */
  boss_overlord: {
    key: 'boss_overlord',
    act: 29,
    volume: 'citadel',
    name: 'CRIMSON OVERLORD',
    subtitle: 'Miranda, Where the Abyss Bleeds Through',
    accentColor: '#ef4444',
    spriteBase: 'boss_overlord',
    base: { hp: 900, speed: 82, radius: 25 },
    phases: [
      {
        untilHpPct: 0.66,
        label: { zh: '绯红形态', en: 'The Crimson Form' },
        patterns: [
          { kind: 'ring', count: 20, speed: 205, damage: 1, proj: 'fire', color: '#ef4444' },
          { kind: 'aimed', count: 6, spreadDeg: 20, speed: 325, damage: 1, proj: 'fire', color: '#fbbf24' },
          { kind: 'charge', speed: 370, damage: 2, recoverSec: 0.65 },
          { kind: 'summon', enemy: 'flame_imp', count: 2 },
          { kind: 'pause', sec: 0.8 },
        ],
      },
      {
        untilHpPct: 0.33,
        label: { zh: '深渊形态', en: 'The Abyssal Form' },
        patterns: [
          { kind: 'spiral', streams: 5, speed: 190, damage: 1, durationSec: 2.2, spinRad: 2.3, proj: 'fire', color: '#dc2626' },
          { kind: 'charge', speed: 400, damage: 2, recoverSec: 0.55 },
          { kind: 'aimed', count: 7, spreadDeg: 30, speed: 345, damage: 1, proj: 'fire', color: '#f97316' },
          { kind: 'summon', enemy: 'citadel_heavy', count: 2 },
          { kind: 'ring', count: 28, speed: 210, damage: 1, proj: 'fire', color: '#ef4444' },
          { kind: 'pause', sec: 0.65 },
        ],
      },
      {
        untilHpPct: 0,
        label: { zh: '两界主宰', en: 'Sovereign of Two Worlds' },
        patterns: [
          { kind: 'spiral', streams: 6, speed: 200, damage: 1, durationSec: 2.6, spinRad: -2.5, proj: 'fire', color: '#f59e0b' },
          { kind: 'charge', speed: 420, damage: 2, recoverSec: 0.45 },
          { kind: 'ring', count: 36, speed: 220, damage: 1, proj: 'fire', color: '#ef4444' },
          { kind: 'aimed', count: 9, spreadDeg: 38, speed: 360, damage: 1, proj: 'fire', color: '#fde68a' },
          { kind: 'summon', enemy: 'flame_imp', count: 3 },
          { kind: 'pause', sec: 0.45 },
        ],
      },
    ],
  },
} satisfies Record<string, StrictEntry>;

/**
 * 卷二 + 卷三 + 3 隐藏 Boss 的完整弹幕表。
 *
 * work1 在 `bossCatalog.ts` 的 `BOSS_CATALOG` 里一行 spread 合入即可
 * （见文件头注释）；本文件本身不改动任何既有文件。
 */
export const BOSS_CATALOG_VOL23: Record<string, BossCatalogEntry> = {
  ...FROST_ENTRIES,
  ...HIDDEN_ENTRIES,
  ...CITADEL_ENTRIES,
};
