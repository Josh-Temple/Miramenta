export interface AssetsBinding {
  fetch(input: Request | string): Promise<Response>;
}

export interface McpEnv {
  ASSETS?: AssetsBinding;
}

export function handleMcpRequest(request: Request, env?: McpEnv): Promise<Response>;
