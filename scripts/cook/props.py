"""What stands on the table. name: (model, width, height, foot, pixels per unit); sizes in output pixels."""
import math

from foes import EYE, eyes


def plate(K):
    china = K.mat('china', 'eef0ea', rough=0.16, coat=1.0)
    blue = K.mat('blue', '3a63b8', rough=0.18, coat=1.0)
    K.turned([(0, 0.05), (1.45, 0.05), (1.62, 0.09), (1.8, 0.2), (2.35, 0.30), (2.42, 0.31), (2.42, 0.27), (1.9, 0.1), (1.5, 0.0), (0, 0)], china, seg=128)
    for r, w in ((2.2, 0.035), (2.08, 0.016), (1.66, 0.02)):
        z = 0.2 + (r - 1.8) * 0.18 if r > 1.8 else 0.115
        K.turned([(r - w, z + 0.0), (r, z + 0.018), (r + w, z + 0.012)], blue, seg=128)
    for i in range(20):
        a = i / 20 * math.tau
        K.ball((math.cos(a) * 1.95, math.sin(a) * 1.95, 0.225), 0.075, blue, scale=(1, 1, 0.14), seg=16)


def cup(K):
    china = K.mat('china', 'f1efe6', rough=0.16, coat=1.0)
    red = K.mat('red', 'c8412f', rough=0.18, coat=1.0)
    tea = K.mat('tea', '8a3d12', rough=0.03, coat=1.0)
    K.turned([(0, 0.02), (0.7, 0.02), (1.35, 0.14), (1.42, 0.17), (1.38, 0.2), (0.75, 0.1), (0, 0.1)], china, seg=96)
    K.turned([(0.0, 0.1), (0.5, 0.1), (0.52, 0.2), (0.78, 0.5), (0.93, 0.95), (0.97, 1.35), (0.94, 1.37), (0.88, 0.95), (0.72, 0.52), (0, 0.3)], china, seg=96)
    K.turned([(0.945, 1.0), (0.968, 1.08), (0.978, 1.16)], red, seg=96)
    K.turned([(0, 1.12), (0.905, 1.12)], tea, seg=64)
    K.tube([(0.9, 0, 1.15), (1.35, 0, 1.2), (1.38, 0, 0.7), (0.8, 0, 0.6)], 0.085, china)


def bottle(K):
    K.cool()
    glass = K.mat('glass', 'bfe3d6', rough=0.03, glass=0.94, ior=1.18, coat=0.6)
    cork = K.mat('cork', 'c79a63', rough=0.9, bump=(16, 0.5))
    label = K.mat('paper', 'f2ead3', rough=0.7)
    ink = K.mat('ink', '24508f', rough=0.7)
    K.turned([(0, 0.03), (0.8, 0.0), (0.9, 0.08), (0.92, 0.3), (0.92, 2.7), (0.86, 3.05), (0.5, 3.5), (0.33, 3.85), (0.32, 4.5), (0.38, 4.55), (0.38, 4.7), (0.30, 4.72)], glass, seg=96)
    K.turned([(0.94, 0.9), (0.945, 0.92), (0.945, 2.1), (0.94, 2.12)], label, seg=96)
    for z in (1.02, 1.98):
        K.turned([(0.95, z), (0.952, z + 0.03), (0.95, z + 0.06)], ink, seg=96)
    K.ball((0, -0.90, 1.5), 0.3, ink, scale=(1, 0.2, 1))
    K.turned([(0, 4.6), (0.27, 4.6), (0.31, 5.0), (0.29, 5.06), (0, 5.06)], cork)


def fork(K):
    tin = K.mat('silver', 'e4e6ea', rough=0.16, metal=1.0)
    K.tube([(0, -2.9, 0.10), (0, -1.5, 0.16), (0, 0.2, 0.12), (0, 0.9, 0.12)], 0.17, tin, None, 0.1)
    K.box((0, 1.25, 0.12), (0.72, 0.7, 0.09), tin, bevel=0.045)
    for x in (-0.3, -0.1, 0.1, 0.3):
        K.tube([(x, 1.45, 0.12), (x, 2.1, 0.15), (x * 1.02, 2.8, 0.24)], 0.06, tin, None, 0.03)


