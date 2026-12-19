# IRONCRYPT — 30 幕主文本交付状态（P0）

> 2026-12-19 起按 bigger 拍板的 **P0「每批 5 幕」** 滚动交付。数据源：`src/game/story/acts/`（zh + en，`ActBundle` 契约见 `acts/types.ts` 与 `docs/STORY_AND_PROGRESSION.md` §7.2 v2.1）。
> 数据校验：`validateActBundles()`（intro/outro 必含 `cg` beat、事件 2–3 条、每事件 ≥2 选项、zh/en 齐全、ID 唯一）；结局脚本由 `validateEndingScripts()` 校验。

## 交付进度

| 批次 | 幕 | 状态 | 脚本数 | 事件数 | 对白行（script lines） | 日期 |
|---|---|---|---|---|---|---|
| Batch 1 | Act 01–05（卷一 · 石墓卷 前半） | ✅ 已入库（`8ab02d9`） | 21（4×5 + `hub_after_act03`） | 12（2/2/3/3/2） | 108 | 2026-12-19 |
| Batch 2 | Act 06–10（卷一 · 石墓卷 后半） | ✅ 已入库（`e7ab7ce`，act10 已在 `747a437` 对齐重写） | 21（4×5 + `hub_after_act09`） | 11（3/2/2/2/2） | 100 | 2026-12-19 |
| Batch 3 | Act 11–15（卷二 · 霜窟卷 前半） | ✅ 已入库（`747a437`） | 22（4×5 + `hub_after_act13` + `hidden_pale_mirror`） | 12（2/2/3/2/3） | 107 | 2026-12-19 |
| Batch 4 | Act 16–20（卷二 · 霜窟卷 后半） | ✅ 已入库（`4353632`） | 21（4×5 + `hub_after_act19`） | 11（3/2/2/2/2） | 101 | 2026-12-19 |
| Batch 5 | Act 21–25（卷三 · 黑曜堡卷 前半） | ✅ 已入库（`87f0c64`） | 23（4×5 + `hub_after_act24` + `hidden_gareth` + 1 幕尾 choice） | 12（2/3/2/3/2） | 105 | 2026-12-19 |
| Batch 6 | Act 26–30（卷三 · 黑曜堡卷 后半）+ 结局 4 + 尾声 2 | ✅ 已入库（`ebd6b5b`） | 20（4/5/4/5/2）+ `endings.ts` 6 | 10（2×5） | 88（+ 结局/尾声 28） | 2026-12-19 |
| 汇总 | **Act 01–30 全部交齐（30/30）** | 127 幕脚本 + 6 结局/尾声 / 68 事件 / 609 + 28 行 zh+en | | | | |
| 附加 | 6 条大幕间 `hub_after_actNN`（03/09/13/19/24/29） | ✅ 6/6 | — | — | — | — |
| 附加 | 隐藏 Boss 脚本 3（`hidden_pale_mirror` / `hidden_gareth` / `hidden_abyssecho`） | ✅ 3/3 | — | — | — | — |
| 附加 | 结局脚本 4（`ending_hero/tragic/redemption/abyss`）+ 尾声 2（`epilogue_act30_farewell/new_oath`） | ✅ 6/6（`acts/endings.ts`） | — | — | 28 | — |

> **隐藏 Boss 脚本 ID 统一口径（bigger Batch 5/6 确认，已按「或保留 `hidden_gareth`/`hidden_abyssecho`」登记）**：脚本 `hidden_pale_mirror`（Act 14）/ `hidden_gareth`（Act 24）/ `hidden_abyssecho`（Act 27，无下划线）；对应 Boss `boss_pale_mirror` / `boss_oathbroken` / `boss_abyss_echo`；事件 set flag 与 `applyChoiceSet` 白名单同名（`hidden_pale_mirror` / `hidden_gareth` / `hidden_abyssecho`），work1 E3 按此消费。
> **卷界衔接**：`act20_outro` 按 bigger 要求不设 `next`（通关 Act 20 先回圣所整备，进入 Act 21 时再由 `act_intro` 触发 `act21_intro`）；其余幕尾 `next` 链维持（含 `act29_outro` → `act30_intro`）。

