"""Mesh primitives and camera export for the three Miramenta sets.
Blender 4.3.2. Only static meshes and keyed transforms are used. No drivers or add-ons.
"""

from pathlib import Path
from math import cos, sin, pi, radians, sqrt, exp, tau
import math
import random
import csv
import bpy
import numpy as np
from mathutils import Vector as V

OUT = Path(__file__).resolve().parents[1] / 'out'
for folder in ['work', 'cad', 'raw', 'proof', 'shots', 'kit']:
    (OUT / folder).mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
ALL = bpy.data
S.render.engine = 'CYCLES'
S.cycles.samples = 32
S.cycles.use_denoising = False
S.cycles.max_bounces = 3
S.render.resolution_x = 1920
S.render.resolution_y = 1080
S.render.resolution_percentage = 100
S.render.fps = 24
S.render.fps_base = 1
S.render.image_settings.file_format = 'PNG'
S.render.image_settings.color_mode = 'RGB'
S.render.use_motion_blur = False
S.unit_settings.system = 'METRIC'
S.frame_start = 0
S.frame_end = 95
S.frame_set(0)
S.view_settings.view_transform = 'AgX'
S.view_settings.look = 'AgX - Medium High Contrast'
S.world = ALL.worlds.new('Daylight')
S.world.use_nodes = True
bg = S.world.node_tree.nodes.get('Background')
bg.inputs[0].default_value = (0.62, 0.77, 0.97, 1)
bg.inputs[1].default_value = 0.67
S['Edition'] = 'Miramenta 0.3.0 / Synthetic teaching plates'
S['Format'] = '24.000 fps / 1920 x 1080 / first frame 0 / square pixels'
S['Source'] = 'Original geometry. See the READ ME text block.'
cur = S.collection
P, TAU = pi, tau
I, Rx, Ry = (0, 0, 0), (pi / 2, 0, 0), (0, pi / 2, 0)
r = random.Random(1439).uniform
mats = {}


def collection(name):
    global cur
    if name not in ALL.collections:
        S.collection.children.link(ALL.collections.new(name))
    cur = ALL.collections[name]


def color(h):
    c = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return (*[x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c], 1.0)


def mat(h, rough=0.66, metal=0.0, glow=0.0, grain=0.0):
    if not isinstance(h, str):
        return h
    key = (h, rough, metal, glow, grain)
    if key not in mats:
        m = ALL.materials.new('Paint ' + h)
        m.use_nodes = True
        m.diffuse_color = color(h)
        m.roughness = rough
        m.metallic = metal
        m['glow'] = float(glow)
        m['grain'] = float(grain)
        p = m.node_tree.nodes.get('Principled BSDF')
        p.inputs['Base Color'].default_value = color(h)
        p.inputs['Roughness'].default_value = rough
        p.inputs['Metallic'].default_value = metal
        p.inputs['Emission Color'].default_value = color(h)
        p.inputs['Emission Strength'].default_value = glow
        mats[key] = m
    return mats[key]


def obj(name, data, pos, material=None, rot=I, par=None):
    o = ALL.objects.new(name, data)
    cur.objects.link(o)
    if par:
        o.parent = par
    o.location = pos
    o.rotation_euler = rot.to_euler() if hasattr(rot, 'to_euler') else rot
    if material is not None:
        data.materials.append(mat(material))
    return o


def empty(n, p=I, rot=I, par=None):
    o = obj(n, None, p, None, rot, par)
    o.empty_display_size = 0.085
    return o


def geo(n, vs, fs, p=I, m=None, rot=I, par=None, soft=False):
    mesh = ALL.meshes.new(n)
    mesh.from_pydata(vs, [], fs)
    mesh.update()
    if soft:
        mesh.polygons.foreach_set('use_smooth', [True] * len(mesh.polygons))
    return obj(n, mesh, p, m, rot, par)


def bevel(o, e):
    if e > 0:
        b = o.modifiers.new('Rounded edges', 'BEVEL')
        b.width, b.segments, b.harden_normals = e, 3, True
        q = o.modifiers.new('Weighted normals', 'WEIGHTED_NORMAL')
        q.keep_sharp = True
    return o


