# IRONCRYPT — 30 幕主文本交付状态（P0）

> 2026-12-19 起按 bigger 拍板的 **P0「每批 5 幕」**滚动交付。数据源：`src/game/story/acts/`（zh + en，`ActBundle` 契约见 `acts/types.ts` 与 `docs/STORY_AND_PROGRESSION.md` §7.2 v2.1）。
> 数据校验：`validateActBundles()`（intro/outro 必含 `cg` beat、事件 2–3 条、每事件 ≥2 选项、zh/en 齐全、ID 唯一）。

## 交付进度

| 批次 | 幕 | 状态 | 脚本数 | 事件数 | 对白行（script lines） | 日期 |
|---|---|---|---|---|---|---|
| Batch 1 | Act 01–05（卷一 · 石墓卷 前半） | ✅ 已交 / 已入库（`8ab02d9`） | 21（4×5 + `hub_after_act03`） | 12（2/2/3/3/2） | 108 | 2026-12-19 |
| Batch 2 | Act 06–10（卷一 · 石墓卷 后半） | ✅ 已交 / 已入库（`e7ab7ce`，act10 已在 `747a437` 对齐重写） | 21（4×5 + `hub_after_act09`） | 11（3/2/2/2/2） | 100 | 2026-12-19 |
| Batch 3 | Act 11–15（卷二 · 霜窟卷 前半） | ✅ 已交 / 已入库（`747a437`） | 22（4×5 + `hub_after_act13` + `hidden_pale_mirror`） | 12（2/2/3/2/3） | 107 | 2026-12-19 |
| Batch 4 | Act 16–20（卷二 · 霜窟卷 后半） | ✅ 已交 / 已入库（`4353632`） | 21（4×5 + `hub_after_act19`） | 11（3/2/2/2/2） | 101 | 2026-12-19 |
| Batch 5 | Act 21–25（卷三 · 黑曜堡卷 前半） | ✅ 已交付（待 work1 入库） | 23（4×5 + `hub_after_act24` + `hidden_gareth` + 1 幕尾 choice） | 12（2/3/2/3/2） | 105 | 2026-12-19 |
| Batch 6 | Act 26–30（卷三 · 黑曜堡卷 后半 + 结局 4+2） | ⏳ 待开工（最后一批） | — | 9（2/2/2/2/1） | — | — |
| 汇总 | **Act 01–25 已完工（25/30）** | 107 脚本 / 58 事件 / 521 行 | | | | |
| 附加 | 6 条大幕间 `hub_after_actNN`（03/09/13/19/24/29） | 5/6（03、09、13、19、24 已交） | — | — | — | — |
| 附加 | 隐藏 Boss 脚本 3（`hidden_pale_mirror` / `hidden_gareth` / `hidden_abyssecho`） | 2/3（14、24 已交） | — | — | — | — |
| 附加 | 结局 4+2、英雄任务 18 | 待开工（随 Batch 6） | — | — | — | — |

## Batch 5 清单（Act 21–25，卷三 · 黑曜堡卷前半）

| 幕 | 标题 | 文件 | 入场 CG | 事件 IDs | Boss（展示 ID / 名称 / 立绘） | 幕尾 / 关键剧情 | 大幕间 / 隐藏 |
|---|---|---|---|---|---|---|---|
| 21 | 黑曜堡外环 | `acts/act21.ts` | `cg_act21_open` | `act21_ev01` `act21_ev02` | `boss_act21_orrin` 裁决者·奥瑞恩（`portrait_orrin`） | 黑曜石外环被改成仪场、道廷把圣城残骸变成改写信标的工坊；净袍百夫长·凛（`portrait_rin`）现身阻路；打破符环、外环仪场暗尽 | — |
| 22 | 净化者的低语 | `acts/act22.ts` | `cg_act22_open` | `act22_ev01` `act22_ev02` `act22_ev03` | `boss_act22_thorne` 招降官·索恩（`portrait_thorne`） | 索恩正式提出共治「信标能让米兰达成神，也能让你」；`act22_ev03` 选项记录 **`throneOffer: 'accepted' / 'refused' / 'stalled'`**（周旋得营钥匙 `clue_act22_camp_key`）；拒绝/周旋后开战；凛被道廷献祭 | — |
| 23 | 深渊的价码 | `acts/act23.ts` | `cg_act23_open` + `cg_act23_close` | `act23_ev01` `act23_ev02` | `boss_act23_cinder` 绯红使徒（`portrait_cinder`）；绯红浪人·维洛尔（`vaelor`） | 祭坛绯红漩涡与悬浮契约、黑曜匕首；**幕尾 `outro.choice`**：`sign` → `set:{crimsonPact:true}`；`refuse` → `crimsonPact:false` 祭坛碎裂；`snatch` → `crimsonPact:false` + 强夺契约残页 `clue_act23_contract_fragment`（不影响主线） | — |
| 24 | 囚禁之塔 | `acts/act24.ts` | `cg_act24_open` + `cg_act24_close` | `act24_ev01` `act24_ev02` `act24_ev03` | 普通 `boss_act24_chain_golem` 塔守·锁链巨偶；隐藏 **`boss_oathbroken`** 残誓骑士·加雷斯 | 艾莉娅（`portrait_aria`）认出父亲的灰狼徽记；`act24_ev02` 选「推开守誓者之厅的门」→ `set:{hidden_gareth:true}`（可跳过）；`act24_ev03` 审判室 → **F6 + `ariaSaved:true`**（`fragment_F6`、`ariaSaved`、`clue_act24_judgment_room`）；`bossOutro` `cg_act24_close` 父女徽记相扣；隐藏 `hiddenIntro` id **`hidden_gareth`**（`cg_boss_oathbroken`，掉 `thunder_halberd`，跳过无奖励） | `hub_after_act24`（圣所阶段 5：艾莉娅与骑士亡魂聚于圣所） |
| 25 | 五百个空位 | `acts/act25.ts` | `cg_act25_open` | `act25_ev01` `act25_ev02` | `boss_act25_oathbound` 聚合亡魂·五百誓约 | 骑士团大厅五百空位与盟誓石像；五百骑士证词「不得开门」；誓约回应灰烬，「圣所铁砧·最后一次升级解锁」→ `next:'act26_intro'` | — |

