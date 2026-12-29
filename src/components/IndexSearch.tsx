import { useLayoutEffect, useState } from 'react';
import { indexParams, replaceIndexParams, standalone } from '../data/edition';
import { AXES } from '../data/entries';
import { DISCIPLINE_META, type DisciplineId } from '../data/schema';
import { Icon } from './Controls';

import { ReaderLink } from './ReaderLink';
import { searchTools } from '../../scripts/vocabulary.mjs';

type Filter = 'all' | DisciplineId;
const filters: Filter[] = ['all', ...AXES];

function readSearch() {
  const params = indexParams();
  const value = params.get('discipline') as Filter;
  const filter: Filter = filters.includes(value) ? value : 'all';
  return { filter, query: params.get('q') || '' };
}

export function useIndexSearch() {
  const [{ filter, query }, setSearch] = useState(readSearch);

  // The portable reader reuses the same gallery on fragment and history
  // navigation. replaceState during typing doesn't dispatch these events.
  useLayoutEffect(() => {
    const restore = () => setSearch(readSearch());
    window.addEventListener('hashchange', restore);
    window.addEventListener('popstate', restore);
    window.addEventListener('pageshow', restore);
    return () => {
      window.removeEventListener('hashchange', restore);
      window.removeEventListener('popstate', restore);
      window.removeEventListener('pageshow', restore);
    };
  }, []);

  function update(key: Filter, q: string) {
    setSearch({ filter: key, query: q });
    const updated = indexParams();
    if (key === 'all') updated.delete('discipline');
    else updated.set('discipline', key);
    if (!q.trim()) updated.delete('q');
    else updated.set('q', q);
    replaceIndexParams(updated);
  }

  return { query, filter, update };
}

type Search = ReturnType<typeof useIndexSearch>;

export function SearchField({
  search,
  terms = false,
  field = false,
}: {
  search: Search;
  terms?: boolean;
  field?: boolean;
}) {
  const { query, filter, update } = search;
  return (
    <div className="search">
      <Icon name="search" size={19} />
      <input
        type="search"
        aria-label={field ? '現場ノートを検索' : terms ? '基礎用語を検索' : '技法を検索'}
        value={query}
        placeholder={
          field ? '例　24–70、手渡し、紙の白' : terms ? '用語・読み・英語で検索' : '技法名・キーワードで検索'
        }
        onChange={(event) => update(filter, event.target.value)}
      />
      {query && (
        <button onClick={() => update(filter, '')} aria-label="検索語を消去">
          <Icon name="close" size={17} />
        </button>
      )}
    </div>
  );
}

export function FilterBar({
  search,
  items,
  summary,
}: {
  search: Search;
  items: { discipline: DisciplineId }[];
  summary: string;
}) {
  const { query, filter, update } = search;
  return (
    <div className="gallery-bar">
      <div className="filters" role="group" aria-label="分野を選択">
        {filters.map((key) => (
          <button key={key} aria-pressed={filter === key} onClick={() => update(key, query)}>
            {key === 'all' ? 'すべて' : DISCIPLINE_META[key].labelJa}{' '}
            <span>
              {key === 'all' ? items.length : items.filter((item) => item.discipline === key).length}
            </span>
          </button>
        ))}
      </div>
      <span className="result-count" aria-live="polite">
        {summary}
      </span>
    </div>
  );
}

export function ExerciseMatches({ search: { query, filter } }: { search: Search }) {
  const tools = searchTools(query, filter);
  if (!tools.length) return null;
  return (
    <aside className="exercise-matches" aria-label="使える道具">
      <span className="kicker">使える道具</span>
      <div>
        {tools.map(({ href, detailJa, fileJa, titleJa, ids }) => {
          const separate = standalone && fileJa;
          const to = separate ? '/#field/' + ids[0] : href;
          return (
            <ReaderLink key={href} href={to} className="exercise-link">
              <div>
                <strong>{titleJa}</strong>
                <p>{detailJa}</p>
                {separate && (
                  <p className="exercise-file">
                    実習は別冊の {fileJa} を開きます。ここでは関連する現場ノートへ進みます。
                  </p>
                )}
              </div>
              <Icon name="arrow" size={18} />
            </ReaderLink>
          );
        })}
      </div>
    </aside>
  );
}
