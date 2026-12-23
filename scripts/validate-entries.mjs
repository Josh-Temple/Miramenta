import fs from 'node:fs';
import path from 'node:path';

const VALID_DISCIPLINES = new Set(['composition', 'photography', 'painting', 'cinema']);
const VALID_STATUS = new Set(['verified', 'draft']);
const ID_PATTERN = /^(CP|PH|PT|CN)-\d{3}$/;

const entriesPath = path.resolve(process.cwd(), 'data/entries.json');
const entries = JSON.parse(fs.readFileSync(entriesPath, 'utf8'));

if (!Array.isArray(entries) || entries.length === 0) {
  throw new Error('data/entries.json must be a non-empty array');
}

const seenIds = new Set();
const seenSlugs = new Set();

for (const entry of entries) {
  if (!ID_PATTERN.test(entry.id || '')) {
    throw new Error(`Invalid entry id: ${entry.id}`);
  }
  if (seenIds.has(entry.id)) {
    throw new Error(`Duplicate entry id: ${entry.id}`);
  }
  seenIds.add(entry.id);

  if (!entry.slug || seenSlugs.has(entry.slug)) {
    throw new Error(`Missing or duplicate slug for ${entry.id}: ${entry.slug}`);
  }
  seenSlugs.add(entry.slug);

  if (!VALID_DISCIPLINES.has(entry.discipline)) {
    throw new Error(`Invalid discipline for ${entry.id}: ${entry.discipline}`);
  }
  if (!VALID_STATUS.has(entry.status)) {
    throw new Error(`Invalid status for ${entry.id}: ${entry.status}`);
  }
  for (const field of ['titleJa', 'titleEn', 'taglineJa', 'summaryJa']) {
    if (typeof entry[field] !== 'string' || !entry[field].trim()) {
      throw new Error(`Missing required text field ${field} on ${entry.id}`);
    }
  }
  const ab = entry.singleVariableAB;
  if (!ab || !ab.variable || !ab.beforeLabel || !ab.afterLabel || !ab.visualDiffJa) {
    throw new Error(`Incomplete singleVariableAB on ${entry.id}`);
  }
  const pv = entry.promptVocabulary;
  if (!pv || !pv.imagePrompt || !pv.videoPrompt || !Array.isArray(pv.negativeHints)) {
    throw new Error(`Incomplete promptVocabulary on ${entry.id}`);
  }
}

console.log(`[miramenta:validate] OK — ${entries.length} entries verified across ${VALID_DISCIPLINES.size} disciplines.`);
