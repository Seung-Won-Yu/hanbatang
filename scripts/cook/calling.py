"""What the two new ones carry: a bead that comes back, and names on slips of paper. Icons for the menu, and the small ones that fly."""
import math
import random

import numpy as np

from muse import T, flare, gouache, swirl, tongue
from prints import Sheet


def slip(w, h, seed, strokes=3, seal=True, frame=True, px=1400):   # one name, brushed from the top down, and the red mark that makes it final
    s, R = Sheet(w, h, px), np.random.default_rng(seed)
    ink = '14141f'
    if frame:
        for a, b in ((0.030, 0.045), (0.955, 0.970)):
            s.bar(h * a, h * b, '8a90a8', w * 0.07, w * 0.93)
        for x in (0.07, 0.91):
            s.bar(h * 0.030, h * 0.970, '8a90a8', w * x, w * (x + 0.018))
    room = 0.66 if seal else 0.88
    k = h * room / strokes
    for i in range(strokes):
        x, y, q = w * 0.5, h * 0.08 + k * (i + 0.5), min(k, w) * 0.40
        t = q * 0.145
        s.brush([(x - q, y - q * 0.55), (x, y - q * 0.70), (x + q, y - q * 0.62)], t, ink, 0.25)
        s.brush([(x + q * R.uniform(-0.15, 0.15), y - q * 1.0), (x, y), (x - q * R.uniform(0.0, 0.7), y + q * 0.95)], t, ink, 0.30)
        if i % 2:
            s.brush([(x + q * 0.05, y - q * 0.05), (x + q * 0.55, y + q * 0.45), (x + q * 1.0, y + q * 0.80)], t * 1.1, ink, 0.55)
        else:
            s.brush([(x - q * 0.75, y + q * 0.15), (x + q * 0.1, y + q * 0.05), (x + q * 0.80, y + q * 0.12)], t * 0.9, ink, 0.3)
    if seal:
        y0, y1 = h * 0.775, h * 0.775 + w * 0.42
        s.bar(y0, y1, 'c22a22', w * 0.29, w * 0.71)
        for a, b, c, d in ((0.36, 0.64, 0.10, 0.14), (0.36, 0.40, 0.10, 0.32), (0.60, 0.64, 0.10, 0.32), (0.36, 0.64, 0.28, 0.32), (0.48, 0.52, 0.14, 0.28)):
            s.bar(y0 + w * c, y0 + w * d, 'fff2e0', w * a, w * b)
    return s


def sheet(K, par, w, h, mat, bend=lambda u, v: 0.0, n=26, thick=0.010):   # paper: x across, z up, and `bend` pushes it towards or away from you
    v, f, uv = [], [], []
    for j in range(n + 1):
        for i in range(n + 1):
            v.append(((i / n - 0.5) * w, bend(i / n - 0.5, j / n), h * (0.5 - j / n)))
    for j in range(n):
        for i in range(n):
            a = j * (n + 1) + i
            f.append((a, a + n + 1, a + n + 2, a + 1))
            uv += [(i / n, j / n), (i / n, (j + 1) / n), ((i + 1) / n, (j + 1) / n), ((i + 1) / n, j / n)]
    o = K.mesh(v, f, mat, par, uvs=uv)
    m = o.modifiers.new('s', 'SOLIDIFY')
    m.thickness, m.offset = thick, 0
    return o


def paper(K, name, art, glow=0.10):
    return gouache(K, name, 'b4aeb0', 'f4eee0', 'ffffff', -0.2, 1.2, 'ffffff', '3a3450', rough=0.92, stroke=0.10, line=0.15, rim=0.1, art=art, glow=glow)


