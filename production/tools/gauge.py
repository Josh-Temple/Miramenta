"""Read the two white sight lines in each decoded frame without using the predictions to locate them."""

from cuts import *
import numpy as np
from scipy.ndimage import label, find_objects
import csv
import json
import subprocess


def centers(g):
    # This window covers all four paths, including the entire gauge between the tabs.
    roi = g[730:1010, 400:1520]
    bars = []
    for y, x in find_objects(label(roi < 89)[0]):
        w = x.stop - x.start
        h = y.stop - y.start
        if 36 < h < 70 and 13 < w < 30 and 1.97 < h / w < 3.38 and (roi[y, x] < 89).mean() > 0.89:
            bars.append((x.start, x.stop, y.start, y.stop))
    pairs = []
    for x1, x2, y1, y2 in bars:
        for x3, x4, y3, y4 in bars:
            if (
                4 <= x3 - x2 <= 13
                and abs(y1 - y3) < 4
                and abs(y2 - y4) < 4
                and abs((x4 - x3) - (x2 - x1)) < 4
            ):
                pairs.append((x1, x2, x3, x4, max(y1, y3), min(y2, y4)))
    if len(pairs) != 2:
        raise ValueError(f'Found {len(pairs)} tabs, bars={bars}')
    result = []
    for x1, x2, x3, x4, y1, y2 in sorted(pairs):
        trim = (y2 - y1) // 5
        p = np.median(roi[y1 + trim : y2 - trim, :], axis=0)
        c = (x2 + x3) // 2
        white = np.median(p[c - 2 : c + 2])
        black = np.median(np.r_[p[x1 + 3 : x2 - 3], p[x3 + 3 : x4 - 3]])
        assert white > 180 and black < 75
        mid = (white + black) * 0.5
        a = b = c
        while p[a] > mid:
            a -= 1
        while p[b] > mid:
            b += 1
        # x is the left edge of a pixel. Its centre is x+.5.
        lo = a + (mid - p[a]) / (p[a + 1] - p[a])
        hi = b - 1 + (mid - p[b - 1]) / (p[b] - p[b - 1])
        result.append(400 + 0.5 * (lo + hi) + 0.5)
    return result


def decoded(key):
    w, h = 1920, 1080
    with subprocess.Popen(
        [
            'ffmpeg',
            '-v',
            'error',
            '-xerror',
            '-threads',
            '2',
            '-i',
            str(media(key)),
            '-f',
            'rawvideo',
            '-pix_fmt',
            'gray',
            '-threads',
            '1',
            'pipe:1',
        ],
        stdout=subprocess.PIPE,
    ) as proc:
        for k in range(96):
            data = proc.stdout.read(w * h)
            if len(data) != w * h:
                raise ValueError(f'Short frame in {key} at {k}')
            try:
                yield centers(np.frombuffer(data, np.uint8).reshape(h, w))
            except Exception as err:
                raise ValueError(f'Tab detection failed {key} F{k:03}') from err
        assert proc.stdout.read(1) == b''
        assert proc.wait() == 0


def compare():
    with (PROOF / 'projection.csv').open(newline='') as f:
        projs = {(row['case'], int(row['frame'])): row for row in csv.DictReader(f)}
    report = {}
    assert len(projs) == 384
    for key in 'ABCD':
        rows = list(csv.reader(media(key).with_suffix('.csv').open(encoding='utf-8-sig')))[1:]
        assert len(rows) == 96
        coords = list(decoded(key))
        metrics = []
        dest = media(key).with_name('CN-021-' + key + '-decoded.csv')
        with dest.open('w', newline='', encoding='utf-8-sig') as f:
            writer = csv.writer(f)
            writer.writerow(
                [
                    'CG案',
                    'コマ番号_0起点',
                    '図鑑の予測幅_px',
                    'Blender投影幅_px',
                    '左の白線中心_px',
                    '右の白線中心_px',
                    '復号したCGの幅_px',
                    '復号幅と予測幅の差_px',
                    '灯台高_投影計算_pct',
                    '広角制約',
                    '許容差超過',
                ]
            )
            for k, (row, (left, right)) in enumerate(zip(rows, coords, strict=True)):
                p = projs[key, k]
                assert int(row[1]) == k and row[0] == 'CN-021_計算値'
                assert abs(float(row[5]) - float(p['travel_m'])) < 0.000002
                assert abs(float(row[8]) - float(p['lens_mm'])) < 0.00001
                predicted = float(row[9])
                projected = float(p['right_px']) - float(p['left_px'])
                h = float(p['bottom_px']) - float(p['top_px'])
                if k == 0:
                    h0 = h
                height = h * 100 / h0
                assert (row[12] == '有') == (key == 'A' and k >= 67)
                assert (row[14] == '有') == (key == 'A' and k >= 70)
                measured = right - left
                delta = measured - predicted
                metrics.append((abs(delta), abs(predicted - projected), abs(float(row[11]) - height)))
                writer.writerow(
                    [
                        key,
                        k,
                        row[9],
                        f'{projected:.6f}',
                        f'{left:.4f}',
                        f'{right:.4f}',
                        f'{measured:.4f}',
                        f'{delta:.4f}',
                        f'{height:.6f}',
                        row[12],
                        row[14],
                    ]
                )
        maxerr, mesh, bg = np.max(metrics, axis=0)
        assert maxerr < 1 and mesh < 0.001 and bg < 0.001, (key, maxerr, mesh, bg)
        report[key] = dict(
            frames=96,
            decoded_max_px=maxerr,
            projection_max_px=mesh,
            beacon_max_pct_points=bg,
            start_px=coords[0][1] - coords[0][0],
            end_px=coords[-1][1] - coords[-1][0],
        )
        print(key, report[key], flush=True)
    (PROOF / 'gauge.json').write_text(json.dumps(report, indent=2))


if __name__ == '__main__':
    compare()
