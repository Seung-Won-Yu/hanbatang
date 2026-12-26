"""The other twenty treasures. Six families of six; the first sixteen pictures live in bits.py."""
import math

from mathutils import Vector
from bits import GOLD, ROPE, WOOD, blossom, disc, knot, slab, tilt

T = math.tau
IRON = lambda K, c='4a4f58': K.mat('iron' + c, c, rough=0.42, metal=0.9, bump=(14, 0.35))
PAPER = lambda K, c='f3e7c8': K.mat('paper' + c, c, rough=0.9, bump=(30, 0.15))
INK = lambda K: K.mat('ink', '1c1512', rough=0.6)


def stroke(K, pts, r, m, par):  # one brush mark laid on a surface
    return K.tube(pts, r, m, par, r * 0.55)


# ---- on every hit
def ice(K):  # a block sawn from the winter river, kept in straw
    clear, straw, frost = K.mat('ice', 'bfe8ff', rough=0.06, glass=0.72, ior=1.3, coat=1.0, glow=0.10), ROPE(K, 'd2ab5c'), K.mat('frost', 'f4fbff', rough=0.8, glow=0.1)
    K.cool()
    for i in range(30):
        a = i * 2.4
        K.tube([(math.cos(a) * 0.2, math.sin(a) * 0.2, 0.05), (math.cos(a) * 0.5, math.sin(a) * 0.42, 0.10), (math.cos(a + 0.2) * 0.80, math.sin(a + 0.2) * 0.66, 0.02 + 0.05 * (i % 3))], 0.026, straw)
    K.box((-0.06, 0.02, 0.50), (0.86, 0.66, 0.66), clear, rot=(0, 0.05, 0.42), bevel=0.07)
    K.box((0.46, -0.36, 0.25), (0.32, 0.30, 0.28), clear, rot=(0.1, 0.1, 0.9), bevel=0.05)
    for x, y, z, r in ((-0.30, -0.12, 0.84, 0.10), (0.14, 0.10, 0.85, 0.13), (-0.02, -0.22, 0.84, 0.07)):
        K.ball((x, y, z), r, frost, scale=(1.5, 1.2, 0.35), lump=0.4, seg=20)


def soul(K):  # neokjeon: a person cut from white paper, lifting off
    p, line = K.mat('white', 'b9d3ea', rough=0.85, sss=0.2, glow=0.10), K.mat('cut', '27405c', rough=0.9)
    for k, (x, z, a, s) in enumerate(((-0.10, 0.66, -0.16, 1.0), (0.46, 0.96, 0.34, 0.56))):
        g = tilt(K, (x, -0.02 * k, z), (-0.62, a, 0))
        g.scale = (s,) * 3
        half = [(0, 0.62), (0.13, 0.60), (0.19, 0.48), (0.16, 0.36), (0.07, 0.30), (0.12, 0.25), (0.50, 0.27), (0.60, 0.17), (0.50, 0.10), (0.20, 0.08), (0.17, -0.08), (0.36, -0.52), (0.26, -0.60), (0.17, -0.50), (0.09, -0.62), (0, -0.50)]
        slab(K, half + [(-x, z) for x, z in reversed(half[1:-1])], 0, 0.035, p, g, 0.008)
        for s2 in (-1, 1):
            K.ball((s2 * 0.065, -0.026, 0.48), 0.022, line, g, (1, 0.4, 1.3), seg=12)
            for i in range(3):
                K.tube([(s2 * 0.05, -0.024, 0.20 - i * 0.10), (s2 * 0.11, -0.024, 0.16 - i * 0.10), (s2 * 0.05, -0.024, 0.13 - i * 0.10)], 0.010, line, g)
        K.tube([(-0.05, -0.024, 0.40), (0, -0.024, 0.385), (0.05, -0.024, 0.40)], 0.010, line, g)


# ---- the vital point
def claw(K):  # a tiger's claw set as a charm
    horn, silver, cord = K.mat('horn', 'f0dfb4', rough=0.22, coat=0.8, sss=0.3, spots=('9c6a34', 1.8, 0.50, 0.72)), K.mat('silver', 'd7dde4', rough=0.22, metal=1.0), K.mat('cordn', '2f6f9e', rough=0.6, sheen=0.6)
    g = tilt(K, (0, 0, 0.64), (-0.62, 0, 0))
    for s in (-1, 1):
        K.tube([(s * 0.10, 0, 0.18), (s * 0.40, 0, 0.22), (s * 0.56, 0, -0.10), (s * 0.40, 0, -0.44), (s * 0.12, 0, -0.60)], 0.150, horn, g, 0.012)
        K.ball((s * 0.10, 0, 0.17), 0.17, silver, g, (0.8, 1.05, 1.1), seg=30)
    K.ball((0, -0.04, 0.17), 0.12, GOLD(K), g, (1, 0.9, 1), seg=24)
    K.tube([(0, 0, 0.30), (0.03, 0, 0.46), (0, 0, 0.60)], 0.030, cord, g)
    K.turned([(0.07, -0.025), (0.10, 0), (0.07, 0.025)], cord, g, (0, 0, 0.64), seg=24).rotation_euler = (math.pi / 2, 0, 0)
    knot(K, (0, -0.02, -0.02), cord, g, 1.15)


