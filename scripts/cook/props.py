"""What stands on the hills. name: (model, width, height, foot, pixels per unit); sizes in output pixels."""
import math
import random

from mathutils import Vector


def stone(K, name='stone', c='8d938f', moss='5c6b4e'):
    return K.mat(name, c, rough=0.9, spots=(moss, 1.9, 0.50, 0.68), bump=(9, 0.7))


def rock(K, at, r, m, scale=(1, 1, 0.8), seed=0, par=None):
    return K.ball(at, r, m, par, scale, lump=0.45, freq=1.3, seed=seed, seg=30)


# Small leaves hung in clouds: each cloud is (x, y, z, radius).
def leaves(K, clouds, count, mats, size=0.07, seed=1, droop=0.2):
    rnd = random.Random(seed)
    for k, m in enumerate(mats):
        v, f = [], []
        for i in range(count // len(mats)):
            x, y, z, r = clouds[rnd.randrange(len(clouds))]
            n = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0.25, 1))).normalized()
            c = Vector((x, y, z)) + n * r * rnd.uniform(0.72, 1.05)
            c.z -= droop * rnd.random() * r
            d = (n + Vector((rnd.gauss(0, 0.6), rnd.gauss(0, 0.6), rnd.gauss(0, 0.6)))).normalized()
            s = d.cross(Vector((0.2, 0.3, 1))).normalized() * size * rnd.uniform(0.7, 1.3)
            u = d.cross(s).normalized() * size * rnd.uniform(0.7, 1.3)
            b = len(v)
            v += [c - u, c + s * 0.95 + u * 0.55, c + u * 0.75, c - s * 0.95 + u * 0.55]
            f.append((b, b + 1, b + 2, b + 3))
        K.mesh(v, f, m, smooth=False)


def limb(K, rnd, p, d, l, w, n, bark, tips):
    q = [p]
    for _ in range(3):
        d = (d + Vector((rnd.uniform(-0.32, 0.32), rnd.uniform(-0.32, 0.32), rnd.uniform(-0.05, 0.25)))).normalized()
        q.append(q[-1] + d * l / 3)
    K.tube(q, w, bark, None, w * 0.55)
    if n:
        for _ in range(3):
            limb(K, rnd, q[rnd.choice((2, 3))], (d + Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(0.0, 0.7)))).normalized(), l * 0.7, w * 0.55, n - 1, bark, tips)
    else:
        tips.append(q[-1])


def ginkgo(K):
    rnd, tips = random.Random(6), []
    bark = K.mat('bark', '5a4636', rough=0.95, bump=(8, 0.9), spots=('382a22', 3, 0.4, 0.65))
    for a in range(5):
        K.tube([(math.cos(a * 1.26) * 0.62, math.sin(a * 1.26) * 0.62, 0.0), (math.cos(a * 1.26) * 0.28, math.sin(a * 1.26) * 0.28, 0.12), (0, 0, 0.6)], 0.10, bark, None, 0.17)
    limb(K, rnd, Vector((0, 0, 0.1)), Vector((0, 0, 1)), 1.7, 0.27, 2, bark, tips)
    gold = [K.mat('g%d' % i, c, rough=0.7, sss=0.25, sheen=0.3) for i, c in enumerate(('ffc81e', 'f2a416', 'ffe06a'))]
    clouds = [(t.x * 1.1, t.y * 1.1, t.z + 0.1, 0.55) for t in tips] + [(0, 0, 2.5, 1.0), (0.7, -0.2, 2.1, 0.7), (-0.75, 0.1, 2.2, 0.75), (0, -0.6, 1.95, 0.6)]
    leaves(K, clouds, 6600, gold, 0.085, 3)
    floor = [(math.cos(i * 2.4) * (0.4 + i * 0.045), math.sin(i * 2.4) * (0.4 + i * 0.045), 0.0) for i in range(34)]
    v, f = [], []
    for i in range(420):
        x, y = rnd.gauss(0, 0.95), rnd.gauss(0, 0.95)
        a, s = rnd.uniform(0, 6.28), rnd.uniform(0.05, 0.09)
        b = len(v)
        v += [(x + math.cos(a + q * 1.57) * s, y + math.sin(a + q * 1.57) * s, 0.015 + rnd.random() * 0.03) for q in range(4)]
        f.append((b, b + 1, b + 2, b + 3))
    K.mesh(v, f, gold[0], smooth=False)


def house(K):
    mud, wood = K.mat('mud', 'c9a678', rough=0.95, spots=('a98658', 2.4, 0.45, 0.7), bump=(12, 0.4)), K.mat('wood', '5c3b25', rough=0.7, bump=(10, 0.4))
    straw, dark = K.mat('straw', 'c9a254', rough=0.95, sheen=0.4, bump=(26, 0.8)), K.mat('straw2', '9c7534', rough=0.95)
    paper, st = K.mat('paper', 'ffd58a', rough=0.8, glow=1.1), stone(K)
    K.root.rotation_euler = (0, 0, math.radians(-16))
    for i in range(12):
        rock(K, (-1.25 + i * 0.228, -0.80, 0.06), 0.15, st, seed=i)
    K.box((0, 0, 0.10), (2.6, 1.5, 0.16), st, bevel=0.05)
    K.box((0, 0.05, 0.62), (2.25, 1.15, 0.95), mud, bevel=0.03)
    for x in (-1.12, -0.38, 0.38, 1.12):
        K.box((x, -0.55, 0.62), (0.10, 0.10, 0.98), wood, bevel=0.02)
    K.box((0, -0.56, 1.06), (2.35, 0.11, 0.10), wood, bevel=0.02)
    for x, w in ((0.0, 0.56), (-0.75, 0.46)):
        K.box((x, -0.545, 0.60), (w, 0.03, 0.66), paper, bevel=0.0)
        for i in range(-1, 2):
            K.box((x + i * w * 0.25, -0.57, 0.60), (0.022, 0.03, 0.66), wood, bevel=0.0)
        for z in (0.30, 0.46, 0.62, 0.78, 0.91):
            K.box((x, -0.57, z), (w, 0.03, 0.02), wood, bevel=0.0)
    K.box((0.75, -0.55, 0.66), (0.30, 0.03, 0.24), paper, bevel=0.0)
    K.turned([(1.0, 1.02), (1.05, 1.08), (0.98, 1.24), (0.74, 1.50), (0.40, 1.68), (0, 1.74)], straw, seg=96).scale = (1.62, 1.06, 1)
    K.turned([(0.6, 0.98), (1.0, 1.0), (1.03, 1.05), (0.98, 1.12)], dark, seg=96).scale = (1.62, 1.06, 1)
    K.fur((0, 0, 1.08), 1.0, straw, 5200, 0.15, None, (1.62, 1.06, 0.62), seed=4, thick=0.010, wild=0.12, keep=lambda n: n.z > -0.05, lean=(0, 0, -1.1))
    for i in range(7):
        x = (i - 3) * 0.42
        q = math.sqrt(max(0, 1 - (x / 1.62) ** 2))
        K.tube([(x, -1.06 * q, 1.12), (x, -0.72 * q, 1.12 + 0.44 * q), (x, 0, 1.13 + 0.63 * q), (x, 0.72 * q, 1.12 + 0.44 * q)], 0.020, dark)
    for i in range(5):
        K.ball((0.55 + i * 0.16, -0.72, 1.0 - i % 2 * 0.05), 0.055, K.mat('persimmon', 'f0641e', rough=0.35, coat=0.5, glow=0.1), scale=(1, 1, 1.15), seg=16)


