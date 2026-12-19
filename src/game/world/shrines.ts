/**
 * IRONCRYPT — 圣像祝福 (M3-A / A3). Pure data layer, zero DOM.
 *
 * Design contract: docs/M3_CONTENT_DESIGN.md §4 (圣像雕像祝福) +
 * docs/M3_ARCHITECTURE_PLAN.md §1 (world/shrines.ts) + M3-A 拍板:
 *   - 5 座圣像，ID 与已定稿图标严格一一对应
 *     (`public/assets/icons/shrines/<id>.png`).
 *   - 每座是**双选场景交互**（E 键）：虔诚祈祷 / 砸碎石像。
 *     - 祈祷：花费金币换取该圣像的祝福（本局持续；同种可叠层，上限见
 *       `prayMaxStacks`），效果全部折算为 `BuildModifier[]`，走
 *       `BuildManager.rebuild()` 的既有钳制（DR ≤ 50%、CD ≤ 55% 等），引擎
 *       不新增分支、不新增数值通道。
 *     - 砸毁：立刻拿到金币 + 灵魂宝石碎片，但失去该圣像的祝福选项，并
 *       触发 1 波伏击（当幕精英 ×3，docs §4）。
 *   - 祝福效果与 M2 三选一天赋是**两套分离的数值池**（§4 尾注）：本文件
 *     只定义圣像池，`src/game/build/perks.ts` 不受影响。
 *
 * Engine wiring (owned by work1): 交互点 → `prayShrine()` / `smashShrine()`
 * → 祈祷走 `build.rebuild(prayModifiers)`（或等价的一次性祝福槽），砸毁走
 * `smashReward` 结算 + 生成精英伏击波。引擎只需读取本文件的数据。
 *
 * Not part of this file: 圣像在关卡中的**生成位置**（每幕 1–2 座，幕段 2
 * 战斗/宝箱房旁）属于 dungeon 生成层，由 work1 在 `dungeon.ts` 侧接线。
 */

import type { BuildModifier } from '../build/types';
import type { LocalizedText } from '../story/types';

/* ------------------------------------------------------------------ */
/* Types                                                              */
/* ------------------------------------------------------------------ */

/** The 5 shrine ids — identical to the shipped icon file names. */
export type ShrineId = 'shrine_war' | 'shrine_guard' | 'shrine_sage' | 'shrine_venom' | 'shrine_echo';

/**
 * Prayer effects that cannot be expressed as a pure stat modifier.
 * The engine executes them; the data layer only describes them.
 */
export type ShrinePrayEffect =
  /** Immediately refill the shield to maximum. */
  | { kind: 'refill_shield' }
  /** Refill `amount` shield for every `rooms` combat rooms cleared. */
  | { kind: 'shield_per_rooms'; rooms: number; amount: number }
  /** Grant `count` extra perk rerolls (三选一重抽) for the whole run. */
  | { kind: 'bonus_perk_reroll'; count: number };

/** Risk taken when smashing: an elite ambush wave + a bilingual warning. */
export interface ShrineSmashRisk {
  /** Elite count in the ambush wave triggered by smashing (docs §4: 3). */
  ambushElites: number;
  /** Warning text shown on the smash button / confirmation. */
  warning: LocalizedText;
}

/** Loot granted by smashing the statue (docs §4: +25–45 gold, +20 soul shards). */
export interface ShrineSmashReward {
  /** Gold granted immediately (doc range 25–45). */
  gold: number;
  /** Soul gem shards granted immediately (doc: 20, run-scoped). */
  soulGems: number;
  /** The ambush wave the smash triggers. */
  risk: ShrineSmashRisk;
  /**
   * Optional extra penalty applied to the player on smash (hp / shield /
   * energy). Optional by design: docs §4 defines the smash cost as
   * gold + soul shards + ambush only, so no shrine sets it today — the
   * field exists so tuning never needs a schema change.
   */
  penalty?: { hp?: number; shield?: number; energy?: number };
}

export interface ShrineDef {
  id: ShrineId;
  name: LocalizedText;
  /** What the blessing does (numbers match the modifiers below). */
  desc: LocalizedText;
  /** Label + outcome of the "pray" option. */
  prayText: LocalizedText;
  /** Label + outcome of the "smash" option. */
  smashText: LocalizedText;
  /** Icon file stem under `assets/icons/shrines/`. */
  iconKey: string;
  /** Gold cost of praying. */
  prayCostGold: number;
  /** Blessing modifiers (folded into BuildManager, clamped by BUILD_CAPS). */
  prayModifiers: BuildModifier[];
  /** Engine-executed prayer effects (shield refill / reroll …). */
  prayEffects?: ShrinePrayEffect[];
  /** Max stacks of this blessing per run (docs §4: war = 1, others ≤ 2). */
  prayMaxStacks: number;
  /** Loot + risk of smashing instead of praying. */
  smashReward: ShrineSmashReward;
}

