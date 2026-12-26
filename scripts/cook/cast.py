"""The four heroes, whittled. Same parts as heroes.py returns: body, arms, legs (and ears), so pose() still moves them."""
import math
import random

from mathutils import Vector

from heroes import pose, sash
from whittle import block, carve, cut, egg, limb, lock, paint

T = math.tau


# A fist closed round something that runs along its own z axis; `s` is the side of the body.
def fist(K, par, at, mat, s, size=1.0, rot=(0, 0, 0), empty=False):
    h = K.empty(par, at)
    h.rotation_euler, h.scale = rot, (size,) * 3
    B = [cut(block((0, 0.035, 0), (0.15, 0.10, 0.165), soft=0.035), 26, 3)]
    for i in range(4):
        z = 0.060 - i * 0.041
        B += [cut(limb((s * 0.070, 0.02, z), (s * 0.055, -0.070, z - 0.004), 0.027), 18, 5 + i), cut(limb((s * 0.050, -0.074, z - 0.004), (-s * 0.040, -0.070, z - 0.008), 0.026, 0.023), 18, 9 + i)]
    B.append(cut(limb((-s * 0.062, 0.02, 0.070), (-s * 0.005, -0.094, 0.052), 0.030, 0.026), 18, 14))
    if empty:
        B.append(cut(block((0, -0.028, 0.004), (0.115, 0.085, 0.150), soft=0.03), 20, 21))
    carve(K, h, B, mat, melt=0.006, step=0.006)
    return h


# An open hand, fingers spread.
def hand(K, par, at, mat, s, size=1.0, rot=(0, 0, 0)):
    h = K.empty(par, at)
    h.rotation_euler, h.scale = rot, (size,) * 3
    B = [cut(block((0, 0, -0.055), (0.14, 0.075, 0.13), soft=0.03), 24, 3)]
    for i in range(4):
        x, a = (i - 1.5) * 0.040, (i - 1.5) * 0.16
        k = (x + math.sin(a) * 0.05, -0.012, -0.150)
        B += [cut(limb((x, 0, -0.10), k, 0.025, 0.024), 16, 4 + i), cut(limb(k, (k[0] + math.sin(a) * 0.05, -0.045, -0.205 + 0.012 * abs(i - 1.5)), 0.024, 0.018), 16, 8 + i)]
    B.append(cut(limb((-s * 0.055, -0.01, -0.03), (-s * 0.115, -0.045, -0.095), 0.028, 0.021), 16, 12))
    carve(K, h, B, mat, melt=0.010, step=0.006)
    return h


def straw_shoe(K, g, at, mat, rope, size=1.0):
    x, y, z = at
    carve(K, g, [cut(block((x, y, z), (0.15 * size, 0.29 * size, 0.085 * size), soft=0.04), 34, 2)], mat, step=0.007, minus=[egg((x, y + 0.03 * size, z + 0.05 * size), (0.055 * size, 0.08 * size, 0.04 * size))])
    for i in range(4):
        yy = y - 0.115 * size + i * 0.045 * size
        K.tube([(x - 0.066 * size, yy, z + 0.01), (x, yy - 0.012, z + 0.052 * size), (x + 0.066 * size, yy, z + 0.01)], 0.010 * size, rope, g)


def twist(K, par, pts, r, mats, turns=9.0):
    P = [Vector(p) for p in pts]
    n = 90
    at = lambda t: P[min(int(t * (len(P) - 1)), len(P) - 2)].lerp(P[min(int(t * (len(P) - 1)), len(P) - 2) + 1], t * (len(P) - 1) - min(int(t * (len(P) - 1)), len(P) - 2))
    for k, m in enumerate(mats):
        q = []
        for i in range(n + 1):
            t = i / n
            c, d = at(t), (at(min(1, t + 0.02)) - at(max(0, t - 0.02))).normalized()
            s = d.cross(Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((0, 1, 0))).normalized()
            a = t * turns * T + k * math.pi
            q.append(tuple(c + s * math.cos(a) * r * 0.6 + s.cross(d) * math.sin(a) * r * 0.6))
        K.tube(q, r * 0.78, m, par)


# Eyes cut from the roof-tile faces: a ring, a bright iris, a small hard pupil, under a heavy lid.
def stare(K, head, x, y, z, r, iris, lid, tilt=0.32, cover=0.55, white='fff3d6'):
    W, I, B = paint(K, 'white' + white, white, wear=0.0, shade='5a3f34', grain=0.05, rough=0.4), K.mat('iris' + iris, iris, rough=0.25, coat=0.5), K.mat('pupil', '120b0c', rough=0.2, coat=0.6)
    for s in (-1, 1):
        K.ball((s * x, y, z), r, W, head, (1, 0.62, 1), seg=36)
        K.ball((s * x * 0.94, y - r * 0.36, z - r * 0.06), r * 0.60, I, head, (1, 0.5, 1), seg=30)
        K.ball((s * x * 0.94, y - r * 0.56, z - r * 0.06), r * 0.30, B, head, (1, 0.5, 1), seg=20)
        K.ball((s * x * 0.94 - r * 0.20, y - r * 0.70, z + r * 0.16), r * 0.11, K.mat('spark', 'ffffff', glow=0.8), head, seg=10)
        carve(K, head, [cut(egg((s * x, y + r * 0.10, z + r * 0.10), (r * 1.22, r * 0.95, r * 1.16)), 26, 5)], lid, step=0.006, minus=[block((s * x, y - r * 0.4, z + r * (0.62 - cover) - r * 1.5), (r * 4, r * 4, r * 3), (0, s * tilt, 0), soft=0.004)], bite=0.003)


