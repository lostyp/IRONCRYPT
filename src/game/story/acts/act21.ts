import type { LocalizedText } from '../types';
import type { ActBundle, CutsceneBeat } from './types';

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  orrin: { zh: '裁决者·奥瑞恩', en: 'Justicar Orrin' },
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

export const ACT21: ActBundle = {
  act: 21,
  volume: 'citadel',
  title: { zh: '黑曜堡外环', en: 'Obsidian Outer Ring' },
  boss: { id: 'boss_act21_orrin', name: N.orrin, kind: 'mid' },

  intro: {
    id: 'act21_intro',
    act: 21,
    trigger: 'act_intro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act21_open', holdMs: 2800, kenBurns: 'in', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '穿过深渊之门，黑曜堡的外环在红雾里铺开。曾经是圣城残骸的街巷，如今被一圈圈的符文石环缠满，像一道勒进石头里的咒印。',
          en: 'Beyond the abyss-gate, the Citadel\'s outer ring spreads through red mist. Streets that were once the ruins of the holy city are bound ring upon ring with rune-stones, like a curse cut into the rock.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '道廷已经把这座圣城的残骸变成了一座工坊——改写封印、重铸信标的工坊。石板下压着熔化又凝固的钟铜。',
          en: 'The Synod has turned the ruins of the holy city into a workshop — a workshop for rewriting the seal and reforging the Beacon. Below the flagstones lies bell-bronze, melted and set again.',
        },
        effect: 'flash',
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球贴着墙根走，忽然朝一座新立的符石竖起尾巴，喉咙里滚出一声低吼。）',
          en: '(Soot hugs the wall, then stops and raises its tail at a freshly set rune-stone, a low growl rolling in its throat.)',
        },
        'portrait_cat',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '一队净袍从街角转出来，为首的人摘下面罩，露出一张你认得的脸——净袍百夫长·凛。',
          en: 'A column of white robes rounds the corner. Its leader lifts her veil, revealing a face you know — Warden-Captain Rin.',
        },
      },
      line(
        'rin',
        'center',
        {
          zh: '「你竟真追到了这里。外环的符阵已归裁决者奥瑞恩统辖——外乡人，退回去，还来得及。」',
          en: '\"So you truly followed us here. The outer rune-rings answer to Justicar Orrin now — outsider, turn back while you still can.\"',
        },
        'portrait_rin',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「我追的不是你们。是你们一路推平的东西。」',
          en: '\"I did not follow you. I followed what you have been flattening all the way.\"',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '凛沉默了一瞬，退进队尾的阴影里。街巷尽头，一道黑曜石盾的光横在了路心。',
          en: 'Rin is silent a moment, then steps back into the shadow of her column. At the street\'s end, a slab of black obsidian shield light bars the way.',
        },
        effect: 'fade',
      },
      { kind: 'fade', to: 'black', ms: 450 },
    ],
  },

  events: [
    {
      id: 'act21_ev01',
      act: 21,
      title: { zh: '符环仪场', en: 'The Rune-Ring Rite-Ground' },
      lines: [
        {
          zh: '外环正中的广场被凿成了圆形仪场：十二环符文石盘一圈套一圈，每环都刻着「改写」二字，只是越往外，字迹越旧。',
          en: 'The plaza at the outer ring\'s center is chiselled into a circular rite-ground: twelve rings of rune-stones, each carved with \"rewrite\", the script older the further out it lies.',
        },
        {
          zh: '最里环的一枚石盘还在发烫，可它刻的字被谁用刀刮花了，刮痕下面，隐约能看出另一个字：「补」。',
          en: 'A stone of the innermost ring still gives off heat, but the word on it is scratched out. Beneath the scratches a different character faintly shows: \"mend\".',
        },
      ],
      choices: [
        {
          id: 'rub',
          text: { zh: '用炭笔拓下刮花处的旧字', en: 'Take a charcoal rubbing of the scratched word' },
          outcome: {
            zh: '拓片上浮出三个字：「补、镇、守」——道廷是在旧仪场上盖了一层新仪场。',
            en: 'Three characters rise on the rubbing: mend, hold, guard — the Synod laid a new rite-ground over an old one.',
          },
          effect: 'clue',
          set: { clue_act21_old_rite: true },
        },
        {
          id: 'break',
          text: { zh: '踩断最外环的一枚符石', en: 'Stomp and break a rune-stone on the outermost ring' },
          outcome: {
            zh: '符石裂成两半，红光暗下去一截。脚下整座广场微微一震，像是松了口气。',
            en: 'The stone breaks in two, its red glow dimming. The whole plaza trembles faintly, as if it had let out a breath.',
          },
          effect: 'buff-damage',
        },
        {
          id: 'rest',
          text: { zh: '靠着发烫的石盘歇一会儿', en: 'Rest a while against the warm stone' },
          outcome: {
            zh: '热气渗进后背，冻僵的肩胛骨慢慢松开。',
            en: 'Warmth seeps into your back, and your stiff shoulders slowly loosen.',
          },
          effect: 'heal-small',
        },
      ],
    },
    {
      id: 'act21_ev02',
      act: 21,
      title: { zh: '巡逻官的符戒', en: 'The Warden\'s Rune-Rings' },
      lines: [
        {
          zh: '街边一间被征用的旧钟楼里，墙上钉着一排排道廷的手令。最新的一张写着：「外环封锁，凡持旧盟徽记者，就地拿下。」',
          en: 'In an old bell tower pressed into service, rows of Synod writs are nailed to the wall. The newest reads: \"Outer ring sealed. Who bears the old oath-sigil, take on the spot.\"',
        },
        {
          zh: '手令旁画着一枚符戒的图解，注脚写着：「戒在，阵在；戒断，阵溃。」',
          en: 'Beside it hangs a diagram of a rune-ring, footnoted: \"While the ring stands, the array stands; once the ring breaks, the array collapses.\"',
        },
      ],
      choices: [
        {
          id: 'copy',
          text: { zh: '把符戒图解抄进随身的册页', en: 'Copy the ring diagram into your notebook' },
          outcome: {
            zh: '你记下符戒的几处节口。奥瑞恩的符环阵会跟着他的脚步走，节口就在他右腕。',
            en: 'You mark the ring\'s joints. Orrin\'s array follows his stride; its joint sits on his right wrist.',
          },
          effect: 'clue',
          set: { clue_act21_ring_joint: true },
        },
        {
          id: 'tear',
          text: { zh: '扯下通缉手令，连墙上的图一起烧掉', en: 'Tear down the writ and burn it with the diagram' },
          outcome: {
            zh: '纸灰落进暗渠。钟楼里少了一张贴着你的脸的通缉令。',
            en: 'Ash settles in the gutter. The bell tower has one less wanted notice bearing your face.',
          },
          effect: 'buff-shield',
        },
        {
          id: 'coins',
          text: { zh: '收走钟楼抽屉里的门缝钱', en: 'Take the bell-keeper\'s stash from the tower drawer' },
          outcome: {
            zh: '抽屉里混着几枚圣城旧币和几块碎银，像是被谁匆忙藏下的。',
            en: 'A few old sanctum coins and bits of silver sit in the drawer, hidden in haste.',
          },
          effect: 'gold-small',
        },
      ],
    },
  ],

  bossIntro: {
    id: 'act21_boss_intro',
    act: 21,
    trigger: 'boss_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act21_open', holdMs: 1600, kenBurns: 'in', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '裁决者·奥瑞恩立在仪场中央，双手各戴一枚符戒。他抬手一握，十二环符文石同时亮起，光刃从石缝里直立起来。',
          en: 'Justicar Orrin stands at the rite-ground\'s center, a rune-ring on each hand. He closes a fist and the twelve rings flare at once; blade-lights stand up from the seams in the stone.',
        },
        effect: 'shake',
      },
      line(
        'orrin',
        'center',
        {
          zh: '「黑曜堡外环，裁决庭在此。来者不跪，符戒自判。」',
          en: '\"Obsidian Outer Ring, the tribunal sits here. Who comes and does not kneel, the ring judges.\"',
        },
        'portrait_orrin',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「你们把别人的封印当纸糊，我替它把这张纸撕了。」',
          en: '\"You treat another\'s seal like paper. I am here to tear that paper for it.\"',
        },
      ),
      line(
        'orrin',
        'center',
        {
          zh: '「那就先断你的罪。」',
          en: '\"Then let your guilt be severed first.\"',
        },
        'portrait_orrin',
      ),
    ],
  },

  bossOutro: {
    id: 'act21_boss_outro',
    act: 21,
    trigger: 'boss_outro',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '最后一枚符戒裂开，十二环符文石一圈接一圈暗下去。奥瑞恩单膝落地，黑曜盾砸在石板上的声音传出很远。',
          en: 'The last rune-ring cracks; the twelve rings of stones darken one after another. Orrin drops to one knee, his obsidian shield clashing against the flagstones loud enough to carry.',
        },
      },
      line(
        'orrin',
        'center',
        {
          zh: '「外环……守不住了。可营地那边……灯还亮着……他们不会等灯灭才动手……」',
          en: '\"The outer ring... is lost. Yet the camp\'s lamps... still burn... They will not wait for the lamps to die to strike...\"',
        },
        'portrait_orrin',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '你顺着他最后的目光望过去——外环尽头，一片营帐的轮廓在红雾里亮着成排的火盆。净化者营地，还亮着灯。',
          en: 'You follow his last glance — at the outer ring\'s far edge, ranks of braziers glow through red mist among tents. The Purifier camp still has its lamps lit.',
        },
        effect: 'flash',
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球朝营地的方向嗅了嗅，耳朵压平，尾巴尖烦躁地拍着石板。）',
          en: '(Soot sniffs toward the camp, ears flat, tail-tip slapping the stone in irritation.)',
        },
        'portrait_cat',
      ),
    ],
  },

  outro: {
    id: 'act21_outro',
    act: 21,
    trigger: 'act_outro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act21_open', holdMs: 2400, kenBurns: 'out', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '外环的符环暗尽，街巷里那些被压住的旧石纹终于露了出来。你穿过仪场，走向红光最亮的出处。',
          en: 'The outer rings dim to nothing, and the old stone-veins they had pressed down show at last. You pass the rite-ground toward the brightest source of red light.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '【Act 22 净化者的低语 · 入口已开启】',
          en: '[Act 22 Purifier Whispers — entry opened]',
        },
        effect: 'flash',
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '净化者营地的火盆成排亮着，悬旗在风里翻转。高台之上，有人已经摆好了一张椅子，像是在等一位迟到的客人。',
          en: 'The Purifier camp\'s braziers burn in rows and its banners turn in the wind. On the high dais, someone has already set out a chair, as if awaiting a late guest.',
        },
      },
      { kind: 'fade', to: 'black', ms: 500 },
    ],
    next: 'act22_intro',
  },
};
