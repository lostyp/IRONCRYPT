/**
 * IRONCRYPT — 30-act campaign ENDINGS + Act 30 epilogue scripts (Batch 6).
 *
 * Ending selection is NOT hard-coded here: work1's `resolveEnding(flags)`
 * picks one of the four `endingId`s (`abyss → hero → tragic → redemption`)
 * after Act 29, then plays the matching `ending_*` script (CG reused from
 * `cg_ending_{hero,tragic,redemption,abyss}`) and records `seenEndings`.
 * Epilogue scripts are the two Act 30 after-credits ("走遍铁墓向所有人告别"
 * and "新誓约 / NG+ / Boss Rush 3 档入口").
 *
 * Contract mirrors `acts/types.ts` (ActScript beats) with a fixed `endingId`.
 */

import type { LocalizedText } from '../types';
import type { CutsceneBeat } from './types';

export interface EndingScript {
  /** Docs §9 table ids: ending_hero / ending_tragic / ending_redemption / ending_abyss */
  id: string;
  endingId: 'hero' | 'tragic' | 'redemption' | 'abyss';
  trigger: 'ending';
  presentation: 'cinematic';
  once: boolean;
  skippable: boolean;
  beats: CutsceneBeat[];
}

export interface EpilogueScript {
  id: string;
  trigger: 'epilogue';
  presentation: 'letterbox_banner';
  once: boolean;
  skippable: boolean;
  beats: CutsceneBeat[];
}

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  aria: { zh: '艾莉娅', en: 'Aria' },
  darian: { zh: '达里安的残影', en: 'Darian\'s Shade' },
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

