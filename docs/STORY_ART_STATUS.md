# IRONCRYPT — M4 美术产出状态（v5：剧情艺术包 24/24 定稿 + Codex 12 + Steam 素材+截图 就绪，待终审）

> 2026-12-18 · jackey 直接负责
> bigger 已定稿：14/14 主线 CG 全部通过；9/10 立绘通过，falcon 按意见重出，其余人类立绘已用新肤色色板重跑（去亮粉斑）。

## 1. 工具与合规
- 模型：**v1-5-pruned-emaonly**（CreativeML OpenRAIL-M，可商用）；无 LoRA；排除 anythingV45 等高风险模型。
- `scripts/sd/postprocess.py`：`--selftest` 全绿；CG 54 色冷调色板 + Bayer 18；立绘无去背/无泛洪，方框 128×128，**立绘调色板新增 3 阶暖米肤色（#c9ab85/#e3c8a6/#f3dfc4）并剔除亮粉（#fda4af/#fb7185/#fef3c7）**，人类立绘重跑后无粉斑。
- 清单：`scripts/sd/manifest.json`（全部 CG/立绘/Codex/Steam 资产 seed/sha）。

## 2. 剧情艺术包（24/24，public/assets/story/）
- 主线 CG：14/14 已定稿（bigger 验收）。
- 立绘：10 张方框头像 —— cat / darian / archlich / miranda / shield / vigil / chord / page / wrench 已定稿；**falcon 已按意见重出**（seed 2704759333，清晰五官+兜帽轮廓分离，冷钢蓝底 11 色），待终审确认后 24/24 闭环。6 英雄立绘复用 `getHeroPortraitDataUrl`。

### 2.1 主线 CG（14 张，`../public/assets/story/cg_*.png`）

| 序章 | 第一幕 | 第二幕 | 第三幕 |
|---|---|---|---|
| ![序章·山脉](../public/assets/story/cg_prologue_mountain.png) | ![一幕·入口厅](../public/assets/story/cg_act1_gate.png) | ![二幕·霜窟](../public/assets/story/cg_act2_depths.png) | ![三幕·黑曜堡](../public/assets/story/cg_act3_citadel.png) |
| `cg_prologue_mountain` | `cg_act1_gate` | `cg_act2_depths` | `cg_act3_citadel` |

| 序章（续） | 三 Boss | 四结局 |
|---|---|---|
| ![序章·大门](../public/assets/story/cg_prologue_gate.png) ![序章·信标](../public/assets/story/cg_prologue_beacon.png) ![序章·灰烬](../public/assets/story/cg_prologue_ashen.png) | ![守望者](../public/assets/story/cg_boss_warden.png) ![大巫妖](../public/assets/story/cg_boss_archlich.png) ![绯红霸主](../public/assets/story/cg_boss_overlord.png) | ![英雄](../public/assets/story/cg_ending_hero.png) ![悲剧](../public/assets/story/cg_ending_tragic.png) ![救赎](../public/assets/story/cg_ending_redemption.png) ![深渊](../public/assets/story/cg_ending_abyss.png) |

### 2.2 立绘（10 张方框头像，`portrait_*.png`）

| 主角侧 | Boss / 圣眼 | 任务 NPC |
|---|---|---|
| ![煤球](../public/assets/story/portrait_cat.png) ![达里安](../public/assets/story/portrait_darian.png) | ![大巫妖](../public/assets/story/portrait_archlich.png) ![米兰达](../public/assets/story/portrait_miranda.png) | ![盾](../public/assets/story/portrait_npc_shield.png) ![隼](../public/assets/story/portrait_npc_falcon.png) ![守夜](../public/assets/story/portrait_npc_vigil.png) |
| `portrait_cat` · `portrait_darian` | `portrait_archlich` · `portrait_miranda` | ![琴](../public/assets/story/portrait_npc_chord.png) ![页](../public/assets/story/portrait_npc_page.png) ![扳手](../public/assets/story/portrait_npc_wrench.png) |
| | | `shield` · `falcon` · `vigil` · `chord` · `page` · `wrench` |

## 3. Codex 插图（12/12，public/assets/story/codex_*.png，160×120）

| | | |
|---|---|---|
| ![深渊之门](../public/assets/story/codex_abyss_gate.png) | ![信标立方体](../public/assets/story/codex_beacon_cube.png) | ![灰石堡](../public/assets/story/codex_wardens_keep.png) |
| `abyss_gate` | `beacon_cube` | `wardens_keep` |
| ![道廷圣徽](../public/assets/story/codex_synod_eye.png) | ![档案碎片](../public/assets/story/codex_fragments.png) | ![净化骑士团](../public/assets/story/codex_purifiers.png) |
| `synod_eye` | `fragments` | `purifiers` |
| ![钢铁守望者](../public/assets/story/codex_warden_boss.png) | ![冰霜大巫妖](../public/assets/story/codex_archlich_boss.png) | ![绯红霸主](../public/assets/story/codex_overlord_boss.png) |
| `warden_boss` | `archlich_boss` | `overlord_boss` |
| ![生物图鉴](../public/assets/story/codex_bestiary_page.png) | ![编年史](../public/assets/story/codex_chronicle.png) | ![黑猫煤球](../public/assets/story/codex_cat_soot.png) |
| `bestiary_page` | `chronicle` | `cat_soot` |