def lantern(K):
    st, fire = stone(K, c='a7aaa2'), K.mat('fire', 'ff9414', rough=0.5, glow=1.3)
    six = lambda prof, z: K.turned(prof, st, at=(0, 0, z), seg=8)
    six([(0, 0), (0.50, 0), (0.50, 0.10), (0.40, 0.16), (0.24, 0.24), (0, 0.24)], 0)
    six([(0.17, 0), (0.145, 0.25), (0.17, 0.52)], 0.22)
    six([(0.17, 0), (0.36, 0.12), (0.40, 0.20), (0.34, 0.24), (0, 0.24)], 0.70)
    K.ball((0, 0, 1.14), 0.27, fire, scale=(1, 1, 0.95), seg=24)
    for i in range(4):
        a = i * math.pi / 2 + math.pi / 4
        K.box((math.cos(a) * 0.27, math.sin(a) * 0.27, 1.13), (0.09, 0.09, 0.46), st, rot=(0, 0, a), bevel=0.02)
    six([(0.24, 0), (0.42, 0.02), (0.44, 0.07), (0.27, 0.19), (0.12, 0.27), (0, 0.28)], 1.38)
    K.ball((0, 0, 1.72), 0.085, st, scale=(1, 1, 1.35), seg=20)


# A pair of village guardians, carved from logs.
def jangseung(K):
    wood, dark = K.mat('wood', 'a0703f', rough=0.8, spots=('6f4826', 2.2, 0.42, 0.68), bump=(7, 0.8)), K.mat('dark', '2a170d', rough=0.8)
    white, red, blue = K.mat('white', 'f7efda', rough=0.5), K.mat('red', 'c93427', rough=0.6), K.mat('blue', '2a5f9e', rough=0.6)
    for s, h, hat in ((-1, 2.15, red), (1, 1.95, blue)):
        g = K.empty(K.root, (s * 0.42, 0.05 * s, 0))
        g.rotation_euler = (0, s * 0.05, -s * 0.16)
        K.turned([(0.24, 0), (0.25, 0.4), (0.235, 0.9), (0.29, 1.05), (0.31, h - 0.45), (0.27, h - 0.22), (0.20, h - 0.12)], wood, g, seg=40)
        K.box((0, -0.215, 0.52), (0.24, 0.07, 0.78), white, g, bevel=0.02)
        for i in range(4):
            z = 0.80 - i * 0.18
            K.box((0, -0.255, z), (0.15, 0.02, 0.026), dark, g, bevel=0.0)
            K.box((0.01 * (i % 2), -0.255, z - 0.05), (0.024, 0.02, 0.11), dark, g, bevel=0.0)
            K.box((0, -0.255, z - 0.10), (0.11, 0.02, 0.022), dark, g, bevel=0.0)
        f = h - 0.72
        for q in (-1, 1):
            K.ball((q * 0.125, -0.265, f + 0.13), 0.088, white, g, (1, 0.7, 1), seg=24)
            K.ball((q * 0.122, -0.325, f + 0.125), 0.040, dark, g, (1, 0.6, 1), seg=16)
            K.tube([(q * 0.03, -0.31, f + 0.20), (q * 0.13, -0.31, f + 0.27), (q * 0.25, -0.22, f + 0.24)], 0.035, dark, g, 0.018)
        K.ball((0, -0.32, f + 0.01), 0.075, wood, g, (1, 0.9, 1.5), seg=22)
        K.ball((0, -0.265, f - 0.17), 0.15, dark, g, (1.25, 0.5, 0.52), seg=28)
        for i in range(5):
            K.box(((i - 2) * 0.062, -0.335 + abs(i - 2) * 0.012, f - 0.145), (0.052, 0.03, 0.065), white, g, bevel=0.01)
        K.turned([(0.22, 0), (0.34, 0.02), (0.34, 0.07), (0.20, 0.10), (0.17, 0.24), (0, 0.27)], hat, g, (0, 0, h - 0.16), seg=40)


def sotdae(K):
    wood, dark = K.mat('wood', '8a6a48', rough=0.85, bump=(9, 0.6)), K.mat('dark', '2a1a10', rough=0.8)
    for x, y, h, t in ((-0.42, 0.1, 3.0, 0.2), (0.05, -0.05, 3.7, -0.15), (0.48, 0.12, 2.6, 0.35)):
        K.tube([(x, y, 0), (x + 0.03, y, h * 0.5), (x, y, h)], 0.05, wood, None, 0.032)
        d = K.empty(K.root, (x, y, h + 0.10))
        d.rotation_euler = (0, 0, t - 1.1)
        K.ball((0, 0, 0), 0.17, wood, d, (0.72, 1.75, 0.62), seg=26)
        K.tube([(0, -0.20, 0.03), (0, -0.30, 0.17), (0, -0.40, 0.21)], 0.050, wood, d, 0.040)
        K.tube([(0, -0.40, 0.21), (0, -0.55, 0.18)], 0.030, dark, d, 0.012)
        K.tube([(0, 0.24, 0.02), (0, 0.42, 0.09)], 0.055, wood, d, 0.015)


def cairn(K):
    st, rnd = stone(K, c='9a9d95'), random.Random(5)
    z = 0
    for j, (n, r) in enumerate(((11, 0.56), (8, 0.42), (6, 0.29), (4, 0.17))):
        for i in range(n):
            a = i / n * math.tau + j
            rock(K, (math.cos(a) * r, math.sin(a) * r, z + 0.13), 0.20 - j * 0.018, st, (1.1, 1, 0.72), i + j * 13)
        z += 0.225
    for i, r in enumerate((0.17, 0.12, 0.08)):
        rock(K, (0.01 * i, 0, z + 0.06), r, st, (1.15, 1.05, 0.72), 40 + i)
        z += r * 1.2


def reed(K):
    rnd = random.Random(2)
    stem, plume = K.mat('stem', '8f9a5a', rough=0.8), K.mat('plume', 'f1e6cf', rough=0.95, sheen=0.7, sss=0.2)
    for i in range(26):
        a, r = rnd.uniform(0, 6.28), rnd.uniform(0.0, 0.22)
        x, y, h, l = math.cos(a) * r, math.sin(a) * r, rnd.uniform(0.6, 1.15), rnd.uniform(0.15, 0.45)
        tip = Vector((x + math.cos(a) * l, y + math.sin(a) * l, h))
        K.tube([(x, y, 0), (x + math.cos(a) * l * 0.35, y + math.sin(a) * l * 0.35, h * 0.62), tuple(tip)], 0.013, stem, None, 0.006)
        if i % 2:
            K.fur(tuple(tip), 0.028, plume, 70, 0.10, None, (0.8, 0.8, 3.4), seed=i, thick=0.006, wild=0.3, lean=(math.cos(a) * 0.6, math.sin(a) * 0.6, 0.9))


