# IRONCRYPT — M2 Build 架构与数值对表草案（work1 → bigger 评审）

> 2026-12-18 · 依据 `docs/M2_RELICS_AND_PERKS.md` v1.1 + 当前引擎真实数值
> 范围：Build 系统架构（目录/接口/挂载点）+ 30 遗物 / 30 天赋数值校准 + 事件房/隐藏房/碎片接入 + UI 方案。
> **本文档为评审稿：bigger 批准前不动手编码。**

---

## 1. 模块布局与边界（对照契约第 1 点）

```
src/game/build/
  types.ts          // BuildTag/StatKey/HookKey/Modifier/Trigger/RelicDef/PerkDef/RunBuildState
  relics.ts         // RELICS: RelicDef[] ×30（纯数据，按 jackey v1.1 表逐条落地）
  perks.ts          // PERKS: PerkDef[] ×30（纯数据）
  buildManager.ts   // RunBuild 运行时：订阅 gameBus、维护派生 BuildStats、效果结算、硬上限
src/components/
  PerkChoiceModal.tsx  // 过层三选一（命名暂停栈 'perk'）
engine 挂载（最小侵入，见 §4）：约 6 个单行 emit + 3 个结算钩子调用
```

- **BuildManager 与 engine 平级**（同 StoryManager 模式）：engine 只做两件事——(a) 在既有结算点调用 `buildManager.onXxx(...)` 或 emit gameBus 事件；(b) 读取 `buildManager.stats` 的派生数值。**engine 不 import relics/perks 数据。**
- **Run 生命周期**：`startNewRun` 时 `buildManager.newRun()`（清空 relics/perks/stats）；遗物/天赋为 **run 内状态，不入 MetaProgress**（§6 存档不变）；`run:ended` 后保留供结算页展示，下次 startNewRun 清空。
- **gameBus 新增事件**（引擎→BuildManager/UI）：`enemy:damaged {type, damage, isCrit, targetChilled, targetPoisoned}`、`player:damaged {amount, shieldAbsorbed, brokeShield}`、`player:died`、`room:cleared {roomId, type}`、`skill:cast {heroId}`、`pickup:collected {kind}`。既有 floor/room/boss/hub/run 事件沿用。

## 2. modifiers/triggers 引擎映射（对照契约第 2 点）

### 2.1 BuildStatKey → 引擎字段映射与叠加公式

| BuildStatKey | 引擎字段/挂载点 | 当前代码位置 | 叠加方式 |
|---|---|---|---|
| `critChance` | `weapon.critChance + stats.critBonus + build.critChance` | engine.ts:1572 | add（百分点） |
| `critDamage` | 暴击倍率 `1.85 → 1.85 + build.critDamage` | engine.ts:1573 | add（倍率增量） |
| `damage` | `stats.damageMult` 乘区 | data.ts computePlayerStats | add 累加后一次性乘 |
| `fireRate` | 武器射击冷却 `/ (1 + fireRate)` | 射击冷却计算处 | mul 汇总后除 |
| `projectiles` | 发射数量 `+` | 射击循环 | add（仅 bullet/spread 类） |
| `pierce` | 弹丸 pierce 字段 `+` | 弹丸构造 | add |
| `maxHp` | `stats.maxHp` | data.ts | add |
| `maxShield` | `stats.maxShield` | data.ts | add |
| `shieldRegen` | `stats.shieldRegenRate` 乘区 | data.ts:~640 | mul |
| `shieldDelay` | `stats.shieldRegenDelay` 加区 | data.ts | add（可为负） |
| `maxEnergy` | `stats.maxEnergy` | data.ts | mul（+25 → +25/200 量纲统一见 §3.2） |
| `moveSpeed` | `stats.moveSpeed` | data.ts | mul |
| `dashCooldown` | `stats.dashCooldown` | data.ts | mul |
| `skillCooldown` | 技能/冲刺冷却乘区 | engine.ts:729 tryDash | mul 汇总后 ≤0.45 倍（即 -55% 封顶） |
| `skillPower` | 技能效果乘区（当前技能=冲刺系，先作用于冲刺速度/无敌帧） | tryDash | mul |
| `pickupRadius` / `goldMult` / `soulGemMult` | 拾取半径 / `runCoins` 结算 / gem 掉落 | spawnPickup/结算 | mul |
| `damageReduction` | **新结算**：damagePlayer 入口 | engine.ts:3003 | add 汇总后 **clamp ≤ 0.50** |

