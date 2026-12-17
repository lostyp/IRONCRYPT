/**
 * IRONCRYPT — Main story scripts (formal text, zh + en).
 *
 * Format follows docs/STORY_AND_PROGRESSION.md §4.1. `ja` / `ko` / `es` are
 * intentionally omitted here and should fall back to `en` until the
 * localization pass adds them.
 *
 * Asset keys used in `bg` / `portrait` map to SD outputs (see docs §7):
 *   cg_prologue_mountain / cg_prologue_gate / cg_prologue_beacon / cg_prologue_ashen
 *   cg_act1_gate / cg_act2_depths / cg_act3_citadel
 *   cg_boss_warden / cg_boss_archlich / cg_boss_overlord
 *   cg_ending_hero / cg_ending_tragic / cg_ending_redemption / cg_ending_abyss
 *   portrait_cat / portrait_darian / portrait_archlich / portrait_miranda
 */

import type { LocalizedText, StoryChoice, StoryLine, StoryScript, StoryTrigger } from './types';

const NAMES = {
  cat: { zh: '煤球', en: 'Soot' },
  darian: { zh: '达里安', en: 'Darian' },
  archlich: { zh: '冰霜大巫妖', en: 'Cryo Archlich' },
  miranda: { zh: '米兰达', en: 'Miranda' },
} satisfies Record<string, LocalizedText>;

const NARRATOR = (text: LocalizedText): StoryLine => ({ side: 'narrator', text });
const L = (
  speaker: keyof typeof NAMES | undefined,
  portrait: string | undefined,
  side: 'left' | 'right' | 'center',
  text: LocalizedText,
  effect?: string,
): StoryLine => ({
  speaker: speaker || undefined,
  speakerName: speaker ? NAMES[speaker] : undefined,
  portrait,
  side,
  text,
  ...(effect ? { effect } : {}),
});

