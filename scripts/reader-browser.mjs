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
