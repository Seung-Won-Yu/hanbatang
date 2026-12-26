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

HEROES = ('dokkaebi', 'haetae', 'rabbit', 'sangmo')
# name: (foot above the bottom edge, pixels per unit); must match bake.py
FOES = {'crowd': (48, 140), 'brute': (102, 140), 'drowned': (52, 140), 'wisp': (36, 140), 'gloom': (72, 140), 'serpent3': (170, 125), 'serpent2': (170, 125), 'serpent1': (170, 125)}
PROPS = {'mat': (262, 138), 'spring': (110, 140), 'house': (190, 132), 'sotdae': (70, 130), 'lantern': (100, 140), 'ginkgo': (210, 132), 'jangseung': (100, 140), 'scarecrow': (90, 140), 'cairn': (100, 140), 'reed': (70, 140), 'rock': (75, 140), 'jar': (90, 150), 'jar-open': (95, 150), 'peddler': (140, 150), 'shrine': (200, 132), 'mortar': (95, 150), 'well': (110, 150), 'dolmen': (220, 145), 'dolmen-open': (220, 145),
         'beacon': (60, 140), 'beacon-lit': (60, 140), 'tavern': (230, 132), 'grave': (190, 138), 'grave-open': (190, 138), 'bamboo': (90, 132), 'crocks': (80, 150), 'stall': (140, 145)}
BITS = ('orb0', 'orb1', 'orb2', 'orb3', 'orb4', 'coin', 'scoop', 'spark', 'chip', 'cake', 'ink', 'flyer', 'drip', 'spit', 'shard', 'kitelet', 'arrow', 'persimmon')
BIT_SCALE = {'kitelet': 150, 'arrow': 150}  # the rest are baked at 90; must match ROOM in bits.py
ICONS = ('flint', 'ribbon', 'rocket', 'sandals', 'plank', 'tteok', 'dagger', 'sword', 'coins', 'peach', 'ginseng', 'thorn', 'inkstone', 'feather', 'pearl', 'mask', 'yakgwa', 'mapae', 'ember', 'syrup', 'kite', 'jegi', 'brush', 'drum', 'club', 'scale', 'ricecake', 'streamer', 'might', 'tempo', 'yard', 'twin', 'letters', 'fortune', 'tonic', 'shoes',
         'ice', 'soul', 'claw', 'ring', 'bolt', 'ledger', 'book', 'brazier', 'straw', 'quern', 'post', 'rope', 'gamtu', 'lamp', 'bell', 'scroll', 'gourd', 'horn', 'lid', 'cheoyong', 'jamyeong', 'soup')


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
def thin(im, rows=0.22):
    """Fade the bottom and side edges of a picture whose subject runs past its frame."""
    a = np.asarray(im).astype(np.float32).copy()
    h, w = a.shape[:2]
    down = np.clip((h - 1 - np.arange(h)) / (h * rows), 0, 1)[:, None]
    side = np.clip(np.minimum(np.arange(w), w - 1 - np.arange(w)) / (w * 0.08), 0, 1)[None, :]
    a[..., 3] *= down * side
    return Image.fromarray(a.astype(np.uint8), 'RGBA')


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
    data[h] = pack({f'{f}-{d}': load(f'{raw}/{h}/{f}-{d}.png', 130, 160) for f in range(9) for d in range(8)}, h, 1536)
things = {}
for n, (foot, scale) in FOES.items():
    for p in sorted(os.listdir(f'{raw}/{n}')):
        things[f'{n}/{p[:-4]}'] = load(f'{raw}/{n}/{p}', foot, scale)
for n, (foot, scale) in PROPS.items():
    things[n] = load(f'{raw}/{n}/0-0.png', foot, scale, veil=True)
    if n == 'ginkgo':  # leaves run past the frame; let the last rows thin out instead of stopping at a line
        things[n] = (thin(things[n][0]), *things[n][1:])
for n in BITS:
    things['b/' + n] = load(f'{raw}/{n}/0-0.png', 0, BIT_SCALE.get(n, 90), centre=True)
# Icons that also lie about on the hill, at the size of a persimmon
for n in ('cracker', 'charm', 'fortune', 'soul', 'quern', 'jamyeong'):
    im = Image.open(f'{raw}/{n}/0-0.png').convert('RGBA')
    im = im.crop(trim(im))
    im = small(im, 78 / max(im.size))
    things['b/' + n] = (im, im.width / 2, im.height / 2, 64 / 90 / SHRINK)
things['b/briar'] = load(f'{raw}/briar/0-0.png', 74, 150)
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
