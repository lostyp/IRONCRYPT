/**
 * IRONCRYPT V1-Mystery-Board — 卷一调查线索板 / 主线指引 / 本幕简报。
 *
 * 纯数据查询模块：零 DOM、零引擎依赖（只 import 数据层与类型）。
 * 100% 仅限第一卷（Act 1..10，石墓卷）；卷二/卷三数据一律不读不改。
 *
 * 三个入口（bigger 派单 msg_4648902dc903）：
 *   1. vol1NextObjective(meta)  — 第一卷主线推进指引（已通幕数 / 证物数 / 下一步）。
 *   2. vol1MysteryChains(meta)  — 4 条跨幕故事链 + 6 件主线关键证物的发现态汇总。
 *   3. vol1ActBriefing(act, segment, meta) — 本幕紧凑简报（act ∉ 1..10 一律 null）。
 *
 * 旗标 / 证物的真实数据源：
 *   - 跨幕链主旗标 = `storyFlags.clues[]` 里的 `clue_chain_*`（VOL1_STORY_CHAINS 登记）；
 *   - 关键证物 = `inventory.keyItems[]` ∩ VOL1_KEY_ITEMS（storyFlagKey 同落 clues）。
 */

import type { MetaProgress } from '../types';
import type { LanguageCode } from '../story/types';
import { ACT_BUNDLES_BY_ACT } from '../story/acts';
import { VOL1_DUNGEON_THEMES } from '../world/vol1DungeonThemes';
import { VOL1_MOBS, VOL1_MOBS_BY_ACT, normalizeBestiaryKills } from '../entities/vol1Mobs';
import { VOL1_STORY_CHAINS } from '../inventory/vol1LootTable';
import { VOL1_KEY_ITEMS, KEY_ITEM_BY_ID } from '../inventory/vol1Items';

export type Vol1Bilingual = { zh: string; en: string };

export const VOL1_ACT_TOTAL = 10;
export const VOL1_KEY_ITEM_TOTAL = 6;
export const VOL1_MOB_TOTAL = 90; // VOL1_MOBS.length（10 幕 × 9 怪）
export const VOL1_SEGMENT_TOTAL = 3;

/** 由语言码挑一侧文本（ja/ko/es 等回落英文，与仓库 pick 约定一致）。 */
export function vol1Pick(text: Vol1Bilingual, lang: LanguageCode): string {
  return lang === 'zh' ? text.zh : text.en;
}

/* ------------------------------------------------------------------ */
/* 内部归一（旧档 / 手改档防御，绝不抛错）                              */
/* ------------------------------------------------------------------ */

function vol1ClearedActs(meta: MetaProgress): number[] {
  const raw = Array.isArray(meta?.clearedActs) ? meta.clearedActs : [];
  return [...new Set(raw.filter((a) => Number.isInteger(a) && a >= 1 && a <= VOL1_ACT_TOTAL))]
    .sort((a, b) => a - b);
}

function ownedKeyItemIds(meta: MetaProgress): Set<string> {
  const raw = meta?.inventory && Array.isArray(meta.inventory.keyItems) ? meta.inventory.keyItems : [];
  return new Set(raw.filter((id) => typeof id === 'string' && id in KEY_ITEM_BY_ID));
}

function clueSet(meta: MetaProgress): Set<string> {
  const clues = meta?.storyFlags?.clues;
  return new Set(Array.isArray(clues) ? clues : []);
}

/** 石墓图鉴已发现数（归一 bestiaryKills 后数 0→>0 的怪）。 */
export function vol1BestiaryDiscovered(meta: MetaProgress): number {
  const kills = normalizeBestiaryKills(meta?.bestiaryKills);
  return VOL1_MOBS.reduce((n, m) => n + ((kills[m.id] ?? 0) > 0 ? 1 : 0), 0);
}

/* ------------------------------------------------------------------ */
/* 1) 主线推进指引                                                     */
/* ------------------------------------------------------------------ */

export interface Vol1Objective {
  /** 下一未通关幕（1..10）；第一卷全部通关后为 null。 */
  act: number | null;
  title: Vol1Bilingual;
  hint: Vol1Bilingual;
  progress: { cleared: number; total: 10; keyItems: number; totalKeyItems: 6 };
}

