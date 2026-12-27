"""The can's printed label, unrolled. u = 0 faces the camera, so the seam sits under the face."""
import sys

from PIL import Image, ImageDraw, ImageFont

W, H = 2048, 900
img = Image.new('RGB', (W, H), '#19b39c')
d = ImageDraw.Draw(img)
face = '/System/Library/Fonts/AppleSDGothicNeo.ttc'
d.rectangle((0, H * 0.80, W, H), fill='#f8f1de')
d.rectangle((0, H * 0.765, W, H * 0.785), fill='#f8f1de')
d.rectangle((0, 0, W, H * 0.11), fill='#0e7f72')
big, small = ImageFont.truetype(face, 420, index=8), ImageFont.truetype(face, 58, index=6)
for cx in (0, W):
    d.text((cx, H * 0.885), '탄산음료  250ml', font=small, fill='#0e7f72', anchor='mm')
d.text((W // 2, H * 0.44), '칙', font=big, fill='#f8f1de', anchor='mm')
d.text((W // 2, H * 0.885), '흔들지 마시오', font=small, fill='#0e7f72', anchor='mm')
for i in range(40):  # bubbles rising up the sides
    x, y, r = (i * 397) % W, H * 0.72 - (i * 83) % 520, 8 + (i * 7) % 24
    if 380 < x < 720 or 1330 < x < 1670:
        d.ellipse((x - r, y - r, x + r, y + r), outline='#a8ecdd', width=5)
img.save(sys.argv[1])
