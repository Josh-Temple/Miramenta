import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { handleMcpRequest } from './mcp-handler.mjs';

const distDir = path.resolve(process.cwd(), 'dist');

const mockEnv = {
  ASSETS: {
    async fetch(input) {
      const url = new URL(typeof input === 'string' ? input : input.url);
      const filePath = path.join(distDir, url.pathname.replace(/^\/+/, ''));
      if (!fs.existsSync(filePath)) {
        return new Response('Not found', { status: 404 });
      }
      return new Response(fs.readFileSync(filePath, 'utf8'), {
        status: 200,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      });
    },
  },
};

async function callMcp(body) {
  const req = new Request('https://miramenta.pages.dev/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const res = await handleMcpRequest(req, mockEnv);
  assert.equal(res.status, 200);
  return res.json();
}

const init = await callMcp({ jsonrpc: '2.0', id: 1, method: 'initialize' });
assert.equal(init.result.serverInfo.name, 'miramenta-mcp');

const list = await callMcp({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
assert.equal(list.result.tools.length, 3);

for (const [discipline, minCount] of [
  ['photography', 6],
  ['painting', 6],
  ['cinema', 6],
  ['composition', 2],
]) {
  const search = await callMcp({
    jsonrpc: '2.0',
    id: 3,
    method: 'tools/call',
    params: { name: 'search_miramenta', arguments: { discipline } },
  });
  const searchData = JSON.parse(search.result.content[0].text);
  assert.ok(
    searchData.count >= minCount,
    `Expected >= ${minCount} entries for ${discipline}, got ${searchData.count}`,
  );
}

const spec = await callMcp({
  jsonrpc: '2.0',
  id: 4,
  method: 'tools/call',
  params: { name: 'get_entry_spec', arguments: { id: 'CN-005' } },
});
const specData = JSON.parse(spec.result.content[0].text);
assert.equal(specData.slug, 'camera-height-and-scale-cues');

const composed = await callMcp({
  jsonrpc: '2.0',
  id: 5,
  method: 'tools/call',
  params: {
    name: 'compose_visual_prompt',
    arguments: {
      subject: 'giant bronze insect robot emerging behind a wooden shrine gate',
      ids: ['CP-001', 'PH-003', 'PT-003', 'CN-005'],
      target: 'video',
    },
  },
});
const composedData = JSON.parse(composed.result.content[0].text);
assert.deepEqual(composedData.appliedIds, ['CP-001', 'PH-003', 'PT-003', 'CN-005']);
assert.ok(composedData.prompt.includes('giant bronze insect robot'));

console.log('[miramenta:test-mcp] OK — all discipline counts & MCP assertions passed (20 entries).');
