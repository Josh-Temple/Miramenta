"""Verify the distributable itself, including print scale and relative references."""

import argparse
import csv
import hashlib
import json
import re
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path

import pymupdf as fitz

from cuts import KIT, edits, media, sources

BASE = Path(__file__).resolve().parents[1]
GUIDE = 'Miramenta-Shoot-Guide.pdf'
CHARTS = ['01-Gauge', '02-Focus', '03-Colour', '04-Take']
MM = 25.4 / 72


def close(actual, target):
    assert abs(actual - target) <= 0.02, (actual, target)


def check_pdf(root):
    with fitz.open(root / 'Miramenta-Camera-Examples.pdf') as examples:
        assert examples.page_count == 8
        assert sorted(a.get('page') for a in examples[0].get_links()) == list(range(1, 8))
        assert [row[2] for row in examples.get_toc() if row[0] == 1] == list(range(1, 9))
        for n, page in enumerate(examples):
            text = page.get_text()
            assert '撮影設計票' in text and '�' not in text
            assert abs(page.rect.width * MM - 210) < 0.35
            assert abs(page.rect.height * MM - 297) < 0.35
            assert max(b[3] for b in page.get_text('blocks')) * MM < 287
            if n:
                assert [a.get('page') for a in page.get_links()] == [0]
                assert '操作の目安' in text and 'F000' in text
            if 1 <= n <= 4:
                assert 'CG' in text and '最大差' in text
        assert all(code in examples[1].get_text() for code in ('F067', 'F070', 'F071', 'F081'))
    with fitz.open(root / GUIDE) as guide:
        assert guide.page_count == 12
        assert sorted(a.get('page') for a in guide[0].get_links()) == list(range(1, 12))
        assert set(r[2] for r in guide.get_toc()) == set(range(1, 13))
        for n, page in enumerate(guide):
            assert abs(page.rect.width * MM - 210) < 0.35
            assert abs(page.rect.height * MM - 297) < 0.35
            assert '実習ガイド' in page.get_text() and '�' not in page.get_text()
            if n < 8:
                continue
            with fitz.open(root / '04_Charts' / (CHARTS[n - 8] + '.pdf')) as chart:
                assert chart.page_count == 1
                assert page.get_text() == chart[0].get_text()
                assert page.get_pixmap(dpi=144).digest == chart[0].get_pixmap(dpi=144).digest
            if n < 10:
                drawings = page.get_drawings()
                rules = [
                    d['rect'].width * MM
                    for d in drawings
                    if d['type'] == 's' and abs(d['rect'].width * MM - 100) < 0.5
                ]
                assert len(rules) == 1
                close(rules[0], 100)
                black = [d['rect'] for d in drawings if d['type'] == 'f' and d['fill'] == (0.0, 0.0, 0.0)]
                if n == 8:
                    for w, h, gap in ((40, 105, 16), (10, 26.25, 4)):
                        bars = sorted(
                            [r for r in black if abs(r.width * MM - w) < 0.5], key=lambda r: (r.y0, r.x0)
                        )
                        assert len(bars) == 4
                        for r in bars:
                            close(r.width * MM, w)
                            close(r.height * MM, h)
                        for lft, rgt in zip(bars[::2], bars[1::2], strict=True):
                            close((rgt.x0 - lft.x1) * MM, gap)
                else:
                    for w in (2, 1, 0.5):
                        vertical = [r for r in black if abs(r.width * MM - w) < 0.1 and r.height * MM > 23]
                        horizontal = [r for r in black if abs(r.height * MM - w) < 0.1 and r.width * MM > 19]
                        assert len(vertical) == len(horizontal) == 24 / w
                        for r in vertical:
                            close(r.width * MM, w)
                        for r in horizontal:
                            close(r.height * MM, w)
                print(f'Page {n + 1}: {rules[0]:.4f} mm. Chart geometry OK.')


class Index(HTMLParser):
    def __init__(self):
        super().__init__()
        self.files = []

    def handle_starttag(self, tag, attrs):
        if tag == 'a':
            self.files.append(dict(attrs)['href'])


