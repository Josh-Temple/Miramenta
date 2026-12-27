import { ReaderLink } from './ReaderLink';
import { useState } from 'react';
import { BY_ID, ENTRIES, pathFor, practiceFor } from '../data/entries';
import { DISCIPLINE_META, type MiramentaEntry } from '../data/schema';
import { Bookmark, CopyButton, Icon, type SavedProps } from './Controls';
import { ComparisonStage } from './ComparisonStage';
import { RelatedTerms } from './Glossary';
import { Card } from './Gallery';

function Vocabulary({ entry }: { entry: MiramentaEntry }) {
  const [video, setVideo] = useState(false);
  const p = entry.promptVocabulary;
  const ab = entry.singleVariableAB;
  return (
    <section className="vocabulary">
      <div className="section-heading">
        <h2>生成用プロンプト</h2>
        <div className="segments" role="group" aria-label="プロンプトの種類">
          <button aria-pressed={!video} onClick={() => setVideo(false)}>
            画像
          </button>
          <button aria-pressed={video} onClick={() => setVideo(true)}>
            動画
          </button>
        </div>
      </div>
      <p className="muted">
        同じ被写体の説明に、A と B をそれぞれ加えて試します。生成結果はモデルや設定でも変わります。
      </p>
      <div className="pair">
        {(video ? [p.beforeVideoPrompt, p.videoPrompt] : [p.beforeImagePrompt, p.imagePrompt]).map(
          (text, i) => (
            <div className="prompt" key={text}>
              <div className="prompt-head">
                <b className={i ? 'letter after' : 'letter before'}>{i ? 'B' : 'A'}</b>
                {i ? ab.afterLabel : ab.beforeLabel}
                <CopyButton text={text} />
              </div>
              <p lang="en">{text}</p>
            </div>
          ),
        )}
      </div>
      <dl className="terms">
        <div>
          <dt>調整の目安</dt>
          <dd lang="en">{p.keyParameters.join(' · ')}</dd>
        </div>
        <div>
          <dt>B で避けたい要素</dt>
          <dd lang="en">{p.negativeHints.join(', ')}</dd>
        </div>
      </dl>
      <ReaderLink className="inline-link" href={'/#builder/' + entry.id + (video ? '/video' : '')}>
        この技法を使ってプロンプトを作る
        <Icon name="arrow" />
      </ReaderLink>
    </section>
  );
}

