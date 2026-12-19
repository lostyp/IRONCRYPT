/**
 * IRONCRYPT — 卷一「石墓卷」装备 / 消耗品 / 关键证物数据 (M3-C).
 *
 * 设计契约 (bigger 派单 · 并行批 4; V1-Playtest-Fix 9 槽扩展):
 *   - **18 件卷一专属装备**（9 槽纸娃娃）：3 头盔 + 2 披风/肩甲 + 2 胸甲
 *     + 2 靴子 + 4 项链/护符 + 4 戒指（ring 自动落 ring1/ring2）。
 *   - **2 套卷一标志套装**：
 *       `set_warden_oath`    守墓骑士誓约套（3 件）
 *       `set_north_wanderer` 北境旅人套（3 件）
 *   - **5 种实战消耗品**：猩红血瓶 / 护盾充能剂 / 寒霜附魔油 / 灰烬附魔油 /
 *     锈蚀开锁器。
 *   - **6 件绑定第一卷主线的关键证物**（Act 01 → Act 09 隐藏分支）。
 *   - 每件装备 / 每件证物都带**真实铁墓世界观出处小传**（`lore`）：只写
 *     STORY_AND_PROGRESSION.md / M3_CONTENT_DESIGN.md 里已有的角色、势力与
 *     幕事件，不编新设定。
 *
 * 数值约束：全部折算为 `BuildModifier[]`，由 `BuildManager.rebuild(extra)`
 * 统一钳制（DR ≤ 50%、技能 CD ≤ 55% 等）。本文件不新增引擎通道。
 *
 * Not part of this file: 掉落点 / 商店摆位 / 分解音效 —— 引擎与圣所层。
 */

import type {
  ConsumableDef,
  EquipmentDef,
  EquipmentSetDef,
  KeyItemDef,
} from './types';

/* ------------------------------------------------------------------ */
/* 套装                                                               */
/* ------------------------------------------------------------------ */

/**
 * 守墓骑士誓约套（3 件）：灰狼誓约胸甲 / 誓约胫甲 / 灰狼团长印戒。
 * 主题：八百年前建团时立下的"开门之前先数人头"的誓。
 */
export const WARDEN_OATH_SET: EquipmentSetDef = {
  id: 'set_warden_oath',
  name: { zh: '守墓骑士誓约', en: 'Warden Oath' },
  desc: {
    zh: '八百年前立团时的旧誓：先数人头，再开门。三件齐备者，才配走进封印外殿。',
    en: 'The old oath of the Wardens, sworn eight hundred years ago: count the heads, then open the door.',
  },
  twoPiece: {
    name: { zh: '誓约的回响', en: 'Echo of the Oath' },
    desc: { zh: '2 件套：武器伤害 +6%，受到伤害 -4%。', en: '2-piece: +6% weapon damage, -4% damage taken.' },
    modifiers: [
      { stat: 'damage', op: 'add', value: 0.06 },
      { stat: 'damageReduction', op: 'add', value: 0.04 },
    ],
  },
  threePiece: {
    name: { zh: '灰狼的庇护', en: "The Gray Wolf's Ward" },
    desc: {
      zh: '3 件套：伤害 +8%，暴击率 +5%，最大护盾 +3，受到伤害 -5%。',
      en: '3-piece: +8% damage, +5% crit chance, +3 max shield, -5% damage taken.',
    },
    modifiers: [
      { stat: 'damage', op: 'add', value: 0.08 },
      { stat: 'critChance', op: 'add', value: 5 },
      { stat: 'maxShield', op: 'add', value: 3 },
      { stat: 'damageReduction', op: 'add', value: 0.05 },
    ],
  },
  accent: '#fde047',
};

/**
 * 北境旅人套（3 件）：北境旅人斗篷 / 旅人硬皮甲 / 北境兽牙坠。
 * 主题：主角"灰烬"从北境带出来的那一身——他一直以为自己只是路过。
 */
export const NORTH_WANDERER_SET: EquipmentSetDef = {
  id: 'set_north_wanderer',
  name: { zh: '北境旅人', en: 'North Wanderer' },
  desc: {
    zh: '从北境雪线一路穿到铁墓的一身旧行头。合身的人未必是骑士，但一定走过很长的路。',
    en: 'Old kit carried from the North road down into the crypt. It fits those who walked a long way.',
  },
  twoPiece: {
    name: { zh: '雪径', en: 'Snowline Path' },
    desc: { zh: '2 件套：移动速度 +5%，拾取范围 +15%。', en: '2-piece: +5% move speed, +15% pickup radius.' },
    modifiers: [
      { stat: 'moveSpeed', op: 'mul', value: 0.05 },
      { stat: 'pickupRadius', op: 'mul', value: 0.15 },
    ],
  },
  threePiece: {
    name: { zh: '猎手的耐心', en: "Hunter's Patience" },
    desc: {
      zh: '3 件套：宠物伤害 +20%，武器伤害 +5%，暴击率 +4%，异常状态持续 +15%。',
      en: '3-piece: +20% pet damage, +5% weapon damage, +4% crit chance, +15% status duration.',
    },
    modifiers: [
      { stat: 'petDamage', op: 'mul', value: 0.2 },
      { stat: 'damage', op: 'add', value: 0.05 },
      { stat: 'critChance', op: 'add', value: 4 },
      { stat: 'statusDuration', op: 'mul', value: 0.15 },
    ],
  },
  accent: '#7dd3fc',
};

