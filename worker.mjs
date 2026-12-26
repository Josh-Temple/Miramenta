import { handleMcpRequest } from './scripts/mcp-handler.mjs';

export default {
  fetch(request, env) {
    if (new URL(request.url).pathname === '/mcp') return handleMcpRequest(request, env);
    return env.ASSETS.fetch(request);
  },
};
