/**
 * IRONCRYPT — Vol 1 Bestiary: 90 Unique Story-Bound Monsters (Act 01–10 × 9).
 *
 * Covers:
 *  - 90 distinct monsters tied to each Act's narrative biome & factions
 *  - 10 articulated skeleton animation templates (`Vol1RigTemplate`)
 *  - 16 distinct combat attack behaviors (`Vol1BehaviorId`)
 *  - 14 distinct enemy projectile visuals (`Vol1ProjectileStyle`)
 *  - Exact 3×3 sprite atlas cell mapping (`public/assets/sprites/vol1/actXX_mobs.png`)
 */

import type { EnemyType } from '../types';
import type { LocalizedText } from '../story/types';
import { ELITE_AFFIX_BY_ID } from './classes';

export type Vol1RigTemplate =
  | 'humanoid_melee'
  | 'humanoid_ranged'
  | 'heavy_shield'
  | 'floating_mage'
  | 'winged_flyer'
  | 'quadruped_beast'
  | 'slime_blob'
  | 'colossus_golem'
  | 'turret_pillar'
  | 'shadow_assassin';

export type Vol1BehaviorId =
  | 'slash_rush'
  | 'shield_bash'
  | 'spread_3'
  | 'sniper_line'
  | 'lob_pool'
  | 'boomerang_axe'
  | 'ring_8'
  | 'spiral_volley'
  | 'wall_charge'
  | 'blink_backstab'
  | 'suicide_burst'
  | 'cross_turret'
  | 'summon_adds'
  | 'support_buff'
  | 'cone_spray'
  | 'homing_arc';

export type Vol1ProjectileStyle =
  | 'bone_spear'
  | 'iron_bolt'
  | 'venom_glob'
  | 'holy_lance'
  | 'crimson_crescent'
  | 'spinning_axe'
  | 'frost_icicle'
  | 'oil_bomb'
  | 'ghost_wisp'
  | 'arc_orb'
  | 'shadow_wave'
  | 'sniper_beam'
  | 'ember_flame'
  | 'rock_boulder';

export interface Vol1MobDef {
  id: string;
  act: number;
  name: LocalizedText;
  lore: LocalizedText;
  spriteSheet: string;
  cellCol: 0 | 1 | 2;
  cellRow: 0 | 1 | 2;
  fallbackType: EnemyType;
  rigTemplate: Vol1RigTemplate;
  behavior: Vol1BehaviorId;
  projectileStyle: Vol1ProjectileStyle;
  accentColor: string;
  hp: number;
  speed: number;
  radius: number;
  cooldown: number;
}

type MobSeed = [
  id: string,
  zh: string,
  en: string,
  loreZh: string,
  loreEn: string,
  rig: Vol1RigTemplate,
  behavior: Vol1BehaviorId,
  proj: Vol1ProjectileStyle,
  color: string,
  hp: number,
  speed: number,
  radius: number,
  cd: number,
];

function fallbackForRig(rig: Vol1RigTemplate): EnemyType {
  switch (rig) {
    case 'humanoid_ranged':
      return 'goblin_sniper';
    case 'heavy_shield':
    case 'colossus_golem':
      return 'citadel_heavy';
    case 'floating_mage':
      return 'frost_mage';
    case 'turret_pillar':
      return 'cursed_turret';
    case 'slime_blob':
      return 'slime_bomber';
    case 'winged_flyer':
      return 'flame_imp';
    case 'quadruped_beast':
    case 'shadow_assassin':
      return 'bone_knight';
    default:
      return 'goblin_grunt';
  }
}

function buildActMobs(act: number, seeds: MobSeed[]): Vol1MobDef[] {
  const sheet = `assets/sprites/vol1/act${String(act).padStart(2, '0')}_mobs.png`;
  return seeds.map((s, idx) => ({
    id: s[0],
    act,
    name: { zh: s[1], en: s[2] },
    lore: { zh: s[3], en: s[4] },
    spriteSheet: sheet,
    cellCol: (idx % 3) as 0 | 1 | 2,
    cellRow: Math.floor(idx / 3) as 0 | 1 | 2,
    fallbackType: fallbackForRig(s[5]),
    rigTemplate: s[5],
    behavior: s[6],
    projectileStyle: s[7],
    accentColor: s[8],
    hp: s[9],
    speed: s[10],
    radius: s[11],
    cooldown: s[12],
  }));
}

