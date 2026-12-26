"""Small things: ingredient, attack and recipe pictures, and whatever flies across the table."""
import math
import random

from props import berry, salt

T = math.tau


def bowl(K, fill, colour='2f5fa8', r=0.55, heap=0.2, inner='f4efe3'):
    out = K.mat('bowl' + colour, colour, rough=0.18, coat=1.0)
    K.turned([(0, 0.0), (r * 0.45, 0.0), (r * 0.5, 0.08), (r * 0.85, 0.25), (r, 0.52), (r * 1.03, 0.55), (r * 0.96, 0.55), (r * 0.8, 0.3), (0, 0.2)], out)
    if fill:
        K.turned([(r * 0.93, 0.46), (r * 0.7, 0.46 + heap * 0.55), (r * 0.35, 0.46 + heap * 0.92), (0, 0.46 + heap)], fill)


def gochu(K):
    bowl(K, K.mat('powder', 'd2301c', rough=0.95, spots=('f0682e', 30, 0.5, 0.65), bump=(60, 1.0)), 'e8e2d2', heap=0.34)


def pepper(K, colour, hot=False):
    skin = K.mat('skin' + colour, colour, rough=0.12, coat=1.0, sss=0.2)
    stem = K.mat('stem', '6f9a3c', rough=0.6)
    K.tube([(-0.72, -0.18, 0.12), (-0.35, -0.3, 0.2), (0.15, -0.12, 0.24), (0.5, 0.2, 0.26)], 0.045, skin, None, 0.19)
    K.ball((0.52, 0.22, 0.26), 0.195, skin)
    K.tube([(0.56, 0.26, 0.28), (0.72, 0.42, 0.36), (0.80, 0.6, 0.46)], 0.075, stem, None, 0.04)


def capsa(K):
    K.cool()
    glass = K.mat('glass', 'ffffff', rough=0.03, glass=1.0, ior=1.08, coat=0.5)
    lava = K.mat('lava', 'e01208', rough=0.1, glow=0.25, coat=1.0, spots=('ff8a1a', 3, 0.5, 0.7))
    rubber = K.mat('rubber', '2b2326', rough=0.5)
    K.turned([(0, 0.02), (0.38, 0.02), (0.42, 0.08), (0.42, 0.55), (0, 0.58)], lava)
    K.turned([(0.43, 0.0), (0.46, 0.06), (0.46, 0.7), (0.38, 0.86), (0.2, 0.92)], glass)
    K.turned([(0, 0.88), (0.24, 0.88), (0.25, 1.05), (0.14, 1.1), (0.16, 1.4), (0.08, 1.5), (0, 1.52)], rubber)


def cube(K):
    m = K.mat('sugar', 'fffaf0', rough=0.7, sss=0.3, bump=(50, 1.0))
    K.box((0, 0, 0.38), (0.76, 0.76, 0.76), m, rot=(0, 0, 0.62), bevel=0.06)


def floss(K):
    pink = K.mat('floss', 'ffa3c9', rough=1.0, sheen=1.0, sss=0.6, spots=('ffd0e4', 2, 0.4, 0.7))
    stick = K.mat('stick', 'f4e7cf', rough=0.7)
    K.turned([(0, 0), (0.05, 0), (0.05, 0.7), (0, 0.7)], stick)
    K.ball((0, 0, 1.0), 0.48, pink, scale=(1.05, 1.05, 0.95), lump=0.25, freq=2.4)
    K.fur((0, 0, 1.0), 0.5, pink, 5000, 0.09, None, (1.05, 1.05, 0.95), wild=0.9)


def jelly(K):
    j = K.mat('jelly', 'ff5a86', rough=0.04, coat=1.0, sss=0.8, glow=0.12)
    dish = K.mat('dish', 'f4efe3', rough=0.18, coat=1.0)
    K.turned([(0, 0), (0.62, 0.02), (0.72, 0.09), (0.6, 0.06), (0, 0.05)], dish)
    flute = lambda p: type(p)((p.x * (1 + 0.075 * math.cos(math.atan2(p.y, p.x) * 9)), p.y * (1 + 0.075 * math.cos(math.atan2(p.y, p.x) * 9)), p.z))
    K.turned([(0, 0.05), (0.52, 0.06), (0.55, 0.14), (0.44, 0.62), (0.36, 0.72), (0.16, 0.73), (0.1, 0.62), (0, 0.6)], j, seg=108, dent=flute)


