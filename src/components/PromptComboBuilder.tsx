import { useState } from 'react';
import { DISCIPLINE_META, type DisciplineId, type MiramentaEntry } from '../data/schema';

interface PromptComboBuilderProps {
  entries: MiramentaEntry[];
}

const AXES: DisciplineId[] = ['composition', 'photography', 'painting', 'cinema'];

export function PromptComboBuilder({ entries }: PromptComboBuilderProps) {
  const [target, setTarget] = useState<'image' | 'video'>('image');
  const [subject, setSubject] = useState('lone traveler standing at an old rain-slicked wooden station');
  const [selected, setSelected] = useState<Record<DisciplineId, string>>({
    composition: 'CP-001',
    photography: 'PH-001',
    painting: '',
    cinema: 'CN-001',
  });
  const [copied, setCopied] = useState(false);

  const selectedEntries = AXES.map((axis) =>
    entries.find((e) => e.id === selected[axis]),
  ).filter((e): e is MiramentaEntry => Boolean(e));

  const promptParts = [
    subject.trim(),
    ...selectedEntries.map((entry) =>
      target === 'image' ? entry.promptVocabulary.imagePrompt : entry.promptVocabulary.videoPrompt,
    ),
  ].filter(Boolean);

  const combinedPrompt = promptParts.join(', ');
  const negativeHints = Array.from(
    new Set(selectedEntries.flatMap((e) => e.promptVocabulary.negativeHints)),
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(combinedPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in non-HTTPS contexts
    }
  };

  return (
    <section className="border border-[var(--rule-strong)] bg-[var(--surface)] p-5 md:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[var(--rule)] pb-4">
        <div>
          <p className="font-mono-code text-xs uppercase tracking-widest text-[var(--accent)]">
            4-Axis Prompt Combo Builder
          </p>
          <h2 className="font-serif-editorial mt-1 text-xl font-normal">
            構図 × 写真 × 絵画 × 映画の掛け合わせ
          </h2>
        </div>
        <div className="inline-flex border border-[var(--rule-strong)] bg-[var(--canvas)] text-xs font-mono-code">
          <button
            type="button"
            onClick={() => setTarget('image')}
            className={`px-3 py-1.5 transition-colors ${
              target === 'image'
                ? 'bg-[var(--fg)] text-[var(--inverse)]'
                : 'text-[var(--muted)] hover:text-[var(--fg)]'
            }`}
          >
            Image Prompt
          </button>
          <button
            type="button"
            onClick={() => setTarget('video')}
            className={`border-l border-[var(--rule-strong)] px-3 py-1.5 transition-colors ${
              target === 'video'
                ? 'bg-[var(--fg)] text-[var(--inverse)]'
                : 'text-[var(--muted)] hover:text-[var(--fg)]'
            }`}
          >
            Video Prompt
          </button>
        </div>
      </div>

      <div className="mt-4">
        <label className="block font-mono-code text-xs uppercase tracking-wider text-[var(--muted)]">
          Subject / Scene Core
        </label>
        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="被写体やシーンの核を英語または日本語で入力..."
          className="mt-1.5 w-full border border-[var(--rule-strong)] bg-[var(--canvas)] px-3 py-2 text-sm text-[var(--fg)]"
        />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {AXES.map((axis) => {
          const options = entries.filter((e) => e.discipline === axis);
          return (
            <div key={axis} className="border border-[var(--rule)] bg-[var(--canvas)] p-3">
              <label className="block font-mono-code text-[11px] uppercase tracking-wider text-[var(--muted)]">
                {DISCIPLINE_META[axis].labelEn}
              </label>
              <select
                value={selected[axis]}
                onChange={(e) =>
                  setSelected((prev) => ({ ...prev, [axis]: e.target.value }))
                }
                className="mt-1.5 w-full border border-[var(--rule-strong)] bg-[var(--surface)] px-2 py-1.5 text-xs text-[var(--fg)]"
              >
                <option value="">（指定なし）</option>
                {options.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.id}: {opt.titleJa}
                  </option>
                ))}
              </select>
            </div>
          );
        })}
      </div>

      <div className="mt-4 border border-[var(--rule-strong)] bg-[var(--canvas)] p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono-code text-[11px] uppercase tracking-wider text-[var(--muted)]">
            Composed {target === 'image' ? 'Image' : 'Video'} Prompt
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="border border-[var(--rule-strong)] px-3 py-1 font-mono-code text-xs hover:bg-[var(--fg)] hover:text-[var(--inverse)] transition-colors"
          >
            {copied ? 'COPIED' : 'COPY PROMPT'}
          </button>
        </div>
        <p className="font-mono-code mt-2 text-xs leading-relaxed text-[var(--fg)]">
          {combinedPrompt || '軸を選択すると合成プロンプトが生成されます。'}
        </p>
        {negativeHints.length > 0 && (
          <p className="font-mono-code mt-3 border-t border-[var(--rule)] pt-2 text-[11px] text-[var(--muted)]">
            Avoid: {negativeHints.join(' / ')}
          </p>
        )}
      </div>
    </section>
  );
}
