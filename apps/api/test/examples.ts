import { allTools } from '../src/tools';

/**
 * Each tool's example input, from its definition. The conformance test fails when a tool has none, so every
 * new tool arrives with at least a determinism check and a front-door parity check.
 */
export const EXAMPLES: Record<string, unknown> = Object.fromEntries(
  allTools().map((tool) => [tool.id, tool.example]),
);
