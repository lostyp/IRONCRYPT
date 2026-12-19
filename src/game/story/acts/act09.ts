import type { LocalizedText } from '../types';
import type { ActBundle, CutsceneBeat } from './types';

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  darian: { zh: '钢铁守望者·达里安', en: 'The Iron Warden, Darian' },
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

export const ACT09: ActBundle = {
  act: 9,
  volume: 'catacombs',
  title: { zh: '钢铁守望者', en: 'The Iron Warden' },
  boss: { id: 'boss_warden', name: N.darian, kind: 'large' },

  intro: {
    id: 'act09_intro',
    act: 9,
    trigger: 'act_intro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_boss_warden', holdMs: 2800, kenBurns: 'in', ambientFx: 'ash' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '内殿穹顶高得望不见顶。钢铁守望者立在封印门前，三年没有挪过一步。',
          en: 'The inner vault\'s ceiling vanishes into dark. The Iron Warden stands before the seal gate, not having moved a step in three years.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '他的甲缝里长出黑色的根须，与门上的封印缠在一起。他已经成了封印的一部分。',
          en: 'Black roots grow from his armor seams and twine with the seal on the gate. He has become part of it.',
        },
      },
      line(
        'darian',
        'center',
        {
          zh: '「……骑士团的徽章。你从哪儿弄来的？」',
          en: '"...A Warden crest. Where did you get that?"',
        },
        'portrait_darian',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「从你的营地。五百个人跪在誓约石板前，等一个交代。」',
          en: '"From your camp. Five hundred knelt before the oath-slab, waiting for an answer."',
        },
      ),
      line(
        'darian',
        'center',
        {
          zh: '「……交代。好。先让我看看，你配不配替他们来要。」',
          en: '"...An answer. Good. First let me see whether you are worth their asking."',
        },
        'portrait_darian',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '巨斧从地面拔起，带出一串碎裂的锁链。',
          en: 'A great axe tears free of the floor, trailing a string of shattered chains.',
        },
        effect: 'shake',
      },
    ],
  },

  events: [
    {
      id: 'act09_ev01',
      act: 9,
      title: { zh: '内殿的战旗', en: 'The Banner of the Inner Vault' },
      lines: [
        {
          zh: '内殿立柱上挂着守墓骑士团的战旗，旗面被撕成两半，一半绣着狼首，一半绣着道廷的圣眼。',
          en: 'A Warden banner hangs from a pillar, torn in two — half the wolf head, half the Synod\'s holy eye.',
        },
        {
          zh: '旗杆下压着一卷没写完的阵亡名册，最后一页停在「第五百人」。',
          en: 'Beneath the pole lies an unfinished roll of the fallen; the last page stops at "the five hundredth".',
        },
      ],
      choices: [
        {
          id: 'tear',
          text: { zh: '把道廷那一半撕下来', en: 'Tear away the Synod half' },
          outcome: {
            zh: '布帛裂开的声音很脆。你手里只剩狼首，和一面干净的边。',
            en: 'The cloth parts with a crisp sound. Only the wolf head remains in your hand, and a clean edge.',
          },
          effect: 'buff-damage',
        },
        {
          id: 'read',
          text: { zh: '读完阵亡名册的最后一页', en: 'Read the last page of the roll' },
          outcome: {
            zh: '第五百个名字后面没有写死因，只画了一个狼首——那是「失踪」的记号。',
            en: 'After the five hundredth name there is no cause, only a wolf head — the mark for "missing".',
          },
          effect: 'clue',
          set: { clue_act09_missing_five_hundredth: true },
        },
        {
          id: 'wrap',
          text: { zh: '把名册重新卷好，放回旗杆下', en: 'Roll the list and set it back beneath the pole' },
          outcome: {
            zh: '名册归位的一刻，内殿的风停了。',
            en: 'The moment the roll is set down, the vault\'s wind stops.',
          },
          effect: 'heal-small',
        },
      ],
    },
    {
      id: 'act09_ev02',
      act: 9,
      title: { zh: '达里安的供台', en: 'Darian\'s Offering Table' },
      lines: [
        {
          zh: '封印门前有一座小小的供台，上面摆着一只旧木马、一枚儿童发带，和半块没吃完的干粮。',
          en: 'Before the seal gate sits a small offering table: an old wooden horse, a child\'s hair ribbon, and half a ration.',
        },
        {
          zh: '木马底下压着一张纸，画着一个高大的骑士牵着小女孩的手，旁边歪歪扭扭写着：「爸爸守门，艾莉娅守爸爸」。',
          en: 'Under the horse lies a drawing: a tall knight holding a little girl\'s hand. Beside it, in clumsy letters: "Papa guards the gate, Aria guards Papa."',
        },
      ],
      choices: [
        {
          id: 'kneel',
          text: { zh: '在供台前单膝跪下', en: 'Kneel on one knee before the table' },
          outcome: {
            zh: '你听见身后传来极轻的甲片摩擦声，随即又归于安静。',
            en: 'Behind you comes the faintest rasp of armor, then silence again.',
          },
          effect: 'buff-shield',
        },
        {
          id: 'keep',
          text: { zh: '把那张画收进怀里', en: 'Take the drawing with you' },
          outcome: {
            zh: '纸角被捏得发皱。你想，等见到艾莉娅，要把它还给她。',
            en: 'The paper creases in your grip. When you find Aria, you will give it back to her.',
          },
          effect: 'clue',
          set: { clue_act09_aria_drawing: true },
        },
        {
          id: 'light',
          text: { zh: '为供台点一盏灯', en: 'Light a lamp for the offering table' },
          outcome: {
            zh: '灯焰很小，却把木马的影子拉得很长，像一个骑士。',
            en: 'The flame is small, yet it stretches the wooden horse\'s shadow long, like a knight.',
          },
          effect: 'energy-small',
        },
      ],
    },
  ],

  bossIntro: {
    id: 'act09_boss_intro',
    act: 9,
    trigger: 'boss_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_boss_warden', holdMs: 1800, kenBurns: 'in', ambientFx: 'ash' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '达里安抬起巨斧。门上的黑根须一根根绷紧，整座内殿随之低鸣。',
          en: 'Darian lifts the great axe. The black roots on the gate pull taut, and the whole vault groans.',
        },
        effect: 'shake',
      },
      line(
        'darian',
        'center',
        {
          zh: '「第一斧，为五百个没能走出去的人。」',
          en: '"First axe-blow — for the five hundred who never walked out."',
        },
        'portrait_darian',
      ),
      line(
        'darian',
        'center',
        {
          zh: '「第二斧，为我的女儿。第三斧——为我自己。」',
          en: '"Second — for my daughter. Third — for myself."',
        },
        'portrait_darian',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「三斧之后，你得活着听我把话说完。」',
          en: '"After three blows, you have to stay alive long enough to hear me out."',
        },
      ),
    ],
  },

  bossOutro: {
    id: 'act09_boss_outro',
    act: 9,
    trigger: 'boss_outro',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '巨斧落地。达里安半跪在封印门前，甲缝里的黑根须一根根枯萎、脱落。',
          en: 'The great axe falls. Darian kneels before the seal gate as the black roots wither and drop from his seams one by one.',
        },
      },
      line(
        'darian',
        'center',
        {
          zh: '「……灰烬。道廷的人……带走了我的女儿。她被关在黑曜堡的囚禁之塔。」',
          en: '"...Ash. The Synod took my daughter. She is held in the Prison Tower of the Obsidian Citadel."',
        },
        'portrait_darian',
      ),
      line(
        'darian',
        'center',
        {
          zh: '「拿走我的血誓徽记。它会替你敲开那些不肯开的门……也会替我看着她。」',
          en: '"Take my blood-oath sigil. It will open doors that refuse to open... and it will watch over her for me."',
        },
        'portrait_darian',
      ),
      {
        kind: 'cg',
        cg: 'cg_act09_close',
        holdMs: 2600,
        kenBurns: 'out',
        ambientFx: 'ash',
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '他把徽记按进你掌心，手掌粗粝，力气却已经快用尽了。',
          en: 'He presses the sigil into your palm. His hand is rough, his strength nearly spent.',
        },
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球跳上达里安的膝头，用脑袋抵着他的胸甲。）',
          en: '(Soot leaps onto Darian\'s knee and presses its head to his breastplate.)',
        },
        'portrait_cat',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「我会把她带回来。也会把门守住——这次，有人替你守。」',
          en: '"I will bring her back. And I will hold the gate — this time, someone holds it for you."',
        },
      ),
    ],
  },

  outro: {
    id: 'act09_outro',
    act: 9,
    trigger: 'act_outro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act09_close', holdMs: 2400, kenBurns: 'in', ambientFx: 'ash' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '达里安靠在封印门上，慢慢闭上了眼睛。门上的黑根须随之褪成灰白。',
          en: 'Darian leans against the seal gate and slowly closes his eyes. The black roots on the gate fade to grey.',
        },
      },
      line(
        'darian',
        'center',
        {
          zh: '「……霜下面……还有个老家伙在等。尤里安。去听听他怎么说。」',
          en: '"...Beneath the frost... an old man is waiting. Yurian. Go hear what he has to say."',
        },
        'portrait_darian',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '封印外殿的地缝里透出冰蓝色的光。霜，正沿着石阶往上爬。',
          en: 'Ice-blue light seeps from a crack in the outer chamber. Frost is climbing the steps.',
        },
      },
      { kind: 'fade', to: 'black', ms: 500 },
    ],
    next: 'hub_after_act09',
  },

  hubAfter: {
    id: 'hub_after_act09',
    act: 9,
    trigger: 'hub_interlude',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_prologue_beacon', holdMs: 1800, kenBurns: 'in', ambientFx: 'mist' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '你带着血誓徽记回到圣所。铁砧在黑暗里发出一声长鸣，像认出了故人的手。',
          en: 'You return to the Sanctuary with the blood-oath sigil. The Anvil gives a long ring in the dark, as if recognizing an old hand.',
        },
      },
      line(
        'keeper',
        'left',
        {
          zh: '「军械库的门开了。守墓骑士的旧藏，随你挑。还有——铁砧说，它想再打一件东西。」',
          en: '"The Armory is open. The Wardens\' old hoard is yours to choose. And — the Anvil says it wants to forge one more thing."',
        },
        'portrait_npc_vigil',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '【军械库与铁砧升级已解锁】圣所的火盆烧得更旺了。',
          en: '[Armory and Anvil upgrades unlocked] The sanctuary brazier burns brighter.',
        },
        effect: 'flash',
      },
      line(
        'ash',
        'right',
        {
          zh: '「达里安说霜下有个老家伙在等。尤里安——初代锚定者。」',
          en: '"Darian said an old man waits beneath the frost. Yurian — the first Anchor."',
        },
      ),
      line(
        'soot',
        'left',
        {
          zh: '（煤球蹲在铁砧旁，尾巴尖一下一下敲着砧面，像在催工。）',
          en: '(Soot sits by the Anvil, tail tapping the surface as if hurrying the smith.)',
        },
        'portrait_cat',
      ),
    ],
  },
};
