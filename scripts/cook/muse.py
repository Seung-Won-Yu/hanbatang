"""The cast: one big shape each, one thing that shines, two colours. Brushed paint, patterned cloth, eyes that look back."""
import math
import random

import bpy
import numpy as np
from mathutils import Vector

import prints
from kit import srgb
from whittle import block, carve, cut, egg, limb, lock

T = math.tau


# Hand-painted: deep at the foot and light at the top, a brighter line along the edges, cold dark in the corners.
def gouache(K, name, low, mid, high, z0=0.0, z1=1.1, edge=None, shade='0b0a1c', rough=0.62, glow=0.0, spec=0.3, line=0.55, art=None, foil=0.0, stroke=0.20, rim=0.30, lay=(6.0, 6.0, 26.0), deep=0.85, back=0.0):
    if name in K.mats:
        return K.mats[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n['Principled BSDF']
    b.inputs['Roughness'].default_value, b.inputs['Specular IOR Level'].default_value = rough, spec
    geo, sep, co, tex = (n.new(k) for k in ('ShaderNodeNewGeometry', 'ShaderNodeSeparateXYZ', 'ShaderNodeTexCoord', 'ShaderNodeTexNoise'))
    l.new(geo.outputs['Position'], sep.inputs[0])
    tex.inputs['Scale'].default_value, tex.inputs['Detail'].default_value = 5.0, 2.0
    l.new(co.outputs['Object'], tex.inputs['Vector'])

    def ramp(src, stops):
        r = n.new('ShaderNodeValToRGB')
        e = r.color_ramp.elements
        e[0].position, e[0].color = stops[0][0], stops[0][1]
        e[1].position, e[1].color = stops[-1][0], stops[-1][1]
        for p, c in stops[1:-1]:
            e.new(p).color = c
        l.new(src, r.inputs[0])
        return r.outputs[0]

    def sum_(a, k, c, off=0.0):
        x, y = n.new('ShaderNodeMath'), n.new('ShaderNodeMath')
        x.operation = 'MULTIPLY_ADD'
        l.new(a, x.inputs[0])
        x.inputs[1].default_value, x.inputs[2].default_value = k, off
        y.operation = 'ADD'
        l.new(x.outputs[0], y.inputs[0])
        l.new(c, y.inputs[1])
        return y.outputs[0]

    def mix(kind, fac, a, c):
        x = n.new('ShaderNodeMix')
        x.data_type, x.blend_type = 'RGBA', kind
        for s, v in ((x.inputs['Factor'], fac), (x.inputs['A'], a), (x.inputs['B'], c)):
            l.new(v, s) if hasattr(v, 'links') else setattr(s, 'default_value', v)
        return x.outputs['Result']
    up = n.new('ShaderNodeMapRange')
    up.inputs['From Min'].default_value, up.inputs['From Max'].default_value = z0, z1
    l.new(sep.outputs['Z'], up.inputs[0])
    lie, hair = n.new('ShaderNodeMapping'), n.new('ShaderNodeTexNoise')   # strokes of a flat brush, laid at a slant
    lie.inputs['Rotation'].default_value, lie.inputs['Scale'].default_value = (0.5, 0.4, 0.3) if lay[2] > lay[0] else (0, 0, 0), lay
    hair.inputs['Scale'].default_value, hair.inputs['Detail'].default_value, hair.inputs['Distortion'].default_value = 1.0, 3.0, 0.6
    l.new(co.outputs['Object'], lie.inputs[0])
    l.new(lie.outputs[0], hair.inputs['Vector'])
    bump = n.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value, bump.inputs['Distance'].default_value = 0.16, 0.02
    l.new(hair.outputs['Fac'], bump.inputs['Height'])
    l.new(bump.outputs[0], b.inputs['Normal'])
    col = ramp(sum_(hair.outputs['Fac'], stroke * 2, sum_(tex.outputs['Fac'], 0.42, up.outputs[0], -0.21), -stroke), [(0.04, srgb(low)), (0.46, srgb(mid)), (0.95, srgb(high))])
    k = lambda v: (v, v, v, 1)
    if line:
        col = mix('MIX', ramp(geo.outputs['Pointiness'], [(0.525, k(0)), (0.585, k(line))]), col, srgb(edge or high))
    if art:   # printed or gilded on the cloth
        im = n.new('ShaderNodeTexImage')
        im.image, im.interpolation = art.image(name), 'Cubic'
        seen = im.outputs['Alpha']
        if hasattr(art, 'foot'):   # paint laid flat on the front of a face
            lie2, spl, front, both = n.new('ShaderNodeMapping'), n.new('ShaderNodeSeparateXYZ'), n.new('ShaderNodeMath'), n.new('ShaderNodeMath')
            lie2.inputs['Rotation'].default_value = (-math.pi / 2, 0, 0)   # z becomes the picture's height
            lie2.inputs['Location'].default_value, lie2.inputs['Scale'].default_value = (0.5, -art.foot / art.h, 0), (1 / art.w, 1, 1 / art.h)
            im.extension, front.operation, front.inputs[1].default_value, both.operation = 'CLIP', 'LESS_THAN', back, 'MULTIPLY'
            l.new(co.outputs['Object'], lie2.inputs[0])
            l.new(lie2.outputs[0], im.inputs['Vector'])
            l.new(co.outputs['Object'], spl.inputs[0])
            l.new(spl.outputs['Y'], front.inputs[0])
            l.new(seen, both.inputs[0])
            l.new(front.outputs[0], both.inputs[1])
            seen = both.outputs[0]
        dim = mix('MULTIPLY', 0.45, im.outputs['Color'], ramp(up.outputs[0], [(0.0, k(0.45)), (0.7, k(1))]))
        col = mix('MIX', seen, col, dim)
        if foil:
            g = n.new('ShaderNodeMath')
            g.operation = 'MULTIPLY'
            l.new(seen, g.inputs[0])
            g.inputs[1].default_value = foil
            l.new(g.outputs[0], b.inputs['Metallic'])
    if rim:
        lw = n.new('ShaderNodeLayerWeight')
        lw.inputs[0].default_value = 0.35
        col = mix('MIX', ramp(lw.outputs['Facing'], [(0.62, k(0)), (1.0, k(rim))]), col, srgb(edge or high))
    ao = n.new('ShaderNodeAmbientOcclusion')
    ao.inputs['Distance'].default_value, ao.samples = 0.16, 8
    col = mix('MIX', ramp(ao.outputs['AO'], [(0.18, k(0)), (0.86, k(1))]), srgb(shade), col)
    cave = n.new('ShaderNodeAmbientOcclusion')   # and where something big leans over it: under a chin, behind an arm
    cave.inputs['Distance'].default_value, cave.samples = 0.55, 8
    s = srgb(shade)
    well = tuple(0.10 + 0.55 * c / max(0.02, *s[:3]) * 0.55 for c in s[:3]) + (1,)
    col = mix('MULTIPLY', ramp(cave.outputs['AO'], [(0.22, k(deep)), (0.80, k(0))]), col, well)
    l.new(col, b.inputs['Base Color'])
    if glow:
        l.new(col, b.inputs['Emission Color'])
        b.inputs['Emission Strength'].default_value = glow
    K.mats[name] = m
    return m


# Light itself: a flame runs from white at the root to deep colour at the tip.
def flare(K, name, root, mid, tip, z0, z1, power=1.6, rim=None, strand=0.30, art=None):
    if name in K.mats:
        return K.mats[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n['Principled BSDF']
    b.inputs['Roughness'].default_value, b.inputs['Base Color'].default_value = 1.0, (0, 0, 0, 1)
    b.inputs['Specular IOR Level'].default_value = 0
    geo, sep, r, up = (n.new(k) for k in ('ShaderNodeNewGeometry', 'ShaderNodeSeparateXYZ', 'ShaderNodeValToRGB', 'ShaderNodeMapRange'))
    l.new(geo.outputs['Position'], sep.inputs[0])
    l.new(sep.outputs['Z'], up.inputs[0])
    up.inputs['From Min'].default_value, up.inputs['From Max'].default_value = z0, z1
    e = r.color_ramp.elements
    e[0].position, e[0].color, e[1].position, e[1].color = 0.0, srgb(root), 1.0, srgb(tip)
    e.new(0.38).color = srgb(mid)
    co, lie, hair, add = (n.new(k) for k in ('ShaderNodeTexCoord', 'ShaderNodeMapping', 'ShaderNodeTexNoise', 'ShaderNodeMath'))
    lie.inputs['Scale'].default_value = (17.0, 17.0, 2.6)   # threads that run up the flame
    hair.inputs['Scale'].default_value, hair.inputs['Detail'].default_value, hair.inputs['Distortion'].default_value = 1.0, 2.0, 0.5
    add.operation, add.inputs[1].default_value = 'MULTIPLY_ADD', strand * 2
    l.new(co.outputs['Object'], lie.inputs[0])
    l.new(lie.outputs[0], hair.inputs['Vector'])
    l.new(hair.outputs['Fac'], add.inputs[0])
    off = n.new('ShaderNodeMath')
    off.operation, off.inputs[1].default_value = 'SUBTRACT', strand
    l.new(up.outputs[0], off.inputs[0])
    l.new(off.outputs[0], add.inputs[2])
    l.new(add.outputs[0], r.inputs[0])
    lw, x, q = n.new('ShaderNodeLayerWeight'), n.new('ShaderNodeMix'), n.new('ShaderNodeValToRGB')
    lw.inputs[0].default_value = 0.42
    q.color_ramp.elements[0].position, q.color_ramp.elements[1].position = 0.18, 0.86
    l.new(lw.outputs['Facing'], q.inputs[0])
    x.data_type = 'RGBA'
    l.new(q.outputs[0], x.inputs['Factor'])
    l.new(r.outputs[0], x.inputs['A'])
    x.inputs['B'].default_value = srgb(rim or tip)
    out = x.outputs['Result']
    if art:
        im, y = n.new('ShaderNodeTexImage'), n.new('ShaderNodeMix')
        im.image, im.interpolation, y.data_type = art.image(name), 'Cubic', 'RGBA'
        l.new(im.outputs['Alpha'], y.inputs['Factor'])
        l.new(out, y.inputs['A'])
        l.new(im.outputs['Color'], y.inputs['B'])
        out = y.outputs['Result']
    l.new(out, b.inputs['Emission Color'])
    b.inputs['Emission Strength'].default_value = power
    K.mats[name] = m
    return m


# Cloth hung on a string of rings: (centre, half-width, half-depth, how deep the folds are).
def cloth(K, par, rings, mat, folds=7, seed=0, thick=0.014, gap=0.0, rag=0.0, seg=132, inner=None):
    R = random.Random(seed)
    ph, am = [R.uniform(0, T) for _ in range(5)], [R.uniform(0.6, 1.0) for _ in range(5)]
    P = [(Vector(c), a, b, d) for c, a, b, d in rings]
    rows, v, f, uv = (len(P) - 1) * 9 + 1, [], [], []

    def at(t):
        i = min(len(P) - 2, int(t))
        u = t - i
        q = [P[max(0, min(len(P) - 1, i + j))] for j in (-1, 0, 1, 2)]
        w = (-u / 2 + u * u - u ** 3 / 2, 1 - 2.5 * u * u + 1.5 * u ** 3, u / 2 + 2 * u * u - 1.5 * u ** 3, -u * u / 2 + u ** 3 / 2)
        return sum((x[0] * k for x, k in zip(q, w)), Vector()), *(sum(x[j] * k for x, k in zip(q, w)) for j in (1, 2, 3))
    for j in range(rows):
        t = j / 9
        c, a, b, d = at(t)
        dn = (at(min(len(P) - 1, t + 0.05))[0] - at(max(0, t - 0.05))[0])
        dn = dn.normalized() if dn.length > 1e-6 else Vector((0, 0, -1))
        side = dn.cross(Vector((0, 1, 0)) if abs(dn.y) < 0.9 else Vector((1, 0, 0))).normalized()
        deep = side.cross(dn)
        for i in range(seg):
            an = gap / 2 - math.pi / 2 + (T - gap) * i / (seg - 1 if gap else seg)
            w = am[0] * math.cos(folds * an + ph[0]) + 0.55 * am[1] * math.cos((folds * 2 - 1) * an + ph[1]) + 0.5 * am[2] * math.cos((folds - 2) * an + ph[2])
            w = math.copysign(abs(w) ** 0.72, w)
            k = 1 + d * w
            z = rag * (t / (len(P) - 1)) ** 3 * (math.cos(3 * an + ph[3]) * 0.5 + abs(math.sin(folds * 0.5 * an + ph[4])))
            v.append(c + side * math.cos(an) * a * k + deep * math.sin(an) * b * k + dn * z)
    for j in range(rows - 1):
        for i in range(seg - 1 if gap else seg):
            k = (i + 1) % seg
            f.append((j * seg + i, (j + 1) * seg + i, (j + 1) * seg + k, j * seg + k))
            u0, u1, v0, v1 = i / (seg - 1 if gap else seg), (i + 1) / (seg - 1 if gap else seg), j / (rows - 1), (j + 1) / (rows - 1)
            uv += [(u0, v0), (u0, v1), (u1, v1), (u1, v0)]
    o = K.mesh(v, f, mat, par, uvs=uv)
    if inner:
        o.data.materials.append(inner)
    m = o.modifiers.new('s', 'SOLIDIFY')
    m.thickness, m.offset = thick, -1
    if inner:
        m.material_offset, m.material_offset_rim = 1, 0
    return o


# Through every point, no corners.
def spline(pts, t):
    P = [Vector(p) for p in pts]
    t = min(max(t, 0), 1) * (len(P) - 1)
    i = min(len(P) - 2, int(t))
    u = t - i
    a, b, c, d = (P[max(0, min(len(P) - 1, i + j))] for j in (-1, 0, 1, 2))
    return 0.5 * ((2 * b) + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3)


# A sash or a paper strip flying: follows points, `wide` can change along it, and it ripples.
def band(K, par, pts, wide, mat, up=(0, 0, 1), thick=0.012, n=60, curl=0.0):
    P, v, f = [Vector(p) for p in pts], [], []
    at = lambda t: spline(P, t)
    for j in range(n):
        t = j / (n - 1)
        d = (at(t + 0.01) - at(t - 0.01)).normalized()
        s = Vector(up) - d * d.dot(Vector(up))
        s.normalize()
        s = s * math.cos(curl * t) + d.cross(s) * math.sin(curl * t)
        w = (wide(t) if callable(wide) else wide) / 2
        for i in range(5):
            v.append(at(t) + s * w * (i / 2 - 1))
    for j in range(n - 1):
        for i in range(4):
            f.append((j * 5 + i, j * 5 + i + 1, j * 5 + i + 6, j * 5 + i + 5))
    o = K.mesh(v, f, mat, par, uvs=[(a / (n - 1), c / 4) for j in range(n - 1) for i in range(4) for a, c in ((j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i))])
    m = o.modifiers.new('s', 'SOLIDIFY')
    m.thickness, m.offset = thick, 0
    return o


# A smooth bent horn: hair, flame, tusk. Fat in the first third, sharp at the end.
def tongue(K, par, pts, r, mat, flat=0.6, tip=0.0, n=22, seg=14, belly=0.35):
    P, v, f = [Vector(p) for p in pts], [], []

    def at(t):
        q = P[:]
        while len(q) > 1:
            q = [a.lerp(b, t) for a, b in zip(q, q[1:])]
        return q[0]
    for j in range(n):
        t = j / (n - 1)
        d = (at(min(1, t + 0.02)) - at(max(0, t - 0.02))).normalized()
        s = d.cross(Vector((0.13, 1, 0.1)) if abs(d.y) < 0.9 else Vector((1, 0, 0.1))).normalized()
        u = s.cross(d)
        w = r * ((0.62 + 0.38 * math.sin(min(1, t / belly) * math.pi / 2)) if t < belly else (1 - ((t - belly) / (1 - belly)) ** 1.35)) + tip * r
        for i in range(seg):
            a = i / seg * T
            v.append(at(t) + s * math.cos(a) * w + u * math.sin(a) * w * flat)
    for j in range(n - 1):
        for i in range(seg):
            k = (i + 1) % seg
            f.append((j * seg + i, j * seg + k, (j + 1) * seg + k, (j + 1) * seg + i))
    f += [tuple(range(seg))[::-1], tuple((n - 1) * seg + i for i in range(seg))]
    return K.mesh(v, f, mat, par)


# The curl of a cloud on a roof tile, lying on the plane whose face is `out`.
def swirl(K, par, at, out, r, w, mat, s=1, turns=1.35):
    out = Vector(out).normalized()
    x = Vector((0, 0, 1)).cross(out).normalized()
    y, pts = out.cross(x), []
    for i in range(26):
        t = i / 25
        a, q = s * t * turns * T - math.pi / 2, r * (1 - t * 0.86)
        pts.append(Vector(at) + x * math.cos(a) * q + y * math.sin(a) * q + out * 0.018 * t)
    return K.tube([tuple(p) for p in pts], w, mat, par, r2=w * 0.75)


# A closed hand round something that stands along z; returns where to hang it. Four fingers of their own length, folded twice, and a thumb over them.
def grip(K, par, at, mat, s, size=1.0, rot=(0, 0, 0), claw=None):
    g = K.empty(par, at)
    g.rotation_euler = rot
    p = lambda x, y, z: (s * x * size, y * size, z * size)
    B = [egg(p(0.022, 0.034, 0), (0.074 * size, 0.062 * size, 0.088 * size)), limb(p(0.050, 0.030, 0.052), p(0.052, 0.030, -0.052), 0.036 * size)]
    for i, (q, r) in enumerate(((0.98, 0.0260), (1.10, 0.0275), (1.04, 0.0260), (0.88, 0.0225))):
        z = 0.064 - i * 0.0425
        B += [egg(p(0.078, -0.010, z), (r * 1.22 * size,) * 3), limb(p(0.078, -0.010, z), p(0.064, -0.088 * q, z * 1.03), r * size, r * 0.96 * size), limb(p(0.064, -0.088 * q, z * 1.03), p(-0.018, -0.106 * q, z * 1.0), r * size, r * 0.90 * size), limb(p(-0.018, -0.106 * q, z), p(-0.052, -0.072 * q, z * 0.97), r * 0.90 * size, r * 0.74 * size)]
    B += [limb(p(-0.044, 0.030, 0.020), p(-0.066, -0.052, 0.064), 0.036 * size, 0.030 * size), limb(p(-0.066, -0.052, 0.064), p(-0.026, -0.136, 0.058), 0.029 * size, 0.022 * size)]
    carve(K, g, B, mat, melt=0.0045, step=0.0045)
    if claw:
        tongue(K, g, [p(-0.034, -0.136, 0.060), p(-0.016, -0.166, 0.060), p(0.012, -0.172, 0.052)], 0.017 * size, claw, 0.7, n=10, seg=10)
    return g


# An open hand, ready to grab: fingers stand along z, fan out along x and bend towards `bend` in y.
def paw(K, par, at, mat, s, size=1.0, rot=(0, 0, 0), claw=None, bend=1):
    g = K.empty(par, at)
    g.rotation_euler = rot
    p = lambda x, y, z: (x * size, y * bend * size, z * size)
    B, tips = [egg(p(0, 0, 0), (0.082 * size, 0.046 * size, 0.080 * size)), limb(p(0, 0, -0.09), p(0, 0, -0.02), 0.058 * size, 0.060 * size)], []
    for i, (q, r) in enumerate(((0.92, 0.0265), (1.06, 0.0280), (1.02, 0.0265), (0.82, 0.0235))):
        x = (i - 1.5) * -s
        a, b, c = p(x * 0.040, 0.004, 0.052), p(x * 0.066, 0.012, 0.052 + 0.082 * q), p(x * 0.074, 0.062 * q, 0.052 + 0.128 * q)
        B += [egg(a, (r * 1.2 * size,) * 3), limb(a, b, r * size, r * 0.95 * size), limb(b, c, r * 0.95 * size, r * 0.72 * size)]
        tips.append((b, c))
    a, b, c = p(s * -0.062, 0.010, -0.010), p(s * -0.122, 0.034, 0.030), p(s * -0.136, 0.078, 0.062)
    B += [limb(a, b, 0.034 * size, 0.029 * size), limb(b, c, 0.028 * size, 0.021 * size)]
    tips.append((b, c))
    carve(K, g, B, mat, melt=0.009, step=0.005)
    for b, c in tips if claw else ():
        b, c = Vector(b), Vector(c)
        d = (c - b).normalized()
        tongue(K, g, [c - d * 0.012 * size, c + d * 0.030 * size, c + d * 0.052 * size + Vector((0, bend * 0.020 * size, 0.004))], 0.018 * size, claw, 0.85, n=10, seg=10)
    return g


# An eye that looks back: a dark rim, a coloured ring with light in the lower half, a pupil, a spark, and a lid that decides the mood.
def gaze(K, par, at, r, s, lid, iris='ffc21a', deep='a03a06', white='fff6dc', slit=1.0, look=(0.0, 0.0), heavy=0.35, tilt=0.25, out=0.34, glow=1.0, shape=(1.10, 0.62, 0.92), rimmed=1.22):
    g = K.empty(par, at)
    g.rotation_euler = (0, 0, s * out)
    g['eye'] = r
    name = f'gaze{iris}{white}{slit}{look}{s if look[0] else 0}'
    if name not in K.mats:
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        n, l = m.node_tree.nodes, m.node_tree.links
        b = n['Principled BSDF']
        b.inputs['Roughness'].default_value, b.inputs['Specular IOR Level'].default_value = 0.35, 0.3
        co, sep = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeSeparateXYZ')
        l.new(co.outputs['Object'], sep.inputs[0])

        def op(kind, a, c, d=None):
            x = n.new('ShaderNodeMath')
            x.operation = kind
            for i, v in enumerate((a, c) if d is None else (a, c, d)):
                l.new(v, x.inputs[i]) if hasattr(v, 'links') else setattr(x.inputs[i], 'default_value', v)
            return x.outputs[0]

        def ring(x, z, stops):
            q = n.new('ShaderNodeValToRGB')
            e = q.color_ramp.elements
            e[0].position, e[0].color, e[1].position, e[1].color = stops[0][0], srgb(stops[0][1]), stops[-1][0], srgb(stops[-1][1])
            for p, c in stops[1:-1]:
                e.new(p).color = srgb(c)
            l.new(op('SQRT', op('ADD', op('MULTIPLY', x, x), op('MULTIPLY', z, z)), 0), q.inputs[0])
            return q.outputs[0]
        x, z = op('MULTIPLY_ADD', sep.outputs['X'], 1 / r, -look[0]), op('MULTIPLY_ADD', sep.outputs['Z'], 1 / r, -look[1])
        ball = ring(x, z, [(0.0, iris), (0.40, iris), (0.52, deep), (0.57, '14060a'), (0.63, '14060a'), (0.67, white), (0.90, white), (1.0, 'b08a78')])
        low = ring(x, op('ADD', z, 0.34), [(0.0, 'fff3a8'), (0.34, 'fff3a8'), (0.46, '000000'), (1.0, '000000')])
        hole = ring(op('MULTIPLY', x, 1 + slit), op('MULTIPLY', z, 1 - 0.28 * min(1, slit)), [(0.0, '000000'), (0.27, '000000'), (0.31, 'ffffff'), (1.0, 'ffffff')])
        light, dark = n.new('ShaderNodeMix'), n.new('ShaderNodeMix')
        light.data_type = dark.data_type = 'RGBA'
        light.blend_type, dark.blend_type = 'SCREEN', 'MULTIPLY'
        light.inputs['Factor'].default_value, dark.inputs['Factor'].default_value = 0.55, 1.0
        l.new(ball, light.inputs['A']), l.new(low, light.inputs['B'])
        l.new(light.outputs['Result'], dark.inputs['A']), l.new(hole, dark.inputs['B'])
        l.new(dark.outputs['Result'], b.inputs['Base Color']), l.new(dark.outputs['Result'], b.inputs['Emission Color'])
        b.inputs['Emission Strength'].default_value = glow
        K.mats[name] = m
    dark = K.mat('rim_', '12060e', rough=0.6)
    K.ball((0, r * 0.24, 0), r * rimmed, dark, g, shape, seg=32)
    K.ball((0, 0, 0), r, K.mats[name], g, shape, seg=40)
    spark = K.mat('spark', 'ffffff', rough=0.4, glow=3.0)
    K.ball((r * -0.30, -r * shape[1] * 0.90, r * 0.36), r * 0.17, spark, g, (1, 0.5, 1.1), seg=14)
    K.ball((r * 0.26, -r * shape[1] * 0.93, r * -0.30), r * 0.085, spark, g, (1, 0.5, 1), seg=12)
    if heavy:   # the upper lid: a shell with everything below a slanted line cut away
        q = egg((0, r * 0.02, 0), (r * shape[0] * 1.24, r * shape[1] * 1.30, r * shape[2] * 1.26))
        cutoff = lambda P: P[..., 2] - r * (0.92 - 1.5 * heavy) - s * tilt * P[..., 0]
        carve(K, g, [q], lid, step=r * 0.09, bite=r * 0.05, minus=[(lambda P: cutoff(P), np.array((-1.0, -1, -1)), np.array((1.0, 1, 1)))])
    return g


# A goblin made of ghost light, in a coat he won at wrestling.
def dokkaebi(K):
    skin = gouache(K, 'skin', '0b1238', '1f449c', '4480dc', 0.15, 1.10, 'a0dcff', '05061a')
    mug = gouache(K, 'mug', '0b1238', '1f449c', '4480dc', 0.15, 1.10, 'a0dcff', '05061a', art=prints.ghostly(), back=-0.02)
    white = gouache(K, 'white', '8a90c0', 'ece6dc', 'fffaf0', 0.05, 0.85, 'ffffff', '2a2a55', rough=0.8)
    coat = gouache(K, 'coat', '8a90c0', 'ece6dc', 'fffaf0', 0.30, 0.90, 'ffffff', '2a2a55', rough=0.8, art=prints.faintcloud(1.7, 0.5, 'b4bfe4', 0.075))
    sleeve = gouache(K, 'sleeve', '8a90c0', 'ece6dc', 'fffaf0', 0.30, 0.90, 'ffffff', '2a2a55', rough=0.8, art=prints.firehem())
    red = gouache(K, 'red', '7a0d1c', 'd52a2a', 'ff6a3c', 0.1, 0.9, 'ffb27a', '25040f', rough=0.7)
    sash = gouache(K, 'sash', '7a0d1c', 'd52a2a', 'ff6a3c', 0.1, 0.9, 'ffb27a', '25040f', rough=0.7, art=prints.ribbon(0.75, 0.11), foil=0.7)
    ink = gouache(K, 'ink', '0d0b1c', '1d1a38', '3a3a68', 0.0, 0.9, '7f88c8', '04040c')
    wood = gouache(K, 'wood', '1a0a12', '54262c', '8e4a36', 0.2, 1.6, 'f0b070', '0a0408', rough=0.6, stroke=0.55, lay=(24.0, 24.0, 2.2))
    iron, gold = K.mat('iron', '3a3f58', rough=0.38, metal=1.0, bump=(12, 0.3)), K.mat('gold', 'f0b23c', rough=0.28, metal=1.0)
    bone = gouache(K, 'bone', 'e6bc84', 'fff6dc', 'ffffff', 0.7, 1.0, 'ffffff', '4a1c18', rough=0.4, line=0, stroke=0.05)
    fire = flare(K, 'fire', 'f2ffff', '52dcff', '2a62ff', 1.00, 1.58, 1.35, '1226b8')
    vein = K.mat('vein', '7ceaff', rough=0.6, glow=2.2)
    slops = gouache(K, 'slops', '0c1030', '232c68', '4a58ac', 0.0, 0.55, '98a8f0', '04040f', rough=0.8, art=prints.faintcloud(1.4, 0.3, '4e62c0', 0.07, rows=2))
    beard = flare(K, 'beard', '1230b8', '2c66ff', '58c8ff', 0.58, 0.86, 0.95, '0c1c80')
    body = K.empty(K.root, (0, 0, 0.32))
    # A wedge of a body: hips narrow, shoulders like a yoke, bent forward over the hands.
    trunk = [egg((0, 0.00, 0.10), (0.175, 0.150, 0.15)), egg((0, -0.03, 0.33), (0.255, 0.190, 0.185)), limb((-0.215, 0.0, 0.41), (0.215, 0.0, 0.41), 0.118), egg((0, 0.10, 0.44), (0.22, 0.12, 0.12))]
    pecs = [cut(egg((s * 0.092, -0.170, 0.335), (0.108, 0.066, 0.085), (0.2, 0, s * -0.15)), 60, 5 + s) for s in (-1, 1)] + [egg((s * 0.050, -0.145, 0.185 - q * 0.075), (0.048, 0.042, 0.036)) for s in (-1, 1) for q in range(2)]
    carve(K, body, trunk + pecs, skin, melt=0.018, step=0.007)
    cloth(K, body, [((0, 0.045, 0.545), 0.225, 0.150, 0.0), ((0, 0.015, 0.490), 0.335, 0.215, 0.015), ((0, -0.020, 0.340), 0.318, 0.245, 0.035), ((0, 0.0, 0.170), 0.245, 0.215, 0.05)], coat, 7, 5, 0.024, gap=1.10, inner=ink)
    for s in (-1, 1):   # the collar of the jacket, running down to the sash
        band(K, body, [(s * 0.160, 0.13, 0.560), (s * 0.190, 0.02, 0.585), (s * 0.182, -0.150, 0.505), (s * 0.158, -0.236, 0.34), (s * 0.095, -0.222, 0.15)], 0.074, sash, up=(s * 0.9, -0.3, 0.35), thick=0.030)
        band(K, body, [(s * 0.128, 0.13, 0.565), (s * 0.150, 0.02, 0.594), (s * 0.146, -0.160, 0.510), (s * 0.124, -0.243, 0.345), (s * 0.065, -0.226, 0.16)], 0.022, white, up=(s * 0.9, -0.3, 0.35), thick=0.034)
    # Trousers hang low and full, then are bound tight.
    cloth(K, body, [((0, 0, 0.13), 0.200, 0.172, 0.02), ((0, 0, 0.03), 0.245, 0.205, 0.05), ((0, 0, -0.08), 0.235, 0.190, 0.07)], slops, 8, 4, 0.02)
    for q in range(3):   # the sash goes round three times
        z = 0.205 - 0.042 * q
        cloth(K, body, [((0, 0, z + 0.030), 0.222 + 0.004 * q, 0.200, 0.015), ((0, -0.004, z), 0.238 + 0.004 * q, 0.214, 0.03), ((0, 0, z - 0.028), 0.222 + 0.004 * q, 0.200, 0.02)], red, 9, 8 + q, 0.02)
    for a, r in ((0.5, 0.062), (2.4, 0.056)):   # and is tied in a knot like a fist
        carve(K, body, [egg((0.10 + math.cos(a) * 0.030, -0.245, 0.155 + math.sin(a) * 0.022), (r, 0.036, r * 0.62), (0, -a * 0.35, 0))], red, step=0.006)
    band(K, body, [(0.10, -0.25, 0.14), (0.17, -0.29, 0.02), (0.30, -0.19, -0.06), (0.47, 0.02, -0.03), (0.62, 0.20, 0.06)], lambda t: 0.070 + 0.055 * t, sash, up=(0.3, -0.3, 1), curl=0.9)
    band(K, body, [(0.09, -0.25, 0.13), (0.10, -0.31, -0.01), (0.20, -0.26, -0.15), (0.36, -0.08, -0.17), (0.50, 0.10, -0.12)], lambda t: 0.060 + 0.045 * t, sash, up=(0.5, -0.5, 0.7), curl=-0.7)
    # A gourd of something strong, on the hip.
    gourd = K.empty(body, (-0.245, -0.090, 0.100))
    gourd.rotation_euler = (0.25, 0.35, 0)
    K.turned([(0, -0.150), (0.050, -0.146), (0.080, -0.115), (0.083, -0.080), (0.060, -0.040), (0.036, -0.022), (0.050, 0.004), (0.050, 0.028), (0.030, 0.050), (0.014, 0.060), (0.014, 0.085), (0, 0.087)], gouache(K, 'gourd', '7a3a08', 'e89a2a', 'ffd680', 0.2, 0.55, 'fff0c0', '2a1004', rough=0.35), gourd, seg=40)
    K.turned([(0.034, -0.030), (0.048, -0.022), (0.034, -0.014)], red, gourd, seg=28)
    # Prayer beads as big as plums.
    for i in range(15):
        a = (i / 14 - 0.5) * 3.7
        K.ball((math.sin(a) * 0.200, -math.cos(a) * 0.222 - 0.030, 0.450 - 0.125 * max(0, math.cos(a)) ** 1.4 + 0.04), 0.033, wood if i % 7 else gold, body, seg=20)
    # The face of a roof-tile goblin: all brow, cheek and teeth.
    head = K.empty(body, (0, -0.135, 0.665))
    head['head'] = 1
    skull = [egg((0, 0.05, 0.05), (0.225, 0.200, 0.200)), cut(block((0, 0.0, -0.075), (0.440, 0.31, 0.190), soft=0.085, taper=0.10), 90, 2)]
    for s in (-1, 1):
        skull += [limb((s * 0.035, -0.205, 0.066), (s * 0.165, -0.165, 0.136), 0.040, 0.046), limb((s * 0.165, -0.165, 0.136), (s * 0.255, -0.075, 0.205), 0.044, 0.016), egg((s * 0.158, -0.158, -0.034), (0.072, 0.055, 0.046)), limb((s * 0.050, -0.215, -0.030), (s * 0.125, -0.196, -0.052), 0.020, 0.026)]
        skull += [limb((s * 0.215, 0.02, 0.010), (s * 0.290, 0.050, 0.055), 0.042, 0.020)]   # ears, short and thick
    skull += [egg((0, -0.215, 0.004), (0.060, 0.072, 0.042)), egg((-0.046, -0.202, -0.010), (0.034, 0.040, 0.028)), egg((0.046, -0.202, -0.010), (0.034, 0.040, 0.028))] + [limb((-0.036, -0.232, 0.062 + q * 0.026), (0.036, -0.232, 0.062 + q * 0.026), 0.012) for q in range(2)]
    m0 = egg((0, -0.200, -0.045), (0.178, 0.12, 0.125))
    jaw = (lambda P: np.maximum(m0[0](P), P[..., 2] - (-0.060 + 2.0 * P[..., 0] ** 2)), m0[1], m0[2])
    carve(K, head, skull, mug, melt=0.012, step=0.0055, minus=[egg((s * 0.096, -0.215, 0.034), (0.074, 0.062, 0.050), (0, s * -0.42, 0)) for s in (-1, 1)] + [jaw] + [egg((s * 0.022, -0.284, -0.012), (0.013, 0.02, 0.010)) for s in (-1, 1)], bite=0.006)
    K.ball((0, -0.105, -0.095), 0.15, K.mat('maw', '3a0410', rough=0.8), head, (1.15, 0.62, 0.62), seg=30)
    tongue(K, head, [(0, -0.10, -0.150), (0.02, -0.215, -0.150), (0.03, -0.240, -0.150)], 0.070, gouache(K, 'lick', '8a1230', 'e8486a', 'ff9aa8', 0.7, 1.0, 'ffc8d0', '30040f', rough=0.3), 0.35)
    for i in range(6):   # square teeth above, a row below, and tusks that have won arguments
        x = (i - 2.5) * 0.048
        carve(K, head, [block((x, -0.196 + 1.3 * x * x, -0.082 + 2.0 * x * x), (0.045, 0.034, 0.050 + 0.006 * (i % 2)), soft=0.012)], bone, step=0.004)
    for i in range(5):
        x = (i - 2) * 0.046
        carve(K, head, [block((x, -0.186 + 1.3 * x * x, -0.150 + 1.6 * x * x), (0.042, 0.030, 0.038), soft=0.011)], bone, step=0.004)
    for s in (-1, 1):
        tongue(K, head, [(s * 0.128, -0.165, -0.150), (s * 0.165, -0.225, -0.115), (s * 0.168, -0.215, 0.000)], 0.031, bone, 0.85)
        gaze(K, head, (s * 0.096, -0.180, 0.034), 0.060, s, skin, 'ffcf24', 'e06a08', 'fff3cc', 0.75, (s * 0.10, -0.06), 0.30, 0.45, 0.30, 1.1)
        for x, y, z, r0, turn in ((0.262, -0.105, 0.150, 0.066, 1), (0.212, -0.168, -0.050, 0.050, -1)):   # the curls of a roof tile
            swirl(K, head, (s * x, y, z), (s * 0.55, -0.80, 0.25), r0, 0.017, fire if turn > 0 else skin, s * turn)
        for q in range(3):   # eyebrows on fire, three licks each
            tongue(K, head, [(s * (0.028 + 0.050 * q), -0.248 + 0.010 * q, 0.086 + 0.026 * q), (s * (0.090 + 0.050 * q), -0.262 + 0.022 * q, 0.122 + 0.026 * q), (s * (0.130 + 0.055 * q), -0.226 + 0.030 * q, 0.150 + 0.034 * q), (s * (0.165 + 0.055 * q), -0.225 + 0.040 * q, 0.205 + 0.040 * q)], 0.026, fire, 0.8, belly=0.5)
        K.turned([(0.024, -0.006), (0.034, 0.0), (0.024, 0.006), (0.016, 0.0), (0.024, -0.006)], gold, head, (s * 0.272, 0.028, -0.018), seg=24).rotation_euler = (1.4, 0, s * 0.9)
    R = random.Random(8)
    for j, (n, r0, z0, l, w) in enumerate(((7, 0.205, 0.100, 0.34, 0.066), (6, 0.150, 0.170, 0.44, 0.080), (3, 0.075, 0.215, 0.53, 0.092))):   # the ghost light he is made of
        for i in range(n):
            a = (i + 0.5) / n * math.pi * 1.30 - math.pi * 0.15
            c, d, q = math.cos(a), math.sin(a), l * R.uniform(0.70, 1.15)
            b, sw = Vector((c * r0, 0.05 + d * r0 * 0.8, z0)), (0.10 if (i + j) % 2 else -0.10)
            path = [b * 0.82, b + Vector((c * 0.20, d * 0.14 + 0.02, q * 0.24)), b + Vector((c * 0.26 + sw, d * 0.14 + 0.08, q * 0.60)), b + Vector((c * 0.08 - sw, d * 0.10 + 0.16, q * 0.80)), b + Vector((c * 0.26 + sw * 0.6, d * 0.10 + 0.28, q * 1.08))]
            tongue(K, head, path, w * R.uniform(0.9, 1.15), fire, 0.75, belly=0.30)
            for e in (-1, 1):   # and every lock splits into thin ones
                o = Vector((e * w * 0.9, -0.030, 0))
                tongue(K, head, [path[0] + o * 0.4, path[1] + o, path[2] + o * 1.3 + Vector((e * 0.02, 0, -0.02)), path[2] + o * 2.2 + Vector((e * 0.03, 0.03, 0.05 * q / l))], w * 0.42, fire, 0.75, belly=0.35)
    for i in range(9):   # the hairline, low on the brow, catching upwards
        x = (i - 4) * 0.050
        y, q, sw = -0.158 + 1.7 * x * x, 0.20 + 0.06 * (i % 2), 0.03 if i % 2 else -0.03
        tongue(K, head, [(x, y + 0.04, 0.128 + abs(x) * 0.28), (x * 1.18, y - 0.030, 0.190 + abs(x) * 0.25), (x * 1.42 + sw, y + 0.010, 0.190 + q * 0.6), (x * 1.75 - sw * 0.6, y + 0.085, 0.190 + q * 1.15)], 0.050, fire, 0.6, belly=0.4)
    for i in range(6):   # sparks that got away
        a = R.uniform(0.2, 2.9)
        K.ball((math.cos(a) * R.uniform(0.30, 0.52), R.uniform(0.1, 0.3), 0.36 + math.sin(a) * R.uniform(0.22, 0.42)), R.uniform(0.007, 0.013), vein, head, (0.8, 0.8, 1.6), seg=12)
    for i in range(9):   # and a beard of it
        x = (i - 4) * 0.052
        k, sw = 1.0 - abs(i - 4) * 0.13 + 0.22 * (i % 2), 0.022 if i % 2 else -0.018
        tongue(K, head, [(x, -0.120 + abs(x) * 0.3, -0.160), (x * 1.2, -0.215 + abs(x) * 0.3, -0.200), (x * 1.1 + sw, -0.230 + abs(x) * 0.3, -0.200 - 0.085 * k), (x * 1.05 - sw, -0.205 + abs(x) * 0.3, -0.200 - 0.165 * k)], 0.044, beard, 0.45, belly=0.25)
    arms = []
    for s in (-1, 1):
        a = K.empty(body, (0.300 * s, -0.01, 0.42))
        B = [egg((s * 0.020, 0, 0.0), (0.116, 0.116, 0.116)), limb((s * 0.03, 0, -0.03), (s * 0.115, 0.02, -0.195), 0.088, 0.068), limb((s * 0.115, 0.02, -0.195), (s * 0.145, -0.165, -0.290), 0.100, 0.064), egg((s * 0.128, -0.03, -0.215), (0.103, 0.108, 0.092))]
        carve(K, a, B, skin, melt=0.016, step=0.007)
        cloth(K, a, [((s * -0.055, 0.0, 0.060), 0.128, 0.138, 0.01), ((s * 0.040, 0.0, -0.020), 0.158, 0.158, 0.04), ((s * 0.100, 0.015, -0.130), 0.180, 0.175, 0.08), ((s * 0.125, 0.035, -0.190), 0.215, 0.205, 0.10)], sleeve, 5, 3 + s, 0.020, rag=0.03, inner=ink)
        for q in range(5):   # wrists wound with cord
            u = q / 4
            K.turned([(0.092 - 0.012 * u, -0.012), (0.106 - 0.012 * u, 0.0), (0.092 - 0.012 * u, 0.012)], red if q in (0, 4) else ink, a, (s * (0.124 + 0.016 * u), -0.066 - 0.078 * u, -0.238 - 0.042 * u), seg=26).rotation_euler = (1.10, 0, s * 0.18)
        arms.append(a)
    hold = grip(K, arms[0], (-0.150, -0.225, -0.325), skin, -1, 1.25, (0.35, -0.5, 0), bone)
    palm = paw(K, arms[1], (0.150, -0.228, -0.298), skin, 1, 0.98, (0.95, 0.30, 0.10), bone, 1)
    small = flare(K, 'small', 'ffffff', '7ceaff', '3a7aff', 0.62, 1.12, 1.6, '1a4af0')
    lit = K.empty(palm, (0, 0.095, 0.075))
    lit.rotation_euler = (-0.95, 0, 0)
    K.ball((0, 0, 0.03), 0.070, small, lit, (1, 1, 1.1), seg=30)
    for i in range(7):   # a pet flame
        a = i / 7 * T
        c, d, q = math.cos(a), math.sin(a), 0.17 + 0.08 * (i % 3)
        tongue(K, lit, [(c * 0.02, d * 0.02, -0.04), (c * 0.085, d * 0.085, 0.01), (c * 0.075 + 0.02, d * 0.07, q * 0.6), (c * 0.01 - 0.02, d * 0.02, q * 0.9), (c * 0.05 + 0.02, d * 0.03, q * 1.3)], 0.042, small, 0.8)
    # The club is a whole root, wider than he is, with his own fire showing through the cracks.
    club = K.empty(hold, (0, -0.030, 0))
    club['weapon'] = 1
    H = egg((0.02, 0, 0.78), (0.200, 0.190, 0.235))
    B = [limb((0, 0, -0.24), (0, 0, 0.22), 0.040, 0.054), limb((0, 0, 0.20), (0.015, 0, 0.62), 0.066, 0.165), cut(H, 110, 3), egg((0, 0, -0.25), 0.066)] + [egg((0.02 + math.cos(a) * 0.165, math.sin(a) * 0.160, z), (0.062, 0.062, 0.070)) for a, z in ((0.9, 0.62), (3.0, 0.70), (5.2, 0.86), (2.0, 0.90), (4.2, 0.60))]
    rift = []
    for a0, z0 in ((-1.9, 0.62), (-0.9, 0.78), (0.3, 0.66), (1.6, 0.72), (2.7, 0.62), (3.8, 0.80)):
        q = [Vector((0.02 + math.cos(a0 + 0.20 * math.sin(i * 2.1)) * 0.200, math.sin(a0 + 0.20 * math.sin(i * 2.1)) * 0.190, z0 - 0.10 + i * 0.062)) for i in range(5)]
        rift += [limb(tuple(u), tuple(v), 0.030 - 0.006 * i, 0.024 - 0.006 * i) for i, (u, v) in enumerate(zip(q, q[1:]))]
    carve(K, club, B, wood, melt=0.035, step=0.0075, minus=rift, bite=0.012)
    carve(K, club, [egg((0.02, 0, 0.78), (0.182, 0.172, 0.216)), limb((0, 0, 0.45), (0.015, 0, 0.62), 0.09, 0.146)], vein, melt=0.03, step=0.012)
    for i in range(14):
        t, z = i * 2.4, 0.56 + 0.032 * i
        r = 0.150 + 0.045 * (z - 0.56) / 0.14 if z < 0.70 else 0.195 * math.sqrt(max(0.1, 1 - ((z - 0.78) / 0.245) ** 2))
        c, o = Vector((math.cos(t), math.sin(t), 0.15)), Vector((0.018, 0, z))
        tongue(K, club, [o + c * (r - 0.04), o + c * (r + 0.035), o + c * (r + 0.085)], 0.031, iron, 1.0, n=12, seg=18, belly=0.2)
        K.ball(tuple(o + c * r), 0.036, gold, club, (1, 1, 1), seg=18)
    for z, r in ((0.40, 0.118), (0.30, 0.092), (0.17, 0.062)):
        K.turned([(r - 0.012, z - 0.026), (r + 0.010, z - 0.022), (r + 0.020, z), (r + 0.016, z + 0.020), (r - 0.002, z + 0.028)], gold, club, seg=36)
    for i in range(6):   # leather round the handle
        K.turned([(0.044, -0.014), (0.058, 0), (0.046, 0.014)], red, club, (0, 0, -0.17 + i * 0.026 + (0.13 if i > 2 else 0)), seg=24)
    legs = []
    for s in (-1, 1):
        g = K.empty(K.root, (s * 0.130, 0, 0.30))
        cloth(K, g, [((0, 0, 0.03), 0.125, 0.130, 0.02), ((s * 0.03, -0.01, -0.06), 0.150, 0.150, 0.07), ((s * 0.03, 0, -0.145), 0.095, 0.098, 0.05)], slops, 6, 12 + s, 0.02)
        carve(K, g, [limb((s * 0.03, 0, -0.13), (s * 0.03, 0.005, -0.225), 0.074, 0.058)], ink, step=0.007)
        for q in range(4):
            K.turned([(0.068 - 0.003 * q, -0.012), (0.080 - 0.003 * q, 0), (0.068 - 0.003 * q, 0.012)], red if q == 0 else ink, g, (s * 0.03, 0.002, -0.150 - q * 0.022), seg=26)
        carve(K, g, [egg((s * 0.036, -0.045, -0.262), (0.078, 0.110, 0.048)), egg((s * 0.036, 0.02, -0.25), (0.064, 0.068, 0.053))] + [egg((s * 0.036 + (i - 1) * 0.050, -0.140 + abs(i - 1) * 0.014, -0.268), (0.031, 0.046, 0.034)) for i in range(3)], skin, melt=0.012, step=0.006)
        for i in range(3):
            tongue(K, g, [(s * 0.036 + (i - 1) * 0.050, -0.165 + abs(i - 1) * 0.015, -0.255), (s * 0.036 + (i - 1) * 0.054, -0.205, -0.250), (s * 0.036 + (i - 1) * 0.055, -0.230, -0.285)], 0.020, bone, 0.8, n=10, seg=10)
        g['swing'] = s > 0
        legs.append(g)
    return body, arms, legs


# A beast of white stone with a furnace in its throat.
def haetae(K):
    fur = gouache(K, 'fur', '8a96cc', 'f6f0e6', 'ffffff', 0.0, 0.70, 'ffffff', '3a4288', rough=0.75, stroke=0.12, line=0.35)
    mug = gouache(K, 'mug', '8a96cc', 'f6f0e6', 'ffffff', 0.0, 0.70, 'ffffff', '3a4288', rough=0.6, stroke=0.08, line=0.35, art=prints.warden(), back=0.0)
    scale = gouache(K, 'scale', '08183c', '14548c', '3aa8d8', 0.0, 0.9, 'b8f0ff', '040a20', rough=0.35)
    fire = flare(K, 'fire', 'fff6c0', 'ffb52e', 'ff5a14', 0.35, 1.25, 1.35, 'a82a06')
    core = flare(K, 'core', 'ffffff', 'fff2a0', 'ffc040', 0.40, 1.15, 1.7, 'ff9a20', strand=0.1)
    bone, gold = gouache(K, 'bone', 'd8b48c', 'fffaf0', 'ffffff', 0.4, 0.8, 'ffffff', '4a1c30', rough=0.4, line=0, stroke=0.05), K.mat('gold', 'f0b23c', rough=0.28, metal=1.0)
    red, claw = gouache(K, 'red', '7a0d1c', 'd52a2a', 'ff6a3c', 0.1, 0.8, 'ffb27a', '25040f', rough=0.7), gouache(K, 'claw', '10183c', '28407c', '5a86c8', 0, 0.2, 'a0d0ff', rough=0.35)
    nose = gouache(K, 'nose', '0a1436', '1c3a78', '4a86c8', 0.55, 0.75, 'a8e0ff', '040818', rough=0.3)
    body = K.empty(K.root, (0, 0, 0.36))
    carve(K, body, [cut(egg((0, -0.12, 0.12), (0.265, 0.255, 0.250)), 90, 1), limb((0, -0.05, 0.10), (0, 0.36, 0.055), 0.195, 0.165), cut(egg((0, 0.37, 0.085), (0.210, 0.195, 0.195)), 80, 3)], fur, melt=0.05, step=0.008)
    for j in range(7):   # plates down the back, laid like roof tiles, every one with a gold lip
        y = -0.02 + j * 0.085
        for i in range(-2, 3):
            a = i * 0.46 + (0.23 if j % 2 else 0)
            r = 0.236 - 0.008 * j
            c = Vector((math.sin(a) * r, y, 0.078 + math.cos(a) * r * 0.92))
            K.ball(tuple(c), 0.072, scale, body, (0.95, 1.05, 0.40), seg=26).rotation_euler = (-0.35, a, 0)
    for s in (-1, 1):   # clouds cut into the shoulder and the haunch
        swirl(K, body, (s * 0.238, -0.150, 0.150), (s * 0.95, -0.30, 0.25), 0.082, 0.017, scale, s, 1.6)
        swirl(K, body, (s * 0.192, 0.395, 0.130), (s * 0.95, 0.10, 0.30), 0.078, 0.016, scale, s, 1.6)
    head = K.empty(body, (0, -0.335, 0.285))
    head['head'] = 1
    skull = [cut(egg((0, 0.05, 0.03), (0.270, 0.230, 0.215)), 110, 1), cut(block((0, -0.115, -0.030), (0.370, 0.26, 0.185), soft=0.080), 90, 2), egg((0, -0.200, 0.085), (0.062, 0.060, 0.075))]
    for s in (-1, 1):
        skull += [limb((s * 0.040, -0.205, 0.122), (s * 0.215, -0.120, 0.205), 0.046, 0.044), cut(egg((s * 0.125, -0.205, -0.040), (0.102, 0.078, 0.066)), 60, 4)]
        skull += [limb((s * 0.050, -0.270, -0.022), (s * 0.130, -0.262, -0.052), 0.030, 0.040)]
    m0 = egg((0, -0.225, -0.110), (0.190, 0.15, 0.115))
    jaw = (lambda P: np.maximum(m0[0](P), P[..., 2] - (-0.084 + 1.5 * P[..., 0] ** 2)), m0[1], m0[2])
    carve(K, head, skull, mug, melt=0.016, step=0.0065, minus=[egg((s * 0.118, -0.225, 0.070), (0.074, 0.062, 0.054), (0, s * -0.35, 0)) for s in (-1, 1)] + [jaw], bite=0.006)
    carve(K, head, [cut(egg((0, -0.130, -0.232), (0.158, 0.142, 0.052)), 70, 7)], mug, step=0.007)
    carve(K, head, [egg((0, -0.285, 0.026), (0.070, 0.044, 0.044)), egg((-0.052, -0.268, 0.012), (0.038, 0.038, 0.030)), egg((0.052, -0.268, 0.012), (0.038, 0.038, 0.030))], nose, melt=0.012, step=0.005, minus=[egg((s * 0.040, -0.310, 0.004), (0.016, 0.022, 0.011)) for s in (-1, 1)])
    K.ball((0, -0.095, -0.140), 0.160, K.mat('maw', '4a0806', rough=0.9), head, (1.0, 0.70, 0.55), seg=30)
    throat = flare(K, 'throat', 'fffbe0', 'ffb020', 'ff5a10', 0.38, 0.58, 1.8)
    for i in range(7):   # what it had for supper
        x = (i - 3) * 0.040
        tongue(K, head, [(x, -0.175 + 2 * x * x, -0.215), (x * 1.1, -0.205 + 2 * x * x, -0.165), (x + (0.014 if i % 2 else -0.014), -0.200 + 2 * x * x, -0.115 + 0.018 * (i % 2)), (x * 0.9, -0.190 + 2 * x * x, -0.070 + 0.02 * (i % 2))], 0.026, throat, 0.7, belly=0.4)
    lick = gouache(K, 'lick', '8c1440', 'd83c6c', 'ff86a4', 0.30, 0.60, 'ffc0d0', '3a0618', rough=0.22, spec=0.6, stroke=0.04)
    carve(K, head, [egg((0, -0.150, -0.148), (0.078, 0.080, 0.026)), egg((0.004, -0.222, -0.154), (0.084, 0.062, 0.027), (0.15, 0, 0)), egg((0.012, -0.276, -0.176), (0.082, 0.046, 0.032), (0.75, 0, 0.05)), egg((0.022, -0.300, -0.214), (0.070, 0.028, 0.044), (0.10, 0.12, 0.10)), egg((0.036, -0.312, -0.250), (0.050, 0.030, 0.030), (-0.50, 0.2, 0.15))], lick, melt=0.022, step=0.005, minus=[limb((0.002, -0.180, -0.118), (0.010, -0.276, -0.136), 0.010), limb((0.010, -0.286, -0.138), (0.024, -0.336, -0.214), 0.009, 0.004)], bite=0.012)
    for i in range(6):
        x = (i - 2.5) * 0.050
        carve(K, head, [block((x, -0.238 + 1.6 * x * x, -0.100 + 1.5 * x * x), (0.046, 0.034, 0.048), soft=0.014)], bone, step=0.004)
    for s in (-1, 1):
        tongue(K, head, [(s * 0.142, -0.195, -0.070), (s * 0.166, -0.258, -0.112), (s * 0.154, -0.250, -0.215)], 0.032, bone, 0.85)
        tongue(K, head, [(s * 0.105, -0.200, -0.205), (s * 0.118, -0.248, -0.160), (s * 0.108, -0.245, -0.095)], 0.026, bone, 0.85)
        gaze(K, head, (s * 0.116, -0.192, 0.066), 0.060, s, fur, '35e8dc', '06508c', 'fffbea', 0.8, (s * -0.10, -0.05), 0.34, 0.50, 0.30, 1.1)
        # ears like shells, blue inside
        tongue(K, head, [(s * 0.215, 0.00, 0.130), (s * 0.300, -0.030, 0.185), (s * 0.360, -0.020, 0.265), (s * 0.375, 0.02, 0.340)], 0.062, fur, 0.55, belly=0.6)
        tongue(K, head, [(s * 0.235, -0.030, 0.145), (s * 0.305, -0.062, 0.190), (s * 0.355, -0.052, 0.260)], 0.034, scale, 0.45, belly=0.6)
        for z, r in ((-0.045, 0.062), (-0.140, 0.046)):   # curls on the cheek, the way masons cut them
            swirl(K, head, (s * (0.232 + z * 0.12), -0.150, z), (s * 0.72, -0.65, 0.05), r, 0.018, scale, s, 1.5)
        for q in range(3):   # eyebrows are kindling
            tongue(K, head, [(s * (0.012 + 0.055 * q), -0.215 + 0.014 * q, 0.100 + 0.022 * q), (s * (0.040 + 0.055 * q), -0.262 + 0.014 * q, 0.122 + 0.022 * q), (s * (0.092 + 0.055 * q), -0.262 + 0.030 * q, 0.160 + 0.022 * q), (s * (0.130 + 0.064 * q), -0.228 + 0.034 * q, 0.208 + 0.034 * q), (s * (0.150 + 0.076 * q), -0.215 + 0.040 * q, 0.292 + 0.040 * q)], 0.027, fire, 0.75, belly=0.3)
        for q in range(2):   # whiskers of smoke-gold
            tongue(K, head, [(s * 0.110, -0.275, -0.040 - q * 0.016), (s * 0.230, -0.320, -0.055 - q * 0.035), (s * 0.320, -0.270, -0.030 - q * 0.075), (s * 0.420, -0.240, 0.030 - q * 0.110)], 0.012, gold, 0.9, belly=0.2)
    # one horn, wound with rings: it always points at whoever is lying
    tongue(K, head, [(0, -0.110, 0.205), (0, -0.165, 0.325), (0, -0.110, 0.450), (0, -0.030, 0.560)], 0.056, gold, 0.95)
    for q in range(4):
        u = 0.10 + q * 0.15
        K.turned([(0.050 - 0.004 * q, -0.012), (0.068 - 0.005 * q, 0), (0.050 - 0.004 * q, 0.012)], scale if q % 2 else gold, head, (0, -0.128 - 0.024 * math.sin(u * 4.2), 0.225 + q * 0.050), seg=26).rotation_euler = (0.38 - q * 0.20, 0, 0)
    R = random.Random(3)
    for j, (n, r0, l, w, y) in enumerate(((13, 0.245, 0.25, 0.062, 0.04), (12, 0.225, 0.35, 0.074, 0.12), (9, 0.170, 0.45, 0.086, 0.20))):   # the mane, all the way round
        for i in range(n):
            a = (i + 0.5) / n * math.pi * (1.62 - 0.12 * j) - math.pi * (0.31 - 0.06 * j)
            c, d, q = math.cos(a), math.sin(a), l * R.uniform(0.75, 1.15)
            sw = 0.07 if (i + j) % 2 else -0.07
            b = Vector((c * r0, y, 0.03 + d * r0))
            path = [b * 0.85, b + Vector((c * q * 0.42 - d * sw, 0.03, d * q * 0.42 + c * sw)), b + Vector((c * q * 0.55 + d * sw, 0.12, d * q * 0.62 - c * sw)), b + Vector((c * q - d * sw, 0.20 + 0.05 * j, d * q + 0.10))]
            tongue(K, head, path, w * R.uniform(0.9, 1.15), fire, 0.75, belly=0.3)
            e = 1 if i % 2 else -1
            o = Vector((-d * e, 0, c * e)) * w
            tongue(K, head, [path[0], path[1] + o * 0.9 + Vector((0, -0.02, 0)), path[2] + o * 1.3, path[2] + o * 2.0 + Vector((c, 0.6, d)) * 0.08], w * 0.42, fire, 0.75, belly=0.35)
            if j == 0:   # the hot heart of it
                tongue(K, head, [b * 0.95 + Vector((0, 0.02, 0)), b + Vector((c * q * 0.40, 0.030, d * q * 0.40)), b + Vector((c * q * 0.72 + d * sw * 0.5, 0.06, d * q * 0.76))], w * 0.40, core, 0.7, belly=0.4)
    for i in range(17):   # where the face ends and the fire begins
        a = i / 16 * math.pi * 1.50 - math.pi * 0.25
        c, d, q, sw = math.cos(a), math.sin(a), 0.11 + 0.05 * (i % 2), 0.02 if i % 2 else -0.02
        b = Vector((c * 0.228, -0.045, 0.030 + d * 0.186))
        tongue(K, head, [b * 0.80 + Vector((0, 0.02, 0)), b + Vector((c * 0.022, -0.030, d * 0.022)), b + Vector((c * q * 0.7 - d * sw, -0.005, d * q * 0.7 + c * sw)), b + Vector((c * q * 1.3 + d * sw, 0.05, d * q * 1.3 - c * sw))], 0.040, fire, 0.55, belly=0.35)
    for s in (-1, 1):   # and curls on the brow
        swirl(K, head, (s * 0.092, -0.115, 0.212), (s * 0.35, -0.70, 0.62), 0.036, 0.011, scale, s, 1.4)
    for i in range(7):   # and a beard that smoulders
        x = (i - 3) * 0.044
        tongue(K, head, [(x, -0.170 + abs(x) * 0.4, -0.262), (x * 1.2, -0.225 + abs(x) * 0.4, -0.305), (x * 1.1 + 0.01, -0.215 + abs(x) * 0.4, -0.350 + abs(x) * 0.3), (x * 1.4, -0.245 + abs(x) * 0.4, -0.400 + abs(x) * 0.6)], 0.032, fire, 0.7)
    for i in range(7):   # sparks
        a = R.uniform(0.15, 3.0)
        K.ball((math.cos(a) * R.uniform(0.36, 0.60), R.uniform(0.05, 0.3), 0.10 + math.sin(a) * R.uniform(0.36, 0.62)), R.uniform(0.007, 0.013), core, head, (0.8, 0.8, 1.6), seg=12)
    for i in range(7):   # the tail is one more fire
        a = (i - 3) * 0.30
        path = [(0, 0.50, 0.16), (math.sin(a) * 0.10, 0.66, 0.26), (math.sin(a) * 0.30, 0.68, 0.42), (math.sin(a) * 0.12, 0.66, 0.56 - abs(a) * 0.1), (math.sin(a) * 0.36, 0.78, 0.80 - abs(a) * 0.26)]
        tongue(K, body, path, 0.072, fire, 0.75)
        if i % 2:
            tongue(K, body, [path[0], path[1], tuple(Vector(path[2]) + Vector((0, -0.05, -0.04)))], 0.046, core, 0.75)
    # A collar of cord and a bell as big as a melon.
    for q, m in ((0, red), (1, gold), (2, red)):
        K.turned([(0.228, -0.018), (0.252, 0), (0.228, 0.018)], m, body, (0, -0.225 - 0.018 * q, 0.092 - 0.026 * q), seg=44).rotation_euler = (0.95, 0, 0)
    bell = K.empty(body, (0, -0.440, -0.060))
    K.ball((0, 0, 0), 0.082, gold, bell, seg=36)
    K.turned([(0.080, -0.012), (0.092, 0), (0.080, 0.012)], gold, bell, seg=40)
    K.box((0, -0.070, -0.030), (0.090, 0.05, 0.013), claw, bell, bevel=0.004)
    K.ball((0, -0.074, -0.046), 0.013, claw, bell, seg=14)
    legs = []
    for x, y, r in ((-0.185, -0.20, 1.0), (0.185, -0.20, 1.0), (-0.160, 0.36, 0.9), (0.160, 0.36, 0.9)):
        g, s = K.empty(K.root, (x, y, 0.36)), math.copysign(1, x)
        back = y > 0
        carve(K, g, [egg((s * 0.02, 0.0, 0.0), (0.120 * r, 0.135 * r, 0.145 * r)), limb((s * 0.02, 0.02, -0.06), (s * 0.03, 0.01 + 0.05 * back, -0.225), 0.092 * r, 0.074 * r), egg((s * 0.03, -0.035, -0.290), (0.108 * r, 0.130 * r, 0.070))] + [egg((s * 0.03 + q * 0.058, -0.130 * r, -0.297), (0.038, 0.052, 0.045)) for q in (-1, 0, 1)], fur, melt=0.012, step=0.007)
        for q in (-1, 0, 1):
            tongue(K, g, [(s * 0.03 + q * 0.058, -0.165 * r, -0.290), (s * 0.03 + q * 0.064, -0.210 * r, -0.284), (s * 0.03 + q * 0.066, -0.240 * r, -0.335)], 0.022, claw, 0.8, n=10, seg=10)
        K.turned([(0.080 * r, -0.020), (0.094 * r, -0.012), (0.094 * r, 0.012), (0.080 * r, 0.020)], gold, g, (s * 0.03, 0.005 + 0.045 * back, -0.200), seg=30)
        for j in range(3):   # roof tiles run on down the leg
            for i in range(-1 - j % 2, 2):
                a = (i + 0.5 * (j % 2)) * 0.62
                c = Vector((s * math.cos(a) * (0.122 - 0.012 * j) * r + s * 0.022, math.sin(a) * (0.132 - 0.010 * j) * r, 0.070 - 0.066 * j))
                K.ball(tuple(c), 0.050 * r, scale, g, (0.42, 1.0, 1.05), seg=22).rotation_euler = (0, s * 0.18, s * a)
        for q in (-1, 1):
            swirl(K, g, (s * 0.030 + q * 0.048 * r, -0.082 * r + 0.045 * back, -0.150), (q * 0.45, -0.90, 0.10), 0.034, 0.0085, scale, q, 1.35)
        K.ball((s * 0.03, -0.030, -0.352), 0.052, nose, g, (1.15, 0.95, 0.35), seg=24)   # soft underneath, whatever he says
        for q in (-1, 0, 1):
            K.ball((s * 0.03 + q * 0.056, -0.128 * r, -0.335), 0.023, nose, g, (0.95, 1.1, 0.45), seg=18)
        for q in range(5):
            b, k, w = Vector((s * (0.075 - 0.010 * (q % 2)), 0.045 + 0.05 * back, -0.055 - q * 0.036)), 1.0 - 0.10 * abs(q - 2), 0.03 if q % 2 else -0.02
            tongue(K, g, [b, b + Vector((s * 0.05, 0.08, 0.00)), b + Vector((s * 0.02 + w, 0.17 * k, 0.05)), b + Vector((s * 0.10 + w, 0.27 * k, 0.15))], 0.038, fire if q % 2 else core, 0.6, belly=0.3)
        g['swing'] = (x > 0) != back
        legs.append(g)
    return body, [], legs


# The one who pounds the moon.
def rabbit(K):
    fur = gouache(K, 'fur', '9a98cc', 'f6eee6', 'ffffff', 0.05, 1.1, 'ffffff', '2c2850', rough=0.8, stroke=0.12)
    down = gouache(K, 'down', 'd8d2ee', 'fbf6f0', 'ffffff', 0.3, 0.9, 'ffffff', '6a62a8', rough=0.85, stroke=0.06, line=0.2)
    hair = gouache(K, 'hair', '6a50c8', 'c4b0f4', 'f8f0ff', 0.45, 1.20, 'ffffff', '3a2a80', rough=0.45, stroke=0.30, lay=(34.0, 34.0, 1.6), line=0.3)
    silk = gouache(K, 'silk', '150a38', '3a1f86', '6a42c4', 0.0, 0.75, 'b89cff', '0a0420', rough=0.45, art=prints.moonhem(), foil=0.55)
    top = gouache(K, 'top', '8d93b8', 'f4eee4', 'ffffff', 0.3, 0.9, 'ffffff', '2a2a55', rough=0.7, art=prints.faintcloud(1.0, 0.16, 'c2b4f0', 0.05, rows=1))
    cuff = gouache(K, 'cuff', '8d93b8', 'f4eee4', 'ffffff', 0.3, 0.9, 'ffffff', '2a2a55', rough=0.7, art=prints.firehem(1.0, 0.32, '2c1466', 'ffd76a'))
    violet, gold = gouache(K, 'violet', '1c0c4c', '4a28a4', '8a5ce0', 0.2, 0.9, 'd0b4ff', '0a0420', rough=0.5), K.mat('gold', 'f0b23c', rough=0.28, metal=1.0)
    pink, ink = gouache(K, 'pink', 'b0406a', 'f088a4', 'ffc0cc', 0.8, 1.5, 'ffd8e0', '4a1030', line=0), gouache(K, 'ink', '0d0b1c', '1d1a38', '3a3a68', 0.0, 0.9, '7f88c8', '04040c')
    tie = gouache(K, 'tie', '9a1c50', 'ee4a84', 'ff9ab8', 0.1, 0.6, 'ffd0e0', '3a0420', rough=0.55, art=prints.ribbon(0.6, 0.08), foil=0.7)
    shawl = flare(K, 'shawl', 'c8b4ff', 'e4d8ff', 'fff4e0', 0.2, 1.1, 0.80, '7a58e0', strand=0.12, art=prints.ribbon(1.5, 0.13, 'ffc94a', 0.07))
    moon = flare(K, 'moon', 'fffdf0', 'fff0b0', 'ffd86a', 0.2, 1.5, 1.15, 'e0962a', art=prints.craters())
    wood = gouache(K, 'wood', '1a0a12', '45202a', '7a3c30', 0.1, 1.4, 'e09a5c', '0a0408', rough=0.6, stroke=0.5, lay=(24.0, 24.0, 2.2))
    body = K.empty(K.root, (0, 0, 0.30))
    carve(K, body, [egg((0, 0, 0.27), (0.145, 0.125, 0.16))], top, step=0.008)
    cloth(K, body, [((0, 0, 0.335), 0.120, 0.105, 0.01), ((0, 0, 0.20), 0.185, 0.165, 0.03), ((0, 0.01, 0.05), 0.300, 0.275, 0.07), ((0, 0.02, -0.09), 0.400, 0.380, 0.11), ((0, 0.035, -0.170), 0.465, 0.440, 0.12)], silk, 9, 5, 0.020, rag=0.02, inner=violet)
    cloth(K, body, [((0, 0, 0.350), 0.128, 0.112, 0.01), ((0, 0, 0.300), 0.160, 0.142, 0.02), ((0, 0, 0.245), 0.190, 0.170, 0.02)], top, 7, 2, 0.022)
    K.turned([(0.182, -0.012), (0.196, 0.0), (0.182, 0.012)], gold, body, (0, 0, 0.243), seg=60).scale = (1.02, 0.90, 1)
    for s in (-1, 1):   # the collar crosses, violet with a white edge
        band(K, body, [(s * 0.100, 0.07, 0.385), (s * 0.110, -0.050, 0.375), (s * 0.050, -0.145, 0.315), (s * -0.030, -0.172, 0.255)], 0.044, violet, up=(s * 0.8, -0.3, 0.5), thick=0.020)
        band(K, body, [(s * 0.080, 0.06, 0.395), (s * 0.088, -0.055, 0.385), (s * 0.030, -0.146, 0.330), (s * -0.040, -0.176, 0.278)], 0.014, fur, up=(s * 0.8, -0.3, 0.5), thick=0.024)
    for x, c in ((-1, 0.8), (1, -0.6)):   # the long ribbon of the jacket, tied with one loop
        band(K, body, [(0.02, -0.170, 0.265), (0.05 * x, -0.235, 0.18), (0.09 * x + 0.04, -0.320, 0.04), (0.16 * x + 0.10, -0.385, -0.05), (0.26 * x + 0.16, -0.360, -0.12)], lambda t: 0.050 + 0.034 * t, tie, up=(1, 0, 0.2), curl=c)
    band(K, body, [(0.02, -0.180, 0.270), (0.075, -0.225, 0.300), (0.130, -0.205, 0.275), (0.085, -0.215, 0.250), (0.02, -0.185, 0.262)], 0.046, tie, up=(0.1, -0.5, 1), thick=0.014)
    carve(K, body, [egg((0.022, -0.190, 0.265), (0.032, 0.024, 0.028))], pink, step=0.005)
    # A jade moon hangs at her waist, with a tassel.
    n = K.empty(body, (-0.085, -0.225, 0.150))
    K.tube([(0.03, 0.03, 0.10), (0.01, 0.00, 0.05), (0, -0.01, 0.02)], 0.006, gold, n)
    K.ball((0, -0.012, -0.012), 0.036, gouache(K, 'jade', '0a6a5a', '3ac8a0', 'b0ffe0', 0.3, 0.5, 'e0fff4', '02302a', rough=0.25), n, (1, 0.42, 1), seg=26)
    K.ball((0, -0.018, -0.056), 0.014, gold, n, seg=16)
    for i in range(6):
        a = i / 6 * T
        tongue(K, n, [(math.cos(a) * 0.004, -0.020 + math.sin(a) * 0.004, -0.062), (math.cos(a) * 0.016, -0.032 + math.sin(a) * 0.012, -0.10), (math.cos(a) * 0.020, -0.052 + math.sin(a) * 0.012, -0.165)], 0.011, pink, 1.0, tip=0.5, n=10, seg=8)
    # The shawl of somebody who came down from the sky: behind the head, over both arms, and away.
    for s in (-1, 1):
        band(K, body, [(0, 0.260, 0.66), (s * 0.210, 0.235, 0.62), (s * 0.360, 0.120, 0.44), (s * 0.330, -0.020, 0.25), (s * 0.440, 0.060, 0.08), (s * 0.600, 0.190, 0.12), (s * 0.700, 0.330, 0.30), (s * 0.830, 0.420, 0.34)], lambda t: 0.085 + 0.050 * math.sin(t * math.pi), shawl, up=(0, 0.3, 1), n=110, curl=s * 1.1, thick=0.010)
    head = K.empty(body, (0, -0.035, 0.555))
    head['head'] = 1
    skull = [egg((0, 0.01, 0.030), (0.214, 0.200, 0.190)), egg((0, -0.150, -0.058), (0.070, 0.075, 0.052)), egg((0, -0.120, -0.108), (0.070, 0.070, 0.048)), limb((0, -0.150, 0.100), (0, -0.196, -0.010), 0.030, 0.034)] + [egg((s * 0.100, -0.092, -0.050), (0.098, 0.096, 0.080)) for s in (-1, 1)]
    carve(K, head, skull, fur, melt=0.035, step=0.0065, minus=[egg((s * 0.106, -0.226, 0.020), (0.062, 0.055, 0.052), (0, s * -0.12, 0)) for s in (-1, 1)] + [limb((s * 0.004, -0.224, -0.062), (s * 0.044, -0.212, -0.076), 0.0045, 0.0035) for s in (-1, 1)] + [limb((0, -0.232, -0.040), (0, -0.226, -0.062), 0.0045)], bite=0.005)
    K.ball((0, -0.226, -0.030), 0.021, pink, head, (1.35, 0.8, 0.8), seg=20)
    rouge = K.mat('rouge', 'f0386a', rough=0.7)
    for s in (-1, 1):   # long eyes with red at the corners, half awake and not impressed
        gaze(K, head, (s * 0.098, -0.172, 0.020), 0.065, s, fur, 'ffb81e', 'c4380a', 'fffaf0', 0.55, (s * -0.06, -0.04), 0.30, 0.20, 0.38, 1.0, (1.08, 0.60, 1.04), 1.11)
        band(K, head, [(s * 0.036, -0.226, 0.020), (s * 0.070, -0.236, 0.050), (s * 0.120, -0.222, 0.062), (s * 0.170, -0.176, 0.058), (s * 0.220, -0.125, 0.088)], lambda t: 0.006 + 0.012 * math.sin(min(1, t * 1.1) * math.pi), ink, up=(0, -0.3, 1), thick=0.014)
        tongue(K, head, [(s * 0.160, -0.178, 0.022), (s * 0.196, -0.148, 0.040), (s * 0.238, -0.098, 0.105)], 0.020, rouge, 0.4)
        for q in range(2):   # lashes
            tongue(K, head, [(s * (0.150 + q * 0.018), -0.196 + q * 0.016, 0.060), (s * (0.174 + q * 0.020), -0.196 + q * 0.018, 0.078), (s * (0.196 + q * 0.022), -0.180 + q * 0.020, 0.108)], 0.009, ink, 0.8, n=10, seg=8)
        tongue(K, head, [(s * 0.055, -0.212, 0.104), (s * 0.095, -0.206, 0.128), (s * 0.140, -0.178, 0.118)], 0.015, ink, 0.6)
        for q in range(4):   # cheek fur
            tongue(K, head, [(s * 0.150, -0.070 + q * 0.02, -0.030 - q * 0.028), (s * 0.206, -0.080 + q * 0.02, -0.060 - q * 0.032), (s * (0.250 - q * 0.016), -0.060 + q * 0.03, -0.105 - q * 0.034)], 0.034, fur, 0.6)
        for q in range(5):   # long locks, brushed until they shine, down past the collar
            k, l = 0.022 * (q - 2), (0.46, 0.56, 0.50, 0.60, 0.44)[q]
            tongue(K, head, [(s * 0.095, -0.060 + 0.03 * q, 0.180), (s * (0.232 + 0.004 * q), -0.075 + 0.035 * q, 0.080), (s * (0.226 + k), -0.085 + 0.030 * q, -l * 0.40), (s * (0.176 + k), -0.105 + 0.032 * q, -l * 0.72), (s * (0.262 + k * 2), -0.130 + 0.036 * q, -l)], 0.040, hair, 0.42, n=28, seg=12, belly=0.35)
    for i in range(30):   # and down her back, nearly to the hem
        row = i // 15
        a = ((i % 15) - 7 + 0.5 * row) / 7 * 1.42
        c, d, k = math.sin(a), math.cos(a), 0.05 if i % 2 else -0.04
        l = 0.66 - 0.10 * abs(a) + 0.05 * (i % 3)
        tongue(K, head, [(c * 0.05, 0.02 + 0.05 * row, 0.215), (c * 0.265, 0.05 + d * (0.270 - 0.02 * row), 0.190), (c * 0.215, 0.04 + d * (0.225 - 0.02 * row), -0.10), (c * 0.130 + k * 0.4, 0.06 + d * 0.215, -l * 0.52), (c * 0.170 - k, 0.12 + d * 0.230, -l * 0.80), (c * 0.250 + k * 1.6, 0.20 + d * 0.230, -l)], 0.046, hair, 0.42, n=30, seg=12, belly=0.35)
    # a crescent on her brow
    crescent = [(math.cos(a) * 0.040, -0.206 + 0.16 * (math.sin(a) * 0.040) ** 2, 0.146 + math.sin(a) * 0.036) for a in [math.pi * (1.0 + 1.0 * i / 12) + 0.0 for i in range(13)]]
    tongue(K, head, crescent[6:], 0.012, gold, 0.8, n=16, belly=0.1), tongue(K, head, crescent[6::-1], 0.012, gold, 0.8, n=16, belly=0.1)
    K.ball((0, -0.208, 0.158), 0.011, rouge, head, seg=14)
    for x1, l in ((-0.105, 0.030), (-0.060, 0.050), (-0.005, 0.040), (0.055, 0.020)):   # a forelock, combed to one side
        tongue(K, head, [(0.045, -0.02, 0.205), (0.040 + x1 * 0.3, -0.110, 0.232), (x1 * 0.8, -0.178, 0.205), (x1 * 1.25, -0.206, 0.196 - l)], 0.040, hair, 0.35, belly=0.4)
    pin = K.empty(head, (0, 0.045, 0.200))   # a moon rising between the ears, in gold, with beads that shiver
    K.turned([(0.070, -0.010), (0.084, 0), (0.070, 0.010)], gold, pin, (0, 0, 0.075), seg=40).rotation_euler = (math.pi / 2, 0, 0)
    K.ball((0, 0, 0.075), 0.070, moon, pin, (1, 0.28, 1), seg=30)
    for i in range(7):
        a = (i - 3) * 0.42
        c, d = math.sin(a), math.cos(a)
        K.tube([(c * 0.080, 0, 0.075 + d * 0.080), (c * 0.120, -0.01, 0.075 + d * 0.120)], 0.004, gold, pin)
        K.ball((c * 0.128, -0.012, 0.075 + d * 0.128), 0.014, pink if i % 2 else gold, pin, seg=14)
    ears = []
    for s in (-1, 1):
        e = K.empty(head, (s * 0.110, 0.04, 0.155))
        q = [(0, 0, -0.03), (s * 0.05, 0.02, 0.22), (s * 0.11, 0.05, 0.42), (s * 0.24, 0.17, 0.50), (s * 0.33, 0.34, 0.40)]
        tongue(K, e, q, 0.088, fur, 0.50, tip=0.02, belly=0.55)
        tongue(K, e, [(x, y - 0.034, z) for x, y, z in q[:4]], 0.050, pink, 0.40, belly=0.55)
        for z in (0.045, 0.085):
            K.turned([(0.080, -0.013), (0.095, 0), (0.080, 0.013)], gold, e, (s * (0.012 + z * 0.2), 0.008, z), seg=36).scale = (1, 0.62, 1)
        K.tube([(s * 0.085, -0.010, 0.040), (s * 0.110, -0.030, -0.010), (s * 0.112, -0.030, -0.050)], 0.004, gold, e)
        K.ball((s * 0.112, -0.030, -0.062), 0.017, rouge, e, (0.8, 0.8, 1.3), seg=16)
        ears.append(e)
    arms = []
    for s in (-1, 1):
        a = K.empty(body, (0.135 * s, -0.01, 0.340))
        carve(K, a, [limb((s * 0.04, -0.01, -0.08), (s * 0.075, -0.150, -0.130), 0.044, 0.040)], fur, step=0.007)
        cloth(K, a, [((s * -0.03, 0, 0.035), 0.075, 0.080, 0.01), ((s * 0.035, 0.0, -0.045), 0.092, 0.092, 0.03), ((s * 0.062, -0.055, -0.125), 0.125, 0.115, 0.06), ((s * 0.080, -0.082, -0.235), 0.170, 0.135, 0.10)], cuff, 5, 6 + s, 0.016, inner=violet)
        arms.append(a)
    hold = grip(K, arms[0], (-0.078, -0.190, -0.135), fur, -1, 0.74, (0.10, -0.62, 0))
    paw(K, arms[1], (0.084, -0.215, -0.120), fur, 1, 0.68, (1.15, 0.35, 0.25), None, 1)   # the other hand is for telling people off
    pest = K.empty(hold, (0, -0.030, 0))
    pest['weapon'] = 1
    K.turned([(0.034, -0.36), (0.028, 0), (0.034, 0.36)], wood, pest, seg=26)
    for s in (-1, 1):   # both ends are the moon
        end = K.empty(pest, (0, 0, s * 0.335))
        end.rotation_euler = (0, 0 if s > 0 else math.pi, 0)
        K.turned([(0.060, 0.0), (0.092, 0.012), (0.110, 0.045), (0.126, 0.110), (0.138, 0.180), (0.140, 0.235), (0.128, 0.285), (0.098, 0.322), (0.052, 0.342), (0, 0.346)], moon, end, seg=60)
        for z, r in ((-0.020, 0.046), (0.022, 0.100), (0.052, 0.114)):
            K.turned([(r - 0.012, -0.013), (r + 0.012, 0), (r - 0.012, 0.013)], gold, end, (0, 0, z), seg=44)
        for i in range(3):   # and something tied to it, for luck
            if s > 0:
                band(K, end, [(-0.045, 0.02 * (i - 1), -0.02), (-0.085 - 0.02 * i, 0.03 * (i - 1), -0.08), (-0.075 - 0.03 * i, 0.05 * (i - 1), -0.17), (-0.130 - 0.04 * i, 0.06 * (i - 1), -0.25 + 0.03 * i)], 0.034, (tie, violet, pink)[i], up=(0, 0.2, 1), curl=0.5)
    legs = []
    for s in (-1, 1):
        g = K.empty(K.root, (s * 0.100, 0, 0.26))
        carve(K, g, [limb((0, 0, 0), (s * 0.01, 0.01, -0.17), 0.066, 0.046), egg((s * 0.012, -0.040, -0.215), (0.060, 0.110, 0.045))], fur, melt=0.03, step=0.007)
        g['swing'] = s > 0
        legs.append(g)
    return body, arms, legs, ears


# A dancer in a laughing mask; the ribbon on his hat never touches the ground.
def sangmo(K):
    ink = gouache(K, 'ink', '0a0818', '1c1838', '3d3a72', 0.0, 1.3, '8c90dc', '04040c', rough=0.55)
    vest = gouache(K, 'vest', '0a0820', '1e1a48', '403c86', 0.3, 0.9, '9a9cf0', '04040c', rough=0.5, art=prints.goldedge(0.86, 0.36), foil=0.75)
    white, gold = gouache(K, 'white', '8d93b8', 'ece6dc', 'ffffff', 0.05, 1.0, 'ffffff', '2a2a55', rough=0.8), K.mat('gold', 'f0b23c', rough=0.28, metal=1.0)
    baji = gouache(K, 'baji', '8088b8', 'ece6dc', 'ffffff', 0.05, 0.6, 'ffffff', '2a2a55', rough=0.8, art=prints.faintcloud(1.3, 0.3, 'b4bfe4', 0.07, rows=2))
    dong = gouache(K, 'dong', '8d93b8', 'ece6dc', 'ffffff', 0.3, 1.0, 'ffffff', '2a2a55', rough=0.7, art=prints.stripes(0.6, 0.36))
    red, blue, sun = gouache(K, 'red', '7a0d1c', 'e02c2c', 'ff6a3c', 0.1, 0.9, 'ffb27a', '25040f', rough=0.7), gouache(K, 'blue', '0a1c6a', '1f55d8', '5aa0ff', 0.1, 0.9, 'a8d0ff', '050a2a', rough=0.7), gouache(K, 'sun', 'a85a08', 'ffbe22', 'ffe880', 0.1, 0.9, 'fff4c0', '3a1a04', rough=0.7)
    ties = [gouache(K, 'r' + n, lo, mi, hi, 0.1, 0.9, ed, sh, rough=0.6, art=prints.ribbon(1.0, 0.09, c), foil=0.6) for n, lo, mi, hi, ed, sh, c in (('red', '7a0d1c', 'e02c2c', 'ff6a3c', 'ffb27a', '25040f', 'ffc94a'), ('blue', '0a1c6a', '1f55d8', '5aa0ff', 'a8d0ff', '050a2a', 'ffd76a'), ('sun', 'a85a08', 'ffbe22', 'ffe880', 'fff4c0', '3a1a04', 'd8262c'))]
    skin = gouache(K, 'skin', '9a5442', 'eaa884', 'ffd8bc', 0.1, 1.0, 'ffeada', '4a1424', stroke=0.08)
    mask = gouache(K, 'mask', 'b8a8cc', 'f8f0e2', 'ffffff', 0.70, 1.00, 'ffffff', '3a1838', rough=0.22, spec=0.6, stroke=0.05, line=0.3, art=prints.laugh(), back=-0.06)   # white lacquer
    hair = gouache(K, 'hair', '05040e', '14112a', '3a387a', 0.3, 1.3, '8a8ee8', '020106', rough=0.32, stroke=0.55, lay=(38.0, 38.0, 1.6), line=0.3)
    grin = K.mat('grin', 'ffb62a', rough=0.6, glow=2.6)
    light = flare(K, 'light', 'fffef4', 'fff6d8', 'ffe49a', 0.6, 2.0, 1.10, 'e8a030', strand=0.1, art=prints.ribbon(4.2, 0.13, 'f0962a', 0.05))
    felt = gouache(K, 'felt', '060509', '14121a', '2c2932', 0.9, 1.4, 'e2bd84', '020203', rough=0.9)   # black, with a warm line round the brim
    body = K.empty(K.root, (0, 0, 0.36))
    carve(K, body, [egg((0, 0, 0.28), (0.185, 0.140, 0.17)), limb((-0.13, 0, 0.36), (0.13, 0, 0.36), 0.082)], white, melt=0.05, step=0.008)
    cloth(K, body, [((0, 0, 0.440), 0.115, 0.100, 0.01), ((0, 0, 0.375), 0.208, 0.143, 0.01), ((0, 0, 0.25), 0.204, 0.170, 0.03), ((0, 0, 0.09), 0.240, 0.200, 0.06)], vest, 6, 3, 0.022, gap=0.55, inner=red)
    cloth(K, body, [((0, 0, 0.12), 0.160, 0.140, 0.02), ((0, 0, 0.0), 0.220, 0.190, 0.05), ((0, 0, -0.10), 0.210, 0.175, 0.06)], baji, 8, 4, 0.02)
    for s in (-1, 1):   # the white collar under the vest
        band(K, body, [(s * 0.085, 0.07, 0.455), (s * 0.092, -0.050, 0.440), (s * 0.045, -0.132, 0.375), (s * -0.025, -0.158, 0.300)], 0.034, white, up=(s * 0.8, -0.3, 0.5), thick=0.024)
    for m, s, q in ((ties[0], 1, 0), (ties[1], -1, 1), (ties[2], 1, 2)):   # three colours tied across him, all of them flying
        z = 0.015 * q
        if q < 2:
            band(K, body, [(s * 0.150, 0.10, 0.445), (s * 0.170, -0.02, 0.465), (s * 0.110, -0.158, 0.370), (-s * 0.020, -0.200, 0.250), (-s * 0.140, -0.180, 0.150), (-s * 0.205, -0.080, 0.100)], 0.070, m, up=(s * 0.6, -0.2, 0.7), thick=0.022)
        tail = (((-0.16, 0.12, 0.10), (-0.32, 0.20, -0.02), (-0.50, 0.20, 0.10), (-0.66, 0.30, 0.02), (-0.84, 0.32, 0.20)), ((0.16, 0.12, 0.115), (0.34, 0.24, 0.00), (0.54, 0.26, 0.16), (0.72, 0.36, 0.06), (0.94, 0.38, 0.26)), ((-0.04, 0.18, 0.13), (0.10, 0.40, 0.04), (-0.02, 0.56, 0.20), (0.14, 0.74, 0.14), (0.06, 0.86, 0.34)))[q]
        band(K, body, tail, lambda t: 0.075 + 0.075 * t, m, up=(0.1, 0.5, 1), curl=(-0.9, 0.9, 1.2)[q], n=80)
        for i in range(5):   # each knot opens like a peony
            b = i / 5 * T
            tongue(K, body, [(-s * 0.150, 0.13 - 0.04 * q, 0.105 + z), (-s * 0.200 + math.cos(b) * 0.030, 0.150 - 0.04 * q, 0.105 + z + math.sin(b) * 0.040), (-s * 0.215 + math.cos(b) * 0.062, 0.165 - 0.04 * q, 0.105 + z + math.sin(b) * 0.075)], 0.030, m, 0.5, tip=0.5, n=10, seg=10)
    cloth(K, body, [((0, 0, 0.155), 0.198, 0.172, 0.01), ((0, 0, 0.120), 0.216, 0.190, 0.02), ((0, 0, 0.085), 0.218, 0.190, 0.02)], sun, 8, 8, 0.024)
    K.ball((0.03, -0.205, 0.120), 0.030, gold, body, (1.2, 0.5, 1), seg=22)
    head = K.empty(body, (0, -0.030, 0.600))
    head['head'], head['face'] = 1, (0.0, -0.180, 0.0)
    # Behind the mask there is somebody young: black hair, tied high, that never quite lands.
    carve(K, head, [egg((0, 0.035, 0.015), (0.172, 0.165, 0.180)), egg((0, 0.02, -0.12), (0.075, 0.075, 0.09))], hair, melt=0.03, step=0.008)
    R = random.Random(5)
    for s in (-1, 1):
        for q in range(6):   # locks beside the face
            y, l = -0.055 + q * 0.040, (0.34, 0.27, 0.36, 0.28, 0.32, 0.24)[q]
            k = 0.035 if q % 2 else -0.015
            tongue(K, head, [(s * 0.120, y * 0.6, 0.130), (s * (0.196 + 0.004 * q), y, 0.040), (s * (0.176 + k), y - 0.010, -l * 0.45), (s * (0.205 + k), y + 0.015, -l * 0.8), (s * (0.275 + k * 2), y + 0.055, -l)], 0.036, hair, 0.45, n=26, seg=12, belly=0.4)
    for q in range(13):   # the tail, swung out behind him
        a, l = (q - 6) / 6, R.uniform(0.80, 1.12)
        b = Vector((0.02 * a, 0.185, 0.020 + 0.020 * (q % 3)))
        tongue(K, head, [b, b + Vector((0.10 + 0.06 * a, 0.17, 0.09)), b + Vector((0.30 + 0.10 * a, 0.28, 0.02 + 0.06 * a)) * l, b + Vector((0.42 + 0.10 * a, 0.36, -0.20 + 0.10 * a)) * l, b + Vector((0.66 + 0.08 * a, 0.40, -0.16 + 0.20 * a)) * l], 0.050, hair, 0.5, n=30, seg=12, belly=0.4)
    for q in range(3):
        K.turned([(0.048, -0.014), (0.064, 0), (0.048, 0.014)], red if q != 1 else gold, head, (0.012 * q, 0.195 + 0.022 * q, 0.035 + 0.008 * q), seg=30).rotation_euler = (1.35, 0, -0.35)
    for x, c in ((-1, 0.8), (1, -0.8)):   # and the ribbon it is tied with
        band(K, head, [(0.02, 0.215, 0.04), (0.10 + 0.05 * x, 0.30, 0.06 + 0.05 * x), (0.24 + 0.05 * x, 0.36, -0.06 + 0.09 * x), (0.40 + 0.04 * x, 0.44, -0.04 + 0.12 * x)], lambda t: 0.034 + 0.024 * t, ties[0], up=(0, 0.3, 1), curl=c, n=40)
    # The mask: white lacquer in two pieces, the way the old ones are, so the jaw laughs by itself.
    lip = lambda P: -0.066 + 3.4 * P[..., 0] ** 2
    wide = (np.array((-1.0, -1, -1)), np.array((1.0, 1, 1)))
    face = [egg((0, -0.070, 0.015), (0.186, 0.112, 0.180)), egg((0, -0.090, -0.070), (0.150, 0.100, 0.120)), limb((0, -0.168, 0.080), (0, -0.218, 0.000), 0.014, 0.027)]
    for s in (-1, 1):
        face += [egg((s * 0.098, -0.146, -0.020), (0.066, 0.052, 0.046), (0, s * 0.35, 0)), limb((s * 0.044, -0.174, 0.112), (s * 0.092, -0.160, 0.138), 0.018, 0.020), limb((s * 0.092, -0.160, 0.138), (s * 0.156, -0.118, 0.112), 0.020, 0.014), egg((s * 0.026, -0.202, -0.010), (0.018, 0.020, 0.014))]
    arc = lambda x0, z0, r, w, up, wide: ((lambda P: np.maximum(np.abs(np.hypot(P[..., 0] - x0, P[..., 2] - z0) - r) - w * np.clip(1.15 - (np.abs(P[..., 0] - x0) / wide) ** 2, 0.05, 1), np.maximum(-up * (P[..., 2] - z0), P[..., 1] + 0.055))), np.array((x0 - r - w, -0.3, z0 - r - w)), np.array((x0 + r + w, 0, z0 + r + w)))
    lines = [limb((s * a, b, c), (s * d, e, f), 0.0050, 0.0022) for s in (-1, 1) for a, b, c, d, e, f in ((0.168, -0.112, 0.050, 0.186, -0.078, 0.070), (0.172, -0.108, 0.030, 0.192, -0.074, 0.036), (0.170, -0.108, 0.010, 0.188, -0.074, 0.002), (0.052, -0.208, 0.000, 0.094, -0.184, -0.036), (0.020, -0.180, 0.142, 0.070, -0.166, 0.158))]
    carve(K, head, face, mask, melt=0.016, step=0.0050, bite=0.005, minus=[arc(s * 0.086, 0.020, 0.048, 0.017, 1, 0.058) for s in (-1, 1)] + [(lambda P: P[..., 2] - lip(P), *wide)] + lines)
    chin = [egg((0, -0.098, -0.112), (0.136, 0.098, 0.086)), egg((0, -0.170, -0.160), (0.052, 0.040, 0.036))]
    carve(K, head, chin, mask, melt=0.02, step=0.0050, bite=0.006, minus=[(lambda P: -0.018 - (P[..., 2] - (-0.106 + 4.6 * P[..., 0] ** 2)), *wide), egg((0, -0.115, -0.075), (0.092, 0.085, 0.050))])
    K.ball((0, -0.050, -0.03), 0.12, K.mat('hollow', '14040c', rough=1.0), head, (1.05, 0.72, 1.15), seg=30)
    for s in (-1, 1):
        x0 = s * 0.086   # whoever is in there is enjoying it
        band(K, head, [(x0 + math.cos(a) * 0.047, -0.147 + 0.9 * abs(x0 + math.cos(a) * 0.047 - s * 0.05) ** 1.5, 0.018 + math.sin(a) * 0.047) for a in [math.pi * (0.10 + 0.80 * i / 8) for i in range(9)]], lambda t: 0.005 + 0.013 * math.sin(math.pi * t), grin, up=(0, 0, 1), thick=0.006, n=30)
        K.ball((s * 0.138, -0.128, -0.050), 0.013, gold, head, seg=16)
        K.tube([(s * 0.138, -0.134, -0.048), (s * 0.140, -0.140, -0.075), (s * 0.124, -0.140, -0.098)], 0.0055, red, head)
        K.tube([(s * 0.165, -0.010, 0.120), (s * 0.194, -0.070, -0.030), (s * 0.120, -0.140, -0.200), (s * 0.030, -0.175, -0.245)], 0.007, red, head)
        for q in range(5):
            u = 0.15 + q * 0.17
            K.ball((s * (0.190 - 0.11 * max(0, u - 0.3)), -0.032 - 0.14 * u, 0.090 - 0.315 * u), 0.014, (red, gold, blue)[q % 3], head, seg=14)
    hat = K.empty(head, (0, 0.055, 0.150))
    hat.rotation_euler = (-0.36, 0.16, 0)
    K.turned([(0, 0.150), (0.080, 0.146), (0.130, 0.118), (0.156, 0.060), (0.164, 0.006), (0.260, -0.006), (0.360, -0.016), (0.364, -0.032), (0.260, -0.030), (0.150, -0.024)], felt, hat, seg=80)
    K.turned([(0.354, -0.034), (0.368, -0.024), (0.354, -0.012)], gold, hat, seg=80)
    K.turned([(0.156, 0.012), (0.170, 0.014), (0.164, 0.055), (0.150, 0.058)], red, hat, seg=60)
    K.turned([(0.022, 0.145), (0.042, 0.162), (0.036, 0.195), (0.012, 0.290), (0, 0.292)], gold, hat, seg=30)
    for i in range(9):
        a = i / 9 * T + 0.3
        c, d = math.cos(a), math.sin(a)
        K.ball((c * 0.165, d * 0.165, 0.036), 0.018, gold, hat, seg=14)
        for q in range(5):
            b = q / 5 * T
            K.ball((c * 0.163 - d * math.cos(b) * 0.021, d * 0.163 + c * math.cos(b) * 0.021, 0.036 + math.sin(b) * 0.021), 0.011, sun if i % 2 else white, hat, seg=10)
    for i in range(3):   # pheasant feathers on one side
        a = -0.5 + i * 0.16
        tongue(K, hat, [(0.150, 0.06, 0.050), (0.215 + i * 0.03, 0.12, 0.170), (0.250 + i * 0.07, 0.22, 0.270 - i * 0.05), (0.330 + i * 0.08, 0.36, 0.280 - i * 0.09)], 0.026, (blue, sun, red)[i], 0.35, belly=0.6)
    # The ribbon: up off the hat and once round the sky.
    pts = [(0.0, 0.0, 0.29)] + [(math.cos(a) * r - 0.10, math.sin(a) * r * 0.9 + 0.05, 0.34 + h) for a, r, h in ((-0.7, 0.13, 0.06), (0.25, 0.27, 0.13), (1.1, 0.42, 0.19), (2.0, 0.57, 0.22), (2.9, 0.69, 0.20), (3.8, 0.76, 0.12), (4.6, 0.82, -0.01), (5.3, 0.88, -0.15), (5.9, 0.96, -0.25), (6.4, 1.06, -0.28))]
    rib = K.empty(hat, (0, 0, 0))
    band(K, rib, pts, lambda t: 0.055 + 0.110 * t, light, up=(0, 0, 1), n=150, curl=1.6, thick=0.010)
    arms = []
    for s in (-1, 1):
        a = K.empty(body, (0.180 * s, 0, 0.375))
        carve(K, a, [limb((s * 0.05, -0.02, -0.14), (s * 0.085, -0.150, -0.175), 0.040, 0.036)], skin, step=0.007)
        cloth(K, a, [((s * -0.03, 0, 0.035), 0.085, 0.085, 0.01), ((s * 0.035, 0.0, -0.045), 0.098, 0.096, 0.03), ((s * 0.060, -0.035, -0.125), 0.106, 0.098, 0.04), ((s * 0.077, -0.095, -0.162), 0.068, 0.064, 0.0)], dong, 6, 6 + s, 0.016)
        for q in range(5):   # wrists bound for a long night
            K.turned([(0.044, -0.011), (0.056 - 0.002 * q, 0), (0.044, 0.011)], ((red, blue)[s > 0], white)[0 < q < 4], a, (s * (0.079 + 0.002 * q), -0.104 - 0.014 * q, -0.165 - 0.003 * q), seg=26).rotation_euler = (1.35, 0, s * 0.12)
        arms.append(a)
    hold = grip(K, arms[0], (-0.090, -0.185, -0.182), skin, -1, 0.72, (0.6, -0.4, 0))
    stick = K.empty(hold, (0, -0.030, 0))
    stick['weapon'] = 1
    K.turned([(0.016, -0.12), (0.016, 0.16), (0.034, 0.20), (0.036, 0.24), (0, 0.262)], sun, stick, seg=22)
    for i in range(3):
        tongue(K, stick, [(0, 0, -0.115), (0.02 * (i - 1), 0.03, -0.17), (0.04 * (i - 1), 0.07, -0.25)], 0.014, red, 0.8, tip=0.5, n=10, seg=8)
    other = grip(K, arms[1], (0.090, -0.185, -0.182), skin, 1, 0.72, (0.3, 0.3, 0))
    drum = K.empty(other, (0.02, -0.075, 0.10))
    drum.rotation_euler = (1.45, 0, 0.10)
    K.turned([(0, 0.040), (0.150, 0.040), (0.175, 0.030), (0.185, 0.0), (0.175, -0.030), (0.150, -0.040), (0, -0.040)], red, drum, seg=60)
    K.turned([(0, 0.046), (0.140, 0.046), (0.150, 0.038)], white, drum, seg=60)
    K.turned([(0.140, 0.040), (0.151, 0.050), (0.162, 0.040)], gold, drum, seg=60)
    for i in range(16):   # laced and studded
        a = i / 16 * T
        c, d = math.cos(a), math.sin(a)
        K.ball((c * 0.168, d * 0.168, 0.037), 0.010, gold, drum, seg=12)
        e = a + T / 32
        K.tube([(c * 0.170, d * 0.170, 0.034), (math.cos(e) * 0.190, math.sin(e) * 0.190, 0.0), (math.cos(a + T / 16) * 0.170, math.sin(a + T / 16) * 0.170, -0.034)], 0.005, white, drum)
    for q, m in enumerate((red, blue, sun)):   # the three-part swirl, painted on the skin of the drum
        v, f = [], []
        for i in range(40):
            t = i / 39
            for k in range(13):
                a = q * T / 3 + t * 1.55 + k / 12 * (T / 3) * (0.98 if t > 0.0 else 1)
                v.append((math.cos(a) * 0.118 * t, math.sin(a) * 0.118 * t, 0.050))
        for i in range(39):
            for k in range(12):
                f.append((i * 13 + k, (i + 1) * 13 + k, (i + 1) * 13 + k + 1, i * 13 + k + 1))
        K.mesh(v, f, m, drum)
    legs = []
    for s in (-1, 1):
        g = K.empty(K.root, (s * 0.100, 0, 0.33))
        cloth(K, g, [((0, 0, 0.02), 0.110, 0.112, 0.02), ((s * 0.015, -0.01, -0.09), 0.124, 0.122, 0.05), ((s * 0.015, 0, -0.17), 0.064, 0.064, 0.02)], baji, 6, 12 + s, 0.018)
        carve(K, g, [limb((s * 0.015, 0, -0.16), (s * 0.015, 0.005, -0.265), 0.055, 0.046)], white, step=0.007)
        for q in range(3):   # ankles bound in his two colours
            K.turned([(0.050 - 0.002 * q, -0.012), (0.063 - 0.002 * q, 0), (0.050 - 0.002 * q, 0.012)], (blue, red)[(s > 0) ^ (q == 1)], g, (s * 0.015, 0.002, -0.180 - q * 0.024), seg=26)
        carve(K, g, [block((s * 0.018, -0.045, -0.295), (0.112, 0.235, 0.075), soft=0.035), limb((s * 0.018, -0.12, -0.290), (s * 0.018, -0.190, -0.240), 0.040, 0.012)], ink, melt=0.03, step=0.007)
        K.turned([(0.052, -0.010), (0.064, 0), (0.052, 0.010)], gold, g, (s * 0.018, 0.0, -0.258), seg=26)
        g['swing'] = s > 0
        legs.append(g)
    return body, arms, legs


# ---- what comes out on a full moon: pale things with one cold light in each. Crimson belongs to danger, so nobody wears it.

def face_up(K, par, at, back):
    g = K.empty(par, at)
    g.rotation_euler = (-back, 0, 0)
    return g


def rags(K, par, n, r, z, long, mat, seed, w=0.05, deep=0.85, drift=0.0):
    R = random.Random(seed)
    for i in range(n):
        a = (i + R.uniform(-0.2, 0.2)) / n * T
        c, d, q = math.cos(a), math.sin(a), long * R.uniform(0.6, 1.2)
        tongue(K, par, [(c * r * 0.9, d * r * deep * 0.9, z), (c * r * 1.05, d * r * deep * 1.05 + drift * 0.3, z - q * 0.4), (c * r * 0.75, d * r * deep * 0.75 + drift * 0.7, z - q * 0.75), (c * r * 0.95 + R.uniform(-0.05, 0.05), d * r * deep + drift, z - q)], w * R.uniform(0.8, 1.2), mat, 0.5)


def crowd(K, look=0):
    body = K.empty(K.root, (0, 0, 0.24))
    pale = gouache(K, 'pale', '5a6aa8', 'd8dcf2', 'ffffff', 0.0, 1.0, 'ffffff', '1a1c48', rough=0.7)
    ink = gouache(K, 'ink', '07060f', '17142c', '37336a', 0.0, 1.0, '7a78c8', '030208', rough=0.5)
    cold = K.mat('cold', '8dffe8', rough=0.6, glow=2.2)
    cord = gouache(K, 'cord', '6a4a2a', 'd0ae70', 'fff0c0', 0.1, 0.5, 'fff8d8', '20140a', rough=0.9)
    if look == 0:   # an egg with nobody in it: no face, and what shows through the crack is lit from inside
        robe = gouache(K, 'robe', '1c1650', '5844a8', '9c86ec', 0.0, 0.6, 'd0c0ff', '0a0828', art=prints.goldedge(1.2, 0.48, 0.03, 0.07, 'b8a4ff', '2a1e6a'))
        slv = gouache(K, 'slv', '1c1650', '5844a8', '9c86ec', 0.0, 0.6, 'd0c0ff', '0a0828', art=prints.firehem(0.6, 0.30, '2a1e6a', 'b8a4ff'))
        cloth(K, body, [((0, 0, 0.26), 0.080, 0.075, 0.01), ((0, 0, 0.16), 0.172, 0.152, 0.03), ((0, 0.02, -0.02), 0.200, 0.180, 0.08), ((0, 0.05, -0.17), 0.262, 0.232, 0.13)], robe, 7, 4, 0.018, rag=0.07, inner=ink)
        for s in (-1, 1):
            band(K, body, [(s * 0.090, 0.02, 0.265), (s * 0.075, -0.110, 0.225), (s * 0.010, -0.165, 0.130), (s * -0.040, -0.180, 0.060)], 0.036, pale, up=(s, -0.3, 0.3), thick=0.018)
        for q in range(2):   # a mourner's rope
            K.turned([(0.186, -0.012), (0.202, 0), (0.186, 0.012)], cord, body, (0, 0.012, 0.030 + q * 0.024), seg=50).scale = (1, 0.90, 1)
        for s in (-1, 1):
            tongue(K, body, [(0.03, -0.180, 0.035), (0.03 + s * 0.02, -0.215, -0.04), (0.03 + s * 0.045, -0.225, -0.13)], 0.013, cord, 1.0, tip=0.7, n=12, seg=8, belly=0.1)
        h = face_up(K, body, (0, -0.02, 0.44), 0.34)
        on = lambda x, z: (x, -0.195 * math.sqrt(max(0, 1 - (x / 0.205) ** 2 - ((z - 0.03) / 0.265) ** 2)), z)
        fine = []   # cracks run down from the break, thinner as they go
        for x0, z0, way in ((-0.075, 0.215, ((-0.020, -0.050), (0.026, -0.040), (-0.030, -0.052), (0.012, -0.050))), (0.010, 0.200, ((0.016, -0.060), (-0.030, -0.040), (0.022, -0.060), (-0.012, -0.062), (0.018, -0.045))), (0.100, 0.180, ((0.018, -0.046), (-0.020, -0.045), (0.022, -0.050)))):
            p, w = (x0, z0), 0.0150
            for q, (dx, dz) in enumerate(way):
                p2 = (p[0] + dx, p[1] + dz)
                fine.append(limb(on(*p), on(*p2), w, w * 0.72))
                if q in (1, 2):
                    fine.append(limb(on(*p2), on(p2[0] + (0.045 if q == 1 else -0.042), p2[1] - 0.012), w * 0.62, w * 0.25))
                p, w = p2, w * 0.74
        shell = gouache(K, 'shell', '8c92cc', 'f4ecec', 'ffffff', 0.35, 1.0, 'ffffff', '2a2c60', rough=0.35, spec=0.5, stroke=0.06)
        teeth = lambda P: 0.168 + 0.030 * np.abs(((np.arctan2(P[..., 1], P[..., 0]) / math.pi * 5.5 + 0.2) % 1.0) * 2 - 1) + 0.022 * np.sin(np.arctan2(P[..., 1], P[..., 0]) * 2 + 0.6)   # a broken edge
        crown = (lambda P: teeth(P) - P[..., 2], np.array((-1.0, -1, 0)), np.array((1.0, 1, 1)))
        carve(K, h, [egg((0, 0, 0.03), (0.205, 0.195, 0.265))], shell, step=0.0055, minus=fine + [crown], bite=0.004)
        glow = flare(K, 'yolk', 'f2fffc', '74f0e4', '3a62e8', 0.78, 1.42, 1.7, '2a4ad0', strand=0.16)
        inside = K.mat('inside', '9cfff0', rough=0.6, glow=2.4)
        carve(K, h, [egg((0, 0, 0.03), (0.1992, 0.1892, 0.2590))], inside, step=0.008, minus=[(lambda P: teeth(P) - 0.018 - P[..., 2], crown[1], crown[2])])
        slip = gouache(K, 'slip', 'c8a05c', 'f8e4a4', 'fffbe0', 0.4, 1.0, 'ffffff', '3a2810', rough=0.8, art=prints.charm(0.30, 0.088))   # somebody tried
        band(K, h, [(lambda p: (p[0], p[1] - 0.006, p[2]))(on(0.028 - 0.10 * q * 0.2, 0.150 - 0.062 * q)) for q in range(4)] + [(-0.052, -0.232, -0.092), (-0.066, -0.268, -0.118)], 0.088, slip, up=(1, 0, 0.32), thick=0.005, n=40)
        R = random.Random(2)
        for i in range(8):   # bits of shell that have not come down yet
            a, l = i / 8 * T + R.uniform(-0.3, 0.3), R.uniform(0.27, 0.40)
            r = R.uniform(0.15, 0.24)
            K.box((math.sin(a) * r, math.cos(a) * r * 0.8, l), (R.uniform(0.030, 0.060), R.uniform(0.025, 0.045), 0.010), shell, h, (R.uniform(0, 3), R.uniform(0, 3), 0), bevel=0.003, seg=1)
        K.plume = K.empty(h, (0, 0.02, 0.150))   # bake.py stands it up again when we look from behind
        for i in range(7):   # and what gets out: one long breath with small ones round it
            k, w = (1.0, 0.50, 0.42, 0.62, 0.34, 0.40, 0.30)[i], (0.060, 0.034, 0.030, 0.036, 0.026, 0.028, 0.024)[i]
            a = i * 0.9 + 0.3
            c, d, sw = math.cos(a) * 0.085 * (i > 0), math.sin(a) * 0.070 * (i > 0), (0.13 if i % 2 else -0.13) * (k if i else 1)
            tongue(K, K.plume, [(c, d - 0.02, -0.010), (c * 1.7 + sw * 0.3, d * 1.3 - 0.02, 0.12), (c * 1.4 - sw * 2.2, d + 0.01, 0.14 + 0.20 * k), (c + sw * 3.0, d + 0.06, 0.15 + 0.32 * k), (c - sw * 2.2, d + 0.11, 0.13 + 0.54 * k), (c + sw * 0.9, d + 0.15, 0.15 + 0.62 * k)], w, glow, 0.6, n=34, seg=12, belly=0.35)
        arms = []
        for s in (-1, 1):
            a = K.empty(body, (s * 0.11, -0.02, 0.20))
            cloth(K, a, [((0, 0, 0.03), 0.055, 0.055, 0.01), ((s * 0.08, -0.05, -0.02), 0.070, 0.065, 0.03), ((s * 0.15, -0.13, -0.04), 0.085, 0.075, 0.07), ((s * 0.17, -0.18, -0.14), 0.098, 0.064, 0.10)], slv, 5, s + 4, 0.014, rag=0.03, inner=ink)
            paw(K, a, (s * 0.165, -0.215, -0.120), shell, s, 0.52, (2.2, 0, s * 0.2), None, -1)
            arms.append(a)
        return body, arms, []
    if look == 1:   # a bachelor who died waiting, laid out in hemp: a hat too wide and black as ink, and a smile under it
        coat = gouache(K, 'coat', '948a94', 'd8cdb8', 'fff8e6', 0.0, 0.7, 'fffdf2', '241a2c', art=prints.faintcloud(1.2, 0.5, 'f6ead0', 0.075))
        weave = gouache(K, 'weave', '05060f', '1a1c34', '4a4e80', 0.0, 0.7, '9aa8e0', '020208', rough=0.5)
        slv = gouache(K, 'slv', '948a94', 'd8cdb8', 'fff8e6', 0.0, 0.7, 'fffdf2', '241a2c', art=prints.firehem(0.8, 0.36, '2a2440', 'a89cc0'))
        cloth(K, body, [((0, 0, 0.33), 0.085, 0.080, 0.01), ((0, 0, 0.24), 0.185, 0.150, 0.03), ((0, 0.01, 0.05), 0.180, 0.160, 0.07), ((0, 0.05, -0.15), 0.270, 0.230, 0.13)], coat, 7, 9, 0.018, rag=0.08, inner=ink)
        for s in (-1, 1):
            band(K, body, [(s * 0.085, -0.02, 0.33), (s * 0.055, -0.140, 0.26), (s * -0.02, -0.175, 0.15)], 0.040, pale, up=(s, -0.3, 0.3), thick=0.018)
        band(K, body, [(-0.19, 0.02, 0.115), (-0.13, -0.135, 0.110), (0.0, -0.182, 0.105), (0.13, -0.135, 0.110), (0.19, 0.02, 0.115)], 0.030, cord, up=(0, 0, 1), thick=0.018)
        for x, c in ((-1, 0.7), (1, -0.5)):   # a belt he tied for a wedding
            band(K, body, [(0.02, -0.190, 0.105), (0.02 + 0.03 * x, -0.230, 0.03), (0.02 + 0.05 * x, -0.250, -0.07), (0.02 + 0.09 * x, -0.240, -0.13)], lambda t: 0.028 + 0.014 * t, cord, up=(1, 0, 0.2), curl=c)
        h = face_up(K, body, (0, -0.03, 0.46), 0.42)
        carve(K, h, [egg((0, 0, 0), (0.152, 0.146, 0.168)), limb((-0.045, -0.118, 0.062), (-0.112, -0.080, 0.100), 0.032), limb((0.045, -0.118, 0.062), (0.112, -0.080, 0.100), 0.032), egg((0, -0.142, -0.010), (0.018, 0.028, 0.030))] + [egg((s * 0.088, -0.108, -0.030), (0.042, 0.036, 0.028)) for s in (-1, 1)], ink, melt=0.02, step=0.006)
        lamp = flare(K, 'lamp', 'e8fffa', '9cfff0', '58f0e0', 0.45, 0.85, 2.5, '38d8d8', strand=0.08)
        for s in (-1, 1):
            tongue(K, h, [(s * 0.024, -0.150, 0.014), (s * 0.062, -0.158, 0.032), (s * 0.104, -0.128, 0.058), (s * 0.128, -0.096, 0.094)], 0.023, lamp, 0.7, belly=0.6)
            K.ball((s * 0.060, -0.172, 0.028), 0.0085, ink, h, (0.8, 0.8, 1.5), seg=12)
        band(K, h, [(-0.118, -0.098, -0.020), (-0.098, -0.120, -0.052), (-0.052, -0.150, -0.090), (0.0, -0.160, -0.104), (0.052, -0.150, -0.090), (0.098, -0.120, -0.052), (0.118, -0.098, -0.020)], lambda t: 0.006 + 0.052 * math.sin(math.pi * t) ** 0.8, lamp, up=(0, 0.2, 1), thick=0.016)
        for i in range(9):
            x = (i - 4) * 0.022
            K.box((x, -0.168 + 3.4 * x * x, -0.100 + 5.2 * x * x), (0.0055, 0.010, 0.062), ink, h, bevel=0)
        K.box((0, -0.166, -0.100), (0.150, 0.006, 0.0045), ink, h, bevel=0)
        hat = K.empty(h, (0, 0.045, 0.115))
        hat.rotation_euler = (-0.24, 0.16, 0)
        felt = gouache(K, 'felt', '05060f', '161830', '444a80', 0.70, 1.05, '94a4e0', '020208', rough=0.5, stroke=0.12)
        for r, z in ((0.160, 0.0085), (0.205, 0.0062), (0.250, 0.0015)):   # half the crowd is only ever seen as hats: woven rings,
            K.turned([(r - 0.005, z - 0.004), (r, z + 0.004), (r + 0.005, z - 0.004)], weave, hat, seg=90)
        K.ball((0, 0, 0.212), 0.058, cold, hat, (1, 1, 0.14), seg=24)   # a crown worn through, with his light coming out of it,
        for i in range(7):
            a = i / 7 * T + 0.2
            tongue(K, hat, [(math.sin(a) * 0.092, -math.cos(a) * 0.092, 0.205), (math.sin(a) * 0.070, -math.cos(a) * 0.070, 0.222), (math.sin(a + 0.25) * 0.030, -math.cos(a + 0.25) * 0.030, 0.220 + 0.012 * (i % 2))], 0.017, felt, 0.5, n=10, seg=8, belly=0.2)
        for a0, turn in ((0.9, 1), (3.7, -1)):   # and splits in the brim that let it through
            pts = [(math.sin(a0 + turn * w) * r, -math.cos(a0 + turn * w) * r, 0.012 - 0.10 * max(0, r - 0.23)) for r, w in ((0.304, 0.0), (0.268, 0.20), (0.246, -0.02), (0.206, 0.26), (0.182, 0.04), (0.140, 0.20))]
            tongue(K, hat, pts, 0.0095, cold, 0.5, n=30, seg=8, tip=0.1, belly=0.1)
        K.turned([(0, 0.215), (0.085, 0.212), (0.092, 0.200), (0.110, 0.010), (0.230, 0.004), (0.310, -0.020), (0.314, -0.034), (0.230, -0.012), (0.100, -0.010)], felt, hat, seg=90, dent=lambda p: p * (1 - (0.16 if abs(math.atan2(p.x, -p.y) - 0.9) < 0.17 and math.hypot(p.x, p.y) > 0.25 else 0)))
        K.turned([(0.111, 0.012), (0.118, 0.020), (0.112, 0.050), (0.106, 0.050)], weave, hat, seg=50)
        K.turned([(0.304, -0.036), (0.320, -0.026), (0.304, -0.016)], weave, hat, seg=90, dent=lambda p: p * (1 - (0.16 if abs(math.atan2(p.x, -p.y) - 0.9) < 0.17 else 0)))
        for s in (-1, 1):   # hat strings, beads and all
            for q in range(7):
                u = q / 6
                K.ball((s * (0.150 - 0.105 * u ** 1.6), -0.055 - 0.105 * u, 0.080 - 0.270 * u), 0.012 if q % 2 else 0.015, (cord, weave)[q % 2], h, seg=12)
        arms = []
        for s in (-1, 1):
            a = K.empty(body, (s * 0.145, -0.01, 0.255))
            cloth(K, a, [((0, 0, 0.035), 0.060, 0.062, 0.01), ((s * 0.09, -0.04, -0.03), 0.078, 0.075, 0.04), ((s * 0.16, -0.12, -0.08), 0.110, 0.100, 0.07), ((s * 0.18, -0.16, -0.21), 0.150, 0.100, 0.11)], slv, 5, s + 7, 0.014, rag=0.04, inner=ink)
            paw(K, a, (s * 0.175, -0.205, -0.180), ink, s, 0.62, (2.3, 0, s * 0.2), None, -1)
            arms.append(a)
        return body, arms, []
    # a maiden: her head on one side, hair to the ground, and one eye that has already found you
    gown = gouache(K, 'gown', '5a6ac0', 'dfe2f6', 'ffffff', 0.0, 0.6, 'ffffff', '2a2c68', rough=0.7, art=prints.goldedge(1.1, 0.48, 0.02, 0.08, '9cb0f0', 'b8c4f4'))
    slv = gouache(K, 'slv', '5a6ac0', 'dfe2f6', 'ffffff', 0.0, 0.6, 'ffffff', '2a2c68', rough=0.7, art=prints.firehem(0.6, 0.34, 'b8c4f4', '6a80dc'))
    hair = gouache(K, 'hair', '1a1040', '1a1434', '4c4294', 0.0, 1.0, '8a80ec', '020106', rough=0.30, stroke=0.6, lay=(38.0, 38.0, 1.6), line=0.35)
    bow = gouache(K, 'bow', '1a5a9a', '4ab8e0', 'b0f4ff', 0.1, 0.7, 'e0ffff', '06183c', rough=0.5, art=prints.ribbon(0.7, 0.07, 'f0fbff'))
    cloth(K, body, [((0, 0, 0.335), 0.055, 0.052, 0.01), ((0, 0, 0.275), 0.128, 0.098, 0.02), ((0, 0.005, 0.12), 0.120, 0.108, 0.05), ((0, 0.03, -0.02), 0.165, 0.150, 0.09), ((0.01, 0.07, -0.17), 0.268, 0.240, 0.15)], gown, 9, 9, 0.014, rag=0.12, inner=ink)
    for s in (-1, 1):
        band(K, body, [(s * 0.058, 0.02, 0.350), (s * 0.052, -0.080, 0.295), (s * -0.012, -0.112, 0.205)], 0.028, slv, up=(s, -0.3, 0.3), thick=0.016)
    for x, c in ((-1, 0.9), (1, -0.7)):   # the ribbon at her breast, still tied
        band(K, body, [(0.0, -0.118, 0.205), (0.030 * x, -0.165, 0.13), (0.045 * x + 0.02, -0.195, 0.03), (0.080 * x + 0.03, -0.215, -0.07)], lambda t: 0.026 + 0.020 * t, bow, up=(1, 0, 0.2), curl=c, n=40)
    h = face_up(K, body, (0.012, -0.045, 0.480), 0.36)
    h.rotation_euler = (-0.36, 0.24, 0.06)
    face = gouache(K, 'face', '8c96d0', 'eef0fc', 'ffffff', 0.4, 0.9, 'ffffff', '2a2c68', rough=0.4, stroke=0.04)
    carve(K, h, [egg((0, 0, 0.005), (0.134, 0.130, 0.150)), egg((0, -0.050, -0.088), (0.078, 0.078, 0.074)), egg((0.004, -0.128, -0.036), (0.012, 0.016, 0.018))], face, melt=0.03, step=0.006, minus=[egg((0.060, -0.142, 0.014), (0.054, 0.046, 0.046)), limb((-0.012, -0.122, -0.092), (0.030, -0.118, -0.086), 0.0055, 0.003)])
    gaze(K, h, (0.060, -0.106, 0.014), 0.052, 1, face, '58f4e0', '0a5a90', 'f0fffc', 0.0, (-0.1, -0.12), 0.20, 0.10, 0.30, 2.1, (1.12, 0.62, 0.94), 1.14)
    for q in range(3):   # lashes, and a tear that has been falling for a hundred years
        tongue(K, h, [(0.088 + q * 0.012, -0.142 + q * 0.012, 0.044 - q * 0.004), (0.108 + q * 0.013, -0.140 + q * 0.014, 0.056), (0.122 + q * 0.014, -0.126 + q * 0.016, 0.074 - q * 0.006)], 0.007, ink, 0.8, n=10, seg=8)
    tongue(K, h, [(0.066, -0.136, -0.030), (0.068, -0.134, -0.058), (0.066, -0.122, -0.088)], 0.0075, cold, 0.6, tip=0.5, n=12, seg=8, belly=0.8)
    R = random.Random(4)
    carve(K, h, [egg((0, 0.030, 0.045), (0.160, 0.158, 0.150))], hair, step=0.007, minus=[egg((0.062, -0.19, -0.035), (0.088, 0.16, 0.128))])
    for i in range(40):   # it parts on one side, lies close to the skull, and only comes loose below the shoulder
        a = i / 40 * T + R.uniform(-0.05, 0.05)
        c, d = math.cos(a), math.sin(a)
        if d < -0.30 and -0.30 < c < 0.86: continue   # the one place you can see in
        l, k = R.uniform(0.52, 0.72) * (0.86 if d < -0.2 else 1.0), R.uniform(-0.05, 0.05)
        out = 0.13 * R.random() + (0.10 if d > 0 else 0.02)
        tongue(K, h, [(-0.030 + c * 0.03, d * 0.05 + 0.02, 0.196), (c * 0.186, d * 0.176 + 0.02, 0.125), (c * 0.176, d * 0.170 + 0.02, -0.06), (c * 0.140 + k, d * 0.150 + 0.03, -l * 0.50), (c * 0.175 - k, d * 0.180 + 0.04, -l * 0.78), (c * (0.180 + out) + k * 2, d * (0.17 + out) + 0.08, -l)], R.uniform(0.026, 0.044), hair, 0.42, n=30, seg=12, belly=0.35)
    for q in range(9):   # the heavy side falls across the face
        x, l = -0.118 + q * 0.0155, 0.40 + 0.05 * math.sin(q * 2.1)
        tongue(K, h, [(-0.030, -0.040, 0.192), (x * 1.08 - 0.004, -0.128 - 0.02 * (q > 2), 0.130), (x, -0.150 - 0.010 * (q > 2), 0.0), (x - 0.010, -0.140, -l * 0.45), (x + 0.012, -0.165, -l * 0.75), (x - 0.030 + 0.012 * q, -0.185, -l)], 0.020, hair, 0.5, n=30, seg=10, belly=0.35)
    for s in (-1, 1):   # a comb nobody took back
        tongue(K, h, [(-0.080 + s * 0.030, -0.070, 0.178), (-0.080 + s * 0.050, -0.076, 0.206), (-0.080 + s * 0.070, -0.070, 0.198)], 0.016, bow, 0.6, tip=0.3, n=12, seg=10)
    K.ball((-0.080, -0.078, 0.186), 0.015, cold, h, seg=14)
    for s in (-1, 1):   # and at the back, the long ribbon an unmarried girl wears
        tongue(K, h, [(-0.010 + s * 0.012, 0.212, 0.010), (-0.010 + s * 0.080, 0.232, 0.052), (-0.010 + s * 0.122, 0.226, 0.004), (-0.010 + s * 0.060, 0.226, -0.020)], 0.034, bow, 0.5, n=20, seg=12, belly=0.6)
        band(K, h, [(-0.010 + s * 0.010, 0.222, 0.0), (-0.010 + s * 0.034, 0.250, -0.14), (-0.004 + s * 0.030, 0.262, -0.30), (0.010 + s * 0.072, 0.300, -0.46)], lambda t: 0.040 + 0.036 * t, bow, up=(1, 0, 0), curl=s * 0.5, n=40)
    K.ball((-0.010, 0.226, 0.008), 0.026, cold, h, (1, 0.7, 1), seg=16)
    arms = []
    for s in (-1, 1):
        a = K.empty(body, (s * 0.098, -0.02, 0.262))
        cloth(K, a, [((0, 0, 0.025), 0.044, 0.044, 0.01), ((s * 0.055, -0.070, -0.030), 0.050, 0.050, 0.03), ((s * 0.105, -0.160, -0.050), 0.066, 0.062, 0.05), ((s * 0.130, -0.205, -0.160), 0.086, 0.050, 0.09), ((s * 0.150, -0.205, -0.300), 0.112, 0.050, 0.13)], slv, 5, s + 7, 0.011, rag=0.07, inner=ink)
        paw(K, a, (s * 0.110, -0.248, -0.050), face, s, 0.56, (1.75, 0.15 * s, 0), cold, -1)
        arms.append(a)
    return body, arms, []


# All shoulders. The face is a mask somebody nailed on, and it did not help.
def brute(K, look=0):
    hide = gouache(K, 'hide', '26060a', '7c1c18', 'cc4e30', 0.0, 1.0, 'ff9c68', '10020a', stroke=0.50, lay=(15.0, 15.0, 3.4))
    tuft = gouache(K, 'tuft', '1c040a', '741a14', 'e0603a', 0.4, 1.35, 'ffb47c', '0a0206', rough=0.45, stroke=0.5, lay=(24.0, 24.0, 2.0))
    mark = K.mat('mark', 'ffcf5a', rough=0.6, glow=1.1)
    ink = gouache(K, 'ink', '0c0408', '34100f', '8a3020', 0.0, 1.1, 'd87048', '050104', rough=0.4, stroke=0.5, lay=(24.0, 24.0, 2.0))
    mask = gouache(K, 'mask', 'a07a78', 'f2e0c0', 'fffaf0', 0.35, 0.90, 'ffffff', '2c1428', rough=0.38, spec=0.5, stroke=0.20, lay=(30.0, 30.0, 2.4), art=prints.scowl(), back=-0.02)
    bone = gouache(K, 'bone', 'a88868', 'f4e6cc', 'ffffff', 0.0, 1.0, 'ffffff', '2c1a28', rough=0.4, stroke=0.05)
    paint = gouache(K, 'paint', '1c0608', '5a1410', 'a83420', 0.3, 0.9, 'e87048', '0a0204')
    cold, rope = K.mat('cold', 'ffd468', rough=0.6, glow=2.2), gouache(K, 'rope', '5a3a20', 'd0a860', 'ffe8ac', 0.1, 0.8, 'fff4d0', '1c1008', rough=0.9)
    slip = gouache(K, 'slip', 'b0905c', 'f4e4b4', 'fffbe0', 0.2, 0.9, 'ffffff', '3a2810', rough=0.8, art=prints.charm())
    iron = K.mat('iron', '4a5070', rough=0.36, metal=1.0, bump=(12, 0.3))
    body = K.empty(K.root, (0, 0, 0.36))
    chest = [egg((s * 0.115, -0.155, 0.170), (0.135, 0.075, 0.100), (0.2, 0, s * -0.2)) for s in (-1, 1)]
    carve(K, body, [cut(egg((0, 0.09, 0.24), (0.390, 0.280, 0.265)), 130, 1), limb((-0.32, 0.02, 0.28), (0.32, 0.02, 0.28), 0.175), cut(egg((0, 0.02, -0.02), (0.235, 0.200, 0.200)), 90, 3)] + chest, hide, melt=0.045, step=0.010)
    R = random.Random(6)
    for i in range(78):   # a mane like a burnt forest, combed back by the wind he makes
        row = i // 13
        a, y = ((i % 13) - 6 + 0.5 * (row % 2)) / 6 * 1.45, -0.13 + row * 0.085
        b = Vector((math.sin(a) * 0.370, y, 0.24 + math.cos(a) * 0.245))
        o = Vector((math.sin(a), 0.10, math.cos(a))).normalized()
        q, sw = R.uniform(0.17, 0.38) * (0.75 + 0.55 * math.cos(a)), R.choice((-1, 1)) * R.uniform(0.08, 0.17)
        path = [b - o * 0.06, b + o * q * 0.45 + Vector((sw * 0.4, 0.03, 0)), b + o * q * 0.75 + Vector((-sw, 0.17, 0.02)), b + o * q * 0.95 + Vector((sw * 1.3, 0.24, 0.03)), b + o * q * 1.20 + Vector((-sw * 0.4, 0.36, 0.02))]
        w = R.uniform(0.044, 0.066)
        tongue(K, body, path, w, ink if i % 3 else tuft, 0.45, n=26, seg=10, belly=0.35)
        if i % 2:
            tongue(K, body, [path[0], path[1] + Vector((sw * 0.4, 0, 0)), path[2] + Vector((sw * 1.2, 0, 0)), path[2] + Vector((sw * 1.9, 0.03, q * 0.30))], w * 0.45, tuft, 0.5, n=18, seg=8, belly=0.35)
    for i in range(6):   # embers still lit in it
        a = -1.0 + i * 0.4
        K.ball((math.sin(a) * 0.37, 0.10 + 0.05 * (i % 3), 0.26 + math.cos(a) * 0.27), 0.016, cold, body, (1, 1, 1.4), seg=12)
    head = face_up(K, body, (0, -0.255, 0.20), 0.24)
    face = [cut(egg((0, 0, 0), (0.212, 0.110, 0.255)), 150, 3), limb((0, -0.090, 0.085), (0, -0.140, -0.014), 0.028, 0.044)] + [egg((s * 0.038, -0.125, -0.020), (0.026, 0.028, 0.024)) for s in (-1, 1)] + [limb((s * 0.030, -0.105, 0.098), (s * 0.170, -0.055, 0.165), 0.036, 0.026) for s in (-1, 1)] + [egg((s * 0.108, -0.080, -0.045), (0.072, 0.050, 0.060)) for s in (-1, 1)] + [egg((0, -0.070, -0.218), (0.085, 0.060, 0.045))]
    m0 = egg((0, -0.080, -0.128), (0.146, 0.12, 0.074))
    split = [limb((0.05, -0.12, 0.27), (0.085, -0.11, 0.15), 0.012, 0.008), limb((0.085, -0.11, 0.15), (0.045, -0.12, 0.09), 0.008, 0.005), limb((0.085, -0.11, 0.15), (0.15, -0.09, 0.10), 0.007, 0.003)]
    split += [limb((s * (0.150 + 0.006 * q), -0.085, -0.010 - 0.026 * q), (s * 0.190, -0.050, 0.004 - 0.034 * q), 0.006, 0.003) for s in (-1, 1) for q in range(3)] + [limb((x - 0.030, -0.095, 0.150 + q * 0.028), (x + 0.030, -0.095, 0.150 + q * 0.028), 0.005) for x in (-0.03,) for q in range(2)]
    carve(K, head, face, mask, melt=0.014, step=0.006, minus=[egg((s * 0.088, -0.100, 0.055), (0.064, 0.09, 0.044), (0, s * -0.36, 0)) for s in (-1, 1)] + [m0] + split)
    K.ball((0, 0.01, 0.0), 0.165, ink, head, (1.05, 0.42, 1.25), seg=30)
    for s in (-1, 1):
        gaze(K, head, (s * 0.088, -0.058, 0.052), 0.046, s, mask, 'ffd23c', 'c03a04', 'fff2c0', 0.0, (s * -0.18, -0.08), 0.36, 0.55, 0.2, 1.7)
        tongue(K, head, [(s * 0.130, 0.02, 0.170), (s * 0.265, -0.02, 0.265), (s * 0.290, -0.06, 0.420), (s * 0.190, -0.09, 0.550)], 0.060, bone, 0.9)
        for q in range(4):
            u = 0.12 + q * 0.10
            K.turned([(0.052 - 0.004 * q, -0.010), (0.066 - 0.005 * q, 0), (0.052 - 0.004 * q, 0.010)], paint, head, (s * (0.205 + 0.19 * u), 0.002 - 0.06 * u, 0.205 + 0.27 * u), seg=26).rotation_euler = (0.1, s * (0.75 - q * 0.16), 0)
        for q in range(0):
            tongue(K, head, [(s * (0.028 + 0.044 * q), -0.128 + 0.012 * q, 0.112 + 0.020 * q), (s * (0.072 + 0.044 * q), -0.122 + 0.018 * q, 0.142 + 0.020 * q), (s * (0.110 + 0.050 * q), -0.095 + 0.022 * q, 0.190 + 0.026 * q)], 0.022, ink, 0.7, n=14, seg=10)
        K.ball((s * 0.180, -0.050, 0.120), 0.018, iron, head, (1, 0.7, 1), seg=16)   # the nails
        K.ball((s * 0.150, -0.055, -0.150), 0.016, iron, head, (1, 0.7, 1), seg=16)
        tongue(K, head, [(s * 0.105, -0.100, -0.175), (s * 0.135, -0.165, -0.160), (s * 0.140, -0.170, -0.060)], 0.030, bone, 0.85)
    for i in range(6):
        x = (i - 2.5) * 0.040
        tongue(K, head, [(x, -0.085, -0.066 - 1.2 * x * x), (x, -0.110, -0.095 - 1.2 * x * x), (x, -0.100, -0.140 + 1.0 * x * x)], 0.021, bone, 0.8, n=10, seg=10)
        tongue(K, head, [(x + 0.018, -0.080, -0.196 + 2 * x * x), (x + 0.018, -0.110, -0.170 + 2 * x * x), (x + 0.018, -0.100, -0.132 + 2 * x * x)], 0.018, bone, 0.8, n=10, seg=10)
    for i in range(9):   # a beard of straw
        x = (i - 4) * 0.038
        tongue(K, head, [(x, -0.040, -0.215 + 1.4 * x * x), (x * 1.2, -0.100, -0.265 + 1.4 * x * x), (x * 1.1 + 0.01, -0.090, -0.340 - 0.03 * (i % 2) + 2 * x * x)], 0.022, rope, 0.7, n=14, seg=8)
    P = [(-0.37, -0.02, 0.42), (-0.33, -0.17, 0.28), (-0.18, -0.270, 0.060), (0.0, -0.290, -0.03), (0.18, -0.270, 0.060), (0.33, -0.17, 0.28), (0.37, -0.02, 0.42)]
    twist = [Vector(spline(P, t / 60)) for t in range(61)]
    for k in range(3):   # a rope as thick as an arm, the sort they tie round old trees
        K.tube([tuple(p + Vector((math.cos(i * 0.62 + k * T / 3) * 0.020, math.sin(i * 0.62 + k * T / 3) * 0.020 - 0.01, math.sin(i * 0.62 + k * T / 3) * 0.020))) for i, p in enumerate(twist)], 0.024, rope, body)
    for x, y, z in ((-0.300, -0.225, 0.215), (-0.215, -0.275, 0.090), (0.215, -0.275, 0.090), (0.300, -0.225, 0.215)):
        band(K, body, [(x, y - 0.01, z), (x * 1.03, y - 0.045, z - 0.06), (x * 1.02, y - 0.035, z - 0.13), (x * 1.08, y - 0.065, z - 0.20)], 0.066, slip, up=(1, 0, 0), thick=0.008)
    arms = []
    for s in (-1, 1):
        a = K.empty(body, (0.350 * s, 0.0, 0.27))
        carve(K, a, [cut(egg((s * 0.03, 0, 0), (0.185, 0.185, 0.185)), 90, 2), limb((s * 0.06, 0, -0.05), (s * 0.150, 0.0, -0.28), 0.115, 0.095), cut(limb((s * 0.150, 0.0, -0.28), (s * 0.140, -0.12, -0.42), 0.150, 0.112), 90, 4)], hide, melt=0.03, step=0.010)
        paw(K, a, (s * 0.140, -0.185, -0.470), hide, s, 1.62, (2.05, 0, 0), bone, -1)
        for q in range(4):   # the rope goes round his wrists too
            K.turned([(0.110, -0.022), (0.166 - 0.006 * q, 0), (0.110, 0.022)], rope, a, (s * (0.147 - 0.002 * q), -0.040 - 0.024 * q, -0.326 - 0.028 * q), seg=40).rotation_euler = (-0.709, 0, 0)
        for x, l in ((0.05, 0.13), (-0.04, 0.10)):
            band(K, a, [(s * 0.150 + x, -0.180, -0.315), (s * 0.150 + x * 1.3, -0.215, -0.355), (s * 0.150 + x * 1.1, -0.200, -0.355 - l)], 0.050, slip, up=(1, 0, 0), thick=0.007, n=24)
        swirl(K, a, (s * 0.090, -0.158, 0.030), (s * 0.45, -0.85, 0.30), 0.074, 0.0125, mark, s, 1.6)   # marks that light up when he is angry, which is always
        for q in range(3):
            tongue(K, a, [(s * (0.175 + 0.012 * q), -0.110, -0.070 - 0.052 * q), (s * (0.130 + 0.010 * q), -0.148 + 0.012 * q, -0.092 - 0.052 * q), (s * (0.070 + 0.014 * q), -0.120 + 0.010 * q, -0.082 - 0.056 * q)], 0.013, mark, 0.5, n=16, seg=8)
        for i in range(17):   # and the mane runs on down over the shoulder and the elbow
            low = i > 9
            b = -0.9 + (i % 10) / 9 * 2.6 if not low else 0.2 + (i - 10) / 6 * 1.9
            c, d = math.cos(b), math.sin(b)
            p = Vector((s * (0.05 + c * 0.150), d * 0.150, 0.110)) if not low else Vector((s * (0.140 + c * 0.090), 0.02 + d * 0.095, -0.215))
            k = R.uniform(0.85, 1.2)
            tongue(K, a, [p + Vector((-s * c * 0.05, -d * 0.05, 0.04)), p + Vector((s * c * 0.09, d * 0.09, 0.03)) * k, p + Vector((s * c * 0.13, d * 0.15 + 0.02, -0.07)) * k, p + Vector((s * c * 0.17, d * 0.20 + 0.06, -0.10 - 0.04 * (i % 2))) * k], 0.046, ink, 0.45, n=16, seg=10, belly=0.4)
        arms.append(a)
    legs = []
    for s in (-1, 1):
        g = K.empty(K.root, (s * 0.155, 0.05, 0.30))
        carve(K, g, [limb((0, 0, 0), (s * 0.02, 0, -0.18), 0.125, 0.095), egg((s * 0.02, -0.05, -0.245), (0.105, 0.135, 0.060))] + [egg((s * 0.02 + (i - 1) * 0.062, -0.165, -0.262), (0.036, 0.045, 0.036)) for i in range(3)], hide, melt=0.02, step=0.009)
        for i in range(3):
            tongue(K, g, [(s * 0.02 + (i - 1) * 0.062, -0.190, -0.255), (s * 0.02 + (i - 1) * 0.066, -0.230, -0.250), (s * 0.02 + (i - 1) * 0.066, -0.250, -0.290)], 0.022, bone, 0.8, n=10, seg=10)
        g['swing'] = s > 0
        legs.append(g)
    return body, arms, legs


# Up to the waist in water it brought along.
def drowned(K, look=0):
    skin = gouache(K, 'skin', '04323e', '1c948c', '8cecd4', 0.0, 0.8, 'dcfff8', '02141c', rough=0.28, spec=0.5)
    weed = gouache(K, 'weed', '021418', '0c3e40', '2a9484', 0.0, 0.9, '9cf4d8', '010a10', rough=0.22, spec=0.5, stroke=0.6, lay=(38.0, 38.0, 1.6))
    water = gouache(K, 'water', '04283c', '0c6a90', '5cd8ee', -0.02, 0.34, 'e0ffff', '02141e', rough=0.12, spec=0.7, stroke=0.45, lay=(5.0, 5.0, 22.0), rim=0.6)
    foam, leaf = gouache(K, 'foam', '58c8dc', 'd8fbff', 'ffffff', 0.0, 0.30, 'ffffff', '0a5a78', rough=0.4), gouache(K, 'leaf', '0a4a2a', '2a9a50', '9ae87a', 0.0, 0.5, 'e0ffb0', '02200e', rough=0.4)
    body = K.empty(K.root, (0, 0, 0.10))
    wave = lambda p: Vector((p.x * (1 + 0.05 * math.sin(math.atan2(p.y, p.x) * 5)), p.y * 0.92 * (1 + 0.05 * math.sin(math.atan2(p.y, p.x) * 5)), p.z + 0.022 * math.sin(math.atan2(p.y, p.x) * 7 + 1) * min(1, math.hypot(p.x, p.y) / 0.3)))
    K.turned([(0, 0.055), (0.14, 0.050), (0.235, 0.035), (0.292, 0.050), (0.335, 0.105), (0.360, 0.112), (0.372, 0.085), (0.365, 0.030), (0.335, -0.030), (0.280, -0.070), (0, -0.075)], water, body, seg=110, dent=wave)
    for j in range(3):   # foam going round and round
        band(K, body, [(math.cos(a) * (0.30 - 0.055 * u), math.sin(a) * (0.30 - 0.055 * u) * 0.92, 0.072 - 0.010 * u + 0.010 * math.sin(a * 7)) for u, a in ((k / 5, j * T / 3 + k * 0.42) for k in range(6))], lambda t: 0.004 + 0.020 * math.sin(t * math.pi), foam, up=(0, 0.3, 1), thick=0.010)
    R = random.Random(12)
    for i in range(15):   # the splash it stands in
        a = i / 15 * T + R.uniform(-0.1, 0.1)
        c, d, q = math.cos(a), math.sin(a) * 0.92, R.uniform(0.10, 0.22) * (0.75 if math.sin(a) < -0.6 else 1)
        tongue(K, body, [(c * 0.315, d * 0.315, 0.02), (c * 0.352, d * 0.352, 0.085), (c * 0.385, d * 0.385, 0.085 + q * 0.6), (c * 0.350 - d * 0.03, d * 0.350 + c * 0.03, 0.085 + q)], 0.034, water, 0.6, belly=0.2)
        K.ball((c * R.uniform(0.36, 0.42), d * R.uniform(0.36, 0.42), 0.12 + q * R.uniform(0.9, 1.3)), R.uniform(0.008, 0.017), foam, body, (0.85, 0.85, 1.2), seg=14)
    for x, y, r, t in ((-0.235, -0.165, 0.062, 0.3), (0.205, -0.205, 0.050, 1.4)):   # duckweed that came along
        K.turned([(0, 0.004), (r * 0.9, 0.010), (r, 0.002), (r * 0.9, -0.004), (0, -0.004)], leaf, body, (x, y, 0.066), seg=34, dent=lambda p, t=t: p * (0.35 if abs((math.atan2(p.y, p.x) - t + math.pi) % T - math.pi) < 0.22 else 1))
    ribs = [limb((s * 0.012, -0.120, 0.230 - 0.034 * q), (s * 0.105, -0.075, 0.250 - 0.040 * q), 0.012, 0.007) for s in (-1, 1) for q in range(4)]
    carve(K, body, [cut(egg((0, 0.02, 0.16), (0.150, 0.125, 0.20)), 100, 1), limb((-0.13, 0.0, 0.29), (0.13, 0.0, 0.29), 0.070)] + ribs, skin, melt=0.018, step=0.008)
    h = face_up(K, body, (0, -0.06, 0.47), 0.36)
    m0 = egg((0, -0.150, -0.098), (0.066, 0.09, 0.086))
    carve(K, h, [cut(egg((0, 0, 0), (0.152, 0.146, 0.186)), 130, 2)] + [egg((s * 0.080, -0.105, -0.030), (0.045, 0.040, 0.034)) for s in (-1, 1)] + [limb((s * 0.022, -0.142, 0.066), (s * 0.105, -0.108, 0.070), 0.022, 0.018) for s in (-1, 1)] + [egg((0, -0.150, 0.004), (0.016, 0.026, 0.024))], skin, melt=0.018, step=0.0065, minus=[m0] + [egg((s * 0.064, -0.158, 0.020), (0.052, 0.055, 0.046)) for s in (-1, 1)] + [egg((s * 0.008, -0.178, -0.008), (0.006, 0.010, 0.006)) for s in (-1, 1)])
    K.ball((0, -0.050, -0.090), 0.082, K.mat('maw', '01080c', rough=1), h, (0.95, 0.9, 1.15), seg=24)
    for i in range(5):
        x = (i - 2) * 0.020
        tongue(K, h, [(x, -0.128, -0.022 - 6 * x * x), (x, -0.148, -0.040 - 6 * x * x), (x, -0.142, -0.066 - 4 * x * x)], 0.010, foam, 0.8, n=8, seg=8)
        tongue(K, h, [(x, -0.110, -0.176 + 6 * x * x), (x, -0.134, -0.160 + 6 * x * x), (x, -0.130, -0.134 + 4 * x * x)], 0.009, foam, 0.8, n=8, seg=8)
    for s in (-1, 1):
        gaze(K, h, (s * 0.064, -0.112, 0.020), 0.042, s, skin, 'e8ff6a', '3a8a1a', 'f8ffe0', 0.0, (0.0, 0.10), 0.0, 0.1, 0.25, 1.7)
    for i in range(30):
        a = i / 30 * T
        c, d = math.cos(a), math.sin(a)
        if d < -0.78: continue
        k, l = R.uniform(-0.05, 0.05), R.uniform(0.42, 0.64)
        tongue(K, h, [(c * 0.05, d * 0.05 + 0.02, 0.200), (c * 0.205, d * 0.19 + 0.02, 0.10), (c * 0.180 + k, d * 0.185 + 0.02, -l * 0.5), (c * 0.24 - k, d * 0.23 + 0.03, -l * 0.8), (c * 0.33, d * 0.30 + 0.04, -l)], 0.040 * R.uniform(0.75, 1.15), weed, 0.5, belly=0.45)
    for x, l in ((-0.075, 0.13), (-0.030, 0.09), (0.090, 0.12)):   # wet locks stuck to the brow
        tongue(K, h, [(0.0, -0.06, 0.190), (x * 0.8, -0.130, 0.140), (x * 1.3, -0.140, 0.140 - l * 0.7), (x * 1.5, -0.125, 0.140 - l * 1.4)], 0.018, weed, 0.6, n=16, seg=10)
    lily = K.empty(h, (0.130, -0.060, 0.170))   # she had a flower in her hair
    lily.rotation_euler = (0.7, 0.7, 0)
    for q, (n, r) in enumerate(((7, 0.072), (6, 0.046))):
        for i in range(n):
            a = (i + 0.5 * q) / n * T
            tongue(K, lily, [(0, 0, 0), (math.cos(a) * r * 0.6, math.sin(a) * r * 0.6, 0.010 + q * 0.012), (math.cos(a) * r, math.sin(a) * r, 0.036 + q * 0.018)], 0.022, foam, 0.4, n=12, seg=10, belly=0.6)
    K.ball((0, 0, 0.026), 0.015, K.mat('stamen', 'f0ffb0', rough=0.6, glow=2.0), lily, seg=14)
    arms = []
    for s in (-1, 1):
        a = K.empty(body, (s * 0.165, -0.01, 0.285))
        carve(K, a, [limb((0, 0, 0), (s * 0.135, -0.05, 0.035), 0.050, 0.038), egg((s * 0.137, -0.055, 0.037), (0.044, 0.044, 0.044)), limb((s * 0.135, -0.05, 0.035), (s * 0.165, -0.255, 0.120), 0.040, 0.030)], skin, melt=0.012, step=0.007)
        paw(K, a, (s * 0.167, -0.310, 0.140), skin, s, 0.84, (1.35, 0, 0), foam, -1)
        for q in range(3):
            y = -0.08 - q * 0.07
            tongue(K, a, [(s * (0.13 + q * 0.012), y, 0.03 + q * 0.028), (s * 0.155, y - 0.01, -0.06 + q * 0.02), (s * 0.145, y + 0.01, -0.16 + q * 0.045)], 0.018, weed, 0.5, n=14, seg=8)
        arms.append(a)
    return body, arms, []


# A light nobody lit, and what is left of whoever followed one. Mostly skull: whichever way it flies, it has its eyes on you.
def wisp(K, look=0):
    fire = flare(K, 'fire', 'fbf4ff', 'b394ff', '5a34ea', 0.05, 0.78, 1.45, '4a22c0', strand=0.35)
    core = flare(K, 'core', 'ffffff', 'f0dcff', 'b08cff', 0.05, 0.55, 1.9, '9a70ff', strand=0.15)
    bone, ink = gouache(K, 'skull', 'cbbdf0', 'fbf6ff', 'ffffff', 0.05, 0.34, 'ffffff', '3a1c88', rough=0.5, glow=0.42, stroke=0.10), K.mat('hole', '10062c', rough=1.0)
    body, tail = K.empty(K.root, (0, 0, 0.18)), K.empty(K.root, (0, 0.02, 0.22))
    h = face_up(K, body, (0, -0.075, 0.05), 0.62)
    h.scale = (1.62,) * 3
    carve(K, h, [egg((0, 0, 0.024), (0.122, 0.108, 0.112)), block((0, -0.036, -0.066), (0.104, 0.09, 0.050), soft=0.022), block((0.004, -0.030, -0.152), (0.094, 0.086, 0.036), (0.42, 0.08, 0), soft=0.016)] + [limb((s * 0.072, -0.006, -0.050), (s * 0.046, -0.018, -0.146), 0.013) for s in (-1, 1)] + [egg((s * 0.060, -0.066, -0.040), (0.034, 0.028, 0.022)) for s in (-1, 1)] + [limb((s * 0.012, -0.106, 0.036), (s * 0.090, -0.072, 0.066), 0.018) for s in (-1, 1)], bone, melt=0.018, step=0.0055, minus=[egg((s * 0.047, -0.106, -0.002), (0.040, 0.066, 0.039), (0, s * -0.45, 0)) for s in (-1, 1)] + [egg((s * 0.007, -0.108, -0.046), (0.008, 0.04, 0.016), (0, s * 0.3, 0)) for s in (-1, 1)] + [block((x, -0.09, -0.086), (0.006, 0.05, 0.030), soft=0.002) for x in (-0.036, -0.012, 0.012, 0.036)] + [block((x, -0.09, -0.134), (0.006, 0.05, 0.018), soft=0.002) for x in (-0.024, 0.0, 0.024)] + [limb((0.035, -0.095, 0.115), (0.055, -0.090, 0.070), 0.005, 0.003), limb((0.055, -0.090, 0.070), (0.085, -0.075, 0.075), 0.004, 0.002)])
    K.ball((0, 0.0, 0.0), 0.088, ink, h, seg=18)
    K.ball((0, -0.012, -0.108), 0.042, ink, h, (1, 0.8, 1.0), seg=18)
    for s in (-1, 1):
        K.ball((s * 0.043, -0.088, -0.004), 0.0135, K.mat('spark_', 'c9a4ff', rough=0.6, glow=7.0), h, seg=14)
    R = random.Random(5)
    for i in range(13):
        a = i / 13 * T
        c, d = math.cos(a), math.sin(a)
        if d < -0.4: continue   # nothing burns in front of the face
        else: q, y = 0.50 * R.uniform(0.70, 1.25), 0.0
        sw = 0.13 if i % 2 else -0.13
        path = [(c * 0.06, d * 0.05, -0.16), (c * 0.19, d * 0.16 + y, -0.08), (c * 0.17 + sw * 0.6, d * 0.13 + y, q * 0.42), (c * 0.04 - sw * 1.5, d * 0.05 + y + 0.05, q * 0.70), (c * 0.08 + sw * 1.6, 0.12, q * 0.96), (c * 0.06, 0.16, q * 1.22)]
        tongue(K, tail, path, 0.054, fire, 0.7, n=30, belly=0.3)
        if d > -0.5:
            o = Vector((c, d * 0.8, 0)) * 0.035
            tongue(K, tail, [Vector(path[1]) * 0.9, Vector(path[2]) * 0.96 + o * 0.6, Vector(path[2]) + o * 1.6 + Vector((-c * 0.02, 0, 0.06)), Vector(path[2]) + o * 1.0 + Vector((-c * 0.03 - sw * 0.3, 0, 0.14)), Vector(path[2]) + o * 2.2 + Vector((sw * 0.4, 0, 0.19))], 0.028, fire, 0.7, belly=0.3)
    for i in range(7):   # the white heart
        a = i / 7 * T
        c, d = math.cos(a), math.sin(a)
        tongue(K, tail, [(c * 0.08, d * 0.04 + 0.10, 0.06), (c * 0.11, d * 0.05 + 0.08, 0.16), (c * 0.07, d * 0.05 + 0.07, 0.25), (c * 0.04, 0.10, 0.32 + 0.05 * (i % 3))], 0.032, core, 0.75)
    for i in range(6):
        a = R.uniform(0, T)
        K.ball((math.cos(a) * R.uniform(0.14, 0.24), 0.04, R.uniform(0.18, 0.50)), R.uniform(0.007, 0.013), core, tail, (0.8, 0.8, 1.6), seg=12)
    return body, [tail], []


# The dark that grows while you look at it. One eye, the size of a moon.
def gloom(K, look=0):
    dark = gouache(K, 'dark', '010103', '08080f', '20222e', 0.0, 1.1, 'aebce0', '010103', rough=0.5, stroke=0.55, lay=(9.0, 9.0, 3.0), rim=0.6)
    smoke = gouache(K, 'smoke', '010103', '0a0a12', '2c3040', 0.0, 1.3, 'c4d2f4', '010103', rough=0.6, stroke=0.45, lay=(20.0, 20.0, 2.4), rim=0.55)
    pale = gouache(K, 'nail', '7a7a90', 'dcdcec', 'ffffff', 0.0, 1.0, 'ffffff', '14141c', rough=0.35, stroke=0.05)
    body = K.empty(K.root, (0, 0, 0.20))
    carve(K, body, [egg((0, 0.03, 0.40), (0.300, 0.265, 0.340)), egg((0, 0.05, 0.10), (0.340, 0.300, 0.230))], dark, melt=0.14, step=0.012, minus=[egg((0, -0.270, 0.430), (0.200, 0.14, 0.190))])
    R = random.Random(7)
    for i in range(46):   # smoke that has not decided to leave
        a, z = R.uniform(-0.6, math.pi + 0.6), R.uniform(0.0, 0.68)
        r = 0.335 * math.sqrt(max(0.12, 1 - ((z - 0.24) / 0.56) ** 2))
        c, d, q, sw = math.cos(a), math.sin(a), R.uniform(0.20, 0.44), 0.07 if i % 2 else -0.07
        path = [Vector((c * r * 0.8, d * r * 0.8 + 0.03, z)), Vector((c * r * 1.22, d * r * 1.1 + 0.03, z + q * 0.25)), Vector((c * r * 1.05 + sw, d * r + 0.05, z + q * 0.65)), Vector((c * r * 1.30 - sw, d * r * 1.15 + 0.08, z + q * 0.95)), Vector((c * r * 1.25 + sw, d * r * 1.2 + 0.12, z + q * 1.25))]
        w = R.uniform(0.036, 0.066)
        tongue(K, body, path, w, smoke, 0.65, n=20, seg=12, belly=0.25)
        tongue(K, body, [path[1], path[2] + Vector((c * 0.05, 0, 0)), path[2] + Vector((c * 0.10 + sw * 0.6, 0.02, q * 0.25))], w * 0.45, smoke, 0.65, n=14, seg=10)
    rags(K, body, 19, 0.33, 0.06, 0.24, smoke, 3, 0.060, 0.9)
    for i in range(40):   # and round the eye it runs like fur, up and away
        row = i // 10
        a = -math.pi / 2 + ((i % 10) - 4.5 + 0.5 * (row % 2)) / 5 * 1.45
        z = 0.03 + row * 0.085
        r = 0.330 * math.sqrt(max(0.2, 1 - ((z - 0.24) / 0.60) ** 2))
        c, d, sw = math.cos(a), math.sin(a), R.uniform(-0.03, 0.03)
        if row == 3 and abs(c) < 0.55 or row == 2 and abs(c) < 0.20: continue
        away = (1 if c > 0 else -1) * (0.06 + 0.05 * row) * min(1, abs(c) * 3 + 0.25)
        b = Vector((c * r * 0.97, d * r * 0.90 + 0.035, z))
        q = R.uniform(0.10, 0.17)
        tongue(K, body, [b * 0.96, b * 1.03 + Vector((away * 0.3, -0.010, q * 0.35)), b * 1.02 + Vector((away * 0.7 + sw, -0.012, q * 0.75)), b * 1.05 + Vector((away * 1.2, -0.022, q * 1.15))], R.uniform(0.028, 0.044), smoke, 0.35, n=16, seg=10, belly=0.35)
    for i in range(24):   # brows of it, swept over the crown
        row = i // 12
        x = ((i % 12) - 5.5 + 0.5 * row) / 5.5
        b = Vector((x * 0.225, -0.165 + 0.10 * x * x + 0.10 * row, 0.600 - 0.10 * x * x + 0.055 * row))
        k, sw = R.uniform(0.85, 1.2), R.uniform(-0.04, 0.04)
        tongue(K, body, [b + Vector((0, 0.05, -0.05)), b + Vector((x * 0.04, 0.02, 0.055)), b + Vector((x * 0.10 + sw, 0.12, 0.13 * k)), b + Vector((x * 0.13 - sw, 0.24, 0.13 * k)), b + Vector((x * 0.20 + sw, 0.32, 0.22 * k))], 0.044, smoke, 0.4, n=20, seg=10, belly=0.35)
    e = face_up(K, body, (0, -0.150, 0.430), 0.45)
    gaze(K, e, (0, 0, 0), 0.172, 1, dark, 'ffa200', '7a2000', 'ffe28a', 1.0, (0.0, -0.04), 0.26, 0.0, 0.0, 0.55, (1.0, 0.55, 1.0))
    for i in range(22):   # threads in the iris
        a = i / 22 * T
        c, d = math.cos(a), math.sin(a)
        tongue(K, e, [(c * 0.056, -0.095, d * 0.056 - 0.007), (c * 0.070, -0.096, d * 0.070 - 0.007), (c * 0.086, -0.090, d * 0.086 - 0.007)], 0.0035, K.mat('thread', 'fff0a0' if i % 2 else 'e07010', rough=0.6, glow=1.4) if i % 2 else K.mat('thread2', 'd86a10', rough=0.6, glow=0.9), 0.6, n=8, seg=6)
    for s in (-1, 1):   # the lid has lashes of smoke
        for i in range(4):
            x = s * (0.040 + i * 0.046)
            z = math.sqrt(max(0.0, 0.198 ** 2 - x * x))
            tongue(K, e, [(x, -0.070, z * 0.80), (x * 1.12, -0.100, z * 1.02), (x * 1.30, -0.085, z * 1.24)], 0.020, smoke, 0.7, n=12, seg=8)
    for x, z, r in ((-0.245, 0.235, 0.034), (-0.175, 0.150, 0.024), (0.240, 0.255, 0.028), (0.195, 0.160, 0.038), (0.110, 0.085, 0.022), (-0.085, 0.080, 0.028)):   # and it has friends
        g = K.empty(body, (x, -math.sqrt(max(0.01, 0.075 - x * x * 0.62)) - 0.022, z))
        gaze(K, g, (0, 0, 0), r, 1, dark, 'ffc832', 'c04a08', 'fff2c0', 1.0, (0.0, 0.12), 0.24, 0.12 if x > 0 else -0.12, x * 2.2, 1.35, (1.25, 0.6, 0.85))
    arms = []
    for s in (-1, 1):
        a = K.empty(body, (0.270 * s, -0.03, 0.26))
        carve(K, a, [limb((-s * 0.04, 0.02, 0.0), (s * 0.100, -0.035, 0.065), 0.110, 0.066), limb((s * 0.100, -0.035, 0.065), (s * 0.185, -0.120, 0.030), 0.064, 0.048), limb((s * 0.185, -0.120, 0.030), (s * 0.217, -0.240, -0.135), 0.048, 0.034)], dark, melt=0.05, step=0.008)
        paw(K, a, (s * 0.217, -0.270, -0.180), dark, s, 1.05, (2.6, 0, s * 0.15), pale, -1)
        for q in range(9):
            u, w = q / 8, 0.05 if q % 2 else -0.04
            b = Vector((s * (0.02 + 0.180 * u), 0.02 - 0.17 * u, 0.085 - 0.02 * u - 0.09 * u * u))
            tongue(K, a, [b + Vector((0, 0, -0.04)), b + Vector((s * 0.03, 0.05, 0.05)), b + Vector((s * 0.03 + w, 0.10, 0.10)), b + Vector((s * 0.05 - w * 0.6, 0.17, 0.13 + 0.05 * (q % 3)))], 0.040 - 0.012 * u, smoke, 0.55, n=18, seg=10, belly=0.3)
        arms.append(a)
    return body, arms, []


# It waited a thousand years to be a dragon and somebody spoke too soon. Iron scales, and the drought still molten under them.
def iron_paint(K, hz, drop=0.0, tall=2.4):   # hz is how high the head hangs; the fire on it is brightest there. A body on the ground is not `tall`, and its head has to `drop`
    iron = gouache(K, 'siron', '05070c', '10161f', '2b3642', 0.0, tall, '62707e', '020306', rough=0.42, spec=0.5, stroke=0.30, rim=0.25, line=0.35)
    steel = gouache(K, 'ssteel', '030407', '090d13', '1a222b', 0.0, tall, '46525e', '010203', rough=0.38, spec=0.5, stroke=0.30, rim=0.25, line=0.35)
    belly = gouache(K, 'sbelly', '4a2a18', 'c08a48', 'ffe0a0', 0.083 * tall, 0.833 * tall, 'fff0c8', '1a0a08', rough=0.45)
    skull = gouache(K, 'sskull', '070c16', '1c2f44', '4f7590', hz - 0.7, hz + 0.9, 'a8d0e4', '03060c', rough=0.40, spec=0.5, stroke=0.40, rim=0.22, line=0.5)
    bone, gold = gouache(K, 'sbone', 'c08a58', 'fff0d0', 'ffffff', 1.0 - drop, 2.4 - drop, 'ffffff', '3a1810', rough=0.35, stroke=0.06), K.mat('gold', 'f0b23c', rough=0.28, metal=1.0)
    horn = gouache(K, 'shorn', '3a2a2a', '9a7a5c', 'f0d8a8', 1.6 - drop, 2.9 - drop, 'fff4d8', '140a0a', rough=0.6, stroke=0.5, lay=(20.0, 20.0, 2.2))
    fire = flare(K, 'sfire', 'fff0a0', 'ffb22c', 'ff5a08', hz - 0.6, hz + 1.0, 1.25, 'b83404', strand=0.35)
    soot = gouache(K, 'ssoot', '08060e', '241a30', '5a4668', 1.0 - drop, 3.0 - drop, 'a88cc0', '030206', rough=0.7, stroke=0.5, lay=(16.0, 16.0, 2.2))
    melt, maw = flare(K, 'smelt', 'ff7a10', 'ffa020', 'ff6408', -0.2 - drop, 2.6 - drop, 1.25, 'ff3c04', strand=0.6), K.mat('pit', '2a0606', rough=0.9)
    return iron, steel, belly, skull, bone, gold, horn, fire, soot, melt, maw


# Scales laid along a path of (point, thickness) from the tail to the neck. `gape` opens them: 0 is shut, 1 shows what is underneath.
def iron_skin(K, path, paint, R, par=None, gape=0.0, spine=0.5, bare=None):   # `bare` is a stretch (from, to) with no scales on it at all
    iron, steel, belly, skull, bone, gold, horn, fire, soot, melt, maw = paint
    way = [(path[min(i + 1, len(path) - 1)][0] - path[max(i - 1, 0)][0]).normalized() for i in range(len(path))]
    run = [0.0]
    for i in range(1, len(path)):
        run.append(run[-1] + (path[i][0] - path[i - 1][0]).length)

    def spot(s, a, h):   # a point on the body: s along it, a round it from the spine, h times its thickness
        i = min(len(path) - 2, next((k for k in range(len(run) - 1) if run[k + 1] >= s), len(path) - 2))
        q = min(1.0, max(0.0, (s - run[i]) / max(1e-6, run[i + 1] - run[i])))
        p, d, r = path[i][0].lerp(path[i + 1][0], q), way[i].lerp(way[i + 1], q).normalized(), path[i][1] + (path[i + 1][1] - path[i][1]) * q
        side = d.cross(Vector((0, 0, 1))).normalized()
        up = side.cross(d).normalized()
        return p + (up * math.cos(a) + side * math.sin(a)) * r * h, d, up, r
    v, f, n = [], [], 28
    for i in range(0, len(path)):
        for k in range(n):
            v.append(spot(run[i], k / n * T, 0.90)[0])
        if i:
            b = len(v) - 2 * n
            f += [(b + k, b + (k + 1) % n, b + n + (k + 1) % n, b + n + k) for k in range(n)]
    K.mesh(v, f, melt, par)
    parts = {iron: ([], []), steel: ([], []), belly: ([], [])}
    s, row, plated = 0.03, 0, set()
    while s < run[-1] - 0.10:
        r = spot(s, 0, 1)[3]
        step = 0.050 + r * 0.24
        for k in range(12):   # one scale: broad at the root, a point at the tip, its middle standing up
            a0 = (k + 0.5 * (row % 2)) / 12 * T
            under = abs((a0 % T) - math.pi) < 0.72
            if under and k not in (5, 6) or bare and bare[0] < s < bare[1]:
                continue
            m = belly if under else (steel if (k * 7 + row * 3) % 5 < 2 else iron)
            wide, long = (0.74, 0.86) if under else (0.222, 1.30)
            if under:
                a0 = math.pi
                if row in plated:
                    continue
                plated.add(row)
            V, F = parts[m]
            b = len(V)
            for j in range(6):
                t = j / 5
                w = wide * (1 - (0.0 if under else 1) * max(0, (t - 0.45) / 0.55) ** 1.7)
                for i in range(7):
                    u = i / 3 - 1
                    lift = 0.94 + (0.14 + 0.42 * gape * (not under)) * t + (0.045 * (1 - u * u) if not under else 0.03 * math.sin(t * math.pi))
                    V.append(spot(min(run[-1], s + (1 - t) * step * long - step * 0.4), a0 + u * w, lift)[0])
            for j in range(5):
                for i in range(6):
                    F.append((b + j * 7 + i, b + j * 7 + i + 1, b + j * 7 + i + 8, b + j * 7 + i + 7))
        s, row = s + step, row + 1
    for m, (V, F) in parts.items():
        o = K.mesh(V, F, m, par)
        q = o.modifiers.new('s', 'SOLIDIFY')
        q.thickness, q.offset = 0.020, 0
    s, i = spine, 0
    while s < run[-1] - 0.12:   # fire and soot down the spine
        p, d, up, r = spot(s, 0, 0.98)
        h = (0.10 + r * 0.85) * R.uniform(0.8, 1.2)
        side = d.cross(up) * (0.05 if i % 2 else -0.05)
        tongue(K, par, [p - up * 0.04, p + up * h * 0.45 + side - d * h * 0.05, p + up * h * 0.80 - side - d * h * 0.45, p + up * h * 0.95 + side - d * h * 1.05], r * (0.26 if i % 3 else 0.32), fire if i % 3 else soot, 0.5, n=16, seg=10, belly=0.3)
        s, i = s + 0.060 + r * 0.16, i + 1
    return path


def iron_head(K, at, paint, R, par=None, back=0.62, size=1.32):
    iron, steel, belly, skull, bone, gold, horn, fire, soot, melt, maw = paint
    head = K.empty(par, at)
    head.rotation_euler = (-back, 0, 0)
    head.scale = (size,) * 3
    top = [cut(egg((0, 0.02, 0.08), (0.42, 0.42, 0.31)), 130, 1), cut(egg((0, -0.42, 0.07), (0.275, 0.34, 0.150)), 110, 2), egg((0, -0.66, 0.135), (0.17, 0.10, 0.10)), limb((0, -0.10, 0.36), (0, -0.60, 0.20), 0.050, 0.036)]
    for s in (-1, 1):
        top += [limb((s * 0.070, -0.43, 0.215), (s * 0.44, -0.16, 0.42), 0.070, 0.058), limb((s * 0.42, -0.17, 0.40), (s * 0.56, 0.02, 0.56), 0.055, 0.012), egg((s * 0.345, -0.18, -0.01), (0.15, 0.22, 0.13)), egg((s * 0.105, -0.70, 0.150), (0.085, 0.085, 0.070)), limb((s * 0.225, -0.60, -0.005), (s * 0.350, -0.24, -0.040), 0.050, 0.070)]
    dents = [egg((s * 0.215, -0.360, 0.185), (0.135, 0.12, 0.088), (0, s * 0.42, 0)) for s in (-1, 1)] + [egg((s * 0.105, -0.780, 0.160), (0.040, 0.06, 0.030)) for s in (-1, 1)]
    rift = []
    for pts in ([(-0.10, -0.23, 0.44), (-0.03, -0.30, 0.38), (-0.09, -0.38, 0.32), (-0.05, -0.47, 0.27)], [(0.16, -0.10, 0.42), (0.11, -0.19, 0.42), (0.17, -0.25, 0.37)], [(0.05, -0.55, 0.24), (0.10, -0.62, 0.22), (0.06, -0.68, 0.24)]):
        rift += [limb(a, b, 0.030, 0.022) for a, b in zip(pts, pts[1:])]
    carve(K, head, top, skull, melt=0.028, step=0.012, minus=dents + rift, bite=0.010)
    carve(K, head, [egg((0, 0.02, 0.08), (0.385, 0.385, 0.275)), egg((0, -0.42, 0.07), (0.240, 0.305, 0.118)), limb((0, -0.12, 0.33), (0, -0.60, 0.175), 0.045, 0.030)] + [egg((s * 0.330, -0.18, -0.01), (0.130, 0.20, 0.115)) for s in (-1, 1)], melt, melt=0.03, step=0.018, minus=[egg((s * 0.215, -0.40, 0.185), (0.150, 0.16, 0.10)) for s in (-1, 1)])
    carve(K, head, [cut(block((0, -0.33, -0.285), (0.54, 0.62, 0.13), soft=0.065), 110, 6), egg((0, -0.62, -0.255), (0.17, 0.10, 0.075)), egg((0, -0.70, -0.300), (0.06, 0.06, 0.06))] + [limb((s * 0.25, -0.05, -0.20), (s * 0.24, -0.58, -0.235), 0.050, 0.035) for s in (-1, 1)], skull, melt=0.03, step=0.012)
    K.ball((0, -0.24, -0.10), 0.27, maw, head, (1.00, 1.10, 0.58), seg=30)
    lick = gouache(K, 'slick', '6a0c18', 'e0505a', 'ffa0a0', 1.0, 1.8, 'ffd0c8', '20040a', rough=0.25, spec=0.6)
    for s in (-1, 1):   # a tongue in two minds
        tongue(K, head, [(0, -0.28, -0.200), (s * 0.010, -0.58, -0.175), (s * 0.045, -0.78, -0.215), (s * 0.110, -0.92, -0.170)], 0.052, lick, 0.42, belly=0.2)
    for i in range(9):   # the furnace
        x = (i - 4) * 0.044
        tongue(K, head, [(x, -0.34, -0.23), (x * 1.1, -0.42, -0.14), (x + (0.02 if i % 2 else -0.02), -0.42, -0.06), (x, -0.40, 0.02 + 0.03 * (i % 2))], 0.038, melt, 0.7, belly=0.4, n=16, seg=10)
    for s in (-1, 1):
        gaze(K, head, (s * 0.212, -0.300, 0.178), 0.106, s, skull, 'ffd83a', 'e04a04', 'fff6cc', 1.0, (s * -0.14, -0.06), 0.36, 0.55, 0.40, 2.6)
        for x, y, h in ((0.060, -0.735, 0.11), (0.150, -0.705, 0.25), (0.225, -0.60, 0.13), (0.268, -0.48, 0.15), (0.300, -0.36, 0.11), (0.318, -0.25, 0.09)):
            tongue(K, head, [(s * x, y + 0.02, 0.03), (s * x * 1.05, y - 0.015, -h * 0.45), (s * x * 0.95, y + 0.03, -h)], 0.036 if h < 0.2 else 0.050, bone, 0.85)
        for x, y, h in ((0.055, -0.665, 0.08), (0.130, -0.640, 0.17), (0.205, -0.54, 0.10), (0.232, -0.42, 0.12), (0.245, -0.30, 0.09)):
            tongue(K, head, [(s * x, y, -0.245), (s * x * 1.05, y - 0.030, -0.235 + h * 0.5), (s * x, y + 0.005, -0.235 + h)], 0.034, bone, 0.85)
        for q in range(4):   # brows of fire
            tongue(K, head, [(s * (0.055 + 0.085 * q), -0.455 + 0.050 * q, 0.255 + 0.038 * q), (s * (0.150 + 0.085 * q), -0.430 + 0.060 * q, 0.345 + 0.038 * q), (s * (0.215 + 0.095 * q), -0.330 + 0.065 * q, 0.430 + 0.045 * q), (s * (0.300 + 0.105 * q), -0.290 + 0.075 * q, 0.570 + 0.050 * q)], 0.050, fire, 0.7, belly=0.4)
        # Whiskers of gold wire that keep moving when he does not.
        tongue(K, head, [(s * 0.16, -0.72, 0.10), (s * 0.42, -0.86, 0.16), (s * 0.66, -0.70, -0.02), (s * 0.86, -0.72, 0.02), (s * 1.02, -0.80, 0.20)], 0.026, gold, 1.0, n=34, seg=12, belly=0.15)
        swirl(K, head, (s * 1.02, -0.80, 0.235), (0.0, -0.9, 0.4), 0.050, 0.013, gold, s, 1.2)
        swirl(K, head, (s * 0.415, -0.300, -0.075), (s * 0.75, -0.62, 0.0), 0.095, 0.026, gold, s, 1.5)
        for q in range(4):   # fins behind the jaw
            tongue(K, head, [(s * 0.36, -0.06, 0.08 - q * 0.075), (s * 0.50, 0.00, 0.12 - q * 0.105), (s * 0.60, 0.05, 0.13 - q * 0.140), (s * 0.74, 0.02, 0.20 - q * 0.185)], 0.066, (skull, fire)[q % 2], 0.35, belly=0.5)
        # The antlers of the dragon he nearly was: grown tall, three tines to a side, the left one snapped off short and still glowing where it broke.
        A = [(s * 0.17, 0.04, 0.32), (s * 0.27, 0.12, 0.54), (s * 0.44, 0.24, 0.74), (s * 0.52, 0.40, 1.00), (s * 0.42, 0.58, 1.26)]
        whole = s > 0
        n = 24 if whole else 15
        stem = [spline(A, i / 24) for i in range(n + 1)]
        parts = [limb(tuple(stem[i]), tuple(stem[i + 1]), 0.088 - 0.0030 * i, 0.088 - 0.0030 * (i + 1)) for i in range(n)]
        for at, d, l in ((0.30, (0.62, -0.42, 0.42), 0.34), (0.52, (0.80, -0.10, 0.50), 0.36), (0.76, (0.72, 0.10, 0.72), 0.30)):
            if at * 24 > n - 2:
                continue
            p, u = spline(A, at), Vector((s * d[0], d[1], d[2])).normalized()
            q, e = p + u * l * 0.55, p + u * l + Vector((0, 0.03, 0.10))
            parts += [limb(tuple(p), tuple(q), 0.056, 0.040), limb(tuple(q), tuple(e), 0.040, 0.010)]
        end = stem[-1]
        carve(K, head, parts, horn, melt=0.022, step=0.011, minus=[] if whole else [cut(egg(tuple(end + Vector((0, 0.02, 0.05))), (0.10, 0.10, 0.07)), 9, 3 + s)])
        if not whole:
            K.ball(tuple(end - Vector((0, 0.01, 0.03))), 0.044, melt, head, seg=20)
            for i in range(5):
                tongue(K, head, [tuple(end), tuple(end + Vector((0.02 * (i - 2), 0, 0.07))), tuple(end + Vector((-0.03 * (i - 2), 0.02, 0.14))), tuple(end + Vector((0.03 * (i - 2), 0.05, 0.20 + 0.03 * (i % 2))))], 0.026, fire, 0.7, n=14, seg=8)
        for z, r in ((0.375, 0.088), (0.425, 0.083)):
            K.turned([(r - 0.014, -0.013), (r + 0.006, 0), (r - 0.014, 0.013)], gold, head, (s * (0.17 + (z - 0.32) * 0.35), 0.04 + (z - 0.32) * 0.30, z), seg=30).rotation_euler = (-0.28, s * 0.33, 0)
    for j, (cnt, rad, y, l, w) in enumerate(((17, 0.36, -0.02, 0.32, 0.066), (15, 0.35, 0.12, 0.44, 0.080), (13, 0.30, 0.24, 0.54, 0.088))):   # the mane: fire in front, soot behind it
        for i in range(cnt):
            a = -0.42 + (i + 0.5) / cnt * (math.pi + 0.84)
            c, d, q, sw = math.cos(a), math.sin(a), l * R.uniform(0.75, 1.2), 0.08 if (i + j) % 2 else -0.08
            b = Vector((c * rad, y, 0.06 + d * rad * 0.80))
            P = [b * 0.86, b + Vector((c * q * 0.42 - d * sw, 0.03, d * q * 0.42 + c * sw)), b + Vector((c * q * 0.62 + d * sw, 0.10, d * q * 0.68 - c * sw)), b + Vector((c * q * 1.05 - d * sw, 0.16 + 0.06 * j, d * q * 1.08))]
            m = soot if (j == 2 or (j == 1 and i % 2)) else fire
            tongue(K, head, P, w * R.uniform(0.85, 1.15), m, 0.65, belly=0.3)
            o = Vector((-d, 0, c)) * w * (1 if i % 2 else -1)
            tongue(K, head, [P[0], P[1] + o * 0.8, P[2] + o * 1.2, P[2] + o * 1.9 + Vector((c, 0.5, d)) * 0.10], w * 0.42, m, 0.7, belly=0.35)
    for i in range(9):   # beard
        x = (i - 4) * 0.050
        tongue(K, head, [(x, -0.52 + abs(x) * 0.8, -0.325), (x * 1.2, -0.60 + abs(x) * 0.8, -0.40), (x * 1.1 + (0.03 if i % 2 else -0.03), -0.58 + abs(x) * 0.8, -0.48 + abs(x) * 0.4), (x * 1.4, -0.64 + abs(x) * 0.8, -0.58 + abs(x) * 0.8)], 0.042, fire, 0.6)
    for i in range(12):
        a = R.uniform(0.1, 3.0)
        K.ball((math.cos(a) * R.uniform(0.55, 0.95), R.uniform(-0.1, 0.3), 0.10 + math.sin(a) * R.uniform(0.55, 0.95)), R.uniform(0.010, 0.020), melt, head, (0.8, 0.8, 1.6), seg=10)
    return head


def serpent(K, coils):
    hz = 1.3 + 0.42 * coils
    paint, R = iron_paint(K, hz), random.Random(4)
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
    iron_skin(K, path, paint, R)
    iron_head(K, path[-1][0] + Vector((0, -0.12, 0.10)), paint, R)


# How each of them stands when somebody is looking: on the menu, in the yard, on a poster.
def stand(parts, name):
    from cast import act, held
    act(parts, name, 'run', 0.12)
    body, arms, legs, *rest = parts
    z = body['z']

    def turn(which, *angles):
        for g, r in zip(which, angles):
            g.rotation_euler = r
    if name == 'dokkaebi':   # the club on his shoulder, a light in his palm, and all the time in the world
        g = held(arms[0])[0][0]
        body.location.z, body.rotation_euler, body.scale = z + 0.01, (-0.05, 0.05, 0.08), (1, 1, 1)
        turn(arms, (-0.70, 0.10, -0.42), (-0.42, 0.05, 0.42))
        g.rotation_euler = (0.62, -0.30, 0)
        turn(legs, (-0.42, 0, -0.18), (0.18, 0, 0.12))
    elif name == 'sangmo':   # in the air, one foot higher than is polite
        body.location.z, body.rotation_euler, body.scale = z + 0.13, (0.06, -0.13, 0.10), (1, 1, 1)
        turn(arms, (-0.95, 0.10, -1.05), (-0.55, 0.10, 0.95))
        turn(legs, (-1.25, 0.10, -0.75), (0.30, -0.22, 0.20))
        for g in legs:
            g.location.z += 0.13
    elif name == 'rabbit':   # the pestle to one side, the sleeve to the other, and a look down the nose
        body.rotation_euler = (0.02, 0.05, 0.06)
        turn(arms, (-0.42, 0.05, -0.62), (-0.62, 0.05, 0.80))
        turn(rest[0], (0.10, -0.10, 0), (0.22, 0.16, 0))
    elif name == 'haetae':   # one paw up, which is the polite warning
        body.location.z, body.rotation_euler, body.scale = z + 0.05, (-0.13, 0.03, -0.05), (1, 1, 1)
        turn(legs, (-1.05, -0.10, -0.15), (0.12, 0.10, 0), (0.18, 0, 0), (-0.22, 0, 0))
        legs[0].location.z += 0.10
        legs[1].location.z += 0.03
    elif name in ('fox', 'reaper'):
        from guests import idle
        idle(parts, name)


CAST = {'dokkaebi': dokkaebi, 'haetae': haetae, 'rabbit': rabbit, 'sangmo': sangmo}
FOES = {'crowd': crowd, 'brute': brute, 'drowned': drowned, 'wisp': wisp, 'gloom': gloom}
