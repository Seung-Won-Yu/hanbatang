"""The four heroes. Each function builds the model and returns pose(kind, t) for its frames."""
import math

from mathutils import Vector

SKY = (0, 0, 1)


def can(K, label):
    paint = K.mat('label', rough=0.3, metal=0.15, coat=0.9, image=label)
    tin = K.mat('tin', 'd9dee3', rough=0.22, metal=1.0)
    dark = K.mat('inside', '0c1016', rough=0.25, coat=1.0)
    white = K.mat('white', 'f7f3e8', rough=0.18, coat=1.0)
    straw = K.mat('straw', 'f3efe4', rough=0.45, coat=0.3)
    stripe = K.mat('stripe', 'e2523f', rough=0.45, coat=0.3)
    rubber = K.mat('shoe', '20262e', rough=0.35, coat=0.6)
    body = K.empty(K.root, (0, 0, 0.17))

    # Two dents over the eyes make the scowl; one more at the waist says it has been dropped before.
    def dent(p):
        for x, z, r, d in ((-0.13, 0.67, 0.13, 0.05), (0.15, 0.70, 0.13, 0.055), (0.30, 0.18, 0.16, 0.07)):
            c = Vector((x, -math.sqrt(max(0, 0.33 ** 2 - x * x)), z))
            q = (p - c).length
            if q < r:
                n = Vector((p.x, p.y, 0)).normalized()
                p = p - n * d * (1 - (q / r) ** 2) ** 2
        return p

    wall = [(0.24, 0.0), (0.285, 0.03), (0.325, 0.09)] + [(0.33, 0.12 + i * 0.02) for i in range(34)] + [(0.325, 0.81), (0.29, 0.87), (0.262, 0.90)]
    K.turned(wall, paint, body, seg=96, dent=dent)
    K.turned([(0.0, 0.015), (0.2, 0.0), (0.245, -0.005), (0.25, 0.012)], tin, body)
    K.turned([(0.255, 0.895), (0.272, 0.915), (0.27, 0.935), (0.25, 0.935), (0.238, 0.905), (0.0, 0.90)], tin, body)
    tab = K.empty(body, (0, 0.03, 0.915))
    tab.rotation_euler = (math.radians(-28), 0, 0)
    K.turned([(0.05, 0), (0.095, 0), (0.1, 0.012), (0.095, 0.024), (0.05, 0.024), (0.045, 0.012), (0.05, 0)], tin, tab, (0, 0.05, 0)).scale = (0.85, 1.25, 1)
    K.box((0, -0.09, 0.01), (0.1, 0.1, 0.022), tin, tab, bevel=0.01)
    K.ball((0, -0.12, 0.905), 0.075, dark, body, (1, 0.8, 0.12))
    for x, z in ((-0.115, 0.575), (0.125, 0.585)):
        y = -math.sqrt(0.33 ** 2 - x * x)
        K.ball((x, y + 0.015, z), 0.082, white, body, (0.95, 0.45, 1.05))
        K.ball((x * 0.86, y - 0.018, z - 0.012), 0.043, dark, body, (1, 0.45, 1.1))
        K.ball((x * 0.86 - 0.014, y - 0.036, z + 0.012), 0.012, white, body)
    arms, legs = [], []
    for s in (-1, 1):
        a = K.empty(body, (0.32 * s, 0, 0.42))
        for i in range(6):
            K.tube([(0.035 * i * s, 0, -0.035 * i), (0.035 * (i + 1) * s, 0, -0.035 * (i + 1))], 0.032, straw if i % 2 else stripe, a)
        K.ball((0.235 * s, -0.01, -0.235), 0.078, white, a)
        arms.append(a)
        g = K.empty(K.root, (0.15 * s, 0, 0.2))
        for i in range(3):
            K.tube([(0, 0, -0.045 * i), (0, 0, -0.045 * (i + 1))], 0.036, straw if i % 2 else stripe, g)
        K.ball((0, -0.045, -0.155), 0.09, rubber, g, (0.85, 1.35, 0.55))
        legs.append(g)
    return body, arms, legs


