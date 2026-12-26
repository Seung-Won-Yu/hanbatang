"""Whittled wood. Convex blocks are cut to flat facets, joined, and meshed; the paint is matt and worn at the edges.

A block is (field, lo, hi): a signed distance over points, and the box it lives in.
"""
import math

import bpy
import numpy as np
import openvdb
from mathutils import Euler, Vector

from kit import srgb


def _turn(rot):
    return np.array(Euler(rot).to_matrix()) if any(rot) else None


def _local(P, c, M):
    Q = P - np.asarray(c, np.float32)
    return Q @ M.astype(np.float32) if M is not None else Q


def _hull(c, half, M):
    h = np.abs(M) @ np.asarray(half) if M is not None else np.asarray(half)
    return np.asarray(c) - h, np.asarray(c) + h


def egg(c, r, rot=(0, 0, 0)):
    M, r = _turn(rot), np.asarray(r if hasattr(r, '__len__') else (r,) * 3, np.float32)

    def f(P):
        Q = _local(P, c, M)
        a, b = np.linalg.norm(Q / r, axis=-1), np.linalg.norm(Q / (r * r), axis=-1)
        return a * (a - 1) / np.maximum(b, 1e-6)
    return f, *_hull(c, r, M)


def block(c, size, rot=(0, 0, 0), soft=0.03, taper=0.0):
    M, h = _turn(rot), np.asarray(size, np.float32) / 2

    def f(P):
        Q = _local(P, c, M)
        k = 1 + taper * np.clip(Q[..., 2:3] / h[2], -1, 1)
        q = np.abs(np.concatenate([Q[..., :2] / k, Q[..., 2:3]], -1)) - (h - soft)
        return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - soft
    return f, *_hull(c, h * (1 + abs(taper)), M)


def limb(a, b, ra, rb=None):
    a, b, rb = np.asarray(a, np.float32), np.asarray(b, np.float32), ra if rb is None else rb
    ab = b - a

    def f(P):
        t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1)
        return np.linalg.norm(P - a - t[..., None] * ab, axis=-1) - (ra + (rb - ra) * t)
    m = max(ra, rb)
    return f, np.minimum(a, b) - m, np.maximum(a, b) + m


# Cut a convex block to n flat facets: the space inside the tangent planes at n well-spread points.
def cut(b, n=60, seed=1, deep=0.0):
    f, lo, hi = b
    R = np.random.default_rng(seed)
    p = (R.uniform(lo, hi, (n * 14, 3))).astype(np.float32)
    e = 1e-3
    grad = lambda q: np.stack([(f(q + np.eye(3, dtype=np.float32)[i] * e) - f(q - np.eye(3, dtype=np.float32)[i] * e)) / (2 * e) for i in range(3)], -1)
    for _ in range(6):
        g = grad(p)
        p = p - (f(p)[:, None] * g / np.maximum((g * g).sum(-1, keepdims=True), 1e-6))
    pick, d = [0], np.full(len(p), 9.0)
    for _ in range(n - 1):
        d = np.minimum(d, np.linalg.norm(p - p[pick[-1]], axis=-1))
        pick.append(int((d * R.uniform(0.75, 1, len(p))).argmax()))
    p = p[pick]
    m = grad(p)
    m /= np.linalg.norm(m, axis=-1, keepdims=True)
    off = (m * p).sum(-1) - deep

    def g(P):
        out = np.full(P.shape[:-1], -9.0, np.float32)
        for i in range(n):
            np.maximum(out, P @ m[i] - off[i], out=out)
        return out
    pad = (hi - lo) * 0.10
    return g, lo - pad, hi + pad


def carve(K, par, blocks, mat, melt=0.02, minus=(), step=0.009, bite=0.008, at=(0, 0, 0)):
    lo, hi = np.min([b[1] for b in blocks], 0) - step * 3, np.max([b[2] for b in blocks], 0) + step * 3
    n = np.ceil((hi - lo) / step).astype(int) + 1
    ax = [lo[i] + np.arange(n[i]) * step for i in range(3)]
    P = np.stack(np.meshgrid(*ax, indexing='ij'), -1).astype(np.float32)
    D = None
    for f, *_ in blocks:
        d = f(P)
        if D is None:
            D = d
        else:
            h = np.clip(0.5 + 0.5 * (D - d) / melt, 0, 1)
            D = D * (1 - h) + d * h - melt * h * (1 - h)
    for f, *_ in minus:
        d = -f(P)
        h = np.clip(0.5 - 0.5 * (D - d) / bite, 0, 1)
        D = D * (1 - h) + d * h + bite * h * (1 - h)
    g = openvdb.FloatGrid(9.0)
    g.copyFromArray(np.clip(D, -step * 4, step * 4).astype(np.float32))
    pts, quads = g.convertToQuads(0.0)
    o = K.mesh([], [], mat, par, at)
    me = bpy.data.meshes.new('w')
    me.from_pydata((pts * step + lo).tolist(), [], quads[:, ::-1].tolist())
    me.materials.append(mat)
    for q in me.polygons:
        q.use_smooth = True
    o.data = me
    return o


