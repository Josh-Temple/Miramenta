import assert from 'node:assert/strict';
import fs from 'node:fs';
import { withReader, inspectWorkbook, preparePrintImages } from './reader-browser.mjs';

const film = process.argv.includes('--film');
const path =
  process.argv.slice(2).find((arg) => arg !== '--film') ||
  (film ? 'Miramenta-Film.pdf' : 'Miramenta-Workbook.pdf');
assert.ok(path.endsWith('.pdf'), 'Choose a .pdf output file');
await withReader(async (page) => {
  const ids = await inspectWorkbook(page, film ? '/film/' : '/book/');
  await preparePrintImages(page);
  const pdf = await page.pdf({ printBackground: true, preferCSSPageSize: true, tagged: true, outline: true });
  fs.writeFileSync(path, pdf);
  console.log(`[miramenta:book] ${ids.length} sheets · ${(pdf.length / 1e6).toFixed(2)} MB · ${path}`);
});