/** 本幕附近是否有「未拿证物 / 未连通链」的非剧透一句提示。 */
function nearbyLead(act: number, owned: Set<string>, clues: Set<string>): Vol1Bilingual | null {
  const missingKey = VOL1_KEY_ITEMS.find((k) => k.actSource === act && !owned.has(k.id));
  if (missingKey) {
    return {
      zh: '传闻本幕深处藏着一件主线证物。',
      en: 'Word is a piece of key evidence lies deep in this act.',
    };
  }
  const chainHere = VOL1_STORY_CHAINS.find((c) => c.acts.includes(act) && !clues.has(c.flag));
  if (chainHere) {
    return {
      zh: '本幕的事件房里，有一条尚未连通的故事线索。',
      en: 'An event room in this act echoes a story chain not yet connected.',
    };
  }
  return null;
}

/**
 * 第一卷主线推进指引。
 * - 0 通关 → 指引前往第 1 幕（落泪的女雕像与第一枚碎片）；
 * - 推进中 → 指向最小未通关幕（地牢风格名 + Boss 名 + 附近证物/线索一句提示）；
 * - 1..10 全通关 → 「第一卷已通关」+ 收集/复玩目标（图鉴 <90 / 证物 <6 / 誓约未挑战）。
 */
export function vol1NextObjective(meta: MetaProgress): Vol1Objective {
  const cleared = vol1ClearedActs(meta);
  const keyCount = ownedKeyItemIds(meta).size;
  const progress = { cleared: cleared.length, total: VOL1_ACT_TOTAL as 10, keyItems: keyCount, totalKeyItems: VOL1_KEY_ITEM_TOTAL as 6 };

  // 0 通关 → 第 1 幕开场指引。
  if (cleared.length === 0) {
    const bundle = ACT_BUNDLES_BY_ACT[1];
    const theme = VOL1_DUNGEON_THEMES[1];
    return {
      act: 1,
      title: {
        zh: `第 1 幕 · ${bundle?.title.zh ?? ''}`,
        en: `Act 01 · ${bundle?.title.en ?? ''}`,
      },
      hint: {
        zh: `进入${theme?.titleZh ?? '雨夜墓廊'}，找到那尊落泪的女雕像，取回第一枚碎片。`,
        en: `Enter the ${theme?.titleEn ?? 'rain-slick gallery'} — find the weeping statue and take back the first fragment.`,
      },
      progress,
    };
  }

  // 推进中 → 最小未通关幕。
  const nextAct = Array.from({ length: VOL1_ACT_TOTAL }, (_, i) => i + 1).find((a) => !cleared.includes(a)) ?? null;
  if (nextAct != null) {
    const bundle = ACT_BUNDLES_BY_ACT[nextAct];
    const theme = VOL1_DUNGEON_THEMES[nextAct];
    const boss = bundle?.boss?.name;
    const zhDungeon = theme?.titleZh ?? '';
    const enDungeon = theme?.titleEn ?? '';
    const lead = nearbyLead(nextAct, ownedKeyItemIds(meta), clueSet(meta));
    return {
      act: nextAct,
      title: {
        zh: `第 ${nextAct} 幕 · ${zhDungeon}`,
        en: `Act ${String(nextAct).padStart(2, '0')} · ${enDungeon}`,
      },
      hint: {
        zh:
          `深入${zhDungeon}，击败「${boss?.zh ?? '幕末守卫'}」通关本幕。` + (lead ? ` ${lead.zh}` : ''),
        en:
          `Descend into the ${enDungeon} and fell "${boss?.en ?? 'the act warden'}" to clear it.` +
          (lead ? ` ${lead.en}` : ''),
      },
      progress,
    };
  }

  // 第一卷全部通关 → 收集 / 复玩目标。
  const goals: string[] = [];
  const goalsEn: string[] = [];
  const discovered = vol1BestiaryDiscovered(meta);
  if (discovered < VOL1_MOB_TOTAL) {
    goals.push(`石墓图鉴还差 ${VOL1_MOB_TOTAL - discovered} 只`);
    goalsEn.push(`${VOL1_MOB_TOTAL - discovered} bestiary entries still missing`);
  }
  if (keyCount < VOL1_KEY_ITEM_TOTAL) {
    goals.push(`主线证物 ${keyCount}/${VOL1_KEY_ITEM_TOTAL}`);
    goalsEn.push(`key evidence ${keyCount}/${VOL1_KEY_ITEM_TOTAL}`);
  }
  if (!meta.oathLevel) {
    goals.push('圣所誓约碑尚未挑战');
    goalsEn.push('the oath stele remains unchallenged');
  }
  return {
    act: null,
    title: {
      zh: '第一卷 · 石墓卷已通关',
      en: 'Vol 1 · The Crypt — Complete',
    },
    hint: goals.length
      ? {
          zh: `收集与复玩：${goals.join('；')}。`,
          en: `Collection & replay: ${goalsEn.join('; ')}.`,
        }
      : {
          zh: '全收集达成——第一卷的每一块石碑都已读到。',
          en: 'Full clear — every stone of Vol 1 has been read.',
        },
    progress,
  };
}