## Batch 6 清单（Act 26–30，卷三 · 黑曜堡卷后半 + 结局）

| 幕 | 标题 | 文件 | 入场 / 幕尾 CG | 事件 IDs | Boss（展示 ID / 名称） | 幕尾 / 关键剧情 | 大幕间 / 隐藏 |
|---|---|---|---|---|---|---|---|
| 26 | 信标之间 / Between Seals | `acts/act26.ts` | `cg_act26_open` + `cg_act26_close` | `act26_ev01` `act26_ev02` | `boss_act26_colossus` 桥守·黑曜巨像 | 妮克莎拉（`nyxara`）与莱拉（`lyra`）协助；米兰达声音首次直接响起；**幕尾 `outro.choice` 信标抉择**：`take` → `{hasBeacon:true, hasDarianBlessing:false}`（拿走信标）/ `leave` → `{hasBeacon:false, hasDarianBlessing:true}`（留下并承受其重）；`next:'act27_intro'` | — |
| 27 | 门后的门 / The Door Behind | `acts/act27.ts` | `cg_act27_open`（intro/bossIntro/outro） | `act27_ev01` `act27_ev02` | 普通 `boss_act27_riftwalker` 裂隙巡行者；隐藏 **`boss_abyss_echo`** 深渊回响 | `act27_ev02` 选 `enter` → `set:{hidden_abyssecho:true}`（设计条件 `crimsonPact && fragments>=4`，由引擎门禁）；`skip` 无奖励不阻塞主线；**隐藏 `hiddenIntro` id `hidden_abyssecho`**，复用 `cg_boss_abyss_echo`；击败记入 `bossesDefeated`（`boss_abyss_echo`）、掉 `solar_thurible`、解锁深渊结局资格；`next:'act28_intro'` | 隐藏：`hidden_abyssecho` |
| 28 | 米兰达的福音 / Miranda's Gospel | `acts/act28.ts` | `cg_act28_open`（intro/bossIntro/outro） | `act28_ev01` `act28_ev02` | `boss_act28_evangel` 福音骑士长 | 米兰达圣座摊牌（台词覆盖 `throneOffer` 三态：「你接了那把椅子，还是推开了？都不打紧」）；`act28_ev02` 最后劝诱（拒绝/嘲讽/沉默）；`bossOutro` 艾莉娅（`portrait_aria`）在墓道口诵旧祷文；圣座崩塌米兰达坠入交汇点；`next:'act29_intro'` | — |
| 29 | 两界交汇点 / Where Worlds Meet | `acts/act29.ts` | 复用 `cg_boss_overlord`（intro/bossIntro/outro）；结局用 `cg_ending_*` | `act29_ev01` `act29_ev02` | **`boss_overlord` 绯红霸主·米兰达**（`kind:'large'`，最终 Boss 3 阶段） | 四道虚影（达里安/尤里安/艾莉娅/无面影）；「最后一道门框」；战胜后按 `resolveEnding` 进入四结局之一并记录 `seenEndings`；`hubAfter` **`hub_after_act29`**（圣所阶段 6 圣所焕新，复用 `cg_prologue_beacon`；Boss Rush 3 档 + NG+ 门槛说明）；`next:'act30_intro'` | `hub_after_act29` |
| 30 | 铁墓的新晨 / A New Dawn | `acts/act30.ts` | `cg_act30_open` + `cg_act30_close` | `act30_ev01` `act30_ev02` | 无幕 Boss（可选「终章试炼」= Boss Rush 3 档入口） | 尾声依结局切换（重建骑士团 / 流亡北境 / 无字之碑 / 两界新主宰）；艾莉娅（`portrait_aria`）与煤球（`portrait_cat`）同行告别；解锁 NG+、新誓约上限、隐藏皮肤与全成就收口；无 `next` | — |

