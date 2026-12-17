# IRONCRYPT · 剧情、世界观与推进设计

> 版本：v1.1（2026-12-18，已吸收 bigger 评审意见）  
> 负责：jackey（剧情/进程/美术方向）· 技术实现：work1 · 评审与验收：bigger  
> 世界观来源：`/home/copper/深渊游戏/abyss-beacon/docs/lore.md`、`endings.md`、`scripts/ch0–ch5`  
> 目标：在现有 9 层 / 3 生态 / 3 Boss / 6 角色 / 10 武器 / 6 强化线的可玩框架上，补齐**剧情叙事层 + 推进系统 + 内容体量**，使一周目+全收集流程达到 **老手约 10h、一般玩家约 20h**，完成度对齐并超过《元气骑士》，并满足 Steam 上架要求。

---

## 1. 目标与验收口径

| 项目 | 目标 | 验收方式 |
|---|---|---|
| 主线剧情 | 序章 + 3 幕 + 4 结局 + 6 份档案碎片，全部可在游戏内触发 | 逐条走查脚本触发条件；无 API-only / 无未接线文本 |
| 通关时长 | 老手 ~10h；一般玩家 ~20h | 3 名测试玩家计时（1 老手 + 2 一般），记录到结算页；误差 ±20% |
| 内容完整度 | 对齐《元气骑士》核心维度（见 §8），关键维度不低于其完成度 | bigger 按 §8 对标表逐项签字确认 |
| 操作/平台 | 键鼠 + 手柄；5 语言（en/zh/ja/ko/es）；Steam Deck 可运行 | 手柄全流程可用；语言无截断/缺 key；SD 兼容标记 |
| Steam 上架 | 桌面封装 + 成就 + 云存档 + 商店素材 + 审核分级自检 | SteamPipe 构建上传测试分支并通过 Steamworks 检查 |

**内容原则**
- 所有剧情文本、事件、档案必须**数据驱动**（`src/game/story/storyData.ts` 等 TS 数据模块），和 UI/引擎解耦，支持 5 语言 key。
- 叙事**不打断手感**：过场可跳过、可回看（对话记录），Boss 演出 ≤ 8 秒，楼层入场字幕 ≤ 4 秒；不加入强制慢走对话。
- 死亡与重开不丢剧情进度：已看对话、已收集碎片、结局 flag 立即写入 `MetaProgress`。

---

## 2. 世界观（承接《深渊信标》，对齐 IRONCRYPT 现有结构）

### 2.1 核心设定

- **深渊之门**：位于帝国北境阿尔比斯山脉深处的两界裂缝。三千年前人类发现以混沌为食的恶魔维度「深渊」。
- **深渊信标（Beacon）**：三千年前铸造的黑曜石立方体神器，以「自愿献祭的高阶灵魂」为锚维持封印。开国皇帝「黎明者」尤里安·艾瑟尔为首任锚定者；一千年前将军「血眼」卡拉德重铸封印。
- **守墓骑士团（Wardens of the Seal）**：八百年前建立，驻守皇陵外围。团长「灰狼」达里安继承父志。三年前封印衰竭，达里安向帝国道廷求援，只得到「封印稳固，无需担忧」。他并不知道，道廷早已被渗透。
- **道廷阴谋**：道廷大祭司「圣眼」米兰达发现信标既能封印也能被劫持为永久两界通道。她想要信标，统治帝国。
- **玩家**：佣兵「灰烬」（被道廷通缉的北境屠村「元凶」，实为替罪羊）。收到达里安求援信号，带着黑猫伙伴「煤球」进入铁墓（IRONCRYPT = 皇陵/铁墓）。

### 2.2 IRONCRYPT 关卡映射

现有 `STAGES` 为 3 生态 × 3 层。剧情把「五层皇陵」压缩进 9 层，并把三幕分别对应三生态：

| 幕 | 生态 / 区域 | 楼层 | 剧情阶段名 | 主 Boss | 核心叙事 |
|---|---|---|---|---|---|
| 序章 | 圣所港（Sanctuary Hub） | — | 灰烬的召唤 | — | 通缉令、黑猫、求援信号、进入铁墓 |
| 第一幕 | 石墓 Stone Catacombs | 1-1 / 1-2 / 1-3 | 皇陵入口 → 守墓者长廊 → 封印外殿 | **钢铁守望者**（达里安，被侵蚀） | 发现骑士团被屠杀的真相；击败达里安后得知米兰达劫持信标与女儿被囚 |
| 第二幕 | 霜窟 Frost Crypt | 2-1 / 2-2 / 2-3 | 深坑回廊 → 霜葬密室 → 初代封印者陵寝 | **冰霜大巫妖**（初代锚定者尤里安残魂） | 找到「信标重铸计划」与道廷密令；初代锚定者残留的黎明之火 |
| 第三幕 | 黑曜堡 Obsidian Citadel | 3-1 / 3-2 / 3-3 | 封印之间 → 深渊之门 → 两界交汇点 | **绯红霸主**（米兰达与深渊领主融合体） | 3-1 入口**信标抉择**；揭露完整「信标劫持计划」；最终战与 4 结局 |

