import type { SingleVariableAB } from '../data/schema';
import { useId } from 'react';
import { composition } from './plates/composition';
import { photography } from './plates/photography';
import { painting } from './plates/painting';
import { cinema } from './plates/cinema';
import { travel } from './plates/harbor';
import { coverage } from './plates/coverage';
import { montage } from './plates/montage';
import type { Plate } from './plates/shared';

export const plates = {
  ...composition,
  ...photography,
  ...painting,
  ...cinema,
  ...travel,
  ...coverage,
  ...montage,
};
export type DiagramKey = keyof typeof plates;

interface SchematicPlateProps {
  diagramKey: DiagramKey;
  mode: 'before' | 'after';
  label?: string;
  frame?: number;
}

export function SchematicPlate({ diagramKey, mode, label, frame }: SchematicPlateProps) {
  const id = 'plate' + useId().replace(/[^\w-]/g, '');
  const render: Plate = plates[diagramKey];
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 320 180"
      width="100%"
      height="100%"
      className="plate"
      role="img"
      aria-label={label ?? diagramKey + ' ' + mode}
    >
      <rect width="320" height="180" fill="#101820" />
      {render(mode === 'after', id, frame)}
    </svg>
  );
}

export function PlateDescriptions({ ab }: { ab: SingleVariableAB }) {
  return (
    <details className="descriptions">
      <summary>図の内容を文章で読む</summary>
      <dl className="pair">
        <div>
          <dt className="letter before">A</dt>
          <dd>{ab.beforeAltJa}</dd>
        </div>
        <div>
          <dt className="letter after">B</dt>
          <dd>{ab.afterAltJa}</dd>
        </div>
      </dl>
    </details>
  );
}