export const ENDING_SCRIPTS: EndingScript[] = [
  {
    id: 'ending_hero',
    endingId: 'hero',
    trigger: 'ending',
    presentation: 'cinematic',
    once: false,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_ending_hero', holdMs: 3200, kenBurns: 'in', ambientFx: 'embers' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '结局 · 英雄。两界交汇点的裂隙缓缓合拢。你握着信标走出黑曜堡，身边是救出的艾莉娅，和一路没离开过你的煤球。',
          en: 'Ending · The Hero. The rift at the convergence slowly seals. You walk out of the Citadel with the Beacon in hand, Aria at your side, and Soot, who never once left you.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '六片旧史拼成的真相被贴在了每一座城的城门上：道廷的福音、米兰达的共治、三千年来的每一次「不得开门」。',
          en: 'The truth pieced together from six fragments of old history is posted on every city gate: the Synod\'s gospel, Miranda\'s co-rule, every \"do not open the gate\" of three thousand years.',
        },
        effect: 'flash',
      },
      line(
        'aria',
        'left',
        {
          zh: '「父亲若看见这一天……他一定会说：这丫头，总算有人替她开门了。」',
          en: '\"If Father could see this day... he would say: so someone finally opened the gate for this girl.\"',
        },
        'portrait_aria',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '三年后，守墓骑士团重新立起了旗帜。人们推举新团长时，喊的是你的名字——灰烬。',
          en: 'Three years later the Wardens raise their banner again. When they name the new captain, it is your name they call — Ash.',
        },
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球蹲在新团长的肩头，尾巴扫过旗角，金色的眼睛眯成两道月牙。）',
          en: '(Soot perches on the new captain\'s shoulder, tail brushing the banner\'s edge, golden eyes curved into crescents.)',
        },
        'portrait_cat',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '「深渊信标再次沉睡在人间某个角落。这一次，它有了真正的守护者——而铁墓的门，终于由记得里面有什么的人来开。」',
          en: '\"The Beacon sleeps once more in a hidden corner of the world. This time it has a true guardian — and the crypt\'s gate is at last opened by one who remembers what lies within.\"',
        },
        effect: 'flash',
      },
    ],
  },
  {
    id: 'ending_tragic',
    endingId: 'tragic',
    trigger: 'ending',
    presentation: 'cinematic',
    once: false,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_ending_tragic', holdMs: 3200, kenBurns: 'in', ambientFx: 'snow' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '结局 · 悲剧。米兰达死了。但道廷的阴谋只被撕开了一角，剩下的一半仍埋在烧尽的卷宗里。你成了帝国通缉令上永远抹不去的名字。',
          en: 'Ending · The Tragic. Miranda is dead. Yet the Synod\'s plot was only half torn open; the rest still lies buried in burnt dossiers. Your name stays on the imperial wanted lists forever.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '你带着信标流亡北境。深渊暂时沉睡，没有人知道下一次裂缝何时打开。',
          en: 'You flee north with the Beacon. The Abyss sleeps for now; no one knows when the next crack will open.',
        },
      },
      line(
        'ash',
        'right',
        {
          zh: '「他们可以接着说我是叛徒。可只要门还关着，我就还没输完。」',
          en: '\"They may go on calling me a traitor. While the gate stays shut, I have not lost everything.\"',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '「深渊没有消失。它只是睡着了。而那个带着信标流浪的佣兵，或许是它最后的希望——也或许是它最后的威胁。」',
          en: '\"The Abyss did not vanish. It only sleeps. The mercenary who wanders with its Beacon may be its last hope — or its last threat.\"',
        },
        effect: 'flash',
      },
    ],
  },
  {
    id: 'ending_redemption',
    endingId: 'redemption',
    trigger: 'ending',
    presentation: 'cinematic',
    once: false,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_ending_redemption', holdMs: 3200, kenBurns: 'in', ambientFx: 'snow' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '结局 · 救赎。信标留在封印之间。你没有拿走它——你接住了它的重，把它一寸寸按回了基座。',
          en: 'Ending · Redemption. The Beacon stays in the seal chamber. You did not take it — you took its weight, and pressed it back into the plinth inch by inch.',
        },
      },
      line(
        'darian',
        'center',
        {
          zh: '「……够了，孩子。剩下的，是我该守的那一份。」',
          en: '\"...Enough, child. What remains is the share I was meant to guard.\"',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '达里安的残影在最后时刻赶到，以自己的灵魂稳住了逸散的封印。裂隙缓缓闭合，皇陵入口立起一座空冢。',
          en: 'Darian\'s shade arrives at the last moment and steadies the leaking seal with its own soul. The rift closes slowly; an empty tomb rises at the crypt\'s gate.',
        },
        effect: 'flash',
      },
      line(
        'aria',
        'left',
        {
          zh: '「有些英雄不需要纪念碑。他们的名字，刻在活人的心里。」',
          en: '\"Some heroes need no monument. Their names are carved in the hearts of the living.\"',
        },
        'portrait_aria',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '三年后，帝国否认道廷曾经存在。没有人知道真相，也没有人感谢你。但铁墓的入口前，有人悄悄放上了一束没留名字的花。',
          en: 'Three years later the Empire denies the Synod ever existed. No one knows the truth, and no one thanks you. Yet at the crypt\'s entrance someone quietly lays a bundle of flowers with no name attached.',
        },
      },
    ],
  },
  {
    id: 'ending_abyss',
    endingId: 'abyss',
    trigger: 'ending',
    presentation: 'cinematic',
    once: false,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_ending_abyss', holdMs: 3200, kenBurns: 'in', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '隐藏结局 · 深渊。你握着信标，站在塌陷的两界交汇点正中。你忽然明白——它从来不只是用来封印的。',
          en: 'Hidden Ending · The Abyss. You stand at the collapsing convergence, the Beacon in your hand. You understand at last: it was never only meant to seal.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '深渊回响在你身后低下头。绯红的契约在骨头上发亮，像一扇终于被认出来的门。深渊没有消失——它找到了新的主人。',
          en: 'The Abyss Echo bows its head behind you. The crimson pact glows on your bones like a door finally recognized. The Abyss did not vanish — it found a new master.',
        },
        effect: 'flash',
      },
      line(
        'soot',
        'left',
        {
          zh: '「……灰烬。门开着呢。」',
          en: '\"...Ash. The gate is open.\"',
        },
        'portrait_cat',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '你低下头。煤球伏在你脚边，金色的眼睛在黑暗里一眨不眨，口里吐出的是人的声音。从今夜起，两界之间再无边界。',
          en: 'You look down. Soot crouches at your feet, golden eyes unblinking in the dark, and what comes from its mouth is a human voice. From tonight, there is no border between worlds.',
        },
      },
      line(
        'ash',
        'right',
        {
          zh: '「那就让新来的客人，先学会叫一声『煤球』。」',
          en: '\"Then let the new guests first learn to call you Soot.\"',
        },
      ),
    ],
  },
];

