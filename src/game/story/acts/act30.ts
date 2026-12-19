import type { LocalizedText } from '../types';
import type { ActBundle, CutsceneBeat } from './types';

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  aria: { zh: '艾莉娅', en: 'Aria' },
  keeper: { zh: '圣所亡魂', en: 'Sanctuary Wraith' },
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

export const ACT30: ActBundle = {
  act: 30,
  volume: 'citadel',
  title: { zh: '铁墓的新晨', en: 'A New Dawn' },
  // No act boss: the "Final Trial" is the Boss Rush entrance opened in the 3 tiers.

  intro: {
    id: 'act30_intro',
    act: 30,
    trigger: 'act_intro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act30_open', holdMs: 3000, kenBurns: 'in', ambientFx: 'embers' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '铁墓的夜，第一次亮到了尽头。晨光从崩开的穹顶落下来，把圣所的旧柱一根根照出影子。',
          en: 'For the first time, the crypt\'s night brightens to its end. Dawn falls through the broken dome and casts the shadow of pillar after pillar in the Sanctuary.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '【尾声：视结局不同——重建骑士团（英雄）/ 流亡北境（悲剧）/ 无字之碑（救赎）/ 两界新主宰（深渊）】',
          en: '[Epilogue, by ending: the Knights rebuilt (hero) / exile in the north (tragic) / the nameless stele (redemption) / new master of two worlds (abyss)]',
        },
        effect: 'flash',
      },
      line(
        'aria',
        'left',
        {
          zh: '（艾莉娅站在圣所门口，怀里抱着那两枚并在一起的徽记。「天亮了。」她说，声音很轻，却传得很远。）',
          en: '(Aria stands in the Sanctuary doorway, the two joined sigils in her arms. \"Morning,\" she says, softly, yet her voice carries far.)',
        },
        'portrait_aria',
      ),
      line(
        'soot',
        'left',
        {
          zh: '（煤球从铁砧上跳下来，一路跑到门口，回头催你：「喵。」）',
          en: '(Soot leaps down from the Anvil, trots to the door, and looks back to hurry you along: \"Meow.\")',
        },
        'portrait_cat',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '该出门走一走了。在一切重新开始之前，去和铁墓里的每一个人道个别。',
          en: 'Time to step outside. Before everything begins anew, go and say goodbye to everyone in the crypt.',
        },
      },
      { kind: 'fade', to: 'black', ms: 450 },
    ],
  },

  events: [
    {
      id: 'act30_ev01',
      act: 30,
      title: { zh: '铁墓的早晨', en: 'Morning in the Crypt' },
      lines: [
        {
          zh: '铁墓的甬道不再阴冷。晨光沿着石阶一级级铺下去，每经过一座旧灯台，灯芯就自己亮起一小簇暖焰。',
          en: 'The crypt\'s corridors are cold no longer. Morning rolls down the steps and, at each old lamp-stand it passes, a small warm flame kindles on its own.',
        },
        {
          zh: '甬道尽头，第一层墓室的石门半开着。门后传来铁锤敲击的声音，不紧不慢——有人在修东西。',
          en: 'At the corridor\'s end the first burial chamber\'s stone door stands half open. From within comes the unhurried tap of a hammer — someone is mending something.',
        },
      ],
      choices: [
        {
          id: 'knock',
          text: { zh: '敲一敲那扇半开的石门', en: 'Knock on the half-open stone door' },
          outcome: {
            zh: '锤声停了。里面有人隔着门说：「门没锁。新晨了，进来坐。」',
            en: 'The hammering stops. From within someone says through the door: \"It is not locked. It is a new dawn — come in and sit.\"',
          },
          effect: 'heal-small',
          set: { clue_act30_knock: true },
        },
        {
          id: 'walk',
          text: { zh: '沿着晨光继续往上走，看完每一层', en: 'Keep climbing along the dawn-light, through every floor' },
          outcome: {
            zh: '你走了很久。每一层都有新亮起来的灯，像是整座铁墓都在并肩醒来。',
            en: 'You walk a long way. Every floor has newly lit lamps, as if the whole crypt were waking shoulder to shoulder.',
          },
          effect: 'buff-shield',
        },
        {
          id: 'keep-stone',
          text: { zh: '拾一块带霜的旧石，收进怀里', en: 'Pick up one old frost-touched stone and pocket it' },
          outcome: {
            zh: '石头在掌心很快暖了。你把它和一路带下来的那些东西放在一起。',
            en: 'The stone warms quickly in your palm. You set it among all you have carried down the road.',
          },
          effect: 'gold-small',
        },
      ],
    },
    {
      id: 'act30_ev02',
      act: 30,
      title: { zh: '向所有人告别', en: 'Farewell to All' },
      lines: [
        {
          zh: '你从最底层一路走回圣所，见到了每一张脸：守夜人的灯、铸坊的余温、五百个空位上新刻的名字、还有在门口等你的艾莉娅和煤球。',
          en: 'From the lowest floor you climb back to the Sanctuary, seeing every face: the Vigil\'s lamp, the Forge\'s lingering warmth, the newly cut names on five hundred empty seats, and Aria and Soot waiting at the door.',
        },
        {
          zh: '圣所的旧铁砧上，放着一卷新起的羊皮纸，标题只有两个字：《此后》。',
          en: 'On the Sanctuary\'s Anvil lies a newly begun parchment, its title only two words: \"Hereafter\".',
        },
      ],
      choices: [
        {
          id: 'farewell',
          text: { zh: '在《此后》的第一页写下：铁墓的新晨', en: 'Write on the first page of Hereafter: a new dawn for the crypt' },
          outcome: {
            zh: '墨迹落下，晨光正好移到页面上。身后，所有人都在。',
            en: 'Ink touches paper as dawn reaches the page. Behind you, everyone is there.',
          },
          effect: 'buff-damage',
          set: { clue_act30_hereafter: true },
        },
        {
          id: 'trial',
          text: { zh: '走向圣所外的试炼场——终章试炼（Boss Rush 3 档入口）', en: 'Walk to the trial ground outside — Final Trial (Boss Rush tiers 1–3)' },
          outcome: {
            zh: '试炼场的石门认出了你。门后三重回声依次亮起，等着重温那三场硬仗。',
            en: 'The trial ground\'s stone gate knows you. Beyond it, three echoes light in turn, waiting to relive three hard fights.',
          },
          effect: 'buff-shield',
          set: { clue_act30_bossrush_open: true },
        },
        {
          id: 'sit',
          text: { zh: '在圣所门口坐一会儿，看太阳升起来', en: 'Sit in the Sanctuary doorway and watch the sun rise' },
          outcome: {
            zh: '煤球跳上你的膝头，艾莉娅靠着门框，谁也没有说话。太阳就这样，一点一点地升起来。',
            en: 'Soot jumps into your lap, Aria leans on the doorframe, and no one speaks. Bit by bit, the sun rises.',
          },
          effect: 'heal-small',
        },
      ],
    },
  ],

  outro: {
    id: 'act30_outro',
    act: 30,
    trigger: 'act_outro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act30_close', holdMs: 3200, kenBurns: 'out', ambientFx: 'embers' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '铁墓的新晨定妆：圣所立在晨光里，碑上的名字被照得发亮。三个时代的风霜落在后面，前面是一条终于没有人需要替谁去守门的路。',
          en: 'The crypt at new dawn: the Sanctuary stands in morning light, the names on its stele lit bright. Three ages of frost lie behind; ahead runs a road where at last no one must guard a gate for another.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '【解锁 NG+：新誓约上限与隐藏皮肤；全成就收口。Boss Rush 3 档（三连 / 五连 / 全 Boss+隐藏）与每日挑战在圣所与 Act 30 尾声同入口。】',
          en: '[NG+ unlocked: new oath cap and hidden skins; all achievements close out. Boss Rush tiers 1–3 (triple / quintuple / all bosses + hidden) and the Daily Challenge share one entrance at the Sanctuary and the Act 30 epilogue.]',
        },
        effect: 'flash',
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球在新晨的光里伸了个很长的懒腰，然后回头看你，眼睛弯成两道金色的月牙。）',
          en: '(Soot stretches a long stretch in the morning light, then looks back at you, eyes curved into two golden crescents.)',
        },
        'portrait_cat',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「走吧。新的一天，天亮了。」',
          en: '\"Let us go. A new day — morning has come.\"',
        },
      ),
      { kind: 'fade', to: 'black', ms: 700 },
    ],
  },
};