def sea(K):
    m = K.mat('grain', 'ffffff', rough=0.25, sss=0.3, coat=0.6)
    rnd = random.Random(4)
    for i in range(46):
        r, a = 0.55 * math.sqrt(rnd.random()), rnd.random() * T
        s = rnd.uniform(0.1, 0.19)
        K.box((math.cos(a) * r, math.sin(a) * r, 0.06 + (0.55 - r) * 0.75 * rnd.random()), (s, s, s), m, rot=(rnd.random(), rnd.random(), rnd.random() * 3), bevel=0.015, seg=2)


def flask(K, colour, cap, label, sq=False):
    glass = K.mat('fluid', colour, rough=0.06, coat=1.0, sss=0.25)
    lid = K.mat('cap', cap, rough=0.3, coat=0.8)
    paper = K.mat('paper', label, rough=0.7)
    K.turned([(0, 0), (0.36, 0.0), (0.4, 0.05), (0.4, 0.72), (0.3, 0.92), (0.15, 1.05), (0.14, 1.2), (0, 1.2)], glass)
    K.turned([(0.41, 0.2), (0.415, 0.22), (0.415, 0.6), (0.41, 0.62)], paper)
    K.turned([(0, 1.18), (0.18, 1.18), (0.18, 1.4), (0.15, 1.43), (0, 1.43)], lid)


def soy(K):
    flask(K, '2a120a', 'd8372b', 'f1e4c4')


def vinegar(K):
    flask(K, 'e9c23a', 'b98a4a', 'fbf6e6')


def crystal(K):
    m = K.mat('crystal', 'cfeaff', rough=0.03, sss=0.5, coat=1.0, glow=0.25)
    for x, y, h, r, tx, ty in ((0, 0.05, 1.15, 0.2, 0, 0), (-0.28, 0, 0.75, 0.16, -0.35, 0.1), (0.27, 0.02, 0.85, 0.17, 0.32, -0.1), (0.08, -0.26, 0.5, 0.14, 0.1, 0.4), (-0.12, -0.24, 0.38, 0.12, -0.2, 0.45)):
        g = K.empty(K.root, (x, y, 0))
        g.rotation_euler = (ty, tx, x * 3)
        o = K.turned([(0, 0), (r, 0), (r, h * 0.74), (0, h)], m, g, seg=6)
        for p in o.data.polygons:
            p.use_smooth = False


def wheel(K, whole=True):
    rind = K.mat('rind', 'ffd21f', rough=0.3, coat=0.5, bump=(20, 0.2))
    pith = K.mat('pith', 'fff6cf', rough=0.6)
    pulp = K.mat('pulp', 'ffe04a', rough=0.12, coat=1.0, sss=0.5, glow=0.12)
    K.turned([(0, 0), (0.56, 0), (0.62, 0.05), (0.62, 0.15), (0.56, 0.2), (0.55, 0.19)], rind, seg=80)
    K.turned([(0, 0.19), (0.56, 0.195)], pith, seg=80)
    for i in range(8):
        a0, a1 = (i + 0.07) / 8 * T, (i + 0.93) / 8 * T
        ring = [(math.cos(a0 + (a1 - a0) * k / 8) * 0.49, math.sin(a0 + (a1 - a0) * k / 8) * 0.49) for k in range(9)]
        mid = (a0 + a1) / 2
        c = (math.cos(mid) * 0.09, math.sin(mid) * 0.09)
        v = [(c[0], c[1], 0.2)] + [(x, y, 0.2) for x, y in ring] + [(c[0] * 2.4 + 0, c[1] * 2.4, 0.245)] + [(x * 0.93, y * 0.93, 0.24) for x, y in ring]
        f = [(10, 11 + k, 12 + k) for k in range(8)] + [(1 + k, 2 + k, 12 + k, 11 + k) for k in range(8)] + [(0, 1, 11, 10), (9, 0, 10, 19)]
        K.mesh(v, f, pulp)


