/**
 * IRONCRYPT — 黑猫「煤球」进化形态 + 铁砧「猫之赐福」升级线 (M3-C / §6).
 * Pure data & calculation layer — zero DOM, zero storage writes.
 *
 * Design contract: docs/M3_CONTENT_DESIGN.md §6 (黑猫「煤球」协同与进化) +
 * docs/M3_ARCHITECTURE_PLAN.md §1 (world/catMeta.ts):
 *   - **局内基础协同**：自动拾取 60px 内金币/能量/魂晶；每 2.5 秒扑击附近敌人
 *     （武器基础伤害的 35%），继承 `pet_attack` 钩子与
 *     `relic_clockwork_cat` / `perk_soul_link`。
 *   - **进化节点**：猫等级 **3 与 6** 各进化一次（单局内；重开重置）。
 *   - **4 条进化形态**（夜影猫 / 霜毒猫 / 铁壁猫 / 灵火猫），按本局主构筑标签
 *     自动决定；平票顺序 `crit → status → shield → summon`；首次进化可**三选一锁定**。
 *   - **局外铁砧赐福线**（圣所「猫之赐福」，共 5 级）：依次提升
 *     **煤球伤害 / 经验获取 / 初始等级 / 拾取范围 / 外观色**；
 *     持久字段 `meta.catLevel`、`meta.catSkin`（默认 0）。
 *
 * 本文件只描述"是什么"与"算出多少"：形态表、赐福表、以及三个纯计算函数
 *   - `catProfile(form, anvilLevel)` — 形态 + 赐福等级 → 运行时剖面
 *   - `nextAnvilUpgradeCost(level)`  — 下一级赐福的魂晶消耗
 *   - `unlockedCatForms(clearedActs, meta)` — 当前已解锁的形态
 * 引擎（work1）在既有的「猫扑击 / 猫拾取 / 猫升级」挂载点读取这些数据；
 * **引擎不新增每形态分支**——形态效果以 `CatFormEffect` 声明式描述，
 * 由引擎按 `kind` 分派（与 M2 的 modifiers / triggers 二分法一致）。
 *
 * Not part of this file: 猫的精灵渲染、进化演出、圣所升级台 UI（由 work1 /
 * UI 侧负责）；本文件不读写 `meta`，只接收调用方传入的最小 meta 切片。
 */

import type { BuildModifier, BuildTag } from '../build/types';
import type { LocalizedText } from '../story/types';

/* ------------------------------------------------------------------ */
/* Types                                                              */
/* ------------------------------------------------------------------ */

/**
 * 形态 id：`cat_base` = 基础形态（煤球本体），其余 4 条为进化形态。
 * 形态 id 同时是外观 / 存档 key 的稳定标识（勿改名，改名需迁档）。
 */
export type CatFormId =
  | 'cat_base'
  | 'cat_nightshade'
  | 'cat_venomfrost'
  | 'cat_aegis'
  | 'cat_spiritflame';

/** 进化档位：0 = 未进化，3 = 三级进化，6 = 六级进化。 */
export type CatEvolutionTier = 0 | 3 | 6;

/**
 * 形态效果的声明式描述（引擎按 `kind` 分派，不为每形态写分支）。
 *
 * 数值口径与 docs §6 表一致：
 *   - pct / damagePct 为「武器基础伤害」的百分比（小数）。
 *   - radius 为像素半径；duration / cooldown 为秒。
 */