### 结局与尾声脚本（`acts/endings.ts`，从 `acts/index.ts` 导出）

- `ENDING_SCRIPTS`（4）：`ending_hero`（`endingId:'hero'`，`cg_ending_hero`）/ `ending_tragic`（`'tragic'`，`cg_ending_tragic`）/ `ending_redemption`（`'redemption'`，`cg_ending_redemption`）/ `ending_abyss`（`'abyss'`，`cg_ending_abyss`）；`trigger:'ending'`、`presentation:'cinematic'`。
- `EPILOGUE_SCRIPTS`（2）：`epilogue_act30_farewell`（`cg_act30_close`，走遍铁墓向所有人告别）/ `epilogue_act30_new_oath`（`cg_prologue_beacon`，新誓约 / NG+ / Boss Rush 3 档）；`trigger:'epilogue'`、`presentation:'letterbox_banner'`。
- 校验：`validateEndingScripts()` 0 错（4 个 endingId 齐全、每条 ≥1 `cg` beat、zh/en 齐全、ID 唯一）。
- 复用 CG：`cg_ending_hero`、`cg_ending_tragic`、`cg_ending_redemption`、`cg_ending_abyss`、`cg_act30_close`、`cg_prologue_beacon`；**Batch 6 新 CG key（6）**：`cg_act26_open`、`cg_act26_close`、`cg_act27_open`、`cg_act28_open`、`cg_act30_open`、`cg_act30_close`；复用 `cg_boss_abyss_echo`、`cg_boss_overlord`。
- 全线复用既有立绘：`portrait_cat`、`portrait_aria`（Batch 5 新增）；Batch 6 无新立绘 key。

**Batch 6 事件线索 flag**：`clue_act26_bridge_base`、`clue_act26_script_altered`、`clue_act26_inscription`、**`hasBeacon` / `hasDarianBlessing`**（bool，Act 26 `outro.choice`）、`clue_act27_blank_stele`、`clue_act27_keepers`、**`hidden_abyssecho`**（bool，Act 27 `act27_ev02` `enter`）、`clue_act27_echo_voices`、`clue_act28_miranda_old`、`clue_act28_refused`、`clue_act28_mocked`、`clue_act28_silent`、`clue_act29_four_shades`、`clue_act29_four_faces`、`clue_act29_carving`、`clue_act30_knock`、`clue_act30_hereafter`、`clue_act30_bossrush_open`。

**新增 CG 总表（Batch 5 + Batch 6）**：`cg_act21_open`、`cg_act22_open`、`cg_act23_open`、`cg_act23_close`、`cg_act24_open`、`cg_act24_close`、`cg_act25_open`、`cg_act26_open`、`cg_act26_close`、`cg_act27_open`、`cg_act28_open`、`cg_act30_open`、`cg_act30_close`；复用 `cg_boss_oathbroken`、`cg_boss_abyss_echo`、`cg_boss_overlord`、`cg_prologue_beacon`、`cg_ending_hero/tragic/redemption/abyss`。
**新增立绘 key**：`portrait_orrin`、`portrait_thorne`、`portrait_cinder`、`portrait_aria`（Batch 6 无新增）；`portrait_rin` 沿用。

## Batch 5 清单（Act 21–25，卷三 · 黑曜堡卷前半）— 已入库 `87f0c64`

