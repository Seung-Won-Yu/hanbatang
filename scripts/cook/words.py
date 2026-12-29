# Writes the game's brush lettering as outlines: public/art/fresh/words.json, {letter: [width, path]} on a 500 high line.
# Letter shapes: BM Yeonsung (c) 2016 Woowa Brothers, SIL Open Font License 1.1. The font file itself is not shipped.
#   node scripts/cook/words.mjs | python3 scripts/cook/words.py <BMYeongSung-Regular.otf> public/art/fresh/words.json
import json, re, sys
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

font, out = TTFont(sys.argv[1]), sys.argv[2]
glyphs, cmap, k = font.getGlyphSet(), font.getBestCmap(), 500 / font['head'].unitsPerEm
top = 0.86 * font['head'].unitsPerEm


def near(path):
    """The same outline told from where the brush is instead of from the corner of the sheet: a third shorter, and not a hair different."""
    x = y = left = top = 0
    out, was = '', ''
    for c, rest in re.findall(r'([A-Z])([^A-Z]*)', path):
        v = [int(n) for n in re.findall(r'-?\d+', rest)]
        n = {'M': 2, 'L': 2, 'C': 6, 'Q': 4, 'H': 1, 'V': 1, 'Z': 0}[c]
        if c == 'Z':
            out, was, x, y = out + 'z', 'z', left, top
        for i in range(0, len(v), n or 1):
            to, c = v[i:i + n], 'L' if c == 'M' and i else c   # points that follow a move are lines
            step = [q - (y if c == 'V' or c != 'H' and j % 2 else x) for j, q in enumerate(to)]
            x, y = (to[0], y) if c == 'H' else (x, to[0]) if c == 'V' else to[-2:]
            if c == 'M':
                left, top = x, y
            out += c.lower() if c.lower() != was or c == 'M' else '' if step[0] < 0 else ' '
            out += str(step[0]) + ''.join(f'{q}' if q < 0 else f' {q}' for q in step[1:])
            was = c.lower()
    return out


def write(ch):
    pen = SVGPathPen(glyphs, ntos=lambda v: str(round(v)))
    glyph = glyphs[cmap[ord(ch)]]
    glyph.draw(TransformPen(pen, (k, 0, 0, -k, 0, top * k)))
    return [round(glyph.width * k), near(pen.getCommands())]


letters = sorted({c for line in sys.stdin for c in line.strip() if not c.isspace()})
missing = [c for c in letters if ord(c) not in cmap]
assert not missing, f'no such letters in the font: {missing}'
data = {c: write(c) for c in letters}
with open(out, 'w') as f:
    json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
print(len(data), 'letters')
