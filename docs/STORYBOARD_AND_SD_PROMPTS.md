# IRONCRYPT — M4 分镜与 SD 提示词表（draft v1.0）

> 依据：`docs/STORY_AND_PROGRESSION.md` §7（v1.1）与 bigger 评审（铁墓色板 / 强制像素化 / 2x Steam 规格 / StoryOverlay 布局）。
> 生成接口：Stable Diffusion WebUI `http://192.168.1.101:7860`（A1111 `/sdapi/v1/txt2img`）。
> 产出位置：`public/assets/story/`；命名 `cg_<key>.png`、`portrait_<key>.png`、`codex_<key>.png`、`steam_<key>.png`。
> 负责：jackey（分镜/提示词）· bigger（构图/融合评审）· Blackcat（批量出图与后处理执行）。

---

## 1. 统一风格与色板

**铁墓色板（必须锚定，禁止赛博紫/霓虹）**

| 用途 | 色值 |
|---|---|
| 冷深铁蓝灰（主中性色：石墙/阴影/钢铁/夜色） | `#0f1420` / `#171d29` / `#283347` / `#4b5b73` / `#8da0b8`（立绘方框底统一 `#171d29`） |
| 青铜木铁框 / 局部金属高光（仅点缀，不做大面积） | `#5a3e28` / `#c99762` |
| 深棕描边 / 角色外描边 | `#2b1d13` / `#120c08`（1px） |
| 琥珀金（火光/信标） | `#f59e0b` / `#fde047` |
| 冰蓝（霜窟/深渊/冷轮廓光） | `#38bdf8` |
| 绯红（深渊/霸主） | `#f43f5e` |

> 说明：上表 hex 色值仅用于 `postprocess.py` 的调色板量化锁定，**不得写进 SD prompt**（CLIP 不理解 hex，反而易诱导生成字符水印）；prompt 内只使用自然语言色词。

**模型合规（硬性，出图前必须满足）**
- **严禁使用 anythingV45.4rV9** 及任何非商用/高风险合并模型（二次元画风与暗黑铁墓西幻像素基调不符，且无法通过 Steam 商用与 AI 披露要求）。
- 只允许使用经 bigger/Blackcat 完成**商用许可摸底并登记**的底模/LoRA（保留模型名、版本、来源、许可、hash），未知许可一律不出图。
- `manifest.json` 必须记录每张图所用底模/LoRA 与 seed，供 Steam AI 内容披露（Pre-Generated AI Content Disclosure）溯源。

**共享正向风格前缀（所有 CG/立绘/Codex 插图词首加）**
> v2 修偏（bigger 评审）：v1 概念插画/油画风加 sepia 旧照片感与实机冷暗高对比像素风割裂；v2 改用 **2D 暗黑奇幻 RPG 赛璐璐插画**（清晰黑描边、色块对比、冷深铁蓝灰阴影 + 琥珀/冰蓝/绯红高光），像素化与铁墓色板仍交给 `postprocess.py`（CG Bayer 颗粒降到 18）。立绘使用 `[PORTRAIT PREFIX]`：`2d dark fantasy rpg pixel-art avatar portrait, crisp clean black outlines, cel shading, bold color contrast, deep cold slate-blue shadows, flat plain solid dark slate-blue background, centered symmetrical composition, crisp clean silhouette`，**方案 A：深铁蓝纯底 `#171d29` 方框头像，不做抠图/透明底**；P1 六位英雄立绘直接复用现有 `getHeroPortraitDataUrl(heroId)`，不再 SD 重画。
```text
2d dark fantasy rpg illustration, crisp clean black outlines, cel shading, bold color contrast, deep cold slate-blue shadows, vivid amber torchlight and cyan rim light, dark iron-blue stone and steel, muted bronze accents, detailed composition, no text
```

