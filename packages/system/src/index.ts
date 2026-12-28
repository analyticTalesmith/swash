import type { ToolDefinition } from '@swash/registry';
import { applyTool, contextTool, generateTool, projectTool, syncTool } from './tools';

// The system module's public contract (ADR 0015): the tools that build and change a project's design system,
// and the helpers the surfaces module imports. Other modules import only from here.

export { applyTool, contextTool, generateTool, projectTool, syncTool } from './tools';
export { context } from './context/context';
export { readCatalog } from './context/catalog';
export { seededRandom } from './generate/random';
export { snapshotOklch } from './snapshotOklch';
export { tokenName, tokenValue } from '@swash/design';

/**
 * The system module's tools, for the front doors to compose (see apps/local/src/tools.ts). All run locally.
 * The system test runs every example in this order in one project, so generate (whose example writes the
 * proposal colour-0) comes before apply (whose example applies it).
 */
export const tools: ToolDefinition[] = [
  contextTool,
  projectTool,
  generateTool,
  applyTool(),
  syncTool,
];
