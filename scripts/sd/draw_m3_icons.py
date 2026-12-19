#!/usr/bin/env python3
"""M3-A icon batch (PIL pixel art, bigger-approved pipeline).

Outputs (all transparent background, 1px #120c08 silhouette outline):
  public/assets/icons/weapons/<id>.png   64x64   (32x32 grid, 2x nearest, 45deg diagonal)
  public/assets/icons/shrines/<id>.png   64x96   (32x48 grid)
  public/assets/icons/props/reforging_furnace.png 96x96 (48x48 grid)

Weapon / shrine ids follow docs/M3_CONTENT_DESIGN.md §2 and §3.
Palette locked to the iron-tomb set used by draw_icons.py / draw_m2_icons.py.
"""
import math
import os
import sys

from PIL import Image, ImageDraw
import numpy as np

OL = (0x12, 0x0c, 0x08)
C = {
    'iron0': (0x0f, 0x14, 0x20), 'iron2': (0x28, 0x33, 0x47),
    'steel': (0x4b, 0x5b, 0x73), 'steel1': (0x8d, 0xa0, 0xb8), 'ice': (0xb9, 0xc7, 0xd8),
    'pale': (0xe0, 0xf2, 0xfe), 'cyan': (0x38, 0xbd, 0xf8), 'frost0': (0x0e, 0x74, 0x90),
    'bronze0': (0x2b, 0x1d, 0x13), 'bronze1': (0x5a, 0x3e, 0x28), 'bronze2': (0xc9, 0x97, 0x62),
    'goldpale': (0xe8, 0xbf, 0x94), 'amber0': (0xb4, 0x53, 0x09), 'amber': (0xf5, 0x9e, 0x0b),
    'yellow': (0xfd, 0xe0, 0x47), 'cream': (0xfe, 0xf3, 0xc7),
    'crimson0': (0x88, 0x13, 0x37), 'crimson': (0xf4, 0x3f, 0x5e), 'rose': (0xfb, 0x71, 0x85),
    'green0': (0x16, 0x6b, 0x3f), 'green1': (0x22, 0xc5, 0x5e), 'green': (0x4a, 0xde, 0x80),
    'greenp': (0xbb, 0xf7, 0xd0), 'purple': (0x7c, 0x3a, 0xed), 'purple0': (0x3b, 0x17, 0x6b),
    'stone': (0x6b, 0x6f, 0x78), 'stone1': (0x9a, 0xa1, 0xac), 'stone0': (0x3a, 0x3d, 0x46),
    'obsidian': (0x1b, 0x14, 0x2a), 'obsidian1': (0x33, 0x27, 0x4d),
}


# ----------------------------------------------------------------- primitives
_SIZE = [32, 32]


def new_grid(w, h):
    _SIZE[0], _SIZE[1] = w, h
    return Image.new('RGBA', (w, h), (0, 0, 0, 0))


def P(d, pts, c):
    d.polygon(pts, fill=C[c])


def R(d, box, c):
    d.rectangle(box, fill=C[c])


def E(d, box, c):
    d.ellipse(box, fill=C[c])


def L(d, pts, c, w=1):
    d.line(pts, fill=C[c], width=w)


def dot(d, x, y, c):
    if 0 <= x < _SIZE[0] and 0 <= y < _SIZE[1]:
        d.point((x, y), fill=C[c])


