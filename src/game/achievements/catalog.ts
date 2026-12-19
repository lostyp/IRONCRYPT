/**
 * IRONCRYPT — achievement catalog (M5-A, Steam 商业底座).
 *
 * 40 achievements in 5 groups, all bilingual (zh + en), each with a stable
 * `steamApiName` that maps 1:1 to the future Steamworks stat/achieve name
 * (steamworks-rs `ACH_*` strings) and an optional `hidden` marker (Steam
 * "hidden achievement" flag — shown as ??? until unlocked).
 *
 * Pure data + pure predicates: NO DOM, NO storage, NO engine imports —
 * checks read an `AchievementContext` snapshot so tests can build it by hand
 * and the Steam build can re-use the catalog verbatim.
 */

import type { MetaProgress } from '../types';

export type AchievementGroupId =
  | 'story' // 主线与第一卷 Act 01–10 里程碑
  | 'combat' // 战斗与精英击杀
  | 'build' // Build 遗物天赋与套装
  | 'sanctum' // 熔炉圣像背包与证物
  | 'endgame'; // 誓约 Boss Rush 每日与结局

export interface BilingualText {
  en: string;
  zh: string;
}

export interface AchievementDef {
  /** Stable catalog id (persisted in meta.unlockedAchievements). */
  id: string;
  /** Steamworks achievement API name (future steamworks-rs SetAchievement). */
  steamApiName: string;
  group: AchievementGroupId;
  title: BilingualText;
  desc: BilingualText;
  /** Steam hidden-achievement flag: UI shows ??? until unlocked. */
  hidden?: boolean;
}

/** Everything a check predicate may read (built by the manager per evaluation). */
export interface AchievementContext {
  meta: MetaProgress;
  /** WEAPONS.length (injected to keep this module dependency-free). */
  weaponsTotal: number;
  /** Max upgrade rank (5 today; injected for parity with data.ts). */
  maxUpgradeRank: number;
}

type AchievementCheck = (ctx: AchievementContext) => boolean;

interface CatalogEntry extends AchievementDef {
  check: AchievementCheck;
}

/* ------------------------------------------------------------------ */
/* Group meta                                                          */
/* ------------------------------------------------------------------ */

export const ACHIEVEMENT_GROUPS: Array<{
  id: AchievementGroupId;
  label: BilingualText;
}> = [
  { id: 'story', label: { zh: '主线与第一卷', en: 'Story & Vol.1' } },
  { id: 'combat', label: { zh: '战斗与精英', en: 'Combat & Elites' } },
  { id: 'build', label: { zh: 'Build 与遗物', en: 'Build & Relics' } },
  { id: 'sanctum', label: { zh: '圣所与背包', en: 'Sanctum & Bag' } },
  { id: 'endgame', label: { zh: '誓约与结局', en: 'Oath & Endings' } },
];

/* ------------------------------------------------------------------ */
/* The 40                                                              */
/* ------------------------------------------------------------------ */

/**
 * helpers — small local predicates over the ctx snapshot.
 */
const cleared = (act: number) => (ctx: AchievementContext) =>
  ctx.meta.clearedActs.includes(act);
const killsAtLeast = (n: number) => (ctx: AchievementContext) => ctx.meta.totalKills >= n;
const elitesAtLeast = (n: number) => (ctx: AchievementContext) => ctx.meta.eliteKills >= n;

