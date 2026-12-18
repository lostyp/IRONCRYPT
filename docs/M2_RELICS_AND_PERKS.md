# IRONCRYPT — M2 遗物 / 过层三选一天赋 设定草案（v1.2）

> 2026-12-18 · jackey 起草；v1.1 按 bigger 评审修订；**v1.2 对齐 work1 `docs/M2_BUILD_ARCHITECTURE_DRAFT.md` 三项已拍板基线**（暴击倍率 ×1.85、Boss HP 520/700/900、全流程精准 8 次三选一）。
> 数值为基准草案（按现有 10 武器、6 升级线、猫伙伴、slow/poison 状态体系设计），work1 可按引擎单位换算微调，但请保持 **id / 名称 / 构筑标签 / 核心机制** 不变，方便文案与本地化对齐。
> 覆盖：**30 件局内遗物/恩赐**（4 档稀有度，支撑 4 条流派：暴击弹幕 / 冰毒异常 / 护盾反伤 / 技能召唤）+ **30 个过层三选一天赋**（每过一小关或 Boss 后 3 选 1）+ M2 推荐的 15 条代表事件与 6 碎片点位。

---

## 1. 构筑标签与数值基准

| 标签 | 中文 | 核心体验 | 主要属性 |
|---|---|---|---|
| `crit` | 暴击弹幕 | 高暴击 + 多弹 + 穿透/爆炸，火力覆盖 | critChance, critDamage, projectiles, pierce, fireRate |
| `status` | 冰毒异常 | 减速/冻结与中毒叠层，击杀扩散与引爆 | chill/slow, freeze, poison, statusDuration, statusDamage |
| `shield` | 护盾反伤 | 护盾循环、减伤与反伤/破盾冲击 | shieldMax, shieldRegen, damageReduction, thorns, breakShockwave |
| `summon` | 技能召唤 | 技能冷却/充能，猫与召唤物协同 | skillCooldown, skillPower, petDamage, summonDamage |
| `util` | 通用/生存 | 经济、移速、回复、续航 | hp, energy, moveSpeed, gold, soulGem, pickup |

**基准值（v1.2 按 `M2_BUILD_ARCHITECTURE_DRAFT.md` §3.1 实测对齐）**：玩家 HP 6 / Shield 5–6 / Energy 200 / SPD 164 / 技能 CD 1.45–4.5s；猫伙伴跟随攻击；武器类型：bullet/spread/melee/laser/rocket/homing/poison/cryo；已有状态：slow（减速）、poison（中毒）；武器 DPS 起点约 25、毕业约 95–99；敌人层数缩放 ×(1+floorIndex×0.14)。
- 暴击基线：暴击率按武器 `critChance`（如 10–30），**暴击伤害倍率以引擎实际值 ×1.85 为准**（非草案旧值 ×1.75）；`critDamage` 类遗物/天赋按 1.85 基线做加法增量（如 Blood Quill +0.25、Assassin's Lens +0.60 → 毕业约 2.7×）。
- Boss 基础血量（M2 已拍板）：**钢铁守望者 520 / 冰霜大巫妖 700 / 绯红霸主 900**（不参与层数缩放）。
- 护盾：有护盾值时受击优先扣盾，破裂后延迟回复。
- 技能：各英雄主动技能带 cooldown（现有 6 英雄）。
- 所有百分比默认加法叠加在对应属性上；标注“每层/最多 N 层”的为可叠加上限。

### 1.1 硬上限与触发顺序（bigger 评审定稿，防构筑崩坏）

| 规则 | 上限 / 顺序 |
|---|---|
| 减伤类（damageReduction） | 封顶 **≤ 50%** |
| 技能冷却缩减（skillCooldown） | 封顶 **≤ 55%** |
| 暴击率（critChance） | 可超过 100%；**超过 100% 的溢出部分按 50% 折算为暴击伤害（超暴击）** |
| 反伤 / 荆棘 / 接触伤害 | 不写死绝对点数；按 `maxShield` 或武器基础伤害倍率计算（见各条目）；单次反射伤害封顶 `maxShield × 30` |
| 复活顺序 | 同时持有「应急护盾」与「不死鸟余烬」时：**先触发应急护盾（保留 1 HP + 1.5s 无敌），消耗后再触发不死鸟余烬** |
| 回复类 | 每个房间/每局有明确次数上限（见各条目），避免无限续航 |

