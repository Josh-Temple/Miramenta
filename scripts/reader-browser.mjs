import fs from 'node:fs';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

export function launchBrowser() {
  const executablePath =
    process.env.CHROMIUM_PATH ||
    ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome'].find((name) =>
      fs.existsSync(name),
    );
  return chromium.launch({ executablePath });
}

// Use the production bundle, an ephemeral loopback port and an isolated browser profile.
export async function withReader(run) {
  const browser = await launchBrowser();
  let server;
  try {
    server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
    const baseURL = server.resolvedUrls.local[0];
    const page = await browser.newPage({ baseURL, locale: 'ja-JP', reducedMotion: 'reduce' });
    await run(page);
  } finally {
    await browser.close();
    await server?.close();
  }
}

// Read the sheet layout before exporting or testing. Extra paper would invalidate
// all subsequent page references. Do not hide overflowing content.
export async function inspectWorkbook(page, path = '/book/') {
  await page.emulateMedia({ media: 'print' });
  await page.goto(path);
  return page.evaluate(async () => {
    await document.fonts.ready;
    const sheets = [...document.querySelectorAll('.page')];
    const problems = [];
    for (const img of document.images) {
      if (!img.naturalWidth) problems.push('Missing ' + img.src);
    }
    for (const a of document.querySelectorAll('a[href^="#"]')) {
      const sheet = document.getElementById(a.hash.slice(1));
      if (!sheet) problems.push('No destination for ' + a.hash);
      const pg = a.querySelector('.pg');
      if (pg && Number(pg.textContent) !== sheets.indexOf(sheet) + 1)
        problems.push('Page reference ' + a.hash);
    }
    for (const sheet of sheets) {
      if (sheet.getBoundingClientRect().height > (297 * 96) / 25.4 || sheet.scrollWidth > sheet.clientWidth) {
        problems.push(sheet.id + ' exceeds A4');
      }
    }
    if (problems.length) throw Error(problems.join(', '));
    return sheets.map((sheet) => sheet.id);
  });
}

export async function preparePrintImages(page) {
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
}

// Notes also support a single printout with arbitrary settings. Check ink
// against the reserved footer space, not just page count after PDF conversion.
export async function inspectNotes(page) {
  return page.evaluate(async () => {
    await document.fonts.ready;
    const sheets = [...document.querySelectorAll('[data-sheet]')];
    if (!sheets.length) throw Error('Missing field notes');
    for (const sheet of sheets) {
      const id = sheet.dataset.sheet;
      await Promise.all(Array.from(sheet.querySelectorAll('img'), (image) => image.decode()));
      const foot = sheet.querySelector('.fn-paper-foot');
      const bounds = sheet.getBoundingClientRect();
      if (
        Math.abs(bounds.width - (210 * 96) / 25.4) > 1 ||
        bounds.height > (297 * 96) / 25.4 ||
        sheet.scrollWidth > sheet.clientWidth + 1 ||
        sheet.scrollHeight > sheet.clientHeight + 1
      )
        throw Error(id + ' exceeds A4');
      if (foot.getBoundingClientRect().top < foot.previousElementSibling.getBoundingClientRect().bottom + 4)
        throw Error(id + ' overlaps the footer');
      for (const el of sheet.querySelectorAll('.fn-lines>div, .fn-contents>div>a')) {
        if (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1)
          throw Error(id + ' writing area or index overflow');
      }
      for (const link of sheet.querySelectorAll('a[href^="#"]')) {
        const target = document.getElementById(link.hash.slice(1));
        if (!target) throw Error(id + ' missing ' + link.hash);
        const number = link.querySelector('b')?.textContent ?? link.textContent.match(/p\.(\d+)/)?.[1];
        if (number && Number(number) !== sheets.indexOf(target) + 1)
          throw Error(id + ' page reference ' + link.hash);
      }
    }
    return sheets.map((s) => s.dataset.sheet);
  });
}
