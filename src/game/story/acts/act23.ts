import type { LocalizedText } from '../types';
import type { ActBundle, CutsceneBeat } from './types';

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  cinder: { zh: '绯红使徒', en: 'Cinder Apostle' },
  vaelor: { zh: '绯红浪人·维洛尔', en: 'Vaelor, the Crimson Ronin' },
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

export const ACT23: ActBundle = {
  act: 23,
  volume: 'citadel',
  title: { zh: '深渊的价码', en: 'The Abyss\'s Price' },
  boss: { id: 'boss_act23_cinder', name: N.cinder, kind: 'mid' },

  intro: {
    id: 'act23_intro',
    act: 23,
    trigger: 'act_intro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act23_open', holdMs: 2800, kenBurns: 'in', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '岔道尽头是一座圆形的契约祭坛。祭坛中央悬着一道缓缓旋转的绯红漩涡，漩涡前浮着一纸契约，纸边像被火烤过，却始终不卷。',
          en: 'The side path ends at a round contract altar. At its center hangs a slowly turning crimson vortex; before it floats a contract, its edges fire-scorched yet never curling.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '绯红使徒从祭坛的阴影里走出来，掌上横托着一把黑曜匕首。「契约能换力量，」他说，「但灵魂上会留一道门缝。」',
          en: 'The Cinder Apostle steps from the altar\'s shadow, an obsidian dagger laid across his palm. \"A contract buys power,\" he says. \"But it leaves a crack of a door in your soul.\"',
        },
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球不肯靠近祭坛。它蹲在台阶下，眼睛一眨不眨盯着那道漩涡，喉咙里一点声音也没有。）',
          en: '(Soot refuses the altar. It crouches at the foot of the steps, eyes fixed unblinking on the vortex, utterly soundless.)',
        },
        'portrait_cat',
      ),
      line(
        'vaelor',
        'left',
        {
          zh: '「别碰那张纸。」台阶旁倚着一个披绯红旧袍的浪人，刀鞘上刻着半轮残月，「我签过。它给的每一分力，都从你身上挑一块地方拿走。」',
          en: '\"Do not touch that paper.\" Against the steps leans a ronin in an old crimson cloak, a waning moon cut into his scabbard. \"I signed once. Every ounce of strength it gives, it takes from somewhere in you.\"',
        },
      ),
      line(
        'ash',
        'right',
        {
          zh: '「那你为什么来这儿？」',
          en: '\"Then why are you here?\"',
        },
      ),
      line(
        'vaelor',
        'left',
        {
          zh: '「来看着下一个签的人。省得他日后也变成我这副样子。」',
          en: '\"To watch the next one sign. So he does not end up looking as I do.\"',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '绯红使徒微微一笑，把黑曜匕首递到你面前。刀身映着你，映出的那个人，眼睛比你的更亮。',
          en: 'The Cinder Apostle smiles faintly and offers the obsidian dagger. Its blade reflects you — and the one reflected has brighter eyes than yours.',
        },
        effect: 'flash',
      },
      { kind: 'fade', to: 'black', ms: 450 },
    ],
  },

  events: [
    {
      id: 'act23_ev01',
      act: 23,
      title: { zh: '祭坛上的价码', en: 'The Price Written on the Altar' },
      lines: [
        {
          zh: '祭坛的石沿上刻满了密密麻麻的签名，一个叠着一个，有的已经被刀划去。最底下那几行，刻的是历代守誓骑士的名字。',
          en: 'The altar\'s rim is crowded with signatures layered over one another, some struck through with a blade. The lowest lines are names of oathbound knights from ages past.',
        },
        {
          zh: '签名旁边刻着契约的条目，只有三条：「换一分力，留一道缝；缝开之后，门便认得你；门认得你，它便随时能来。」',
          en: 'Beside the names, the contract\'s terms are cut in only three lines: \"Take a share of power, leave a crack; once the crack opens, the door will know you; knowing you, it may come at any hour.\"',
        },
      ],
      choices: [
        {
          id: 'read',
          text: { zh: '把三条条目记进心里', en: 'Commit the three terms to memory' },
          outcome: {
            zh: '你把三条各念了一遍。读到「随时能来」时，祭坛上的漩涡像是朝你侧了侧耳。',
            en: 'You read each term once. At \"at any hour\", the vortex on the altar seems to tilt an ear toward you.',
          },
          effect: 'clue',
          set: { clue_act23_contract_terms: true },
        },
        {
          id: 'scratch',
          text: { zh: '用刀尖刮去几个被划掉的名字上的新划痕', en: 'Scratch the fresh cuts off a few struck names' },
          outcome: {
            zh: '刮痕下露出旧字。那些人是被划掉名字、而非抹去契约的——有人替他们留过后路。',
            en: 'Under the fresh cuts, old letters show. Their names were struck, not the contract — someone left them a way back.',
          },
          effect: 'buff-shield',
        },
        {
          id: 'offer',
          text: { zh: '把随身旧物放上祭坛边缘，试它收不收「别的价」', en: 'Lay a keepsake on the altar rim and test whether it takes another price' },
          outcome: {
            zh: '旧物被一股热风卷起来，又落回你脚边。祭坛不收别的。',
            en: 'The keepsake is lifted by a hot wind and drops back at your feet. The altar takes no other price.',
          },
          effect: 'heal-small',
        },
      ],
    },
    {
      id: 'act23_ev02',
      act: 23,
      title: { zh: '浪人的旧伤', en: 'The Ronin\'s Old Wound' },
      lines: [
        {
          zh: '维洛尔坐在祭坛外的石阶上，解开左臂的绑带。皮肤上是一道旧疤，形状和祭坛上的漩涡一模一样。',
          en: 'Vaelor sits on the outer steps and unwraps his left arm. The scar on it is old, its shape exactly that of the altar\'s vortex.',
        },
        {
          zh: '「三年前，我靠着它杀进黑曜堡，又靠着它杀出来——出来的时候，我已经想不起来自己当初为什么要进去。」',
          en: '\"Three years ago I used it to cut into the Obsidian Citadel, and used it to cut back out — and by then I could no longer recall why I had gone in.\"',
        },
      ],
      choices: [
        {
          id: 'ask',
          text: { zh: '问他「现在想起来了吗」', en: 'Ask: \"Do you remember now?\"' },
          outcome: {
            zh: '维洛尔想了很久：「……想不起来。可我还记得我讨厌变成这样。」',
            en: 'Vaelor thinks a long while. \"...No. But I still remember I hate being this.\"',
          },
          effect: 'clue',
          set: { clue_act23_vaelor_scar: true },
        },
        {
          id: 'help',
          text: { zh: '替他把绑带重新扎紧', en: 'Retie the bandage for him' },
          outcome: {
            zh: '他低声道了句谢。绑带扎紧以后，那道疤看起来总算没那么刺眼。',
            en: 'He murmurs thanks. With the bandage tight, the scar at last looks a little less glaring.',
          },
          effect: 'buff-shield',
        },
        {
          id: 'nod',
          text: { zh: '没有多问，只在他旁边坐下', en: 'Ask nothing; just sit beside him' },
          outcome: {
            zh: '两个人对着漩涡坐了一会儿。先开口的是一声很轻的苦笑。',
            en: 'The two of you sit facing the vortex a while. What breaks silence is a very soft, dry laugh.',
          },
          effect: 'heal-small',
        },
      ],
    },
  ],

  bossIntro: {
    id: 'act23_boss_intro',
    act: 23,
    trigger: 'boss_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act23_open', holdMs: 1600, kenBurns: 'in', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '绯红使徒把黑曜匕首插入祭坛，漩涡猛地张开，血与火在坛面之上拧成两条交缠的鞭。',
          en: 'The Cinder Apostle plunges the obsidian dagger into the altar. The vortex tears wide, and blood and fire twist into two braided lashes above the stone.',
        },
        effect: 'shake',
      },
      line(
        'cinder',
        'center',
        {
          zh: '「签，或死。其实对深渊来说，这两样没什么分别——死人也一样会签。」',
          en: '\"Sign, or die. To the Abyss they are much the same — the dead sign just as well.\"',
        },
        'portrait_cinder',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「那就先看看，签不成的代价你付不付得起。」',
          en: '\"Then first see whether you can afford the price of my not signing.\"',
        },
      ),
      line(
        'vaelor',
        'left',
        {
          zh: '「使徒交给我——不，别拦我。让我自己来收这一笔旧账。」',
          en: '\"Leave the Apostle to me — no, do not stop me. Let me settle this old debt myself.\"',
        },
      ),
    ],
  },

  bossOutro: {
    id: 'act23_boss_outro',
    act: 23,
    trigger: 'boss_outro',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '绯红使徒的躯体裂成无数道发光的缝，血火从他执刀的手里倒卷回祭坛。维洛尔长刀拄地，喘着粗气，终究没有倒下。',
          en: 'The Cinder Apostle\'s body splits along countless glowing seams, blood and fire drawing back into the altar from the hand that held the dagger. Vaelor leans on his blade, gasping, yet does not fall.',
        },
      },
      {
        kind: 'cg',
        cg: 'cg_act23_close',
        holdMs: 2600,
        kenBurns: 'out',
        ambientFx: 'rift',
      },
      line(
        'cinder',
        'center',
        {
          zh: '「……没关系。契约……还浮在那儿。签不签……只看你……自己的手……」',
          en: '\"...No matter. The contract... still floats. Whether it is signed... is only a question... of your own hand...\"',
        },
        'portrait_cinder',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '使徒散尽。祭坛上的漩涡却没熄，契约缓缓飘到你面前，纸页摊开，只空着落款一处。',
          en: 'The Apostle scatters. The altar\'s vortex does not die; the contract drifts before you, its page laid open, only the signature line left blank.',
        },
      },
      line(
        'vaelor',
        'left',
        {
          zh: '「……到你了。」维洛尔收刀入鞘，退到石阶下，「签，是你的路；不签，也是你的路。我只看你写，不替你写。」',
          en: '\"...Your turn.\" Vaelor sheathes his blade and retreats to the steps. \"Sign, and that is your road; decline, also your road. I will only watch you write. I will not write for you.\"',
        },
      ),
      line(
        'soot',
        'left',
        {
          zh: '（煤球走上石阶，在你脚边坐下，抬头望着那张契约，瞳孔缩成一线。）',
          en: '(Soot climbs the steps and sits at your feet, eyes narrowed to slits on the floating contract.)',
        },
        'portrait_cat',
      ),
    ],
  },

  outro: {
    id: 'act23_outro',
    act: 23,
    trigger: 'act_outro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act23_close', holdMs: 2400, kenBurns: 'in', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '漩涡在祭坛上缓缓暗下去。你伸出手——那只手，是你的。',
          en: 'The vortex dims slowly over the altar. You reach out — that hand is your own.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '【契约：签下，或撕毁——写下你的名字，或把匕首掷回漩涡】',
          en: '[The Contract: sign it or tear it — write your name, or throw the dagger back into the vortex]',
        },
        effect: 'flash',
      },
      { kind: 'fade', to: 'black', ms: 500 },
    ],
    choice: {
      prompt: { zh: '祭坛前，你如何落笔？', en: 'Before the altar, how do you sign?' },
      choices: [
        {
          id: 'sign',
          text: { zh: '签下名字——以灵魂的门缝，换深渊的力量', en: 'Sign your name — trade a crack in your soul for the Abyss\'s power' },
          set: { crimsonPact: true },
          outcome: {
            zh: '刀尖划破指尖，血落在落款处。契约卷起贴进你袖里，胸口像是多了一扇没关严的门。',
            en: 'The dagger\'s tip nicks your finger and blood falls on the line. The contract rolls itself into your sleeve; in your chest is a door not quite shut.',
          },
        },
        {
          id: 'refuse',
          text: { zh: '把黑曜匕首掷回漩涡——撕毁契约', en: 'Throw the obsidian dagger back into the vortex — tear the contract up' },
          set: { crimsonPact: false },
          outcome: {
            zh: '匕首落进漩涡的一瞬，祭坛从正中裂开，契约碎成纸屑。维洛尔在你身后极轻地呼出一口气。',
            en: 'The instant the dagger drops into the vortex the altar splits from its center and the contract bursts to shreds. Behind you Vaelor lets out a very quiet breath.',
          },
        },
        {
          id: 'snatch',
          text: { zh: '拒绝落笔，却在祭坛碎裂前强夺一份契约残页', en: 'Refuse to sign, yet snatch a torn fragment before the altar shatters' },
          set: { crimsonPact: false, clue_act23_contract_fragment: true },
          outcome: {
            zh: '你把残页塞进怀里，纸边烫得厉害。祭坛塌了——留着它，或许用得上，也或许会招来什么人。',
            en: 'You stuff the fragment into your coat; its edge burns hot. The altar collapses — keeping it may prove useful, or may draw someone to you.',
          },
        },
      ],
    },
    next: 'act24_intro',
  },
};