/** 卷一全部套装。 */
export const EQUIPMENT_SETS: EquipmentSetDef[] = [WARDEN_OATH_SET, NORTH_WANDERER_SET];

/* ------------------------------------------------------------------ */
/* 装备 — 9 槽归位（V1-Playtest-Fix）：头盔 / 披风 / 胸甲 / 靴子         */
/* ------------------------------------------------------------------ */
/* 契约（老板试玩反馈 · 9 槽纸娃娃）：14 件旧装备全部按新槽位精确归位；   */
/* 旧档 accessory1/accessory2 由 normalizeInventoryState 无损迁移。      */

const VOL1_ARMOR: EquipmentDef[] = [
  {
    id: 'eq_warden_plate',
    slot: 'armor',
    rarity: 'epic',
    setId: WARDEN_OATH_SET.id,
    name: { zh: '灰狼誓约胸甲', en: 'Gray Wolf Oath Plate' },
    desc: { zh: '武器伤害 +6%，最大生命 +20，受到伤害 -5%。', en: '+6% weapon damage, +20 max HP, -5% damage taken.' },
    lore: {
      zh: '守墓骑士团开团时为部下打的制式胸甲，右胸的灰狼头被反复锤平又重新錾出——像是要把一句承诺压进铁里。三年前团长最后巡陵前，把自己那副留在了军械库最上层，编号 001，牌子上写着"未归还"。',
      en: 'Standard-issue plate from the founding of the Wardens. The gray wolf on the right breast has been hammered flat and re-chiselled so often it looks half-erased, as if the promise had to be pressed into the iron itself. Three years ago the captain left his own set on the top shelf of the armory, tag number 001: "NOT RETURNED".',
    },
    modifiers: [
      { stat: 'damage', op: 'add', value: 0.06 },
      { stat: 'maxHp', op: 'add', value: 20 },
      { stat: 'damageReduction', op: 'add', value: 0.05 },
    ],
    salvageSoulGems: 18,
    iconKey: 'eq_warden_plate',
  },
  {
    id: 'eq_warden_greaves',
    // V1-Playtest-Fix: 9 槽归位 — 胫甲属 boots 槽（原 accessory，誓约套仍可 3 件齐穿）。
    slot: 'boots',
    rarity: 'rare',
    setId: WARDEN_OATH_SET.id,
    name: { zh: '誓约胫甲', en: 'Oathbound Greaves' },
    desc: { zh: '移动速度 +4%，最大护盾 +2，护盾回复延迟 -0.4 秒。', en: '+4% move speed, +2 max shield, -0.4s shield regen delay.' },
    lore: {
      zh: '五百副空盔甲里唯一一双被主人穿到断带子的胫甲。甲裙内侧刻着每个人的名字和同一句话：「开门之前，先数一遍人头。」数到第五百的那天，外面的门被从外面锁上了。',
      en: 'The only pair among five hundred empty suits whose straps broke from wear. Inside the skirt, every owner cut the same line under their name: "Count the heads before you open the door." On the day the five hundred were counted, the gate was locked from the outside.',
    },
    modifiers: [
      { stat: 'moveSpeed', op: 'mul', value: 0.04 },
      { stat: 'maxShield', op: 'add', value: 2 },
      { stat: 'shieldDelay', op: 'add', value: -0.4 },
    ],
    salvageSoulGems: 12,
    iconKey: 'eq_warden_greaves',
  },
  {
    id: 'eq_rowan_pauldron',
    // V1-Playtest-Fix: 9 槽归位 — 肩甲属 cloak（披风/肩甲）槽。
    slot: 'cloak',
    rarity: 'rare',
    name: { zh: '残盾的独臂肩甲', en: "Rowan's One-Armed Pauldron" },
    desc: { zh: '最大生命 +18，暴击率 +3%，受到伤害 -4%。', en: '+18 max HP, +3% crit chance, -4% damage taken.' },
    lore: {
      zh: '罗文爵士在北境拒马战丢了一条手臂，也丢了这副肩甲。老兵"残盾"把它从雪里刨出来时，衬垫上全是血；后来他用铆钉把断口缀上，说另一只手还得留着端盾。',
      en: 'Sir Rowan lost an arm and this pauldron in the northern rearguard action. The old shield-bearer dug it out of the snow with the liner soaked through, then riveted the break shut — his other arm was still needed to hold the shield.',
    },
    modifiers: [
      { stat: 'maxHp', op: 'add', value: 18 },
      { stat: 'critChance', op: 'add', value: 3 },
      { stat: 'damageReduction', op: 'add', value: 0.04 },
    ],
    salvageSoulGems: 14,
    iconKey: 'eq_rowan_pauldron',
  },
  {
    id: 'eq_wanderer_cloak',
    slot: 'cloak',
    rarity: 'rare',
    setId: NORTH_WANDERER_SET.id,
    name: { zh: '北境旅人斗篷', en: 'North Wanderer Cloak' },
    desc: { zh: '移动速度 +6%，拾取范围 +20%，金币获取 +5%。', en: '+6% move speed, +20% pickup radius, +5% gold gain.' },
    lore: {
      zh: '北境商队最常走的一类货：双层毛毡衬狼毛，领口缝一枚劣质铜扣。灰烬身上这件是从自己的村子带出来的——他一直以为自己只是路过北境的佣兵，直到通缉令贴满驿站。',
      en: 'The most common cargo on the northern roads: felt lined with wolf fur, a cheap brass clasp at the throat. This one came out of Ash\'s own village — he had believed himself a mercenary merely passing through the North, right up to the day his poster reached every waystation.',
    },
    modifiers: [
      { stat: 'moveSpeed', op: 'mul', value: 0.06 },
      { stat: 'pickupRadius', op: 'mul', value: 0.2 },
      { stat: 'goldMult', op: 'mul', value: 0.05 },
    ],
    salvageSoulGems: 10,
    iconKey: 'eq_wanderer_cloak',
  },
  {
    id: 'eq_wanderer_leathers',
    // V1-Playtest-Fix: 9 槽归位 — 硬皮甲属 armor 槽（北境旅人套仍可 3 件齐穿）。
    slot: 'armor',
    rarity: 'rare',
    setId: NORTH_WANDERER_SET.id,
    name: { zh: '旅人硬皮甲', en: 'Wanderer Hard Leather' },
    desc: { zh: '最大能量 +15，武器伤害 +4%，技能冷却 -5%。', en: '+15 max energy, +4% weapon damage, -5% skill cooldown.' },
    lore: {
      zh: '北境猎户用的熟皮护具：硬、糙、挡得住狼牙与碎石，挡不住长矛。凯伦说它真正的用处不是挡刀，是让人在雪地里还能多走两里路——她靠这身皮甲从净化骑士团的火刑架下走出来。',
      en: 'Boiled hide used by northern hunters: hard, ugly, good against teeth and scree, useless against pikes. Kaelen says its real virtue is not stopping blades but letting a body walk two leagues further in the snow — she came down from the pyre in a set like this.',
    },
    modifiers: [
      { stat: 'maxEnergy', op: 'add', value: 15 },
      { stat: 'damage', op: 'add', value: 0.04 },
      { stat: 'skillCooldown', op: 'mul', value: -0.05 },
    ],
    salvageSoulGems: 11,
    iconKey: 'eq_wanderer_leathers',
  },
  {
    id: 'eq_march_boots',
    slot: 'boots',
    rarity: 'common',
    name: { zh: '雪线行军靴', en: 'Snowline March Boots' },
    desc: { zh: '移动速度 +5%，冲刺冷却 -0.2 秒。', en: '+5% move speed, -0.2s dash cooldown.' },
    lore: {
      zh: '守墓骑士团的制式行军靴，鞋底钉着铁掌，专为墓道里的积水与碎骨设计。穿过殉葬坑的人都说，脚下总有咔哒的响声——像有人跟在后面数步子。',
      en: 'Standard issue for the Wardens, iron-shod soles built for standing water and broken bone. Those who crossed the mass grave all say the same thing: there was always a clack behind them, as if someone were counting their steps.',
    },
    modifiers: [
      { stat: 'moveSpeed', op: 'mul', value: 0.05 },
      { stat: 'dashCooldown', op: 'add', value: -0.2 },
    ],
    salvageSoulGems: 6,
    iconKey: 'eq_march_boots',
  },
];

