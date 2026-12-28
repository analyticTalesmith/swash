import { Client, InMemoryTransport } from '@modelcontextprotocol/client';
import { defineTool } from '@swash/registry';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { runCommand } from '../src/cli';
import { createServer } from '../src/server';

// A local tool's `run` gets the folder the front door was started in, through both front doors (ADR 0015).
const ROOT = '/work/project';
const whereAmI = defineTool({
  id: 'where-am-i',
  title: 'Where am I',
  kind: 'knowledge',
  description:
    'Answers with the project folder it was given, so a test can see which folder a local tool gets.',
  runs: 'local',
  input: z.strictObject({ note: z.string() }),
  run: async ({ note }, root) => ({ root, note }),
});

afterEach(() => vi.restoreAllMocks());

describe('a local tool', () => {
  it('gets the start folder over MCP', async () => {
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    await createServer([whereAmI], ROOT).connect(serverSide);
    const client = new Client({ name: 'test', version: '0' });
    await client.connect(clientSide);
    const reply = await client.callTool({ name: 'where-am-i', arguments: { note: 'hi' } });
    await client.close();
    expect(reply.structuredContent).toEqual({ root: ROOT, note: 'hi' });
  });

  it('gets the start folder from the command line', async () => {
    let out = '';
    vi.spyOn(process.stdout, 'write').mockImplementation((chunk) => ((out += String(chunk)), true));
    const code = await runCommand(['where-am-i', '--input', '{"note":"hi"}'], [whereAmI], ROOT);
    expect(code).toBe(0);
    expect(JSON.parse(out)).toEqual({ root: ROOT, note: 'hi' });
  });
});