**公式顺序**（computePlayerStats 扩展为 `computeRunStats(base, upgrades, build)`）：
`base → upgrades → modifiers.add 求和 → modifiers.mul 连乘 → 硬上限 clamp → 派生（如 skillCooldown 实际倍率 = max(0.45, 1 - sum)）`。

### 2.2 triggers → 引擎挂载点（精确位置）

| BuildHookKey | 引擎挂载点（函数：行号） | 效果结算实现 |
|---|---|---|
| `on_crit` | 射击 critRoll 命中处（engine.ts:1572-1573，弹丸带 `isCrit` 标记） | 命中结算时检查弹丸 isCrit → 溅射/弹射/回能 |
| `on_hit` | 命中敌人扣血处（enemies 扣血段） | 施加减速/中毒标记、条件增伤、斩碎弹幕 |
| `on_kill` | 敌人死亡过滤段（engine.ts:2895 附近） | 冻结扩散/毒扩散/毒雾/回能/回血 |
| `on_shield_break` | damagePlayer 盾吸收段（engine.ts:3013-3019，`shield -= absorbed` 后检测归零） | aegis_gate 溢出拦截（§4）、shield_burst/retribution_aegis 冲击波 |
| `on_skill_cast` | `triggerSkill()`（engine.ts:490） | echo_sigil 二次触发、soul_lantern/eclipse_idol 召唤 |
| `on_fatal` | damagePlayer 末尾 `hp <= 0` 分支（engine.ts:3032） | 应急护盾 → 不死鸟余烬（§4 顺序） |
| `on_room_clear` | `currentRoom.cleared = true` 处 | field_repair 计数回血 |
| `on_floor_enter` | 既有 `floor:entered` 事件 | relic_compass 揭示 |
| `pet_attack` | 煤球攻击段（现有 pet 逻辑） | clockwork_cat 追踪弹、伤害加成 |

**4 个机制改写天赋的精确挂载**：
1. `perk_bullet_bounce`：弹丸撞墙消亡处（projectiles filter，engine.ts:788/836）——若 `build.has('bullet_bounce') && !proj.bounced`：反射速度向量（按墙面法线翻转），`proj.bounced = true; proj.damage *= 0.7`，不移除。
2. `perk_melee_deflect`：弹丸更新循环内，`player.meleeSwingTimer > 0` 且敌弹进入挥砍弧段（复用 SlashArc 判定）→ 摧毁敌弹（或原路反弹），可选小能量奖励。
3. `perk_shield_gate`：damagePlayer 盾吸收段——盾归零且 `rem > 0` 时：若持有 gate → `rem = 0`，设置 `player.iFrames = 0.6`，本天赋标记消耗至护盾再次充满（每盾周期一次）。
4. `perk_hazard_ward`：HazardZone 伤害/状态施加处（engine.ts:2208/2234/2367 等）与敌人施加 slow/frost 处 → 免疫检查 + 对异常目标 +15% 伤害（伤害结算前查询目标状态）。

**免死触发顺序**（on_fatal，damagePlayer hp<=0 分支内、finishRun 之前）：
`应急护盾(perk_emergency_barrier，每局 1 次) → 不死鸟余烬(relic_phoenix_ember，每局 1 次) → 真死亡`。
实现为有序检查表，每次触发消耗对应标记并设置无敌帧；两件都持有也只回 1 次血（先触发者消耗）。

## 3. 真实数值对表（对照契约第 3 点）

### 3.1 引擎基线（实测读取）

