import type { LocalizedText } from '../types';
import type { ActBundle, CutsceneBeat } from './types';

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  shield: { zh: '残盾', en: 'Brokenshield' },
  hall: { zh: '断盟者·霍尔', en: 'Hall the Oathbreaker' },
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

export const ACT06: ActBundle = {
  act: 6,
  volume: 'catacombs',
  title: { zh: '五百人的誓约', en: 'Oath of Five Hundred' },
  boss: { id: 'boss_act06_hall', name: N.hall, kind: 'mid' },

  intro: {
    id: 'act06_intro',
    act: 6,
    trigger: 'act_intro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act06_open', holdMs: 2800, kenBurns: 'in', ambientFx: 'ash' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '骑士团营地的大门从外面被铁链反锁。门闩上积着三年的灰，锁孔却被擦得发亮——锁上之后，还有人回来过。',
          en: 'The Warden camp gate is chained shut from the outside. Three years of dust on the bar, yet the keyhole gleams — someone came back after the locking.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '门后整整齐齐摆着五百副空盔甲，每一副都朝着营地深处那面誓约石板跪下。',
          en: 'Behind the gate stand five hundred empty suits of armor, arranged in neat rows, each kneeling toward the oath-slab deep in the camp.',
        },
      },
      line(
        'shield',
        'left',
        {
          zh: '「……罗文当年也跪在这里。我是他手下的兵，独臂的残盾——这扇门，我也亲手推过。」',
          en: '"...Rowan knelt here once. I served under him — Brokenshield, one arm left. And I put my own hands to this gate."',
        },
        'portrait_npc_shield',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「推门的人是谁？」',
          en: '"Who pushed the gate shut?"',
        },
      ),
      line(
        'shield',
        'left',
        {
          zh: '「霍尔。副团长。他带着道廷的封门令来的。五百个人被关在里面，盔甲还穿着，剑还朝着门。」',
          en: '"Hall. The vice-captain. He brought the Synod\'s sealing order. Five hundred were shut inside, still in armor, swords still turned to the gate."',
        },
        'portrait_npc_shield',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '营地深处亮起一道盾光。有人拖着半面裂开的齐人高盾，从誓约石板后慢慢走出。',
          en: 'A shield-light flares deep in the camp. Someone drags a cracked tower shield out from behind the oath-slab.',
        },
      },
      { kind: 'fade', to: 'black', ms: 450 },
    ],
  },

  events: [
    {
      id: 'act06_ev01',
      act: 6,
      title: { zh: '被反锁的门闩', en: 'The Chained Bar' },
      lines: [
        {
          zh: '门闩内侧钉着一道道深深的指甲刮痕，最底下留着一小截染血的布条，上面绣着守墓骑士团的狼首。',
          en: 'The inner face of the bar is furrowed with deep nail scratches. At the bottom clings a scrap of bloodied cloth, embroidered with the Warden wolf head.',
        },
        {
          zh: '布条里包着一枚烧了一半的封门令，残存的字迹是：「……奉副团长令，即刻封门，不得放行。」',
          en: 'Wrapped in the cloth is a half-burnt sealing order. The readable line: "...By order of the vice-captain, seal the gate at once. Let no one through."',
        },
        {
          zh: '令上没有道廷的印——是守墓骑士团自己的副团长签的。门外的人，要杀门外的人。',
          en: 'No Synod seal on it — signed by the Wardens\' own vice-captain. The men outside meant to kill the men outside.',
        },
        {
          zh: '刮痕最深处还有一行血写的字，被人反复描过很多遍：「不是我们关的。」',
          en: 'At the deepest of the scratches is a line written in blood and traced over many times: "It was not us who closed it."',
        },
        {
          zh: '（煤球一直安静，直到此刻才冲着门缝低低地叫了一声——门里有东西听见了它，也回答了。）',
          en: '(Soot stays silent until now, then gives a low cry at the gap under the door — something on the other side hears it, and answers.)',
        },
      ],
      choices: [
        {
          id: 'keep',
          text: { zh: '收起封门令残片', en: 'Pocket the burnt order' },
          outcome: {
            zh: '令上没有道廷的印——是守墓骑士团自己的副团长签的。副团长是谁，名册上没写。',
            en: 'No Synod seal on it — signed by the Wardens\' own vice-captain. The roster does not say who the vice-captain was.',
          },
          effect: 'clue',
          set: { clue_act06_seal_order: true },
        },
        {
          id: 'touch',
          text: { zh: '把手按在门闩的刮痕上', en: 'Lay your palm on the scratch-marks' },
          outcome: {
            zh: '指尖传来一阵钝痛，随即是某种被门挡住了三年的不甘。',
            en: 'A dull ache runs through your fingertips, then a bitterness held back by this gate for three years.',
          },
          effect: 'buff-shield',
        },
        {
          id: 'warm',
          text: { zh: '在门前点燃一盏引魂灯', en: 'Light a guiding lamp at the gate' },
          outcome: {
            zh: '灯焰缓缓站稳。门后那五百道跪姿的影子似乎松了一松——有人终于又来了一次。',
            en: 'The flame steadies. Behind the gate, five hundred kneeling shadows seem to ease — someone has come back, at last.',
          },
          effect: 'heal-small',
          set: { clue_chain_mercy_echo: true },
        },
        {
          id: 'answer',
          text: { zh: '隔着门缝回它一声：「我在。」', en: 'Answer through the gap: "I am here."' },
          requiresFlag: 'clue_chain_mercy_echo',
          outcome: {
            zh: '门闩松了一寸。缝里递出一截东西：半面残盾的盾缘，上面刻满名字。你替它们数了一遍，五百个，一个不多。',
            en: 'The bar gives by an inch. Something is pushed through the gap: half a shield rim, carved with names. You count them — five hundred, not one more.',
          },
          effect: 'buff-shield',
          set: { clue_chain_bloodoath: true },
        },
      ],
    },
    {
      id: 'act06_ev02',
      act: 6,
      title: { zh: '跪着的空盔甲', en: 'The Kneeling Armors' },
      lines: [
        {
          zh: '你走近第一排空盔甲。面甲后面空无一物，可每副盔甲的肩甲上，都有人用指甲刻下了一个名字。',
          en: 'You near the first row of empty armor. Nothing sits behind the visors, yet a name is scratched into every pauldron.',
        },
        {
          zh: '刻到第四百九十九副时，煤球忽然停住，盯着一副没有刻名字的盔甲，耳朵一动不动。',
          en: 'At the four hundred and ninety-ninth, Soot stops and stares at one suit with no name carved, ears utterly still.',
        },
        {
          zh: '那副盔甲的姿势和别的不一样：它半跪着，面朝着门的方向，像在等一个迟到的命令。',
          en: 'Its posture differs from the rest: half-kneeling, faced toward the gate, as if still waiting for an order that never came.',
        },
        {
          zh: '（煤球绕着它走了一圈，忽然一爪拍在胸甲上。金属下面有东西在响——不是骨头，是纸。）',
          en: '(Soot circles it and slaps a paw on the breastplate. Something rattles under the metal — not bone. Paper.)',
        },
        {
          zh: '你想起断剑堆里那把刻着「霍尔」的剑。他在这里。他一直在这里，从来没有走出去过。',
          en: 'You remember the blade marked "Hall" in the heap of broken swords. He is here. He has been here the whole time, and never walked out.',
        },
      ],
      choices: [
        {
          id: 'salute',
          text: { zh: '对五百副空盔甲敬一个礼', en: 'Salute the five hundred empty armors' },
          outcome: {
            zh: '你抬起手。营地深处传来一声极轻的回响，像是有人在答礼——一声，只有一声，然后又是安静。',
            en: 'You raise your hand. Deep in the camp echoes a faint sound, as if someone returns the salute — once, and only once, then quiet again.',
          },
          effect: 'buff-shield',
          set: { clue_chain_mercy_echo: true },
        },
        {
          id: 'fifth',
          text: { zh: '记下那副无名盔甲的位置', en: 'Mark the place of the unnamed suit' },
          outcome: {
            zh: '盔甲的胸甲内侧缝着一块小小的名牌，上面只写了一个字：「罗」。四九九。有人把他的位置也保住了。',
            en: 'Sewn inside the breastplate is a tiny name tag bearing one character: "Row." Four-nine-nine. Someone kept his place too.',
          },
          effect: 'clue',
          set: { clue_act06_rowan_armor: true, clue_chain_roster_500: true },
        },
        {
          id: 'gear',
          text: { zh: '检查空盔甲腰间还剩下的东西', en: 'Check what remains at the armors\' belts' },
          outcome: {
            zh: '几只没被搜走的行军囊里还有干粮、伤药和一小袋铜币。有一副的腰带上挂着半枚碎裂的肩章——黑狼衔盾。',
            en: 'A few unplundered field pouches hold rations, salves, and a little copper. On one belt hangs half a broken pauldron badge — a wolf with a shield.',
          },
          effect: 'gold-small',
        },
      ],
    },
    {
      id: 'act06_ev03',
      act: 6,
      title: { zh: '被封死的军械架', en: 'The Sealed Armory Rack' },
      lines: [
        {
          zh: '营地角落有一排被铁水浇死的军械架，架上的长枪全部折成了三截，像是有人不许它们再被拿起。',
          en: 'In a corner stands an arms rack sealed with poured iron. Every spear on it is snapped in three, as if no one may lift them again.',
        },
        {
          zh: '架子最底层压着一块写满字的木牌，字迹被熏得发黑：「封门者，非敌也；令出同袍，刃向同袍。」',
          en: 'At the bottom lies a charred wooden tablet: "The gate was sealed not by foes; the order came from comrades, and the blade turned on comrades."',
        },
        {
          zh: '木牌下面还塞着半面残盾，盾缘上密密麻麻刻着名字——五百个名字，刻在「开门」和「不开门」两种命令之间。',
          en: 'Under the tablet lies half a broken shield, its rim crowded with names — five hundred of them, cut between the order to open and the order not to.',
        },
        {
          zh: '（煤球把爪子搭在残盾边缘，喉咙里发出一串很轻的咕噜，像在念名单。）',
          en: '(Soot lays a paw on the rim of the broken shield and makes a low rolling sound, like a roll call.)',
        },
        {
          zh: '盾缘内侧留着一行歪斜的字：「他们让我们数人头，不是让我们数尸首。」——那笔迹很稳，是写字的人还没疯。',
          en: 'Inside the rim, in a shaky hand: "They told us to count heads, not to count corpses." The hand is still steady — its writer had not yet come apart.',
        },
      ],
      choices: [
        {
          id: 'read',
          text: { zh: '把木牌上的字记下来', en: 'Copy the tablet\'s words into memory' },
          outcome: {
            zh: '「令出同袍，刃向同袍」。你把这句话在心里又念了一遍。念到第三遍时，你开始明白谁下过令。',
            en: '"The order came from comrades, and the blade turned on comrades." You turn the words over once more. By the third reading, you begin to see who gave the order.',
          },
          effect: 'clue',
          set: { clue_act06_tablet: true },
        },
        {
          id: 'break',
          text: { zh: '砸开铁封，取一杆断枪', en: 'Break the iron seal and take a snapped spear' },
          outcome: {
            zh: '枪杆里还嵌着一块没化的铁芯，握在手里沉得让人安心。架底那半面残盾也被你抽了出来——五百个名字硌着掌心。',
            en: 'An unmelted iron core still sits in the shaft; heavy enough in hand to steady the nerves. You pull the half shield out from under the rack — five hundred names press into your palm.',
          },
          effect: 'buff-damage',
        },
        {
          id: 'rest',
          text: { zh: '靠着军械架歇一会儿', en: 'Rest against the rack a moment' },
          outcome: {
            zh: '煤球跳上你的膝头蜷成一团。短暂的一声呼吸，像过了很久。风穿过折断的枪杆，吹出一点哨音。',
            en: 'Soot curls up on your knee. One brief breath feels like a long while. Wind moves through the broken spear shafts with a thin, high note.',
          },
          effect: 'heal-small',
          set: { clue_chain_mercy_echo: true },
        },
      ],
    },
  ],

  bossIntro: {
    id: 'act06_boss_intro',
    act: 6,
    trigger: 'boss_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act06_open', holdMs: 1600, kenBurns: 'in', ambientFx: 'ash' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '半面巨盾顿地，震得空盔甲齐齐一颤。断盟者·霍尔立在盾后，面容枯槁。',
          en: 'Half a tower shield strikes the floor and the empty armors shiver as one. Behind it stands Hall the Oathbreaker, face gaunt.',
        },
        effect: 'shake',
      },
      line(
        'hall',
        'center',
        {
          zh: '「我是奉命封门。他们叫我在里面的人喊够之前，绝不许开——我照做了。」',
          en: '"I sealed the gate on orders. I was told to never open it while those inside still cried out — and I obeyed."',
        },
      ),
      line(
        'shield',
        'left',
        {
          zh: '「放屁！你封门的时候，五百个人还在里面求你！」',
          en: '"Liar! When you sealed it, five hundred men were still begging you inside!"',
        },
        'portrait_npc_shield',
      ),
      line(
        'hall',
        'center',
        {
          zh: '「……所以我才守在这里。谁想替他们开这道门，先过我这一关。」',
          en: '"...So I keep watch. Whoever wants to open that gate for them must get through me first."',
        },
      ),
    ],
  },

  bossOutro: {
    id: 'act06_boss_outro',
    act: 6,
    trigger: 'boss_outro',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '巨盾裂成两半。霍尔跪倒在誓约石板前，枯瘦的手伸向石面，却不敢碰。',
          en: 'The tower shield splits in two. Hall kneels before the oath-slab, a withered hand reaching toward the stone — yet not daring to touch it.',
        },
      },
      line(
        'hall',
        'center',
        {
          zh: '「五百个名字……我每天念一遍。念到第几遍，才够抵那道命令？」',
          en: '"Five hundred names... I spoke them once a day. How many times before the order is paid for?"',
        },
      ),
      {
        kind: 'cg',
        cg: 'cg_act06_close',
        holdMs: 2400,
        kenBurns: 'out',
        ambientFx: 'ash',
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '誓约石板上，五百行刻名在微光里一字一字亮起。石面尚温，字迹未冷。',
          en: 'On the oath-slab, five hundred carved names glow one by one. The stone is still warm; the letters have not gone cold.',
        },
        effect: 'flash',
      },
      line(
        'shield',
        'left',
        {
          zh: '「这是罗文的军令纹……他当初留下的东西，还没断。回去告诉罗文——残盾还在等他的下一道命令。」',
          en: '"That is Rowan\'s command sigil... what he left behind is not broken yet. Tell Rowan — Brokenshield still waits for his next order."',
        },
        'portrait_npc_shield',
      ),
      line(
        'soot',
        'left',
        {
          zh: '（煤球跳上誓约石板，在五百个名字间轻轻走了一圈。）',
          en: '(Soot leaps onto the oath-slab and pads gently among the five hundred names.)',
        },
        'portrait_cat',
      ),
    ],
  },

  outro: {
    id: 'act06_outro',
    act: 6,
    trigger: 'act_outro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act06_close', holdMs: 2400, kenBurns: 'in', ambientFx: 'ash' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '空盔甲一副副倒伏下去，像终于被允许睡去。营地的铁链一节节落地。',
          en: 'One by one the empty armors fall, as if allowed to sleep at last. The camp\'s chains drop link by link.',
        },
      },
      line(
        'ash',
        'right',
        {
          zh: '「霍尔说，那道封门令不是他写的。真正执笔的人，去了封印外殿地下的「血誓回廊」。」',
          en: '"Hall said the sealing order wasn\'t his. The hand that wrote it went down to the Blood-Oath Corridor beneath the outer seal."',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '誓约石板后的暗阶往下延伸，风里带着铁锈和没干的血腥气。',
          en: 'Behind the oath-slab, dark steps descend, the wind carrying rust and blood not yet dry.',
        },
      },
      { kind: 'fade', to: 'black', ms: 500 },
    ],
    next: 'act07_intro',
  },
};
