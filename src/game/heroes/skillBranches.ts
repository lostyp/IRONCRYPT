/**
 * IRONCRYPT V1-D — 6 英雄技能二选一分支（纯数据层，零 DOM）。
 *
 * Design contract (V1-D handoff): 每位可玩英雄各提供 2 个可切换主动技能 —
 *   - 分支 A（默认）：与现有 HeroDef.skill* 一致（冷却/描述同源），引擎按
 *     原有 per-hero 行为执行；
 *   - 分支 B（进阶）：全新主动技能，独立冷却与效果参数（`params`），
 *     引擎 `castAdvancedSkill(skill)` 按 `mechanic` 分发执行（数据驱动，
 *     引擎不新增 per-hero 分支常量）。
 *
 * 圣所「英雄台」（Guardian Roster）切换写入 `meta.heroSkillChoice`
 * （meta v4 可选字段，absent = 全部默认 A 分支，向后兼容）；局内在
 * `triggerSkill()` 按所选分支执行（`resolveHeroSkill`），HUD 技能名随分支。
 *
 * 本文件不 import 引擎/data（避免运行时环依赖），只依赖 types 的 HeroId。
 */

import type { LocalizedText } from '../story/types';
import type { HeroId } from '../types';

/* ------------------------------------------------------------------ */
/* Types                                                              */
/* ------------------------------------------------------------------ */

export type HeroSkillBranchId = 'a' | 'b';

/**
 * 引擎分发键。分支 A 复用既有 per-hero 技能语义（键名即 mechanic 标识），
 * 分支 B 为 V1-D 新增 mechanic，`engine.castAdvancedSkill` switch on it。
 */
export type HeroSkillMechanic =
  | 'dash_phantom' // iron_knight A（legacy 行为）
  | 'bulwark_aegis' // iron_knight B
  | 'haste_blitz' // blitz_striker A（legacy）
  | 'overdrive_rush' // blitz_striker B
  | 'valefor_nova' // aeon_summoner A（legacy）
  | 'grand_aeon' // aeon_summoner B
  | 'dragon_fang' // crimson_ronin A（legacy）
  | 'crimson_execution' // crimson_ronin B
  | 'tri_element' // void_arcanist A（legacy）
  | 'void_singularity' // void_arcanist B
  | 'albhed_mix' // al_bhed_tinker A（legacy）
  | 'machina_overload'; // al_bhed_tinker B

/** 分支 B 效果参数（数据驱动；引擎按 mechanic 读取所需字段）。 */
export interface HeroSkillParams {
  /** 冲刺/突刺位移时长（秒）。 */
  dashTime?: number;
  /** 施放无敌帧（秒）。 */
  iframes?: number;
  /** 立即回复护盾。 */
  shieldGain?: number;
  /** 立即回复能量。 */
  energyGain?: number;
  /** 弹幕清除半径（px）。 */
  clearRadius?: number;
  /** 追踪灵光数量 / 伤害 / 穿透。 */
  rays?: number;
  rayDamage?: number;
  rayPierce?: number;
  /** 极速状态：时长 / 移速倍率 / 射速倍率。 */
  hasteSeconds?: number;
  hasteSpeedMult?: number;
  hasteFireMult?: number;
  /** 震波：半径 / 基础伤害（×stats.damageMult）。 */
  shockwaveRadius?: number;
  shockwaveDamage?: number;
  /** 奥术弹：数量 / 基础伤害 / 穿透层数。 */
  orbs?: number;
  orbDamage?: number;
  orbPierce?: number;
  /** 奇点缓速力场：半径 / 秒数。 */
  slowFieldRadius?: number;
  slowFieldSeconds?: number;
  /** 调合炸弹：数量 / 基础伤害。 */
  bombs?: number;
  bombDamage?: number;
}

export interface HeroSkillBranchDef {
  /** 稳定键 `${heroId}:${branch}`（日志/测试用）。 */
  key: string;
  heroId: HeroId;
  branch: HeroSkillBranchId;
  mechanic: HeroSkillMechanic;
  name: LocalizedText;
  /** HUD 技能槽短标签。 */
  short: LocalizedText;
  desc: LocalizedText;
  /** 主动技能冷却（秒）— computePlayerStats 的 dashCooldown 数据源。 */
  cooldown: number;
  params: HeroSkillParams;
}

