"""Two more who come out on the even minutes: the beast that eats iron, and the ghost that wants your shoes."""
import math
import random

import numpy as np
from mathutils import Vector

import prints
from muse import T, band, cloth, face_up, flare, gaze, gouache, grip, paw, spline, swirl, tongue
from whittle import block, carve, cut, egg, limb

GOLD = lambda K: K.mat('gold', 'f0b23c', rough=0.28, metal=1.0)


def coin(K, par, at, rot, r, m):
    o = K.turned([(0.24 * r, -0.13 * r), (0.86 * r, -0.13 * r), (r, -0.05 * r), (r, 0.05 * r), (0.86 * r, 0.13 * r), (0.24 * r, 0.13 * r), (0.24 * r, -0.13 * r)], m, par, at, seg=26)
    o.rotation_euler = rot
    K.turned([(0.70 * r, -0.17 * r), (0.80 * r, -0.17 * r), (0.80 * r, 0.17 * r), (0.70 * r, 0.17 * r), (0.70 * r, -0.17 * r)], m, o, seg=26)
    return o


# ---- bulgasari: an elephant's nose, a bear's back, an ox's eyes, a tiger's legs, and needles for fur
def ironface():
    s, W, D = prints.face(0.74, -0.34, 0.36, 1000), 'ffeec8', '140810'
    P = lambda *a, **k: prints.pair(s, *a, **k)
    P('brush', [(0.05, 0.075), (0.12, 0.150), (0.20, 0.150), (0.28, 0.205)], 0.020, D, 0.5)
    P('brush', [(0.07, 0.000), (0.135, -0.030), (0.205, 0.005), (0.265, 0.060)], 0.014, D, 0.5)
    for q in range(3):
        P('brush', [(0.315 - 0.014 * q, 0.00 - 0.058 * q), (0.250 - 0.012 * q, -0.030 - 0.054 * q), (0.180 - 0.010 * q, -0.045 - 0.046 * q)], 0.0140, W, 0.25)
    P('curl', (0.080, 0.235), 0.045, 1, 0.0090, W, 1.3, math.pi / 2)
    s.brush([(s.w / 2, 0.075 - s.foot), (s.w / 2, 0.150 - s.foot), (s.w / 2, 0.230 - s.foot)], 0.0150, W, 0.5)
    return s


