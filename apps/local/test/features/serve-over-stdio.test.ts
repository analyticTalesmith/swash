import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import type { Client } from '@modelcontextprotocol/client';
import { expect } from 'vitest';
import { z } from 'zod';
import { allTools } from '../../src/tools';
import { connect, makeProject, rawCall, REPO } from '../support';

// The @system scenarios, against the committed build. The hosted @integration one is in apps/api's tests.
const feature = await loadFeature(path.join(REPO, 'specs/features/serve-over-stdio.feature'));

type Reply = {
  result?: { structuredContent?: { results?: unknown[] }; content?: { text: string }[] };
};

describeFeature(
  feature,
  ({ Scenario }) => {
    Scenario('serves-the-registry-over-stdio', ({ Given, When, Then }) => {
      let client: Client;
      let listed: Awaited<ReturnType<Client['listTools']>>['tools'] = [];
      let search: Awaited<ReturnType<Client['callTool']>>;
      Given(
        'the built local server started over standard input and output in a project folder',
        async () => {
          client = await connect(makeProject());
        },
      );
      When('a client lists the tools and calls knowledge-search', async () => {
        listed = (await client.listTools()).tools;
        search = await client.callTool({
          name: 'knowledge-search',
          arguments: { query: 'data table' },
        });
        await client.close();
      });
      Then('every registry tool is listed and the search answers with entries', () => {
        expect(listed.map((t) => t.name).sort()).toEqual(allTools.map((t) => t.id).sort());
        // Each is listed with its own input schema: the same fields, the same required ones.
        for (const tool of allTools) {
          const schema = z.toJSONSchema(tool.input, { io: 'input' }) as {
            properties?: object;
            required?: string[];
          };
          const served = listed.find((t) => t.name === tool.id)?.inputSchema;
          expect(Object.keys(served?.properties ?? {}), tool.id).toEqual(
            Object.keys(schema.properties ?? {}),
          );
          expect(served?.required ?? [], tool.id).toEqual(schema.required ?? []);
        }
        expect(search.isError).toBeFalsy();
        const results = (search.structuredContent as { results: { id: string }[] }).results;
        expect(results.length).toBeGreaterThan(0);
      });
    });

    // Generated from the registry: every module wired into apps/local is covered with no new test.
    Scenario('answers-every-tool-with-its-example', ({ Given, When, Then }) => {
      let client: Client;
      const replies: [string, Awaited<ReturnType<Client['callTool']>>][] = [];
      Given(
        'the built local server started over standard input and output in a project folder',
        async () => {
          client = await connect(makeProject());
        },
      );
      When('a client calls every registry tool with its example input', async () => {
        try {
          for (const tool of allTools) {
            expect(tool.example, `give ${tool.id} an example input`).toBeDefined();
            const args = tool.example as Record<string, unknown>;
            replies.push([tool.id, await client.callTool({ name: tool.id, arguments: args })]);
          }
        } finally {
          await client.close();
        }
      });
      Then('each answers without an error', () => {
        expect(replies.map(([id]) => id)).toEqual(allTools.map((t) => t.id));
        for (const [id, reply] of replies) {
          expect(reply.isError, `${id}: ${JSON.stringify(reply.content)}`).toBeFalsy();
          expect(reply.structuredContent, id).toBeDefined();
        }
      });
    });

    Scenario('answers-a-call-with-no-prior-handshake', ({ Given, When, Then }) => {
      let root = '';
      let reply: Reply = {};
      Given(
        'the built local server started over standard input and output in a project folder',
        () => {
          root = makeProject();
        },
      );
      When('a client calls "knowledge-search" as its first request', async () => {
        const { stdout } = await rawCall(root, 'knowledge-search', { query: 'data table' });
        reply = JSON.parse(stdout[0] ?? '{}') as Reply;
      });
      Then('the reply holds the answer as structured content and as readable text', () => {
        const results = reply.result?.structuredContent?.results ?? [];
        expect(results.length).toBeGreaterThan(0);
        expect(JSON.parse(reply.result?.content?.[0]?.text ?? '{}')).toEqual(
          reply.result?.structuredContent,
        );
      });
    });

    Scenario('writes-only-protocol-messages-to-standard-output', ({ Given, When, Then, And }) => {
      let root = '';
      let stdout: string[] = [];
      Given(
        'the built local server started over standard input and output in a project folder',
        () => {
          root = makeProject();
        },
      );
      When('a client calls "knowledge-search"', async () => {
        ({ stdout } = await rawCall(root, 'knowledge-search', { query: 'data table' }));
      });
      Then('every line on standard output is a protocol message', () => {
        expect(stdout.length).toBeGreaterThan(0);
        for (const line of stdout)
          expect((JSON.parse(line) as { jsonrpc: string }).jsonrpc).toBe('2.0');
      });
      And('any log text goes to standard error', () => {
        expect(stdout.join('\n')).not.toContain('swash-local:');
      });
    });

    Scenario('returns-a-plain-error-for-bad-input', ({ Given, When, Then }) => {
      let client: Client;
      let reply: Awaited<ReturnType<Client['callTool']>>;
      Given(
        'the built local server started over standard input and output in a project folder',
        async () => {
          client = await connect(makeProject());
        },
      );
      When('a client calls "knowledge-search" with a one-letter query', async () => {
        reply = await client.callTool({ name: 'knowledge-search', arguments: { query: 'a' } });
        await client.close();
      });
      Then('the reply is a tool error with a sentence naming the "query" field', () => {
        expect(reply.isError).toBe(true);
        expect(JSON.stringify(reply.content)).toMatch(/query/);
      });
    });
  },
  { includeTags: ['system'] },
);