def ring(K):  # an archer's horn thumb ring, on the arrow it lets go
    horn, shaft, white, tip = K.mat('horn', 'c98a3a', rough=0.18, coat=1.0, sss=0.35, spots=('6b3a14', 2.2, 0.48, 0.70)), WOOD(K, 'c99a58'), K.mat('fletch', 'f6f2e6', rough=0.8), IRON(K, '8b95a3')
    g = tilt(K, (0, 0, 0.62), (-0.66, 0.80, 0))
    K.tube([(0, 0, -0.86), (0, 0, 0), (0, 0, 0.86)], 0.030, shaft, g)
    K.turned([(0.0, 1.10), (0.075, 0.92), (0.03, 0.84), (0.03, 0.76)], tip, g, seg=4)
    for i in range(3):
        a = i / 3 * T + 0.4
        K.mesh([(math.cos(a) * 0.03, math.sin(a) * 0.03, -0.82), (math.cos(a) * 0.15, math.sin(a) * 0.15, -0.88), (math.cos(a) * 0.15, math.sin(a) * 0.15, -0.62), (math.cos(a) * 0.03, math.sin(a) * 0.03, -0.46)], [(0, 1, 2, 3)], white, g, smooth=False).modifiers.new('s', 'SOLIDIFY').thickness = 0.02
    r = K.turned([(0.255, -0.17), (0.34, -0.15), (0.37, 0.0), (0.33, 0.17), (0.255, 0.16), (0.235, 0.0), (0.255, -0.17)], horn, g, (0, 0, 0.05), seg=60, dent=lambda p: Vector((p.x, p.y * (1.55 if p.y < 0 else 1), p.z + (0.10 * -p.y if p.y < 0 else 0))))
    r.rotation_euler = (0.95, 0, 0.35)


def bolt(K):  # a seal of jujube wood struck by lightning
    wood, burnt, light, cord = K.mat('jujube', '7c3522', rough=0.35, coat=0.5, spots=('4a1a10', 3.5, 0.45, 0.68), bump=(16, 0.4)), K.mat('burnt', '1a1010', rough=0.9, bump=(8, 0.8)), K.mat('light', 'cfeaff', rough=0.4, glow=2.2), K.mat('cordb', 'e8dcb8', rough=0.8)
    g = tilt(K, (-0.04, 0, 0.58), (-0.58, -0.14, 0))
    K.box((0, 0, -0.02), (0.72, 0.24, 0.94), wood, g, bevel=0.07)
    K.ball((0.20, 0.0, 0.48), 0.27, burnt, g, (1.0, 0.62, 0.60), lump=0.6, freq=2.4, seed=5, seg=26)
    zig = [(0.24, 0.52), (0.02, 0.22), (0.15, 0.17), (-0.10, -0.12), (0.05, -0.15), (-0.16, -0.46)]
    for a, b in zip(zig, zig[1:]):
        K.tube([(a[0], -0.135, a[1]), ((a[0] + b[0]) / 2, -0.14, (a[1] + b[1]) / 2), (b[0], -0.135, b[1])], 0.030, light, g)
    slab(K, [(0.18, 0.62), (0.44, 1.02), (0.36, 0.72), (0.60, 0.78), (0.26, 0.42)], -0.02, 0.05, light, g, 0.01)
    K.tube([(-0.28, 0, 0.44), (-0.46, -0.02, 0.60), (-0.62, 0, 0.42)], 0.028, cord, g)
    knot(K, (-0.63, 0, 0.40), cord, g, 0.9)


def ledger(K, skin='20242f', haunted=True):  # the book of names the messengers carry
    cover, page, line, cord, seal = K.mat('cover', skin, rough=0.55, sheen=0.3, bump=(40, 0.2)), PAPER(K, 'efe2c0'), INK(K), K.mat('cordl', 'e9dcb6', rough=0.8), K.mat('name', 'f6ecd0', rough=0.9)
    g = tilt(K, (0, 0, 0.56), (-0.60, 0.10, 0))
    K.box((0, 0.02, 0), (0.92, 0.16, 1.16), page, g, bevel=0.01)
    for y in (-0.075, 0.115):
        K.box((0, y, 0), (0.97, 0.030, 1.21), cover, g, bevel=0.012)
    K.box((0.18, -0.096, 0.16), (0.26, 0.012, 0.72), seal, g, bevel=0.0)
    for z, w in ((0.40, 0.14), (0.31, 0.17), (0.17, 0.12), (0.09, 0.17), (-0.05, 0.15), (-0.12, 0.10)):
        stroke(K, [(0.18 - w / 2, -0.106, z), (0.18, -0.108, z + 0.012), (0.18 + w / 2, -0.106, z - 0.004)], 0.018, line, g)
    for x, a, b in ((0.18, 0.46, 0.28), (0.13, 0.17, 0.02), (0.235, 0.20, -0.02), (0.18, -0.02, -0.16)):
        stroke(K, [(x, -0.106, a), (x + 0.012, -0.108, (a + b) / 2), (x - 0.01, -0.106, b)], 0.016, line, g)
    for i in range(5):
        z = 0.48 - i * 0.24
        K.tube([(-0.485, -0.095, z), (-0.40, -0.098, z), (-0.36, -0.095, z)], 0.013, cord, g)
    K.tube([(-0.365, -0.098, 0.60), (-0.365, -0.099, 0), (-0.365, -0.098, -0.60)], 0.013, cord, g)
    if not haunted:
        return
    fire = K.mat('soul', '7fe0ff', rough=0.5, glow=1.4)
    for x, z, k in ((0.52, 0.52, 1.0), (-0.40, 0.72, 0.7)):
        K.turned([(0, 0), (0.10 * k, 0.07 * k), (0.07 * k, 0.24 * k), (0, 0.42 * k)], fire, g, (x, -0.12, z), seg=16)


