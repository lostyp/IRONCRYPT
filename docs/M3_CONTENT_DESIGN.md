# IRONCRYPT — M3 内容扩展设定草案（v0.1，M2 过审后对齐实现）

> 2026-12-18 · jackey 起草（可提前构思，待 M2 过审后按 work1 接口对表与 bigger 评审修订）。
> 范围：**新增 10 把差异化武器（武器库冲至 ≥20 把）**、**圣像雕像祝福 + 重铸熔炉 + 黑猫煤球协同进化**、**每日挑战因子池**、**3 个隐藏层与隐藏 Boss（含「深渊回响」，接 4/4 结局）**；以及与 M2 Build 系统（`src/game/build/*` + `gameBus`）的接口约定。

---

## 1. 范围与验收口径

| 模块 | 目标 | 验收 |
|---|---|---|
| 武器库 | 10 → **20 把**（新增 10 把均有独立机制，非纯数值换皮） | 每把可拾取、可解锁、有独立特效/音效/描述；至少有 2 把能质变 4 条流派的打法 |
| 圣像雕像 | 5 种祝福 + 破坏/祈祷双选；每幕出现 1–2 座 | 每局至少见到 1 座；祝福本局生效、有明确 UI 提示 |
| 重铸熔炉 | 每幕 1 座：词条重铸 / 武器强化 / 分解；10 条武器词缀池 | 金币/灵魂宝石有出口；强化与词缀能影响 DPS 且可感知 |
| 煤球协同 | 局内拾取协助 + 3 级/6 级进化 4 条形态 + 局外猫之赐福 | 煤球在 4 流派中都有存在感；进化形态有独立外观/特效 |
| 每日挑战 | 日期固定种子 + 2 正 1 负因子 + 评分与排行榜 | 每日种子可复现；因子池 16 条；本地榜单 + Steam 排行榜接口预留 |
| 隐藏层/隐藏 Boss | 3 层（1-H/2-H/3-H）+ 3 Boss；「深渊回响」完成 4/4 结局 | 解锁条件可达；隐藏 Boss 有多阶段机制与专属掉落；`abyss` 结局实机可达 |
| 叙事补完 | 45 条事件全量、6 角色 18 段英雄任务 + 技能分支 2 选 1、初始 2–3 角色解锁节奏、誓约 0–5、Boss Rush | 与 M1 `storyManager`/M2 `buildManager` 复用既有管线，不新造轮子 |

---

## 2. 新增 10 把武器（总数 ≥20）

> 字段与 `src/game/types.ts` 的 `WeaponDef` 对齐：`id / name / nameZh / rarity / kind / damage / energyCost / critChance / fireRate / projectileSpeed / projectiles / color / unlockCost / bossUnlock / description`。数值为草案（按现有基线：暴击倍率 ×1.85、DPS 起点 ~25 / 毕业 ~95–99、Boss HP 520/700/900），work1 可按实际手感微调。

