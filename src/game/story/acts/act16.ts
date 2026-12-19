import type { LocalizedText } from '../types';
import type { ActBundle, CutsceneBeat } from './types';

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  yurian: { zh: '尤里安残魂', en: 'Yurian\'s Remnant' },
  faceless: { zh: '祭魂使·无面', en: 'The Faceless, Soul-offering Herald' },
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

export const ACT16: ActBundle = {
  act: 16,
  volume: 'frost',
  title: { zh: '初代锚定者', en: 'The First Anchor' },
  boss: { id: 'boss_act16_faceless', name: N.faceless, kind: 'mid' },

  intro: {
    id: 'act16_intro',
    act: 16,
    trigger: 'act_intro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act16_open', holdMs: 2800, kenBurns: 'in', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '祭魂阶梯一级一级往上，越往上越亮。到了尽头的平台，你看见了一条河——一条由三千朵魂火汇成的、缓缓流动的河。',
          en: 'The Soul-Offering Steps climb, brightening with every level. At the summit platform you see a river — a slow river of three thousand soul-fires.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '河心站着一个半透明的老人。他的白须一直垂到腰际，手里的灯早已熄了。',
          en: 'In the river\'s midst stands a translucent old man, white beard hanging to his waist, the lamp in his hand long gone out.',
        },
      },
      line(
        'yurian',
        'center',
        {
          zh: '「以灵魂为薪火，三千年，火还没熄。」',
          en: '"With souls for kindling, three thousand years, and the fire has not yet gone out."',
        },
        'portrait_archlich',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '魂火河映在他的脸上，明明灭灭，像一张写了三千年都没写完的纸。',
          en: 'The river\'s light plays across his face, wavering — like a page three thousand years in the writing and still unfinished.',
        },
        effect: 'flash',
      },
      line(
        'ash',
        'right',
        {
          zh: '「……尤里安？达里安说，你在霜下面等。」',
          en: '"...Yurian? Darian said you were waiting beneath the frost."',
        },
      ),
      line(
        'yurian',
        'center',
        {
          zh: '「达里安……（他低声重复这个名字，像在辨认一个很久以前的部下）他等的人不是我。他等的，是我没能守住的东西。」',
          en: '"Darian... (he repeats the name softly, as if recalling a long-gone soldier) He was not waiting for me. He was waiting for what I failed to hold."',
        },
        'portrait_archlich',
      ),
      line(
        'yurian',
        'center',
        {
          zh: '「先回答我一件事，年轻人。你来这里，是想守住一扇门，还是想毁掉它？」',
          en: '"First answer one thing, young one. You came here — to hold a gate, or to break it?"',
        },
        'portrait_archlich',
      ),
      { kind: 'fade', to: 'black', ms: 450 },
    ],
  },

  events: [
    {
      id: 'act16_ev01',
      act: 16,
      title: { zh: '魂火河', en: 'The River of Soul-Fires' },
      lines: [
        {
          zh: '魂火河沿岸的石阶上，密密麻麻坐着一排排早已风干的人形。每个人面前都有一只空碗，碗底结着盐霜。',
          en: 'Along the steps beside the river sit rows of long-withered figures, each before an empty bowl rimed with salt.',
        },
        {
          zh: '不远处，最后一级台阶上还有一道新鲜的脚印——三年前留下的，尺码和达里安的一样。',
          en: 'Nearby, on the last step, is one fresh footprint — left three years ago, the same size as Darian\'s.',
        },
      ],
      choices: [
        {
          id: 'read',
          text: { zh: '蹲下去读碗底的刻痕', en: 'Kneel and read the marks inside the bowls' },
          outcome: {
            zh: '每一只碗底都刻着同一个字：「锚」。这些人是被当作燃料摆在这里的。',
            en: 'Every bowl\'s bottom is carved with one word: "Anchor". These people were set here as fuel.',
          },
          effect: 'clue',
          set: { clue_act16_anchor_bowls: true },
        },
        {
          id: 'light',
          text: { zh: '向魂火河献一点自己的火光', en: 'Offer a spark of your own flame to the river' },
          outcome: {
            zh: '一星火苗落进河里，河面轻轻亮了一下，仿佛三千个人同时转过头来。',
            en: 'A spark falls into the river; the surface brightens as if three thousand heads turned at once.',
          },
          effect: 'buff-shield',
        },
        {
          id: 'rest',
          text: { zh: '靠着石阶坐一会儿，看魂火流动', en: 'Sit by the steps and watch the soul-fires drift' },
          outcome: {
            zh: '胸口丁点大的寒意被河光照散了一些。',
            en: 'The river\'s glow thins the small, hard chill sitting in your chest.',
          },
          effect: 'heal-small',
        },
      ],
    },
    {
      id: 'act16_ev02',
      act: 16,
      title: { zh: '锚的旧话', en: 'What the Anchors Were Told' },
      lines: [
        {
          zh: '河岸的石碑上刻着三千年前朝廷的许诺：「凡入霜河者，其名永存，其家得庇。」',
          en: 'On a riverside stele is carved the court\'s promise of three thousand years ago: "Who enters the Frost River, their name endures, their kin are sheltered."',
        },
        {
          zh: '石碑的背面没有字。那些人的家人，后来怎样了，没人记下来。',
          en: 'The stele\'s back is blank. What became of their families was never recorded.',
        },
      ],
      choices: [
        {
          id: 'touch',
          text: { zh: '把手贴在石碑的正面', en: 'Lay your palm on the stele\'s face' },
          outcome: {
            zh: '石面竟有一点余温。像有人隔着三千年，还攥着这张许诺不肯松手。',
            en: 'The stone holds a trace of warmth — as if someone has clutched this promise for three thousand years, unwilling to let go.',
          },
          effect: 'buff-damage',
        },
        {
          id: 'turn',
          text: { zh: '绕到碑后，把空白的那面拍干净', en: 'Walk around and brush the blank side clean' },
          outcome: {
            zh: '石粉落下，背面竟浮出浅浅的划痕——无数个名字，是入河者自己刻下的。',
            en: 'Dust falls; faint scratches emerge on the back — countless names, scratched there by the entrants themselves.',
          },
          effect: 'clue',
          set: { clue_act16_names_on_back: true },
        },
        {
          id: 'coins',
          text: { zh: '把随身铜币放进岸边一只空碗', en: 'Drop a few coins into an empty bowl by the bank' },
          outcome: {
            zh: '铜币落碗的声音很轻。河面上，一朵魂火朝你浮了浮。',
            en: 'The coins clink softly. On the river, one soul-fire drifts gently toward you.',
          },
          effect: 'gold-small',
        },
      ],
    },
    {
      id: 'act16_ev03',
      act: 16,
      title: { zh: '尤里安的问题', en: 'Yurian\'s Question' },
      lines: [
        {
          zh: '尤里安坐在河心的石台上，脚下是流了三千年也不见少的魂火。',
          en: 'Yurian sits on a stone dais mid-river, the soul-fires flowing beneath his feet, undiminished in three thousand years.',
        },
        {
          zh: '「你手里有密令。上面写着『以人为锚』。你怎么看这句话？」',
          en: '"You carry the secret order. It says \'use people as anchors\'. What do you make of those words?"',
        },
      ],
      choices: [
        {
          id: 'no',
          text: { zh: '「拿人当燃料，不叫守护。」', en: '"Burning people for fuel is not guarding."' },
          outcome: {
            zh: '尤里安没有立刻回答。魂火河却在这一瞬暗了半分，又慢慢亮回来。',
            en: 'Yurian does not answer at once. The river dims a shade at that instant, then slowly brightens back.',
          },
          effect: 'buff-damage',
        },
        {
          id: 'maybe',
          text: { zh: '「如果别无选择，我也只能……先活下去再说。」', en: '"If there is no other way, I can only... survive first and decide after."' },
          outcome: {
            zh: '尤里安轻轻点头，那点头里没有赞许，也没有责备。',
            en: 'Yurian nods slightly — neither approving nor blaming.',
          },
          effect: 'buff-shield',
        },
        {
          id: 'ask',
          text: { zh: '「先说说你当年怎么选的。」', en: '"Tell me first what you chose."' },
          outcome: {
            zh: '「我选了责任。然后我活了很久，久到忘了自己是谁。」',
            en: '"I chose duty. And I lived long — long enough to forget who I was."',
          },
          effect: 'clue',
          set: { clue_act16_yurian_choice: true },
        },
      ],
    },
  ],

  bossIntro: {
    id: 'act16_boss_intro',
    act: 16,
    trigger: 'boss_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act16_open', holdMs: 1600, kenBurns: 'in', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '魂火河忽然倒卷起来。三千朵火在河面中央绞成一团，凝成一个没有五官的高大身影。',
          en: 'The river of soul-fires reverses. Three thousand flames twist together at its center into a tall figure with no features.',
        },
        effect: 'shake',
      },
      line(
        'faceless',
        'center',
        {
          zh: '「河，不许渡。魂，不许问。祭魂使，只认点灯的人。」',
          en: '"The river may not be crossed. The souls may not be questioned. The Soul-offering Herald knows only the lamplighter."',
        },
        'portrait_faceless',
      ),
      line(
        'yurian',
        'left',
        {
          zh: '「它是我造的。当年我说『不能让他们白死』，于是有人替我把它造了出来。……小心，它不会让你受伤，它只会让你忘记为什么而打。」',
          en: '"I made it. I said, \'They must not die for nothing\' — and someone built it for me... Careful. It will not hurt you; it will only make you forget why you fight."',
        },
        'portrait_archlich',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「那就替我记得。」',
          en: '"Then remember for me."',
        },
      ),
    ],
  },

  bossOutro: {
    id: 'act16_boss_outro',
    act: 16,
    trigger: 'boss_outro',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '无面的身影散回河面，化作三千朵轻轻漂开的魂火。没有五官的那张脸消失前，仿佛朝尤里安的方向偏了偏。',
          en: 'The faceless figure scatters back onto the river as three thousand gently drifting fires. Before its blank face vanishes it seems to tilt toward Yurian.',
        },
      },
      line(
        'yurian',
        'center',
        {
          zh: '「……它还记得我。三千年了，它还记得。」',
          en: '"...It still remembers me. Three thousand years, and it still remembers."',
        },
        'portrait_archlich',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '尤里安从石台上站起，魂火河在他身后缓缓让开一条路。他从怀里取出一枚被摩挲得发亮的铜牌。',
          en: 'Yurian rises from the dais; the river slows and parts behind him. From his breast he draws a copper plate worn bright by handling.',
        },
      },
      {
        kind: 'cg',
        cg: 'cg_act16_close',
        holdMs: 2600,
        kenBurns: 'out',
        ambientFx: 'rift',
      },
      line(
        'yurian',
        'center',
        {
          zh: '「信标下面压着更早的一场失败——比我更早，比道廷更早。那些人是知道的，所以他们才拼命想造一个新的。」',
          en: '"Beneath the Beacon lies an older failure — older than me, older than the Synod. They knew it. That is why they are so desperate to forge a new one."',
        },
        'portrait_archlich',
      ),
      line(
        'yurian',
        'center',
        {
          zh: '「铸坊在下面。那里有你想要的答案，也有一簇我始终没能点着的火。」',
          en: '"The Forge lies below. There you will find the answers you seek — and a flame I never could kindle."',
        },
        'portrait_archlich',
      ),
      line(
        'soot',
        'left',
        {
          zh: '（煤球跳上尤里安脚边的石阶，往铸坊的方向望去，尾巴竖得笔直。）',
          en: '(Soot leaps to the step by Yurian\'s feet and gazes toward the Forge, tail straight as a rod.)',
        },
        'portrait_cat',
      ),
    ],
  },

  outro: {
    id: 'act16_outro',
    act: 16,
    trigger: 'act_outro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act16_close', holdMs: 2400, kenBurns: 'in', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '祭魂阶梯的尽头裂开一道向下的铜门。门缝里透出的，是与这片霜地格格不入的暖光。',
          en: 'At the steps\' end a brass door slides open downward. What seeps through its seam is warm light — wholly out of place in this frost.',
        },
      },
      line(
        'yurian',
        'left',
        {
          zh: '「去铸坊。找到那簇火，别学我把它看成一枚钉子。」',
          en: '"Go to the Forge. Find that flame. Do not learn from me to see it as a nail to be hammered in."',
        },
        'portrait_archlich',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '【Act 17 王陵铸坊 · 入口已解锁】',
          en: '[Act 17 Royal Forge — entry unlocked]',
        },
        effect: 'flash',
      },
      { kind: 'fade', to: 'black', ms: 500 },
    ],
    next: 'act17_intro',
  },
};
