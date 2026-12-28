import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { afterAll } from 'vitest';

export const REPO = path.resolve(import.meta.dirname, '../../..');
/** The committed build the plugin runs; `npm run check` fails first when it is stale. */
export const BUNDLE = path.join(REPO, 'plugin/dist/swash-local.js');
export const REVISION = '2026-07-28';

const made: string[] = [];
afterAll(() => {
  for (const folder of made.splice(0))
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

function bundle(): string {
  if (!existsSync(BUNDLE)) throw new Error(`${BUNDLE} is missing; run npm run build:local first.`);
  return BUNDLE;
}

/** A throwaway project folder holding the given files. */
export function makeProject(files: Record<string, string> = {}): string {
  const root = mkdtempSync(path.join(tmpdir(), 'swash-local-'));
  made.push(root);
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), text);
  }
  return root;
}

/** An MCP client connected to the built server, started in `cwd` as the plugin starts it. */
export async function connect(cwd: string): Promise<Client> {
  const client = new Client(
    { name: 'swash-harness', version: '0.0.0' },
    { versionNegotiation: { mode: { pin: REVISION } } },
  );
  await client.connect(
    new StdioClientTransport({ command: process.execPath, args: [bundle()], cwd }),
  );
  return client;
}

/** Sends one raw tools/call as the very first message and collects every output line. */
export async function rawCall(
  cwd: string,
  name: string,
  args: Record<string, unknown>,
): Promise<{ stdout: string[]; stderr: string }> {
  const child = spawn(process.execPath, [bundle()], { cwd, stdio: 'pipe' });
  let stdout = '';
  let stderr = '';
  child.stderr.on('data', (chunk: Buffer) => (stderr += chunk.toString()));
  const replied = new Promise<void>((resolve) => {
    child.stdout.on('data', (chunk: Buffer) => {
      stdout += chunk.toString();
      if (stdout.includes('"id":1')) resolve();
    });
  });
  const request = {
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/call',
    params: {
      name,
      arguments: args,
      _meta: {
        'io.modelcontextprotocol/protocolVersion': REVISION,
        'io.modelcontextprotocol/clientCapabilities': {},
      },
    },
  };
  const closed = new Promise((resolve) => child.on('close', resolve));
  child.stdin.write(`${JSON.stringify(request)}\n`);
  await Promise.race([replied, closed]);
  child.stdin.end();
  await closed;
  return { stdout: stdout.split('\n').filter((line) => line !== ''), stderr };
}

/** Runs the built command line in `cwd`. */
export function runCli(cwd: string, args: string[]) {
  return spawnSync(process.execPath, [bundle(), ...args], { cwd, encoding: 'utf8' });
}
