"""Small things: pictures of treasures, weapons and training, and whatever flies across the hill."""
import math
import random

from mathutils import Vector
from props import jar, stone

T = math.tau
GOLD = lambda K: K.mat('gold', 'f2b430', rough=0.24, metal=1.0)
WOOD = lambda K, c='a06a3a': K.mat('wood' + c, c, rough=0.5, coat=0.25, bump=(12, 0.4))
ROPE = lambda K, c='d9bd78': K.mat('rope' + c, c, rough=0.95, bump=(30, 0.6))


def knot(K, at, m, par=None, k=1.0):  # a hanging tassel under a round knot
    x, y, z = at
    K.ball(at, 0.075 * k, m, par, seg=20)
    for i in range(9):
        a = i * 2.4
        K.tube([(x, y, z - 0.04 * k), (x + math.cos(a) * 0.05 * k, y + math.sin(a) * 0.05 * k, z - 0.22 * k), (x + math.cos(a) * 0.065 * k, y + math.sin(a) * 0.065 * k, z - 0.42 * k)], 0.020 * k, m, par, 0.026 * k)


def slab(K, pts, y, thick, m, par=None, bevel=0.02):  # a flat shape cut in the x-z plane
    n = len(pts)
    o = K.mesh([(x, y - thick / 2, z) for x, z in pts] + [(x, y + thick / 2, z) for x, z in pts], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)], m, par, smooth=False)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL')
        b.width, b.segments = bevel, 3
    return o


def tilt(K, at=(0, 0, 0.6), rot=(-0.66, 0, 0)):  # faces the camera
    g = K.empty(K.root, at)
    g.rotation_euler = rot
    return g


# ---- treasures
def flint(K):
    st, steel, fire, core = K.mat('flint', '4b5566', rough=0.35, coat=0.4, spots=('8893a6', 3, 0.45, 0.7), bump=(5, 0.9)), K.mat('steel', 'aeb7c2', rough=0.25, metal=1.0), K.mat('fire', 'ff5a0a', rough=0.5, glow=1.0), K.mat('core', 'ffc83a', rough=0.5, glow=1.4)
    K.ball((-0.32, 0.0, 0.30), 0.36, st, scale=(1.1, 0.8, 0.8), lump=0.55, freq=1.6, seed=3, seg=12, )
    g = tilt(K, (0.36, 0.02, 0.44), (-0.5, 0.5, 0))
    K.tube([(-0.30, 0, 0.0), (-0.36, 0, 0.18), (-0.10, 0, 0.30), (0.20, 0, 0.26), (0.36, 0, 0.10), (0.28, 0, -0.05)], 0.075, steel, g)
    for i in range(7):
        a = i / 7 * T
        K.turned([(0, 0), (0.075, 0.06), (0.05, 0.22), (0, 0.42 + 0.12 * (i % 2))], core if i % 2 else fire, at=(-0.02, -0.18, 0.62), seg=10).rotation_euler = (math.sin(a) * 1.5, math.cos(a) * 1.5, 0)
    K.ball((-0.02, -0.18, 0.62), 0.13, core, seg=20)


def ribbon(K):
    red, dark = K.mat('silk', 'd81f2a', rough=0.4, sheen=0.7, coat=0.15), GOLD(K)
    g = tilt(K, (0, 0, 0.70))
    for s in (-1, 1):
        w = 0.17
        v, f = [], []
        n = 22
        for i in range(n):
            t = i / (n - 1)
            cx, cz = s * (0.10 + 0.24 * t + 0.10 * math.sin(t * 5)), -1.05 * t + 0.05 * math.sin(t * 4)
            y = -0.09 * math.sin(t * 7 + s)
            point = 0.16 if i == n - 1 else 0
            v += [(cx - w, y, cz), (cx, y - 0.02, cz - point), (cx + w, y, cz)]
        f = [(3 * i + q, 3 * i + q + 1, 3 * i + q + 4, 3 * i + q + 3) for i in range(n - 1) for q in range(2)]
        K.mesh(v, f, red, g).modifiers.new('s', 'SOLIDIFY').thickness = 0.03
        K.ball((s * 0.30, -0.03, 0.10), 0.26, red, g, (1.15, 0.55, 0.72), seg=30)
        for z in (-0.40, -0.62):
            K.ball((s * (0.10 + 0.24 * -z / 1.05 + 0.10 * math.sin(-z / 1.05 * 5)), -0.14, z), 0.06, dark, g, (1, 0.4, 1), seg=16)
    K.ball((0, -0.10, 0.06), 0.15, red, g, (0.85, 0.8, 1.05), seg=24)
    K.ball((0, -0.23, 0.06), 0.06, dark, g, (1, 0.5, 1), seg=20)



def vow(K, colour):  # a strip of cloth tied round a twig of the spirit tree, both ends hanging
    silk, edge = K.mat('silk', colour, rough=0.62, sheen=0.6), K.mat('hem', 'fff6df' if colour != 'e4eeff' else 'c8962e', rough=0.8)
    g = tilt(K, (0, 0, 0.74), (-0.5, 0, 0))
    K.tube([(-0.62, 0.05, 0.20), (-0.25, 0.02, 0.27), (0.18, 0.03, 0.24), (0.62, 0.06, 0.33)], 0.050, WOOD(K, '7a5032'), g)
    K.tube([(0.22, 0.03, 0.25), (0.36, 0.0, 0.40), (0.44, 0.0, 0.52)], 0.028, WOOD(K, '7a5032'), g)
    for s, l, w in ((-1, 0.98, 0.150), (1, 1.22, 0.165)):
        n, v, hem = 30, [], []
        for i in range(n):
            t = i / (n - 1)
            cx, z, y = s * (0.05 + 0.26 * t + 0.050 * math.sin(t * 6.5 + s)), 0.20 - l * t, -0.11 - 0.09 * math.sin(t * 7.5 + s * 1.3)
            half, turn = w * (0.45 + 0.55 * min(1, t * 3.2)), 0.55 * math.sin(t * 5 + s)
            row = [(cx + half * q, y + half * q * turn, z + (0.10 * (1 - abs(q)) if i == n - 1 else 0)) for q in (-1, -0.5, 0, 0.5, 1)]
            v += row
            hem.append((row[0], row[4]))
        K.mesh(v, [(5 * i + q, 5 * i + q + 1, 5 * i + q + 6, 5 * i + q + 5) for i in range(n - 1) for q in range(4)], silk, g).modifiers.new('s', 'SOLIDIFY').thickness = 0.022
        for e in (0, 1):
            K.tube([(p[e][0], p[e][1] - 0.012, p[e][2]) for p in hem[::3]], 0.010, edge, g)
    K.ball((0, -0.09, 0.22), 0.145, silk, g, (1.0, 0.85, 1.12), seg=30)
    K.turned([(0.10, -0.10), (0.125, -0.05), (0.125, 0.05), (0.10, 0.10)], silk, g, (0.0, 0.02, 0.25), seg=30).rotation_euler = (0, math.pi / 2, 0)


VOWS = {'dmg': 'e4eeff', 'rate': 'f0b01e', 'size': '2f74cc', 'hp': '3d9a68'}  # as in goods.js


def rocket(K):  # singijeon: a paper tube of powder tied to an arrow
    paper, red, steel, fire, core, feather = K.mat('paper', 'f0dfb8', rough=0.8), K.mat('red', 'c8281e', rough=0.6), K.mat('steel', 'b9c2cc', rough=0.25, metal=1.0), K.mat('fire', 'ff4a08', rough=0.5, glow=0.9), K.mat('core', 'ffc83a', rough=0.5, glow=1.4), K.mat('feather', 'fffaf0', rough=0.9)
    g = K.empty(K.root, (0.02, 0, 0.42))
    g.rotation_euler = (0, 0.95, -0.25)
    K.turned([(0, -0.85), (0.030, -0.85), (0.030, 0.72), (0, 0.72)], WOOD(K), g, seg=16)
    K.turned([(0.09, 0.68), (0.06, 0.78), (0, 1.02)], steel, g, seg=4)
    K.turned([(0, 0.0), (0.135, 0.0), (0.135, 0.55), (0.06, 0.62), (0, 0.62)], paper, g, (0, -0.15, 0), seg=30)
    for z in (0.05, 0.27, 0.48):
        K.turned([(0.14, z), (0.15, z + 0.02), (0.15, z + 0.06), (0.14, z + 0.08)], red, g, (0, -0.15, 0), seg=30)
    for a in (0, 2.1, 4.2):
        K.box((math.cos(a) * 0.09, math.sin(a) * 0.09, -0.74), (0.15, 0.014, 0.24), feather, g, (0, 0, a), bevel=0.0)
    K.turned([(0, -0.62), (0.05, -0.45), (0.13, -0.15), (0.10, 0.0), (0, 0.0)], fire, g, (0, -0.15, 0), seg=20)
    K.turned([(0, -0.38), (0.07, -0.12), (0.06, 0.0), (0, 0.0)], core, g, (0, -0.24, 0), seg=16)