| # | id | 中文名 | English | 类型 | 稀有度 | 草案数值（伤/耗能/暴击/射速） | 独有机制 | 构筑标签 | 解锁 |
|---|---|---|---|---|---|---|---|---|---|
| 11 | `thunder_halberd` | 雷鸣战戟 | Thunder Halberd | melee | epic | 34 / 10 / 12% / 1.4 | 宽扇形劈砍；第 3 次命中链式闪电跳 3 个目标（60% 伤害）；近战可弹反（配合 Blade Deflect） | crit/shield | 隐藏 Boss「残誓骑士」首杀 |
| 12 | `cinderflask_launcher` | 烬火掷瓶器 | Cinderflask Launcher | rocket | epic | 42 / 18 / 10% / 0.8 | 抛射落地留下 4 秒燃烧池（每 0.5 秒 8 点，施加中毒/灼烧），可封路 | status | 1-H 隐藏层宝箱 |
| 13 | `frost_nova_shard` | 霜星碎片 | Frostnova Shard | cryo | rare | 26 / 12 / 14% / 1.6 | 一次扇形 3 枚冰晶，命中施加减速；同一目标 3 层冻结 1.2 秒 | status | 2-H 隐藏层宝箱 |
| 14 | `ricochet_chakram` | 回旋飞盘 | Razor Chakram | bullet | rare | 18 / 6 / 15% / 2.2 | 飞盘可在墙面与敌人间弹射最多 4 次，每次保留 80% 伤害 | crit | 每日挑战累计 3 次通关 / 熔炉图纸 |
| 15 | `spirit_whistle` | 唤灵骨笛 | Spirit Whistle | homing | rare | 14 / 14 / 12% / 1.2 | 发射追踪灵体；击杀目标后召唤临时魂灵（6 秒，继承召唤加成） | summon | 2-2 隐藏房线索奖励 / 商店 |
| 16 | `bloodletter_whip` | 噬血鞭 | Bloodletter Lash | melee | epic | 28 / 8 / 15% / 1.8 | 中距离鞭击可穿透 2 个敌人；每次暴击击杀回复 1 点生命（每房 2 次） | crit/shield | 3-3 Boss 首杀奖励池 / 熔炉 |
| 17 | `gravity_censer` | 引力香炉 | Gravity Censer | rocket | epic | 12 / 22 / 10% / 0.6 | 投出引力球：1.5 秒内吸附 90px 敌人并减速，随后爆炸（60 点、120px） | status/summon | 2-H Boss「霜镜女妖」首杀 |
| 18 | `obsidian_fan` | 黑曜飞刃 | Obsidian Fan | spread | rare | 11×3 / 6 / 18% / 2.6 | 扇形 3 枚穿透匕首，暴击时额外产生 1 枚（不耗能） | crit | 3-1 隐藏房 / 每日挑战 7 天累计 |
| 19 | `echo_longbow` | 回音长弓 | Echo Longbow | laser | epic | 55（蓄力）/ 16 / 20% / 0.9 | 蓄力 0.6 秒后释放贯穿光束箭；击杀目标释放 80px 音爆（40 点） | crit/status | 熔炉强化到史诗的专属图纸 / 3-H 隐藏层 |
| 20 | `solar_thurible` | 日轮香炉 | Solar Thurible | homing | legendary | 16 / 20 / 15% / 1.1 | 展开 3 枚环绕日火 5 秒，自动追踪敌人；同时存在时全队伤害 +8% | summon/crit | 隐藏 Boss「深渊回响」首杀 |

**差异化检查**：11/16 补足近战近/中距弹反与续航；12/17 为火箭类增加区域控制；13/15/19 分别覆盖冰异常、追踪召唤、蓄力穿透；14/18 服务弹幕/暴击流派；20 为召唤/暴击终极奖励。与现有 10 把在弹道形态、能量消耗、命中逻辑上均不重复。

---

## 3. 圣像雕像祝福（Shrines）

**生成**：每幕在 1–2/2–2/3–2 的普通战斗/宝箱房旁随机出现 1 座（每幕 1–2 座，全流程 3–5 座），外观为可互动的灰石圣像（E 互动）。
**双选**：

- **虔诚祈祷**：获得该圣像的祝福（本局持续；同种可叠层至 2 层，按上限）。
- **砸碎石像**：获得 25–45 金币 + 20 灵魂宝石碎片（本局），但立即触发 1 波伏击（3 只当前层精英），并失去该圣像祝福选项。

| id | 中文名 | English | 祝福效果（草案） | 适合流派 |
|---|---|---|---|---|
| `shrine_war` | 战神像 | Shrine of War | 本局武器伤害 +12%（最多叠 1 层） | 通用/暴击 |
| `shrine_guard` | 守护像 | Shrine of Warding | 立即回满护盾；本局最大护盾 +1、护盾回复 +15% | 护盾 |
| `shrine_venom` | 猎手像 | Shrine of the Hunt | 本局暴击率 +10%，异常状态持续时间 +20% | 暴击/冰毒 |
| `shrine_sage` | 贤者像 | Shrine of the Sage | 本局技能冷却 -15%，最大能量 +20 | 召唤/技能 |
| `shrine_echo` | 回音像 | Shrine of Echoes | 本局每清理 2 个战斗房自动回满 1 点护盾，且额外获得 1 次三选一重抽机会（整局一次） | 全流派 |

