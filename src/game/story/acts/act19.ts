import type { LocalizedText } from '../types';
import type { ActBundle, CutsceneBeat } from './types';

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  yurian: { zh: '冰霜大巫妖·尤里安残魂', en: 'Cryo Archlich, Yurian\'s Remnant' },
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

export const ACT19: ActBundle = {
  act: 19,
  volume: 'frost',
  title: { zh: '冰霜大巫妖', en: 'Cryo Archlich' },
  boss: { id: 'boss_archlich', name: N.yurian, kind: 'large' },

  intro: {
    id: 'act19_intro',
    act: 19,
    trigger: 'act_intro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_boss_archlich', holdMs: 2800, kenBurns: 'in', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '初代陵寝的正中，悬着一具冰棺。棺中的老人睁着眼，法杖上凝着三千年的霜。',
          en: 'At the heart of the first tomb hangs an ice coffin. The old man within has his eyes open; frost of three thousand years crusts his staff.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '那不是刚才在祭魂阶梯上与你说话的人。那是他被执念留在原地的另一半。',
          en: 'That is not the one who spoke with you on the Soul-Offering Steps. That is the other half of him, held in place by obsession.',
        },
      },
      line(
        'yurian',
        'center',
        {
          zh: '「你来了。……也好。我守了三千年，火没有熄，人也走不出去。」',
          en: '"You came. ...Good. I have kept watch three thousand years. The fire never died, and neither could anyone leave."',
        },
        'portrait_archlich',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「你不是要守门。你是怕有人再来抢它。」',
          en: '"You are not guarding a gate. You are afraid someone will come to take it again."',
        },
      ),
      line(
        'yurian',
        'center',
        {
          zh: '「……怕。三千年了，我最怕的就是这两个字：白死。」',
          en: '"...Afraid. Three thousand years, and what I feared most was two words: died for nothing."',
        },
        'portrait_archlich',
      ),
      { kind: 'fade', to: 'black', ms: 450 },
    ],
  },

  events: [
    {
      id: 'act19_ev01',
      act: 19,
      title: { zh: '空棺与旧名', en: 'The Empty Coffin and an Old Name' },
      lines: [
        {
          zh: '陵寝两侧摆着许多空棺，棺盖全开，里面没有人，只有一叠叠写满字的竹简。',
          en: 'Empty coffins line both sides of the tomb, lids thrown back, holding no bodies — only stacks of inscribed slips.',
        },
        {
          zh: '最上面一张写着：「若我醒来时成了霜，请把火交给来的人，不必叫醒我。」',
          en: 'The top slip reads: "If I wake as frost, hand the fire to whoever comes. Do not wake me."',
        },
      ],
      choices: [
        {
          id: 'read',
          text: { zh: '把那张竹简收进怀里', en: 'Tuck the slip into your coat' },
          outcome: {
            zh: '竹简很轻，字迹却刻得极深。像是有人一边写，一边在跟谁赌气。',
            en: 'The slip is light, yet the scratches run deep — as if written in a stubborn wager with someone.',
          },
          effect: 'clue',
          set: { clue_act19_slip: true },
        },
        {
          id: 'bless',
          text: { zh: '替空棺们把棺盖一份份合上', en: 'Close each empty coffin, one by one' },
          outcome: {
            zh: '棺盖合上的声音一阵接一阵。你听见陵寝深处，有人长长地舒了口气。',
            en: 'Lid after lid closes with a soft sound. Deep in the tomb, you hear a long exhale.',
          },
          effect: 'buff-shield',
        },
        {
          id: 'loot',
          text: { zh: '翻检空棺里的随葬旧物', en: 'Look through the grave-goods in the empty coffins' },
          outcome: {
            zh: '几枚未锈的旧币，和一小瓶封得极好的灯油。',
            en: 'A few old coins without rust, and a vial of lamp-oil sealed very well.',
          },
          effect: 'gold-small',
        },
      ],
    },
    {
      id: 'act19_ev02',
      act: 19,
      title: { zh: '黎明之火的位置', en: 'Where the Dawnfire Sits' },
      lines: [
        {
          zh: '陵寝最深处的石台上，放着真正的黎明之火：它不烫手，像一团被托在炉台上的初升太阳。',
          en: 'On the dais at the tomb\'s heart rests the true Dawnfire: it does not burn, but sits like a rising sun cradled on the forge table.',
        },
        {
          zh: '石台边缘刻着一行小字：「拿走我的人，要记得把光还给别人。」',
          en: 'A small line rings the dais edge: "Whoever takes me, remember to give the light to another."',
        },
      ],
      choices: [
        {
          id: 'touch',
          text: { zh: '把手伸向黎明之火', en: 'Reach your hand toward the Dawnfire' },
          outcome: {
            zh: '火苗轻轻伏下来，贴着你的指背，像一只睡着的鸟。',
            en: 'The flame lowers gently against the back of your fingers, like a sleepy bird.',
          },
          effect: 'buff-damage',
        },
        {
          id: 'guard',
          text: { zh: '先站到石台前，把冰棺挡住', en: 'Step before the dais and shield the coffin from view' },
          outcome: {
            zh: '冰棺上的霜光被你的影子挡去一截。你听见身后有极轻的一声叹。',
            en: 'Your shadow blocks a hand\'s breadth of the coffin\'s frost-light. Behind you comes a very faint sigh.',
          },
          effect: 'buff-shield',
        },
        {
          id: 'rest',
          text: { zh: '在火光旁坐下歇息', en: 'Sit by the firelight and rest' },
          outcome: {
            zh: '三千年的冷，在这一刻松了手。',
            en: 'Three thousand years of cold let go for a moment.',
          },
          effect: 'heal-small',
        },
      ],
    },
  ],

  bossIntro: {
    id: 'act19_boss_intro',
    act: 19,
    trigger: 'boss_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_boss_archlich', holdMs: 1800, kenBurns: 'in', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '冰棺炸开。冰霜大巫妖从碎冰中升起，法杖点地的一瞬，整座陵寝的霜同时亮起。',
          en: 'The ice coffin bursts. The Cryo Archlich rises from the shards; the instant his staff strikes the floor, all the tomb\'s frost lights at once.',
        },
        effect: 'shake',
      },
      line(
        'yurian',
        'center',
        {
          zh: '「三千年了——我把最坏的路都替你们走过了。所以谁也别想再从我这里拿走这簇火！」',
          en: '"Three thousand years — I walked the worst road for you all. So no one takes this flame from me again!"',
        },
        'portrait_archlich',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「可你守着的火，是给人用的。不是给你一个人抱着取暖的。」',
          en: '"But the fire you guard was made for people to use. Not for you alone to hold for warmth."',
        },
      ),
      line(
        'yurian',
        'center',
        {
          zh: '「……那就来证明。用你自己的手，从我这儿接过去。」',
          en: '"...Then prove it. With your own hands, take it from me."',
        },
        'portrait_archlich',
      ),
    ],
  },

  bossOutro: {
    id: 'act19_boss_outro',
    act: 19,
    trigger: 'boss_outro',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '法杖断成三截。冰霜大巫妖的甲胄一片片剥落，露出底下那个瘦削的老人。',
          en: 'The staff snaps in three. Plate by plate the Cryo Archlich\'s armor falls away, revealing the thin old man beneath.',
        },
      },
      {
        kind: 'cg',
        cg: 'cg_act19_close',
        holdMs: 2800,
        kenBurns: 'out',
        ambientFx: 'rift',
      },
      line(
        'yurian',
        'center',
        {
          zh: '「……原来火……一直没熄。是我把自己冻在了它旁边，还以为……那就是守。」',
          en: '"...The fire never went out after all. I had frozen myself beside it... and thought that was guarding."',
        },
        'portrait_archlich',
      ),
      line(
        'yurian',
        'center',
        {
          zh: '「拿去吧。用它，别学我。」',
          en: '"Take it. Use it — and do not become me."',
        },
        'portrait_archlich',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '老人最后一次微笑。他的轮廓散成一点很轻的暖光，融进了石台上的黎明之火。',
          en: 'The old man smiles one last time. His outline scatters into a light warmth that settles into the Dawnfire on the dais.',
        },
        effect: 'flash',
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '黎明之火从石台上浮起，缓缓落进你的胸口。不烫，只有一种长久没有过的、踏实的暖。',
          en: 'The Dawnfire lifts from the dais and settles slowly into your chest. It does not burn — only a steadiness of warmth long unknown.',
        },
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球把脑袋埋进你的臂弯，喉咙里咕噜了一声，像是替谁松了一口气。）',
          en: '(Soot buries its head in the crook of your arm, a purr rolling in its throat, as if releasing a breath for someone.)',
        },
        'portrait_cat',
      ),
    ],
  },

  outro: {
    id: 'act19_outro',
    act: 19,
    trigger: 'act_outro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act19_close', holdMs: 2400, kenBurns: 'in', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '黎明之火认主。整座陵寝的霜在光里化作一层薄薄的水汽，石壁上，三千年前的名字一个个重新显出来。',
          en: 'The Dawnfire acknowledges its master. The tomb\'s frost lifts into pale vapor, and on the stone walls the names of three thousand years ago surface once more.',
        },
      },
      line(
        'yurian',
        'left',
        {
          zh: '「……对了。往外的栈道上，有人在等着点火。快去，别让那一线红烧到黑曜堡。」',
          en: '\"...One more thing. On the outer walkway, someone is waiting to light a fuse. Hurry — do not let that red thread reach the Obsidian Citadel.\"',
        },
        'portrait_archlich',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '【Act 20 导火之线 · 入口已开启】',
          en: '[Act 20 The Fuse — entry opened]',
        },
        effect: 'flash',
      },
      { kind: 'fade', to: 'black', ms: 500 },
    ],
    next: 'act20_intro',
  },

  hubAfter: {
    id: 'hub_after_act19',
    act: 19,
    trigger: 'hub_interlude',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_prologue_beacon', holdMs: 1800, kenBurns: 'in', ambientFx: 'embers' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '你带着黎明之火回到圣所。整座圣所的霜在一瞬间化尽，火盆腾起金色的焰，铁砧自己响了三声。',
          en: 'You return to the Sanctuary with the Dawnfire. In one instant all its frost melts; the brazier leaps with a golden flame and the Anvil rings three times on its own.',
        },
      },
      line(
        'keeper',
        'left',
        {
          zh: '「三千年了，这儿头一回这么暖和。熔炉的权能全开了，猫之赐福也醒了——煤球，这回你可得自己挑主人了。」',
          en: '"Three thousand years, never once this warm in here. The Forge\'s full authority is open, and the Blessing of the Cat has woken — Soot, this time you must choose your own keeper."',
        },
        'portrait_npc_vigil',
      ),
      line(
        'soot',
        'left',
        {
          zh: '（煤球跳上铁砧，端端正正坐好，尾巴绕住前爪。）',
          en: '(Soot leaps onto the Anvil and sits up straight, tail wrapped around its forepaws.)',
        },
        'portrait_cat',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '【圣所 · 大幕间：熔炉（重铸权能）/ 猫之赐福全面解锁；信标重铸计划·真本已归档】',
          en: '[Sanctuary — major interlude: Forge (Reforging Authority) and Blessing of the Cat fully unlocked; Reforging Plan (True Copy) archived]',
        },
        effect: 'flash',
      },
      line(
        'ash',
        'right',
        {
          zh: '「尤里安说，往外的栈道上有人要点火。黑曜堡的天，快红了。」',
          en: '"Yurian said someone is lighting a fuse on the outer walkway. The sky over the Obsidian Citadel is turning red."',
        },
      ),
      line(
        'soot',
        'left',
        {
          zh: '（煤球的耳朵转向门外，毛尖被一阵从外环方向吹来的热风掀了一下。）',
          en: '(Soot\'s ears turn toward the door; the tips of its fur are lifted by a hot gust from the outer ring\'s direction.)',
        },
        'portrait_cat',
      ),
    ],
  },
};