def shaft(d, x0, y0, x1, y1, w, col, hi=None):
    """Thick diagonal rod from (x0,y0) to (x1,y1) with optional 1px highlight."""
    d.line([(x0, y0), (x1, y1)], fill=C[col], width=w)
    if hi:
        dx, dy = x1 - x0, y1 - y0
        n = max(abs(dx), abs(dy), 1)
        ox, oy = -dy / n, dx / n  # perpendicular unit-ish
        hx0, hy0 = x0 + ox * (w // 2) * 0.6, y0 + oy * (w // 2) * 0.6
        hx1, hy1 = x1 + ox * (w // 2) * 0.6, y1 + oy * (w // 2) * 0.6
        L(d, [(round(hx0), round(hy0)), (round(hx1), round(hy1))], hi)


def star(d, cx, cy, r, c, inner=2, points=4, rot=-90):
    pts = []
    for i in range(points * 2):
        a = math.radians(rot + i * 180.0 / points)
        rr = r if i % 2 == 0 else inner
        pts.append((round(cx + rr * math.cos(a)), round(cy + rr * math.sin(a))))
    P(d, pts, c)


def diamond(d, cx, cy, rx, ry, c):
    P(d, [(cx, cy - ry), (cx + rx, cy), (cx, cy + ry), (cx - rx, cy)], c)


def arc(d, box, a0, a1, c, w=1):
    d.arc(box, a0, a1, fill=C[c], width=w)


def bez(d, p0, ctrl, p1, col, w=2, steps=14):
    pts = []
    for i in range(steps + 1):
        t = i / steps
        x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * ctrl[0] + t ** 2 * p1[0]
        y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * ctrl[1] + t ** 2 * p1[1]
        pts.append((round(x), round(y)))
    d.line(pts, fill=C[col], width=w)


def finish(g, path, scale=2, margin=1, bottom_align=False):
    """Pad -> 1px #120c08 silhouette outline -> crop -> re-centre with margin -> upscale.

    Re-centring guarantees the same breathing margin on every icon and stops the
    outline from being clipped when a drawing touches the grid edge.
    """
    w, h = g.size
    a = np.zeros((h + 2, w + 2, 4), dtype=np.uint8)
    a[1:-1, 1:-1] = np.array(g)
    alpha = a[..., 3] > 0
    edge = np.zeros_like(alpha)
    edge[1:, :] |= alpha[:-1, :]
    edge[:-1, :] |= alpha[1:, :]
    edge[:, 1:] |= alpha[:, :-1]
    edge[:, :-1] |= alpha[:, 1:]
    edge &= ~alpha
    a[edge] = (*OL, 255)

    ys, xs = np.nonzero(a[..., 3] > 0)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    crop = Image.fromarray(a[y0:y1, x0:x1], 'RGBA')

    out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    cx = max(margin, (w - crop.width) // 2)
    cy = (h - margin - crop.height) if bottom_align else max(margin, (h - crop.height) // 2)
    out.paste(crop, (min(cx, w - crop.width), min(cy, h - crop.height)), crop)

    big = out.resize((w * scale, h * scale), Image.Resampling.NEAREST)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    big.save(path)
    return big


# ------------------------------------------------------------------- weapons
# All weapons are drawn along the 45deg lower-left -> upper-right axis.
def w_thunder_halberd(d):
    shaft(d, 6, 26, 21, 11, 2, 'bronze1', 'bronze2')
    # axe head
    P(d, [(21, 12), (27, 6), (29, 9), (26, 14), (23, 15)], 'steel')
    P(d, [(22, 12), (27, 8), (28, 10), (25, 13)], 'steel1')
    P(d, [(19, 10), (24, 5), (25, 7), (21, 12)], 'ice')
    # butt spike
    P(d, [(6, 26), (4, 28), (8, 28)], 'bronze2')
    # chain lightning
    L(d, [(26, 4), (22, 3), (25, 1)], 'cyan')
    L(d, [(28, 6), (30, 3)], 'cyan')
    dot(d, 20, 4, 'pale'); dot(d, 29, 2, 'yellow')
    dot(d, 13, 19, 'goldpale')


def w_cinderflask_launcher(d):
    shaft(d, 6, 26, 19, 13, 5, 'bronze1', 'bronze2')
    R(d, (17, 10, 24, 16), 'steel')
    R(d, (18, 11, 23, 14), 'steel1')
    R(d, (19, 9, 23, 11), 'bronze0')
    # glass flask payload
    E(d, (21, 3, 30, 12), 'green0')
    E(d, (22, 5, 29, 11), 'amber0')
    E(d, (23, 7, 28, 10), 'amber')
    R(d, (25, 2, 27, 5), 'bronze2')
    dot(d, 24, 8, 'yellow'); dot(d, 26, 9, 'cream')
    # grip + trigger
    R(d, (9, 18, 12, 24), 'bronze0')
    R(d, (10, 22, 14, 24), 'bronze2')
    # flame trail behind
    P(d, [(3, 29), (7, 24), (6, 29)], 'amber')
    P(d, [(4, 29), (6, 26), (6, 29)], 'yellow')
    dot(d, 30, 14, 'amber'); dot(d, 29, 17, 'yellow'); dot(d, 21, 17, 'goldpale')


def w_frost_nova_shard(d):
    # three ice shards on a dark hilt
    P(d, [(6, 28), (12, 22), (15, 25), (9, 30)], 'bronze2')
    P(d, [(13, 23), (22, 8), (25, 11), (16, 26)], 'frost0')
    P(d, [(14, 23), (22, 10), (23, 12), (16, 25)], 'cyan')
    P(d, [(19, 12), (28, 4), (30, 7), (21, 15)], 'pale')
    P(d, [(8, 22), (14, 12), (17, 15), (11, 25)], 'ice')
    L(d, [(16, 24), (23, 9)], 'pale')
    dot(d, 29, 3, 'cream'); dot(d, 26, 14, 'cyan'); dot(d, 6, 18, 'pale')


def w_ricochet_chakram(d):
    E(d, (9, 9, 23, 23), 'steel')
    E(d, (11, 11, 21, 21), 'iron2')
    E(d, (14, 14, 18, 18), 'steel1')
    for i in range(4):
        a = math.radians(45 + i * 90)
        x, y = round(16 + 9 * math.cos(a)), round(16 + 9 * math.sin(a))
        P(d, [(x - 3, y - 3), (x + 4, y + 4), (x + 4, y - 1)], 'steel1')
    # bounce trail
    L(d, [(4, 27), (8, 23), (5, 19), (10, 15)], 'amber')
    L(d, [(25, 6), (29, 9)], 'cyan')
    dot(d, 6, 14, 'yellow'); dot(d, 28, 25, 'cyan'); dot(d, 16, 16, 'pale')


def w_spirit_whistle(d):
    # bone whistle along diagonal
    shaft(d, 6, 27, 22, 11, 4, 'ice', 'pale')
    E(d, (4, 24, 10, 30), 'pale')
    E(d, (20, 8, 26, 14), 'pale')
    R(d, (15, 15, 18, 18), 'bronze2')
    R(d, (9, 21, 12, 24), 'bronze2')
    dot(d, 7, 27, 'iron0'); dot(d, 23, 11, 'iron0')
    # summoned wisp
    E(d, (24, 18, 30, 24), 'green0')
    E(d, (25, 19, 29, 23), 'green1')
    dot(d, 27, 20, 'greenp')
    L(d, [(22, 26), (25, 23)], 'green')
    dot(d, 20, 28, 'greenp'); dot(d, 29, 16, 'green')


def w_bloodletter_whip(d):
    # bronze handle
    shaft(d, 5, 28, 10, 23, 3, 'bronze2', 'goldpale')
    # coiled lash
    L(d, [(10, 22), (16, 18), (13, 12), (19, 9), (24, 12), (27, 8)], 'crimson0', 2)
    L(d, [(11, 21), (16, 17), (14, 12), (19, 10), (23, 12), (26, 9)], 'crimson')
    # barbed tip
    P(d, [(26, 8), (31, 4), (30, 9), (28, 11)], 'rose')
    # blood droplets
    dot(d, 14, 22, 'crimson'); dot(d, 20, 16, 'rose'); dot(d, 24, 18, 'crimson')
    dot(d, 9, 16, 'rose'); dot(d, 18, 5, 'crimson')


def w_gravity_censer(d):
    # chain
    for i, (x, y) in enumerate([(27, 3), (25, 6), (23, 9)]):
        E(d, (x - 1, y - 1, x + 1, y + 1), 'steel1' if i % 2 == 0 else 'steel')
    # bowl
    P(d, [(12, 13), (26, 13), (24, 22), (14, 22)], 'bronze1')
    P(d, [(13, 14), (25, 14), (23, 20), (15, 20)], 'bronze2')
    R(d, (11, 11, 27, 13), 'goldpale')
    # gravity vortex orb
    E(d, (13, 15, 25, 25), 'purple0')
    E(d, (15, 17, 23, 23), 'purple')
    E(d, (17, 18, 21, 22), 'pale')
    arc(d, (10, 12, 28, 28), 200, 340, 'cyan')
    dot(d, 9, 18, 'cyan'); dot(d, 29, 22, 'purple'); dot(d, 19, 26, 'pale')


def w_obsidian_fan(d):
    # three thin obsidian daggers fanned
    for ang, tipc in [(-58, 'cyan'), (-45, 'pale'), (-32, 'cyan')]:
        a = math.radians(ang)
        x0, y0 = 12, 24
        x1, y1 = round(x0 + 16 * math.cos(a)), round(y0 + 16 * math.sin(a))
        P(d, [(x0, y0), (x1, y1), (x1 + 2, y1 + 3), (x0 + 2, y0 + 2)], 'obsidian')
        P(d, [(x0, y0), (x1, y1), (x1 + 1, y1 + 2)], 'obsidian1')
        dot(d, x1, y1, tipc)
    R(d, (9, 23, 16, 27), 'bronze2')
    L(d, [(10, 24), (15, 24)], 'goldpale')
    dot(d, 22, 10, 'cyan'); dot(d, 26, 14, 'pale')


def w_echo_longbow(d):
    # bow limbs curve away from the diagonal axis; tips on the diagonal
    bez(d, (26, 5), (11, 10), (6, 25), 'steel', 3)
    bez(d, (26, 5), (13, 12), (6, 25), 'steel1', 1)
    # recurve tips
    P(d, [(26, 5), (29, 3), (27, 9)], 'bronze2')
    P(d, [(6, 25), (3, 28), (9, 26)], 'bronze2')
    # string
    L(d, [(26, 5), (6, 25)], 'pale')
    # arrow along the axis
    shaft(d, 10, 21, 24, 8, 1, 'ice')
    P(d, [(24, 8), (28, 5), (26, 11)], 'cyan')
    P(d, [(10, 21), (6, 21), (9, 25)], 'bronze1')
    # sound rings
    arc(d, (4, 5, 13, 16), 60, 140, 'cyan')
    arc(d, (20, 20, 30, 30), 240, 320, 'cyan')
    dot(d, 29, 16, 'pale'); dot(d, 4, 13, 'cyan')


def w_solar_thurible(d):
    for i, (x, y) in enumerate([(28, 4), (26, 7), (24, 10)]):
        E(d, (x - 1, y - 1, x + 1, y + 1), 'goldpale' if i % 2 == 0 else 'bronze2')
    # sun disc
    E(d, (9, 10, 25, 26), 'bronze1')
    E(d, (10, 11, 24, 25), 'amber0')
    E(d, (12, 13, 22, 23), 'amber')
    E(d, (14, 15, 20, 21), 'yellow')
    star(d, 17, 18, 3, 'cream', 1, 4)
    # rays
    for ang in range(0, 360, 45):
        a = math.radians(ang)
        L(d, [(round(17 + 8 * math.cos(a)), round(18 + 8 * math.sin(a))),
              (round(17 + 11 * math.cos(a)), round(18 + 11 * math.sin(a)))], 'yellow')
    # orbiting embers
    dot(d, 5, 15, 'amber'); dot(d, 27, 23, 'yellow'); dot(d, 8, 29, 'amber')


WEAPONS = {
    'thunder_halberd': w_thunder_halberd,
    'cinderflask_launcher': w_cinderflask_launcher,
    'frost_nova_shard': w_frost_nova_shard,
    'ricochet_chakram': w_ricochet_chakram,
    'spirit_whistle': w_spirit_whistle,
    'bloodletter_whip': w_bloodletter_whip,
    'gravity_censer': w_gravity_censer,
    'obsidian_fan': w_obsidian_fan,
    'echo_longbow': w_echo_longbow,
    'solar_thurible': w_solar_thurible,
}


# ------------------------------------------------------------------- shrines
# 32x48 grid -> 64x96. Stone statue on a plinth, one signature accent colour.
def plinth(d, y=39):
    P(d, [(4, y), (28, y), (26, 44), (6, 44)], 'stone0')
    P(d, [(5, y), (27, y), (26, y + 3), (6, y + 3)], 'stone')
    R(d, (6, 42, 26, 44), 'stone0')
    L(d, [(7, y + 1), (25, y + 1)], 'stone1')


def statue_body(d, top=13, bot=39):
    # shoulders
    P(d, [(16, top), (23, top + 4), (24, top + 8), (8, top + 8), (9, top + 4)], 'stone')
    # torso
    P(d, [(11, top + 7), (21, top + 7), (20, bot), (12, bot)], 'stone')
    # arms
    R(d, (7, top + 6, 10, bot - 6), 'stone')
    R(d, (22, top + 6, 25, bot - 6), 'stone')
    # highlights
    L(d, [(11, top + 5), (10, top + 8)], 'stone1')
    L(d, [(12, top + 9), (12, bot - 2)], 'stone1')
    L(d, [(8, top + 7), (8, bot - 8)], 'stone1')
    L(d, [(16, top + 1), (20, top + 4)], 'stone1')


def head(d, cx=16, cy=10, r=4, col='stone1'):
    E(d, (cx - r, cy - r, cx + r, cy + r), col)
    dot(d, cx - 1, cy - 1, 'stone0'); dot(d, cx + 1, cy - 1, 'stone0')


def s_war(d):
    plinth(d)
    statue_body(d)
    head(d, cy=9)
    # raised halberd
    shaft(d, 10, 36, 23, 8, 2, 'bronze1', 'bronze2')
    P(d, [(22, 10), (29, 4), (30, 8), (26, 14), (23, 14)], 'steel')
    P(d, [(23, 10), (29, 5), (29, 8), (26, 12)], 'steel1')
    P(d, [(19, 7), (25, 3), (26, 5), (21, 10)], 'ice')
    # belt + crimson banner
    R(d, (11, 26, 21, 28), 'bronze2')
    P(d, [(21, 28), (27, 30), (25, 38), (21, 36)], 'crimson0')
    P(d, [(22, 29), (26, 31), (24, 36), (22, 35)], 'crimson')
    dot(d, 30, 12, 'yellow'); dot(d, 27, 2, 'cyan')


def s_guard(d):
    plinth(d)
    statue_body(d)
    head(d)
    # tower shield
    P(d, [(9, 20), (22, 20), (22, 34), (15, 39), (9, 34)], 'steel')
    P(d, [(11, 22), (20, 22), (20, 33), (15, 37), (11, 33)], 'steel1')
    diamond(d, 15, 28, 3, 4, 'cyan')
    L(d, [(11, 26), (20, 26)], 'pale')
    arc(d, (5, 16, 27, 42), 300, 60, 'cyan')
    dot(d, 15, 28, 'pale'); dot(d, 25, 18, 'ice')


def s_venom(d):
    plinth(d)
    statue_body(d)
    # hood over the head
    P(d, [(16, 3), (24, 12), (23, 19), (9, 19), (8, 12)], 'stone0')
    P(d, [(16, 5), (22, 12), (21, 18), (11, 18), (10, 12)], 'green0')
    P(d, [(16, 7), (20, 12), (19, 16), (13, 16), (12, 12)], 'green1')
    dot(d, 14, 12, 'greenp'); dot(d, 18, 12, 'greenp')
    dot(d, 14, 11, 'cream'); dot(d, 18, 11, 'cream')
    # serpent staff
    shaft(d, 24, 34, 24, 13, 2, 'bronze1', 'bronze2')
    L(d, [(24, 15), (28, 12), (27, 8), (23, 6)], 'green1')
    dot(d, 22, 5, 'greenp'); dot(d, 27, 10, 'green')
    # dripping venom
    dot(d, 11, 24, 'green'); dot(d, 20, 28, 'green1'); dot(d, 16, 33, 'greenp')
    dot(d, 27, 20, 'green')


def s_sage(d):
    plinth(d)
    statue_body(d)
    head(d)
    # pointed hat
    P(d, [(16, 1), (24, 10), (8, 10)], 'stone0')
    P(d, [(16, 2), (22, 9), (10, 9)], 'stone')
    R(d, (7, 9, 25, 11), 'stone0')
    # staff with orb
    shaft(d, 8, 38, 8, 13, 2, 'bronze2', 'goldpale')
    E(d, (5, 8, 11, 14), 'cyan')
    E(d, (6, 9, 10, 13), 'pale')
    dot(d, 8, 11, 'cream')
    # open book at chest
    R(d, (13, 24, 22, 30), 'bronze2')
    R(d, (14, 25, 21, 29), 'cream')
    L(d, [(17, 25), (17, 29)], 'bronze2')
    dot(d, 25, 16, 'cyan'); dot(d, 3, 20, 'cyan')


def s_echo(d):
    plinth(d)
    statue_body(d)
    head(d)
    # concentric echo rings from mouth/chest
    for r, col in [(14, 'frost0'), (11, 'cyan'), (8, 'pale')]:
        arc(d, (16 - r, 22 - r, 16 + r, 22 + r), 300, 60, col)
    E(d, (14, 20, 18, 24), 'pale')
    dot(d, 16, 22, 'cream')
    # raised arm
    L(d, [(21, 20), (26, 16), (28, 12)], 'stone1', 2)
    dot(d, 28, 10, 'cyan'); dot(d, 4, 30, 'cyan'); dot(d, 26, 34, 'pale')


SHRINES = {
    'shrine_war': s_war,
    'shrine_guard': s_guard,
    'shrine_venom': s_venom,
    'shrine_sage': s_sage,
    'shrine_echo': s_echo,
}


# --------------------------------------------------------------------- forge
# 48x48 grid -> 96x96. Anvil over a glowing furnace mouth.
def reforging_furnace(d):
    # furnace block
    P(d, [(4, 25), (44, 25), (40, 44), (8, 44)], 'stone0')
    P(d, [(7, 27), (41, 27), (38, 42), (10, 42)], 'stone')
    # glowing mouth
    P(d, [(14, 33), (34, 33), (31, 41), (17, 41)], 'amber0')
    P(d, [(16, 34), (32, 34), (30, 40), (18, 40)], 'amber')
    P(d, [(19, 36), (29, 36), (28, 39), (20, 39)], 'yellow')
    P(d, [(22, 37), (26, 37), (25, 39), (23, 39)], 'cream')
    # brick courses
    for y in (29, 32, 38):
        L(d, [(9, y), (39, y)], 'stone0')
    for x, y in [(16, 29), (24, 32), (32, 29), (20, 38), (30, 38)]:
        L(d, [(x, y), (x, y + 2)], 'stone0')
    # anvil on top
    P(d, [(6, 14), (34, 14), (38, 10), (38, 18), (34, 22), (10, 22), (6, 18)], 'steel')
    P(d, [(8, 16), (33, 16), (36, 12), (36, 17), (32, 20), (11, 20), (8, 17)], 'steel1')
    P(d, [(36, 12), (44, 12), (42, 17), (36, 17)], 'steel')
    R(d, (14, 22, 28, 26), 'iron2')
    # hammer
    shaft(d, 30, 9, 43, 3, 2, 'bronze1', 'bronze2')
    R(d, (26, 3, 33, 9), 'steel1')
    R(d, (27, 4, 32, 6), 'ice')
    # sparks
    dot(d, 20, 24, 'yellow'); dot(d, 26, 25, 'amber'); dot(d, 34, 24, 'yellow')
    dot(d, 40, 22, 'cream'); dot(d, 12, 25, 'amber')


FORGE = {'reforging_furnace': reforging_furnace}


def main():
    root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(root, 'public', 'assets', 'icons')
    n = 0
    for k, fn in WEAPONS.items():
        g = new_grid(32, 32)
        fn(ImageDraw.Draw(g))
        finish(g, os.path.join(out, 'weapons', k + '.png'))
        n += 1
    for k, fn in SHRINES.items():
        g = new_grid(32, 48)
        fn(ImageDraw.Draw(g))
        finish(g, os.path.join(out, 'shrines', k + '.png'), bottom_align=True)
        n += 1
    for k, fn in FORGE.items():
        g = new_grid(48, 48)
        fn(ImageDraw.Draw(g))
        finish(g, os.path.join(out, 'props', k + '.png'), bottom_align=True)
        n += 1
    print('drew', n, 'M3-A icons to', out)


if __name__ == '__main__':
    main()
