import type { DiagramKey } from '../components/SchematicPlate';
export type { DiagramKey } from '../components/SchematicPlate';

export type DisciplineId = 'composition' | 'photography' | 'painting' | 'cinema';

export interface SingleVariableAB {
  variable: string;
  fixedJa: string;
  beforeLabel: string;
  afterLabel: string;
  beforeAltJa: string;
  afterAltJa: string;
  visualDiffJa: string;
  commonFailureJa: string;
}

export interface PromptVocabulary {
  beforeImagePrompt: string;
  beforeVideoPrompt: string;
  imagePrompt: string;
  videoPrompt: string;
  negativeHints: string[];
  keyParameters: string[];
}

export type StudyModifier = Omit<PromptVocabulary, 'keyParameters'> &
  Pick<SingleVariableAB, 'beforeLabel' | 'afterLabel'>;

export interface SisterCrossLink {
  labelJa: string;
  url: string;
  relationJa: string;
}

export interface Lesson {
  id: string;
  titleJa: string;
  introJa: string;
  coverId: string;
  projectJa: string;
  observeJa: string;
  reflectJa: string;
  ids: string[];
}

export interface Motion {
  fps: 24;
  durationSeconds: number;
  labelA: string;
  labelB: string;
  noteJa: string;
  cues: { frame: number; textJa: string }[];
}

export interface Term {
  id: string;
  discipline: DisciplineId;
  titleJa: string;
  readingJa: string;
  titleEn: string;
  definitionJa: string;
  tryJa: string;
  entryIds: string[];
}

/** Public teaching notes only. Plans, interview notes and raw takes stay private. */
export interface FieldNote {
  titleJa: string;
  roleJa: string;
  kindJa: string;
  searchJa: string[];
  questionJa: string;
  decisionJa: string;
  testJa: string;
  alternativeJa: string;
  edition: string;
  evidence: 'editorial';
  project?: {
    scene: number;
    crewJa: string;
    setupJa: string;
    compareJa: string;
    handoffJa: string;
    limitJa: string;
    basisJa: string;
    reasonJa: string;
    reference?: { name: string; url: string };
  };
}

export interface MiramentaEntry {
  fieldNote: FieldNote;
  id: string;
  slug: string;
  discipline: DisciplineId;
  status: 'verified' | 'draft';
  titleJa: string;
  readingJa: string;
  titleEn: string;
  taglineJa: string;
  summaryJa: string;
  diagramKey: DiagramKey;
  motion?: Motion;
  keywords: string[];
  practiceJa: string;
  check: { questionJa: string; target: 'A' | 'B'; reasonJa: string };
  related: { id: string; reasonJa: string }[];
  study?: {
    image: string;
    titleJa: string;
    inserts?: { image: string; titleJa: string; altJa: string }[];
    priorFrame?: { image: string; altJa: string };
    altJa: string;
    headlineJa: string[];
    introJa: string;
    subject: string;
    ids: string[];
    modifiers?: Record<string, StudyModifier>;
    points: { x: number; y: number; markerX: number; markerY: number; labelJa: string; textJa: string }[];
  };
  singleVariableAB: SingleVariableAB;
  promptVocabulary: PromptVocabulary;
  /** Optional external/R2 media URLs for real Before/After plates */
  mediaType?: 'image' | 'video';
  beforeMediaUrl?: string;
  afterMediaUrl?: string;
  fragmentaLinks: SisterCrossLink[];
}

export const DISCIPLINE_META: Record<
  DisciplineId,
  { labelJa: string; labelEn: string; prefix: string; descriptionJa: string }
> = {
  composition: {
    labelJa: '構図',
    labelEn: 'Composition',
    prefix: 'CP',
    descriptionJa: '視線誘導・余白・空間分割の骨格設計',
  },
  photography: {
    labelJa: '写真',
    labelEn: 'Photography',
    prefix: 'PH',
    descriptionJa: '焦点距離・被写界深度・ライティングの光学制御',
  },
  painting: {
    labelJa: '絵画',
    labelEn: 'Painting',
    prefix: 'PT',
    descriptionJa: '明暗法・重ね塗り・筆致と絵肌の構造',
  },
  cinema: {
    labelJa: '映画',
    labelEn: 'Cinema',
    prefix: 'CN',
    descriptionJa: 'カメラワーク・空間深度・時間軸の演出',
  },
};

export const FRAGMENTA_SISTER = {
  name: 'Fragmenta NEXT',
  url: 'https://fragmenta-next.pages.dev/',
  llmsUrl: 'https://fragmenta-next.pages.dev/llms.txt',
  mcpUrl: 'https://fragmenta-next.pages.dev/mcp',
  roleJa: 'Web UIパターン・Design Styles・コード監査',
} as const;
