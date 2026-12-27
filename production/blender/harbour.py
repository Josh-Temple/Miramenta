"""CN-021. A 1.20 m planar gauge, a deep ring, a ferry and a lighthouse."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from common import *
from bpy_extras.object_utils import world_to_camera_view

S.name = 'CN-021 · Harbour optics'
collection('01 · Lens and track')
cams = {}
for case, (f, w, L) in zip('ABCD', [(35, 24, 1.6), (35, 24, 1.2), (35, 21, 1.6), (40, 24, 1.6)]):
    cam = cams[case] = camera(
        f'CN-021-{case}  /  {f} mm  /  wide {w}  /  {L:.2f} m', (0, 0, 1.60), (0, 4, 1.60), f
    )
    cam['Travel (m)'], cam['Start (mm)'], cam['Wide (mm)'] = L, f, w
    for k in range(96):
        t = k / 95
        x = L * t * t * (3 - 2 * t)
        cam.location.y = x
        cam.data.lens = max(w, f * (4 - x) / 4)
        cam.keyframe_insert(data_path='location', frame=k, index=1)
        cam.data.keyframe_insert(data_path='lens', frame=k)
    linear(cam)
    linear(cam.data)
for k, t in [(0, 'First'), (48, 'F048'), (67, 'A · Limit'), (70, 'A · Above 2%'), (95, 'F095 · End')]:
    mark(k, t)
for n, p in [
    ('LEFT', (-0.6, 4, 0.88)),
    ('RIGHT', (0.6, 4, 0.88)),
    ('Beacon base', (13.55, 42, 0.5)),
    ('Beacon tip', (13.55, 42, 7.5)),
]:
    empty(n, p)
with (OUT / 'proof' / 'projection.csv').open('w', newline='') as f:
    out = csv.writer(f)
    out.writerow('case frame travel_m lens_mm left_px right_px top_px bottom_px'.split())
    for n, cam in cams.items():
        for k in range(96):
            S.frame_set(k)

            def project(x, y, z):
                a = world_to_camera_view(S, cam, V((x, y, z)))
                return (1920 * a.x, 1080 * (1 - a.y))

            out.writerow(
                [
                    n,
                    k,
                    cam.location.y,
                    cam.data.lens,
                    project(-0.6, 4, 0.88)[0],
                    project(0.6, 4, 0.88)[0],
                    project(13.55, 42, 7.5)[1],
                    project(13.55, 42, 0.50)[1],
                ]
            )
collection('02 · Sky')
light('Late afternoon', 'SUN', (-9, -5, 9), I, 5.7, 'FFE8BC', 7)
ink = mat('1B3440', 0.37, 0.24)
teal = mat('194E51', 0.41, 0.19)
copper = mat('C99041', 0.37, 0.53)
cream = mat('FFECD0')
red = mat('DC4424')
teak = mat('8F5437', grain=0.15)


def sky(o):
    o.visible_shadow = False


sky(box('Sky', (0, 198, 50), (460, 1, 140), mat('A8D3DE', glow=0.8, grain=-1)))
for x, y, z, d in [
    (-59, 150, 27, 13),
    (77, 160, 40, 15),
    (34, 154, 18, 12),
    (-96, 152, 15, 17),
    (100, 142, 9, 18),
    (-22, 150, 13, 8),
    (0, 160, 43, 6),
]:
    for j in range(5):
        a = r(-1, 1)
        sky(
            pill(
                'Cloud',
                (x + d * 1.3 * a, y - j * 0.22, z + d * r(-0.11, 0.14)),
                (d * r(0.67, 1.32), 3, d * r(0.045, 0.19)),
                mat('FFF2DC', glow=0.79),
                v=22,
            )
        )
for i, (dist, h, col) in enumerate([(115, 11, 'A6BFC1'), (85, 6, '839DA3'), (65, 3.5, '5B8186')]):
    vs, fs = [], []
    for j in range(77):
        x = (-1 + j / 38) * dist
        z = (
            h
            * (
                0.7
                + 0.28 * sin(0.15 * x + 0.66 * i)
                + 0.16 * sin(0.37 * x + i * 2)
                + 0.07 * sin(1.1 * x)
                + 0.11 * r(-1, 1)
            )
            - 0.5
        )
        vs.extend([(x, dist, -6), (x, dist, z)])
        if j:
            fs.append((2 * j - 2, 2 * j, 2 * j + 1, 2 * j - 1))
    sky(geo('Layered hills', vs, fs, m=mat(col, glow=0.44)))
collection('03 · Quay')
box('Sea', (0, 48, -1.24), (238, 163, 0.2), mat('4A95A0', 0.38, 0.06))
for j, (col, count) in enumerate([('9BD1CD', 172), ('76B3B3', 218), ('3A7C86', 199), ('FFF1D3', 61)]):
    vs, fs = [], []
    for i in range(count):
        y = r(6.5, 55)
        x, sz = r(-0.84, 0.84) * y, r(0.09, 1.27)
        pt = len(vs)
        for k in range(10):
            a = k * TAU / 10
            vs.append((x + sz * cos(a), y + sz * 0.087 * sin(a), -1.134 + 0.0017 * j))
        fs.append(tuple(range(pt, pt + 10)))
    geo('Ripples', vs, fs, m=col)
for x, y in [(-4.1, 9.8), (4.7, 10.9), (-7.6, 14), (7.8, 13.6), (9.4, 18.0), (6.7, 20)]:
    for i in range(3):
        u, v, h = x + 0.24 * i, y - 0.09 * i, 1.74 + 0.16 * sin(i)
        cyl('Mooring', (u, v, h / 2 - 1.5), 0.11, h, teak, 0.012, v=18)
        cyl('Cap', (u, v, h - 1.5), 0.118, 0.15, cream, 0.014, v=20)
        cyl('Band', (u, v, h - 1.69), 0.119, 0.045, ink, 0.005, v=20)
    for h in (-0.24, -0.16, -0.08):
        ring('Binding', (x + 0.2, y - 0.09, h), 0.345, 0.032, 'CC9E65', I, div=28, sub=6)
for i in range(26):
    box(
        'Pier',
        (0, 4.96 - 0.258 * i, -0.12),
        (8, 0.25, 0.21),
        ['A4623D', 'B8794B', 'A36944', '98573B'][i % 4],
        0.012,
    )
for x in [-2.55, 2.55]:
    cyl('Post', (x, 4.68, 0.03), 0.155, 2.85, teak, 0.01)
    cyl('Cap', (x, 4.68, 1.487), 0.162, 0.1, teal, 0.02)
    for k in range(3):
        ring('Rope', (x, 4.68, 1.21 + 0.045 * k), 0.163, 0.023, 'CB9E64', I, div=28, sub=8)
    path('Braid', [(x, 4.68, 1.23), (x * 0.48, 4.42, 0.84), (0, 4.4, 1.23)], 0.030, 'C7975A')
collection('04 · The 1200 mm baseline')
for x in (-0.425, 0.425):
    box('Bracket', (x, 4.21, 0.95), (0.083, 0.13, 1.94), teal, 0.012)
    box('Foot', (x, 4.21, 0.06), (0.19, 0.31, 0.1), ink, 0.009)
box('Back rail', (0, 4.17, 0.865), (1.32, 0.12, 0.1), teal, 0.018)
box('Ledge', (0, 4.065, 0.88), (1.405, 0.084, 0.156), ink, 0.019)
box('Gauge', (0, 4.02, 0.88), (1.366, 0.012, 0.13), cream, 0.006)
box('Rule', (0, 4.011, 0.88), (1.2, 0.003, 0.005), ink)
for j in range(1, 12):
    if abs(j - 6) > 1:
        box('100 mm', ((j - 6) * 0.10, 4.008, 0.88), (0.005, 0.004, 0.024), ink)
for x in (-0.60, 0.60):
    box('Gauge frame', (x, 4.011, 0.88), (0.125, 0.008, 0.124), cream)
    box('Sight tab', (x, 4.006, 0.88), (0.096, 0.005, 0.105), '10191A')
    # The light face is at y = 4.001 - 0.002 / 2 = 4.000 metres.
    box('Plane reference', (x, 4.001, 0.88), (0.016, 0.002, 0.105), 'FFFDDE')
box('Inscription', (0, 4.003, 0.88), (0.38, 0.008, 0.111), ink, 0.004)
label('1.20 m', (0, 3.997, 0.878), 0.080, cream)
ring('Orange lifesaver', (0, 4.065, 1.64), 0.445, 0.137, mat('F24917', 0.52), div=160, sub=48)
for j in range(4):
    a = P / 4 + j * P / 2
    ring('Canvas', (0, 4.065, 1.64), 0.445, 0.139, cream, start=a - 0.215, span=0.43, div=20, sub=48)
    for s in (-1, 1):
        ring(
            'Stitch',
            (0, 4.065, 1.64),
            0.445,
            0.14,
            'E9C99C',
            start=a + s * 0.2 - 0.006,
            span=0.012,
            div=4,
            sub=48,
        )
    pts = []
    for k in range(5):
        t, rd = a + P * k / 8, 0.58 + 0.081 * sin(P * k / 4)
        pts.append((rd * cos(t), 4.083, 1.64 + rd * sin(t)))
    path('Grab rope', pts, 0.014, 'F1C485')
    pill('Ferrule', (0.584 * cos(a), 4.084, 1.64 + 0.584 * sin(a)), 0.032, cream, v=16)

collection('05 · Point Lumen')
a = empty('Beacon', (13.55, 42, 0.50))
cyl('Apron', (0, 0, -1.14), 4.4, 2.2, '595D5D', 0.16, par=a, top=3.5)
cyl('Sea wall', (0, 0, -0.21), 3.84, 0.35, 'B2A487', 0.045, par=a)
cyl('Battery', (0, 0, -0.04), 2.0, 0.08, ink, 0.016, par=a)
for i in range(3):
    cyl(
        'Tower',
        (0, 0, i * 1.68 + 0.84),
        1.28 - 0.145 * i,
        1.68,
        cream if i != 1 else red,
        0.015,
        par=a,
        v=44,
        top=1.28 - 0.145 * (i + 1),
    )
for h, rd, t, m in [
    (0.15, 1.43, 0.3, ink),
    (5.07, 1.19, 0.18, teal),
    (5.24, 1.48, 0.14, ink),
    (5.44, 0.79, 0.29, cream),
    (5.98, 0.69, 0.84, mat('FFE7AE', glow=0.92)),
    (6.41, 0.9, 0.1, ink),
]:
    cyl('Gallery', (0, 0, h), rd, t, m, 0.024, par=a)
for i in range(12):
    x, y = cos(i * TAU / 12), sin(i * TAU / 12)
    line('Railing', (1.37 * x, 1.37 * y, 5.25), (1.37 * x, 1.37 * y, 5.89), 0.029, ink, par=a, v=8)
    if i % 2 == 0:
        line('Mullion', (0.705 * x, 0.705 * y, 5.52), (0.705 * x, 0.705 * y, 6.40), 0.046, ink, par=a, v=8)
for z in [5.54, 5.89]:
    ring('Rail', (0, 0, z), 1.37, 0.034, ink, I, a, div=36, sub=8)
cyl('Roof', (0, 0, 6.68), 1.09, 0.56, red, 0.02, par=a, v=26, top=0.075)
pill('Tip', (0, 0, 6.93), 0.07, copper, par=a)
for z in [1.14, 4.1]:
    box('Window', (-0.28, -(1.25 - z * 0.082), z), (0.29, 0.2, 0.59), teal, 0.058, par=a)
    box('Sill', (-0.28, -(1.25 - z * 0.082), z - 0.275), (0.49, 0.35, 0.075), ink, 0.02, par=a)
for i in range(45):
    t, rd = r(0, TAU), r(3.7, 6.8)
    pill(
        'Granite',
        (cos(t) * rd, sin(t) * rd, -1.65),
        (r(0.56, 1.67), r(0.62, 1.67), r(0.34, 1.16)),
        ['35454B', '69706A', '847B6D'][i % 3],
        (r(-0.35, 0.45), r(-0.39, 0.39), t),
        a,
        10,
        6,
    )
for j in range(4):
    x, y = -1.9 - j * 1.3, 1.8 - j * 0.2
    for k in range(3):
        pill(
            'Pine',
            (x - k * 0.05, y, 0.2 + k * 0.23),
            (0.63 - 0.086 * k, 0.65 - 0.08 * k, 0.55 - 0.065 * k),
            ['36564D', '516646'][j % 2],
            par=a,
            v=13,
        )
    cyl('Trunk', (x, y, -0.29), 0.16, 1.4, teak, par=a)
collection('06 · Island ferry')
boat = empty('Kittiwake', (-6.7, 19.8, -1.14), (0, 0, 0.075))


def hull(n, p1, p2, z1, z2, m):
    vs = [(x, y, z) for z, h in [(z1, p1), (z2, p2)] for x, y in h]
    count = len(p1)
    fs = [(i, (i + 1) % count, (i + 1) % count + count, i + count) for i in range(count)]
    fs.extend([tuple(reversed(range(count))), tuple(range(count, count * 2))])
    bevel(geo(n, vs, fs, m=m, par=boat), 0.026)


h1 = [(-3, -0.8), (1.8, -0.8), (2.5, -0.42), (2.8, 0), (2.5, 0.42), (1.8, 0.8), (-3, 0.8)]
h2 = [(-3.32, -1.01), (2, -1.01), (3.01, -0.67), (3.73, 0), (3.01, 0.67), (2, 1.01), (-3.32, 1.01)]
hull('Keel', h1, h2, -0.14, 0.76, teal)
hull('Vermilion', h2, h2, 0.73, 0.86, red)
hull('Bulwark', h2, h2, 0.86, 1.29, cream)
hull('Capping', h2, h2, 1.26, 1.37, ink)
box('Salon', (-0.55, 0, 1.73), (4.34, 1.70, 0.92), cream, 0.07, par=boat)
for j in range(9):
    box('Windows', (-2.42 + 0.47 * j, 0, 1.77), (0.335, 1.73, 0.52), ink, 0.047, par=boat)
box('Top deck', (-0.48, 0, 2.18), (4.84, 1.98, 0.13), red, 0.055, par=boat)
box('Bridge', (0.88, 0, 2.59), (1.68, 1.67, 0.785), cream, 0.043, par=boat)
for j in range(3):
    box('Bridge lights', (0.36 + 0.517 * j, 0, 2.67), (0.429, 1.705, 0.4), teal, 0.033, par=boat)
box('Windshield', (1.734, 0, 2.675), (0.06, 1.45, 0.43), teal, 0.02, (0, -0.15, 0), boat)
box('Roof', (0.88, 0, 3.01), (1.96, 1.96, 0.098), cream, 0.03, par=boat)
for j in range(4):
    ring('Fender', (-2.66 + 1.23 * j, -1.064, 1.01), 0.184, 0.048, ink, par=boat, div=26, sub=8)
cyl('Stack', (-0.82, 0, 2.64), 0.359, 1.05, red, 0.025, (0, -0.12, 0), boat)
cyl('Funnel', (-0.88, 0, 3.12), 0.373, 0.27, ink, 0.022, (0, -0.12, 0), boat)
line('Mast', (-2.03, 0.12, 2), (-2.03, 0.12, 4.16), 0.032, cream, par=boat)
line('Mast', (0.61, 0.02, 3.02), (0.61, 0.02, 3.9), 0.023, teal, par=boat)
path('Stay', [(-2.0, 0.12, 4.09), (-0.9, 0.084, 3.78), (0.61, 0.02, 3.87)], 0.011, ink, boat)
geo(
    'Signal flag',
    [(-2.03, 0.13, 4.04), (-2.82, 0.13, 3.8), (-2.03, 0.13, 3.65)],
    [(0, 1, 2)],
    m='FFAC22',
    par=boat,
)
for x, z, t in [(-7, 6, 0.1), (-9, 5.5, -0.26), (-5, 5.3, 0.29), (13.3, 5.8, -0.13), (12.2, 5.42, 0.12)]:
    g = empty('Gull', (x, 32, z), (0, t, 0))
    path(
        'Wing',
        [(-0.48, 0, 0.08), (-0.19, 0, 0.17), (0, 0, 0), (0.23, 0, 0.12), (0.43, 0, 0.03)],
        0.023,
        ink,
        g,
    )
for x, y, co in [(-8.6, 14.4, red), (5.6, 15.4, 'FBB023'), (8.0, 22.35, red), (4.0, 20.1, 'FBB023')]:
    cyl('Buoy', (x, y, -0.91), 0.27, 0.5, co, 0.04, v=20, top=0.19)
    cyl('Band', (x, y, -0.85), 0.241, 0.083, cream, 0.01, v=20, top=0.227)
    ring('Eye', (x, y, -0.61), 0.063, 0.019, ink, div=16, sub=6)
sail = empty('Cutter', (-0.29, 33, -1.14), (0, 0, -0.05))
line('Mast', (0.21, 0, 0.21), (0.21, 0, 5.04), 0.035, ink, par=sail)
line('Boom', (0.21, 0, 0.96), (-1.93, 0, 1.18), 0.031, teak, par=sail)
geo(
    'Mainsail',
    [(0.13, 0, 4.79), (-2.07, 0.01, 1.28), (0.13, 0, 1.06), (-0.66, -0.23, 1.95)],
    [(0, 1, 3), (1, 2, 3), (2, 0, 3)],
    m='FFF7DE',
    par=sail,
)
geo('Jib', [(0.33, 0, 4.24), (0.44, 0, 1.04), (1.89, 0, 0.85)], [(0, 1, 2)], m='ED672E', par=sail)
geo(
    'Pennant', [(0.18, 0.04, 5.02), (-0.84, 0.03, 4.9), (0.18, 0.04, 4.76)], [(0, 1, 2)], m='E13712', par=sail
)
box('Coaming', (-0.21, 0, 0.52), (1.06, 0.42, 0.41), cream, 0.04, par=sail)
pill('Hull', (0.04, 0, 0.21), (2.25, 0.56, 0.34), teal, par=sail)
box('Rail', (0.04, 0, 0.47), (4.08, 0.41, 0.08), cream, 0.02, par=sail)
line('Fore', (2.16, 0, 0.41), (0.21, 0, 4.49), 0.011, ink, par=sail)
finish(
    '01_Harbour',
    """CN-021 · Four cameras in 01 · Lens and track.
The two light vertical strips are 1.20 m apart on the Y=4 m plane.
The ring has thickness. Measure the stripes rather than its rope.
F000..F095. Travel L*(3t^2-2t^3) with t=k/95. The 7 m beacon axis is at Y=42 m.
The world stays static. No crop, motion blur, stabilization or focus effects.""",
    cams,
)