export const EPILOGUE_SCRIPTS: EpilogueScript[] = [
  {
    id: 'epilogue_act30_farewell',
    trigger: 'epilogue',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act30_close', holdMs: 2200, kenBurns: 'in', ambientFx: 'embers' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '铁墓的新晨。你从最底层一路走上圣所，每一步都有灯亮起来。守夜人的灯台、铸坊的余温、骑士团大厅的五百个名字。',
          en: 'New dawn in the crypt. You climb from the lowest floor to the Sanctuary, a lamp kindling at every step. The Vigil\'s lamp-stand, the Forge\'s lingering warmth, five hundred names in the Knights\' Hall.',
        },
      },
      line(
        'aria',
        'left',
        {
          zh: '「去吧，跟每个人都说一声。我在这儿等你回来。」',
          en: '\"Go on, say a word to everyone. I will wait here for you to come back.\"',
        },
        'portrait_aria',
      ),
      line(
        'soot',
        'left',
        {
          zh: '（煤球跑在前面，走几步就回头等你一回。它认得每一个门口。）',
          en: '(Soot runs ahead, looking back for you every few steps. It knows every doorway.)',
        },
        'portrait_cat',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '你走遍了铁墓。该说再见的人，一个不落。太阳升到圣所穹顶的时候，你回到门口，煤球跳上你的肩头。',
          en: 'You walk the whole crypt. Everyone to whom a farewell was owed — not one missed. When the sun reaches the Sanctuary\'s dome you return to the door, and Soot leaps to your shoulder.',
        },
        effect: 'flash',
      },
    ],
  },
  {
    id: 'epilogue_act30_new_oath',
    trigger: 'epilogue',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_prologue_beacon', holdMs: 2200, kenBurns: 'in', ambientFx: 'embers' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '【新誓约：誓约 0–5 上限解锁至新的层级；隐藏皮肤与 NG+ 开启；终章试炼 = Boss Rush 3 档（三连 / 五连 / 全 Boss+隐藏）】',
          en: '[New Oath: the oath 0–5 cap opens to a new tier; hidden skins and NG+ unlock; Final Trial = Boss Rush tiers 1–3 (triple / quintuple / all bosses + hidden)]',
        },
        effect: 'flash',
      },
      line(
        'keeper',
        'left',
        {
          zh: '「门关了，路却还长。新誓约是给愿意再走一遍的人立的——这一次，你们知道门后面有什么了。」',
          en: '\"The gate is shut, yet the road is long. The new oath is for those willing to walk again — this time you know what lies behind the door.\"',
        },
      ),
      line(
        'ash',
        'right',
        {
          zh: '「那就再走一遍。铁墓的灯，够我们走很久了。」',
          en: '\"Then we walk it once more. The crypt\'s lamps will light us a long way yet.\"',
        },
      ),
      line(
        'soot',
        'left',
        {
          zh: '（煤球在新誓约的石板上按了个爪印，端端正正坐在旁边。）',
          en: '(Soot presses a paw print onto the new oath-slab and sits square beside it.)',
        },
        'portrait_cat',
      ),
    ],
  },
];

/** Data-integrity checks for endings + epilogues (authoring CI). */
export function validateEndingScripts(): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const endings = new Set<string>();
  for (const s of ENDING_SCRIPTS) {
    if (ids.has(s.id)) errors.push(`duplicate script id ${s.id}`);
    ids.add(s.id);
    if (endings.has(s.endingId)) errors.push(`duplicate endingId ${s.endingId}`);
    endings.add(s.endingId);
    if (!s.beats.some((b) => b.kind === 'cg')) errors.push(`${s.id}: must contain ≥1 cg beat`);
    for (const b of s.beats) {
      if (b.kind === 'line' && (!b.text.zh || !b.text.en)) errors.push(`${s.id}: line missing zh/en`);
      if (b.kind === 'cg' && !b.cg) errors.push(`${s.id}: empty cg key`);
    }
  }
  for (const want of ['hero', 'tragic', 'redemption', 'abyss']) {
    if (!endings.has(want)) errors.push(`missing endingId ${want}`);
  }
  for (const s of EPILOGUE_SCRIPTS) {
    if (ids.has(s.id)) errors.push(`duplicate script id ${s.id}`);
    ids.add(s.id);
    if (!s.beats.some((b) => b.kind === 'cg')) errors.push(`${s.id}: must contain ≥1 cg beat`);
    for (const b of s.beats) {
      if (b.kind === 'line' && (!b.text.zh || !b.text.en)) errors.push(`${s.id}: line missing zh/en`);
      if (b.kind === 'cg' && !b.cg) errors.push(`${s.id}: empty cg key`);
    }
  }
  return errors;
}
