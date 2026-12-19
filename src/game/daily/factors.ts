/**
 * IRONCRYPT — 每日挑战因子池 (M3-C). Pure data + deterministic selection.
 *
 * Design contract: docs/M3_CONTENT_DESIGN.md §7 (每日挑战) +
 * docs/M3_ARCHITECTURE_PLAN.md §1 (daily/dailySeed.ts + dailyScore.ts):
 *   - **恰 16 条**因子 = 8 正 (buff) / 8 负 (debuff)，ID 与 docs §7 表逐一对应。
 *   - 每天 UTC 00:00 刷新；种子 = `hash("ironcrypt-daily-" + YYYY-MM-DD)`；
 *     种子确定 → 全服当天因子一致（`pickDailyFactors` 是纯函数，不读时钟、
 *     不用 Math.random，对任意 'YYYY-MM-DD' 稳定返回同一组）。
 *   - 每日组合 = **2 正 + 1 负**（docs §7），保证「至少 1 正 1 负」；
 *     组内不得出现互相矛盾的因子（`conflictsWith` 双向声明）。
 *   - 因子倍率：正 ×1.15 / 负 ×1.30（docs §7 评分段），`scoreMult` 直接
 *     写在每条因子上，计分公式由 `dailyScore.ts` 侧读取（不在本文件）。
 *
 * `polarity` 的第三种取值 `'twist'` 为**预留**档位：季节性/特殊规则因子
 * （既非纯增益也非纯减益）。标准每日池不含 twist 因子（`DAILY_TWIST_FACTORS`
 * 目前为空），抽取逻辑已支持它顶替一个正位而不破坏「至少 1 正 1 负」。
 *
 * Leaderboard：只定义接口与本地占位实现，**零 DOM / 零直接存储耦合** ——
 * 持久化通过注入的 `LeaderboardStore` 完成，默认实现是纯内存的；M5 接
 * Steam 排行榜时只需另写一个 `LeaderboardProvider` 实现。
 *
 * 评分公式、每日入口 UI、Steam 榜接入均不在本文件（见 M3_ARCHITECTURE_PLAN §1）。
 */

import type { BuildModifier, RelicRarity } from '../build/types';
import type { LocalizedText } from '../story/types';

/* ------------------------------------------------------------------ */
/* Types                                                              */
/* ------------------------------------------------------------------ */

/** 'buff' = 正, 'debuff' = 负, 'twist' = 特殊规则（预留档位）. */
export type DailyFactorPolarity = 'buff' | 'debuff' | 'twist';

export interface DailyFactorDef {
  id: string;
  polarity: DailyFactorPolarity;
  name: LocalizedText;
  desc: LocalizedText;
  /** Icon file stem under `assets/icons/daily/` (icons ship with M3 art, P2 batch). */
  iconKey: string;
  /** Doc-level rule key, e.g. 'stat_mul:fireRate:0.20' (docs §7 table). */
  effectKey: string;
  /** Player-side stat modifiers → BuildManager (clamped by BUILD_CAPS). */
  modifiers?: BuildModifier[];
  /** Engine rule params (enemy count / speed / pools / spread …). */
  params?: Record<string, number>;
  /** Relic granted at run start (gift-of-talent style factors). */
  startRelic?: { rarity: RelicRarity; count: number };
  /** Daily score multiplier for this factor (buff ×1.15 / debuff ×1.30). */
  scoreMult: number;
  /** Ids that must never appear in the same daily set (symmetric). */
  conflictsWith?: string[];
}

/* ------------------------------------------------------------------ */
/* Data — 16 factors (docs §7 table, 8 buff + 8 debuff)               */
/* ------------------------------------------------------------------ */