def candle(K):
    brass = K.mat('brass', 'd9a441', rough=0.22, metal=1.0)
    wax = K.mat('wax', 'f6ecd2', rough=0.35, sss=0.9, coat=0.3)
    wick = K.mat('wick', '22160d', rough=1.0)
    K.turned([(0, 0.0), (0.85, 0.02), (0.92, 0.08), (0.88, 0.14), (0.45, 0.16), (0.42, 0.35), (0.36, 0.38), (0, 0.3)], brass, seg=72)
    K.tube([(0.84, 0, 0.1), (1.2, 0, 0.3), (1.1, 0, 0.55), (0.45, 0, 0.32)], 0.06, brass)
    K.turned([(0.3, 0.3), (0.31, 1.7), (0.33, 1.75), (0.28, 1.79), (0.16, 1.70), (0, 1.68)], wax, dent=lambda p: p * 1.0)
    for i, (a, h) in enumerate(((0.4, 0.5), (1.5, 0.8), (2.8, 0.35), (4.0, 0.95), (5.2, 0.6))):
        K.ball((math.cos(a) * 0.3, math.sin(a) * 0.3, 1.72 - h * 0.5), 0.075, wax, scale=(1, 1, h / 0.15 * 0.55))
    K.tube([(0, 0, 1.66), (0.01, 0, 1.8), (0.04, 0, 1.9)], 0.022, wick)
    K.area((0, -0.05, 2.15), (0, 0, 0), 0.25, 18, 'ffb45a')


def butter(K):
    china = K.mat('china', 'dfe9e6', rough=0.16, coat=1.0)
    fat = K.mat('butter', 'ffdf6e', rough=0.32, sss=0.7, coat=0.4, bump=(6, 0.06))
    K.box((0, 0, 0.08), (3.3, 1.9, 0.12), china, bevel=0.06)
    K.box((0, 0, 0.17), (3.0, 1.6, 0.06), china, bevel=0.03)
    K.box((0.25, 0, 0.62), (1.9, 0.95, 0.86), fat, bevel=0.07)
    K.box((-0.98, 0.0, 0.42), (0.2, 0.92, 0.8), fat, rot=(0, -1.05, 0), bevel=0.04)
    for i, (x, y) in enumerate(((-0.9, -0.45), (1.35, 0.5), (1.3, -0.5))):
        K.ball((x, y, 0.22), 0.13, fat, scale=(1.4, 1, 0.5), lump=0.3, seed=i)


def salt(K):
    K.cool()
    glass = K.mat('glass', 'e6f2ff', rough=0.04, glass=0.92, ior=1.16, coat=0.6)
    tin = K.mat('tin', 'dfe3e8', rough=0.2, metal=1.0)
    grain = K.mat('grain', 'ffffff', rough=0.8, bump=(40, 0.8))
    dark = K.mat('dark', '222831', rough=0.6)
    K.turned([(0, 0.0), (0.52, 0.0), (0.56, 0.06), (0.42, 1.25), (0.40, 1.3)], glass, seg=8)
    K.turned([(0, 0.05), (0.48, 0.05), (0.42, 0.8), (0, 0.86)], grain, seg=8)
    K.turned([(0.45, 1.24), (0.47, 1.3), (0.45, 1.52), (0.3, 1.70), (0, 1.76)], tin, seg=48)
    for i in range(6):
        a = i / 6 * math.tau
        K.ball((math.cos(a) * 0.17, math.sin(a) * 0.17, 1.735), 0.035, dark, scale=(1, 1, 0.3), seg=12)


def jam(K):
    glass = K.mat('glass', 'ffd9d0', rough=0.05, glass=0.6, ior=1.15, coat=1.0)
    berry = K.mat('jam', 'c4172c', rough=0.1, coat=1.0, sss=0.4, spots=('8a0f22', 5, 0.4, 0.7))
    cloth = K.mat('lid', 'f1ede0', rough=0.9, spots=('4f8f6a', 9, 0.5, 0.52))
    string = K.mat('string', 'b98a4a', rough=0.9)
    paper = K.mat('paper', 'f6efdd', rough=0.7)
    K.turned([(0, 0.02), (0.72, 0.0), (0.8, 0.1), (0.8, 1.15), (0.68, 1.32)], berry, seg=64)
    K.turned([(0.815, 0.08), (0.82, 0.12), (0.82, 1.15), (0.70, 1.34)], glass, seg=64)
    K.turned([(0.0, 1.52), (0.62, 1.5), (0.72, 1.4), (0.74, 1.3), (0.95, 1.12)], cloth, seg=96, dent=lambda p: p if p.z > 1.35 else type(p)((p.x * (1 + 0.06 * math.sin(math.atan2(p.y, p.x) * 14)), p.y * (1 + 0.06 * math.sin(math.atan2(p.y, p.x) * 14)), p.z)))
    K.turned([(0.76, 1.28), (0.79, 1.31), (0.76, 1.34)], string, seg=64)
    K.ball((0, -0.80, 0.62), 0.36, paper, scale=(1.2, 0.12, 0.8))