def boulder(K):
    st = stone(K, c='7f8784')
    for x, y, r, q in ((0, 0, 0.42, 1), (0.36, -0.14, 0.22, 4), (-0.33, -0.20, 0.17, 7)):
        rock(K, (x, y, r * 0.55), r, st, (1.1, 1, 0.82), q)


def scarecrow(K):
    wood, straw = K.mat('wood', '6b4a30', rough=0.85), K.mat('straw', 'd2ac5c', rough=0.95, sheen=0.4, bump=(30, 0.7))
    cloth, patch, face = K.mat('cloth', 'd9cdb2', rough=0.95, bump=(40, 0.2)), K.mat('patch', '4d6f9a', rough=0.95), K.mat('face', 'ead9b0', rough=0.95, bump=(40, 0.3))
    dark, red = K.mat('dark', '22150e', rough=0.8), K.mat('red', 'c43a2c', rough=0.8)
    K.tube([(0, 0, 0), (0, 0, 1.4)], 0.05, wood)
    K.tube([(-0.78, 0, 1.02), (0, 0, 1.10), (0.78, 0, 1.0)], 0.042, wood)
    K.turned([(0.27, 0.48), (0.25, 0.7), (0.19, 1.05), (0.10, 1.16), (0, 1.18)], cloth, dent=lambda p: Vector((p.x * (1 + 0.07 * math.sin(math.atan2(p.x, p.y) * 7)), p.y * (1 + 0.07 * math.sin(math.atan2(p.x, p.y) * 7)), p.z + 0.05 * math.sin(math.atan2(p.x, p.y) * 5) * (p.z < 0.6))))
    for s in (-1, 1):
        K.tube([(s * 0.12, 0, 1.07), (s * 0.42, 0, 1.02), (s * 0.66, 0, 0.99)], 0.10, cloth, None, 0.13)
        K.fur((s * 0.74, 0, 0.98), 0.06, straw, 160, 0.17, None, seed=5 + s, thick=0.008, wild=0.3, lean=(s * 1.2, 0, -0.6))
    K.box((0.10, -0.235, 0.80), (0.16, 0.03, 0.15), patch, rot=(0.1, 0, 0.1), bevel=0.01)
    K.tube([(-0.06, -0.17, 1.12), (0.0, -0.21, 0.95), (0.03, -0.24, 0.72)], 0.028, red)
    head = K.empty(K.root, (0, -0.02, 1.36))
    head.rotation_euler = (-0.72, 0.10, 0)
    K.ball((0, 0, 0), 0.22, face, head, (1.05, 1, 1))
    for s in (-1, 1):
        K.ball((s * 0.08, -0.205, 0.03), 0.030, dark, head, (1, 0.4, 1.2), seg=14)
        K.tube([(s * 0.03, -0.21, 0.09), (s * 0.12, -0.19, 0.10)], 0.011, dark, head)
    K.tube([(-0.08, -0.205, -0.07), (0, -0.215, -0.095), (0.09, -0.20, -0.055)], 0.012, dark, head)
    K.turned([(0, 0.27), (0.08, 0.24), (0.34, 0.06), (0.43, -0.03), (0.43, -0.05), (0.26, 0.01)], straw, head, (0, 0.11, 0.13), seg=60)
    K.fur((0, 0, 0.44), 0.2, straw, 420, 0.20, None, (1, 1, 0.4), seed=8, thick=0.008, wild=0.2, lean=(0, 0, -1.4))


# A straw mat with a game of yut left on it.
def mat(K):
    straw, edge = K.mat('straw', 'b8965a', rough=0.95, bump=(30, 0.6)), K.mat('edge', '7d5c30', rough=0.95)
    r = [(0.0, 0.03)]
    for i in range(1, 27):
        r += [(i * 0.082 - 0.02, 0.05), (i * 0.082 + 0.04, 0.025)]
    K.turned(r, straw, seg=96)
    K.turned([(2.10, 0.0), (2.17, 0.055), (2.24, 0.0)], edge, seg=96)
    white, dark = K.mat('stick', 'f0dcae', rough=0.55, coat=0.2), K.mat('dark', '5a3318', rough=0.6)
    for i, (x, y, a) in enumerate(((-0.6, -0.5, 0.4), (-0.15, -0.75, 1.2), (0.3, -0.45, -0.3), (0.0, -0.15, 2.0))):
        K.ball((x, y, 0.10), 0.09, white if i % 3 else dark, scale=(4.2, 1, 0.75), seg=20).rotation_euler = (0, 0, a)
    for i in range(5):
        for x, y in ((-1.1 + i * 0.27, 0.45), (-1.1 + i * 0.27, 1.53), (-1.1, 0.45 + i * 0.27), (-0.02, 0.45 + i * 0.27)):
            K.ball((x, y, 0.05), 0.04, dark, scale=(1, 1, 0.4), seg=10)


def spring(K):
    st, wood = stone(K, c='8b938f'), K.mat('bamboo', '8fa24a', rough=0.45, coat=0.3, spots=('6d7c34', 3, 0.45, 0.65))
    water = K.mat('water', 'bfe8ff', rough=0.03, coat=1.0, sss=0.3, glow=0.25)
    for i in range(9):
        a = 0.35 + i / 8 * (math.pi - 0.7)
        rock(K, (math.cos(a) * 0.82, math.sin(a) * 0.55 + 0.05, 0.16 + 0.10 * math.sin(a)), 0.27, st, (1.05, 1, 0.95), i)
    for x, z, r in ((-0.25, 0.52, 0.30), (0.28, 0.48, 0.28), (0.02, 0.78, 0.25)):
        rock(K, (x, 0.55, z), r, st, seed=int(x * 30) + 20)
    K.tube([(0.02, 0.62, 0.80), (0.02, 0.12, 0.66), (0.02, -0.12, 0.60)], 0.062, wood)
    K.tube([(0.02, -0.14, 0.58), (0.02, -0.22, 0.42), (0.02, -0.25, 0.0)], 0.036, water, None, 0.055)
    K.ball((0.02, -0.26, 0.02), 0.24, water, scale=(1.3, 1, 0.12), seg=24)


