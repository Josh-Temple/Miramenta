"""Ticket window 07. Two keyed wooden puppets share a single physical letter."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from common import *

S.name = 'CN-004 · Ticket window'
S.frame_end = 75
collection('01 · Camera plots')
cams = {
    'C1': camera('C1 · Passenger', (0.58, -1.92, 1.47), (-0.388, 0, 1.544), 55),
    'C2': camera('C2 · Clerk', (-0.58, -1.92, 1.47), (0.388, 0, 1.544), 55),
    'C3': camera('C3 · Clerk · reverse', (-0.58, 1.92, 1.47), (0.388, 0, 1.544), 55),
    'W': camera('W · Wide · reverse', (-0.68, 3.48, 1.48), (0.024, 0, 1.202), 40),
    'V': camera('V · Hand-off · wide', (0, -3.48, 1.44), (0, 0, 1.256), 42),
    'D': camera('D · Hand-off · insert', (0.082, -1.70, 1.295), (0, 0, 1.122), 60),
}
for k, t in [
    (0, 'CN-004 · F000'),
    (23, 'CN-004 · F023'),
    (24, 'CN-011 · F000'),
    (46, 'F022 · Repeat'),
    (48, 'F024 · Both'),
    (50, 'F026 · Omit'),
    (71, 'F047 · Last'),
    (75, 'F051 · Handle'),
]:
    mark(k, t)
gold = mat('E1A650', 0.34, 0.52)
leather = mat('703725', 0.43)
iron = mat('242E31', 0.35, 0.31)
blue = mat('1E425F')
lapis = mat('295A79')
tan = mat('DB8222')
cork = mat('E3A338')
hair = mat('39282A', 0.61)
linen = mat('FFF4DC')
rust = mat('D33F20')
sage = mat('317869')
forest = mat('144B4A')
pine = mat('BB7043', grain=0.17)
oak = mat('844D32', grain=0.13)
black = mat('151E26', 0.37)
faces = [mat('CE8653'), mat('E8AA79')]
collection('02 · Left and right')
heads, eyes, arms = {}, {}, {}


def actor(i):
    guest = i == 0
    name = 'Passenger' if guest else 'Clerk'
    main = tan if guest else blue
    second = cork if guest else lapis
    skin = faces[i]
    base = empty(name, (-0.605 if guest else 0.605, 0, 0), (0, 0, 0 if guest else P))
    base['World facing'] = '+X' if guest else '-X'
    for s in (-1, 1):
        cyl('Trousers', (-0.02, s * 0.117, 0.408), 0.087, 0.68, iron, 0.024, par=base, v=28, top=0.102)
        pill('Derby', (0.034, s * 0.117, 0.066), (0.167, 0.097, 0.084), leather, par=base)
        cyl('Ankle', (-0.013, s * 0.117, 0.149), 0.088, 0.058, leather, 0.012, par=base)
    torso = cyl('Coat', (-0.01, 0, 1.00), 0.191, 0.678, main, 0.041, par=base, v=44, top=0.216)
    torso.scale.x = 0.76
    pill('Shoulders', (-0.001, 0, 1.265), (0.16, 0.227, 0.13), main, par=base)
    waist = cyl('Belt', (-0.01, 0, 0.918), 0.203, 0.057, leather if guest else lapis, 0.012, par=base, v=40)
    waist.scale.x = 0.766
    box('Buckle', (0.152, 0, 0.918), (0.018, 0.059, 0.046), gold, 0.007, par=base)
    for z in [1.03, 1.118, 1.206]:
        cyl('Button', (0.15, -0.014, z), 0.014, 0.016, gold, 0.003, Ry, base, 16)
    for s in (-1, 1):
        rod('Lapel', (0.156, s * 0.014, 1.12), (0.108, s * 0.145, 1.318), 0.044, 0.023, second, 0.009, base)
    cyl('Neck', (0, 0, 1.388), 0.093, 0.17, skin, 0.016, par=base)
    if guest:
        ring('Scarf', (0, 0, 1.353), 0.136, 0.044, '81342C', I, base)
        ring('Fold', (0, 0, 1.38), 0.13, 0.034, 'AD4634', I, base)
        box(
            'Scarf end',
            (0.177, 0.035, 1.232),
            (0.046, 0.102, 0.258),
            '983B31',
            0.018,
            (0.2, -0.1, -0.18),
            base,
        )
        for j in range(3):
            box(
                'Hem',
                (0.205, 0.056, 1.13 + j * 0.016),
                (0.009, 0.094, 0.006),
                'EC9852',
                0.002,
                (0, 0, -0.13),
                base,
            )
        path(
            'Bag strap',
            [(-0.093, 0.155, 1.298), (-0.16, 0.148, 1.15), (-0.181, 0.082, 0.98), (-0.05, -0.215, 0.797)],
            0.024,
            leather,
            base,
        )
        box('Bag', (-0.135, -0.225, 0.731), (0.237, 0.101, 0.258), leather, 0.031, par=base)
    else:
        cyl('Collar', (0, 0, 1.36), 0.133, 0.064, lapis, 0.014, par=base)
        ring('Piping', (0, 0, 1.377), 0.133, 0.008, gold, I, base)
        box('ID', (0.133, 0.085, 1.229), (0.019, 0.064, 0.038), gold, 0.005, (0, 0, 0.26), base)
        box('Collar tag', (0.125, 0, 1.35), (0.043, 0.066, 0.073), rust, 0.012, par=base)
    head = heads[i] = empty(name + ' · look', (0, 0, 1.566), par=base)
    carved = pill('Carved head', (0, 0, 0.013), (0.202, 0.184, 0.222), skin, par=head, v=64, u=48)

    def shift(x, z):
        return 0.021 * exp(-(((z + 0.102) / 0.079) ** 2)) * (max(x, 0) / 0.18) ** 2

    for vert in carved.data.vertices:
        vert.co.x += shift(vert.co.x, vert.co.z + 0.013)
    carved.data.update()
    pill('Nose', (0.204, 0, -0.014), (0.053, 0.041, 0.042), skin, par=head, v=35)
    eye = eyes[i] = empty(name + ' · blink', (0.152, 0, 0.026), par=head)
    for s in (-1, 1):
        pill('Ear', (-0.047, s * 0.179, -0.012), (0.042, 0.036, 0.053), skin, par=head, v=26)
        pill('Ear centre', (-0.045, s * 0.207, -0.01), (0.021, 0.009, 0.026), 'AC583B', par=head, v=18)
        if not guest:
            pill('Stud', (-0.025, s * 0.207, -0.042), 0.013, gold, par=head, v=16)
        pill('Eye', (0.003, s * 0.111, 0), (0.024, 0.026, 0.032), linen, par=eye, v=24)
        pill('Pupil', (0.019, s * 0.118, 0), (0.014, 0.016, 0.024), black, par=eye, v=24)
        pill('Glint', (0.029, s * 0.128, 0.0075), 0.0044, linen, par=eye, v=12)
        path(
            'Eyebrow',
            [(0.165, s * 0.084, 0.077), (0.145, s * 0.118, 0.085), (0.118, s * 0.143, 0.074)],
            0.0079,
            hair,
            head,
        )
    lip = []
    for j in range(-4, 5):
        y = 0.012 * j
        z = -0.084 + 0.005 * (j / 4) ** 2
        x = 0.202 * sqrt(1 - (y / 0.184) ** 2 - ((z - 0.013) / 0.222) ** 2)
        lip.append((x + shift(x, z) + 0.001, y, z))
    path('Mouth', lip, 0.0045, '602D25', head)
    pill('Hair', (-0.093, 0, 0.068), (0.157, 0.203, 0.216), hair, par=head, v=40)
    pill('Hair cap', (-0.012, 0, 0.169), (0.205, 0.191, 0.121), hair, par=head, v=40)
    for s in (-1, 1):
        pill('Sideburn', (-0.025, s * 0.161, 0.098), (0.078, 0.033, 0.104), hair, (0, 0.27, 0), head, v=26)
    if guest:
        for j in range(5):
            y = (j - 2) * 0.062
            pill(
                'Curl',
                (0.128 - y * y * 1.7, y, 0.18 - 0.27 * y),
                (0.101, 0.073, 0.083),
                hair,
                (0.32, 0.21, 0.25),
                head,
                v=30,
            )
        pill('Quiff', (0.081, -0.101, 0.216), (0.134, 0.089, 0.108), hair, (0, -0.19, -0.03), head)
    else:
        pill('Knot', (-0.215, 0, 0.044), (0.115, 0.123, 0.123), hair, par=head, v=32)
        ring('Hair tie', (-0.2, 0, 0.045), 0.098, 0.012, rust, Ry, head)
        cyl('Cap band', (0, 0, 0.195), 0.219, 0.092, blue, 0.011, par=head, v=44)
        cyl('Hat', (0, 0, 0.249), 0.22, 0.112, lapis, 0.022, par=head, v=48, top=0.269)
        pill('Crown', (0, 0, 0.295), (0.25, 0.25, 0.032), blue, par=head, v=40)
        cyl('Ribbon', (0, 0, 0.19), 0.222, 0.019, gold, 0.005, par=head, v=48)
        pill('Visor', (0.12, 0, 0.143), (0.181, 0.181, 0.023), iron, (0, 0.095, 0), head, v=40)
        cyl('Cockade', (0.236, 0, 0.234), 0.043, 0.039, gold, 0.007, Ry, head, v=24)
        cyl('Pin', (0.256, 0, 0.234), 0.022, 0.012, rust, 0.002, Ry, head, v=24)
    line('Resting sleeve', (0, 0.185, 1.285), (-0.045, 0.236, 1.044), 0.092, main, 0.016, base, 28, 0.084)
    pill('Elbow', (-0.045, 0.236, 1.04), 0.083, main, par=base)
    line('Lower sleeve', (-0.045, 0.236, 1.046), (0.096, 0.24, 0.837), 0.082, main, 0.011, base, 28, 0.067)
    pill('Resting hand', (0.108, 0.24, 0.806), (0.067, 0.06, 0.084), skin, par=base)
    root = V((0, -0.194, 1.263))
    pill('Shoulder', root, 0.096, main, par=base)
    upper = empty(name + ' · upper arm', root, par=base)
    lower = empty(name + ' · forearm', par=base)
    hand = empty(name + ' · right hand', par=base)
    arms[i] = (root, upper, lower, hand)
    cyl('Upper sleeve', (0, 0, 0.15), 0.095, 0.30, main, 0.01, par=upper, v=32, top=0.078)
    pill('Elbow', (0, 0, 0.295), 0.079, main, par=upper)
    cyl('Sleeve', (0, 0, 0.136), 0.081, 0.262, main, 0.011, par=lower, v=36, top=0.063)
    cyl('Cuff', (0, 0, 0.248), 0.069, 0.048, second, 0.007, par=lower)
    if not guest:
        for z in [0.228, 0.244]:
            cyl('Braid', (0, 0, z), 0.071, 0.008, gold, 0.002, par=lower)
    else:
        cyl('Strap', (0, 0, 0.274), 0.064, 0.025, leather, 0.004, par=lower)
        pill('Watch', (0, -0.063, 0.274), (0.03, 0.013, 0.033), gold, par=lower)
    pill('Palm', (0.030, -0.002, 0.002), (0.062, 0.041, 0.052), skin, par=hand, v=32)
    for j in range(4):
        pill(
            'Finger',
            (0.098, 0.001, -0.031 + j * 0.019),
            (0.045, 0.021, 0.011),
            skin,
            (0, 0, 0.19),
            hand,
            v=20,
        )
    pill('Thumb', (0.092, -0.060, 0.019), (0.045, 0.022, 0.026), skin, (0, 0.23, 0.075), hand, v=22)


actor(0)
actor(1)

collection('03 · A letter for the quay')
note = empty('Sealed · one red envelope')
box('Red envelope', I, (0.314, 0.016, 0.162), rust, 0.006, par=note)
geo(
    'Flap',
    [(-0.155, -0.0086, 0.08), (0.155, -0.0086, 0.08), (0, -0.009, -0.014)],
    [(0, 1, 2)],
    m='BC2B20',
    par=note,
)
for s in (-1, 1):
    line('Seam', (0.151 * s, -0.009, 0.078), (0, -0.01, -0.016), 0.0016, '882A18', par=note)
    line('Seam', (0.15 * s, -0.009, -0.078), (0.055 * s, -0.009, 0.014), 0.0012, 'A43213', par=note)
cyl('Seal', (0, -0.011, -0.011), 0.019, 0.003, gold, 0.0007, Rx, note, v=28)
box('Label', (0, 0.0088, 0), (0.12, 0.001, 0.057), linen, 0.0003, par=note)
label('M  ·  27', (0, 0.0098, 0.001), 0.025, iron, (P / 2, 0, P), note, depth=0.00005)


def ease(x):
    t = min(1, max(0, x))
    return t * t * (3 - 2 * t)


def solve(i, k, wrist):
    # Two-link arm. The elbow is the intersection of two spheres in the pole plane.
    root, upper, lower, hand = arms[i]
    d = wrist - root
    dist = d.length
    assert 0.018 < dist < 0.296 + 0.28
    d.normalize()
    a = (0.296**2 - 0.28**2 + dist**2) / (2 * dist)
    pole = V((-0.26, -0.72, -1.0))
    perp = (pole - d * pole.dot(d)).normalized()
    elbow = root + d * a + perp * sqrt(0.296**2 - a * a)
    assert elbow.z > 0.855
    upper.rotation_euler = (elbow - root).to_track_quat('Z', 'Y').to_euler()
    upper.keyframe_insert(data_path='rotation_euler', frame=k)
    lower.location = elbow
    lower.keyframe_insert(data_path='location', frame=k)
    lower.rotation_euler = (wrist - elbow).to_track_quat('Z', 'Y').to_euler()
    lower.keyframe_insert(data_path='rotation_euler', frame=k)
    hand.location = wrist
    hand.keyframe_insert(data_path='location', frame=k)


for k in range(76):
    frame = k - 24
    t = ease((frame - 5) / 38)
    x, z = 0.202 * (1 - 2 * t), 1.046 + 0.123 * sin(P * t)
    note.location = (x, 0, z)
    note.keyframe_insert(data_path='location', frame=k)
    for i in range(2):
        s = 1 - 2 * i
        touch = ease((frame - 8) / 15) if i == 0 else 1 - ease((frame - 25) / 15)
        grip = V((0.605 + s * x - 0.161 - 0.086, 0.027, z))
        hold = V((0.166, -0.23, 1.056))
        wrist = hold.lerp(grip, touch)
        # Align the fingers before reaching past the edge of the envelope.
        wrist.y = hold.y + (grip.y - hold.y) * ease(touch / 0.56)
        solve(i, k, wrist)
        look = ease((frame - 4 - i * 3) / 16) * (1 - ease((frame - 33) / 12))
        heads[i].rotation_euler = (
            0,
            0.033 + 0.27 * look + 0.017 * sin(TAU * k / 24),
            0.019 * sin(TAU * (k + i * 4) / 24),
        )
        heads[i].keyframe_insert(data_path='rotation_euler', frame=k)
        wink = min(1, abs(k - (9 + 6 * i)) * 0.58, abs(k - (59 + 4 * i)) * 0.56)
        eyes[i].scale.z = 0.125 + 0.875 * wink
        eyes[i].keyframe_insert(data_path='scale', frame=k)
for o in S.objects:
    linear(o)

collection('04 · Oak counter')
box('Floor', (0, 0, -0.042), (13, 9, 0.084), 'AD8660')
box('Counter', (0, 0.17, 0.413), (0.474, 1.42, 0.826), oak, 0.018)
for s in (-1, 1):
    box('Panel', (0, 0.17 + s * 0.707, 0.425), (0.41, 0.028, 0.68), pine, 0.016)
    box('Beading', (0, 0.17 + s * 0.715, 0.425), (0.34, 0.035, 0.612), oak, 0.012)
    box('Plinth', (0, 0.17 + s * 0.706, 0.095), (0.46, 0.045, 0.155), forest, 0.013)
box('Brass rim', (0, 0.17, 0.826), (0.597, 1.535, 0.026), gold, 0.01)
box('Writing table', (0, 0.17, 0.867), (0.604, 1.548, 0.069), pine, 0.014)
box('Blotter', (0, 0.041, 0.907), (0.389, 0.619, 0.011), forest, 0.005)
box('Stand', (0.055, 0.613, 0.928), (0.303, 0.139, 0.032), gold, 0.013)
box('No.07', (0.055, 0.613, 1.018), (0.247, 0.058, 0.163), forest, 0.018)
for s in (-1, 1):
    rr = Rx if s == -1 else (P / 2, 0, P)
    label('07', (0.055, 0.643 if s == 1 else 0.583, 1.027), 0.119, linen, rot=rr)
    label('PIER', (0.055, 0.643 if s == 1 else 0.583, 0.963), 0.032, 'F9B754', rot=rr)
cyl('Bell foot', (0.108, -0.436, 0.925), 0.096, 0.042, iron, 0.008)
pill('Bell', (0.108, -0.436, 0.969), (0.082, 0.082, 0.061), gold)
cyl('Plunger', (0.108, -0.436, 1.032), 0.024, 0.023, iron, 0.004)
for j in range(3):
    box(
        'Tickets',
        (-0.127, -0.409, 0.906 + j * 0.009),
        (0.127, 0.075, 0.008),
        linen,
        0.002,
        (0, 0, 0.09 * j - 0.12),
    )
collection('05 · Arcade')


def wall(side):
    stage = empty('Water' if side == 1 else 'Inland', (0, 3.77 * side, 0), (0, 0, 0 if side == 1 else P))
    box('Sill', (0, 0, 0.551), (13, 0.2, 1.102), forest, 0.02, par=stage)
    box('Cornice', (0, -0.082, 1.059), (13, 0.18, 0.065), pine, 0.01, par=stage)
    for j in range(-14, 15):
        box('Reed', (j * 0.40, -0.106, 0.62), (0.039, 0.029, 0.8), sage, 0.007, par=stage)
    for j in range(-4, 5):
        x = 1.31 * j + 0.013
        box('Upright', (x, 0, 1.86), (0.112, 0.25, 3.31), forest, 0.021, par=stage)
        box('Flute', (x, -0.13, 1.94), (0.024, 0.018, 1.6), gold, 0.004, par=stage)
        for z in [1.25, 2.576]:
            box('Capital', (x, 0, z), (0.161, 0.27, 0.088), sage, 0.008, par=stage)
    for z in [1.286, 2.60, 2.89]:
        box('Transom', (0, 0.042, z), (13, 0.102, 0.06), forest, 0.01, par=stage)
    box('Frieze', (0, 0.05, 3.006), (13, 0.25, 0.33), pine, 0.02, par=stage)
    if side == 1:
        box('Sky', (0, 3.4, 2.24), (20, 0.06, 3.65), mat('CCE4E7', glow=0.77), par=stage)
        box('Sea', (0, 3.29, 1.185), (20, 0.06, 0.618), mat('71AEB1', glow=0.49), par=stage)
        for j in range(6):
            pill(
                'Pines',
                (-5.22 + j * 2.2, 3.233, 1.56),
                (1.55, 0.09, r(0.125, 0.313)),
                mat('678F8F', glow=0.37),
                par=stage,
                v=20,
            )
        box('Beacon', (-1.433, 2.68, 1.607), (0.49, 0.39, 1.346), linen, 0.033, par=stage)
        for z in [1.46, 1.89, 2.22]:
            box('Bands', (-1.433, 2.64, z), (0.53, 0.46, 0.145), rust, 0.015, par=stage)
        cyl('Roof', (-1.433, 2.69, 2.425), 0.51, 0.306, iron, 0.009, par=stage, v=8, top=0.107)
        x = 1.385
        line('Mast', (x, 2.82, 0.82), (x, 2.82, 2.68), 0.028, iron, par=stage)
        geo(
            'Sail',
            [(x + 0.04, 2.84, 2.48), (x + 0.07, 2.84, 1.18), (x + 0.81, 2.84, 1.38)],
            [(0, 1, 2)],
            m=linen,
            par=stage,
        )
        geo(
            'Flag',
            [(x, 2.85, 2.64), (x - 0.45, 2.85, 2.53), (x, 2.85, 2.476)],
            [(0, 1, 2)],
            m=rust,
            par=stage,
        )
    else:
        box('Plaster', (0, 0.23, 2.0), (16, 0.12, 2.9), mat('D3AF7B', grain=0.11), par=stage)
        box('Board', (1.924, -0.134, 1.84), (1.133, 0.162, 1.145), pine, 0.026, par=stage)
        box('Departures', (1.924, -0.23, 1.84), (1.06, 0.039, 1.072), iron, 0.014, par=stage)
        label('DEPARTURES', (1.924, -0.252, 2.21), 0.088, linen, par=stage)
        for j, t in enumerate(
            ['15  05      PIER   3', '15  30      PIER   1', '15  45      PIER   7', '16  00      PIER   2']
        ):
            z = 2.03 - 0.173 * j
            label(t, (1.924, -0.252, z), 0.079, linen, par=stage)
            box('Rule', (1.924, -0.254, z - 0.089), (0.9, 0.003, 0.008), gold, par=stage)
        for j in [2, -3]:
            x = 1.31 * j + 0.65
            box('Frame', (x, -0.021, 1.793), (0.84, 0.138, 1.126), pine, 0.009, par=stage)
            box('Poster', (x, -0.103, 1.793), (0.761, 0.035, 1.044), linen, 0.005, par=stage)
            box('Ink', (x, -0.124, 1.851), (0.672, 0.011, 0.849), 'C6D9CC', par=stage)
            cyl('Sun', (x, -0.134, 2.026), 0.169, 0.006, 'C8512D', 0.0001, Rx, stage, 36)
            geo(
                'Mountain',
                [(x - 0.336, -0.14, 1.665), (x + 0.071, -0.14, 1.98), (x + 0.336, -0.14, 1.665)],
                [(0, 1, 2)],
                m=forest,
                par=stage,
            )
            box('Sea', (x, -0.148, 1.575), (0.677, 0.018, 0.257), '418D93', 0.003, par=stage)
            label('PORT · 27', (x, -0.14, 1.354), 0.067, forest, par=stage)
        x = -0.749
        cyl('Clock', (x, -0.173, 1.993), 0.325, 0.192, iron, 0.026, Rx, stage, v=60)
        cyl('Face', (x, -0.282, 1.993), 0.294, 0.031, linen, 0.007, Rx, stage, v=60)
        for j in range(12):
            a = j * P / 6
            box(
                'Hour',
                (x + 0.243 * sin(a), -0.305, 1.993 + 0.243 * cos(a)),
                (0.016, 0.011, 0.074),
                iron,
                0.003,
                (0, a, 0),
                stage,
            )
        line('Hand', (x, -0.32, 1.993), (x + 0.158, -0.32, 1.996), 0.016, iron, par=stage)
        line('Hand', (x, -0.32, 1.993), (x - 0.052, -0.32, 2.212), 0.011, iron, par=stage)
        cyl('Pin', (x, -0.332, 1.993), 0.03, 0.02, rust, 0.004, Rx, stage)


wall(-1)
wall(1)
for x in [-1.303, 1.303]:
    box('Column', (x, 0.35, 1.43), (0.134, 0.144, 2.91), forest, 0.015)
    box('Nosing', (x, 0.35, 1.48), (0.157, 0.166, 0.064), gold, 0.007)
    box('Base', (x, 0.35, 0.33), (0.209, 0.199, 0.65), pine, 0.014)
box('Canopy', (0, 0.35, 2.447), (2.78, 0.182, 0.131), forest, 0.016)
collection('06 · Windows and lamps')
light('Key', 'AREA', (-1.8, -2.58, 3.1), (0, 0, 1.16), 212, 'FFE3B7', 2.37)
light('Return', 'AREA', (1.27, 2.77, 2.25), (0, 0, 1.43), 138, 'C8EAFF', 1.847)
light('Rim', 'SUN', (3.2, 1.953, 5.6), (0, 0, 0.626), 2.1, 'FFE5BC', 14)
finish(
    '02_Counter',
    """CN-004 · C1 and C2 on one side, C3 and W on the other side. Use F000..F023.
CN-011 · Choose V or D for the hand-off, scene frames 24..75. Clip frame 24 = scene frame 48.
Both figures use their own right hand. The clerk gives a red envelope to the passenger.
The two sides of 07 are different pieces of type. No shot has been mirrored.""",
    cams,
)