**房间/事件体系**：在现有 `start/combat/treasure/merchant/portal/boss` 的基础上新增 `event` 房间（每层 1–2 个，进房触发 1 段事件脚本，含 2–3 个选择），并在每层入口触发一次「楼层字幕 + 短对白」。

### 2.3 角色表

现有 6 名可玩角色（见 `src/game/data.ts` / `i18n.ts`）均以「灰烬」之名共享主线；每人有独立动机与 3 段专属任务线（终章解锁专属尾声对白/遗物）。

| 角色 | 现有称谓 | 剧情身份 | 与主线的钩子 | 专属任务 NPC |
|---|---|---|---|---|
| 罗文爵士 Sir Rowan | 铁血骑士 | 前守墓骑士团百夫长，三年前被派往北境求援后失踪 | 认识达里安；知道骑士团旧口令 | 老兵「残盾」 |
| 凯伦 Kaelen | 闪电突击手 | 道廷「净化骑士团」叛逃者，看不惯米兰达 | 带着道廷令箭；提供「道廷密令」线索 | 逃兵「灰隼」 |
| 塞拉菲娜 Seraphina | 唤灵召唤师 | 与守墓骑士亡魂通灵者 | 能听见达里安的亡魂低语 | 守墓亡魂「守夜人」 |
| 维洛尔 Vaelor | 绯红浪人 | 来自深渊边缘的猎魔人，为报家仇追查绯红领主 | 认得深渊契约 | 猎魔人「红弦」 |
| 妮克莎拉 Nyxara | 虚空奥术师 | 研究信标符文的前宫廷学者 | 能解读信标碎片 | 囚徒学者「灰页」 |
| 莱拉 Lyra | 机械工匠 | 铁墓机关与钢铁守望者的维护师 | 知道机关弱点；想取回父亲留下的图纸 | 机关师「老扳手」 |

**非玩家 NPC**
- 黑猫「煤球」：源于信标裂隙的黑猫，是信标的眼睛；在隐藏结局中会开口说话。
- 圣所商人（现有 `merchant_npc`）：军火贩子，剧情上为守墓骑士团军需官亡魂。
- 强化铁砧 / 武器军械库（现有 Hub 交互）：铁砧是守墓骑士旧铸炉；军械库是骑士团遗物架。
- 升级现有 `scroll_desk` 档案台（Codex）：可从 Hub / 暂停菜单打开（统一复用同一个 `CodexModal`，替换旧 chronicle 弹窗）。

---

## 3. 主线剧情大纲与逐层节拍

### 3.1 幕结构与过场

| 编号 | 触发 | 类型 | 预计时长 | 内容 |
|---|---|---|---|---|
| `prologue` | 首次点击开始（可跳过） | 分镜过场 | 60–90s | 通缉令、达里安求援、黑猫出现、铁墓大门开启（沿用 ch0 精简版） |
| `act1-intro` | 首次进入 1-1 | 入场对白 | 15s | 罗文/骑士旧口令；「三年前这里还有五百名骑士」 |
| `boss-warden-intro` / `outro` | 1-3 Boss 战前后 | Boss 演出 | 8s / 25s | 达里安认出玩家；战败后短暂清醒：「道廷的人……不是来帮我们的……她带走了我的女儿」并交出血誓徽记 |
| `act2-intro` | 首次进入 2-1 | 入场对白 | 15s | 霜窟深处传来初代锚定者的低语；亡魂指引 |
| `boss-archlich-intro` / `outro` | 2-3 Boss 战前后 | Boss 演出 | 8s / 25s | 初代锚定者尤里安的残魂：「以灵魂为薪……三千年了……火还没熄」；留下黎明之火 |
| `act3-intro` | 首次进入 3-1 | 入场对白 | 15s | 看到被侵蚀的信标与道廷符文；**信标抉择** |
| `beacon-choice` | 3-1 进入后（一次性） | 选择框 | 20s | 「拿走信标」→ `hasBeacon=true`；「留下信标」→ `hasDarianBlessing=true` |
| `boss-overlord-intro` / `outro` | 3-3 Boss 战前后 | Boss 演出 | 10s / 30s | 米兰达与绯红融合；玩家依 flag 与碎片数进入 4 结局之一 |
| `ending-*` ×4 | 最终 Boss 后 | 结局 CG + 结算 | 60–90s | 见 §3.3 |
| `hub-interludes` ×3 | 击败 3 个主 Boss 后回 Hub | 短对白 | 15s | 圣所逐步变化（铁砧觉醒/军械库解锁/信标微光） |
| `hero-quest-*` | 各角色 3 段任务 | 对话 + 挑战 | 每段 2–3min | 放在 Hub 与对应生态的隐藏房 |

### 3.2 逐层节拍与内容清单

