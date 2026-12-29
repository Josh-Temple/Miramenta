import { studioResponse } from './scripts/studio-response.mjs';
import { handleMcpRequest } from './scripts/mcp-handler.mjs';
import { siteOrigin, staticOrigin } from './scripts/site-origin.mjs';
import build from './.worker-build/site.json' with { type: 'json' };

const metadata =
  /^\/(?:entries\/[A-Z]{2}-\d{3}\/|studio\/(?:(?:plan|pan|sequence)\/)?|robots\.txt|sitemap\.xml|api\/v1\/catalog\.json)?$/;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/mcp') return handleMcpRequest(request, env);
    const length = build.studio[url.pathname];
    if (length && ['GET', 'HEAD'].includes(request.method))
      return studioResponse(request, env.ASSETS, length);
    if (build.origin || !metadata.test(url.pathname) || !['GET', 'HEAD'].includes(request.method))
      return env.ASSETS.fetch(request);

    // Trust the URL routed to the Worker, never a forwarded-host header.
    const origin = siteOrigin(env.SITE_ORIGIN) ?? siteOrigin(url.origin);
    if (origin === staticOrigin) return env.ASSETS.fetch(request);
    // A partial or cached response may refer to offsets in the unmodified file.
    const source = new Request(request);
    for (const key of ['range', 'if-range', 'if-none-match', 'if-modified-since']) source.headers.delete(key);
    const asset = await env.ASSETS.fetch(source);
    if (asset.status !== 200) return asset;
    const headers = new Headers(asset.headers);
    for (const key of ['content-length', 'content-encoding', 'etag', 'last-modified', 'accept-ranges'])
      headers.delete(key);
    const body = request.method === 'HEAD' ? null : (await asset.text()).replaceAll(staticOrigin, origin);
    return new Response(body, { headers });
  },
};
