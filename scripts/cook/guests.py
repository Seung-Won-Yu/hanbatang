"""Two who were not invited: the fox with nine tails and the officer who comes for the names. Same parts as the cast in muse.py: body, arms, legs, ears (and tails)."""
import math
import random

import bpy
import numpy as np
from mathutils import Vector

import prints
from muse import T, band, cloth, flare, gaze, gouache, grip, paw, spline, swirl, tongue
from prints import GOLD, INK, Sheet, face, pair
from whittle import block, carve, egg, limb

ICE, SEA = 'a8ecff', '4a9cf4'


# ---- patterns
def foxhem(w=2.1, h=0.66):   # her coat: a night field, and small fires crossing it
    s, R = Sheet(w, h), np.random.default_rng(9)
    for i in range(40):
        s.star(R.uniform(0, w), R.uniform(0.10, h - 0.26), R.uniform(0.005, 0.013), 'c8dcff')
    for i in range(9):
        x, y = (i + 0.5) * w / 9, 0.24 + 0.10 * (i % 2)
        s.moon(x, y, 0.030, 0.55 if i % 2 else -0.55, 'e8f2ff')
    s.bar(h - 0.178, h, '081034')
    s.bar(h - 0.184, h - 0.176, 'dcecff')
    s.bar(h - 0.020, h, 'dcecff')
    n = 14
    for i in range(n):   # a row of flames, each with a curl in it
        x = (i + 0.5) * w / n
        k = 1 if i % 2 else -1
        s.curl(x, h - 0.074, 0.038, k, 0.0075, SEA, 1.3, math.pi / 2)
        s.line([(x + k * 0.038, h - 0.045), (x + k * 0.060, h - 0.085), (x + k * 0.046, h - 0.128), (x + k * 0.066, h - 0.160)], 0.0085, ICE, 0.001)
        s.star(x + w / n / 2, h - 0.150, 0.014, 'e8f2ff')
    return s


def glyph(s, x, y, k, R, c, w):   # a letter of the language the dead are filed in
    for _ in range(R.integers(2, 4)):
        q = R.uniform(-0.40, 0.40) * k
        s.line([(x - k * 0.42, y + q), (x + k * 0.42, y + q + R.uniform(-0.04, 0.04) * k)], w, c, w * 0.6)
    for _ in range(R.integers(1, 3)):
        q = R.uniform(-0.34, 0.34) * k
        s.line([(x + q, y - k * 0.46), (x + q + R.uniform(-0.10, 0.10) * k, y + k * 0.46)], w, c, w * 0.5)
    if R.random() < 0.5:
        s.line([(x - k * 0.1, y), (x + k * 0.44, y + k * 0.46)], w, c, w * 0.3)


def names(l, wide, colour, rows=2, seed=2, edge=None, k=0.72, along=True):   # lines of names, read along the strip
    s, R = Sheet(l, wide, 760), np.random.default_rng(seed)
    if edge:
        for a, b in ((0.03, 0.065), (0.935, 0.97)):
            s.bar(wide * a, wide * b, edge)
    g = wide * 0.80 / rows
    n = int(l / (g * 1.02))
    for j in range(rows):
        for i in range(n):
            if R.random() < 0.90:
                glyph(s, (i + 0.5) * l / n, wide * 0.10 + g * (j + 0.5), g * k, R, colour, g * 0.048)
    return s


def shroud(w, h, k, rows, hem=True):   # black on black, and a hem that catches what light there is
    s = prints.faintcloud(w, h, '3a4668', k, rows=rows)
    if hem:
        s.bar(h - 0.105, h, '0a0d18')
        for a, b in ((0.112, 0.105), (0.092, 0.089), (0.016, 0.0)):
            s.bar(h - a, h - b if b else h, '9cb0d8')
        n = 26
        for i in range(n):   # a fret, the kind that goes round and never arrives
            x, y, q = (i + 0.5) * w / n, h - 0.053, 0.024
            s.line([(x - q, y + q), (x - q, y - q), (x + q, y - q), (x + q, y + q * 0.7), (x - q * 0.2, y + q * 0.7), (x - q * 0.2, y)], 0.0042, '7a8ebc')
    return s


def vixen():   # what she paints on before calling on somebody
    s, DEEP = face(0.56, -0.30, 0.28), '14204e'
    pair(s, 'brush', [(0.040, 0.004), (0.080, -0.022), (0.140, 0.008), (0.212, 0.082)], 0.0115, DEEP, 0.6)
    pair(s, 'brush', [(0.034, 0.066), (0.082, 0.104), (0.150, 0.132), (0.214, 0.178)], 0.0110, DEEP, 0.5)
    for q in range(3):
        pair(s, 'brush', [(0.232 - 0.012 * q, -0.022 - 0.042 * q), (0.190 - 0.010 * q, -0.044 - 0.040 * q), (0.140 - 0.004 * q, -0.052 - 0.030 * q)], 0.0085 - 0.0012 * q, SEA, 0.25)
    pair(s, 'brush', [(0.0, 0.050), (0.012, 0.090), (0.004, 0.126)], 0.0055, DEEP, 0.5)
    s.disc(s.w / 2, 0.152 - s.foot, 0.0190, 'c8302a')
    return s


def pallor():   # he has not slept since the first king died
    s, SHADE = face(0.50, -0.30, 0.28), '98a0c4'
    pair(s, 'brush', [(0.030, -0.020), (0.078, -0.044), (0.134, -0.030), (0.166, 0.004)], 0.0070, SHADE, 0.55)
    pair(s, 'brush', [(0.036, 0.046), (0.080, 0.070), (0.140, 0.062), (0.184, 0.040)], 0.0070, SHADE, 0.5)
    s.brush([(s.w / 2 + 0.092, -0.050 - s.foot), (s.w / 2 + 0.096, -0.090 - s.foot), (s.w / 2 + 0.090, -0.134 - s.foot)], 0.0062, '2a7cd8', 0.3)
    return s


def lit(K, name, at, colour, energy, par, size=0.10):
    d = bpy.data.lights.new(name, 'POINT')
    d.energy, d.color, d.shadow_soft_size = energy, colour, size
    o = bpy.data.objects.new(name, d)
    K.scene.collection.objects.link(o)
    o.parent, o.location = par, at
    return o