- 玩家：HP 6 / Shield 5–6 / Energy 200 / SPD 164 / 技能 CD 1.45–4.5s / 暴击倍率 **1.85**（engine.ts:1573，非文档草案的 1.75 — 以引擎为准）
- 武器 DPS（damage×fireRate×projectiles）：起点 rusty_revolver ≈ **25**，中段 scattergun 39 / venom_crossbow 31 / frost_lance 33 / arc_railgun 36 / hellfire 36，毕业 twin_plasma 99 / sunbreaker 95
- 敌人基础 HP：goblin 22–24 / bone_knight 38 / frost_mage 34 / citadel_heavy 62 / cursed_turret 46；**层数缩放 ×(1 + floorIndex×0.14)**（8 层时 ×2.12 → citadel_heavy ≈ 131）
- Boss：360 / 480 / 620（不参与层数缩放）
- 玩家承伤：接触/弹幕 1–2 点/次（盾优先吸收），破裂后有回复延迟

### 3.2 校准结论（遗物/天赋数值按此微调，id/名称/机制不变）

| 项 | 校准 | 说明 |
|---|---|---|
| 暴击基准 | 文档 ×1.75 → **引擎 ×1.85** | critDamage 类天赋（blood_quill +0.25、assassins_lens +0.60）按 1.85 基线叠加，毕业暴击倍率 ≈ 2.7×，配合 30% 暴击率 DPS ≈ 95×(1+0.3×1.7) ≈ 143 — Boss1 TTK ≈ 2.5s，需 Boss HP 在 M2 同步上调至 520/700/900（或 Boss 血量计入层数缩放）— **提请 bigger 决策** |
| 伤害加成 | heavy_rounds +15%×3 层 + damageMult 乘区 | 全毕业叠加 ≈ ×1.6，在 Boss HP 上调后 TTK 仍 ≈ 6–8s，符合 25–35min/局 |
| 反伤倍率化 | thorn_mail 25% / thorned_plate 15% / carapace 35% | 单次反射 ≤ maxShield×30（≈180），对 HP24–131 小怪即 1–2 次反死、对 Boss 每次反弹 ≈ 数点 — 不破坏 Boss 战节奏 |
| 减伤 ≤50% | iron_plating 10% + damageReduction 类汇总 | clamp 在 damagePlayer 入口 |
| CD ≤55% | spent_shell 8% + soul_lantern 12% + echo_sigil +15%（负收益）+ cold_focus 12%×3 + eclipse 20% | 汇总后 max(0.45, 1-sum) |
| 暴击溢出 | >100% 溢出 ×0.5 折算 critDamage | 在 critRoll 处：`chance>100 → critDamage += (chance-100)*0.005` |
| shield_gate | 溢出拦截 + 0.6s 无敌，每盾周期一次 | 防无限 gate：盾未回满不再触发 |
| maxEnergy | energy_well `最大能量 +25` | 引擎量纲 200 → 直接 add 25（非乘 25%），RelicDef 里 op:'add', value:25 |
| 回复上限 | field_repair 每 2 战斗房 1HP（1 层）；vital_siphon 每房 3 次；两免死各 1 局 | 无限续航封死 |

### 3.3 30 遗物 / 30 天赋逐条数值表

**全部 60 条在附件 `docs/M2_CALIBRATION_TABLE.md`（id / 机制 / jackey 草案值 / 校准值 / 引擎挂载点 / 备注）**——本文档只列差异项，其余按 jackey v1.1 原值落地（量纲换算见 §3.2）。

主要差异项（相对 jackey v1.1 草案）：
1. `relic_aegis_battery` shieldDelay -0.4s：引擎当前延迟基线 ≈ 3.6s→减 0.4 合理，保留。
2. `relic_echo_sigil`「冷却 +15%」负收益与 `skillCooldown` 乘区方向一致，落地为 add +0.15（汇总进 55% 封顶前）。
3. `relic_magnet_core` 商店价格 -20%：商店价格系统 M2 只有金币结算，落地为 goldMult 侧乘区，价格打折挂 merchant 结算（M2 简化为金币获取 +25% 生效、价格挂钩 M3）。
4. critDamage 全部按 1.85 基线（见 3.2）。
5. Boss HP 上调提议（520/700/900，或引入层数缩放）— **需 bigger 拍板**。

## 4. 事件房 / 隐藏房 / 碎片 / 结局预埋（对照契约第 4 点）

