# IRONCRYPT — 30 幕主文本交付状态（P0）

> 2026-12-19 起按 bigger 拍板的 **P0「每批 5 幕」**滚动交付。数据源：`src/game/story/acts/`（zh + en，`ActBundle` 契约见 `acts/types.ts` 与 `docs/STORY_AND_PROGRESSION.md` §7.2 v2.1）。
> 数据校验：`validateActBundles()`（intro/outro 必含 `cg` beat、事件 2–3 条、每事件 ≥2 选项、zh/en 齐全、ID 唯一）。

## 交付进度

| 批次 | 幕 | 状态 | 脚本数 | 事件数 | 对白行（script lines） | 日期 |
|---|---|---|---|---|---|---|
| Batch 1 | Act 01–05（卷一 · 石墓卷 前半） | ✅ 已交付 | 21（4×5 + `hub_after_act03`） | 12（2/2/3/3/2） | 108 | 2026-12-19 |
| Batch 2 | Act 06–10（卷一 · 石墓卷 后半） | ✅ 已交付 | 21（4×5 + `hub_after_act09`） | 11（3/2/2/2/2） | 100 | 2026-12-19 |
| Batch 3 | Act 11–15（卷二 · 霜窟卷） | ⏳ 待开工（下一批） | — | — | — | — |
| Batch 4 | Act 16–20（卷二 · 霜窟卷） | 待开工 | — | — | — | — |
| Batch 5 | Act 21–25（卷三 · 黑曜堡卷） | 待开工 | — | — | — | — |
| Batch 6 | Act 26–30（卷三 · 黑曜堡卷） | 待开工 | — | — | — | — |
| 汇总 | **卷一 01–10 已完工** | 42 脚本 / 23 事件 / 208 行 | | | | |
| 附加 | 6 条大幕间 `hub_after_actNN`（03/09/13/19/24/29） | 2/6（03、09 已随卷一） | — | — | — | — |
| 附加 | 隐藏 Boss 脚本 3、结局 4+2、英雄任务 18 | 待开工（随对应卷批次） | — | — | — | — |

## Batch 1 清单（Act 01–05）

| 幕 | 标题 | 文件 | intro CG | 事件 IDs | Boss（展示 ID / 名称） | bossOutro 落点 | hubAfter |
|---|---|---|---|---|---|---|---|
| 01 | 灰烬的召唤 | `acts/act01.ts` | `cg_act01_open` + `cg_act1_gate` | `act01_ev01` `act01_ev02` | `boss_act01_otto` 门枢守卫·奥托 | 铜钥「吾等守门，非守门后之物」 | — |
| 02 | 守墓者长廊 | `acts/act02.ts` | `cg_act02_open` | `act02_ev01` `act02_ev02` | `boss_act02_twinfang` 殉葬獒·双牙 | 撕裂兵器库封条（道廷朱印） | — |
| 03 | 无名者墓穴 | `acts/act03.ts` | `cg_act03_open` | `act03_ev01` `act03_ev02` `act03_ev03` | `boss_act03_shade` 凿名者·无名之影 | **F1 通缉令**「第五百个」 | `hub_after_act03`（编年史+每日挑战解锁） |
| 04 | 屠村旧账 | `acts/act04.ts` | `cg_act04_open` + `cg_act04_close` | `act04_ev01` `act04_ev02` `act04_ev03` | `boss_act04_rin` 净袍百夫长·凛 | 撕通缉令→净化前哨在铁墓 | — |
| 05 | 净化骑士团 | `acts/act05.ts` | `cg_act05_open` | `act05_ev01` `act05_ev02` | `boss_act05_cagemaster` 笼主·符文执手 | **F2 信标重铸计划残页**「可成门，亦可成神」；凯伦登场 | — |

## Batch 2 清单（Act 06–10，卷一收束）

