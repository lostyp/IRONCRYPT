#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
IRONCRYPT — SD art postprocess pipeline (iron-tomb palette hard lock).

Kinds
-----
portrait_*  chroma-key background removal (pure numpy/PIL flood key; rembg is
            used opportunistically only if already importable — it is NEVER a
            hard dependency) -> nearest-neighbor downsample to 96/128 px ->
            32-48 colour iron-tomb quantization -> 1 px #120c08 outer outline
            -> transparent PNG.
cg_*        box downsample to 320x180 / 480x270 -> 48-64 colour quantization
            with 8x8 Bayer ordered dithering -> lossless PNG.
codex_*     box downsample to 160x120 -> radial vignette -> 24-32 colour
            quantization -> lossless PNG.

The palette is anchored on the IRONCRYPT iron-tomb colour system
(docs/STORYBOARD_AND_SD_PROMPTS.md §1 + src/index.css): warm bronze/wood/iron
frame #5a3e28/#c99762/#2b1d13, deep iron grey #121318/#1c1d24, amber gold
#f59e0b/#fde047, frost cyan #38bdf8, crimson #f43f5e — plus engineered
interpolation ramps. No purple/neon families exist in the palette by
construction, so quantization always snaps back to the iron-tomb look.

CLI
---
    python3 postprocess.py IN.png OUT.png --kind portrait [--size 128]
    python3 postprocess.py IN.png OUT.png --kind cg [--size 480x270]
    python3 postprocess.py IN.png OUT.png --kind codex
    python3 postprocess.py --selftest
