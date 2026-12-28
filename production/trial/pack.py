"""Make the local observer kit from an explicit allowlist. Never ship test data."""

import json
from hashlib import sha256
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

import openpyxl
import pymupdf

out = Path(__file__).resolve().parents[1] / 'out'
root = out / 'trial-build'
data = json.loads((out / 'trial-test/plans.json').read_text())
paths = [
    'LICENSE',
    'Protocol.pdf',
    'Review.xlsx',
    'START.html',
    'candidate/Miramenta.html',
    'previous/Miramenta.html',
]
entries = {p: (root / p).read_bytes() for p in paths}
for name, edition in data['editions'].items():
    assert sha256(entries[name + '/Miramenta.html']).hexdigest() == edition['sha']
with pymupdf.open(root / 'Protocol.pdf') as f:
    assert len(f) == 7
    for i, page in enumerate(f):
        assert '記入後は非公開' in page.get_text() and '�' not in page.get_text()
        assert abs(page.rect.width * 25.4 / 72 - 210) < 0.4 and abs(page.rect.height * 25.4 / 72 - 297) < 0.4
book = openpyxl.load_workbook(root / 'Review.xlsx', data_only=True)
assert book['集計']['C3'].value == '未集計'
for sheet, cols, n in [
    ('試行', 'GHIJKLM', 40),
    ('聞き取り', 'BCDEF', 10),
    ('技術確認', 'ABCDEFGH', 12),
    ('許可範囲', 'ABCDEFGH', 12),
]:
    assert all(book[sheet][column + str(row)].value is None for column in cols for row in range(5, 5 + n))
entries['SHA256SUMS'] = ''.join(
    sha256(content).hexdigest() + '  ' + p + '\n' for p, content in entries.items()
).encode()
zipfile = out / 'Miramenta-Field-Trials-0.3.0.zip'
with ZipFile(zipfile, 'w', ZIP_DEFLATED, compresslevel=8) as z:
    for p, payload in entries.items():
        z.writestr('Miramenta-Field-Trials/' + p, payload)
with ZipFile(zipfile, 'r') as z:
    assert z.testzip() is None and len(z.infolist()) == 7
    for p, payload in entries.items():
        assert z.read('Miramenta-Field-Trials/' + p) == payload
print('PASS', zipfile.name, zipfile.stat().st_size, sha256(zipfile.read_bytes()).hexdigest())
