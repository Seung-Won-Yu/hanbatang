"""Blender helpers for the food pictures: real materials, turned solids, fur, and the game's camera.

One unit is 64 world pixels, about the height of a hero. Up is +z and a model faces -y, towards the camera.
"""
import math
import random

import bpy
import numpy as np
from mathutils import Vector, noise

ELEVATION = math.radians(50)  # the camera looks down this steeply; the game squashes the ground to match


def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1,)


class Kitchen:
    def __init__(self, samples=64, film=True):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        s = self.scene = bpy.context.scene
        s.render.engine = 'CYCLES'
        try:
            p = bpy.context.preferences.addons['cycles'].preferences
            p.compute_device_type = 'METAL'
            p.get_devices()
            for d in p.devices:
                d.use = d.type == 'METAL'
            s.cycles.device = 'GPU'
        except Exception as e:
            print('CPU', e)
        s.cycles.samples = samples
        s.cycles.use_denoising = True
        s.cycles.max_bounces = 10
        s.cycles.transmission_bounces = 10
        s.cycles.film_transparent_glass = film
        s.render.film_transparent = film
        s.view_settings.view_transform = 'Khronos PBR Neutral'
        s.render.image_settings.file_format = 'PNG'
        s.render.image_settings.color_mode = 'RGBA'
        s.render.image_settings.compression = 15
        s.view_settings.exposure = 0.35
        self.mats = {}
        w = bpy.data.worlds.new('w')
        s.world = w
        w.use_nodes = True
        t = w.node_tree
        self.sky = t.nodes['Background']
        self.sky.inputs[1].default_value = 0.55
        # What shiny things reflect: tablecloth below, a dim room, a pale ceiling glow above.
        co, sep, ramp = (t.nodes.new(k) for k in ('ShaderNodeTexCoord', 'ShaderNodeSeparateXYZ', 'ShaderNodeValToRGB'))
        t.links.new(co.outputs['Generated'], sep.inputs[0])
        t.links.new(sep.outputs['Z'], ramp.inputs[0])
        t.links.new(ramp.outputs[0], self.sky.inputs[0])
        e = ramp.color_ramp.elements
        e[0].position, e[0].color = 0.0, srgb('8a4a3c')
        e[1].position, e[1].color = 1.0, srgb('f3f0ff')
        for at, c in ((0.44, '5a4660'), (0.52, '33406e'), (0.78, '8fa3d6')):
            e.new(at).color = srgb(c)
        cam = bpy.data.cameras.new('cam')
        cam.type = 'ORTHO'
        cam.clip_end = 300
        self.cam = bpy.data.objects.new('cam', cam)
        s.collection.objects.link(self.cam)
        s.camera = self.cam
        self.root = self.empty(None)

    # Clear things look muddy over a red cloth: give them a cold room to refract instead.
    def cool(self):
        e = self.scene.world.node_tree.nodes['Color Ramp'].color_ramp.elements
        for i, c in enumerate(('5f8fd0', '7fb2ea', 'a9d4ff', 'd4ecff', 'ffffff')):
            e[i].color = srgb(c)

    # Warm lamp from the upper left, cool moonlight on the far edge, a soft bounce from below.
    # `stage` is for whoever has a face: a whiter lamp, a darker room, and a violet bounce, so white stays white and hollows stay deep.
    def studio(self, key=300, rim=260, fill=45, stage=False):
        self.area((-3.2, -2.4, 4.6), (0, 0, 0.45), 2.2 if stage else 2.8, key, 'fff1dc' if stage else 'ffe2b8')
        self.area((2.8, 3.0, 2.6), (0, 0, 0.6), 1.6, rim, '9cc4ff')
        self.area((1.5, -4.0, 1.2), (0, 0, 0.4), 3.0, fill, 'b9a6ff' if stage else 'ffc9b0')
        if stage:
            self.sky.inputs[1].default_value = 0.36

    def area(self, at, to, size, power, colour):
        d = bpy.data.lights.new('l', 'AREA')
        d.shape, d.size, d.energy, d.color = 'DISK', size, power, srgb(colour)[:3]
        o = bpy.data.objects.new('l', d)
        self.scene.collection.objects.link(o)
        o.location = at
        o.rotation_mode = 'QUATERNION'
        o.rotation_quaternion = (Vector(at) - Vector(to)).to_track_quat('Z', 'Y')
        return o

    # w, h and foot are in output pixels; `scale` is output pixels per unit. The ground point sits `foot` above the bottom.
    def frame(self, w, h, foot, scale):
        r = self.scene.render
        r.resolution_x, r.resolution_y = w, h
        self.cam.data.ortho_scale = max(w, h) / scale
        up = (h / 2 - foot) / scale
        e, d = ELEVATION, 60
        self.cam.rotation_euler = (math.pi / 2 - e, 0, 0)
        self.cam.location = (0, -d * math.cos(e) + up * math.sin(e), d * math.sin(e) + up * math.cos(e))

    def shot(self, path):
        self.scene.render.filepath = path
        bpy.ops.render.render(write_still=True)

    # A floor that shows only the shadow falling on it.
    def catch(self, size=30):
        v = [(-size, -size, 0), (size, -size, 0), (size, size, 0), (-size, size, 0)]
        o = self.mesh(v, [(0, 1, 2, 3)], self.mat('floor', '8a5a50', rough=1.0))
        o.is_shadow_catcher = True
        return o

    # ---- materials
    def mat(self, name, colour='ffffff', rough=0.4, metal=0.0, glass=0.0, ior=1.45, coat=0.0, sss=0.0, sheen=0.0, glow=0.0, bump=None, spots=None, image=None):
        if name in self.mats:
            return self.mats[name]
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        t = m.node_tree
        n, l = t.nodes, t.links
        b = n['Principled BSDF']
        b.inputs['Base Color'].default_value = srgb(colour)
        b.inputs['Roughness'].default_value = rough
        b.inputs['Metallic'].default_value = metal
        b.inputs['Transmission Weight'].default_value = glass
        b.inputs['IOR'].default_value = ior
        b.inputs['Coat Weight'].default_value = coat
        b.inputs['Coat Roughness'].default_value = 0.08
        b.inputs['Sheen Weight'].default_value = sheen
        if sss:
            b.inputs['Subsurface Weight'].default_value = sss
            b.inputs['Subsurface Radius'].default_value = (0.9, 0.5, 0.3)
            b.inputs['Subsurface Scale'].default_value = 0.12
        if glow:
            b.inputs['Emission Color'].default_value = srgb(colour)
            b.inputs['Emission Strength'].default_value = glow
        co = n.new('ShaderNodeTexCoord')
        if spots:  # (other colour, scale, edge0, edge1)
            tex, ramp, mix = n.new('ShaderNodeTexNoise'), n.new('ShaderNodeValToRGB'), n.new('ShaderNodeMix')
            tex.inputs['Scale'].default_value = spots[1]
            tex.inputs['Detail'].default_value = 5
            l.new(co.outputs['Object'], tex.inputs['Vector'])
            l.new(tex.outputs['Fac'], ramp.inputs[0])
            ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = spots[2], spots[3]
            mix.data_type = 'RGBA'
            l.new(ramp.outputs[0], mix.inputs['Factor'])
            mix.inputs['A'].default_value, mix.inputs['B'].default_value = srgb(colour), srgb(spots[0])
            l.new(mix.outputs['Result'], b.inputs['Base Color'])
        if image:
            tex = n.new('ShaderNodeTexImage')
            tex.image = bpy.data.images.load(image)
            l.new(co.outputs['UV'], tex.inputs['Vector'])
            l.new(tex.outputs['Color'], b.inputs['Base Color'])
        if bump:  # (scale, strength)
            tex, bp = n.new('ShaderNodeTexNoise'), n.new('ShaderNodeBump')
            tex.inputs['Scale'].default_value = bump[0]
            tex.inputs['Detail'].default_value = 6
            bp.inputs['Strength'].default_value = bump[1]
            bp.inputs['Distance'].default_value = 0.05
            l.new(co.outputs['Object'], tex.inputs['Vector'])
            l.new(tex.outputs['Fac'], bp.inputs['Height'])
            l.new(bp.outputs[0], b.inputs['Normal'])
        self.mats[name] = m
        return m

    # ---- solids
    def empty(self, parent, at=(0, 0, 0)):
        o = bpy.data.objects.new('e', None)
        self.scene.collection.objects.link(o)
        o.parent, o.location = parent, at
        return o

    def mesh(self, verts, faces, mat, par=None, at=(0, 0, 0), smooth=True, uvs=None):
        me = bpy.data.meshes.new('m')
        me.from_pydata([tuple(v) for v in verts], [], faces)
        if uvs is not None:
            layer = me.uv_layers.new()
            for i, loop in enumerate(me.loops):
                layer.data[i].uv = uvs[i]
        me.update()
        for p in me.polygons:
            p.use_smooth = smooth
        o = bpy.data.objects.new('m', me)
        self.scene.collection.objects.link(o)
        o.parent, o.location = par or self.root, at
        me.materials.append(mat)
        return o

    # A solid turned on a lathe from (radius, height) points; `dent` moves each finished vertex.
    def turned(self, profile, mat, par=None, at=(0, 0, 0), seg=64, dent=None):
        v, f, uv = [], [], []
        zs = [p[1] for p in profile]
        lo, hi = min(zs), max(zs)
        for r, z in profile:
            for i in range(seg):
                a = i / seg * math.tau
                p = Vector((r * math.sin(a), -r * math.cos(a), z))
                v.append(dent(p) if dent else p)
        for j in range(len(profile) - 1):
            for i in range(seg):
                k = (i + 1) % seg
                f.append((j * seg + i, j * seg + k, (j + 1) * seg + k, (j + 1) * seg + i))
                u0, u1 = i / seg, (i + 1) / seg
                z0, z1 = [(profile[q][1] - lo) / (hi - lo or 1) for q in (j, j + 1)]
                uv += [(u0, z0), (u1, z0), (u1, z1), (u0, z1)]
        return self.mesh(v, f, mat, par, at, uvs=uv)

    def ball(self, at, r, mat, par=None, scale=(1, 1, 1), lump=0.0, freq=2.0, seed=0, seg=56):
        v, f = [], []
        rings = seg // 2
        for j in range(rings + 1):
            t = j / rings * math.pi
            for i in range(seg):
                a = i / seg * math.tau
                p = Vector((math.sin(t) * math.cos(a), math.sin(t) * math.sin(a), math.cos(t)))
                k = r * (1 + lump * noise.noise(p * freq + Vector((seed * 7.3, 0, seed * 3.1)))) if lump else r
                v.append((p.x * k * scale[0], p.y * k * scale[1], p.z * k * scale[2]))
        for j in range(rings):
            for i in range(seg):
                k = (i + 1) % seg
                f.append((j * seg + i, (j + 1) * seg + i, (j + 1) * seg + k, j * seg + k))
        return self.mesh(v, f, mat, par, at)

    def tube(self, points, r, mat, par=None, r2=None):
        cu = bpy.data.curves.new('c', 'CURVE')
        cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.resolution_u, cu.use_fill_caps = '3D', r, 5, 10, True
        sp = cu.splines.new('NURBS')
        sp.points.add(len(points) - 1)
        for i, p in enumerate(points):
            sp.points[i].co = (*p, 1)
            sp.points[i].radius = 1 + (((r2 or r) / r) - 1) * i / (len(points) - 1)
        sp.use_endpoint_u, sp.order_u = True, min(4, len(points))
        o = bpy.data.objects.new('c', cu)
        self.scene.collection.objects.link(o)
        o.parent = par or self.root
        cu.materials.append(mat)
        return o

    def box(self, at, size, mat, par=None, rot=(0, 0, 0), bevel=0.05, seg=4):
        x, y, z = (s / 2 for s in size)
        v = [(a, b, c) for a in (-x, x) for b in (-y, y) for c in (-z, z)]
        f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
        o = self.mesh(v, f, mat, par, at)
        o.rotation_euler = rot
        if bevel:
            m = o.modifiers.new('b', 'BEVEL')
            m.width, m.segments = bevel, seg
        return o

    # Short hairs standing on a lumpy ball: `keep(direction)` trims bald places.
    def fur(self, at, r, mat, count, length, par=None, scale=(1, 1, 1), seed=1, thick=0.006, wild=0.35, keep=None, lean=(0, 0, 0)):
        rnd = random.Random(seed)
        v, f = [], []
        for _ in range(count):
            z = rnd.uniform(-0.85, 1)
            a = rnd.uniform(0, math.tau)
            q = math.sqrt(1 - z * z)
            n = Vector((q * math.cos(a), q * math.sin(a), z))
            if keep and not keep(n):
                continue
            base = Vector((n.x * r * scale[0], n.y * r * scale[1], n.z * r * scale[2]))
            d = (n + Vector((rnd.gauss(0, wild), rnd.gauss(0, wild), rnd.gauss(0, wild) - 0.1)) + Vector(lean)).normalized()
            ln = length * rnd.uniform(0.5, 1.25)
            side = d.cross(Vector((0.3, 0.2, 1))).normalized() * thick
            up = d.cross(side).normalized() * thick
            bend = Vector((0, 0, -ln * 0.25))
            i = len(v)
            for t, w in ((0, 1.0), (0.55, 0.8), (1, 0.15)):
                c = base + d * ln * t + bend * t * t
                v += [c + side * w, c - side * 0.5 * w + up * w, c - side * 0.5 * w - up * w]
            for s in (0, 3):
                for e in range(3):
                    g = (e + 1) % 3
                    f.append((i + s + e, i + s + g, i + s + 3 + g, i + s + 3 + e))
        return self.mesh(v, f, mat, par, at)