export type CatFormEffect =
  /** 继承玩家暴击率的百分比（0.5 = 继承 50%）。 */
  | { kind: 'crit_inherit'; pct: number }
  /** 煤球暴击时回复能量。 */
  | { kind: 'crit_energy'; amount: number; cooldown: number }
  /** 暴击率额外提升（百分点）。 */
  | { kind: 'crit_bonus'; pct: number }
  /** 暴击时在目标处产生暗影爆（半径 px，伤害为武器伤害百分比）。 */
  | { kind: 'shadow_burst'; radius: number; damagePct: number }
  /** 煤球攻击附带冰冷 / 中毒（秒）。 */
  | { kind: 'status_on_pounce'; chill: number; poison: number }
  /** 击杀时扩散毒 / 冰（半径 px，伤害为武器伤害百分比）。 */
  | { kind: 'status_burst'; radius: number; damagePct: number }
  /** 异常状态持续时间加成（小数）。 */
  | { kind: 'status_duration'; pct: number }
  /** 玩家护盾回复时释放护盾圈（吸收次数，冷却秒）。 */
  | { kind: 'shield_bubble'; charges: number; cooldown: number }
  /** 护盾破裂时替玩家承受一次溢出伤害。 */
  | { kind: 'shield_overflow_guard'; charges: number }
  /** 扑击变为多枚追踪灵火（枚数，单枚伤害百分比）。 */
  | { kind: 'spiritflame_pounce'; count: number; damagePct: number }
  /** 施放技能时额外召唤一个幻影（持续秒）。 */
  | { kind: 'skill_phantom'; duration: number };

export interface CatFormDef {
  id: CatFormId;
  name: LocalizedText;
  /** 一句话形态说明。 */
  desc: LocalizedText;
  /** 决定该形态的构筑标签；`null` = 基础形态（无标签）。 */
  tag: BuildTag | null;
  /** 3 级进化效果文案。 */
  tier3: LocalizedText;
  /** 6 级进化效果文案。 */
  tier6: LocalizedText;
  /** 3 级时挂载的效果。 */
  tier3Effects: CatFormEffect[];
  /** 6 级时挂载的效果（与 3 级效果叠加生效）。 */
  tier6Effects: CatFormEffect[];
  /** 需要通关到第几幕才允许锁定该形态（基础形态为 1）。 */
  unlockAct: number;
  /** 形态主色（渲染 / UI 用）。 */
  accent: string;
  /** 图标文件主干名 `assets/icons/pets/<iconKey>.png`（M3 美术 P2 批次）。 */
  iconKey: string;
}

/** 外观色（皮肤）——`meta.catSkin` 取值 0..5，默认 0。 */
export interface CatSkinDef {
  id: number;
  name: LocalizedText;
  /** 毛色 / 光晕主色。 */
  accent: string;
}

/** 铁砧「猫之赐福」的一级。 */
export interface CatAnvilLevelDef {
  /** 1..5。 */
  level: number;
  name: LocalizedText;
  desc: LocalizedText;
  /** 升到**本级**所需魂晶（Lv0→1 = 40，V1-A 拍板）。 */
  soulGemCost: number;
  /** 本级带来的 BuildManager 数值加成（进入 BuildModifier 通道）。 */
  modifiers: BuildModifier[];
  /** 猫经验获取加成（小数，进 XP 通道，不属于 BuildStatKey）。 */
  xpMult: number;
  /** 起始猫等级加成。 */
  startLevelBonus: number;
  /** 本级解锁的外观色 id（写入 `meta.catSkin`）。 */
  skinId: number;
}

/** `unlockedCatForms` 需要的最小 meta 切片（与 `MetaProgress` 结构兼容）。 */
export interface CatMetaSlice {
  /** `meta.catLevel` — 铁砧赐福等级 0..5。 */
  catLevel?: number;
  /** `meta.catSkin` — 外观色 id，默认 0。 */
  catSkin?: number;
}

/** 运行时剖面（`catProfile` 的返回值）。 */
export interface CatProfile {
  /** 当前形态 id。 */
  form: CatFormId;
  /** 形态名（双语）。 */
  formName: LocalizedText;
  /** 铁砧赐福等级（0..5）。 */
  anvilLevel: number;
  /** 本局猫等级。 */
  catLevel: number;
  /** 当前进化档位。 */
  tier: CatEvolutionTier;
  /** 煤球自身伤害倍率（含赐福加成）。 */
  damageMult: number;
  /** 扑击间隔（秒）。 */
  pounceInterval: number;
  /** 扑击伤害 = 玩家武器基础伤害 × 本值。 */
  pounceDamagePct: number;
  /** 自动拾取半径（px）。 */
  pickupRadius: number;
  /** 猫经验获取倍率。 */
  xpMult: number;
  /** 本局起始猫等级。 */
  startLevel: number;
  /** 升到下一级所需经验。 */
  xpPerLevel: number;
  /** 当前生效的形态效果（3 级 + 6 级叠加）。 */
  effects: CatFormEffect[];
  /** 赐福线带来的 BuildModifier 汇总（可直接进 BuildManager）。 */
  modifiers: BuildModifier[];
  /** 外观色 id。 */
  skinId: number;
  /** 外观色主色。 */
  accent: string;
}

