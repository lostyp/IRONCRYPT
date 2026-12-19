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
          zh: '撕口的边缘还没发黄。这不是几十年前的旧旗——有人在最近，把同一面旗撕给两个人看。',
          en: 'The torn edge has not yellowed. This is no decades-old banner — someone, recently, tore one flag for two people to see.',
        },
        {
          zh: '旗杆下压着一卷没写完的阵亡名册，最后一页停在「第五百人」。',
          en: 'Beneath the pole lies an unfinished roll of the fallen; the last page stops at "the five hundredth".',
        },
        {
          zh: '（煤球跳上旗杆底座，爪子按住一行被血盖住的字。你把血抹开，那行字露出来：「凛」。）',
          en: '(Soot leaps onto the flag base and pins a line of writing under one paw. You wipe the blood away: "Rin.")',
        },
        {
          zh: '撕旗的人没有带走另一半。他把它留在这里，像在等一个能读懂的人——等一个人来问：为什么是「凛」。',
          en: 'The man who tore it took only half. He left the rest here, as if waiting for someone able to read it — waiting for someone to ask: why "Rin".',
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
        {
          id: 'accuse',
          text: { zh: '把三年来的证据一件件摆出来：通缉令、药铺账单、净化令第九号', en: 'Lay out the evidence of three years: the warrant, the clinic bill, Purge Order No. 9' },
          requiresFlag: 'clue_chain_murder_warrant',
          outcome: {
            zh: '内殿的回声替你把每一件念了出来，一遍，两遍，第三遍时，墙里的五百个声音一起重复了那个代号。封印的裂口里透出一点白光——有人听见了。',
            en: 'The vault echoes each piece for you, once, twice, and on the third pass the five hundred voices in the wall repeat the code-name together. A little white light leaks from the crack in the seal — someone heard.',
          },
          effect: 'buff-damage',
          set: { clue_chain_murder_truth: true },
        },
        {
          // V1-C（work1）：五百人名册链的消费端——act02/03/06/07 一路「set」
          // 的 `clue_chain_roster_500` 在此对账（后幕 requiresFlag 真实闭环）。
          id: 'roster',
          text: { zh: '把一路收好的名册残页，在这面旗下摊开对齐', en: 'Spread the roster pages you have gathered and align them beneath this banner' },
          requiresFlag: 'clue_chain_roster_500',
          outcome: {
            zh: '残页上的凿痕与名册的空行一一咬合——五百个名字，一个不多，一个不少。旗杆下那卷名册停在第五百人，而残页给出了回音：第五百零一个名字，是站在这里的你。',
            en: 'The gouges on your pages fit the empty lines of the roll one by one — five hundred names, not one more, not one less. The roll beneath the pole stops at the five hundredth, and the pages answer it: the five hundred and first name is yours, standing here.',
          },
          effect: 'clue',
          set: { clue_act09_roster_check: true },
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
        {
          zh: '供台的木腿下压着半枚铜牌——断口很旧。你在油灯旁、在账册里见过它的另一半。',
          en: 'Under the table leg lies half a brass tally, its break long healed. You have seen the other half — by the oil lamp, and inside the tally-book.',
        },
        {
          zh: '（煤球蹲在供台前，喉咙里发出一声很轻的、像是问候的咕噜。）',
          en: '(Soot sits before the offering table and makes a small, almost greeting, rumble in its throat.)',
        },
        {
          zh: '你终于明白：那枚铜牌不是徽章，是一句承诺——军需官说过，会把五百个人的名字，一个不漏地记下来。',
          en: 'You understand then: the tally was not a badge but a promise — the quartermaster had sworn to write down all five hundred names, and miss not one.',
        },
      ],
      choices: [
        {
          id: 'kneel',
          text: { zh: '在供台前单膝跪下', en: 'Kneel on one knee before the table' },
          outcome: {
            zh: '你听见身后传来极轻的甲片摩擦声，随即又归于安静。煤球也坐了下来，像在替谁站岗。',
            en: 'Behind you comes the faintest rasp of armor, then silence again. Soot sits down too, as if standing guard for someone.',
          },
          effect: 'buff-shield',
          set: { clue_chain_soot_bond: true },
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
        {
          id: 'quartermaster',
          text: { zh: '把铜牌的两半合上', en: 'Fit the two halves of the tally together' },
          requiresFlag: 'clue_chain_soot_bond',
          outcome: {
            zh: '两半严丝合缝，牌面浮出一行被磨掉又重刻的字：「军需官·索恩，誓记五百名，一个不漏。」——那个记下五百个名字的人，原来是被关在门里的第一个。',
            en: 'The halves fit exactly, and a line ground away and recut surfaces on the brass: "Quartermaster Thorne — to write down all five hundred, not one missing." The man who recorded the five hundred was the first one locked inside.',
          },
          effect: 'buff-shield',
          set: { clue_chain_quartermaster_name: true },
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
    /**
     * 战前抉择（Act 09 · 达里安战前隐藏清明对白分支）。
     *
     * - 默认项 `duel`：与原分支完全一致（灰烬提剑迎战，封印之战照常开始）。
     * - 隐藏项 `signet`：**只有持有 `key_darian_signet`（Act 07 血誓回廊祭台取得）
     *   才显现**；引擎侧旗标解析走 `cutscene/director.ts` 的 `choiceRequiresMet`
     *   兜底分支（`StoryFlags.clues[]` / `fragments[]` 命中即算满足）。
     * - 隐藏项奖励：写入 `hasDarianBlessing`（`StoryFlags` 已有布尔位，
     *   `applyCutsceneChoiceSet` 原生支持），引擎可据此给达里安的祝福增益。
     *
     * 注意（给 work1）：当前 `CutsceneOverlay` 只渲染 `choice.prompt` 与
     * `choice.choices[].text`，**不渲染 `outcome`**。隐藏分支的完整对白放在
     * `outcome` 里，需要 UI 层把 outcome 播出来（或在 V1-B 接线时补一段
     * 条件分支脚本）。本文件不越界改 UI。
     */
    choice: {
      prompt: {
        zh: '封印前的最后一刻，你还能做一件事。',
        en: 'At the last moment before the seal, you can still do one thing.',
      },
      choices: [
        {
          id: 'duel',
          text: { zh: '提剑迎上去：「先打完，再说。」', en: 'Raise your blade: "We fight first. Then we talk."' },
          outcome: {
            zh: '达里安没有回答，只是把巨斧举得更高。门上的黑根须一根根绷紧，整座内殿随之低鸣。',
            en: 'Darian does not answer. He only raises the great axe higher. The black roots on the gate pull taut, and the whole vault groans.',
          },
        },
        {
          id: 'signet',
          text: {
            zh: '取出灰狼团长印戒：「团长。这枚戒指，你三年前留在祭台上的。艾莉娅还活着。」',
            en: 'Take out the Gray Wolf\'s signet: "Captain. This ring — you left it on the altar three years ago. Aria is still alive."',
          },
          requiresFlag: 'key_darian_signet',
          outcome: {
            zh: '巨斧停在半空。达里安盯着那枚戒指，眼里第一次有了杀意以外的东西。「……你从哪里找到它的。」「从你的锁柜里。」「不。」他慢慢把斧放下三寸，「我把它留在祭台，是因为我不配带着它走进那扇门。」「你女儿会理解的。」「……她还活着？」灰烬点头。达里安闭了一下眼，再睁开时，封印的裂口里透出一点白光。「守门的人换了，誓约就得有人接。」他说，「从今天起，你替我数人头——别数尸首。」',
            en: 'The great axe stops mid-swing. Darian stares at the ring, and for the first time there is something in his eyes other than killing. "...Where did you find it." "In your own locker." "No." He lowers the axe by three inches. "I left it on the altar because I did not deserve to carry it through that door." "Your daughter will understand." "...Is she alive?" Ash nods. Darian closes his eyes, then opens them, and a little white light leaks from the crack in the seal. "When the gatekeeper changes, the oath needs a new holder," he says. "From today you count heads for me. Not corpses."',
          },
          set: { hasDarianBlessing: true },
        },
      ],
    },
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