export const VOL1_MOBS: Vol1MobDef[] = [
  // ======================== ACT 01 · 灰烬的召唤（雨夜墓廊） ========================
  ...buildActMobs(1, [
    ['m01_gravedigger_goblin', '掘尸地精', 'Gravedigger Goblin', '雨夜盗掘外墓的狡猾绿皮', 'Sly green-skinned scavenger digging fresh graves in the rain', 'humanoid_melee', 'slash_rush', 'rock_boulder', '#84cc16', 24, 90, 11, 1.7],
    ['m01_rustshield_skel', '锈盾骷髅卒', 'Rustshield Skeleton', '死守外廊大门的腐朽哨卒', 'Decayed tomb sentry gripping a corroded iron shield', 'heavy_shield', 'shield_bash', 'iron_bolt', '#94a3b8', 36, 78, 12, 2.0],
    ['m01_plague_bat', '腐雾蝙蝠', 'Plague Mist Bat', '吸入尸瘴后翼膜滴毒的夜蝠', 'Plague-soaked crypt bat dripping toxic mist', 'winged_flyer', 'spread_3', 'venom_glob', '#4ade80', 18, 112, 10, 1.8],
    ['m01_rubble_gargoyle', '碎石石像鬼', 'Rubble Gargoyle', '从墓门檐角苏醒的石翼哨兽', 'Awakened stone sentinel leaping from cemetery eaves', 'winged_flyer', 'wall_charge', 'rock_boulder', '#cbd5e1', 34, 92, 12, 2.1],
    ['m01_lantern_wisp', '坟灯提灯鬼', 'Lantern Wisp', '循着活人气息游荡的幽火引路魂', 'Graveyard phantom drifting behind a flickering lantern', 'floating_mage', 'homing_arc', 'ghost_wisp', '#fbbf24', 24, 70, 11, 2.0],
    ['m01_broken_spearman', '断矛巡墓兵', 'Broken Spearman', '长矛半折却仍机械刺击的亡卒', 'Undead watchman lunging with a snapped iron pike', 'humanoid_melee', 'slash_rush', 'bone_spear', '#38bdf8', 28, 92, 11, 1.8],
    ['m01_plague_rat', '墓道疫鼠', 'Crypt Plague Rat', '咬碎棺木成群扑咬的红眼恶鼠', 'Rabid red-eyed vermin swarming shattered coffins', 'quadruped_beast', 'wall_charge', 'venom_glob', '#f43f5e', 20, 118, 10, 1.6],
    ['m01_moss_slime', '苔藓软泥怪', 'Moss Crypt Ooze', '吞下无名骷髅的腐蚀苔胶体', 'Acidic graveyard moss ooze cradling a pale skull', 'slime_blob', 'lob_pool', 'venom_glob', '#22c55e', 30, 68, 12, 2.2],
    ['m01_gate_crossbowman', '铁栅弩手', 'Gate Crossbowman', '躲在铁门影处放冷箭的亡灵弩手', 'Shadowed undead marksman sniping from iron bars', 'humanoid_ranged', 'sniper_line', 'iron_bolt', '#ef4444', 22, 62, 11, 2.3],
  ]),

  // ======================== ACT 02 · 守墓者长廊（灰狼旧厅） ========================
  ...buildActMobs(2, [
    ['m02_broken_warden', '断刃守墓卫', 'Broken Warden', '灰狼军团旧部残存的甲胄骨卫', 'Remnant armored guard of the Gray Wolf garrison', 'humanoid_melee', 'slash_rush', 'iron_bolt', '#c99762', 34, 92, 12, 1.7],
    ['m02_chain_flailer', '铁笼链锤手', 'Chain Flailer', '抡动囚笼重链的看守亡灵', 'Dungeon jailer whirling a heavy iron ball and chain', 'heavy_shield', 'ring_8', 'rock_boulder', '#f59e0b', 40, 76, 13, 2.1],
    ['m02_tablet_golem', '碑铭石魔', 'Stele Tablet Golem', '铭刻灰狼誓言的活化墓碑魔像', 'Animated stone tablet inscribed with Gray Wolf oaths', 'colossus_golem', 'shield_bash', 'rock_boulder', '#eab308', 52, 58, 14, 2.2],
    ['m02_wolf_hound', '灰狼幽魂犬', 'Gray Wolf Hound', '伴随军团战死却不散去的冰蓝狼灵', 'Spectral cyan hound loyal to the fallen legion', 'quadruped_beast', 'wall_charge', 'ghost_wisp', '#38bdf8', 26, 124, 11, 1.6],
    ['m02_bell_acolyte', '铜铃咒术师', 'Bell Acolyte', '摇响丧钟招来坟卒的黑袍祭司', 'Dark acolyte ringing a bronze bell to summon dead', 'floating_mage', 'summon_adds', 'ghost_wisp', '#f59e0b', 30, 66, 11, 3.0],
    ['m02_halberd_skel', '长戟骨卫', 'Halberd Skeleton', '披着古铜肩甲的厅堂重戟骨兵', 'Bronze-pauldroned skeleton wielding a heavy halberd', 'humanoid_melee', 'slash_rush', 'bone_spear', '#cbd5e1', 34, 90, 12, 1.8],
    ['m02_rust_charger', '锈甲冲锋兵', 'Rust Charger', '戴着牛角铁盔埋头猛撞的重装兵', 'Horn-helmed heavy bruiser charging through halls', 'heavy_shield', 'wall_charge', 'iron_bolt', '#fb923c', 44, 84, 13, 2.0],
    ['m02_candelabra_imp', '烛台火精', 'Candelabra Imp', '从长廊铜烛台跃出的蜡焰小恶魔', 'Fiery wax imp springing from bronze wall sconces', 'winged_flyer', 'cone_spray', 'ember_flame', '#f97316', 24, 94, 10, 1.8],
    ['m02_crypt_stalker', '墓道潜影贼', 'Crypt Stalker', '隐没在石柱阴影里闪现背刺的贼影', 'Shadow cloak assassin blinking behind unwary foes', 'shadow_assassin', 'blink_backstab', 'shadow_wave', '#f43f5e', 28, 108, 11, 2.1],
  ]),

  // ======================== ACT 03 · 无名者墓穴（万人坑） ========================
  ...buildActMobs(3, [
    ['m03_nameless_husk', '无名骸骨兵', 'Nameless Husk', '万人坑里失落姓名与军籍的枯骨', 'Forgotten bone soldier stripped of name and ledger', 'humanoid_melee', 'slash_rush', 'bone_spear', '#d6d3d1', 32, 94, 11, 1.7],
    ['m03_shroud_wraith', '裹尸布怨灵', 'Shroud Wraith', '拖着泛绿尸布飘浮索命的怨鬼', 'Floating burial shroud phantom trailing emerald mist', 'floating_mage', 'homing_arc', 'ghost_wisp', '#4ade80', 30, 74, 11, 2.0],
    ['m03_ledger_mimic', '账簿纸傀儡', 'Ledger Mimic', '被抹去名字的军需名册化作的符纸魔', 'Animated parchment golem spun from erased ledgers', 'colossus_golem', 'spread_3', 'shadow_wave', '#34d399', 38, 72, 12, 1.9],
    ['m03_venom_maggot', '毒囊尸虫', 'Venom Grave Larva', '啃食腐棺膨胀成型的酸液巨蛆', 'Bloated toxic grave worm spitting acid globs', 'quadruped_beast', 'lob_pool', 'venom_glob', '#84cc16', 28, 86, 11, 1.9],
    ['m03_coffin_bearer', '锁棺掘墓人', 'Coffin Bearer', '背负铁链重棺缓步碾压的重怪', 'Hulking brute lugging a chained oak coffin', 'colossus_golem', 'shield_bash', 'rock_boulder', '#f59e0b', 56, 56, 14, 2.2],
    ['m03_musket_geist', '锈铁火枪鬼', 'Musket Geist', '举着老式燧发枪冷酷点射的骷髅枪手', 'Undead musketeer firing antique flintlock shots', 'humanoid_ranged', 'sniper_line', 'sniper_beam', '#ef4444', 28, 66, 11, 2.2],
    ['m03_bone_hurler', '碎骨投石魔', 'Bone Hurler', '由无数碎颅融合成的投骨石像', 'Ossuary bone cluster hurling jagged skull boulders', 'colossus_golem', 'lob_pool', 'rock_boulder', '#a3e635', 46, 60, 13, 2.1],
    ['m03_weeping_banshee', '哭丧女妖', 'Weeping Banshee', '发出八方哀鸣波纹震裂耳膜的幽魂', 'Mourning specter unleashing radial grief rings', 'floating_mage', 'ring_8', 'ghost_wisp', '#7dd3fc', 32, 72, 11, 2.2],
    ['m03_oil_urn_crawler', '尸油自爆罐', 'Oil Urn Crawler', '内盛长明尸油、贴近即炸裂的陶罐虫', 'Spider-legged funerary oil urn primed to detonate', 'slime_blob', 'suicide_burst', 'oil_bomb', '#f97316', 26, 98, 12, 1.5],
  ]),

  // ======================== ACT 04 · 屠村旧账（焦土废村） ========================
  ...buildActMobs(4, [
    ['m04_charred_villager', '焦炭村卫', 'Charred Villager', '焦黑龟裂却仍握斧护村的死者', 'Scorched villager revenant clutching a woodcutter axe', 'humanoid_melee', 'slash_rush', 'ember_flame', '#fb923c', 36, 92, 12, 1.7],
    ['m04_arson_zealot', '纵火狂徒', 'Arson Zealot', '高举火把四处泼洒火油的道廷纵火犯', 'Masked arsonist fanatic spraying burning pitch', 'floating_mage', 'cone_spray', 'ember_flame', '#f97316', 32, 76, 11, 1.8],
    ['m04_soot_scarecrow', '黑烟稻草人', 'Soot Scarecrow', '在焦土村口燃着鬼火摆动的稻草傀儡', 'Burning straw effigy twitching at the ruined gate', 'humanoid_melee', 'spread_3', 'ember_flame', '#fbbf24', 34, 80, 12, 1.9],
    ['m04_pitchfork_shade', '铁耙农夫魂', 'Pitchfork Shade', '被烧死的农夫化作持红热铁叉的冤魂', 'Smoky peasant phantom thrusting a red-hot fork', 'humanoid_melee', 'wall_charge', 'ember_flame', '#ef4444', 34, 96, 11, 1.9],
    ['m04_cinder_hound', '灰烬猎犬', 'Cinder Hound', '浑身燃着火鬃直扑猎物的焦土猎犬', 'Burning black hound with blazing ember mane', 'quadruped_beast', 'wall_charge', 'ember_flame', '#f97316', 30, 128, 11, 1.6],
    ['m04_raider_axeman', '血斧掠夺者', 'Raider Axeman', '挥出回旋重斧收割逃难者的暴徒', 'Brutal raider hurling a spinning bloodied greataxe', 'humanoid_ranged', 'boomerang_axe', 'spinning_axe', '#ef4444', 44, 82, 13, 2.0],
    ['m04_firepot_thrower', '火油投掷手', 'Firepot Thrower', '专向退路高抛火油坛的爆破兵', 'Incendiary sapper lobbing molten firepots', 'humanoid_ranged', 'lob_pool', 'oil_bomb', '#fb923c', 32, 68, 11, 2.1],
    ['m04_burnt_treant', '焦木树精', 'Burnt Treant', '吸满村灰复活的焦炭古树精魄', 'Charred gnarled treant bursting with molten sap', 'colossus_golem', 'ring_8', 'ember_flame', '#ea580c', 58, 54, 14, 2.2],
    ['m04_chime_phantom', '铃声幻影', 'Chime Phantom', '回荡着那晚铜铃余音的索命幻影', 'Phantom echoing the copper bell of that fateful night', 'floating_mage', 'ring_8', 'shadow_wave', '#fde047', 34, 78, 11, 2.0],
  ]),

  // ======================== ACT 05 · 净化骑士团（道廷前哨） ========================
  ...buildActMobs(5, [
    ['m05_synod_squire', '道廷见习枪骑', 'Synod Squire', '身披白银圣袍的道廷前哨长枪卒', 'Silver-tabarded inquisitor squire thrusting a lance', 'humanoid_melee', 'slash_rush', 'holy_lance', '#e2e8f0', 40, 96, 12, 1.7],
    ['m05_tribunal_xbow', '审判弩卫', 'Tribunal Arbalest', '用镀金重弩锁定异端精准点杀的弩卫', 'Gilded plate arbalest sniping with radiant bolts', 'humanoid_ranged', 'sniper_line', 'sniper_beam', '#fde047', 34, 66, 11, 2.2],
    ['m05_pyre_monk', '圣火焚典僧', 'Pyre Monk', '蒙目摇晃炽热金香炉的苦行僧', 'Blindfolded purifier monk swinging a blazing censer', 'floating_mage', 'spiral_volley', 'ember_flame', '#fbbf24', 36, 72, 12, 2.0],
    ['m05_silver_phalanx', '白银盾墙兵', 'Silver Phalanx', '高举圣印大盾稳步推进的重装圣骑', 'Tower-shield crusader advancing behind a holy ward', 'heavy_shield', 'shield_bash', 'holy_lance', '#f8fafc', 58, 66, 14, 2.0],
    ['m05_chain_justiciar', '律法锁链官', 'Chain Justiciar', '挥舞黄金枷锁镇压异议者的执律官', 'Church justiciar lashing sacred golden chains', 'humanoid_melee', 'spread_3', 'holy_lance', '#eab308', 42, 86, 12, 1.8],
    ['m05_seal_turret', '圣印炮台', 'Seal Pillar Turret', '立在圣殿十字路口的旋转光矛棱柱塔', 'Marble sanctuary pylon rotating beams of holy light', 'turret_pillar', 'cross_turret', 'holy_lance', '#fde047', 54, 0, 14, 1.5],
    ['m05_penitent_flagellant', '净罪鞭笞者', 'Penitent Flagellant', '以绯红荆棘鞭痛击敌人也痛击自身的狂徒', 'Iron-hooded zealot whipping scarlet thorn arcs', 'humanoid_melee', 'cone_spray', 'crimson_crescent', '#f43f5e', 38, 100, 11, 1.7],
    ['m05_choir_priest', '圣光牧师', 'Choir Priest', '吟唱圣歌为同袍恢复与加盾的唱诗班牧师', 'Sanctuary bishop mending allies with holy radiance', 'floating_mage', 'support_buff', 'holy_lance', '#38bdf8', 36, 68, 12, 2.5],
    ['m05_lance_templar', '骑枪冲锋官', 'Templar Charger', '驾驭机关银马贯阵冲锋的骑士团先锋', 'Armored silver warhorse templar charging in line', 'quadruped_beast', 'wall_charge', 'holy_lance', '#facc15', 52, 118, 14, 1.8],
  ]),

  // ======================== ACT 06 · 五百人的誓约（英灵战场） ========================
  ...buildActMobs(6, [
    ['m06_banner_revenant', '断旗英灵兵', 'Banner Revenant', '残旗不倒、鼓舞阵线不溃的战死旗手', 'Fallen standard-bearer rallying spectral soldiers', 'humanoid_melee', 'support_buff', 'bone_spear', '#f43f5e', 44, 88, 12, 2.3],
    ['m06_bastion_guard', '残盾重步兵', 'Bastion Heavy Guard', '持缺口大盾结成铁壁阵的五百人老兵', 'Scarred heavy veteran holding a battered greatshield', 'heavy_shield', 'shield_bash', 'iron_bolt', '#c99762', 60, 68, 14, 2.0],
    ['m06_wardrum_herald', '战鼓号角手', 'Wardrum Herald', '捶响血鼓令周边亡卒加速狂暴的鼓手', 'Horned drummer whipping fallen allies into frenzy', 'humanoid_melee', 'support_buff', 'crimson_crescent', '#fb923c', 40, 74, 12, 2.4],
    ['m06_oath_longbow', '誓约长弓手', 'Oath Longbowman', '在战壕阴影里搭箭狙杀的英灵神射', 'Hooded phantom archer drawing a tall war longbow', 'humanoid_ranged', 'sniper_line', 'iron_bolt', '#94a3b8', 36, 68, 11, 2.1],
    ['m06_warhorse_shade', '铁蹄战马灵', 'Warhorse Shade', '披着锈铁马铠冲阵踏碎石板的战马魂', 'Spectral armored warhorse trampling the ruins', 'quadruped_beast', 'wall_charge', 'rock_boulder', '#f97316', 44, 126, 13, 1.7],
    ['m06_bloodpike_phalanx', '血矛方阵兵', 'Bloodpike Phalanx', '染血长矛齐刺前方的旧军方阵卫卒', 'Veteran pikeman thrusting a blood-darkened pike', 'humanoid_melee', 'slash_rush', 'bone_spear', '#ef4444', 44, 94, 12, 1.7],
    ['m06_earthshaker', '裂地战锤手', 'Earthshaker Brute', '抡起巨锤砸出八方碎石冲击波的重战士', 'Colossal bronze brute smashing seismic shock rings', 'colossus_golem', 'ring_8', 'rock_boulder', '#fbbf24', 66, 56, 15, 2.2],
    ['m06_field_medic_ghost', '军医魂灵', 'Field Medic Ghost', '提着翡翠药灯在战场上抢救残魂的军医', 'Spectral plague-doctor tending fallen comrades', 'floating_mage', 'support_buff', 'ghost_wisp', '#4ade80', 38, 72, 11, 2.5],
    ['m06_stele_sentinel', '誓碑石卫', 'Oath Stele Sentinel', '刻满五百人姓名、自动向入侵者开火的石碑', 'Inscribed oath monolith firing radial guardian bolts', 'turret_pillar', 'cross_turret', 'ember_flame', '#f97316', 62, 0, 14, 1.45],
  ]),

  // ======================== ACT 07 · 血誓回廊（绯红密道） ========================
  ...buildActMobs(7, [
    ['m07_blood_zealot', '血契狂信徒', 'Blood Pact Zealot', '割掌立契、双匕如雨疾扑的绯红狂徒', 'Crimson-hooded fanatic lunging with twin blood knives', 'shadow_assassin', 'slash_rush', 'crimson_crescent', '#f43f5e', 44, 102, 11, 1.6],
    ['m07_crimson_dancer', '猩红刀舞者', 'Crimson Blade Dancer', '旋舞双弯刀泼洒绯红月牙弹幕的剑鬼', 'Swift crimson dancer spinning crescent blade volleys', 'humanoid_melee', 'spiral_volley', 'crimson_crescent', '#fb7185', 46, 98, 12, 1.8],
    ['m07_leech_fiend', '血蛭寄生兽', 'Blood Leech Fiend', '吸饱献祭之血四处溅射毒血的畸变蠕兽', 'Fanged blood leech beast leaping at warm targets', 'quadruped_beast', 'wall_charge', 'venom_glob', '#e11d48', 38, 118, 12, 1.7],
    ['m07_sanguine_priest', '鲜血祭司', 'Sanguine Priest', '捧着红宝石血杯唤出血仆助阵的大祭司', 'Horned blood lich summoning acolytes from a chalice', 'floating_mage', 'summon_adds', 'crimson_crescent', '#f43f5e', 44, 70, 12, 2.8],
    ['m07_iron_maiden', '铁处女傀儡', 'Iron Maiden Golem', '胸缝渗血、撞击后震出荆棘铁刺的刑具偶', 'Spiked iron torture sarcophagus marching heavily', 'colossus_golem', 'shield_bash', 'iron_bolt', '#be123c', 68, 56, 15, 2.1],
    ['m07_scarlet_assassin', '血刃刺客', 'Scarlet Assassin', '化作血雾瞬移至背后施放暗影波的刺客', 'Scarlet cloak killer blinking into blind spots', 'shadow_assassin', 'blink_backstab', 'shadow_wave', '#e11d48', 40, 114, 11, 1.9],
    ['m07_blood_ooze', '血池软泥魔', 'Blood Pool Ooze', '在祭坛地上炸出腐蚀血沼的暗红粘液怪', 'Bubbling crimson ooze lobbing corrosive blood pools', 'slime_blob', 'lob_pool', 'oil_bomb', '#dc2626', 46, 70, 13, 2.0],
    ['m07_candle_wraith', '红烛恶灵', 'Crimson Candle Wraith', '头顶三支血蜡喷出烈焰锥的吊灯亡灵', 'Chandelier phantom spraying crimson candle flames', 'floating_mage', 'cone_spray', 'ember_flame', '#fb923c', 40, 76, 12, 1.8],
    ['m07_pact_golem', '血咒魔像', 'Blood Pact Golem', '由黑曜与鲜血符文浇筑的密道守卫', 'Obsidian ritual golem pulsing with ruby sigils', 'colossus_golem', 'ring_8', 'crimson_crescent', '#f43f5e', 72, 54, 15, 2.1],
  ]),

  // ======================== ACT 08 · 被侵蚀的守望者（失控工坊） ========================
  ...buildActMobs(8, [
    ['m08_gear_automaton', '齿轮魔像', 'Clockwork Automaton', '失控工坊里齿轮咬合咔咔逼近的发条偶', 'Steam-driven bronze gear automaton marching steadily', 'colossus_golem', 'shield_bash', 'arc_orb', '#38bdf8', 58, 72, 13, 1.9],
    ['m08_corrupted_knight', '侵蚀铁骑士', 'Corrupted Iron Knight', '铠甲裂缝渗出蓝电的黑化铁卫', 'Armor-cracked sentinel leaking unstable arc lightning', 'heavy_shield', 'slash_rush', 'arc_orb', '#0ea5e9', 56, 86, 13, 1.8],
    ['m08_blight_mage', '蚀骨法师', 'Rune Blight Mage', '挥动不稳定蓝晶法杖释放螺旋电球的魔匠', 'Iron-masked runesmith casting spiraling arc orbs', 'floating_mage', 'spiral_volley', 'arc_orb', '#7dd3fc', 44, 72, 12, 1.9],
    ['m08_steam_bomber', '蒸汽爆裂偶', 'Steam Boiler Bomber', '锅炉超压冒烟、贴身引爆的高温自爆偶', 'Overpressurized brass boiler drone ready to explode', 'slime_blob', 'suicide_burst', 'oil_bomb', '#f97316', 40, 102, 12, 1.5],
    ['m08_rune_laser_tower', '符文镭射塔', 'Rune Laser Pylon', '工坊中枢旋转喷射穿甲光束的机械棱塔', 'Rotating bronze prism turret firing piercing beams', 'turret_pillar', 'cross_turret', 'sniper_beam', '#38bdf8', 68, 0, 14, 1.35],
    ['m08_tainted_smith', '腐化铁匠', 'Corrupted Forgesmith', '抡起红热铁砧锤砸地喷火的狂暴铁匠怪', 'Hulking corrupted smith slamming molten anvil rings', 'colossus_golem', 'ring_8', 'ember_flame', '#fb923c', 74, 60, 15, 2.0],
    ['m08_chain_dragger', '铁链拖行者', 'Chain Dragger Thrall', '拖拽带电重锚链横扫中距离的工坊奴偶', 'Armored workshop thrall whipping electrified chains', 'humanoid_melee', 'spread_3', 'arc_orb', '#38bdf8', 50, 82, 13, 1.8],
    ['m08_heavy_ironbeast', '黑铁重甲兽', 'Heavy Iron Warbeast', '喷吐高压蒸汽直线冲锋的机械铁牛兽', 'Horned mechanical iron bull charging at high speed', 'quadruped_beast', 'wall_charge', 'rock_boulder', '#94a3b8', 62, 114, 14, 1.8],
    ['m08_rift_parasite', '裂隙侵蚀体', 'Rift Parasite', '从铁砧裂隙钻出、发射追踪电弧的虚空体', 'Floating void-lightning parasite firing homing arcs', 'floating_mage', 'homing_arc', 'arc_orb', '#a5f3fc', 46, 80, 12, 1.9],
  ]),

  // ======================== ACT 09 · 钢铁守望者（主陵大殿） ========================
  ...buildActMobs(9, [
    ['m09_royal_greatsword', '禁卫大剑士', 'Royal Greatsword', '黑金王陵正殿挥舞镀金巨剑的皇家禁卫', 'Black-and-gold royal paladin sweeping a greatsword', 'humanoid_melee', 'slash_rush', 'holy_lance', '#facc15', 62, 92, 13, 1.7],
    ['m09_tomb_bulwark', '王陵巨盾卫', 'Tomb Royal Bulwark', '手持王家黑金塔盾正面冲撞的钢铁壁垒', 'Towering obsidian-gold bulwark guard slamming foes', 'heavy_shield', 'shield_bash', 'iron_bolt', '#eab308', 82, 64, 15, 2.0],
    ['m09_ballista_crawler', '铁棘弩车', 'Gilded Ballista Crawler', '蜘蛛铁足驱动的三连发王陵攻城重弩车', 'Spider-legged royal siege ballista firing triple bolts', 'quadruped_beast', 'spread_3', 'iron_bolt', '#fbbf24', 56, 76, 14, 1.8],
    ['m09_royal_arcanist', '亲卫法师', 'Royal Tomb Arcanist', '戴着黑金王冠咏唱日轮弹幕的宫廷死灵师', 'Crowned royal necromancer casting solar spirals', 'floating_mage', 'spiral_volley', 'holy_lance', '#fde047', 52, 74, 12, 1.8],
    ['m09_obsidian_axeman', '黑金战斧手', 'Obsidian Executioner', '掷出回旋月牙金斧切裂战场的王陵刽子手', 'Horned obsidian executioner hurling spinning gold axes', 'humanoid_ranged', 'boomerang_axe', 'spinning_axe', '#f59e0b', 64, 82, 14, 1.9],
    ['m09_stone_lion', '镇墓石狮', 'Guardian Stone Lion', '守卫达里安主陵、扑咬带冲击波的有翼石狮', 'Winged black-granite royal lion leaping at intruders', 'winged_flyer', 'wall_charge', 'rock_boulder', '#eab308', 68, 112, 14, 1.8],
    ['m09_furnace_warden', '铁火熔炉怪', 'Royal Furnace Golem', '胸膛燃着王室地火、近距喷吐扇形火浪的重偶', 'Black-iron magma furnace golem breathing fire cones', 'colossus_golem', 'cone_spray', 'ember_flame', '#f97316', 84, 56, 15, 1.9],
    ['m09_judge_twinblade', '裁决双刃卫', 'Royal Judge Twinblade', '金纹黑甲、闪现切后连斩的王庭裁决刺客', 'Gilded black-armor adjudicator blinking behind foes', 'shadow_assassin', 'blink_backstab', 'shadow_wave', '#fde047', 54, 116, 12, 1.8],
    ['m09_crown_guardian', '铁冠护法', 'Crown Warden Priest', '为整间王陵卫队叠加护盾与圣光的守护祭司', 'Gold-crowned sentinel priest shielding royal allies', 'floating_mage', 'support_buff', 'holy_lance', '#fbbf24', 58, 72, 13, 2.3],
  ]),

  // ======================== ACT 10 · 霜下低语（冰裂边缘） ========================
  ...buildActMobs(10, [
    ['m10_rime_skeleton', '初霜冰骸兵', 'Rime Frost Skeleton', '全身结满初霜持冰刃劈砍的冻土骷髅卒', 'Frost-crusted skeleton slashing with a glacial blade', 'humanoid_melee', 'slash_rush', 'frost_icicle', '#7dd3fc', 56, 94, 12, 1.7],
    ['m10_frost_wraith', '寒雾幽灵', 'Frost Mist Wraith', '挟带卷二冻气追踪活人热源的冰雾怨魂', 'Translucent ice-mist phantom firing homing frost wisps', 'floating_mage', 'homing_arc', 'frost_icicle', '#38bdf8', 50, 78, 12, 1.9],
    ['m10_snow_wolf', '霜狼猎手', 'Rime Direwolf', '背脊生满冰晶沿霜线扑杀的北境孤狼', 'Silver-white direwolf with icy spine spikes charging', 'quadruped_beast', 'wall_charge', 'frost_icicle', '#bae6fd', 48, 128, 12, 1.6],
    ['m10_glacier_beetle', '冰晶甲虫', 'Glacier Scarab', '振翅散布三向冻液弹幕的冰壳甲虫', 'Armored crystal ice scarab scattering frost volleys', 'winged_flyer', 'spread_3', 'frost_icicle', '#38bdf8', 52, 96, 12, 1.8],
    ['m10_frost_lantern_priest', '执灯冰祭司', 'Frost Lantern Priest', '仿效执灯人提着冻蓝魂灯唤出冰仆的祭司', 'Winter cultist priest summoning frost spirits', 'floating_mage', 'summon_adds', 'ghost_wisp', '#7dd3fc', 54, 70, 12, 2.8],
    ['m10_blizzard_archer', '寒风弓手', 'Blizzard Frost Archer', '在风雪中搭起寒晶长弓远距狙射的骨弓手', 'Fur-cloaked skeleton sniping with frozen ice arrows', 'humanoid_ranged', 'sniper_line', 'sniper_beam', '#bae6fd', 48, 68, 11, 2.1],
    ['m10_permafrost_brute', '冻土巨力怪', 'Permafrost Yeti Brute', '浑身挂满万年冰锥重砸震出八方冰刺的巨怪', 'Hulking glacier yeti smashing eight-way ice rings', 'colossus_golem', 'ring_8', 'frost_icicle', '#38bdf8', 86, 56, 15, 2.1],
    ['m10_icicle_imp', '冰锥浮灵', 'Icicle Crystal Imp', '围绕旋转冰刺高速旋射寒晶弹幕的元素体', 'Floating ice prism elemental firing spiraling icicles', 'floating_mage', 'spiral_volley', 'frost_icicle', '#e0f2fe', 48, 82, 11, 1.8],
    ['m10_frost_obelisk', '霜纹石像塔', 'Frost Rune Obelisk', '矗立于卷一与卷二边界发射十字冰镰的古碑塔', 'Frozen stone sentinel obelisk firing cross ice scythes', 'turret_pillar', 'cross_turret', 'frost_icicle', '#38bdf8', 74, 0, 14, 1.35],
  ]),
];