> 与 M2 三选一天赋的区别：圣像是**场景选择（祈祷 vs 砸毁）**，给的是可预期定向增益；天赋是随机三选一。两者数值池分开，避免重复计算（圣像的暴击/技能 CD 等同样受 §1.1 硬上限约束）。

---

## 4. 重铸熔炉（Reforging Furnace）

**生成**：每幕 1 座（固定出现在 1-2 / 2-2 / 3-2 的宝箱房或商人房旁），E 互动打开 `ForgeModal`（暂停栈 `modal`）。

**三种操作**（金币为主，强化可消耗灵魂宝石；费用按当前层数递增）：

| 操作 | 说明 | 费用（草案） | 限制 |
|---|---|---|---|
| 重铸词条 | 为当前携带武器随机生成 1 条新词缀并替换旧词缀 | 本幕金币 25 / 35 / 50（1/2/3 幕） | 每把武器每次熔炉限 1 次；可花双倍金币保留原词缀重抽 |
| 武器强化 | 提升武器稀有度一档（common→rare→epic，最高 epic）并 +12% 基础伤害 | 金币 60 + 灵魂宝石 20（每次强化） | 每把武器整局仅可强化 1 次；legendary 不可强化 |
| 分解 | 分解 1 把备用/地面武器，换金币 + 能量补给 | 免费 | 仅非当前装备的备用武器；返回金币 = 稀有度基础值 |

**武器词缀池（10 条，每把武器最多 1 条；权重按稀有度）**

| id | 中文名 | English | 效果（草案） | 标签 |
|---|---|---|---|---|
| `affix_sharp` | 锐利 | Sharp | 暴击率 +10% | crit |
| `affix_rapid` | 疾速 | Rapid | 射速 +12% | crit |
| `affix_heavy` | 重型 | Heavy | 伤害 +15%，射速 -5% | crit |
| `affix_piercing` | 破甲 | Piercing | 子弹穿透 +1 | crit |
| `affix_venom` | 淬毒 | Venomous | 命中施加中毒（2 点/秒，3 秒） | status |
| `affix_frost` | 霜附 | Frostbound | 命中施加 1 秒 12% 减速 | status |
| `affix_leech` | 汲取 | Leech | 每次暴击回复 1 点能量（0.5 秒冷却） | shield/util |
| `affix_arcane` | 奥能 | Arcane | 技能冷却 -8%，能量消耗 -15% | summon |
| `affix_blast` | 爆裂 | Blast | 命中 15% 概率 30px 小爆炸（35% 伤害） | crit |
| `affix_guard` | 护佑 | Warded | 持有该武器时受到的伤害 -6% | shield |

---

## 5. 黑猫「煤球」协同与进化

**局内基础协同**（所有局默认具备）：
- 自动拾取 60px 内金币/能量/灵魂宝石（原仅靠近拾取）。
- 每 2.5 秒扑击附近敌人（造成武器基础伤害 35%），继承 M2 的 `pet_attack` 钩子与 `relic_clockwork_cat` / `perk_soul_link`。
- 击杀获得猫经验；**3 级与 6 级各进化一次**（单局内，重开重置）。

**进化分支**（按本局已持有遗物/天赋的主标签自动决定；平票时按 crit→status→shield→summon 优先；玩家可在第一次进化时三选一锁定）：

