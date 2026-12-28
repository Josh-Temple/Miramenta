// Only the field exercise's numeric lens choices cross into the planner.
import { defaults, serialize } from './model.mjs';

export function dollyLink({ start, wide, cm, tolerance }, frame) {
  const settings = { ...defaults, start, wide, travel: cm / 100, tol: tolerance };
  return '/studio/plan/#' + serialize(settings, 0, frame);
}
