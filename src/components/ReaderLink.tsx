import type { ComponentProps } from 'react';
import rawEntries from '../../data/entries.json';
import { localBook, standalone } from '../data/edition';

export function ReaderLink({ href, ...props }: ComponentProps<'a'>) {
  if (!standalone || !href?.startsWith('/')) return <a {...props} href={href} />;
  const url = new URL(href, 'https://reader.invalid');
  if (url.pathname === '/book/')
    return <a {...props} href={localBook() + url.hash} target="_blank" rel="noopener" />;
  const spec = /^\/api\/v1\/entries\/([A-Z]{2}-\d{3})\.json$/.exec(url.pathname);
  if (spec) {
    const entry = rawEntries.find((item) => item.id === spec[1]);
    const data = encodeURIComponent(JSON.stringify(entry, null, 2));
    return <a {...props} href={'data:application/json;charset=utf-8,' + data} download={spec[1] + '.json'} />;
  }
  const article = /^\/entries\/([A-Z]{2}-\d{3})\/$/.exec(url.pathname);
  const path = article ? '#entry/' + article[1] : (url.hash || '#') + url.search;
  return <a {...props} href={path} />;
}