**新增 CG key（Batch 5）**：`cg_act21_open`、`cg_act22_open`、`cg_act23_open`、`cg_act23_close`、`cg_act24_open`、`cg_act24_close`、`cg_act25_open`；复用 `cg_boss_oathbroken`（Act 24 隐藏入场）、`cg_act24_close`（`hub_after_act24`）、`cg_act25_open`（bossOutro/outro）。
**新立绘 key**：`portrait_orrin`（Act 21）、`portrait_thorne`（Act 22）、`portrait_cinder`（Act 23）、`portrait_aria`（Act 24 及结局）；`portrait_rin` 沿用（Act 21）。

**Batch 5 事件线索 flag**：`clue_act21_old_rite`、`clue_act21_ring_joint`、`clue_act22_roster_ash`、`clue_act22_fire_oil`、`clue_act22_throne_accepted`、`clue_act22_throne_refused`、`clue_act22_camp_key`、**`throneOffer`**（字符串 `'accepted'|'refused'|'stalled'`）、`clue_act23_contract_terms`、`clue_act23_vaelor_scar`、**`crimsonPact`**（bool，outro choice）、`clue_act23_contract_fragment`、`clue_act24_aria_cell`、**`hidden_gareth`**、`clue_act24_aria_words`、`clue_act24_judgment_room`、**`ariaSaved`**（bool）、**`fragment_F6`**（bool）、`clue_act25_hidden_clause`、`clue_act25_cloth_scrap`。

## 已入库批次要点（01–20，`8ab02d9` / `e7ab7ce` / `747a437` / `4353632`）

- **卷一 01–10**（42 脚本 / 23 事件 / 208 行）：F1=Act 03 通缉令、F2=Act 05 残页、F3=Act 07 达里安亲笔信（`act07_ev02` → `fragment_F3`）；`boss_warden` 卷末大 Boss 在 Act 09；`hub_after_act03`（编年史+每日挑战）、`hub_after_act09`（军械库+铁砧）。Act 10 = 霜下低语 / 寒潮执灯人（`boss_act10_lampwright`，`portrait_lampwright`）。
- **卷二 11–20**（43 脚本 / 22 事件 / 208 行）：11 霜葬之门（`boss_act11_gatekeeper`；守夜人向导；Codex「献祭者」）；12 深坑回廊（`boss_act12_drowned`；档案「信使的遗言」）；13 冰封骑士（`boss_act13_frostblade`；**F4** 在 `act13_ev03` → `fragment_F4`；`hub_after_act13`）；14 镜中的另一人（普通 `boss_act14_mirror_sentinel`；隐藏 `hidden_pale_mirror` + `boss_pale_mirror`，复用 `cg_boss_pale_mirror`）；15 信仰的裂口（`boss_act15_ignis`；**F5** 在 `act15_ev03` → `fragment_F5`；3 事件）；16 初代锚定者（`boss_act16_faceless`；`portrait_faceless`）；17 王陵铸坊（`boss_act17_core`；真本 + 熔炉·重铸权能）；18 黎明之火（`boss_act18_crownwarden`）；19 冰霜大巫妖（**`boss_archlich` 卷末大 Boss**，`cg_act19_close`，`hub_after_act19`）；20 导火之线（`boss_act20_fusebearer`；`cg_act20_close` → `act21_intro`）。
- **碎片进度**：F1(03)、F2(05)、F3(07)、F4(13)、F5(15)、**F6(24)** 已全部落点；6/6 解锁「米兰达私人日志」+ 英雄结局条件。

## 下一步（Batch 6 收尾）

1. **Act 26 信标之间**（`boss_act26_colossus` 桥守·黑曜巨像；`cg_act26_open`+`cg_act26_close`；2 事件；幕尾信标抉择 → `set:{hasBeacon:true,hasDarianBlessing:false}` / `{hasBeacon:false,hasDarianBlessing:true}`；米兰达声音首次直接响起；妮克莎拉/莱拉协助）。
2. **Act 27 门后的门**（普通 `boss_act27_riftwalker` 裂隙巡行者；隐藏 `hidden_abyssecho` + `boss_abyss_echo`，复用 `cg_boss_abyss_echo`，条件 `crimsonPact && fragments>=4`；掉落 `solar_thurible`、`abyssEchoDefeated`；`cg_act27_open`；2 事件）。
3. **Act 28 米兰达的福音**（`boss_act28_evangel` 福音骑士长；`cg_act28_open`；2 事件；依 `throneOffer` 变台词；尾声劝诱选择拒绝/嘲讽）。
4. **Act 29 两界交汇点**（`boss_overlord` 最终 Boss 绯红霸主，3 阶段；intro 复用 `cg_boss_overlord`；1 事件；`cg_act29_close` 复用结局 CG；`hub_after_act29`；四结局 `resolveEnding`）。
5. **Act 30 铁墓的新晨**（无幕 Boss，Boss Rush 入口；`cg_act30_open`+`cg_act30_close`；2 事件尾声彩蛋；结局 4+2 脚本 + NG+ 收尾）。
