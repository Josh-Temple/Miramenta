import { useState } from 'react';
import checks from '../../../data/checks.json';
import { searchEntries } from '../../../scripts/vocabulary.mjs';
import studio from '../../../data/studio.json';
import { standalone } from '../../data/edition';
import { BY_ID, ENTRIES, pathFor } from '../../data/entries';
import type { MiramentaEntry } from '../../data/schema';
import { Bookmark, Icon, type SavedProps } from '../Controls';
import { ReaderLink } from '../ReaderLink';
import { SearchField, FilterBar, useIndexSearch, ExerciseMatches } from '../IndexSearch';
import { Actions, TakeEditor, blankTake, type LabProps } from './tools';
import { SCENES, fieldUrl, pageNumber, fieldEdition } from './guide';
import { FieldPaper, BookFront, Comparison } from './FieldPaper';
import { Dolly } from './Dolly';
import { Dialogue, MatchCut, LookRoom, Montage } from './Sequence';
import { Split, Slow } from './Timing';
import { Rack, Reveal, Follow, Pace } from './Rehearsal';
import { Perspective, Focus, Color, Glaze } from './Optics';

const labs: Partial<Record<string, (props: LabProps) => React.JSX.Element>> = {
  'CN-003': Rack,
  'CN-010': Reveal,
  'CN-019': Follow,
  'CN-040': Pace,
  'CN-021': Dolly,
  'CN-001': Perspective,
  'PH-001': Perspective,
  'CN-004': Dialogue,
  'CN-011': MatchCut,
  'CP-001': LookRoom,
  'CN-015': Split,
  'CN-033': Montage,
  'CN-039': Slow,
  'PH-007': Focus,
  'CN-006': Color,
  'PT-002': Glaze,
};

