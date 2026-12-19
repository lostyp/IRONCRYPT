# IRONCRYPT — 30 幕主文本交付状态（P0）

> 2026-12-19 起按 bigger 拍板的 **P0「每批 5 幕」**滚动交付。数据源：`src/game/story/acts/`（zh + en，`ActBundle` 契约见 `acts/types.ts` 与 `docs/STORY_AND_PROGRESSION.md` §7.2 v2.1）。
> 数据校验：`validateActBundles()`（intro/outro 必含 `cg` beat、事件 2–3 条、每事件 ≥2 选项、zh/en 齐全、ID 唯一）。

## 交付进度

| 批次 | 幕 | 状态 | 脚本数 | 事件数 | 对白行（script lines） | 日期 |
|---|---|---|---|---|---|---|
| Batch 1 | Act 01–05（卷一 · 石墓卷 前半） | ✅ 已交 / 已入库（`8ab02d9`） | 21（4×5 + `hub_after_act03`） | 12（2/2/3/3/2） | 108 | 2026-12-19 |
| Batch 2 | Act 06–10（卷一 · 石墓卷 后半） | ✅ 已交 / 已入库（`e7ab7ce`）；**act10 已重写对齐大纲**（霜下低语/执灯人，待再次入库） | 21（4×5 + `hub_after_act09`） | 11（3/2/2/2/2） | 100 | 2026-12-19 |
| Batch 3 | Act 11–15（卷二 · 霜窟卷 前半） | ✅ 已交付（待 work1 入库） | 22（4×5 + `hub_after_act13` + `hidden_pale_mirror`） | 12（2/2/3/2/3） | 107 | 2026-12-19 |
| Batch 4 | Act 16–20（卷二 · 霜窟卷 后半） | ⏳ 待开工（下一批） | — | 11（3/3/2/2/1） | — | — |
| Batch 5 | Act 21–25（卷三 · 黑曜堡卷 前半） | 待开工 | — | — | — | — |
| Batch 6 | Act 26–30（卷三 · 黑曜堡卷 后半） | 待开工 | — | — | — | — |
| 汇总 | **Act 01–15 已完工（15/30）** | 64 脚本 / 35 事件 / 315 行 | | | | |
| 附加 | 6 条大幕间 `hub_after_actNN`（03/09/13/19/24/29） | 3/6（03、09、13 已交） | — | — | — | — |
| 附加 | 隐藏 Boss 脚本 3（`hidden_pale_mirror` / `hidden_gareth` / `hidden_abyssecho`） | 1/3（14 已交） | — | — | — | — |
| 附加 | 结局 4+2、英雄任务 18 | 待开工（随卷三批次） | — | — | — | — |

## Batch 3 清单（Act 11–15，卷二 · 霜窟卷前半）

| 幕 | 标题 | 文件 | 入场 CG | 事件 IDs | Boss（展示 ID / 名称） | 幕尾 / 关键剧情 | 大幕间 |
|---|---|---|---|---|---|---|---|
| 11 | 霜葬之门 | `acts/act11.ts` | `cg_act11_open` | `act11_ev01` `act11_ev02` | `boss_act11_gatekeeper` 霜铠守门人 | 守夜人向导；开启 Codex「献祭者」页；冰下三千人自走入霜 | — |
| 12 | 深坑回廊 | `acts/act12.ts` | `cg_act12_open` | `act12_ev01` `act12_ev02` | `boss_act12_drowned` 溺魂 | 水渠回声还原扣信；取得档案「信使的遗言」（伊莱） | — |
| 13 | 冰封骑士 | `acts/act13.ts` | `cg_act13_open` + `cg_act13_close` | `act13_ev01` `act13_ev02` `act13_ev03` | `boss_act13_frostblade` 冰封骑士长·凛霜（立绘 `portrait_rin`） | **F4 道廷密令**（`act13_ev03` 选「收好密令」/「抄关键段」→ `fragment_F4:true`）；密令背面「艾莉娅·候选锚」 | `hub_after_act13`（档案台中变） |
| 14 | 镜中的另一人（霜镜回廊） | `acts/act14.ts` | `cg_act14_open` | `act14_ev01` `act14_ev02` | 普通 `boss_act14_mirror_sentinel` 镜影哨兵；隐藏 `boss_pale_mirror` 霜镜女妖·白魇 | `hiddenIntro` 脚本 id **`hidden_pale_mirror`**（复用 `cg_boss_pale_mirror`）；`act14_ev02` 选「踏入镜中」→ `set:{hidden_pale_mirror:true}`；跳过无奖励不阻塞 | — |
| 15 | 信仰的裂口 | `acts/act15.ts` | `cg_act15_open` | `act15_ev01` `act15_ev02` `act15_ev03` | `boss_act15_ignis` 焚典大祭司·伊格尼斯（立绘 `portrait_ignis`） | **F5 信标劫持计划**（`act15_ev03` 选「抢救卷宗」/「只翻信标章节」→ `fragment_F5:true`）；取得「信标重铸计划·整页」+ 道廷祷文；指向王陵铸坊 | — |