/* ------------------------------------------------------------------ */
/* 装备 — 新增 4 件（V1-Playtest-Fix）：头盔×3 + 皮甲×1                 */
/* 图标已由 bigger 本地 SD 产出入库（public/assets/icons/inventory/）。 */
/* ------------------------------------------------------------------ */

/** 卷一新增入门 / 套装头盔与学徒皮甲（铁墓哨兵制式）。 */
const VOL1_NEW_GEAR: EquipmentDef[] = [
  {
    id: 'eq_iron_sallet',
    slot: 'helm',
    rarity: 'common',
    name: { zh: '铁墓哨兵轻盔', en: 'Iron-Sentry Sallet' },
    desc: { zh: '最大生命 +1，受到伤害 -4%。', en: '+1 max HP, -4% damage taken.' },
    lore: {
      zh: '守墓骑士团哨兵的制式轻盔，护颊被磨得发亮——数人头的人总要第一个探进门缝里看。五百顶里只剩这一顶还留着系带，其余的都挂在空甲架上，等永远不会回来的人。',
      en: 'Standard-issue sentry sallet of the Wardens, the cheek guard polished bright by use — whoever counted the heads always peeked through the door crack first. Of five hundred helms, only this one still has its strap; the rest hang on empty racks, waiting for men who will never return.',
    },
    modifiers: [
      { stat: 'maxHp', op: 'add', value: 1 },
      { stat: 'damageReduction', op: 'add', value: 0.04 },
    ],
    salvageSoulGems: 5,
    iconKey: 'eq_iron_sallet',
  },
  {
    id: 'eq_warden_helm',
    slot: 'helm',
    rarity: 'epic',
    setId: WARDEN_OATH_SET.id,
    name: { zh: '灰狼誓约铁盔', en: 'Gray Wolf Oath Helm' },
    desc: { zh: '最大护盾 +2，受到伤害 -6%，暴击伤害 +10%。', en: '+2 max shield, -6% damage taken, +10% crit damage.' },
    lore: {
      zh: '团长的誓约铁盔。盔沿内侧刻着一圈小字：「先数人头，再开门。」达里安三年没戴过它——他说戴上就听得见五百个人在门后点名。盔顶的灰狼双角断了一只，是三年前那夜里磕的。',
      en: 'The captain\'s oath helm. A line is cut into the inner band: "Count the heads, then open the door." Darian has not worn it in three years — he says the moment it settles on his brow he can hear five hundred men answering roll call behind the gate. One of the gray wolf\'s horns broke the night they locked it.',
    },
    modifiers: [
      { stat: 'maxShield', op: 'add', value: 2 },
      { stat: 'damageReduction', op: 'add', value: 0.06 },
      { stat: 'critDamage', op: 'add', value: 0.1 },
    ],
    salvageSoulGems: 16,
    iconKey: 'eq_warden_helm',
  },
  {
    id: 'eq_cinder_hood',
    slot: 'helm',
    rarity: 'rare',
    setId: NORTH_WANDERER_SET.id,
    name: { zh: '灰烬巡墓兜帽', en: 'Cinder Barrow Hood' },
    desc: { zh: '移动速度 +8%，暴击率 +8%。', en: '+8% move speed, +8% crit chance.' },
    lore: {
      zh: '巡墓人在灰堆间穿行时戴的粗呢兜帽，帽檐缝着一圈防火麻线。北境的说法：火星落在兜帽上不死，人就能在灰烬里走完一整夜。凯伦说这帽子真正的用处是压低脸——巡墓人不希望被死者认出来。',
      en: 'A rough-felt hood the barrow-walkers pull low between the ash heaps, its brim stitched with fire-resistant hemp thread. The northern saying goes: if the sparks landing on your hood do not kill you, you can walk the ash all night. Kaelen says its true purpose is hiding the face — barrow-walkers prefer not to be recognised by the dead.',
    },
    modifiers: [
      { stat: 'moveSpeed', op: 'mul', value: 0.08 },
      { stat: 'critChance', op: 'add', value: 8 },
    ],
    salvageSoulGems: 11,
    iconKey: 'eq_cinder_hood',
  },
  {
    id: 'eq_recruit_brigandine',
    slot: 'armor',
    rarity: 'common',
    name: { zh: '铁墓学徒皮甲', en: 'Crypt-Recruit Brigandine' },
    desc: { zh: '最大生命 +1，最大护盾 +1。', en: '+1 max HP, +1 max shield.' },
    lore: {
      zh: '新兵入团第一天的学徒皮甲：内衬是旧箭袋拆的皮，铁片是从五百副空甲上撬下来的。军需官的账牌上记着它的去向——发给每一个说「我只是路过」的人。',
      en: 'A recruit\'s first brigandine, issued on day one: the lining is leather from an old quiver, the plates prised off five hundred empty suits. The quartermaster\'s tally tag records where they all went — issued to everyone who said "I am only passing through."',
    },
    modifiers: [
      { stat: 'maxHp', op: 'add', value: 1 },
      { stat: 'maxShield', op: 'add', value: 1 },
    ],
    salvageSoulGems: 4,
    iconKey: 'eq_recruit_brigandine',
  },
];

