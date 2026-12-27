"""What comes out on a full moon. Pale or pitch dark, and every one of them has a red light in it somewhere."""
import math
import random

from mathutils import Vector

from whittle import block, carve, cut, egg, limb, lock, paint

EYE = 'ff1c0c'


def glow(K, name='eye', colour=EYE, power=1.1):
    return K.mat(name, colour, rough=0.5, glow=power)


# The camera looks down at fifty degrees: a head leans back to show its face.
def lean(K, par, at, back):
    g = K.empty(par, at)
    g.rotation_euler = (-back, 0, 0)
    return g


# Long wet hair: strands from a crown point falling over a ball. `part` leaves a gap for an eye.
def hair(K, par, at, r, length, count, mat, seed=1, part=0.0, thick=0.024, front=True):
    rnd = random.Random(seed)
    for i in range(count):
        a = i / count * math.tau + rnd.uniform(-0.1, 0.1)
        x, y = math.sin(a), -math.cos(a)
        if y < -0.45 and (not front or abs(x - part) < 0.16):
            continue
        l = length * rnd.uniform(0.72, 1.1)
        K.tube([(at[0], at[1], at[2] + r * 1.02), (at[0] + x * r * 0.8, at[1] + y * r * 0.8, at[2] + r * 0.72), (at[0] + x * r * 1.12, at[1] + y * r * 1.1, at[2] + r * 0.1), (at[0] + x * r * 1.1, at[1] + y * r * 1.06, at[2] - l * 0.5), (at[0] + x * r * 1.2, at[1] + y * r * 1.12, at[2] - l)], thick, mat, par, 0.006)
    K.ball(at, r * 1.03, mat, par, (1, 1, 1), seg=36).location = (at[0], at[1] + r * 0.12, at[2] + r * 0.06)


# A gown that ends in rags instead of feet.
def gown(K, par, mat, wide, tall, z=0.0, rag=0.10, n=9, seed=0):
    return K.turned([(wide * 0.92, z - 0.02), (wide, z + 0.03), (wide * 0.86, z + tall * 0.3), (wide * 0.62, z + tall * 0.66), (wide * 0.40, z + tall * 0.92), (0, z + tall)], mat, par, seg=90,
                    dent=lambda p: Vector((p.x * (1 + 0.08 * math.sin(math.atan2(p.x, p.y) * n + seed)), p.y * (1 + 0.08 * math.sin(math.atan2(p.x, p.y) * n + seed)), p.z + rag * max(0, 1 - (p.z - z) / (tall * 0.4)) * math.sin(math.atan2(p.x, p.y) * n * 0.5 + seed) ** 2)))


