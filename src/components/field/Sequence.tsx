import { useId, useRef, useState } from 'react';
import { Counter, Face, Master } from '../plates/terminal';
import { usePlayback, Playback } from '../Playback';
import { Buttons, Bench, Choice, Range, saveCsv, useSettings, type LabProps, type Report } from './tools';
import { fixed, frameId, signed } from './model';
import { ReaderLink } from '../ReaderLink';

function AxisMap({ first, second, wide }: { first: boolean; second: boolean; wide: boolean }) {
  const point = (x: number, y: number, end: number, n: string) => (
    <g>
      <path
        d={'M' + x + ' ' + y + 'L' + end + ' 117'}
        stroke="#1d4746"
        strokeWidth="2"
        strokeDasharray={n === '全景' ? '4 4' : undefined}
      />
      <rect x={x - 24} y={y - 14} rx="2" width="48" height="28" fill="#183c3a" />
      <text x={x} y={y + 5} textAnchor="middle" fill="white" fontSize="15" fontWeight="600">
        {n}
      </text>
    </g>
  );
  return (
    <svg
      className="fn-map"
      role="img"
      aria-label={
        '平面図。左の乗客と右の係員を結ぶ軸。乗客のカメラは' +
        (first ? '奥' : '手前') +
        '、係員のカメラは' +
        (second ? '奥' : '手前') +
        '。' +
        (wide ? '新しい側の全景を追加。' : '')
      }
      viewBox="0 0 460 234"
    >
      <rect width="460" height="117" fill="#f7e8da" />
      <rect y="117" width="460" height="117" fill="#dfeae5" />
      <path d="M16 117H444" stroke="#374844" strokeWidth="1.6" strokeDasharray="6 5" />
      <g fontSize="14" fill="#1c4643">
        <text x="16" y="24">
          奥側
        </text>
        <text x="16" y="218">
          手前側
        </text>
        <text x="230" y="108" textAnchor="middle" fontWeight="600">
          視線軸
        </text>
      </g>
      {point(315, first ? 33 : 201, 114, 'C1')}
      {point(145, second ? 33 : 201, 346, first === second ? 'C2' : 'C3')}
      {wide && point(230, second ? 33 : 201, 230, '全景')}
      <g fill="#a63517">
        <circle cx="114" cy="117" r="25" />
        <path d="M133 107L151 117 133 127Z" />
      </g>
      <g fill="#203853">
        <circle cx="346" cy="117" r="25" />
        <path d="M327 107L309 117 327 127Z" />
      </g>
      <g fontSize="15" fontWeight="600" fill="white" textAnchor="middle">
        <text x="114" y="122">
          乗客
        </text>
        <text x="346" y="122">
          係員
        </text>
      </g>
    </svg>
  );
}

function Shot({
  index,
  back,
  label,
  active,
}: {
  index: number;
  back: boolean;
  label: string;
  active: boolean;
}) {
  const id = 'angle' + useId().replace(/[^a-z0-9]/gi, '');
  return (
    <figure data-active={active}>
      <svg role="img" aria-label={label} viewBox="0 0 320 180">
        <g transform={back ? 'translate(320) scale(-1 1)' : undefined}>
          {index === 0 ? <Face /> : index === 1 ? <Counter id={id} /> : <Master />}
        </g>
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  );
}