def bulga(K, look=0):
    rust = gouache(K, 'rust', '1c0a0c', '6e3018', 'cf7c34', 0.0, 1.15, 'ffd08a', '0c0408', rough=0.7, stroke=0.34, line=0.6)
    mug = gouache(K, 'bmug', '1c0a0c', '6e3018', 'cf7c34', 0.10, 1.05, 'ffd08a', '0c0408', rough=0.62, stroke=0.24, line=0.6, art=ironface(), back=0.0)
    pelt = gouache(K, 'pelt', '5a2408', 'd88420', 'ffcf66', 0.0, 0.62, 'fff0b0', '200a04', rough=0.7, stroke=0.25)
    ink = gouache(K, 'bink', '07050a', '1a1218', '40303a', 0.0, 1.0, '8a7078', '030104', rough=0.6)
    needle = gouache(K, 'needle', '05080f', '1b2638', '6d86a2', 0.10, 1.45, 'd4ecfc', '020308', rough=0.40, spec=0.5, stroke=0.45, lay=(22.0, 22.0, 2.0), line=0.7)
    steel = K.mat('bsteel', '9fb0c2', rough=0.30, metal=1.0, bump=(10, 0.2))
    iron, gold, brass = K.mat('biron', '343a48', rough=0.42, metal=0.9, bump=(12, 0.35)), GOLD(K), K.mat('brass', 'c8862c', rough=0.34, metal=1.0, bump=(9, 0.2))
    bone = gouache(K, 'bbone', 'a88868', 'f4e6cc', 'ffffff', 0.0, 0.9, 'ffffff', '2c1a28', rough=0.4, stroke=0.05)
    hot = flare(K, 'bhot', 'ff5e08', 'ff8c14', 'ffc43a', 0.30, 1.50, 1.35, 'e06a08', strand=0.3)
    fire = K.mat('bfire', 'ffa21c', rough=0.6, glow=1.9)
    R = random.Random(11)
    body = K.empty(K.root, (0, 0, 0.42))
    carve(K, body, [cut(egg((0, -0.14, 0.14), (0.400, 0.300, 0.300)), 110, 1), cut(egg((0, 0.10, 0.28), (0.385, 0.300, 0.280)), 110, 2), cut(egg((0, 0.34, 0.11), (0.350, 0.270, 0.270)), 100, 3)], rust, melt=0.06, step=0.010)

    def hide(a, y):   # a place on the back: a round from the spine, y along it
        k = max(0, 1 - ((y - 0.10) / 0.56) ** 2) ** 0.5
        c = Vector((0, y, 0.17 + 0.05 * k))
        n = Vector((math.sin(a), 0.65 * (y - 0.10), math.cos(a))).normalized()
        return c + Vector((math.sin(a) * 0.385 * k, 0, math.cos(a) * 0.335 * k)), n
    for i in range(290):   # needles, laid back the way he walks
        y = -0.36 + 0.98 * ((i * 0.618) % 1)
        a = (R.random() * 2 - 1) * 1.95
        p, n = hide(a, y)
        l = R.uniform(0.19, 0.38) * (1.20 - 0.22 * abs(a)) * (1.15 if -0.05 < y < 0.35 else 0.9)
        d = (n + Vector((0, 0.62, 0.06)) + Vector((R.gauss(0, 0.10), 0, R.gauss(0, 0.08)))).normalized()
        m = hot if i % 19 == 5 else needle
        tongue(K, body, [tuple(p - n * 0.04), tuple(p + d * l * 0.5 + n * 0.02), tuple(p + d * l * 1.05)], R.uniform(0.022, 0.033), m, 0.9, n=9, seg=8, belly=0.15)
    # What he ate and has not finished with.
    for a, y, tip, l, hilt in ((-0.42, 0.02, (-0.30, 0.10, 0.95), 0.62, 0), (0.30, 0.22, (0.38, 0.42, 0.82), 0.54, 1), (0.02, -0.16, (0.10, -0.22, 0.97), 0.50, 2)):
        p, n = hide(a, y)
        d = Vector(tip).normalized()
        g = K.empty(body, tuple(p + d * 0.02))
        g.rotation_mode, g.rotation_quaternion = 'QUATERNION', d.to_track_quat('Z', 'Y')
        K.box((0, 0, l * 0.30), (0.062, 0.014, l * 0.72), steel, g, bevel=0.006, seg=2)
        K.box((0, 0, l * 0.30), (0.018, 0.022, l * 0.70), iron, g, bevel=0.004, seg=2)
        K.turned([(0, -0.012), (0.066, -0.010), (0.076, 0), (0.066, 0.010), (0, 0.012)], gold, g, (0, 0, l * 0.68), seg=28)
        K.turned([(0.022, 0), (0.026, 0.10), (0.022, 0.20)], (rust, ink, pelt)[hilt], g, (0, 0, l * 0.69), seg=18)
        K.turned([(0.022, -0.012), (0.036, 0.0), (0.024, 0.030), (0, 0.034)], gold, g, (0, 0, l * 0.69 + 0.20), seg=20)
        for q in range(4):
            K.turned([(0.022, -0.008), (0.031, 0), (0.022, 0.008)], gold, g, (0, 0, l * 0.69 + 0.035 + 0.042 * q), seg=16)
        for q in range(5):
            c, e = math.cos(q * 1.26), math.sin(q * 1.26)
            tongue(K, g, [(0, 0, l * 0.69 + 0.215), (0.07 + c * 0.02, e * 0.03 + 0.03, l * 0.69 + 0.17), (0.10 + c * 0.03, e * 0.04 + 0.05, l * 0.69 + 0.04)], 0.011, (fire, pelt, bone)[hilt] if hilt else pelt, 1.0, tip=0.5, n=12, seg=8)
    pot = K.empty(body, (0.190, 0.440, 0.400))   # half a rice pot, on his rump like a hat
    pot.rotation_euler = (-0.55, 0.62, 0.3)
    jag = lambda p: p if p.z > -0.02 else Vector((p.x, p.y, p.z * (1 + 0.55 * math.sin(math.atan2(p.y, p.x) * 3 + 1) + 0.25 * math.sin(math.atan2(p.y, p.x) * 7))))
    K.turned([(0, 0.150), (0.060, 0.146), (0.130, 0.110), (0.170, 0.045), (0.176, -0.02), (0.170, -0.07), (0.156, -0.07), (0.160, -0.01), (0.120, 0.09), (0, 0.130)], iron, pot, seg=54, dent=jag)
    K.turned([(0.172, 0.000), (0.206, 0.006), (0.206, 0.024), (0.168, 0.028)], iron, pot, seg=54)
    K.turned([(0, 0.150), (0.030, 0.156), (0.040, 0.185), (0.020, 0.200), (0, 0.202)], brass, pot, seg=22)
    for i, (a, y) in enumerate(((-1.05, 0.05), (-0.85, 0.33), (0.80, -0.05), (1.10, 0.16), (-0.15, 0.42), (0.10, 0.08), (-0.75, -0.18), (0.55, -0.22), (-1.35, 0.22), (1.35, -0.02), (-0.30, 0.24))):   # coins, everywhere
        p, n = hide(a, y)
        o = K.empty(body, tuple(p + n * R.uniform(0.13, 0.19) + Vector((0, 0.05, 0))))
        o.rotation_mode, o.rotation_quaternion = 'QUATERNION', (n + Vector((R.gauss(0, 0.4), R.gauss(-0.2, 0.3), 0.2))).normalized().to_track_quat('Z', 'Y')
        coin(K, o, (0, 0, 0), (0, 0, 0), R.uniform(0.076, 0.098), gold if i % 3 else brass)
    head = face_up(K, body, (0, -0.370, 0.250), 0.42)
    head.scale = (1.16,) * 3
    skull = [cut(egg((0, 0.05, 0.05), (0.235, 0.215, 0.215)), 110, 1), cut(egg((0, -0.075, -0.075), (0.190, 0.165, 0.150)), 90, 2)]
    for s in (-1, 1):
        skull += [limb((s * 0.040, -0.165, 0.128), (s * 0.170, -0.115, 0.165), 0.046, 0.040), cut(egg((s * 0.170, -0.085, -0.050), (0.090, 0.095, 0.080)), 50, 4)]
    m0 = egg((0, -0.180, -0.205), (0.125, 0.12, 0.075))
    carve(K, head, skull, mug, melt=0.022, step=0.0065, minus=[egg((s * 0.125, -0.165, 0.055), (0.076, 0.070, 0.062), (0, s * -0.45, 0)) for s in (-1, 1)] + [m0])
    K.ball((0, -0.120, -0.200), 0.110, fire, head, (1.05, 0.70, 0.60), seg=26)   # a furnace for a throat
    carve(K, head, [cut(egg((0, -0.105, -0.270), (0.130, 0.120, 0.050)), 50, 7)], mug, step=0.007)
    for i in range(5):
        x = (i - 2) * 0.046
        tongue(K, head, [(x, -0.205 + 2 * x * x, -0.255), (x, -0.225 + 2 * x * x, -0.225), (x, -0.215 + 2 * x * x, -0.180)], 0.022, bone, 0.85, n=10, seg=10)
    # The nose. It has rings like a bamboo root, and it is bringing him something.
    N = [(0, -0.180, 0.030), (0.0, -0.330, 0.010), (0.02, -0.430, -0.130), (0.05, -0.440, -0.300), (0.13, -0.470, -0.400), (0.24, -0.520, -0.360), (0.265, -0.545, -0.240), (0.200, -0.550, -0.190)]
    segs = [tuple(spline(N, i / 15)) for i in range(16)]
    carve(K, head, [limb(segs[i], segs[i + 1], 0.096 - 0.0042 * i, 0.096 - 0.0042 * (i + 1)) for i in range(15)], mug if False else rust, melt=0.012, step=0.007)
    for i in range(1, 14):
        p, q = spline(N, i / 14.5), spline(N, i / 14.5 + 0.01)
        r = 0.096 - 0.0042 * i * 15 / 14.5
        o = K.turned([(r * 0.86, -0.012), (r * 1.10, 0), (r * 0.86, 0.012)], pelt if i % 3 else gold, head, tuple(p), seg=28)
        o.rotation_mode, o.rotation_quaternion = 'QUATERNION', (q - p).normalized().to_track_quat('Z', 'Y')
    coin(K, head, (0.205, -0.565, -0.160), (1.25, 0.35, 0), 0.098, gold)
    for s in (-1, 1):
        gaze(K, head, (s * 0.128, -0.130, 0.058), 0.062, s, mug, 'ffb020', '7a2c04', 'fff0d0', 0.0, (s * -0.08, -0.08), 0.22, 0.10, 0.34, 1.35, (1.14, 0.62, 0.96))
        for q in range(3):   # an ox has lashes
            tongue(K, head, [(s * (0.165 + 0.014 * q), -0.165 + 0.018 * q, 0.092 - 0.008 * q), (s * (0.198 + 0.014 * q), -0.165 + 0.020 * q, 0.106 - 0.008 * q), (s * (0.222 + 0.016 * q), -0.145 + 0.022 * q, 0.128 - 0.012 * q)], 0.010, ink, 0.8, n=10, seg=8)
        tongue(K, head, [(s * 0.120, -0.180, -0.150), (s * 0.185, -0.300, -0.190), (s * 0.205, -0.385, -0.110), (s * 0.190, -0.400, 0.010)], 0.042, bone, 0.92, n=24, seg=14, belly=0.25)   # tusks
        K.turned([(0.036, -0.014), (0.050, 0), (0.036, 0.014)], gold, head, (s * 0.170, -0.262, -0.176), seg=22).rotation_euler = (1.35, 0, s * 0.5)
        carve(K, head, [egg((s * 0.205, 0.045, 0.200), (0.082, 0.045, 0.085))], rust, step=0.007, minus=[egg((s * 0.208, -0.010, 0.200), (0.050, 0.035, 0.052))])   # a bear's ears
        for q in range(6):   # and a collar of needles round the jaw
            a = -0.5 + q * 0.32
            b = Vector((s * 0.205 * math.cos(a * 0.6), 0.03, 0.03 + 0.20 * math.sin(a)))
            tongue(K, head, [tuple(b * 0.9), tuple(b + Vector((s * 0.09, 0.05, 0.10 * math.sin(a)))), tuple(b + Vector((s * 0.19, 0.17, 0.20 * math.sin(a) - 0.02)))], 0.026, needle if q % 4 else hot, 0.9, n=10, seg=8, belly=0.2)
    for i in range(13):   # a forelock of nails
        a = (i / 12 - 0.5) * 2.2
        b = Vector((math.sin(a) * 0.150, 0.0, 0.205 + 0.045 * math.cos(a)))
        tongue(K, head, [tuple(b - Vector((0, 0, 0.04))), tuple(b + Vector((math.sin(a) * 0.05, -0.02, 0.10))), tuple(b + Vector((math.sin(a) * 0.14, 0.05, 0.20 + 0.05 * (i % 2))))], 0.026, needle if i % 5 != 2 else hot, 0.9, n=10, seg=8, belly=0.2)
    tail = [(0, 0.560, 0.16), (0.02, 0.700, 0.24), (0.08, 0.780, 0.10), (0.04, 0.840, -0.06)]
    tongue(K, body, tail, 0.044, rust, 1.0, tip=0.5, n=22, seg=12)
    for i in range(9):
        a = i / 9 * T
        tongue(K, body, [(0.045, 0.835, -0.04), (0.045 + math.cos(a) * 0.05, 0.860 + math.sin(a) * 0.05, -0.11), (0.045 + math.cos(a) * 0.055, 0.880 + math.sin(a) * 0.05, -0.23)], 0.024, needle if i % 4 else hot, 0.9, n=10, seg=8)
    legs = []
    for x, y, r in ((-0.275, -0.20, 1.08), (0.275, -0.20, 1.08), (-0.250, 0.36, 1.02), (0.250, 0.36, 1.02)):
        s, back = math.copysign(1, x), y > 0
        g = K.empty(K.root, (x, y, 0.40))
        carve(K, g, [egg((s * 0.02, 0, 0.0), (0.125 * r, 0.140 * r, 0.150 * r)), limb((s * 0.02, 0.01, -0.06), (s * 0.03, 0.01 + 0.04 * back, -0.260), 0.102 * r, 0.082 * r), egg((s * 0.03, -0.035, -0.330), (0.115 * r, 0.135 * r, 0.070))] + [egg((s * 0.03 + q * 0.062, -0.135 * r, -0.338), (0.042, 0.055, 0.047)) for q in (-1, 0, 1)], pelt, melt=0.014, step=0.0075)
        for q in range(4):   # stripes, front and side
            z, w = 0.030 - 0.080 * q, 0.110 - 0.012 * q
            for e in (-1, 1):
                tongue(K, g, [(s * 0.025 + e * w * 0.98, 0.030 - 0.02 * (q % 2), z + 0.030), (s * 0.025 + e * w * 0.86, -0.075 * r, z), (s * 0.025 + e * w * 0.20, (-0.132 + 0.010 * q) * r, z - 0.020)], 0.020, ink, 0.45, n=14, seg=8, belly=0.4)
            tongue(K, g, [(s * 0.025 + w * 0.8, 0.075 + 0.04 * back, z), (s * 0.025, 0.122 - 0.010 * q + 0.035 * back, z - 0.02), (s * 0.025 - w * 0.7, 0.080 + 0.04 * back, z + 0.01)], 0.020, ink, 0.45, n=14, seg=8, belly=0.4)
        for q in (-1, 0, 1):
            tongue(K, g, [(s * 0.03 + q * 0.062, -0.170 * r, -0.330), (s * 0.03 + q * 0.066, -0.215 * r, -0.325), (s * 0.03 + q * 0.068, -0.245 * r, -0.375)], 0.024, steel, 0.8, n=10, seg=10)
        g['swing'] = (x > 0) != back
        legs.append(g)
    return body, [], legs