# Three of the crowd with three outlines, whittled like the heroes but bleached: a cracked egg, a topknot in blue, black hair over white.
def crowd(K, look=0):
    red, pit = glow(K), K.mat('pit', '0a0a10', rough=1.0)
    if look == 0:  # the egg ghost: no face, no limbs, only something looking out through a crack
        shell = paint(K, 'shell', 'efe6d0', under='ffffff', shade='5c6478', wear=0.2)
        body = K.empty(K.root, (0, 0, 0.03))
        tilt = lean(K, body, (0, 0.13, 0.02), 0.52)
        plain, lo, hi = egg((0, 0, 0.345), (0.240, 0.240, 0.350))
        pointed = (lambda P: plain(P * [1, 1, 1] + (P * [1, 1, 0]) * (0.75 * (P[..., 2:3] - 0.26)).clip(-0.10, 0.4)), lo - [0.03, 0.03, 0], hi + [0.03, 0.03, 0])
        # Broken open across the front: five teeth of shell above, four below, two coals in the dark.
        bite = [block((0, -0.24, 0.350), (0.40, 0.20, 0.050), soft=0.01)] + [block((-0.165 + i * 0.066, -0.24, 0.350 + (0.038 if i % 2 else -0.030)), (0.052, 0.22, 0.052), (0, math.pi / 4, 0), soft=0.004) for i in range(6)]
        carve(K, tilt, [cut(pointed, 70, 3)], shell, step=0.010, minus=bite, bite=0.003)
        K.ball((0, 0.01, 0.35), 0.215, pit, tilt, (1, 1, 0.7), seg=24)
        for x in (-0.085, 0.078):
            K.ball((x, -0.188, 0.352), 0.047, red, tilt, (1.0, 0.7, 0.92), seg=14)
        for x, z, q in ((-0.195, 0.40, 0.5), (0.190, 0.395, -0.6), (0.04, 0.415, 0.3)):
            r = lambda x, z: -math.sqrt(max(0.001, (0.240 * math.sqrt(max(0.01, 1 - ((z - 0.345) / 0.350) ** 2)) / (1 + 0.75 * max(-0.13, z - 0.26))) ** 2 - x * x)) - 0.002
            pts = [(x, z), (x + 0.028 * q, z + 0.045), (x - 0.020 * q, z + 0.085), (x + 0.030 * q, z + 0.125)]
            K.tube([(u, r(u, w), w) for u, w in pts], 0.0095, pit, tilt, 0.003)
        # The crack runs right round, so it is a hatching egg from behind as well.
        seam = []
        for i in range(17):
            a, z = 0.62 + i / 16 * (math.tau - 1.24), 0.36 + (0.045 if i % 2 else -0.035)
            q = 0.240 * math.sqrt(1 - ((z - 0.345) / 0.350) ** 2) / (1 + 0.75 * (z - 0.26)) + 0.001
            seam.append((math.sin(a) * q, -math.cos(a) * q, z))
        K.tube(seam, 0.013, pit, tilt, 0.013)
        for i in (4, 8, 12):
            x, y, z = seam[i]
            K.tube([(x, y, z), (x * 0.99, y * 0.99, z + 0.07), (x * 0.86 + 0.02, y * 0.86, z + 0.13), (x * 0.70 - 0.01, y * 0.70, z + 0.20)], 0.010, pit, tilt, 0.003)
        return body, [], []
    black = paint(K, 'fhair', '1a1722', under='5a5474', shade='040308')
    skin = paint(K, 'fskin', 'c4d6d2', under='f4fffa', shade='3c4c60', wear=0.2)
    body = K.empty(K.root, (0, 0, 0.04))
    if look == 1:  # the bachelor ghost: topknot, blue robe
        robe, sash = paint(K, 'frobe', '5a80ba', under='b8d4f4', shade='18244c'), paint(K, 'fsash', '24345c', under='6a84b8', shade='080c20')
        wide, tall, top = 0.24, 0.44, 0.60
    else:  # the maiden ghost: white mourning dress, hair to the waist
        robe, sash = paint(K, 'frobe', 'ece8e0', under='ffffff', shade='56607c', wear=0.2), paint(K, 'fsash', '8a2430', under='e08070', shade='2c0810')
        wide, tall, top = 0.23, 0.50, 0.66
    # The gown: a cut cone, its hem torn into tongues that drag behind.
    carve(K, body, [cut(limb((0, 0.01, 0.16), (0, 0, tall - 0.04), wide * 0.80, 0.125), 26, 3)], robe, step=0.011)
    for i in range(10):
        a = i / 10 * math.tau
        c, d = math.sin(a), math.cos(a)
        lock(K, body, [(c * wide * 0.62, d * wide * 0.62, 0.20), (c * wide * 0.98, d * wide * 0.98, 0.09), (c * wide * (1.06 + 0.14 * (i % 2)), d * wide * (1.06 + 0.14 * (i % 2)) + 0.05, -0.03)], 0.088, robe, 5, 0.55)
    K.turned([(0.150, tall - 0.20), (0.172, tall - 0.19), (0.166, tall - 0.14), (0.144, tall - 0.13)], sash, body, seg=14)
    head = lean(K, body, (0, 0, top), 0.42 if look == 1 else 0.36)
    carve(K, head, [cut(egg((0, 0, 0.01), (0.180, 0.170, 0.175)), 28, 2), cut(egg((0, -0.03, -0.09), (0.125, 0.115, 0.095)), 18, 3)], skin, melt=0.03, step=0.010, minus=[egg((s * 0.074, -0.165, 0.005), (0.048, 0.055, 0.056)) for s in (-1, 1)] + [egg((0.004, -0.150, -0.100), (0.036, 0.05, 0.052))], bite=0.006)
    K.ball((0, -0.06, -0.02), 0.115, pit, head, (1.05, 0.72, 1.1), seg=20)
    for s in (-1, 1):
        K.ball((s * 0.074, -0.150, 0.004), 0.030, red, head, (1.1, 0.6, 1), seg=12)
    if look == 1:
        carve(K, head, [cut(egg((0, 0.045, 0.055), (0.188, 0.165, 0.165)), 24, 4), cut(limb((0, 0.03, 0.20), (0.01, 0.02, 0.31), 0.045, 0.060), 14, 5)], black, step=0.010, minus=[block((0, -0.19, -0.02), (0.6, 0.24, 0.30), soft=0.02)])
        for x in (-0.16, 0.15, 0.09):
            lock(K, head, [(x * 0.8, -0.115, 0.15), (x * 1.1, -0.185, 0.05), (x * 1.2, -0.150, -0.10)], 0.026, black, 5, 0.6)
    else:
        carve(K, head, [cut(egg((0, 0.040, 0.050), (0.192, 0.175, 0.172)), 24, 4)], black, step=0.010, minus=[block((0, -0.20, -0.04), (0.6, 0.22, 0.30), soft=0.02)])
        for i in range(15):
            a = (i / 14 - 0.5) * 5.1
            c, d = math.sin(a), math.cos(a)
            lock(K, head, [(c * 0.10, 0.02 + d * 0.10, 0.19), (c * 0.235, 0.02 + d * 0.225, 0.03), (c * (0.215 + 0.03 * (i % 2)), 0.03 + d * 0.23, -0.27 - 0.09 * (i % 3) * 0.5)], 0.058, black, 5, 0.45)
        lock(K, head, [(-0.03, -0.10, 0.20), (-0.10, -0.205, 0.08), (-0.085, -0.185, -0.17)], 0.050, black, 5, 0.45)
    arms = []
    for s in (-1, 1):
        a = K.empty(body, (0.125 * s, -0.04, tall - 0.08))
        carve(K, a, [cut(limb((0, 0, 0), (0.05 * s, -0.20, 0.015), 0.058, 0.085), 18, 3)], robe, step=0.011)
        for i in (-1, 0, 1):
            lock(K, a, [(0.05 * s + i * 0.028, -0.25, 0.02), (0.05 * s + i * 0.036, -0.315, 0.035), (0.05 * s + i * 0.040, -0.345, -0.030)], 0.022, skin, 5, 0.8)
        arms.append(a)
    return body, arms, []