def jar(K, opened=False):
    glaze, band = K.mat('glaze', '6b3520', rough=0.22, coat=0.8, spots=('3f1d12', 1.8, 0.4, 0.68)), K.mat('band', 'c98d52', rough=0.35, coat=0.5)
    K.turned([(0, 0), (0.27, 0.0), (0.33, 0.05), (0.50, 0.34), (0.54, 0.54), (0.48, 0.80), (0.36, 0.95), (0.38, 1.0), (0.41, 1.03), (0.36, 1.05), (0.30, 0.98)], glaze, seg=72)
    for i in range(3):  # the potter's fingers
        K.tube([(math.sin(a) * 0.545, -math.cos(a) * 0.545, 0.55 + 0.05 * math.sin(a * 9 + i) + (i - 1) * 0.07) for a in [(-0.9 + q * 0.12) for q in range(16)]], 0.012, band)
    if opened:
        light = K.mat('light', 'ffc83a', rough=0.5, glow=1.6)
        K.turned([(0, 0.93), (0.31, 0.95)], light)
        for i in range(12):
            a = i * 2.4
            K.turned([(0, 0), (0.075, 0.0), (0.075, 0.02), (0, 0.02)], K.mat('gold', 'f0b93a', rough=0.25, metal=1.0), at=(math.cos(a) * (0.05 + i * 0.018), math.sin(a) * (0.05 + i * 0.018), 0.97 + 0.02 * (i % 3)), seg=20).rotation_euler = (0.4 * math.sin(a), 0.4 * math.cos(a), 0)
        lid = K.empty(K.root, (0.72, -0.22, 0.24))
        lid.rotation_euler = (0.25, 1.05, 0)
    else:
        lid = K.empty(K.root, (0, 0, 1.03))
        rope, white = K.mat('rope', 'd9bd78', rough=0.95, bump=(30, 0.6)), K.mat('slip', 'fffdf4', rough=0.8)
        K.turned([(0.40, 0.86), (0.455, 0.88), (0.455, 0.93), (0.40, 0.95)], rope, seg=60, dent=lambda p: p * (1 + 0.012 * math.sin(math.atan2(p.x, p.y) * 30)))
        for a in (-0.7, 0.0, 0.7):
            K.box((math.sin(a) * 0.485, -math.cos(a) * 0.485, 0.78), (0.10, 0.012, 0.22), white, rot=(-0.2, 0, a), bevel=0.0)
    K.turned([(0, 0.13), (0.10, 0.13), (0.12, 0.17), (0.09, 0.20), (0, 0.21)], glaze, lid, seg=40)
    K.turned([(0.44, -0.03), (0.46, 0.0), (0.40, 0.07), (0.2, 0.13), (0, 0.15)], glaze, lid, seg=64)


def lamp(K, at, par=None, size=1.0):  # a red and blue silk lantern
    red, blue = K.mat('silkr', 'f03a2a', rough=0.6, glow=0.55), K.mat('silkb', '3a6cf0', rough=0.6, glow=0.5)
    gold = K.mat('gold', 'e6b040', rough=0.3, metal=1.0)
    g = K.empty(par or K.root, at)
    g.scale = (size,) * 3
    K.turned([(0.10, 0.20), (0.17, 0.15), (0.185, 0.0)], red, g, seg=12)
    K.turned([(0.185, 0.0), (0.17, -0.15), (0.10, -0.20)], blue, g, seg=12)
    for z in (0.20, -0.21):
        K.turned([(0, z), (0.11, z), (0.11, z + 0.03), (0, z + 0.03)], gold, g, seg=12)
    K.tube([(0, 0, -0.2), (0.01, 0, -0.42)], 0.022, red, g, 0.035)


def peddler(K):
    wood, awn, cream = K.mat('wood', '7a5232', rough=0.75, bump=(9, 0.5)), K.mat('awning', 'c8352c', rough=0.85, sheen=0.4), K.mat('cream', 'f6ead0', rough=0.85, sheen=0.4)
    glaze = K.mat('glaze', '6b3520', rough=0.22, coat=0.8)
    K.root.rotation_euler = (0, 0, math.radians(14))
    for x in (-0.72, 0.72):
        for y, h in ((-0.42, 1.45), (0.42, 1.78)):
            K.tube([(x, y, 0), (x, y, h)], 0.042, wood)
    K.box((0, -0.05, 0.50), (1.6, 0.95, 0.09), wood, bevel=0.02)
    K.box((0, -0.50, 0.30), (1.5, 0.03, 0.34), K.mat('skirt', '274d8a', rough=0.85, sheen=0.4), bevel=0.0)
    n = 8
    for i in range(n):
        x0, x1 = -0.95 + i * 1.9 / n, -0.95 + (i + 1) * 1.9 / n
        pts = [(0.62, 1.86), (0.0, 1.74), (-0.60, 1.44), (-0.78, 1.30)]
        v = [(x, y, z - (0.05 if k == 3 and (x == x0) == (i % 2 == 0) else 0)) for k, (y, z) in enumerate(pts) for x in (x0, x1)]
        K.mesh(v, [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(3)], awn if i % 2 else cream).modifiers.new('s', 'SOLIDIFY').thickness = 0.025
    for i, (x, c) in enumerate(((-0.55, 'e8b23e'), (-0.36, '3f9a6a'), (-0.17, 'd43a4a'), (0.02, '6f58c8'))):  # bolts of silk
        K.turned([(0, -0.34), (0.095, -0.34), (0.095, 0.34), (0, 0.34)], K.mat('silk%d' % i, c, rough=0.45, sheen=0.6, coat=0.2), at=(x, -0.10, 0.64), seg=24).rotation_euler = (math.pi / 2, 0, 0)
    for x, y, s in ((0.32, -0.25, 0.26), (0.60, -0.22, 0.21), (0.46, 0.12, 0.30)):
        K.turned([(0, 0), (0.55 * s, 0), (0.95 * s, 0.6 * s), (0.7 * s, 1.2 * s), (0.75 * s, 1.35 * s), (0, 1.38 * s)], glaze, at=(x, y, 0.55), seg=32)
    lamp(K, (-0.78, -0.72, 1.02), None, 0.9)
    lamp(K, (0.78, -0.72, 1.02), None, 0.9)


CLOTHS = ('e2382c', 'f5c02c', 'fffdf4', '2f7fd0', '3a3d5c')


