/**
 * IRONCRYPT — entity class system (E2-a): enemy / elite / boss / npc.
 *
 * Pure logic + data, no DOM. The engine keeps only thin mount points:
 *  - `rollEliteAffixes()` at elite spawn, numeric mults applied in createEnemy;
 *  - `eliteDamageTakenMult()` inside damageEnemy, `eliteSpeedMult()` in AI;
 *  - guaranteed sustain drops + meta.eliteKills on elite kill;
 *  - npc entities are non-hostile: absolute damage immunity, excluded from
 *    player auto-aim / pet attacks / projectiles, bubble + [E] interact.
 *
 * Bosses are data-driven via `../boss/bossCatalog.ts` (phase bullet tables).
 */

import type { EntityClass } from '../types';
import type { LocalizedText } from '../story/types';
import type { VolumeId } from '../campaign/actMachine';

export type { EntityClass };

/* ------------------------------ elite affixes ----------------------------- */

export interface EliteAffixDef {
  id: string;
  name: LocalizedText;
  desc: LocalizedText;
  /** Multiplies base max hp (stacks multiplicatively, applied once per roll). */
  hpMul?: number;
  /** Multiplies move speed. */
  speedMul?: number;
  /** Multiplies incoming damage (below 1 = tanky). */
  damageTakenMul?: number;
  /** Heals this many hp each time the elite damages the player. */
  lifesteal?: number;
  /** Enrage below this hp fraction (engine sets `enraged`). */
  enrageBelow?: number;
  /** Fires extra aimed bullets on its ranged attack. */
  extraBullets?: number;
}

/**
 * Strong-affix pool — exactly 6 entries (docs v2.2 balance pass E2-b:
 * the pool stays 6 affixes, but each elite ROLLS only 1–2 of them so a
 * single elite never stacks 5–6 multipliers at once).
 * Kept aggressive but simple so the engine executes each with one hook.
 */
export const ELITE_AFFIXES: EliteAffixDef[] = [
  {
    id: 'affix_bulwark',
    name: { zh: '铁壁', en: 'Bulwark' },
    desc: { zh: '受到的伤害降低 15%', en: 'Takes 15% less damage' },
    damageTakenMul: 0.85,
  },
  {
    id: 'affix_vital',
    name: { zh: '坚韧', en: 'Vital' },
    desc: { zh: '生命值提高 40%', en: '+40% health' },
    hpMul: 1.4,
  },
  {
    id: 'affix_swift',
    name: { zh: '迅捷', en: 'Swift' },
    desc: { zh: '移动速度提高 25%', en: '+25% move speed' },
    speedMul: 1.25,
  },
  {
    id: 'affix_frenzy',
    name: { zh: '狂怒', en: 'Frenzy' },
    desc: { zh: '生命低于 35% 时狂暴', en: 'Enrages below 35% health' },
    enrageBelow: 0.35,
  },
  {
    id: 'affix_vampiric',
    name: { zh: '嗜血', en: 'Vampiric' },
    desc: { zh: '击中玩家时回复 2 点生命', en: 'Heals 2 hp when it hits you' },
    lifesteal: 2,
  },
  {
    id: 'affix_barrage',
    name: { zh: '弹幕', en: 'Barrage' },
    desc: { zh: '远程攻击额外发射 2 发弹丸', en: 'Ranged attacks fire 2 extra shots' },
    extraBullets: 2,
  },
];

export const ELITE_AFFIX_BY_ID: Record<string, EliteAffixDef> = Object.fromEntries(
  ELITE_AFFIXES.map((a) => [a.id, a]),
);

/**
 * E2-b balance: affix-count range per campaign volume. 卷一 elites always
 * roll exactly 1 affix, 卷二 1–2, 卷三 always 2 (classic dungeon runs use
 * the default 1–2). Total distinct pool is unchanged (6).
 */
export function eliteAffixRangeForVolume(volume?: VolumeId | null): { min: number; max: number } {
  switch (volume) {
    case 'catacombs':
      return { min: 1, max: 1 };
    case 'frost':
      return { min: 1, max: 2 };
    case 'citadel':
      return { min: 2, max: 2 };
    default:
      return { min: 1, max: 2 };
  }
}

/**
 * Roll an elite's affixes: between `min` (default 1) and `max` (default 2)
 * distinct affixes, shuffled from the pool. Deterministic under the injected
 * rng (tests).
 */
export function rollEliteAffixes(rng: () => number = Math.random, min = 1, max = 2): string[] {
  const pool = [...ELITE_AFFIXES.map((a) => a.id)];
  // Fisher–Yates with the injected rng
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const count = min + Math.floor(rng() * (max - min + 1));
  return pool.slice(0, Math.min(count, pool.length));
}