def shoe(K, at, turn, sole, top, trim, straw=False):
    g = K.empty(K.root, at)
    g.rotation_euler = (0, 0, turn)
    K.ball((0, 0, 0.09), 0.30, sole, g, (0.62, 1.42, 0.24), seg=36)
    if straw:
        for i in range(9):
            y = -0.30 + i * 0.075
            K.tube([(-0.17, y, 0.13), (0, y - 0.02, 0.15), (0.17, y, 0.13)], 0.026, top, g)
        for s in (-1, 1):
            K.tube([(0, -0.40, 0.20), (s * 0.15, -0.18, 0.27), (s * 0.19, 0.12, 0.25), (s * 0.12, 0.36, 0.30), (0, 0.42, 0.32)], 0.033, trim, g)
            for y in (-0.18, -0.02, 0.14):
                K.tube([(s * 0.17, y, 0.12), (s * 0.17, y + 0.03, 0.26)], 0.018, top, g)
        K.tube([(0, 0.42, 0.10), (0, 0.44, 0.34)], 0.05, top, g)
        K.ball((0, -0.40, 0.16), 0.09, top, g, (1.2, 0.8, 0.9), seg=18)
    else:
        K.turned([(0.265, 0.08), (0.29, 0.14), (0.265, 0.27), (0.20, 0.30), (0.185, 0.27)], top, g, seg=50).scale = (0.64, 1.42, 1)
        K.ball((0, -0.30, 0.18), 0.155, top, g, (1.0, 1.0, 0.85), seg=30)
        K.tube([(0, -0.42, 0.22), (0, -0.50, 0.32), (0, -0.46, 0.38)], 0.05, trim, g, 0.018)
        for i, c in enumerate(('ffe07a', 'ff8fb0', 'fffaf0', 'ff8fb0', 'ffe07a')):
            a = i / 5 * T
            K.ball((math.cos(a) * 0.055, -0.38, 0.27 + math.sin(a) * 0.045), 0.035, K.mat('petal' + c, c, rough=0.5), g, seg=12)
        K.tube([(-0.165, -0.10, 0.29), (-0.17, 0.25, 0.30), (0, 0.38, 0.30), (0.17, 0.25, 0.30), (0.165, -0.10, 0.29)], 0.022, trim, g)


def sandals(K):
    sole, top, trim = ROPE(K, 'b98f48'), ROPE(K, 'dcb663'), ROPE(K, 'efd693')
    shoe(K, (-0.27, 0.05, 0), 0.30, sole, top, trim, True)
    shoe(K, (0.27, -0.03, 0.02), 0.62, sole, top, trim, True)


def plank(K):  # the seesaw that throws you over the wall
    st, mat_ = WOOD(K, 'c08a4c'), ROPE(K)
    K.turned([(0, -0.30), (0.17, -0.30), (0.17, 0.30), (0, 0.30)], mat_, at=(0, 0, 0.17), seg=30).rotation_euler = (math.pi / 2, 0, 0)
    g = K.empty(K.root, (0, 0, 0.38))
    g.rotation_euler = (0, -0.34, 0)
    K.box((0, 0, 0), (1.75, 0.36, 0.09), st, g, bevel=0.03)
    for s, c in ((-1, 'd8332e'), (1, '2f66b0')):
        K.box((s * 0.74, 0, 0.005), (0.20, 0.37, 0.095), K.mat('end' + c, c, rough=0.6), g, bevel=0.02)
    up = K.mat('up', 'fff0b0', rough=0.5, glow=0.6)
    for i in range(3):
        K.turned([(0, 0.24), (0.13, 0.05), (0.05, 0.05), (0.05, -0.10), (0, -0.10)], up, at=(0.62, -0.05, 0.92 + i * 0.26), seg=4).scale = (1 - i * 0.18,) * 3


def tteok(K):  # the mallet and the block
    w, cake = WOOD(K, 'b0763c'), K.mat('cake', 'fffaf0', rough=0.5, sss=0.4)
    K.box((0, 0.05, 0.16), (1.15, 0.72, 0.28), WOOD(K, '8a5a30'), bevel=0.06)
    K.ball((-0.05, 0.0, 0.36), 0.32, cake, scale=(1.2, 0.85, 0.42), lump=0.2, seg=36)
    g = K.empty(K.root, (0.05, -0.05, 0.78))
    g.rotation_euler = (0, 0.45, 0.3)
    K.turned([(0, -0.38), (0.19, -0.38), (0.215, -0.34), (0.215, 0.34), (0.19, 0.38), (0, 0.38)], w, g, seg=36).rotation_euler = (0, math.pi / 2, 0)
    K.tube([(0, 0, 0), (0.04, 0.1, 0.45), (0.02, 0.16, 0.86)], 0.052, WOOD(K, 'd2a062'), g)
    for s in (-1, 1):
        K.turned([(0.205, -0.03), (0.225, -0.02), (0.225, 0.02), (0.205, 0.03)], GOLD(K), g, (s * 0.27, 0, 0), seg=36).rotation_euler = (0, math.pi / 2, 0)


def dagger(K):  # eunjangdo, a small silver knife with its tassel
    silver, blade, red, blue = K.mat('silver', 'd7dde4', rough=0.22, metal=1.0, bump=(20, 0.3)), K.mat('blade', 'f4f8ff', rough=0.12, metal=1.0), K.mat('tassel', 'e0263a', rough=0.6, sheen=0.6), K.mat('enamel', '2b6fd0', rough=0.15, coat=1.0)
    g = tilt(K, (0, 0, 0.55), (-0.66, 0.75, 0))
    slab(K, [(-0.085, 0.10), (0.085, 0.10), (0.085, 0.72), (0.03, 0.95), (-0.085, 0.70)], 0, 0.045, blade, g)
    K.turned([(0, -0.62), (0.08, -0.60), (0.12, -0.50), (0.105, -0.05), (0.13, 0.05), (0.13, 0.10), (0, 0.10)], silver, g, seg=8)
    for z in (-0.46, -0.10):
        K.turned([(0.115, z), (0.135, z + 0.02), (0.135, z + 0.06), (0.115, z + 0.08)], GOLD(K), g, seg=30)
    K.ball((0, -0.11, -0.25), 0.07, enamel := blue, g, (1, 0.5, 1.4), seg=20)
    K.tube([(-0.12, 0, -0.10), (-0.30, -0.04, -0.12), (-0.40, -0.02, -0.28)], 0.022, red, g)
    knot(K, (-0.42, -0.02, -0.34), red, g, 1.1)


def sword(K):  # saingeom, a straight blade with stars inlaid
    blade, black, red = K.mat('blade', 'cfe0f2', rough=0.14, metal=1.0), K.mat('grip', '2a2530', rough=0.6, bump=(30, 0.5)), K.mat('tassel', 'd8263a', rough=0.6, sheen=0.6)
    g = tilt(K, (0.02, 0, 0.58), (-0.66, 0.72, 0))
    slab(K, [(-0.10, -0.15), (0.10, -0.15), (0.10, 0.88), (0, 1.08), (-0.10, 0.88)], 0, 0.06, blade, g, 0.028)
    stars = [(0.0, 0.78), (0.045, 0.62), (-0.03, 0.48), (0.03, 0.34), (-0.045, 0.20), (0.04, 0.08), (0.0, -0.04)]
    for i, (x, z) in enumerate(stars):
        K.ball((x, -0.035, z), 0.026, GOLD(K), g, (1, 0.5, 1), seg=12)
        if i:
            K.tube([(stars[i - 1][0], -0.032, stars[i - 1][1]), (x, -0.032, z)], 0.007, GOLD(K), g)
    K.ball((0, 0, -0.20), 0.17, GOLD(K), g, (1.35, 0.6, 0.42), seg=30)
    K.turned([(0, -0.68), (0.065, -0.68), (0.072, -0.45), (0.065, -0.22), (0, -0.22)], black, g, seg=20)
    K.ball((0, 0, -0.70), 0.10, GOLD(K), g, (1, 0.8, 0.8), seg=24)
    K.tube([(0, 0, -0.76), (0.10, -0.04, -0.86)], 0.018, red, g)
    knot(K, (0.12, -0.04, -0.88), red, g, 0.8)


def disc(K, par, at, r, m, rot=(0, 0, 0)):  # one brass coin with a square hole
    g = K.empty(par, at)
    g.rotation_euler = rot
    n, v, f = 48, [], []
    ring = lambda q, sq, z: [((max(abs(math.cos(i / n * T)), abs(math.sin(i / n * T))) ** -1 if sq else 1) * q * math.cos(i / n * T + math.pi / 4 * 0), (max(abs(math.cos(i / n * T)), abs(math.sin(i / n * T))) ** -1 if sq else 1) * q * math.sin(i / n * T), z) for i in range(n)]
    h = r * 0.11
    loops = [ring(r * 0.23, True, h), ring(r * 0.32, True, h * 1.35), ring(r * 0.36, True, h), ring(r * 0.80, False, h), ring(r * 0.85, False, h * 1.45), ring(r, False, h * 1.45), ring(r * 1.02, False, 0), ring(r, False, -h), ring(r * 0.23, True, -h)]
    for l in loops:
        v += l
    k = len(loops)
    f = [(a * n + i, a * n + (i + 1) % n, ((a + 1) % k) * n + (i + 1) % n, ((a + 1) % k) * n + i) for a in range(k) for i in range(n)]
    K.mesh(v, f, m, g, smooth=False)
    for i in range(4):  # the four characters, only as marks
        a = i * T / 4
        x, y = math.cos(a) * r * 0.58, math.sin(a) * r * 0.58
        for q in (-1, 0, 1):
            K.box((x, y + q * r * 0.085, h * 1.1), (r * (0.24 - 0.06 * abs(q)), r * 0.036, h * 0.5), m, g, bevel=0.0)
        K.box((x, y, h * 1.1), (r * 0.04, r * 0.24, h * 0.5), m, g, bevel=0.0)
    return g


def coins(K):
    brass, red = K.mat('brass', 'e0a73a', rough=0.30, metal=1.0, spots=('b0792a', 4, 0.5, 0.7)), K.mat('tassel', 'd8263a', rough=0.6, sheen=0.6)
    for i in range(7):
        disc(K, K.root, (-0.42 + i * 0.13, 0.05 * math.sin(i), 0.42), 0.34, brass, (0.25 + 0.1 * (i % 2), 1.05, 0.12 * math.sin(i * 2)))
    disc(K, K.root, (0.30, -0.46, 0.05), 0.30, brass, (-0.10, 0.05, 0.4))
    K.tube([(-0.75, 0, 0.42), (-0.55, 0, 0.44), (0.50, 0, 0.42), (0.74, -0.08, 0.34)], 0.032, red)
    knot(K, (0.78, -0.10, 0.34), red, None, 1.0)
    knot(K, (-0.78, 0.0, 0.42), red, None, 1.0)


