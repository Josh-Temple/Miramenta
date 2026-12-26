import { ReaderLink } from './ReaderLink';
import { useState } from 'react';
import { composeVisualPrompt, studyModifier } from '../../scripts/vocabulary.mjs';
import { AXES, BY_ID, grouped, pathFor, STUDIES, type StudyEntry } from '../data/entries';
import { DISCIPLINE_META, type DisciplineId, type MiramentaEntry } from '../data/schema';
import { CopyButton, Icon } from './Controls';

type Selection = Partial<Record<DisciplineId, string>>;
function selectionFor(ids: string[]): Selection {
  return Object.fromEntries(ids.map((id) => [BY_ID.get(id)!.discipline, id]));
}

export default function PromptComboBuilder({
  initial,
  study,
  video,
}: {
  initial?: MiramentaEntry;
  study?: StudyEntry;
  video?: boolean;
}) {
  const start = study ?? (!initial ? STUDIES[0] : undefined);
  const [target, setTarget] = useState<'image' | 'video'>(
    video || study?.discipline === 'cinema' ? 'video' : 'image',
  );
  const [subject, setSubject] = useState(start?.study.subject ?? '');
  const [selected, setSelected] = useState<Selection>(() =>
    selectionFor(initial ? [initial.id] : (start?.study.ids ?? [])),
  );
  const [before, setBefore] = useState<string[]>([]);
  const entries = AXES.flatMap((axis) => BY_ID.get(selected[axis] ?? '') ?? []);
  const { prompt, negativeHints } = composeVisualPrompt(entries, subject, target, before);
  const avoid = negativeHints.join(', ');
  const adapted = entries.some((entry) => studyModifier(entries, entry.id));

  function preset(entry?: StudyEntry) {
    setSelected(selectionFor(entry?.study.ids ?? []));
    setSubject(entry?.study.subject ?? '');
    setTarget(entry?.discipline === 'cinema' ? 'video' : 'image');
    setBefore([]);
  }
  return (
    <section className="secondary-page builder">
      <div className="kicker">
        <i />
        PROMPT BUILDER
      </div>
      <h1>プロンプト作成</h1>
      <p className="intro">
        各分野から技法を一つずつ選べます。条件を比べるときは、一つの技法だけ A と B を切り替えてください。
      </p>
      <div className="presets">
        <span>作例から試す</span>
        {STUDIES.map((item) => (
          <button key={item.id} onClick={() => preset(item)}>
            <img alt="" width="64" height="36" src={item.study.image} />
            {item.study.titleJa}
          </button>
        ))}
      </div>
      <div className="builder-layout">
        <div className="builder-inputs">
          <div className="section-heading">
            <label htmlFor="subject">被写体と場面</label>
            <button className="reset" onClick={() => preset()}>
              <Icon name="reset" size={15} />
              クリア
            </button>
          </div>
          <textarea
            id="subject"
            value={subject}
            rows={3}
            placeholder="例　夕暮れの港で船を見送る人"
            onChange={(e) => setSubject(e.target.value)}
          />
          {AXES.map((axis) => {
            const entry = BY_ID.get(selected[axis] ?? '');
            const labels = entry && (studyModifier(entries, entry.id) ?? entry.singleVariableAB);
            const meta = DISCIPLINE_META[axis];
            return (
              <div className="axis" key={axis}>
                <label htmlFor={axis}>
                  {meta.labelJa} <span>{meta.labelEn}</span>
                </label>
                <select
                  id={axis}
                  value={entry?.id ?? ''}
                  onChange={(event) => {
                    setSelected({ ...selected, [axis]: event.target.value });
                    setBefore(before.filter((id) => id !== entry?.id));
                  }}
                >
                  <option value="">指定なし</option>
                  {grouped[axis].map((item) => (
                    <option value={item.id} key={item.id}>
                      {item.id}　{item.titleJa}
                    </option>
                  ))}
                </select>
                {entry && labels && (
                  <div className="axis-options">
                    <div className="segments" role="group" aria-label={meta.labelJa + 'の比較条件'}>
                      <button
                        aria-pressed={before.includes(entry.id)}
                        onClick={() => setBefore([...new Set([...before, entry.id])])}
                      >
                        A　{labels.beforeLabel}
                      </button>
                      <button
                        aria-pressed={!before.includes(entry.id)}
                        onClick={() => setBefore(before.filter((id) => id !== entry.id))}
                      >
                        B　{labels.afterLabel}
                      </button>
                    </div>
                    <ReaderLink href={pathFor(entry)} target="_blank" rel="noopener noreferrer">
                      解説 <Icon name="external" size={14} />
                    </ReaderLink>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <aside className="builder-result">
          <div className="section-heading">
            <h2>合成結果</h2>
            <div className="segments" role="group" aria-label="生成対象">
              <button aria-pressed={target === 'image'} onClick={() => setTarget('image')}>
                画像
              </button>
              <button aria-pressed={target === 'video'} onClick={() => setTarget('video')}>
                動画
              </button>
            </div>
          </div>
          <div className="prompt">
            <div className="prompt-head">
              <span className="mono">{target === 'image' ? 'IMAGE' : 'VIDEO'} PROMPT</span>
              <CopyButton text={prompt} />
            </div>
            <p aria-live="polite">{prompt || '被写体を入力するか、技法を選んでください。'}</p>
          </div>
          {avoid && (
            <div className="prompt negative">
              <div className="prompt-head">
                B で避けたい要素
                <CopyButton text={avoid} />
              </div>
              <p lang="en">{avoid}</p>
            </div>
          )}
          <p className="muted">
            {adapted
              ? 'この組み合わせでは、作例の場面に合わせて比較条件を書き換えています。A と B を一つずつ切り替えて、変わる言葉を比べましょう。'
              : '選んだ技法の例文をつないでいます。自由に組み合わせたときは、被写体やカメラの動き、光の向きが揃っているかを確認してください。'}
          </p>
        </aside>
      </div>
    </section>
  );
}