def sugar(K):
    cube = K.mat('sugar', 'fbf7ee', rough=0.75, sss=0.3, bump=(60, 0.9))
    for x, y, z, r in ((-0.33, 0.05, 0.3, 0.2), (0.36, 0.12, 0.3, -0.35), (0.02, 0.05, 0.9, 0.5), (0.1, -0.55, 0.3, 0.9)):
        K.box((x, y, z), (0.6, 0.6, 0.6), cube, rot=(0, 0, r), bevel=0.05)


def cookie(K):
    dough = K.mat('dough', 'c98a45', rough=0.8, spots=('a5682d', 4, 0.4, 0.7), bump=(9, 0.6))
    choc = K.mat('choc', '3d1c0d', rough=0.25, coat=0.5)
    K.ball((0, 0, 0.1), 0.62, dough, scale=(1, 1, 0.24), lump=0.14, freq=3)
    for i in range(9):
        a, r = i * 2.4, 0.13 + 0.05 * i
        K.ball((math.cos(a) * r, math.sin(a) * r, 0.23), 0.075, choc, scale=(1, 0.85, 0.7), lump=0.3, seed=i, seg=20)


def berry(K):
    red = K.mat('berry', 'dc2430', rough=0.16, coat=1.0, sss=0.35)
    seed = K.mat('seed', 'ffd870', rough=0.4)
    leaf = K.mat('leaf', '3f9a3b', rough=0.5, coat=0.4)
    g = K.empty(K.root, (0, 0, 0.34))
    g.rotation_euler = (math.radians(62), math.radians(18), 0.5)
    K.turned([(0, -0.5), (0.13, -0.44), (0.3, -0.15), (0.39, 0.12), (0.34, 0.3), (0.16, 0.37), (0, 0.36)], red, g)
    for j in range(5):
        z = -0.32 + j * 0.13
        r = (0.18, 0.27, 0.345, 0.385, 0.385)[j]
        for i in range(8):
            a = (i + 0.5 * (j % 2)) / 8 * math.tau
            K.ball((math.cos(a) * r, math.sin(a) * r, z), 0.02, seed, g, (1, 1, 1.6), seg=10)
    for i in range(6):
        a = i / 6 * math.tau
        K.tube([(0, 0, 0.36), (math.cos(a) * 0.18, math.sin(a) * 0.18, 0.44), (math.cos(a) * 0.34, math.sin(a) * 0.34, 0.34)], 0.05, leaf, g, 0.01)


# ---- places to visit
def snack(K, opened=False):
    card = K.mat('card', 'f2b01e', rough=0.42, coat=0.35)
    red = K.mat('red', 'd8372b', rough=0.42, coat=0.35)
    white = K.mat('white', 'fdf7e6', rough=0.5)
    dark = K.mat('dark', '3a1c10', rough=0.9)
    gold = K.mat('gold', 'ffd34d', rough=0.2, metal=0.9)
    K.box((0, 0, 0.42), (1.15, 0.8, 0.84), card, bevel=0.03)
    K.box((0, 0, 0.42), (0.24, 0.82, 0.86), red, bevel=0.02)
    K.box((0, -0.01, 0.42), (1.17, 0.81, 0.2), red, bevel=0.02)
    if opened:
        K.box((0, 0, 0.845), (1.0, 0.66, 0.02), dark, bevel=0)
        for s in (-1, 1):
            K.box((0.62 * s, 0, 1.0), (0.5, 0.78, 0.03), card, rot=(0, -s * 1.0, 0), bevel=0.01)
            K.box((0, 0.42 * s, 0.98), (1.1, 0.4, 0.03), card, rot=(s * -0.7, 0, 0), bevel=0.01)
    else:
        for s in (-1, 1):
            o = K.ball((0.2 * s, 0, 0.98), 0.2, red, scale=(1.1, 0.5, 0.62))
            o.rotation_euler = (0, s * 0.35, 0)
        K.ball((0, 0, 0.93), 0.1, red)
        K.ball((0, -0.42, 0.42), 0.17, gold, scale=(1, 0.3, 1))


