import type { LocalizedText } from '../types';
import type { ActBundle, CutsceneBeat } from './types';

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  golem: { zh: '熔芯巨偶', en: 'Core-Furnace Golem' },
  yurian: { zh: '尤里安残魂', en: 'Yurian\'s Remnant' },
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

export const ACT17: ActBundle = {
  act: 17,
  volume: 'frost',
  title: { zh: '王陵铸坊', en: 'Royal Forge' },
  boss: { id: 'boss_act17_core', name: N.golem, kind: 'mid' },

  intro: {
    id: 'act17_intro',
    act: 17,
    trigger: 'act_intro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act17_open', holdMs: 2800, kenBurns: 'in', ambientFx: 'embers' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '王陵铸坊比想象中大得多。穹顶之下，一座原型熔炉像心脏一样缓慢地起伏，炉膛中央悬着一簇金色的火——黎明之火。',
          en: 'The Royal Forge is far larger than expected. Beneath the dome a prototype furnace heaves slowly like a heart, and at its core hangs a golden flame — the Dawnfire.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '炉壁上的铜齿轮自行转动，一锤一锤地锻打着齿环，发出三千年未停的声响。',
          en: 'Brass gears turn of their own accord, hammering rings tooth by tooth, a sound that has not stopped in three thousand years.',
        },
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球第一次主动靠近热源。它走到炉前，坐下，眯起了眼睛。）',
          en: '(For the first time Soot approaches heat willingly. The cat pads to the furnace, sits, and narrows its eyes.)',
        },
        'portrait_cat',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '炉膛的浮雕上刻着旧铭文：「为此炉所造之物，非为毁门，为补门。」',
          en: 'The furnace\'s relief bears an old inscription: "What this forge was built for was not to break the gate, but to mend it."',
        },
        effect: 'flash',
      },
      line(
        'ash',
        'right',
        {
          zh: '「补门……这才对。信标本来是为了修复封印造的——是道廷把它改成了别的东西。」',
          en: '"Mend the gate... that is right. The Beacon was made to repair the seal — the Synod twisted it into something else."',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '铸坊深处的阴影里，一双烧红的眼睛睁开了。锻锤声停了一拍，又重重落下来。',
          en: 'Deep in the forge\'s shadow, two red-hot eyes open. The hammering falters a beat, then falls again, heavy.',
        },
      },
      { kind: 'fade', to: 'black', ms: 450 },
    ],
  },

  events: [
    {
      id: 'act17_ev01',
      act: 17,
      title: { zh: '原型熔炉', en: 'The Prototype Furnace' },
      lines: [
        {
          zh: '炉壁的铜牌上列着「信标重铸计划」的初版工序：第一步，补裂；第二步，校纹；第三步，封门。没有第四步。',
          en: 'Copper plates on the furnace wall list the first version of the Beacon Reforging Plan: first, mend the crack; second, align the marks; third, seal the gate. No fourth step.',
        },
        {
          zh: '第三步后面的第四步，被人用凿子生生削掉了，铜面还留着新茬。',
          en: 'A fourth step after the third was chiselled clean away, leaving raw copper still bright.',
        },
      ],
      choices: [
        {
          id: 'rub',
          text: { zh: '用纸和炭笔拓下被削掉的区域', en: 'Take a rubbing of the chiselled area' },
          outcome: {
            zh: '拓片上一个模糊的字形慢慢显出来——不是「封」，而是「铸」。第四步是「铸门」。',
            en: 'A blurred character slowly surfaces on the rubbing — not "seal", but "forge". The fourth step was "forge the gate".',
          },
          effect: 'clue',
          set: { clue_act17_fourth_step: true },
        },
        {
          id: 'warm',
          text: { zh: '在炉边把冻僵的手烤热', en: 'Warm your frozen hands at the furnace' },
          outcome: {
            zh: '热气顺着指骨往上爬，你深深呼出一口白雾。',
            en: 'Heat climbs through your knuckles and you breathe out a long plume of white.',
          },
          effect: 'heal-small',
        },
        {
          id: 'feed',
          text: { zh: '往炉口添一块无烟煤', en: 'Feed a lump of smokeless coal to the furnace' },
          outcome: {
            zh: '炉火“轰”地亮了一截，金色的火焰颤了颤，像是在朝你点头。',
            en: 'The fire surges brighter for a moment; the golden flame trembles, as if nodding to you.',
          },
          effect: 'buff-damage',
        },
      ],
    },
    {
      id: 'act17_ev02',
      act: 17,
      title: { zh: '铸坊图纸', en: 'Forgemaster\'s Plans' },
      lines: [
        {
          zh: '铸坊角落的铁架上摊着成卷的图纸，最上面一卷标题是《重铸计划 · 真本》，页边密密麻麻写满了批注。',
          en: 'Rolled plans crowd the iron racks in the corner. The top roll is titled "The Reforging Plan, True Copy", its margins packed with annotations.',
        },
        {
          zh: '「门可补，不可替。若以抵押之，则门失其意，深渊可假门而行。」',
          en: '"A gate may be mended, never replaced. Pledge against it, and the gate loses its meaning; the Abyss may walk through it in disguise."',
        },
      ],
      choices: [
        {
          id: 'read',
          text: { zh: '把真本从头到尾读一遍', en: 'Read the true copy end to end' },
          outcome: {
            zh: '读到末尾，你抬起头，炉火的光在纸上落了一层金。你终于明白了「可成门，亦可成神」是怎么被改出来的。',
            en: 'At the end you look up, firelight gilding the page. At last you see how "can become a gate, or a god" was twisted out of this.',
          },
          effect: 'clue',
          set: { clue_act17_true_copy: true },
        },
        {
          id: 'pocket',
          text: { zh: '把真本收进怀里', en: 'Tuck the true copy into your coat' },
          outcome: {
            zh: '纸上还带着炉火的温度。它比任何一柄剑都重。',
            en: 'The paper still holds the furnace\'s warmth. It is heavier than any blade.',
          },
          effect: 'buff-shield',
        },
        {
          id: 'part',
          text: { zh: '只抄下「补门」那几行，继续赶路', en: 'Copy only the "mend the gate" lines and move on' },
          outcome: {
            zh: '你把那几行字念了两遍，记进了骨头里。',
            en: 'You read the lines twice and set them in memory.',
          },
          effect: 'energy-small',
        },
      ],
    },
  ],

  bossIntro: {
    id: 'act17_boss_intro',
    act: 17,
    trigger: 'boss_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act17_open', holdMs: 1600, kenBurns: 'in', ambientFx: 'embers' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '一尊比人高出三倍的巨偶从炉后迈出，胸口的炉膛里烧着金色的火，每走一步都震落天花板上的灰。',
          en: 'A golem three times a man\'s height steps from behind the furnace, golden fire burning in its chest-cage, shaking dust loose from the ceiling with every stride.',
        },
        effect: 'shake',
      },
      line(
        'golem',
        'center',
        {
          zh: '「铸坊……重地……非铸者……不得近火。」',
          en: '"The Forge... is hallowed ground... none but its smiths... may near the fire."',
        },
      ),
      line(
        'yurian',
        'left',
        {
          zh: '「它叫熔芯巨偶。王陵的铸匠造它，是为了不让火被抢走，不是不让它被人用！」',
          en: '"It is the Core-Furnace Golem. The royal smiths built it to keep the fire from being stolen — not from being used!"',
        },
        'portrait_archlich',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「那今天，我替它把这道规矩改一改。」',
          en: '"Then today I will help it rewrite that rule."',
        },
      ),
    ],
  },

  bossOutro: {
    id: 'act17_boss_outro',
    act: 17,
    trigger: 'boss_outro',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '巨偶的胸口裂开，炉芯里那簇火却没有熄灭——它离开残躯，缓缓浮到半空。',
          en: 'The golem\'s chest cracks open, yet the fire in its core does not die — it leaves the broken body and drifts slowly up.',
        },
      },
      line(
        'golem',
        'center',
        {
          zh: '「……炉……火在……则……铸坊在……」',
          en: '"...While the furnace-fire... endures... the Forge endures..."',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '炉台上的真本图纸被气浪掀起，正好落在你脚边。封面烫着一个褪色的金印：「补」。',
          en: 'The blast lifts the true copy from the furnace table and drops it at your feet. On its cover glints a faded gold stamp: "Mend".',
        },
        effect: 'flash',
      },
      line(
        'yurian',
        'left',
        {
          zh: '「拿着它。这是信标重铸计划的真本——道廷手里的那一份，是被改过的。炉火的路已经通了，去前庭，火在那儿等你。」',
          en: '"Take it. This is the true Reforging Plan — the Synod\'s copy is the altered one. The furnace road is open; the fire waits for you at the forecourt."',
        },
        'portrait_archlich',
      ),
      line(
        'soot',
        'left',
        {
          zh: '（煤球绕着浮在半空的炉火转了个圈，毛发被烤得蓬松起来。）',
          en: '(Soot circles the drifting furnace-fire, fur fluffing up from the heat.)',
        },
        'portrait_cat',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '【熔炉 · 重铸权能已解锁（Meta）】',
          en: '[Meta unlock: Forge — Reforging Authority]',
        },
        effect: 'flash',
      },
      line(
        'ash',
        'right',
        {
          zh: '「信标重铸计划·真本……道廷改掉的，是第四步。」',
          en: '"The Reforging Plan, true copy... what the Synod altered was the fourth step."',
        },
      ),
    ],
  },

  outro: {
    id: 'act17_outro',
    act: 17,
    trigger: 'act_outro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act17_open', holdMs: 2400, kenBurns: 'out', ambientFx: 'embers' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '巨偶的残骸沉进熔渣。铸坊深处的金门在你面前打开，门外通向一片开阔的前庭——万级台阶的顶端，有人正举着一支火把。',
          en: 'The golem\'s remains sink into slag. A golden door opens at the forge\'s back onto a wide forecourt — at the head of ten thousand steps, someone raises a torch.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '【熔炉 · 重铸权能已解锁】',
          en: '[Forge — Reforging Authority unlocked]',
        },
        effect: 'flash',
      },
      { kind: 'fade', to: 'black', ms: 500 },
    ],
    next: 'act18_intro',
  },
};