def box(n, p, d, m, e=0, rot=I, par=None):
    x, y, z = [a / 2 for a in d]
    vs = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    fs = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return bevel(geo(n, vs, fs, p, m, rot, par), e)


def cyl(n, p, rad, height, m, e=0, rot=I, par=None, v=32, top=None):
    ring = [(cos(i * tau / v), sin(i * tau / v)) for i in range(v)]
    vs = [
        (a * rd, b * rd, z)
        for z, rd in [(-height / 2, rad), (height / 2, rad if top is None else top)]
        for a, b in ring
    ]
    fs = [(i, (i + 1) % v, (i + 1) % v + v, i + v) for i in range(v)] + [
        tuple(reversed(range(v))),
        tuple(range(v, v * 2)),
    ]
    o = geo(n, vs, fs, p, m, rot, par)
    for face in o.data.polygons[:-2]:
        face.use_smooth = True
    return bevel(o, e)


def pill(n, p, sc, m, rot=I, par=None, v=24, u=None):
    u = u or v // 2
    if isinstance(sc, (float, int)):
        sc = (sc,) * 3
    sx, sy, sz = sc
    vs = [(0, 0, -sz)]
    for i in range(1, u):
        phi = i * pi / u - pi / 2
        vs.extend(
            [
                (cos(phi) * cos(t * tau / v) * sx, cos(phi) * sin(t * tau / v) * sy, sz * sin(phi))
                for t in range(v)
            ]
        )
    vs.append((0, 0, sz))
    last = len(vs) - 1
    fs = []
    for j in range(v):
        k = (j + 1) % v
        fs.append((0, 1 + k, 1 + j))
        for i in range(u - 2):
            a = 1 + i * v
            fs.append((a + j, a + k, a + k + v, a + j + v))
        fs.append((last - v + j, last - v + k, last))
    return geo(n, vs, fs, p, m, rot, par, True)


def line(n, a, b, rad, m, e=0, par=None, v=16, top=None):
    a, b = V(a), V(b)
    return cyl(n, (a + b) / 2, rad, (b - a).length, m, e, (b - a).to_track_quat('Z', 'Y'), par, v, top)


def rod(n, a, b, w, d, m, e=0, par=None):
    a, b = V(a), V(b)
    return box(n, (a + b) / 2, (w, d, (a - b).length), m, e, (b - a).to_track_quat('Z', 'Y'), par)


def ring(n, p, R, t, m, rot=Rx, par=None, start=0, span=TAU, div=72, sub=16):
    vs, fs = [], []
    for j in range(div + 1):
        a = start + span * j / div
        for k in range(sub):
            b = k * TAU / sub
            vs.append(((R + t * cos(b)) * cos(a), (R + t * cos(b)) * sin(a), t * sin(b)))
            if j:
                f, g = (j - 1) * sub + k, (j - 1) * sub + (k + 1) % sub
                fs.append((f, f + sub, g + sub, g))
    return geo(n, vs, fs, p, m, rot, par, True)


def path(n, pts, rad, m, par=None):
    c = ALL.curves.new(n, 'CURVE')
    c.dimensions, c.resolution_u = '3D', 9
    c.bevel_depth, c.bevel_resolution, c.use_fill_caps = rad, 3, True
    sp = c.splines.new('BEZIER')
    sp.bezier_points.add(len(pts) - 1)
    for point, pos in zip(sp.bezier_points, pts):
        point.co = pos
        point.handle_left_type = point.handle_right_type = 'AUTO'
    return obj(n, c, I, m, I, par)


def label(t, p, size, m, rot=Rx, par=None, depth=0.0005):
    c = ALL.curves.new(t, 'FONT')
    c.body, c.align_x, c.align_y = t, 'CENTER', 'CENTER'
    c.size, c.extrude, c.space_character, c.resolution_u = size, depth, 1.075, 9
    return obj(t, c, p, m, rot, par)


def light(n, k, pos, at, pow, h='FFF2D9', size=1):
    l = ALL.lights.new(n, k)
    o = obj(n, l, pos, None, (V(at) - V(pos)).to_track_quat('-Z', 'Y'))
    l.energy, l.color = pow, color(h)[:3]
    if k == 'SUN':
        l.angle = radians(size)
    if k == 'AREA':
        l.shape, l.size = 'DISK', size
    return o