/* ------------------------------------------------------------------ */
/* Base numbers (docs §6)                                             */
/* ------------------------------------------------------------------ */

/** 煤球基础数值（docs §6「局内基础协同」）。 */
export const CAT_BASE_STATS = {
  /** 自动拾取半径（px）。 */
  pickupRadius: 60,
  /** 扑击间隔（秒）。 */
  pounceInterval: 2.5,
  /** 扑击伤害占武器基础伤害的比例。 */
  pounceDamagePct: 0.35,
  /** 起始猫等级。 */
  startLevel: 1,
  /** 每级所需经验。 */
  xpPerLevel: 20,
} as const;

/** 进化节点（猫等级）。 */
export const CAT_EVOLUTION_LEVELS = [3, 6] as const;

/** 首次进化时可手动锁定的形态数量（三选一）。 */
export const CAT_FORM_LOCK_CHOICES = 3;

/** 铁砧赐福最高等级。 */
export const CAT_ANVIL_MAX_LEVEL = 5;

/** 圣所「猫之赐福」升级线解锁幕（V1-A 拍板：前移至 Act 05，卷一中期即开放）。 */
export const CAT_ANVIL_UNLOCK_ACT = 5;

/**
 * 赐福等级对形态解锁的提前量：每级提前 1 幕，最多提前 2 幕。
 * （本文件口径；work1 若采用别的落点只需改这一处常数。）
 */
export const CAT_FORM_UNLOCK_EARLY_PER_LEVEL = 1;

/** 形态解锁最多可提前的幕数上限。 */
export const CAT_FORM_UNLOCK_EARLY_MAX = 2;

/* ------------------------------------------------------------------ */
/* Data — 5 形态 (基础 + 4 进化)                                      */
/* ------------------------------------------------------------------ */