function Index({ saved }: SavedProps) {
  const search = useIndexSearch();
  const { query, filter } = search;
  const [onlySaved, setOnlySaved] = useState(false);
  const source = onlySaved ? saved.map((id) => BY_ID.get(id)!) : ENTRIES;
  const results = searchEntries(source, query, filter);
  const active = query.trim() || filter !== 'all' || onlySaved;
  const clear = () => {
    search.update('all', '');
    setOnlySaved(false);
  };

  return (
    <section className="fn-index">
      <div className="fn-overline">
        <div className="kicker">
          <i />
          制作の手引き <span>FIELD NOTES</span>
        </div>
        <ReaderLink href={fieldUrl('print')} className="fn-plain">
          <Icon name="book" />全{ENTRIES.length}件の印刷版
        </ReaderLink>
      </div>
      <div className="fn-search-head">
        <div>
          <h1>現場ノート</h1>
          <p>撮る前、描く前に迷ったら。条件を変えて比べ、選んだ理由を一枚に残します。</p>
        </div>
        <SearchField search={search} field />
      </div>
      {!active && (
        <section className="fn-projects" aria-label="四つの場面から実習を選ぶ">
          <h2 className="sr-only">四つの場面、16の実習</h2>
          {SCENES.map((s, i) => (
            <section key={s.coverId} className="fn-project">
              <ReaderLink className="fn-scene-link" href={fieldUrl(s.entries[0].id)}>
                <img width="1672" height="941" src={s.image} alt={s.altJa} />
                <div>
                  <span className="mono">{pageNumber(i + 1)}</span>
                  <span>{s.themeJa}</span>
                </div>
                <h3>{s.titleJa}</h3>
                <span className="sr-only">{s.entries[0].fieldNote.titleJa}を開く</span>
              </ReaderLink>
              <p>{s.leadJa}</p>
              <ul>
                {s.entries.map((e) => (
                  <li key={e.id}>
                    <ReaderLink href={fieldUrl(e.id)}>
                      <span>{e.titleJa}</span>
                      <Icon name="right" size={16} />
                    </ReaderLink>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </section>
      )}
      {!active && (
        <p className="fn-legend">
          4場面の写真はAI生成の作例です。数値は条件を指定した計算例です。{fieldEdition}
        </p>
      )}
      {!active && !standalone && (
        <a className="fn-studio" href="/studio/">
          <b>映画の実習室</b>
          <span>港・窓口・駅の16本のCG映像で、カメラの位置と編集の違いを1コマずつ比べる</span>
          <Icon name="arrow" size={18} />
        </a>
      )}
      {!active && !standalone && (
        <a className="fn-studio" href="/studio/sequence/">
          <b>渡すか、乗るか</b>
          <span>15分の演出実習。視線、手の動き、列車音を変えて7秒の短編を編集し、上映する</span>
          <Icon name="arrow" size={18} />
        </a>
      )}
      {!active && (
        <details className="fn-details fn-guide">
          <summary>現場での使い方と検証の範囲</summary>
          <div className="fn-explain">
            <div>
              <h3>短い時間で調べる</h3>
              <p>
                「通路が短い」「目線が合わない」「音を先行」など、困っていることを上の欄に入れます。上の4場面には合計16の実習があります。まず条件を一つだけ動かしてみてください。
              </p>
              <p>
                しおりには技法を保存します。パラメーターは「設定リンクをコピー」がある版で共有できます。観察結果は用紙に書き込むか、メモ欄に入力して印刷・保存します。
              </p>
            </div>
            <div>
              <h3>数値と見え方を分ける</h3>
              <p>
                公開データの <code>verified</code> は図鑑の編集上の確認、<code>editorial</code>{' '}
                は現場ノートの判断例を表します。実際に検算・照合した範囲は各実習の「確認した範囲」で示します。
              </p>
              <p>
                光学と時間の値は各ノートに記した仮定での計算です。式と出力を照合しています。慣習・構図・材料の例では、比較条件と観察の仕方を提案しています。
              </p>
              <p>
                撮影機材での実測、実物の塗り見本、実務者の査読・利用試験は未実施です。採用前には納品環境で確認し、異なる結果も記録してください。
              </p>
              <a
                className="fn-plain"
                href="https://github.com/Josh-Temple/Miramenta/releases"
                target="_blank"
                rel="noreferrer"
              >
                版ごとの変更点を見る <Icon name="external" size={14} />
              </a>
            </div>
          </div>
        </details>
      )}
      <div className="fn-index-bar">
        <h2>{active ? '条件に合うノート' : '現場の問いから探す'}</h2>
        <button className="fn-plain" aria-pressed={onlySaved} onClick={() => setOnlySaved(!onlySaved)}>
          <Icon name="bookmark" size={16} solid={onlySaved} /> 保存した技法だけ
        </button>
      </div>
      <FilterBar search={search} items={source} summary={results.length + ' 件を表示'} />
      {!onlySaved && <ExerciseMatches search={search} />}
      {results.length ? (
        <ul className="fn-directory">
          {results.map((e) => (
            <li key={e.id}>
              <ReaderLink href={fieldUrl(e.id)}>
                <span className="mono">{e.id}</span>
                <span>
                  <strong>{e.fieldNote.titleJa}</strong>
                  <small>{e.titleJa}</small>
                  {query && <span className="fn-match">{e.fieldNote.decisionJa}</span>}
                </span>
                <Icon name="arrow" size={17} />
              </ReaderLink>
            </li>
          ))}
        </ul>
      ) : (
        <div className="empty">
          <p>
            {onlySaved && !saved.length
              ? '保存した技法はまだありません。技法やノートのしおりを押すと、ここで開けます。'
              : '該当するノートがありません。単語を減らすか、分野を変えてみてください。'}
          </p>
          <button className="inline-link" onClick={clear}>
            すべてのノートへ
          </button>
        </div>
      )}
    </section>
  );
}

function Method({ entry }: { entry: MiramentaEntry }) {
  const note = entry.fieldNote;
  const p = note.project;
  const ref = p?.reference;
  return (
    <section className="fn-method">
      <div className="fn-method-title">
        <div className="kicker">
          <i />
          実践の手順 <span>{note.roleJa}</span>
        </div>
        <h2>{p ? '試す前に、揃えること' : '判断を確かめる'}</h2>
        <p>{p?.setupJa ?? entry.singleVariableAB.fixedJa}</p>
      </div>
      <div className="fn-steps">
        <div>
          <h3>確かめ方</h3>
          <p>{note.testJa}</p>
        </div>
        {p && (
          <div>
            <h3>比較する案</h3>
            <p>{p.compareJa}</p>
          </div>
        )}
        <div>
          <h3>別の選択</h3>
          <p>{note.alternativeJa}</p>
        </div>
        {p && (
          <div>
            <h3>引き継ぎ</h3>
            <p>
              {p.handoffJa}
              <small>{p.crewJa}</small>
            </p>
          </div>
        )}
      </div>
      <div className="fn-source">
        <div>
          <h3>{p?.basisJa ?? '比較の前提'}</h3>
          <span>
            {note.edition}　／　{note.kindJa}
          </span>
        </div>
        <div>
          <p>{p?.reasonJa ?? entry.singleVariableAB.visualDiffJa}</p>
          <p>{p?.limitJa ?? entry.singleVariableAB.commonFailureJa}</p>
          {ref && (
            <a href={ref.url} rel="noreferrer" target="_blank">
              技術資料　{ref.name} <Icon name="external" size={13} />
            </a>
          )}
          <p className="fn-legend">{fieldEdition} 図・作例は機材の性能を保証するものではありません。</p>
        </div>
      </div>
    </section>
  );
}

function Note({ entry, ...saved }: SavedProps & { entry: MiramentaEntry }) {
  const [take, setTake] = useState(blankTake);
  const n = entry.fieldNote;
  const Lab = labs[entry.id];
  const cuts = studio[entry.id as keyof typeof studio];
  const check = checks.scope.find((s) => s.ids.includes(entry.id));
  const scene = n.project && SCENES[n.project.scene - 1];
  const related = scene?.entries.filter((e) => e !== entry) ?? entry.related.map((x) => BY_ID.get(x.id)!);
  return (
    <article className="fn-note">
      <div className="fn-screen">
        <div className="crumbs">
          <ReaderLink href={fieldUrl()}>
            <Icon name="left" size={16} />
            現場ノート
          </ReaderLink>
          <span>/</span>
          <ReaderLink href={pathFor(entry)}>{entry.titleJa}</ReaderLink>
          <Bookmark id={entry.id} {...saved} />
        </div>
        <header className="fn-note-head">
          <div className="kicker">
            <i />
            {entry.id}
            <span>
              {n.kindJa}　／　{scene?.titleJa ?? n.roleJa}
            </span>
          </div>
          <h1>{n.titleJa}</h1>
          <p>
            {Lab && <small>課題例</small>}
            {n.questionJa}
          </p>
          <details className="fn-checks">
            <summary>確認した範囲　／　{check?.name ?? '編集上の比較例'}</summary>
            <p>{check?.detail ?? checks.editorial}</p>
            <p>
              図鑑の <code>{entry.status}</code> は編集工程での確認を、現場ノートの <code>{n.evidence}</code>{' '}
              は判断例を表します。実機での試写と外部査読は未実施です。
            </p>
          </details>
          {!standalone && ['CN-001', 'PH-001'].includes(entry.id) && (
            <div>
              <a className="fn-plain" href="/studio/plan/">
                自分のレンズと距離で撮影設計票を作る <Icon name="arrow" size={15} />
              </a>
            </div>
          )}
          {!standalone && ['CN-017', 'CN-024', 'CN-032'].includes(entry.id) && (
            <a className="fn-plain" href={'/studio/pan/#' + entry.id}>
              パンの角度とシャッターを変えてみる <Icon name="arrow" size={15} />
            </a>
          )}
          {['CN-004', 'CN-011', 'CN-015', 'CN-033', 'CN-040'].includes(entry.id) &&
            (standalone ? (
              <p className="fn-legend">
                短編の演出実習は撮影・編集素材集の 08_Sequence/index.html に収録しています。
              </p>
            ) : (
              <a className="fn-plain" href="/studio/sequence/">
                7秒の短編で試す　渡すか、乗るか <Icon name="arrow" size={15} />
              </a>
            ))}
          {!standalone && cuts && (
            <a className="fn-plain" href={'/studio/#' + entry.id}>
              映画の実習室で{cuts}案のCG映像を見比べる <Icon name="arrow" size={15} />
            </a>
          )}
        </header>
      </div>
      {Lab ? (
        <Lab entry={entry} />
      ) : (
        <>
          <div className="fn-screen fn-standard">
            <Comparison entry={entry} />
            <div>
              <h2>判断の目安</h2>
              <p>{n.decisionJa}</p>
              <p className="fn-legend">変えるもの　／　{entry.singleVariableAB.variable}</p>
              <Actions entry={entry} />
            </div>
          </div>
          <div className="fn-screen">
            <TakeEditor entry={entry} take={take} set={setTake} />
          </div>
          <FieldPaper entry={entry} take={take} />
        </>
      )}
      <div className="fn-screen">
        {Lab && (
          <div className="fn-original">
            <b>元の条件での判断</b>
            <p>{n.decisionJa}</p>
          </div>
        )}
        <Method entry={entry} />
        <section className="fn-next">
          <div className="section-heading">
            <h2>{scene ? '同じ場面で続ける' : '関連する判断'}</h2>
            <ReaderLink className="inline-link" href={pathFor(entry)}>
              図鑑のA/B比較へ
              <Icon name="arrow" />
            </ReaderLink>
          </div>
          <ul className="fn-directory">
            {related.map((e) => (
              <li key={e.id}>
                <ReaderLink href={fieldUrl(e.id)}>
                  <span className="mono">{e.id}</span>
                  <span>
                    <strong>{e.fieldNote.titleJa}</strong>
                    <small>{e.titleJa}</small>
                  </span>
                  <Icon name="arrow" size={17} />
                </ReaderLink>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </article>
  );
}

function Collection() {
  return (
    <section className="fn-collection">
      <div className="fn-screen">
        <ReaderLink className="fn-plain" href={fieldUrl()}>
          <Icon name="left" size={15} />
          現場ノート
        </ReaderLink>
        <h1>現場ノートの印刷版</h1>
        <p>
          表紙と索引に続き、全{ENTRIES.length}
          技法を一枚ずつ収録。下のページを指定して印刷することもできます。実習の数値は初期設定です。条件を調整して印刷するには、各ノートを開いてください。
        </p>
        <button className="primary" onClick={() => window.print()}>
          <Icon name="book" />全{ENTRIES.length + 3}ページを印刷
        </button>
        <ul className="fn-directory">
          {ENTRIES.map((e, i) => (
            <li key={e.id}>
              <ReaderLink href={fieldUrl(e.id)}>
                <span className="mono">p. {pageNumber(i + 4)}</span>
                <span>
                  <strong>{e.fieldNote.titleJa}</strong>
                  <small>
                    {e.id}　{e.titleJa}
                  </small>
                </span>
                <Icon name="arrow" size={17} />
              </ReaderLink>
            </li>
          ))}
        </ul>
      </div>
      <BookFront />
      {ENTRIES.map((entry, i) => {
        const Lab = labs[entry.id] ?? FieldPaper;
        return <Lab key={entry.id} entry={entry} folio={i + 4} />;
      })}
    </section>
  );
}

export default function Field({ choice, ...saved }: SavedProps & { choice?: string }) {
  const entry = BY_ID.get(choice?.toUpperCase() ?? '');
  return (
    <div className="fn secondary-page">
      {entry ? (
        <Note entry={entry} {...saved} />
      ) : choice === 'print' ? (
        <Collection />
      ) : choice ? (
        <div className="empty">
          <h1>ノートが見つかりません</h1>
          <ReaderLink className="inline-link" href={fieldUrl()}>
            現場ノートへ
          </ReaderLink>
        </div>
      ) : (
        <Index {...saved} />
      )}
    </div>
  );
}