**共享负向词**
```text
sepia, yellowed, vintage oil painting, warm brown wash, landscape painting, watercolor, neon, cyberpunk, purple glow, magenta neon, photorealistic, 3d render, smooth airbrush, blurry, text, letters, watermark, logo, signature, extra limbs, extra fingers, deformed hands, low contrast, oversaturated, top-down, tilemap, rpg maker, sprite sheet, ui, map, multiple characters
```

**后处理（`scripts/sd/postprocess.py`，所有输出必须经过）**
- 立绘（`portrait_*`）：**方案 A（v3，严禁泛洪/抠图）**：SD 生成在纯色深铁蓝底上（`plain flat solid dark navy-slate background, no background objects, centered upper-body portrait with headroom above helmet/head`）→ 裁 4–6px 白边 → 方框 BOX 下采样 128×128 → 冷色版 36 色量化（含 `#171d29`）→ 暗部色泽归拢到 `#171d29`（纯色彩调整，不删除/不泛洪任何像素）。输出不透明 RGB 方框头像，直接放进 StoryOverlay `.pixel-frame` 青铜框（与 HUD/6 英雄立绘一致）；P1 六位英雄立绘复用现有 `getHeroPortraitDataUrl(heroId)`。
- 过场 CG（`cg_*`）：下采样至 320×180 或 480×270 像素网格 → 54 色冷铁蓝灰主调色板量化 + Bayer 抖动强度 18（降低颗粒噪点，保持清晰色块）→ PNG 无损。
- Codex 插图（`codex_*`）：下采样 160×120 → 暗角 → 24–32 色，嵌 `.pixel-frame-dark`。
- Steam 素材：保留高分辨率（2x 规格），但同样经过像素化/量化以保持游戏一致质感。

---

## 2. 主线脚本映射（M1/M2 必须的资产，按 `src/game/story/mainScripts.ts` 的 key）

| 脚本 | bg key | 类型 | 优先级 |
|---|---|---|---|
| prologue | `cg_prologue_mountain` | 过场 CG | P0 |
| prologue | `cg_prologue_gate` | 过场 CG | P0 |
| prologue | `cg_prologue_beacon` | 过场 CG | P0 |
| prologue | `cg_prologue_ashen` | 过场 CG | P0 |
| act1-intro | `cg_act1_gate` | 标题过场 | P0 |
| act2-intro | `cg_act2_depths` | 标题过场 | P0 |
| act3-intro | `cg_act3_citadel` | 标题过场 | P0 |
| boss-warden-intro | `cg_boss_warden` | Boss 过场 | P0 |
| boss-archlich-intro | `cg_boss_archlich` | Boss 过场 | P0 |
| boss-overlord-intro | `cg_boss_overlord` | Boss 过场 | P0 |
| ending-hero | `cg_ending_hero` | 结局 CG | P1 |
| ending-tragic | `cg_ending_tragic` | 结局 CG | P1 |
| ending-redemption | `cg_ending_redemption` | 结局 CG | P1 |
| ending-abyss | `cg_ending_abyss` | 结局 CG | P1 |

立绘（`portrait` key）：
- P0：`portrait_cat`（黑猫煤球）、`portrait_darian`（灰狼达里安）、`portrait_archlich`（冰霜大巫妖）、`portrait_miranda`（圣眼米兰达）。
- P1：6 位英雄半身像（`portrait_hero_iron_knight` / `blitz_striker` / `aeon_summoner` / `crimson_ronin` / `void_arcanist` / `al_bhed_tinker`）+ 6 位任务 NPC（`portrait_npc_shield` / `falcon` / `vigil` / `chord` / `page` / `wrench`）。

> 说明：脚本里标题卡（`side:'center'` 的短标题行）与对应场景共用 bg；无图时 StoryOverlay 以 70% 暗化当前实机画面兜底，不阻塞 M1。

---

## 3. 过场 CG 分镜与提示词（14 张）

### 3.1 `cg_prologue_mountain`（序章 · 阿尔比斯山脉）

