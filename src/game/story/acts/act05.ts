import type { LocalizedText } from '../types';
import type { ActBundle, CutsceneBeat } from './types';

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  kaelen: { zh: '凯伦', en: 'Kaelen' },
  cage: { zh: '笼主·符文执手', en: 'Cage-Master, Hand of Runework' },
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

export const ACT05: ActBundle = {
  act: 5,
  volume: 'catacombs',
  title: { zh: '净化骑士团', en: 'Purifier Vanguard' },
  boss: { id: 'boss_act05_cagemaster', name: N.cage, kind: 'mid' },

  intro: {
    id: 'act05_intro',
    act: 5,
    trigger: 'act_intro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'cg',
        cg: 'cg_act05_open',
        holdMs: 2800,
        kenBurns: 'in',
        ambientFx: 'embers',
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '铁墓深处竟扎着一座道廷军营：净袍旗、临时火把、成排的符文囚笼。',
          en: 'Deep in the Crypt stands a Synod camp: Purifier banners, temporary torches, rows of rune-carved cages.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '笼子里关着半透明的守墓亡魂，每一个都在无声地重复同一个字：「门」。',
          en: 'Inside the cages translucent Warden wraiths repeat one silent word: "Gate".',
        },
      },
      line(
        'kaelen',
        'left',
        {
          zh: '「嘘——别踩到符文线！我是凯伦，两天前从这身净袍里逃出来的。」',
          en: '"Shh — mind the rune wire! I\'m Kaelen. I slipped out of this white robe two days ago."',
        },
        'portrait_npc_falcon',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「道廷的逃兵？为什么帮我？」',
          en: '"A Synod deserter? Why help me?"',
        },
      ),
      line(
        'kaelen',
        'left',
        {
          zh: '「他们让我押送这些囚笼，可笼子里关的全是守墓骑士的亡魂。我不是来替圣座清理旧账的。」',
          en: '"They had me escort these cages, but they hold Warden wraiths. I did not sign up to clean up the High Seat\'s old debts."',
        },
        'portrait_npc_falcon',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '军营中央最高的那只囚笼里，封着一卷发光的羊皮纸。',
          en: 'In the tallest cage at the camp\'s center glows a single sealed parchment.',
        },
      },
      line(
        'kaelen',
        'left',
        {
          zh: '「那是他们要运回圣座的卷一残页——「信标重铸计划」。钥匙在笼主手里。」',
          en: '"That\'s a torn page they\'re shipping to the High Seat — the "Beacon Reforging Plan". The cage-master holds the key."',
        },
        'portrait_npc_falcon',
      ),
      { kind: 'fade', to: 'black', ms: 450 },
    ],
  },

  events: [
    {
      id: 'act05_ev01',
      act: 5,
      title: { zh: '符文囚笼', en: 'The Rune Cages' },
      lines: [
        {
          zh: '一只破裂的囚笼歪在道旁，笼里的亡魂已经散了，只剩铁条上还在跳动的符文。',
          en: 'A cracked cage leans beside the path. Its wraith has already fled; runes still flicker on the bars.',
        },
        {
          zh: '笼底压着半截道廷制式腰牌，主人名字被磨掉了，只留着「押运第三队」。',
          en: 'Under the cage lies half a Synod issue-tag, its owner\'s name ground off, only "Escort Team Three" left.',
        },
      ],
      choices: [
        {
          id: 'study',
          text: { zh: '描下符文纹路', en: 'Trace the rune pattern' },
          outcome: {
            zh: '你认出这是用来锁魂的旧符文——道廷在量产对付守墓骑士的办法。',
            en: 'You recognize old soul-binding runes — the Synod is mass-producing ways to counter the Wardens.',
          },
          effect: 'clue',
          set: { clue_act05_runes: true },
        },
        {
          id: 'free',
          text: { zh: '把囚笼里的残余魂火放出来', en: 'Release the leftover soulfire from the cage' },
          outcome: {
            zh: '一缕暖意钻入掌心，你紧绷的肩颈松了下来。',
            en: 'A thread of warmth sinks into your palm; your tight shoulders ease.',
          },
          effect: 'heal-small',
        },
        {
          id: 'loot',
          text: { zh: '搜走囚笼旁散落的补给', en: 'Gather the supplies scattered by the cage' },
          outcome: {
            zh: '押运队留下的金币和能量药剂，够撑过一阵。',
            en: 'Coins and energy vials left by the escort will last a while.',
          },
          effect: 'energy-small',
        },
      ],
    },
    {
      id: 'act05_ev02',
      act: 5,
      title: { zh: '前哨的火堆', en: 'The Outpost Fire' },
      lines: [
        {
          zh: '营地边缘的火堆旁散着几张被撕碎的净袍布条，上面还滴着没干的血。',
          en: 'By a fire at the camp\'s edge lie torn strips of Purifier cloth, still beaded with wet blood.',
        },
        {
          zh: '其中一条里裹着一枚烧黑的狗牌，背面刻着：「净化令第九号·执行记录」。',
          en: 'One strip wraps a scorched dog tag; on its back: "Purge Order No. 9 — Execution Log".',
        },
      ],
      choices: [
        {
          id: 'read',
          text: { zh: '展开烧黑的执行记录', en: 'Unfold the scorched execution log' },
          outcome: {
            zh: '记录写着：「目标：北境村庄。执行：净袍百夫长·凛。善后：嫁祸通缉犯灰烬。」',
            en: 'It reads: "Target: northern village. Execution: Warden-Captain Rin. Cleanup: pin on the wanted criminal Ash."',
          },
          effect: 'clue',
          set: { clue_act05_execution_log: true },
        },
        {
          id: 'fire',
          text: { zh: '把净袍布条扔进火里', en: 'Throw the Purifier strips into the fire' },
          outcome: {
            zh: '火苗窜高，映在甲片上的光让你心底的怒气沉成了力气。',
            en: 'The flames leap, and the anger in your chest settles into strength.',
          },
          effect: 'buff-damage',
        },
        {
          id: 'watch',
          text: { zh: '在火堆旁守住路口，歇一口气', en: 'Hold the crossroad by the fire and catch your breath' },
          outcome: {
            zh: '片刻安宁。煤球蜷在你脚边，尾巴尖有一下没一下地敲着地面。',
            en: 'A moment\'s peace. Soot curls at your feet, tail tapping the ground now and then.',
          },
          effect: 'buff-shield',
        },
      ],
    },
  ],

  bossIntro: {
    id: 'act05_boss_intro',
    act: 5,
    trigger: 'boss_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act05_open', holdMs: 1600, kenBurns: 'in', ambientFx: 'embers' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '囚笼一座接一座亮起。符文顺着铁链爬上半空，汇成一个披着锁链的人形。',
          en: 'One cage after another lights up. Runes climb the chains into the air and gather into a chained humanoid shape.',
        },
        effect: 'flash',
      },
      line(
        'cage',
        'center',
        {
          zh: '「钥匙不在你手里。铁笼只听执手的话。」',
          en: '"The key is not in your hand. The cages obey only the Hand."',
        },
      ),
      line(
        'kaelen',
        'left',
        {
          zh: '「灰烬，小心那些笼子——被罩住的人，会被吸走魂火！」',
          en: '"Ash, mind the cages — anyone caught inside them loses their soulfire!"',
        },
        'portrait_npc_falcon',
      ),
      line(
        'cage',
        'center',
        {
          zh: '「道廷早已算到你会来。这里每一只笼子，都是替你准备的。」',
          en: '"The Synod foresaw your coming. Every cage here was prepared for you."',
        },
      ),
    ],
  },

  bossOutro: {
    id: 'act05_boss_outro',
    act: 5,
    trigger: 'boss_outro',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '符文锁链一根根崩断，笼主的铁面裂开，散成一地失去光泽的铜片。',
          en: 'Rune chains snap one by one. The Cage-Master\'s iron mask splits and falls into a scatter of dull bronze.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '所有囚笼同时安静下来。中央最高那只的铁门缓缓弹开，羊皮纸飘落在你手里。',
          en: 'Every cage falls silent. The tallest cage\'s door swings open, and the parchment drifts down into your hand.',
        },
        effect: 'flash',
      },
      line(
        'kaelen',
        'left',
        {
          zh: '「……「信标重铸计划」。原来信标本来就是为了修补封印造的。可道廷在批注上写——」',
          en: '"...The \'Beacon Reforging Plan\'. So the Beacon was made to repair the seal. But look at the Synod\'s marginal note—"',
        },
        'portrait_npc_falcon',
      ),
      line(
        'kaelen',
        'left',
        {
          zh: '「——「可成门，亦可成神」。他们根本没打算修。」',
          en: '"—\'It can become a gate, or a god\'. They never meant to repair it."',
        },
        'portrait_npc_falcon',
      ),
      line(
        'soot',
        'left',
        {
          zh: '（煤球凑近残页嗅了嗅，忽然朝军营更深处低叫了一声。）',
          en: '(Soot sniffs the page, then gives a low call toward the camp\'s far depths.)',
        },
        'portrait_cat',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「F2，信标重铸计划·残页到手。接下来——骑士团营地。五百个人还在等着一个交代。」',
          en: '"F2, the torn \'Beacon Reforging Plan\', secured. Next — the Warden camp. Five hundred men are still waiting for an answer."',
        },
      ),
    ],
  },

  outro: {
    id: 'act05_outro',
    act: 5,
    trigger: 'act_outro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'cg',
        cg: 'cg_act05_open',
        holdMs: 2400,
        kenBurns: 'out',
        ambientFx: 'embers',
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '前哨的火盆被踢翻，火焰舔上净化旗的一角。凯伦把兜帽拉得更低。',
          en: 'The outpost brazier tips; flame licks the corner of the Purifier banner. Kaelen pulls the hood lower.',
        },
      },
      line(
        'kaelen',
        'left',
        {
          zh: '「我得走了，被认出来可不好玩。前面就是骑士团营地——当年他们被从外面反锁的地方。」',
          en: '"I have to go. Being recognized is no fun. Ahead lies the Warden camp — the place they were locked out of from the outside."',
        },
        'portrait_npc_falcon',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「五百个人，一道从外面锁上的门。谁下的令？」',
          en: '"Five hundred men, a gate locked from the outside. Who gave the order?"',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '石壁后传来金属摩擦的轻响，像有一排盔甲在黑暗里同时转过头来。',
          en: 'Behind the wall comes the soft grind of metal, as if a rank of armor turns its head in the dark.',
        },
      },
      { kind: 'fade', to: 'black', ms: 500 },
    ],
    next: 'act06_intro',
  },
};