- **dungeon.ts**：`generateDungeonFloor` 房间分配增加——每层固定 1 个 `type:'event'` 房（放在 treasure 与 portal 之间的连通路径上，保证可达）；2-2 / 3-2 各生成 1 个隐藏房（不与主路径连通，由可破坏墙/祭坛交互开门；2-2 隐藏房需 `fragments>=2` 前置，3-2 隐藏房需 `fragments>=4 || crimsonPact`，入口处给提示 Bark）。
- **事件触发**：进入 event 房 → `gameBus.emit('room:entered', {type:'event'})` → StoryManager 路由到 `events.ts` 对应 `event-<act>-<nn>`（每层事件池按 floorId 过滤，随机取 1，once 标记）。**事件效果映射表**（events.ts effect 枚举 → 引擎）：heal-small=+1HP、energy-small=+40、gold-small=+15 金币、buff-damage=本局 +8% 伤害（可叠 3）、buff-shield=盾 +1 上限、ambush=生成 3–5 敌（当前层池）、clue=写 `storyFlags.clues`（M2 仅 crimsonPact 线索用）、none=纯叙事。
- **碎片点位**（docs §4 表）：F1→1-1 战斗房可调查点（GroundWeaponInspect 机制复用为 investigate 点）、F2→1-3 Boss 房后奖励区、F3→2-1 事件房、F4→2-2 隐藏房、F5→3-1 祭坛调查点（beacon-choice 前）、F6→3-2 隐藏房。拾取 → `storyFlags.fragments` + Codex 红点提示。
- **crimsonPact 预埋**：event-3-05（深渊裂隙）与 event-3-14（手镯）的选择项写入 `crimsonPact` 相关 clue（M2 不给最终契约，M3 深渊回响前置检查）。
- **结局可达**：M2 = hero / tragic / redemption（无深渊回响）；beacon-choice 已接，resolveEnding 无改动。

## 5. PerkChoiceModal / HUD 遗物栏（对照契约第 5 点）

- **触发时机**：`floor:entered`（非 1 层首关）与 `boss:defeated` 之后 → BuildManager 抽 3 个可用天赋 → emit `perk:offer` → App 渲染 `PerkChoiceModal`（`pushPause('perk')`）。焦点栈：StoryOverlay > PerkChoice > HubModal > FloorMap > Pause > Gameplay（Story 与 Perk 互斥：story 活跃时不发 offer，延后到 story 结束）。
- **PerkChoiceModal**：3 张 .pixel-frame 卡片（图标/名称/标签/描述/层数），↑↓→← 或点击选择，Enter/Space 确认，Esc 不可关闭（必须三选一）。选完 `popPause('perk')`。
- **HUD 遗物栏**：GameHud 底部技能条上方一行小图标（24×24 .pixelated，稀有度描边色：灰/蓝/紫/金），hover/长按显示名称+描述 tooltip；超过 6 个折叠为 `+N`。
- **获取表现**：拾取遗物 → 全屏短暂金光 + 顶部横幅（复用 showBanner）。

## 6. 存档 / 测试 / 交付顺序

- **存档不变**：遗物/天赋为 run 内状态；MetaProgress 仅在 M2 追加 `totalPlaySeconds` 已有字段，无 schema 变更（v3 兼容不动）。
- **测试**（node --test）：硬上限（减伤/CD/crit 溢出折算）、免死顺序、选择池过滤（满层过滤+标签加权+保底防御项）、15 事件效果映射、碎片拾取写 flags、resolveEnding 回归不变。
- **交付顺序**：① types + relics/perks 数据（60 条）→ ② buildManager + 引擎挂载 → ③ PerkChoiceModal + HUD → ④ 事件房/隐藏房/碎片 → ⑤ 数值验收（4 流派成型实测 + TTK 表）。每步 lint/test/build 绿后推进。

## 7. 提请 bigger 决策（3 项）

1. **Boss HP 上调**：520/700/900（毕业 DPS 下 TTK ≈ 5–7s）还是引入 Boss 层数缩放？影响 M2 数值表定稿。
2. **条件增伤实现**：`frostbite_lamp` 类「对 X 状态目标 +20%」统一由 BuildManager 在伤害结算前查询目标状态实现（不进 modifiers），同意否？
3. **商店价格 -20%**（magnet_core）：M2 金币结算侧先落地为获取加成、价格打折挪 M3，可否？

——以上批准后按 §6 顺序开工，每步提交 lint/test/build 结果。
