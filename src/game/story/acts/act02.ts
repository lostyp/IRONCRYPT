import type { LocalizedText } from '../types';
import type { ActBundle, CutsceneBeat } from './types';

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  hound: { zh: '殉葬獒·双牙', en: 'Twinfang, the Barrow Hound' },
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

export const ACT02: ActBundle = {
  act: 2,
  volume: 'catacombs',
  title: { zh: '守墓者长廊', en: 'Warden Gallery' },
  boss: { id: 'boss_act02_twinfang', name: N.hound, kind: 'mid' },

  intro: {
    id: 'act02_intro',
    act: 2,
    trigger: 'act_intro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'cg',
        cg: 'cg_act02_open',
        holdMs: 2800,
        kenBurns: 'in',
        ambientFx: 'ash',
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '五百把骑士长剑，整整齐齐插在长廊两侧的石阶上。剑柄朝着过道，像在迎接谁。',
          en: 'Five hundred knightly swords stand planted in the steps along the gallery, hilts turned to the aisle as if greeting someone.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '却没有一具遗骸。甚至连一块甲片都没有留下。',
          en: 'Yet not a single body remains. Not even a scrap of armor.',
        },
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球沿着剑阵走了几步，忽然停在一面石壁前。）',
          en: '(Soot pads a few paces along the swords, then stops before a stone wall.)',
        },
        'portrait_cat',
      ),
      {
        kind: 'cg',
        cg: 'cg_act02_open',
        holdMs: 2000,
        kenBurns: 'right',
        ambientFx: 'ash',
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '墙上刻着一行歪斜的字：「三年前这里还有五百人。」',
          en: 'Scratched unevenly into the wall: "Three years ago there were five hundred here."',
        },
        effect: 'flash',
      },
      line(
        'ash',
        'right',
        {
          zh: '「旧口令失效了……他们没等到援军，只等来一道命令。」',
          en: '"The old countersign is void... They never got reinforcements. Only an order."',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '长廊深处传来铁链拖过石板的声响。有什么东西在石阶间来回踱步，一左一右。',
          en: 'From deep in the gallery comes the drag of chains on stone. Something paces between the steps — left, then right.',
        },
      },
      { kind: 'fade', to: 'black', ms: 450 },
    ],
  },

  events: [
    {
      id: 'act02_ev01',
      act: 2,
      title: { zh: '断剑堆', en: 'Heap of Broken Blades' },
      lines: [
        {
          zh: '石阶尽头堆着一小摞折断的长剑。剑槽里凝着暗色的旧血，可没有一处断口是砍出来的——每一柄都从中间裂开，像被什么东西从内部掰断。',
          en: 'At the head of the steps lies a small heap of broken swords. Old dark blood clotted in their grooves, but no break is a cut — each one snapped from the middle, as if bitten through from within.',
        },
        {
          zh: '最上面那把的剑格刻着一个名字：「霍尔」。这个名字你会在更深的誓约回廊里再听一次。',
          en: 'The top one has a name on its guard: "Hall". You will hear that name again, deeper in, in the Oath Gallery.',
        },
        {
          zh: '（煤球绕着剑堆走了三圈，忽然在某一柄前面停住，尾巴一下一下敲地，像在数。）',
          en: '(Soot circles the heap three times, then stops before one blade, tail tapping the stone over and over, as if counting.)',
        },
        {
          zh: '剑堆底下的土是新的——有人挖过，又填了回去。填土的人手很急，忘了把脚印拍平。',
          en: 'The soil under the heap is fresh — someone dug here and filled it back in. Too hurried to smooth the footprints away.',
        },
        {
          zh: '你数了数断剑：四十七柄。可台阶有五百级，名册上有五百个名字。这里，只是很小的一部分。',
          en: 'You count the broken blades: forty-seven. But the stair has five hundred steps, and the roster has five hundred names. This is only a very small part.',
        },
      ],
      choices: [
        {
          id: 'take',
          text: { zh: '拾起半截断剑，握在手里', en: 'Pick up half a blade and grip it' },
          outcome: {
            zh: '剑柄比想象中沉。一股没来由的怒意涌上手臂——不是你的怒，是他们留下的。',
            en: 'The hilt is heavier than it should be. A borrowed anger surges up your arm — not yours, but left behind.',
          },
          effect: 'buff-damage',
        },
        {
          id: 'sheath',
          text: { zh: '把断剑插回石阶，替他们合上剑鞘', en: 'Plunge the blades back and close their scabbards' },
          outcome: {
            zh: '剑阵发出极轻的一声嗡鸣，像有五百个人同时松了一口气。风从阶底吹上来，浪推浪一样，一层压着一层。',
            en: 'The sword array hums faintly, as if five hundred men exhaled at once. Wind comes up from below, layer on layer, wave behind wave.',
          },
          effect: 'buff-shield',
          set: { clue_chain_mercy_echo: true },
        },
        {
          id: 'dig',
          text: { zh: '顺着煤球刨的位置继续挖', en: 'Dig where Soot is pawing' },
          outcome: {
            zh: '土里埋着一枚旧口令牌，背面刻着「灰狼未归，铁门不开」。牌子的边缘还缠着一缕布——像有人临死前把它重新藏好。',
            en: 'Beneath the soil lies an old countersign plate: "The Grey Wolf is away; the Iron Gate stays shut." A strip of cloth is still wound around its edge, as if someone hid it again while dying.',
          },
          effect: 'clue',
          set: { clue_act02_countersign: true, clue_chain_roster_500: true },
        },
      ],
    },
    {
      id: 'act02_ev02',
      act: 2,
      title: { zh: '石阶上的刻痕', en: 'Scratches on the Steps' },
      lines: [
        {
          zh: '每一级石阶侧面都有一道横线，长短不一，像有人用刀尖一道一道划上去。你从下往上数，数到第五百道时，线断了。',
          en: 'Each step has a notch on its side, of varying length, as if cut one by one with a blade. You count from below; at the five hundredth, the line simply stops.',
        },
        {
          zh: '第五百零一级台阶上有一块被反复擦亮的铜牌，只刻着两个字：「别听」。',
          en: 'On the five hundred and first step, a repeatedly polished bronze plate bears two words: "Do not listen."',
        },
        {
          zh: '铜牌底下还有一行极小的刻字，要蹲下去、把脸贴到石面才看得清：「第五百个人的名字还在数。」',
          en: 'Under the plate, a tiny line of text shows only if you kneel and press your face to the stone: "The five hundredth name is still being counted."',
        },
        {
          zh: '（煤球在台阶尽头停住，回头看你，耳朵压平——它听见了什么你听不见的东西。）',
          en: '(Soot stops at the top of the steps and looks back at you, ears flat — it has heard something you have not.)',
        },
        {
          zh: '身后传来金属拖地的回声，长廊太深，声音折返了好几层。等你回头，什么都没有。',
          en: 'Metal drags somewhere behind you, the echo folding back on itself through the deep gallery. When you turn, there is nothing there.',
        },
      ],
      choices: [
        {
          id: 'count',
          text: { zh: '数完剩余的台阶', en: 'Finish counting the remaining steps' },
          outcome: {
            zh: '第五百级之上再没有刻痕——往上是一段干干净净的石阶。台阶尽头通向一座半掩的兵器库，门缝里透出冷光。',
            en: 'Above the five hundredth there are no more notches — just clean steps. They end at a half-open armory, cold light seeping through the crack.',
          },
          effect: 'clue',
          set: { clue_act02_armory: true, clue_chain_roster_500: true },
        },
        {
          id: 'torch',
          text: { zh: '点亮墙上的旧火把', en: 'Light the old wall torch' },
          outcome: {
            zh: '火光驱散了长廊里的影子，也照出角落里几袋被遗忘的贡金。有一袋的封口写着「第五百份」。',
            en: 'The flame scatters the gallery\'s shadows and reveals a few forgotten pouches of tribute. One is sealed "the five hundredth share."',
          },
          effect: 'gold-small',
        },
        {
          id: 'hurry',
          text: { zh: '不理会，加快脚步', en: 'Ignore it and quicken your pace' },
          outcome: {
            zh: '脚步声在长廊里叠成一片，像是有人跟在身后。你数着自己的脚步，数到第七下时，多出来的那一下不见了。',
            en: 'Your footsteps pile up in the gallery, as if someone follows behind. You count them; on the seventh, the extra one is gone.',
          },
          effect: 'none',
        },
      ],
    },
  ],

  bossIntro: {
    id: 'act02_boss_intro',
    act: 2,
    trigger: 'boss_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act02_open', holdMs: 1600, kenBurns: 'in', ambientFx: 'ash' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '两条锁链从石柱后甩出，一左一右砸在过道中央。链端各锁着一颗獒首。',
          en: 'Two chains whip out from behind a pillar and slam into the aisle. At each end strains a hound\'s head.',
        },
        effect: 'shake',
      },
      line(
        'hound',
        'center',
        {
          zh: '「活人……」「……闻起来像通缉犯。」两颗头一前一后地低吼。',
          en: '"A living one..." "...Smells like a wanted man." The two heads growl, one after the other.',
        },
        'portrait_cat',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「守门的狗，也学会认通缉令了？」',
          en: '"So the guard dogs have learned to read wanted notices too?"',
        },
      ),
      line(
        'hound',
        'center',
        {
          zh: '「守墓者会互相吞噬……「……只剩我们还记得怎样咬人！」',
          en: '"The Wardens devoured each other..." "...Only we still remember how to bite!"',
        },
      ),
    ],
  },

  bossOutro: {
    id: 'act02_boss_outro',
    act: 2,
    trigger: 'boss_outro',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '双牙倒在剑阵之间，庞大的身躯一点点化作灰色的砂。',
          en: 'Twinfang collapses among the swords. The huge body crumbles little by little into grey sand.',
        },
      },
      line(
        'hound',
        'center',
        {
          zh: '「……门……不是我关上的……「……是门里的人……自己锁的。」',
          en: '"...The gate... was not shut by us..." "...Those behind it... locked it themselves."',
        },
        'portrait_cat',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '砂堆里露出一块撕裂的兵器库封条，上面盖着道廷的朱印。',
          en: 'In the sand lies a torn armory seal, stamped with the crimson mark of the Synod.',
        },
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球凑近封条闻了闻，嫌恶地打了个喷嚏。）',
          en: '(Soot sniffs the seal and sneezes in disgust.)',
        },
        'portrait_cat',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「道廷的人进过兵器库……他们在找什么？」',
          en: '"The Synod came into the armory... What were they looking for?"',
        },
      ),
    ],
  },

  outro: {
    id: 'act02_outro',
    act: 2,
    trigger: 'act_outro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'cg',
        cg: 'cg_act02_open',
        holdMs: 2400,
        kenBurns: 'out',
        ambientFx: 'ash',
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '兵器库的门从里面被撬开了。架上的剑位空了一半，剩下的全部朝着同一个方向。',
          en: 'The armory was pried open from within. Half the racks stand empty; the rest all lean the same way.',
        },
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球朝长廊更深处走去，回头看了你一眼。）',
          en: '(Soot trots deeper down the gallery, then glances back at you.)',
        },
        'portrait_cat',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '它指向的方向，是一片没有名字的墓碑。',
          en: 'Where it points lies a field of gravestones with no names.',
        },
      },
      { kind: 'fade', to: 'black', ms: 500 },
    ],
    next: 'act03_intro',
  },
};