# ---- standing ground
def brazier(K):  # a brass brazier of banked charcoal
    brass, coal, hot, ash = K.mat('bz', 'c98f34', rough=0.28, metal=1.0, bump=(8, 0.12)), K.mat('coal', '2a2224', rough=0.9, bump=(9, 0.8)), K.mat('hot', 'ff5a0a', rough=0.6, glow=0.95), K.mat('ash', 'b8b0a8', rough=1.0)
    K.turned([(0, 0.18), (0.36, 0.20), (0.56, 0.36), (0.62, 0.56), (0.78, 0.60), (0.79, 0.65), (0.60, 0.66), (0.52, 0.58), (0, 0.54)], brass, seg=80)
    for i in range(3):
        a = i / 3 * T + 0.52
        K.tube([(math.cos(a) * 0.40, math.sin(a) * 0.40, 0.28), (math.cos(a) * 0.56, math.sin(a) * 0.56, 0.16), (math.cos(a) * 0.50, math.sin(a) * 0.50, 0.0)], 0.075, brass, None, 0.055)
    K.ball((0, 0, 0.56), 0.52, ash, scale=(1, 1, 0.18), lump=0.2, seg=30)
    for i in range(12):
        a, r = i * 2.4, 0.11 * math.sqrt(i + 0.4)
        K.ball((math.cos(a) * r, math.sin(a) * r, 0.68 + 0.05 * (i % 2)), 0.125, hot if i % 3 == 0 or i < 2 else coal, scale=(1.2, 0.9, 0.8), lump=0.5, seed=i, seg=12)
    for x, z, k in ((-0.06, 0.78, 1.0), (0.20, 0.74, 0.62), (-0.26, 0.74, 0.5)):
        K.turned([(0, 0), (0.11 * k, 0.09 * k), (0.07 * k, 0.32 * k), (0, 0.60 * k)], hot, at=(x, -0.08, z), seg=16)


def straw(K):  # a figured mat, half unrolled
    reed, edge, dye, dye2 = K.mat('reed', 'e2c886', rough=0.85, bump=(50, 0.5)), K.mat('edge', '27406b', rough=0.8), K.mat('dyeg', '3f7d62', rough=0.85), K.mat('dyep', '9a4a78', rough=0.85)
    g = K.empty(K.root, (0.02, -0.02, 0))
    g.rotation_euler = (0, 0, 0.42)
    K.box((0.20, 0, 0.05), (1.20, 0.98, 0.05), reed, g, bevel=0.01)
    for s in (-1, 1):
        K.box((0.20, s * 0.48, 0.055), (1.21, 0.075, 0.065), edge, g, bevel=0.01)
    for i in range(4):
        K.box((0.62 - i * 0.24, 0, 0.078), (0.045, 0.86, 0.012), dye if i % 2 else dye2, g, bevel=0.0)
    blossom(K, (0.38, 0.0, 0.10), 0.22, dye2, K.mat('eyeg', 'f0c040', rough=0.6), g, (0, 0, 1))
    K.turned([(0, -0.50), (0.27, -0.50), (0.27, 0.50), (0, 0.50)], reed, g, (-0.46, 0, 0.27), seg=50).rotation_euler = (math.pi / 2, 0, 0)
    for s in (-1, 1):
        K.turned([(0.05, 0), (0.274, 0), (0.274, 0.07), (0.05, 0.07)], edge, g, (-0.46, s * 0.50 + (0.035 if s > 0 else -0.035) - 0.0, 0.27), seg=50).rotation_euler = (math.pi / 2, 0, 0)
        for r in (0.08, 0.15, 0.21):
            K.turned([(r, -0.012), (r + 0.02, 0), (r, 0.012)], reed, g, (-0.46, s * 0.545, 0.27), seg=40).rotation_euler = (math.pi / 2, 0, 0)


def quern(K):  # a millstone grinding
    st, dark, wood, flour = K.mat('granite', 'a9aca6', rough=0.85, spots=('6d716e', 9, 0.48, 0.60), bump=(26, 0.5)), K.mat('hole', '2c2c2a', rough=1.0), WOOD(K, '9a6434'), K.mat('flour', 'f4ead0', rough=0.95)
    K.turned([(0, 0), (0.60, 0), (0.64, 0.04), (0.64, 0.24), (0.60, 0.28), (0, 0.28)], st, seg=70)
    K.turned([(0, 0.31), (0.56, 0.31), (0.60, 0.35), (0.60, 0.56), (0.54, 0.62), (0.20, 0.56), (0, 0.56)], st, seg=70)
    K.ball((0.18, 0.06, 0.565), 0.095, dark, scale=(1, 1, 0.3), seg=24)
    K.tube([(0.42, -0.26, 0.56), (0.43, -0.27, 0.78), (0.43, -0.27, 1.02)], 0.055, wood)
    K.ball((0.43, -0.27, 1.04), 0.075, wood, seg=20)
    for i in range(22):
        a = -2.7 + i * 0.105
        K.ball((math.cos(a) * 0.66, math.sin(a) * 0.66, 0.05 + 0.03 * (i % 3)), 0.085, flour, scale=(1.2, 1.2, 0.7), lump=0.3, seed=i, seg=12)
    ringm = K.mat('ringm', 'e8f0d8', rough=0.5, glow=0.7)
    for a0 in (0.6, 3.6):
        K.tube([(math.cos(a0 + t * 0.32) * 0.80, math.sin(a0 + t * 0.32) * 0.80, 0.46) for t in range(5)], 0.012, ringm, None, 0.034)


