"""Interior de la cabaña (480x270): sala, fuego, pareja, gatos, luces y posiciones."""
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image
from pxlib import Layer, blobs, fbm, glow, hexrgb, noise, ramp, shade

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets/images/interior'
W, H = 480, 270
Y, X = np.mgrid[0:H, 0:W]
LOG = ramp('#160d16 #27151b #3d2122 #58302a #774533 #996040 #bb8352')
BEAM = ramp('#140c14 #25151a #3a2221 #553229 #734935')
STONE = ramp('#17141f #262231 #3a3544 #534c58 #716770 #968a88 #b9aca0')
FLOOR = ramp('#1d1017 #301a1e #472824 #62392c #805037 #a06b46')
SOFA = ramp('#1f0f12 #351a18 #50281f #6e3a28 #8d5034 #b06d45 #d08f5f')
ORANGE = ramp('#3a1716 #642a1c #934221 #c0612b #e2853d #f6ad62')
GREEN = ramp('#0b1f1f #12352b #1d5238 #2f7546 #519b58 #86c272')


def save(L, name):
    im = L if isinstance(L, Image.Image) else L.image()
    im.save(OUT / name, optimize=True)


def log_h(L, m, y0, p, rng, dark=0.0):
    n = fbm(H, W, 34, 2.4, rng, 3)
    f = ((Y - y0) % p) / p
    L.paint(m, shade(.56 - .62 * np.abs(f - .34) + .42 * (n - .5) - dark, LOG, .5))
    L.paint(m & ((Y - y0) % p == p - 1), LOG[0])


def stones(L, m, rng, n, size=1.0):
    ys, xs = np.nonzero(m)
    k = rng.choice(len(ys), n, replace=False)
    d1, d2, ide = np.full(len(ys), 1e9), np.full(len(ys), 1e9), np.zeros(len(ys), int)
    for i, j in enumerate(k):
        q = ((xs - xs[j]) / 1.5) ** 2 + (ys - ys[j]) ** 2
        c = q < d1
        d2 = np.where(c, d1, np.minimum(d2, q)); ide = np.where(c, i, ide); d1 = np.where(c, q, d1)
    sv = rng.random(n)
    e = np.sqrt(d2) - np.sqrt(d1)
    v = np.zeros((H, W))
    v[ys, xs] = .30 + .28 * sv[ide] + .022 * (ys[k][ide] - ys) + .10 * np.clip(e / 3, 0, 1)
    g = np.zeros((H, W), bool)
    g[ys, xs] = e < .9
    L.paint(m, shade(v + .12 * (noise(H, W, 3, 3, rng) - .5), STONE, .5))
    L.paint(g, STONE[0])


