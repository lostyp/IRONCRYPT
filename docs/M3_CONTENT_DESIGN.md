# IRONCRYPT — M3 内容扩展与 30 幕战役设定（v2.2，30 幕叙事驱动）

> 2026-12-19 · jackey 起草（按 owner 拍板「30 幕叙事驱动」重写；配合 `docs/STORY_AND_PROGRESSION.md` v2）。
> 变更：v0.1（9 层 / 3 幕）→ **v2.0（30 幕 / 3 卷；每幕 20–40 分钟；幕间剧情 CG + 3 战斗/事件段 + 幕 Boss + 幕尾剧情）** → v2.1（M3 词缀/隐藏 Boss 对齐）→ **v2.2（owner 2026-12-19 指示：单幕 3 幕段 × 7–9 房 = 21–27 房、战斗房 16–21 间、2–3 波 + 精英遭遇；实体四类区分普通怪 / 精英怪 / Boss / 剧情 NPC）**。
> 范围：30 幕战役结构、30 幕敌人生态与 Boss 规划（26 中型幕 Boss + 3 卷末大 Boss + 3 隐藏 Boss）、10 把新武器、5 圣像 + 重铸熔炉/词缀、黑猫煤球 4 形态进化 + 局外赐福、每日挑战 16 因子、30 幕 CG/立绘需求清单与 SD 排产（§10–§11）、验收口径。M2 的 30 遗物/30 天赋/事件房/三选一/6 碎片/隐藏房/存档语义**全部复用**。

---

## 1. 范围与验收口径（v2）

| 模块 | 目标 | 验收 |
|---|---|---|
| 战役结构 | **3 卷 × 10 幕 = 30 幕**；单幕 20–40 分钟；幕间回圣所 Hub | 30 幕可逐幕选择/进入/通关；`campaign.clearedActs` 0–30 幕 + `maxUnlockedAct`；死亡重试本幕（层前 BuildSnapshot 保留） |
| 叙事演出 | 每幕入场 + 幕尾脚本均带 **≥1 个 `cg` beat**（`CutsceneDirector`：黑边+CG 序列+Ken Burns+转场+立绘） | 单测校验每幕 intro/outro 含 `cg` beat；30 幕实机无「凭空弹窗」；文本 zh/en 全量约 1,100–1,300 行 |
| 幕 Boss | 3 大 Boss（Act 09/19/29）+ 3 隐藏 Boss（Act 14/24/27，可跳过）+ **26 个中型幕 Boss**（Act 其余 24 幕 + 2 幕隐藏前置普通 Boss） | 逐个可击败、有机制说明与图鉴条目；中型 Boss 记录 `campaign.actBossesDefeated` |
| 武器库 | 10 → **20 把**（新增 10 把均有独立机制，非纯数值换皮） | 每把可拾取/解锁/有独立特效音效描述；≥2 把质变 4 条流派 |
| 圣像雕像 | 5 种祝福 + 破坏/祈祷双选；每幕 1–2 座 | 每幕至少可见 1 座；祝福本局生效 + UI 提示 |
| 重铸熔炉 | 每幕 1 座：词条重铸 / 武器强化 / 分解；10 条武器词缀池 | 金币/灵魂宝石有出口；强化与词缀可感知且过硬上限 |
| 煤球协同 | 4 条进化形态（3 级/6 级）+ 局外 5 级猫之赐福 | 4 流派都有存在感；形态有独立外观/特效 |
| 每日挑战 | 日期固定种子 + 2 正 1 负因子 + 评分与排行榜 | 种子可复现；16 因子（8 正 8 负）；本地榜单 + Steam 接口预留 |
| 隐藏层/隐藏 Boss | 3 层（Act 14 / 24 / 27 入口）+ 3 Boss；「深渊回响」完成 4/4 结局 | 解锁条件可达；多阶段机制与首杀掉落；`abyss` 结局实机可达（Act 27 可跳过） |
| 内容补完 | 72 条幕内事件、6 角色 18 段英雄任务 + 技能分支、初始 2–3 角色解锁、誓约 0–5、Boss Rush | 与 M1 `storyManager`/M2 `buildManager` 复用既有管线 |
| 时长验收 | 到 Act 29 击败 + Act 30 尾声：老手 **≈10h**（30×20min）；一般 **≈20h**（30×40min） | `totalPlaySeconds` + 每幕 `actStartedAt` 汇总，±15% 内；按 §12 调整房数不削剧情/CG |

> M3 美术：M3-A 图标（10 武器 + 5 圣像 + 熔炉）**已交付并过 bigger 终审**；随 M3-B/C 补 16 每日因子图标 + 4 煤球形态立绘；**30 幕 v2 新增 39 张过场 CG + 8 张新立绘**（§10–§11）按卷 3 批 SD 排产。

---

## 2. 新增 10 把武器（总数 ≥20）

> 字段与 `src/game/types.ts` 的 `WeaponDef` 对齐；ID 已与 work1 `data.ts` 核对一致。数值为草案（暴击 ×1.85、DPS 起点 ~25 / 毕业 ~95–99；卷末大 Boss 按幕成长，见 §3）。解锁来源按 30 幕重映射（`actNN` 落点）。

