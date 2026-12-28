// The local front door serves every module's tools. Each module (a package in packages/) exports its tools as
// `tools` from its index; to add a module, import that array here and spread it into the list below. Nothing
// else in apps/local changes: the server, the command line and the build all read this list (ADR 0015), except
// that a module with a page script adds its build to scripts/build.mjs.
import './error-map';
import { tools as checks } from '@swash/checks';
import { tools as design } from '@swash/design';
import { tools as engine } from '@swash/engine';
import { tools as knowledge } from '@swash/knowledge';
import { tools as surfaces } from '@swash/surfaces';
import { tools as system } from '@swash/system';
import type { ToolDefinition } from '@swash/registry';
import { tools as session } from './open-review';

function compose(lists: ToolDefinition[][]): ToolDefinition[] {
  const tools = lists.flat();
  const ids = new Set<string>();
  for (const tool of tools) {
    if (ids.has(tool.id)) throw new Error(`Duplicate tool id "${tool.id}".`);
    ids.add(tool.id);
  }
  return tools;
}

export const allTools = compose([engine, knowledge, design, checks, system, surfaces, session]);

/** Runs a tool; a local one works in `root`, the folder this front door was started in. */
export function runTool(tool: ToolDefinition, input: unknown, root: string): unknown {
  return tool.runs === 'local' ? tool.run(input as never, root) : tool.run(input as never);
}
