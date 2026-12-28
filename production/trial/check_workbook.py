"""Verify that the shipped template is blank. Optionally compare a local recalculation engine with JS."""

import argparse
import json
import subprocess
from pathlib import Path

from openpyxl import load_workbook

out = Path(__file__).resolve().parents[1] / 'out'
tests = out / 'trial-test'
source = out / 'trial-build/Review.xlsx'
plans = json.loads((tests / 'plans.json').read_text())['plans']
fixtures = json.loads((tests / 'generated-fixtures.json').read_text())
base = load_workbook(source)
assert len(base.sheetnames) == 8 and not base._external_links
log = base['試行']
assert len(log.data_validations.dataValidation) == 6
for r, p in enumerate(plans, 5):
    assert log[f'A{r}'].value == p['key']
    assert all(not log.cell(r, c).protection.locked and log.cell(r, c).value is None for c in range(7, 14))
    assert all(log.cell(r, c).data_type == 'f' for c in [14, 15])
assert all(base.worksheets[i].cell(5, 1).value is None for i in (6, 7))
assert load_workbook(source, data_only=True)['集計']['C3'].value == '未集計'
print('PASS · macro-free blank form, slots, input validation and pending state', flush=True)


def run(executable):
    for i, fixture in enumerate(fixtures):
        template = load_workbook(source)
        observe = template['試行']
        for r, p in enumerate(plans, 5):
            v = fixture['records'].get(p['key'])
            if v is None:
                continue
            for c, val in enumerate([v['state'], v['seconds'], *v['answers'], v['issue'], v['note']], 7):
                observe.cell(r, c).value = val
        inp = tests / f'generated-{i}.xlsx'
        dest = tests / f'checked-{i}.xlsx'
        template.save(inp)
        dest.unlink(missing_ok=True)
        subprocess.run(
            [executable, 'recalculate', '--input', str(inp), '--output', str(dest)],
            check=True,
            stdout=subprocess.DEVNULL,
        )
        file = load_workbook(dest, data_only=True)
        for s in file:
            assert not any(c.data_type == 'e' for rr in s for c in rr), s.title
        summary = fixture['summary']
        sheet = file['集計']
        assert sheet['C3'].value == summary['status'], (i, sheet['C3'].value, summary['status'])
        for r, row in enumerate(summary['rows'], 6):
            expected = [
                row['count'],
                row['before'] if row['count'] else None,
                row['after'] if row['count'] else None,
                row['n'],
                row['oldTime'],
                row['newTime'],
                row['diff'],
                {True: '到達', False: '要改善', None: '保留'}[row['pass']],
            ]
            obtained = [sheet.cell(r, c).value for c in range(2, 10)]
            assert obtained == expected, (i, r, obtained, expected)
        print('PASS · simulated set', i, flush=True)


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('--dsoffice')
    args = cli.parse_args()
    if args.dsoffice:
        run(args.dsoffice)