def candle(L, x, y, h=7, w=3, jar=False):
    if jar:
        L.rect(x - 4, y - 9, x + 4, y, '#8fa3b5', .35); L.rect(x - 4, y - 9, x - 3, y, '#d5e4ee', .6); L.rect(x - 4, y - 1, x + 4, y, '#c6d3dd', .5)
        L.rect(x - 2, y - 5, x + 2, y - 1, '#f4e3c0')
        return (x - .5, y - 7)
    L.rect(x - w // 2, y - h, x - w // 2 + w, y, '#f2dfba'); L.rect(x - w // 2 + w - 1, y - h, x - w // 2 + w, y, '#c9a987')
    return (x, y - h - 1.5)


def room(rng):
    L = Layer(W, H, '#1a0f16')
    # techo a dos aguas
    roof = 62 - (1 - np.abs(X - 240) / 240) * 72
    wall = (Y >= roof) & (Y < 168)
    log_h(L, wall, 2, 11, rng)
    ceil = Y < roof
    f = ((roof - Y) % 12) / 12
    L.paint(ceil, shade(.40 - .3 * f + .3 * (fbm(H, W, 24, 4, rng) - .5), BEAM, .5))
    L.paint(ceil & ((roof - Y) % 12 > 11), BEAM[0])
    for k, (o, c) in enumerate(((0, 4), (1, 3), (2, 3), (3, 2), (4, 2), (5, 2), (6, 1), (7, 0))):
        L.paint((np.floor(Y - roof) == o - 4), BEAM[c])
    tie = L.mrect(0, 40, W, 50) & (Y > roof - 2)                      # viga transversal
    L.paint(tie, shade(.86 - (Y - 40) / 14 + .3 * (fbm(H, W, 30, 3, rng) - .5), LOG, .5)); L.paint(tie & (Y == 49), BEAM[0]); L.paint(tie & (Y == 40), LOG[6])
    L.paint(L.mrect(237, 0, 244, 41), BEAM[2]); L.rect(237, 0, 238, 41, BEAM[4]); L.rect(243, 0, 244, 41, BEAM[0])
    # suelo en perspectiva
    fl = Y >= 168
    dep = (Y - 104).clip(40)
    u = (X - 240) / dep * 100
    pl = np.floor(u / 17).astype(int)
    tone = np.array([((i * 73 + 19) % 23) / 23 for i in range(-200, 201)])[pl + 200]
    grain = noise(H, 2400, 4, 22, rng)[Y, np.clip((u * 3 + 1200), 0, 2399).astype(int)]
    joint = (np.floor(2600 / dep + pl * 3.7) % 9 == 0) & (np.floor(2600 / (dep + 1) + pl * 3.7) % 9 != 0)
    L.paint(fl, shade(.34 + .26 * tone + .28 * (grain - .5) + .10 * np.exp(-((X - 240) / 120.) ** 2), FLOOR, .5))
    L.paint(fl & (((u / 17) % 1) < 1.0 / 17 * 100 / dep * 1.0) | (fl & joint), FLOOR[0])
    L.rect(0, 163, W, 169, LOG[4]); L.rect(0, 163, W, 164, LOG[6]); L.rect(0, 168, W, 170, LOG[0])

    # --- ventanal con el paisaje real del sauce
    wx0, wy0, wx1, wy1 = 24, 64, 144, 148
    base = Image.open(ROOT / 'assets/images/main/base.png').convert('RGB')
    crop = base.crop((160, 307, 160 + (wx1 - wx0) * 3, 307 + (wy1 - wy0) * 3)).resize((wx1 - wx0, wy1 - wy0), Image.BOX)
    view = np.zeros((H, W, 3), np.float32)
    view[wy0:wy1, wx0:wx1] = np.round(np.array(crop).astype(np.float32) / 10) * 10 * 1.12
    L.rect(wx0 - 7, wy0 - 7, wx1 + 7, wy1 + 7, LOG[0]); L.rect(wx0 - 6, wy0 - 6, wx1 + 6, wy1 + 6, LOG[5]); L.rect(wx0 - 4, wy0 - 4, wx1 + 4, wy1 + 4, LOG[3])
    L.paint(L.mrect(wx0, wy0, wx1, wy1), view)
    for x in (wx0 + 29, wx0 + 88):
        L.rect(x, wy0, x + 3, wy1, LOG[2]); L.rect(x, wy0, x + 1, wy1, LOG[5])
    L.rect(wx0, wy0 + 24, wx1, wy0 + 27, LOG[2]); L.rect(wx0, wy0 + 24, wx1, wy0 + 25, LOG[5])
    L.rect(wx0 - 1, wy0 - 1, wx1 + 1, wy0 + 1, LOG[1])
    L.rect(wx0 - 11, wy1 + 4, wx1 + 11, wy1 + 9, LOG[5]); L.rect(wx0 - 11, wy1 + 4, wx1 + 11, wy1 + 5, LOG[6]); L.rect(wx0 - 11, wy1 + 9, wx1 + 11, wy1 + 11, LOG[0])
    # cosas del alféizar
    for x, s in ((34, 1), (128, 1.2)):
        L.rect(x - 4, wy1 - 2, x + 5, wy1 + 4, '#b5613c'); L.rect(x - 5, wy1 - 3, x + 6, wy1 - 1, '#d88455')
        for k in range(26):
            a = rng.uniform(math.pi, 2 * math.pi); r = rng.uniform(1, 9 * s)
            L.rect(x + math.cos(a) * r, wy1 - 4 + math.sin(a) * r, x + math.cos(a) * r + 2, wy1 - 3 + math.sin(a) * r, GREEN[rng.integers(2, 6)])

    # --- chimenea de piedra
    br = L.mpoly([(202, 92), (212, 4), (268, 4), (278, 92)]) & (Y > 4)
    stones(L, br, rng, 120)
    fb = L.mrect(188, 92, 293, 170)
    stones(L, fb, rng, 170)
    L.rect(186, 92, 187, 170, LOG[0]); L.rect(293, 92, 295, 170, LOG[0])
    ox, oy = 240, 130                                                  # arco del hogar
    arch = (np.abs(X - ox) <= 37) & (Y >= 112) & (Y < 162) | (np.hypot((X - ox) / 37.5, (Y - 124) / 22) <= 1) & (Y < 125)
    outer = (np.abs(X - ox) <= 45) & (Y >= 124) & (Y < 164) | (np.hypot((X - ox) / 45.5, (Y - 124) / 30) <= 1) & (Y < 125)
    ang = np.arctan2(Y - 136, X - ox)
    vs = (np.floor(ang * 7.5) % 2) * .13 + .52 - (Y - 96) / 260
    L.paint(outer, shade(vs + .12 * (noise(H, W, 3, 3, rng) - .5), STONE, .4))
    L.paint(outer & ((ang * 7.5) % 1 < .13) & (Y < 138), STONE[0]); L.paint(outer & (Y > 138) & (Y % 9 == 0), STONE[0])
    iron = (np.abs(X - ox) <= 38) & (Y >= 124) & (Y < 163) | (np.hypot((X - ox) / 38.5, (Y - 124) / 23) <= 1) & (Y < 125)
    L.paint(iron, '#100c12')
    inside = (np.abs(X - ox) <= 35) & (Y >= 124) & (Y < 160) | (np.hypot((X - ox) / 35.5, (Y - 124) / 20) <= 1) & (Y < 125)
    L.paint(inside, shade(.15 + .75 * glow(H, W, ox, 160, 46, 52, 6, 0, 1), ramp('#170a0d #2a0f10 #471812 #6b2614 #8f3a18'), 0))
    for a, b, c, d in ((213, 157, 262, 151), (219, 151, 268, 157), (226, 149, 256, 148)):   # leños
        for o, col in ((0, '#5a3020'), (1, '#3b1d18'), (2, '#3b1d18'), (3, '#200f10'), (4, '#200f10')):
            L.line([(a, b + o - 1), (c, d + o - 1)], col)
    for x in range(214, 268, 3):
        L.px(x, 157 + (x % 2), '#ff8a35'); L.px(x + 1, 158, '#d6451d')
    hearth = L.mpoly([(182, 164), (298, 164), (306, 173), (174, 173)])
    stones(L, hearth, rng, 26); L.rect(174, 173, 307, 176, STONE[1]); L.rect(180, 163, 300, 164, STONE[6])
    # repisa
    L.rect(180, 86, 301, 94, LOG[4]); L.rect(180, 86, 301, 87, LOG[6]); L.rect(180, 92, 301, 94, LOG[1])
    for x in (188, 286):
        L.rect(x, 94, x + 7, 99, LOG[3]); L.rect(x, 98, x + 7, 100, LOG[1])
    fl_ = []
    for x, h in ((192, 10), (198, 6), (275, 8), (281, 12)):
        fl_.append(candle(L, x, 86, h))
    for x, c in ((206, '#7fae8f'), (261, '#c98f5a')):                    # frascos
        L.rect(x - 3, 77, x + 4, 86, c, .75); L.rect(x - 3, 77, x - 2, 86, '#e8f3ea', .7); L.rect(x - 2, 75, x + 3, 77, '#7d5238')
    L.rect(225, 64, 254, 86, '#3a2018'); L.rect(226, 65, 253, 85, '#d9a353'); L.rect(228, 67, 251, 83, '#8a5a35'); L.rect(229, 68, 250, 82, '#f4c9a0')   # foto
    L.rect(229, 76, 250, 82, '#8d6bb0'); L.ell(236, 74, 2.4, 2.8, '#8a5638'); L.ell(243, 73, 2.4, 2.8, '#e0aa82'); L.ell(236, 72, 3, 2, '#17101a'); L.rect(233, 72, 235, 78, '#17101a')
    L.ell(243, 71, 2.6, 1.6, '#2a1a1c'); L.rect(233, 78, 239, 82, '#f2e6cf'); L.rect(240, 77, 247, 82, '#22345f')
    L.sprite(246, 68, ['r.r', 'rrr', '.r.'], {'r': '#ff6f9f'})
    for x0, n in ((184, 22), (190, 12), (214, 9), (268, 10), (290, 14), (297, 25)):       # hiedra
        x = x0
        for j in range(n):
            x += rng.choice([-1, 0, 0, 1])
            x = min(max(x, x0 - 3), x0 + 3)
            L.px(x, 87 + j, GREEN[2])
            if j % 2 == 0:
                s = rng.choice([-1, 1]); c = GREEN[rng.integers(2, 6)]
                L.rect(x + s, 87 + j, x + s + 2, 89 + j, c)
    for x in range(183, 300, 2):
        if rng.random() < .55 and not 222 < x < 256:
            L.px(x, 86 + rng.integers(0, 2), GREEN[rng.integers(2, 5)])

    # --- cuadro de montañas
    L.rect(318, 47, 372, 79, '#22131a'); L.rect(319, 48, 371, 78, '#a8733f'); L.rect(321, 50, 369, 76, '#6b4326')
    pm = L.mrect(323, 52, 367, 74)
    L.paint(pm, shade((Y - 52) / 22, ramp('#31407c #5b5a9c #9a72ac #d995a6 #f5c39a'), .5))
    for px, py, c, s in ((333, 59, '#5a5a94', '#dfe2f4'), (355, 57, '#4a4a84', '#eef0fb'), (345, 62, '#33386c', '#b7bfe0')):
        L.paint(pm & (np.abs(X - px) < (Y - py) * 1.0), c); L.paint(pm & (np.abs(X - px) < (Y - py) * 1.0) & (Y < py + 4 + X % 3), s)
    L.paint(pm & (Y > 70 + np.sin(X * .6)), '#1f4a3f')

    # --- estantería
    L.rect(410, 58, 474, 170, LOG[1]); L.rect(412, 60, 472, 168, '#1d1016')
    L.rect(408, 56, 476, 60, LOG[5]); L.rect(408, 56, 476, 57, LOG[6])
    for y in (84, 108, 132, 156):
        L.rect(412, y, 472, y + 3, LOG[5]); L.rect(412, y + 3, 472, y + 5, LOG[0])
    L.rect(410, 60, 413, 170, LOG[4]); L.rect(471, 60, 474, 170, LOG[3])
    cols = ['#a5434b', '#3f6a9c', '#4d8a66', '#c98f45', '#7a558f', '#d9c7a0', '#2f4668', '#b86a48']
    for y, gaps in ((84, (440, 458)), (108, (414, 430)), (132, (446, 471)), (156, (428, 440))):
        x = 414
        while x < 469:
            w = int(rng.integers(3, 6)); h = int(rng.integers(12, 19))
            if not (gaps[0] - w < x < gaps[1]):
                c = np.array(hexrgb(cols[rng.integers(len(cols))]), np.float32)
                L.rect(x, y - h, min(x + w, 471), y, c * .85); L.rect(x, y - h, x + 1, y, c * 1.15); L.rect(x, y - h + 3, min(x + w, 471), y - h + 4, c * 1.3)
                L.rect(min(x + w, 471) - 1, y - h, min(x + w, 471), y, c * .55)
            x += w
    for x, y, hang in ((449, 84, 14), (422, 108, 10), (459, 132, 12)):
        L.rect(x - 4, y - 6, x + 5, y, '#d9cbb8'); L.rect(x + 3, y - 6, x + 5, y, '#a3917f')
        for _ in range(34):
            a = rng.uniform(math.pi * .95, math.pi * 2.05); r = rng.uniform(1, 8)
            L.rect(x + math.cos(a) * r, y - 7 + math.sin(a) * r * .9, x + math.cos(a) * r + 2, y - 6 + math.sin(a) * r * .9, GREEN[rng.integers(2, 6)])
        for s in (-5, 5):
            for j in range(hang):
                L.px(x + s + (j // 3) % 2, y - 4 + j, GREEN[3 + j % 2])
    L.ell(434, 151, 5, 5, '#3c6ea5'); L.rect(432, 149, 435, 152, '#6fae6a'); L.rect(433, 155, 436, 157, '#c9a24f')

    # --- tele y consola de madera
    L.rect(314, 140, 404, 144, LOG[5]); L.rect(314, 140, 404, 141, LOG[6]); L.rect(316, 144, 402, 172, LOG[3])
    for x in (319, 361):
        L.rect(x, 147, x + 38, 168, LOG[1]); L.rect(x + 1, 148, x + 37, 167, LOG[4]); L.rect(x + 1, 148, x + 37, 149, LOG[5])
    L.rect(354, 157, 356, 160, '#e6bd62'); L.rect(362, 157, 364, 160, '#e6bd62')
    for x in (318, 396):
        L.rect(x, 172, x + 4, 177, LOG[2])
    L.rect(326, 98, 386, 138, '#2a161a'); L.rect(327, 99, 385, 137, '#8a4f34'); L.rect(327, 99, 385, 101, '#b9764c'); L.rect(327, 135, 385, 137, '#57301f')
    L.rect(330, 102, 373, 134, '#241a24'); L.rect(332, 103, 371, 133, '#0e1424')
    L.rect(376, 104, 383, 111, '#d6b98c'); L.rect(379, 104, 380, 108, '#3a2320'); L.rect(376, 114, 383, 121, '#d6b98c'); L.rect(381, 117, 383, 118, '#3a2320')
    for y in range(124, 133, 2):
        L.rect(376, y, 383, y + 1, '#3f241d')
    L.rect(332, 138, 336, 140, '#2a161a'); L.rect(376, 138, 380, 140, '#2a161a')
    L.rect(350, 96, 362, 99, '#2a161a')
    for s, e in ((-1, 337), (1, 375)):
        L.line([(356, 96), (e, 82)], '#b9bccb'); L.px(e, 81, '#ffffff'); L.px(e, 82, '#eef0ff')
    L.rect(388, 133, 403, 140, '#d8d4e4'); L.rect(388, 138, 403, 140, '#8f8aa6'); L.rect(390, 135, 396, 136, '#5f5a78'); L.px(400, 135, '#ff6b6b')      # consola
    L.rect(316, 136, 326, 140, '#5b4a8a'); L.rect(316, 136, 326, 137, '#8d78c4'); L.px(318, 138, '#f2f2ff'); L.px(323, 138, '#ff8fb8'); L.line([(326, 139), (388, 139)], '#2a1a24')

    # --- lámparas (apagadas)
    L.rect(171, 100, 173, 174, '#3b2a35'); L.rect(171, 100, 172, 174, '#7a5f68'); L.ell(172, 174, 8, 2.4, '#3b2a35'); L.ell(172, 173, 7, 1.6, '#6a525c')
    L.poly([(166, 82), (178, 82), (183, 100), (161, 100)], '#8d7660'); L.poly([(166, 82), (170, 82), (166, 100), (161, 100)], '#a58d72'); L.rect(161, 99, 184, 101, '#6b5747')
    for x in (9, 158):
        L.rect(x - 1, 72, x + 5, 74, '#2c2230'); L.rect(x + 1, 74, x + 2, 80, '#4a3d4c'); L.poly([(x - 4, 84), (x + 1, 79), (x + 6, 84)], '#4a3d4c')
        L.rect(x - 4, 84, x + 7, 101, '#2c2230'); L.rect(x - 2, 86, x + 5, 99, '#5d5448'); L.rect(x + 1, 86, x + 2, 99, '#2c2230'); L.rect(x - 5, 100, x + 8, 102, '#4a3d4c')

    # --- alfombra
    d = np.hypot((X - 240) / 168, (Y - 226) / 41)
    rug = d < 1
    ringcol = [('#5b2436', .99), ('#d9b98c', .93), ('#8c3846', .88), ('#2f4668', .74), ('#d9b98c', .66), ('#8c3846', .62), ('#a84f4f', .40), ('#d9b98c', .14)]
    L.paint(np.hypot((X - 240) / 170, (Y - 229) / 42) < 1, '#150b10', .6)
    for c, r in ringcol:
        L.paint(d < r, c)
    a = np.arctan2((Y - 226) / 41, (X - 240) / 168)
    L.paint((np.abs(d - .81) < .035) & (np.cos(a * 34) > .2), '#e2b45c')
    L.paint((np.abs(d - .50) < .05) & (np.cos(a * 22) > .55), '#e9cfa4')
    L.paint(rug & ((X + Y) % 3 == 0), '#000000', .07)

    # --- sillón de lectura naranja (de lado, mirando al fuego)
    def soft(circles, light, rmp, k=.9, o=.0):
        m, v = blobs(H, W, circles, light)
        L.paint(m, shade(v * k + o + .10 * (noise(H, W, 2, 2, rng) - .5), rmp, .5)); return m
    L.ell(75, 221, 46, 6, '#12090d', .55)
    for x in (44, 100):
        L.rect(x, 208, x + 4, 222, LOG[2]); L.rect(x, 208, x + 1, 222, LOG[4])
    back = L.mpoly([(33, 158), (39, 151), (60, 150), (67, 156), (72, 204), (38, 208)])
    L.paint(back, shade(.40 + (X - 33) / 80 - (Y - 150) / 260 + .08 * (noise(H, W, 2, 2, rng) - .5), ORANGE, .4))
    for yy_ in (166, 181):
        L.px(54, yy_, ORANGE[0]); L.px(55, yy_, ORANGE[1]); L.px(62, yy_, ORANGE[0])
    seat = L.mpoly([(44, 186), (104, 184), (110, 190), (110, 211), (42, 213)])
    L.paint(seat, shade(.62 - (Y - 184) / 46 + .06 * (noise(H, W, 2, 2, rng) - .5), ORANGE, .4)); L.rect(44, 198, 110, 199, ORANGE[0])
    arm = L.mpoly([(40, 182), (46, 177), (96, 176), (102, 181), (101, 190), (96, 191), (95, 212), (42, 213)])
    L.paint(arm, shade(.78 - (Y - 176) / 44 + .06 * (noise(H, W, 2, 2, rng) - .5), ORANGE, .4)); L.line([(46, 190), (96, 190)], ORANGE[1]); L.line([(46, 177), (96, 176)], ORANGE[5])
    bl = L.mpoly([(36, 149), (58, 147), (66, 152), (70, 180), (63, 192), (52, 187), (44, 192), (36, 184)])        # manta
    L.paint(bl, shade(.72 - (Y - 148) / 90 + .18 * np.sin(X * .7 + Y * .12), ramp('#6f5a63 #9d8378 #cdb59b #eadabf #fbf1dc'), .3))
    L.paint(bl & ((Y % 12 < 2) | (np.abs((X - Y * .12) % 11) < 1.5)), '#b4615e', .65)
    for x in range(38, 68, 3):
        yy_ = int(np.nonzero(bl[:, x])[0].max()); L.rect(x, yy_ + 1, x + 1, yy_ + 4, '#eadabf')

    # --- mesa de centro
    L.ell(240, 190, 72, 6, '#12090d', .5)
    for x in (180, 296):
        L.rect(x, 182, x + 4, 197, LOG[2])
    top = L.mpoly([(184, 174), (296, 174), (306, 184), (174, 184)])
    L.paint(top, shade(.66 + .4 * (fbm(H, W, 22, 2, rng) - .5) - np.abs(X - 240) / 400, LOG, .4))
    L.rect(174, 184, 307, 188, LOG[2]); L.rect(174, 184, 307, 185, LOG[6])
    fl_.append(candle(L, 186, 181, jar=True)); fl_.append(candle(L, 198, 179, jar=True)); fl_.append(candle(L, 291, 181, jar=True))
    L.ell(240, 179, 10, 3, '#e9dfd0'); L.ell(240, 178.6, 8, 2, '#bfb09c')
    for x, c in ((235, '#d9743a'), (239, '#c24a35'), (243, '#e6a542')):
        L.ell(x, 177, 2.4, 1.4, c)
    L.rect(300, 173, 308, 181, '#e6e0ee')  # taza
    L.rect(306, 173, 308, 181, '#a9a0bd'); L.rect(301, 173, 307, 174, '#5a3324'); L.rect(308, 175, 310, 179, '#c9c0d8'); L.rect(301, 177, 305, 179, '#ff8fb8')

    # --- helecho en maceta
    px, py = 446, 214
    L.ell(px, 236, 20, 4, '#12090d', .5)
    L.poly([(px - 14, py), (px + 14, py), (px + 10, 237), (px - 10, 237)], '#a35a3c'); L.poly([(px + 5, py), (px + 14, py), (px + 10, 237), (px + 5, 237)], '#70382a'); L.rect(px - 16, py - 3, px + 17, py + 3, '#c67a52'); L.rect(px + 8, py - 3, px + 17, py + 3, '#8d4d37')
    fr = [(rng.uniform(-1, 1), rng.uniform(24, 40)) for _ in range(24)]
    for i, (a, ln) in enumerate(sorted(fr, key=lambda t: -abs(t[0]))):
        for j in range(int(ln)):
            t = j / ln
            x, y = px + a * ln * 1.05 * t, py - 3 - ln * 1.25 * t * (1 - .75 * t * (abs(a) + .25))
            c = GREEN[int(np.clip(1.5 + i / 9 + t * 1.5, 1, 5))]
            s = 3.6 * math.sin(math.pi * min(1, t + .12)) if j % 2 == 0 else 0
            L.px(x, y, GREEN[2])
            for k in range(int(s) + 1):
                L.px(x + k * .5, y + k, c); L.px(x - k, y + k * .4, c)
    # penumbra general en bandas
    vig = np.clip(np.hypot((X - 240) / 330, (Y - 140) / 210), 0, 1)
    k = 1.0 - .40 * np.round(vig ** 2 * 10) / 10
    mask = np.ones((H, W)); mask[wy0:wy1, wx0:wx1] = 0
    L.rgb *= np.where(mask > 0, k, 1)[..., None]
    L.rgb = L.rgb * np.where(mask > 0, 1, 1)[..., None] * np.array([1.0, .96, 1.02])
    return L, fl_


def lamps_on():
    L = Layer(W, H)
    L.poly([(166, 82), (178, 82), (183, 100), (161, 100)], '#ffc36a'); L.poly([(168, 84), (176, 84), (180, 100), (164, 100)], '#ffdf96'); L.poly([(170, 88), (175, 88), (177, 100), (167, 100)], '#fff4c8'); L.rect(161, 99, 184, 101, '#f0a04b')
    for x in (9, 158):
        L.rect(x - 2, 86, x + 5, 99, '#ffb04a'); L.rect(x - 1, 88, x + 4, 99, '#ffd980'); L.rect(x, 91, x + 3, 98, '#fff6cf')
    return L


def fire(rng):
    n, fw, fh = 8, 72, 58
    sheet = Image.new('RGBA', (fw * n, fh))
    per = 64
    g = [rng.random((per // c, fw // c + 3)) for c in (4, 8, 16)]
    y, x = np.mgrid[0:fh, 0:fw]

    def nz(k, c, sh):
        yy, xx = ((y + sh) % per) / c, x / c
        iy, ix = yy.astype(int), xx.astype(int)
        ty, tx = yy - iy, xx - ix
        ty, tx = ty * ty * (3 - 2 * ty), tx * tx * (3 - 2 * tx)
        G = g[k]; m = G.shape[0]
        a = G[iy % m, ix] * (1 - tx) + G[iy % m, ix + 1] * tx
        b = G[(iy + 1) % m, ix] * (1 - tx) + G[(iy + 1) % m, ix + 1] * tx
        return a * (1 - ty) + b * ty
    R = ramp('#8f2412 #c63d14 #ee6a1b #ff9a2e #ffc84f #ffe98e #fffbe0')
    for f in range(n):
        s = f * per // n
        t = .25 * nz(0, 4, s * 2) + .40 * nz(1, 8, s * 2) + .35 * nz(2, 16, s)
        hgt = (fh - 4 - y) / (fh - 6)
        sway = 2.2 * np.sin(y * .16 + f * math.tau / n)
        cx = np.abs(x - 36 + sway) / 31
        v = 1.18 - hgt * 1.12 - cx ** 2 * .75 + (t - .5) * 1.7
        v = np.where(y > fh - 6, v - .3, v)
        idx = np.floor(np.clip(v, 0, .999) * 9).astype(int) - 2
        arch = (np.abs(x - 36) <= 35) & (y >= 22) | (np.hypot((x - 36) / 35.5, (y - 22) / 20) <= 1)
        a = np.where((idx >= 0) & arch, np.where(idx == 0, 170, 255), 0).astype(np.uint8)
        im = np.dstack([R[np.clip(idx, 0, 6)].astype(np.uint8), a])
        sheet.paste(Image.fromarray(im, 'RGBA'), (f * fw, 0))
    return sheet, (204, 102, fw, fh)


def glass():
    L = Layer(W, H)
    arch = (np.abs(X - 240) <= 35) & (Y >= 124) & (Y < 160) | (np.hypot((X - 240) / 35.5, (Y - 124) / 20) <= 1) & (Y < 125)
    for o, w, a in ((-12, 5, .10), (-4, 2, .16), (26, 4, .10), (33, 1, .16)):
        L.paint(arch & ((X - 240 + (Y - 104) * .55 - o) >= 0) & ((X - 240 + (Y - 104) * .55 - o) < w), '#ffe9d0', a)
    L.rect(239, 104, 242, 160, '#17111a'); L.rect(239, 104, 240, 160, '#5d4a50')
    L.rect(235, 134, 237, 141, '#d9a853'); L.rect(244, 134, 246, 141, '#d9a853')
    return L


def person_rot(cx, cy, ang):
    c, s = math.cos(ang), math.sin(ang)
    return (X - cx) * c + (Y - cy) * s, -(X - cx) * s + (Y - cy) * c


def couple(pose, rng):
    """Vistos desde atrás: ella a la izquierda, él a la derecha."""
    L = Layer(W, H)
    if pose == 2:
        hx, hy, ha, mx, my, ma = 224, 163, .34, 256, 156, -.24
    else:
        hx, hy, ha, mx, my, ma = 213 + pose, 160 + pose, .03 + .05 * pose, 267 - pose, 156 + (1 - pose), -.02 - .04 * pose
    sk_h, sk_m = ramp('#3d2119 #5c3322 #7b472c #99603a'), ramp('#7d4c3a #b07756 #d79f78 #f2c39a')
    # --- él: buzo azul marino con capucha
    navy = ramp('#0b1126 #121b38 #1b294f #294070 #4a5f92')
    bx = 266 - (4 if pose == 2 else 0)
    u = (X - bx) / 33
    body = (np.abs(u) <= 1) & (Y >= 180 + 15 * np.abs(u) ** 2.6) & (Y < 212)
    L.paint(body, shade(.50 - .30 * np.abs(u) ** 1.5 - (Y - 180) / 90 + .10 * np.sin(X * .5 + Y * .1), navy, .4))
    neck = L.mpoly([(mx - 6, my + 10), (mx + 6, my + 10), (bx + 8, 186), (bx - 8, 186)])
    L.paint(neck, sk_m[1]); L.paint(neck & (X < (mx + bx) / 2 - 2), sk_m[2])
    hood = ((X - bx) / 18) ** 2 + ((Y - 187) / 8) ** 2 <= 1
    L.paint(hood, shade(.72 - (Y - 179) / 22 - np.abs(X - bx) / 70, navy, .3))
    L.paint((((X - bx) / 13) ** 2 + ((Y - 183) / 4) ** 2 <= 1) & (Y > 181), navy[0])
    # cabeza de él
    a, b = person_rot(mx, my, ma)
    for s in (-1, 1):
        e = ((a - s * 12.3) / 2.4) ** 2 + ((b - 3) / 4) ** 2 <= 1
        L.paint(e, sk_m[2] if s < 0 else sk_m[1])
    nape = (a / 10.5) ** 2 + ((b - 4) / 11) ** 2 <= 1
    L.paint(nape & (b > 4), sk_m[1])
    hair = (a / 12.6) ** 2 + ((b + 1.5) / 13.4) ** 2 <= 1 + .05 * np.sin(a * 2.2) + .03 * np.sin(b * 3)
    hair &= b < 8.5 + 1.2 * np.sin(a * 1.6)
    L.paint(hair, shade(.42 - b / 60 - (a / 12.6) ** 2 * .30 + .20 * np.sin(a * 1.1 + b * .35) * (b > -10), ramp('#0e090c #1c1214 #2e1e1c #46302a #674839'), .3))
    # --- ella: suéter crema
    cream = ramp('#6b5348 #9a7f6a #c9b091 #ead7b7 #fdf1d8')
    bx = 214 + (7 if pose == 2 else 0)
    u = (X - bx) / 29
    body = (np.abs(u) <= 1) & (Y >= 184 + 13 * np.abs(u) ** 2.4) & (Y < 212)
    L.paint(body, shade(.66 - .30 * np.abs(u) ** 1.6 - (Y - 184) / 70 + .14 * ((X + (Y // 3) % 2) % 4 < 2), cream, .3))
    # cabeza de ella: 3/4 trasero, se asoman mejilla, oreja y cuello
    a, b = person_rot(hx, hy, ha)
    nk = (np.abs(a - 3) < 5) & (b > 6) & (b < 23)
    L.paint(nk, sk_h[1])
    face = ((a - 5.2) / 10.8) ** 2 + ((b - 2) / 11) ** 2 <= 1
    L.paint(face, shade(.58 + (a - 10) / 14 - b / 60, sk_h, .2))
    wav = 1.9 * np.sin(b * .48 + .6) + .8 * np.sin(b * .95)
    cap = ((a + .5) / 13.2) ** 2 + ((b + 1) / 14) ** 2 <= 1
    cap &= ~((a > 8.8 + .10 * b) & (b > -5))
    side_l, side_r = -13.8 - np.clip(b, 0, 30) * .10 + wav, 8.6 + np.clip(b, 0, 30) * .13 + 1.2 * np.sin(b * .48 + 2)
    fall = (b > -1) & (b < 27 + 2.2 * np.sin(a * .9)) & (a > side_l) & (a < side_r)
    hair = cap | fall
    strand = np.sin((a + 1.7 * np.sin(b * .42 + .5)) * 1.25)
    L.paint(hair, shade(.30 + .26 * strand - .2 * (np.abs(a + 2) / 15) ** 2 + .12 * np.sin(b * .42 + 1.5) - .008 * b, ramp('#060509 #0e0b13 #1a1520 #2d2531 #4b3d48'), .25))
    # luz cálida del fuego: borde superior
    al = L.a > 0
    up = np.zeros_like(al); up[1:] = al[:-1]
    rim = al & ~up & (Y < 206)
    L.paint(rim, '#f29a4e', .78)
    r2 = np.zeros_like(rim); r2[1:] = rim[:-1]
    L.paint(r2 & al, '#c96a38', .62)
    r3 = np.zeros_like(rim); r3[1:] = r2[:-1]
    L.paint(r3 & al, '#a3502f', .34)
    # manta de cuadros compartida
    cxm = 240
    u = (X - cxm) / 62
    topy = 197 + 2.4 * np.sin(X * .10) - 6 * np.exp(-((X - 212 - (7 if pose == 2 else 0)) / 17.) ** 2) - 6 * np.exp(-((X - 267) / 18.) ** 2)
    boty = 220 + 3 * np.sin(X * .13 + 1) - 4 * u ** 2
    bl = (np.abs(u) < 1) & (Y >= topy) & (Y < boty)
    fold = .10 * np.sin(X * .35 + Y * .06)
    L.paint(bl, shade(.62 - (Y - 194) / 70 + fold, ramp('#3b1422 #641f30 #8f3040 #b84a50 #d8746a'), .2))
    gx = np.floor(X + 1.5 * np.sin(Y * .2)).astype(int)
    L.paint(bl & (gx % 14 < 4), '#26305c', .62); L.paint(bl & ((Y - np.floor(topy).astype(int)) % 12 < 3), '#26305c', .5)
    L.paint(bl & (gx % 14 == 9), '#f2d6a2', .8); L.paint(bl & ((Y - np.floor(topy).astype(int)) % 12 == 7), '#f2d6a2', .65)
    L.paint(bl & (np.floor(Y - topy) == 0), '#f5b878', .8)
    for x in range(180, 301, 3):
        ys = np.nonzero(bl[:, x])[0]
        if len(ys):
            L.rect(x, ys.max() + 1, x + 1, ys.max() + 4, '#e3bf92')
    return L


def sofa(rng):
    L = Layer(W, H)
    L.ell(240, 254, 112, 7, '#0d0609', .6)
    for x in (146, 326):
        L.rect(x, 246, x + 9, 257, LOG[1]); L.rect(x, 246, x + 2, 257, LOG[3])
    u = (X - 240) / 92
    back = (np.abs(u) <= 1) & (Y >= 197 - 1.5 * np.cos(u * 3) + 5 * np.abs(u) ** 9) & (Y < 250)
    tx = .10 * (noise(H, W, 2.5, 2.5, rng) - .5)
    L.paint(back, shade(.50 - (Y - 197) / 130 + .10 * np.cos(u * math.pi * 3) + tx, SOFA, .4))
    L.paint(back & (Y < 205), shade(.92 - (Y - 196) / 18 - .18 * np.abs(u) ** 2 + tx, SOFA, .4))
    L.paint(back & (Y == 205), SOFA[1]); L.paint(back & (Y == 206), SOFA[4], .5)
    for x in (209, 271):
        L.rect(x, 206, x + 1, 248, SOFA[1]); L.rect(x + 1, 206, x + 2, 248, SOFA[4], .5)
    for x in range(160, 322, 5):
        L.px(x, 245, '#d9a35c'); L.px(x, 246, '#6b4324')
    for s in (-1, 1):
        cx = 240 + s * 96
        roll = np.hypot((X - cx) / 13, (Y - 212) / 10) <= 1
        arm = (np.abs(X - cx) <= 11) & (Y >= 212) & (Y < 252) | roll
        L.paint(arm, shade(.70 - (Y - 203) / 70 - .20 * np.abs(X - cx + 3) / 12 + tx, SOFA, .4))
        L.paint(roll & ~(np.hypot((X - cx) / 11.5, (Y - 212) / 8.6) <= 1) & (Y > 212), SOFA[1])
        sp = np.hypot((X - cx) / 1.4, (Y - 212) / 1.2) <= 1
        L.paint(sp, SOFA[6]); L.paint(np.abs(np.hypot((X - cx) / 1.2, Y - 212) - 5.5) < .6, SOFA[2])
        L.paint((np.floor(Y - 203 - 3 * (np.abs(X - cx) / 11.) ** 2) == 0) & (np.abs(X - cx) < 10), '#f0a860', .6)
    return L


def cat(white, frame, rng):
    """Gato tumbado de perfil sobre el respaldo, con la cola colgando (48x40)."""
    L = Layer(48, 40)
    y, x = np.mgrid[0:40, 0:48]
    R = ramp('#8f86a3 #bcb2c6 #ded6e0 #f5eff2 #ffffff') if white else ramp('#07060b #100e17 #1c1826 #2e2838 #4b4152')
    br = .9 * frame
    body = ((x - 25) / 15) ** 2 + ((y - 13) / (7.4 + br)) ** 2 <= 1
    body &= y <= 18
    haunch = ((x - 34) / 8) ** 2 + ((y - 13) / (6.6 + br * .6)) ** 2 <= 1
    haunch &= y <= 18
    tex = .10 * np.sin(x * 1.3 + y * .8)
    tail = np.zeros((40, 48), bool)
    for i in range(46):
        t = i / 45
        tx, ty = 40 + 3.4 * math.sin(t * 2.6) - 2.5 * t * frame, 15 + 20 * t
        tail |= (x - tx) ** 2 + (y - ty) ** 2 <= (2.1 - .5 * t) ** 2
    L.paint(tail, shade(.5 + (40 - x) * .05, R, .2))
    L.paint(body, shade(.92 - (y - 5 + br) / 18 + tex, R, .3))
    L.paint(haunch, shade(.95 - (y - 6) / 17 - np.abs(x - 33) / 40 + tex, R, .3))
    paw = ((x - 9) / 6) ** 2 + ((y - 17) / 2) ** 2 <= 1
    L.paint(paw, R[3])
    head = ((x - 11) / 7.6) ** 2 + ((y - 11.5) / 6.2) ** 2 <= 1
    for pts in ([(5, 8), (5, 1), (11, 5)], [(11, 5), (16, 0), (18, 8)]):
        L.poly(pts, R[3]); L.line(pts[:2], R[4 if white else 4])
    L.poly([(13, 5), (15, 2), (16, 7)], '#f0a3b4' if white else '#5b3a4c')
    L.paint(head, shade(.95 - (y - 5) / 17 + .06 * np.sin(x * 2), R, .2))
    ey = '#4a3a55' if white else '#f3cf62'
    for px_, py_ in ((6, 11), (7, 12), (8, 12), (9, 11)):                # ojo cerrado
        L.px(px_, py_, ey)
    for px_, py_ in ((13, 11), (14, 12), (15, 11)):
        L.px(px_, py_, ey)
    L.px(10, 13, '#f08aa0'); L.px(11, 13, '#f08aa0')
    for wx_ in ((2, 13), (1, 14), (3, 15)):
        L.px(*wx_, '#ffffff' if white else '#8a8194', .7)
    al = L.a > 0
    up = np.zeros_like(al); up[1:] = al[:-1]
    L.paint(al & ~up & (y < 12), '#ffb672' if white else '#c9733f', .65 if white else .8)
    return L


def screen_game():
    fw, fh = 39, 30
    sheet = Image.new('RGBA', (fw * 4, fh))
    for f in range(4):
        L = Layer(fw, fh)
        y, x = np.mgrid[0:fh, 0:fw]
        L.paint(np.ones((fh, fw), bool), shade(y / fh, ramp('#1a1c50 #33307a #5b4699 #9463ad #d98bb4'), .5))
        for i, (sx, sy) in enumerate(((5, 4), (31, 6), (20, 2), (12, 10), (35, 14))):
            L.px(sx, sy, '#ffffff' if (i + f) % 3 else '#a9a6e0')
        for i, (px, py) in enumerate(((4, 26), (22, 19), (8, 11), (26, 5))):
            yy = (py + f * 2) % 32
            L.rect(px, yy, px + 11, yy + 2, '#6fd07a'); L.rect(px, yy + 2, px + 11, yy + 3, '#7a4f35')
        jy = (17, 12, 10, 13)[f]; jx = (9, 13, 18, 22)[f]
        L.ell(jx, jy, 4, 3.6, '#6f6f86'); L.ell(jx, jy, 3.3, 3, '#131318'); L.rect(jx - 2, jy - 1, jx, jy + 1, '#ffffff'); L.rect(jx + 1, jy - 1, jx + 3, jy + 1, '#ffffff'); L.px(jx - 1, jy, '#000000'); L.px(jx + 1, jy, '#000000')
        L.rgb[::3] *= .88
        sheet.paste(L.image(), (f * fw, 0))
    return sheet


def moonbeam():
    L = Layer(W, H)
    v = np.zeros((H, W))
    for x0 in (26, 66, 106):
        for k, (g, a) in enumerate(((0, .06), (3, .06), (7, .05), (11, .05))):
            m = L.mpoly([(x0 + g, 70), (x0 + 36 - g, 70), (x0 + 128 - g, 240), (x0 + 78 + g, 240)])
            v[m] = np.maximum(v[m], 0) + a
    fade = np.clip((Y - 92) / 60, 0, 1) * np.clip((236 - Y) / 60, 0, 1)
    v = v * np.round(fade * 8) / 8
    L.rgb[:] = hexrgb('#86a8ff'); L.a = v
    return L


def glow_png(name, w, h, color, bands, power):
    g = glow(h, w, (w - 1) / 2, (h - 1) / 2, w / 2, h / 2, bands, 0, power)
    L = Layer(w, h); L.rgb[:] = hexrgb(color); L.a = g
    save(L, name)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(77)
    R, flames = room(rng)
    save(R, 'room.png')
    save(sofa(rng), 'sofa.png')
    save(lamps_on(), 'lampsOn.png')
    sh, fpos = fire(rng)
    save(sh, 'fire.png')
    save(glass(), 'fireGlass.png')
    bx = (166, 138, 320, 228)
    cw, ch = bx[2] - bx[0], bx[3] - bx[1]
    im = Image.new('RGBA', (cw * 3, ch))
    for p in range(3):
        im.paste(couple(p, rng).image().crop(bx), (p * cw, 0))
    save(im, 'couple.png')
    for nom, wh in (('catWhite', True), ('catBlack', False)):
        im = Image.new('RGBA', (96, 40))
        for f in range(2):
            c = cat(wh, f, rng).image()
            im.paste(c if wh else c.transpose(Image.FLIP_LEFT_RIGHT), (f * 48, 0))
        save(im, nom + '.png')
    save(screen_game(), 'screenGame.png')
    save(moonbeam(), 'moonbeam.png')
    glow_png('glowFire.png', 420, 260, '#ff8a3c', 16, 1.7)
    glow_png('glowSmall.png', 96, 96, '#ffb765', 12, 1.8)
    glow_png('glowBlue.png', 96, 80, '#7fa8ff', 12, 1.8)
    data = {
        'ancho': W, 'alto': H,
        'fuego': {'x': fpos[0], 'y': fpos[1], 'w': fpos[2], 'h': fpos[3], 'n': 8, 'hot': [200, 100, 80, 46]},
        'pareja': {'x': bx[0], 'y': bx[1], 'w': cw, 'h': ch, 'hot': [194, 146, 92, 50], 'corazones': [240, 150]},
        'gatos': [{'id': 'catWhite', 'nombre': 'gatita blanca', 'x': 144, 'y': 180, 'w': 48, 'h': 40, 'hot': [146, 180, 46, 26]},
                  {'id': 'catBlack', 'nombre': 'gatito negro', 'x': 289, 'y': 180, 'w': 48, 'h': 40, 'hot': [289, 180, 46, 26]}],
        'tele': {'x': 332, 'y': 103, 'w': 39, 'h': 30, 'n': 4, 'hot': [326, 97, 60, 42]},
        'lamparas': [{'nombre': 'lámpara de pie', 'rect': [160, 80, 26, 22], 'x': 172, 'y': 94, 'hot': [160, 78, 25, 92]},
                     {'nombre': 'farol izquierdo', 'rect': [3, 80, 16, 24], 'x': 10, 'y': 93, 'hot': [0, 74, 22, 32]},
                     {'nombre': 'farol derecho', 'rect': [152, 80, 8 + 5, 24], 'x': 159, 'y': 93, 'hot': [146, 72, 14, 36]}],
        'velas': [[round(a, 1), round(b, 1)] for a, b in flames],
        'taza': [304, 171], 'ventana': [24, 64, 120, 84],
    }
    (ROOT / 'assets/data/interior.json').write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')
    return data


if __name__ == '__main__':
    main()
