"""Paisaje nocturno procedural (rejilla 1024x384, píxel x2 = 2048x768).

Crea tools/source/scene-art.png, las capas sueltas de assets/images/env/
y assets/data/scene.json (dónde está cada cosa dentro del dibujo).
"""
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image
from pxlib import Layer, bayer, blobs, fbm, glow, hexrgb, noise, ramp, shade

ROOT = Path(__file__).resolve().parent.parent
W, H, S = 1024, 384, 2
Y, X = np.mgrid[0:H, 0:W]
MOON = (668, 62, 29)

R_SKY = ramp('#090a26 #0d0e33 #131240 #1b184f #27205f #352a70 #48347f #613f8c #7f4e98 #a162a0 #c47ca6 #e29cab')
R_CLOUD = ramp('#231d57 #33286b #4a3582 #6a4799 #9161ae #bb84c2 #e2b0d4 #fbdde6')
R_M1 = ramp('#2c2a68 #383478 #4a4189 #5d4f98 #7562a6')
R_SNOW1 = ramp('#5a5a9e #7a7ab8 #a09fd0 #c9c6e6 #eeeaf8')
R_M2 = ramp('#191c4c #20265a #2a3369 #37437a #49588c')
R_SNOW2 = ramp('#3f5290 #5f78b0 #8aa3cd #b9cde6 #e8f3fb')
R_P = [ramp('#1b2a5c #213668 #2a4474 #355480 #43688d'),
       ramp('#0f1e42 #13294e #1a385a #234a66 #316173'),
       ramp('#08132a #0b1c36 #102841 #17384c #235058')]
R_GRASS = ramp('#081526 #0a1e2e #0d2b37 #123a3f #1a4d46 #25644c #377e52 #559b58 #82ba63')
R_DIRT = ramp('#1f1a2e #2f2639 #443544 #5f4a4f #7f6659 #a58a6b')
R_ROCK = ramp('#131634 #1d2146 #2b3159 #3e466d #586385 #7c8aa4')
R_WATER = ramp('#0c2350 #12346c #1a4b8c #2669ac #3d8fca #6cb9e4 #a9def5 #e6fafd')
R_BARK = ramp('#140d1c #21141f #341f28 #4c2e30 #69433a #8a5d47 #ad7f58')
R_LEAF = ramp('#07202e #0b3038 #114540 #1b6049 #2c8050 #4aa458 #7ac665 #b4e57f')
R_LOG = ramp('#1d1018 #321b20 #4d2b27 #6c3f2f #8d593a #b27c4c')
R_ROOF = ramp('#15122f #1f1a41 #2d2553 #403365 #584677 #77608c')


def peaks(L, lst, rock, snow, base, rng, snowdepth):
    """Montañas: cada pico tiene cresta, ladera con luna y nieve dentada."""
    tex = fbm(H, W, 22, 10, rng, 4)
    fine = fbm(H, W, 6, 5, rng, 2)
    edge = fbm(H, W, 26, 14, rng, 4) - .5
    for px, py, sl in lst:
        dy = Y - py
        rx = px + 14 * np.sin(dy * .07 + px) * np.clip(dy / 60, 0, 1) + 10 * (tex - .5) * np.clip(dy / 20, 0, 1)
        half = dy * sl
        m = (dy >= 0) & (Y < base) & (np.abs(X - px + edge * 26 * np.clip(dy / 30, 0, 1)) <= half + 1)
        toward = np.sign(MOON[0] - px) or 1
        side = np.clip((X - rx) * toward / 7, -1, 1)
        diag = np.sin((X * toward + Y * 1.5) * .16 + tex * 11)
        v = .46 + .30 * side + .20 * diag * np.clip(dy / 25, 0, 1) + .25 * (fine - .5)
        L.paint(m, shade(v - dy / 420, rock, .7))
        sn = m & (dy < snowdepth * (.55 + .95 * tex) + 10 * diag + 5 * side)
        L.paint(sn, shade(v + .08, snow, .7))


def pine(L, x, base, h, rmp, rng, lit=1, spread=.25):
    tiers = max(4, int(h / 9))
    for j in range(int(h)):
        t = j / h
        fr = (t * tiers) % 1
        hw = (t ** .85) * h * spread * (.55 + .5 * fr) + .4
        l, r = hw + rng.random() * 1.6, hw + rng.random() * 1.6
        y = int(base - h + j)
        if not 0 <= y < H:
            continue
        xs = np.arange(max(0, int(x - l)), min(W, int(x + r) + 1))
        if not len(xs):
            continue
        v = .30 + .30 * lit * (xs - x) / max(hw, 1) + .34 * (1 - fr) * (fr > .12) - .25 * (fr > .82) + rng.random(len(xs)) * .22
        idx = np.clip(v * (len(rmp) - 1) + .5, 0, len(rmp) - 1).astype(int)
        L.rgb[y, xs] = rmp[idx]
        L.a[y, xs] = 1
    L.rect(x - 1, base, x + 1, base + max(2, h * .06), rmp[0])


def ground_y(x):
    return 247 + 5 * math.sin(x * .011 + 1) + 3 * math.sin(x * .031)


def ribbon(L, pts, bump=None):
    """Máscara de cinta con ancho variable en horizontal + distancia normalizada."""
    d = np.full((H, W), 9.0)
    for (x0, y0, w0), (x1, y1, w1) in zip(pts, pts[1:]):
        n = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
        for i in range(0, n + 1, 2):
            t = i / n
            s = t * t * (3 - 2 * t)
            cx, cy, r = x0 + (x1 - x0) * s, y0 + (y1 - y0) * t, (w0 + (w1 - w0) * t) / 2
            a, b = max(0, int(cy - r)), min(H, int(cy + r + 1))
            c, e = max(0, int(cx - r * 1.4)), min(W, int(cx + r * 1.4 + 2))
            dd = np.hypot((X[a:b, c:e] - cx) / (r * 1.25), (Y[a:b, c:e] - cy) / (r * .62))
            d[a:b, c:e] = np.minimum(d[a:b, c:e], dd)
    if bump is not None:
        d = d + (bump - .5) * .5
    return d


