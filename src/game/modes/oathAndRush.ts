/**
 * IRONCRYPT V1-D — 誓约 0–5 难度阶梯 + Boss Rush（V1-D 第一卷档 · V2-A 第二
 * 卷档；纯数据层，零 DOM）。
 *
 * Design contract (V1-D handoff):
 *   - 誓约 0–5（Oath 0–5）：平滑离散难度阶梯 — 敌人血量 / 弹速 / 精英率 /
 *     奖励魂晶倍率随等级单调抬升；L3+ Boss/精英对玩家伤害 +1，L5 常规
 *     敌人伤害也 +1。通关第一卷（clearedActs ⊇ 1..10）解锁，圣所「誓约碑」
 *     循环可调，写 `meta.oathLevel`（meta v3 既有字段）；誓约只在开 run 时
 *     生效（`effectiveOathLevel`），局中不热改。
 *   - Boss Rush 第一卷档（vol1）：圣所入口开启，连战第一卷 Act 01–10 全部
 *     10 位 Boss（序列从 BOSS_CATALOG 按 act 排序推导，不手抄防漂移），
 *     击败第 5 位 Boss 后给 1 次中场补给（回满 + 三选一），通关秒数记录到
 *     `meta.bossRushBestSeconds['vol1']`。
 *   - Boss Rush 第二卷档（vol2，V2-A）：通关 Act 20 解锁，连战 Act 11–20
 *     全部 10 位霜窟 Boss（剔除隐藏 Boss），同样第 5 位后中场补给，成绩写
 *     `meta.bossRushBestSeconds['vol2']`；圣所入口在已解锁档位间切换。
 *
 * 引擎接线（engine.ts）：runOathLevel / bossRush 状态均在 run 启动时落定。
 */

import type { LocalizedText } from '../story/types';
import { BOSS_CATALOG } from '../boss/bossCatalog';

/* ------------------------------------------------------------------ */
/* 誓约 0–5 难度阶梯                                                   */
/* ------------------------------------------------------------------ */

export const OATH_MAX_LEVEL = 5;

/** 单档誓约数值（平滑离散阶梯；level 0 = 关闭）。 */
export interface OathLevelDef {
  level: number;
  name: LocalizedText;
  /** 敌人（含 Boss）生命倍率。 */
  enemyHpMult: number;
  /** 敌方弹幕速度倍率。 */
  projSpeedMult: number;
  /** 非精英房末波追加精英的概率（精英率增量）。 */
  eliteChanceAdd: number;
  /** 掉落魂晶倍率（奖励）。 */
  gemRewardMult: number;
  /** Boss/精英对玩家伤害 +N（L3+ = 1）。 */
  bossEliteDamageBonus: number;
  /** 常规敌人对玩家伤害 +N（L5 = 1）。 */
  normalDamageBonus: number;
}

export const OATH_LEVELS: readonly OathLevelDef[] = [
  {
    level: 0,
    name: { zh: '誓约·无', en: 'Oathless' },
    enemyHpMult: 1.0, projSpeedMult: 1.0, eliteChanceAdd: 0, gemRewardMult: 1.0,
    bossEliteDamageBonus: 0, normalDamageBonus: 0,
  },
  {
    level: 1,
    name: { zh: '誓约 I·灰烬', en: 'Oath I — Ash' },
    enemyHpMult: 1.12, projSpeedMult: 1.06, eliteChanceAdd: 0.04, gemRewardMult: 1.15,
    bossEliteDamageBonus: 0, normalDamageBonus: 0,
  },
  {
    level: 2,
    name: { zh: '誓约 II·寒霜', en: 'Oath II — Frost' },
    enemyHpMult: 1.25, projSpeedMult: 1.12, eliteChanceAdd: 0.08, gemRewardMult: 1.3,
    bossEliteDamageBonus: 0, normalDamageBonus: 0,
  },
  {
    level: 3,
    name: { zh: '誓约 III·血誓', en: 'Oath III — Blood-Oath' },
    enemyHpMult: 1.4, projSpeedMult: 1.2, eliteChanceAdd: 0.12, gemRewardMult: 1.5,
    bossEliteDamageBonus: 1, normalDamageBonus: 0,
  },
  {
    level: 4,
    name: { zh: '誓约 IV·铁幕', en: 'Oath IV — Iron Curtain' },
    enemyHpMult: 1.6, projSpeedMult: 1.28, eliteChanceAdd: 0.17, gemRewardMult: 1.75,
    bossEliteDamageBonus: 1, normalDamageBonus: 0,
  },
  {
    level: 5,
    name: { zh: '誓约 V·灰狼', en: 'Oath V — Grey Wolf' },
    enemyHpMult: 1.85, projSpeedMult: 1.38, eliteChanceAdd: 0.22, gemRewardMult: 2.0,
    bossEliteDamageBonus: 1, normalDamageBonus: 1,
  },
];