| 形态 | 中文名 | English | 决定标签 | 3 级效果 | 6 级效果 |
|---|---|---|---|---|---|
| 夜影猫 | 夜影猫 | Nightshade Cat | crit | 煤球攻击继承玩家 50% 暴击率；暴击时为玩家回复 1 点能量（1 秒 cd） | 煤球暴击产生 40px 暗影爆（60% 伤害）；暴击率额外 +5% |
| 霜毒猫 | 霜毒猫 | Venomfrost Cat | status | 煤球攻击施加 1 秒冰冷与 2 秒中毒 | 被煤球击杀的敌人触发毒/冰扩散（60px）；异常持续时间 +15% |
| 铁壁猫 | 铁壁猫 | Aegis Cat | shield | 玩家护盾回复时煤球也释放小护盾圈（吸收 1 次伤害，10 秒 cd） | 护盾破裂时煤球代替承受 1 次溢出伤害（每盾周期 1 次） |
| 灵火猫 | 灵火猫 | Spiritflame Cat | summon | 煤球扑击变为 2 枚追踪灵火（伤害 45%） | 施放技能时煤球额外召唤 1 个持续 8 秒的幻影 |

**局外**：Anvil/「猫之赐福」升级线（M3 新增，5 级）：提升煤球基础伤害/经验获取/初始等级（1 级起送 1 级猫经验）/拾取范围/解锁外观色。数据字段：`meta.catLevel`、`meta.catSkin`（默认 0）。

---

## 6. 每日挑战（Daily Challenge）

**规则**：每天 UTC 00:00 刷新；种子 = `hash("ironcrypt-daily-" + YYYY-MM-DD)`；固定 1 个种子 + **2 个正向因子 + 1 个负向因子**（由种子确定，全服一致）；玩家自选英雄；通关/阵亡后按评分排名，每日 1 次计分（可重试但不重复计分，取首胜或最佳分）。

**评分（草案）**：`基础分 = 击杀×10 + 通关楼层×150 + Boss×500 + 灵魂宝石×2 + 剩余时间奖励（每提前 1 分钟 +30）`；因子倍率：每个正/负因子 ×1.15 / ×1.30 难度倍率；每日榜单前 100 名（本地 localStorage 保存最近 30 天，Steam 排行榜接口预留）。

**因子池（16 条：8 正 / 8 负，zh + en；effectKey 供 work1 映射）**

| id | 类型 | 中文名 | English | 效果（草案） | effectKey |
|---|---|---|---|---|---|
| `fac_overdrive` | 正 | 火力全开 | Overdrive | 射速 +20% | `stat_mul:fireRate:0.20` |
| `fac_energy_surge` | 正 | 灵气充沛 | Energy Surge | 最大能量 +30，能量碎片回复 +20% | `stat_add:maxEnergy:30` |
| `fac_aegis_bless` | 正 | 护盾祝福 | Aegis Blessing | 最大护盾 +1，护盾回复 +20% | `stat_add:maxShield:1` |
| `fac_crit_fever` | 正 | 暴击狂热 | Crit Fever | 暴击率 +15% | `stat_add:critChance:15` |
| `fac_gold_rush` | 正 | 淘金热 | Gold Rush | 金币与灵魂宝石 +25% | `stat_mul:goldMult:0.25` |
| `fac_wind_step` | 正 | 疾风步 | Wind Step | 移速 +15%，冲刺冷却 -15% | `stat_mul:moveSpeed:0.15` |
| `fac_gift_talent` | 正 | 天赋馈赠 | Gift of Talent | 开局随机获得 1 件稀有遗物 | `start_relic:rare` |
| `fac_barrage_master` | 正 | 弹幕大师 | Barrage Master | 子弹弹丸数 +1（散布 +10%） | `stat_add:projectiles:1` |
| `fac_crowded` | 负 | 密集恐惧 | Crowded | 敌人数量 +30%，敌人生命 +15% | `mod:enemyCount:0.30` |
| `fac_berserk_blood` | 负 | 狂暴血潮 | Berserk Blood | 敌人移速与攻速 +15% | `mod:enemySpeed:0.15` |
| `fac_barren_crypt` | 负 | 贫瘠之墓 | Barren Crypt | 金币与灵魂宝石 -30% | `mod:goldMult:-0.30` |
| `fac_frail_body` | 负 | 脆弱之躯 | Frail Body | 玩家最大生命 -1，最大护盾 -1 | `mod:maxHp:-1` |
| `fac_ambush_elites` | 负 | 暗影伏击 | Ambush | 每层额外出现 1 只精英敌人 | `mod:extraElites:1` |
| `fac_miasma` | 负 | 毒雾弥漫 | Miasma | 战斗房额外出现毒雾池，毒伤 +30% | `mod:poisonPools:1` |
| `fac_slow_curse` | 负 | 迟滞诅咒 | Sluggish Curse | 技能冷却 +25% | `mod:skillCooldown:0.25` |
| `fac_brittle_shield` | 负 | 易碎护盾 | Brittle Shield | 护盾开始回复延迟 +40% | `mod:shieldDelay:0.40` |

