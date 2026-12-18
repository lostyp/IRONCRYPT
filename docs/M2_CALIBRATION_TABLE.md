# IRONCRYPT — M2 遗物 / 天赋 60 条校准表（work1 交付，随数据层自动对齐）

> 2026-12-18 · 本表为 `docs/M2_BUILD_ARCHITECTURE_DRAFT.md` §3.3 与 `docs/M2_RELICS_AND_PERKS.md` v1.2 引用的**逐条落地清单**。
> 生成方式：直接从 `src/game/build/relics.ts` / `perks.ts` 数据层导出（id / 数值与代码一一对应，防文档漂移）。
> 已拍板基线（bigger）：**暴击倍率 ×1.85**（非草案 ×1.75）· **Boss HP 520/700/900**（不参与层数缩放，M2 引擎侧待同步上调）· **精准 8 次三选一**（换层 1-2/1-3/2-2/2-3/3-2/3-3 + Boss 1-3/2-3，终战不弹）· **减伤 ≤50%** · **CD ≤55%** · **暴击溢出 >100% 按 ×0.005/点折算暴击伤害** · **反伤单次 ≤ maxShield×30** · **maxEnergy 绝对 +25**（非 +25%乘区）· **magnet_core 商店折扣挂 M3**（M2 先落地金币/宝石 +25%）。

## 引擎挂载点总览

| Hook | 引擎位置 |
|---|---|
| on_crit | damageEnemy 直击结算（弹丸 isCrit → 溅射/弹射/回能/节奏） |
| on_hit | updateProjectiles 直击段（涂层/爆裂；弹射/弹反/抗性为 stats 布尔） |
| on_kill | killEnemy（冻结扩散/冰爆/毒扩散/毒雾/回能/回血） |
| on_shield_break | damagePlayer 盾吸收段（冲击波；aegis_gate 溢出拦截） |
| on_skill_cast | triggerSkill（魂火/回响/幻影） |
| on_fatal | damagePlayer hp≤0：应急护盾 → 不死鸟余烬 → 真死亡 |
| on_room_clear | updateRoomTriggers cleared 段（field_repair 每 2 战斗房 1HP） |
| on_floor_enter | loadDungeonFloor（罗盘揭示/磁力吸附） |
| on_player_damaged | damagePlayer（荆棘反伤 computeThorns，≤ maxShield×30） |
| pet_attack | updatePet（猫铃攻速 ×1.2 / 发条随从 3s 追踪弹） |
| modifiers | computeRunStats(meta, build.stats)（data.ts，M2 新增派生层） |

## 30 遗物 × 30 天赋逐条落地值