---

## 2. 局内遗物 / 恩赐（30 件）

**获取途径**：事件房（约 35% 奖励）、Boss 击败（必掉 1 件未满稀有度）、隐藏房（2-2 / 3-2）、精英怪小概率（~8%）。每局自然获得 3–5 件。
**稀有度分布**：普通 9 / 稀有 10 / 史诗 7 / 传说 4。同名遗物不重复掉落到已满层/已持有唯一件。

### 2.1 普通（Common，9 件）

| id | 中文名 | English | 标签 | 效果（草案） |
|---|---|---|---|---|
| `relic_compass` | 铁锈罗盘 | Rusted Compass | util | 每层开始时在地图上揭示传送门与宝箱房；金币拾取 +15%。 |
| `relic_powder_pouch` | 火药袋 | Powder Pouch | crit | 暴击率 +8%。 |
| `relic_bone_charm` | 骨制护符 | Bone Charm | shield | 护盾回复速度 +15%。 |
| `relic_frost_salt` | 霜盐 | Frost Salt | status | 冰冷/减速持续时间 +25%；普通弹命中也会施加 1 秒 8% 减速。 |
| `relic_venom_sac` | 毒囊 | Venom Sac | status | 中毒持续时间 +25%，毒伤频率 +10%。 |
| `relic_iron_plating` | 铁皮 | Iron Plating | shield | 护盾存在时受到的伤害 -10%。 |
| `relic_spent_shell` | 空弹壳 | Spent Shell | summon | 主动技能冷却 -8%。 |
| `relic_cat_bell` | 猫铃 | Cat Bell | summon | 煤球攻击速度 +20%，拾取吸附范围 +25%。 |
| `relic_wind_feather` | 风羽 | Wind Feather | crit | 移动速度 +6%，冲刺冷却 -10%。 |

### 2.2 稀有（Rare，10 件）

| id | 中文名 | English | 标签 | 效果（草案） |
|---|---|---|---|---|
| `relic_hawks_eye` | 鹰眼徽记 | Hawk's Eye | crit | 暴击时在目标处产生 36px 小爆炸，造成该次伤害 40% 的溅射伤害。 |
| `relic_twin_bore` | 双膛枪管 | Twin-Bore Barrel | crit | bullet/spread 武器弹丸数 +1（散弹弹丸数 +1），散布 +15%。 |
| `relic_frostbite_lamp` | 冻伤提灯 | Frostbite Lamp | status | 处于冰冷/减速的敌人受到伤害 +20%；击杀冰冷敌人冻结周围 80px 敌人 1.2 秒。 |
| `relic_septic_tip` | 腐毒针尖 | Septic Tip | status | 中毒敌人死亡时把 50% 层数扩散给 100px 内敌人；中毒跳伤频率 +20%。 |
| `relic_thorn_mail` | 荆棘甲 | Thorn Mail | shield | 护盾存在时反弹 25% 所受弹幕/近战伤害给攻击者（单次反射上限 = maxShield × 30）；接触敌人反伤 = 武器基础伤害 × 40% / 秒。 |
| `relic_aegis_battery` | 护盾电池 | Aegis Battery | shield | 护盾回复速度 +25%，且护盾开始回复的延迟 -0.4 秒。 |
| `relic_soul_lantern` | 引魂灯 | Soul Lantern | summon | 技能冷却 -12%；施放技能时额外召唤 1 枚魂火（持续 12 秒，伤害 = 武器伤害 60%，自动追踪）。 |
| `relic_clockwork_cat` | 发条随从 | Clockwork Cat | summon | 煤球每 3 秒发射 1 枚追踪弹（造成武器伤害 70%）；煤球伤害 +25%。 |
| `relic_blood_quill` | 猩红羽毛笔 | Blood Quill | crit | 暴击率 +6%，暴击伤害 +25%。 |
| `relic_prism_round` | 棱镜弹头 | Prism Rounds | crit | 子弹穿透 +1；对满血敌人伤害 +15%。 |

### 2.3 史诗（Epic，7 件）

