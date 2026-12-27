"""Render raw frames.  blender -b -P scripts/cook/bake.py -- <out> <job> [job ...]     A job is hero:haetae, foe:crowd or prop:tree; anchor:haetae only works out where the face is."""
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit  # noqa: E402
from kit import Kitchen  # noqa: E402
from mathutils import Vector  # noqa: E402

out, *jobs = sys.argv[sys.argv.index('--') + 1:]
quick = 'quick' in jobs  # a small look before the real bake
round_ = 'round' in jobs  # and from every side
jobs = [j for j in jobs if j not in ('quick', 'round')]
HERO_FRAMES = [('run', i / 6) for i in range(6)] + [('jump', 0), ('slide', 0), ('smash', 0)]
# width, height, foot, pixels per unit, frames of walking, colour variants
FOE_SIZE = {'crowd': (190, 230, 48, 140, 2, 3), 'brute': (354, 368, 117, 160, 4, 1), 'drowned': (200, 200, 52, 140, 2, 1), 'wisp': (170, 180, 36, 140, 2, 1), 'gloom': (286, 286, 82, 160, 4, 1),
            'bulga': (458, 434, 137, 160, 4, 1), 'yagwang': (340, 340, 100, 140, 4, 1)}



def face_at(K):   # the middle of the face in game pixels from the feet (y down), how squarely it looks at the camera, and how it leans on the screen
    K.scene.view_layers[0].update()
    eyes = [o for o in K.scene.collection.objects if o.get('eye')]

    def head(o):
        while o and not o.get('head'):
            o = o.parent
        return o
    marked = [o for o in K.scene.collection.objects if o.get('face')]
    if marked:   # whoever hides the eyes says where the face is
        h, wide = marked[0], 0.0
        p, turn = h.matrix_world @ Vector(h['face']), h.matrix_world.to_3x3().normalized()
    else:
        eyes = [o for o in eyes if head(o)]
        big = max(o['eye'] for o in eyes)
        a, b = [o for o in eyes if o['eye'] > big * 0.8][:2]
        turn = a.parent.matrix_world.to_3x3().normalized()   # the way the face was carved: -y is out, z is up
        a, b = a.matrix_world.translation, b.matrix_world.translation
        wide = (a - b).length
    out, up = turn @ Vector((0, -1, 0)), turn @ Vector((0, 0, 1))
    if not marked:
        p = (a + b) / 2 - up * wide * 0.42 + out * wide * 0.12
    e, s = kit.ELEVATION, 64
    eye = Vector((0, -math.cos(e), math.sin(e)))
    rise = lambda v: v.y * math.sin(e) + v.z * math.cos(e)
    return {'at': [round(p.x * s, 1), round(-rise(p) * s, 1)], 'front': round(out.dot(eye), 2), 'lean': round(math.degrees(math.atan2(up.x, rise(up)))), 'eyes': round(wide * s, 1), 'tilt': round(math.degrees(math.asin(max(-1, min(1, out.z)))))}