def ice(K):
    K.cool()
    frost = K.mat('ice', 'c4eaff', rough=0.05, glass=0.86, ior=1.2, coat=0.7, sss=0.0, bump=(4, 0.14))
    core = K.mat('core', 'bfe6ff', rough=0.5, glass=0.75, ior=1.1)
    snow = K.mat('snow', 'f4fbff', rough=0.5, sss=0.6)
    olive = K.mat('olive', 'a3b63c', rough=0.16, coat=1.0, sss=0.25, spots=('7f9a2c', 5, 0.4, 0.7))
    pimento = K.mat('pimento', 'f04a2c', rough=0.14, coat=1.0, sss=0.3)
    dark = K.mat('dark', '1a0606', rough=0.1, coat=1.0)
    wood = K.mat('wood', 'e0b274', rough=0.55, bump=(20, 0.2))
    white = K.mat('white', 'ffffff', rough=0.1, coat=1.0)
    body = K.empty(K.root, (0, 0, 0.12))
    cube = K.box((0, 0, 0.35), (0.70, 0.64, 0.66), frost, body, bevel=0.12, seg=8)
    cube.rotation_euler = (0, math.radians(3), 0)
    K.ball((0, -0.21, 0.36), 0.2, olive, body, (1.0, 0.8, 0.95))
    K.ball((0.0, -0.365, 0.36), 0.085, pimento, body, (1, 0.35, 1))
    K.ball((0.0, -0.392, 0.355), 0.036, dark, body, (1, 0.35, 1.25))
    K.ball((-0.05, -0.385, 0.43), 0.02, white, body)
    lid = K.ball((0, -0.215, 0.375), 0.212, snow, body, (1.0, 0.82, 0.95))
    cut = K.box((0, -0.2, 0.22), (0.9, 0.9, 0.5), snow, body, bevel=0)
    cut.hide_render = True
    cut.rotation_euler = (math.radians(-16), math.radians(9), 0)
    m = lid.modifiers.new('c', 'BOOLEAN')
    m.object, m.operation, m.solver = cut, 'DIFFERENCE', 'EXACT'
    K.tube([(-0.6, -0.1, 0.54), (0, -0.14, 0.38), (0.6, -0.1, 0.22)], 0.022, wood, body)
    K.ball((-0.6, -0.1, 0.54), 0.05, pimento, body)
    for i in range(14):  # trapped air
        K.ball((math.sin(i * 2.4) * 0.24, 0.08 + 0.18 * math.cos(i * 1.7), 0.12 + (i * 0.37 % 1) * 0.44), 0.012 + 0.012 * (i % 3), core, body, seg=16)
    feet = []
    for s in (-1, 1):
        g = K.empty(K.root, (0.17 * s, -0.04, 0.09))
        K.ball((0, -0.05, -0.02), 0.105, snow, g, (0.95, 1.25, 0.65))
        feet.append(g)
    return body, [], feet


def popcorn(K):
    puff = K.mat('puff', 'fff6df', rough=0.62, sss=0.6, spots=('ffe19a', 3.2, 0.50, 0.72), bump=(14, 0.25))
    hull = K.mat('hull', 'a4551c', rough=0.2, coat=0.9, spots=('5f2a0c', 4, 0.35, 0.7))
    dark = K.mat('dark', '1c0d06', rough=0.12, coat=1.0)
    white = K.mat('white', 'ffffff', rough=0.1, coat=1.0)
    body = K.empty(K.root, (0, 0, 0.12))
    for i, (x, y, z, r) in enumerate(((0, 0, 0.36, 0.27), (-0.22, 0.02, 0.52, 0.2), (0.2, -0.02, 0.55, 0.21), (0.0, 0.1, 0.70, 0.22), (-0.05, -0.12, 0.60, 0.16), (0.27, 0.05, 0.34, 0.15),
                                      (-0.28, 0.0, 0.30, 0.15), (0.12, 0.2, 0.45, 0.2), (-0.16, 0.2, 0.42, 0.18), (0.13, -0.05, 0.78, 0.12), (-0.17, 0.0, 0.74, 0.12))):
        K.ball((x, y, z), r, puff, body, lump=0.42, freq=1.5, seed=i + 2, seg=80)
    K.ball((0, 0, 0.17), 0.24, hull, body, (1.0, 0.95, 0.72), lump=0.12, seed=3)
    for x, z, tilt in ((-0.125, 0.36, 0.4), (0.125, 0.36, -0.4)):
        K.ball((x, -0.27, z), 0.088, white, body, (0.95, 0.6, 1.05))
        K.ball((x * 0.86, -0.316, z - 0.008), 0.048, dark, body, (0.95, 0.5, 1.15))
        K.ball((x * 0.86 - 0.014, -0.34, z + 0.018), 0.014, white, body)
        b = K.ball((x, -0.30, z + 0.095), 0.1, hull, body, (1.05, 0.45, 0.3))
        b.rotation_euler = (0, tilt, 0)
    feet = []
    for s in (-1, 1):
        g = K.empty(K.root, (0.12 * s, 0, 0.09))
        K.ball((0, -0.03, -0.02), 0.085, hull, g, (0.9, 1.3, 0.7))
        feet.append(g)
    return body, [], feet


