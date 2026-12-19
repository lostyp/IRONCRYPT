import type { LocalizedText } from '../types';
import type { ActBundle, CutsceneBeat } from './types';

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  miranda: { zh: '绯红霸主·米兰达', en: 'Miranda, the Crimson Overlord' },
  overlord: { zh: '深渊领主', en: 'The Abyssal Lord' },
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

export const ACT29: ActBundle = {
  act: 29,
  volume: 'citadel',
  title: { zh: '两界交汇点', en: 'Where Worlds Meet' },
  boss: { id: 'boss_overlord', name: N.miranda, kind: 'large' },

  intro: {
    id: 'act29_intro',
    act: 29,
    trigger: 'act_intro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_boss_overlord', holdMs: 2800, kenBurns: 'in', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '黑曜堡的最深处不是地牢，是一片没有上下的空。蓝色的光与绯红的光在这里对冲，交汇成一个巨大的漩涡。',
          en: 'The deepest place of the Citadel is no dungeon but an emptiness with no up or down. Blue light and crimson light clash here, meeting in a vast vortex.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '漩涡正中，米兰达张开双臂。一道深渊领主的影子从她背后合拢过来，与她半边早已溶解的身体拼成一具完整而陌生的轮廓。',
          en: 'At the vortex\'s heart Miranda spreads her arms. The shadow of an Abyssal Lord folds over her from behind, joining the half of her already dissolved into one whole, unfamiliar outline.',
        },
        effect: 'flash',
      },
      line(
        'miranda',
        'center',
        {
          zh: '「灰烬，你来了。你看，我没有变成别的东西——我只是终于把自己和这扇门，放到了一起。」',
          en: '\"Ash, you came. See, I have not become anything else — I have only at last set myself and this gate together.\"',
        },
      ),
      line(
        'overlord',
        'center',
        {
          zh: '「两界交汇之处，当有一位主人。门开之后，记得是谁替你们推开它的。」',
          en: '\"Where two worlds meet, there should be a master. When the gate opens, remember who pushed it wide for you.\"',
        },
      ),
      line(
        'ash',
        'right',
        {
          zh: '「门不是让谁成主的。它只是一扇门——而今晚，我来把它关上。」',
          en: '\"A gate is not for making anyone master. It is only a gate — and tonight I have come to shut it.\"',
        },
      ),
      line(
        'soot',
        'left',
        {
          zh: '（煤球踏在虚空中，金色的瞳孔映着两色光。它没有退，也没有叫。）',
          en: '(Soot steps on the void, golden pupils mirroring both lights. It neither retreats nor cries out.)',
        },
        'portrait_cat',
      ),
      { kind: 'fade', to: 'black', ms: 450 },
    ],
  },

  events: [
    {
      id: 'act29_ev01',
      act: 29,
      title: { zh: '交汇点的回声', en: 'Echoes at the Convergence' },
      lines: [
        {
          zh: '交汇点的边缘立着四道虚影，像是从门的两侧被挤出来的过去：一位披旗的骑士，一位举灯的老人，一个念祷文的孩子，还有一道无名无面的影。',
          en: 'At the convergence\'s rim stand four phantoms, as if squeezed out from both sides of the gate: a banner-cloaked knight, an old man holding a lamp, a child reciting a litany, and a nameless faceless shade.',
        },
        {
          zh: '它们不说话，只各自低头看了看脚下的路，然后把路让开——每一条路，都通向同一个地方。',
          en: 'They say nothing; each merely looks down at the road underfoot, then gives way — and every road leads to the same place.',
        },
      ],
      choices: [
        {
          id: 'bow',
          text: { zh: '朝四道虚影一一行礼', en: 'Bow to each of the four in turn' },
          outcome: {
            zh: '你的腰弯下去四次。最后一道无名无面的影，在你起身时，轻轻朝你点了点头。',
            en: 'You bow four times. As you rise from the last, the nameless faceless shade inclines its head slightly.',
          },
          effect: 'buff-shield',
          set: { clue_act29_four_shades: true },
        },
        {
          id: 'remember',
          text: { zh: '把每一道虚影的模样记在心里', en: 'Fix each phantom\'s likeness in your mind' },
          outcome: {
            zh: '骑士是达里安，举灯的是尤里安，孩子的祷文是艾莉娅的声音。至于最后一道——你选择不去看清它的脸。',
            en: 'The knight is Darian, the lamp-bearer Yurian, the child\'s litany Aria\'s voice. As for the last — you choose not to see its face clearly.',
          },
          effect: 'buff-damage',
          set: { clue_act29_four_faces: true },
        },
        {
          id: 'rest',
          text: { zh: '在两色光的交界处站定，调匀呼吸', en: 'Stand at the meeting of the two lights and steady your breath' },
          outcome: {
            zh: '半冷半热的空气灌进肺里。你忽然不怕了。',
            en: 'Half-cold, half-hot air fills your lungs. Suddenly you are not afraid.',
          },
          effect: 'heal-small',
        },
      ],
    },
    {
      id: 'act29_ev02',
      act: 29,
      title: { zh: '最后一道门框', en: 'The Last Doorframe' },
      lines: [
        {
          zh: '交汇点的边缘，所有被打开过的门都留下了空门框：道廷的仪门、圣所的墓门、铁墓的每一层闸门——它们一扇套一扇，排成一条望不到头的长廊。',
          en: 'At the convergence\'s rim every gate ever opened has left an empty frame: the Synod\'s ceremonial gates, the Sanctuary\'s crypt doors, each bulkhead of the crypt — frame within frame, a corridor without end.',
        },
        {
          zh: '最外面的一扇，是你在序章推开的铁墓入口。门框上还留着达里安当年刻的旧字：「入此门者，须知门后有门。」',
          en: 'The outermost is the crypt gate you pushed open in the prologue. On its frame, Darian\'s old carving remains: \"Who enters here must know there is a door behind the door.\"',
        },
      ],
      choices: [
        {
          id: 'caress',
          text: { zh: '伸手抚过门框上的旧刻字', en: 'Run your hand over the old carving on the frame' },
          outcome: {
            zh: '刻痕被三千年的灰尘填满，又被你的指尖一点点清出来。「须知门后有门。」你轻声念了一遍。',
            en: 'Three thousand years of dust fill the grooves; your fingertips clear them bit by bit. \"Must know there is a door behind the door.\" You murmur it once.',
          },
          effect: 'clue',
          set: { clue_act29_carving: true },
        },
        {
          id: 'close',
          text: { zh: '把最外面那扇门，轻轻合上', en: 'Gently draw the outermost door shut' },
          outcome: {
            zh: '门轴发出一声很长的旧响。门合上时没有锁，只靠自身的重——就像它本就该被这样对待。',
            en: 'The hinge gives one long old creak. The door closes with no lock, only its own weight — as it was always meant to be treated.',
          },
          effect: 'buff-shield',
        },
        {
          id: 'look-ahead',
          text: { zh: '沿着一扇扇门框望向尽头', en: 'Look down the frames toward the far end' },
          outcome: {
            zh: '长廊尽头有一点光，是你来时的路，也是艾莉娅与煤球等着的方向。',
            en: 'At the corridor\'s end there is a point of light — the road you came by, and the way Aria and Soot wait for you.',
          },
          effect: 'heal-small',
        },
      ],
    },
  ],

  bossIntro: {
    id: 'act29_boss_intro',
    act: 29,
    trigger: 'boss_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_boss_overlord', holdMs: 1600, kenBurns: 'in', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '米兰达抬起右手，那只手已经不再是手——是一道从她掌心贯入两界漩涡的裂隙。蓝色与绯红的光焰同时从裂隙里涌出。',
          en: 'Miranda raises her right hand; it is no longer a hand but a rift running from her palm into the twin vortex. Blue and crimson flame pour from it at once.',
        },
        effect: 'shake',
      },
      line(
        'miranda',
        'center',
        {
          zh: '「三千年了，所有人都在守门，没有人敢把门打开。——灰烬，你要是也只会守，那你我之间，就只剩一个人的名字能留下。」',
          en: '\"Three thousand years, all have guarded the gate and none dared open it. — Ash, if you too can only guard, then between us only one name can remain.\"',
        },
      ),
      line(
        'ash',
        'right',
        {
          zh: '「我叫灰烬。烧过的东西多了，偏偏这一扇，我留。」',
          en: '\"My name is Ash. I have burned many things — yet this one gate, I keep.\"',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '两界交汇点的光同时暗了一瞬，又在你们之间轰然亮起。绯红霸主的轮廓彻底张开，三千年与三阶段的门，一齐推开。',
          en: 'The light of the convergence dims an instant, then roars bright between you. The Crimson Overlord\'s outline opens fully — three thousand years and three phases of the gate swung wide together.',
        },
        effect: 'flash',
      },
    ],
  },

  bossOutro: {
    id: 'act29_boss_outro',
    act: 29,
    trigger: 'boss_outro',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '绯红霸主的双形态一道接一道崩解。深渊领主的影子从米兰达身上剥落，像潮水退离礁石。她跪在交汇点的正中，第一次，也只是一个人。',
          en: 'The Crimson Overlord\'s twin forms shatter one after another. The Abyssal Lord\'s shadow peels away from Miranda like tide from a reef. She kneels at the convergence\'s center — for the first time, only a person.',
        },
      },
      line(
        'miranda',
        'center',
        {
          zh: '「……原来门的那一边，什么也没有。只有我自己的回声。……也好。剩下的事，交给你了，灰烬。」',
          en: '\"...So there was nothing on the gate\'s far side. Only my own echo. ...Good. What remains is yours, Ash.\"',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '她的身影散成最后一点绯红光尘，被两界交汇的漩涡温柔地吞没。整个空间安静下来，只剩那一个选择，还悬在光里。',
          en: 'Her figure scatters into a last crimson dust, gently swallowed by the converging vortex. The space falls quiet, and only one choice still hangs in the light.',
        },
        effect: 'flash',
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球走到你脚边坐好，仰起头。这一次，它在等你先开口。）',
          en: '(Soot comes to your feet and sits, looking up. This time it waits for you to speak first.)',
        },
        'portrait_cat',
      ),
    ],
  },

  outro: {
    id: 'act29_outro',
    act: 29,
    trigger: 'act_outro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_boss_overlord', holdMs: 2400, kenBurns: 'out', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '两界交汇点的光开始收束。你握着信标（或陪着它留了下来），来路的一切在此刻汇成一个结局——由你一路上做出的选择决定。',
          en: 'The convergence\'s light begins to draw in. Whether you carry the Beacon or stayed with it, all the road behind you gathers into one ending here — decided by the choices you made along the way.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '【按 `resolveEnding` 进入四结局之一：深渊 / 英雄 / 悲剧 / 救赎；结局 CG `cg_ending_{hero,tragic,redemption,abyss}` 与 `seenEndings` 记录】',
          en: '[resolveEnding selects one of four endings — abyss / hero / tragic / redemption; ending CGs cg_ending_{hero,tragic,redemption,abyss} and seenEndings recorded]',
        },
        effect: 'flash',
      },
      line(
        'ash',
        'right',
        {
          zh: '「路走完了。可门后面的那一声『开门』——还没人回应。」',
          en: '\"The road is walked. Yet that cry of \"open the gate\" from behind the door still waits for an answer.\"',
        },
      ),
      { kind: 'fade', to: 'black', ms: 600 },
    ],
    next: 'act30_intro',
  },

  hubAfter: {
    id: 'hub_after_act29',
    act: 29,
    trigger: 'hub_interlude',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_prologue_beacon', holdMs: 2000, kenBurns: 'in', ambientFx: 'embers' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '回到圣所。火盆、铁砧、刻满名字的旧柱，全都在——却又和从前不一样了。墙上的霜与尘落尽，光从很高的地方一直照到地面。',
          en: 'Back in the Sanctuary. Braziers, Anvil, the old pillar heavy with names — all are here, yet not as before. Frost and dust have fallen from the walls and light reaches the floor from high above.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '【圣所 · 阶段 6：圣所焕新（依结局改变色调与装饰）】',
          en: '[Sanctuary — Stage 6: renewed, its hue and ornaments shifting with your ending]',
        },
        effect: 'flash',
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球在铁砧上端端正正坐好。它的身形比出发时结实了许多，金色的眼睛亮而沉静。）',
          en: '(Soot sits square upon the Anvil. It is sturdier than when you set out, golden eyes bright and calm.)',
        },
        'portrait_cat',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '【终章试炼 · 已开放：Boss Rush 3 档（三连 / 五连 / 全 Boss+隐藏）入口已设在圣所与 Act 30 尾声；NG+ 新誓约上限与隐藏皮肤在走完 Act 30 后开启】',
          en: '[Final Trial open: Boss Rush tiers 1–3 (triple / quintuple / all bosses + hidden) at the Sanctuary and Act 30 epilogue; NG+ oath cap and hidden skins open after finishing Act 30]',
        },
        effect: 'flash',
      },
      line(
        'ash',
        'right',
        {
          zh: '「先别急着说再见。铁墓的天，还没亮呢。」',
          en: '\"Not time for goodbyes yet. The crypt\'s sky has not yet brightened.\"',
        },
      ),
    ],
  },
};
