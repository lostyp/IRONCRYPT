import type { LocalizedText } from '../types';
import type { ActBundle, CutsceneBeat } from './types';

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  colossus: { zh: '桥守·黑曜巨像', en: 'Bridge-Warden, Obsidian Colossus' },
  miranda: { zh: '米兰达', en: 'Miranda' },
  nyxara: { zh: '虚空奥术师·妮克莎拉', en: 'Nyxara, Void Arcanist' },
  lyra: { zh: '机械工匠·莱拉', en: 'Lyra, Artificer' },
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

export const ACT26: ActBundle = {
  act: 26,
  volume: 'citadel',
  title: { zh: '信标之间', en: 'Between Seals' },
  boss: { id: 'boss_act26_colossus', name: N.colossus, kind: 'mid' },

  intro: {
    id: 'act26_intro',
    act: 26,
    trigger: 'act_intro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act26_open', holdMs: 2800, kenBurns: 'in', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '骑士团大厅尽头的封印之间，比你在任何传说里听过的都小。房间正中悬着信标——一块半人高的蓝色结晶，像一颗将停未停的心，一下一下亮着。',
          en: 'The seal chamber at the Knights\' Hall\'s end is smaller than any legend made it. At its center hangs the Beacon — a half-man-high blue crystal like a heart about to stop, pulsing on and off.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '道廷的符文从四面墙上爬过来，一圈圈缠住它，把它缠成了一扇半开的门。门缝里没有光，只有向外渗的、不属于这一界的风。',
          en: 'Synod runes crawl in from every wall, winding ring on ring around it, binding it into a gate standing half open. No light comes through the seam — only wind seeping outward, not of this world.',
        },
        effect: 'flash',
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '一道声音忽然直接落进你耳朵里，不急不缓，像在这间屋子里已经等了很久：「你终于走到这儿了，灰烬。」',
          en: 'A voice falls straight into your ear, unhurried, as if it had waited long in this very room: \"You have come this far at last, Ash.\"',
        },
      },
      line(
        'miranda',
        'center',
        {
          zh: '「别找了，我不在墙后面。我是米兰达——在你拿走那枚结晶之前，先过桥吧。桥那头，我们好好谈。」',
          en: '\"Do not look for me behind the walls. I am Miranda. Before you take that crystal, cross the bridge first. At its far end, we shall talk properly.\"',
        },
      ),
      line(
        'nyxara',
        'left',
        {
          zh: '「她在封印之间的桥头留了符文炮台。信标的纹路我认得，塔桥的结构却得靠另一个人——」',
          en: '\"She left rune-cannons at the bridgehead. I know the Beacon\'s script, but the bridge\'s frame depends on someone else —\"',
        },
      ),
      line(
        'lyra',
        'right',
        {
          zh: '「靠我。老扳手还没老到拧不动炮闩。灰烬，桥很窄，巨像的炮扫过来的时候，贴着它的影子跑。」',
          en: '\"On me. Old Wrench is not too old to turn a breech yet. Ash, the bridge is narrow; when the colossus sweeps its cannons, run along its shadow.\"',
        },
      ),
      { kind: 'fade', to: 'black', ms: 450 },
    ],
  },

  events: [
    {
      id: 'act26_ev01',
      act: 26,
      title: { zh: '符文桥', en: 'The Rune-Bridge' },
      lines: [
        {
          zh: '通往信标的石桥只有十步宽，桥面嵌着一排道廷新刻的符文。符文每亮一次，桥身就往外挪半寸，像是要把桥这头的人永远隔在对岸。',
          en: 'The stone bridge to the Beacon is ten paces wide, its deck inlaid with a row of freshly cut Synod runes. Each time they flare the bridge shifts half an inch outward, as if to keep this side forever on the far bank.',
        },
        {
          zh: '莱拉蹲在桥栏边，用扳手敲了敲桥墩：「基座是旧骑士团的，符文是新盖的。旧骨头新皮——剥掉那层皮就行。」',
          en: 'Lyra crouches by the rail and taps the pier with her wrench: \"The base is old Wardens\' work; the runes are newly laid. Old bones, new skin — peel the skin off and it stands.\"',
        },
      ],
      choices: [
        {
          id: 'peel',
          text: { zh: '依莱拉指的位置，撬掉最近的一枚符文', en: 'Pry off the nearest rune where Lyra points' },
          outcome: {
            zh: '符文「啪」地弹开，桥面稳住了。远处的桥头，一声沉重的铁响似乎皱了皱眉。',
            en: 'The rune pops loose and the deck steadies. At the far bridgehead, a heavy clang of iron seems to frown.',
          },
          effect: 'clue',
          set: { clue_act26_bridge_base: true },
        },
        {
          id: 'ask-nyx',
          text: { zh: '请妮克莎拉念出桥上符文的原意', en: 'Ask Nyxara to read the runes\' original sense' },
          outcome: {
            zh: '「全是被改过的。原本写的是『镇』，被添了几笔，成了『开』。」妮克莎拉的指尖在空气里停了一下。',
            en: '\"All altered. The original word was hold — a few added strokes made it open.\" Nyxara\'s fingertip pauses in the air.',
          },
          effect: 'buff-shield',
          set: { clue_act26_script_altered: true },
        },
        {
          id: 'rest',
          text: { zh: '在桥头整一整装备，深呼吸', en: 'Settle your gear at the bridgehead and breathe deep' },
          outcome: {
            zh: '桥上的风很冷，可握着枪的手是稳的。',
            en: 'The wind on the bridge is cold, yet the hand on your weapon is steady.',
          },
          effect: 'heal-small',
        },
      ],
    },
    {
      id: 'act26_ev02',
      act: 26,
      title: { zh: '半开的门', en: 'The Half-Open Gate' },
      lines: [
        {
          zh: '信标下方的基座刻着初代骑士团的铭文，被道廷的符文半盖着，还认得出半句：「信标者，门也。守之者，非为其力，为其重。」',
          en: 'The plinth beneath the Beacon bears an old Wardens inscription, half covered by Synod runes, half still legible: \"The Beacon is a gate. Who guards it guards not its power but its weight.\"',
        },
        {
          zh: '妮克莎拉蹲下去，指尖悬在那半句铭文上方，不敢碰：「这不是封印的零件。这是……一道门闩。拿走它，门就认你；留下它，重就归你。」',
          en: 'Nyxara crouches, fingertips hovering above the half-line without daring to touch: \"This is no piece of a seal. It is... a door bar. Take it, and the door knows you; leave it, and its weight is yours.\"',
        },
      ],
      choices: [
        {
          id: 'memorize',
          text: { zh: '把那半句铭文一字一字记牢', en: 'Commit the half-inscription to memory word by word' },
          outcome: {
            zh: '「非为其力，为其重。」你念了两遍。信标的蓝光随着你的声音，轻轻亮了一下。',
            en: '\"Not its power, but its weight.\" You say it twice. At your voice the Beacon\'s blue light brightens softly once.',
          },
          effect: 'clue',
          set: { clue_act26_inscription: true },
        },
        {
          id: 'listen',
          text: { zh: '把耳朵贴近信标的晶面，听一听', en: 'Put your ear to the crystal and listen' },
          outcome: {
            zh: '结晶里有很轻很轻的回声，像很多人在很远的地方同时说话。你只分辨出最后一句：「……别让它空着。」',
            en: 'Inside the crystal is a very faint echo, many voices speaking far off at once. You make out only the last line: \"...do not leave it empty.\"',
          },
          effect: 'buff-damage',
        },
        {
          id: 'guard',
          text: { zh: '在信标前站一会儿，守着它此刻的安静', en: 'Stand before the Beacon and keep watch over its quiet' },
          outcome: {
            zh: '蓝光映在你的护甲上，一明一暗。你忽然明白为什么达里安要守它一辈子。',
            en: 'Blue light washes your armor, bright and dim. You suddenly see why Darian guarded it all his life.',
          },
          effect: 'buff-shield',
        },
      ],
    },
  ],

  bossIntro: {
    id: 'act26_boss_intro',
    act: 26,
    trigger: 'boss_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act26_open', holdMs: 1600, kenBurns: 'in', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '桥头的阴影整个立了起来——那不是什么阴影，是一尊把整座桥当作战甲的巨像。它胸口的符文炮一明一灭，校准着桥面。',
          en: 'The shadow at the bridgehead stands all at once — not a shadow but a colossus wearing the bridge as armor. The rune-cannon in its chest blinks, calibrating the deck.',
        },
        effect: 'shake',
      },
      line(
        'colossus',
        'center',
        {
          zh: '「封……印……重地……过桥者……留下……名字……」',
          en: '\"Seal... chamber... off limits... Who crosses... leaves... their name...\"',
        },
      ),
      line(
        'miranda',
        'center',
        {
          zh: '「别怪它，灰烬。它认的是名字，不是人。你这一路，不也一直在名字上打转吗？」',
          en: '\"Do not blame it, Ash. It knows names, not people. Has your whole road not turned on names as well?\"',
        },
      ),
      line(
        'ash',
        'right',
        {
          zh: '「那我就从它这儿过，把名字留到最后再写。」',
          en: '\"Then I will pass it here and leave my name for the end.\"',
        },
      ),
    ],
  },

  bossOutro: {
    id: 'act26_boss_outro',
    act: 26,
    trigger: 'boss_outro',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '黑曜巨像的胸口崩出一道裂口，符文炮一寸寸暗下去。它踏过的石桥随之安静，桥面不再向外挪动。',
          en: 'A crack bursts open in the Obsidian Colossus\'s chest and its rune-cannon dims inch by inch. The bridge falls still under its fading tread, no longer shifting outward.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '巨像跪下去时，最后的声音像是叹了口气：「……过桥……了。」',
          en: 'As the colossus kneels, its last sound is almost a sigh: \"...Crossed...\"',
        },
        effect: 'flash',
      },
      {
        kind: 'cg',
        cg: 'cg_act26_close',
        holdMs: 2600,
        kenBurns: 'in',
        ambientFx: 'rift',
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '你走上桥，站在信标面前。蓝色结晶在你掌心的距离里轻轻起伏。道廷的符文在它的外壳上爬行，却没能真正合拢。',
          en: 'You cross the bridge and stand before the Beacon. The blue crystal rises and falls gently within reach of your palm. Synod runes crawl on its shell, yet have not truly closed.',
        },
      },
      line(
        'nyxara',
        'left',
        {
          zh: '「它只认得两件事：一扇门，或者一份重。灰烬，拿不拿——只有你能定。」',
          en: '\"It knows only two things: a gate, or a weight. Ash, whether to take it — only you can say.\"',
        },
      ),
      line(
        'soot',
        'left',
        {
          zh: '（煤球蹲在桥边，没有跟上来。它只是安静地看着你，金色的眼睛映着信标的蓝光。）',
          en: '(Soot sits at the bridge\'s edge and does not come closer. It only watches you quietly, golden eyes echoing the Beacon\'s blue.)',
        },
        'portrait_cat',
      ),
    ],
  },

  outro: {
    id: 'act26_outro',
    act: 26,
    trigger: 'act_outro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act26_close', holdMs: 2400, kenBurns: 'out', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '信标就在你面前。桥那一头，是整座黑曜堡；桥这一头，是一扇没有关严的门。你把手抬了起来。',
          en: 'The Beacon is before you. Beyond the bridge lies the whole Citadel; on this side, a gate not quite shut. You raise your hand.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '【信标抉择：其重，或其为门】',
          en: '[The Beacon\'s Choice: its weight, or its gate]',
        },
        effect: 'flash',
      },
      { kind: 'fade', to: 'black', ms: 450 },
    ],
    choice: {
      prompt: { zh: '你如何对待信标？', en: 'What do you do with the Beacon?' },
      choices: [
        {
          id: 'take',
          text: { zh: '拿走信标——它是一扇门，而门需要有人带着走', en: 'Take the Beacon — it is a gate, and a gate needs someone to carry it' },
          set: { hasBeacon: true, hasDarianBlessing: false },
          outcome: {
            zh: '结晶落入掌心，凉得像握着一块井底的月亮。整座黑曜堡的符文同时朝你转过来。',
            en: 'The crystal settles into your palm, cool as a moon drawn from a well. Across the Citadel, every rune turns toward you at once.',
          },
        },
        {
          id: 'leave',
          text: { zh: '留下信标——把它按回封印，替所有人接住那份重', en: 'Leave the Beacon — press it back into the seal and bear its weight for everyone' },
          set: { hasBeacon: false, hasDarianBlessing: true },
          outcome: {
            zh: '蓝光沉回基座。一份看不见的重落在你肩上——你接住了。达里安的声音在很远的地方轻轻应了一声。',
            en: 'The blue light sinks back into the plinth. An invisible weight falls on your shoulders — you take it. Far off, Darian\'s voice answers softly.',
          },
        },
      ],
    },
    next: 'act27_intro',
  },
};