| 楼层 | 入场/事件 | 档案碎片 | 关键敌人/机关台词（Bark） | Boss |
|---|---|---|---|---|
| 1-1 皇陵入口 | act1-intro；事件 1–2（公告栏通缉令/垂死骑士） | **F1 通缉令**（固定于 1-1 某战斗房宝箱/可调查点） | 恶魔犬、骷髅战士 | — |
| 1-2 守墓者长廊 | 事件 1–2（集体墓志铭/反锁房间） | — | 尖叫者、地狱骑士 | — |
| 1-3 封印外殿 | boss-warden-intro/outro；事件 1 | **F2 信标重铸计划·残页**（Boss 房后） | 地狱骑士守卫 | 钢铁守望者 |
| 2-1 深坑回廊 | act2-intro；事件 1–2（水渠幸存者/死路书信） | **F3 达里安给皇帝的亲笔信** | 恶魔猎人、地狱骑士 | — |
| 2-2 霜葬密室 | 事件 1–2（隐藏房入口/冰封骑士） | **F4 道廷密令**（隐藏房，需击杀本层精英后开启） | 冰霜法师、石像鬼 | — |
| 2-3 初代陵寝 | boss-archlich-intro/outro | — | 冰霜法师、地狱骑士 | 冰霜大巫妖 |
| 3-1 封印之间 | act3-intro；beacon-choice；事件 1–2 | **F5 信标劫持计划**（选择前可调查祭坛） | 魔化守卫、恶魔猎人 | — |
| 3-2 深渊之门 | 事件 1–2（达里安之女线索/道廷符文） | **F6 达里安之女囚禁地址** | 地狱骑士、尖叫者 | — |
| 3-3 两界交汇点 | boss-overlord-intro/outro；结局 | — | 全部高阶敌人召唤物 | 绯红霸主 |

**档案与图鉴解锁**
- 收集 ≥4 碎片：解锁「七次入侵编年史」。
- 收集 ≥5 碎片：解锁「深渊生物图鉴」。
- 收集 6/6：解锁「米兰达私人日志」并满足英雄结局条件。

### 3.3 四结局（条件与回报）

| 结局 | ID | 条件 | 文本/演出核心 | 解锁 |
|---|---|---|---|---|
| 英雄结局 | `hero` | `hasBeacon && fragments>=6`（击败绯红霸主） | 救出达里安之女；三年后重建骑士团，灰烬成为新团长 | 成就「真正的守护者」；`oathLevel` 上限 +1 |
| 悲剧结局 | `tragic` | `hasBeacon && fragments<6` | 米兰达死，道廷阴谋未曝光；灰烬被通缉流亡 | 成就「睡着的深渊」 |
| 救赎结局 | `redemption` | `!hasBeacon && hasDarianBlessing` | 达里安灵魂与信标融合永久封印；无人知晓真相 | 成就「无字之碑」 |
| 深渊结局（隐藏） | `abyss` | `hasBeacon && 击败隐藏 Boss「深渊回响」 && 持有绯红契约` | 灰烬利用信标成为两界新主宰 | 成就「新的主人」；解锁 NG+ 隐藏难度皮肤 |

> 结局判定顺序：`abyss` → `hero` → `tragic` → `redemption`（在 `storyData.ts` 写成纯函数 `resolveEnding(flags, meta): EndingId`；Boss 进度读 `meta.bossesDefeated` 的 `boss_overlord` / `boss_abyss_echo`，不重复存旗标；可单测）。

---

## 4. 剧情系统设计（给 work1 的实现契约）

### 4.1 数据模型（已按 bigger 评审定稿：`src/game/story/types.ts` + `src/game/types.ts` 扩展）

当前 `src/game/story/types.ts` 为唯一类型源（`LocalizedText`、`StoryLine`、`StoryChoice`、`StoryScript`、`StoryFlags`、`EndingId`、`StoryBossId`）。`MetaProgress` 新增（存档 `ironcrypt_meta_v3`，v3→v2→v1 级联迁移 + `schemaVersion: 3`）：

```ts
storyFlags: {
  fragments: string[];          // 'F1'..'F6'
  hasBeacon: boolean;
  hasDarianBlessing: boolean;
  crimsonPact: boolean;         // 隐藏结局前置（事件/隐藏房）
};
seenScripts: string[];          // 已看过的一次性脚本，支持「跳过已读」
seenEndings: EndingId[];
codexUnlocked: string[];
heroQuestStage: Record<HeroId, number>; // 0..3
oathLevel: number;              // 0..5
runSeed?: number;
schemaVersion: 3;
totalPlaySeconds: number;            // 累计游玩时长（10h/20h 验收）
currentRunMs?: number;
```

**Boss 进度单一数据源**：不在 `storyFlags` 里重复存 `darianDefeated / archlichDefeated / overlordDefeated / abyssEchoDefeated`；统一读 `MetaProgress.bossesDefeated`（规范英文名 → `boss_warden / boss_archlich / boss_overlord / boss_abyss_echo`），由 `storyData.ts` 的 `bossDefeated()` / `resolveEnding(flags, meta)` 读取，避免双写漂移。


### 4.2 触发管线（独立子系统 + 类型化事件总线）

采纳 bigger 架构评审：**不要把 StoryManager 堆进 5371 行的 `engine.ts`，也不走高频 `HudSnapshot`**。

