import { useId, useState } from 'react';
import type { StudyEntry } from '../../data/entries';
import { ReaderLink } from '../ReaderLink';
import { Icon } from '../Controls';
import { Counter, Face, Master, Shoulder } from '../plates/terminal';
import { Playback, usePlayback } from '../Playback';

export function EdgeMask({ entry }: { entry: StudyEntry }) {
  const [left, setLeft] = useState(0);
  return (
    <>
      <div className="plate-frame">
        <img src={entry.study.image} alt={entry.study.altJa} />
        <div
          style={{
            position: 'absolute',
            inset: '0 auto 0 0',
            width: left + '%',
            background: '#151817',
            borderRight: left ? '1px solid #fff' : 'none',
          }}
        />
      </div>
      <div className="lab-controls">
        <button onClick={() => setLeft(0)}>全体</button>
        <input
          type="range"
          min="0"
          max="52"
          value={left}
          aria-label="左から隠す幅"
          aria-valuetext={left + '％'}
          onChange={(e) => setLeft(+e.target.value)}
        />
        <button onClick={() => setLeft(36)}>肩を隠す</button>
      </div>
      <p>左端から {left}％</p>
      <p className="muted">
        紙を当てるように、撮った画の一部を隠す実験です。
        {left < 25
          ? '視線の行き先にいる人の輪郭を追ってみましょう。'
          : left < 36
            ? '肩の下側にまだ黄土色が見えますか。'
            : '肩と一緒に、封筒の左の角まで隠れていませんか。'}
      </p>
      <ReaderLink href="/#cinema/dialogue" className="inline-link">
        撮影位置を選ぶ <Icon name="arrow" />
      </ReaderLink>
    </>
  );
}

const roles = ['乗客', '係員'];
function ReverseView({ index, far, shoulder }: { index: number; far: boolean; shoulder: boolean }) {
  const id = 'reverse' + useId().replace(/[^a-z0-9]/gi, '');
  return (
    <g transform={far ? 'translate(320) scale(-1 1)' : undefined}>
      {index === 0 ? (
        <>
          <Face />
          {shoulder && <Shoulder right />}
        </>
      ) : (
        <Counter shoulder={shoulder} id={id} />
      )}
    </g>
  );
}