| 幕 | 标题 | 文件 | 入场 CG | 事件 IDs | Boss（展示 ID / 名称 / 立绘） | 幕尾 / 关键剧情 | 大幕间 / 隐藏 |
|---|---|---|---|---|---|---|---|
| 21 | 黑曜堡外环 | `acts/act21.ts` | `cg_act21_open` | `act21_ev01` `act21_ev02` | `boss_act21_orrin` 裁决者·奥瑞恩（`portrait_orrin`） | 黑曜石外环被改成仪场、道廷把圣城残骸变成改写信标的工坊；净袍百夫长·凛（`portrait_rin`）现身阻路；打破符环、外环仪场暗尽 | — |
| 22 | 净化者的低语 | `acts/act22.ts` | `cg_act22_open` | `act22_ev01` `act22_ev02` `act22_ev03` | `boss_act22_thorne` 招降官·索恩（`portrait_thorne`） | 索恩正式提出共治「信标能让米兰达成神，也能让你」；`act22_ev03` 选项记录 **`throneOffer: 'accepted' / 'refused' / 'stalled'`**（周旋得营钥匙 `clue_act22_camp_key`）；拒绝/周旋后开战；凛被道廷献祭 | — |
| 23 | 深渊的价码 | `acts/act23.ts` | `cg_act23_open` + `cg_act23_close` | `act23_ev01` `act23_ev02` | `boss_act23_cinder` 绯红使徒（`portrait_cinder`）；绯红浪人·维洛尔 | 祭坛绯红漩涡与悬浮契约、黑曜匕首；**幕尾 `outro.choice`**：`sign` → `set:{crimsonPact:true}`；`refuse` → `crimsonPact:false` 祭坛碎裂；`snatch` → `crimsonPact:false` + 强夺契约残页 `clue_act23_contract_fragment`（不影响主线） | — |
| 24 | 囚禁之塔 | `acts/act24.ts` | `cg_act24_open` + `cg_act24_close` | `act24_ev01` `act24_ev02` `act24_ev03` | 普通 `boss_act24_chain_golem` 塔守·锁链巨偶；隐藏 **`boss_oathbroken`** 残誓骑士·加雷斯 | 艾莉娅（`portrait_aria`）认出父亲的灰狼徽记；`act24_ev02` 选「推开守誓者之厅的门」→ `set:{hidden_gareth:true}`（可跳过）；`act24_ev03` 审判室 → **F6 + `ariaSaved:true`**（`fragment_F6`、`ariaSaved`、`clue_act24_judgment_room`）；`bossOutro` `cg_act24_close` 父女徽记相扣；隐藏 `hiddenIntro` id **`hidden_gareth`**（`cg_boss_oathbroken`，掉 `thunder_halberd`，跳过无奖励） | `hub_after_act24`（圣所阶段 5：艾莉娅与骑士亡魂聚于圣所） |
| 25 | 五百个空位 | `acts/act25.ts` | `cg_act25_open` | `act25_ev01` `act25_ev02` | `boss_act25_oathbound` 聚合亡魂·五百誓约 | 骑士团大厅五百空位与盟誓石像；五百骑士证词「不得开门」；誓约回应灰烬，「圣所铁砧·最后一次升级解锁」→ `next:'act26_intro'` | — |

**Batch 5 事件线索 flag**：`clue_act21_old_rite`、`clue_act21_ring_joint`、`clue_act22_roster_ash`、`clue_act22_fire_oil`、`clue_act22_throne_accepted`、`clue_act22_throne_refused`、`clue_act22_camp_key`、**`throneOffer`**（字符串 `'accepted'|'refused'|'stalled'`）、`clue_act23_contract_terms`、`clue_act23_vaelor_scar`、**`crimsonPact`**（bool，outro choice）、`clue_act23_contract_fragment`、`clue_act24_aria_cell`、**`hidden_gareth`**、`clue_act24_aria_words`、`clue_act24_judgment_room`、**`ariaSaved`**（bool）、**`fragment_F6`**（bool）、`clue_act25_hidden_clause`、`clue_act25_cloth_scrap`。（work1 已在 `87f0c64` 接线这些 set 映射与 `outro.choice`。）

## 已入库批次要点（01–20，`8ab02d9` / `e7ab7ce` / `747a437` / `4353632`）

