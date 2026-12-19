import type { LocalizedText } from '../types';
import type { ActBundle, CutsceneBeat } from './types';

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  deacon: { zh: '血誓执事·缄默', en: 'Deacon Silence' },
  darian: { zh: '达里安（信）', en: 'Darian (letter)' },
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

export const ACT07: ActBundle = {
  act: 7,
  volume: 'catacombs',
  title: { zh: '血誓回廊', en: 'Blood-Oath Corridor' },
  boss: { id: 'boss_act07_deacon', name: N.deacon, kind: 'mid' },

  intro: {
    id: 'act07_intro',
    act: 7,
    trigger: 'act_intro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act07_open', holdMs: 2800, kenBurns: 'in', ambientFx: 'ash' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '回廊两侧的石槽里淌着还没凝固的血，顺着凹槽一路汇向祭台。',
          en: 'Blood still warm runs down channels on both sides of the corridor, gathering toward the altar.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '祭台中央嵌着一枚守墓骑士团的血誓徽记。血从徽记底下渗出来，像是它还活着。',
          en: 'Set into the altar is a Warden blood-oath sigil. Blood seeps from beneath it, as if it were still alive.',
        },
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球绕着祭台转了一圈，忽然对着徽记背面低吼。）',
          en: '(Soot circles the altar once, then growls at the back of the sigil.)',
        },
        'portrait_cat',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「徽记背面刻着东西……一张小像。」',
          en: '"There\'s something carved on the back... a small portrait."',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '像上是个梳着短辫的女孩，眉眼里有达里安的影子。徽记边缘被摩挲得发亮。',
          en: 'The face is a girl with short braids, Darian\'s look about the eyes. The sigil\'s edge is worn bright by touching.',
        },
      },
      line(
        'ash',
        'right',
        {
          zh: '「艾莉娅。他把女儿的样子刻在血誓徽记上……她被人带走了。」',
          en: '"Aria. He carved his daughter\'s face into the blood-oath sigil... She was taken."',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '回廊尽头传来低声的祷词。有人一直在数着血滴。',
          en: 'From the end of the corridor comes a low prayer. Someone has been counting the drops.',
        },
      },
      { kind: 'fade', to: 'black', ms: 450 },
    ],
  },

  events: [
    {
      id: 'act07_ev01',
      act: 7,
      title: { zh: '血槽里的名字', en: 'Names in the Blood Channel' },
      lines: [
        {
          zh: '血槽底部沉着一些薄薄的骨片，每一片上刻着一个名字，像被谁当作筹码丢进了血里。',
          en: 'Thin bone shards settle at the bottom of the channel, each carved with a name, as if tossed in as stakes.',
        },
        {
          zh: '你捞起最近的一片，上面是「罗文」。骨片背面还有一行更小的字：「未死，待赎」。',
          en: 'You fish out the nearest: "Rowan." On the back, smaller: "Not dead. Pending redemption."',
        },
        {
          zh: '血槽沿着墙一直通到祭台脚下，像一条被拉直的红线，把这里和那里连在一起。',
          en: 'The channel runs along the wall all the way to the foot of the altar, a red line pulled straight, tying this place to that one.',
        },
        {
          zh: '（煤球不肯靠近血槽，绕着最外圈走，鼻子皱起来——它闻到了这血里不该有的东西。）',
          en: '(Soot will not come near the channel, circling wide with its nose wrinkled — it smells something that does not belong in blood.)',
        },
        {
          zh: '槽底还沉着几片被血泡烂的骨片，字迹已经糊了。可你数得出来：这里的骨片，比别处的名字多。',
          en: 'More shards lie at the bottom, blurred by the blood. You can still count them: there are more names here than anywhere else.',
        },
      ],
      choices: [
        {
          id: 'keep',
          text: { zh: '把罗文的骨片收好', en: 'Keep Rowan\'s bone shard' },
          outcome: {
            zh: '骨片冰凉，握久了却有一点暖意。它该回到活人手里。你把它贴在内袋，贴着心口那一侧。',
            en: 'The shard is cold, yet warms slowly in your grip. It belongs with the living. You tuck it into an inner pocket, against your heart.',
          },
          effect: 'clue',
          set: { clue_act07_rowan_shard: true, clue_chain_roster_500: true },
        },
        {
          id: 'gather',
          text: { zh: '把能捞到的骨片都收拢起来', en: 'Gather every shard you can reach' },
          outcome: {
            zh: '几十个名字被你捧在掌心。你不知道他们是谁，但不想让血继续冲走他们。指缝里全是名字。',
            en: 'Dozens of names fill your palms. You don\'t know them, but you won\'t let the blood wash them away. Your fingers close around names.',
          },
          effect: 'buff-shield',
          set: { clue_chain_mercy_echo: true },
        },
        {
          id: 'drink',
          text: { zh: '就着血槽喝一口随身的水', en: 'Drink from your flask beside the channel' },
          outcome: {
            zh: '水有股铁味。你压下恶心，喉咙却像被什么轻轻烫了一下——像有人在很远的地方，替你先喝了一口。',
            en: 'The water tastes of iron. You swallow the nausea; something gently sears your throat — as if someone far away drank first.',
          },
          effect: 'heal-small',
        },
      ],
    },
    {
      id: 'act07_ev02',
      act: 7,
      title: { zh: '祭台下的暗格', en: 'The Recess Beneath the Altar' },
      lines: [
        {
          zh: '祭台底座有一道几乎看不出的缝。你用力一推，暗格弹开，里面躺着两样东西：一封火漆信，和一小瓶暗红色的血。',
          en: 'A hairline seam runs along the altar base. You push, and a recess opens: a wax-sealed letter, and a small vial of dark red blood.',
        },
        {
          zh: '信封上写着「呈皇帝陛下」，字迹是达里安的。火漆却被人拆开又草草压回去——压回去的人用的是自己的手，力气太重，蜡边都碎了。',
          en: 'The envelope reads "To His Imperial Majesty" in Darian\'s hand. The wax was broken and clumsily pressed back — by someone pressing too hard, crumbling its rim.',
        },
        {
          zh: '信里还夹着一枚小小的印戒：内圈刻着衔盾的灰狼，印面已被磨平。达里安把它留在了祭台上，没有带进封印之后。',
          en: 'A small signet lies inside the letter: a gray wolf with a shield, its seal face worn flat. Darian left it on this altar rather than carry it past the seal.',
        },
        {
          zh: '（煤球绕着祭台走了一圈，忽然在那块祭石前坐下——它认得这块石头。有人曾经在这里坐过很久。）',
          en: '(Soot circles the altar once and sits down before the stone — it knows this rock. Someone once sat here for a very long time.)',
        },
        {
          zh: '祭台背面刻着一行字，被凿掉了一半：「第五百人之后，」后面空着。凿子停在半路，像是凿的人不想再往下写。',
          en: 'Half a line is carved on the altar\'s back, then chiselled away: "After the five hundredth," — and nothing. The chisel stopped mid-stroke, as if the carver could not bear to finish.',
        },
      ],
      choices: [
        {
          id: 'read',
          text: { zh: '展开达里安的信读完', en: 'Unfold and read Darian\'s letter' },
          outcome: {
            zh: '信里写着封印衰竭、道廷扣下求援、女儿被押往黑曜堡。最后一句是：「若我不归，请替我守门。」信尾另附一行：「净化令第九号，是他们自己的编号。」',
            en: 'It tells of the failing seal, the Synod withholding aid, his daughter taken to the Obsidian Citadel. The last line: "If I do not return, guard the gate for me." A smaller line at the foot: "Purge Order No. 9 is their own number."',
          },
          effect: 'clue',
          set: {
            clue_act07_darian_letter: true,
            clue_chain_murder_warrant: true,
            fragment_F3: true,
          },
        },
        {
          id: 'vial',
          text: { zh: '收起那瓶暗红的血', en: 'Take the vial of dark blood' },
          outcome: {
            zh: '血在瓶里缓慢地转了一圈，像是认得你。瓶底沉着一粒极细的沙——是霜窟的沙。',
            en: 'The blood turns slowly in the vial, as if it recognizes you. A grain of very fine sand rests at the bottom — frost-crypt sand.',
          },
          effect: 'buff-damage',
        },
        {
          id: 'seal',
          text: { zh: '重新封好信，带回去给能读它的人', en: 'Reseal the letter for someone who can read it aloud' },
          outcome: {
            zh: '你把火漆按回原处。这封信不该只被你一个人看见。煤球用头顶了顶你的手背，像是在催你别把它藏起来。',
            en: 'You press the wax back into place. This letter should not be seen by you alone. Soot butts its head against your knuckles, urging you not to hide it away.',
          },
          effect: 'energy-small',
          set: { clue_chain_mercy_echo: true },
        },
        {
          id: 'altar',
          text: { zh: '把血誓残盾嵌进祭台的凹槽', en: 'Seat the shield-shard in the altar\'s socket' },
          requiresFlag: 'clue_chain_bloodoath',
          outcome: {
            zh: '盾缘一入槽，五百个名字同时亮了一瞬。祭台底座弹开第二层，里面是一小块封着誓约石板的火漆——那是他们当年立誓时封的。',
            en: 'The rim seats itself and five hundred names flare at once. A second layer of the altar opens: a wedge of wax sealing the oathstone — the wax they closed it with when they swore.',
          },
          effect: 'energy-small',
          set: { clue_chain_oathstone: true },
        },
      ],
    },
  ],

  bossIntro: {
    id: 'act07_boss_intro',
    act: 7,
    trigger: 'boss_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act07_open', holdMs: 1600, kenBurns: 'in', ambientFx: 'ash' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '祭台后的阴影里站着一个披血袍的瘦长人影，双手捧着一只空圣杯。',
          en: 'In the shadow behind the altar stands a tall, thin figure in a blood-soaked robe, cradling an empty chalice.',
        },
      },
      line(
        'deacon',
        'center',
        {
          zh: '「血誓不可断。断了，就要用更多的血来续。你身上有多少？」',
          en: '"A blood-oath cannot break. Break it, and more blood must renew it. How much do you carry?"',
        },
      ),
      line(
        'ash',
        'right',
        {
          zh: '「够走到米兰达面前。」',
          en: '"Enough to reach Miranda."',
        },
      ),
      line(
        'deacon',
        'center',
        {
          zh: '「那就先倒进这只杯子。祭台会记住每一个名字——包括你的。」',
          en: '"Then pour it into this cup first. The altar remembers every name — yours included."',
        },
      ),
    ],
  },

  bossOutro: {
    id: 'act07_boss_outro',
    act: 7,
    trigger: 'boss_outro',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '圣杯碎裂，血袍塌落。缄默至死没有再说一句话。',
          en: 'The chalice shatters; the blood robe collapses. Silence speaks no further word, even in death.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '祭台中央的血誓徽记停止渗血，裂成两半，露出藏在里面的一张薄纸。',
          en: 'The blood-oath sigil stops bleeding, splits in two, and reveals a thin paper hidden inside.',
        },
      },
      line(
        'darian',
        'left',
        {
          zh: '「……若你读到这里，说明我已经不在了。带艾莉娅离开黑曜堡。别让信标再吃一个人。」',
          en: '"...If you are reading this, I am gone. Take Aria out of the Obsidian Citadel. Do not let the Beacon eat another soul."',
        },
        'portrait_darian',
      ),
      line(
        'soot',
        'left',
        {
          zh: '（煤球把徽记的两半并在一起，像在替谁合拢一双手。）',
          en: '(Soot nudges the two halves together, as if closing a pair of hands.)',
        },
        'portrait_cat',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「F3，达里安给皇帝的亲笔信。艾莉娅被押往黑曜堡——道廷要拿她当下一枚锚。」',
          en: '"F3, Darian\'s letter to the Emperor. Aria was taken to the Obsidian Citadel — the Synod means her as the next anchor."',
        },
      ),
    ],
  },

  outro: {
    id: 'act07_outro',
    act: 7,
    trigger: 'act_outro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act07_open', holdMs: 2400, kenBurns: 'out', ambientFx: 'ash' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '回廊的血渐渐褪成暗褐色。前路通向封印外殿的深处，那里传来沉重的拖行声。',
          en: 'The corridor\'s blood fades to dark brown. The way leads deeper beneath the outer seal, where something heavy drags along stone.',
        },
      },
      line(
        'ash',
        'right',
        {
          zh: '「达里安……你还在守着那扇门吗？」',
          en: '"Darian... are you still guarding that gate?"',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '没有回答。只有铁甲摩擦石壁的声音，越来越近。',
          en: 'No answer. Only the grind of iron armor on stone, drawing nearer.',
        },
      },
      { kind: 'fade', to: 'black', ms: 500 },
    ],
    next: 'act08_intro',
  },
};
