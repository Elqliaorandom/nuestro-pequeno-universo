"""Objetos sueltos: iconos de la interfaz, sobre, corazones, favicon y sprites del juego."""
import math
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from pxlib import Layer, blobs, fbm, ramp, shade

ROOT = Path(__file__).resolve().parent.parent
UI = ROOT / 'assets/images/ui'

ICONOS = {   # el orden define el número de icono en styles.css (--i)
 'musica': '''......######|......######|......#....#|......#....#|......#....#|......#....#|...####.####|..##########|..##########|...###..###.|............|............''',
 'bosque': '''.....##.....|....####....|...######...|..########..|....####....|...######...|..########..|.##########.|############|.....##.....|.....##.....|............''',
 'cartas': '''............|############|##........##|#.##....##.#|#...####...#|#....##....#|#..........#|#..........#|#..........#|############|............|............''',
 'sonido': '''.....#......|....##...#..|...###....#.|######.#..#.|######..#.#.|######..#.#.|######..#.#.|######.#..#.|...###....#.|....##...#..|.....#......|............''',
 'silencio': '''.....#......|....##......|...###......|######.#...#|######..#.#.|######...#..|######..#.#.|######.#...#|...###......|....##......|.....#......|............''',
 'ajustes': '''....####....|.##.####.##.|.##########.|..###..###..|####....####|###......###|###......###|####....####|..###..###..|.##########.|.##.####.##.|....####....''',
 'play': '''..##........|..####......|..######....|..########..|..##########|..##########|..########..|..######....|..####......|..##........|............|............''',
 'pausa': '''.###....###.|.###....###.|.###....###.|.###....###.|.###....###.|.###....###.|.###....###.|.###....###.|.###....###.|.###....###.|............|............''',
 'anterior': '''##........##|##......####|##....######|##..########|############|############|##..########|##....######|##......####|##........##|............|............''',
 'siguiente': '''##........##|####......##|######....##|########..##|############|############|########..##|######....##|####......##|##........##|............|............''',
 'aleatorio': '''.........#..|###.....###.|####...#####|...##.##.#..|....###.....|.....#......|....###.....|...##.##.#..|####...#####|###.....###.|.........#..|............''',
 'repetir': '''........#...|.##########.|##......##.#|##......#..#|##..........|............|..........##|#..#......##|#.##......##|.##########.|...#........|............''',
 'repetir1': '''........#...|.##########.|##...#..##.#|##..##..#..#|##...#......|.....#......|.....#....##|#..#.###..##|#.##......##|.##########.|...#........|............''',
 'cerrar': '''............|.##......##.|.###....###.|..###..###..|...######...|....####....|....####....|...######...|..###..###..|.###....###.|.##......##.|............''',
 'abajo': '''............|............|##........##|###......###|.###....###.|..###..###..|...######...|....####....|.....##.....|............|............|............''',
 'salir': '''######......|#....#......|#....#..#...|#....#..##..|#....#######|#....########|#....#######|#....#..##..|#....#..#...|#....#......|######......|............''',
 'pantalla': '''####....####|#..........#|#..........#|#..........#|............|............|............|............|#..........#|#..........#|#..........#|####....####''',
 'fuego': '''.....#......|.....##.....|....###.....|...####.#...|..#####.##..|..########..|.##########.|.###.######.|.###..####..|..##...###..|...##.###...|............''',
}


def iconos():
    L = Layer(16 * len(ICONOS), 16)
    for k, t in enumerate(ICONOS.values()):
        for j, r in enumerate(t.split('|')):
            for i, c in enumerate(r[:13]):
                if c == '#':
                    L.px(k * 16 + 2 + i, 2 + j, '#ffe9c9' if j < 6 else '#ffcf9e')
    L.image(2).save(UI / 'iconos.png', optimize=True)


CORA = ['.oo...oo..', 'oRRo.oRRo.', 'owRRoRRRRo', 'oRRRRRRRRo', 'oRRRRRRRDo', '.oRRRRRDo.', '..oRRRDo..', '...oRDo...', '....oo....']
PC = {'o': '#7a2350', 'R': '#ff6f9f', 'w': '#ffd9e6', 'D': '#d9487f'}


