/**
 * IRONCRYPT — Room events (45 total: 15 per act, zh + en).
 *
 * Event rooms are guaranteed one per floor (see docs/STORY_AND_PROGRESSION.md
 * §4.3). Choices only grant temporary run benefits (heal / energy / gold /
 * buff / ambush / clue) — never permanent drops.
 *
 * `effect` is a hint for the engine; work1 maps these keys to run effects:
 *   'heal-small' | 'energy-small' | 'gold-small' | 'buff-damage' | 'buff-shield'
 *   | 'ambush' | 'clue' | 'none'
 */

import type { LocalizedText } from './types';

export type EventEffect =
  | 'heal-small'
  | 'energy-small'
  | 'gold-small'
  | 'buff-damage'
  | 'buff-shield'
  | 'ambush'
  | 'clue'
  | 'none';

export interface StoryEventChoice {
  id: string;
  text: LocalizedText;
  outcome: LocalizedText;
  effect: EventEffect;
  /**
   * V1-B: hidden-option gate (cross-act echo chains). Same semantics as
   * `ActEventChoice.requiresFlag` — unmet options are NOT rendered. Only
   * campaign act-bundle events carry it (arena events leave it undefined).
   */
  requiresFlag?: string;
  /** V1-B: flag/item rewards written when this option is chosen (`clue_*`,
   *  `key_<itemId>`, …) — applied by the engine via applyCutsceneChoiceSet. */
  set?: Record<string, boolean | number | string>;
}

export interface StoryEventDef {
  id: string;
  act: 1 | 2 | 3;
  title: LocalizedText;
  lines: LocalizedText[];
  choices: StoryEventChoice[];
}

const ev = (
  id: string,
  act: 1 | 2 | 3,
  title: [string, string],
  lines: [string, string][],
  choices: [string, [string, string], [string, string], EventEffect][],
): StoryEventDef => ({
  id,
  act,
  title: { zh: title[0], en: title[1] },
  lines: lines.map(([zh, en]) => ({ zh, en })),
  choices: choices.map(([id2, text, outcome, effect]) => ({
    id: id2,
    text: { zh: text[0], en: text[1] },
    outcome: { zh: outcome[0], en: outcome[1] },
    effect,
  })),
});