export const VOL1_MOB_BY_ID: Record<string, Vol1MobDef> = Object.fromEntries(
  VOL1_MOBS.map((m) => [m.id, m]),
);

export const VOL1_MOBS_BY_ACT: Record<number, Vol1MobDef[]> = {};
for (const mob of VOL1_MOBS) {
  (VOL1_MOBS_BY_ACT[mob.act] ??= []).push(mob);
}

/**
 * V1-Codex：归一 `meta.bestiaryKills`（90 怪图鉴击杀计数，meta v4 可选字段）。
 * 只保留 `VOL1_MOB_BY_ID` 合法键 + 正整数计数（小数四舍五入，0/负数/NaN 丢弃）；
 * 旧档缺字段 / 手改垃圾值一律收敛到 `{}`，导出/导入往返无损。
 */
export function normalizeBestiaryKills(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!(key in VOL1_MOB_BY_ID)) continue;
    const n = Number(value);
    if (!Number.isFinite(n)) continue;
    const rounded = Math.round(n);
    if (rounded >= 1) out[key] = rounded;
  }
  return out;
}

/* --------------------- V1-Combat-Juice: 铭牌 + 首杀 --------------------- */

/**
 * V1-Combat-Juice: elite nameplate for bestiary mobs — `★ 苔藓史莱姆 [铁壁]`.
 * Pure (no canvas): the FIRST rolled affix becomes a bracketed short tag in
 * the active language; no / unknown affix degrades to the bare ★ name. The
 * mob base name is already localized (engine passes the spawn-time name),
 * so vol-2/3 elites keep their legacy `· Suffix` plates untouched (红线:
 * this formatter is only called on vol-1 mobId elites).
 */