def blossom(K, at, r, m, eye, par=None, face=(0, -0.6, 0.8)):
    n = Vector(face).normalized()
    u = n.cross(Vector((0, 0, 1))).normalized()
    w = u.cross(n)
    for i in range(5):
        a = i / 5 * T
        c = Vector(at) + (u * math.cos(a) + w * math.sin(a)) * r * 0.62
        K.ball(tuple(c), r * 0.50, m, par, (1, 1, 0.42), seg=16).rotation_euler = n.to_track_quat('Z', 'Y').to_euler()
    K.ball(tuple(Vector(at) + n * r * 0.18), r * 0.24, eye, par, seg=12)


def peach(K):  # a branch turned east, feared by ghosts
    bark, pink, eye, leaf = K.mat('bark', '5b4030', rough=0.9, bump=(10, 0.8)), K.mat('petal', 'ff9dbb', rough=0.5, sss=0.4), K.mat('eye', 'e8b030', rough=0.5), K.mat('leaf', '5f9a4a', rough=0.5)
    K.tube([(-0.72, 0.0, 0.10), (-0.35, 0.05, 0.34), (0.05, 0.0, 0.48), (0.42, 0.10, 0.80), (0.66, 0.05, 1.10)], 0.075, bark, None, 0.032)
    K.tube([(-0.18, 0.03, 0.42), (-0.30, 0.05, 0.72), (-0.22, 0.05, 1.00)], 0.040, bark, None, 0.018)
    K.tube([(0.10, 0.0, 0.50), (0.42, -0.10, 0.52), (0.68, -0.12, 0.44)], 0.040, bark, None, 0.018)
    for i, (x, y, z, r) in enumerate(((-0.22, -0.05, 1.02, 0.19), (-0.34, -0.08, 0.68, 0.21), (0.02, -0.12, 0.60, 0.22), (0.38, -0.02, 0.86, 0.23), (0.66, -0.05, 1.14, 0.17), (0.68, -0.20, 0.44, 0.19), (0.36, -0.20, 0.50, 0.15), (-0.48, -0.10, 0.32, 0.15))):
        blossom(K, (x, y, z), r, pink, eye, None, (0.3 * math.sin(i * 2), -0.7, 0.7))
    for x, z, a in ((0.55, 0.92, 0.5), (0.18, 0.75, -0.6), (-0.10, 0.88, 0.8), (0.52, 0.36, 1.9)):
        K.ball((x, -0.05, z), 0.12, leaf, scale=(0.40, 0.14, 1.35), seg=18).rotation_euler = (0, a, 0)


def ginseng(K):
    root, leaf, red = K.mat('root', 'e6c690', rough=0.7, sss=0.2, spots=('c79c5c', 4, 0.45, 0.68), bump=(9, 0.6)), K.mat('leaf', '4f9440', rough=0.5), K.mat('berry', 'e0261c', rough=0.2, coat=0.8, glow=0.1)
    g = tilt(K, (0, 0, 0.52), (-0.55, 0.12, 0))
    K.ball((0, 0, 0.02), 0.22, root, g, (1, 0.9, 1.35), lump=0.18, seg=30)
    for x, a, l in ((-0.10, -0.35, 0.62), (0.11, 0.30, 0.66), (0.0, 0.05, 0.50)):
        K.tube([(x, 0, -0.14), (x + a * 0.5, -0.02, -0.38), (x + a * 0.55, 0, -0.14 - l)], 0.105, root, g, 0.016)
    for s in (-1, 1):
        K.tube([(s * 0.17, 0, 0.08), (s * 0.40, -0.04, -0.02), (s * 0.55, 0, -0.18)], 0.062, root, g, 0.012)
    K.tube([(0, 0, 0.24), (0.02, 0, 0.42), (0, 0, 0.62)], 0.032, leaf, g, 0.022)
    for i in range(5):
        a = (i - 2) * 0.62
        K.ball((math.sin(a) * 0.30, 0.02, 0.60 + math.cos(a) * 0.22), 0.20, leaf, g, (0.50, 0.12, 1.15), seg=20).rotation_euler = (0, a, 0)
    for i in range(9):
        K.ball((math.cos(i * 2.4) * 0.028 * i ** 0.5 * 1.2, -0.10, 0.62 + math.sin(i * 2.4) * 0.035 * i ** 0.5), 0.042, red, g, seg=12)


def thorn(K):  # kalopanax, hung over the door
    bark, th, red = K.mat('bark', '6b6a5c', rough=0.9, bump=(9, 0.7)), K.mat('thorn', 'd8c79a', rough=0.5), K.mat('tie', 'd8263a', rough=0.6)
    rnd = random.Random(3)
    for a, y in ((0.55, 0.05), (-0.55, -0.06), (0.05, -0.16)):
        g = tilt(K, (0, y, 0.55), (-0.5, a, 0))
        K.turned([(0, -0.72), (0.085, -0.72), (0.080, 0.72), (0, 0.72)], bark, g, seg=20)
        for i in range(17):
            z, t = -0.66 + i * 0.082, rnd.uniform(0, T)
            c = K.turned([(0.045, 0), (0.026, 0.09), (0, 0.19)], th, g, (math.cos(t) * 0.07, math.sin(t) * 0.07, z), seg=10)
            c.rotation_euler = Vector((math.cos(t), math.sin(t), 0.25)).to_track_quat('Z', 'Y').to_euler()
    K.ball((0, -0.12, 0.56), 0.15, red, scale=(1.2, 0.9, 0.7), seg=24)
    knot(K, (0.02, -0.28, 0.46), red, None, 1.0)


def inkstone(K):
    st, ink, stick = K.mat('slate', '3a4250', rough=0.4, coat=0.3, bump=(14, 0.3)), K.mat('ink', '0b0d18', rough=0.04, coat=1.0), K.mat('stick', '1c1a22', rough=0.35)
    K.box((0, 0, 0.12), (0.92, 1.20, 0.22), st, bevel=0.07, seg=3)
    K.ball((0, -0.06, 0.24), 0.38, ink, scale=(1.0, 1.10, 0.10), seg=40)
    K.ball((0, 0.40, 0.23), 0.20, ink, scale=(1.7, 0.75, 0.16), seg=30)
    K.tube([(-0.42, 0.52, 0.26), (-0.2, 0.57, 0.30), (0, 0.54, 0.28), (0.2, 0.57, 0.30), (0.42, 0.52, 0.26)], 0.055, st)
    g = K.empty(K.root, (0.14, -0.10, 0.52))
    g.rotation_euler = (0.25, 0.35, 0.3)
    K.box((0, 0, 0), (0.17, 0.12, 0.58), stick, g, bevel=0.02)
    K.box((0, -0.065, 0.08), (0.10, 0.01, 0.30), GOLD(K), g, bevel=0.0)


def feather(K):  # a magpie's: black, white and blue
    black, white, blue, quill = K.mat('black', '15182a', rough=0.35, sheen=0.5), K.mat('white', 'fbfaf4', rough=0.7), K.mat('blue', '2558c8', rough=0.25, coat=0.5), K.mat('quill', 'efe6d2', rough=0.5)
    for a, k, x in ((0.55, 1.0, -0.04), (-0.35, 0.82, 0.10)):
        g = tilt(K, (x, 0.10 if k < 1 else -0.05, 0.50), (-0.66, a, 0))
        g.scale = (k,) * 3
        for s in (-1, 1):
            for i in range(24):
                t = i / 23
                w = 0.25 * math.sin(math.pi * (0.10 + 0.86 * t)) ** 0.7
                z = -0.38 + t * 1.08
                m = black if t > 0.72 else blue if t > 0.36 else white
                K.mesh([(0, 0, z), (0, 0, z + 0.055), (s * w, 0.02, z + 0.19), (s * w, 0.02, z + 0.12)], [(0, 1, 2, 3)], m, g, smooth=False).modifiers.new('s', 'SOLIDIFY').thickness = 0.012
        K.tube([(0, -0.012, -0.72), (0, -0.012, 0.1), (0, -0.012, 0.74)], 0.024, quill, g, 0.008)


def pearl(K):  # yeouiju, held in a dragon's cloud
    ball, cloud, fire = K.mat('pearl', '6a4be0', rough=0.06, coat=1.0, sss=0.5, glow=0.30, spots=('ff9ad6', 1.6, 0.45, 0.72)), K.mat('cloud', 'f7f3ff', rough=0.6, sss=0.3), K.mat('flame', 'ffb52a', rough=0.5, glow=0.9)
    K.ball((0, 0, 0.72), 0.42, ball, seg=60)
    for i in range(13):
        a = i / 13 * T
        K.ball((math.cos(a) * 0.52, math.sin(a) * 0.42 - 0.02, 0.24 + 0.05 * math.sin(i * 2.6)), 0.19 + 0.04 * (i % 3), cloud, seg=24)
    for i in range(7):
        a = (i - 3) * 0.42
        K.turned([(0, 0), (0.09, 0.08), (0.06, 0.24), (0, 0.42)], fire, at=(math.sin(a) * 0.46, 0.14, 0.72 + math.cos(a) * 0.46), seg=14).rotation_euler = (0, a, 0)