export const DAILY_FACTORS: DailyFactorDef[] = [
  /* ------------------------------- 正 (8) ------------------------------ */
  {
    id: 'fac_overdrive',
    polarity: 'buff',
    name: { zh: '火力全开', en: 'Overdrive' },
    desc: { zh: '射速 +20%。', en: '+20% fire rate.' },
    iconKey: 'fac_overdrive',
    effectKey: 'stat_mul:fireRate:0.20',
    modifiers: [{ stat: 'fireRate', op: 'mul', value: 0.2 }],
    scoreMult: 1.15,
  },
  {
    id: 'fac_energy_surge',
    polarity: 'buff',
    name: { zh: '灵气充沛', en: 'Energy Surge' },
    desc: {
      zh: '最大能量 +30，能量碎片回复 +20%。',
      en: '+30 max energy, +20% energy shard pickup.',
    },
    iconKey: 'fac_energy_surge',
    effectKey: 'stat_add:maxEnergy:30',
    modifiers: [{ stat: 'maxEnergy', op: 'add', value: 30 }],
    params: { energyPickup: 0.2 },
    scoreMult: 1.15,
  },
  {
    id: 'fac_aegis_bless',
    polarity: 'buff',
    name: { zh: '护盾祝福', en: 'Aegis Blessing' },
    desc: {
      zh: '最大护盾 +1，护盾回复 +20%。',
      en: '+1 max shield, +20% shield regen.',
    },
    iconKey: 'fac_aegis_bless',
    effectKey: 'stat_add:maxShield:1',
    modifiers: [
      { stat: 'maxShield', op: 'add', value: 1 },
      { stat: 'shieldRegen', op: 'mul', value: 0.2 },
    ],
    scoreMult: 1.15,
    conflictsWith: ['fac_brittle_shield', 'fac_frail_body'],
  },
  {
    id: 'fac_crit_fever',
    polarity: 'buff',
    name: { zh: '暴击狂热', en: 'Crit Fever' },
    desc: { zh: '暴击率 +15%。', en: '+15% crit chance.' },
    iconKey: 'fac_crit_fever',
    effectKey: 'stat_add:critChance:15',
    modifiers: [{ stat: 'critChance', op: 'add', value: 15 }],
    scoreMult: 1.15,
  },
  {
    id: 'fac_gold_rush',
    polarity: 'buff',
    name: { zh: '淘金热', en: 'Gold Rush' },
    desc: {
      zh: '金币与灵魂宝石 +25%。',
      en: '+25% gold and soul gems.',
    },
    iconKey: 'fac_gold_rush',
    effectKey: 'stat_mul:goldMult:0.25',
    modifiers: [
      { stat: 'goldMult', op: 'mul', value: 0.25 },
      { stat: 'soulGemMult', op: 'mul', value: 0.25 },
    ],
    scoreMult: 1.15,
    conflictsWith: ['fac_barren_crypt'],
  },
  {
    id: 'fac_wind_step',
    polarity: 'buff',
    name: { zh: '疾风步', en: 'Wind Step' },
    desc: {
      zh: '移速 +15%，冲刺冷却 -15%。',
      en: '+15% move speed, -15% dash cooldown.',
    },
    iconKey: 'fac_wind_step',
    effectKey: 'stat_mul:moveSpeed:0.15',
    modifiers: [
      { stat: 'moveSpeed', op: 'mul', value: 0.15 },
      { stat: 'dashCooldown', op: 'mul', value: -0.15 },
    ],
    scoreMult: 1.15,
  },
  {
    id: 'fac_gift_talent',
    polarity: 'buff',
    name: { zh: '天赋馈赠', en: 'Gift of Talent' },
    desc: {
      zh: '开局随机获得 1 件稀有遗物。',
      en: 'Start the run with 1 random rare relic.',
    },
    iconKey: 'fac_gift_talent',
    effectKey: 'start_relic:rare',
    startRelic: { rarity: 'rare', count: 1 },
    scoreMult: 1.15,
  },
  {
    id: 'fac_barrage_master',
    polarity: 'buff',
    name: { zh: '弹幕大师', en: 'Barrage Master' },
    desc: {
      zh: '弹丸数 +1（散布 +10%）。',
      en: '+1 projectile (spread +10%).',
    },
    iconKey: 'fac_barrage_master',
    effectKey: 'stat_add:projectiles:1',
    modifiers: [{ stat: 'projectiles', op: 'add', value: 1 }],
    params: { spread: 0.1 },
    scoreMult: 1.15,
  },

  /* ------------------------------- 负 (8) ------------------------------ */
  {
    id: 'fac_crowded',
    polarity: 'debuff',
    name: { zh: '密集恐惧', en: 'Crowded' },
    desc: {
      zh: '敌人数量 +30%，生命 +15%。',
      en: '+30% enemy count, +15% enemy HP.',
    },
    iconKey: 'fac_crowded',
    effectKey: 'mod:enemyCount:0.30',
    params: { enemyCount: 0.3, enemyHp: 0.15 },
    scoreMult: 1.3,
    conflictsWith: ['fac_ambush_elites'],
  },
  {
    id: 'fac_berserk_blood',
    polarity: 'debuff',
    name: { zh: '狂暴血潮', en: 'Berserk Blood' },
    desc: {
      zh: '敌人移速与攻速 +15%。',
      en: 'Enemies move and attack 15% faster.',
    },
    iconKey: 'fac_berserk_blood',
    effectKey: 'mod:enemySpeed:0.15',
    params: { enemySpeed: 0.15, enemyAttackSpeed: 0.15 },
    scoreMult: 1.3,
  },
  {
    id: 'fac_barren_crypt',
    polarity: 'debuff',
    name: { zh: '贫瘠之墓', en: 'Barren Crypt' },
    desc: {
      zh: '金币与灵魂宝石 -30%。',
      en: '-30% gold and soul gems.',
    },
    iconKey: 'fac_barren_crypt',
    effectKey: 'mod:goldMult:-0.30',
    modifiers: [
      { stat: 'goldMult', op: 'mul', value: -0.3 },
      { stat: 'soulGemMult', op: 'mul', value: -0.3 },
    ],
    scoreMult: 1.3,
    conflictsWith: ['fac_gold_rush'],
  },
  {
    id: 'fac_frail_body',
    polarity: 'debuff',
    name: { zh: '脆弱之躯', en: 'Frail Body' },
    desc: {
      zh: '玩家最大生命 -1，最大护盾 -1。',
      en: '-1 max HP, -1 max shield.',
    },
    iconKey: 'fac_frail_body',
    effectKey: 'mod:maxHp:-1',
    modifiers: [
      { stat: 'maxHp', op: 'add', value: -1 },
      { stat: 'maxShield', op: 'add', value: -1 },
    ],
    scoreMult: 1.3,
    conflictsWith: ['fac_aegis_bless'],
  },
  {
    id: 'fac_ambush_elites',
    polarity: 'debuff',
    name: { zh: '暗影伏击', en: 'Ambush' },
    desc: {
      zh: '每段额外出现 1 只精英。',
      en: '1 extra elite appears each act segment.',
    },
    iconKey: 'fac_ambush_elites',
    effectKey: 'mod:extraElites:1',
    params: { extraElites: 1 },
    scoreMult: 1.3,
    conflictsWith: ['fac_crowded'],
  },
  {
    id: 'fac_miasma',
    polarity: 'debuff',
    name: { zh: '毒雾弥漫', en: 'Miasma' },
    desc: {
      zh: '战斗房额外毒雾池，毒伤 +30%。',
      en: 'Extra poison pools in combat rooms, +30% poison damage.',
    },
    iconKey: 'fac_miasma',
    effectKey: 'mod:poisonPools:1',
    params: { poisonPools: 1, poisonDamage: 0.3 },
    scoreMult: 1.3,
  },
  {
    id: 'fac_slow_curse',
    polarity: 'debuff',
    name: { zh: '迟滞诅咒', en: 'Sluggish Curse' },
    desc: { zh: '技能冷却 +25%。', en: '+25% skill cooldown.' },
    iconKey: 'fac_slow_curse',
    effectKey: 'mod:skillCooldown:0.25',
    modifiers: [{ stat: 'skillCooldown', op: 'add', value: 0.25 }],
    scoreMult: 1.3,
  },
  {
    id: 'fac_brittle_shield',
    polarity: 'debuff',
    name: { zh: '易碎护盾', en: 'Brittle Shield' },
    desc: {
      zh: '护盾开始回复延迟 +40%（约 +1.4 秒）。',
      en: 'Shield regen delay +40% (about +1.4s).',
    },
    iconKey: 'fac_brittle_shield',
    effectKey: 'mod:shieldDelay:0.40',
    // NOTE: `shieldDelay` op 'mul' is clamped to ≤ 1 by computeRunStats
    // (it exists for *faster* regen), so the slower delay is a flat
    // seconds bonus instead — same effect, engine-ready.
    modifiers: [{ stat: 'shieldDelay', op: 'add', value: 1.4 }],
    scoreMult: 1.3,
    conflictsWith: ['fac_aegis_bless'],
  },
];

