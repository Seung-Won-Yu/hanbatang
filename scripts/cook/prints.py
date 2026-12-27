"""Patterns for cloth, drawn with numpy: gold leaf, clouds, moons and stripes. One unit is one model unit; x wraps round, y runs from the top of the cloth to its hem."""
import math

import bpy
import numpy as np

T = math.tau
GOLD, PALE, INK = 'ffc94a', 'fff2c4', '0d0b1c'


class Sheet:
    def __init__(self, w, h, px=620):
        self.w, self.h, self.px = w, h, px
        self.a = np.zeros((int(h * px), int(w * px), 4), np.float32)

    def _lay(self, x0, y0, m, colour):   # m is a mask whose first cell is pixel (x0, y0)
        H, W = self.a.shape[:2]
        ys, xs = np.arange(m.shape[0]) + y0, (np.arange(m.shape[1]) + x0) % W
        ok = (ys >= 0) & (ys < H)
        m, ys = m[ok][..., None], ys[ok]
        c = np.array([int(colour[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)
        q = self.a[np.ix_(ys, xs)]
        q[..., :3] = np.where(q[..., 3:] > 0, q[..., :3] * (1 - m) + c * m, c)
        q[..., 3:] = np.maximum(q[..., 3:], m)
        self.a[np.ix_(ys, xs)] = q

    def _grid(self, x, y, r):
        p, k = self.px, int(r * self.px) + 3
        x0, y0 = int(x * p) - k, int(y * p) - k
        yy, xx = np.mgrid[0:2 * k + 1, 0:2 * k + 1]
        return x0, y0, (xx + x0) / p - x, (yy + y0) / p - y

    def _soft(self, d):
        return np.clip(0.5 - d * self.px, 0, 1).astype(np.float32)

    def bar(self, y0, y1, colour, x0=None, x1=None):
        p = self.px
        a, b = (0, self.a.shape[1]) if x0 is None else (int(x0 * p), int(x1 * p))
        self._lay(a, int(y0 * p), np.ones((max(1, int((y1 - y0) * p)), max(1, b - a)), np.float32), colour)

    def disc(self, x, y, r, colour):
        x0, y0, dx, dy = self._grid(x, y, r)
        self._lay(x0, y0, self._soft(np.hypot(dx, dy) - r), colour)

    def moon(self, x, y, r, phase, colour):   # phase -1..1: a sliver, a half, full at 0
        x0, y0, dx, dy = self._grid(x, y, r)
        d = np.hypot(dx, dy) - r
        if phase:
            d = np.maximum(d, r * 0.98 - np.hypot(dx - math.copysign(2 * r * (1 - abs(phase)), phase), dy))
        self._lay(x0, y0, self._soft(d), colour)

    def blossom(self, x, y, r, colour, heart=None, n=5):
        x0, y0, dx, dy = self._grid(x, y, r)
        a = np.arctan2(dy, dx) * n / 2 + math.pi / 4
        self._lay(x0, y0, self._soft(np.hypot(dx, dy) - r * (0.56 + 0.44 * np.abs(np.cos(a)) ** 0.7)), colour)
        if heart:
            self.disc(x, y, r * 0.22, heart)

    def star(self, x, y, r, colour):
        x0, y0, dx, dy = self._grid(x, y, r)
        self._lay(x0, y0, self._soft((np.sqrt(np.abs(dx)) + np.sqrt(np.abs(dy))) ** 2 - r), colour)

    def line(self, pts, r, colour, r2=None):
        n = len(pts)
        for i in range(n - 1):
            (ax, ay), (bx, by) = pts[i], pts[i + 1]
            k = max(1, int(math.hypot(bx - ax, by - ay) / (r * 0.5)))
            for j in range(k):
                t = j / k
                q = (i + t) / (n - 1)
                self.disc(ax + (bx - ax) * t, ay + (by - ay) * t, r + ((r2 if r2 is not None else r) - r) * q, colour)

    def brush(self, pts, w, colour, fat=0.35):   # one pull of a loaded brush: through every point, thin at both ends
        P = [np.array(p, float) for p in pts]
        out, n = [], 18 * (len(P) - 1)
        for i in range(n + 1):
            t = i / n * (len(P) - 1)
            j = min(len(P) - 2, int(t))
            u, (a, b, c, d) = t - j, (P[max(0, min(len(P) - 1, j + q))] for q in (-1, 0, 1, 2))
            out.append(0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
        for i, (a, b) in enumerate(zip(out, out[1:])):
            t = i / n
            r = w * max(0.12, math.sin(math.pi / 2 * min(1, t / fat)) if t < fat else math.cos(math.pi / 2 * (t - fat) / (1 - fat)) ** 0.7)
            for q in range(4):
                p = a + (b - a) * q / 4
                self.disc(p[0], p[1], r, colour)

    def curl(self, x, y, r, s, w, colour, turns=1.3, a0=0.0):
        pts = []
        for i in range(34):
            t = i / 33
            a, q = a0 + s * t * turns * T, r * (1 - t * 0.86)
            pts.append((x + math.cos(a) * q, y + math.sin(a) * q))
        self.line(pts, w, colour, w * 0.8)

    def cloud(self, x, y, k, w, colour, s=1):   # two curls leaning on each other, and a tail of breath
        self.curl(x - 0.40 * k * s, y, 0.34 * k, s, w, colour, 1.35, math.pi / 2)
        self.curl(x + 0.32 * k * s, y - 0.10 * k, 0.44 * k, -s, w, colour, 1.35, math.pi / 2)
        self.line([(x - 0.40 * k * s, y + 0.34 * k), (x, y + 0.40 * k), (x + 0.32 * k * s, y + 0.34 * k), (x + 0.9 * k * s, y + 0.30 * k), (x + 1.45 * k * s, y + 0.06 * k)], w, colour, w * 0.2)

    def image(self, name):
        if name in bpy.data.images:
            return bpy.data.images[name]
        H, W = self.a.shape[:2]
        im = bpy.data.images.new(name, W, H, alpha=True)
        im.alpha_mode = 'CHANNEL_PACKED'
        im.pixels.foreach_set(self.a.ravel())
        im.pack()
        return im


# The night over the moon palace: every phase of the moon round the hem.
def moonhem():
    s, R = Sheet(2.8, 0.62), np.random.default_rng(4)
    for i in range(46):
        x, y = R.uniform(0, 2.8), R.uniform(0.10, 0.44)
        s.star(x, y, R.uniform(0.006, 0.017), PALE)
    for i in range(7):
        s.cloud(i * 0.4 + 0.15, 0.385 + 0.035 * (i % 2), 0.072, 0.0042, GOLD, 1 if i % 2 else -1)
    s.bar(0.478, 0.612, '241056')
    for y0, y1 in ((0.474, 0.482), (0.489, 0.4925), (0.596, 0.612)):
        s.bar(y0, y1, GOLD)
    for i, p in enumerate((0, -0.72, -0.45, -0.20, 0, 0.20, 0.45, 0.72) * 2):
        x = (i + 0.5) * 0.175
        s.moon(x, 0.544, 0.033, p, PALE)
        s.star(x + 0.0875, 0.544, 0.017, GOLD)
    return s


# Ghost fire licking up a sleeve.
def firehem(w=1.3, h=0.34, ground='16266e', flame='58d4ff'):
    s = Sheet(w, h)
    s.bar(h - 0.125, h, ground)
    s.bar(h - 0.133, h - 0.123, GOLD)
    s.bar(h - 0.014, h, GOLD)
    n = round(w / 0.13)
    for i in range(n):
        x = (i + 0.5) * w / n
        s.curl(x, h - 0.066, 0.034, 1 if i % 2 else -1, 0.0062, flame, 1.25, math.pi / 2)
        s.line([(x + 0.034, h - 0.035), (x + 0.056, h - 0.065), (x + 0.050, h - 0.100)], 0.0058, flame, 0.001)
    return s


# Clouds on a plain coat, hardly darker than the coat.
def faintcloud(w, h, colour, k=0.10, seed=1, rows=3):
    s, n = Sheet(w, h, 420), max(2, round(w / (k * 3.2)))
    for j in range(rows):
        for i in range(n):
            s.cloud((i + 0.5 * (j % 2) + 0.25) * w / n, (j + 0.55) * h / rows, k, k * 0.055, colour, 1 if (i + j) % 2 else -1)
    return s


# Sleeves in five colours, the way a child wears them on a feast day.
def stripes(w, h, cols=('d8262c', 'ffbe22', '1f9a68', 'fff6e4', '2358d8', 'e8508a'), y0=0.28, y1=0.97):
    s = Sheet(w, h)
    d = (y1 - y0) * h / len(cols)
    for i, c in enumerate(cols):
        s.bar(y0 * h + i * d, y0 * h + (i + 1) * d, c)
        s.bar(y0 * h + i * d - 0.0015, y0 * h + i * d + 0.0015, INK)
    return s


# A dark coat edged with gold; the edges of an open front are the ends of the sheet.
def goldedge(w, h, side=0.035, hem=0.075, colour=GOLD, ground=None):
    s = Sheet(w, h)
    if ground:
        for a, b in ((0, side * 1.7), (w - side * 1.7, w)):
            s.bar(0, h, ground, a, b)
        s.bar(h - hem * 1.25, h, ground)
    for a, b in ((side * 1.5, side * 1.75), (w - side * 1.75, w - side * 1.5), (0, side * 0.35), (w - side * 0.35, w)):
        s.bar(0, h - hem * 1.2 if a > side and b < w - side else h, colour, a, b)
    s.bar(h - hem * 1.28, h - hem * 1.12, colour)
    s.bar(h - hem * 0.20, h, colour)
    n = round((w - side * 4) / 0.085)
    for i in range(n):
        x = side * 2 + (i + 0.5) * (w - side * 4) / n
        s.blossom(x, h - hem * 0.66, 0.021, colour, INK, 4 + i % 2)
    return s


# A ribbon: a thin gold line down each side and a woven end.
def ribbon(l, wide, colour=GOLD, end=0.16, ground=None):
    s = Sheet(l, wide, 700)
    s.bar(wide * 0.07, wide * 0.15, colour)
    s.bar(wide * 0.85, wide * 0.93, colour)
    if ground:
        s.bar(0, wide, ground, l * (1 - end), l)
    for q in (0.0, 0.035, 0.11):
        x = l * (1 - end + q)
        s.bar(0, wide, colour, x, x + l * 0.010)
    s.blossom(l * (1 - end * 0.40), wide / 2, wide * 0.26, colour, INK)
    return s


# The face of the moon, wrapped round a pestle.
def craters(w=0.86, h=0.34):
    s, R = Sheet(w, h, 520), np.random.default_rng(11)
    for x, y, r in [(R.uniform(0, w), R.uniform(0.07, h - 0.05), R.uniform(0.010, 0.036)) for _ in range(17)]:
        s.disc(x, y, r, 'f2b64a')
        s.disc(x + r * 0.16, y - r * 0.16, r * 0.78, 'ffdf8c')
    return s


# ---- paint on faces. These lie flat against the front of the head: x from the nose, y up.
def pair(s, kind, *a, **k):   # the same stroke on both cheeks
    for m in (-1, 1):
        f = lambda p: (s.w / 2 + m * p[0], p[1] - s.foot)
        if kind == 'brush':
            s.brush([f(p) for p in a[0]], *a[1:], **k)
        elif kind == 'disc':
            s.disc(*f(a[0]), *a[1:])
        else:
            s.curl(*f(a[0]), a[1], m * a[2], *a[3:], **k)


def face(w, foot, top, px=1400):
    s = Sheet(w, top - foot, px)
    s.foot = foot
    return s


# A laughing mask: one line for each year it has been laughing.
def laugh():
    s, RED = face(0.44, -0.26, 0.22), 'd8202c'
    pair(s, 'brush', [(0.034, 0.112), (0.074, 0.150), (0.130, 0.150), (0.190, 0.092)], 0.0150, INK, 0.40)
    pair(s, 'brush', [(0.140, 0.030), (0.158, 0.048), (0.190, 0.060)], 0.0075, RED, 0.2)
    pair(s, 'brush', [(0.144, 0.014), (0.164, 0.022), (0.192, 0.020)], 0.0050, RED, 0.2)
    pair(s, 'brush', [(0.040, 0.006), (0.078, -0.022), (0.100, -0.044), (0.140, -0.040)], 0.0050, INK, 0.5)
    pair(s, 'disc', (0.126, -0.014), 0.026, RED)
    pair(s, 'brush', [(0.0, -0.058), (0.050, -0.050), (0.095, -0.028), (0.146, 0.012)], 0.0042, INK, 0.45)
    pair(s, 'brush', [(0.0, -0.140), (0.045, -0.131), (0.085, -0.101), (0.112, -0.067)], 0.0040, INK, 0.45)
    pair(s, 'curl', (0.052, -0.176), 0.020, 1, 0.0036, INK, 1.2, math.pi / 2)
    pair(s, 'brush', [(0.0, 0.122), (0.014, 0.146), (0.003, 0.186)], 0.0080, RED, 0.45)
    s.disc(s.w / 2, 0.118 - s.foot, 0.0105, GOLD)
    return s


# The goblin paints his face before a wrestling match, with whatever he is made of.
def ghostly():
    s, LIT, DEEP = face(0.62, -0.24, 0.30), '8ce6ff', '070a26'
    pair(s, 'brush', [(0.040, 0.030), (0.080, 0.076), (0.140, 0.082), (0.204, 0.112)], 0.0120, DEEP, 0.5)
    pair(s, 'brush', [(0.052, 0.000), (0.102, -0.020), (0.156, 0.010), (0.200, 0.052)], 0.0080, DEEP, 0.5)
    for q in range(3):
        pair(s, 'brush', [(0.236 - 0.010 * q, 0.016 - 0.036 * q), (0.200 - 0.008 * q, -0.004 - 0.036 * q), (0.150 - 0.004 * q, -0.018 - 0.030 * q)], 0.0085 - 0.0012 * q, LIT, 0.25)
    pair(s, 'brush', [(0.0, 0.142), (0.018, 0.170), (0.044, 0.180), (0.030, 0.212)], 0.0080, LIT, 0.4)
    s.brush([(s.w / 2, 0.016 - s.foot), (s.w / 2 + 0.003, 0.070 - s.foot), (s.w / 2, 0.130 - s.foot)], 0.0075, LIT, 0.5)
    return s


# The mask on the brute. Whoever painted it was in a hurry to finish.
def scowl():
    s, TEAL, OCHRE = face(0.50, -0.30, 0.28), '137a80', 'e09a28'
    pair(s, 'brush', [(0.022, 0.078), (0.080, 0.112), (0.140, 0.140), (0.196, 0.196)], 0.0200, INK, 0.45)
    pair(s, 'brush', [(0.034, 0.020), (0.086, 0.000), (0.142, 0.018), (0.196, 0.070)], 0.0130, INK, 0.45)
    pair(s, 'brush', [(0.040, -0.004), (0.092, -0.024), (0.150, -0.004), (0.200, 0.040)], 0.0095, TEAL, 0.45)
    for q in range(3):
        pair(s, 'brush', [(0.216 - 0.012 * q, -0.030 - 0.040 * q), (0.176 - 0.010 * q, -0.052 - 0.036 * q), (0.140 - 0.004 * q, -0.060 - 0.030 * q)], 0.0100, TEAL, 0.25)
    pair(s, 'brush', [(0.012, 0.128), (0.040, 0.172), (0.018, 0.232)], 0.0105, TEAL, 0.45)
    pair(s, 'brush', [(0.052, 0.168), (0.076, 0.200), (0.062, 0.240)], 0.0080, OCHRE, 0.45)
    s.brush([(s.w / 2, 0.110 - s.foot), (s.w / 2 + 0.002, 0.160 - s.foot), (s.w / 2, 0.214 - s.foot)], 0.0130, OCHRE, 0.5)
    pair(s, 'brush', [(0.0, -0.058), (0.070, -0.050), (0.130, -0.078), (0.160, -0.132), (0.130, -0.190), (0.066, -0.212), (0.0, -0.214)], 0.0085, INK, 0.5)
    s.brush([(s.w / 2, 0.058 - s.foot), (s.w / 2, 0.020 - s.foot), (s.w / 2, -0.014 - s.foot)], 0.0095, TEAL, 0.5)
    return s


# The stone beast: river-blue lines, the kind that are cut first and painted every spring.
def warden():
    s, BLUE, DEEP = face(0.62, -0.30, 0.26), '1f7ab4', '10204c'
    pair(s, 'brush', [(0.040, 0.052), (0.080, 0.112), (0.150, 0.128), (0.215, 0.150)], 0.0130, DEEP, 0.55)
    pair(s, 'brush', [(0.062, 0.022), (0.120, -0.002), (0.182, 0.036), (0.232, 0.070)], 0.0085, DEEP, 0.55)
    for q in range(3):
        pair(s, 'brush', [(0.268 - 0.012 * q, 0.030 - 0.050 * q), (0.222 - 0.010 * q, 0.012 - 0.052 * q), (0.180 - 0.010 * q, -0.006 - 0.046 * q)], 0.0120 - 0.0015 * q, BLUE, 0.25)
    for x, z in ((0.086, -0.046), (0.108, -0.032), (0.112, -0.058)):
        pair(s, 'disc', (x, z), 0.0062, DEEP)
    pair(s, 'curl', (0.050, 0.196), 0.030, 1, 0.0060, BLUE, 1.3, math.pi / 2)
    pair(s, 'brush', [(0.0, 0.120), (0.022, 0.156), (0.012, 0.206)], 0.0100, BLUE, 0.4)
    pair(s, 'curl', (0.080, -0.232), 0.024, 1, 0.0050, BLUE, 1.2, math.pi / 2)
    return s


# A paper charm: strokes nobody alive can read.
def charm(w=0.24, h=0.066):
    s, R = Sheet(w, h, 900), np.random.default_rng(3)
    y = h / 2
    s.bar(h * 0.06, h * 0.10, INK, w * 0.04, w * 0.96)
    s.bar(h * 0.90, h * 0.94, INK, w * 0.04, w * 0.96)
    s.curl(w * 0.16, y, h * 0.26, 1, 0.0022, INK, 1.4)
    s.line([(w * 0.26, y), (w * 0.94, y)], 0.0020, INK)
    for i in range(7):
        x, k = w * (0.34 + i * 0.088), h * R.uniform(0.18, 0.34)
        s.line([(x, y - k), (x + R.uniform(-0.006, 0.006), y + k)], 0.0024, INK, 0.0010)
        if i % 2:
            s.line([(x - 0.008, y - k * 0.6), (x + 0.012, y - k * 0.9)], 0.0018, INK)
            s.disc(x + 0.010, y + k * 0.7, 0.0032, INK)
    return s