| # | id | 中文名 | English | 类型 | 稀有度 | 草案数值（伤/耗能/暴击/射速） | 独有机制 | 构筑标签 | 解锁（30 幕版） |
|---|---|---|---|---|---|---|---|---|---|
| 11 | `thunder_halberd` | 雷鸣战戟 | Thunder Halberd | melee | epic | 34 / 10 / 12% / 1.4 | 宽扇形劈砍；第 3 次命中链式闪电跳 3 个目标（60% 伤害）；近战可弹反 | crit/shield | 隐藏 Boss「残誓骑士·加雷斯」（Act 24 隐藏层）首杀 / Act 24 幕尾宝箱 |
| 12 | `cinderflask_launcher` | 烬火掷瓶器 | Cinderflask Launcher | rocket | epic | 42 / 18 / 10% / 0.8 | 抛射落地留 4 秒燃烧池（0.5s/8 点，灼烧/中毒），可封路 | status | Act 10 幕尾 / 隐藏箱 |
| 13 | `frost_nova_shard` | 霜星碎片 | Frostnova Shard | cryo | rare | 26 / 12 / 14% / 1.6 | 扇形 3 冰晶命中减速；同目标 3 层冻结 1.2s | status | Act 12 幕段宝箱 / 隐藏房 |
| 14 | `ricochet_chakram` | 回旋飞盘 | Razor Chakram | bullet | rare | 18 / 6 / 15% / 2.2 | 墙面/敌人间弹射最多 4 次，每次保留 80% 伤害 | crit | 每日挑战累计 3 次通关 / 熔炉图纸 |
| 15 | `spirit_whistle` | 唤灵骨笛 | Spirit Whistle | homing | rare | 14 / 14 / 12% / 1.2 | 追踪灵体；击杀召唤临时魂灵 6 秒（继承召唤加成） | summon | Act 02 隐藏房线索 / 圣所军械库 |
| 16 | `bloodletter_whip` | 噬血鞭 | Bloodletter Lash | melee | epic | 28 / 8 / 15% / 1.8 | 中距鞭击穿透 2 目标；暴击击杀回 1 生命（每房 2 次） | crit/shield | Act 28 幕段宝箱 / 熔炉 |
| 17 | `gravity_censer` | 引力香炉 | Gravity Censer | rocket | epic | 12 / 22 / 10% / 0.6 | 引力球 1.5s 吸附 90px 敌人并减速，随后 120px 爆炸 60 点 | status/summon | 隐藏 Boss「霜镜女妖·白魇」（Act 14）首杀 / Act 14 幕尾 |
| 18 | `obsidian_fan` | 黑曜飞刃 | Obsidian Fan | spread | rare | 11×3 / 6 / 18% / 2.6 | 扇形 3 穿透匕首；暴击额外生成 1 枚（不耗能） | crit | Act 21 隐藏房 / 每日挑战 7 天累计 |
| 19 | `echo_longbow` | 回音长弓 | Echo Longbow | laser | epic | 55（蓄力）/ 16 / 20% / 0.9 | 蓄力 0.6s 贯穿光束箭；击杀释放 80px 音爆（40 点） | crit/status | 熔炉强化至史诗图纸 / Act 17 铸坊 |
| 20 | `solar_thurible` | 日轮香炉 | Solar Thurible | homing | legendary | 16 / 20 / 15% / 1.1 | 3 枚环绕日火 5 秒自动追踪；存在时全队伤害 +8% | summon/crit | 隐藏 Boss「深渊回响」（Act 27）首杀 |

**差异化检查**：11/16 补足近战近/中距弹反与续航；12/17 火箭类区域控制；13/15/19 覆盖冰异常、追踪召唤、蓄力穿透；14/18 服务弹幕/暴击；20 为召唤/暴击终极奖励。与现有 10 把在弹道形态、耗能、命中逻辑上不重复。

---

## 3. 30 幕敌人生态与 Boss 规划

### 3.1 复用现有 `EnemyType` + 幕内配置（不重画全量精灵）

- 现有 7 种常规敌人（`goblin_grunt / goblin_sniper / bone_knight / flame_imp / frost_mage / cursed_turret / slime_bomber` + `citadel_heavy`）按卷分配生态配色/等级变体：石墓=骷髅/潜行者/盾卫；霜窟=冰法/霜獒/水魂；黑曜堡=重甲/符文炮台/净化者。
- **中型幕 Boss 26 个**（§3.2 表）：按 work1 `docs/ACT30_ENGINEERING_PLAN.md` §4 的 Boss 复用策略实现——**全部走现有 Boss 框架 + 数据驱动弹幕表（不加引擎分支）**；造型复用现有 `EnemyType`/现有 Boss 精灵换色/换武器/缩放，配 2–3 个数据驱动攻击模式 + 独立名称/图鉴条目。叙事上 26 个都有名字与机制，工程上可按「9 个核心新中 Boss 模板 × 每卷 2–3 个变体」落表；不强制新增 `EnemyType` 枚举（work1 按成本定）。
- 每幕 3 幕段的 `rooms` 数（v2.2 扩容）：**21–27 房**（3 幕段 × 7–9 房；含 2–3 事件房、1 圣像、1 熔炉、1 宝箱）；其中 **战斗房 16–21 间**；每幕 1–2 次精英遭遇；隐藏层 BOSS 幕另含 1 个镜前/守誓者之厅入口房间。
- 每幕战斗密度（v2.2）：战斗房 **2–3 波**（Act 01–03 为 2 波，随幕递增至 3 波），每波 **5–10 只**敌人（按幕/誓言缩放）；每幕 1 条环境词条（§2.2）；全部 30 幕合计约 540–660 间战斗房。配置落点建议 `ActFloorConfig`（`roomsPerFloor` 7–9、`combatRooms`、`waves` 2–3、`enemiesPerWave` 5–10、`eliteEncounters` 1–2、`hazard` 环境词条）；`campaign floors = 3` 统一（Act 01–30，Boss 在幕段 3）。
- 弹幕表格式建议（work1 定）：每条 `{ actBossId, patterns: [{ id, phase: 1|2|3, telegraphMs, cooldownMs, kind: 'radial'|'fan'|'dash'|'summon'|'zone'|'beam'|'ring', count, speed, damage, tint }] }`，每中型 Boss 2–3 条（§3.2 表中「机制草案」即 pattern 清单）；3 大 Boss 与 3 隐藏 Boss 各 3 阶段 × ≥2 条。

### 3.2 Boss 总表（26 中型 + 3 大 Boss + 3 隐藏）

