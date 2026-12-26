// Static hosting needs absolute links at build time. Workers can also obtain
// the deployed origin from the request when a fixed canonical host is absent.
export const staticOrigin = 'https://miramenta.pages.dev';

export function siteOrigin(input) {
  if (!input?.trim()) return null;
  const url = new URL(input.trim().replace(/\/+$/, ''));
  if (
    !['https:', 'http:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.href !== url.origin + '/' ||
    !/^[a-z0-9.[\]:-]+$/i.test(url.hostname)
  ) {
    throw new Error('SITE_ORIGIN must be an HTTP(S) origin without a path, query, fragment or credentials.');
  }
  return url.origin;
}