export function Dialogue() {
  const [far, setFar] = useState([false, false]);
  const [shoulder, setShoulder] = useState(true);
  const [sequence, setSequence] = useState(false);
  const player = usePlayback(108);
  const which = Math.floor(player.frame / 36);
  const match = far[0] === far[1];
  const direction = (i: number) => ((i === 0) !== far[i] ? '右' : '左');
  const state = roles.map((role, i) => role + 'は' + direction(i) + '向き').join('、');
  const cues = [
    { frame: 0, textJa: '全景' },
    { frame: 36, textJa: '乗客' },
    { frame: 72, textJa: '係員' },
  ];
  return (
    <section className="film-lab dialogue-lab" aria-label="会話の撮影実習">
      <div className="lab-toolbar">
        <div className="segments">
          <button
            aria-pressed={!sequence}
            onClick={() => {
              player.seek(0);
              setSequence(false);
            }}
          >
            2枚を並べる
          </button>
          <button
            aria-pressed={sequence}
            onClick={() => {
              setSequence(true);
              player.playFromStart();
            }}
          >
            つないで再生
          </button>
        </div>
        <label>
          <input type="checkbox" checked={shoulder} onChange={(e) => setShoulder(e.target.checked)} />{' '}
          肩を入れる
        </label>
      </div>
      <div className="lab-columns">
        <div>
          {sequence ? (
            <div className="sequence">
              <div className="plate-frame">
                <svg
                  viewBox="0 0 320 180"
                  role="img"
                  aria-label={
                    which === 0
                      ? '左に乗客、右に係員の全景'
                      : roles[which - 1] + 'は' + direction(which - 1) + '向き'
                  }
                >
                  {which === 0 ? (
                    <Master />
                  ) : (
                    <ReverseView index={which - 1} far={far[which - 1]} shoulder={shoulder} />
                  )}
                </svg>
              </div>
              <Playback player={player} cues={cues} />
            </div>
          ) : (
            <div className="takes">
              {roles.map((role, i) => (
                <figure key={role}>
                  <div className="plate-frame">
                    <svg
                      viewBox="0 0 320 180"
                      role="img"
                      aria-label={role + 'が' + direction(i) + 'を向いている'}
                    >
                      <ReverseView index={i} far={far[i]} shoulder={shoulder} />
                    </svg>
                  </div>
                  <figcaption>
                    <b>
                      0{i + 1}　{role}
                    </b>
                    {direction(i)}向き
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
          <div className="director-feedback" aria-live="polite">
            <div className="kicker">
              <i /> {state}
            </div>
            <h2>
              {match ? (far[0] ? '二人の左右が全景から反転' : '向かい合う二人') : '二人が同じ方向を向く'}
            </h2>
            <p>
              {match
                ? far[0]
                  ? '両方を奥から撮ると向きは噛み合います。ただし手前からの全景とは左右が逆。奥からの全景で位置を示し直すとしたら、誰が左になるでしょう。'
                  : '二台とも線の手前です。乗客の目は右、係員の目は左を向き、全景で示した左右とも揃います。次は片方だけ奥へ移してみましょう。'
                : '片方のカメラだけが二人を結ぶ線を越えています。「つないで再生」で全景に戻り、どちらの目線が逆になったか確かめましょう。'}
            </p>
          </div>
        </div>
        <div className="director-plan">
          <h2>二人を結ぶ線</h2>
          <p className="muted">真上からの図です。番号を押して、撮る側を選びます。</p>
          <div className="axis-map">
            <svg viewBox="0 0 320 240" aria-hidden="true">
              <path d="M0 120H320V240H0Z" fill="#4a979f" opacity=".11" />
              <rect x="131" y="72" width="58" height="96" rx="2" fill="#b98051" opacity=".48" />
              <rect x="142" y="111" width="24" height="15" fill="#be4224" />
              <path d="M5 120H315" stroke="currentColor" strokeDasharray="5 3" />
              {roles.map((role, i) => (
                <g key={i}>
                  <g transform={'translate(' + (i ? 238 : 82) + ' 120) scale(' + (i ? -1 : 1) + ' 1)'}>
                    <circle r="14" fill={i ? '#305c71' : '#cc8627'} />
                    <path d="M11-6L22 0L11 6Z" fill={i ? '#305c71' : '#cc8627'} />
                  </g>
                  <text fill="currentColor" x={i ? 279 : 41} y="113" fontSize="13" textAnchor="middle">
                    {role}
                  </text>
                  <path
                    d={'M' + (i ? 80 : 240) + ' ' + (far[i] ? 36 : 204) + 'L' + (i ? 238 : 82) + ' 120'}
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth="2"
                  />
                </g>
              ))}
              <text fill="currentColor" x="160" y="32" textAnchor="middle">
                奥
              </text>
              <text fill="currentColor" x="160" y="219" textAnchor="middle">
                手前
              </text>
            </svg>
            {roles.map((role, i) =>
              [false, true].map((back) => (
                <button
                  key={i + String(back)}
                  aria-pressed={far[i] === back}
                  className={sequence && which === i + 1 && far[i] === back ? 'live' : ''}
                  style={{ top: back ? '15%' : '85%', left: i ? '25%' : '75%' }}
                  onClick={() => setFar(far.map((v, k) => (i === k ? back : v)))}
                  aria-label={'0' + (i + 1) + ' ' + role + 'を' + (back ? '奥' : '手前') + 'から撮る'}
                >
                  0{i + 1}
                </button>
              )),
            )}
          </div>
          <div className="plan-row">
            <span>01 乗客　02 係員</span>
            <button
              className="film-button"
              onClick={() => {
                player.seek(0);
                setFar([false, false]);
                setShoulder(true);
              }}
            >
              <Icon name="reset" size={16} />
              戻す
            </button>
          </div>
          <p className="muted">
            顔の向きを比べるための模式図です。線の反対側の画は、背景も含めて左右を反転しています。
          </p>
        </div>
      </div>
      <details className="film-note">
        <summary>線を越えて撮りたいときは？</summary>
        <p>
          二人が入る全景で、片方が相手の向こうへ歩く様子を見せます。動きが止まったところで新しい線を引き直し、寄りへ切り替えます。カメラが線を越える過程を一つのショットで見せる方法もあります。観客が位置関係を更新できたか確認しましょう。
        </p>
      </details>
    </section>
  );
}