def post(K):  # a small guardian post, the general under heaven
    wood, dark, white, mouth, hat = K.mat('post', 'a8713a', rough=0.6, spots=('7a4a20', 3, 0.42, 0.68), bump=(10, 0.5)), INK(K), K.mat('eyew', 'fff6de', rough=0.5), K.mat('mouth', '6a1d16', rough=0.6), K.mat('hatd', '2a2620', rough=0.7)
    g = K.empty(K.root, (0, 0, 0))
    g.rotation_euler = (-0.20, 0.05, 0)
    K.turned([(0, 0), (0.28, 0), (0.26, 0.40), (0.31, 0.62), (0.32, 0.96), (0.24, 1.10), (0, 1.12)], wood, g, seg=50)
    K.turned([(0, 1.36), (0.08, 1.34), (0.14, 1.12), (0.30, 1.06), (0.42, 1.04), (0.42, 1.00), (0.26, 1.00)], hat, g, seg=50)
    for s in (-1, 1):
        K.ball((s * 0.125, -0.275, 0.86), 0.090, white, g, (1, 0.6, 1), seg=24)
        K.ball((s * 0.125, -0.325, 0.85), 0.040, dark, g, seg=16)
        K.tube([(s * 0.03, -0.31, 0.94), (s * 0.14, -0.31, 1.00), (s * 0.27, -0.20, 0.97)], 0.034, dark, g, 0.018)
        K.ball((s * 0.31, -0.02, 0.80), 0.09, wood, g, (0.5, 0.8, 1.4), seg=16)
    K.ball((0, -0.34, 0.74), 0.082, wood, g, (1.05, 1, 1.35), seg=24)
    K.ball((0, -0.285, 0.565), 0.17, mouth, g, (1.1, 0.42, 0.42), seg=26)
    for x in (-0.12, -0.04, 0.04, 0.12):
        K.box((x, -0.345, 0.595), (0.060, 0.03, 0.055), white, g, bevel=0.01)
    for i, z in enumerate((0.36, 0.27, 0.18, 0.09)):
        stroke(K, [(-0.07, -0.275, z), (0, -0.282, z + 0.012), (0.075, -0.275, z)], 0.017, dark, g)
        stroke(K, [(0.0, -0.278, z + 0.04), (-0.01, -0.282, z - 0.03)], 0.014, dark, g)
    for x, r in ((-0.36, 0.15), (0.34, 0.17), (0.14, 0.12)):
        K.ball((x, -0.18, 0.06), r, K.mat('pebble', '8f948c', rough=0.9, bump=(9, 0.6)), scale=(1.1, 1, 0.7), lump=0.4, seed=int(r * 90), seg=18)


def rope(K):  # geumjul, the straw rope that keeps things out
    a, b, paper, pepper, coal, leaf = ROPE(K, 'd6b26a'), ROPE(K, 'b98d45'), K.mat('strip', 'cfdbe4', rough=0.85), K.mat('chili', 'c8482a', rough=0.18, coat=1.0), K.mat('coal', '232024', rough=0.9, bump=(9, 0.8)), K.mat('pine', '2f6b48', rough=0.7)
    g = tilt(K, (0, 0, 0.66), (-0.52, 0, 0))
    n = 46
    path = lambda t: Vector((-0.74 + 1.48 * t, 0, 0.36 - 0.56 * math.sin(math.pi * t) ** 1.0))
    for s, m in ((0, a), (1, b)):
        K.tube([tuple(path(i / n) + Vector((0, math.cos(i * 0.95 + s * math.pi) * 0.055, math.sin(i * 0.95 + s * math.pi) * 0.055))) for i in range(n + 1)], 0.070, m, g)
    for t, kind in ((0.14, 0), (0.32, 1), (0.50, 0), (0.68, 2), (0.86, 0)):
        p = path(t)
        if kind == 0:
            slab(K, [(p.x - 0.07, p.z - 0.06), (p.x + 0.07, p.z - 0.06), (p.x + 0.10, p.z - 0.26), (p.x - 0.02, p.z - 0.30), (p.x + 0.05, p.z - 0.52), (p.x - 0.12, p.z - 0.34), (p.x - 0.02, p.z - 0.26)], -0.09, 0.02, paper, g, 0.004)
        elif kind == 1:
            K.tube([(p.x, -0.09, p.z - 0.05), (p.x + 0.03, -0.10, p.z - 0.24), (p.x + 0.12, -0.09, p.z - 0.42)], 0.070, pepper, g, 0.012)
            K.ball((p.x, -0.09, p.z - 0.05), 0.075, leaf, g, (1, 1, 0.6), seg=14)
        else:
            K.ball((p.x, -0.10, p.z - 0.16), 0.13, coal, g, (0.9, 0.8, 1.3), lump=0.5, seg=12)
    for s in (-1, 1):
        for i in range(8):
            q = path(0 if s < 0 else 1)
            K.tube([tuple(q), (q.x + s * 0.10, (i - 4) * 0.02, q.z + 0.02 * (i - 4)), (q.x + s * 0.24, (i - 4) * 0.035, q.z + 0.045 * (i - 4))], 0.020, a, g, 0.010)


def gamtu(K):  # the goblin's hat: put it on and nobody sees you
    felt, trim, glow, star = K.mat('felt', '3d3a63', rough=0.85, sheen=0.8, bump=(30, 0.3)), GOLD(K), K.mat('wisp', '7fe8d8', rough=0.4, glow=1.3), K.mat('starb', 'eafff9', rough=0.4, glow=1.8)
    g = tilt(K, (0, 0.02, 0.26), (-0.42, 0.10, 0))
    K.turned([(0.47, 0.0), (0.50, 0.03), (0.50, 0.36), (0.47, 0.42), (0.34, 0.45), (0.33, 0.50), (0.35, 0.74), (0.30, 0.84), (0, 0.86)], felt, g, seg=80)
    K.turned([(0.49, 0.03), (0.535, 0.05), (0.535, 0.13), (0.50, 0.15)], trim, g, seg=80)
    K.turned([(0.335, 0.46), (0.365, 0.48), (0.365, 0.53), (0.335, 0.55)], trim, g, seg=80)
    K.ball((0, -0.51, 0.27), 0.095, glow, g, (1, 0.6, 1), seg=24)
    K.turned([(0.09, -0.02), (0.125, 0), (0.09, 0.02)], trim, g, (0, -0.52, 0.27), seg=30).rotation_euler = (math.pi / 2, 0, 0)
    for r, h, a0, m in ((0.74, 0.30, 0.2, glow), (0.70, 0.62, 2.4, glow), (0.78, 0.46, 4.4, glow)):
        K.tube([(math.cos(a0 + t * 0.36) * r, math.sin(a0 + t * 0.36) * r, h + 0.05 * math.sin(t)) for t in range(6)], 0.012, m, None, 0.045)
    for x, y, z, r in ((-0.52, -0.42, 0.92, 0.05), (0.62, -0.34, 1.02, 0.065), (0.40, -0.50, 0.18, 0.04)):
        K.ball((x, y, z), r, star, seg=14)


