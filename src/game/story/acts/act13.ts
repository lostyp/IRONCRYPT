import type { LocalizedText } from '../types';
import type { ActBundle, CutsceneBeat } from './types';

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  rin: { zh: '冰封骑士长·凛霜', en: 'Frostblade Rin' },
  keeper: { zh: '军需官亡魂', en: 'Quartermaster Wraith' },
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

export const ACT13: ActBundle = {
  act: 13,
  volume: 'frost',
  title: { zh: '冰封骑士', en: 'Frozen Knights' },
  boss: { id: 'boss_act13_frostblade', name: N.rin, kind: 'mid' },

  intro: {
    id: 'act13_intro',
    act: 13,
    trigger: 'act_intro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act13_open', holdMs: 2800, kenBurns: 'in', ambientFx: 'snow' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '霜葬密室里立着整整齐齐的一队人。净袍、符文盾、道廷的徽记——是净化骑士团的先遣队。',
          en: 'In the frost-burial chamber stands a full rank of figures: white robes, rune shields, Synod crests — the Purifier vanguard.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '他们不是被怪物冻住的。每一具冰壳的外侧，都封着一道从外面贴上去的符封。',
          en: 'They were not frozen by monsters. On the outer face of every ice shell is pasted a rune seal, pressed on from the outside.',
        },
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球绕着最前面那具冰壳走了半圈，鼻子在符封前皱了皱。）',
          en: '(Soot circles the front ice shell halfway and wrinkles its nose at the seal.)',
        },
        'portrait_cat',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '最前面那具冰壳里，一个女人睁着眼睛。她胸前的冰层里，半卷密令的卷轴露了一截。',
          en: 'In the frontmost shell a woman\'s eyes are open. In the ice at her breast, the end of a sealed scroll protrudes.',
        },
        effect: 'flash',
      },
      line(
        'ash',
        'right',
        {
          zh: '「道廷的密令。封在冰里的，还有他们自己人。」',
          en: '"A Synod sealed order. And frozen in the ice — their own."',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '冰壳深处传来极轻的一声裂响。那个女人胸前的冰，正一寸寸化开。',
          en: 'From deep in the shells comes a faint crack. The ice at the woman\'s breast is thawing, inch by inch.',
        },
      },
      { kind: 'fade', to: 'black', ms: 450 },
    ],
  },

  events: [
    {
      id: 'act13_ev01',
      act: 13,
      title: { zh: '先遣队的符封', en: 'The Vanguard\'s Seals' },
      lines: [
        {
          zh: '符封的纹路和净化骑士团前哨的囚笼一模一样。封在冰里的人，原本是来押运什么东西回去的。',
          en: 'The seal\'s pattern matches the outpost cages exactly. Those frozen here had come to escort something back.',
        },
        {
          zh: '最外侧的冰壳上还留着一行匆忙的刻字：「奉百夫长令，封队。勿问。」',
          en: 'On the outermost shell a hasty line is scratched: "By order of the Centurion, seal the squad. Ask nothing."',
        },
      ],
      choices: [
        {
          id: 'note',
          text: { zh: '把符封纹路描下来', en: 'Copy the seal pattern' },
          outcome: {
            zh: '纹路落纸的一瞬，你忽然明白：他们封的从来不是敌人，是不肯闭嘴的人。',
            en: 'As the pattern falls onto paper it becomes clear: they never sealed enemies — only those who would not stay silent.',
          },
          effect: 'clue',
          set: { clue_act13_seal_pattern: true },
        },
        {
          id: 'peel',
          text: { zh: '撕下最外面那道符封', en: 'Peel off the outermost seal' },
          outcome: {
            zh: '符纸碎裂，冰壳里的寒气似乎退了一丝。',
            en: 'The paper tears apart, and the chill in the shells seems to ebb a little.',
          },
          effect: 'buff-shield',
        },
        {
          id: 'salvage',
          text: { zh: '检查冰壳脚边遗落的补给', en: 'Gather the supplies dropped at the shells\' feet' },
          outcome: {
            zh: '一小袋银币，几支冻裂的药剂，还有一块没来得及点燃的引火符。',
            en: 'A small pouch of silver, a few frost-cracked vials, and an unlit fire-talisman.',
          },
          effect: 'gold-small',
        },
      ],
    },
    {
      id: 'act13_ev02',
      act: 13,
      title: { zh: '冰中密令', en: 'The Order in the Ice' },
      lines: [
        {
          zh: '你贴近最前面那具冰壳。卷轴只露出一截，可上面的朱红批注已经看得清：「执行后封口，不留档案。」',
          en: 'You lean close to the front shell. Only part of the scroll shows, but the crimson annotation is readable: "After execution, seal mouths. Leave no archive."',
        },
        {
          zh: '被冻住的女骑士，眼睛始终跟着你的手在动。',
          en: 'The frozen woman knight\'s eyes track your hand as it moves.',
        },
      ],
      choices: [
        {
          id: 'melt',
          text: { zh: '用体温焐开卷轴外面的薄冰', en: 'Thaw the thin ice around the scroll with your breath' },
          outcome: {
            zh: '薄冰化开，卷轴滑出一半。上面还有一行被水渍糊掉的落款——「净化骑士长」。',
            en: 'The thin ice thaws and the scroll slides halfway out. A water-stained signature reads — "Purifier Captain".',
          },
          effect: 'clue',
          set: { clue_act13_captain_signature: true },
        },
        {
          id: 'swear',
          text: { zh: '对她点点头，算是应下', en: 'Nod to her, as if giving your word' },
          outcome: {
            zh: '她的眼睛慢慢眨了一下。冰壳里，传来一声极轻的呼气。',
            en: 'She blinks once, slowly. From within the shell comes the faintest exhale.',
          },
          effect: 'buff-damage',
        },
        {
          id: 'warm',
          text: { zh: '靠墙坐下，歇一口气', en: 'Sit against the wall and catch your breath' },
          outcome: {
            zh: '密室里静得能听见冰层生长的声音。',
            en: 'The chamber is so still you can hear the ice grow.',
          },
          effect: 'heal-small',
        },
      ],
    },
    {
      id: 'act13_ev03',
      act: 13,
      title: { zh: '道廷密令', en: 'The Synod\'s Secret Order' },
      lines: [
        {
          zh: '冰壳最薄的那一处裂开了，卷轴滑落下来。展开后，密令的末尾写着一句被朱笔圈了三遍的话。',
          en: 'The thinnest part of the shell splits and the scroll drops free. Unrolled, its last line is circled three times in red: 「信标可成门，亦可成神。」"The Beacon can become a gate, or a god."',
        },
        {
          zh: '密令抬头写着：「致信标重铸计划执行者：门若不开，则以锚为薪；锚若不足，则以人为锚。」',
          en: 'The order\'s header reads: "To the executor of the Beacon Reforging Plan: if the gate will not open, feed it an anchor; if anchors fall short, use people as anchors."',
        },
      ],
      choices: [
        {
          id: 'take',
          text: { zh: '收好密令（F4）', en: 'Secure the secret order (F4)' },
          outcome: {
            zh: '【F4 道廷密令 · 已取得】纸背还有一行小字：「艾莉娅·达里安，候选锚。」',
            en: '[F4 Synod Secret Order secured] On the back, a small line: "Aria Darian, candidate anchor."',
          },
          effect: 'clue',
          set: { fragment_F4: true, clue_act13_secret_order: true },
        },
        {
          id: 'copy',
          text: { zh: '只抄下关键段落，把原件留在冰上', en: 'Copy only the key passages and leave the original on the ice' },
          outcome: {
            zh: '你把「以人为锚」四个字抄了两遍。原件留在这队人身边，等他们自己来取。',
            en: 'You copy "use people as anchors" twice. The original stays with the squad, for them to claim.',
          },
          effect: 'clue',
          set: { fragment_F4: true, clue_act13_secret_order: true },
        },
        {
          id: 'burn',
          text: { zh: '就着引火符烧掉密令', en: 'Burn the order with a fire-talisman' },
          outcome: {
            zh: '火光触到纸页的一瞬，所有冰壳同时亮了起来——那不是你点着的火。',
            en: 'The instant flame touches paper, every shell lights up at once — that is not your fire.',
          },
          effect: 'ambush',
        },
      ],
    },
  ],

  bossIntro: {
    id: 'act13_boss_intro',
    act: 13,
    trigger: 'boss_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act13_open', holdMs: 1600, kenBurns: 'in', ambientFx: 'snow' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '最前面那具冰壳彻底碎裂。白袍女骑士长踏出冰屑，手中的霜刃在地面拖出一道白痕。',
          en: 'The front shell bursts completely. The white-robed woman knight steps out of the ice shards, her frost blade trailing a white scar across the floor.',
        },
        effect: 'shake',
      },
      line(
        'rin',
        'center',
        {
          zh: '「密令已读。按律，阅令者——封口。」',
          en: '"The order is read. By law, whoever reads it — is silenced."',
        },
        'portrait_rin',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「你们把自己人封进冰里，也是按律？」',
          en: '"You sealed your own squad in ice. By law as well?"',
        },
      ),
      line(
        'rin',
        'center',
        {
          zh: '「……按律。我封了他们，然后轮到我自己。可你——不该活着看到这些。」',
          en: '\"...By law. I sealed them, and then my turn. But you — you should not be alive to see this.\"',
        },
        'portrait_rin',
      ),
    ],
  },

  bossOutro: {
    id: 'act13_boss_outro',
    act: 13,
    trigger: 'boss_outro',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '霜刃断成两截。凛霜跪在碎冰里，白袍上的道廷徽记被霜水一点点洗掉。',
          en: 'The frost blade snaps in two. Rin drops into the ice shards, and the Synod crest on her white robe is washed away bit by bit in the melt.',
        },
      },
      line(
        'rin',
        'center',
        {
          zh: '「……密令不是命令。是一份……名单。名字被写在上面的人，都要被冻起来。」',
          en: '\"...The order is not a command. It is a... list. Whoever\'s name is written on it gets frozen.\"',
        },
        'portrait_rin',
      ),
      line(
        'rin',
        'center',
        {
          zh: '「我签了字。所以轮到我的时候，没人来问我愿不愿意。」',
          en: '\"I signed it. So when my turn came, no one asked whether I was willing.\"',
        },
        'portrait_rin',
      ),
      {
        kind: 'cg',
        cg: 'cg_act13_close',
        holdMs: 2600,
        kenBurns: 'out',
        ambientFx: 'snow',
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球凑近半张烧焦的密令，用爪子按住一角。）',
          en: '(Soot noses up to the half-scorched order and pins a corner under a paw.)',
        },
        'portrait_cat',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「信标可成门，亦可成神……艾莉娅的名字，就在密令背面。下一站，霜镜回廊。」',
          en: '"The Beacon can become a gate, or a god... and Aria\'s name is on the back. Next stop, the Mirror Gallery."',
        },
      ),
    ],
  },

  outro: {
    id: 'act13_outro',
    act: 13,
    trigger: 'act_outro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act13_close', holdMs: 2400, kenBurns: 'in', ambientFx: 'snow' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '先遣队的冰壳一具具熄灭。你手里多了两卷东西：一卷密令，一张通往更高处的霜图。',
          en: 'The vanguard\'s shells go dark one by one. Two things are in your hands now: the secret order, and a frost chart to higher ground.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '霜图背面画着一条路，路的尽头是一个镜面般的标记，旁边写着：「别信镜里的自己。」',
          en: 'On the back of the chart runs a road ending at a mirror-like mark, beside the words: "Do not trust the self in the glass."',
        },
        effect: 'flash',
      },
      { kind: 'fade', to: 'black', ms: 500 },
    ],
    next: 'act14_intro',
  },

  hubAfter: {
    id: 'hub_after_act13',
    act: 13,
    trigger: 'hub_interlude',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_prologue_beacon', holdMs: 1800, kenBurns: 'in', ambientFx: 'mist' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '你把道廷密令摊在圣所的石台上。火盆猛地一跳，映得整面墙都亮了。',
          en: 'You spread the Synod order on the Sanctuary\'s stone table. The brazier leaps and lights the whole wall.',
        },
      },
      line(
        'keeper',
        'left',
        {
          zh: '「可成门，亦可成神……他们不是在修封印。他们是在养一样东西。档案台把密令收进去了——从今往后，有些名字你可以在里面查。」',
          en: '\"A gate, or a god... They are not mending a seal. They are raising something. The archive desk has taken the order in — from now on, some names can be looked up inside.\"',
        },
        'portrait_npc_vigil',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '【档案台 · 中变：新增「道廷密令」可查条目；铁砧火更稳了。】',
          en: '[Archive desk — mid upgrade: "Synod Secret Orders" now searchable; the Anvil\'s fire burns steadier.]',
        },
        effect: 'flash',
      },
      line(
        'ash',
        'right',
        {
          zh: '「密令背面写着『候选锚』。艾莉娅。他们还打算拿她做什么？」',
          en: '"The back of the order says \'candidate anchor\'. Aria. What else do they mean to do with her?"',
        },
      ),
      line(
        'soot',
        'left',
        {
          zh: '（煤球跳上石台，蹲在密令旁，尾巴把「候选锚」三个字扫了又扫。）',
          en: '(Soot leaps onto the table and sits by the order, tail sweeping over the words "candidate anchor" again and again.)',
        },
        'portrait_cat',
      ),
    ],
  },
};