| 幕 | Boss 展示名 | 定位 | 机制草案（P1/P2/P3） | 打法（≤2 行） |
|---|---|---|---|---|
| 01 | 门枢守卫·奥托 | 中型（石像门卫） | 冲撞/地刺震击/半血石壳 | 绕侧打背，别贴脸 |
| 02 | 殉葬獒·双牙 | 中型（双头墓犬） | 双头交替扑咬/吐骨刺 | 边走边打，留冲刺 |
| 03 | 凿名者·无名之影 | 中型（潜行刺客） | 潜行背刺/影分身 2 | 保持移动，借墙挡刀 |
| 04 | 净袍百夫长·凛 | 中型（盾+裁决） | 举盾推进/裁决光柱/反伤盾 | 打破盾后输出，躲光柱 |
| 05 | 笼主·符文执手 | 中型（召唤） | 符文囚笼/召 2 小怪/链雷 | 优先清小怪，别被围 |
| 06 | 断盟者·霍尔 | 中型（盾反+击退） | 盾反/冲撞击退/半血狂暴 | 停手骗盾反，侧后打 |
| 07 | 血誓执事·缄默 | 中型（吸血法师） | 吸血链/血池/瞬移 | 分散站位，躲血池 |
| 08 | 侵蚀幻影·铁面守望者 | 中型（达里安暗影） | 斧横扫/铁面护盾/冲锋 | 破面后一套爆发 |
| 09 | **钢铁守望者·达里安** | **大型 Boss（卷末）** | P1 战斧横扫+盾撞；P2 践踏火环+召 2 骑士残影；P3 半侵蚀全屏落斧+旋风 | 3 阶段；破盾窗口输出；掉落血誓徽记 |
| 10 | 寒潮执灯人 | 中型（冰+灯笼火） | 冰锥扇射/灯火爆燃/冰面 | 别站冰面，绕后打灯 |
| 11 | 霜铠守门人 | 中型（重甲冰骑） | 冰墙/冲撞/霜铠反弹 | 破冰墙，引冲撞撞墙 |
| 12 | 溺魂 | 中型（水渠伏击） | 水牢/招水魂/漩涡拉扯 | 打断水牢，清小怪 |
| 13 | 冰封骑士长·凛霜 | 中型（霜刃骑） | 冰封斩/霜环/冲锋 | 冲刺躲霜环，贴背打 |
| 14 | 镜影哨兵（普通）/ **霜镜女妖·白魇**（隐藏） | 中型 / **隐藏 Boss** | 白魇：P1 复制主手弹道（延迟 0.5s）；P2 2 冰镜分身；P3 镜面旋转+冰环收缩 | 打碎镜子消分身；可跳过 |
| 15 | 焚典大祭司·伊格尼斯 | 中型（火墙） | 火墙封锁/召火灵/自焚爆发 | 引火墙隔断，速杀 |
| 16 | 祭魂使·无面 | 中型（魂火召唤） | 魂火潮/无面禁疗/魂Link | 清魂火，拉开人群 |
| 17 | 熔芯巨偶 | 中型（熔火锤） | 熔火锤/齿轮飞盘/过热 | 引过热熄火，集火核心 |
| 18 | 黎明守卫·焰冠骑士 | 中型（焰枪冲锋） | 焰枪冲锋/焰环/余火 | 斜向冲刺躲枪 |
| 19 | **冰霜大巫妖·尤里安残魂** | **大型 Boss（卷末）** | P1 霜葬弹幕+冰刺；P2 召魂火柱+传送；P3 黎明与霜双系合击 | 3 阶段；掉黎明之火认主 |
| 20 | 导火使者·绯红先驱 | 中型（火线先锋） | 火线/绯红爆破/冲锋 | 切后排，躲火线 |
| 21 | 裁决者·奥瑞恩 | 中型（符戒巡逻官） | 符戒阵/光刃/禁锢 | 踩断符环再输出 |
| 22 | 招降官·索恩 | 中型（幻音魅惑） | 幻音球/魅惑小怪/屏障 | 先破屏障，别被小怪近身 |
| 23 | 绯红使徒 | 中型（血火双系） | 血火弹幕/契约烙印/吸血 | 保持距离，躲烙印 |
| 24 | 塔守·锁链巨偶（普通）/ **残誓骑士·加雷斯**（隐藏） | 中型 / **隐藏 Boss** | 加雷斯：P1 举盾反伤；P2 战戟横扫+召 2 残影；P3 断誓冲锋+裂地火痕 | 绕后破盾；可跳过；掉落 `thunder_halberd` |
| 25 | 聚合亡魂·五百誓约 | 中型（亡魂潮） | 亡魂弹幕/誓约共鸣/聚魂 | 清魂潮，打断共鸣 |
| 26 | 桥守·黑曜巨像 | 中型（符文炮） | 符文炮扫射/巨像践踏/过载 | 躲扫射，打核心 |
| 27 | 裂隙巡行者（普通）/ **深渊回响**（隐藏） | 中型 / **隐藏 Boss** | 回响：P1 镜像玩家招式（延迟 0.6s）；P2 场地收缩至中央信标光圈；P3 召历代守护者残影轮换 | 需 `crimsonPact && fragments>=4`；掉落 `solar_thurible`；击败使 `abyss` 结局可达 |
| 28 | 福音骑士长 | 中型（圣火圣盾） | 圣火斩/圣盾反射/召净袍 | 骗反射，绕背输出 |
| 29 | **绯红霸主·米兰达** | **大型 Boss（最终）** | P1 人形·圣火与绯红弹幕；P2 半深渊化·裂隙牵引+召使徒；P3 全融合·两界重叠弹幕+终结收割 | 3 阶段；按 §6 进 4 结局 |
| 30 | 无幕 Boss（终章试炼 = Boss Rush 入口） | — | 可选重战 3 大 Boss | 解锁誓约上限/NG+ |

> 中型 Boss ID 在 work1 实现时可命名 `boss_act01_otto` … `boss_act28_evangel`（统一 `boss_actNN_<slug>`），写入 `campaign.actBossesDefeated`，不进 `bossesDefeated`（结局判定不变）。

### 3.3 实体分类与识别（v2.2 · 普通怪 / 精英怪 / Boss / 剧情 NPC）

> owner 2026-12-19 指示：NPC/敌人不能混称，四类实体必须在**数据、玩法、UI 名牌/血条、美术观感**上区分，同一帧 1920×1080 内一眼可辨。

| 类别 | 数据/命名 | 玩法与数值 | 名牌/UI | 美术识别 |
|---|---|---|---|---|
| **普通怪 Normal** | `category:'enemy'`；沿用 `EnemyType`（`goblin_grunt`…`citadel_heavy`）+ 卷生态复色；美术键 `enemy_<type>_<volume>`（可选） | 常规血量/伤害；单个小血条；常规金币/魂；掉落入普通池 | 无名称或小号灰白名；细血条（≤头顶 1 行） | 基础精灵按卷配色（石墓骨白 / 霜窟冰蓝 / 黑曜暗红），无描边/光晕/放大 |
| **精英怪 Elite** | `category:'elite'`、`rank:'elite'`；配置 `elite_<base>_<volume>`（复用同一 `EnemyType` 骨架，不改枚举）；计 `eliteKills`，不进 `bossesDefeated` | 血量 ×3–4、伤害 ×1.3–1.5；附 1 项精英词缀行为（护盾/吸血/召唤 2 小怪/冰爆/冲锋，数据驱动）；必掉额外金币 + 概率遗物/熔炉材料/灵魂宝石；每幕 1–2 次精英遭遇（精英房或事件伏击） | 名牌前缀「精英·<名>」；**金框/加粗血条** + 皇冠/骷髅小徽记；小地图金点 | 体型 ×1.2–1.4、**金色/暗红描边 + 底部光晕 / 专属粒子**；与普通怪同屏一眼可辨，但**不**使用 Boss 大血条/阶段条（不与 Boss 混淆） |
| **Boss** | `category:'boss'`、`tier:'mid'|'large'|'hidden'`；ID `boss_actNN_*` / `boss_warden|archlich|overlord` / 隐藏 3 个；中型写 `actBossesDefeated`，大/隐藏写 `bossesDefeated` | 2–3 阶段；独立 Boss 房；专属弹幕表；击败进幕结算 | **顶部/底部专属大血条** + 阶段刻度 + 名称条 + 登场演出（标题卡/CG） | 现有 Boss 骨架换色/换武器/缩放 + 专属招式特效；不允许用普通怪尺寸冒充；隐藏 Boss 复用 3 张隐藏 CG |
| **剧情 NPC Story NPC** | `category:'npc'`；美术键 `npc_<id>`（rig）与 `portrait_<id>`（立绘/对话）；数据在 `story` / `hub` 名册，**不在敌人池** | **非敌对**：不可被攻击/自动瞄准/范围技能选中，不造成接触伤害，不参与掉落；交互 `[E] 对话` 走 StoryOverlay / CutsceneDirector；固定站位（圣所/事件房/幕脚本），不可被推动 | 头顶**暖金/青色名牌** + 对话气泡图标（无血条、无等级框）；靠近显示 `[E] 对话` | 无武器/敌意姿态，轮廓与灯色偏暖；与普通怪/精英怪明显异色、异形；结局/幕尾关键 NPC 复用立绘 |

