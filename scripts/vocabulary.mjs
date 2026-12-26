// Shared by the browser and the stateless MCP handler.
// Match narrow/full-width forms, hiragana/katakana and common ID dash variants.
const normalize = (value) =>
  value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60))
    .replace(/[‐‑–—−]/g, '-');

export function readingText(entry) {
  const ab = entry.singleVariableAB;
  return [
    entry.summaryJa,
    entry.practiceJa,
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

const queryTerms = (query) => normalize(query).trim().split(/\s+/).filter(Boolean);

export function matchesTerm(term, query) {
  const text = normalize(
    [term.titleJa, term.titleEn, term.readingJa, term.definitionJa, term.tryJa].join(' '),
  );
  return queryTerms(query).every((part) => text.includes(part));
}

export function matchesEntry(entry, query) {
  const terms = queryTerms(query);
  if (!terms.length) return true;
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

export function composeVisualPrompt(entries, subject, target, beforeIds = []) {
  const parts = entries.map((entry) => {
    const before = beforeIds.includes(entry.id);
    const prompts = entry.promptVocabulary;
    return target === 'video'
      ? before
        ? prompts.beforeVideoPrompt
        : prompts.videoPrompt
      : before
        ? prompts.beforeImagePrompt
        : prompts.imagePrompt;
  });
  // Negative hints describe the B version. They can explicitly contradict A.
  const negativeHints = [
    ...new Set(
      entries.flatMap((entry) => (beforeIds.includes(entry.id) ? [] : entry.promptVocabulary.negativeHints)),
    ),
  ];
  return {
    target,
    appliedIds: entries.map((entry) => entry.id),
    prompt: [subject.trim(), ...parts].filter(Boolean).join(', '),
    negativeHints,
  };
}
