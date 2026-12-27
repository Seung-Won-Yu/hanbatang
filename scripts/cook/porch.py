"""Turn what yard.py baked into what the front page loads.   python3 scripts/cook/porch.py <raw> <public/art/fresh> [hero ...]     With names, only those heroes; with `pass`, only what is seen from the pass."""
import os
import sys

import numpy as np
from PIL import Image

raw, out, *only = sys.argv[1:]
here = os.path.dirname(os.path.abspath(__file__))
src = open(f'{here}/pack.py').read().split("\ndata = {}")[0]  # the same save, small, trim and unveil
argv, sys.argv = sys.argv, ['pack.py', raw, out]
exec(src)  # noqa: S102
sys.argv = argv
os.makedirs(f'{out}/yard', exist_ok=True)
LEAD = (0.20, 0.785)  # the slice of a hero's frame that has anything in it; fresh.css knows these two numbers
FACE = {'dokkaebi': (588, 622, 1), 'haetae': (506, 752, 0.947), 'rabbit': (584, 632, 1), 'sangmo': (557, 546, 1), 'fox': (572, 640, 1), 'reaper': (602, 566, 0.92)}


def outlook():  # the two villages seen from the pass, and each hero from behind
    for n in ('ford', 'fort'):
        save(Image.open(f'{raw}/{n}.png').convert('RGBA'), f'{out}/yard/{n}.webp', 80)
    for h in HEROES:
        im = Image.open(f'{raw}/back-{h}.png').convert('RGBA')
        x0, y0, x1, y1 = im.getchannel('A').point(lambda v: 255 if v > 200 else 0).getbbox()
        a = np.asarray(im).astype(np.float32).copy()
        y, x = np.mgrid[0:im.height, 0:im.width]
        dark = np.clip(1 - a[..., :3].max(axis=2) / 26, 0, 1) * (a[..., 3] < 245)
        far = np.clip(1.5 - np.hypot((x - (x0 + x1) / 2) / ((x1 - x0) * 0.34), (y - y1 + 10) / ((y1 - y0) * 0.075)), 0, 1)  # as in the yard
        a[..., 3] *= 1 - dark * (1 - far)
        im = Image.fromarray(a.clip(0, 255).astype(np.uint8))
        x0, y0, x1, y1 = max(0, x0 - 8), max(0, y0 - 8), min(im.width, x1 + 8), min(im.height, y1 + round((y1 - y0) * 0.1))
        save(im.crop((x0, y0, x1, y1)), f'{out}/yard/back-{h}.webp', 86)


if only == ['pass']:
    outlook()
    sys.exit()
for h in only or HEROES:
    im = Image.open(f'{raw}/{h}.png').convert('RGBA')
    a = np.asarray(im).astype(np.float32).copy()
    y, x = np.mgrid[0:im.height, 0:im.width]
    dark = np.clip(1 - a[..., :3].max(axis=2) / 26, 0, 1) * (a[..., 3] < 245)
    al = a[..., 3] / 255
    far = np.clip(1.5 - np.hypot((x - im.width / 2) / (im.width * 0.40), (y - im.height * 0.685) / (im.height * 0.060)), 0, 1)  # the shadow dies away from the feet
    a[..., 3] = 255 * (al * (1 - dark) + np.clip((al - 0.08) / 0.92, 0, 1) * far * dark)
    im = Image.fromarray(a.clip(0, 255).astype(np.uint8)).crop((0, round(im.height * LEAD[0]), im.width, round(im.height * LEAD[1])))
    save(small(im, 0.80), f'{out}/yard/{h}.webp', 88)
    big = Image.open(f'{raw}/big-{h}.png').convert('RGBA')
    cx, cy, k = FACE[h]
    r = 31 / 0.15 / k
    save(big.crop((round(cx - r), round(cy - r * 33 / 31), round(cx + r), round(cy + r * 29 / 31))).resize((204, 204), Image.LANCZOS), f'{out}/yard/face-{h}.webp', 88)
if only:
    sys.exit()
lamp = Image.open(f'{raw}/lamp.png').convert('RGBA')
b = trim(lamp)
save(small(lamp.crop(b), 0.62), f'{out}/yard/lamp.webp', 90)
print('lamp', b)
outlook()
for n in ('tall', 'wide'):
    save(Image.open(f'{raw}/{n}.png').convert('RGBA'), f'{out}/yard/{n}.webp', 82)
for f in sorted(f for f in os.listdir(f'{out}/yard') if f.endswith('.webp')):
    print(f, Image.open(f'{out}/yard/{f}').size, os.path.getsize(f'{out}/yard/{f}') // 1024, 'KB')