**新增 CG key（Batch 3）**：`cg_act11_open`、`cg_act12_open`、`cg_act13_open`、`cg_act13_close`、`cg_act14_open`、`cg_act15_open`；复用 `cg_boss_pale_mirror`（Act 14 隐藏入场）。
**新立绘 key**：`portrait_lampwright`（Act 10 Boss / Act 11 残影）、`portrait_ignis`（Act 15）、`portrait_rin`（沿用，Act 13 凛霜）。

**Batch 3 事件线索 flag**：`clue_act11_column`、`clue_act11_vigil_age`、`clue_act12_chancery_seal`、`clue_act12_buried_order`、`clue_act13_seal_pattern`、`clue_act13_captain_signature`、`clue_act13_secret_order` + `fragment_F4`、`clue_act14_hidden_door`、`clue_act14_question` + `hidden_pale_mirror`、`clue_act15_two_purposes`、`clue_act15_gospel`、`clue_act15_hijack_plan` + `fragment_F5`。

## 对齐修正记录（2026-12-19，Batch 3 交付时）

- **Act 10 重写对齐大纲 §4.1**：初版误写为「焚旗官·塞维尔/焚旗与霜」，现改为大纲口径 **`act10` 霜下低语 / Whispers Beneath Frost**，Boss = **寒潮执灯人**（`boss_act10_lampwright`，立绘 `portrait_lampwright`），幕尾 `cg_act10_close` + 「往霜里走，孩子的哭声在下面」→ `next: act11_intro`；2 事件重写为「霜纹与抉择」「破灯与旧名」。`actMachine.ts` 的 Act 10 标题原本即为「霜下低语」，现与脚本一致。
- **Act 15 为 3 条事件**：按 §4.4 的 `act15_ev03` 落点要求，Act 15 设 `act15_ev01..03`（validate 允许 2–3 条），F5 在 `act15_ev03` 取得。
- Act 14 隐藏 Boss id 用 `boss_pale_mirror`（与 `actMachine.ts` 的 `hiddenBossType` 一致）；脚本 id 用 `hidden_pale_mirror`（§4.5 / §7.2）。

## 已入库批次要点（01–10，work1 `8ab02d9` / `e7ab7ce`）

- 卷一 01–10 全量：42 脚本 / 23 事件 / 208 行；F1=Act 03 通缉令、F2=Act 05 残页、F3=Act 07 达里安亲笔信（`act07_ev02` 选项 `set:{fragment_F3:true}`）；`boss_warden` 卷末大 Boss 在 Act 09；`hub_after_act03`（编年史+每日挑战）、`hub_after_act09`（军械库+铁砧）。
- 卷一新增 CG key：`cg_act01_open`…`cg_act10_close`（13 张，含 `cg_act04_close`/`cg_act09_close` 等）+ 立绘 `portrait_rin`/`portrait_lampwright` —— 待 P1 批次 1 出图前由 work1 占位 fallback。

## 下一步

1. Batch 4（Act 16–20，卷二后半）：16 初代锚定者（`boss_act16_faceless` 祭魂使·无面 / `portrait_faceless`，`cg_act16_open`+`cg_act16_close`，3 事件）→ 17 王陵铸坊（熔芯巨偶，`cg_act17_open`，2 事件，熔炉·重铸权能）→ 18 黎明之火（焰冠骑士，`cg_act18_open`，2 事件）→ 19 冰霜大巫妖（**`boss_archlich` 卷末大 Boss**，复用 `cg_boss_archlich`，`cg_act19_close`，`hub_after_act19`）→ 20 导火之线（绯红先驱，`cg_act20_open`+`cg_act20_close`，转入卷三 `act21_intro`）。
2. 卷一 CG 批次 1（15 张）：等 work1 E2 接近完工信号后按 bigger P1 启动。