**推荐目录**
```
src/game/events/gameBus.ts        // 无 DOM 依赖的 TypedEventBus（纯 TS，可 Node 单测）
src/game/storage/saveStore.ts     // StorageProvider 抽象 + v1/v2→v3 迁移（M5 换磁盘文件/Steam Cloud 零侵入）
src/game/story/types.ts           // 唯一类型源（已落地）
src/game/story/storyData.ts       // 脚本注册表 + resolveEnding / bossDefeated 纯函数
src/game/story/storyManager.ts    // 独立 StoryManager（与 GameEngine 平级，subscribe 给 React）
src/game/story/codexData.ts       // 档案/图鉴数据与解锁规则
src/game/story/storyI18n.ts       // 剧情 5 语言包（独立于 1572 行的 i18n.ts）
src/components/StoryOverlay.tsx   // 过场/对话/打字机/跳过/历史/选项（键鼠+手柄）
src/components/CodexModal.tsx     // 5 页签档案（升级替换现有 scroll_desk → chronicle）
```

- `GameEngine` 只在楼层进入、房间进入、Boss 战前后、交互点、结算时向 `gameBus` emit 类型化事件；暂停改为**命名暂停栈** `pushPause('story'|'modal'|'map'|'pause') / popPause(...)`，避免互相覆盖 paused 布尔值。
- `StoryManager` 维护 `StoryRuntimeState { activeScriptId, lineIndex, phase, history }`，通过 `subscribe` 让 `StoryOverlay` 单独订阅；结束/选择写回 `MetaProgress.storyFlags` 并持久化。
- **输入焦点栈**（`App.tsx`）：`StoryOverlay > Codex/HubModal > FloorMap > Pause > Gameplay`；StoryOverlay 打开时隐藏准星与底部提示，Esc 先关 Overlay。
- **Hub 档案入口合并**：直接复用并升级现有 `scroll_desk -> chronicle` 弹窗为 `CodexModal`（暂停菜单同一入口），不并存两套档案弹窗。
- **测试**：M1 引入 vitest（或 `tsx + node --test`，不加运行期依赖），覆盖 `resolveEnding`、`bossDefeated`、v2→v3 迁移；顺手把 `TitleScreen.tsx` 第 62 行 `total: 10` 硬编码改为 `WEAPONS.length`。
- 存档 `StorageProvider` 抽出读写；M5 落盘 JSON 文件（原子写 + `.bak`）接 Steam Auto-Cloud，不再依赖 WebView localStorage。
- 脚本内容以 `src/game/story/` 下内联 zh+en 的 TS 模块交付（`mainScripts.ts`、`fragments.ts`、`events.ts`、`heroQuests.ts`）；`story.*` i18n key 只用于 Overlay 界面文字（跳过/历史/继续等）。


### 4.3 事件与隐藏房

- 新房间类型 `event`：在 `dungeon.ts` 房间分配中每层保证 1 个（2-2 等隐藏房需前置 flag）；进入触发 `event-<act>-<n>` 脚本（45 条，每幕 15 条，见 §5）。
- 事件结果类型：回复/增益（少量 HP/能量/金币/临时 Buff）、选择牺牲（金币换碎片线索）、战斗伏击、纯叙事。**不得给永久掉落**，永久收益只走碎片、图鉴、hero quest 与成就。
- 隐藏房：2-2 隐藏房放 F4；3-2 隐藏房放隐藏 Boss 入口（需 `fragments>=4` 或持有 `crimsonPact`）。

### 4.4 Codex / 档案界面

- 入口：Hub 现有 `scroll_desk` 档案点 + 暂停菜单「档案」（统一复用同一个 `CodexModal`，替换旧 chronicle 弹窗，不并存）。
- 页签：世界观、档案碎片（6 格，未解锁显示剪影与获取提示）、编年史（4 碎片解锁）、深渊生物图鉴（5 碎片解锁，12–20 条）、英雄档案（6 角色 + 个人任务进度）。
- 数据由 `story/codexData.ts`（或 `fragments.ts` 导出的 `CODEX_*`）提供；解锁即持久化到 `codexUnlocked`。


## 5. 内容体量与时长预算（10h / 20h 从哪来）

### 5.1 文本与内容制作量

| 资产 | 数量 | 说明 |
|---|---|---|
| 主线脚本（序章+3 幕+3 Boss intro/outro+3 Hub 过场+4 结局） | ~17 个脚本 / ~420 行对白 | 每行 ≤ 28 中文字（对话框两行内）；含 5 语言 |
| 事件脚本 | 45 条（每幕 15 条）× ~6 行 = ~270 行 | 每条 2–3 个选择 |
| 档案碎片/图鉴/编年史文本 | 6 碎片 + 20 图鉴 + 8 编年史 + 1 私人日志 ≈ 45 条 | 每条 80–200 字 |
| 英雄专属任务 | 6 角色 × 3 段 = 18 段（~120 行） | 每段 2–3 分钟 |
| 敌人/Boss Bark 与环境叙事文本 | ~60 条 | 短句，飘字/字幕 |
| 过场 CG / 立绘 | CG 8 张 + 立绘 12 张（6 英雄+3 Boss+3 NPC）+ 图标若干 | SD 生成，见 §7 |