- **代码数据字段建议（work1 定）**：实体目录加 `category: 'enemy'|'elite'|'boss'|'npc'`、精英/ Boss 加 `rank`/`tier`；渲染层按 `category` 切换血条/名牌/图标；`npcRigs.ts` 仅作动画骨架库，**不作为实体分类依据**。
- **既有实体的归类**：`goblin_grunt/goblin_sniper/bone_knight/flame_imp/frost_mage/cursed_turret/slime_bomber/citadel_heavy` = 普通怪；`boss_warden/boss_archlich/boss_overlord` = Boss；`merchant_npc`、圣所商人、铁砧/军械库/档案台之魂、艾莉娅、凛、伊格尼斯、索恩等 = 剧情 NPC；`pet_cat`（煤球）与 `dummy` 为特殊非敌对单位（不计入敌人/NPC 池）。
- **美术验收**：抽检 3 张同屏截图（普通怪+精英怪+剧情 NPC 同框、Boss 战、圣所 NPC 群），四类名牌/血条/描边/气泡互不混淆；未新增精灵资源（精英/Boss 用运行时描边、光晕、缩放、调色实现；如需追加精英专属 aura 图，走 PIL 管线）。

---

## 4. 圣像雕像祝福（Shrines）

**生成**（30 幕版）：每幕在幕段 2 的普通战斗/宝箱房旁随机出现 1 座（每幕 1–2 座）；E 互动。

**双选**：
- **虔诚祈祷**：获得该圣像祝福（本局持续；同种叠层至 2 层，按上限）。
- **砸碎石像**：+25–45 金币 + 20 灵魂宝石碎片（本局），立即触发 1 波伏击（3 只当幕精英），失去该祝福选项。

| id | 中文名 | English | 祝福效果（草案） | 适合流派 |
|---|---|---|---|---|
| `shrine_war` | 战神像 | Shrine of War | 本局武器伤害 +12%（最多叠 1 层） | 通用/暴击 |
| `shrine_guard` | 守护像 | Shrine of Warding | 立即回满护盾；本局最大护盾 +1、护盾回复 +15% | 护盾 |
| `shrine_venom` | 猎手像 | Shrine of the Hunt | 本局暴击率 +10%，异常状态持续时间 +20% | 暴击/冰毒 |
| `shrine_sage` | 贤者像 | Shrine of the Sage | 本局技能冷却 -15%，最大能量 +20 | 召唤/技能 |
| `shrine_echo` | 回音像 | Shrine of Echoes | 每清理 2 个战斗房自动回满 1 点护盾，且额外获得 1 次三选一重抽机会（整局一次） | 全流派 |

> 与 M2 三选一天赋区别：圣像是**场景选择（祈祷 vs 砸毁）**给定向增益；天赋是随机三选一；数值池分开并受 §1 硬上限约束。

---

## 5. 重铸熔炉（Reforging Furnace）

**生成**（30 幕版）：每幕 1 座（固定出现在幕段 1/2 的宝箱房或商人房旁）；E 互动打开 `ForgeModal`（暂停栈 `modal`）。

**三种操作**（金币为主，强化可消耗灵魂宝石；费用按卷递进）：

| 操作 | 说明 | 费用（草案） | 限制 |
|---|---|---|---|
| 重铸词条 | 为当前携带武器随机生成 1 条新词缀，替换所选槽位（或填充空槽）；通用池全武器可出，武器族池只出匹配族别 | 卷内金币 25 / 35 / 50（卷 1/2/3） | 每把武器每次熔炉限 1 次；可花双倍金币保留原词缀重抽 |
| 武器强化 | 提升武器稀有度一档（common→rare→epic，最高 epic）并 +12% 基础伤害 | 金币 60 + 灵魂宝石 20（每次） | 每把武器整局仅可强化 1 次；legendary 不可强化 |
| 分解 | 分解 1 把备用/地面武器，换金币 + 能量补给 | 免费 | 仅非当前装备的备用武器；返回金币 = 稀有度基础值 |

**武器词缀池（12 条 = 8 通用 + 4 武器族；槽位：Common/Rare 1 槽，Epic/Legendary 2 槽；同 id 不可重复）**（对齐 M3-A 拍板，work1 实现以此为准）

| id | 类 | 中文名 | English | 效果（草案） | 适用族别 / 标签 |
|---|---|---|---|---|---|
| `affix_sharp` | 通用 | 锐利 | Sharp | 暴击率 +10% | 任意 / crit |
| `affix_rapid` | 通用 | 疾速 | Rapid | 射速 +12% | 任意 / crit |
| `affix_heavy` | 通用 | 重型 | Heavy | 伤害 +15%，射速 -5% | 任意 / crit |
| `affix_piercing` | 通用 | 破甲 | Piercing | 子弹穿透 +1 | 任意 / crit |
| `affix_venom` | 通用 | 淬毒 | Venomous | 命中施加中毒（2 点/秒，3 秒） | 任意 / status |
| `affix_frost` | 通用 | 霜附 | Frostbound | 命中施加 1 秒 12% 减速 | 任意 / status |
| `affix_leech` | 通用 | 汲取 | Leech | 每次暴击回复 1 点能量（0.5 秒冷却） | 任意 / shield/util |
| `affix_arcane` | 通用 | 奥能 | Arcane | 技能冷却 -8%，能量消耗 -15% | 任意 / summon |
| `affix_blast` | 武器族 | 爆裂 | Blast | 爆炸半径 +25%，爆炸/燃烧伤害 +15% | `rocket`（火箭/发射器类） |
| `affix_guard` | 武器族 | 护佑 | Warded | 持有该武器时受伤 -6%，近战弹反窗口 +15% | `melee`（近战/盾类） |
| `affix_scatter` | 武器族 | 散射 | Scatter | 弹丸 +1，单发伤害 -10% | `bullet / spread`（弹幕/散射类） |
| `affix_focus` | 武器族 | 聚焦 | Focus | 持续/蓄力伤害 +15%，命中减速 +10% | `homing / laser / cryo`（追踪/光束/冰霜类） |