def mask(K):  # hahoe, the laughing yangban
    face, dark, red, cord = K.mat('face', 'c9773e', rough=0.45, coat=0.4, bump=(8, 0.3)), K.mat('dark', '1c0f0a', rough=0.7), K.mat('lip', 'b8241c', rough=0.5), K.mat('cord', 'e8d3a0', rough=0.9)
    g = tilt(K, (0, 0.05, 0.62), (-0.70, 0.06, 0))
    K.ball((0, 0, 0), 0.62, face, g, (0.86, 0.48, 1.06), seg=60)
    for s in (-1, 1):
        K.tube([(s * 0.08, -0.265, 0.24), (s * 0.22, -0.30, 0.35), (s * 0.42, -0.17, 0.27)], 0.050, face, g, 0.032)
        K.tube([(s * 0.10, -0.300, 0.13), (s * 0.22, -0.315, 0.19), (s * 0.36, -0.235, 0.11)], 0.032, dark, g, 0.016)
        K.tube([(s * 0.09, -0.285, 0.30), (s * 0.22, -0.31, 0.41), (s * 0.44, -0.17, 0.33)], 0.022, dark, g, 0.010)
        K.ball((s * 0.27, -0.24, -0.08), 0.15, face, g, (1.05, 0.7, 0.95), seg=26)
        K.tube([(s * 0.13, -0.33, -0.03), (s * 0.25, -0.33, -0.18), (s * 0.27, -0.25, -0.34)], 0.014, dark, g)
        K.tube([(s * 0.50, 0.02, 0.10), (s * 0.66, 0.03, -0.12), (s * 0.60, 0.0, -0.46)], 0.030, cord, g)
    K.ball((0, -0.34, 0.02), 0.115, face, g, (0.95, 1.05, 1.75), seg=28)
    K.ball((0, -0.262, -0.29), 0.20, dark, g, (1.25, 0.42, 0.48), seg=30)
    K.tube([(-0.25, -0.26, -0.22), (0, -0.345, -0.235), (0.25, -0.26, -0.22)], 0.028, red, g)
    K.ball((0, -0.20, -0.50), 0.18, face, g, (1.05, 0.75, 0.55), seg=26)


def yakgwa(K):
    cake, syrup, seed, dish = K.mat('cake', 'b96a24', rough=0.22, coat=0.9, spots=('8d4614', 4, 0.45, 0.7), bump=(20, 0.4)), K.mat('syrup', 'e08a28', rough=0.05, coat=1.0, sss=0.4), K.mat('seed', 'fff2cc', rough=0.5), K.mat('dish', 'b9cbb8', rough=0.12, coat=1.0)
    K.turned([(0, 0), (0.50, 0.0), (0.82, 0.12), (0.80, 0.15), (0.45, 0.05), (0, 0.05)], dish)
    flower = lambda p: Vector((p.x * (1 + 0.11 * math.cos(math.atan2(p.y, p.x) * 8)), p.y * (1 + 0.11 * math.cos(math.atan2(p.y, p.x) * 8)), p.z))
    for x, y, z in ((-0.27, 0.10, 0.10), (0.29, 0.06, 0.10), (0.02, -0.18, 0.30)):
        g = K.empty(K.root, (x, y, z))
        g.rotation_euler = (0.10 if z < 0.2 else -0.06, 0.05, x * 3)
        K.turned([(0, 0), (0.30, 0.0), (0.33, 0.04), (0.33, 0.15), (0.29, 0.20), (0.20, 0.17), (0, 0.15)], cake, g, seg=96, dent=flower)
        for i in range(8):
            a = i / 8 * T + 0.39
            K.ball((math.cos(a) * 0.20, math.sin(a) * 0.20, 0.185), 0.022, syrup, g, seg=10)
        for i in range(3):
            K.ball((math.cos(i * 2.1) * 0.05, math.sin(i * 2.1) * 0.05, 0.17), 0.045, seed, g, (0.5, 1, 0.5), seg=12).rotation_euler = (0, 0, i * 2.1 + 1.57)


def mapae(K):  # the inspector's horse token
    brass, dark, red = K.mat('brass', 'd49a34', rough=0.28, metal=1.0), K.mat('dark', '5e3a12', rough=0.6), K.mat('cord', 'd8263a', rough=0.6, sheen=0.6)
    g = tilt(K, (0, 0, 0.58), (-0.66, 0.08, 0))
    K.turned([(0, -0.07), (0.60, -0.07), (0.64, -0.03), (0.64, 0.05), (0.58, 0.08), (0.53, 0.05), (0, 0.05)], brass, g, seg=80).rotation_euler = (math.pi / 2, 0, 0)
    for x, z, k in ((-0.17, 0.12, 1.0), (0.17, -0.20, 1.0)):
        h = K.empty(g, (x, -0.06, z))
        h.scale = (k,) * 3
        K.ball((0, 0, 0), 0.13, brass, h, (1.45, 0.55, 0.78), seg=24)
        K.tube([(-0.13, -0.02, 0.05), (-0.22, -0.03, 0.17), (-0.32, -0.03, 0.13)], 0.055, brass, h, 0.036)
        K.tube([(-0.12, -0.05, 0.13), (-0.19, -0.06, 0.24)], 0.022, dark, h)
        for q, l in ((-0.13, -0.10), (-0.07, 0.05), (0.08, -0.05), (0.14, 0.10)):
            K.tube([(q, -0.02, -0.05), (q + l * 0.6, -0.02, -0.14), (q + l, -0.02, -0.22)], 0.030, brass, h, 0.018)
        K.tube([(0.17, -0.02, 0.04), (0.27, -0.02, 0.04), (0.31, -0.02, -0.08)], 0.030, dark, h, 0.010)
    K.turned([(0.07, -0.03), (0.12, 0.0), (0.07, 0.03)], brass, g, (0, 0, 0.72), seg=30).rotation_euler = (math.pi / 2, 0, 0)
    K.tube([(0, -0.02, 0.74), (0.14, -0.05, 0.90), (0.36, -0.05, 0.84)], 0.030, red, g)
    knot(K, (0.40, -0.05, 0.82), red, g, 1.0)


# ---- weapons
def ember(K):  # a can of embers swung on a rope
    tin, hot, fire, core = K.mat('tin', '6c727c', rough=0.35, metal=1.0, spots=('3d3433', 3, 0.45, 0.65)), K.mat('hot', 'ff3c08', rough=0.5, glow=0.8), K.mat('fire', 'ff5a0a', rough=0.5, glow=0.9), K.mat('core', 'ffc83a', rough=0.5, glow=1.3)
    g = K.empty(K.root, (0.10, -0.02, 0.10))
    g.rotation_euler = (0.0, 0.32, 0)
    K.turned([(0, 0), (0.31, 0.0), (0.33, 0.04), (0.33, 0.56), (0.35, 0.60), (0.30, 0.60), (0.29, 0.40), (0, 0.38)], tin, g, seg=50)
    for j in range(2):
        for i in range(8):
            a = i / 8 * T + j * 0.39
            K.ball((math.sin(a) * 0.325, -math.cos(a) * 0.325, 0.18 + j * 0.18), 0.046, hot, g, seg=12)
    for i in range(8):
        a, r = i * 2.4, 0.06 * i ** 0.5
        K.turned([(0, 0), (0.12, 0.12), (0.075, 0.34), (0, 0.62 - 0.06 * (i % 3))], core if i < 3 else fire, g, (math.cos(a) * r, math.sin(a) * r - (0.07 if i < 3 else 0), 0.42), seg=14).rotation_euler = (0.12 * math.sin(a), -0.32 + 0.12 * math.cos(a), 0)
    K.tube([(-0.33, 0, 0.55), (-0.42, 0, 0.90), (-0.62, 0.02, 1.16), (-0.72, 0, 1.45)], 0.026, ROPE(K), g)
    K.tube([(0.33, 0, 0.55), (0.10, 0.05, 1.02), (-0.42, 0.02, 1.08), (-0.62, 0.02, 1.16)], 0.022, ROPE(K), g)


def syrup(K):
    glaze, honey, paper = K.mat('glaze', '7a4a2a', rough=0.18, coat=1.0, spots=('4c2815', 2, 0.4, 0.7)), K.mat('honey', 'f0a01c', rough=0.05, coat=1.0, sss=0.6, glow=0.15), ROPE(K)
    K.turned([(0, 0), (0.28, 0.0), (0.46, 0.22), (0.50, 0.44), (0.40, 0.70), (0.28, 0.80), (0.33, 0.88), (0.29, 0.90), (0.24, 0.80), (0, 0.76)], glaze, seg=70)
    K.turned([(0, 0.90), (0.20, 0.90), (0.30, 0.86), (0.31, 0.80)], honey, seg=50)
    for a, l in ((-0.55, 0.52), (0.05, 0.34), (0.62, 0.62), (1.5, 0.28)):
        r = lambda z: 0.32 if z > 0.80 else 0.40 if z > 0.68 else min(0.515, 0.40 + (0.68 - z) * 0.45)
        K.tube([(math.sin(a) * r(z), -math.cos(a) * r(z), z) for z in [0.88 - l * q / 6 for q in range(7)]], 0.045, honey, None, 0.055)
    w = K.empty(K.root, (0.08, 0, 0.86))
    w.rotation_euler = (0, 0.42, 0.2)
    K.tube([(0, 0, -0.1), (0, 0, 0.74)], 0.038, WOOD(K, 'c9955a'), w)
    K.ball((0, 0, 0.0), 0.11, honey, w, (1, 1, 1.2), seg=20)