### 5.2 时长预算（首通到全成就）

| 内容块 | 老手（h） | 一般玩家（h） | 依据 |
|---|---|---|---|
| 主线首通（9 层 + 剧情过场，约 4–6 局） | 2.5 | 5.0 | 单局 25–35min；一般玩家多 2–3 次重试 |
| 其余 3 个结局（换选择重打关键段） | 1.5 | 3.0 | 3 条结局线 × 1 局左右 |
| 6 英雄专属任务（18 段） | 1.5 | 3.0 | 每段 3–8min（含短战斗） |
| 收集与图鉴（6 碎片 + 图鉴解锁 + 阅读） | 1.0 | 2.0 | 隐藏房/事件探索 |
| 隐藏 Boss / 隐藏层 / 挑战房 | 1.0 | 2.5 | 3 个隐藏 Boss（每幕 1 个）+ 隐藏层 |
| 誓约难度 1–5 + Boss Rush 3 档 | 1.5 | 3.0 | 复用内容 + 词条变化 |
| 武器精通 10 把 + 遗物图鉴 | 1.0 | 1.5 | 每把武器精通任务 2–4min |
| 合计 | **10.0** | **20.0** | 通过内嵌计时统计（run 时长 + 结算页）验证 |

> 若实测偏离：优先调整「事件/隐藏房数量」与「誓约难度解锁条件」，不削减主线脚本。

---

## 6. 推进系统扩展（在现有 Anvil/Armory 之上）

> v1.1：按 bigger 评审，**局内 Build 深度提前到 M2**（元气骑士核心留存来源），遗物 + 过层三选一天赋 + 4 条可感知流派先行；45 条事件全量放在 M3。

| 系统 | 现状 | 新增设计 | 优先级 |
|---|---|---|---|
| 过层三选一天赋（Perks） | 无 | 每过一小关/Boss 后从 3 个随机天赋中选 1；天赋池 30 个（护盾/元素免疫/子弹反弹/近战消弹/暴击回能等）；与遗物叠加 | P0（M2） |
| 局内遗物/恩赐 | 仅掉落地武器 | 30 种遗物/恩赐（事件、Boss、隐藏房产出；每局 3–5 件，4 档稀有度），支撑 4 条流派：**暴击弹幕 / 冰毒异常 / 护盾反伤 / 技能召唤** | P0（M2） |
| 武器库 | 10 把 | 扩充至 **≥20 把**差异化武器（新增近战弹反、激光、蓄力、召唤、元素连锁与隐藏武器）；局内武器词条 + 重铸工匠 | P1（M3） |
| 角色与技能 | 6 角色各 1 主动 + 1 被动，初始 6/6 全开 | 初始仅开放 2–3 名，其余由剧情/灵魂宝石/Boss 击杀逐步解锁；每角色 3 段专属任务完成后技能分支 2 选 1 + 专属遗物 | P1（M3） |
| 地牢交互设施与煤球协同 | 仅宝箱/商人 | 圣像雕像祝福、重铸熔炉、机关/抽奖机；黑猫煤球局内协同（拾取/辅助/进化） | P1（M3） |
| 永久强化 | 6 条 × 5 级 Anvil | 保持；新增 2 条剧情解锁线（「信标共鸣」「猫之赐福」） | P1 |
| 关卡 | 9 层 / 3 生态 | 每幕 1 个隐藏层 + 隐藏 Boss（共 3 个 + 隐藏 Boss「深渊回响」）；每层 1–2 事件房 | P1（M3） |
| 难度/重玩 | 无 | 誓约 0–5（敌人词缀/弹幕密度/资源修正）；Boss Rush 3 档；**每日挑战（固定种子 + 正负挑战因子）P1 纳入 M3** | P1（M3） |
| 成就 | 无 | 40–50 个 Steam 成就 | P1（M5） |
| 联机 | 无 | **Steam 1.0 首发不含联机**（单机 + 每日种子 + 本地/Steam 排行榜）；1.1 免费更新再做联机（需 owner 最终确认） | 1.1 |
| 叙事与无障碍 | 无 | 对话记录、已读跳过、自动播放、字幕大小、色弱/震动开关 | P2 |


## 7. 美术与音频方向（SD 管线，已按 bigger 评审纠正色板/尺寸/布局）

可用资源：Stable Diffusion WebUI API `http://192.168.1.101:7860`（A1111 `/sdapi/v1/txt2img`）。M4 可协同团队美工助手 Blackcat 批量出图与后处理；jackey 负责分镜与提示词；bigger 负责构图与融合评审。

### 7.1 风格基线（铁墓色板，不用赛博紫）

- 沿用游戏现有 UI 材质：**暖青铜木铁框**（`#5a3e28` / `#c99762` / `#2b1d13`）+ **深铁灰底**（`#121318` / `#1c1d24`）+ **琥珀金**（`#f59e0b` / `#fde047`）+ **冰蓝**（`#38bdf8`）+ **绯红**（`#f43f5e`）。
- 游戏内角色/敌人/场景瓦片继续用现有程序化像素 sprite（保 60fps 与碰撞一致）；SD 只做**叙事美术**（过场 CG、立绘、Codex 插图、标题/Steam 素材），全部经强制像素化后处理消除「高清 AI 贴图违和感」。