for job in jobs:
    kind, name = job.split(':')
    if kind in ('hero', 'big', 'foe', 'anchor'):
        from cast import act, chin_up
        from muse import CAST, stand
        from guests import GUESTS
        CAST = {**CAST, **GUESTS}
        from heroes import pose
    if kind in ('foe', 'boss'):
        from chiefs import CHIEFS
        from muse import FOES, serpent
        FOES = {**FOES, **CHIEFS}
    if kind in ('icon', 'bit'):
        from bits import BITS, ICONS, ROOM
        from hoard import HOARD
        from towns import MORSELS, MORSEL_ROOM
        from calling import CALLING, TOKENS, TOKEN_ROOM
        ICONS, BITS, ROOM = {**ICONS, **HOARD, **CALLING}, {**BITS, **MORSELS, **TOKENS}, {**ROOM, **MORSEL_ROOM, **TOKEN_ROOM}
    if kind == 'prop':
        from props import PROPS
        from towns import TOWNS
        PROPS = {**PROPS, **TOWNS}
    if kind == 'lord':
        from lords import LORDS
    if kind == 'mask':
        from masks import TILT, wear
    name, _, only = name.partition('@')   # lord:mite@0,3 bakes just those frames
    os.makedirs(f'{out}/{name}', exist_ok=True)
    if kind in ('hero', 'anchor'):
        K = Kitchen(28 if not quick else 10)
        K.studio(430, 860, 70, True)
        parts = CAST[name](K)
        chin_up(parts)
        K.frame(460, 440, 130, 160)
        where = {}
        for f, (k, t) in enumerate(HERO_FRAMES):
            act(parts, name, k, t)
            for d in range(8):  # screen angle d*45 degrees, clockwise from facing right
                K.root.rotation_euler = (0, 0, math.radians(90 - d * 45))
                if name == 'fox':
                    from guests import trail
                    trail(parts, k, t, d)
                where[f'{f}-{d}'] = face_at(K)
                if kind == 'hero' and (not quick or round_ or d in (1, 5)):
                    K.shot(f'{out}/{name}/{f}-{d}.png')
        json.dump(where, open(f'{out}/{name}/face.json', 'w'))
    elif kind == 'foe':
        w, h, foot, scale, frames, looks = FOE_SIZE[name]
        for look in range(looks):
            K = Kitchen(28 if not quick else 12)
            K.studio(370, 820, 60, True)
            parts = FOES[name](K, look)
            K.frame(w, h, foot, scale)
            for f in range(frames if round_ or not quick else 1):
                if name == 'wisp':
                    sway, tall = (0.22 if f else -0.22), (1.12 if f else 0.94)
                else:
                    pose(parts, 'run', 0 if name == 'drowned' else f / frames)
                    if name == 'drowned' and f:   # reaching with the other hand, and leaning after it
                        for a, (x, z) in zip(parts[1], ((-0.80, -0.35), (0.50, 0.20))):
                            a.rotation_euler = (a.rotation_euler[0] + x, a.rotation_euler[1], a.rotation_euler[2] + z)
                        parts[0].rotation_euler = (0.10, 0.16, 0.22)
                for d in range(5) if round_ or not quick else (0, 2):  # down, down-right, right, up-right, up; the game mirrors the rest
                    K.root.rotation_euler = (0, 0, math.radians(d * 45))
                    if name == 'wisp':   # it never turns its back: the skull only half follows, and the flame streams off behind
                        K.root.rotation_euler = (0, 0, math.radians((0, 22, 38, 34, 14)[d]))
                        parts[1][0].location = (0, 0.05, 0.18)
                        parts[1][0].rotation_euler = (0.05, sway - (0, 0.30, 0.55, 0.35, 0)[d], 0)
                        parts[1][0].scale = (1.42, 1.5, tall * (1, 0.95, 0.85, 0.80, 0.78)[d])
                    if getattr(K, 'plume', None):   # a flame that trails toward the camera is a dot; lean it away
                        K.plume.rotation_euler = ((0.0, 0.10, 0.35, 0.75, 0.95)[d], 0, 0)
                    K.shot(f'{out}/{name}/{look * frames + f}-{d}.png')
    elif kind == 'mask':   # one to hang on the wall of the menu, three to wear: facing the camera, half turned, and from the side
        kit.ELEVATION = math.radians(10)
        K = Kitchen(120 if not quick else 24)
        K.studio(330, 620, 60, True)
        wear(K, name, True)
        K.root.rotation_euler = (0, 0, 0.16)
        K.frame(*((800, 800, 400, 262) if not quick else (400, 400, 200, 131)))
        K.shot(f'{out}/tal-{name}.png')
        kit.ELEVATION = math.radians(50)
        K = Kitchen(64 if not quick else 16)
        K.studio(430, 860, 70, True)
        wear(K, name, False)
        K.root.scale = (0.21,) * 3   # a face is 0.42 across
        K.frame(200, 200, 100, 256)
        for d in range(3):
            K.root.rotation_euler = (0, 0, math.radians(d * 45))
            K.shot(f'{out}/{name}/0-{d}.png')
    elif kind == 'lord':   # one model to a frame, seen from as many sides as the game asks for
        model, frames, sides, w, h, foot, scale = LORDS[name]
        for f in [int(q) for q in only.split(',')] if only else range(frames):
            K = Kitchen(40 if not quick else 10)
            K.studio(370, 820, 60, True)
            model(K, f)
            K.frame(w, h, foot, scale)
            for d in range(sides) if round_ or not quick else range(0, sides, 2):
                K.root.rotation_euler = (0, 0, math.radians(d * 45))
                K.shot(f'{out}/{name}/{f}-{d}.png')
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