"""

from __future__ import annotations

import argparse
import sys
from collections import deque

import numpy as np
from PIL import Image, ImageFilter

# ---------------------------------------------------------------------------
# Iron-tomb palette
# ---------------------------------------------------------------------------

#: Hard anchor colours — cold iron-blue greys are the primary neutrals,
#: bronze is kept for local metal / UI frames, amber/frost/crimson are accents.
ANCHOR_COLORS = [
    "#0f1420", "#171d29", "#283347", "#4b5b73", "#8da0b8",  # cold deep iron-blue grey
    "#2b1d13", "#5a3e28", "#c99762",                        # bronze / wood / UI frame (local)
    "#f59e0b", "#fde047",                                  # amber gold
    "#38bdf8",                                             # frost cyan
    "#f43f5e",                                             # crimson
]

#: Full master ramps (never used directly; per-kind palettes are derived).
RAMPS = {
    # cold deep iron-blue grey — dominant neutral: stone walls, shadows, steel, night
    "cold": ["#080c14", "#0f1420", "#171d29", "#1f2939", "#283347", "#33445c",
             "#4b5b73", "#63758f", "#7b8ea8", "#8da0b8", "#b9c7d8", "#dfe7f0"],
    # warm bronze / wood / iron frame — local metal and UI frame only
    "bronze": ["#160e08", "#2b1d13", "#3a2916", "#5a3e28", "#6b4a2a", "#916338",
               "#a3723f", "#b5814a", "#c99762", "#d9aa77", "#e8bf94"],
    # amber gold — torchlight, beacons, gilded runes
    "amber": ["#3d2803", "#6b4a05", "#9a6d08", "#b45309", "#d97706", "#f59e0b",
              "#fbbf24", "#fde047", "#fef3c7"],
    # frost cyan — frozen depths, abyss beacons, cold rim light
    "frost": ["#082f49", "#0c4a6e", "#075985", "#0e7490", "#0891b2", "#38bdf8",
              "#7dd3fc", "#bae6fd"],
    # deep crimson — abyss, overlords, blood accents
    "crimson": ["#4c0519", "#881337", "#be123c", "#e11d48", "#f43f5e", "#fb7185",
                "#fda4af"],
    # warm neutral stone — kept minimal (small local masonry / leather touches)
    "stone": ["#221d16", "#3b342a", "#5a5142", "#908571"],
    # ash grey — snow, smoke, grey hair
    "ash": ["#1f2025", "#42434d", "#6e717e", "#a1a4b0", "#d6d8e0"],
    # warm flesh/tan — skin, fur, parchment
    "flesh": ["#6e5138", "#a68863", "#c9ab85", "#d9bc9a"],
}

OUTLINE_RGB = (0x12, 0x0C, 0x08)  # 1px character rim, task-mandated
FRAME_BG_HEX = "#171d29"         # solid iron-blue avatar frame background (mode A)


def _hex(c: str) -> tuple:
    c = c.lstrip("#")
    return (int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16))


def _take(ramp: list, k: int) -> list:
    """Evenly spaced (floor-indexed) subset of a ramp, endpoints included."""
    if k <= 1:
        return [ramp[0]]
    n = len(ramp)
    if k >= n:
        return list(ramp)
    return [ramp[(i * (n - 1)) // (k - 1)] for i in range(k)]


# CG: 48-64 colours, all ramps, anchors force-included.
_CG_TAKE = {"cold": 12, "bronze": 7, "amber": 8, "frost": 8, "crimson": 6,
            "stone": 4, "ash": 4, "flesh": 3}
CG_PALETTE = [c for _name, _k in _CG_TAKE.items() for c in _take(RAMPS[_name], _k)]
CG_PALETTE.extend(ANCHOR_COLORS)
_seen_cg = set()
CG_PALETTE = [c for c in CG_PALETTE if not (c in _seen_cg or _seen_cg.add(c))]

# Portrait: 32-48 colours — thinned ramps unioned with the 9 hard anchors so
# sprites always carry the exact game UI colours.
_PORTRAIT_TAKE = {"cold": 8, "bronze": 4, "amber": 5, "frost": 4, "crimson": 3,
                  "stone": 1, "ash": 1, "flesh": 2}
PORTRAIT_PALETTE = _dedup = []
for _name, _k in _PORTRAIT_TAKE.items():
    PORTRAIT_PALETTE.extend(_take(RAMPS[_name], _k))
PORTRAIT_PALETTE.extend(ANCHOR_COLORS)
_seen = set()
PORTRAIT_PALETTE = [c for c in PORTRAIT_PALETTE
                    if not (c in _seen or _seen.add(c))]

# Codex: 24-32 colours, hand-picked to keep every family + core anchors.
CODEX_PALETTE = [
    "#0b101b", "#0f1420", "#171d29", "#283347", "#4b5b73", "#8da0b8", "#c7d3e1",  # cold iron-blue
    "#2b1d13", "#5a3e28", "#c99762",                                         # bronze local
    "#b45309", "#f59e0b", "#fde047",                                         # amber
    "#0e7490", "#38bdf8", "#bae6fd",                                         # frost
    "#881337", "#f43f5e", "#fda4af",                                         # crimson
    "#5a5142", "#a89b83",                                                    # stone minimal
    "#6e717e", "#d6d8e0",                                                    # ash
    "#a68863",                                                               # flesh
]

# Portraits: drop the light pink/crimson tokens (they were borrowed for skin
# highlights and produced pink patches on noses/brows) and add warm beige skin
# highlight steps instead.
PORTRAIT_PALETTE = [c for c in PORTRAIT_PALETTE if c not in ("#fda4af", "#fb7185", "#fef3c7")]
for _skin in ("#c9ab85", "#e3c8a6", "#f3dfc4"):
    if _skin not in PORTRAIT_PALETTE:
        PORTRAIT_PALETTE.append(_skin)

# The 1px character rim (#120c08) is painted after quantization; include its colour in the palettes so palette-only QA holds for outline pixels too.
for _pal in (PORTRAIT_PALETTE, CG_PALETTE):
    if "#120c08" not in _pal:
        _pal.append("#120c08")

PALETTES = {"portrait": PORTRAIT_PALETTE, "cg": CG_PALETTE, "codex": CODEX_PALETTE}
assert 48 <= len(CG_PALETTE) <= 64, len(CG_PALETTE)
assert 32 <= len(PORTRAIT_PALETTE) <= 48, len(PORTRAIT_PALETTE)
assert 24 <= len(CODEX_PALETTE) <= 32, len(CODEX_PALETTE)
for _a in ANCHOR_COLORS:
    assert _a in PORTRAIT_PALETTE and _a in CG_PALETTE, _a


def palette_array(kind: str) -> np.ndarray:
    """Palette for a kind as float32 (P,3)."""
    return np.array([_hex(c) for c in PALETTES[kind]], dtype=np.float32)


def palette_distance(rgb: np.ndarray, kind: str) -> np.ndarray:
    """Per-pixel euclidean distance to the nearest palette colour (analysis)."""
    pal = palette_array(kind).astype(np.float32)
    a = rgb.astype(np.float32)
    best = None
    for p in pal:
        d = np.sqrt(((a - p) ** 2).sum(-1))
        best = d if best is None else np.minimum(best, d)
    return best


# ---------------------------------------------------------------------------
# Quantization (palette snap) with optional Bayer ordered dithering
# ---------------------------------------------------------------------------

BAYER8 = np.array([
    [0, 32, 8, 40, 2, 34, 10, 42],
    [48, 16, 56, 24, 50, 18, 58, 26],
    [12, 44, 4, 36, 14, 46, 6, 38],
    [60, 28, 52, 20, 62, 30, 54, 22],
    [3, 35, 11, 43, 1, 33, 9, 41],
    [51, 19, 59, 27, 49, 17, 57, 25],
    [15, 47, 7, 39, 13, 45, 5, 37],
    [63, 31, 55, 23, 61, 29, 53, 21],
], dtype=np.float32) / 64.0


def quantize(arr: np.ndarray, pal: np.ndarray,
             bayer: bool = False, strength: float = 44.0) -> np.ndarray:
    """Snap HxWx3 float array to the palette; optional 8x8 Bayer dithering."""
    h, w, _ = arr.shape
    if bayer:
        t = np.tile(BAYER8, (h // 8 + 2, w // 8 + 2))[:h, :w] - 0.5
        arr = arr + t[..., None] * strength
    arr = arr.astype(np.float32)
    best_d = None
    idx = None
    for i in range(pal.shape[0]):
        e = ((arr - pal[i]) ** 2).sum(-1)
        if best_d is None:
            best_d, idx = e, np.zeros(e.shape, np.int32)
        else:
            m = e < best_d
            best_d[m] = e[m]
            idx[m] = i
    return pal[idx]


# ---------------------------------------------------------------------------
# Chroma-key background removal (pure numpy BFS flood key — no rembg needed)
# ---------------------------------------------------------------------------

def chroma_key(img: Image, tol: float = 34.0, local_tol: float = 15.0,
               cap: float = 118.0, border: int = 3,
               min_blob: int = 150, fill_holes_below: int = 220) -> tuple:
    """Remove a solid/gradient background.

    Region-growing flood fill seeded from the image border: a neighbour joins
    the background when it is close to the border-median colour (cap) AND
    close to the pixel it grew from (local_tol), which follows smooth
    gradients without leaking into distinctly-coloured subjects. A 2px box
    blur is applied to the analysis copy first so per-pixel noise cannot
    percolate the fill through an edge; the returned colours come from the
    original pixels.

    Returns (RGBA image, stats dict).
    """
    base = np.asarray(img.convert("RGB")).astype(np.float32)
    blurred = np.asarray(
        img.convert("RGB").filter(ImageFilter.BoxBlur(2))
    ).astype(np.float32)
    rgb = blurred
    h, w, _ = rgb.shape
    ring = np.concatenate([
        rgb[:border, :].reshape(-1, 3), rgb[-border:, :].reshape(-1, 3),
        rgb[:, :border].reshape(-1, 3), rgb[:, -border:].reshape(-1, 3)])
    bg = np.median(ring, axis=0)
    dist_bg = np.sqrt(((rgb - bg) ** 2).sum(-1))

    bgmask = np.zeros((h, w), dtype=bool)
    dq = deque()
    seeds = (
        [(y, x) for y in range(border) for x in range(w)]
        + [(y, x) for y in range(h - border, h) for x in range(w)]
        + [(y, x) for y in range(h) for x in range(border)]
        + [(y, x) for y in range(h) for x in range(w - border, w)]
    )
    for y, x in seeds:
        if dist_bg[y, x] < tol:
            bgmask[y, x] = True
            dq.append((y, x))

    while dq:
        y, x = dq.popleft()
        c = rgb[y, x]
        if y > 0 and not bgmask[y - 1, x]:
            q = rgb[y - 1, x]
            if dist_bg[y - 1, x] < cap and abs(q - c).max() < local_tol:
                bgmask[y - 1, x] = True
                dq.append((y - 1, x))
        if y < h - 1 and not bgmask[y + 1, x]:
            q = rgb[y + 1, x]
            if dist_bg[y + 1, x] < cap and abs(q - c).max() < local_tol:
                bgmask[y + 1, x] = True
                dq.append((y + 1, x))
        if x > 0 and not bgmask[y, x - 1]:
            q = rgb[y, x - 1]
            if dist_bg[y, x - 1] < cap and abs(q - c).max() < local_tol:
                bgmask[y, x - 1] = True
                dq.append((y, x - 1))
        if x < w - 1 and not bgmask[y, x + 1]:
            q = rgb[y, x + 1]
            if dist_bg[y, x + 1] < cap and abs(q - c).max() < local_tol:
                bgmask[y, x + 1] = True
                dq.append((y, x + 1))

    alpha = (~bgmask).astype(np.uint8) * 255

    # Drop small floating opaque specks (SD dust), keep real components.
    keep = _filter_components(alpha > 0, min_area=min_blob, keep_largest=True)
    alpha = keep.astype(np.uint8) * 255

    # Fill tiny enclosed transparent holes (anti-aliasing artefacts).
    holes = _filter_components(alpha == 0, min_area=fill_holes_below,
                               keep_largest=False, invert_select=True)
    alpha = np.where(holes, np.uint8(255), alpha)

    out = np.dstack([base.astype(np.uint8), alpha])
    stats = {
        "bg_removed_frac": float(bgmask.mean()),
        "subject_frac": float((alpha > 0).mean()),
        "bg_color": [round(v, 1) for v in bg.tolist()],
    }
    return Image.fromarray(out, "RGBA"), stats


def _filter_components(mask: np.ndarray, min_area: int, keep_largest: bool,
                       invert_select: bool = False) -> np.ndarray:
    """Connected components on a bool mask (4-neighbourhood).

    keep_largest: keep the largest component plus any component >= min_area.
    invert_select: return the *complement* selection (used for hole filling —
    keep holes smaller than min_area, i.e. mark them for filling).
    """
    h, w = mask.shape
    visited = np.zeros_like(mask, dtype=bool)
    out = np.zeros_like(mask, dtype=bool)
    sizes = []
    comps = []
    for sy in range(h):
        for sx in range(w):
            if mask[sy, sx] and not visited[sy, sx]:
                dq = deque([(sy, sx)])
                visited[sy, sx] = True
                pix = [(sy, sx)]
                while dq:
                    y, x = dq.popleft()
                    if y > 0 and mask[y - 1, x] and not visited[y - 1, x]:
                        visited[y - 1, x] = True
                        dq.append((y - 1, x))
                        pix.append((y - 1, x))
                    if y < h - 1 and mask[y + 1, x] and not visited[y + 1, x]:
                        visited[y + 1, x] = True
                        dq.append((y + 1, x))
                        pix.append((y + 1, x))
                    if x > 0 and mask[y, x - 1] and not visited[y, x - 1]:
                        visited[y, x - 1] = True
                        dq.append((y, x - 1))
                        pix.append((y, x - 1))
                    if x < w - 1 and mask[y, x + 1] and not visited[y, x + 1]:
                        visited[y, x + 1] = True
                        dq.append((y, x + 1))
                        pix.append((y, x + 1))
                comps.append(pix)
                sizes.append(len(pix))
    if not comps:
        return out
    largest = max(range(len(comps)), key=lambda i: sizes[i])
    for i, pix in enumerate(comps):
        if invert_select:
            # small enclosed regions -> select them (caller fills them)
            if sizes[i] < min_area:
                for y, x in pix:
                    out[y, x] = True
        else:
            if i == largest or sizes[i] >= min_area:
                for y, x in pix:
                    out[y, x] = True
    return out


def _try_remove_bg_rembg(img: Image) -> Image | None:
    """Opportunistic rembg — only if already installed; never required."""
    try:
        from rembg import remove  # type: ignore
    except Exception:
        return None
    try:
        return remove(img)
    except Exception:
        return None


# ---------------------------------------------------------------------------
# Kind pipelines
# ---------------------------------------------------------------------------

def _crop_to_content(rgba: Image, margin_frac: float = 0.06) -> Image:
    a = np.asarray(rgba)
    ys, xs = np.where(a[..., 3] > 0)
    if len(ys) == 0:
        return rgba
    y0, y1 = ys.min(), ys.max()
    x0, x1 = xs.min(), xs.max()
    my = max(1, int((y1 - y0) * margin_frac))
    mx = max(1, int((x1 - x0) * margin_frac))
    y0 = max(0, y0 - my)
    y1 = min(a.shape[0] - 1, y1 + my)
    x0 = max(0, x0 - mx)
    x1 = min(a.shape[1] - 1, x1 + mx)
    return rgba.crop((x0, y0, x1 + 1, y1 + 1))


def process_portrait(img: Image, out_size: int = 128, **_) -> tuple:
    """Mode A (bigger-approved): solid cold iron-blue #171d29 square avatar frame.

    v3: NO keying / NO flood-fill erase on portraits (the earlier border-key
    ate helmet highlights). Only trim SD's tiny white frame, center-resize to
    128×128 and snap to the cold iron-tomb palette — a flat dark navy-slate
    SD background naturally quantizes to #171d29.
    """
    size = int(out_size)
    im = img.convert("RGB")
    w0, h0 = im.size
    trim = min(6, max(0, min(w0, h0) // 40))
    if trim:
        im = im.crop((trim, trim, w0 - trim, h0 - trim))
    w, h = im.size
    if w != h:
        side = max(w, h)
        canvas = Image.new("RGB", (side, side), _hex(FRAME_BG_HEX))
        canvas.paste(im, ((side - w) // 2, (side - h) // 2))
        im = canvas
    im = im.resize((size, size), Image.Resampling.BOX)
    arr = np.asarray(im).astype(np.float32)
    pal = palette_array("portrait")
    q = quantize(arr, pal, bayer=False).astype(np.float32)
    # Unify dark studio-background pixels toward the cold #171d29 frame colour
    # (colour grade only — no keying/erasing, subject pixels are never removed).
    lum = q.max(axis=2)
    dark = lum < 72
    bg_rgb = np.array(_hex(FRAME_BG_HEX), dtype=np.float32)
    q[dark] = q[dark] * 0.2 + bg_rgb * 0.8
    q = quantize(q, pal, bayer=False)
    return Image.fromarray(q.astype(np.uint8), "RGB"), {"mode": "frame", "bg": FRAME_BG_HEX, "keyed": False}


def _add_outline(arr: np.ndarray) -> np.ndarray:
    """Set transparent pixels that touch an opaque 4-neighbour to #120c08."""
    alpha = arr[..., 3] > 0
    h, w = alpha.shape
    edge = np.zeros_like(alpha)
    edge[1:, :] |= alpha[:-1, :]
    edge[:-1, :] |= alpha[1:, :]
    edge[:, 1:] |= alpha[:, :-1]
    edge[:, :-1] |= alpha[:, 1:]
    edge &= ~alpha
    r, g, b = OUTLINE_RGB
    arr[edge, 0] = r
    arr[edge, 1] = g
    arr[edge, 2] = b
    arr[edge, 3] = 255
    return arr