/** Product of hpMul over rolled affixes (1 when none). */
export function eliteHpMult(affixes: string[]): number {
  return affixes.reduce((m, id) => m * (ELITE_AFFIX_BY_ID[id]?.hpMul ?? 1), 1);
}

export function eliteSpeedMult(affixes: string[]): number {
  return affixes.reduce((m, id) => m * (ELITE_AFFIX_BY_ID[id]?.speedMul ?? 1), 1);
}

export function eliteDamageTakenMult(affixes: string[]): number {
  return affixes.reduce((m, id) => m * (ELITE_AFFIX_BY_ID[id]?.damageTakenMul ?? 1), 1);
}

export function eliteLifesteal(affixes: string[]): number {
  return affixes.reduce((a, id) => a + (ELITE_AFFIX_BY_ID[id]?.lifesteal ?? 0), 0);
}

export function eliteExtraBullets(affixes: string[]): number {
  return affixes.reduce((a, id) => a + (ELITE_AFFIX_BY_ID[id]?.extraBullets ?? 0), 0);
}

/** Enrage threshold as an hp fraction, or null when no frenzy affix rolled. */
export function eliteEnrageBelow(affixes: string[]): number | null {
  for (const id of affixes) {
    const below = ELITE_AFFIX_BY_ID[id]?.enrageBelow;
    if (below !== undefined) return below;
  }
  return null;
}

/** Elite body scale: 1.25–1.35× (docs v2.2), seeded roll for determinism. */
export function eliteScaleMult(rng: () => number = Math.random): number {
  return 1.25 + rng() * 0.1;
}

/**
 * Elite nameplate: ★ prefix + base name (HUD/canvas label).
 *
 * V1-A screenshot pass: the PRIMARY (first rolled) affix is appended as a
 * `· Suffix` — `★ Bone Knight · Swift` / `★ 骸骨骑士·迅捷`. Enemy base names
 * are engine-side English strings, so the zh form maps them through
 * `ENEMY_NAME_ZH` (same strings `createEnemy` uses).
 */
const ENEMY_NAME_ZH: Record<string, string> = {
  'Goblin Grunt': '哥布林步兵',
  'Goblin Marksman': '哥布林狙击手',
  'Bone Knight': '骸骨骑士',
  'Flame Imp': '火苗小鬼',
  'Frost Mage': '冰霜法师',
  'Cursed Turret': '诅咒炮塔',
  'Slime Bomber': '黏土轰炸者',
  'Citadel Heavy': '黑曜重卫',
};

export function eliteNameplate(baseName: string, affixes: string[] = [], lang: 'zh' | 'en' = 'en'): string {
  const display = lang === 'zh' ? ENEMY_NAME_ZH[baseName] ?? baseName : baseName;
  const primary = affixes.length ? ELITE_AFFIX_BY_ID[affixes[0]]?.name[lang] : undefined;
  if (!primary) return `★ ${display}`;
  return lang === 'zh' ? `★ ${display}·${primary}` : `★ ${display} · ${primary}`;
}

/* --------------------------------- npcs ---------------------------------- */

export interface NpcDef {
  /** e.g. 'npc_act01_vigil'. */
  id: string;
  name: LocalizedText;
  /** EnemyType used for the articulated sprite (visual base only). */
  spriteBase: string;
  /** Script id played when the player presses [E] (CutsceneDirector). */
  cutsceneId: string;
  /** Bubble while the player is far ('…' idle) vs near ('!' prompt). */
  bubbleFar: '…';
  bubbleNear: '!';
  /** Interact distance in world units. */
  interactRange: number;
}

/**
 * Story NPC registry — 卷一（Act 01–10）核心幕次全覆盖（V1-C）+ 卷二
 * （Act 11/13/14/16/18/19/20，V2-A）+ 卷三（Act 21/23/24/25/26/27/28/30，V3-A）。
 *
 * 引擎在每幕 segment-1 的起始房按 `npc_actNN_` 前缀查找并生成
 * `spawnNpc(id, x, y)`；[E] 靠近时发射 'cutscene:npc_interact'。
 * `spriteBase` 只是视觉底板（articulated rig），与敌对性无关；
 * `cutsceneId` 必须能在 ACT_SCRIPTS（30 幕注册表）里解析到。
 */
