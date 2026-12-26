"""What comes out on a full moon. Pale or pitch dark, and every one of them has a red light in it somewhere."""
import math
import random

from mathutils import Vector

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


# Three of the crowd with three outlines: a low egg, a topknot in blue, black hair over white.
def crowd(K, look=0):
    red, pit = glow(K), K.mat('pit', '0a0a10', rough=1.0)
    if look == 0:  # the egg ghost: no face, no limbs, only something looking out through a crack
        shell = K.mat('shell', 'f3ead6', rough=0.42, coat=0.35, sss=0.25, spots=('d9cbb0', 7.0, 0.56, 0.66))
        body = K.empty(K.root, (0, 0, 0.03))
        tilt = lean(K, body, (0, 0.13, 0.02), 0.52)
        egg = lambda t: (0.27 * math.sin(t) * (1 + 0.13 * math.cos(t)), 0.33 - 0.33 * math.cos(t))
        K.turned([egg(i / 30 * math.pi) for i in range(31)], shell, tilt, seg=72)
        at = lambda x, z, out: Vector((x, -math.sqrt(max(0.0004, (0.27 * math.sqrt(max(0, 1 - ((z - 0.33) / 0.33) ** 2)) * (1 - 0.13 * (z - 0.33) / 0.33)) ** 2 - x * x)) - out, z))
        n, rows = 25, 7
        edge = lambda i: (i % 4) / 2 if i % 4 < 3 else 0.5  # a zigzag
        v = []
        for j in range(rows):
            for i in range(n):
                u, fade = i / (n - 1) - 0.5, 1 - (2 * abs(i / (n - 1) - 0.5)) ** 3
                hi, lo = 0.362 + fade * (0.022 + 0.045 * edge(i)), 0.352 - fade * (0.022 + 0.045 * edge(i + 2))
                v.append(at(u * 0.46, lo + (hi - lo) * j / (rows - 1), 0.003))
        K.mesh(v, [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(rows - 1) for i in range(n - 1)], pit, tilt)
        for x in (-0.075, 0.08):
            K.ball(at(x, 0.355, 0.004), 0.040, red, tilt, (1.1, 0.4, 0.8), seg=16)
        return body, [], []
    if look == 1:  # the bachelor ghost: topknot, blue robe
        robe, sash = K.mat('robe', '5f83b8', rough=0.9, sheen=0.3, spots=('47659a', 4.0, 0.45, 0.65), bump=(40, 0.15)), K.mat('sash', '24345c', rough=0.9)
        skin, black = K.mat('skin', 'cfe0dc', rough=0.6, sss=0.2), K.mat('hair', '14131a', rough=0.5, coat=0.3)
        body = K.empty(K.root, (0, 0, 0.06))
        gown(K, body, robe, 0.27, 0.46, seed=1)
        K.turned([(0.165, 0.27), (0.19, 0.28), (0.185, 0.32), (0.16, 0.33)], sash, body)
        head = lean(K, body, (0, 0, 0.55), 0.42)
        K.ball((0, -0.01, 0), 0.195, skin, head, (1.05, 0.96, 0.98))
        K.ball((0, 0.045, 0.045), 0.195, black, head, (1.07, 0.96, 0.92))
        K.turned([(0.055, 0), (0.038, 0.04), (0.062, 0.09), (0.05, 0.155), (0, 0.17)], black, head, (0.01, 0.05, 0.205), seg=24)
        for x in (-0.078, 0.082):
            K.ball((x, -0.170, 0.0), 0.054, pit, head, (1, 0.5, 1.1), seg=20)
            K.ball((x, -0.196, -0.004), 0.030, red, head, (1.1, 0.5, 1), seg=14)
        K.ball((0.005, -0.183, -0.092), 0.038, pit, head, (1.0, 0.4, 1.25), seg=16)
        for x in (-0.17, 0.16, 0.10):
            K.tube([(x * 0.7, -0.10, 0.16), (x, -0.16, 0.03), (x * 1.12, -0.13, -0.12)], 0.011, black, head, 0.003)
    else:  # the maiden ghost: white mourning dress, hair to the waist
        robe, black = K.mat('robe', 'f4f1ec', rough=0.9, sheen=0.3, sss=0.2, bump=(40, 0.15)), K.mat('hair', '101018', rough=0.35, coat=0.5)
        skin = K.mat('skin', 'e4e6ea', rough=0.6, sss=0.2)
        body = K.empty(K.root, (0, 0, 0.06))
        gown(K, body, robe, 0.27, 0.56, seed=2)
        head = lean(K, body, (0, 0, 0.62), 0.34)
        K.ball((0, 0, 0), 0.18, skin, head)
        hair(K, head, (0, 0, 0), 0.182, 0.38, 40, black, seed=3, part=0.35)
        K.ball((0.068, -0.172, 0.0), 0.062, K.mat('pit', '0a0a10', rough=1.0), head, (0.9, 0.5, 1.15), seg=18)
        K.ball((0.070, -0.196, -0.002), 0.036, red, head, (0.9, 0.5, 1.1), seg=18)
    arms = []
    for s in (-1, 1):
        a = K.empty(body, (0.13 * s, -0.05, 0.40 if look == 1 else 0.48))
        K.tube([(0, 0, 0), (0.05 * s, -0.12, 0.02), (0.03 * s, -0.25, 0.03)], 0.055, robe, a, 0.085)
        K.tube([(0.03 * s, -0.24, 0.03), (0.03 * s, -0.31, 0.02), (0.03 * s, -0.34, -0.05)], 0.034, skin, a, 0.024)
        arms.append(a)
    return body, arms, []