# ---- yagwang: he comes on New Year's night to try on every shoe in the yard
def shoe(K, par, at, rot, size, mat, trim, kind=0):
    g = K.empty(par, at)
    g.rotation_euler, g.scale = rot, (size,) * 3
    B = [egg((0, 0.05, 0.0), (0.44, 0.62, 0.26)), egg((0, -0.45, -0.02), (0.38, 0.52, 0.22)), block((0, -0.15, -0.17), (0.72, 1.60, 0.16), soft=0.07)]
    if kind != 1:
        B.append(limb((0, -0.80, 0.0), (0, -1.12, 0.24), 0.17, 0.05))   # a nose that turns up
    carve(K, g, B, mat, melt=0.14, step=0.045, bite=0.02, minus=[egg((0, 0.10, 0.24), (0.30, 0.50, 0.28))])
    if kind == 0:
        for s in (-1, 1):
            swirl(K, g, (s * 0.385, -0.30, 0.03), (s * 0.95, -0.35, 0.25), 0.13, 0.035, trim, s, 1.3)
        K.tube([(math.sin(a) * 0.31, 0.10 - math.cos(a) * 0.50, 0.235) for a in [i / 16 * T for i in range(17)]], 0.040, trim, g)
        K.ball((0, -0.62, 0.17), 0.09, trim, g, (1, 1, 0.6), seg=14)
    elif kind == 1:   # straw
        for q in range(5):
            K.tube([(-0.40 + 0.02 * q, -0.70 + 0.30 * q, -0.10), (0, -0.74 + 0.30 * q, 0.24 if q < 3 else -0.02), (0.40 - 0.02 * q, -0.70 + 0.30 * q, -0.10)], 0.045, trim, g)
    else:   # wooden, with teeth
        for y in (-0.50, 0.32):
            K.box((0, y, -0.36), (0.66, 0.20, 0.34), mat, g, bevel=0.04)
        K.tube([(math.sin(a) * 0.31, 0.10 - math.cos(a) * 0.50, 0.235) for a in [i / 16 * T for i in range(17)]], 0.035, trim, g)
    return g


