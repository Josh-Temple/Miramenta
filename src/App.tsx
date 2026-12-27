import { ReaderLink } from './components/ReaderLink';
import { lazy, Suspense, useLayoutEffect, useState } from 'react';
import { assetPath, standalone } from './data/edition';
import { BY_ID, STUDIES } from './data/entries';
import { FRAGMENTA_SISTER } from './data/schema';
import { EntryDetailView } from './components/EntryDetailView';
import { Feature, Studies, StudyIndex } from './components/Studies';
import { Glossary } from './components/Glossary';
import { Gallery } from './components/Gallery';
import { Icon } from './components/Controls';

const Field = lazy(() => import('./components/field/Field'));
const Classroom = lazy(() => import('./components/film/Classroom'));
const Practice = lazy(() => import('./components/Practice'));
const PromptComboBuilder = lazy(() => import('./components/PromptComboBuilder'));

function readSaved(): string[] {
  try {
    const ids = JSON.parse(localStorage.getItem('miramenta-saved') || '[]');
    if (Array.isArray(ids)) return [...new Set<string>(ids.filter((id) => BY_ID.has(id)))];
  } catch {
    /* Storage may be unavailable. */
  }
  return [];
}

const title = 'Miramenta — 構図・写真・絵画・映画の技法図鑑';
const routes = [
  ['atlas', '技法図鑑', '/#atlas'],
  ['cinema', '映画教室', '/#cinema'],
  ['field', '現場ノート', '/#field'],
  ['studies', '作例研究', '/#studies'],
  ['practice', '見る練習', '/#practice'],
  ['builder', 'プロンプト作成', '/#builder'],
] as const;