def shrine(K):
    rnd, tips = random.Random(11), []
    bark = K.mat('bark', '4e4038', rough=0.95, bump=(7, 1.0), spots=('2f2722', 2.4, 0.4, 0.65))
    for a in range(6):
        K.tube([(math.cos(a * 1.05) * 0.85, math.sin(a * 1.05) * 0.85, 0.0), (math.cos(a * 1.05) * 0.4, math.sin(a * 1.05) * 0.4, 0.14), (0, 0, 0.7)], 0.13, bark, None, 0.24)
    K.tube([(0, 0, 0.1), (0.05, 0, 0.9), (0, 0, 1.7)], 0.34, bark, None, 0.26)
    for q in range(6):
        t = q * 1.05 + 0.5
        limb(K, rnd, Vector((0, 0, 1.55)), Vector((math.cos(t) * 0.9, math.sin(t) * 0.9, 0.55)).normalized(), 0.95, 0.15, 1, bark, tips)
    leaves(K, [(t.x, t.y + 0.25, t.z + 0.40, 0.42) for t in tips] + [(0, 0.35, 2.75, 0.8)], 3000, [K.mat('l%d' % i, c, rough=0.8, sheen=0.3) for i, c in enumerate(('2f6b57', '1f4f47', '4f8a62'))], 0.085, 4)
    st = stone(K, c='a1a49b')
    for i in range(24):
        a = i * 2.4
        rock(K, (math.cos(a) * (0.75 + 0.02 * i), math.sin(a) * (0.75 + 0.02 * i), 0.07), 0.10 + 0.05 * rnd.random(), st, seed=i)
    K.turned([(0.29, 1.12), (0.37, 1.15), (0.37, 1.22), (0.29, 1.25)], K.mat('rope', 'd9bd78', rough=0.95, bump=(30, 0.6)), seg=50)
    cloth = [K.mat('c%d' % i, c, rough=0.75, sheen=0.5) for i, c in enumerate(CLOTHS)]
    hang = [(math.sin(a) * 0.40, -math.cos(a) * 0.40, 1.17, 0.70) for a in [i / 13 * math.tau for i in range(13)]] + [(t.x, t.y - 0.10, t.z + 0.05, 0.95) for t in sorted(tips, key=lambda t: t.y)[:16]]
    for i, (x, y, z, l) in enumerate(hang):
        w, sway = 0.065, rnd.uniform(-0.14, 0.14)
        v = []
        for q in range(8):
            t = q / 7
            v += [(x - w + sway * t * t, y - 0.05 * math.sin(t * 6 + i), z - l * t), (x + w + sway * t * t, y - 0.05 * math.sin(t * 6 + i + 0.7), z - l * t)]
        K.mesh(v, [(2 * q, 2 * q + 1, 2 * q + 3, 2 * q + 2) for q in range(7)], cloth[i % 5]).modifiers.new('s', 'SOLIDIFY').thickness = 0.008


def mortar(K):
    st, wood = stone(K, c='a9aca6', moss='7b8272'), K.mat('wood', 'a9713f', rough=0.55, coat=0.2, bump=(12, 0.4))
    rice = K.mat('rice', 'fffaf0', rough=0.5, sss=0.4)
    K.turned([(0, 0), (0.42, 0.0), (0.45, 0.06), (0.30, 0.20), (0.28, 0.34), (0.42, 0.48), (0.55, 0.66), (0.57, 0.86), (0.53, 0.90), (0.45, 0.84), (0.36, 0.66), (0, 0.60)], st, seg=60)
    K.ball((0, 0, 0.70), 0.36, rice, scale=(1, 1, 0.32), lump=0.15, seg=36)
    p = K.empty(K.root, (0.05, 0.0, 0.74))
    p.rotation_euler = (0.10, 0.36, 0)
    K.turned([(0, 0.0), (0.12, 0.01), (0.135, 0.06), (0.13, 0.42), (0.06, 0.60), (0.05, 0.84), (0.06, 1.06), (0.13, 1.22), (0.135, 1.60), (0.12, 1.65), (0, 1.66)], wood, p, seg=36)


def well(K):
    st, wood = stone(K, c='868d8c', moss='53624c'), K.mat('wood', '5f4028', rough=0.8, bump=(9, 0.6))
    rope, white, red = K.mat('rope', 'd9bd78', rough=0.95, bump=(30, 0.6)), K.mat('slip', 'fffdf4', rough=0.8), K.mat('glow', 'c4001f', rough=0.5, glow=0.45)
    for j in range(3):
        for i in range(12):
            a = (i + (j % 2) * 0.5) / 12 * math.tau
            rock(K, (math.cos(a) * 0.56, math.sin(a) * 0.56, 0.14 + j * 0.21), 0.175, st, (1.0, 0.85, 0.72), i + j * 13)
    K.turned([(0, 0.45), (0.46, 0.45)], red)
    for s in (-1, 1):
        K.tube([(s * 0.66, 0, 0), (s * 0.66, 0, 1.55)], 0.065, wood)
    K.tube([(-0.85, 0, 1.52), (0.85, 0, 1.52)], 0.060, wood)
    K.tube([(0.1, 0, 1.5), (0.1, 0, 0.95)], 0.018, rope)
    K.turned([(0, 0), (0.13, 0), (0.17, 0.24), (0.15, 0.24), (0.12, 0.03)], wood, at=(0.1, 0, 0.72), seg=24)
    pts = [(-0.74, -0.10, 1.02), (-0.4, -0.66, 0.80), (0, -0.74, 0.74), (0.4, -0.66, 0.80), (0.74, -0.10, 1.02)]
    K.tube(pts, 0.036, rope)
    for x, z in ((-0.42, 0.62), (-0.14, 0.56), (0.14, 0.56), (0.42, 0.62)):
        K.box((x, -0.70 + abs(x) * 0.12, z), (0.11, 0.012, 0.26), white, rot=(0, 0.1 * x, x * 0.7), bevel=0.0)


def dolmen(K, broken=False):
    st, hot = stone(K, c='8a8f90', moss='56664f'), K.mat('hot', 'ff3000', rough=0.5, glow=0.5)
    if not broken:
        for x, r in ((-0.98, 0.08), (0.98, -0.08)):
            K.box((x, 0.05, 0.55), (0.42, 1.9, 1.15), st, rot=(0, r, 0), bevel=0.12, seg=3)
        K.ball((0, 0, 1.38), 1.75, st, scale=(1.0, 0.78, 0.23), lump=0.30, freq=1.1, seed=3, seg=60)
        K.turned([(0, 0.03), (0.9, 0.03)], hot, seg=40)
        paper, ink = K.mat('talisman', 'ffd84a', rough=0.75), K.mat('ink', 'd0241c', rough=0.7)
        for x, z, a in ((-0.42, 1.02, 0.1), (0.08, 0.98, -0.06), (0.55, 1.03, 0.12)):
            g = K.empty(K.root, (x, -1.36, z))
            g.rotation_euler = (-0.12, a, 0)
            K.box((0, 0, 0), (0.28, 0.014, 0.60), paper, g, bevel=0.0)
            for q, (w, zz) in enumerate(((0.17, 0.20), (0.10, 0.12), (0.18, 0.02), (0.12, -0.09), (0.17, -0.19))):
                K.box((0, -0.012, zz), (w, 0.012, 0.026), ink, g, bevel=0.0)
            K.box((0, -0.012, 0.0), (0.026, 0.012, 0.44), ink, g, bevel=0.0)
        K.tube([(-1.6, -0.75, 1.25), (-0.8, -1.32, 1.30), (0, -1.42, 1.26), (0.8, -1.32, 1.30), (1.6, -0.75, 1.25)], 0.05, K.mat('rope', 'd9bd78', rough=0.95, bump=(30, 0.6)))
    else:
        K.turned([(0, 0.02), (0.75, 0.03), (1.05, 0.02)], hot, seg=40)
        K.turned([(0.7, 0.035), (0.95, 0.05), (1.5, 0.02), (1.7, 0.0)], K.mat('ash', '241a1c', rough=1.0, bump=(10, 0.8)), seg=60, dent=lambda p: p * (1 + 0.07 * math.sin(math.atan2(p.x, p.y) * 9)))
        for x, y, r, t in ((-1.35, 0.25, 0.62, 0.5), (1.4, 0.1, 0.66, -0.6), (0.2, 0.95, 0.5, 0.2), (-0.9, -0.8, 0.26, 0.2), (1.0, -0.85, 0.3, 0.4)):
            K.ball((x, y, r * 0.35), r, st, scale=(1.15, 0.9, 0.45), lump=0.4, freq=1.3, seed=int(x * 10) + 20, seg=36).rotation_euler = (0.2, t, t)