# It charges with its whole head.
def brute(K, look=0):
    hide, dark = paint(K, 'bhide', '7a4e9a', under='d4a8ec', shade='1e1038', grain=0.8), paint(K, 'bdark', '2c1c44', under='7a5aa8', shade='0a0414')
    bone, red, maw = paint(K, 'bbone', 'f2e4c0', under='ffffff', shade='6a4028', wear=0.1), glow(K), K.mat('pit', '14060c', rough=0.9)
    rnd = random.Random(4)
    body = K.empty(K.root, (0, 0, 0.18))
    face = lean(K, body, (0, 0.05, 0.40), 0.50)
    B = [cut(egg((0, 0.05, 0.03), (0.44, 0.38, 0.38)), 48, 1), cut(limb((-0.27, -0.27, 0.10), (0.27, -0.27, 0.10), 0.105), 24, 2), cut(block((0, -0.13, -0.22), (0.72, 0.46, 0.24), soft=0.09), 30, 3), cut(egg((0, -0.375, 0.02), (0.10, 0.09, 0.075)), 16, 4)]
    carve(K, face, B, hide, melt=0.05, step=0.014, minus=[egg((s * 0.150, -0.375, 0.035), (0.090, 0.08, 0.055), (0, s * 0.35, 0)) for s in (-1, 1)] + [egg((0, -0.37, -0.165), (0.285, 0.16, 0.115))], bite=0.012)
    K.ball((0, -0.20, -0.14), 0.27, maw, face, (1.0, 0.62, 0.52), seg=30)
    for s in (-1, 1):
        K.ball((s * 0.150, -0.335, 0.030), 0.050, red, face, (1.35, 0.6, 0.8), seg=18)
        lock(K, face, [(s * 0.225, -0.335, -0.245), (s * 0.275, -0.425, -0.14), (s * 0.245, -0.420, 0.02)], 0.046, bone, 7, 0.9)
        for i in range(3):
            b = Vector((s * (0.08 + i * 0.10), -0.36 + 0.03 * i, 0.155 + 0.02 * i))
            lock(K, face, [b, b + Vector((s * 0.05, -0.05, 0.07)), b + Vector((s * 0.16, 0.02, 0.13 + 0.03 * i))], 0.045, dark, 5, 0.7)
    for i in range(7):
        x = (i - 3) * 0.072
        for q in (-1, 1):
            lock(K, face, [(x, -0.355 + abs(x) * 0.34, -0.165 + q * 0.100), (x, -0.385 + abs(x) * 0.34, -0.165 + q * 0.06), (x, -0.375 + abs(x) * 0.34, -0.165 + q * 0.012)], 0.034, bone, 5, 0.8)
    for j, (n, rad, y, l) in enumerate(((13, 0.37, 0.02, 0.24), (12, 0.34, 0.16, 0.28), (9, 0.22, 0.29, 0.28))):
        for i in range(n):
            a = -0.35 + i / (n - 1) * (math.pi + 0.7)
            c, d, k = math.cos(a), math.sin(a), l * rnd.uniform(0.8, 1.2)
            b = Vector((c * rad * 1.10, y, 0.03 + d * rad))
            lock(K, face, [b * 0.85, b + Vector((c * k * 0.6, k * 0.35, d * k * 0.6)), b + Vector((c * k * 0.85, k * 1.0, d * k * 0.8))], 0.070, dark, 5, 0.6)
    arms, legs = [], []
    for s in (-1, 1):
        a = K.empty(body, (0.42 * s, 0, 0.36))
        carve(K, a, [cut(limb((0, 0, 0), (0.12 * s, -0.08, -0.16), 0.115, 0.105), 20, 2), cut(block((0.11 * s, -0.17, -0.30), (0.27, 0.28, 0.24), soft=0.07), 24, 3)], hide, melt=0.03, step=0.013)
        for i in (-1, 0, 1):
            lock(K, a, [(0.11 * s + i * 0.08, -0.29, -0.30), (0.11 * s + i * 0.088, -0.38, -0.31), (0.11 * s + i * 0.09, -0.40, -0.40)], 0.038, bone, 5, 0.8)
        arms.append(a)
        g = K.empty(K.root, (0.2 * s, 0.02, 0.14))
        carve(K, g, [cut(block((0, -0.05, -0.02), (0.25, 0.33, 0.21), soft=0.07), 22, 4)], hide, step=0.013)
        legs.append(g)
    return body, arms, legs


