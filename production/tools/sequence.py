"""Build all 2 × 3 × 3 edits of the seven-second station short.

Keep the proxy frames identical to the single-technique lessons and link
each OTIO to the 1080p originals. Only the image and audio choices change.
"""
import csv
import hashlib
from itertools import product
import json
from pathlib import Path
import subprocess
import wave
import numpy as np
import opentimelineio as otio
from scipy.signal import correlate

from cuts import Edit, KIT, FPS, RATE, WORK, media, sources, wave as stem
from encode import ff

ROOT = Path(__file__).resolve().parents[2]
DEST = KIT / '08_Sequence'
WEB = ROOT / 'public/studio/media'
TEMP = WORK / 'sequence'
S = otio.schema
T = otio.opentime.RationalTime
R = otio.opentime.TimeRange
SPF = RATE // FPS
F = 168
CUES = {'J': 60, 'S': 120, 'L': 132}
CLOCK_END = 144 * SPF
TRAIN_IN = 24 * SPF
FADE = 480


def span(start, size, rate=FPS):
    return R(T(start, rate), T(size, rate))


def proxy(key):
    return WORK / 'web' / media(key).name


def load(file):
    with wave.open(str(file), 'rb') as track:
        assert (track.getframerate(), track.getnchannels(), track.getsampwidth()) == (RATE, 1, 2)
        return np.frombuffer(track.readframes(track.getnframes()), dtype='<i2')


def soundtrack(kind):
    return DEST / f'Clock-Train-{kind}.wav'


def mixes():
    # Clock starts at output F000. Train starts at output F024 in every
    # version. Change only the 10 ms linear crossfade, centred on the cue.
    clock, train = (load(stem(name)) for name in ('Clock', 'Train'))
    assert len(clock) == len(train) == CLOCK_END and len(train) + TRAIN_IN == F * SPF
    t = np.arange(F * SPF)
    a = np.pad(clock.astype(float), (0, TRAIN_IN))
    b = np.pad(train.astype(float), (TRAIN_IN, 0))
    for kind, cue in CUES.items():
        centre = cue * SPF
        weight = np.clip((t - centre) / FADE + .5, 0, 1)
        output = np.rint(a * (1 - weight) + b * weight).astype('<i2')
        with wave.open(str(soundtrack(kind)), 'wb') as w:
            w.setparams((1, 2, RATE, len(output), 'NONE', 'not compressed'))
            w.writeframes(output.tobytes())
        observed = load(soundtrack(kind))
        start, stop = centre - FADE // 2, centre + FADE // 2
        assert np.array_equal(observed[:start], clock[:start])
        assert np.array_equal(observed[stop:], train[stop - TRAIN_IN:])
        assert abs(observed[centre] - (a[centre] + b[centre]) * .5) <= .5
        assert np.max(np.abs(observed.astype(float))) < 32767


def project(slug, edit, kind):
    tl = S.Timeline(name=slug, global_start_time=T(0, FPS))
    v = S.Track(name='V1', kind=S.TrackKind.Video)
    a = S.Track(name='A1 · 48 kHz PCM', kind=S.TrackKind.Audio)
    tl.tracks.extend([v, a])
    for dst, key, start, n in edit.clips():
        path = media(key)
        ref = S.ExternalReference(target_url='../' + path.relative_to(KIT).as_posix(),
                                  available_range=span(0, sources[key].frames))
        v.append(S.Clip(name=path.stem, media_reference=ref, source_range=span(start, n)))
        v.markers.append(S.Marker(name=path.stem, marked_range=span(dst, 1), color='GREEN'))
    r = span(0, F * SPF, RATE)
    track = soundtrack(kind)
    a.append(S.Clip(name=track.stem, media_reference=S.ExternalReference(
        target_url=track.name, available_range=r), source_range=r))
    a.markers.append(S.Marker(name=f'Clock → Train · S{edit.cue * SPF}',
                              marked_range=span(edit.cue, 1), color='ORANGE'))
    path = DEST / (slug + '.otio')
    otio.adapters.write_to_file(tl, str(path))
    restored = otio.adapters.read_from_file(str(path))
    assert restored.is_equivalent_to(tl) and restored.duration() == T(F, FPS)
    for lane in restored.tracks:
        assert lane.duration() == T(F, FPS)
        for clip in lane:
            assert (path.parent / clip.media_reference.target_url).resolve().is_file()
            assert clip.source_range.end_time_exclusive() <= clip.available_range().end_time_exclusive()


def shot_list(axis, first):
    return [('Room', 0, 24), ('C1', 0, 24), (axis, 0, 24), ('V', 0, 24),
            ('Detail', first, 24), ('Platform', 24, 48)]


def prepare_parts(folder, source):
    folder.mkdir(exist_ok=True)
    keys = set()
    for axis, first in product(('C2', 'C3'), (22, 24, 26)):
        for key, start, n in shot_list(axis, first):
            if (key, start) in keys:
                continue
            keys.add((key, start))
            part = folder / f'{key}-{start}.mp4'
            ff('-ss', f'{start / FPS:.9f}', '-i', source(key), '-frames:v', n,
               '-c:v', 'copy', '-an', '-video_track_timescale', 24000, part)