### 7.2 产出清单与后处理（`scripts/sd/postprocess.py`）

| 类别 | SD 生成 | 后处理 | 数量 | 用途 |
|---|---|---|---|---|
| 角色立绘（半身） | 512×512 | 去背 → nearest-neighbor 下采样 96×96 或 128×128 → 32–48 色量化（对齐铁墓色板）→ 1px `#120c08` 外描边；前端 `.pixelated` | 12（6 英雄+3 Boss+3 NPC） | 对话框立绘 |
| 过场 CG | 1024×576 | 下采样至 320×180 或 480×270 像素网格 → 48–64 色有序抖动（Bayer dithering），整数倍渲染，配 `.pixel-frame` | 8 | `StoryOverlay` 背景 |
| Codex 插图 | 512×384 | 下采样至 160×120 像素网格 + 暗角，嵌 `.pixel-frame-dark` | 12–20 | 图鉴/档案/编年史 |
| 标题/Steam 素材 | 按 Valve 现行 2x 规格 | 见下 | 5–8 | 商店页与标题 |
| 图标/徽章 | 64/128/256 | 像素化 | 4 结局徽章 + 成就图标 10–20 | 结算/成就 |

**Steam 2x 规格**：Header Capsule 920×430、Small Capsule 462×174、Main Capsule 1232×706、Vertical Capsule 748×896、Library Capsule 600×900、Library Hero 3840×1240（无字）+ Library Logo 透明 PNG（宽 ≥1280）、实机截图 ≥5 张 1920×1080。
**标题/胶囊构图**：三分法纵深——中景偏右为灰烬与黑猫煤球侧背影面向深渊裂隙；中景偏高为黑曜石拱门与琥珀/绯红信标光；左侧与中上留 35% 低频暗部放 IRONCRYPT 金属像素 Logo，主体不遮字。

### 7.3 StoryOverlay 布局规范

- 上下 8–10% 纯黑电影信箱边；CG 居中 16:9 配 `.pixel-frame` 边框（无 CG 时 70% 暗化当前实机画面）。
- 底部对话框复用 `.pixel-frame` / `.pixel-frame-dark` + 四角青铜铆钉，高 160–188px；1280×720 与 Steam Deck 1280×800 下正文字号 ≥14–16px。
- 说话人半身立绘立在对话框左/右上沿（160–192px 整数倍显示，下缘略压边框做景深），非说话人降亮退后；选项栏 2–4 项置于对话框正上方，焦点沿用 `.weapon-slot-active` 金框，键鼠/手柄全可用；右上「长按跳过」，右下「历史 [L] / 自动 [A] / 继续」。

### 7.4 管线约定

- 生成脚本放 `scripts/sd/`（提示词、负向词、seed、尺寸、底模名写入 `manifest.json`，底模须可商用并留溯源，供 Steam AI 内容披露）；生成物放 `public/assets/story/`，命名 `cg_<key>.png` / `portrait_<key>.png`，必须可复现。
- prompt 模板：`16-bit pixel art, dark fantasy dungeon, bronze and iron palette, amber torchlight, crimson accent, retro game cutscene, cinematic composition, ...`；负向：`neon, cyberpunk, purple glow, blurry, photo, 3d render, text, watermark, extra limbs`。每张过 QA（主体清晰、无错字/水印、色板一致），不合格改 seed/提示词重生成并放 `_rejected/`。
- **仓库清理**：`public/assets/aistudio/` 约 10MB 遗留参考图在 M5 打包前移出 `public/`。
- 音频：3 生态 + Hub + 最终战各 1 首 chiptune BGM（扩展现有合成音频体系），Boss 战加 intro stinger；音效沿用 `audio.ts`，不强制配音。


## 8. 《元气骑士》完成度对标清单（v1.1 修订）

