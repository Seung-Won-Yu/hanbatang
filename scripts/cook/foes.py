"""Everything gone bad. No shine at all: dull fur, dry crust, and eyes the colour of danger."""
import math

EYE = 'c8ff3d'


def eyes(K, body, spots, r, y):
    glow = K.mat('eye', EYE, rough=0.5, glow=5.0)
    pit = K.mat('pit', '0d1210', rough=1.0)
    for x, z in spots:
        K.ball((x, y, z), r * 1.7, pit, body, (1.05, 0.5, 1.05), seg=24)
        K.ball((x, y - r * 0.75, z), r, glow, body, (1.15, 0.5, 0.8), seg=24)


def mold(K, tint=0):
    # Three moulds with three outlines: a round one, a tall one on pins, a low wide one.
    a, b, spot = (('3f9c86', '1f5a4c', 'cfeee0'), ('6f7fd0', '343a78', 'd8dcff'), ('c9a63c', '6e5316', 'f4e6b0'))[tint]
    core = K.mat('core', b, rough=1.0)
    fur = K.mat('fur', a, rough=1.0, sheen=0.5, spots=(spot, 3.0, 0.54, 0.75))
    body = K.empty(K.root, (0, 0, 0.27))
    wide = ((1.08, 1, 0.92), (0.88, 0.86, 1.18), (1.34, 1.05, 0.7))[tint]
    K.ball((0, 0, 0), 0.25, core, body, wide, lump=0.2, seed=tint)
    K.fur((0, 0, 0), 0.245, fur, 5200, 0.11 if tint == 1 else 0.13, body, wide, seed=tint + 2, thick=0.0065, keep=lambda n: not (n.y < -0.72 and abs(n.z) < 0.42))
    if tint == 1:
        head = K.mat('pin', '1d2038', rough=0.8)
        for i, (x, y, z) in enumerate(((-0.13, 0.02, 0.5), (0.02, 0.06, 0.6), (0.15, 0.0, 0.48), (0.06, -0.08, 0.42), (-0.05, -0.1, 0.45))):
            K.tube([(x * 0.6, y * 0.6, 0.2), (x * 0.9, y, z * 0.7), (x, y, z)], 0.011, fur, body)
            K.ball((x, y, z), 0.045, head, body, seg=20)
    if tint == 2:
        for x, z, r in ((-0.27, 0.06, 0.13), (0.28, 0.04, 0.12), (0.05, 0.17, 0.14)):
            K.fur((x, 0.02, z), r, fur, 1300, 0.09, body, (1, 1, 0.9), seed=int(x * 50) + 60, thick=0.0065)
    eyes(K, body, ((-0.1, 0.03), (0.105, 0.04)) if tint != 2 else ((-0.12, 0.0), (0.12, 0.01)), 0.052, -0.235 if tint != 1 else -0.2)
    feet = []
    for s in (-1, 1):
        g = K.empty(K.root, (0.1 * s, 0, 0.07))
        K.ball((0, -0.03, -0.015), 0.07, core, g, (1, 1.2, 0.75))
        feet.append(g)
    return body, [], feet


def bread(K, tint=0):
    crumb = K.mat('crumb', 'bda981', rough=1.0, spots=('9d8a68', 6, 0.4, 0.7), bump=(24, 0.6))
    crust = K.mat('crust', '7a4c28', rough=0.9, spots=('54331d', 4, 0.4, 0.7), bump=(12, 0.4))
    fur = K.mat('fur', '6f8f83', rough=1.0, sheen=0.6, spots=('cfd9cc', 4.0, 0.5, 0.75))
    body = K.empty(K.root, (0, 0, 0.14))
    outline = []
    for i in range(56):
        t = i / 56 * math.tau
        x, z = math.sin(t), -math.cos(t)
        w = 0.46 + (0.05 if z > 0.25 else 0)
        outline.append((max(-1, min(1, x * 1.35)) * w, max(-1, min(1, z * 1.3)) * 0.44 + 0.46 + (0.05 * (1 - x * x) if z > 0.4 else 0)))
    for grow, depth, mat in ((1.0, 0.13, crust), (0.88, 0.142, crumb)):
        v = [(x * grow, y, (z - 0.46) * grow + 0.46) for y in (-depth, depth) for x, z in outline]
        n = len(outline)
        f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)]
        o = K.mesh(v, f, mat, body, smooth=False)
        m = o.modifiers.new('b', 'BEVEL')
        m.width, m.segments, m.limit_method = 0.045, 4, 'ANGLE'
    for i, (x, y, z, r) in enumerate(((-0.26, -0.11, 0.76, 0.17), (0.34, -0.1, 0.22, 0.15), (0.12, 0.08, 0.93, 0.15), (-0.38, 0.0, 0.2, 0.12), (0.3, 0.12, 0.7, 0.2))):
        K.fur((x, y, z), r, fur, 1500, 0.07, body, (1, 0.35, 1), seed=i + 5, thick=0.006)
    eyes(K, body, ((-0.14, 0.5), (0.16, 0.52)), 0.05, -0.155)
    pit = K.mat('pit', '0d1210', rough=1.0)
    K.ball((0.01, -0.145, 0.27), 0.12, pit, body, (1.25, 0.25, 0.55), lump=0.3)
    feet = []
    for s in (-1, 1):
        g = K.empty(K.root, (0.2 * s, 0, 0.09))
        K.ball((0, -0.04, -0.01), 0.1, crust, g, (1, 1.2, 0.75))
        feet.append(g)
    return body, [], feet