# ---- nine tails; the last hand's breadth of each has been on fire for nine hundred years
def tail(K, par, i, fur, shade, tip, fire, core):
    R = random.Random(40 + i)
    a, q = (i - 4) * 0.335, abs(i - 4)
    s = 1 if i > 4 else -1 if i < 4 else 0
    l, lean, w = 1.00 - 0.052 * q, (0.10, 0.40)[i % 2], 0.128 - 0.004 * q
    t = K.empty(par, (0.030 * (i - 4), 0.125, 0.045))
    u = Vector((math.sin(a), math.cos(a) * math.sin(lean) + 0.10, math.cos(a) * math.cos(lean)))
    p = Vector((math.cos(a), 0, -math.sin(a))) * (s or 0.6)
    P = [Vector((0, 0, 0)), Vector((0, 0.16, 0.0)) + u * 0.10, u * l * 0.42 - p * 0.10 + Vector((0, 0.12, 0)), u * l * 0.72 - p * 0.05, u * l * 0.90 + p * 0.10, u * l + p * (0.20 + 0.02 * q) - Vector((0, 0, 0.05 * q * 0.5))]

    def at(k):   # the same curve tongue() follows
        z = P[:]
        while len(z) > 1:
            z = [m.lerp(n, k) for m, n in zip(z, z[1:])]
        return z[0]
    tongue(K, t, P, w, fur, 0.72, n=44, seg=22, belly=0.60)
    fat = lambda k: w * ((0.62 + 0.38 * math.sin(min(1, k / 0.6) * math.pi / 2)) if k < 0.6 else 1 - ((k - 0.6) / 0.4) ** 1.35)
    for j in range(20):   # locks lying one over the other, from the root up
        k = 0.16 + 0.70 * j / 19
        d = (at(min(1, k + 0.03)) - at(k - 0.03)).normalized()
        n = d.cross(Vector((0.1, 1, 0.1))).normalized()
        m = n.cross(d)
        b = j * 2.4 + R.uniform(-0.3, 0.3)
        o = n * math.cos(b) + m * math.sin(b) * 0.72
        k2, k3 = min(0.93, k + 0.13), min(0.98, k + 0.25)
        tongue(K, t, [at(k) + o * fat(k) * 0.55, at(k2) + o * fat(k2) * 1.12, at(k3) + o * (fat(k3) * 1.05 + 0.016)], w * 0.40, tip if k > 0.60 else shade if j % 5 == 2 else fur, 0.42, n=16, seg=10, belly=0.40)
    for j in range(7):   # the fire
        b = j / 7 * T
        d = (at(0.99) - at(0.93)).normalized()
        n = d.cross(Vector((0.1, 1, 0.1))).normalized()
        o = n * math.cos(b) + n.cross(d) * math.sin(b)
        z, r = at(0.86), 0.048
        h = R.uniform(0.17, 0.27)
        up = Vector((0, 0.02, 1)) * 0.10 * (j % 3) / 2
        tongue(K, t, [z + o * r * 0.7, z + d * h * 0.40 + o * r * 1.7, z + d * h * 0.75 + o * r * 0.9 + up * 0.5, z + d * h * 1.15 + o * r * 1.3 + up], 0.037, fire, 0.6, n=20, seg=12, belly=0.32)
    z, d = at(0.88), (at(0.99) - at(0.93)).normalized()
    tongue(K, t, [z, z + d * 0.10, z + d * 0.22 + Vector((0, -0.01, 0.05))], 0.046, core, 0.9, n=18, seg=14, belly=0.35)
    t['i'] = i
    return t


