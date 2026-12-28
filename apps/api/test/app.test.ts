import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import { devOpenAuthenticator, oauthAuthenticator } from '../src/auth';
import { allTools } from '../src/tools';
import { logLine } from '../src/trace';
import { EXAMPLES } from './examples';

const tools = allTools();
const devApp = createApp({ tools, auth: devOpenAuthenticator() });
const lockedApp = createApp({ tools, auth: oauthAuthenticator() });
const BASE = 'http://swash.test';

const post = (
  app: typeof devApp,
  path: string,
  body: unknown,
  headers: Record<string, string> = {},
) =>
  app.request(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });

async function mcpClient(app: typeof devApp) {
  const client = new Client({ name: 'test', version: '0' });
  await client.connect(
    new StreamableHTTPClientTransport(new URL(`${BASE}/mcp`), {
      fetch: async (url, init) => app.fetch(new Request(url, init)),
    }),
  );
  return client;
}

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe('tool registry conformance (Q9)', () => {
  it.each(tools.map((t) => [t.id, t] as const))(
    '%s is well formed and has an example',
    (id, tool) => {
      expect(id).toMatch(/^[a-z][a-z0-9-]*$/);
      expect(tool.description.length).toBeGreaterThan(60);
      const example = EXAMPLES[id];
      expect(example, `add an example input for "${id}" in test/examples.ts`).toBeDefined();
      expect(tool.input.safeParse(example).success).toBe(true);
    },
  );

  it.each(tools.map((t) => [t.id, t] as const))('%s is deterministic', (id, tool) => {
    const input = tool.input.parse(EXAMPLES[id]);
    expect(JSON.stringify(tool.run(input))).toBe(JSON.stringify(tool.run(input)));
  });
});

describe('REST front door', () => {
  it('reports health without auth', async () => {
    expect((await lockedApp.request('/healthz')).status).toBe(200);
  });

  it('lists every tool with a JSON Schema', async () => {
    const body = (await (await devApp.request('/v1/tools')).json()) as any;
    expect(body.tools.map((t: any) => t.id)).toEqual(tools.map((t) => t.id));
    for (const t of body.tools) expect(t.inputSchema.type).toBe('object');
  });

  it('runs a tool', async () => {
    const res = await post(devApp, '/v1/tools/contrast', { fg: 'black', bg: 'white' });
    expect(res.status).toBe(200);
    expect(((await res.json()) as any).result.wcag.ratio).toBeCloseTo(21, 5);
  });

  it('returns 400 with the field for bad input, and 404 for an unknown tool', async () => {
    const bad = await post(devApp, '/v1/tools/contrast', { fg: 'nope-colour', bg: '#fff' });
    expect(bad.status).toBe(400);
    expect(((await bad.json()) as any).issues[0].path).toBe('fg');
    expect((await post(devApp, '/v1/tools/missing', {})).status).toBe(404);
  });

  it('rejects bodies over 64 KiB', async () => {
    const res = await post(devApp, '/v1/tools/knowledge-search', { query: 'x'.repeat(70_000) });
    expect(res.status).toBe(413);
  });
});

describe('approval-only access fails closed (A1, Q4)', () => {
  it('refuses REST and MCP calls when no verifier is configured, without running tools', async () => {
    const runs = tools.map((t) => vi.spyOn(t, 'run'));
    expect((await post(lockedApp, '/v1/tools/contrast', EXAMPLES.contrast)).status).toBe(401);
    expect((await lockedApp.request('/v1/tools')).status).toBe(401);
    expect(
      (await post(lockedApp, '/mcp', { jsonrpc: '2.0', id: 1, method: 'tools/list' })).status,
    ).toBe(401);
    for (const run of runs) expect(run).not.toHaveBeenCalled();
  });

  it('refuses dev-open auth in production', () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect(() => devOpenAuthenticator()).toThrow(/not allowed/);
    vi.unstubAllEnvs();
  });
});

describe('MCP front door (C2)', () => {
  it('lists the same tools as REST', async () => {
    const client = await mcpClient(devApp);
    const listed = await client.listTools();
    expect(listed.tools.map((t) => t.name).sort()).toEqual(tools.map((t) => t.id).sort());
    await client.close();
  });

  it('returns exactly the REST result for the same input', async () => {
    const client = await mcpClient(devApp);
    for (const id of ['contrast', 'type-scale', 'knowledge-search']) {
      const viaMcp = await client.callTool({
        name: id,
        arguments: EXAMPLES[id] as Record<string, unknown>,
      });
      const viaRest = (await (await post(devApp, `/v1/tools/${id}`, EXAMPLES[id])).json()) as any;
      expect(viaMcp.structuredContent).toEqual(viaRest.result);
    }
    await client.close();
  });
});

describe('correlation IDs (H2, Q10)', () => {
  it('continues an incoming W3C trace and returns its ID', async () => {
    const traceId = '4bf92f3577b34da6a3ce929d0e0e4736';
    const res = await post(devApp, '/v1/tools/contrast', EXAMPLES.contrast, {
      traceparent: `00-${traceId}-00f067aa0ba902b7-01`,
    });
    expect(res.headers.get('x-request-id')).toBe(traceId);
  });

  it('makes a new ID when there is none or it is malformed, including on refusals', async () => {
    const res = await post(lockedApp, '/v1/tools/contrast', {}, { traceparent: 'junk' });
    expect(res.headers.get('x-request-id')).toMatch(/^[0-9a-f]{32}$/);
  });

  it('logs only allowlisted fields, never inputs, outputs or tokens', () => {
    const line = JSON.parse(
      logLine('INFO', { traceId: 'a'.repeat(32), spanId: 'b'.repeat(16) }, {
        event: 'tool_call',
        tool: 'contrast',
        fg: '#123456',
        token: 'secret',
        authorization: 'Bearer x',
      } as never),
    );
    expect(line).not.toHaveProperty('fg');
    expect(line).not.toHaveProperty('token');
    expect(line).not.toHaveProperty('authorization');
    expect(line['logging.googleapis.com/trace']).toContain('a'.repeat(32));
  });
});
