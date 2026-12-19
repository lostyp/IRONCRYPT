import type { LocalizedText } from '../types';
import type { ActBundle, CutsceneBeat } from './types';

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  vigil: { zh: '守夜亡魂', en: 'Vigil Wraith' },
  otto: { zh: '门枢守卫·奥托', en: 'Gatewarden Otto' },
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

export const ACT01: ActBundle = {
  act: 1,
  volume: 'catacombs',
  title: { zh: '灰烬的召唤', en: 'Call of the Ashen' },
  boss: { id: 'boss_act01_otto', name: N.otto, kind: 'mid' },

  intro: {
    id: 'act01_intro',
    act: 1,
    trigger: 'act_intro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'cg',
        cg: 'cg_act01_open',
        holdMs: 2800,
        kenBurns: 'in',
        ambientFx: 'mist',
        sfx: 'sfx:rain',
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '北境的雨下了三天三夜。通缉令上的墨迹未干，赏金三千。',
          en: 'Rain has fallen on the North for three days. The ink on the wanted notice is still wet. Reward: three thousand.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '被通缉的人叫「灰烬」。罪名是屠了边境的一座村子——尽管那一夜他根本不在那里。',
          en: 'The wanted man is called "Ash". His crime: massacring a border village — though he was nowhere near it that night.',
        },
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球蹲在肩头，黑毛被雨打成一绺一绺。它的耳朵忽然竖了起来。）',
          en: '(Soot crouches on your shoulder, fur flattened by rain. The cat\'s ears snap upright.)',
        },
        'portrait_cat',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「……你也听见了？铁墓方向，有求援的信号。」',
          en: '"...You hear it too? From the Iron Crypt. A call for aid."',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '三年前，守墓骑士团团长「灰狼」达里安曾向帝国道廷求援。此后再无回音。',
          en: 'Three years ago, Darian the Grey Wolf, Captain of the Wardens, begged the Synod for aid. Nothing ever answered.',
        },
      },
      {
        kind: 'cg',
        cg: 'cg_act1_gate',
        holdMs: 2400,
        kenBurns: 'out',
        ambientFx: 'mist',
      },
      line(
        'vigil',
        'left',
        {
          zh: '「活人……还愿意走下这条山道。稀客。」',
          en: '"A living soul... still willing to walk down this mountain road. Rare."',
        },
        'portrait_npc_vigil',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '雨棚下立着一名半透明的守墓亡魂，旧军需官的徽章还别在胸前。',
          en: 'Beneath the awning stands a half-transparent wraith of the Wardens, his old quartermaster badge still pinned to his chest.',
        },
      },
      line(
        'vigil',
        'left',
        {
          zh: '「铁墓的门枢守卫只认血誓徽记。没有徽记的人，连门环都摸不到。」',
          en: '"The Gatewarden of Iron Crypt answers only to the blood-oath sigil. Without it, you cannot even touch the ring."',
        },
        'portrait_npc_vigil',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「我带来了达里安的求援信号。够吗？」',
          en: '"I carry Darian\'s call for aid. Will that do?"',
        },
      ),
      line(
        'vigil',
        'left',
        {
          zh: '「……也许。小心道廷的人——他们最近总在问起铁墓。别把背面留给他们。」',
          en: '"...Perhaps. Beware the Synod — they have been asking about the Crypt lately. Never turn your back on them."',
        },
        'portrait_npc_vigil',
      ),
      line(
        'soot',
        'left',
        {
          zh: '（煤球朝山崖下的巨门轻轻叫了一声。）',
          en: '(Soot lets out a soft mew toward the great gate below the cliff.)',
        },
        'portrait_cat',
      ),
      { kind: 'fade', to: 'black', ms: 450 },
    ],
  },

  events: [
    {
      id: 'act01_ev01',
      act: 1,
      title: { zh: '雨棚下的旧告示', en: 'The Old Notice Under the Awning' },
      lines: [
        {
          zh: '山道口的木板上钉着一张被雨泡软的通缉令，画的正是你的侧脸。',
          en: 'Pinned to the board at the trailhead is a rain-sogged wanted poster — your profile, unmistakable.',
        },
        {
          zh: '悬赏三千金币，落款是道廷的朱红大印。纸角却被人用炭笔添了一行小字：「往铁墓去」。',
          en: 'Three thousand gold, sealed in crimson by the Synod. In the corner someone has added in charcoal: "Go to the Iron Crypt."',
        },
      ],
      choices: [
        {
          id: 'tear',
          text: { zh: '撕下通缉令，收进怀里', en: 'Tear it down and pocket it' },
          outcome: {
            zh: '墨迹还没干透——告示贴上去不久。道廷的人就在附近。',
            en: 'The ink is still damp — it was posted recently. The Synod is close.',
          },
          effect: 'clue',
          set: { clue_act01_wanted: true },
        },
        {
          id: 'burn',
          text: { zh: '就着守夜人的火盆烧掉它', en: 'Burn it in the wraith\'s brazier' },
          outcome: {
            zh: '火苗卷起纸角，那行「往铁墓去」的小字烧得格外慢。',
            en: 'Flame curls the corner; the charcoal words "Go to the Iron Crypt" burn last of all.',
          },
          effect: 'energy-small',
        },
        {
          id: 'leave',
          text: { zh: '不理会，继续赶路', en: 'Ignore it and keep walking' },
          outcome: {
            zh: '雨水很快把告示打回木板。可你总觉得背后有人看过它。',
            en: 'Rain flattens the poster back onto the wood. Yet you feel eyes have already read it.',
          },
          effect: 'none',
        },
      ],
    },
    {
      id: 'act01_ev02',
      act: 1,
      title: { zh: '半塌的哨亭', en: 'The Half-Collapsed Watchpost' },
      lines: [
        {
          zh: '山道旁的旧哨亭塌了一半。瓦砾下压着一具守墓骑士的骸骨，手还攥着断掉的口令牌。',
          en: 'An old watchpost lies half-collapsed beside the road. Under the rubble rests a Warden\'s skeleton, still clutching a broken countersign plate.',
        },
        {
          zh: '骸骨的胸甲上刻着半句话：「……别开门。哪怕听见我们在里面喊。」',
          en: 'Scratched into the breastplate is half a sentence: "...Do not open the gate. Even if you hear us calling from inside."',
        },
      ],
      choices: [
        {
          id: 'light',
          text: { zh: '为他点一盏引魂灯', en: 'Light a guiding lamp for him' },
          outcome: {
            zh: '灯芯亮起的一瞬，你胸口那股寒意散了些。',
            en: 'As the wick catches, the chill in your chest eases a little.',
          },
          effect: 'heal-small',
        },
        {
          id: 'listen',
          text: { zh: '取下口令牌，听完它背面的话', en: 'Take the countersign plate and read its back' },
          outcome: {
            zh: '背面刻着门枢守卫的旧口令：「灰狼未归，铁门不开」。',
            en: 'On the back is the Gatewarden\'s old countersign: "The Grey Wolf is away; the Iron Gate stays shut."',
          },
          effect: 'clue',
          set: { clue_act01_countersign: true },
        },
        {
          id: 'salvage',
          text: { zh: '翻找哨亭里的补给箱', en: 'Search the post\'s supply chest' },
          outcome: {
            zh: '箱底还有几支没受潮的能量药剂和一小袋金币。',
            en: 'At the bottom are a few dry energy vials and a small pouch of coins.',
          },
          effect: 'gold-small',
        },
      ],
    },
  ],

  bossIntro: {
    id: 'act01_boss_intro',
    act: 1,
    trigger: 'boss_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act1_gate', holdMs: 1600, kenBurns: 'in', ambientFx: 'mist' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '铁墓巨门缓缓震动。门缝里睁开一双石质的眼睛，锈蚀的甲片哗啦作响。',
          en: 'The great gate shudders. In its seam two stone eyes open, and rusted plates rasp as one.',
        },
        effect: 'shake',
      },
      line(
        'otto',
        'center',
        {
          zh: '「口令。守墓者为何而来？」',
          en: '"Countersign. Why does a Warden come?"',
        },
        'portrait_npc_vigil',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「灰狼未归，铁门不开。我来……替他把门打开。」',
          en: '"The Grey Wolf is away; the Iron Gate stays shut. I am here... to open it in his stead."',
        },
      ),
      line(
        'otto',
        'center',
        {
          zh: '「……口令对上。可锁芯还认最后一关：证明你配得上走进守墓者的长廊！」',
          en: '"...Countersign accepted. One lock remains: prove you are worthy to walk the Wardens\' gallery!"',
        },
        'portrait_npc_vigil',
        undefined,
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '石像举起断齿的巨盾，砸裂了脚边的石板。',
          en: 'The stone guardian raises a broken-toothed shield and splits the flagstones at its feet.',
        },
        effect: 'shake',
      },
    ],
  },

  bossOutro: {
    id: 'act01_boss_outro',
    act: 1,
    trigger: 'boss_outro',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      line(
        'otto',
        'center',
        {
          zh: '「……钥匙……在锁芯里……长廊第五百级……他们都在那里……」',
          en: '"...The key... in the lock... the five hundredth step... they are all there..."',
        },
        'portrait_npc_vigil',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '奥托的双眼熄灭，门枢落下一枚沉重的铜钥，正好嵌进你的掌心。',
          en: 'Otto\'s eyes go dark. From the gate\'s pivot drops a heavy bronze key, fitting itself into your palm.',
        },
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球凑近铜钥嗅了嗅，尾巴绷得笔直。）',
          en: '(Soot sniffs the bronze key, tail stiff as a rod.)',
        },
        'portrait_cat',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '钥匙背面刻着一行小字：「吾等守门，非守门后之物。」',
          en: 'Engraved on the back: "We guard the gate, not what lies behind it."',
        },
      },
    ],
  },

  outro: {
    id: 'act01_outro',
    act: 1,
    trigger: 'act_outro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'cg',
        cg: 'cg_act1_gate',
        holdMs: 2600,
        kenBurns: 'out',
        ambientFx: 'mist',
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '铁门在身后合拢。长廊两侧插满断剑，雨声被厚重的石壁吞没。',
          en: 'The iron gate closes behind you. Broken swords line the gallery, and the rain is swallowed by thick stone.',
        },
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球的毛慢慢伏了下去，喉咙里发出低低的呜声。）',
          en: '(Soot\'s fur slowly settles. A low, worried rumble rolls in the cat\'s throat.)',
        },
        'portrait_cat',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '这里没有腐臭味。只有铁锈、旧蜡，和某种更冷的东西。',
          en: 'There is no stench of rot here. Only rust, old wax, and something colder.',
        },
      },
      { kind: 'fade', to: 'black', ms: 500 },
    ],
    next: 'act02_intro',
  },
};
