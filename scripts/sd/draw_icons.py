#!/usr/bin/env python3
"""Programmatic 32x32 pixel icons (2x nearest -> 64x64) for geometric objects.

Palette locked to IRONCRYPT iron-tomb colours; #171d29 background; 1px
#120c08 subject outline on the grid + outermost 1px #120c08 frame at 64x64.
"""
import os, sys
from PIL import Image, ImageDraw
import numpy as np

BG = (0x17, 0x1d, 0x29)
OL = (0x12, 0x0c, 0x08)
COL = {
    'iron0': (0x0f, 0x14, 0x20), 'iron1': (0x17, 0x1d, 0x29), 'iron2': (0x28, 0x33, 0x47),
    'steel': (0x4b, 0x5b, 0x73), 'steel1': (0x8d, 0xa0, 0xb8), 'ice': (0xb9, 0xc7, 0xd8),
    'pale': (0xe0, 0xf2, 0xfe), 'cyan': (0x38, 0xbd, 0xf8), 'frost0': (0x0e, 0x74, 0x90),
    'bronze0': (0x2b, 0x1d, 0x13), 'bronze1': (0x5a, 0x3e, 0x28), 'bronze2': (0xc9, 0x97, 0x62),
    'goldpale': (0xe8, 0xbf, 0x94), 'amber0': (0xb4, 0x53, 0x09), 'amber': (0xf5, 0x9e, 0x0b),
    'yellow': (0xfd, 0xe0, 0x47), 'cream': (0xfe, 0xf3, 0xc7),
    'crimson0': (0x88, 0x13, 0x37), 'crimson': (0xf4, 0x3f, 0x5e), 'rose': (0xfb, 0x71, 0x85),
}

def new_grid():
    return Image.new('RGB', (32, 32), BG)

def finish(g: Image.Image, out_path: str):
    a = np.asarray(g).copy()
    subj = np.any(a != np.array(BG, dtype=np.uint8), axis=2)
    edge = np.zeros_like(subj)
    edge[1:, :] |= subj[:-1, :]
    edge[:-1, :] |= subj[1:, :]
    edge[:, 1:] |= subj[:, :-1]
    edge[:, :-1] |= subj[:, 1:]
    edge &= ~subj
    a[edge] = OL
    big = Image.fromarray(a, 'RGB').resize((64, 64), Image.Resampling.NEAREST)
    o = np.asarray(big).copy()
    o[0, :] = OL; o[-1, :] = OL; o[:, 0] = OL; o[:, -1] = OL
    img = Image.fromarray(o, 'RGB')
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    img.save(out_path)
    return img

def icon_shield_gate(out):
    g = new_grid(); d = ImageDraw.Draw(g)
    # shield outer bronze rim (heater/tower shape)
    outer = [(8, 5), (23, 5), (23, 15), (21, 20), (16, 26), (11, 20), (9, 15)]
    d.polygon(outer, fill=COL['bronze2'])
    inner = [(10, 7), (21, 7), (21, 15), (19, 19), (16, 23), (13, 19), (11, 15)]
    d.polygon(inner, fill=COL['steel'])
    # inner dark panel
    panel = [(12, 9), (19, 9), (19, 15), (17, 18), (16, 19), (15, 18), (13, 15)]
    d.polygon(panel, fill=COL['iron2'])
    # cyan emblem diamond
    d.polygon([(16, 10), (19, 14), (16, 18), (13, 14)], fill=COL['cyan'])
    d.polygon([(16, 12), (17, 14), (16, 16), (15, 14)], fill=COL['pale'])
    # bronze studs on rim
    for p in [(9, 6), (22, 6), (10, 16), (21, 16)]:
        d.point(p, fill=COL['goldpale'])
    # energy barrier arcs on the right (ice-blue)
    for x, y0, y1 in [(25, 8, 13), (27, 10, 17), (25, 16, 20)]:
        d.line([(x, y0), (x, y1)], fill=COL['cyan'])
    d.point((26, 9), fill=COL['pale']); d.point((28, 14), fill=COL['pale'])
    # deflected red projectile + sparks (top right)
    d.rectangle((22, 3, 23, 4), fill=COL['crimson'])
    d.point((21, 2), fill=COL['rose']); d.point((24, 5), fill=COL['rose'])
    return finish(g, out)