/* ------------------------------------------------------------------ */
/* 2) 跨幕故事链 + 关键证物                                            */
/* ------------------------------------------------------------------ */

export interface Vol1ChainStatus {
  id: string;
  /** 主旗标键（真实存在于 act01..10 的事件 set 里）。 */
  flag: string;
  title: Vol1Bilingual;
  /** 该链经过的幕（顺序，来自 VOL1_STORY_CHAINS 登记）。 */
  acts: number[];
  /** 主旗标已写入 storyFlags.clues。 */
  discovered: boolean;
  /** 链上已通关的幕数（进度参考）。 */
  actsVisited: number;
  /** 未发现 = 悬念暗语；已发现 = 已揭晓摘要。 */
  hint: Vol1Bilingual;
}

export interface Vol1KeyItemStatus {
  id: string;
  /** 首次可能获得的幕号（VOL1_KEY_ITEMS.actSource）。 */
  actSource: number;
  name: Vol1Bilingual;
  /** 已在 inventory.keyItems 中。 */
  found: boolean;
  /** 未寻获 = 非剧透悬念（位置暗示）；已寻获 = 证物摘要（desc）。 */
  hint: Vol1Bilingual;
}

export interface Vol1MysteryBoard {
  chains: Vol1ChainStatus[];
  keyItems: Vol1KeyItemStatus[];
  chainsDiscovered: number;
  keyItemsFound: number;
}

/** 链的悬念暗语（未发现时展示；绝不剧透真凶 / 结局）。 */
const CHAIN_TEASERS: Record<string, Vol1Bilingual> = {
  chain_murder_warrant: {
    zh: '一张通缉令的火漆印，不属于任何在册的纹章。',
    en: 'The wax seal on a wanted poster bears no registered crest.',
  },
  chain_roster_500: {
    zh: '一份名册：五百个编号俱在，名字全被凿去。',
    en: 'A roster: five hundred numbers, every name chiselled away.',
  },
  chain_soot_bond: {
    zh: '有谁的行囊里，留着一件不属于任何年月的旧物。',
    en: 'Something old, belonging to no era at all, rides in a pack.',
  },
  chain_mercy_echo: {
    zh: '有些亡魂不索命，只等一句回应。',
    en: 'Some wraiths want no blood — only an answer.',
  },
};

/** 链的已揭晓摘要（发现后展示）。 */
const CHAIN_REVEALS: Record<string, Vol1Bilingual> = {
  chain_murder_warrant: {
    zh: '对质已开：下令的签名，属于一个早已死去的人。',
    en: 'The confrontation is open: the order was signed by a man already dead.',
  },
  chain_roster_500: {
    zh: '点名仍在继续——记下五百个名字的人，第一个被关进了门里。',
    en: 'The roll call continues — the man who wrote the five hundred names was the first locked inside.',
  },
  chain_soot_bond: {
    zh: '煤球认得那位旧军需官——在一切都还完好的年月，他喂过它。',
    en: 'Soot knew the old quartermaster — he fed her, back when everything still held.',
  },
  chain_mercy_echo: {
    zh: '你的善意被亡魂记住了：谁替他们点过灯，他们就替谁守着归途。',
    en: 'Your kindness was remembered: whoever lights a lamp for them, they keep the road home.',
  },
};