def juice(K):
    rind = K.mat('rind', 'ffd21f', rough=0.3, coat=0.5, bump=(20, 0.2))
    g = K.empty(K.root, (0.05, 0.1, 0.36))
    g.rotation_euler = (0.75, 0, 0)
    root, K.root = K.root, g
    wheel(K)
    K.turned([(0.62, 0.1), (0.6, -0.1), (0.45, -0.38), (0.16, -0.56), (0.1, -0.66), (0, -0.68)], rind, seg=64)
    K.root = root


def kimchi(K):
    leaf = K.mat('leaf', 'e25a2c', rough=0.2, coat=1.0, sss=0.3, spots=('f7c98a', 2.6, 0.5, 0.7))
    rib = K.mat('rib', 'fbe6c0', rough=0.2, coat=1.0, sss=0.4, spots=('e2602c', 5, 0.55, 0.7))
    bowl(K, None, '34463f', 0.62)
    rnd = random.Random(3)
    for i in range(13):
        a, r = i * 2.4, 0.09 * math.sqrt(i) * 1.3
        K.ball((math.cos(a) * r, math.sin(a) * r, 0.5 + (0.3 - r) * 0.7), 0.24, rib if i % 3 == 0 else leaf, scale=(1, 0.75, 0.42), lump=0.5, freq=2.6, seed=i, seg=32)


def kelp(K):
    m = K.mat('kelp', '1f3a28', rough=0.3, coat=0.7, spots=('3f6b41', 3, 0.5, 0.75))
    v, f, n = [], [], 40
    for i in range(n + 1):
        t = i / n
        for j in range(7):
            u = j / 6 - 0.5
            v.append((-0.75 + 1.5 * t, u * 0.7 + 0.1 * math.sin(t * 9), 0.22 + 0.17 * math.sin(t * 15) + 0.1 * abs(u) * math.sin(t * 40 + j)))
            v.append((v[-1][0], v[-1][1], v[-1][2] - 0.05))
    for i in range(n):
        for j in range(6):
            a = (i * 7 + j) * 2
            f += [(a, a + 14, a + 16, a + 2), (a + 1, a + 3, a + 17, a + 15)]
        for j in (0, 6):
            a = (i * 7 + j) * 2
            f.append((a, a + 1, a + 15, a + 14))
    K.mesh(v, f, m)


def anchovy(K):
    side = K.mat('side', 'dfe6ec', rough=0.12, metal=0.9)
    back = K.mat('back', '3f5a74', rough=0.25, coat=0.8)
    eye = K.mat('fisheye', '0d1014', rough=0.05, coat=1.0)
    for k, (x, y, r) in enumerate(((0, 0.28, 0.35), (0.05, -0.2, 0.1))):
        g = K.empty(K.root, (x, y, 0.14 + k * 0.03))
        g.rotation_euler = (0, 0, r)
        K.ball((0, 0, 0), 0.2, side, g, (3.3, 0.8, 0.8))
        K.ball((0, 0.05, 0.05), 0.185, back, g, (3.2, 0.72, 0.72))
        K.ball((0.5, -0.1, 0.09), 0.05, eye, g)
        K.mesh([(-0.6, 0, 0), (-0.92, 0.22, 0.03), (-0.8, 0, 0.02), (-0.92, -0.22, 0.03)], [(0, 1, 2), (0, 2, 3)], back, g)


def pouch(K, colour, band, mark=None):
    m = K.mat('pouch', colour, rough=0.28, coat=0.7)
    b = K.mat('band', band, rough=0.28, coat=0.7)
    g = K.empty(K.root, (0, 0, 0.62))
    g.rotation_euler = (math.radians(-34), 0, 0.14)
    K.box((0, 0, 0), (0.92, 0.36, 0.98), m, g, bevel=0.17, seg=8)
    K.box((0, -0.004, -0.06), (0.926, 0.36, 0.44), b, g, bevel=0.05)
    for z in (-0.53, 0.53):
        K.box((0, 0, z), (0.9, 0.05, 0.14), m, g, bevel=0.015)
    if mark:
        K.ball((0, -0.18, -0.06), 0.15, K.mat('mark', mark, rough=0.4), g, (1, 0.12, 1))