def process_cg(img: Image, out_size: tuple = (480, 270),
               bayer_strength: float = 18.0) -> tuple:
    """Box downsample -> 48-64 colour Bayer-dithered palette snap (RGB)."""
    im = img.convert("RGB").resize(out_size, Image.Resampling.BOX)
    arr = np.asarray(im).astype(np.float32)
    pal = palette_array("cg")
    q = quantize(arr, pal, bayer=True, strength=bayer_strength)
    return Image.fromarray(q.astype(np.uint8), "RGB"), {"dither": "bayer8"}


def process_codex(img: Image, out_size: tuple = (160, 120),
                  vignette: float = 0.38) -> tuple:
    """Box downsample -> vignette -> 24-32 colour palette snap (RGB)."""
    im = img.convert("RGB").resize(out_size, Image.Resampling.BOX)
    arr = np.asarray(im).astype(np.float32)
    h, w, _ = arr.shape
    yy, xx = np.mgrid[0:h, 0:w]
    r = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2)
    factor = np.clip(1.0 - vignette * (r ** 2) / 2.0, 0.4, 1.0)
    arr = arr * factor[..., None]
    pal = palette_array("codex")
    q = quantize(arr, pal, bayer=False)
    return Image.fromarray(q.astype(np.uint8), "RGB"), {"vignette": vignette}


