"""Place both copies of the pan sheets in the same order, with identical data."""
from shutil import copyfile
import pymupdf
from cuts import KIT, OUT

pan = OUT / 'pan'
folder = KIT / '09_Pan'
folder.mkdir(parents=True, exist_ok=True)
copyfile(pan / 'Miramenta-Pan.html', folder / 'Miramenta-Pan.html')
with pymupdf.open() as book:
    for i in range(1, 5):
        name = f'Pan-{i}'
        copyfile(pan / (name + '.csv'), folder / (name + '.csv'))
        with pymupdf.open(pan / (name + '.pdf')) as doc:
            assert len(doc) == 1 and '試写・引き継ぎ' in doc[0].get_text()
            assert '許容幅内のコマ' in doc[0].get_text()
            if i == 3:
                assert all(x in doc[0].get_text() for x in ('F007 と F008', '17コマ', '該当なし'))
            book.insert_pdf(doc)
    data = book.tobytes(garbage=4, deflate=True, no_new_id=True)
    for dest in (folder, pan):
        (dest / 'Miramenta-Pan-Examples.pdf').write_bytes(data)
print('PASS four A4 pan sheets and CSVs')