def msg(K):
    pouch(K, 'fbf8f0', 'd8372b', 'fff3d0')


def pack(K):
    pouch(K, '6db7ee', '2f6fc0', 'ffffff')


def foil(K):
    m = K.mat('foil', 'e6e9ee', rough=0.18, metal=1.0, bump=(5, 1.0))
    o = K.ball((0, 0, 0.46), 0.48, m, lump=0.42, freq=3.2, seg=22)
    for p in o.data.polygons:
        p.use_smooth = False


def coupon(K):
    paper = K.mat('ticket', 'ffcf4a', rough=0.6)
    red = K.mat('ink', 'c8372b', rough=0.6)
    white = K.mat('white', 'fff8e4', rough=0.6)
    for i, r in ((0, -0.25), (1, 0.12)):
        g = K.empty(K.root, (0, 0.1 - i * 0.1, 0.08 + i * 0.1))
        g.rotation_euler = (0.1, 0, r)
        K.box((0, 0, 0), (1.35, 0.72, 0.05), paper, g, bevel=0.02)
        K.box((0.42, 0, 0.012), (0.03, 0.66, 0.05), white, g, bevel=0)
        K.box((-0.16, 0, 0.012), (0.75, 0.42, 0.045), red, g, bevel=0.01)
        for s in (-1, 1):
            K.ball((-0.16 + 0.16 * s, 0.07 * s, 0.03), 0.075, white, g, (1, 1, 0.2))
        K.tube([(-0.3, -0.13, 0.036), (-0.02, 0.13, 0.036)], 0.022, white, g)


# ---- attacks
def oil(K):
    K.cool()
    glass = K.mat('glass', 'ffffff', rough=0.03, glass=1.0, ior=1.08, coat=0.5)
    red = K.mat('oil', 'c81a06', rough=0.05, coat=1.0, glow=0.15, spots=('ff6a10', 2.5, 0.45, 0.7))
    cork = K.mat('cork', 'c79a63', rough=0.9)
    K.turned([(0, 0.02), (0.44, 0.02), (0.5, 0.1), (0.48, 0.45), (0.3, 0.7), (0, 0.72)], red)
    K.turned([(0.48, 0.0), (0.54, 0.09), (0.52, 0.47), (0.3, 0.8), (0.15, 0.98), (0.14, 1.25), (0.18, 1.28)], glass)
    K.turned([(0, 1.2), (0.13, 1.2), (0.16, 1.42), (0, 1.44)], cork)


def honey(K):
    jar = K.mat('honey', 'f5a512', rough=0.05, coat=1.0, sss=0.6, glow=0.3)
    lid = K.mat('lid', 'fff1c9', rough=0.5)
    wood = K.mat('wood', 'b97c42', rough=0.6)
    K.turned([(0, 0), (0.42, 0), (0.55, 0.12), (0.58, 0.4), (0.48, 0.7), (0.42, 0.76), (0.42, 0.84), (0.36, 0.84), (0.3, 0.74), (0, 0.74)], jar)
    for x, l in ((-0.2, 0.3), (0.1, 0.42), (0.3, 0.22)):
        K.ball((x, -math.sqrt(max(0, 0.5 ** 2 - x * x)), 0.78 - l * 0.6), 0.07, jar, scale=(1, 0.6, l / 0.07))
    g = K.empty(K.root, (0.05, 0.05, 0.8))
    g.rotation_euler = (0.2, 0.5, 0)
    K.turned([(0, -0.2), (0.05, -0.2), (0.05, 0.9), (0, 0.92)], wood, g)
    for i in range(4):
        K.turned([(0.04, -0.1 + i * 0.09), (0.17, -0.07 + i * 0.09), (0.04, -0.03 + i * 0.09)], wood, g)