def orb(K, g, r, seed=3, strands=9, reach=1.0):
    """The bead: something bright asleep in blue glass, and one fire wound about it the way a tail goes round a fox."""
    R = random.Random(seed)
    z = g.location.z
    pearl = flare(K, 'pearl', '1c48e0', '3f9cfa', 'b4f0ff', z - r * 0.9, z + r * 1.0, 1.15, '1c40c8', strand=0.45)
    licks = [gouache(K, 'lick%d' % q, a, b, c, z - r * 1.6, z + r * 1.7, d, '0a1460', rough=0.7, stroke=0.45, lay=(14.0, 14.0, 5.0), line=0.4, glow=e) for q, (a, b, c, d, e) in enumerate((('142a9c', '2a62e0', '5aa8ff', 'a0dcff', 0.35), ('2a62e0', '58b8fa', 'b0ecff', 'e0fcff', 0.55), ('7fd6ff', 'd8f8ff', 'ffffff', 'ffffff', 0.85)))]
    core = flare(K, 'foxcore', 'ffffff', 'e8fcff', 'c8f4ff', z - r, z + r, 1.7, 'e0f8ff', strand=0.1)
    K.ball((0, 0, 0), r, pearl, g, seg=64)
    for o, q, k in (((-0.25, -0.85, 0.42), 1, 0.60), ((0.62, -0.72, -0.05), -1, 0.40), ((-0.20, -0.78, -0.55), 1, 0.32)):
        n = np.array(o) / np.linalg.norm(o)
        swirl(K, g, tuple(n * r * 0.995), o, r * k, r * 0.052, core, q, 1.35)
    K.ball((-r * 0.40, -r * 0.80, r * 0.55), r * 0.10, K.mat('spark', 'ffffff', rough=0.4, glow=3.0), g, (1.5, 0.6, 0.9), seg=16)
    K.ball((0, 0, 0), r * 1.08, K.mat('glassy', 'd8f6ff', rough=0.04, glass=1.0, ior=1.10), g, seg=64)

    def wind(a0, a1, r0, r1, y0, y1, w, m, n=9):   # points round the glass, from in front of it to behind
        P = []
        for i in range(n):
            t = i / (n - 1)
            a, q = a0 + (a1 - a0) * t, r * (r0 + (r1 - r0) * t ** 1.5) * 1.16
            P.append((math.cos(a) * q, r * (y0 + (y1 - y0) * t), math.sin(a) * q))
        tongue(K, g, P, r * w, m, 0.62, n=54, seg=18, belly=0.42)
    a = -2.75   # it starts low on the left, goes under, and comes up on the right
    wind(a, a + 4.1, 1.02, 1.72 * reach, -0.55, 0.20, 0.34, licks[0])
    for i in range(strands):
        t = i / (strands - 1)
        wind(a + 0.35 * t + R.uniform(-0.05, 0.05), a + 2.3 + 2.25 * t + R.uniform(-0.1, 0.1), 0.98 + 0.05 * (i % 3), (1.50 + 0.34 * (i % 3) / 2 - 0.10 * t) * reach, -0.72 + 0.10 * (i % 2), 0.10 + 0.1 * (i % 3), 0.150 - 0.012 * (i % 3), licks[1 if i % 3 else 0])
    for i in range(4):
        wind(a + 0.25 + 0.42 * i, a + 1.9 + 0.62 * i, 0.99, 1.22 * reach, -0.86, -0.30, 0.075, licks[2])


def bead(K):   # icon
    g = K.empty(K.root, (0, 0, 0.62))
    g.rotation_euler = (-0.70, 0, 0)
    orb(K, g, 0.46)
    for x, z, s, m in ((0.84, 0.66, 0.17, 1), (-0.86, 0.62, 0.13, 1), (-0.66, 0.92, 0.09, 2)):   # and three that got away
        for q in range(3):
            b = (q - 1) * 0.55
            tongue(K, g, [(x, 0, z), (x + math.sin(b) * s * 0.8, 0, z + s * 0.7), (x + math.sin(b) * s * 0.3 + s * 0.2, 0, z + s * (1.9 if q == 1 else 1.2))], s * 0.42, K.mats['lick%d' % (m if q == 1 else 0)], 0.7, n=16, seg=12, belly=0.3)


def flybead(K):   # b/bead
    g = K.empty(K.root, (0, 0, 0))
    g.rotation_euler = (-0.70, 0, 0)
    orb(K, g, 0.188, 5, 7, 0.90)


def tag(K):   # b/tag
    g = K.empty(K.root, (0, 0, 0))
    g.rotation_euler = (-0.873, 0.05, 0)
    m = gouache(K, 'tagp', 'd8d4d4', 'fbf6ea', 'ffffff', -0.4, 0.4, 'ffffff', '5a5470', rough=0.95, stroke=0.04, line=0.25, rim=0.05, glow=0.25, art=slip(0.25, 0.47, 12, 2, frame=False, px=2200))
    sheet(K, g, 0.25, 0.47, m, lambda u, v: 0.05 * (v - 0.4) ** 2 - 0.25 * u * u - 0.10 * max(0, v - 0.75), thick=0.012)
    K.ball((0, -0.012, 0.205), 0.016, K.mat('pinb', '3a62b8', rough=0.5), g, seg=14)


