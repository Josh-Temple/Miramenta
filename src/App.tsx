import { useEffect, useMemo, useState } from 'react';
import { ENTRIES } from './data/entries';
import {
  DISCIPLINE_META,
  FRAGMENTA_SISTER,
  type DisciplineId,
  type MiramentaEntry,
} from './data/schema';
import { SchematicPlate } from './components/SchematicPlate';
import { PromptComboBuilder } from './components/PromptComboBuilder';
import { EntryDetailView } from './components/EntryDetailView';

const DISCIPLINES: Array<'all' | DisciplineId> = [
  'all',
  'composition',
  'photography',
  'painting',
  'cinema',
];

function parseEntryIdFromPath(pathname: string): string | null {
  const match = /^\/entries\/([A-Za-z]{2}-\d{3})\/?$/.exec(pathname.trim());
  return match ? match[1].toUpperCase() : null;
}

export function App() {
  const [routeEntryId, setRouteEntryId] = useState<string | null>(() =>
    typeof window !== 'undefined' ? parseEntryIdFromPath(window.location.pathname) : null,
  );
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

  useEffect(() => {
    const onPopState = () => {
      setRouteEntryId(parseEntryIdFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateHome = () => {
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
    setRouteEntryId(null);
    document.title = 'Miramenta — Visual, Photo, Painting & Cinema Atlas';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateEntry = (id: string) => {
    const cleanId = id.toUpperCase();
    const targetPath = `/entries/${cleanId}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setRouteEntryId(cleanId);
    setSelectedId(cleanId);
    const found = ENTRIES.find((e) => e.id === cleanId);
    if (found) {
      document.title = `${found.id} ${found.titleJa} — Miramenta`;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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

  const routedEntry: MiramentaEntry | undefined = routeEntryId
    ? ENTRIES.find((e) => e.id === routeEntryId)
    : undefined;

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
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigateHome();
              }}
              className="flex items-baseline gap-2"
            >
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
        {routedEntry ? (
          <EntryDetailView
            entry={routedEntry}
            allEntries={ENTRIES}
            onNavigateHome={navigateHome}
            onNavigateEntry={navigateEntry}
          />
        ) : (
          <>
            {/* Hero */}
            <section className="border-b border-[var(--rule-strong)] pb-8">
              <p className="font-mono-code text-xs uppercase tracking-widest text-[var(--accent)]">
                Sister Atlas to Fragmenta NEXT · Free &amp; Open Vocabulary
              </p>
              <h1 className="font-serif-editorial mt-2 text-3xl font-normal leading-tight md:text-4xl">
                絵画・写真・映画の「見方と画づくり」を、1変数で分解する。
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--muted)]">
                構図・写真・絵画・映画を
                <strong className="font-medium text-[var(--fg)]"> 1変数 Before/After</strong> と
                <strong className="font-medium text-[var(--fg)]"> 生成AI語彙（MCP対応）</strong>
                で分解するビジュアル図鑑。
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

            {/* Atlas Grid + Selected Specimen Quick Inspector */}
            <section className="grid gap-6 lg:grid-cols-12">
              <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
                {filteredEntries.map((entry) => {
                  const isSelected = activeEntry?.id === entry.id;
                  return (
                    <article
                      key={entry.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        if (typeof window !== 'undefined' && !window.matchMedia('(min-width: 1024px)').matches) {
                          navigateEntry(entry.id);
                          return;
                        }
                        setSelectedId(entry.id);
                        setAbMode('after');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          if (typeof window !== 'undefined' && !window.matchMedia('(min-width: 1024px)').matches) {
                            navigateEntry(entry.id);
                            return;
                          }
                          setSelectedId(entry.id);
                          setAbMode('after');
                        }
                      }}
                      className={`cursor-pointer border transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--fg)] ${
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
                        <p className="mt-2 line-clamp-1 text-xs leading-relaxed text-[var(--muted)]">
                          {entry.taglineJa}
                        </p>
                        <a
                          href={`/entries/${entry.id}`}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            navigateEntry(entry.id);
                          }}
                          className="mt-3 flex w-full items-center justify-between border-t border-[var(--rule)] pt-2 font-mono-code text-[11px] text-[var(--fg)] hover:text-[var(--accent)]"
                        >
                          <span>詳細・スライダー比較</span>
                          <span aria-hidden="true">→</span>
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Right: Quick 1-Variable A/B Inspector */}
              {activeEntry && (
                <aside className="lg:col-span-5">
                  <div className="sticky top-16 border border-[var(--rule-strong)] bg-[var(--surface)] p-5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono-code text-xs text-[var(--accent)]">
                        {activeEntry.id} · {DISCIPLINE_META[activeEntry.discipline].labelJa}
                      </span>
                      <a
                        href={`/entries/${activeEntry.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigateEntry(activeEntry.id);
                        }}
                        className="border border-[var(--rule-strong)] bg-[var(--fg)] px-2.5 py-0.5 font-mono-code text-[10px] text-[var(--inverse)] hover:opacity-90"
                      >
                        FULL SPEC &amp; X-RAY →
                      </a>
                    </div>

                    <h2 className="font-serif-editorial mt-2 text-2xl font-normal">
                      {activeEntry.titleJa}
                    </h2>
                    <p className="font-mono-code text-xs text-[var(--muted)]">
                      {activeEntry.titleEn}
                    </p>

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

                    <div className="mt-4 space-y-2.5 border-t border-[var(--rule)] pt-3">
                      <div className="border border-[var(--rule)] bg-[var(--canvas)] p-2.5">
                        <div className="flex items-center justify-between">
                          <span className="font-mono-code text-[10px] uppercase text-[var(--muted)]">
                            Image Prompt
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              copyText(
                                `img-${activeEntry.id}`,
                                activeEntry.promptVocabulary.imagePrompt,
                              )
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
                              copyText(
                                `vid-${activeEntry.id}`,
                                activeEntry.promptVocabulary.videoPrompt,
                              )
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
                  </div>
                </aside>
              )}
            </section>

            {/* 4-Axis Prompt Combo Builder */}
            <PromptComboBuilder entries={ENTRIES} />
          </>
        )}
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
            <a href="/sitemap.xml" className="hover:text-[var(--fg)]">
              sitemap.xml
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