# Pulled out of a well, and still full of it. It spits.
def drowned(K, look=0):
    skin, weed = paint(K, 'wskin', '58a8a0', under='c4f0e0', shade='0c2c40'), paint(K, 'wweed', '12383a', under='4a8a78', shade='020c12', rough=0.5)
    water, red, pit = paint(K, 'wwater', '4fb4cc', under='e0fbff', shade='0c4468', wear=0.4, rough=0.35), glow(K), K.mat('pit', '041014', rough=0.6)
    body = K.empty(K.root, (0, 0, 0.03))
    for i in range(9):  # the puddle it brings along, cut like a wave on a painted beam
        a = i / 9 * math.tau
        c, d = math.sin(a), math.cos(a)
        lock(K, body, [(c * 0.10, d * 0.10, 0.03), (c * 0.30, d * 0.27, 0.02), (c * 0.33 + 0.07 * d, d * 0.30 - 0.07 * c, 0.09)], 0.080, water, 5, 0.5)
    carve(K, body, [cut(limb((0, 0, 0.08), (0, 0, 0.42), 0.185, 0.120), 24, 3)], skin, step=0.011)
    head = lean(K, body, (0, 0, 0.60), 0.42)
    carve(K, head, [cut(egg((0, 0, 0.02), (0.200, 0.185, 0.180)), 30, 2), cut(egg((0, -0.03, -0.085), (0.155, 0.140, 0.095)), 20, 3)], skin, melt=0.03, step=0.010, minus=[egg((s * 0.088, -0.180, 0.030), (0.054, 0.06, 0.054)) for s in (-1, 1)] + [egg((0, -0.175, -0.085), (0.066, 0.07, 0.050))], bite=0.006)
    K.ball((0, -0.07, -0.01), 0.125, pit, head, (1.05, 0.72, 1.0), seg=20)
    for s in (-1, 1):
        K.ball((s * 0.088, -0.165, 0.030), 0.033, red, head, (1.1, 0.6, 1), seg=12)
    lock(K, head, [(0, -0.13, -0.09), (0.0, -0.25, -0.08), (0.015, -0.24, -0.22)], 0.044, water, 6, 0.8)
    for i in range(17):
        a = (i / 16 - 0.5) * 4.7
        c, d = math.sin(a), math.cos(a)
        lock(K, head, [(c * 0.08, 0.02 + d * 0.08, 0.20), (c * 0.240, 0.02 + d * 0.225, 0.04), (c * (0.235 + 0.04 * (i % 2)), 0.03 + d * 0.24, -0.32 - 0.05 * (i % 3))], 0.055, weed, 5, 0.45)
    for s in (-1, 1):
        carve(K, body, [cut(limb((0.13 * s, -0.02, 0.38), (0.25 * s, -0.08, 0.27), 0.052, 0.046), 14, 2), cut(limb((0.25 * s, -0.08, 0.27), (0.23 * s, -0.24, 0.38), 0.046, 0.040), 14, 3)], skin, melt=0.01, step=0.010)
        for i in (-1, 0, 1):
            lock(K, body, [(0.23 * s + i * 0.026, -0.25, 0.39), (0.23 * s + i * 0.050, -0.29, 0.46), (0.23 * s + i * 0.058, -0.32, 0.47)], 0.020, skin, 5, 0.8)
    return body, [], []