export function Dialogue(props: LabProps) {
  const opts = useSettings(
    props,
    [0, 1],
    [
      [0, 1],
      [0, 2],
    ],
  );
  const [side, mode] = opts.values;
  const first = !!side;
  const second = first !== (mode !== 0);
  const wide = mode === 2;
  const reverse = mode === 0 ? 'C2' : 'C3';
  const a = first ? '左' : '右',
    b = second ? '右' : '左';
  const poses = [
    { index: 0, back: first, label: 'C1　乗客は' + a + '向き' },
    ...(wide ? [{ index: 2, back: second, label: '全景　左に' + (second ? '係員' : '乗客') }] : []),
    { index: 1, back: second, label: reverse + '　係員は' + b + '向き' },
  ];
  const player = usePlayback(poses.length * 24);
  const choose = (s: number, m: number) => {
    player.seek(0);
    opts.change([s, m]);
  };
  const map = <AxisMap first={first} second={second} wide={wide} />;
  const csv = [
    [
      'CN-004_撮影割り例',
      'カメラ',
      'カメラ側',
      '内容',
      '出力IN_0起点',
      '出力OUT_含まず',
      'fps',
      '持ち手の記録',
      '番号札の向き',
      '観察',
    ],
    ...poses.map((p, i) => [
      i + 1,
      p.index === 2 ? '全景' : p.index === 0 ? 'C1' : reverse,
      p.back ? '奥側' : '手前側',
      p.label,
      i * 24,
      (i + 1) * 24,
      24,
      '',
      '',
      '',
    ]),
  ]
    .map((row) => row.join(','))
    .join('\r\n');
  const report: Report = {
    headline:
      mode === 0
        ? '顔の向きが対になる。'
        : wide
          ? '新しい側から二人の位置を示し直す。'
          : '二人とも画面の' + a + 'を見る。',
    advice:
      mode === 0
        ? '対話の向きを保つなら、この二つの寄りでつなぐ。視線の高さと封筒の持ち手も確認する。'
        : wide
          ? '寄りの向きは同じでも、全景で新しい並びを示せる。1秒長くなる分、場面の間も見直す。'
          : '会話をはっきり読ませたいなら、反対側のC3を同じ側のC2に替える。撮り直しが難しい場合は、新しい側の全景を挟んで比べる。',
    settings:
      '乗客は左、係員は右。C1は' +
      (first ? '奥側' : '手前側') +
      '、' +
      reverse +
      'は' +
      (second ? '奥側' : '手前側') +
      '。' +
      poses.map((p) => p.label).join(' → ') +
      '。各1秒、24 fps。',
    stats: [
      ['乗客の視線', a + '向き'],
      ['係員の視線', b + '向き'],
      ['軸との関係', mode ? '反対側' : '同じ側'],
      ['合計', poses.length + ' 秒'],
    ],
    print: map,
    alert: mode === 1,
  };
  return (
    <Bench
      {...props}
      settings={{ ...opts, reset: () => choose(0, 1) }}
      report={report}
      extra={
        <div className="fn-review">
          <h2>向きと切点を照合する</h2>
          <div className="fn-shot-plan">
            {poses.map((p, i) => (
              <div key={p.label}>
                <Shot {...p} active={i === Math.floor(player.frame / 24)} />
                <span>
                  {frameId(i * 24)}〜{frameId(i * 24 + 23)}　{p.back ? '奥側' : '手前側'}
                </span>
              </div>
            ))}
          </div>
          <p>
            C1は乗客の寄り。係員の寄りは、C1と同じ側がC2、反対側がC3です。台詞の前後や全景を挟んだ場合も、係員がどちらの手で封筒を持っていたか見直します。
          </p>
          <button
            className="fn-action"
            onClick={() => saveCsv('Miramenta-CN004-' + (mode + 1) + '.csv', csv)}
          >
            撮影割りをCSVで保存
          </button>
          <p className="fn-legend">
            この図は顔の向きを比べるため、反対側を左右反転で示します。実写では番号札の文字や利き手を反転させず、カメラの位置を変えて収録してください。
          </p>
        </div>
      }
    >
      <div className="fn-layout">
        <div className="fn-monitor">
          <div className="fn-two-up">
            {map}
            <Shot {...poses[Math.floor(player.frame / 24)]} active />
          </div>
          <div className="fn-strip">
            {poses.map((s, i) => (
              <button
                key={s.index}
                onClick={() => player.seek(i * 24)}
                aria-current={i === Math.floor(player.frame / 24) ? 'step' : undefined}
              >
                {s.label}
              </button>
            ))}
          </div>
          <Playback player={player} />
        </div>
        <div className="fn-controls">
          <h2>切り返しを選ぶ</h2>
          <Choice
            label="C1 乗客を撮る位置"
            value={side}
            items={[
              [0, '手前側'],
              [1, '奥側'],
            ]}
            onChange={(s) => choose(s, mode)}
          />
          <Buttons
            label="つなぎ方"
            options={['同じ側でつなぐ', '軸を越えて直結', '新しい側の全景を挟む']}
            index={mode}
            select={(m) => choose(side, m)}
          />
          <p>顔の向きと、二人の並びを確認します。カット名を選ぶと、その画から再生できます。</p>
          <ReaderLink className="fn-plain" href="/#cinema/dialogue">
            肩越しの画も比べる →
          </ReaderLink>
        </div>
      </div>
    </Bench>
  );
}

