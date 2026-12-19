/**
 * IRONCRYPT — Sanctuary hub story NPC dialogue (V1-Tier1).
 *
 * Pure data + pure resolver, zero DOM/engine imports (same discipline as
 * vol1QuestBoard.ts). The 4 permanent hub NPCs speak SHORT bilingual lines
 * on [E] — a lightweight speech bubble, never a cutscene, never a pause.
 * Lines are chosen by vol-1 completion progress so the sanctuary story
 * breathes as the campaign advances:
 *
 *   tier 0 — fresh start (0 of acts 01–10 cleared)
 *   tier 1 — early descent (1–4 cleared)
 *   tier 2 — deep catacombs (5–9 cleared)
 *   tier 3 — vol-1 complete (all 10 cleared)
 *   + a post-vol-1 flavor swap once any vol-2 act is cleared.
 */

export interface HubDialogueLine {
  zh: string;
  en: string;
}

export interface HubDialogueInput {
  /** How many of vol-1 acts 1..10 are in meta.clearedActs. */
  vol1Cleared: number;
  /** True once any act ≥ 11 is cleared (vol-2 underway). */
  vol2Started: boolean;
}

type DialogueTable = Record<string, HubDialogueLine[]>;

/**
 * Indexed by tier 0..3. Exactly one line per NPC per tier — short, in-voice,
 * and smuggling gameplay hints (anvil upgrades, chronicle, oath stele,
 * lockpicks, hidden rifts) the way a rumor-peddler should.
 */
const HUB_LINES: DialogueTable = {
  hub_blacksmith: [
    // tier 0 — fresh
    { zh: '炉火还没醒。等你在墓里见过血，再来找托尔开锋。', en: "The forge ain't awake yet. Come back to Tol for an edge once the crypt has drawn your blood." },
    // tier 1 — early
    { zh: '甲上的抓痕不错。坐闷火里淬一遍，保证比昨天硬。', en: 'Nice claw marks on that armor. One quench in my slow fire and it will bite back harder.' },
    // tier 2 — deep
    { zh: '深渊的寒气顺着铁砧爬上来了……把护甲留下，我给你烧进一层炉魂。', en: "The deep cold is climbing up my anvil... leave the armor with me and I'll burn a layer of furnace-soul into it." },
    // tier 3 — vol-1 done
    { zh: '十个墓门都熄了，你还在站着。好铁。以后炉子为你烧。', en: "Ten crypt gates snuffed out and you're still standing. Good iron. This forge burns for you now." },
  ],
  hub_archivist: [
    { zh: '墓志的墨迹未干。想听石墓的低语，就到我台前来翻编年史。', en: 'The epitaph ink is still wet. Come to my desk and leaf the chronicle to hear the catacombs whisper.' },
    { zh: '前几幕的证物已在册。链成一线，名字就会自己浮出来。', en: 'The evidence from your early acts is catalogued. Chain the fragments and the name will surface on its own.' },
    { zh: '你带来的碎片越多了。有六件旧物一旦齐聚，誓言的真相会开口。', en: 'You bring more fragments now. Once six old relics gather, the truth of the oath will start to speak.' },
    { zh: '卷一的档案我已封卷。灰狼的故事写完了——下一页，是霜。', en: 'Volume one is sealed. The grey wolf’s tale is written — the next page is frost.' },
  ],
  hub_kaelen: [
    { zh: '誓约碑在那边。想玩真的，就把它拧到更狠的一档。', en: 'The oath stele is over there. Want it real? Crank it to a crueller notch.' },
    { zh: '你的脚步比来时稳了。记住：喘息时回盾，别在刀尖上贪刀。', en: 'Your steps are steadier than when you arrived. Remember: shield on the breather, never get greedy at blade-tip.' },
    { zh: '地越深，我越睡不着。你替我把下面的事做完，我在上面看着门。', en: 'The deeper you go, the less I sleep. Finish what the dark owes us — I’ll hold the door up here.' },
    { zh: '十门全开又全关……凯伦敬你。下一片墓群，还带你冲。', en: 'Ten gates opened and closed... Kaelen salutes you. The next graveyard, we charge it together again.' },
  ],
  hub_peddler: [
    { zh: '嘘——莫德只说一遍：门后有旧货，钥匙在死人手里。', en: 'Shh — Maude says it once: there’s old stock behind doors, and the keys are in dead men’s pockets.' },
    { zh: '听说了吗？有人把砸了的装备熔成了魂晶。亏本买卖，但货是真的。', en: 'Heard the news? Folk are melting spare gear into soul gems. A losing trade — but the goods are real.' },
    { zh: '石墓里有扇门不吃钥匙，只吃胆子。敢进去，货随你挑。', en: 'There’s a door in the crypts that takes guts, not keys. Step through, and the stock is yours to pick.' },
    { zh: '卷一的秘闻卖完了。想要新的？往北走，霜里的价钱更贵。', en: 'Vol-one rumors are sold out. Want fresh ones? Head north — prices are steeper in the frost.' },
  ],
};

/**
 * Post-vol-1 flavor swap: once any vol-2 act is cleared these replace the
 * tier-3 lines — the sanctuary cast knows what lies ahead in the frost.
 */
const HUB_POST_VOL1_LINES: Record<string, HubDialogueLine> = {
  hub_blacksmith: {
    zh: '北边的寒气把我的炉火都压青了。带上厚甲再去——这一炉只为你烧。',
    en: 'The northern cold is turning even my forge-fire blue. Take thick plating — this batch burns for you alone.',
  },
  hub_archivist: {
    zh: '卷二的第一页已经记下你的名字。霜窟的档案，比石墓更难读。',
    en: 'Volume two’s first page already carries your name. The frost archive reads harder than the catacombs ever did.',
  },
  hub_kaelen: {
    zh: '听说霜窟里的东西连灵魂都会结冰。活着回来，凯伦的酒还留着。',
    en: 'They say the frost crypt freezes souls solid. Come back alive — Kaelen’s drink is still waiting.',
  },
  hub_peddler: {
    zh: '第一批北上归来的商队带回新货：冰下有灯，灯下有市——莫德只收魂晶。',
    en: 'The first caravan back from the north brought new stock: beneath the ice there’s a lantern, beneath the lantern a market — Maude takes soul gems only.',
  },
};

/** Clamp the progress input to a dialogue tier (0..3). */
export function hubDialogueTier(input: HubDialogueInput): number {
  if (input.vol2Started) return 3;
  if (input.vol1Cleared >= 10) return 3;
  if (input.vol1Cleared >= 5) return 2;
  if (input.vol1Cleared >= 1) return 1;
  return 0;
}

/**
 * Resolve the current line for a hub NPC. Once vol-2 has started, the
 * dedicated post-vol-1 line wins; unknown ids fall back to the peddler's
 * table so a stale save can never produce an empty bubble.
 */
export function hubNpcLine(npcId: string, input: HubDialogueInput): HubDialogueLine {
  if (input.vol2Started) {
    const post = HUB_POST_VOL1_LINES[npcId];
    if (post) return post;
  }
  const lines = HUB_LINES[npcId] ?? HUB_LINES.hub_peddler;
  return lines[Math.min(hubDialogueTier(input), lines.length - 1)];
}

/** All hub npc ids that carry dialogue (test seam). */
export function hubDialogueNpcIds(): string[] {
  return Object.keys(HUB_LINES);
}