# She has been a person nine times and is better at it than most.
def fox(K):
    fur = gouache(K, 'fur', '8a92c4', 'f0eee8', 'ffffff', 0.05, 1.1, 'ffffff', '262c58', rough=0.85, stroke=0.14)
    mug = gouache(K, 'mug', '9aa2cc', 'f6f2ea', 'ffffff', 0.55, 1.00, 'ffffff', '2c3260', rough=0.62, stroke=0.06, line=0.3, art=vixen(), back=-0.02)
    brush = gouache(K, 'brush', '5a6cb0', 'dfe6f6', 'ffffff', 0.15, 0.85, 'ffffff', '141c48', rough=0.8, stroke=0.42, lay=(26.0, 26.0, 2.2), line=0.4)
    shade = gouache(K, 'brushb', '3a54a0', 'a6bcea', 'e8f2ff', 0.15, 0.95, 'ffffff', '101848', rough=0.8, stroke=0.42, lay=(26.0, 26.0, 2.2), line=0.4)
    tip = gouache(K, 'brusht', '1c3a9c', '4a86e4', 'a0dcff', 0.35, 1.20, 'd8f6ff', '0a1040', rough=0.7, stroke=0.40, lay=(26.0, 26.0, 2.2), line=0.3, glow=0.15)
    fire = flare(K, 'foxfire', 'c8f8ff', '58ccff', '2a6cf4', 0.3, 1.5, 1.45, '4aa8ff', strand=0.30)
    core = flare(K, 'foxcore', 'ffffff', 'e0fbff', '9ae8ff', 0.3, 1.5, 1.9, 'c8f4ff', strand=0.1)
    hair = gouache(K, 'hair', '05071a', '121a44', '34488c', 0.45, 1.20, '8aa8f0', '02030c', rough=0.38, stroke=0.55, lay=(36.0, 36.0, 1.6), line=0.3)
    coat = gouache(K, 'coat', '070c2a', '16245e', '2f4a9c', 0.05, 0.80, '9cbcff', '03051a', rough=0.62, art=foxhem(), foil=0.25)
    sleeve = gouache(K, 'sleeve', '070c2a', '16245e', '2f4a9c', 0.25, 0.80, '9cbcff', '03051a', rough=0.62, art=prints.firehem(1.0, 0.36, '081034', SEA), foil=0.25)
    lining = gouache(K, 'lining', '1c3a8c', '4a7cd0', 'a0ccff', 0.0, 0.8, 'd8f0ff', '0a1440', rough=0.7)
    skirt = gouache(K, 'skirt', '7a86c0', 'eceaf0', 'ffffff', 0.0, 0.55, 'ffffff', '232a5c', rough=0.75, art=prints.faintcloud(1.6, 0.40, '9ab4ec', 0.09, rows=2))
    white = gouache(K, 'white', '8a94c4', 'f2f0ec', 'ffffff', 0.3, 0.9, 'ffffff', '262c58', rough=0.7)
    ink, gold = gouache(K, 'ink', '05071a', '10163a', '2c3a78', 0.0, 0.9, '7f9ce8', '02030c'), K.mat('gold', 'f0b23c', rough=0.28, metal=1.0)
    tie = gouache(K, 'tie', '1a3a94', '3f7ede', '9cdcff', 0.1, 0.7, 'e0f8ff', '081040', rough=0.6, art=prints.ribbon(0.6, 0.08, 'f0f8ff'), foil=0.2)
    rouge = gouache(K, 'rouge', '4a0a16', '9c2028', 'c84038', 0.4, 1.0, 'e88070', '2a040c', rough=0.75, line=0)
    body = K.empty(K.root, (0, 0, 0.30))
    carve(K, body, [egg((0, 0, 0.27), (0.140, 0.120, 0.16)), limb((0, 0, 0.36), (0, -0.01, 0.48), 0.060, 0.056)], white, step=0.008)
    cloth(K, body, [((0, 0, 0.205), 0.145, 0.128, 0.01), ((0, 0, 0.06), 0.205, 0.180, 0.05), ((0, 0, -0.10), 0.275, 0.240, 0.08), ((0, 0.01, -0.235), 0.325, 0.290, 0.10)], skirt, 9, 3, 0.014)
    cloth(K, body, [((0, 0, 0.415), 0.092, 0.084, 0.0), ((0, 0, 0.355), 0.168, 0.132, 0.01), ((0, 0, 0.215), 0.180, 0.152, 0.02), ((0, 0.005, 0.05), 0.245, 0.215, 0.05), ((0, 0.015, -0.115), 0.325, 0.295, 0.07), ((0, 0.03, -0.215), 0.375, 0.350, 0.08)], coat, 8, 5, 0.016, gap=1.05, rag=0.0, inner=lining)
    for s in (-1, 1):   # the wide white collar of a coat that is usually worn over the head
        band(K, body, [(s * 0.060, 0.085, 0.430), (s * 0.098, 0.020, 0.420), (s * 0.090, -0.075, 0.372), (s * 0.040, -0.140, 0.300), (s * 0.012, -0.160, 0.225)], lambda t: 0.052 - 0.006 * t, white, up=(s * 0.9, -0.3, 0.4), thick=0.022)
        band(K, body, [(s * 0.066, 0.095, 0.412), (s * 0.122, 0.020, 0.398), (s * 0.118, -0.085, 0.348), (s * 0.066, -0.150, 0.280), (s * 0.034, -0.168, 0.215)], 0.013, tie, up=(s * 0.9, -0.3, 0.4), thick=0.024)
    for x, c in ((-1, 0.7), (1, -0.6)):   # the ribbon, tied once
        band(K, body, [(0.01, -0.172, 0.228), (0.045 * x, -0.232, 0.150), (0.075 * x + 0.02, -0.300, 0.020), (0.13 * x + 0.05, -0.360, -0.09), (0.22 * x + 0.08, -0.350, -0.16)], lambda t: 0.050 + 0.030 * t, tie, up=(1, 0, 0.2), curl=c)
    band(K, body, [(0.01, -0.182, 0.232), (0.070, -0.222, 0.262), (0.122, -0.206, 0.236), (0.078, -0.214, 0.212), (0.01, -0.186, 0.226)], 0.044, tie, up=(0.1, -0.5, 1), thick=0.014)
    carve(K, body, [egg((0.010, -0.194, 0.228), (0.030, 0.022, 0.026))], white, step=0.005)
    n = K.empty(body, (-0.075, -0.220, 0.100))   # and what hangs from it was somebody's
    K.tube([(0.05, 0.03, 0.11), (0.01, 0.00, 0.05), (0, -0.01, 0.02)], 0.006, gold, n)
    K.turned([(0.020, -0.010), (0.038, 0), (0.020, 0.010)], gouache(K, 'jade', '0a5a6a', '4ac8d0', 'd0fff8', 0.3, 0.5, 'f0ffff', '02242e', rough=0.3), n, (0, -0.014, -0.012), seg=30).rotation_euler = (math.pi / 2, 0, 0)
    for i in range(7):
        a = i / 7 * T
        tongue(K, n, [(math.cos(a) * 0.004, -0.020 + math.sin(a) * 0.004, -0.045), (math.cos(a) * 0.016, -0.034 + math.sin(a) * 0.012, -0.10), (math.cos(a) * 0.020, -0.054 + math.sin(a) * 0.012, -0.170)], 0.011, rouge, 1.0, tip=0.5, n=10, seg=8)
    head = K.empty(body, (0, -0.035, 0.560))
    head['head'] = 1
    # A narrow face: cheekbones, and a muzzle she can put away when there is company.
    skull = [egg((0, 0.012, 0.028), (0.196, 0.188, 0.182)), limb((0, -0.110, -0.040), (0, -0.216, -0.068), 0.080, 0.034), limb((0, -0.156, 0.080), (0, -0.212, -0.046), 0.022, 0.022), limb((0, -0.100, -0.110), (0, -0.172, -0.122), 0.056, 0.026)] + [egg((s * 0.102, -0.086, -0.044), (0.090, 0.088, 0.072), (0, s * 0.4, 0)) for s in (-1, 1)]
    carve(K, head, skull, mug, melt=0.032, step=0.0062, minus=[egg((s * 0.100, -0.216, 0.020), (0.062, 0.050, 0.044), (0, s * -0.40, 0)) for s in (-1, 1)] + [limb((s * 0.002, -0.246, -0.096), (s * 0.046, -0.206, -0.098), 0.0050, 0.0046) for s in (-1, 1)] + [limb((s * 0.046, -0.206, -0.098), (s * 0.096, -0.156, -0.066), 0.0046, 0.0024) for s in (-1, 1)], bite=0.005)
    carve(K, head, [egg((0, -0.246, -0.054), (0.019, 0.013, 0.012)), egg((0, -0.243, -0.064), (0.008, 0.010, 0.010))], ink, melt=0.010, step=0.0035)
    for s in (-1, 1):   # she is already looking at your liver
        gaze(K, head, (s * 0.096, -0.166, 0.020), 0.062, s, mug, '62d4ff', '0c2c96', 'e8f2ff', 0.9, (s * -0.06, 0.02), 0.47, 0.40, 0.40, 1.0, (1.24, 0.58, 0.74), 1.12)
        band(K, head, [(s * 0.030, -0.212, -0.004), (s * 0.066, -0.226, 0.024), (s * 0.120, -0.212, 0.044), (s * 0.176, -0.162, 0.064), (s * 0.232, -0.105, 0.112)], lambda t: 0.007 + 0.014 * math.sin(min(1, t * 1.1) * math.pi), ink, up=(0, -0.3, 1), thick=0.014)
        tongue(K, head, [(s * 0.160, -0.174, 0.020), (s * 0.200, -0.140, 0.040), (s * 0.240, -0.092, 0.098)], 0.014, rouge, 0.4)
        for q in range(5):   # cheeks that end in points
            tongue(K, head, [(s * 0.138, -0.070 + q * 0.02, -0.020 - q * 0.026), (s * 0.214, -0.082 + q * 0.022, -0.050 - q * 0.034), (s * (0.276 - q * 0.018), -0.050 + q * 0.03, -0.090 - q * 0.040)], 0.036, fur, 0.55)
    # Black hair, parted in the middle, pinned up at the back.
    carve(K, head, [egg((0, 0.040, 0.050), (0.214, 0.196, 0.182)), egg((0, 0.080, -0.060), (0.165, 0.150, 0.130))], hair, melt=0.03, step=0.008, minus=[egg((0, -0.215, -0.030), (0.200, 0.170, 0.205))], bite=0.02)
    for s in (-1, 1):
        for q in range(9):   # combed from the parting
            y = -0.135 + 0.034 * q
            z = 0.200 + 0.030 * math.sin(math.pi * (q + 1) / 10)
            tongue(K, head, [(s * 0.004, y, z), (s * 0.110, y - 0.010 + 0.010 * q, z + 0.020), (s * 0.214, y + 0.040, 0.110), (s * 0.196, y + 0.110, -0.030), (s * 0.070, 0.215, -0.060)], 0.032, hair, 0.42, n=26, seg=12, belly=0.4)
        for q in range(4):   # two long locks left out on purpose
            k, l = 0.014 * (q - 1.5), (0.44, 0.54, 0.50, 0.40)[q]
            tongue(K, head, [(s * 0.140, -0.110 + 0.02 * q, 0.140), (s * (0.232 + 0.004 * q), -0.128 + 0.024 * q, 0.030), (s * (0.214 + k), -0.136 + 0.022 * q, -l * 0.45), (s * (0.150 + k), -0.165 + 0.024 * q, -l * 0.75), (s * (0.196 + k * 2), -0.205 + 0.026 * q, -l)], 0.032, hair, 0.45, n=28, seg=12, belly=0.35)
        K.turned([(0.030, -0.018), (0.040, 0), (0.030, 0.018)], white, head, (s * 0.196, -0.136, -0.225), seg=24)
    bun = [egg((0, 0.232, -0.045), (0.100, 0.066, 0.078)), limb((-0.055, 0.262, -0.020), (0.058, 0.262, -0.075), 0.032)]
    carve(K, head, bun, hair, melt=0.02, step=0.007)
    pin = K.tube([(-0.225, 0.236, -0.004), (0.225, 0.236, -0.068)], 0.012, gold, head)
    for s in (-1, 1):   # a pin with a drop of the same fire at the end; from behind it is the first thing you see
        K.ball((s * 0.236, 0.236, -0.036 - s * 0.034), 0.030, core, head, seg=22)
        K.turned([(0.012, -0.010), (0.024, 0), (0.012, 0.010)], gold, head, (s * 0.206, 0.236, -0.036 - s * 0.030), seg=18).rotation_euler = (0, math.pi / 2, 0)
    ears = []
    for s in (-1, 1):
        e = K.empty(head, (s * 0.118, 0.010, 0.160))
        q = [(0, 0, -0.05), (s * 0.030, 0.0, 0.10), (s * 0.070, 0.015, 0.21), (s * 0.120, 0.050, 0.345)]
        tongue(K, e, q, 0.108, fur, 0.42, tip=0.02, belly=0.28, n=28, seg=20)
        tongue(K, e, [(x, y - 0.030, z + 0.012) for x, y, z in q[:3]] + [(s * 0.100, 0.005, 0.285)], 0.068, lining, 0.36, belly=0.30)
        b = [(s * 0.062, 0.010, 0.170), (s * 0.090, 0.022, 0.250), (s * 0.126, 0.056, 0.375)]
        tongue(K, e, b, 0.066, ink, 0.50, tip=0.02, belly=0.10)
        for k in range(4):
            tongue(K, e, [(s * (-0.040 + 0.022 * k), -0.050, 0.010), (s * (-0.020 + 0.026 * k), -0.066, 0.070), (s * (0.010 + 0.026 * k), -0.050, 0.130 - 0.012 * k)], 0.018, fur, 0.5, n=14, seg=8)
        ears.append(e)
    arms = []
    for s in (-1, 1):
        a = K.empty(body, (0.135 * s, -0.01, 0.345))
        carve(K, a, [limb((s * 0.04, -0.01, -0.08), (s * 0.075, -0.155, -0.125), 0.042, 0.036)], fur, step=0.007)
        cloth(K, a, [((s * -0.03, 0, 0.035), 0.078, 0.082, 0.01), ((s * 0.035, 0.0, -0.045), 0.096, 0.094, 0.03), ((s * 0.064, -0.055, -0.125), 0.128, 0.112, 0.06), ((s * 0.084, -0.085, -0.225), 0.168, 0.130, 0.09)], sleeve, 5, 6 + s, 0.016, inner=lining)
        cloth(K, a, [((s * 0.082, -0.082, -0.212), 0.172, 0.134, 0.09), ((s * 0.088, -0.092, -0.254), 0.180, 0.146, 0.13)], white, 5, 6 + s, 0.012, rag=0.040, inner=lining)
        arms.append(a)
    palm = paw(K, arms[0], (-0.086, -0.225, -0.115), fur, -1, 0.72, (1.20, 0.10, -0.15), ink, 1)   # the bead floats over her palm; it has never once been put down
    bead = K.empty(palm, (0.0, 0.175, 0.055))
    bead['weapon'] = 1
    pearl = flare(K, 'pearl', 'e8ffff', '9cecff', '5ab4ff', 0.2, 1.15, 1.6, 'f0ffff', strand=0.40)
    K.ball((0, 0, 0), 0.112, pearl, bead, seg=48)
    K.ball((0, 0, 0), 0.124, K.mat('glassy', 'c8f4ff', rough=0.05, glass=1.0, ior=1.12), bead, seg=48)
    for o, q in (((-0.35, -0.75, 0.55), 1), ((0.75, -0.45, -0.25), -1), ((0.25, 0.80, 0.50), 1), ((-0.80, 0.30, -0.20), -1)):   # something turns over in its sleep in there
        n = Vector(o).normalized()
        swirl(K, bead, tuple(n * 0.113), o, 0.062, 0.0085, core, q, 1.25)
    for i in range(6):   # it burns
        a = i / 6 * T
        c, d = math.cos(a), math.sin(a)
        tongue(K, bead, [(c * 0.108, 0.02, d * 0.108), (c * 0.165 - d * 0.03, 0.05, d * 0.150 + c * 0.03), (c * 0.150 - d * 0.10, 0.09, d * 0.150 + c * 0.10), (c * 0.185 - d * 0.16, 0.13, d * 0.185 + c * 0.16)], 0.026, fire, 0.6, n=20, seg=12, belly=0.3)
    lit(K, 'bead', (0, 0.02, -0.02), (0.25, 0.75, 1.0), 4.5, bead)
    paw(K, arms[1], (0.088, -0.222, -0.125), fur, 1, 0.70, (0.55, 0.35, 0.40), ink, -1)
    legs = []
    for s in (-1, 1):
        g = K.empty(K.root, (s * 0.095, 0, 0.26))
        carve(K, g, [limb((0, 0, 0), (s * 0.01, 0.01, -0.17), 0.060, 0.042)], white, melt=0.03, step=0.007)
        carve(K, g, [block((s * 0.012, -0.045, -0.222), (0.098, 0.215, 0.060), soft=0.03), limb((s * 0.012, -0.120, -0.215), (s * 0.012, -0.180, -0.170), 0.032, 0.010)], tie, melt=0.03, step=0.007)
        K.ball((s * 0.012, -0.150, -0.188), 0.018, white, g, seg=16)
        g['swing'] = s > 0
        legs.append(g)
    tails = [tail(K, body, i, brush, shade, tip, fire, core) for i in range(9)]
    return body, arms, legs, ears, tails