![序章 · 阿尔比斯山脉](../public/assets/story/cg_prologue_mountain.png)
- 分镜：远景雪山航拍，画面下方三分之一是依山而建的巨大皇陵入口；天空阴沉，云层中隐约紫色（用冷冰蓝/暗红替代霓虹紫）闪光；无人物。
- Prompt：
```text
aerial wide shot of a snow-covered mountain range at dusk, a colossal ancient crypt gate carved into the mountainside below, storm clouds with faint pale blue and dull crimson light pulsing inside, tiny distant torches, moody dark fantasy establishing shot, strong silhouettes, [STYLE PREFIX]
```

### 3.2 `cg_prologue_gate`（序章 · 皇陵大门）

![序章 · 皇陵大门](../public/assets/story/cg_prologue_gate.png)
- 分镜：正面仰视皇陵黑曜石门与封印符文，符文发微弱蓝光；门前一小队披甲守墓骑士背影（3–4 人剪影）；雪。
- Prompt：
```text
low angle view of a massive obsidian crypt gate carved with glowing faint cyan seal runes, a small line of cloaked warden knights seen from behind with shields and spears, falling snow, torch braziers flanking the gate, epic dark fantasy, [STYLE PREFIX]
```

### 3.3 `cg_prologue_beacon`（序章 · 深渊信标）

![序章 · 深渊信标](../public/assets/story/cg_prologue_beacon.png)
- 分镜：大殿深处祭坛上悬浮的黑曜石立方体，六面刻符文，蓝白微光像心跳脉冲；四周墙壁崩裂渗出暗红雾；无人物。
- Prompt：
```text
close view of a floating black obsidian cube altar in a ruined gothic crypt hall, six faces etched with glowing cyan runes, pulsing pale blue light like a heartbeat, cracks in stone walls leaking dim crimson mist, ancient bronze trim, ominous, [STYLE PREFIX]
```

### 3.4 `cg_prologue_ashen`（序章 · 灰烬与黑猫）

![序章 · 灰烬与黑猫](../public/assets/story/cg_prologue_ashen.png)
- 分镜：夜色中披旧斗篷的佣兵背影站在铁墓门前，肩上/脚边黑猫；门缝漏出琥珀火光；人物剪影不露正脸（适配 6 名可玩角色）。
- Prompt：
```text
2d dark fantasy rpg illustration, cel shading, crisp clean black outlines, bold color contrast, deep cold slate-blue shadows, muted dark iron and bronze palette, warm amber firelight, embers, no text, back view of a lone hooded mercenary in a dark cloak with a small black cat with glowing golden eyes sitting at his left side, standing before a colossal ancient iron-bound gate that fills the whole background, bright warm amber firelight glowing through the gate crack, dark night, low angle, no moon, [STYLE PREFIX]
```

### 3.5 `cg_act1_gate`（第一幕 · 石墓入口厅）

![第一幕 · 石墓入口厅](../public/assets/story/cg_act1_gate.png)
- 分镜：石砌长廊，墙边熄灭的火把重新燃起，地上散落骑士头盔与断剑，远处走廊尽头是黑暗；暖琥珀色主光。
- Prompt：
```text
interior of a torchlit stone catacomb entrance hall, weathered pillars, broken swords and dented knight helms scattered on flagstones, amber torches flickering, long dark corridor receding into shadow, dust motes, [STYLE PREFIX]
```

### 3.6 `cg_act2_depths`（第二幕 · 霜窟）

![第二幕 · 霜窟](../public/assets/story/cg_act2_depths.png)
- 分镜：冰封地下回廊，水渠冻成幽蓝冰面，天花板垂下冰锥，冰壁里隐约有守墓骑士的轮廓；冷蓝+少量琥珀手取暖光。
- Prompt：
```text
frozen underground gallery of an ancient crypt, blue ice covering old water channels, icicles hanging from vaulted stone ceiling, faint silhouettes of armored knights frozen inside ice walls, a single warm amber lantern glow on cold blue ice, [STYLE PREFIX]
```

