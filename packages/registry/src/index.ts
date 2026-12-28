import type { z } from 'zod';

/**
 * One entry per tool. Every front door is built from the tools the modules export (ADR 0001, 0015): the
 * local server (`apps/local`) serves them all, the hosted server (`apps/api`) only those that run anywhere.
 */
export type ToolKind = 'generator' | 'verifier' | 'knowledge';

interface ToolBase<S extends z.ZodObject> {
  /** Stable, kebab-case. Used in URLs, MCP tool names and traces. */
  id: string;
  title: string;
  /** What it does and when an agent should reach for it. */
  description: string;
  kind: ToolKind;
  input: S;
  /**
   * One valid input. Optional in the type so a tool can be drafted without one, but the hosted conformance
   * tests and the local server's system test call every tool with it, and fail for a tool that has none.
   */
  example?: z.input<S>;
}

/** A pure tool: no I/O, no clock, no randomness. Same input, same output. Any front door may serve it. */
export interface AnywhereTool<S extends z.ZodObject = z.ZodObject> extends ToolBase<S> {
  runs: 'anywhere';
  run: (input: z.output<S>) => unknown;
}

/**
 * A tool that reads or writes the user's project, so only the local front door serves it, and never the
 * hosted server, which holds no user design content (ADR 0004, 0015). `root` is the absolute path of the
 * folder the local server was started in. `run` may return a promise.
 */
export interface LocalTool<S extends z.ZodObject = z.ZodObject> extends ToolBase<S> {
  runs: 'local';
  run: (input: z.output<S>, root: string) => unknown;
}

export type ToolDefinition<S extends z.ZodObject = z.ZodObject> = AnywhereTool<S> | LocalTool<S>;

/** Keeps `run` typed against its own schema, then erases the type for the shared list. */
export function defineTool<S extends z.ZodObject>(tool: AnywhereTool<S>): AnywhereTool;
export function defineTool<S extends z.ZodObject>(tool: LocalTool<S>): LocalTool;
export function defineTool<S extends z.ZodObject>(tool: ToolDefinition<S>): ToolDefinition {
  return tool as unknown as ToolDefinition;
}

export function runsAnywhere(tool: ToolDefinition): tool is AnywhereTool {
  return tool.runs === 'anywhere';
}

export class ToolNotFoundError extends Error {
  constructor(readonly toolId: string) {
    super(`No tool "${toolId}".`);
  }
}
