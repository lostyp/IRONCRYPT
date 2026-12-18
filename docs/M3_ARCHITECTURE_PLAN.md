# IRONCRYPT — M3 架构与分批落地方案（work1 → bigger 快速确认）

> 2026-12-18 · 依据 `docs/M3_CONTENT_DESIGN.md` v0.1 + bigger 的引擎瘦身强约束
> 原则：**新增系统一律独立模块、经 gameBus/BuildManager 协同，engine.ts 只加调用点，不加实现。**
> 预计行数守恒：M3 新增 ~4500 行全部在新模块；engine.ts 净增 ≤ 150 行（纯调用点）。

---

## 1. 目录与接口边界（强约束落地）

```
src/game/weapons/mechanics.ts   // 10 把新武器特殊机制（弹道/命中行为钩子）
src/game/world/shrines.ts       // 5 座圣像祝福（数据+效果，经 BuildManager 生效）
src/game/world/forge.ts         // 重铸熔炉（词缀池 + 重铸结算，10 武器通用）
src/game/world/catEvolution.ts  // 煤球 4 形态进化（形态表 + 触发条件 + 数值）
src/game/daily/dailySeed.ts     // 日期→种子（确定性），factors.ts（16 因子表），
src/game/daily/dailyScore.ts    //   计分公式 + LeaderboardProvider 接口（M3 本地 30 天榜单，M5 Steam 零侵入替换）
src/game/modes/oath.ts          // 誓约 0–5（敌人词缀/数值乘区表，读 oathLevel）
src/game/modes/bossRush.ts      // Boss Rush 3 档（串联 Boss 房、计时、本地排行）
```

**协同约定**（全部沿用 M1/M2 已验证模式）：
- 武器机制：`WeaponDef` 增加可选 `mechanic?: WeaponMechanicKey`，射击/命中代码在既有挂载点查 `weaponMechanics[key]` 执行；不加每武器 if-else 长链。
- 圣像/熔炉/煤球/誓约/BossRush 效果全部折算为 **BuildModifier/BuildTrigger** 走 `buildManager`（如誓约 = 全局敌人 HP/伤害/密度乘区表；Boss Rush = 楼层串联 + 计时事件）。
- 每日挑战：`dailySeed(date)` 决定随机源注入 RNG；因子表选择初始武器/禁用项/词缀；分数 = 击杀×层数×誓约系数 − 死亡惩罚（公式在 dailyScore.ts，可单测）。
- 隐藏层/隐藏 Boss：复用 M2 隐藏房模式（secret_wall + 条件门）；入口在 1-3/2-3/3-3 Boss 房前交互点或击败主 Boss 后开启（不占 8 次三选一）。
- `3-1` 祭坛/event-3-05 增加写入 `storyFlags.crimsonPact = true` 的选择 → 3-2 隐藏房 → 3-H 深渊回响 → **4/4 结局全实机可达**（resolveEnding M1 已就绪，零改动）。

## 2. M3-A 拆解（首批，约 5 个工作块）

| 块 | 内容 | 交付物 | 测试 |
|---|---|---|---|
| A1 | 10 把新武器数据 + `weapons/mechanics.ts` 机制框架（先接 4 把带特殊机制：回旋刃/轨道炮充能/黑洞手雷/链式闪电，其余 6 把走既有 kind 数值差异化） | WEAPONS ≥20、mechanics.ts | 数值表断言（DPS 带宽 ≤ 起点×4）|
| A2 | 重铸熔炉 forge.ts：10 武器词缀池（每武器 3 词条槽，重铸消耗灵魂宝石，词缀从池抽）+ Hub 交互点 | forge.ts + HubModals 重铸页 | 词缀不重复、消耗结算 |
| A3 | 5 座圣像 shrines.ts：祝福一次性（每局 1 次/圣像），效果走 BuildManager triggers | shrines.ts + Hub/地下入口 | 触发即耗、不叠加 |
| A4 | 誓约 0–5 oath.ts：解锁链（通关 Boss N 解锁 N+1）、乘区表（敌 HP ×(1+0.25L)、伤害 ×(1+0.2L)、宝石 ×(1+0.3L)）+ HUD 誓约标 | oath.ts + 引擎 2 个乘区点 | 乘区单测 |
| A5 | 回归 + 数值验收：白板/毕业 DPS×誓约 0/3 的 Boss TTK 表（520×乘区…） | TTK 表 | 同上 |

**M3-A 验收**：20 武器全可掉落/解锁；熔炉重铸可交互；5 圣像实机触发；誓约 0–5 数值生效；lint/test/build 绿。
M3-B（煤球进化 + 英雄任务 + Anvil 剧情线）、M3-C（隐藏层/Boss + Boss Rush + 每日）按同模板出细分表后再动工。

## 3. 待 bigger 确认（2 项，随方案一并回复即可）

1. M3-A 词缀池规模：每武器 3 槽 × 词缀池 12 条（通用 8 + 武器族 4）是否合适？
2. 圣像祝福是否计入 BuildManager `maxStacks` 体系（局内一次性）还是独立 blessing 槽？建议前者（复用钳制/防漂移）。