def peas(K):
    pod = K.mat('pod', '6cb83a', rough=0.3, coat=0.7, sss=0.3)
    pea = K.mat('pea', '9be04c', rough=0.18, coat=1.0, sss=0.3)
    g = K.empty(K.root, (0, 0, 0.24))
    g.rotation_euler = (0, 0, 0.45)
    for s in (-1, 1):
        K.ball((0, 0.15 * s, -0.02), 0.26, pod, g, (3.0, 0.62, 0.9))
    for i in range(5):
        K.ball(((i - 2) * 0.27, 0, 0.11), 0.17 - abs(i - 2) * 0.02, pea, g)
    K.tube([(0.74, 0, 0.0), (0.88, 0.03, 0.06), (0.98, 0.1, 0.14)], 0.05, pod, g, 0.03)


def wasabi(K):
    m = K.mat('wasabi', '9ccf4a', rough=0.45, coat=0.3, sss=0.4, bump=(16, 0.6))
    for i in range(34):
        t = i / 34
        a, r = t * T * 3.4, 0.46 * (1 - t) ** 0.8
        K.ball((math.cos(a) * r, math.sin(a) * r, 0.12 + t * 0.62), 0.17 * (1 - t * 0.55), m, seg=20)


def fizz(K):
    m = K.mat('bubble', 'e4fff8', rough=0.03, sss=0.3, coat=1.0, glow=0.08)
    t = K.mat('teal', '5fd8c4', rough=0.03, coat=1.0, sss=0.3)
    for x, y, z, r, c in ((0, 0, 0.4, 0.38, m), (-0.42, -0.1, 0.26, 0.24, t), (0.44, 0.05, 0.3, 0.27, m), (0.18, -0.38, 0.18, 0.17, t), (-0.22, -0.4, 0.12, 0.11, m), (-0.18, 0.2, 0.86, 0.19, t), (0.26, 0.15, 0.84, 0.13, m), (0.05, 0.1, 1.14, 0.09, m)):
        K.ball((x, y, z), r, c)


def icicle(K, flat=False):
    m = K.mat('ice', 'a8e0ff', rough=0.03, coat=1.0, sss=0.6, glow=0.22)
    for x, y, h, r in ((0, 0, 1.25, 0.22), (-0.32, 0.02, 0.8, 0.16), (0.3, 0.02, 0.95, 0.17)):
        K.turned([(0, h), (r, h - 0.05), (r * 0.9, h * 0.7), (r * 0.5, h * 0.35), (0, 0)], m, at=(x, y, 1.25 - h), seg=9)


def kernel(K):
    m = K.mat('corn', 'ffb81a', rough=0.1, coat=1.0, sss=0.5)
    w = K.mat('tip', 'fff0c0', rough=0.4)
    for x, y, z, r in ((-0.34, 0.16, 0.3, 0.55), (0.36, 0.18, 0.3, -0.5), (0.02, -0.26, 0.34, 0.08)):
        g = K.empty(K.root, (x, y, z))
        g.rotation_euler = (-0.5, r, 0)
        K.turned([(0, -0.36), (0.09, -0.34), (0.16, -0.2)], w, g)
        K.turned([(0.155, -0.21), (0.27, 0.0), (0.32, 0.16), (0.29, 0.28), (0.16, 0.33), (0.0, 0.29)], m, g, dent=lambda p: type(p)((p.x, p.y * 0.72, p.z)))


def string(K):
    m = K.mat('cheese', 'ffc43a', rough=0.16, coat=1.0, sss=0.5)
    pts = [(math.cos(i / 26 * T * 1.12 + 2.2) * (0.6 - 0.05 * i / 26), math.sin(i / 26 * T * 1.12 + 2.2) * 0.55, 0.1 + 0.1 * i / 26) for i in range(27)]
    K.tube(pts, 0.105, m, None, 0.05)
    K.ball(pts[0], 0.16, m)