def vending(K):
    shell = K.mat('shell', '1fa3a0', rough=0.25, coat=1.0)
    dark = K.mat('dark', '141a26', rough=0.2, coat=1.0)
    lit = K.mat('lit', 'fff0c9', rough=0.5, glow=2.6)
    tin = K.mat('tin', 'd9dee3', rough=0.25, metal=1.0)
    K.box((0, 0, 1.12), (1.5, 1.05, 2.2), shell, bevel=0.12, seg=6)
    K.box((-0.12, -0.52, 1.42), (1.0, 0.06, 1.25), dark, bevel=0.04)
    K.box((0, -0.5, 2.06), (1.3, 0.12, 0.2), lit, bevel=0.04)
    colours = ('e2523f', 'ffbe2e', '7fc95a', 'f49ac2', '5aa7e8', 'f7f0de')
    for j in range(3):
        K.box((-0.12, -0.545, 0.93 + j * 0.38), (0.94, 0.05, 0.035), lit, bevel=0)
        for i in range(4):
            m = K.mat(f'c{(i + j) % 6}', colours[(i + j) % 6], rough=0.25, coat=0.8, glow=0.25)
            K.turned([(0, 0), (0.085, 0), (0.09, 0.02), (0.09, 0.2), (0.06, 0.24), (0, 0.24)], m, at=(-0.47 + i * 0.235, -0.6, 0.955 + j * 0.38), seg=20)
    K.box((0.54, -0.53, 1.45), (0.2, 0.06, 0.6), tin, bevel=0.02)
    for i in range(3):
        K.ball((0.54, -0.57, 1.62 - i * 0.15), 0.04, lit, seg=14)
    K.box((-0.12, -0.53, 0.42), (0.9, 0.06, 0.3), dark, bevel=0.04)


def pot(K):
    iron = K.mat('iron', 'c9462f', rough=0.2, coat=1.0)
    inside = K.mat('in', 'efe6d3', rough=0.3, coat=0.5)
    soup = K.mat('soup', 'e8862a', rough=0.06, coat=1.0, spots=('c04a18', 3, 0.45, 0.7), glow=0.25)
    green = K.mat('scallion', '6fbf4a', rough=0.4, coat=0.3)
    egg = K.mat('egg', 'fff4d8', rough=0.3, coat=0.6)
    yolk = K.mat('yolk', 'ffb01f', rough=0.12, coat=1.0)
    K.turned([(0, 0.05), (0.85, 0.05), (1.1, 0.25), (1.18, 0.6), (1.2, 1.0), (1.27, 1.03), (1.25, 1.08), (1.12, 1.06)], iron, seg=96)
    K.turned([(1.13, 1.06), (1.08, 0.7), (0, 0.6)], inside, seg=96)
    K.turned([(0, 0.92), (1.115, 0.92)], soup, seg=64)
    for s in (-1, 1):
        K.tube([(1.15 * s, -0.3, 0.88), (1.5 * s, -0.28, 0.92), (1.5 * s, 0.28, 0.92), (1.15 * s, 0.3, 0.88)], 0.085, iron)
    K.ball((0.25, -0.25, 0.93), 0.36, egg, scale=(1, 0.85, 0.12), lump=0.15)
    K.ball((0.27, -0.26, 0.97), 0.16, yolk, scale=(1, 1, 0.5))
    for i in range(16):
        a, r = i * 2.4, 0.3 + 0.045 * i
        K.turned([(0.035, 0), (0.06, 0), (0.06, 0.05), (0.035, 0.05), (0.035, 0)], green, at=(math.cos(a) * r, math.sin(a) * r, 0.92), seg=14)


def blender(K):
    K.cool()
    base = K.mat('base', 'f0efe9', rough=0.22, coat=1.0)
    glass = K.mat('glass', 'e2f3ff', rough=0.04, glass=0.92, ior=1.14, coat=0.6)
    pink = K.mat('mash', 'f2789f', rough=0.25, coat=0.6, sss=0.4, spots=('ffc1d2', 4, 0.45, 0.7))
    tin = K.mat('tin', 'd9dee3', rough=0.22, metal=1.0)
    knob = K.mat('knob', 'e2523f', rough=0.3, coat=0.8, glow=0.3)
    K.turned([(0, 0.0), (0.62, 0.0), (0.66, 0.08), (0.52, 0.72), (0.4, 0.8), (0, 0.8)], base, seg=48)
    K.ball((0, -0.6, 0.35), 0.15, knob, scale=(1, 0.5, 1))
    K.turned([(0, 0.8), (0.42, 0.8), (0.44, 0.9), (0, 0.9)], tin, seg=48)
    K.turned([(0, 0.92), (0.38, 0.92), (0.5, 1.7), (0, 1.78)], pink, seg=48)
    K.turned([(0.4, 0.9), (0.42, 0.92), (0.58, 2.1), (0.6, 2.12)], glass, seg=48)
    K.turned([(0.6, 2.1), (0.62, 2.14), (0.6, 2.22), (0.25, 2.26), (0.24, 2.36), (0, 2.38)], base, seg=48)
    K.tube([(0.56, 0, 1.9), (0.92, 0, 1.9), (0.88, 0, 1.2), (0.46, 0, 1.15)], 0.055, base)