/* ------------------------------------------------------------------ */
/* Data — 6 heroes × branch A (legacy parity) + branch B (advanced)   */
/* ------------------------------------------------------------------ */

/** 分支 A：与 data.ts HEROES 的 skillName/skillCooldown 严格一致（legacy parity）。 */
const BRANCH_A: Record<HeroId, Omit<HeroSkillBranchDef, 'key' | 'heroId' | 'branch'>> = {
  iron_knight: {
    mechanic: 'dash_phantom',
    name: { zh: '幻影突袭', en: 'Phantom Dash' },
    short: { zh: '闪避', en: 'DASH' },
    desc: { zh: '无敌高速冲刺，留下青色幽灵残影躲避弹幕。', en: 'Invulnerable high-speed dodge burst leaving spectral cyan afterimages.' },
    cooldown: 1.45,
    params: { dashTime: 0.2, iframes: 0.26 },
  },
  blitz_striker: {
    mechanic: 'haste_blitz',
    name: { zh: '疾风突进', en: 'Haste Blitz' },
    short: { zh: '加速', en: 'HASTE' },
    desc: { zh: '时空突进并进入 3.2 秒极速状态（移速 +38%，射速 +45%）。', en: 'Chrono-dash forward and enter 3.2s Haste (+38% speed, +45% fire rate).' },
    cooldown: 4.5,
    params: { dashTime: 0.16, iframes: 0.22, hasteSeconds: 3.2, hasteSpeedMult: 1.38, hasteFireMult: 1.45 },
  },
  aeon_summoner: {
    mechanic: 'valefor_nova',
    name: { zh: '瓦尔法雷星爆', en: 'Valefor Nova' },
    short: { zh: '星爆', en: 'AEON' },
    desc: { zh: '清除周围敌方弹幕，回复 +2 护盾与 +25 能量，并释放 6 道追踪灵光。', en: 'Clears nearby enemy bullets, restores +2 Shield & +25 Energy, and fires 6 homing spirit rays.' },
    cooldown: 5.8,
    params: { iframes: 0.32, shieldGain: 2, energyGain: 25, clearRadius: 135, rays: 6, rayDamage: 14, rayPierce: 0 },
  },
  crimson_ronin: {
    mechanic: 'dragon_fang',
    name: { zh: '龙牙震击', en: 'Dragon Fang' },
    short: { zh: '龙牙', en: 'FANG' },
    desc: { zh: '释放 360° 绯红震荡波击碎近身敌人、湮灭弹幕并获得霸体。', en: 'Seismic 360° crimson shockwave crushing nearby foes, erasing bullets & granting super-armor.' },
    cooldown: 5.0,
    params: { iframes: 0.42, shockwaveRadius: 128, shockwaveDamage: 28, clearRadius: 128 },
  },
  void_arcanist: {
    mechanic: 'tri_element',
    name: { zh: '三元狂怒', en: 'Tri-Element Fury' },
    short: { zh: '三元', en: 'FURY' },
    desc: { zh: '释放 9 枚火/冰/雷追踪奥术弹，冰缓、穿透、爆裂。', en: 'Unleashes 9 homing Fire, Frost, and Lightning arcane orbs that chill, pierce, and explode.' },
    cooldown: 4.8,
    params: { orbs: 9, orbDamage: 13, orbPierce: 1, iframes: 0.22 },
  },
  al_bhed_tinker: {
    mechanic: 'albhed_mix',
    name: { zh: '阿尔贝德调合', en: 'Al Bhed Mix' },
    short: { zh: '调合', en: 'MIX' },
    desc: { zh: '灵巧后跳并投出 3 枚炼金震爆弹（火焰爆裂、冰霜减速、毒雾）。', en: 'Agile backstep hop while hurling 3 alchemical shock-bombs (Fire blast, Frost slow & Poison cloud).' },
    cooldown: 4.2,
    params: { dashTime: 0.14, iframes: 0.24, bombs: 3, bombDamage: 20 },
  },
};

