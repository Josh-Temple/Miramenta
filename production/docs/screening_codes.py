"""Draw vector QR codes and read the finished instructor sheet back at print scale."""

import json
from pathlib import Path
import sys

import numpy as np
import pymupdf
import qrcode
import zxingcpp


def draw(url):
    qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_Q, border=4)
    qr.add_data(url)
    matrix = qr.get_matrix()
    n = len(matrix)
    # Keep the four-module paper margin. Join dark runs to avoid hairlines.
    path = []
    for y, row in enumerate(matrix):
        start = None
        for x, dark in enumerate(row):
            if dark and start is None:
                start = x
            if not dark and start is not None:
                path.append(f'M{start} {y}H{x}v1H{start}Z')
                start = None
    return f'<svg aria-hidden="true" viewBox="0 0 {n} {n}"><path d="{"".join(path)}"/></svg>'


def verify(path, urls):
    with pymupdf.open(path) as pdf:
        assert len(pdf) == 2
        for page in pdf:
            assert abs(page.rect.width - 595) < 2 and abs(page.rect.height - 842) < 2
        instructor, cards = pdf[0], pdf[1]
        links = instructor.get_links()
        for expected in urls:
            targets = [item for item in links if item.get('uri') == expected]
            assert targets and any(item['from'].width > 220 for item in targets), expected
        assert not cards.get_links()
        text = cards.get_text()
        assert text.count('何が起きたと思いましたか') == 2
        for word in ('封筒', '視線', '列車', '時計', '手渡し', '別れ', 'F096', '窓口'):
            assert word not in text
        for dpi in (120, 180, 300):
            pix = instructor.get_pixmap(dpi=dpi, colorspace=pymupdf.csGRAY)
            ras = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width)
            codes = zxingcpp.read_barcodes(ras, formats=zxingcpp.BarcodeFormat.QRCode)
            assert len(codes) == 6 and {c.text for c in codes} == set(urls), (dpi, len(codes))
            for code in codes:
                # A decoded symbol must sit in the clickable area for that exact film.
                point = code.position.top_left
                pt = pymupdf.Point(point.x * 72 / dpi, point.y * 72 / dpi)
                assert any(pt in link['from'] and link['uri'] == code.text for link in links)
        print('PASS · six film links and codes at 120/180/300 dpi · two neutral response cards')


if __name__ == '__main__':
    if not __debug__:
        raise RuntimeError('Assertions must be enabled')
    targets = json.load(sys.stdin)
    assert len(set(targets)) == len(targets) == 6
    if len(sys.argv) == 1:
        json.dump([draw(url) for url in targets], sys.stdout)
    else:
        verify(Path(sys.argv[1]), targets)
