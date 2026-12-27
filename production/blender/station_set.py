"""The ticking clock and the approaching coastal railway. No texture files."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from common import *

S.name = 'CN-015 · A change of place'
S.frame_end = 143
collection('01 · Camera positions')
cams = {
    'Room': camera('Room · F000–F095', (0, 0, 1.475), (0, 3.46, 1.383), 35),
    'Platform': camera('Platform · F048–F143', (40.9, -0.51, 1.405), (38.14, 7.08, 1.51), 30),
}
for k, t in [
    (6, 'First tick'),
    (48, 'Platform IN · one second of pre-roll'),
    (60, 'J · sound'),
    (72, 'Cut picture · Sync'),
    (84, 'L · sound'),
    (95, 'Room · last handle'),
    (143, 'Last frame'),
]:
    mark(k, t)
linen, ink, forest = 'F7E8C6', '1B2A31', '145055'
iron = mat('2C4148', 0.51, 0.32)
gold = mat('E6A447', 0.4, 0.54)
rust = mat('B93E24', 0.56)
pine = mat('B46D3F', 0.69, grain=0.22)
oak = mat('8D482B', 0.66, grain=0.11)
collection('02 · Waiting room · window')
box('Floor', (0, 3, -0.051), (10, 5, 0.10), pine)
box('Lower wall', (0, 3.86, 0.645), (9, 0.14, 1.20), '194144', 0.016)
for i in range(-9, 10):
    box('Wainscot', (0.236 * i, 3.788, 0.636), (0.036, 0.045, 0.99), forest, 0.008)
box('Window ledge', (0, 3.79, 1.201), (9, 0.316, 0.072), pine, 0.017)
box('Plaster', (-1.222, 3.81, 1.94), (2.556, 0.09, 1.59), mat('C1A67F', grain=0.22), 0.019)
box('Casing', (-1.445, 3.753, 1.95), (0.13, 0.16, 1.62), pine, 0.012)
box('Gilt trim', (-1.445, 3.665, 1.95), (0.027, 0.014, 1.62), gold, 0.004)
for j in range(4):
    x = 0.088 + j * 1.176
    box('Window jamb', (x, 3.766, 1.99), (0.122, 0.21, 2), pine, 0.015)
    box('Flute', (x, 3.65, 1.99), (0.021, 0.014, 2), gold, 0.003)
    for z in [1.248, 2.412]:
        box('Trim', (x, 3.739, z), (0.158, 0.27, 0.082), oak, 0.007)
for z in [1.652, 2.313]:
    box('Muntin', (1.92, 3.814, z), (3.67, 0.094, 0.049), pine, 0.007)
    box('Trim', (1.92, 3.751, z), (3.67, 0.035, 0.016), oak, 0.003)
for x in [0.684, 1.86]:
    box('Mullion', (x, 3.804, 2.02), (0.045, 0.088, 1.63), pine, 0.006)
box('Sky', (3.29, 14.147, 2), (16, 0.071, 11), mat('BADADC', glow=0.8))
box('Blue bay', (3.29, 13.7, -0.13), (16, 0.071, 3.06), mat('639A9E', glow=0.56))
for j in range(-1, 5):
    pill('Headland', (j * 2.2, 12.6, 1.35), (2.39, 0.5, r(0.51, 1.44)), mat('80A6A1', glow=0.52))
for j in range(12):
    x = j * 0.54 + 0.43
    h = r(0.67, 1.335)
    box('House', (x, 8.65, h / 2 + 0.66), (0.488, 0.8, h), linen, 0.02)
    for s in [-1, 1]:
        box('Tiles', (x + s * 0.129, 8.62, h + 0.732), (0.35, 0.955, 0.065), rust, 0.014, (0, s * 0.652, 0))
        box('Window', (x + s * 0.101, 8.236, h + 0.394), (0.113, 0.044, 0.184), forest, 0.007)
    if j % 3 == 0:
        pill('Cypress', (x - 0.223, 7.81, 1.31), (0.119, 0.138, r(0.79, 0.957)), '487566')

collection('03 · Station bench · luggage')
for k in range(3):
    box('Seat', (0, 2.976 + 0.143 * k, 0.622), (3, 0.136, 0.052), pine, 0.012)
for k in range(5):
    box('Back rest', (0, 3.394 + 0.013 * k, 0.741 + 0.103 * k), (3, 0.055, 0.094), pine, 0.009)
for x in [-1.306, -0.49, 0.437, 1.306]:
    box('Cast iron', (x, 3.105, 0.562), (0.061, 0.497, 0.072), iron, 0.01)
    for y in [2.945, 3.32]:
        box('Foot', (x, y, 0.296), (0.072, 0.064, 0.59), iron, 0.012)
    rod('Upright', (x, 3.392, 0.556), (x, 3.511, 1.201), 0.057, 0.063, iron, 0.012)
    for k in range(5):
        cyl('Rivet', (x, 3.363 + 0.013 * k, 0.741 + 0.103 * k), 0.008, 0.011, gold, 0.001, Rx)
for x in [-1.357, 1.357]:
    path('Armrest', [(x, 2.967, 0.588), (x, 2.96, 0.798), (x, 3.118, 0.851), (x, 3.362, 0.862)], 0.021, iron)


def luggage(x, y, angle, scale, colour, strap, tag=False):
    p = empty('Portmanteau', (x, y, 0.648), (0, 0, angle))
    p.scale = (scale,) * 3
    box('Leather case', (0, 0, 0.245), (0.697, 0.228, 0.486), colour, 0.047, par=p)
    box('Lid piping', (0, -0.014, 0.245), (0.7, 0.028, 0.49), strap, 0.014, par=p)
    for s in [-1, 1]:
        off = 0.216 * s
        box('Strap', (off, 0, 0.245), (0.056, 0.237, 0.49), strap, 0.014, par=p)
        box('Buckle', (off, -0.122, 0.299), (0.064, 0.014, 0.071), gold, 0.005, par=p)
        box('Keep', (off, -0.13, 0.306), (0.043, 0.009, 0.038), strap, 0.004, par=p)
        box('Catch', (off, -0.016, 0.495), (0.066, 0.092, 0.017), gold, 0.006, par=p)
        box('Socket', (0.101 * s, 0, 0.49), (0.066, 0.065, 0.028), gold, 0.006, par=p)
        for z in [0.039, 0.447]:
            box('Reinforced corner', (0.306 * s, -0.092, z), (0.077, 0.051, 0.078), strap, 0.019, par=p)
            cyl('Rivet', (0.31 * s, -0.119, z), 0.007, 0.008, gold, 0.001, Rx, p)
    path(
        'Handle',
        [(-0.104, 0, 0.502), (-0.093, 0, 0.56), (0, 0, 0.567), (0.093, 0, 0.56), (0.104, 0, 0.502)],
        0.017,
        strap,
        p,
    )
    if tag:
        path(
            'Twine',
            [(0.074, 0, 0.563), (0.054, -0.078, 0.496), (0.055, -0.117, 0.435), (0.077, -0.13, 0.324)],
            0.003,
            linen,
            p,
        )
        t = empty('Baggage check', (0.096, -0.126, 0.248), (0, -0.24, 0), p)
        box('Ticket', I, (0.119, 0.011, 0.18), linen, 0.008, par=t)
        box('Band', (0, -0.008, -0.061), (0.119, 0.003, 0.019), rust, par=t)
        cyl('Eyelet', (0, -0.008, 0.069), 0.011, 0.006, gold, 0.001, Rx, t)
        label('07', (0, -0.009, -0.004), 0.08, forest, par=t)


luggage(1.117, 3.116, -0.373, 0.579, '266D70', '173E44')
luggage(0.489, 3.002, 0.094, 1.16, 'AD5A30', '5C3229', True)
box('Letter', (-0.113, 2.999, 0.656), (0.314, 0.162, 0.016), rust, 0.005, (0, 0, -0.204))
box('Stamp', (0.013, 3.01, 0.665), (0.034, 0.036, 0.003), linen, 0.001, (0, 0, -0.204))
collection('04 · Clock · one beat every 12 frames')
clock = empty('Dial', (-0.684, 3.59, 1.713))
for y, rd, d, m in [(0.096, 0.505, 0.154, oak), (-0.027, 0.473, 0.172, iron), (-0.104, 0.435, 0.028, linen)]:
    cyl('Case', (0, y, 0), rd, d, m, 0.011, Rx, clock, v=96)
ring('Brass bezel', (0, -0.115, 0), 0.446, 0.009, gold, par=clock)
for j in range(60):
    a = j * TAU / 60
    heavy = j % 5 == 0
    d = 0.394 if heavy else 0.405
    box(
        'Hour' if heavy else 'Minute',
        (d * sin(a), -0.127, d * cos(a)),
        (0.014 if heavy else 0.006, 0.009, 0.051 if heavy else 0.023),
        ink,
        0.001,
        (0, a, 0),
        clock,
    )
    if heavy:
        label(str(j // 5 or 12), (0.326 * sin(a), -0.135, 0.326 * cos(a)), 0.065, ink, par=clock)
label('B A Y', (0, -0.13, -0.137), 0.034, forest, par=clock)
for angle, length, w, y in [(89.2, 0.235, 0.03, -0.148), (-9.5, 0.33, 0.018, -0.163)]:
    a = radians(angle)
    box(
        'Hand',
        ((length - 0.04) * sin(a) / 2, y, (length - 0.04) * cos(a) / 2),
        (w, 0.013, length + 0.04),
        ink,
        0.005,
        (0, a, 0),
        clock,
    )
hand = empty('Beat', (0, -0.191, 0), par=clock)
box('Second hand', (0, 0, 0.136), (0.008, 0.01, 0.476), rust, 0.002, par=hand)
cyl('Counterweight', (0, 0, -0.093), 0.018, 0.011, rust, 0.002, Rx, hand)
cyl('Pin', (0, -0.204, 0), 0.025, 0.05, gold, 0.003, Rx, clock)
for k in range(144):
    hand.rotation_euler.y = radians(147 + 3 * ((k + 6) // 12))
    hand.keyframe_insert(data_path='rotation_euler', index=1, frame=k)
linear(hand, 'CONSTANT')
light('Waiting room', 'AREA', (-1.31, 0.56, 3.60), (0, 3.41, 1.34), 183, 'FFE1AD', 2.25)

collection('05 · Bay side · permanent way')
box('Ballast', (37, 7.057, -0.945), (67, 10.09, 0.42), '695B4D', 0.072)
for j in range(35):
    box('Sleeper', (26.88 + j * 0.661, 7.09, -0.687), (0.263, 2.85, 0.129), '4E3C32', 0.013)
for y in [6.38, 7.81]:
    box('Rail', (37, y, -0.569), (65, 0.098, 0.151), iron, 0.018)
    box('Running surface', (37, y, -0.498), (65, 0.094, 0.014), mat('CAB99F', 0.32, 0.61), 0.004)
box('Platform · near', (37, -1.4, -0.42), (60, 11.36, 0.806), 'AD8E73', 0.016)
box('Coping', (37, 4.25, -0.118), (60, 0.19, 0.21), 'F2DBAD', 0.013)
for j in range(-6, 8):
    x = 38.023 + j * 0.92
    box('Paving', (x, 2.417, -0.012), (0.911, 2.748, 0.019), 'C8AC86', 0.004)
    box('Warning tile', (x, 3.958, -0.009), (0.913, 0.279, 0.024), 'FFB52B', 0.007)
    for k in range(10):
        for y in [3.891, 3.982]:
            cyl('Stud', (x + 0.087 * (k - 4.5), y, 0.007), 0.021, 0.012, 'ECB138', 0.002, v=8)
box('Foundation', (37, 10.38, -0.601), (66, 1.33, 1.23), '8C7368', 0.013)
box('Far edge', (37, 9.68, -0.224), (66, 0.128, 0.65), 'F2DBAD', 0.014)
for z in [0.45, 0.944]:
    line('Rail', (15, 9.879, z), (60, 9.879, z), 0.033, linen)
for j in range(-10, 11):
    cyl('Baluster', (38 + j * 1.118, 9.879, 0.464), 0.031, 0.984, linen, 0.004)
for x in [31.262, 37.951, 44.64, 51.329]:
    cyl('Mast', (x, 10.06, 2.201), 0.076, 4.4, forest, 0.006)
    line('Cantilever', (x, 10.06, 4.27), (x, 6.68, 4.27), 0.046, iron)
    line('Brace', (x, 10.06, 3.13), (x, 8.06, 4.27), 0.03, iron)
    cyl('Insulator', (x, 7.097, 4.036), 0.032, 0.461, iron)
    for z in [4.052, 4.122, 4.192]:
        cyl('Ceramic', (x, 7.097, z), 0.059, 0.044, linen, 0.009)
line('Overhead', (10, 7.097, 3.85), (70, 7.097, 3.85), 0.014, ink)
box('Bay', (37, 25, -0.06), (90, 30, 0.49), mat('408997', glow=0.41))
for i in range(55):
    box(
        'Wake', (r(26, 56), r(11.791, 19.716), 0.186), (r(0.29, 2.44), 0.093, 0.003), mat('7EADB0', glow=0.54)
    )
for j in range(19):
    x = 26 + 1.851 * j
    h = r(0.8, 2.434)
    box(
        'Village',
        (x, 21.531, h * 0.5 + 0.18),
        (1.64, 1.92, h),
        r(0, 1) > 0.37 and 'F6D5A9' or 'E5A16E',
        0.026,
    )
    for s in [-1, 1]:
        box('Tiles', (x + s * 0.45, 21.498, h + 0.396), (1.102, 2.109, 0.12), rust, 0.023, (0, s * 0.471, 0))
        box('Glazing', (x + s * 0.438, 20.536, h), (0.369, 0.096, 0.47), forest, 0.016)
    if j % 4 == 0:
        pill('Cypress', (x + 0.79, 19.444, 1.265), (0.39, 0.39, r(1.52, 2.59)), '315B50')
for i in range(9):
    pill('Hills', (16 + i * 7.677, 38.9, 0), (r(6.1, 10.29), 3.28, r(5.2, 8.54)), mat('6F9995', glow=0.47))
box('Sky', (38, 57, 0), (155, 0.085, 76), mat('ACD4DC', glow=0.79))

collection('06 · Iron canopy · Pier 07')
for x in [37.07, 41.493, 44.6]:
    box('Pillar', (x, 2.884, 1.486), (0.169, 0.188, 3.026), forest, 0.014)
    box('Foot', (x, 2.884, 0.228), (0.303, 0.31, 0.458), iron, 0.026)
    box('Flute', (x, 2.783, 1.478), (0.039, 0.03, 1.84), '256565', 0.009)
    for z in [0.461, 2.361, 2.701]:
        box('Band', (x, 2.884, z), (0.218, 0.224, 0.058), gold, 0.007)
    for s in [-1, 1]:
        rod('Brace', (x, 2.885, 2.42), (x + s * 0.439, 2.885, 2.855), 0.091, 0.094, forest, 0.009)
box('Roof', (38, 2.94, 2.917), (17, 3.4, 0.166), '9A542F', 0.019)
box('Beam', (38, 2.89, 2.796), (17, 0.222, 0.14), forest, 0.013)
for x in [40.312, 41.008]:
    cyl('Hanger', (x, 3, 2.612), 0.017, 0.378, iron, 0.001)
box('Gilt edging', (40.66, 3.002, 2.294), (0.957, 0.091, 0.385), linen, 0.02)
box('Station name', (40.66, 2.949, 2.294), (0.913, 0.02, 0.342), forest, 0.009)
label('PIER', (40.515, 2.932, 2.294), 0.165, linen)
box('Divider', (40.746, 2.933, 2.294), (0.007, 0.007, 0.207), linen)
label('07', (40.928, 2.932, 2.294), 0.254, 'FFD075')
collection('07 · Electric local · 3.22 m/s')
train = empty('Train', (32.56, 7.097, 0))
blue = mat('116866', 0.49, 0.24)
glass = mat('285261', 0.2, 0.34)
for i in range(2):
    car = empty('Car', (-i * 8.64, 0, 0), par=train)
    center = -4.22
    box('Frame', (center, 0, -0.055), (8.298, 1.755, 0.318), iron, 0.12, par=car)
    for bx in [-1.35, -6.975]:
        box('Bogie', (bx, 0, -0.17), (1.628, 1.397, 0.291), ink, 0.068, par=car)
        for x in [bx - 0.362, bx + 0.362]:
            for s in [-1, 1]:
                hub = empty('Rolling axle', (x, s * 0.72, -0.162), par=car)
                cyl('Wheel', I, 0.331, 0.151, iron, 0.015, Rx, hub, v=48)
                cyl('Bolt', (0, s * 0.08, 0.214), 0.019, 0.016, '8F8977', 0.003, Rx, hub, v=10)
                for k in [0, 143]:
                    hub.rotation_euler.y = k * 3.22 / 24 / 0.331
                    hub.keyframe_insert(data_path='rotation_euler', index=1, frame=k)
                linear(hub)
                cyl('Axle box', (x, s * 0.804, -0.162), 0.147, 0.069, ink, 0.01, Rx, car)
    box('Coupler', (-8.532, 0, 0.423), (0.39, 0.53, 0.312), ink, 0.029, par=car)
    box('Coach lower', (center, 0, 0.558), (8.427, 2.49, 1.077), blue, 0.13, par=car)
    box('Coach upper', (center, 0, 1.827), (8.413, 2.48, 1.742), linen, 0.133, par=car)
    for z, h, m in [(1.068, 0.112, gold), (1.214, 0.054, blue), (0.201, 0.055, iron)]:
        box('Belt', (center, 0, z), (8.451, 2.516, h), m, 0.026, par=car)
    box('Roof', (center, 0, 2.742), (8.496, 2.51, 0.286), iron, 0.136, par=car)
    box('Ventilator', (center, 0, 2.966), (3.014, 1.22, 0.242), '637878', 0.063, par=car)
    for s in [-1, 1]:
        for j in range(6):
            x = -2.076 - j * 0.852
            box('Gasket', (x, s * 1.248, 1.902), (0.731, 0.076, 1.029), iron, 0.038, par=car)
            box('Glass', (x, s * 1.287, 1.906), (0.646, 0.026, 0.921), glass, 0.012, par=car)
            if (j + i) % 3 != 0:
                h = [0.173, 0.304, 0.413][j % 3]
                box('Blind', (x, s * 1.301, 2.366 - h / 2), (0.635, 0.013, h), 'CDA776', 0.006, par=car)
            box('Transom', (x, s * 1.314, 2.071), (0.67, 0.032, 0.033), iron, 0.009, par=car)
        for dx in [-1.104, -7.311]:
            box('Door gasket', (dx, s * 1.267, 1.379), (1.035, 0.062, 2.36), iron, 0.027, par=car)
            for side in [-1, 1]:
                x = dx + side * 0.246
                box('Sliding door', (x, s * 1.301, 1.377), (0.473, 0.027, 2.319), blue, 0.013, par=car)
                box('Door window', (x, s * 1.323, 1.912), (0.333, 0.026, 0.885), glass, 0.013, par=car)
                box('Door strip', (x, s * 1.319, 1.074), (0.46, 0.013, 0.103), gold, 0.004, par=car)
        label(
            'B A Y   ·   07',
            (center, s * 1.26, 0.71),
            0.218,
            linen,
            rot=Rx if s < 0 else (P / 2, 0, P),
            par=car,
        )
        box('Front gasket', (0.015, s * 0.527, 1.916), (0.103, 0.969, 1.054), iron, 0.049, par=car)
        box('Windscreen', (0.081, s * 0.527, 1.916), (0.049, 0.883, 0.981), glass, 0.024, par=car)
        line('Wiper', (0.115, s * 0.155, 1.439), (0.115, s * 0.631, 1.841), 0.014, ink, par=car)
        cyl('Headlamp', (0.074, s * 0.842, 0.741), 0.169, 0.21, iron, 0.017, Ry, car)
        cyl('Lamp', (0.183, s * 0.842, 0.741), 0.128, 0.027, mat('FFE09F', glow=0.92), 0.011, Ry, car)
    cyl('Roundel', (0.074, 0, 0.688), 0.266, 0.205, gold, 0.011, Ry, car)
    cyl('Enamel', (0.179, 0, 0.688), 0.231, 0.018, forest, 0.007, Ry, car)
    label('07', (0.192, 0, 0.689), 0.256, linen, (P / 2, 0, P / 2), car)
    for side in [-1, 1]:
        for s in [-1, 1]:
            for z in [2.912, 3.807]:
                line(
                    'Collector',
                    (-1.72, s * 0.38, z),
                    (-1.72 + 0.677 * side, s * 0.38, 3.365),
                    0.027,
                    iron,
                    par=car,
                )
    line('Contact', (-1.72, -0.694, 3.81), (-1.72, 0.694, 3.81), 0.039, iron, par=car)
for k in [0, 143]:
    train.location.x = 34.25 + (k - 48) * 3.22 / 24
    train.keyframe_insert(data_path='location', index=0, frame=k)
linear(train)
light('Sun', 'SUN', (-4, -6, 6), I, 3.65, 'FFE8BE', 8)
light('Platform fill', 'AREA', (38.019, 3.2, 4.5), (38.6, 7.04, 1.28), 362, 'D8F0FF', 3.33)
finish(
    '03_Platform',
    """CN-015 · Place the Room clip at scene frame 0, the Platform clip at 48.
Room clip frame 0 = scene frame 0. Platform clip frame 0 = scene frame 48.
Cut the picture at 72 (Platform source frame 24). Do not slip the train.
The clock ticks on F006 and every 12 frames after it. The train runs at 3.22 m/s.
Mix the external teaching sounds with centres at F060 / F072 / F084.""",
    cams,
)
