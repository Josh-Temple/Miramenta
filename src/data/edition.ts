// The normal site uses real page URLs. The downloadable reader lives in a
// single file, including its images, and uses fragment navigation throughout.
export const standalone = import.meta.env.MODE === 'standalone';
interface Embedded {
  images: Record<string, string>;
  book: string;
}
const embedded: Embedded | undefined = standalone
  ? JSON.parse(document.getElementById('embedded-atlas')!.textContent!)
  : undefined;

export const assetPath = (path: string) => embedded?.images[path] ?? path;

export function indexParams() {
  return new URLSearchParams(standalone ? location.hash.split('?')[1] : location.search);
}

export function replaceIndexParams(params: URLSearchParams) {
  const url = new URL(location.href);
  if (standalone) {
    const route = url.hash.split('?')[0] || '#atlas';
    url.hash = route + (params.size ? '?' + params.toString() : '');
  } else {
    url.search = params.toString();
  }
  history.replaceState(history.state, '', url);
}

let printUrl: string | undefined;
export function localBook() {
  if (!embedded) throw new Error('No embedded workbook');
  if (!printUrl) {
    const html = embedded.book.replace(
      /src="(\/plates\/[^"]+)"/g,
      (_, path) => 'src="' + assetPath(path) + '"',
    );
    printUrl = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
  }
  return printUrl;
}
