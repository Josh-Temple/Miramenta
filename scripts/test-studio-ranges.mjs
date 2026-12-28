import { studioResponse } from './studio-response.mjs';
import assert from 'node:assert/strict';

const url = 'https://example.invalid/studio/media/CN-021-C.mp4';
const original = '1234567890';
const tag = '"042"';
const mock = {
  async fetch(r) {
    // The assets binding doesn't always expose a length inside the Worker.
    return new Response(r.method === 'HEAD' ? null : original, {
      headers: { etag: tag, 'content-type': 'video/mp4' },
    });
  },
};
const samples = [
  ['0-1', 206, '12', '0-1/10'],
  ['9-', 206, '0', '9-9/10'],
  ['6-4000', 206, '7890', '6-9/10'],
  ['-3', 206, '890', '7-9/10'],
  ['-300', 206, original, '0-9/10'],
  ['0-', 206, original, '0-9/10'],
  ['-0', 416, '', '*/10'],
  ['10-', 416, '', '*/10'],
  ['3-2', 200, original],
  ['-', 200, original],
  ['0-2,5-7', 200, original],
  ['abc-', 200, original],
  ['0-1', 200, original, null, 'W/' + tag],
  ['0-1', 200, original, null, '"old"'],
  ['0-1', 206, '12', '0-1/10', tag],
  ['0-1', 200, '', null, null, 'HEAD'],
];
for (const [range, status, body, span, validator, method] of samples) {
  const headers = { range: 'bytes=' + range };
  if (validator) headers['if-range'] = validator;
  const r = await studioResponse(new Request(url, { method, headers }), mock, original.length);
  assert.equal(r.status, status, range);
  assert.equal(await r.text(), body);
  assert.equal(r.headers.get('accept-ranges'), 'bytes');
  assert.equal(r.headers.get('content-range'), span ? 'bytes ' + span : null);
  if (status !== 416) {
    assert.equal(r.headers.get('etag'), tag);
    assert.equal(Number(r.headers.get('content-length')), method === 'HEAD' ? 10 : body.length);
  }
}
for (const status of [206, 304, 404, 416]) {
  const response = new Response(null, { status });
  const test = new Request(url, { headers: { range: 'bytes=5-' } });
  assert.equal(await studioResponse(test, { fetch: async () => response }, original.length), response);
}
console.log('[miramenta:ranges] PASS · partial requests, validators and native responses');