def dokkaebi(K):
    skin, dark = paint(K, 'dskin', '5596dc', under='b4d8f8', shade='1c2a5c'), paint(K, 'dhair', '3a1d1c', under='8a4a2c', shade='0c0608')
    vest, trim = paint(K, 'dvest', '8e2b2a', under='d98a5a', shade='22090f'), paint(K, 'dtrim', 'e8b23a', under='fff0b8', shade='4a2408')
    cloth, wrap = paint(K, 'dcloth', 'e9dcc0', under='fff8e6', shade='5a4030', wear=0.3), paint(K, 'dwrap', 'c9b48c', under='efe0ba', shade='4a3220')
    straw, rope = paint(K, 'dstraw', 'd3a955', under='f3d58c', shade='4a2f10', grain=0.9), [K.mat('ra', 'd8b468', rough=0.9, bump=(50, 0.6)), K.mat('rb', 'b98d45', rough=0.9, bump=(50, 0.6))]
    tusk, wood, gold = paint(K, 'tusk', 'fff0cc', wear=0.0, shade='7a5030', rough=0.45), paint(K, 'dwood', '7a4526', under='c98a52', shade='200e08', grain=0.9, wear=0.9), K.mat('gold', 'e0a93b', rough=0.32, metal=1.0, bump=(10, 0.2))
    body = K.empty(K.root, (0, 0, 0.30))
    # Trunk: broad shoulders over a hard belly, a waistcoat hanging open on it.
    trunk = [cut(egg((0, 0, 0.17), (0.235, 0.185, 0.19)), 46, 1), cut(limb((-0.21, 0.01, 0.36), (0.21, 0.01, 0.36), 0.125), 40, 2), cut(block((0, 0, 0.27), (0.44, 0.27, 0.22), soft=0.08), 36, 3)]
    carve(K, body, trunk + [cut(limb((0, -0.02, 0.42), (0, -0.06, 0.56), 0.105, 0.10), 20, 4)], skin, melt=0.05)
    big = [(lambda f: (lambda P: f(P) - 0.020, lo - 0.03, hi + 0.03))(f) for f, lo, hi in trunk]
    carve(K, body, big, vest, melt=0.05, minus=[block((0, -0.22, 0.20), (0.21, 0.36, 0.80), soft=0.01, taper=0.30), block((0, 0, 0.60), (0.36, 0.60, 0.24), soft=0.05), block((0, 0, -0.03), (1, 1, 0.20), soft=0.01), limb((-0.60, 0, 0.36), (-0.335, 0, 0.36), 0.135), limb((0.335, 0, 0.36), (0.60, 0, 0.36), 0.135)], bite=0.006)
    for s in (-1, 1):
        K.tube([(s * 0.075, -0.225, 0.10), (s * 0.105, -0.205, 0.27), (s * 0.150, -0.165, 0.42), (s * 0.175, -0.03, 0.485)], 0.017, trim, body)
        carve(K, body, [cut(egg((s * 0.10, 0.0, 0.055), (0.165, 0.175, 0.14)), 34, 6 + s)], cloth, step=0.008)
    twist(K, body, [(math.sin(i / 24 * T) * 0.250, -math.cos(i / 24 * T) * 0.200, 0.105 + 0.012 * math.sin(i / 24 * T * 2)) for i in range(25)], 0.034, rope, 20)
    for i, (x, z) in enumerate(((-0.10, -0.10), (-0.03, -0.06))):
        twist(K, body, [(-0.055 + i * 0.03, -0.225, 0.10), (x, -0.27, 0.02), (x - 0.005, -0.25, z)], 0.024, rope, 4)
    K.ball((-0.055, -0.235, 0.105), 0.044, rope[0], body, lump=0.2, seg=20)
    # A gourd bottle at the hip.
    g = K.empty(body, (0.235, -0.13, 0.03))
    g.rotation_euler = (0.1, 0.25, 0)
    carve(K, g, [cut(egg((0, 0, -0.05), 0.072), 26, 2), cut(egg((0, 0, 0.045), 0.045), 20, 3)], paint(K, 'dgourd', 'c98a3a', under='f0c884', shade='3a1c08'), melt=0.03, step=0.006)
    K.tube([(0, 0, 0.08), (0.004, 0, 0.115)], 0.013, dark, g)
    # Head: a jaw wider than the skull, a shelf of a brow, a hooked nose.
    head = K.empty(body, (0, -0.05, 0.66))
    head['head'] = 1
    skull = [cut(egg((0, 0.02, 0.06), (0.215, 0.205, 0.195)), 44, 1), cut(block((0, -0.015, -0.055), (0.415, 0.34, 0.20), soft=0.075, taper=0.06), 44, 2), cut(limb((-0.135, -0.165, 0.105), (0.135, -0.165, 0.105), 0.052), 26, 3), cut(egg((0, -0.165, -0.145), (0.10, 0.06, 0.05)), 16, 8)]
    for s in (-1, 1):
        skull += [cut(egg((s * 0.150, -0.150, -0.015), (0.062, 0.050, 0.050)), 16, 4), cut(limb((s * 0.20, 0.02, 0.02), (s * 0.335, 0.055, 0.125), 0.055, 0.010), 18, 5)]
    smile = [egg((0, -0.215, -0.045), (0.145, 0.10, 0.10)), ]
    grin = (lambda P: np_max(smile[0][0](P), P[..., 2] - (-0.082 + 3.0 * P[..., 0] ** 2)), smile[0][1], smile[0][2])
    carve(K, head, skull, skin, melt=0.030, step=0.007, minus=[egg((s * 0.088, -0.205, 0.040), (0.055, 0.05, 0.048)) for s in (-1, 1)] + [grin], bite=0.010)
    carve(K, head, [cut(egg((0, -0.235, 0.000), (0.060, 0.070, 0.050), (0.35, 0, 0)), 26, 2), cut(egg((-0.045, -0.205, -0.012), (0.036, 0.040, 0.030)), 14, 3), cut(egg((0.045, -0.205, -0.012), (0.036, 0.040, 0.030)), 14, 4)], skin, melt=0.015, step=0.006)
    K.ball((0, -0.115, -0.085), 0.12, K.mat('maw', '2c070b', rough=0.7), head, (1.2, 0.6, 0.65), seg=30)
    carve(K, head, [cut(egg((0.01, -0.175, -0.130), (0.075, 0.05, 0.022)), 20, 2)], paint(K, 'tongue', 'c8505a', wear=0.1, shade='3a0a12', rough=0.5), step=0.005)
    for x, h, w in ((-0.075, 0.034, 0.036), (-0.036, 0.030, 0.034), (0.002, 0.030, 0.034), (0.040, 0.030, 0.034), (0.079, 0.034, 0.036)):
        carve(K, head, [cut(block((x, -0.200 + 1.6 * x * x, -0.093 + 3.0 * x * x), (w, 0.030, h), soft=0.007), 14, int(x * 900) % 17)], tusk, step=0.004)
    for s in (-1, 1):
        lock(K, head, [(s * 0.098, -0.185, -0.130), (s * 0.118, -0.225, -0.090), (s * 0.122, -0.222, -0.020)], 0.024, tusk, 7, 0.9)
    stare(K, head, 0.088, -0.176, 0.040, 0.056, 'f2a81e', skin, tilt=-0.30, cover=0.34)
    R = random.Random(5)
    for s in (-1, 1):
        for i, (a, l, r) in enumerate(((0.15, 0.13, 0.030), (0.50, 0.15, 0.034), (0.95, 0.12, 0.028))):
            x = s * (0.050 + i * 0.045)
            lock(K, head, [(x - s * 0.03, -0.225 + i * 0.012, 0.085 + i * 0.012), (x + s * 0.05, -0.250 + i * 0.012, 0.115 + i * 0.020), (x + s * l * math.cos(a) * 0.9, -0.215, 0.115 + l * math.sin(a) + 0.045)], r, dark, 5, 0.7)
    # The mane: heavy locks thrown back and out, a beard under the jaw.
    for j, (n, z0, out, l) in enumerate(((13, 0.02, 0.215, 0.24), (12, 0.10, 0.205, 0.26), (9, 0.18, 0.150, 0.24))):
        for i in range(n):
            a = (i + 0.5 * (j % 2)) / (n - 1) * math.pi * 1.16 - math.pi * 0.08
            c, d = math.cos(a), math.sin(a)
            ll = l * R.uniform(0.8, 1.25)
            b = Vector((c * out, 0.03 + d * out * 0.9, z0 + R.uniform(-0.03, 0.03)))
            lock(K, head, [b * 0.8, b + Vector((c * ll * 0.55, d * ll * 0.5, 0.05)), b + Vector((c * ll * 0.95, d * ll * 0.9 + 0.03, -0.14 + 0.05 * j + R.uniform(-0.05, 0.05)))], 0.050 * R.uniform(0.85, 1.2), dark, 5, 0.6)
    for i in range(7):
        x = (i - 3) * 0.055
        lock(K, head, [(x, -0.150 + abs(x) * 0.35, -0.165), (x * 1.15, -0.200 + abs(x) * 0.3, -0.215), (x * 0.9, -0.175 + abs(x) * 0.3, -0.265 + abs(x) * 0.3)], 0.030, dark, 5, 0.7)
    # A pedlar's split-bamboo hat with two cotton bolls, knocked sideways.
    hat = K.empty(head, (0.03, 0.045, 0.215))
    hat.rotation_euler = (-0.20, 0.20, 0.1)
    K.turned([(0, 0.150), (0.09, 0.146), (0.135, 0.125), (0.150, 0.02), (0.160, 0.00), (0.270, -0.030), (0.315, -0.050), (0.318, -0.066), (0.265, -0.050), (0.150, -0.020)], straw, hat, seg=26, dent=lambda p: p * (1 + 0.010 * math.sin(math.atan2(p.x, p.y) * 13)))
    for q, z in ((0.20, -0.008), (0.25, -0.022), (0.314, -0.054)):
        K.turned([(q - 0.007, z), (q, z + 0.010), (q + 0.007, z - 0.004)], rope[1], hat, seg=60)
    K.turned([(0.148, 0.018), (0.160, 0.016), (0.156, 0.052), (0.145, 0.054)], vest, hat, seg=40)
    puff = paint(K, 'puff', 'fff8ea', wear=0.0, shade='8a7a78', grain=0.6)
    for x, y in ((-0.150, -0.075), (0.140, -0.095)):
        carve(K, hat, [cut(egg((x + math.cos(q * 2.4) * 0.030, y - 0.01 + math.sin(q * 2.4) * 0.02, 0.055 + 0.022 * math.sin(q * 1.7)), 0.036), 12, q) for q in range(6)], puff, melt=0.008, step=0.005)
    arms = []
    for s in (-1, 1):
        a = K.empty(body, (0.285 * s, 0.01, 0.37))
        B = [cut(egg((s * 0.015, 0, 0), (0.105, 0.105, 0.110)), 30, 2), cut(limb((s * 0.02, 0, -0.02), (s * 0.095, 0.01, -0.165), 0.076, 0.066), 26, 3), cut(limb((s * 0.095, 0.01, -0.165), (s * 0.130, -0.150, -0.235), 0.078, 0.060), 30, 4)]
        carve(K, a, B, skin, melt=0.018, step=0.008)
        twist(K, a, [(s * 0.128 + math.cos(q / 10 * T) * 0.066, -0.120 + math.sin(q / 10 * T) * 0.03, -0.222 + math.sin(q / 10 * T) * 0.062) for q in range(11)], 0.017, rope, 8)
        arms.append(a)
    grip = fist(K, arms[0], (-0.140, -0.215, -0.262), skin, -1, 1.02, (0.35, -0.5, 0))
    fist(K, arms[1], (0.140, -0.205, -0.258), skin, 1, 1.02, (0.35, 0.35, 0), empty=True)
    # The club: a whole root, bound twice, with iron studs.
    club = K.empty(grip, (0, -0.025, 0))
    club['weapon'] = 1
    B = [cut(limb((0, 0, -0.20), (0, 0, 0.20), 0.036, 0.048), 22, 1), cut(limb((0, 0, 0.18), (0.01, 0, 0.52), 0.060, 0.128), 34, 2), cut(egg((0.015, 0, 0.66), (0.152, 0.146, 0.185)), 40, 3), cut(egg((0, 0, -0.205), 0.055), 16, 4)]
    for i in range(8):
        t = i * 2.4
        z = 0.44 + 0.042 * i
        B.append(cut(egg((math.cos(t) * 0.125, math.sin(t) * 0.125, z), 0.046), 12, 5 + i))
    carve(K, club, B, wood, melt=0.022, step=0.009)
    for z, r in ((0.255, 0.078), (0.155, 0.056)):
        K.turned([(r - 0.012, z - 0.022), (r + 0.006, z - 0.018), (r + 0.010, z + 0.018), (r - 0.006, z + 0.024)], gold, club, seg=16)
    legs = []
    for s in (-1, 1):
        g = K.empty(K.root, (s * 0.135, 0, 0.30))
        carve(K, g, [cut(egg((s * 0.015, -0.01, -0.02), (0.128, 0.130, 0.120)), 30, 3)], cloth, step=0.008)
        carve(K, g, [cut(limb((s * 0.025, 0, -0.10), (s * 0.025, 0.005, -0.215), 0.074, 0.056), 24, 4)], wrap, step=0.008)
        for z, r in ((-0.115, 0.080), (-0.195, 0.066)):
            K.turned([(r - 0.010, z - 0.010), (r + 0.004, z), (r - 0.010, z + 0.010)], rope[1], g, (s * 0.025, 0, 0), seg=24)
        straw_shoe(K, g, (s * 0.030, -0.045, -0.255), straw, rope[0])
        g['swing'] = s > 0
        legs.append(g)
    return body, arms, legs


