/**
 * IRONCRYPT — Archive fragments & Codex texts (zh + en).
 *
 * Fragments F1..F6 are collected across the 9 floors (see
 * docs/STORY_AND_PROGRESSION.md §3.2). Unlock thresholds:
 *   fragments >= 4  → chronicle (编年史)
 *   fragments >= 5  → bestiary (深渊生物图鉴)
 *   fragments === 6 → miranda's private journal (米兰达私人日志)
 */

import type { LocalizedText } from './types';

export type FragmentId = 'F1' | 'F2' | 'F3' | 'F4' | 'F5' | 'F6';

export interface FragmentDef {
  id: FragmentId;
  floor: string;
  title: LocalizedText;
  body: LocalizedText;
}

export const FRAGMENTS: FragmentDef[] = [
  {
    id: 'F1',
    floor: '1-1',
    title: { zh: '通缉令：佣兵灰烬', en: 'Wanted Poster: Ashen the Mercenary' },
    body: {
      zh: '「佣兵灰烬，北境屠村元凶，悬赏三千金币。」纸张已经发黄，角落却新盖着道廷的朱红印章。落款日期是三年前——正是守墓骑士团最后一次收到帝国回信的那一年。',
      en: '"Ashen the mercenary, butcher of the northern village. Reward: 3,000 gold." The paper has yellowed, yet a fresh Synod seal sits in the corner. Dated three years ago — the very year the Wardens last heard from the Empire.',
    },
  },
  {
    id: 'F2',
    floor: '1-3',
    title: { zh: '信标重铸计划（残页）', en: 'Beacon Reforging Plan (torn page)' },
    body: {
      zh: '「……旧锚定灵魂衰竭之后，信标可被重新锚定。新任锚定者不必自愿——只要在仪式中抹去其姓名，灵魂便无法抗拒……」纸页边缘有烧灼的痕迹和半枚道廷圣徽。',
      en: '"...Once the old anchor fails, the Beacon can be re-anchored. The new anchor need not consent — once their name is struck from the rite, the soul cannot resist..." The page edge is scorched, stamped with half a Synod sigil.',
    },
  },
  {
    id: 'F3',
    floor: '2-1',
    title: { zh: '达里安致皇帝的亲笔信', en: 'Darian\'s Letter to the Emperor' },
    body: {
      zh: '「陛下：封印将倾，臣三次求援，皆得『稳固』二字。臣不知此信能否抵达，但若北境失守，非战之罪。」信纸没有寄出的戳记；背面是达里安的手迹：「援军不会来了。我们只能靠自己。」',
      en: '"Your Majesty: the seal is failing. Three times I begged for aid, and three times the answer was \'stable\'. I do not know if this letter will arrive, but if the north falls, it was not for want of fighting." It was never posted; on the back, Darian\'s hand: "No reinforcements are coming. We stand alone."',
    },
  },
  {
    id: 'F4',
    floor: '2-2',
    title: { zh: '道廷密令：净化骑士团', en: 'Synod Secret Order: The Purifiers' },
    body: {
      zh: '「着净化骑士团即刻潜入皇陵，接管封印之间，不得惊动守墓骑士团。信标不得损毁，须完整带回道廷。违令者，以异端论处。」落款只有一枚眼形印玺——圣眼米兰达。',
      en: '"The Purifiers shall enter the Imperial Crypt at once and secure the Seal Chamber without alerting the Wardens. The Beacon is not to be harmed; bring it whole to the Synod. Disobedience is heresy." Signed with a single eye-shaped seal: Miranda.',
    },
  },
  {
    id: 'F5',
    floor: '3-1',
    title: { zh: '信标劫持计划', en: 'The Beacon Hijacking Plan' },
    body: {
      zh: '米兰达亲笔：「信标既是锁，也是门。毁去旧锚，以新锚代之，两界之门将永开，而门钥握于一人之手。」计划末尾写着：「若事败，则令深渊之火焚尽此身——我将与门同在。」',
      en: 'In Miranda\'s own hand: "The Beacon is both lock and door. Destroy the old anchor, seat a new one, and the Gate stands open forever with its key in one hand." At the end: "Should it fail, let abyssal fire consume this flesh — I shall abide with the Gate."',
    },
  },
  {
    id: 'F6',
    floor: '3-2',
    title: { zh: '达里安之女的囚禁地址', en: 'Where Darian\'s Daughter Is Held' },
    body: {
      zh: '一张被反复折叠的便条：「道廷地牢丙字七号，看守三日一换。她左腕有一只灰狼镯，是团长留给她的。」字迹潦草，像是塞进囚室砖缝里的最后一封家书。',
      en: 'A note folded many times: "Synod cells, Block C, No. 7. Guards rotate every three days. She wears a grey wolf bracelet on her left wrist — her father\'s last gift." Scrawled as if pushed into a brick gap.',
    },
  },
];

