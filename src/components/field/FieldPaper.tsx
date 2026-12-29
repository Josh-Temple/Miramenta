import { ENTRIES } from '../../data/entries';
import { DISCIPLINE_META, type MiramentaEntry } from '../../data/schema';
import { SchematicPlate } from '../SchematicPlate';
import { fieldEdition, SCENES, pageNumber } from './guide';
import type { LabProps, Report, Take } from './tools';

export function Comparison({ entry }: { entry: MiramentaEntry }) {
  const ab = entry.singleVariableAB;
  return (
    <div className="fn-frames">
      {(['before', 'after'] as const).map((side, i) => (
        <figure key={side}>
          <div>
            <SchematicPlate
              diagramKey={entry.diagramKey}
              mode={side}
              label={i ? ab.afterAltJa : ab.beforeAltJa}
            />
          </div>
          <figcaption>
            <b>{i ? 'B' : 'A'}</b>
            {i ? ab.afterLabel : ab.beforeLabel}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

function Folio({ page, edition }: { page?: number; edition?: string }) {
  return (
    <div className="fn-paper-foot">
      <span>
        {edition ?? 'Miramenta'}　／　{fieldEdition}
      </span>
      <b>{page ? pageNumber(page) : 'FIELD NOTES'}</b>
    </div>
  );
}

export function FieldPaper({ entry, folio, report, take }: LabProps & { report?: Report; take?: Take }) {
  const { fieldNote: note, singleVariableAB: ab } = entry;
  const p = note.project;
  return (
    <section
      className="fn-paper"
      id={'paper-' + entry.id}
      data-sheet={entry.id}
      aria-label={entry.titleJa + 'の印刷用紙'}
    >
      <div className="fn-paper-line">
        <strong>Miramenta</strong>
        <span>
          {folio ? (
            <a href={entry.discipline === 'cinema' ? '#paper-index-1' : '#paper-index-0'}>索引へ</a>
          ) : (
            '現場ノート'
          )}
          　／　{DISCIPLINE_META[entry.discipline].labelJa}　{entry.id}
        </span>
      </div>
      <div className="fn-paper-tag">
        {note.kindJa}　／　{entry.titleJa}
      </div>
      <h2>{note.titleJa}</h2>
      <p className="fn-paper-question">
        {p && '課題例　'}
        {note.questionJa}
      </p>
      <div className="fn-paper-answer">
        <b>{report?.headline ?? '判断の目安'}</b>
        <p>{report?.advice ?? note.decisionJa}</p>
      </div>
      {report && (
        <>
          <p className="fn-paper-setup">{report.settings}</p>
          <dl className="fn-paper-stats">
            {report.stats.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
      <div className="fn-paper-picture">{report?.print ?? <Comparison entry={entry} />}</div>
      {p ? (
        <>
          <div className="fn-paper-cols">
            <div>
              <h3>元の比較条件</h3>
              <p>{p.compareJa}</p>
            </div>
            <div>
              <h3>記録例</h3>
              <p>{p.handoffJa}</p>
            </div>
          </div>
          <div className="fn-paper-text">
            <h3>{p.basisJa}</h3>
            <p>{p.reasonJa}</p>
          </div>
          <div className="fn-paper-text">
            <h3>適用の限界</h3>
            <p>{p.limitJa}</p>
          </div>
          {p.reference && (
            <div className="fn-paper-ref">
              参考　<a href={p.reference.url}>{p.reference.name}</a>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="fn-paper-cols">
            <div>
              <h3>変えるもの</h3>
              <p>{ab.variable}</p>
            </div>
            <div>
              <h3>揃える条件</h3>
              <p>{ab.fixedJa}</p>
            </div>
          </div>
          <div className="fn-paper-text">
            <h3>確かめ方</h3>
            <p>{note.testJa}</p>
          </div>
          <div className="fn-paper-text">
            <h3>別の選択</h3>
            <p>{note.alternativeJa}</p>
          </div>
          <div className="fn-paper-text">
            <h3>見直す箇所</h3>
            <p>{ab.commonFailureJa}</p>
          </div>
        </>
      )}
      <div className="fn-lines">
        <div>
          <b>日付・テイク・試料番号</b>
          <span>{take?.slate}</span>
        </div>
        <div>
          <b>条件と観察結果</b>
          <span>{take?.observation}</span>
        </div>
        <div>
          <b>採用案・理由</b>
          <span>{take?.decision}</span>
        </div>
      </div>
      <Folio edition={note.edition} page={folio} />
    </section>
  );
}

export function BookFront() {
  const cine = ENTRIES.filter((e) => e.discipline === 'cinema');
  const others = ENTRIES.filter((e) => e.discipline !== 'cinema');
  const pageFor = (e: MiramentaEntry) => pageNumber(ENTRIES.indexOf(e) + 4);
  return (
    <>
      <section className="fn-paper fn-book-cover" data-sheet="cover">
        <div className="fn-paper-line">
          <b>現場ノート　／　構図・写真・絵画・映画</b>
          <span>FIELD NOTES</span>
        </div>
        <h2>Miramenta</h2>
        <img width="1672" height="941" src={SCENES[3].image} alt={SCENES[3].altJa} />
        <div className="fn-paper-photo">瓶とラベル　／　AI生成の作例。実写の測定資料には使いません。</div>
        <h3>現場ノート　88の判断と試し方</h3>
        <p>
          1枚につき一つの問い。上段で条件を読み、比較した結果と採用理由を余白に残します。図は仕組みを示す模式図です。以下の16件には、図鑑の「現場ノート」で条件を変えられる実習があります。
        </p>
        {SCENES.map((s) => (
          <div className="fn-paper-scene" key={s.coverId}>
            <strong>{s.titleJa}</strong>
            <span>
              {s.entries.map((e) => (
                <a key={e.id} href={'#paper-' + e.id}>
                  {e.id}　p.{pageFor(e)}
                </a>
              ))}
            </span>
          </div>
        ))}
        <div className="fn-cover-links">
          <a href="#paper-index-0">構図・写真・絵画の索引へ　02</a>
          <a href="#paper-index-1">映画の索引へ　03</a>
        </div>
        <Folio page={1} />
      </section>
      {[others, cine].map((entries, i) => (
        <section className="fn-paper fn-paper-toc" id={'paper-index-' + i} data-sheet={'index-' + i} key={i}>
          <div className="fn-paper-line">
            <strong>Miramenta</strong>
            <span>索引　／　{i ? '映画' : '構図・写真・絵画'}</span>
          </div>
          <h2>{i ? '撮影・演出・編集で探す' : '配置・光・画材で探す'}</h2>
          <div className="fn-contents">
            {[0, 1].map((j) => (
              <div key={j}>
                {entries.slice((j * entries.length) / 2, ((j + 1) * entries.length) / 2).map((e) => (
                  <a key={e.id} href={'#paper-' + e.id}>
                    <span>{e.id}</span>
                    <span>{e.fieldNote.titleJa}</span>
                    <b>{pageFor(e)}</b>
                  </a>
                ))}
              </div>
            ))}
          </div>
          <Folio page={i + 2} />
        </section>
      ))}
    </>
  );
}
