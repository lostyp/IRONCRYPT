#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
IRONCRYPT — Volume 1..3 Story CG & Portrait SD generator (M3 v2 pipeline).

Strictly adheres to the bigger-approved IRONCRYPT visual pipeline:
- Base checkpoint: v1-5-pruned-emaonly (CreativeML OpenRAIL-M, lora=null)
- Sampler: Euler a, steps=26, cfg=7
- CG: 768x432 -> postprocess.process_cg (480x270, 54-colour cold iron-blue
  cel palette + Bayer8 strength 18) -> public/assets/story/<key>.png
- Portrait: 512x512 -> postprocess.process_portrait (128x128, Mode A solid
  #171d29 square frame, NO keying / NO flood-fill) -> public/assets/story/<key>.png
- Full provenance upserted into scripts/sd/manifest.json.

Usage:
    python3 scripts/sd/gen_m3_cg.py --batch vol1-batch1
    python3 scripts/sd/gen_m3_cg.py --only cg_act01_open,portrait_rin --candidates 2
    python3 scripts/sd/gen_m3_cg.py --only portrait_rin --seed portrait_rin=123456
    python3 scripts/sd/gen_m3_cg.py --sheet /tmp/vol1_batch1_sheet.png
"""

from __future__ import annotations

import argparse
import base64
import hashlib
import io
import json
import os
import sys
import time
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
SD_DIR = Path(__file__).resolve().parent
OUT_DIR = ROOT / "public" / "assets" / "story"
MANIFEST_PATH = SD_DIR / "manifest.json"
RAW_DIR = Path("/tmp/ironcrypt_sd_raw_vol1_batch1")
CAND_DIR = Path("/tmp/ironcrypt_sd_cand_vol1_batch1")

sys.path.insert(0, str(SD_DIR))
import postprocess  # noqa: E402

SD_API = os.environ.get("SD_API_URL", "http://192.168.1.101:7860")
REQUIRED_MODEL = "v1-5-pruned-emaonly"
MODEL_LICENSE = "CreativeML OpenRAIL-M"

CG_STYLE_SUFFIX = (
    "dark fantasy rpg illustration, cel shading, crisp clean black outlines, "
    "bold color contrast, deep cold slate-blue shadows, muted bronze accents, no text"
)

CG_NEG_BASE = (
    "sepia, yellowed, vintage oil painting, warm brown wash, watercolor, "
    "neon, cyberpunk, purple glow, magenta neon, photorealistic, photo, 3d render, "
    "blurry, text, letters, words, watermark, logo, signature, extra limbs, "
    "deformed hands, low contrast, oversaturated, top-down, tilemap, ui, map, frame, border, split panel"
)

PORTRAIT_STYLE_SUFFIX = (
    "dark fantasy rpg avatar portrait, crisp clean black outlines, cel shading, "
    "bold color contrast, deep cold slate-blue shadows, centered with headroom above head, no text"
)

PORTRAIT_NEG_BASE = (
    "(white background:1.5), (light background:1.5), (bright background:1.5), "
    "(grey background:1.4), (blue background:1.3), (cyan background:1.3), sky, "
    "sepia, yellowed, vintage oil painting, watercolor, neon, cyberpunk, purple glow, "
    "photorealistic, 3d render, blurry, text, letters, watermark, logo, signature, "
    "deformed face, cropped head, cut off top of head, busy background, scenery, room, "
    "landscape, frame, border, multiple people, full body"
)


# ---------------------------------------------------------------------------
# Volume 1 Batch 1 (Act 01-10: 13 new CGs + 2 new portraits = 15 assets)
# Subject-first concise SD 1.5 prompts (<70 tokens) so key motifs stay in chunk 1.
# ---------------------------------------------------------------------------

ASSETS: list[dict] = [
    # --- 13 Volume 1 CGs ---
    {
        "key": "cg_act01_open",
        "batch": "vol1-batch1",
        "kind": "cg",
        "seed": 3018920,
        "label": "Act 01 open · 雨夜圣所港与铁墓巨门",
        "prompt": (
            "back view of a lone hooded traveler in a dark rain-soaked cloak and a small black cat "
            "sitting beside him on a wet dark stone cliff path in falling rain at night, "
            "looking toward a (colossal ancient iron crypt gate:1.35) carved into a dark mountain across a misty ravine, "
            "a tiny warm amber watchfire burning on a distant peak, dark night, "
            f"{CG_STYLE_SUFFIX}"
        ),
        "negative": CG_NEG_BASE + ", bushes, autumn leaves, red leaves, trees, forest, daytime, bright sky",
    },
    {
        "key": "cg_act02_open",
        "batch": "vol1-batch1",
        "kind": "cg",
        "seed": 5021002,
        "label": "Act 02 open · 守墓者长廊五百长剑",
        "prompt": (
            "interior of a grand dark gothic underground stone crypt gallery hall in one-point perspective, "
            "many medieval iron longswords planted upright into the stone steps along both sides of a long aisle, "
            "empty silent hall with tall stone pillars receding into deep shadow, warm amber wall torches, drifting ash, "
            f"{CG_STYLE_SUFFIX}"
        ),
        "negative": CG_NEG_BASE + ", flat lay, pattern, texture, collage, close-up, daylight, white doorway, sun, outdoors, person, knight",
    },
    {
        "key": "cg_act03_open",
        "batch": "vol1-batch1",
        "kind": "cg",
        "seed": 5031003,
        "label": "Act 03 open · 无名者墓穴与油灯",
        "prompt": (
            "interior of a dark underground gothic stone crypt graveyard inside a huge dark cavern, "
            "rows of weathered ancient blank grey stone tombstones standing in cold slate-blue mist, "
            "a glowing warm amber brass oil lantern resting on dark flagstones in the foreground lighting a blank headstone, "
            "vaulted dark cave ceiling, pitch black shadows, "
            f"{CG_STYLE_SUFFIX}"
        ),
        "negative": CG_NEG_BASE + ", sky, clouds, blue sky, daylight, grass, trees, forest, outdoors, sun, green, pebbles, white border, person",
    },
    {
        "key": "cg_act04_open",
        "batch": "vol1-batch1",
        "kind": "cg",
        "seed": 104420264,
        "label": "Act 04 open · 雪地焦黑废墟与净袍旗",
        "prompt": (
            "2d dark fantasy rpg illustration, crisp clean black outlines, cel shading, bold color contrast, "
            "deep cold slate-blue shadows, dark iron-blue stone and steel, muted bronze accents, detailed composition, no text, "
            "burned medieval northern village ruins buried in fresh pale snow at cold twilight, "
            "charred black timber beams and collapsed stone chimneys, falling snow, "
            "a tall tattered white knight banner bearing a muted crimson sun emblem planted upright in the snowy foreground, "
            "scorched black earth streaks in the snow, cold pale cyan sky and faint dying orange embers"
        ),
        "negative": CG_NEG_BASE + ", person, people, sunny, summer, green grass",
    },
    {
        "key": "cg_act04_close",
        "batch": "vol1-batch1",
        "kind": "cg",
        "seed": 5049005,
        "label": "Act 04 close · 撕碎通缉令与道廷火漆",
        "prompt": (
            "high angle view of an ancient medieval parchment decree scroll torn cleanly in two halves "
            "lying on dark snow-dusted stone flagstones, a cracked crimson red wax seal emblem resting on the torn parchment, "
            "a dark iron dagger lying beside the torn scroll in the snow, cold blue winter twilight shadows, "
            f"{CG_STYLE_SUFFIX}"
        ),
        "negative": CG_NEG_BASE + ", extreme macro, pile of rocks, fabric, cloth, readable text, English letters, numbers, hand, person",
    },
    {
        "key": "cg_act05_open",
        "batch": "vol1-batch1",
        "kind": "cg",
        "seed": 5051006,
        "label": "Act 05 open · 道廷前哨符文囚笼与净化旗",
        "prompt": (
            "dark underground gothic stone dungeon hall lit by vivid warm amber burning fire braziers, "
            "heavy black iron hanging prisoner cages suspended from chains with faint glowing blue runes, "
            "tall red and white medieval war banners hanging from dark stone pillars, "
            "rich dark blue shadows and glowing orange embers, colored 2d game cg, "
            f"{CG_STYLE_SUFFIX}"
        ),
        "negative": CG_NEG_BASE + ", engraving, etching, woodcut, monochrome, black and white, crosshatching, ink sketch, white border, snow, daylight, sky",
    },
    {
        "key": "cg_act06_open",
        "batch": "vol1-batch1",
        "kind": "cg",
        "seed": 3068926,
        "label": "Act 06 open · 反锁营门与五百空盔甲",
        "prompt": (
            "massive dark iron-bound medieval fortress gate locked shut with (thick rusted iron chains and padlock:1.35), "
            "inside the shadowy gothic stone hall beyond stand (rows of empty hollow steel knight plate armors:1.4) "
            "in silent formation, drifting grey ash, dim cold blue shafts of light and dark shadows, "
            f"{CG_STYLE_SUFFIX}"
        ),
        "negative": CG_NEG_BASE + ", bright white sky, daylight, sunny, outdoors, living people, faces",
    },
    {
        "key": "cg_act06_close",
        "batch": "vol1-batch1",
        "kind": "cg",
        "seed": 5069008,
        "label": "Act 06 close · 未冷的五百骑士誓约石板",
        "prompt": (
            "wide view inside a dark underground gothic stone memorial hall, "
            "a tall ancient dark obsidian stone monolith monument standing in the center of the hall, "
            "soft warm amber golden runes glowing faintly across the dark stone stele, "
            "battered empty iron knight helmets and shields resting on the stone steps at its base, cold slate-blue shadows, "
            f"{CG_STYLE_SUFFIX}"
        ),
        "negative": CG_NEG_BASE + ", close-up, pattern, texture, mosaic, pebbles, trees, forest, outdoors, daylight, white sky, English text",
    },
    {
        "key": "cg_act07_open",
        "batch": "vol1-batch1",
        "kind": "cg",
        "seed": 3078928,
        "label": "Act 07 open · 血誓回廊与祭台青铜徽记",
        "prompt": (
            "dark underground gothic stone corridor in central perspective, "
            "(two glowing dark crimson blood channels carved into the dark stone floor:1.4) "
            "flowing straight forward to a carved stone altar holding a (glowing weathered bronze knight crest medallion:1.35), "
            "tall dark pillars, dim torchlight, ominous shadows, "
            f"{CG_STYLE_SUFFIX}"
        ),
        "negative": CG_NEG_BASE + ", bright window, stained glass, daylight, sunny, white light, person, gore",
    },
    {
        "key": "cg_act08_open",
        "batch": "vol1-batch1",
        "kind": "cg",
        "seed": 5081010,
        "label": "Act 08 open · 达里安抱盾镇守封印门",
        "prompt": (
            "dark fantasy character illustration inside a dark underground gothic stone crypt chamber, "
            "a hulking solo armored medieval knight in battered dark iron and bronze plate armor with closed steel helmet, "
            "holding a massive iron tower shield across his body standing guard before a colossal obsidian crypt gate etched with glowing cyan runes, "
            "dark shadow tendrils and faint crimson glow creeping on his left pauldron, dark vaulted stone background, "
            f"{CG_STYLE_SUFFIX}"
        ),
        "negative": CG_NEG_BASE + ", blue sky, bright sky, grass, outdoors, daytime, white background, two knights, towers, unhelmeted face",
    },
    {
        "key": "cg_act09_close",
        "batch": "vol1-batch1",
        "kind": "cg",
        "seed": 5099011,
        "label": "Act 09 close · 达里安半跪交出徽记",
        "prompt": (
            "medium shot dark fantasy character illustration inside a dark stone crypt throne hall, "
            "a battle-worn armored medieval knight in cracked dark iron and bronze plate armor with closed steel helmet "
            "kneeling on one knee before a massive dark stone seal gate, "
            "holding out a small glowing warm amber bronze medallion in his open gauntleted hand, "
            "withered grey roots on the stone gate behind him, dim cold blue shadows and warm golden glow on the medallion, "
            f"{CG_STYLE_SUFFIX}"
        ),
        "negative": CG_NEG_BASE + ", unhelmeted, face, teeth, smiling, crown, big nose, blue sky, outdoors, daylight, tiny distant figure, empty room",
    },
    {
        "key": "cg_act10_open",
        "batch": "vol1-batch1",
        "kind": "cg",
        "seed": 3108931,
        "label": "Act 10 open · 内殿地缝冰蓝光与霜纹",
        "prompt": (
            "interior of a dark gothic stone temple hall, a (wide jagged crack splitting open the dark stone floor and stone steps:1.45) "
            "pouring vivid (glowing ice-blue cyan light:1.4) upward out of the floor fissure, "
            "white-blue frost crystals creeping up dark slate flagstones and carved stone pillars, dark vaulted ceiling, "
            f"{CG_STYLE_SUFFIX}"
        ),
        "negative": CG_NEG_BASE + ", underwater, ocean, sea cave, bright blue sky, sunlight, warm fire, lava",
    },
    {
        "key": "cg_act10_close",
        "batch": "vol1-batch1",
        "kind": "cg",
        "seed": 5109013,
        "label": "Act 10 close · 霜窟入口开启与熄灭之灯",
        "prompt": (
            "dark underground gothic crypt cavern opening into a grand frozen stone staircase covered in glowing cyan ice "
            "descending downward into a deep pitch-black abyss filled with cold blue mist, "
            "in the lower right foreground resting on a frosted stone step sits a weathered antique bronze lantern "
            "with its flame extinguished and a faint pale wisp of smoke rising, high contrast dark navy shadows and cyan rim light, "
            f"{CG_STYLE_SUFFIX}"
        ),
        "negative": CG_NEG_BASE + ", white wash, grey sketch, pale fog, outdoor mountain, sky, white clouds, sunny, warm orange fire, person",
    },
    # --- 2 Volume 1 Portraits (Mode A 128x128 #171d29 square frame) ---
    {
        "key": "portrait_rin",
        "batch": "vol1-batch1",
        "kind": "portrait",
        "seed": 4018933,
        "label": "Portrait · 净袍百夫长·凛",
        "prompt": (
            "dark studio head and shoulders portrait on (solid pitch black background:1.55), "
            "stern dark fantasy inquisitor knight centurion wearing a (pale silver-grey hooded cowl and cloth face mask:1.3) "
            "covering nose and mouth over dark iron and muted bronze shoulder armor, "
            "piercing cold pale blue eyes visible above the veil, tiny crimson clasp at collar, "
            f"{PORTRAIT_STYLE_SUFFIX}"
        ),
        "negative": PORTRAIT_NEG_BASE + ", smiling, bare mouth, uncovered face, helmet visor",
    },
    {
        "key": "portrait_lampwright",
        "batch": "vol1-batch1",
        "kind": "portrait",
        "seed": 6021015,
        "label": "Portrait · 寒潮执灯人",
        "prompt": (
            "ancient weathered bearded crypt lantern keeper in a tattered dark navy-slate hooded cloak dusted with pale frost, "
            "solemn old face shadowed under deep hood with pale glowing cyan eyes, "
            "holding a small antique bronze lantern glowing faintly ice-blue near his shoulder, "
            "half-body rpg character portrait, solid dark navy-black background, no background objects, "
            f"{PORTRAIT_STYLE_SUFFIX}"
        ),
        "negative": PORTRAIT_NEG_BASE + ", logo, badge, emblem, circle, ring, icon, silhouette, young, smiling, warm orange glow",
    },
]


def _api_get(path: str) -> dict:
    with urllib.request.urlopen(f"{SD_API}{path}", timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _api_post(path: str, payload: dict) -> dict:
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        f"{SD_API}{path}",
        data=data,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=180) as resp:
        return json.loads(resp.read().decode("utf-8"))


def ensure_model() -> str:
    opts = _api_get("/sdapi/v1/options")
    cur = opts.get("sd_model_checkpoint", "")
    if REQUIRED_MODEL in cur:
        return cur
    print(f"[SD] Switching checkpoint from {cur!r} to {REQUIRED_MODEL}...")
    models = _api_get("/sdapi/v1/sd-models")
    target = None
    for m in models:
        if REQUIRED_MODEL in m.get("title", "") or REQUIRED_MODEL in m.get("model_name", ""):
            target = m["title"]
            break
    if not target:
        raise RuntimeError(f"Required model {REQUIRED_MODEL!r} not found on SD server!")
    _api_post("/sdapi/v1/options", {"sd_model_checkpoint": target})
    return target


def sha256_16(path: Path) -> str:
    h = hashlib.sha256(path.read_bytes()).hexdigest()
    return h[:16]


def render_sd_and_process(item: dict, seed: int) -> tuple[Image.Image, int, dict, float]:
    kind = item["kind"]
    if kind == "cg":
        raw_w, raw_h = 768, 432
        out_size = (480, 270)
    elif kind == "portrait":
        raw_w, raw_h = 512, 512
        out_size = 128
    else:
        raise ValueError(f"Unsupported kind: {kind}")

    payload = {
        "prompt": item["prompt"],
        "negative_prompt": item["negative"],
        "sampler_name": "Euler a",
        "steps": 26,
        "cfg_scale": 7,
        "width": raw_w,
        "height": raw_h,
        "seed": seed,
        "batch_size": 1,
        "n_iter": 1,
    }
    t0 = time.time()
    res = _api_post("/sdapi/v1/txt2img", payload)
    dt = time.time() - t0
    raw_bytes = base64.b64decode(res["images"][0])
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    (RAW_DIR / f"{item['key']}_raw_s{seed}.png").write_bytes(raw_bytes)

    raw_img = Image.open(io.BytesIO(raw_bytes))
    if kind == "cg":
        processed, stats = postprocess.process_cg(raw_img, out_size=out_size, bayer_strength=18.0)
    else:
        processed, stats = postprocess.process_portrait(raw_img, out_size=out_size)
    info = json.loads(res.get("info", "{}"))
    used_seed = int(info.get("seed", seed))
    return processed, used_seed, stats, dt


def generate_one(item: dict, seed_override: int | None = None) -> dict:
    key = item["key"]
    kind = item["kind"]
    seed = seed_override if seed_override is not None else item["seed"]
    processed, used_seed, stats, dt = render_sd_and_process(item, seed)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    out_path = OUT_DIR / f"{key}.png"
    processed.save(out_path, format="PNG", optimize=True)

    manifest_kind = "cg" if kind == "cg" else "portrait-frame"
    out_size_str = "480x270" if kind == "cg" else "128x128"
    raw_size_str = "768x432" if kind == "cg" else "512x512"
    digest = sha256_16(out_path)
    print(f"[OK] {key:22s} ({manifest_kind:14s}) seed={used_seed} {dt:.1f}s -> {out_path.name} [{digest}] {stats}")

    return {
        "key": key,
        "kind": manifest_kind,
        "version": "v3-vol1-batch1",
        "batch": item["batch"],
        "file": f"/assets/story/{key}.png",
        "outputSize": out_size_str,
        "rawSize": raw_size_str,
        "model": REQUIRED_MODEL,
        "modelLicense": MODEL_LICENSE,
        "lora": None,
        "seed": used_seed,
        "sampler": "Euler a",
        "steps": 26,
        "cfg": 7,
        "sha256_16": digest,
        "status": "vol1-batch1-pending-review",
    }


def generate_candidates(targets: list[dict], count: int, seed_map: dict[str, int]) -> None:
    CAND_DIR.mkdir(parents=True, exist_ok=True)
    for item in targets:
        key = item["key"]
        base_seed = seed_map.get(key, item["seed"])
        imgs = []
        seeds = []
        for idx in range(count):
            s = base_seed + idx * 7919
            im, used_s, stats, dt = render_sd_and_process(item, s)
            p = CAND_DIR / f"{key}_c{idx}_s{used_s}.png"
            im.save(p, format="PNG", optimize=True)
            imgs.append(im)
            seeds.append(used_s)
            print(f"[CAND] {key:22s} c{idx} seed={used_s} {dt:.1f}s -> {p.name}")
        # Build per-asset strip for easy side-by-side comparison
        w, h = imgs[0].size
        scale = 2 if item["kind"] == "portrait" else 1
        dw, dh = w * scale, h * scale
        pad = 12
        cap = 22
        strip = Image.new("RGB", (count * dw + (count + 1) * pad, dh + cap + pad * 2), (15, 20, 32))
        draw = ImageDraw.Draw(strip)
        for idx, (im, s) in enumerate(zip(imgs, seeds)):
            x = pad + idx * (dw + pad)
            y = pad
            vis = im.resize((dw, dh), Image.Resampling.NEAREST) if scale > 1 else im
            strip.paste(vis, (x, y))
            draw.rectangle([x - 1, y - 1, x + dw, y + dh], outline=(201, 151, 98))
            draw.text((x + 4, y + dh + 4), f"{key} c{idx} seed={s}", fill=(220, 232, 245))
        strip.save(CAND_DIR / f"strip_{key}.png", format="PNG", optimize=True)


def upsert_manifest(entries: list[dict]) -> None:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    by_key = {a["key"]: i for i, a in enumerate(manifest["assets"])}
    for e in entries:
        if e["key"] in by_key:
            manifest["assets"][by_key[e["key"]]] = e
        else:
            by_key[e["key"]] = len(manifest["assets"])
            manifest["assets"].append(e)
    manifest["updated"] = "2026-12-19-vol1-batch1"
    MANIFEST_PATH.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"[MANIFEST] Updated {MANIFEST_PATH} ({len(manifest['assets'])} total assets)")


def build_contact_sheet(sheet_path: Path, keys: list[str] | None = None) -> None:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    seed_by_key = {a["key"]: a.get("seed", "?") for a in manifest["assets"]}

    items = [a for a in ASSETS if keys is None or a["key"] in keys]
    cgs = [a for a in items if a["kind"] == "cg"]
    pts = [a for a in items if a["kind"] == "portrait"]

    cols = 3
    pad = 16
    cap_h = 26
    cg_w, cg_h = 480, 270
    cg_rows = (len(cgs) + cols - 1) // cols if cgs else 0

    pt_block_h = (256 + cap_h + pad) if pts else 0
    total_w = cols * cg_w + (cols + 1) * pad
    total_h = pad + cg_rows * (cg_h + cap_h + pad) + pt_block_h + pad

    canvas = Image.new("RGB", (total_w, total_h), (15, 20, 32))
    draw = ImageDraw.Draw(canvas)

    for idx, a in enumerate(cgs):
        r, c = divmod(idx, cols)
        x = pad + c * (cg_w + pad)
        y = pad + r * (cg_h + cap_h + pad)
        p = OUT_DIR / f"{a['key']}.png"
        if p.exists():
            im = Image.open(p).convert("RGB")
            canvas.paste(im, (x, y))
        draw.rectangle([x - 1, y - 1, x + cg_w, y + cg_h], outline=(90, 62, 40))
        draw.text((x + 4, y + cg_h + 6), f"{a['key']} (seed {seed_by_key.get(a['key'], a['seed'])})", fill=(210, 222, 238))

    if pts:
        base_y = pad + cg_rows * (cg_h + cap_h + pad) + 8
        for idx, a in enumerate(pts):
            x = pad + idx * (256 + pad * 2)
            p = OUT_DIR / f"{a['key']}.png"
            if p.exists():
                im = Image.open(p).convert("RGB").resize((256, 256), Image.Resampling.NEAREST)
                canvas.paste(im, (x, base_y))
            draw.rectangle([x - 1, base_y - 1, x + 256, base_y + 256], outline=(201, 151, 98))
            draw.text((x + 4, base_y + 256 + 6), f"{a['key']} (seed {seed_by_key.get(a['key'], a['seed'])})", fill=(245, 198, 92))

    sheet_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(sheet_path, format="PNG", optimize=True)
    print(f"[SHEET] Saved contact sheet -> {sheet_path} ({total_w}x{total_h})")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--batch", default="vol1-batch1", help="Batch name to generate")
    parser.add_argument("--only", default="", help="Comma-separated keys to generate")
    parser.add_argument("--seed", action="append", default=[], help="Override seed as key=SEED")
    parser.add_argument("--candidates", type=int, default=0, help="If >0, generate N candidates per asset into /tmp")
    parser.add_argument("--sheet", default="", help="Write contact sheet PNG to path")
    parser.add_argument("--sheet-only", action="store_true", help="Only build contact sheet")
    args = parser.parse_args()

    seed_map: dict[str, int] = {}
    for pair in args.seed:
        k, v = pair.split("=", 1)
        seed_map[k.strip()] = int(v.strip())

    only_set = {k.strip() for k in args.only.split(",") if k.strip()} if args.only else None

    if not args.sheet_only:
        model = ensure_model()
        print(f"[SD] Active checkpoint: {model}")
        targets = [
            a for a in ASSETS
            if (only_set is not None and a["key"] in only_set)
            or (only_set is None and a["batch"] == args.batch)
        ]
        if not targets:
            raise SystemExit("No matching assets selected.")
        if args.candidates > 0:
            generate_candidates(targets, args.candidates, seed_map)
        else:
            entries = []
            for a in targets:
                entries.append(generate_one(a, seed_override=seed_map.get(a["key"])))
            upsert_manifest(entries)

    if args.sheet:
        build_contact_sheet(Path(args.sheet), list(only_set) if only_set else None)


if __name__ == "__main__":
    main()
