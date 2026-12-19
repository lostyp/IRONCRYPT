# IRONCRYPT — M3 美术产出状态（Batch A 已交付，待 bigger 评审）

> 2026-12-19 · bigger 主导视觉规格，jackey 执行 SD 出图与后处理。
> 状态：**Batch A 12/12 正式全部通过定稿（bigger 2026-12-19 验收）**。美术按 owner 指示暂时收口停手，全力推进 M2/M3；Batch B/C 等 M2 过审后按工程实际接入进度精简产出（全部小图标沿用手感获认可的 `scripts/sd/draw_icons.py` PIL 像素管线一次出齐）。

## 1. Batch A 交付清单

### 1.1 隐藏 Boss 立绘（3 张，128×128 方案 A 方框，public/assets/story/）
| key | 模型 / seed | 说明 |
|---|---|---|
| `portrait_oathbroken` | v1-5-pruned-emaonly / 1294936123 | **v2 重出（无任何泛洪/去背替换）**：破损青铜盔 + 粗重断誓铁链，侧脸完整无空洞；纯 SD 肖像量化 + 暗部归色到 `#171d29`（背景带少量暖色阴影过渡） |
| `portrait_pale_mirror` | v1-5-pruned-emaonly / 3766814544 | 苍白瓷面女妖 + 冰蓝瞳 + 冰晶发饰，深铁蓝底 |
| `portrait_abyss_echo` | v1-5-pruned-emaonly / 1878066994 | 黑曜石王冠骷髅王（SD1.5 对“无面符文漩涡”反复出图不佳，改为戴冠黑曜石骷髅王，如需严格无面漩涡可再做合成/重出） |

### 1.2 隐藏 Boss 登场 CG（3 张，480×270，v2 赛璐璐冷调管线）
| key | seed | 画面 |
|---|---|---|
| `cg_boss_oathbroken` | 1470751202 | 寒雾骨冢中的巨型残甲骑士，持雷鸣长戟；冷蓝主调 |
| `cg_boss_pale_mirror` | 3181227964 | 对称冰镜回廊中悬浮的白袍女妖，碎镜与深蓝石柱 |
| `cg_boss_abyss_echo` | 1583289231 | 崩碎黑石环中裂开的黑曜石立方体，金橙裂光 + 冰蓝电弧 |

### 1.3 像素图标锁样（6 张，64×64 / 32×32 网格 2× nearest，`public/assets/icons/`）
> 修正版：`perk_shield_gate` / `relic_carapace_crown` / `relic_winters_verdict` / `relic_eclipse_idol` 4 枚改用 **PIL 32×32 像素精绘脚本 `scripts/sd/draw_icons.py`** 重绘（#171d29 底、主体 26×26 居中留 3px 呼吸边、1px #120c08 描边+外框、铁墓色板）；`relic_oathbreakers_crest` 与 `perk_melee_deflect` 保持已认可版本。`scripts/sd/iconize.py` 已改为先裁 12px 外框、主体 26×26 居中，供后续复杂造型 SD 图标使用。
- 规范：`#171d29` 深铁蓝底 + 1px `#120c08` 外框 + 主体 1 网格像素 #120c08 描边；铁墓冷调色板量化（54 色 CG 调色板 + 背景/描边）；`scripts/sd/iconize.py` 流程（SD 512 原图 → BOX 32×32 → 背景泛洪统一 #171d29 → 量化 → 2× nearest → 外框）。
- 文件：
  - `public/assets/icons/relics/relic_oathbreakers_crest.png`（seed 463930776，王冠）
  - `public/assets/icons/relics/relic_winters_verdict.png`（seed 1276939872，冰晶法器）
  - `public/assets/icons/relics/relic_carapace_crown.png`（seed 1920437798，尖刺冠盾）
  - `public/assets/icons/relics/relic_eclipse_idol.png`（seed 1538225380，日蚀圆盘）
  - `public/assets/icons/perks/perk_melee_deflect.png`（seed 1059051277，金色斩击弧）
  - `public/assets/icons/perks/perk_shield_gate.png`（seed 1167372748，冰蓝塔盾）
- 图标锁样详细路径与 seed 全在 `scripts/sd/manifest.json`（status: batchA-pending-review）。

## 2. 已知偏差（供 bigger 评审）
- `portrait_abyss_echo` 采用戴冠骷髅王而非“无面 + 冰蓝/绯红符文漩涡”；
- `cg_boss_oathbroken` 为持戟巨型残甲骑士 + 寒雾，未明确出现骨冢剑林/盾牌；
- 图标为 SD 生成后 32×32 量化锁样（部分细节如 `relic_carapace_crown` 未出现冰蓝宝石、`relic_winters_verdict` 更接近冰晶法器而非长剑），如需要我可以按你的意见逐张换 seed/重绘。