export const FRAGMENT_BY_ID: Record<FragmentId, FragmentDef> = FRAGMENTS.reduce(
  (acc, f) => {
    acc[f.id] = f;
    return acc;
  },
  {} as Record<FragmentId, FragmentDef>,
);

/* ---------------------------------------------------------------------- */
/* CODEX                                                                   */
/* ---------------------------------------------------------------------- */

export interface CodexEntry {
  id: string;
  title: LocalizedText;
  body: LocalizedText;
  /** Requirement hint shown while locked. */
  hint?: LocalizedText;
}

export const CODEX_WORLDVIEW: CodexEntry[] = [
  {
    id: 'world-abyss',
    title: { zh: '深渊与两界之门', en: 'The Abyss and the Gate' },
    body: {
      zh: '深渊是与人间平行、以混沌为食的恶魔维度。两界之间有一道天然裂缝「深渊之门」，位于阿尔比斯山脉深处。若门洞开，恶魔可不受限制地涌入人间。史书记载过七次大规模入侵。',
      en: 'The Abyss is a demonic dimension parallel to our world, feeding on chaos. A natural rift, the Gate, lies deep in the Albis mountains. If it opens fully, demons pour through without limit. Histories record seven great invasions.',
    },
  },
  {
    id: 'world-beacon',
    title: { zh: '深渊信标', en: 'The Abyss Beacon' },
    body: {
      zh: '三千年前帝国铸造的神器，黑曜石立方体，约一腕尺高，六面刻有封印符文。它持续吸收一个自愿献祭的高阶灵魂，将其转化为封印能量。只要信标完好、锚定灵魂未耗尽，封印便坚不可摧。',
      en: 'A black obsidian cube forged three thousand years ago, a cubit tall, runes carved on six faces. It endlessly consumes a willing high soul, turning it into sealing power. While the Beacon stands and the anchor endures, the seal holds.',
    },
  },
  {
    id: 'world-wardens',
    title: { zh: '守墓骑士团', en: 'The Wardens of the Seal' },
    body: {
      zh: '帝国第122任皇帝于八百年前建立，驻守灰石堡，职责是守护皇陵、监视封印、镇压渗透的恶魔。鼎盛时三千人；如今补给断绝，名存实亡。团长「灰狼」达里安仍在坚守。',
      en: 'Founded eight hundred years ago by the 122nd emperor, garrisoned at Greywall Keep, sworn to guard the crypt, watch the seal and repel infiltrating demons. Three thousand strong at their height; now unfed and forgotten. Captain Darian, the Grey Wolf, still holds the watch.',
    },
  },
  {
    id: 'world-synod',
    title: { zh: '道廷与圣眼米兰达', en: 'The Synod and Miranda' },
    body: {
      zh: '道廷是帝国的精神权威，由大祭司「圣眼」米兰达掌控。她发现了信标的另一重秘密：信标不只是封印，也是召唤与通道的媒介。她想要的是统治，而非毁灭。',
      en: 'The Synod is the Empire\'s spiritual authority, ruled by High Priestess Miranda, the Holy Eye. She uncovered the Beacon\'s second secret: it is not only a seal but a vessel for summoning and passage. She wants dominion, not ruin.',
    },
  },
];