export const NPC_REGISTRY: Record<string, NpcDef> = {
  npc_act01_vigil: {
    id: 'npc_act01_vigil',
    name: { zh: '守夜亡魂', en: 'Vigil Wraith' },
    spriteBase: 'npc_vigil',
    cutsceneId: 'act01_intro',
    bubbleFar: '…',
    bubbleNear: '!',
    interactRange: 84,
  },
  npc_act02_archivist: {
    id: 'npc_act02_archivist',
    name: { zh: '老档案官·马修', en: 'Archivist Matthew' },
    spriteBase: 'npc_archivist',
    cutsceneId: 'act02_intro',
    bubbleFar: '…',
    bubbleNear: '!',
    interactRange: 84,
  },
  npc_act03_quartermaster: {
    id: 'npc_act03_quartermaster',
    name: { zh: '军需官亡魂', en: 'Quartermaster Wraith' },
    spriteBase: 'npc_quartermaster',
    cutsceneId: 'act03_intro',
    bubbleFar: '…',
    bubbleNear: '!',
    interactRange: 84,
  },
  npc_act04_villager_echo: {
    id: 'npc_act04_villager_echo',
    name: { zh: '村民残响', en: 'Echo of the Village' },
    spriteBase: 'npc_mera',
    cutsceneId: 'act04_intro',
    bubbleFar: '…',
    bubbleNear: '!',
    interactRange: 84,
  },
  npc_act05_kaelen: {
    id: 'npc_act05_kaelen',
    name: { zh: '凯伦', en: 'Kaelen' },
    spriteBase: 'npc_kaelen',
    cutsceneId: 'act05_intro',
    bubbleFar: '…',
    bubbleNear: '!',
    interactRange: 84,
  },
  npc_act06_broken_shield: {
    id: 'npc_act06_broken_shield',
    name: { zh: '残盾', en: 'Brokenshield' },
    spriteBase: 'npc_brokenshield',
    cutsceneId: 'act06_intro',
    bubbleFar: '…',
    bubbleNear: '!',
    interactRange: 84,
  },
  npc_act07_aria_letter: {
    id: 'npc_act07_aria_letter',
    name: { zh: '艾莉亚的信使', en: "Aria's Courier" },
    spriteBase: 'npc_courier',
    cutsceneId: 'act07_intro',
    bubbleFar: '…',
    bubbleNear: '!',
    interactRange: 84,
  },
  npc_act08_darian_echo: {
    id: 'npc_act08_darian_echo',
    name: { zh: '达里安残响', en: 'Darian (Echo)' },
    spriteBase: 'npc_darian_echo',
    cutsceneId: 'act08_intro',
    bubbleFar: '…',
    bubbleNear: '!',
    interactRange: 84,
  },
  npc_act09_aria: {
    id: 'npc_act09_aria',
    name: { zh: '旧友·艾莉亚残影', en: 'Aria, Old Friend (Echo)' },
    spriteBase: 'npc_aria',
    cutsceneId: 'act09_intro',
    bubbleFar: '…',
    bubbleNear: '!',
    interactRange: 84,
  },
  npc_act10_lampwright: {
    id: 'npc_act10_lampwright',
    name: { zh: '执灯人·塞拉斯', en: 'Lampwright Silas' },
    spriteBase: 'npc_lampwright_talk',
    cutsceneId: 'act10_intro',
    bubbleFar: '…',
    bubbleNear: '!',
    interactRange: 84,
  },

  /* ---- 卷二·霜窟（V2-A）：Act 11/13/14/16/18/19/20 ---- */
  npc_act11_lampwright: {
    id: 'npc_act11_lampwright',
    name: { zh: '执灯人残影', en: 'Echo of the Lampwright' },
    spriteBase: 'frost_mage',
    cutsceneId: 'act11_intro',
    bubbleFar: '…',
    bubbleNear: '!',
    interactRange: 84,
  },
  npc_act13_herald: {
    id: 'npc_act13_herald',
    name: { zh: '冰封骑士传令官', en: 'Frostknight Herald' },
    spriteBase: 'bone_knight',
    cutsceneId: 'act13_intro',
    bubbleFar: '…',
    bubbleNear: '!',
    interactRange: 84,
  },
  npc_act14_mirrorguide: {
    id: 'npc_act14_mirrorguide',
    name: { zh: '镜廊引路人', en: 'Mirror-Walk Guide' },
    spriteBase: 'goblin_sniper',
    cutsceneId: 'act14_intro',
    bubbleFar: '…',
    bubbleNear: '!',
    interactRange: 84,
  },
  npc_act16_yurian: {
    id: 'npc_act16_yurian',
    name: { zh: '尤里安残响', en: 'Yurian (Echo)' },
    spriteBase: 'boss_archlich',
    cutsceneId: 'act16_intro',
    bubbleFar: '…',
    bubbleNear: '!',
    interactRange: 84,
  },
  npc_act18_flamekeeper: {
    id: 'npc_act18_flamekeeper',
    name: { zh: '守焰人残影', en: 'Flame-Keeper Echo' },
    spriteBase: 'flame_imp',
    cutsceneId: 'act18_intro',
    bubbleFar: '…',
    bubbleNear: '!',
    interactRange: 84,
  },
  npc_act19_acolyte: {
    id: 'npc_act19_acolyte',
    name: { zh: '巫妖的侍僧', en: "Archlich's Acolyte" },
    spriteBase: 'frost_mage',
    cutsceneId: 'act19_intro',
    bubbleFar: '…',
    bubbleNear: '!',
    interactRange: 84,
  },
  npc_act20_scout: {
    id: 'npc_act20_scout',
    name: { zh: '米兰达的探子', en: "Miranda's Scout" },
    spriteBase: 'goblin_sniper',
    cutsceneId: 'act20_intro',
    bubbleFar: '…',
    bubbleNear: '!',
    interactRange: 84,
  },

  /* ---- 卷三·黑曜堡（V3-A）：Act 21/23/24/25/26/27/28/30 ---- */
  npc_act21_rin: {
    id: 'npc_act21_rin',
    name: { zh: '净袍百夫长·凛', en: 'Warden-Captain Rin' },
    spriteBase: 'citadel_heavy',
    cutsceneId: 'act21_intro',
    bubbleFar: '…',
    bubbleNear: '!',
    interactRange: 84,
  },
  npc_act23_vaelor: {
    id: 'npc_act23_vaelor',
    name: { zh: '绯红浪人·维洛尔', en: 'Vaelor, the Crimson Ronin' },
    spriteBase: 'bone_knight',
    cutsceneId: 'act23_intro',
    bubbleFar: '…',
    bubbleNear: '!',
    interactRange: 84,
  },
  npc_act24_aria: {
    id: 'npc_act24_aria',
    name: { zh: '艾莉娅', en: 'Aria' },
    spriteBase: 'goblin_sniper',
    cutsceneId: 'act24_intro',
    bubbleFar: '…',
    bubbleNear: '!',
    interactRange: 84,
  },
  npc_act25_oathbound: {
    id: 'npc_act25_oathbound',
    name: { zh: '五百誓约残魂', en: 'Remnant of the Five Hundred' },
    spriteBase: 'bone_knight',
    cutsceneId: 'act25_intro',
    bubbleFar: '…',
    bubbleNear: '!',
    interactRange: 84,
  },
  npc_act26_lyra: {
    id: 'npc_act26_lyra',
    name: { zh: '机械工匠·莱拉', en: 'Lyra, Artificer' },
    spriteBase: 'cursed_turret',
    cutsceneId: 'act26_intro',
    bubbleFar: '…',
    bubbleNear: '!',
    interactRange: 84,
  },
  npc_act27_shade: {
    id: 'npc_act27_shade',
    name: { zh: '历代守护者残影', en: 'Shade of Guardians Past' },
    spriteBase: 'frost_mage',
    cutsceneId: 'act27_intro',
    bubbleFar: '…',
    bubbleNear: '!',
    interactRange: 84,
  },
  npc_act28_evangel: {
    id: 'npc_act28_evangel',
    name: { zh: '福音骑士长', en: 'Evangel Captain' },
    spriteBase: 'citadel_heavy',
    cutsceneId: 'act28_intro',
    bubbleFar: '…',
    bubbleNear: '!',
    interactRange: 84,
  },
  npc_act30_keeper: {
    id: 'npc_act30_keeper',
    name: { zh: '圣所亡魂', en: 'Sanctuary Wraith' },
    spriteBase: 'frost_mage',
    cutsceneId: 'act30_intro',
    bubbleFar: '…',
    bubbleNear: '!',
    interactRange: 84,
  },
};

