"""pxlib: utilidades de pixel art procedural (numpy + Pillow)."""
import numpy as np
from PIL import Image, ImageDraw

_B2 = np.array([[0, 2], [3, 1]])


def _bayer(n):
    m = _B2
    while m.shape[0] < n:
        m = np.block([[4 * m, 4 * m + 2], [4 * m + 3, 4 * m + 1]])
    return (m + 0.5) / m.size


BAYER = _bayer(4)


def bayer(h, w):
    return np.tile(BAYER, (h // 4 + 1, w // 4 + 1))[:h, :w]


def hexrgb(s):
    s = s.lstrip('#')
    return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))


def ramp(txt):
    return np.array([hexrgb(c) for c in txt.split()], dtype=np.float32)


def shade(v, rmp, dither=1.0):
    """v en 0..1 -> color de la rampa, con tramado Bayer (dither 0..1)."""
    h, w = v.shape
    n = len(rmp)
    x = np.clip(v, 0, 0.9999) * (n - 1)
    idx = np.floor(x + 0.5 + (bayer(h, w) - 0.5) * dither).astype(int)
    return rmp[np.clip(idx, 0, n - 1)]


def noise(h, w, sx, sy, rng):
    """Ruido de valor suave, celda sx por sy."""
    gh, gw = int(h / sy) + 3, int(w / sx) + 3
    g = rng.random((gh, gw))
    y, x = np.mgrid[0:h, 0:w]
    fy, fx = y / sy, x / sx
    iy, ix = fy.astype(int), fx.astype(int)
    ty, tx = fy - iy, fx - ix
    ty, tx = ty * ty * (3 - 2 * ty), tx * tx * (3 - 2 * tx)
    a = g[iy, ix] * (1 - tx) + g[iy, ix + 1] * tx
    b = g[iy + 1, ix] * (1 - tx) + g[iy + 1, ix + 1] * tx
    return a * (1 - ty) + b * ty


def fbm(h, w, sx, sy, rng, octaves=4):
    out, amp, tot = np.zeros((h, w)), 1.0, 0.0
    for _ in range(octaves):
        out += amp * noise(h, w, max(sx, 1), max(sy, 1), rng)
        tot += amp
        amp *= 0.5
        sx, sy = sx / 2, sy / 2
    return out / tot