def sky(rng):
    L = Layer(W, H, '#090a26')
    gm = np.hypot(X - MOON[0], (Y - MOON[1]) * 1.05)
    band = np.exp(-((Y - (150 - X * .13)) / 34.) ** 2) * fbm(H, W, 60, 30, rng, 4)
    v = (np.clip(Y / 250, 0, 1) ** 1.25) * .93 + .17 * np.exp(-gm / 80) + band * .12
    L.paint(np.ones((H, W), bool), shade(v, R_SKY, .95))
    for _ in range(330):                                   # polvo de estrellas tenue
        x, y = rng.integers(0, W), int(rng.random() ** 1.3 * 205)
        L.px(x, y, '#6f6bb5' if rng.random() < .7 else '#9a8fd0')
    for i in range(125):                                   # estrellas que titilan
        x, y = int(rng.integers(6, W - 6)), int(6 + rng.random() ** 1.2 * 165)
        if math.hypot(x - MOON[0], y - MOON[1]) < 52:
            continue
        c = ['#ffffff', '#fff3d1', '#d7e6ff'][rng.integers(3)]
        L.px(x, y, c)
        if i % 7 == 0:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                L.px(x + dx, y + dy, '#b9c4f5')
    mx, my, mr = MOON
    for r, al in ((52, .07), (43, .09), (36, .13)):
        L.ell(mx, my, r, r, '#ffe9d8', al)
    m = L.mell(mx, my, mr, mr)
    tex = fbm(H, W, 15, 13, rng, 3)
    d = np.hypot(X - mx + 7, Y - my + 7) / mr
    L.paint(m, shade(1.06 - d * .3 - np.clip(tex - .52, 0, 1) * 1.5, ramp('#b99fb9 #d8bfc6 #efdccd #fbf0d8 #fffbe9'), .5))
    for cx, cy, r in ((-9, -5, 5), (8, 7, 6), (5, -13, 3), (-12, 11, 3), (15, -4, 2.5)):
        L.ell(mx + cx, my + cy, r, r * .9, '#e3cfcb')
        L.ell(mx + cx + 1, my + cy + 1, r - 1.2, r * .9 - 1.2, '#efdfd2')
    return L


def clouds(rng):
    L = Layer(W, H)
    for cx, cy, w, n in ((412, 122, 92, 26), (560, 66, 48, 14), (556, 150, 80, 18), (790, 108, 76, 22), (930, 64, 88, 26), (985, 148, 74, 18),
                         (712, 88, 40, 10), (455, 40, 38, 10)):
        cs = []
        for _ in range(n):
            u = rng.uniform(-1, 1)
            r = w * .25 * (1 - abs(u) ** 1.7 * .75) * rng.uniform(.55, 1)
            cs.append((cx + u * w, cy - r * .42 * rng.uniform(0, 1.6), r))
            for _k in range(5):
                a = rng.uniform(math.pi, 2 * math.pi)
                cs.append((cs[-1 - _k][0] + math.cos(a) * r * .8, cs[-1 - _k][1] + math.sin(a) * r * .7, r * rng.uniform(.28, .5)))
        cs += [(cx + u * w * .95, cy + 1, w * .07) for u in np.linspace(-1, 1, 15)]
        lx = np.clip((MOON[0] - cx) / 180, -.8, .8)
        m, v = blobs(H, W, cs, (lx, -.75, .25))
        m &= Y < cy + 5 + 3 * np.sin(X * .13)
        near = math.exp(-abs(MOON[0] - cx) / 260)
        v = (v - .12 + .22 * (noise(H, W, 7, 4, rng) - .5)) * (.72 + .42 * near) - np.clip((Y - cy + 6) / 24, 0, .4)
        L.paint(m, shade(v, R_CLOUD, .8))
    for cy, x0, x1 in ((176, 330, 560), (184, 800, 1010), (132, 620, 700), (96, 300, 372)):   # jirones
        for k in range(4):
            a, b = x0 + rng.integers(0, 60), x1 - rng.integers(0, 60)
            L.rect(a, cy + k * 3, b, cy + k * 3 + 1, R_CLOUD[4 + k % 2], .55)
    return L


def mountains(rng):
    L = Layer(W, H)
    peaks(L, [(330, 138, 1.25), (395, 116, 1.1), (470, 98, 1.0), (548, 132, 1.2), (620, 112, 1.0), (705, 128, 1.2), (880, 106, 1.0), (960, 126, 1.2), (1020, 110, 1.1)],
          R_M1, R_SNOW1, 250, rng, 30)
    L.paint(L.a > 0, '#a373b0', .16)
    peaks(L, [(285, 172, 1.2), (430, 158, 1.15), (515, 172, 1.2), (590, 166, 1.2), (818, 136, 1.05), (758, 122, .92), (915, 160, 1.2), (1000, 164, 1.1)],
          R_M2, R_SNOW2, 255, rng, 30)
    fog = (L.a > 0) & (Y > 188)                             # bruma a ras de los pinos
    f = np.clip((Y - 188) / 60, 0, 1)
    L.paint(fog & (f > bayer(H, W) * 1.15), '#5d5aa0', .5)
    return L


def cliff_and_fall(rng):
    L = Layer(W, H)
    edge = fbm(H, W, 12, 16, rng, 3)
    m = (np.abs(X - 742) < 34 + (Y - 150) * .34 + (edge - .5) * 34) & (Y > 150 + np.abs(X - 742) * .42 + edge * 12) & (Y < 262)
    strata = np.sin(Y * .5 + edge * 12)
    col = fbm(H, W, 6, 22, rng, 3)
    v = .42 + .20 * strata + .55 * (col - .5) - np.abs(X - 735) / 260
    L.paint(m, shade(v, R_ROCK, .6))
    ms = m & (Y < 157 + np.abs(X - 742) * .42 + edge * 15)
    L.paint(ms, shade(v + .1, R_GRASS[3:8], .7))
    # caída: tramo alto, repisa y tramo ancho
    str_ = noise(H, W, 2.2, 19, rng)
    for cx, hw, y0, y1 in ((742, 10, 158, 199), (741, 18, 199, 251)):
        wob = 2 * np.sin(Y * .21)
        fm = (np.abs(X - cx - wob) < hw + (Y - y0) * .05) & (Y >= y0) & (Y < y1)
        vv = .40 + .75 * (str_ - .35) + .25 * np.clip((Y - y1 + 12) / 12, 0, 1) + .15 * np.clip((y0 + 4 - Y) / 4, 0, 1)
        L.paint(fm, shade(vv, R_WATER[1:], .6))
    for x, y, r in ((719, 203, 6), (764, 202, 7), (715, 251, 9), (768, 250, 10), (729, 201, 4), (754, 200, 4), (706, 256, 8), (780, 256, 8)):
        rm, rv = blobs(H, W, [(x, y, r)], (-.4, -.8, .5))
        L.paint(rm, shade(rv * .95, R_ROCK, .6))
    for _ in range(80):                                    # espuma
        x = 741 + rng.normal(0, 15)
        L.px(x, 249 + rng.integers(-2, 5), '#e6fafd' if rng.random() < .6 else '#a9def5')
    return L


