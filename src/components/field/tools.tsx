import { useId, useState, type ReactNode } from 'react';
import { standalone } from '../../data/edition';
import type { MiramentaEntry } from '../../data/schema';
import { CopyButton, Icon } from '../Controls';
import { fieldEdition } from './guide';
import { FieldPaper } from './FieldPaper';

export type Take = { slate: string; observation: string; decision: string };
export const blankTake: Take = { slate: '', observation: '', decision: '' };
export type LabProps = { entry: MiramentaEntry; folio?: number };
export type Report = {
  headline: string;
  advice: string;
  settings: string;
  stats: [string, string][];
  alert?: boolean;
  print?: ReactNode;
};

// Only finite, integral settings from the control's own domain can be
// restored. A shared link never carries free text, a file path or observations.
type Domain = [number, number] | { options: readonly number[] };
export function useSettings(
  { entry, folio }: LabProps,
  defaults: number[],
  domains: Domain[],
  accepts?: (settings: number[]) => boolean,
) {
  function valid(values: number[]) {
    return (
      values.length === domains.length &&
      values.every((v, i) => {
        const d = domains[i];
        return Number.isSafeInteger(v) && ('options' in d ? d.options.includes(v) : v >= d[0] && v <= d[1]);
      }) &&
      (!accepts || accepts(values))
    );
  }
  const [set, setValues] = useState(() => {
    if (folio) return { values: defaults, invalid: false };
    const encoded = new URLSearchParams(location.hash.split('?')[1]).get('p');
    if (encoded === null) return { values: defaults, invalid: false };
    const values =
      encoded.length <= 96 && /^-?\d+(,-?\d+)*$/.test(encoded) ? encoded.split(',').map(Number) : [];
    return valid(values) ? { values, invalid: false } : { values: defaults, invalid: true };
  });
  const path = (values: number[]) =>
    '#field/' + entry.id + (values.join() === defaults.join() ? '' : '?p=' + values.join());
  function change(values: number[]) {
    if (folio || !valid(values)) return;
    setValues({ values, invalid: false });
    try {
      history.replaceState(history.state, '', path(values));
    } catch {
      // Some offline readers disallow history mutation. The calculation is still usable.
    }
  }
  return {
    ...set,
    change,
    link: !folio && !standalone ? new URL('/' + path(set.values), location.href).href : '',
    reset: () => change(defaults),
  };
}

