import type { LocalizedText } from '../types';
import type { ActBundle, CutsceneBeat } from './types';

const N = {
  ash: { zh: '灰烬', en: 'Ash' },
  soot: { zh: '煤球', en: 'Soot' },
  aria: { zh: '艾莉娅', en: 'Aria' },
  golem: { zh: '塔守·锁链巨偶', en: 'Tower Warden, Chain Golem' },
  gareth: { zh: '残誓骑士·加雷斯', en: 'Gareth, the Oathbroken Knight' },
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

export const ACT24: ActBundle = {
  act: 24,
  volume: 'citadel',
  title: { zh: '囚禁之塔', en: 'The Prison Tower' },
  boss: { id: 'boss_act24_chain_golem', name: N.golem, kind: 'mid' },

  intro: {
    id: 'act24_intro',
    act: 24,
    trigger: 'act_intro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act24_open', holdMs: 2800, kenBurns: 'in', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '黑曜堡的囚禁之塔没有窗，只有最顶层留了一孔铁栅。红月从那孔里照进来，落在囚室角落一个瘦削的身影上。',
          en: 'The Prison Tower of the Obsidian Citadel has no windows save one barred vent at the top. Red moonlight falls through it onto a thin figure in the cell\'s corner.',
        },
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '那是一位披着旧斗篷的女子。她抬起头，望见你胸前那枚灰狼徽记，眼神一下子定住了。',
          en: 'It is a woman in an old cloak. She lifts her head, sees the grey-wolf sigil at your breast, and her eyes go still.',
        },
      },
      line(
        'aria',
        'center',
        {
          zh: '「……那是我父亲的徽记。你见过他？他……他还守着他的誓吗？」',
          en: '\"...That is my father\'s sigil. You have seen him? Is he... still keeping his oath?\"',
        },
        'portrait_aria',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「他守到了最后一刻。他让我带话——他从没忘过你。」',
          en: '\"He kept it to the last moment. He asked me to tell you — he never forgot you.\"',
        },
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '艾莉娅闭上眼，好一会儿才重新开口，声音比方才稳了许多。塔的深处，铁链拖过石地的声音正一级一级往上爬。',
          en: 'Aria closes her eyes, and a while passes before she speaks again, her voice far steadier. Deep in the tower, chains drag over stone, climbing step by step.',
        },
        effect: 'shake',
      },
      line(
        'aria',
        'center',
        {
          zh: '「塔里替我留了最后一样东西——父亲托人藏在这儿的。你先过塔守那一关。我在上面等你。」',
          en: '\"The tower keeps one last thing for me — something my father had hidden here. Get past the tower\'s warden first. I will wait for you above.\"',
        },
        'portrait_aria',
      ),
      { kind: 'fade', to: 'black', ms: 450 },
    ],
  },

  events: [
    {
      id: 'act24_ev01',
      act: 24,
      title: { zh: '无窗的牢房', en: 'The Windowless Cells' },
      lines: [
        {
          zh: '塔的下层是一排排空牢房，每间地上都留着粉笔划出的正字，横竖很多。最靠里一间的墙上，刻着一个小小的灰狼头。',
          en: 'The tower\'s lower floors hold rows of empty cells, each floor marked with chalk tallies, many strokes. On the innermost cell\'s wall is scratched a tiny grey wolf-head.',
        },
        {
          zh: '灰狼头下方刻着一行字：「父，我等你来。若你不来，我便自己走出去。——艾莉娅」',
          en: 'Below it runs a scratched line: \"Father, I wait for you. If you do not come, I will walk out myself. —Aria\"',
        },
      ],
      choices: [
        {
          id: 'trace',
          text: { zh: '把墙上的灰狼头复印在纸页上', en: 'Trace the wolf-head onto a page' },
          outcome: {
            zh: '狼头的线条和达里安给你的那枚徽记一模一样。你把它夹进衣襟里侧。',
            en: 'The wolf-head\'s lines match the sigil Darian gave you exactly. You tuck the page inside your coat.',
          },
          effect: 'clue',
          set: { clue_act24_aria_cell: true },
        },
        {
          id: 'search',
          text: { zh: '仔细搜查这间牢房', en: 'Search the cell thoroughly' },
          outcome: {
            zh: '墙缝里塞着一小卷绷带和半块风干的饼，是有人留给艾莉娅的。她没动。',
            en: 'In a crack sit a small roll of bandages and half a dried cake — left for Aria by someone. She never touched them.',
          },
          effect: 'gold-small',
        },
        {
          id: 'bless',
          text: { zh: '在牢房门前静立片刻', en: 'Stand a moment in silence before the cell door' },
          outcome: {
            zh: '你数了数那些粉笔正字。一千零九十五道。正好三年。',
            en: 'You count the chalk tallies. One thousand and ninety-five strokes. Exactly three years.',
          },
          effect: 'heal-small',
        },
      ],
    },
    {
      id: 'act24_ev02',
      act: 24,
      title: { zh: '守誓者之厅', en: 'The Hall of the Oathbound' },
      lines: [
        {
          zh: '清空塔内战斗房后，一层尽头的铁门自己开了。门后是一座没有窗的厅，四壁挂满了蒙尘的骑士披风，正中立着一副空空的铠甲架。',
          en: 'When the fighting floors fall silent, the iron door at the level\'s end opens on its own. Beyond lies a windowless hall hung with dust-laden knight cloaks; in the center stands an empty armor rack.',
        },
        {
          zh: '铠甲架前的地面上刻着一行字：「加雷斯在此守誓。副团长别等援军，等不到。——又：来了个肯等的，就进来。」',
          en: 'The floor before the rack bears a carved line: \"Gareth keeps his oath here. Vice-captain, do not wait for reinforcements; none will come. — P.S. If a will-to-wait arrives, come in.\"',
        },
      ],
      choices: [
        {
          id: 'enter',
          text: { zh: '推开守誓者之厅的门（隐藏 Boss · 残誓骑士·加雷斯）', en: 'Push open the Hall\'s door (Hidden Boss: Gareth, the Oathbroken Knight)' },
          outcome: {
            zh: '披风无风自动。一副残破的铠甲从铠甲架上直起身，长戟点地，火痕顺着地缝一路烧到你脚下。',
            en: 'The cloaks stir without wind. A broken suit of armor rises from the rack, halberd to the floor, fire-marks racing along the seams to your feet.',
          },
          effect: 'ambush',
          set: { hidden_gareth: true },
        },
        {
          id: 'skip',
          text: { zh: '合上门，沿主路继续向上', en: 'Close the door and keep climbing the main stairs' },
          outcome: {
            zh: '门缝里传来一声很轻的叹息，像是终于有人来过，又走了。铠甲没有动。',
            en: 'Through the crack comes a very soft sigh — as if someone had finally come, and gone. The armor does not move.',
          },
          effect: 'none',
        },
        {
          id: 'garland',
          text: { zh: '把披风上的灰掸去，在门前放下一枚旧币', en: 'Brush dust from the cloaks and leave an old coin at the door' },
          outcome: {
            zh: '厅里亮起一点点微光，旋又暗下去。那副铠甲的姿势，似乎不再那么僵了。',
            en: 'A faint glimmer lights the hall, then fades. The armor\'s stance seems a shade less rigid.',
          },
          effect: 'buff-damage',
        },
      ],
    },
    {
      id: 'act24_ev03',
      act: 24,
      title: { zh: '审判室（F6）', en: 'The Judgment Room (F6)' },
      lines: [
        {
          zh: '塔顶的审判室里只有一张长桌。桌上摊着道廷的囚犯名册，艾莉娅的名字被朱笔圈着，旁边批注：「达里安之女。活口，留作牵制。」',
          en: 'The tower-top judgment room holds only a long table. Spread on it is the Synod\'s prisoner roster: Aria\'s name ringed in crimson, noted beside it, \"Darian\'s daughter. Alive, held as leverage.\"',
        },
        {
          zh: '名册的最后一页夹着一张密令，写着囚禁地址和一句批注：「此女之父，即三年前屠村之刃。留其女，则灰狼永不得抬头。」',
          en: 'Folded into the roster\'s last page is a secret order giving the prison address and one note: \"This girl\'s father was the blade at the massacre three years ago. Keep the daughter, and the grey wolf never lifts his head again.\"',
        },
      ],
      choices: [
        {
          id: 'take-ledger',
          text: { zh: '收好名册与密令，砸开顶层铁栅救出艾莉娅（F6）', en: 'Take roster and order, break the top vent and free Aria (F6)' },
          outcome: {
            zh: '【F6 达里安之女囚禁地址 · 已取得；艾莉娅 · 已救出】铁栅落地。艾莉娅攥紧父亲那枚徽记，站直了身子。',
            en: '[F6 Darian\'s daughter\'s place of imprisonment secured; Aria rescued] The grate falls. Aria closes her hand on her father\'s sigil and straightens.',
          },
          effect: 'clue',
          set: { ariaSaved: true, fragment_F6: true, clue_act24_judgment_room: true },
        },
        {
          id: 'rescue-first',
          text: { zh: '先救人——回身再取桌上的名册', en: 'Rescue her first — come back for the roster' },
          outcome: {
            zh: '铁栅落地时，艾莉娅先抓住你的袖子，又回头望了一眼长桌：「那上面有我的名字，别让它们再用来牵制谁。」',
            en: 'As the grate falls Aria catches your sleeve, then glances back at the table: \"My name is on that page. Do not let them use it to leash anyone again.\"',
          },
          effect: 'buff-shield',
          set: { ariaSaved: true, clue_act24_aria_words: true },
        },
        {
          id: 'burn',
          text: { zh: '先把名册上「活口」的朱批烧掉，再从容救人（F6）', en: 'Burn the crimson note first, then free her at leisure (F6)' },
          outcome: {
            zh: '朱批卷成黑灰。你把密令折好收进怀里，回身砸开铁栅。【F6 · 已取得；艾莉娅 · 已救出】',
            en: 'The crimson note curls to black ash. You fold the order into your coat, turn and break the grate. [F6 secured; Aria rescued]',
          },
          effect: 'clue',
          set: { ariaSaved: true, fragment_F6: true, clue_act24_judgment_room: true },
        },
      ],
    },
  ],

  bossIntro: {
    id: 'act24_boss_intro',
    act: 24,
    trigger: 'boss_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act24_open', holdMs: 1600, kenBurns: 'in', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '塔梯在脚下震颤。一尊以锁链为骨的巨偶从穹顶的吊索上沉沉落下，每一条链都拖着一盏道廷的圣眼灯。',
          en: 'The stair shudders underfoot. A chain-boned golem drops heavily from the dome\'s hoists, every chain dragging a Synod eye-lantern.',
        },
        effect: 'shake',
      },
      line(
        'golem',
        'center',
        {
          zh: '「囚禁之塔……不释……一名囚徒。」',
          en: '\"The Prison Tower... releases... no prisoner.\"',
        },
      ),
      line(
        'aria',
        'left',
        {
          zh: '「灰烬！它的链子每断一根，锁力就掉一层——别让它把链条缠到你身上！」',
          en: '\"Ash! Every chain of its you sever drops one layer of lock — do not let it wind the chains onto you!\"',
        },
        'portrait_aria',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「牢门都开了，塔守也该歇了。」',
          en: '\"The cell doors are open. Time the tower warden rested too.\"',
        },
      ),
    ],
  },

  bossOutro: {
    id: 'act24_boss_outro',
    act: 24,
    trigger: 'boss_outro',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '锁链一根根崩断，巨偶的骨架散成一地废铁。最后一盏圣眼灯落地熄灭，塔顶的铁栅终于被红月照得发白。',
          en: 'Chain by chain the golem comes apart, its frame collapsing into scrap. The last eye-lantern drops and dies, and red moonlight whitens the vent at the tower\'s crown.',
        },
      },
      {
        kind: 'cg',
        cg: 'cg_act24_close',
        holdMs: 2800,
        kenBurns: 'in',
        ambientFx: 'rift',
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '艾莉娅从塔顶的石阶上走下来。她的掌心摊着两枚徽记——父亲的灰狼，和她在囚室里自己刻的一枚——终于扣在了一起。',
          en: 'Aria comes down the tower\'s top steps. In her palm lie two sigils — her father\'s grey wolf and the one she carved herself in the cell — clasped together at last.',
        },
      },
      line(
        'aria',
        'center',
        {
          zh: '「我父亲守了它一辈子。我原以为，他也把我也算进了『要守的东西』里，不是。……谢谢你把这些带到我面前。」',
          en: '\"My father guarded it all his life. I used to think he counted me among the things to guard too — he did not. ...Thank you for carrying these to me.\"',
        },
        'portrait_aria',
      ),
      line(
        'soot',
        'left',
        {
          zh: '（煤球蹭了蹭艾莉娅的脚踝。她蹲下来，第一次露出这三年里的一点笑。）',
          en: '(Soot brushes Aria\'s ankle. She crouches, and for the first time in three years, shows a hint of a smile.)',
        },
        'portrait_cat',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '【隐藏层·守誓者之厅：若战胜残誓骑士·加雷斯，掉落 thunder_halberd；跳过则无奖励，不阻塞主线】',
          en: '[Hidden Hall of the Oathbound: defeating Gareth yields thunder_halberd; skipping gives no reward and blocks nothing]',
        },
        effect: 'flash',
      },
    ],
  },

  hiddenIntro: {
    id: 'hidden_gareth',
    act: 24,
    trigger: 'hidden_intro',
    presentation: 'boss_entrance',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_boss_oathbroken', holdMs: 2600, kenBurns: 'in', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '守誓者之厅的尽头，残破的骑士铠甲缓缓抬起脸。头盔下没有人，只有一点不灭的誓火，在空旷的眼眶里烧着。',
          en: 'At the Hall of the Oathbound\'s end, the broken knight\'s armor lifts its face. No one is under the helm, only an oath-fire still burning in the empty visor.',
        },
      },
      line(
        'gareth',
        'center',
        {
          zh: '「副团长加雷斯，为守墓献出铠甲那天，没有等来一个援军。……你来，是要给我一个等到的说法？」',
          en: '\"Vice-captain Gareth, the day he gave his armor to guard the tomb, never saw one reinforcement come. ...Have you come to give me a word of what I waited for?\"',
        },
      ),
      line(
        'ash',
        'right',
        {
          zh: '「我来，是为了不让你们白等。」',
          en: '\"I came so that you did not wait in vain.\"',
        },
      ),
      line(
        'gareth',
        'center',
        {
          zh: '「那就扛下这把戟——扛下了，誓约还有主；扛不下，你也不必再等。」',
          en: '\"Then bear this halberd — bear it, and the oath has a keeper yet; fail, and you need wait no longer.\"',
        },
      ),
      { kind: 'fade', to: 'black', ms: 400 },
    ],
  },

  outro: {
    id: 'act24_outro',
    act: 24,
    trigger: 'act_outro',
    presentation: 'cinematic',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act24_close', holdMs: 2400, kenBurns: 'out', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '囚禁之塔的红月被云挡了一挡。艾莉娅裹紧旧斗篷，站在塔下的岔路口。',
          en: 'Clouds pass once over the red moon above the Prison Tower. Aria, wrapped in her old cloak, stands at the fork beneath it.',
        },
      },
      line(
        'aria',
        'center',
        {
          zh: '「我不跟你上前线。可我在塔里听了三年道廷的人说话，知道一个他们没声张的旧地方——骑士团大厅。他们提它的时候，总在压低声音。」',
          en: '\"I will not ride the front with you. But I listened to the Synod\'s men for three years in that tower, and I know one old place they never talk up — the Knights\' Hall. They lower their voices whenever it comes up.\"',
        },
        'portrait_aria',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '【Act 25 五百个空位 · 入口已开启】',
          en: '[Act 25 Five Hundred Empty Seats — entry opened]',
        },
        effect: 'flash',
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球朝塔后的石阶方向走了几步，又回头等你们跟上。）',
          en: '(Soot takes a few steps toward the stairs behind the tower, then looks back for you to follow.)',
        },
        'portrait_cat',
      ),
      { kind: 'fade', to: 'black', ms: 500 },
    ],
    next: 'act25_intro',
  },

  hubAfter: {
    id: 'hub_after_act24',
    act: 24,
    trigger: 'hub_interlude',
    presentation: 'letterbox_banner',
    once: true,
    skippable: true,
    beats: [
      { kind: 'cg', cg: 'cg_act24_close', holdMs: 2000, kenBurns: 'in', ambientFx: 'rift' },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '回到圣所时，艾莉娅在门口停了很久。圣所的火盆、石阶、刻着五百骑士名字的旧柱，她一样一样看过去。',
          en: 'Returning to the Sanctuary, Aria stops a long while at the door. The braziers, the steps, the old pillar carved with five hundred names — she looks at each in turn.',
        },
      },
      line(
        'aria',
        'center',
        {
          zh: '「父亲说过这个地方。他说这里住着守誓的人，不叫骑士团，叫『记得的人』。……原来还在。」',
          en: '\"Father described this place. He said it housed people who kept oaths, not a knight order — \"people who remember\". ...It still stands.\"',
        },
        'portrait_aria',
      ),
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '她走到铁砧前，把两枚徽记并排放上去。铁砧“嗡”地轻响了一声，像是在认下什么。',
          en: 'She walks to the Anvil and sets the two sigils side by side. The Anvil rings softly, as if acknowledging something.',
        },
        effect: 'flash',
      },
      {
        kind: 'line',
        side: 'narrator',
        text: {
          zh: '【圣所 · 阶段 5：艾莉娅与救出的骑士亡魂聚在圣所；隐藏商人现身；英雄任务后续开放】',
          en: '[Sanctuary — Stage 5: Aria and the rescued knight-wraiths gather; the hidden merchant appears; further hero quests open]',
        },
        effect: 'flash',
      },
      line(
        'soot',
        'left',
        {
          zh: '（煤球跳上铁砧旁的旧椅，舔了舔爪子，头一回在圣所里睡得四平八稳。）',
          en: '(Soot jumps onto an old chair by the Anvil and licks its paws, sleeping soundly in the Sanctuary for the first time.)',
        },
        'portrait_cat',
      ),
      line(
        'ash',
        'right',
        {
          zh: '「五百个名字，一个都没被忘掉。接下来，该去听听他们当年究竟被下了什么令。」',
          en: '\"Five hundred names, not one forgotten. Next, it is time to hear exactly what they were ordered.\"',
        },
      ),
    ],
  },
};