# ---- recipes
def heat(K):
    iron = K.mat('iron', '2e3036', rough=0.35, metal=0.7)
    fire = K.mat('fire', 'ff4a00', glow=0.75)
    core = K.mat('core', 'ffc400', glow=1.0)
    K.turned([(0, 0.05), (0.5, 0.05), (0.62, 0.2), (0.66, 0.22), (0.6, 0.22), (0.48, 0.1), (0, 0.1)], iron)
    K.tube([(0.55, -0.25, 0.2), (0.85, -0.4, 0.28), (1.05, -0.5, 0.32)], 0.07, iron)
    for x, y, h, r in ((0, 0.05, 1.0, 0.24), (-0.25, 0, 0.7, 0.18), (0.24, -0.02, 0.75, 0.18)):
        K.turned([(0, 0), (r * 0.9, h * 0.12), (r, h * 0.3), (r * 0.55, h * 0.65), (0, h)], fire, at=(x, y, 0.12), seg=24)
    K.turned([(0, 0), (0.12, 0.06), (0.13, 0.2), (0, 0.5)], core, at=(0, -0.2, 0.14), seg=24)


def knife(K):
    steel = K.mat('steel', 'e9edf2', rough=0.12, metal=1.0)
    wood = K.mat('wood', '5b2f1c', rough=0.35, coat=0.6)
    g = K.empty(K.root, (0, 0, 0.12))
    g.rotation_euler = (0.25, 0, 0.7)
    K.mesh([(-0.3, 0.12, 0), (0.85, 0.12, 0), (0.7, -0.14, 0), (0.35, -0.27, 0), (-0.3, -0.27, 0), (-0.3, 0.12, 0.05), (0.85, 0.12, 0.02), (0.7, -0.14, 0.01), (0.35, -0.27, 0.01), (-0.3, -0.27, 0.01)], [(4, 3, 2, 1, 0), (5, 6, 7, 8, 9), (0, 1, 6, 5), (3, 4, 9, 8), (2, 3, 8, 7), (1, 2, 7, 6), (4, 0, 5, 9)], steel, g, smooth=False)
    K.box((-0.62, 0.0, 0.03), (0.66, 0.2, 0.14), wood, g, bevel=0.06)
    for x in (-0.8, -0.5):
        K.ball((x, 0, 0.1), 0.035, steel, g, (1, 1, 0.4))


def bigbowl(K):
    bowl(K, K.mat('rice', 'fffaf0', rough=0.6, bump=(24, 1.0)), '2f5fa8', 0.72, heap=0.36)


def double(K):
    noodle = K.mat('noodle', 'f8d98a', rough=0.3, coat=0.5, sss=0.4)
    red = K.mat('bowlred', 'c8372b', rough=0.16, coat=1.0)
    for z in (0, 0.34):
        K.turned([(0, z), (0.28, z), (0.32, z + 0.07), (0.55, z + 0.22), (0.64, z + 0.46), (0.58, z + 0.46), (0, z + 0.36)], red)
    rnd = random.Random(2)
    for i in range(16):
        a = i / 16 * T
        r = 0.18 + 0.22 * rnd.random()
        K.tube([(math.cos(a) * r, math.sin(a) * r, 0.78), (math.cos(a + 0.9) * r * 1.1, math.sin(a + 0.9) * r * 1.1, 0.95), (math.cos(a + 1.9) * r, math.sin(a + 1.9) * r, 0.88), (math.cos(a + 2.8) * r * 0.9, math.sin(a + 2.8) * r * 0.9, 0.78)], 0.045, noodle)


def ferment(K):
    clay = K.mat('clay', '6b3420', rough=0.2, coat=0.9, spots=('8f4d2c', 2, 0.4, 0.7))
    cloth = K.mat('cloth', 'f1e8d2', rough=0.9)
    K.turned([(0, 0), (0.34, 0), (0.44, 0.1), (0.6, 0.45), (0.58, 0.72), (0.44, 0.9), (0.48, 0.96), (0, 0.96)], clay)
    K.turned([(0.0, 1.1), (0.45, 1.06), (0.55, 0.98), (0.56, 0.93), (0.5, 0.92)], clay)
    K.turned([(0, 1.1), (0.1, 1.1), (0.12, 1.2), (0, 1.22)], clay)