| 维度 | 元气骑士 | IRONCRYPT 现状 | 目标（≥ 完成度） | 负责 |
|---|---|---|---|---|
| 可玩角色 | 多角色，技能独立 | 6 角色（初始全开） | 6 角色；初始开放 2–3 名，其余由剧情/宝石/Boss 逐步解锁；专属任务 + 技能分支 2 选 1 + 专属遗物 | work1 + jackey |
| 武器库 | 数十把，随机掉落 | 10 把 | **≥20 把**差异化武器（近战弹反/激光/蓄力/召唤/元素连锁/隐藏武器）+ 局内词条 + 重铸工匠 | work1 |
| 局内 Build | 大量天赋/词条/道具 | 仅局外升级 | **过层三选一天赋池 30 + 遗物/恩赐 30 + 武器词条**；4 条可感知流派（暴击弹幕/冰毒异常/护盾反伤/技能召唤） | work1 + bigger 评审 |
| 地牢交互 | 圣像/重铸/机关/宠物协同 | 宝箱/商人 | 圣像雕像祝福、重铸熔炉、机关/抽奖机；黑猫煤球局内协同 | work1 |
| 关卡/Boss | 多章节、每章 Boss、隐藏关 | 3 生态/9 层/3 Boss | +3 隐藏 Boss（+隐藏 Boss「深渊回响」）、每幕隐藏层、事件房、秘密房 | work1 |
| 剧情/叙事 | 轻叙事+彩蛋 | 无 | 主线 3 幕 + 4 结局 + 45 事件 + 档案图鉴 + 英雄任务 | jackey 设计 / work1 实现 |
| 难度/重玩 | 多难度/挑战因子 | 无 | 誓约 0–5 + Boss Rush + **每日挑战（固定种子+正负因子）** | work1 |
| 局外成长 | 花园/猫/升级 | Anvil 6 线 + Armory | +2 条剧情解锁线 + 猫伙伴升级；角色分阶段解锁 | work1 + jackey |
| 手感/反馈 | 成熟 | 已有 hitstop/屏震/弹幕 | 保持并加 Boss 第三阶段演出/语音条 | work1 |
| 平台/联机 | PC/移动，支持联机 | Web 单机 | Steam 1.0 完整单机 + 每日种子 + 排行榜；**联机列为 1.1 免费更新**（bigger 评审结论；owner 若要求首发联机需单独立项） | work1 + bigger |
| 成就/存档 | 有 | localStorage | Steam 成就 40+、云存档（磁盘 JSON）、5 语言、离线字体本地化 | work1 |
| 美术/UI | 像素风完整 | 程序化像素 sprite | SD 过场/立绘/Codex + 2x Steam 素材，统一铁墓色板与像素化后处理 | jackey/bigger |


## 9. Steam 上架清单（含 bigger 评审补充项）

**技术 / 封装（选型：Tauri 2 首选）**
- [ ] Tauri 2（Rust 壳 + 系统 WebView + steamworks-rs，包体 10–25MB）第一周 1 天 Spike：Windows + Steam Deck/Proton 下验证 Steam Overlay、手柄、60fps、WebAudio 延迟；若 Overlay 硬伤则回退 Electron + steamworks.js
- [ ] 桌面封装（Win/macOS/Linux）+ 分辨率/全屏/窗口化/帧率限制设置
- [ ] **离线字体本地化**：`index.html` 的 Google Fonts（Press Start 2P / Silkscreen）改本地打包 woff2（@fontsource 或本地文件），离线/国区可用
- [ ] **清理模板冗余依赖**：移除 `@google/genai`、`express`、`.env.example` 等发行不需要项
- [ ] 手柄全流程（选人/对话选项/Codex/商店/右摇杆瞄准）+ 动态按键图标（键鼠↔手柄切换）+ 键位重绑定
- [ ] Steamworks：App ID、SteamPipe 上传、成就（40+）、**Steam Auto-Cloud（磁盘 JSON，经 StorageProvider 原子写 + .bak）**、Overlay、Rich Presence（可选）
- [ ] Steam Deck Verified 检查（性能 ≥60fps、文本可读、手柄默认可用）
- [ ] 离线单机可玩；本地崩溃/错误日志

**内容/合规**
- [ ] 商店页素材：Header 920×430 / Small 462×174 / Main 1232×706 / Vertical 748×896 / Library 600×900 / Hero 3840×1240 + Logo（≥1280 宽）/ 实机截图 ≥5 张 1920×1080 / 30–60s 预告片
- [ ] **Steam AI 内容披露**：按 Valve Pre-Generated AI Content Disclosure 填报；SD 底模可商用并保留 `manifest.json` 溯源
- [ ] 5 语言 UI/剧情/成就文本 QA；**西语等长文本防溢出**（按钮/对话框不写死窄宽度；对话内联 zh+en，ja/ko/es 回退 en 后补齐）
- [ ] 年龄分级自评（奇幻暴力/少量血腥；无性/无赌博）
- [ ] 隐私/EULA/第三方许可（字体、音频、素材）清单；**移出 `public/assets/aistudio/` 约 10MB 遗留参考图**
- [ ] Playtest 分支 + 至少 3 名外部玩家计时与反馈

**发布验收**
- [ ] 老手 ~10h / 一般 ~20h 实测记录（用 `totalPlaySeconds`/`currentRunMs` 统计）
- [ ] bigger 按 §8 逐项确认「不低/超过元气骑士完成度」
- [ ] 无 P0/P1 缺陷；v1/v2 旧存档级联升级不丢失
- [ ] 通过 Steam 审核预检（Valve 提交清单）；联机 1.1 计划已记录


## 10. 里程碑与分工（v1.1）