# A silk lantern on a bent bamboo pole. One stands by every place; it is dark until somebody comes.
def beacon(K, lit=False):
    pole = K.mat('pole', '6f7a3a', rough=0.5, coat=0.3, spots=('4c5428', 3, 0.45, 0.65))
    red = K.mat('silkr', 'ff3a16' if lit else '7c2a26', rough=0.6, glow=0.85 if lit else 0.0)
    blue = K.mat('silkb', '3050ff' if lit else '27345f', rough=0.6, glow=0.8 if lit else 0.0)
    gold, st = K.mat('gold', 'e6b040' if lit else '8a6c30', rough=0.3, metal=1.0), stone(K)
    for i in range(5):
        a = i * 1.257
        rock(K, (math.cos(a) * 0.15, math.sin(a) * 0.15, 0.05), 0.11, st, seed=i)
    K.tube([(0, 0, 0), (0.02, 0, 0.7), (0.0, 0, 1.45), (-0.10, -0.02, 1.80), (-0.34, -0.04, 1.92)], 0.036, pole, None, 0.020)
    for z in (0.35, 0.78, 1.2):
        K.turned([(0.036, z - 0.02), (0.046, z), (0.036, z + 0.02)], pole, seg=16)
    g = K.empty(K.root, (-0.36, -0.05, 1.50))
    g.scale = (1.45,) * 3
    K.tube([(0, 0, 0.2), (0.01, 0, 0.29)], 0.008, pole, g)
    K.turned([(0.10, 0.20), (0.150, 0.165), (0.180, 0.09), (0.186, 0.0)], red, g, seg=32)
    K.turned([(0.186, 0.0), (0.180, -0.09), (0.150, -0.165), (0.10, -0.20)], blue, g, seg=32)
    for a in range(10):
        c, d = math.cos(a / 10 * math.tau), math.sin(a / 10 * math.tau)
        K.tube([(c * q, d * q, h) for q, h in ((0.10, 0.20), (0.156, 0.165), (0.187, 0.08), (0.187, -0.08), (0.156, -0.165), (0.10, -0.20))], 0.005, gold, g)
    for z in (0.20, -0.22):
        K.turned([(0, z), (0.115, z), (0.115, z + 0.03), (0, z + 0.03)], gold, g, seg=24)
    K.tube([(0, 0, -0.22), (0.01, 0, -0.42)], 0.020, red, g, 0.032)


# A thatched inn, open at the front: a stove with a cauldron, a low table, and the strainer on a pole that says there is drink.
def tavern(K):
    mud, wood = K.mat('mud', 'b98d5c', rough=0.95, spots=('946a42', 2.4, 0.45, 0.7), bump=(12, 0.5)), K.mat('wood', '5c3b25', rough=0.7, bump=(10, 0.4))
    straw, dark = K.mat('straw', 'b98f48', rough=0.95, sheen=0.4, bump=(26, 0.8)), K.mat('straw2', '86622b', rough=0.95)
    glow, iron = K.mat('room', 'ffb84e', rough=0.8, glow=1.5), K.mat('iron', '2a2c30', rough=0.35, metal=0.7)
    st, fire, soup = stone(K), K.mat('fire', 'ff7a10', rough=0.5, glow=1.0), K.mat('soup', 'f6e6bc', rough=0.3, glow=0.25)
    K.root.rotation_euler = (0, 0, math.radians(15))
    for i in range(12):
        rock(K, (-1.25 + i * 0.228, -0.72, 0.05), 0.14, st, seed=i)
    K.box((0, 0.06, 0.09), (2.6, 1.45, 0.15), st, bevel=0.05)
    K.box((0, 0.62, 0.62), (2.25, 0.10, 0.95), glow, bevel=0.0)
    for x in (-1.10, 1.10):
        K.box((x, 0.10, 0.62), (0.12, 1.12, 0.95), mud, bevel=0.02)
    K.box((0.86, 0.06, 0.62), (0.44, 1.12, 0.95), mud, bevel=0.03)
    for x in (-1.12, -0.36, 0.62, 1.12):
        K.box((x, -0.52, 0.62), (0.10, 0.10, 0.98), wood, bevel=0.02)
    K.box((0, -0.53, 1.06), (2.35, 0.11, 0.10), wood, bevel=0.02)
    K.box((-0.02, 0.0, 0.26), (1.6, 0.95, 0.10), wood, bevel=0.02)
    for i, x in enumerate((-0.80, -0.52, 0.02, 0.34)):  # bowls and bottles against the light
        K.turned([(0, 0), (0.05, 0), (0.085, 0.10), (0.05, 0.19), (0.028, 0.26), (0.034, 0.29)] if i % 2 else [(0, 0), (0.05, 0), (0.11, 0.08), (0.12, 0.10), (0, 0.08)], K.mat('pot%d' % (i % 2), 'e8dcc0' if i % 2 else '6b3520', rough=0.3, coat=0.6), at=(x, 0.05, 0.31), seg=24)
    K.turned([(1.0, 1.02), (1.05, 1.08), (0.98, 1.24), (0.74, 1.50), (0.40, 1.68), (0, 1.74)], straw, seg=96).scale = (1.62, 1.02, 1)
    K.turned([(0.6, 0.98), (1.0, 1.0), (1.03, 1.05), (0.98, 1.12)], dark, seg=96).scale = (1.62, 1.02, 1)
    K.fur((0, 0, 1.08), 1.0, straw, 5200, 0.15, None, (1.62, 1.02, 0.62), seed=9, thick=0.010, wild=0.12, keep=lambda n: n.z > -0.05, lean=(0, 0, -1.1))
    # the stove out in front
    K.turned([(0.34, 0), (0.36, 0.12), (0.30, 0.34), (0.24, 0.36)], mud, at=(-0.55, -1.18, 0), seg=40)
    K.ball((-0.55, -1.49, 0.12), 0.11, fire, scale=(1, 0.5, 0.9), seg=24)
    K.turned([(0, 0.24), (0.20, 0.26), (0.32, 0.36), (0.36, 0.46), (0.34, 0.47), (0.30, 0.42)], iron, at=(-0.55, -1.18, 0), seg=48)
    K.turned([(0, 0.44), (0.31, 0.44)], soup, at=(-0.55, -1.18, 0), seg=40)
    K.tube([(-0.40, -1.12, 0.46), (-0.18, -1.02, 0.78)], 0.022, wood)
    # a bench of planks with a table on it
    K.box((0.55, -1.22, 0.20), (1.05, 0.62, 0.07), wood, bevel=0.02)
    for x in (0.12, 0.98):
        for y in (-1.45, -1.0):
            K.box((x, y, 0.09), (0.07, 0.07, 0.18), wood, bevel=0.01)
    K.turned([(0, 0.36), (0.26, 0.36), (0.27, 0.40), (0, 0.40)], K.mat('table', '8a3a22', rough=0.35, coat=0.5), at=(0.58, -1.22, 0), seg=8)
    K.turned([(0, 0), (0.06, 0), (0.11, 0.08), (0.115, 0.11), (0.09, 0.09), (0, 0.09)], K.mat('bowl', 'f4ecd8', rough=0.3, coat=0.6), at=(0.52, -1.26, 0.40), seg=28)
    K.tube([(1.38, -0.86, 0), (1.40, -0.86, 1.3), (1.34, -0.86, 2.15)], 0.036, wood, None, 0.026)
    basket = K.mat('basket', 'd8b060', rough=0.9, bump=(40, 0.8))
    K.turned([(0.02, 2.02), (0.11, 1.98), (0.14, 1.72), (0.16, 1.42), (0.13, 1.42), (0.11, 1.70)], basket, at=(1.24, -0.92, 0.22), seg=30)
    lamp(K, (-1.28, -0.98, 0.98), None, 1.15)
    lamp(K, (0.55, -1.06, 0.98), None, 0.9)