export function App() {
  const [hash, setHash] = useState(location.hash);
  const [page, choice, recipe, mode] = hash.slice(1).split('?')[0].split('/');
  const entryId = standalone
    ? page === 'entry'
      ? choice
      : undefined
    : /^\/entries\/([a-z]{2}-\d{3})\/?$/i.exec(location.pathname)?.[1]?.toUpperCase();
  const entry = BY_ID.get(entryId ?? '');
  const active = entryId ? 'atlas' : page || 'atlas';
  const study = STUDIES.find((s) => s.id === choice);
  const fieldTitle = BY_ID.get(choice?.toUpperCase())?.fieldNote.titleJa;
  const [saved, setSaved] = useState<string[]>(readSaved);
  const [temporary, setTemporary] = useState(false);
  const [dark, setDark] = useState(() =>
    document.documentElement.dataset.theme
      ? document.documentElement.dataset.theme === 'dark'
      : matchMedia('(prefers-color-scheme: dark)').matches,
  );

  useLayoutEffect(() => {
    const onHash = () => {
      setHash(location.hash);
      // Hash routes replace the current document's content without a page load.
      // Restart keyboard navigation in the destination, after the site navigation.
      document.getElementById('main')?.focus({ preventScroll: true });
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === 'miramenta-saved') setSaved(readSaved());
    };
    const onReturn = (event: PageTransitionEvent) => {
      if (event.persisted) setSaved(readSaved());
    };
    window.addEventListener('hashchange', onHash);
    window.addEventListener('pageshow', onReturn);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('pageshow', onReturn);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  useLayoutEffect(() => {
    document.title = entry
      ? entry.id + ' ' + entry.titleJa + ' — Miramenta'
      : entryId
        ? '技法が見つかりません — Miramenta'
        : page === 'field'
          ? (fieldTitle ? fieldTitle + ' — ' : '') + '現場ノート — Miramenta'
          : page === 'cinema'
            ? '映画教室 — Miramenta'
            : page === 'glossary'
              ? '基礎用語 — Miramenta'
              : page === 'studies'
                ? (study?.study.titleJa ?? '作例研究') + ' — Miramenta'
                : page === 'practice'
                  ? '見る練習 — Miramenta'
                  : page === 'builder'
                    ? 'プロンプト作成 — Miramenta'
                    : page === 'saved'
                      ? '保存した技法 — Miramenta'
                      : title;
    if (!entryId && page === 'atlas') {
      const atlas = document.getElementById('atlas');
      atlas?.focus({ preventScroll: true });
      atlas?.scrollIntoView();
    } else if (standalone || (!entryId && page)) window.scrollTo(0, 0);
  }, [hash, entry, entryId, page, study, fieldTitle]);

  function toggleTheme() {
    const next = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    setDark(!dark);
    try {
      localStorage.setItem('miramenta-theme', next);
    } catch {
      /* Tab only. */
    }
  }
  function toggleSaved(id: string) {
    const next = saved.includes(id) ? saved.filter((x) => x !== id) : [id, ...saved];
    setSaved(next);
    try {
      localStorage.setItem('miramenta-saved', JSON.stringify(next));
      setTemporary(false);
    } catch {
      setTemporary(true);
    }
  }
  const bookmarks = { saved, toggleSaved };

  return (
    <>
      <ReaderLink
        className="skip"
        href="#main"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById('main')?.focus();
        }}
      >
        本文へ移動
      </ReaderLink>
      <header className="mast">
        <div className="shell mast-inner">
          <ReaderLink href="/" className="brand" aria-label="Miramenta ホーム">
            <img src={assetPath('/favicon.svg')} width="34" height="34" alt="" />
            Miramenta
          </ReaderLink>
          <nav aria-label="メイン">
            {routes.map(([key, name, href]) => (
              <ReaderLink key={key} href={href} aria-current={key === active ? 'page' : undefined}>
                <span className="full-nav">{name}</span>
                <span className="mini-nav">
                  {
                    {
                      atlas: '図鑑',
                      cinema: '映画教室',
                      field: '現場',
                      studies: '作例',
                      practice: '練習',
                      builder: 'プロンプト',
                    }[key]
                  }
                </span>
              </ReaderLink>
            ))}
          </nav>
          <div className="tools">
            <ReaderLink href="/#saved" aria-current={active === 'saved' ? 'page' : undefined}>
              <Icon name="bookmark" solid={active === 'saved'} />
              保存{saved.length > 0 && <b>{saved.length}</b>}
            </ReaderLink>
            <button
              aria-label={dark ? 'ライトモードに切り替える' : 'ダークモードに切り替える'}
              onClick={toggleTheme}
            >
              <Icon name={dark ? 'sun' : 'moon'} size={20} />
            </button>
          </div>
        </div>
      </header>
      {temporary && (
        <p role="status" className="shell">
          このブラウザに書き込めないため、保存は現在の画面でのみ有効です。
        </p>
      )}
      <main id="main" className="shell" tabIndex={-1}>
        <Suspense
          fallback={
            <p role="status" className="intro">
              教材を読み込んでいます…
            </p>
          }
        >
          {entry ? (
            <EntryDetailView key={entry.id} entry={entry} {...bookmarks} />
          ) : entryId ? (
            <div className="empty">
              <h1>技法が見つかりません</h1>
              <ReaderLink href="/#atlas" className="inline-link">
                技法図鑑へ <Icon name="arrow" />
              </ReaderLink>
            </div>
          ) : active === 'field' ? (
            <Field key={hash} choice={choice} {...bookmarks} />
          ) : active === 'cinema' ? (
            <Classroom key={hash} choice={choice} recipe={recipe} />
          ) : active === 'glossary' ? (
            <Glossary />
          ) : active === 'studies' ? (
            study ? (
              <Studies key={hash} entry={study} lab={recipe === 'lab'} />
            ) : (
              <StudyIndex />
            )
          ) : active === 'builder' ? (
            <PromptComboBuilder
              key={hash}
              initial={BY_ID.get(choice)}
              video={recipe === 'video'}
              study={STUDIES.find((s) => s.id === recipe)}
            />
          ) : active === 'practice' ? (
            <Practice unit={choice} id={recipe} review={mode === 'review'} />
          ) : active === 'saved' ? (
            <Gallery key="saved" onlySaved {...bookmarks} />
          ) : (
            <>
              <Feature />
              <Gallery key="atlas" onlySaved={false} {...bookmarks} />
            </>
          )}
        </Suspense>
      </main>
      <footer>
        <div className="shell">
          <div>
            <ReaderLink className="brand" href="/">
              Miramenta
            </ReaderLink>
            <p>構図・写真・絵画・映画の技法図鑑</p>
          </div>
          <nav aria-label="関連リンク">
            <ReaderLink href="/#glossary">基礎用語</ReaderLink>
            <ReaderLink href="/book/">観察ノート</ReaderLink>
            <ReaderLink href={FRAGMENTA_SISTER.url} target="_blank" rel="noopener noreferrer">
              Fragmenta NEXT <Icon name="external" size={14} />
            </ReaderLink>
            {standalone ? (
              <span>オフライン版</span>
            ) : (
              <>
                <ReaderLink href="/api/v1/catalog.json">API Catalog</ReaderLink>
                <ReaderLink href="/mcp">MCP</ReaderLink>
                <ReaderLink href="/llms.txt">llms.txt</ReaderLink>
                <ReaderLink href="/sitemap.xml">Sitemap</ReaderLink>
              </>
            )}
          </nav>
          <small>© 2026 Josh Temple · MIT License</small>
          <button className="to-top" onClick={() => window.scrollTo(0, 0)}>
            ページ上部へ ↑
          </button>
        </div>
      </footer>
    </>
  );
}
