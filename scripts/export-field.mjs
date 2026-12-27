import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { withReader, inspectNotes, preparePrintImages } from './reader-browser.mjs';

const out = process.argv[2] || 'Miramenta-Field.pdf';
assert.ok(out.endsWith('.pdf'), 'Choose a .pdf output file');
const entries = JSON.parse(readFileSync('data/entries.json', 'utf8'));

await withReader(async (page) => {
  await page.emulateMedia({ media: 'print' });
  await page.goto('/#field/print');
  await page.locator('[data-sheet="cover"]').waitFor();
  await preparePrintImages(page);
  const expected = ['cover', 'index-0', 'index-1', ...entries.map((e) => e.id)];
  const ids = await inspectNotes(page);
  assert.deepEqual(ids, expected);
  const pdf = await page.pdf({ printBackground: true, preferCSSPageSize: true, tagged: true, outline: true });
  const raw = pdf.toString('latin1');
  assert.equal(raw.match(/\/Type\s*\/Page\b/g)?.length, expected.length, 'Unintended page breaks');
  for (const { id } of entries) assert.ok(raw.includes('paper-' + id), 'Missing printed destination ' + id);
  writeFileSync(out, pdf);
  console.log(
    '[miramenta:field] ' + ids.length + ' sheets · ' + (pdf.length / 1e6).toFixed(2) + ' MB · ' + out,
  );
});