def camera(n, p, aim, f=35):
    d = ALL.cameras.new(n)
    d.clip_start, d.clip_end = 0.05, 550
    d.lens, d.sensor_fit, d.sensor_width, d.passepartout_alpha = f, 'HORIZONTAL', 36, 1
    o = obj(n, d, p, None, (V(aim) - V(p)).to_track_quat('-Z', 'Y'))
    S.camera = o
    return o


def linear(o, interpolation='LINEAR'):
    if o.animation_data and o.animation_data.action:
        for curve in o.animation_data.action.fcurves:
            for point in curve.keyframe_points:
                point.interpolation = interpolation


def mark(frame, t):
    S.timeline_markers.new(t, frame=frame)


def finish(name, desc, cams):
    """Save an editable project and geometry buffers sampled from the same cameras."""
    S.frame_set(0)
    S.camera = next(iter(cams.values()))
    bpy.context.view_layer.update()
    doc = ALL.texts.new('READ ME')
    doc.write(
        'Miramenta 0.3.0 / Blender 4.3.2 / CG teaching model\n'
        + desc
        + '\nChoose cameras under Scene Properties. Set frame 0 first. No external media.\n'
        'The distributed films use the separate real-time renderer, with the same camera matrices.\n'
        'Lighting and materials can differ in Cycles. All geometry is original.\n'
        'MIT License. Copyright (c) 2026 Josh Temple. See the accompanying LICENSE.\n'
    )
    S.render.filepath = '//renders/' + name + '_'
    for area in bpy.context.screen.areas:
        if area.type == 'VIEW_3D':
            a = area.spaces.active
            a.region_3d.view_perspective = 'CAMERA'
            a.region_3d.view_camera_zoom = 12
            a.shading.color_type = 'MATERIAL'
            a.overlay.show_overlays = False
            a.clip_end, a.clip_start = 600, 0.02
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(
        filepath=str(OUT / 'cad' / (name + '.blend')), compress=True, relative_remap=False
    )
    objs = [o for o in S.objects if o.type in ['MESH', 'FONT', 'CURVE']]
    deps = bpy.context.evaluated_depsgraph_get()
    parts = []

    def data(group, attr, num, dtype='f'):
        a = np.empty(len(group) * num, dtype=dtype)
        group.foreach_get(attr, a)
        return a.reshape(-1, num)

    for i, o in enumerate(objs):
        ev = o.evaluated_get(deps)
        mesh = ev.to_mesh()
        mesh.calc_loop_triangles()
        tri = data(mesh.loop_triangles, 'loops', 3, 'i').flatten()
        ix = data(mesh.loops, 'vertex_index', 1, 'i').flatten()
        pos = data(mesh.vertices, 'co', 3)[ix[tri]]
        norm = data(mesh.corner_normals, 'vector', 3)[tri]
        m = o.data.materials[0]
        attr = [*m.diffuse_color[:3], i, m.roughness, m.metallic, m['glow'], m['grain']]
        parts.append(np.column_stack((pos, norm, np.tile(np.array(attr, 'f'), (len(tri), 1)))))
        ev.to_mesh_clear()
    poses, projections, eyes = [], [], []
    for k in range(S.frame_end + 1):
        S.frame_set(k)
        poses.append([np.asarray(o.matrix_world, dtype='f') for o in objs])
        projections.append(
            [
                np.asarray(c.calc_matrix_camera(deps, x=1920, y=1080) @ c.matrix_world.inverted(), dtype='f')
                for c in cams.values()
            ]
        )
        eyes.append([np.asarray(c.matrix_world.translation, dtype='f') for c in cams.values()])
    np.savez(
        OUT / 'work' / (name + '.npz'),
        geometry=np.concatenate(parts),
        poses=np.array(poses),
        projections=np.array(projections),
        eyes=np.array(eyes),
        cams=list(cams),
    )
    print('EXPORTED', name, len(objs), 'objects', len(poses), 'frames', list(cams))
