import type { LocalizedText } from '../types';
import type { ActBundle, CutsceneBeat } from './types';

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  sentinel: { zh: '镜影哨兵', en: 'Mirror Sentinel' },
  pale: { zh: '霜镜女妖·白魇', en: 'The Pale Mare' },
  mirror: { zh: '镜中的灰烬', en: 'Ash in the Mirror' },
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

export const ACT14: ActBundle = {
  act: 14,
  volume: 'frost',
  title: { zh: '镜中的另一人', en: 'The Other in the Mirror' },
  boss: { id: 'boss_act14_mirror_sentinel', name: N.sentinel, kind: 'mid' },

  intro: {
    id: 'act14_intro',
    act: 14,
    trigger: 'act_intro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act14_open', holdMs: 2800, kenBurns: 'in', ambientFx: 'mist' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '霜镜回廊的两侧嵌满了镜子，镜面没有雾，照得清清楚楚。镜子里的你，却慢了半拍。',
          en: 'Both sides of the Mirror Gallery are set with mirrors — clear, unfogged, and exact. Yet your reflection is half a beat behind.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '镜中的你，先一步抬起了枪。',
          en: 'The you in the mirror raises a weapon first.',
        },
        effect: 'flash',
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球朝着镜面弓背，可镜子里没有它的倒影。）',
          en: '(Soot arches at the glass — but its reflection is not there.)',
        },
        'portrait_cat',
      ),
      line(
        'mirror',
        'center',
        {
          zh: '「你来得比我想的慢。……我在镜子里等了你三年。」',
          en: '"You came slower than I thought. ...I have waited three years in the glass for you."',
        },
      ),
      line(
        'ash',
        'right',
        {
          zh: '「镜子里的东西，从来不该自己说话。」',
          en: '"Things in mirrors should never speak on their own."',
        },
      ),
      line(
        'mirror',
        'center',
        {
          zh: '「那是因为你从没问过自己——屠村那夜，你若在，会不一样吗？」',
          en: '"That is because you never asked yourself — if you had been there the night of the massacre, would anything be different?"',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '镜廊深处，所有镜面同时映出一个没有实体的女妖轮廓，声音从每一面镜子里一起响起来。',
          en: 'Deep in the gallery every mirror reflects the same bodiless hag silhouette, and her voice sounds from all of them at once.',
        },
      },
      { kind: 'fade', to: 'black', ms: 450 },
    ],
  },

  events: [
    {
      id: 'act14_ev01',
      act: 14,
      title: { zh: '霜镜长廊', en: 'The Mirror Walk' },
      lines: [
        {
          zh: '一面铜框镜的边缘结着霜花。你数了数，这条回廊一共四十九面镜子，每一面里都站着同一个慢半拍的你。',
          en: 'Frost flowers ring a bronze-framed mirror. You count forty-nine mirrors in this gallery, and in every one stands the same half-beat-late you.',
        },
        {
          zh: '第四十九面镜子上，写着一行用霜指按出来的字：「镜子不骗人，它只会替你记住你不想记的。」',
          en: 'On the forty-ninth mirror a line is written in frost-finger: "A mirror does not lie; it only remembers for you what you would rather forget."',
        },
      ],
      choices: [
        {
          id: 'gaze',
          text: { zh: '直视镜中的自己，不避开目光', en: 'Look your reflection straight in the eye' },
          outcome: {
            zh: '镜中人朝你点了点头。那一瞬间，你心里沉了三年的一块石头松动了一下。',
            en: 'The reflection nods to you. For that instant, a stone that sat in your chest for three years shifts.',
          },
          effect: 'buff-damage',
        },
        {
          id: 'count',
          text: { zh: '逐面检查镜子上的霜纹', en: 'Inspect the frost marks on each mirror' },
          outcome: {
            zh: '四十八面镜子的霜纹朝同一个方向——第四十九面，霜纹是朝外的。这里有一扇暗门。',
            en: 'The frost marks on forty-eight mirrors point one way — on the forty-ninth, they point outward. There is a hidden door here.',
          },
          effect: 'clue',
          set: { clue_act14_hidden_door: true },
        },
        {
          id: 'rest',
          text: { zh: '在最暗的那面镜子前坐下歇息', en: 'Rest before the darkest mirror' },
          outcome: {
            zh: '镜中的人和你同时坐下，同时呼吸。',
            en: 'The figure in the glass sits as you sit, breathes as you breathe.',
          },
          effect: 'heal-small',
        },
      ],
    },
    {
      id: 'act14_ev02',
      act: 14,
      title: { zh: '镜前抉择', en: 'Choice Before the Mirror' },
      lines: [
        {
          zh: '回廊尽头的第四十九面镜子后面，是一道向下的暗阶。镜面上浮着白魇的声音：「进来吧，看看你心里最不敢看的那一页。」',
          en: 'Behind the forty-ninth mirror at the gallery\'s end runs a stair down. The Pale Mare\'s voice floats on the glass: "Come in. See the page you dare not read."',
        },
        {
          zh: '霜镜的边框上刻着一行旧字：「不入镜者，不取物；入镜者，未必能出。」',
          en: 'On the mirror\'s frame runs an old line: "Who enters not, takes nothing; who enters, may not leave."',
        },
      ],
      choices: [
        {
          id: 'enter',
          text: { zh: '踏入镜中（隐藏层 2-H · 镜冰回廊）', en: 'Step into the mirror (hidden layer 2-H, Mirror-Ice Walk)' },
          outcome: {
            zh: '镜面像水一样荡开。身后传来一声极轻的脆响——镜子合上了。',
            en: 'The mirror ripples like water. Behind you comes a faint sound — the glass has closed.',
          },
          effect: 'ambush',
          set: { hidden_pale_mirror: true },
        },
        {
          id: 'skip',
          text: { zh: '绕过镜子，继续主路', en: 'Go around the mirror and keep to the main road' },
          outcome: {
            zh: '镜中的影子没有追出来。它只是站在原地，一直看着你走远。',
            en: 'The reflection does not follow. It simply stands there, watching you walk away.',
          },
          effect: 'none',
        },
        {
          id: 'knock',
          text: { zh: '敲三下镜面，问它一个问题', en: 'Knock three times and ask the glass a question' },
          outcome: {
            zh: '「屠村那夜若你在，会不一样吗？」镜子里沉默了很久，然后轻轻笑了。',
            en: '"If you had been there that night, would anything be different?" The glass is silent a long while, then chuckles softly.',
          },
          effect: 'clue',
          set: { clue_act14_question: true },
        },
      ],
    },
  ],

  bossIntro: {
    id: 'act14_boss_intro',
    act: 14,
    trigger: 'boss_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act14_open', holdMs: 1600, kenBurns: 'in', ambientFx: 'mist' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '镜面齐齐裂开一道缝，几十个和你一模一样的身影从镜中迈出，手中握着映出来的兵刃。',
          en: 'Mirrors crack in unison, and dozens of figures identical to you step out, weapons of reflected light in hand.',
        },
        effect: 'shake',
      },
      line(
        'sentinel',
        'center',
        {
          zh: '「留下，或者打碎我们。——反正你打碎的，都算你自己。」',
          en: '"Stay, or break us. — Either way, whatever you break is yourself."',
        },
      ),
      line(
        'ash',
        'right',
        {
          zh: '「那就打碎。」',
          en: '"Then I break it."',
        },
      ),
    ],
  },

  bossOutro: {
    id: 'act14_boss_outro',
    act: 14,
    trigger: 'boss_outro',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '最后一个镜影哨兵碎成满地亮渣。镜廊安静下来，只剩下你自己的呼吸声。',
          en: 'The last Mirror Sentinel shatters into bright shards. The gallery falls quiet save for your own breathing.',
        },
      },
      line(
        'mirror',
        'center',
        {
          zh: '「……碎了也好。……镜子里的话，本来就没有一句是替你说的。」',
          en: '"...Better broken, then. ...None of what was said in here was ever for you."',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '回廊尽头，通往下一层的门从镜框里滑开。',
          en: 'At the gallery\'s end, a door to the next level slides open within the frame.',
        },
        effect: 'flash',
      },
    ],
  },

  hiddenIntro: {
    id: 'hidden_pale_mirror',
    act: 14,
    trigger: 'hidden_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_boss_pale_mirror', holdMs: 2600, kenBurns: 'in', ambientFx: 'mist' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '镜冰回廊里没有路，只有千万面互相映照的镜子。每一面里，都站着一个做了不同选择的你。',
          en: 'No road runs through the Mirror-Ice Walk, only countless mirrors reflecting one another. In each stands a you who chose differently.',
        },
      },
      line(
        'pale',
        'center',
        {
          zh: '「我不是来杀你的。我是来让你看看——你若没有走进铁墓，如今会是什么模样。」',
          en: '"I am not here to kill you. I am here to show you what you would be if you had never walked into the Iron Crypt."',
        },
      ),
      line(
        'ash',
        'right',
        {
          zh: '「那不是我。镜子只是照皮。」',
          en: '"That is not me. A mirror only shows the skin."',
        },
      ),
      line(
        'pale',
        'center',
        {
          zh: '「那来试试。把它打碎，我才信你。」',
          en: '"Then prove it. Shatter it, and I will believe you."',
        },
      ),
      { kind: 'fade', to: 'black', ms: 400 },
    ],
  },

  outro: {
    id: 'act14_outro',
    act: 14,
    trigger: 'act_outro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act14_open', holdMs: 2400, kenBurns: 'out', ambientFx: 'mist' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '镜廊走到尽头。主路的雾里，隐约透出烛火与诵经声——道廷的祷堂就在前方。',
          en: 'The Mirror Gallery ends. In the mist along the main road, candlelight and chanting faintly show — the Synod\'s chapel lies ahead.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '【隐藏层 2-H：战胜白魇可获 gravity_censer / frost_nova_shard 图纸；跳过则无奖励，不影响主线】',
          en: '[Hidden layer 2-H: defeating the Pale Mare yields gravity_censer / frost_nova_shard blueprints; skipping gives no reward and blocks nothing]',
        },
        effect: 'flash',
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球朝烛火的方向嗅了嗅，回过头，用尾巴扫了一下你的手腕。）',
          en: '(Soot sniffs toward the candlelight, turns back, and sweeps your wrist with its tail.)',
        },
        'portrait_cat',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '镜中那句「你若在，会不一样吗」，还在你脑子里轻轻回响。',
          en: 'The mirror\'s question — if you had been there, would anything be different — still echoes softly in your mind.',
        },
      },
      { kind: 'fade', to: 'black', ms: 500 },
    ],
    next: 'act15_intro',
  },
};
