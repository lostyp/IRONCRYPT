#!/usr/bin/env python3
"""Batch-draw the remaining 54 M2 relic/perk 64x64 pixel icons (PIL).

Same spec as bigger-approved Batch A: 32x32 grid -> 2x nearest 64x64,
#171d29 background, 1px #120c08 subject outline + outer 1px frame,
iron-tomb palette (adds status green #4ade80 for poison icons).
"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import draw_icons as base

C = base.COL
C.update({
    'green0': (0x16, 0x6b, 0x3f), 'green1': (0x22, 0xc5, 0x5e), 'green': (0x4a, 0xde, 0x80),
    'greenp': (0xbb, 0xf7, 0xd0), 'rose0': (0xbe, 0x12, 0x3c), 'purple': (0x7c, 0x3a, 0xed),
})

def P(d, pts, c): d.polygon(pts, fill=C[c])
def R(d, box, c): d.rectangle(box, fill=C[c])
def E(d, box, c): d.ellipse(box, fill=C[c])
def L(d, pts, c, w=1): d.line(pts, fill=C[c], width=w)
def dot(d, x, y, c):
    if 0 <= x < 32 and 0 <= y < 32: d.point((x, y), fill=C[c])

def star(d, cx, cy, r, c, inner=2, points=4, rot=-90):
    pts = []
    for i in range(points * 2):
        ang = math.radians(rot + i * 180.0 / points)
        rr = r if i % 2 == 0 else inner
        pts.append((round(cx + rr * math.cos(ang)), round(cy + rr * math.sin(ang))))
    P(d, pts, c)

def diamond(d, cx, cy, rx, ry, c):
    P(d, [(cx, cy - ry), (cx + rx, cy), (cx, cy + ry), (cx - rx, cy)], c)

def shield_base(d, rim='bronze2', body='steel', panel='iron2'):
    P(d, [(8, 5), (23, 5), (23, 15), (21, 20), (16, 26), (11, 20), (9, 15)], rim)
    P(d, [(10, 7), (21, 7), (21, 15), (19, 19), (16, 23), (13, 19), (11, 15)], body)
    P(d, [(12, 9), (19, 9), (19, 15), (17, 18), (16, 19), (15, 18), (13, 15)], panel)

def snow(d, cx, cy, r, col='cyan', col2='pale', thick=1):
    for i in range(6):
        a = math.radians(i * 60)
        x, y = round(cx + r * math.cos(a)), round(cy + r * math.sin(a))
        L(d, [(cx, cy), (x, y)], col, thick)
        for s in (-1, 1):
            a2 = a + s * 0.85
            x2, y2 = round(cx + r * 0.62 * math.cos(a) + r * 0.28 * math.cos(a2)), round(cy + r * 0.62 * math.sin(a) + r * 0.28 * math.sin(a2))
            L(d, [(round(cx + r * 0.58 * math.cos(a)), round(cy + r * 0.58 * math.sin(a))), (x2, y2)], col2)
    dot(d, cx, cy, col2)

def drop(d, cx, cy, r, c, hi=None):
    P(d, [(cx, cy - r - 2), (cx + r, cy), (cx + r - 1, cy + r - 1), (cx, cy + r + 1), (cx - r + 1, cy + r - 1), (cx - r, cy)], c)
    if hi: dot(d, cx - 1, cy - 1, hi)

def flame(d, cx, cy, h, w, c_out='amber', c_in='yellow', c_core='cream'):
    P(d, [(cx, cy - h), (cx + w, cy - 1), (cx + w - 1, cy + 4), (cx, cy + 5), (cx - w + 1, cy + 4), (cx - w, cy - 1)], c_out)
    P(d, [(cx, cy - h // 2), (cx + w - 2, cy + 1), (cx + w - 3, cy + 4), (cx, cy + 5), (cx - w + 3, cy + 4), (cx - w + 2, cy + 1)], c_in)
    P(d, [(cx, cy), (cx + 1, cy + 3), (cx, cy + 4), (cx - 1, cy + 3)], c_core)

def bullet_up(d, cx, top, bot, w, body='bronze2', tip='crimson', band='steel'):
    P(d, [(cx, top), (cx + w, top + w + 1), (cx + w, top + w + 3), (cx - w, top + w + 3), (cx - w, top + w + 1)], tip)
    R(d, (cx - w, top + w + 3, cx + w, bot), body)
    R(d, (cx - w, top + w + 5, cx + w, top + w + 6), band)
    R(d, (cx - w, bot - 2, cx + w, bot), 'goldpale')
    if w >= 3: L(d, [(cx - w + 1, top + w + 7), (cx - w + 1, bot - 3)], 'goldpale')

# ============================== RELICS ==============================
def relic_compass(d):
    E(d, (5, 5, 27, 27), 'bronze1'); E(d, (7, 7, 25, 25), 'bronze2'); E(d, (9, 9, 23, 23), 'iron2')
    P(d, [(16, 9), (19, 16), (16, 16)], 'crimson'); P(d, [(16, 23), (13, 16), (16, 16)], 'cyan')
    dot(d, 16, 16, 'pale')
    for x, y in [(16, 6), (16, 26), (6, 16), (26, 16)]: dot(d, x, y, 'yellow')
    for x, y in [(9, 9), (23, 10), (22, 23), (10, 22)]: dot(d, x, y, 'bronze0')

def relic_powder_pouch(d):
    E(d, (7, 12, 25, 27), 'bronze1'); E(d, (9, 15, 23, 26), 'bronze2')
    R(d, (12, 9, 20, 14), 'bronze0'); L(d, [(11, 12), (21, 12)], 'goldpale')
    L(d, [(15, 13), (13, 7)], 'bronze2'); L(d, [(17, 13), (19, 7)], 'bronze2')
    dot(d, 13, 6, 'amber'); dot(d, 19, 6, 'amber'); dot(d, 16, 5, 'yellow')
    dot(d, 11, 19, 'goldpale'); dot(d, 17, 22, 'bronze0'); star(d, 21, 18, 2, 'yellow', 1, 4)

def relic_bone_charm(d):
    L(d, [(9, 4), (16, 12)], 'bronze2', 1); L(d, [(23, 4), (16, 12)], 'bronze2', 1)
    L(d, [(10, 21), (22, 13)], 'ice', 2); L(d, [(10, 13), (22, 21)], 'pale', 2)
    for x, y in [(9, 12), (9, 14), (11, 22), (9, 21), (21, 12), (23, 13), (22, 22), (23, 21)]: E(d, (x - 1, y - 1, x + 1, y + 1), 'pale')
    diamond(d, 16, 17, 5, 6, 'bronze2'); diamond(d, 16, 17, 3, 4, 'frost0'); diamond(d, 16, 17, 2, 2, 'cyan'); dot(d, 16, 17, 'pale')

def relic_frost_salt(d):
    R(d, (10, 12, 22, 26), 'steel'); R(d, (11, 13, 21, 25), 'frost0'); R(d, (11, 20, 21, 25), 'cyan')
    R(d, (13, 7, 19, 12), 'bronze2'); R(d, (12, 8, 20, 9), 'goldpale')
    diamond(d, 14, 17, 2, 2, 'pale'); diamond(d, 18, 22, 2, 2, 'pale'); diamond(d, 15, 24, 1, 1, 'cream')
    dot(d, 16, 5, 'cyan'); dot(d, 10, 4, 'pale'); dot(d, 22, 6, 'ice'); star(d, 24, 10, 2, 'cyan', 1, 4)

def relic_venom_sac(d):
    E(d, (8, 12, 24, 26), 'green0'); E(d, (10, 14, 22, 25), 'green1')
    R(d, (13, 8, 19, 13), 'green0'); R(d, (14, 6, 18, 8), 'green')
    E(d, (12, 17, 16, 21), 'green'); E(d, (17, 21, 20, 24), 'green')
    dot(d, 13, 18, 'greenp'); dot(d, 18, 22, 'greenp'); dot(d, 16, 27, 'green'); dot(d, 16, 28, 'green1')
    dot(d, 7, 11, 'green1'); dot(d, 25, 14, 'green1')

def relic_iron_plating(d):
    P(d, [(8, 6), (12, 4), (20, 4), (24, 6), (26, 12), (23, 21), (16, 26), (9, 21), (6, 12)], 'steel')
    P(d, [(10, 8), (13, 6), (19, 6), (22, 8), (23, 12), (21, 19), (16, 23), (11, 19), (9, 12)], 'iron2')
    L(d, [(10, 12), (16, 14), (22, 12)], 'steel1'); L(d, [(16, 14), (16, 22)], 'steel1')
    R(d, (14, 19, 18, 22), 'bronze2'); dot(d, 15, 20, 'goldpale'); dot(d, 17, 20, 'goldpale')
    for x, y in [(10, 7), (22, 7), (8, 12), (24, 12)]: dot(d, x, y, 'goldpale')

def relic_spent_shell(d):
    R(d, (11, 12, 21, 26), 'bronze2'); R(d, (12, 10, 20, 12), 'bronze0'); R(d, (12, 13, 20, 25), 'bronze1')
    L(d, [(13, 14), (13, 24)], 'goldpale'); R(d, (10, 25, 22, 27), 'goldpale'); R(d, (15, 26, 17, 27), 'bronze1')
    # smoke / spent energy wisps
    L(d, [(16, 9), (14, 7), (17, 5), (15, 3)], 'steel1'); L(d, [(18, 9), (20, 7), (18, 5)], 'ice')
    dot(d, 13, 4, 'cyan'); dot(d, 21, 3, 'cyan')

def relic_cat_bell(d):
    E(d, (7, 10, 25, 23), 'amber'); E(d, (9, 12, 23, 21), 'yellow'); E(d, (11, 13, 21, 19), 'goldpale')
    R(d, (7, 21, 25, 24), 'bronze2'); L(d, [(9, 21), (23, 21)], 'goldpale')
    # cat ears
    P(d, [(8, 12), (10, 4), (14, 10)], 'amber'); P(d, [(18, 10), (22, 4), (24, 12)], 'amber')
    P(d, [(10, 10), (11, 7), (13, 10)], 'rose'); P(d, [(19, 10), (21, 7), (22, 10)], 'rose')
    E(d, (14, 24, 18, 28), 'bronze0'); R(d, (15, 25, 17, 28), 'crimson')
    dot(d, 12, 17, 'amber0'); dot(d, 16, 15, 'amber0')

def relic_wind_feather(d):
    P(d, [(23, 4), (27, 7), (21, 17), (10, 25), (7, 26), (7, 22), (15, 12)], 'ice')
    P(d, [(24, 6), (25, 8), (20, 16), (11, 23), (10, 21), (17, 13)], 'pale')
    L(d, [(8, 24), (24, 6)], 'steel')
    L(d, [(17, 11), (21, 10)], 'cyan'); L(d, [(14, 14), (18, 13)], 'cyan'); L(d, [(11, 17), (15, 17)], 'cyan')
    L(d, [(5, 10), (9, 12)], 'cyan'); L(d, [(4, 14), (8, 16)], 'frost0'); L(d, [(6, 18), (9, 19)], 'cyan')

def relic_hawks_eye(d):
    P(d, [(4, 16), (9, 10), (16, 8), (23, 10), (28, 16), (23, 22), (16, 24), (9, 22)], 'steel1')
    P(d, [(6, 16), (10, 12), (16, 10), (22, 12), (26, 16), (22, 20), (16, 22), (10, 20)], 'pale')
    E(d, (11, 11, 21, 21), 'amber'); E(d, (14, 12, 18, 20), 'iron0'); dot(d, 15, 14, 'pale'); dot(d, 18, 18, 'yellow')
    # hawk feather brow
    P(d, [(4, 9), (12, 6), (20, 7), (15, 9), (8, 10)], 'amber'); P(d, [(22, 7), (27, 8), (24, 10)], 'yellow')

def relic_twin_bore(d):
    for y in (10, 17):
        R(d, (5, y, 23, y + 5), 'steel'); R(d, (6, y + 1, 22, y + 3), 'steel1')
        R(d, (22, y - 1, 25, y + 6), 'bronze2'); R(d, (24, y + 1, 25, y + 4), 'iron0')
    R(d, (10, 10, 13, 22), 'bronze2'); L(d, [(11, 11), (11, 21)], 'goldpale')
    P(d, [(5, 22), (10, 26), (14, 26), (10, 23)], 'bronze1')
    dot(d, 20, 8, 'amber'); dot(d, 22, 6, 'yellow')

def relic_frostbite_lamp(d):
    E(d, (14, 3, 18, 5), 'bronze2'); L(d, [(16, 5), (16, 8)], 'bronze2', 1)
    P(d, [(11, 8), (21, 8), (23, 11), (9, 11)], 'bronze2'); R(d, (9, 11, 23, 23), 'iron2')
    R(d, (11, 12, 21, 22), 'frost0'); flame(d, 16, 21, 9, 4, 'cyan', 'pale', 'cream')
    P(d, [(9, 23), (23, 23), (21, 26), (11, 26)], 'bronze2'); R(d, (9, 22, 23, 23), 'goldpale')
    for x, y in [(7, 14), (25, 16), (24, 9), (8, 20)]: dot(d, x, y, 'ice')

def relic_septic_tip(d):
    P(d, [(7, 6), (11, 5), (27, 21), (25, 25), (21, 27), (5, 11), (6, 7)], 'steel')
    P(d, [(9, 8), (11, 7), (25, 21), (23, 23)], 'steel1')
    P(d, [(21, 19), (26, 22), (24, 25), (20, 27), (18, 24)], 'green1'); dot(d, 22, 23, 'green')
    L(d, [(5, 11), (9, 6)], 'bronze2', 2); dot(d, 5, 6, 'bronze2'); dot(d, 4, 9, 'goldpale')
    for x, y in [(24, 27), (27, 25), (21, 29), (26, 29)]: dot(d, x, y, 'green')
    dot(d, 22, 29, 'green1'); dot(d, 19, 28, 'greenp')

def relic_thorn_mail(d):
    shield_base(d, 'bronze2', 'steel', 'iron2')
    # rose thorns around rim
    for pts in [[(8, 5), (5, 2), (9, 7)], [(15, 5), (16, 2), (17, 6)], [(23, 5), (27, 2), (22, 7)],
                [(9, 15), (4, 15), (10, 17)], [(23, 15), (28, 16), (22, 17)], [(16, 25), (16, 29), (15, 24)],
                [(11, 20), (7, 24), (12, 22)], [(21, 20), (25, 24), (20, 22)]]:
        P(d, pts, 'crimson')
    L(d, [(12, 13), (16, 11), (20, 13)], 'rose', 1); L(d, [(16, 11), (16, 18)], 'rose', 1)
    diamond(d, 16, 15, 3, 3, 'crimson'); dot(d, 16, 15, 'goldpale')

def relic_aegis_battery(d):
    R(d, (10, 10, 22, 26), 'steel'); R(d, (11, 11, 21, 25), 'iron2')
    R(d, (12, 7, 20, 10), 'bronze2'); R(d, (14, 5, 18, 7), 'goldpale')
    R(d, (10, 25, 22, 27), 'bronze2')
    for i, y in enumerate((22, 18, 14)):
        R(d, (13, y, 19, y + 3), 'cyan' if i < 2 else 'frost0'); L(d, [(14, y + 1), (18, y + 1)], 'pale')
    P(d, [(17, 11), (13, 17), (16, 17), (15, 23), (20, 16), (17, 16)], 'yellow')
    dot(d, 24, 8, 'cyan'); dot(d, 7, 20, 'cyan')

def relic_soul_lantern(d):
    L(d, [(16, 3), (16, 8)], 'bronze2', 1); E(d, (14, 3, 18, 5), 'bronze2')
    P(d, [(11, 8), (21, 8), (23, 11), (9, 11)], 'iron2'); P(d, [(9, 11), (23, 11), (23, 15), (21, 23), (16, 26), (11, 23), (9, 15)], 'steel')
    E(d, (12, 12, 20, 23), 'iron0'); flame(d, 16, 21, 8, 4, 'cyan', 'ice', 'pale')
    L(d, [(11, 10), (21, 10)], 'bronze2'); R(d, (13, 23, 19, 25), 'bronze2')
    dot(d, 8, 15, 'cyan'); dot(d, 24, 17, 'cyan'); dot(d, 16, 29, 'ice')

def relic_clockwork_cat(d):
    # wind-up key behind
    E(d, (21, 4, 27, 10), 'bronze2'); E(d, (23, 6, 25, 8), 'iron0'); R(d, (23, 9, 25, 13), 'bronze2')
    # cat head
    P(d, [(8, 15), (9, 7), (14, 11), (18, 11), (23, 7), (24, 15), (23, 23), (19, 26), (13, 26), (9, 23)], 'steel')
    P(d, [(10, 16), (11, 10), (14, 13), (18, 13), (21, 10), (22, 16), (21, 22), (18, 24), (14, 24), (11, 22)], 'iron2')
    # ears inner
    P(d, [(10, 10), (11, 8), (12, 11)], 'bronze2'); P(d, [(20, 11), (21, 8), (22, 10)], 'bronze2')
    dot(d, 13, 17, 'yellow'); dot(d, 19, 17, 'yellow'); dot(d, 16, 20, 'cyan')
    L(d, [(15, 22), (17, 22)], 'steel1'); dot(d, 16, 15, 'steel1')
    L(d, [(5, 12), (7, 13)], 'steel1'); L(d, [(4, 16), (7, 16)], 'steel1')

def relic_blood_quill(d):
    P(d, [(22, 4), (27, 6), (23, 15), (14, 23), (8, 26), (10, 22), (16, 14)], 'crimson')
    P(d, [(23, 6), (25, 7), (21, 15), (13, 22), (11, 22), (17, 14)], 'rose')
    L(d, [(9, 26), (25, 6)], 'cream'); P(d, [(6, 27), (10, 26), (9, 23)], 'bronze2')
    dot(d, 20, 12, 'crimson0'); dot(d, 17, 17, 'crimson0')
    drop(d, 24, 24, 2, 'crimson0', 'rose'); dot(d, 18, 8, 'rose')

def relic_prism_round(d):
    P(d, [(16, 3), (27, 13), (16, 28), (5, 13)], 'cyan')
    P(d, [(16, 3), (22, 13), (16, 17), (10, 13)], 'pale')
    P(d, [(16, 17), (22, 13), (16, 28)], 'frost0')
    P(d, [(16, 17), (10, 13), (5, 13), (16, 28)], 'steel1')
    L(d, [(16, 3), (16, 28)], 'ice'); L(d, [(5, 13), (27, 13)], 'ice')
    dot(d, 13, 10, 'cream'); dot(d, 25, 10, 'yellow'); dot(d, 7, 19, 'amber'); dot(d, 24, 22, 'amber')

def relic_assassins_lens(d):
    L(d, [(21, 21), (27, 27)], 'bronze2', 2); E(d, (20, 20, 23, 23), 'goldpale')
    E(d, (5, 5, 23, 23), 'bronze2'); E(d, (7, 7, 21, 21), 'steel'); E(d, (9, 9, 19, 19), 'frost0')
    E(d, (11, 11, 17, 17), 'cyan'); dot(d, 13, 12, 'pale'); dot(d, 15, 15, 'pale')
    L(d, [(12, 10), (16, 10)], 'pale'); dot(d, 18, 18, 'ice')
    star(d, 25, 8, 3, 'amber', 1, 4)

def relic_avalanche_core(d):
    for i in range(8):
        a = math.radians(i * 45)
        x1, y1 = round(16 + 13 * math.cos(a)), round(16 + 13 * math.sin(a))
        x2, y2 = round(16 + 8 * math.cos(a)), round(16 + 8 * math.sin(a))
        L(d, [(x2, y2), (x1, y1)], 'cyan' if i % 2 == 0 else 'ice', 1)
    diamond(d, 16, 16, 8, 9, 'cyan'); diamond(d, 16, 16, 6, 7, 'pale'); diamond(d, 16, 16, 3, 4, 'frost0')
    L(d, [(13, 11), (15, 15)], 'cream'); dot(d, 18, 20, 'cream')
    for x, y in [(6, 7), (26, 8), (5, 25), (26, 25)]: dot(d, x, y, 'ice')

def relic_plague_vial(d):
    E(d, (7, 13, 25, 27), 'steel'); E(d, (9, 15, 23, 26), 'green0'); E(d, (10, 19, 22, 25), 'green1')
    R(d, (13, 7, 19, 14), 'steel'); R(d, (13, 5, 19, 7), 'bronze2'); R(d, (14, 6, 18, 8), 'bronze1')
    dot(d, 13, 21, 'greenp'); dot(d, 18, 22, 'green'); dot(d, 16, 18, 'green'); dot(d, 20, 17, 'green1')
    dot(d, 24, 10, 'green'); dot(d, 25, 7, 'green1'); dot(d, 7, 9, 'green1')

def relic_retribution_aegis(d):
    # shockwave rays
    for i in range(8):
        a = math.radians(i * 45)
        x1, y1 = round(16 + 12 * math.cos(a)), round(16 + 12 * math.sin(a))
        x2, y2 = round(16 + 15 * math.cos(a)), round(16 + 15 * math.sin(a))
        L(d, [(x1, y1), (x2, y2)], 'cyan' if i % 2 == 0 else 'amber', 1)
    shield_base(d, 'bronze2', 'steel', 'iron2')
    star(d, 16, 14, 5, 'yellow', 2, 4); dot(d, 16, 14, 'cream')
    L(d, [(12, 20), (16, 23), (20, 20)], 'cyan')
    for x, y in [(16, 3), (4, 16), (28, 16), (16, 29)]: dot(d, x, y, 'yellow')

def relic_echo_sigil(d):
    # outer arc segments
    d.ellipse((4, 4, 28, 28), outline=C['cyan'], width=2)
    d.ellipse((8, 8, 24, 24), outline=C['rose'], width=1)
    d.ellipse((11, 11, 21, 21), outline=C['pale'], width=1)
    diamond(d, 16, 16, 3, 3, 'cream')
    for i in range(8):
        a = math.radians(i * 45 + 22.5)
        x, y = round(16 + 10 * math.cos(a)), round(16 + 10 * math.sin(a))
        dot(d, x, y, 'yellow' if i % 2 == 0 else 'cyan')
    for x, y in [(16, 2), (16, 29), (2, 16), (29, 16)]: dot(d, x, y, 'pale')

def relic_phoenix_ember(d):
    # rising phoenix wing/flame
    P(d, [(15, 28), (8, 22), (9, 15), (13, 18), (12, 10), (17, 13), (19, 6), (21, 14), (25, 12), (23, 21), (19, 27)], 'amber')
    P(d, [(16, 26), (12, 21), (14, 16), (17, 19), (18, 12), (21, 18), (22, 24)], 'yellow')
    P(d, [(16, 25), (15, 21), (17, 18), (18, 22)], 'cream')
    P(d, [(10, 10), (13, 12), (11, 15)], 'crimson'); P(d, [(22, 6), (24, 10), (21, 12)], 'rose')
    dot(d, 6, 8, 'yellow'); dot(d, 26, 5, 'amber'); dot(d, 27, 17, 'yellow')

def relic_magnet_core(d):
    # horseshoe magnet
    d.arc((7, 7, 25, 25), 180, 360, fill=C['steel'], width=5)
    R(d, (7, 15, 12, 20), 'steel'); R(d, (20, 15, 25, 20), 'steel')
    R(d, (7, 18, 12, 21), 'cyan'); R(d, (20, 18, 25, 21), 'crimson')
    R(d, (8, 14, 11, 17), 'steel1'); R(d, (21, 14, 24, 17), 'rose')
    E(d, (13, 13, 19, 19), 'cyan'); E(d, (15, 15, 17, 17), 'pale')
    dot(d, 16, 11, 'cyan'); dot(d, 16, 21, 'cyan'); dot(d, 5, 12, 'ice'); dot(d, 26, 12, 'ice')

# ============================== PERKS ==============================
def perk_keen_sight(d):
    P(d, [(3, 16), (8, 10), (16, 8), (24, 10), (29, 16), (24, 22), (16, 24), (8, 22)], 'ice')
    P(d, [(5, 16), (9, 12), (16, 10), (23, 12), (27, 16), (23, 20), (16, 22), (9, 20)], 'pale')
    E(d, (11, 11, 21, 21), 'amber'); E(d, (14, 12, 18, 20), 'iron0'); dot(d, 15, 14, 'cream')
    for x in (16,): pass
    L(d, [(16, 3), (16, 7)], 'yellow'); L(d, [(16, 25), (16, 29)], 'yellow'); L(d, [(5, 16), (2, 16)], 'yellow'); L(d, [(27, 16), (30, 16)], 'yellow')

def perk_heavy_rounds(d):
    bullet_up(d, 16, 4, 28, 5, 'bronze2', 'crimson', 'steel')
    L(d, [(7, 24), (3, 26)], 'amber'); L(d, [(25, 24), (29, 26)], 'amber'); L(d, [(9, 27), (6, 29)], 'yellow'); L(d, [(23, 27), (26, 29)], 'yellow')
    dot(d, 16, 8, 'rose'); dot(d, 14, 14, 'goldpale')

def perk_rapid_fire(d):
    for i, (x, y) in enumerate([(7, 19), (12, 13), (18, 7)]):
        P(d, [(x, y), (x + 5, y - 1), (x + 8, y + 3), (x + 3, y + 4)], 'bronze2')
        P(d, [(x + 7, y + 1), (x + 10, y + 3), (x + 7, y + 5)], 'yellow' if i == 2 else 'amber')
        L(d, [(x - 3, y + 3), (x + 1, y + 2)], 'amber'); L(d, [(x - 2, y + 6), (x + 2, y + 5)], 'bronze2')
    dot(d, 24, 15, 'yellow'); dot(d, 26, 19, 'amber'); dot(d, 22, 21, 'yellow')

def perk_piercing_round(d):
    for x in (8, 18):
        R(d, (x, 6, x + 4, 26), 'steel'); R(d, (x + 1, 7, x + 2, 25), 'steel1')
    E(d, (12, 14, 26, 20), 'amber'); R(d, (18, 6, 22, 26), 'steel'); L(d, [(19, 7), (19, 25)], 'steel1')
    # bullet punching through
    P(d, [(4, 13), (12, 13), (14, 16), (12, 20), (4, 20), (2, 16)], 'bronze2')
    P(d, [(12, 13), (16, 16), (12, 20)], 'yellow'); dot(d, 6, 15, 'goldpale')
    dot(d, 16, 10, 'cyan'); dot(d, 24, 22, 'cyan'); dot(d, 16, 24, 'cyan')

def perk_bullet_bounce(d):
    R(d, (4, 5, 9, 27), 'bronze2'); L(d, [(5, 6), (5, 26)], 'goldpale')
    # ricochet zigzag
    L(d, [(9, 25), (17, 20), (11, 12), (22, 9), (26, 15)], 'cyan', 1)
    P(d, [(25, 13), (29, 17), (23, 17)], 'amber')
    E(d, (13, 16, 19, 22), 'steel'); E(d, (15, 18, 17, 20), 'pale')
    dot(d, 24, 7, 'yellow'); dot(d, 27, 22, 'cyan')

def perk_killing_rhythm(d):
    # equalizer bars + pulse line
    for x, top in [(6, 20), (11, 14), (16, 8), (21, 12), (26, 18)]:
        R(d, (x, top, x + 3, 27), 'amber' if x in (11, 21) else 'yellow')
        R(d, (x, top, x + 3, top + 1), 'cream')
    L(d, [(3, 16), (7, 16), (10, 10), (13, 21), (16, 12), (19, 18), (22, 8), (25, 19), (29, 16)], 'crimson', 1)
    dot(d, 22, 5, 'rose'); dot(d, 28, 11, 'rose')

def perk_critical_surge(d):
    E(d, (6, 6, 26, 26), 'frost0'); E(d, (8, 8, 24, 24), 'cyan')
    P(d, [(18, 4), (9, 17), (15, 17), (12, 28), (23, 14), (17, 14)], 'yellow')
    L(d, [(11, 16), (14, 16)], 'cream')
    dot(d, 8, 8, 'pale'); dot(d, 24, 9, 'pale'); dot(d, 24, 23, 'yellow'); dot(d, 7, 23, 'pale')

def perk_barrage_expansion(d):
    # fan of 5 bullets from bottom center
    for ang, col in [(-150, 'amber'), (-125, 'yellow'), (-90, 'cream'), (-55, 'yellow'), (-30, 'amber')]:
        a = math.radians(ang)
        x1, y1 = round(16 + 3 * math.cos(a)), round(25 + 3 * math.sin(a))
        x2, y2 = round(16 + 12 * math.cos(a)), round(25 + 12 * math.sin(a))
        P(d, [(x2, y2), (round(x2 + 2), round(y2 + 2)), (round(x2 - 2), round(y2 + 3))], col)
        L(d, [(x1, y1), (x2, y2)], 'bronze2')
    E(d, (13, 23, 19, 29), 'bronze2'); E(d, (15, 25, 17, 27), 'yellow')

def perk_explosive_tips(d):
    bullet_up(d, 16, 12, 29, 4, 'bronze2', 'crimson', 'steel')
    star(d, 16, 9, 8, 'amber', 4, 6, rot=-90)
    star(d, 16, 9, 4, 'yellow', 2, 6, rot=-90)
    E(d, (14, 7, 18, 11), 'cream')
    dot(d, 5, 6, 'yellow'); dot(d, 27, 6, 'amber'); dot(d, 4, 12, 'amber'); dot(d, 28, 12, 'yellow')

def perk_frost_coating(d):
    # bullet on left, frost crystals around
    bullet_up(d, 12, 13, 28, 3, 'bronze2', 'crimson', 'steel')
    snow(d, 21, 12, 8, 'cyan', 'pale')
    # icy spikes on bullet tip
    P(d, [(12, 10), (10, 13), (14, 13)], 'pale'); P(d, [(8, 15), (11, 16), (11, 19)], 'cyan'); P(d, [(16, 16), (13, 17), (13, 20)], 'ice')
    dot(d, 5, 24, 'ice'); dot(d, 23, 25, 'pale')

def perk_venom_coating(d):
    # diagonal blade with green coating
    P(d, [(6, 7), (10, 6), (24, 20), (26, 25), (24, 26), (20, 26), (5, 11)], 'steel')
    P(d, [(8, 10), (24, 25), (19, 26), (5, 12)], 'green1')
    L(d, [(9, 9), (23, 23)], 'green')
    P(d, [(5, 12), (10, 6), (11, 9), (7, 14)], 'bronze2')
    drop(d, 24, 27, 2, 'green', 'greenp'); drop(d, 17, 29, 1, 'green'); dot(d, 27, 22, 'greenp')

def perk_deep_chill(d):
    snow(d, 16, 16, 12, 'cyan', 'pale', 1)
    L(d, [(16, 5), (16, 27)], 'ice'); L(d, [(5, 16), (27, 16)], 'ice')
    diamond(d, 16, 15, 3, 3, 'pale')
    for x, y in [(4, 4), (27, 5), (4, 27), (27, 27)]: dot(d, x, y, 'cyan')
    dot(d, 16, 4, 'pale'); dot(d, 16, 28, 'pale')

def perk_corrosive_spread(d):
    E(d, (13, 13, 19, 19), 'green'); E(d, (15, 15, 17, 17), 'greenp')
    for ang in range(0, 360, 60):
        a = math.radians(ang)
        x, y = round(16 + 9 * math.cos(a)), round(16 + 9 * math.sin(a))
        diamond(d, x, y, 2, 3, 'green1' if ang % 120 == 0 else 'green')
        dot(d, x, y - 1, 'greenp')
        L(d, [(round(16 + 5 * math.cos(a)), round(16 + 5 * math.sin(a))), (round(16 + 7 * math.cos(a)), round(16 + 7 * math.sin(a)))], 'green0')
    dot(d, 16, 16, 'cream')

def perk_shatter_shards(d):
    for i in range(10):
        a = math.radians(i * 36)
        r1, r2 = 5, 12 if i % 2 == 0 else 9
        p1 = (round(16 + 2 * math.cos(a - 0.25)), round(16 + 2 * math.sin(a - 0.25)))
        p2 = (round(16 + r2 * math.cos(a)), round(16 + r2 * math.sin(a)))
        p3 = (round(16 + 2 * math.cos(a + 0.25)), round(16 + 2 * math.sin(a + 0.25)))
        P(d, [p1, p2, p3], 'cyan' if i % 2 == 0 else 'pale')
    star(d, 16, 16, 4, 'cream', 2, 4)
    for x, y in [(5, 5), (27, 6), (5, 27), (27, 26)]: dot(d, x, y, 'ice')

def perk_venom_harvest(d):
    # green crescent sickle
    d.arc((5, 4, 27, 27), 210, 70, fill=C['green1'], width=4)
    d.arc((7, 6, 25, 25), 210, 70, fill=C['green'], width=2)
    R(d, (5, 23, 11, 26), 'bronze2'); L(d, [(6, 24), (10, 24)], 'goldpale')
    drop(d, 23, 12, 2, 'green', 'greenp'); drop(d, 25, 19, 1, 'green'); drop(d, 17, 27, 1, 'green')
    dot(d, 11, 10, 'greenp'); dot(d, 26, 7, 'green')

def perk_hazard_ward(d):
    shield_base(d, 'bronze2', 'steel', 'iron2')
    # split ward: cyan snowflake left, green drop right
    snow(d, 13, 14, 4, 'cyan', 'pale')
    drop(d, 19, 15, 3, 'green1', 'greenp')
    L(d, [(16, 9), (16, 21)], 'steel1')
    L(d, [(12, 20), (16, 23), (20, 20)], 'cyan')

def perk_reinforced_aegis(d):
    shield_base(d, 'steel1', 'steel', 'iron2')
    P(d, [(8, 5), (23, 5), (23, 15), (21, 20), (16, 26), (11, 20), (9, 15)], 'bronze2')
    shield_base(d, 'goldpale', 'steel', 'iron2')
    P(d, [(13, 9), (19, 9), (19, 20), (16, 23), (13, 20)], 'iron2')
    R(d, (14, 11, 18, 13), 'cyan'); R(d, (14, 15, 18, 17), 'cyan'); R(d, (14, 19, 18, 21), 'pale')
    for x, y in [(10, 7), (22, 7), (9, 15), (23, 15)]: dot(d, x, y, 'goldpale')

def perk_quick_recharge(d):
    # circular arrows + lightning
    d.arc((5, 5, 27, 27), 30, 160, fill=C['cyan'], width=2)
    d.arc((5, 5, 27, 27), 210, 340, fill=C['cyan'], width=2)
    P(d, [(24, 8), (28, 12), (23, 14)], 'pale'); P(d, [(8, 24), (4, 20), (9, 18)], 'pale')
    P(d, [(17, 6), (10, 17), (15, 17), (13, 26), (23, 14), (17, 14)], 'yellow')
    dot(d, 13, 20, 'cream')

def perk_thorned_plate(d):
    shield_base(d, 'bronze2', 'steel', 'iron2')
    # thorns around edges
    for pts in [[(8, 5), (4, 3), (9, 8)], [(16, 5), (16, 2), (18, 6)], [(23, 5), (28, 3), (22, 8)],
                [(9, 14), (4, 13), (10, 16)], [(23, 14), (28, 15), (22, 16)], [(16, 25), (16, 29), (15, 24)],
                [(12, 19), (8, 23), (13, 21)], [(20, 19), (24, 23), (19, 21)]]:
        P(d, pts, 'crimson')
    L(d, [(11, 14), (16, 10), (21, 14)], 'rose'); L(d, [(16, 10), (16, 21)], 'rose')
    diamond(d, 16, 15, 4, 4, 'crimson'); dot(d, 16, 15, 'goldpale')

def perk_shield_burst(d):
    for i in range(8):
        a = math.radians(i * 45)
        x1, y1 = round(16 + 11 * math.cos(a)), round(16 + 11 * math.sin(a))
        x2, y2 = round(16 + 15 * math.cos(a)), round(16 + 15 * math.sin(a))
        P(d, [(round(16 + 9 * math.cos(a - 0.2)), round(16 + 9 * math.sin(a - 0.2))), (x2, y2), (round(16 + 9 * math.cos(a + 0.2)), round(16 + 9 * math.sin(a + 0.2)))], 'cyan' if i % 2 == 0 else 'pale')
    E(d, (7, 7, 25, 25), 'steel'); E(d, (9, 9, 23, 23), 'iron2')
    E(d, (11, 11, 21, 21), 'frost0'); E(d, (13, 13, 19, 19), 'cyan'); E(d, (15, 15, 17, 17), 'pale')
    d.arc((6, 6, 26, 26), 0, 360, fill=C['cyan'], width=1)

def perk_emergency_barrier(d):
    shield_base(d, 'cyan', 'steel', 'iron2')
    E(d, (9, 9, 23, 23), 'amber'); E(d, (10, 10, 22, 22), 'iron2')
    # heart and barrier glow
    P(d, [(16, 21), (10, 15), (11, 11), (14, 11), (16, 13), (18, 11), (21, 11), (22, 15)], 'crimson')
    dot(d, 13, 12, 'rose'); L(d, [(9, 5), (7, 2)], 'cyan'); L(d, [(23, 5), (25, 2)], 'cyan'); dot(d, 16, 3, 'pale')

def perk_vital_plating(d):
    # heart with steel armor plate
    P(d, [(16, 26), (5, 15), (6, 9), (10, 7), (14, 8), (16, 10), (18, 8), (22, 7), (26, 9), (27, 15)], 'crimson')
    P(d, [(16, 23), (8, 15), (9, 11), (12, 10), (15, 11), (16, 13), (17, 11), (20, 10), (23, 11), (24, 15)], 'rose')
    R(d, (11, 15, 21, 20), 'steel'); R(d, (12, 16, 20, 19), 'steel1'); R(d, (15, 14, 17, 21), 'goldpale')
    dot(d, 12, 17, 'iron2'); dot(d, 20, 17, 'iron2'); dot(d, 13, 12, 'pale')

def perk_field_repair(d):
    # bronze/steel wrench + hammer? medical cross + gear
    E(d, (5, 6, 27, 28), 'steel'); E(d, (8, 9, 24, 25), 'iron2')
    for i in range(8):
        a = math.radians(i * 45)
        x, y = round(16 + 11 * math.cos(a)), round(16 + 11 * math.sin(a))
        R(d, (x - 1, y - 1, x + 1, y + 1), 'steel1')
    R(d, (14, 10, 18, 24), 'green'); R(d, (10, 14, 22, 18), 'green')
    R(d, (15, 11, 17, 23), 'greenp'); R(d, (11, 15, 21, 17), 'greenp')
    L(d, [(22, 20), (27, 25)], 'bronze2', 2); E(d, (24, 23, 28, 27), 'bronze2'); E(d, (26, 25, 28, 27), 'iron0')

def perk_cold_focus(d):
    # hourglass
    R(d, (8, 5, 24, 8), 'bronze2'); R(d, (8, 24, 24, 27), 'bronze2'); L(d, [(9, 6), (23, 6)], 'goldpale'); L(d, [(9, 25), (23, 25)], 'goldpale')
    P(d, [(10, 8), (22, 8), (18, 14), (22, 20), (22, 24), (10, 24), (10, 20), (14, 14)], 'steel')
    P(d, [(12, 10), (20, 10), (17, 14), (20, 20), (20, 22), (12, 22), (12, 20), (15, 14)], 'iron2')
    P(d, [(13, 13), (19, 13), (16, 16)], 'cyan'); P(d, [(13, 21), (19, 21), (16, 18)], 'pale')
    L(d, [(16, 16), (16, 22)], 'cyan'); dot(d, 16, 10, 'cyan'); snow(d, 16, 15, 2, 'cyan', 'pale')

def perk_skill_amp(d):
    star(d, 16, 18, 9, 'amber', 4, 4, rot=-90); star(d, 16, 18, 5, 'yellow', 2, 4, rot=-90); dot(d, 16, 18, 'cream')
    for x, y in [(8, 8), (16, 5), (24, 8)]: P(d, [(x, y - 2), (x + 2, y + 1), (x - 2, y + 1)], 'cyan')
    dot(d, 6, 19, 'cyan'); dot(d, 26, 19, 'cyan'); dot(d, 16, 28, 'amber')

def perk_soul_link(d):
    # two orbs linked
    E(d, (4, 10, 14, 20), 'cyan'); E(d, (7, 13, 11, 17), 'pale')
    E(d, (18, 12, 28, 22), 'amber'); E(d, (21, 15, 25, 19), 'yellow')
    L(d, [(13, 15), (19, 17)], 'cream', 2); L(d, [(14, 20), (20, 13)], 'pale', 1)
    dot(d, 16, 16, 'cream'); dot(d, 9, 8, 'pale'); dot(d, 23, 9, 'yellow')
    P(d, [(16, 4), (18, 6), (16, 8), (14, 6)], 'pale')

def perk_energy_well(d):
    E(d, (5, 9, 27, 27), 'frost0'); E(d, (8, 12, 24, 24), 'cyan')
    diamond(d, 16, 18, 5, 7, 'pale'); diamond(d, 16, 18, 2, 3, 'cream')
    R(d, (15, 5, 17, 11), 'cyan'); R(d, (12, 7, 20, 9), 'cyan'); dot(d, 16, 8, 'pale')
    dot(d, 8, 10, 'ice'); dot(d, 25, 10, 'ice'); dot(d, 16, 28, 'ice')

def perk_vital_siphon(d):
    # crimson blood drop with draining fang/syphon
    drop(d, 14, 15, 6, 'crimson', 'rose'); dot(d, 12, 13, 'pale'); dot(d, 11, 17, 'rose0')
    P(d, [(20, 6), (26, 6), (23, 4)], 'steel1')
    L(d, [(23, 6), (23, 24)], 'steel', 2); L(d, [(24, 7), (24, 22)], 'steel1')
    P(d, [(21, 24), (25, 24), (23, 29)], 'cyan')
    dot(d, 22, 27, 'pale'); dot(d, 26, 17, 'amber'); dot(d, 19, 18, 'rose')

ICONS = {
    'relic_compass': relic_compass, 'relic_powder_pouch': relic_powder_pouch, 'relic_bone_charm': relic_bone_charm,
    'relic_frost_salt': relic_frost_salt, 'relic_venom_sac': relic_venom_sac, 'relic_iron_plating': relic_iron_plating,
    'relic_spent_shell': relic_spent_shell, 'relic_cat_bell': relic_cat_bell, 'relic_wind_feather': relic_wind_feather,
    'relic_hawks_eye': relic_hawks_eye, 'relic_twin_bore': relic_twin_bore, 'relic_frostbite_lamp': relic_frostbite_lamp,
    'relic_septic_tip': relic_septic_tip, 'relic_thorn_mail': relic_thorn_mail, 'relic_aegis_battery': relic_aegis_battery,
    'relic_soul_lantern': relic_soul_lantern, 'relic_clockwork_cat': relic_clockwork_cat, 'relic_blood_quill': relic_blood_quill,
    'relic_prism_round': relic_prism_round, 'relic_assassins_lens': relic_assassins_lens, 'relic_avalanche_core': relic_avalanche_core,
    'relic_plague_vial': relic_plague_vial, 'relic_retribution_aegis': relic_retribution_aegis, 'relic_echo_sigil': relic_echo_sigil,
    'relic_phoenix_ember': relic_phoenix_ember, 'relic_magnet_core': relic_magnet_core,
    'perk_keen_sight': perk_keen_sight, 'perk_heavy_rounds': perk_heavy_rounds, 'perk_rapid_fire': perk_rapid_fire,
    'perk_piercing_round': perk_piercing_round, 'perk_bullet_bounce': perk_bullet_bounce, 'perk_killing_rhythm': perk_killing_rhythm,
    'perk_critical_surge': perk_critical_surge, 'perk_barrage_expansion': perk_barrage_expansion, 'perk_explosive_tips': perk_explosive_tips,
    'perk_frost_coating': perk_frost_coating, 'perk_venom_coating': perk_venom_coating, 'perk_deep_chill': perk_deep_chill,
    'perk_corrosive_spread': perk_corrosive_spread, 'perk_shatter_shards': perk_shatter_shards, 'perk_venom_harvest': perk_venom_harvest,
    'perk_hazard_ward': perk_hazard_ward, 'perk_reinforced_aegis': perk_reinforced_aegis, 'perk_quick_recharge': perk_quick_recharge,
    'perk_thorned_plate': perk_thorned_plate, 'perk_shield_burst': perk_shield_burst, 'perk_emergency_barrier': perk_emergency_barrier,
    'perk_vital_plating': perk_vital_plating, 'perk_field_repair': perk_field_repair, 'perk_cold_focus': perk_cold_focus,
    'perk_skill_amp': perk_skill_amp, 'perk_soul_link': perk_soul_link, 'perk_energy_well': perk_energy_well,
    'perk_vital_siphon': perk_vital_siphon,
}

if __name__ == '__main__':
    root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    outdir = sys.argv[1] if len(sys.argv) > 1 else os.path.join(root, 'public', 'assets', 'icons')
    from PIL import ImageDraw
    for k, fn in ICONS.items():
        g = base.new_grid(); d = ImageDraw.Draw(g); fn(d)
        sub = 'relics' if k.startswith('relic_') else 'perks'
        base.finish(g, os.path.join(outdir, sub, k + '.png'))
    print('drew', len(ICONS), 'icons to', outdir)
