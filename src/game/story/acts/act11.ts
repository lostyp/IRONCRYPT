import type { LocalizedText } from '../types';
import type { ActBundle, CutsceneBeat } from './types';

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  lampwright: { zh: '执灯人残影', en: 'Echo of the Lampwright' },
  vigil: { zh: '守夜人亡魂', en: 'Vigil Wraith' },
  gatekeeper: { zh: '霜铠守门人', en: 'Frostmail Gatekeeper' },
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

export const ACT11: ActBundle = {
  act: 11,
  volume: 'frost',
  title: { zh: '霜葬之门', en: 'Frostburial Gate' },
  boss: { id: 'boss_act11_gatekeeper', name: N.gatekeeper, kind: 'mid' },

  intro: {
    id: 'act11_intro',
    act: 11,
    trigger: 'act_intro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act11_open', holdMs: 2800, kenBurns: 'in', ambientFx: 'snow' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '冰层厚得像一整块墨玉。透过冰面往下看，能看见一列很长很长的剪影，从门口一直排进黑暗深处。',
          en: 'The ice is thick as a slab of black jade. Through it below, a very long column of silhouettes stretches from the gate into the dark.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '他们不是在挣扎。他们排着队，一个跟着一个，手里捧着灯，低着头往里走。',
          en: 'They are not struggling. They walk in a line, one behind another, lanterns in hand, heads bowed, heading inward.',
        },
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球把爪子轻轻搭在冰面上，喉咙里滚出一声很低的呜咽。）',
          en: '(Soot lays a paw softly on the ice, a low whimper rolling in its throat.)',
        },
        'portrait_cat',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '台阶顶端，那盏破灯还亮着。灯旁浮着一个淡淡的、提灯人的影子。',
          en: 'At the top of the steps the cracked lantern still burns. Beside it hovers a faint shadow of the lamp-bearer.',
        },
        effect: 'flash',
      },
      line(
        'lampwright',
        'left',
        {
          zh: '「灯只能送到这儿了。下面那个，是当年给他们点路的人。……他认得这盏灯，也认得我这张脸——别让他看见你手里有火。」',
          en: '\"The lantern goes no farther. The one below lit the way for them, once... He knows this lamp, and he knows my face. Do not let him see fire in your hand.\"',
        },
        'portrait_lampwright',
      ),
      line(
        'vigil',
        'left',
        {
          zh: '「活人。好久没有活人肯走下这道门了。他们不是被押来的——他们是自己走进去的。」',
          en: '\"A living one. No living soul has walked down this gate in a long while. They were not herded in — they walked in of their own will.\"',
        },
        'portrait_npc_vigil',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「三千个人，自己走进霜里？为什么？」',
          en: '"Three thousand people walked into the frost on their own? Why?"',
        },
      ),
      line(
        'vigil',
        'left',
        {
          zh: '「因为那时他们说，霜下面有一样东西能压住深渊。信了的人，就成了队列的一部分。不信的人……也没能回来。」',
          en: '\"Because they were told something beneath the frost could hold back the Abyss. Those who believed became part of the column. Those who did not... did not come back either.\"',
        },
        'portrait_npc_vigil',
      ),
      { kind: 'fade', to: 'black', ms: 450 },
    ],
  },

  events: [
    {
      id: 'act11_ev01',
      act: 11,
      title: { zh: '冰下的灯队', en: 'The Lantern Column Under the Ice' },
      lines: [
        {
          zh: '离门最近的那一具剪影被冻在冰里，手掌还保持着捧灯的姿势。灯里早没有火，只剩一圈黑灰。',
          en: 'The silhouette nearest the gate is frozen in the ice, hands still cupped around a lamp. No flame remains inside — only a ring of black ash.',
        },
        {
          zh: '他的另一只手搭在门框上，指节指向门内。冰面上刻着一行歪歪扭扭的字：「别叫醒前面的人。」',
          en: 'The other hand rests on the doorframe, knuckles pointing inward. On the ice a crooked line is scratched: \"Do not wake those ahead.\"',
        },
      ],
      choices: [
        {
          id: 'study',
          text: { zh: '沿着队列的数一数有多少人', en: 'Count the column as far as you can see' },
          outcome: {
            zh: '数到第三千个时，前面还有影子。这条线上的名字，比史书上的任何一页都多。',
            en: 'At three thousand there are still shadows ahead. This column holds more names than any page in any chronicle.',
          },
          effect: 'clue',
          set: { clue_act11_column: true },
        },
        {
          id: 'bow',
          text: { zh: '朝冰中的剪影微微欠身', en: 'Bow slightly to the frozen figures' },
          outcome: {
            zh: '冰层深处传来极轻的一声回响，像有三千个人同时松了一口气。',
            en: 'From deep within the ice comes a faint echo, as if three thousand souls breathed out at once.',
          },
          effect: 'buff-shield',
        },
        {
          id: 'rest',
          text: { zh: '靠着门框，把冻僵的手搓热', en: 'Lean on the doorframe and rub your hands warm' },
          outcome: {
            zh: '呼吸在面前结霜。你握紧了剑柄，才觉得掌心有了知觉。',
            en: 'Your breath frosts before your face. You grip your weapon until your palms feel again.',
          },
          effect: 'heal-small',
        },
      ],
    },
    {
      id: 'act11_ev02',
      act: 11,
      title: { zh: '向导的记忆', en: 'The Guide\'s Memory' },
      lines: [
        {
          zh: '守夜人亡魂绕过一根冰柱，柱里冻着一截断掉的守墓骑士团旗杆，旗面早被冰吞了。',
          en: 'The Vigil Wraith leads you around an ice pillar. Frozen inside is a broken Warden banner pole, its cloth long since swallowed by the ice.',
        },
        {
          zh: '「当年守在这道门前的骑士，后来都成了门后的东西。他们守的，从来不是生路。」',
          en: '\"The knights who kept this gate all became what lies behind it. They never guarded a way out.\"',
        },
      ],
      choices: [
        {
          id: 'ask-vigil',
          text: { zh: '问守夜人，他自己是哪一年进来的', en: 'Ask the Vigil Wraith what year he came down' },
          outcome: {
            zh: '「记不清了。反正那会儿，达里安的爷爷还没出生。」', en: '"I cannot remember. Darian\'s grandfather was not yet born, back then."',
          },
          effect: 'clue',
          set: { clue_act11_vigil_age: true },
        },
        {
          id: 'salute',
          text: { zh: '对着冰柱里的旗杆敬礼', en: 'Salute the frozen banner pole' },
          outcome: {
            zh: '守夜人沉默了一会儿，也抬起半透明的手，回了一个很老的军礼。',
            en: 'The wraith falls silent, then raises a translucent hand in a very old military salute.',
          },
          effect: 'buff-damage',
        },
        {
          id: 'chest',
          text: { zh: '翻找冰柱旁的旧行囊', en: 'Search the old packs beside the pillar' },
          outcome: {
            zh: '几枚没被冰裂的银币和一支封好的冻伤膏，还够用。',
            en: 'A few coins unbroken by frost and a sealed salve for frostbite.',
          },
          effect: 'gold-small',
        },
      ],
    },
  ],

  bossIntro: {
    id: 'act11_boss_intro',
    act: 11,
    trigger: 'boss_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act11_open', holdMs: 1600, kenBurns: 'in', ambientFx: 'snow' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '冰阶尽头立着一具披满霜甲的骑士。他缓缓转头，面甲下的冰碴簌簌往下掉。',
          en: 'At the foot of the ice steps stands a knight sheathed in frost-mail. He turns his head slowly, ice chips sifting from behind the visor.',
        },
        effect: 'shake',
      },
      line(
        'gatekeeper',
        'center',
        {
          zh: '「灯。谁点的灯？」',
          en: '"A lamp. Who lit a lamp?"',
        },
        'portrait_npc_vigil',
      ),
      line(
        'vigil',
        'left',
        {
          zh: '「别让他看见火——他在替霜守门！」',
          en: '\"Keep the fire from his sight — he keeps the gate for the frost!\"',
        },
        'portrait_npc_vigil',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「这门后是三千个自己走进来的人。我来替他们问一句——值吗？」',
          en: '"Beyond this gate are three thousand who walked in willingly. I come to ask for them — was it worth it?"',
        },
      ),
      line(
        'gatekeeper',
        'center',
        {
          zh: '「问话的人，先过门。门，只让霜同意的人过。」',
          en: '"Whoever would ask must pass the gate. The gate admits only those the frost allows."',
        },
        'portrait_npc_vigil',
      ),
    ],
  },

  bossOutro: {
    id: 'act11_boss_outro',
    act: 11,
    trigger: 'boss_outro',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '霜甲一块块剥落，露出里面年轻得刺目的脸——他比达里安还年轻。',
          en: 'The frost-mail sloughs off plate by plate, revealing a face startlingly young — younger than Darian.',
        },
      },
      line(
        'gatekeeper',
        'center',
        {
          zh: '「……我不是在守门。我是在等……等有人告诉我，我的名字还作数。」',
          en: '\"...I was not guarding a gate. I was waiting... for someone to tell me my name still counts.\"',
        },
      ),
      line(
        'soot',
        'left',
        {
          zh: '（煤球凑近他手心闻了闻，轻轻叫了一声。）',
          en: '(Soot sniffs at his open palm and gives a soft mew.)',
        },
        'portrait_cat',
      ),
      line(
        'vigil',
        'left',
        {
          zh: '「他守了三千年，连自己姓什么都忘了。把他的名字刻进图鉴吧——献祭者，第三列，头名。」',
          en: '\"He kept watch three thousand years and forgot even his own family name. Set it down in the codex — the Offerants, Third Rank, first name.\"',
        },
        'portrait_npc_vigil',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '霜窟主道在门后敞开。冰壁上，三千道低头的剪影同时朝你偏了偏头。',
          en: 'Behind him the Frost Crypt\'s main road opens. On the ice walls, three thousand bowed silhouettes turn their heads toward you at once.',
        },
        effect: 'flash',
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '【Codex 图鉴页「献祭者」已解锁】冰面浮出一行浅蓝的刻字。',
          en: '[Codex page "The Offerants" unlocked] A line of pale blue script surfaces on the ice.',
        },
      },
    ],
  },

  outro: {
    id: 'act11_outro',
    act: 11,
    trigger: 'act_outro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act11_open', holdMs: 2400, kenBurns: 'out', ambientFx: 'snow' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '你走下霜葬之门。身后的冰壁上映着那列很长的影子，一直排进主道深处。',
          en: 'You pass beneath the Frostburial Gate. On the ice behind you the long column of shadows runs on, deep into the main road.',
        },
      },
      line(
        'vigil',
        'left',
        {
          zh: '「再往下是深坑回廊。水是活水，冰是死冰。有人曾经在那儿喊过话，你到了会听见。」',
          en: '\"Below lies the Deep Pit Gallery. The water flows; the ice is dead. Someone once called out there. You will hear it when you arrive.\"',
        },
        'portrait_npc_vigil',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「听见什么？」',
          en: '"Hear what?"',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '守夜人没有回答。只有水声从下面传上来，一下一下，像有人在敲一封没寄出的信。',
          en: 'The wraith does not answer. Only the sound of water rises from below, beat by beat, like someone knocking on a letter never sent.',
        },
      },
      { kind: 'fade', to: 'black', ms: 500 },
    ],
    next: 'act12_intro',
  },
};
