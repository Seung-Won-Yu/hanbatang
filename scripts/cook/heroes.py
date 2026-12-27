"""The four heroes. Each function builds the model and returns its parts: body, arms, legs. pose() moves them.

A dokkaebi has no horns here: the horned one came from pictures of the Japanese oni.
"""
import math

from mathutils import Vector


def eyes(K, par, y, z, gap, r, iris='1a0d08', white='fffaf0', look=0.0):
    w, p = K.mat('eyewhite' + white, white, rough=0.12, coat=1.0), K.mat('iris' + iris, iris, rough=0.08, coat=1.0)
    for s in (-1, 1):
        K.ball((s * gap, y, z), r, w, par, (1, 0.62, 1.08), seg=32)
        K.ball((s * gap * 0.93 + look, y - r * 0.40, z - r * 0.05), r * 0.62, p, par, (1, 0.5, 1.06), seg=28)
        K.ball((s * gap * 0.93 + look - r * 0.2, y - r * 0.68, z + r * 0.22), r * 0.17, w, par, seg=12)


# A wide open smile laid on the front of a head of radius `ball`, corners up, with a few teeth.
def grin(K, head, ball, wide, deep, z, teeth=()):
    mouth, tongue, tooth = K.mat('grin', '4a0f12', rough=0.4), K.mat('tongue', 'e8798a', rough=0.4), K.mat('tooth', 'fff6e0', rough=0.25, coat=0.6)
    ring = [i / 40 * math.tau for i in range(40)]
    v = [Vector((math.cos(t) * wide, 0, math.sin(t) * (deep if math.sin(t) < 0 else 0) + 0.32 * wide * math.cos(t) ** 2)) for t in ring]
    on = lambda x, y, out: Vector((x, -math.sqrt(max(0.01, ball ** 2 - (x / 1.12) ** 2 - (y + z) ** 2 * 1.05)) - out, y + z))
    fan = [(i, (i + 1) % 40, 40) for i in range(40)]
    K.mesh([on(p.x, p.z, 0.012) for p in v] + [on(0, -0.17 * deep, 0.012)], fan, mouth, head)
    K.mesh([on(p.x * 0.5, p.z * 0.45 - 0.45 * deep, 0.018) for p in v] + [on(0, -0.6 * deep, 0.022)], fan, tongue, head)
    for x in teeth:
        K.box(on(x, 0.32 * wide * (x / wide) ** 2 - 0.016, 0.012), (0.040, 0.02, 0.042), tooth, head, (0, 0, x * 2.6), bevel=0.011)


# Straw shoes, white trousers tied at the shin.
def leg(K, x, cloth, shoe, tie, size=1.0):
    g = K.empty(K.root, (x, 0, 0.26 * size))
    K.ball((0, 0, 0.0), 0.125 * size, cloth, g, (1, 1, 1.05), seg=28)
    K.tube([(0, 0, -0.06 * size), (0, 0, -0.17 * size)], 0.062 * size, tie, g)
    K.ball((0, -0.05 * size, -0.215 * size), 0.088 * size, shoe, g, (0.88, 1.45, 0.52), seg=24)
    return g


# A flat band through the points, standing on its edge if `up` is given, else lying on the body it wraps.
def sash(K, pts, wide, m, par, up=None, n=60):
    P = [Vector(p) for p in pts]
    P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]
    v, f = [], []
    at = lambda t: (lambda i, u: 0.5 * (2 * P[i + 1] + (P[i + 2] - P[i]) * u + (2 * P[i] - 5 * P[i + 1] + 4 * P[i + 2] - P[i + 3]) * u * u + (3 * P[i + 1] - P[i] - 3 * P[i + 2] + P[i + 3]) * u ** 3))(min(int(t), len(P) - 4), t - min(int(t), len(P) - 4))
    for i in range(n + 1):
        t = i / n * (len(P) - 3)
        c, d = at(t), at(min(t + 0.02, len(P) - 3)) - at(max(t - 0.02, 0))
        side = Vector(up) if up else d.cross(Vector((c.x, c.y, 0))).normalized()
        v += [c + side * wide, c - side * wide]
        if i:
            f.append((2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i))
    o = K.mesh(v, f, m, par)
    o.modifiers.new('s', 'SOLIDIFY').thickness = 0.012 if up is None else 0.006
    return o


