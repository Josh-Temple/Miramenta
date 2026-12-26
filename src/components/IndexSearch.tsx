import { useState } from 'react';
import { indexParams, replaceIndexParams } from '../data/edition';
import { AXES } from '../data/entries';
import { DISCIPLINE_META, type DisciplineId } from '../data/schema';
import { Icon } from './Controls';

type Filter = 'all' | DisciplineId;
const filters: Filter[] = ['all', ...AXES];

export function useIndexSearch() {
  const params = indexParams();
  const initial = params.get('discipline') as Filter;
  const [filter, setFilter] = useState<Filter>(filters.includes(initial) ? initial : 'all');
  const [query, setQuery] = useState(params.get('q') || '');

  function update(key: Filter, q: string) {
    setFilter(key);
    setQuery(q);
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

export function SearchField({ search, terms = false }: { search: Search; terms?: boolean }) {
  const { query, filter, update } = search;
  return (
    <div className="search">
      <Icon name="search" size={19} />
      <input
        type="search"
        aria-label={terms ? '基礎用語を検索' : '技法を検索'}
        value={query}
        placeholder={terms ? '用語・読み・英語で検索' : '技法名・キーワードで検索'}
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
