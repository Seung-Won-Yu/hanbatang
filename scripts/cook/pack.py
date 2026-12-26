"""Pack raw frames into the sheets the game loads.   python3 scripts/cook/pack.py <raw> <public/art/fresh>"""
import json
import os
import subprocess
import sys

import numpy as np
from PIL import Image

raw, out = sys.argv[1:3]
SHRINK = 0.8
os.makedirs(f'{out}/i', exist_ok=True)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

HEROES = ('chik', 'kkong', 'peong', 'jjuk')
# name: (foot above the bottom edge, pixels per unit); must match bake.py
FOES = {'mold': (40, 140), 'bread': (52, 140), 'spore': (40, 140), 'fly': (16, 140), 'tomato': (72, 140), 'cake3': (150, 125), 'cake2': (150, 125), 'cake1': (150, 125)}
PROPS = {'plate': (272, 138), 'cup': (150, 138), 'bottle': (150, 130), 'fork': (318, 130), 'candle': (120, 140), 'butter': (170, 140), 'salt': (90, 140), 'jam': (115, 140), 'sugar': (110, 140), 'cookie': (80, 150), 'berry': (70, 150), 'snack': (90, 150), 'snack-open': (100, 150), 'vending': (120, 150), 'pot': (172, 140), 'blender': (110, 150), 'milk': (120, 150), 'cloche': (236, 145), 'cloche-open': (236, 145)}
BITS = ('star0', 'star1', 'star2', 'star3', 'star4', 'coin', 'spoon', 'foam', 'ice', 'puff', 'grain', 'pea', 'blob', 'spit', 'shard', 'slice', 'treat')
ICONS = ('gochu', 'cheong', 'capsa', 'cube', 'floss', 'jelly', 'sea', 'soy', 'crystal', 'juice', 'kimchi', 'vinegar', 'kelp', 'anchovy', 'msg', 'foil', 'pack', 'coupon', 'salt', 'oil', 'honey', 'lemon', 'peas', 'wasabi', 'fizz', 'icicle', 'kernel', 'string', 'heat', 'knife', 'bowl', 'double', 'ferment', 'touch', 'warm', 'slip', 'hot')


# A shadow catcher leaves a faint veil out to the frame's edge; let shadows die before they reach it.
def unveil(im, soft=46.0):
    a = np.asarray(im).astype(np.float32)
    h, w = a.shape[:2]
    y, x = np.mgrid[0:h, 0:w]
    edge = np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y)) / soft
    dark = np.clip(1 - a[..., :3].max(axis=2) / 26, 0, 1) * (a[..., 3] < 245)
    al = a[..., 3] / 255
    veil = np.clip((al - 0.10) / 0.90, 0, 1) * np.clip(edge, 0, 1)
    a[..., 3] = 255 * (al * (1 - dark) + veil * dark)
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))


def trim(im, least=8):
    a = np.asarray(im)[..., 3] > least
    ys, xs = np.where(a.any(1))[0], np.where(a.any(0))[0]
    return (xs[0], ys[0], xs[-1] + 1, ys[-1] + 1)


# Resize with premultiplied colour, or bright edges pick up black.
def small(im, k):
    a = np.asarray(im).astype(np.float32)
    a[..., :3] *= a[..., 3:] / 255
    im = Image.fromarray(a.round().astype(np.uint8)).resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32)
    a[..., :3] = np.where(a[..., 3:] > 0, a[..., :3] * 255 / np.maximum(a[..., 3:], 1), 0)
    return Image.fromarray(a.clip(0, 255).round().astype(np.uint8))


def load(path, foot, scale, veil=False, centre=False):
    im = Image.open(path).convert('RGBA')
    if veil:
        im = unveil(im)
    b = trim(im)
    ax, ay = im.width / 2 - b[0], im.height - foot - b[1]
    im = small(im.crop(b), SHRINK)
    if centre:
        return im, im.width / 2, im.height / 2, 64 / scale / SHRINK
    return im, ax * SHRINK, ay * SHRINK, 64 / scale / SHRINK


def pack(items, name, width):
    order = sorted(items, key=lambda k: -items[k][0].height)
    x = y = row = 0
    place = {}
    for k in order:
        im = items[k][0]
        if x + im.width + 2 > width:
            x, y, row = 0, y + row + 2, 0
        place[k] = (x, y)
        x, row = x + im.width + 2, max(row, im.height)
    h = (y + row + 3) // 4 * 4
    sheet = Image.new('RGBA', (width, h))
    for k, (x, y) in place.items():
        sheet.paste(items[k][0], (x, y))
    save(sheet, f'{out}/{name}.webp', 86)
    print(name, width, h, os.path.getsize(f'{out}/{name}.webp') // 1024, 'KB')
    return {'w': width, 'h': h, 'f': {k: [*place[k], items[k][0].width, items[k][0].height, round(items[k][1], 1), round(items[k][2], 1), round(items[k][3], 4)] for k in items}}


def save(im, path, q):
    tmp = path + '.png'
    im.save(tmp)
    subprocess.run(['cwebp', '-quiet', '-q', str(q), '-alpha_q', '92', '-m', '6', tmp, '-o', path], check=True)
    os.remove(tmp)


data = {}
for h in HEROES:
    data[h] = pack({f'{f}-{d}': load(f'{raw}/{h}/{f}-{d}.png', 66, 160) for f in range(8) for d in range(8)}, h, 1024)
things = {}
for n, (foot, scale) in FOES.items():
    for p in sorted(os.listdir(f'{raw}/{n}')):
        things[f'{n}/{p[:-4]}'] = load(f'{raw}/{n}/{p}', foot, scale)
for n, (foot, scale) in PROPS.items():
    src = f'{raw}/prop-salt/0-0.png' if n == 'salt' else f'{raw}/{n}/0-0.png'
    things[n] = load(src, foot, scale, veil=True)
for n in BITS:
    things['b/' + n] = load(f'{raw}/{n}/0-0.png', 0, 90, centre=True)
data['table'] = pack(things, 'table', 3072)
json.dump(data, open(f'{out}/sheets.json', 'w'), separators=(',', ':'))

for n in ICONS:
    im = Image.open(f'{raw}/{n}/0-0.png').convert('RGBA')
    im = im.crop(trim(im))
    k = 184 / max(im.size)
    im = small(im, k)
    sq = Image.new('RGBA', (192, 192))
    sq.paste(im, ((192 - im.width) // 2, (192 - im.height) // 2))
    save(sq, f'{out}/i/{n}.webp', 88)
for h in HEROES:
    if os.path.exists(f'{raw}/big-{h}.png'):
        im = unveil(Image.open(f'{raw}/big-{h}.png').convert('RGBA'), 230.0)
        save(im, f'{out}/big-{h}.webp', 90)
print(sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(out) for f in fs) // 1024, 'KB in all')
