import type { LocalizedText } from '../types';
import type { ActBundle, CutsceneBeat } from './types';

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  ignis: { zh: '焚典大祭司·伊格尼斯', en: 'Pyre-Priest Ignis' },
  choir: { zh: '净袍诵经人', en: 'Purifier Chanter' },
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

export const ACT15: ActBundle = {
  act: 15,
  volume: 'frost',
  title: { zh: '信仰的裂口', en: 'Crack in the Faith' },
  boss: { id: 'boss_act15_ignis', name: N.ignis, kind: 'mid' },

  intro: {
    id: 'act15_intro',
    act: 15,
    trigger: 'act_intro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act15_open', holdMs: 2800, kenBurns: 'in', ambientFx: 'embers' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '道廷祷堂里烧着一座书山。火光是橘红的，映在穹顶的圣眼徽记上，像那只眼睛在往外渗血。',
          en: 'A hill of books burns in the Synod chapel. The orange light falls on the holy eye above the dome, as if the eye were bleeding.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '火堆旁立着一块铜版，上面刻着一张图表：一个圆环连着一座竖立的门，标题是《信标重铸》。',
          en: 'Beside the fire stands a copper plate engraved with a diagram — a ring joined to an upright gate — titled "Beacon Reforging".',
        },
      },
      line(
        'choir',
        'left',
        {
          zh: '「米兰达圣谕：信标是通往永恒的钥匙。凡不信者，其名不在册。」',
          en: '"Miranda\'s Gospel: the Beacon is the key to eternity. Whoever believes not, their name is not in the book."',
        },
        'portrait_npc_page',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「你们烧的每一本书，都在告诉别人你们怕什么。」',
          en: '"Every book you burn tells the world exactly what you fear."',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '火堆后面，一个戴着焦黑火冠的人影从书灰里直起身。他手里那本书，书页是黑的，边缘却还在发亮。',
          en: 'Behind the fire a figure crowned in charred fire rises from the ash. The book in his hands has black pages, yet its edges still glow.',
        },
        effect: 'flash',
      },
      line(
        'ignis',
        'center',
        {
          zh: '「你们把「重铸」念成「修复」，真是天大的误会。烧了这些谬论，剩下的就都对了。」',
          en: '"You misread \'reforging\' as \'repair\' — a grand misunderstanding. Burn these errors, and all that remains is right."',
        },
        'portrait_ignis',
      ),
      { kind: 'fade', to: 'black', ms: 450 },
    ],
  },

  events: [
    {
      id: 'act15_ev01',
      act: 15,
      title: { zh: '焚典', en: 'The Book Pyre' },
      lines: [
        {
          zh: '书堆最外层还没烧透的，是一卷《守墓骑士团志》。扉页上被人用朱笔批了两个字：「异端」。',
          en: 'On the outer edge of the pyre, not yet consumed, lies a volume of the Wardens\' Chronicles. On its title page, two words in crimson: "Heretic".',
        },
        {
          zh: '书堆底下压着一页残卷，火舌舔到「信标重铸计划 · 目的一」那一行，便再也舔不动了。',
          en: 'Beneath the heap lies one loose leaf. Flame licks at the line "Beacon Reforging Plan, Purpose I" — and cannot burn further.',
        },
      ],
      choices: [
        {
          id: 'pull',
          text: { zh: '把残卷从火里抽出来', en: 'Pull the loose leaf out of the fire' },
          outcome: {
            zh: '纸页边缘卷成金红色。那行字写着：「目的一：修复封印。目的二：改换门扉。」',
            en: 'The leaf\'s edge curls gold-red. It reads: "Purpose I: repair the seal. Purpose II: change the door."',
          },
          effect: 'clue',
          set: { clue_act15_two_purposes: true },
        },
        {
          id: 'stomp',
          text: { zh: '踩灭火堆，抢出剩下的书', en: 'Smother the pyre and rescue what books remain' },
          outcome: {
            zh: '火灭了。烟熏得你睁不开眼，可怀里那几卷书，还是热的。',
            en: 'The fire dies. Smoke stings your eyes, but the few volumes in your arms are still warm.',
          },
          effect: 'buff-shield',
        },
        {
          id: 'warm',
          text: { zh: '在火堆旁烤一烤冻僵的手', en: 'Warm your frozen hands at the fire' },
          outcome: {
            zh: '手上的霜化成一滴滴水，落进灰里。',
            en: 'Frost on your hands melts to drops that fall into the ash.',
          },
          effect: 'heal-small',
        },
      ],
    },
    {
      id: 'act15_ev02',
      act: 15,
      title: { zh: '圣意', en: 'The Gospel Recited' },
      lines: [
        {
          zh: '祷堂的祭台上摆着一盏长明灯，灯油是黑红色的。每滴一次，铜版上的图表就亮一下。',
          en: 'A sanctuary lamp stands on the altar, its oil dark red. With every drop, the diagram on the copper plate flickers bright.',
        },
        {
          zh: '诵经人的声音绕着穹顶打转：「信标不认血脉，不认善行。它只认足够多的名字。」',
          en: 'The chanter\'s voice circles the dome: "The Beacon knows no bloodline, no good deeds. It knows only enough names."',
        },
      ],
      choices: [
        {
          id: 'listen',
          text: { zh: '记住圣谕里被改过的字句', en: 'Catch the altered phrasing in the gospel' },
          outcome: {
            zh: '「足够多的名字」——你想起誓约石板上的五百个，和冰下的三千个。他们都在名单里。',
            en: '"Enough names" — you think of the five hundred on the oath-slab, and the three thousand under the ice. All on the list.',
          },
          effect: 'clue',
          set: { clue_act15_gospel: true },
        },
        {
          id: 'lamp',
          text: { zh: '伸手掐灭祭台上的长明灯', en: 'Snuff the sanctuary lamp on the altar' },
          outcome: {
            zh: '灯芯“嗤”地冒出一股黑烟。铜版暗了下去，你的指尖却烫得发麻。',
            en: 'The wick hisses a plume of black smoke. The plate goes dark, and your fingertips burn numb.',
          },
          effect: 'buff-damage',
        },
        {
          id: 'search',
          text: { zh: '搜检祭台下的奉献箱', en: 'Check the offering box beneath the altar' },
          outcome: {
            zh: '箱里没有钱，只有几枚刻着圣眼的银牌，和一小袋没动过的干粮。',
            en: 'No coins in the box — only a few silver tokens stamped with the eye, and a pouch of untouched rations.',
          },
          effect: 'gold-small',
        },
      ],
    },
    {
      id: 'act15_ev03',
      act: 15,
      title: { zh: '暗格卷宗（F5）', en: 'The Recess Dossier (F5)' },
      lines: [
        {
          zh: '铜版图表的底座有一道暗格，格口的封印有一道新撬的划痕。里面塞满了卷宗——枢密院的手抄本。',
          en: 'A hidden recess runs beneath the copper plate\'s base, its seal freshly scored with pry marks. Inside is packed with dossiers — Chancery transcripts.',
        },
        {
          zh: '最上面一卷的题签写着：《信标劫持计划》。副题是：「若封印必不可守，则将其据为己有。」',
          en: 'The top dossier is titled: "The Beacon Hijack Plan". Its subtitle: "If the seal cannot be defended, make it our own."',
        },
      ],
      choices: [
        {
          id: 'take',
          text: { zh: '抢救卷宗（F5）', en: 'Rescue the dossier (F5)' },
          outcome: {
            zh: '【F5 信标劫持计划 · 已取得】卷宗末页的署名被刮去了，只剩一个朱印：枢密院。',
            en: '[F5 Beacon Hijack Plan secured] The signature on the last page is scraped away, leaving only one crimson seal: the Chancery.',
          },
          effect: 'clue',
          set: { fragment_F5: true, clue_act15_hijack_plan: true },
        },
        {
          id: 'skim',
          text: { zh: '只翻到信标章节，其余放回原处', en: 'Read only the Beacon chapter and put the rest back' },
          outcome: {
            zh: '你读到一句：「信标认主，先到者先取」。把这句话记下，暗格重新合上。',
            en: 'You read one line: "The Beacon knows its master; first to reach it, first to take it." You remember it and close the recess.',
          },
          effect: 'clue',
          set: { fragment_F5: true, clue_act15_hijack_plan: true },
        },
        {
          id: 'leave',
          text: { zh: '不碰暗格，转身离开', en: 'Leave the recess untouched' },
          outcome: {
            zh: '暗格里的纸页轻轻响了一声，像有人在里面叹了口气。',
            en: 'The papers stir softly in the recess, like someone sighing inside.',
          },
          effect: 'none',
        },
      ],
    },
  ],

  bossIntro: {
    id: 'act15_boss_intro',
    act: 15,
    trigger: 'boss_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act15_open', holdMs: 1600, kenBurns: 'in', ambientFx: 'embers' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '伊格尼斯把黑页书合上。火焰从他焦黑的长袍下摆腾起，在祭台四周烧成一圈火墙。',
          en: 'Ignis closes the black-paged book. Fire leaps from his charred hem and rings the altar in a wall of flame.',
        },
        effect: 'shake',
      },
      line(
        'ignis',
        'center',
        {
          zh: '「你手里拿的是残卷。可你看见的，比残卷多。所以你必须留下。」',
          en: '"What you hold is a fragment. But you have seen more than a fragment. So you must stay."',
        },
        'portrait_ignis',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「信标可成门，亦可成神。你们选了哪个？」',
          en: '"The Beacon can be a gate, or a god. Which did you choose?"',
        },
      ),
      line(
        'ignis',
        'center',
        {
          zh: '「选了神。因为门，还得有人去守。神不用。」',
          en: '"We chose god. Because a gate still needs someone to guard it. A god does not."',
        },
        'portrait_ignis',
      ),
    ],
  },

  bossOutro: {
    id: 'act15_boss_outro',
    act: 15,
    trigger: 'boss_outro',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '火焰一圈圈塌下去。伊格尼斯跪在灰烬里，手里的黑页书被火从中间舔开，露出夹在里面的整张羊皮纸。',
          en: 'The flame walls collapse inward ring by ring. Ignis kneels in the ash, and fire splits his black book down the middle — baring a whole parchment folded inside.',
        },
      },
      line(
        'ignis',
        'center',
        {
          zh: '「……整页……伊莱的信……只在残页上……他们怕的是一张完整的图……」',
          en: '\"...The whole page... Ilai\'s letter... only fragments... what they feared was one complete map...\"',
        },
        'portrait_ignis',
      ),
      line(
        'soot',
        'left',
        {
          zh: '（煤球从灰里把那张羊皮纸拱到你脚边，鼻尖上沾了一点黑。）',
          en: '(Soot noses the parchment to your feet, a touch of soot on its nose.)',
        },
        'portrait_cat',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '羊皮纸展开，是一张完整的「信标重铸计划」——图中央的信标像一只睁开的眼睛，底部标着：「原型：王陵铸坊」。',
          en: 'Unfolded, it is the complete "Beacon Reforging Plan" — the Beacon at its center is like an open eye, labeled at the foot: "Prototype: the Royal Forge".',
        },
        effect: 'flash',
      },
      line(
        'ash',
        'right',
        {
          zh: '「信标重铸计划·整页，还有道廷祷文……可底下的落款，是枢密院。」',
          en: '"The whole Beacon Reforging Plan, and the Synod litanies... yet the signature at the foot is the Chancery."',
        },
      ),
      line(
        'ignis',
        'center',
        {
          zh: '「……往铸坊去。问问他们……当年到底想修什么。」',
          en: '\"...Go to the Forge. Ask them... what they truly meant to mend.\"',
        },
        'portrait_ignis',
      ),
    ],
  },

  outro: {
    id: 'act15_outro',
    act: 15,
    trigger: 'act_outro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act15_open', holdMs: 2400, kenBurns: 'out', ambientFx: 'embers' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '祷堂的火熄了。穹顶上的圣眼徽记被烟熏黑，像终于闭上了。',
          en: 'The chapel fires die. The eye above the dome is soot-blackened, as if it has finally closed.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '【Codex：道廷祷文 · 已收录；「信标重铸计划 · 整页」 · 已取得】',
          en: '[Codex: Synod Litanies added; "Beacon Reforging Plan — Complete" obtained]',
        },
        effect: 'flash',
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球朝着祷堂后门的阶梯叫了一声。阶梯往下，隐约透出一点很暖的炉火光。）',
          en: '(Soot calls toward the stair behind the chapel. The stair descends, and a warm forge-glow seeps up from below.)',
        },
        'portrait_cat',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '王陵铸坊就在下面。而尤里安的名字，还悬在祭魂阶梯的尽头。',
          en: 'The Royal Forge lies below. And the name of Yurian still hangs at the top of the Soul-Offering Steps.',
        },
      },
      { kind: 'fade', to: 'black', ms: 500 },
    ],
    next: 'act16_intro',
  },
};
