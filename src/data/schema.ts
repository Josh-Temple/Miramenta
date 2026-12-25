export type DisciplineId = 'composition' | 'photography' | 'painting' | 'cinema';

export type DiagramKey =
  | 'rule-of-thirds'
  | 'negative-space'
  | 'focal-compression'
  | 'rembrandt-lighting'
  | 'rim-light'
  | 'shutter-motion'
  | 'high-vs-low-key'
  | 'foreground-bokeh'
  | 'chiaroscuro'
  | 'velatura'
  | 'sfumato'
  | 'impasto'
  | 'aerial-perspective'
  | 'limited-palette'
  | 'dolly-vs-zoom'
  | 'deep-focus'
  | 'rack-focus'
  | 'axis-180-rule'
  | 'scale-cue-low-angle'
  | 'correction-vs-grading';

export interface SingleVariableAB {
  variable: string;
  beforeLabel: string;
  afterLabel: string;
  visualDiffJa: string;
  commonFailureJa: string;
}

export interface PromptVocabulary {
  imagePrompt: string;
  videoPrompt: string;
  negativeHints: string[];
  keyParameters: string[];
}

export interface SisterCrossLink {
  labelJa: string;
  url: string;
  relationJa: string;
}

export interface MiramentaEntry {
  id: string;
  slug: string;
  discipline: DisciplineId;
  status: 'verified' | 'draft';
  titleJa: string;
  titleEn: string;
  taglineJa: string;
  summaryJa: string;
  diagramKey: DiagramKey;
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
    labelJa: '構図・フレーミング',
    labelEn: 'Composition',
    prefix: 'CP',
    descriptionJa: '視線誘導・余白・空間分割の骨格設計',
  },
  photography: {
    labelJa: '写真撮影技法',
    labelEn: 'Photography',
    prefix: 'PH',
    descriptionJa: '焦点距離・被写界深度・ライティングの光学制御',
  },
  painting: {
    labelJa: '絵画手法',
    labelEn: 'Painting',
    prefix: 'PT',
    descriptionJa: '明暗法・重ね塗り・筆致と絵肌の構造',
  },
  cinema: {
    labelJa: '映画演出・カメラ',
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
