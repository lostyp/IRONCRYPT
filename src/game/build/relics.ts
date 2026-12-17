/**
 * IRONCRYPT — 30 in-run relics (M2). Data from docs/M2_RELICS_AND_PERKS.md
 * v1.1 (jackey) calibrated to real engine numbers (M2_BUILD_ARCHITECTURE_DRAFT
 * §3): critDamage increments on the engine's 1.85 baseline, maxEnergy is an
 * absolute add, thorns are ratio-based capped at maxShield × 30 per hit.
 */

import type { RelicDef } from './types';

export const RELICS: RelicDef[] = [
  /* ------------------------------ Common (9) ----------------------------- */
  {
    id: 'relic_compass',
    name: { zh: '铁锈罗盘', en: 'Rusted Compass' },
    desc: {
      zh: '每层开始时在地图上揭示传送门与宝箱房；金币拾取 +15%。',
      en: 'Reveals portal & treasure rooms on the map each floor; +15% gold.',
    },
    rarity: 'common',
    tags: ['util'],
    maxStacks: 1,
    modifiers: [{ stat: 'goldMult', op: 'mul', value: 0.15 }],
    triggers: [{ hook: 'on_floor_enter', effect: 'reveal_rooms', params: {} }],
    iconKey: 'relic_compass',
  },
  {
    id: 'relic_powder_pouch',
    name: { zh: '火药袋', en: 'Powder Pouch' },
    desc: { zh: '暴击率 +8%。', en: '+8% crit chance.' },
    rarity: 'common',
    tags: ['crit'],
    maxStacks: 1,
    modifiers: [{ stat: 'critChance', op: 'add', value: 8 }],
    iconKey: 'relic_powder_pouch',
  },
  {
    id: 'relic_bone_charm',
    name: { zh: '骨制护符', en: 'Bone Charm' },
    desc: { zh: '护盾回复速度 +15%。', en: '+15% shield regen speed.' },
    rarity: 'common',
    tags: ['shield'],
    maxStacks: 1,
    modifiers: [{ stat: 'shieldRegen', op: 'mul', value: 0.15 }],
    iconKey: 'relic_bone_charm',
  },
  {
    id: 'relic_frost_salt',
    name: { zh: '霜盐', en: 'Frost Salt' },
    desc: {
      zh: '冰冷/减速持续时间 +25%；普通弹命中施加 1 秒 8% 减速。',
      en: 'Chill/slow duration +25%; regular hits apply 1s of 8% slow.',
    },
    rarity: 'common',
    tags: ['status'],
    maxStacks: 1,
    modifiers: [{ stat: "statusDuration", op: "add", value: 0.25 }],
    triggers: [{ hook: 'on_hit', effect: 'apply_chill', params: { duration: 1, slow: 0.08 } }],
    iconKey: 'relic_frost_salt',
  },
  {
    id: 'relic_venom_sac',
    name: { zh: '毒囊', en: 'Venom Sac' },
    desc: { zh: '中毒持续时间 +25%，毒伤频率 +10%。', en: 'Poison duration +25%, tick rate +10%.' },
    rarity: 'common',
    tags: ['status'],
    maxStacks: 1,
    modifiers: [
      { stat: "statusDuration", op: "add", value: 0.25 },
    ],
    triggers: [{ hook: 'on_hit', effect: 'poison_tick_boost', params: { freq: 0.10 } }],
    iconKey: 'relic_venom_sac',
  },
  {
    id: 'relic_iron_plating',
    name: { zh: '铁皮', en: 'Iron Plating' },
    desc: { zh: '护盾存在时受到的伤害 -10%。', en: '-10% damage taken while shield is up.' },
    rarity: 'common',
    tags: ['shield'],
    maxStacks: 1,
    modifiers: [{ stat: 'damageReduction', op: 'add', value: 0.10, cond: 'shield_up' }],
    iconKey: 'relic_iron_plating',
  },
  {
    id: 'relic_spent_shell',
    name: { zh: '空弹壳', en: 'Spent Shell' },
    desc: { zh: '主动技能冷却 -8%。', en: '-8% skill cooldown.' },
    rarity: 'common',
    tags: ['summon'],
    maxStacks: 1,
    modifiers: [{ stat: 'skillCooldown', op: 'add', value: -0.08 }],
    iconKey: 'relic_spent_shell',
  },
  {
    id: 'relic_cat_bell',
    name: { zh: '猫铃', en: 'Cat Bell' },
    desc: {
      zh: '煤球攻击速度 +20%，拾取吸附范围 +25%。',
      en: 'Soot attacks 20% faster; pickup magnet range +25%.',
    },
    rarity: 'common',
    tags: ['summon'],
    maxStacks: 1,
    modifiers: [{ stat: "petDamage", op: "mul", value: 0.2 }, { stat: 'pickupRadius', op: 'mul', value: 0.25 }],
    triggers: [{ hook: 'pet_attack', effect: 'cat_attack_speed', params: { mult: 1.2 } }],
    iconKey: 'relic_cat_bell',
  },
  {
    id: 'relic_wind_feather',
    name: { zh: '风羽', en: 'Wind Feather' },
    desc: { zh: '移动速度 +6%，冲刺冷却 -10%。', en: '+6% move speed; dash cooldown -10%.' },
    rarity: 'common',
    tags: ['crit'],
    maxStacks: 1,
    modifiers: [
      { stat: 'moveSpeed', op: 'mul', value: 0.06 },
      { stat: 'dashCooldown', op: 'mul', value: -0.10 },
    ],
    iconKey: 'relic_wind_feather',
  },

  /* ------------------------------- Rare (10) ----------------------------- */
  {
    id: 'relic_hawks_eye',
    name: { zh: '鹰眼徽记', en: "Hawk's Eye" },
    desc: {
      zh: '暴击时产生 36px 小爆炸（40% 溅射伤害）。',
      en: 'Crits cause a 36px blast dealing 40% of the hit as splash.',
    },
    rarity: 'rare',
    tags: ['crit'],
    maxStacks: 1,
    triggers: [{ hook: 'on_crit', effect: 'crit_splash', params: { radius: 36, dmgPct: 0.4 } }],
    iconKey: 'relic_hawks_eye',
  },
  {
    id: 'relic_twin_bore',
    name: { zh: '双膛枪管', en: 'Twin-Bore Barrel' },
    desc: {
      zh: 'bullet/spread 武器弹丸数 +1（散布 +15%）。',
      en: '+1 projectile for bullet/spread weapons (spread +15%).',
    },
    rarity: 'rare',
    tags: ['crit'],
    maxStacks: 1,
    modifiers: [{ stat: 'projectiles', op: 'add', value: 1 }],
    iconKey: 'relic_twin_bore',
  },
  {
    id: 'relic_frostbite_lamp',
    name: { zh: '冻伤提灯', en: 'Frostbite Lamp' },
    desc: {
      zh: '冰冷/减速的敌人受到伤害 +20%；击杀冰冷敌人冻结周围 80px 敌人 1.2 秒。',
      en: 'Chilled enemies take +20% damage; killing a chilled enemy freezes foes within 80px for 1.2s.',
    },
    rarity: 'rare',
    tags: ['status'],
    maxStacks: 1,
    modifiers: [{ stat: 'damage', op: 'mul', value: 0.20, cond: 'target_chilled' }],
    triggers: [{ hook: 'on_kill', effect: 'freeze_nearby', params: { radius: 80, duration: 1.2, requireChilled: 1 } }],
    iconKey: 'relic_frostbite_lamp',
  },
  {
    id: 'relic_septic_tip',
    name: { zh: '腐毒针尖', en: 'Septic Tip' },
    desc: {
      zh: '中毒敌人死亡时把 50% 层数扩散给 100px 内敌人；毒伤频率 +20%。',
      en: 'Poisoned enemies spread 50% of their stacks within 100px on death; poison tick rate +20%.',
    },
    rarity: 'rare',
    tags: ['status'],
    maxStacks: 1,
    triggers: [
      { hook: 'on_kill', effect: 'poison_spread', params: { radius: 100, pct: 0.5 } },
      { hook: 'on_hit', effect: 'poison_tick_boost', params: { freq: 0.20 } },
    ],
    iconKey: 'relic_septic_tip',
  },
  {
    id: 'relic_thorn_mail',
    name: { zh: '荆棘甲', en: 'Thorn Mail' },
    desc: {
      zh: '护盾存在时反弹 25% 所受弹幕/近战伤害（单次 ≤ maxShield×30）；接触敌人反伤 = 武器基础伤害 ×40%/秒。',
      en: 'While shielded, reflect 25% of projectile/melee damage taken (≤ maxShield×30 per hit); contact reflect = 40% of weapon base damage / sec.',
    },
    rarity: 'rare',
    tags: ['shield'],
    maxStacks: 1,
    triggers: [
      { hook: 'on_player_damaged', effect: 'thorns', params: { pct: 0.25, contactDpsPct: 0.4 } },
    ],
    iconKey: 'relic_thorn_mail',
  },
  {
    id: 'relic_aegis_battery',
    name: { zh: '护盾电池', en: 'Aegis Battery' },
    desc: {
      zh: '护盾回复速度 +25%，回复延迟 -0.4 秒。',
      en: 'Shield regen +25%; regen delay -0.4s.',
    },
    rarity: 'rare',
    tags: ['shield'],
    maxStacks: 1,
    modifiers: [
      { stat: 'shieldRegen', op: 'mul', value: 0.25 },
      { stat: 'shieldDelay', op: 'add', value: -0.4 },
    ],
    iconKey: 'relic_aegis_battery',
  },
  {
    id: 'relic_soul_lantern',
    name: { zh: '引魂灯', en: 'Soul Lantern' },
    desc: {
      zh: '技能冷却 -12%；施放技能召唤 1 枚魂火（12 秒，伤害 = 武器 60%，自动追踪）。',
      en: '-12% skill cooldown; casting summons a soul fire (12s, 60% weapon damage, homing).',
    },
    rarity: 'rare',
    tags: ['summon'],
    maxStacks: 1,
    modifiers: [{ stat: 'skillCooldown', op: 'add', value: -0.12 }],
    triggers: [{ hook: 'on_skill_cast', effect: 'summon_soul_fire', params: { count: 1, duration: 12, dmgPct: 0.6 } }],
    iconKey: 'relic_soul_lantern',
  },
  {
    id: 'relic_clockwork_cat',
    name: { zh: '发条随从', en: 'Clockwork Cat' },
    desc: {
      zh: '煤球每 3 秒发射 1 枚追踪弹（武器伤害 70%）；煤球伤害 +25%。',
      en: 'Soot fires a homing shot every 3s (70% weapon damage); pet damage +25%.',
    },
    rarity: 'rare',
    tags: ['summon'],
    maxStacks: 1,
    modifiers: [{ stat: 'petDamage', op: 'mul', value: 0.25 }],
    triggers: [{ hook: 'pet_attack', effect: 'cat_shot', params: { interval: 3, dmgPct: 0.7 } }],
    iconKey: 'relic_clockwork_cat',
  },
  {
    id: 'relic_blood_quill',
    name: { zh: '猩红羽毛笔', en: 'Blood Quill' },
    desc: { zh: '暴击率 +6%，暴击伤害 +25%。', en: '+6% crit chance, +25% crit damage.' },
    rarity: 'rare',
    tags: ['crit'],
    maxStacks: 1,
    modifiers: [
      { stat: 'critChance', op: 'add', value: 6 },
      { stat: 'critDamage', op: 'add', value: 0.25 },
    ],
    iconKey: 'relic_blood_quill',
  },
  {
    id: 'relic_prism_round',
    name: { zh: '棱镜弹头', en: 'Prism Rounds' },
    desc: { zh: '子弹穿透 +1；对满血敌人伤害 +15%。', en: '+1 pierce; +15% damage to full-HP enemies.' },
    rarity: 'rare',
    tags: ['crit'],
    maxStacks: 1,
    modifiers: [
      { stat: 'pierce', op: 'add', value: 1 },
      { stat: 'damage', op: 'mul', value: 0.15, cond: 'target_full_hp' },
    ],
    iconKey: 'relic_prism_round',
  },

  /* ------------------------------- Epic (7) ------------------------------ */
  {
    id: 'relic_assassins_lens',
    name: { zh: '刺客透镜', en: "Assassin's Lens" },
    desc: {
      zh: '对生命值低于 35% 的敌人暴击伤害 +60%；暴击率 +8%。',
      en: '+60% crit damage to enemies below 35% HP; +8% crit chance.',
    },
    rarity: 'epic',
    tags: ['crit'],
    maxStacks: 1,
    modifiers: [
      { stat: 'critDamage', op: 'add', value: 0.60, cond: 'target_low_hp' },
      { stat: 'critChance', op: 'add', value: 8 },
    ],
    iconKey: 'relic_assassins_lens',
  },
  {
    id: 'relic_avalanche_core',
    name: { zh: '雪崩核心', en: 'Avalanche Core' },
    desc: {
      zh: '冰冷/冻结敌人死亡碎裂：110px 冰爆（武器伤害 60%）+1.5 秒冰冷。',
      en: 'Chilled/frozen enemies shatter on death: 110px ice blast (60% weapon damage) + 1.5s chill.',
    },
    rarity: 'epic',
    tags: ['status'],
    maxStacks: 1,
    triggers: [
      { hook: 'on_kill', effect: 'ice_shatter', params: { radius: 110, dmgPct: 0.6, chill: 1.5 } },
    ],
    iconKey: 'relic_avalanche_core',
  },
  {
    id: 'relic_plague_vial',
    name: { zh: '疫病烧瓶', en: 'Plague Vial' },
    desc: {
      zh: '中毒每跳 +12% 后续毒伤（叠 5 层）；中毒死亡留下 4 秒毒雾（每秒 25% 武器伤害）。',
      en: 'Poison ticks amplify +12% (5 stacks); poisoned death leaves a 4s cloud (25% weapon dmg / sec).',
    },
    rarity: 'epic',
    tags: ['status'],
    maxStacks: 1,
    triggers: [
      { hook: 'on_hit', effect: 'poison_amplify', params: { stackPct: 0.12, maxStacks: 5 } },
      { hook: 'on_kill', effect: 'poison_cloud', params: { radius: 80, duration: 4, dmgPct: 0.25 } },
    ],
    iconKey: 'relic_plague_vial',
  },
  {
    id: 'relic_retribution_aegis',
    name: { zh: '惩戒壁垒', en: 'Retribution Aegis' },
    desc: {
      zh: '护盾破裂释放 140px 冲击波（武器伤害 220%）并眩晕 0.8 秒（内置 8 秒冷却）。',
      en: 'On shield break: 140px shockwave (220% weapon damage) + 0.8s stun (8s internal cooldown).',
    },
    rarity: 'epic',
    tags: ['shield'],
    maxStacks: 1,
    triggers: [
      { hook: 'on_shield_break', effect: 'shockwave', params: { radius: 140, dmgPct: 2.2, stun: 0.8, cd: 8 } },
    ],
    iconKey: 'relic_retribution_aegis',
  },
  {
    id: 'relic_echo_sigil',
    name: { zh: '回响法阵', en: 'Echo Sigil' },
    desc: {
      zh: '技能 0.4 秒后以 55% 效果再触发一次；技能冷却 +15%。',
      en: 'Skills re-trigger once after 0.4s at 55% power; +15% skill cooldown.',
    },
    rarity: 'epic',
    tags: ['summon'],
    maxStacks: 1,
    modifiers: [{ stat: 'skillCooldown', op: 'add', value: 0.15 }],
    triggers: [{ hook: 'on_skill_cast', effect: 'echo_cast', params: { delay: 0.4, powerPct: 0.55 } }],
    iconKey: 'relic_echo_sigil',
  },
  {
    id: 'relic_phoenix_ember',
    name: { zh: '不死鸟余烬', en: 'Phoenix Ember' },
    desc: {
      zh: '每局一次：致命伤害时免死，恢复 50% 生命 + 2 秒无敌（触发后消耗；晚于应急护盾）。',
      en: 'Once per run: survive fatal damage, restore 50% HP + 2s invulnerability (consumed; triggers after Emergency Barrier).',
    },
    rarity: 'epic',
    tags: ['util'],
    maxStacks: 1,
    triggers: [{ hook: 'on_fatal', effect: 'revive', params: { healPct: 0.5, invuln: 2, priority: 2 } }],
    iconKey: 'relic_phoenix_ember',
  },
  {
    id: 'relic_magnet_core',
    name: { zh: '磁力核心', en: 'Magnet Core' },
    desc: {
      zh: '自动吸附所有掉落；金币与灵魂宝石 +25%；商店价格 -20%。',
      en: 'Auto-collect all drops; gold & soul gems +25%; shop prices -20%.',
    },
    rarity: 'epic',
    tags: ['util'],
    maxStacks: 1,
    modifiers: [
      { stat: 'pickupRadius', op: 'mul', value: 999 },
      { stat: 'goldMult', op: 'mul', value: 0.25 },
      { stat: 'soulGemMult', op: 'mul', value: 0.25 },
      { stat: 'shopPriceMult', op: 'mul', value: -0.2 },
    ],
    triggers: [{ hook: 'on_floor_enter', effect: 'magnet_all', params: {} }],
    iconKey: 'relic_magnet_core',
  },

  /* ----------------------------- Legendary (4) --------------------------- */
  {
    id: 'relic_oathbreakers_crest',
    name: { zh: '背誓者之冠', en: "Oathbreaker's Crest" },
    desc: {
      zh: '暴击向 2 名附近敌人弹射 50% 伤害弹丸；暴击率 +15%。',
      en: 'Crits bounce to 2 nearby enemies at 50% damage; +15% crit chance.',
    },
    rarity: 'legendary',
    tags: ['crit'],
    maxStacks: 1,
    modifiers: [{ stat: 'critChance', op: 'add', value: 15 }],
    triggers: [{ hook: 'on_crit', effect: 'crit_bounce', params: { targets: 2, dmgPct: 0.5 } }],
    iconKey: 'relic_oathbreakers_crest',
  },
  {
    id: 'relic_winters_verdict',
    name: { zh: '凛冬审判', en: "Winter's Verdict" },
    desc: {
      zh: '同一冰冷敌人命中 4 次：冻结 1.5 秒 + 150% 武器伤害碎冰；冰冷敌人死亡爆炸（100px，80%）。',
      en: '4 hits on the same chilled enemy: 1.5s freeze + 150% shatter; chilled enemies explode (100px, 80%).',
    },
    rarity: 'legendary',
    tags: ['status'],
    maxStacks: 1,
    triggers: [
      { hook: 'on_hit', effect: 'frost_verdict', params: { hits: 4, freeze: 1.5, dmgPct: 1.5 } },
      { hook: 'on_kill', effect: 'ice_explosion', params: { radius: 100, dmgPct: 0.8 } },
    ],
    iconKey: 'relic_winters_verdict',
  },
  {
    id: 'relic_carapace_crown',
    name: { zh: '甲壳王冠', en: 'Carapace Crown' },
    desc: {
      zh: '最大护盾 +2；护盾存在时反弹 35% 伤害，反弹的 50% 转为下次攻击附加伤害。',
      en: '+2 max shield; while shielded reflect 35% of damage taken, 50% of it added to your next attack.',
    },
    rarity: 'legendary',
    tags: ['shield'],
    maxStacks: 1,
    modifiers: [{ stat: 'maxShield', op: 'add', value: 2 }],
    triggers: [
      { hook: 'on_player_damaged', effect: 'thorns', params: { pct: 0.35, convertPct: 0.5 } },
    ],
    iconKey: 'relic_carapace_crown',
  },
  {
    id: 'relic_eclipse_idol',
    name: { zh: '蚀月神像', en: 'Eclipse Idol' },
    desc: {
      zh: '施放技能召唤 2 个幻影（各 +12% 全队伤害，最多 3 个）；技能冷却 -20%。',
      en: 'Casting summons 2 phantoms (each +12% team damage, max 3); -20% skill cooldown.',
    },
    rarity: 'legendary',
    tags: ['summon'],
    maxStacks: 1,
    modifiers: [{ stat: 'skillCooldown', op: 'add', value: -0.20 }],
    triggers: [{ hook: 'on_skill_cast', effect: 'phantoms', params: { count: 2, max: 3, dmgPctEach: 0.12 } }],
    iconKey: 'relic_eclipse_idol',
  },
];

export const RELIC_BY_ID: Record<string, RelicDef> = RELICS.reduce(
  (acc, r) => {
    acc[r.id] = r;
    return acc;
  },
  {} as Record<string, RelicDef>,
);

export const RELIC_RARITY_COUNTS = RELICS.reduce(
  (acc, r) => {
    acc[r.rarity] = (acc[r.rarity] || 0) + 1;
    return acc;
  },
  {} as Record<string, number>,
); // common 9 / rare 10 / epic 7 / legendary 4