| id | 中文名 | English | 标签 | 效果（草案） |
|---|---|---|---|---|
| `relic_assassins_lens` | 刺客透镜 | Assassin's Lens | crit | 对生命值低于 35% 的敌人暴击伤害 +60%；暴击率 +8%。 |
| `relic_avalanche_core` | 雪崩核心 | Avalanche Core | status | 冰冷/冻结敌人死亡时碎裂，造成武器伤害 60% 的 110px 范围冰伤并施加 1.5 秒冰冷。 |
| `relic_plague_vial` | 疫病烧瓶 | Plague Vial | status | 中毒每跳使目标后续毒伤 +12%（可叠 5 层）；中毒敌人死亡留下 4 秒毒雾（每秒造成武器伤害 25%）。 |
| `relic_retribution_aegis` | 惩戒壁垒 | Retribution Aegis | shield | 护盾破裂时释放 140px 冲击波（武器伤害 220%）并眩晕敌人 0.8 秒（内置冷却 8 秒）。 |
| `relic_echo_sigil` | 回响法阵 | Echo Sigil | summon | 主动技能在 0.4 秒后以 55% 效果再触发一次；技能冷却 +15%。 |
| `relic_phoenix_ember` | 不死鸟余烬 | Phoenix Ember | util | 每局一次：致命伤害时免死，恢复 50% 生命并获得 2 秒无敌（触发后消耗）。 |
| `relic_magnet_core` | 磁力核心 | Magnet Core | util | 自动吸附所有掉落；金币与灵魂宝石 +25%；商店价格 -20%（M2 以金币获取 +25% 生效，商店折扣挂钩 M3）。 |

### 2.4 传说（Legendary，4 件）

| id | 中文名 | English | 标签 | 效果（草案） |
|---|---|---|---|---|
| `relic_oathbreakers_crest` | 背誓者之冠 | Oathbreaker's Crest | crit | 暴击时向 2 名附近敌人弹射 50% 伤害的弹丸；暴击率 +15%。 |
| `relic_winters_verdict` | 凛冬审判 | Winter's Verdict | status | 对同一冰冷敌人命中 4 次将其冻结 1.5 秒并造成武器伤害 150% 的碎冰伤害；冰冷敌人死亡爆炸（100px，80% 伤害）。 |
| `relic_carapace_crown` | 甲壳王冠 | Carapace Crown | shield | 最大护盾 +2；护盾存在时反弹 35% 所受伤害，并将反弹伤害的 50% 转为下一次攻击的附加伤害。 |
| `relic_eclipse_idol` | 蚀月神像 | Eclipse Idol | summon | 施放技能额外召唤 2 个幻影（每个使全队伤害 +12%，最多 3 个）；技能冷却 -20%。 |

### 2.5 流派协同速查

| 流派 | 核心遗物（推荐起手/核心） | 玩法闭环 |
|---|---|---|
| 暴击弹幕 | Powder Pouch / Hawk's Eye / Twin-Bore / Assassin's Lens / Blood Quill / Oathbreaker's Crest | 高暴击 + 多弹 → 暴击溅射/弹射/回能 → 清屏 |
| 冰毒异常 | Frost Salt / Venom Sac / Frostbite Lamp / Septic Tip / Avalanche Core / Plague Vial / Winter's Verdict | 上冰/毒 → 增伤/冻结/碎裂/毒雾 → 连锁清场 |
| 护盾反伤 | Bone Charm / Iron Plating / Thorn Mail / Aegis Battery / Retribution Aegis / Carapace Crown | 高盾循环 → 减伤反伤 → 破盾冲击波 |
| 技能召唤 | Spent Shell / Cat Bell / Soul Lantern / Clockwork Cat / Echo Sigil / Eclipse Idol | 减 CD/双触发 → 猫+魂火+幻影群殴 |

---

## 3. 过层三选一天赋（30 个）

**触发（v1.2 锁定精准 8 次）**：从可用天赋池随机抽 3 个不同选项，玩家选 1；**选完立即生效（本局有效）**，不占遗物栏。全流程固定 8 次机会：
- 普通换层 6 次：**1-2、1-3、2-2、2-3、3-2、3-3**；
- Boss 胜利 2 次：**1-3 Boss、2-3 Boss**（选完并回满 1 点护盾）；
- 进入 2-1 / 3-1 不重复弹；3-3 终战（绯红霸主）后不再弹。

