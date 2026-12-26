"""What stands in the two towns past the market: the ferry in the reeds, under a blue moon, and the fort on cracked red earth. Same table as props.py."""
import math
import random

import bpy
import numpy as np
from mathutils import Vector

import prints
from muse import T, band, cloth, face_up, flare, gaze, gouache, grip, spline, swirl, tongue
from whittle import block, carve, cut, egg, limb

GOLD = lambda K: K.mat('gold', 'e0a436', rough=0.34, metal=1.0, bump=(9, 0.2))


# ---- paint
def moss(m, colour='4c6a34', much=0.5, scale=2.6, up=0.25):   # it grows on whatever faces the sky
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n['Principled BSDF']
    was = b.inputs['Base Color'].links[0].from_socket
    geo, sep, tex, add, ramp, mix = (n.new(k) for k in ('ShaderNodeNewGeometry', 'ShaderNodeSeparateXYZ', 'ShaderNodeTexNoise', 'ShaderNodeMath', 'ShaderNodeValToRGB', 'ShaderNodeMix'))
    tex.inputs['Scale'].default_value, tex.inputs['Detail'].default_value, tex.inputs['Distortion'].default_value = scale * 1.5, 8.0, 0.6
    l.new(geo.outputs['Position'], tex.inputs['Vector'])
    l.new(geo.outputs['Normal'], sep.inputs[0])
    add.operation, add.inputs[1].default_value = 'MULTIPLY_ADD', up
    l.new(sep.outputs['Z'], add.inputs[0])
    l.new(tex.outputs['Fac'], add.inputs[2])
    e = ramp.color_ramp.elements
    e[0].position, e[0].color, e[1].position, e[1].color = 0.98 - much * 0.5, (0, 0, 0, 1), 1.04 - much * 0.5, (0.85, 0.85, 0.85, 1)
    l.new(add.outputs[0], ramp.inputs[0])
    mix.data_type, mix.blend_type = 'RGBA', 'MIX'
    c = [int(colour[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    l.new(ramp.outputs[0], mix.inputs['Factor'])
    l.new(was, mix.inputs['A'])
    mix.inputs['B'].default_value = tuple(v ** 2.2 for v in c) + (1,)
    l.new(mix.outputs['Result'], b.inputs['Base Color'])
    return m


def granite(K, z1=1.2, green=0.42, name='granite'):   # the grey of the ferry: cold, wet, mossed
    if name in K.mats:
        return K.mats[name]
    return moss(gouache(K, name, '1a2634', '6c7e8a', 'c4d6da', 0.0, z1 * 0.8, 'f0fbfa', '0c121c', rough=0.92, spec=0.12, stroke=0.30, line=0.75, rim=0.15, lay=(7.0, 7.0, 7.0)), '46684a', green)


def redrock(K, z1=1.2, name='redrock', green=0.0):   # and of the fort: baked
    if name in K.mats:
        return K.mats[name]
    m = gouache(K, name, '2c1218', '94604a', 'dcb28a', 0.0, z1, 'fae0ba', '1a0a10', rough=0.95, spec=0.08, stroke=0.30, line=0.80, rim=0.12, lay=(7.0, 7.0, 7.0))
    return moss(m, '7c7440', green) if green else m


def timber(K, name='timber', low='1c0f0e', mid='6a4630', high='b98a58', z1=1.4, lay=(16.0, 16.0, 1.6)):
    return gouache(K, name, low, mid, high, 0.0, z1, 'e6c08a', '120808', rough=0.82, spec=0.15, stroke=0.45, line=0.6, lay=lay, rim=0.15)


def iron(K, z1=1.4):
    return gouache(K, 'tiron', '07090f', '262c3a', '66748a', 0.0, z1, 'b8cce0', '030408', rough=0.5, spec=0.45, stroke=0.4, line=0.85)


def ropes(K):
    return gouache(K, 'trope', '4a3018', 'c09a58', 'f4dca0', 0.0, 1.6, 'fff4d0', '1c1008', rough=0.95, stroke=0.4, lay=(30.0, 30.0, 30.0))


# ---- shapes
def ngon(P, c, n, turn=0.0):   # distance out to the side of an n-sided thing, and how near a corner we are
    Q = P - np.asarray(c, np.float32)
    a = np.arange(n) / n * T + turn
    m = np.max(Q[..., 0:1] * np.cos(a).astype(np.float32) + Q[..., 1:2] * np.sin(a).astype(np.float32), -1)
    r = np.hypot(Q[..., 0], Q[..., 1])
    return Q, m, np.clip((r / np.maximum(m, 1e-4) - 1) / (1 / math.cos(math.pi / n) - 1), 0, 1)


def prism(c, r0, r1, h, n=4, turn=0.0, soft=0.012):   # stands on c
    R = max(r0, r1) / math.cos(math.pi / n)

    def f(P):
        Q, m, _ = ngon(P, c, n, turn)
        z = Q[..., 2]
        a, b = m - (r0 + (r1 - r0) * np.clip(z / h, 0, 1)) + soft, np.abs(z - h / 2) - h / 2 + soft
        return np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - soft
    c = np.asarray(c, float)
    return f, c - (R, R, 0), c + (R, R, h)


def eaves(c, w, h, t, lift, n=4, turn=0.0, curve=1.4):   # a roof cut from one stone: hollow slopes and corners that look up
    R = w / math.cos(math.pi / n)

    def f(P):
        Q, m, k = ngon(P, c, n, turn)
        z, up = Q[..., 2], lift * k ** 3 * np.clip(m / w, 0, 1.2) ** 3
        return np.maximum(np.maximum(z - t - up - h * np.clip(1 - m / w, 0, 1) ** curve, up * 0.85 - z), m - w) * 0.72
    c = np.asarray(c, float)
    return f, c - (R, R, 0.01), c + (R, R, h + t + lift)


class Heap:   # thin things by the hundred: every strip in one mesh
    def __init__(self):
        self.v, self.f = [], []

    def strip(self, pts, wide, n=8, fold=0.35, side=None):   # a blade with a crease down the middle
        b = len(self.v)
        for j in range(n):
            t = j / (n - 1)
            p, q = spline(pts, t), spline(pts, min(1, t + 0.04)) - spline(pts, max(0, t - 0.04))
            d = q.normalized() if q.length > 1e-6 else Vector((0, 0, 1))
            s = (Vector(side) if side else d.cross(Vector((0.1, 1, 0.2)))).normalized()
            w = wide(t) if callable(wide) else wide * math.sin(math.pi * min(1, 0.22 + 0.78 * t)) ** 0.8
            self.v += [p - s * w, p + s.cross(d) * w * fold, p + s * w]
        for j in range(n - 1):
            for i in (0, 1):
                k = b + j * 3 + i
                self.f.append((k, k + 1, k + 4, k + 3))

    def put(self, K, mat, par=None, thick=0.0):
        o = K.mesh(self.v, self.f, mat, par)
        if thick:
            o.modifiers.new('s', 'SOLIDIFY').thickness = thick
        return o


def grassy(K, R, n, r0, r1, tall, mats, wide=0.016, squash=0.8, par=None, arc=(0, T), droop=0.5):   # a skirt of grass round the foot of something
    H = [Heap() for _ in mats]
    for i in range(n):
        a, r, l = R.uniform(*arc), R.uniform(r0, r1), tall * R.uniform(0.5, 1.15)
        x, y, b = math.cos(a) * r, math.sin(a) * r * squash, a + R.uniform(-0.9, 0.9)
        H[i % len(mats)].strip([(x, y, -0.02), (x + math.cos(b) * l * 0.12, y + math.sin(b) * l * 0.12, l * 0.55), (x + math.cos(b) * l * 0.40, y + math.sin(b) * l * 0.40, l * (1 - droop * 0.35)), (x + math.cos(b) * l * 0.72, y + math.sin(b) * l * 0.72, l * (1 - droop))], wide * R.uniform(0.8, 1.3), n=7)
    for h, m in zip(H, mats):
        h.put(K, m, par)


def greens(K, z1=0.5):   # moonlit grass, two brushes
    return [gouache(K, 'grass%d' % i, a, b, c, -0.05, z1 * 0.75, d, '04100e', rough=0.8, stroke=0.2, line=0) for i, (a, b, c, d) in enumerate((('0a3a34', '2f8060', '8cd490', 'e0ffc0'), ('0e4048', '3a8c88', 'a0e0c0', 'e8fff4')))]


def straws(K, z1=0.5):   # and what is left of it at the fort
    return [gouache(K, 'straw%d' % i, a, b, c, 0.0, z1, d, '1a0c08', rough=0.85, stroke=0.2, line=0) for i, (a, b, c, d) in enumerate((('3c2010', 'a8743a', 'e8c078', 'fff0c0'), ('4a1c14', '9c5030', 'd89058', 'ffd8a0')))]


def rubble(K, R, n, r0, r1, m, size=(0.05, 0.12), squash=0.8, par=None, arc=(0, T)):
    for i in range(n):
        a, r, s = R.uniform(*arc), R.uniform(r0, r1), R.uniform(*size)
        carve(K, par, [cut(egg((math.cos(a) * r, math.sin(a) * r * squash, s * 0.35), (s * R.uniform(0.9, 1.35), s, s * 0.75), (0, 0, a)), 13, i)], m, step=0.010)


def paperstrip(K, par, at, w, l, m, sway=0.0, seed=0):   # a white slip tied to a holy rope
    R = random.Random(seed)
    x, y, z = at
    pts, s = [], 1
    for i in range(5):
        pts.append((x + s * w * 0.22 + sway * (i / 4) ** 1.5, y - 0.012 * i, z - l * i / 4))
        s = -s
    band(K, par, pts, w, m, up=(1, 0.15 * R.uniform(-1, 1), 0), thick=0.008, n=26, curl=R.uniform(-0.3, 0.3))


# ---- the ferry
def plume(R, H, p, d, l, thick=1.0):   # the head of a reed: it hangs to one side like wet hair
    s = Vector((d.y, -d.x, 0)).normalized() if abs(d.x) + abs(d.y) > 1e-3 else Vector((1, 0, 0))
    for i in range(58):
        t = i / 57
        c = p + d * l * t
        side = s * (R.gauss(0, 0.55)) + Vector((d.x, d.y, 0)) * R.uniform(0.3, 1.2) + Vector((0, 0, 0.35))
        q = l * (0.52 - 0.34 * t) * R.uniform(0.6, 1.2)
        side = side.normalized()
        H[R.randrange(len(H))].strip([c, c + side * q * 0.40 + d * q * 0.35, c + side * q * 0.72 + d * q * 0.45 - Vector((0, 0, q * 0.10)), c + side * q * 0.95 + d * q * 0.40 - Vector((0, 0, q * 0.34))], 0.0095 * thick, n=6, fold=0.5)


def reeds(K, seed, n, tall, spread, stems, heads, squash=0.62, lean=(0.16, 0.02), upright=0.0):
    R = random.Random(seed)
    S, P = [Heap() for _ in stems], [Heap() for _ in heads]
    for i in range(n):
        a, r = i * 2.4, spread * math.sqrt((i + 0.5) / n)
        x, y = math.cos(a) * r, math.sin(a) * r * squash
        h = tall * R.uniform(0.66, 0.98) * (1.0 - 0.25 * r / spread)
        out = Vector((math.cos(a) * 0.26 * r / spread + lean[0] + R.gauss(0, 0.06), math.sin(a) * 0.20 * r / spread + lean[1] + R.gauss(0, 0.05), 0)) * h
        pts = [Vector((x, y, -0.02)), Vector((x, y, h * 0.4)) + out * 0.18, Vector((x, y, h * 0.75)) + out * 0.55, Vector((x, y, h)) + out]
        S[i % len(S)].strip(pts, lambda t: 0.0125 * (1.15 - 0.5 * t), n=8, fold=1.0)
        for q in range(4):   # long leaves that snap over
            t = R.uniform(0.12, 0.62)
            c, b, l = spline(pts, t), R.uniform(0, T), tall * R.uniform(0.24, 0.42)
            o = Vector((math.cos(b), math.sin(b) * 0.8, 0))
            S[(i + q) % len(S)].strip([c, c + o * l * 0.28 + Vector((0, 0, l * 0.42)), c + o * l * 0.68 + Vector((0, 0, l * 0.44)), c + o * l * 1.02 + Vector((0, 0, l * 0.10))], 0.021 * R.uniform(0.8, 1.2), n=9)
        if i % 5 != 4:
            d = (pts[3] - pts[2]).normalized()
            d = (d * (1 - 0.5 * (1 - upright)) + Vector((out.x, out.y, 0)).normalized() * 0.5 * (1 - upright)).normalized() if out.length > 1e-3 else d
            plume(R, P, pts[3] - d * 0.05, d, tall * R.uniform(0.17, 0.23))
    for h, m in list(zip(S, stems)) + list(zip(P, heads)):
        h.put(K, m)


def reedbed(K):
    stems = [gouache(K, 'reed%d' % i, a, b, c, -0.1, 1.05, 'e8ffd0', '03100f', rough=0.7, stroke=0.25, line=0) for i, (a, b, c) in enumerate((('05181c', '1f5e58', '8ac49a'), ('0a2420', '3a7a5a', 'c0d894'), ('081c2a', '2a5a72', '8cc0c4')))]
    heads = [gouache(K, 'plume%d' % i, a, b, c, 0.55, 1.45, 'ffffff', '3a3460', rough=0.95, stroke=0.2, line=0, deep=0.3, glow=0.30) for i, (a, b, c) in enumerate((('8a7a9a', 'e0d4d8', 'fffaf0'), ('6a70a8', 'b8c4e8', 'f4fbff'), ('9a7a70', 'e8cca8', 'fff4d8')))]
    reeds(K, 4, 58, 1.80, 0.50, stems, heads)
    R = random.Random(2)
    grassy(K, R, 90, 0.10, 0.56, 0.42, greens(K), 0.018, 0.66)
    rubble(K, R, 5, 0.42, 0.56, granite(K, 0.4), (0.05, 0.09), 0.62, arc=(math.pi, T))
    fly = K.mat('firefly', 'c8ff8a', rough=0.6, glow=2.2)
    for x, y, z in ((-0.34, -0.42, 0.62), (0.30, -0.46, 0.36), (0.05, -0.40, 0.98)):
        K.ball((x, y, z), 0.022, fly, seg=12)


def pagoda(K):
    st, R = granite(K, 2.4, 0.46), random.Random(5)
    K.root.rotation_euler = (0, 0, 0.42)
    dark = K.mat('hollow', '0b1118', rough=1.0)
    warm = K.mat('candle', 'ffb03a', rough=0.6, glow=1.8)
    carve(K, None, [cut(prism((0, 0, -0.02), 0.72, 0.70, 0.14, 4), 40, 1)], st, step=0.016)
    carve(K, None, [prism((0, 0, 0.12), 0.56, 0.54, 0.24, 4), prism((0, 0, 0.35), 0.63, 0.61, 0.075, 4)], st, melt=0.008, step=0.012, minus=[block((x, -0.56, 0.235), (0.27, 0.05, 0.16), soft=0.01) for x in (-0.33, 0.0, 0.33)])
    z, g = 0.425, K.root
    for i, (w, h, e, t) in enumerate(((0.375, 0.500, 0.565, 0.0), (0.315, 0.330, 0.475, 0.05), (0.255, 0.270, 0.390, -0.07))):
        g = K.empty(g if i else K.root, (0, 0, z) if i == 0 else (0.012 * i, 0, z))
        g.rotation_euler = (0, t * 0.5, t)
        posts = [block((x * w * 0.88, y * w * 0.88, h / 2), (0.085, 0.085, h), soft=0.008) for x in (-1, 1) for y in (-1, 1)]
        door = [block((0, -w, h * 0.46), (0.19, 0.07, h * 0.62), soft=0.008)] if i == 0 else []
        carve(K, g, [prism((0, 0, 0), w * 0.95, w * 0.92, h, 4)] + posts, st, melt=0.004, step=0.011, minus=door)
        if i == 0:   # a niche with a candle somebody still lights
            K.box((0, -w * 0.89, h * 0.46), (0.185, 0.02, h * 0.60), dark, g, bevel=0)
            K.turned([(0, 0), (0.022, 0), (0.020, 0.07), (0, 0.072)], K.mat('wax', 'fff0d8', rough=0.6), g, (0, -w * 0.97, h * 0.16), seg=14)
            tongue(K, g, [(0, -w * 0.97, h * 0.33), (0.004, -w * 0.97, h * 0.42), (0, -w * 0.97, h * 0.56)], 0.024, warm, 1.0, n=12, seg=12)
        steps = [prism((0, 0, h + 0.026 * q), w * 1.02 + (e - w) * 0.22 * (q + 1), w * 1.02 + (e - w) * 0.22 * (q + 1), 0.034, 4, soft=0.004) for q in range(3)]
        roof = eaves((0, 0, h + 0.075), e, 0.150 - 0.015 * i, 0.045, 0.100, 4)
        bitten = [egg((e * 1.02, -e * 0.98, h + 0.18), 0.17)] if i == 1 else ([egg((-e * 1.0, e * 0.1, h + 0.12), (0.10, 0.12, 0.10))] if i == 0 else [])   # frost took a corner
        carve(K, g, steps + [roof], st, melt=0.004, step=0.011, minus=bitten)
        for s in (-1, 1):   # wind bells
            if i != 1 or s < 0:
                K.tube([(s * e * 0.96, -e * 0.96, h + 0.13), (s * e * 0.96, -e * 0.96, h + 0.06)], 0.005, dark, g)
                K.turned([(0, 0.04), (0.018, 0.034), (0.028, 0.0), (0.034, -0.012), (0.0, -0.010)], GOLD(K), g, (s * e * 0.96, -e * 0.96, h + 0.025), seg=16)
        z = h + 0.075 + 0.045 + 0.090 - 0.010 * i
    fin = K.empty(g, (0, 0, z))
    K.turned([(0, 0), (0.125, 0.0), (0.135, 0.05), (0.070, 0.075), (0.105, 0.13), (0.060, 0.18), (0.035, 0.19), (0.030, 0.23)], st, fin, seg=30)
    for q in range(4):
        K.turned([(0.030, 0.0), (0.082 - 0.011 * q, 0.008), (0.086 - 0.011 * q, 0.022), (0.030, 0.034)], GOLD(K) if q % 2 == 0 else st, fin, (0, 0, 0.225 + 0.058 * q), seg=26)
    K.ball((0, 0, 0.485), 0.036, GOLD(K), fin, (1, 1, 1.3), seg=18)
    grassy(K, R, 120, 0.66, 0.84, 0.26, greens(K, 0.35), 0.016, 0.95)
    for x, y, k in ((0.60, -0.70, 3), (-0.70, -0.62, 4)):   # wishes, one stone at a time
        zz = 0.0
        for q in range(k):
            r = 0.085 - 0.016 * q
            carve(K, None, [cut(egg((x + R.uniform(-0.01, 0.01), y, zz + r * 0.55), (r * 1.15, r, r * 0.60)), 16, q + 3)], granite(K, 0.5, 0.2, 'pebble'), step=0.008)
            zz += r * 1.10


def plinth(K):
    st, R = granite(K, 0.7, 0.50), random.Random(8)
    red = gouache(K, 'oldred', '1e0a10', '7c2e28', 'c87858', 0.0, 0.8, 'f0c0a0', '10060a', rough=0.9, stroke=0.6, line=0.7, lay=(20.0, 20.0, 2.0))
    wood = timber(K, 'oldwood', '161012', '5e4a3e', 'b0967a', 0.7)
    teal = gouache(K, 'oldteal', '06201e', '1c6a5c', '6ab8a0', 0.0, 0.8, 'c8f0dc', '031010', rough=0.9, stroke=0.6)
    carve(K, None, [cut(block((-0.18, 0.10, 0.09), (0.74, 0.66, 0.24), (0, 0, 0.2), soft=0.05), 34, 2), egg((-0.18, 0.10, 0.20), (0.30, 0.28, 0.085))], st, melt=0.015, step=0.012, minus=[block((0.20, 0.44, 0.16), (0.20, 0.30, 0.40), (0.2, 0.3, 0.7))])
    for i in range(12):   # lotus round the seat
        a = i / 12 * T
        carve(K, None, [cut(egg((-0.18 + math.cos(a) * 0.255, 0.10 + math.sin(a) * 0.24, 0.215), (0.075, 0.048, 0.045), (0, 0.35, a)), 18, i)], st, step=0.008)
    carve(K, None, [prism((-0.18, 0.10, 0.22), 0.175, 0.165, 0.18, 8)], wood, step=0.010, minus=[block((-0.06, 0.06, 0.42), (0.40, 0.44, 0.14), (0.35, -0.45, 0.3))])   # the stump
    g = K.empty(None, (0.20, -0.22, 0.155))   # and the pillar it came from
    g.parent = K.root
    g.rotation_euler = (0, math.pi / 2 - 0.05, -0.42)
    jag = lambda p: p if p.z < 0.42 else Vector((p.x, p.y, p.z + 0.09 * math.sin(math.atan2(p.y, p.x) * 3 + 0.6) + 0.05 * math.sin(math.atan2(p.y, p.x) * 8)))
    K.turned([(0, -0.52), (0.155, -0.52), (0.165, -0.42), (0.168, 0.0), (0.160, 0.44), (0.10, 0.45), (0, 0.38)], red, g, seg=60, dent=jag)
    for z, m in ((-0.40, teal), (-0.31, GOLD(K)), (-0.22, teal)):
        K.turned([(0.160, -0.035), (0.176, -0.028), (0.176, 0.028), (0.160, 0.035)], m, g, (0, 0, z), seg=48)
    K.turned([(0, -0.522), (0.10, -0.524), (0.150, -0.522)], wood, g, seg=40)
    for r in (0.045, 0.09, 0.130):
        K.turned([(r - 0.006, -0.526), (r + 0.006, -0.526)], K.mat('ringd', '3a2a22', rough=1), g, seg=36)
    rubble(K, R, 9, 0.44, 0.66, st, (0.05, 0.11), 0.85)
    grassy(K, R, 120, 0.36, 0.66, 0.28, greens(K, 0.36), 0.016, 0.85)
    shroom = K.mat('shroom', '9affea', rough=0.6, glow=1.0)
    for x, y, z, r in ((-0.34, -0.20, 0.0, 0.050), (-0.26, -0.26, 0.0, 0.036), (-0.42, -0.24, 0.0, 0.032)):   # they shine when nobody looks
        K.tube([(x, y, z), (x + 0.01, y, z + r * 2.0)], r * 0.28, K.mat('stalk', 'e0f0e8', rough=0.7))
        K.turned([(0, r * 0.9), (r * 0.6, r * 0.65), (r, 0), (r * 0.3, r * 0.10)], shroom, None, (x + 0.01, y, z + r * 1.8), seg=20)


def stonelamp(K):
    st, R = granite(K, 1.7, 0.36), random.Random(3)
    fire = flare(K, 'lampfire', 'fff0b0', 'ffc040', 'ff8a1c', 0.95, 1.22, 1.9, 'ffa030')
    pane = K.mat('pane', 'ffa62c', rough=0.7, glow=1.35)
    carve(K, None, [cut(prism((0, 0, -0.02), 0.37, 0.35, 0.10, 8, 0.39), 30, 1)], st, step=0.011)
    pet = [cut(egg((math.cos(a) * 0.225, math.sin(a) * 0.225, 0.125), (0.125, 0.085, 0.060), (0, 0.38, a)), 22, 3) for a in [(i + 0.5) / 8 * T for i in range(8)]]
    carve(K, None, pet + [prism((0, 0, 0.08), 0.18, 0.12, 0.14, 8, 0.39)], st, melt=0.006, step=0.009)
    carve(K, None, [prism((0, 0, 0.18), 0.098, 0.088, 0.24, 8, 0.39), prism((0, 0, 0.40), 0.130, 0.130, 0.040, 8, 0.39), prism((0, 0, 0.44), 0.088, 0.096, 0.26, 8, 0.39)], st, melt=0.006, step=0.008)
    pet = [cut(egg((math.cos(a) * 0.170, math.sin(a) * 0.170, 0.745), (0.110, 0.070, 0.072), (0, -0.55, a)), 22, 5) for a in [i / 8 * T for i in range(8)]]
    carve(K, None, pet + [prism((0, 0, 0.66), 0.10, 0.22, 0.12, 8, 0.39), prism((0, 0, 0.775), 0.265, 0.265, 0.050, 8, 0.39)], st, melt=0.006, step=0.009)
    win = [block((math.cos(a) * 0.205, math.sin(a) * 0.205, 0.975), (0.14, 0.120, 0.235), (0, 0, a), soft=0.02) for a in [i / 4 * math.pi for i in range(8)]]
    carve(K, None, [prism((0, 0, 0.815), 0.205, 0.200, 0.345, 8, 0.39)], st, step=0.008, minus=win)
    K.turned([(0.0, 0.84), (0.150, 0.84), (0.150, 1.13), (0, 1.13)], pane, seg=24)
    tongue(K, None, [(0, -0.165, 0.875), (0.012, -0.167, 0.95), (-0.006, -0.165, 1.065)], 0.042, fire, 0.7, n=16, seg=14)
    for a in (-math.pi / 2, -math.pi / 4, -math.pi * 3 / 4, 0, math.pi):   # lattice
        c, d = math.cos(a), math.sin(a)
        for q in (-0.030, 0.030):
            K.box((c * 0.196 - d * q, d * 0.196 + c * q, 0.975), (0.010, 0.010, 0.23), timber(K), None, (0, 0, a), bevel=0.002, seg=1)
    carve(K, None, [prism((0, 0, 1.150), 0.215, 0.235, 0.035, 8, 0.39), eaves((0, 0, 1.175), 0.290, 0.150, 0.040, 0.080, 8, 0.39)], st, melt=0.004, step=0.009, minus=[egg((0.29, 0.20, 1.24), 0.070)])
    K.turned([(0, 1.32), (0.080, 1.32), (0.092, 1.36), (0.048, 1.395), (0.074, 1.44), (0.068, 1.49), (0.028, 1.54), (0, 1.61)], st, seg=26)
    d = bpy.data.lights.new('lamp', 'POINT')
    d.energy, d.color, d.shadow_soft_size = 14, (1.0, 0.55, 0.18), 0.1
    o = bpy.data.objects.new('lamp', d)
    K.scene.collection.objects.link(o)
    o.location = (-0.1, -0.62, 0.85)
    grassy(K, R, 80, 0.32, 0.46, 0.24, greens(K, 0.34), 0.015, 0.9)
    rubble(K, R, 5, 0.40, 0.48, st, (0.04, 0.07), 0.9)


def boat(K):
    hull, dark = timber(K, 'hull', '140c10', '5a4232', 'b08a5e', 0.75, (1.8, 22.0, 22.0)), timber(K, 'hull2', '0c080c', '3c2c28', '7c6248', 0.75, (1.8, 22.0, 22.0))
    rope, st, R = ropes(K), granite(K, 0.4), random.Random(12)
    teal = gouache(K, 'oldteal', '06201e', '1c6a68', '6ab8b0', 0.0, 0.8, 'c8f0dc', '031010', rough=0.9, stroke=0.7, lay=(1.8, 22.0, 22.0))
    b = K.empty(K.root, (0, 0, 0.03))
    b.rotation_euler = (0.05, -0.045, 0.30)
    L = 1.30

    def rim(t, side, up):   # t -1 stern .. 1 bow; side -1..1; up 0 floor .. 1 gunwale
        flare_ = 0.30 + 0.17 * up
        w = flare_ * (1 - 0.42 * max(0, t) ** 2.2 - 0.16 * max(0, -t) ** 2)
        rise = 0.30 * max(0, t) ** 2.4 + 0.12 * max(0, -t) ** 2.4
        return Vector((t * L * (1 + 0.04 * up), side * w, 0.02 + rise + 0.30 * up))
    n = 34
    for s in (-1, 1):   # four strakes a side, each overlapping the one below
        for q in range(4):
            v, f = [], []
            u0, u1 = q / 4, (q + 1) / 4 + 0.05
            for i in range(n + 1):
                t = -1 + 2 * i / n
                for u, o in ((u0, 0.020), (u1, 0.0)):
                    p = rim(t, s, u)
                    v.append(p + Vector((0, s * o, 0)))
            for i in range(n):
                k = 2 * i
                f.append((k, k + 2, k + 3, k + 1))
            o = K.mesh(v, f, teal if q == 3 else hull if q % 2 else dark, b)
            o.modifiers.new('s', 'SOLIDIFY').thickness = 0.045
    for q in range(5):   # floorboards
        v, f = [], []
        for i in range(n + 1):
            t = -0.97 + 1.94 * i / n
            for e in (q / 5, (q + 1) / 5 - 0.02):
                p, r = rim(t, -1, 0.02), rim(t, 1, 0.02)
                v.append(p.lerp(r, e) + Vector((0, 0, 0.03 + 0.012 * (q % 2))))
        for i in range(n):
            f.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
        K.mesh(v, f, hull if q % 2 else dark, b).modifiers.new('s', 'SOLIDIFY').thickness = 0.03
    for s in (-1, 1):   # gunwale
        K.tube([tuple(rim(-1 + 2 * i / 12, s, 1.05)) for i in range(13)], 0.034, dark, b)
    for t in (-1, 1):   # square ends, as river boats have
        a, c, d, e = rim(t, -1, 0), rim(t, 1, 0), rim(t, -1, 1.08), rim(t, 1, 1.08)
        m = (a + c + d + e) / 4
        carve(K, b, [cut(block(tuple(m + Vector((t * 0.012, 0, 0.01))), (0.07, (e - d).length + 0.02, 0.40), (0, t * 0.10, 0), soft=0.02), 24, 4)], hull, step=0.012)
    for t in (-0.52, 0.06, 0.60):   # thwarts
        p, r = rim(t, -1, 0.80), rim(t, 1, 0.80)
        carve(K, b, [cut(block(tuple((p + r) / 2), (0.19, (r - p).length + 0.06, 0.045), soft=0.012), 22, int(t * 10) + 9)], hull, step=0.011)
    # Eyes on the bow so it can see the way back, a lantern to be seen by, and what the ferryman left in a hurry.
    white, ink = K.mat('eyew', 'f6efe0', rough=0.8), K.mat('eyei', '14101c', rough=0.8)
    for s in (-1,):
        p = rim(0.80, s, 0.72) + Vector((0.02, s * 0.034, 0))
        for r, m, o in ((0.066, ink, 0.0), (0.052, white, 0.008), (0.026, ink, 0.016)):
            K.ball(tuple(p + Vector((0.004, s * o, 0))), r, m, b, (1.35, 0.16, 0.85), seg=22)
    K.tube([(-1.16, 0.10, 0.30), (-1.20, 0.12, 0.85), (-1.14, 0.08, 1.12), (-0.98, 0.0, 1.16)], 0.026, dark, b, 0.016)
    lan = K.empty(b, (-0.95, -0.02, 0.96))
    glow = flare(K, 'silk', 'fff0b8', 'ffc85a', 'ff9a3a', 0.86, 1.16, 1.4, 'ffb050', strand=0.05)
    K.tube([(0, 0, 0.19), (0, 0, 0.12)], 0.006, ink, lan)
    K.turned([(0.055, 0.11), (0.098, 0.075), (0.112, 0.0), (0.098, -0.075), (0.055, -0.11)], glow, lan, seg=28)
    for z in (0.115, -0.115):
        K.turned([(0, z - 0.012), (0.062, z - 0.012), (0.062, z + 0.012), (0, z + 0.012)], ink, lan, seg=22)
    for a in range(8):
        c, d = math.cos(a / 8 * T), math.sin(a / 8 * T)
        K.tube([(c * q, d * q, h) for q, h in ((0.056, 0.11), (0.101, 0.074), (0.115, 0.0), (0.101, -0.074), (0.056, -0.11))], 0.0035, ink, lan)
    for q in range(5):   # a coil of rope in the bow
        K.tube([(0.80 + math.cos(a / 18 * T) * (0.125 - 0.012 * (q % 2)), math.sin(a / 18 * T) * (0.125 - 0.012 * (q % 2)), 0.315 + 0.030 * q) for a in range(20)], 0.019, rope, b)
    K.tube([(0.92, 0.02, 0.45), (1.20, -0.05, 0.62), (1.42, -0.12, 0.30), (1.50, -0.30, 0.02)], 0.018, rope, b)
    K.tube([(-1.35, -0.34, 0.46), (0.0, -0.12, 0.45), (1.02, 0.22, 0.62)], 0.026, dark, b, 0.022)   # the pole
    oar = K.empty(b, (0.10, 0.28, 0.40))
    oar.rotation_euler = (0.12, 1.45, 0.28)
    carve(K, oar, [limb((0, 0, -0.75), (0, 0, 0.35), 0.026), cut(block((0, 0, 0.62), (0.13, 0.030, 0.58), soft=0.014, taper=0.2), 26, 3)], hull, melt=0.03, step=0.010)
    bas = gouache(K, 'basket', '2c1a0c', '9c7038', 'e4be78', 0.1, 0.7, 'fff0c0', '140a04', rough=0.9, stroke=0.5, lay=(30.0, 30.0, 30.0))
    c = K.empty(b, (-0.24, -0.04, 0.09))
    for q in range(7):
        r = 0.120 + 0.050 * math.sin(q / 6 * 2.2)
        K.turned([(r - 0.014, -0.018), (r + 0.010 * (1 + q % 2), 0), (r - 0.014, 0.018)], bas, c, (0, 0, 0.02 + 0.034 * q), seg=30, dent=lambda p: p * (1 + 0.03 * math.sin(math.atan2(p.y, p.x) * 15)))
    fish = gouache(K, 'fish', '1c3a58', '7ab0c8', 'f0ffff', 0.2, 0.6, 'ffffff', '081020', rough=0.35, spec=0.5)
    for i in range(6):
        a = i * 1.05
        f = K.empty(c, (math.cos(a) * 0.055, math.sin(a) * 0.055, 0.215 + 0.012 * i))
        f.rotation_euler = (0.5 * math.cos(a), 0.3, a)
        carve(K, f, [egg((0, 0, 0), (0.095, 0.022, 0.036)), egg((-0.110, 0, 0), (0.030, 0.008, 0.040))], fish, melt=0.02, step=0.007)
        K.ball((0.065, -0.017, 0.010), 0.009, ink, f, seg=8)
    rubble(K, R, 8, 0.9, 1.3, st, (0.05, 0.10), 0.45, arc=(math.pi, T))
    for x, y in ((-1.10, -0.52), (-0.70, -0.62), (-0.20, -0.60), (0.30, -0.62), (0.75, -0.58), (1.15, -0.45), (-0.3, 0.66), (0.5, 0.62), (-1.0, 0.56)):
        grassy(K, R, 16, 0.02, 0.17, 0.32, greens(K, 0.36), 0.017, 0.7, K.empty(b, (x, y, -0.03)))


def willow(K):
    R = random.Random(14)
    bark = moss(gouache(K, 'wbark', '10101c', '564a54', 'b0a098', 0.0, 2.2, 'd0c8c0', '05060e', rough=0.95, stroke=0.5, line=0.8, lay=(9.0, 9.0, 1.3)), '3c6a4a', 0.40, 3.0, 0.15)
    leaf = [gouache(K, 'wleaf%d' % i, a, b, c, 0.4, 3.0, d, '03110f', rough=0.7, stroke=0.18, line=0, rim=0.1) for i, (a, b, c, d) in enumerate((('0c3a40', '2c8870', 'a0e49c', 'f0ffc8'), ('104450', '40a090', 'c0f0b8', 'f8ffe8'), ('0e2c54', '3474a0', '98d4dc', 'e0fcff')))]
    P = [(0.0, 0.0, -0.05), (0.10, 0.02, 0.50), (-0.06, 0.02, 1.05), (0.02, 0.05, 1.60), (0.10, 0.08, 2.05)]
    seg = [spline(P, i / 12) for i in range(13)]
    B = [limb(tuple(a), tuple(b), 0.30 - 0.014 * i, 0.30 - 0.014 * (i + 1)) for i, (a, b) in enumerate(zip(seg, seg[1:]))]
    for i in range(7):   # roots like knuckles
        a = i * 0.9 + 0.2
        p, q = Vector((math.cos(a) * 0.20, math.sin(a) * 0.20, 0.32)), Vector((math.cos(a) * 0.46, math.sin(a) * 0.42, 0.06))
        e = q + Vector((math.cos(a + 0.4) * 0.28, math.sin(a + 0.4) * 0.24, -0.10))
        B += [limb(tuple(p), tuple(q), 0.135, 0.10), limb(tuple(q), tuple(e), 0.10, 0.03)]
    B += [egg((-0.16, -0.18, 0.95), (0.13, 0.10, 0.17)), egg((0.20, -0.10, 1.45), (0.12, 0.10, 0.14))]
    hole = egg((-0.02, -0.29, 0.78), (0.095, 0.14, 0.155))
    carve(K, None, B, bark, melt=0.08, step=0.022, minus=[hole])
    K.ball((-0.02, -0.13, 0.78), 0.12, K.mat('hollow', '0b1118', rough=1.0), None, (1, 0.8, 1.4), seg=20)
    for s in (-1, 1):   # somebody lives there
        K.ball((-0.02 + s * 0.036, -0.245, 0.785), 0.020, K.mat('owl', 'ffc040', rough=0.5, glow=1.8), None, (1, 0.6, 1.1), seg=14)
    tips = []
    for i in range(11):
        a = i / 11 * T + 0.25
        l = R.uniform(0.65, 0.98)
        o = Vector((math.cos(a), math.sin(a) * 0.86, 0))
        h = R.uniform(0.55, 1.05)
        q = [Vector((0.06, 0.06, 1.75)), Vector((0.06, 0.06, 2.10)) + o * l * 0.35 + Vector((0, 0, h * 0.35)), Vector((0.06, 0.06, 2.15)) + o * l * 0.80 + Vector((0, 0, h * 0.72)), Vector((0.06, 0.06, 2.05)) + o * l * 1.08 + Vector((0, 0, h * 0.70))]
        K.tube([tuple(p) for p in q], 0.105, bark, None, 0.030)
        tips += [(spline(q, t), o) for t in (0.45, 0.6, 0.72, 0.84, 0.94, 1.0)]
    H = [Heap() for _ in leaf]
    for i in range(430):   # hair let down to the water, parted in front
        p, o = tips[i % len(tips)] if i < 350 else (Vector((R.gauss(0.06, 0.22), R.gauss(0.05, 0.20), R.uniform(2.85, 3.05))), Vector((math.cos(i * 2.4), math.sin(i * 2.4), 0)))
        p = p + Vector((R.gauss(0, 0.12), R.gauss(0, 0.10), R.uniform(-0.02, 0.18)))
        o = (o + Vector((R.gauss(0, 0.45), R.gauss(0, 0.45), 0))).normalized()
        if i < 350 and p.y + o.y * 0.3 < -0.45 and abs(p.x + o.x * 0.3 + 0.04) < 0.30 and i % 4:
            continue
        l = R.uniform(0.9, 1.95) * min(1, (p.z - 0.25) / 1.9)
        w = 0.16 * math.sin(i * 0.7)
        q = [p, p + o * 0.17 + Vector((0, 0, 0.05)), p + o * 0.30 - Vector((0, 0, l * 0.38)), p + o * 0.31 + Vector((0.10 + w * 0.4, 0, -l * 0.72)), p + o * 0.28 + Vector((0.20 + w, 0, -l))]
        m = (i * 7 + int(p.x * 5)) % len(H)
        H[m].strip(q, lambda t: 0.007, n=10, fold=0.8)
        k = int(l * 17)
        for j in range(k):
            t = (j + 0.6) / k
            c, s = spline(q, t), 1 if j % 2 else -1
            b = R.uniform(0, T)
            d = Vector((math.cos(b) * 0.55 + s * 0.45, math.sin(b) * 0.55, -0.75)).normalized()
            e = 0.155 * R.uniform(0.75, 1.2) * (1.05 - 0.35 * t)
            H[(m + (j % 5 == 0)) % len(H)].strip([c, c + d * e * 0.5 + Vector((0, 0, 0.012)), c + d * e], 0.0185, n=4, fold=0.3)
    for h, m in zip(H, leaf):
        h.put(K, m)
    grassy(K, R, 130, 0.36, 0.85, 0.30, greens(K, 0.4), 0.017, 0.85)
    rubble(K, R, 6, 0.55, 0.80, granite(K, 0.5), (0.06, 0.13), 0.8)


def totem(K):
    R, rope, white = random.Random(4), ropes(K), K.mat('slip', 'fff8ea', rough=0.85)
    wood = moss(timber(K, 'postwood', '120c12', '58453a', 'ae9070', 1.3), '4e7040', 0.34, 3.0, 0.2)
    red, blue = gouache(K, 'pred', '2a0810', '9c2c28', 'e08058', 0.2, 1.5, 'ffd0a0', '14040a', rough=0.85, stroke=0.45), gouache(K, 'pblue', '081838', '24549a', '7cb0e0', 0.2, 1.5, 'd8f0ff', '040a1c', rough=0.85, stroke=0.45)
    ink = K.mat('eyei', '14101c', rough=0.8)
    for x, y, h, r, lean in ((-0.14, 0.05, 1.08, 0.115, 0.05), (0.34, -0.10, 0.62, 0.105, -0.10), (-0.46, -0.12, 0.42, 0.095, 0.12)):
        g = K.empty(K.root, (x, y, -0.03))
        g.rotation_euler = (-0.03, lean, x)
        carve(K, g, [cut(prism((0, 0, 0), r * 1.10, r * 0.94, h, 9), 40, int(h * 10))], wood, step=0.011, minus=[block((r * 0.9, -r * 0.4, h), (r * 0.9, r * 2, 0.10), (0, 0.5, 0))])
        K.turned([(0, h - 0.004), (r * 0.70, h - 0.002)], timber(K, 'cutend', '3a2418', 'a88058', 'f0d0a0', 1.3), g, seg=22)
        for q, m in enumerate((red, white, blue) if h > 1 else (white,)):
            z = h - 0.10 - 0.075 * q
            K.turned([(r * 0.92, -0.030), (r * 1.045, -0.026), (r * 1.045, 0.026), (r * 0.92, 0.030)], m, g, (0, 0, z), seg=9)
        for q in range(4 if h > 1 else 3):   # rope wound tight
            K.turned([(r * 0.98, -0.022), (r * 1.26, 0), (r * 0.98, 0.022)], rope, g, (0, 0, h * (0.52 if h > 1 else 0.48) + 0.040 * q), seg=30)
    sag = lambda a, b, d: [tuple(Vector(a).lerp(Vector(b), i / 8) - Vector((0, 0.03 * math.sin(i / 8 * math.pi), d * math.sin(i / 8 * math.pi)))) for i in range(9)]
    for a, b, d in (((-0.10, -0.07, 0.62), (0.31, -0.22, 0.38), 0.13), ((-0.18, -0.06, 0.60), (-0.46, -0.23, 0.25), 0.07)):
        s = sag(a, b, d)
        K.tube(s, 0.030, rope)
        for i in ((2, 4, 6) if d > 0.1 else (4,)):
            paperstrip(K, None, (s[i][0], s[i][1] - 0.035, s[i][2] - 0.01), 0.050, 0.17, white, 0.05, i)
            K.ball(s[i], 0.046, rope, None, (0.8, 1, 1), seg=14)
    for q in range(4):   # spare line on the ground
        K.tube([(0.02 + math.cos(a / 18 * T) * (0.165 - 0.024 * (q % 2)), -0.36 + math.sin(a / 18 * T) * (0.135 - 0.02 * (q % 2)), 0.028 + 0.032 * q) for a in range(20)], 0.022, rope)
    f = K.empty(K.root, (-0.10, 0.03, 1.215))   # a fish that never shuts its eyes, looking up the river
    f.rotation_euler = (0.10, -0.10, -0.35)
    scale = prints.face(0.62, -0.16, 0.16, 900)
    for i in range(6):
        for j in range(4):
            scale.curl(0.14 + 0.055 * i + 0.027 * (j % 2), 0.075 + 0.055 * j, 0.024, 1, 0.0040, 'ffe0a0', 0.5, -1.6)
    scale.brush([(0.445, 0.05), (0.415, 0.16), (0.445, 0.27)], 0.012, 'fff0d0', 0.5)
    skin = gouache(K, 'woodfish', '3a0c10', 'c4502c', 'ffb060', 1.02, 1.42, 'ffe8b0', '1a060a', rough=0.75, stroke=0.4, art=scale, back=0.0)
    carve(K, f, [egg((0.02, 0, 0), (0.250, 0.098, 0.125)), egg((0.215, 0, 0.004), (0.105, 0.080, 0.088)), limb((-0.18, 0, 0), (-0.285, 0, 0.02), 0.060, 0.036)], skin, melt=0.05, step=0.009, minus=[block((0.315, 0, -0.020), (0.11, 0.24, 0.022), (0, 0.18, 0))])
    for p in (((-0.27, 0, 0.01), (-0.36, 0, 0.11), (-0.44, -0.01, 0.20)), ((-0.27, 0, 0.01), (-0.36, 0, -0.05), (-0.43, -0.01, -0.13)), ((0.10, 0, 0.10), (0.02, 0, 0.20), (-0.10, 0, 0.19)), ((0.02, 0, 0.11), (-0.06, 0, 0.17), (-0.15, 0, 0.14)), ((0.08, -0.08, -0.06), (0.02, -0.15, -0.11), (-0.07, -0.17, -0.15))):
        tongue(K, f, list(p), 0.060, blue, 0.30, n=16, seg=14)
    for s in (-1, 1):
        K.ball((0.205, s * 0.072, 0.036), 0.040, ink, f, (1, 0.5, 1), seg=18)
        K.ball((0.205, s * 0.082, 0.036), 0.032, K.mat('owl', 'ffc040', rough=0.5, glow=1.5), f, (1, 0.5, 1), seg=18)
        K.ball((0.210, s * 0.097, 0.036), 0.014, ink, f, (1, 0.5, 1), seg=12)
    grassy(K, R, 90, 0.22, 0.60, 0.26, greens(K, 0.34), 0.016, 0.62)
    rubble(K, R, 6, 0.36, 0.60, granite(K, 0.4), (0.05, 0.09), 0.62)


# ---- the fort
def wood3(K, z1=1.4):   # scorched posts
    return timber(K, 'burnt', '120a0c', '54342a', 'a87a56', z1)


def tiles(K, z1=2.6):
    return gouache(K, 'tile', '0c1018', '343e4e', '8494a6', 0.0, z1, 'c4d4e0', '05070c', rough=0.7, spec=0.25, stroke=0.45, line=0.7, lay=(9.0, 2.0, 2.0))


def even(K):   # a wall is laid out in copies, so the light on it must not lean
    for o in [o for o in K.scene.collection.objects if o.type == 'LIGHT']:
        bpy.data.objects.remove(o)
    for at, e, c, a in (((-0.35, -0.75, 1.5), 3.4, 'ffe2b8', 0.10), ((0.10, 0.9, 0.9), 2.2, '9cc4ff', 0.3), ((0.1, -1.2, 0.35), 0.5, 'ffc9b0', 0.6)):
        d = bpy.data.lights.new('sun', 'SUN')
        d.energy, d.angle, d.color = e, a, [(int(c[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)]
        o = bpy.data.objects.new('sun', d)
        K.scene.collection.objects.link(o)
        o.rotation_mode = 'QUATERNION'
        o.rotation_quaternion = Vector(at).to_track_quat('Z', 'Y')
    K.catch = lambda *a: None


STEP = 74 / 64   # how far apart the game stands them


def rampart(K):
    even(K)
    R = random.Random(9)
    st, dirt = redrock(K, 1.5, green=0.16), gouache(K, 'dirt', '1c0c0e', '6a3626', 'b87a50', -0.02, 0.30, 'e0a878', '100608', rough=1.0, stroke=0.4)
    # Everything repeats every STEP, and each piece is drawn a little past its end, so neighbours share the same stones.
    P, far = STEP, 0.5 * STEP + 0.17
    top = lambda x: 1.16 + 0.16 * math.sin(x / P * T + 0.7) + 0.09 * math.sin(x / P * T * 2 + 2.0)
    rows, z = 5, 0.0
    for j in range(rows + 1):
        n, h = (3, 3, 4, 3, 4, 4)[j], (0.29, 0.26, 0.23, 0.22, 0.20, 0.17)[j]
        w = [R.uniform(0.75, 1.25) for _ in range(n)]
        w = [q * P / sum(w) for q in w]
        x, o = R.uniform(0, 0.3), []
        for i in range(n):
            o.append((x + w[i] / 2, w[i], R.uniform(-0.03, 0.02), R.uniform(-0.04, 0.04), R.randrange(99)))
            x += w[i]
        for c, wide, y, turn, seed in o:
            for k in (-2, -1, 0, 1):
                q = c + k * P
                if abs(q) - wide * 0.5 < far - 0.02 and z + h * 0.6 < top(q):
                    carve(K, None, [cut(block((q, -0.02 + 0.020 * j + y, z + h / 2), (wide * 0.985, 0.56 - 0.030 * j, h * 0.99), (0, turn, 0), soft=0.035), 26, seed)], st, step=0.012)
        z += h * 0.97
    for c, s, y, zz in ((0.12, 0.10, 0.02, 0.0), (0.52, 0.13, -0.05, 0.0), (0.85, 0.08, 0.05, 0.0)):   # loose ones on top
        for k in (-1, 0):
            q = c + k * P
            if abs(q) < far:
                carve(K, None, [cut(egg((q, y, top(q) * 0.94), (s * 1.3, s, s * 0.7), (0, 0.2, c * 9)), 14, int(c * 50))], st, step=0.012)
    for i in range(9):   # rubble and dust at the foot
        c, y, s = (i * 0.618 % 1) * P, -0.38 - 0.10 * R.random(), R.uniform(0.045, 0.095)
        for k in (-1, 0):
            q = c + k * P
            if abs(q) < far:
                carve(K, None, [cut(egg((q, y, s * 0.35), (s * 1.3, s, s * 0.75), (0, 0, i)), 13, i)], st, step=0.010)
    n = 72
    v = [((-far + 2 * far * i / n), y + (0.030 * math.sin((-far + 2 * far * i / n) / P * T * 3 + j) + 0.02 * math.sin((-far + 2 * far * i / n) / P * T * 7) if j == 0 else 0), zz) for j, (y, zz) in enumerate(((-0.50, 0.0), (-0.42, 0.040), (-0.28, 0.085))) for i in range(n + 1)]
    K.mesh(v, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(2) for i in range(n)], dirt)
    H = [Heap(), Heap()]
    for i in range(34):   # dry grass in the joints
        c, b = (i * 0.754877 % 1) * P, R.uniform(-1, 1)
        zz, y = (0.05, -0.40 - 0.07 * R.random()) if i % 3 else (R.choice((0.28, 0.53, 0.76)), -0.30)
        l = R.uniform(0.12, 0.26)
        for k in (-1, 0):
            q = c + k * P
            if abs(q) < far:
                H[i % 2].strip([(q, y, zz - 0.02), (q + b * 0.03, y - 0.03, zz + l * 0.6), (q + b * 0.10, y - 0.07, zz + l * 0.8), (q + b * 0.17, y - 0.11, zz + l * 0.6)], 0.012, n=7)
    for h, m in zip(H, straws(K, 1.0)):
        h.put(K, m)


def flag(w=1.30, h=1.02):   # a tiger's eye in a cloud, and the flame border of an army
    s = prints.Sheet(w, h, 620)
    A, B, D = 'f2b03a', 'fff0cc', '1a0c12'
    for i in range(13):   # flames all round
        x = (i + 0.5) * w / 13
        for y, k in ((0.085, 1), (h - 0.085, -1)):
            s.brush([(x - 0.04, y), (x, y - 0.055 * k), (x + 0.045, y - 0.075 * k)], 0.022, A, 0.4)
    s.bar(0.10, 0.118, A)
    s.bar(h - 0.118, h - 0.10, A)
    x, y = w * 0.46, h * 0.5
    s.disc(x, y, 0.265, A)
    s.disc(x, y, 0.245, D)
    for q, c in ((0, 'c8382c'), (1, '2f62b8'), (2, 'f2b03a')):   # three commas chasing each other
        a = q * T / 3 - 0.5
        s.disc(x + math.cos(a) * 0.115, y + math.sin(a) * 0.115, 0.098, c)
        s.brush([(x + math.cos(a + d) * r, y + math.sin(a + d) * r) for d, r in ((0.1, 0.165), (0.7, 0.200), (1.3, 0.215), (1.8, 0.212))], 0.052, c, 0.1)
    s.disc(x, y, 0.035, B)
    for m in (-1, 1):
        s.cloud(x + m * 0.44, y + 0.20 * m, 0.13, 0.0095, B, m)
        s.cloud(x + m * 0.40, y - 0.24 * m, 0.09, 0.0080, A, -m)
    return s


def banner(K):
    R, pole, met = random.Random(6), wood3(K, 2.2), iron(K, 2.4)
    red = gouache(K, 'flag', '2c0a14', '8e2430', 'cc5a44', 0.7, 2.2, 'ffb080', '12040a', rough=0.9, stroke=0.45, line=0.3, art=flag(), lay=(3.0, 3.0, 30.0))
    back = gouache(K, 'flagb', '1c0810', '541a24', '8a3a34', 0.7, 2.2, 'c07050', '12040a', rough=0.95)
    K.tube([(0, 0, -0.05), (0.02, 0, 1.2), (0.0, 0, 2.18)], 0.040, pole, None, 0.030)
    for z in (0.55, 1.02, 1.94):
        for q in range(3):
            K.turned([(0.036, -0.012), (0.054, 0), (0.036, 0.012)], ropes(K), None, (0.012, 0, z + 0.022 * q), seg=18)
    tip = K.empty(K.root, (0, 0, 2.16))
    K.turned([(0, 0), (0.058, 0.01), (0.070, 0.045), (0.040, 0.075), (0.026, 0.09)], GOLD(K), tip, seg=24)
    carve(K, tip, [cut(block((0, 0, 0.215), (0.090, 0.028, 0.250), soft=0.006, taper=-0.75), 14, 2)], met, step=0.006)
    for s in (-1, 1):
        tongue(K, tip, [(0, 0, 0.10), (s * 0.090, 0, 0.09), (s * 0.120, 0, 0.18)], 0.022, met, 0.6, n=14, seg=10)
    hair = gouache(K, 'plumeh', '1a0a14', '5a2030', 'c86a50', 1.7, 2.25, 'ffb090', '10040a', rough=0.9, stroke=0.5)
    for i in range(16):   # horsehair
        a = i * 2.4
        tongue(K, tip, [(0, 0, 0.04), (math.cos(a) * 0.10, math.sin(a) * 0.10, 0.00), (math.cos(a) * 0.125 + 0.03, math.sin(a) * 0.12, -0.12), (math.cos(a) * 0.11 + 0.07, math.sin(a) * 0.10, -0.26 - 0.04 * (i % 3))], 0.018, hair, 0.8, n=14, seg=8)
    W, H, nx, nz = 1.30, 1.02, 88, 66
    holes = [(0.74, 0.30, 0.070), (0.86, 0.66, 0.055), (0.30, 0.86, 0.045), (0.60, 0.80, 0.035)]
    v, f, uv = [], [], []
    for j in range(nz + 1):
        for i in range(nx + 1):
            u, t = i / nx, j / nz
            y = -0.05 - 0.14 * u - 0.085 * u ** 0.6 * math.sin(u * 7.0 + t * 1.8) - 0.03 * u * math.sin(u * 15 + t * 5)
            z = 1.96 - H * t - 0.20 * u ** 1.6 * (0.6 + 0.4 * t) + 0.035 * math.sin(u * 7.0 + 1.0)
            v.append((0.03 + W * u * 0.93, y, z))
    end = lambda t: 1 - 0.10 * abs(math.sin(t * 9 + 0.4)) - 0.16 * abs(math.sin(t * 4.3 + 1.0)) ** 5 - 0.05 * abs(math.sin(t * 31))
    low = lambda u: 1 - 0.09 * abs(math.sin(u * 13)) ** 3 * u - 0.24 * max(0, math.sin(u * 5.2 - 1.9)) ** 7 - 0.03 * abs(math.sin(u * 40)) * u
    for j in range(nz):
        for i in range(nx):
            u, t = (i + 0.5) / nx, (j + 0.5) / nz
            if u > end(t) or t > low(u) or any(math.hypot((u - a) * 1.3, t - b) < r * (1 + 0.35 * math.sin(math.atan2(t - b, u - a) * 5)) for a, b, r in holes):
                continue
            k = j * (nx + 1) + i
            f.append((k, k + nx + 1, k + nx + 2, k + 1))
            uv += [(i / nx, j / nz), (i / nx, (j + 1) / nz), ((i + 1) / nx, (j + 1) / nz), ((i + 1) / nx, j / nz)]
    o = K.mesh(v, f, red, uvs=uv)
    o.data.materials.append(back)
    m = o.modifiers.new('s', 'SOLIDIFY')
    m.thickness, m.material_offset, m.material_offset_rim = 0.012, 1, 1
    for z, l in ((1.96, 0.42), (0.98, 0.30)):   # ties
        band(K, None, [(0.02, -0.03, z), (-0.10, -0.08, z - 0.06), (-0.17, -0.05, z - l * 0.6), (-0.13, -0.09, z - l)], 0.045, red, up=(1, 0, 0), n=30, curl=0.8)
    st = redrock(K, 0.6)
    rubble(K, R, 11, 0.10, 0.26, st, (0.07, 0.13), 0.9)
    grassy(K, R, 60, 0.15, 0.42, 0.28, straws(K, 0.4), 0.015, 0.85)
    sw = K.empty(K.root, (0.36, -0.16, 0.0))   # whoever carried it
    sw.rotation_euler = (0.20, 0.42, 0)
    K.box((0, 0, 0.20), (0.055, 0.014, 0.44), K.mat('bsteel', '8a96a6', rough=0.35, metal=1.0, bump=(10, 0.3)), sw, bevel=0.005, seg=2)
    K.turned([(0, -0.010), (0.062, -0.008), (0.070, 0), (0.062, 0.008), (0, 0.010)], GOLD(K), sw, (0, 0, 0.42), seg=24)
    K.tube([(0, 0, 0.42), (0, 0, 0.62)], 0.022, pole, sw)
    K.ball((0, 0, 0.63), 0.030, GOLD(K), sw, seg=14)


def deadtree(K):
    R = random.Random(23)
    bark = gouache(K, 'dbark', '120a10', '5c4440', 'c4a088', 0.0, 2.6, 'f4dcc0', '080408', rough=0.95, spec=0.1, stroke=0.6, line=0.85, lay=(11.0, 11.0, 1.1))
    pale = gouache(K, 'dpale', '6a4a3a', 'd0a880', 'fff0d0', 0.2, 2.4, 'ffffff', '2a1614', rough=0.8, stroke=0.5, lay=(20.0, 20.0, 1.4))
    B, tips = [], []

    def grow(p, d, l, r, n):
        q = p
        for i in range(4):
            d = (d + Vector((R.gauss(0, 0.26), R.gauss(0, 0.18), R.uniform(-0.10, 0.20)))).normalized()
            e = q + d * l / 4
            r1 = r * (0.86 if n else 0.62)
            B.append(limb(tuple(q), tuple(e), r, r1))
            if n and i in (1, 3):
                s = Vector((R.choice((-1, 1)) * R.uniform(0.6, 1.1), R.uniform(-0.6, 0.5), R.uniform(-0.05, 0.55)))
                grow(e, (d * 0.55 + s).normalized(), l * R.uniform(0.55, 0.72), r1 * 0.66, n - 1)
            q, r = e, r1
        tips.append((q, d, r))
    trunk = [(0.02, 0, -0.05), (-0.10, 0.02, 0.50), (0.08, 0.02, 1.00), (-0.02, 0.04, 1.50), (0.06, 0.05, 1.80)]
    S = [spline(trunk, i / 14) for i in range(15)]
    B += [limb(tuple(a), tuple(b), 0.29 - 0.0125 * i, 0.29 - 0.0125 * (i + 1)) for i, (a, b) in enumerate(zip(S, S[1:]))]
    for i in range(7):   # roots that have pulled out of the ground looking for water
        a = i * 0.9 + 0.35
        p, q = Vector((math.cos(a) * 0.16, math.sin(a) * 0.16, 0.36)), Vector((math.cos(a) * 0.44, math.sin(a) * 0.40, 0.20))
        e = Vector((math.cos(a + 0.35) * 0.78, math.sin(a + 0.35) * 0.66, -0.06))
        B += [limb(tuple(p), tuple(q), 0.135, 0.085), limb(tuple(q), tuple(e), 0.085, 0.030)]
    for d, h, l, r in (((-0.95, -0.15, 0.55), 1.38, 1.15, 0.125), ((0.95, -0.05, 0.75), 1.62, 1.15, 0.120), ((0.10, 0.25, 1.0), 1.75, 1.15, 0.125), ((-0.45, 0.35, 0.95), 1.70, 0.95, 0.095), ((0.65, -0.55, 0.35), 1.12, 0.60, 0.070)):
        grow(spline(trunk, h / 1.85), Vector(d).normalized(), l, r, 2 if r > 0.09 else 1)
    twist = [limb(tuple(spline(trunk, t) + Vector((math.cos(t * 5 + q) * (0.27 - 0.17 * t), math.sin(t * 5 + q) * (0.27 - 0.17 * t), 0))), tuple(spline(trunk, t + 0.1) + Vector((math.cos((t + 0.1) * 5 + q) * (0.27 - 0.17 * (t + 0.1)), math.sin((t + 0.1) * 5 + q) * (0.27 - 0.17 * (t + 0.1)), 0))), 0.042, 0.042) for q in (0, 1.57, 3.14, 4.71) for t in [i / 10 for i in range(9)]]
    big = [b for b in B + twist]
    hole = egg((-0.03, -0.27, 0.86), (0.105, 0.15, 0.185), (0, 0.15, 0))
    low = [b for b in big if b[1][2] < 1.9 and abs(b[1][0]) < 0.62]
    high = [b for b in big if not (b[1][2] < 1.9 and abs(b[1][0]) < 0.62)]
    carve(K, None, low, bark, melt=0.05, step=0.018, minus=[hole])
    for i in range(0, len(high), 8):
        carve(K, None, high[i:i + 8], bark, melt=0.02, step=0.013)
    for p, d, r in tips:   # claws
        for _ in range(3):
            e = (d + Vector((R.gauss(0, 0.55), R.gauss(0, 0.45), R.uniform(-0.35, 0.35)))).normalized()
            tongue(K, None, [tuple(p - d * 0.03), tuple(p + e * 0.13), tuple(p + (e + d * 0.4).normalized() * 0.30)], r * 0.95, bark, 0.9, n=12, seg=8, belly=0.1)
    K.ball((-0.03, -0.10, 0.87), 0.12, K.mat('hollow', '100608', rough=1.0), None, (1, 0.8, 1.5), seg=20)
    ink = gouache(K, 'crow', '05060c', '1c2236', '4a5a80', 0.6, 2.8, '9ab4e0', '020306', rough=0.5, spec=0.5, stroke=0.6)
    owl = K.mat('owl', 'ffb030', rough=0.5, glow=1.8)
    for s in (-1, 1):
        K.ball((-0.03 + s * 0.048, -0.215, 0.885), 0.034, owl, None, (1, 0.6, 1.15), seg=16)
        K.ball((-0.03 + s * 0.048, -0.236, 0.885), 0.012, K.mat('eyei', '14101c', rough=0.8), None, (0.7, 0.6, 1.5), seg=10)
    tops = sorted(tips, key=lambda t: t[0].z - abs(t[0].x) * 0.2)
    for (p, d, r), s, z in ((tops[-1], 1, 1.25), (min(tips, key=lambda t: t[0].x), -1, 1.1)):   # and two who are waiting
        g = K.empty(K.root, tuple(p + Vector((0, -0.02, 0.10))))
        g.scale, g.rotation_euler = (z,) * 3, (0, 0, -0.5 * s)
        carve(K, g, [egg((0, 0, 0.03), (0.060, 0.115, 0.070), (0.35, 0, 0)), egg((0, -0.095, 0.105), (0.046, 0.052, 0.046))], ink, melt=0.03, step=0.006)
        tongue(K, g, [(0, -0.13, 0.105), (0, -0.175, 0.105), (0, -0.215, 0.080)], 0.020, K.mat('beak', '3a3230', rough=0.5), 0.8, n=10, seg=8)
        for q in (-1, 0, 1):
            tongue(K, g, [(q * 0.02, 0.07, 0.03), (q * 0.035, 0.16, -0.01), (q * 0.05, 0.27, -0.035)], 0.026, ink, 0.3, n=10, seg=8)
        for q in (-1, 1):
            tongue(K, g, [(q * 0.045, -0.06, 0.055), (q * 0.075, 0.05, 0.035), (q * 0.045, 0.19, -0.02)], 0.045, ink, 0.35, n=14, seg=10)
            K.ball((q * 0.036, -0.120, 0.120), 0.0085, owl, g, seg=8)
    rope = ropes(K)   # it was somebody's guardian once
    for q in range(3):
        K.turned([(0.215, -0.026), (0.262, 0), (0.215, 0.026)], rope, None, tuple(spline(trunk, 0.30) + Vector((0, 0, 0.045 * q))), seg=44)
    cols = [gouache(K, 'rag%d' % i, a, b, c, 0.0, 0.8, d, '10060a', rough=0.95, stroke=0.5) for i, (a, b, c, d) in enumerate((('3a0c14', '9a3a34', 'd88a6a', 'ffd0a8'), ('0c1c3c', '3a5a8c', '8cacc8', 'd8ecff'), ('5a3a14', 'b88a3c', 'ecc880', 'fff0c0'), ('4a4048', 'b0a49c', 'f0e8d8', 'ffffff')))]
    for i in range(6):
        a = -math.pi / 2 + (i - 2.5) * 0.52 + 0.1 * math.sin(i * 2)
        c = spline(trunk, 0.30)
        x, y, l = c.x + math.cos(a) * 0.262, c.y + math.sin(a) * 0.262, R.uniform(0.24, 0.40)
        band(K, None, [(x, y, c.z + 0.02), (x + math.cos(a) * 0.05, y + math.sin(a) * 0.05, c.z - l * 0.4), (x + math.cos(a) * 0.05 + 0.03, y + math.sin(a) * 0.07, c.z - l)], 0.055, cols[i % 4], up=(-math.sin(a), math.cos(a), 0), n=24, curl=R.uniform(-0.6, 0.6))
    rubble(K, R, 9, 0.55, 0.85, redrock(K, 0.5), (0.05, 0.11), 0.8)
    grassy(K, R, 80, 0.45, 0.90, 0.24, straws(K, 0.36), 0.015, 0.8)


def beaconfire(K):
    R, met, st = random.Random(5), iron(K, 1.2), redrock(K, 0.5)
    hot = gouache(K, 'hotiron', '0a0a10', '2a2430', 'c8481a', 0.62, 1.10, 'ff9a40', '040308', rough=0.55, spec=0.4, stroke=0.4, line=0.8)
    log = gouache(K, 'char', '0a0608', '2c1a18', '7a4a34', 0.6, 1.2, 'ffa050', '040204', rough=0.95, stroke=0.6)
    out, mid = flare(K, 'fireout', 'ffc020', 'ff7a08', 'f04004', 0.90, 1.70, 1.25, 'e85a04', strand=0.40), flare(K, 'firein', 'fff2a0', 'ffcc30', 'ff8a10', 0.90, 1.55, 1.55, 'ffa818', strand=0.35)
    for i in range(3):   # three bowed legs that end in beasts' feet
        a = i * T / 3 - math.pi / 2
        c, d = math.cos(a), math.sin(a)
        p = [(c * 0.20, d * 0.20, 0.70), (c * 0.28, d * 0.28, 0.48), (c * 0.19, d * 0.19, 0.26), (c * 0.33, d * 0.33, 0.04)]
        S = [spline(p, q / 10) for q in range(11)]
        carve(K, None, [limb(tuple(u), tuple(w), 0.046 - 0.0012 * q, 0.046 - 0.0012 * q) for q, (u, w) in enumerate(zip(S, S[1:]))] + [egg((c * 0.35, d * 0.35, 0.045), (0.075, 0.060, 0.050), (0, 0, a))], met, melt=0.02, step=0.008)
        for q in (-1, 0, 1):
            e = a + q * 0.30
            tongue(K, None, [(c * 0.36 + math.cos(e) * 0.02, d * 0.36 + math.sin(e) * 0.02, 0.05), (c * 0.36 + math.cos(e) * 0.07, d * 0.36 + math.sin(e) * 0.07, 0.055), (c * 0.36 + math.cos(e) * 0.105, d * 0.36 + math.sin(e) * 0.105, 0.012)], 0.022, met, 0.9, n=10, seg=8)
        swirl(K, None, (c * 0.315, d * 0.315, 0.52), (c, d, 0), 0.070, 0.012, GOLD(K), 1, 1.4)
    K.turned([(0.150, 0.235), (0.185, 0.25), (0.185, 0.275), (0.150, 0.29)], met, seg=40)
    K.turned([(0, 0.60), (0.16, 0.61), (0.27, 0.68), (0.335, 0.80), (0.350, 0.90), (0.380, 0.92), (0.380, 0.955), (0.335, 0.96), (0.300, 0.90), (0.24, 0.80), (0, 0.76)], hot, seg=72)
    for i in range(12):
        a = (i + 0.5) / 12 * T
        K.ball((math.cos(a) * 0.372, math.sin(a) * 0.372, 0.938), 0.021, GOLD(K), seg=12)
    for i in range(3):   # a face on each side of the bowl
        a = i * T / 3 - math.pi / 2 + T / 6
        c, d = math.cos(a), math.sin(a)
        K.turned([(0.042, -0.012), (0.060, 0), (0.042, 0.012), (0.030, 0), (0.042, -0.012)], GOLD(K), None, (c * 0.345, d * 0.345, 0.735), seg=22).rotation_euler = (1.45, 0, a + math.pi / 2)
        K.ball((c * 0.325, d * 0.325, 0.790), 0.040, met, None, (1, 1, 0.8), seg=16)
    for i in range(9):
        a = i * 2.4
        x, y = math.cos(a) * 0.17, math.sin(a) * 0.17
        carve(K, None, [limb((x, y, 0.80), (-x * 0.5 + 0.03, -y * 0.5, 1.10 + 0.02 * i), 0.052, 0.044)], log, step=0.012)
    for i in range(16):   # fire
        a, r = i * 2.4, 0.05 + 0.0135 * i
        h = (0.86 - 0.030 * i) * R.uniform(0.85, 1.15)
        x, y = math.cos(a) * r, math.sin(a) * r
        w = 0.085 if i % 2 else -0.07
        tongue(K, None, [(x, y, 0.84), (x * 1.5 + w, y * 1.5, 0.86 + h * 0.35), (x * 0.9 - w * 0.6, y * 0.9, 0.86 + h * 0.70), (x * 0.7 + w * 1.2, y * 0.7 + 0.02, 0.86 + h)], 0.088, mid if i < 5 else out, 0.75, n=26, seg=14, belly=0.3)
    for i in range(9):   # sparks
        a = R.uniform(0, T)
        K.ball((math.cos(a) * R.uniform(0.08, 0.34), math.sin(a) * 0.2, R.uniform(1.25, 1.85)), R.uniform(0.010, 0.019), out, seg=8)
    d = bpy.data.lights.new('fire', 'POINT')
    d.energy, d.color, d.shadow_soft_size = 34, (1.0, 0.45, 0.12), 0.25
    o = bpy.data.objects.new('fire', d)
    K.scene.collection.objects.link(o)
    o.location = (0, -0.45, 1.25)
    rubble(K, R, 9, 0.36, 0.54, st, (0.05, 0.10), 0.85)
    grassy(K, R, 40, 0.40, 0.58, 0.18, straws(K, 0.3), 0.014, 0.85)


def silvergrass(K):
    stems = [gouache(K, 'sg%d' % i, a, b, c, -0.1, 0.95, 'fff4c8', '180a08', rough=0.8, stroke=0.25, line=0) for i, (a, b, c) in enumerate((('4a2412', 'b8803c', 'ecd088'), ('5a2016', 'a85a34', 'e8a868'), ('3c3018', '94863c', 'd8d488')))]
    heads = [gouache(K, 'sp%d' % i, a, b, c, 0.45, 1.05, 'ffffff', '5a3428', rough=0.95, stroke=0.2, line=0, deep=0.3, glow=0.28) for i, (a, b, c) in enumerate((('c09070', 'f4dcc0', 'fffcf4'), ('d0a080', 'fff0dc', 'ffffff'), ('b06a58', 'ecb498', 'fff0e0')))]
    reeds(K, 7, 40, 1.26, 0.42, stems, heads, 0.66, (0.12, 0.0), 0.55)
    R = random.Random(2)
    grassy(K, R, 110, 0.06, 0.48, 0.34, straws(K, 0.4), 0.016, 0.68)
    rubble(K, R, 4, 0.36, 0.48, redrock(K, 0.4), (0.04, 0.08), 0.65, arc=(math.pi, T))


def gatehouse(K):
    R, st = random.Random(31), redrock(K, 1.5, green=0.15)
    wood = wood3(K, 2.4)
    red = gouache(K, 'pillar', '2a0a10', '98342a', 'd8805a', 0.9, 2.4, 'ffc890', '12040a', rough=0.85, stroke=0.6, line=0.7, lay=(20.0, 20.0, 1.6))
    teal, tile, gold = gouache(K, 'dan', '08281e', '1c7a5c', '70c89c', 1.6, 2.6, 'd0ffe0', '03100c', rough=0.8, stroke=0.4), tiles(K, 3.0), GOLD(K)
    dark = K.mat('hollow', '0c0608', rough=1.0)
    W, D, H = 1.72, 0.66, 1.12
    # The wall, coursed, with an arch left in it.
    ar, az = 0.46, 0.46
    inside = lambda x, z, m=0.0: abs(x) < ar + m and (z < az or math.hypot(x, z - az) < ar + m)
    z = 0.0
    for j, h in enumerate((0.27, 0.24, 0.22, 0.21, 0.19)):
        x = -W - 0.05 * R.random() + 0.012 * j
        while x < W - 0.06:
            w = R.uniform(0.25, 0.44)
            w = min(w, W - 0.012 * j - x)
            if w < 0.14:
                break
            c = x + w / 2
            gone = j == 4 and c > 0.95 and R.random() < 0.65 or j == 3 and c > 1.35
            if not gone and inside(c - math.copysign(min(w / 2, abs(c)), c), z + h / 2, 0.13):
                q = ar + 0.185
                a, b = math.sqrt(max(0.0, q * q - max(0.0, z + h / 2 - az) ** 2)) - 0.02, abs(c) + w / 2
                if b - a > 0.05:
                    carve(K, None, [cut(block((math.copysign((a + b) / 2, c), -D + 0.18 + 0.016 * j, z + h / 2), ((b - a), 0.36, h * 0.985), soft=0.02), 20, j + 3)], st, step=0.012)
            elif not gone:
                carve(K, None, [cut(block((c, -D + 0.17 + 0.016 * j + R.uniform(-0.015, 0.015), z + h / 2), (w * 0.985, 0.36, h * 0.985), (0, R.uniform(-0.02, 0.02), 0), soft=0.03), 24, R.randrange(99))], st, step=0.014)
            x += w
        z += h * 0.985
    for i in range(9):   # arch stones, cut like teeth
        a = math.pi * (i + 0.5) / 9
        carve(K, None, [cut(block((math.cos(a) * (ar + 0.085), -D + 0.13, az + math.sin(a) * (ar + 0.085)), (0.21, 0.36, 0.178), (0, -a, 0), soft=0.022, taper=0.0), 22, i)], st, step=0.012)
    for s in (-1, 1):
        for q in range(2):
            carve(K, None, [cut(block((s * (ar + 0.085), -D + 0.13, 0.115 + 0.23 * q), (0.21, 0.36, 0.222), soft=0.024), 22, q + s + 2)], st, step=0.012)
    carve(K, None, [block((-0.18, 0.10, H / 2 - 0.02), (2 * W - 0.52, 2 * D - 0.42, H - 0.04), soft=0.03), cut(block((1.32, 0.12, 0.40), (0.72, 2 * D - 0.50, 0.80), (0, 0.10, 0), soft=0.05), 40, 7)], st, step=0.022, minus=[block((0, -0.35, 0.40), (0.98, 0.70, 0.98), soft=0.05)])
    K.box((0, 0.02, 0.45), (0.98, 0.02, 0.92), dark, bevel=0.0)
    for i in range(8):   # paving on top
        for j in range(3):
            if i > 5 and j < 2 and (i + j) % 3:
                continue
            carve(K, None, [cut(block((-W + 0.22 + i * 0.43, -D + 0.42 + j * 0.42, H - 0.03), (0.42, 0.41, 0.07), (0, 0, R.uniform(-0.03, 0.03)), soft=0.015), 16, i * 3 + j)], st, step=0.016)
    for s in (-1, 1):   # the doors, one off its hinge
        g = K.empty(K.root, (s * 0.43, -D + 0.24, 0.0))
        g.rotation_euler = (0, 0.0 if s < 0 else 0.13, s * -0.72 if s < 0 else 0.42)
        for q in range(4):
            top = az + math.sqrt(max(0.0, ar ** 2 - (0.43 - 0.055 - 0.105 * q) ** 2)) - 0.04
            carve(K, g, [cut(block((-s * (0.055 + 0.105 * q), 0, top / 2), (0.100, 0.055, top), soft=0.010), 18, q)], wood, step=0.010)
        for zz in (0.18, 0.46):
            K.box((-s * 0.21, -0.033, zz), (0.42, 0.018, 0.060), iron(K), g, bevel=0.006)
            for q in range(5):
                K.ball((-s * (0.03 + 0.09 * q), -0.045, zz), 0.017, gold, g, seg=10)
        K.turned([(0.044, -0.010), (0.058, 0), (0.044, 0.010), (0.034, 0), (0.044, -0.010)], gold, g, (-s * 0.36, -0.052, 0.32), seg=22).rotation_euler = (1.5, 0, 0)
    # Upstairs: pillars, a rail, painted beams.
    zf, zb = H, 2.06
    XS = (-1.32, -0.46, 0.44, 1.26)
    for i, x in enumerate(XS):
        for y in (-0.38, 0.42):
            lean, top = (0, zb) if i < 2 else ((0.07, zb - 0.02) if i == 2 else (0.34, zb - 0.32))
            if i == 3 and y < 0:
                g = K.empty(K.root, (x, y, zf))   # snapped
                g.rotation_euler = (0, 0.12, 0)
                jag = lambda p: p if p.z < 0.2 else Vector((p.x, p.y, p.z + 0.08 * math.sin(math.atan2(p.y, p.x) * 3)))
                K.turned([(0, 0), (0.072, 0), (0.068, 0.26), (0.03, 0.27), (0, 0.18)], red, g, seg=40, dent=jag)
                continue
            K.turned([(0, 0), (0.105, 0), (0.100, 0.05), (0.075, 0.06), (0, 0.06)], st, None, (x, y, zf), seg=20)
            K.tube([(x, y, zf + 0.03), (x + lean * 0.5, y, (zf + top) / 2), (x + lean, y, top)], 0.068, red, None, 0.060)
            for q, m in enumerate((teal, gold, teal)):
                K.turned([(0.058, -0.022), (0.070, -0.018), (0.070, 0.018), (0.058, 0.022)], m, None, (x + lean * 0.9, y, top - 0.10 - 0.05 * q), seg=20)
    beam = prints.Sheet(2.2, 0.16, 500)
    for i in range(12):
        x = (i + 0.5) * 2.2 / 12
        beam.blossom(x, 0.08, 0.050, ('f2b03a', 'd8483a', 'f6ead0')[i % 3], '1a1024', 6)
        beam.brush([(x + 0.060, 0.03), (x + 0.092, 0.08), (x + 0.060, 0.13)], 0.012, 'f6ead0', 0.5)
    painted = gouache(K, 'beam', '08281e', '1c7a5c', '70c89c', 1.6, 2.3, 'd0ffe0', '03100c', rough=0.8, stroke=0.4, art=beam)
    band(K, None, [(-1.42, -0.455, 2.00), (-0.6, -0.455, 2.00), (0.2, -0.455, 1.995), (0.62, -0.455, 1.98)], 0.150, painted, up=(0, 0, 1), thick=0.05, n=40)
    for y in (-0.38, 0.42):
        carve(K, None, [cut(block((-0.42, y, 2.005), (2.10, 0.11, 0.13), (0, 0.008, 0), soft=0.012), 18, 3)], teal, step=0.014)
    carve(K, None, [cut(block((0.98, -0.30, 1.50), (1.12, 0.10, 0.12), (0, 0.76, 0.10), soft=0.012), 18, 4)], teal, step=0.013)   # one end has come down
    for x in [-1.36 + 0.225 * i for i in range(10)]:   # brackets
        carve(K, None, [block((x, -0.46, 2.10), (0.075, 0.17, 0.06), soft=0.010), block((x, -0.52, 2.145), (0.060, 0.13, 0.045), soft=0.010)], (red, teal)[int(x * 10) % 2], step=0.010)
    for x0, x1, zz in ((-1.36, -0.50, 0.0), (-0.42, 0.40, 0.0)):   # rail
        for h in (0.12, 0.26):
            K.box(((x0 + x1) / 2, -0.44, zf + h), (x1 - x0, 0.030, 0.030), red, bevel=0.004, seg=1)
        for q in range(7):
            K.box((x0 + (q + 0.5) * (x1 - x0) / 7, -0.44, zf + 0.13), (0.024, 0.024, 0.26), red, bevel=0.003, seg=1)
    # The roof: a ridge, slopes that sag like cloth, and rows of tile until there are no more rows.
    bed = gouache(K, 'tilebed', '06080e', '1a202c', '46505f', 0.0, 3.0, '6a7888', '030408', rough=0.9, spec=0.1, stroke=0.4)
    XR, YE = 1.62, 0.76

    def slope(u, v, side):   # u along the ridge -1..1, v from ridge 0 to eave 1
        up = 0.20 * abs(u) ** 4 * v ** 2
        hip = 0.10 * v * abs(u) ** 3
        x = u * (XR - 0.10 + 0.22 * v) + math.copysign(hip, u)
        return Vector((x, side * (0.03 + YE * v), 3.02 - 0.80 * (1 - max(0.0, 1 - v) ** 1.55) + up + 0.07 * abs(u) ** 3))
    sag = lambda u: 0.0 if u < 0.05 else 0.26 * ((u - 0.05) / 0.5) ** 2
    ends = {}
    N = 33
    for side in (-1, 1):
        for i in range(N):
            u = -1 + 2 * i / (N - 1) * 0.86
            v1 = 1.0 if u < 0.02 else max(0.12, 1.0 - 1.5 * (u - 0.02) + 0.16 * math.sin(i * 2.3)) if side < 0 else max(0.25, 1.05 - 0.9 * max(0, u - 0.15) + 0.12 * math.sin(i * 1.7))
            v1 = min(1.0, v1)
            ends[side, i] = v1
            pts = [slope(u, v1 * q / 7, side) - Vector((0, 0, sag(u))) for q in range(8)]
            K.tube([tuple(p + Vector((0, 0, 0.016))) for p in pts], 0.031, tile)
            if v1 == 1.0:   # a round face on the end of each row
                e = pts[-1] + Vector((0, side * 0.012, 0.018))
                K.turned([(0, -0.012), (0.040, -0.012), (0.044, 0), (0.040, 0.012), (0, 0.012)], tile, None, tuple(e), seg=18).rotation_euler = (1.2, 0, 0)
                K.ball(tuple(e + Vector((0, side * 0.016, 0.004))), 0.015, gold, seg=8)
            for q in range(1, 8):
                p = pts[0].lerp(pts[-1], 0) if q == 0 else slope(u, v1 * q / 7.2, side) - Vector((0, 0, sag(u)))
                K.ball(tuple(p + Vector((0, 0, 0.018))), 0.0405, tile, None, (1, 0.42, 1), seg=12)
        v, f = [], []   # the bed under the tiles
        for i in range(N):
            u = -1 + 2 * i / (N - 1) * 0.86
            for q in range(9):
                v.append(slope(u, ends[side, i] * q / 8, side) - Vector((0, 0, sag(u) - 0.004)))
        for i in range(N - 1):
            for q in range(8):
                f.append((i * 9 + q, i * 9 + q + 1, (i + 1) * 9 + q + 1, (i + 1) * 9 + q))
        K.mesh(v, f, bed).modifiers.new('s', 'SOLIDIFY').thickness = 0.03
        for i in range(17):   # rafters, bare where the roof has gone
            u = -0.96 + 0.114 * i
            if i > 15:
                continue
            a, b = slope(u, 0.05, side) - Vector((0, 0, sag(u) * 0.9 + 0.085)), slope(u, 1.03 if i % 3 else 0.80, side) - Vector((0, 0, sag(u) * 0.9 + 0.085))
            K.tube([tuple(a), tuple(a.lerp(b, 0.5) - Vector((0, 0, 0.12))), tuple(b)], 0.027, wood if u > 0 else teal)
    rid = [slope(-1 + 1.80 * i / 18, 0, 1) - Vector((0, 0.03, sag(-1 + 1.80 * i / 18) - 0.05)) for i in range(19)]
    for i, (a, b) in enumerate(zip(rid, rid[1:])):
        if i != 15:
            carve(K, None, [limb(tuple(a), tuple(b), 0.056, 0.056), limb(tuple(a + Vector((0, 0, 0.055))), tuple(b + Vector((0, 0, 0.055))), 0.040, 0.040)], tile, step=0.012)
    h = K.empty(K.root, tuple(rid[0] + Vector((-0.02, 0, 0.05))))   # the beast that keeps fire away
    carve(K, h, [egg((0, 0, 0.05), (0.075, 0.060, 0.095)), limb((-0.02, 0, 0.12), (-0.09, 0, 0.20), 0.042, 0.028), limb((0.02, 0, 0.12), (0.08, 0, 0.24), 0.034, 0.012)], tile, melt=0.02, step=0.008)
    K.ball((-0.055, -0.045, 0.165), 0.014, K.mat('owl', 'ffb030', rough=0.5, glow=1.6), h, seg=10)
    for i in range(26):   # what came down
        x, y = R.uniform(0.62, 1.62), -D - R.uniform(0.02, 0.36)
        o = K.empty(K.root, (x, y, R.uniform(0.02, 0.08)))
        o.rotation_euler = (R.uniform(-0.4, 0.4), R.uniform(-0.4, 0.4), R.uniform(0, 3))
        K.tube([(-0.075, 0, 0), (0.075, 0, 0)], 0.036, tile, o)
    for a, b in (((0.95, -1.00, 0.04), (1.50, -0.50, 0.95)), ((1.30, -1.02, 0.04), (0.86, -0.56, 1.25))):
        K.tube([a, b], 0.040, red)
    band(K, None, [(-0.88, -0.50, 1.96), (-0.90, -0.54, 1.70), (-0.86, -0.52, 1.48), (-0.90, -0.56, 1.28)], 0.17, gouache(K, 'rag0', '3a0c14', '9a3a34', 'd88a6a', 1.0, 1.9, 'ffd0a8', '10060a', rough=0.95, stroke=0.5), up=(1, 0, 0), n=40, curl=0.3)
    rubble(K, R, 14, 0.9, 1.75, st, (0.06, 0.15), 0.46, arc=(math.pi + 0.25, T - 0.02))
    for x in (-1.5, -1.05, -0.65, 0.7, 1.1, 1.6):
        grassy(K, R, 14, 0.02, 0.16, 0.24, straws(K, 0.36), 0.015, 0.6, K.empty(K.root, (x, -D - 0.10, 0)))


def ribs(K):
    R = random.Random(17)
    bone = gouache(K, 'bone', '5a3426', 'd8b894', 'fff4dc', -0.05, 0.60, 'ffffff', '2a1210', rough=0.75, stroke=0.35, line=0.6, lay=(14.0, 14.0, 3.0))
    pot = gouache(K, 'pot', '2a100c', '94502c', 'd89858', 0.0, 0.5, 'ffd8a0', '140806', rough=0.8, stroke=0.4, lay=(3.0, 3.0, 24.0), line=0.8)
    dark, horn = K.mat('hollow', '100608', rough=1.0), gouache(K, 'cowhorn', 'c89868', '5a3a2c', '1a1012', 0.05, 0.42, '8a6a50', '0a0406', rough=0.6, stroke=0.3)
    sp = [(-0.10 + 0.105 * i, 0.12 + 0.030 * math.sin(i * 0.6), 0.10 + 0.13 * math.sin(i / 8 * math.pi)) for i in range(9)]
    for i, p in enumerate(sp):   # a back, half under the sand
        carve(K, None, [cut(egg(p, (0.058, 0.070, 0.060)), 16, i), limb(p, (p[0] + 0.02, p[1] + 0.05, p[2] + 0.13 - 0.008 * i), 0.024, 0.014)], bone, melt=0.02, step=0.008)
        if 0 < i < 8:
            l = 0.40 * math.sin((i + 0.6) / 9 * math.pi) + 0.05
            for s in (-1, 1):
                x = p[0]
                if s < 0:
                    q = [(x, p[1] - 0.05, p[2]), (x + 0.02, p[1] - l * 0.62, p[2] + 0.16), (x + 0.05, p[1] - l * 1.10, p[2] - 0.02), (x + 0.06, p[1] - l * 0.98, -0.06)]
                else:
                    q = [(x, p[1] + 0.05, p[2]), (x + 0.02, p[1] + l * 0.55, p[2] + 0.18), (x + 0.05, p[1] + l * 0.98, p[2] + 0.04), (x + 0.05, p[1] + l * 0.95, -0.06)]
                if i == 5 and s < 0:
                    q = [q[0], q[1], (q[1][0] + 0.02, q[1][1] - 0.05, q[1][2] - 0.02)]
                tongue(K, None, q, 0.034, bone, 0.65, tip=0.45, n=26, seg=12, belly=0.15)
    h = K.empty(K.root, (-0.42, -0.10, 0.10))
    h.rotation_euler = (-0.42, 0.12, -0.42)
    S = [cut(egg((0, 0.03, 0.06), (0.150, 0.150, 0.110)), 46, 1), limb((0, -0.05, 0.05), (0, -0.300, 0.00), 0.098, 0.070), cut(egg((0, -0.325, -0.005), (0.080, 0.050, 0.048)), 22, 3)] + [limb((s * 0.05, -0.02, 0.120), (s * 0.150, -0.030, 0.100), 0.030, 0.034) for s in (-1, 1)]
    carve(K, h, S, bone, melt=0.03, step=0.0075, minus=[egg((s * 0.108, -0.085, 0.085), (0.046, 0.050, 0.046)) for s in (-1, 1)] + [egg((s * 0.028, -0.345, 0.028), (0.016, 0.040, 0.020), (0.4, 0, s * 0.3)) for s in (-1, 1)])
    for s in (-1, 1):
        K.ball((s * 0.094, -0.070, 0.070), 0.040, dark, h, seg=16)
        tongue(K, h, [(s * 0.115, 0.05, 0.110), (s * 0.290, 0.05, 0.120), (s * 0.370, 0.03, 0.230), (s * 0.330, 0.00, 0.370)], 0.046, horn, 0.95, n=28, seg=14, belly=0.2)
        for q in range(3):
            K.turned([(0.036, -0.010), (0.048, 0), (0.036, 0.010)], bone, h, (s * (0.150 + 0.032 * q), 0.05, 0.112 + 0.002 * q), seg=18).rotation_euler = (0, 1.5, 0)
    K.ball((-0.415, -0.205, 0.190), 0.012, K.mat('owl', 'ffb030', rough=0.5, glow=1.4), seg=10) if False else None
    j = K.empty(K.root, (0.52, -0.26, 0.13))   # the water jar that did not make it
    j.rotation_euler = (0.25, 1.32, -0.55)
    broke = lambda p: p if p.z < 0.16 else Vector((p.x, p.y, p.z + 0.10 * math.sin(math.atan2(p.y, p.x) * 2 + 1) + 0.04 * math.sin(math.atan2(p.y, p.x) * 7)))
    K.turned([(0, -0.22), (0.10, -0.22), (0.165, -0.14), (0.190, -0.02), (0.180, 0.09), (0.150, 0.20), (0.132, 0.20), (0.160, 0.09), (0.168, -0.02), (0.145, -0.12), (0.09, -0.19), (0, -0.19)], pot, j, seg=60, dent=broke)
    for z in (-0.04, 0.02):
        K.turned([(0.180, -0.010), (0.198, 0), (0.180, 0.010)], pot, j, (0, 0, z), seg=50)
    for i, (x, y, a) in enumerate(((0.22, -0.40, 0.4), (0.33, -0.48, 1.9), (0.80, -0.36, 2.7), (0.72, -0.05, 0.9))):   # shards
        o = K.empty(K.root, (x, y, 0.025))
        o.rotation_euler = (0.2, 0.15, a)
        r = 0.18
        v = [(math.sin(q / 8 * 0.9 - 0.45) * r, (w / 3 - 0.5) * 0.12 * (1 + 0.5 * math.sin(q * 2 + i)), (math.cos(q / 8 * 0.9 - 0.45) - 0.9) * r) for w in range(4) for q in range(9)]
        K.mesh(v, [(w * 9 + q, w * 9 + q + 1, w * 9 + q + 10, w * 9 + q + 9) for w in range(3) for q in range(8)], pot, o).modifiers.new('s', 'SOLIDIFY').thickness = 0.02
    n, m = 40, 8   # sand banked against it all
    sand = gouache(K, 'sand', '6a3020', 'a8603c', 'dc9c68', -0.02, 0.12, 'f8c890', '2a100c', rough=1.0, stroke=0.35, line=0, rim=0)
    v = [(math.cos(a / n * T) * 0.86 * q / m * (1 + 0.07 * math.sin(a / n * T * 3 + 1) + 0.04 * math.sin(a / n * T * 7)), 0.02 + math.sin(a / n * T) * 0.50 * q / m * (1 + 0.06 * math.sin(a / n * T * 4)), 0.075 * (1 - (q / m) ** 2) + 0.012 * math.sin(q * 2.4 + a * 0.5) * (1 - q / m) + 0.001) for q in range(m + 1) for a in range(n)]
    K.mesh(v, [(q * n + a, q * n + (a + 1) % n, (q + 1) * n + (a + 1) % n, (q + 1) * n + a) for q in range(m) for a in range(n)], sand)
    rubble(K, R, 8, 0.45, 0.82, redrock(K, 0.4), (0.03, 0.07), 0.6)
    grassy(K, R, 44, 0.55, 0.85, 0.22, straws(K, 0.32), 0.014, 0.6)


# ---- both, and the market too
def pass_(K):   # a red gate with arrows on its back: nothing bad goes through, and it does not close
    R, st = random.Random(41), granite(K, 0.5, 0.22)
    red = gouache(K, 'hong', '3a0a14', 'b8302c', 'f0744c', 0.0, 2.7, 'ffc890', '18040c', rough=0.78, spec=0.2, stroke=0.45, line=0.7, lay=(22.0, 22.0, 1.4))
    blue, gold, met = gouache(K, 'chung', '0a1c4c', '2a60b8', '80c0f4', 2.0, 2.8, 'dcf4ff', '04081c', rough=0.75, stroke=0.4), GOLD(K), iron(K, 2.8)
    cream = gouache(K, 'cream', 'a08a90', 'f4ead8', 'ffffff', 0.0, 2.8, 'ffffff', '2a1c30', rough=0.85)
    X = 1.10
    for s in (-1, 1):
        carve(K, None, [cut(prism((s * X, 0, -0.02), 0.26, 0.20, 0.20, 8, 0.39), 30, 3 + s)], st, step=0.012)
        carve(K, None, [limb((s * X, 0, 0.16), (s * (X - 0.015), 0, 1.4), 0.128, 0.118), limb((s * (X - 0.015), 0, 1.4), (s * (X - 0.02), 0, 2.50), 0.118, 0.100)], red, melt=0.01, step=0.012)
        for z, m in ((0.46, cream), (0.53, blue), (0.60, cream)):
            K.turned([(0.115, -0.028), (0.134, -0.024), (0.134, 0.024), (0.115, 0.028)], m, None, (s * X, 0, z), seg=44)
        for q in range(6):   # painted cloud climbing the post
            swirl(K, None, (s * X + 0.004 * q, -0.122, 0.80 + 0.17 * q), (0.25 * (-1) ** q, -1, 0.1), 0.048, 0.0085, gold, 1 if q % 2 else -1, 1.4)
        K.turned([(0, 0), (0.105, 0), (0.120, 0.03), (0.075, 0.06), (0.095, 0.10), (0.05, 0.16), (0, 0.20)], gold, None, (s * (X - 0.02), 0, 2.50), seg=30)
        for z in (2.02, 2.32):   # iron straps
            K.turned([(0.104, -0.040), (0.120, -0.036), (0.120, 0.036), (0.104, 0.040)], met, None, (s * (X - 0.018), 0, z), seg=40)
    for z in (2.02, 2.32):
        carve(K, None, [limb((-1.40, 0, z), (1.40, 0, z), 0.052)], red, step=0.011)
        for s in (-1, 1):
            K.turned([(0, -0.03), (0.062, -0.028), (0.070, 0), (0.062, 0.028), (0, 0.03)], gold, None, (s * 1.41, 0, z), seg=24).rotation_euler = (0, 1.571, 0)
    for i in range(15):   # the arrows
        x = -0.98 + 0.14 * i
        if abs(x) < 0.23:
            continue
        top = 2.72 + 0.02 * math.sin(i * 2)
        K.tube([(x, 0, 1.92), (x, 0, top - 0.06)], 0.018, red)
        carve(K, None, [cut(block((x, 0, top), (0.055, 0.026, 0.18), soft=0.004, taper=-0.8), 12, 2)], gold, step=0.0055)
        for z in (2.02, 2.32):
            K.ball((x, -0.050, z), 0.017, gold, seg=12)
    c = K.empty(K.root, (0, -0.03, 2.40))   # red and blue, turning
    K.turned([(0.0, 0.05), (0.245, 0.05), (0.275, 0.02), (0.275, -0.02), (0.245, -0.045), (0.232, -0.030)], gold, c, seg=64).rotation_euler = (1.571, 0, 0)
    c.rotation_euler = (-0.62, 0, 0)
    for m, k in ((red, 1), (blue, -1)):
        half = [(math.cos(a) * 0.232, math.sin(a) * 0.232) for a in [math.pi * i / 36 for i in range(37)]]
        dip = [(-0.116 + 0.116 * math.cos(a), 0.116 * math.sin(a)) for a in [math.pi - math.pi * i / 18 for i in range(19)]] + [(0.116 + 0.116 * math.cos(a), -0.116 * math.sin(a)) for a in [math.pi - math.pi * i / 18 for i in range(1, 19)]]
        P = [(x * k, y * k) for x, y in half + dip[1:-1]]
        v = [(x, -0.055, z) for x, z in P] + [(x, 0.0, z) for x, z in P]
        q = len(P)
        K.mesh(v, [tuple(range(q))[::-1], tuple(range(q, 2 * q))] + [(i, (i + 1) % q, (i + 1) % q + q, i + q) for i in range(q)], m, c, smooth=False)
    for dx, h in ((0, 0.40), (-0.12, 0.30), (0.12, 0.30)):   # three tongues of flame above it
        tongue(K, c, [(dx * 0.7, 0, 0.24), (dx * 1.5 + 0.02, 0, 0.24 + h * 0.4), (dx * 1.2 - 0.02, 0, 0.24 + h * 0.7), (dx * 1.35, 0, 0.24 + h)], 0.056, red if dx else gold, 0.5, n=22, seg=14)
    glow = flare(K, 'silk', 'fff0b8', 'ffc85a', 'ff9a3a', 1.42, 1.84, 1.35, 'ffb050', strand=0.05)
    ink = K.mat('eyei', '14101c', rough=0.8)
    for s in (-1, 1):   # a lamp on each side for whoever comes after
        K.tube([(s * 1.36, -0.01, 2.0), (s * 1.36, -0.03, 1.84)], 0.007, ink)
        l = K.empty(K.root, (s * 1.36, -0.03, 1.64))
        K.turned([(0.070, 0.15), (0.128, 0.10), (0.146, 0.0), (0.128, -0.10), (0.070, -0.15)], glow, l, seg=32)
        for z in (0.155, -0.155):
            K.turned([(0, z - 0.014), (0.078, z - 0.014), (0.078, z + 0.014), (0, z + 0.014)], ink, l, seg=24)
        for a in range(10):
            p, q = math.cos(a / 10 * T), math.sin(a / 10 * T)
            K.tube([(p * w, q * w, h) for w, h in ((0.071, 0.15), (0.131, 0.10), (0.149, 0.0), (0.131, -0.10), (0.071, -0.15))], 0.0045, ink, l)
        for i in range(7):
            a = i * 0.9
            tongue(K, l, [(0, 0, -0.16), (math.cos(a) * 0.02, math.sin(a) * 0.02, -0.24), (math.cos(a) * 0.035, math.sin(a) * 0.03, -0.35)], 0.012, blue, 0.9, tip=0.5, n=10, seg=8)
        rubble(K, R, 5, 0.24, 0.32, st, (0.04, 0.07), 0.9, K.empty(K.root, (s * X, 0, 0)))
        grassy(K, R, 30, 0.20, 0.34, 0.20, greens(K, 0.3), 0.014, 0.9, K.empty(K.root, (s * X, 0, 0)))


def toadback():
    s, W, D = prints.face(1.0, -0.6, 0.7, 700), 'f0dca0', '101a10'
    P = lambda *a, **k: prints.pair(s, *a, **k)
    P('brush', [(0.06, 0.075), (0.14, 0.10), (0.24, 0.07), (0.33, 0.00)], 0.012, W, 0.4)
    for q in range(3):
        P('brush', [(0.10 + 0.05 * q, -0.17 - 0.02 * q), (0.12 + 0.055 * q, -0.24 - 0.02 * q), (0.12 + 0.05 * q, -0.32 - 0.02 * q)], 0.014, W, 0.4)
    P('curl', (0.30, -0.11), 0.050, 1, 0.0085, W, 1.3, math.pi / 2)
    return s


def toad(K):   # he has been sitting here longer than the village has
    K.root.rotation_euler = (0, 0, 0.16)
    R = random.Random(13)
    skin = moss(gouache(K, 'toad', '0c1a18', '4a5a2c', 'b8a04c', 0.0, 0.80, 'f0dc90', '060c0c', rough=0.72, spec=0.25, stroke=0.30, line=0.7, art=toadback(), back=-0.05), '2c5a48', 0.42, 3.5, 0.22)
    belly = gouache(K, 'toadb', '5a4426', 'd0ae6c', 'fff0c0', 0.0, 0.6, 'fff8dc', '1c1410', rough=0.75, stroke=0.25)
    ink, gold = K.mat('eyei', '14101c', rough=0.8), GOLD(K)
    B = [cut(egg((0, 0.13, 0.25), (0.385, 0.370, 0.255)), 120, 1), cut(egg((0, -0.15, 0.46), (0.315, 0.250, 0.170)), 110, 2), limb((-0.21, -0.30, 0.44), (0.21, -0.30, 0.44), 0.095)]
    for s in (-1, 1):
        B += [egg((s * 0.180, -0.140, 0.590), (0.108, 0.108, 0.100)), limb((s * 0.14, 0.02, 0.565), (s * 0.23, 0.30, 0.445), 0.050, 0.060), egg((s * 0.345, 0.12, 0.17), (0.165, 0.245, 0.170), (0, 0, s * 0.25))]
    carve(K, None, B, skin, melt=0.05, step=0.010, minus=[limb((-0.27 + 0.06 * i, -0.402 + 0.55 * (-0.27 + 0.06 * i) ** 2, 0.432 - 0.35 * (-0.27 + 0.06 * i) ** 2), (-0.21 + 0.06 * i, -0.402 + 0.55 * (-0.21 + 0.06 * i) ** 2, 0.432 - 0.35 * (-0.21 + 0.06 * i) ** 2), 0.014) for i in range(9)] + [egg((s * 0.190, -0.225, 0.625), (0.082, 0.078, 0.076)) for s in (-1, 1)] + [egg((s * 0.045, -0.395, 0.510), (0.014, 0.02, 0.011)) for s in (-1, 1)])
    carve(K, None, [egg((0, -0.215, 0.29), (0.235, 0.165, 0.165))], belly, step=0.010)
    for s in (-1, 1):
        e = K.empty(K.root, (s * 0.188, -0.190, 0.618))
        e.rotation_euler = (-0.52, 0, 0)
        gaze(K, e, (0, 0, 0), 0.082, s, skin, 'ffb020', '8a3a04', 'ffe8a8', -0.62, (s * -0.10, 0.0), 0.30, 0.10, 0.22, 1.35, (1.10, 0.70, 0.96))
        carve(K, None, [limb((s * 0.27, -0.12, 0.33), (s * 0.40, -0.27, 0.20), 0.092, 0.074), limb((s * 0.40, -0.27, 0.20), (s * 0.285, -0.41, 0.055), 0.074, 0.056)] + [limb((s * 0.285, -0.41, 0.050), (s * 0.285 + math.sin(a) * 0.135, -0.41 - math.cos(a) * 0.125, 0.028), 0.036, 0.021) for a in (-0.9, -0.3, 0.3, 0.9)] + [egg((s * 0.285 + math.sin(a) * 0.140, -0.41 - math.cos(a) * 0.130, 0.028), 0.029) for a in (-0.9, -0.3, 0.3, 0.9)], skin, melt=0.018, step=0.008)
        carve(K, None, [limb((s * 0.42, 0.16, 0.10), (s * 0.43, -0.13, 0.045), 0.070, 0.046)] + [limb((s * 0.43, -0.10, 0.040), (s * 0.43 + math.sin(a) * 0.16, -0.12 - math.cos(a) * 0.15, 0.024), 0.030, 0.018) for a in (-0.5, 0.1, 0.7)], skin, melt=0.018, step=0.009)
    for i in range(64):   # warts, the big ones gilded by people who asked him for something
        a, b = R.uniform(-1.5, 1.5), R.uniform(-0.55, 1.25)
        n = Vector((math.sin(a) * math.cos(b * 0.8), math.sin(b), math.cos(a) * math.cos(b * 0.8)))
        p = Vector((0, 0.13, 0.27)) + Vector((n.x * 0.385, n.y * 0.36, max(0.02, n.z) * 0.265))
        r = R.uniform(0.014, 0.036)
        if p.y < -0.10 or p.z < 0.10:
            continue
        K.ball(tuple(p), r, gold if r > 0.0295 else skin, None, (1, 1, 0.75), seg=14)
    rope = ropes(K)
    ring = [(math.sin(a) * 0.330, -0.06 - math.cos(a) * 0.300, 0.350 - 0.090 * math.cos(a)) for a in [(i / 20 - 0.5) * 3.6 for i in range(21)]]
    for q in (0, 0.030):
        K.tube([(x, y, z - q) for x, y, z in ring], 0.020, rope)
    o = K.empty(K.root, (0, -0.395, 0.205))
    o.rotation_euler = (1.32, 0, 0)
    K.turned([(0.024, -0.013), (0.092, -0.013), (0.106, -0.005), (0.106, 0.005), (0.092, 0.013), (0.024, 0.013), (0.024, -0.013)], gold, o, seg=44)
    for a in range(4):
        K.box((math.cos(a * 1.571) * 0.056, math.sin(a * 1.571) * 0.056, 0.014), (0.026, 0.026, 0.008), ink, o, (0, 0, a * 1.571), bevel=0.003, seg=1)
    # The plate. It is empty.
    wood = timber(K, 'plate', '2a1410', '8a4e2c', 'd89a5c', 0.2, (4.0, 4.0, 30.0))
    pl = K.empty(K.root, (0.02, -0.70, 0.0))
    K.turned([(0, 0.03), (0.09, 0.03), (0.10, 0.0), (0.13, 0.0), (0.12, 0.045), (0.215, 0.075), (0.225, 0.095), (0.205, 0.098), (0.12, 0.070), (0, 0.066)], wood, pl, seg=52)
    K.turned([(0.200, 0.0985), (0.226, 0.0975)], gold, pl, seg=52)
    crumb = K.mat('crumb', 'e0b060', rough=0.95)
    for i in range(13):
        a, r = i * 2.4, 0.03 + 0.010 * i
        K.ball((math.cos(a) * r, math.sin(a) * r, 0.076), 0.009 + 0.004 * (i % 3), crumb, pl, lump=0.5, seed=i, seg=8)
    grassy(K, R, 70, 0.44, 0.60, 0.20, greens(K, 0.28), 0.014, 0.9, None, (0.0, math.pi))
    rubble(K, R, 5, 0.50, 0.62, granite(K, 0.4), (0.04, 0.07), 0.9, None, (-0.3, math.pi + 0.3))


def pleaface():
    s = prints.face(0.42, -0.2, 0.22, 1300)
    P = lambda *a, **k: prints.pair(s, *a, **k)
    P('brush', [(0.024, 0.066), (0.055, 0.082), (0.100, 0.062)], 0.0085, '1c1220', 0.45)
    P('disc', (0.088, -0.040), 0.024, 'e88a70')
    s.brush([(s.w / 2 - 0.030, -0.078 - s.foot), (s.w / 2, -0.070 - s.foot), (s.w / 2 + 0.030, -0.078 - s.foot)], 0.0085, '7a2a28', 0.5)
    return s


def captive(K):
    R = random.Random(19)
    K.root.rotation_euler = (0, 0, 0.22)
    wood, dark, rope, met = timber(K, 'cage', '1a0e0c', '7a5030', 'd0a068', 1.1), timber(K, 'cage2', '120a0a', '54362a', 'a07850', 1.1), ropes(K), iron(K, 1.0)
    skin = gouache(K, 'pskin', 'a05a48', 'f0b890', 'ffe8cc', 0.15, 0.85, 'fff4e0', '3a1420', rough=0.65, stroke=0.12, line=0.3)
    mug = gouache(K, 'pmug', 'a05a48', 'f0b890', 'ffe8cc', 0.30, 0.85, 'fff4e0', '3a1420', rough=0.65, stroke=0.10, line=0.3, art=pleaface(), back=0.0)
    white = gouache(K, 'pwhite', '6a7098', 'dcdce4', 'ffffff', 0.05, 0.62, 'ffffff', '20244a', rough=0.85, stroke=0.25)
    blue = gouache(K, 'pblu', '0c2048', '2c5c9c', '80b4e4', 0.05, 0.5, 'd0ecff', '060c20', rough=0.85, stroke=0.3)
    ink = gouache(K, 'phair', '08060e', '241a2c', '5a4660', 0.4, 0.95, '9a80a0', '020104', rough=0.5, stroke=0.5)
    W = 0.50
    for i in range(7):   # floor
        carve(K, None, [cut(limb((-0.56, -0.46 + 0.153 * i, 0.055), (0.56, -0.46 + 0.153 * i, 0.055), 0.066), 30, i)], (wood, dark)[i % 2], step=0.013)
    g = K.empty(K.root, (0, 0.02, 0.11))   # kneeling, both hands on the bars, looking for you
    cloth(K, g, [((0, 0.06, 0.24), 0.110, 0.100, 0.01), ((0, 0.05, 0.13), 0.185, 0.180, 0.05), ((0, 0.02, 0.02), 0.270, 0.260, 0.09)], blue, 8, 3, 0.015)
    cloth(K, g, [((0, 0.05, 0.415), 0.060, 0.055, 0.01), ((0, 0.05, 0.365), 0.130, 0.095, 0.02), ((0, 0.05, 0.265), 0.125, 0.110, 0.03), ((0, 0.05, 0.185), 0.160, 0.145, 0.06)], white, 6, 5, 0.014)
    for s in (-1, 1):   # collar
        band(K, g, [(s * 0.050, 0.02, 0.420), (s * 0.030, -0.055, 0.365), (s * -0.045, -0.078, 0.280)], 0.030, blue, up=(1, 0, 0.5), n=20)
        cloth(K, g, [((s * 0.120, 0.04, 0.370), 0.055, 0.055, 0.01), ((s * 0.180, -0.10, 0.340), 0.068, 0.064, 0.05), ((s * 0.170, -0.25, 0.370), 0.072, 0.066, 0.08)], white, 5, 7 + s, 0.012)
        carve(K, g, [limb((s * 0.170, -0.22, 0.370), (s * 0.167, -0.39, 0.395), 0.026, 0.024)], skin, step=0.006)
        grip(K, g, (s * 0.167, -0.445, 0.400), skin, s, 0.62)
    h = face_up(K, g, (0, -0.02, 0.555), 0.42)
    carve(K, h, [cut(egg((0, 0.01, 0.01), (0.132, 0.128, 0.142)), 150, 1), egg((0, -0.02, -0.075), (0.080, 0.085, 0.060)), limb((0, -0.128, 0.020), (0, -0.142, -0.018), 0.014, 0.020)] + [egg((s * 0.134, 0.02, -0.005), (0.020, 0.030, 0.036)) for s in (-1, 1)], mug, melt=0.03, step=0.006, minus=[egg((s * 0.056, -0.128, 0.022), (0.036, 0.026, 0.030)) for s in (-1, 1)] + [egg((0, -0.118, -0.076), (0.022, 0.025, 0.011))])
    for s in (-1, 1):
        gaze(K, h, (s * 0.055, -0.100, 0.022), 0.034, s, mug, '4a2c1c', '1c0c08', 'fff8f0', 0.0, (s * -0.05, 0.12), 0.12, -0.25, 0.22, 0.55, (1.05, 0.6, 0.98), 1.10)
    for i in range(24):   # hair combed up into a knot
        a = i / 24 * T
        c, d = math.cos(a), math.sin(a)
        if d < -0.35:
            b = Vector((c * 0.120, 0.01 + d * 0.120, 0.082))
        else:
            b = Vector((c * 0.134, 0.015 + d * 0.128, 0.02 - 0.05 * max(0, d)))
        tongue(K, h, [tuple(b), tuple(b * 0.98 + Vector((0, 0, 0.09))), (c * 0.030, 0.025 + d * 0.030, 0.172)], 0.029, ink, 0.55, n=14, seg=8, tip=0.3)
    K.ball((0, 0.025, 0.195), 0.046, ink, h, (1, 1, 1.15), seg=20)
    K.turned([(0.030, -0.010), (0.046, 0), (0.030, 0.010)], blue, h, (0, 0.025, 0.165), seg=20)
    for i, (x, y) in enumerate([(x, y) for x in (-W, W) for y in (-W, W)]):   # corner posts, sharpened
        carve(K, None, [cut(limb((x, y, 0.0), (x * 0.97, y * 0.97, 0.92), 0.062, 0.054), 26, i), cut(block((x * 0.97, y * 0.97, 1.02), (0.10, 0.10, 0.22), soft=0.005, taper=-0.85), 10, i + 2)], wood, melt=0.01, step=0.010)
    bars = [(x, -W, i) for i, x in enumerate((-0.335, -0.167, 0.167, 0.335))] + [(-W, y, i + 5) for i, y in enumerate((-0.25, 0.0, 0.25))] + [(W, y, i + 8) for i, y in enumerate((-0.25, 0.0, 0.25))] + [(x, W, i + 11) for i, x in enumerate((-0.33, -0.11, 0.11, 0.33))]
    for x, y, i in bars:
        t = R.uniform(-0.02, 0.02)
        carve(K, None, [cut(limb((x, y, 0.05), (x * 0.985 + t, y * 0.985, 0.90 + R.uniform(-0.02, 0.05)), 0.030, 0.027), 18, i)], (dark, wood)[i % 2], step=0.008)
    for z in (0.17, 0.84):
        for a, b in (((-0.60, -W - 0.045, z), (0.60, -W - 0.045, z + 0.01)), ((-0.60, W + 0.045, z), (0.60, W + 0.045, z)), ((-W - 0.045, -0.60, z + 0.04), (-W - 0.045, 0.60, z + 0.04)), ((W + 0.045, -0.60, z + 0.04), (W + 0.045, 0.60, z + 0.03))):
            carve(K, None, [cut(limb(a, b, 0.040, 0.034), 26, int(z * 10))], wood, step=0.010)
        for x in (-W, W):
            for y in (-W, W):   # lashings
                for q in range(3):
                    K.turned([(0.066, -0.013), (0.088, 0), (0.066, 0.013)], rope, None, (x, y + math.copysign(0.018, y), z - 0.015 + 0.026 * q), seg=20)
                tongue(K, None, [(x, y - 0.07, z), (x + 0.05, y - 0.11, z - 0.05), (x + 0.03, y - 0.10, z - 0.13)], 0.012, rope, 0.8, tip=0.5, n=10, seg=8)
    for y in (0.24, 0.44):   # hardly a roof
        carve(K, None, [cut(limb((-0.56, y, 0.93), (0.56, y - 0.04, 0.93), 0.034), 22, int(y * 10))], dark, step=0.010)
    lk = K.empty(K.root, (0.0, -W - 0.105, 0.300))   # a lock in the shape of a fish, as locks are
    carve(K, lk, [egg((0, 0, 0), (0.100, 0.034, 0.048)), limb((0.08, 0, 0), (0.135, 0, 0.035), 0.022, 0.012), limb((0.08, 0, 0), (0.135, 0, -0.035), 0.022, 0.012)], GOLD(K), melt=0.02, step=0.006)
    K.tube([(-0.055, 0, 0.03), (-0.055, 0.02, 0.095), (0.055, 0.02, 0.095), (0.055, 0, 0.03)], 0.012, met, lk)
    K.ball((-0.062, -0.030, 0.010), 0.011, K.mat('eyei', '14101c', rough=0.8), lk, seg=10)
    for q in range(-7, 8):   # chain
        o = K.turned([(0.020, -0.007), (0.031, 0), (0.020, 0.007), (0.013, 0), (0.020, -0.007)], met, None, (q * 0.044, -W - 0.088, 0.425 - 0.030 * math.cos(q * 0.2)), seg=16)
        o.rotation_euler = (1.571 if q % 2 else 0.3, 0, 0)
    grassy(K, R, 70, 0.60, 0.74, 0.20, straws(K, 0.3), 0.014, 0.9)


def foxbead(K):
    R = random.Random(27)
    pearl = flare(K, 'bead', 'c8fff8', '7ae4ff', '4a9cff', 0.14, 0.46, 1.6, 'e8ffff', strand=0.45)
    fire = flare(K, 'foxfire', 'e0fff8', '5ad8f8', '2a6cf0', 0.02, 0.62, 1.5, '58c0ff', strand=0.35)
    fur = gouache(K, 'foxfur', '7a86b8', 'e4e8f4', 'ffffff', 0.0, 0.26, 'ffffff', '2a3060', rough=0.95, stroke=0.25, line=0)
    K.ball((0, 0, 0.285), 0.150, pearl, seg=52)
    K.ball((0, 0, 0.285), 0.166, K.mat('glassy', 'c8f4ff', rough=0.05, glass=1.0, ior=1.12), seg=52)
    K.ball((-0.055, -0.105, 0.375), 0.022, K.mat('spark', 'ffffff', rough=0.4, glow=3.0), None, (1.2, 0.5, 1), seg=14)
    for i in range(54):   # she lay down here a while ago
        a, r = i * 2.4, 0.09 + 0.0036 * i
        x, y, b = math.cos(a) * r, math.sin(a) * r * 0.85, a + 1.15
        l = R.uniform(0.10, 0.19)
        tongue(K, None, [(x, y, 0.02), (x + math.cos(b) * l * 0.5, y + math.sin(b) * l * 0.42, 0.115), (x + math.cos(b) * l, y + math.sin(b) * l * 0.85, 0.075 + 0.05 * (i % 2))], 0.030, fur, 0.6, n=12, seg=8, belly=0.35)
    for i in range(7):   # it burns, and nothing catches
        a = i / 7 * T + 0.3
        c, d, h = math.cos(a), math.sin(a) * 0.85, R.uniform(0.17, 0.30)
        tongue(K, None, [(c * 0.215, d * 0.215, 0.09), (c * 0.275 + 0.05 * d, d * 0.275, 0.12 + h * 0.4), (c * 0.215 - 0.03 * d, d * 0.215, 0.14 + h * 0.75), (c * 0.250, d * 0.250, 0.14 + h)], 0.030, fire, 0.6, n=20, seg=12, belly=0.3)
    grassy(K, R, 150, 0.24, 0.42, 0.40, greens(K, 0.40), 0.018, 0.85)
    grassy(K, R, 50, 0.27, 0.40, 0.22, greens(K, 0.40), 0.018, 0.85, None, (math.pi + 0.3, T - 0.3))
    for s, t in ((-0.30, 1), (0.31, 2)):   # small white flowers that only open for this
        K.tube([(s, -0.26, 0), (s * 1.08, -0.29, 0.13)], 0.007, greens(K)[0])
        for q in range(5):
            a = q / 5 * T
            tongue(K, None, [(s * 1.08, -0.29, 0.135), (s * 1.08 + math.cos(a) * 0.028, -0.29 + math.sin(a) * 0.028, 0.150), (s * 1.08 + math.cos(a) * 0.050, -0.29 + math.sin(a) * 0.050, 0.140)], 0.018, fur, 0.35, n=8, seg=8)
    d = bpy.data.lights.new('bead', 'POINT')
    d.energy, d.color, d.shadow_soft_size = 9, (0.25, 0.75, 1.0), 0.15
    o = bpy.data.objects.new('bead', d)
    K.scene.collection.objects.link(o)
    o.location = (0, -0.30, 0.50)


def ledger(w=0.40, h=0.40, seed=1):   # names, and against each a number of years
    s, R = prints.Sheet(w, h, 1100), random.Random(seed)
    s.bar(0.022, 0.026, '9a3a34')
    s.bar(h - 0.026, h - 0.022, '9a3a34')
    for c in range(6):
        x = 0.040 + c * (w - 0.08) / 5
        s.line([(x + 0.031, 0.026), (x + 0.031, h - 0.026)], 0.0012, 'c09080')
        y = 0.050
        while y < h - 0.06 - 0.05 * (c % 3):
            hot = c == 3
            k, col = 0.0135, '0a58e8' if hot else '1c1a2c'
            for _ in range(R.randint(3, 5)):
                a, b = R.uniform(-1, 1), R.uniform(-1, 1)
                t = R.choice((0.0, 1.571, 0.7, -0.8))
                p, q = x + a * k * 0.5, y + b * k * 0.7
                s.brush([(p - math.cos(t) * k, q - math.sin(t) * k), (p, q), (p + math.cos(t) * k, q + math.sin(t) * k)], 0.0036, col, 0.3)
            y += 0.040
    return s


def rollbook(K):
    R, st = random.Random(33), granite(K, 0.55, 0.36)
    carve(K, None, [cut(egg((0.0, 0.06, 0.10), (0.44, 0.36, 0.27)), 34, 4), cut(block((0, 0.0, 0.17), (0.72, 0.54, 0.24), (0.10, 0, 0), soft=0.06), 30, 6), cut(egg((-0.38, -0.12, 0.06), (0.15, 0.13, 0.11)), 18, 7)], st, melt=0.02, step=0.012)
    g = K.empty(K.root, (-0.02, -0.03, 0.315))
    g.rotation_euler = (0.14, 0, 0.14)
    ink, gold = gouache(K, 'cover', '05050c', '16182c', '3c4468', 0.2, 0.5, '8a9ccc', '020206', rough=0.6, stroke=0.4), GOLD(K)
    pages = [gouache(K, 'page%d' % i, 'a89aa0', 'f2ead8', 'ffffff', 0.26, 0.42, 'ffffff', '2a2440', rough=0.9, stroke=0.10, line=0, rim=0, art=ledger(seed=i + 3), glow=0.12) for i in range(2)]
    for s in (-1, 1):
        K.box((s * 0.215, 0, 0.0), (0.435, 0.47, 0.018), ink, g, (0, s * -0.02, 0), bevel=0.006)
        for x in (0.03, 0.40):
            for y in (-0.205, 0.205):
                K.box((s * x, y, 0.004), (0.05, 0.05, 0.022), gold, g, bevel=0.004)
        n, v, f, uv = 26, [], [], []
        for j in (0, 1):
            for i in range(n + 1):
                u = i / n
                z = 0.016 + 0.070 * (1 - (1 - min(1, u * 3.2)) ** 2) * (1 - 0.55 * u) - 0.004
                v.append((s * u * 0.405, 0.210 - 0.42 * j, z))
        for i in range(n):
            q = (i, i + 1, i + n + 2, i + n + 1)
            t = [(i / n, 0), ((i + 1) / n, 0), ((i + 1) / n, 1), (i / n, 1)]
            if s < 0:
                t = [(1 - a, b) for a, b in t]
                f.append(q)
                uv += t
            else:
                f.append(q[::-1])
                uv += t[::-1]
        K.mesh(v, f, pages[s > 0], g, uvs=uv)
        for k in range(5):   # the thickness of everybody
            e = [(s * i / n * (0.405 - 0.002 * k), -0.2105 - 0.0004 * k, 0.014 + (0.070 * (1 - (1 - min(1, i / n * 3.2)) ** 2) * (1 - 0.55 * i / n) - 0.006) * (k + 0.4) / 5) for i in range(0, n + 1, 2)]
            K.tube(e, 0.0052, K.mat('edge%d' % (k % 2), ('efe6d2', 'b8a898')[k % 2], rough=0.9), g)
    band(K, g, [(0.02, 0.21, 0.085), (0.02, 0.0, 0.050), (0.03, -0.22, 0.080), (0.05, -0.32, 0.00), (0.03, -0.42, -0.12)], 0.030, gouache(K, 'mark', '0a1c4c', '2a60b8', '80c0f4', 0.1, 0.45, 'dcf4ff', '04081c', rough=0.8, art=prints.ribbon(0.9, 0.06, end=0.10), foil=0.6), up=(1, 0, 0), n=40)
    b = K.empty(K.root, (0.30, -0.22, 0.375))   # the brush, still wet
    b.rotation_euler = (0.06, 1.36, 0.55)
    bam = gouache(K, 'bambr', '2a1a0c', '9c7038', 'ecc880', 0.2, 0.5, 'fff0c0', '100806', rough=0.5, stroke=0.4)
    K.tube([(0, 0, -0.30), (0, 0, 0.10)], 0.0165, bam, b)
    for z in (-0.18, -0.02):
        K.turned([(0.015, -0.006), (0.021, 0), (0.015, 0.006)], bam, b, (0, 0, z), seg=14)
    K.turned([(0.018, 0.08), (0.024, 0.09), (0.024, 0.115), (0.018, 0.125)], gold, b, seg=18)
    K.turned([(0, 0.12), (0.021, 0.12), (0.030, 0.155), (0.022, 0.21), (0.006, 0.255), (0, 0.262)], K.mat('hairw', 'e8e0d0', rough=0.9), b, seg=22)
    K.turned([(0.026, 0.178), (0.0235, 0.21), (0.0068, 0.256), (0, 0.264)], K.mat('inkb', '2a7cff', rough=0.4, glow=1.4), b, seg=22)
    sl = K.empty(K.root, (-0.40, -0.20, 0.185))   # and the stone it drinks from
    sl.rotation_euler = (0.12, 0.05, 0.35)
    carve(K, sl, [block((0, 0, 0), (0.20, 0.27, 0.060), soft=0.014)], ink, step=0.007, minus=[block((0, -0.02, 0.04), (0.150, 0.180, 0.050), soft=0.02), egg((0, 0.075, 0.03), (0.065, 0.035, 0.035))])
    K.ball((0, 0.075, 0.012), 0.050, K.mat('inkb', '2a7cff', rough=0.4, glow=1.4), sl, (1.1, 0.5, 0.12), seg=22)
    d = bpy.data.lights.new('ink', 'POINT')
    d.energy, d.color, d.shadow_soft_size = 3.0, (0.2, 0.5, 1.0), 0.15
    o = bpy.data.objects.new('ink', d)
    K.scene.collection.objects.link(o)
    o.location = (0, -0.35, 0.62)
    grassy(K, R, 90, 0.40, 0.54, 0.22, greens(K, 0.30), 0.015, 0.82)


# ---- small enough to carry. Pictures of a thing, face to the camera.
def lean(K, at=(0, 0, 0), rot=(-0.66, 0, 0)):
    g = K.empty(K.root, at)
    g.rotation_euler = rot
    return g


def injeolmi(K):
    R = random.Random(3)
    rice = gouache(K, 'rice', '7a4a18', 'd89a40', 'f8d080', 0.0, 0.46, 'ffe8a8', '4a2408', rough=0.95, spec=0.05, stroke=0.20, line=0.5, lay=(9.0, 9.0, 9.0))
    cutw = K.mat('ricew', 'fff8ea', rough=0.6, sss=0.25)
    dust = [K.mat('bean%d' % i, c, rough=1.0) for i, c in enumerate(('e8b860', 'c88a34', 'fbe0a0'))]
    leaf = gouache(K, 'oak', '0a2a1c', '2c7044', '90c870', 0.0, 0.10, 'd8f8a0', '04140c', rough=0.7, stroke=0.3)
    v, n = [], 40
    K.mesh([(0, 0, 0.012)] + [(math.cos(a) * (0.44 + 0.035 * math.sin(a * 11)), math.sin(a) * (0.33 + 0.030 * math.sin(a * 11)) - 0.02, 0.028 + 0.02 * math.sin(a * 3)) for a in [i / n * T for i in range(n)]], [(0, i + 1, (i + 1) % n + 1) for i in range(n)], leaf)
    for x, y, z, a, s in ((-0.16, 0.03, 0.115, 0.25, 0), (0.17, -0.02, 0.115, -0.35, 1), (0.00, 0.02, 0.300, 0.10, 2)):
        g = K.empty(K.root, (x, y, z))
        g.rotation_euler = (0, 0, a)
        carve(K, g, [cut(block((0, 0, 0), (0.300, 0.235, 0.185), soft=0.055), 60, s + 2)], rice, step=0.008)
        carve(K, g, [block((0.0, -0.105, 0.0), (0.225, 0.040, 0.115), soft=0.018)], cutw, step=0.006)
        for i in range(46):   # bean flour, on everything
            p = Vector((R.uniform(-0.14, 0.14), R.uniform(-0.10, 0.11), 0.088 + R.uniform(-0.002, 0.006)))
            K.ball(tuple(p), R.uniform(0.007, 0.016), dust[i % 3], g, (1, 1, 0.6), lump=0.6, seed=i, seg=8)
    for i in range(40):
        a, r = R.uniform(0, T), R.uniform(0.18, 0.36)
        K.ball((math.cos(a) * r, math.sin(a) * r * 0.75, 0.045), R.uniform(0.007, 0.015), dust[i % 3], None, (1, 1, 0.6), lump=0.6, seed=i, seg=8)


def magnet(K):   # a needle that knows, and the iron that listens to it
    g, gold, met, R = lean(K, (0, 0, 0.42), (0.60, 0, 0)), GOLD(K), iron(K, 0.9), random.Random(5)
    dish = gouache(K, 'cdish', '1a0a10', '6a2a20', 'c87c48', 0.0, 0.8, 'ffd8a0', '0c0408', rough=0.55, stroke=0.5, lay=(4.0, 4.0, 4.0))
    K.turned([(0, -0.07), (0.33, -0.07), (0.385, -0.03), (0.395, 0.02), (0.360, 0.05), (0.335, 0.03), (0, 0.03)], dish, g, seg=80)
    K.turned([(0.345, 0.045), (0.372, 0.066), (0.398, 0.045), (0.405, 0.0), (0.392, -0.035)], gold, g, seg=80)
    for r in (0.300, 0.215, 0.140):
        K.turned([(r - 0.007, 0.032), (r, 0.042), (r + 0.007, 0.032)], gold, g, seg=70)
    cream = K.mat('slip', 'fff4dc', rough=0.85)
    for i in range(24):   # marks for the hours
        a = i / 24 * T
        c, d = math.cos(a), math.sin(a)
        K.box((c * 0.258, d * 0.258, 0.036), (0.046 if i % 2 else 0.062, 0.010, 0.010), cream if i % 6 else gold, g, (0, 0, a), bevel=0.002, seg=1)
    for i in range(8):
        a = i / 8 * T + 0.39
        K.ball((math.cos(a) * 0.178, math.sin(a) * 0.178, 0.034), 0.014, cream if i % 2 else gold, g, (1, 1, 0.5), seg=12)
    nd = K.empty(g, (0, 0, 0.085))
    nd.rotation_euler = (0, 0, -0.62)
    red, blue = gouache(K, 'nred', '6a1018', 'd83a30', 'ff8a60', 0.2, 0.8, 'ffd0b0', '20040a', rough=0.5), gouache(K, 'nblue', '10286a', '2a68d8', '80c0ff', 0.2, 0.8, 'd8f0ff', '040a20', rough=0.5)
    for s, m in ((1, red), (-1, blue)):
        K.mesh([(0, -0.052, 0), (0, 0.052, 0), (0, s * 0.300 if False else 0, 0.028), (s * 0.285, 0, 0.004)], [(0, 3, 2), (3, 1, 2)] if s > 0 else [(3, 0, 2), (1, 3, 2)], m, nd, smooth=False)
    K.ball((0, 0, 0.026), 0.034, gold, nd, seg=22)
    for i in range(170):   # filings: they stand up along lines you cannot see
        a = R.uniform(0, T)
        r = R.uniform(0.385, 0.425)
        c, d = math.cos(a), math.sin(a)
        k = abs(math.cos(a + 0.62)) ** 1.5
        l = 0.045 + 0.135 * k * R.uniform(0.6, 1.2)
        w = R.gauss(0, 0.25)
        tongue(K, g, [(c * r, d * r, R.uniform(-0.03, 0.03)), (math.cos(a + w * 0.15) * (r + l * 0.5), math.sin(a + w * 0.15) * (r + l * 0.5), R.uniform(0.0, 0.07)), (math.cos(a + w * 0.3) * (r + l), math.sin(a + w * 0.3) * (r + l), R.uniform(-0.02, 0.06))], 0.010, met, 0.8, n=6, seg=6, belly=0.2)


def boulder(K):
    st = redrock(K, 0.85, 'throwrock')
    crack = K.mat('hollow', '120608', rough=1.0)
    carve(K, None, [cut(egg((0, 0, 0.36), (0.40, 0.36, 0.34)), 30, 11), cut(egg((0.16, -0.10, 0.48), (0.24, 0.22, 0.22)), 18, 3)], st, melt=0.012, step=0.011, minus=[limb((-0.30, -0.30, 0.55), (-0.08, -0.37, 0.36), 0.013), limb((-0.08, -0.37, 0.36), (-0.12, -0.36, 0.18), 0.011), limb((-0.08, -0.37, 0.36), (0.12, -0.36, 0.30), 0.010), limb((0.05, -0.20, 0.71), (0.22, -0.32, 0.60), 0.011)])
    for i, (x, y, z, s) in enumerate(((-0.38, -0.20, 0.62, 0.050), (0.44, -0.10, 0.30, 0.040), (0.30, 0.10, 0.80, 0.036), (-0.30, 0.0, 0.05, 0.034))):
        carve(K, None, [cut(egg((x, y, z), (s * 1.2, s, s * 0.9)), 12, i)], st, step=0.006)


def strainer(K):   # hang it up and he has to count the holes
    g, R = lean(K, (0, 0, 0.46), (0.78, 0, 0.0)), random.Random(9)
    bam, dark, rope = gouache(K, 'hoop', '2c160a', 'a8703a', 'f4cc84', 0.1, 0.9, 'fff4c8', '120806', rough=0.55, spec=0.35, stroke=0.45, lay=(4.0, 4.0, 40.0), line=0.7), gouache(K, 'hoop2', '1a0c08', '6a4024', 'c0884c', 0.1, 0.9, 'f0c88a', '0a0404', rough=0.6, stroke=0.45), ropes(K)
    hair = K.mat('mesh', 'e8d8b0', rough=0.8)
    K.turned([(0.375, -0.085), (0.405, -0.085), (0.415, 0.0), (0.405, 0.085), (0.375, 0.085), (0.375, -0.085)], bam, g, seg=88)
    for z in (-0.070, 0.070):
        K.turned([(0.400, z - 0.022), (0.430, z - 0.018), (0.430, z + 0.018), (0.400, z + 0.022)], dark, g, seg=88)
    for i in range(23):
        x = -0.363 + 0.033 * i
        h = math.sqrt(max(0, 0.380 ** 2 - x * x))
        s = 0.012 * (1 if i % 2 else -1)
        K.tube([(x, -h, 0.0), (x, -h * 0.5, 0.01 + s), (x, 0, -s * 0.5), (x, h * 0.5, 0.01 + s), (x, h, 0.0)], 0.0062, hair, g)
        K.tube([(-h, x, 0.0), (-h * 0.5, x, 0.01 - s), (0, x, s * 0.5), (h * 0.5, x, 0.01 - s), (h, x, 0.0)], 0.0062, hair, g)
    for i in range(10):   # sewn on with root
        a = i / 10 * T + 0.2
        c, d = math.cos(a), math.sin(a)
        for q in (-0.02, 0.02):
            K.tube([(c * 0.436 - d * q, d * 0.436 + c * q, -0.095), (c * 0.444 - d * q * 1.2, d * 0.444 + c * q * 1.2, 0.0), (c * 0.436 - d * q, d * 0.436 + c * q, 0.095)], 0.0085, rope, g)
    K.tube([(-0.09, 0.42, 0.05), (-0.05, 0.53, 0.05), (0.05, 0.53, 0.05), (0.09, 0.42, 0.05)], 0.016, rope, g)
    white = K.mat('slip', 'fff8ea', rough=0.85)
    for s in (-1, 1):
        paperstrip(K, g, (s * 0.30, -0.30, 0.10), 0.060, 0.20, white, s * 0.04, 3 + s)


MORSELS = {'injeolmi': injeolmi, 'magnet': magnet, 'boulder': boulder, 'strainer': strainer}
MORSEL_ROOM = {'injeolmi': (180, 160, 45, 150), 'magnet': (200, 200, 55, 150), 'boulder': (160, 170, 45, 150), 'strainer': (190, 200, 50, 150)}   # as ROOM in bits.py
TOWNS = {
    'pass': (pass_, 500, 460, 90, 140), 'toad': (toad, 280, 260, 125, 160), 'captive': (captive, 320, 330, 130, 160), 'foxbead': (foxbead, 230, 220, 80, 170), 'rollbook': (rollbook, 250, 220, 85, 165),
    'rampart': (rampart, 260, 320, 100, 150), 'banner': (banner, 480, 420, 90, 145), 'deadtree': (deadtree, 560, 560, 160, 135), 'beaconfire': (beaconfire, 260, 340, 90, 150), 'silvergrass': (silvergrass, 340, 330, 90, 145),
    'gatehouse': (gatehouse, 660, 560, 200, 140), 'ribs': (ribs, 360, 260, 110, 150),
    'reedbed': (reedbed, 420, 420, 110, 140), 'pagoda': (pagoda, 400, 460, 150, 140), 'plinth': (plinth, 320, 260, 110, 150), 'stonelamp': (stonelamp, 240, 320, 80, 150),
    'boat': (boat, 560, 380, 150, 145), 'willow': (willow, 560, 560, 170, 132), 'totem': (totem, 300, 320, 100, 150),
}