def decode(path, *args):
    return subprocess.check_output(['ffmpeg', '-v', 'error', '-xerror', '-threads', '2',
                                    '-i', str(path), *args, 'pipe:1'])


def hashes(path, size):
    info = decode(path, '-map', '0:v', '-f', 'framemd5', '-hash', 'sha256').decode()
    assert '#tb 0: 1/24' in info and f'#dimensions 0: {size}' in info
    lines = [line.split(',') for line in info.splitlines() if not line.startswith('#')]
    assert all(int(line[2]) == i and int(line[3]) == 1 for i, line in enumerate(lines))
    return [line[-1].strip() for line in lines]


def check_audio(file, kind):
    data = decode(file, '-map', '0:a', '-f', 's16le')
    pcm = np.frombuffer(data, dtype='<i2')
    reference = load(soundtrack(kind)).astype(float)
    assert len(reference) <= len(pcm) < len(reference) + 1024
    sample = pcm[:len(reference)].astype(float)
    shift = np.argmax(correlate(sample, reference, method='fft')) - len(reference) + 1
    assert shift == 0 and np.corrcoef(sample, reference)[0, 1] > .985
    return hashlib.sha256(data).digest()


def render():
    for folder in (TEMP, WEB, DEST):
        folder.mkdir(parents=True, exist_ok=True)
    mixes()
    variants = [(WEB, proxy, '960x540', 'revision'), (DEST, media, '1920x1080', 'fullRevision')]
    video = {}
    for _, source, size, _ in variants:
        prepare_parts(TEMP / size, source)
        video[size] = {k: hashes(source(k), size)
                       for k in ['C1', 'C2', 'C3', 'V', 'Detail', 'Room', 'Platform']}
    audio, edits, table = {}, [], []
    for axis, first, kind in product(('C2', 'C3'), (22, 24, 26), CUES):
        slug = f'CN-011-{axis}D{first}{kind}'
        edit = Edit('渡すか、乗るか', shot_list(axis, first), CUES[kind])
        assert edit.frames == F
        project(slug, edit, kind)
        parts, cuts = ['ffconcat version 1.0'], []
        for dst, key, start, n in edit.clips():
            path = media(key).relative_to(KIT).as_posix()
            parts.append(f'file {key}-{start}.mp4')
            cuts.append({'source': path, 'label': sources[key].title,
                         'first': start, 'dest': dst, 'length': n})
            table.append([slug, 'V1', path, start, start+n, dst, dst+n, n, FPS, '', ''])
        track = soundtrack(kind)
        table.append([slug, 'A1', track.relative_to(KIT).as_posix(), 0, F, 0, F, F, FPS, edit.cue, edit.cue*SPF])
        revisions = {}
        for folder, _, size, key in variants:
            listing = TEMP / size / 'clips.ffconcat'
            listing.write_text('\n'.join(parts) + '\n')
            target = folder / (slug + '.mp4')
            ff('-f', 'concat', '-i', listing, '-i', track, '-map', '0:v', '-map', '1:a',
               '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-video_track_timescale', 24000,
               '-movflags', '+faststart', target)
            expected = sum((video[size][k][i:i+n] for k, i, n in edit.shots), [])
            assert len(expected) == F and hashes(target, size) == expected, slug
            sig = check_audio(target, kind)
            assert sig == audio.setdefault(kind, sig)
            revisions[key] = hashlib.sha256(target.read_bytes()).hexdigest()[:12]
            print('SEQUENCE', size, slug, target.stat().st_size, flush=True)
        edits.append(dict(slug=slug, axis=axis, first=first, kind=kind, cue=edit.cue,
                          **revisions, cuts=cuts, mix=track.relative_to(KIT).as_posix()))
    assert len(set(audio.values())) == 3 and len({e['revision'] for e in edits}) == len(edits) == 18
    assert len({e['fullRevision'] for e in edits}) == 18
    with (DEST / 'Cut-list.csv').open('w', encoding='utf-8-sig', newline='') as fp:
        csv.writer(fp).writerows([['案', 'トラック', 'ファイル', '素材IN', '素材OUT_含まない',
                                  '出力IN', '出力OUT_含まない', '長さ_コマ', 'fps',
                                  '音の中心_コマ', '音の中心_48kHzサンプル'], *table])
    ff('-ss', 95 / FPS, '-i', WEB / 'CN-011-C2D24S.mp4', '-frames:v', 1, '-vf',
       'scale=960:540:in_color_matrix=bt709:out_color_matrix=bt601', '-q:v', 3, WEB.parent / 'sequence.jpg')
    (ROOT / 'studio/sequence/edits.json').write_text(
        json.dumps(edits, ensure_ascii=False, indent=2) + '\n')
    print('PASS 3,024 + 3,024 decoded frames (web and Full HD) · three checked 48 kHz mixes · 18 relinked OTIO timelines')


if __name__ == '__main__':
    render()