- **卷一 01–10**（42 脚本 / 23 事件 / 208 行）：F1=Act 03 通缉令、F2=Act 05 残页、F3=Act 07 达里安亲笔信（`act07_ev02` → `fragment_F3`）；`boss_warden` 卷末大 Boss 在 Act 09；`hub_after_act03`（编年史+每日挑战）、`hub_after_act09`（军械库+铁砧）。Act 10 = 霜下低语 / 寒潮执灯人（`boss_act10_lampwright`，`portrait_lampwright`）。
- **卷二 11–20**（43 脚本 / 22 事件 / 208 行）：11 霜葬之门（`boss_act11_gatekeeper`；守夜人向导；Codex「献祭者」）；12 深坑回廊（`boss_act12_drowned`；档案「信使的遗言」）；13 冰封骑士（`boss_act13_frostblade`；**F4** 在 `act13_ev03` → `fragment_F4`；`hub_after_act13`）；14 镜中的另一人（普通 `boss_act14_mirror_sentinel`；隐藏 `hidden_pale_mirror` + `boss_pale_mirror`，复用 `cg_boss_pale_mirror`）；15 信仰的裂口（`boss_act15_ignis`；**F5** 在 `act15_ev03` → `fragment_F5`；3 事件）；16 初代锚定者（`boss_act16_faceless`；`portrait_faceless`）；17 王陵铸坊（`boss_act17_core`；真本 + 熔炉·重铸权能）；18 黎明之火（`boss_act18_crownwarden`）；19 冰霜大巫妖（**`boss_archlich` 卷末大 Boss**，`cg_act19_close`，`hub_after_act19`）；20 导火之线（`boss_act20_fusebearer`；`cg_act20_close`；幕尾不设 `next`，回圣所整备，进入 Act 21 时触发 `act21_intro`）。
- **碎片进度**：F1(03)、F2(05)、F3(07)、F4(13)、F5(15)、F6(24) 已全部落点；6/6 解锁「米兰达私人日志」+ 英雄结局条件。

## 下一步

1. **work1（进行中）**：Batch 6 已入库（`ebd6b5b`）；E1-b/E2/E3 全量接线进行中，work1 已确认以下消费口径无需补元数据：
   - `ENDING_SCRIPTS` / `EPILOGUE_SCRIPTS` 由 StoryManager 与 CutsceneDirector 直接消费（`epilogue` 触发类型已加枚举）；
   - Act 26/29 `outro.choice`、`act27_ev02` 隐藏入口门禁（`crimsonPact && fragments>=4`）、`boss_abyss_echo` 击败写 `bossesDefeated` + 掉 `solar_thurible`；
   - `applyChoiceSet` 白名单已覆盖 `hidden_abyssecho` / `fragment_F6` / `ariaSaved` / `throneOffer`；
   - `act20_outro` 已按 bigger 要求移除 `next:'act21_intro'`（本次改动，待随下一 commit 入库）。
2. **v2.2 战斗扩容 + 实体四类（待 work1 落地评估 / bigger 评审）**：v2.2 文档已入库 `6ec4841`（owner 2026-12-19 两条指示）——30 幕统一 3 幕段 × 7–9 房 = 21–27 房/幕（战斗房 16–21、2–3 波 × 5–10 敌、1–2 次精英遭遇、环境词条）；实体四类 `category:'enemy'|'elite'|'boss'|'npc'`。等 work1 评估 `ActFloorConfig`/`floors=3`/实体分类与 bigger 评审回信。
3. **jackey / 待 bigger P1 放行**：卷一 CG 批次 1（13 张新 CG + `portrait_rin`、`portrait_lampwright`，共 15 张）等 work1 E2 接近完工信号后启动；底模 `v1-5-pruned-emaonly`、SD `http://192.168.1.101:7860`、输出 `public/assets/story/`、更新 `scripts/sd/manifest.json`。
4. **P2（E4/E5 前）**：16 张每日因子图标 + 4 张煤球立绘用 PIL（`scripts/sd/draw_m3_icons.py`）补齐。