def np_max(a, b):
    import numpy as np
    return np.maximum(a, b)


# A curl of the mane, facing along `out`: a flat snail with its groove standing proud.
def curl(K, par, at, out, r, mat, line, s=1):
    h = K.empty(par, at)
    h.rotation_mode = 'QUATERNION'
    h.rotation_quaternion = Vector(out).to_track_quat('Z', 'Y')
    carve(K, h, [cut(egg((0, 0, 0), (r, r, r * 0.62)), 22, 3)], mat, step=0.010)
    q = []
    for i in range(26):
        t = i / 25
        a, k = s * t * T * 1.6, r * (0.86 - 0.72 * t)
        q.append((math.cos(a) * k, math.sin(a) * k, r * 0.60 * math.sqrt(max(0.02, 1 - (k / r) ** 2)) + r * 0.05))
    K.tube(q, r * 0.115, line, h)


# He is all teeth and flames, and his eyes say he would rather be home.
def haetae(K):
    hide, line = paint(K, 'hhide', '2fa08c', under='a8e6c8', shade='0c2c3a'), paint(K, 'hline', '4f8fd6', under='bfe0ff', shade='101c44')
    mane, cream = paint(K, 'hmane', '24488c', under='7fa8e0', shade='0c1236'), paint(K, 'hcream', 'f0dcaa', under='fff6d8', shade='6a4a2a', wear=0.3)
    flame, tusk = paint(K, 'hflame', 'e0522a', under='ffc07a', shade='4a0f10'), paint(K, 'tusk', 'fff0cc', wear=0.0, shade='7a5030', rough=0.45)
    gold, nose, maw = K.mat('gold', 'e0a93b', rough=0.32, metal=1.0, bump=(10, 0.2)), paint(K, 'hnose', '22242e', under='6a7084', shade='08080c', rough=0.4), K.mat('maw', '2c070b', rough=0.7)
    rope = [K.mat('hra', 'c8402c', rough=0.9, bump=(50, 0.6)), K.mat('hrb', 'e8b23a', rough=0.9, bump=(50, 0.6))]
    R = random.Random(3)
    body = K.empty(K.root, (0, 0, 0.22))
    B = [cut(egg((0, 0.00, 0.23), (0.225, 0.235, 0.235)), 40, 1), cut(egg((0, 0.37, 0.24), (0.205, 0.20, 0.21)), 36, 2), cut(limb((0, 0.02, 0.27), (0, 0.36, 0.28), 0.175, 0.165), 34, 3), cut(limb((0, -0.08, 0.32), (0, -0.22, 0.46), 0.17), 24, 4)]
    for s in (-1, 1):
        B += [cut(egg((s * 0.175, -0.05, 0.17), (0.095, 0.14, 0.17)), 24, 5), cut(egg((s * 0.165, 0.37, 0.15), (0.10, 0.16, 0.17)), 24, 6)]
    carve(K, body, B, hide, melt=0.04, step=0.010)
    carve(K, body, [cut(egg((0, -0.145, 0.19), (0.135, 0.125, 0.19)), 28, 3)], cream, step=0.009)
    for j in range(6):
        y = 0.08 + j * 0.082
        for i in range(5 if j % 2 else 4):
            a = (i - (2 if j % 2 else 1.5)) * 0.50
            c = Vector((math.sin(a) * 0.182, y, 0.275 + math.cos(a) * 0.172))
            n = Vector((math.sin(a), 0, math.cos(a)))
            lock(K, body, [c - n * 0.02, c + n * 0.045 + Vector((0, 0.03, 0)), c + n * 0.030 + Vector((0, 0.125, 0))], 0.046, line if (i + j) % 3 == 0 else hide, 5, 0.6)
    head = K.empty(body, (0, -0.27, 0.50))
    head['head'] = 1
    top = [cut(block((0, 0.03, 0.055), (0.44, 0.34, 0.30), soft=0.11), 42, 1), cut(block((0, -0.170, -0.020), (0.37, 0.22, 0.135), soft=0.055), 34, 2), cut(limb((-0.125, -0.13, 0.165), (0.125, -0.13, 0.165), 0.060), 24, 4)]
    for s in (-1, 1):
        top += [cut(egg((s * 0.105, -0.245, -0.025), (0.085, 0.065, 0.062)), 18, 5), cut(egg((s * 0.195, -0.06, -0.02), (0.075, 0.09, 0.08)), 18, 6), cut(limb((s * 0.18, 0.05, 0.16), (s * 0.275, 0.05, 0.245), 0.055, 0.022), 16, 7)]
    carve(K, head, top, hide, melt=0.028, step=0.008, minus=[egg((s * 0.115, -0.155, 0.110), (0.080, 0.075, 0.078)) for s in (-1, 1)], bite=0.010)
    K.ball((0, -0.12, -0.105), 0.16, maw, head, (1.05, 0.95, 0.52), seg=30)
    carve(K, head, [cut(egg((0, -0.215, -0.135), (0.085, 0.10, 0.024), (0.18, 0, 0)), 20, 2)], paint(K, 'tongue', 'c8505a', wear=0.1, shade='3a0a12', rough=0.5), step=0.006)
    carve(K, head, [cut(block((0, -0.115, -0.190), (0.325, 0.29, 0.072), (0.10, 0, 0), soft=0.034), 30, 3), cut(egg((0, -0.245, -0.215), (0.09, 0.05, 0.05)), 14, 5)], cream, melt=0.02, step=0.008)
    carve(K, head, [cut(egg((0, -0.295, 0.045), (0.088, 0.050, 0.050)), 22, 2), cut(egg((-0.052, -0.285, 0.030), (0.046, 0.040, 0.036)), 14, 3), cut(egg((0.052, -0.285, 0.030), (0.046, 0.040, 0.036)), 14, 4)], nose, melt=0.012, step=0.006, minus=[egg((s * 0.050, -0.325, 0.022), (0.018, 0.024, 0.013)) for s in (-1, 1)])
    for i in range(6):
        x = (i - 2.5) * 0.052
        carve(K, head, [cut(block((x, -0.262 + 1.2 * x * x, -0.096), (0.044, 0.030, 0.040), soft=0.008), 14, i)], tusk, step=0.005)
        carve(K, head, [cut(block((x * 0.92, -0.232 + 1.2 * x * x, -0.158), (0.040, 0.028, 0.036), soft=0.008), 14, i + 7)], tusk, step=0.005)
    for s in (-1, 1):
        lock(K, head, [(s * 0.158, -0.225, -0.070), (s * 0.172, -0.255, -0.120), (s * 0.158, -0.240, -0.195)], 0.030, tusk, 7, 0.9)
        lock(K, head, [(s * 0.118, -0.215, -0.165), (s * 0.128, -0.255, -0.120), (s * 0.120, -0.250, -0.070)], 0.022, tusk, 7, 0.9)
    stare(K, head, 0.115, -0.125, 0.110, 0.078, 'f0a020', hide, tilt=0.36, cover=0.10)
    for s in (-1, 1):
        for i, (a, l) in enumerate(((2.0, 0.13), (1.45, 0.17), (0.95, 0.20), (0.50, 0.19))):
            b = Vector((s * (0.040 + i * 0.058), -0.185 + 0.012 * i, 0.215 - 0.016 * i))
            lock(K, head, [b, b + Vector((s * math.cos(a) * l * 0.4, -0.05, math.sin(a) * l * 0.6)), b + Vector((s * (math.cos(a) * l + 0.02), 0.02, math.sin(a) * l + 0.03))], 0.036, flame, 5, 0.75)
        for i in range(3):
            lock(K, head, [(s * 0.19, -0.13, -0.10 - i * 0.035), (s * (0.27 + 0.01 * i), -0.16, -0.11 - i * 0.05), (s * (0.31 - 0.02 * i), -0.10, -0.08 - i * 0.075)], 0.028, flame, 5, 0.7)
    for ring, (n, rad, y, r, a0, span) in enumerate(((11, 0.285, 0.075, 0.082, -0.62, 1.40), (10, 0.225, 0.190, 0.090, -0.45, 1.29), (5, 0.12, 0.265, 0.088, 0.0, 1.0))):
        for i in range(n):
            a = a0 + i / (n - 1) * math.pi * span
            c = Vector((math.cos(a) * rad, y, 0.05 + math.sin(a) * rad * 0.95))
            curl(K, head, c, (math.cos(a) * 0.95, -0.30 + ring * 0.55, math.sin(a) * 0.95), r * R.uniform(0.92, 1.1), mane, line, 1 if i % 2 else -1)
    twist(K, body, [(math.sin(i / 20 * T) * 0.205, -0.135 - math.cos(i / 20 * T) * 0.150, 0.325 - 0.085 * math.cos(i / 20 * T)) for i in range(21)], 0.034, rope, 16)
    bell = K.empty(body, (0, -0.325, 0.165))
    carve(K, bell, [cut(egg((0, 0, 0), 0.075), 30, 2)], gold, step=0.006, minus=[block((0, -0.06, -0.025), (0.09, 0.06, 0.013), soft=0.004), egg((0, -0.075, -0.025), 0.016)], bite=0.003)
    for i in range(6):
        a, m = (i - 2.5) * 0.42, (flame, line, mane)[i % 3]
        lock(K, body, [(0, 0.50, 0.30), (math.sin(a) * 0.16, 0.66, 0.42), (math.sin(a) * 0.30, 0.58, 0.60 + math.cos(a) * 0.16)], 0.062, m, 5, 0.7)
    legs = []
    for y, back in ((-0.10, 0), (0.36, 1)):
        for s in (-1, 1):
            g = K.empty(K.root, (s * 0.185, y, 0.24))
            carve(K, g, [cut(limb((0, 0, 0.05), (0.005 * s, -0.005 + 0.03 * back, -0.125), 0.100, 0.072), 26, 3)], hide, step=0.009)
            paw = [cut(block((0.005 * s, -0.045, -0.185), (0.185, 0.21, 0.095), soft=0.04), 24, 4)] + [cut(egg((0.005 * s + (i - 1) * 0.062, -0.145, -0.190), (0.037, 0.050, 0.040)), 12, 5 + i) for i in range(3)]
            carve(K, g, paw, cream, melt=0.008, step=0.008)
            for i in range(3):
                lock(K, g, [(0.005 * s + (i - 1) * 0.062, -0.175, -0.185), (0.005 * s + (i - 1) * 0.064, -0.215, -0.190), (0.005 * s + (i - 1) * 0.066, -0.225, -0.222)], 0.017, nose, 5, 0.8)
            for i in range(2):
                lock(K, g, [(s * 0.05, 0.05, -0.02 - i * 0.06), (s * 0.08, 0.12, -0.01 - i * 0.06), (s * 0.08, 0.17, 0.05 - i * 0.06)], 0.034, flame, 5, 0.65)
            g['swing'] = back ^ (s > 0)
            legs.append(g)
    return body, [], legs