export const CAT_FORMS: CatFormDef[] = [
  {
    id: 'cat_base',
    name: { zh: '煤球', en: 'Coalball' },
    desc: {
      zh: '基础形态：自动拾取金币与魂晶，每 2.5 秒扑击附近敌人。',
      en: 'Base form: picks up gold and soul shards, pounces every 2.5s.',
    },
    tag: null,
    tier3: { zh: '（基础形态无专属进化）', en: '(Base form has no evolution)' },
    tier6: { zh: '（基础形态无专属进化）', en: '(Base form has no evolution)' },
    tier3Effects: [],
    tier6Effects: [],
    unlockAct: 1,
    accent: '#a1a1aa',
    iconKey: 'cat_base',
  },
  {
    id: 'cat_nightshade',
    name: { zh: '夜影猫', en: 'Nightshade Cat' },
    desc: {
      zh: '暴击流向：暗影缠身，暴击时撕开夜色。',
      en: 'Crit path: wreathed in shadow, tearing open the night on crits.',
    },
    tag: 'crit',
    tier3: {
      zh: '继承玩家 50% 暴击率；煤球暴击回 1 能量（1 秒冷却）。',
      en: 'Inherits 50% of your crit chance; coalball crits restore 1 energy (1s cd).',
    },
    tier6: {
      zh: '暴击产生 40px 暗影爆（60% 伤害）；暴击率额外 +5%。',
      en: 'Crits burst a 40px shadow blast (60% damage); +5% crit chance.',
    },
    tier3Effects: [
      { kind: 'crit_inherit', pct: 0.5 },
      { kind: 'crit_energy', amount: 1, cooldown: 1 },
    ],
    tier6Effects: [
      { kind: 'shadow_burst', radius: 40, damagePct: 0.6 },
      { kind: 'crit_bonus', pct: 5 },
    ],
    unlockAct: 3,
    accent: '#6d5a8d',
    iconKey: 'cat_nightshade',
  },
  {
    id: 'cat_venomfrost',
    name: { zh: '霜毒猫', en: 'Venomfrost Cat' },
    desc: {
      zh: '异常流向：爪尖带霜，齿间带毒。',
      en: 'Status path: frost on the claws, venom on the fangs.',
    },
    tag: 'status',
    tier3: {
      zh: '煤球攻击施加 1 秒冰冷 + 2 秒中毒。',
      en: 'Coalball hits apply 1s chill and 2s poison.',
    },
    tier6: {
      zh: '击杀触发 60px 毒 / 冰扩散；异常状态持续时间 +15%。',
      en: 'Kills spread poison and frost in a 60px burst; +15% status duration.',
    },
    tier3Effects: [{ kind: 'status_on_pounce', chill: 1, poison: 2 }],
    tier6Effects: [
      { kind: 'status_burst', radius: 60, damagePct: 0 },
      { kind: 'status_duration', pct: 0.15 },
    ],
    unlockAct: 5,
    accent: '#4ade80',
    iconKey: 'cat_venomfrost',
  },
  {
    id: 'cat_aegis',
    name: { zh: '铁壁猫', en: 'Aegis Cat' },
    desc: {
      zh: '护盾流向：把玩家的护盾当成自己的皮。',
      en: 'Shield path: wears your ward like its own hide.',
    },
    tag: 'shield',
    tier3: {
      zh: '玩家护盾回复时释放小护盾圈（吸收 1 次伤害，10 秒冷却）。',
      en: 'Shield regen releases a bubble that absorbs 1 hit (10s cd).',
    },
    tier6: {
      zh: '护盾破裂时代替承受 1 次溢出伤害（每个护盾周期 1 次）。',
      en: 'When the shield breaks, it absorbs one overflow hit (once per cycle).',
    },
    tier3Effects: [{ kind: 'shield_bubble', charges: 1, cooldown: 10 }],
    tier6Effects: [{ kind: 'shield_overflow_guard', charges: 1 }],
    unlockAct: 7,
    accent: '#38bdf8',
    iconKey: 'cat_aegis',
  },
  {
    id: 'cat_spiritflame',
    name: { zh: '灵火猫', en: 'Spiritflame Cat' },
    desc: {
      zh: '召唤流向：扑击化作两枚追魂的灵火。',
      en: 'Summon path: its pounce splits into two seeking spirit flames.',
    },
    tag: 'summon',
    tier3: {
      zh: '扑击变 2 枚追踪灵火（每枚 45% 伤害）。',
      en: 'Pounce becomes 2 seeking spirit flames (45% damage each).',
    },
    tier6: {
      zh: '施放技能额外召唤 1 个 8 秒幻影。',
      en: 'Casting a skill also summons an 8s phantom.',
    },
    tier3Effects: [{ kind: 'spiritflame_pounce', count: 2, damagePct: 0.45 }],
    tier6Effects: [{ kind: 'skill_phantom', duration: 8 }],
    unlockAct: 9,
    accent: '#fb923c',
    iconKey: 'cat_spiritflame',
  },
];

/* ------------------------------------------------------------------ */
/* Data — 铁砧「猫之赐福」5 级                                        */
/* ------------------------------------------------------------------ */

/** 外观色（`meta.catSkin` 0..5；0 = 默认煤球）。 */
export const CAT_SKINS: CatSkinDef[] = [
  { id: 0, name: { zh: '煤球', en: 'Coalball' }, accent: '#a1a1aa' },
  { id: 1, name: { zh: '余烬', en: 'Ember' }, accent: '#b45309' },
  { id: 2, name: { zh: '霜灰', en: 'Frostash' }, accent: '#94a3b8' },
  { id: 3, name: { zh: '青铜', en: 'Bronze' }, accent: '#c99762' },
  { id: 4, name: { zh: '琥珀金', en: 'Amber' }, accent: '#fde047' },
  { id: 5, name: { zh: '白炽', en: 'Whitehot' }, accent: '#f8fafc' },
];