## 3. 待办
- [ ] bigger Batch A 评审（12 张）。
- [ ] 过审后批量：其余遗物/天赋图标（54 张）、10 把新武器图标、5 圣像 + 熔炉、煤球 4 形态立绘、16 因子图标。
- [ ] M2/M3 可玩后按 bigger 排序重拍 1920×1080 商店截图（Boss 弹幕战 / 混战 / PerkChoiceModal / StoryOverlay / 圣所 / 熔炉或军械库 / Codex 或每日挑战）。
- [ ] 40–50 Steam 成就图标族（256×256 + `_locked.png`）。


---

## 4. Batch B — M2 全量 60 枚遗物/天赋图标（2026-12-19 已落盘）
- 按 bigger 精简原则：全部改用轻量 **PIL 32×32 像素精绘脚本** `scripts/sd/draw_m2_icons.py` 一次批量出齐（#171d29 底 + 26×26 主体居中 3px 呼吸边 + 1px #120c08 描边/外框，2× nearest → 64×64；毒系图标加入 status 绿 #4ade80）。
- 覆盖：`public/assets/icons/relics/*.png` 30/30、`public/assets/icons/perks/*.png` 30/30；含 Batch A 已过审的 6 枚（`relic_oathbreakers_crest` / `relic_winters_verdict` / `relic_carapace_crown` / `relic_eclipse_idol` / `perk_melee_deflect` / `perk_shield_gate` 保持定稿版）+ 新增 54 枚（Batch B）。
- 未跑 SD，0 原画耗时；`PerkChoiceModal` 64×64 与 HUD 遗物栏 28×28 路径已由 work1 接好，落盘即自动亮起；manifest 已更新（status=batchB-delivered）。


---

## 5. M3-A 图标与场景道具（2026-12-19 已落盘，待 bigger 过目）
- 按 bigger 拍板的「M3 全部沿用 PIL 像素管线」执行：`scripts/sd/draw_m3_icons.py`，透明底 RGBA + 1px `#120c08` 轮廓 + 自动裁剪居中（统一边距）→ 2× nearest。
- **10 把新武器** `public/assets/icons/weapons/<id>.png`，64×64，45° 斜置，ID 严格对齐 `docs/M3_CONTENT_DESIGN.md` §2：
  `thunder_halberd` / `cinderflask_launcher` / `frost_nova_shard` / `ricochet_chakram` / `spirit_whistle` / `bloodletter_whip` / `gravity_censer` / `obsidian_fan` / `echo_longbow` / `solar_thurible`。
- **5 座圣像** `public/assets/icons/shrines/<id>.png`，64×96，石像+台座+专属象征元素，底部对齐（站地），ID 对齐 `docs/M3_CONTENT_DESIGN.md` §3：
  `shrine_war`（战戟+绯红战旗）/ `shrine_guard`（塔盾+青色屏障弧）/ `shrine_venom`（兜帽绿眼+蛇杖）/ `shrine_sage`（尖帽+法球+书）/ `shrine_echo`（同心回音环）。
- **重铸熔炉** `public/assets/icons/props/reforging_furnace.png`，96×96，铁砧+炉口炽火+飞溅火星。
- manifest 已加 16 条（status=`M3-A-delivered`）；`src/game/weapons/mechanics.ts` 等 work1 工程接入后即可直接用这些 PNG 路径。未跑 SD。

---

## 6. 单幕最小美术交付与停产冻结（2026-12-19，按 owner 指示）
- **owner 指示**：「游戏资源部分满足单幕即可，尽快推进游戏开发进度」。
- **单幕（Act 01）已全量闭环**：
  - `public/assets/story/cg_act01_open.png`（480×270，`v1-5-pruned-emaonly`，seed `3018920`）：雨夜背影灰烬 + 黑猫煤球遥望远山石墓；
  - 复用已定稿的 `cg_act1_gate.png`、`portrait_cat.png`、`portrait_npc_vigil.png`。
- **同批已通过目检的 5 张附带产出**（零额外耗时，一并保留入库）：
  - `cg_act04_open.png`（seed `104420264`，雪夜焦黑北境废墟）、`cg_act06_open.png`（seed `3068926`，铁链反锁的骑士营门）、`cg_act07_open.png`（seed `3078928`，血誓回廊深处红印）、`cg_act10_open.png`（seed `3108931`，霜纹石阶冰蓝寒窟）、`portrait_rin.png`（128×128 方案 A `#171d29` 纯底，seed `4018933`，白袍覆面百夫长·凛）。
- **冻结与回退策略**：其余卷一/卷二/卷三批量 SD 生图**全部冻结停产**；未单独出图的幕 CG/立绘由工程层按卷复用现有定稿资产（`cg_act1_gate` / `cg_act2_depths` / `cg_act3_citadel` / `cg_prologue_*` / 现有 16+ 立绘）兜底，保证零 404、全速优先推进 E1-b/E2/E3 游戏开发。
- manifest 已登记全部 6 张（`status: "act01-delivered"`，总计 138 条），生成脚本见 `scripts/sd/gen_m3_cg.py`。
