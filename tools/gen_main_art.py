"""Preproceso de la imagen principal: talla los apodos, separa capas y detecta luces.

Lee   tools/source/scene-art.png + assets/data/scene.json + scripts/config.js
Crea  assets/images/main/*.png + assets/data/main.json
"""
import hashlib
import json
import re
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
def huella(img):
    return hashlib.md5(img.tobytes()).hexdigest()[:12]


AREA_FAROL = 170                                  # área mínima de un farol (px)
OUT = ROOT / 'assets/images/main'


def leer_apodos():
    """Lee apodo1 y apodo2 de config.js (o del ejemplo si aún no existe)."""
    for n in ('config.js', 'config.ejemplo.js'):
        f = ROOT / 'scripts' / n
        if f.exists():
            txt = re.sub(r'(?<!:)//.*', '', f.read_text(encoding='utf-8'))
            r = [re.search(k + r'''["']?\s*:\s*(["'`])(.+?)\1''', txt) for k in ('apodo1', 'apodo2')]
            if all(r):
                return [m.group(2) for m in r]
    raise SystemExit('No encontré apodo1/apodo2 en scripts/config.js')


def borrar_botones(img, cajas):
    """Tapa cada caja con la franja vecina reflejada, con bordes difuminados."""
    H, W = img.shape[:2]
    for x0, y0, x1, y1 in cajas:
        w = x1 - x0
        src = img[y0:y1, x0 - w:x0] if x0 - w >= 0 else img[y0:y1, x1:x1 + w]
        if src.shape[1] != w:
            raise SystemExit(f'No hay pasto suficiente junto a la caja {x0, y0, x1, y1}; divídela en dos.')
        m = np.zeros((y1 - y0, w), np.float32)
        m[8:-8, 8:-8] = 1
        m = cv2.GaussianBlur(m, (0, 0), 5)[..., None]
        img[y0:y1, x0:x1] = (src[:, ::-1] * m + img[y0:y1, x0:x1] * (1 - m)).astype(np.uint8)
    return img


def texto_pixel(txt, ancho_max):
    """Máscara del texto a baja resolución, sin suavizado."""
    for size in (20, 19, 18, 17, 16, 15, 14, 11, 10, 9, 8):      # a 12 y 13 px la ñ y la a se deforman
        f = ImageFont.truetype(str(ROOT / 'tools/PixelifySans.ttf'), size)
        b = f.getbbox(txt)
        if b[2] - b[0] <= ancho_max:
            break
    im = Image.new('1', (b[2] - b[0] + 2, b[3] - b[1] + 2))
    d = ImageDraw.Draw(im)
    d.fontmode = '1'
    d.text((1 - b[0], 1 - b[1]), txt, fill=1, font=f)
    return np.array(im)