STREAM = [(741, 250, 44), (738, 262, 34), (746, 280, 36), (760, 300, 46), (782, 322, 62), (806, 342, 100)]
PATH = [(508, 287, 18), (520, 298, 20), (580, 309, 24), (650, 308, 24), (705, 303, 22), (800, 303, 22), (850, 312, 26), (905, 336, 34), (960, 352, 40), (1030, 366, 52)]
PATH2 = [(556, 306, 22), (540, 326, 34), (556, 352, 50), (600, 392, 70)]
LAMPS = [(462, 318), (618, 298), (680, 336), (842, 300), (388, 346)]


def ground(rng):
    L = Layer(W, H)
    gy = np.array([ground_y(x) for x in range(W)])
    m = Y >= gy[None, :]
    big = fbm(H, W, 90, 18, rng, 4)
    light = np.zeros((H, W))
    for x, y in LAMPS:
        light += .42 * np.clip(1 - np.hypot((X - x) / 62, (Y - y) / 22), 0, 1)
    light += .40 * np.clip(1 - np.hypot((X - 508) / 120, (Y - 296) / 30), 0, 1)
    light += .30 * np.clip(1 - np.hypot((X - 935) / 70, (Y - 345) / 28), 0, 1)
    depth = np.clip((Y - 247) / 137, 0, 1)
    v = .33 + .34 * (big - .5) + light + .10 * np.sin(depth * 3.1) - .18 * np.clip((Y - 350) / 34, 0, 1)
    v -= .16 * np.clip(1 - np.hypot((X - 170) / 250, (Y - 320) / 60), 0, 1)   # sombra del sauce
    L.paint(m, shade(v, R_GRASS, .8))
    # agua
    bump = fbm(H, W, 9, 5, rng, 2)
    ds = ribbon(L, STREAM, bump)
    pond = np.hypot((X - 800) / 92, (Y - 348) / 23) + (fbm(H, W, 16, 8, rng, 2) - .5) * .3
    d = np.minimum(ds, pond)
    L.paint((d < 1.16) & m, shade(.42 + light * .6 + (bump - .5) * .6, R_ROCK, .8))
    water = (d < 1) & m
    rip = np.sin(Y * 1.15 + 3 * noise(H, W, 26, 6, rng) * 4)
    refl = np.exp(-((X - 800) / 26.) ** 2) * (Y > 326)
    vw = .20 + .13 * rip + .25 * np.clip(d - .55, 0, 1) + .55 * refl * (rip > .05) + .12 * (Y < 300) * (bump)
    L.paint(water, shade(vw, R_WATER, .55))
    for _ in range(46):                                     # destellos del estanque
        a, r = rng.uniform(0, 6.28), rng.uniform(.1, .82)
        L.px(800 + math.cos(a) * r * 86, 348 + math.sin(a) * r * 20, '#d8f4ff')
    for x, y, s in ((742, 352, 6), (752, 357, 5), (858, 356, 7), (846, 362, 5), (772, 364, 5), (868, 346, 4)):   # nenúfares
        L.ell(x, y, s, s * .42, '#1b6049'); L.ell(x, y - .6, s - 1, s * .3, '#37915a')
        L.px(x, y - 1, '#1b4a5e'); L.px(x + 1, y - 1, '#1b4a5e')
    for x, y in ((742, 350), (859, 353)):
        L.sprite(x - 2, y - 3, ['.p.p.', 'pPwPp', '.pPp.'], {'p': '#d774c4', 'P': '#f5a6dd', 'w': '#fff1c9'})
    # camino empedrado
    dp = np.minimum(ribbon(L, PATH, bump), ribbon(L, PATH2, bump))
    pm = (dp < 1) & m & ~water
    pts = np.stack([rng.uniform(370, W, 2600), rng.uniform(280, H, 2600)], 1)
    ys, xs = np.nonzero(pm)
    d2 = np.full(len(ys), 1e9); d1 = np.full(len(ys), 1e9); ide = np.zeros(len(ys), int)
    for i, (a, b) in enumerate(pts):
        q = ((xs - a) / 1.7) ** 2 + (ys - b) ** 2
        c = q < d1
        d2 = np.where(c, d1, np.minimum(d2, q)); ide = np.where(c, i, ide); d1 = np.where(c, q, d1)
    stone = np.zeros((H, W)); gap = np.zeros((H, W), bool)
    sv = rng.random(len(pts))
    stone[ys, xs] = .30 + .28 * sv[ide] - .05 * np.sign(ys - pts[ide, 1])
    gap[ys, xs] = np.sqrt(d2) - np.sqrt(d1) < .75
    vv = stone + light * .75 - .34 * gap - .12 * np.clip(dp - .7, 0, 1)
    L.paint(pm, shade(vv, R_DIRT, .5))
    # piedras de la orilla
    ys, xs = np.nonzero((np.abs(d - 1.08) < .03) & m)
    for k in rng.choice(len(ys), 70, replace=False):
        x, y = xs[k], ys[k]
        if 296 < y < 311:
            continue
        r = rng.uniform(1.6, 2.6 + (y - 247) / 40)
        rm, rv = blobs(H, W, [(x, y, r), (x + r * .8, y + .4, r * .7)], (-.3, -.8, .5))
        L.paint(rm, shade(rv, R_ROCK, .4))
    # briznas
    free = m & ~water & ~pm & (d > 1.15)
    for y in range(250, H, 1):
        k = (y - 247) / 137
        for x in rng.integers(0, W, int(30 + 34 * k)):
            if not free[y, x]:
                continue
            hgt = int(1 + rng.random() * (2 + 5 * k))
            i = int(np.clip(v[y, x] * 8 + rng.uniform(.1, 2.1), 1, 8))
            lean = rng.choice([-1, 0, 1])
            for j in range(hgt):
                L.px(x + (lean if j > hgt * .55 else 0), y - j, R_GRASS[min(8, i + (j == hgt - 1))])
    return L, free, light


