import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { defineTool, type ToolDefinition } from '@swash/registry';
import { expect } from 'vitest';
import { z } from 'zod';
import { createApp } from '../../src/app';
import { devOpenAuthenticator } from '../../src/auth';
// Every module's tools, as the local server composes them, so each module wired in later is covered here.
import { allTools as everyTool } from '../../../local/src/tools';

// The @integration scenario: the hosted front doors (REST and MCP) given a registry with a local tool.
// The @system scenarios run the local server, in apps/local's tests.
const REPO = path.resolve(import.meta.dirname, '../../../..');
const feature = await loadFeature(path.join(REPO, 'specs/features/serve-over-stdio.feature'));

const localTool = defineTool({
  id: 'read-the-project',
  title: 'Read the project',
  kind: 'knowledge',
  description:
    'A tool that reads the project folder it was started in, so only a local front door may serve it.',
  runs: 'local',
  input: z.strictObject({}),
  run: (_input, root) => ({ root }),
});

describeFeature(
  feature,
  ({ Scenario }) => {
    Scenario('the-hosted-server-serves-no-local-tool', ({ Given, When, Then }) => {
      let tools: ToolDefinition[] = [];
      let rest: string[] = [];
      let mcp: string[] = [];
      let called = 0;
      Given('a registry with a tool that runs locally', () => {
        tools = [...everyTool, localTool];
      });
      When('the hosted server lists its tools', async () => {
        const app = createApp({ tools, auth: devOpenAuthenticator() });
        const listed = (await (await app.request('/v1/tools')).json()) as {
          tools: { id: string }[];
        };
        rest = listed.tools.map((t) => t.id);
        called = (
          await app.request(`/v1/tools/${localTool.id}`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: '{}',
          })
        ).status;
        const client = new Client({ name: 'serve-over-stdio', version: '0' });
        await client.connect(
          new StreamableHTTPClientTransport(new URL('http://localhost/mcp'), {
            fetch: (async (input: RequestInfo | URL, init?: RequestInit) =>
              app.request(String(input), init)) as typeof fetch,
          }),
        );
        mcp = (await client.listTools()).tools.map((t) => t.name);
        await client.close();
      });
      Then('that tool is not among them', () => {
        const local = tools.filter((t) => t.runs === 'local').map((t) => t.id);
        expect(local).toContain(localTool.id);
        expect(rest).toEqual(tools.filter((t) => t.runs === 'anywhere').map((t) => t.id));
        expect(rest.filter((id) => local.includes(id))).toEqual([]);
        expect(mcp).toEqual(rest);
        expect(called).toBe(404);
      });
    });
  },
  { includeTags: ['integration'] },
);