### 3.7 `cg_act3_citadel`（第三幕 · 黑曜堡）

![第三幕 · 黑曜堡](../public/assets/story/cg_act3_citadel.png)
- 分镜：黑曜石大殿，墙面爬满道廷符文（暗金/绯红），远处祭坛裂开透出岩浆与绯红深渊光，硫磺雾气。
- Prompt：
```text
vast obsidian citadel hall, dark stone walls covered in glowing synod rune carvings, cracked floor revealing bright magma veins, crimson abyssal light glowing from a distant altar rift, drifting smoke, oppressive heat, [STYLE PREFIX]
```

### 3.8 `cg_boss_warden`（钢铁守望者 · 达里安）

![钢铁守望者 · 达里安](../public/assets/story/cg_boss_warden.png)
- 分镜：破损重甲骑士单膝跪在石阶王座前，双手拄巨剑，盔甲缝隙渗出黑雾与琥珀微光；背景残破灰狼旗。
- Prompt：
```text
dark fantasy character illustration, a hulking armored knight in battle-worn bronze and iron plate armor kneeling on one knee, both gauntleted hands resting on a greatsword planted point down in the stone floor, inside a dark cold iron-blue stone crypt throne hall with tall pillars and a tattered grey wolf banner behind him, warm amber torchlight from the left casting long shadows, dark mist and faint amber glow leaking from cracks in the armor, deep cold slate-blue shadows, crisp clean outlines, cel shading, bold color contrast, dark background, [STYLE PREFIX]
```

### 3.9 `cg_boss_archlich`（冰霜大巫妖 · 尤里安）

![冰霜大巫妖 · 尤里安](../public/assets/story/cg_boss_archlich.png)
- 分镜：冰棺碎裂，悬浮的寒霜巫妖披破旧皇袍，手持熄灭的灯芯，周身冰晶与冷蓝光。
- Prompt：
```text
a floating lich king in tattered ancient imperial robes rising from a shattered ice coffin, crown of icicles, eyes glowing pale cyan, holding a charred wick, swirling frost shards and cold blue mist, frozen tomb interior, [STYLE PREFIX]
```

### 3.10 `cg_boss_overlord`（绯红霸主 · 米兰达融合形态）

![绯红霸主](../public/assets/story/cg_boss_overlord.png)
- 分镜：祭坛上方半人半魔身影：紫金道廷法袍（用暗红+青铜替代霓虹紫）与绯红深渊之躯融合，左眼人形右眼竖瞳，背后裂隙。
- Prompt：
```text
a tall figure hovering above an altar, half human high priestess in dark crimson and bronze robes, half demonic abyssal body with ember cracks, left eye human and right eye reptilian slit, a jagged rift glowing crimson behind, floating rune chains, [STYLE PREFIX]
```

### 3.11 `cg_ending_hero`（结局 · 英雄）

![结局 · 英雄](../public/assets/story/cg_ending_hero.png)
- 分镜：黎明时分黑曜堡外，佣兵披肩侧影与黑猫站在山脊，手里托着微弱蓝光信标；远处帝国城堡旗帜重新升起，暖金晨光。
- Prompt：
```text
dawn over the mountains outside a dark citadel, a cloaked figure seen from behind holding a small glowing blue obsidian cube, a black cat sitting beside them, banners rising over a distant castle, warm golden sunrise breaking through cold clouds, hopeful mood, [STYLE PREFIX]
```

### 3.12 `cg_ending_tragic`（结局 · 悲剧）

![结局 · 悲剧](../public/assets/story/cg_ending_tragic.png)
- 分镜：风雪荒原，佣兵独自走向远方，背囊里透出信标蓝光；身后是渐远的皇陵与通缉令木牌；冷蓝灰主调。
- Prompt：
```text
a lone cloaked wanderer walking into a snowy wasteland at twilight, faint blue glow leaking from their pack, distant dark crypt silhouette behind, a wooden post with a torn paper notice, desolate wind and snow, cold desaturated blue-grey palette, [STYLE PREFIX]
```