| id | 名称 | 类别 | 机制（zh） | 落地数值 → 挂载 |
|---|---|---|---|---|
| `relic_compass` | 铁锈罗盘 / Rusted Compass | 遗物·common | 每层开始时在地图上揭示传送门与宝箱房；金币拾取 +15%。 | mods: goldMult +15%<br>trig: reveal_rooms() → loadDungeonFloor（floor:entered） |
| `relic_powder_pouch` | 火药袋 / Powder Pouch | 遗物·common | 暴击率 +8%。 | mods: critChance +8 |
| `relic_bone_charm` | 骨制护符 / Bone Charm | 遗物·common | 护盾回复速度 +15%。 | mods: shieldRegen +15% |
| `relic_frost_salt` | 霜盐 / Frost Salt | 遗物·common | 冰冷/减速持续时间 +25%；普通弹命中施加 1 秒 8% 减速。 | mods: statusDuration +25%<br>trig: apply_chill(duration=1,slow=0.08) → updateProjectiles 直击段 |
| `relic_venom_sac` | 毒囊 / Venom Sac | 遗物·common | 中毒持续时间 +25%，毒伤频率 +10%。 | mods: statusDuration +25%<br>trig: poison_tick_boost(freq=0.1) → updateProjectiles 直击段 |
| `relic_iron_plating` | 铁皮 / Iron Plating | 遗物·common | 护盾存在时受到的伤害 -10%。 | mods: damageReduction +10%（shield_up） |
| `relic_spent_shell` | 空弹壳 / Spent Shell | 遗物·common | 主动技能冷却 -8%。 | mods: skillCooldown -8% |
| `relic_cat_bell` | 猫铃 / Cat Bell | 遗物·common | 煤球攻击速度 +20%，拾取吸附范围 +25%。 | mods: petDamage +20%；pickupRadius +25%<br>trig: cat_attack_speed(mult=1.2) → updatePet |
| `relic_wind_feather` | 风羽 / Wind Feather | 遗物·common | 移动速度 +6%，冲刺冷却 -10%。 | mods: moveSpeed +6%；dashCooldown -10% |
| `relic_hawks_eye` | 鹰眼徽记 / Hawk's Eye | 遗物·rare | 暴击时产生 36px 小爆炸（40% 溅射伤害）。 | trig: crit_splash(radius=36,dmgPct=0.4) → damageEnemy 直击结算（弹丸 isCrit） |
| `relic_twin_bore` | 双膛枪管 / Twin-Bore Barrel | 遗物·rare | bullet/spread 武器弹丸数 +1（散布 +15%）。 | mods: projectiles +1 |
| `relic_frostbite_lamp` | 冻伤提灯 / Frostbite Lamp | 遗物·rare | 冰冷/减速的敌人受到伤害 +20%；击杀冰冷敌人冻结周围 80px 敌人 1.2 秒。 | mods: damage +20%（target_chilled）<br>trig: freeze_nearby(radius=80,duration=1.2,requireChilled=1) → killEnemy |
| `relic_septic_tip` | 腐毒针尖 / Septic Tip | 遗物·rare | 中毒敌人死亡时把 50% 层数扩散给 100px 内敌人；毒伤频率 +20%。 | trig: poison_spread(radius=100,pct=0.5) → killEnemy；poison_tick_boost(freq=0.2) → updateProjectiles 直击段 |
| `relic_thorn_mail` | 荆棘甲 / Thorn Mail | 遗物·rare | 护盾存在时反弹 25% 所受弹幕/近战伤害（单次 ≤ maxShield×30）；接触敌人反伤 = 武器基础伤害 ×40%/秒。 | trig: thorns(pct=0.25,contactDpsPct=0.4) → damagePlayer（computeThorns） |
| `relic_aegis_battery` | 护盾电池 / Aegis Battery | 遗物·rare | 护盾回复速度 +25%，回复延迟 -0.4 秒。 | mods: shieldRegen +25%；shieldDelay -40% |
| `relic_soul_lantern` | 引魂灯 / Soul Lantern | 遗物·rare | 技能冷却 -12%；施放技能召唤 1 枚魂火（12 秒，伤害 = 武器 60%，自动追踪）。 | mods: skillCooldown -12%<br>trig: summon_soul_fire(count=1,duration=12,dmgPct=0.6) → triggerSkill |
| `relic_clockwork_cat` | 发条随从 / Clockwork Cat | 遗物·rare | 煤球每 3 秒发射 1 枚追踪弹（武器伤害 70%）；煤球伤害 +25%。 | mods: petDamage +25%<br>trig: cat_shot(interval=3,dmgPct=0.7) → updatePet |
| `relic_blood_quill` | 猩红羽毛笔 / Blood Quill | 遗物·rare | 暴击率 +6%，暴击伤害 +25%。 | mods: critChance +6；critDamage +25% |
| `relic_prism_round` | 棱镜弹头 / Prism Rounds | 遗物·rare | 子弹穿透 +1；对满血敌人伤害 +15%。 | mods: pierce +1；damage +15%（target_full_hp） |
| `relic_assassins_lens` | 刺客透镜 / Assassin's Lens | 遗物·epic | 对生命值低于 35% 的敌人暴击伤害 +60%；暴击率 +8%。 | mods: critDamage +60%（target_low_hp）；critChance +8 |
| `relic_avalanche_core` | 雪崩核心 / Avalanche Core | 遗物·epic | 冰冷/冻结敌人死亡碎裂：110px 冰爆（武器伤害 60%）+1.5 秒冰冷。 | trig: ice_shatter(radius=110,dmgPct=0.6,chill=1.5) → killEnemy |
| `relic_plague_vial` | 疫病烧瓶 / Plague Vial | 遗物·epic | 中毒每跳 +12% 后续毒伤（叠 5 层）；中毒死亡留下 4 秒毒雾（每秒 25% 武器伤害）。 | trig: poison_amplify(stackPct=0.12,maxStacks=5) → updateProjectiles 直击段；poison_cloud(radius=80,duration=4,dmgPct=0.25) → killEnemy |
| `relic_retribution_aegis` | 惩戒壁垒 / Retribution Aegis | 遗物·epic | 护盾破裂释放 140px 冲击波（武器伤害 220%）并眩晕 0.8 秒（内置 8 秒冷却）。 | trig: shockwave(radius=140,dmgPct=2.2,stun=0.8,cd=8) → damagePlayer 盾吸收段 |
| `relic_echo_sigil` | 回响法阵 / Echo Sigil | 遗物·epic | 技能 0.4 秒后以 55% 效果再触发一次；技能冷却 +15%。 | mods: skillCooldown +15%<br>trig: echo_cast(delay=0.4,powerPct=0.55) → triggerSkill |
| `relic_phoenix_ember` | 不死鸟余烬 / Phoenix Ember | 遗物·epic | 每局一次：致命伤害时免死，恢复 50% 生命 + 2 秒无敌（触发后消耗；晚于应急护盾）。 | trig: revive(healPct=0.5,invuln=2,priority=2) → damagePlayer hp≤0 分支 |
| `relic_magnet_core` | 磁力核心 / Magnet Core | 遗物·epic | 自动吸附所有掉落；金币与灵魂宝石 +25%；商店价格 -20%。 | mods: pickupRadius +999；goldMult +25%；soulGemMult +25%；shopPriceMult -20%<br>trig: magnet_all() → loadDungeonFloor（floor:entered） |
| `relic_oathbreakers_crest` | 背誓者之冠 / Oathbreaker's Crest | 遗物·legendary | 暴击向 2 名附近敌人弹射 50% 伤害弹丸；暴击率 +15%。 | mods: critChance +15<br>trig: crit_bounce(targets=2,dmgPct=0.5) → damageEnemy 直击结算（弹丸 isCrit） |
| `relic_winters_verdict` | 凛冬审判 / Winter's Verdict | 遗物·legendary | 同一冰冷敌人命中 4 次：冻结 1.5 秒 + 150% 武器伤害碎冰；冰冷敌人死亡爆炸（100px，80%）。 | trig: frost_verdict(hits=4,freeze=1.5,dmgPct=1.5) → updateProjectiles 直击段；ice_explosion(radius=100,dmgPct=0.8) → killEnemy |
| `relic_carapace_crown` | 甲壳王冠 / Carapace Crown | 遗物·legendary | 最大护盾 +2；护盾存在时反弹 35% 伤害，反弹的 50% 转为下次攻击附加伤害。 | mods: maxShield +2<br>trig: thorns(pct=0.35,convertPct=0.5) → damagePlayer（computeThorns） |
| `relic_eclipse_idol` | 蚀月神像 / Eclipse Idol | 遗物·legendary | 施放技能召唤 2 个幻影（各 +12% 全队伤害，最多 3 个）；技能冷却 -20%。 | mods: skillCooldown -20%<br>trig: phantoms(count=2,max=3,dmgPctEach=0.12) → triggerSkill |
| `perk_keen_sight` | 锐利目光 / Keen Sight | 天赋·可叠3 | 暴击率 +8%。 | mods: critChance +8 |
| `perk_heavy_rounds` | 重击弹药 / Heavy Rounds | 天赋·可叠3 | 武器伤害 +15%。 | mods: damage +15% |
| `perk_rapid_fire` | 高速击发 / Rapid Fire | 天赋·可叠3 | 射速 +12%。 | mods: fireRate +12% |
| `perk_piercing_round` | 穿甲弹头 / Piercing Round | 天赋·可叠2 | 子弹穿透 +1。 | mods: pierce +1 |
| `perk_bullet_bounce` | 墙体弹射 / Ricochet Walls | 天赋·可叠1 | 子弹撞墙反弹 1 次（反弹后伤害 -30%）。彻底改变窄廊与散弹打法。 | trig: bullet_bounce(bounces=1,dmgMul=0.7) → updateProjectiles 直击段 |
| `perk_killing_rhythm` | 致命节奏 / Killing Rhythm | 天赋·可叠2 | 暴击后 3 秒内射速 +15%。 | trig: crit_frenzy(duration=3,fireRate=0.15) → damageEnemy 直击结算（弹丸 isCrit） |
| `perk_critical_surge` | 暴击回能 / Critical Surge | 天赋·可叠2 | 暴击回复 2 点能量（0.3 秒内置冷却）。 | trig: crit_energy(energy=2,icd=0.3) → damageEnemy 直击结算（弹丸 isCrit） |
| `perk_barrage_expansion` | 弹幕扩容 / Barrage Expansion | 天赋·可叠1 | bullet/spread 武器弹丸数 +1，散布 +10%。 | mods: projectiles +1 |
| `perk_explosive_tips` | 爆裂弹头 / Explosive Tips | 天赋·可叠2 | 子弹命中时 15% 概率产生 32px 小爆炸（40% 伤害）。 | trig: explosive_tips(chance=0.15,radius=32,dmgPct=0.4) → updateProjectiles 直击段 |
| `perk_melee_deflect` | 近战弹反 / Blade Deflect | 天赋·可叠1 | 近战挥砍可反弹/斩碎敌方弹幕。与刀系武器瞬间产生质变。 | trig: melee_deflect() → updateProjectiles 直击段 |
| `perk_frost_coating` | 寒霜涂层 / Frost Coating | 天赋·可叠2 | 所有攻击施加 1 秒 12% 减速（冰冷）；冰系武器效果 +15%。 | trig: apply_chill(duration=1,slow=0.12) → updateProjectiles 直击段 |
| `perk_venom_coating` | 剧毒涂层 / Venom Coating | 天赋·可叠2 | 所有攻击施加 3 秒中毒（2 点/秒）；毒系武器效果 +15%。 | trig: apply_poison(duration=3,dps=2) → updateProjectiles 直击段 |
| `perk_deep_chill` | 深寒 / Deep Chill | 天赋·可叠2 | 冰冷/减速强度 +8%，异常状态持续时间 +25%。 | mods: statusDuration +25%<br>trig: chill_strength(add=0.08) → updateProjectiles 直击段 |
| `perk_corrosive_spread` | 腐蚀扩散 / Corrosive Spread | 天赋·可叠1 | 中毒敌人死亡时向 40px 内敌人扩散中毒。 | trig: poison_spread(radius=40,pct=1) → killEnemy |
| `perk_shatter_shards` | 冰晶爆裂 / Shatter Shards | 天赋·可叠2 | 击杀冰冷/冻结敌人时产生 70px 冰爆（30% 伤害）。 | trig: ice_shatter(radius=70,dmgPct=0.3) → killEnemy |
| `perk_venom_harvest` | 蚀毒收割 / Venom Harvest | 天赋·可叠2 | 对中毒目标伤害 +12%；击杀中毒敌人回复 1 点能量。 | trig: kill_energy(energy=1,requirePoisoned=1) → killEnemy |
| `perk_hazard_ward` | 深渊抗性 / Abyssal Ward | 天赋·可叠1 | 免疫地面毒雾与冰冻/减速；对中毒或冰冷状态的敌人伤害 +15%。 | trig: hazard_ward(dmgPct=0.15) → updateProjectiles 直击段 |
| `perk_reinforced_aegis` | 加固护盾 / Reinforced Aegis | 天赋·可叠3 | 最大护盾 +1，护盾回复 +12%。 | mods: maxShield +1；shieldRegen +12% |
| `perk_quick_recharge` | 快速充能 / Quick Recharge | 天赋·可叠2 | 护盾开始回复的延迟 -20%。 | mods: shieldDelay -20% |
| `perk_thorned_plate` | 荆棘护甲 / Thorned Plate | 天赋·可叠2 | 反弹 15% 所受弹幕/近战伤害（单次 ≤ maxShield×30）；接触反伤 = 武器基础伤害 ×30%/秒。 | trig: thorns(pct=0.15,contactDpsPct=0.3) → damagePlayer（computeThorns） |
| `perk_shield_burst` | 护盾冲击 / Shield Burst | 天赋·可叠1 | 护盾破裂时释放 120px 冲击波（120% 武器伤害），冷却 8 秒。 | trig: shockwave(radius=120,dmgPct=1.2,cd=8) → damagePlayer 盾吸收段 |
| `perk_shield_gate` | 铁壁蓝盾 / Aegis Gate | 天赋·可叠1 | 护盾破裂时溢出伤害不再穿透到生命值，并给予 0.6 秒无敌。 | trig: aegis_gate(invuln=0.6) → damagePlayer 盾吸收段 |
| `perk_emergency_barrier` | 应急护盾 / Emergency Barrier | 天赋·可叠1 | 每局一次：致命伤害时保留 1 点生命 + 1.5 秒无敌（优先于不死鸟余烬触发）。 | trig: revive(healTo=1,invuln=1.5,priority=1) → damagePlayer hp≤0 分支 |
| `perk_vital_plating` | 生命加固 / Vital Plating | 天赋·可叠3 | 最大生命 +1。 | mods: maxHp +1 |
| `perk_field_repair` | 战地修整 / Field Repair | 天赋·可叠1 | 最多 1 层：每清理 2 个战斗房回复 1 点生命（空房/事件房不计）。 | trig: field_repair(roomsPerHeal=2,heal=1) → updateRoomTriggers cleared 段 |
| `perk_cold_focus` | 凝神专注 / Cold Focus | 天赋·可叠3 | 主动技能冷却 -12%（受 ≤55% 缩减上限约束）。 | mods: skillCooldown -12% |
| `perk_skill_amp` | 技能增幅 / Skill Amplifier | 天赋·可叠2 | 主动技能效果（伤害/持续）+20%。 | mods: skillPower +20% |
| `perk_soul_link` | 灵魂链接 / Soul Link | 天赋·可叠2 | 煤球/召唤物伤害 +30%。 | mods: petDamage +30% |
| `perk_energy_well` | 能量扩容 / Energy Well | 天赋·可叠2 | 最大能量 +25；能量碎片回复 +20%。 | mods: maxEnergy +25 |
| `perk_vital_siphon` | 生命汲取 / Vital Siphon | 天赋·可叠2 | 暴击击杀回复 1 点生命（每房间最多 3 次）。 | trig: crit_kill_heal(heal=1,perRoom=3) → killEnemy |