# A cold flame that has learned to follow people.
def wisp(K, look=0):
    out, core = K.mat('out', '8f3cf0', rough=0.4, glow=1.0), K.mat('core', 'f0c8ff', rough=0.4, glow=1.4)
    pit = K.mat('pit', '12061e', rough=1.0)
    body = K.empty(K.root, (0, 0, 0.32))
    lick = lambda p: Vector((p.x + 0.10 * max(0, p.z) ** 1.4 * math.sin(p.z * 9), p.y, p.z))
    body.scale = (1.35, 1.35, 1.35)
    tail = K.empty(body)
    K.turned([(0, -0.13), (0.09, -0.115), (0.145, -0.03), (0.135, 0.07), (0.09, 0.18), (0.045, 0.29), (0, 0.38)], out, tail, seg=36, dent=lick)
    K.turned([(0, -0.10), (0.06, -0.085), (0.095, -0.02), (0.08, 0.05), (0.04, 0.12), (0, 0.17)], core, body, (0, -0.07, 0.03), seg=30).rotation_euler = (-0.6, 0, 0)
    for s in (-1, 1):
        K.ball((0.044 * s, -0.135, 0.075), 0.026, pit, body, (1, 0.7, 1.5), seg=12)
    return body, [tail], []


# The more you look at it the bigger it gets.
def gloom(K, look=0):
    fur, core = K.mat('fur', '1d1b2c', rough=0.9, sheen=0.7, spots=('34304e', 3.0, 0.5, 0.7)), K.mat('core', '0a0a12', rough=1.0)
    white, red, pit = K.mat('white', 'ffe9a8', rough=0.4, glow=0.9), glow(K, power=0.9), K.mat('pit', '2a0410', rough=0.8)
    body = K.empty(K.root, (0, 0, 0.42))
    face = lean(K, body, (0, 0, 0), 0.62)
    K.ball((0, 0, 0), 0.46, core, face, (1.12, 1.0, 0.98), lump=0.06)
    K.fur((0, 0, 0), 0.45, fur, 9000, 0.17, face, (1.12, 1.0, 0.98), seed=3, thick=0.012, keep=lambda n: not (n.y < -0.62 and abs(n.z) < 0.56 and abs(n.x) < 0.62))
    for s in (-1, 1):
        K.ball((s * 0.18, -0.46, 0.13), 0.125, white, face, (1, 0.5, 1.12), seg=28)
        K.ball((s * 0.165, -0.525, 0.12), 0.044, pit, face, (1, 0.5, 1.2), seg=16)
    K.ball((0, -0.47, -0.14), 0.22, red, face, (1.2, 0.32, 0.42), seg=30)
    for i in range(8):
        x = (i - 3.5) * 0.062
        for q in (-1, 1):
            K.turned([(0, 0), (0.028, 0.0), (0, 0.080)], core, face, (x, -0.548 + abs(x) * 0.26, -0.14 + q * (0.094 - abs(x) * 0.13)), seg=10).rotation_euler = (0 if q < 0 else math.pi, 0, 0)
    arms, legs = [], []
    for s in (-1, 1):
        a = K.empty(body, (0.47 * s, -0.05, -0.02))
        K.fur((0.08 * s, -0.08, -0.06), 0.10, fur, 900, 0.10, a, (1, 1.2, 1), seed=12 + s, thick=0.010)
        for i in (-1, 0, 1):
            K.tube([(0.08 * s + i * 0.05, -0.18, -0.10), (0.08 * s + i * 0.06, -0.29, -0.13)], 0.022, core, a, 0.005)
        arms.append(a)
        g = K.empty(K.root, (0.2 * s, 0, 0.09))
        K.fur((0, -0.03, 0), 0.10, fur, 700, 0.07, g, (1, 1.2, 0.7), seed=17 + s, thick=0.010)
        legs.append(g)
    return body, arms, legs