def touch(K):
    m = K.mat('mitt', 'e2523f', rough=0.95, sheen=0.5, spots=('f7d9b8', 5, 0.55, 0.57))
    cuff = K.mat('cuff', 'fff3dc', rough=0.95)
    g = K.empty(K.root, (0, 0.05, 0.5))
    g.rotation_euler = (-0.55, 0.12, 0)
    K.ball((0, 0, 0.18), 0.42, m, g, (0.95, 0.5, 1.15))
    K.ball((0, 0, -0.18), 0.38, m, g, (0.95, 0.52, 0.9))
    o = K.ball((-0.42, 0, -0.02), 0.2, m, g, (0.8, 0.8, 1.35))
    o.rotation_euler = (0, -0.6, 0)
    K.box((0, 0, -0.5), (0.82, 0.46, 0.2), cuff, g, bevel=0.08)


def warm(K):
    body = K.mat('flask', '2f8f7a', rough=0.25, coat=0.9)
    steel = K.mat('steel', 'e4e7ec', rough=0.18, metal=1.0)
    K.turned([(0, 0), (0.36, 0), (0.4, 0.05), (0.4, 0.95), (0.34, 1.06)], body)
    K.turned([(0.405, 0.12), (0.42, 0.15), (0.42, 0.22), (0.405, 0.25)], steel)
    K.turned([(0.34, 1.04), (0.38, 1.08), (0.34, 1.4), (0.28, 1.45), (0, 1.46)], steel)
    K.tube([(0.38, 0, 0.85), (0.72, 0, 0.85), (0.7, 0, 0.35), (0.38, 0, 0.35)], 0.06, steel)


def slip(K):
    m = K.mat('drop', 'ffc21f', rough=0.02, coat=1.0, sss=0.7, glow=0.35)
    K.turned([(0, 0.0), (0.3, 0.06), (0.44, 0.26), (0.42, 0.48), (0.26, 0.78), (0.1, 1.08), (0, 1.26)], m)
    K.ball((0.5, -0.32, 0.1), 0.14, m, scale=(1.2, 1, 0.7))


# ---- things that fly or lie about
def burr(K, colour, r=0.46):
    m = K.mat('candy' + colour, colour, rough=0.2, coat=1.0, sss=0.5, glow=0.3)
    n = 15
    dirs = [(math.sqrt(1 - (1 - 2 * (i + 0.5) / n) ** 2) * math.cos(i * 2.39996), math.sqrt(1 - (1 - 2 * (i + 0.5) / n) ** 2) * math.sin(i * 2.39996), 1 - 2 * (i + 0.5) / n) for i in range(n)]
    o = K.ball((0, 0, 0.5), r * 0.8, m, seg=64)
    for v in o.data.vertices:
        d = v.co.normalized()
        best = max(d.x * a + d.y * b + d.z * c for a, b, c in dirs)
        v.co = v.co * (1 + 0.42 * max(0, (best - 0.86) / 0.14) ** 1.3)
    return o


def coin(K):
    gold = K.mat('gold', 'ffc62e', rough=0.3, metal=0.35, coat=0.8, glow=0.12)
    foil_ = K.mat('foil2', 'fff0b0', rough=0.3, coat=0.8, glow=0.2)
    g = K.empty(K.root, (0, 0, 0.45))
    g.rotation_euler = (0.5, 0.2, 0)
    K.turned([(0, -0.07), (0.44, -0.07), (0.48, -0.03), (0.48, 0.03), (0.44, 0.07), (0.38, 0.05), (0, 0.05)], gold, g, seg=48)
    K.turned([(0, 0.10), (0.2, 0.09), (0.24, 0.05)], foil_, g, seg=5)


def spoon(K):
    m = K.mat('silver', 'eef0f4', rough=0.08, metal=1.0)
    g = K.empty(K.root, (0, 0, 0.2))
    g.rotation_euler = (0.2, 0, 0.7)
    K.ball((0.42, 0, 0), 0.3, m, g, (1.25, 0.85, 0.28))
    K.tube([(0.1, 0, 0.0), (-0.3, 0, 0.1), (-0.85, 0, 0.06)], 0.06, m, g, 0.085)