# Milk paint on wood: matt, uneven, rubbed through to the grain on the edges and dark in the corners.
def paint(K, name, colour, wear=0.55, under='c79a62', shade='1c1420', rough=0.72, grain=0.35, metal=0.0, glow=0.0):
    if name in K.mats:
        return K.mats[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n['Principled BSDF']
    b.inputs['Roughness'].default_value, b.inputs['Metallic'].default_value, b.inputs['Specular IOR Level'].default_value = rough, metal, 0.28
    co = n.new('ShaderNodeTexCoord')

    def noise(scale, detail, stretch=(1, 1, 1)):
        mp, t = n.new('ShaderNodeMapping'), n.new('ShaderNodeTexNoise')
        mp.inputs['Scale'].default_value = stretch
        t.inputs['Scale'].default_value, t.inputs['Detail'].default_value = scale, detail
        l.new(co.outputs['Object'], mp.inputs[0])
        l.new(mp.outputs[0], t.inputs['Vector'])
        return t.outputs['Fac']

    def ramp(src, a, c):
        r = n.new('ShaderNodeValToRGB')
        r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = a, c
        l.new(src, r.inputs[0])
        return r.outputs[0]

    def mix(kind, fac, a, c):
        x = n.new('ShaderNodeMix')
        x.data_type, x.blend_type = 'RGBA', kind
        for s, v in ((x.inputs['Factor'], fac), (x.inputs['A'], a), (x.inputs['B'], c)):
            if hasattr(v, 'links'):
                l.new(v, s)
            else:
                s.default_value = v
        return x.outputs['Result']
    dark = tuple(v * 0.62 for v in srgb(colour)[:3]) + (1,)
    col = mix('MIX', ramp(noise(3.4, 5), 0.38, 0.66), srgb(colour), dark)
    geo = n.new('ShaderNodeNewGeometry')
    rub = n.new('ShaderNodeMath')
    rub.operation = 'MULTIPLY'
    l.new(ramp(geo.outputs['Pointiness'], 0.515, 0.56), rub.inputs[0])
    l.new(ramp(noise(9, 4), 0.62 - wear * 0.4, 0.70), rub.inputs[1])
    col = mix('MIX', rub.outputs[0], col, srgb(under))
    ao = n.new('ShaderNodeAmbientOcclusion')
    ao.inputs['Distance'].default_value, ao.samples = 0.10, 6
    col = mix('MIX', ramp(ao.outputs['AO'], 0.25, 0.80), srgb(shade), col)
    l.new(col, b.inputs['Base Color'])
    if glow:
        l.new(col, b.inputs['Emission Color'])
        b.inputs['Emission Strength'].default_value = glow
    bp = n.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value, bp.inputs['Distance'].default_value = grain, 0.02
    l.new(noise(16, 4, (1.0, 1.0, 0.14)), bp.inputs['Height'])
    l.new(bp.outputs[0], b.inputs['Normal'])
    K.mats[name] = m
    return m


# A lock of hair, a tusk, a flame: a bent faceted horn.
def lock(K, par, pts, r, mat, sides=5, flat=0.6, twist=0.0, tip=0.04):
    P = [Vector(p) for p in pts]
    n = 9
    v, f = [], []

    def at(t):
        q = P[:]
        while len(q) > 1:
            q = [a.lerp(b, t) for a, b in zip(q, q[1:])]
        return q[0]
    for j in range(n):
        t = j / (n - 1)
        d = (at(min(1, t + 0.02)) - at(max(0, t - 0.02))).normalized()
        s = d.cross(Vector((0.13, 0.2, 1)) if abs(d.z) < 0.9 else Vector((0, 1, 0.1))).normalized()
        u = s.cross(d)
        w = r * (1 - (1 - tip) * t ** 1.5) * (0.82 + 0.35 * math.sin(math.pi * min(1, t * 1.6)))
        for i in range(sides):
            a = i / sides * math.tau + twist * t
            v.append(at(t) + s * math.cos(a) * w + u * math.sin(a) * w * flat)
    for j in range(n - 1):
        for i in range(sides):
            k = (i + 1) % sides
            f.append((j * sides + i, j * sides + k, (j + 1) * sides + k, (j + 1) * sides + i))
    f += [tuple(range(sides))[::-1], tuple((n - 1) * sides + i for i in range(sides))]
    o = K.mesh(v, f, mat, par, smooth=False)
    m = o.modifiers.new('b', 'BEVEL')
    m.width, m.segments, m.limit_method = r * 0.10, 2, 'ANGLE'
    return o
