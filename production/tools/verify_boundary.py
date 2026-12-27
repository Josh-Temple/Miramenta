"""Compare each Blender VSE render to the same source frame, allowing RGB conversion differences."""

from cuts import *
import numpy as np
from subprocess import check_output


def rgb(path, k=None):
    args = ['-ss', str(k / FPS)] if k is not None else []
    raw = check_output(
        [
            'ffmpeg',
            '-hide_banner',
            '-v',
            'error',
            '-threads',
            '2',
            *args,
            '-i',
            str(path),
            '-frames:v',
            '1',
            '-pix_fmt',
            'rgb24',
            '-threads',
            '1',
            '-f',
            'rawvideo',
            'pipe:1',
        ]
    )
    return np.frombuffer(raw, 'u1').reshape((1080, 1920, 3)).astype('f')


errors = []
for slug, e in edits.items():
    for dst, key, start, n in e.clips():
        for delta in (0, n - 1):
            path = PROOF / 'boundaries' / f'{slug}-{dst + delta:03}.png'
            a = rgb(path)
            b = rgb(media(key), start + delta)
            mae = float(np.mean(np.abs(a - b)))
            assert mae < 3.5, (path, mae)
            errors.append(mae)
print('PASS', len(errors), 'boundary renders, maximum mean absolute difference', max(errors))