def roll(K):   # icon: a sheaf of names on one cord, and the brush that is not finished
    R = random.Random(6)
    g = K.empty(K.root, (-0.12, 0.05, 0.60))
    g.rotation_euler = (-0.74, 0.0, 0.0)
    cord = gouache(K, 'cordr', '4a0a16', 'a82a2a', 'd8604a', -0.2, 1.4, 'f0a088', '20040a', rough=0.9, stroke=0.4, lay=(24.0, 24.0, 24.0))
    silver, ink = K.mat('silver', 'b8c4dc', rough=0.34, metal=1.0), gouache(K, 'inkw', '05060e', '151a2c', '3a466a', -0.2, 1.3, '9cb0e0', '020308', rough=0.55, stroke=0.45, lay=(26.0, 26.0, 2.2))
    hole = K.empty(g, (0.10, 0, 0.60))
    for i in range(6):   # fanned from the hole they hang by, the last name on top
        q = i - 5
        e = K.empty(hole, (0, 0.030 * (5 - i), 0))
        e.rotation_euler = (0, -0.19 * q - 0.30 + R.uniform(-0.02, 0.02), 0)
        m = paper(K, 'slip%d' % i, slip(0.46, 1.24, 20 + i, 3), 0.10 if i == 5 else 0.03)
        o = K.empty(e, (0, 0, -0.52))
        sheet(K, o, 0.46, 1.24, m, lambda u, v, i=i: -0.10 * (v - 0.35) ** 2 * (1 + 0.3 * (i % 2)) - 0.12 * u * u, thick=0.014)
    K.turned([(0.030, -0.020), (0.052, 0), (0.030, 0.020)], silver, hole, (0, -0.030, 0), seg=30).rotation_euler = (math.pi / 2, 0, 0)
    K.tube([(0, -0.05, 0), (-0.05, -0.08, 0.12), (0.02, -0.08, 0.26), (0.10, -0.08, 0.16), (0.02, -0.07, 0.02)], 0.022, cord, hole)
    for s in (-1, 1):
        K.tube([(0.0, -0.07, 0.0), (s * 0.05 + 0.02, -0.12, -0.12), (s * 0.08 + 0.04, -0.13, -0.26)], 0.018, cord, hole)
        for i in range(8):
            a = i / 8 * T
            tongue(K, hole, [(s * 0.08 + 0.04, -0.13, -0.25), (s * 0.08 + 0.04 + math.cos(a) * 0.030, -0.14 + math.sin(a) * 0.02, -0.34), (s * 0.08 + 0.04 + math.cos(a) * 0.038, -0.14 + math.sin(a) * 0.02, -0.44)], 0.017, cord, 1.0, tip=0.5, n=10, seg=8)
    b = K.empty(g, (0.36, -0.20, -0.10))   # black lacquer, silver at the neck, and on the tip a drop of the cold light he writes with
    b.rotation_euler = (0, 0.52, 0)
    K.turned([(0.058, -0.34), (0.066, -0.10), (0.060, 0.50), (0.046, 0.86), (0, 0.88)], ink, b, seg=36)
    for z in (-0.33, -0.25, 0.80):
        K.turned([(0.052, z - 0.022), (0.078 if z < 0 else 0.062, z), (0.052, z + 0.022)], silver, b, seg=36)
    hairs = gouache(K, 'hairs', 'b8b0a8', 'efe6d6', 'ffffff', -0.2, 0.6, 'ffffff', '4a4460', rough=0.9, stroke=0.6, lay=(30.0, 30.0, 1.6))
    K.turned([(0, -0.35), (0.066, -0.355), (0.096, -0.45), (0.088, -0.56), (0.040, -0.70), (0, -0.78)], hairs, b, seg=36)
    wet = flare(K, 'wet', '2a62e0', '58c0ff', 'c8f4ff', -0.3, 0.5, 1.4, '7fd6ff', strand=0.3)
    K.turned([(0.080, -0.575), (0.0815, -0.60), (0.046, -0.70), (0.004, -0.795), (0, -0.80)], wet, b, seg=36)
    K.tube([(0, 0, 0.88), (0.03, 0, 0.95), (0, 0, 1.00), (-0.03, 0, 0.95), (0, 0, 0.88)], 0.012, cord, b)


CALLING = {'bead': bead, 'roll': roll}
TOKENS = {'flybead': flybead, 'tag': tag}
TOKEN_ROOM = {'flybead': (150, 150, 75, 150), 'tag': (110, 110, 55, 150)}