/** 证物未寻获时的非剧透悬念（位置暗示，键 = VOL1_KEY_ITEMS id）。 */
const KEY_ITEM_TEASERS: Record<string, Vol1Bilingual> = {
  key_otto_bronze_key: {
    zh: '第 1 幕 · 守门的石像还攥着半截什么东西。',
    en: 'Act 01 · the gate statue still clutches half of something.',
  },
  key_wanted_poster: {
    zh: '第 1 幕 · 通缉你的那张纸，正泡在雨里等人拾起。',
    en: 'Act 01 · the paper that names you waits in the rain.',
  },
  key_nameless_ledger: {
    zh: '第 3 幕 · 殉葬坑的凿痕桌上有页撕下的名册。',
    en: 'Act 03 · a torn ledger page lies on the chiselled desk of the mass grave.',
  },
  key_synod_sealed_order: {
    zh: '第 4 幕 · 雪地废墟的灰烬里埋着一道封蜡密令。',
    en: 'Act 04 · a wax-sealed order lies buried in the snow-ruins.',
  },
  key_bloodoath_shard: {
    zh: '第 6 幕 · 血誓回廊的祭台上嵌着一件刻满名字的遗物。',
    en: 'Act 06 · an altar in the oath gallery holds a relic carved with names.',
  },
  key_darian_signet: {
    zh: '第 7 幕 · 祭台上留着一枚磨平的印戒——主人没有带走它。',
    en: 'Act 07 · a worn signet left on the altar — its owner went on without it.',
  },
};

/**
 * 汇总第一卷 4 条跨幕故事链 + 6 件主线关键证物的发现态。
 * 旗标 / 背包读取全部带旧档防御（缺字段一律视为空）。
 */
export function vol1MysteryChains(meta: MetaProgress): Vol1MysteryBoard {
  const clues = clueSet(meta);
  const owned = ownedKeyItemIds(meta);
  const cleared = new Set(vol1ClearedActs(meta));

  const chains: Vol1ChainStatus[] = VOL1_STORY_CHAINS.map((chain) => {
    const discovered = clues.has(chain.flag);
    return {
      id: chain.id,
      flag: chain.flag,
      title: { zh: chain.name.zh, en: chain.name.en },
      acts: [...chain.acts],
      discovered,
      actsVisited: chain.acts.filter((a) => cleared.has(a)).length,
      hint: discovered
        ? CHAIN_REVEALS[chain.id] ?? { zh: '这条链已经连通。', en: 'This chain is connected.' }
        : CHAIN_TEASERS[chain.id] ?? { zh: '这条链还没有声音。', en: 'This chain is still silent.' },
    };
  });

  const keyItems: Vol1KeyItemStatus[] = VOL1_KEY_ITEMS.map((item) => {
    const found = owned.has(item.id);
    const teaser = KEY_ITEM_TEASERS[item.id] ?? {
      zh: `第 ${item.actSource} 幕深处仍有主线证物未寻获。`,
      en: `Key evidence still waits deep in Act ${String(item.actSource).padStart(2, '0')}.`,
    };
    return {
      id: item.id,
      actSource: item.actSource,
      name: { zh: item.name.zh, en: item.name.en },
      found,
      hint: found ? { zh: item.desc.zh, en: item.desc.en } : teaser,
    };
  });

  return {
    chains,
    keyItems,
    chainsDiscovered: chains.filter((c) => c.discovered).length,
    keyItemsFound: keyItems.filter((k) => k.found).length,
  };
}

/* ------------------------------------------------------------------ */
/* 3) 本幕简报（仅 Act 1..10；其余一律 null —— 卷一红线）              */
/* ------------------------------------------------------------------ */

