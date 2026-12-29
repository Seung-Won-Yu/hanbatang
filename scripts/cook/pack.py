"""Pack raw frames into the sheets the game loads.   python3 scripts/cook/pack.py <raw> <public/art/fresh>"""
import json
import math
import os
import subprocess
import sys

import numpy as np
from PIL import Image

raw, out = sys.argv[1:3]
SHRINK = 0.8
os.makedirs(f'{out}/i', exist_ok=True)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tight import tight  # noqa: E402

HEROES = ('dokkaebi', 'haetae', 'rabbit', 'sangmo', 'fox', 'reaper')
# name: (foot above the bottom edge, pixels per unit); must match bake.py
FOES = {'crowd': (48, 140), 'brute': (117, 160), 'drowned': (52, 140), 'wisp': (36, 140), 'gloom': (82, 160),
        'mite': (170, 130), 'drake': (210, 125), 'thief': (130, 135), 'thiefbite': (60, 140), 'thiefrock': (60, 140), 'thiefwind': (60, 140), 'bulga': (137, 160), 'yagwang': (100, 140)}
SKIP = {f'drake/4-{d}' for d in range(1, 5)}  # it only comes down one way
PROPS = {'mat': (262, 138), 'spring': (110, 140), 'house': (190, 132), 'sotdae': (70, 130), 'lantern': (100, 140), 'ginkgo': (210, 132), 'jangseung': (100, 140), 'scarecrow': (90, 140), 'cairn': (100, 140), 'reed': (70, 140), 'rock': (75, 140), 'jar': (90, 150), 'jar-open': (95, 150), 'peddler': (140, 150), 'shrine': (200, 132), 'mortar': (95, 150), 'well': (110, 150), 'dolmen': (220, 145), 'dolmen-open': (220, 145),
         'beacon': (60, 140), 'beacon-lit': (60, 140), 'tavern': (230, 132), 'grave': (190, 138), 'grave-open': (190, 138), 'bamboo': (90, 132), 'crocks': (80, 150), 'stall': (140, 145),
         'pass': (90, 140), 'toad': (125, 160), 'captive': (130, 160), 'foxbead': (80, 170), 'rollbook': (85, 165), 'rampart': (100, 150), 'banner': (90, 145), 'deadtree': (160, 135), 'beaconfire': (90, 150), 'silvergrass': (90, 145), 'gatehouse': (200, 140), 'ribs': (110, 150), 'reedbed': (110, 140), 'pagoda': (150, 140), 'plinth': (110, 150), 'stonelamp': (80, 150), 'boat': (150, 145), 'willow': (170, 132), 'totem': (100, 150)}
# What the first village shows from its first moment. Leaders, lords, masks and what stands only in the other villages can come after; scripts/fresh-view.test.mjs watches that nothing is on the wrong side.
FIRST = {'crowd', 'drowned', 'wisp', 'b', 'bamboo', 'beacon', 'beacon-lit', 'cairn', 'crocks', 'dolmen', 'dolmen-open', 'ginkgo', 'grave', 'grave-open', 'house', 'jangseung', 'jar', 'jar-open', 'lantern', 'mat', 'mortar', 'peddler', 'reed', 'rock',
         'scarecrow', 'shrine', 'sotdae', 'spring', 'stall', 'tavern', 'toad', 'well'}
BITS = ('orb0', 'orb1', 'orb2', 'orb3', 'orb4', 'coin', 'scoop', 'spark', 'chip', 'cake', 'ink', 'flyer', 'drip', 'spit', 'shard', 'kitelet', 'arrow', 'persimmon', 'injeolmi', 'magnet', 'boulder', 'strainer', 'tag')
BIT_SCALE = {'kitelet': 150, 'arrow': 150, 'injeolmi': 150, 'magnet': 150, 'boulder': 150, 'strainer': 150, 'tag': 150}  # the rest are baked at 90; must match ROOM in bits.py
ICONS = ('bead', 'roll', 'flint', 'rocket', 'sandals', 'plank', 'tteok', 'dagger', 'sword', 'coins', 'peach', 'ginseng', 'thorn', 'inkstone', 'feather', 'pearl', 'yakgwa', 'mapae', 'ember', 'syrup', 'kite', 'jegi', 'brush', 'drum', 'club', 'scale', 'ricecake', 'streamer', 'might', 'tempo', 'yard', 'twin', 'letters', 'fortune', 'tonic', 'shoes',
         'ice', 'soul', 'claw', 'ring', 'bolt', 'ledger', 'book', 'brazier', 'straw', 'quern', 'post', 'rope', 'gamtu', 'lamp', 'bell', 'scroll', 'gourd', 'horn', 'lid', 'cheoyong', 'jamyeong', 'soup', 'vow-dmg', 'vow-rate', 'vow-size', 'vow-hp')


MASKS = ('choraengi', 'bune', 'yangban', 'seonbi', 'imae', 'gaksi', 'jji', 'malttugi')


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


