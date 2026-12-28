import { tools as engineTools } from '@swash/engine';
import { tools as knowledgeTools } from '@swash/knowledge';
import type { AnywhereTool, ToolDefinition } from '@swash/registry';
import { z } from 'zod';

export type InvokeResult =
  { ok: true; result: unknown } | { ok: false; issues: { path: string; message: string }[] };

/** The modules' tools this server is built from. createApp also refuses a local one if it is given one. */
export function allTools(): AnywhereTool[] {
  const tools = [...engineTools, ...knowledgeTools];
  const ids = new Set<string>();
  for (const tool of tools) {
    if (ids.has(tool.id)) throw new Error(`Duplicate tool id "${tool.id}".`);
    ids.add(tool.id);
  }
  return tools;
}

export function describeTool(tool: ToolDefinition) {
  return {
    id: tool.id,
    title: tool.title,
    kind: tool.kind,
    description: tool.description,
    inputSchema: z.toJSONSchema(tool.input, { io: 'input' }),
  };
}

export function invoke(tool: AnywhereTool, raw: unknown): InvokeResult {
  const parsed = tool.input.safeParse(raw);
  if (!parsed.success)
    return {
      ok: false,
      issues: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    };
  return { ok: true, result: tool.run(parsed.data) };
}