def bridge():
    L = Layer(W, H)
    x0, x1 = 694, 812
    arc = lambda x: 303 - 13 * math.sin(math.pi * (x - x0) / (x1 - x0))
    for x in range(x0, x1):
        y = int(arc(x))
        L.rect(x, y + 12, x + 1, y + 17, '#2a1820')
        c = R_LOG[3 + (x // 6) % 2]
        L.rect(x, y, x + 1, y + 12, c if x % 6 else R_LOG[1])
        if x % 6 == 1:
            L.rect(x, y, x + 1, y + 12, R_LOG[5])
    for off, c, hi in ((0, 2, 4), (12, 3, 5)):                # barandas
        for x in range(x0, x1):
            y = int(arc(x)) + off
            L.px(x, y - 13, R_LOG[hi]); L.px(x, y - 12, R_LOG[c]); L.px(x, y - 11, R_LOG[1])
            if off:
                L.px(x, y - 6, R_LOG[c]); L.px(x, y - 5, R_LOG[1])
        for x in range(x0, x1 + 1, 19):
            y = int(arc(x)) + off
            L.rect(x - 1, y - 16, x + 3, y + 2, R_LOG[c]); L.rect(x - 1, y - 16, x, y + 2, R_LOG[hi]); L.rect(x - 2, y - 17, x + 4, y - 15, R_LOG[hi])
    return L


def cabin(rng):
    L = Layer(W, H)
    x0, x1, yb, yt = 418, 598, 286, 222
    n = fbm(H, W, 26, 2, rng, 3)
    body = L.mrect(x0, yt, x1, yb)
    logp = ((Y - yt) % 8) / 8
    v = .60 - .62 * np.abs(logp - .34) + .5 * (n - .5) - .12 * np.clip((yt + 16 - Y) / 16, 0, 1)
    L.paint(body, shade(v, R_LOG, .6))
    L.paint(body & ((Y - yt) % 8 == 7), R_LOG[0])
    for y in range(yt + 3, yb, 8):                           # cabezas de tronco
        for x in (x0 - 1, x1):
            L.ell(x, y, 4.2, 3.8, R_LOG[1]); L.ell(x, y, 3, 2.7, R_LOG[4]); L.ell(x, y, 1.2, 1, R_LOG[2])
    L.rect(x0 - 6, yb - 3, x1 + 6, yb + 4, '#262a49')          # zócalo de piedra
    for x in range(x0 - 6, x1 + 4, 8):
        L.rect(x + (x // 8 % 2), yb - 2, x + 7, yb + 3, R_ROCK[3 + (x // 8) % 2])
    # chimenea
    c0, c1 = 558, 582
    cm = L.mrect(c0, 128, c1, 206)
    L.paint(cm, shade(.5 + .55 * (noise(H, W, 7, 4, rng) - .5) - (X - c0) / 90, R_ROCK, .5))
    for y in range(128, 206, 6):
        L.rect(c0, y, c1, y + 1, R_ROCK[1])
        for x in range(c0 + (y // 6 % 2) * 4, c1, 8):
            L.rect(x, y, x + 1, y + 6, R_ROCK[1])
    L.rect(c0 - 3, 125, c1 + 3, 131, R_ROCK[4]); L.rect(c0 - 3, 130, c1 + 3, 132, R_ROCK[1])
    # techo largo
    roof = [(x0 - 18, yt + 8), (x0 + 22, 160), (x1 - 22, 160), (x1 + 18, yt + 8)]
    rm = L.mpoly(roof)
    row = (Y - 160) // 7
    off = (row % 2) * 4
    tile = ((X + off) // 8 * 37 + row * 91) % 17 / 17
    fr = ((Y - 160) % 7) / 7
    v = .36 + .22 * tile + .24 * (1 - fr) + (X - 508) / 900 - .04 * row / 8
    L.paint(rm, shade(v, R_ROOF, .5))
    L.paint(rm & (((Y - 160) % 7 == 6) | (((X + off) % 8 == 0) & ((Y - 160) % 7 > 2))), R_ROOF[0])
    L.rect(x0 + 20, 157, x1 - 20, 161, R_ROOF[5]); L.rect(x0 + 20, 160, x1 - 20, 162, R_ROOF[1])
    for x in range(x0 - 18, x1 + 18):
        L.rect(x, yt + 6, x + 1, yt + 10, R_LOG[4 if x % 9 else 2]); L.px(x, yt + 10, R_LOG[0])
    for _ in range(90):                                     # musgo
        x, y = rng.integers(x0 - 5, x1 + 5), yt + 5 - int(rng.exponential(5))
        if rm[y, x]:
            L.rect(x, y, x + rng.integers(1, 5), y + 1, R_LEAF[rng.integers(2, 5)])
    # frontón del porche
    g = [(462, 226), (508, 176), (554, 226)]
    L.poly([(456, 232), (508, 170), (560, 232)], R_ROOF[4]); L.poly([(461, 232), (508, 177), (555, 232)], R_LOG[1])
    gm = L.mpoly([(465, 232), (508, 182), (551, 232)])
    L.paint(gm, shade(.55 - .5 * np.abs(((X - 465) % 7) / 7 - .4) + .4 * (n - .5), R_LOG, .5))
    L.paint(gm & ((X - 465) % 7 == 6), R_LOG[0])
    for i, col in ((0, R_ROOF[5]), (1, R_ROOF[3]), (2, R_ROOF[1])):
        L.line([(454, 232 + i), (508, 168 + i), (562, 232 + i)], col)
    L.ell(508, 208, 9, 9, R_LOG[0]); L.ell(508, 208, 7, 7, '#ffc65a'); L.ell(507, 206, 4, 3.5, '#fff0a8')
    L.rect(507, 200, 509, 217, R_LOG[1]); L.rect(500, 207, 517, 209, R_LOG[1])
    # porche
    L.rect(462, 230, 554, 235, R_LOG[4]); L.rect(462, 234, 554, 236, R_LOG[0])
    for x in (465, 547):
        L.rect(x, 235, x + 5, 290, R_LOG[3]); L.rect(x, 235, x + 1, 290, R_LOG[5]); L.rect(x + 4, 235, x + 5, 290, R_LOG[1])
    # puerta
    L.rect(492, 240, 524, 287, R_LOG[0]); L.rect(494, 242, 522, 287, '#7a3f2e')
    L.ell(508, 242, 14, 5, '#7a3f2e')
    for x in range(494, 522, 7):
        L.rect(x, 242, x + 1, 287, '#4c2522'); L.rect(x + 1, 242, x + 2, 287, '#9c5a3c')
    L.rect(494, 250, 522, 252, '#2a1a24'); L.rect(494, 275, 522, 277, '#2a1a24')
    L.rect(503, 255, 513, 266, R_LOG[0]); L.rect(504, 256, 512, 265, '#ffd36a'); L.rect(507, 256, 508, 265, R_LOG[1]); L.rect(504, 260, 512, 261, R_LOG[1])
    L.rect(517, 264, 519, 267, '#ffe08a')
    # ventanas
    for wx in (428, 566):
        L.rect(wx - 2, 240, wx + 26, 268, R_LOG[0]); L.rect(wx - 1, 241, wx + 25, 267, R_LOG[5])
        wm = L.mrect(wx + 1, 243, wx + 23, 265)
        L.paint(wm, shade(1.05 - np.hypot(X - wx - 12, Y - 256) / 24, ramp('#d9692f #f08f3a #ffb64f #ffd876 #fff3b4'), .8))
        L.poly([(wx + 1, 243), (wx + 8, 243), (wx + 1, 262)], '#c95f3c'); L.poly([(wx + 22, 243), (wx + 15, 243), (wx + 22, 262)], '#c95f3c')
        L.rect(wx + 11, 243, wx + 13, 265, R_LOG[2]); L.rect(wx + 1, 253, wx + 23, 255, R_LOG[2])
        L.rect(wx - 3, 267, wx + 27, 273, R_LOG[2]); L.rect(wx - 3, 267, wx + 27, 268, R_LOG[4])
        for _ in range(26):
            x, y = wx + rng.integers(-3, 27), 266 - rng.integers(0, 5)
            L.px(x, y, R_LEAF[rng.integers(3, 7)])
        for k in range(7):
            x = wx - 1 + k * 4
            L.rect(x, 262 + k % 2, x + 2, 264 + k % 2, ['#ff8fb8', '#ffd1e6', '#c79bff'][k % 3])
    # escalones, leña, corona
    L.rect(480, 286, 536, 291, R_ROCK[4]); L.rect(480, 290, 536, 292, R_ROCK[1]); L.rect(474, 292, 542, 297, R_ROCK[3]); L.rect(474, 292, 542, 293, R_ROCK[5])
    for r in range(3):
        for k in range(5 - r):
            x, y = 608 + k * 7 + r * 3.5, 284 - r * 6
            L.ell(x, y, 3.6, 3.4, R_LOG[1]); L.ell(x, y, 2.8, 2.6, R_LOG[4]); L.px(x, y, R_LOG[2])
    # guirnalda de luces
    for (ax, ay), (bx, by), n_ in (((402, 232), (458, 233), 6), ((558, 233), (614, 232), 6)):
        for i in range(n_ + 1):
            t = i / n_
            x, y = ax + (bx - ax) * t, ay + 6 * math.sin(math.pi * t)
            L.rect(x - 1, y, x + 1, y + 2, '#ffe59a'); L.px(x - 1, y - 1, '#4c2e30'); L.px(x, y + 2, '#ffb04a')
    for i in range(1, 8):
        for sx in (-1, 1):
            t = i / 8
            x, y = 508 + sx * 52 * t, 172 + 62 * t
            L.rect(x - 1, y, x + 1, y + 2, '#ffe59a')
    return L


def lamp(L, x, y, h=34):
    L.rect(x - 1, y - h, x + 1, y, '#1b1733'); L.rect(x - 1, y - h, x, y, '#3d3763'); L.rect(x - 3, y - 2, x + 3, y, '#2a2548')
    L.rect(x - 4, y - h - 10, x + 4, y - h, '#1b1733'); L.rect(x - 3, y - h - 9, x + 3, y - h - 1, '#ffb347')
    L.rect(x - 2, y - h - 8, x + 2, y - h - 1, '#ffe08a'); L.rect(x - 1, y - h - 6, x + 1, y - h - 2, '#fffbe0')
    L.poly([(x - 5, y - h - 10), (x, y - h - 14), (x + 4, y - h - 10)], '#3d3763'); L.px(x - 1, y - h - 15, '#5a5288')


def mailbox():
    L = Layer(W, H)
    x, y = 915, 303
    L.rect(x - 4, y + 10, x + 4, y + 52, '#4d2b27'); L.rect(x - 4, y + 10, x - 2, y + 52, '#8d593a'); L.rect(x + 2, y + 10, x + 4, y + 52, '#321b20')
    L.poly([(x - 4, y + 24), (x - 14, y + 13), (x - 10, y + 13), (x - 3, y + 20)], '#6c3f2f')
    L.rect(x - 22, y + 10, x + 22, y + 14, '#6c3f2f'); L.rect(x - 22, y + 10, x + 22, y + 11, '#b27c4c')
    L.ell(x, y - 8, 22, 15, '#12255c'); L.rect(x - 22, y - 8, x + 23, y + 10, '#12255c')
    L.ell(x, y - 8, 20, 13, '#2f63c4'); L.rect(x - 20, y - 8, x + 21, y + 9, '#2f63c4')
    L.rect(x - 20, y + 4, x + 21, y + 9, '#234c9f'); L.ell(x - 4, y - 14, 13, 5, '#4f8ae4'); L.rect(x - 14, y - 18, x + 2, y - 17, '#9cc7ff')
    L.rect(x - 20, y - 6, x + 21, y - 5, '#4f8ae4')
    L.sprite(x - 6, y - 5, ['.RR...RR..', 'RrRR.RRRR.', 'RrRRRRRRR.', 'RRRRRRRRD.', '.RRRRRRD..', '..RRRRD...', '...RRD....', '....D.....'],
             {'R': '#ff6f9f', 'r': '#ffd0de', 'D': '#c43d78'})
    L.rect(x + 22, y - 18, x + 24, y, '#c43d4f'); L.rect(x + 22, y - 18, x + 31, y - 11, '#ff6b6b'); L.rect(x + 22, y - 18, x + 31, y - 17, '#ffb0a0')
    # farol colgado a la derecha
    px = 972
    L.rect(px, 280, px + 3, 354, '#4d2b27'); L.rect(px, 280, px + 1, 354, '#8d593a'); L.rect(px - 18, 284, px + 4, 286, '#6c3f2f')
    L.line([(px, 296), (px - 9, 286)], '#6c3f2f')
    lx = px - 16
    L.rect(lx, 286, lx + 1, 290, '#8a87a8')
    L.rect(lx - 5, 291, lx + 6, 304, '#1b1733'); L.rect(lx - 4, 292, lx + 5, 303, '#ffb347'); L.rect(lx - 2, 293, lx + 3, 303, '#ffe08a'); L.rect(lx - 1, 295, lx + 2, 302, '#fffbe0')
    L.poly([(lx - 6, 291), (lx, 287), (lx + 6, 291)], '#3d3763'); L.rect(lx - 5, 304, lx + 6, 305, '#3d3763')
    return L


HEART = (170, 236, 35, 33)                       # centro y semiejes (rejilla)


def heart_field(cx, cy, rx, ry):
    x = (X - cx) / rx * 1.16
    y = -(Y - cy) / ry * 1.12 + .12
    return (x * x + y * y - 1) ** 3 - x * x * y ** 3


def willow(rng):
    T = Layer(W, H)
    yy = np.arange(H)
    hw = 48 + 58 * np.clip((yy - 282) / 62, 0, 1) ** 2.1 + 10 * np.clip((165 - yy) / 40, 0, 1)
    cx = 170 + 5 * np.sin(yy * .022)
    wob = 4 * np.sin(yy * .09) + 2.5 * np.sin(yy * .21 + 1)
    L_, R_ = cx - hw - wob, cx + hw + 3 * np.sin(yy * .075 + 2)
    u = (X - L_[:, None]) / (R_ - L_)[:, None]
    root = 3 * np.abs(np.sin(X * .13)) + 3 * np.sin(X * .045)
    m = (u >= 0) & (u <= 1) & (Y > 96) & (Y < 340 + root - 14 * np.abs(u - .5))
    tw = noise(H, W, 40, 40, rng) * .5
    grain = noise(H, W * 2, 5, 34, rng)
    uu = np.clip(((u + tw * .22) * 150), 0, W * 2 - 1).astype(int)
    g = grain[Y, uu]
    g2 = noise(H, W * 2, 2.2, 13, rng)[Y, uu]
    ridge = np.abs(np.sin((u + tw * .24) * 30 + g * 5))
    v = .20 + .40 * np.sin(np.clip(u, 0, 1) * math.pi) ** .7 + .28 * (ridge - .5) + .22 * (g2 - .5) + .16 * (u - .45) - .2 * np.clip((150 - Y) / 45, 0, 1)
    T.paint(m, shade(v, R_BARK, .7))
    for x0, y0, x1, y1, w in ((140, 150, 40, 70, 26), (160, 145, 110, 40, 24), (180, 145, 215, 40, 25), (200, 150, 310, 72, 26), (205, 165, 345, 110, 14), (135, 165, 12, 112, 13)):
        for i in range(60):                                 # ramas gruesas
            t = i / 59
            x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * (1 - (1 - t) ** 1.7)
            r = w * (1 - t * .7) / 2
            mm = T.mell(x, y, r, r)
            T.paint(mm, shade(.34 - .5 * (Y - y) / w + .25 * (g2 - .5), R_BARK, .6))
    for k in range(13):                                     # raíces
        a = -1 + 2 * k / 12
        x, y = 170 + a * 86, 322 + 10 * (1 - abs(a))
        for i in range(30):
            t = i / 29
            xx, yy2 = x + a * 52 * t, y + 15 * t * (1 - .35 * abs(a)) + 3 * math.sin(t * 5 + k)
            r = 6.5 * (1 - t) + 1
            mm = T.mell(xx, yy2, r * 1.2, r)
            T.paint(mm, shade(.42 - .10 * (Y - yy2) / r * 2 + .25 * (g2 - .5), R_BARK, .6))
    for _ in range(170):                                    # musgo
        x, y = rng.integers(78, 262), int(336 - rng.exponential(15))
        if 0 <= y < H and T.a[y, x] and abs(x - 170) > 10:
            T.rect(x, y, x + rng.integers(1, 5), y + 1, R_LEAF[rng.integers(2, 5)])
    # corazón tallado
    f = heart_field(*HEART)
    big = heart_field(HEART[0], HEART[1], HEART[2] * 1.09, HEART[3] * 1.09)
    inn = heart_field(HEART[0], HEART[1] + 1, HEART[2] * .91, HEART[3] * .91)
    T.paint((big < 0), R_BARK[0])
    T.paint((big < 0) & (heart_field(HEART[0] + 1, HEART[1] + 2, HEART[2] * 1.05, HEART[3] * 1.05) > 0) & (Y > HEART[1]), R_BARK[5])
    T.paint(f < 0, '#c98a4e')
    T.paint((f < 0) & (heart_field(HEART[0] + 1, HEART[1] + 2, HEART[2], HEART[3]) < 0), '#7d4b33')
    wood = shade(.44 + .30 * (noise(H, W, 26, 3, rng) - .5), ramp('#2b1821 #38202a #482a2e #5a3733'), .7)
    T.paint(inn < 0, wood)
    # ------ follaje
    F = Layer(W, H)
    cs = []
    for _ in range(420):
        a = rng.uniform(math.pi * 1.0, math.pi * 2.0)
        q = math.sqrt(rng.random())
        x, y = 172 + math.cos(a) * 178 * q, 112 + math.sin(a) * 96 * q
        cs.append((x, y, rng.uniform(9, 17)))
    back, v = blobs(H, W, cs, (.55, -.75, .3))
    leafn = noise(H, W, 2.6, 2.2, rng)
    leafb = noise(H, W, 7, 6, rng)
    halo = (np.abs(X - 172) < 178 * np.clip(1.06 - (Y - 250) / 900, 0, 1)) & (Y > 90) & (Y < 236 + 14 * noise(H, W, 9, 9, rng))
    F.paint(halo & (T.a < 1), shade(.06 + .22 * noise(H, W, 5, 22, rng), R_LEAF, .8), .8)
    F.paint(back, shade(v * .62 - .08 + .75 * (leafn - .5) + .45 * (leafb - .5), R_LEAF, .8))
    strands = []
    for i in range(640):
        a = rng.uniform(-1, 1)
        x = 172 + a * 186
        top = 108 - 92 * math.sqrt(max(0, 1 - a * a)) * rng.uniform(.0, 1) + rng.uniform(-4, 14)
        d = i / 640
        near = abs(x - 170) < 60
        Lg = rng.uniform(95, 215) * (1 - .18 * abs(a))
        if near:
            Lg = max(14, rng.uniform(150, 187) - top + (abs(x - 170) / 60) ** 3 * 26)
        strands.append((d, x, top, Lg, a))
    for d, x, top, Lg, a in strands:
        ph, sw = rng.uniform(0, 6), rng.uniform(1, 4)
        bright = -.14 + .50 * d + .13 * (x - 172) / 180
        end = min(top + Lg, 338)
        n = int(end - top)
        for j in range(n):
            t = j / max(n, 1)
            xx = x + a * 16 * t ** .7 + sw * math.sin(j * .035 + ph) * t
            yy2 = top + j
            b = bright + .26 * (1 - abs(2 * t - .7)) + rng.uniform(-.06, .1)
            c = R_LEAF[int(np.clip(b * 8, 0, 7))]
            if j % 5 < 3:
                F.px(xx, yy2, R_LEAF[int(np.clip(b * 8 - 1.2, 0, 7))])
            if j % 4 == 0:                                  # hojitas alternas
                s = 1 if (j // 4) % 2 else -1
                F.px(xx + s, yy2, c); F.px(xx + s, yy2 + 1, c); F.px(xx + 2 * s, yy2 + 1, c); F.px(xx + 2 * s, yy2 + 2, R_LEAF[int(np.clip(b * 8 + .9, 0, 7))])
    return T, F


def flowers(L, free, rng):
    pal = [('#ff7ac4', '#ffd0ee'), ('#6fb8ff', '#d8f0ff'), ('#b98cff', '#ecd9ff'), ('#ffd76a', '#fffbd0'), ('#62e6e0', '#dcfffa')]
    n = 0
    while n < 330:
        x, y = int(rng.integers(4, W - 4)), int(262 + rng.random() ** .75 * 118)
        if not free[y, x] or (90 < x < 252 and y < 336) or (404 < x < 632 and y < 300):
            continue
        n += 1
        c, w = pal[(x // 70 + rng.integers(0, 3)) % 5]
        k = (y - 250) / 130
        st = int(2 + 5 * k)
        L.rect(x, y - st, x + 1, y, '#2f7f55')
        o = '#%02x%02x%02x' % tuple(int(v * .66) for v in hexrgb(c))          # pétalo en sombra
        pal_f = {'c': c, 'w': w, 'o': o, 'y': '#ffe9a0' if c != '#ffd76a' else '#e08a3c'}
        if k < .30:
            L.sprite(x - 1, y - st - 2, ['.c.', 'cwc', '.o.'], pal_f)
        elif k < .72 or rng.random() < .5:
            L.px(x + 1, y - 1, '#37915a')
            L.sprite(x - 2, y - st - 3, [['.cwc.', 'ccycc', '.oco.'], ['.c.c.', 'cwywc', '.coc.', '..o..']][n % 2], pal_f)
        else:
            L.px(x - 1, y - 2, '#37915a'); L.px(x - 2, y - 3, '#37915a'); L.px(x + 1, y - 3, '#37915a')
            L.sprite(x - 3, y - st - 5, [['..ccc..', '.cwcwc.', 'ccwywcc', 'ocwywco', '.occco.', '..o.o..'],
                                         ['.cc.cc.', 'cwwcwwc', '.ccycc.', 'ccwcwcc', '.oc.co.']][n % 2], pal_f)


CONEJO = [['...ww..ww......', '...wp..wp......', '...wp..wp......', '...wp.wwp......'], ['..ww....ww.....', '..wp...wwp.....', '...wp..wp......', '...wp.wwp......']]
CUERPO = ['..wwwwwww......', '.wwwwwwwww.....', '.wwewwwwwwwww..', '.nwwwwwwwwwwww.', '..wwwwwwwwwwwwW', '...wwwwwwwwwwWW', '...wwsswwwwwww.', '...www.sswwwww.', '..wwww..wwwww..']
PCON = {'w': '#e9e2f5', 'p': '#f3a9c4', 'e': '#2a1a3c', 'n': '#f58fb0', 's': '#b9aed6', 'W': '#ffffff'}
# escondites: x, y de las patas, mira a la derecha, capas que lo tapan, a dónde sale cuando lo encuentran
ESCONDITES = [(632, 288, 0, 'detalles', (650, 314)), (391, 285, 1, 'detalles', (372, 308)), (829, 287, 0, 'detalles', (852, 320)),
              (877, 285, 1, 'detalles', (872, 305)), (992, 289, 0, 'detalles', (986, 320)), (615, 277, 1, 'cabana', (644, 324)),
              (907, 352, 0, 'buzon', (890, 370)), (74, 324, 0, 'sauce_tronco', (48, 352)), (798, 294, 1, 'puente', (838, 312)),
              (408, 285, 0, 'cabana', (396, 318)), (258, 325, 1, 'sauce_tronco', (296, 346))]


def conejos(layers):
    """Una celda por escondite con solo lo que se alcanza a ver; y el conejo entero aparte."""
    cw, ch = 19, 16
    tira, datos = Image.new('RGBA', (cw * 2 * len(ESCONDITES), ch * 2 * 2)), []
    for i, (x, y, der, capa, sale) in enumerate(ESCONDITES):
        tapa = layers[capa].a > 0
        tapa = tapa | (layers['flores'].a > 0)
        for f in (0, 1):
            L = Layer(W, H)
            filas = CONEJO[f] + CUERPO
            L.sprite(x, y - 13, [r[::-1] for r in filas] if der else filas, PCON)
            total = L.a.sum()
            L.a[tapa] = 0
            tira.paste(L.image(2).crop((x * 2 - 4, (y - 14) * 2, x * 2 - 4 + cw * 2, (y - 14 + ch) * 2)), (i * cw * 2, f * ch * 2))
        datos.append({'x': x * 2 - 4, 'y': (y - 14) * 2, 'w': cw * 2, 'h': ch * 2, 'der': der, 'sale': [sale[0] * 2, sale[1] * 2], 'visto': round(float(L.a.sum() / total), 2)})
    tira.save(ROOT / 'assets/images/main/escondites.png', optimize=True)
    E_ = Image.new('RGBA', (68, 32))
    for f in (0, 1):
        L = Layer(17, 16); L.sprite(1, 2, CONEJO[f] + CUERPO, PCON); E_.paste(L.image(2), (f * 34, 0))
    E_.save(ROOT / 'assets/images/main/conejo.png', optimize=True)
    return datos


def nevado(layers):
    """Capa de nieve para Navidad: se posa en todo lo que mira hacia arriba."""
    rng = np.random.default_rng(25)
    S_ = Layer(W, H)
    n1, n2 = noise(H, W, 5, 5, rng), fbm(H, W, 34, 9, rng, 3)
    blanco = ramp('#7f93c8 #aebfe4 #d5e0f5 #f3f8ff')
    grosor = {'pinos': 2, 'cascada': 4, 'cabana': 4, 'puente': 2, 'detalles': 3, 'buzon': 4, 'sauce_tronco': 2}
    for k, L in layers.items():
        a = L.a > 0
        S_.a[a] = 0                                         # lo que está delante tapa la nieve de atrás
        if k == 'suelo':
            agua = (np.hypot((X - 800) / 97, (Y - 348) / 26) < 1) | (L.rgb[..., 2] > L.rgb[..., 1] + 22)
            m = a & ~agua & (n2 + .22 * n1 > .50) & (bayer(H, W) > (Y - 350) / 30)
            S_.paint(m, shade(.28 + .75 * n2 - np.clip((Y - 340) / 120, 0, .3), blanco, .9))
        if k in grosor:
            prof = np.zeros((H, W), int)
            for d in range(1, grosor[k] + 1):
                arr = np.zeros_like(a); arr[d:] = a[:-d]
                prof[a & ~arr & (prof == 0)] = d
            m = (prof > 0) & (prof <= 1 + grosor[k] * n1)
            S_.paint(m, shade(1.05 - prof * .16, blanco, .4))
        if k == 'pinos':
            lum = L.rgb.sum(2)
            S_.paint(a & (lum > 235) & (n1 > .35) & (Y > 170), shade(.2 + lum / 520, blanco, .6))
        if k == 'cabana':
            techo = L.mpoly([(400, 230), (440, 160), (576, 160), (616, 230)]) & ~L.mpoly([(452, 236), (508, 170), (564, 236)])
            porche = (np.abs(np.abs(X - 508) * 1.15 - (Y - 170)) < 3) & (Y > 168) & (Y < 232)
            S_.paint(techo & a & (n2 + .25 * n1 > .34 + np.clip((Y - 170) / 260, 0, 1)), shade(.95 - ((Y - 160) % 7) / 16, blanco, .6))
            S_.paint(porche & a, '#f3f8ff')
    S_.image().save(ROOT / 'assets/images/main/nevado.png', optimize=True)


def main():
    rng = np.random.default_rng(2207)
    layers = {}
    layers['cielo'] = sky(rng)
    layers['nubes'] = clouds(rng)
    layers['montanas'] = mountains(rng)
    P = Layer(W, H)
    for k, (n, lo, hi, dy) in enumerate(((190, 26, 46, 2), (120, 40, 68, 5), (46, 58, 104, 9))):
        for x in np.sort(rng.uniform(-10, W + 10, n)):
            gap = 64 if k else 30
            if abs(x - 742) < gap and k:
                continue
            if k == 2 and 400 < x < 640:
                continue
            h = rng.uniform(lo, hi) * (1.12 if x > 850 else 1)
            pine(P, int(x), int(ground_y(x) + dy + rng.uniform(0, 4)), h, R_P[k], rng, 1 if x < MOON[0] else -1)
        if k == 0:
            P.paint((P.a > 0) & (Y > 226) & (bayer(H, W) < (Y - 226) / 40), '#4a5a98', .5)
    layers['pinos'] = P
    layers['cascada'] = cliff_and_fall(rng)
    G, free, light = ground(rng)
    layers['suelo'] = G
    layers['cabana'] = cabin(rng)
    layers['puente'] = bridge()
    D = Layer(W, H)
    for x, y in LAMPS:
        lamp(D, x, y)
    for x, y, r in ((640, 290, 9), (398, 288, 10), (836, 288, 8), (884, 286, 9), (1000, 296, 12)):   # arbustos
        m, v = blobs(H, W, [(x + rng.uniform(-r, r), y - rng.uniform(0, r * .6), r * rng.uniform(.5, .8)) for _ in range(7)], (.2, -.8, .4))
        D.paint(m, shade(v * .8 + .5 * (noise(H, W, 2, 2, rng) - .5), R_LEAF[:7], .8))
    layers['detalles'] = D
    layers['buzon'] = mailbox()
    T, F = willow(rng)
    layers['sauce_tronco'], layers['sauce_hojas'] = T, F
    N = Layer(W, H)
    free &= ~((np.hypot((X - 915) / 14, (Y - 354) / 8) < 1) | (T.a > 0))
    for k in ('detalles', 'buzon', 'puente', 'cabana'):      # ninguna flor delante de las cosas
        o = layers[k].a > 0
        for dy in range(0, 14):
            free[dy:][o[:H - dy]] = False
            for dx in (-3, 3):
                free[dy:] &= ~np.roll(o, dx, 1)[:H - dy]
    flowers(N, free, rng)
    # hierba alta del primer plano
    for x in rng.integers(0, W, 900):
        y, h = H - 1, int(rng.exponential(5) + 4)
        l = rng.choice([-1, 1])
        for j in range(min(h, 22)):
            N.px(x + int(l * (j / 7) ** 1.6), y - j, R_GRASS[min(5, 1 + j // 5)])
    layers['flores'] = N

    escond = conejos(layers)
    nevado(layers)
    art = Layer(W, H, '#000000')
    for k, L in layers.items():
        art.over(L)
        L.image().save(ROOT / f'assets/images/env/{k}.png', optimize=True)
    # luz cálida horneada en bandas
    warm = np.array([255, 150, 60], np.float32)
    for x, y, rx, ry, a in [(lx, ly - 38, 34, 30, .30) for lx, ly in LAMPS] + [(440, 256, 42, 34, .26), (578, 256, 42, 34, .26), (508, 258, 60, 42, .22), (956, 298, 48, 42, .34)]:
        g = glow(H, W, x, y, rx, ry, 6, .8)[..., None] * a
        art.rgb = art.rgb + (255 - art.rgb) * g * warm / 255
    art.rgb = np.round(art.rgb / 3) * 3
    art.image(S).convert('RGB').save(ROOT / 'tools/source/scene-art.png', optimize=True)

    from gen_main_art import huella
    h = huella(np.array(Image.open(ROOT / 'tools/source/scene-art.png').convert('RGB')))
    q = lambda *v: [int(round(i * S)) for i in v]
    scene = {
        '_nota': 'Coordenadas sobre tools/source/scene-art.png. Si cambias la imagen, ajusta estos valores y ejecuta generate_assets.py',
        'huella': h,
        'ancho': W * S, 'alto': H * S,
        'botonesPorBorrar': [],
        'luna': {'x': MOON[0] * S, 'y': MOON[1] * S, 'r': MOON[2] * S},
        'corazon': {'x': HEART[0] * S, 'y': HEART[1] * S, 'rx': HEART[2] * S, 'ry': HEART[3] * S},
        'textoOriginal': None,
        'sauce': {'caja': q(0, 4, 384, 344), 'hojasHasta': 500, 'troncoCentral': q(118, 186, 222, 344)},
        'agua': [q(728, 156, 758, 200), q(716, 199, 768, 254), q(712, 252, 800, 292)],
        'cabana': {'rect': q(400, 168, 616, 296), 'puerta': q(492, 240, 524, 288)},
        'chimenea': {'x': 570 * S, 'y': 124 * S},
        'buzon': {'rect': q(890, 272, 980, 356), 'sobre': q(915, 280), 'corazon': q(914, 301), 'farol': q(956, 298)},
        'estanque': q(702, 322, 896, 374),
        'remanso': q(696, 290, 900, 376),
        'escondites': escond,
        'cieloHasta': 190 * S,
        'flores': q(0, 252, W, H),
    }
    (ROOT / 'assets/data/scene.json').write_text(json.dumps(scene, indent=1, ensure_ascii=False), encoding='utf-8')


if __name__ == '__main__':
    main()