class Layer:
    """Lienzo RGBA con dibujo por máscaras."""

    def __init__(self, w, h, fill=None):
        self.w, self.h = w, h
        self.rgb = np.zeros((h, w, 3), np.float32)
        self.a = np.zeros((h, w), np.float32)
        if fill is not None:
            self.rgb[:] = hexrgb(fill)
            self.a[:] = 1

    # --- máscaras -------------------------------------------------------
    def _mask(self, fn):
        im = Image.new('1', (self.w, self.h))
        fn(ImageDraw.Draw(im))
        return np.array(im)

    def mpoly(self, pts):
        return self._mask(lambda d: d.polygon([tuple(p) for p in pts], fill=1))

    def mrect(self, x0, y0, x1, y1):
        m = np.zeros((self.h, self.w), bool)
        m[max(0, int(y0)):max(0, int(y1)), max(0, int(x0)):max(0, int(x1))] = True
        return m

    def mell(self, cx, cy, rx, ry):
        y, x = np.mgrid[0:self.h, 0:self.w]
        return ((x - cx) / max(rx, .1)) ** 2 + ((y - cy) / max(ry, .1)) ** 2 <= 1

    def mline(self, pts, width=1):
        return self._mask(lambda d: d.line([tuple(p) for p in pts], fill=1, width=width, joint='curve'))

    # --- pintar ---------------------------------------------------------
    def paint(self, mask, color, alpha=1.0):
        if isinstance(color, str):
            color = np.array(hexrgb(color), np.float32)
        color = np.asarray(color, np.float32)
        src = color[mask] if color.ndim == 3 else color
        if alpha >= 1:
            self.rgb[mask] = src
            self.a[mask] = 1
        else:
            self.rgb[mask] = self.rgb[mask] * (1 - alpha) + src * alpha
            self.a[mask] = np.maximum(self.a[mask], alpha)
        return mask

    def poly(self, pts, c, alpha=1.0): return self.paint(self.mpoly(pts), c, alpha)
    def rect(self, x0, y0, x1, y1, c, alpha=1.0): return self.paint(self.mrect(x0, y0, x1, y1), c, alpha)
    def ell(self, cx, cy, rx, ry, c, alpha=1.0): return self.paint(self.mell(cx, cy, rx, ry), c, alpha)
    def line(self, pts, c, width=1, alpha=1.0): return self.paint(self.mline(pts, width), c, alpha)

    def px(self, x, y, c, alpha=1.0):
        x, y = int(x), int(y)
        if 0 <= x < self.w and 0 <= y < self.h:
            c = np.array(hexrgb(c) if isinstance(c, str) else c, np.float32)
            self.rgb[y, x] = self.rgb[y, x] * (1 - alpha) + c * alpha
            self.a[y, x] = max(self.a[y, x], alpha)

    def sprite(self, x, y, rows, pal):
        for j, r in enumerate(rows):
            for i, ch in enumerate(r):
                if ch in pal:
                    self.px(x + i, y + j, pal[ch])

    def over(self, other):
        a = other.a[..., None]
        self.rgb = other.rgb * a + self.rgb * (1 - a)
        self.a = np.maximum(self.a, other.a)

    def outline(self, color):
        m = self.a > 0
        o = np.zeros_like(m)
        o[1:] |= m[:-1]; o[:-1] |= m[1:]; o[:, 1:] |= m[:, :-1]; o[:, :-1] |= m[:, 1:]
        self.paint(o & ~m, color)

    def image(self, scale=1):
        arr = np.dstack([np.clip(self.rgb, 0, 255), np.clip(self.a, 0, 1) * 255]).round().astype(np.uint8)
        im = Image.fromarray(arr, 'RGBA')
        return im.resize((self.w * scale, self.h * scale), Image.NEAREST) if scale > 1 else im


def blobs(h, w, circles, light):
    """Unión de esferas (cx,cy,r): devuelve (máscara, luz 0..1). light=(lx,ly,lz)."""
    y, x = np.mgrid[0:h, 0:w]
    zb = np.full((h, w), -1e9)
    v = np.zeros((h, w))
    L = np.array(light, float)
    L /= np.linalg.norm(L)
    for cx, cy, r in circles:
        x0, x1 = max(0, int(cx - r - 1)), min(w, int(cx + r + 2))
        y0, y1 = max(0, int(cy - r - 1)), min(h, int(cy + r + 2))
        if x0 >= x1 or y0 >= y1:
            continue
        sx, sy = x[y0:y1, x0:x1], y[y0:y1, x0:x1]
        dx, dy = (sx - cx) / r, (sy - cy) / r
        d = dx * dx + dy * dy
        nz = np.sqrt(np.clip(1 - d, 0, 1))
        z = nz * r
        m = (d <= 1) & (z > zb[y0:y1, x0:x1])
        zb[y0:y1, x0:x1][m] = z[m]
        v[y0:y1, x0:x1][m] = (dx * L[0] + dy * L[1] + nz * L[2])[m]
    return zb > -1e8, np.clip(v * 0.5 + 0.5, 0, 1)


def glow(h, w, cx, cy, rx, ry, bands=7, dither=0.6, power=1.6):
    """Resplandor en bandas 0..1."""
    y, x = np.mgrid[0:h, 0:w]
    d = np.sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2)
    f = np.clip(1 - d, 0, 1) ** power
    return np.clip(np.floor(f * bands + 0.5 + (bayer(h, w) - 0.5) * dither), 0, bands) / bands
