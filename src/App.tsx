import { useMemo, useState } from 'react';
import { ENTRIES } from './data/entries';
import {
  DISCIPLINE_META,
  FRAGMENTA_SISTER,
  type DisciplineId,
  type MiramentaEntry,
} from './data/schema';
import { SchematicPlate } from './components/SchematicPlate';
import { PromptComboBuilder } from './components/PromptComboBuilder';

const DISCIPLINES: Array<'all' | DisciplineId> = [
  'all',
  'composition',
  'photography',
  'painting',
  'cinema',
];

export function App() {
  const [activeDiscipline, setActiveDiscipline] = useState<'all' | DisciplineId>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(ENTRIES[0]?.id ?? '');
  const [abMode, setAbMode] = useState<'before' | 'after'>('after');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    }
    return 'light';
  });
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('miramenta-theme', next);
    } catch {
      // ignore storage errors
    }
  };

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ENTRIES.filter((entry) => {
      if (activeDiscipline !== 'all' && entry.discipline !== activeDiscipline) return false;
      if (!q) return true;
      return (
        entry.id.toLowerCase().includes(q) ||
        entry.titleJa.toLowerCase().includes(q) ||
        entry.titleEn.toLowerCase().includes(q) ||
        entry.taglineJa.toLowerCase().includes(q) ||
        entry.promptVocabulary.imagePrompt.toLowerCase().includes(q) ||
        entry.promptVocabulary.videoPrompt.toLowerCase().includes(q)
      );
    });
  }, [activeDiscipline, query]);

  const activeEntry: MiramentaEntry | undefined =
    ENTRIES.find((e) => e.id === selectedId) ?? filteredEntries[0] ?? ENTRIES[0];

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="min-h-dvh bg-[var(--canvas)] text-[var(--fg)]">
      {/* Top Sister Switcher & Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--rule-strong)] bg-[var(--canvas)]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6">
          <div className="flex items-center gap-4">
            <a href="/" className="flex items-baseline gap-2">
              <span className="font-serif-editorial text-lg tracking-tight">Miramenta</span>
              <span className="font-mono-code text-[10px] uppercase tracking-widest text-[var(--accent)]">
                Visual Atlas
              </span>
            </a>

            {/* Sister Site Switcher: Fragmenta <-> Miramenta */}
            <nav
              aria-label="Sister sites"
              className="inline-flex border border-[var(--rule-strong)] text-[11px] font-mono-code"
            >
              <a
                href={FRAGMENTA_SISTER.url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--cobalt-ink)] transition-colors"
                title={FRAGMENTA_SISTER.roleJa}
              >
                Fragmenta ↗
              </a>
              <span
                aria-current="page"
                className="border-l border-[var(--rule-strong)] bg-[var(--fg)] px-2.5 py-1 text-[var(--inverse)]"
              >
                Miramenta
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="/llms.txt"
              className="font-mono-code text-xs text-[var(--muted)] hover:text-[var(--fg)]"
            >
              llms.txt
            </a>
            <button
              type="button"
              data-theme={theme}
              onClick={toggleTheme}
              className="border border-[var(--rule-strong)] px-2.5 py-1 font-mono-code text-xs hover:bg-[var(--surface)]"
            >
              {theme === 'dark' ? 'LIGHT' : 'DARK'}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-10 px-4 py-8 md:px-6 md:py-12">
        {/* Hero */}
        <section className="border-b border-[var(--rule-strong)] pb-8">
          <p className="font-mono-code text-xs uppercase tracking-widest text-[var(--accent)]">
            Sister Atlas to Fragmenta NEXT · Free &amp; Open Vocabulary
          </p>
          <h1 className="font-serif-editorial mt-2 text-3xl font-normal leading-tight md:text-4xl">
            絵画・写真・映画の「見方と画づくり」を、1変数で分解する。
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[var(--muted)]">
            Miramenta は、構図・写真撮影技法・絵画手法・映画演出を
            <strong className="font-medium text-[var(--fg)]"> 1変数 Before/After 比較</strong> と
            <strong className="font-medium text-[var(--fg)]"> 画像・動画生成AI向け構造化語彙（MCP対応）</strong>
            で体系化するビジュアル図鑑です。Web UI とコード監査は姉妹サイト{' '}
            <a
              href={FRAGMENTA_SISTER.url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-[var(--cobalt-ink)] underline-offset-4 hover:text-[var(--cobalt-ink)]"
            >
              Fragmenta NEXT
            </a>{' '}
            と相互リンクで連携します。
          </p>
        </section>

        {/* Filter & Search Bar */}
        <section className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap border border-[var(--rule-strong)]">
            {DISCIPLINES.map((disc, idx) => {
              const active = activeDiscipline === disc;
              const label =
                disc === 'all'
                  ? `All (${ENTRIES.length})`
                  : `${DISCIPLINE_META[disc].labelJa} (${
                      ENTRIES.filter((e) => e.discipline === disc).length
                    })`;
              return (
                <button
                  key={disc}
                  type="button"
                  onClick={() => setActiveDiscipline(disc)}
                  className={`px-3 py-1.5 text-xs transition-colors ${
                    idx > 0 ? 'border-l border-[var(--rule)]' : ''
                  } ${
                    active
                      ? 'bg-[var(--fg)] text-[var(--inverse)]'
                      : 'bg-[var(--canvas)] text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--fg)]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="技法名・プロンプト語彙を検索..."
            className="w-full border border-[var(--rule-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--fg)] sm:w-64"
          />
        </section>

        {/* Atlas Grid + Selected Specimen Inspector */}
        <section className="grid gap-6 lg:grid-cols-12">
          {/* Left: Curated Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            {filteredEntries.map((entry) => {
              const isSelected = activeEntry?.id === entry.id;
              return (
                <article
                  key={entry.id}
                  onClick={() => {
                    setSelectedId(entry.id);
                    setAbMode('after');
                  }}
                  className={`cursor-pointer border transition-colors ${
                    isSelected
                      ? 'border-[var(--fg)] bg-[var(--surface)]'
                      : 'border-[var(--rule-strong)] bg-[var(--canvas)] hover:bg-[var(--surface)]'
                  }`}
                >
                  <div className="aspect-[16/9] border-b border-[var(--rule)] bg-drafting-grid">
                    <SchematicPlate diagramKey={entry.diagramKey} mode="after" />
                  </div>
                  <div className="p-4">
                    <div className="flex items-center justify-between gap-2 font-mono-code text-[11px]">
                      <span className="text-[var(--accent)]">{entry.id}</span>
                      <span className="text-[var(--muted)]">
                        {DISCIPLINE_META[entry.discipline].labelEn}
                      </span>
                    </div>
                    <h2 className="font-serif-editorial mt-1 text-base font-normal">
                      {entry.titleJa}
                    </h2>
                    <p className="font-mono-code text-[11px] text-[var(--muted)]">
                      {entry.titleEn}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
                      {entry.taglineJa}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Right: 1-Variable A/B Inspector */}
          {activeEntry && (
            <aside className="lg:col-span-5">
              <div className="sticky top-16 border border-[var(--rule-strong)] bg-[var(--surface)] p-5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono-code text-xs text-[var(--accent)]">
                    {activeEntry.id} · {DISCIPLINE_META[activeEntry.discipline].labelJa}
                  </span>
                  <span className="font-mono-code text-[10px] uppercase text-[var(--status-verified)]">
                    {activeEntry.status}
                  </span>
                </div>

                <h2 className="font-serif-editorial mt-1 text-2xl font-normal">
                  {activeEntry.titleJa}
                </h2>
                <p className="font-mono-code text-xs text-[var(--muted)]">
                  {activeEntry.titleEn}
                </p>

                {/* 1-Variable Toggle */}
                <div className="mt-4 border border-[var(--rule-strong)] bg-[var(--canvas)]">
                  <div className="grid grid-cols-2 border-b border-[var(--rule-strong)] font-mono-code text-[11px]">
                    <button
                      type="button"
                      onClick={() => setAbMode('before')}
                      className={`px-3 py-2 text-left transition-colors ${
                        abMode === 'before'
                          ? 'bg-[var(--fg)] text-[var(--inverse)]'
                          : 'text-[var(--muted)] hover:text-[var(--fg)]'
                      }`}
                    >
                      {activeEntry.singleVariableAB.beforeLabel}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAbMode('after')}
                      className={`border-l border-[var(--rule-strong)] px-3 py-2 text-left transition-colors ${
                        abMode === 'after'
                          ? 'bg-[var(--fg)] text-[var(--inverse)]'
                          : 'text-[var(--muted)] hover:text-[var(--fg)]'
                      }`}
                    >
                      {activeEntry.singleVariableAB.afterLabel}
                    </button>
                  </div>
                  <div className="aspect-[16/9]">
                    <SchematicPlate diagramKey={activeEntry.diagramKey} mode={abMode} />
                  </div>
                </div>

                <p className="mt-4 text-xs leading-relaxed text-[var(--fg)]">
                  {activeEntry.summaryJa}
                </p>

                <dl className="mt-4 space-y-2 border-t border-[var(--rule)] pt-3 text-xs">
                  <div>
                    <dt className="font-mono-code text-[10px] uppercase text-[var(--muted)]">
                      検証変数（1 Variable）
                    </dt>
                    <dd className="mt-0.5">{activeEntry.singleVariableAB.variable}</dd>
                  </div>
                  <div>
                    <dt className="font-mono-code text-[10px] uppercase text-[var(--muted)]">
                      視覚差
                    </dt>
                    <dd className="mt-0.5 text-[var(--muted)]">
                      {activeEntry.singleVariableAB.visualDiffJa}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono-code text-[10px] uppercase text-[var(--accent)]">
                      よくある失敗
                    </dt>
                    <dd className="mt-0.5 text-[var(--muted)]">
                      {activeEntry.singleVariableAB.commonFailureJa}
                    </dd>
                  </div>
                </dl>

                {/* Prompt Blocks */}
                <div className="mt-4 space-y-2.5 border-t border-[var(--rule)] pt-3">
                  <div className="border border-[var(--rule)] bg-[var(--canvas)] p-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono-code text-[10px] uppercase text-[var(--muted)]">
                        Image Prompt
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          copyText(`img-${activeEntry.id}`, activeEntry.promptVocabulary.imagePrompt)
                        }
                        className="font-mono-code text-[10px] underline hover:text-[var(--accent)]"
                      >
                        {copiedKey === `img-${activeEntry.id}` ? 'COPIED' : 'COPY'}
                      </button>
                    </div>
                    <p className="font-mono-code mt-1 text-[11px] leading-relaxed">
                      {activeEntry.promptVocabulary.imagePrompt}
                    </p>
                  </div>

                  <div className="border border-[var(--rule)] bg-[var(--canvas)] p-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono-code text-[10px] uppercase text-[var(--muted)]">
                        Video Prompt
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          copyText(`vid-${activeEntry.id}`, activeEntry.promptVocabulary.videoPrompt)
                        }
                        className="font-mono-code text-[10px] underline hover:text-[var(--accent)]"
                      >
                        {copiedKey === `vid-${activeEntry.id}` ? 'COPIED' : 'COPY'}
                      </button>
                    </div>
                    <p className="font-mono-code mt-1 text-[11px] leading-relaxed">
                      {activeEntry.promptVocabulary.videoPrompt}
                    </p>
                  </div>
                </div>

                {/* Fragmenta Sister Cross-Links */}
                {activeEntry.fragmentaLinks.length > 0 && (
                  <div className="mt-4 border-t border-[var(--rule)] pt-3">
                    <p className="font-mono-code text-[10px] uppercase tracking-wider text-[var(--cobalt-ink)]">
                      Related on Fragmenta NEXT
                    </p>
                    <ul className="mt-1.5 space-y-1.5">
                      {activeEntry.fragmentaLinks.map((link) => (
                        <li key={link.url + link.labelJa} className="text-xs">
                          <a
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium underline decoration-[var(--cobalt-ink)] underline-offset-2 hover:text-[var(--cobalt-ink)]"
                          >
                            {link.labelJa} ↗
                          </a>
                          <p className="text-[11px] text-[var(--muted)]">{link.relationJa}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </aside>
          )}
        </section>

        {/* 4-Axis Prompt Combo Builder */}
        <PromptComboBuilder entries={ENTRIES} />
      </main>

      <footer className="mt-12 border-t border-[var(--rule-strong)] py-6 text-xs text-[var(--muted)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 md:px-6">
          <p className="font-mono-code">
            Miramenta · MIT License · Copyright (c) 2026 Josh Temple
          </p>
          <div className="flex items-center gap-4 font-mono-code">
            <a
              href={FRAGMENTA_SISTER.url}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[var(--cobalt-ink)]"
            >
              Fragmenta NEXT (Web UI) ↗
            </a>
            <a href="/api/v1/catalog.json" className="hover:text-[var(--fg)]">
              API Catalog
            </a>
            <a href="/llms.txt" className="hover:text-[var(--fg)]">
              llms.txt
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
