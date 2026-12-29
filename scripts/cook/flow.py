"""Fire, light, smoke and ink for the fight, worked out as moving fluid and baked to one sheet of flipbooks.

    python3 scripts/cook/flow.py [row ...]      # writes public/art/fresh/fx.webp, and fx/<row>.webp for each row a night can begin without

Colour is stored already multiplied by coverage, so a pixel may be brighter than it is solid: that part adds light.
Hard things (thorns, arrows, kites) are not here. They are carved and lit like everybody else, in bits.py.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

from tight import tight

FRAMES, CELL, N = 12, 192, 256
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public/art/fresh/fx.webp'
LATE = OUT.with_suffix('')
Yg, Xg = np.mgrid[0:N, 0:N].astype(np.float32)
X, Y = (Xg + 0.5) / N * 2 - 1, (Yg + 0.5) / N * 2 - 1
R, A = np.hypot(X, Y), np.arctan2(Y, X)
TAU = np.pi * 2
kx, ky = np.meshgrid(np.fft.rfftfreq(N) * TAU, np.fft.fftfreq(N) * TAU)
K2 = kx ** 2 + ky ** 2
K2[0, 0] = 1


def clamp(v, a=0.0, b=1.0): return np.minimum(np.maximum(v, a), b)
def step(a, b, v): t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t)
def rgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255


def ramp(v, stops):
    """Colour along a list of (place, hex, strength)."""
    p = [s[0] for s in stops]
    c = np.array([rgb(s[1]) * (s[2] if len(s) > 2 else 1) for s in stops])
    return np.stack([np.interp(v, p, c[:, i]) for i in range(3)], -1).astype(np.float32)


def noise(seed, cells, octaves=4, n=N):
    """Smooth, tiling noise in 0..1."""
    r, out, amp, tot = np.random.default_rng(seed), np.zeros((n, n), np.float32), 1.0, 0.0
    for o in range(octaves):
        c = cells * 2 ** o
        if c > n // 2: break
        g = r.random((c, c)).astype(np.float32)
        u = np.arange(n) / n * c
        i, f = u.astype(int) % c, u % 1
        f = (f * f * (3 - 2 * f)).astype(np.float32)
        j = (i + 1) % c
        top = g[i][:, i] * (1 - f) + g[i][:, j] * f
        low = g[j][:, i] * (1 - f) + g[j][:, j] * f
        out += amp * (top * (1 - f[:, None]) + low * f[:, None])
        tot += amp
        amp *= 0.5
    return out / tot


def blur(f, times=1):
    for _ in range(times): f = (f * 2 + np.roll(f, 1, 0) + np.roll(f, -1, 0) + np.roll(f, 1, 1) + np.roll(f, -1, 1)) / 6
    return f


def look(f, x, y):
    """Read a field between its points. Off the edge there is nothing."""
    x, y = clamp(x, 0, N - 1.001), clamp(y, 0, N - 1.001)
    i, j = x.astype(np.int32), y.astype(np.int32)
    a, b = x - i, y - j
    return (f[j, i] * (1 - a) + f[j, i + 1] * a) * (1 - b) + (f[j + 1, i] * (1 - a) + f[j + 1, i + 1] * a) * b


class Flow:
    """A square of moving air carrying heat and stuff. Speeds are in half-cells of the picture per second."""
    def __init__(self, curl=0.0):
        self.u = np.zeros((N, N), np.float32); self.v = self.u.copy(); self.heat = self.u.copy(); self.stuff = self.u.copy(); self.curl = curl

    def carry(self, f, dt):
        # There and back again, so that thin wisps stay thin.
        h = dt * N / 2
        x0, y0 = Xg - self.u * h, Yg - self.v * h
        g = look(f, x0, y0)
        back = look(g, Xg + self.u * h, Yg + self.v * h)
        g2 = g + 0.5 * look(f - back, x0, y0)
        lo = np.minimum.reduce([f, np.roll(f, 1, 0), np.roll(f, -1, 0), np.roll(f, 1, 1), np.roll(f, -1, 1)])
        hi = np.maximum.reduce([f, np.roll(f, 1, 0), np.roll(f, -1, 0), np.roll(f, 1, 1), np.roll(f, -1, 1)])
        return np.clip(g2, look(lo, x0, y0), look(hi, x0, y0))

    def go(self, dt, swell=None, lift=0.0, drag=0.0, wind=0.0):
        if self.curl:
            w = blur(np.gradient(self.v, axis=1) - np.gradient(self.u, axis=0), 6)
            gy, gx = np.gradient(blur(np.abs(w), 6))
            m = np.hypot(gx, gy) + 1e-5
            self.u += dt * self.curl * gy / m * w * 12
            self.v -= dt * self.curl * gx / m * w * 12
        self.v -= dt * lift * self.heat
        k = np.exp(-drag * dt)
        self.u = (self.u - wind) * k + wind; self.v *= k
        U, V = np.fft.rfft2(self.u), np.fft.rfft2(self.v)
        d = 1j * kx * U + 1j * ky * V
        if swell is not None: d = d - np.fft.rfft2(swell * 2 / N)
        p = -d / K2
        p[0, 0] = 0
        self.u = np.fft.irfft2(U - 1j * kx * p, (N, N)).astype(np.float32); self.v = np.fft.irfft2(V - 1j * ky * p, (N, N)).astype(np.float32)
        u, v = self.carry(self.u, dt), self.carry(self.v, dt)
        self.heat, self.stuff = self.carry(self.heat, dt), self.carry(self.stuff, dt)
        self.u, self.v = u, v


def lit(f, k=5.0, dirx=-0.55, diry=-0.83):
    """How much a lump of smoke faces the light, 0..1, from how thick it is. Broad folds count for more than small ones."""
    out = 0.5
    for t, w in ((3, 0.35), (14, 1.0), (40, 1.6)): gy, gx = np.gradient(blur(f, t)); out = out - (gx * dirx + gy * diry) * k * w
    return clamp(out)


def pack(col, a, edge=0.90):
    """Colour (already multiplied) and coverage, faded out before the edge of the cell."""
    m = 1 - step(edge, 0.995, np.maximum(np.abs(X), np.abs(Y)))
    return np.dstack([col * m[..., None], np.asarray(a) * m]).astype(np.float32)


def over(top, low): return top + low * (1 - top[..., 3:4])


def times(n, last, fast=1.6): return [last * ((i + 0.6) / n) ** fast for i in range(n)]


def run(flow, marks, dt, each):
    """Move on, and take a picture at every mark."""
    t, out = 0.0, []
    for m in marks:
        while t < m: each(flow, t); t += dt
        out.append((flow.heat.copy(), flow.stuff.copy(), t))
    return out


# ---- fire

FIRE = [(0, '#000000', 0), (0.10, '#3a0f5e', 0.55), (0.24, '#8a2bd0', 0.95), (0.36, '#e0392c', 1.05), (0.55, '#ff8a1e', 1.15), (0.76, '#ffd35a', 1.2), (0.94, '#fff6d8', 1.2), (1, '#ffffff', 1.2)]
WARM = [(0, '#000000', 0), (0.12, '#4a0d06', 0.7), (0.28, '#c8260e', 1.0), (0.50, '#ff7a16', 1.12), (0.74, '#ffc94a', 1.2), (0.94, '#fff3cc', 1.2), (1, '#ffffff', 1.2)]
GHOST = [(0, '#000000', 0), (0.12, '#101a63', 0.8), (0.30, '#2c49e6', 1.0), (0.52, '#4fa8ff', 1.1), (0.76, '#b9f0ff', 1.2), (1, '#ffffff', 1.2)]
FOXFIRE = [(0, '#000000', 0), (0.08, '#101a5c', 0.80), (0.20, '#1f3fb4', 1.0), (0.34, '#3f9cf0', 1.1), (0.48, '#7fd6ff', 1.15), (0.72, '#d8f6ff', 1.2), (0.92, '#ffffff', 1.2), (1, '#ffffff', 1.2)]
CURSE = [(0, '#000000', 0), (0.10, '#30031a', 0.8), (0.28, '#a3063a', 1.0), (0.50, '#ff1f4f', 1.15), (0.74, '#ff7f96', 1.2), (0.92, '#ffe9ee', 1.2), (1, '#ffffff', 1.2)]


def burn(heat, smoke, stops, soot='#1c1226', gain=1.0):
    h = clamp(heat * gain)
    a = clamp(step(0.02, 0.42, h) * 0.92 + smoke * 0.75)
    c = ramp(h, stops) + rgb(soot) * (clamp(smoke * 0.75) * (1 - step(0.05, 0.4, h)))[..., None]
    return c, a


def petal(seed=4, long=0.0, turn=0.0, stops=FIRE, flash_='#fff0c8', halo='#ff8a2a', soot='#1c1226', gain=1.10):
    """One rocket goes off. `long` pulls the ball out along `turn`, so that no two look alike."""
    f = Flow(curl=0.9 + long); r = np.random.default_rng(seed)
    spokes = sum(np.cos((A - r.random() * TAU) * q) * w for q, w in ((3, .30), (5, .45), (8, .40), (13, .30)))
    n1, n2 = noise(seed - 1, 5), noise(seed + 4, 11, 3); pull = 1 + long * np.cos(A - turn)
    def each(f, t):
        if t == 0:
            f.heat = step(0.40, 0.14, R + (n1 - 0.5) * 0.30)
            q = np.maximum(0, 1.1 + spokes) * step(0.55, 0.05, R) * 2.6 * pull
            f.u, f.v = X / (R + .04) * q, Y / (R + .04) * q
        f.go(0.007, swell=clamp(f.heat) * 46 * np.exp(-t * 10) * (0.25 + 1.5 * n2), lift=2.6, drag=2.0)
        cool = f.heat * (0.9 + 2.2 * t) * (0.15 + 1.9 * n2) * 0.007 * 4.2
        f.stuff = f.stuff * 0.992 + cool * 0.55; f.heat = np.maximum(0, f.heat - cool)
    out = []
    for i, (h, s, t) in enumerate(run(f, times(FRAMES, 0.60, 1.5), 0.007, each)):
        k = i / (FRAMES - 1); h = blur(h, 1) * (0.66 + 0.62 * step(.25, .75, n2)); h = h * (.66 + .34 * step(.75, .1, R / (.30 + .7 * k)))
        c, a = burn(h, step(0.03, 0.5, blur(s, 2)) * (1 - k) ** 0.6 * 0.8, stops, soot, gain)
        a = a * (1 - step(0.55, 1, k) * 0.75); c = c * (1 - step(0.72, 1, k) * 0.85)
        flash = np.exp(-(R / 0.50) ** 2) * max(0, 1 - i / 2.0)
        c = c + rgb(flash_) * (flash * 1.1)[..., None] + rgb(halo) * (np.exp(-(R / 0.62) ** 2) * (1 - k) ** 2 * 0.25)[..., None]
        out.append(pack(c, clamp(a + flash * 0.4)))
    return out


def tongues(q, v, wide, seed, i, sharp=1.9):
    """Flame that licks along q (0 at the root, 1 at the tip), v across. The noise scrolls a whole turn in FRAMES, so it goes round."""
    n1, n2 = noise(seed, 4, 3), noise(seed + 1, 8, 3)
    def at(n, turns, sq): return n[(((q * .55 * sq - turns * i / FRAMES) % 1) * N).astype(int) % N, (((v * .42 * sq + .5) % 1) * N).astype(int) % N]
    sway = (at(n1, 1, 1.0) - .5) * .75 * clamp(q * 1.5)
    w = wide * np.sqrt(clamp(q * 6 + .10)) * (1 - clamp(q)) ** .62 + 1e-3
    body = clamp(1.18 - np.abs(v + sway * wide * 1.6) / w)
    eat = at(n1, 1, 1.3) * .55 + at(n2, 2, 1.2) * .45
    return clamp((body * 1.25 - clamp(q * 1.15) * step(.25, .78, eat) * sharp)) * step(-.06, .02, q)


def flame():
    out = []
    for i in range(FRAMES):
        q = (0.90 - Y) / 1.72; h = blur(np.maximum(tongues(q, X, .62, 20, i), .9 * tongues(q * 1.45, X - .26, .40, 24, i)), 2)
        c, a = burn(h * (1 - .30 * clamp(q)), h * 0, WARM, gain=1.15)
        glow = np.exp(-((X / 0.60) ** 2 + ((Y - 0.40) / 0.62) ** 2)) * 0.22
        out.append(pack(c + rgb('#ff7a20') * glow[..., None], a, 0.93))
    return out


def wisp():
    """A ghost light: a cold blue flame hanging in the air, round below and torn above."""
    out = []
    for i in range(FRAMES):
        q = (0.62 - Y) / 1.40; h = np.maximum(tongues(q, X, .46, 28, i, 1.5), step(.36, .16, np.hypot(X, Y - .34)) * .95); h = blur(h, 2)
        c, a = burn(h * (1 - .34 * clamp(q)), h * 0, GHOST, gain=1.0)
        out.append(pack(c + rgb('#3f6dff') * (np.exp(-(np.hypot(X, (Y - .25) * .9) / .56) ** 2) * .42)[..., None], a, .94))
    return out


def tail(stops, core, halo, seed=40, body=1.0):
    """A burning thing going to the right, seen from beside it."""
    out = []
    for i in range(FRAMES):
        q = (0.60 - X) / 1.52; h = blur(np.maximum(tongues(q, Y, .36, seed, i, 1.7), .8 * tongues(q * 1.5, Y * 1.0 + .12, .26, seed + 4, i, 1.7)), 2)
        c, a = burn(h * (1 - .42 * clamp(q)), h * 0, stops, gain=1.12)
        d = np.hypot(X - 0.46, Y); ball = step(0.250, 0.205, d) * body
        shade = ramp(clamp(1 - d / 0.25), [(0, stops[2][1], 1.0), (0.24, core, 1.05), (0.55, '#fff0ee', 1.1), (1, '#ffffff', 1.15)])
        c = c * (1 - ball[..., None]) + shade * ball[..., None]
        c = c + rgb(halo) * (np.exp(-(d / 0.40) ** 2) * 0.50)[..., None]
        out.append(pack(c, clamp(np.maximum(a, ball)), 0.96))
    return out


def spout():
    """Water thrown hard: a heavy head, ropes of it running back, and beads tearing off the end."""
    out, n1, n2 = [], noise(141, 6, 3), noise(142, 12, 3); r = np.random.default_rng(6)
    beads = [(r.uniform(.35, 1.0), r.uniform(-.30, .30), r.uniform(.018, .050), r.integers(0, FRAMES)) for _ in range(20)]
    for i in range(FRAMES):
        t = i / FRAMES; q = (.70 - X) / 1.45; run = np.sin(q * 15 + t * TAU + np.sin(Y * 9) * .5)
        mid = .05 * np.sin(q * 8 + t * TAU) * clamp(q * 1.4); wide = .30 * np.sqrt(clamp(1 - clamp(1 - q / .30) ** 2)) * clamp(1 - q * .96) ** 1.15
        d = wide - np.abs(Y - mid) + (.034 * run + (n1 - .5) * .26) * clamp(q * 1.8); d = np.where(q < 0, -.1, d)
        drop = np.zeros((N, N))
        for a, y, s_, o in beads:
            k = ((i - o) % FRAMES) / FRAMES; dd = s_ * (1 - k * .7) * 1.15 - np.hypot((X - (.70 - 1.45 * (a * .8 + k * .28))) * .72, Y - y * (.5 + k) - .10 * k * k); d = np.maximum(d, dd); drop = np.maximum(drop, clamp(dd / .03))
        ins = step(-.010, .014, d); lit_ = clamp(d / .20) * .55 + clamp(.5 - (Y - mid) / .5) * .45 + (n2 - .5) * .22 + drop * .42
        rope = np.exp(-((np.sin((Y - mid) * 26 + q * 3 + run * .35 + n1 * 3)) - .86) ** 2 / .035) * step(.03, .10, d)
        L = ramp(clamp(lit_), [(0, '#073a6e'), (.30, '#1673b4'), (.62, '#46b4e4'), (.88, '#a9ecff'), (1, '#ffffff')]) * ins[..., None]
        L = L + rgb('#d8fbff') * (rope * ins * .42)[..., None] + rgb('#ffffff') * (np.exp(-((X - .52) ** 2 / .012 + (Y + .15) ** 2 / .0016)) * .9 * ins)[..., None]
        L = L * (1 - .55 * np.exp(-(d / .018) ** 2))[..., None] + rgb('#2f9fe0') * (np.where(d < 0, np.exp(d / .07), 0) * .30)[..., None]
        out.append(np.dstack([L, clamp(ins * .93)]).astype(np.float32))
    return out


# ---- smoke and ink

def smoke(D, th=0.10, soft=0.22, dark='#5b6786', mid='#c9d2e2', light='#ffffff', k=7.0):
    a = step(th, th + soft, D)
    s = lit(D, k)
    c = ramp(s * 0.8 + 0.2 * step(0.1, 0.8, D), [(0.10, dark), (0.45, mid), (0.72, light), (1, light)])
    return c * a[..., None], a


def cloud():
    """A ghost comes undone: one bright breath, then thin smoke that folds over itself, goes up and is gone."""
    f = Flow(curl=1.5); n1, n2, n3 = noise(51, 3, 3), noise(52, 8, 4), noise(53, 5, 3); r = np.random.default_rng(9)
    lobes = [(r.normal(0, .15), r.normal(.20, .13), r.uniform(.12, .22)) for _ in range(9)]
    def each(f, t):
        if t == 0:
            f.stuff = clamp(sum(np.exp(-(np.hypot(X - x, Y - y) / q) ** 2) * .42 for x, y, q in lobes)) * (.25 + 1.5 * step(.25, .8, n2))
            gy, gx = np.gradient(blur(n1 + .7 * n3, 4)); f.u, f.v = gy * 130, -gx * 130 - 0.35
        f.heat = f.stuff * 0.6
        f.go(0.010, swell=f.stuff * 9 * np.exp(-t * 6), lift=2.4, drag=0.8)
    out = []
    for i, (_, d, t) in enumerate(run(f, times(FRAMES, 0.90, 1.3), 0.010, each)):
        k = i / (FRAMES - 1); d = blur(d, 1); a = 1 - np.exp(-2.3 * np.maximum(0, d - .05 - .10 * k) ** 1.15 * (1 - .25 * k))
        s = lit(blur(d, 3), 2.4); c = ramp(s, [(.25, '#8794b4'), (.5, '#dfe6f2'), (.7, '#ffffff'), (1, '#ffffff')]) * a[..., None]
        q = 1 - step(0.45, 1.02, k) * 0.88
        flash = np.exp(-((X / .34) ** 2 + ((Y - .12) / .40) ** 2)) * max(0, 1 - i / 2.4)
        out.append(pack(c * q * .86 + (flash * 0.60)[..., None], clamp(a * q * 0.80 + flash * 0.2)))
    return out


def ink():
    """A loaded brush flicked at somebody: a dry black stroke, split by its own hairs, bleeding to violet at the edge."""
    out = []; hair = noise(71, 32, 2)[:, :1] * np.ones((1, N), np.float32); hair2 = noise(74, 64, 1)[:, :1] * np.ones((1, N), np.float32); fibre, blot = noise(72, 24, 3), noise(73, 6, 3)
    for i in range(FRAMES):
        r = np.random.default_rng(700 + i); m = np.roll(hair, i * 19, 0) * .6 + np.roll(hair2, i * 37, 0) * .4; b = np.roll(blot, i * 41, 1)
        q = (0.66 - X) / 1.56; w = .30 * np.sqrt(clamp(q * 7)) * (1 - .38 * clamp(q)); bend = .05 * np.sin(q * 5 + i)
        side = step(1.05, .80, (np.abs(Y + bend) + (b - .5) * .12) / (w + 1e-3)); wet = side * step(1.0, .0, q * 1.9 - 1.75 * (m - .30) + (fibre - .5) * .5) * (q > 0)
        D = wet
        for _ in range(9):
            x, y, z = r.uniform(-.8, .85), r.choice([-1, 1]) * r.uniform(.28, .60), r.uniform(.012, .042); D = np.maximum(D, step(z, z * .6, np.hypot((X - x) * .62, Y - y)))
        D = blur(D, 1); bleed = blur(D, 26)
        c = ramp(D * (.62 + .5 * b), [(0, '#4a37a8'), (.35, '#2a1d63'), (.7, '#120b2c'), (1, '#07040f')]) * step(.04, .5, D)[..., None]
        out.append(pack(c + rgb('#7e68ff') * (bleed * (1 - step(.04, .6, D)) * .85)[..., None], clamp(step(.04, .5, D) * .97 + bleed * .12), 0.95))
    return out


def wave(main, light, seed, thick):
    """Dust thrown outward in spokes: long ones and short ones, bright at the tip, thinning back towards the middle."""
    r = np.random.default_rng(seed); n1, n2 = noise(seed, 20, 3), noise(seed + 1, 9, 3); th = (A / TAU) % 1; out = []
    ang = (np.arange(90) + r.uniform(-.8, .8, 90)) / 90; big = r.uniform(0, 1, 90) ** 2.2; fat = r.uniform(.4, 1.4, 90)
    for i in range(FRAMES):
        k = i / (FRAMES - 1); go = 1 - (1 - min(1, k * .95 + .10)) ** 2.7; body, tip = np.zeros((N, N)), np.zeros((N, N))
        for a, b, w in zip(ang, big, fat):
            d = np.abs((th - a + .5) % 1 - .5) * TAU * R; end = go * (.56 + .39 * b); start = end * (.34 + .60 * k); t = clamp((R - start) / max(.02, end - start))
            wide = (.012 + .034 * w * go) * np.sqrt(clamp(t * 3)) * clamp(1 - t) ** .75 * (1 - .5 * k) + 1e-4; m = np.exp(-(d / wide) ** 2) * (R > start) * (R < end)
            body = np.maximum(body, m * (.25 + .75 * t)); tip = np.maximum(tip, m * step(.25, .8, t) * (.35 + .65 * b))
        puff = np.exp(-((R - go * .58) / (.09 + .13 * go)) ** 2) * step(.34, .74, n2) * (1 - k) ** .8; line = np.exp(-((R - go * .72) / (.012 + .02 * k)) ** 2) * step(.42, .66, n2[::-1]) * (1 - k); hot = np.exp(-(R / .30) ** 2) * (1 - k) ** 5; q = (1 - k) ** .9; body = body * (.55 + .8 * n1)
        c = rgb(main) * (body * .95 * thick + puff * .80 * thick)[..., None] + rgb(light) * (tip * .85 + line * .8 + puff * .12 + body * .20 + hot * .85)[..., None]
        out.append(pack(c * q, clamp(body * thick * .75 + puff * thick * .45 + tip * .4) * q))
    return out


def dust(low='#2f62a4', main='#7cbdf2', light='#ecf8ff'):
    """The mallet lands: earth is driven out along the ground in rolling heads, and hangs there thinning."""
    f = Flow(curl=1.6); r = np.random.default_rng(23); n1, n2 = noise(91, 4, 3), noise(92, 9, 4)
    jets = sum(np.cos((A - r.random() * TAU) * q) * w for q, w in ((5, .30), (9, .45), (14, .35), (3, .20)))
    def each(f, t):
        if t == 0:
            f.stuff = step(.40, .16, R + (n1 - .5) * .22) * (.35 + 1.2 * n2); q = np.maximum(.15, 1.0 + jets) * step(.60, .04, R) * 3.4
            f.u, f.v = X / (R + .04) * q, Y / (R + .04) * q
        f.heat = f.stuff * 0
        f.go(.008, swell=f.stuff * 26 * np.exp(-t * 9), drag=2.6); f.stuff = f.stuff * (1 - .55 * step(.42, .05, R) * .06)
    out = []
    for i, (_, d, t) in enumerate(run(f, times(FRAMES, .62, 1.5), .008, each)):
        k = i / (FRAMES - 1); hole = step(.02 + .52 * k, .20 + .62 * k, R + (n1 - .5) * .2) if k > .05 else 1; d = blur(d, 1) * hole
        a = clamp(1 - np.exp(-3.4 * np.maximum(0, d - .05 - .05 * k))) * (1 - k ** 1.8 * .92); s = lit(blur(d, 2), 2.3)
        c = ramp(s, [(.18, low), (.46, main), (.70, light), (1, '#ffffff')]) * a[..., None]; flash = np.exp(-(R / .34) ** 2) * max(0, 1 - i / 2.2)
        out.append(pack(c + rgb('#e8f6ff') * (flash * .9)[..., None], clamp(a * .9 + flash * .35)))
    return out


# ---- light

def beam(px, py, pts, w, p=2.0):
    """Closeness to a broken line, 1 on it, falling away over w."""
    out = np.zeros_like(px)
    for (x0, y0, q0), (x1, y1, q1) in zip(pts, pts[1:]):
        dx, dy = x1 - x0, y1 - y0; L = dx * dx + dy * dy + 1e-9
        t = clamp(((px - x0) * dx + (py - y0) * dy) / L)
        d = np.hypot(px - x0 - t * dx, py - y0 - t * dy); q = q0 + (q1 - q0) * t
        out = np.maximum(out, q / (1 + (d / w) ** p))
    return out


def crooked(r, a, b, rough, n=5, q0=1.0, q1=1.0):
    pts = [np.array(a, float), np.array(b, float)]
    for _ in range(n):
        new = []
        for p, q in zip(pts, pts[1:]):
            d = q - p; m = (p + q) / 2 + np.array([-d[1], d[0]]) * r.normal(0, rough)
            new += [p, m]
        pts = new + [pts[-1]]
    return [(p[0], p[1], q0 + (q1 - q0) * i / (len(pts) - 1)) for i, p in enumerate(pts)]


def electric(core, wide, k=1.0, tint='#6f8cff'):
    c = rgb('#ffffff') * core[..., None] * 1.15 + rgb('#b9ccff') * (wide ** 1.3)[..., None] * 0.95 + rgb(tint) * (wide ** 0.8)[..., None] * 0.42
    return c * k, clamp(core * 0.9 + wide * 0.10) * k


def bolt():
    """Lightning lying along x from edge to edge. It strikes, forks, strikes again thinner, and is gone."""
    out = []; ux, uy = X * 1.0, Y * 0.42   # it will be drawn long and low
    for i in range(FRAMES):
        r = np.random.default_rng([5, 5, 6, 6, 9, 9, 9, 12, 12, 12, 12, 12][i]); s = [1, 1.15, 1, .85, 1, .85, .66, .62, .46, .32, .20, .10][i]
        main = [(x, y, q * min(1, (0.93 - abs(x)) * 9 + .12)) for x, y, q in crooked(r, (-0.93, 0), (0.93, 0), 0.115, 6)]
        core = beam(ux, uy, main, 0.013 * (0.5 + s), 3.0); wide = beam(ux, uy, main, 0.050 * (0.5 + s), 1.9)
        for _ in range(4):
            j = r.integers(8, len(main) - 12); x, y, _q = main[j]; d = r.choice([-1, 1])
            fork = crooked(r, (x, y), (x + r.uniform(.16, .40), y + d * r.uniform(.10, .20)), 0.16, 4, 0.9, 0.0)
            core = np.maximum(core, beam(ux, uy, fork, 0.012, 3.0)); wide = np.maximum(wide, beam(ux, uy, fork, 0.030, 1.9) * 0.7)
        c, a = electric(step(0.35, 0.95, core), clamp(wide - 0.08) / 0.92, s)
        m = step(1.0, 0.72, np.abs(Y)) * step(1.0, 0.86, np.abs(X)); out.append(np.dstack([c * m[..., None], a * m]).astype(np.float32))
    return out


def zap():
    out = []
    for i in range(FRAMES):
        k = i / (FRAMES - 1); r = np.random.default_rng([3, 3, 4, 4, 7, 7, 8, 8, 8, 8, 8, 8][i]); s = [1, 1, .95, .9, .8, .7, .6, .48, .36, .26, .16, .08][i]
        core, wide = np.zeros((N, N)), np.zeros((N, N))
        for q in range(8):
            a = q / 8 * TAU + r.uniform(-.25, .25); L = r.uniform(.55, .92) * (0.55 + 0.45 * min(1, i / 2)); s0 = 0.05 + 0.35 * k
            arm = crooked(r, (np.cos(a) * s0, np.sin(a) * s0), (np.cos(a) * L, np.sin(a) * L), 0.20, 4, 1.0, 0.15)
            core = np.maximum(core, beam(X, Y, arm, 0.013, 3.0)); wide = np.maximum(wide, beam(X, Y, arm, 0.050, 1.9))
        c, a = electric(step(0.35, 0.95, core), clamp(wide - 0.08) / 0.92, s)
        hot = np.exp(-(R / (0.10 + 0.14 * s)) ** 2) * s ** 2; scorch = np.exp(-(R / 0.42) ** 2) * 0.35 * (1 - k)
        out.append(pack(c + (hot * 1.2)[..., None] + rgb('#6f8cff') * (np.exp(-(R / 0.50) ** 2) * s * 0.30)[..., None], clamp(a + hot * .6 + scorch)))
    return out


def star():
    """Something is struck: a splinter of light, longer one way than the other."""
    r = np.random.default_rng(14); rays = [(r.random() * TAU, r.uniform(.45, .96) if i % 3 else .98, r.uniform(.018, .040)) for i in range(13)]; out = []
    chips = [(r.random() * TAU, r.uniform(.45, .95), r.uniform(.012, .026)) for _ in range(16)]
    for i in range(FRAMES):
        k = i / (FRAMES - 1); L = np.zeros((N, N))
        for a, l, w in rays:
            al, ac = X * np.cos(a) + Y * np.sin(a), -X * np.sin(a) + Y * np.cos(a); go = 1 - (1 - min(1, k * 2.4 + .22)) ** 3
            head, back = l * go, l * step(0.10, 0.95, k) * 0.96; t = clamp((al - back) / max(.02, head - back))
            L = np.maximum(L, np.exp(-(ac / (w * (1 - k * .75) * (1.15 - t) + 1e-3)) ** 2) * (al > back) * (al < head) * step(0, .12, t))
        for a, l, w in chips:
            d = l * (1 - (1 - min(1, k * 1.5 + .08)) ** 2); L = np.maximum(L, np.exp(-(np.hypot(X - np.cos(a) * d, Y - np.sin(a) * d) / (w * (1.1 - k))) ** 2))
        hot = np.exp(-(R / (0.24 * (1 - k) + .02)) ** 2) * (1 - k) ** 1.5; halo = np.exp(-(R / 0.45) ** 2) * (1 - k) ** 2 * .35
        out.append(pack(rgb('#ffffff') * (L * 1.1 + hot * 1.2)[..., None] + rgb('#ffe2a8') * halo[..., None], clamp(L * .55 + hot * .5)))
    return out


def coin():
    """Money: gold light bursting out in glints. The coins themselves are thrown separately."""
    r = np.random.default_rng(31); pts = [(r.random() * TAU, r.uniform(.25, .92), r.uniform(.5, 1), r.random()) for _ in range(22)]; ang = noise(33, 12); out = []
    for i in range(FRAMES):
        k = i / (FRAMES - 1); ray = np.zeros((N, N))
        for q in range(14): ray = np.maximum(ray, step(0.10 + 0.05 * (q % 3), 0.0, np.abs((A - q / 14 * TAU - .13 * (q % 4) + np.pi) % TAU - np.pi)) * (0.5 + .5 * (q % 2)))
        far = 0.28 + 0.66 * (1 - (1 - k) ** 2.2); ray = ray * step(far, far * .25, R) * step(.95 * k ** 1.6 - .1, .95 * k ** 1.6 + .2, R) * (1 - k)
        glint = np.zeros((N, N))
        for a, d, s, ph in pts:
            e = d * (1 - (1 - min(1, k * 1.25 + .1)) ** 2.4); x, y = X - np.cos(a) * e, Y - np.sin(a) * e; b = s * (0.35 + .65 * abs(np.sin(k * 11 + ph * 9))) * (1 - k ** 2)
            glint = np.maximum(glint, b * np.maximum(np.exp(-(x / .075) ** 2 - (y / .010) ** 2), np.exp(-(y / .095) ** 2 - (x / .010) ** 2)) + b * np.exp(-(np.hypot(x, y) / .022) ** 2))
        hot = np.exp(-(R / .26) ** 2) * (1 - k) ** 2.4
        c = rgb('#ffb21e') * (ray * .75 + np.exp(-(R / .55) ** 2) * (1 - k) ** 2 * .45)[..., None] + rgb('#fff1b8') * (glint * 1.2 + hot * 1.2)[..., None]
        out.append(pack(c, clamp(ray * .25 + glint * .5 + hot * .4)))
    return out


def swipe():
    """One pass of a long white ribbon, round to the right. The leading edge is sharp; behind it, threads."""
    out = []; r = np.random.default_rng(62); lines = np.interp(np.linspace(0, 1, 400), np.linspace(0, 1, 26), r.random(26))
    for i in range(FRAMES):
        k = i / (FRAMES - 1); head = -2.2 + 3.7 * (1 - (1 - min(1, k * 1.5)) ** 2.6); tail_ = -2.35 + 3.8 * step(0.12, 1.0, k); span = max(.05, head - tail_)
        a = (A + np.pi + 0.4) % TAU - np.pi - 0.4; t = clamp((a - tail_) / span); on = (a > tail_) * (a < head)
        mid, half = 0.80 - .03 * (1 - t), 0.175 * np.sqrt(clamp(t)) * (1 - .45 * k) * step(1.0, .93, t) + 1e-3
        v = (R - mid) / half; body = step(1, .55, np.abs(v)) * on; thread = np.interp(clamp((R - .6) / .4) * 1, np.linspace(0, 1, 400), lines)
        thin = clamp(body * (step(.15, .95, t) * 1.0 + (thread - .45) * 1.5 * (1 - t))); edge = step(.35, .95, v) * body * step(.3, 1, t)
        g = step(1.9, .2, np.abs(v)) * on * t * .28
        fade = 1 - step(.6, 1, k) * .9
        out.append(pack((rgb('#ffffff') * (thin * .86 + edge * .5)[..., None] + (g[..., None])) * fade, clamp(thin * .8) * fade, .97))
    return out


def knot():
    """Geumjul: a rope of straw draws tight, holds, and lets go in a burst of straw and light."""
    r = np.random.default_rng(66); straw = [(r.random() * TAU, r.uniform(.5, .97), r.uniform(-1.4, 1.4), r.uniform(.05, .13), r.random()) for _ in range(46)]; n2 = noise(67, 16); out = []
    for i in range(FRAMES):
        k = i / (FRAMES - 1); c, a = np.zeros((N, N, 3)), np.zeros((N, N))
        if i < 6:
            q = i / 5; ring, w = .80 - .22 * q ** 1.6, .090 + .02 * q; d = (R - ring) / w; m = step(1.0, .90, np.abs(d)); up = np.sqrt(clamp(1 - d * d))
            tw = (A * 13 / TAU * 2 + d * .55 + q * 1.4) % 1; strand = np.abs(tw * 2 - 1); nx, ny = np.cos(A) * d, np.sin(A) * d; light = clamp(.36 + .55 * up + .42 * (-nx * .5 - ny * .8)) * (.42 + .68 * np.sqrt(1 - strand ** 2 * .96)) * (.78 + .44 * n2)
            c = ramp(light, [(0, '#1d1006'), (.35, '#7a5120'), (.7, '#dcae58'), (1, '#fff0bb', 1.1)]); a = m; c = c * a[..., None]
            for j in range(8):   # white paper and pine, hanging off it
                an = j / 8 * TAU + .3 + q * .35; x, y = X - np.cos(an) * ring, Y - np.sin(an) * ring - .13
                if j % 2: s = step(.050, .042, np.abs(x + np.where((y * 14).astype(int) % 2, .018, -.018))) * step(.135, .125, np.abs(y)); col = ramp(clamp(.95 + x * 3 - (np.floor(y * 14) % 2) * .22), [(0, '#8a8272'), (1, '#fffdf4', 1.05)])
                else: fan = np.abs(np.sin(np.arctan2(x, y + .15) * 13)); s = step(.17, .15, np.hypot(x, y + .13)) * (y > -.12) * step(.45, .8, fan) * (np.abs(np.arctan2(x, y + .15)) < .9); col = np.broadcast_to(rgb('#3fae6e'), (N, N, 3)) * (.55 + .6 * fan)[..., None]
                c = c * (1 - s[..., None]) + col * s[..., None]; a = np.maximum(a, s)
            g = np.exp(-(np.abs(R - ring) / .16) ** 2) * q ** 2 * .55; c = c + rgb('#8dffb4') * g[..., None]
        else:
            q = (i - 6) / 5; go = 1 - (1 - min(1, q * .9 + .12)) ** 2.6
            for an, d, tr, l, s in straw:
                e = .50 + (d - .42) * go; x, y = X - np.cos(an) * e, Y - np.sin(an) * e; th = an + tr + q * tr * 1.5; al, ac = x * np.cos(th) + y * np.sin(th), -x * np.sin(th) + y * np.cos(th)
                wd = .012 * (1.15 - .8 * q); m = step(wd, wd * .5, np.abs(ac + al * al * 2)) * step(l, l * .8, np.abs(al)) * (1 - step(.6 + .4 * s, 1.05, q)); c = c * (1 - m[..., None]) + ramp(np.full((N, N), .35 + .6 * s), [(0, '#6d4718'), (.6, '#d9aa52'), (1, '#fff0bb')]) * m[..., None]; a = np.maximum(a, m)
            hot = np.exp(-(R / (.40 + .3 * q)) ** 2) * (1 - q) ** 3 * .80; rim = np.exp(-((R - (.5 + .42 * go)) / .04) ** 2) * (1 - q) ** 1.5
            c = c + rgb('#b6ffce') * (hot + rim * .9)[..., None]; a = clamp(a + hot * .35)
        out.append(pack(c, a))
    return out


def ring():
    """One quarter of the ground you hold, for each of the four, then the marks for danger."""
    r0 = np.hypot(X + 1, Y + 1) / 2; an = np.arctan2(Y + 1, X + 1); out = []
    n1 = noise(101, 8)
    for main, two in (('#6fb4ff', '#ffd45a'), ('#62e0a6', '#f6efe0'), ('#ffa7bd', '#fff3e0'), ('#ff9a52', '#7fc0ff')):
        d = .945 - r0; line = np.exp(-(d / .0065) ** 2); inn = np.where(d > 0, np.exp(-d / .075), 0) * (.62 + .7 * n1); wide = np.exp(-(d / .040) ** 2)
        q = 14; u = (an / (np.pi / 2) * q) % 1 - .5
        arch = .928 - .052 * np.sqrt(clamp(1 - (2.04 * u) ** 2)); inner = .928 - .026 * np.sqrt(clamp(1 - (3.4 * u) ** 2)) * (np.abs(u) < .294); petal_ = np.exp(-((r0 - arch) / .0042) ** 2) * (r0 < .93); bud = np.exp(-((r0 - inner) / .0036) ** 2) * (np.abs(u) < .294) * (r0 < .926); fill = step(arch - .002, arch + .004, r0) * step(.930, .924, r0)
        L = rgb(main) * (inn * .34 + wide * .26 + line * .9 + fill * .16)[..., None] + rgb('#ffffff') * (line * .55)[..., None] + rgb(two) * (petal_ * .62 + bud * .55)[..., None]
        out.append(np.dstack([L, clamp(inn * .16 + line * .5 + petal_ * .35 + bud * .3)]).astype(np.float32))
    # danger: a disc, its edge, a lane, its end
    d = .94 - R; rim = np.exp(-(d / .016) ** 2) + np.where(d > 0, np.exp(-d / .10), 0) * .55; ins = step(-.01, .01, d)
    out.append(np.dstack([rgb('#ff1f48') * (ins * .22 + rim * .85 + ins * step(.62, .4, n1) * .10)[..., None] + rgb('#ffd6dd') * (np.exp(-(d / .009) ** 2) * .7)[..., None], clamp(ins * .30 + rim * .45)]).astype(np.float32))
    out.append(np.dstack([rgb('#ff2a50') * (ins * (.30 + .45 * step(.4, 1, R)))[..., None] + rgb('#ffffff') * (np.exp(-(d / .02) ** 2) * .65)[..., None], clamp(ins * .40)]).astype(np.float32))
    e = .88 - np.abs(Y); rm = np.exp(-(e / .045) ** 2) + np.where(e > 0, np.exp(-e / .26), 0) * .5; inn = step(-.02, .02, e)
    out.append(np.dstack([rgb('#ff1f48') * (inn * .22 + rm * .85)[..., None] + rgb('#ffd6dd') * (np.exp(-(e / .026) ** 2) * .7)[..., None], clamp(inn * .30 + rm * .45)]).astype(np.float32))
    c1 = np.exp(-(((X - .55 + np.abs(Y) * .8)) / .10) ** 2) * step(.80, .5, np.abs(Y)); out.append(np.dstack([rgb('#ffb3c0') * c1[..., None] * .9, c1 * .3]).astype(np.float32))
    e = .88 - np.hypot(np.maximum(0, X * 2.0 + 1.0) * .44, Y); rm = np.exp(-(e / .045) ** 2) + np.where(e > 0, np.exp(-e / .26), 0) * .5; inn = step(-.02, .02, e)
    out.append(np.dstack([rgb('#ff1f48') * (inn * .22 + rm * .85)[..., None] + rgb('#ffd6dd') * (np.exp(-(e / .026) ** 2) * .7)[..., None], clamp(inn * .30 + rm * .45)]).astype(np.float32))
    # what is left lying on the ground: grain syrup, and the crimson rot that bites
    m1, m2, m3 = noise(111, 4, 3), noise(112, 7, 3), noise(113, 14, 2); lip = np.interp((A / TAU) % 1, np.linspace(0, 1, N), np.append(m1[9][:-1], m1[9][0]))
    # The syrup is the same amber from edge to edge, so puddles that meet become one puddle.
    m4 = noise(114, 9, 4); d = .74 + .52 * (lip - .5) - R + (m2 - .5) * .08; ins = step(-.012, .012, d); flow_ = clamp((m1 - .5) * 1.5 + (m4 - .5) * .7 + .5)
    glint = np.exp(-(((X + .30) / .20) ** 2 + ((Y + .36) / .045) ** 2) * (1.2 + m2)) + .7 * np.exp(-(((X - .22) / .10) ** 2 + ((Y + .27) / .030) ** 2)) + step(.52, .74, m2) * step(.45, .70, m4) * .30
    out.append(np.dstack([ramp(flow_, [(0, '#a85808'), (.45, '#d07c10'), (.8, '#eea028'), (1, '#ffc860')]) * ins[..., None] * .80 + rgb('#fff0c0') * (glint * step(.02, .14, d) * .75 + np.exp(-((d - .035) / .022) ** 2) * .22)[..., None], clamp(ins * .74)]).astype(np.float32))
    d = .74 + .50 * (lip - .5) - R + (m3 - .5) * .24; ins = step(-.02, .03, d); vein = step(.10, .0, np.abs(m2 - .5)) * step(0, .2, d)
    out.append(np.dstack([rgb('#2a0416') * (ins * .72)[..., None] + rgb('#ff1f48') * (np.exp(-(d / .030) ** 2) * .95 + vein * .60 + np.exp(-(d / .12) ** 2) * .25)[..., None] + rgb('#ffd6dd') * (np.exp(-(d / .010) ** 2) * .6)[..., None], clamp(ins * .72)]).astype(np.float32))
    e = .86 - np.abs(Y); inn = step(-.02, .03, e); lead = np.exp(-((X - .90) / .05) ** 2)   # what fills the lane, with a bright front
    out.append(np.dstack([rgb('#ff2f55') * (inn * (.58 + .25 * step(-1, 1, X)))[..., None] + rgb('#ffe3e8') * (inn * lead * .9)[..., None], clamp(inn * .55)]).astype(np.float32))
    while len(out) < FRAMES: out.append(np.zeros((N, N, 4), np.float32))
    return out


def ring2():
    """The ground the two late ones hold: tails with fire at the end, and names in ink among the clouds of the other side.
    The game lays a quarter down four times as in a mirror, so tails meet tip to tip and nothing here has to be read."""
    r0 = np.hypot(X + 1, Y + 1) / 2; an = np.arctan2(Y + 1, X + 1); n1, n2 = noise(101, 8), noise(151, 16, 3); d = .945 - r0
    line = np.exp(-(d / .0065) ** 2); inn = np.where(d > 0, np.exp(-d / .075), 0) * (.62 + .7 * n1); wide = np.exp(-(d / .040) ** 2)
    sky, white, deep = rgb('#7fd6ff'), rgb('#ffffff'), rgb('#2a62e0')
    q = 3; u = (an / (np.pi / 2) * q) % 1; v = (r0 - .888) / .040   # u runs along a tail from root to tip, v across it
    mid = .34 * np.sin((u - .08) * TAU * .85); w = clamp(u / .80)
    fat = .92 * np.sqrt(clamp(1 - (1 - clamp(w / .62)) ** 2)) * np.where(w < .62, .30 + .70 * w / .62, clamp(1 - (clamp(w - .62) / .38) ** 1.7)) + 1e-3
    e = np.where(u < .80, fat - np.abs(v - mid), -9.0); body = step(-.02, .12, e); edge = np.exp(-((e - .05) / .11) ** 2) * (u < .80)
    hair = step(.55, .95, np.sin((v - mid) / fat * 6 - w * 5 + n2 * 1.5)) * step(.12, .5, e); tip = step(.50, .62, w + .05 * np.sin((v - mid) * 9))
    lick = np.zeros((N, N), np.float32)
    for k in range(q):   # the fire at the end of each, and what it drops
        for a, rr, s, ln in ((.835, .888, .0165, 2.3), (.80, .905, .0100, 2.4), (.81, .868, .0100, 2.4), (.955, .893, .0062, 1.8), (.90, .853, .0050, 1.6), (.38, .846, .0050, 1.6)):
            x, y = r0 * (an - (k + a) / q * np.pi / 2), r0 - rr; f = 1 - np.hypot(np.where(x > 0, x / ln, x), y * (1 + .7 * step(0, s * ln, x))) / s; lick = np.maximum(lick, step(0, .45, f))
    L = sky * (inn * .30 + wide * .22 + line * .9)[..., None] + white * (line * .55)[..., None]
    L = L + (rgb('#e6f6ff') * (.80 * (1 - tip))[..., None] + rgb('#3f8cf4') * (.80 * tip)[..., None]) * body[..., None] - rgb('#6a94d0') * (hair * .40 * (1 - tip) * body)[..., None] + white * (hair * tip * .30 + edge * .35)[..., None]
    L = L * (1 - lick * .8)[..., None] + (sky * .75 + white * .35) * lick[..., None]
    cells = [np.dstack([clamp(L, 0, 2), clamp(inn * .15 + line * .5 + body * .62 + lick * .50)]).astype(np.float32)]
    # The other: a thin silver edge; inside it names, and between them the coiled clouds one walks in on.
    q = 5; c = an / (np.pi / 2) * q; i = np.floor(c).astype(int); x = (c - i - .5) * (np.pi / 2) / q * .880; y = r0 - .880; r = np.random.default_rng(23)
    ink, cloud_ = np.zeros((N, N), np.float32), np.zeros((N, N), np.float32)
    def stroke(x0, y0, x1, y1, w):
        dx, dy = x1 - x0, y1 - y0; t = clamp(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy)); return step(.0020, -.0020, np.hypot(x - x0 - t * dx, y - y0 - t * dy) - w * (1.15 - .65 * t))
    for k in range(q):
        g = np.zeros((N, N), np.float32); m = i == k
        if k % 2 == 0:
            for yy in r.permutation([-.034, -.011, .013, .034])[:3]: g = np.maximum(g, stroke(-.032, yy + .003, .034, yy - .003, .0062))
            z = r.uniform(-.010, .010); g = np.maximum(g, stroke(z, -.044, z - .004, .044, .0070)); g = np.maximum(g, stroke(z, .006, z + (.034 if k % 4 else -.034), .042, .0064)); ink = np.where(m, g, ink)
        else:
            for sx, x0, y0, s in ((1, -.030, .004, .032), (-1, .032, -.006, .026)):   # two curls leaning on each other, and the breath under them
                R1, w1 = np.hypot(x - x0, y - y0), (np.arctan2(y - y0, (x - x0) * sx) / TAU + .25) % 1
                sp = np.minimum(np.abs(R1 - s * (.18 + .62 * w1)), np.abs(R1 - s * (.80 + .20 * w1))) + np.where(R1 > s * 1.05, 1, 0) + np.where((R1 > s * .72) & (w1 > .62), .01, 0); g = np.maximum(g, step(.0062, .0022, sp))
            g = np.maximum(g, stroke(-.062, .040, .074, .036, .0040)); cloud_ = np.where(m, g, cloud_)
    second = np.exp(-((r0 - .816) / .0044) ** 2); silver, pale, night = rgb('#cfd6ea'), rgb('#f6f8ff'), rgb('#141a30')
    wash = step(.812, .824, r0) * step(.946, .938, r0) * (.80 + .5 * (n1 - .5))   # the ink is wet: a dark band, so that pale letters can be read on grass
    L = silver * (inn * .14 + wide * .18 + line * .85)[..., None] + pale * (line * .50 + ink * .95)[..., None] + rgb('#9db4ec') * (cloud_ * .85)[..., None] + silver * (second * .60)[..., None] + night * (wash * .42 * (1 - ink) * (1 - cloud_))[..., None]
    cells.append(np.dstack([L, clamp(inn * .10 + line * .5 + wash * .42 + ink * .6 + cloud_ * .40 + second * .3)]).astype(np.float32))
    # The rope that goes round whoever stands: straw twisted leftwards, folded paper and pine hanging in towards the feet. Pine sits where the quarters meet.
    mid_, w = .900, .0215; dd = (r0 - mid_) / w; m = step(1.0, .86, np.abs(dd)); up = np.sqrt(clamp(1 - dd * dd)); tw = (an / (np.pi / 2) * 15 + dd * .42) % 1
    light = clamp(.30 + .62 * up) * (.40 + .70 * np.sqrt(1 - np.abs(tw * 2 - 1) ** 2 * .96)) * (.78 + .44 * n2); L = ramp(light, [(0, '#1d1006'), (.35, '#7a5120'), (.7, '#dcae58'), (1, '#fff0bb', 1.1)]) * m[..., None]; al = m.copy()
    under = np.exp(-((r0 - mid_ + .012) / .034) ** 2) * (1 - m); al = np.maximum(al, under * .42)   # it lies on the grass, and shades it
    for a0 in (0, np.pi / 2): x, y = r0 * np.sin(an - a0), mid_ - r0; th = np.arctan2(x, y + .030); fan = np.abs(np.sin(th * 9)); s = step(.098, .088, np.hypot(x, y + .030)) * (y > -.022) * step(.35, .75, fan) * (np.abs(th) < 1.0); L = L * (1 - s[..., None]) + rgb('#3fae6e') * (s * (.45 + .65 * fan))[..., None]; al = np.maximum(al, s)
    for a0 in (np.pi / 8, np.pi / 4, np.pi * 3 / 8):
        x, y = r0 * np.sin(an - a0), mid_ - .012 - r0; fold = np.floor(clamp(y / .030, 0, 2.99)); s = step(.0150, .0125, np.abs(x + np.where(fold % 2 > 0, .0058, -.0058))) * step(-.002, .002, y) * step(.092, .088, y)
        L = L * (1 - s[..., None]) + rgb('#fffaf0') * (s * (.98 - .20 * (fold % 2)))[..., None]; al = np.maximum(al, s)
    cells.append(np.dstack([L, clamp(al)]).astype(np.float32))
    while len(cells) < FRAMES: cells.append(np.zeros((N, N, 4), np.float32))
    return cells


# In the order of src/fresh/view/strokes.js: the rows any fight begins with, then those that wait for a treasure to set them off.
FIRST = {
    'star': star, 'cloud': cloud, 'swipe': swipe, 'enso': lambda: wave('#d8d2c4', '#ffffff', 91, .34), 'flame': flame, 'curse': lambda: tail(CURSE, '#ff3a62', '#ff1f4f'), 'ember': lambda: tail(FIRE, '#ffb347', '#ff7a1e', 45, 0.0),
    'wisp': wisp, 'ink': ink, 'ring': ring, 'ring2': ring2,
}
ROWS = {
    **FIRST, 'petal': petal, 'petal2': lambda: petal(17, 0.55, -1.1), 'petal3': lambda: petal(29, 0.75, -2.3), 'swell': dust, 'zap': zap, 'foxpop': lambda: petal(37, 0.30, -1.57, FOXFIRE, '#f0fbff', '#4ab0ff', '#0c1440', 1.18),
    'bolt': bolt, 'knot': knot, 'coin': coin, 'spout': spout,
}


def baked(name):   # one effect, twelve pictures side by side
    row = Image.new('RGBA', (CELL * FRAMES, CELL))
    for i, f in enumerate(ROWS[name]()):
        a = (clamp(f) * 255 + .5).astype(np.uint8)
        row.paste(Image.merge('RGBA', [Image.fromarray(a[..., c]).resize((CELL, CELL), Image.LANCZOS) for c in range(4)]), (i * CELL, 0))
    print(name, flush=True)
    return row


def keep(picture, path):
    path.parent.mkdir(exist_ok=True)
    picture.save(path, quality=88, alpha_quality=92, method=5, exact=True)
    tight(path)
    print(path.name, path.stat().st_size // 1024, 'KB', picture.size)


def main():
    want = sys.argv[1:] or list(ROWS)
    if any(name in FIRST for name in want):   # these share a sheet, so it is always packed afresh: packing what was packed before wears it down
        sheet = Image.new('RGBA', (CELL * FRAMES, CELL * len(FIRST)))
        for j, name in enumerate(FIRST): sheet.paste(baked(name), (0, j * CELL))
        keep(sheet, OUT)
    for name in want:
        if name not in FIRST: keep(baked(name), LATE / f'{name}.webp')


if __name__ == '__main__': main()