---

## 6. 黑猫「煤球」协同与进化

**局内基础协同**：
- 自动拾取 60px 内金币/能量/灵魂宝石。
- 每 2.5 秒扑击附近敌人（武器基础伤害 35%），继承 `pet_attack` 钩子与 `relic_clockwork_cat` / `perk_soul_link`。
- 击杀获得猫经验；**3 级与 6 级各进化一次**（单局内，重开重置；跨幕保留？——由 work1 定：建议同一次战役每幕重置，保持 Build 与 M2 一致）。

**进化分支**（按本局主标签自动决定；平票按 crit→status→shield→summon；首次进化可三选一锁定）：

| 形态 | 中文名 | English | 决定标签 | 3 级效果 | 6 级效果 |
|---|---|---|---|---|---|
| 夜影猫 | 夜影猫 | Nightshade Cat | crit | 继承玩家 50% 暴击率；煤球暴击回 1 能量（1s cd） | 暴击产生 40px 暗影爆（60% 伤害）；暴击率额外 +5% |
| 霜毒猫 | 霜毒猫 | Venomfrost Cat | status | 煤球攻击施加 1s 冰冷 + 2s 中毒 | 击杀触发 60px 毒/冰扩散；异常时长 +15% |
| 铁壁猫 | 铁壁猫 | Aegis Cat | shield | 玩家护盾回复时释放小护盾圈（吸收 1 次伤害，10s cd） | 护盾破裂时代替承受 1 次溢出伤害（每盾周期 1 次） |
| 灵火猫 | 灵火猫 | Spiritflame Cat | summon | 扑击变 2 枚追踪灵火（45% 伤害） | 施放技能额外召唤 1 个 8s 幻影 |

**局外**：圣所「猫之赐福」升级线（Act 13 解锁，5 级）：提升煤球伤害/经验获取/初始等级/拾取范围/外观色。字段 `meta.catLevel`、`meta.catSkin`（默认 0）。

---

## 7. 每日挑战（Daily Challenge）

**规则**：每天 UTC 00:00 刷新；种子 = `hash("ironcrypt-daily-" + YYYY-MM-DD)`；固定 1 种子 + **2 正 + 1 负**因子（种子确定，全服一致）；自选英雄；每日 1 次计分（可重试取最佳）；不占战役进度。入口在圣所/标题页（Act 03 后或始终开放，work1 定）。

**评分**：`基础分 = 击杀×10 + 通关幕段×150 + Boss×500 + 灵魂宝石×2 + 剩余时间奖励（每提前 1 分钟 +30）`；因子倍率 正 ×1.15 / 负 ×1.30；本地保存最近 30 天 + 今日最佳，前 100 名；Steam 排行榜接口预留。

**因子池（16 条：8 正 / 8 负）**

| id | 类型 | 中文名 | English | 效果（草案） | effectKey |
|---|---|---|---|---|---|
| `fac_overdrive` | 正 | 火力全开 | Overdrive | 射速 +20% | `stat_mul:fireRate:0.20` |
| `fac_energy_surge` | 正 | 灵气充沛 | Energy Surge | 最大能量 +30，能量碎片回复 +20% | `stat_add:maxEnergy:30` |
| `fac_aegis_bless` | 正 | 护盾祝福 | Aegis Blessing | 最大护盾 +1，护盾回复 +20% | `stat_add:maxShield:1` |
| `fac_crit_fever` | 正 | 暴击狂热 | Crit Fever | 暴击率 +15% | `stat_add:critChance:15` |
| `fac_gold_rush` | 正 | 淘金热 | Gold Rush | 金币与灵魂宝石 +25% | `stat_mul:goldMult:0.25` |
| `fac_wind_step` | 正 | 疾风步 | Wind Step | 移速 +15%，冲刺冷却 -15% | `stat_mul:moveSpeed:0.15` |
| `fac_gift_talent` | 正 | 天赋馈赠 | Gift of Talent | 开局随机获得 1 件稀有遗物 | `start_relic:rare` |
| `fac_barrage_master` | 正 | 弹幕大师 | Barrage Master | 弹丸数 +1（散布 +10%） | `stat_add:projectiles:1` |
| `fac_crowded` | 负 | 密集恐惧 | Crowded | 敌人数量 +30%，生命 +15% | `mod:enemyCount:0.30` |
| `fac_berserk_blood` | 负 | 狂暴血潮 | Berserk Blood | 敌人移速与攻速 +15% | `mod:enemySpeed:0.15` |
| `fac_barren_crypt` | 负 | 贫瘠之墓 | Barren Crypt | 金币与灵魂宝石 -30% | `mod:goldMult:-0.30` |
| `fac_frail_body` | 负 | 脆弱之躯 | Frail Body | 玩家最大生命 -1，最大护盾 -1 | `mod:maxHp:-1` |
| `fac_ambush_elites` | 负 | 暗影伏击 | Ambush | 每段额外出现 1 只精英 | `mod:extraElites:1` |
| `fac_miasma` | 负 | 毒雾弥漫 | Miasma | 战斗房额外毒雾池，毒伤 +30% | `mod:poisonPools:1` |
| `fac_slow_curse` | 负 | 迟滞诅咒 | Sluggish Curse | 技能冷却 +25% | `mod:skillCooldown:0.25` |
| `fac_brittle_shield` | 负 | 易碎护盾 | Brittle Shield | 护盾开始回复延迟 +40% | `mod:shieldDelay:0.40` |

---

## 8. 隐藏层与隐藏 Boss（30 幕落点）

> 隐藏层不占三选一次数；隐藏 Boss 掉落不额外触发天赋选择（沿用 M2）。入口在对应幕 Boss 前的隐藏门，可跳过，不影响主线通关。