def kite(K, plain=False):  # a shield kite: a hole, a taegeuk and a red brow
    paper, red, blue, black, rib = K.mat('paper', 'fffaf0', rough=0.8), K.mat('red', 'd8262e', rough=0.6), K.mat('blue', '1f57c0', rough=0.6), K.mat('black', '1a1a24', rough=0.7), WOOD(K, 'c9a060')
    g = tilt(K, (0, 0, 0.72), (-0.62, 0.20, 0)) if not plain else K.empty(K.root, (0, 0, 0.2))
    if plain:
        g.rotation_euler = (-math.pi / 2, 0, 0)
    n, w, h, v = 10, 0.52, 0.68, []
    for j in range(n + 1):
        for i in range(n + 1):
            x, z = (i / n * 2 - 1) * w, (j / n * 2 - 1) * h
            v.append((x, 0.12 * (x / w) ** 2, z))
    K.mesh(v, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)], paper, g).modifiers.new('s', 'SOLIDIFY').thickness = 0.012
    bend = lambda x: 0.12 * (x / w) ** 2 - 0.02
    for z0, z1, m in ((0.44, 0.66, red), (-0.66, -0.42, blue)):
        q = []
        for i in range(n + 1):
            x = (i / n * 2 - 1) * (w - 0.02)
            q += [(x, bend(x), z0), (x, bend(x), z1)]
        K.mesh(q, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)], m, g, smooth=False)
    for m, s in ((red, 1), (blue, -1)):  # taegeuk
        r, pts = 0.27, []
        pts += [(math.cos(a) * r, math.sin(a) * r * s) for a in [i / 20 * math.pi for i in range(21)]]
        pts += [(-r / 2 + math.cos(a) * r / 2 * -1, math.sin(a) * r / 2 * s) for a in [i / 10 * math.pi for i in range(1, 11)]]
        pts += [(r / 2 - math.cos(a) * r / 2, -math.sin(a) * r / 2 * s) for a in [i / 10 * math.pi for i in range(1, 10)]]
        K.mesh([(x, -0.030, z) for x, z in pts], [tuple(range(len(pts)))], m, g, smooth=False)
    for s in (-1, 1):
        K.tube([(s * w * 0.98, 0.12, h * 0.98), (0, 0.02, 0), (-s * w * 0.98, 0.12, -h * 0.98)], 0.014, rib, g)
    if not plain:
        for s in (-1, 1):
            K.tube([(s * 0.44, 0.08, -0.66), (s * 0.55, 0.0, -0.86), (s * 0.42, 0.05, -1.05)], 0.030, red if s < 0 else blue, g, 0.014)
        K.ball((0, -0.03, 0), 0.02, black, g)


def jegi(K):  # paper tassels on a coin
    brass = K.mat('brass', 'e8b040', rough=0.28, metal=1.0)
    papers = [K.mat('p%d' % i, c, rough=0.8, sheen=0.3) for i, c in enumerate(('fffdf6', 'ff4d5e', 'fffdf6', '3f8cf0', 'fffdf6', 'ffd23a'))]
    K.turned([(0, 0), (0.26, 0.0), (0.28, 0.03), (0.28, 0.09), (0.24, 0.12), (0, 0.12)], brass, at=(0, 0, 0.06), seg=40)
    rnd = random.Random(2)
    for i in range(54):
        a, l = i * 2.4, rnd.uniform(0.75, 1.05)
        o = 0.10 + 0.44 * (i / 54) ** 0.6
        w = 0.045
        v, n = [], 7
        d = Vector((-math.sin(a), math.cos(a), 0)) * w
        for q in range(n):
            t = q / (n - 1)
            c = Vector((math.cos(a) * (0.05 + o * t ** 1.3 * 1.15), math.sin(a) * (0.05 + o * t ** 1.3 * 1.15), 0.16 + l * t * (1 - 0.35 * t * (i / 54))))
            v += [c - d, c + d]
        K.mesh(v, [(2 * q, 2 * q + 1, 2 * q + 3, 2 * q + 2) for q in range(n - 1)], papers[i % 6]).modifiers.new('s', 'SOLIDIFY').thickness = 0.008
    K.turned([(0.10, 0.17), (0.12, 0.21), (0.10, 0.25)], papers[1], seg=24)


def brush(K):
    ink, hair_, stroke = K.mat('ink', '10121f', rough=0.10, coat=1.0), K.mat('hairs', '2a2430', rough=0.6), K.mat('wash', '3b3f7a', rough=0.10, coat=1.0)
    g = K.empty(K.root, (-0.02, -0.12, 0.20))
    g.rotation_euler = (-0.15, 0.58, 0)
    K.turned([(0, 0.0), (0.035, 0.05), (0.12, 0.22), (0.13, 0.34), (0.10, 0.42), (0, 0.42)], hair_, g, seg=30)
    K.turned([(0, -0.02), (0.030, 0.04), (0.095, 0.17), (0.110, 0.22), (0, 0.22)], ink, g, (0, -0.02, -0.01), seg=30)
    K.turned([(0.09, 0.40), (0.115, 0.42), (0.10, 0.50), (0.075, 0.52)], GOLD(K), g, seg=30)
    K.turned([(0.07, 0.50), (0.078, 0.80), (0.07, 1.30), (0.05, 1.36), (0, 1.36)], WOOD(K, 'c98a48'), g, seg=24)
    K.tube([(0, 0, 1.36), (0.05, 0, 1.44), (0.0, 0, 1.50)], 0.014, K.mat('cord', 'd8263a', rough=0.6), g)
    pts = [(-0.72, 0.10, 0.02), (-0.50, -0.25, 0.02), (-0.20, -0.36, 0.02), (0.18, -0.26, 0.02), (0.46, -0.42, 0.02), (0.76, -0.36, 0.02)]
    K.tube(pts, 0.105, stroke, None, 0.035).scale = (1, 1, 0.35)
    for x, y, r in ((0.62, -0.12, 0.05), (0.80, -0.20, 0.035), (-0.60, -0.42, 0.045)):
        K.ball((x, y, 0.02), r, stroke, scale=(1, 1, 0.4), seg=14)


def drum(K):  # a hung buk with a taegeuk skin
    wood, skin, red, blue, green = K.mat('shell', 'b8241f', rough=0.35, coat=0.6), K.mat('skin', 'f3e3bf', rough=0.7, sss=0.1), K.mat('red', 'd8262e', rough=0.5), K.mat('blue', '1f57c0', rough=0.5), K.mat('teal', '1f8a72', rough=0.4, coat=0.4)
    g = tilt(K, (0.02, 0.12, 0.60), (-0.45, 0, 0.35))
    K.turned([(0.44, -0.32), (0.53, -0.16), (0.55, 0.0), (0.53, 0.16), (0.44, 0.32)], wood, g, seg=60).rotation_euler = (math.pi / 2, 0, 0)
    K.turned([(0, 0.35), (0.42, 0.34), (0.46, 0.31), (0.47, 0.26)], skin, g, seg=60).rotation_euler = (math.pi / 2, 0, 0)
    for i in range(20):
        a = i / 20 * T
        K.ball((math.cos(a) * 0.475, -0.27, math.sin(a) * 0.475), 0.026, GOLD(K), g, seg=10)
        K.ball((math.cos(a) * 0.548, 0.0, math.sin(a) * 0.548), 0.050, green if i % 2 else GOLD(K), g, (1, 1.6, 1), seg=12)
    for m, s in ((red, 1), (blue, -1)):
        r, pts = 0.24, []
        pts += [(math.cos(a) * r, math.sin(a) * r * s) for a in [i / 20 * math.pi for i in range(21)]]
        pts += [(-r / 2 - math.cos(a) * r / 2, math.sin(a) * r / 2 * s) for a in [i / 10 * math.pi for i in range(1, 11)]]
        pts += [(r / 2 - math.cos(a) * r / 2, -math.sin(a) * r / 2 * s) for a in [i / 10 * math.pi for i in range(1, 10)]]
        K.mesh([(x, -0.358, z) for x, z in pts], [tuple(range(len(pts)))], m, g, smooth=False)
    for s in (-1, 1):
        st = K.empty(K.root, (s * 0.30, -0.52, 0.42))
        st.rotation_euler = (-0.5, s * 0.75, 0)
        K.tube([(0, 0, -0.45), (0, 0, 0.32)], 0.038, WOOD(K, 'd8a868'), st)
        K.ball((0, 0, 0.36), 0.085, K.mat('tip', 'fff6e6', rough=0.8), st, seg=20)


# ---- what each hero begins with
def club(K):
    w, dark = WOOD(K, '9a6232'), WOOD(K, '6b4020')
    g = tilt(K, (0, 0, 0.55), (-0.5, 0.75, 0))
    K.turned([(0, -0.80), (0.075, -0.78), (0.085, -0.45), (0.14, -0.10), (0.25, 0.30), (0.28, 0.58), (0.20, 0.74), (0, 0.80)], w, g, seg=40)
    for i in range(16):
        a, z = i * 2.4, -0.05 + i * 0.05
        r = 0.15 + (z + 0.05) * 0.18
        K.ball((math.cos(a) * r, math.sin(a) * r, z), 0.062, dark, g, seg=16)
    for z in (-0.62, -0.50):
        K.turned([(0.085, z), (0.105, z + 0.02), (0.105, z + 0.05), (0.085, z + 0.07)], GOLD(K), g, seg=24)
    spark = K.mat('spark', 'ffd34a', rough=0.5, glow=1.1)
    for x, z, s in ((0.58, 1.25, 0.16), (0.82, 0.92, 0.10), (0.24, 1.38, 0.09)):
        for q in range(4):
            K.turned([(0.0, -s * 0.15), (s * 0.24, 0), (0, s * 1.3)], spark, at=(x, -0.1, z), seg=6).rotation_euler = (-0.6, q * T / 4, 0)


def scale(K, flat=False):  # a scale of living stone
    jade, rim = K.mat('jade', '1f9a8c', rough=0.18, coat=1.0, sss=0.2, spots=('4fd0b8', 3, 0.5, 0.72)), GOLD(K)
    n = 28
    shape = [(math.sin(a) * 0.46 * (1 if math.cos(a) < 0 else 1 - 0.55 * math.cos(a) ** 1.6), -math.cos(a) * -0.60) for a in [i / n * T for i in range(n)]]
    for k, (x, z, a) in enumerate(((-0.34, 0.28, 0.35), (0.34, 0.24, -0.35), (0, 0.44, 0.0)) if not flat else ((0, 0, 0),)):
        g = tilt(K, (x, -0.06 * k, z + 0.24), (-0.62, a, 0)) if not flat else K.empty(K.root, (0, 0, 0.2))
        if flat:
            g.rotation_euler = (-math.pi / 2, math.pi / 2, 0)
        s = 0.78 if not flat else 0.62
        slab(K, [(q * s * 1.12, w * s * 1.12) for q, w in shape], 0.02, 0.07, rim, g, 0.02)
        slab(K, [(q * s, w * s) for q, w in shape], -0.03, 0.09, jade, g, 0.035)
        K.tube([(0, -0.09, -0.36 * s), (0, -0.10, 0.40 * s)], 0.022, rim, g, 0.010)


