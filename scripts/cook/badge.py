"""The goblin in front of the moon: the picture a phone keeps on its home screen. Reads the finished yard picture, needs no Blender.
python3 scripts/cook/badge.py"""
from PIL import Image, ImageDraw, ImageFilter

ART = 'public/art/fresh/'
BIG = 1024
FACE = 722  # where the middle of his face is in the yard picture


def night():
    top, low, sky = (31, 82, 98), (10, 28, 36), Image.new('RGB', (1, BIG))
    for y in range(BIG):
        k = y / (BIG - 1)
        sky.putpixel((0, y), tuple(round(a + (b - a) * k) for a, b in zip(top, low)))
    return sky.resize((BIG, BIG)).convert('RGBA')


def badge(wide, top, moon):  # wide: how much of the picture is seen. A maskable one is cut to a circle, so more is left round him.
    out, r = night(), round(BIG * moon)
    c = (BIG // 2, round(BIG * 0.46))
    glow = Image.new('RGBA', (BIG, BIG), (255, 214, 140, 0))
    ImageDraw.Draw(glow).ellipse([c[0] - r * 1.1, c[1] - r * 1.1, c[0] + r * 1.1, c[1] + r * 1.1], fill=(255, 214, 140, 80))
    out.alpha_composite(glow.filter(ImageFilter.GaussianBlur(BIG * 0.04)))
    disc = Image.new('RGBA', (BIG * 2, BIG * 2), (248, 214, 142, 0))
    ImageDraw.Draw(disc).ellipse([(v - s * r) * 2 for s in (1, -1) for v in c], fill=(248, 214, 142, 255))
    out.alpha_composite(disc.resize((BIG, BIG), Image.LANCZOS))
    him = Image.open(ART + 'yard/dokkaebi.webp').convert('RGBA')
    left = FACE - round(wide * 0.54)  # a little to the right, so that the club gets in
    out.alpha_composite(him.crop((left, top, left + wide, top + wide)).resize((BIG, BIG), Image.LANCZOS))
    return out.convert('RGB')


for name, size, how in [('icon-192', 192, (760, 60, 0.43)), ('icon-512', 512, (760, 60, 0.43)), ('mask-512', 512, (900, -30, 0.36)), ('touch-180', 180, (760, 60, 0.43))]:
    badge(*how).resize((size, size), Image.LANCZOS).save(f'{ART}app/{name}.png', optimize=True)