def tallar(img, cor, apodos, original):
    cx, cy, rx, ry = cor['x'], cor['y'], cor['rx'], cor['ry']
    if original:                                  # quitar el texto que trae la imagen
        x0, y0, x1, y1 = original
        z = img[y0:y1, x0:x1].astype(int)
        m = ((z[..., 0] > 150) & (z[..., 0] - z[..., 2] > 50)).astype(np.uint8) * 255
        full = np.zeros(img.shape[:2], np.uint8)
        full[y0:y1, x0:x1] = cv2.dilate(m, np.ones((7, 7)))
        img = cv2.inpaint(img, full, 5, cv2.INPAINT_TELEA)
    cora = np.array([[c == '#' for c in r] for r in ('.##.##.', '#######', '#######', '.#####.', '..###..', '...#...')])
    bloques = [(texto_pixel(apodos[0], rx * .84), -.34), (cora  , -.04), (texto_pixel(apodos[1], rx * .68), .25)]
    luz = np.zeros(img.shape[:2], np.float32)
    H, W = luz.shape
    for m, dy in bloques:
        m = np.kron(m, np.ones((2, 2), bool))     # x2, vecino más cercano
        h, w = m.shape
        x0, y0 = (int(cx - w / 2)) // 2 * 2, (int(cy + dy * ry - h / 2)) // 2 * 2
        ys, xs = np.nonzero(m)
        for ox, oy, k in ((-2, -2, .25), (0, -2, .3), (-2, 0, .3), (2, 2, .2), (0, 2, .25), (2, 0, .25)):
            img[ys + y0 + oy, xs + x0 + ox] = np.minimum(img[ys + y0 + oy, xs + x0 + ox], (np.array([60, 34, 40]) * (k + .4)).astype(np.uint8))
        t = (ys // 2 * 2 / max(h - 2, 1))[:, None]
        img[ys + y0, xs + x0] = (np.array([255, 214, 120]) * (1 - t) + np.array([240, 150, 56]) * t).astype(np.uint8)
        luz[ys + y0, xs + x0] = 1
    g = cv2.GaussianBlur(luz, (0, 0), 7)[..., None] * .55
    base = img.astype(np.float32)
    out = base + (255 - base) * g * np.array([1, .62, .25])
    out[luz > 0] = base[luz > 0]
    return out.clip(0, 255).astype(np.uint8)


def guardar(nombre, rgb, alpha):
    a = np.clip(alpha, 0, 255).astype(np.uint8)
    rgb = rgb.copy()
    rgb[a == 0] = 0
    Image.fromarray(np.dstack([rgb.astype(np.uint8), a]), 'RGBA').save(OUT / nombre, optimize=True)


def brillo(rgb, mask, sigma, reduc=4):
    """Resplandor aditivo (fondo negro) reducido, para ampliar con suavizado."""
    g = cv2.GaussianBlur(rgb.astype(np.float32) * mask[..., None], (0, 0), sigma)
    g = g / max(np.percentile(g.max(2), 99.9), 1) * 255
    g = cv2.resize(g.clip(0, 255), None, fx=1 / reduc, fy=1 / reduc, interpolation=cv2.INTER_AREA)
    a = g.max(2)
    col = g / np.maximum(a, 1)[..., None] * 255
    return col.clip(0, 255), a


def puntos(mask, amin, amax, alto=0):
    n, _, st, ce = cv2.connectedComponentsWithStats(mask.astype(np.uint8), connectivity=8)
    return [(round(float(ce[i][0]), 1), round(float(ce[i][1]), 1), int(st[i][4])) for i in range(1, n) if amin <= st[i][4] <= amax and st[i][3] >= alto * st[i][2]]


def main():
    sc = json.loads((ROOT / 'assets/data/scene.json').read_text(encoding='utf-8'))
    img = np.array(Image.open(ROOT / 'tools/source/scene-art.png').convert('RGB'))
    H, W = img.shape[:2]
    if (W, H) != (sc['ancho'], sc['alto']):
        raise SystemExit(f"La imagen mide {W}x{H}, pero scene.json dice {sc['ancho']}x{sc['alto']}.")
    if sc.get('huella') and sc['huella'] != huella(img):
        raise SystemExit(
            'DETENIDO, no cambié nada: tools/source/scene-art.png no es la imagen que describe assets/data/scene.json.\n'
            '  · Para usar TU imagen: ajusta las coordenadas de scene.json y pon "huella": null (ver README).\n'
            '  · Para usar el paisaje que trae el proyecto: python3 tools/generate_assets.py --paisaje-nuevo\n'
            '    (tu imagen se guarda antes como scene-art-anterior.png).')
    img = borrar_botones(img, sc.get('botonesPorBorrar', []))
    cor = sc['corazon']
    img = tallar(img, cor, leer_apodos(), sc.get('textoOriginal'))
    Image.fromarray(img).save(OUT / 'base.png', optimize=True)
    r, g, b = [img[..., i].astype(int) for i in range(3)]
    mx, mn = img.max(2).astype(int), img.min(2).astype(int)
    Y, X = np.mgrid[0:H, 0:W]

    # hojas del sauce
    x0, y0, x1, y1 = sc['sauce']['caja']
    m = (g > r + 14) & (g > b + 4) & (g > 66)
    tx0, ty0, tx1, ty1 = sc['sauce']['troncoCentral']
    m &= ~((X > tx0) & (X < tx1) & (Y > ty0) & (Y < ty1))
    m &= ((X - cor['x']) / (cor['rx'] * 1.25)) ** 2 + ((Y - cor['y']) / (cor['ry'] * 1.3)) ** 2 > 1
    m &= ~((Y > 500) & (np.abs(X - cor['x']) < 190))             # musgo del tronco
    m &= Y < sc['sauce'].get('hojasHasta', sc['sauce']['caja'][3])
    sub = m[y0:y1, x0:x1].copy()
    n, lab, st, _ = cv2.connectedComponentsWithStats(sub.astype(np.uint8), connectivity=8)
    for i in np.nonzero(st[:, 4] < 8)[0]:
        sub[lab == i] = False
    guardar('hojas.png', img[y0:y1, x0:x1], sub * 255)

    # agua: azul dominante
    azul = (b > r + 40) & (b > 90) & (g > r + 8)
    agua = []
    for i, (a, c, d, e) in enumerate(sc['agua']):
        mm = cv2.morphologyEx((azul & (b > r + 72))[c:e, a:d].astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5)))
        n, lab, st, _ = cv2.connectedComponentsWithStats(mm)
        mm = lab == 1 + int(np.argmax(st[1:, 4])) if n > 1 else mm > 0      # solo el cuerpo de agua principal
        z = img[c:e, a:d].astype(np.float32)
        N = min(24, (e - c) // 3)                                          # el final se funde con el inicio: bucle sin costura
        for k in range(N):
            f, fila = (k + 1) / (N + 1), e - c - N + k
            amb = mm[fila] & mm[N - 1 - k]
            z[fila, amb] = z[fila, amb] * (1 - f) + z[N - 1 - k, amb] * f
        guardar(f'agua{i}.png', z, mm * 255)
        agua.append({'x': a, 'y': c, 'w': d - a, 'h': e - c})

    # arroyo bajo el puente y estanque: solo agua, sin nenúfares ni piedras
    a, c, d, e = sc.get('remanso', sc['estanque'])
    mm = (azul | ((b > 200) & (b > r + 14) & (g > 170)))[c:e, a:d].astype(np.uint8)
    mm = cv2.morphologyEx(mm, cv2.MORPH_OPEN, np.ones((5, 5)))
    n, lab, st, _ = cv2.connectedComponentsWithStats(mm)
    mm = lab == 1 + int(np.argmax(st[1:, 4])) if n > 1 else mm > 0
    guardar('remanso.png', img[c:e, a:d], mm * 255)
    remanso = {'x': a, 'y': c, 'w': d - a, 'h': e - c}

    # ventanas
    x0, y0, x1, y1 = sc['cabana']['rect']
    z = img[y0 - 40:y1 + 40, x0 - 40:x1 + 40]
    cal = (z[..., 0] > 215) & (z[..., 1] > 120) & (z[..., 0].astype(int) - z[..., 2] > 60)
    marco = np.zeros(cal.shape, bool)
    marco[60:-100, 60:-60] = True
    cal &= marco
    guardar('ventanas.png', *brillo(z, cal, 16, 2))

    # estrellas: puntos claros pequeños del cielo
    L = sc['luna']
    fuera = np.hypot(X - L['x'], Y - L['y']) > L['r'] * 1.75
    sx = sc['sauce']['caja'][2]
    cielo = (mn > 178) & (Y < sc['cieloHasta']) & fuera & ~((X < sx) & m)
    est = [p for p in puntos(cielo, 1, 40)]
    vale = []
    for x, y, a in est:                                          # el entorno debe ser cielo oscuro
        ix, iy = int(x), int(y)
        if ix < sx and m[max(0, iy - 14):iy + 14, max(0, ix - 14):ix + 14].any():
            continue
        v = img[max(0, iy - 9):iy + 10, max(0, ix - 9):ix + 10].max(2)
        if np.median(v) < 135 and img[max(0, iy - 9):iy + 10, max(0, ix - 9):ix + 10, 1].mean() < 80:
            cruz = iy + 3 < H and img[iy, min(ix + 2, W - 1)].min() > 150
            vale.append([x, y, 2 if cruz else 1])

    # luces cálidas
    cal = (r > 235) & (g > 190) & (b < 235) & (r - b > 20) & (Y > 300)
    c = sc['cabana']['rect']
    cal &= ~((np.abs(X - cor['x']) < cor['rx']) & (np.abs(Y - cor['y']) < cor['ry']))
    cal = cv2.dilate(cal.astype(np.uint8), np.ones((3, 3)))
    luces = []
    vert = {(x, y) for x, y, _ in puntos(cal, 16, 900, 1.2)}        # un farol es más alto que ancho; una flor no
    for x, y, a in puntos(cal, 16, 900):
        en_cab = c[0] - 10 < x < c[2] + 10 and c[1] < y < c[3]
        if (a >= AREA_FAROL and (x, y) in vert) or (en_cab and y < c[3] - 44):
            luces.append([x, y, a])

    # flores: píxeles saturados en el prado
    fx0, fy0, fx1, fy1 = sc['flores']
    sat = (mx - mn > 62) & (mx > 170) & ~((g >= r) & (g > b)) & ~((r > g) & (g > b) & (b < 150) & (r < 235))
    z = np.zeros((H, W), bool)
    z[fy0:fy1, fx0:fx1] = sat[fy0:fy1, fx0:fx1]
    bz = sc['buzon']['rect']
    z[c[1]:c[3], c[0]:c[2]] = False
    z[bz[1]:bz[3], bz[0]:bz[2]] = False
    z[int(cor['y'] - cor['ry'] * 1.2):int(cor['y'] + cor['ry'] * 1.2), int(cor['x'] - cor['rx'] * 1.2):int(cor['x'] + cor['rx'] * 1.2)] = False
    z[azul & (b > 140) & (np.abs(X - sum(sc['estanque'][::2]) / 2) < 220)] = False
    for x, y, a in luces:
        if a >= AREA_FAROL:
            z[np.hypot(X - x, Y - y) < 26] = False
    guardar('flores.png', *[v for v in brillo(img[fy0:fy1], z[fy0:fy1], 7, 2)])

    # destellos del estanque
    ex0, ey0, ex1, ey1 = sc['estanque']
    e = np.zeros((H, W), bool)
    e[ey0:ey1, ex0:ex1] = True
    des = [[x, y] for x, y, a in puntos(e & (r > 185) & (g > 225) & (b > 240), 1, 24)]

    tr = lambda fila: [[int(v) for v in s.reshape(-1, 3).mean(0)] for s in np.array_split(fila, 16, axis=1)]
    data = {
        'ancho': W, 'alto': H, 'luna': L, 'corazon': cor, 'chimenea': sc['chimenea'],
        'cabana': sc['cabana'], 'buzon': sc['buzon'], 'estrellas': vale, 'luces': luces, 'destellos': des,
        'hojas': {'x': sc['sauce']['caja'][0], 'y': sc['sauce']['caja'][1], 'w': int(sub.shape[1]), 'h': int(sub.shape[0])},
        'agua': agua, 'remanso': remanso, 'estanque': sc['estanque'], 'escondites': sc.get('escondites', []),
        'ventanas': {'x': x0 - 40, 'y': y0 - 40, 'w': x1 - x0 + 80, 'h': y1 - y0 + 80},
        'flores': {'x': fx0, 'y': fy0, 'w': fx1 - fx0, 'h': fy1 - fy0},
        'bandaArriba': tr(img[:6]), 'bandaAbajo': tr(img[-6:]),
    }
    (ROOT / 'assets/data/main.json').write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')
    print(f'  estrellas {len(vale)} · luces {len(luces)} · destellos {len(des)}')


if __name__ == '__main__':
    main()