const OATH_BY_LEVEL: Record<number, OathLevelDef> = Object.fromEntries(
  OATH_LEVELS.map((l) => [l.level, l]),
);

/** 取誓约档（越界钳制 0..5）。 */
export function oathLevelDef(level: number): OathLevelDef {
  const n = Number.isFinite(level) ? Math.round(level) : 0;
  return OATH_BY_LEVEL[Math.min(OATH_MAX_LEVEL, Math.max(0, n))] ?? OATH_LEVELS[0];
}

export function normalizeOathLevel(raw: unknown): number {
  const n = Number(raw);
  return Number.isFinite(n) ? Math.min(OATH_MAX_LEVEL, Math.max(0, Math.round(n))) : 0;
}

/** 誓约解锁门禁用的最小 meta 视图（引擎/测试都可喂）。 */
export interface OathGateMeta {
  clearedActs?: number[];
  oathLevel?: number;
}

/** 通关第一卷（Act 01–10 全通）后解锁誓约调节。 */
export function isOathUnlocked(meta: OathGateMeta): boolean {
  const cleared = Array.isArray(meta.clearedActs) ? meta.clearedActs : [];
  for (let act = 1; act <= 10; act++) {
    if (!cleared.includes(act)) return false;
  }
  return true;
}

/** 本局生效的誓约等级：未解锁一律 0；解锁则取钳制后的 meta.oathLevel。 */
export function effectiveOathLevel(meta: OathGateMeta): number {
  if (!isOathUnlocked(meta)) return 0;
  return normalizeOathLevel(meta.oathLevel);
}

/**
 * 敌人接触/弹幕对玩家的誓约伤害加成：
 *   - Boss / 精英（entityClass 'boss' | 'elite'）：L3+ 为 +1；
 *   - 常规敌人：L5 为 +1。
 * srcClass 缺省按常规敌人处理（毒池等无主伤害也随 L5 +1）。
 */
export function oathDamageBonus(level: number, srcClass?: string): number {
  const def = oathLevelDef(level);
  return srcClass === 'boss' || srcClass === 'elite' ? def.bossEliteDamageBonus : def.normalDamageBonus;
}

/* ------------------------------------------------------------------ */
/* Boss Rush（V1-D 第一卷档 · V2-A 第二卷档）                              */
/* ------------------------------------------------------------------ */

export const BOSS_RUSH_VOL1_ID = 'vol1';
export const BOSS_RUSH_VOL2_ID = 'vol2';
export const BOSS_RUSH_VOL3_ID = 'vol3';

export type BossRushTierId = typeof BOSS_RUSH_VOL1_ID | typeof BOSS_RUSH_VOL2_ID | typeof BOSS_RUSH_VOL3_ID;

/** Boss Rush 档位定义。 */
export interface BossRushDef {
  id: BossRushTierId;
  name: LocalizedText;
  /** 连战序列：catalog 键，act 升序（从目录推导，不手抄防漂移）。 */
  bossKeys: string[];
  /** 中场补给：击败第 N 位 Boss 后给 1 次补给/三选一。 */
  supplyAfterBossCount: number;
}

/** 三个隐藏 Boss 键 — 隐藏层可选 Boss 不进连战序列。 */
const HIDDEN_BOSS_KEYS: ReadonlySet<string> = new Set([
  'boss_pale_mirror',
  'boss_oathbroken',
  'boss_abyss_echo',
]);

/**
 * 卷一 10 Boss 序列：从 BOSS_CATALOG 取 volume 'catacombs' 按 act 升序
 * 推导（Act 09 = boss_warden 达里安；数据层单源，目录扩充不漂移）。
 */
function deriveVol1BossKeys(): string[] {
  return Object.values(BOSS_CATALOG)
    .filter((e) => e.volume === 'catacombs' && e.act >= 1 && e.act <= 10)
    .sort((a, b) => a.act - b.act)
    .map((e) => e.key);
}