export const CAT_ANVIL_LEVELS: CatAnvilLevelDef[] = [
  {
    level: 1,
    name: { zh: '炉边余烬', en: 'Hearth Ember' },
    desc: { zh: '煤球伤害 +10%。', en: '+10% coalball damage.' },
    // V1-A: Lv0→1 costs 40（原 0 = 免费会使 nextAnvilUpgradeCost(0) 失去意义）。
    soulGemCost: 40,
    modifiers: [{ stat: 'petDamage', op: 'mul', value: 0.1 }],
    xpMult: 0,
    startLevelBonus: 0,
    skinId: 1,
  },
  {
    level: 2,
    name: { zh: '灵巧双爪', en: 'Sure Paws' },
    desc: { zh: '猫经验获取 +25%。', en: '+25% cat experience gain.' },
    soulGemCost: 40,
    modifiers: [],
    xpMult: 0.25,
    startLevelBonus: 0,
    skinId: 2,
  },
  {
    level: 3,
    name: { zh: '老练猎手', en: 'Veteran Hunter' },
    desc: { zh: '起始猫等级 +1。', en: '+1 starting cat level.' },
    soulGemCost: 70,
    modifiers: [],
    xpMult: 0,
    startLevelBonus: 1,
    skinId: 3,
  },
  {
    level: 4,
    name: { zh: '远视之瞳', en: 'Far Sight' },
    desc: { zh: '自动拾取范围 +30%。', en: '+30% auto-pickup radius.' },
    soulGemCost: 110,
    modifiers: [{ stat: 'pickupRadius', op: 'mul', value: 0.3 }],
    xpMult: 0,
    startLevelBonus: 0,
    skinId: 4,
  },
  {
    level: 5,
    name: { zh: '心炭', en: 'Heart of Coal' },
    desc: { zh: '解锁最高外观色：白炽之煤。', en: 'Unlocks the top skin: whitehot coal.' },
    soulGemCost: 160,
    modifiers: [],
    xpMult: 0,
    startLevelBonus: 0,
    skinId: 5,
  },
];

/* ------------------------------------------------------------------ */
/* Lookups                                                            */
/* ------------------------------------------------------------------ */

export const CAT_FORM_BY_ID: Record<CatFormId, CatFormDef> = CAT_FORMS.reduce(
  (acc, f) => {
    acc[f.id] = f;
    return acc;
  },
  {} as Record<CatFormId, CatFormDef>,
);

export const CAT_FORM_IDS: CatFormId[] = CAT_FORMS.map((f) => f.id);

/** 4 条进化形态（不含基础形态）。 */
export const CAT_EVOLVED_FORMS: CatFormDef[] = CAT_FORMS.filter((f) => f.tag !== null);

export const CAT_ANVIL_BY_LEVEL: Record<number, CatAnvilLevelDef> = CAT_ANVIL_LEVELS.reduce(
  (acc, l) => {
    acc[l.level] = l;
    return acc;
  },
  {} as Record<number, CatAnvilLevelDef>,
);

export const CAT_SKIN_BY_ID: Record<number, CatSkinDef> = CAT_SKINS.reduce(
  (acc, s) => {
    acc[s.id] = s;
    return acc;
  },
  {} as Record<number, CatSkinDef>,
);

/** 平票判定顺序（docs §6：crit → status → shield → summon）。 */
export const CAT_FORM_TIE_ORDER: BuildTag[] = ['crit', 'status', 'shield', 'summon'];

/* ------------------------------------------------------------------ */
/* Pure calculations                                                  */
/* ------------------------------------------------------------------ */

/** 进化档位：猫等级 → 0 / 3 / 6。 */
export function catEvolutionTier(catLevel: number): CatEvolutionTier {
  const lv = Math.max(0, Math.floor(catLevel));
  if (lv >= CAT_EVOLUTION_LEVELS[1]) return 6;
  if (lv >= CAT_EVOLUTION_LEVELS[0]) return 3;
  return 0;
}

/** 升到下一级所需经验（线性，docs 未给曲线，此处取定值口径）。 */
export function catXpForLevel(catLevel: number): number {
  const lv = Math.max(1, Math.floor(catLevel));
  return CAT_BASE_STATS.xpPerLevel * lv;
}

