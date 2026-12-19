import type { LocalizedText } from '../types';
import type { ActBundle, CutsceneBeat } from './types';

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  miranda: { zh: '米兰达', en: 'Miranda' },
  evangel: { zh: '福音骑士长', en: 'Evangel Captain' },
  aria: { zh: '艾莉娅', en: 'Aria' },
} satisfies Record<string, LocalizedText>;

const line = (
  speaker: keyof typeof N | undefined,
  side: 'left' | 'right' | 'center' | 'narrator',
  text: LocalizedText,
  portrait?: string,
  effect?: string,
): CutsceneBeat => ({
  kind: 'line',
  ...(speaker ? { speakerId: speaker, speakerName: N[speaker] } : {}),
  ...(portrait ? { portrait } : {}),
  side,
  text,
  ...(effect ? { effect } : {}),
});

export const ACT28: ActBundle = {
  act: 28,
  volume: 'citadel',
  title: { zh: '米兰达的福音', en: 'Miranda\'s Gospel' },
  boss: { id: 'boss_act28_evangel', name: N.evangel, kind: 'mid' },

  intro: {
    id: 'act28_intro',
    act: 28,
    trigger: 'act_intro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act28_open', holdMs: 2800, kenBurns: 'in', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '黑曜堡的最高处是道廷圣座。巨大的彩窗早已碎尽，只剩下空窗框，把红月框成一枚悬在城市上方的印章。',
          en: 'At the Citadel\'s summit stands the Holy Seat. Its great stained glass is long gone, leaving bare frames that cast the red moon as a seal hanging over the city.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '米兰达立于圣座之前。半边身体仍是人的锁骨与微笑，另一半已经和深渊之影融在一起，影子的边缘还在缓缓滴落。',
          en: 'Miranda stands before the Seat. Half her body is still human collarbone and a smile; the other half has melted into abyssal shadow, its edge still slowly dripping.',
        },
        effect: 'flash',
      },
      line(
        'miranda',
        'center',
        {
          zh: '「你接了那把椅子，还是推开了？都不打紧。——灰烬，我从来不是要坐那个座位。我是要把门开得够大，让门两边的人都不必再跪。」',
          en: '\"Did you take that chair, or push it away? It makes no matter. — Ash, I never wanted the seat. I wanted the gate opened wide enough that no one on either side need kneel again.\"',
        },
      ),
      line(
        'ash',
        'right',
        {
          zh: '「所以你烧了三座城的活人，拿他们去垫那个『不必再跪』的门槛。」',
          en: '\"So you burned the living of three cities and used them to prop up that threshold of no longer kneeling.\"',
        },
      ),
      line(
        'miranda',
        'center',
        {
          zh: '「我数过每一张脸。可你脚下那条路，也踩过不止一具尸。我们只差一件事——我承认了，你还没有。」',
          en: '\"I counted every face. Yet the road under your boots has trodden more than one body. We differ in one thing only: I admit it, and you do not yet.\"',
        },
      ),
      line(
        'soot',
        'left',
        {
          zh: '（煤球挡在你与圣座之间，背毛高高竖着。它抬头看着那半边影子，第一次没有发出声音。）',
          en: '(Soot plants itself between you and the Seat, hackles high. It looks up at that half-shadow, and for the first time makes no sound.)',
        },
        'portrait_cat',
      ),
      line(
        'miranda',
        'center',
        {
          zh: '「福音骑士长，替圣座把最后一道门看住。灰烬，等你跨过你的『守墓人』，我们再在交汇点把话说完。」',
          en: '\"Evangel Captain, keep the last gate for the Seat. Ash, when you have crossed your own grave-keeper, let us finish this at the meeting point.\"',
        },
      ),
      { kind: 'fade', to: 'black', ms: 450 },
    ],
  },

  events: [
    {
      id: 'act28_ev01',
      act: 28,
      title: { zh: '圣座的回廊', en: 'The Seat\'s Cloister' },
      lines: [
        {
          zh: '圣座的回廊里空无一人，两壁却排满了玻璃罩。每一个罩子里都放着一件旧物：一枚徽记、半截灯芯、一顶烧焦的冠。',
          en: 'The Seat\'s cloister is empty of people, yet both walls are lined with glass cases. In each rests a relic: a sigil, half a lamp-wick, a scorched crown.',
        },
        {
          zh: '最里面一只罩子空着，底下压着一张卡片：「留给最后一个守门人。若他愿意，可把名字留这儿。——米」',
          en: 'The innermost case is empty, a card beneath it: \"For the last gatekeeper. If he is willing, he may leave his name here. —M\"',
        },
      ],
      choices: [
        {
          id: 'read',
          text: { zh: '把每一张卡片上的字读完', en: 'Read every card to the end' },
          outcome: {
            zh: '四十九张卡片，四十九段墓志。最后一张背面写着：「米兰达也曾经数过每一张脸。」',
            en: 'Forty-nine cards, forty-nine epitaphs. On the last card\'s back: \"Miranda once counted every face too.\"',
          },
          effect: 'clue',
          set: { clue_act28_miranda_old: true },
        },
        {
          id: 'keep',
          text: { zh: '把空罩下的卡片收进怀里', en: 'Keep the empty case\'s card' },
          outcome: {
            zh: '卡片很薄。那一个字「米」，写得比别处都轻。',
            en: 'The card is thin. The single letter \"M\" is written lighter than anywhere else.',
          },
          effect: 'buff-shield',
        },
        {
          id: 'pray',
          text: { zh: '在空罩前静立片刻', en: 'Stand a moment before the empty case' },
          outcome: {
            zh: '你想起艾莉娅在囚室里说的那句话：「活着出去，才有力气说别人想听的话。」',
            en: 'You remember Aria\'s words in the cell: \"Only by living out do we have the strength to say what people need to hear.\"',
          },
          effect: 'heal-small',
        },
      ],
    },
    {
      id: 'act28_ev02',
      act: 28,
      title: { zh: '最后的劝诱', en: 'The Last Temptation' },
      lines: [
        {
          zh: '通往圣座高台的阶梯前，米兰达的声音从四面八方落下来，比在信标之间时更近，也更疲惫。',
          en: 'Before the stairs to the high dais, Miranda\'s voice falls from every side — closer than in the Beacon\'s chamber, and wearier.',
        },
        {
          zh: '「最后问你一次，灰烬。把信标给我，我开我的门，你守你的碑。你的名字会留在两界的每一盏灯里。……否则，你就得从我的骨灰上走过去。」',
          en: '\"One last time, Ash. Give me the Beacon. I open my gate, you keep your steles. Your name will dwell in every lamp of two worlds. ...Otherwise you must walk over my ashes.\"',
        },
      ],
      choices: [
        {
          id: 'refuse',
          text: { zh: '「门开得再大，也不该拿活人做门槛。」', en: '\"However wide the gate, it should never be thresholded with the living.\"' },
          outcome: {
            zh: '回廊里静了一瞬。米兰达笑了一声，带着一点你听不懂的怅然：「……我也曾经这么说过。」',
            en: 'The cloister is still for an instant. Miranda gives a short laugh, touched with a regret you cannot read: \"...I once said that too.\"',
          },
          effect: 'buff-damage',
          set: { clue_act28_refused: true },
        },
        {
          id: 'mock',
          text: { zh: '「说了半天，你只是怕门后没人记得你的名字。」', en: '\"All this talk — you only fear that no one behind the gate will remember your name.\"' },
          outcome: {
            zh: '四面八方的声音全都停了。过了很久，米兰达才轻声说：「……你倒真会挑地方扎。」',
            en: 'Every voice around you stops. A long while later Miranda says softly: \"...You do know where to put the blade.\"',
          },
          effect: 'buff-shield',
          set: { clue_act28_mocked: true },
        },
        {
          id: 'silent',
          text: { zh: '不答，只把枪往阶上提了一步', en: 'Say nothing, only lift your weapon one step up the stair' },
          outcome: {
            zh: '阶梯两侧的灯火一齐朝你压了压，又把路让开。',
            en: 'The lamps along the stair lean toward you at once, then give way.',
          },
          effect: 'clue',
          set: { clue_act28_silent: true },
        },
      ],
    },
  ],

  bossIntro: {
    id: 'act28_boss_intro',
    act: 28,
    trigger: 'boss_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act28_open', holdMs: 1600, kenBurns: 'in', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '圣座高台上，福音骑士长将剑与盾往石面上一磕。圣火沿着盾缘腾起，火光竟是干净的白色。',
          en: 'On the high dais, the Evangel Captain knocks sword and shield on the stone. Holy fire leaps up along the shield\'s rim — clean, white fire.',
        },
        effect: 'shake',
      },
      line(
        'evangel',
        'center',
        {
          zh: '「我守这道门守了二十年。谁要过去，先问我这面盾。」',
          en: '\"I have kept this gate twenty years. Who would pass must first ask this shield of mine.\"',
        },
      ),
      line(
        'miranda',
        'center',
        {
          zh: '「他是圣座最后一块没碎的砖。灰烬，别让我等太久。」',
          en: '\"He is the last unbroken brick of the Seat. Ash, do not keep me waiting long.\"',
        },
      ),
      line(
        'ash',
        'right',
        {
          zh: '「放心。我等你的时间，比这二十年长得多。」',
          en: '\"Fear not. I have waited for you far longer than twenty years.\"',
        },
      ),
    ],
  },

  bossOutro: {
    id: 'act28_boss_outro',
    act: 28,
    trigger: 'boss_outro',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '福音骑士长的盾从正中裂成两半，圣火像被风吹灭的烛。他跪下去，把剑横放在膝上，挺直了脊背。',
          en: 'The Evangel Captain\'s shield splits down the middle and the holy fire dies like a candle in a gust. He kneels, lays his sword across his knees, and straightens his back.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '「……门，守不住了。米兰达大人，我已尽力。——灰烬，圣座要塌了，她下去了。」',
          en: '\"...The gate is lost. Lady Miranda, I did all I could. — Ash, the Seat is falling. She has gone down.\"',
        },
        effect: 'flash',
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '圣座的彩窗框一根接一根弯折，碎片往底下深不见底的裂隙落去。米兰达的身影像一滴坠入水面的墨，直直落入黑曜堡最深处。',
          en: 'The Seat\'s window frames bend one after another, shards falling into the bottomless rift below. Miranda\'s figure drops like ink into water, straight into the deepest dark of the Citadel.',
        },
      },
      line(
        'aria',
        'left',
        {
          zh: '（艾莉娅在远处的墓道口停下，双手合在胸前，低声念起父亲教给她的那段旧祷文。）',
          en: '(Aria halts at the far crypt-gate, hands folded at her breast, and softly recites the old litany her father taught her.)',
        },
        'portrait_aria',
      ),
      line(
        'soot',
        'left',
        {
          zh: '（煤球朝脚下的裂隙嗅了嗅，胡须被从下面涌上来的热风掀得向后。）',
          en: '(Soot sniffs at the rift beneath your feet, whiskers blown back by hot wind rising from below.)',
        },
        'portrait_cat',
      ),
    ],
  },

  outro: {
    id: 'act28_outro',
    act: 28,
    trigger: 'act_outro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act28_open', holdMs: 2400, kenBurns: 'out', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '圣座在你的脚下塌尽。尘埃落定后，整座黑曜堡的地脉都在朝一个方向震，像两颗心跳在同一个胸腔里慢慢对齐。',
          en: 'The Seat collapses entirely under your feet. When the dust settles, the whole Citadel\'s ley-lines shake in one direction, like two heartbeats slowly aligning in one chest.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '【Act 29 两界交汇点 · 入口已开启】',
          en: '[Act 29 Where Worlds Meet — entry opened]',
        },
        effect: 'flash',
      },
      line(
        'ash',
        'right',
        {
          zh: '「黑曜堡最深的地方。米兰达，你选了那里的最后一扇门——那我就在那儿把门关上，或者把话说完。」',
          en: '\"The deepest place of the Citadel. Miranda, you chose that last door — so I will shut it there, or finish this talking.\"',
        },
      ),
      { kind: 'fade', to: 'black', ms: 500 },
    ],
    next: 'act29_intro',
  },
};