| 隐藏层 | 落点幕 | 解锁条件 | 主 Boss | 机制（3 阶段） | 首杀掉落 | 叙事钩子 |
|---|---|---|---|---|---|---|
| `镜冰回廊` Mirror Ice Cloister | **Act 14** 霜镜回廊 | 幕段内拾「霜镜碎片」+ 持有 F3/F4 任一 | `boss_pale_mirror` / 霜镜女妖·白魇 | P1 复制主手弹道（0.5s 延迟）；P2 2 冰镜分身；P3 镜面旋转+冰环收缩 | `gravity_censer` + `frost_nova_shard` 图纸 | 被当封印替代品的宫女，在冰镜里活成第二个米兰达 |
| `守誓者之厅` Hall of the Oathbound | **Act 24** 囚禁之塔 | 清空塔内战斗房后开启隐藏厅 | `boss_oathbroken` / 残誓骑士·加雷斯 | P1 举盾反伤；P2 战戟横扫+召 2 残影；P3 断誓冲锋+裂地火痕 | `thunder_halberd` | 副团长加雷斯为守墓献出铠甲，却未等到援军 |
| `回声之间` Hall of Echoes | **Act 27** 两界边界 | `fragments>=4` + `crimsonPact`（Act 23 契约） | `boss_abyss_echo` / 深渊回响 | P1 镜像玩家招式（0.6s）；P2 场地收缩至信标光圈；P3 召历代守护者残影 | `solar_thurible`；击败写入 `bossesDefeated` 使 `abyss` 结局可达 | 信标三千年的回声；问灰烬想成为什么 |

**四结局判定不变**（`resolveEnding`，顺序 `abyss → hero → tragic → redemption`）；Act 24 救出 `ariaSaved` 只影响英雄/悲剧文本温度与圣所变化，不锁死结局。详见 `STORY_AND_PROGRESSION.md` §6。

---

## 9. 与现有系统 / M2 接口挂接约定

- **战役数据**：`docs/STORY_AND_PROGRESSION.md` §7.2 的 `campaign` 字段（schema v4）与 `ACTS[actId]` 表；`storyData.ts` 注册 `src/game/story/acts/act01.ts..act30.ts`（每幕导出 intro/events/bossIntro/bossOutro/outro）。
- **目录建议**（work1 定）：`src/game/campaign/{acts.ts, actState.ts}`；`src/game/weapons/` per-weapon 处理器；`src/game/world/{shrines.ts, forge.ts, catMeta.ts}`；`src/game/daily/{dailySeed.ts, factors.ts, dailyScore.ts}`。
- **事件/任务补完**：72 条幕内事件（旧 45 条改写吸收 + 27 新增）；6 角色 18 段英雄任务（`heroQuests.ts` + `heroQuestStage`，Act 03/09/13/19/24 解锁节点）；每角色第 3 段完成后技能分支 2 选 1（`heroBranch`）；初始开放 3 名（罗文/凯伦/塞拉菲娜），其余 3 名由幕通关/灵魂宝石/Boss 解锁。
- **誓约 0–5 / Boss Rush**：复用 M2 因子/硬上限系统；誓约 1–5 逐级叠加敌人词缀/资源修正；Boss Rush 3 档（三连/五连/全 Boss+隐藏）在 Act 30「终章试炼」入口。
- **演出**：`CutsceneDirector` 契约见 `STORY_AND_PROGRESSION.md` §7.2；每幕 intro/outro 必含 `cg` beat；CG 缺失时用 `cg_prologue_gate`/`cg_act1_gate` 等现有占位不阻塞工程。

---

## 10. 30 幕 CG / 立绘需求清单（v2 新增）

**规格**：过场 CG 走 SD 1024×576 → `scripts/sd/postprocess.py` 下采样 480×270 48–64 色抖动 → `.pixel-frame`；立绘 512×512 → 128×128 像素化方框（无去背）。底模仅 `v1-5-pruned-emaonly`。所有产出写 `scripts/sd/manifest.json` 溯源。

### 10.1 新过场 CG 39 张（27 张 `open` + 12 张 `close`；另 `cg_act29_close` 可省，复用结局 CG）

| 卷 | 幕 | 新 CG（文件名 = id） | 画面要点（提示词方向） |
|---|---|---|---|
| 卷一 | 01 | `cg_act01_open` | 雨夜圣所港，灰烬与黑猫背影望向铁墓巨门，远山烽火 |
| 卷一 | 02 | `cg_act02_open` | 守墓者长廊，五百把骑士长剑插在石阶两侧，无遗骸 |
| 卷一 | 03 | `cg_act03_open` | 殉葬坑整片墓碑名字被凿去，油灯照出「无名者」 |
| 卷一 | 04 | `cg_act04_open` / `cg_act04_close` | 雪地废墟净化骑士徽记+焦黑抓痕 / 通缉令被撕碎，露出道廷火漆 |
| 卷一 | 05 | `cg_act05_open` | 道廷前哨符文囚笼+净化旗，凯伦识旧部 |
| 卷一 | 06 | `cg_act06_open` / `cg_act06_close` | 被反锁的营地大门+五百空盔甲 / 未冷的五百骑士誓约石板 |
| 卷一 | 07 | `cg_act07_open` | 血誓回廊祭台中央血誓徽记，背面刻女儿小像 |
| 卷一 | 08 | `cg_act08_open` | 达里安抱盾挡在封印门前，半身暗纹侵蚀 |
| 卷一 | 09 | `cg_act09_close` | 达里安半跪清醒交出徽记，「道廷的人带走了我的女儿」 |
| 卷一 | 10 | `cg_act10_open` / `cg_act10_close` | 外殿地缝冰蓝光爬上霜纹 / 霜窟入口开启，执灯人熄灭的灯 |
| 卷二 | 11 | `cg_act11_open` | 霜层下三千年前排队献祭者的剪影长龙 |
| 卷二 | 12 | `cg_act12_open` | 冻在冰中的信使与未送达的亲笔信 |
| 卷二 | 13 | `cg_act13_open` / `cg_act13_close` | 冰封先遣队与半露的道廷密令 / 密令「信标可成门，亦可成神」特写 |
| 卷二 | 14 | `cg_act14_open` | 霜镜映出另一个举枪的灰烬，镜中白魇低语 |
| 卷二 | 15 | `cg_act15_open` | 火焚典籍映出道廷徽记与信标重铸图表 |
| 卷二 | 16 | `cg_act16_open` / `cg_act16_close` | 三千献祭者魂火汇河，尤里安残魂立于其中 / 尤里安指向信标下方更早的失败 |
| 卷二 | 17 | `cg_act17_open` | 王陵铸坊：巨型原型熔炉与炉中黎明之火，机关锻打齿环 |
| 卷二 | 18 | `cg_act18_open` | 焰冠骑士举火把拦在金门万级台阶前 |
| 卷二 | 19 | `cg_act19_close` | 大巫妖消散，尤里安最后一次微笑，黎明之火认主 |
| 卷二 | 20 | `cg_act20_open` / `cg_act20_close` | 探子点燃导火线，黑曜堡天空被撕开一道红 / 深渊之门开始张开 |
| 卷三 | 21 | `cg_act21_open` | 黑曜石外环被改成仪场，符文一圈圈缠上封印 |
| 卷三 | 22 | `cg_act22_open` | 净化者营地火盆与悬旗，招降官索恩端坐高台 |
| 卷三 | 23 | `cg_act23_open` / `cg_act23_close` | 契约祭坛绯红漩涡与悬浮契约、黑曜匕首 / 签约烙印或祭坛碎裂（二选一色调） |
| 卷三 | 24 | `cg_act24_open` / `cg_act24_close` | 高塔囚室艾莉娅望向塔窗红月 / 救出艾莉娅，父女徽记相扣 |
| 卷三 | 25 | `cg_act25_open` | 骑士团大厅五百空位与最后一排盟誓石像 |
| 卷三 | 26 | `cg_act26_open` / `cg_act26_close` | 信标在封印之间中央，道廷符文把它变成半开的门 / 信标抉择（手持 vs 承受） |
| 卷三 | 27 | `cg_act27_open` | 门后的门——两界裂隙边缘，回响以灰烬的脸说话 |
| 卷三 | 28 | `cg_act28_open` | 米兰达立于道廷圣座，半边身体与深渊之影相融 |
| 卷三 | 29 | `cg_act29_close`（**可省**，复用 4 张结局 CG） | 绯红霸主消散，两界交汇点红蓝光柱对冲（若出图按结局分 4 色调版本） |
| 卷三 | 30 | `cg_act30_open` / `cg_act30_close` | 铁墓日出/重建（按结局切换 4 色调版本） / 新晨定妆：圣所与碑 |