# ---- running
def lamp(K):  # a small oil lamp on its stand
    brass, dish, oil, fire, core = K.mat('lampb', 'b9823a', rough=0.32, metal=1.0), K.mat('celadon', '8fb8a0', rough=0.18, coat=1.0), K.mat('oil', 'd99a2a', rough=0.05, coat=1.0), K.mat('flame', 'ff6a10', rough=0.5, glow=1.0), K.mat('corel', 'fff2b0', rough=0.5, glow=2.6)
    K.turned([(0, 0), (0.42, 0), (0.44, 0.05), (0.30, 0.09), (0.09, 0.14), (0.06, 0.30), (0.10, 0.36), (0.06, 0.42), (0.06, 0.62), (0.14, 0.68), (0, 0.68)], brass, seg=60)
    K.turned([(0, 0.70), (0.20, 0.70), (0.42, 0.80), (0.46, 0.90), (0.43, 0.90), (0.36, 0.82), (0, 0.78)], dish, seg=60)
    K.ball((0, 0, 0.83), 0.35, oil, scale=(1, 1, 0.10), seg=30)
    K.tube([(0.10, -0.05, 0.86), (0.28, -0.22, 0.90), (0.36, -0.32, 0.98)], 0.030, K.mat('wick', 'f0e6d0', rough=0.9))
    K.turned([(0, 0), (0.11, 0.09), (0.085, 0.27), (0, 0.56)], fire, at=(0.36, -0.33, 0.96), seg=20)
    K.turned([(0, 0), (0.06, 0.06), (0.045, 0.17), (0, 0.32)], core, at=(0.36, -0.40, 0.97), seg=16)
    for x, y, z, c in ((-0.56, -0.24, 0.62, '58b8ff'), (-0.44, -0.40, 0.30, '6fe08a'), (0.64, -0.10, 0.52, '58b8ff')):
        K.ball((x, y, z), 0.085, K.mat('orb' + c, c, rough=0.1, coat=1.0, glow=0.9), seg=20)


def bell(K):  # a horse's bells on a strap
    strap, brass, dark = K.mat('strap', '7b4a2a', rough=0.7, bump=(20, 0.4)), K.mat('bellb', 'e2ab3c', rough=0.22, metal=1.0), K.mat('slit', '241a12', rough=0.9)
    g = tilt(K, (0, 0, 0.62), (-0.52, 0, 0))
    path = [(-0.74, 0.40), (-0.50, 0.06), (0.0, -0.10), (0.50, 0.06), (0.74, 0.40)]
    K.tube([(x, 0.02, z) for x, z in path], 0.085, strap, g)
    for i, (x, z, r) in enumerate(((-0.50, -0.10, 0.21), (0.0, -0.30, 0.28), (0.50, -0.10, 0.21))):
        K.ball((x, -0.06, z), r, brass, g, seg=40)
        K.turned([(r * 0.99, -0.02), (r * 1.07, 0), (r * 0.99, 0.02)], brass, g, (x, -0.06, z + 0.02), seg=40)
        K.box((x, -0.06 - r * 0.86, z - r * 0.42), (r * 0.95, r * 0.35, r * 0.13), dark, g, rot=(-0.42, 0, 0), bevel=0.02)
        for s in (-1, 1):
            K.ball((x + s * r * 0.46, -0.06 - r * 0.86, z - r * 0.40), r * 0.12, dark, g, seg=12)
        K.turned([(r * 0.22, -0.02), (r * 0.32, 0), (r * 0.22, 0.02)], brass, g, (x, -0.02, z + r * 1.12), seg=24).rotation_euler = (math.pi / 2, 0, 0)
    for s in (-1, 1):
        K.ball((s * 0.74, 0.0, 0.42), 0.13, GOLD(K), g, (1, 0.7, 1), seg=24)


def scroll(K):  # chukji: the road folded up small
    paper, rod, ink, blue = PAPER(K, 'f1e4c2'), WOOD(K, '6e3d22'), INK(K), K.mat('far', '5f8fa6', rough=0.9)
    g = tilt(K, (0, 0, 0.56), (-0.60, 0.06, 0))
    xs = [-0.70, -0.42, -0.14, 0.14, 0.42, 0.70]
    for i in range(5):  # a sheet folded like a fan
        y0, y1 = (0.0, 0.20) if i % 2 else (0.20, 0.0)
        a, b = xs[i], xs[i + 1]
        K.mesh([(a, y0, -0.36), (b, y1, -0.36), (b, y1, 0.36), (a, y0, 0.36)], [(0, 1, 2, 3)], paper, g, smooth=False).modifiers.new('s', 'SOLIDIFY').thickness = 0.02
        at = lambda t, z: (a + (b - a) * t, y0 + (y1 - y0) * t - 0.022, z)
        h = (0.16, 0.24, 0.10, 0.26, 0.14)[i]
        K.tube([at(0.04, -0.04), at(0.30, h * 0.6), at(0.50, h), at(0.72, h * 0.5), at(0.96, -0.02)], 0.020, blue if i % 2 else ink, g, 0.013)
        K.tube([at(0.02, -0.20 + 0.03 * (i % 2)), at(0.5, -0.16), at(0.98, -0.20 + 0.03 * ((i + 1) % 2))], 0.022, K.mat('road', 'b5622a', rough=0.8), g)
    for x, y in ((-0.72, 0.18), (0.72, 0.02)):
        K.turned([(0, -0.52), (0.06, -0.52), (0.075, -0.46), (0.05, -0.40), (0.05, 0.40), (0.075, 0.46), (0.06, 0.52), (0, 0.52)], rod, g, (x, y, 0), seg=26)
        for z in (-0.46, 0.46):
            K.turned([(0.070, -0.02), (0.088, 0), (0.070, 0.02)], GOLD(K), g, (x, y, z), seg=24)
    wind = K.mat('wind', 'd8f4ff', rough=0.5, glow=0.9)
    for z, l in ((0.56, 0.5), (0.68, 0.34)):
        K.tube([(-l, -0.05, z), (0, -0.07, z + 0.05), (l, -0.05, z - 0.02)], 0.010, wind, g, 0.030)


