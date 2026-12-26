import { useEffect, useState } from 'react';
import { createLabDraft } from './draft';
import { BY_ID } from '../../data/entries';
import { standalone } from '../../data/edition';
import { Playback, usePlayback } from '../Playback';
import { Icon, CopyButton } from '../Controls';
import { ReaderLink } from '../ReaderLink';

const passenger = BY_ID.get('CN-033')!.study!;
const [hall, letter, departure] = passenger.inserts!;
const shots = [
  ['港', BY_ID.get('CN-021')!.study!],
  ['待合室', hall],
  ['係員', BY_ID.get('CN-025')!.study!],
  ['乗客', passenger],
  ['封筒', letter],
  ['出航', departure],
] as const;
type Cut = { shot: number; len: number };
const make = (ids: number[], lengths: number[] = []) =>
  ids.map((shot, i) => ({ shot, len: lengths[i] ?? 24 }));
const examples = [
  {
    name: '顔と封筒',
    cuts: make([3, 4, 3]),
    note: '間に置いたのは、誰もいない席の封筒。最後の顔にどんな台詞を当てますか。',
  },
  {
    name: '顔と船',
    cuts: make([3, 5, 3]),
    note: '顔は一枚目と三枚目で同じです。封筒を船に替えると、待っているものまで変わるでしょうか。',
  },
  {
    name: '等間隔',
    cuts: make([0, 3, 4, 5]),
    note: '4枚を1秒ずつ。最後の船に気づく前に何が目に留まったか、書き出しましょう。',
  },
  {
    name: '加速',
    cuts: make([0, 3, 4, 5], [36, 28, 20, 12]),
    note: '同じ4秒で、最初は1.5秒、最後は0.5秒。出航は読めましたか。最後だけ12コマ足してみましょう。',
  },
  {
    name: '最終便',
    cuts: make([0, 1, 2, 3, 4, 5], [48, 54, 42, 48, 30, 66]),
    note: '最後の2枚を入れ替えると、封筒に気づくのは誰になるでしょう。元の版と比べてみましょう。',
  },
];
const storage = 'miramenta-cut-list-v1';
const lengthOf = (cuts: Cut[]) => cuts.reduce((n, c) => n + c.len, 0);
const keyOf = (cuts: Cut[]) => cuts.map((c) => c.shot + 'x' + c.len).join('-');
function parseCuts(key: string | null | undefined) {
  if (!key || key.length > 48) return;
  const items = key.split('-');
  if (items.length > 8 || items.some((part) => !/^\d{1}x\d{1,3}$/.test(part))) return;
  const list = items.map((item) => {
    const [shot, len] = item.split('x').map(Number);
    return { shot, len };
  });
  if (list.every(({ shot, len }) => shot < shots.length && len >= 6 && len <= 120)) return list;
}
function readCuts() {
  try {
    return parseCuts(localStorage.getItem(storage));
  } catch {
    return undefined;
  }
}
function findCut(cuts: Cut[], frame: number) {
  let start = 0;
  for (const [i, c] of cuts.entries()) {
    if (frame < start + c.len) return i;
    start += c.len;
  }
  return cuts.length - 1;
}
const pad = (n: number) => String(n).padStart(2, '0');
const tc = (n: number) => pad(Math.floor(n / 24)) + '秒 ' + pad(n % 24) + 'コマ';

function Screen({ index, cuts }: { index: number; cuts: Cut[] }) {
  const current = cuts[index].shot;
  return (
    <div className="viewfinder">
      <div className="plate-frame">
        {shots.map(([label, img], i) => (
          <img key={label} hidden={current !== i} src={img.image} width={1672} height={941} alt={img.altJa} />
        ))}
      </div>
      <div className="view-data">
        <span className="mono">
          {pad(index + 1)} / {pad(cuts.length)}
        </span>
        <b>{shots[current][0]}</b>
        <span>生成作例　24 fps</span>
      </div>
    </div>
  );
}

export function ContextExercise() {
  const [sea, setSea] = useState(false);
  const { cuts, note } = examples[Number(sea)];
  const player = usePlayback(72);
  return (
    <>
      <Screen index={findCut(cuts, player.frame)} cuts={cuts} />
      <div className="segments shot-switch">
        {examples.slice(0, 2).map(({ name }, i) => (
          <button
            key={i}
            onClick={() => {
              setSea(!!i);
              player.seek(0);
            }}
            aria-pressed={!!i === sea}
          >
            {name}
          </button>
        ))}
      </div>
      <Playback
        player={player}
        cues={[
          { frame: 0, textJa: '最初の顔' },
          { frame: 24, textJa: '間の一枚' },
          { frame: 48, textJa: '同じ顔' },
        ]}
      />
      <p className="muted">{note}</p>
      <ReaderLink className="inline-link" href={'/#cinema/edit/' + keyOf(cuts)}>
        並び順と尺を編集 <Icon name="arrow" />
      </ReaderLink>
    </>
  );
}