/**
 * 卷二 10 Boss 序列（V2-A）：volume 'frost' 按 act 升序推导，剔除隐藏 Boss
 * （boss_pale_mirror 是 Act 14 的可选隐藏门 Boss，不进连战）。
 */
function deriveVol2BossKeys(): string[] {
  return Object.values(BOSS_CATALOG)
    .filter(
      (e) =>
        e.volume === 'frost' && e.act >= 11 && e.act <= 20 && !HIDDEN_BOSS_KEYS.has(e.key),
    )
    .sort((a, b) => a.act - b.act)
    .map((e) => e.key);
}

export const BOSS_RUSH_VOL1: BossRushDef = {
  id: BOSS_RUSH_VOL1_ID,
  name: { zh: 'Boss Rush · 第一卷', en: 'Boss Rush — Volume I' },
  bossKeys: deriveVol1BossKeys(),
  supplyAfterBossCount: 5,
};

/** 卷二档 Boss Rush（V2-A）：通关 Act 20 解锁，连战 Act 11–20 全部 10 位霜窟 Boss。 */
/**
 * 卷三 9 Boss 序列（V3-A）：volume 'citadel' 按 act 升序推导，剔除隐藏 Boss
 * （boss_oathbroken / boss_abyss_echo 是 Act 24/27 的可选隐藏门 Boss）；
 * Act 30 无幕 Boss（终章试炼 = 本档 Rush 的统一入口），目录天然不含它。
 */
function deriveVol3BossKeys(): string[] {
  return Object.values(BOSS_CATALOG)
    .filter(
      (e) =>
        e.volume === 'citadel' && e.act >= 21 && e.act <= 30 && !HIDDEN_BOSS_KEYS.has(e.key),
    )
    .sort((a, b) => a.act - b.act)
    .map((e) => e.key);
}

/** 卷二档 Boss Rush（V2-A）：通关 Act 20 解锁，连战 Act 11–20 全部 10 位霜窟 Boss。 */
export const BOSS_RUSH_VOL2: BossRushDef = {
  id: BOSS_RUSH_VOL2_ID,
  name: { zh: 'Boss Rush · 第二卷', en: 'Boss Rush — Volume II' },
  bossKeys: deriveVol2BossKeys(),
  supplyAfterBossCount: 5,
};

/**
 * 卷三终极档 Boss Rush（V3-A）：通关 Act 29（击败绯红霸主）解锁，连战
 * Act 21–29 全部 9 位黑曜堡 Boss；Act 30 终章试炼与圣所入口共用本档。
 */
export const BOSS_RUSH_VOL3: BossRushDef = {
  id: BOSS_RUSH_VOL3_ID,
  name: { zh: 'Boss Rush · 第三卷 · 终章试炼', en: 'Boss Rush — Volume III · Final Trial' },
  bossKeys: deriveVol3BossKeys(),
  supplyAfterBossCount: 5,
};

/** 全部档位（圣所入口在已解锁档位间切换）。 */
export const BOSS_RUSH_TIERS: readonly BossRushDef[] = [BOSS_RUSH_VOL1, BOSS_RUSH_VOL2, BOSS_RUSH_VOL3];

/** 档位 id → 定义（未知 id 回落第一卷档）。 */
export function bossRushDef(tier: BossRushTierId | string | undefined): BossRushDef {
  return tier === BOSS_RUSH_VOL2_ID ? BOSS_RUSH_VOL2 : tier === BOSS_RUSH_VOL3_ID ? BOSS_RUSH_VOL3 : BOSS_RUSH_VOL1;
}

/** 中场补给落点（0 基：index === supplyAfterBossCount 时给补给，即击败第 5 位后、第 6 位前）。 */
export function bossRushSupplyIndex(def: BossRushDef = BOSS_RUSH_VOL1): number {
  return Math.min(def.bossKeys.length - 1, Math.max(0, def.supplyAfterBossCount));
}

/* ---- V1-E: 每杀喘息回复（轻量补给）---- */

/** 每击杀 1 位 Boss 后的喘息回复：护盾 +1（钳到上限）。 */
export const BOSS_RUSH_BREATH_SHIELD = 1;
/** 每击杀 1 位 Boss 后的喘息回复：能量 +20%（钳到上限）。 */
export const BOSS_RUSH_BREATH_ENERGY_PCT = 0.2;

/** 击败 Boss 后进入下一位前的间歇类型。 */
export type BossRushInterlude = 'supply' | 'breath' | 'none';

