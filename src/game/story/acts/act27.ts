import type { LocalizedText } from '../types';
import type { ActBundle, CutsceneBeat } from './types';

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  walker: { zh: '裂隙巡行者', en: 'Rift Walker' },
  echo: { zh: '深渊回响', en: 'The Abyss Echo' },
  darian: { zh: '历代守护者残影', en: 'Shades of Guardians Past' },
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

export const ACT27: ActBundle = {
  act: 27,
  volume: 'citadel',
  title: { zh: '门后的门', en: 'The Door Behind' },
  boss: { id: 'boss_act27_riftwalker', name: N.walker, kind: 'mid' },

  intro: {
    id: 'act27_intro',
    act: 27,
    trigger: 'act_intro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act27_open', holdMs: 2800, kenBurns: 'in', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '信标之下，封印之间还有第二层。你沿着一道极窄的裂隙往下走，走到两界的边缘——这里的空气是蓝的，也是红的，像有两条河在同一条河道里流。',
          en: 'Below the Beacon\'s chamber lies a second layer. You follow a very narrow rift downward to the edge of two worlds — where the air is blue and red at once, as if two rivers ran in one channel.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '裂隙的边缘浮着一道黑影。它转过身来，长着一张你每天在水洼里见到的脸——你自己的脸。',
          en: 'A dark figure floats at the rift\'s edge. It turns, and it wears the face you see in puddles each day — your own.',
        },
        effect: 'flash',
      },
      line(
        'echo',
        'center',
        {
          zh: '「门后的门。三千年前，有人也站在这儿。他问我的问题，和你心里正想问的一样——『我若拿了它，会变成什么？』」',
          en: '\"The door behind the door. Three thousand years ago, someone stood here too. His question was the one forming in your mind: \'If I take it, what will I become?\'\"',
        },
      ),
      line(
        'ash',
        'right',
        {
          zh: '「那你回答他什么了？」',
          en: '\"And what did you answer him?\"',
        },
      ),
      line(
        'echo',
        'center',
        {
          zh: '「我说：你想成为什么，我就会让你成为什么。……你看，我从不骗人。」',
          en: '\"I said: whatever you wish to become, I will make you. ...See, I never lie.\"',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '回响抬手指向裂隙深处。那一瞬，你看见一片你从没去过、却莫名熟悉的未来。',
          en: 'The Echo lifts a hand toward the rift\'s depths. For that instant you see a future you have never visited, yet somehow know.',
        },
        effect: 'shake',
      },
      { kind: 'fade', to: 'black', ms: 450 },
    ],
  },

  events: [
    {
      id: 'act27_ev01',
      act: 27,
      title: { zh: '裂隙之岸', en: 'The Rift\'s Shore' },
      lines: [
        {
          zh: '两界边缘的石滩上散落着历代守门人的遗物：断剑、空灯、风化的徽记。它们都朝同一个方向倒着，像被同一阵风年复一年地吹。',
          en: 'Relics of gatekeepers past litter the stone shore at the worlds\' edge: broken blades, dead lamps, weathered sigils. All lie pointing the same way, as if blown by one wind year after year.',
        },
        {
          zh: '石滩尽头立着一块没有字碑面的石碑。你伸手一拂，碑面上浮出一行随呼吸明灭的光：「我来过。我守过。我未取。」',
          en: 'At the shore\'s end stands a stele with no inscription. You brush it, and a line of light rises, pulsing with your breath: \"I came. I guarded. I did not take.\"',
        },
      ],
      choices: [
        {
          id: 'light',
          text: { zh: '把一缕黎明之火放在碑前', en: 'Set a wisp of the Dawnfire before the stele' },
          outcome: {
            zh: '碑面的光稳住了，不再明灭。那一行字下面，又多出一小行：「……下一个，别写没字。」',
            en: 'The light on the stele steadies. Below the line a smaller one appears: \"...Next one, do not leave it blank.\"',
          },
          effect: 'buff-shield',
          set: { clue_act27_blank_stele: true },
        },
        {
          id: 'count',
          text: { zh: '数一数石滩上的遗物', en: 'Count the relics on the shore' },
          outcome: {
            zh: '一共四十九件。你想起霜镜回廊的四十九面镜子——守门的人，原来都走过同一条路。',
            en: 'Forty-nine relics in all. You think of the forty-nine mirrors in the Mirror Gallery — every gatekeeper walked the same road.',
          },
          effect: 'clue',
          set: { clue_act27_keepers: true },
        },
        {
          id: 'rest',
          text: { zh: '在石碑旁坐一会儿，稳住心神', en: 'Sit by the stele and steady your mind' },
          outcome: {
            zh: '两界边缘的风吹在脸上，一半冷，一半热。你第一次觉得，自己还站得住。',
            en: 'The wind at the worlds\' edge blows half cold, half hot across your face. For the first time you feel you can stand firm.',
          },
          effect: 'heal-small',
        },
      ],
    },
    {
      id: 'act27_ev02',
      act: 27,
      title: { zh: '门后的门', en: 'The Door Behind the Door' },
      lines: [
        {
          zh: '裂隙深处悬着一道门框。门里没有门板，只有一层不断呼吸的暗光——那就是「门后的门」，通往回声之间的入口。',
          en: 'Deep in the rift hangs a doorframe. It holds no door, only a breathing dark light — the door behind the door, the entrance to the Hall of Echoes.',
        },
        {
          zh: '门框上缠着两种印记：一边是绯红的契约烙痕，一边是刻满旧名字的石屑。「契约者，或集齐四片以上旧史者，可入。」',
          en: 'Two marks twine about the frame: the brand of a crimson pact on one side, stone dust of old names on the other. \"Who holds a pact, or four or more fragments of old history, may enter.\"',
        },
      ],
      choices: [
        {
          id: 'enter',
          text: { zh: '推门而入——进入 3-H 回声之间（需 `crimsonPact` 且碎片 ≥4；隐藏 Boss：深渊回响）', en: 'Push the door open — enter 3-H Hall of Echoes (needs crimsonPact and >=4 fragments; Hidden Boss: Abyss Echo)' },
          outcome: {
            zh: '门框里的暗光向两边退开。你听见门后有人用你的声音笑了一声——「等你很久了」。',
            en: 'The dark light parts to either side. Behind the door someone laughs once in your own voice — \"I have waited long for you.\".',
          },
          effect: 'ambush',
          set: { hidden_abyssecho: true },
        },
        {
          id: 'skip',
          text: { zh: '绕过门框，继续往两界交汇点去', en: 'Go around the frame and press on toward where the worlds meet' },
          outcome: {
            zh: '门后没有追出任何东西。可你走出很远，仍觉得背后有一双自己的眼睛。',
            en: 'Nothing follows out of the door. Yet long after you leave, you still feel a pair of your own eyes at your back.',
          },
          effect: 'none',
        },
        {
          id: 'listen',
          text: { zh: '贴着门框，听一听回响在用什么声音说话', en: 'Put your ear to the frame and listen to the Echo\'s voice' },
          outcome: {
            zh: '门里传出的，除了你自己的声音，还有达里安的、尤里安的、无数陌生人的——所有守门人的声音叠在一起。',
            en: 'From within come not only your voice but Darian\'s, Yurian\'s, countless strangers\' — every gatekeeper\'s voice layered into one.',
          },
          effect: 'clue',
          set: { clue_act27_echo_voices: true },
        },
      ],
    },
  ],

  bossIntro: {
    id: 'act27_boss_intro',
    act: 27,
    trigger: 'boss_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act27_open', holdMs: 1600, kenBurns: 'in', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '两界边缘的雾气里，一道披着裂口的影子踩着界线的正中间走来。它没有脚，所过之处，蓝与红的光都被切出一道直边。',
          en: 'From the mist at the worlds\' edge a cloaked-in-cracks shade walks the very line between worlds. It has no feet; where it passes, blue and red light are cut to a straight edge.',
        },
        effect: 'shake',
      },
      line(
        'walker',
        'center',
        {
          zh: '「界线……不是给人走的……跨界者……回你的那一边去……」',
          en: '\"The border... is not for walking... crosser... go back to your own side...\"',
        },
      ),
      line(
        'soot',
        'left',
        {
          zh: '（煤球弓起背，对着巡行者的裂口发出很低的呜声，一步也没退。）',
          en: '(Soot arches its back, a low growl aimed at the walker\'s cracks, not giving one step.)',
        },
        'portrait_cat',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「我的那一边，就在这条线的尽头。让开。」',
          en: '\"My own side lies at the end of this line. Stand aside.\"',
        },
      ),
    ],
  },

  bossOutro: {
    id: 'act27_boss_outro',
    act: 27,
    trigger: 'boss_outro',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '裂隙巡行者的裂口一道接一道合上，影子在界线上薄成一张纸，被两界的风从中间吹散。',
          en: 'One by one the Rift Walker\'s cracks close; its shade thins to a sheet on the line and the winds of two worlds blow it apart from the middle.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '界线重新亮起来。往前，蓝红两色的光开始往一处收拢——那里就是两界交汇点。',
          en: 'The line brightens again. Ahead, blue and red light begin drawing toward one place — there lies where the worlds meet.',
        },
        effect: 'flash',
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '【隐藏层·回声之间：战胜深渊回响可获 solar_thurible，并使深渊结局可达（结算时 `abyssEchoDefeated` 记入 `bossesDefeated`）；跳过则无奖励，不阻塞主线】',
          en: '[Hidden Hall of Echoes: defeating the Abyss Echo yields solar_thurible and makes the abyss ending reachable (recorded as boss_abyss_echo in bossesDefeated); skipping gives no reward and blocks nothing]',
        },
        effect: 'flash',
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球走回你脚边，蹭了蹭你的靴子，尾巴尖指向收拢的光。）',
          en: '(Soot pads back to your feet, brushes your boot, and points its tail-tip at the gathering light.)',
        },
        'portrait_cat',
      ),
    ],
  },

  hiddenIntro: {
    id: 'hidden_abyssecho',
    act: 27,
    trigger: 'hidden_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_boss_abyss_echo', holdMs: 2600, kenBurns: 'in', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '回声之间里没有墙，只有一圈圈向外荡开的回音。正中的光圈里，回响以你的脸睁开眼——那不是模仿，是它本来就有的一张脸。',
          en: 'The Hall of Echoes has no walls, only echoes rippling outward in rings. In the central ring the Echo opens its eyes with your face — not an imitation, a face it always had.',
        },
      },
      line(
        'echo',
        'center',
        {
          zh: '「深渊回响。三千年的门声叠成了我。我是每一个站在门口的人想问却没敢问的那句话——『凭什么要我来守？』」',
          en: '\"The Abyss Echo. Three thousand years of door-knocks layered into me. I am the question every gatekeeper wanted to ask and dared not — \'Why should it be me who guards?\'\"',
        },
      ),
      line(
        'ash',
        'right',
        {
          zh: '「凭你站在门口的时候，门还开着。」',
          en: '\"Because when you stood at the door, it was still open.\"',
        },
      ),
      line(
        'echo',
        'center',
        {
          zh: '「漂亮话。那你来证明——用你从他们身上学来的每一招，打败你自己。」',
          en: '\"Fine words. Then prove it — beat yourself with every move you learned from them.\"',
        },
      ),
      { kind: 'fade', to: 'black', ms: 400 },
    ],
  },

  outro: {
    id: 'act27_outro',
    act: 27,
    trigger: 'act_outro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act27_open', holdMs: 2400, kenBurns: 'out', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '裂隙的岸边，两界的风渐渐收成一股，推着你往黑曜堡最高处去。那里，圣座还亮着灯。',
          en: 'On the rift\'s shore the two winds gather into one and push you toward the Citadel\'s highest point. There, the Holy Seat still burns a lamp.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '【Act 28 米兰达的福音 · 入口已开启】',
          en: '[Act 28 Miranda\'s Gospel — entry opened]',
        },
        effect: 'flash',
      },
      line(
        'ash',
        'right',
        {
          zh: '「三千年的门，到最后，总得有人去问一句：门后面，究竟是谁在点头。」',
          en: '\"Three thousand years of gates — in the end someone must ask: behind the gates, who is it that nods?\"',
        },
      ),
      { kind: 'fade', to: 'black', ms: 500 },
    ],
    next: 'act28_intro',
  },
};