export function npcDef(id: string): NpcDef | undefined {
  return NPC_REGISTRY[id];
}

/* ----------------------- hub story npcs (V1-Tier1) ----------------------- */

/**
 * 圣殿大厅常驻剧情 NPC（V1-Tier1）：4 位精绘人形，纯轻量对白 —— [E] 弹出
 * 双语故事台词/线索提示（按第一卷通关进度分档），绝不打断既有功能
 * （不进 cutscene、不暂停）。坐标为圣殿大厅实测空位：
 *
 *  - 距全部 7 个可交互设施（CRYPT GATE 门 / 铁砧 / 军械架 / 编年史台 /
 *    誓约碑 / 三座 Boss Rush 门）均 ≥ 80 世界单位 —— NPC 的 [E] 优先级
 *    高于设施（engine.handleInteract 先查 NPC），若贴近设施会吞掉设施的
 *    交互；80 - 玩家贴设施的最远间距 ≈ 52 > interactRange(48)，零遮挡。
 *  - 不落在任何 solid 道具的碰撞盒内（buildHubWorld 实测，pad 10）。
 *  - 全部在圣所木地板范围内（tx 2..16, ty 4..10），不堵北侧传送门走道。
 */
export interface HubNpcDef {
  id: string;
  name: LocalizedText;
  spriteBase: string;
  x: number;
  y: number;
  interactRange: number;
  /** Same bubble protocol as story npcs ('…' idle / '!' near). */
  bubbleFar: '…';
  bubbleNear: '!';
}