# He is never late, he is very sorry, and he has your name spelled right.
def reaper(K):
    robe = gouache(K, 'robe', '05060e', '141826', '30384e', 0.0, 1.0, '96a6cc', '020308', rough=0.72, stroke=0.30, lay=(18.0, 18.0, 2.0), art=shroud(2.4, 0.80, 0.13, 3))
    sleeve = gouache(K, 'rsleeve', '05060e', '141826', '30384e', 0.2, 0.9, '96a6cc', '020308', rough=0.72, stroke=0.30, lay=(18.0, 18.0, 2.0), art=shroud(1.2, 0.46, 0.11, 2, False))
    bone = gouache(K, 'bone', '5c6078', 'cfccc4', 'f4f0e4', 0.0, 0.9, 'ffffff', '1c1e34', rough=0.88, stroke=0.30)
    lining = gouache(K, 'rlining', '20283c', '566484', '98a8c4', 0.0, 0.8, 'd8e4f8', '0a0e1c', rough=0.85)
    skin = gouache(K, 'pale', '7c86b0', 'dfe2ec', 'ffffff', 0.50, 0.95, 'ffffff', '3a4070', rough=0.62, stroke=0.05, line=0.25, art=pallor(), back=-0.04, glow=0.16)
    hands = gouache(K, 'palehand', '7c86b0', 'dfe2ec', 'ffffff', 0.10, 0.8, 'ffffff', '262a50', rough=0.65, stroke=0.05, line=0.25)
    hair = gouache(K, 'hair', '020206', '0c0e1a', '2a3044', 0.3, 1.2, '8094c4', '010103', rough=0.36, stroke=0.55, lay=(38.0, 38.0, 1.6), line=0.3)
    felt = gouache(K, 'horsehair', '020206', '0c0e18', '262c3e', 0.9, 1.5, '9cb0dc', '010103', rough=0.55, stroke=0.5, lay=(3.0, 3.0, 60.0))
    ink, silver = gouache(K, 'ink', '030308', '0c0e18', '282e40', 0.0, 0.9, '7a8cb8', '010103'), K.mat('silver', 'b8c4dc', rough=0.34, metal=1.0)
    cold = flare(K, 'cold', 'ffffff', 'dcfaff', '8ad8ff', 0.1, 1.1, 1.85, '7ad0ff', strand=0.12)
    flame = flare(K, 'coldflame', 'ffffff', '8ce4ff', '2a6cf4', 0.1, 1.3, 1.6, '4aa8ff', strand=0.3)
    writ = gouache(K, 'writ', '8a8880', 'e2dccc', 'fbf6e8', 0.1, 1.0, 'ffffff', '2a2a40', rough=0.9, stroke=0.12, line=0.2, art=names(1.9, 0.17, '1878f0', 2, 4, '20283c'), glow=0.22)
    oath = gouache(K, 'oath', '04050c', '0c101e', '1c2438', 0.0, 0.9, '96a6cc', '010206', rough=0.75, art=names(0.80, 0.30, '6ad4ff', 3, 7, '8aa4d0', k=0.76), glow=1.5, stroke=0.1, line=0.2)
    body = K.empty(K.root, (0, 0, 0.36))
    carve(K, body, [egg((0, 0, 0.27), (0.165, 0.125, 0.17)), limb((-0.115, 0, 0.365), (0.115, 0, 0.365), 0.072), limb((0, 0, 0.36), (0, -0.015, 0.52), 0.060, 0.056)], robe, melt=0.05, step=0.008)
    cloth(K, body, [((0, 0, 0.200), 0.150, 0.130, 0.01), ((0, 0, 0.02), 0.205, 0.175, 0.05), ((0, 0, -0.16), 0.265, 0.235, 0.08), ((0, 0.01, -0.300), 0.300, 0.270, 0.09)], bone, 8, 3, 0.014)
    # The coat falls to the ground and keeps going a little.
    cloth(K, body, [((0, 0, 0.450), 0.098, 0.090, 0.0), ((0, 0, 0.385), 0.202, 0.142, 0.01), ((0, 0, 0.240), 0.198, 0.162, 0.02), ((0, 0.005, 0.040), 0.258, 0.222, 0.05), ((0, 0.020, -0.170), 0.345, 0.315, 0.08), ((0, 0.055, -0.318), 0.430, 0.415, 0.10)], robe, 9, 5, 0.016, gap=0.62, inner=lining)
    for s in (-1, 1):
        band(K, body, [(s * 0.066, 0.080, 0.468), (s * 0.104, 0.010, 0.456), (s * 0.090, -0.085, 0.402), (s * 0.034, -0.146, 0.318), (s * -0.030, -0.168, 0.235)], 0.050, bone, up=(s * 0.9, -0.3, 0.4), thick=0.022)
        band(K, body, [(s * 0.070, 0.090, 0.448), (s * 0.130, 0.010, 0.432), (s * 0.124, -0.090, 0.376), (s * 0.070, -0.152, 0.292), (s * 0.010, -0.172, 0.210)], 0.030, ink, up=(s * 0.9, -0.3, 0.4), thick=0.026)
    K.turned([(0.186, -0.018), (0.200, 0.0), (0.186, 0.018)], bone, body, (0, 0, 0.205), seg=60).scale = (1.02, 0.88, 1)   # a cord, knotted once
    for x in (-1, 1):
        K.tube([(0.01, -0.182, 0.205), (0.018 * x + 0.01, -0.225, 0.120), (0.034 * x + 0.01, -0.270, 0.010), (0.044 * x + 0.02, -0.310, -0.070 - 0.03 * x)], 0.0115, bone, body)
        for i in range(8):
            a = i / 8 * T
            p = Vector((0.044 * x + 0.02, -0.310, -0.075 - 0.03 * x))
            tongue(K, body, [p, p + Vector((math.cos(a) * 0.018, math.sin(a) * 0.014 - 0.012, -0.05)), p + Vector((math.cos(a) * 0.024, math.sin(a) * 0.016 - 0.030, -0.12))], 0.012, bone, 1.0, tip=0.5, n=10, seg=8)
    carve(K, body, [egg((0.01, -0.192, 0.204), (0.034, 0.024, 0.030))], bone, step=0.005)
    # Down his back, the oath he took: it can be read from a long way off, and that is the point of it.
    band(K, body, [(0, 0.150, 0.420), (0, 0.186, 0.300), (0, 0.205, 0.160), (0, 0.262, 0.000), (0, 0.350, -0.170), (0, 0.480, -0.290)], lambda t: 0.215 + 0.115 * t, oath, up=(1, 0, 0), thick=0.014, n=70)
    head = K.empty(body, (0, -0.030, 0.635))
    head['head'] = 1
    skull = [egg((0, 0.010, 0.030), (0.170, 0.170, 0.182)), egg((0, -0.052, -0.060), (0.132, 0.114, 0.092)), limb((0, -0.085, -0.115), (0, -0.124, -0.140), 0.056, 0.034), limb((0, -0.160, 0.050), (0, -0.192, -0.030), 0.0095, 0.0125), limb((0, -0.184, -0.034), (0, -0.166, -0.044), 0.013, 0.012)]
    skull += [egg((s * 0.092, -0.088, -0.022), (0.050, 0.052, 0.034), (0, s * 0.5, 0)) for s in (-1, 1)] + [limb((s * 0.030, -0.158, 0.070), (s * 0.130, -0.122, 0.076), 0.018, 0.014) for s in (-1, 1)] + [egg((s * 0.172, 0.018, -0.006), (0.018, 0.034, 0.048)) for s in (-1, 1)]
    carve(K, head, skull, skin, melt=0.026, step=0.0058, minus=[egg((s * 0.076, -0.196, 0.024), (0.052, 0.050, 0.034), (0, s * 0.05, 0)) for s in (-1, 1)] + [limb((-0.036, -0.170, -0.094), (0.036, -0.170, -0.092), 0.0034)], bite=0.005)
    lips = gouache(K, 'lips', '3c2c4c', '80607c', 'b898a8', 0.7, 1.0, 'e0c8d0', '140c20', rough=0.6, line=0)
    for z, w, r, y in ((-0.0865, 0.034, 0.0052, 0.0), (-0.0985, 0.025, 0.0062, 0.003)):
        for s in (-1, 1):
            tongue(K, head, [(0, y - 0.1575, z), (s * 0.014, y - 0.1590, z + 0.0015), (s * w, y - 0.1440, z + (0.004 if y == 0 else 0.006))], r, lips, 0.7, n=12, seg=8)
    for s in (-1, 1):   # tired, kind, and lit from inside
        gaze(K, head, (s * 0.074, -0.140, 0.022), 0.048, s, skin, '7ad8ff', '123c9c', 'dfe8f8', 0.0, (s * -0.02, 0.0), 0.50, 0.06, 0.30, 1.0, (1.16, 0.56, 0.66), 1.12)
        band(K, head, [(s * 0.026, -0.172, 0.022), (s * 0.052, -0.184, 0.034), (s * 0.092, -0.174, 0.038), (s * 0.132, -0.142, 0.030), (s * 0.162, -0.110, 0.030)], lambda t: 0.006 + 0.011 * math.sin(min(1, t * 1.1) * math.pi), ink, up=(0, -0.3, 1), thick=0.013)
        tongue(K, head, [(s * 0.026, -0.180, 0.078), (s * 0.082, -0.184, 0.098), (s * 0.150, -0.124, 0.078)], 0.0120, ink, 0.55, belly=0.45)
    R = random.Random(8)
    carve(K, head, [egg((0, 0.050, 0.055), (0.184, 0.172, 0.172)), egg((0, 0.080, -0.050), (0.150, 0.130, 0.140))], hair, melt=0.03, step=0.008, minus=[egg((0, -0.205, -0.030), (0.190, 0.170, 0.170))], bite=0.02)
    for i in range(26):   # hair nobody has cut since, straight down
        row = i // 13
        a = ((i % 13) - 6 + 0.5 * row) / 6 * 1.36
        c, d = math.sin(a), math.cos(a)
        l = 0.58 - 0.12 * abs(a) + 0.05 * (i % 3)
        tongue(K, head, [(c * 0.10, 0.04 + 0.05 * row, 0.160), (c * 0.210, 0.05 + d * (0.200 - 0.02 * row), 0.110), (c * 0.196, 0.05 + d * 0.180, -0.12), (c * 0.170 + 0.02 * (i % 2), 0.06 + d * 0.175, -l * 0.6), (c * 0.205 + 0.03 * (i % 2), 0.10 + d * 0.200, -l)], 0.040, hair, 0.40, n=26, seg=12, belly=0.35)
    for s in (-1, 1):
        for q in range(3):
            l = (0.42, 0.52, 0.36)[q]
            tongue(K, head, [(s * 0.120, -0.070 + 0.02 * q, 0.130), (s * (0.190 + 0.006 * q), -0.080 + 0.024 * q, 0.030), (s * 0.176, -0.090 + 0.024 * q, -l * 0.5), (s * (0.190 + 0.012 * q), -0.120 + 0.030 * q, -l)], 0.028, hair, 0.45, n=24, seg=12, belly=0.35)
    tongue(K, head, [(0.060, -0.110, 0.170), (0.100, -0.196, 0.120), (0.118, -0.186, 0.020), (0.094, -0.176, -0.075)], 0.0125, hair, 0.6, n=20, seg=10, belly=0.3)   # one strand always gets out
    K.turned([(0.172, -0.020), (0.182, 0.0), (0.172, 0.020)], ink, head, (0, 0.010, 0.122), seg=60).scale = (1.0, 1.0, 1)
    K.ball((0, -0.176, 0.128), 0.024, cold, head, (0.8, 0.45, 1.15), seg=22)   # the stone on his headband has not gone out either
    # The hat. It is the hat you see first.
    hat = K.empty(head, (0, 0.030, 0.165))
    hat.rotation_euler = (-0.20, 0.07, 0)
    K.turned([(0, 0.262), (0.098, 0.258), (0.112, 0.246), (0.118, 0.200), (0.136, 0.020), (0.150, 0.004), (0.300, 0.010), (0.430, -0.010), (0.520, -0.040), (0.524, -0.050), (0.430, -0.026), (0.300, -0.008), (0.140, -0.012)], felt, hat, seg=96)
    hat.scale = (0.93, 0.93, 1.0)
    weave = gouache(K, 'weave', '0a0d18', '1e2436', '3a4460', 0.9, 1.5, '8094c4', '010103', line=0)
    for r, z, w, m in ((0.522, -0.044, 0.0085, silver), (0.455, -0.013, 0.0024, weave), (0.390, 0.001, 0.0024, weave), (0.325, 0.010, 0.0024, weave), (0.260, 0.010, 0.0024, weave), (0.200, 0.008, 0.0024, weave)):   # woven one hair at a time
        K.turned([(r - w, z), (r, z + w), (r + w, z), (r, z - w)], m, hat, seg=96)
    for i in range(72):
        a = i / 72 * T
        c, d = math.cos(a), math.sin(a)
        K.tube([(c * 0.155, d * 0.155, 0.008), (c * 0.300, d * 0.300, 0.0125), (c * 0.430, d * 0.430, -0.007), (c * 0.515, d * 0.515, -0.037)], 0.0016, weave, hat)
    K.turned([(0.128, 0.016), (0.146, 0.020), (0.141, 0.062), (0.124, 0.066)], bone, hat, seg=60)
    K.ball((0, 0, 0.276), 0.024, silver, hat, seg=20)
    beads = (cold, ink, bone)
    for s in (-1, 1):   # and the string of beads that holds it on
        P = [(s * 0.180, -0.020, 0.130), (s * 0.205, -0.070, -0.040), (s * 0.150, -0.150, -0.180), (s * 0.040, -0.215, -0.290)]
        for i in range(17):
            K.ball(tuple(spline(P, i / 16)), 0.0150 if i % 3 else 0.0185, beads[0 if i % 6 == 3 else 1 if i % 3 else 2], head, seg=14)
    for i in range(7):
        K.ball((0.0, -0.225 - 0.010 * i, -0.305 - 0.026 * i), 0.0165 if i % 3 else 0.020, beads[0 if i == 6 else 1 if i % 3 else 2], head, seg=14)
    arms = []
    for s in (-1, 1):   # sleeves you could carry a person home in
        a = K.empty(body, (0.165 * s, 0, 0.375))
        carve(K, a, [limb((s * 0.05, -0.02, -0.12), (s * 0.088, -0.168, -0.160), 0.040, 0.034)], hands, step=0.007)
        cloth(K, a, [((s * -0.03, 0, 0.035), 0.084, 0.086, 0.01), ((s * 0.035, 0.0, -0.055), 0.108, 0.104, 0.03), ((s * 0.066, -0.050, -0.165), 0.160, 0.130, 0.06), ((s * 0.092, -0.080, -0.310), 0.225, 0.160, 0.09)], sleeve, 5, 6 + s, 0.016, inner=lining)
        cloth(K, a, [((s * 0.090, -0.078, -0.296), 0.229, 0.164, 0.09), ((s * 0.095, -0.084, -0.326), 0.236, 0.176, 0.13)], bone, 5, 6 + s, 0.012, rag=0.045, inner=lining)
        arms.append(a)
    hold = grip(K, arms[0], (-0.092, -0.205, -0.170), hands, -1, 0.72, (0.55, -0.35, 0))
    pole = K.empty(hold, (0, -0.030, 0))
    pole['weapon'] = 1
    K.tube([(0, 0.02, -0.26), (0, 0, 0), (0, -0.03, 0.26), (0, -0.10, 0.44), (0, -0.20, 0.50)], 0.0155, ink, pole)
    for z in (-0.25, 0.10):
        K.turned([(0.016, -0.012), (0.024, 0), (0.016, 0.012)], silver, pole, (0, 0.02 if z < 0 else -0.010, z), seg=20)
    lamp = K.empty(pole, (0, -0.205, 0.495))
    lamp['hang'] = 1
    lamp.scale = (1.28,) * 3
    lantern(K, lamp, cold, flame, ink, silver, bone)
    other = grip(K, arms[1], (0.092, -0.205, -0.170), hands, 1, 0.72, (0.25, 0.55, 0))   # the register: he lets it run out behind him
    K.turned([(0, -0.140), (0.046, -0.138), (0.052, -0.105), (0.052, 0.105), (0.046, 0.138), (0, 0.140)], writ, other, (0, -0.030, 0), seg=40)
    for z in (-0.165, 0.165):
        K.turned([(0, -0.030), (0.022, -0.026), (0.030, 0), (0.022, 0.026), (0, 0.030)], ink, other, (0, -0.030, z), seg=24)
        K.turned([(0.026, -0.008), (0.035, 0), (0.026, 0.008)], silver, other, (0, -0.030, z * 0.86), seg=24)
    band(K, arms[1], [(0.125, -0.240, -0.140), (0.250, -0.250, -0.120), (0.400, -0.120, -0.200), (0.470, 0.120, -0.120), (0.360, 0.350, 0.020), (0.480, 0.560, 0.130), (0.720, 0.620, 0.120), (0.860, 0.760, 0.260)], 0.170, writ, up=(0.1, -0.1, 1), n=150, curl=0.7, thick=0.008)
    legs = []
    for s in (-1, 1):
        g = K.empty(K.root, (s * 0.095, 0, 0.30))
        carve(K, g, [limb((0, 0, 0), (s * 0.01, 0.01, -0.20), 0.062, 0.050)], ink, melt=0.03, step=0.007)
        carve(K, g, [block((s * 0.012, -0.048, -0.246), (0.106, 0.225, 0.070), soft=0.03), limb((s * 0.012, -0.120, -0.240), (s * 0.012, -0.186, -0.190), 0.036, 0.011)], ink, melt=0.03, step=0.007)
        carve(K, g, [block((s * 0.012, -0.048, -0.286), (0.112, 0.240, 0.022), soft=0.010)], bone, step=0.007)
        g['swing'] = s > 0
        legs.append(g)
    return body, arms, legs, []


