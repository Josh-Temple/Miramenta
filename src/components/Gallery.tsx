import { ReaderLink } from './ReaderLink';
import { useState } from 'react';
import { searchEntries, matchesTerm } from '../../scripts/vocabulary.mjs';
import { BY_ID, ENTRIES, GALLERY, GLOSSARY, pathFor } from '../data/entries';
import { SearchField, FilterBar, useIndexSearch, ExerciseMatches } from './IndexSearch';
import { DISCIPLINE_META, type MiramentaEntry } from '../data/schema';
import { Bookmark, Icon, type SavedProps } from './Controls';
import { SchematicPlate } from './SchematicPlate';

export function Card({ entry, note, ...saved }: SavedProps & { entry: MiramentaEntry; note?: string }) {
  const [before, setBefore] = useState(false);
  const ab = entry.singleVariableAB;
  return (
    <article className="entry-card">
      <ReaderLink href={pathFor(entry)} className="card-main">
        <div className="thumb">
          <SchematicPlate
            diagramKey={entry.diagramKey}
            mode={before ? 'before' : 'after'}
            label={before ? ab.beforeLabel : ab.afterLabel}
          />
        </div>
        <div className="card-meta">
          {DISCIPLINE_META[entry.discipline].labelJa}
          <span>{entry.id}</span>
          {entry.motion && (
            <span className="time-label">
              <span className="sr-only">時間で比較 </span>
              <Icon name="play" size={11} solid />
              {entry.motion.durationSeconds} s
            </span>
          )}
        </div>
        <h3>{entry.titleJa}</h3>
        <p>{note ?? entry.taglineJa}</p>
      </ReaderLink>
      <div className="thumb-actions">
        <Bookmark id={entry.id} {...saved} compact />
        <div className="quick" role="group" aria-label={entry.id + ' のプレビュー'}>
          <button
            onClick={() => setBefore(true)}
            aria-pressed={before}
            aria-label={'A　' + ab.beforeLabel}
            title={ab.beforeLabel}
          >
            A
          </button>
          <button
            onClick={() => setBefore(false)}
            aria-pressed={!before}
            aria-label={'B　' + ab.afterLabel}
            title={ab.afterLabel}
          >
            B
          </button>
        </div>
      </div>
    </article>
  );
}

const picks = ['CP-003', 'PH-007', 'PT-005', 'CN-021'];
const overview = [
  ...picks.map((id) => BY_ID.get(id)!),
  ...GALLERY.filter((item) => !picks.includes(item.id)),
];

export function Gallery({ onlySaved, ...saved }: SavedProps & { onlySaved: boolean }) {
  const search = useIndexSearch();
  const { query, filter, update } = search;
  const termMatches = query.trim() ? GLOSSARY.filter((term) => matchesTerm(term, query)).length : 0;
  const source = onlySaved ? saved.saved.flatMap((id) => BY_ID.get(id) ?? []) : overview;
  const results = searchEntries(source, query, filter);

  return (
    <section id="atlas" tabIndex={-1} className={onlySaved ? 'gallery saved-page' : 'gallery'}>
      <div className="gallery-head">
        <div className="gallery-heading">
          {onlySaved ? <h1>保存した技法</h1> : <h2>技法図鑑</h2>}
          <span className="mono">{onlySaved ? 'SAVED' : 'VISUAL ATLAS'}</span>
        </div>
        {!onlySaved && (
          <ReaderLink
            className="index-link inline-link"
            href={termMatches ? '/?q=' + encodeURIComponent(query) + '#glossary' : '/#glossary'}
          >
            <Icon name="book" size={16} />
            基礎用語{termMatches > 0 ? '　' + termMatches + ' 件' : ''}
          </ReaderLink>
        )}
        <SearchField search={search} />
      </div>

      {onlySaved && (
        <p className="intro">保存先はこのブラウザです。図版のしおりを押すと、保存と解除ができます。</p>
      )}
      <FilterBar
        search={search}
        items={source}
        summary={
          query || onlySaved || filter !== 'all' ? results.length + ' 件を表示' : 'A / B で図を切り替え'
        }
      />
      {!onlySaved && <ExerciseMatches search={search} />}
      {!onlySaved && filter === 'cinema' && !query.trim() && (
        <div className="film-options film-callout">
          <ReaderLink href="/#cinema" className="inline-link">
            映画教室でカメラを動かす <Icon name="arrow" />
          </ReaderLink>
          <ReaderLink href="/#cinema/guide" className="inline-link">
            撮りたい場面から選ぶ <Icon name="arrow" />
          </ReaderLink>
        </div>
      )}
      {onlySaved && <h2 className="sr-only">保存した技法の検索結果</h2>}
      {results.length > 0 ? (
        <div className="cards">
          {results.map((e) => (
            <Card key={e.id} entry={e} {...saved} />
          ))}
        </div>
      ) : (
        <div className="empty">
          {source.length === 0 ? (
            <>
              <Icon name="bookmark" size={32} />
              <h3>まだ保存した技法はありません</h3>
              <ReaderLink href="/#atlas" className="inline-link">
                全 {ENTRIES.length} 件から探す <Icon name="arrow" />
              </ReaderLink>
            </>
          ) : (
            <>
              <h3>該当する技法がありません</h3>
              <p>「逆光」「水彩」「視線」など、別の言葉でも探せます。</p>
              <button className="inline-link" onClick={() => update('all', '')}>
                条件をクリア <Icon name="reset" />
              </button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