def ricecake(K):  # chapssaltteok dusted with bean flour
    cake, dust, bean, dish = K.mat('cake', 'fff6ea', rough=0.55, sss=0.5), K.mat('dust', 'e6bd6c', rough=1.0, bump=(60, 0.8)), K.mat('bean', '7a2f28', rough=0.6), K.mat('dish', 'a9c4b4', rough=0.12, coat=1.0)
    K.turned([(0, 0), (0.50, 0.0), (0.80, 0.12), (0.78, 0.15), (0.45, 0.05), (0, 0.05)], dish)
    for x, y, z, m in ((-0.30, 0.16, 0.24, dust), (0.30, 0.16, 0.24, cake), (0.0, -0.22, 0.25, cake), (0.02, 0.06, 0.52, dust)):
        K.ball((x, y, z), 0.27, m, scale=(1.05, 1.0, 0.78), lump=0.08, seed=int(x * 10), seg=36)
    K.ball((0.0, -0.42, 0.29), 0.10, bean, scale=(1.1, 0.5, 0.8), lump=0.3, seg=20)


def streamer(K):  # the sangmo hat's long ribbon
    black, red, white = K.mat('felt', '22222c', rough=0.8, sheen=0.4), K.mat('band', 'd8262e', rough=0.5), K.mat('ribbon', 'fffdf6', rough=0.7, sss=0.2)
    K.turned([(0.36, 0.04), (0.66, 0.0), (0.68, 0.03), (0.38, 0.09), (0.33, 0.36), (0.20, 0.50), (0, 0.54)], black, seg=60)
    K.turned([(0.375, 0.08), (0.395, 0.11), (0.385, 0.18), (0.36, 0.20)], red, seg=50)
    K.ball((0, 0, 0.58), 0.075, GOLD(K), seg=20)
    n, v = 60, []
    for i in range(n):
        t = i / (n - 1)
        a, r = 1.2 + t * 7.4, 0.10 + 0.72 * min(1, t * 1.4)
        c = Vector((math.cos(a) * r, math.sin(a) * r * 0.75, 0.62 + 0.62 * t + 0.05 * math.sin(t * 14)))
        v += [c + Vector((0, 0, -0.055)), c + Vector((0, 0, 0.055))]
    K.mesh(v, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n - 1)], white).modifiers.new('s', 'SOLIDIFY').thickness = 0.014


# ---- training
def might(K):  # the ssireum champion's sash and bull
    red, hide, horn, dark, cream = K.mat('sash', 'd8262e', rough=0.6, sheen=0.5), K.mat('hide', 'c07a3a', rough=0.7, sheen=0.5, bump=(14, 0.3)), K.mat('horn', 'f0e2c0', rough=0.35), K.mat('dark', '20120c', rough=0.5), K.mat('muzzle', 'f2d3b0', rough=0.6)
    g = tilt(K, (0, 0.05, 0.56), (-0.55, 0, 0))
    K.ball((0, 0, 0.05), 0.42, hide, g, (0.95, 0.85, 1.05), seg=40)
    K.ball((0, -0.28, -0.20), 0.25, cream, g, (1.15, 0.85, 0.78), seg=30)
    for s in (-1, 1):
        K.tube([(s * 0.26, 0.02, 0.34), (s * 0.55, 0.0, 0.44), (s * 0.66, -0.05, 0.74)], 0.085, horn, g, 0.014)
        K.ball((s * 0.50, 0.02, 0.16), 0.15, hide, g, (1.35, 0.5, 0.75), seg=20)
        K.ball((s * 0.17, -0.35, 0.10), 0.062, dark, g, (1, 0.6, 1.15), seg=18)
        K.ball((s * 0.155, -0.395, 0.125), 0.018, horn, g, seg=8)
        K.tube([(s * 0.07, -0.38, 0.19), (s * 0.26, -0.33, 0.25)], 0.030, dark, g, 0.018)
        K.ball((s * 0.09, -0.49, -0.17), 0.040, dark, g, (1, 0.5, 0.8), seg=12)
    K.turned([(0.10, -0.022), (0.13, 0.0), (0.10, 0.022)], GOLD(K), g, (0, -0.49, -0.28), seg=30).rotation_euler = (math.pi / 2, 0, 0)
    K.tube([(-0.42, -0.10, 0.28), (-0.2, -0.33, 0.34), (0, -0.37, 0.35), (0.2, -0.33, 0.34), (0.42, -0.10, 0.28)], 0.062, red, g)


def tempo(K):  # janggu
    red, skin, cord = K.mat('shell', 'c4281f', rough=0.3, coat=0.7), K.mat('skin', 'f6ead0', rough=0.7), K.mat('cord', 'fff4dc', rough=0.8)
    g = K.empty(K.root, (0, 0, 0.52))
    g.rotation_euler = (0.1, 0, 0.42)
    body = K.turned([(0.44, -0.66), (0.40, -0.45), (0.22, -0.18), (0.13, 0.0), (0.22, 0.18), (0.40, 0.45), (0.44, 0.66)], red, g, seg=60)
    body.rotation_euler = (0, math.pi / 2, 0)
    for s in (-1, 1):
        K.turned([(0, 0.0), (0.50, 0.0), (0.53, 0.02), (0.50, 0.05), (0, 0.05)], skin, g, (s * 0.67, 0, 0), seg=60).rotation_euler = (0, s * math.pi / 2, 0)
        K.turned([(0.52, 0.0), (0.545, 0.025), (0.52, 0.05)], GOLD(K), g, (s * 0.67, 0, 0), seg=60).rotation_euler = (0, s * math.pi / 2, 0)
    for i in range(10):
        a, b = i / 10 * T, (i + 0.5) / 10 * T
        K.tube([(-0.68, math.cos(a) * 0.52, math.sin(a) * 0.52), (0.68, math.cos(b) * 0.52, math.sin(b) * 0.52)], 0.013, cord, g)
        K.tube([(-0.68, math.cos(a) * 0.52, math.sin(a) * 0.52), (0.68, math.cos(a - 0.31) * 0.52, math.sin(a - 0.31) * 0.52)], 0.013, cord, g)


def yard(K):  # a village flag planted wide
    pole, cloth, edge, ink = WOOD(K, 'b98a50'), K.mat('cloth', '2a63c4', rough=0.7, sheen=0.4), K.mat('edge', 'ffd23a', rough=0.7), K.mat('mark', 'fffaf0', rough=0.7)
    K.tube([(-0.55, 0.1, 0), (-0.55, 0.1, 1.62)], 0.042, pole)
    K.ball((-0.55, 0.1, 1.68), 0.085, GOLD(K), scale=(1, 1, 1.3), seg=20)
    wave = lambda t: 0.10 * math.sin(t * 5.2) - 0.05
    n = 24
    for m, z0, z1, y in ((edge, 0.60, 1.55, 0.0), (cloth, 0.68, 1.47, -0.014)):
        v = []
        for i in range(n):
            t = i / (n - 1)
            x = -0.53 + 1.18 * t * (1 if m is edge else 0.95)
            v += [(x, 0.1 + wave(t) + y, z0 + 0.05 * t), (x, 0.1 + wave(t) + y, z1 + 0.05 * t)]
        K.mesh(v, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n - 1)], m).modifiers.new('s', 'SOLIDIFY').thickness = 0.012
    for i in range(4):  # arrows pushing outward
        a = i * T / 4
        cx, cz, t = 0.02 + math.cos(a) * 0.22, 1.10 + math.sin(a) * 0.22, 0.47 + math.cos(a) * 0.18
        K.mesh([(cx + math.cos(a + q) * r, 0.1 + wave(t) - 0.05, cz + math.sin(a + q) * r) for q, r in ((0, 0.14), (2.2, 0.12), (-2.2, 0.12))], [(0, 1, 2)], ink, smooth=False)
    K.ball((-0.55, 0.1, 0.02), 0.20, stone(K), scale=(1.2, 1, 0.5), lump=0.4, seg=20)


def twin(K):  # two gourds from one vine
    gourd, green, line = K.mat('gourd', 'f0c878', rough=0.35, coat=0.4, spots=('e0a850', 2, 0.45, 0.7)), K.mat('vine', '5f9a40', rough=0.6), K.mat('line', 'b8863a', rough=0.6)
    for x, a, y in ((-0.33, 0.20, 0.05), (0.33, -0.20, -0.08)):
        g = K.empty(K.root, (x, y, 0))
        g.rotation_euler = (0, a, 0)
        K.turned([(0, 0), (0.20, 0.01), (0.36, 0.18), (0.36, 0.36), (0.20, 0.56), (0.16, 0.64), (0.24, 0.80), (0.20, 0.96), (0.07, 1.06), (0.04, 1.16), (0, 1.16)], gourd, g, seg=50)
        K.turned([(0.165, 0.60), (0.20, 0.62), (0.20, 0.67), (0.165, 0.69)], K.mat('tie', 'd8262e', rough=0.6), g, seg=30)
        K.tube([(0, 0, 1.14), (-x * 0.2, 0.02, 1.32), (-x * 0.9, 0.05, 1.42)], 0.032, green, g, 0.022)
    for x, z, a in ((-0.12, 1.44, -0.7), (0.20, 1.40, 0.8)):
        K.ball((x, 0, z), 0.17, green, scale=(1.0, 0.16, 0.75), seg=20).rotation_euler = (-0.5, a, 0)


