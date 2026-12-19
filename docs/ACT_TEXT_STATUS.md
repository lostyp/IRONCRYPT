# IRONCRYPT — 30 幕主文本交付状态（P0）

> 2026-12-19 起按 bigger 拍板的 **P0「每批 5 幕」**滚动交付。数据源：`src/game/story/acts/`（zh + en，`ActBundle` 契约见 `acts/types.ts` 与 `docs/STORY_AND_PROGRESSION.md` §7.2 v2.1）。
> 数据校验：`validateActBundles()`（intro/outro 必含 `cg` beat、事件 2–3 条、每事件 ≥2 选项、zh/en 齐全、ID 唯一）。

## 交付进度

| 批次 | 幕 | 状态 | 脚本数 | 事件数 | 对白行数（script lines） | 日期 |
|---|---|---|---|---|---|---|
| Batch 1 | Act 01–05（卷一 · 石墓卷） | ✅ 已交付（待 work1 E2/E3 接线） | 21（4×5 + hub_after_act03） | 12（2/2/3/3/2） | 108 | 2026-12-19 |
| Batch 2 | Act 06–10（卷一 · 石墓卷） | ⏳ 待开工（下一批） | — | 10（3+2+2+2+1） | — | — |
| Batch 3 | Act 11–15（卷二 · 霜窟卷） | 待开工 | — | — | — | — |
| Batch 4 | Act 16–20（卷二 · 霜窟卷） | 待开工 | — | — | — | — |
| Batch 5 | Act 21–25（卷三 · 黑曜堡卷） | 待开工 | — | — | — | — |
| Batch 6 | Act 26–30（卷三 · 黑曜堡卷） | 待开工 | — | — | — | — |
| 附加 | 6 条大幕间 `hub_after_actNN`（03/09/13/19/24/29） | 1/6（03 已随 Batch 1） | — | — | — | — |
| 附加 | 隐藏 Boss 脚本 3、结局 4+2、英雄任务 18 | 待开工（随对应卷批次） | — | — | — | — |

## Batch 1 清单（Act 01–05）

| 幕 | 标题 | 文件 | intro | 事件 IDs | bossIntro | bossOutro | outro | hubAfter |
|---|---|---|---|---|---|---|---|---|
| 01 | 灰烬的召唤 | `acts/act01.ts` | `act01_intro`（cg_act01_open / cg_act1_gate） | `act01_ev01` `act01_ev02` | `act01_boss_intro` | `act01_boss_outro` | `act01_outro`（→ act02_intro） | — |
| 02 | 守墓者长廊 | `acts/act02.ts` | `act02_intro`（cg_act02_open） | `act02_ev01` `act02_ev02` | `act02_boss_intro` | `act02_boss_outro` | `act02_outro`（→ act03_intro） | — |
| 03 | 无名者墓穴 | `acts/act03.ts` | `act03_intro`（cg_act03_open） | `act03_ev01` `act03_ev02` `act03_ev03` | `act03_boss_intro` | `act03_boss_outro`（F1 通缉令） | `act03_outro`（→ hub_after_act03） | `hub_after_act03` |
| 04 | 屠村旧账 | `acts/act04.ts` | `act04_intro`（cg_act04_open） | `act04_ev01` `act04_ev02` `act04_ev03` | `act04_boss_intro` | `act04_boss_outro`（cg_act04_close） | `act04_outro`（→ act05_intro） | — |
| 05 | 净化骑士团 | `acts/act05.ts` | `act05_intro`（cg_act05_open） | `act05_ev01` `act05_ev02` | `act05_boss_intro` | `act05_boss_outro`（F2 残页） | `act05_outro`（→ act06_intro） | — |

**Boss 展示名**：01 门枢守卫·奥托（`boss_act01_otto`）、02 殉葬獒·双牙（`boss_act02_twinfang`）、03 凿名者·无名之影（`boss_act03_shade`）、04 净袍百夫长·凛（`boss_act04_rin`，立绘 key `portrait_rin` 在 CG 批次 1 出图前走占位/fallback）、05 笼主·符文执手（`boss_act05_cagemaster`）。

**使用的现有美术 key**：`cg_act01_open`★新、`cg_act1_gate`（现）、`cg_act02_open`★新、`cg_act03_open`★新、`cg_act04_open`★新、`cg_act04_close`★新、`cg_act05_open`★新、`cg_prologue_beacon`（现，hub_after_act03 复用）；立绘 `portrait_cat / portrait_darian / portrait_npc_vigil / portrait_npc_falcon` 现成，`portrait_rin` 待批次 1。
> ★新 CG 在批次 1 出图前由 work1 以 key 占位并回退到现有 CG；出图后替换同 key，不改脚本。

**可接线 flag 线索（事件 choice 的 `set`）**：`clue_act01_wanted`、`clue_act01_countersign`、`clue_act02_countersign`、`clue_act02_armory`、`clue_act03_five_hundredth`、`clue_act03_purge_order`、`clue_act04_ledger`、`clue_act04_testimony`、`clue_act04_roster`、`clue_act05_runes`、`clue_act05_execution_log`（供 work1 映射到 `storyFlags.clues` / 隐藏房线索；F1/F2 碎片实体落点仍在 Act 03 / Act 05 幕尾房）。

## 下一步

1. 等 work1 E2（CutsceneDirector）就绪后实机校验 Batch 1 演出；随后交付 Batch 2（Act 06–10，10 条事件）。
2. Act 01–05 文本交完 → 按 bigger P1 排产启动卷一 CG 批次 1（13 新 CG + `portrait_rin`/`portrait_lampwright` = 15 张）。
