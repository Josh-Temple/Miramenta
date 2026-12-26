import assert from 'node:assert/strict';
import fs from 'node:fs';
import { withReader, inspectWorkbook } from './reader-browser.mjs';

const film = process.argv.includes('--film');
const path =
  process.argv.slice(2).find((arg) => arg !== '--film') ||
  (film ? 'Miramenta-Film.pdf' : 'Miramenta-Workbook.pdf');
assert.ok(path.endsWith('.pdf'), 'Choose a .pdf output file');
await withReader(async (page) => {
  const ids = await inspectWorkbook(page, film ? '/film/' : '/book/');
  // Chromium expands WebP into lossless RGB in a PDF. Encode each original
  // photograph once as a high-quality JPEG at native resolution. Leave all
  // vector illustrations, annotations, text and internal links intact.
  await page.evaluate(async () => {
    const converted = new Map();
    for (const img of document.images) {
      if (!/\.(webp|avif)$/i.test(img.src)) continue;
      if (!converted.has(img.src)) {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        converted.set(img.src, canvas.toDataURL('image/jpeg', 0.94));
      }
      img.src = converted.get(img.src);
      await img.decode();
    }
  });
  const pdf = await page.pdf({ printBackground: true, preferCSSPageSize: true, tagged: true, outline: true });
  fs.writeFileSync(path, pdf);
  console.log(`[miramenta:book] ${ids.length} sheets · ${(pdf.length / 1e6).toFixed(2)} MB · ${path}`);
});
