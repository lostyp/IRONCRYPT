import type { LocalizedText } from '../types';
import type { ActBundle, CutsceneBeat } from './types';

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  sevil: { zh: '焚旗官·塞维尔', en: 'Banner-Burner Sevil' },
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

export const ACT10: ActBundle = {
  act: 10,
  volume: 'catacombs',
  title: { zh: '焚旗与霜', en: 'Burnt Banners, Coming Frost' },
  boss: { id: 'boss_act10_sevil', name: N.sevil, kind: 'mid' },

  intro: {
    id: 'act10_intro',
    act: 10,
    trigger: 'act_intro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act10_open', holdMs: 2800, kenBurns: 'in', ambientFx: 'embers' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '封印外殿之后的甬道里，守墓骑士团的战旗被一面面扯下来，堆成一座小山，正在烧。',
          en: 'In the passage beyond the outer seal, Warden banners have been torn down one by one and piled into a burning heap.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '火堆旁站着几个披净袍的人，正把烧剩的旗杆一根根折断，动作熟练得像在做一件日常的活。',
          en: 'Purifiers stand by the fire, snapping the burnt poles one by one with the ease of routine work.',
        },
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球盯着火堆，胡须被热气吹得向后倒。）',
          en: '(Soot stares at the fire, whiskers blown back by the heat.)',
        },
        'portrait_cat',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「三年前屠村，三年后烧旗。道廷倒是很擅长替人收尾。」',
          en: '"A massacre three years ago, banners burning now. The Synod is very good at tidying up after itself."',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '甬道尽头传来一阵极轻的碎裂声。石壁上的霜正在变厚——不是冬天的霜，是从地底往上爬的。',
          en: 'From the end of the passage comes a faint cracking. Frost thickens on the walls — not winter frost, but frost climbing up from below.',
        },
      },
      line(
        'sevil',
        'center',
        {
          zh: '「看得挺仔细。可惜，看清楚了也带不出去。」',
          en: '"You look closely. A pity — seeing it clearly will not get you out."',
        },
        'portrait_npc_page',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '火堆后走出一个瘦高的净袍官员，手里提着一只还在滴油的灯。',
          en: 'From behind the fire steps a tall, lean Purifier official, carrying a lamp still dripping oil.',
        },
      },
      { kind: 'fade', to: 'black', ms: 450 },
    ],
  },

  events: [
    {
      id: 'act10_ev01',
      act: 10,
      title: { zh: '旗堆里的名字', en: 'Names in the Banner Pyre' },
      lines: [
        {
          zh: '火堆边缘有一角没烧透的旗布，上面还留着一行绣名：「北境守备队·第三列」。',
          en: 'At the edge of the pyre lies a corner of unsinged banner cloth, still bearing stitched letters: "Northern Garrison, Third Rank".',
        },
        {
          zh: '旗布背面用炭笔写着：「我们不是叛徒。旗是被人换掉的。」',
          en: 'On the back, in charcoal: "We are not traitors. The banner was swapped."',
        },
      ],
      choices: [
        {
          id: 'save',
          text: { zh: '把没烧透的旗布抽出来收好', en: 'Pull the unsinged cloth out and keep it' },
          outcome: {
            zh: '旗布上还有灰烬的温度。这面旗，总得有人带回去。',
            en: 'The cloth still holds the heat of ash. Someone has to carry this banner home.',
          },
          effect: 'clue',
          set: { clue_act10_banner_cloth: true },
        },
        {
          id: 'stomp',
          text: { zh: '踩灭火堆，别再让它烧下去', en: 'Stamp out the pyre' },
          outcome: {
            zh: '火熄了。焦味里混进一点湿冷的土腥气——霜已经到了。',
            en: 'The fire dies. A damp, cold smell of earth joins the char — the frost has arrived.',
          },
          effect: 'buff-shield',
        },
        {
          id: 'warm',
          text: { zh: '在火堆边暖一暖手', en: 'Warm your hands at the pyre' },
          outcome: {
            zh: '掌心回暖，你才发觉手指一直在抖。',
            en: 'As your palms warm, you notice your fingers have been shaking.',
          },
          effect: 'heal-small',
        },
      ],
    },
    {
      id: 'act10_ev02',
      act: 10,
      title: { zh: '焚旗官的账册', en: 'The Burner\'s Ledger' },
      lines: [
        {
          zh: '甬道边的木箱里塞着一本账册，记的不是钱，是「已焚旗面数」「已销名册卷数」「待焚：霜窟」。',
          en: 'In a crate by the passage lies a ledger. It records no money, only "banners burned", "rosters destroyed", and "pending: Frost Hollow".',
        },
        {
          zh: '最后一页的墨还是湿的：「霜窟中仍有活口，须以旧法封口。」',
          en: 'The last page\'s ink is still wet: "The Hollow still has survivors. Seal them by the old method."',
        },
      ],
      choices: [
        {
          id: 'copy',
          text: { zh: '把账册最后几页抄下来', en: 'Copy the last pages of the ledger' },
          outcome: {
            zh: '「霜窟中仍有活口」——这是三年来第一句像希望的话。',
            en: '"The Hollow still has survivors" — the first hopeful words in three years.',
          },
          effect: 'clue',
          set: { clue_act10_ledger: true },
        },
        {
          id: 'ammo',
          text: { zh: '搜走木箱底下的补给', en: 'Take the supplies under the crate' },
          outcome: {
            zh: '几枚符文弹、两瓶冻得发稠的药剂，还有一小袋银币。',
            en: 'A few rune rounds, two vials thickened by cold, and a small pouch of silver.',
          },
          effect: 'gold-small',
        },
        {
          id: 'burn',
          text: { zh: '把账册扔回火堆', en: 'Throw the ledger back into the pyre' },
          outcome: {
            zh: '纸页卷起来，那些数字在火里一个个消失。',
            en: 'The pages curl, and the numbers vanish one by one in the fire.',
          },
          effect: 'energy-small',
        },
      ],
    },
  ],

  bossIntro: {
    id: 'act10_boss_intro',
    act: 10,
    trigger: 'boss_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act10_open', holdMs: 1600, kenBurns: 'in', ambientFx: 'embers' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '塞维尔把灯举高，火光在他脸上投下两道深沟。他身后的霜，正顺着墙往上爬。',
          en: 'Sevil raises the lamp; the flame casts two deep furrows on his face. Behind him the frost climbs the wall.',
        },
        effect: 'flash',
      },
      line(
        'sevil',
        'center',
        {
          zh: '「道廷不需要英雄，只需要干净的史书。你活着，史书就脏了。」',
          en: '"The Synod needs no heroes, only clean histories. While you live, the history stays dirty."',
        },
        'portrait_npc_page',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「那就让史书脏一次。」',
          en: '"Then let the history be dirty for once."',
        },
      ),
      line(
        'sevil',
        'center',
        {
          zh: '「很好。烧完这面旗，就轮到你的名字。」',
          en: '"Excellent. Once this banner burns, your name is next."',
        },
        'portrait_npc_page',
      ),
    ],
  },

  bossOutro: {
    id: 'act10_boss_outro',
    act: 10,
    trigger: 'boss_outro',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '灯摔在石地上，油泼开，火顺着裂缝烧成一条细长的线，又很快被霜压灭。',
          en: 'The lamp strikes the stone; oil spreads, fire threads along the cracks — then the frost smothers it.',
        },
      },
      line(
        'sevil',
        'center',
        {
          zh: '「……霜……已经下来了……你们都会……被冻在门这边……」',
          en: '"...The frost... is already down here... you will all... freeze on this side of the gate..."',
        },
        'portrait_npc_page',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '他最后看了一眼那座烧塌的旗堆，眼里的东西忽然松了。',
          en: 'He glances one last time at the collapsed pyre, and something in his eyes lets go.',
        },
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球绕到甬道尽头，对着向下的石阶叫了一声。）',
          en: '(Soot trots to the passage\'s end and calls down the descending steps.)',
        },
        'portrait_cat',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「霜窟还有活口。走，趁霜还没封死路。」',
          en: '"There are still survivors in the Hollow. Move, before the frost seals the way."',
        },
      ),
    ],
  },

  outro: {
    id: 'act10_outro',
    act: 10,
    trigger: 'act_outro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act10_close', holdMs: 2600, kenBurns: 'out', ambientFx: 'snow' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '石阶向下延伸，霜层一寸寸加厚，最后连脚印都留不下来。',
          en: 'The steps descend, the frost thickening inch by inch until even footprints no longer hold.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '铁墓在上方合拢。石墓卷，到此为止。',
          en: 'The Iron Crypt closes above. Here ends the Catacombs.',
        },
        effect: 'flash',
      },
      line(
        'ash',
        'right',
        {
          zh: '「尤里安……初代锚定者。他到底在霜下守了多久？」',
          en: '"Yurian... the first Anchor. How long has he held the frost below?"',
        },
      ),
      line(
        'soot',
        'left',
        {
          zh: '（煤球停在最后一级台阶上，回头看你，像在等一个决定。）',
          en: '(Soot stops on the last step and looks back at you, as if waiting for a decision.)',
        },
        'portrait_cat',
      ),
      { kind: 'fade', to: 'black', ms: 600 },
    ],
    next: 'act11_intro',
  },
};