def cheese(K):
    import bpy
    wax = K.mat('cheese', 'ffbe2e', rough=0.3, coat=0.5, sss=0.55, spots=('ffd76a', 2.2, 0.4, 0.8), bump=(9, 0.08))
    rind = K.mat('rind', 'd9781c', rough=0.35, coat=0.6, sss=0.2)
    dark = K.mat('hole', '7a3504', rough=0.5)
    eye = K.mat('white', 'fffdf4', rough=0.1, coat=1.0)
    pupil = K.mat('dark', '1a0d04', rough=0.1, coat=1.0)
    body = K.empty(K.root, (0, 0, 0.16))
    # A wedge: point to the front-left, rind behind, top tilted so the camera sees it.
    pts = [(-0.02, -0.44), (0.42, 0.24), (0.2, 0.36), (-0.2, 0.36), (-0.42, 0.24)]
    v = [(x, y, 0.0) for x, y in pts] + [(x * 0.96, y * 0.96, 0.60) for x, y in pts]
    f = [(4, 3, 2, 1, 0), (5, 6, 7, 8, 9)] + [(i, (i + 1) % 5, 5 + (i + 1) % 5, 5 + i) for i in range(5)]
    w = K.mesh(v, f, wax, body)
    b = w.modifiers.new('b', 'BEVEL')
    b.width, b.segments = 0.06, 5
    for i, (x, y, z, r) in enumerate(((-0.205, -0.13, 0.36, 0.105), (0.2, -0.13, 0.37, 0.125), (0.05, 0.12, 0.62, 0.1), (-0.17, 0.16, 0.61, 0.065), (0.19, 0.2, 0.61, 0.06), (0.36, 0.1, 0.16, 0.08), (-0.1, -0.3, 0.12, 0.055), (0.03, -0.12, 0.61, 0.04))):
        c = K.ball((x, y, z), r, dark, body)
        c.hide_render = True
        m = w.modifiers.new('h', 'BOOLEAN')
        m.object, m.operation, m.solver = c, 'DIFFERENCE', 'EXACT'
    w.data.materials.append(dark)
    K.mesh([(x * 1.02, y * 1.03, z) for z in (0.02, 0.585) for x, y in pts[1:]], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6)], rind, body).modifiers.new('s', 'SOLIDIFY').thickness = 0.03
    for x, y, z, r in ((-0.185, -0.105, 0.36, 0.075), (0.18, -0.105, 0.37, 0.09)):
        K.ball((x, y, z), r, eye, body)
        K.ball((x * 0.86, y - r * 0.72, z - 0.005), r * 0.52, pupil, body, (1, 0.6, 1))
        K.ball((x * 0.86 - 0.02, y - r * 1.0, z + 0.02), r * 0.16, eye, body)
    # The bottom edge has started to melt.
    for i, (x, y, h) in enumerate(((-0.385, 0.2, 0.2), (-0.22, -0.09, 0.13), (-0.015, -0.41, 0.2), (0.14, -0.2, 0.12), (0.36, 0.14, 0.17))):
        K.ball((x, y, 0.06), 0.052, wax, body, (1, 1, h / 0.052 * 0.62))
    feet = []
    for s in (-1, 1):
        g = K.empty(K.root, (0.15 * s, 0.05, 0.1))
        K.tube([(0, 0, 0.12), (0, 0, 0.0)], 0.055, wax, g, 0.045)
        K.ball((0, -0.03, -0.05), 0.085, wax, g, (1, 1.35, 0.6))
        feet.append(g)
    return body, [], feet


HEROES = {'chik': can, 'kkong': ice, 'peong': popcorn, 'jjuk': cheese}


# Forward is -y, so a leg swings by turning about x. `t` runs 0..1 over one stride.
def pose(parts, kind, t=0.0):
    body, arms, legs = parts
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
    if kind == 'run':
        up = abs(s)
        body.location.z = z + 0.09 * up
        body.scale = (1.03 - 0.05 * up, 1.03 - 0.05 * up, 0.95 + 0.09 * up)
        body.rotation_euler = (0.03, 0.09 * s, 0.10 * s)
        for i, g in enumerate(legs):
            k = s if i else -s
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
