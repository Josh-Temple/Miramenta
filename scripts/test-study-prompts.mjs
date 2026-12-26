import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const all = JSON.parse(readFileSync('data/entries.json', 'utf8'));
export const studies = all.filter((e) => e.study);
const byId = new Map(all.map((e) => [e.id, e]));
const guard = {
  'CN-021': [/centered (ring|lifebuoy)/, /static (view|camera)|arch\b/],
  'CN-025': [/window frame/, /lamp[ -]?post|sky/],
  'CN-033': [/look(?:s|ing) right/, /facing left|looking left|left-facing/],
  'PH-003': [/cheek/, /sphere|ball\b/],
};

// Derive expectations from the editorial data without importing the composer.
// A single technique on its own keeps the original example in the atlas.
export function checkStudyOutput(owner, ids, target, beforeIds, prompt, avoid) {
  const { study, id } = owner;
  const parts = [study.subject];
  const hints = new Set();
  for (const key of ids) {
    const words = study.modifiers?.[key] ?? byId.get(key).promptVocabulary;
    const a = beforeIds.includes(key);
    parts.push(
      target === 'image'
        ? a
          ? words.beforeImagePrompt
          : words.imagePrompt
        : a
          ? words.beforeVideoPrompt
          : words.videoPrompt,
    );
    if (!a) for (const hint of words.negativeHints) hints.add(hint);
  }
  assert.equal(prompt, parts.join(', '), id);
  assert.equal(avoid, [...hints].join(', '), id);
  if (guard[id]) {
    assert.match(prompt, guard[id][0], id);
    assert.doesNotMatch(prompt, guard[id][1], id);
  }
  if (id === 'CN-021' && target === 'video') {
    assert.match(prompt, beforeIds.includes(id) ? /dolly back from 4 to 5\.6 m/ : /push from 4 to 2\.4 m/);
  }
}

export async function checkPresets(page) {
  const presets = page.locator('.presets button');
  await presets.first().waitFor();
  assert.equal(await presets.count(), studies.length);
  for (const owner of studies) {
    const { study } = owner;
    await presets.filter({ hasText: study.titleJa }).click();
    const ids = await page
      .locator('.axis select')
      .evaluateAll((nodes) => nodes.map((n) => n.value).filter(Boolean));
    assert.deepEqual([...ids].sort(), [...study.ids].sort());
    for (const target of ['image', 'video']) {
      await page.getByRole('button', { name: target === 'image' ? '画像' : '動画', exact: true }).click();
      const check = async (before) => {
        const [prompt, avoid = ''] = await page.locator('.builder-result .prompt p').allTextContents();
        checkStudyOutput(owner, ids, target, before, prompt, avoid);
      };
      await check([]);
      for (const [i, key] of ids.entries()) {
        const btn = page.locator('.axis-options').nth(i).locator('button');
        const modifier = study.modifiers?.[key];
        if (modifier)
          assert.deepEqual(await btn.allTextContents(), [
            'A　' + modifier.beforeLabel,
            'B　' + modifier.afterLabel,
          ]);
        await btn.first().click();
        await check([key]);
        await btn.last().click();
        await check([]);
      }
    }
  }
}