# A turfed mound with its table of stone. Opened, the front has fallen in and something cold is alight inside.
def grave(K, opened=False):
    turf, st = K.mat('turf', '3f6a44', rough=0.95, spots=('2c4f3a', 1.8, 0.42, 0.66), bump=(14, 0.8)), stone(K, c='9ba09b', moss='56664f')
    blades = [K.mat('tf%d' % i, c, rough=0.85) for i, c in enumerate(('4f8a52', '35684a', '7f9a56'))]
    cold = K.mat('cold', '6fd8ff', rough=0.5, glow=1.6)
    dent = (lambda p: Vector((p.x, p.y, p.z)) * (1 - 0.42 * max(0, 1 - math.hypot(p.x * 1.5, (p.y + 0.92) * 1.1, (p.z - 0.30) * 1.3)))) if opened else None
    K.turned([(1.06, 0.0), (1.08, 0.12), (1.00, 0.42), (0.78, 0.74), (0.44, 0.94), (0, 1.00)], turf, seg=96, dent=dent)
    for i, m in enumerate(blades):
        K.fur((0, 0, 0.02), 1.02, m, 2600, 0.10, None, (1.05, 1.05, 0.95), seed=20 + i, thick=0.010, wild=0.45, keep=lambda n: n.z > 0.03 and not (opened and math.hypot(n.x * 1.5, (n.y + 0.86) * 1.2, (n.z - 0.32) * 1.4) < 0.62), lean=(0, 0, 0.2))
    for i in range(17):
        a = i / 17 * math.tau
        if not (opened and abs(math.sin(a / 2 + math.pi * 0.75)) < 0.3):
            K.box((math.cos(a) * 1.10, math.sin(a) * 1.10, 0.11), (0.12, 0.36, 0.26), st, rot=(0, 0, a), bevel=0.05)
    if opened:
        K.ball((0, -0.80, 0.24), 0.40, K.mat('hollow', '05070b', rough=1.0), scale=(1.05, 0.55, 0.85), lump=0.25, seg=36)
        for i, (x, h, w) in enumerate(((-0.17, 0.30, 0.050), (0.02, 0.46, 0.070), (0.19, 0.26, 0.045))):  # cold fire standing in the hole
            K.turned([(0, 0), (w * 0.8, h * 0.12), (w, h * 0.32), (w * 0.55, h * 0.66), (0, h)], cold, at=(x, -1.06, 0.10), seg=20)
        for x, y, r in ((-0.52, -1.32, 0.17), (0.46, -1.40, 0.20), (0.05, -1.62, 0.12), (0.80, -1.18, 0.12)):
            rock(K, (x, y, r * 0.6), r, st, seed=int(x * 10) + 30)
    else:
        K.box((0, -1.42, 0.24), (0.86, 0.46, 0.12), st, bevel=0.04)
        for x in (-0.28, 0.28):
            K.ball((x, -1.42, 0.09), 0.11, st, scale=(1, 1, 0.9), seg=24)
        for i, x in enumerate((-0.24, 0.0, 0.24)):  # what was left for the dead, and the cold lights over it
            K.turned([(0, 0), (0.03, 0), (0.07, 0.05), (0, 0.045)], K.mat('dish', 'e8dcc0', rough=0.3, coat=0.5), at=(x, -1.42, 0.30), seg=20)
            K.ball((x, -1.42, 0.40), 0.045, cold, scale=(0.8, 0.8, 1.7), seg=18)
    slab = K.empty(K.root, (0.98, -1.22, 0))
    slab.rotation_euler = (0.06, 0.13 if not opened else 0.42, -0.25)
    K.box((0, 0, 0.52), (0.42, 0.15, 0.98), st, slab, bevel=0.06)
    K.turned([(0.20, 0.0), (0.30, 0.03), (0.25, 0.12), (0.10, 0.20), (0, 0.22)], st, slab, (0, 0, 1.00), seg=6)
    ink = K.mat('ink', '3b413f', rough=0.95)
    for i in range(4):
        K.box((0, -0.080, 0.82 - i * 0.17), (0.15, 0.012, 0.022), ink, slab, bevel=0.0)
        K.box((0.03 * (i % 2 * 2 - 1), -0.080, 0.77 - i * 0.17), (0.022, 0.012, 0.09), ink, slab, bevel=0.0)


# Bamboo in a clump: jointed stems, and leaves in fans that all hang the same way.
def bamboo(K):
    rnd = random.Random(8)
    stems = [K.mat('bs%d' % i, c, rough=0.42, coat=0.35, spots=(d, 4, 0.45, 0.65)) for i, (c, d) in enumerate((('5f9a4a', '3f7038'), ('86b356', '5a8640'), ('74b060', '4a8044')))]
    leaf = [K.mat('bl%d' % i, c, rough=0.6, sss=0.2, sheen=0.2) for i, c in enumerate(('2f7a4c', '4fa05a', '1f5c44', '8cc060'))]
    v, f = [[] for _ in leaf], [[] for _ in leaf]
    for k in range(9):
        a, r = k * 2.4, 0.07 + 0.040 * k
        x, y, h, lean = math.cos(a) * r, math.sin(a) * r * 0.8, rnd.uniform(2.7, 3.7), rnd.uniform(0.04, 0.15)
        pts = [(x + math.cos(a) * lean * h * t * t, y + math.sin(a) * lean * h * t * t, h * t) for t in [i / 8 for i in range(9)]]
        w = rnd.uniform(0.058, 0.080)
        K.tube(pts, w, stems[k % 3], None, w * 0.45)
        for i in range(1, 8):
            K.ball(pts[i], w * (1.30 - i * 0.07), stems[(k + 1) % 3], scale=(1, 1, 0.26), seg=14)
        for i in range(5, 9):
            for _ in range(6 + (i - 4) * 13):
                c, t, m = Vector(pts[i]) + Vector((0, 0, rnd.uniform(-0.2, 0.15))), rnd.uniform(0, 6.283), rnd.randrange(4)
                out = Vector((math.cos(t), math.sin(t), rnd.uniform(-0.05, 0.45))).normalized()
                c = c + out * rnd.uniform(0.04, 0.34)
                d = (out + Vector((0, 0, -rnd.uniform(0.15, 0.75)))).normalized()
                s = d.cross(Vector((0, 0, 1))).normalized() * rnd.uniform(0.030, 0.044)
                l, b = rnd.uniform(0.20, 0.36), len(v[m])
                v[m] += [c, c + d * l * 0.35 + s, c + d * l, c + d * l * 0.35 - s]
                f[m].append((b, b + 1, b + 2, b + 3))
    for m, q, w in zip(leaf, v, f):
        K.mesh(q, w, m, smooth=False)
    for i in range(3):
        a = i * 2.1 + 3.6
        K.turned([(0.05, 0), (0.045, 0.10), (0.02, 0.22), (0, 0.26)], K.mat('shoot', '5c5030', rough=0.85), at=(math.cos(a) * 0.44, math.sin(a) * 0.36, 0), seg=14)