export const HUB_NPC_INTERACT_RANGE = 48;

export const HUB_NPC_REGISTRY: Record<string, HubNpcDef> = {
  // 坐标 = 圣所世界像素（TILE_SIZE=32 的倍数，硬编码字面量 —— 本模块必须
  // 保持零运行时依赖：vol1Mobs → classes 的既有环不允许 classes 再引 data）。
  // 几何由 tests/vol1.tier1Rigs.test.ts 对 buildHubWorld 实测锁定。
  // 老铁匠·托尔 —— 铁砧东侧空位（距铁砧 80，距誓约碑 91，距 BOSS RUSH 门 126）
  hub_blacksmith: {
    id: 'hub_blacksmith',
    name: { zh: '老铁匠·托尔', en: 'Tol the Blacksmith' },
    spriteBase: 'npc_blacksmith',
    x: 219.2, // 6.85 * TILE_SIZE
    y: 214.4, // 6.70 * TILE_SIZE
    interactRange: HUB_NPC_INTERACT_RANGE,
    bubbleFar: '…',
    bubbleNear: '!',
  },
  // 老档案官·马修 —— 编年史台北侧空位（距编年史台 89，距卷三 Rush 门 87）
  hub_archivist: {
    id: 'hub_archivist',
    name: { zh: '老档案官·马修', en: 'Archivist Matthew' },
    spriteBase: 'npc_archivist',
    x: 443.2, // 13.85 * TILE_SIZE
    y: 238.4, // 7.45 * TILE_SIZE
    interactRange: HUB_NPC_INTERACT_RANGE,
    bubbleFar: '…',
    bubbleNear: '!',
  },
  // 凯伦 —— 大厅西侧（距铁砧 81，距 CRYPT GATE 门 207，西墙火把下方）
  hub_kaelen: {
    id: 'hub_kaelen',
    name: { zh: '凯伦', en: 'Kaelen' },
    spriteBase: 'npc_kaelen',
    x: 73.6, // 2.30 * TILE_SIZE
    y: 179.2, // 5.60 * TILE_SIZE
    interactRange: HUB_NPC_INTERACT_RANGE,
    bubbleFar: '…',
    bubbleNear: '!',
  },
  // 秘闻行商·莫德 —— 大厅东侧（距军械架 81，距卷三 Rush 门 103，东墙侧）
  hub_peddler: {
    id: 'hub_peddler',
    name: { zh: '秘闻行商·莫德', en: 'Maude the Rumor-Peddler' },
    spriteBase: 'npc_peddler',
    x: 529.6, // 16.55 * TILE_SIZE
    y: 209.6, // 6.55 * TILE_SIZE
    interactRange: HUB_NPC_INTERACT_RANGE,
    bubbleFar: '…',
    bubbleNear: '!',
  },
};

export function hubNpcDef(id: string): HubNpcDef | undefined {
  return HUB_NPC_REGISTRY[id];
}

/** Unified resolver for a spawned npc entity: story registry first, then hub. */
export function anyNpcDef(id: string): NpcDef | HubNpcDef | undefined {
  return NPC_REGISTRY[id] ?? HUB_NPC_REGISTRY[id];
}

/**
 * Bubble state for an npc entity: '!' when the player is inside
 * interactRange (prompt to press [E]), '…' otherwise; null while a cutscene
 * is playing (the npc is on stage).
 */
export function npcBubbleState(
  def: Pick<NpcDef, 'bubbleNear' | 'bubbleFar' | 'interactRange'>,
  distToPlayer: number,
  cutsceneActive: boolean,
): '!' | '…' | null {
  if (cutsceneActive) return null;
  return distToPlayer <= def.interactRange ? def.bubbleNear : def.bubbleFar;
}