FOES = {'crowd': crowd, 'brute': brute, 'drowned': drowned, 'wisp': wisp, 'gloom': gloom}


# Gangcheori: the serpent that failed to become a dragon, red hot inside. Each defeat costs it one coil.
def serpent(K, coils):
    iron, back = paint(K, 'siron', '41626a', under='c0c8b4', shade='0b0d14', grain=0.7, wear=0.75), paint(K, 'sback', '27333f', under='93a39c', shade='07080e', grain=0.7)
    skull, lip = paint(K, 'sskull', '9c3324', under='e0a070', shade='2a0a0e', grain=0.7), paint(K, 'slip', 'c98a3c', under='f0d8a0', shade='4a200c')
    mane, tuft = paint(K, 'smane', '6e1c1c', under='c8604a', shade='1e0508'), paint(K, 'stuft', 'd9742a', under='ffd9a0', shade='5a1a08')
    bone, horn = paint(K, 'sbone', 'f2e4c0', under='ffffff', shade='6a4028', wear=0.1), paint(K, 'shorn', 'a58a68', under='e8d8b0', shade='3a2416')
    maw, eye, ember = K.mat('pit', '14060c', rough=0.9), glow(K, 'eye', 'ffd63a', 2.0), K.mat('ember', 'f07a00', rough=0.9, glow=0.75)
    big = (0.86, 1.08, 1.30)[coils - 1]
    path, turns, steps = [], coils + 0.35, 90 * coils
    for i in range(steps + 1):
        t = i / steps
        a = -math.pi / 2 - (1 - t) * turns * math.tau
        r = big * (1 - 0.62 * t ** 1.3)
        path.append((Vector((math.cos(a) * r, math.sin(a) * r, 0.30 + t * (0.42 * coils))), 0.05 + 0.30 * min(1, t * turns * 1.8) ** 0.7 - 0.05 * t))
    end = path[-1][0]
    for i in range(1, 25):  # the neck rises and leans towards you
        t = i / 24
        path.append((end + Vector((math.sin(t * 3.1) * 0.10, 0.25 * math.sin(t * 3.1) - 0.75 * t ** 2, 0.90 * t)), 0.30 - 0.03 * t))
    # A jointed wooden snake: short blocks on a string, each lapping over the next, and the drought burning between them.
    way = [(path[min(i + 1, len(path) - 1)][0] - path[max(i - 1, 0)][0]).normalized() for i in range(len(path))]

    def around(i, r, n, shift=0.0):
        p, d = path[i][0], way[i]
        s = d.cross(Vector((0, 0, 1))).normalized()
        u = s.cross(d).normalized()
        return [p + d * shift + s * math.cos((k + 0.5) / n * math.tau) * r + u * math.sin((k + 0.5) / n * math.tau) * r for k in range(n)], u
    n, v, f = 12, [], []
    for i in range(0, len(path), 2):
        v += around(i, path[i][1] * 0.80, n)[0]
        if i:
            b = len(v) - 2 * n
            f += [(b + k, b + (k + 1) % n, b + n + (k + 1) % n, b + n + k) for k in range(n)]
    K.mesh(v, f, ember)
    i, side = 4, 0
    while i < len(path) - 5:
        step = max(4, round(path[i][1] * 26)) if i < steps else 5
        q = min(i + step, len(path) - 1)
        r = path[i][1]
        a, u = around(i, r * 1.08, n)
        m, _ = around((i + q) // 2, r * 1.03, n)
        c, _ = around(q, path[q][1] * 0.90, n, -0.012)
        e, _ = around(i, r * 0.80, n)
        g, _ = around(q, path[q][1] * 0.78, n, -0.012)
        v = e + a + m + c + g
        f = [(t * n + k, t * n + (k + 1) % n, (t + 1) * n + (k + 1) % n, (t + 1) * n + k) for t in range(4) for k in range(n)]
        o = K.mesh(v, f, iron if side % 2 else back, smooth=False)
        w = o.modifiers.new('b', 'BEVEL')
        w.width, w.segments, w.limit_method = r * 0.05, 2, 'ANGLE'
        if i > 10:
            h, at, d = 0.10 + r * 0.55, path[i][0] + u * r * 0.96, way[i]
            lock(K, None, [at, at + u * h * 0.6 - d * h * 0.10, at + u * h - d * h * 0.65], r * 0.26, tuft if side % 3 == 0 else mane, 5, 0.55)
        i, side = q + 1, side + 1
    head = K.empty(None, path[-1][0] + Vector((0, -0.12, 0.10)))
    head.rotation_euler = (-0.62, 0, 0)
    head.scale = (1.32, 1.32, 1.32)
    top = [cut(egg((0, 0.02, 0.08), (0.43, 0.42, 0.33)), 44, 1), cut(egg((0, -0.40, 0.07), (0.31, 0.33, 0.165)), 34, 2), cut(egg((0, -0.60, 0.15), (0.21, 0.13, 0.11)), 18, 3)]
    top += [cut(limb((s * 0.09, -0.36, 0.24), (s * 0.44, -0.16, 0.42), 0.085, 0.060), 34, 4) for s in (-1, 1)] + [cut(egg((s * 0.36, -0.16, -0.02), (0.16, 0.22, 0.15)), 24, 5) for s in (-1, 1)]
    dents = [egg((s * 0.225, -0.345, 0.185), (0.125, 0.10, 0.070), (0, s * 0.42, 0)) for s in (-1, 1)] + [egg((s * 0.085, -0.725, 0.165), (0.040, 0.05, 0.030)) for s in (-1, 1)]
    carve(K, head, top, skull, melt=0.04, step=0.014, minus=dents, bite=0.012)
    carve(K, head, [cut(block((0, -0.32, -0.27), (0.60, 0.60, 0.17), soft=0.08), 26, 6), cut(egg((0, -0.58, -0.25), (0.17, 0.11, 0.10)), 14, 7)], lip, melt=0.03, step=0.014)
    K.ball((0, -0.28, -0.10), 0.27, maw, head, (1.02, 1.14, 0.52), seg=30)
    lock(K, head, [(0, -0.30, -0.19), (0.02, -0.58, -0.13), (0.05, -0.74, -0.21)], 0.085, tuft, 7, 0.4)
    for s in (-1, 1):
        K.ball((s * 0.228, -0.318, 0.182), 0.062, eye, head, (1.35, 0.6, 0.72), seg=20)
        K.ball((s * 0.215, -0.362, 0.178), 0.020, maw, head, (0.7, 0.6, 1.9), seg=12)
        for x, y, h in ((0.075, -0.655, 0.12), (0.175, -0.625, 0.21), (0.262, -0.50, 0.13), (0.285, -0.37, 0.10)):
            lock(K, head, [(s * x, y, 0.00), (s * x * 1.02, y - 0.02, -h * 0.5), (s * x * 0.94, y + 0.02, -h)], 0.042 if h < 0.2 else 0.056, bone, 5, 0.85)
        for x, y, h in ((0.12, -0.615, 0.10), (0.235, -0.52, 0.15)):
            lock(K, head, [(s * x, y, -0.225), (s * x * 1.04, y - 0.03, -0.225 + h * 0.5), (s * x, y, -0.225 + h)], 0.040, bone, 5, 0.85)
        # Whiskers of rope, and two broken stumps where antlers never grew.
        K.tube([(s * 0.24, -0.62, 0.04), (s * 0.58, -0.74, 0.14), (s * 0.82, -0.54, -0.04), (s * 0.98, -0.62, 0.10)], 0.026, lip, head, 0.010)
        carve(K, head, [cut(limb((s * 0.17, 0.04, 0.34), (s * 0.25, 0.10, 0.60), 0.085, 0.066), 14, 8)], horn, step=0.012, minus=[block((s * 0.30, 0.10, 0.68), (0.30, 0.30, 0.16), (0, s * 0.5, 0))])
        lock(K, head, [(s * 0.23, 0.08, 0.46), (s * 0.34, 0.06, 0.52), (s * 0.38, 0.05, 0.62)], 0.040, horn, 5, 0.8)
    rnd = random.Random(7)
    for row, (cnt, rad, y, l) in enumerate(((13, 0.40, 0.10, 0.36), (12, 0.36, 0.24, 0.42))):
        for i in range(cnt):
            a = -0.25 + i / (cnt - 1) * (math.pi + 0.5)
            c, d, h = math.cos(a), math.sin(a), l * rnd.uniform(0.82, 1.2)
            b = Vector((c * rad, y, 0.08 + d * rad * 0.8))
            lock(K, head, [b * 0.9, b + Vector((c * h * 0.7, 0.05, d * h * 0.6)), b + Vector((c * h * 0.9, 0.16, d * h + 0.10))], 0.085, tuft if (i + row) % 3 == 0 else mane, 5, 0.55)