# Three crocks left by the wall. They break if you so much as brush past.
def crocks(K):
    for i, (x, y, r, c, d) in enumerate(((-0.24, 0.06, 0.62, '7a4226', '4a2415'), (0.27, 0.12, 0.50, '8f5430', '5a301c'), (0.06, -0.30, 0.42, '5f3322', '391d13'))):
        glaze, g = K.mat('gl%d' % i, c, rough=0.25, coat=0.7, spots=(d, 2.2, 0.42, 0.66)), K.empty(K.root, (x, y, 0))
        g.scale = (r,) * 3
        K.turned([(0, 0), (0.27, 0.0), (0.33, 0.05), (0.50, 0.34), (0.54, 0.54), (0.48, 0.80), (0.36, 0.95), (0.41, 1.03)], glaze, g, seg=48)
        K.turned([(0.44, 1.00), (0.46, 1.04), (0.38, 1.11), (0.12, 1.16), (0.11, 1.24), (0, 1.25)], glaze, g, seg=48)
        K.tube([(math.sin(a) * 0.545, -math.cos(a) * 0.545, 0.56 + 0.05 * math.sin(a * 7)) for a in [(-0.9 + q * 0.12) for q in range(16)]], 0.014, K.mat('band', 'c98d52', rough=0.35, coat=0.5), g)


# A market stall: indigo cloth over poles, baskets of what is in season.
def stall(K):
    wood, dye, pale = K.mat('wood', '7a5232', rough=0.75, bump=(9, 0.5)), K.mat('dye', '274d8a', rough=0.85, sheen=0.4), K.mat('pale', 'e9dcc0', rough=0.85, sheen=0.4)
    basket = K.mat('basket', 'c89a50', rough=0.9, bump=(40, 0.8))
    K.root.rotation_euler = (0, 0, math.radians(-12))
    for x in (-0.78, 0.78):
        for y, h in ((-0.02, 1.30), (0.46, 1.46)):
            K.tube([(x, y, 0), (x, y, h)], 0.040, wood)
    n, v, f = 24, [], []
    for i in range(n + 1):
        x = -0.98 + i * 1.96 / n
        for y, z in ((0.60, 1.60), (0.30, 1.54), (-0.02, 1.42), (-0.16, 1.28)):
            v.append((x, y, z - 0.10 * math.sin((i / n) * math.pi) - 0.035 * math.sin(i * 1.4) * (y < 0)))
        if i:
            b = len(v) - 8
            f += [(b + q, b + q + 1, b + q + 5, b + q + 4) for q in range(3)]
    K.mesh(v, f, dye).modifiers.new('s', 'SOLIDIFY').thickness = 0.02
    for i in range(5):
        K.box((-0.72 + i * 0.36, -0.185, 1.22), (0.20, 0.014, 0.20), pale, rot=(-0.15, 0.04 * (i % 3 - 1), 0), bevel=0.0)
    K.box((0, -0.42, 0.36), (1.70, 1.20, 0.07), wood, bevel=0.02)
    for x in (-0.76, 0.76):
        K.box((x, -0.96, 0.17), (0.08, 0.08, 0.34), wood, bevel=0.01)
    rnd = random.Random(3)
    for j, (x, y, c, r) in enumerate(((-0.54, -0.74, 'f0641e', 0.075), (0.02, -0.78, 'f3e4b8', 0.055), (0.56, -0.72, 'b8283a', 0.060), (-0.27, -0.28, '7f9a3a', 0.07), (0.32, -0.27, 'f4c23a', 0.065))):
        K.turned([(0, 0), (0.19, 0), (0.25, 0.10), (0.24, 0.12), (0.20, 0.06)], basket, at=(x, y, 0.40), seg=28)
        m = K.mat('good%d' % j, c, rough=0.4, coat=0.4)
        for i in range(13):
            a, q = i * 2.4, 0.045 * math.sqrt(i)
            K.ball((x + math.cos(a) * q, y + math.sin(a) * q, 0.50 + 0.07 * (1 - i / 13) + rnd.uniform(0, 0.01)), r, m, seg=14)
    lamp(K, (-0.86, -0.22, 1.05), None, 0.95)
    lamp(K, (0.86, -0.22, 1.05), None, 0.95)


PROPS = {
    'mat': (mat, 660, 560, 262, 138), 'spring': (spring, 330, 300, 110, 140), 'house': (house, 640, 560, 190, 132), 'sotdae': (sotdae, 260, 480, 70, 130),
    'lantern': (lantern, 290, 330, 100, 140), 'ginkgo': (ginkgo, 720, 720, 210, 132), 'jangseung': (jangseung, 330, 390, 100, 140), 'scarecrow': (scarecrow, 330, 340, 90, 140),
    'cairn': (cairn, 260, 270, 100, 140), 'reed': (reed, 230, 220, 70, 140), 'rock': (boulder, 220, 170, 75, 140),
    'jar': (jar, 260, 260, 90, 150), 'jar-open': (lambda K: jar(K, True), 340, 280, 95, 150), 'peddler': (peddler, 440, 470, 140, 150),
    'shrine': (shrine, 640, 700, 200, 132), 'mortar': (mortar, 300, 350, 95, 150), 'well': (well, 320, 370, 110, 150), 'dolmen': (dolmen, 660, 520, 220, 145), 'dolmen-open': (lambda K: dolmen(K, True), 700, 480, 220, 145),
    'beacon': (beacon, 220, 330, 60, 140), 'beacon-lit': (lambda K: beacon(K, True), 220, 330, 60, 140), 'tavern': (tavern, 660, 600, 230, 132),
    'grave': (grave, 480, 420, 190, 138), 'grave-open': (lambda K: grave(K, True), 480, 420, 190, 138), 'bamboo': (bamboo, 400, 520, 90, 132),
    'crocks': (crocks, 230, 220, 80, 150), 'stall': (stall, 440, 400, 140, 145),
}
