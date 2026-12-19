import type { LocalizedText } from '../types';
import type { ActBundle, CutsceneBeat } from './types';

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  vig: { zh: '守夜亡魂', en: 'Vigil Wraith' },
  shade: { zh: '凿名者·无名之影', en: 'The Nameless Shade' },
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

export const ACT03: ActBundle = {
  act: 3,
  volume: 'catacombs',
  title: { zh: '无名者墓穴', en: 'Tomb of the Unnamed' },
  boss: { id: 'boss_act03_shade', name: N.shade, kind: 'mid' },

  intro: {
    id: 'act03_intro',
    act: 3,
    trigger: 'act_intro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'cg',
        cg: 'cg_act03_open',
        holdMs: 2800,
        kenBurns: 'in',
        ambientFx: 'ash',
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '整片墓地的碑面都被凿平了。名字、生卒、墓志——一凿不剩。',
          en: 'Every gravestone in the field has been chiseled flat. Names, dates, epitaphs — not one stroke left.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '唯一一盏油灯照着最矮的那块碑，上面用新漆写着三个字：「无名者」。',
          en: 'A single oil lamp lights the shortest stone, freshly painted with one word: "UNNAMED".',
        },
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球弓起背，对着墓碑间的阴影嘶声低吼。）',
          en: '(Soot arches its back and hisses at the shadows between the stones.)',
        },
        'portrait_cat',
      ),
      line(
        'vig',
        'left',
        {
          zh: '「他们不是战死的。战死的人有战友收尸——他们是被人按在碑前，一个一个凿掉的。」',
          en: '"They did not die in battle. The fallen are buried by comrades — these were pinned before their stones and chiseled away, one by one."',
        },
        'portrait_npc_vigil',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「凿名字的人，以为这样就能把罪名也一起凿掉？」',
          en: '"Whoever chiseled the names thought the crime would be chiseled off with them?"',
        },
      ),
      line(
        'vig',
        'left',
        {
          zh: '「定罪的人不在这里。但替他们动手的……还守在这片碑林里。」',
          en: '"The ones who passed sentence are not here. But the one who held the chisel... still keeps this field."',
        },
        'portrait_npc_vigil',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '远处传来凿子敲击石头的轻响：叮，叮，叮。',
          en: 'Somewhere in the dark sounds the light tap of a chisel on stone: chink, chink, chink.',
        },
      },
      { kind: 'fade', to: 'black', ms: 450 },
    ],
  },

  events: [
    {
      id: 'act03_ev01',
      act: 3,
      title: { zh: '被凿去的碑文', en: 'The Chiseled Epitaph' },
      lines: [
        {
          zh: '一块墓碑的凿痕还很新。你把碎屑拨开，发现凿面下压着一枚没被凿掉的旧徽记——守墓骑士团的狼首。',
          en: 'One stone\'s chisel marks are still fresh. Brushing away the dust, you find an old sigil spared by the chisel — the Wardens\' wolf head.',
        },
        {
          zh: '碑座侧面还有一行小字，像是用指甲划的：「第五百个」。',
          en: 'On the side of the base, a tiny line scratched as if by fingernail: "The five hundredth."',
        },
      ],
      choices: [
        {
          id: 'read',
          text: { zh: '把徽记和字迹抄进随身笔记', en: 'Copy the sigil and words into your notes' },
          outcome: {
            zh: '你记下了「第五百个」——守墓骑士团名册的最后一页，或许就缺这个名字。',
            en: 'You note "the five hundredth" — the last page of the Warden roster may be missing exactly this name.',
          },
          effect: 'clue',
          set: { clue_act03_five_hundredth: true },
        },
        {
          id: 'pry',
          text: { zh: '撬下狼首徽记，握在手里', en: 'Pry off the wolf sigil and grip it' },
          outcome: {
            zh: '徽记棱角硌进掌心，一阵刺痛后，手竟稳了一些。',
            en: 'The sigil\'s edge bites your palm; after the sting, your hand steadies.',
          },
          effect: 'buff-damage',
        },
        {
          id: 'cover',
          text: { zh: '把碎屑重新掩回去，让它安息', en: 'Sweep the dust back over it and let it rest' },
          outcome: {
            zh: '石面重新归于平整。你听见极轻的一声叹息。',
            en: 'The stone is flat again. You hear the faintest sigh.',
          },
          effect: 'heal-small',
        },
      ],
    },
    {
      id: 'act03_ev02',
      act: 3,
      title: { zh: '油灯与守墓人', en: 'The Lamp and the Gravekeeper' },
      lines: [
        {
          zh: '油灯旁坐着一具早已风干的守墓人遗骸，双手仍护着灯罩，指骨被熏得焦黑。',
          en: 'Beside the lamp sits a long-dried gravekeeper, both hands still cupped around the chimney, finger bones scorched black.',
        },
        {
          zh: '灯油快尽了，可灯芯还在倔强地亮着。',
          en: 'The oil is nearly gone, yet the wick stubbornly burns on.',
        },
      ],
      choices: [
        {
          id: 'oil',
          text: { zh: '替他添满灯油', en: 'Refill the lamp for him' },
          outcome: {
            zh: '灯焰“噗”地窜高，照出墓穴深处一条没有被凿平的小径。',
            en: 'The flame leaps, revealing a path deeper in that the chisel never touched.',
          },
          effect: 'energy-small',
        },
        {
          id: 'search',
          text: { zh: '检查他腰间的钥匙串', en: 'Check the ring of keys at his belt' },
          outcome: {
            zh: '钥匙串上挂着半张卷边的悬赏令，背面用血写着：「道廷——净化令第九号」。',
            en: 'On the key ring hangs half a curled writ, written in blood on the back: "Synod — Purge Order No. 9".',
          },
          effect: 'clue',
          set: { clue_act03_purge_order: true },
        },
        {
          id: 'gold',
          text: { zh: '收走他脚边的香火钱', en: 'Take the offerings by his feet' },
          outcome: {
            zh: '几枚金币滚进掌心。煤球看了你一眼，没吭声。',
            en: 'A few coins roll into your palm. Soot watches you, saying nothing.',
          },
          effect: 'gold-small',
        },
      ],
    },
    {
      id: 'act03_ev03',
      act: 3,
      title: { zh: '无字棺', en: 'The Unmarked Coffin' },
      lines: [
        {
          zh: '墓穴尽头摆着一口没有合盖的石棺，里面空空荡荡，连一根头发都没留下。',
          en: 'At the far end of the crypt sits an open stone coffin, utterly empty — not a hair remains.',
        },
        {
          zh: '棺盖内侧密密麻麻刻满了同一句话：「我们不是叛徒。」',
          en: 'The inside of the lid is covered with one sentence, carved over and over: "We are not traitors."',
        },
      ],
      choices: [
        {
          id: 'light',
          text: { zh: '把油灯放在棺沿，读完那些字', en: 'Set the lamp on the rim and read them all' },
          outcome: {
            zh: '煤球安静地伏在棺旁。你胸口像压了一块凉透的石板。',
            en: 'Soot lies quietly beside the coffin. A cold slab seems to press on your chest.',
          },
          effect: 'buff-shield',
        },
        {
          id: 'ambush',
          text: { zh: '翻动棺底，看看有没有暗格', en: 'Feel under the coffin lid for a hidden recess' },
          outcome: {
            zh: '暗格弹开的一瞬，碑林间的阴影突然活了过来——它们不欢迎翻棺的人。',
            en: 'The moment the recess clicks open, shadows in the stones come alive — they do not welcome grave-robbers.',
          },
          effect: 'ambush',
        },
        {
          id: 'leave',
          text: { zh: '合上棺盖，转身离开', en: 'Close the lid and turn away' },
          outcome: {
            zh: '石盖落位的声音很轻，像是有人终于得以合眼。',
            en: 'The lid settles with a soft sound, as if someone can finally close their eyes.',
          },
          effect: 'none',
        },
      ],
    },
  ],

  bossIntro: {
    id: 'act03_boss_intro',
    act: 3,
    trigger: 'boss_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act03_open', holdMs: 1600, kenBurns: 'in', ambientFx: 'ash' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '碑影里站起一个没有面孔的人影，手里拖着一柄长凿。',
          en: 'A faceless figure rises from the shadow of the stones, dragging a long chisel behind it.',
        },
        effect: 'flash',
      },
      line(
        'shade',
        'center',
        {
          zh: '「没有名字，就没有罪。没有罪，就没人需要被记住。」',
          en: '"No name, no guilt. No guilt, no one needs to be remembered."',
        },
      ),
      line(
        'ash',
        'right',
        {
          zh: '「可名字是他们自己的。你没资格替他们凿掉。」',
          en: '"But the names were theirs. You had no right to chisel them away."',
        },
      ),
      line(
        'shade',
        'center',
        {
          zh: '「那你就把名字留下——让它陪你一起进土。」',
          en: '"Then leave your name here — let it go into the earth with you."',
        },
      ),
    ],
  },

  bossOutro: {
    id: 'act03_boss_outro',
    act: 3,
    trigger: 'boss_outro',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '长凿断成两截。无名之影僵在原地，脸上的空白慢慢裂开。',
          en: 'The chisel snaps in two. The Nameless Shade freezes, and the blankness of its face begins to crack.',
        },
      },
      line(
        'shade',
        'center',
        {
          zh: '「……是他们先要我们无名……我只是……替他们凿得干净些……」',
          en: '"...They wanted us nameless first... I only... chiseled it clean for them..."',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '碑林最深处，一块倒伏的石碑下露出半张卷边的通缉令。落款是道廷，旁边却盖着守墓骑士团的旧印。',
          en: 'Deep in the field, beneath a fallen stone, half a curled wanted notice shows itself. Its seal is the Synod\'s — beside it, the old mark of the Wardens.',
        },
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球用爪子把通缉令拨到你脚边。）',
          en: '(Soot nudges the notice to your feet with a paw.)',
        },
        'portrait_cat',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「F1……通缉令。原来在他们动手之前，就已经替屠村找好了名字。」',
          en: '"F1... the wanted notice. They had a name ready for the massacre long before they struck."',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '你的名字写在通缉令上。而真正该被通缉的人，正坐在道廷的高台上。',
          en: 'Your name is on that notice. The ones who should be wanted are sitting high in the Synod.',
        },
      },
    ],
  },

  outro: {
    id: 'act03_outro',
    act: 3,
    trigger: 'act_outro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'cg',
        cg: 'cg_act03_open',
        holdMs: 2400,
        kenBurns: 'out',
        ambientFx: 'ash',
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '无名者墓穴的尽头，一扇通往地下的旧门被油灯照出轮廓。',
          en: 'At the end of the Tomb of the Unnamed, the oil lamp picks out the outline of an old door leading down.',
        },
      },
      line(
        'vig',
        'left',
        {
          zh: '「门后是圣所的旧道。回那儿去吧——军需官在等你，档案台也该醒醒了。」',
          en: '"Behind it runs the old way to the Sanctuary. Go back — the Quartermaster waits, and the archive desk should wake."',
        },
        'portrait_npc_vigil',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '石阶向下延伸，带着旧纸与蜡封的气味。',
          en: 'Stone steps descend, carrying the smell of old paper and sealing wax.',
        },
      },
      { kind: 'fade', to: 'black', ms: 500 },
    ],
    next: 'hub_after_act03',
  },

  hubAfter: {
    id: 'hub_after_act03',
    act: 3,
    trigger: 'hub_interlude',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'cg',
        cg: 'cg_prologue_beacon',
        holdMs: 1800,
        kenBurns: 'in',
        ambientFx: 'mist',
      },
      line(
        'keeper',
        'left',
        {
          zh: '「你带回了一张通缉令……还有一身的旧灰。来，把东西放下，火盆还热着。」',
          en: '"You brought back a wanted notice... and a coat of old ash. Come, set it down. The brazier is still warm."',
        },
        'portrait_npc_vigil',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '圣所角落的档案台发出一声轻响。尘封的卷宗像被谁翻开了一页。',
          en: 'In the corner of the Sanctuary the archive desk clicks softly. A dust-sealed ledger seems to turn its own page.',
        },
        effect: 'flash',
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '【编年史与每日挑战已解锁】圣所入口的石碑上，浮现出今日的试炼刻纹。',
          en: '[Codex and Daily Challenge unlocked] On the sanctuary stone, today\'s trial marks glow to life.',
        },
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球跳上档案台，尾巴一扫，把一张旧羊皮纸拍到你面前。）',
          en: '(Soot leaps onto the desk and swats an old parchment toward you with its tail.)',
        },
        'portrait_cat',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「屠村……净化令第九号。下一步，去找签发这道命令的人。」',
          en: '"The massacre... Purge Order No. 9. Next, find whoever signed that order."',
        },
      ),
    ],
  },
};
