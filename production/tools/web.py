"""Produce small local web copies. Preserve relative cut indices by remuxing the same GOPs."""

from cuts import *
from encode import ff, codec, assemble
import csv
from shutil import copyfile
import json
import hashlib
from subprocess import check_output

ROOT = OUT.parents[1]
DEST = ROOT / 'public/studio/media'
DEST.mkdir(parents=True, exist_ok=True)
work = WORK / 'web'
work.mkdir(exist_ok=True)


def proxy(key):
    return work / media(key).name


def checks(path):
    d = check_output(
        [
            'ffmpeg',
            '-v',
            'error',
            '-xerror',
            '-threads',
            '2',
            '-i',
            str(path),
            '-map',
            '0:v',
            '-f',
            'framemd5',
            '-hash',
            'sha256',
            'pipe:1',
        ]
    ).decode()
    assert '#tb 0: 1/24' in d and '#dimensions 0: 960x540' in d
    return [l.split(',')[-1] for l in d.splitlines() if not l.startswith('#')]


def read_csv(path):
    with path.open(encoding='utf-8-sig') as f:
        return list(csv.reader(f))[1:]


hashes = {}
for key, s in sources.items():
    ff(
        '-threads',
        2,
        '-i',
        media(key),
        '-an',
        '-vf',
        'scale=960:540:flags=lanczos:in_color_matrix=bt709:out_color_matrix=bt709,setsar=1',
        *codec(key, 20),
        proxy(key),
    )
    hashes[key] = checks(proxy(key))
    assert len(hashes[key]) == s.frames
    print('WEB SOURCE', key, flush=True)

info = json.loads((WORK / 'cuts.json').read_text())
for item in info:
    slug = item['slug']
    ed = edits[slug]
    target = DEST / (slug + '.mp4')
    if len(ed.shots) == 1:
        key = ed.shots[0][0]
        copyfile(proxy(key), target)
        nominal = read_csv(media(key).with_suffix('.csv'))
        decoded = read_csv(media(key).with_name(slug + '-decoded.csv'))
        # Travel, required lens, actual lens, predicted width, beacon, decoded master width.
        item['values'] = [
            [round(float(x), 4) for x in [n[5], n[7], n[8], n[9], n[11], d[6]]]
            for n, d in zip(nominal, decoded, strict=True)
        ]
    else:
        assemble(slug, ed, proxy, target)
    assert checks(target) == sum((hashes[k][i : i + n] for k, i, n in ed.shots), [])
    item['revision'] = hashlib.sha256(target.read_bytes()).hexdigest()[:12]
    print('WEB RESULT', slug, target.stat().st_size, flush=True)

ff(
    '-ss',
    2,
    '-i',
    media('A'),
    '-vf',
    'scale=1200:675:flags=lanczos:in_color_matrix=bt709:out_color_matrix=bt601',
    '-frames:v',
    1,
    '-q:v',
    3,
    DEST.parent / 'harbour.jpg',
)
jsonfile = ROOT / 'studio/cuts.json'
jsonfile.parent.mkdir(exist_ok=True)
payload = {
    'edits': info,
    'sources': {
        k: {
            'label': s.title,
            'first': s.first,
            'frames': s.frames,
            'angle': camera(k),
            'path': str(media(k).relative_to(KIT)),
        }
        for k, s in sources.items()
    },
}
jsonfile.write_text(json.dumps(payload, ensure_ascii=False, separators=(',', ':')) + '\n')
print('PASS', sum(p.stat().st_size for p in DEST.glob('*.mp4')), 'bytes ·', len(info), 'web clips')
