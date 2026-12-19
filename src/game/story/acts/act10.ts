import type { LocalizedText } from '../types';
import type { ActBundle, CutsceneBeat } from './types';

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  lampwright: { zh: '寒潮执灯人', en: 'The Lampwright of Coldtide' },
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

export const ACT10: ActBundle = {
  act: 10,
  volume: 'catacombs',
  title: { zh: '霜下低语', en: 'Whispers Beneath Frost' },
  boss: { id: 'boss_act10_lampwright', name: N.lampwright, kind: 'mid' },

  intro: {
    id: 'act10_intro',
    act: 10,
    trigger: 'act_intro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act10_open', holdMs: 2800, kenBurns: 'in', ambientFx: 'snow' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '内殿的地缝里透出冰蓝色的光。霜沿着石阶往上爬，一寸一寸把达里安留下的甲血封进石纹。',
          en: 'Ice-blue light seeps from a crack in the inner floor. Frost climbs the steps inch by inch, sealing Darian\'s spilled blood into the stone.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '达里安最后说了一个名字：尤里安。初代锚定者。霜下面有人在等。',
          en: 'Darian\'s last word was a name: Yurian. The first Anchor. Someone waits beneath the frost.',
        },
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球的胡须结了一层白霜。它没有后退，只是死死盯着地缝深处。）',
          en: '(Frost rimes Soot\'s whiskers. The cat does not back away — it only stares down into the crack.)',
        },
        'portrait_cat',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '裂缝深处亮起一点摇晃的暖光。一盏破旧的提灯，从下面慢慢升上来。',
          en: 'Deep in the crack a wavering warm light kindles. An old, cracked lantern rises slowly from below.',
        },
        effect: 'flash',
      },
      line(
        'lampwright',
        'left',
        {
          zh: '「灯还亮着，说明下面还有活人。……别那样看我，这盏灯我提了不止三千年。」',
          en: '\"The lamp still burns, so there is still someone alive down there... Don\'t look at me like that. I have carried this lantern for more than three thousand years.\"',
        },
        'portrait_lampwright',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「尤里安就在下面？」',
          en: '"Yurian is down there?"',
        },
      ),
      line(
        'lampwright',
        'left',
        {
          zh: '「霜下不是坟墓，是长廊。三千年前，有三千个人是自己走进去的。你想下去，得先问我手里的灯答不答应。」',
          en: '\"Beneath the frost is no tomb — it is a corridor. Three thousand years ago, three thousand souls walked in of their own accord. If you would go down, first ask my lantern whether it agrees.\"',
        },
        'portrait_lampwright',
      ),
      { kind: 'fade', to: 'black', ms: 450 },
    ],
  },

  events: [
    {
      id: 'act10_ev01',
      act: 10,
      title: { zh: '霜纹与抉择', en: 'Frost Veins and a Choice' },
      lines: [
        {
          zh: '地缝边的石壁上结着一层薄冰，冰里封着半截断掉的箭杆，尾羽还是守墓骑士团的黑白色。',
          en: 'A thin sheet of ice seals the wall by the crack, and inside it lies half a snapped arrow, its fletching still Warden black-and-white.',
        },
        {
          zh: '箭头不是朝下的，是朝上的——有人从霜窟里往外射过箭。下面的人，曾经想出去。',
          en: 'The arrowhead points not down but up — someone shot from below the frost. Those beneath once tried to get out.',
        },
        {
          zh: '箭杆上缠着一条褪色布条，写着：「霜下有人。勿封门。」',
          en: 'A faded strip of cloth winds the shaft: "There are people below the frost. Do not seal the gate."',
        },
        {
          zh: '（煤球把爪子按在冰面上，然后回头看你——等你点头，它才肯用体温去焐那块冰。）',
          en: '(Soot sets a paw on the ice, then looks back at you — it waits for your nod before it will warm the ice with its body.)',
        },
        {
          zh: '冰下不是空的。有一小截手指，隔着冰朝你比了个手势——两根指头并拢，抵在唇上：别出声。',
          en: 'The ice is not empty. A finger behind it makes a sign — two fingers together, pressed to the lips: be quiet.',
        },
      ],
      choices: [
        {
          id: 'ice',
          text: { zh: '掰开薄冰取出箭杆', en: 'Break the ice and take the arrow' },
          outcome: {
            zh: '箭杆上缠着一条褪色的布条，写着：「霜下有人。勿封门。」你把它收进怀里，贴着那张画。',
            en: 'A faded strip of cloth winds the shaft: "There are people below the frost. Do not seal the gate." You keep it inside your coat, next to the drawing.',
          },
          effect: 'clue',
          set: { clue_act10_arrow: true },
        },
        {
          id: 'warm',
          text: { zh: '在灯旁暖一暖手', en: 'Warm your hands by the lantern' },
          outcome: {
            zh: '光不大，却把冻僵的指节一点点烘开。煤球把下巴搁在你手背上，也借了一点暖。',
            en: 'The light is small, yet it loosens your frozen knuckles bit by bit. Soot rests its chin on the back of your hand and borrows some of the warmth.',
          },
          effect: 'heal-small',
        },
        {
          id: 'search',
          text: { zh: '搜检裂缝边散落的旧行囊', en: 'Check the old packs strewn by the crack' },
          outcome: {
            zh: '干粮、几枚银币、一小瓶没冻住的油——提灯的人大概用得上。行囊底还有一本被冻硬的名册，编号停在四百九十九。',
            en: 'Rations, a few silvers, a vial of oil that never froze — the lamp-bearer could use it. At the bottom lies a frozen ledger, its numbering stopped at four hundred and ninety-nine.',
          },
          effect: 'energy-small',
        },
        {
          id: 'silence',
          text: { zh: '按它的手势，不出声', en: 'Obey the sign and stay silent' },
          requiresFlag: 'clue_chain_mercy_echo',
          outcome: {
            zh: '你屏住呼吸，煤球也安静下来。过了很久，冰层下面传来一下极轻的敲击——三长两短。守墓骑士的老节奏。霜下那群人，听见了你「没有说话」。',
            en: 'You hold your breath, and Soot goes quiet too. A long time later, a very light tapping comes from under the ice — three slow, two quick. The old Warden rhythm. The ones under the frost heard that you did not speak.',
          },
          effect: 'heal-small',
          set: { clue_chain_coldtide: true },
        },
      ],
    },
    {
      id: 'act10_ev02',
      act: 10,
      title: { zh: '破灯与旧名', en: 'The Cracked Lantern and an Old Name' },
      lines: [
        {
          zh: '执灯人靠着断裂的封印石柱歇脚，提灯的玻璃上布满裂纹，可火苗没有一丝晃动。',
          en: 'The Lampwright rests against a broken seal pillar. The lantern\'s glass is webbed with cracks, yet the flame does not waver.',
        },
        {
          zh: '灯座上刻着一个很小的「守」字，边缘被摩挲得发亮。',
          en: 'A tiny word is carved into the lantern\'s base — "Guard" — its edge worn bright by years of touching.',
        },
        {
          zh: '他抬起头看了你很久。「你身上有股味。」「什么味。」「点过引魂灯的人身上都有。」他往火盆里添了一勺油，火光把他的影子推得很远。',
          en: 'He looks up at you for a long while. "You carry a smell." "What smell." "Everyone who has lit a guiding lamp carries it." He adds a ladle of oil to the brazier, and the fire throws his shadow far.',
        },
        {
          zh: '（煤球闻到他袍角的味道，耳朵立了起来，喉咙里发出那种像在打招呼的咕噜。）',
          en: '(Soot catches the scent at the hem of his robe, pricks its ears, and makes that almost-greeting rumble in its throat.)',
        },
        {
          zh: '执灯人把灯往你这边推了推：「灯不能在我手里灭。也不能在你手里灭。」',
          en: 'The Lampwright pushes the lantern toward you. "The flame must not die in my hand. Nor in yours."',
        },
      ],
      choices: [
        {
          id: 'ask',
          text: { zh: '问他为什么守在这里', en: 'Ask why he keeps watch here' },
          outcome: {
            zh: '「我答应过一个人，灯不能在我手里灭。就这么简单。」他说完，又低头去拨灯芯。',
            en: '"I promised someone the flame would not die in my hand. As simple as that." He says it, then goes back to trimming the wick.',
          },
          effect: 'clue',
          set: { clue_act10_promise: true },
        },
        {
          id: 'oil',
          text: { zh: '把找到的灯油递给他', en: 'Offer him the oil you found' },
          outcome: {
            zh: '他看了你一会儿，接过去，添了半盏。火苗立刻稳了一圈，像终于睡够了。',
            en: 'He studies you a while, takes the vial, and fills the lamp halfway. The flame steadies at once, as if it had finally slept enough.',
          },
          effect: 'buff-shield',
        },
        {
          id: 'gold',
          text: { zh: '默默收好地上的银币', en: 'Quietly gather the scattered silver' },
          outcome: {
            zh: '金属冰凉，落在袋里响了一声。执灯人没回头，只是把灯往你那边又推近了一寸。',
            en: 'The metal is cold and clicks once in your pouch. The Lampwright does not look back — he only pushes the lantern an inch closer to you.',
          },
          effect: 'gold-small',
        },
        {
          id: 'lamp',
          text: { zh: '「你点过的灯，我都记得。」', en: '"I remember every lamp you have lit."' },
          requiresFlag: 'clue_chain_mercy_echo',
          outcome: {
            zh: '执灯人的手停在灯座上，很久没动。「……索恩也这么说。」他低声说，「他说，谁替我们点过灯，我们就替谁守着。」他把灯座上那个「守」字转过来给你看——背面还刻着另一个名字。',
            en: 'The Lampwright\'s hand stops on the lantern and stays there. "...Thorne said the same," he says at last. "He said whoever lights a lamp for us, we will keep watch for them." He turns the lamp base so the word "Guard" faces you — there is another name on the back.',
          },
          effect: 'energy-small',
          set: { clue_chain_lampwright: true },
        },
      ],
    },
  ],

  bossIntro: {
    id: 'act10_boss_intro',
    act: 10,
    trigger: 'boss_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act10_open', holdMs: 1600, kenBurns: 'in', ambientFx: 'snow' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '执灯人把灯举过头顶。暖光一颤，转成凛冽的冰蓝。',
          en: 'The Lampwright raises the lantern overhead. Its warm light shivers, and turns to piercing ice-blue.',
        },
        effect: 'flash',
      },
      line(
        'lampwright',
        'center',
        {
          zh: '「想下去，先证明你不是被霜引来的饵。灯只替活人照路——替死人，照的是坟。」',
          en: '\"To go down, prove you are no bait drawn here by the frost. The lantern lights the way for the living; for the dead it only lights a grave.\"',
        },
        'portrait_lampwright',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「三千年前你也是这么问他们的？」',
          en: '"Is this how you questioned them three thousand years ago?"',
        },
      ),
      line(
        'lampwright',
        'center',
        {
          zh: '「……不。那次，我没来得及问。所以这一次，我要问个够。」',
          en: '\"...No. That time, I never got to ask. So this time, I ask in full.\"',
        },
        'portrait_lampwright',
      ),
    ],
  },

  bossOutro: {
    id: 'act10_boss_outro',
    act: 10,
    trigger: 'boss_outro',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '提灯落在地上，滚了半圈，停在地缝边沿。火光暗下去，却没有灭。',
          en: 'The lantern drops, rolls half a turn, and stops at the edge of the crack. The flame dims, but does not go out.',
        },
      },
      line(
        'lampwright',
        'center',
        {
          zh: '「……往霜里走。孩子的哭声在下面……我听见很多年了。」',
          en: '\"...Walk into the frost. A child is crying down there... I have heard it for many years.\"',
        },
        'portrait_lampwright',
      ),
      line(
        'soot',
        'left',
        {
          zh: '（煤球凑近熄灭的灯，用鼻尖碰了碰灯座。）',
          en: '(Soot noses close to the dying lantern and touches its base.)',
        },
        'portrait_cat',
      ),
      {
        kind: 'cg',
        cg: 'cg_act10_close',
        holdMs: 2600,
        kenBurns: 'out',
        ambientFx: 'snow',
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '地缝在灯光里向两侧裂开。冰阶一路向下，没入蓝黑色的深处。',
          en: 'In the lantern\'s glow the crack widens to both sides. Steps of ice run down, vanishing into blue-black depth.',
        },
        effect: 'flash',
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '台阶的最上方，执灯人蜷着身子，像睡着了一样。',
          en: 'At the top of the steps the Lampwright lies curled, as if asleep.',
        },
      },
    ],
  },

  outro: {
    id: 'act10_outro',
    act: 10,
    trigger: 'act_outro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act10_close', holdMs: 2400, kenBurns: 'in', ambientFx: 'snow' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '霜窟入口开启。冷风从下面灌上来，带着铁锈、旧蜡和某种极轻的、像是有人在远处哭的声音。',
          en: 'The Frost Crypt opens. Cold air pours up from below, carrying rust, old wax, and something very faint that sounds like distant crying.',
        },
      },
      line(
        'ash',
        'right',
        {
          zh: '「孩子的哭声……三千年了，这霜下面到底埋了什么？」',
          en: '"A child\'s crying... Three thousand years. What on earth is buried beneath this frost?"',
        },
      ),
      line(
        'soot',
        'left',
        {
          zh: '（煤球站在第一级冰阶上，回头看你，尾巴在风里轻轻一摆。）',
          en: '(Soot stands on the first ice step, glances back at you, tail swaying lightly in the wind.)',
        },
        'portrait_cat',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '铁墓在上方合拢。石墓卷，到此为止。',
          en: 'The Iron Crypt closes above. Here ends the Catacombs.',
        },
        effect: 'flash',
      },
      { kind: 'fade', to: 'black', ms: 600 },
    ],
    next: 'act11_intro',
  },
};