def letters(K):  # a thread-bound book
    cover, page, thread, slip, ink = K.mat('cover', '2f4f86', rough=0.75, sheen=0.3, bump=(40, 0.3)), K.mat('page', 'f7ecd2', rough=0.9), K.mat('thread', 'fffaf0', rough=0.7), K.mat('slip', 'fff6dc', rough=0.8), K.mat('ink', '17141c', rough=0.7)
    for z, a, m in ((0.12, 0.20, K.mat('cover2', '8a2f34', rough=0.75, sheen=0.3)), (0.36, -0.12, cover)):
        g = K.empty(K.root, (0, 0, z))
        g.rotation_euler = (0, 0, a)
        K.box((0, 0, 0), (0.92, 1.22, 0.15), page, g, bevel=0.0)
        for s in (-1, 1):
            K.box((0, 0, s * 0.09), (0.98, 1.28, 0.035), m, g, bevel=0.01)
        for i in range(5):
            y = -0.52 + i * 0.26
            K.box((-0.43, y, 0.0), (0.16, 0.022, 0.235), thread, g, bevel=0.0)
        K.box((-0.35, 0, 0.112), (0.016, 1.27, 0.012), thread, g, bevel=0.0)
        K.box((0.22, 0.20, 0.112), (0.20, 0.70, 0.012), slip, g, bevel=0.0)
        for i in range(3):
            y = 0.42 - i * 0.20
            for w, d in ((0.12, 0.05), (0.09, 0.0), (0.13, -0.05)):
                K.box((0.22, y + d, 0.121), (w, 0.018, 0.008), ink, g, bevel=0.0)
            K.box((0.22, y, 0.121), (0.018, 0.13, 0.008), ink, g, bevel=0.0)


def fortune(K):  # a silk pouch
    silk, blue, cord = K.mat('silk', 'e0283a', rough=0.42, sheen=0.8, coat=0.1), K.mat('blue', '2a5fc0', rough=0.5, sheen=0.5), GOLD(K)
    fold = lambda p: Vector((p.x * (1 + 0.10 * math.cos(math.atan2(p.x, p.y) * 9) * max(0, (p.z - 0.55) * 2.2)), p.y * (1 + 0.10 * math.cos(math.atan2(p.x, p.y) * 9) * max(0, (p.z - 0.55) * 2.2)), p.z))
    K.turned([(0, 0), (0.34, 0.02), (0.52, 0.22), (0.50, 0.46), (0.28, 0.72), (0.20, 0.80), (0.30, 0.98), (0.40, 1.10), (0.36, 1.08), (0.16, 0.84), (0, 0.80)], silk, seg=100, dent=fold).scale = (1, 0.78, 1)
    K.tube([(math.cos(a) * 0.245, math.sin(a) * 0.20, 0.79) for a in [i / 24 * T for i in range(25)]], 0.034, cord)
    for s in (-1, 1):
        K.tube([(s * 0.06, -0.20, 0.79), (s * 0.24, -0.34, 0.86), (s * 0.30, -0.36, 0.72), (s * 0.10, -0.26, 0.76)], 0.024, cord)
        knot(K, (s * 0.22, -0.44, 0.50), blue, None, 0.75)
        K.tube([(s * 0.10, -0.26, 0.76), (s * 0.20, -0.42, 0.56)], 0.020, cord)
    g = tilt(K, (0, -0.395, 0.30), (-0.12, 0, 0))
    for x, z, w, h in ((-0.10, 0.10, 0.15, 0.03), (-0.10, 0.02, 0.17, 0.03), (-0.10, -0.05, 0.03, 0.20), (0.09, 0.11, 0.17, 0.03), (0.09, 0.05, 0.11, 0.03), (0.09, -0.07, 0.16, 0.14)):  # 福, loosely
        K.box((x, 0, z), (w, 0.03, h), cord, g, bevel=0.005)


def tonic(K):  # a bowl of herbs
    bowl_, dark, steam, herb = K.mat('celadon', '8fb8a0', rough=0.10, coat=1.0, sss=0.1, spots=('a9cbb4', 2, 0.4, 0.7)), K.mat('brew', '3a1a0c', rough=0.04, coat=1.0), K.mat('steam', 'ffffff', rough=1.0, sss=0.5), K.mat('jujube', 'a8241c', rough=0.25, coat=0.6)
    K.turned([(0, 0.04), (0.24, 0.04), (0.26, 0.0), (0.30, 0.0), (0.32, 0.08), (0.58, 0.32), (0.68, 0.58), (0.66, 0.60), (0.62, 0.56), (0.5, 0.32), (0, 0.2)], bowl_, seg=70)
    K.turned([(0, 0.48), (0.60, 0.48)], dark, seg=60)
    for i, (x, y) in enumerate(((-0.18, -0.10), (0.16, 0.10), (0.02, 0.22))):
        K.ball((x, y, 0.50), 0.10, herb, scale=(1.45, 0.9, 0.7), lump=0.12, seg=20).rotation_euler = (0, 0, i * 1.1)
    for i in range(5):
        K.ball((0.18 + 0.05 * math.cos(i * 1.3), -0.18 + 0.05 * math.sin(i * 1.3), 0.50), 0.028, K.mat('nut', 'f6e6b8', rough=0.5), scale=(1.4, 1, 0.8), seg=12)
    del steam
    K.ball((-0.02, -0.24, 0.50), 0.13, K.mat('slice', 'f3dca6', rough=0.6), scale=(1.2, 0.8, 0.22), seg=20)


def shoes(K):
    sole, top, trim = K.mat('sole', 'f4ecd8', rough=0.6), K.mat('kidskin', 'e23a6a', rough=0.35, coat=0.4, sheen=0.4), K.mat('trim', '35c0a0', rough=0.45, coat=0.3)
    shoe(K, (-0.27, 0.06, 0), 0.30, sole, top, trim)
    shoe(K, (0.27, -0.04, 0.0), 0.62, sole, top, trim)


# ---- what flies and what is picked up
HUES = ('e2342b', 'f5b922', 'f4f1e8', '2f86e0', '5b4bd6')


def orb(K, colour):
    K.ball((0, 0, 0.2), 0.30, K.mat('o' + colour, colour, rough=0.06, coat=1.0, sss=0.5, glow=0.22), seg=40)
    K.ball((-0.09, -0.12, 0.40), 0.062, K.mat('shine', 'ffffff', rough=0.3, glow=1.2), scale=(1.3, 1, 0.6), seg=14)
    K.turned([(0.29, 0.17), (0.335, 0.2), (0.29, 0.23)], GOLD(K), seg=40).rotation_euler = (0.5, 0.35, 0)


def coin(K):
    disc(K, K.root, (0, 0, 0.18), 0.40, K.mat('brass', 'f0b840', rough=0.26, metal=1.0, glow=0.10), (0.55, 0.12, 0.2))


def scoop(K):  # bokjori, the New Year's strainer that gathers luck
    straw, red = ROPE(K, 'e6bf68'), K.mat('tie', 'e0263a', rough=0.6)
    g = tilt(K, (0.05, 0.05, 0.20), (-0.35, 0.72, 0))
    K.turned([(0, -0.10), (0.16, -0.07), (0.27, 0.04), (0.30, 0.12)], straw, g, (0, 0, 0.16), seg=30).scale = (1, 0.8, 1.2)
    for i in range(6):
        K.tube([(-0.26 + i * 0.104, -0.05, 0.30), (-0.13 + i * 0.05, -0.20, 0.12), (0, -0.10, -0.02)], 0.018, ROPE(K, 'c0903e'), g)
    K.tube([(0, 0, 0.05), (0, 0, -0.25), (0, 0, -0.55)], 0.055, straw, g, 0.035)
    K.ball((0, -0.03, -0.08), 0.085, red, g, seg=16)


def spark(K):
    K.ball((0, 0, 0.2), 0.17, K.mat('core', 'fff0a0', rough=0.5, glow=1.6), seg=24)
    m = K.mat('ray', 'ffb01c', rough=0.5, glow=1.1)
    for i in range(6):
        a = i / 6 * T
        K.turned([(0.10, 0), (0.07, 0.12), (0, 0.32 if i % 2 else 0.42)], m, at=(math.cos(a) * 0.09, math.sin(a) * 0.09, 0.2), seg=8).rotation_euler = Vector((math.cos(a), math.sin(a), 0)).to_track_quat('Z', 'Y').to_euler()


def cake(K):
    K.ball((0, 0, 0.2), 0.34, K.mat('cake', 'fff4e2', rough=0.6, sss=0.5, glow=0.06), scale=(1, 1, 0.82), lump=0.14, seg=30)
    for i in range(9):
        a = i * 2.4
        K.ball((math.cos(a) * 0.06 * i ** 0.6, math.sin(a) * 0.06 * i ** 0.6, 0.46 - 0.006 * i), 0.045, K.mat('dust', 'e8b04a', rough=1.0), scale=(1, 1, 0.5), seg=8)


def ink(K):
    m = K.mat('ink', '3a35b0', rough=0.05, coat=1.0, glow=0.10)
    K.ball((0.10, 0, 0.2), 0.22, m, scale=(1.15, 1, 1), seg=26)
    K.tube([(0.05, 0, 0.2), (-0.20, 0.02, 0.2), (-0.46, 0, 0.2)], 0.17, m, None, 0.02)


def flyer(K):  # a jegi in the air, tassels trailing
    K.turned([(0, -0.05), (0.20, -0.05), (0.22, 0.0), (0.20, 0.05), (0, 0.05)], GOLD(K), at=(0.26, 0, 0.2), seg=30).rotation_euler = (0, math.pi / 2, 0)
    for i in range(16):
        a, c = i * 2.4, ('fffdf6', 'ff4d5e', 'fffdf6', '3f8cf0', 'ffd23a')[i % 5]
        r = 0.05 + 0.022 * i ** 0.9
        K.tube([(0.22, 0, 0.2), (-0.05, math.cos(a) * r * 0.7, 0.2 + math.sin(a) * r * 0.7), (-0.40 - 0.02 * (i % 3), math.cos(a) * r, 0.2 + math.sin(a) * r)], 0.032, K.mat('t' + c, c, rough=0.8), None, 0.036)


def drip(K):
    K.ball((0, 0, 0.2), 0.32, K.mat('honey', 'f09a14', rough=0.04, coat=1.0, sss=0.6, glow=0.15), scale=(1.1, 0.95, 0.9), lump=0.18, seg=30)