# The rice-cake shop never shuts: sleeves up, towel round the head, eyes half closed.
def rabbit(K):
    coat, pink = paint(K, 'rcoat', 'f4ead6', under='ffffff', shade='7a5f58', wear=0.2), paint(K, 'rpink', 'e88a84', under='ffd0c4', shade='6a2430', wear=0.2)
    skirt, jacket = paint(K, 'rskirt', 'c8343c', under='f79a80', shade='3c0a1c'), paint(K, 'rjacket', 'efc03e', under='fff0a8', shade='5c3208')
    white, blue = paint(K, 'rwhite', 'fbf4e4', under='ffffff', shade='7a6a70', wear=0.1), paint(K, 'rblue', '2c62b0', under='8ab8f0', shade='0c1640')
    wood, flour = paint(K, 'rwood', 'a5683a', under='e6b478', shade='34180a', grain=0.9, wear=0.8), paint(K, 'rflour', 'f8eedc', under='ffffff', shade='a08468', wear=0.0, grain=0.6)
    dark, green = paint(K, 'dhair', '3a1d1c', under='8a4a2c', shade='0c0608'), paint(K, 'rgreen', '3a8a5c', under='98dca8', shade='0c2c24')
    towel = [K.mat('rta', 'fbf4e4', rough=0.95, bump=(60, 0.4)), K.mat('rtb', '4f8fd6', rough=0.95, bump=(60, 0.4))]
    body = K.empty(K.root, (0, 0, 0.20))

    def pleat(p):
        a = math.atan2(p.x, -p.y) / T * 18
        k = 1 + 0.10 * (abs((a % 1) * 2 - 1) - 0.5) * min(1, max(0, (0.36 - p.z) / 0.30))
        return Vector((p.x * k, p.y * k, p.z))
    sk = K.turned([(0, 0.03), (0.27, 0.03), (0.300, 0.00), (0.310, 0.05), (0.265, 0.18), (0.205, 0.32), (0.17, 0.38), (0, 0.39)], skirt, body, seg=108, dent=pleat)
    for q in sk.data.polygons:
        q.use_smooth = False
    carve(K, body, [cut(block((0, -0.283, 0.170), (0.27, 0.036, 0.31), (-0.36, 0, 0), soft=0.012, taper=-0.14), 26, 3)], white, step=0.007)
    twist(K, body, [(math.sin(i / 20 * T) * 0.205, -math.cos(i / 20 * T) * 0.185, 0.325) for i in range(21)], 0.022, towel, 18)
    carve(K, body, [cut(block((0, 0, 0.40), (0.36, 0.28, 0.17), soft=0.07, taper=-0.06), 34, 2), cut(limb((-0.145, 0, 0.445), (0.145, 0, 0.445), 0.082), 26, 3), cut(limb((0, -0.01, 0.46), (0, -0.03, 0.56), 0.085), 16, 4)], jacket, melt=0.03, step=0.008)
    for s in (-1, 1):
        sash(K, [(s * 0.125, -0.085, 0.520), (s * 0.075, -0.150, 0.465), (0.0, -0.172, 0.405), (-s * 0.045, -0.170, 0.365)], 0.024, white, body)
    for x, z in ((0.05, 0.20), (0.10, 0.235)):
        sash(K, [(0.005, -0.185, 0.40), (x * 0.6, -0.225, 0.345), (x, -0.262, z)], 0.026, blue, body, up=(1, 0, 0.2))
    carve(K, body, [cut(egg((0.005, -0.190, 0.402), (0.036, 0.024, 0.028)), 14, 2)], blue, step=0.005)
    carve(K, body, [cut(egg((0, 0.29, 0.17), (0.09, 0.085, 0.085)), 20, 2)], coat, step=0.008)
    head = K.empty(body, (0, -0.03, 0.72))
    head['head'] = 1
    B = [cut(egg((0, 0.02, 0.045), (0.228, 0.210, 0.205)), 46, 1), cut(block((0, -0.02, -0.060), (0.40, 0.32, 0.19), soft=0.085), 40, 2), cut(limb((-0.12, -0.165, 0.085), (0.12, -0.165, 0.085), 0.042), 22, 3)]
    for s in (-1, 1):
        B += [cut(egg((s * 0.050, -0.195, -0.070), (0.062, 0.055, 0.050)), 18, 4)]
    carve(K, head, B, coat, melt=0.028, step=0.007, minus=[egg((s * 0.098, -0.200, 0.022), (0.056, 0.05, 0.052)) for s in (-1, 1)] + [block((0, -0.255, -0.088), (0.006, 0.06, 0.045), soft=0.002)], bite=0.008)
    carve(K, head, [cut(egg((0, -0.245, -0.030), (0.034, 0.026, 0.022)), 14, 2)], pink, step=0.004)
    for x in (-0.017, 0.017):
        carve(K, head, [cut(block((x, -0.218, -0.128), (0.031, 0.024, 0.052), soft=0.006), 12, 3)], flour, step=0.004)
    stare(K, head, 0.098, -0.170, 0.022, 0.052, 'c8443c', coat, tilt=0.20, cover=0.66)
    for s in (-1, 1):
        lock(K, head, [(s * 0.045, -0.222, 0.092), (s * 0.105, -0.236, 0.110), (s * 0.180, -0.180, 0.128)], 0.024, dark, 5, 0.7)
        carve(K, head, [cut(egg((s * 0.178, -0.148, -0.058), (0.042, 0.026, 0.028)), 12, 2)], pink, step=0.005)
        for i in range(2):
            lock(K, head, [(s * 0.17, -0.06, -0.06 - i * 0.05), (s * 0.235, -0.05, -0.09 - i * 0.05), (s * 0.260, -0.02, -0.14 - i * 0.05)], 0.034, coat, 5, 0.7)
    twist(K, head, [(math.sin(i / 22 * T) * 0.226, 0.015 - math.cos(i / 22 * T) * 0.212, 0.145 + 0.018 * math.cos(i / 22 * T)) for i in range(23)], 0.028, towel, 20)
    carve(K, head, [cut(egg((0.150, -0.150, 0.165), (0.040, 0.032, 0.036)), 14, 2)], white, step=0.005)
    for a in (0.35, -0.5):
        sash(K, [(0.150, -0.160, 0.165), (0.215, -0.185, 0.165 + a * 0.05), (0.275, -0.165, 0.165 + a * 0.16)], 0.028, white, head, up=(0, 0, 1))
    ears = []
    for s in (-1, 1):
        e = K.empty(head, (s * 0.092, 0.035, 0.185))
        e.rotation_euler = (0.10, s * 0.20, 0)
        nick = [egg((0.080, 0, 0.36), (0.034, 0.08, 0.030))] if s > 0 else []
        carve(K, e, [cut(egg((0, 0, 0.235), (0.080, 0.042, 0.275)), 34, 2), cut(limb((0, 0, 0), (0, 0, 0.10), 0.046, 0.060), 14, 3)], coat, step=0.007, minus=[egg((0, -0.050, 0.245), (0.044, 0.030, 0.20))] + nick, bite=0.006)
        carve(K, e, [cut(egg((0, -0.012, 0.245), (0.046, 0.020, 0.195)), 20, 4)], pink, step=0.006)
        ears.append(e)
    arms = []
    bands = [skirt, jacket, green, white, blue]
    for s in (-1, 1):
        a = K.empty(body, (0.185 * s, -0.01, 0.445))
        p0, p1, p2 = Vector((0, 0, 0)), Vector((s * 0.105, -0.02, -0.120)), Vector((s * 0.095, -0.185, -0.145))
        carve(K, a, [cut(egg(p0, 0.074), 18, 3)], jacket, step=0.008)
        for i, m in enumerate(bands):
            q, w = 0.076 + 0.005 * i, 0.034
            o = K.turned([(0, 0), (q - 0.006, 0), (q, 0.006), (q + 0.002, w - 0.006), (q - 0.004, w), (0, w)], m, a, p0.lerp(p1, 0.12 + i * 0.20), seg=15)
            o.rotation_mode, o.rotation_quaternion = 'QUATERNION', (p1 - p0).to_track_quat('Z', 'Y')
        carve(K, a, [cut(limb(p1, p2, 0.058, 0.050), 22, 4)], coat, step=0.007)
        K.turned([(0.052, -0.022), (0.082, -0.018), (0.086, 0.012), (0.060, 0.022)], white, a, p1.lerp(p2, 0.18), seg=16).rotation_euler = (1.45, 0, 0)
        arms.append(a)
    grip = fist(K, arms[0], (-0.095, -0.235, -0.150), coat, -1, 0.88, (0.3, -0.6, 0))
    fist(K, arms[1], (0.095, -0.235, -0.150), coat, 1, 0.88, (0.3, 0.4, 0), empty=True)
    # The pestle: thin where it is held, heavy and floury at both ends.
    pole = K.empty(grip, (0, -0.025, 0))
    pole['weapon'] = 1
    carve(K, pole, [cut(limb((0, 0, -0.30), (0, 0, 0.30), 0.040), 20, 1)] + [cut(block((0, 0, s * 0.42), (0.225, 0.225, 0.36), soft=0.075, taper=0.10 * s), 34, 4 + s) for s in (-1, 1)], wood, melt=0.05, step=0.010)
    for s in (-1, 1):
        carve(K, pole, [cut(block((0, 0, s * 0.560), (0.250, 0.250, 0.115), soft=0.055), 26, 8 + s)], flour, step=0.009)
        K.turned([(0.110, s * 0.32 - 0.016), (0.130, s * 0.32 - 0.012), (0.130, s * 0.32 + 0.012), (0.110, s * 0.32 + 0.016)], skirt, pole, seg=14)
    feet = []
    for s in (-1, 1):
        g = K.empty(K.root, (0.115 * s, 0, 0.13))
        carve(K, g, [cut(limb((0, 0.02, 0.05), (0, 0.0, -0.05), 0.065, 0.06), 16, 2), cut(block((0, -0.055, -0.078), (0.145, 0.28, 0.095), soft=0.042), 26, 3)] + [cut(egg((x, -0.175, -0.080), (0.032, 0.040, 0.036)), 10, 5) for x in (-0.042, 0, 0.042)], coat, melt=0.012, step=0.008)
        feet.append(g)
    return body, arms, feet, ears


