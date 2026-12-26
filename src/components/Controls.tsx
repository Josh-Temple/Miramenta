import { useEffect, useRef, useState } from 'react';

const paths = {
  arrow: 'M3 12h17m-7-7 7 7-7 7',
  external: 'M5 19 19 5M6 5h13v13',
  left: 'M15 5 8 12l7 7',
  right: 'M9 5l7 7-7 7',
  moon: 'M20.9 13a9 9 0 1 1-10-10 7 7 0 0 0 10 10Z',
  sun: 'M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  bookmark: 'M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1Z',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
  close: 'M5 5l14 14M19 5 5 19',
  copy: 'M8 8H20V21H8ZM4 16V3h12',
  check: 'M3 13l6 6L21 5',
  grid: 'M2 4H22V20H2ZM8.66 4v16m6.66-16v16M2 9.33h20M2 14.66h20',
  side: 'M2 5h8v14H2ZM14 5h8v14h-8Z',
  wipe: 'M2 5h20v14H2ZM12 2v20M7 10l-2 2 2 2m10-4 2 2-2 2',
  play: 'M6 4L19 12L6 20Z',
  pause: 'M6 4H10V20H6ZM14 4H18V20H14Z',
  reset: 'M3 10a9 9 0 1 1 2 8M3 4v6h6',
  book: 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
};

export function Icon({
  name,
  size = 18,
  solid = false,
}: {
  name: keyof typeof paths;
  size?: number;
  solid?: boolean;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={solid ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}

export interface SavedProps {
  saved: string[];
  toggleSaved: (id: string) => void;
}

export function Bookmark({
  id,
  saved,
  toggleSaved,
  compact = false,
}: SavedProps & { id: string; compact?: boolean }) {
  const on = saved.includes(id);
  const label = (on && !compact ? '保存済み　' : '') + id + (on ? ' の保存を解除' : ' を保存');
  return (
    <button
      className={'bookmark' + (compact ? ' compact' : '')}
      aria-label={label}
      aria-pressed={on}
      title={label}
      onClick={() => toggleSaved(id)}
    >
      <Icon name="bookmark" solid={on} />
      {!compact && (on ? '保存済み' : '保存')}
    </button>
  );
}

export function CopyButton({ text, label = 'コピー' }: { text: string; label?: string }) {
  const [state, setState] = useState<'idle' | 'ok' | 'manual'>('idle');
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    setState('idle');
  }, [text]);
  useEffect(() => {
    if (state === 'manual') field.current?.select();
    if (state !== 'ok') return;
    const timer = window.setTimeout(() => setState('idle'), 1800);
    return () => window.clearTimeout(timer);
  }, [state]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState('ok');
    } catch {
      setState('manual');
    }
  }
  return (
    <>
      <button className="copy" disabled={!text} onClick={copy} aria-live="polite">
        <Icon name={state === 'ok' ? 'check' : 'copy'} size={15} />
        {state === 'ok' ? 'コピーしました' : label}
      </button>
      {state === 'manual' && (
        <label className="manual-copy">
          選択したテキストをコピーしてください
          <textarea readOnly ref={field} value={text} onFocus={(e) => e.currentTarget.select()} />
        </label>
      )}
    </>
  );
}