def foam(K):
    m = K.mat('foam', 'f2fffb', rough=0.08, sss=0.4, coat=1.0)
    for x, y, z, r in ((0, 0, 0.5, 0.34), (0.3, 0.1, 0.42, 0.22), (-0.28, -0.06, 0.45, 0.24), (0.06, -0.26, 0.42, 0.2), (-0.05, 0.25, 0.62, 0.18)):
        K.ball((x, y, z), r, m)


def spike(K, colour, l=0.95, r=0.16):
    m = K.mat('spike' + colour, colour, rough=0.04, coat=1.0, sss=0.5, glow=0.35)
    g = K.empty(K.root, (-0.4, 0, 0.5))
    g.rotation_euler = (0, math.pi / 2, 0)
    K.turned([(0, -0.1), (r, 0.02), (r * 0.9, l * 0.3), (r * 0.45, l * 0.7), (0, l)], m, g, seg=8)


def puff(K):
    m = K.mat('puffed', 'fff4d6', rough=0.6, sss=0.4)
    s = K.mat('hull', 'c97a2a', rough=0.4)
    for i in range(6):
        a = i * 2.4
        K.ball((math.cos(a) * 0.2, math.sin(a) * 0.2, 0.5 + 0.12 * math.sin(i * 1.7)), 0.23, m, lump=0.3, seed=i, seg=28)
    K.ball((0, 0, 0.36), 0.16, s)


def grain(K):
    K.box((0, 0, 0.5), (0.42, 0.42, 0.42), K.mat('salt', 'ffffff', rough=0.12, sss=0.4, coat=1.0, glow=0.3), rot=(0.5, 0.4, 0.3), bevel=0.04)


def pea(K):
    K.ball((0, 0, 0.5), 0.36, K.mat('pea', '9be04c', rough=0.12, coat=1.0, sss=0.3, glow=0.15))


def blob(K):
    K.ball((0, 0, 0.5), 0.34, K.mat('honey', 'ffab14', rough=0.04, coat=1.0, sss=0.6, glow=0.4), lump=0.25)


def spit(K):
    m = K.mat('spit', 'b6ff2e', rough=0.3, glow=1.6)
    K.ball((0, 0, 0.5), 0.33, m, lump=0.25, freq=3)


def shard(K):
    m = K.mat('shard', 'bfe9ff', rough=0.03, sss=0.5, coat=1.0, glow=0.35)
    o = K.ball((0, 0, 0.5), 0.36, m, scale=(1, 0.6, 0.5), lump=0.6, freq=2, seg=7)
    for p in o.data.polygons:
        p.use_smooth = False


ICONS = {
    'gochu': gochu, 'cheong': lambda K: pepper(K, '4a9a34'), 'capsa': capsa, 'cube': cube, 'floss': floss, 'jelly': jelly, 'sea': sea, 'soy': soy, 'crystal': crystal, 'juice': juice,
    'kimchi': kimchi, 'vinegar': vinegar, 'kelp': kelp, 'anchovy': anchovy, 'msg': msg, 'foil': foil, 'pack': pack, 'coupon': coupon,
    'salt': salt, 'oil': oil, 'honey': honey, 'lemon': wheel, 'peas': peas, 'wasabi': wasabi, 'fizz': fizz, 'icicle': icicle, 'kernel': kernel, 'string': string,
    'heat': heat, 'knife': knife, 'bowl': bigbowl, 'double': double, 'ferment': ferment, 'touch': touch, 'warm': warm, 'slip': slip, 'hot': lambda K: pepper(K, 'e0261a'),
}
BITS = {
    'star0': lambda K: burr(K, 'ff8fb8'), 'star1': lambda K: burr(K, 'ffe27a'), 'star2': lambda K: burr(K, '9fe3c4'), 'star3': lambda K: burr(K, 'fff6ea'), 'star4': lambda K: burr(K, '9cc9ff'),
    'coin': coin, 'spoon': spoon, 'foam': foam, 'ice': lambda K: spike(K, 'a8e0ff'), 'puff': puff, 'grain': grain, 'pea': pea, 'blob': blob, 'spit': spit, 'shard': shard, 'slice': wheel, 'treat': berry,
}