/* ------------------------------------------------------------------ */
/* Data — 5 shrines (docs/M3_CONTENT_DESIGN.md §4 table)              */
/* ------------------------------------------------------------------ */

export const SHRINES: ShrineDef[] = [
  {
    id: 'shrine_war',
    name: { zh: '战神像', en: 'Shrine of War' },
    desc: {
      zh: '本局武器伤害 +12%（最多叠 1 层）。',
      en: '+12% weapon damage for the rest of the run (max 1 stack).',
    },
    prayText: {
      zh: '虔诚祈祷 · 支付 12 金币 · 战神的加护（伤害 +12%）',
      en: 'Pray · 12 gold · The Warlord\'s favor (+12% damage)',
    },
    smashText: {
      zh: '砸碎石像 · +35 金币 +20 魂晶碎片 · 但会惊动守卫',
      en: 'Smash · +35 gold & +20 soul shards · but something stirs',
    },
    iconKey: 'shrine_war',
    prayCostGold: 12,
    prayModifiers: [{ stat: 'damage', op: 'add', value: 0.12 }],
    prayMaxStacks: 1,
    smashReward: {
      gold: 35,
      soulGems: 20,
      risk: {
        ambushElites: 3,
        warning: {
          zh: '碎石飞溅——3 只当幕精英正从阴影里走来。',
          en: 'Stone dust falls — 3 elites of this act are already coming.',
        },
      },
    },
  },
  {
    id: 'shrine_guard',
    name: { zh: '守护像', en: 'Shrine of Warding' },
    desc: {
      zh: '立即回满护盾；本局最大护盾 +1、护盾回复 +15%。',
      en: 'Shield refills to full now; +1 max shield and +15% shield regen for the run.',
    },
    prayText: {
      zh: '虔诚祈祷 · 支付 18 金币 · 立刻回满护盾（最大护盾 +1、回复 +15%）',
      en: 'Pray · 18 gold · Shield refills now (+1 max shield, +15% regen)',
    },
    smashText: {
      zh: '砸碎石像 · +25 金币 +20 魂晶碎片 · 护佑随之碎裂',
      en: 'Smash · +25 gold & +20 soul shards · the ward breaks with it',
    },
    iconKey: 'shrine_guard',
    prayCostGold: 18,
    prayModifiers: [
      { stat: 'maxShield', op: 'add', value: 1 },
      { stat: 'shieldRegen', op: 'mul', value: 0.15 },
    ],
    prayEffects: [{ kind: 'refill_shield' }],
    prayMaxStacks: 2,
    smashReward: {
      gold: 25,
      soulGems: 20,
      risk: {
        ambushElites: 3,
        warning: {
          zh: '盾面碎裂声惊动了守卫——3 只当幕精英扑来。',
          en: 'The shattered ward screams for help — 3 act elites charge in.',
        },
      },
    },
  },
  {
    id: 'shrine_sage',
    name: { zh: '贤者像', en: 'Shrine of the Sage' },
    desc: {
      zh: '本局技能冷却 -15%，最大能量 +20。',
      en: '-15% skill cooldown and +20 max energy for the run.',
    },
    prayText: {
      zh: '虔诚祈祷 · 支付 20 金币 · 贤者的低语（冷却 -15%、能量 +20）',
      en: 'Pray · 20 gold · The Sage\'s whisper (-15% cooldown, +20 energy)',
    },
    smashText: {
      zh: '砸碎石像 · +30 金币 +20 魂晶碎片 · 秘传随之散佚',
      en: 'Smash · +30 gold & +20 soul shards · the teachings scatter',
    },
    iconKey: 'shrine_sage',
    prayCostGold: 20,
    prayModifiers: [
      { stat: 'skillCooldown', op: 'add', value: -0.15 },
      { stat: 'maxEnergy', op: 'add', value: 20 },
    ],
    prayMaxStacks: 2,
    smashReward: {
      gold: 30,
      soulGems: 20,
      risk: {
        ambushElites: 3,
        warning: {
          zh: '石像开裂的瞬间，3 只当幕精英循声而来。',
          en: 'As the stone splits, 3 elites of this act come running.',
        },
      },
    },
  },
  {
    id: 'shrine_venom',
    name: { zh: '猎手像', en: 'Shrine of the Hunt' },
    desc: {
      zh: '本局暴击率 +10%，异常状态持续时间 +20%。',
      en: '+10% crit chance and +20% status duration for the run.',
    },
    prayText: {
      zh: '虔诚祈祷 · 支付 15 金币 · 猎手的准星（暴击 +10%、异常 +20%）',
      en: 'Pray · 15 gold · The Hunter\'s mark (+10% crit, +20% status)',
    },
    smashText: {
      zh: '砸碎石像 · +40 金币 +20 魂晶碎片 · 毒牙四溅',
      en: 'Smash · +40 gold & +20 soul shards · venom sprays everywhere',
    },
    iconKey: 'shrine_venom',
    prayCostGold: 15,
    prayModifiers: [
      { stat: 'critChance', op: 'add', value: 10 },
      { stat: 'statusDuration', op: 'mul', value: 0.2 },
    ],
    prayMaxStacks: 2,
    smashReward: {
      gold: 40,
      soulGems: 20,
      risk: {
        ambushElites: 3,
        warning: {
          zh: '毒液溅了一地——3 只当幕精英循味而来。',
          en: 'Venom pools on the floor — 3 act elites follow the scent.',
        },
      },
    },
  },
  {
    id: 'shrine_echo',
    name: { zh: '回音像', en: 'Shrine of Echoes' },
    desc: {
      zh: '每清理 2 个战斗房自动回满 1 点护盾，且额外获得 1 次三选一重抽机会（整局一次）。',
      en: 'Refill 1 shield every 2 combat rooms cleared, plus 1 extra perk reroll for the run.',
    },
    prayText: {
      zh: '虔诚祈祷 · 支付 25 金币 · 回声低语（每 2 房回 1 护盾、+1 次重抽）',
      en: 'Pray · 25 gold · Echoes answer (1 shield / 2 rooms, +1 reroll)',
    },
    smashText: {
      zh: '砸碎石像 · +45 金币 +20 魂晶碎片 · 回声就此沉寂',
      en: 'Smash · +45 gold & +20 soul shards · the echoes fall silent',
    },
    iconKey: 'shrine_echo',
    prayCostGold: 25,
    prayModifiers: [],
    prayEffects: [
      { kind: 'shield_per_rooms', rooms: 2, amount: 1 },
      { kind: 'bonus_perk_reroll', count: 1 },
    ],
    prayMaxStacks: 1,
    smashReward: {
      gold: 45,
      soulGems: 20,
      risk: {
        ambushElites: 3,
        warning: {
          zh: '回声尖叫——3 只当幕精英被声音引来。',
          en: 'The echoes scream — 3 act elites come for the noise.',
        },
      },
    },
  },
];

