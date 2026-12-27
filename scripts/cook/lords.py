"""Whoever a village belongs to until you take it back: the centipede, the iron serpent's long body, the robber with nine heads.

A long body is baked in pieces, one link at a time, and the game lays the links along the ground.
Every piece faces -y, and its middle stands on the origin."""
import math
import random

import numpy as np
from mathutils import Vector

import prints
from muse import T, band, cloth, face_up, flare, gaze, gouache, grip, iron_head, iron_paint, iron_skin, paw, spline, swirl, tongue
from whittle import block, carve, cut, egg, limb

GOLD = lambda K: K.mat('gold', 'f0b23c', rough=0.28, metal=1.0)


# ---- the centipede
# Gold leaf on lacquer: two clouds that lean on a flower, and a hem of blossoms.
def shellgold(w, h):
    s = prints.Sheet(w, h, 520)
    G = prints.GOLD
    for y0, y1 in ((0.835, 0.865), (0.965, 0.995)):
        s.bar(h * y0, h * y1, G)
    n = 9
    for i in range(n):
        s.disc((i + 0.5) * w / n, h * 0.915, 0.0185, G)
    s.blossom(w / 2, h * 0.45, 0.130, G, '2a040c', 6)
    s.blossom(w / 2, h * 0.45, 0.060, '7c1218', G, 6)
    for m in (-1, 1):
        s.curl(w / 2 + m * 0.265, h * 0.44, 0.112, m, 0.0190, G, 1.25, math.pi / 2)
        s.curl(w / 2 + m * 0.440, h * 0.56, 0.082, -m, 0.0165, G, 1.2, math.pi / 2)
        s.line([(w / 2 + m * 0.10, h * 0.62), (w / 2 + m * 0.20, h * 0.735), (w / 2 + m * 0.36, h * 0.75), (w / 2 + m * 0.52, h * 0.69)], 0.0165, G, 0.004)
        s.line([(w / 2 + m * 0.12, h * 0.20), (w / 2 + m * 0.27, h * 0.13), (w / 2 + m * 0.44, h * 0.20), (w / 2 + m * 0.54, h * 0.32)], 0.0150, G, 0.004)
    return s


def mite_paint(K):
    lacq = gouache(K, 'lacq', '08020a', '4c0a14', 'a4242a', 0.14, 0.74, 'ff9a62', '080106', rough=0.62, spec=0.16, stroke=0.30, line=0.6, art=shellgold(1.26, 0.80), foil=0.55, rim=0.10)
    dark = gouache(K, 'dark', '0a0308', '2c0c14', '5c1e24', 0.0, 0.60, 'c8604a', '050106', rough=0.6, spec=0.2, stroke=0.30, rim=0.12)
    lip = gouache(K, 'lip', '0c0408', '1e1016', '4a2a30', 0.0, 0.70, 'e0a060', '050106', rough=0.35, spec=0.5)
    bone = gouache(K, 'mbone', '7a4210', 'd8963a', 'ffe290', 0.0, 0.56, 'fff6cc', '2c1206', rough=0.42, stroke=0.16, line=0.5)
    ink = gouache(K, 'mink', '08040a', '1c1018', '4a2c36', 0.0, 0.5, 'c08a70', '030104', rough=0.35)
    amber = K.mat('amber', 'ff9408', rough=0.5, glow=1.25)
    return lacq, dark, lip, bone, ink, amber


# One plate of the back, hung like the eave of a roof: the rear corners turn up.
def plate(K, par, y0, y1, w, h, z, mat, lip, eave=0.10, thick=0.030):
    nu, nv, v, f, uv = 45, 15, [], [], []

    def at(u, t, up=0.0):
        a = abs(u)
        x = u * w * (0.86 + 0.14 * math.sin(t * math.pi * 0.62))
        y = y0 + (y1 - y0) * t + eave * a ** 3 * t - 0.05 * a ** 2 * (1 - t)
        keel = 0.045 * math.exp(-(u / 0.13) ** 2) * (0.4 + 0.6 * t) - 0.026 * math.exp(-((a - 0.60) / 0.040) ** 2)
        return Vector((x, y, z + h * (1 - a ** 2.1) + 0.06 * t + eave * 0.85 * a ** 5 * t + keel + up))
    for j in range(nv):
        for i in range(nu):
            v.append(at(i / (nu - 1) * 2 - 1, j / (nv - 1)))
    for j in range(nv - 1):
        for i in range(nu - 1):
            f.append((j * nu + i, j * nu + i + 1, (j + 1) * nu + i + 1, (j + 1) * nu + i))
            uv += [(a / (nu - 1) * 0.998 + 0.001, b / (nv - 1)) for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))]
    o = K.mesh(v, f, mat, par, uvs=uv)
    m = o.modifiers.new('s', 'SOLIDIFY')
    m.thickness, m.offset = thick, -1
    K.tube([tuple(at(i / 14 * 2 - 1, 1.0, 0.004)) for i in range(15)], thick * 0.72, lip, par)   # a rolled lip along the back edge
    return at


# Thigh out and up, shin down, and a claw that ticks on the stones. `swing` is how far it reaches forward.
def shank(K, par, x, y, s, swing, bone, ink, lip, size=1.0, z=0.20):
    a, b, c, d = Vector((s * x, y, z)), Vector((s * (x + 0.27 * size), y - swing * 0.55, z + 0.13 * size)), Vector((s * (x + 0.50 * size), y - swing * 1.05, 0.13 * size)), Vector((s * (x + 0.545 * size), y - swing * 1.25 - 0.02, -0.02))
    carve(K, par, [limb(tuple(a), tuple(b), 0.072 * size, 0.062 * size), egg(tuple(b), 0.076 * size), limb(tuple(b), tuple(c), 0.066 * size, 0.044 * size), egg(tuple(c), 0.052 * size)], bone, melt=0.016, step=0.010)
    tongue(K, par, [tuple(c.lerp(d, -0.1)), tuple(c.lerp(d, 0.5) + Vector((s * 0.03, 0, 0))), tuple(d)], 0.046 * size, ink, 0.9, n=12, seg=12)
    for q, r in ((0.30, 0.080), (0.72, 0.060)):
        p, k = b.lerp(c, q), (c - b).normalized()
        o = K.turned([(r * 0.78 * size, -0.012), (r * size, 0), (r * 0.78 * size, 0.012)], lip, par, tuple(p), seg=20)
        o.rotation_mode, o.rotation_quaternion = 'QUATERNION', k.to_track_quat('Z', 'Y')


# A low crest down the middle, leaning back.
def spurs(K, par, row, z, lip, bone):
    for y, l in row:
        tongue(K, par, [(0, y - 0.05, z - 0.03), (0, y + 0.02, z + l * 0.55), (0, y + 0.13, z + l)], 0.052, lip, 0.55, n=14, seg=12, belly=0.3)
        tongue(K, par, [(0, y + 0.035, z + l * 0.50), (0, y + 0.075, z + l * 0.80), (0, y + 0.14, z + l * 1.02)], 0.028, bone, 0.6, n=10, seg=10, belly=0.2)


def lampion(K, par, s, x, y, z, amber, lip, r=0.040):
    K.ball((s * x, y, z), r * 1.35, lip, par, (0.8, 1.25, 0.8), seg=16)
    K.ball((s * (x + 0.014), y, z + 0.022), r, amber, par, (0.8, 1.25, 0.9), seg=16)


def mite_link(K, f):
    lacq, dark, lip, bone, ink, amber = mite_paint(K)
    body, way = K.empty(K.root), 1 if f == 1 else -1
    carve(K, body, [egg((0, 0.02, 0.25), (0.42, 0.50, 0.17)), egg((0, -0.20, 0.23), (0.40, 0.26, 0.15)), egg((0, 0.28, 0.25), (0.40, 0.24, 0.16))], dark, melt=0.05, step=0.012)
    plate(K, body, -0.50, -0.10, 0.450, 0.230, 0.245, dark, lip, 0.05)
    plate(K, body, -0.32, 0.47, 0.585, 0.330, 0.235, lacq, lip, 0.12)
    spurs(K, body, ((-0.12, 0.10), (0.14, 0.12), (0.40, 0.15)), 0.585, lip, bone)
    for s in (-1, 1):
        for y, k in ((-0.24, 1.0), (0.20, 1.06)):
            shank(K, body, 0.40, y, s, 0.20 * way * s * (1 if y < 0 else -1), bone, ink, lip, k)
        for y in (-0.10, 0.10, 0.30):   # lamps along the side, so the back is never quite dark
            lampion(K, body, s, 0.572 + 0.012 * (y > 0), y, 0.262, amber, lip)


def mite_face():
    s, G = prints.face(1.10, -0.44, 0.50, 760), prints.GOLD
    P = lambda *a, **k: prints.pair(s, *a, **k)
    P('brush', [(0.06, 0.02), (0.17, 0.17), (0.33, 0.20), (0.46, 0.34)], 0.034, prints.INK, 0.5)
    P('brush', [(0.07, -0.05), (0.21, -0.11), (0.36, -0.02), (0.47, 0.12)], 0.024, prints.INK, 0.5)
    for q in range(3):
        P('brush', [(0.52 - 0.02 * q, -0.02 - 0.085 * q), (0.41 - 0.02 * q, -0.10 - 0.075 * q), (0.29 - 0.01 * q, -0.12 - 0.060 * q)], 0.020, 'f2c04a', 0.25)
    P('curl', (0.17, 0.34), 0.075, 1, 0.012, G, 1.3, math.pi / 2)
    P('brush', [(0.0, 0.20), (0.055, 0.30), (0.025, 0.44)], 0.018, G, 0.4)
    s.brush([(s.w / 2, -0.02 - s.foot), (s.w / 2, 0.08 - s.foot), (s.w / 2, 0.17 - s.foot)], 0.018, 'f2c04a', 0.5)
    return s