export const EVENTS: StoryEventDef[] = [
  /* ------------------------------ ACT I (石墓) ------------------------------ */
  ev('event-1-01', 1, ['公告栏上的通缉令', 'Wanted Notice on the Board'], [
    ['大厅的公告栏上钉着一张发黄的通缉令，画的正是你的侧脸。', 'A yellowed wanted poster is pinned to the board in the hall — it shows your profile.'],
    ['悬赏三千金币。落款处盖着道廷的朱红大印。', 'Reward: 3,000 gold. A crimson Synod seal sits at the bottom.'],
  ], [
    ['tear', ['撕下通缉令，揣进怀里', 'Tear it down and pocket it'], ['纸背的胶还湿着。告示刚贴上去不久——铁墓里还有道廷的人。', 'The paste is still wet. It was posted recently — the Synod still walks these halls.'], 'clue'],
    ['leave', ['无视它，继续赶路', 'Ignore it and move on'], ['你加快脚步。火光在身后把通缉令上的脸拉得很长。', 'You walk faster. Torchlight stretches the face on the poster behind you.'], 'none'],
  ]),
  ev('event-1-02', 1, ['垂死的守墓骑士', 'The Dying Warden'], [
    ['一名守墓骑士靠在墙边，胸甲凹陷，气若游丝。他朝你伸出手。', 'A Warden slumps against the wall, breastplate caved in, barely breathing. He reaches toward you.'],
    ['「……团长……还在封印之间……别相信道廷……」', '"...The Captain... still in the Seal Chamber... don\'t trust the Synod..."'],
  ], [
    ['help', ['为他止血，听他最后的话', 'Stanch his wounds and listen'], ['「……圣所的地下……藏着一枚旧的灰狼徽记……拿走吧。」他的头垂了下去。', '"...Under the sanctuary... an old wolf sigil... take it." His head falls.'], 'heal-small'],
    ['search', ['检查他的装备', 'Search his gear'], ['药包里还剩半瓶治疗药剂和几枚金币。你为他合上双眼。', 'His pouch still holds a half vial of tonic and a few coins. You close his eyes.'], 'gold-small'],
  ]),
  ev('event-1-03', 1, ['五百个名字', 'Five Hundred Names'], [
    ['墙上的纪念碑刻满了名字，最后一个被刀刮得凌乱：「达里安」。', 'The wall monument is crowded with names. The last one is scratched over with a blade: "Darian".'],
    ['有人想让他被遗忘。但刻痕很深，刮不掉。', 'Someone wanted him forgotten. But the carving is deep, and will not come out.'],
  ], [
    ['touch', ['把手按在名字上，默默记下', 'Press your palm to the name and memorize it'], ['墙壁冰凉。煤球在脚边轻轻蹭了蹭你。', 'The stone is cold. Soot brushes softly against your leg.'], 'buff-shield'],
    ['salute', ['向骑士团致敬，然后离开', 'Salute the Wardens and move on'], ['远处传来金属碰撞的回声，像是有人回应。', 'Metal echoes somewhere far off, as if answering.'], 'none'],
  ]),
  ev('event-1-04', 1, ['反锁的房间', 'The Barred Room'], [
    ['一扇从外面闩死的房门。门缝里透出干燥的纸味。', 'A door barred from the outside. Dry paper hangs in the gap beneath it.'],
    ['里面不是恶魔能弄出的痕迹——有人被锁在了这里。', 'The marks inside are not a demon\'s work — someone was locked in here.'],
  ], [
    ['open', ['撬开门闩，进去看看', 'Pry the bar loose and look inside'], ['一具穿着道廷法衣的尸体倒在地上，手边是半张「信标重铸计划」。', 'A corpse in Synod vestments lies inside, half a "Beacon Reforging Plan" beside its hand.'], 'clue'],
    ['lock', ['重新闩好门，不惊动里面', 'Bar it again, leave it untouched'], ['你退开时，门内传来一声极轻的叹息。', 'As you step back, a faint sigh comes from behind the door.'], 'none'],
  ]),
  ev('event-1-05', 1, ['熄灭的火把', 'The Guttered Torch'], [
    ['廊道尽头一根火把将熄，底座下压着一只小木箱。', 'A torch at the corridor\'s end is about to gutter out. A small wooden box is wedged under its bracket.'],
    ['箱盖一碰就开，里面整整齐齐码着补给。', 'The lid opens at a touch — supplies, neatly stacked inside.'],
  ], [
    ['take', ['拿走补给', 'Take the supplies'], ['是守墓骑士留下的应急物资。你默默道了声谢。', 'Supplies left by the Wardens. You offer a silent thanks.'], 'energy-small'],
    ['pray', ['守护这支火把，休整片刻', 'Tend the torch and rest a moment'], ['火苗重新稳住了。你感觉呼吸平顺了不少。', 'The flame steadies. Your breathing eases.'], 'heal-small'],
  ]),
  ev('event-1-06', 1, ['断剑与徽章', 'Shattered Blade and Badge'], [
    ['走廊中间躺着一柄断剑，剑柄上缠着褪色的蓝绸。', 'A broken sword lies in the middle of the corridor, faded blue silk bound around its hilt.'],
    ['徽章上的灰狼被深渊蚀去了一半。', 'Half the grey wolf on its badge has been eaten away by the Abyss.'],
  ], [
    ['take', ['拾起徽章', 'Pick up the badge'], ['金属余温透过手套传来，你的握力更稳了些。', 'Warmth seeps through your glove into your grip.'], 'buff-damage'],
    ['leave', ['把断剑摆正，继续前进', 'Straighten the sword and move on'], ['你把它放回原处。蓝绸在无风的廊道里动了一下。', 'You set it back. The blue silk stirs in the windless corridor.'], 'none'],
  ]),
  ev('event-1-07', 1, ['修士的饭厅', 'The Wardens\' Refectory'], [
    ['长桌上还摆着没吃完的干粮，空气里却有股淡淡的腐败味。', 'The long table still holds half-eaten rations, though the air carries a faint rot.'],
    ['桌角刻着一行小字：「今天团长又去求援了。等援军来了，咱们就回家。」', 'A line is carved into a table corner: "The Captain asked for aid again today. Once they come, we go home."'],
  ], [
    ['eat', ['收起干粮', 'Take the rations'], ['干粮还能吃。你分了一半给煤球。', 'The rations are still good. You share half with Soot.'], 'heal-small'],
    ['read', ['坐下来，把那行字读完', 'Sit and finish reading the carving'], ['炭笔的划痕很新。也许写这行字的人还在下面。', 'The scratches are fresh. Whoever wrote this may still be below.'], 'clue'],
  ]),
  ev('event-1-08', 1, ['被拖走的骑士', 'The Drag Marks'], [
    ['地面上有一道长长的拖痕，从走廊一直延伸到暗门后面。', 'A long drag mark runs down the corridor and vanishes behind a hidden door.'],
    ['门后传来铁甲摩擦地面的声音。', 'Behind the door, armor scrapes against stone.'],
  ], [
    ['follow', ['推门追进去', 'Push the door open and follow'], ['一只重伤的地狱骑士扑了出来——你抢先一步解决了它。', 'A wounded hell knight lunges out — you strike first, and finish it.'], 'ambush'],
    ['bypass', ['记下位置，绕道而行', 'Mark the spot and go around'], ['你避开暗门。补给箱里还有些能用的能量碎片。', 'You bypass the door. A supply crate nearby yields energy shards.'], 'energy-small'],
  ]),
  ev('event-1-09', 1, ['石缝里的金牙', 'Gold in the Cracks'], [
    ['石墙的裂缝里塞着一个鼓鼓的钱袋，像是有人仓促间藏的。', 'A bulging purse is wedged into a crack in the wall, as if hidden in a hurry.'],
    ['袋口露出一角道廷的印花。', 'A corner of Synod paper peeks out of the drawstring.'],
  ], [
    ['take', ['拿走钱袋', 'Take the purse'], ['里面是几枚沾着灰的金币和一张「净化骑士团」的通行令。', 'A few dust-caked coins and a Purifier pass.'], 'gold-small'],
    ['leave', ['不动它，免得是陷阱', 'Leave it — it could be bait'], ['你刚走开两步，墙缝里果然弹出一支冷箭。幸好你躲开了。', 'Two steps away, a bolt snaps out of the crack. You were ready.'], 'buff-shield'],
  ]),
  ev('event-1-10', 1, ['地砖下的暗格', 'The Floor Cache'], [
    ['一块地砖踩上去发出空洞的响声。', 'One flagstone sounds hollow underfoot.'],
    ['撬开它，下面是一个用旧披风裹着的包裹。', 'Pry it open and a bundle wrapped in an old cloak lies beneath.'],
  ], [
    ['open', ['打开包裹', 'Open the bundle'], ['一壶圣水和几块充能的符文石。', 'A flask of holy water and a few charged rune stones.'], 'energy-small'],
    ['rest', ['坐在暗格旁喘口气', 'Sit by the cache and catch your breath'], ['你靠着墙闭了会儿眼。煤球警惕地守在旁边。', 'You close your eyes against the wall. Soot stands guard.'], 'heal-small'],
  ]),
  ev('event-1-11', 1, ['被封死的岔路', 'The Sealed Side Path'], [
    ['一条岔路被碎石堵死，只留下仅容一人侧身通过的缝隙。', 'A side passage is blocked by rubble, leaving only a narrow gap.'],
    ['缝隙里透出微弱的蓝光。', 'Faint blue light seeps through the gap.'],
  ], [
    ['squeeze', ['侧身挤进去看看', 'Squeeze through and look'], ['里面藏着一枚刻着信标符文的碎片，你的指尖被微微灼热。', 'A shard carved with a Beacon rune lies inside. It warms your fingers.'], 'buff-damage'],
    ['clear', ['花点力气搬开碎石', 'Spend the effort clearing rubble'], ['碎石下压着一只补给箱，还有半页被揉皱的值班表。', 'A supply crate is crushed beneath the rubble, and a crumpled duty roster.'], 'gold-small'],
  ]),
  ev('event-1-12', 1, ['煤气味的井口', 'The Foul Well'], [
    ['一口废弃的竖井冒着微弱的气泡，气味刺鼻。', 'An old well bubbles faintly, giving off a sharp stench.'],
    ['井壁上有新鲜的抓痕，从下面一直延伸到井口。', 'Fresh claw marks climb the inner wall to the lip.'],
  ], [
    ['look', ['探头查看井口', 'Lean over the well'], ['一只史莱姆贴着井壁弹起——你及时后退并解决了它。', 'A slime springs from the wall — you recoil in time and cut it down.'], 'ambush'],
    ['seal', ['封住井口，拿走旁边的油灯', 'Seal the well and take the lantern'], ['油灯里的火苗很稳，照得你心神安定了些。', 'The lantern flame is steady, and your mind settles.'], 'buff-shield'],
  ]),
  ev('event-1-13', 1, ['骑士的日记', 'A Warden\'s Diary'], [
    ['一本浸水的日记摊在地上，风一吹，纸页哗哗作响。', 'A waterlogged diary lies open on the floor, pages fluttering in the draft.'],
    ['最后一页只写了一行：「如果没人来，我们就守到没人记得为止。」', 'The last page holds a single line: "If no one comes, we hold until no one remembers."'],
  ], [
    ['read', ['读完它', 'Read it through'], ['你合上日记，感觉肩上的担子沉了些，也更稳了。', 'You close the diary. The weight on your shoulders feels steadier.'], 'heal-small'],
    ['keep', ['收进背包', 'Stow it in your pack'], ['也许有人会想知道他们的故事。', 'Someone might want to know their story.'], 'clue'],
  ]),
  ev('event-1-14', 1, ['被啃噬的军旗', 'The Gnawed Banner'], [
    ['墙角的军旗只剩半面，图案被什么东西啃得残缺不全。', 'Half a banner hangs in the corner, its crest chewed away.'],
    ['旗杆下堆着几只空弹药箱。', 'A few empty ammo crates are piled at its base.'],
  ], [
    ['salvage', ['拆下旗杆上的徽扣', 'Salvage the banner clasp'], ['徽扣里嵌着一小块震击符文，还能用。', 'A small shock rune is set into the clasp — still usable.'], 'buff-damage'],
    ['ammo', ['翻找弹药箱', 'Search the ammo crates'], ['箱底还剩几发充能弹。', 'A few charged rounds remain at the bottom.'], 'energy-small'],
  ]),
  ev('event-1-15', 1, ['通向深坑的阶梯', 'Stairs to the Depths'], [
    ['一道向下的石阶出现在走廊尽头，寒气从下面涌上来。', 'Stairs descend at the corridor\'s end, cold air rising from below.'],
    ['阶旁刻着一行小字：「下面没有守墓骑士。只有我们没守住的东西。」', 'A small inscription by the stairs: "No Wardens below. Only what we failed to keep."'],
  ], [
    ['descend', ['直接下楼', 'Take the stairs at once'], ['你握紧武器，步入寒气之中。', 'You grip your weapon and step into the cold.'], 'none'],
    ['prepare', ['在阶前检查装备、稍作休整', 'Check your gear and rest before descending'], ['你磨快了刀刃，也稳住了呼吸。', 'You sharpen your blade and steady your breath.'], 'buff-damage'],
  ]),

  /* ------------------------------ ACT II (霜窟) ------------------------------ */
  ev('event-2-01', 2, ['冰封的哨兵', 'The Frozen Sentinel'], [
    ['一名守墓骑士被冻在冰壁里，姿势仍保持着举盾的动作。', 'A Warden stands frozen inside the ice wall, shield still raised.'],
    ['冰层下的眼睛似乎动了一下。', 'Something behind the ice seems to move.'],
  ], [
    ['warm', ['把手按在冰面上，输送一点热量', 'Press your palm to the ice and share warmth'], ['冰层裂开一条细缝。骑士的目光柔和下来，像是在道谢。', 'A thin crack opens. The knight\'s gaze softens, as if in thanks.'], 'buff-shield'],
    ['break', ['敲碎冰层，取走他身边的补给', 'Break the ice and take his supplies'], ['冰屑四溅。你拿到了几瓶防寒药剂。', 'Ice flies. You recover a few frost-warding vials.'], 'heal-small'],
  ]),
  ev('event-2-02', 2, ['冰面上的倒影', 'Reflection on the Ice'], [
    ['地下冰湖的镜面映出你的脸——但它比你先一步眨了眨眼。', 'The frozen lake mirrors your face — but it blinks a moment before you do.'],
    ['倒影朝你举起手，指了指冰层下面。', 'Your reflection raises a hand and points beneath the ice.'],
  ], [
    ['break', ['砸开它指着的位置', 'Smash the spot it points to'], ['冰下浮起一只被冻住的补给箱。', 'A frozen supply crate floats up from below.'], 'gold-small'],
    ['watch', ['盯着倒影，看它想做什么', 'Watch the reflection and see what it does'], ['倒影的嘴型无声地说了两个字：「小心」。', 'The reflection mouths two silent words: "Be careful."'], 'buff-shield'],
  ]),
  ev('event-2-03', 2, ['被冻住的祷文', 'The Frozen Prayer'], [
    ['墙壁上的霜纹拼成了一段祷词，是初代皇帝时代的古语。', 'Frost patterns on the wall spell a prayer in the tongue of the first emperors.'],
    ['煤球凑上去，鼻子几乎贴到了冰面。', 'Soot steps closer, nose almost touching the ice.'],
  ], [
    ['read', ['试着读出祷文', 'Try to read the prayer aloud'], ['冰冷的音节落在舌头上，却带来一股奇异的暖意。', 'The words are cold on your tongue, yet bring a strange warmth.'], 'energy-small'],
    ['trace', ['用指尖描下符文', 'Trace the runes with your fingertip'], ['指尖被冰割破了一点，血珠渗进纹路里，泛起微光。', 'The ice nicks your fingertip; a drop of blood soaks into the rune and glows.'], 'buff-damage'],
  ]),
  ev('event-2-04', 2, ['冰原上的篝火', 'Campfire on the Ice'], [
    ['不知是谁在冰面上点了一堆篝火，火苗居然是暖的。', 'Someone has lit a campfire on the ice — the flames are warm.'],
    ['火边架着一口小锅，汤还冒着热气。', 'A small pot hangs over it, soup still steaming.'],
  ], [
    ['drink', ['喝一碗热汤', 'Drink a bowl of soup'], ['热汤下肚，你感觉伤口不再那么疼了。', 'Warmth spreads through you, and the pain fades.'], 'heal-small'],
    ['take', ['把锅底的符文石收起来', 'Take the rune stone under the pot'], ['石头温热，攥在手里像攥着一小团火。', 'The stone is warm, like holding a small ember.'], 'buff-damage'],
  ]),
  ev('event-2-05', 2, ['冰中的手', 'A Hand in the Ice'], [
    ['一只从冰壁里伸出来的手，五指微张，像是在抓住什么。', 'A hand reaches from the ice wall, fingers half-open as if grasping for something.'],
    ['掌心攥着一枚银色的徽章。', 'A silver badge is clenched in its palm.'],
  ], [
    ['take', ['小心地取出徽章', 'Gently take the badge'], ['徽章上刻着「守夜人」。你把它收进口袋。', 'The badge reads "The Vigil". You pocket it.'], 'clue'],
    ['leave', ['不惊动它，继续前进', 'Leave it undisturbed'], ['你从旁边绕过。走出几步，身后传来冰块碎裂的轻响。', 'You pass by. A few steps on, ice cracks softly behind you.'], 'energy-small'],
  ]),
  ev('event-2-06', 2, ['深坑的回声', 'Echo of the Warren'], [
    ['脚下的竖井深不见底，喊一声，回声一层层传上来。', 'A shaft drops away beneath your feet. You call out and echoes return in layers.'],
    ['第三次回声里，混进了一个不属于你的声音。', 'In the third echo, another voice joins yours.'],
  ], [
    ['answer', ['朝下面回一声', 'Call back down'], ['下面的声音安静了。片刻后，一缕暖光从井底升起。', 'The voice falls silent. A moment later, warm light rises from the shaft.'], 'heal-small'],
    ['drop', ['朝下面扔一枚金币', 'Toss a coin down the shaft'], ['很久才听到落地声。回声里带着笑意。', 'A long wait for the clink. The echo sounds amused.'], 'gold-small'],
  ]),
  ev('event-2-07', 2, ['废弃的军械架', 'The Abandoned Rack'], [
    ['一架歪斜的军械架靠在墙边，大部分武器都已锈死。', 'A leaning weapon rack rests against the wall, most of its arms long rusted shut.'],
    ['最下层还剩一把没生锈的短铳。', 'One short gun on the bottom shelf is still clean.'],
  ], [
    ['take', ['拿走短铳和旁边的弹药', 'Take the gun and nearby rounds'], ['虽然只是把普通短铳，但弹药能补充能量。', 'Only a plain sidearm, but the rounds replenish your energy.'], 'energy-small'],
    ['scrap', ['拆下可用的零件', 'Strip the usable parts'], ['零件可以加固护甲。', 'The parts can reinforce your armor.'], 'buff-shield'],
  ]),
  ev('event-2-08', 2, ['被冻结的记录', 'Frozen Records'], [
    ['一册被冰封的战术记录，顶部印着初代封印时代的徽记。', 'A frozen tactical journal bearing the sigil of the first sealing era.'],
    ['冰面下隐约能看清一个名字：「尤里安」。', 'One name can be made out beneath the ice: "Julian".'],
  ], [
    ['melt', ['用体温化开一小块冰面', 'Melt a small patch with your warmth'], ['你读到一段关于信标锚定的笔记，思路清晰了不少。', 'You read a note on anchoring the Beacon; your thoughts sharpen.'], 'clue'],
    ['lift', ['把整册记录带走', 'Take the whole journal'], ['冰册很沉，但里面的东西分量更重。', 'The frozen book is heavy, and so is what it holds.'], 'buff-damage'],
  ]),
  ev('event-2-09', 2, ['冰桥', 'The Ice Bridge'], [
    ['一座薄冰桥横跨在暗河上，桥对岸隐约有宝箱的反光。', 'A thin ice bridge spans a dark river; something glints across it.'],
    ['桥面布满裂纹，每次落脚都发出呻吟。', 'The surface is webbed with cracks and groans with every step.'],
  ], [
    ['cross', ['屏住呼吸过桥', 'Hold your breath and cross'], ['你稳稳走到对岸，撬开了那只旧箱子。', 'You reach the far side and crack open the old chest.'], 'gold-small'],
    ['around', ['不从桥上过，沿河岸绕行', 'Skip the bridge and follow the bank'], ['岸边有一处避风的凹洞，你稍作休整。', 'A sheltered hollow sits along the bank. You rest a moment.'], 'heal-small'],
  ]),
  ev('event-2-10', 2, ['霜中的花', 'Frost Blossoms'], [
    ['冰缝里长着一簇幽蓝的小花，在寒气里轻轻摇晃。', 'A cluster of pale blue flowers sways in the cold, growing from an ice crack.'],
    ['你记得医书里提过它：能安神，也能入药。', 'You recall them from old herbals: calming, and useful in tonics.'],
  ], [
    ['pick', ['摘下几朵收好', 'Pick a few and stow them'], ['干花贴在胸口，呼吸都清冽了些。', 'The dried petals rest against your chest; your breathing eases.'], 'heal-small'],
    ['eat', ['直接嚼下花瓣', 'Chew the petals'], ['一股寒流窜遍全身，精神却为之一振。', 'A chill races through you, yet your mind snaps into focus.'], 'energy-small'],
  ]),
  ev('event-2-11', 2, ['生锈的吊闸', 'The Rusted Portcullis'], [
    ['通道被一道沉重的吊闸挡住，铁链锈迹斑斑，闸下留着一道缝隙。', 'A heavy portcullis blocks the passage, chains rusted, a narrow gap beneath it.'],
    ['缝隙后面传来叮当声，像是有东西在等待。', 'A metallic clinking comes from beyond the gap, as if something waits.'],
  ], [
    ['roll', ['翻滚钻过缝隙', 'Roll under the gap'], ['你穿过吊闸，顺手从门后拾起一袋被遗忘的补给。', 'You slip through and scoop up a forgotten supply pouch behind the gate.'], 'energy-small'],
    ['lift', ['用力抬起吊闸', 'Heave the portcullis up'], ['铁链发出刺耳的声响，你借力时拉伤了一点肌肉，但闸门开了。', 'The chains shriek; you pull a muscle, but the gate rises.'], 'buff-shield'],
  ]),
  ev('event-2-12', 2, ['冰下的铭文', 'Inscription Beneath the Ice'], [
    ['冰层下刻满了名字——守墓骑士团历代团长的名单。', 'Names are carved beneath the ice — every captain of the Wardens.'],
    ['最后一个名字是「达里安」，刻痕还新。', 'The last name is "Darian", freshly cut.'],
  ], [
    ['trace', ['沿着刻痕描一遍', 'Trace the carving'], ['指尖传来钝痛，像是有人隔着冰层握住了你的手。', 'A dull ache runs through your fingertip, as if a hand clasped yours through the ice.'], 'buff-shield'],
    ['count', ['默默数完所有名字', 'Count every name in silence'], ['一共八十七位。他们的故事不会到此为止。', 'Eighty-seven captains. Their stories do not end here.'], 'clue'],
  ]),
  ev('event-2-13', 2, ['冰窟里的炉灰', 'Ash in the Ice Cave'], [
    ['一个天然冰窟中央竟然有一堆早已熄灭的炉灰，边上散落着铁匠工具。', 'An old forge lies cold in the middle of an ice cave, tools scattered around it.'],
    ['炉灰旁压着一块刻有齿轮纹的铁片。', 'A gear-stamped piece of iron is pressed into the ash.'],
  ], [
    ['grind', ['用磨刀石蹭两下铁片', 'Work the iron against a whetstone'], ['刀锋被磨得发亮，你的手感也跟着回来。', 'The edge brightens, and your grip feels sure again.'], 'buff-damage'],
    ['fuel', ['把锁在冰里的燃料罐撬出来', 'Pry out a frozen fuel canister'], ['燃料还能用，足够补充能量。', 'The fuel is still good — enough to replenish your energy.'], 'energy-small'],
  ]),
  ev('event-2-14', 2, ['会说话的冰影', 'The Speaking Shade'], [
    ['一个模糊的冰影拦在路中央，姿态安静，没有敌意。', 'A blurry ice shade blocks the path, posture calm, not hostile.'],
    ['它缓缓抬手，指向你身后的某个方向。', 'It slowly raises a hand and points somewhere behind you.'],
  ], [
    ['listen', ['顺着它指的方向走', 'Follow where it points'], ['一块冰壁后藏着被遗忘的补给。', 'A forgotten stow of supplies lies behind an ice wall.'], 'gold-small'],
    ['ask', ['问它：米兰达在哪里？', 'Ask it: Where is Miranda?'], ['冰影晃了晃，指向最深处，然后散成一片霜雾。', 'The shade ripples, points to the deepest dark, and scatters into mist.'], 'clue'],
  ]),
  ev('event-2-15', 2, ['通往黑曜堡的裂缝', 'Rift to the Obsidian Citadel'], [
    ['冰壁裂开一道暗红的口子，热浪从里面扑出来。', 'A dark red maw splits the ice wall, heat pouring from it.'],
    ['霜窟的尽头，黑曜堡就在门后。', 'At the end of the frost crypt, the Obsidian Citadel waits behind that seam.'],
  ], [
    ['enter', ['踏入热浪', 'Step into the heat'], ['灼热的气息扑面而来，你握着武器的手紧了紧。', 'The scorching air hits you face-first. Your grip tightens.'], 'buff-damage'],
    ['rest', ['在冰冷的这一侧最后休整一次', 'Rest one last time on the cold side'], ['你背靠冰壁坐下，让心跳慢下来。', 'You sit against the ice wall and let your heartbeat slow.'], 'heal-small'],
  ]),

  /* ------------------------------ ACT III (黑曜堡) ------------------------------ */
  ev('event-3-01', 3, ['岩浆上的吊桥', 'Bridge over Magma'], [
    ['铁索吊桥横跨在缓缓流动的岩浆上，桥板烫得发红。', 'An iron bridge spans slow magma, its planks glowing red-hot.'],
    ['桥中央放着一只还在冒烟的箱子。', 'A smoking crate sits in the middle of the bridge.'],
  ], [
    ['run', ['快速冲过桥去，顺手提起箱子', 'Dash across and snatch the crate'], ['鞋底被烫得发焦，但箱子里的好东西还在。', 'Your soles singe, but the crate\'s contents survive.'], 'gold-small'],
    ['wait', ['等桥面冷却一点再走', 'Wait for the bridge to cool'], ['等待时你调整了呼吸，感觉状态恢复了些。', 'While waiting you steady your breath and recover a little.'], 'heal-small'],
  ]),
  ev('event-3-02', 3, ['道廷的符文阵列', 'Synod Rune Array'], [
    ['墙上刻满了道廷的符文，组成一个缓缓旋转的阵列。', 'Synod runes cover the wall, forming a slowly turning array.'],
    ['阵列中心悬着一小块发光的晶石。', 'A small glowing crystal hangs at its center.'],
  ], [
    ['break', ['一剑劈碎阵列', 'Shatter the array with a blow'], ['符文炸开，晶石的能量灌入你的武器。', 'The runes burst; the crystal\'s energy pours into your weapon.'], 'buff-damage'],
    ['study', ['研究它的走向', 'Study the pattern'], ['你看懂了它的漏洞：能量会周期性地回流到施术者身上。', 'You see the flaw: the energy loops back to its caster.'], 'clue'],
  ]),
  ev('event-3-03', 3, ['熔炉旁的工匠亡魂', 'Smith\'s Shade by the Forge'], [
    ['一座还在燃烧的熔炉旁，站着一个半透明的工匠亡魂。', 'A translucent smith\'s shade stands beside a still-burning forge.'],
    ['他指了指炉台上的工具，又指了指自己的喉咙。', 'He points at the tools on the anvil, then at his throat.'],
  ], [
    ['drink', ['拿起台上的药瓶', 'Take the vial from the anvil'], ['药瓶还是温的，入口像一口烈火。', 'The vial is warm and goes down like fire.'], 'heal-small'],
    ['oil', ['给武器上一层炉油', 'Oil your weapon from the forge pot'], ['刀刃泛起暗红的光，握在手里更稳了。', 'The blade glows a dull red and sits steadier in your hand.'], 'buff-damage'],
  ]),
  ev('event-3-04', 3, ['被钉在墙上的盔甲', 'Armor Nailed to the Wall'], [
    ['一套崭新的骑士铠甲被钉在墙上，胸口嵌着一枚道廷的紫水晶。', 'A pristine suit of knight\'s armor is nailed to the wall, a Synod amethyst set in its chest.'],
    ['水晶还在缓慢地搏动，像一颗心脏。', 'The crystal pulses slowly, like a heart.'],
  ], [
    ['take', ['挖下水晶，给护甲充能', 'Pry out the crystal and charge your armor'], ['护盾表面浮起一层微光。', 'A faint sheen rises over your shield.'], 'buff-shield'],
    ['free', ['把铠甲放下来，摆正', 'Take the armor down and set it upright'], ['铠甲立在地上，像一位无声的守卫。', 'The armor stands on the floor, a silent guard.'], 'none'],
  ]),
  ev('event-3-05', 3, ['深渊裂隙', 'The Abyssal Fissure'], [
    ['地面裂开一道缝隙，紫色的雾气不断从里面渗出。', 'A fissure opens in the floor, leaking violet mist.'],
    ['雾中凝出一只没有眼睛的手，朝你摊开。', 'A palm forms out of the mist, eyeless, offered to you.'],
  ], [
    ['shake', ['握上去', 'Take its hand'], ['一股冷流窜进手臂，力量在血管里嗡嗡作响。', 'A cold current floods your arm; power hums through your veins.'], 'buff-damage'],
    ['reject', ['挥剑劈散它', 'Cut it apart'], ['雾气炸开，你感觉护盾也被震得更凝实了。', 'The mist bursts, and your shield hardens in response.'], 'buff-shield'],
  ]),
  ev('event-3-06', 3, ['空荡荡的王座', 'The Empty Throne'], [
    ['大厅尽头立着一座黑曜石王座，扶手上还留着新鲜的指痕。', 'A black obsidian throne stands at the hall\'s end, fresh fingermarks on its arms.'],
    ['王座脚下散落着几枚金币和半页写满字的纸。', 'A few coins and a half-written page lie at its foot.'],
  ], [
    ['coins', ['捡起金币', 'Pick up the coins'], ['金币入手冰凉。', 'The coins are cold to the touch.'], 'gold-small'],
    ['paper', ['读那半页纸', 'Read the half-page'], ['上面写着战时动员令：「净化骑士团全军进入最高戒备」。', 'It is a mobilization order: "Purifiers to highest alert."'], 'clue'],
  ]),
  ev('event-3-07', 3, ['祷告的修士', 'The Praying Monk'], [
    ['一名道廷修士跪在燃烧的蜡烛前，背对着你，纹丝不动。', 'A Synod monk kneels before a row of candles, back to you, motionless.'],
    ['他的祷词里反复念着：「门将开启，门将开启」。', 'His prayer repeats: "The door will open, the door will open."'],
  ], [
    ['silence', ['从背后悄悄解决他', 'Silence him from behind'], ['修士倒下前，怀里的烛台滚了出来，烛油还亮着。', 'As the monk falls, his candle scroll rolls free, still alight.'], 'energy-small'],
    ['listen', ['听他念完最后一句', 'Listen to the final line'], ['「……持火者将跪在门前。」你记住了这句话。', '"...and the fire-bearer shall kneel at the gate." You remember the words.'], 'clue'],
  ]),
  ev('event-3-08', 3, ['火中宝箱', 'Chest in the Flames'], [
    ['一只冒着烟的宝箱卡在两根燃烧的横梁之间。', 'A smoking chest is wedged between two burning beams.'],
    ['横梁随时可能塌下来。', 'The beams could come down any second.'],
  ], [
    ['grab', ['冲进去把它拖出来', 'Dash in and drag it out'], ['你险些被落下的横梁砸中，但箱子到手了。', 'A falling beam nearly clips you, but the chest is yours.'], 'gold-small'],
    ['cool', ['先用旁边的水桶浇灭火势', 'Douse the flames with the nearby bucket'], ['火灭了，箱子里只剩一些能用的能量碎片。', 'The fire dies. Only a few usable energy shards remain.'], 'energy-small'],
  ]),
  ev('event-3-09', 3, ['被封印的门扉', 'The Sealed Door'], [
    ['一扇刻着灰狼纹章的铁门紧闭着，门中央有一个手掌形状的凹槽。', 'An iron door engraved with the wolf sigil stands shut, a palm-shaped recess at its center.'],
    ['门后传来微弱的敲击声，三长两短。', 'Three slow knocks, two quick, come from behind it.'],
  ], [
    ['open', ['把手按进凹槽', 'Press your palm into the recess'], ['铁门缓缓打开，里面是一间小小的补给室。', 'The door swings open on a small supply room.'], 'heal-small'],
    ['listen', ['按同样的节奏敲回去', 'Answer with the same rhythm'], ['敲击声停了。门缝下推出来一块刻着祝福的符文片。', 'The knocking stops. A blessed rune slip slides out beneath the door.'], 'buff-shield'],
  ]),
  ev('event-3-10', 3, ['黑曜石的倒影', 'Obsidian Mirror'], [
    ['一面黑曜石镜子立在走廊中央，镜中的你披着绯红的披风。', 'An obsidian mirror stands mid-corridor. In it, you wear a crimson cloak.'],
    ['镜中人抬起手，向你递来一样东西。', 'Your reflection raises a hand and offers you something.'],
  ], [
    ['accept', ['伸手接过', 'Reach out and take it'], ['冰冷的触感一闪而逝，你的武器上多了一道暗红的纹路。', 'A cold touch flickers; a dark red vein marks your weapon.'], 'buff-damage'],
    ['refuse', ['移开视线，绕过去', 'Look away and walk past'], ['镜面在身后碎成细沙，一层薄光罩住了你的盾。', 'The mirror crumbles behind you; a thin sheen covers your shield.'], 'buff-shield'],
  ]),
  ev('event-3-11', 3, ['战地医院', 'Field Infirmary'], [
    ['一间被改成临时医疗室的房间，担架整齐排列，床单还是白的。', 'A room converted to a field infirmary, stretchers in neat rows, sheets still white.'],
    ['桌上留着一壶干净的水和几卷绷带。', 'A pitcher of clean water and rolls of bandage sit on the table.'],
  ], [
    ['treat', ['坐下来处理伤口', 'Sit and treat your wounds'], ['你包扎好伤口，重新绑紧护甲。', 'You bind your wounds and strap your armor tight again.'], 'heal-small'],
    ['search', ['翻找药柜', 'Search the medicine cabinet'], ['药柜里有几瓶浓缩的能量药水。', 'A few vials of concentrated energy tonic are in the cabinet.'], 'energy-small'],
  ]),
  ev('event-3-12', 3, ['无名的石碑', 'The Nameless Stele'], [
    ['走廊边立着一块无字石碑，基座被人反复擦得干干净净。', 'A blank stele stands by the corridor, its base polished clean by repeated wiping.'],
    ['碑前放着一小束早已干枯的野花。', 'A small bundle of long-dried wildflowers lies before it.'],
  ], [
    ['bow', ['放下一枚金币，低头致意', 'Set down a coin and bow your head'], ['煤球也学着你的样子低下头。你心里安静下来。', 'Soot mimics your bow. Your heart grows calm.'], 'heal-small'],
    ['touch', ['把手放在碑面上', 'Rest your hand on the stone'], ['碑面微微发热，像有谁在另一侧回握。', 'The stone warms, as if a hand clasped yours from the other side.'], 'buff-shield'],
  ]),
  ev('event-3-13', 3, ['绯红的酒', 'Crimson Wine'], [
    ['一只高脚杯盛着暗红色的液体，杯沿还挂着水珠。', 'A goblet holds dark red wine, beads of moisture on the rim.'],
    ['杯底压着一张字条：「敬即将到来的新主人」。', 'A note beneath it reads: "To the coming new master."'],
  ], [
    ['drink', ['一饮而尽', 'Drink it all'], ['酒液像熔岩一样滚过喉咙，浑身燃起一股燥热的战意。', 'It rolls down like lava, igniting a hot battle-fury.'], 'buff-damage'],
    ['pour', ['把酒倒在地上', 'Pour it out on the floor'], ['酒液落地，燃起一小片紫色火焰，周围的空气清新了些。', 'It hits the floor and flares violet; the air clears a little.'], 'energy-small'],
  ]),
  ev('event-3-14', 3, ['达里安女儿的手镯', 'The Daughter\'s Bracelet'], [
    ['一只小小的银手镯挂在墙上的钉子上，内侧刻着一只灰狼。', 'A small silver bracelet hangs on a wall nail, a grey wolf engraved inside.'],
    ['手镯下面的石缝里塞着半张地牢地图。', 'Half a dungeon map is jammed in the crack beneath it.'],
  ], [
    ['take', ['取走手镯和地图', 'Take the bracelet and map'], ['地图上标着「丙字七号」。你离她又近了一步。', 'The map marks "Block C, No. 7". You are one step closer to her.'], 'clue'],
    ['pocket', ['只收好手镯', 'Pocket only the bracelet'], ['冰冷的银镯贴着你的心口。', 'The cold silver rests against your chest.'], 'buff-shield'],
  ]),
  ev('event-3-15', 3, ['最后一道门', 'The Last Door'], [
    ['一扇巨大的黑曜石门挡在面前，门后传来岩浆翻涌的轰鸣。', 'A colossal obsidian door bars the way; magma roars behind it.'],
    ['门楣上刻着一行字：「灰烬之后，门将洞开。」', 'Above the lintel: "After the ash, the door opens wide."'],
  ], [
    ['push', ['推开石门', 'Push the door open'], ['热浪扑面，你把武器握得更紧。', 'Heat slams into you. You grip your weapon tighter.'], 'buff-damage'],
    ['rest', ['在门前做最后的休整', 'Rest one last time before the door'], ['你靠着门坐下，把一路上的事在脑中过了一遍。', 'You sit against the door and replay the road behind you.'], 'energy-small'],
  ]),
];

export const EVENTS_BY_ACT: Record<1 | 2 | 3, StoryEventDef[]> = {
  1: EVENTS.filter((e) => e.act === 1),
  2: EVENTS.filter((e) => e.act === 2),
  3: EVENTS.filter((e) => e.act === 3),
};

export const EVENT_BY_ID: Record<string, StoryEventDef> = EVENTS.reduce(
  (acc, e) => {
    acc[e.id] = e;
    return acc;
  },
  {} as Record<string, StoryEventDef>,
);