> 复用现有 15 张核心 CG：`cg_prologue_*`（4 张，序章保留）、`cg_act1_gate`/`cg_act2_depths`/`cg_act3_citadel`（卷首过渡/占位）、`cg_boss_warden`（Act 09 入场）、`cg_boss_archlich`（Act 19 入场）、`cg_boss_overlord`（Act 29 入场）、`cg_boss_pale_mirror`（Act 14 隐藏入场）、`cg_boss_oathbroken`（Act 24 隐藏入场）、`cg_boss_abyss_echo`（Act 27 隐藏入场）、`cg_ending_{hero,tragic,redemption,abyss}`（4 张，Act 29/30 结局）、`codex_*` 11 张档案插图。

### 10.2 新立绘 8 张（128×128 方框，同现有立绘规格）

| id | 角色 | 出场幕 | 视觉要点 |
|---|---|---|---|
| `portrait_aria` | 艾莉娅 Aria | 24 / 29 结局 | 达里安之女，囚服斗篷与父徽记，红月光 |
| `portrait_rin` | 净袍百夫长·凛 | 04 / 05 / 13 / 21 | 道廷净化骑士重甲、白袍罩面、裁决刃 |
| `portrait_ignis` | 焚典大祭司·伊格尼斯 | 15 | 焚典火冠、焦黑典籍、火焰长袍 |
| `portrait_thorne` | 招降官·索恩 | 22 | 道廷礼袍、幻音面具、金链 |
| `portrait_orrin` | 裁决者·奥瑞恩 | 21 | 外环巡逻官、符戒手甲、黑曜盾 |
| `portrait_lampwright` | 寒潮执灯人 | 10 / 11 | 霜窟引路人、破灯与冰霜斗篷 |
| `portrait_faceless` | 祭魂使·无面 | 16 | 魂火汇河中无面祭司、三千魂灯 |
| `portrait_cinder` | 绯红使徒 | 23 / 29 | 契约代行者、绯红裂纹皮肤、黑曜匕首 |

---

## 11. SD 排产计划（按卷 3 批，与 work1 解耦）

| 批次 | 内容 | 张数 | 预计 | 验收 |
|---|---|---|---|---|
| 批次 1（卷一） | Act 01–10 新 CG（13 张）+ 立绘 `portrait_rin`/`portrait_lampwright`（2 张） | 15 | 1 个工作日出图 + 后处理；bigger 逐张审 | 一次过审目标 |
| 批次 2（卷二） | Act 11–20 新 CG（13 张）+ 立绘 `portrait_ignis`/`portrait_faceless`（2 张） | 15 | 1 个工作日 | 同上 |
| 批次 3（卷三） | Act 21–30 新 CG（13 张必出 + `cg_act29_close` 可选）+ 立绘 `portrait_aria`/`portrait_thorne`/`portrait_orrin`/`portrait_cinder`（4 张） | 17–18 | 1–1.5 个工作日 | 同上 |

- 脚本：`scripts/sd/gen_m3_cg.py`（沿用 `scripts/sd/` 既有 txt2img→postprocess→命名落盘→manifest 追加模式）；输出目录**统一 `public/assets/story/`**（CG 与立绘同目录，与现有 13 张立绘及代码路径一致；不新建 `public/assets/portraits/`）。
- 溯源：每张写 `scripts/sd/manifest.json`：`id / prompt / seed / model=v1-5-pruned-emaonly / size / postprocess / batch / status=delivered|approved`。
- 排期原则：CG 不阻塞 work1——工程先用现有 15 张复用 CG 与占位，按 `cg_actNN_open/close` 约定接线；每批审过后替换为正式图。
- 排产优先级（bigger v2.1 拍板）：**P0** 先按「每批 5 幕」滚动交付卷一 Act 01–05 正式脚本与事件文本（zh+en），随后 Act 06–10；**P1** 卷一 CG 批次 1（15 张）在 Act 01–05 文本交完后、work1 E2 接近完工时启动，不超前囤卷二/卷三 CG；**P2** 16 每日因子图标 + 4 煤球形态立绘等进入 E4/E5（M3-B/C）前用 PIL 管线（`scripts/sd/draw_m3_icons.py`）一次补齐；M5 前 40–50 张 Steam 成就图标 256×256 + `_locked` 同。

---

## 12. 内容量与验收（v2）

