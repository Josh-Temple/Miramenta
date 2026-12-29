import fs from 'node:fs';
import { siteOrigin, staticOrigin } from './site-origin.mjs';
import { Readable } from 'node:stream';
import { atlasAssets } from './atlas-assets.mjs';
import { handleMcpRequest } from './mcp-handler.mjs';

const mime = {
  html: 'text/html',
  json: 'application/json',
  svg: 'image/svg+xml',
  xml: 'application/xml',
  txt: 'text/plain',
};
const localOrigin = 'http://127.0.0.1';

// Expose the public atlas endpoints before Vite's HTML fallback. No arbitrary
// filesystem paths are accepted. Preview uses the already-built JSON artifacts.
export function atlasPlugin() {
  let pending;
  function load() {
    if (!pending) {
      const entries = JSON.parse(fs.readFileSync('data/entries.json', 'utf8'));
      const lessons = JSON.parse(fs.readFileSync('data/lessons.json', 'utf8'));
      const glossary = JSON.parse(fs.readFileSync('data/glossary.json', 'utf8'));
      const origin = siteOrigin(process.env.SITE_ORIGIN) ?? staticOrigin;
      pending = atlasAssets(entries, lessons, glossary, origin).catch((error) => {
        pending = undefined;
        throw error;
      });
    }
    return pending;
  }

  function middleware(preview) {
    return async function serve(req, res, next) {
      const pathname = new URL(req.url ?? '/', localOrigin).pathname;
      const path =
        !preview && /^\/(book|film|studio\/(?:plan|pan|sequence))\/?$/.test(pathname)
          ? pathname.replace(/\/?$/, '/index.html')
          : pathname;
      if (
        path !== '/mcp' &&
        (preview ||
          !/^\/(api\/v1\/|social\/|(?:book|film|studio\/(?:plan|pan|sequence))\/index\.html$|llms\.txt$|sitemap\.xml$|robots\.txt$)/.test(
            path,
          ))
      ) {
        return next();
      }
      try {
        const assets = preview ? null : await load();
        let response;
        if (path === '/mcp') {
          const request = new Request(localOrigin + path, {
            method: req.method,
            headers: req.headers,
            ...(req.method === 'POST' ? { body: Readable.toWeb(req), duplex: 'half' } : {}),
          });
          response = await handleMcpRequest(request, {
            ASSETS: {
              async fetch(input) {
                const route = new URL(input.url).pathname;
                if (!/^\/api\/v1\/(catalog|entries\/[A-Z]{2}-\d{3})\.json$/.test(route)) {
                  return new Response(null, { status: 404 });
                }
                const content = preview
                  ? fs.existsSync('dist' + route) && fs.readFileSync('dist' + route, 'utf8')
                  : assets.get(route);
                return content
                  ? new Response(content, { headers: { 'Content-Type': 'application/json' } })
                  : new Response(null, { status: 404 });
              },
            },
          });
        } else {
          const content = assets.get(path);
          response =
            content === undefined
              ? new Response('Not found', { status: 404 })
              : new Response(content, {
                  headers: { 'Content-Type': mime[path.split('.').pop()] + '; charset=utf-8' },
                });
        }
        res.writeHead(response.status, Object.fromEntries(response.headers));
        res.end(Buffer.from(await response.arrayBuffer()));
      } catch (error) {
        next(error);
      }
    };
  }

  return {
    name: 'miramenta-atlas',
    configureServer(server) {
      server.watcher.on('change', (file) => {
        if (
          /\/data\/(entries|lessons|glossary|discovery|checks)\.json$/.test(file) ||
          file.includes('/src/components/') ||
          file.includes('/studio/plan/') ||
          file.includes('/studio/pan/') ||
          file.includes('/studio/sequence/') ||
          file.endsWith('/studio/base.css') ||
          file.endsWith('/studio/portable.mjs') ||
          file.endsWith('/studio/cuts.json')
        )
          pending = undefined;
      });
      server.middlewares.use(middleware(false));
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware(true));
    },
  };
}