function Transfer({ source, close }: { source: number; close: boolean }) {
  // Two views of one movement with a common 24 fps source clock.
  const reach = Math.max(0, Math.min(1, (source - 12) / 24));
  const id = useId().replace(/[^a-z0-9]/gi, '');
  return (
    <svg
      role="img"
      aria-label={(close ? '寄り' : '全景') + ' 元の動作 ' + frameId(source)}
      viewBox="0 0 320 180"
    >
      {close ? <Counter id={id} reaching={reach} /> : <Master reach={reach} />}
      <g>
        <rect x="7" y="7" width="73" height="18" rx="1" fill="#11241f" opacity=".9" />
        <text x="14" y="20" fontSize="10" fill="white">
          {close ? '寄り' : '全景'}　{frameId(source)}
        </text>
      </g>
    </svg>
  );
}

export function MatchCut(props: LabProps) {
  const opts = useSettings(props, [-2], [[-6, 6]]);
  const [offset] = opts.values;
  const player = usePlayback(48, 24, 23);
  const { frame } = player;
  const source = frame < 24 ? frame : frame + offset;
  const choose = (n: number) => {
    player.seek(24);
    opts.change([n]);
  };
  const start = 24 + offset;
  const edges = (
    <div className="fn-pair">
      <Transfer source={23} close={false} />
      <Transfer source={start} close />
    </div>
  );
  const report: Report = {
    headline:
      offset === 0
        ? '元の動作が1コマずつ進む。'
        : offset < 0
          ? '元の動作が' + -offset + 'コマ分重なる。'
          : '元の動作が' + offset + 'コマ分飛ぶ。',
    advice:
      '全景はF023まで。寄りは' +
      frameId(start) +
      'から始まる。' +
      (offset === 0
        ? '時間がつながっていても構図が変わるので、指先と封筒を通常速度で確認する。'
        : offset < 0
          ? '手が戻るように感じたら、寄りの開始点を後ろへずらす。'
          : '手渡しが急に見えるなら、寄りの開始点を前へ戻す。'),
    settings:
      '2秒・24 fps。画の切替は出力のF024。素材の両端に6コマ以上の余裕を持たせて同期した二つの画を使う。頭のずれは' +
      signed(offset, 0) +
      'コマ。',
    stats: [
      ['全景の末尾', 'F023'],
      ['寄りの先頭', frameId(start)],
      ['寄りの末尾', frameId(start + 23)],
      ['時間のずれ', signed((offset * 1000) / 24, 1) + ' ms'],
    ],
    print: edges,
    alert: offset !== 0,
  };
  return (
    <Bench
      {...props}
      report={report}
      settings={{ ...opts, reset: () => choose(-2) }}
      extra={
        <div className="fn-inline-figure">
          <h3>切点の直前と直後</h3>
          {edges}
          <p className="fn-legend">
            図の番号は同期した元の動作。再生位置は編集後の48コマです。二つの画で封筒の角が移る向きを比べます。
          </p>
        </div>
      }
    >
      <div className="fn-layout">
        <div className="fn-monitor">
          <Transfer source={source} close={frame >= 24} />
          <Playback
            player={player}
            cues={[
              { frame: 23, textJa: '全景の末尾' },
              { frame: 24, textJa: '寄りの先頭' },
            ]}
          />
        </div>
        <div className="fn-controls">
          <h2>二つ目の頭をずらす</h2>
          <Buttons
            label="動作のつなぎ方"
            options={['2コマ戻す', '連続', '2コマ進める']}
            index={[-2, 0, 2].indexOf(offset)}
            select={(i) => choose([-2, 0, 2][i])}
          />
          <Range
            label="同期点からのずれ"
            value={offset}
            min={-6}
            max={6}
            onChange={choose}
            display={signed(offset, 0) + ' コマ'}
          />
          <p>画を切るのは1秒の位置。後半の長さを維持し、使う素材の範囲だけを動かします。</p>
          <div className="fn-ruler" aria-label="使用区間を示す模式図">
            <div style={{ width: '44.444%' }}>全景</div>
            <div style={{ width: '44.444%', marginLeft: (start / 54) * 100 + '%' }}>寄り</div>
          </div>
          <p className="fn-legend">横軸は元の素材。0コマは出力の先頭です。</p>
        </div>
      </div>
    </Bench>
  );
}

