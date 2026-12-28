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
    pan = BASE / 'out/pan'
    expected['Miramenta-Pan.html'] = (pan / 'Miramenta-Pan.html').read_bytes()
    with pymupdf.open() as book:
        for i in range(1, 5):
            name = f'Pan-{i}'
            expected[f'02_Pan/{name}.csv'] = (pan / (name + '.csv')).read_bytes()
            with pymupdf.open(pan / (name + '.pdf')) as doc:
                assert len(doc) == 1 and '試写・引き継ぎ' in doc[0].get_text()
                book.insert_pdf(doc)
        data = book.tobytes(garbage=4, deflate=True, no_new_id=True)
        expected['Miramenta-Pan-Examples.pdf'] = data
        (pan / 'Miramenta-Pan-Examples.pdf').write_bytes(data)
    expected['README.txt'] = (BASE / 'docs/camera-readme.txt').read_bytes()
    expected['SHA256SUMS'] = ''.join(
        f'{sha256(data).hexdigest()}  {key}\n' for key, data in sorted(expected.items())
    ).encode()
    with ZipFile(OUT, 'w') as archive:
        for name, data in sorted(expected.items()):
            entry = ZipInfo(ROOT + name, date_time=(2026, 12, 28, 0, 0, 0))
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
