import type { LocalizedText } from '../types';
import type { ActBundle, CutsceneBeat } from './types';

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  thorne: { zh: '招降官·索恩', en: 'Herald Thorne' },
  rin: { zh: '净袍百夫长·凛', en: 'Warden-Captain Rin' },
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

export const ACT22: ActBundle = {
  act: 22,
  volume: 'citadel',
  title: { zh: '净化者的低语', en: 'Purifier Whispers' },
  boss: { id: 'boss_act22_thorne', name: N.thorne, kind: 'mid' },

  intro: {
    id: 'act22_intro',
    act: 22,
    trigger: 'act_intro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act22_open', holdMs: 2800, kenBurns: 'in', ambientFx: 'embers' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '净化者营地扎在一座旧神殿的废墟上。火盆一路排到高台脚下，悬旗上绣着圣眼，旗角却都朝同一个方向低垂，像在等谁来把它们揭开。',
          en: 'The Purifier camp is pitched on the ruins of an old temple. Braziers run in ranks to the high dais; the banners bear the holy eye, their corners all drooping one way, as if waiting for someone to lift them.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '高台上，招降官·索恩端坐在椅中，礼袍上的金链在火光里轻轻作响。他看着你走近，像主人看着赴约的客人。',
          en: 'On the dais Herald Thorne sits at ease, gold chains on his ceremonial robe chiming softly in the firelight. He watches you approach as a host watches a guest arrive.',
        },
      },
      line(
        'thorne',
        'center',
        {
          zh: '「不必拔枪。今天摆的是椅子，不是刀。请坐。」',
          en: '\"No need to draw. Today I set out a chair, not a blade. Sit, please.\"',
        },
        'portrait_thorne',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「我站着听。你们的人刚在外环挡过我。」',
          en: '\"I will hear it standing. Your people just blocked me in the outer ring.\"',
        },
      ),
      line(
        'thorne',
        'center',
        {
          zh: '「奥瑞恩是奥瑞恩，我是我。我来，是替圣座传一句话——一句对你我都体面的实话。」',
          en: '\"Orrin is Orrin; I am myself. I came to carry one message from the Holy Seat — a plain truth, respectable for both of us.\"',
        },
        'portrait_thorne',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '索恩抬了抬手。高台两侧的悬旗无风自动，火盆里的火苗齐齐朝你这边倒了一下。',
          en: 'Thorne raises a hand. The banners on both sides stir without wind, and every brazier flame leans once toward you.',
        },
        effect: 'flash',
      },
      line(
        'thorne',
        'center',
        {
          zh: '「信标能让米兰达成神，也能让你。她愿意分你一半圣座——这不是招安，这是共治。」',
          en: '\"The Beacon can make Miranda a god — and you as well. She is willing to share half the Holy Seat with you. This is no surrender; it is co-rule.\"',
        },
        'portrait_thorne',
      ),
      line(
        'soot',
        'left',
        {
          zh: '（煤球先你一步作出了回答：它弓起背，朝高台“哈”了一声。）',
          en: '(Soot answers a step ahead of you: it arches its back and hisses at the dais.)',
        },
        'portrait_cat',
      ),
      { kind: 'fade', to: 'black', ms: 450 },
    ],
  },

  events: [
    {
      id: 'act22_ev01',
      act: 22,
      title: { zh: '火盆与悬旗', en: 'Braziers and Banners' },
      lines: [
        {
          zh: '营地外围的一排火盆烧得比别处更旺。凑近了才看见，盆底垫着烧到一半的羊皮，残余的页边还留着骑士团的剑徽水印。',
          en: 'One row of braziers burns hotter than the rest. Up close, half-burnt parchment lines their beds, the sword-wolf watermark of the Knights still on the surviving edges.',
        },
        {
          zh: '一面悬旗被风掀开背面，那里绣着两行小字：「信标无主，唯强者承之。圣座许诺，共分其名。」',
          en: 'The wind lifts a banner\'s back, embroidered there in two small lines: \"The Beacon has no master but the strong. The Holy Seat promises: share its name.\"',
        },
      ],
      choices: [
        {
          id: 'save',
          text: { zh: '把盆底没烧完的羊皮抽出来', en: 'Pull the unburnt parchment from the brazier' },
          outcome: {
            zh: '页上是半份骑士团名册，名字被火舌舔去一半，剩下的一半还认得出来。',
            en: 'The page is half a knight-roster, half licked away by flame, the rest still legible.',
          },
          effect: 'clue',
          set: { clue_act22_roster_ash: true },
        },
        {
          id: 'cut',
          text: { zh: '割断悬旗的绳索，让旗落在泥里', en: 'Cut the banner\'s rope and let it fall in the mud' },
          outcome: {
            zh: '旗子落下来时，金线绣的圣眼正好埋进车辙。营地里有人低低骂了一声，没人敢上来。',
            en: 'As the banner falls, the gold-stitched eye buries itself in the wheel rut. Someone in camp mutters an oath, but no one dares come forward.',
          },
          effect: 'buff-shield',
        },
        {
          id: 'warm',
          text: { zh: '在火盆边暖一暖手，顺便喘口气', en: 'Warm your hands at the brazier and catch your breath' },
          outcome: {
            zh: '火光把你的影子拉得很长。远处高台上的金链声停了一拍。',
            en: 'The fire stretches your shadow long. On the far dais, the chiming of gold chains pauses a beat.',
          },
          effect: 'heal-small',
        },
      ],
    },
    {
      id: 'act22_ev02',
      act: 22,
      title: { zh: '灰隼的密信', en: 'The Grey Falcon\'s Note' },
      lines: [
        {
          zh: '营地后方的辎重车下面，塞着一只被割开的箭囊。囊底藏着一张折成细条的纸，落款画着一只灰色的隼。',
          en: 'Under a supply cart at the camp\'s back lies a slit quiver. Tucked in its base is a paper folded thin, signed with a grey falcon.',
        },
        {
          zh: '「道廷在营地底下埋了火油。明日点旗时，若高台有变，火油会先烧起来。——凯伦」',
          en: '\"The Synod has buried fire-oil under this camp. When the banners are raised tomorrow, if anything changes on the dais, the oil burns first. —Kaelen\"',
        },
      ],
      choices: [
        {
          id: 'map',
          text: { zh: '照着密信，把火油的埋线位置记下来', en: 'Note the fire-oil lines from the letter' },
          outcome: {
            zh: '你顺着纸背面的草图找去，果然在帐篷桩下闻到一股刺鼻的油味。这片营地，连它自己人都是引信。',
            en: 'Following the sketch on the back, you catch a sharp reek of oil beneath the tent pegs. This camp — even its own people are fuses.',
          },
          effect: 'clue',
          set: { clue_act22_fire_oil: true },
        },
        {
          id: 'warn',
          text: { zh: '把密信传给辎重队外的哨兵看', en: 'Show the note to a sentry by the supply carts' },
          outcome: {
            zh: '哨兵看了两眼，脸白了，抱着枪往营外挪了几步——至少今夜多一个活人。',
            en: 'The sentry reads two lines, pales, and edges a few paces out of camp with his rifle — at least one more living soul tonight.',
          },
          effect: 'buff-shield',
        },
        {
          id: 'keep',
          text: { zh: '把密信收进怀里，留作凭证', en: 'Keep the letter as evidence' },
          outcome: {
            zh: '灰隼的笔迹很稳。一个叛逃者，还在替这道防线数着日子。',
            en: 'The falcon\'s hand is steady. A deserter still counts the days for this line of defense.',
          },
          effect: 'buff-damage',
        },
      ],
    },
    {
      id: 'act22_ev03',
      act: 22,
      title: { zh: '高台之约', en: 'The Offer on the Dais' },
      lines: [
        {
          zh: '索恩把一枚金链拖到桌面上，链坠是一把打开的小钥匙。「共治的诚意。你的顾虑，我替圣座一并答了。」',
          en: 'Thorne drags a gold chain across the table; its pendant is a small key. \"Good faith for co-rule. I will answer your doubts for the Holy Seat, all at once.\"',
        },
        {
          zh: '「信标能让米兰达成神，也能让你。」他把另一只手摊开，掌心朝上，「只要你点一下头。」',
          en: '\"The Beacon can make Miranda a god — and you as well.\" He spreads his other hand, palm up. \"You need only nod.\"',
        },
      ],
      choices: [
        {
          id: 'accept',
          text: { zh: '点头——接受共治', en: 'Nod — accept co-rule' },
          outcome: {
            zh: '索恩笑了，金链轻轻一响。你听见自己说了一声「好」，声音却不太像自己的。',
            en: 'Thorne smiles; the gold chain chimes. You hear yourself say \"yes\", in a voice not quite your own.',
          },
          effect: 'none',
          set: { throneOffer: 'accepted', clue_act22_throne_accepted: true },
        },
        {
          id: 'refuse',
          text: { zh: '把金链推回去——「分我一半，你们剩下的那一半也不要了？」', en: 'Push the chain back — \"Share half with me, and the other half is already given up?\"' },
          outcome: {
            zh: '金链落在桌上。索恩的笑容收了起来，高台两侧的屏障随之亮起。',
            en: 'The chain clatters on the table. Thorne\'s smile vanishes, and barriers flare on both sides of the dais.',
          },
          effect: 'ambush',
          set: { throneOffer: 'refused', clue_act22_throne_refused: true },
        },
        {
          id: 'stall',
          text: { zh: '不答应也不拒绝——「这枚钥匙，我先替你保管。」', en: 'Neither yes nor no — \"Let me keep this key for you meanwhile.\"' },
          outcome: {
            zh: '你指尖夹住那枚钥匙，收进袖里。索恩眯起眼，随即又笑了：「聪明。」',
            en: 'You pinch the key and tuck it into your sleeve. Thorne narrows his eyes, then smiles again: \"Clever.\"',
          },
          effect: 'clue',
          set: { throneOffer: 'stalled', clue_act22_camp_key: true },
        },
      ],
    },
  ],

  bossIntro: {
    id: 'act22_boss_intro',
    act: 22,
    trigger: 'boss_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act22_open', holdMs: 1600, kenBurns: 'in', ambientFx: 'embers' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '索恩从椅上起身，声音忽然不再是一个人的声音——四面的火盆同时嗡鸣起来，空气里浮出一层看不见的屏障。',
          en: 'Thorne rises from the chair, and his voice is no longer one voice — the braziers hum all around, and an unseen barrier rises in the air.',
        },
        effect: 'shake',
      },
      line(
        'thorne',
        'center',
        {
          zh: '「敬酒不吃。那就让圣座听一听，你是怎么唱反调的。」',
          en: '\"You spurn the toast. Then let the Holy Seat hear just how you sing out of tune.\"',
        },
        'portrait_thorne',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「唱反调的不是我，是你们一路撒下的谎。」',
          en: '\"I am not the one out of tune. It is the lies you have strewn the whole way.\"',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '索恩的礼袍翻开，幻音像水纹一样一圈圈荡开。屏障后的他举起手，朝你轻轻一按。',
          en: 'Thorne\'s robe parts and illusion-tones ripple outward like water. Behind the barrier he lifts a hand and presses it gently toward you.',
        },
        effect: 'flash',
      },
    ],
  },

  bossOutro: {
    id: 'act22_boss_outro',
    act: 22,
    trigger: 'boss_outro',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '幻音的屏障碎成满天细响。索恩跪坐在高台上，金链断了一地，脸上的面具裂开一道缝。',
          en: 'The illusion barrier shatters into a sky of tiny sounds. Thorne sinks to his knees on the dais, gold chains broken around him, his mask split by a crack.',
        },
      },
      line(
        'thorne',
        'center',
        {
          zh: '「……没用的。拒绝的人，圣座早就替他在营里备好了灰。……你听，火油已经在响了吧？」',
          en: '\"...It is no use. For those who refuse, the Holy Seat has already readied their ash in this camp... Listen, the fire-oil is already moving.\"',
        },
        'portrait_thorne',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '营地深处传来一声闷响。火光里，净袍百夫长·凛带着一队亲卫冲上高台，却被从四周合拢的净袍拦在当中——道廷要拿她给这一夜的献祭收尾。',
          en: 'A muffled blast rolls from deep in the camp. In the firelight Warden-Captain Rin and her guard storm the dais, only to be closed in by white robes from every side — the Synod means to end the night\'s offering with her.',
        },
      },
      line(
        'rin',
        'center',
        {
          zh: '「我为道廷打了十年仗——你们竟拿我当油引子！灰烬，若你还听得见——记住，从这儿往上，每一级台阶都是拿投降换来的！」',
          en: '\"I fought ten years for the Synod — and you would use me as kindling! Ash, if you can still hear me — remember, from here upward every step was bought with surrender!\"',
        },
        'portrait_rin',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '火光吞没了高台的一角。凛的身影在烟里直直站着，直到最后一刻也没有跪下。',
          en: 'Flame swallows a corner of the dais. Rin\'s figure stands straight in the smoke to the last, without once kneeling.',
        },
        effect: 'flash',
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球窜下高台，回头冲你急促地叫了一声，催你离开这片要塌的火。）',
          en: '(Soot bolts down the dais and calls back to you urgently, hurrying you out of the collapsing fire.)',
        },
        'portrait_cat',
      ),
    ],
  },

  outro: {
    id: 'act22_outro',
    act: 22,
    trigger: 'act_outro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act22_open', holdMs: 2400, kenBurns: 'out', ambientFx: 'embers' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '你冲出火场，身后的营地像一盏被谁掐灭的灯。索恩的那句话还在耳边打转：信标能让人成神——也能让你。',
          en: 'You break clear of the fire; behind you the camp gutters out like a lamp pinched shut. Thorne\'s words still circle in your ear: the Beacon can make a god — and you as well.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '【Act 23 深渊的价码 · 入口已开启】',
          en: '[Act 23 The Abyss\'s Price — entry opened]',
        },
        effect: 'flash',
      },
      line(
        'ash',
        'right',
        {
          zh: '「共治，献祭，成神……他们嘴里每一个词，背后都有一具没埋的尸。」',
          en: '\"Co-rule, sacrifice, godhood... behind every word they speak lies an unburied body.\"',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '营地向内的一条岔道通向地下。岔道口钉着一枚绯红的记号，像是有人用血画的一只眼睛。',
          en: 'A side path from the camp leads underground. At its mouth is nailed a crimson mark, like an eye painted in blood.',
        },
        effect: 'fade',
      },
      { kind: 'fade', to: 'black', ms: 500 },
    ],
    next: 'act23_intro',
  },
};