/* ------------------------------------------------------------------ */
/* 装备 — 8 件项链 / 戒指（9 槽归位）                                   */
/* ------------------------------------------------------------------ */

const VOL1_ACCESSORIES: EquipmentDef[] = [
  {
    id: 'eq_warden_signet',
    // V1-Playtest-Fix: 9 槽归位 — 印戒属 ring 槽（自动落 ring1/ring2）。
    slot: 'ring',
    rarity: 'legendary',
    setId: WARDEN_OATH_SET.id,
    name: { zh: '灰狼团长印戒', en: "The Captain's Gray Wolf Signet" },
    desc: { zh: '武器伤害 +8%，暴击率 +5%，暴击伤害 +10%，受到伤害 -3%。', en: '+8% weapon damage, +5% crit chance, +10% crit damage, -3% damage taken.' },
    lore: {
      zh: '达里安随身三年的团长印戒，内圈刻着一只衔盾的灰狼。印面已经磨得看不出纹路——封印外殿的老人说，他每夜都要摸一遍这枚戒指，才敢闭眼。',
      en: 'Darian wore the captain\'s signet for three years; inside the band, a gray wolf holding a shield. The seal face is worn past reading. Elders at the outer seal say he touched it every night before he could close his eyes.',
    },
    modifiers: [
      { stat: 'damage', op: 'add', value: 0.08 },
      { stat: 'critChance', op: 'add', value: 5 },
      { stat: 'critDamage', op: 'add', value: 0.1 },
      { stat: 'damageReduction', op: 'add', value: 0.03 },
    ],
    salvageSoulGems: 30,
    iconKey: 'eq_warden_signet',
  },
  {
    id: 'eq_wanderer_pendant',
    slot: 'amulet',
    rarity: 'epic',
    setId: NORTH_WANDERER_SET.id,
    name: { zh: '北境兽牙坠', en: 'Northern Fang Pendant' },
    desc: { zh: '宠物伤害 +18%，武器伤害 +3%，移动速度 +3%。', en: '+18% pet damage, +3% weapon damage, +3% move speed.' },
    lore: {
      zh: '一颗被磨到露出牙根的狼牙，用红绳穿着。煤球第一次看见它就炸了毛——北境的狼群从不为猎物留下牙，除非那是被敬畏的东西咬下来的。',
      en: 'A wolf\'s tooth worn down to the root, strung on a red cord. The cat bristled the first time he saw it: northern wolves do not leave teeth for prey, unless the tooth was taken from something they respected.',
    },
    modifiers: [
      { stat: 'petDamage', op: 'mul', value: 0.18 },
      { stat: 'damage', op: 'add', value: 0.03 },
      { stat: 'moveSpeed', op: 'mul', value: 0.03 },
    ],
    salvageSoulGems: 16,
    iconKey: 'eq_wanderer_pendant',
  },
  {
    id: 'eq_otto_tooth',
    slot: 'amulet',
    rarity: 'rare',
    name: { zh: '断齿铜钥坠', en: 'Broken-Tooth Key Pendant' },
    desc: { zh: '最大护盾 +3，护盾回复 +10%，拾取范围 +10%。', en: '+3 max shield, +10% shield regen, +10% pickup radius.' },
    lore: {
      zh: '门枢守卫·奥托的铜钥断在墓门里，断口却新得反常——像有人刚刚掰断它。守墓人后裔把那半截钥匙磨成坠子随身带着，说"门认得它，就认得你"。',
      en: 'Otto\'s bronze key snapped off in the crypt gate, and the fracture is bright in a way that three thousand years should not allow — as though it had just been broken. The gatekeeper\'s descendants ground the half-key into a pendant and carried it close: "The gate knows it. So it knows you."',
    },
    modifiers: [
      { stat: 'maxShield', op: 'add', value: 3 },
      { stat: 'shieldRegen', op: 'mul', value: 0.1 },
      { stat: 'pickupRadius', op: 'mul', value: 0.1 },
    ],
    salvageSoulGems: 9,
    iconKey: 'eq_otto_tooth',
  },
  {
    id: 'eq_kaelen_insignia',
    // V1-Playtest-Fix: 9 槽归位 — 碎徽属 ring 槽。
    slot: 'ring',
    rarity: 'rare',
    name: { zh: '净化骑士碎徽', en: 'Broken Purifier Insignia' },
    desc: { zh: '受到伤害 -5%，最大能量 +10，技能冷却 -6%。', en: '-5% damage taken, +10 max energy, -6% skill cooldown.' },
    lore: {
      zh: '道廷净化骑士团的白袍徽记，被人一刀劈成两半。凯伦把带着自己名字的那半枚缝在胸口三年，直到看清徽记背面那道不是别人留下的血。',
      en: 'The white-garbed insignia of the Synod\'s Purifiers, split down the middle by one clean cut. Kaelen kept the half that carried her name against her chest for three years, until she looked at the back of the badge and saw whose blood was on it.',
    },
    modifiers: [
      { stat: 'damageReduction', op: 'add', value: 0.05 },
      { stat: 'maxEnergy', op: 'add', value: 10 },
      { stat: 'skillCooldown', op: 'mul', value: -0.06 },
    ],
    salvageSoulGems: 9,
    iconKey: 'eq_kaelen_insignia',
  },
  {
    id: 'eq_lampwright_locket',
    slot: 'amulet',
    rarity: 'epic',
    name: { zh: '执灯人霜纹坠', en: 'Lampwright Frost Locket' },
    desc: { zh: '异常状态持续 +25%，护盾回复延迟 -0.6 秒，武器伤害 +3%。', en: '+25% status duration, -0.6s shield regen delay, +3% weapon damage.' },
    lore: {
      zh: '寒潮执灯人挂在颈上的霜纹铜坠，坠内封着一小撮不化的冰。守墓骑士团最后一名活着的哨兵，把灯举了三十年，也没有等到援兵——他临死前只说了一句："往霜里走，孩子的哭声在下面。"',
      en: 'A frost-grained copper locket the Lampwright wore at his throat, holding a pinch of ice that never melted. The last living sentinel of the Wardens carried his lantern for thirty years and no relief ever came; dying, he said only: "Go into the frost. The child is crying down there."',
    },
    modifiers: [
      { stat: 'statusDuration', op: 'mul', value: 0.25 },
      { stat: 'shieldDelay', op: 'add', value: -0.6 },
      { stat: 'damage', op: 'add', value: 0.03 },
    ],
    salvageSoulGems: 15,
    iconKey: 'eq_lampwright_locket',
  },
  {
    id: 'eq_tally_tag',
    slot: 'amulet',
    rarity: 'common',
    name: { zh: '军需官旧账铜牌', en: "Quartermaster's Tally Tag" },
    desc: { zh: '金币获取 +10%，魂晶获取 +5%，拾取范围 +15%。', en: '+10% gold, +5% soul gems, +15% pickup radius.' },
    lore: {
      zh: '圣所港旧军需官亡魂腰间的账牌，一笔一笔刻着守墓骑士团的每一份口粮。他死后仍在数：五百人，一日三餐，没有一个人回来销账。',
      en: 'The tally tag at the dead quartermaster\'s belt in Sanctuary Harbor, each ration of the Wardens cut into the brass in turn. He went on counting after death: five hundred men, three meals a day, and not one came back to strike the line.',
    },
    modifiers: [
      { stat: 'goldMult', op: 'mul', value: 0.1 },
      { stat: 'soulGemMult', op: 'mul', value: 0.05 },
      { stat: 'pickupRadius', op: 'mul', value: 0.15 },
    ],
    salvageSoulGems: 5,
    iconKey: 'eq_tally_tag',
  },
  {
    id: 'eq_whetstone_ring',
    // V1-Playtest-Fix: 9 槽归位 — 油石戒属 ring 槽。
    slot: 'ring',
    rarity: 'rare',
    name: { zh: '磨血油石戒', en: 'Blood-Oiled Whetstone Ring' },
    desc: { zh: '武器伤害 +5%，暴击率 +4%。', en: '+5% weapon damage, +4% crit chance.' },
    lore: {
      zh: '北境锻匠最便宜的货：一枚嵌着油石的铜戒。传说只要在磨刀时滴一滴血，刀就能自己咬进骨头。铁墓里的锻炉早冷了，这枚戒指却一直有人戴着。',
      en: 'The cheapest thing a northern smith sells: a copper band set with oilstone. The old claim is that a drop of blood on the stone while grinding makes the blade bite on its own. The forge fires in the crypt have long gone cold, yet somebody is still wearing this ring.',
    },
    modifiers: [
      { stat: 'damage', op: 'add', value: 0.05 },
      { stat: 'critChance', op: 'add', value: 4 },
    ],
    salvageSoulGems: 8,
    iconKey: 'eq_whetstone_ring',
  },
  {
    id: 'eq_oathstone_seal',
    // V1-Playtest-Fix: 9 槽归位 — 封蜡属 amulet 槽（老板派单：项链/护符）。
    slot: 'amulet',
    rarity: 'epic',
    name: { zh: '誓约石板封蜡', en: 'Oathstone Wax Seal' },
    desc: { zh: '最大生命 +25，受到伤害 -6%，护盾回复 +12%。', en: '+25 max HP, -6% damage taken, +12% shield regen.' },
    lore: {
      zh: '守墓骑士团最后一次点名时用的誓约石板，边缘剥下的封蜡。五个名字压在同一块蜡里，蜡至今是温的——誓约还没凉。',
      en: 'Wax flaked from the edge of the oathstone, where the Wardens were counted by name one last time. Five names pressed into one tablet of wax, and the wax is still warm: the oath has not cooled.',
    },
    modifiers: [
      { stat: 'maxHp', op: 'add', value: 25 },
      { stat: 'damageReduction', op: 'add', value: 0.06 },
      { stat: 'shieldRegen', op: 'mul', value: 0.12 },
    ],
    salvageSoulGems: 20,
    iconKey: 'eq_oathstone_seal',
  },
];

