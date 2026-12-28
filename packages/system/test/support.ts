// From ../prism tests/support/projects.ts at e84c223, with projects in the system temp folder and the tools run
// as a front door runs them: the input parsed by the tool's schema, the project as the start folder.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { checkTool, type Verdict } from '@swash/checks';
import type { ToolDefinition } from '@swash/registry';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { afterAll } from 'vitest';
import { projectTool } from '../src';

export const REPO = path.resolve(import.meta.dirname, '../../..');
/** The committed build the plugin runs; `npm run check` fails first when it is stale. */
const BUNDLE = path.join(REPO, 'plugin/dist/swash-local.js');
const made: string[] = [];

afterAll(() => {
  for (const folder of made.splice(0))
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

/** A throwaway project folder holding `files`. */
export function makeProject(files: Record<string, string> = {}): string {
  const root = mkdtempSync(path.join(tmpdir(), 'swash-system-'));
  made.push(root);
  writeFiles(root, files);
  return root;
}

/** Writes files under a folder, making it and its subfolders as needed. */
export function writeFiles(root: string, files: Record<string, string>): void {
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), text);
  }
}

export function read(root: string, file: string): string {
  return readFileSync(path.join(root, file), 'utf8');
}

/**
 * Runs a tool as the local front door does: its input parsed by the tool's schema (a bad input fails with
 * `field: message`, as the command line prints it), then run in `root`.
 */
export async function run<T>(tool: ToolDefinition, input: unknown, root: string): Promise<T> {
  const parsed = tool.input.safeParse(input);
  if (!parsed.success)
    throw new Error(
      parsed.error.issues.map((i) => `${i.path.join('.') || 'input'}: ${i.message}`).join('\n'),
    );
  return (await (tool.runs === 'local' ? tool.run(parsed.data, root) : tool.run(parsed.data))) as T;
}

/** The error a promise fails with; fails the test when it succeeds. */
export async function failure(promise: Promise<unknown>): Promise<Error> {
  return promise.then(
    () => {
      throw new Error('expected a failure');
    },
    (thrown: unknown) => thrown as Error,
  );
}

export interface ProjectResult {
  written: string[];
  removed: string[];
  unchanged: string[];
  kept: { file: string; why: string }[];
  notes?: string[];
}

export const projectAt = (root: string) => run<ProjectResult>(projectTool, {}, root);

const check = checkTool();
/** The check of the project in `root`, every finding and file on its own. */
export const checkAt = (root: string) => run<Verdict>(check, { detail: 'all' }, root);

function bundle(): string {
  if (!existsSync(BUNDLE)) throw new Error(`${BUNDLE} is missing; run npm run build:local first.`);
  return BUNDLE;
}

/** Runs the built command line in `cwd`. */
export function runCli(cwd: string, args: string[]) {
  return spawnSync(process.execPath, [bundle(), ...args], { cwd, encoding: 'utf8' });
}

/** Calls one tool on the built server, started in `cwd` as the plugin starts it, and returns its reply. */
export async function callServer(cwd: string, name: string, args: Record<string, unknown>) {
  const client = new Client(
    { name: 'swash-harness', version: '0.0.0' },
    { versionNegotiation: { mode: { pin: '2026-07-28' } } },
  );
  await client.connect(
    new StdioClientTransport({ command: process.execPath, args: [bundle()], cwd }),
  );
  try {
    return await client.callTool({ name, arguments: args });
  } finally {
    await client.close();
  }
}