def dokkaebi(K):
    skin = K.mat('skin', '6f9fe0', rough=0.45, sss=0.25, coat=0.2, spots=('86b6ee', 2.4, 0.4, 0.7), bump=(16, 0.1))
    fur = K.mat('fur', '6b3418', rough=0.7, sheen=0.5)
    brow = K.mat('brow', '3a1a0d', rough=0.8)
    cloth = K.mat('cloth', 'f1e8d3', rough=0.85, sheen=0.3, bump=(60, 0.12))
    vest = K.mat('vest', '8a2f3c', rough=0.7, sheen=0.4, bump=(60, 0.12))
    red, gold = K.mat('sash', 'f0b32e', rough=0.65, sheen=0.3), K.mat('gold', 'e0a93b', rough=0.3, metal=1.0)
    straw = K.mat('straw', 'd9b36a', rough=0.75, bump=(40, 0.5))
    wood = K.mat('wood', '8a5630', rough=0.55, coat=0.25, spots=('5b3419', 3.2, 0.42, 0.66), bump=(12, 0.45))
    puff = K.mat('puff', 'fffdf6', rough=0.95, sheen=0.6, bump=(16, 0.6))
    body = K.empty(K.root, (0, 0, 0.2))
    K.ball((0, 0, 0.27), 0.29, cloth, body, (1.08, 0.94, 1.0))
    K.turned([(0.305, 0.12), (0.325, 0.16), (0.335, 0.28), (0.30, 0.42), (0.2, 0.52), (0.12, 0.55)], vest, body, dent=lambda p: p + Vector((0, 0.035 if p.y < -0.05 and abs(p.x) < 0.07 else 0, 0)))
    K.turned([(0.31, 0.10), (0.345, 0.12), (0.345, 0.18), (0.32, 0.20)], red, body)
    for i, (x, z) in enumerate(((0.16, -0.05), (0.22, -0.02))):
        K.tube([(0.14 + i * 0.03, -0.30, 0.15), (x, -0.36, 0.06), (x + 0.02, -0.33, z)], 0.032, red, body, 0.045)
    head = K.empty(body, (0, -0.02, 0.73))
    K.ball((0, 0, 0), 0.30, skin, head, (1.12, 0.98, 0.95))
    K.fur((0, 0.03, 0.0), 0.30, fur, 5200, 0.17, head, (1.14, 1.0, 1.0), seed=4, thick=0.009, wild=0.28, keep=lambda n: n.z < 0.66 and n.y > -0.10 - 0.2 * abs(n.x) ** 3 or n.z < -0.70, lean=(0, 0.1, -0.35))
    eyes(K, head, -0.255, 0.05, 0.115, 0.078, 'e89a1c')
    for s in (-1, 1):
        K.ball((s * 0.107, -0.327, 0.048), 0.022, brow, head, (1, 0.5, 1.15), seg=16)
        b = K.fur((s * 0.125, -0.265, 0.142), 0.036, brow, 420, 0.055, head, (2.1, 0.7, 0.6), seed=9 + s, thick=0.008, wild=0.22, lean=(s * 0.9, -0.2, 0.75))
        b.location.z = 0.158
        K.ball((s * 0.33, 0.0, 0.0), 0.075, skin, head, (0.6, 0.9, 1.2), seg=24)
        K.ball((s * 0.21, -0.225, -0.055), 0.06, K.mat('cheek', '9a8be6', rough=0.5, sss=0.3), head, (1.1, 0.5, 0.8), seg=20)
    K.ball((0, -0.315, -0.025), 0.075, skin, head, (1.25, 0.95, 0.85), seg=28)
    grin(K, head, 0.294, 0.155, 0.115, -0.115, (-0.085, -0.038, 0.052, 0.098))
    hat = K.empty(head, (0.02, 0.03, 0.235))
    hat.rotation_euler = (-0.16, 0.14, 0)
    ripple = lambda p: p * (1 + 0.012 * math.sin(math.atan2(p.x, p.y) * 36))
    K.turned([(0, 0.19), (0.12, 0.185), (0.17, 0.15), (0.20, 0.05), (0.215, 0.02), (0.36, -0.03), (0.44, -0.065), (0.445, -0.08), (0.36, -0.052), (0.20, -0.01)], straw, hat, seg=108, dent=ripple)
    K.turned([(0.196, 0.055), (0.206, 0.05), (0.212, 0.09), (0.196, 0.095)], red, hat)
    for x in (-0.2, 0.21):
        K.ball((x, -0.10, 0.11), 0.085, puff, hat, lump=0.35, freq=2.2, seed=3, seg=36)
    arms = []
    for s in (-1, 1):
        a = K.empty(body, (0.29 * s, 0, 0.42))
        K.tube([(0, 0, 0), (0.09 * s, -0.02, -0.09), (0.14 * s, -0.08, -0.17)], 0.092, cloth, a, 0.10)
        K.fur((0.15 * s, -0.11, -0.19), 0.066, fur, 500, 0.06, a, seed=20 + s, thick=0.007)
        K.ball((0.155 * s, -0.16, -0.20), 0.092, skin, a, (1, 1.05, 0.95), seg=28)
        arms.append(a)
    # The club: a knotty length of wood, thick at the end.
    club = K.empty(arms[0], (-0.155, -0.17, -0.20))
    club.rotation_euler = (math.radians(22), math.radians(-30), 0)
    K.turned([(0, -0.17), (0.045, -0.165), (0.05, -0.12), (0.042, 0.0), (0.05, 0.14), (0.085, 0.32), (0.125, 0.50), (0.14, 0.64), (0.13, 0.73), (0.09, 0.765), (0, 0.77)], wood, club, seg=44, dent=lambda p: p * (1 + 0.05 * math.sin(p.z * 21 + math.atan2(p.x, p.y) * 2)))
    for i in range(11):
        z, t = 0.36 + 0.035 * i, i * 2.4
        r = 0.085 + 0.055 * min(1, (z - 0.32) / 0.28)
        K.ball((math.cos(t) * r, math.sin(t) * r, z), 0.036, wood, club, lump=0.2, seed=i, seg=18)
    K.turned([(0.052, 0.10), (0.066, 0.105), (0.068, 0.15), (0.056, 0.155)], gold, club, seg=32)
    return body, arms, [leg(K, s * 0.15, cloth, straw, K.mat('tie', 'b9a27a', rough=0.8)) for s in (-1, 1)]