def process(img: Image, kind: str, out_size=None, **kw) -> tuple:
    """Dispatch on kind. Returns (PIL image, stats dict)."""
    if kind == "portrait":
        size = out_size or 128
        return process_portrait(img, out_size=int(size), **kw)
    if kind == "cg":
        size = out_size or (480, 270)
        if isinstance(size, int):
            size = (size, size * 9 // 16)
        return process_cg(img, out_size=tuple(size), **kw)
    if kind == "codex":
        size = out_size or (160, 120)
        return process_codex(img, out_size=tuple(size), **kw)
    raise ValueError(f"unknown kind: {kind}")


# ---------------------------------------------------------------------------
# Selftest (synthetic inputs — no SD service required)
# ---------------------------------------------------------------------------

def _selftest() -> int:
    rng = np.random.default_rng(7)
    yy, xx = np.mgrid[0:512, 0:512]
    # portrait synthetic: cold slate bg + warm bronze/amber subject
    bg = np.empty((512, 512, 3), dtype=np.float32)
    bg[..., 0], bg[..., 1], bg[..., 2] = 0x17, 0x1d, 0x29
    bg += rng.normal(0, 2.0, bg.shape)
    cat = (((xx - 256) / 90.0) ** 2 + ((yy - 300) / 120.0) ** 2) < 1.0
    sub = np.zeros_like(bg)
    sub[..., 0], sub[..., 1], sub[..., 2] = 0x5a, 0x3e, 0x28
    sub[cat & (yy < 220), :] = [0xc9, 0x97, 0x62]
    eyes = (((xx - 226) / 12) ** 2 + ((yy - 260) / 8) ** 2 < 1) | \
           (((xx - 286) / 12) ** 2 + ((yy - 260) / 8) ** 2 < 1)
    sub[eyes] = [0xf5, 0x9e, 0x0b]
    synth = np.where(cat[..., None], sub, bg) + rng.normal(0, 2.0, (512, 512, 3))
    im = Image.fromarray(np.clip(synth, 0, 255).astype(np.uint8), "RGB")

    p, st = process_portrait(im, out_size=128)
    pa = np.asarray(p)
    pal_rgb = palette_array("portrait").astype(np.uint8)
    pal_set = {tuple(c) for c in pal_rgb}
    used = np.unique(pa.reshape(-1, 3), axis=0)
    pal_ok = all(tuple(c) in pal_set for c in used)
    frame_ok = p.size == (128, 128) and p.mode == "RGB" and st.get("mode") == "frame"
    bg_ok = tuple(pa[2, 2]) in {(0x17, 0x1d, 0x29), (0x0f, 0x14, 0x20)} or tuple(pa[2, 2]) == tuple(pal_rgb[0])
    print(f"[selftest] portrait  size={p.size} frame={frame_ok} bg={tuple(int(v) for v in pa[2, 2])} palette_only={pal_ok}")
    assert frame_ok and pal_ok and bg_ok

    cgim = Image.fromarray(np.clip(
        (synth * 0.7 + rng.normal(0, 8, synth.shape) + 40), 0, 255
    ).astype(np.uint8), "RGB")
    c, _ = process_cg(cgim, out_size=(480, 270))
    ca = np.asarray(c)
    cg_pal = {tuple(x) for x in palette_array("cg").astype(np.uint8)}
    cg_ok = c.size == (480, 270) and \
        all(tuple(px) in cg_pal for px in np.unique(ca.reshape(-1, 3), axis=0))
    print(f"[selftest] cg        size={c.size} palette_only={cg_ok}")
    assert cg_ok

    cx, _ = process_codex(Image.new("RGB", (512, 384), (176, 172, 160)))
    cxa = np.asarray(cx).astype(float)
    h, w, _ = cxa.shape
    corner = cxa[:8, :8].mean()
    center = cxa[h // 2 - 4:h // 2 + 4, w // 2 - 4:w // 2 + 4].mean()
    cx_pal = {tuple(x) for x in palette_array("codex").astype(np.uint8)}
    cx_ok = cx.size == (160, 120) and corner < center and \
        all(tuple(px) in cx_pal for px in np.unique(np.asarray(cx).reshape(-1, 3), axis=0))
    print(f"[selftest] codex     size={cx.size} vignette(corner<center)="
          f"{corner < center} palette_only={cx_ok}")
    assert cx_ok

    print("[selftest] ALL PASS")
    return 0

# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------

def _parse_size(s: str):
    if "x" in str(s):
        a, b = str(s).lower().split("x")
        return (int(a), int(b))
    return int(s)


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[1])
    ap.add_argument("input", nargs="?", help="input image (SD raw output)")
    ap.add_argument("output", nargs="?", help="output image path")
    ap.add_argument("--kind", choices=["portrait", "cg", "codex"], default=None)
    ap.add_argument("--size", default=None,
                    help="portrait: 96|128 (default 128); cg: 320x180|480x270 "
                         "(default 480x270); codex: 160x120 (default)")
    ap.add_argument("--tol", type=float, default=34.0,
                    help="chroma-key tolerance vs border colour")
    ap.add_argument("--local-tol", type=float, default=15.0,
                    help="chroma-key gradient-following tolerance")
    ap.add_argument("--bayer-strength", type=float, default=44.0)
    ap.add_argument("--selftest", action="store_true")
    args = ap.parse_args(argv)

    if args.selftest:
        return _selftest()
    if not args.kind:
        ap.error("--kind is required (unless --selftest)")
    if not args.input or not args.output:
        ap.error("input and output are required (unless --selftest)")

    img = Image.open(args.input)
    size = _parse_size(args.size) if args.size else None
    kw = {}
    if args.kind == "portrait":
        kw = {"tol": args.tol, "local_tol": args.local_tol}
    if args.kind == "cg":
        kw = {"bayer_strength": args.bayer_strength}
    out, stats = process(img, args.kind, out_size=size, **kw)
    out.save(args.output, optimize=True)
    kindname = {"portrait": "PNG/RGBA", "cg": "PNG", "codex": "PNG"}
    print(f"[postprocess] {args.kind}: {args.input} -> {args.output} "
          f"{out.size} {kindname[args.kind]} stats={stats}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
