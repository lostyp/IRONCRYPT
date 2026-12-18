#!/usr/bin/env python3
"""IRONCRYPT — 32x32 grid pixel icon pipeline (2x nearest -> 64x64).

Spec (bigger): crop 12px white/raw frame, isolate subject, scale to fit
26x26, center in 32x32 #171d29 canvas (>=3px breathing margin), quantize to
the iron-tomb palette, add 1px #120c08 subject outline on the grid, upscale
2x nearest-neighbor to 64x64, and add the outermost 1px #120c08 frame.
"""
from __future__ import annotations
import sys, os
from collections import deque
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
import postprocess as pp

BG = np.array([0x17, 0x1d, 0x29], dtype=np.float32)
OUTLINE = np.array([0x12, 0x0c, 0x08], dtype=np.float32)
PAL = np.vstack([pp.palette_array('cg'), np.array([[0x17, 0x1d, 0x29], [0x12, 0x0c, 0x08]], dtype=np.float32)])
GRID = 32
BOX = 26  # subject max size on grid -> >=3px margin around


def _bg_mask(a: np.ndarray) -> np.ndarray:
    """Border flood-fill background mask on an RGB float array."""
    h, w, _ = a.shape
    ring = np.concatenate([a[:2].reshape(-1, 3), a[-2:].reshape(-1, 3),
                           a[:, :2].reshape(-1, 3), a[:, -2:].reshape(-1, 3)])
    bg = np.median(ring, axis=0)
    dist = np.sqrt(((a - bg) ** 2).sum(-1))
    mask = np.zeros((h, w), dtype=bool)
    dq = deque()
    for y in range(h):
        for x in range(w):
            if (y in (0, h - 1) or x in (0, w - 1)) and dist[y, x] < 70:
                mask[y, x] = True
                dq.append((y, x))
    while dq:
        y, x = dq.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and not mask[ny, nx]:
                if dist[ny, nx] < 78 or (np.abs(a[ny, nx] - a[y, x]).max() < 24 and dist[ny, nx] < 125):
                    mask[ny, nx] = True
                    dq.append((ny, nx))
    if mask.mean() > 0.92 or mask.mean() < 0.03:
        mask[:] = dist < 42
    return mask


def iconize(raw_path: str, out_path: str) -> Image.Image:
    raw = Image.open(raw_path).convert('RGB')
    w, h = raw.size
    trim = max(4, min(12, min(w, h) // 32))
    raw = raw.crop((trim, trim, w - trim, h - trim))
    det = np.asarray(raw.resize((64, 64), Image.Resampling.BOX)).astype(np.float32)
    mask = _bg_mask(det)
    subj = ~mask
    ys, xs = np.where(subj)
    if len(xs) == 0:
        bbox = (0, 0, raw.width, raw.height)
    else:
        # map detection bbox back to raw coords, with tiny safety margin
        sx, sy = raw.width / 64.0, raw.height / 64.0
        x0, x1 = max(0, int(xs.min() * sx) - 2), min(raw.width, int((xs.max() + 1) * sx) + 2)
        y0, y1 = max(0, int(ys.min() * sy) - 2), min(raw.height, int((ys.max() + 1) * sy) + 2)
        bbox = (x0, y0, x1, y1)
    crop = raw.crop(bbox)
    cw, ch = crop.size
    scale = BOX / max(cw, ch)
    nw, nh = max(1, min(BOX, round(cw * scale))), max(1, min(BOX, round(ch * scale)))
    small = crop.resize((nw, nh), Image.Resampling.BOX)
    arr = np.asarray(small).astype(np.float32)
    # Normalize leftover dark/background pixels close to raw bg and quantize
    q = pp.quantize(arr, PAL, bayer=False)
    # place centered on 32x32 grid canvas
    canvas = np.tile(BG.astype(np.uint8), (GRID, GRID, 1))
    ox, oy = (GRID - nw) // 2, (GRID - nh) // 2
    canvas[oy:oy + nh, ox:ox + nw] = q.astype(np.uint8)
    subj = np.any(canvas != BG.astype(np.uint8), axis=2)
    # 1px subject outline on grid
    edge = np.zeros_like(subj)
    edge[1:, :] |= subj[:-1, :]
    edge[:-1, :] |= subj[1:, :]
    edge[:, 1:] |= subj[:, :-1]
    edge[:, :-1] |= subj[:, 1:]
    edge &= ~subj
    canvas[edge] = OUTLINE.astype(np.uint8)
    big = Image.fromarray(canvas, 'RGB').resize((64, 64), Image.Resampling.NEAREST)
    out = np.asarray(big).copy()
    out[0, :] = OUTLINE; out[-1, :] = OUTLINE; out[:, 0] = OUTLINE; out[:, -1] = OUTLINE
    img = Image.fromarray(out, 'RGB')
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    img.save(out_path)
    return img


if __name__ == '__main__':
    if len(sys.argv) != 3:
        print('usage: iconize.py RAW.png OUT64.png')
        sys.exit(2)
    iconize(sys.argv[1], sys.argv[2])
    print('saved', sys.argv[2])
