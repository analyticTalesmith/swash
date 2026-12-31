import { McpServer } from '@modelcontextprotocol/server';
import type { ToolDefinition } from '@swash/registry';
import { runTool } from './tools';

export const SERVER_INFO = { name: 'swash-local', version: '0.1.1' };

/** A fresh server per connection; it keeps no state between calls. Local tools work in `root`. */
export function createServer(tools: ToolDefinition[], root: string): McpServer {
  const server = new McpServer(SERVER_INFO, { capabilities: { tools: {} } });
  for (const tool of tools)
    server.registerTool(
      tool.id,
      {
        title: tool.title,
        description: tool.description,
        inputSchema: tool.input,
        // A pure tool reads nothing and changes nothing; a local tool may write to the project.
        annotations:
          tool.runs === 'anywhere'
            ? { readOnlyHint: true, openWorldHint: false, idempotentHint: true }
            : { openWorldHint: false },
      },
      async (input: unknown) => {
        const result = (await runTool(tool, input, root)) as Record<string, unknown>;
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(result) }],
          structuredContent: result,
        };
      },
    );
  return server;
}