def spit(K):  # an enemy's shot; nothing else on the hill is this pink
    K.ball((0, 0, 0.2), 0.36, K.mat('halo', 'ff1470', rough=0.4, glow=0.75), scale=(1, 1, 0.8), seg=30)
    K.ball((0, -0.02, 0.36), 0.21, K.mat('heart', 'fff0f6', rough=0.4, glow=1.5), scale=(1, 1, 0.8), seg=24)


def shard(K):
    K.ball((0, 0, 0.2), 0.32, K.mat('chip', 'a9b4b4', rough=0.8, bump=(9, 0.6)), scale=(1.25, 0.8, 0.7), lump=0.7, freq=1.8, seg=8)


def persimmon(K):
    skin, dust, leaf, string = K.mat('dried', 'e0661c', rough=0.5, sss=0.3, spots=('f6d9b0', 4, 0.5, 0.72)), None, K.mat('cap', '7a5a30', rough=0.9), ROPE(K)
    K.ball((0, 0, 0.18), 0.35, skin, scale=(1, 1, 0.72), lump=0.12, seg=30)
    for i in range(4):
        a = i * T / 4 + 0.5
        K.ball((math.cos(a) * 0.11, math.sin(a) * 0.11, 0.43), 0.10, leaf, scale=(1.3, 0.8, 0.3), seg=12).rotation_euler = (0, 0, a)
    K.tube([(0, 0, 0.42), (0.03, 0, 0.56), (0.12, 0.02, 0.62)], 0.032, string)


def kitelet(K):  # the shield kite as it flies: white paper on bamboo, a round hole, a dark half moon on its brow, a striped hem
    paper, dark, blue, red, gold, rib = K.mat('paper', 'f7efdc', rough=0.9, bump=(16, 0.25)), K.mat('dark', '20202c', rough=0.8), K.mat('blue', '2c5fae', rough=0.8), K.mat('red', 'c93a2c', rough=0.8), K.mat('gold', 'e2a83a', rough=0.8), WOOD(K, 'b98246')
    g = K.empty(K.root, (0, 0, 0.2))
    g.rotation_euler = (-math.pi / 2, 0, 0)
    n, w, h = 96, 0.50, 0.64
    bend = lambda x, z: 0.13 * (x / w) ** 2 + 0.02 * math.sin(z * 5)
    parts = {}
    for j in range(n):
        for i in range(n):
            x, z = ((i + 0.5) / n * 2 - 1) * w, ((j + 0.5) / n * 2 - 1) * h
            if math.hypot(x, z) < 0.155: continue
            m = dark if math.hypot(x, z - h) < 0.235 else blue if z < -0.47 else gold if z < -0.42 else red if z < -0.33 else paper
            parts.setdefault(m, []).append((i, j))
    for m, cells in parts.items():
        v, f = [], []
        for i, j in cells:
            k = len(v)
            for a, b in ((0, 0), (1, 0), (1, 1), (0, 1)):
                x, z = ((i + a) / n * 2 - 1) * w, ((j + b) / n * 2 - 1) * h
                d = math.hypot(x, z)
                if d < 0.155 and d > 0: x, z = x * 0.155 / d, z * 0.155 / d
                v.append((x, bend(x, z), z))
            f.append((k, k + 1, k + 2, k + 3))
        K.mesh(v, f, m, g, smooth=False).modifiers.new('s', 'SOLIDIFY').thickness = 0.012
    K.tube([(math.cos(a) * 0.165, bend(math.cos(a) * 0.165, 0) - 0.012, math.sin(a) * 0.165) for a in [i / 24 * T for i in range(25)]], 0.016, dark, g)
    for s in (-1, 1): K.tube([(s * w * 0.97, bend(w, h) - 0.014, h * 0.97), (s * w * 0.5, bend(w * 0.5, 0) - 0.02, h * 0.5), (s * 0.125, -0.02, 0.16)], 0.012, rib, g); K.tube([(-s * w * 0.97, bend(w, h) - 0.014, -h * 0.97), (-s * w * 0.5, bend(w * 0.5, 0) - 0.02, -h * 0.5), (-s * 0.125, -0.02, -0.16)], 0.012, rib, g)
    K.tube([(-w, bend(w, h) - 0.01, h), (0, -0.01, h), (w, bend(w, h) - 0.01, h)], 0.018, rib, g)


def arrow(K):  # sin'gijeon: an arrow with a paper tube of powder lashed under its head
    shaft, iron, paper, red, quill = WOOD(K, 'c08a4a'), K.mat('iron', '8b95a3', rough=0.35, metal=0.9), K.mat('tubep', 'efe0bd', rough=0.85, bump=(18, 0.3)), K.mat('red', 'c9302a', rough=0.7), K.mat('quill', 'f5eedd', rough=0.85)
    g = K.empty(K.root, (0, 0, 0.3))
    K.tube([(-0.62, 0, 0), (0.50, 0, 0)], 0.024, shaft, g)
    K.mesh([(0.46, -0.075, 0), (0.46, 0.075, 0), (0.46, 0, 0.05), (0.46, 0, -0.05), (0.70, 0, 0)], [(0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (0, 3, 1, 2)], iron, g, smooth=False)
    K.tube([(-0.02, -0.055, 0.02), (0.36, -0.055, 0.02)], 0.062, paper, g)
    for x in (0.03, 0.17, 0.31): K.tube([(x - 0.02, -0.055, 0.02), (x + 0.02, -0.055, 0.02)], 0.070, red, g)
    for s in (-1, 1): K.mesh([(-0.62, 0, 0.01), (-0.36, 0, 0.01), (-0.44, s * 0.12, 0.05), (-0.66, s * 0.13, 0.05)], [(0, 1, 2, 3)], quill, g, smooth=False).modifiers.new('s', 'SOLIDIFY').thickness = 0.014


def briar(K):  # thorns of the prickly castor tree, carved, breaking out of the ground
    from whittle import lock
    bark, pale, dirt = K.mat('bark', '5a3a22', rough=0.85, bump=(14, 0.6)), K.mat('palewood', 'e6c88c', rough=0.55, bump=(18, 0.25)), K.mat('dirt', '4a3826', rough=1.0, bump=(6, 0.8))
    rnd = random.Random(5)
    for x, y, tall, lx, ly in ((0.0, 0.05, 1.25, 0.10, 0.0), (-0.34, -0.02, 0.92, -0.34, -0.05), (0.36, 0.0, 0.98, 0.36, 0.02), (-0.15, -0.24, 0.74, -0.16, -0.20), (0.20, -0.26, 0.66, 0.26, -0.22), (-0.52, 0.10, 0.55, -0.42, 0.0), (0.56, 0.12, 0.52, 0.40, 0.05)):
        a, b, c = (x, y, -0.08), (x + lx * 0.18, y + ly * 0.2, tall * 0.5), (x + lx, y + ly, tall)
        lock(K, K.root, [a, b, c], 0.145 * (0.6 + tall * 0.42), bark, sides=6, flat=0.85, tip=0.02)
        mid = lambda t: tuple((1 - t) ** 2 * p + 2 * t * (1 - t) * q + t * t * w for p, q, w in zip(a, b, c))
        lock(K, K.root, [mid(0.52), mid(0.76), tuple(v * 1.02 for v in c)], 0.105 * (0.6 + tall * 0.42), pale, sides=6, flat=0.85, tip=0.02)
        for i in range(3):
            t, s = 0.22 + i * 0.17, rnd.uniform(0, T)
            p = mid(t); lock(K, K.root, [p, (p[0] + math.cos(s) * 0.10, p[1] + math.sin(s) * 0.10, p[2] + 0.05), (p[0] + math.cos(s) * 0.19, p[1] + math.sin(s) * 0.19, p[2] + 0.17)], 0.040, pale, sides=5, tip=0.02)
    for i in range(16):
        a, d = rnd.uniform(0, T), rnd.uniform(0.30, 0.78)
        K.ball((math.cos(a) * d, math.sin(a) * d * 0.8, 0.02), rnd.uniform(0.05, 0.11), dirt, scale=(1.2, 1, 0.7), lump=0.7, freq=1.8, seed=i, seg=8)


# Bits that need more than the usual square: width, height, foot, pixels per unit.
ROOM = {'briar': (290, 300, 74, 150), 'arrow': (230, 130, 45, 150), 'kitelet': (190, 230, 84, 150)}
ICONS = {
    'flint': flint, 'ribbon': ribbon, 'rocket': rocket, 'sandals': sandals, 'plank': plank, 'tteok': tteok, 'dagger': dagger, 'sword': sword, 'coins': coins,
    'peach': peach, 'ginseng': ginseng, 'thorn': thorn, 'inkstone': inkstone, 'feather': feather, 'pearl': pearl, 'mask': mask, 'yakgwa': yakgwa, 'mapae': mapae,
    'ember': ember, 'syrup': syrup, 'kite': kite, 'jegi': jegi, 'brush': brush, 'drum': drum, 'club': club, 'scale': scale, 'ricecake': ricecake, 'streamer': streamer,
    'might': might, 'tempo': tempo, 'yard': yard, 'twin': twin, 'letters': letters, 'fortune': fortune, 'tonic': tonic, 'shoes': shoes, 'jaricon': lambda K: jar(K, True),
    **{f'vow-{k}': (lambda K, c=c: vow(K, c)) for k, c in VOWS.items()},
}
BITS = {
    'coin': coin, 'scoop': scoop, 'spark': spark, 'chip': lambda K: scale(K, True), 'cake': cake, 'ink': ink, 'flyer': flyer, 'drip': drip, 'spit': spit, 'shard': shard,
    'kitelet': kitelet, 'arrow': arrow, 'briar': briar, 'persimmon': persimmon, **{f'orb{i}': (lambda K, c=c: orb(K, c)) for i, c in enumerate(HUES)},
}