/** 分支 B：进阶主动技（独立冷却/参数；V1-D 新增）。 */
const BRANCH_B: Record<HeroId, Omit<HeroSkillBranchDef, 'key' | 'heroId' | 'branch'>> = {
  iron_knight: {
    mechanic: 'bulwark_aegis',
    name: { zh: '磐壁圣盾', en: 'Aegis Bulwark' },
    short: { zh: '圣盾', en: 'AEGIS' },
    desc: { zh: '原地举盾：回复 +2 护盾与 0.4 秒无敌，清除半径 110 弹幕并震碎近身之敌（12×攻击力）。', en: 'Plant the banner: +2 Shield & 0.4s invulnerability, erase bullets within 110 and crush nearby foes (12× ATK).' },
    cooldown: 5.2,
    params: { iframes: 0.4, shieldGain: 2, clearRadius: 110, shockwaveRadius: 88, shockwaveDamage: 12 },
  },
  blitz_striker: {
    mechanic: 'overdrive_rush',
    name: { zh: '极限超频', en: 'Overdrive Rush' },
    short: { zh: '超频', en: 'OVERDRIVE' },
    desc: { zh: '更快的突进进入 2.6 秒极限超频（移速 +55%，射速 +70%）——冷却更长，爆发更烈。', en: 'A sharper dash into 2.6s Overdrive (+55% speed, +70% fire rate) — longer cooldown, harder burst.' },
    cooldown: 6.0,
    params: { dashTime: 0.14, iframes: 0.2, hasteSeconds: 2.6, hasteSpeedMult: 1.55, hasteFireMult: 1.7 },
  },
  aeon_summoner: {
    mechanic: 'grand_aeon',
    name: { zh: '大祈唤·裂空', en: 'Grand Aeon Rend' },
    short: { zh: '大祈', en: 'GRAND' },
    desc: { zh: '大祈唤：清除半径 180 弹幕，回复 +3 护盾与 +40 能量，释放 10 道穿透灵光（20×攻击力）。', en: 'Grand summon: erase bullets within 180, +3 Shield & +40 Energy, and 10 piercing spirit rays (20× ATK).' },
    cooldown: 8.5,
    params: { iframes: 0.34, shieldGain: 3, energyGain: 40, clearRadius: 180, rays: 10, rayDamage: 20, rayPierce: 1 },
  },
  crimson_ronin: {
    mechanic: 'crimson_execution',
    name: { zh: '绯红处刑', en: 'Crimson Execution' },
    short: { zh: '处刑', en: 'EXECUTE' },
    desc: { zh: '向前处刑突刺（0.24 秒无敌），落点降下绯红重击（26×攻击力，半径 96）。', en: 'A forward execution thrust (0.24s invulnerable) crashing down a crimson heavy blow (26× ATK, radius 96).' },
    cooldown: 6.5,
    params: { dashTime: 0.24, iframes: 0.35, shockwaveRadius: 96, shockwaveDamage: 26 },
  },
  void_arcanist: {
    mechanic: 'void_singularity',
    name: { zh: '虚空奇点', en: 'Void Singularity' },
    short: { zh: '奇点', en: 'SINGULARITY' },
    desc: { zh: '撕开虚空：12 枚二重穿透虚空弹，原地生成 2.6 秒缓速奇点力场（半径 92）。', en: 'Tear the void: 12 doubly-piercing shadow orbs and a 2.6s chilling singularity field (radius 92).' },
    cooldown: 7.0,
    params: { orbs: 12, orbDamage: 16, orbPierce: 2, slowFieldRadius: 92, slowFieldSeconds: 2.6, iframes: 0.24, shockwaveRadius: 92, shockwaveDamage: 10 },
  },
  al_bhed_tinker: {
    mechanic: 'machina_overload',
    name: { zh: '机械过载', en: 'Machina Overload' },
    short: { zh: '过载', en: 'OVERLOAD' },
    desc: { zh: '机械臂全弹射：6 枚调合炸弹环形齐射，随后 1.8 秒射速过载（+35%）。', en: 'Full machina salvo: 6 mix-bombs in a ring, then 1.8s of overloaded fire rate (+35%).' },
    cooldown: 5.6,
    params: { bombs: 6, bombDamage: 12, hasteSeconds: 1.8, hasteSpeedMult: 1.0, hasteFireMult: 1.35 },
  },
};