export const DAILY_FACTOR_BY_ID: Record<string, DailyFactorDef> = DAILY_FACTORS.reduce(
  (acc, f) => {
    acc[f.id] = f;
    return acc;
  },
  {} as Record<string, DailyFactorDef>,
);

export const DAILY_BUFF_FACTORS: DailyFactorDef[] = DAILY_FACTORS.filter((f) => f.polarity === 'buff');
export const DAILY_DEBUFF_FACTORS: DailyFactorDef[] = DAILY_FACTORS.filter((f) => f.polarity === 'debuff');
/** Reserved pool for seasonal / special-rule factors (currently empty). */
export const DAILY_TWIST_FACTORS: DailyFactorDef[] = DAILY_FACTORS.filter((f) => f.polarity === 'twist');

/* ------------------------------------------------------------------ */
/* Deterministic date seed                                            */
/* ------------------------------------------------------------------ */

/** FNV-1a 32-bit string hash — stable across engines, no Date/Math.random. */
export function hashString(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32 PRNG — tiny, fast, fully deterministic from a 32-bit seed. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The daily seed string (docs §7): `ironcrypt-daily-<YYYY-MM-DD>`. */
export const DAILY_SEED_PREFIX = 'ironcrypt-daily-';

/** True for a well-formed, real calendar date key. */
export function isValidDateKey(dateKey: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return false;
  const [y, m, d] = dateKey.split('-').map((n) => Number(n));
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/**
 * Deterministic seed for a date key (docs §7: hash("ironcrypt-daily-" + date)).
 * Exposed separately so `dailySeed.ts` / `dailyScore.ts` can share it.
 */
export function dailyDateSeed(dateKey: string): number {
  return hashString(`${DAILY_SEED_PREFIX}${dateKey}`);
}

/* ------------------------------------------------------------------ */
/* Conflict handling & selection                                      */
/* ------------------------------------------------------------------ */

/** Do these two factors contradict each other? (symmetric) */
export function factorsConflict(a: DailyFactorDef, b: DailyFactorDef): boolean {
  if (a.id === b.id) return true;
  if (a.conflictsWith?.includes(b.id)) return true;
  if (b.conflictsWith?.includes(a.id)) return true;
  return false;
}

/** Does this factor conflict with any of the already picked ones? */
export function conflictsWithPicked(factor: DailyFactorDef, picked: DailyFactorDef[]): boolean {
  return picked.some((p) => factorsConflict(factor, p));
}

/** Fisher-Yates with an injected rng (does not mutate the input). */
function shuffle<T>(items: T[], rng: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

/** Daily composition: 2 positive slots + 1 negative slot (docs §7). */
export const DAILY_BUFF_SLOTS = 2;
export const DAILY_DEBUFF_SLOTS = 1;

/**
 * Pick the day's 3 factors — pure function of the date key.
 *
 * Guarantees for any valid 'YYYY-MM-DD':
 *   - exactly 3 factors,
 *   - at least 1 buff and 1 debuff (default 2 buff + 1 debuff),
 *   - no two picked factors conflict,
 *   - identical output for identical input (no clock, no Math.random).
 */
export function pickDailyFactors(dateKey: string): DailyFactorDef[] {
  const rng = mulberry32(dailyDateSeed(dateKey));

  const buffBag = shuffle(DAILY_BUFF_FACTORS, rng);
  const twistBag = shuffle(DAILY_TWIST_FACTORS, rng);
  const debuffBag = shuffle(DAILY_DEBUFF_FACTORS, rng);

  const picked: DailyFactorDef[] = [];

  // Positive slots: true buffs first, then a twist may take one slot.
  for (const f of buffBag) {
    if (picked.length >= DAILY_BUFF_SLOTS) break;
    if (conflictsWithPicked(f, picked)) continue;
    picked.push(f);
  }
  if (picked.length < DAILY_BUFF_SLOTS) {
    for (const f of twistBag) {
      if (picked.length >= DAILY_BUFF_SLOTS) break;
      if (conflictsWithPicked(f, picked)) continue;
      picked.push(f);
    }
  }

  // Negative slot: must not contradict the positive picks.
  for (const f of debuffBag) {
    if (conflictsWithPicked(f, picked)) continue;
    picked.push(f);
    break;
  }

  // Safety net: the pool is large enough that this never triggers, but a
  // future pool shrink must never return fewer than 1 buff + 1 debuff.
  if (!picked.some((f) => f.polarity === 'buff')) {
    const fallback = DAILY_BUFF_FACTORS.find((f) => !conflictsWithPicked(f, picked));
    if (fallback) picked.unshift(fallback);
  }
  if (!picked.some((f) => f.polarity === 'debuff')) {
    const fallback = DAILY_DEBUFF_FACTORS.find((f) => !conflictsWithPicked(f, picked));
    if (fallback) picked.push(fallback);
  }

  return picked;
}

/** Richer daily descriptor (seed + factors + score multiplier). */
export interface DailyFactorSet {
  dateKey: string;
  seed: number;
  factors: DailyFactorDef[];
  buffFactors: DailyFactorDef[];
  debuffFactors: DailyFactorDef[];
  /** Product of the per-factor score multipliers (docs §7). */
  scoreMult: number;
}

/** Same selection as `pickDailyFactors`, bundled with the seed & multipliers. */
export function pickDailyFactorSet(dateKey: string): DailyFactorSet {
  const factors = pickDailyFactors(dateKey);
  return {
    dateKey,
    seed: dailyDateSeed(dateKey),
    factors,
    buffFactors: factors.filter((f) => f.polarity === 'buff'),
    debuffFactors: factors.filter((f) => f.polarity === 'debuff'),
    scoreMult: factors.reduce((a, f) => a * f.scoreMult, 1),
  };
}

/** Total score multiplier of a factor set (buff ×1.15 / debuff ×1.30). */
export function dailyFactorScoreMult(factors: DailyFactorDef[]): number {
  return factors.reduce((a, f) => a * f.scoreMult, 1);
}

/* ------------------------------------------------------------------ */
/* LeaderboardProvider (M3 local board, M5 Steam swap)                */
/* ------------------------------------------------------------------ */

export interface DailyLeaderboardEntry {
  /** 'YYYY-MM-DD' of the run. */
  dateKey: string;
  /** Final score (already multiplied by the factor multipliers). */
  score: number;
  kills: number;
  floorsCleared: number;
  bossKills: number;
  soulGems: number;
  heroId?: string;
  /** Ids of the daily factors used by this run (for replay / display). */
  factorIds: string[];
  /** ISO timestamp of the run. */
  achievedAt: string;
}

/**
 * Storage seam for the local board — deliberately tiny and DOM-free so the
 * web build can pass a localStorage adapter, tests pass memory, and M5 can
 * pass a Steam Cloud adapter without touching call sites.
 */
export interface LeaderboardStore {
  read(dateKey: string): string | null;
  write(dateKey: string, payload: string): void;
  listDates(): string[];
}

/** Pure in-memory store (default for the local provider & tests). */
export function createMemoryLeaderboardStore(): LeaderboardStore {
  const map = new Map<string, string>();
  return {
    read: (k) => map.get(k) ?? null,
    write: (k, v) => void map.set(k, v),
    listDates: () => [...map.keys()].sort(),
  };
}

/**
 * Board contract. Implementations: `LocalLeaderboardProvider` (M3) and,
 * later, a Steam implementation (M5) that replaces it behind this interface.
 */
export interface LeaderboardProvider {
  /** Stable provider id ('local' | 'steam' | …). */
  readonly id: string;
  /** Top entries of one day, best score first. */
  listDaily(dateKey: string): Promise<DailyLeaderboardEntry[]>;
  /** Best entry of one day, or null. */
  getBest(dateKey: string): Promise<DailyLeaderboardEntry | null>;
  /** Submit a run; returns the stored entry (rank-aware where supported). */
  submit(entry: DailyLeaderboardEntry): Promise<DailyLeaderboardEntry>;
  /** Dates that have entries, newest first. */
  listDates(limit?: number): Promise<string[]>;
}

/** Local board retention (docs §7: 最近 30 天 + 今日最佳, 前 100 名). */
export const LOCAL_LEADERBOARD_DAYS = 30;
export const LOCAL_LEADERBOARD_TOP_N = 100;

/**
 * Local leaderboard provider — the M3 implementation of `LeaderboardProvider`.
 *
 * Zero DOM / zero direct storage coupling: persistence goes through the
 * injected `LeaderboardStore` (memory by default). M5 swaps in a Steam
 * provider behind the same interface.
 */
export class LocalLeaderboardProvider implements LeaderboardProvider {
  readonly id = 'local';

  private store: LeaderboardStore;

  constructor(store: LeaderboardStore = createMemoryLeaderboardStore()) {
    this.store = store;
  }

  private readDay(dateKey: string): DailyLeaderboardEntry[] {
    const raw = this.store.read(dateKey);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as DailyLeaderboardEntry[]) : [];
    } catch {
      return [];
    }
  }

  private writeDay(dateKey: string, entries: DailyLeaderboardEntry[]): void {
    this.store.write(dateKey, JSON.stringify(entries.slice(0, LOCAL_LEADERBOARD_TOP_N)));
  }

  async listDaily(dateKey: string): Promise<DailyLeaderboardEntry[]> {
    return this.readDay(dateKey)
      .slice()
      .sort((a, b) => b.score - a.score || a.achievedAt.localeCompare(b.achievedAt));
  }

  async getBest(dateKey: string): Promise<DailyLeaderboardEntry | null> {
    const entries = await this.listDaily(dateKey);
    return entries.length > 0 ? entries[0] : null;
  }

  async submit(entry: DailyLeaderboardEntry): Promise<DailyLeaderboardEntry> {
    const entries = this.readDay(entry.dateKey);
    entries.push(entry);
    entries.sort((a, b) => b.score - a.score || a.achievedAt.localeCompare(b.achievedAt));
    this.writeDay(entry.dateKey, entries);
    return entry;
  }

  async listDates(limit: number = LOCAL_LEADERBOARD_DAYS): Promise<string[]> {
    return this.store
      .listDates()
      .sort()
      .reverse()
      .slice(0, Math.max(0, limit));
  }
}
