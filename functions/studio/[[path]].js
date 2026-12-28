// _routes.json restricts this function to the files listed by agent:emit.
import { studioResponse } from '../../scripts/studio-response.mjs';
import build from '../../.worker-build/site.json' with { type: 'json' };

export function onRequest({ request, env }) {
  const length = build.studio[new URL(request.url).pathname];
  if (length && ['GET', 'HEAD'].includes(request.method))
    return studioResponse(request, env.ASSETS, length);
  return env.ASSETS.fetch(request);
}