function branchDef(heroId: HeroId, branch: HeroSkillBranchId): HeroSkillBranchDef {
  const src = branch === 'a' ? BRANCH_A[heroId] : BRANCH_B[heroId];
  return { key: `${heroId}:${branch}`, heroId, branch, ...structuredClone(src) };
}

/** 6 英雄 × 2 分支完整表（测试与圣所英雄台 UI 共用）。 */
export const HERO_SKILL_BRANCHES: Record<HeroId, { a: HeroSkillBranchDef; b: HeroSkillBranchDef }> =
  Object.fromEntries(
    (Object.keys(BRANCH_A) as HeroId[]).map((id) => [id, { a: branchDef(id, 'a'), b: branchDef(id, 'b') }]),
  ) as Record<HeroId, { a: HeroSkillBranchDef; b: HeroSkillBranchDef }>;

export const HERO_SKILL_BRANCH_IDS: HeroId[] = Object.keys(BRANCH_A) as HeroId[];

export const HERO_SKILL_MECHANICS: readonly HeroSkillMechanic[] = [
  'dash_phantom', 'bulwark_aegis',
  'haste_blitz', 'overdrive_rush',
  'valefor_nova', 'grand_aeon',
  'dragon_fang', 'crimson_execution',
  'tri_element', 'void_singularity',
  'albhed_mix', 'machina_overload',
];

/** 引擎据此判定：分支 B 走 castAdvancedSkill，分支 A 走 legacy per-hero。 */
export function isAdvancedMechanic(mechanic: HeroSkillMechanic): boolean {
  return !BRANCH_A_ACTIVE_MECHANICS.has(mechanic);
}

/** 分支 A 的 mechanic 集合（legacy 行为键）。 */
const BRANCH_A_ACTIVE_MECHANICS: ReadonlySet<HeroSkillMechanic> = new Set<HeroSkillMechanic>([
  'dash_phantom', 'haste_blitz', 'valefor_nova', 'dragon_fang', 'tri_element', 'albhed_mix',
]);

/* ------------------------------------------------------------------ */
/* Resolver & persistence normalization                               */
/* ------------------------------------------------------------------ */

/**
 * 解析英雄当前生效的技能分支。未知/缺省选择一律回退分支 A（向后兼容：
 * meta v4 旧档无 heroSkillChoice → 全部 A）。
 */
export function resolveHeroSkill(heroId: HeroId, choice?: HeroSkillBranchId | string | null): HeroSkillBranchDef {
  const table = HERO_SKILL_BRANCHES[heroId];
  if (!table) return HERO_SKILL_BRANCHES.iron_knight.a;
  return choice === 'b' ? table.b : table.a;
}

/**
 * 归一化存档里的 heroSkillChoice：只接受已知英雄的 'a' | 'b'，其余丢弃
 * （= 该英雄回退分支 A）。返回完整 6 英雄键表（仅含有意义的项也可，这里
 * 只写非 'a' 项以保持存档最小；'a' 为隐式默认）。
 */
export function normalizeHeroSkillChoice(raw: unknown): Partial<Record<HeroId, HeroSkillBranchId>> {
  const out: Partial<Record<HeroId, HeroSkillBranchId>> = {};
  if (!raw || typeof raw !== 'object') return out;
  const src = raw as Record<string, unknown>;
  for (const id of HERO_SKILL_BRANCH_IDS) {
    const v = src[id];
    if ((v === 'a' || v === 'b') && typeof v === 'string') {
      // 只持久化非默认项；'a' 省略即默认（存档最小化）。
      if (v === 'b') out[id] = 'b';
    }
  }
  return out;
}

/** 运行时读取：某英雄当前选择的分支 id（absent → 'a'）。 */
export function heroSkillBranchOf(
  choice: Partial<Record<HeroId, HeroSkillBranchId>> | undefined,
  heroId: HeroId,
): HeroSkillBranchId {
  return choice?.[heroId] === 'b' ? 'b' : 'a';
}