### 3.13 `cg_ending_redemption`（结局 · 救赎）

![结局 · 救赎](../public/assets/story/cg_ending_redemption.png)
- 分镜：皇陵入口一座新立的空冢，碑前灰狼徽记与蓝光信标虚影；远处一个少女剪影放下一束白花；晨雾与微光。
- Prompt：
```text
a quiet empty stone tomb at the entrance of an ancient crypt in soft morning mist, a grey wolf crest and a faint glowing blue beacon phantom resting before it, a distant young woman silhouette placing white flowers, calm bittersweet mood, pale amber light, [STYLE PREFIX]
```

### 3.14 `cg_ending_abyss`（隐藏结局 · 深渊）

![隐藏结局 · 深渊](../public/assets/story/cg_ending_abyss.png)
- 分镜：塌陷的深渊之门前，佣兵举起信标，裂隙如王冠在背后展开；黑猫伏在脚边金瞳发亮；绯红与暗金主调。
- Prompt：
```text
a cloaked figure seen from behind raising a glowing obsidian cube before a colossal collapsing abyss rift, crimson and dark gold light crowning the rift, a black cat with bright golden eyes crouching at their feet, floating debris, ominous triumphant mood, [STYLE PREFIX]
```

---

## 4. 立绘提示词（纯色深色键控底 512×512 → 抠图 + 后处理 96/128）

**P0（M1 主线 4 张，必须先出）**

**已产出（成图内嵌，`../public/assets/story/`）：**

| 煤球 | 达里安 | 冰霜大巫妖 | 米兰达 |
|---|---|---|---|
| ![煤球](../public/assets/story/portrait_cat.png) | ![达里安](../public/assets/story/portrait_darian.png) | ![大巫妖](../public/assets/story/portrait_archlich.png) | ![米兰达](../public/assets/story/portrait_miranda.png) |

- `portrait_cat`：`half-body black cat with a small grey tuft on its brow, alert golden eyes, sitting upright, dark outline, pixel art game portrait, flat plain solid dark slate-blue background, centered composition, crisp clean silhouette, [STYLE PREFIX]`
- `portrait_darian`：`battle-worn grey-haired knight captain in dented bronze-grey plate armor, grey wolf emblem on pauldron, tired resolute eyes, half-body portrait, flat plain solid dark slate-blue background, centered composition, crisp clean silhouette, [STYLE PREFIX]`
- `portrait_archlich`：`ancient lich emperor in tattered royal robes, crown of icicles, pale blue glowing eyes, frost on beard and shoulders, half-body portrait, flat plain solid dark slate-blue background, centered composition, crisp clean silhouette, [STYLE PREFIX]`
- `portrait_miranda`：`high priestess with dark crimson and bronze robes, ornate eye-shaped amulet, one human eye and one reptilian slit eye, severe expression, half-body portrait, flat plain solid dark slate-blue background, centered composition, crisp clean silhouette, [STYLE PREFIX]`

