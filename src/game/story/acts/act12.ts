import type { LocalizedText } from '../types';
import type { ActBundle, CutsceneBeat } from './types';

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  vigil: { zh: '守夜人亡魂', en: 'Vigil Wraith' },
  drowned: { zh: '溺魂', en: 'The Drowned Wraith' },
  echo: { zh: '水渠回声', en: 'Echo of the Channel' },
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

export const ACT12: ActBundle = {
  act: 12,
  volume: 'frost',
  title: { zh: '深坑回廊', en: 'Deep Pit Gallery' },
  boss: { id: 'boss_act12_drowned', name: N.drowned, kind: 'mid' },

  intro: {
    id: 'act12_intro',
    act: 12,
    trigger: 'act_intro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act12_open', holdMs: 2800, kenBurns: 'in', ambientFx: 'snow' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '回廊两侧是半冻半流的水渠。冰层里立着一个人，保持着奔跑的姿势——一名信使，被冻在了半路上。',
          en: 'Half-frozen channels run along both sides of the gallery. Standing in the ice is a figure frozen mid-stride — a courier, stopped halfway.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '他的手举在胸前，指间死死攥着一封信。信封上的火漆被冰胀裂了一道缝，露出里面的字迹。',
          en: 'His hand is raised to his chest, fingers locked around a letter. The wax seal has split in the ice, baring the words inside.',
        },
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球把耳朵贴在冰面上，忽然竖起尾巴。）',
          en: '(Soot presses an ear to the ice and suddenly raises its tail.)',
        },
        'portrait_cat',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '水声里浮起一段回音，像是从很远的地方折返回来，一遍，又一遍。',
          en: 'An echo rises from the running water, as if folded back from very far away — once, and again.',
        },
        effect: 'flash',
      },
      line(
        'echo',
        'center',
        {
          zh: '「……求援信……已转呈圣座……信江河……不，不改动……原稿封存……」',
          en: '\"...The call for aid... forwarded to the High Seat... the signal... no, no amendment... original sealed...\"',
        },
        'portrait_npc_vigil',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「他说的是达里安那封求援信。它到了道廷，然后被谁压下来了。」',
          en: '"He speaks of Darian\'s call for aid. It reached the Synod, and someone buried it."',
        },
      ),
      line(
        'vigil',
        'left',
        {
          zh: '「那封信没有丢。被扣下的东西，总得有人替它们记账。」',
          en: '"That letter was not lost. What is withheld always needs someone to keep the books."',
        },
        'portrait_npc_vigil',
      ),
      { kind: 'fade', to: 'black', ms: 450 },
    ],
  },

  events: [
    {
      id: 'act12_ev01',
      act: 12,
      title: { zh: '冻住的信使', en: 'The Frozen Courier' },
      lines: [
        {
          zh: '信使的靴底磨得几乎透明，从霜葬之门到这里的冰路上，每隔一段就有他踩碎的冰痕。',
          en: 'The courier\'s boot soles are worn nearly transparent; fragments of ice he broke mark the whole path from the Frostburial Gate to here.',
        },
        {
          zh: '他不是在这儿迷路的。他是拼命跑，跑到被冻住为止。',
          en: 'He did not lose his way here. He ran — ran until the frost stopped him.',
        },
      ],
      choices: [
        {
          id: 'read-seal',
          text: { zh: '对着冰缝，辨认火漆上的纹章', en: 'Read the crest on the split seal' },
          outcome: {
            zh: '火漆上不是送信人的徽号，是收信人的——道廷圣座书记厅。信，根本没出过道廷。',
            en: 'The wax bears not the sender\'s crest but the receiver\'s — the Synod Chancery. The letter never left the Synod.',
          },
          effect: 'clue',
          set: { clue_act12_chancery_seal: true },
        },
        {
          id: 'warm-ice',
          text: { zh: '用掌心去温冰里的手', en: 'Warm the frozen hand with your palm' },
          outcome: {
            zh: '冰面化开一小片。信使的手指，仿佛松了一点点。',
            en: 'A small patch of ice melts; the courier\'s fingers seem to loosen a fraction.',
          },
          effect: 'heal-small',
        },
        {
          id: 'loot',
          text: { zh: '检查信使腰间的邮袋', en: 'Check the satchel at the courier\'s belt' },
          outcome: {
            zh: '邮袋里只剩几枚压舱的铜币和一小包防潮的引火纸。',
            en: 'Only a few ballast coppers and a packet of dry tinder remain in the satchel.',
          },
          effect: 'gold-small',
        },
      ],
    },
    {
      id: 'act12_ev02',
      act: 12,
      title: { zh: '水渠回响', en: 'The Channel Echo' },
      lines: [
        {
          zh: '水渠的石壁把当年的对话一句句吐出来。声音很轻，可你能听清每一处停顿。',
          en: 'The channel walls give back an old conversation phrase by phrase. The voices are soft, yet every pause is clear.',
        },
        {
          zh: '一个声音说：「北境守墓骑士团求援。」另一个说：「封存。等霜下的事完了，再议。」',
          en: 'One voice says: "The northern Wardens ask for aid." Another: "Seal it. We will discuss it after the frost business is done."',
        },
      ],
      choices: [
        {
          id: 'listen',
          text: { zh: '贴着石壁听完整段', en: 'Press your ear to the wall and hear it out' },
          outcome: {
            zh: '最后一句是：「信使别放出去。让他自己走到冰里。」——不是意外，是处置。',
            en: 'The last line: "Do not let the courier out. Let him walk into the ice himself." — not an accident, but a disposal.',
          },
          effect: 'clue',
          set: { clue_act12_buried_order: true },
        },
        {
          id: 'repeat',
          text: { zh: '对着水渠，大声把话重复一遍', en: 'Shout the words back at the channel' },
          outcome: {
            zh: '你的声音撞在冰壁上，和水渠的回响叠在一起，像终于有人在场作证。',
            en: 'Your voice strikes the ice wall and folds into the echo, as if a witness were finally present.',
          },
          effect: 'buff-damage',
        },
        {
          id: 'silence',
          text: { zh: '把手伸进水渠，挡住那段回音', en: 'Reach into the channel and still the echo' },
          outcome: {
            zh: '水从指缝里流过，很凉。回音沉了下去，但没有消散。',
            en: 'Water threads through your fingers, cold. The echo sinks — but does not vanish.',
          },
          effect: 'buff-shield',
        },
      ],
    },
  ],

  bossIntro: {
    id: 'act12_boss_intro',
    act: 12,
    trigger: 'boss_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act12_open', holdMs: 1600, kenBurns: 'in', ambientFx: 'snow' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '水渠忽然倒流。一个湿冷的身影从冰面下游上来，浑身滴着不属于这里的水。',
          en: 'The channel runs backward. A sodden figure swims up from beneath the ice, dripping water that does not belong here.',
        },
        effect: 'shake',
      },
      line(
        'drowned',
        'center',
        {
          zh: '「……信……还没送到……信……还没送到……」',
          en: '\"...The letter... not delivered yet... the letter... not delivered yet...\"',
        },
        'portrait_npc_vigil',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「信早就到了。只是收信的人，没有读。」',
          en: '"The letter arrived long ago. The ones who should read it never did."',
        },
      ),
      line(
        'drowned',
        'center',
        {
          zh: '「……那就……替他们读吧……」',
          en: '\"...Then... read it for them...\"',
        },
        'portrait_npc_vigil',
      ),
    ],
  },

  bossOutro: {
    id: 'act12_boss_outro',
    act: 12,
    trigger: 'boss_outro',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '溺魂沉回水里，水面合拢前，倒映出信使奔跑的姿势。',
          en: 'The Drowned Wraith sinks back beneath the water; in the closing surface lingers the reflection of a courier mid-run.',
        },
      },
      line(
        'echo',
        'center',
        {
          zh: '「……求援信……已转呈圣座……原稿封存……勿令信使出雪……以上，记录完毕。」',
          en: '\"...Call for aid... forwarded to the High Seat... original sealed... courier not to leave the snow... record ends.\"',
        },
        'portrait_npc_vigil',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '水底浮起一枚被油布仔细包好的铜筒。铜筒里是一卷抄件，末尾的署名叫「信使·伊莱」。',
          en: 'From the water rises a copper tube carefully wrapped in oilcloth. Inside lies a transcript, its last signature: "Courier Ilai".',
        },
        effect: 'flash',
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球凑过去闻了闻铜筒，胡须上还挂着水珠。）',
          en: '(Soot sniffs at the tube, beads of water still hanging from its whiskers.)',
        },
        'portrait_cat',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「信使的遗言……伊莱。这条链路能追到人。下一站，霜葬密室——冰封的先遣队。」',
          en: '"The courier\'s last words... Ilai. This chain can be traced. Next stop, the frozen chamber — the frozen vanguard."',
        },
      ),
    ],
  },

  outro: {
    id: 'act12_outro',
    act: 12,
    trigger: 'act_outro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act12_open', holdMs: 2400, kenBurns: 'out', ambientFx: 'snow' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '水渠在身后重新冻上。回廊尽头，寒气凝成一面白墙，墙上隐约封着整整齐齐的人影。',
          en: 'The channel freezes over again behind you. At the gallery\'s end the cold gathers into a white wall, figures faintly sealed in rows within it.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '【档案「信使的遗言」已取得】',
          en: '[Archive: "The Courier\'s Last Words" obtained]',
        },
        effect: 'flash',
      },
      line(
        'vigil',
        'left',
        {
          zh: '「前面是霜葬密室。被冻在里面的，是道廷自己的人。他们是被『自己人』冻起来的。」',
          en: '"Ahead lies the frost-burial chamber. Frozen inside are the Synod\'s own. They were frozen by their own."',
        },
        'portrait_npc_vigil',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「自己人？」',
          en: '"Their own?"',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '守夜人朝白墙的方向抬了抬下巴，没有再多说。',
          en: 'The wraith tips his chin toward the white wall and says no more.',
        },
      },
      { kind: 'fade', to: 'black', ms: 500 },
    ],
    next: 'act13_intro',
  },
};