# The youngest of the troupe, twelve feet of ribbon on his hat and a grin for the crowd.
def sangmo(K):
    skin, hair = paint(K, 'sskin', 'e6a878', under='ffdcb4', shade='6a2c20', wear=0.25), paint(K, 'dhair', '3a1d1c', under='8a4a2c', shade='0c0608')
    cloth, vest = paint(K, 'scloth', 'f2e8d2', under='ffffff', shade='6a5a58', wear=0.2), paint(K, 'svest', '25407e', under='7fa4dc', shade='0a1030')
    red, yellow, blue = paint(K, 'sred', 'd0382c', under='ffa07a', shade='400a10'), paint(K, 'syellow', 'f0b830', under='fff0a0', shade='5a3006'), paint(K, 'sblue', '3a86cc', under='a4d8ff', shade='0c2048')
    felt, gold = paint(K, 'sfelt', '2c2833', under='7a7086', shade='08060c', rough=0.85), K.mat('gold', 'e0a93b', rough=0.32, metal=1.0, bump=(10, 0.2))
    straw, rope, wrap = paint(K, 'dstraw', 'd3a955', under='f3d58c', shade='4a2f10', grain=0.9), K.mat('ra', 'd8b468', rough=0.9, bump=(50, 0.6)), paint(K, 'dwrap', 'c9b48c', under='efe0ba', shade='4a3220')
    drum, hide, paper = paint(K, 'sdrum', 'b8362a', under='f0a070', shade='380a0c'), paint(K, 'shide', 'f0dfb8', under='fff8e0', shade='7a5a34', wear=0.1), K.mat('spaper', 'fff6e2', rough=0.9, glow=0.10, bump=(30, 0.2))
    tusk = paint(K, 'tusk', 'fff0cc', wear=0.0, shade='7a5030', rough=0.45)
    body = K.empty(K.root, (0, 0, 0.32))
    trunk = [cut(egg((0, 0, 0.13), (0.175, 0.145, 0.16)), 36, 1), cut(limb((-0.150, 0, 0.305), (0.150, 0, 0.305), 0.095), 32, 2), cut(block((0, 0, 0.22), (0.33, 0.23, 0.20), soft=0.07), 30, 3)]
    carve(K, body, trunk, cloth, melt=0.04, step=0.008)
    carve(K, body, [cut(limb((0, 0, 0.36), (0, -0.02, 0.47), 0.070), 14, 4)], skin, step=0.008)
    big = [(lambda f: (lambda P: f(P) - 0.016, lo - 0.03, hi + 0.03))(f) for f, lo, hi in trunk]
    carve(K, body, big, vest, melt=0.04, step=0.008, minus=[block((0, -0.18, 0.20), (0.10, 0.30, 0.60), soft=0.01, taper=0.4), block((0, 0, 0.47), (0.24, 0.50, 0.18), soft=0.04), block((0, 0, -0.04), (1, 1, 0.20), soft=0.01), limb((-0.45, 0, 0.30), (-0.232, 0, 0.30), 0.105), limb((0.232, 0, 0.30), (0.45, 0, 0.30), 0.105)], bite=0.006)
    for s in (-1, 1):
        carve(K, body, [cut(egg((s * 0.080, 0.0, 0.025), (0.135, 0.145, 0.125)), 30, 6 + s)], cloth, step=0.008)
    K.turned([(0.165, 0.075), (0.186, 0.085), (0.186, 0.130), (0.168, 0.140)], blue, body, seg=26).scale = (1.03, 0.92, 1)
    for s, m in ((-1, red), (1, yellow)):
        sash(K, [(s * 0.135, -0.075, 0.395), (s * 0.120, -0.130, 0.320), (s * 0.02, -0.162, 0.235), (-s * 0.080, -0.165, 0.165), (-s * 0.140, -0.130, 0.115)], 0.034, m, body)
        sash(K, [(s * 0.135, -0.075, 0.395), (s * 0.130, 0.105, 0.340), (s * 0.02, 0.170, 0.235), (-s * 0.10, 0.165, 0.150), (-s * 0.140, 0.130, 0.105)], 0.034, m, body)
        for j in range(2):
            sash(K, [(-s * 0.120, 0.150, 0.120), (-s * (0.19 + 0.05 * j), 0.24, 0.05), (-s * (0.20 + 0.10 * j), 0.33, -0.08 + 0.05 * j)], 0.034, m, body, up=(0.3 * s, 0.2, 1))
        f = K.empty(body, (s * 0.165, -0.035, 0.400))
        carve(K, f, [cut(egg((math.cos(q / 6 * T) * 0.036, math.sin(q / 6 * T) * 0.034, 0.01 + 0.006 * (q % 2)), 0.032), 10, q) for q in range(6)], red if s < 0 else yellow, melt=0.004, step=0.005)
        carve(K, f, [cut(egg((0, 0, 0.032), 0.024), 10, 9)], yellow if s < 0 else red, step=0.005)
    head = K.empty(body, (0, -0.03, 0.60))
    head['head'] = 1
    skull = [cut(egg((0, 0.015, 0.045), (0.192, 0.185, 0.185)), 44, 1), cut(egg((0, -0.012, -0.045), (0.190, 0.168, 0.135)), 60, 2), cut(egg((0, -0.120, -0.140), (0.055, 0.045, 0.034)), 16, 3)]
    for s in (-1, 1):
        skull += [cut(egg((s * 0.118, -0.118, -0.040), (0.062, 0.052, 0.050)), 24, 5), cut(egg((s * 0.188, 0.005, 0.000), (0.026, 0.040, 0.054)), 12, 6)]
    smile = egg((0, -0.185, -0.040), (0.112, 0.09, 0.098))
    grin = (lambda P: np_max(smile[0](P), P[..., 2] - (-0.076 + 3.6 * P[..., 0] ** 2)), smile[1], smile[2])
    carve(K, head, skull, skin, melt=0.026, step=0.007, minus=[egg((s * 0.080, -0.180, 0.030), (0.058, 0.045, 0.060)) for s in (-1, 1)] + [grin], bite=0.008)
    carve(K, head, [cut(egg((0, -0.190, -0.018), (0.028, 0.030, 0.023)), 18, 2)], skin, melt=0.015, step=0.005)
    K.ball((0, -0.095, -0.080), 0.10, K.mat('maw', '2c070b', rough=0.7), head, (1.1, 0.62, 0.62), seg=28)
    carve(K, head, [cut(egg((0.005, -0.150, -0.118), (0.052, 0.036, 0.018)), 16, 2)], paint(K, 'tongue', 'c8505a', wear=0.1, shade='3a0a12', rough=0.5), step=0.005)
    for x in (-0.051, -0.017, 0.017, 0.051):
        carve(K, head, [cut(block((x, -0.172 + 1.8 * x * x, -0.083 + 3.4 * x * x), (0.033, 0.024, 0.024), soft=0.006), 12, 4)], tusk, step=0.004)
    stare(K, head, 0.080, -0.146, 0.030, 0.058, '6a3414', skin, tilt=0.10, cover=0.02)
    for s in (-1, 1):
        lock(K, head, [(s * 0.040, -0.195, 0.108), (s * 0.090, -0.215, 0.150), (s * 0.150, -0.155, 0.112)], 0.022, hair, 5, 0.7)
        carve(K, head, [cut(egg((s * 0.140, -0.142, -0.048), (0.034, 0.024, 0.024)), 14, 2)], paint(K, 'scheek', 'd8604a', under='f09a80', shade='6a1c18'), step=0.005)
        for i in range(3):
            lock(K, head, [(s * 0.165, -0.085 + i * 0.05, 0.12), (s * 0.205, -0.095 + i * 0.055, 0.04), (s * 0.185, -0.105 + i * 0.05, -0.05 - 0.02 * i)], 0.028, hair, 5, 0.6)
        K.tube([(s * 0.178, -0.045, 0.11), (s * 0.186, -0.075, -0.05), (s * 0.075, -0.145, -0.172)], 0.012, red, head)
    carve(K, head, [cut(egg((0, 0.045, 0.050), (0.200, 0.178, 0.185)), 36, 7)], hair, step=0.008, minus=[block((0, -0.19, 0.0), (0.6, 0.30, 0.6), soft=0.02)])
    for i in range(5):
        carve(K, head, [cut(egg((0.012 * (-1) ** i, 0.215 + i * 0.022, -0.02 - i * 0.075), (0.050 - i * 0.003, 0.042, 0.052)), 12, i)], hair, step=0.007)
    sash(K, [(0, 0.30, -0.36), (0.05, 0.35, -0.44), (0.02, 0.38, -0.54)], 0.036, red, head, up=(1, 0, 0))
    hat = K.empty(head, (0, 0.02, 0.150))
    hat.rotation_euler = (-0.13, 0.08, 0)
    K.turned([(0, 0.200), (0.085, 0.192), (0.140, 0.150), (0.168, 0.05), (0.182, 0.012), (0.290, -0.018), (0.325, -0.040), (0.326, -0.058), (0.27, -0.044), (0.16, -0.020)], felt, hat, seg=22)
    K.turned([(0.166, 0.020), (0.182, 0.020), (0.176, 0.064), (0.160, 0.068)], red, hat, seg=22)
    for i in range(4):
        a = i / 4 * T + 0.785
        carve(K, hat, [cut(egg((math.sin(a) * 0.180, -math.cos(a) * 0.180, 0.045), 0.030), 16, i)], gold, step=0.005)
    lock(K, hat, [(-0.13, 0.03, 0.10), (-0.22, 0.05, 0.22), (-0.31, 0.10, 0.24)], 0.045, yellow, 5, 0.4)
    lock(K, hat, [(-0.13, 0.06, 0.09), (-0.24, 0.10, 0.15), (-0.32, 0.16, 0.13)], 0.040, red, 5, 0.4)
    carve(K, hat, [cut(egg((0, 0, 0.205), 0.036), 16, 3)], gold, step=0.005)
    K.tube([(0, 0, 0.21), (0.02, 0.02, 0.28), (0.12, 0.06, 0.34)], 0.013, red, hat)
    tail = K.empty(hat)
    tail['ribbon'] = 1
    sash(K, [(0.12, 0.06, 0.34), (0.30, 0.02, 0.43), (0.42, -0.14, 0.37), (0.34, -0.32, 0.30), (0.10, -0.36, 0.37), (-0.16, -0.26, 0.47), (-0.34, 0.0, 0.49), (-0.44, 0.22, 0.39)], 0.042, paper, tail, up=(0, 0, 1))
    arms = []
    for s in (-1, 1):
        a = K.empty(body, (0.195 * s, 0, 0.300))
        carve(K, a, [cut(limb((0, 0, 0), (s * 0.085, -0.01, -0.130), 0.070, 0.066), 22, 3), cut(limb((s * 0.085, -0.01, -0.130), (s * 0.095, -0.165, -0.165), 0.072, 0.060), 24, 4)], cloth, melt=0.015, step=0.008)
        K.turned([(0.045, -0.026), (0.070, -0.020), (0.070, 0.020), (0.045, 0.026)], (red, None, blue)[s + 1], a, (s * 0.095, -0.165, -0.165), seg=16).rotation_euler = (1.35, 0, 0)
        arms.append(a)
    left, right = fist(K, arms[0], (-0.095, -0.225, -0.175), skin, -1, 0.80, (0.4, -0.5, 0)), fist(K, arms[1], (0.095, -0.225, -0.175), skin, 1, 0.80, (0.2, 0.2, 0))
    carve(K, left, [cut(limb((0, -0.025, -0.12), (0, -0.025, 0.28), 0.018), 12, 2), cut(egg((0, -0.025, 0.29), 0.034), 14, 3)], paint(K, 'dwood', '7a4526', under='c98a52', shade='200e08', grain=0.9, wear=0.9), step=0.006)
    # The hand drum, three swirls painted on its skin.
    d = K.empty(right, (0, -0.025, 0.275))
    d['weapon'] = 1
    d.rotation_euler = (1.42, 0, 0.15)
    K.turned([(0, -0.045), (0.165, -0.045), (0.182, -0.030), (0.182, 0.030), (0.165, 0.045), (0, 0.045)], drum, d, seg=24)
    K.turned([(0, 0.049), (0.158, 0.049), (0.158, 0.040)], hide, d, seg=24)
    for i in range(12):
        a = i / 12 * T
        K.ball((math.cos(a) * 0.172, math.sin(a) * 0.172, 0.036), 0.012, gold, d, seg=8)
    for k, m in enumerate((red, yellow, blue)):
        v, f = [], []
        for j in range(13):
            r = j / 12 * 0.105
            for i in range(9):
                a = (k + i / 8) / 3 * T + 1.9 * (r / 0.105) ** 1.3
                v.append((math.cos(a) * r, math.sin(a) * r, 0.053))
                if i and j:
                    b = len(v)
                    f.append((b - 11, b - 10, b - 1, b - 2))
        K.mesh(v, f, m, d)
    K.tube([(0, -0.16, 0), (0, -0.36, 0)], 0.018, rope, d)
    legs = []
    for s in (-1, 1):
        g = K.empty(K.root, (s * 0.105, 0, 0.32))
        carve(K, g, [cut(egg((s * 0.008, -0.01, -0.035), (0.105, 0.110, 0.115)), 26, 3)], cloth, step=0.008)
        carve(K, g, [cut(limb((s * 0.015, 0, -0.11), (s * 0.015, 0.005, -0.235), 0.062, 0.048), 22, 4)], wrap, step=0.008)
        for z, r, m in ((-0.125, 0.068, blue), (-0.215, 0.056, blue)):
            K.turned([(r - 0.010, z - 0.012), (r + 0.004, z), (r - 0.010, z + 0.012)], m, g, (s * 0.015, 0, 0), seg=20)
        straw_shoe(K, g, (s * 0.018, -0.040, -0.275), straw, rope, 0.86)
        g['swing'] = s > 0
        legs.append(g)
    return body, arms, legs


