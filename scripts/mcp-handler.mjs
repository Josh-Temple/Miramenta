import { composeVisualPrompt, searchEntries, searchTools } from './vocabulary.mjs';

const SERVER_INFO = {
  name: 'miramenta-mcp',
  version: '0.4.0',
};

const TOOLS = [
  {
    name: 'search_miramenta',
    description:
      'Search Miramenta visual, photography, painting, and cinema techniques by keyword or discipline. Named tools return matching exercises as well.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description:
            'Japanese or English keywords, technique ID or prompt vocabulary. Space-separated terms are combined with AND.',
        },
        discipline: {
          type: 'string',
          enum: ['composition', 'photography', 'painting', 'cinema'],
          description: 'Optional discipline filter',
        },
      },
    },
  },
  {
    name: 'get_entry_spec',
    description:
      'Get the full structured specification (A/B, fieldNote with practical constraints and evidence limits, prompt vocabulary and links) for a Miramenta entry ID.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Entry ID such as CP-001, PH-001, PT-001, CN-001' },
      },
      required: ['id'],
    },
  },
  {
    name: 'compose_visual_prompt',
    description:
      'Combine a subject with one or more Miramenta entry IDs into a unified image or video generation prompt.',
    inputSchema: {
      type: 'object',
      properties: {
        subject: { type: 'string', description: 'Core subject or scene description' },
        ids: {
          type: 'array',
          items: { type: 'string' },
          description: 'List of Miramenta entry IDs to combine',
        },
        beforeIds: {
          type: 'array',
          items: { type: 'string' },
          description: 'Selected IDs to use in A (before) mode. Other IDs use B (after).',
        },
        target: {
          type: 'string',
          enum: ['image', 'video'],
          description: 'Prompt target modality (default: image)',
        },
      },
      required: ['subject', 'ids'],
    },
  },
];

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, HEAD, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Session-Id',
  };
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders(),
    },
  });
}

async function fetchAssetJson(env, assetPath) {
  if (!env?.ASSETS?.fetch) {
    throw new Error('ASSETS binding is unavailable');
  }
  const res = await env.ASSETS.fetch(new Request(`https://miramenta.internal${assetPath}`));
  if (!res.ok || !res.headers.get('Content-Type')?.includes('application/json')) return null;
  return res.json();
}

export async function handleMcpRequest(request, env) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  if (request.method === 'HEAD') {
    return new Response(null, {
      headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders() },
    });
  }
  if (request.method === 'GET') {
    return jsonResponse({
      server: SERVER_INFO,
      protocol: 'mcp-stateless-http',
      tools: TOOLS.map((t) => t.name),
      sisterMcp: 'https://fragmenta-next.pages.dev/mcp',
    });
  }

  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }, 400);
  }

  if (!payload || typeof payload.method !== 'string') {
    return jsonResponse(
      { jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid request' } },
      400,
    );
  }
  const { id = null, method } = payload;
  const params = payload.params ?? {};
  if (method === 'notifications/initialized') {
    return new Response(null, { status: 202, headers: corsHeaders() });
  }

  if (method === 'initialize') {
    return jsonResponse({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2025-03-26',
        serverInfo: SERVER_INFO,
        capabilities: { tools: {} },
      },
    });
  }

  if (method === 'tools/list') {
    return jsonResponse({
      jsonrpc: '2.0',
      id,
      result: { tools: TOOLS },
    });
  }

  if (method === 'tools/call') {
    const toolName = params.name;
    const args = params.arguments || {};

    if (toolName === 'search_miramenta') {
      const catalog = await fetchAssetJson(env, '/api/v1/catalog.json');
      const q = String(args.query ?? '');
      const matches = searchEntries(catalog?.entries ?? [], q, args.discipline || 'all').map(
        ({ promptVocabulary, readingText, ...summary }) => summary,
      );
      return jsonResponse({
        jsonrpc: '2.0',
        id,
        result: {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                { count: matches.length, matches, exercises: searchTools(q, args.discipline || 'all') },
                null,
                2,
              ),
            },
          ],
        },
      });
    }

    if (toolName === 'get_entry_spec') {
      const entryId = String(args.id || '').toUpperCase();
      if (!/^(CP|PH|PT|CN)-\d{3}$/.test(entryId)) {
        return jsonResponse({
          jsonrpc: '2.0',
          id,
          result: { isError: true, content: [{ type: 'text', text: `Invalid entry ID: ${entryId}` }] },
        });
      }
      const spec = await fetchAssetJson(env, `/api/v1/entries/${entryId}.json`);
      if (!spec) {
        return jsonResponse({
          jsonrpc: '2.0',
          id,
          result: { isError: true, content: [{ type: 'text', text: `Entry not found: ${entryId}` }] },
        });
      }
      return jsonResponse({
        jsonrpc: '2.0',
        id,
        result: { content: [{ type: 'text', text: JSON.stringify(spec, null, 2) }] },
      });
    }

    if (toolName === 'compose_visual_prompt') {
      const target = args.target === 'video' ? 'video' : 'image';
      const ids = Array.isArray(args.ids) ? args.ids : [];
      const specs = [];
      for (const rawId of ids) {
        const cleanId = String(rawId).toUpperCase();
        if (!/^(CP|PH|PT|CN)-\d{3}$/.test(cleanId)) continue;
        const spec = await fetchAssetJson(env, `/api/v1/entries/${cleanId}.json`);
        if (spec) specs.push(spec);
      }
      const beforeIds = Array.isArray(args.beforeIds)
        ? args.beforeIds.map((value) => String(value).toUpperCase())
        : [];
      const result = composeVisualPrompt(specs, String(args.subject ?? ''), target, beforeIds);
      return jsonResponse({
        jsonrpc: '2.0',
        id,
        result: { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] },
      });
    }

    return jsonResponse({
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Unknown tool: ${toolName}` },
    });
  }

  return jsonResponse({
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  });
}
