# IRONCRYPT — 30 幕主文本交付状态（P0）

> 2026-12-19 起按 bigger 拍板的 **P0「每批 5 幕」**滚动交付。数据源：`src/game/story/acts/`（zh + en，`ActBundle` 契约见 `acts/types.ts` 与 `docs/STORY_AND_PROGRESSION.md` §7.2 v2.1）。
> 数据校验：`validateActBundles()`（intro/outro 必含 `cg` beat、事件 2–3 条、每事件 ≥2 选项、zh/en 齐全、ID 唯一）。

## 交付进度

| 批次 | 幕 | 状态 | 脚本数 | 事件数 | 对白行（script lines） | 日期 |
|---|---|---|---|---|---|---|
| Batch 1 | Act 01–05（卷一 · 石墓卷 前半） | ✅ 已交 / 已入库（`8ab02d9`） | 21（4×5 + `hub_after_act03`） | 12（2/2/3/3/2） | 108 | 2026-12-19 |
| Batch 2 | Act 06–10（卷一 · 石墓卷 后半） | ✅ 已交 / 已入库（`e7ab7ce`，act10 已在 `747a437` 对齐重写） | 21（4×5 + `hub_after_act09`） | 11（3/2/2/2/2） | 100 | 2026-12-19 |
| Batch 3 | Act 11–15（卷二 · 霜窟卷 前半） | ✅ 已交 / 已入库（`747a437`） | 22（4×5 + `hub_after_act13` + `hidden_pale_mirror`） | 12（2/2/3/2/3） | 107 | 2026-12-19 |
| Batch 4 | Act 16–20（卷二 · 霜窟卷 后半） | ✅ 已交付（待 work1 入库） | 21（4×5 + `hub_after_act19`） | 11（3/2/2/2/2） | 101 | 2026-12-19 |
| Batch 5 | Act 21–25（卷三 · 黑曜堡卷 前半） | ⏳ 待开工（下一批） | — | — | — | — |
| Batch 6 | Act 26–30（卷三 · 黑曜堡卷 后半） | 待开工 | — | — | — | — |
| 汇总 | **Act 01–20 已完工（20/30）** | 85 脚本 / 46 事件 / 416 行 | | | | |
| 附加 | 6 条大幕间 `hub_after_actNN`（03/09/13/19/24/29） | 4/6（03、09、13、19 已交） | — | — | — | — |
| 附加 | 隐藏 Boss 脚本 3（`hidden_pale_mirror` / `hidden_gareth` / `hidden_abyssecho`） | 1/3（14 已交） | — | — | — | — |
| 附加 | 结局 4+2、英雄任务 18 | 待开工（随卷三批次） | — | — | — | — |

## Batch 4 清单（Act 16–20，卷二 · 霜窟卷后半）

| 幕 | 标题 | 文件 | 入场 CG | 事件 IDs | Boss（展示 ID / 名称） | 幕尾 / 关键剧情 | 大幕间 |
|---|---|---|---|---|---|---|---|
| 16 | 初代锚定者 | `acts/act16.ts` | `cg_act16_open` + `cg_act16_close` | `act16_ev01` `act16_ev02` `act16_ev03` | `boss_act16_faceless` 祭魂使·无面（立绘 `portrait_faceless`，Act 16 起启用） | 尤里安残魂（`portrait_archlich`）：「以灵魂为薪火，三千年，火还没熄」；「信标下面压着更早的一场失败」；解锁 Act 17 铸坊 | — |
| 17 | 王陵铸坊 | `acts/act17.ts` | `cg_act17_open`（outro 复用） | `act17_ev01` `act17_ev02` | `boss_act17_core` 熔芯巨偶 | 原型熔炉「非为毁门，为补门」；获得「信标重铸计划·真本」；**解锁 熔炉·重铸权能（Meta）** | — |
| 18 | 黎明之火 | `acts/act18.ts` | `cg_act18_open`（outro 复用） | `act18_ev01` `act18_ev02` | `boss_act18_crownwarden` 黎明守卫·焰冠骑士 | 试炼「不夺其火，请其火」；夺回黎明之火；寒潮沿万级台阶退去，金门开启 | — |
| 19 | 冰霜大巫妖 | `acts/act19.ts` | 复用 `cg_boss_archlich`；`cg_act19_close`（bossOutro + outro） | `act19_ev01` `act19_ev02` | **`boss_archlich` 冰霜大巫妖·尤里安残魂（卷末大 Boss，3 阶段）** | 尤里安最后一次微笑「用它，别学我」；黎明之火认主（入灰烬胸口）；→ Act 20 | `hub_after_act19`（熔炉/猫之赐福全面解锁） |
| 20 | 导火之线 | `acts/act20.ts` | `cg_act20_open` + `cg_act20_close` | `act20_ev01` `act20_ev02` | `boss_act20_fusebearer` 导火使者·绯红先驱 | 探子点燃导火线，黑曜堡天空被撕开一道红；踩灭最后一截火线；通往黑曜堡的深渊之门张开 → 卷二完 → `act21_intro` | — |