export const CODEX_CHRONICLE: CodexEntry[] = [
  {
    id: 'chron-1',
    title: { zh: '第一次封印：黎明者', en: 'The First Seal: The Dawnbringer' },
    body: {
      zh: '开国皇帝尤里安·艾瑟尔以自己的灵魂为锚，完成了第一次封印。他曾说：「若火必须熄灭，就让它在门内熄灭。」',
      en: 'First Emperor Julian Aethel anchored the first seal with his own soul. He said: "If the fire must die, let it die inside the gate."',
    },
  },
  {
    id: 'chron-2',
    title: { zh: '第五次重铸：血眼卡拉德', en: 'The Fifth Reforging: Kalad' },
    body: {
      zh: '一千年前，第五次封印衰竭。将军「血眼」卡拉德击退入侵后，献祭灵魂重铸封印。他的儿子达里安成年后加入守墓骑士团，最终成为团长。',
      en: 'A thousand years ago the fifth seal failed. General Kalad, the Bloody-Eyed, drove back the invasion and gave his soul to reforge the seal. His son Darian joined the Wardens and became their captain.',
    },
  },
  {
    id: 'chron-3',
    title: { zh: '三年前的求援', en: 'The Plea Three Years Ago' },
    body: {
      zh: '封印首次出现衰竭迹象。达里安向道廷报告，请求增援与重铸。道廷回复「封印稳固，无需担忧」，此后音讯全无。',
      en: 'The seal first showed signs of failure. Darian reported it and asked for aid and a reforging. The Synod replied "the seal is stable, do not worry", then went silent.',
    },
  },
  {
    id: 'chron-4',
    title: { zh: '七次入侵编年', en: 'Chronicle of Seven Invasions' },
    body: {
      zh: '第一至第三次入侵焚毁了北境三座旧城；第四次后帝国迁都；第五次由卡拉德终结；第六、七次规模较小，均由守墓骑士团独立镇压。每一次，都被记作「封印稳固」。',
      en: 'The first three invasions burned three old northern cities; after the fourth the Empire moved its capital; the fifth ended with Kalad. The sixth and seventh were smaller, put down by the Wardens alone. Each time, the official record read "the seal is stable".',
    },
  },
  {
    id: 'chron-5',
    title: { zh: '初代锚定者的结局', en: 'Fate of the First Anchor' },
    body: {
      zh: '野史记载，尤里安并未真正死去——他的灵魂在信标中燃烧了三千年，直到被某种力量拖入霜窟，成为守着旧日记忆的「大巫妖」。',
      en: 'Apocrypha claims Julian never truly died — his soul burned in the Beacon for three thousand years, until something dragged it into the frost crypt, where it became the Archlich guarding old memories.',
    },
  },
  {
    id: 'chron-6',
    title: { zh: '净化骑士团', en: 'The Purifiers' },
    body: {
      zh: '道廷的秘密武装，名义上清剿异端。三年前一支净化骑士团潜入皇陵后再无音讯——他们带走了信标的秘密，也带走了达里安的女儿。',
      en: 'The Synod\'s secret soldiery, nominally hunters of heresy. Three years ago a unit entered the crypt and vanished — carrying the Beacon\'s secret, and Darian\'s daughter.',
    },
  },
];