# It charges with its whole head.
def brute(K, look=0):
    hide = K.mat('hide', '6a4a7c', rough=0.75, spots=('46305a', 2.6, 0.4, 0.65), bump=(9, 0.5))
    fur, bone = K.mat('fur', '2b1d3a', rough=0.95, sheen=0.4), K.mat('bone', 'efe2c4', rough=0.4, coat=0.4)
    red, pit = glow(K), K.mat('pit', '14060c', rough=0.9)
    body = K.empty(K.root, (0, 0, 0.16))
    face = lean(K, body, (0, 0.05, 0.40), 0.50)
    K.ball((0, 0, 0), 0.42, hide, face, (1.12, 1.0, 0.94), lump=0.10, seed=2)
    K.fur((0, 0.05, 0.02), 0.41, fur, 4600, 0.17, face, (1.12, 1.0, 0.95), seed=5, thick=0.011, keep=lambda n: n.y > -0.05 or n.z > 0.62)
    K.ball((0, -0.33, -0.15), 0.26, pit, face, (1.12, 0.46, 0.50), seg=36)
    for s in (-1, 1):
        K.tube([(s * 0.01, -0.445, 0.055), (s * 0.13, -0.43, 0.115), (s * 0.28, -0.35, 0.19), (s * 0.40, -0.22, 0.24)], 0.066, hide, face, 0.018)
        K.ball((s * 0.150, -0.395, 0.030), 0.070, pit, face, (1.25, 0.5, 0.9), seg=22)
        K.ball((s * 0.152, -0.428, 0.026), 0.048, red, face, (1.3, 0.5, 0.8), seg=20)
    K.ball((0, -0.44, 0.045), 0.066, hide, face, seg=18)
    for i in range(7):
        x = (i - 3) * 0.075
        for q in (-1, 1):
            K.turned([(0, 0), (0.037, 0.0), (0.028, 0.055), (0, 0.078)], bone, face, (x, -0.435 + abs(x) * 0.26, -0.15 + q * (0.118 - abs(x) * 0.16)), seg=14).rotation_euler = (math.pi if q > 0 else 0, 0, 0)
    arms, legs = [], []
    for s in (-1, 1):
        a = K.empty(body, (0.42 * s, 0, 0.40))
        K.tube([(0, 0, 0), (0.12 * s, -0.06, -0.10), (0.10 * s, -0.16, -0.24)], 0.10, hide, a, 0.13)
        K.ball((0.10 * s, -0.2, -0.28), 0.155, hide, a, (1.05, 1.1, 0.9), lump=0.1, seg=28)
        for i in (-1, 0, 1):
            K.ball((0.10 * s + i * 0.075, -0.33, -0.31), 0.055, hide, a, seg=16)
        arms.append(a)
        g = K.empty(K.root, (0.2 * s, 0.02, 0.12))
        K.ball((0, -0.03, 0), 0.135, hide, g, (1, 1.25, 0.85), seg=26)
        legs.append(g)
    return body, arms, legs


