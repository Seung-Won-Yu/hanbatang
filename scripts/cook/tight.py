"""Packs how see-through a picture is once more, closer, and leaves every pixel as it was.   python3 scripts/cook/tight.py <picture.webp> ...

cwebp spends little effort on that part, and it is up to two thirds of a sheet. The colours are not touched, not even decoded, so doing it again costs nothing.
"""
import os
import struct
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image


def chunks(b):
    at, out = 12, []
    while at < len(b):
        n = struct.unpack('<I', b[at + 4:at + 8])[0]
        out.append((b[at:at + 4], b[at + 8:at + 8 + n]))
        at += 8 + n + (n & 1)
    return out


def tight(path):
    path = os.fspath(path)
    with open(path, 'rb') as f:
        was = f.read()
    parts = chunks(was)
    old = dict(parts).get(b'ALPH')
    if not old or old[0] & 0x0f != 1:   # nothing to see through, or not packed the way cwebp packs it
        return 0
    with Image.open(path) as im:
        before = np.asarray(im.convert('RGBA'))
    # A lossless picture whose green is the coverage: what follows its five byte head is the very stream this part is made of.
    green = np.zeros((*before.shape[:2], 3), np.uint8)
    green[..., 1] = before[..., 3]
    with tempfile.TemporaryDirectory() as t:
        Image.fromarray(green).save(f'{t}/a.png', compress_level=1)
        subprocess.run(['cwebp', '-quiet', '-lossless', '-z', '9', '-noalpha', f'{t}/a.png', '-o', f'{t}/a.webp'], check=True)
        with open(f'{t}/a.webp', 'rb') as f:
            new = old[:1] + dict(chunks(f.read()))[b'VP8L'][5:]
    if len(new) >= len(old):
        return 0
    body = b''.join(k + struct.pack('<I', len(v)) + v + b'\0' * (len(v) & 1) for k, v in ((k, new if k == b'ALPH' else v) for k, v in parts))
    with open(path + '.new', 'wb') as f:
        f.write(b'RIFF' + struct.pack('<I', len(body) + 4) + b'WEBP' + body)
    with Image.open(path + '.new') as im:
        assert (np.asarray(im.convert('RGBA')) == before).all(), path
    os.replace(path + '.new', path)
    return len(was) - len(body) - 12


if __name__ == '__main__':
    for p in sys.argv[1:]:
        print(p, os.path.getsize(p) // 1024, 'KB', -tight(p) // 1024, flush=True)
