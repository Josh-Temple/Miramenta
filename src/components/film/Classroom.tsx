import { standalone } from '../../data/edition';
import { BY_ID, LESSONS, pathFor, practiceFor } from '../../data/entries';
import { ReaderLink } from '../ReaderLink';
import { Icon } from '../Controls';
import { Camera } from './Camera';
import { Dialogue } from './Dialogue';
import { Edit } from './Edit';

const sections = [
  [
    'camera',
    'カメラ',
    'カメラを動かす',
    '撮り方を選んで再生し、同じ時刻で A と B を切り替えます。「自分で設定」では4秒のショットを作れます。',
    'CN-021',
  ],
  [
    'dialogue',
    '会話',
    '観客の席を決める',
    '窓口の二人をどちらから撮ると、目が合って見えるでしょうか。平面図で、片方のカメラだけを移してみましょう。',
    'CN-025',
  ],
  [
    'edit',
    '編集',
    '「最終便」の編集',
    '窓口の封筒を、誰がベンチに残したのか。6枚の静止画を使って、順番や長さが違う短い物語を作ります。',
    'CN-033',
  ],
  [
    'guide',
    '技法一覧',
    '撮りたい場面から探す',
    '場面の目的に合わせて、映画の40技法をたどります。撮り方を決めたら、港の実習や手元の小物で試しましょう。',
    '',
  ],
] as const;

const paths = [
  {
    name: 'カメラをどこからどこへ運ぶ？',
    tip: 'パンで右を向くのと、右へ歩くのはどう違う？　近い杭と遠い塔の重なりを目印に。',
    ids: [17, 18, 8, 19, 20, 1, 21, 22, 23, 24, 32],
  },
  {
    name: '次にどこを見てほしい？',
    tip: '伝えたいのは場所、表情、それとも画面の外の気配？　まずカメラを固定して考えます。',
    ids: [7, 5, 29, 9, 2, 3, 6, 10, 16],
  },
  {
    name: '誰の目で会話を追う？',
    tip: '二人を同時に見る、片方の目を借りる、相手の反応を待つ。視点を決めてからカットを選びます。',
    ids: [30, 25, 26, 27, 4, 12, 28, 31, 38],
  },
  {
    name: '二枚の間に何を想像させる？',
    tip: 'つなぐ瞬間の動き、音、形に注目。見せる順と長さを分けて試します。',
    ids: [11, 13, 14, 15, 33, 34, 35, 36, 37, 39, 40],
  },
];
function Guide() {
  return (
    <div className="film-guide">
      {paths.map((group, i) => (
        <section key={group.name}>
          <div>
            <span className="kicker">
              <i />0{i + 1}　／　{group.ids.length} 技法
            </span>
            <h2>{group.name}</h2>
            <p className="muted">{group.tip}</p>
          </div>
          <ol>
            {group.ids.map((n) => {
              const e = BY_ID.get('CN-' + String(n).padStart(3, '0'))!;
              return (
                <li key={e.id}>
                  <ReaderLink href={pathFor(e)}>
                    <span className="mono">{e.id}</span>
                    <span>
                      <strong>{e.titleJa}</strong>
                      <span className="muted">{e.taglineJa}</span>
                    </span>
                    {e.motion && (
                      <span className="mono">
                        <Icon name="play" size={12} />
                        {e.motion.durationSeconds}s
                      </span>
                    )}
                    <Icon name="right" size={16} />
                  </ReaderLink>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
export default function Classroom({ choice, recipe }: { choice?: string; recipe?: string }) {
  const [active, , title, intro, cover] = sections.find((row) => row[0] === choice) ?? sections[0];
  return (
    <article className="secondary-page film-class">
      <div className="film-head">
        <div className="kicker">
          <i />
          映画教室　<span>FILM SCHOOL</span>
        </div>
        <nav aria-label="映画教室">
          {sections.map(([key, name]) => (
            <ReaderLink key={key} aria-current={active === key ? 'page' : undefined} href={'/#cinema/' + key}>
              {name}
            </ReaderLink>
          ))}
        </nav>
      </div>
      <h1>{title}</h1>
      <p className="intro">{intro}</p>
      {active === 'guide' ? (
        <Guide />
      ) : active === 'dialogue' ? (
        <Dialogue />
      ) : active === 'edit' ? (
        <Edit initial={recipe} />
      ) : (
        <Camera initial={recipe} />
      )}
      <ReaderLink
        className="fn-callout"
        href={
          '/#field/' +
          (active === 'camera'
            ? 'CN-021'
            : active === 'dialogue'
              ? 'CN-004'
              : active === 'edit'
                ? 'CN-015'
                : '')
        }
      >
        <span className="kicker">
          <i />
          現場ノート
        </span>
        <span>
          <strong>
            {active === 'camera'
              ? '24–70 mm で、どこまで寄れる？'
              : active === 'dialogue'
                ? '軸を越えたら何を挟む？'
                : active === 'edit'
                  ? '音を何コマ先に出す？'
                  : '場面の条件から撮り方を選ぶ'}
          </strong>
        </span>
        <span>
          実践を開く <Icon name="arrow" />
        </span>
      </ReaderLink>
      <section className="film-chapters">
        <div className="section-heading">
          <h2>港の三つの実習</h2>
          <ReaderLink href={standalone ? '/book/#film' : '/film/'} className="inline-link">
            映画の撮影ノート <Icon name="book" />
          </ReaderLink>
        </div>
        <div>
          {sections.slice(0, 3).map(([route, name, , , id]) => {
            const unit = LESSONS.find((l) => l.coverId === id)!;
            const shot = BY_ID.get(id)!.study!;
            return (
              <section key={route}>
                <ReaderLink href={'/#studies/' + id}>
                  <img alt={shot.altJa} src={shot.image} loading="lazy" width="1672" height="941" />
                  <span className="kicker">作例研究　/　{name}</span>
                  <h3>
                    {shot.titleJa} <Icon name="arrow" />
                  </h3>
                </ReaderLink>
                <p className="muted">{unit.introJa}</p>
                <div className="film-options">
                  {cover !== id && (
                    <ReaderLink className="inline-link" href={'/#cinema/' + route}>
                      実習を開く
                    </ReaderLink>
                  )}
                  <ReaderLink className="inline-link" href={practiceFor(unit.ids[0])}>
                    図を選ぶ {unit.ids.length} 問
                  </ReaderLink>
                </div>
              </section>
            );
          })}
        </div>
      </section>
      {!standalone && (
        <p className="film-download">
          <a
            className="inline-link"
            href={'/studio/#' + (active === 'dialogue' ? 'CN-004' : active === 'edit' ? 'CN-033' : 'CN-021')}
          >
            映画の実習室でCG映像を見比べる <Icon name="arrow" size={16} />
          </a>
          <br />
          <a className="inline-link" href="/studio/sequence/">
            渡すか、乗るか　7秒の短編を編集・上映する <Icon name="arrow" size={16} />
          </a>
          <br />
          授業や撮影先で使う　
          <a className="inline-link" href="https://github.com/Josh-Temple/Miramenta/releases/latest">
            比較動画・撮影ノート・現場ノートを入手 <Icon name="arrow" size={16} />
          </a>
        </p>
      )}
    </article>
  );
}
