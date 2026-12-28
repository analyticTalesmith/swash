import { McpServer } from '@modelcontextprotocol/server';
import type { AnywhereTool } from '@swash/registry';

export const SERVER_INFO = { name: 'swash', version: '0.1.0' };

/** A fresh MCP server per request (stateless): any instance can answer any call. */
export function createMcpServer(
  tools: AnywhereTool[],
  onCall: (toolId: string, ms: number, outcome: string) => void,
): McpServer {
  const server = new McpServer(SERVER_INFO, { capabilities: { tools: {} } });
  for (const tool of tools)
    server.registerTool(
      tool.id,
      {
        title: tool.title,
        description: tool.description,
        inputSchema: tool.input,
        annotations: { readOnlyHint: true, openWorldHint: false, idempotentHint: true },
      },
      async (input: unknown) => {
        const started = performance.now();
        try {
          const result = tool.run(input as never) as Record<string, unknown>;
          onCall(tool.id, performance.now() - started, 'ok');
          return {
            content: [{ type: 'text' as const, text: JSON.stringify(result) }],
            structuredContent: result,
          };
        } catch (error) {
          onCall(tool.id, performance.now() - started, 'error');
          throw error;
        }
      },
    );
  return server;
}
