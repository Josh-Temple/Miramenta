"""Package the verified camera subset with two local tools, no video."""

from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

import pymupdf

from cuts import KIT

BASE = Path(__file__).resolve().parents[1]
OUT = BASE.parent / 'public/studio/Miramenta-Camera.zip'
ROOT = 'Miramenta-Camera/'
FILES = [
    'LICENSE',
    'Miramenta-Camera.html',
    'Miramenta-Camera-Examples.pdf',
    *(f'01_Harbour/CN-021-{key}-decoded.csv' for key in 'ABCD'),
    *(f'04_Charts/{name}.pdf' for name in ('01-Gauge', '02-Focus', '04-Take')),
]


def build():
    expected = {key: (KIT / key).read_bytes() for key in FILES}
    assert all(
        f'{sha256(data).hexdigest()}  {key}\n' in (KIT / 'SHA256SUMS').read_text()
        for key, data in expected.items()
    )
    for key in sorted((KIT / '09_Pan').iterdir()):
        filename = ('02_Pan/' if key.suffix == '.csv' else '') + key.name
        expected[filename] = key.read_bytes()
        assert f'{sha256(expected[filename]).hexdigest()}  09_Pan/{key.name}\n' in (KIT / 'SHA256SUMS').read_text()
    # Keep the observer form local. No individual trials enter the archive.
    folder = BASE / 'out/check'
    expected['03_Check/START.html'] = (folder / 'START.html').read_bytes()
    with pymupdf.open(folder / 'Protocol.pdf') as original, pymupdf.open() as book:
        assert len(original) == 5
        for i, page in enumerate(original):
            assert f'0{i + 1}' in page.get_text()
            assert abs(page.rect.width - 595) <= 2 and abs(page.rect.height - 842) <= 2
        assert 'F007' in original[2].get_text() and 'F008' in original[2].get_text()
        assert '137 px' not in original[3].get_text() and '17コマ' not in original[3].get_text()
        book.insert_pdf(original)
        expected['03_Check/Protocol.pdf'] = book.tobytes(garbage=4, deflate=True, no_new_id=True)
    expected['README.txt'] = (BASE / 'docs/camera-readme.txt').read_bytes()
    expected['SHA256SUMS'] = ''.join(
        f'{sha256(data).hexdigest()}  {key}\n' for key, data in sorted(expected.items())
    ).encode()
    with ZipFile(OUT, 'w') as archive:
        for name, data in sorted(expected.items()):
            entry = ZipInfo(ROOT + name, date_time=(2026, 12, 29, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    with ZipFile(OUT) as archive:
        assert archive.testzip() is None
        assert archive.namelist() == [ROOT + f for f in sorted(expected)]
        assert all(archive.read(ROOT + name) == data for name, data in expected.items())
    print(OUT.name, len(expected), 'files', OUT.stat().st_size, 'bytes')


if __name__ == '__main__':
    build()