**P1（英雄 6 + NPC 6）**
- `portrait_hero_iron_knight`：红羽钢盔、琥珀目镜、铆钉重甲的骑士半身像→ `knight in riveted steel armor with a red plume and amber visor slit, half-body portrait, flat plain solid dark slate-blue background, centered composition, crisp clean silhouette, [STYLE PREFIX]`
- `portrait_hero_blitz_striker`：`young agile fighter with spiky yellow hair, blue eyes, yellow-blue lightning jacket, half-body portrait, flat plain solid dark slate-blue background, centered composition, crisp clean silhouette, [STYLE PREFIX]`
- `portrait_hero_aeon_summoner`：`spirit summoner in hooded teal and ivory robe holding a small lantern, gentle expression, half-body portrait, flat plain solid dark slate-blue background, centered composition, crisp clean silhouette, [STYLE PREFIX]`
- `portrait_hero_crimson_ronin`：`crimson ronin swordsman in dark red haori, scarred face, hand on katana hilt, half-body portrait, flat plain solid dark slate-blue background, centered composition, crisp clean silhouette, [STYLE PREFIX]`
- `portrait_hero_void_arcanist`：`void arcanist scholar with dark robes and floating pale runes, calm piercing gaze, half-body portrait, flat plain solid dark slate-blue background, centered composition, crisp clean silhouette, [STYLE PREFIX]`
- `portrait_hero_al_bhed_tinker`：`young mechanicsmith with goggles and bronze tool harness, half-body portrait, flat plain solid dark slate-blue background, centered composition, crisp clean silhouette, [STYLE PREFIX]`
- NPC：`portrait_npc_shield`（独臂老兵，缺一块护肩）、`portrait_npc_falcon`（灰斗篷逃兵，兜帽压低）、`portrait_npc_vigil`（半透明守墓亡魂）、`portrait_npc_chord`（红绳缠刀的猎魔人）、`portrait_npc_page`（抱残书的囚徒学者）、`portrait_npc_wrench`（满身机油的矮壮老工匠）。

**已产出（成图内嵌）：**

| 盾 | 隼 | 守夜 |
|---|---|---|
| ![盾](../public/assets/story/portrait_npc_shield.png) | ![隼](../public/assets/story/portrait_npc_falcon.png) | ![守夜](../public/assets/story/portrait_npc_vigil.png) |

| 琴 | 页 | 扳手 |
|---|---|---|
| ![琴](../public/assets/story/portrait_npc_chord.png) | ![页](../public/assets/story/portrait_npc_page.png) | ![扳手](../public/assets/story/portrait_npc_wrench.png) |


---

## 5. Codex 插图（12 张，512×384 → 160×120）

| key | 内容 | Prompt 摘要 |
|---|---|---|
| `codex_abyss_gate` | 深渊之门 | `a jagged glowing rift in a mountain, crimson and pale blue light, tiny seal runes around the opening, [STYLE PREFIX]` |
| `codex_beacon_cube` | 信标立方体 | `an obsidian cube covered in six faces of ancient runes floating on a stone altar, soft blue light, [STYLE PREFIX]` |
| `codex_wardens_keep` | 灰石堡 | `a weathered stone keep on a cliff, grey wolf banners, snow, warm torch windows, [STYLE PREFIX]` |
| `codex_synod_eye` | 道廷圣徽 | `a bronze eye-shaped religious emblem inlaid with dark crimson gem, mosaic wall background, [STYLE PREFIX]` |
| `codex_fragments` | 档案碎片 | `torn letters and wanted posters with wax seals scattered on a dark wooden table lit by candle, [STYLE PREFIX]` |
| `codex_purifiers` | 净化骑士团 | `column of hooded zealot knights in dark plate marching into a crypt gate, crimson pennants, [STYLE PREFIX]` |
| `codex_warden_boss` | 钢铁守望者 | `a rusted armored knight silhouette in a throne hall, grey wolf crest, amber torchlight, [STYLE PREFIX]` |
| `codex_archlich_boss` | 冰霜大巫妖 | `skeletal lich king on an ice throne, frozen crown, pale blue glow, [STYLE PREFIX]` |
| `codex_overlord_boss` | 绯红霸主 | `horned crimson abyssal lord silhouette wreathed in embers and rune chains, [STYLE PREFIX]` |
| `codex_bestiary_page` | 生物图鉴 | `open worn leather bestiary with sketches of dungeon monsters, candlelight, [STYLE PREFIX]` |
| `codex_chronicle` | 编年史 | `ancient scroll stand with bronze rollers and weathered parchment in a vaulted archive, [STYLE PREFIX]` |
| `codex_cat_soot` | 黑猫煤球 | `small black cat with a grey brow tuft sitting on a crate, golden eyes, dark crypt background, [STYLE PREFIX]` |