export function LookRoom(props: LabProps) {
  const opts = useSettings(
    props,
    [0, 1],
    [
      [0, 2],
      [0, 2],
    ],
  );
  const [aspect, anchor] = opts.values;
  const study = props.entry.study!;
  const [eye, tower] = study.points;
  const ratios = ['横 16:9', '正方形 1:1', '縦 9:16'];
  const positions = ['中央', '右の三分割線', '左の三分割線'];
  const width = 1672,
    height = 941;
  const x = [1 / 2, 2 / 3, 1 / 3][anchor];
  const h = height * 0.65,
    w = h * [16 / 9, 1, 9 / 16][aspect];
  const top = (eye.y * height) / 100 - h / 3;
  const left = (eye.x * width) / 100 - x * w;
  const tx = ((tower.x * width) / 100 - left) / w;
  const visible =
    tx >= 0 && tx <= 1 && (tower.y * height) / 100 >= top && (tower.y * height) / 100 <= top + h;
  const panels = (
    <div className="fn-crop">
      <svg
        viewBox="0 0 1672 941"
        role="img"
        aria-label={'元の作例と切り抜き範囲。' + (visible ? '灯台の目印を含む。' : '灯台の目印が外れる。')}
      >
        <image href={study.image} width={width} height={height} />
        <path
          d={'M0 0H1672V941H0Z M' + left + ' ' + top + 'h' + w + 'v' + h + 'h-' + w + 'Z'}
          fill="#061713"
          fillRule="evenodd"
          opacity=".56"
        />
        <rect x={left} y={top} width={w} height={h} fill="none" stroke="white" strokeWidth="6" />
        <circle
          cx={(tower.x * width) / 100}
          cy={(tower.y * height) / 100}
          r="26"
          strokeWidth="8"
          stroke="#ffe790"
          fill="none"
        />
        <circle
          cx={(eye.x * width) / 100}
          cy={(eye.y * height) / 100}
          r="20"
          strokeWidth="6"
          stroke="white"
          fill="none"
        />
      </svg>
      <svg
        viewBox={[left, top, w, h].join(' ')}
        role="img"
        aria-label={'切り抜き後。目は' + positions[anchor] + '。' + study.altJa.split('。')[0]}
        style={{ aspectRatio: w / h }}
      >
        <image href={study.image} width={width} height={height} />
        {[1, 2].map((k) => (
          <path
            key={k}
            stroke="white"
            strokeWidth="2"
            opacity=".75"
            d={
              'M' +
              (left + (w * k) / 3) +
              ' ' +
              top +
              'v' +
              h +
              'M' +
              left +
              ' ' +
              (top + (h * k) / 3) +
              'h' +
              w
            }
          />
        ))}
      </svg>
    </div>
  );
  const report: Report = {
    headline: visible ? '灯台の目印と目が、両方とも枠に入る。' : '視線の先の灯台が、枠の外に出る。',
    advice: visible
      ? '端に近いものは納品時に欠けやすい。黄色い円だけでなく灯台の輪郭と余白を出力寸法で確認する。'
      : aspect === 0
        ? '目を右の三分割線に置き、左に余白をつくる。'
        : 'この倍率では縦方向に長い枠に二つを残しにくい。元の撮影を引くか、別カットに分ける。',
    settings:
      'AI生成作例「海を見つめる横顔」。枠の高さは原画の65%、目は上から1/3。判定対象は灯台の目印一点。 ' +
      ratios[aspect] +
      ' ／ ' +
      positions[anchor],
    stats: [
      ['納品枠', ratios[aspect]],
      ['目の横位置', fixed(x * 100, 1) + '%'],
      ['灯台の横位置', fixed(tx * 100, 1) + '%'],
      ['切り出す幅', '約' + Math.round(w) + ' px'],
    ],
    print: panels,
    alert: !visible,
  };
  return (
    <Bench {...props} report={report} settings={opts}>
      <div className="fn-layout">
        <figure>
          {panels}
          <figcaption className="fn-legend">
            AI生成作例。白枠は切り抜く領域、白い円は目、黄色い円は灯台の位置。横位置の0%は切り出した左端、負の値は枠外です。
          </figcaption>
        </figure>
        <div className="fn-controls">
          <h2>納品先の枠を選ぶ</h2>
          <Buttons label="納品枠" options={ratios} index={aspect} select={(a) => opts.change([a, anchor])} />
          <Choice
            label="目の位置"
            value={anchor}
            items={positions.map((name, i) => [i, name])}
            onChange={(v) => opts.change([aspect, v])}
          />
          <p>枠の高さは変えません。同じ横顔を、横長と縦長でどこまで残せるでしょうか。</p>
        </div>
      </div>
    </Bench>
  );
}