（均按 160×120、24–32 色、暗角后处理；seed 见 manifest。`codex_abyss_gate`、`codex_beacon_cube`、`codex_wardens_keep`、`codex_synod_eye`、`codex_fragments`、`codex_purifiers`、`codex_warden_boss`、`codex_archlich_boss`、`codex_overlord_boss`、`codex_bestiary_page`、`codex_chronicle`、`codex_cat_soot`。）

## 4. Steam 商店素材（store-assets/steam/，已移出 public/ 防打包膨胀；2x 规格）
- `steam_main_capsule.png` 1232×706（k_1 兜帽佣兵+黑猫+巨月，左侧 48% 暗部；**已叠 IRONCRYPT Logo**；无字底图在 `_clean/`）
- `steam_header_capsule.png` 920×430（同源，**已叠 Logo**；无字底图在 `_clean/`）
- `steam_small_capsule.png` 462×174（改从 vert_2 火焰黑曜门裁切+暗化，**已叠 Logo**；`_clean/` 留无字底图）
- `steam_vertical_capsule.png` 748×896 / `steam_library_capsule.png` 600×900（vert_2 巨门+火光，顶部暗部，**已叠 Logo**；无字底图在 `_clean/`）
- `steam_library_hero.png` 3840×1240（暗夜尖峰山脉，左侧 50% 暗部；**保持无字**，Steam 要求）
- `steam_library_logo.png` 1536×384 RGBA 透明（IRONCRYPT 金属像素字，青铜/琥珀渐变+深描边；**字号缩约 10%，左右各留 ~80px 安全边距，无裁边**；PIL 程序化生成，非 AI 文字）
- 实机截图 7 张 1920×1080（vite dist 构建实机截取，同样在 `store-assets/steam/`）：`steam_screenshot_01_title`、`02_sanctuary`、`03_hub_modal`、`04_gameplay`、`05_combat`、`06_map`、`07_pause`。

### 4.1 胶囊与 Logo

| Main 1232×706 | Header 920×430 | Small 462×174 |
|---|---|---|
| ![Main Capsule](../store-assets/steam/steam_main_capsule.png) | ![Header Capsule](../store-assets/steam/steam_header_capsule.png) | ![Small Capsule](../store-assets/steam/steam_small_capsule.png) |

| Vertical 748×896 | Library 600×900 | Library Hero 3840×1240（无字） | Logo 1536×384 |
|---|---|---|---|
| ![Vertical](../store-assets/steam/steam_vertical_capsule.png) | ![Library](../store-assets/steam/steam_library_capsule.png) | ![Library Hero](../store-assets/steam/steam_library_hero.png) | ![Logo](../store-assets/steam/steam_library_logo.png) |

### 4.2 实机截图（7 张 1920×1080）

| 标题 | 圣所 | Hub 弹窗 |
|---|---|---|
| ![01 标题](../store-assets/steam/steam_screenshot_01_title.png) | ![02 圣所](../store-assets/steam/steam_screenshot_02_sanctuary.png) | ![03 Hub](../store-assets/steam/steam_screenshot_03_hub_modal.png) |

| 战斗实机 | 战斗特写 | 地图 | 暂停 |
|---|---|---|---|
| ![04 实机](../store-assets/steam/steam_screenshot_04_gameplay.png) | ![05 战斗](../store-assets/steam/steam_screenshot_05_combat.png) | ![06 地图](../store-assets/steam/steam_screenshot_06_map.png) | ![07 暂停](../store-assets/steam/steam_screenshot_07_pause.png) |

- 说明：SD 生图为 768×432/512×768 经 2×/3× 最近邻像素网格放大到 2x 尺寸；5 张胶囊图已脚本叠合程序化 Logo，`_clean/` 保留无字底图；`steam_library_hero.png` 保持无字；目录已从 public/ 移至 store-assets/steam/（M5 打包不会带入安装包）。

## 5. 剩余
- [ ] bigger 终审（falcon 重出、Codex 12、Steam 素材+截图）。
- [ ] 接入：work1 的 StoryOverlay/CodexModal 读取 public/assets/story/ 资源（待 M1/M2 接入时验证）。
- [ ] 后续按需迭代（如胶囊图需带 Logo 的合成版，可基于独立 Logo 生成）。
