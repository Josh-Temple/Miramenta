import { ReaderLink } from './ReaderLink';
import { lazy, Suspense, useState } from 'react';
import { LESSONS, STUDIES, pathFor, practiceFor, type StudyEntry } from '../data/entries';
import { DISCIPLINE_META } from '../data/schema';
import { Icon } from './Controls';
const StudyLab = lazy(() => import('./StudyLab'));
const labNames: Record<string, string> = {
  'CP-001': '視線の余白を変える',
  'PH-003': '縁の光を拡大する',
  'PT-005': '山の色を採る',
  'CN-003': 'ピントを送る',
  'CP-009': '色の強さを変える',
  'PH-014': '窓と空の色を採る',
  'PT-014': '白い形を拡大する',
  'CN-021': 'ズームを連動する',
  'CN-025': '肩を隠してみる',
  'CN-033': '間の一枚を替える',
  'CN-015': '音のつなぎを変える',
};

const features = [...STUDIES.filter((s) => s.id === 'CN-021'), ...STUDIES.filter((s) => s.id !== 'CN-021')];
const number = (i: number) => (i + 1).toString().padStart(2, '0');

export function Feature() {
  const [index, setIndex] = useState(0);
  const [grid, setGrid] = useState(false);
  const { id, study, discipline } = features[index];
  const href = '/#studies/' + id;
  const step = (direction: number) => setIndex((index + direction + STUDIES.length) % STUDIES.length);

  return (
    <section className="feature" aria-label="作例で学ぶ" aria-roledescription="カルーセル">
      <div className="feature-copy">
        <div className="kicker">
          <i />
          作例研究<span>/</span>
          {DISCIPLINE_META[discipline].labelJa}
          <span>{id}</span>
        </div>
        <div aria-live="polite" aria-atomic="true">
          <h1>
            {study.headlineJa[0]}
            <br />
            {study.headlineJa[1]}
          </h1>
          <p>{study.introJa}</p>
        </div>
        <div className="feature-actions">
          <ReaderLink className="primary" href={href}>
            作例を読む <Icon name="arrow" size={20} />
          </ReaderLink>
          {id === 'CN-021' && (
            <ReaderLink className="inline-link" href="/#cinema">
              カメラを動かす
            </ReaderLink>
          )}
        </div>
      </div>
      <div className="feature-visual">
        <div className="feature-frame">
          <ReaderLink href={href} aria-label={study.titleJa + 'の作例を読む'}>
            <img src={study.image} alt={study.altJa} fetchPriority="high" width="1672" height="941" />
            {grid && <div className="thirds-grid" />}
          </ReaderLink>
          <button
            className="grid-switch"
            aria-label="三分割線を表示"
            title="三分割線を表示"
            aria-pressed={grid}
            onClick={() => setGrid(!grid)}
          >
            <Icon name="grid" size={21} />
          </button>
        </div>
        <div className="feature-caption">
          <span className="caption-name">生成作例　{study.titleJa}</span>
          <div className="page-counter" aria-label={`${index + 1} / ${STUDIES.length}`}>
            {number(index)}
            <div className="slide-bars">
              {features.map((s, i) => (
                <button
                  key={s.id}
                  onClick={() => setIndex(i)}
                  aria-current={index === i}
                  aria-label={s.study.titleJa}
                />
              ))}
            </div>
            <span className="counter-divider">/</span>
            {number(STUDIES.length - 1)}
          </div>
          <button className="step" onClick={() => step(-1)} aria-label="前の作例">
            <Icon name="left" size={16} />
          </button>
          <button className="step" onClick={() => step(1)} aria-label="次の作例">
            <Icon name="right" size={16} />
          </button>
        </div>
      </div>
    </section>
  );
}