def spore(K, tint=0):
    stalk = K.mat('stalk', 'b9b59b', rough=1.0, bump=(14, 0.5))
    cap = K.mat('cap', '6b5a78', rough=0.95, spots=('45395a', 4, 0.4, 0.7), bump=(9, 0.4))
    fur = K.mat('fur', '9aa58f', rough=1.0, sheen=0.5)
    glow = K.mat('eye', EYE, rough=0.5, glow=5.0)
    body = K.empty(K.root, (0, 0, 0.08))
    K.turned([(0.16, 0), (0.12, 0.08), (0.095, 0.25), (0.1, 0.42), (0.14, 0.52)], stalk, body)
    K.turned([(0.1, 0.46), (0.3, 0.44), (0.345, 0.49), (0.33, 0.58), (0.26, 0.70), (0.15, 0.79), (0, 0.82)], cap, body, dent=lambda p: p * (1 + 0.05 * math.sin(p.x * 14) * math.cos(p.y * 11)))
    for i, (a, h, r) in enumerate(((0.3, 0.68, 0.045), (1.5, 0.63, 0.055), (2.6, 0.7, 0.04), (3.9, 0.62, 0.05), (5.1, 0.7, 0.05), (0.9, 0.76, 0.035))):
        q = 0.36 * math.sqrt(max(0, 1 - ((h - 0.44) / 0.40) ** 2))
        K.ball((math.sin(a) * q * 0.9, -math.cos(a) * q * 0.9, h), r, glow, body, (1, 1, 0.7), seg=20)
    K.fur((0, 0, 0.03), 0.17, fur, 900, 0.07, body, (1, 1, 0.4), seed=9)
    eyes(K, body, ((-0.05, 0.3), (0.055, 0.31)), 0.026, -0.1)
    return body, [], []


def fly(K, tint=0):
    dark = K.mat('body', '3a3440', rough=0.8)
    red = K.mat('eyered', EYE, rough=0.5, glow=3.0)
    wing = K.mat('wing', 'cfd6e6', rough=0.7, glass=0.55, ior=1.05)
    body = K.empty(K.root, (0, 0, 0.45))
    K.ball((0, 0.06, 0), 0.105, dark, body, (0.85, 1.35, 0.85))
    K.ball((0, -0.1, 0.02), 0.075, dark, body)
    for s in (-1, 1):
        K.ball((0.05 * s, -0.135, 0.04), 0.042, red, body, seg=20)
    wings = []
    for s in (-1, 1):
        g = K.empty(body, (0.04 * s, 0.0, 0.07))
        K.ball((0.17 * s, 0.05, 0.03), 0.16, wing, g, (1.1, 0.5, 0.06), seg=24)
        wings.append(g)
    return body, wings, []


def tomato(K, tint=0):
    skin = K.mat('skin', '7c2f24', rough=0.75, spots=('3f201a', 2.5, 0.42, 0.62), bump=(7, 0.35))
    green = K.mat('leaf', '4d5a33', rough=0.95)
    fur = K.mat('fur', '8fa596', rough=1.0, sheen=0.6, spots=('d9dfd2', 4.0, 0.5, 0.75))
    body = K.empty(K.root, (0, 0, 0.1))

    def sag(p):
        a = math.atan2(p.y, p.x)
        k = 1 + 0.06 * math.cos(a * 6)
        return type(p)((p.x * k, p.y * k, p.z - 0.05 * max(0, p.x) * 2))
    K.turned([(0, 0.0), (0.34, 0.01), (0.52, 0.12), (0.56, 0.28), (0.5, 0.46), (0.34, 0.58), (0.16, 0.6), (0, 0.54)], skin, body, dent=sag)
    for i in range(6):
        a = i / 6 * math.tau
        K.tube([(0, 0, 0.56), (math.cos(a) * 0.15, math.sin(a) * 0.15, 0.64), (math.cos(a) * 0.3, math.sin(a) * 0.3, 0.56)], 0.035, green, body, 0.01)
    K.tube([(0, 0, 0.55), (0.02, 0, 0.68), (0.08, 0.02, 0.75)], 0.035, green, body)
    for i, (x, y, z, r) in enumerate(((-0.36, -0.2, 0.42, 0.18), (0.4, 0.05, 0.4, 0.17), (0.12, 0.3, 0.52, 0.2))):
        K.fur((x, y, z), r, fur, 1700, 0.08, body, (1, 1, 0.6), seed=i + 15, thick=0.006)
    eyes(K, body, ((-0.12, 0.33), (0.17, 0.35)), 0.05, -0.53)
    feet = []
    for s in (-1, 1):
        g = K.empty(K.root, (0.2 * s, 0, 0.08))
        K.ball((0, -0.04, -0.01), 0.11, green, g, (1, 1.2, 0.7))
        feet.append(g)
    return body, [], feet