export const ACHIEVEMENTS: readonly CatalogEntry[] = [
  /* ---- story: 主线与第一卷 Act 01–10 里程碑 (8) ---- */
  {
    id: 'act01_clear',
    steamApiName: 'ACH_ACT01_CLEAR',
    group: 'story',
    title: { zh: '清算开始', en: 'The Reckoning Begins' },
    desc: { zh: '通过第 01 幕「灰烬之门」。', en: 'Clear Act 01 — Ashen Gate.' },
    check: cleared(1),
  },
  {
    id: 'act03_clear',
    steamApiName: 'ACH_ACT03_CLEAR',
    group: 'story',
    title: { zh: '证物链开启', en: 'Chain of Evidence' },
    desc: { zh: '通过第 03 幕，赢得每日挑战的入场资格。', en: 'Clear Act 03 and earn the daily challenge.' },
    check: cleared(3),
  },
  {
    id: 'act05_clear',
    steamApiName: 'ACH_ACT05_CLEAR',
    group: 'story',
    title: { zh: '半程碑', en: 'Halfway Stone' },
    desc: { zh: '通过第 05 幕。', en: 'Clear Act 05.' },
    check: cleared(5),
  },
  {
    id: 'act10_clear',
    steamApiName: 'ACH_ACT10_CLEAR',
    group: 'story',
    title: { zh: '第一卷收官', en: 'Volume One Closed' },
    desc: { zh: '通过第 10 幕，完成第一卷。', en: 'Clear Act 10 — Volume One complete.' },
    check: cleared(10),
  },
  {
    id: 'act20_clear',
    steamApiName: 'ACH_ACT20_CLEAR',
    group: 'story',
    title: { zh: '深入堡垒', en: 'Into the Citadel' },
    desc: { zh: '通过第 20 幕。', en: 'Clear Act 20.' },
    check: cleared(20),
  },
  {
    id: 'act30_clear',
    steamApiName: 'ACH_ACT30_CLEAR',
    group: 'story',
    hidden: true,
    title: { zh: '铁墓的新晨', en: 'A New Dawn' },
    desc: { zh: '通过第 30 幕，抵达故事的尽头。', en: 'Clear Act 30 — reach the end of the story.' },
    check: cleared(30),
  },
  {
    id: 'aria_saved',
    steamApiName: 'ACH_ARIA_SAVED',
    group: 'story',
    title: { zh: '把她留下', en: 'Keep Her Breathing' },
    desc: { zh: '在主线中救下艾莉亚。', en: 'Save Aria in the main story.' },
    check: (ctx) => ctx.meta.ariaSaved,
  },
  {
    id: 'throne_accepted',
    steamApiName: 'ACH_THRONE_ACCEPTED',
    group: 'story',
    hidden: true,
    title: { zh: '戴上王冠', en: 'Take the Throne' },
    desc: { zh: '在王座前做出那个决定。', en: 'Make the choice before the throne.' },
    check: (ctx) => ctx.meta.throneOffer === 'accepted',
  },

  /* ---- combat: 战斗与精英击杀 (8) ---- */
  {
    id: 'first_blood',
    steamApiName: 'ACH_FIRST_BLOOD',
    group: 'combat',
    title: { zh: '初次开火', en: 'First Blood' },
    desc: { zh: '击败第 1 个敌人。', en: 'Slay your first foe.' },
    check: killsAtLeast(1),
  },
  {
    id: 'kills_100',
    steamApiName: 'ACH_SLAYER_100',
    group: 'combat',
    title: { zh: '百杀屠夫', en: 'Century Slayer' },
    desc: { zh: '累计击败 100 个敌人。', en: 'Slay 100 foes in total.' },
    check: killsAtLeast(100),
  },
  {
    id: 'kills_1000',
    steamApiName: 'ACH_SLAYER_1000',
    group: 'combat',
    title: { zh: '千坟之主', en: 'Lord of a Thousand Graves' },
    desc: { zh: '累计击败 1000 个敌人。', en: 'Slay 1,000 foes in total.' },
    check: killsAtLeast(1000),
  },
  {
    id: 'elite_first',
    steamApiName: 'ACH_ELITE_HUNTER',
    group: 'combat',
    title: { zh: '猎杀精英', en: 'Elite Hunter' },
    desc: { zh: '击败第 1 个精英敌人。', en: 'Slay your first elite.' },
    check: elitesAtLeast(1),
  },
  {
    id: 'elite_10',
    steamApiName: 'ACH_ELITE_10',
    group: 'combat',
    title: { zh: '精英收割者', en: 'Elite Reaper' },
    desc: { zh: '累计击败 10 个精英敌人。', en: 'Slay 10 elites in total.' },
    check: elitesAtLeast(10),
  },
  {
    id: 'elite_50',
    steamApiName: 'ACH_ELITE_50',
    group: 'combat',
    hidden: true,
    title: { zh: '精英灭绝令', en: 'Extinction Order' },
    desc: { zh: '累计击败 50 个精英敌人。', en: 'Slay 50 elites in total.' },
    check: elitesAtLeast(50),
  },
  {
    id: 'warden_slain',
    steamApiName: 'ACH_WARDEN_SLAIN',
    group: 'combat',
    title: { zh: '守望者陨落', en: 'Warden Falls' },
    desc: { zh: '击败钢铁守望者。', en: 'Defeat THE IRON WARDEN.' },
    check: (ctx) => ctx.meta.bossesDefeated.includes('THE IRON WARDEN'),
  },
  {
    id: 'archlich_slain',
    steamApiName: 'ACH_ARCHLICH_SLAIN',
    group: 'combat',
    title: { zh: '巫妖消散', en: 'The Lich Dissolves' },
    desc: { zh: '击败冰霜大巫妖。', en: 'Defeat CRYO ARCHLICH.' },
    check: (ctx) => ctx.meta.bossesDefeated.includes('CRYO ARCHLICH'),
  },

  /* ---- build: Build 遗物天赋与套装 (8) ---- */
  {
    id: 'upgrade_any_max',
    steamApiName: 'ACH_UPGRADE_MAXED',
    group: 'build',
    title: { zh: '单项精通', en: 'Single Mastery' },
    desc: { zh: '把任意一项圣所升级升到满级。', en: 'Max out any sanctuary upgrade.' },
    check: (ctx) =>
      Object.values(ctx.meta.upgrades).some((rank) => rank >= ctx.maxUpgradeRank),
  },
  {
    id: 'upgrade_all_max',
    steamApiName: 'ACH_UPGRADE_MASTER',
    group: 'build',
    hidden: true,
    title: { zh: '全面精通', en: 'Total Mastery' },
    desc: { zh: '把全部 6 项圣所升级都升到满级。', en: 'Max out all 6 sanctuary upgrades.' },
    check: (ctx) =>
      Object.values(ctx.meta.upgrades).every((rank) => rank >= ctx.maxUpgradeRank),
  },
  {
    id: 'upgrade_ranks_10',
    steamApiName: 'ACH_UPGRADES_10',
    group: 'build',
    title: { zh: '渐入佳境', en: 'Getting Sharp' },
    desc: { zh: '圣所升级总等级达到 10。', en: 'Reach 10 total upgrade ranks.' },
    check: (ctx) =>
      Object.values(ctx.meta.upgrades).reduce((sum, r) => sum + r, 0) >= 10,
  },
  {
    id: 'weapons_5',
    steamApiName: 'ACH_ARMORY_5',
    group: 'build',
    title: { zh: '小型军械库', en: 'Small Armory' },
    desc: { zh: '解锁 5 种武器。', en: 'Unlock 5 weapons.' },
    check: (ctx) => ctx.meta.unlockedWeapons.length >= 5,
  },
  {
    id: 'weapons_all',
    steamApiName: 'ACH_ARMORY_FULL',
    group: 'build',
    title: { zh: '军械全录', en: 'Armory Complete' },
    desc: { zh: '解锁全部武器。', en: 'Unlock every weapon.' },
    check: (ctx) => ctx.meta.unlockedWeapons.length >= ctx.weaponsTotal,
  },
  {
    id: 'heritage_full',
    steamApiName: 'ACH_HERITAGE_FULL',
    group: 'build',
    title: { zh: '遗产满载', en: 'Full Inheritance' },
    desc: { zh: '遗产槽位装满 3 枚遗物。', en: 'Carry 3 heritage relics between acts.' },
    check: (ctx) => ctx.meta.heritageRelics.length >= 3,
  },
  {
    id: 'skill_branch_b',
    steamApiName: 'ACH_SKILL_BRANCH_B',
    group: 'build',
    title: { zh: '另一条路', en: 'The Other Path' },
    desc: { zh: '在英雄台为任意英雄选择 B 分支技能。', en: 'Pick the B skill branch for any hero.' },
    check: (ctx) => Object.values(ctx.meta.heroSkillChoice ?? {}).some((b) => b === 'b'),
  },
  {
    id: 'hero_quest_max',
    steamApiName: 'ACH_HERO_QUEST_MAX',
    group: 'build',
    title: { zh: '守护者之魂', en: 'Guardian Soul' },
    desc: { zh: '完成任意英雄的全部 3 段个人任务。', en: 'Finish any hero\'s 3 personal quests.' },
    check: (ctx) => Object.values(ctx.meta.heroQuestStage).some((s) => s >= 3),
  },

  /* ---- sanctum: 熔炉圣像背包与证物 (8) ---- */
  {
    id: 'cat_blessed',
    steamApiName: 'ACH_CAT_BLESSED',
    group: 'sanctum',
    title: { zh: '猫之赐福', en: "Cat's Blessing" },
    desc: { zh: '在猫之铁砧完成第 1 次赐福。', en: 'Bless at the cat anvil once.' },
    check: (ctx) => (ctx.meta.catLevel ?? 0) >= 1,
  },
  {
    id: 'cat_evolved',
    steamApiName: 'ACH_CAT_EVOLVED',
    group: 'sanctum',
    title: { zh: '煤球进化', en: 'Coalblack Evolved' },
    desc: { zh: '猫之赐福达到 5 级。', en: 'Reach cat blessing level 5.' },
    check: (ctx) => (ctx.meta.catLevel ?? 0) >= 5,
  },
  {
    id: 'pack_mule',
    steamApiName: 'ACH_PACK_MULE',
    group: 'sanctum',
    title: { zh: '负重前行', en: 'Pack Mule' },
    desc: { zh: '背包中同时持有 8 件装备或消耗品。', en: 'Hold 8 pieces of gear or consumables at once.' },
    check: (ctx) => {
      const inv = ctx.meta.inventory;
      const consumables = Object.values(inv.consumables ?? {}).reduce((s, n) => s + n, 0);
      return (inv.bagEquipment?.length ?? 0) + consumables >= 8;
    },
  },
  {
    id: 'evidence_first',
    steamApiName: 'ACH_EVIDENCE_FIRST',
    group: 'sanctum',
    title: { zh: '第一份证物', en: 'First Evidence' },
    desc: { zh: '收集第 1 件关键证物。', en: 'Collect your first key item.' },
    check: (ctx) => (ctx.meta.inventory.keyItems?.length ?? 0) >= 1,
  },
  {
    id: 'evidence_5',
    steamApiName: 'ACH_EVIDENCE_5',
    group: 'sanctum',
    title: { zh: '证据链', en: 'Chain of Proof' },
    desc: { zh: '收集 5 件关键证物。', en: 'Collect 5 key items.' },
    check: (ctx) => (ctx.meta.inventory.keyItems?.length ?? 0) >= 5,
  },
  {
    id: 'fragments_all',
    steamApiName: 'ACH_ARCHIVIST',
    group: 'sanctum',
    title: { zh: '档案学家', en: 'The Archivist' },
    desc: { zh: '集齐全部 6 份档案碎片。', en: 'Recover all 6 archive fragments.' },
    check: (ctx) => ctx.meta.storyFlags.fragments.length >= 6,
  },
  {
    id: 'full_kit',
    steamApiName: 'ACH_FULL_KIT',
    group: 'sanctum',
    title: { zh: '全套装备', en: 'Full Kit' },
    desc: { zh: '同时装备头盔、胸甲、披风与靴子。', en: 'Wear a helm, armor, cloak and boots at once.' },
    check: (ctx) => {
      // V1-Playtest-Fix: 9 槽纸娃娃 — 成就条件改为四大防具位（头/胸/披/靴）。
      const eq = ctx.meta.inventory.equipped ?? {};
      return Boolean(eq.armor && eq.helm && eq.cloak && eq.boots);
    },
  },
  {
    id: 'clue_hunter',
    steamApiName: 'ACH_CLUE_HUNTER',
    group: 'sanctum',
    hidden: true,
    title: { zh: '线索猎人', en: 'Clue Hunter' },
    desc: { zh: '搜集 3 条绯红线索。', en: 'Gather 3 crimson clues.' },
    check: (ctx) => ctx.meta.storyFlags.clues.length >= 3,
  },

  /* ---- endgame: 誓约 Boss Rush 每日与结局 (8) ---- */
  {
    id: 'oath_3',
    steamApiName: 'ACH_OATH_III',
    group: 'endgame',
    title: { zh: '第三誓约', en: 'Third Oath' },
    desc: { zh: '誓约等级达到 3。', en: 'Reach Oath level 3.' },
    check: (ctx) => ctx.meta.oathLevel >= 3,
  },
  {
    id: 'oath_5',
    steamApiName: 'ACH_WARDEN_OATH_SET',
    group: 'endgame',
    title: { zh: '守望者誓约全套', en: 'Warden Oath Set' },
    desc: { zh: '誓约等级达到 5，穿誓约者全套。', en: 'Reach Oath level 5 — the full Warden set.' },
    check: (ctx) => ctx.meta.oathLevel >= 5,
  },
  {
    id: 'rush_vol1',
    steamApiName: 'ACH_BOSSRUSH_VOL1',
    group: 'endgame',
    title: { zh: '连战到底', en: 'Rush to the End' },
    desc: { zh: '完成第一卷 Boss Rush。', en: 'Clear the Volume-One Boss Rush.' },
    check: (ctx) => Boolean(ctx.meta.bossRushBestSeconds?.vol1),
  },
  {
    id: 'rush_speed',
    steamApiName: 'ACH_BOSSRUSH_SPEED',
    group: 'endgame',
    hidden: true,
    title: { zh: '三分钟清算', en: 'Three-Minute Reckoning' },
    desc: { zh: '在 180 秒内完成第一卷 Boss Rush。', en: 'Clear the vol-1 Boss Rush in 180s or less.' },
    check: (ctx) => {
      const best = ctx.meta.bossRushBestSeconds?.vol1;
      return typeof best === 'number' && best > 0 && best <= 180;
    },
  },
  {
    id: 'runs_50',
    steamApiName: 'ACH_VETERAN_50',
    group: 'endgame',
    title: { zh: '老练守墓人', en: 'Seasoned Gravedigger' },
    desc: { zh: '完成 50 次 run。', en: 'Finish 50 runs.' },
    check: (ctx) => ctx.meta.totalRuns >= 50,
  },
  {
    id: 'ending_first',
    steamApiName: 'ACH_ENDING_FIRST',
    group: 'endgame',
    title: { zh: '一个结局', en: 'One Ending' },
    desc: { zh: '见证任意一个结局。', en: 'Witness any ending.' },
    check: (ctx) => ctx.meta.seenEndings.length >= 1,
  },
  {
    id: 'endings_all',
    steamApiName: 'ACH_ENDING_ALL',
    group: 'endgame',
    hidden: true,
    title: { zh: '全观者', en: 'The All-Seer' },
    desc: { zh: '见证全部 4 种结局。', en: 'Witness all 4 endings.' },
    check: (ctx) => ctx.meta.seenEndings.length >= 4,
  },
  {
    id: 'time_10h',
    steamApiName: 'ACH_TIME_INVESTED',
    group: 'endgame',
    title: { zh: '十小时之约', en: 'Ten Hours Deep' },
    desc: { zh: '累计游玩 10 小时。', en: 'Play for 10 hours in total.' },
    check: (ctx) => ctx.meta.totalPlaySeconds >= 36000,
  },
];

/* ------------------------------------------------------------------ */
/* lookups / persistence helpers                                       */
/* ------------------------------------------------------------------ */

export const ACHIEVEMENT_COUNT = ACHIEVEMENTS.length; // 40

const ID_SET = new Set(ACHIEVEMENTS.map((a) => a.id));
const STEAM_NAME_SET = new Set(ACHIEVEMENTS.map((a) => a.steamApiName));

export function getAchievement(id: string): AchievementDef | undefined {
  return ACHIEVEMENTS.find((a) => a.id === id);
}

/**
 * Persisted ids → catalog-valid ids, deduped, order preserved.
 * Unknown/garbage ids from hand-edited or foreign saves are dropped.
 */
export function normalizeAchievementIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const v of raw) {
    if (typeof v === 'string' && ID_SET.has(v) && !out.includes(v)) out.push(v);
  }
  return out;
}

export function isValidAchievementId(id: string): boolean {
  return ID_SET.has(id);
}