def haetae(K):
    hide = K.mat('hide', '2f9a92', rough=0.42, coat=0.35, sss=0.1, spots=('1f7480', 5.0, 0.42, 0.62), bump=(20, 0.3))
    mane = K.mat('mane', '1b3f77', rough=0.38, coat=0.5, sheen=0.2)
    belly = K.mat('belly', 'f4e2b2', rough=0.5, sss=0.2)
    flame = K.mat('flame', 'e2512a', rough=0.4, coat=0.4, sss=0.2)
    gold, tooth = K.mat('gold', 'e8b23e', rough=0.22, metal=1.0), K.mat('tooth', 'fff8e6', rough=0.25, coat=0.7)
    mouth, nose, red = K.mat('mouth', '6d1420', rough=0.4), K.mat('nose', '17323a', rough=0.2, coat=1.0), K.mat('collar', 'c62f2a', rough=0.55, sheen=0.3)
    body = K.empty(K.root, (0, 0, 0.2))
    K.ball((0, 0.17, 0.24), 0.27, hide, body, (0.98, 1.3, 0.92))
    K.ball((0, -0.06, 0.2), 0.2, belly, body, (0.95, 0.95, 1.0))
    # Scales in rows down the back.
    for j in range(5):
        for i in range(7):
            a = (i - 3 + (j % 2) * 0.5) * 0.36
            y = 0.06 + j * 0.095
            q = math.sqrt(max(0.05, 1 - ((y - 0.17) / 0.351) ** 2))
            K.ball((math.sin(a) * 0.262 * q, y, 0.24 + math.cos(a) * 0.246 * q), 0.052, mane if (i + j) % 3 == 0 else hide, body, (1, 1.05, 0.5), seg=14)
    head = K.empty(body, (0, -0.24, 0.47))
    K.ball((0, 0, 0), 0.30, hide, head, (1.15, 0.94, 0.92))
    for i in range(13):
        a = i / 12 * math.pi * 1.55 - math.pi * 0.275
        K.ball((math.cos(a) * 0.345, 0.10, math.sin(a) * 0.29), 0.098, mane, head, seg=26)
    for i in range(8):
        a = i / 7 * math.pi * 1.2 - math.pi * 0.1
        K.ball((math.cos(a) * 0.27, 0.23, 0.03 + math.sin(a) * 0.27), 0.11, mane, head, seg=26)
    eyes(K, head, -0.235, 0.095, 0.135, 0.094, '7a2408')
    K.ball((0, -0.30, -0.02), 0.078, nose, head, (1.45, 0.8, 0.8), seg=28)
    K.ball((0, -0.205, -0.13), 0.19, mouth, head, (1.32, 0.68, 0.5), seg=32)
    K.ball((0, -0.235, -0.055), 0.17, hide, head, (1.45, 0.55, 0.36), seg=32)
    K.ball((0, -0.215, -0.205), 0.15, belly, head, (1.35, 0.72, 0.36), seg=28)
    for s in (-1, 1):
        for x, l in ((0.055, 0.055), (0.15, 0.10)):
            K.tube([(s * x, -0.322 + x * 0.32, -0.085), (s * x, -0.33 + x * 0.32, -0.085 - l)], 0.027, tooth, head, 0.007)
        brow = [Vector((s * x, -math.sqrt(max(0.004, 0.0785 - x * x * 0.67 - z * z * 1.05)) - 0.016, z)) for x, z in ((0.035, 0.155), (0.10, 0.195), (0.18, 0.222), (0.25, 0.235))]
        K.tube(brow + [Vector((s * 0.315, -0.05, 0.30)), Vector((s * 0.33, -0.03, 0.37))], 0.050, flame, head, 0.012)
        K.ball(brow[0], 0.050, flame, head, seg=20)
        K.ball((s * 0.30, 0.02, 0.22), 0.09, hide, head, (0.7, 0.5, 1.25), seg=22)
    K.turned([(0.23, -0.035), (0.262, -0.02), (0.262, 0.03), (0.23, 0.045)], red, body, (0, -0.09, 0.26)).rotation_euler = (0.9, 0, 0)
    bell = K.empty(body, (0, -0.33, 0.135))
    K.ball((0, 0, 0), 0.062, gold, bell, seg=28)
    K.box((0, -0.045, -0.018), (0.07, 0.05, 0.014), mouth, bell, bevel=0.004)
    for i in range(5):
        a = (i - 2) * 0.55
        K.tube([(0, 0.48, 0.34), (math.sin(a) * 0.10, 0.58, 0.50), (math.sin(a) * 0.27, 0.56, 0.60 + math.cos(a) * 0.13)], 0.058, flame if i % 2 else mane, body, 0.010)
    legs = []
    for y, turn in ((-0.1, 0), (0.36, 1)):
        for s in (-1, 1):
            g = K.empty(K.root, (s * 0.18, y, 0.22))
            K.ball((0, 0, 0.05), 0.104, hide, g, (1, 1.1, 1.15), seg=26)
            K.tube([(0, 0, 0.05), (0.01 * s, -0.01, -0.12)], 0.092, hide, g)
            K.ball((0.01 * s, -0.05, -0.155), 0.105, belly, g, (1, 1.2, 0.62), seg=26)
            g['swing'] = turn ^ (s > 0)
            legs.append(g)
    return body, [], legs


