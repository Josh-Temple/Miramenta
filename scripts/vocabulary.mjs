import discovery from '../data/discovery.json' with { type: 'json' };
// Shared by the browser and the stateless MCP handler.
// Match narrow/full-width forms, hiragana/katakana and common ID dash variants.
const normalize = (value) =>
  value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/(\d)\s*°/g, '$1度')
    .replace(/[ァ-ヶ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60))
    .replace(/[‐‑–—−]/g, '-');

const byId = new Map();
for (const { ids, aliases } of discovery) {
  for (const id of ids) byId.set(id, [...new Set([...(byId.get(id) ?? []), ...aliases])]);
}
export function aliasesOf(id) {
  return byId.get(id) ?? [];
}
export function readingText(entry) {
  const ab = entry.singleVariableAB;
  const note = entry.fieldNote;
  const project = note?.project;
  return [
    ...aliasesOf(entry.id),
    entry.summaryJa,
    entry.practiceJa,
    note?.titleJa,
    note?.questionJa,
    ...(note?.searchJa ?? []),
    note?.decisionJa,
    note?.testJa,
    note?.alternativeJa,
    note?.roleJa,
    note?.kindJa,
    project?.crewJa,
    project?.setupJa,
    project?.compareJa,
    project?.limitJa,
    project?.reasonJa,
    project?.handoffJa,
    ab?.variable,
    ab?.fixedJa,
    ab?.beforeLabel,
    ab?.afterLabel,
    ab?.beforeAltJa,
    ab?.afterAltJa,
    ab?.visualDiffJa,
    ab?.commonFailureJa,
    entry.study?.titleJa,
    entry.study?.introJa,
    entry.study?.altJa,
    ...(entry.study?.inserts?.flatMap((shot) => [shot.titleJa, shot.altJa]) ?? []),
    ...(entry.study?.points?.flatMap((point) => [point.labelJa, point.textJa]) ?? []),
    entry.check?.questionJa,
    entry.check?.reasonJa,
    entry.motion?.noteJa,
    entry.motion?.labelA,
    entry.motion?.labelB,
    ...(entry.motion?.cues?.map((cue) => cue.textJa) ?? []),
  ].join(' ');
}

const queryTerms = (query) =>
  normalize(query)
    .replace(/[?。!]+$/, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

const key = (q) => queryTerms(q).join('');
// Show specific exercises for named topics only. General text searches remain
// scoped to the reader's selected discipline and the saved collection.
export function searchTools(query, discipline = 'all') {
  if (!['cinema', 'all'].includes(discipline)) return [];
  const q = key(query);
  if (!q) return [];
  return discovery.filter((item) => [item.titleJa, ...item.aliases].some((name) => key(name) === q));
}
export function searchEntries(entries, query, discipline = 'all') {
  const q = key(query);
  const filtered = entries.filter(
    (e) => (discipline === 'all' || e.discipline === discipline) && matchesEntry(e, query),
  );
  if (!q) return filtered;
  const rank = (e) => {
    const names = [e.id, e.titleJa, e.titleEn, e.readingJa].filter(Boolean).map(key);
    if (names.includes(q)) return 0;
    if (aliasesOf(e.id).some((a) => key(a) === q)) return 1;
    if (names.some((name) => name.includes(q))) return 2;
    return 3;
  };
  return filtered
    .map((e) => [rank(e), e])
    .sort(([a], [b]) => a - b)
    .map(([, e]) => e);
}
export function matchesTerm(term, query) {
  const text = normalize(
    [term.titleJa, term.titleEn, term.readingJa, term.definitionJa, term.tryJa].join(' '),
  );
  return queryTerms(query).every((part) => text.includes(part));
}

export function matchesEntry(entry, query) {
  const terms = queryTerms(query);
  if (!terms.length) return true;
  if (aliasesOf(entry.id).some((alias) => key(alias) === terms.join(''))) return true;
  const pv = entry.promptVocabulary;
  const text = normalize(
    [
      entry.id,
      entry.id.replace('-', ''),
      entry.readingText ?? readingText(entry),
      entry.titleJa,
      entry.readingJa,
      entry.titleEn,
      entry.taglineJa,
      entry.slug,
      entry.discipline,
      ...(entry.keywords ?? []),
      ...(pv?.keyParameters ?? []),
      ...(pv?.negativeHints ?? []),
      pv?.imagePrompt,
      pv?.videoPrompt,
      pv?.beforeImagePrompt,
      pv?.beforeVideoPrompt,
    ].join(' '),
  );
  return terms.every((term) => text.includes(term));
}

// A study can adapt another technique to its own scene. Resolve by the
// selected pair of IDs so the reader and MCP agree regardless of ID order.
export function studyModifier(entries, id) {
  return entries.find((item) => item.study?.modifiers?.[id])?.study.modifiers[id];
}

export function composeVisualPrompt(entries, subject, target, beforeIds = []) {
  const parts = [subject.trim()];
  const avoid = new Set();
  for (const entry of entries) {
    const before = beforeIds.includes(entry.id);
    const prompts = studyModifier(entries, entry.id) ?? entry.promptVocabulary;
    if (target === 'video') parts.push(before ? prompts.beforeVideoPrompt : prompts.videoPrompt);
    else parts.push(before ? prompts.beforeImagePrompt : prompts.imagePrompt);
    // Negative hints apply only to B. A may intentionally show that condition.
    if (!before) for (const hint of prompts.negativeHints) avoid.add(hint);
  }
  return {
    target,
    appliedIds: entries.map((entry) => entry.id),
    prompt: parts.filter(Boolean).join(', '),
    negativeHints: [...avoid],
  };
}