**UI**：标题页新增「每日挑战」入口；进入前展示今日 3 因子（正/负颜色标识）+ 今日种子 + 今日最佳；结算页展示分数拆解与今日排名。实现接口：`src/game/daily/{dailySeed.ts, factors.ts, dailyScore.ts}`（或并入 `src/game/content/`，work1 定）。

---

## 7. 隐藏层与隐藏 Boss（3 层 / 3 Boss）

> 隐藏层不占三选一次数（依据 M2 锁定的精准 8 次规则）；隐藏 Boss 掉落的传说/史诗武器与隐藏层宝箱不额外触发天赋选择。隐藏层入口为所在幕终点层 Boss 前的隐藏门（满足条件时可见，E 进入；进入隐藏层后打完再从传送门回到下一幕）。

| 隐藏层 | 幕 | 入口与解锁条件 | 主 Boss（id / 中文 / English） | Boss 机制（草案，2–3 阶段） | 首杀掉落 | 叙事钩子 |
|---|---|---|---|---|---|---|
| `1-H 无名者地窖` Nameless Ossuary | 第一幕（1-2 隐藏墙 / 1-3 Boss 前） | 在 1-2 拾取「无名者骨片」（事件 `event-1-09` 线索）且持有 F1 或 F2 | `boss_oathbroken` / 残誓骑士·加雷斯 / The Oathbroken | P1 半跪盾守，举盾反伤需绕后/破盾；P2 战戟横扫+召唤 2 名誓约残影；P3（50%）断誓狂暴，长戟冲锋留下裂地火痕 | `thunder_halberd` + 25 灵魂宝石 | 副团长加雷斯为守墓献出铠甲，却未等到援军 |
| `2-H 镜冰回廊` Mirror Ice Cloister | 第二幕（2-2 隐藏房 / 2-3 Boss 前） | 2-2 隐藏房获得「霜镜碎片」并持有 F3 或 F4 | `boss_pale_mirror` / 霜镜女妖「白魇」 / The Pale Mirror | P1 复制玩家主手武器的弹道（延迟 0.5 秒齐射）；P2 制造 2 个冰镜分身（打碎镜子才消）；P3 全场镜面旋转 + 冰环收缩 | `gravity_censer` + `frost_nova_shard` 图纸 | 被当作封印替代品的宫女，在冰镜里活成了第二个米兰达 |
| `3-H 回声之间` Hall of Echoes | 第三幕（3-2 隐藏房 / 3-3 Boss 前） | 在 3-2 隐藏房找到「回响之钥」，且 `fragments >= 4` + 本局持有 `crimsonPact`（3-1 祭坛/事件线索选择） | `boss_abyss_echo` / 深渊回响 / The Abyss Echo | P1 玩家招式镜像（延迟 0.6 秒）；P2 场地收缩至中央信标光圈；P3 召唤历代守护者残影轮换（达里安/尤里安/加雷斯），击败后触发隐藏结局判定 | `solar_thurible` + 结局标识「深渊之主」材料 | 信标里三千年的回声；击败后若 `hasBeacon` 且持有绯红契约 → **深渊结局** 实机可达 |

