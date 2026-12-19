import type { LocalizedText } from '../types';
import type { ActBundle, CutsceneBeat } from './types';

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  echo: { zh: '村民残响', en: 'Echo of the Village' },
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

export const ACT04: ActBundle = {
  act: 4,
  volume: 'catacombs',
  title: { zh: '屠村旧账', en: 'Village Reckoning' },
  boss: { id: 'boss_act04_rin', name: N.rin, kind: 'mid' },

  intro: {
    id: 'act04_intro',
    act: 4,
    trigger: 'act_intro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'cg',
        cg: 'cg_act04_open',
        holdMs: 2800,
        kenBurns: 'in',
        ambientFx: 'snow',
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '石墓的岩壁在这里裂开一道缝，透出地面上的雪光。缝里映着一座被烧成白地的北境村庄。',
          en: 'Here the crypt rock splits, letting in snowlight. Through the crack lies a northern village burned to pale ground.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '断墙下钉着一面道廷净化骑士团的净袍徽记。徽记旁是焦黑的抓痕——不是火烧的，是刀。',
          en: 'Nailed to a broken wall hangs the Purifier crest of the Synod. Beside it, scorched black claw-marks — not from fire, but from blades.',
        },
      },
      line(
        'echo',
        'left',
        {
          zh: '「别开门……我们是守墓骑士团！我们不是——」',
          en: '"Don\'t open the gate... We are the Wardens! We are not—"',
        },
        'portrait_npc_vigil',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '声音从焦木里渗出来，一遍又一遍。那是三年前那一夜的回响。',
          en: 'The voice seeps from charred timber, again and again. It is the echo of that night three years ago.',
        },
      },
      line(
        'ash',
        'right',
        {
          zh: '「他们穿着净化骑士的甲，喊着守墓骑士的名字，杀光了整座村子。」',
          en: '"They wore Purifier armor, shouted the Wardens\' name, and killed the whole village."',
        },
      ),
      line(
        'soot',
        'left',
        {
          zh: '（煤球从废墟里叼出半枚烧变形的净袍扣，放在你脚边。）',
          en: '(Soot drags a half-melted Purifier clasp from the rubble and sets it at your feet.)',
        },
        'portrait_cat',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '雪地上传来整齐的脚步声。有人还守在这处旧案现场。',
          en: 'Measured footsteps crunch on the snow. Someone still keeps this crime scene.',
        },
      },
      { kind: 'fade', to: 'black', ms: 450 },
    ],
  },

  events: [
    {
      id: 'act04_ev01',
      act: 4,
      title: { zh: '焦黑的村口', en: 'The Burnt Village Gate' },
      lines: [
        {
          zh: '村口的木栅栏早烧成了炭，一根根立着，像一排被烤焦的肋骨。灰烬里半埋着一块门牌，村名被刀刮得只剩两个偏旁。',
          en: 'The palisade at the village gate has burned to charcoal, one upright at a time, like a row of scorched ribs. Half-buried in the ash lies a name-board, the village name scratched down to two radicals.',
        },
        {
          zh: '门牌背面贴着一张药铺的赊账单，最后一笔日期停在惨案发生后第三天——比那张「通缉令」早了整整一周。',
          en: 'On its back, a poor-clinic ledger line stops three days after the massacre — a week before the "wanted notice."',
        },
        {
          zh: '你算了一算：通缉令是事后补发的。可你的名字在惨案之前就已经写在了纸上——那场屠杀，从一开始就有人安排好要记在你名下。',
          en: 'You do the arithmetic: the notice was issued after. But your name was on paper before the village burned — the massacre was arranged to be recorded against you from the start.',
        },
        {
          zh: '（煤球在灰里刨出一小块焦黑的东西，叼到你脚边：一片道廷腰牌的碎角，被火烧卷了边。）',
          en: '(Soot digs something out of the ash and drops it at your feet: a broken corner of a Synod waist-tab, its edge curled by fire.)',
        },
        {
          zh: '村子不大，屋子只有十几间。你从村口往里看，每一间屋子的门都朝着同一边开着——像所有人在同一刻，被赶向同一个方向。',
          en: 'The village is small, a dozen houses at most. Looking in from the gate, every door opens the same way — as if everyone was driven, in the same moment, in the same direction.',
        },
      ],
      choices: [
        {
          id: 'keep',
          text: { zh: '把门牌收进包里当证据', en: 'Pocket the name-board as evidence' },
          outcome: {
            zh: '日期对不上。通缉令是在惨案之后才补发的——有人提前写好了罪名。腰牌碎角上还能认出半个番号：第三队。',
            en: 'The dates do not match. The notice was issued after the massacre — someone had already written the charge. Half a unit number is still legible on the tab: Third Team.',
          },
          effect: 'clue',
          set: { clue_act04_ledger: true, clue_chain_murder_warrant: true },
        },
        {
          id: 'warm',
          text: { zh: '在村口升起一小堆火', en: 'Light a small fire at the gate' },
          outcome: {
            zh: '火光照暖了冻僵的手指，也把废墟里的影子照得柔和了一些。煤球在火边坐下，看了很久。',
            en: 'Warmth returns to your stiff fingers, and the shadows in the ruin soften. Soot sits down by the fire and stays a long while.',
          },
          effect: 'heal-small',
          set: { clue_chain_mercy_echo: true },
        },
        {
          id: 'search',
          text: { zh: '翻找村口倒塌的货栈', en: 'Search the collapsed storehouse by the gate' },
          outcome: {
            zh: '货栈底下还有几枚没被搜走的钱币和一瓶封好的能量药剂。药剂的封蜡是红的——不是道廷的红。',
            en: 'Under the storehouse lie a few unplundered coins and a sealed energy vial. The wax on it is red — but not the red of the Synod.',
          },
          effect: 'energy-small',
        },
      ],
    },
    {
      id: 'act04_ev02',
      act: 4,
      title: { zh: '残响证词', en: 'Echo of Testimony' },
      lines: [
        {
          zh: '一面没倒的焦墙里，残响断断续续地重复着：一个孩子在哭，一个低沉的声音在数数。',
          en: 'In one unburnt wall the echo loops: a child crying, a low voice counting.',
        },
        {
          zh: '数到「九」的时候，一个穿净袍的身影走进火光，声音忽然停了——像被人从背后掐住了喉咙。',
          en: 'At "nine", a figure in white robes walks into the firelight, and the sound stops short — as if a hand closed around a throat from behind.',
        },
        {
          zh: '那声音又挤出最后一个词：「凛」。然后整面墙安静下来，只剩风穿过焦梁的呜咽。',
          en: 'The voice forces out one last word: "Rin." Then the wall goes quiet, and only the wind in the burnt beams remains.',
        },
        {
          zh: '（煤球朝着那面墙炸起毛，低吼。它一向不怕死，但这一次的低吼里有点发抖。）',
          en: '(Soot bristles at the wall and growls low. It fears nothing living — but this growl has a tremor in it.)',
        },
        {
          zh: '你想起告示上那行炭笔小字：「往铁墓去」。写下它的人，是不是也听见过这面墙里的证词？',
          en: 'You remember the charcoal line on the notice: "Go to the Iron Crypt." Did whoever wrote it hear this wall testify too?',
        },
      ],
      choices: [
        {
          id: 'listen',
          text: { zh: '贴墙听完那段证词', en: 'Press your ear to the wall and listen to the end' },
          outcome: {
            zh: '你听清了那个声音念的最后一句：「净化令第九号，执行完毕。」然后是一声很轻的、像是有人松了口气的「凛」。',
            en: 'You catch the last words the voice spoke: "Purge Order No. 9. Executed." Then a very quiet "Rin," spoken like a weight set down.',
          },
          effect: 'clue',
          set: { clue_act04_testimony: true, clue_chain_murder_warrant: true },
        },
        {
          id: 'comfort',
          text: { zh: '对着墙轻声说：「我听见了。」', en: 'Whisper to the wall: "I hear you."' },
          outcome: {
            zh: '残响像被人轻轻安抚，慢慢低了下去。煤球把脑袋靠在你手背上，喉咙里的低吼停了。',
            en: 'The echo quiets as if soothed. Soot rests its head on the back of your hand, and the growl stops.',
          },
          effect: 'buff-shield',
          set: { clue_chain_mercy_echo: true },
        },
        {
          id: 'break',
          text: { zh: '一拳砸裂焦墙', en: 'Drive your fist through the wall' },
          outcome: {
            zh: '焦墙塌了。怒火烧得你手背发烫，也惊动了废墟里的东西——它们从灰里站起来，认得那声「凛」。',
            en: 'The wall collapses. Rage burns hot on your knuckles, and something in the ruins stirs — it rises from the ash and it knows that name.',
          },
          effect: 'ambush',
        },
      ],
    },
    {
      id: 'act04_ev03',
      act: 4,
      title: { zh: '净袍行囊', en: 'The Purifier\'s Pack' },
      lines: [
        {
          zh: '雪地里半埋着一个烧焦的净袍行囊，主人早已不知去向。包口的扣子是从里面解开的——不是战死，是自己走的。',
          en: 'Half-buried in the snow lies a scorched Purifier pack, its owner long gone. The throat of the bag was untied from the inside — this was not a death in battle. It was a departure.',
        },
        {
          zh: '行囊里有一份卷边名册，几行名字被墨划去，旁边统一批注着「已净化」，笔迹却不是同一个人的。',
          en: 'Inside is a curled roster. Several names are struck through in ink, each marked "purified," though the hand that wrote them is not the same hand.',
        },
        {
          zh: '你把名册对着雪光举起来。最后一页的调令章下面有一行小字：「执行者代号凛，轮换三人。」——凛是一个代号，不是一个人。',
          en: 'You hold the roster up to the snowlight. Beneath the transfer seal on the last page, small: "Executor by the code-name Rin, rotated among three." Rin is a code name, not a man.',
        },
        {
          zh: '（煤球用爪子把名册往你手边推了推，像在催你看完，又像在催你收起来。）',
          en: '(Soot nudges the roster toward your hand with a paw, as if urging you to finish reading it, or to put it away.)',
        },
        {
          zh: '名册末尾夹着一片烧焦的火漆，红得发黑。它和通缉令背面的那片，是同一块。',
          en: 'A scorched scrap of wax is slipped into the end of the roster, red gone black. It is the same wax as the piece on the back of your warrant.',
        },
      ],
      choices: [
        {
          id: 'copy',
          text: { zh: '抄下名册上的番号与印记', en: 'Copy the roster\'s unit numbers and seals' },
          outcome: {
            zh: '名册末尾盖着道廷的调令章，日期正好是三年前。三个「凛」，三个不同的部队——你被写进了其中一张脸。',
            en: 'At the end is stamped a Synod transfer order, dated exactly three years ago. Three "Rin"s, three different units — and one of their faces is yours.',
          },
          effect: 'clue',
          set: { clue_act04_roster: true, clue_chain_murder_warrant: true },
        },
        {
          id: 'ammo',
          text: { zh: '搜走行囊里的补给', en: 'Take the supplies from the pack' },
          outcome: {
            zh: '几枚净袍专用的符文弹和一小袋金币，还带着火药味。行囊内衬缝着一枚断齿铜钥的碎片——和奥托那把一样。',
            en: 'Rune rounds made for Purifiers and a pouch of coins, still smelling of powder. Sewn into the lining is a fragment of a broken-tooth key — the same kind as Otto\'s.',
          },
          effect: 'buff-damage',
        },
        {
          id: 'burn',
          text: { zh: '把名册丢进雪水洼里', en: 'Toss the roster into a puddle' },
          outcome: {
            zh: '墨迹在冰水里化开。你记住了那几个被划掉的名字——也记住了那三个「凛」。名字可以烧，代号烧不掉。',
            en: 'The ink bleeds in the icy water. You remember the struck-through names, and the three "Rin"s. Names burn; code names do not.',
          },
          effect: 'none',
        },
      ],
    },
  ],

  bossIntro: {
    id: 'act04_boss_intro',
    act: 4,
    trigger: 'boss_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act04_open', holdMs: 1600, kenBurns: 'in', ambientFx: 'snow' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '雪幕里走出一个披白袍的人影。覆面的净袍下，只露出一双没有温度的眼睛。',
          en: 'A white-robed figure steps out of the snow. Behind the veil, only two cold eyes show.',
        },
        effect: 'flash',
      },
      line(
        'rin',
        'center',
        {
          zh: '「净化令第九号：北境屠村案，元凶灰烬，就地裁决。」',
          en: '"Purge Order No. 9: the Northern village massacre. Perpetrator, Ash. Sentence carried out on sight."',
        },
        'portrait_rin',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「那道命令上，签的是你们的名字。」',
          en: '"The names signed on that order were yours."',
        },
      ),
      line(
        'rin',
        'center',
        {
          zh: '「那就把你也凿成无名者。反正史书上，从不缺替罪的人。」',
          en: '"Then we shall chisel you nameless too. History never lacks scapegoats."',
        },
        'portrait_rin',
      ),
    ],
  },

  bossOutro: {
    id: 'act04_boss_outro',
    act: 4,
    trigger: 'boss_outro',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '裁决刃落进雪里。凛跪倒在地，净袍的兜帽滑落，露出一张比想象中年轻得多的脸。',
          en: 'The judgment blade falls into the snow. Rin drops to her knees; the veil slips, revealing a face far younger than expected.',
        },
      },
      line(
        'rin',
        'center',
        {
          zh: '「……你只是被挑中的替罪羊。真正的命令……来自圣座。」',
          en: '"...You were only the chosen scapegoat. The true order... came from the High Seat."',
        },
        'portrait_rin',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「为什么连自己人也杀？」',
          en: '"Why kill your own as well?"',
        },
      ),
      line(
        'rin',
        'center',
        {
          zh: '「清理……目击者……道廷早就知道那扇门……会开。」',
          en: '"Clean up... witnesses... The Synod already knew that gate... would open."',
        },
        'portrait_rin',
      ),
      {
        kind: 'cg',
        cg: 'cg_act04_close',
        holdMs: 2400,
        kenBurns: 'out',
        ambientFx: 'snow',
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '你从凛的胸前撕下那张通缉令。纸页在雪风里碎成两半，露出底下另一张名单——净化骑士团的前哨在铁墓里。',
          en: 'You tear the wanted notice from Rin\'s breast. It splits in the snow wind, revealing another list beneath — the Purifier vanguard\'s outpost inside the Crypt.',
        },
        effect: 'flash',
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球叼起名单一角，喉咙里发出威胁的低鸣。）',
          en: '(Soot takes the corner of the list in its teeth and growls a threat.)',
        },
        'portrait_cat',
      ),
    ],
  },

  outro: {
    id: 'act04_outro',
    act: 4,
    trigger: 'act_outro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'cg',
        cg: 'cg_act04_close',
        holdMs: 2400,
        kenBurns: 'in',
        ambientFx: 'snow',
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '雪停了。焦黑的村庄在晨光里安静得像一张没写完的状纸。',
          en: 'The snow stops. In dawn light the burnt village lies quiet as an unfinished indictment.',
        },
      },
      line(
        'ash',
        'right',
        {
          zh: '「净化骑士团的前哨就在铁墓里……他们还带走了一个姓凯伦的逃兵。」',
          en: '"The Purifier outpost is inside the Crypt... and they took a deserter named Kaelen."',
        },
      ),
      line(
        'soot',
        'left',
        {
          zh: '（煤球用尾巴扫了扫你的靴子，朝长廊的另一头走去。）',
          en: '(Soot sweeps your boot with its tail, then pads toward the far end of the gallery.)',
        },
        'portrait_cat',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '净化旗在前方猎猎作响。前哨的火光，已经映红了石墙。',
          en: 'A Purifier banner snaps ahead. The outpost\'s firelight already stains the stone walls red.',
        },
      },
      { kind: 'fade', to: 'black', ms: 500 },
    ],
    next: 'act05_intro',
  },
};