def sneakface():
    s, W, D = prints.face(0.62, -0.28, 0.32, 1100), 'f4ffff', '081028'
    P = lambda *a, **k: prints.pair(s, *a, **k)
    P('brush', [(0.030, 0.105), (0.080, 0.165), (0.150, 0.165), (0.205, 0.120)], 0.0130, D, 0.45)
    P('brush', [(0.030, -0.045), (0.085, -0.075), (0.150, -0.050), (0.195, 0.000)], 0.0110, D, 0.45)
    for q in range(3):
        P('brush', [(0.235 - 0.008 * q, -0.010 - 0.036 * q), (0.195 - 0.006 * q, -0.050 - 0.034 * q), (0.150, -0.075 - 0.028 * q)], 0.0075, '2c6a9a', 0.25)
    P('curl', (0.052, 0.225), 0.030, 1, 0.0062, '2c6a9a', 1.3, math.pi / 2)
    return s


def yagwang(K, look=0):
    skin = gouache(K, 'yskin', '141c4a', '6a86c0', 'd6e8ff', 0.0, 1.15, 'ffffff', '080a24', rough=0.62, stroke=0.18, line=0.45)
    mug = gouache(K, 'ymug', '1c2a60', '7e9acc', 'e2f0ff', 0.35, 1.10, 'ffffff', '080a24', rough=0.58, stroke=0.14, line=0.45, art=sneakface(), back=0.0)
    ink = gouache(K, 'yink', '060812', '141a34', '34406e', 0.0, 1.1, '7a90d0', '020308', rough=0.55, stroke=0.5, lay=(24.0, 24.0, 2.0))
    rag = gouache(K, 'yrag', '0a1030', '24346e', '5a78bc', 0.0, 0.9, 'a8c8f8', '04061a', rough=0.8, art=prints.faintcloud(1.0, 0.4, '6a88d0', 0.06, rows=2))
    dong = gouache(K, 'ydong', '6a5a88', 'e6d8cc', 'ffffff', 0.2, 1.0, 'ffffff', '1c1440', rough=0.75, art=prints.stripes(0.5, 0.30))
    jute = gouache(K, 'jute', '3a200e', 'a8742e', 'f0c878', 0.1, 1.35, 'fff0c0', '160a06', rough=0.9, stroke=0.32, lay=(9.0, 9.0, 30.0))
    cord = gouache(K, 'ycord', '4a2a14', 'c89a50', 'ffe6a8', 0.1, 1.2, 'fff4d0', '1c0e06', rough=0.9)
    patch = gouache(K, 'patch', '2a1030', '8a3a5a', 'd8809a', 0.1, 1.2, 'ffc8d8', '10040e', rough=0.85)
    glow = K.mat('yglow', '8cfff0', rough=0.6, glow=2.1)
    gold = GOLD(K)
    bone = gouache(K, 'ybone', 'b0a890', 'fff6e0', 'ffffff', 0.3, 0.9, 'ffffff', '20204a', rough=0.4, stroke=0.04, line=0)
    cols = [gouache(K, 'sh%d' % i, lo, mi, hi, 0.2, 1.3, ed, sh, rough=0.55) for i, (lo, mi, hi, ed, sh) in enumerate((('5a0a28', 'd83a6a', 'ff9ab8', 'ffd8e4', '20040f'), ('0a3a2a', '1f9a68', '7ae0b0', 'd0ffe8', '021a10'), ('10205a', '2a5ac8', '7ab0ff', 'd0e4ff', '040a24'), ('3a1c0c', '8a5228', 'd8a060', 'ffe0b0', '140806')))]
    R = random.Random(21)
    body = K.empty(K.root, (0, 0, 0.48))
    tip = K.empty(body)
    tip.rotation_euler = (-0.34, 0, 0)   # bent double, the way thieves walk
    ribs = [limb((s * 0.015, -0.108, 0.215 - 0.040 * q), (s * 0.098, -0.060, 0.235 - 0.045 * q), 0.012, 0.007) for s in (-1, 1) for q in range(3)]
    carve(K, tip, [egg((0, 0, 0.17), (0.125, 0.105, 0.175)), limb((-0.115, 0.02, 0.290), (0.115, 0.02, 0.290), 0.060), egg((0, 0, 0.02), (0.110, 0.100, 0.080))] + ribs, skin, melt=0.020, step=0.0075)
    cloth(K, tip, [((0, 0.01, 0.360), 0.090, 0.085, 0.01), ((0, 0.01, 0.300), 0.172, 0.128, 0.02), ((0, 0.01, 0.170), 0.158, 0.138, 0.05)], dong, 6, 3, 0.016, gap=1.0, inner=ink)   # a child's New Year jacket. It does not meet in front.
    cloth(K, tip, [((0, 0, 0.060), 0.122, 0.112, 0.02), ((0, 0, -0.020), 0.150, 0.138, 0.06), ((0, 0.01, -0.105), 0.176, 0.162, 0.12)], rag, 7, 4, 0.016, rag=0.06, inner=ink)
    for q in range(2):
        K.turned([(0.118, -0.011), (0.134, 0), (0.118, 0.011)], cord, tip, (0, 0, 0.055 + 0.022 * q), seg=40).scale = (1, 0.92, 1)
    # The sack: bigger than he is, and it has feet sticking out of it.
    sack = K.empty(tip, (0.03, 0.285, 0.270))
    lumps = [egg((0, 0.05, 0.0), (0.285, 0.240, 0.270)), egg((0.10, 0.10, -0.12), (0.210, 0.190, 0.170)), egg((-0.12, 0.08, -0.10), (0.190, 0.190, 0.170)), egg((0.02, 0.03, 0.180), (0.170, 0.150, 0.130)), egg((0.21, 0.02, 0.06), (0.09, 0.10, 0.12)), egg((-0.20, 0.06, 0.08), (0.10, 0.11, 0.10)), limb((0.0, 0.0, 0.25), (0.0, -0.02, 0.335), 0.085, 0.070)]
    folds = [limb((math.cos(a) * 0.070, math.sin(a) * 0.070, 0.335), (math.cos(a) * 0.235, 0.04 + math.sin(a) * 0.195, 0.110), 0.010, 0.004) for a in [i / 11 * T for i in range(11)]]
    carve(K, sack, lumps, jute, melt=0.05, step=0.009, minus=folds, bite=0.014)
    for q in range(3):
        K.turned([(0.074, -0.012), (0.094, 0), (0.074, 0.012)], cord, sack, (0, -0.02, 0.322 + 0.020 * q), seg=30)
    for i in range(9):
        a = i / 9 * T
        tongue(K, sack, [(math.cos(a) * 0.050, -0.02 + math.sin(a) * 0.050, 0.360), (math.cos(a) * 0.090, -0.02 + math.sin(a) * 0.090, 0.415), (math.cos(a) * 0.150, -0.02 + math.sin(a) * 0.140, 0.440 + 0.03 * (i % 2))], 0.040, jute, 0.45, tip=0.3, n=12, seg=10)
    for x, y, z, r, turn, m in ((0.120, 0.235, 0.090, 0.075, 0.2, patch), (-0.150, 0.215, -0.040, 0.066, -0.4, rag), (-0.255, -0.02, 0.060, 0.058, 0.3, patch)):   # patches, with stitches you can count
        n = Vector((x * 1.1, y - 0.05 if y > 0 else -0.05, z * 0.8)).normalized()
        p = K.empty(sack, tuple(Vector((x, y, z)) + n * 0.040))
        p.rotation_mode, p.rotation_quaternion = 'QUATERNION', n.to_track_quat('Z', 'Y')
        K.box((0, 0, -0.012), (r * 2, r * 1.8, 0.028), m, p, (0, 0, turn), bevel=0.012)
        for i in range(8):
            a = i / 8 * T
            K.box((math.cos(a) * r * 1.02, math.sin(a) * r * 0.92, 0.004), (0.034, 0.008, 0.010), bone, p, (0, 0, a), bevel=0.002, seg=1)
    for at, rot, size, m, trim, kind in (((-0.150, -0.060, 0.395), (0.9, -0.5, 0.5), 0.205, cols[0], gold, 0), ((0.155, 0.000, 0.400), (0.8, 0.6, -0.4), 0.205, cols[1], gold, 0), ((0.000, 0.170, 0.390), (-0.9, 0.1, 0.2), 0.195, cols[3], cord, 1), ((0.300, 0.070, 0.190), (0.2, 1.1, -1.3), 0.195, cols[2], bone, 0), ((-0.300, 0.140, 0.180), (0.3, -1.0, 1.9), 0.180, cols[3], cord, 2), ((0.150, 0.310, 0.050), (-0.6, 0.4, 3.0), 0.195, cols[0], gold, 0)):
        shoe(K, sack, at, rot, size, m, trim, kind)
    for i, (at, rot) in enumerate((((-0.03, -0.100, 0.400), (1.2, 0.2, 0)), ((0.045, 0.060, 0.435), (0.6, 0.5, 0)), ((-0.200, 0.215, 0.130), (1.1, -0.4, 0.8)), ((0.060, 0.300, 0.190), (1.2, 0.2, 0.2)))):
        coin(K, sack, at, rot, 0.078, gold)
    K.tube([(0.02, 0.24, 0.590), (-0.10, 0.10, 0.450), (-0.155, -0.050, 0.330), (-0.10, -0.150, 0.215)], 0.017, cord, tip)   # the strap over his shoulder
    head = face_up(K, body, (0, -0.225, 0.440), 0.30)
    skull = [cut(egg((0, 0.04, 0.070), (0.200, 0.180, 0.185)), 130, 1), egg((0, -0.045, -0.070), (0.125, 0.115, 0.105)), limb((0, -0.155, 0.040), (0, -0.265, -0.035), 0.026, 0.036), egg((0, -0.075, -0.145), (0.052, 0.055, 0.045))]
    for s in (-1, 1):
        skull += [egg((s * 0.120, -0.090, -0.040), (0.062, 0.060, 0.050)), limb((s * 0.030, -0.135, 0.130), (s * 0.150, -0.090, 0.150), 0.024, 0.022)]
    m0 = egg((0, -0.140, -0.085), (0.118, 0.10, 0.060))
    grin = (lambda P: np.maximum(m0[0](P), P[..., 2] - (-0.090 + 3.2 * P[..., 0] ** 2)), m0[1], m0[2])
    carve(K, head, skull, mug, melt=0.024, step=0.0058, minus=[egg((s * 0.092, -0.145, 0.050), (0.074, 0.058, 0.070), (0, s * -0.3, 0)) for s in (-1, 1)] + [grin])
    K.ball((0, -0.075, -0.095), 0.092, K.mat('ymaw', '0a0a24', rough=0.9), head, (1.1, 0.7, 0.6), seg=24)
    for x, l in ((-0.066, 0.034), (-0.022, 0.044), (0.030, 0.030), (0.072, 0.040)):   # four teeth, all his
        carve(K, head, [block((x, -0.150 + 2.2 * x * x, -0.094 - l * 0.4 + 2.6 * x * x), (0.034, 0.024, l), soft=0.010)], bone, step=0.004)
    for s in (-1, 1):   # eyes like lamps in a well
        gaze(K, head, (s * 0.092, -0.118, 0.052), 0.074, s, mug, 'a8fff4', '18a8c8', 'dcfffa', 0.0, (s * -0.12, 0.02), 0.10, 0.16, 0.26, 2.0, (1.02, 0.62, 1.04), 1.16)
        tongue(K, head, [(s * 0.170, 0.03, 0.050), (s * 0.300, 0.02, 0.105), (s * 0.420, 0.07, 0.190), (s * 0.500, 0.13, 0.290)], 0.062, mug if False else skin, 0.45, belly=0.45)   # ears that hear latches
        tongue(K, head, [(s * 0.205, 0.010, 0.066), (s * 0.300, -0.006, 0.110), (s * 0.400, 0.045, 0.182)], 0.032, patch, 0.4, belly=0.5)
        K.turned([(0.022, -0.007), (0.032, 0.0), (0.022, 0.007), (0.014, 0), (0.022, -0.007)], gold, head, (s * 0.300, 0.0, 0.035), seg=20).rotation_euler = (1.4, 0, s * 0.6)
    for i in range(19):   # hair that has been in too many chimneys
        a = (i / 18 - 0.5) * 2.5
        c, d, sw = math.sin(a), math.cos(a), 0.05 if i % 2 else -0.05
        l = R.uniform(0.15, 0.30)
        b = Vector((c * 0.135, 0.05 + 0.03 * (i % 3), 0.175 + 0.065 * d))
        tongue(K, head, [tuple(b * 0.9), tuple(b + Vector((c * 0.06, 0.03, l * 0.4))), tuple(b + Vector((c * 0.10 + sw, 0.10, l * 0.75))), tuple(b + Vector((c * 0.15 - sw, 0.20, l * 1.05)))], 0.030, ink, 0.6, n=18, seg=10, belly=0.3)
    for i in range(30):   # and down the back of it
        row = i // 10
        a = ((i % 10) - 4.5 + 0.5 * (row % 2)) / 4.5 * 1.35
        c, sw = math.sin(a), 0.04 if i % 2 else -0.04
        th = 0.35 + 0.42 * row   # from the crown towards the nape
        b = Vector((c * 0.185, 0.04 + math.sin(th) * 0.175 * math.cos(a * 0.6), 0.070 + math.cos(th) * 0.190))
        l = R.uniform(0.16, 0.30)
        tongue(K, head, [tuple(b * 0.92), tuple(b + Vector((c * 0.05, 0.07, 0.10))), tuple(b + Vector((c * 0.10 + sw, 0.07 + l * 0.7, 0.10))), tuple(b + Vector((c * 0.16 - sw, 0.05 + l * 1.05, 0.06 - 0.05 * row)))], 0.036, ink, 0.55, n=18, seg=10, belly=0.35)
    bell = K.empty(body, (0, -0.215, 0.250))   # a cat's bell. He has not noticed.
    K.ball((0, 0, 0), 0.066, gold, bell, seg=30)
    K.turned([(0.064, -0.010), (0.076, 0), (0.064, 0.010)], gold, bell, seg=30)
    K.box((0, -0.056, -0.026), (0.074, 0.04, 0.011), ink, bell, bevel=0.003)
    K.ball((0, -0.060, -0.040), 0.012, ink, bell, seg=12)
    K.tube([(math.sin(a) * 0.110, -0.110 - math.cos(a) * 0.090, 0.320 - 0.030 * math.cos(a)) for a in [i / 12 * T for i in range(13)]], 0.015, patch, body)
    arms = []
    for s in (-1, 1):
        a = K.empty(body, (s * 0.145, -0.075, 0.275))
        cloth(K, a, [((s * -0.03, 0, 0.03), 0.060, 0.062, 0.01), ((s * 0.05, -0.02, -0.02), 0.074, 0.070, 0.04), ((s * 0.105, -0.03, -0.075), 0.082, 0.076, 0.08)], dong, 5, 6 + s, 0.013, rag=0.03, inner=ink)
        if s < 0:   # one hand on the strap
            carve(K, a, [limb((0, 0, 0), (s * 0.170, 0.0, -0.120), 0.040, 0.034), egg((s * 0.172, 0.0, -0.122), 0.044), limb((s * 0.170, 0.0, -0.120), (s * 0.030, -0.140, -0.030), 0.036, 0.030)], skin, melt=0.012, step=0.007)
            grip(K, a, (s * 0.000, -0.150, -0.020), skin, s, 0.66, (0.3, 0.8, 0.6), glow)
        else:      # the other already in your yard
            carve(K, a, [limb((0, 0, 0), (s * 0.160, -0.085, -0.030), 0.040, 0.034), egg((s * 0.162, -0.087, -0.030), 0.044), limb((s * 0.160, -0.085, -0.030), (s * 0.190, -0.330, -0.020), 0.036, 0.028)], skin, melt=0.012, step=0.007)
            paw(K, a, (s * 0.192, -0.385, -0.010), skin, s, 0.86, (1.65, 0.0, 0.1), glow, -1)
        arms.append(a)
    legs = []
    for s in (-1, 1):   # knees higher than they need to be
        g = K.empty(K.root, (s * 0.085, 0.02, 0.48))
        carve(K, g, [limb((0, 0, 0), (s * 0.075, -0.125, -0.165), 0.052, 0.038), egg((s * 0.076, -0.130, -0.168), 0.050), limb((s * 0.075, -0.125, -0.165), (s * 0.060, 0.030, -0.400), 0.040, 0.028)], skin, melt=0.012, step=0.007)
        for q in range(3):
            K.turned([(0.030, -0.009), (0.044, 0), (0.030, 0.009)], cord, g, (s * 0.062, 0.010 + 0.012 * q, -0.350 - 0.018 * q), seg=20)
        if s > 0:   # a lady's shoe on one foot, a straw one on the other
            shoe(K, g, (s * 0.062, -0.010, -0.432), (0, 0, s * 0.15), 0.150, cols[0], gold, 0)
        else:
            shoe(K, g, (s * 0.062, -0.010, -0.435), (0, 0, s * 0.15), 0.155, cols[3], cord, 1)
        g['swing'] = s > 0
        legs.append(g)
    return body, arms, legs


CHIEFS = {'bulga': bulga, 'yagwang': yagwang}