**已产出（成图内嵌，160×120）：**

| 深渊之门 | 信标立方体 | 灰石堡 | 道廷圣徽 |
|---|---|---|---|
| ![深渊之门](../public/assets/story/codex_abyss_gate.png) | ![信标](../public/assets/story/codex_beacon_cube.png) | ![灰石堡](../public/assets/story/codex_wardens_keep.png) | ![圣徽](../public/assets/story/codex_synod_eye.png) |

| 档案碎片 | 净化骑士团 | 钢铁守望者 | 冰霜大巫妖 |
|---|---|---|---|
| ![碎片](../public/assets/story/codex_fragments.png) | ![净化骑士团](../public/assets/story/codex_purifiers.png) | ![守望者](../public/assets/story/codex_warden_boss.png) | ![大巫妖](../public/assets/story/codex_archlich_boss.png) |

| 绯红霸主 | 生物图鉴 | 编年史 | 黑猫煤球 |
|---|---|---|---|
| ![霸主](../public/assets/story/codex_overlord_boss.png) | ![图鉴](../public/assets/story/codex_bestiary_page.png) | ![编年史](../public/assets/story/codex_chronicle.png) | ![煤球](../public/assets/story/codex_cat_soot.png) |

---

## 6. Steam 商店素材（2x 规格，由 `cg_prologue_ashen` / `cg_ending_abyss` 等构图变体）

| 素材 | 尺寸 | 构图要求 |
|---|---|---|
| Library Hero（无字） | 3840×1240 | 宽幅铁墓全景，左侧 35% 暗部留空给 Logo |
| Library Logo | 透明 PNG，宽 ≥1280 | IRONCRYPT 金属像素字，青铜描边 |
| Main Capsule | 1232×706 | 三分法中景偏右：灰烬+黑猫背影面向裂隙；拱门与信标光在中景偏高；左 35% 暗部放 Logo |
| Header Capsule | 920×430 | Main 构图的横向裁切版 |
| Small Capsule | 462×174 | 聚焦信标立方体与猫/剑剪影，确保小尺寸可读 |
| Vertical Capsule | 748×896 | 竖构图：上方黑曜石拱门+信标光，下方灰烬与猫剪影，底部留标题区 |
| Library Capsule | 600×900 | 竖版游戏封面：同上，文字避让 |
| 实机截图 | ≥5 张 1920×1080 | 战斗/弹幕、Boss 战、圣所升级、剧情对话、图鉴 |

**Prompt 变体**：在 `cg_ending_abyss` / `cg_prologue_ashen` 基础上加 `wide cinematic banner composition, large dark negative space on the left side for logo, no text, key art quality, [STYLE PREFIX]`；Negative 追加 `text, logo, letters`。

---

## 7. 生成与验收流程（给 Blackcat / work1）

1. 创建 `scripts/sd/manifest.json`（字段：key、kind、size、seed、steps、sampler、model、modelLicense、hash、status、rejected_reason）与 `scripts/sd/postprocess.py`（按 §1 规则）；底模必须来自商用摸底白名单（严禁 anythingV45）。
2. 批量出图顺序：P0 主线 CG（14 张里 10 张 P0）+ P0 立绘 4 张 → 跑 StoryOverlay 实机验证 → P1 结局 CG 4 张 + 英雄/NPC 立绘 → Codex 12 张 → Steam 2x 素材。
3. 每张至少 3 个 seed 候选，选优入 `public/assets/story/`，落选放 `_rejected/`，不覆盖历史。
4. QA 清单：无错字/水印/多余肢体；主体清晰；主色在铁墓色板范围内（无霓虹紫）；立绘有 1px 深色描边；CG 在 320×180/480×270 下像素颗粒均匀；Steam 素材满足安全区（Logo 不压主体、无文字）。
5. 交付时在 `docs/STORY_ART_STATUS.md`（或 manifest）登记完成度与实机截图，交 bigger 做构图/融合评审。