| 项 | 目标量 | 验收方式 |
|---|---|---|
| 30 幕战役 | 3 卷 × 10 幕，单幕 20–40 分钟 | 30 幕可进可通；`campaign.clearedActs` + `maxUnlockedAct`；死亡重试本幕（BuildSnapshot 保留） |
| 主线脚本 | 约 120 脚本 / 1,100–1,300 行 zh+en | `npm test` 校验每幕 intro/outro 含 `cg` beat、事件 ID 唯一 |
| 幕内事件 | 72 条（旧 45 改写 + 27 新增） | 每条 2–3 选择，触发点与旗标无冲突 |
| 幕 Boss | 26 中型 + 3 大 + 3 隐藏 | 逐个可击败、图鉴有条目、大 Boss 3 阶段、隐藏可跳过 |
| 战斗体量（v2.2） | 30 幕 × 3 幕段 × 7–9 房 = 21–27 房 / 幕；战斗房 16–21 间、2–3 波 × 5–10 敌、1–2 次精英遭遇/幕 | 30 幕主线实测老手 ≈10h / 一般 ≈20h（±15%）；`ActFloorConfig` 可调房数 |
| 实体分类（v2.2） | 普通怪 / 精英怪 / Boss / 剧情 NPC 四类（`category` + 名牌/血条/描边/交互区分） | 同框截图一眼可辨；剧情 NPC 不可被攻击/瞄准；精英与 Boss 血条样式不混用 |
| 新武器 | 10 把（共 20） | 每把独立机制可解锁；≥2 把质变 4 流派 |
| 圣像/熔炉 | 5 圣像 + 3 操作 + 12 词缀（1/2 槽） | 每幕可见；数值受硬上限约束 |
| 煤球 | 4 形态（3/6 级）+ 局外 5 级 | 4 流派有存在感；有独立外观/特效 |
| 每日挑战 | 16 因子 + 评分 + 本地榜 | 种子可复现；因子/分数一致 |
| 隐藏层/结局 | 3 隐藏层（Act 14/24/27）；4/4 结局 | `abyss` 实机可达 |
| 美术 | 39 新 CG + 8 新立绘 + 16 因子图标 + 4 煤球立绘 | bigger 逐批审图；全部接入游戏 |
| 时长 | 老手 ≈10h / 一般 ≈20h 主线 | 3 名玩家计时，±15%；不符调房数不削剧情/CG |
| 上架 | Steam 1.0（40–50 成就、云存档、5 语言、手柄、2x、AI 披露） | bigger + owner M6 签字 |

---

## 13. 已定案（bigger 2026-12-19 评审拍板）+ 版本记录

**v2.2（2026-12-19，owner 两条指示；待 bigger 评审/同步）**
- 战斗体量扩容：30 幕 × 3 幕段 × 7–9 房 = **21–27 房/幕**（战斗房 16–21 间、2–3 波 × 5–10 敌、1–2 次精英遭遇/幕、1 条环境词条）；约 540–660 战斗房；`ActFloorConfig` 落地建议见 §3.1。
- 实体分类：新增 **§3.3**，区分普通怪 `category:'enemy'` / 精英怪 `category:'elite', rank:'elite'` / Boss `category:'boss'`（mid·large·hidden）/ 剧情 NPC `category:'npc'`；规定数值、名牌/血条、美术识别、数据与命名约定（`npcRigs.ts` 仅作骨架库，不作分类依据）。
- §11 验收表新增「战斗体量」「实体分类」两行。

**v2.1（2026-12-19，bigger 有条件批准后对齐定稿；4 处工程契约对齐已写入）**
- 词缀池对齐 M3-A 拍板：**12 条（8 通用 + 4 武器族），槽位 Common/Rare 1 槽、Epic/Legendary 2 槽**（§5）。
- 立绘输出统一 `public/assets/story/`（不新建 `portraits/`）；隐藏脚本 ID `hidden_pale_mirror`、清 F5?/F6? 痕迹在 `STORY_AND_PROGRESSION.md` v2.1 已改。
- `campaign` v4 schema 与 `CutsceneDirector` 契约按 bigger/work1 对齐口径定稿（见 `STORY_AND_PROGRESSION.md` §7.2 v2.1）。

**已拍板（不再待确认）**
1. **26 中型 Boss 形态**：批准「现有 Boss 框架 + 数据驱动弹幕表（`bossCatalog/bossPatterns`）+ 现有 `EnemyType` 精英配色/尺寸变体」，最多按需补 ≤4 个新通用骨架，绝不为 26 个中 Boss 写独立引擎分支。
2. **单幕房数与死亡重试 Build 策略**：批准单幕 2–3 段 / 16–20 房（实测微调时长；**v2.2 按 owner 2026-12-19 指示扩容为 3 幕段 × 7–9 房 = 21–27 房、战斗房 16–21 间、2–3 波 + 1–2 精英遭遇，并明确普通怪/精英怪/Boss/剧情 NPC 四类区分，见 §3.3 与 §13 v2.2**）；死亡重试 **层/Boss 重试保留本幕 `BuildSnapshot`（层前快照恢复）**；跨幕清空临时天赋但圣所带出 2–3 件 `heritageRelics`；`seenScripts`/flags/Meta 永久不回退。
3. **`campaign` v4 schema**：`currentAct / maxUnlockedAct / clearedActs: number[] / heritageRelics: string[]` + 叙事可选增量（`actBossesDefeated / ariaSaved / throneOffer / actStartedAt / actBestSeconds`）；删 `beaconChoice`，统一 `storyFlags.hasBeacon / hasDarianBlessing` 为唯一数据源。
4. **Act 30「终章试炼」**：统一并入 **Boss Rush 3 档入口**（通关 Act 29 后在圣所与 Act 30 尾声同入口开放），不做两套重复模式。
5. **每日挑战**：**通关 Act 03（圣所首变）即开放**；M3 落本地 30 天榜 + `LeaderboardProvider`，M5 接 Steam 排行榜。
6. **文本与美术排产（owner「推进优先、不抢跑囤原画」）**：
   - **P0 立刻开工**：按「每批 5 幕」滚动交付 **卷一 Act 01–05 正式脚本与事件文本（zh+en）**，随后 Act 06–10，让 work1 E1/E2 完工后无缝接 E3 卷一可玩；
   - **P1**：卷一 CG 批次 1（13 新 CG + `portrait_rin`/`portrait_lampwright` = 15 张）安排在 Act 01–05 文本交完后、work1 E2 接近完工时启动，不超前囤卷二/卷三 CG；
   - **P2**：16 每日因子图标 + 4 煤球立绘等进入 E4/E5（M3-B/C）前用 PIL 脚本一次补齐。
7. **`CutsceneDirector` 三模式**：`cinematic / boss_entrance / letterbox_banner` + `ambientFx` + Ken Burns 锁定 1.0→1.08（详见 `STORY_AND_PROGRESSION.md` §7.2）。
