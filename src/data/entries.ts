import { assetPath, standalone } from './edition';
import rawEntries from '../../data/entries.json';
import rawTerms from '../../data/glossary.json';
import rawLessons from '../../data/lessons.json';
import type { DisciplineId, MiramentaEntry, Lesson, Term } from './schema';

function embedStudy(entry: MiramentaEntry): MiramentaEntry {
  if (!entry.study) return entry;
  const { study } = entry;
  const prior = study.priorFrame;
  return {
    ...entry,
    study: {
      ...study,
      image: assetPath(study.image),
      inserts: study.inserts?.map((shot) => ({ ...shot, image: assetPath(shot.image) })),
      ...(prior ? { priorFrame: { ...prior, image: assetPath(prior.image) } } : {}),
    },
  };
}

const raw = rawEntries as MiramentaEntry[];
export const ENTRIES = standalone ? raw.map(embedStudy) : raw;
export const GLOSSARY = rawTerms as Term[];
export const termsFor = (id: string) => GLOSSARY.filter((term) => term.entryIds.includes(id));
export const BY_ID = new Map(ENTRIES.map((entry) => [entry.id, entry]));
export const AXES: DisciplineId[] = ['composition', 'photography', 'painting', 'cinema'];
export type StudyEntry = MiramentaEntry & { study: NonNullable<MiramentaEntry['study']> };
export const LESSONS: Lesson[] = rawLessons;
export const STUDIES = LESSONS.map((lesson) => BY_ID.get(lesson.coverId) as StudyEntry);
export const PRACTICE_PATH = '/#practice';
export const practiceFor = (id: string) =>
  PRACTICE_PATH + '/' + LESSONS.find((l) => l.ids.includes(id))!.id + '/' + id;

export const grouped = Object.fromEntries(
  AXES.map((axis) => [axis, ENTRIES.filter((entry) => entry.discipline === axis)]),
) as Record<DisciplineId, MiramentaEntry[]>;

// Walk across the disciplines on the overview, retaining ID order within each field.
export const GALLERY = Array.from(
  { length: Math.max(...AXES.map((axis) => grouped[axis].length)) },
  (_, index) => AXES.map((axis) => grouped[axis][index]).filter(Boolean),
).flat();

export const pathFor = (entry: MiramentaEntry) => '/entries/' + entry.id + '/';
