import path from 'node:path';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { shippedCorpus } from '@swash/knowledge';
import { expect } from 'vitest';
import { createApp } from '../../src/app';
import { devOpenAuthenticator } from '../../src/auth';
import { allTools } from '../../src/tools';

// The @integration scenarios: the knowledge tools over a real MCP client, against the real app and corpus.
const REPO = path.resolve(import.meta.dirname, '../../../..');
const feature = await loadFeature(
  path.join(REPO, 'specs/features/search-the-design-knowledge.feature'),
);
const app = createApp({ tools: allTools(), auth: devOpenAuthenticator() });

async function connect() {
  const client = new Client({ name: 'search-the-design-knowledge', version: '0' });
  const fetcher = (input: RequestInfo | URL, init?: RequestInit) =>
    app.request(String(input), init);
  await client.connect(
    new StreamableHTTPClientTransport(new URL('http://localhost/mcp'), {
      fetch: fetcher as typeof fetch,
    }),
  );
  return client;
}

describeFeature(
  feature,
  ({ Scenario }) => {
    Scenario('reads-one-passage-by-its-id', ({ Given, When, Then, And }) => {
      let client: Client;
      let passage: any;
      Given('the knowledge tools over MCP', async () => {
        client = await connect();
      });
      When('the agent reads "tree-view#arrow-key-descent" with knowledge-get', async () => {
        const result = (await client.callTool({
          name: 'knowledge-get',
          arguments: { id: 'tree-view#arrow-key-descent' },
        })) as any;
        passage = result.structuredContent;
      });
      Then("it gets that passage's text, its entry's name and the entry's sources", () => {
        expect(passage).toMatchObject({
          found: true,
          id: 'tree-view#arrow-key-descent',
          entry: 'tree-view',
          name: 'Tree View',
          heading: 'arrow-key-descent',
        });
        expect(passage.text).toContain('Right arrow opens a closed node');
        expect(Array.isArray(passage.sources)).toBe(true);
        expect(passage.unsourced).toBe(passage.sources.length === 0);
      });
      And('reading "tree-view" still returns the whole entry', async () => {
        const result = (await client.callTool({
          name: 'knowledge-get',
          arguments: { id: 'tree-view' },
        })) as any;
        expect(result.structuredContent).toMatchObject({
          found: true,
          id: 'tree-view',
          name: 'Tree View',
        });
        expect(result.structuredContent.body).toContain(
          'Use a tree view for hierarchical navigation.',
        );
        await client.close();
      });
    });

    Scenario('lists-aesthetics-for-a-medium-and-register', ({ Given, When, Then }) => {
      let listed: any;
      Given('the shipped library', () => {});
      When(
        'knowledge-search is asked for aesthetics with medium "web-app" and register "playful", with no query',
        async () => {
          const client = await connect();
          const result = (await client.callTool({
            name: 'knowledge-search',
            arguments: { kind: 'aesthetic', medium: 'web-app', register: 'playful' },
          })) as any;
          listed = result.structuredContent;
          await client.close();
        },
      );
      Then('it returns every aesthetic listing both, in id order, and nothing else', () => {
        // Read from the front matter the library ships, not from the tool's own filter.
        const expected = shippedCorpus()
          .filter(
            (e) =>
              e.aesthetic?.media.includes('web-app') && e.aesthetic.registers.includes('playful'),
          )
          .map((e) => e.id)
          .sort();
        expect(expected.length).toBeGreaterThan(1);
        expect(listed?.results.map((r: any) => r.id)).toEqual(expected);
        expect(listed.results.every((r: any) => r.kind === 'aesthetic' && r.name)).toBe(true);
      });
    });
  },
  { includeTags: ['integration'] },
);