**抽取规则**：过滤已满层天赋；按当前已持有标签略微加权（保证流派可成型但不锁死）；1-2 首次三选一保证至少 1 个防御/续航类选项。不提供重抽。
**v1.1 关键改动**：移除经济类 `perk_lucky_coin` 与 3 个重叠纯数值天赋（`perk_summon_focus` / `perk_buffer_plating` / `perk_heavy_caliber`），替换为 4 个《元气骑士》招牌**机制改写型天赋**；`perk_field_repair` 削弱为最多 1 层、每清理 2 个战斗房回 1 HP。

### 3.1 攻击 / 暴击（10 个）

| id | 中文名 | English | 标签 | 效果（草案） | 最多层 |
|---|---|---|---|---|---|
| `perk_keen_sight` | 锐利目光 | Keen Sight | crit | 暴击率 +8% | 3 |
| `perk_heavy_rounds` | 重击弹药 | Heavy Rounds | crit | 武器伤害 +15% | 3 |
| `perk_rapid_fire` | 高速击发 | Rapid Fire | crit | 射速 +12% | 3 |
| `perk_piercing_round` | 穿甲弹头 | Piercing Round | crit | 子弹穿透 +1 | 2 |
| `perk_bullet_bounce` | 墙体弹射 | Ricochet Walls | crit | **（机制改写，1 层）子弹撞墙反弹 1 次**（反弹后伤害 -30%），彻底改变窄廊与散弹打法 | 1 |
| `perk_killing_rhythm` | 致命节奏 | Killing Rhythm | crit | 暴击后 3 秒内射速 +15% | 2 |
| `perk_critical_surge` | 暴击回能 | Critical Surge | crit | 暴击回复 2 点能量（0.3 秒内置冷却） | 2 |
| `perk_barrage_expansion` | 弹幕扩容 | Barrage Expansion | crit | bullet/spread 武器弹丸数 +1，散布 +10% | 1 |
| `perk_explosive_tips` | 爆裂弹头 | Explosive Tips | crit | 子弹命中时 15% 概率产生 32px 小爆炸（40% 伤害） | 2 |
| `perk_melee_deflect` | 近战弹反 | Blade Deflect | crit | **（机制改写，1 层）近战挥砍可反弹/斩碎敌方弹幕**（与刀系武器瞬间产生质变） | 1 |

### 3.2 异常与抗性（7 个）

| id | 中文名 | English | 标签 | 效果（草案） | 最多层 |
|---|---|---|---|---|---|
| `perk_frost_coating` | 寒霜涂层 | Frost Coating | status | 所有攻击施加 1 秒 12% 减速（冰冷）；冰系武器效果 +15% | 2 |
| `perk_venom_coating` | 剧毒涂层 | Venom Coating | status | 所有攻击施加 3 秒中毒（2 点/秒）；毒系武器效果 +15% | 2 |
| `perk_deep_chill` | 深寒 | Deep Chill | status | 冰冷/减速强度 +8%，异常状态持续时间 +25% | 2 |
| `perk_corrosive_spread` | 腐蚀扩散 | Corrosive Spread | status | 中毒敌人死亡时向 40px 内敌人扩散中毒 | 1 |
| `perk_shatter_shards` | 冰晶爆裂 | Shatter Shards | status | 击杀冰冷/冻结敌人时产生 70px 冰爆（30% 伤害） | 2 |
| `perk_venom_harvest` | 蚀毒收割 | Venom Harvest | status | 对中毒目标伤害 +12%；击杀中毒敌人回复 1 点能量 | 2 |
| `perk_hazard_ward` | 深渊抗性 | Abyssal Ward | status | **（机制改写，1 层）免疫地面毒雾与冰冻/减速；对中毒或冰冷状态的敌人伤害 +15%** | 1 |

### 3.3 护盾 / 生存（8 个）