# Pulled out of a well, and still full of it. It spits.
def drowned(K, look=0):
    skin = K.mat('skin', '4fa3a0', rough=0.25, coat=0.7, sss=0.2, spots=('2f7480', 4.0, 0.42, 0.66))
    weed, water = K.mat('weed', '0d2a30', rough=0.22, coat=0.9), K.mat('water', '48b6c8', rough=0.08, coat=1.0, sss=0.2)
    red, pit = glow(K), K.mat('pit', '041014', rough=0.6)
    body = K.empty(K.root, (0, 0, 0.05))
    K.ball((0, 0, 0.0), 0.29, water, body, (1.1, 0.9, 0.12), lump=0.2, seed=2)
    K.turned([(0.27, 0.0), (0.21, 0.06), (0.17, 0.25), (0.15, 0.42), (0.08, 0.5), (0, 0.52)], skin, body)
    head = lean(K, body, (0, 0, 0.62), 0.42)
    K.ball((0, -0.02, 0), 0.215, skin, head, (1.08, 1.0, 0.95))
    hair(K, head, (0, 0.01, 0.01), 0.212, 0.50, 34, weed, seed=8, front=False, thick=0.030)
    for x in (-0.09, 0.095):
        K.ball((x, -0.195, 0.025), 0.064, pit, head, (1, 0.5, 1), seg=22)
        K.ball((x, -0.224, 0.024), 0.036, red, head, (1, 0.5, 1), seg=16)
    K.ball((0, -0.205, -0.095), 0.064, pit, head, (1.0, 0.5, 1.1), seg=22)
    K.ball((0, -0.236, -0.105), 0.042, water, head, seg=20)
    for i, (a, h) in enumerate(((0.5, 0.46), (-0.7, 0.36), (1.3, 0.28), (-1.4, 0.5), (0.1, 0.22))):
        K.ball((math.sin(a) * 0.19, -math.cos(a) * 0.19, h), 0.028, water, body, (1, 1, 1.6), seg=14)
    for s in (-1, 1):
        K.tube([(0.14 * s, -0.02, 0.40), (0.26 * s, -0.10, 0.32), (0.24 * s, -0.24, 0.42)], 0.045, skin, body, 0.036)
        for i in (-1, 0, 1):
            K.tube([(0.24 * s, -0.24, 0.42), (0.24 * s + i * 0.045, -0.29, 0.49)], 0.018, skin, body, 0.012)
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
    iron = K.mat('iron', '2a2a36', rough=0.38, metal=0.55, coat=0.3, bump=(10, 0.4))
    n, l = iron.node_tree.nodes, iron.node_tree.links
    b, co = n['Principled BSDF'], next(q for q in n if q.type == 'TEX_COORD')
    vor, ramp = n.new('ShaderNodeTexVoronoi'), n.new('ShaderNodeValToRGB')
    vor.feature = 'DISTANCE_TO_EDGE'
    vor.inputs['Scale'].default_value = 2.1
    l.new(co.outputs['Object'], vor.inputs['Vector'])
    l.new(vor.outputs['Distance'], ramp.inputs[0])
    e = ramp.color_ramp.elements
    e[0].position, e[0].color, e[1].position, e[1].color = 0.0, (1, 0.16, 0.01, 1), 0.050, (0, 0, 0, 1)
    l.new(ramp.outputs[0], b.inputs['Emission Color'])
    b.inputs['Emission Strength'].default_value = 2.2
    belly = K.mat('belly', 'c8653a', rough=0.5, coat=0.2, bump=(8, 0.3))
    flame, hot = K.mat('flame', 'ff3200', rough=0.4, glow=0.55), K.mat('hot', 'ff9c10', rough=0.4, glow=0.8)
    fang, pit, eye = K.mat('fang', 'fff0d0', rough=0.3, coat=0.6), K.mat('pit', '1c0406', rough=0.7), glow(K, 'eye', 'ffe03a', 2.4)
    skull = K.mat('skull', '8c2a1e', rough=0.42, coat=0.4, spots=('4a1418', 2.6, 0.45, 0.68), bump=(9, 0.4))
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
    ring, v, f = 28, [], []
    for i, (p, r) in enumerate(path):
        d = (path[min(i + 1, len(path) - 1)][0] - path[max(i - 1, 0)][0]).normalized()
        s = d.cross(Vector((0, 0, 1))).normalized()
        u = s.cross(d).normalized()
        for k in range(ring):
            a = k / ring * math.tau
            q = r * (1 + 0.06 * (abs((i % 5) - 2) / 2) * max(0, math.sin(a) + 0.4))
            v.append(p + s * math.cos(a) * q + u * math.sin(a) * q)
        if i:
            f += [((i - 1) * ring + k, (i - 1) * ring + (k + 1) % ring, i * ring + (k + 1) % ring, i * ring + k) for k in range(ring)]
        if i % 5 == 0 and i > 8:
            h = 0.12 + r * 0.42
            K.turned([(0, -0.05), (0.07, -0.02), (0.045, h * 0.5), (0, h)], flame if i % 10 else hot, None, p + u * r * 0.94, seg=10).rotation_euler = (d.y * -0.7, d.x * 0.7, 0)
    K.mesh(v, f, iron)
    head = K.empty(None, path[-1][0] + Vector((0, -0.12, 0.10)))
    head.rotation_euler = (-0.62, 0, 0)
    head.scale = (1.32, 1.32, 1.32)
    K.ball((0, 0.02, 0.08), 0.42, skull, head, (1.05, 1.05, 0.82))
    K.ball((0, -0.38, 0.06), 0.30, skull, head, (1.10, 1.05, 0.62))
    K.ball((0, -0.33, -0.13), 0.29, pit, head, (1.12, 1.05, 0.52))
    K.ball((0, -0.40, -0.13), 0.20, hot, head, (1.1, 0.9, 0.42))
    K.ball((0, -0.28, -0.29), 0.28, belly, head, (1.05, 1.05, 0.40))
    for s in (-1, 1):
        K.ball((s * 0.12, -0.665, 0.12), 0.050, hot, head, seg=16)
        K.ball((s * 0.25, -0.27, 0.235), 0.110, pit, head, (1, 0.8, 0.8), seg=26)
        K.ball((s * 0.26, -0.33, 0.245), 0.072, eye, head, (1.2, 0.7, 0.66), seg=22)
        K.tube([(s * 0.10, -0.42, 0.29), (s * 0.27, -0.33, 0.37), (s * 0.46, -0.10, 0.42)], 0.065, skull, head, 0.03)
        for x, y, h in ((0.10, -0.66, 0.20), (0.22, -0.58, 0.14), (0.29, -0.42, 0.11)):
            K.turned([(0, 0), (0.042, 0.0), (0, h)], fang, head, (s * x, y, -0.02), seg=14).rotation_euler = (math.pi, 0, 0)
        for x, y in ((0.14, -0.55), (0.26, -0.40)):
            K.turned([(0, 0), (0.036, 0.0), (0, 0.12)], fang, head, (s * x, y, -0.24), seg=14)
        # Whiskers, and two stumps where antlers never grew.
        K.tube([(s * 0.24, -0.60, 0.04), (s * 0.62, -0.72, 0.16), (s * 0.86, -0.50, -0.06), (s * 1.02, -0.62, 0.10)], 0.030, flame, head, 0.008)
        K.tube([(s * 0.18, 0.05, 0.36), (s * 0.24, 0.12, 0.56)], 0.085, belly, head, 0.060)
    for i in range(13):
        a = (i / 12 - 0.5) * 3.4
        K.tube([(math.sin(a) * 0.34, 0.16, 0.10 + math.cos(a) * 0.26), (math.sin(a) * 0.56, 0.36, 0.18 + math.cos(a) * 0.48), (math.sin(a) * (0.70 + 0.1 * (i % 2)), 0.34, 0.34 + math.cos(a) * 0.66)], 0.105, flame if i % 2 else hot, head, 0.010)
