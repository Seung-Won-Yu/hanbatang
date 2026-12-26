"""Render raw frames.  blender -b -P scripts/cook/bake.py -- <out> <job> [job ...]     A job is hero:chik, foe:mold or prop:plate."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit  # noqa: E402
from bits import BITS, ICONS  # noqa: E402
from foes import FOES, cake  # noqa: E402
from heroes import HEROES, pose  # noqa: E402
from kit import Kitchen  # noqa: E402
from props import PROPS  # noqa: E402

out, *jobs = sys.argv[sys.argv.index('--') + 1:]
HERO_FRAMES = [('run', i / 6) for i in range(6)] + [('jump', 0), ('slide', 0)]
# width, height, foot, pixels per unit, frames of walking, colour variants
FOE_SIZE = {'mold': (150, 142, 40, 140, 2, 3), 'bread': (220, 216, 52, 140, 4, 1), 'spore': (150, 170, 40, 140, 1, 1), 'fly': (120, 120, 16, 140, 2, 1), 'tomato': (250, 230, 72, 140, 4, 1)}

for job in jobs:
    kind, name = job.split(':')
    os.makedirs(f'{out}/{name}', exist_ok=True)
    if kind == 'hero':
        K = Kitchen(40)
        K.studio()
        parts = HEROES[name](K, *([f'{out}/label.png'] if name == 'chik' else []))
        K.frame(236, 268, 66, 160)
        for f, (k, t) in enumerate(HERO_FRAMES):
            pose(parts, k, t)
            for d in range(8):  # screen angle d*45 degrees, clockwise from facing right
                K.root.rotation_euler = (0, 0, math.radians(90 - d * 45))
                K.shot(f'{out}/{name}/{f}-{d}.png')
    elif kind == 'foe':
        w, h, foot, scale, frames, looks = FOE_SIZE[name]
        for look in range(looks):
            K = Kitchen(32)
            K.studio()
            parts = FOES[name](K, look)
            K.frame(w, h, foot, scale)
            for f in range(frames):
                if name == 'fly':
                    for i, g in enumerate(parts[1]):
                        g.rotation_euler = (0, (1 if i == 0 else -1) * (0.7 if f else -0.35), 0)
                else:
                    pose(parts, 'run', f / frames)
                for d in range(5):  # down, down-right, right, up-right, up; the game mirrors the rest
                    K.root.rotation_euler = (0, 0, math.radians(d * 45))
                    K.shot(f'{out}/{name}/{look * frames + f}-{d}.png')
    elif kind == 'cake':
        K = Kitchen(64)
        K.studio(520, 420, 90)
        cake(K, int(name[-1]))
        K.frame(460, 520, 150, 125)
        K.shot(f'{out}/{name}/0-0.png')
    elif kind == 'icon':  # framed by eye level a little lower than the table, tight to the picture; pack.py trims it
        K = Kitchen(64)
        K.studio()
        ICONS[name](K)
        K.frame(420, 420, 120, 200)
        K.shot(f'{out}/{name}/0-0.png')
    elif kind == 'bit':
        K = Kitchen(48)
        K.studio(340, 300, 120)
        BITS[name](K)
        K.frame(110, 110, 30, 90)
        K.shot(f'{out}/{name}/0-0.png')
    elif kind == 'big':  # the hero on the menu, seen from table height
        kit.ELEVATION = math.radians(17)
        K = Kitchen(160)
        K.studio(330, 420, 60)
        parts = HEROES[name](K, *([f'{out}/label.png'] if name == 'chik' else []))
        pose(parts, 'run', 0.12)
        K.root.rotation_euler = (0, 0, math.radians(-24))
        K.catch()
        K.frame(1000, 1000, 170, 560)
        K.shot(f'{out}/big-{name}.png')
        kit.ELEVATION = math.radians(50)
    else:
        model, w, h, foot, scale = PROPS[name]
        K = Kitchen(72)
        K.studio()
        model(K)
        K.catch()
        K.frame(w, h, foot, scale)
        K.shot(f'{out}/{name}/0-0.png')
    print('BAKED', name, flush=True)