def check_lists(root, files):
    index = Index()
    index.feed((root / 'FILES.html').read_text())
    assert set(index.files) == files - {'FILES.html', 'README.md'}
    for href in re.findall(r'\]\(([^)]+)\)', (root / 'README.md').read_text()):
        assert href.startswith('https://github.com/Josh-Temple/Miramenta/') or href in files
    for f in files:
        assert re.fullmatch(r'[A-Za-z0-9_./-]+', f) and (root / f).is_file()
        assert not (root / f).is_symlink() and (root / f).stat().st_size > 0
    assert (root / 'LICENSE').read_bytes() == (BASE.parent / 'LICENSE').read_bytes()
    start = (root / 'START.html').read_text()
    assert 'type="module"' not in start and 'file:///' not in start and '/workspace/' not in start
    assert 'https://github.com/' not in start
    assert 'Miramenta-Camera.html' in start
    camera = (root / 'Miramenta-Camera.html').read_text()
    assert 'data-edition="offline"' in camera and 'id="preset"' in camera
    assert 'type="module"' not in camera and 'id="share"' not in camera
    assert '127.0.0.1' not in camera and '/workspace/' not in camera and 'file:///' not in camera
    assert not re.search(r'<(?:script|link|img|video)\b[^>]*(?:href|src)="(?:https?:|/)', camera, re.I)
    data = root / '06_Timelines'

    def table(name):
        with (data / name).open(encoding='utf-8-sig') as f:
            return list(csv.reader(f))[1:]

    src = table('Sources.csv')
    assert len(src) == len(sources)
    for row, (key, s) in zip(src, sources.items(), strict=True):
        assert row[0] == media(key).relative_to(KIT).as_posix() and row[0] in files
        assert '05_Blender/' + row[2] in files
        assert list(map(int, row[4:])) == [s.first, s.first + s.frames, 0, s.frames, 24]
    cuts = table('Cut-list.csv')
    assert {r[0] for r in cuts} == set(edits)
    for name, ed in edits.items():
        rows = [r for r in cuts if r[0] == name]
        assert len(rows) == len(ed.shots) + int(ed.cue is not None)
        for row, (dst, key, first, n) in zip(rows[: len(ed.shots)], ed.clips(), strict=True):
            assert row[1] == 'V1' and row[2] == str(media(key).relative_to(KIT))
            assert list(map(int, row[3:9])) == [first, first + n, dst, dst + n, n, 24]
        if ed.cue is not None:
            sound = rows[-1]
            assert sound[1] == 'A1' and int(sound[-1]) == ed.cue * 2000
            assert sound[2] == str(ed.soundtrack(name).relative_to(KIT))
        otio = json.loads((data / (name + '.otio')).read_text())
        clips = [clip for track in otio['tracks']['children'] for clip in track['children']]
        for c, row in zip(clips, rows, strict=True):
            ref = c['media_references'][c['active_media_reference_key']]['target_url']
            assert ref == '../' + row[2] and row[2] in files
            for field, i in [('start_time', 3), ('duration', 7)]:
                t = c['source_range'][field]
                assert t['value'] * 24 == int(row[i]) * t['rate']
    print(f'{len(index.files)} links. {len(src)} sources. {len(cuts)} references in {len(edits)} edits.')


def check_workshop(root):
    shorts = json.loads((BASE.parent / 'studio/sequence/edits.json').read_text())
    assert len(shorts) == 18
    workshop = root / '08_Sequence'
    for path in (workshop / 'index.html', root / '09_Pan/Miramenta-Pan.html'):
        content = path.read_text()
        assert '/workspace/' not in content and '127.0.0.1' not in content
        assert not re.search(r'<(?:script|link|img|video)\b[^>]*(?:href|src)="(?:https?:|/)', content, re.I)
    with fitz.open(workshop / 'Worksheet.pdf') as doc:
        assert len(doc) == 1 and '採用理由' in doc[0].get_text()
        assert max(b[3] for b in doc[0].get_text('blocks')) * MM < 287
    with fitz.open(root / '09_Pan/Miramenta-Pan-Examples.pdf') as doc:
        assert len(doc) == 4 and '17コマ' in doc[2].get_text()
    with (workshop / 'Cut-list.csv').open(encoding='utf-8-sig') as f:
        rows = list(csv.reader(f))[1:]
    assert len(rows) == 7 * 18
    for ed in shorts:
        slug = ed['slug']
        file = workshop / (slug + '.mp4')
        assert hashlib.sha256(file.read_bytes()).hexdigest()[:12] == ed['fullRevision']
        parts = [r for r in rows if r[0] == slug]
        assert len(parts) == 7 and int(parts[-1][-1]) == ed['cue'] * 2000
        obj = json.loads((workshop / (slug + '.otio')).read_text())
        clips = [c for tr in obj['tracks']['children'] for c in tr['children']]
        for c, row in zip(clips, parts, strict=True):
            src = c['media_references'][c['active_media_reference_key']]['target_url']
            assert (workshop / src).resolve() == (root / row[2]).resolve()
            assert (root / row[2]).is_file()
            for field, i in [('start_time', 3), ('duration', 7)]:
                t = c['source_range'][field]
                assert t['value'] * 24 == int(row[i]) * t['rate']


def check(root, pack):
    if pack:
        # Preserve the same links in the source tree and the extracted folder.
        note = (BASE / 'docs/kit.md').read_text()
        note = note.replace('(../../public/studio/', '(').replace('(../../LICENSE)', '(LICENSE)')
        (root / 'README.md').write_text(note)
    paths = [p for p in root.rglob('*') if p.is_file() and p.relative_to(root).as_posix() != 'SHA256SUMS']
    counts = Counter(p.suffix for p in paths)
    assert counts == Counter(
        {'.mp4': 42, '.wav': 8, '.otio': 34, '.blend': 4, '.csv': 19, '.pdf': 8, '.html': 5, '.md': 1, '': 1}
    ), counts
    check_pdf(root)
    check_workshop(root)
    check_lists(root, {p.relative_to(root).as_posix() for p in paths})
    checksums = ''.join(
        hashlib.sha256(p.read_bytes()).hexdigest() + '  ' + p.relative_to(root).as_posix() + '\n'
        for p in sorted(paths, key=lambda p: p.relative_to(root).as_posix())
    )
    if pack:
        (root / 'SHA256SUMS').write_bytes(checksums.encode())
    assert (root / 'SHA256SUMS').read_bytes() == checksums.encode()
    print('PASS ·', len(paths), 'checksums plus SHA256SUMS')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('folder', nargs='?', type=Path, default=KIT)
    parser.add_argument(
        '--pack', action='store_true', help='install README and generate checksums in the build folder'
    )
    args = parser.parse_args()
    if args.pack:
        assert args.folder.resolve() == KIT.resolve()
    check(args.folder, args.pack)