export function formatVol1EliteNameplate(baseName: string, affixes: string[] = [], lang: 'zh' | 'en' = 'en'): string {
  const primary = affixes.length ? ELITE_AFFIX_BY_ID[affixes[0]]?.name[lang] : undefined;
  return primary ? `★ ${baseName} [${primary}]` : `★ ${baseName}`;
}

/** Result of one bestiary kill bookkeeping step (pure, no engine state). */
export interface BestiaryDiscoveryTick {
  /** Updated kill-count map (persisted to meta.bestiaryKills). */
  kills: Record<string, number>;
  /** Non-null exactly when this kill moved the mob's count 0→1. */
  discovered: { mobId: string; discoveredCount: number; total: number } | null;
}

/**
 * V1-Combat-Juice: kill bookkeeping for the 90-mob bestiary.
 * Increments the mob's count and — exactly once per mobId, when the count
 * first moves 0→1 — returns a discovery payload carrying the running
 * distinct-discovered count out of `total` (VOL1_MOBS.length = 90).
 * Unknown mob ids never count (same guard as meta persistence).
 */
export function tickBestiaryKill(
  prev: Record<string, number> | undefined,
  mobId: string,
  total: number,
): BestiaryDiscoveryTick {
  const kills = { ...(prev ?? {}) };
  if (!VOL1_MOB_BY_ID[mobId]) return { kills, discovered: null };
  const before = kills[mobId] ?? 0;
  kills[mobId] = before + 1;
  if (before > 0) return { kills, discovered: null };
  const discoveredCount = VOL1_MOBS.reduce((n, m) => n + ((kills[m.id] ?? 0) > 0 ? 1 : 0), 0);
  return { kills, discovered: { mobId, discoveredCount, total } };
}

export function pickVol1MobForAct(act: number, rng: () => number = Math.random): Vol1MobDef {
  const list = VOL1_MOBS_BY_ACT[act] ?? VOL1_MOBS_BY_ACT[1];
  const idx = Math.max(0, Math.min(list.length - 1, Math.floor(rng() * list.length)));
  return list[idx];
}
