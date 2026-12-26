# Writes the game's brush lettering as outlines: public/art/fresh/words.json, {word: [width, path]} on a 500 high line.
# Letter shapes: BM Yeonsung (c) 2016 Woowa Brothers, SIL Open Font License 1.1. The font file itself is not shipped.
#   node scripts/cook/words.mjs | python3 scripts/cook/words.py <BMYeongSung-Regular.otf> public/art/fresh/words.json
import json, sys
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

font, out = TTFont(sys.argv[1]), sys.argv[2]
glyphs, cmap, k = font.getGlyphSet(), font.getBestCmap(), 500 / font['head'].unitsPerEm
top = 0.86 * font['head'].unitsPerEm


def write(word):
    x, d = 0, ''
    for ch in word:
        name = cmap[ord(ch)]
        pen = SVGPathPen(glyphs, ntos=lambda v: str(round(v)))
        glyphs[name].draw(TransformPen(pen, (k, 0, 0, -k, x, top * k)))
        d += pen.getCommands()
        x += glyphs[name].width * k
    return [round(x), d]


words = sorted({w for line in sys.stdin for w in line.split()})
missing = {c for w in words for c in w if ord(c) not in cmap}
assert not missing, f'no such letters in the font: {missing}'
data = {w: write(w) for w in words}
with open(out, 'w') as f:
    json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
print(len(data), 'words')