def sobre():
    for nom, abierto in (('sobre', False), ('sobre-abierto', True)):
        L = Layer(34, 34)
        y0 = 12
        L.rect(1, y0, 33, 33, '#7a4f5e')
        L.rect(2, y0 + 1, 32, 32, '#f7e3c8')
        if abierto:
            L.poly([(1, y0 + 1), (16, 1), (17, 1), (32, y0 + 1)], '#7a4f5e'); L.poly([(3, y0 + 1), (16, 3), (17, 3), (30, y0 + 1)], '#d9b795')
            L.rect(5, 6, 29, 26, '#fffaf0'); L.rect(5, 6, 29, 7, '#e3d3bd')
            for y, w in ((11, 18), (14, 14), (17, 17)):
                L.rect(8, y, 8 + w, y + 1, '#c9a8a0')
        L.poly([(2, 32), (2, y0 + 5), (15, 25), (15, 32)], '#f2d8b8'); L.poly([(31, 32), (31, y0 + 5), (18, 25), (18, 32)], '#ecd0ae')
        L.poly([(2, 32), (16, 22), (17, 22), (31, 32)], '#f7e3c8'); L.line([(2, 31), (16, 21), (17, 21), (31, 31)], '#c99f86')
        if not abierto:
            L.poly([(2, y0 + 1), (31, y0 + 1), (17, 25), (16, 25)], '#fdeed8'); L.line([(2, y0 + 1), (16, 25), (17, 25), (31, y0 + 1)], '#c99f86')
        L.sprite(12, 20, CORA, PC)
        L.image(3).save(UI / f'{nom}.png', optimize=True)