export const CODEX_BESTIARY: CodexEntry[] = [
  { id: 'best-goblin_grunt', title: { zh: '哥布林步卒', en: 'Goblin Grunt' }, body: { zh: '深渊能量涌入后最先变异的低阶魔物，成群结队，悍不畏死。', en: 'Low-tier fiends twisted first by abyssal energy; they swarm in packs and know no fear.' } },
  { id: 'best-goblin_marksman', title: { zh: '哥布林弩手', en: 'Goblin Marksman' }, body: { zh: '会先以红色镭射线锁定目标再射击，看到红线时横向闪避。', en: 'Locks a crimson sight line before firing. Sidestep when the line appears.' } },
  { id: 'best-bone_knight', title: { zh: '骸骨骑士', en: 'Bone Knight' }, body: { zh: '守墓骑士的遗骸被深渊重新驱动，冲锋前会有短暂蓄力。', en: 'Wardens\' remains reanimated by the Abyss; it rears back briefly before a charge.' } },
  { id: 'best-flame_imp', title: { zh: '焰魔', en: 'Flame Imp' }, body: { zh: '扇形喷吐三枚火球，近身缠斗时威胁最大。', en: 'Spits three fireballs in a fan; most dangerous at close range.' } },
  { id: 'best-frost_mage', title: { zh: '霜法师', en: 'Frost Mage' }, body: { zh: '以自身为圆心释放环形冰环，留出缺口以便穿过去。', en: 'Releases a ring of ice around itself; slip through the gap.' } },
  { id: 'best-cursed_turret', title: { zh: '诅咒炮塔', en: 'Cursed Turret' }, body: { zh: '固定炮塔，四向旋转点射，利用掩体拆掉它。', en: 'A fixed turret firing in rotating four-way bursts; break line of sight.' } },
  { id: 'best-slime_bomber', title: { zh: '爆裂史莱姆', en: 'Slime Bomber' }, body: { zh: '靠近后会膨胀自爆，优先远程击破。', en: 'Swells and explodes when close; kill it at range.' } },
  { id: 'best-citadel_heavy', title: { zh: '黑曜重卫', en: 'Citadel Heavy' }, body: { zh: '重甲五连扇形弹幕，行动缓慢但压迫感强。', en: 'Heavy armor, five-shot fan barrages; slow but relentless.' } },
  { id: 'best-boss_warden', title: { zh: '钢铁守望者', en: 'The Iron Warden' }, body: { zh: '守墓骑士团团长达里安，被深渊侵蚀后与铠甲融为一体。击败后掉落霜寒长枪。', en: 'Captain Darian, fused with his armor after abyssal corruption. Drops the Frost Lance when defeated.' } },
  { id: 'best-boss_archlich', title: { zh: '冰霜大巫妖', en: 'Cryo Archlich' }, body: { zh: '初代锚定者尤里安的残魂，被三千年的献祭磨去了人形。击败后掉落电弧磁轨炮。', en: 'The remnant of first Anchor Julian, worn shapeless by three millennia of sacrifice. Drops the Arc Railgun.' } },
  { id: 'best-boss_overlord', title: { zh: '绯红霸主', en: 'The Crimson Overlord' }, body: { zh: '米兰达以自身为祭与深渊领主融合的形态，镇守两界交汇点。击败后掉落破日法杖。', en: 'Miranda fused with the Abyssal Lord in her final offering, guarding the Gate between worlds. Drops the Sunbreaker Staff.' } },
  { id: 'best-cat', title: { zh: '黑猫「煤球」', en: 'Soot, the Black Cat' }, body: { zh: '从信标裂隙里走出来的黑猫，额前有一撮灰毛。它似乎能听见信标的声音。', en: 'A black cat that stepped out of a Beacon rift, with a tuft of grey on its brow. It seems able to hear the Beacon.' } },
];

export const CODEX_MIRANDA_LOG: CodexEntry = {
  id: 'miranda-journal',
  title: { zh: '米兰达私人日志', en: 'Miranda\'s Private Journal' },
  body: {
    zh: '「道廷说深渊是罪，是污秽，是必须封死的伤口。可他们从未问过——伤口的那一边是什么。我去看过。那里没有神，只有力量。而力量，只认主人。」\n\n「信标不是锁。它是一扇门，只是三千年来没人敢把它推开。等我推开它，帝国就不需要一个皇帝了。」\n\n「如果有一天我失败了——不要为我立碑。让深渊记住我的名字就够了。」',
    en: '"The Synod calls the Abyss sin, filth, a wound to be stitched shut. They never asked what lies on the other side. I looked. There is no god there — only power. And power only acknowledges a master."\n\n"The Beacon is no lock. It is a door no one has dared open in three thousand years. When I open it, the Empire will need no emperor."\n\n"If I fail — raise no stone for me. Let the Abyss remember my name. That will be enough."',
  },
};

export const CODEX_META = {
  fragmentThresholds: { chronicle: 4, bestiary: 5, mirandaLog: 6 },
};