def pin(K, par, a, b, gold, top, kind):   # one binyeo: a gold rod with something fine on the end
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    K.tube([tuple(a), tuple(a.lerp(b, 0.5)), tuple(b)], 0.020, gold, par, 0.026)
    g = K.empty(par, tuple(b))
    g.rotation_mode, g.rotation_quaternion = 'QUATERNION', d.to_track_quat('Z', 'Y')
    if kind == 0:   # a bead of jade in a gold cup
        K.turned([(0.030, -0.03), (0.060, 0.0), (0.050, 0.030), (0.030, 0.030)], gold, g, seg=24)
        K.ball((0, 0, 0.072), 0.062, top, g, (1, 1, 1.12), seg=24)
    elif kind == 1:   # plum blossom
        for i in range(5):
            c, e = math.cos(i / 5 * T), math.sin(i / 5 * T)
            K.ball((c * 0.058, 0, 0.055 + e * 0.058), 0.043, top, g, (1, 0.5, 1), seg=18)
        K.ball((0, -0.018, 0.055), 0.028, gold, g, seg=16)
        K.ball((0, 0.018, 0.055), 0.028, gold, g, seg=16)
    else:   # a phoenix, near enough
        tongue(K, g, [(0, 0, -0.02), (0.05, 0, 0.07), (0.0, 0, 0.15), (-0.075, 0, 0.175)], 0.044, gold, 0.7, n=20, seg=12)
        for q in range(3):
            tongue(K, g, [(0, 0, 0.01), (0.07 + 0.02 * q, 0, 0.03 + 0.035 * q), (0.15 + 0.01 * q, 0, 0.03 + 0.065 * q)], 0.026, top if q == 1 else gold, 0.5, n=14, seg=10)


def mite_head(K):
    lacq, dark, lip, bone, ink, amber = mite_paint(K)
    gold = GOLD(K)
    mug = gouache(K, 'mug', '2a060a', '8c1a1c', 'd04a34', 0.15, 0.95, 'ffae70', '0c0206', rough=0.52, spec=0.28, stroke=0.22, line=0.6, art=mite_face(), back=0.02)
    hair = gouache(K, 'mhair', '07040c', '17101e', '40304e', 0.4, 1.1, '8a70a0', '020104', rough=0.34, stroke=0.55, lay=(34.0, 34.0, 3.0), line=0.35)
    silk = gouache(K, 'msilk', '6a0a18', 'c8202c', 'f4583c', 0.2, 1.1, 'ffb07a', '25040f', rough=0.6, art=prints.ribbon(1.3, 0.17, end=0.14), foil=0.75)
    jade, coral, pearl = gouache(K, 'jade', '0a6a5a', '3ac8a0', 'b0ffe0', 0.7, 1.7, 'e0fff4', '02302a', rough=0.25), gouache(K, 'coral', '9a3020', 'f07850', 'ffc0a0', 0.7, 1.7, 'ffe0d0', '3a0c08', rough=0.3), gouache(K, 'pearl', 'a8a0c8', 'f4eef4', 'ffffff', 0.7, 1.7, 'ffffff', '3a3460', rough=0.25)
    body = K.empty(K.root)
    carve(K, body, [egg((0, 0.20, 0.27), (0.40, 0.36, 0.17))], dark, step=0.012)
    plate(K, body, 0.02, 0.54, 0.56, 0.310, 0.240, lacq, lip, 0.12)
    for s in (-1, 1):
        shank(K, body, 0.38, 0.22, s, 0.16, bone, ink, lip, 1.0)
        lampion(K, body, s, 0.560, 0.34, 0.265, amber, lip)
    h = face_up(K, body, (0, -0.26, 0.50), 0.52)
    # A face like a temple guardian's: brow, cheek and a mouth that has eaten well.
    skull = [cut(egg((0, 0.10, 0.10), (0.500, 0.300, 0.360)), 120, 2), cut(egg((0, -0.10, -0.13), (0.360, 0.230, 0.230)), 90, 3), egg((0, -0.300, 0.005), (0.080, 0.085, 0.070))]
    for s in (-1, 1):
        skull += [limb((s * 0.055, -0.285, 0.125), (s * 0.300, -0.200, 0.250), 0.066, 0.076), limb((s * 0.300, -0.200, 0.250), (s * 0.520, -0.020, 0.400), 0.074, 0.022), cut(egg((s * 0.330, -0.140, -0.110), (0.170, 0.150, 0.130)), 60, 5), egg((s * 0.062, -0.300, -0.030), (0.052, 0.055, 0.042))]
    m0 = egg((0, -0.265, -0.235), (0.250, 0.20, 0.120))
    jaw = (lambda P: np.maximum(m0[0](P), P[..., 2] - (-0.165 + 0.9 * P[..., 0] ** 2)), m0[1], m0[2])
    carve(K, h, skull, mug, melt=0.022, step=0.0085, bite=0.010, minus=[egg((s * 0.215, -0.270, 0.060), (0.150, 0.13, 0.110), (0, s * -0.42, 0)) for s in (-1, 1)] + [jaw])
    K.ball((0, -0.120, -0.225), 0.220, K.mat('mmaw', '1a0408', rough=0.9), h, (1.05, 0.62, 0.55), seg=28)
    K.ball((0, -0.170, -0.245), 0.105, amber, h, (1.3, 0.6, 0.5), seg=20)   # something it swallowed is still alight
    for i in range(7):
        x = (i - 3) * 0.066
        tongue(K, h, [(x, -0.265 + 0.9 * x * x, -0.150 + 0.8 * x * x), (x, -0.300 + 0.9 * x * x, -0.190 + 0.8 * x * x), (x * 0.96, -0.285 + 0.9 * x * x, -0.250 + 0.03 * (i % 2))], 0.032, bone, 0.8, n=12, seg=12)
    for s in (-1, 1):
        gaze(K, h, (s * 0.215, -0.185, 0.062), 0.128, s, mug, 'ffb81e', 'b84c04', 'ffe9a0', 1.0, (s * -0.12, -0.06), 0.34, 0.50, 0.30, 1.8, (1.12, 0.60, 0.92))
        for x, z, r in ((0.415, 0.150, 0.036), (0.445, 0.065, 0.030), (0.440, -0.010, 0.024)):   # the small eyes behind the big ones
            K.ball((s * x, -0.110 + (x - 0.40) * 0.9, z), r * 1.35, ink, h, (1, 0.7, 1), seg=18)
            K.ball((s * x * 1.01, -0.135 + (x - 0.40) * 0.9, z), r, amber, h, (1, 0.7, 1), seg=18)
        # The poison claws: thick as an arm at the root, black at the point, ringed with gold.
        carve(K, h, [egg((s * 0.400, -0.090, -0.250), (0.150, 0.150, 0.130)), limb((s * 0.420, -0.140, -0.270), (s * 0.560, -0.330, -0.290), 0.130, 0.100)], bone, melt=0.03, step=0.010)
        tongue(K, h, [(s * 0.500, -0.230, -0.285), (s * 0.740, -0.520, -0.290), (s * 0.520, -0.800, -0.300), (s * 0.110, -0.760, -0.320)], 0.125, bone, 0.80, n=34, seg=20, belly=0.22, tip=0.02)
        tongue(K, h, [(s * 0.520, -0.655, -0.296), (s * 0.400, -0.745, -0.300), (s * 0.240, -0.765, -0.305), (s * 0.055, -0.740, -0.325)], 0.074, ink, 0.86, n=22, seg=16, belly=0.12)
        for q, r in ((0.10, 0.128), (0.17, 0.124)):
            o = K.turned([(r * 0.86, -0.020), (r * 1.08, 0), (r * 0.86, 0.020)], gold, h, (s * (0.505 + q * 0.62), -0.262 - q * 0.72, -0.287), seg=32)
            o.rotation_mode, o.rotation_quaternion = 'QUATERNION', Vector((s * 0.62, -0.78, 0)).to_track_quat('Z', 'Y')
        for q in range(3):   # barbs on the inside
            tongue(K, h, [(s * (0.575 - 0.045 * q), -0.430 - 0.095 * q, -0.290), (s * (0.500 - 0.050 * q), -0.440 - 0.080 * q, -0.292), (s * (0.440 - 0.050 * q), -0.430 - 0.070 * q, -0.296)], 0.040, ink, 0.8, n=10, seg=10)
        # Feelers, jointed, twice as long as the face is wide.
        A = [(s * 0.200, -0.140, 0.330), (s * 0.420, -0.420, 0.560), (s * 0.820, -0.460, 0.660), (s * 1.120, -0.180, 0.560), (s * 1.200, 0.200, 0.300)]
        tongue(K, h, A, 0.050, lip, 1.0, n=44, seg=12, belly=0.05, tip=0.10)
        for q in range(13):
            t = 0.04 + q * 0.070
            p, k = spline(A, 0), 0
            B = [Vector(a) for a in A]
            while len(B) > 1: B = [a.lerp(b, t) for a, b in zip(B, B[1:])]
            C = [Vector(a) for a in A]
            while len(C) > 1: C = [a.lerp(b, t + 0.01) for a, b in zip(C, C[1:])]
            r = 0.062 * (1 - 0.72 * t)
            o = K.turned([(r * 0.7, -0.014), (r, 0), (r * 0.7, 0.014)], bone if q % 3 else gold, h, tuple(B[0]), seg=18)
            o.rotation_mode, o.rotation_quaternion = 'QUATERNION', (C[0] - B[0]).normalized().to_track_quat('Z', 'Y')
    top = lambda x, y: 0.10 + 0.36 * math.sqrt(max(0, 1 - (x / 0.50) ** 2 - ((y - 0.10) / 0.30) ** 2))
    for s in (-1, 1):   # seen from behind: gold clouds, and a lamp set in the crown
        swirl(K, h, (s * 0.200, 0.170, top(0.200, 0.170) + 0.006), (s * 0.40, 0.18, 0.90), 0.100, 0.020, gold, s, 1.5)
        swirl(K, h, (s * 0.350, 0.190, top(0.350, 0.190) + 0.006), (s * 0.80, 0.25, 0.60), 0.066, 0.016, gold, -s, 1.4)
        tongue(K, h, [(s * x, y, top(x, y) + 0.004) for x, y in ((0.045, 0.300), (0.150, 0.330), (0.270, 0.310))], 0.018, gold, 0.6, n=16, seg=10)
    K.turned([(0.070, -0.02), (0.096, 0.0), (0.070, 0.03)], gold, h, (0, 0.190, top(0, 0.190)), seg=30).rotation_euler = (-0.25, 0, 0)
    K.ball((0, 0.190, top(0, 0.190) + 0.015), 0.074, amber, h, (1, 1, 0.8), seg=26)
    # What the village gave it, year after year. It kept the hair, and it kept the pins.
    crown = [(-0.470, 0.120, 0.330), (-0.330, -0.030, 0.455), (0.0, -0.100, 0.500), (0.330, -0.030, 0.455), (0.470, 0.120, 0.330)]
    for k in range(3):
        pts = []
        for i in range(61):
            p, a = spline(crown, i / 60), i * 0.42 + k * T / 3
            pts.append(tuple(p + Vector((0, math.cos(a) * 0.048, math.sin(a) * 0.048))))
        K.tube(pts, 0.056, hair, h)
    for i, (a, l, kind, m) in enumerate(((-1.12, 0.44, 1, coral), (-0.76, 0.56, 0, jade), (-0.38, 0.62, 1, pearl), (0.0, 0.74, 2, coral), (0.38, 0.62, 1, pearl), (0.76, 0.56, 0, jade), (1.12, 0.44, 1, coral))):
        c, d = math.sin(a), math.cos(a)
        r = Vector((c * 0.40, 0.02 + 0.06 * abs(c), 0.40 + 0.09 * d))
        pin(K, h, r, r + Vector((c * 1.0, 0.18, d * 0.92)).normalized() * l, gold, m, kind)
    for s in (-1, 1):   # and the ribbons
        K.ball((s * 0.470, 0.100, 0.330), 0.075, silk, h, (1, 0.8, 0.8), seg=22)
        for q, c in ((0, 0.9), (1, -0.8)):
            band(K, h, [(s * 0.470, 0.110, 0.330), (s * (0.640 + 0.05 * q), 0.200, 0.300 - 0.10 * q), (s * (0.700 + 0.10 * q), 0.480, 0.420 - 0.22 * q), (s * (0.860 + 0.04 * q), 0.740, 0.440 - 0.24 * q), (s * (0.840 + 0.14 * q), 1.000, 0.700 - 0.30 * q)], lambda t: 0.105 + 0.075 * t, silk, up=(s * 0.4, 0.1, 1), curl=s * c, n=60, thick=0.016)