export const MAIN_SCRIPTS: Record<string, StoryScript> = {
  /* ------------------------------------------------------------------ */
  /* PROLOGUE — 灰烬的召唤                                               */
  /* ------------------------------------------------------------------ */
  prologue: {
    id: 'prologue',
    trigger: 'prologue',
    once: true,
    skippable: true,
    lines: [
      {
        side: 'center',
        bg: 'cg_prologue_mountain',
        text: {
          zh: '三千年前，人类在阿尔比斯山脉的深处，发现了一道通往「深渊」的裂缝。',
          en: 'Three thousand years ago, deep in the Albis mountains, humanity found a rift into the Abyss.',
        },
      },
      NARRATOR({
        zh: '先祖铸造了「深渊信标」，以高阶灵魂为锚，将两界之门死死锁住。',
        en: 'The ancients forged the Beacon, anchoring the Gate between worlds with a willing soul.',
      }),
      NARRATOR({
        zh: '只要信标尚存，深渊便不得踏入人间。',
        en: 'So long as the Beacon endures, the Abyss cannot cross into our world.',
      }),
      {
        side: 'center',
        bg: 'cg_prologue_gate',
        text: {
          zh: '一千年前，第五次封印衰竭。将军卡拉德献祭自己的灵魂，重铸了封印。',
          en: 'A thousand years ago, the fifth seal failed. General Kalad gave his soul to reforge it.',
        },
      },
      NARRATOR({
        zh: '他的儿子达里安，继承了守墓骑士团的誓约——永守封印，至死方休。',
        en: 'His son Darian inherited the Wardens\' oath: guard the seal until death.',
      }),
      {
        side: 'center',
        bg: 'cg_prologue_beacon',
        text: {
          zh: '三年前，封印再次衰竭。达里安向帝国道廷求援，只等来一句——「封印稳固，无需担忧」。',
          en: 'Three years ago the seal began to fail. Darian begged the Synod for aid. Their answer: "The seal is stable. Do not worry."',
        },
      },
      NARRATOR({
        zh: '从那以后，再无任何回应。而道廷的大祭司「圣眼」米兰达，正在等待信标松动的那一天。',
        en: 'Nothing came after that. And High Priestess Miranda of the Synod was waiting for the Beacon to loosen.',
      }),
      {
        side: 'center',
        bg: 'cg_prologue_ashen',
        text: {
          zh: '今夜，一名被通缉的佣兵——人们叫你「灰烬」——收到了来自铁墓的求援信号。',
          en: 'Tonight, a wanted mercenary — they call you "Ashen" — received a distress signal from the Ironcrypt.',
        },
      },
      L('cat', 'portrait_cat', 'left', {
        zh: '喵。',
        en: 'Meow.',
      }),
      NARRATOR({
        zh: '你带着黑猫「煤球」，推开了铁墓的大门。',
        en: 'With your black cat Soot at your side, you pushed open the gates of the Ironcrypt.',
      }),
    ],
  },

  /* ------------------------------------------------------------------ */
  /* ACT I — 石墓 / 皇陵入口                                             */
  /* ------------------------------------------------------------------ */
  'act1-intro': {
    id: 'act1-intro',
    trigger: 'act-intro',
    once: true,
    skippable: true,
    lines: [
      { side: 'center', bg: 'cg_act1_gate', text: { zh: '第一幕 · 石墓', en: 'ACT I · THE STONE CATACOMBS' } },
      NARRATOR({
        zh: '铁墓的大门在身后合拢，火光把影子拉得很长。',
        en: 'The Ironcrypt gates close behind you. Torchlight drags long shadows across the stone.',
      }),
      NARRATOR({
        zh: '三年前，这里还驻扎着五百名守墓骑士。如今，只剩尸体和游荡的怨灵。',
        en: 'Three years ago, five hundred Wardens stood watch here. Now only corpses and wandering wraiths remain.',
      }),
      NARRATOR({
        zh: '墙上的通缉令被火光舔舐着——「佣兵灰烬，北境屠村元凶，悬赏三千金币」。',
        en: 'A wanted poster curls in the torchlight: "Ashen the mercenary, butcher of the northern village. Reward: 3,000 gold."',
      }),
      L('cat', 'portrait_cat', 'left', {
        zh: '喵呜——',
        en: 'Mrooow—',
      }),
      NARRATOR({
        zh: '走廊深处传来金属摩擦的声音。有什么东西，正在等你们。',
        en: 'Metal scrapes somewhere down the corridor. Something is waiting for you.',
      }),
    ],
  },

  'boss-warden-intro': {
    id: 'boss-warden-intro',
    trigger: 'boss-intro',
    once: true,
    skippable: true,
    lines: [
      { side: 'center', bg: 'cg_boss_warden', text: { zh: '封印外殿 · 守门者', en: 'THE OUTER SEAL · THE GATEKEEPER' } },
      NARRATOR({
        zh: '沉重的装甲声从王座后响起。一具被深渊侵蚀的铠甲缓缓站起，剑尖拖过地面。',
        en: 'Heavy armor grinds from behind the throne. A suit of plate, corrupted by the Abyss, rises slowly and drags its blade across the stone.',
      }),
      L('darian', 'portrait_darian', 'right', {
        zh: '止步。此门之后，是封印。',
        en: 'Halt. Beyond this gate lies the Seal.',
      }),
      L('darian', 'portrait_darian', 'right', {
        zh: '……你身上有灰烬的味道。是道廷派你来的？',
        en: '...You carry the scent of ash. Did the Synod send you?',
      }),
      NARRATOR({
        zh: '他没有等你回答。剑锋抬起，铠甲之下传来压抑的低吼。',
        en: 'He gives you no time to answer. His blade lifts, and a muffled growl escapes the helm.',
      }),
      L('darian', 'portrait_darian', 'right', {
        zh: '那就让我看看——你的剑，是否配得上这个时代！',
        en: 'Then show me whether your blade is worthy of this age!',
      }),
    ],
  },

  'boss-warden-outro': {
    id: 'boss-warden-outro',
    trigger: 'boss-outro',
    once: true,
    skippable: true,
    lines: [
      NARRATOR({
        zh: '铠甲轰然跪倒。深渊的黑雾从缝隙里散去，露出一张苍白而熟悉的脸——守墓骑士团团长，「灰狼」达里安。',
        en: 'The armor crashes to its knees. Dark mist bleeds from the seams, revealing a pale, familiar face: Darian, the Grey Wolf, captain of the Wardens.',
      }),
      L('darian', 'portrait_darian', 'right', {
        zh: '……原来是你……不是道廷的人……',
        en: '...It\'s you... not one of the Synod...',
      }),
      L('darian', 'portrait_darian', 'right', {
        zh: '我的女儿……她被带去了道廷……',
        en: 'My daughter... they took her to the Synod...',
      }),
      L('darian', 'portrait_darian', 'right', {
        zh: '信标……不止是封印……米兰达……要劫持它……',
        en: 'The Beacon... is more than a seal... Miranda means to hijack it...',
      }),
      L('darian', 'portrait_darian', 'right', {
        zh: '告诉骑士团……我尽力了……',
        en: 'Tell the Wardens... I did all I could...',
      }),
      NARRATOR({
        zh: '达里安垂下了头。一枚染血的灰狼徽记从他掌心滑落，带着最后的余温。',
        en: 'Darian\'s head bows. A bloodstained wolf sigil slips from his gauntlet, still warm.',
      }),
      L('cat', 'portrait_cat', 'left', {
        zh: '……他在哭。',
        en: '...He\'s crying.',
      }),
      NARRATOR({
        zh: '你把徽记收进怀里，推开外殿尽头的铁门。寒霜，正从门后涌出。',
        en: 'You tuck the sigil away and push through the iron door at the far end. Frost pours out from beyond.',
      }),
    ],
  },

  /* ------------------------------------------------------------------ */
  /* ACT II — 霜窟 / 深坑回廊                                            */
  /* ------------------------------------------------------------------ */
  'act2-intro': {
    id: 'act2-intro',
    trigger: 'act-intro',
    once: true,
    skippable: true,
    lines: [
      { side: 'center', bg: 'cg_act2_depths', text: { zh: '第二幕 · 霜窟', en: 'ACT II · THE FROST CRYPT' } },
      NARRATOR({
        zh: '深坑回廊。寒霜从每一道石缝里渗出，水渠早已冻成幽蓝的冰。',
        en: 'The sunken galleries. Frost seeps from every crack; the old water channels are frozen to a dim blue.',
      }),
      NARRATOR({
        zh: '达里安说，信标不止是封印。那么，是谁把第一颗灵魂锚进了信标？',
        en: 'Darian said the Beacon is more than a seal. Then who anchored the very first soul into it?',
      }),
      NARRATOR({
        zh: '霜窟最深处，有什么东西在低声念着祷文。像是祈祷，又像是求救。',
        en: 'At the deepest end of the crypt, something murmurs a prayer. It sounds like worship — or a plea.',
      }),
      L('cat', 'portrait_cat', 'left', {
        zh: '喵……',
        en: 'Meow...',
      }),
      NARRATOR({
        zh: '初代锚定者的陵寝，就在前方。',
        en: 'The tomb of the first Anchor lies ahead.',
      }),
    ],
  },

  'boss-archlich-intro': {
    id: 'boss-archlich-intro',
    trigger: 'boss-intro',
    once: true,
    skippable: true,
    lines: [
      { side: 'center', bg: 'cg_boss_archlich', text: { zh: '初代陵寝 · 黎明者', en: 'THE FIRST TOMB · THE DAWNBRINGER' } },
      NARRATOR({
        zh: '冰棺里的身影睁开了眼睛。那曾是人类的第一位皇帝——「黎明者」尤里安·艾瑟尔。',
        en: 'The figure in the ice coffin opens its eyes. It was once humanity\'s first emperor: Julian Aethel, the Dawnbringer.',
      }),
      L('archlich', 'portrait_archlich', 'right', {
        zh: '又一位持火者……',
        en: 'Another fire-bearer...',
      }),
      L('archlich', 'portrait_archlich', 'right', {
        zh: '以灵魂为薪……三千年了……火还没熄。',
        en: 'Three thousand years of burning my soul as fuel... and the flame still will not die.',
      }),
      L('archlich', 'portrait_archlich', 'right', {
        zh: '来，把火……还给我。',
        en: 'Come. Give the fire... back to me.',
      }),
      NARRATOR({
        zh: '冰晶在他身周炸开。他举起的不是武器——是一截早已熄灭的灯芯。',
        en: 'Ice bursts around him. What he raises is not a weapon, but a long-extinguished wick.',
      }),
    ],
  },

  'boss-archlich-outro': {
    id: 'boss-archlich-outro',
    trigger: 'boss-outro',
    once: true,
    skippable: true,
    lines: [
      NARRATOR({
        zh: '冰棺碎裂。大巫妖的躯体化作漫天霜尘，只留下一团微弱的金色火苗，在风里摇晃。',
        en: 'The coffin shatters. The Archlich\'s body scatters into frost-dust, leaving a single fragile golden flame trembling in the wind.',
      }),
      L('archlich', 'portrait_archlich', 'right', {
        zh: '……原来……火……还会回来……',
        en: '...So... the fire... can return...',
      }),
      L('archlich', 'portrait_archlich', 'right', {
        zh: '年轻人……信标，不止是锁……也是一扇门……',
        en: 'Young one... the Beacon is not only a lock... it is also a door...',
      }),
      L('archlich', 'portrait_archlich', 'right', {
        zh: '道廷……在门后……等了三百年……',
        en: 'The Synod... has waited behind that door... for three hundred years...',
      }),
      NARRATOR({
        zh: '残魂化作一缕金焰，落在你的手背。黎明之火——仍未熄灭。',
        en: 'The remnant becomes a wisp of gold flame and settles on the back of your hand. The Dawnfire still burns.',
      }),
      NARRATOR({
        zh: '陵寝尽头，通往地底的阶梯敞开了。硫磺的气味，从下面涌上来。',
        en: 'At the far end of the tomb, stairs down to the deep open. The smell of sulfur rises from below.',
      }),
    ],
  },

  /* ------------------------------------------------------------------ */
  /* ACT III — 黑曜堡 / 封印之间                                         */
  /* ------------------------------------------------------------------ */
  'act3-intro': {
    id: 'act3-intro',
    trigger: 'act-intro',
    once: true,
    skippable: true,
    lines: [
      { side: 'center', bg: 'cg_act3_citadel', text: { zh: '第三幕 · 黑曜堡', en: 'ACT III · THE OBSIDIAN CITADEL' } },
      NARRATOR({
        zh: '黑曜堡。风里全是硫磺与灰烬的味道，道廷的符文爬满了每一面墙。',
        en: 'The Obsidian Citadel. The wind reeks of sulfur and ash; Synod runes crawl across every wall.',
      }),
      NARRATOR({
        zh: '更深处，有人在用祷词唤醒火山之下沉睡的东西。',
        en: 'Somewhere deeper, a voice is reciting prayers to wake what sleeps beneath the mountain.',
      }),
      NARRATOR({
        zh: '祭坛中央，深渊信标悬浮在幽蓝的光里，微弱地跳动着，像一颗将熄的心脏。',
        en: 'At the altar\'s center floats the Beacon, pulsing faintly in blue light like a heart about to stop.',
      }),
    ],
  },

  'beacon-choice': {
    id: 'beacon-choice',
    trigger: 'beacon-choice',
    once: true,
    skippable: false,
    lines: [
      L('cat', 'portrait_cat', 'left', {
        zh: '喵……它在害怕。',
        en: 'Meow... it\'s afraid.',
      }),
      NARRATOR({
        zh: '达里安的声音在耳边回响：『信标……不止是封印……』你伸出手，蓝光映在掌心。',
        en: 'Darian\'s voice echoes in your ears: "The Beacon... is more than a seal..." You reach out; blue light pools in your palm.',
      }),
    ],
    choice: [
      {
        id: 'take-beacon',
        text: {
          zh: '拿走信标——它是指向深渊之门的钥匙',
          en: 'Take the Beacon — it is the key to the Abyss Gate',
        },
        set: { hasBeacon: true, hasDarianBlessing: false },
      },
      {
        id: 'leave-beacon',
        text: {
          zh: '留下信标——让它维持最后一道封印',
          en: 'Leave the Beacon — let it hold the final seal',
        },
        set: { hasBeacon: false, hasDarianBlessing: true },
      },
    ],
  },

  'boss-overlord-intro': {
    id: 'boss-overlord-intro',
    trigger: 'boss-intro',
    once: true,
    skippable: true,
    lines: [
      { side: 'center', bg: 'cg_boss_overlord', text: { zh: '两界交汇点 · 绯红霸主', en: 'THE GATE BETWEEN WORLDS · THE CRIMSON OVERLORD' } },
      NARRATOR({
        zh: '祭坛之上，米兰达的紫袍与绯红的深渊之躯融在一起。她左眼仍是人，右眼已是竖瞳。',
        en: 'Above the altar, Miranda\'s violet robes merge with a crimson abyssal form. Her left eye is still human; her right is a slit pupil.',
      }),
      L('miranda', 'portrait_miranda', 'right', {
        zh: '欢迎，灰烬。你一路杀到这里，替我清掉了很多麻烦。',
        en: 'Welcome, Ashen. You carved your way here and cleared away so many of my problems.',
      }),
      L('miranda', 'portrait_miranda', 'right', {
        zh: '你以为你在守护什么？帝国早就把这里忘了。',
        en: 'What do you think you are protecting? The Empire forgot this place long ago.',
      }),
      L('miranda', 'portrait_miranda', 'right', {
        zh: '深渊不会消失——它只会换一个主人。而我，将是它唯一的主人。',
        en: 'The Abyss will not vanish — it only changes masters. And I shall be its only master.',
      }),
      NARRATOR({
        zh: '裂隙在头顶张开。整座黑曜堡都在颤抖。',
        en: 'The rift tears open overhead. The whole citadel shakes.',
      }),
    ],
  },

  'boss-overlord-outro': {
    id: 'boss-overlord-outro',
    trigger: 'boss-outro',
    once: false,
    skippable: true,
    lines: [
      NARRATOR({
        zh: '绯红的身影在光中崩解。米兰达跪倒在祭坛边，紫色的血从指尖滴落。',
        en: 'The crimson form breaks apart in the light. Miranda falls beside the altar, violet blood dripping from her fingers.',
      }),
      L('miranda', 'portrait_miranda', 'right', {
        zh: '你以为……你赢了？深渊……只是在等待……下一个裂缝……',
        en: 'You think... you\'ve won? The Abyss... is only waiting... for the next crack...',
      }),
      NARRATOR({
        zh: '祭坛崩塌，裂隙开始向内收拢。你的选择，和一路上找到的真相，将决定这里之后的故事。',
        en: 'The altar collapses and the rift begins to fold inward. Your choice — and the truth you gathered on the way — will decide what comes after.',
      }),
    ],
  },

  /* ------------------------------------------------------------------ */
  /* ENDINGS — selected by resolveEnding(flags)                         */
  /* ------------------------------------------------------------------ */
  'ending-hero': {
    id: 'ending-hero',
    trigger: 'ending',
    once: false,
    skippable: true,
    endingId: 'hero',
    lines: [
      { side: 'center', bg: 'cg_ending_hero', text: { zh: '结局 · 英雄', en: 'ENDING · THE HERO' } },
      NARRATOR({
        zh: '裂隙合拢。你带着信标走出黑曜堡，在道廷的地牢里找到了达里安的女儿。',
        en: 'The rift seals. You carry the Beacon out of the citadel and find Darian\'s daughter in a Synod cell.',
      }),
      NARRATOR({
        zh: '道廷的阴谋被公之于众。三年后，守墓骑士团重新立起了旗帜。',
        en: 'The Synod\'s plot is laid bare. Three years later, the Wardens raise their banner once more.',
      }),
      NARRATOR({
        zh: '而人们推举新的团长时，喊的是你的名字——灰烬。',
        en: 'And when they name a new captain, it is your name they call: Ashen.',
      }),
      NARRATOR({
        zh: '「深渊信标再次沉睡在人间的某个角落。灰烬的名字终于洗清了。而这一次，它有了真正的守护者。」',
        en: '"The Beacon sleeps once more in a hidden corner of the world. The name Ashen is finally clean. And this time, it has a true guardian."',
      }),
    ],
  },

  'ending-tragic': {
    id: 'ending-tragic',
    trigger: 'ending',
    once: false,
    skippable: true,
    endingId: 'tragic',
    lines: [
      { side: 'center', bg: 'cg_ending_tragic', text: { zh: '结局 · 悲剧', en: 'ENDING · THE TRAGIC' } },
      NARRATOR({
        zh: '米兰达死了。但道廷的阴谋没有完全曝光，你成了帝国通缉令上永远抹不去的名字。',
        en: 'Miranda is dead. But the Synod\'s plot is never fully exposed, and your name stays on the imperial wanted lists forever.',
      }),
      NARRATOR({
        zh: '你带着信标流亡北境。深渊暂时被封印，没有人知道下一次裂缝何时出现。',
        en: 'You flee north with the Beacon. The Abyss sleeps for now; no one knows when the next crack will open.',
      }),
      NARRATOR({
        zh: '「深渊没有消失。它只是睡着了。而那个带着信标流浪的佣兵，或许是它最后的希望……也或许是它最后的威胁。」',
        en: '"The Abyss did not vanish. It only sleeps. The mercenary who wanders with its Beacon may be its last hope — or its last threat."',
      }),
    ],
  },

  'ending-redemption': {
    id: 'ending-redemption',
    trigger: 'ending',
    once: false,
    skippable: true,
    endingId: 'redemption',
    lines: [
      { side: 'center', bg: 'cg_ending_redemption', text: { zh: '结局 · 救赎', en: 'ENDING · REDEMPTION' } },
      NARRATOR({
        zh: '信标留在封印之间。达里安的魂魄在最后时刻赶到，以自己的灵魂稳住了逸散的封印能量。',
        en: 'The Beacon remained in the seal chamber. At the final moment Darian\'s spirit arrived and gave itself to steady the leaking seal.',
      }),
      NARRATOR({
        zh: '裂隙缓缓闭合。他的身躯化作守墓骑士团新的传说，皇陵入口立起一座空冢。',
        en: 'The rift closes slowly. His body becomes a new legend of the Wardens, and an empty tomb rises at the crypt gate.',
      }),
      NARRATOR({
        zh: '你离开了铁墓，没有带走任何东西。三年后，帝国否认了道廷的存在，没有人知道真相，也没有人感谢你。',
        en: 'You leave the crypt with nothing. Three years later the Empire denies the Synod ever existed; no one knows the truth, and no one thanks you.',
      }),
      NARRATOR({
        zh: '但达里安的女儿知道。「有些英雄不需要纪念碑。他们的名字刻在活人的心里。」',
        en: 'But Darian\'s daughter knows. "Some heroes need no monument. Their names are carved in the hearts of the living."',
      }),
    ],
  },

  'ending-abyss': {
    id: 'ending-abyss',
    trigger: 'ending',
    once: false,
    skippable: true,
    endingId: 'abyss',
    lines: [
      { side: 'center', bg: 'cg_ending_abyss', text: { zh: '隐藏结局 · 深渊', en: 'HIDDEN ENDING · THE ABYSS' } },
      NARRATOR({
        zh: '你握着信标，站在塌陷的深渊之门中央。你忽然明白——它从来不只是用来封印的。',
        en: 'You stand in the collapsing Gate, the Beacon in your hand. You understand at last: it was never only meant to seal.',
      }),
      NARRATOR({
        zh: '深渊没有消失。它找到了一个新的主人。',
        en: 'The Abyss did not vanish. It found a new master.',
      }),
      NARRATOR({
        zh: '煤球伏在你脚边，金色的眼睛在黑暗里一眨不眨。从今夜起，两界之间再无边界。',
        en: 'Soot crouches at your feet, golden eyes unblinking in the dark. From tonight, there is no border between worlds.',
      }),
    ],
  },

  /* ------------------------------------------------------------------ */
  /* HUB INTERLUDES — after each main boss                              */
  /* ------------------------------------------------------------------ */
  'hub-interlude-1': {
    id: 'hub-interlude-1',
    trigger: 'hub-interlude',
    once: true,
    skippable: true,
    lines: [
      NARRATOR({
        zh: '回到圣所，铁砧在达里安的徽记靠近时低低震动，炉火重新亮起。',
        en: 'Back in the Sanctuary, the Anvil hums as Darian\'s sigil draws near and the forge fires relight.',
      }),
      L('cat', 'portrait_cat', 'left', {
        zh: '喵。下面还有很长的路。',
        en: 'Meow. A long way still below.',
      }),
    ],
  },

  'hub-interlude-2': {
    id: 'hub-interlude-2',
    trigger: 'hub-interlude',
    once: true,
    skippable: true,
    lines: [
      NARRATOR({
        zh: '黎明之火落在军械库的旧剑上，锈迹一片片剥落。架上的武器仿佛在回应你。',
        en: 'The Dawnfire falls on an old blade in the Armory; rust peels away. The weapons seem to answer you.',
      }),
      NARRATOR({
        zh: '守墓亡魂的低语在圣所穹顶回荡：黑曜堡的门，已经开了。',
        en: 'The whisper of Warden wraiths drifts through the Sanctuary vault: the Obsidian Citadel lies open.',
      }),
    ],
  },

  'hub-interlude-3': {
    id: 'hub-interlude-3',
    trigger: 'hub-interlude',
    once: true,
    skippable: true,
    lines: [
      NARRATOR({
        zh: '圣所安静下来。信标的光在铁砧上方缓缓旋转，像一颗重新开始跳动的心。',
        en: 'The Sanctuary falls quiet. Light from the Beacon circles slowly above the Anvil, like a heart beating again.',
      }),
      L('cat', 'portrait_cat', 'left', {
        zh: '喵。辛苦了，灰烬。',
        en: 'Meow. You did well, Ashen.',
      }),
    ],
  },
};