| 里程碑 | 内容 | 负责 | 验收（bigger 门禁） |
|---|---|---|---|
| M0 设计定稿 | 本文档按 bigger 评审修订并确认 | jackey → bigger | bigger 确认 M0 定稿（无阻塞意见） |
| M1 叙事内核（不变，进行中） | `gameBus` + 暂停栈 + `saveStore` v3 + `story/{types,storyData,storyManager,codexData,storyI18n}` + `StoryOverlay` + `CodexModal`（整合 chronicle）+ `resolveEnding` 单测 + 标题 total 硬编码修复；接序章/3 幕/3 Boss 前后/信标抉择/4 结局/3 Hub 过场 | work1 | typecheck+build 绿、可跳过/回看、触发点全接、v2 存档不丢、单测通过 |
| M2 Build 骨架先行（提前） | **30 遗物/恩赐 + 过层三选一天赋池 30 + 4 条流派**；同步落地 **15 条代表事件（每幕 5 条）+ 6 碎片点位**（保证 4 结局全可达）；英雄任务框架 | work1（架构先过大评审） + jackey(文本) | bigger 评审 Build 深度；全收集状态可达；玩法可感知 4 流派 |
| M3 内容与体量扩充 | 45 条事件全量、6 角色 18 段专属任务 + 技能分支 2 选 1、初始 2–3 角色解锁节奏、3 隐藏层/隐藏 Boss（+深渊回响）、武器 ≥20、圣像/重铸熔炉/煤球协同、誓约 0–5、Boss Rush、每日挑战 | work1 + jackey(文本/数值) | 每系统有数据表与 UI；老手 ~10h / 一般 ~20h 计时达标 |
| M4 美术/音频 | SD 立绘/CG/Codex 插图/标题素材（按 §7 铁墓色板 + 像素化后处理）、BGM 扩展 | jackey 分镜与提示词 + Blackcat 批量出图 + bigger 融合评审 | 素材全部实际接入游戏；无占位 |
| M5 Steam 准备 | Tauri 2 Spike + 桌面封装、Steamworks（成就/云存档/Overlay）、离线字体、冗余依赖清理、手柄、设置页、商店 2x 素材、AI 披露 | work1 + bigger 审核 | Steam 测试分支可下载运行；§9 检查清单通过 |
| M6 验收发布 | 3 名玩家计时、缺陷修复、bigger 完成度确认、提交审核 | 全员 | bigger 按 §8/§9 签字确认「≥元气骑士 + 可上架」 |

**协作约定**
- 我（jackey）负责：本文档迭代、剧情/事件/档案/英雄任务文本（zh+en，已交付 `src/game/story/mainScripts.ts`、`fragments.ts`、`events.ts`、`heroQuests.ts`）、美术分镜/提示词、UI/UX 评审。
- work1 负责：全部工程实现（事件总线、引擎接线、StoryManager/UI、存档、Build 系统、封装、Steam 集成、性能、单测）。
- bigger 负责：M0–M6 各里程碑架构/美术评审门禁，并在 M6 按 §8（修订后）与 §9 对「完成度达到/超过元气骑士 + 10h/20h + Steam 上架」做最终签字确认。
- 若我的上下文/token 不足：由 bigger 直接接管文档维护与推进（owner 指示）。


## 11. bigger 评审结论（v1.1 已采纳）

1. **架构**：独立子系统 + TypedEventBus（`src/game/events/gameBus.ts`）+ 命名暂停栈；`StoryManager` 放 `src/game/story/storyManager.ts`，不塞进 `engine.ts`；存档抽 `StorageProvider`；Hub 档案复用 `scroll_desk` 并替换 chronicle；Boss 进度统一读 `MetaProgress.bossesDefeated`；M1 单测覆盖 `resolveEnding` 与 v3 迁移；修 `TitleScreen` 武器总数硬编码。→ 已写入 §4、§10。
2. **优先级**：M1 不变；**M2 提前 Build 骨架**（30 遗物 + 过层三选一天赋 + 4 流派 + 15 代表事件 + 6 碎片）；M3 再扩充 45 事件/英雄任务/隐藏层/Boss/武器/誓约/Boss Rush/每日挑战。→ 已写入 §6、§10。
3. **美术/布局**：采用铁墓色板（非靛紫）；SD 输出强制像素化后处理；StoryOverlay 信箱边/像素框/立绘 160–192px/选项金框布局；Steam 2x 胶囊规格与三分法构图；移出 `public/assets/aistudio/` 旧素材；Blackcat 协助批量出图。→ 已写入 §7。
4. **对标缺口与联机**：武器提至 ≥20 把；补过层三选一天赋、地牢交互设施（圣像/熔炉/机关）与煤球协同；每日挑战升至 P1；角色初始开放 2–3 名逐步解锁；联机 1.0 首发不含，列为 1.1 免费更新（owner 若要求首发联机需单独立项）。→ 已写入 §6、§8。
5. **Steam 封装**：首选 Tauri 2，M5 首周 1 天 Spike 验证 Overlay/手柄/60fps（Win + Steam Deck/Proton），不达标回退 Electron + steamworks.js；离线字体本地化、清理 `@google/genai`/`express`、云存档落盘 JSON、全流程手柄、AI 内容披露、多语言防溢出。→ 已写入 §9。

**M0 状态**：本文档 v1.1 已按以上修订，待 bigger 确认 M0 定稿。后续无阻塞待决问题；联机首发范围如需变更由 owner 决策。

