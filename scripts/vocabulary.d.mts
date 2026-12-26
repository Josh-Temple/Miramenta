import type { MiramentaEntry, StudyModifier, Term } from '../src/data/schema';
export function matchesTerm(term: Term, query: string): boolean;
export function matchesEntry(entry: MiramentaEntry, query: string): boolean;
export function studyModifier(entries: MiramentaEntry[], id: string): StudyModifier | undefined;
export function composeVisualPrompt(
  entries: MiramentaEntry[],
  subject: string,
  target: 'image' | 'video',
  beforeIds?: string[],
): {
  target: 'image' | 'video';
  appliedIds: string[];
  prompt: string;
  negativeHints: string[];
};