/** 卷一全部装备（9 槽：3 头盔 + 2 披风 + 2 胸甲 + 2 靴子 + 4 项链 + 4 戒指 = 18 件）。 */
export const VOL1_EQUIPMENT: EquipmentDef[] = [
  ...VOL1_ARMOR,
  ...VOL1_NEW_GEAR,
  ...VOL1_ACCESSORIES,
];

/* ------------------------------------------------------------------ */
/* 消耗品 — 5 种                                                       */
/* ------------------------------------------------------------------ */

export const VOL1_CONSUMABLES: ConsumableDef[] = [
  {
    id: 'cons_crimson_vial',
    name: { zh: '猩红血瓶', en: 'Crimson Vial' },
    desc: { zh: '立即回复 40 点生命。', en: 'Restore 40 HP immediately.' },
    effect: { kind: 'heal', amount: 40 },
    maxStack: 5,
    goldCost: 25,
  },
  {
    id: 'cons_shield_cell',
    name: { zh: '护盾充能剂', en: 'Shield Cell' },
    desc: { zh: '立即补充 3 点护盾（不超过上限）。', en: 'Restore 3 shield points (up to the maximum).' },
    effect: { kind: 'shield', amount: 3 },
    maxStack: 4,
    goldCost: 20,
  },
  {
    id: 'cons_frost_oil',
    name: { zh: '寒霜附魔油', en: 'Frost Enchanting Oil' },
    desc: { zh: '涂抹于武器：30 秒内命中附带霜冻。', en: 'Coat your weapon: hits chill for 30s.' },
    effect: { kind: 'enchant_frost', duration: 30, potency: 1 },
    maxStack: 3,
    goldCost: 35,
  },
  {
    id: 'cons_ash_oil',
    name: { zh: '灰烬附魔油', en: 'Ash Enchanting Oil' },
    desc: { zh: '涂抹于武器：30 秒内命中附带灼烧。', en: 'Coat your weapon: hits burn for 30s.' },
    effect: { kind: 'enchant_ash', duration: 30, potency: 1 },
    maxStack: 3,
    goldCost: 35,
  },
  {
    id: 'cons_rust_lockpick',
    name: { zh: '锈蚀开锁器', en: 'Rusty Lockpick' },
    desc: { zh: '可开一次符文锁或锈死的封印扣。', en: 'Opens one runic lock or one rusted seal-clasp.' },
    effect: { kind: 'lockpick', charges: 1 },
    maxStack: 3,
    goldCost: 40,
  },
];

