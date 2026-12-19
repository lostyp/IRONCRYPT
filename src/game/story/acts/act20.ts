import type { LocalizedText } from '../types';
import type { ActBundle, CutsceneBeat } from './types';

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  herald: { zh: '导火使者·绯红先驱', en: 'Fusebearer, Scarlet Vanguard' },
  scout: { zh: '米兰达的探子', en: 'Miranda\'s Scout' },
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

export const ACT20: ActBundle = {
  act: 20,
  volume: 'frost',
  title: { zh: '导火之线', en: 'The Fuse' },
  boss: { id: 'boss_act20_fusebearer', name: N.herald, kind: 'mid' },

  intro: {
    id: 'act20_intro',
    act: 20,
    trigger: 'act_intro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act20_open', holdMs: 2800, kenBurns: 'in', ambientFx: 'embers' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '霜窟通往外环的栈道悬在深渊之上。栈道尽头，一个披着绯红斗篷的人蹲在栏杆边，手里攥着一截滋滋燃烧的导火索。',
          en: 'The walkway from the Frost Crypt to the outer ring hangs over an abyss. At its end, a figure in a scarlet cloak crouches by the rail, a hissing fuse in hand.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '火线沿着栈道一路烧向远处。极远处的天空，黑曜堡的方向，被撕开了一道细长的红。',
          en: 'The fuse runs burning down the walkway into the distance. In the far sky toward the Obsidian Citadel, a thin red rift has been torn open.',
        },
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球的毛被热风燎得向后倒去。它伏低身子，喉咙里滚出嘶声。）',
          en: '(A hot wind scorches Soot\'s fur flat. The cat crouches low, a hiss in its throat.)',
        },
        'portrait_cat',
      ),
      line(
        'scout',
        'left',
        {
          zh: '「——米兰达大人说了，黑曜堡的门，要由这条线亲手牵开！」',
          en: '"—Lady Miranda says the gates of the Obsidian Citadel shall be opened by this fuse and no other!"',
        },
        'portrait_npc_page',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「米兰达。她终于肯让自己的名字露面了。」',
          en: '"Miranda. At last she lets her own name show."',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '探子笑笑，把导火索狠狠按进火里，转身便逃。火线“嗖”地一响，烧得更急了。',
          en: 'The scout grins, jams the fuse hard into the flame, and runs. With a hiss the fuse races faster.',
        },
        effect: 'flash',
      },
      { kind: 'fade', to: 'black', ms: 450 },
    ],
  },

  events: [
    {
      id: 'act20_ev01',
      act: 20,
      title: { zh: '栈道上的火线', en: 'The Fuse on the Walkway' },
      lines: [
        {
          zh: '栈道木板间嵌着一条浸了油的导火索，从脚下一路铺向虚空的尽头。每隔一段，就有一个绯红的结。',
          en: 'An oil-soaked fuse runs between the walkway\'s planks from beneath your feet into the void. Every span or so, it bears a crimson knot.',
        },
        {
          zh: '火已经烧过了大半。你蹲下去看，最近的结上竟系着一张折得很小的字条。',
          en: 'The flame has eaten most of it. You crouch: knotted to the nearest one is a tiny folded note.',
        },
      ],
      choices: [
        {
          id: 'read',
          text: { zh: '解下字条，展开细读', en: 'Untie and unfold the note' },
          outcome: {
            zh: '纸上只有一行字：「门开之后，只留一个名字。——米兰达」',
            en: 'One line only: "When the gate opens, only one name shall remain. —Miranda"',
          },
          effect: 'clue',
          set: { clue_act20_miranda_note: true },
        },
        {
          id: 'cut',
          text: { zh: '蹲下掐断正在烧的那一截', en: 'Crouch and pinch off the burning span' },
          outcome: {
            zh: '火线在你手里灭了一小截，可更前面还有火在烧。你听见远处传来一声轻笑。',
            en: 'A short span dies under your fingers, yet farther ahead the fire still runs. From afar comes a soft laugh.',
          },
          effect: 'buff-shield',
        },
        {
          id: 'warm',
          text: { zh: '借着火光暖一暖被燎红的手背', en: 'Warm your scorched knuckles at the flame' },
          outcome: {
            zh: '热风逼得人睁不开眼。你把呼吸压匀，手指总算不再发抖。',
            en: 'The hot wind stings your eyes. You level your breath, and your fingers finally stop shaking.',
          },
          effect: 'heal-small',
        },
      ],
    },
    {
      id: 'act20_ev02',
      act: 20,
      title: { zh: '探子遗落的信囊', en: 'The Scout\'s Dropped Pouch' },
      lines: [
        {
          zh: '栈道边的栏杆上挂着一只被扯断的信囊，里面还剩几张写满标记的纸条，像是来不及销毁。',
          en: 'A torn pouch hangs on the walkway rail, still holding marked slips the scout had no time to destroy.',
        },
        {
          zh: '最上面一张画着黑曜堡外环的简图，标注着三个字：「先烧外」——下一站，黑曜堡外环。',
          en: 'The top slip shows a sketch of the Citadel\'s outer ring, marked with three words: "Burn outer first" — next stop, the Obsidian Outer Ring.',
        },
      ],
      choices: [
        {
          id: 'keep',
          text: { zh: '把简图与纸条收好', en: 'Pocket the sketch and slips' },
          outcome: {
            zh: '图上还标着几个道廷的符戒点位。你记下了它们的位置。',
            en: 'The map also marks several Synod rune-ring posts. You commit their places to memory.',
          },
          effect: 'clue',
          set: { clue_act20_outer_map: true },
        },
        {
          id: 'grenade',
          text: { zh: '搜走信囊里剩下的几枚引火弹', en: 'Take the remaining fire-bombs from the pouch' },
          outcome: {
            zh: '引火弹外壳粗糙，可握在手里沉甸甸的，叫人安心。',
            en: 'The fire-bombs are crude shells, heavy in the hand, and steadying.',
          },
          effect: 'buff-damage',
        },
        {
          id: 'coins',
          text: { zh: '检查信囊夹层', en: 'Check the pouch\'s hidden lining' },
          outcome: {
            zh: '夹层里塞着几枚银币，像是谁给自己留的跑路钱。',
            en: 'A few silver coins are stuffed in the lining — escape money someone saved for themselves.',
          },
          effect: 'gold-small',
        },
      ],
    },
  ],

  bossIntro: {
    id: 'act20_boss_intro',
    act: 20,
    trigger: 'boss_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act20_open', holdMs: 1600, kenBurns: 'in', ambientFx: 'embers' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '栈道尽头的阴影里站起一个高大的身影。绯红斗篷下的手甲烙着引火的纹路，每走一步，脚边木板就亮起一点火星。',
          en: 'A tall figure rises from the shadows at the walkway\'s end. The gauntlet under the scarlet cloak is branded with fire-runes; every step sparks the planks.',
        },
        effect: 'shake',
      },
      line(
        'herald',
        'center',
        {
          zh: '「火线既燃，不可回头。你的名字，就留在这条线的终点吧。」',
          en: '"Once the fuse burns, there is no turning back. Let your name rest at the line\'s end."',
        },
      ),
      line(
        'ash',
        'right',
        {
          zh: '「火线的终点，我自己去。不是替你烧出来的。」',
          en: '"I will go to the line\'s end myself. Not burn a road for you."',
        },
      ),
      line(
        'herald',
        'center',
        {
          zh: '「那就让火来答。」',
          en: '"Then let the fire answer."',
        },
      ),
    ],
  },

  bossOutro: {
    id: 'act20_boss_outro',
    act: 20,
    trigger: 'boss_outro',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '绯红斗篷落进深渊，下坠时被风扯成一片火。他最后的声音从下面传上来，还在笑。',
          en: 'The scarlet cloak falls into the abyss, the wind ripping it into a sheet of flame. His last voice rises from below, still laughing.',
        },
      },
      line(
        'herald',
        'center',
        {
          zh: '「……火烧不完了……可门已经开了……米兰达大人的名字……已经在门那边等着你了！」',
          en: '"...The fire cannot be put out now... but the gate is open... Lady Miranda\'s name... already waits for you beyond it!"',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '你踩灭了最后一截还在烧的导火索。栈道尽头的虚空里，黑曜堡的轮廓在红雾中缓缓显形。',
          en: 'You stamp out the last burning span. In the void beyond the walkway, the shape of the Obsidian Citadel slowly shows through red mist.',
        },
        effect: 'flash',
      },
      {
        kind: 'cg',
        cg: 'cg_act20_close',
        holdMs: 2800,
        kenBurns: 'out',
        ambientFx: 'rift',
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '通往黑曜堡的深渊之门，开始一寸一寸张开。门缝里透出的，是焚心的红光。',
          en: 'The abyss-gate to the Obsidian Citadel opens inch by inch. What seeps through its seam is a heart-burning red.',
        },
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球站在栈道尽头，仰头看着那道红缝，尾巴慢慢收紧了。）',
          en: '(Soot stands at the walkway\'s end, head tilted up at the red seam, tail slowly tightening.)',
        },
        'portrait_cat',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「米兰达。你把自己的名字，写在了那扇门的门楣上。」',
          en: '"Miranda. You wrote your own name on that gate\'s lintel."',
        },
      ),
    ],
  },

  outro: {
    id: 'act20_outro',
    act: 20,
    trigger: 'act_outro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act20_close', holdMs: 2600, kenBurns: 'in', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '霜窟卷，到此为止。你身后是化尽的霜和三千年的旧账；你面前，是一扇正在张开的红门。',
          en: 'Here ends the Frost Crypt. Behind you lie melted frost and three thousand years of old debts; before you, a red gate opening.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '【卷二 · 霜窟卷 · 完 → 卷三 · 黑曜堡卷】',
          en: '[Volume II — The Frost Crypt: end → Volume III — The Obsidian Citadel]',
        },
        effect: 'flash',
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '黑曜石外环被改成仪场，符文一圈圈缠上封印。道廷已把圣城残骸变成改写信标的工坊。',
          en: 'The obsidian outer ring has been remade into a rite-ground, rune-rings wound around the seal. The Synod has turned the ruins of the holy city into a forge for rewriting the Beacon.',
        },
      },
      { kind: 'fade', to: 'black', ms: 600 },
    ],
    next: 'act21_intro',
  },
};