def shelve(items, keys, name, width, top=0):
    x, y, row = 0, top, 0
    place = {}
    for k in sorted(keys, key=lambda k: -items[k][0].height):
        im = items[k][0]
        if x + im.width + 2 > width:
            x, y, row = 0, y + row + 2, 0
        place[k] = (x, y)
        x, row = x + im.width + 2, max(row, im.height)
    end = (y + row + 15) // 16 * 16
    sheet = Image.new('RGBA', (width, end - top))
    for k, (x, y) in place.items():
        sheet.paste(items[k][0], (x, y - top))
    save(sheet, f'{out}/{name}.webp', 86)
    print(name, width, end - top, os.path.getsize(f'{out}/{name}.webp') // 1024, 'KB')
    return place, end


def pack(items, name, width, later=None):
    """One sheet. What `later` picks goes at the foot of it and into a file of its own, later.webp, so that a night can begin without it."""
    last = [k for k in items if later and later(k)]
    place, h = shelve(items, [k for k in items if k not in last], name, width)
    how = {'w': width, 'h': h}
    if last:
        more, end = shelve(items, last, 'later', width, h)
        place |= more
        how |= {'h': end, 'cut': h}
    return how | {'f': {k: [*place[k], items[k][0].width, items[k][0].height, round(items[k][1], 1), round(items[k][2], 1), round(items[k][3], 4)] for k in items}}


def save(im, path, q):
    tmp = path + '.png'
    im.save(tmp)
    subprocess.run(['cwebp', '-quiet', '-q', str(q), '-alpha_q', '92', '-m', '6', tmp, '-o', path], check=True)
    os.remove(tmp)
    tight(path)


def lean(d, tilt=0.30):   # how a face tipped back by `tilt` leans on the screen from side d; the masks are baked tipped back so (TILT in masks.py)
    a, e = math.radians(90 - d * 45), math.radians(50)
    x, y, z = -math.sin(a) * math.sin(tilt), math.cos(a) * math.sin(tilt), math.cos(tilt)
    return math.degrees(math.atan2(x, y * math.sin(e) + z * math.cos(e)))


def club(im, ox, oy, k, w=26):   # where the head of the goblin's club is, from the feet: the thickest patch of red wood in the picture
    a = np.asarray(im).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    wood = ((a[..., 3] > 200) & (r > 70) & (r < 215) & (r > b * 1.6) & (g > r * 0.28) & (g < r * 0.66)).astype(np.float32)
    s = np.pad(wood, w // 2).cumsum(0).cumsum(1)
    thick = s[w:, w:] - s[:-w, w:] - s[w:, :-w] + s[:-w, :-w]
    y, x = np.unravel_index(thick.argmax(), thick.shape)
    return [round((x + 1 - ox) * k, 1), round((y + 1 - oy) * k, 1)]


data = {}
for h in HEROES:
    look = {f'{f}-{d}': load(f'{raw}/{h}/{f}-{d}.png', 130, 160) for f in range(9) for d in range(8)}
    data[h] = pack(look, h, 1536)
    if h == 'dokkaebi':
        data[h]['k'] = {n: club(*v) for n, v in look.items()}
    with open(f'{raw}/{h}/face.json') as q:
        face = json.load(q)
    data[h]['m'] = {k: v['at'] for k, v in face.items()}   # the middle of the face, from the feet
    data[h]['t'] = {k: round((v['lean'] - lean(int(k[-1])) + 180) % 360 - 180) for k, v in face.items()}   # and how many degrees clockwise to turn a mask laid there
things = {}
for n, (foot, scale) in FOES.items():
    for p in sorted(os.listdir(f'{raw}/{n}')):
        if not p.endswith('.png') or f'{n}/{p[:-4]}' in SKIP:
            continue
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
things['b/bead'] = load(f'{raw}/flybead/0-0.png', 75, 150)   # held by the middle of the glass, not of the flame
for n in MASKS:   # to be laid over a hero's face: 0 looks at the camera, 1 is half turned, 2 is from the side
    for d in range(3):
        things[f'm/{n}-{d}'] = load(f'{raw}/{n}/0-{d}.png', 100, 256)
data['table'] = pack(things, 'table', 3072, lambda k: k.split('/')[0] not in FIRST)
json.dump(data, open(f'{out}/sheets.json', 'w'), separators=(',', ':'))

for n in (*ICONS, 'jar'):   # the jar stands about in the hills, and has a button of its own in the yard
    im = Image.open(f'{raw}/{n}/0-0.png').convert('RGBA')
    im = im.crop(trim(im))
    k = 184 / max(im.size)
    im = small(im, k)
    sq = Image.new('RGBA', (192, 192))
    sq.paste(im, ((192 - im.width) // 2, (192 - im.height) // 2))
    save(sq, f'{out}/i/{n}.webp', 88)
for n in MASKS:   # for the wall of the menu, all at one scale
    save(small(Image.open(f'{raw}/tal-{n}.png').convert('RGBA'), 0.45), f'{out}/i/tal-{n}.webp', 90)
print(sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(out) for f in fs) // 1024, 'KB in all')