export function EntryDetailView({ entry, ...saved }: SavedProps & { entry: MiramentaEntry }) {
  const index = ENTRIES.indexOf(entry);
  const prev = ENTRIES[index - 1];
  const next = ENTRIES[index + 1];
  const ab = entry.singleVariableAB;
  const meta = DISCIPLINE_META[entry.discipline];
  const number = Number(entry.id.slice(3));
  const training =
    number >= 17 && number <= 24
      ? 'camera/' + entry.id
      : [1, 5, 8, 32].includes(number)
        ? 'camera/manual'
        : [4, 12, 25, 26, 27, 28, 30, 31].includes(number)
          ? 'dialogue'
          : number >= 33 || number === 13
            ? 'edit'
            : 'guide';
  return (
    <article className="detail secondary-page">
      <div className="crumbs">
        <ReaderLink href="/#atlas">
          <Icon name="left" size={15} />
          技法図鑑
        </ReaderLink>
        <span>/</span>
        <ReaderLink href={'/?discipline=' + entry.discipline + '#atlas'}>{meta.labelJa}</ReaderLink>
        <span>/</span>
        <span className="mono">{entry.id}</span>
        <Bookmark id={entry.id} {...saved} />
      </div>
      <header className="detail-head">
        <h1>{entry.titleJa}</h1>
        <span lang="en">{entry.titleEn}</span>
        <p>{entry.taglineJa}</p>
      </header>
      <ComparisonStage entry={entry} />
      {entry.discipline === 'cinema' && (
        <div className="film-options film-callout">
          <ReaderLink className="inline-link" href={'/#cinema/' + training}>
            {training === 'camera/manual'
              ? '自分でカメラを動かす'
              : training.startsWith('camera')
                ? 'カメラ位置を図で追う'
                : training === 'dialogue'
                  ? '会話の撮影位置を選ぶ'
                  : training === 'edit'
                    ? '6枚の作例で編集する'
                    : '映画教室で関連技法を探す'}{' '}
            <Icon name="arrow" size={16} />
          </ReaderLink>
          {training !== 'guide' && <ReaderLink href="/#cinema/guide">映画教室の一覧</ReaderLink>}
        </div>
      )}
      <dl className="experiment">
        <div>
          <dt>変えるもの</dt>
          <dd>{ab.variable}</dd>
        </div>
        <div>
          <dt>揃える条件</dt>
          <dd>{ab.fixedJa}</dd>
        </div>
      </dl>
      <div className="reading">
        <div>
          <h2>見比べるポイント</h2>
          <p>{entry.summaryJa}</p>
          <p>{ab.visualDiffJa}</p>
          <h3>うまくいかないとき</h3>
          <p>{ab.commonFailureJa}</p>
          <div className="keywords">
            {entry.keywords.map((word) => (
              <ReaderLink href={'/?q=' + encodeURIComponent(word) + '#atlas'} key={word}>
                # {word}
              </ReaderLink>
            ))}
          </div>
        </div>
        <aside>
          <h2>
            <Icon name="book" size={22} />
            実際に試す
          </h2>
          <p>{entry.practiceJa}</p>
          <ReaderLink className="inline-link test-link" href={practiceFor(entry.id)}>
            図を選ぶ練習へ <Icon name="arrow" size={17} />
          </ReaderLink>
          <ReaderLink className="inline-link book-link" href={'/book/#' + entry.id}>
            印刷用の観察ノートへ <Icon name="arrow" size={17} />
          </ReaderLink>
          {entry.study && (
            <ReaderLink className="related-study" href={'/#studies/' + entry.id}>
              <img width="1672" height="941" alt={entry.study.altJa} src={entry.study.image} loading="lazy" />
              <span>
                作例を読む　{entry.study.titleJa}
                <Icon name="arrow" />
              </span>
            </ReaderLink>
          )}
        </aside>
      </div>
      <ReaderLink className="fn-callout" href={'/#field/' + entry.id}>
        <span className="kicker">
          <i />
          現場ノート<span>{entry.fieldNote.roleJa}</span>
        </span>
        <span>
          <strong>{entry.fieldNote.titleJa}</strong>
          <span>{entry.fieldNote.questionJa}</span>
        </span>
        <span>
          {entry.fieldNote.project ? '条件を変えて試す' : '判断の目安を見る'} <Icon name="arrow" />
        </span>
      </ReaderLink>
      <RelatedTerms id={entry.id} />
      <Vocabulary entry={entry} />
      <section className="companions">
        <h2>続けて学ぶ</h2>
        <div className="related-cards">
          {entry.related.map((item) => (
            <Card entry={BY_ID.get(item.id)!} key={item.id} note={item.reasonJa} {...saved} />
          ))}
        </div>
        <div className="resources">
          {entry.fragmentaLinks.map((link) => (
            <ReaderLink
              target="_blank"
              rel="noopener noreferrer"
              href={link.url}
              key={link.url}
              title={link.relationJa}
            >
              {link.labelJa}
              <Icon name="external" size={14} />
            </ReaderLink>
          ))}
          <ReaderLink href={'/api/v1/entries/' + entry.id + '.json'}>
            仕様を JSON で開く <Icon name="arrow" size={15} />
          </ReaderLink>
        </div>
      </section>
      <nav aria-label="前後の技法" className="adjacent">
        {prev && (
          <ReaderLink href={pathFor(prev)}>
            <span>← 前の技法　{prev.id}</span>
            {prev.titleJa}
          </ReaderLink>
        )}
        {next && (
          <ReaderLink href={pathFor(next)} className="next">
            <span>{next.id}　次の技法 →</span>
            {next.titleJa}
          </ReaderLink>
        )}
      </nav>
    </article>
  );
}