def lantern(K, g, cold, flame, ink, silver, bone):   # six panes and a flame that gives no heat
    K.tube([(0, 0, 0), (0, 0, -0.055)], 0.006, silver, g)
    K.turned([(0, -0.050), (0.020, -0.058), (0.060, -0.085), (0.135, -0.112), (0.132, -0.122), (0, -0.122)], ink, g, seg=6)
    K.turned([(0.098, -0.122), (0.116, -0.190), (0.116, -0.290), (0.092, -0.345), (0, -0.345)], cold, g, seg=6)
    K.turned([(0, -0.340), (0.098, -0.342), (0.106, -0.356), (0.070, -0.378), (0, -0.382)], ink, g, seg=6)
    P = [(0.099, -0.122), (0.118, -0.190), (0.118, -0.290), (0.094, -0.345)]
    for i in range(6):
        a = i / 6 * T
        c, d = math.cos(a), math.sin(a)
        K.tube([(c * r, d * r, z) for r, z in P], 0.0080, ink, g)
        K.ball((c * 0.136, d * 0.136, -0.120), 0.013, silver, g, seg=14)
        b = a + T / 12
        e, f = math.cos(b), math.sin(b)
        o = lambda u, z: (e * 0.1055 - f * u, f * 0.1055 + e * u, z)   # a stroke on each pane
        K.tube([o(-0.024, -0.205), o(0.022, -0.200)], 0.0048, ink, g)
        K.tube([o(-0.030, -0.238), o(0.030, -0.234)], 0.0048, ink, g)
        K.tube([o(0.000, -0.185), o(-0.002, -0.240), o(-0.024, -0.285)], 0.0048, ink, g)
        K.tube([o(0.004, -0.240), o(0.028, -0.284)], 0.0042, ink, g)
    for i in range(9):
        a = i / 9 * T
        tongue(K, g, [(0, 0, -0.380), (math.cos(a) * 0.022, math.sin(a) * 0.022, -0.430), (math.cos(a) * 0.028, math.sin(a) * 0.028, -0.505)], 0.013, bone, 1.0, tip=0.5, n=10, seg=8)
    for i in range(5):   # it leaks at the top
        a = i / 5 * T + 0.4
        c, d = math.cos(a), math.sin(a)
        tongue(K, g, [(c * 0.040, d * 0.040, -0.085), (c * 0.085, d * 0.085, -0.030), (c * 0.050, d * 0.050, 0.035), (c * 0.080, d * 0.080, 0.095)], 0.024, flame, 0.7, n=18, seg=12, belly=0.3)
    lit(K, 'lamp', (0, -0.16, -0.22), (0.35, 0.75, 1.0), 5.0, g)