FOES = {'mold': mold, 'bread': bread, 'spore': spore, 'fly': fly, 'tomato': tomato}


# The wedding cake loses its lowest tier each time it is beaten; the candles ride down with it.
def cake(K, tiers):
    cream = K.mat('cream', 'ded9c4', rough=0.55, sss=0.4, spots=('a9b79a', 3.2, 0.48, 0.72), bump=(5, 0.25))
    pipe = K.mat('pipe', 'cfa3ad', rough=0.5, sss=0.4, spots=('93a58c', 4, 0.5, 0.7))
    dark = K.mat('gum', '2a0f16', rough=0.7)
    sponge = K.mat('sponge', '8c4a35', rough=0.9, bump=(14, 0.6))
    tooth = K.mat('tooth', 'fff3da', rough=0.35, coat=0.6)
    grey = K.mat('fur', '8fa596', rough=1.0, sheen=0.6, spots=('d9dfd2', 4.0, 0.5, 0.75))
    wax = K.mat('wax', 'e7a24a', rough=0.35, sss=0.6)
    fire = K.mat('fire', 'c8ff3d', glow=9.0)
    sizes = ((1.5, 0.92), (1.16, 0.8), (0.82, 0.74))[3 - tiers:]
    z = 0.0
    for t, (r, h) in enumerate(sizes):
        n = round(r * 17)
        K.turned([(0, z), (r * 0.99, z), (r, z + 0.06), (r, z + h - 0.09), (r - 0.09, z + h), (0, z + h)], cream, seg=96)
        for i in range(n):
            a = i / n * math.tau
            K.ball((math.cos(a) * r, math.sin(a) * r, z + 0.07), 0.12, pipe, scale=(1, 1, 0.9), seg=16)
            if i % 2 == 0:
                l = 0.13 + 0.16 * abs(math.sin(i * 2.3 + t))
                K.ball((math.cos(a) * (r - 0.0), math.sin(a) * (r - 0.0), z + h - 0.07 - l * 0.6), 0.085, pipe, scale=(1, 1, l / 0.085), seg=16)
        for i in range(3):
            a = i * 2.1 + t * 1.3 + 0.5
            K.fur((math.cos(a) * r * 0.92, math.sin(a) * r * 0.92, z + h * (0.45 + 0.25 * i / 2)), 0.26 - t * 0.03, grey, 1500, 0.1, None, (1, 1, 0.8), seed=t * 5 + i)
        k = r / 1.5
        for s in (-1, 1):
            a = -math.pi / 2 + s * 0.30
            K.ball((math.cos(a) * r * 0.97, math.sin(a) * r * 0.97, z + h * 0.68), 0.17 * k + 0.03, dark, scale=(1, 0.5, 0.85))
        eyes(K, K.root, ((-0.44 * k, z + h * 0.67), (0.44 * k, z + h * 0.67)), 0.085 * k + 0.02, -r * 0.985)
        if t == 0:
            K.ball((0, -r * 0.93, z + h * 0.33), 0.5 * k, dark, scale=(1.15, 0.4, 0.42))
            K.ball((0, -r * 0.97, z + h * 0.22), 0.36 * k, sponge, scale=(1.1, 0.3, 0.3))
            for i in range(7):
                x = (i - 3) * 0.145 * k
                K.turned([(0, -0.1 * k), (0.055 * k, 0.04 * k), (0.06 * k, 0.09 * k), (0, 0.1 * k)], tooth, at=(x, -r * 1.10 + abs(x) * 0.22, z + h * 0.46 - abs(x) * 0.08), seg=14)
        z += h
    for i in range(5):
        a = i / 5 * math.tau + 0.3
        x, y = math.cos(a) * 0.42, math.sin(a) * 0.42
        K.turned([(0, 0), (0.05, 0), (0.05, 0.42), (0, 0.44)], wax, at=(x, y, z), seg=16)
        K.turned([(0, 0), (0.055, 0.07), (0.03, 0.17), (0, 0.27)], fire, at=(x, y, z + 0.45), seg=16)