# What each hand holds, however deep it hangs.
def held(arm):
    out = []
    for c in arm.children:
        out += ([(c, w) for w in c.children if w.get('weapon')])
    return out


# The camera looks down at fifty degrees: chins up, or all it sees is hats.
def chin_up(parts, by=0.36):
    for c in parts[0].children:
        if c.get('head'):
            c.rotation_euler.x = -by


# pose() walks them; the jump, the slide and the blow are their own. Angles are about x, y, z of each limb.
def act(parts, name, kind, t=0.0):
    body, arms, legs, *_ = parts
    pose(parts, 'jump' if kind == 'smash' else kind, t)
    for a in arms:
        for g, w in held(a):
            if 'rest' not in g:
                g['rest'] = tuple(g.rotation_euler)
            g.rotation_euler = g['rest']
    grip = held(arms[0])[0][0] if arms and held(arms[0]) else None
    z = body['z']

    def limbs(which, *angles):
        for g, r in zip(which, angles):
            g.rotation_euler = r
    if kind == 'run' and grip:
        k = 0.45 * math.sin(t * T)
        arms[0].rotation_euler = {'dokkaebi': (-0.95 + 0.3 * k, 0.15, 0.1), 'rabbit': (-0.55 + 0.3 * k, 0.1, 0.1)}.get(name, (k, 0, 0))
    if name == 'dokkaebi':
        if kind == 'jump':
            body.rotation_euler = (0.20, 0, 0)
            limbs(arms, (-2.35, 0.10, 0.25), (-0.9, -0.5, 0))
            grip.rotation_euler = (1.75, -0.15, 0)
            limbs(legs, (-1.0, 0, 0), (0.8, 0, 0))
        elif kind == 'slide':
            body.rotation_euler = (-0.45, 0.10, 0)
            limbs(arms, (0.75, 0.35, 0), (-1.1, -0.4, 0))
        elif kind == 'smash':
            body.location.z, body.rotation_euler, body.scale = z - 0.09, (-0.55, 0, 0.1), (1.05, 1.05, 0.94)
            limbs(arms, (-0.55, 0.45, 0.35), (-0.7, -0.45, -0.2))
            grip.rotation_euler = (1.95, -0.10, 0)
            limbs(legs, (-0.7, 0, 0.25), (0.45, 0, -0.25))
    elif name == 'rabbit':
        if kind == 'jump':
            body.rotation_euler = (0.12, 0, 0)
            limbs(arms, (-2.45, -0.10, 0.30), (-2.45, 0.10, -0.30))
            grip.rotation_euler = (0.9, -1.45, 0)
            limbs(legs, (0.75, 0, 0), (0.45, 0, 0))
        elif kind == 'slide':
            limbs(arms, (0.5, 0.35, 0), (0.5, -0.35, 0))
        elif kind == 'smash':
            body.location.z, body.rotation_euler = z - 0.05, (-0.5, 0, 0)
            limbs(arms, (-0.75, 0.40, 0.30), (-0.75, -0.40, -0.30))
            grip.rotation_euler = (1.35, -0.25, 0)
    elif name == 'sangmo':
        if kind == 'jump':
            body.rotation_euler = (0.05, 0.22, 0)
            limbs(arms, (-1.6, 0.9, 0), (-1.9, -0.6, 0))
            limbs(legs, (-1.15, 0.25, 0), (0.7, -0.3, 0))
        elif kind == 'slide':
            limbs(arms, (-0.8, 0.9, 0), (-1.4, -0.9, 0))
        elif kind == 'smash':
            body.location.z, body.rotation_euler = z - 0.07, (-0.25, -0.25, 0.3)
            limbs(arms, (-1.2, 1.1, 0), (-1.2, -1.1, 0))
            limbs(legs, (-0.5, 0.35, 0), (0.4, -0.35, 0))
    elif name == 'haetae':
        if kind == 'jump':
            body.rotation_euler = (0.22, 0, 0)
            limbs(legs, (-1.05, 0, 0), (-0.85, 0, 0), (1.0, 0, 0), (0.8, 0, 0))
        elif kind == 'slide':
            body.rotation_euler, body.location.z = (-0.10, 0, 0), z - 0.10
            limbs(legs, (-1.2, 0.15, 0), (-1.2, -0.15, 0), (1.2, 0, 0), (1.2, 0, 0))
        elif kind == 'smash':
            body.rotation_euler, body.location.z = (-0.22, 0, 0), z - 0.06
            limbs(legs, (-0.45, 0.3, 0), (-0.45, -0.3, 0), (0.3, 0.2, 0), (0.3, -0.2, 0))
    elif name in ('fox', 'reaper'):
        from guests import move
        move(parts, name, kind, t)


CAST = {'dokkaebi': dokkaebi, 'haetae': haetae, 'rabbit': rabbit, 'sangmo': sangmo}