| id | 中文名 | English | 标签 | 效果（草案） | 最多层 |
|---|---|---|---|---|---|
| `perk_reinforced_aegis` | 加固护盾 | Reinforced Aegis | shield | 最大护盾 +1，护盾回复 +12% | 3 |
| `perk_quick_recharge` | 快速充能 | Quick Recharge | shield | 护盾开始回复的延迟 -20%（受技能/护盾缩减对应上限约束） | 2 |
| `perk_thorned_plate` | 荆棘护甲 | Thorned Plate | shield | 反弹 15% 所受弹幕/近战伤害（单次上限 = maxShield × 30）；接触敌人反伤 = 武器基础伤害 × 30% / 秒 | 2 |
| `perk_shield_burst` | 护盾冲击 | Shield Burst | shield | 护盾破裂时释放 120px 冲击波（120% 武器伤害），冷却 8 秒 | 1 |
| `perk_shield_gate` | 铁壁蓝盾 | Aegis Gate | shield | **（机制改写，1 层）护盾破裂时溢出伤害不再穿透到生命值，并给予 0.6 秒无敌**（元气骑士式封神生存天赋） | 1 |
| `perk_emergency_barrier` | 应急护盾 | Emergency Barrier | util | 每局一次：致命伤害时保留 1 点生命并获得 1.5 秒无敌（**优先于不死鸟余烬触发**） | 1 |
| `perk_vital_plating` | 生命加固 | Vital Plating | util | 最大生命 +1 | 3 |
| `perk_field_repair` | 战地修整 | Field Repair | util | **（v1.1 削弱）最多 1 层：每清理 2 个战斗房回复 1 点生命**（空房/事件房不计） | 1 |

### 3.4 技能 / 召唤（5 个）

| id | 中文名 | English | 标签 | 效果（草案） | 最多层 |
|---|---|---|---|---|---|
| `perk_cold_focus` | 凝神专注 | Cold Focus | summon | 主动技能冷却 -12%（受技能冷却缩减 ≤55% 上限约束） | 3 |
| `perk_skill_amp` | 技能增幅 | Skill Amplifier | summon | 主动技能效果（伤害/持续）+20% | 2 |
| `perk_soul_link` | 灵魂链接 | Soul Link | summon | 煤球/召唤物伤害 +30% | 2 |
| `perk_energy_well` | 能量扩容 | Energy Well | summon | 最大能量 +25；能量碎片回复 +20% | 2 |
| `perk_vital_siphon` | 生命汲取 | Vital Siphon | util | 暴击击杀回复 1 点生命（每房间最多 3 次） | 2 |

> 合计：10 + 7 + 8 + 5 = **30 个天赋**。图标键 `perk_<id>` / `relic_<id>`，zh/en 见表中；ja/ko/es 留待 M5 前统一本地化（回退 en）。

## 4. M2 推荐的 15 条代表事件与 6 碎片点位

事件全部已在 `src/game/story/events.ts`（45 条：每幕 15 条）。M2 先接以下 15 条（每幕 5 条，覆盖回复/能量/金币/Buff/伏击/线索 6 类 effect）：

| 幕 | 事件 id | 标题 | 主要效果类型 |
|---|---|---|---|
| 1 | `event-1-01` | 公告栏上的通缉令 | clue |
| 1 | `event-1-02` | 垂死的守墓骑士 | heal-small / gold-small |
| 1 | `event-1-04` | 反锁的房间 | clue |
| 1 | `event-1-08` | 被拖走的骑士 | ambush / energy-small |
| 1 | `event-1-15` | 通向深坑的阶梯 | none / buff-damage |
| 2 | `event-2-01` | 冰封的哨兵 | buff-shield / heal-small |
| 2 | `event-2-02` | 冰面上的倒影 | gold-small / buff-shield |
| 2 | `event-2-04` | 冰原上的篝火 | heal-small / buff-damage |
| 2 | `event-2-07` | 废弃的军械架 | energy-small / buff-shield |
| 2 | `event-2-14` | 会说话的冰影 | gold-small / clue |
| 3 | `event-3-02` | 道廷的符文阵列 | buff-damage / clue |
| 3 | `event-3-05` | 深渊裂隙 | buff-damage / buff-shield |
| 3 | `event-3-09` | 被封印的门扉 | heal-small / buff-shield |
| 3 | `event-3-14` | 达里安女儿的手镯 | clue / buff-shield |
| 3 | `event-3-15` | 最后一道门 | buff-damage / energy-small |

**M2 结局可达口径（v1.1 修订）**：隐藏 Boss「深渊回响」排在 M3，因此 **M2 实机可达为 英雄 / 悲剧 / 救赎 3 个结局**，并在 3-1/事件中预埋 `crimsonPact` 线索；`resolveEnding` 的 4 结局判定逻辑已在 M1 单测覆盖，M3 接入「深渊回响」后 4/4 结局实机可达。