def rabbit(K):
    coat = K.mat('coat', 'fbf3e6', rough=0.7, sss=0.35, sheen=0.5, bump=(40, 0.18))
    pink = K.mat('pink', 'f29a94', rough=0.6, sss=0.4)
    skirt = K.mat('skirt', 'd43a4a', rough=0.7, sheen=0.4, bump=(60, 0.1))
    jacket = K.mat('jacket', 'f6cf4a', rough=0.7, sheen=0.4, bump=(60, 0.1))
    white, blue = K.mat('collar', 'fffdf5', rough=0.7), K.mat('ribbon', '2b64b8', rough=0.6, sheen=0.3)
    wood, dark = K.mat('pestle', 'b97b45', rough=0.5, coat=0.3, spots=('8d5629', 3.0, 0.42, 0.68), bump=(14, 0.3)), K.mat('dark', '2a1210', rough=0.3)
    body = K.empty(K.root, (0, 0, 0.17))
    K.turned([(0, 0.02), (0.29, 0.02), (0.315, 0.05), (0.30, 0.12), (0.23, 0.30), (0.17, 0.38), (0, 0.4)], skirt, body, seg=88, dent=lambda p: Vector((p.x * (1 + 0.045 * math.sin(math.atan2(p.x, p.y) * 14)), p.y * (1 + 0.045 * math.sin(math.atan2(p.x, p.y) * 14)), p.z)))
    K.turned([(0.215, 0.27), (0.235, 0.30), (0.22, 0.42), (0.14, 0.50), (0, 0.52)], jacket, body)
    for s in (-1, 1):
        K.tube([(s * 0.12, -0.165, 0.485), (s * 0.05, -0.215, 0.41), (-0.03 * s, -0.222, 0.34)], 0.026, white, body)
    for x, z in ((0.05, 0.12), (0.10, 0.16)):
        K.tube([(0.01, -0.235, 0.35), (x, -0.27, 0.26), (x + 0.01, -0.285, z)], 0.024, blue, body, 0.034)
    K.ball((0, 0.30, 0.14), 0.095, coat, body, lump=0.2, freq=3, seg=30)
    head = K.empty(body, (0, -0.02, 0.70))
    K.ball((0, 0, 0), 0.27, coat, head, (1.12, 0.98, 0.94))
    eyes(K, head, -0.235, 0.03, 0.125, 0.066, '4a1420')
    for s in (-1, 1):
        K.ball((s * 0.06, -0.265, -0.07), 0.066, coat, head, (1.05, 0.7, 0.8), seg=24)
        K.ball((s * 0.20, -0.20, -0.055), 0.058, pink, head, (1.1, 0.42, 0.75), seg=20)
        K.tube([(s * 0.07, -0.285, 0.115), (s * 0.17, -0.25, 0.135)], 0.015, dark, head, 0.008)
    K.ball((0, -0.315, -0.03), 0.026, pink, head, (1.4, 0.8, 0.9), seg=18)
    K.box((0, -0.29, -0.128), (0.05, 0.02, 0.05), white, head, bevel=0.01)
    ears = []
    for s in (-1, 1):
        e = K.empty(head, (s * 0.11, 0.03, 0.19))
        e.rotation_euler = (0.10, s * 0.20, 0)
        K.ball((0, 0, 0.24), 0.10, coat, e, (0.82, 0.55, 2.55), seg=32)
        K.ball((0, -0.034, 0.25), 0.075, pink, e, (0.72, 0.42, 2.5), seg=28)
        ears.append(e)
    # Sleeves in five colours.
    arms = []
    bands = [K.mat('band%d' % i, c, rough=0.7, sheen=0.4) for i, c in enumerate(('d43a4a', 'f6cf4a', '3f9a6a', 'fffdf5', '2b64b8'))]
    for s in (-1, 1):
        a = K.empty(body, (0.17 * s, -0.02, 0.44))
        p = [Vector((0, 0, 0)), Vector((0.10 * s, -0.05, -0.07)), Vector((0.13 * s, -0.17, -0.09)), Vector((0.08 * s, -0.26, -0.04))]
        for i in range(10):
            t, q = i / 9 * 2.999, int(i / 9 * 2.999)
            c = p[q].lerp(p[q + 1], t - q)
            K.ball(c, 0.072 + 0.002 * i, bands[i // 2], a, seg=24)
        K.ball((0.05 * s, -0.325, -0.025), 0.066, coat, a, seg=24)
        arms.append(a)
    # The rice-cake pestle: thin where it is held, heavy at both ends.
    pole = K.empty(arms[0], (0.03, -0.37, -0.02))
    pole.rotation_euler = (math.radians(14), math.radians(38), 0)
    end = [(0, 0.60), (0.10, 0.595), (0.125, 0.56), (0.125, 0.34), (0.105, 0.24), (0.055, 0.16), (0.042, 0.08)]
    K.turned(end + [(0.040, 0.0)] + [(r, -z) for r, z in reversed(end)], wood, pole, seg=44)
    for z in (0.44, -0.44):
        K.turned([(0.126, z - 0.02), (0.133, z - 0.015), (0.133, z + 0.015), (0.126, z + 0.02)], K.mat('hoop', '6e4522', rough=0.5), pole, seg=44)
    feet = []
    for s in (-1, 1):
        g = K.empty(K.root, (0.12 * s, 0, 0.11))
        K.ball((0, -0.07, -0.045), 0.095, coat, g, (0.85, 1.7, 0.6), seg=26)
        feet.append(g)
    body['ears'] = 1
    return body, arms, feet, ears


def sangmo(K):
    skin = K.mat('skin', 'f0c09a', rough=0.5, sss=0.4)
    cloth = K.mat('cloth', 'fbf6ea', rough=0.85, sheen=0.3, bump=(60, 0.12))
    vest = K.mat('vest', '1c2f63', rough=0.7, sheen=0.4, bump=(60, 0.12))
    red, yellow, blue = (K.mat(n, c, rough=0.6, sheen=0.35) for n, c in (('red', 'd8322c'), ('yellow', 'f5c02c'), ('blue', '2f7fd0')))
    felt, gold = K.mat('felt', '17161c', rough=0.75, sheen=0.5, bump=(50, 0.2)), K.mat('gold', 'e8b23e', rough=0.25, metal=1.0)
    hair, paper = K.mat('hair', '17100e', rough=0.45, coat=0.3), K.mat('paper', 'fffef8', rough=0.7, glow=0.12)
    wood, hide = K.mat('drum', 'c43b2c', rough=0.4, coat=0.6), K.mat('drumhide', 'f2e3c0', rough=0.6)
    body = K.empty(K.root, (0, 0, 0.21))
    K.ball((0, 0, 0.2), 0.22, cloth, body, (1.08, 0.92, 1.1))
    K.turned([(0.215, 0.03), (0.252, 0.05), (0.245, 0.24), (0.20, 0.36), (0.10, 0.43), (0, 0.44)], vest, body)
    # Three sashes: one round the waist, two crossing the chest, ends flying behind.
    K.turned([(0.24, 0.07), (0.268, 0.085), (0.268, 0.135), (0.245, 0.15)], blue, body)
    for s, m in ((-1, red), (1, yellow)):
        sash(K, [(s * 0.15, -0.09, 0.415), (s * 0.13, -0.20, 0.34), (s * 0.03, -0.258, 0.25), (-s * 0.09, -0.262, 0.17), (-s * 0.18, -0.21, 0.11)], 0.038, m, body)
        sash(K, [(s * 0.15, -0.09, 0.415), (s * 0.14, 0.13, 0.37), (s * 0.02, 0.25, 0.25), (-s * 0.10, 0.25, 0.16), (-s * 0.17, 0.20, 0.10)], 0.038, m, body)
        K.tube([(-s * 0.13, 0.21, 0.12), (-s * 0.19, 0.31, 0.03), (-s * 0.17, 0.36, -0.10)], 0.032, m, body, 0.05)
        f = K.empty(body, (s * 0.21, -0.02, 0.385))
        for i in range(8):
            a = i / 8 * math.tau
            K.ball((math.cos(a) * 0.055, math.sin(a) * 0.05, 0.02), 0.042, m if s > 0 else red, f, seg=16)
        K.ball((0, 0, 0.045), 0.04, yellow if s < 0 else red, f, seg=16)
    head = K.empty(body, (0, -0.02, 0.62))
    K.ball((0, 0, 0), 0.265, skin, head, (1.1, 0.98, 0.95))
    K.ball((0, 0.045, 0.045), 0.268, hair, head, (1.12, 0.96, 0.95))
    eyes(K, head, -0.225, 0.0, 0.11, 0.062, '1a0d08')
    for s in (-1, 1):
        K.ball((s * 0.185, -0.195, -0.075), 0.052, K.mat('cheek', 'f0826a', rough=0.5, sss=0.4), head, (1.1, 0.42, 0.75), seg=20)
        K.tube([(s * 0.06, -0.265, 0.085), (s * 0.12, -0.258, 0.105), (s * 0.17, -0.225, 0.09)], 0.016, hair, head, 0.009)
        K.ball((s * 0.29, 0.0, -0.01), 0.055, skin, head, (0.55, 0.9, 1.2), seg=20)
        K.tube([(s * 0.27, -0.06, 0.12), (s * 0.265, -0.13, -0.06), (s * 0.10, -0.215, -0.215)], 0.013, red, head)
    K.ball((0, -0.262, -0.045), 0.026, skin, head, (1.1, 0.8, 0.8), seg=18)
    grin(K, head, 0.26, 0.085, 0.075, -0.095)
    hat = K.empty(head, (0, 0.02, 0.17))
    hat.rotation_euler = (-0.10, 0, 0)
    K.turned([(0, 0.225), (0.11, 0.215), (0.18, 0.16), (0.215, 0.06), (0.235, 0.02), (0.36, -0.005), (0.40, -0.025), (0.40, -0.045), (0.33, -0.035), (0.2, -0.02)], felt, hat)
    K.turned([(0.21, 0.03), (0.228, 0.03), (0.222, 0.075), (0.204, 0.085)], red, hat)
    for i in range(4):
        a = i / 4 * math.tau + 0.785
        K.ball((math.sin(a) * 0.215, -math.cos(a) * 0.215, 0.055), 0.034, gold, hat, (1, 1, 1), seg=16)
    K.ball((0, 0, 0.24), 0.035, gold, hat, seg=18)
    # The swivel on top, and the start of the long paper ribbon.
    K.tube([(0, 0, 0.24), (0.02, 0.02, 0.31), (0.12, 0.06, 0.37)], 0.013, red, hat)
    tail = [(0.12, 0.06, 0.37), (0.30, 0.02, 0.46), (0.42, -0.14, 0.40), (0.34, -0.32, 0.33), (0.10, -0.36, 0.40), (-0.16, -0.26, 0.50), (-0.34, 0.0, 0.52), (-0.44, 0.22, 0.42)]
    sash(K, tail, 0.036, paper, hat, up=(0, 0, 1))
    arms = []
    for s in (-1, 1):
        a = K.empty(body, (0.2 * s, 0, 0.33))
        K.tube([(0, 0, 0), (0.09 * s, -0.03, -0.05), (0.15 * s, -0.12, -0.03)], 0.07, cloth, a, 0.082)
        K.turned([(0.05, -0.02), (0.078, -0.015), (0.078, 0.015), (0.05, 0.02)], (red, None, blue)[s + 1], a, (0.155 * s, -0.135, -0.03), seg=24).rotation_euler = (1.2, 0, 0)
        K.ball((0.165 * s, -0.175, -0.015), 0.062, skin, a, seg=24)
        arms.append(a)
    d = K.empty(arms[1], (0.2, -0.25, 0.05))
    d.rotation_euler = (1.25, 0.3, 0)
    K.turned([(0, -0.045), (0.125, -0.045), (0.14, -0.035), (0.14, 0.035), (0.125, 0.045), (0, 0.045)], wood, d, seg=44)
    K.turned([(0, 0.047), (0.118, 0.047), (0.118, 0.04)], hide, d, seg=44)
    K.tube([(-0.165, -0.19, 0.0), (-0.22, -0.3, 0.12), (-0.24, -0.34, 0.2)], 0.016, K.mat('stick', 'c99a5a', rough=0.6), arms[0])
    straw = K.mat('straw', 'd9b36a', rough=0.75, bump=(40, 0.5))
    return body, arms, [leg(K, s * 0.115, cloth, straw, blue, 0.92) for s in (-1, 1)]


HEROES = {'dokkaebi': dokkaebi, 'haetae': haetae, 'rabbit': rabbit, 'sangmo': sangmo}


# Forward is -y, so a leg swings by turning about x. `t` runs 0..1 over one stride.
def pose(parts, kind, t=0.0):
    body, arms, legs, *rest = parts
    ears = rest[0] if rest else []
    z = body.get('z', None)
    if z is None:
        z = body['z'] = body.location.z
        for g in legs:
            g['z'] = g.location.z
    s = math.sin(t * math.tau)
    body.scale = (1, 1, 1)
    body.location = (0, 0, z)
    body.rotation_euler = (0, 0, 0)
    for g in legs:
        g.rotation_euler, g.location.y, g.location.z = (0, 0, 0), g.location.y, g['z']
    for i, e in enumerate(ears):
        e.rotation_euler = {'run': (0.18 + 0.22 * abs(s), 0.2 * (1 if i else -1), 0), 'jump': (-0.25, 0.42 * (1 if i else -1), 0), 'slide': (1.0, 0.12 * (1 if i else -1), 0)}[kind]
    if kind == 'run':
        up = abs(s)
        body.location.z = z + 0.09 * up
        body.scale = (1.03 - 0.05 * up, 1.03 - 0.05 * up, 0.95 + 0.09 * up)
        body.rotation_euler = (0.03, 0.09 * s, 0.10 * s)
        for i, g in enumerate(legs):
            k = s if g.get('swing', i) else -s
            g.rotation_euler.x = 0.95 * k
            g.location.z = g['z'] + 0.05 * max(0, k)
        for i, a in enumerate(arms):
            a.rotation_euler = (0.9 * (s if i == 0 else -s), 0, 0)
    elif kind == 'jump':
        body.location.z = z + 0.05
        body.scale = (0.94, 0.94, 1.1)
        body.rotation_euler = (-0.18, 0, 0)
        for i, g in enumerate(legs):
            g.rotation_euler.x = 0.5 if i else -0.7
            g.location.z = g['z'] + 0.06
        for i, a in enumerate(arms):
            a.rotation_euler = (0, (1 if i == 0 else -1) * -1.25, 0)
    elif kind == 'slide':
        body.location.z = z - 0.06
        body.scale = (1.06, 1.06, 0.93)
        body.rotation_euler = (-0.55, 0, 0)
        for g in legs:
            g.rotation_euler.x = -1.0
            g.location.z = g['z'] + 0.07
        for i, a in enumerate(arms):
            a.rotation_euler = (-0.6, (1 if i == 0 else -1) * -0.7, 0)
