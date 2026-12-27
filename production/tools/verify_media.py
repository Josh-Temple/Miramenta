"""Test all source and edit frames after decoding, plus audio clock, sample alignment and metadata."""

import csv
import hashlib
import json
import subprocess
import wave as wavlib
from fractions import Fraction

import numpy as np
from scipy.signal import correlate
from cuts import *


def ff(*args):
    return subprocess.check_output(['ffmpeg', '-v', 'error', '-xerror', '-threads', '2', *map(str, args)])


def frames(path, n, sound=False):
    stream = json.loads(
        subprocess.check_output(['ffprobe', '-v', 'error', '-show_streams', '-of', 'json', str(path)])
    )['streams']
    assert len(stream) == 1 + int(sound), path
    v = stream[0]
    assert v['width'] == 1920 and v['height'] == 1080 and v['sample_aspect_ratio'] == '1:1', path
    assert v['codec_name'] == 'h264' and v['has_b_frames'] == 0 and v['pix_fmt'] == 'yuv420p', path
    assert v['color_range'] == 'tv' and all(
        v[x] == 'bt709' for x in ['color_primaries', 'color_transfer', 'color_space']
    ), path
    assert v['start_pts'] == 0 and Fraction(v['r_frame_rate']) == Fraction(v['avg_frame_rate']) == 24, path
    assert int(v['nb_frames']) == n and Fraction(v['time_base']) * int(v['duration_ts']) == Fraction(n, 24), (
        path
    )
    if sound:
        a = stream[1]
        assert a['codec_name'] == 'aac' and a['channels'] == 1 and a['start_pts'] == 0
        assert int(a['sample_rate']) == RATE and a['duration_ts'] == 288000
    hashes = ff(
        '-i', path, '-map', '0:v', '-fps_mode', 'passthrough', '-f', 'framemd5', '-hash', 'sha256', 'pipe:1'
    ).decode()
    result = []
    assert '#tb 0: 1/24' in hashes
    for line in hashes.splitlines():
        if line.startswith('#'):
            continue
        stream, dts, pts, duration, size, h = line.split(',')
        assert (
            int(pts) == int(dts) == len(result) and int(duration) == 1 and int(size) == 1920 * 1080 * 3 // 2
        )
        result.append(h.strip())
    assert len(result) == n, path
    return result


def wave_file(path):
    with wavlib.open(str(path), 'rb') as f:
        assert f.getparams()[:4] == (1, 2, 48000, 288000), path
        pcm = np.frombuffer(f.readframes(288000), '<i2').astype(float)
    assert np.max(np.abs(pcm)) < 32767 and np.std(pcm) > 120
    return pcm


def verify():
    counts = {}
    codes = {}
    for key, s in sources.items():
        codes[key] = frames(media(key), s.frames)
        print(key, s.frames, 'frames ·', len(set(codes[key])), 'distinct', flush=True)
    assert codes['A'][:67] == codes['C'][:67] and all(
        x != y for x, y in zip(codes['A'][67:], codes['C'][67:])
    )
    # Check the cut from a hand-edited table independently of the timeline writer.
    expected = {'Same': ['C1', 'C2'], 'Cross': ['C1', 'C3'], 'Wide': ['C1', 'W', 'C3']}
    for name, sequence in expected.items():
        slug = 'CN-004-' + name
        table = list(csv.reader((KIT / SETS[1] / (slug + '.csv')).open(encoding='utf-8-sig')))[1:]
        assert [r[1].replace('全景', 'W') for r in table] == sequence
        assert [(int(r[4]), int(r[5])) for r in table] == [
            (24 * i, 24 * (i + 1)) for i in range(len(sequence))
        ]
        assert [k for k, _, _ in edits[slug].shots] == sequence
    for name, k in [('Repeat', 22), ('Match', 24), ('Skip', 26)]:
        assert edits['CN-011-' + name].shots == [('V', 0, 24), ('Detail', k, 24)]
    clock = wave_file(wave('Clock'))
    train = wave_file(wave('Train'))
    # Each tick should arrive on the same frame as a step of the clock hand.
    ticks = np.arange(6, 144, 12)
    assert (np.abs(clock.reshape(144, 2000)).max(axis=1) > 3000).nonzero()[0].tolist() == ticks.tolist()
    center_rows = list(csv.reader(wave('Cues').with_suffix('.csv').open(encoding='utf-8-sig')))[1:]
    assert [int(r[7]) for r in center_rows] == [120000, 144000, 168000]
    mixes = {}
    total = sum(map(len, codes.values()))
    for slug, e in edits.items():
        expected = sum((codes[k][i : i + n] for k, i, n in e.shots), [])
        if len(e.shots) > 1:
            actual = frames(e.file(slug), e.frames, e.cue is not None)
            assert expected == actual, (
                slug,
                [i for i, (a, b) in enumerate(zip(actual, expected)) if a != b][:12],
            )
            total += len(actual)
        else:
            actual = expected
        if e.cue is not None:
            assert actual == codes['Room'][:72] + codes['Platform'][24:]
            pcm = wave_file(e.soundtrack(slug))
            t = e.cue * 2000
            gain = np.clip((np.arange(len(pcm)) - t + 240) / 480, 0, 1)
            distance = float(np.max(np.abs((1 - gain) * clock + gain * train - pcm)))
            assert distance <= 1.01, distance
            aac = np.frombuffer(
                ff('-i', e.file(slug), '-map', '0:a', '-ac', '1', '-f', 'f32le', 'pipe:1'), '<f4'
            )[: len(pcm)]
            assert len(aac) == len(pcm)
            lag = int(np.argmax(correlate(aac, pcm, mode='full')) - len(pcm) + 1)
            similarity = float(np.corrcoef(aac, pcm)[0, 1])
            assert lag == 0 and similarity > 0.95, (slug, lag, similarity)
            mixes[slug] = dict(
                center=t, max_mix_difference_lsb=distance, aac_lag=lag, aac_correlation=similarity
            )
        if slug.startswith('CN-033'):
            assert actual[:24] == actual[48:] == codes['C1']
        counts[slug] = dict(
            frames=len(actual), digest=hashlib.sha256(''.join(actual).encode('ascii')).hexdigest()
        )
        print(slug, len(actual), 'verified', flush=True)
    assert len(set(counts[k]['digest'] for k in mixes)) == 1
    (PROOF / 'media.json').write_text(json.dumps(dict(video=counts, sound=mixes, frames=total), indent=2))
    print('PASS', total, 'decoded video frames in', len(sources) + 12, 'files;', mixes)


if __name__ == '__main__':
    verify()
