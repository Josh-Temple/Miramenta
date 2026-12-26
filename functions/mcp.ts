import { handleMcpRequest, type McpEnv } from '../scripts/mcp-handler.mjs';

interface PagesContext {
  request: Request;
  env: McpEnv;
}

export function onRequest({ request, env }: PagesContext): Promise<Response> {
  return handleMcpRequest(request, env);
}