export function Choice({
  label,
  value,
  items,
  onChange,
}: {
  label: string;
  value: number;
  items: [number, string][];
  onChange: (v: number) => void;
}) {
  return (
    <label className="fn-choice">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {items.map(([n, title]) => (
          <option key={n} value={n}>
            {title}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Range({
  label,
  value,
  min,
  max,
  display,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  display: string;
  onChange: (v: number) => void;
}) {
  const id = useId();
  return (
    <div className="fn-range">
      <div>
        <label htmlFor={id}>{label}</label>
        <span>{display}</span>
      </div>
      <input
        id={id}
        type="range"
        disabled={min === max}
        min={min}
        max={max}
        value={value}
        aria-valuetext={display}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

export function Buttons({
  label,
  options,
  index,
  select,
}: {
  label: string;
  options: string[];
  index: number;
  select: (v: number) => void;
}) {
  return (
    <div role="group" aria-label={label} className="fn-buttons">
      {options.map((o, i) => (
        <button key={o} aria-pressed={index === i} onClick={() => select(i)}>
          {o}
        </button>
      ))}
    </div>
  );
}

export function saveFile(name: string, blob: Blob) {
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.download = name;
  a.href = href;
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(href), 30000);
}
export function saveCsv(name: string, text: string) {
  saveFile(name, new Blob(['\ufeff', text], { type: 'text/csv;charset=utf-8' }));
}

export function handoff(entry: MiramentaEntry, report?: Report) {
  const n = entry.fieldNote;
  const p = n.project;
  return [
    'Miramenta　' + entry.id + '　' + entry.titleJa,
    report?.headline ?? n.titleJa,
    report?.settings,
    report?.stats.map(([k, v]) => k + ' ' + v).join(' ／ '),
    report?.advice ?? n.decisionJa,
    p ? '元の条件での記録例　' + p.handoffJa : '確かめ方　' + n.testJa,
    '留意点　' + (p?.limitJa ?? n.alternativeJa),
    p?.reference && '資料　' + p.reference.name + '　' + p.reference.url,
    n.edition + '　' + fieldEdition,
  ]
    .filter(Boolean)
    .join('\n');
}

export function TakeEditor({
  entry,
  report,
  take,
  set,
}: {
  entry: MiramentaEntry;
  report?: Report;
  take: Take;
  set: (v: Take) => void;
}) {
  const labels = { slate: '日付・テイク・試料番号', observation: '条件と観察結果', decision: '採用案・理由' };
  const keys = Object.keys(labels) as Array<keyof Take>;
  const filled = keys.some((k) => take[k].trim());
  function download() {
    const file = [handoff(entry, report), '', ...keys.map((k) => labels[k] + '　' + take[k])].join('\n');
    saveFile(
      'Miramenta-' + entry.id + '.txt',
      new Blob(['\ufeff', file], { type: 'text/plain;charset=utf-8' }),
    );
  }
  return (
    <details className="fn-details fn-take">
      <summary>印刷する一枚にメモを加える{filled ? '（記入あり）' : ''}</summary>
      <p>
        入力はこの画面を離れるまで保持します。選択中の条件で印刷するか、下のボタンで保存できます。リンクと「指示をコピー」にはメモを含めません。
      </p>
      {keys.map((k) => (
        <label key={k}>
          {labels[k]}
          <input
            type="text"
            autoComplete="off"
            spellCheck="false"
            maxLength={k === 'slate' ? 26 : 64}
            value={take[k]}
            onChange={(e) => set({ ...take, [k]: e.target.value })}
          />
        </label>
      ))}
      <button className="fn-action" onClick={download}>
        条件とメモをテキストで保存
      </button>
    </details>
  );
}

export function Actions({ entry, report, link }: { entry: MiramentaEntry; report?: Report; link?: string }) {
  return (
    <div className="fn-actions">
      <button className="fn-action" onClick={() => window.print()}>
        <Icon name="book" size={17} />
        この一枚を印刷
      </button>
      <CopyButton text={handoff(entry, report)} label="指示をコピー" />
      {link && <CopyButton text={link} label="設定リンクをコピー" />}
    </div>
  );
}

export function Bench({
  entry,
  folio,
  settings,
  report,
  children,
  extra,
}: LabProps & {
  settings: ReturnType<typeof useSettings>;
  report: Report;
  children: ReactNode;
  extra?: ReactNode;
}) {
  const [take, setTake] = useState(blankTake);
  const paper = <FieldPaper entry={entry} folio={folio} report={report} take={take} />;
  if (folio) return paper;
  return (
    <>
      <section className="fn-bench fn-screen" aria-label="条件を変えて試す">
        {settings.invalid && (
          <p role="alert" className="fn-error">
            読み取れない条件があるため、この実習の初期値を表示しています。
          </p>
        )}
        <div className={'fn-verdict' + (report.alert ? ' fn-warn' : '')}>
          <div role="status" aria-atomic="true">
            <h2>{report.headline}</h2>
            <p>{report.advice}</p>
          </div>
          <dl className="fn-stats">
            {report.stats.map(([key, val]) => (
              <div key={key}>
                <dt>{key}</dt>
                <dd>{val}</dd>
              </div>
            ))}
          </dl>
        </div>
        {children}
        {extra}
        <TakeEditor entry={entry} report={report} take={take} set={setTake} />
        <div className="fn-bottom">
          <Actions entry={entry} report={report} link={settings.link} />
          <button className="fn-reset" onClick={settings.reset}>
            <Icon name="reset" size={15} />
            初期値に戻す
          </button>
        </div>
      </section>
      {paper}
    </>
  );
}
