// Some static-asset bindings return a complete 200 response for a byte range.
// The local movie cuts and the guide are small, bounded files. Limit this
// fallback to these assets. Leave native partial / conditional responses alone.
function bounds(value, size) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(value);
  if (!match || !(match[1] || match[2])) return null;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Number(match[2]) : size - 1;
  if (match[1] && match[2] && end < start) return null;
  return [start, Math.min(end, size - 1)];
}

export async function studioResponse(request, assets, size) {
  const source = await assets.fetch(request);
  if (source.status !== 200) return source;
  const headers = new Headers(source.headers);
  // ASSETS may omit content-length even when the edge adds it to the final
  // response. The build records exact lengths for the 17 supported paths.
  if (
    headers.has('content-encoding') ||
    (headers.has('content-length') && Number(headers.get('content-length')) !== size)
  ) {
    return source;
  }
  headers.set('accept-ranges', 'bytes');
  headers.set('content-length', String(size));
  const range = request.method === 'GET' && request.headers.get('range');
  const check = request.headers.get('if-range');
  const ok =
    !check ||
    (!check.startsWith('W/') && [headers.get('etag'), headers.get('last-modified')].includes(check));
  const span = range && ok && bounds(range, size);
  if (!span) return new Response(source.body, { headers });
  const [start, end] = span;
  if (start >= size) {
    await source.body?.cancel();
    return new Response(null, {
      status: 416,
      headers: { 'content-range': 'bytes */' + size, 'accept-ranges': 'bytes' },
    });
  }
  headers.set('content-range', 'bytes ' + start + '-' + end + '/' + size);
  headers.set('content-length', String(end - start + 1));
  const body =
    start === 0 && end === size - 1
      ? source.body
      : new Uint8Array(await source.arrayBuffer(), start, end - start + 1);
  return new Response(body, { status: 206, headers });
}
