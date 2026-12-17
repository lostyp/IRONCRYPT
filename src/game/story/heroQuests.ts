/**
 * IRONCRYPT — Hero personal quest lines (6 heroes × 3 stages, zh + en).
 *
 * Each stage is delivered in the Sanctuary by the hero's quest NPC; stages 2
 * and 3 are gated by act progress and end in a short challenge (hidden room /
 * elite encounter). Completion unlocks the hero's branching passive/unique
 * relic (see docs/STORY_AND_PROGRESSION.md §6).
 */

import type { HeroId } from '../types';
import type { LocalizedText, StoryLine } from './types';

export interface HeroQuestStage {
  stage: 1 | 2 | 3;
  npc: LocalizedText;
  title: LocalizedText;
  /** Gate: 'act1' = after Warden, 'act2' = after Archlich. */
  requires?: 'start' | 'act1' | 'act2';
  lines: StoryLine[];
  reward: LocalizedText;
}

const N = (text: LocalizedText): StoryLine => ({ side: 'narrator', text });
const S = (
  npc: LocalizedText,
  side: 'left' | 'right',
  text: LocalizedText,
  portrait?: string,
): StoryLine => ({ speaker: npc.zh, speakerName: npc, side, portrait, text });

const NPC = {
  shield: { zh: '残盾', en: 'Broken-Shield' },
  falcon: { zh: '灰隼', en: 'Grey Falcon' },
  vigil: { zh: '守夜人', en: 'The Vigil' },
  chord: { zh: '红弦', en: 'Redstring' },
  page: { zh: '灰页', en: 'Grey Page' },
  wrench: { zh: '老扳手', en: 'Old Wrench' },
} satisfies Record<string, LocalizedText>;