**档案碎片点位**：F1→1-1、F2→1-3 Boss 后、F3→2-1、F4→2-2 隐藏房、F5→3-1 祭坛前、F6→3-2 隐藏房/事件；对应文本与解锁阈值见 `src/game/story/fragments.ts`。

---

## 5. 数据与接口草案（v1.1 复合效果接口，供 work1 对齐）

> 实现目录提前约定为独立的 `src/game/build/{types.ts, relics.ts, perks.ts, buildManager.ts}`，通过 `gameBus` 协同，**绝不堆进 `engine.ts`**。遗物/天赋多为复合效果（如护盾电池同时改回盾速率与延迟、冻伤提灯同时增伤与击杀冻结），因此效果字段不再用单一 `effectKey`，拆成 `modifiers`（属性叠加）与 `triggers`（事件钩子）两类。

```ts
export type BuildTag = 'crit' | 'status' | 'shield' | 'summon' | 'util';
export type RelicRarity = 'common' | 'rare' | 'epic' | 'legendary';

export type BuildStatKey =
  | 'critChance' | 'critDamage' | 'damage' | 'fireRate' | 'projectiles' | 'pierce'
  | 'maxHp' | 'maxShield' | 'shieldRegen' | 'shieldDelay' | 'maxEnergy'
  | 'moveSpeed' | 'dashCooldown' | 'skillCooldown' | 'skillPower'
  | 'pickupRadius' | 'goldMult' | 'soulGemMult' | 'damageReduction';

export type BuildHookKey =
  | 'on_crit' | 'on_hit' | 'on_kill' | 'on_shield_break' | 'on_skill_cast'
  | 'on_fatal' | 'on_room_clear' | 'on_floor_enter' | 'pet_attack';

export interface BuildModifier {
  stat: BuildStatKey;
  op: 'add' | 'mul';        // add = 加法叠加；mul = 乘法（按 1 + value 计）
  value: number;
}

export interface BuildTrigger {
  hook: BuildHookKey;
  effect: string;           // 引擎效果名，如 'heal' | 'energy' | 'splash' | 'freeze' | 'shockwave' | 'summon' | 'revive'
  params: Record<string, number>;
}

export interface RelicDef {
  id: string;
  name: { zh: string; en: string };
  desc: { zh: string; en: string };
  rarity: RelicRarity;
  tags: BuildTag[];
  maxStacks: number;        // 多数 1（唯一）
  modifiers?: BuildModifier[];
  triggers?: BuildTrigger[];
  iconKey: string;
}

export interface PerkDef {
  id: string;
  name: { zh: string; en: string };
  desc: { zh: string; en: string };
  tags: BuildTag[];
  maxStacks: number;
  modifiers?: BuildModifier[];
  triggers?: BuildTrigger[];
  weight?: number;          // 抽取权重，默认 1
  iconKey: string;
}
```

**示例（复合效果）**
- `relic_aegis_battery`：`modifiers: [{stat:'shieldRegen', op:'mul', value:0.25}]` + `modifiers: [{stat:'shieldDelay', op:'add', value:-0.4}]`（按引擎单位）。
- `relic_frostbite_lamp`：`modifiers: [{stat:'damage', op:'mul', value:0.20, condition:'target_chilled'}]`（若引擎不支持条件修饰，则用 `on_hit` trigger 实现增伤）+ `triggers: [{hook:'on_kill', effect:'freeze_nearby', params:{radius:80, duration:1.2}}]`。
- `perk_shield_gate`：仅 trigger/标记：`triggers: [{hook:'on_shield_break', effect:'aegis_gate', params:{invulnSeconds:0.6}}]`（由 BuildManager 在护盾破裂结算处拦截溢出伤害）。
- `perk_bullet_bounce` / `perk_melee_deflect`：`triggers: [{hook:'on_hit' ...}]` 或引擎弹道/近战模块读取 `hazard` 标记；work1 可按引擎实际扩展 `effect` 名，但请保持 `modifiers/triggers` 结构。