export function Montage(props: LabProps) {
  const opts = useSettings(props, [0], [[0, 2]]);
  const [which] = opts.values;
  const face = props.entry.study!;
  const inserts = [face.inserts![1], face.inserts![2], face.inserts![0]];
  const insert = inserts[which];
  const player = usePlayback(72);
  const [shown, setShown] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const shot = Math.floor(player.frame / 24);
  const shots = [face, insert, face];
  const choose = (i: number) => {
    player.seek(0);
    opts.change([i]);
  };
  const report: Report = {
    headline: '顔 → ' + insert.titleJa + ' → 同じ顔',
    advice:
      '「何が起きたと思いましたか」「どこからそう思いましたか」と順に尋ねる。答えを誘導せず、人物と挿入画を結び付けなかった場合も記録する。',
    settings: '無音のAI生成作例。24 fps。最初と最後は同一画像をそれぞれ1秒提示。間に挟む1秒だけ変更。',
    stats: [
      ['顔の終わり', 'F023'],
      ['挿入画の始め', 'F024'],
      ['顔に戻る', 'F048'],
      ['合計', '3 秒'],
    ],
    print: (
      <div className="fn-three">
        {shots.map((s, i) => (
          <img key={i} src={s.image} alt={s.altJa} />
        ))}
      </div>
    ),
  };
  const frames = (
    <div className="fn-exhibit">
      {shots.map((s, i) => (
        <img key={i} src={s.image} alt={s.altJa} hidden={shot !== i} />
      ))}
    </div>
  );
  return (
    <Bench {...props} report={report} settings={{ ...opts, reset: () => choose(0) }}>
      <div className="fn-layout">
        <div className="fn-monitor">
          {frames}
          <Playback
            player={player}
            cues={[
              { frame: 24, textJa: '挿入画' },
              { frame: 48, textJa: '同じ顔' },
            ]}
          />
        </div>
        <div className="fn-controls">
          <h2>間の一枚を選ぶ</h2>
          <Buttons label="挿入画" options={inserts.map((s) => s.titleJa)} index={which} select={choose} />
          <p>
            初めて見る人には、説明を隠した状態で一案だけを見せます。別の人には違う案を。AI生成の作例、音はありません。
          </p>
          <button
            className="primary"
            onClick={() => {
              player.seek(0);
              setShown(false);
              dialog.current?.showModal();
            }}
          >
            説明を隠して提示
          </button>
        </div>
      </div>
      <dialog
        className="fn-showing"
        aria-label="3秒の上映"
        ref={dialog}
        onClose={() => {
          player.seek(0);
          setShown(false);
        }}
      >
        {shown && (player.playing || player.frame < 71) ? (
          frames
        ) : (
          <div>
            {shown && <p>何が起きたと思いましたか。</p>}
            <button
              onClick={() => {
                setShown(true);
                player.playFromStart();
              }}
            >
              {shown ? 'もう一度見る' : '再生する'}
            </button>
          </div>
        )}
        <button className="fn-close" onClick={() => dialog.current?.close()}>
          閉じる
        </button>
      </dialog>
    </Bench>
  );
}