**`resolveEnding` 对接**：M3 接入 `boss_abyss_echo` 后，`meta.bossesDefeated` 包含 `boss_abyss_echo` 时 `resolveEnding` 可返回 `abyss`；其余英雄/悲剧/救赎三结局与 M2 判定保持不变。

---

## 8. 与现有系统 / M2 接口的挂接约定

- **目录建议**（work1 确认）：
  - 武器：`src/game/data.ts` 扩充 `WEAPONS`（10→20，保持 `WeaponDef` 字段；新机制在 `engine.ts` 的武器射击分支按 `weapon.kind`/新 `mechanic` 字段实现，避免巨型 switch 可在 `src/game/weapons/` 建 per-weapon 处理器）。
  - 圣像/熔炉/猫/每日/隐藏层：`src/game/world/{shrines.ts, forge.ts, catMeta.ts}`、`src/game/daily/{dailySeed.ts, factors.ts, dailyScore.ts}`、`src/game/dungeon.ts` 新增房间类型 `hidden` / `forge` / `shrine` 与隐藏层配置。
  - 所有增益继续经 `BuildManager` 的 `modifiers/triggers` 或 `gameBus` 事件接入，**不直接改写 `engine.ts` 里的数值常量**。
- **事件/任务补完**：45 条事件全量（M2 已接 15 条代表，剩余 30 条按 `events.ts` 接入）；6 角色 18 段英雄任务用 `heroQuests.ts` + `heroQuestStage`；每角色第 3 段完成后技能分支 2 选 1（`heroBranch` 字段）；初始开放 2–3 名角色（其余由剧情/灵魂宝石/Boss 击杀解锁）。
- **誓约 0–5 / Boss Rush**：复用 M2 的硬上限与因子系统；誓约 1–5 逐级叠加敌人词缀/资源修正；Boss Rush 3 档（三连 Boss / 五连 / 全 Boss+隐藏）本地计时排行。
- **美术**：新武器图标/圣像/熔炉/煤球四形态/每日挑战 UI 图标可沿用 SD 管线（`scripts/sd/`，铁墓色板 + 像素化后处理），由 jackey 在 M3 美术阶段补产；音效沿用 `audio.ts` 合成体系。

---

## 9. 内容量与验收

| 项 | M3 新增量 |
|---|---|
| 新武器 | 10 把（含 4 隐藏/挑战来源） |
| 隐藏层 / 隐藏 Boss | 3 层 / 3 Boss（含多阶段机制与首杀掉落） |
| 圣像 | 5 种祝福 + 砸毁伏击选项 |
| 熔炉 | 3 操作 + 10 条武器词缀 |
| 煤球 | 4 条进化路径（3 级/6 级）+ 局外 5 级赐福 |
| 每日挑战 | 16 条因子（8 正 8 负）+ 评分公式 + 本地榜单 |
| 内容补完 | 45 事件全量、6 角色 18 段任务 + 技能分支、初始 2–3 角色解锁、誓约 0–5、Boss Rush、4/4 结局实机可达 |

**验收**：隐藏 Boss 全流程可击败并掉落；`abyss` 结局实机可达；每日种子可复现且因子与分数一致；武器 ≥20 把均有独立机制；老手 ~10h / 一般 ~20h 计时达标（由 bigger 做 M3 验收）。

## 10. 待确认 / 待 work1 对齐

1. M2 过审后按 work1 的 `WeaponDef` / `BuildManager` 实际字段对齐新武器 `mechanic` 与圣像/熔炉 `modifiers/triggers` 命名。
2. 隐藏层入口规则（隐藏门在 Boss 前 vs 传送门旁）与是否允许单局进多层，按 dungeon 生成器实现成本定。
3. `boss_abyss_echo` 的 `crimsonPact` 获取方式（3-1 祭坛/事件选择）与 M2 已预埋线索的对接。
4. 每日挑战榜单先本地还是同时接 Steam 排行榜（M5 前定）。
5. 新武器/圣像/煤球形态图标与 UI 美术工作量排期（M3 美术阶段）。