# ---- money
def gourd(K):  # an empty half-gourd that wants filling
    shell, inner, stem = K.mat('gourd', 'cf9a4c', rough=0.42, coat=0.4, spots=('9f6a28', 2.2, 0.44, 0.70), bump=(12, 0.25)), K.mat('inner', 'f0d79c', rough=0.75, bump=(18, 0.3)), WOOD(K, '6e5228')
    g = K.empty(K.root, (0, 0, 0.36))
    g.rotation_euler = (0.42, -0.16, 0.3)
    K.turned([(0, -0.40), (0.28, -0.37), (0.52, -0.22), (0.64, 0.02), (0.62, 0.08), (0.57, 0.06)], shell, g, seg=60)
    K.turned([(0, -0.34), (0.25, -0.31), (0.47, -0.17), (0.57, 0.06)], inner, g, seg=60)
    K.tube([(0.60, 0, 0.02), (0.76, 0, 0.05), (0.86, 0, 0.16)], 0.095, shell, g, 0.055)
    K.tube([(0.86, 0, 0.16), (0.92, 0, 0.24)], 0.040, stem, g)
    disc(K, g, (-0.08, -0.06, -0.24), 0.17, K.mat('brass1', 'e0a73a', rough=0.3, metal=1.0), (0.25, 0.15, 0.5))


def horn(K):  # hwasubun: the jar that never runs dry
    glaze, rim, light = K.mat('buncheong', '6f9a90', rough=0.16, coat=1.0, spots=('4e776f', 2.0, 0.42, 0.7)), K.mat('rimh', 'e9f0e0', rough=0.25, coat=1.0), K.mat('spill', 'ffd976', rough=0.5, glow=1.2)
    white, brass = K.mat('slip', 'f3efe0', rough=0.4, coat=0.5), K.mat('brass2', 'e8b142', rough=0.26, metal=1.0)
    K.turned([(0, 0), (0.30, 0.0), (0.34, 0.05), (0.56, 0.34), (0.60, 0.52), (0.50, 0.72), (0.32, 0.82), (0.36, 0.92), (0.33, 0.93), (0.27, 0.82), (0, 0.78)], glaze, seg=80)
    K.turned([(0.335, 0.895), (0.385, 0.915), (0.345, 0.945)], rim, seg=60)
    for i in range(10):
        a = i / 10 * T
        K.ball((math.sin(a) * 0.585, -math.cos(a) * 0.585, 0.44), 0.085, white, scale=(1, 1, 1.4), seg=16)
    K.ball((0, 0, 0.90), 0.27, light, scale=(1, 1, 0.35), seg=24)
    for i in range(13):
        a, r = i * 2.4, 0.10 + 0.045 * i
        disc(K, K.root, (math.cos(a) * r * 0.62, math.sin(a) * r * 0.55 - 0.05, 1.02 + 0.10 * (i % 3) - r * 0.35), 0.135, brass, (0.6 * math.sin(i), 0.7 * math.cos(i * 1.7), i))
    for x, y in ((-0.66, -0.26), (0.62, -0.30), (0.10, -0.60)):
        disc(K, K.root, (x, y, 0.03), 0.15, brass, (0.05, 0.05, x * 4))


# ---- holding out
def lid(K):  # the cauldron lid
    ir, wood = IRON(K, '3f434c'), WOOD(K, '9a6434')
    g = tilt(K, (0, 0.04, 0.54), (0.42, 0.10, 0))
    K.turned([(0.0, 0.20), (0.18, 0.19), (0.44, 0.13), (0.68, 0.03), (0.74, -0.02), (0.74, -0.07), (0.66, -0.05), (0, 0.08)], ir, g, seg=90)
    for r, z in ((0.30, 0.168), (0.50, 0.108)):
        K.turned([(r - 0.02, z), (r, z + 0.022), (r + 0.02, z - 0.008)], ir, g, seg=80)
    K.tube([(-0.17, 0, 0.18), (-0.13, 0, 0.36), (0, 0, 0.40), (0.13, 0, 0.36), (0.17, 0, 0.18)], 0.050, ir, g)
    spark = K.mat('clash', 'fff0b0', rough=0.5, glow=1.8)
    for i in range(6):
        a = i / 6 * T + 0.2
        K.turned([(0.05, 0), (0.035, 0.10), (0, 0.28 if i % 2 else 0.40)], spark, at=(0.56, -0.30, 0.56), seg=8).rotation_euler = Vector((math.cos(a), -0.4, math.sin(a))).to_track_quat('Z', 'Y').to_euler()


