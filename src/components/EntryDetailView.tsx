import { useState } from 'react';
import {
  DISCIPLINE_META,
  type MiramentaEntry,
} from '../data/schema';
import { ComparisonStage } from './ComparisonStage';

interface EntryDetailViewProps {
  entry: MiramentaEntry;
  allEntries: MiramentaEntry[];
  onNavigateHome: () => void;
  onNavigateEntry: (id: string) => void;
}

export function EntryDetailView({
  entry,
  allEntries,
  onNavigateHome,
  onNavigateEntry,
}: EntryDetailViewProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const currentIdx = allEntries.findIndex((e) => e.id === entry.id);
  const prevEntry = currentIdx > 0 ? allEntries[currentIdx - 1] : null;
  const nextEntry =
    currentIdx >= 0 && currentIdx < allEntries.length - 1
      ? allEntries[currentIdx + 1]
      : null;

  // Suggest 3 companion entries from other disciplines for multi-axis combos
  const comboSuggestions = allEntries
    .filter((e) => e.discipline !== entry.discipline)
    .slice(0, 3);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const discMeta = DISCIPLINE_META[entry.discipline];

  return (
    <article className="space-y-8">
      {/* Breadcrumb & Specimen Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4 font-mono-code text-xs">
        <div className="flex items-center gap-2 text-[var(--muted)]">
          <button
            type="button"
            onClick={onNavigateHome}
            className="underline underline-offset-4 hover:text-[var(--fg)]"
          >
            ← Atlas
          </button>
          <span>/</span>
          <span>{discMeta.labelJa}</span>
          <span>/</span>
          <span className="text-[var(--accent)]">{entry.id}</span>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={`/api/v1/entries/${entry.id}.json`}
            target="_blank"
            rel="noopener noreferrer"
            className="border border-[var(--rule-strong)] px-2.5 py-1 text-[11px] text-[var(--muted)] hover:text-[var(--fg)]"
          >
            JSON Spec ↗
          </a>
        </div>
      </div>

      {/* Title Header */}
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2 font-mono-code text-xs">
          <span className="border border-[var(--rule-strong)] bg-[var(--surface)] px-2 py-0.5 text-[var(--accent)]">
            {entry.id}
          </span>
          <span className="text-[var(--muted)]">{discMeta.labelEn}</span>
          <span className="text-[var(--status-verified)] uppercase">· {entry.status}</span>
        </div>
        <h1 className="font-serif-editorial text-3xl font-normal leading-tight md:text-4xl">
          {entry.titleJa}
        </h1>
        <p className="font-mono-code text-sm text-[var(--muted)]">{entry.titleEn}</p>
        <p className="max-w-3xl pt-1 text-sm leading-relaxed text-[var(--fg)]">
          {entry.summaryJa}
        </p>
      </header>

      {/* Main Stage: Wipe Slider + 3-State X-RAY */}
      <section aria-label="1-Variable Before and After Comparison">
        <ComparisonStage entry={entry} />
      </section>

      {/* 1-Variable Experiment Spec (Diff vs Common Failure) */}
      <section className="grid gap-4 md:grid-cols-3">
        <div className="border border-[var(--rule-strong)] bg-[var(--surface)] p-4">
          <p className="font-mono-code text-[10px] uppercase tracking-wider text-[var(--muted)]">
            1-Variable Axis（固定条件と変化軸）
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[var(--fg)]">
            {entry.singleVariableAB.variable}
          </p>
        </div>

        <div className="border border-[var(--rule-strong)] bg-[var(--surface)] p-4">
          <p className="font-mono-code text-[10px] uppercase tracking-wider text-[var(--status-verified)]">
            Visual Effect（何がどう変わるか）
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[var(--fg)]">
            {entry.singleVariableAB.visualDiffJa}
          </p>
        </div>

        <div className="border border-[var(--rule-strong)] bg-[var(--surface)] p-4">
          <p className="font-mono-code text-[10px] uppercase tracking-wider text-[var(--accent)]">
            Common Anti-Pattern（よくある失敗）
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[var(--fg)]">
            {entry.singleVariableAB.commonFailureJa}
          </p>
        </div>
      </section>

      {/* AI Prompt Vocabulary Workbench */}
      <section className="border border-[var(--rule-strong)] bg-[var(--surface)] p-5 space-y-4">
        <div className="border-b border-[var(--rule)] pb-3">
          <p className="font-mono-code text-xs uppercase tracking-widest text-[var(--accent)]">
            Structured AI Prompt Vocabulary
          </p>
          <h2 className="font-serif-editorial mt-1 text-xl font-normal">
            静止画AI・動画AIでの書き分け仕様
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="border border-[var(--rule-strong)] bg-[var(--canvas)] p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-code text-xs uppercase text-[var(--muted)]">
                Image Generation Prompt
              </span>
              <button
                type="button"
                onClick={() => copyText('image', entry.promptVocabulary.imagePrompt)}
                className="border border-[var(--rule-strong)] px-2.5 py-0.5 font-mono-code text-[11px] hover:bg-[var(--fg)] hover:text-[var(--inverse)]"
              >
                {copiedKey === 'image' ? 'COPIED' : 'COPY'}
              </button>
            </div>
            <p className="font-mono-code mt-2.5 text-xs leading-relaxed text-[var(--fg)]">
              {entry.promptVocabulary.imagePrompt}
            </p>
          </div>

          <div className="border border-[var(--rule-strong)] bg-[var(--canvas)] p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-code text-xs uppercase text-[var(--muted)]">
                Video Generation Prompt
              </span>
              <button
                type="button"
                onClick={() => copyText('video', entry.promptVocabulary.videoPrompt)}
                className="border border-[var(--rule-strong)] px-2.5 py-0.5 font-mono-code text-[11px] hover:bg-[var(--fg)] hover:text-[var(--inverse)]"
              >
                {copiedKey === 'video' ? 'COPIED' : 'COPY'}
              </button>
            </div>
            <p className="font-mono-code mt-2.5 text-xs leading-relaxed text-[var(--fg)]">
              {entry.promptVocabulary.videoPrompt}
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 border-t border-[var(--rule)] pt-4">
          <div>
            <p className="font-mono-code text-[10px] uppercase tracking-wider text-[var(--muted)]">
              Key Technical Parameters
            </p>
            <ul className="mt-2 space-y-1 font-mono-code text-xs text-[var(--fg)]">
              {entry.promptVocabulary.keyParameters.map((param) => (
                <li key={param}>• {param}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-mono-code text-[10px] uppercase tracking-wider text-[var(--accent)]">
              Negative Hints（避けるべき指定・失敗パターン）
            </p>
            <ul className="mt-2 space-y-1 font-mono-code text-xs text-[var(--muted)]">
              {entry.promptVocabulary.negativeHints.map((hint) => (
                <li key={hint}>× {hint}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Cross-Links: Companion Axes & Fragmenta NEXT */}
      <section className="grid gap-4 md:grid-cols-2">
        <div className="border border-[var(--rule-strong)] bg-[var(--canvas)] p-4">
          <p className="font-mono-code text-[10px] uppercase tracking-wider text-[var(--muted)]">
            Cross-Discipline Companions（掛け合わせ候補）
          </p>
          <ul className="mt-3 space-y-2">
            {comboSuggestions.map((comp) => (
              <li key={comp.id}>
                <button
                  type="button"
                  onClick={() => onNavigateEntry(comp.id)}
                  className="text-left group"
                >
                  <span className="font-mono-code text-xs text-[var(--accent)]">
                    {comp.id}
                  </span>{' '}
                  <span className="text-xs font-medium group-hover:underline">
                    {comp.titleJa}
                  </span>
                  <p className="text-[11px] text-[var(--muted)]">{comp.taglineJa}</p>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="border border-[var(--rule-strong)] bg-[var(--canvas)] p-4">
          <p className="font-mono-code text-[10px] uppercase tracking-wider text-[var(--cobalt-ink)]">
            Sister Connection · Fragmenta NEXT
          </p>
          <ul className="mt-3 space-y-2.5">
            {entry.fragmentaLinks.map((link) => (
              <li key={link.url + link.labelJa}>
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium underline decoration-[var(--cobalt-ink)] underline-offset-2 hover:text-[var(--cobalt-ink)]"
                >
                  {link.labelJa} ↗
                </a>
                <p className="mt-0.5 text-[11px] text-[var(--muted)]">{link.relationJa}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Prev / Next Specimen Footer Nav */}
      <nav
        aria-label="Adjacent entries"
        className="grid grid-cols-2 gap-3 border-t border-[var(--rule-strong)] pt-6"
      >
        <div>
          {prevEntry && (
            <button
              type="button"
              onClick={() => onNavigateEntry(prevEntry.id)}
              className="w-full border border-[var(--rule-strong)] bg-[var(--surface)] p-3 text-left hover:bg-[var(--raised)]"
            >
              <span className="block font-mono-code text-[10px] text-[var(--muted)]">
                ← PREV · {prevEntry.id}
              </span>
              <span className="mt-0.5 block text-xs font-medium">{prevEntry.titleJa}</span>
            </button>
          )}
        </div>
        <div>
          {nextEntry && (
            <button
              type="button"
              onClick={() => onNavigateEntry(nextEntry.id)}
              className="w-full border border-[var(--rule-strong)] bg-[var(--surface)] p-3 text-right hover:bg-[var(--raised)]"
            >
              <span className="block font-mono-code text-[10px] text-[var(--muted)]">
                NEXT · {nextEntry.id} →
              </span>
              <span className="mt-0.5 block text-xs font-medium">{nextEntry.titleJa}</span>
            </button>
          )}
        </div>
      </nav>
    </article>
  );
}
