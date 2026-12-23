import { handleMcpRequest } from '../scripts/mcp-handler.mjs';

interface AssetsBinding {
  fetch(input: Request | string): Promise<Response>;
}

interface PagesContext {
  request: Request;
  env: {
    ASSETS?: AssetsBinding;
  };
}

export async function onRequestOptions(context: PagesContext): Promise<Response> {
  return handleMcpRequest(context.request, context.env);
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  return handleMcpRequest(context.request, context.env);
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  return handleMcpRequest(context.request, context.env);
}
