import type { LocalizedText } from '../types';
import type { ActBundle, CutsceneBeat } from './types';

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  oathbound: { zh: '聚合亡魂·五百誓约', en: 'Oathbound Aggregate — Five Hundred Oaths' },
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

export const ACT25: ActBundle = {
  act: 25,
  volume: 'citadel',
  title: { zh: '五百个空位', en: 'Five Hundred Empty Seats' },
  boss: { id: 'boss_act25_oathbound', name: N.oathbound, kind: 'mid' },

  intro: {
    id: 'act25_intro',
    act: 25,
    trigger: 'act_intro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act25_open', holdMs: 2800, kenBurns: 'in', ambientFx: 'ash' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '黑曜堡深处的骑士团大厅，比圣所大出十倍。穹顶早已塌去一角，满厅长椅排成方阵，五百个空位，一个也没挪动过。',
          en: 'Deep in the Obsidian Citadel, the Knights\' Hall is ten times the Sanctuary\'s size. A corner of its dome has fallen in; benches stand in square ranks, five hundred empty seats, not one moved.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '最后一排没有长椅。那里立着一排披满尘灰的石像，五百个，全副铠甲，面朝厅门，像还在等一道从来没有来的集合令。',
          en: 'The last row has no bench. There stands a rank of dust-caked statues — five hundred, full armor, facing the doors, as if still waiting for a muster that never came.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '你踏进大厅的一瞬，五百道浅浅的灰影从石像上浮起来，同时开口。声音不齐，可每一个字都一样：「不得开门。」',
          en: 'The instant you step in, five hundred faint grey shades rise from the statues and speak at once. Their voices do not match, but every word is the same: \"Do not open the gate.\"',
        },
        effect: 'flash',
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球的毛从头到尾炸开。它没有后退，只是贴紧你的腿，朝五百道灰影中间的空位看了一眼。）',
          en: '(Soot\'s fur bristles from head to tail. It does not retreat; it presses close to your leg and glances at the empty gap in the middle of the five hundred shades.)',
        },
        'portrait_cat',
      ),
      line(
        'aria',
        'left',
        {
          zh: '「他们不是要拦你。他们在重复一道没来得及解释就下了的令——听见了吗？五百个人，说的是同一句被改写过的话。」',
          en: '\"They do not mean to stop you. They are repeating an order given without time to explain it — hear that? Five hundred voices, the same rewritten sentence.\"',
        },
        'portrait_aria',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「那就当着五百个人的面，把这道令听完。」',
          en: '\"Then before all five hundred, let us hear the whole order.\"',
        },
      ),
      { kind: 'fade', to: 'black', ms: 450 },
    ],
  },

  events: [
    {
      id: 'act25_ev01',
      act: 25,
      title: { zh: '空位下的名册', en: 'The Roster Beneath the Seats' },
      lines: [
        {
          zh: '前排第一张长椅上压着一本摊开的誓约册。每一页写着一个名字，名字后面的格子，空了五百年——那是留给「来开门的人」的签名栏。',
          en: 'On the first bench lies an open oath-book. Each page bears one name, and the box after each name has been blank five hundred years — the signature line kept for \"whoever comes to open the gate\".',
        },
        {
          zh: '名册的末页夹着一张泛黄的军令：「全体骑士，驻守大厅，不得开门。违者除名。——此令待援军至，方可解除。」',
          en: 'Folded in the book\'s last page is a yellowed order: \"All knights, hold the hall. Do not open the gate. The disobedient shall be struck from the roll. — This order stands until reinforcements arrive.\"',
        },
      ],
      choices: [
        {
          id: 'read',
          text: { zh: '逐页翻看五百个名字，把军令上的小字读全', en: 'Turn the five hundred names page by page and read the fine print' },
          outcome: {
            zh: '军令最底下有一行几乎褪尽的小字：「援军若始终不至，开门的命令，交给带来黎明之火的人。」',
            en: 'At the very bottom, one nearly faded line: \"Should reinforcements never come, the order to open the gate passes to whoever brings the Dawnfire.\"',
          },
          effect: 'clue',
          set: { clue_act25_hidden_clause: true },
        },
        {
          id: 'sign',
          text: { zh: '在第一页的空白签名栏里写下自己的名字', en: 'Write your name in the first blank signature box' },
          outcome: {
            zh: '墨水落在纸上，墨迹却没有干。你写完最后一笔，那页纸轻轻颤了一下。',
            en: 'Ink touches the page and does not dry. As you finish the last stroke the leaf trembles faintly.',
          },
          effect: 'buff-damage',
        },
        {
          id: 'rest',
          text: { zh: '在最后一排空位旁边坐下，歇一口气', en: 'Sit by the last row\'s empty seat and catch your breath' },
          outcome: {
            zh: '长椅冰凉。可坐下以后，某种很久没有过的、齐整的感觉慢慢靠了过来。',
            en: 'The bench is cold, yet sitting down, a certain order long unfelt slowly gathers around you.',
          },
          effect: 'heal-small',
        },
      ],
    },
    {
      id: 'act25_ev02',
      act: 25,
      title: { zh: '盟誓石像', en: 'The Sworn Statues' },
      lines: [
        {
          zh: '最后一排正中的那尊石像没有戴头盔。它的脸被岁月磨得模糊，腰间的石剑却还握得很紧，剑柄上缠着早已石化的布条。',
          en: 'The central statue in the last row wears no helm. Its face is blurred by age, yet its hand grips its stone sword tight, a strip of long-petrified cloth wound about the hilt.',
        },
        {
          zh: '石像脚下的铭牌刻着：「誓约不是不许开门。誓约是——门要由记得里面有什么的人来开。」',
          en: 'The plate at its feet reads: \"An oath is not that the gate may never open. An oath is that the gate be opened only by one who remembers what lies within.\"',
        },
      ],
      choices: [
        {
          id: 'clean',
          text: { zh: '替这尊石像擦去脸上的尘灰', en: 'Wipe the dust from the statue\'s face' },
          outcome: {
            zh: '灰尘簌簌落下。模糊的石面上，眉眼的轮廓渐渐清楚起来——它看起来，像是一个终于等到人来的守门人。',
            en: 'Dust sifts down. In the blurred stone, brows and eyes gradually resolve — it looks like a gatekeeper at last seeing someone come.',
          },
          effect: 'buff-shield',
        },
        {
          id: 'sword',
          text: { zh: '把剑柄上的石化布条解开，收进怀里', en: 'Untie the petrified cloth from the hilt and keep it' },
          outcome: {
            zh: '布条一碰就碎，只剩掌心大的一块。碎片背面，透出一个烫金的小字：「守」。',
            en: 'The cloth crumbles at a touch, leaving a palm-sized scrap. On its back shows a small gilded character: \"guard\".',
          },
          effect: 'clue',
          set: { clue_act25_cloth_scrap: true },
        },
        {
          id: 'pray',
          text: { zh: '站在石像面前，垂首片刻', en: 'Stand before the statue, head bowed a moment' },
          outcome: {
            zh: '厅里很静，静到你能听见五百盏心跳里，只剩你自己的那一盏还在响。',
            en: 'The hall is quiet, quiet enough that of five hundred heartbeats only your own still sounds.',
          },
          effect: 'heal-small',
        },
      ],
    },
  ],

  bossIntro: {
    id: 'act25_boss_intro',
    act: 25,
    trigger: 'boss_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act25_open', holdMs: 1600, kenBurns: 'in', ambientFx: 'ash' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '五百道灰影在大厅中央聚成一团。影子一层叠着一层，甲片与甲片咬合，最后站起来的，是一具由五百个名字拧成的亡魂。',
          en: 'Five hundred grey shades gather at the hall\'s center. Layer upon layer they fold, plate fitting into plate, until what rises is a wraith twisted from five hundred names.',
        },
        effect: 'shake',
      },
      line(
        'oathbound',
        'center',
        {
          zh: '「不得……开门。不得……开门。——替我们……守到……援军来。」',
          en: '\"Do not... open the gate. Do not... open the gate. — Keep watch for us... till reinforcements come.\"',
        },
      ),
      line(
        'aria',
        'left',
        {
          zh: '「他们不是敌人！他们在执行那道被改了最后一句的令，灰烬，你得让他们听见下一句！」',
          en: '\"They are no enemies! They are carrying out an order whose last line was changed. Ash, you must make them hear the next line!\"',
        },
        'portrait_aria',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「援军到了。我是来替你们开门的——听清楚了，五百个人。」',
          en: '\"Reinforcements have arrived. I am here to open the gate for you — hear that, all five hundred.\"',
        },
      ),
    ],
  },

  bossOutro: {
    id: 'act25_boss_outro',
    act: 25,
    trigger: 'boss_outro',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '亡魂的甲片一层层松开。五百道灰影重新散开，却没有回到石像里，而是一个个转过身，面向大厅正门，抬起了手。',
          en: 'The wraith\'s plates loosen layer by layer. Five hundred shades scatter again — yet they do not return to the statues; one by one they turn to face the great doors and raise their hands.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '五百个名字同时低低应了一声，声音像潮水漫过空椅，最后汇成同一句：「誓约，回应。」',
          en: 'Five hundred names answer in one low voice, like a tide washing over empty seats, and gather into one line: \"The oath answers.\"',
        },
        effect: 'flash',
      },
      {
        kind: 'cg',
        cg: 'cg_act25_open',
        holdMs: 2400,
        kenBurns: 'out',
        ambientFx: 'ash',
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '石像们腰间那柄柄石剑同时亮了一下，又暗下去。大厅正门的封条寸寸断落。',
          en: 'The stone swords at the statues\' waists all brighten once, then fade. The seals on the great doors break inch by inch.',
        },
      },
      line(
        'aria',
        'left',
        {
          zh: '「他们认下你了。……父亲若在这儿，也会认的。」',
          en: '\"They have acknowledged you. ...If my father were here, he would too.\"',
        },
        'portrait_aria',
      ),
      line(
        'soot',
        'left',
        {
          zh: '（煤球仰头看着五百道灰影从头顶飘过，尾巴慢慢放了下来。）',
          en: '(Soot watches the five hundred shades drift overhead, its tail slowly easing down.)',
        },
        'portrait_cat',
      ),
    ],
  },

  outro: {
    id: 'act25_outro',
    act: 25,
    trigger: 'act_outro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act25_open', holdMs: 2400, kenBurns: 'in', ambientFx: 'ash' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '你走出骑士团大厅。身后，五百个空位上的灰被同一阵风拂过，露出长椅背后刻的一排排旧字——那是骑士们留给后来者的地址。',
          en: 'You leave the Knights\' Hall. Behind you a single wind sweeps the dust from five hundred seats, baring rows of old carvings on the bench backs — addresses the knights left for those who would follow.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '【圣所铁砧 · 最后一次升级解锁】',
          en: '[Sanctuary Anvil — final upgrade unlocked]',
        },
        effect: 'flash',
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '大厅外的黑曜堡深处，一道半开的门缝里漏出蓝光。门后，信标正等着有人来。',
          en: 'Beyond the hall, blue light leaks from a half-open door deep in the Obsidian Citadel. Behind it, the Beacon waits for someone to come.',
        },
      },
      { kind: 'fade', to: 'black', ms: 500 },
    ],
    next: 'act26_intro',
  },
};