export function Studies({ entry, lab = false }: { entry: StudyEntry; lab?: boolean }) {
  const { id, study, discipline } = entry;
  const [active, setActive] = useState(0);
  const [grid, setGrid] = useState(false);
  const [experiment, setExperiment] = useState(lab);
  const [marked, setMarked] = useState(true);
  const marks = study.points;
  const lesson = LESSONS.find((l) => l.coverId === id)!;
  return (
    <article className="secondary-page study">
      <div className="kicker">
        <i />
        作例研究 <span>/</span> {DISCIPLINE_META[discipline].labelJa} <span>{id}</span>
      </div>
      <h1>{study.titleJa}</h1>
      <p className="intro">{study.introJa}</p>
      {labNames[id] && (
        <div className="segments study-tabs" role="group" aria-label="作例の見方">
          <button onClick={() => setExperiment(false)} aria-pressed={!experiment}>
            注目点を読む
          </button>
          <button onClick={() => setExperiment(true)} aria-pressed={experiment}>
            {labNames[id]}
          </button>
        </div>
      )}
      <div className="study-layout">
        {experiment ? (
          <Suspense fallback={<p role="status">作例を準備しています…</p>}>
            <section className="lab" aria-label={labNames[id]}>
              <StudyLab entry={entry} index={active} select={setActive} />
            </section>
          </Suspense>
        ) : (
          <figure>
            <div className="hotspots">
              <img src={study.image} width="1672" height="941" alt={study.altJa} />
              {grid && <div className="thirds-grid" />}
              {marked && (
                <>
                  <svg className="leaders" viewBox="0 0 320 180" aria-hidden="true">
                    {marks.map(({ x, y, markerX, markerY, labelJa }, i) => {
                      const dx = (markerX - x) * 3.2,
                        dy = (markerY - y) * 1.8;
                      const gap = 4 / Math.hypot(dx, dy);
                      return (
                        <g key={labelJa} opacity={active === i ? 1 : 0.85}>
                          <line
                            x1={x * 3.2 + gap * dx}
                            y1={y * 1.8 + gap * dy}
                            x2={markerX * 3.2}
                            y2={markerY * 1.8}
                          />
                          <circle cx={x * 3.2} cy={y * 1.8} r="4" />
                        </g>
                      );
                    })}
                  </svg>
                  {marks.map(({ markerX, markerY, labelJa }, i) => (
                    <button
                      key={labelJa}
                      style={{ left: markerX + '%', top: markerY + '%' }}
                      aria-label={i + 1 + ' ' + labelJa}
                      aria-pressed={i === active}
                      onClick={() => setActive(i)}
                    >
                      {i + 1}
                    </button>
                  ))}
                </>
              )}
            </div>
            <figcaption>
              <span>AI による生成作例</span>
              <button aria-pressed={marked} onClick={() => setMarked(!marked)}>
                注目点
              </button>
              <button aria-pressed={grid} onClick={() => setGrid(!grid)}>
                <Icon name="grid" size={17} />
                三分割線
              </button>
            </figcaption>
          </figure>
        )}
        <div className="observations">
          <h2>画面の読み方</h2>
          {study.points.map((point, i) => (
            <div className={active === i ? 'point active' : 'point'} key={point.labelJa}>
              <button onClick={() => setActive(i)} aria-pressed={active === i}>
                <span className="mono">{number(i)}</span>
                {point.labelJa}
              </button>
              <p>{point.textJa}</p>
            </div>
          ))}
        </div>
      </div>
      <aside className="paper-trial">
        <h2>紙で試す</h2>
        <p>{lesson.observeJa}</p>
        <ReaderLink className="inline-link" href={'/book/#lesson-' + lesson.id}>
          <Icon name="book" size={18} />
          観察ノートで開く <Icon name="arrow" size={16} />
        </ReaderLink>
      </aside>
      <div className="study-links">
        <ReaderLink className="primary" href={pathFor(entry)}>
          {entry.titleJa}を比較 <Icon name="arrow" />
        </ReaderLink>
        <ReaderLink className="inline-link" href={practiceFor(id)}>
          図を選ぶ練習へ <Icon name="arrow" />
        </ReaderLink>
        <ReaderLink className="inline-link" href={'/#builder/study/' + id}>
          作例からプロンプトを作る <Icon name="arrow" />
        </ReaderLink>
      </div>
      <StudyIndex current={id} />
    </article>
  );
}

export function StudyIndex({ current }: { current?: string }) {
  const Heading = current ? 'h3' : 'h2';
  return (
    <section className={current ? 'study-list' : 'study-list secondary-page study-index'}>
      {current ? (
        <h2>すべての作例</h2>
      ) : (
        <>
          <div className="kicker">
            <i />
            CASE STUDIES
          </div>
          <h1>作例研究</h1>
          <p className="intro">
            AI
            で生成した作例を、三つの注目点から読み解きます。構図を動かす、山の色を採る、映像と音のつなぎを変える。気になる一枚から試せます。
          </p>
        </>
      )}
      <div className="cards">
        {STUDIES.map((item) => (
          <ReaderLink
            href={'/#studies/' + item.id}
            key={item.id}
            aria-current={item.id === current ? 'page' : undefined}
          >
            <img alt={item.study.altJa} src={item.study.image} loading="lazy" width="1672" height="941" />
            <div className="kicker">
              {DISCIPLINE_META[item.discipline].labelJa} <span>{item.id}</span>
            </div>
            <Heading>{item.study.titleJa}</Heading>
            {!current && (
              <div className="lesson-action">
                {labNames[item.id]} <Icon name="arrow" size={17} />
              </div>
            )}
          </ReaderLink>
        ))}
      </div>
    </section>
  );
}