**新增 CG key（Batch 4）**：`cg_act16_open`、`cg_act16_close`、`cg_act17_open`、`cg_act18_open`、`cg_act19_close`、`cg_act20_open`、`cg_act20_close`（7 张；`cg_act16_close`/`cg_act19_close`/`cg_act20_close` 属卷二 CG 批次 2）；复用 `cg_boss_archlich`（Act 19）、`cg_prologue_beacon`（`hub_after_act19`）。
**新立绘 key**：`portrait_faceless`（Act 16 无面）；`portrait_archlich` 沿用（尤里安残魂）；Act 19 Boss 用 `portrait_archlich`。

**Batch 4 事件线索 flag**：`clue_act16_anchor_bowls`、`clue_act16_names_on_back`、`clue_act16_yurian_choice`、`clue_act17_fourth_step`、`clue_act17_true_copy`、`clue_act18_waning`、`clue_act18_the_ask`、`clue_act19_slip`、`clue_act20_miranda_note`、`clue_act20_outer_map`。

## 已入库批次要点（01–15，`8ab02d9` / `e7ab7ce` / `747a437`）

- **卷一 01–10**：42 脚本 / 23 事件 / 208 行。F1=Act 03 通缉令、F2=Act 05 残页、F3=Act 07 达里安亲笔信（`act07_ev02` → `fragment_F3`）；`boss_warden` 卷末大 Boss 在 Act 09；`hub_after_act03`（编年史+每日挑战）、`hub_after_act09`（军械库+铁砧）。Act 10 = 霜下低语 / 寒潮执灯人（`boss_act10_lampwright`，`portrait_lampwright`）。
- **卷二 11–15**：22 脚本 / 12 事件 / 107 行。11 霜葬之门（`boss_act11_gatekeeper`；守夜人向导；Codex「献祭者」）；12 深坑回廊（`boss_act12_drowned`；档案「信使的遗言」）；13 冰封骑士（`boss_act13_frostblade` 凛霜/`portrait_rin`；**F4** 在 `act13_ev03` → `fragment_F4`；`hub_after_act13`）；14 镜中的另一人（普通 `boss_act14_mirror_sentinel`；隐藏 `hidden_pale_mirror` + `boss_pale_mirror`，复用 `cg_boss_pale_mirror`，`act14_ev02` 选「踏入镜中」→ `hidden_pale_mirror:true`）；15 信仰的裂口（`boss_act15_ignis`/`portrait_ignis`；**F5** 在 `act15_ev03` → `fragment_F5`，故 Act 15 为 3 事件）。
- **碎片进度**：F1(03)、F2(05)、F3(07)、F4(13)、F5(15) 已落；F6 待 Act 24。

## 下一步

1. Batch 5（卷三 Act 21–25）：21 黑曜堡外环（`portrait_orrin` 裁决者·奥瑞恩）→ 22 净化者的低语（`portrait_thorne` 招降官·索恩；`throneOffer` 接受/拒绝/周旋选择）→ 23 深渊的价码（`portrait_cinder` 绯红使徒；签约/拒绝 → `crimsonPact`）→ 24 囚禁之塔（艾莉娅 `portrait_aria`；隐藏 `hidden_gareth` + `boss_oathbroken`，复用 `cg_boss_oathbroken`；**F6**；`hub_after_act24`）→ 25 五百个空位（聚合亡魂·五百誓约）。
2. Batch 6（卷三 Act 26–30）：26 信标之间（信标抉择 → `hasBeacon`/`hasDarianBlessing`）→ 27 门后的门（隐藏 `hidden_abyssecho`，`boss_abyss_echo`，条件 `crimsonPact && fragments>=4`）→ 28 米兰达的福音（依 `throneOffer` 变台词）→ 29 两界交汇点（`boss_overlord` 最终 Boss，四结局）→ 30 铁墓的新晨（尾声四结局 + `hub_after_act29` 收口）。
3. 卷一 CG 批次 1（15 张）：等 work1 E2 接近完工信号后按 bigger P1 启动。