def milk(K):
    paper = K.mat('paper', 'e9e6d2', rough=0.75)
    blue = K.mat('blue', '4c6f9e', rough=0.7)
    fur = K.mat('fur', '8fa596', rough=1.0, sheen=0.6, spots=('d9dfd2', 4.0, 0.5, 0.75))
    ooze = K.mat('ooze', 'c9d98a', rough=0.3, coat=0.5, glow=0.35)
    K.box((0, 0, 0.75), (0.95, 0.95, 1.5), paper, bevel=0.04)
    K.box((0, 0, 0.38), (0.97, 0.97, 0.5), blue, bevel=0.03)
    roof = K.mat('roof', 'd9503f', rough=0.6)
    K.root.rotation_euler = (0, 0, 0.5)
    h = 0.62
    K.mesh([(-0.47, -0.47, 1.48), (0.47, -0.47, 1.48), (0.47, 0.47, 1.48), (-0.47, 0.47, 1.48), (-0.47, 0, 1.48 + h), (0.47, 0, 1.48 + h)], [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)], roof, smooth=False)
    K.box((0, 0, 1.48 + h + 0.1), (0.95, 0.06, 0.26), paper, bevel=0.01)
    K.fur((-0.3, -0.42, 1.3), 0.24, fur, 1800, 0.09, None, (1, 0.6, 1), seed=3)
    K.fur((0.36, -0.3, 1.62), 0.2, fur, 1400, 0.08, None, (1, 1, 0.8), seed=4)
    eyes(K, K.root, ((-0.16, 0.92), (0.2, 0.95)), 0.05, -0.475)
    for x, l in ((0.0, 0.5), (0.3, 0.32), (-0.36, 0.25)):
        K.ball((x, -0.49, 0.62 - l * 0.4), 0.06, ooze, scale=(1, 0.5, l / 0.1))
    K.ball((0.1, -0.75, 0.02), 0.42, ooze, scale=(1.2, 0.7, 0.08), lump=0.3)


def cloche(K, lifted=False):
    silver = K.mat('silver', 'eceef2', rough=0.07, metal=1.0)
    brass = K.mat('brass', 'e5b04a', rough=0.18, metal=1.0)
    K.turned([(0, 0.0), (1.7, 0.02), (2.0, 0.1), (2.05, 0.16), (1.95, 0.17), (1.65, 0.09), (0, 0.08)], silver, seg=128)
    if lifted:
        return
    K.turned([(1.62, 0.1), (1.68, 0.12), (1.68, 0.2), (1.6, 0.26)] + [(1.6 * math.cos(t * math.pi / 2 / 14), 0.26 + 1.38 * math.sin(t * math.pi / 2 / 14)) for t in range(1, 15)], silver, seg=128)
    K.turned([(0, 1.62), (0.14, 1.63), (0.08, 1.74), (0.17, 1.86), (0.2, 1.97), (0.13, 2.08), (0, 2.11)], brass, seg=48)
    K.turned([(1.69, 0.13), (1.715, 0.165), (1.69, 0.2)], brass, seg=128)


PROPS = {
    'plate': (plate, 700, 590, 272, 138), 'cup': (cup, 420, 400, 150, 138), 'bottle': (bottle, 380, 620, 150, 130), 'fork': (fork, 180, 640, 318, 130),
    'candle': (candle, 380, 350, 120, 140), 'butter': (butter, 560, 400, 170, 140), 'salt': (salt, 250, 300, 90, 140), 'jam': (jam, 330, 330, 115, 140),
    'sugar': (sugar, 260, 270, 110, 140), 'cookie': (cookie, 220, 170, 80, 150), 'berry': (berry, 190, 180, 70, 150),
    'snack': (snack, 280, 260, 90, 150), 'snack-open': (lambda K: snack(K, True), 340, 300, 100, 150), 'vending': (vending, 370, 440, 120, 150),
    'pot': (pot, 500, 440, 172, 140), 'blender': (blender, 330, 450, 110, 150), 'milk': (milk, 300, 500, 120, 150), 'cloche': (cloche, 660, 540, 236, 145), 'cloche-open': (lambda K: cloche(K, True), 660, 500, 236, 145),
}
