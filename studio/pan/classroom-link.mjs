import { base, encode } from './model.mjs';
import { frameId } from '../plan/model.mjs';

// The classroom aims the last frame at the lighthouse. Transfer the horizontal
// motion; shutter and scan are explicit assumptions in the planner only.
export function classroomPan(end, smooth, k) {
  const turn = Math.round(end.pan * 100) / 100;
  const s = { ...base, turn, beacon: turn, lens: end.lens, scan: 0 };
  const mode = Number(smooth);
  return {
    href: '/studio/pan/#' + encode(s, mode, k, 0),
    details:
      s.lens +
      ' mm・有効幅36 mm。右へ' +
      turn +
      '°（方位差も同じ）・' +
      (mode ? '緩急あり' : '等速') +
      '。24 fpsの96コマ、' +
      frameId(k) +
      'を表示。実習では横1,920 px、目標50%、シャッター180°、上下差0 msを仮定します。',
  };
}