/** 赐福等级对形态解锁的提前幕数（每级 1 幕，最多 2 幕）。 */
export function catFormUnlockShift(catLevel: number): number {
  const lv = Math.max(0, Math.min(CAT_ANVIL_MAX_LEVEL, Math.floor(catLevel)));
  return Math.min(CAT_FORM_UNLOCK_EARLY_MAX, lv * CAT_FORM_UNLOCK_EARLY_PER_LEVEL);
}

/** 某形态在给定赐福等级下的**有效**解锁幕。 */
export function catFormUnlockAct(form: CatFormDef, anvilLevel: number): number {
  return Math.max(1, form.unlockAct - catFormUnlockShift(anvilLevel));
}

/**
 * 已解锁的形态列表（基础形态永远在列）。
 *
 * @param clearedActs 已通关幕号数组（campaign.clearedActs）
 * @param meta        `meta.catLevel` / `meta.catSkin` 切片
 */
export function unlockedCatForms(clearedActs: number[], meta: CatMetaSlice = {}): CatFormDef[] {
  const maxCleared = clearedActs && clearedActs.length ? Math.max(...clearedActs) : 0;
  const anvil = Math.max(0, Math.min(CAT_ANVIL_MAX_LEVEL, Math.floor(meta.catLevel ?? 0)));
  return CAT_FORMS.filter((f) => {
    if (f.id === 'cat_base') return true;
    return maxCleared >= catFormUnlockAct(f, anvil);
  });
}

/**
 * 首次进化时可手动锁定（三选一）的候选形态。
 * 数量不足 3 时返回全部可用项；基础形态不参与锁定选择。
 */
export function catFormLockOptions(clearedActs: number[], meta: CatMetaSlice = {}): CatFormDef[] {
  return unlockedCatForms(clearedActs, meta)
    .filter((f) => f.id !== 'cat_base')
    .slice(0, CAT_FORM_LOCK_CHOICES);
}

/**
 * 按本局主构筑标签自动决定形态；平票按 `crit → status → shield → summon`。
 *
 * @param weights 各标签的权重 / 计数（值大者胜）
 */
export function resolveCatFormFromTags(weights: Partial<Record<BuildTag, number>>): CatFormId {
  let best: BuildTag | null = null;
  let bestValue = -1;
  for (const tag of CAT_FORM_TIE_ORDER) {
    const value = weights[tag] ?? 0;
    if (value > bestValue) {
      bestValue = value;
      best = tag;
    }
  }
  if (!best) return 'cat_base';
  const form = CAT_EVOLVED_FORMS.find((f) => f.tag === best);
  return form ? form.id : 'cat_base';
}

/**
 * 下一级铁砧赐福的魂晶消耗。
 *
 * @param level 当前赐福等级（0..5）
 * @returns 升到下一级所需魂晶；已满级返回 `null`
 */
export function nextAnvilUpgradeCost(level: number): number | null {
  const current = Math.max(0, Math.min(CAT_ANVIL_MAX_LEVEL, Math.floor(level)));
  const nextLevel = current + 1;
  if (nextLevel > CAT_ANVIL_MAX_LEVEL) return null;
  const def = CAT_ANVIL_BY_LEVEL[nextLevel];
  return def ? def.soulGemCost : null;
}

/** 累计到给定等级的赐福加成（BuildModifier 汇总）。 */
export function catAnvilModifiers(anvilLevel: number): BuildModifier[] {
  const lv = Math.max(0, Math.min(CAT_ANVIL_MAX_LEVEL, Math.floor(anvilLevel)));
  const out: BuildModifier[] = [];
  for (const level of CAT_ANVIL_LEVELS) {
    if (level.level > lv) break;
    out.push(...level.modifiers);
  }
  return out;
}

/** 累计到给定等级的猫经验倍率（1 = 无加成）。 */
export function catAnvilXpMult(anvilLevel: number): number {
  const lv = Math.max(0, Math.min(CAT_ANVIL_MAX_LEVEL, Math.floor(anvilLevel)));
  return 1 + CAT_ANVIL_LEVELS.filter((l) => l.level <= lv).reduce((a, l) => a + l.xpMult, 0);
}