/* ------------------------------------------------------------------ */
/* 关键证物 — 6 件（绑定第一卷主线）                                    */
/* ------------------------------------------------------------------ */

export const VOL1_KEY_ITEMS: KeyItemDef[] = [
  {
    id: 'key_otto_bronze_key',
    actSource: 1,
    name: { zh: '断齿铜钥', en: 'The Broken-Tooth Bronze Key' },
    desc: { zh: '门枢守卫·奥托的钥匙，断在墓门里。', en: 'Otto\'s key, snapped off inside the crypt gate.' },
    lore: {
      zh: '铜钥只剩半截，断口亮得像刚从谁手里掰断。三千年前它属于门枢守卫奥托——他守的不是门，是"谁也不许进去"这条规矩。守墓人后裔把断钥磨成坠子，说门认得它，就认得你。灰烬第一次把它按在石门上的那天，锁芯里传来一声很轻的、像是应答的咔哒。',
      en: 'Only half the key survives, and the break is bright as if it had just been twisted out of someone\'s grip. It belonged to Otto, warden of the gate — he guarded not the gate itself but the rule that nobody goes in. The gatekeeper\'s descendants ground it into a pendant: the gate knows it, so it knows you. The first time Ash pressed it to the stone, the lock core answered with one small, almost courteous click.',
    },
    storyFlagKey: 'key_otto_bronze',
    bindsHint: {
      zh: 'Act 01 · 圣所港雨夜 —— 奥托的石像门卫认得这半截铜钥；道廷前哨的符文囚笼也是同款锁。',
      en: 'Act 01 · Sanctuary Harbor — Otto\'s stone warden recognises the half-key; the Synod\'s rune cages use the same lock.',
    },
  },
  {
    id: 'key_wanted_poster',
    actSource: 1,
    name: { zh: '浸雨通缉令与火漆残片', en: 'Rain-Soaked Poster & Wax Fragment' },
    desc: { zh: '写着你名字的通缉令，背面粘着一角火漆。', en: 'A warrant with your name, and a corner of wax glued to its back.' },
    lore: {
      zh: '通缉令在雨里泡了不知多久，纸烂了，字却清楚：北境屠村，"元凶"灰烬。背面粘着一小片暗红火漆，压着一个看不清的印记——道廷的火漆，却不是道廷的纹样。Act 03 殉葬坑里凿痕桌旁的同一张纸残片还在，火漆凑齐之后，能看出那不是"杀你"的命令，是"把你钉在这里"的命令。',
      en: 'The warrant has been rained on so long the paper has gone to pulp, but the name is legible: the northern village, the "butcher" Ash. On the back, a scrap of dark red wax with an unreadable seal — Synod wax, but not a Synod device. A matching fragment lies on the chiselled desk in the mass grave at Act 03; joined, the seal reads not "kill him" but "keep him here".',
    },
    storyFlagKey: 'clue_wanted_poster',
    bindsHint: {
      zh: 'Act 03 · 殉葬坑凿痕桌 → Act 04 · 雪地废墟火漆残片：两片合上才读得出完整印记。',
      en: 'Act 03 · chiselled desk at the mass grave → Act 04 · wax fragment in the ruins: the full seal only reads when the two are joined.',
    },
  },
  {
    id: 'key_nameless_ledger',
    actSource: 3,
    name: { zh: '无名者名册残页', en: 'Page of the Nameless Ledger' },
    desc: { zh: '从名册上撕下来的一页，名字被凿去，只剩编号。', en: 'A page torn from the ledger, names chiselled away, only numbers left.' },
    lore: {
      zh: '殉葬坑的墓碑上，名字被一个个凿去——不是处决者的恶趣味，是有人系统地抹掉这五百人存在过的证据。名册残页是唯一没被凿干净的一页：栏位还在，编号还在（编号一路排到五百，没有跳过任何一个），名字的位置却是一片粗糙的凿痕。最后一行写着一行小字："点名仍在继续。"',
      en: 'On the stones of the mass grave the names have been chiselled away — not a killer\'s joke but systematic erasure of five hundred men\'s existence. This page is the one the chisel missed: the columns survive, the numbering survives (it runs all the way to five hundred without skipping a single), and where the names should be there is only rough gouged stone. The last line is written small: "The roll call continues."',
    },
    storyFlagKey: 'clue_nameless_ledger',
    bindsHint: {
      zh: 'Act 03 · 殉葬坑 —— 编号到五百、名字全空；与 Act 06 的五百誓约对照才能读出"外门被从外面锁上"。',
      en: 'Act 03 · the mass grave — numbered to five hundred, named by nobody; read it against the Act 06 oath to see the gate was locked from outside.',
    },
  },
  {
    id: 'key_synod_sealed_order',
    actSource: 4,
    name: { zh: '道廷净化密令', en: 'Sealed Synod Purification Order' },
    desc: { zh: '封蜡完整的净化令，落款却不是任何一位大祭司。', en: 'A sealed purification order whose signature belongs to no high priest.' },
    lore: {
      zh: 'Act 04 雪地废墟的焦痕和徽记还留着当夜的形状，Act 05 前哨的囚笼里却搜出这份密令。令上写的是"净化"，落款处盖着一枚圣眼徽记，但签名的笔迹既不属于米兰达，也不属于任何在册的净化骑士长——像是有人用一个已经死了的人的名义下令。凯伦看到最后一页时只说了半句："那晚带队的人，名单上早就死了。"',
      en: 'The scorch marks and the purifier badge in the Act 04 ruins still hold the shape of that night, yet this order was found in the rune cages of the Act 05 outpost. It reads "purify". The seal is the Holy Eye. The signature, however, is in a hand that belongs neither to Miranda nor to any purifier captain on record — someone issued orders in the name of a man already dead. Kaelen read the last page and said only half a line: "The officer who led that night has been dead for years."',
    },
    storyFlagKey: 'clue_synod_order',
    bindsHint: {
      zh: 'Act 04 · 雪地废墟 → Act 05 · 道廷前哨符文囚笼 —— 与凯伦的旧部对质才逼出署名那一页。',
      en: 'Act 04 · the ruins → Act 05 · the rune cages — only Kaelen\'s defection forces out the page with the signature.',
    },
  },
  {
    id: 'key_bloodoath_shard',
    actSource: 6,
    name: { zh: '五百人血誓残盾', en: 'Shield-Shard of the Five Hundred Oath' },
    desc: { zh: '从血誓回廊祭台拔下的盾缘，刻满名字。', en: 'A shield rim pulled from the oath altar, carved with names.' },
    lore: {
      zh: '祭台中央嵌着达里安的血誓徽记，血流未干；而盾缘上的五百个名字，是有人用刀尖一笔一笔刻上去的——刻在"开门"和"不开门"两种命令之间。盾缘内侧留着一行歪斜的字："他们让我们数人头，不是让我们数尸首。"那是罗文爵士的笔迹。',
      en: 'Darian\'s blood-oath medallion still sits in the altar with the blood not dry, and the five hundred names on the shield rim were cut one by one with a blade tip — between the order to open and the order not to. Inside the rim, in a shaky hand: "They told us to count heads, not to count corpses." Sir Rowan\'s hand.',
    },
    storyFlagKey: 'clue_bloodoath',
    bindsHint: {
      zh: 'Act 06 · 骑士团营地 —— 誓约石板上的封蜡与这枚盾缘同源；可拿去问罗文爵士的旧部。',
      en: 'Act 06 · the Warden camp — the wax on the oathstone and this rim are of one piece; take it to Rowan\'s old guard.',
    },
  },
  {
    id: 'key_darian_signet',
    actSource: 7,
    name: { zh: '灰狼团长印戒', en: "The Gray Wolf Captain's Signet" },
    desc: { zh: '内圈刻着衔盾的灰狼，印面已被磨平。', en: 'A gray wolf with a shield inside the band; the seal face worn flat.' },
    lore: {
      zh: '达里安把它留在了血誓回廊的祭台上，而不是带着走进封印外殿——他知道那扇门之后有什么。印章磨得看不出纹路，是因为他每夜都要摸一遍才敢闭眼。灰烬在 Act 08 的暗影里第一次看清它的形状：握它的人半边身体已经被侵蚀。',
      en: 'Darian left it on the oath altar in the blood-oath gallery rather than carry it through the outer seal — he knew what waited behind that door. The seal face is worn flat because he touched it every night before sleeping. Ash first read its shape in the shade of Act 08, on the hand of a man already half taken.',
    },
    storyFlagKey: 'key_darian_signet',
    bindsHint: {
      zh: 'Act 07 · 血誓回廊祭台取得 → Act 09 · 封印内殿：携印戒触发达里安战前隐藏分支（他会把徽记交到你手上）。',
      en: 'Taken at the Act 07 oath altar → Act 09 · the inner seal: carrying the signet opens Darian\'s pre-battle hidden branch, where he hands over his medallion.',
    },
  },
];

/* ------------------------------------------------------------------ */
/* Lookup maps                                                         */
/* ------------------------------------------------------------------ */

export const EQUIPMENT_BY_ID: Record<string, EquipmentDef> = Object.fromEntries(
  VOL1_EQUIPMENT.map((e) => [e.id, e]),
);

export const CONSUMABLE_BY_ID: Record<string, ConsumableDef> = Object.fromEntries(
  VOL1_CONSUMABLES.map((c) => [c.id, c]),
);

export const KEY_ITEM_BY_ID: Record<string, KeyItemDef> = Object.fromEntries(
  VOL1_KEY_ITEMS.map((k) => [k.id, k]),
);

export const EQUIPMENT_SET_BY_ID: Record<string, EquipmentSetDef> = Object.fromEntries(
  EQUIPMENT_SETS.map((s) => [s.id, s]),
);
