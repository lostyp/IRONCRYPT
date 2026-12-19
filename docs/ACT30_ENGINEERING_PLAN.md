# IRONCRYPT — 30 幕战役化工程方案（work1 → bigger 结构评审）

> 2026-12-19 · 依据 jackey 的 30 幕分幕大纲（三卷×10 幕）+ owner 拍板（每幕 20–40min、剧情驱动、真 CG 演出）
> 结论：**现有架构可承载**——战斗/Build/遗物/事件房全部复用；新增的是「幕状态机 + CutsceneDirector 演出层 + 幕配置表」。预计总工期 ~2 周（与 jackey 文本/CG 滚动交付并行）。

---

## 1. 游戏形态：战役化 Roguelite（Campaign Roguelite）

- **幕状态机**（新 `src/game/campaign/actMachine.ts`）：`campaign.act = 1..30`；每幕 = 幕间演出（CutsceneDirector）→ 2–3 个战斗/事件层（复用 generateDungeonFloor，act→配置映射）→ 幕 Boss → 幕尾演出 → 下一幕。
- **死亡语义**：层内死亡重试本层（roguelite 局内手感不变）；幕 Boss 死亡重试幕 Boss；**剧情 seen/碎片/元进度全部持久化**（复用 M1 已落地的 seenScripts/fragments 持久化，死亡重开不丢）。
- **幕间**：圣所（现有 Hub）+ Anvil/Armory/熔炉元进度——每幕结算给灵魂宝石，维持「每局可见成长」。
- TitleScreen →「继续战役」从当前幕进入；「新战役」重置 act=1（NG+ 逻辑 M5 前设计）。

## 2. CutsceneDirector（新 `src/game/cutscene/director.ts` + React `CutsceneOverlay.tsx`）

解决 owner 批评的「只有图片+凭空弹窗」：
- **剧场模式**：进出自动 letterbox 黑边 + 渐变转场（0.4s），演出期间 HUD 隐藏、输入锁（复用暂停栈 'cutscene'）。
- **CG 序列**：每幕 1–2 张关键 CG + Boss CG，播放时 **Ken Burns 动效**（缓慢 pan/zoom，canvas transform 实现），多张间交叉溶解；CG 数据驱动（`cutscene: { key, pan, zoom }`），SD 产物 480×270 放大即用。
- **演出脚本数据化**：`src/game/story/acts/actNN.ts` 导出每幕 cutscene 脚本（复用 StoryScript 类型扩展 `cutscene` 块），与对话系统共用打字机/立绘/历史。
- **定格对白不再凭空弹窗**：幕内短对白改为屏幕下方 letterbox 字幕条（半屏暗化+底部对白），Boss 出场用全屏 CG+标题卡；事件房保持现有面板但加转场。

## 3. 存档语义：meta v3 → v4（增量，向后兼容）

```
campaign: {
  act: number;                    // 当前幕 1..30
  actCleared: boolean[];          // 每幕通关标记
  seenScripts 已有 ✓；storyFlags.clues/fragments/hasBeacon… 已有 ✓
  totalPlaySeconds 已有 ✓（10h 验收计时器）
}
```
- 迁移：v3 存档读入 → campaign.act 从 bestFloorIndex 推导（老玩家从卷一后续幕开始）。
- 幕内层进度不持久（重试本层）；跨幕只在幕尾写入。

## 4. 内容规模与管线（对齐 jackey 大纲）

| 卷 | 幕 | 生态 | 敌人 | Boss |
|---|---|---|---|---|
| 卷一 | 1–10 | 石墓（换色/阶级变体 ×3 段） | 下仆→精英→誓约者 | 9 幕钢铁守望者 + 14 隐藏霜镜女妖 |
| 卷二 | 11–20 | 霜窟 | 同上三段 + 新中 Boss ×2 | 19 大巫妖 + 24 残誓骑士加雷斯 |
| 卷三 | 21–30 | 黑曜堡 | 同上 | 27 深渊回响 + 29 绯红霸主 |

- **Boss 复用策略**：3 个卷末 Boss 用现有 3 Boss（强化演出+新阶段）；9 个新中 Boss = 现有 Boss 框架（攻击模式系统）换皮 + 每个新增 2–3 个攻击模式（数据驱动弹幕表，不加引擎分支）。
- **关卡生成**：`generateDungeonFloor` 泛化——act→`ActFloorConfig`（层数 2–3、生态、敌人池 tier、bossType、eventPool），30 幕 = 30 行配置表。
- **CG 量产**：45–55 张新 CG（jackey SD 管线 480×270 冷调）+ 8–10 新立绘；工程侧 CutsceneDirector 直接消费 key。

## 5. 实施批次（E1–E5，与 jackey 文本/CG 滚动并行）

| 批 | 内容 | 工期粗估 | 验收 |
|---|---|---|---|
| E1 | 幕状态机 + 30 幕配置表（现内容映射 3 卷）+ 存档 v4 + 战役 UI（幕选择/继续） | 1–2 天 | 从幕 1 连续打到幕 9，死亡重试/幕间推进正确 |
| E2 | CutsceneDirector + 幕间/幕尾演出框架 + 转场系统 | 2–3 天 | 序章/幕 Boss 演出实机：letterbox+CG+Ken Burns+字幕条 |
| E3 | 卷一内容接线（10 幕脚本/事件/Boss 换皮+2–3 新攻击模式） | 1–2 天 | 卷一实机全通 |
| E4 | 卷二/卷三内容接线（同模板滚动，等 jackey 文本批次） | 每卷 1 天 | 30 幕全通，3 结局实机 |
| E5 | NG+/誓约/成就/计时验收（totalPlaySeconds 已有） | 1–2 天 | 3 玩家实测 10–20h 口径 |

## 6. 提请 bigger 结构评审确认（3 项）

1. 幕结构采用「战役化 Roguelite」（§1）：层内死亡重试、幕 Boss 重试、跨幕持久——同意否？
2. 存档 v4 增量方案（§3）：老玩家按 bestFloorIndex 推导起始幕——迁移规则可否？
3. 新中 Boss 用「现有框架 + 数据驱动弹幕表」而非独立 Boss 类（§4）——同意否？

——批准后 E1/E2 立即开工（jackey v2 文档落地不影响 E1：幕配置表先用现内容映射）。
