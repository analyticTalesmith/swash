import type { ToolDefinition } from '@swash/registry';
import { boardTool } from './tools';

// The surfaces module's public contract (ADR 0015): the board tool, which writes the pages a person opens to see,
// tune and review the design system. Other modules import only from here.

export { boardTool } from './tools';
export {
  SHOWN_TYPES,
  boardItems,
  connectedPage,
  shownFiles,
  type BoardItem,
} from './board/connected';
export { writeBoard, type BoardResult } from './write';

/** The surfaces module's tools, for the front doors to compose (see apps/local/src/tools.ts). All run locally. */
export const tools: ToolDefinition[] = [boardTool];
