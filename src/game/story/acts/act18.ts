import type { LocalizedText } from '../types';
import type { ActBundle, CutsceneBeat } from './types';

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  crown: { zh: '黎明守卫·焰冠骑士', en: 'Dawnwarden, the Flame-Crowned' },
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

export const ACT18: ActBundle = {
  act: 18,
  volume: 'frost',
  title: { zh: '黎明之火', en: 'The Dawnfire' },
  boss: { id: 'boss_act18_crownwarden', name: N.crown, kind: 'mid' },

  intro: {
    id: 'act18_intro',
    act: 18,
    trigger: 'act_intro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act18_open', holdMs: 2800, kenBurns: 'in', ambientFx: 'embers' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '陵寝前庭是十万级台阶的顶端。金门紧闭，一个披着焰纹重甲的骑士立在门前，举着一支燃烧的火把。',
          en: 'The necropolis forecourt crowns a hundred thousand steps. The golden gate is shut; before it stands a knight in flame-crested armor, raising a burning torch.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '火把的火不烫人，甚至带着一丝不合时宜的暖意——那就是黎明之火分出来的一缕。',
          en: 'The torch\'s flame does not scorch; it even carries an out-of-season warmth — a wisp split from the Dawnfire.',
        },
      },
      line(
        'crown',
        'center',
        {
          zh: '「前代锚定者的试炼就在这道门后。想碰那簇火，先证明你受得住它。」',
          en: '"The trial of the anchors before you lies behind this gate. Would you touch that flame? First prove you can bear it."',
        },
      ),
      line(
        'ash',
        'right',
        {
          zh: '「我受不受得住，不是由手里的火把来定的。」',
          en: '"Whether I can bear it is not for a torch in your hand to decide."',
        },
      ),
      line(
        'crown',
        'center',
        {
          zh: '「说得好。那么，让我看看你在暗处走了这么远，还剩几分亮。」',
          en: '"Well said. Then show me how much light remains in you, after walking so far in the dark."',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '火把一抖，焰冠燃起。万级台阶上的霜，被这一下照得齐齐向后退了半尺。',
          en: 'The torch snaps; the flame-crown flares. On the hundred thousand steps, the frost falls back half a foot all at once.',
        },
        effect: 'flash',
      },
      { kind: 'fade', to: 'black', ms: 450 },
    ],
  },

  events: [
    {
      id: 'act18_ev01',
      act: 18,
      title: { zh: '万级台阶上的旧痕', en: 'Old Marks on the Steps' },
      lines: [
        {
          zh: '台阶上有被反复踩踏的痕迹，每一级正中都磨得发亮。千年前，这里曾站满了人。',
          en: 'The steps are worn by generations of footfalls, each center polished bright. A thousand years ago, they were crowded with people.',
        },
        {
          zh: '最上面几级台阶的侧壁刻着许多名字，有高有低，像是有人带着孩子来看过这场试炼。',
          en: 'The sides of the top steps are carved with many names, high and low, as if people had brought their children to watch this trial.',
        },
      ],
      choices: [
        {
          id: 'read',
          text: { zh: '俯身辨认台阶上的刻名', en: 'Bend to read the carved names' },
          outcome: {
            zh: '一个名字旁边刻着一行小字：「前年，火自己熄过一回。」——黎明之火不是第一次要熄。',
            en: 'Beside one name, a tiny note: "Two years ago, the flame went out by itself once." — the Dawnfire has dimmed before.',
          },
          effect: 'clue',
          set: { clue_act18_waning: true },
        },
        {
          id: 'warm',
          text: { zh: '在台阶上暖一暖冻僵的脚', en: 'Warm your frozen feet on the steps' },
          outcome: {
            zh: '石阶被火把烤出一点温气，你终于能站稳了。',
            en: 'The torch has warmed the stone a little, and at last you can stand steady.',
          },
          effect: 'heal-small',
        },
        {
          id: 'coin',
          text: { zh: '在台阶缝里捡几枚香客留下的旧币', en: 'Pick a few old coins from the step cracks' },
          outcome: {
            zh: '币面已经磨平，握在手里仍有分量。',
            en: 'Their faces are worn smooth, yet they still have weight in the hand.',
          },
          effect: 'gold-small',
        },
      ],
    },
    {
      id: 'act18_ev02',
      act: 18,
      title: { zh: '试炼的规矩', en: 'The Rule of the Trial' },
      lines: [
        {
          zh: '前庭的石碑上刻着试炼的规矩：「不试其力，试其心；不夺其火，请其火。」',
          en: 'A stele in the forecourt gives the trial\'s rule: "Test not the arm, test the heart; do not take the flame — ask it."',
        },
        {
          zh: '焰冠骑士站在金门前，一动不动。他等了很久，久到火把都烧短了一截。',
          en: 'The Flame-Crowned stands motionless before the gate. He has waited long — long enough for the torch to burn shorter.',
        },
      ],
      choices: [
        {
          id: 'bow',
          text: { zh: '依古礼，向金门与火把行礼', en: 'By old rite, bow to the gate and the torch' },
          outcome: {
            zh: '焰冠骑士微微侧身，让开了半步。石阶上回响着一声很轻的认可。',
            en: 'The Flame-Crowned shifts slightly, yielding half a step. A soft sound of acknowledgment echoes on the steps.',
          },
          effect: 'buff-shield',
        },
        {
          id: 'ask',
          text: { zh: '问他在这里守了多久', en: 'Ask how long he has stood guard here' },
          outcome: {
            zh: '「我守的从来不是门。我守的是这一个『请』字。」',
            en: '"I never guarded the gate. I guarded this one word: ask."',
          },
          effect: 'clue',
          set: { clue_act18_the_ask: true },
        },
        {
          id: 'brace',
          text: { zh: '不再多言，站定迎战', en: 'Say no more, and stand ready' },
          outcome: {
            zh: '你把呼吸压稳。火把的光里，你的影子第一次没有发抖。',
            en: 'You steady your breathing. In the torchlight your shadow does not tremble.',
          },
          effect: 'buff-damage',
        },
      ],
    },
  ],

  bossIntro: {
    id: 'act18_boss_intro',
    act: 18,
    trigger: 'boss_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act18_open', holdMs: 1600, kenBurns: 'in', ambientFx: 'embers' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '焰冠骑士将火把往阶上一顿。万级台阶自下而上，亮起一条火线。',
          en: 'The Flame-Crowned strikes the torch against the step. From bottom to top the hundred thousand steps kindle into a line of fire.',
        },
        effect: 'shake',
      },
      line(
        'crown',
        'center',
        {
          zh: '「焰枪既出，不问来路。接住它——或者被它照亮最后一程。」',
          en: '"Once the flame-lance is drawn, I ask no lineage. Catch it — or be lit on your last road."',
        },
      ),
      line(
        'yurian',
        'left',
        {
          zh: '「他是我当年亲手挑的守火人。他不会留手——因为他从没对自己留过手。」',
          en: '"I chose him myself as keeper of the flame. He will not hold back — he never held back from himself."',
        },
        'portrait_archlich',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「那就各凭本事。」',
          en: '"Then let our own skill decide."',
        },
      ),
    ],
  },

  bossOutro: {
    id: 'act18_boss_outro',
    act: 18,
    trigger: 'boss_outro',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '焰枪钉在石阶上，火把脱手滚落。焰冠骑士单膝跪地，焰纹重甲上的光一寸寸暗下去。',
          en: 'The flame-lance bites into the stone; the torch falls and rolls. The Flame-Crowned drops to one knee, the light on his armor fading inch by inch.',
        },
      },
      line(
        'crown',
        'center',
        {
          zh: '「……请火。你说了『请』字。……那这簇火，我交得放心了。」',
          en: '\"...You said \'ask\'. ...Then I give up this flame with an easy heart.\"',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '他伸出手，火把的余焰被他轻轻推进你掌心。金色的火苗在你手里跳了一下，认出了什么。',
          en: 'He reaches out and nudges the torch\'s last flame into your palm. The golden wisp leaps once in your hand, as if recognizing something.',
        },
        effect: 'flash',
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '金门轰然开启。寒潮顺着万级台阶一层层退下去，霜壁重新露出旧日的石纹。',
          en: 'The golden gate booms open. The cold tide retreats step by step down the hundred thousand stairs, and the old stone veins show again on the frost walls.',
        },
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球踩着暖起来的台阶，一路小跑进了金门，又回头朝你叫。）',
          en: '(Soot trots up the warming steps through the golden gate, then calls back to you.)',
        },
        'portrait_cat',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「黎明之火认了我这一下……可它还没真正认主。走，去初代陵寝。」',
          en: '"The Dawnfire has acknowledged me once... but not yet as master. Come, to the first tomb."',
        },
      ),
    ],
  },

  outro: {
    id: 'act18_outro',
    act: 18,
    trigger: 'act_outro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act18_open', holdMs: 2400, kenBurns: 'out', ambientFx: 'embers' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '金门内是一条很长的石廊。廊尽头，冰蓝色的光与金色的光在暗处对峙。',
          en: 'Within the golden gate runs a long stone hall. At its end, ice-blue light and golden light stand opposed in the dark.',
        },
      },
      line(
        'yurian',
        'left',
        {
          zh: '「他等得太久了。久到……把我也等成了执念。里面那个，才是你们要面对的我。」',
          en: '"He waited too long. So long that... he waited me into an obsession too. What lies within is the me you must face."',
        },
        'portrait_archlich',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '石廊深处的冰面缓缓抬起一角，像有什么东西在下面翻了个身。',
          en: 'Deep in the stone hall, the ice lifts a corner, as if something beneath has turned over in its sleep.',
        },
        effect: 'flash',
      },
      { kind: 'fade', to: 'black', ms: 500 },
    ],
    next: 'act19_intro',
  },
};