def cheoyong(K):  # the face on the gate that sickness will not pass
    board, frame, skin, dark, lip, robe, white = PAPER(K, 'ecdcb4'), WOOD(K, '7a4526'), K.mat('face', 'b5583a', rough=0.75), INK(K), K.mat('lipc', '7c1f1a', rough=0.7), K.mat('robe', '2f5f8a', rough=0.8), K.mat('flower', 'fff3e6', rough=0.6)
    g = tilt(K, (0, 0, 0.62), (-0.56, 0.05, 0))
    K.box((0, 0.03, 0), (0.98, 0.05, 1.22), board, g, bevel=0.01)
    for s in (-1, 1):
        K.box((s * 0.50, 0.02, 0), (0.075, 0.10, 1.32), frame, g, bevel=0.02)
        K.box((0, 0.02, s * 0.63), (1.08, 0.10, 0.075), frame, g, bevel=0.02)
    K.ball((0, -0.01, 0.00), 0.31, skin, g, (1.0, 0.36, 1.12), seg=40)
    K.ball((0, -0.03, -0.24), 0.17, skin, g, (1.25, 0.45, 0.72), seg=28)
    for s in (-1, 1):
        K.ball((s * 0.115, -0.115, 0.07), 0.055, white, g, (1.35, 0.4, 0.72), seg=20)
        K.ball((s * 0.115, -0.138, 0.07), 0.024, dark, g, seg=12)
        stroke(K, [(s * 0.04, -0.122, 0.155), (s * 0.13, -0.125, 0.20), (s * 0.25, -0.085, 0.165)], 0.024, dark, g)
        K.ball((s * 0.325, 0.0, -0.02), 0.075, skin, g, (0.55, 0.5, 1.7), seg=18)
        K.ball((s * 0.33, -0.02, -0.16), 0.034, GOLD(K), g, seg=14)
        K.tube([(s * 0.20, 0.0, -0.40), (s * 0.36, -0.01, -0.45), (s * 0.45, 0, -0.57)], 0.105, robe, g)
    K.ball((0, -0.135, -0.02), 0.052, skin, g, (1.0, 0.9, 1.9), seg=20)
    stroke(K, [(-0.13, -0.112, -0.185), (0, -0.128, -0.225), (0.13, -0.112, -0.185)], 0.026, lip, g)
    K.turned([(0, 0.20), (0.20, 0.17), (0.27, 0.05), (0.29, 0)], dark, g, (0, 0.0, 0.24), seg=40).scale = (1, 0.40, 1)
    blossom(K, (-0.15, -0.11, 0.42), 0.13, white, K.mat('ce', 'f0b838', rough=0.5), g, (0, -1, 0.1))
    K.ball((0.14, -0.10, 0.42), 0.075, K.mat('peachc', 'f2a07a', rough=0.5, sss=0.3), g, (1, 0.8, 1), seg=20)


def jamyeong(K):  # the drum that sounds by itself when danger is near
    shell, skin, stud, wave, red, frame = K.mat('shellj', '274f4d', rough=0.4, coat=0.5), K.mat('skinj', 'f2e4c4', rough=0.6, sss=0.2), GOLD(K), K.mat('wavej', 'ffe69a', rough=0.5, glow=1.4), K.mat('motif', 'b8843a', rough=0.6), WOOD(K, '6b3a22')
    g = tilt(K, (0, 0, 0.66), (-0.30, 0, 0.42))
    d = K.empty(g)
    d.rotation_euler = (math.pi / 2, 0, 0)
    K.turned([(0.44, -0.26), (0.50, -0.20), (0.54, 0.0), (0.50, 0.20), (0.44, 0.26)], shell, d, seg=70)
    K.turned([(0, 0.255), (0.44, 0.262), (0.46, 0.245)], skin, d, seg=70)
    K.turned([(0, -0.255), (0.44, -0.262), (0.46, -0.245)], skin, d, seg=70)
    for i in range(18):
        a = i / 18 * T
        K.ball((math.cos(a) * 0.475, math.sin(a) * 0.475, 0.225), 0.030, stud, d, seg=12)
    for k in range(3):
        a0 = k / 3 * T
        K.tube([(math.cos(a0 + t * 0.42) * (0.03 + t * 0.045), math.sin(a0 + t * 0.42) * (0.03 + t * 0.045), 0.268) for t in range(6)], 0.050, red, d, 0.014)
    for s in (-1, 1):
        K.tube([(s * 0.34, 0.0, -0.40), (s * 0.40, 0.0, -0.54), (s * 0.46, 0.0, -0.68)], 0.050, frame, g)
    for q, r in ((0, 0.64), (1, 0.80)):
        for a0 in (-0.62, math.pi - 0.62):
            K.tube([(math.cos(a0 + t * 0.31) * r, -0.10, math.sin(a0 + t * 0.31) * r) for t in range(5)], 0.030 - 0.006 * q, wave, g)