export const HERO_QUESTS: Record<HeroId, HeroQuestStage[]> = {
  iron_knight: [
    {
      stage: 1,
      npc: NPC.shield,
      requires: 'start',
      title: { zh: '旧口令', en: 'The Old Countersign' },
      lines: [
        S(NPC.shield, 'left', {
          zh: '罗文？……三年了，我还以为你也死在外面了。',
          en: 'Rowan? ...Three years, and I thought you\'d died out there too.',
        }),
        S(NPC.shield, 'left', {
          zh: '骑士团最后的集结令还压在圣所地砖下面。去把它挖出来吧，口令只有你还记得。',
          en: 'The order\'s last muster roll is still under the sanctuary flagstones. Dig it out — only you remember the countersign.',
        }),
        N({
          zh: '挑战：在不被击倒的情况下清理 1-2 的守墓者长廊。',
          en: 'Challenge: clear the Ossuary Walk (1-2) without being downed.',
        }),
      ],
      reward: { zh: '解锁「旧誓」被动分支：护盾破裂时短暂无敌。', en: 'Unlocks "Old Oath" branch: brief invulnerability when your shield breaks.' },
    },
    {
      stage: 2,
      npc: NPC.shield,
      requires: 'act1',
      title: { zh: '染血的徽记', en: 'The Bloodied Sigil' },
      lines: [
        S(NPC.shield, 'left', {
          zh: '你把团长的徽记带回来了……他最后说了什么？',
          en: 'You brought the Captain\'s sigil back... what were his last words?',
        }),
        S(NPC.shield, 'left', {
          zh: '……「我尽力了」。好。那我们就替他把没做完的事做完。',
          en: '..."I did all I could." Good. Then we finish what he left undone.',
        }),
      ],
      reward: { zh: '「旧誓」强化：受击后 2 秒内伤害提升。', en: '"Old Oath" upgrade: gain damage after taking a hit for 2s.' },
    },
    {
      stage: 3,
      npc: NPC.shield,
      requires: 'act2',
      title: { zh: '骑士团的重建', en: 'Rebuilding the Wardens' },
      lines: [
        S(NPC.shield, 'left', {
          zh: '等这一切结束，你打算怎么办，罗文？',
          en: 'When this is over, what will you do, Rowan?',
        }),
        S(NPC.shield, 'left', {
          zh: '回灰石堡。骑士团只剩我们几个了——那就从我们几个重新开始。',
          en: 'Back to Greywall Keep. We\'re all that\'s left of the Wardens — so we start again from us.',
        }),
        N({ zh: '挑战：在 2-2 霜葬密室击败精英石像鬼。', en: 'Challenge: defeat the elite Gargoyle in the Frost Ossuary (2-2).' }),
      ],
      reward: { zh: '解锁罗文专属遗物「灰狼徽记」。', en: 'Unlocks Rowan\'s unique relic: The Grey Wolf Sigil.' },
    },
  ],

  blitz_striker: [
    {
      stage: 1,
      npc: NPC.falcon,
      requires: 'start',
      title: { zh: '逃兵的名册', en: 'Roster of Deserters' },
      lines: [
        S(NPC.falcon, 'left', {
          zh: '凯伦，道廷名册上你的名字已经划掉了。你自己划的？',
          en: 'Kaelen. Your name\'s crossed off the Synod roster. Did you do that yourself?',
        }),
        S(NPC.falcon, 'left', {
          zh: '我划的。净化骑士团要屠的是活人，不是异端。',
          en: 'I did. The Purifiers were sent to butcher the living, not hunt heretics.',
        }),
        N({ zh: '挑战：在 1-1 找到并摧毁道廷密探留下的令箭。', en: 'Challenge: find and destroy the Synod courier\'s seal in 1-1.' }),
      ],
      reward: { zh: '解锁「灰隼步」：击杀后短暂提升移速。', en: 'Unlocks "Falcon Step": brief speed boost after a kill.' },
    },
    {
      stage: 2,
      npc: NPC.falcon,
      requires: 'act1',
      title: { zh: '半枚圣徽', en: 'Half a Sigil' },
      lines: [
        S(NPC.falcon, 'left', {
          zh: '净化骑士团进皇陵那天，我走在最前面。我以为我们在保护什么东西。',
          en: 'I was at the front of the column when the Purifiers entered the crypt. I thought we were protecting something.',
        }),
        S(NPC.falcon, 'left', {
          zh: '后来我看见了那道密令。『不得惊动守墓骑士团』——我们在防的是自己人。',
          en: 'Then I saw the order. "Do not alert the Wardens" — we were watching our own side.',
        }),
      ],
      reward: { zh: '「灰隼步」强化：冲刺距离增加。', en: '"Falcon Step" upgrade: longer dash.' },
    },
    {
      stage: 3,
      npc: NPC.falcon,
      requires: 'act2',
      title: { zh: '以叛徒之名', en: 'In the Name of Traitors' },
      lines: [
        S(NPC.falcon, 'left', {
          zh: '如果活着出去，帝国会叫我叛徒。',
          en: 'If we make it out, the Empire will call me traitor.',
        }),
        S(NPC.falcon, 'left', {
          zh: '那就让他们叫。总得有人先把真相带出去。',
          en: 'Let them. Someone has to carry the truth out first.',
        }),
        N({ zh: '挑战：在 2-1 深坑回廊无伤通过任意连续 3 个房间。', en: 'Challenge: clear 3 consecutive rooms in 2-1 without taking damage.' }),
      ],
      reward: { zh: '解锁凯伦专属遗物「净化者令箭」。', en: 'Unlocks Kaelen\'s unique relic: The Purifier\'s Seal.' },
    },
  ],

  aeon_summoner: [
    {
      stage: 1,
      npc: NPC.vigil,
      requires: 'start',
      title: { zh: '亡魂的低语', en: 'Whisper of the Fallen' },
      lines: [
        S(NPC.vigil, 'left', {
          zh: '塞拉菲娜……你能听见他们，对吗？那些还站在岗位上的骑士。',
          en: 'Seraphina... you can hear them, can\'t you? The knights still standing their posts.',
        }),
        S(NPC.vigil, 'left', {
          zh: '告诉他们，换岗的时间到了。',
          en: 'Tell them their watch is relieved.',
        }),
        N({ zh: '挑战：在 1-2 收集 3 枚守墓亡魂的残余回响。', en: 'Challenge: gather 3 echoes of Warden wraiths in 1-2.' }),
      ],
      reward: { zh: '解锁「安魂」：召唤物持续时间延长。', en: 'Unlocks "Requiem": summons last longer.' },
    },
    {
      stage: 2,
      npc: NPC.vigil,
      requires: 'act1',
      title: { zh: '未竟的誓言', en: 'Unfinished Oaths' },
      lines: [
        S(NPC.vigil, 'left', {
          zh: '他们说团长的灵魂还在外殿徘徊。你能让他安息吗？',
          en: 'They say the Captain\'s soul still lingers in the outer hall. Can you give him rest?',
        }),
        S(NPC.vigil, 'left', {
          zh: '不……先别。他还有话没说完。',
          en: 'No... not yet. He still has something to say.',
        }),
      ],
      reward: { zh: '「安魂」强化：亡魂可短暂替你承受一次攻击。', en: '"Requiem" upgrade: a wraith absorbs one hit for you.' },
    },
    {
      stage: 3,
      npc: NPC.vigil,
      requires: 'act2',
      title: { zh: '提灯的人', en: 'The Lantern Bearer' },
      lines: [
        S(NPC.vigil, 'left', {
          zh: '初代锚定者燃烧了三千年。他一定很累了。',
          en: 'The first Anchor burned for three thousand years. He must be so tired.',
        }),
        S(NPC.vigil, 'left', {
          zh: '如果你见到他……替我把灯点上。',
          en: 'If you meet him... light the lantern for me.',
        }),
        N({ zh: '挑战：不召唤亡魂的情况下通过 2-3 初代陵寝前 2 个战斗房。', en: 'Challenge: clear the first 2 combat rooms of 2-3 without summoning.' }),
      ],
      reward: { zh: '解锁塞拉菲娜专属遗物「守夜人提灯」。', en: 'Unlocks Seraphina\'s unique relic: The Vigil Lantern.' },
    },
  ],

  crimson_ronin: [
    {
      stage: 1,
      npc: NPC.chord,
      requires: 'start',
      title: { zh: '绯红的味道', en: 'A Scent of Crimson' },
      lines: [
        S(NPC.chord, 'right', {
          zh: '维洛尔，你从进门起就在闻空气里的硫磺味。',
          en: 'Vaelor. You\'ve been sniffing the sulfur in the air since you walked in.',
        }),
        S(NPC.chord, 'right', {
          zh: '那是绯红领主留下的味道。它烧过我的村子，我认得。',
          en: 'That\'s the Crimson Lord\'s stench. It burned my village. I know it.',
        }),
        N({ zh: '挑战：在 1-3 外殿以绯红浪人的近战攻击终结 5 名敌人。', en: 'Challenge: finish 5 enemies with Vaelor\'s melee attack in 1-3.' }),
      ],
      reward: { zh: '解锁「绯刃」：近战命中回复少量能量。', en: 'Unlocks "Crimson Edge": melee hits restore a little energy.' },
    },
    {
      stage: 2,
      npc: NPC.chord,
      requires: 'act1',
      title: { zh: '深渊契约', en: 'The Abyssal Pact' },
      lines: [
        S(NPC.chord, 'right', {
          zh: '你身上有契约的味道。别碰它——除非你想被它吞掉。',
          en: 'You carry the smell of a pact. Don\'t touch it — unless you want to be swallowed by it.',
        }),
        S(NPC.chord, 'right', {
          zh: '不过……有些东西，只有契约才看得见。',
          en: 'Although... some things only a pact can see.',
        }),
      ],
      reward: { zh: '「绯刃」强化：连续命中提升攻速。', en: '"Crimson Edge" upgrade: consecutive hits increase attack speed.' },
    },
    {
      stage: 3,
      npc: NPC.chord,
      requires: 'act2',
      title: { zh: '为村子', en: 'For the Village' },
      lines: [
        S(NPC.chord, 'right', {
          zh: '绯红领主就在下面。我等这一天，等了七年。',
          en: 'The Crimson Lord is down there. I\'ve waited seven years for this day.',
        }),
        S(NPC.chord, 'right', {
          zh: '别拦我。要么替我收尸，要么替我庆功。',
          en: 'Don\'t stop me. Either bury me, or pour me a drink.',
        }),
        N({ zh: '挑战：在 2-2 找到隐藏房中的「绯红契约」线索。', en: 'Challenge: find the Crimson Pact clue in the hidden room of 2-2.' }),
      ],
      reward: { zh: '解锁维洛尔专属遗物「红弦刀穗」。', en: 'Unlocks Vaelor\'s unique relic: The Redstring Tassel.' },
    },
  ],

  void_arcanist: [
    {
      stage: 1,
      npc: NPC.page,
      requires: 'start',
      title: { zh: '半页符文', en: 'Half a Page of Runes' },
      lines: [
        S(NPC.page, 'left', {
          zh: '妮克莎拉？宫廷书库还留着你的借阅记录。',
          en: 'Nyxara? The palace library still keeps your borrowing record.',
        }),
        S(NPC.page, 'left', {
          zh: '他们烧了我的书，却烧不掉我背下来的符文。',
          en: 'They burned my books. They couldn\'t burn what I memorized.',
        }),
        N({ zh: '挑战：在 1-1 解读 2 处道廷符文印记。', en: 'Challenge: decipher 2 Synod rune marks in 1-1.' }),
      ],
      reward: { zh: '解锁「译纹」：开局多 1 点能量上限。', en: 'Unlocks "Rune Reading": +1 max energy at run start.' },
    },
    {
      stage: 2,
      npc: NPC.page,
      requires: 'act1',
      title: { zh: '信标的语法', en: 'The Grammar of the Beacon' },
      lines: [
        S(NPC.page, 'left', {
          zh: '信标六面的符文不是锁链——是一句话。',
          en: 'The runes on the Beacon\'s six faces aren\'t chains — they\'re a sentence.',
        }),
        S(NPC.page, 'left', {
          zh: '我读出了前半句：「愿光长明」。后半句被道廷磨掉了。',
          en: 'I read the first half: "May the light endure." The Synod ground off the second half.',
        }),
      ],
      reward: { zh: '「译纹」强化：技能冷却缩短。', en: '"Rune Reading" upgrade: shorter skill cooldown.' },
    },
    {
      stage: 3,
      npc: NPC.page,
      requires: 'act2',
      title: { zh: '后半句', en: 'The Second Half' },
      lines: [
        S(NPC.page, 'left', {
          zh: '我想后半句是：「愿持火者平安归来」。',
          en: 'I think the second half is: "May the fire-bearer return safely."',
        }),
        S(NPC.page, 'left', {
          zh: '……书里没有写。是我希望它这么写。',
          en: '...It isn\'t written anywhere. I just hope that\'s what it says.',
        }),
        N({ zh: '挑战：在 2-1 仅使用能量武器通过 2 个战斗房。', en: 'Challenge: clear 2 combat rooms in 2-1 using energy weapons only.' }),
      ],
      reward: { zh: '解锁妮克莎拉专属遗物「灰页残章」。', en: 'Unlocks Nyxara\'s unique relic: The Grey Page Fragment.' },
    },
  ],

  al_bhed_tinker: [
    {
      stage: 1,
      npc: NPC.wrench,
      requires: 'start',
      title: { zh: '父亲的图纸', en: 'Father\'s Blueprint' },
      lines: [
        S(NPC.wrench, 'left', {
          zh: '莱拉，你爹当年给骑士团修铁砧的时候，我还给他打过下手。',
          en: 'Lyra, back when your father mended the Wardens\' anvil, I was his apprentice.',
        }),
        S(NPC.wrench, 'left', {
          zh: '他说过，守望者铠甲的核心不是铁，是一颗心。',
          en: 'He used to say the Warden armor\'s core wasn\'t iron — it was a heart.',
        }),
        N({ zh: '挑战：在 1-3 外殿拾取 2 块机关残片。', en: 'Challenge: collect 2 automaton shards in 1-3.' }),
      ],
      reward: { zh: '解锁「齿轮共振」：铁砧升级费用 -10%。', en: 'Unlocks "Gear Resonance": Anvil upgrades cost 10% less.' },
    },
    {
      stage: 2,
      npc: NPC.wrench,
      requires: 'act1',
      title: { zh: '会哭的铁', en: 'Iron That Weeps' },
      lines: [
        S(NPC.wrench, 'left', {
          zh: '团长的铠甲里，还有一颗还在跳的心。那是你爹的手艺。',
          en: 'There\'s still a beating heart inside the Captain\'s armor. That was your father\'s work.',
        }),
        S(NPC.wrench, 'left', {
          zh: '……可惜，手艺再好也拦不住深渊。',
          en: '...Pity. No craft can hold back the Abyss.',
        }),
      ],
      reward: { zh: '「齿轮共振」强化：携带 2 把武器时能量回复 +10%。', en: '"Gear Resonance" upgrade: +10% energy regen while carrying 2 weapons.' },
    },
    {
      stage: 3,
      npc: NPC.wrench,
      requires: 'act2',
      title: { zh: '新的核心', en: 'A New Core' },
      lines: [
        N({
          zh: '老扳手把最后一枚齿轮压进铁砧边缘的凹槽，炉火轻轻一跳。',
          en: 'Old Wrench presses the last gear into the notch at the anvil\'s edge; the fire flickers once.',
        }),
        S(NPC.wrench, 'left', {
          zh: '你爹没做完的，咱们接着做。去吧，莱拉。',
          en: 'What your father left unfinished, we finish. Go, Lyra.',
        }),
        N({ zh: '挑战：在 2-2 霜葬密室以爆炸伤害击败 5 名敌人。', en: 'Challenge: defeat 5 enemies with explosive damage in 2-2.' }),
      ],
      reward: { zh: '解锁莱拉专属遗物「发条护符」。', en: 'Unlocks Lyra\'s unique relic: The Clockwork Charm.' },
    },
  ],
};