const useEditDraft = createLabDraft<{ cuts: Cut[]; pending?: Cut[] }>();

export function Edit({ initial }: { initial?: string }) {
  const [{ cuts, pending }, updateDraft] = useEditDraft(initial, () => ({
    cuts: parseCuts(initial) ?? examples[4].cuts,
  }));
  const [saved, setSaved] = useState(readCuts);
  const [notice, setNotice] = useState(
    initial && !parseCuts(initial) ? 'この並びを読み込めなかったので「最終便」を表示しています。' : '',
  );
  useEffect(() => {
    const refresh = () => setSaved(readCuts());
    function onStorage(event: StorageEvent) {
      if (event.key !== null && event.key !== storage) return;
      refresh();
      setNotice('別のタブで保存内容が変わりました。編集中のカットはそのままです。');
    }
    window.addEventListener('storage', onStorage);
    window.addEventListener('pageshow', refresh);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('pageshow', refresh);
    };
  }, []);

  const frames = lengthOf(cuts);
  const player = usePlayback(frames);
  const active = findCut(cuts, player.frame);
  const cut = cuts[active];
  const pos = (index: number) => lengthOf(cuts.slice(0, index));
  const selected = keyOf(cuts);
  const example = examples.find((ex) => keyOf(ex.cuts) === selected);
  const link = standalone ? '' : new URL('/#cinema/edit/' + selected, location.href).href;
  const summary = cuts
    .map((c, i) => [pad(i + 1), tc(pos(i)), shots[c.shot][0], c.len + 'コマ'].join('　'))
    .join('\n');
  function change(next: Cut[], i = 0) {
    player.seek(lengthOf(next.slice(0, i)), lengthOf(next) - 1);
    updateDraft({ cuts: next, pending });
    setNotice('');
  }
  function update(shot: number, len = cut.len) {
    change(
      cuts.map((c, i) => (i === active ? { shot, len } : c)),
      active,
    );
  }
  function move(d: number) {
    const next = cuts.slice();
    next.splice(active, 1);
    next.splice(active + d, 0, cut);
    change(next, active + d);
  }
  function save() {
    try {
      localStorage.setItem(storage, selected);
    } catch {
      updateDraft({ cuts, pending: cuts });
      setNotice('');
      return;
    }
    setSaved(cuts);
    updateDraft({ cuts });
    setNotice('このブラウザに一案を保存しました。');
  }
  function openSaved() {
    // A background tab can miss a storage event. Never substitute an earlier
    // in-memory copy (including a failed write) for the persisted cut list.
    const latest = readCuts();
    setSaved(latest);
    if (latest) change(latest);
    else setNotice('保存した案を読み込めませんでした。編集中のカットはそのままです。');
  }
  const retry = !!pending && keyOf(pending) === selected;
  return (
    <section className="film-lab cut-lab" aria-label="編集実習">
      <div className="lab-toolbar edit-presets">
        <div className="film-options" role="group" aria-label="編集例">
          {examples.map((ex) => (
            <button
              key={ex.name}
              className="film-button"
              aria-pressed={example === ex}
              onClick={() => change(ex.cuts)}
            >
              {ex.name}
            </button>
          ))}
        </div>
        <span className="mono">
          {frames} コマ　/　{Number((frames / 24).toFixed(2))} 秒
        </span>
      </div>
      <div className="lab-columns">
        <div>
          <div className="cut-monitor">
            <Screen index={active} cuts={cuts} />
            <div className="film-timeline" aria-hidden="true">
              {cuts.map(({ len }, i) => (
                <span key={i} className={active === i ? 'current' : ''} style={{ flexGrow: len }} />
              ))}
              <i style={{ left: (100 * player.frame) / frames + '%' }} />
            </div>
          </div>
          <Playback player={player} />
          <div className="cut-strip" aria-label="カットを選んで先頭へ" role="group">
            {cuts.map(({ len, shot }, i) => (
              <button
                key={i}
                aria-current={active === i ? 'step' : undefined}
                onClick={() => player.seek(pos(i))}
                aria-label={pad(i + 1) + ' ' + shots[shot][0] + ' ' + len + 'コマ'}
              >
                <img src={shots[shot][1].image} alt="" />
                <span>
                  <b>{pad(i + 1)}</b>
                  {shots[shot][0]}
                </span>
                <small>{len} コマ</small>
              </button>
            ))}
          </div>
          <p className="muted">
            {example?.note ??
              '各カットの長さは映像の下の帯に対応します。音や動きを付けずに、順番と長さから何を感じるか確認しましょう。'}
          </p>
        </div>
        <div className="edit-panel">
          <h2>
            カット {pad(active + 1)}　{shots[cut.shot][0]}
          </h2>
          <div className="film-options">
            <button className="film-button" disabled={active === 0} onClick={() => move(-1)}>
              <Icon name="left" size={15} />
              前へ
            </button>
            <button className="film-button" disabled={active === cuts.length - 1} onClick={() => move(1)}>
              後ろへ
              <Icon name="right" size={15} />
            </button>
            <button
              className="film-button"
              disabled={cuts.length >= 8}
              onClick={() =>
                change([...cuts.slice(0, active + 1), cut, ...cuts.slice(active + 1)], active + 1)
              }
            >
              複製
            </button>
            <button
              className="film-button"
              disabled={cuts.length <= 1}
              onClick={() =>
                change(
                  cuts.filter((_, i) => i !== active),
                  Math.min(active, cuts.length - 2),
                )
              }
            >
              削除
            </button>
          </div>
          <label className="duration-label">
            長さ{' '}
            <span>
              {cut.len} コマ　/　{(cut.len / 24).toFixed(2)} 秒
            </span>
            <input
              type="range"
              min={6}
              max={120}
              step="1"
              value={cut.len}
              aria-label="カットの長さ"
              aria-valuetext={cut.len + 'コマ'}
              onChange={(e) => update(cut.shot, +e.target.value)}
            />
          </label>
          <div className="film-options">
            {[12, 24, 36, 48].map((len) => (
              <button
                key={len}
                className="film-button"
                aria-pressed={cut.len === len}
                onClick={() => update(cut.shot, len)}
              >
                {len / 24} 秒
              </button>
            ))}
          </div>
          <h3>素材を入れ替える</h3>
          <div className="takes-bin">
            {shots.map(([name, img], i) => (
              <button key={i} aria-pressed={cut.shot === i} onClick={() => update(i)}>
                <img src={img.image} alt="" />
                {name}
              </button>
            ))}
          </div>
          <p className="muted">「複製」で今の直後に1枚追加し、素材を選びます。最大8カットまで。</p>
        </div>
      </div>
      <div className="edit-save">
        <div className="film-options">
          <button
            className="film-button"
            onClick={save}
            disabled={!retry && !!saved && keyOf(saved) === selected}
          >
            {retry ? '保存を再試行' : saved ? '保存した案を更新' : 'この案を保存'}
          </button>
          {pending && !retry && (
            <button className="film-button" onClick={() => change(pending)}>
              一時案を開く
            </button>
          )}
          {saved && (
            <button className="film-button" onClick={openSaved}>
              保存した案を開く
            </button>
          )}
          <CopyButton
            text={'最終便　24 fps\n番号　開始位置　内容　長さ\n' + summary + '\n合計 ' + tc(frames)}
            label="カット表をコピー"
          />
          {!standalone && <CopyButton text={link} label="この編集のリンクをコピー" />}
          <button className="film-button" onClick={() => window.print()}>
            <Icon name="book" size={16} />
            絵コンテを印刷
          </button>
        </div>
        {pending && (
          <p role="alert" className="save-warning">
            端末に書き込めませんでした。このタブに一時案を残しています。
            {retry
              ? '再読み込みやタブを閉じる前に、保存を再試行するか、カット表をコピーしてください。'
              : '「一時案を開く」から保存を再試行できます。別の案で保存を試すと、一時案は置き換わります。'}
          </p>
        )}
        <div role="status" className="muted">
          {notice ||
            (!pending &&
              'このブラウザに一案を保存できます。未保存の並びは、同じタブで技法一覧から戻ると復元されます。')}
        </div>
      </div>
      <section className="cut-print">
        <h2>最終便　絵コンテ</h2>
        <p>Miramenta　映画教室　/　24 fps　全 {tc(frames)}　/　AIによる生成作例</p>
        <ol>
          {cuts.map(({ shot, len }, i) => (
            <li key={i}>
              <img src={shots[shot][1].image} alt={shots[shot][1].altJa} />
              <div>
                <h3>
                  {pad(i + 1)}　{shots[shot][0]}
                </h3>
                <p>
                  開始 {tc(pos(i))}　長さ {len} コマ
                </p>
                <p>次の画で見せたいもの</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </section>
  );
}
