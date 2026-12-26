"""The yard on the front page, baked in layers so the page can move them.
blender -b -P scripts/cook/yard.py -- <out.png> <layer> <width> <height> <samples>
layer: tall or wide (the empty yard), lamp (one silk lantern), or a hero's name (standing on the mat, with its shadow)."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import muse  # noqa: E402
import props  # noqa: E402
from kit import Kitchen  # noqa: E402
from mathutils import Vector, noise  # noqa: E402
from muse import CAST  # noqa: E402
from guests import GUESTS  # noqa: E402

CAST = {**CAST, **GUESTS}

out, layer, W, H, spp = sys.argv[sys.argv.index('--') + 1:]
W, H, spp = int(W), int(H), int(spp)
K = Kitchen(spp)
base = K.root
wide = layer == 'wide'


def put(at, turn=0, size=1.0):
    g = K.empty(base, at)
    g.scale = (size,) * 3
    h = K.empty(g)
    h.rotation_euler = (0, 0, math.radians(turn))
    K.root = h
    return h


def camera(at, to, span):
    """span: how much height is seen at the mat, eight and a bit away."""
    c = K.cam
    c.data.type, c.data.sensor_fit, c.data.angle = 'PERSP', 'VERTICAL', 2 * math.atan(span / 2 / 8.4)
    c.location, c.rotation_mode = at, 'QUATERNION'
    c.rotation_quaternion = (Vector(at) - Vector(to)).to_track_quat('Z', 'Y')
    r = K.scene.render
    r.resolution_x, r.resolution_y = W, H


def hump(x, y):
    flat = min(1, max(0, (math.hypot(x, y * 1.2) - 1.3) / 1.5))
    return (0.10 * noise.noise(Vector((x * 0.5, y * 0.5, 1))) + (0 if y < 3 else 0.034 * (y - 3) ** 1.35)) * flat


def ginkgo():
    """A tree with real fans for leaves; from this close the ones on the hills look like confetti."""
    keep, rnd = props.leaves, random.Random(11)

    def fans(K, clouds, count, mats, size=0.07, seed=1, droop=0.2):
        tones = (('a85a10', 'f0a81c', 'ffd84a', 'fff0a0'), ('8a4410', 'd88a18', 'f8bc30', 'ffe890'), ('c07818', 'ffc62c', 'fff08a', 'ffffff'))
        total = sum(c[3] ** 2 for c in clouds)
        for m, (a, b, c, e) in enumerate(tones):
            mat, v, f = muse.gouache(K, 'gk%d' % m, a, b, c, 1.6, 5.2, e, '5a2c08', rough=0.7, glow=0.05, stroke=0.1), [], []
            for x, y, z, r in clouds:
                for _ in range(int(15000 * r * r / total)):
                    d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized()
                    q = Vector((x, y, z)) + d * r * rnd.uniform(0.62, 1.06)
                    n = (d * 0.7 + Vector((rnd.gauss(0, 0.5), rnd.gauss(0, 0.5), rnd.gauss(0, 0.5) - 0.1))).normalized()
                    fan(v, f, q, n, rnd)
            K.mesh(v, f, mat, smooth=True)
    props.leaves = fans
    props.ginkgo(K)
    props.leaves = keep


def fan(v, f, q, n, rnd):
    a = n.cross(Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1)))).normalized()
    b, t, i = n.cross(a), rnd.uniform(0.030, 0.052), len(v)
    v.append(q - a * t * 0.7)
    for k in range(7):
        w, l = (k / 6 - 0.5) * 2.2, t * (1.0 if k != 3 else 0.72)
        v.append(q + a * math.cos(w) * l + b * math.sin(w) * l * 1.15 + n * t * 0.25 * abs(w))
    f += [(i, i + k + 1, i + k + 2) for k in range(6)]


def silk(at, s):
    red = muse.flare(K, 'lred', 'ff9a4a', 'ff4a22', 'd82818', 1.7, 2.15, 1.15, '8a0a10', strand=0.05)
    blue = muse.flare(K, 'lblue', '3a8aff', '2a5af0', 'ff9a6a', 1.55, 2.02, 1.1, '0a1a90', strand=0.05)
    gold, g = K.mat('gold', 'f0b23c', rough=0.28, metal=1.0), K.empty(base, at)
    g.scale = (s,) * 3
    K.turned([(0.095, 0.205), (0.140, 0.180), (0.172, 0.120), (0.186, 0.050), (0.188, 0.004)], red, g, seg=72)
    K.turned([(0.188, -0.004), (0.186, -0.050), (0.172, -0.120), (0.140, -0.180), (0.095, -0.205)], blue, g, seg=72)
    for a in range(12):
        c, d = math.cos(a / 12 * math.tau), math.sin(a / 12 * math.tau)
        K.tube([(c * q, d * q, h) for q, h in ((0.097, 0.205), (0.150, 0.176), (0.180, 0.110), (0.192, 0), (0.180, -0.110), (0.150, -0.176), (0.097, -0.205))], 0.0032, gold, g)
    for h, q in ((0.205, 0.105), (-0.205, 0.105), (0, 0.194)):
        K.turned([(q - 0.010, h - 0.012), (q + 0.008, h - 0.006), (q + 0.008, h + 0.006), (q - 0.010, h + 0.012)], gold, g, seg=60)
    K.turned([(0.0, 0.262), (0.030, 0.250), (0.100, 0.222), (0.100, 0.208), (0, 0.208)], gold, g, seg=40)
    tassel = muse.gouache(K, 'tas', '8a1018', 'e8362a', 'ff8a4a', 1.0, 2.0, 'ffc08a', '30040a')
    K.ball((0, 0, -0.232), 0.022, gold, g, seg=16)
    for i in range(14):
        a = i / 14 * math.tau
        muse.tongue(K, g, [(0, 0, -0.240), (math.cos(a) * 0.020, math.sin(a) * 0.020, -0.275), (math.cos(a) * 0.024 + 0.01, math.sin(a) * 0.024, -0.45)], 0.007, tassel, 1.0, tip=0.6, n=10, seg=6)
    K.tube([(0, 0, 0.25), (0, 0, 0.40)], 0.008, K.mat('line', '3a2a1c', rough=0.9), g)


def yard():
    side = 9.0 if wide else 4.6
    grass, n, v, f = K.mat('grass', '1c4a43', rough=0.95, spots=('2c6650', 1.1, 0.42, 0.66), bump=(16, 0.8)), 240, [], []
    for j in range(n):
        for i in range(n):
            x, y = -20 + 40 * i / (n - 1), -5 + 24 * j / (n - 1)
            v.append((x, y, hump(x, y) - 0.02))
    for j in range(n - 1):
        for i in range(n - 1):
            a = j * n + i
            f.append((a, a + 1, a + n + 1, a + n))
    K.mesh(v, f, grass, base)
    rnd, blades = random.Random(4), [K.mat('b%d' % i, c, rough=0.8) for i, c in enumerate(('2f7a58', '1f5a4a', '4b8f5c'))]
    for m in blades:
        v, f = [], []
        for _ in range(9800 if wide else 5200):
            x, y = rnd.uniform(-side, side), rnd.uniform(-2.6, 7)
            if math.hypot(x + 0.05, (y + 0.05) * 1.25) < 1.28 or abs(x - 0.25 * math.sin(y * 0.8) - 0.1) < 0.42 + 0.02 * y and y > 0.8:
                continue
            z, h, a = hump(x, y) - 0.02, rnd.uniform(0.05, 0.17), rnd.uniform(0, 6.28)
            dx, dy, lx, ly, b = math.cos(a) * 0.014, math.sin(a) * 0.014, rnd.gauss(0, 0.05), rnd.gauss(0, 0.05), len(v)
            v += [(x - dx, y - dy, z), (x + dx, y + dy, z), (x + lx, y + ly, z + h)]
            f.append((b, b + 1, b + 2))
        K.mesh(v, f, m, base, smooth=False)
    dirt, v, f = K.mat('dirt', '8a6a48', rough=1.0, spots=('6b4f36', 2.0, 0.42, 0.64), bump=(12, 0.6)), [], []
    for j in range(110):  # the edges sink into the grass, so the path has no rim
        y = 0.4 + j * 0.10
        c, w = 0.25 * math.sin(y * 0.8) + 0.1, (0.36 + 0.02 * y) * min(1, max(0.25, 1.35 - y / 14))
        for q, up in ((-1.25, -0.06), (-0.8, 0.006), (0, 0.016), (0.8, 0.006), (1.25, -0.06)):
            x = c + w * q * (1 + 0.10 * noise.noise(Vector((y * 1.7, q, 3))))
            v.append((x, y, hump(x, y) + up - 0.012))
        if j:
            b = len(v) - 10
            f += [(b + i, b + i + 1, b + i + 6, b + i + 5) for i in range(4)]
    K.mesh(v, f, dirt, base)
    straw, edge = K.mat('msa', 'c79a52', rough=0.95, sheen=0.3, bump=(40, 0.5)), K.mat('msb', '8f6530', rough=0.95, bump=(40, 0.5))
    K.root, prof = base, [(0, 0.02)]
    for i in range(22):
        r = 0.03 + i * 0.058
        prof += [(r, 0.022), (r + 0.029, 0.050)]
    K.turned(prof + [(1.31, 0.02), (1.32, -0.03)], straw, at=(0, -0.05, 0), seg=110)
    for r in (0.62, 1.02, 1.27):
        K.turned([(r - 0.030, 0.035), (r, 0.062), (r + 0.030, 0.035)], edge, at=(0, -0.05, 0), seg=110)
    things = [((-2.35, 4.7), 14, 1.15, props.house), ((2.55, 6.6), 0, 1.25, lambda k: ginkgo()), ((1.62, 3.3), 0, 0.9, props.sotdae)]
    if wide:
        things = [((-3.1, 4.2), 16, 1.15, props.house), ((3.9, 5.6), 0, 1.25, lambda k: ginkgo()), ((1.75, 3.0), 0, 0.8, props.sotdae),
                  ((5.6, 4.6), -8, 1.0, props.shrine), ((2.7, 2.2), 0, 0.8, props.cairn), ((-2.0, 2.6), 10, 0.9, props.jar), ((-2.45, 2.75), 40, 0.72, props.jar), ((-1.72, 2.95), 80, 0.6, props.jar)]
    for (x, y), turn, size, model in things:
        put((x, y, hump(x, y)), turn, size)
        model(K)
    for x in (-1.55, -0.62, 0.42, *(() if wide else (1.36,))):  # what the lanterns throw on the ground; the lanterns themselves hang on the page
        K.area((x, 3.1, 1.9), (x * 0.7, 1.6, 0), 0.3, 14, 'ff9a5a')


if layer == 'lamp':
    K.sky.inputs[1].default_value = 0.30
    K.area((-3.6, -4.4, 4.2), (0, 0, 0.8), 2.2, 300, 'ffe6c4')
    camera((0, -8.4, 1.9), (0, 0, 1.9), 0.92)
    silk((0, 0, 1.93), 0.85)
else:
    K.sky.inputs[1].default_value = 0.30
    K.area((-3.6, -4.4, 4.2), (0, 0, 0.8), 2.2, 470, 'ffe6c4')
    K.area((2.6, 5.0, 5.2), (0, 0, 0.8), 2.6, 900, 'bfe0ff')
    K.area((2.4, -5, 1.4), (0, 0, 0.6), 3.0, 95, 'a8d6de')
    if wide:
        camera((0.62, -8.4, 1.55), (0.62, 0, 0.92), 2.62)
        yard()
    else:
        camera((0, -8.4, 1.55), (0, 0, 0.70), 3.84)
        if layer == 'tall':
            yard()
        else:
            put((0.07 if layer == 'dokkaebi' else 0, -0.05, 0.05), -20, 0.90)
            muse.stand(CAST[layer](K), layer)
            K.root = base
            floor = K.turned([(0, 0.05), (3.2, 0.05)], K.mat('floor', '6a5a40', rough=1.0), base, seg=60)
            floor.is_shadow_catcher = True
K.shot(out)
print('BAKED', layer, flush=True)
