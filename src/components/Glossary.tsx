import { ReaderLink } from './ReaderLink';
import { matchesTerm } from '../../scripts/vocabulary.mjs';
import { BY_ID, GLOSSARY, pathFor, termsFor } from '../data/entries';
import { DISCIPLINE_META, type Term } from '../data/schema';
import { Icon } from './Controls';
import { FilterBar, SearchField, useIndexSearch } from './IndexSearch';

function Definition({ term, current }: { term: Term; current?: string }) {
  return (
    <div className="definition">
      <p>{term.definitionJa}</p>
      <p className="try-term">{term.tryJa}</p>
      <ul>
        {term.entryIds
          .filter((id) => id !== current)
          .map((id) => {
            const entry = BY_ID.get(id)!;
            return (
              <li key={id}>
                <ReaderLink href={pathFor(entry)}>
                  <span className="mono">{id}</span>
                  {entry.titleJa}
                  <Icon name="arrow" size={14} />
                </ReaderLink>
              </li>
            );
          })}
      </ul>
    </div>
  );
}

export function RelatedTerms({ id }: { id: string }) {
  return (
    <section className="related-terms">
      <div className="section-heading">
        <h2>関連する基礎用語</h2>
        <ReaderLink className="inline-link" href="/#glossary">
          用語一覧 <Icon name="arrow" size={16} />
        </ReaderLink>
      </div>
      {termsFor(id).map((term) => (
        <details key={term.id}>
          <summary>
            <strong>{term.titleJa}</strong>
            <span>{term.readingJa}</span>
            <span lang="en">{term.titleEn}</span>
          </summary>
          <Definition term={term} current={id} />
        </details>
      ))}
    </section>
  );
}

export function Glossary() {
  const search = useIndexSearch();
  const { filter, query, update } = search;
  const results = GLOSSARY.filter(
    (term) => (filter === 'all' || term.discipline === filter) && matchesTerm(term, query),
  );
  return (
    <section className="glossary secondary-page">
      <div className="gallery-head">
        <div className="gallery-heading">
          <h1>基礎用語</h1>
          <span className="mono">GLOSSARY</span>
        </div>
        <ReaderLink className="inline-link index-link" href="/#atlas">
          技法図鑑へ <Icon name="arrow" size={15} />
        </ReaderLink>
        <SearchField search={search} terms />
      </div>
      <p className="intro">
        図を読むための {GLOSSARY.length}{' '}
        の言葉。意味を確かめたら、身近なもので試したり、関連する技法の図を見比べたりできます。
      </p>
      <FilterBar search={search} items={GLOSSARY} summary={results.length + ' 件を表示'} />
      {results.length === 0 ? (
        <div className="empty">
          <h2>該当する用語がありません</h2>
          <p>「絞り」「明度」「視差」など、別の言葉でも探せます。</p>
          <button className="inline-link" onClick={() => update('all', '')}>
            条件をクリア <Icon name="reset" />
          </button>
        </div>
      ) : (
        <div className="definitions">
          {results.map((term) => (
            <article key={term.id}>
              <div className="kicker">
                <i />
                {DISCIPLINE_META[term.discipline].labelJa}
                <span lang="en">{term.titleEn}</span>
              </div>
              <h2>
                {term.titleJa} <span>{term.readingJa}</span>
              </h2>
              <Definition term={term} />
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