# ---- eaten, lit and thrown on the hill: not treasures
def soup(K):  # a brass bowl of soup and rice, still steaming
    brass, broth, rice, leek, meat, wood, steam = K.mat('bowlb', 'd9a03a', rough=0.28, metal=1.0, bump=(22, 0.18)), K.mat('broth', 'b4622a', rough=0.12, coat=1.0, spots=('d98a3a', 3.0, 0.45, 0.7)), K.mat('rice', 'fff6e2', rough=0.55, sss=0.3), K.mat('leek', '5fa347', rough=0.5), K.mat('meat', '7a3d28', rough=0.55, bump=(20, 0.4)), WOOD(K, '8a4a26'), K.mat('steam', 'fff4dc', rough=1.0, glow=0.55)
    K.turned([(0, 0.02), (0.26, 0.0), (0.28, 0.06), (0.25, 0.09), (0.50, 0.24), (0.62, 0.46), (0.655, 0.58), (0.63, 0.60), (0.59, 0.50)], brass, seg=80)
    K.turned([(0, 0.52), (0.602, 0.52)], broth, seg=60)
    for i in range(34):
        a, r = i * 2.4, 0.052 * math.sqrt(i) * 1.05
        K.ball((-0.12 + math.cos(a) * r, 0.05 + math.sin(a) * r, 0.62 - r * 0.42), 0.075, rice, scale=(1.25, 0.8, 0.8), seg=12)
    for i, (x, y) in enumerate(((0.30, -0.20), (0.38, 0.02), (0.12, -0.34), (0.26, 0.24), (-0.34, -0.26))):
        ring_ = K.turned([(0.045, 0), (0.075, 0), (0.075, 0.045), (0.045, 0.045)], leek, at=(x, y, 0.535), seg=20)
        ring_.rotation_euler = (0.2 * (i % 3), 0.25, 0)
    for x, y, a in ((0.20, -0.06, 0.4), (-0.10, -0.38, -0.3)):
        K.box((x, y, 0.555), (0.24, 0.12, 0.05), meat, rot=(0.1, 0.1, a), bevel=0.02)
    K.tube([(0.42, 0.20, 0.56), (0.66, 0.34, 0.80), (0.86, 0.44, 1.00)], 0.036, wood, r2=0.028)
    for x, k in ((-0.26, 1.0), (0.02, 1.25), (0.26, 0.85)):
        K.tube([(x + 0.075 * math.sin(t * 1.25 + k * 3), 0.1, 0.80 + t * 0.105 * k) for t in range(6)], 0.034, steam, r2=0.006)


def cracker(K):  # a string of paper firecrackers, fuse already lit
    red, band, fuse, spark, cap = K.mat('fire', 'd8362a', rough=0.7, bump=(30, 0.2)), GOLD(K), ROPE(K, 'cdb07a'), K.mat('lit', 'fff2b4', rough=0.5, glow=2.2), K.mat('capc', '5a1a16', rough=0.8)
    g = tilt(K, (0, 0, 0.60), (-0.25, 0.30, 0))
    for i in range(3):
        for s in (-1, 1):
            q = K.empty(g, (s * 0.17, 0.03 * s, 0.26 - i * 0.30))
            q.rotation_euler = (0, s * 1.02, 0)
            K.turned([(0, -0.24), (0.105, -0.23), (0.115, 0), (0.105, 0.23), (0, 0.24)], red, q, seg=28)
            for z in (-0.17, 0.17):
                K.turned([(0.114, z - 0.022), (0.122, z), (0.114, z + 0.022)], band, q, seg=28)
            K.ball((0, 0, 0.235 * s), 0.075, cap, q, (1, 1, 0.3), seg=16)
    K.tube([(0, 0.0, -0.50), (0.02, -0.02, 0.0), (-0.02, 0, 0.42), (0.10, 0, 0.62), (0.26, 0, 0.66)], 0.024, fuse, g)
    for i in range(9):
        a = i / 9 * T
        K.turned([(0.030, 0), (0.020, 0.07), (0, 0.24 if i % 2 else 0.15)], spark, g, (0.29, -0.02, 0.66), seg=8).rotation_euler = Vector((math.cos(a), -0.3, math.sin(a))).to_track_quat('Z', 'Y').to_euler()
    K.ball((0.29, -0.02, 0.66), 0.055, spark, g, seg=16)


def charm(K):  # a yellow slip with a red command on it
    paper, red, edge = K.mat('charmp', 'f7c944', rough=0.8, bump=(26, 0.2), glow=0.10), K.mat('cinnabar', 'c21f12', rough=0.6), K.mat('halo', 'bdf0ff', rough=0.5, glow=1.3)
    g = tilt(K, (0, 0, 0.64), (-0.45, 0.16, 0))
    slab(K, [(-0.29, -0.62), (-0.22, -0.60), (-0.10, -0.63), (0.05, -0.60), (0.18, -0.63), (0.29, -0.61), (0.30, 0.0), (0.29, 0.62), (0, 0.63), (-0.29, 0.62), (-0.30, 0.0)], 0, 0.035, paper, g, 0.008)
    f = -0.032
    for pts, r in (([(-0.19, 0.49), (0, 0.52), (0.19, 0.49)], 0.030), ([(0, 0.52), (0, 0.30)], 0.028), ([(-0.17, 0.34), (0, 0.36), (0.17, 0.34)], 0.028), ([(-0.18, 0.20), (0.18, 0.21), (0.16, 0.04), (-0.17, 0.04), (-0.18, 0.20)], 0.024), ([(-0.15, 0.12), (0.15, 0.125)], 0.018),
                   ([(0, 0.02), (-0.14, -0.10), (0.13, -0.19), (-0.14, -0.29), (0.13, -0.38), (0.0, -0.50)], 0.030), ([(-0.20, -0.44), (-0.12, -0.52)], 0.022), ([(0.20, -0.44), (0.12, -0.52)], 0.022)):
        K.tube([(x, f, z) for x, z in pts], r, red, g, r * 0.6)
    for a0 in (0.35, 3.45):
        K.tube([(math.cos(a0 + t * 0.26) * 0.62, -0.05, math.sin(a0 + t * 0.26) * 0.76) for t in range(6)], 0.022, edge, g, 0.004)


HOARD = {'soup': soup, 'cracker': cracker, 'charm': charm, 'book': lambda K: ledger(K, 'b5702c', False), 'ice': ice, 'soul': soul, 'claw': claw, 'ring': ring, 'bolt': bolt, 'ledger': ledger, 'brazier': brazier, 'straw': straw, 'quern': quern, 'post': post, 'rope': rope, 'gamtu': gamtu,
         'lamp': lamp, 'bell': bell, 'scroll': scroll, 'gourd': gourd, 'horn': horn, 'lid': lid, 'cheoyong': cheoyong, 'jamyeong': jamyeong}