def juego():
    L = Layer(96, 56)
    rng = np.random.default_rng(4)
    # hierba e hielo (30x9)
    L.rect(1, 21, 29, 26, '#7a4b35'); L.rect(2, 26, 28, 27, '#4f2d27'); L.rect(0, 18, 30, 22, '#3f9c58'); L.rect(0, 18, 30, 19, '#9be07a'); L.rect(0, 19, 30, 20, '#62c265')
    for x in range(0, 30, 3):
        L.rect(x, 22, x + 1 + x % 2, 23 + (x // 3) % 2, '#2c7a4c')
    for x in (5, 13, 22):
        L.rect(x, 24, x + 2, 25, '#a3704d')
    L.rect(30, 18, 60, 26, '#2c6fb5'); L.rect(31, 18, 59, 25, '#6fc3f0'); L.rect(31, 18, 59, 20, '#d6f5ff'); L.rect(31, 23, 59, 25, '#4597d6')
    for x in (35, 44, 53):
        L.line([(x, 23), (x + 3, 20)], '#f3fdff')
    for x in (33, 40, 49, 56):
        L.rect(x, 26, x + 2, 27, '#4597d6')
    # tablón: entero, agrietado, partido (30x14)
    def tablon(ox, x0, x1, dy=0):
        for x in range(x0, x1):
            o = int(dy * (x - x0 if dy > 0 else x1 - 1 - x) * (1 if dy > 0 else -1) * .28)
            c = ['#4a2818', '#c98a52', '#a9683a', '#8d5330', '#a9683a', '#8d5330', '#5f341f', '#3a1d14']
            for j, cc in enumerate(c):
                L.px(ox + x, 28 + o + j, cc)
            if (x * 7) % 11 < 5:
                L.px(ox + x, 28 + o + 3, '#6f3f25')
            if (x * 5) % 13 < 4:
                L.px(ox + x, 28 + o + 5, '#b87848')
        for nx in (x0 + 2, x1 - 3):
            o = int(dy * (nx - x0 if dy > 0 else x1 - 1 - nx) * (1 if dy > 0 else -1) * .28)
            L.px(ox + nx, 30 + o, '#f0e6dc'); L.px(ox + nx, 31 + o, '#6b6470')
    tablon(0, 0, 30)
    tablon(30, 0, 30)
    for x, y in ((14, 28), (15, 29), (14, 30), (15, 31), (16, 32), (15, 33), (14, 34), (15, 35), (12, 31), (13, 31), (18, 33), (17, 32), (19, 34)):
        L.px(30 + x, y, '#24110c')
    tablon(60, 0, 14, 1); tablon(60, 16, 30, -1)
    # resorte, corazón, estrella
    for f, h in ((0, 5), (1, 9)):
        ox = f * 12
        for k in range(0, h, 2):
            L.rect(ox + 2, 51 - k, ox + 10, 52 - k, '#e8ecf8'); L.rect(ox + 2 + (k // 2 % 2) * 7, 50 - k, ox + 3 + (k // 2 % 2) * 7, 51 - k, '#8d94b8')
        L.rect(ox + 1, 51 - h, ox + 11, 53 - h, '#ff6b6b'); L.rect(ox + 1, 51 - h, ox + 11, 52 - h, '#ffb0a0')
    L.sprite(24, 43, CORA, PC)
    y, x = np.mgrid[0:56, 0:96]
    a = np.arctan2(y - 48, x - 43) + math.pi / 2; r = np.hypot(x - 43, y - 48)
    lim = 4.6 + 2.4 * np.cos(a * 5)
    L.paint(r < lim + .9, '#8a5a1e'); L.paint(r < lim, '#ffd24f'); L.paint(r < lim * .55, '#fff4b8')
    L.image().save(UI / 'juego.png', optimize=True)
    # fondos del juego
    gw, gh = 160, 480
    S = Layer(gw, gh); y, x = np.mgrid[0:gh, 0:gw]
    S.paint(np.ones((gh, gw), bool), shade((y / gh) ** 1.1, ramp('#070822 #0d0e33 #16144a #241d62 #392a78 #56398a #7c4c98 #a9629f #d67f9f #f5a58f #ffcb93'), .9))
    S.image().save(UI / 'juego-cielo.png', optimize=True)
    M = Layer(160, 90); y, x = np.mgrid[0:90, 0:160]
    for px, py, sl, c, s in ((20, 16, 1.0, '#6d5a9c', '#e8d9ee'), (70, 4, .9, '#5d4f94', '#fbeef4'), (125, 14, 1.0, '#6d5a9c', '#e8d9ee'), (158, 24, 1., '#5d4f94', '#e8d9ee'), (-2, 26, 1., '#5d4f94', '#e8d9ee'), (98, 34, 1.1, '#453c7d', '#c9b5d9'), (40, 38, 1.2, '#453c7d', '#c9b5d9')):
        m = np.abs(x - px) < (y - py) * sl
        M.paint(m, c); M.paint(m & (x > px + 2 * np.sin(y * .5)), '#000000', .16); M.paint(m & (y < py + 9 + 3 * np.sin(x * 1.3)), s)
    M.image().save(UI / 'juego-montes.png', optimize=True)
    P = Layer(160, 70)
    for k, (c1, c2, n) in enumerate((('#2b3567', '#3d4a80', 22), ('#141c40', '#20305a', 15))):
        for px in rng.uniform(0, 160, n):
            h = rng.uniform(30, 48) - k * 6
            for j in range(int(h)):
                w = (j / h) * h * .24 * (.6 + .5 * ((j / h * 6) % 1)) + .5
                for q in (-160, 0, 160):
                    P.rect(px - w + q, 70 - h + j, px + w + q + 1, 71 - h + j, c1) if px + w + q > 0 else None
                    P.rect(px + q, 70 - h + j, px + w + q + 1, 71 - h + j, c2) if px + w + q > 0 else None
    P.image().save(UI / 'juego-pinos.png', optimize=True)
    C = Layer(56, 24)
    m, v = blobs(24, 56, [(12, 15, 7), (22, 11, 9), (34, 12, 9), (44, 16, 6), (28, 16, 8)], (-.3, -.8, .3)); m[19:] = False
    C.paint(m, shade(v, ramp('#7d5a9e #a981bd #d7afd6 #f7dcec #ffffff'), .6))
    C.image().save(UI / 'nube.png', optimize=True)


# Orden de las celdas de tesoros.png (24x24). Debe coincidir con NU.DIBUJOS en scripts/critters.js
PECES = {   # cuerpo claro, medio, oscuro, aleta, largo, alto
 'dorado': ('#ffe08a', '#ffb13d', '#d97724', '#ff8a3c', 6, 4), 'carpa': ('#ffe3ea', '#ff9db8', '#d9607f', '#ff6f9f', 7.5, 4.6),
 'trucha': ('#bfe3ff', '#5f9fe0', '#2f62a8', '#3f7fc8', 8, 3.8), 'luna': ('#fffbe6', '#efe3c4', '#c4b291', '#d9c9a0', 6.5, 6.5),
 'farol': ('#6a6a9a', '#3a3a68', '#1e1e42', '#55559a', 7, 5), 'fantasma': ('#ffffff', '#dfe8ff', '#a9b9ea', '#c9d6ff', 7, 4.4),
 'estrella': ('#d9b8ff', '#9a68e0', '#5f3aa0', '#ffd24f', 7, 4.6), 'arcoiris': ('#ff9db0', '#8fe0a0', '#5f8fe8', '#ffd76a', 8, 4.2),
 'dormilon': ('#c9f0e0', '#6fc4a8', '#3a8a78', '#4fa890', 7, 5), 'corazon': ('#ffd0e0', '#ff6f9f', '#c43d78', '#ff9dc0', 6.5, 5),
}


def tesoros():
    nombres = list(PECES) + ['botella', 'bota', 'trebol', 'galleta', 'flor', 'piedra', 'hoja', 'bufanda', 'llave', 'concha', 'frutilla', 'grulla', 'campana', 'zanahoria', 'regalo']
    hoja = Image.new('RGBA', (24 * len(nombres), 24))
    y, x = np.mgrid[0:24, 0:24]
    for i, n in enumerate(nombres):
        L = Layer(24, 24)
        if n in PECES:
            c, m, o, al, rx, ry = PECES[n]
            cx = 10
            cola = [(cx + rx - 2, 12), (cx + rx + 5, 7), (cx + rx + 3.5, 12), (cx + rx + 5, 17)]
            L.poly(cola, al)
            L.poly([(cx - 2, 12 - ry + 1), (cx + 1, 12 - ry - 3), (cx + 5, 12 - ry + 2)], al); L.poly([(cx, 12 + ry - 1), (cx + 4, 12 + ry + 2), (cx + 4, 12 + ry - 2)], al)
            b = L.mell(cx, 12, rx, ry)
            L.paint(b, m); L.paint(b & (y < 12 - ry * .25), c); L.paint(b & (y > 12 + ry * .35), o)
            if n == 'arcoiris':
                for k, col in enumerate(('#ff7a8a', '#ffb060', '#ffe070', '#7fdc90', '#6fa8f0', '#b08af0')):
                    L.paint(b & (x >= 5 + k * 2) & (x < 7 + k * 2) & (y > 8), col)
            if n == 'carpa':
                for a_, b_ in ((8, 9), (13, 11), (11, 14)):
                    L.rect(a_, b_, a_ + 3, b_ + 2, '#ff5f7f')
            if n == 'trucha':
                for k in range(5):
                    L.px(7 + k * 2, 9 + k % 2, '#24508a'); L.px(8 + k * 2, 12, '#ff9db8')
            if n == 'estrella':
                for a_, b_ in ((8, 10), (13, 12), (11, 8)):
                    L.sprite(a_ - 1, b_ - 1, ['.y.', 'yyy', '.y.'], {'y': '#ffe27a'})
            if n == 'luna':
                for a_, b_ in ((11, 9), (13, 14), (8, 15)):
                    L.rect(a_, b_, a_ + 2, b_ + 2, '#cdbb98')
            if n == 'farol':
                L.line([(6, 7), (4, 4), (2, 5)], '#8a8ac0'); L.rect(1, 5, 4, 8, '#ffe08a'); L.px(2, 6, '#ffffff')
            if n == 'corazon':
                L.sprite(9, 9, ['r.r', 'rrr', '.r.'], {'r': '#ffffff'})
            if n == 'dormilon':
                L.rect(4, 11, 7, 12, '#1c4a40')
            else:
                L.rect(5, 10, 7, 12, '#ffffff'); L.px(5, 10, '#1a1230'); L.px(5, 11, '#1a1230')
            L.px(cx - rx + 1, 13, o)
        elif n == 'botella':
            L.poly([(5, 14), (12, 7), (17, 12), (10, 19)], '#7fc4a8'); L.poly([(7, 14), (12, 9), (15, 12), (10, 17)], '#fbefd9'); L.line([(9, 14), (12, 11)], '#c98a72'); L.line([(13, 6), (18, 11)], '#a8e4cc')
            L.poly([(14, 8), (17, 5), (19, 7), (16, 10)], '#7fc4a8'); L.rect(18, 3, 21, 6, '#b07a4a')
        elif n == 'bota':
            L.rect(8, 4, 14, 16, '#8a5a3c'); L.rect(8, 4, 14, 6, '#b88358'); L.poly([(8, 14), (15, 14), (20, 17), (20, 20), (8, 20)], '#8a5a3c'); L.rect(7, 19, 21, 21, '#4a2c24'); L.rect(12, 8, 14, 9, '#f0d8b0'); L.rect(12, 11, 14, 12, '#f0d8b0')
        elif n == 'trebol':
            L.line([(12, 13), (14, 21)], '#2f7f55')
            for a_, b_ in ((9, 8), (15, 8), (9, 14), (15, 14)):
                L.ell(a_, b_, 3.6, 3.4, '#3fa862'); L.ell(a_, b_ - .6, 2, 1.8, '#7fd88a')
        elif n == 'galleta':
            L.sprite(2, 3, ['.ooo....ooo..', 'occcoo.occco.', 'occccoocccco.', 'ocpcccccccco.', 'occcccccpcco.', '.occpccccco..', '..occccpco...', '...occcco....', '....occo.....', '.....oo......'], {'o': '#8a5530', 'c': '#e0a868', 'p': '#5a3020'})
            L = _ampliar(L)
        elif n == 'flor':
            L.line([(12, 12), (12, 22)], '#2f7f55'); L.rect(9, 17, 12, 19, '#4fae6a')
            for k in range(6):
                a_ = k * math.tau / 6; L.ell(12 + math.cos(a_) * 4.4, 8 + math.sin(a_) * 4.4, 2.9, 2.9, '#ff9dc8' if k % 2 else '#ffc4de')
            L.ell(12, 8, 2.4, 2.4, '#ffd24f')
        elif n == 'piedra':
            L.poly([(5, 15), (8, 7), (14, 5), (19, 10), (18, 17), (9, 19)], '#8fa8e8'); L.poly([(8, 7), (14, 5), (12, 11), (7, 13)], '#dfeaff'); L.poly([(12, 11), (19, 10), (18, 17), (12, 16)], '#5f78c0'); L.px(17, 5, '#ffffff'); L.px(5, 6, '#ffffff')
        elif n == 'hoja':
            L.ell(12, 11, 7, 5, '#d9743a'); L.poly([(4, 11), (12, 5), (20, 11), (12, 17)], '#e8954a'); L.line([(3, 19), (18, 9)], '#8a3f24'); L.line([(10, 14), (9, 9)], '#b85a30'); L.line([(13, 12), (15, 15)], '#b85a30')
        elif n == 'bufanda':
            L.ell(12, 9, 8, 4.5, '#c43d5c'); L.ell(12, 8, 5, 2, '#5a1c34'); L.rect(14, 10, 19, 20, '#e0607a')
            for k in (12, 16):
                L.rect(14, k, 19, k + 2, '#fbe3c8')
            for k in range(14, 19, 2):
                L.rect(k, 20, k + 1, 22, '#e0607a')
        elif n == 'llave':
            L.ell(8, 8, 5, 5, '#e6b84a'); L.ell(8, 8, 2.4, 2.4, '#1b1645'); L.line([(11, 11), (20, 20)], '#e6b84a', 3); L.rect(16, 19, 18, 22, '#b8862c'); L.rect(6, 4, 9, 5, '#fff0b0')
        elif n == 'concha':
            for k in range(7):
                a_ = math.pi + k * math.pi / 6; L.line([(12, 19), (12 + math.cos(a_) * 9, 17 + math.sin(a_) * 11)], '#ffb8c8' if k % 2 else '#ffe0e4', 3)
            L.rect(9, 18, 16, 21, '#e08aa0')
        elif n == 'frutilla':
            L.poly([(5, 8), (19, 8), (17, 15), (12, 21), (7, 15)], '#e8405a'); L.rect(6, 8, 10, 11, '#ff8090')
            for a_, b_ in ((10, 12), (14, 11), (12, 15), (9, 15), (15, 15), (12, 18)):
                L.px(a_, b_, '#ffe8a0')
            L.poly([(5, 6), (12, 9), (19, 6), (14, 4), (10, 4)], '#4fae5a'); L.rect(11, 2, 13, 5, '#2f7f45')
        elif n == 'grulla':
            L.poly([(3, 6), (9, 14), (12, 11)], '#dfe8ff'); L.poly([(6, 15), (13, 4), (15, 14)], '#ffffff'); L.poly([(9, 14), (21, 8), (14, 18)], '#b9c8f0'); L.poly([(6, 14), (15, 13), (12, 19)], '#8fa4dc')
        elif n == 'campana':
            L.ell(12, 10, 6, 6, '#ffd24f'); L.rect(6, 10, 19, 17, '#ffd24f'); L.rect(4, 16, 21, 19, '#e0a02c'); L.rect(8, 7, 10, 15, '#fff4b8'); L.ell(12, 20, 2, 2, '#8a5a1e'); L.rect(11, 2, 14, 5, '#e8405a')
        elif n == 'zanahoria':
            L.poly([(9, 8), (16, 10), (6, 21), (4, 20)], '#ff8a3c'); L.line([(9, 12), (11, 13)], '#c95f24'); L.line([(7, 16), (9, 17)], '#c95f24'); L.poly([(11, 9), (12, 2), (15, 8)], '#4fae5a'); L.poly([(14, 9), (20, 4), (16, 11)], '#7fd070'); L.ell(17, 12, 2, 2, '#000000'); L.a[L.mell(16.5, 11.5, 2, 2)] = 0
        elif n == 'regalo':
            L.rect(4, 9, 21, 21, '#c43d78'); L.rect(3, 7, 22, 11, '#ff6f9f'); L.rect(11, 7, 14, 21, '#ffe08a'); L.ell(9, 5, 3, 2.4, '#ffe08a'); L.ell(16, 5, 3, 2.4, '#ffe08a'); L.rect(9, 5, 10, 6, '#c43d78'); L.rect(15, 5, 16, 6, '#c43d78')
        L.outline('#1b1230')
        hoja.paste(L.image(), (i * 24, 0))
    hoja.save(UI / 'tesoros.png', optimize=True)


def _ampliar(L):
    """Centra un dibujo pequeño y lo agranda un poco."""
    im = L.image().crop((2, 3, 15, 13)).resize((20, 15), Image.NEAREST)
    M = Layer(24, 24); a = np.array(im).astype(np.float32)
    M.rgb[4:19, 2:22] = a[..., :3]; M.a[4:19, 2:22] = a[..., 3] / 255
    return M


def personaje():
    """Recorta tools/source/personaje.jpg (fondo blanco) y lo limpia para el juego."""
    f = ROOT / 'tools/source/personaje.jpg'
    if not f.exists():
        return
    a = np.array(Image.open(f).convert('RGB'))
    claro = (a.min(2) > 200).astype(np.uint8)
    n, lab = cv2.connectedComponents(claro, connectivity=4)      # el blanco de los ojos no toca el borde
    fuera = np.isin(lab, np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) & (claro > 0)
    d = cv2.morphologyEx((~fuera).astype(np.uint8), cv2.MORPH_OPEN, np.ones((15, 15)))
    ys, xs = np.nonzero(d)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    w = 192                                                      # 24 celdas de 8 px
    h = round((y1 - y0) / (x1 - x0) * 24) * 8
    px = ((np.arange(w) + .5) * (x1 - x0) / w + x0).astype(int)
    py = ((np.arange(h) + .5) * (y1 - y0) / h + y0).astype(int)
    im = cv2.medianBlur(a, 5)[py][:, px]
    Image.fromarray(np.dstack([im, d[py][:, px] * 255]), 'RGBA').save(UI / 'personaje.png', optimize=True)


def main():
    UI.mkdir(parents=True, exist_ok=True)
    iconos(); sobre(); juego(); personaje(); tesoros()
    L = Layer(12, 12); L.sprite(1, 1, CORA, PC)
    L.image(8).save(UI / 'favicon.png')
    L = Layer(10, 9); L.sprite(0, 0, CORA, PC)
    L.image().save(UI / 'corazon.png')


if __name__ == '__main__':
    main()