/**
 * 击败第 `bossesKilled` 位 Boss 后的间歇类型（V1-E 节奏曲线：张弛有度）：
 *   - 连战全部打完 → 'none'（终盘结算）；
 *   - 中场补给点（默认第 5 位后，一次性）→ 'supply'（回满 + 三选一）；
 *   - 其余每一杀 → 'breath'（护盾 +1 · 能量 +20%，飘字反馈）。
 */
export function bossRushInterlude(
  bossesKilled: number,
  def: BossRushDef = BOSS_RUSH_VOL1,
  supplyDone = false,
): BossRushInterlude {
  if (bossesKilled >= def.bossKeys.length) return 'none';
  if (bossesKilled === bossRushSupplyIndex(def) && !supplyDone) return 'supply';
  return 'breath';
}

/** 喘息回复落点（钳到上限；引擎加血加能前后的差异校验用）。 */
export function bossRushBreathApply(
  shield: number,
  energy: number,
  maxShield: number,
  maxEnergy: number,
): { shield: number; energy: number } {
  return {
    shield: Math.min(maxShield, shield + BOSS_RUSH_BREATH_SHIELD),
    energy: Math.min(maxEnergy, energy + maxEnergy * BOSS_RUSH_BREATH_ENERGY_PCT),
  };
}

/** Boss Rush 解锁门禁用的最小 meta 视图。 */
export interface BossRushGateMeta {
  clearedActs?: number[];
}

/** 通关 Act 10（卷一收官）后开放第一卷 Boss Rush 入口。 */
export function isBossRushVol1Unlocked(meta: BossRushGateMeta): boolean {
  const cleared = Array.isArray(meta.clearedActs) ? meta.clearedActs : [];
  return cleared.includes(10);
}

/** 通关 Act 20（卷二收官）后开放第二卷 Boss Rush 入口（V2-A）。 */
export function isBossRushVol2Unlocked(meta: BossRushGateMeta): boolean {
  const cleared = Array.isArray(meta.clearedActs) ? meta.clearedActs : [];
  return cleared.includes(20);
}

/**
 * 通关 Act 29（击败绯红霸主 = 全线通关）后开放第三卷终极档（V3-A）。
 * Act 30 终章试炼与圣所第三卷门共用同一解锁门禁。
 */
export function isBossRushVol3Unlocked(meta: BossRushGateMeta): boolean {
  const cleared = Array.isArray(meta.clearedActs) ? meta.clearedActs : [];
  return cleared.includes(29);
}

/** 档位解锁门禁（未知档位按第一卷处理）。 */
export function isBossRushTierUnlocked(tier: BossRushTierId | string, meta: BossRushGateMeta): boolean {
  if (tier === BOSS_RUSH_VOL2_ID) return isBossRushVol2Unlocked(meta);
  if (tier === BOSS_RUSH_VOL3_ID) return isBossRushVol3Unlocked(meta);
  return isBossRushVol1Unlocked(meta);
}

/** 结算最佳纪录：更好（更小）成绩才落盘。 */
export function settleBossRushRecord(prev: number | undefined, seconds: number): number {
  const secs = Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds) : 1;
  return prev === undefined || !Number.isFinite(prev) || prev <= 0 ? secs : Math.min(Math.round(prev), secs);
}

/** 归一化 meta.bossRushBestSeconds（正数才保留）。 */
export function normalizeBossRushRecords(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof k !== 'string' || k.length === 0) continue;
    const n = Number(v);
    if (Number.isFinite(n) && n > 0) out[k] = Math.round(n);
  }
  return out;
}

/** 结算副档（引擎 finishRun 用）：跑完给固定魂晶奖金，另按最优纪录加成。 */
export function bossRushClearBonusGems(seconds: number, best: number | undefined): number {
  const isRecord = best !== undefined && Math.round(seconds) <= Math.round(best);
  return isRecord ? 200 : 120;
}

/** 竞技场楼层标签（finishRun 的 RunSummary.floorLabel 数据源）。 */
export function bossRushStageLabel(tier: BossRushTierId | string = BOSS_RUSH_VOL1_ID): string {
  return tier === BOSS_RUSH_VOL2_ID
    ? 'BOSS RUSH · VOL.2'
    : tier === BOSS_RUSH_VOL3_ID
      ? 'BOSS RUSH · VOL.3'
      : 'BOSS RUSH · VOL.1';
}