/** 累计到给定等级的起始猫等级加成。 */
export function catAnvilStartLevelBonus(anvilLevel: number): number {
  const lv = Math.max(0, Math.min(CAT_ANVIL_MAX_LEVEL, Math.floor(anvilLevel)));
  return CAT_ANVIL_LEVELS.filter((l) => l.level <= lv).reduce((a, l) => a + l.startLevelBonus, 0);
}

/** 赐福等级解锁的外观色列表。 */
export function unlockedCatSkins(anvilLevel: number): CatSkinDef[] {
  const lv = Math.max(0, Math.min(CAT_ANVIL_MAX_LEVEL, Math.floor(anvilLevel)));
  const ids = new Set<number>([0]);
  for (const level of CAT_ANVIL_LEVELS) {
    if (level.level <= lv) ids.add(level.skinId);
  }
  return CAT_SKINS.filter((s) => ids.has(s.id));
}

/** 解析当前外观色（未解锁时回落到 0）。 */
export function resolveCatSkin(meta: CatMetaSlice = {}): CatSkinDef {
  const lv = Math.max(0, Math.min(CAT_ANVIL_MAX_LEVEL, Math.floor(meta.catLevel ?? 0)));
  const unlocked = new Set(unlockedCatSkins(lv).map((s) => s.id));
  const wanted = Math.floor(meta.catSkin ?? 0);
  return CAT_SKIN_BY_ID[unlocked.has(wanted) ? wanted : 0] ?? CAT_SKIN_BY_ID[0];
}

/**
 * 形态 + 赐福等级 → 运行时剖面（纯计算，不读写任何状态）。
 *
 * @param form       形态 id
 * @param anvilLevel 铁砧赐福等级（0..5）
 * @param catLevel   本局猫等级（决定进化档位，默认 1）
 */
export function catProfile(
  form: CatFormId,
  anvilLevel: number,
  catLevel: number = CAT_BASE_STATS.startLevel,
): CatProfile {
  const def = CAT_FORM_BY_ID[form] ?? CAT_FORM_BY_ID.cat_base;
  const lv = Math.max(0, Math.min(CAT_ANVIL_MAX_LEVEL, Math.floor(anvilLevel)));
  const catLv = Math.max(1, Math.floor(catLevel));
  const tier = catEvolutionTier(catLv);
  const modifiers = catAnvilModifiers(lv);

  let damageMult = 1;
  let pickupRadius = CAT_BASE_STATS.pickupRadius;
  for (const m of modifiers) {
    if (m.stat === 'petDamage' && m.op === 'mul') damageMult *= 1 + m.value;
    if (m.stat === 'pickupRadius' && m.op === 'mul') pickupRadius *= 1 + m.value;
  }

  const effects: CatFormEffect[] = [];
  if (tier >= 3) effects.push(...def.tier3Effects);
  if (tier >= 6) effects.push(...def.tier6Effects);

  const startLevel = CAT_BASE_STATS.startLevel + catAnvilStartLevelBonus(lv);

  // 外观色：取赐福等级已解锁的最高一款（`meta.catSkin` 由调用方覆盖时
  // 仍以 `resolveCatSkin` 为准）。
  const unlockedSkins = unlockedCatSkins(lv);
  const skin = unlockedSkins.length ? unlockedSkins[unlockedSkins.length - 1] : CAT_SKIN_BY_ID[0];

  return {
    form: def.id,
    formName: def.name,
    anvilLevel: lv,
    catLevel: catLv,
    tier,
    damageMult,
    pounceInterval: CAT_BASE_STATS.pounceInterval,
    pounceDamagePct: CAT_BASE_STATS.pounceDamagePct,
    pickupRadius,
    xpMult: catAnvilXpMult(lv),
    startLevel,
    xpPerLevel: catXpForLevel(catLv),
    effects,
    modifiers,
    skinId: skin.id,
    accent: def.accent,
  };
}