export interface Vol1ActBriefingData {
  act: number;
  /** 幕标题（ACT_BUNDLES）。 */
  actTitle: Vol1Bilingual;
  /** 地牢风格名（vol1DungeonThemes）。 */
  dungeonTitle: Vol1Bilingual;
  segment: number;
  segmentTotal: 3;
  /** 本幕 9 怪图鉴发现数（与 bestiaryKills 严格一致）。 */
  bestiary: { discovered: number; total: number };
  bossName: Vol1Bilingual;
  bossTip: Vol1Bilingual;
}

/** 本幕 Boss 一句战术提示（非剧透；键 = 幕号）。 */
const BOSS_TIPS: Record<number, Vol1Bilingual> = {
  1: {
    zh: '守卫举盾时正面刀枪不入——绕背，或引他冲撞撞墙。',
    en: 'His shielded front is invulnerable — circle behind, or bait the charge into a wall.',
  },
  2: {
    zh: '殉葬獒扑咬前会低吼蓄力——侧移一步再还手。',
    en: 'The hound howls before it lunges — sidestep once, then answer.',
  },
  3: {
    zh: '影子会在你开火时换位——盯住凿痕反光的方向。',
    en: 'The shade swaps places when you fire — watch for the chisel-glint.',
  },
  4: {
    zh: '冰矛成列直线来袭——一次横移就能整列躲开。',
    en: 'Frost lances come in straight ranks — one sidestep clears the whole line.',
  },
  5: {
    zh: '符文囚笼会持续涌出守卫——先砸笼扣，再清杂兵。',
    en: 'The rune cages keep spilling guards — break the clasps first.',
  },
  6: {
    zh: '他的盾锋冲锋撞墙会硬直——贴墙周旋就是答案。',
    en: 'His shield charge stuns him on walls — hug the walls and let him hit them.',
  },
  7: {
    zh: '环状弹幕有固定的缝隙——站在缝隙里站桩输出。',
    en: 'The ring barrage has fixed gaps — stand in one and keep firing.',
  },
  8: {
    zh: '每次挥砸落地后背甲会敞开一瞬——抓那一瞬打背。',
    en: 'After each slam the backplate opens for a breath — strike the back then.',
  },
  9: {
    zh: '三段连砸的第三段最重——把冲刺留给第三段。',
    en: "The third slam of his combo hits hardest — save the dash for it.",
  },
  10: {
    zh: '灯火会不断唤起亡魂——先灭灯，再清场。',
    en: 'The lamps keep calling the dead — snuff the lamps first, then clear.',
  },
};

/**
 * 本幕紧凑简报。`act` 不在 1..10（含卷二/卷三幕号与非法值）一律返回 null，
 * 把卷一红线锁死在函数签名层。
 */
export function vol1ActBriefing(act: number, segment: number, meta: MetaProgress): Vol1ActBriefingData | null {
  if (!Number.isInteger(act) || act < 1 || act > VOL1_ACT_TOTAL) return null;
  if (!Number.isInteger(segment) || segment < 1 || segment > VOL1_SEGMENT_TOTAL) return null;
  const bundle = ACT_BUNDLES_BY_ACT[act];
  const theme = VOL1_DUNGEON_THEMES[act];
  if (!bundle || !theme) return null;
  const mobs = VOL1_MOBS_BY_ACT[act] ?? [];
  const kills = normalizeBestiaryKills(meta?.bestiaryKills);
  const discovered = mobs.reduce((n, m) => n + ((kills[m.id] ?? 0) > 0 ? 1 : 0), 0);
  const bossName = bundle.boss?.name ?? { zh: '未知守卫', en: 'Unknown Warden' };
  const tip = BOSS_TIPS[act] ?? { zh: '保持移动，观察弹幕缝隙。', en: 'Keep moving and read the gaps.' };
  return {
    act,
    actTitle: { zh: bundle.title.zh, en: bundle.title.en },
    dungeonTitle: { zh: theme.titleZh, en: theme.titleEn },
    segment,
    segmentTotal: VOL1_SEGMENT_TOTAL,
    bestiary: { discovered, total: mobs.length },
    bossName: { zh: bossName.zh, en: bossName.en },
    bossTip: tip,
  };
}
