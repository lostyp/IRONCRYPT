import type { LocalizedText } from '../types';
import type { ActBundle, CutsceneBeat } from './types';

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  wraith: { zh: '铁面守望者', en: 'Iron-Visage Warden' },
  darian: { zh: '达里安（残响）', en: 'Darian (echo)' },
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

export const ACT08: ActBundle = {
  act: 8,
  volume: 'catacombs',
  title: { zh: '被侵蚀的守望者', en: 'The Corrupted Warden' },
  boss: { id: 'boss_act08_ironvisage', name: N.wraith, kind: 'mid' },

  intro: {
    id: 'act08_intro',
    act: 8,
    trigger: 'act_intro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act08_open', holdMs: 2800, kenBurns: 'in', ambientFx: 'ash' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '封印外殿的门敞着一半。达里安就站在门里，巨盾横在身前，像一堵不肯倒的墙。',
          en: 'The outer seal chamber stands half open. Darian is there, tower shield braced before him like a wall that refuses to fall.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '他的半边身躯覆满暗纹，纹路一直爬到颈侧，随呼吸一明一暗。',
          en: 'Dark veins crawl over half his body, up to the side of his neck, pulsing faintly with each breath.',
        },
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球的毛全竖起来，却没有叫——它认出了他。）',
          en: '(Soot\'s fur stands on end, yet the cat does not hiss — it knows him.)',
        },
        'portrait_cat',
      ),
      line(
        'darian',
        'left',
        {
          zh: '「……退后。门里的东西……在借我的眼睛看。」',
          en: '"...Stay back. What is behind the gate... is looking through my eyes."',
        },
        'portrait_darian',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「达里安！我是灰烬，收到你的求援信号来的！」',
          en: '"Darian! I\'m Ash. I came because of your call for aid!"',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '他抬起头。左眼里还有一点灰狼的清明，右眼却只剩下一片翻涌的暗。',
          en: 'He looks up. One eye still holds the Grey Wolf\'s clarity; the other is a churning dark.',
        },
        effect: 'flash',
      },
      line(
        'darian',
        'left',
        {
          zh: '「……信号？我三年前就发过。没有人来。现在——连我自己也进不去了。」',
          en: '"...A signal? I sent one three years ago. No one came. Now — even I cannot get back in."',
        },
        'portrait_darian',
      ),
      { kind: 'fade', to: 'black', ms: 450 },
    ],
  },

  events: [
    {
      id: 'act08_ev01',
      act: 8,
      title: { zh: '门前的巨盾', en: 'The Shield Before the Gate' },
      lines: [
        {
          zh: '门边靠着达里安换下的旧盾，盾面上密密麻麻刻满了划痕，每一道都朝着门的方向。',
          en: 'Against the wall leans Darian\'s old shield, its face crowded with scratches, every one turned toward the gate.',
        },
        {
          zh: '盾柄缠着一条褪色的红布，布里裹着一张折得很小的字条：「艾莉娅，等我。」',
          en: 'A faded red cloth wraps the grip; inside is a tiny folded note: "Aria, wait for me."',
        },
        {
          zh: '那些划痕不是乱砍的——每一道都一样长，落在同一个位置，像有人每天来，在这块铁上刻下一天。',
          en: 'The scratches are not random: each is the same length, in the same place — as if someone came every day and carved one day into the iron.',
        },
        {
          zh: '（煤球把鼻子埋进红布里闻了闻，然后整只猫僵住了：布上有别人的味道，活的。）',
          en: '(Soot buries its nose in the red cloth, then goes rigid: there is a living scent on the cloth.)',
        },
        {
          zh: '你数了数划痕。三百六十二道。达里安在这扇门前，守了三百六十二天。',
          en: 'You count the scratches. Three hundred and sixty-two. Darian held this door for three hundred and sixty-two days.',
        },
      ],
      choices: [
        {
          id: 'keep',
          text: { zh: '把字条收进贴身的口袋', en: 'Tuck the note into your inner pocket' },
          outcome: {
            zh: '纸很薄，却比整面巨盾还沉。上面那五个字，字迹越写越小——最后一笔几乎划破了纸。',
            en: 'The paper is thin, yet heavier than the whole shield. The five words grow smaller as they go; the last stroke almost breaks the paper.',
          },
          effect: 'clue',
          set: { clue_act08_aria_note: true },
        },
        {
          id: 'brace',
          text: { zh: '把旧盾重新立到门边', en: 'Set the old shield upright by the gate' },
          outcome: {
            zh: '盾面发出沉闷的一声，像是有人应了一声「在」。那声「在」比刚才多了一点重量。',
            en: 'The shield gives a dull sound, as if someone answered, "Here." The "here" carries a little more weight than before.',
          },
          effect: 'buff-shield',
          set: { clue_chain_mercy_echo: true },
        },
        {
          id: 'rest',
          text: { zh: '在盾后坐下来喘口气', en: 'Sit behind the shield and catch your breath' },
          outcome: {
            zh: '铁腥味里，你听见自己的心跳慢慢稳下来。盾后有一小块地方，是被一个人的背磨亮的。',
            en: 'Amid the smell of iron, your heartbeat slowly steadies. Behind the shield, a patch of stone has been polished by one man\'s back.',
          },
          effect: 'heal-small',
        },
        {
          id: 'tally',
          text: { zh: '让煤球把盾底的旧账册叼出来', en: 'Let Soot drag the old tally-book out from under the shield' },
          requiresFlag: 'clue_chain_soot_bond',
          outcome: {
            zh: '账册里夹着一枚军需官的铜牌，和一份手写的封门令副本——签名那一栏，写的是同一个名字：副团长·军需官。守门的人，和下令封门的人，是同一个人。',
            en: 'Inside the tally-book lies a quartermaster\'s brass tag and a copy of the sealing order — and the signature reads the same name in both: Vice-Captain, Quartermaster. The man who kept the roster also sealed the gate.',
          },
          effect: 'clue',
          set: { clue_chain_quartermaster_seal: true },
        },
      ],
    },
    {
      id: 'act08_ev02',
      act: 8,
      title: { zh: '被侵蚀的甲片', en: 'The Corrupted Plates' },
      lines: [
        {
          zh: '地上散落着几片从达里安身上崩落的甲片，边缘已经长出一层黑亮的纹路。',
          en: 'Several armor plates have fallen from Darian, their edges already growing a glossy black pattern.',
        },
        {
          zh: '你用剑尖挑开一片，纹路立刻缩回甲片背面，像有东西怕光。',
          en: 'You pry one up with your blade; the pattern recoils to the plate\'s underside, as if afraid of light.',
        },
        {
          zh: '（煤球凑近那片甲片，没有炸毛，反而退了两步，把尾巴夹了起来——它不怕鬼，它怕「还在长」的东西。）',
          en: '(Soot edges toward the plate and does not bristle; it backs away twice instead, tail tucked. It fears no ghost — only the things still growing.)',
        },
        {
          zh: '甲片内侧有一行刻字，不是达里安的笔迹：「第五百次呼吸之后，封印开始吃人。」',
          en: 'Inside the plate, a line cut in a hand that is not Darian\'s: "After the five hundredth breath, the seal began to feed."',
        },
        {
          zh: '你想起碑林里那五百块被凿平的墓碑。有人不是在杀人，是在给封印喂食——一次喂五百个。',
          en: 'You think of the five hundred planed stones. Someone was not killing men — they were feeding the seal. Five hundred at a time.',
        },
      ],
      choices: [
        {
          id: 'study',
          text: { zh: '记下纹路的走向', en: 'Note the direction of the veins' },
          outcome: {
            zh: '纹路全都朝着同一个方向——封印之间。它们在往信标里长。达里安不是在守门，他是在拿身体堵住一条管子。',
            en: 'Every vein points the same way — toward the Seal Chamber. They are growing into the Beacon. Darian was not guarding a door; he was plugging a pipe with his body.',
          },
          effect: 'clue',
          set: { clue_act08_beacon_veins: true },
        },
        {
          id: 'crush',
          text: { zh: '把甲片碾碎，别让它再长', en: 'Crush the plates before they spread' },
          outcome: {
            zh: '黑纹在靴底下碎成细粉，你的呼吸重了一点，心却定了。煤球跟着踩了两下，像在帮忙。',
            en: 'The black veins crumble under your boot. Your breath deepens, and your heart steadies. Soot paws twice at the dust, helping.',
          },
          effect: 'buff-damage',
        },
        {
          id: 'burn',
          text: { zh: '用火把烧掉甲片', en: 'Burn the plates with a torch' },
          outcome: {
            zh: '火舌舔过甲面，纹路扭动着化成一股带甜味的黑烟。灰烬落地时排成了一条直线。',
            en: 'Flame licks the metal; the veins writhe into a sweet-smelling black smoke. Where the ash falls, it lies in a straight line.',
          },
          effect: 'energy-small',
        },
      ],
    },
  ],

  bossIntro: {
    id: 'act08_boss_intro',
    act: 8,
    trigger: 'boss_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act08_open', holdMs: 1600, kenBurns: 'in', ambientFx: 'ash' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '达里安脸上的清明终于熄灭。暗纹凝成一副铁面，覆住他的半张脸。',
          en: 'The clarity in Darian\'s face goes out at last. The dark veins harden into an iron visage over half his face.',
        },
        effect: 'shake',
      },
      line(
        'wraith',
        'center',
        {
          zh: '「门枢……已闭。守墓者……不得入内。」',
          en: '"The gate is shut. Wardens... may not enter."',
        },
        'portrait_darian',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「达里安，让开！你女儿还在黑曜堡等你！」',
          en: '"Darian, stand aside! Your daughter is still waiting in the Obsidian Citadel!"',
        },
      ),
      line(
        'wraith',
        'center',
        {
          zh: '「……女儿……这个词……被门里的东西吃掉了。」',
          en: '"...Daughter... that word... was eaten by what lies behind the gate."',
        },
        'portrait_darian',
      ),
    ],
  },

  bossOutro: {
    id: 'act08_boss_outro',
    act: 8,
    trigger: 'boss_outro',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '铁面裂开，碎成一片片暗色的铁屑。达里安单膝跪地，胸口剧烈起伏。',
          en: 'The iron visage splits into dark flakes. Darian drops to one knee, chest heaving.',
        },
      },
      line(
        'darian',
        'left',
        {
          zh: '「……灰烬。门后……还站着一个我。铁面只是它借走的影子。」',
          en: '"...Ash. Behind the gate... another me still stands. The visage was only the shadow it borrowed."',
        },
        'portrait_darian',
      ),
      line(
        'soot',
        'left',
        {
          zh: '（煤球凑近达里安的手背，轻轻蹭了一下。）',
          en: '(Soot presses gently against the back of Darian\'s hand.)',
        },
        'portrait_cat',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「那真正的你，就在门后。我去把他带回来。」',
          en: '"Then the real you is behind that gate. I\'ll bring him back."',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '封印外殿的内门缓缓开启，一股更深的暗从门缝里涌出来。',
          en: 'The inner door of the outer seal chamber opens slowly, a deeper dark pouring through the seam.',
        },
      },
    ],
  },

  outro: {
    id: 'act08_outro',
    act: 8,
    trigger: 'act_outro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act08_open', holdMs: 2400, kenBurns: 'out', ambientFx: 'ash' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '内殿深处，一具披着守墓骑士重甲的庞大身影背对着门，肩甲上刻着「灰狼」。',
          en: 'Deep in the inner chamber, a huge figure in Warden heavy armor stands with its back to the door. On its pauldron: "Grey Wolf".',
        },
      },
      line(
        'darian',
        'left',
        {
          zh: '「……那是我。被门里的东西穿在身上，穿了三年。」',
          en: '"...That is me. What lives behind the gate has worn me for three years."',
        },
        'portrait_darian',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '巨影慢慢转过身。面甲下没有脸，只有两点烧红的暗光。',
          en: 'The huge shadow turns. Beneath the visor there is no face — only two embers of red dark.',
        },
        effect: 'flash',
      },
      { kind: 'fade', to: 'black', ms: 500 },
    ],
    next: 'act09_intro',
  },
};