| 幕 | 标题 | 文件 | intro CG | 事件 IDs | Boss（展示 ID / 名称） | bossOutro 落点 / 关键剧情 | hubAfter |
|---|---|---|---|---|---|---|---|
| 06 | 五百人的誓约 | `acts/act06.ts` | `cg_act06_open` | `act06_ev01` `act06_ev02` `act06_ev03` | `boss_act06_hall` 断盟者·霍尔 | `cg_act06_close` 誓约石板五百名字亮起，罗文军令纹未断；残盾留话 | — |
| 07 | 血誓回廊 | `acts/act07.ts` | `cg_act07_open` | `act07_ev01` `act07_ev02` | `boss_act07_deacon` 血誓执事·缄默 | **F3 达里安致皇帝亲笔信**；艾莉娅被押往黑曜堡 | — |
| 08 | 被侵蚀的守望者 | `acts/act08.ts` | `cg_act08_open` | `act08_ev01` `act08_ev02` | `boss_act08_ironvisage` 铁面守望者 | 铁面碎；门后又站着一个「达里安」 | — |
| 09 | 钢铁守望者 | `acts/act09.ts` | `cg_boss_warden`（现） | `act09_ev01` `act09_ev02` | **`boss_warden` 钢铁守望者·达里安（卷末大 Boss，3 阶段）** | `cg_act09_close` 交付血誓徽记；尤里安在霜下；霜光初现 | `hub_after_act09`（军械库+铁砧解锁） |
| 10 | 焚旗与霜 | `acts/act10.ts` | `cg_act10_open` | `act10_ev01` `act10_ev02` | `boss_act10_sevil` 焚旗官·塞维尔 | `cg_act10_close` 霜窟仍有活口；下霜窟，卷二开 | — |

**新增 CG key（Batch 2）**：`cg_act06_open`、`cg_act06_close`、`cg_act07_open`、`cg_act08_open`、`cg_act09_close`、`cg_act10_open`、`cg_act10_close`（待卷一 CG 批次 1 出图前由 work1 按 key 占位 fallback；`cg_act09_close` 属批次 1 的 13 新 CG 清单）。
**复用现有**：`cg_boss_warden`（Act 09 intro/bossIntro）、`cg_prologue_beacon`（`hub_after_act09`）。

**可接线 flag 线索（Batch 2 事件 `set`）**：`clue_act06_seal_order`、`clue_act06_rowan_armor`、`clue_act06_tablet`、`clue_act07_rowan_shard`、`clue_act07_darian_letter` + `fragment_F3`、`clue_act08_aria_note`、`clue_act08_beacon_veins`、`clue_act09_missing_five_hundredth`、`clue_act09_aria_drawing`、`clue_act10_banner_cloth`、`clue_act10_ledger`。（Batch 1 线索见前版记录，仍有效。）

## 卷一全量汇总（Act 01–10）

- 脚本 42 条：`actNN_intro` / `actNN_boss_intro` / `actNN_boss_outro` / `actNN_outro` ×10 + `hub_after_act03`、`hub_after_act09`。
- 事件 23 条（2–3 条/幕），每事件 2–3 选项 + outcome + effect（可选 `set`）。
- 对白 208 行（zh+en 齐）；`validateActBundles()` 0 错；`npx tsc --noEmit` 通过。
- 结局不变：`bossesDefeated` 仍只记 3 大 Boss（`boss_warden` 在 Act 09）；26 中型 Boss 不写入。
- 碎片落点：F1=Act 03 通缉令、F2=Act 05 残页、F3=Act 07 亲笔信；F4=Act 13、F5=Act 15、F6=Act 24（卷二/三）。

## 下一步

1. 卷二 Batch 3（Act 11–15，霜窟卷前半，10 条事件，含 Act 13 F4、Act 14 隐藏 Boss 白魇 `boss_pale_mirror` 入场脚本）。
2. 卷一 CG 批次 1（13 新 CG + `portrait_rin`/`portrait_lampwright` = 15 张）：待 work1 E2 接近完工信号，按 bigger P1 启动；出图后替换占位 key，不改脚本。