def mite_tail(K):
    lacq, dark, lip, bone, ink, amber = mite_paint(K)
    gold, body = GOLD(K), K.empty(K.root)
    carve(K, body, [egg((0, -0.10, 0.24), (0.38, 0.42, 0.16)), egg((0, 0.26, 0.24), (0.26, 0.32, 0.14))], dark, melt=0.05, step=0.012)
    plate(K, body, -0.50, -0.16, 0.430, 0.220, 0.245, dark, lip, 0.05)
    plate(K, body, -0.36, 0.20, 0.520, 0.300, 0.235, lacq, lip, 0.12)
    plate(K, body, 0.08, 0.50, 0.370, 0.220, 0.235, lacq, lip, 0.13)
    spurs(K, body, ((-0.14, 0.10), (0.12, 0.12)), 0.555, lip, bone)
    spurs(K, body, ((0.36, 0.12),), 0.475, lip, bone)
    for s in (-1, 1):
        shank(K, body, 0.37, -0.20, s, 0.10, bone, ink, lip, 0.96)
        shank(K, body, 0.30, 0.10, s, -0.14, bone, ink, lip, 0.82)
        P = [(s * 0.17, 0.36, 0.25), (s * 0.46, 0.62, 0.46), (s * 0.60, 1.00, 0.40), (s * 0.30, 1.30, 0.16)]   # the last legs, trailed like a forked tail
        tongue(K, body, P, 0.090, bone, 0.85, n=34, seg=16, belly=0.25)
        tongue(K, body, [(s * 0.497, 0.93, 0.363), (s * 0.485, 1.05, 0.325), (s * 0.42, 1.17, 0.26), (s * 0.30, 1.32, 0.15)], 0.058, ink, 0.88, n=16, seg=14, belly=0.1)
        for q in range(3):
            B = [Vector(a) for a in P]
            t = 0.16 + 0.15 * q
            while len(B) > 1: B = [a.lerp(b, t) for a, b in zip(B, B[1:])]
            C = [Vector(a) for a in P]
            while len(C) > 1: C = [a.lerp(b, t + 0.01) for a, b in zip(C, C[1:])]
            o = K.turned([(0.074, -0.016), (0.102 - 0.006 * q, 0), (0.074, 0.016)], gold if q == 1 else lip, body, tuple(B[0]), seg=24)
            o.rotation_mode, o.rotation_quaternion = 'QUATERNION', (C[0] - B[0]).normalized().to_track_quat('Z', 'Y')
        lampion(K, body, s, 0.515, 0.02, 0.262, amber, lip)
        lampion(K, body, s, 0.370, 0.40, 0.250, amber, lip, 0.034)


def mite(K, f):
    mite_head(K) if f == 0 else mite_tail(K) if f == 3 else mite_link(K, f)


# ---- the iron serpent, laid out at full length. Links 1 are shut; links 2 gape, and that is the way out.
def bead(half, r, y0=0.0, z=0.56, n=36, dome=0.30, front=True, back=True):   # a stretch of body with both ends drawn in, so links tuck under each other
    out = []
    for i in range(n + 1):
        y = half - 2 * half * i / n
        k = (abs(y) - (half - dome)) / dome if (y < 0 and front) or (y > 0 and back) else 0
        out.append((Vector((0, y0 + y, z)), r * math.sqrt(max(0.10, 1 - max(0, k) ** 2))))
    return out