def icon_carapace_crown(out):
    g = new_grid(); d = ImageDraw.Draw(g)
    # thick spiked crown body (steel-blue) — solid, heavy, not hollow
    spikes = [
        [(14, 4), (18, 4), (19, 16), (13, 16)],  # center spike
        [(9, 7), (12, 6), (14, 17), (9, 17)],    # left inner
        [(20, 6), (23, 7), (23, 17), (18, 17)],  # right inner
        [(5, 11), (8, 10), (10, 18), (5, 18)],   # outer left
        [(24, 10), (27, 11), (27, 18), (22, 18)],# outer right
    ]
    for sp in spikes:
        d.polygon(sp, fill=COL['steel'])
    # left light highlights on spikes
    for sp in spikes:
        x0, y0 = sp[0]; x1, y1 = sp[1]
        d.line([(x0 + 1, y0 + 2), (x0 + 1, 15)], fill=COL['steel1'])
    # crown base band (bronze) with thick top/bottom rims
    d.rectangle((4, 17, 27, 24), fill=COL['bronze1'])
    d.rectangle((4, 17, 27, 18), fill=COL['bronze2'])
    d.rectangle((4, 23, 27, 24), fill=COL['bronze2'])
    d.line([(5, 19), (26, 19)], fill=COL['bronze0'])
    # rivets
    for x in (6, 10, 14, 18, 22, 26):
        d.point((x, 21), fill=COL['goldpale'])
    # cyan gem in center of band
    d.polygon([(16, 18), (19, 21), (16, 24), (13, 21)], fill=COL['cyan'])
    d.polygon([(16, 20), (17, 21), (16, 22), (15, 21)], fill=COL['pale'])
    # carapace plate ridges
    d.line([(7, 20), (11, 22)], fill=COL['bronze2']); d.line([(25, 20), (21, 22)], fill=COL['bronze2'])
    return finish(g, out)

def icon_winters_verdict(out):
    g = new_grid(); d = ImageDraw.Draw(g)
    # upright icy sword — blade tip at top, serrated ice crystals, bronze guard
    # blade
    blade = [(16, 3), (19, 7), (20, 14), (19, 17), (13, 17), (12, 14), (13, 7)]
    d.polygon(blade, fill=COL['cyan'])
    inner = [(16, 5), (18, 8), (18, 14), (17, 16), (15, 16), (14, 14), (14, 8)]
    d.polygon(inner, fill=COL['pale'])
    # center ridge highlight
    d.line([(16, 4), (16, 16)], fill=COL['pale'])
    # serrated ice shards on edges
    for x, y, pts in [
        (11, 9, [(11, 8), (14, 10), (11, 11)]),
        (21, 9, [(21, 8), (18, 10), (21, 11)]),
        (11, 13, [(10, 12), (13, 14), (11, 15)]),
        (21, 13, [(22, 12), (19, 14), (21, 15)]),
    ]:
        d.polygon(pts, fill=COL['cyan'] if x < 16 else COL['cyan'])
    # crossguard bronze
    d.rectangle((8, 17, 24, 19), fill=COL['bronze2'])
    d.line([(9, 17), (23, 17)], fill=COL['goldpale'])
    d.point((8, 18), fill=COL['bronze2']); d.point((24, 18), fill=COL['bronze2'])
    # grip + pommel
    d.rectangle((15, 20, 17, 26), fill=COL['bronze1'])
    d.line([(16, 21), (16, 25)], fill=COL['bronze0'])
    d.rectangle((14, 27, 18, 28), fill=COL['bronze2'])
    # snowflake sparkles
    for p in [(8, 6), (9, 5), (8, 7), (24, 6), (25, 7), (23, 5), (6, 22), (26, 23)]:
        d.point(p, fill=COL['ice'])
    d.point((16, 10), fill=COL['cream'])
    return finish(g, out)

def icon_eclipse_idol(out):
    g = new_grid(); d = ImageDraw.Draw(g)
    cx, cy = 16, 16
    # golden corona ring
    d.ellipse((cx - 11, cy - 11, cx + 11, cy + 11), fill=COL['amber'])
    d.ellipse((cx - 10, cy - 10, cx + 10, cy + 10), fill=COL['yellow'])
    # dark eclipse disc
    d.ellipse((cx - 8, cy - 8, cx + 8, cy + 8), fill=COL['iron0'])
    # solar crescent (left-upper)
    d.ellipse((cx - 6, cy - 6, cx + 2, cy + 6), fill=COL['amber'])
    d.ellipse((cx - 2, cy - 5, cx + 4, cy + 5), fill=COL['iron0'])
    d.ellipse((cx - 5, cy - 4, cx - 2, cy + 2), fill=COL['yellow'])
    # obsidian idol diamond in center
    d.polygon([(cx, cy - 2), (cx + 2, cy), (cx, cy + 2), (cx - 2, cy)], fill=COL['crimson'])
    d.point((cx, cy), fill=COL['cream'])
    # corona spikes / rays
    for dx, dy in [(0, -12), (0, 12), (-12, 0), (12, 0), (-8, -8), (8, -8), (-8, 8), (8, 8)]:
        d.point((cx + dx, cy + dy), fill=COL['yellow'])
    # three floating spirit embers (top / bottom corners)
    for p in [(7, 6), (25, 6), (25, 25)]:
        d.point(p, fill=COL['amber']); d.point((p[0], p[1] + 1), fill=COL['crimson'])
    return finish(g, out)

if __name__ == '__main__':
    root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    if len(sys.argv) > 1:
        outdir = sys.argv[1]
    else:
        outdir = os.path.join(root, 'public', 'assets', 'icons')
    outdir = os.path.abspath(outdir)
    icon_shield_gate(os.path.join(outdir, 'perks', 'perk_shield_gate.png'))
    icon_carapace_crown(os.path.join(outdir, 'relics', 'relic_carapace_crown.png'))
    icon_winters_verdict(os.path.join(outdir, 'relics', 'relic_winters_verdict.png'))
    icon_eclipse_idol(os.path.join(outdir, 'relics', 'relic_eclipse_idol.png'))
    print('drawn to', outdir)
