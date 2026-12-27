"""Eight faces to borrow. Each is one carved surface: the chisel and the brush follow the same strokes, so depth and paint are drawn together.

Seven come from Hahoe and one, the groom with the lumps, from Bongsan. A face is 2 units wide, centred on the bridge of the nose; -y is out.
"""
import math
import random

import bpy
import numpy as np
from mathutils import Vector

from kit import srgb
from muse import T, gouache, swirl, tongue
from whittle import carve, cut as facet, egg, limb

TILT = 0.30   # how far back the heroes hold their heads when they run; the small ones are baked leaning the same way


class Face:   # a height map and what is painted on it
    def __init__(self, base, top=1.06, chin=1.12, wide=0.86, taper=0.16, deep=0.62, n=(760, 920)):
        self.X, self.Y = np.meshgrid(np.linspace(-1.15, 1.15, n[0]), np.linspace(-1.3, 1.3, n[1]))
        X, Y = self.X, self.Y
        self.R = np.where(Y > 0, np.hypot(X / wide, Y / top), np.hypot(X / (wide - taper * np.clip(-Y, 0, 1.2) ** 1.6), Y / chin))
        self.inside = self.R < 1
        self.z = deep * np.sqrt(np.clip(1 - self.R ** 2.3, 0, 1))
        self.col = np.ones(X.shape + (3,)) * np.array(srgb(base)[:3])
        self.gilt = np.zeros(X.shape)
        self.bright = np.zeros(X.shape)   # what must stay white: teeth

    def seg(self, pts):   # distance to a line of points, and how far along it
        best, at = np.full(self.X.shape, 9.0), np.zeros(self.X.shape)
        for i, ((x0, y0), (x1, y1)) in enumerate(zip(pts, pts[1:])):
            dx, dy = x1 - x0, y1 - y0
            t = np.clip(((self.X - x0) * dx + (self.Y - y0) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1)
            d = np.hypot(self.X - x0 - t * dx, self.Y - y0 - t * dy)
            m = d < best
            best[m], at[m] = d[m], (i + t[m]) / (len(pts) - 1)
        return best, at

    def paint(self, mask, c, gold=0.0):
        m = np.clip(mask, 0, 1)
        self.col = self.col * (1 - m[..., None]) + np.array(srgb(c)[:3]) * m[..., None]
        self.gilt = self.gilt * (1 - m) + gold * m

    def lump(self, x, y, r, h, squash=1.0):   # a swelling
        self.z += h * np.exp(-(np.hypot(self.X - x, (self.Y - y) * squash) / r) ** 2)

    def dot(self, x, y, r, c, squash=1.0, edge=0.016, gold=0.0):
        self.paint((r - np.hypot(self.X - x, (self.Y - y) * squash)) / edge, c, gold)

    def ridge(self, p, w, h, c=None):
        d, t = self.seg(p)
        k = np.sin(np.pi * np.clip(t * 0.92 + 0.04, 0, 1)) ** 0.5
        self.z += h * np.exp(-(d / w) ** 2) * k
        if c:
            self.paint((w * 0.8 * k - d) / 0.02, c)

    def cut(self, p, w, h, c='1a0f0a', k=1.0, ends=0.35):   # a gouge, darkest at the bottom
        d, t = self.seg(p)
        ww = w * (ends + (1 - ends) * np.sin(np.pi * np.clip(t, 0.02, 0.98)))
        self.z -= h * np.exp(-(d / ww) ** 2)
        self.paint(np.clip((ww * 0.95 - d) / (ww * 0.3), 0, 1) * k, c)

    def line(self, p, w, c, gold=0.0, ends=0.25):   # paint alone
        d, t = self.seg(p)
        self.paint((w * (ends + (1 - ends) * np.sin(np.pi * np.clip(t, 0.02, 0.98))) - d) / 0.010, c, gold)

    def nose(self, h, w=0.10, flare=0.05, top=0.34, tip=-0.16, wings=0.10, spread=0.13):
        d, t = self.seg([(0, top), (0, tip)])
        self.z += h * np.exp(-(d / (w + flare * t)) ** 3) * (0.40 + 0.70 * t)
        for s in (-1, 1):
            self.lump(s * spread, tip + 0.01, 0.085, wings)
            self.dot(s * spread * 0.62, tip - 0.075, 0.034, '1a0f0a', 1.6)

    def eye(self, x, y, a, b, turn, white='ffe9bc', pupil=0.42, look=(0.0, 0.0), rim='140a0c', out=0.05, bore=0.16):   # an almond with a hole bored in it
        c, s = math.cos(turn), math.sin(turn)
        u, v = (self.X - x) * c + (self.Y - y) * s, -(self.X - x) * s + (self.Y - y) * c
        e = np.hypot(u / a, v / b)
        self.paint((1.30 - e) / 0.10, rim)
        self.paint((1.0 - e) / 0.10, white)
        self.z += out * np.clip(1.2 - e, 0, 1)
        q = np.hypot(u - look[0] * a, v - look[1] * b) / (b * pupil * 2)
        hole = np.clip((1.0 - q) / 0.12, 0, 1) * (e < 1.05)
        self.paint(hole, '08040a')
        self.z -= bore * hole

    def teeth(self, p, w, n, c='fff2d4', gap=0.12):   # a row along a line
        d, t = self.seg(p)
        k = np.abs((t * n) % 1 - 0.5) * 2
        m = np.clip((w - d) / 0.012, 0, 1) * np.clip((1 - gap - k) / 0.08, 0, 1) * (t > 0.015) * (t < 0.985)
        self.paint(m, c)
        self.bright = np.maximum(self.bright, m)
        deep = max(self.z[m > 0.5].max() - 0.02, 0) if (m > 0.5).any() else 0   # they stand level with the lips, not at the back of the throat
        row = np.exp(-(d / (w * 1.5)) ** 4) * (t > 0.015) * (t < 0.985)
        self.z = self.z * (1 - m) + (self.z * 0.45 + deep * 0.55 + 0.02) * m
        self.z += 0.012 * m * row

    def finish(self, base, dirt, seed=5, worn=0.34, chisel=1.0):
        X, Y, (H, W) = self.X, self.Y, self.X.shape
        rng = np.random.default_rng(seed)

        def cloud(ny, nx):
            g = rng.random((ny + 1, nx + 1))
            gx, gy = np.linspace(0, nx - 0.01, W), np.linspace(0, ny - 0.01, H)
            ix, iy = gx.astype(int), gy.astype(int)
            fx, fy = (gx - ix)[None], (gy - iy)[:, None]
            fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
            return (g[iy][:, ix] * (1 - fx) + g[iy][:, ix + 1] * fx) * (1 - fy) + (g[iy + 1][:, ix] * (1 - fx) + g[iy + 1][:, ix + 1] * fx) * fy
        g0 = self.gilt.copy()
        # The brush went on in long strokes that follow the cheek; hands have taken some of it off again.
        stroke = cloud(70, 9) * 0.65 + cloud(140, 14) * 0.35
        self.col *= (0.84 + 0.34 * stroke)[..., None]
        self.paint(np.clip((cloud(24, 20) - 0.62) * 2.0, 0, worn) * (self.R < 0.97), dirt)
        self.paint(np.clip((self.R - 0.88) * 6, 0, 0.80), '24100c')
        # Dark at the chin, light on the brow.
        self.col *= np.clip(0.80 + 0.26 * (Y + 0.9) / 1.4, 0.62, 1.12)[..., None]
        self.gilt = g0
        self.col = self.col * (1 - self.bright[..., None]) + np.array(srgb('fff6dc')[:3]) * self.bright[..., None] * 1.15
        # Chisel marks: shallow scoops, side by side.
        sx, sy = X * 7.5 + 0.5 * np.sin(Y * 4), Y * 5.0 + 0.4 * np.sin(X * 5)
        self.z += 0.010 * chisel * (np.abs(np.sin(sx * math.pi)) * np.abs(np.sin(sy * math.pi)) - 0.4) * (1 - 0.5 * g0) + 0.004 * (cloud(60, 60) - 0.5)
        return self


def arc(x0, y0, x1, y1, lift, n=14):
    return [(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n + lift * math.sin(math.pi * i / n)) for i in range(n + 1)]


def both(p):
    return [p, [(-x, y) for x, y in p]]


def jawline(f, y, lift, c='1a0c08'):   # a jaw on strings, so it can laugh by itself
    for p in both(arc(0.40, y, 0.80, y + lift, -0.03)):
        f.cut(p, 0.020, 0.08, c, 1, 0.8)
    for s in (-1, 1):
        for q in (-0.035, 0.035):
            f.dot(s * 0.63, y + lift * 0.5 + q * 1.7, 0.020, '140807')
        f.line([(s * 0.63, y + lift * 0.5 - 0.06), (s * 0.63, y + lift * 0.5 + 0.06)], 0.013, 'e0c088', 0, 1)


def yangban(n):   # the gentleman: everything is funny to him
    f = Face('c07034', 1.06, 1.14, 0.86, 0.17, n=n)
    f.nose(0.46, 0.115, 0.055)
    for p in both(arc(.16, -.02, .62, -.10, .10)): f.ridge(p, .17, .19)
    for p in both(arc(.10, .44, .66, .40, .13)): f.ridge(p, .10, .14)
    for p in both(arc(.11, .54, .68, .46, .14)): f.cut(p, .046, .02, '1c0f10')
    for p in both(arc(.16, .21, .60, .15, .12)): f.cut(p, .050, .10, '120808')
    for p in both(arc(.58, .22, .74, .30, .0)) + both(arc(.60, .17, .77, .19, .0)): f.cut(p, .013, .03, '5b2a14', .8)
    for p in both(arc(.19, -.10, .47, -.38, -.05)): f.cut(p, .030, .07, '5b2a14', .85)
    f.cut(arc(-.38, -.36, .38, -.36, -.17), .088, .17, '1a0808')
    f.cut(arc(-.40, -.33, .40, -.33, -.14), .030, -.04, 'a8341f')
    f.cut(arc(-.36, -.44, .36, -.44, -.21), .030, -.05, 'a8341f')
    jawline(f, -.36, .10)
    f.lump(0, -.86, .22, .13)
    for y in (.68, .78, .88): f.cut(arc(-.38 + (y - .68) * .4, y, .38 - (y - .68) * .4, y, .05), .014, .035, '6e3518', .75)
    return f.finish('c07034', '7a4420')


def seonbi(n):   # the scholar: nobody has read what he has read
    f = Face('94442a', 1.08, 1.16, 0.85, 0.24, n=n)
    f.nose(0.50, 0.105, 0.085, .36, -.14, .15, .165)
    for p in both(arc(.26, -.10, .70, .02, .08)): f.ridge(p, .13, .24)          # cheekbones you could hang a hat on
    for p in both([(.10, .30), (.30, .44), (.52, .58), (.70, .62)]): f.ridge(p, .085, .20)
    for p in both([(.09, .36), (.28, .52), (.50, .66), (.72, .70)]): f.cut(p, .050, .0, '180c10')
    for s in (-1, 1): f.eye(s * .37, .22, .185, .088, s * .34, 'ffe2a4', .44, (s * -.22, .05))
    for p in both(arc(.06, .36, .045, .56, .0)): f.cut(p, .017, .06, '4a1c10', .9)
    for p in both(arc(.23, -.16, .42, -.60, -.02)): f.cut(p, .032, .10, '4a1c10', .9)
    for s in (-1, 1): f.lump(s * .50, -.42, .16, -.10)
    f.cut(arc(-.32, -.56, .32, -.56, .15), .062, .14, '160708')
    f.teeth(arc(-.20, -.475, .20, -.475, .065), .026, 7)
    f.cut(arc(-.34, -.50, .34, -.50, .16), .028, -.05, '8a2a1c')
    jawline(f, -.56, .10)
    f.lump(0, -.90, .19, .16)
    for i in range(9):   # a beard of nine hairs, painted
        x = (i - 4) * .040
        f.line([(x, -.74), (x * 1.5 + .01, -.88), (x * 1.25, -1.05)], .011, '1a0c10')
    for y in (.80, .89): f.cut(arc(-.30, y, .30, y, .05), .013, .03, '4a1c10', .7)
    return f.finish('94442a', '5a2814')


def choraengi(n):   # the servant who says it out loud
    f = Face('aa5028', 1.02, 1.12, 0.82, 0.32, n=n)
    f.nose(0.30, 0.10, 0.075, .26, -.06, .12, .14)
    f.lump(0, -.04, .10, .10)
    for s, y, r in ((-1, .23, .170), (1, .16, .145)):   # eyes on springs
        f.lump(s * .37, y, .20, .26)
        f.dot(s * .37, y, r + .034, '160a0c')
        f.dot(s * .37, y, r, 'fff0c8')
        f.dot(s * .37, y, r, 'fff0c8')
        f.dot(s * .36, y - .01, .074, '08040a')
        f.lump(s * .36, y - .01, .052, -.20)
    f.cut(arc(-.62, .50, -.14, .60, .10), .042, .0, '180c10')
    f.cut(arc(.14, .40, .66, .52, .06), .042, .0, '180c10')
    f.ridge(arc(-.62, .44, -.14, .54, .10), .07, .12)
    f.ridge(arc(.14, .35, .66, .46, .06), .07, .12)
    for s in (-1, 1): f.lump(s * .52, -.32, .17, -.20)
    m = [(-.40, -.30), (-.22, -.36), (.00, -.42), (.18, -.52), (.34, -.70)]   # half a grin
    f.cut(m, .115, .20, '180608', 1, .45)
    f.teeth([(x + .010, y + .052) for x, y in m], .036, 8)
    f.teeth([(x - .020, y - .060) for x, y in m[1:4]], .026, 4)
    f.cut([(x + .03, y + .115) for x, y in m], .026, -.07, 'b03a20')
    f.cut([(x - .04, y - .112) for x, y in m], .026, -.07, 'b03a20')
    f.cut(arc(-.50, -.16, -.46, -.46, -.05), .022, .06, '5a2410', .9)
    f.lump(.02, -.90, .15, .17)
    for y in (.68, .77): f.cut(arc(-.36, y + .02, .30, y - .02, .07), .014, .04, '5a2410', .8)
    return f.finish('aa5028', '6e3418')


def bune(n):   # she knows, and you know she knows
    f = Face('ecb68c', 1.08, 1.10, 0.76, 0.20, n=n)
    f.nose(0.26, 0.082, 0.030, .32, -.12, .05, .105)
    for p in both(arc(.20, -.04, .54, -.10, .06)): f.ridge(p, .15, .09)
    for p in both(arc(.13, .40, .56, .33, .12)): f.cut(p, .024, .0, '241216')
    for p in both(arc(.14, .15, .54, .17, .11)): f.cut(p, .042, .07, '140a10')
    for p in both(arc(.50, .18, .62, .26, .0)): f.cut(p, .014, .02, '140a10')
    for s in (-1, 1): f.dot(s * .42, -.17, .105, 'd8492c', 1.0, .05)
    f.dot(0, .60, .062, 'd0341f')
    f.lump(0, -.44, .13, .06)
    f.cut(arc(-.22, -.40, .22, -.40, -.09), .058, -.03, 'c42c22')
    f.cut(arc(-.25, -.375, .25, -.375, -.10), .014, .06, '3a0808')
    hair = np.clip((f.Y - (.83 - .75 * np.abs(f.X) ** 1.4)) / .012, 0, 1)
    f.paint(hair, '1a1218')
    f.z += .10 * hair * np.sqrt(np.clip(1 - f.R, 0, 1)) + .010 * hair * np.sin(np.arctan2(f.Y - .72, f.X) * 34)
    f.line([(0, .82), (0, 1.08)], .012, 'd8a070', 0, 1)
    f.line(arc(-.55, .50, .55, .50, .36), .020, 'f0b23c', 1.0, 1)
    f.dot(0, .865, .052, 'f0b23c', gold=1.0)
    f.dot(0, .865, .028, 'c8302a')
    return f.finish('ecb68c', 'c08a5c', worn=0.22, chisel=0.35)


def gaksi(n):   # the bride is not allowed to speak
    f = Face('f0dcc4', 1.10, 1.08, 0.80, 0.18, n=n)
    f.nose(0.24, 0.085, 0.030, .32, -.14, .04, .105)
    for p in both(arc(.18, .37, .58, .34, .07)): f.cut(p, .020, .0, '2a161c')
    f.cut(arc(.17, .17, .56, .16, -.07), .030, .07, '140a10')
    f.cut(arc(-.56, .15, -.17, .17, -.045), .022, .06, '140a10')   # one eye a little less shut than the other
    for s in (-1, 1): f.dot(s * .45, -.15, .120, 'd23a28', 1.0, .035)
    f.dot(0, .60, .078, 'd23a28', 1.0, .025)
    f.lump(0, -.47, .13, .05)
    f.cut(arc(-.15, -.47, .15, -.47, -.015), .056, -.02, 'b8281e')
    f.cut(arc(-.15, -.47, .15, -.47, -.012), .010, .05, '3a0808')
    hair = np.clip((f.Y - (.84 - .66 * np.abs(f.X) ** 1.5)) / .012, 0, 1)
    f.paint(hair, '181016')
    f.z += .10 * hair * np.sqrt(np.clip(1 - f.R, 0, 1)) + .010 * hair * np.sin(np.arctan2(f.Y - .70, f.X) * 34)
    f.line([(0, .83), (0, 1.09)], .012, 'd8b898', 0, 1)
    return f.finish('f0dcc4', 'bc9468', worn=0.24, chisel=0.30)


def imae(n):   # nobody ever finished him, and he does not mind
    f = Face('a85630', 1.04, 1.12, 0.92, 0.0, n=n)
    f.inside &= f.Y > -0.42 - 0.06 * np.cos(f.X * 4) + 0.012 * np.sin(f.X * 23)
    f.nose(0.36, 0.115, 0.075, .32, -.14, .12, .155)
    for p in both(arc(.18, -.04, .66, -.16, .10)): f.ridge(p, .18, .18)
    for p in both(arc(.11, .43, .74, .12, .07)): f.ridge(p, .10, .14)
    for p in both(arc(.12, .56, .74, .26, .08)): f.cut(p, .046, .02, '1c0f10')
    for p in both(arc(.14, .25, .64, .00, .10)): f.cut(p, .050, .10, '120808')
    for y in (.60, .70, .80, .89): f.cut(arc(-.46 + (y - .6) * .5, y - .02, .46 - (y - .6) * .5, y - .02, .09), .016, .04, '5b2a14', .8)
    for p in both(arc(.62, -.02, .82, -.16, .0)) + both(arc(.64, .04, .84, .02, .0)): f.cut(p, .015, .03, '5b2a14', .8)
    f.cut(arc(-.60, -.24, .60, -.24, -.13), .040, .07, '160808')
    f.cut(arc(-.58, -.20, .58, -.20, -.12), .024, -.04, 'a8341f')
    return f.finish('a85630', '6c3418')


def jji(n):   # a beast that eats tigers, going by the teeth
    f = Face('1e6a5c', 0.92, 1.00, 1.02, 0.10, 0.52, n=n)
    f.lump(0, -.30, .46, .34, 1.25)
    for s in (-1, 1):
        f.lump(s * .17, -.16, .13, .16)
        f.dot(s * .15, -.20, .046, '08080c', 1.3)
        f.lump(s * .15, -.20, .040, -.12)
        f.lump(s * .42, .24, .24, .28)
        f.dot(s * .42, .24, .235, '0c1014')
        f.dot(s * .42, .24, .205, 'f0b23c', gold=1.0)
        f.dot(s * .42, .24, .130, 'c8402a')
        f.dot(s * .41, .22, .080, '08040a')
        f.lump(s * .41, .22, .055, -.20)
    for p in both([(.12, .40), (.30, .58), (.52, .62), (.80, .48)]):
        f.ridge(p, .075, .17)
        f.line(p, .055, 'f4e4c0')
    for p in both([(.60, .02), (.74, -.10), (.80, -.28)]) + both([(.48, -.04), (.62, -.18), (.68, -.36)]):
        f.line(p, .026, 'f4e4c0')
    f.cut(arc(-.66, -.42, .66, -.42, -.22), .135, .24, '3a0a10', 1, .6)
    f.cut(arc(-.70, -.32, .70, -.32, -.20), .032, -.07, 'c0342a', 1, .7)
    f.cut(arc(-.60, -.56, .60, -.56, -.22), .032, -.07, 'c0342a', 1, .7)
    f.teeth(arc(-.58, -.385, .58, -.385, -.20), .052, 11)
    f.teeth(arc(-.46, -.555, .46, -.555, -.17), .036, 9)
    f.line([(0, .04), (0, .30), (0, .54)], .034, 'f0b23c', 1.0)
    for s in (-1, 1): f.line([(s * .05, .60), (s * .15, .72), (s * .30, .74)], .026, 'f0b23c', 1.0)
    return f.finish('1e6a5c', '0e3a34', worn=0.26)


def malttugi(n):   # the groom, who has come to tell the gentlemen what he thinks of them
    f = Face('b22a1e', 1.08, 1.12, 0.90, 0.12, 0.60, n=n)
    f.nose(0.52, 0.125, 0.085, .32, -.18, .17, .175)
    f.dot(0, -.10, .10, 'e8603a', 1.0, .06)
    for p in both(arc(.20, -.08, .66, -.12, .10)): f.ridge(p, .16, .17)
    for s in (-1, 1):
        f.lump(s * .38, .19, .20, .18)
        f.eye(s * .38, .19, .205, .135, s * .14, 'fff2d0', .40, (s * -.12, .0), 'f0b23c', 0.0, 0.0)
        f.eye(s * .38, .19, .175, .108, s * .14, 'fff2d0', .46, (s * -.12, .0), '140a0c', 0.03, 0.12)
    for p in both([(.10, .38), (.28, .50), (.50, .52), (.74, .38)]):
        f.ridge(p, .070, .15)
        f.line(p, .064, '160c12')
        f.line([(x, y + .012) for x, y in p], .024, 'f0b23c', 1.0)
    for x, y, r in ((-.24, .76, .120), (.27, .73, .130), (.02, .92, .090), (-.66, .02, .085), (.68, -.04, .090), (-.40, -.74, .075), (.44, -.70, .085)):   # lumps, each with a crown of gold
        f.lump(x, y, r, .20)
        f.dot(x, y, r * .98, '160c12')
        f.dot(x, y, r * .74, 'f0b23c', gold=1.0)
        f.dot(x, y, r * .30, 'fff2d0')
    f.cut(arc(-.44, -.42, .44, -.42, -.13), .125, .20, '18060a', 1, .5)
    f.cut(arc(-.50, -.31, .50, -.31, -.12), .034, -.08, 'fff2d0', 1, .6)
    f.cut(arc(-.44, -.545, .44, -.545, -.14), .034, -.08, 'fff2d0', 1, .6)
    f.teeth(arc(-.34, -.375, .34, -.375, -.10), .045, 7)
    for i in range(11):
        x = (i - 5) * .062
        f.line([(x * .9, -.80 + .3 * x * x), (x * 1.12, -.92 + .5 * x * x), (x * 1.0, -1.06 + .9 * x * x)], .016, '160c12')
    return f.finish('b22a1e', '6a160e', worn=0.26)


KINDS = {'choraengi': choraengi, 'bune': bune, 'yangban': yangban, 'seonbi': seonbi, 'imae': imae, 'gaksi': gaksi, 'jji': jji, 'malttugi': malttugi}


def lacquer(K):   # what was painted, matt, with the wood showing on the corners and soot in the hollows
    if 'lacquer' in K.mats:
        return K.mats['lacquer']
    m = bpy.data.materials.new('lacquer')
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n['Principled BSDF']
    b.inputs['Specular IOR Level'].default_value = 0.22
    col, gilt, geo, edge, mix, ao, low, dark, rough = (n.new(k) for k in ('ShaderNodeVertexColor', 'ShaderNodeVertexColor', 'ShaderNodeNewGeometry', 'ShaderNodeValToRGB', 'ShaderNodeMix', 'ShaderNodeAmbientOcclusion', 'ShaderNodeValToRGB', 'ShaderNodeMix', 'ShaderNodeMapRange'))
    col.layer_name, gilt.layer_name = 'paint', 'gilt'
    e = edge.color_ramp.elements
    e[0].position, e[0].color, e[1].position, e[1].color = 0.52, (0, 0, 0, 1), 0.62, (0.5, 0.5, 0.5, 1)
    l.new(geo.outputs['Pointiness'], edge.inputs[0])
    mix.data_type, mix.blend_type = 'RGBA', 'SCREEN'
    l.new(edge.outputs[0], mix.inputs['Factor'])
    l.new(col.outputs[0], mix.inputs['A'])
    mix.inputs['B'].default_value = srgb('d8a878')
    ao.inputs['Distance'].default_value, ao.samples = 0.13, 8
    e = low.color_ramp.elements
    e[0].position, e[0].color, e[1].position, e[1].color = 0.12, (0.20, 0.11, 0.14, 1), 0.74, (1, 1, 1, 1)
    l.new(ao.outputs['AO'], low.inputs[0])
    dark.data_type, dark.blend_type = 'RGBA', 'MULTIPLY'
    dark.inputs['Factor'].default_value = 1.0
    l.new(mix.outputs['Result'], dark.inputs['A'])
    l.new(low.outputs[0], dark.inputs['B'])
    l.new(dark.outputs['Result'], b.inputs['Base Color'])
    l.new(gilt.outputs[0], b.inputs['Metallic'])
    l.new(gilt.outputs[0], rough.inputs[0])
    rough.inputs['To Min'].default_value, rough.inputs['To Max'].default_value = 0.70, 0.32
    l.new(rough.outputs[0], b.inputs['Roughness'])
    K.mats['lacquer'] = m
    return m


def surface(K, f, par):
    ids = -np.ones(f.X.shape, int)
    ids[f.inside] = np.arange(f.inside.sum())
    v = np.stack([f.X[f.inside], -f.z[f.inside], f.Y[f.inside]], 1)
    a, b, c, d = ids[:-1, :-1], ids[:-1, 1:], ids[1:, 1:], ids[1:, :-1]
    ok = (a >= 0) & (b >= 0) & (c >= 0) & (d >= 0)
    q = np.stack([a[ok], b[ok], c[ok], d[ok]], 1)
    me = bpy.data.meshes.new('mask')
    me.vertices.add(len(v))
    me.vertices.foreach_set('co', v.astype(np.float32).ravel())
    me.loops.add(q.size)
    me.loops.foreach_set('vertex_index', q.astype(np.int32).ravel())
    me.polygons.add(len(q))
    me.polygons.foreach_set('loop_start', np.arange(0, q.size, 4, dtype=np.int32))
    me.update(calc_edges=True)
    me.polygons.foreach_set('use_smooth', np.ones(len(q), bool))
    for name, val in (('paint', f.col[f.inside]), ('gilt', np.repeat(f.gilt[f.inside][:, None], 3, 1))):
        ca = me.color_attributes.new(name, 'FLOAT_COLOR', 'POINT')
        ca.data.foreach_set('color', np.concatenate([val, np.ones((len(val), 1))], 1).astype(np.float32).ravel())
    me.materials.append(lacquer(K))
    o = bpy.data.objects.new('mask', me)
    K.scene.collection.objects.link(o)
    o.parent = par
    s = o.modifiers.new('s', 'SOLIDIFY')
    s.thickness, s.offset = 0.07, -1
    return o


def wear(K, name, full):
    """The whole mask at its own size. `full` is the one for the menu, with its cords; the small one leaves out what would not be seen."""
    g = K.empty(K.root)
    g.rotation_euler = (-0.06 if full else -TILT, 0.05 * {'choraengi': 2.0, 'imae': -1.6, 'bune': -1.4}.get(name, 0) if full else 0, 0)
    surface(K, KINDS[name]((760, 920) if full else (330, 400)), g)
    R = random.Random(len(name))
    hair = gouache(K, 'mhair', '05040a', '1c1622', '4a3c50', -0.6, 1.4, '8a7490', '020104', rough=0.42, spec=0.45, stroke=0.6, lay=(20.0, 20.0, 1.6), line=0.4)
    gold = K.mat('gold', 'f0b23c', rough=0.30, metal=1.0)
    red = gouache(K, 'mcord', '2c0610', '9c2622', 'dc5a40', -1.6, 0.4, 'ff9a70', '12030a', rough=0.95, stroke=0.4, lay=(24.0, 24.0, 24.0))
    if name in ('gaksi', 'bune'):   # hair in coils, and a pin through it
        if name == 'gaksi':
            coil = [limb((math.cos(a) * 0.80, 0.02, 0.16 + math.sin(a) * 0.98), (math.cos(a + 0.21) * 0.80, 0.02, 0.16 + math.sin(a + 0.21) * 0.98), 0.155) for a in [0.10 + 0.21 * i for i in range(14)]]
            for s in (-1, 1):
                coil += [egg((s * 0.90, -0.02, 0.06), (0.17, 0.17, 0.25)), egg((s * 0.88, -0.03, -0.26), (0.14, 0.14, 0.18))]
        else:
            coil = [egg((s * 0.30, 0.02, 1.08), (0.34, 0.20, 0.20), (0, s * 0.35, 0)) for s in (-1, 1)] + [limb((s * 0.66, 0.06, 0.72), (s * 0.80, 0.08, 0.10), 0.13, 0.08) for s in (-1, 1)]
        grooves = [limb((x, -0.40, z), (x * 1.02, 0.30, z), 0.012) for x, z in ()]
        carve(K, g, coil, hair, melt=0.05, step=0.018, minus=grooves)
        if name == 'gaksi':
            for i in range(13):   # the plait shows its strands
                a = 0.20 + 0.21 * i
                p = Vector((math.cos(a) * 0.80, 0, 0.16 + math.sin(a) * 0.98))
                o = Vector((math.cos(a), 0, math.sin(a)))
                t = Vector((-math.sin(a), 0, math.cos(a)))
                tongue(K, g, [tuple(p - o * 0.14 - t * 0.08 + Vector((0, -0.06, 0))), tuple(p + Vector((0, -0.17, 0))), tuple(p + o * 0.15 + t * 0.10 + Vector((0, -0.05, 0)))], 0.045, hair, 0.5, tip=0.3, n=12, seg=8)
            for s in (-1, 1):
                K.turned([(0.15, -0.035), (0.185, 0), (0.15, 0.035)], red, g, (s * 0.89, -0.03, -0.12), seg=30)
        for s in ((-1, 1) if name == 'gaksi' else (1,)):
            K.tube([(s * 0.35, -0.14, 1.10), (s * 0.98, -0.10, 1.02 if name == 'gaksi' else 1.24)], 0.026, gold, g)
            K.ball((s * 1.00, -0.10, 1.02 if name == 'gaksi' else 1.25), 0.075, gouache(K, 'jade', '04221e', '0e7a64', '6ae0b4', -0.6, 1.4, 'd0fff0', '021210', rough=0.35), g, seg=22)
    if name == 'jji':   # a mane of pheasant feathers, brown and cream and barred
        cols = [gouache(K, 'fea%d' % i, a, b, c, -1.2, 1.5, d, '0c0408', rough=0.8, stroke=0.55, lay=(26.0, 26.0, 3.0)) for i, (a, b, c, d) in enumerate((('2c120c', '8a4a20', 'e0a050', 'ffe0a0'), ('6a5040', 'e0ccaa', 'fffaf0', 'ffffff'), ('0c1a24', '1e4a5c', '5ab0b0', 'c8fff0')))]
        for row, (n, r0, l, w) in enumerate(((27, 0.74, 0.62, 0.105), (22, 0.70, 0.44, 0.095))):
            for i in range(n):
                a = -0.75 + (i + 0.5 * (row % 2)) / (n - 1) * (math.pi + 1.5)
                c, d = math.cos(a), math.sin(a)
                k = l * R.uniform(0.85, 1.12) * (1.0 if d > -0.2 else 0.75)
                p = Vector((c * r0 * 1.10, 0.10 - 0.05 * row, d * r0 * 0.98))
                o = Vector((c, 0, d))
                t = Vector((-d, 0, c)) * R.uniform(-0.10, 0.10)
                tongue(K, g, [tuple(p), tuple(p + o * k * 0.45 + t), tuple(p + o * k + t * 2.0 + Vector((0, 0.10, 0)))], w, cols[(i + row) % 3], 0.22, tip=0.12, n=20, seg=12, belly=0.55)
        for s in (-1, 1):   # ears
            carve(K, g, [facet(egg((s * 0.80, 0.02, 0.62), (0.15, 0.09, 0.24), (0, s * 0.7, 0)), 24, 2)], gouache(K, 'jear', '06221e', '1e6a5c', '6ac8a4', 0.0, 1.0, 'd0ffe8', '021210', rough=0.75, stroke=0.4), step=0.016, minus=[egg((s * 0.82, -0.08, 0.63), (0.08, 0.06, 0.15), (0, s * 0.7, 0))])
    if name == 'seonbi' and full:
        pass
    if full:   # cords, hanging the way they were last let go
        y0 = 0.10 if name != 'imae' else 0.02
        w = {'bune': 0.70, 'gaksi': 0.72, 'jji': 0.86}.get(name, 0.80)
        for s in (-1, 1):
            K.tube([(s * w, 0.04, y0), (s * (w + 0.17), 0.08, -0.25), (s * (w + 0.09), 0.06, -0.62), (s * (w + 0.13), 0.04, -0.94)], 0.030, red, g)
            K.ball((s * (w + 0.13), 0.04, -0.96), 0.078, red, g, seg=20)
            K.turned([(0.030, -0.02), (0.050, 0), (0.030, 0.02)], gold, g, (s * (w + 0.13), 0.04, -1.035), seg=20)
            for i in range(11):
                a = i * 2.4
                K.tube([(s * (w + 0.13), 0.04, -1.03), (s * (w + 0.13) + math.sin(a) * 0.045, 0.04 + math.cos(a) * 0.045, -1.16), (s * (w + 0.13) + math.sin(a) * 0.065, 0.04 + math.cos(a) * 0.055, -1.34)], 0.014, red, g)
    return g