GUESTS = {'fox': fox, 'reaper': reaper}


# Nine tails held up behind her are a wall between her and whoever looks from behind. Seen from the side they stream out after her, seen from the back they lie low, and her ears and pins stay in sight.
def trail(parts, kind, t, d):
    back, side = d in (5, 6, 7), d in (0, 4)
    for g in parts[4]:
        i = g['i']
        low, wide, size = (-0.78, 1.02, 0.80) if d == 6 else (-0.70, 0.86, 0.82) if back else (-0.62, 0.50, 0.84) if side else (-0.10, 0.94, 0.95)
        if kind == 'slide':
            low *= 0.6
        g.rotation_euler = (low + 0.05 * math.sin(t * T * 2 - i * 0.7), 0.335 * (i - 4) * (wide - 1) + (0.075 * math.sin(t * T - i * 0.55) if kind == 'run' else 0), 0)
        g.scale = (size,) * 3


# ---- how they move. cast.act() has already put everybody where they belong; angles are about x, y, z.
def move(parts, name, kind, t=0.0):
    body, arms, legs, ears, *rest = parts
    z, s = body['z'], math.sin(t * T)

    def limbs(which, *angles):
        for g, r in zip(which, angles):
            g.rotation_euler = r
    if name == 'fox':
        fan = {'run': (0.0, 1.0), 'jump': (-0.46, 0.86), 'slide': (0.34, 0.76), 'smash': (-0.06, 0.94)}[kind]
        for g in rest[0]:   # the tails are always half a step behind her
            i = g['i']
            g.rotation_euler = (fan[0] + 0.05 * math.sin(t * T * 2 - i * 0.7), 0.335 * (i - 4) * (fan[1] - 1) + (0.075 * math.sin(t * T - i * 0.55) if kind == 'run' else 0), 0)
        if kind == 'run':
            limbs(arms, (-0.42 + 0.14 * s, 0.10, -0.10), (0.55 * -s, -0.12, 0))
        elif kind == 'jump':
            body.rotation_euler = (0.14, 0, 0)
            limbs(arms, (-0.75, 0.75, 0.0), (0.35, -1.05, 0))
            limbs(legs, (0.70, 0, 0), (-0.55, 0, 0))
        elif kind == 'slide':
            body.rotation_euler = (-0.42, 0.06, 0)
            limbs(arms, (-0.10, 0.55, 0), (0.45, -0.70, 0))
        elif kind == 'smash':   # she puts the bead where you were standing
            body.location.z, body.rotation_euler, body.scale = z - 0.07, (0.10, 0, 0.16), (1.03, 1.03, 0.95)
            limbs(arms, (-0.30, -0.10, 0.15), (0.85, -0.85, 0))
            limbs(legs, (-0.60, 0, 0.15), (0.55, 0, -0.15))
    elif name == 'reaper':
        held = [c for c in arms[0].children if any(w.get('weapon') for w in c.children)]
        if kind == 'run':   # he does not run; the ground hurries
            body.location.z = z + 0.045 * abs(s)
            body.scale, body.rotation_euler = (1, 1, 1), (-0.07, 0.045 * s, 0.05 * s)
            limbs(arms, (-0.62 + 0.10 * s, 0.10, 0.05), (0.16 * -s, -0.16, 0))
            for g in legs:
                g.rotation_euler.x *= 0.72
        elif kind == 'jump':
            body.rotation_euler, body.scale = (-0.06, 0, 0), (1, 1, 1.04)
            limbs(arms, (-0.70, 0.80, 0), (-0.55, -0.95, 0))
            limbs(legs, (0.55, 0, 0), (0.25, 0, 0))
        elif kind == 'slide':
            body.rotation_euler = (-0.38, 0, 0)
            limbs(arms, (-0.20, 0.60, 0), (0.30, -0.65, 0))
        elif kind == 'smash':   # the lantern goes down like a seal on a document
            body.location.z, body.rotation_euler, body.scale = z - 0.06, (0.04, 0, 0.14), (1.03, 1.03, 0.96)
            limbs(arms, (-0.45, 0.05, 0.10), (0.55, -0.85, 0))
            held[0].rotation_euler = (1.35, -0.15, 0)
            limbs(legs, (-0.55, 0, 0.18), (0.45, 0, -0.18))
        plumb(parts, 0.16 * math.sin(t * T + 0.8) if kind == 'run' else {'jump': 0.30, 'slide': -0.45, 'smash': -0.25}[kind])