/* ------------------------------------------------------------------ */
/* Lookups & helpers                                                  */
/* ------------------------------------------------------------------ */

export const SHRINE_BY_ID: Record<ShrineId, ShrineDef> = SHRINES.reduce(
  (acc, s) => {
    acc[s.id] = s;
    return acc;
  },
  {} as Record<ShrineId, ShrineDef>,
);

export const SHRINE_IDS: ShrineId[] = SHRINES.map((s) => s.id);

/** Icon path helper — `public/assets/icons/shrines/<id>.png`. */
export function shrineIconSrc(id: ShrineId): string {
  return `assets/icons/shrines/${SHRINE_BY_ID[id].iconKey}.png`;
}

/** Uniform random shrine (rng injectable so callers can seed the roll). */
export function pickRandomShrine(rng: () => number = Math.random): ShrineDef {
  const idx = Math.floor(rng() * SHRINES.length);
  return SHRINES[Math.min(SHRINES.length - 1, Math.max(0, idx))];
}

/** Can this shrine still be prayed to? (`stacks` = blessings already owned). */
export function canPrayShrine(shrine: ShrineDef, stacks: number): boolean {
  return stacks < shrine.prayMaxStacks;
}

/** Can the player afford to pray at this shrine right now? */
export function canAffordShrine(shrine: ShrineDef, gold: number): boolean {
  return gold >= shrine.prayCostGold;
}

/** Total gold the player can gain from smashing every shrine once. */
export const SHRINE_SMASH_GOLD_TOTAL = SHRINES.reduce((a, s) => a + s.smashReward.gold, 0);