def drake(K, f):
    if f == 4:
        return drake_dive(K)
    R = random.Random(4 + f)
    paint = list(iron_paint(K, 0.95, 0.90, 1.5))
    pit = K.mat('dpit', '0a0506', rough=0.9)
    # The body is iron gone cold: only the root of the ridge still glows, so that the head is the one thing on fire.
    crest = flare(K, 'crest', 'ffb43a', '9a2e0a', '16080a', 0.95, 1.60, 1.15, '4a1408', strand=0.35)
    if f in (1, 3):
        paint[9] = flare(K, 'ember', '5a1606', 'b8400c', '6a1a08', 0.0, 1.2, 1.0, '7a1c06', strand=0.6)
    if f == 0:
        path = [(Vector((0, 0.78 - 0.80 * t, 0.56 + 0.16 * t * t)), (0.22 + 0.33 * min(1, t * 3.2) ** 0.5) * (1 - 0.18 * t)) for t in [i / 24 for i in range(25)]]
        iron_skin(K, path, paint, R, K.root, 0.0, 0.10)
        K.ball((0, 0.74, 0.56), 0.27, pit, scale=(1, 0.5, 1), seg=24)
        iron_head(K, Vector((0, -0.16, 0.86)), paint, R, K.root, 0.62, 1.44)
    elif f == 3:
        path = []
        for i in range(47):
            t = i / 46
            y = 1.60 - 2.25 * t
            k = max(0, (-y - 0.32) / 0.33)
            path.append((Vector((0.10 * math.sin((1 - t) * 4.2) * (1 - t), y, 0.16 + 0.40 * min(1, t * 1.5) ** 0.8)), (0.03 + 0.57 * min(1, t * 1.12) ** 0.80) * math.sqrt(max(0.10, 1 - k * k))))
        paint[7] = crest
        iron_skin(K, path, paint, R, K.root, 0.0, 0.12)
        K.ball((0, -0.60, 0.56), 0.27, pit, scale=(1, 0.5, 1), seg=24)
        brush = flare(K, 'brush', 'ffd070', 'ff8a1c', 'b8300a', 0.10, 0.80, 1.2, '7a1c06', strand=0.4)
        for i in range(17):   # a brush of fire on the end
            a, sw = (i / 16 - 0.5) * 2.7, 0.12 if i % 2 else -0.12
            c, d, l = math.sin(a), math.cos(a), R.uniform(0.46, 0.80)
            P = [Vector((-0.02, 1.46, 0.17)), Vector((c * 0.22, 1.60 + d * 0.10, 0.22)), Vector((c * 0.38 + sw, 1.64 + d * l * 0.5, 0.26 + 0.14 * (i % 3))), Vector((c * 0.32 - sw, 1.64 + d * l, 0.32 + 0.22 * (i % 3)))]
            tongue(K, K.root, P, 0.085, brush if i % 3 else paint[8], 0.6, n=24, seg=12, belly=0.3)
    else:
        path = bead(0.72, 0.585)
        paint[7] = crest
        if f == 2:   # sprung open round the middle, white hot
            paint[9] = flare(K, 'shot', 'ff7a08', 'ffb41c', 'ffee9a', 0.10, 1.15, 1.45, 'ffd23c', strand=0.75)
            iron_skin(K, path, paint, R, K.root, 0.85, 0.16, (0.43, 0.98))
            core = paint[9]
            for i in range(26):   # and it leaks
                a = -1.9 + (i % 13) / 12 * 3.8
                y, l, sw = (-0.22, 0.24)[i // 13] + R.uniform(-0.05, 0.05), R.uniform(0.14, 0.30), R.choice((-0.05, 0.05))
                c, d = math.sin(a), math.cos(a)
                P = [Vector((c * 0.50, y, 0.56 + d * 0.50)), Vector((c * 0.60, y + sw, 0.56 + d * 0.60 + l * 0.25)), Vector((c * 0.62 + sw, y + 0.03, 0.56 + d * 0.62 + l * 0.7)), Vector((c * 0.64 - sw, y + 0.10, 0.56 + d * 0.62 + l * 1.25))]
                tongue(K, K.root, P, 0.060, core if i % 2 else crest, 0.6, n=18, seg=10, belly=0.3)
        else:
            iron_skin(K, path, paint, R, K.root, 0.0, 0.16)
        for s in (-1, 1):
            K.ball((0, s * 0.68, 0.56), 0.24, pit, scale=(1, 0.5, 1), seg=24)


# Head first out of the sky. It has gone in up to the ears and cannot get out.
def drake_dive(K):
    R = random.Random(9)
    paint = list(iron_paint(K, 0.45, 1.0, 4.2))
    iron, steel, belly, skull, bone, gold, horn, fire, soot, melt, maw = paint
    soil = gouache(K, 'soil', '1c0c0a', '6a3420', 'b8683a', 0.0, 0.8, 'f0a868', '0c0406', rough=0.95, stroke=0.3)
    clod = gouache(K, 'clod', '26100c', '80452a', 'd08850', 0.0, 0.9, 'ffc890', '0c0406', rough=0.95, stroke=0.3)
    pts = [(1.30, 0.40, 2.55), (1.16, 0.60, 3.20), (0.62, 0.66, 3.62), (0.02, 0.50, 3.30), (-0.22, 0.36, 2.60), (-0.02, 0.36, 1.85), (0.12, 0.34, 1.20), (0.02, 0.22, 0.66), (0.0, 0.05, 0.40)]
    path = []
    for i in range(101):
        t = i / 100
        path.append((spline(pts, t), 0.03 + 0.55 * min(1, t * 1.45) ** 0.75 - 0.10 * max(0, t - 0.7) / 0.3))
    paint[7] = flare(K, 'crest', 'fff2a8', 'ffb02a', 'ff5a0c', 0.4, 4.4, 1.25, 'c03c06', strand=0.55)
    iron_skin(K, path, paint, R, K.root, 0.0, 0.15)
    for i in range(15):   # the tail, lashing
        a, sw = (i / 14 - 0.5) * 2.6, 0.10 if i % 2 else -0.10
        c, d, l = math.sin(a), math.cos(a), R.uniform(0.46, 0.76)
        o = Vector(pts[0])
        tongue(K, K.root, [o + Vector((-0.02, 0, 0.10)), o + Vector((0.05 + c * 0.16, -0.04, -0.10)), o + Vector((0.08 + c * 0.34 + sw, -0.08, -0.12 - d * l * 0.5)), o + Vector((0.12 + c * 0.38 - sw, -0.10, -0.14 - d * l))], 0.090, paint[7] if i % 3 else soot, 0.6, n=24, seg=12, belly=0.3)
    h = K.empty(K.root, (0, -0.06, 0.46))   # upside down: horns in the ground, jaw in the air
    h.rotation_euler = (0.52, math.pi, 0.10)
    paint[7] = fire
    iron_head(K, Vector((0, 0, 0)), paint, R, h, 0.0, 1.16)
    ring = []
    for i in range(17):
        a = i / 17 * T + R.uniform(-0.1, 0.1)
        front = max(0, -math.sin(a))
        r, z = R.uniform(1.00, 1.14), 1 - 0.55 * front
        ring.append(egg((math.cos(a) * r, math.sin(a) * r * 0.95 - 0.10, 0.02), (R.uniform(0.24, 0.34), R.uniform(0.22, 0.32), R.uniform(0.24, 0.36) * z)))
    carve(K, K.root, [cut(b, 26, 3 + i) for i, b in enumerate(ring)] + [egg((0, 0, -0.02), (1.05, 1.0, 0.16))], soil, melt=0.08, step=0.020)
    for i in range(28):   # slabs of ground stood on end, leaning out
        a = i / 28 * T + R.uniform(-0.1, 0.1)
        front = max(0, -math.sin(a))
        r, k = R.uniform(1.06, 1.30), R.uniform(0.8, 1.35) * (1 - 0.50 * front)
        c, d = math.cos(a), math.sin(a) * 0.95
        g = K.empty(K.root, (c * r, d * r - 0.10, 0.10))
        g.rotation_euler = (0, 0, a)
        carve(K, g, [cut(block((0.10 * k, 0, 0.16 * k), (0.15 * k, 0.32 * k, 0.52 * k), (0, 0.55, 0), soft=0.03), 18, i + 5)], clod if i % 2 else soil, step=0.018)
    for i in range(24):
        a, r = R.uniform(0, T), R.uniform(1.35, 1.85)
        q = R.uniform(0.04, 0.10)
        carve(K, K.root, [cut(egg((math.cos(a) * r, math.sin(a) * r * 0.9, q * 0.6 + (0.5 * R.random() if i % 3 == 0 else 0)), (q, q * 0.9, q * 0.8)), 12, i)], clod, step=0.012)


# ---- the robber of the country under the ground. Nine heads; the body keeps what they steal.
def lamellae(s_, w, h, colour, line, rows=3):   # clouds and coins on stolen silk
    s = prints.faintcloud(w, h, colour, 0.12, rows=rows)
    s.bar(h * 0.90, h * 0.925, line)
    s.bar(h * 0.965, h * 0.995, line)
    n = round(w / 0.11)
    for i in range(n):
        s.blossom((i + 0.5) * w / n, h * 0.945, 0.016, line, None, 5)
    return s


def thief_skin(K, z0, z1, name='tskin', art=None, back=0.0):
    return gouache(K, name, '2c0a16', '9c4a2a', 'eba060', z0, z1, 'ffdca0', '1a0614', rough=0.62, stroke=0.24, line=0.5, art=art, back=back)


NECKS = []   # where each neck stub ends, for whoever draws the necks


def thief(K, f):
    skin = thief_skin(K, 0.0, 2.9)
    iron = gouache(K, 'tiron', '06080f', '1c2230', '4e5c74', 0.0, 4.4, 'b8d0e4', '030409', rough=0.45, spec=0.4, stroke=0.45, line=0.9)
    steel = gouache(K, 'tsteel', '0a0e1a', '303a4e', '8494ac', 0.0, 3.8, 'd8e8f4', '030409', rough=0.40, spec=0.5, stroke=0.35, line=0.8)
    brass, gold = K.mat('brass', 'c8862c', rough=0.36, metal=1.0, bump=(9, 0.25)), GOLD(K)
    jade = gouache(K, 'tjade', '04221e', '0e7a64', '5ad8ac', 0.2, 2.8, 'c8ffe4', '021210', rough=0.55, stroke=0.2, art=lamellae(None, 2.6, 0.9, '64d8b0', prints.GOLD), foil=0.5)
    sash = gouache(K, 'tsash', '04221e', '0e7a64', '5ad8ac', 0.2, 2.8, 'c8ffe4', '021210', rough=0.55, art=prints.ribbon(2.0, 0.22, end=0.10), foil=0.7)
    white = gouache(K, 'twhite', '7a80b0', 'e6dfe2', 'ffffff', 0.2, 2.4, 'ffffff', '2a2a55', rough=0.8)
    ink = gouache(K, 'tink', '08060e', '1c1626', '40344c', 0.0, 2.4, '8a78a0', '030206', rough=0.6, stroke=0.4)
    rope = gouache(K, 'trope', '5a3a20', 'c89a54', 'ffe0a0', 0.1, 2.8, 'fff4d0', '1c1008', rough=0.9)
    bone = gouache(K, 'tbone', 'a88868', 'f4e6cc', 'ffffff', 0.0, 2.8, 'ffffff', '2c1a28', rough=0.4, stroke=0.05)
    warp = gouache(K, 'twarp', 'a89a98', 'fff0d8', 'ffffff', 0.4, 2.6, 'ffffff', '3a2030', rough=0.8, line=0)
    pearl = flare(K, 'tpearl', 'eafff4', 'b8ffe0', '5ae8c0', 1.35, 1.80, 1.5, '30c8a8', strand=0.10)
    R = random.Random(3)
    g = K.empty(K.root)
    g.scale = (2.0,) * 3
    trunk = [cut(egg((0, 0.02, 0.62), (0.400, 0.300, 0.270)), 110, 1), cut(egg((0, 0.02, 0.93), (0.470, 0.290, 0.230)), 120, 2), limb((-0.40, 0.03, 1.02), (0.40, 0.03, 1.02), 0.165), egg((0, 0.05, 1.10), (0.36, 0.20, 0.14))]
    trunk += [egg((s * 0.150, -0.215, 0.930), (0.170, 0.085, 0.120), (0.2, 0, s * -0.2)) for s in (-1, 1)]
    carve(K, g, trunk, skin, melt=0.05, step=0.009)
    # Trousers, wide as grain sacks, and a skirt that was somebody's wedding.
    legs = []
    for s in (-1, 1):
        q = K.empty(g, (s * 0.215, 0.0, 0.42))
        q.rotation_euler = (0, 0, s * 0.22)
        cloth(K, q, [((0, 0, 0.08), 0.215, 0.215, 0.02), ((s * 0.03, -0.02, -0.08), 0.240, 0.235, 0.06), ((s * 0.03, 0, -0.22), 0.150, 0.150, 0.04)], ink, 7, 12 + s, 0.024)
        carve(K, q, [limb((s * 0.03, 0, -0.18), (s * 0.03, 0.0, -0.36), 0.120, 0.105), cut(block((s * 0.035, -0.075, -0.385), (0.215, 0.380, 0.110), soft=0.045), 60, 3)], ink, melt=0.03, step=0.009)
        for i in range(3):   # greaves in three plates
            carve(K, q, [cut(block((s * 0.03, -0.118 - 0.006 * i, -0.195 - 0.062 * i), (0.170 - 0.012 * i, 0.050, 0.075), (0.10, 0, 0), soft=0.02), 26, i)], steel if i % 2 else iron, step=0.006)
            for e in (-1, 1):
                K.ball((s * 0.03 + e * 0.060, -0.150 - 0.006 * i, -0.195 - 0.062 * i), 0.0135, gold, q, seg=12)
        for i in range(3):   # iron toes
            carve(K, q, [cut(egg((s * 0.035 + (i - 1) * 0.066, -0.262, -0.385), (0.040, 0.050, 0.042)), 20, i)], iron, step=0.006)
        legs.append(q)
    cloth(K, g, [((0, 0.01, 0.62), 0.400, 0.300, 0.01), ((0, 0.0, 0.50), 0.445, 0.350, 0.03), ((0, 0.01, 0.33), 0.500, 0.400, 0.07), ((0, 0.02, 0.235), 0.545, 0.440, 0.09)], jade, 9, 5, 0.022, gap=0.9, rag=0.02, inner=white)
    # Lamellar apron over it: iron scales laced in rows, every one with a brass stud.
    for row in range(4):
        z = 0.610 - 0.088 * row
        for i in range(5):
            x = (i - 2) * (0.088 + 0.004 * row)
            y = -0.318 - 0.028 * row + 0.55 * x * x
            carve(K, g, [cut(block((x, y, z), (0.094, 0.026, 0.118), (-0.16, 0, x * 1.3), soft=0.016), 22, i + row)], steel if (i + row) % 2 else iron, step=0.0055)
            K.ball((x, y - 0.022, z + 0.030), 0.0125, gold, g, seg=12)
            K.ball((x, y - 0.024, z - 0.030), 0.0085, rope, g, seg=10)
    for q in range(2):   # belt
        cloth(K, g, [((0, 0, 0.700 - 0.052 * q), 0.392, 0.300, 0.01), ((0, -0.004, 0.672 - 0.052 * q), 0.412, 0.320, 0.02), ((0, 0, 0.645 - 0.052 * q), 0.398, 0.305, 0.01)], (ink, rope)[q], 11, 3 + q, 0.022)
    K.turned([(0, 0.02), (0.085, 0.02), (0.110, 0.0), (0.085, -0.02), (0, -0.02)], brass, g, (0, -0.350, 0.655), seg=40).rotation_euler = (1.35, 0, 0)
    swirl(K, g, (0, -0.372, 0.655), (0, -1, 0.22), 0.062, 0.011, gold, g and 1, 1.6)
    # Chest plates that did not come with the body: two sizes too small, tied on with rope.
    for s in (-1, 1):
        carve(K, g, [egg((s * 0.170, -0.262, 0.935), (0.178, 0.078, 0.138), (0.15, 0, s * -0.28))] + [limb((s * 0.02, -0.325, 0.935 + q), (s * 0.31, -0.265, 0.935 + q), 0.012) for q in (-0.085, 0.085)], iron, step=0.007)
        swirl(K, g, (s * 0.170, -0.346, 0.940), (s * 0.28, -0.95, 0.15), 0.066, 0.0105, gold, s, 1.5)
        for a in range(6):
            c, d = math.cos(a / 6 * T + 0.5), math.sin(a / 6 * T + 0.5)
            K.ball((s * 0.170 + c * 0.132, -0.322 + abs(c) * 0.030, 0.938 + d * 0.100), 0.014, gold, g, seg=12)
    for s in (-1, 1):   # paint on the bare chest, the same white he puts on his faces
        swirl(K, g, (s * 0.135, -0.262, 1.085), (s * 0.20, -0.80, 0.55), 0.066, 0.0110, warp, s, 1.5)
        for q in range(3):
            tongue(K, g, [(s * (0.250 + 0.040 * q), -0.225 + 0.028 * q, 1.140 - 0.004 * q), (s * (0.262 + 0.040 * q), -0.262 + 0.030 * q, 1.080), (s * (0.250 + 0.036 * q), -0.265 + 0.032 * q, 1.020)], 0.013, warp, 0.5, n=14, seg=8)
    # Silk over one shoulder, and beads, and beads, and the pearl that shines at night.
    for q in range(3):
        band(K, g, [(-0.42 + 0.03 * q, 0.16, 1.12), (-0.36 + 0.05 * q, -0.12, 1.165), (-0.20 + 0.05 * q, -0.318, 1.00), (0.10 + 0.04 * q, -0.345, 0.80), (0.32 + 0.03 * q, -0.250, 0.665), (0.42, -0.02, 0.60)], 0.090, sash if q % 2 else (white if q else jade), up=(0.6, -0.2, 0.7), thick=0.022, n=70)
    for q, c in ((0, 0.8), (1, -0.6)):
        band(K, g, [(-0.44, 0.14, 1.10), (-0.58, 0.24, 0.98 - 0.08 * q), (-0.70 - 0.06 * q, 0.22, 0.78), (-0.82 - 0.05 * q, 0.30, 0.66 - 0.10 * q), (-0.98 - 0.04 * q, 0.26, 0.70 - 0.16 * q)], lambda t: 0.10 + 0.08 * t, sash, up=(0.2, 0.4, 1), curl=c, n=60, thick=0.016)
    for q, (r, dz, big) in enumerate(((0.255, 0.250, 0.030), (0.330, 0.330, 0.026))):
        for i in range(19 + 4 * q):
            a = (i / (18 + 4 * q) - 0.5) * 2.9
            K.ball((math.sin(a) * (r + 0.02), -0.150 - math.cos(a) * 0.215, 1.150 - dz * max(0, math.cos(a)) ** 1.2 + 0.02), big, (bone, gold, brass)[i % 3] if q else (rope, bone)[i % 2], g, seg=16)
    K.turned([(0.066, -0.022), (0.092, 0.0), (0.066, 0.022)], gold, g, (0, -0.392, 0.792), seg=34).rotation_euler = (1.35, 0, 0)
    K.ball((0, -0.402, 0.796), 0.074, pearl, g, seg=34)
    for i in range(8):
        a = i / 8 * T
        tongue(K, g, [(math.cos(a) * 0.080, -0.392, 0.792 + math.sin(a) * 0.080), (math.cos(a) * 0.105, -0.400, 0.792 + math.sin(a) * 0.105), (math.cos(a + 0.2) * 0.130, -0.392, 0.792 + math.sin(a + 0.2) * 0.130)], 0.020, gold, 0.6, n=10, seg=8)
    arms = []
    for s in (-1, 1):
        a = K.empty(g, (s * 0.485, 0.02, 1.03))
        carve(K, a, [cut(egg((s * 0.02, 0, 0.0), (0.180, 0.180, 0.180)), 60, 2), limb((s * 0.06, 0, -0.05), (s * 0.200, 0.0, -0.280), 0.130, 0.104), cut(limb((s * 0.200, 0.0, -0.280), (s * 0.165, -0.260, -0.415), 0.142, 0.092), 80, 4)], skin, melt=0.03, step=0.009)
        carve(K, a, [egg((s * 0.045, 0.0, 0.045), (0.225, 0.225, 0.185), (0, s * 0.35, 0))] + [limb((s * 0.03, -0.215, 0.05), (s * 0.03, -0.05, 0.215), 0.030), limb((s * 0.16, -0.16, 0.05), (s * 0.13, -0.03, 0.18), 0.026)], iron, step=0.009, minus=[egg((s * -0.02, 0, -0.12), (0.30, 0.30, 0.170), (0, s * 0.35, 0))])   # shoulder irons
        for i in range(9):
            t = (i / 8 - 0.5) * 3.3
            p = Vector((s * (0.045 + 0.215 * math.cos(t * 0.9)), -0.225 * math.sin(t), 0.020 - 0.03 * math.cos(t)))
            K.ball(tuple(p), 0.021, gold, a, seg=14)
        swirl(K, a, (s * 0.100, -0.150, 0.150), (s * 0.35, -0.65, 0.65), 0.070, 0.0115, gold, s, 1.5)
        swirl(K, a, (s * 0.150, -0.120, -0.200), (s * 0.30, -0.92, 0.20), 0.062, 0.0100, warp, s, 1.5)   # war paint
        for q in range(3):
            tongue(K, a, [(s * (0.110 + 0.020 * q), -0.205 - 0.030 * q, -0.325 - 0.012 * q), (s * (0.170 + 0.012 * q), -0.260 - 0.028 * q, -0.318 - 0.014 * q), (s * (0.240 + 0.004 * q), -0.215 - 0.030 * q, -0.330 - 0.014 * q)], 0.011, warp, 0.5, n=14, seg=8)
        for x, y, z in ((0.02, -0.02, 0.225), (0.150, -0.03, 0.190), (0.05, -0.140, 0.180)):
            d = Vector((s * (x + 0.02), y * 0.8, z)).normalized()
            p = Vector((s * x, y, z - 0.03))
            tongue(K, a, [tuple(p), tuple(p + d * 0.08), tuple(p + d * 0.17)], 0.040, steel, 1.0, n=12, seg=14, belly=0.2)
        for q in range(4):   # wrist irons
            u = q / 3
            K.turned([(0.098, -0.020), (0.128 - 0.006 * q, 0), (0.098, 0.020)], (iron, brass)[q % 2], a, (s * (0.188 - 0.018 * u), -0.112 - 0.110 * u, -0.338 - 0.058 * u), seg=34).rotation_euler = (1.10, 0, s * -0.12)
        arms.append(a)
    # One fist on an iron club stood on its head, the other full of money.
    club = grip(K, arms[1], (0.165, -0.330, -0.440), skin, 1, 1.72, (0.10, 0.06, 0), bone)
    c = K.empty(club, (0, -0.052, 0))
    K.turned([(0, 0.255), (0.045, 0.250), (0.060, 0.225), (0.042, 0.200), (0.040, -0.150), (0.060, -0.185), (0.118, -0.300), (0.138, -0.420), (0.122, -0.520), (0.070, -0.560), (0, -0.565)], iron, c, seg=26)
    for z, r in ((-0.180, 0.070), (-0.520, 0.126), (0.205, 0.056)):
        K.turned([(r - 0.012, -0.020), (r + 0.014, 0), (r - 0.012, 0.020)], brass, c, (0, 0, z), seg=34)
    for i in range(15):
        a, z = i * 2.4, -0.255 - 0.018 * i
        r = 0.100 + 0.036 * math.sin(min(1, (-z - 0.22) / 0.2) * 1.57)
        d = Vector((math.cos(a), math.sin(a), 0))
        tongue(K, c, [tuple(d * (r - 0.03) + Vector((0, 0, z))), tuple(d * (r + 0.03) + Vector((0, 0, z))), tuple(d * (r + 0.075) + Vector((0, 0, z + 0.005)))], 0.028, steel, 1.0, n=10, seg=12, belly=0.2)
    fist = grip(K, arms[0], (-0.165, -0.330, -0.440), skin, -1, 1.72, (0.35, -0.10, 0), bone)
    m = K.empty(fist, (0, -0.052, 0))
    K.tube([(0, 0, 0.12), (0, 0, -0.10), (-0.01, -0.01, -0.22)], 0.016, rope, m)
    for k, (dx, dy, n) in enumerate(((0.0, 0.0, 14), (0.085, 0.01, 10), (-0.085, 0.02, 12))):
        for i in range(n):   # strings of coins
            o = K.empty(m, (dx + 0.012 * math.sin(i * 1.7 + k), dy - 0.006 * i, -0.150 - 0.034 * i))
            o.rotation_euler = (0.25 + 0.2 * math.sin(i * 2.1 + k), 0.18 * math.cos(i * 1.3 + k), i * 0.7)
            K.turned([(0.020, -0.012), (0.066, -0.012), (0.074, -0.004), (0.074, 0.004), (0.066, 0.012), (0.020, 0.012), (0.020, -0.012)], gold if (i + k) % 3 else brass, o, seg=26)
    # Nine necks, each ending in the iron ring its head is chained to; an empty ring is only dark.
    del NECKS[:]
    hole = K.mat('thole', '120309', rough=1.0)
    for i in range(9):
        u = (i - 4) / 4
        a, back = u * 1.02, 0.13 if i % 2 else -0.04 - 0.03 * abs(u)
        d = Vector((math.sin(a) * 1.05, 0.12 if i % 2 else -0.05, math.cos(a) * 0.95 + 0.12)).normalized()
        b = Vector((math.sin(a) * 0.345, 0.03 + back, 1.070 + 0.120 * math.cos(a) + 0.075 * u * u))
        e = b + d * (0.300 - 0.05 * abs(u))
        carve(K, g, [limb(tuple(b - d * 0.06), tuple(b.lerp(e, 0.45)), 0.104, 0.070), limb(tuple(b.lerp(e, 0.4)), tuple(b.lerp(e, 0.70)), 0.070, 0.070)] + [limb(tuple(b + d.cross(Vector((0, 1, 0))).normalized() * k * 0.055 + Vector((0, -0.050, 0))), tuple(b.lerp(e, 0.9) + d.cross(Vector((0, 1, 0))).normalized() * k * 0.040 + Vector((0, -0.045, 0))), 0.022) for k in (-1, 1)], skin, melt=0.022, step=0.008)
        turn = d.to_track_quat('Z', 'Y')
        for prof, mm, t in (([(0.066, -0.030), (0.094, -0.020), (0.094, 0.020), (0.066, 0.030)], iron, 0.72), ([(0.070, -0.050), (0.096, -0.036), (0.104, 0.018), (0.090, 0.034), (0.066, 0.030), (0.062, -0.01)], brass, 0.97)):
            o = K.turned(prof, mm, g, tuple(b.lerp(e, t)), seg=32)
            o.rotation_mode, o.rotation_quaternion = 'QUATERNION', turn
        o = K.turned([(0, 0.0), (0.068, 0.006)], hole, g, tuple(e), seg=24)
        o.rotation_mode, o.rotation_quaternion = 'QUATERNION', turn
        for q in range(4):   # studs round the ring
            k = K.empty(g, tuple(b.lerp(e, 0.96)))
            k.rotation_mode, k.rotation_quaternion = 'QUATERNION', turn
            K.ball((math.cos(q * 1.57 + 0.78) * 0.100, math.sin(q * 1.57 + 0.78) * 0.100, 0), 0.017, gold, k, seg=12)
        NECKS.append(tuple(round(v * 2.0, 3) for v in e))
        for q in range(3):   # hair on the nape
            tongue(K, g, [tuple(b + Vector((0.05 * (q - 1), 0.05, 0))), tuple(b + Vector((0.09 * (q - 1), 0.14, 0.05))), tuple(b + Vector((0.12 * (q - 1), 0.22, -0.02)))], 0.040, ink, 0.6, n=12, seg=10)
    print('NECKS', NECKS, flush=True)


def thief_face(kind):
    s, W, D = prints.face(0.86, -0.52, 0.52, 900), 'fff0d0', '1a0a18'
    P = lambda *a, **k: prints.pair(s, *a, **k)
    if kind == 'bite':
        P('brush', [(0.05, 0.10), (0.13, 0.20), (0.24, 0.20), (0.33, 0.28)], 0.026, D, 0.5)
        for q in range(3):
            P('brush', [(0.38 - 0.02 * q, 0.02 - 0.07 * q), (0.29 - 0.02 * q, -0.02 - 0.06 * q), (0.20, -0.02 - 0.05 * q)], 0.016, W, 0.25)
        P('brush', [(0.0, 0.18), (0.05, 0.26), (0.02, 0.36)], 0.016, W, 0.4)
    elif kind == 'rock':
        P('brush', [(0.04, 0.12), (0.13, 0.17), (0.23, 0.12), (0.30, 0.02)], 0.024, D, 0.5)
        P('curl', (0.245, -0.10), 0.085, 1, 0.014, W, 1.4, math.pi / 2)
        for q in range(3):
            s.brush([(s.w / 2 - 0.11 + 0.02 * q, 0.24 + 0.055 * q - s.foot), (s.w / 2, 0.215 + 0.055 * q - s.foot), (s.w / 2 + 0.11 - 0.02 * q, 0.24 + 0.055 * q - s.foot)], 0.010, D, 0.5)
    else:
        P('brush', [(0.04, 0.09), (0.12, 0.19), (0.20, 0.23), (0.27, 0.34)], 0.022, D, 0.5)
        P('brush', [(0.05, 0.03), (0.13, 0.01), (0.21, 0.06), (0.28, 0.16)], 0.016, D, 0.5)
        P('brush', [(0.24, -0.02), (0.17, -0.12), (0.09, -0.20), (0.04, -0.30)], 0.017, W, 0.3)
        P('brush', [(0.27, -0.10), (0.21, -0.20), (0.13, -0.28)], 0.012, W, 0.3)
        s.brush([(s.w / 2, 0.14 - s.foot), (s.w / 2, 0.24 - s.foot), (s.w / 2, 0.36 - s.foot)], 0.018, W, 0.5)
    return s


def thief_head(kind):
    def model(K, f):
        mug = thief_skin(K, 0.10, 1.05, 'tmug', thief_face(kind), 0.04)
        skin = thief_skin(K, 0.0, 1.05)
        ink = gouache(K, 'thair', '07040c', '1c1424', '4a3a58', 0.1, 1.2, '9a86b0', '020104', rough=0.4, stroke=0.55, lay=(30.0, 30.0, 2.4), line=0.35)
        bone = gouache(K, 'tooth', 'c89a60', 'fff0cc', 'ffffff', 0.0, 0.7, 'ffffff', '3a1810', rough=0.38, stroke=0.05, line=0)
        iron, gold = gouache(K, 'tiron', '080a14', '2a3040', '6a7a90', 0.0, 1.0, 'c0d4e4', '030409', rough=0.45, spec=0.5, stroke=0.35, line=0.8), GOLD(K)
        rope = gouache(K, 'trope', '5a3a20', 'c89a54', 'ffe0a0', 0.1, 1.0, 'fff4d0', '1c1008', rough=0.9)
        jade = gouache(K, 'tjade2', '04221e', '0e7a64', '5ad8ac', 0.1, 1.0, 'c8ffe4', '021210', rough=0.55)
        maw = K.mat('tmaw', '26040c', rough=0.9)
        R = random.Random(len(kind) + 3)
        root = K.empty(K.root)
        carve(K, root, [limb((0, 0.10, 0.02), (0, 0.06, 0.24), 0.135, 0.150)], skin, step=0.010)   # the neck it hangs by
        K.turned([(0.130, -0.040), (0.168, -0.026), (0.168, 0.026), (0.130, 0.040)], iron, root, (0, 0.095, 0.075), seg=36)
        for i in range(8):
            a = i / 8 * T
            K.ball((math.cos(a) * 0.172, 0.095 + math.sin(a) * 0.172, 0.075), 0.020, gold, root, seg=12)
        h = face_up(K, root, (0, 0, 0.50), 0.46)
        h.scale = (1.0,) * 3

        def ears(x, z, r=1.0):
            for s in (-1, 1):
                carve(K, h, [limb((s * x, 0.05, z), (s * (x + 0.120 * r), 0.075, z + 0.055 * r), 0.070 * r, 0.036 * r)], skin, step=0.007)
                K.turned([(0.034, -0.010), (0.050, 0.0), (0.034, 0.010), (0.022, 0), (0.034, -0.010)], gold, h, (s * (x + 0.080 * r), 0.045, z - 0.085 * r), seg=24).rotation_euler = (1.4, 0, s * 0.9)

        def eyes(x, y, z, r, heavy, tilt):
            for s in (-1, 1):
                gaze(K, h, (s * x, y, z), r, s, mug, 'ffc62a', 'b85404', 'fff2cc', 0.9, (s * -0.10, -0.05), heavy, tilt, 0.30, 1.5)

        def teeth(row, z, up, w, deep, curve, y0, lift):
            for i in range(row):
                x = (i - (row - 1) / 2) * w
                l = deep * (1.15 if i % 2 else 0.9)
                z1 = z + lift * x * x
                carve(K, h, [cut(block((x, y0 + curve * x * x, z1 + up * l * 0.5), (w * 0.96, 0.060, l), (0, 0, 0), soft=0.016, taper=-0.18 * up), 26, i + 3)], bone, step=0.0055)
        if kind == 'bite':   # all jaw
            wide = f == 1
            skull = [cut(egg((0, 0.06, 0.10), (0.315, 0.260, 0.265)), 110, 1), cut(block((0, 0.0, -0.045), (0.660, 0.42, 0.230), soft=0.10), 80, 2), egg((0, -0.255, 0.035), (0.085, 0.080, 0.058))]
            for s in (-1, 1):
                skull += [limb((s * 0.045, -0.235, 0.140), (s * 0.230, -0.170, 0.225), 0.056, 0.060), limb((s * 0.230, -0.170, 0.225), (s * 0.345, -0.050, 0.310), 0.058, 0.020), egg((s * 0.235, -0.165, -0.020), (0.105, 0.085, 0.080)), egg((s * 0.060, -0.240, 0.012), (0.045, 0.050, 0.036))]
            m0 = egg((0, -0.240, -0.170), (0.275, 0.20, 0.120))
            carve(K, h, skull, mug, melt=0.020, step=0.0075, minus=[egg((s * 0.135, -0.235, 0.085), (0.100, 0.085, 0.066), (0, s * -0.40, 0)) for s in (-1, 1)] + [m0] + [egg((s * 0.030, -0.330, 0.012), (0.016, 0.03, 0.012)) for s in (-1, 1)])
            drop = 0.200 if wide else 0.0
            K.ball((0, -0.06, -0.150 - drop * 0.6), 0.250, maw, h, (1.08, 0.72, 0.55 + 0.85 * wide), seg=30)
            jaw = [cut(block((0, -0.045, -0.265 - drop), (0.640, 0.42, 0.150), soft=0.070, taper=0.10), 90, 6), egg((0, -0.215, -0.300 - drop), (0.105, 0.080, 0.065))] + [limb((s * 0.285, 0.03, -0.060), (s * 0.275, -0.02, -0.235 - drop), 0.068, 0.072) for s in (-1, 1)]
            carve(K, h, jaw, mug, melt=0.03, step=0.0075, minus=[egg((0, -0.14, -0.175 - drop), (0.235, 0.18, 0.060))])
            teeth(6, -0.075, -1, 0.082, 0.135 if wide else 0.105, 1.0, -0.262, 0.5)
            teeth(5, -0.220 - drop, 1, 0.086, 0.110 if wide else 0.080, 1.0, -0.232, 0.5)
            for s in (-1, 1):
                tongue(K, h, [(s * 0.245, -0.165, -0.215 - drop), (s * 0.290, -0.270, -0.150 - drop), (s * 0.285, -0.260, 0.030 - drop * 0.8)], 0.052, bone, 0.9)
                K.turned([(0.044, -0.014), (0.060, 0), (0.044, 0.014)], gold, h, (s * 0.282, -0.250, -0.150 - drop), seg=24)
            if wide:
                lick = gouache(K, 'tlick', '7a1024', 'd84a56', 'ff96a0', 0.1, 0.5, 'ffd0d0', '30040f', rough=0.3)
                carve(K, h, [egg((0, -0.12, -0.300), (0.130, 0.12, 0.040)), egg((0.01, -0.255, -0.315), (0.115, 0.080, 0.036), (0.3, 0, 0)), egg((0.02, -0.325, -0.365), (0.090, 0.040, 0.060))], lick, melt=0.03, step=0.007)
            eyes(0.135, -0.185, 0.090, 0.078, 0.36, 0.50)
            ears(0.300, 0.05)
            for i in range(17):   # a topknot tied with rope, and what would not go into it
                a = i / 17 * T
                tongue(K, h, [(math.cos(a) * 0.225, 0.08 + math.sin(a) * 0.180, 0.235), (math.cos(a) * 0.130, 0.09 + math.sin(a) * 0.110, 0.365), (math.cos(a) * 0.040, 0.10 + math.sin(a) * 0.040, 0.420)], 0.060, ink, 0.6, n=16, seg=10, tip=0.4)
            for i in range(9):
                a = i / 9 * T
                tongue(K, h, [(0, 0.10, 0.41), (math.cos(a) * 0.050, 0.10 + math.sin(a) * 0.05, 0.500), (math.cos(a) * 0.120 + 0.02, 0.12 + math.sin(a) * 0.10, 0.585 + 0.05 * (i % 3))], 0.044, ink, 0.7, n=14, seg=10)
            for q in range(3):
                K.turned([(0.046, -0.014), (0.066, 0), (0.046, 0.014)], rope if q != 1 else gold, h, (0, 0.10, 0.415 + 0.024 * q), seg=24)
            for i in range(9):   # beard like a scrubbing brush
                x = (i - 4) * 0.070
                tongue(K, h, [(x, -0.12 + 1.2 * x * x, -0.325 - drop + 0.5 * x * x), (x * 1.15, -0.20 + 1.2 * x * x, -0.390 - drop + 0.6 * x * x), (x * 1.3 + (0.02 if i % 2 else -0.02), -0.17 + 1.2 * x * x, -0.470 - drop + 1.2 * x * x)], 0.046, ink, 0.6, n=16, seg=10)
        elif kind == 'rock':   # a lump on the brow and a stone in each cheek
            spit = f == 1
            skull = [cut(egg((0, 0.06, 0.02), (0.285, 0.250, 0.265)), 100, 1), cut(egg((0.030, -0.055, 0.330), (0.205, 0.190, 0.200)), 170, 9), cut(egg((-0.130, 0.02, 0.270), (0.105, 0.100, 0.100)), 80, 4), egg((0, -0.245, -0.010), (0.080, 0.080, 0.062))]
            r = 0.115 if spit else 0.215
            for s in (-1, 1):
                skull += [limb((s * 0.040, -0.225, 0.110), (s * 0.255, -0.135, 0.110), 0.052, 0.040), cut(egg((s * (0.235 if spit else 0.250), -0.115, -0.125), (r, r * 0.95, r * 0.90)), 150, 5 + s)]
            snout = [limb((0, -0.17, -0.150), (0, -0.335, -0.175), 0.120, 0.082)] if spit else [egg((0, -0.215, -0.165), (0.110, 0.075, 0.062))]
            carve(K, h, skull + snout + [egg((0, -0.080, -0.260), (0.130, 0.120, 0.070))], mug, melt=0.030, step=0.0075, minus=[egg((s * 0.120, -0.225, 0.052), (0.082, 0.075, 0.052), (0, s * -0.40, 0)) for s in (-1, 1)] + ([limb((0, -0.24, -0.160), (0, -0.46, -0.180), 0.062)] if spit else [limb((-0.055, -0.300, -0.165), (0.055, -0.300, -0.165), 0.012)]))
            if spit:
                K.turned([(0.062, -0.022), (0.098, -0.012), (0.104, 0.012), (0.070, 0.026), (0.055, 0.0), (0.062, -0.022)], thief_skin(K, 0.0, 0.6, 'tlip'), h, (0, -0.352, -0.177), seg=34).rotation_euler = (1.45, 0, 0)
                K.ball((0, -0.26, -0.165), 0.070, maw, h, seg=20)
                for i in range(7):   # dust and spittle
                    a = R.uniform(0, T)
                    carve(K, h, [cut(egg((math.cos(a) * R.uniform(0.09, 0.20), -0.44 - R.uniform(0, 0.10), -0.19 + math.sin(a) * R.uniform(0.09, 0.18)), R.uniform(0.014, 0.030)), 10, i)], iron, step=0.005)
            else:
                for s in (-1, 1):   # lips squeezed shut round it
                    tongue(K, h, [(0, -0.285, -0.158 - 0.012 * s), (s * 0.040, -0.288, -0.150), (s * 0.085, -0.262, -0.165)], 0.024, thief_skin(K, 0.0, 0.6, 'tlip'), 0.8, n=12, seg=10)
            eyes(0.122, -0.178, 0.056, 0.062, 0.42 if spit else 0.24, 0.35 if spit else -0.25)
            ears(0.275, 0.03, 0.9)
            K.turned([(0.196, -0.024), (0.222, -0.014), (0.222, 0.014), (0.196, 0.024)], iron, h, (0.022, -0.02, 0.240), seg=44).rotation_euler = (-0.25, 0.06, 0)   # a hoop to keep it from growing
            for i in range(9):
                a = -math.pi / 2 + (i - 4) * 0.42
                K.ball((0.022 + math.cos(a) * 0.222, -0.02 + math.sin(a) * 0.215, 0.240 - math.sin(a) * -0.055), 0.017, gold, h, seg=12)
            for s in (-1, 1):
                for i in range(6):   # two tufts over the ears
                    a = (i / 5 - 0.5) * 1.6
                    tongue(K, h, [(s * 0.245, 0.04 + 0.05 * i * 0.5, 0.150), (s * (0.330 + 0.02 * (i % 2)), 0.05 + 0.06 * a, 0.190 + 0.05 * a), (s * (0.410 + 0.03 * (i % 3)), 0.06 + 0.14 * a, 0.165 + 0.16 * a)], 0.046, ink, 0.6, n=16, seg=10)
            for i in range(5):
                x = (i - 2) * 0.048
                tongue(K, h, [(x, -0.150, -0.315), (x * 1.3, -0.195, -0.375), (x * 1.2 + 0.012, -0.170, -0.440 - 0.03 * (i % 2))], 0.030, ink, 0.6, n=14, seg=10)
        else:   # a mouth like a bellows and hair that never lies down
            blow = f == 1
            tipy = -0.560 if blow else -0.420
            skull = [cut(egg((0, 0.05, 0.085), (0.245, 0.230, 0.275)), 100, 1), limb((0, -0.12, -0.060), (0, -0.30, -0.150), 0.150, 0.085), limb((0, -0.30, -0.150), (0, tipy, -0.185), 0.085, 0.052), limb((0, -0.19, 0.150), (0, -0.285, 0.035), 0.034, 0.044), limb((0, -0.285, 0.035), (0, -0.325, 0.000), 0.044, 0.020)]
            for s in (-1, 1):
                k = 0.100 if blow else 0.075
                skull += [limb((s * 0.035, -0.185, 0.165), (s * 0.215, -0.080, 0.265), 0.042, 0.026), egg((s * 0.170, -0.130, -0.075), (k, k, k * 1.05))]
            carve(K, h, skull, mug, melt=0.030, step=0.0075, minus=[egg((s * 0.108, -0.210, 0.095), (0.082, 0.072, 0.046), (0, s * -0.55, 0)) for s in (-1, 1)] + [limb((0, tipy + 0.05, -0.180), (0, tipy - 0.12, -0.198), 0.034 if blow else 0.018)])
            K.turned([(0.036, -0.018), (0.062, -0.012), (0.074 if blow else 0.062, 0.010), (0.042, 0.020), (0.030, 0.0), (0.036, -0.018)], thief_skin(K, 0.0, 0.7, 'tlip'), h, (0, tipy, -0.186), seg=30).rotation_euler = (1.45, 0, 0)
            eyes(0.108, -0.160, 0.098, 0.060, 0.40 if blow else 0.30, 0.65)
            ears(0.235, 0.06, 0.95)
            for s in (-1, 1):   # moustaches long enough to trip over
                tongue(K, h, [(s * 0.050, -0.330, -0.070), (s * 0.180, -0.380, -0.060), (s * (0.300 + 0.08 * blow), -0.300, -0.180 + 0.16 * blow), (s * (0.360 + 0.14 * blow), -0.240, -0.340 + 0.38 * blow)], 0.026, ink, 0.7, n=26, seg=10, belly=0.25)
            n = 34
            for i in range(n):
                row = i % 2
                a = -0.30 + (i + 0.5) / n * (math.pi + 0.60)
                c, d, sw = math.cos(a), math.sin(a), (0.09 if i % 4 < 2 else -0.09)
                l = R.uniform(0.42, 0.62) * (1.10 if blow else 0.86)
                b = Vector((c * 0.225, 0.04 + 0.07 * row, 0.085 + d * 0.240))
                if blow:
                    P = [b * 0.92, b + Vector((c * l * 0.40 - d * sw, 0.10, d * l * 0.42 + c * sw)), b + Vector((c * l * 0.72 + d * sw * 1.4, 0.22, d * l * 0.74 - c * sw)), b + Vector((c * l * 1.02 - d * sw, 0.34, d * l * 1.02 + 0.05))]
                else:
                    P = [b * 0.92, b + Vector((c * l * 0.32 - d * sw, 0.06, d * l * 0.40)), b + Vector((c * l * 0.62 + d * sw, 0.12, d * l * 0.42 - abs(c) * 0.10)), b + Vector((c * l * 0.78 - d * sw, 0.16, d * l * 0.62 - abs(c) * 0.32))]
                tongue(K, h, P, R.uniform(0.042, 0.062), ink, 0.55, n=26, seg=10, belly=0.3)
            for i in range(5):   # a goat's beard
                x = (i - 2) * 0.034
                tongue(K, h, [(x, -0.24, -0.225), (x * 1.3, -0.30 - 0.05 * blow, -0.315), (x * 1.1 + 0.014, -0.27 - 0.10 * blow, -0.420 - 0.03 * (i % 2))], 0.026, ink, 0.6, n=16, seg=10)
            pin(K, h, Vector((0.10, 0.03, 0.340)), Vector((0.36, 0.02, 0.520)), gold, jade, 0)   # that is not his
    return model


LORDS = {   # name: (model, frames, sides, width, height, foot, pixels per unit)
    'mite': (mite, 4, 5, 420, 400, 170, 130), 'drake': (drake, 5, 5, 660, 640, 210, 125),
    'thief': (thief, 1, 1, 640, 620, 130, 135), 'thiefbite': (thief_head('bite'), 2, 1, 300, 300, 60, 140), 'thiefrock': (thief_head('rock'), 2, 1, 300, 300, 60, 140), 'thiefwind': (thief_head('wind'), 2, 1, 340, 320, 60, 140),
}