**效果接入**：`BuildManager` 订阅 `gameBus` 事件（楼层进入/房间清理/暴击/命中/击杀/破盾/施放技能/致命伤/pet_attack），统一维护当前 run 的 `relics`、`perks` 层数与派生 `BuildStats`；处理 §1.1 的硬上限与触发顺序（应急护盾 → 不死鸟余烬、减伤 ≤50%、技能 CD 缩减 ≤55%、暴击 >100% 溢出按 50% 转暴伤）。
**UI**：3 选 1 弹窗为独立 `PerkChoiceModal`（命名暂停栈 `perk`，焦点栈在 StoryOverlay 之下、HubModal 之上或互斥）；HUD/暂停菜单显示遗物图标 + hover 说明；Codex 增加遗物/天赋图鉴页签（可 M3 补）。
**数值验收**：4 条流派各能在 2–3 件核心遗物 + 对应天赋下成型；单局时长保持 25–35 分钟；不出现无限循环/无敌（急救类每局限 1 次，回复类有内置冷却/房间上限）；work1 提交 M2 接口/数值表时按现引擎真实敌人 HP / 武器 DPS 校准（反伤类一律倍率化）。

---

## 6. 评审结论与待办（v1.1）

**已确认（bigger 评审）**
1. 数值基线待 work1 M2 草案按真实敌人 HP / 武器 DPS 校准；反伤类全部倍率化（按 `maxShield` 或武器基础伤害），硬上限与复活顺序见 §1.1。
2. `perk_lucky_coin` 已移除，替换为 4 个机制改写型天赋（`perk_melee_deflect` / `perk_bullet_bounce` / `perk_shield_gate` / `perk_hazard_ward`）；`perk_field_repair` 改为最多 1 层、每清理 2 个战斗房回 1 HP。
3. M2 实机可达 3 结局（英雄/悲剧/救赎）+ `crimsonPact` 线索预埋；`resolveEnding` 4 结局逻辑由 M1 单测覆盖，M3「深渊回响」接入后 4/4 实机可达。
4. M2 文案只维护 zh/en（ja/ko/es 回退 en），M3 文案定稿后 M5 前统一做 5 语言与西语防溢出 QA。
5. 数据接口升级为 `modifiers` + `triggers` 复合结构；实现目录定为 `src/game/build/`，经 `gameBus` 协同。

**待办（等 work1 M1 过审后对齐）**
- [x] work1 已提交 M2 架构/数值草案并获 bigger 批准开工：暴击 ×1.85、Boss HP 520/700/900、精准 8 次三选一、减伤 ≤50%/CD ≤55%/暴击溢出 ×0.5/反伤上限 maxShield×30 全部对齐；逐条校准见 work1 `docs/M2_CALIBRATION_TABLE.md`（已生成：`scripts/generate-calibration-table.ts` 从数据层导出，60 条与代码一一对应）。
- [x] 条件增伤由 `BuildManager` 在伤害结算前按目标状态判定（work1 草案已含挂载点）。
- [x] M2 step ② buildManager 运行时 + 引擎挂载（2026-12-18）：`src/game/build/buildManager.ts`（派生 stats + 硬上限 + 8 次三选一抽取/防重 + 免死顺序 + aegis gate + 荆棘封顶）· `computeRunStats`（data.ts）· 引擎挂载点（暴击/弹幕/穿透/弹射/弹反/涂层/毒频/深寒/凛冬审判/疫病烧瓶/反伤/蓝盾/免死/战地修整/罗盘/磁力/猫铃/发条随从/魂火/回响/幻影）· 宝箱遗物掉落（Boss 箱必出/宝物箱 45%）。
- [x] M2 step ③ PerkChoiceModal + HUD 遗物栏（2026-12-18）：过层三选一（暂停栈 'perk'，Esc 不可关，Story 互斥延期触发）· GameHud 稀有度描边遗物栏（hover tooltip，>8 折叠 +N）· Boss 后选择回盾 +1。
- [ ] M2 step ④ 事件房/隐藏房/碎片接入（架构草案 §4，含 `abyss` 预埋）。
- [ ] M2 step ⑤ 数值验收：4 流派成型实测 + Boss TTK 表（Boss HP 520/700/900 引擎侧同步上调）。
- [ ] M2 全部接入后，由 bigger 做 M2 架构评审与玩法验收（4 流派可感知、3 结局可达）。
