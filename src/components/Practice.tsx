import { ReaderLink } from './ReaderLink';
import { useEffect, useRef, useState } from 'react';
import { BY_ID, LESSONS, PRACTICE_PATH, STUDIES, pathFor, practiceFor } from '../data/entries';
import type { Lesson, MiramentaEntry } from '../data/schema';
import { Icon } from './Controls';
import { SchematicPlate, PlateDescriptions } from './SchematicPlate';

type Pick = MiramentaEntry['check']['target'];
type Answers = Partial<Record<string, Pick>>;
const storageKey = 'miramenta-practice';
const number = (n: number) => String(n).padStart(2, '0');
const overview = (lesson: Lesson) => PRACTICE_PATH + '/' + lesson.id;
function loadAnswers(): Answers {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) || '{}');
    const result: Answers = {};
    for (const [id, target] of Object.entries(value)) {
      if (BY_ID.has(id) && (target === 'A' || target === 'B')) result[id] = target;
    }
    return result;
  } catch {
    return {};
  }
}

function LessonList({ answers }: { answers: Answers }) {
  return (
    <section className="secondary-page lessons">
      <div className="kicker">
        <i />
        VISUAL PRACTICE
      </div>
      <h1>見る練習</h1>
      <p className="intro">
        表現したいことに合わせて、二枚の図から一枚を選びます。選んだあとに、見分ける手掛かりと技法名が分かります。解答はこのブラウザに記録されます。
      </p>
      <ReaderLink className="inline-link book-link" href="/book/">
        <Icon name="book" size={19} />
        印刷用の観察ノートを開く <Icon name="arrow" size={16} />
      </ReaderLink>
      <div className="cards">
        {LESSONS.map((lesson, i) => {
          const { ids, id, titleJa } = lesson;
          const done = ids.filter((key) => answers[key]).length;
          const next = ids.find((key) => !answers[key]);
          const cover = STUDIES[i].study;
          return (
            <article className="lesson-card" key={id}>
              <ReaderLink href={next ? practiceFor(next) : overview(lesson)}>
                <img src={cover.image} width="1672" height="941" alt="" loading={i > 3 ? 'lazy' : 'eager'} />
                <div className="card-meta">
                  練習 {number(i + 1)}{' '}
                  <span>
                    {done} / {ids.length} 問
                  </span>
                </div>
                <h2>{titleJa}</h2>
                <p>{lesson.introJa}</p>
                <div className="lesson-action">
                  {done === 0 ? '始める' : next ? '続きから' : '振り返る'} <Icon name="arrow" size={17} />
                </div>
              </ReaderLink>
              {done > 0 && next && (
                <ReaderLink href={overview(lesson)} className="progress-link">
                  解答を確認
                </ReaderLink>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

function Review({ lesson, answers }: { lesson: Lesson; answers: Answers }) {
  const list = lesson.ids.map((id) => BY_ID.get(id)!);
  const correct = list.filter((e) => answers[e.id] === e.check.target).length;
  const next = list.find((e) => !answers[e.id]);
  const missed = list.filter((e) => answers[e.id] && answers[e.id] !== e.check.target);
  const retry = missed[0];
  const study = BY_ID.get(lesson.coverId)!.study!;
  return (
    <section className="review">
      <h1>{lesson.titleJa}</h1>
      <p className="intro">
        {list.length} 問のうち {correct}{' '}
        問で、ねらいに合う図を選びました。技法名を選ぶと、その問題をもう一度試せます。
      </p>
      <div className="review-layout">
        <div>
          <ol>
            {list.map((e, i) => (
              <li key={e.id}>
                <ReaderLink href={practiceFor(e.id)}>
                  <span className="mono">{number(i + 1)}</span>
                  {e.titleJa}
                  <span className={answers[e.id] === e.check.target ? 'hit' : ''}>
                    {!answers[e.id] ? '未解答' : answers[e.id] === e.check.target ? '正解' : '復習'}
                  </span>
                </ReaderLink>
              </li>
            ))}
          </ol>
          <div className="review-options">
            {next && (
              <ReaderLink className="primary" href={practiceFor(next.id)}>
                続きから <Icon name="arrow" />
              </ReaderLink>
            )}
            {retry && (
              <ReaderLink
                className={next ? 'inline-link' : 'primary'}
                href={practiceFor(retry.id) + '/review'}
              >
                間違えた {missed.length} 問を復習 <Icon name="arrow" />
              </ReaderLink>
            )}
            {!next && !retry && (
              <ReaderLink className="primary" href={PRACTICE_PATH}>
                他のテーマへ <Icon name="arrow" />
              </ReaderLink>
            )}
            {!next && (
              <ReaderLink className="inline-link" href={practiceFor(lesson.ids[0])}>
                最初から解く <Icon name="reset" size={16} />
              </ReaderLink>
            )}
          </div>
        </div>
        <aside>
          <h2>制作課題</h2>
          <p>{lesson.projectJa}</p>
          <div className="reflect">
            <h3>できたら確かめる</h3>
            {lesson.reflectJa}
          </div>
          <ReaderLink className="inline-link book-link" href={'/book/#answers-' + lesson.id}>
            章末の記録用紙を開く <Icon name="arrow" size={16} />
          </ReaderLink>
          <ReaderLink className="related-study" href={'/#studies/' + lesson.coverId}>
            <img src={study.image} width="1672" height="941" alt={study.altJa} />
            <span>
              作例を読む　{study.titleJa}
              <Icon name="arrow" />
            </span>
          </ReaderLink>
        </aside>
      </div>
    </section>
  );
}
function Question({
  lesson,
  entry,
  record,
  review,
  answers,
}: {
  lesson: Lesson;
  entry: MiramentaEntry;
  record: (side: Pick) => void;
  review: boolean;
  answers: Answers;
}) {
  const { id, singleVariableAB: ab, check } = entry;
  const [choice, setChoice] = useState<Pick>();
  const explain = useRef<HTMLDivElement>(null);
  const index = lesson.ids.indexOf(id);
  // Go forward through the mistakes once. A missed retry stays on the review
  // sheet without creating an endless loop at the last question.
  const next = review
    ? lesson.ids.slice(index + 1).find((key) => answers[key] && answers[key] !== BY_ID.get(key)!.check.target)
    : lesson.ids[index + 1];
  const matched = choice === check.target;
  useEffect(() => {
    if (choice) explain.current?.scrollIntoView({ block: 'nearest' });
  }, [choice]);

  return (
    <>
      <div className="question-progress">
        <span>
          {review ? '復習　' : ''}
          {lesson.titleJa}
        </span>
        <span className="mono">
          {number(index + 1)} / {number(lesson.ids.length)}
        </span>
      </div>
      <h1>{check.questionJa}</h1>
      <div className="pair exercise-pair" role="group" aria-label="ねらいに合う図を選択">
        {(['A', 'B'] as const).map((side) => {
          const a = side === 'A';
          const label = a ? ab.beforeLabel : ab.afterLabel;
          const description = a ? ab.beforeAltJa : ab.afterAltJa;
          const target = !!choice && side === check.target;
          return (
            <button
              key={side}
              aria-label={side + ' ' + (choice ? label : 'この図を選ぶ')}
              aria-description={description}
              data-correct={target || undefined}
              aria-pressed={side === choice}
              onClick={() => {
                if (choice) return;
                setChoice(side);
                record(side);
              }}
              aria-disabled={!!choice}
            >
              <div className="plate-frame">
                <SchematicPlate
                  diagramKey={entry.diagramKey}
                  mode={a ? 'before' : 'after'}
                  label={description}
                />
              </div>
              <span className="exercise-label">
                <b className="letter">{side}</b>
                {choice ? label : 'この図を選ぶ'}
                {target && <Icon name="check" />}
              </span>
            </button>
          );
        })}
      </div>
      <PlateDescriptions ab={ab} />
      <div className="answer" ref={explain}>
        <div role="status" aria-atomic="true">
          {choice && (
            <>
              <h2>{matched ? '正解です' : '選んだのは ' + choice + '。ねらいに合うのは ' + check.target}</h2>
              <p>{check.reasonJa}</p>
            </>
          )}
        </div>
        {choice && (
          <div className="answer-actions">
            <ReaderLink className="inline-link" href={pathFor(entry)}>
              {entry.titleJa}の解説 <Icon name="arrow" size={17} />
            </ReaderLink>
            <ReaderLink
              className="primary"
              href={next ? practiceFor(next) + (review ? '/review' : '') : overview(lesson)}
            >
              {next ? (review ? '次の復習へ' : '次の問題') : '振り返る'}
              <Icon name="arrow" />
            </ReaderLink>
          </div>
        )}
      </div>
    </>
  );
}

export default function Practice({
  unit,
  id,
  review = false,
}: {
  unit?: string;
  id?: string;
  review?: boolean;
}) {
  const [answers, setAnswers] = useState<Answers>(loadAnswers);
  const [temporary, setTemporary] = useState(false);
  const lesson = LESSONS.find((l) => l.id === unit);
  const entry = lesson?.ids.includes(id ?? '') ? BY_ID.get(id!) : undefined;

  function record(side: Pick) {
    if (!entry) return;
    const updated = { ...answers, ...(temporary ? {} : loadAnswers()), [entry.id]: side };
    setAnswers(updated);
    try {
      localStorage.setItem(storageKey, JSON.stringify(updated));
      setTemporary(false);
    } catch {
      setTemporary(true);
    }
  }
  return (
    <>
      {temporary && (
        <p role="status" className="muted">
          ブラウザに記録できないため、この画面を離れると解答が消えます。
        </p>
      )}
      {!lesson ? (
        <LessonList answers={answers} />
      ) : (
        <article className="secondary-page practice">
          <div className="crumbs">
            <ReaderLink href={PRACTICE_PATH}>
              <Icon name="left" size={15} />
              見る練習
            </ReaderLink>
            <span>/</span>
            <ReaderLink href={overview(lesson)}>練習 {number(LESSONS.indexOf(lesson) + 1)} の記録</ReaderLink>
          </div>
          {entry ? (
            <Question
              key={entry.id + (review ? '-retry' : '')}
              lesson={lesson}
              entry={entry}
              record={record}
              review={review}
              answers={answers}
            />
          ) : (
            <Review lesson={lesson} answers={answers} />
          )}
        </article>
      )}
    </>
  );
}
