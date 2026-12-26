"""Render raw frames.  blender -b -P scripts/cook/bake.py -- <out> <job> [job ...]     A job is hero:haetae, foe:crowd or prop:tree."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit  # noqa: E402
from kit import Kitchen  # noqa: E402

out, *jobs = sys.argv[sys.argv.index('--') + 1:]
quick = 'quick' in jobs  # a small look before the real bake
jobs = [j for j in jobs if j != 'quick']
HERO_FRAMES = [('run', i / 6) for i in range(6)] + [('jump', 0), ('slide', 0), ('smash', 0)]
# width, height, foot, pixels per unit, frames of walking, colour variants
FOE_SIZE = {'crowd': (190, 230, 48, 140, 2, 3), 'brute': (310, 322, 102, 140, 4, 1), 'drowned': (200, 200, 52, 140, 1, 1), 'wisp': (130, 180, 36, 140, 2, 1), 'gloom': (250, 250, 72, 140, 4, 1)}

for job in jobs:
    kind, name = job.split(':')
    if kind in ('hero', 'big', 'foe'):
        from cast import act, chin_up
        from muse import CAST, stand
        from heroes import pose
    if kind in ('foe', 'boss'):
        from muse import FOES, serpent
    if kind in ('icon', 'bit'):
        from bits import BITS, ICONS, ROOM
        from hoard import HOARD
        ICONS = {**ICONS, **HOARD}
    if kind == 'prop':
        from props import PROPS
    os.makedirs(f'{out}/{name}', exist_ok=True)
    if kind == 'hero':
        K = Kitchen(28 if not quick else 10)
        K.studio(430, 860, 70, True)
        parts = CAST[name](K)
        chin_up(parts)
        K.frame(460, 440, 130, 160)
        for f, (k, t) in enumerate(HERO_FRAMES):
            act(parts, name, k, t)
            for d in range(8) if not quick else (1, 5):  # screen angle d*45 degrees, clockwise from facing right
                K.root.rotation_euler = (0, 0, math.radians(90 - d * 45))
                K.shot(f'{out}/{name}/{f}-{d}.png')
    elif kind == 'foe':
        w, h, foot, scale, frames, looks = FOE_SIZE[name]
        for look in range(looks):
            K = Kitchen(28 if not quick else 12)
            K.studio(370, 820, 60, True)
            parts = FOES[name](K, look)
            K.frame(w, h, foot, scale)
            for f in range(frames if not quick else 1):
                if name == 'wisp':
                    parts[1][0].rotation_euler = (0.12, 0.22 if f else -0.22, 0)
                    parts[1][0].scale = (1, 1, 1.12 if f else 0.94)
                else:
                    pose(parts, 'run', f / frames)
                for d in range(5) if not quick else (0, 2):  # down, down-right, right, up-right, up; the game mirrors the rest
                    K.root.rotation_euler = (0, 0, math.radians(d * 45))
                    if getattr(K, 'plume', None):   # a flame that trails toward the camera is a dot; lean it away
                        K.plume.rotation_euler = ((0.0, 0.10, 0.35, 0.75, 0.95)[d], 0, 0)
                    K.shot(f'{out}/{name}/{look * frames + f}-{d}.png')
    elif kind == 'boss':
        K = Kitchen(64 if not quick else 24)
        K.studio(560, 460, 90, True)
        serpent(K, int(name[-1]))
        K.frame(520, 620, 170, 125)
        K.shot(f'{out}/{name}/0-0.png')
    elif kind == 'icon':  # framed by eye level a little lower than the table, tight to the picture; pack.py trims it
        K = Kitchen(64 if not quick else 14)
        K.studio()
        ICONS[name](K)
        K.frame(420, 420, 120, 200)
        K.shot(f'{out}/{name}/0-0.png')
    elif kind == 'bit':
        K = Kitchen(48 if not quick else 16)
        K.studio(340, 300, 120)
        BITS[name](K)
        K.frame(*ROOM.get(name, (110, 110, 30, 90)))
        K.shot(f'{out}/{name}/0-0.png')
    elif kind == 'big':  # the hero on the menu, seen from table height
        kit.ELEVATION = math.radians(17)
        K = Kitchen(160 if not quick else 40)
        K.studio(450, 960, 70, True)
        parts = CAST[name](K)
        stand(parts, name)
        K.root.rotation_euler = (0, 0, math.radians(-24))
        K.catch()
        K.frame(*((1240, 1240, 170, 530) if not quick else (694, 694, 95, 297)))
        K.shot(f'{out}/big-{name}.png')
        kit.ELEVATION = math.radians(50)
    else:
        model, w, h, foot, scale = PROPS[name]
        K = Kitchen(72 if not quick else 16)
        K.studio()
        model(K)
        K.catch()
        K.frame(w, h, foot, scale)
        K.shot(f'{out}/{name}/0-0.png')
    print('BAKED', name, flush=True)