def plumb(parts, swing=0.0):   # whatever hangs, hangs down
    root = parts[0].parent
    bpy.context.view_layer.update()
    for o in root.children_recursive:
        if o.get('hang'):
            m = (root.matrix_world.inverted() @ o.parent.matrix_world).to_3x3().normalized()
            o.rotation_mode = 'QUATERNION'
            o.rotation_quaternion = m.inverted().to_quaternion() @ Vector((0, 0, 1)).rotation_difference(Vector((0, math.sin(swing), math.cos(swing))))


def idle(parts, name):   # on the mat, waiting to be chosen
    body, arms, legs, ears, *rest = parts
    z = body['z']

    def limbs(which, *angles):
        for g, r in zip(which, angles):
            g.rotation_euler = r
    body.location.z, body.scale = z, (1, 1, 1)
    if name == 'fox':
        body.rotation_euler = (0.03, -0.05, 0.10)
        limbs(arms, (-0.42, 0.10, -0.62), (-0.10, -0.10, 0.10))
        limbs(ears, (0.06, -0.10, 0), (0.12, 0.16, 0))
        limbs(legs, (-0.12, 0, -0.10), (0.10, 0, 0.12))
        for g in rest[0]:
            g.rotation_euler = (0.05 * math.sin(g['i'] * 1.7), 0.05 * math.sin(g['i'] * 2.3), 0)
    else:
        body.rotation_euler = (0.02, 0.0, 0.06)
        limbs(arms, (-0.90, 0.08, -0.30), (-0.10, -0.12, 0.10))
        limbs(legs, (-0.08, 0, -0.08), (0.08, 0, 0.10))
        plumb(parts, 0.04)
