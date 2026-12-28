import path from 'node:path';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { afterAll, beforeAll, expect, vi } from 'vitest';
// @ts-expect-error: plain ESM plugin script without type declarations
import { checkPackage } from '../../../../plugin/scripts/lib/package-check.mjs';
import { createApp } from '../../src/app';
import { devOpenAuthenticator } from '../../src/auth';
import { allTools } from '../../src/tools';

// The @integration scenarios. A scripted client stands in for Claude following the design-package skill: it
// proves the server's knowledge tools, the citation form and the package check fit together, and that the
// server logs carry no file contents. Whether Claude itself cites patterns is the acceptance run's and
// eval-design-package's to show.
const REPO = path.resolve(import.meta.dirname, '../../../..');
const feature = await loadFeature(
  path.join(REPO, 'specs/features/plan-with-a-design-package.feature'),
);
const app = createApp({ tools: allTools(), auth: devOpenAuthenticator() });

type Grounding = { cited: string[]; looked: string[]; missing: string };

async function connect(url: string, fetcher: typeof fetch) {
  const client = new Client({ name: 'design-package-skill', version: '0' });
  await client.connect(new StreamableHTTPClientTransport(new URL(url), { fetch: fetcher }));
  return client;
}

// What the skill does for a sidebar tree: look up the pattern by the job, read it, cite the id it found.
async function groundSidebarTree(client: Client | null, reason: string): Promise<Grounding> {
  if (!client) return { cited: [], looked: [], missing: reason };
  const search = (await client.callTool({
    name: 'knowledge-search',
    arguments: { query: 'tree view keyboard navigation', kind: 'ux' },
  })) as any;
  const hit = search.structuredContent.results.find((r: { id: string }) => r.id === 'tree-view');
  if (!hit)
    return { cited: [], looked: ['tree view'], missing: 'no tree-view entry in the library' };
  const entry = (await client.callTool({
    name: 'knowledge-get',
    arguments: { id: hit.id },
  })) as any;
  const id = entry.structuredContent.found ? entry.structuredContent.id : null;
  return id
    ? { cited: [id], looked: [id], missing: '' }
    : { cited: [], looked: [], missing: 'not found' };
}

function writePackage({ cited, looked, missing }: Grounding): Record<string, string> {
  const cite = cited.length ? ` [pattern: ${cited[0]}]` : '';
  const grounding = looked.length
    ? `Looked up: ${looked.join(', ')}.${missing ? ` Not grounded: ${missing}.` : ''}`
    : `No patterns were looked up: ${missing}.`;
  return {
    'product.md': `# Files: product\n\n## Job to be done\n\nFind a file.\n\n## Who it is for\n\nSam.\n\n## Grounding\n\n${grounding}\n`,
    'stories.md': [
      '# Files: stories',
      '',
      '## A. Browse',
      '',
      '### S-A3 Browse with the sidebar tree',
      'As Sam, I want a folder tree so I can jump anywhere.',
      `1. Given focus enters the tree with Tab, Then exactly one node is focusable${cite}.`,
      `2. Given a closed node, When I press Right, Then it expands; Left collapses it${cite}.`,
      '',
    ].join('\n'),
    'coverage.md':
      '# Coverage\n\n| Object | Action | Mouse | Keyboard |\n| --- | --- | --- | --- |\n| tree | Expand | open | open: Right |\n',
    'done.md':
      '# Done\n\n## What success looks like\n\nSam finds files.\n\n## What failure looks like\n\nA tree of links.\n\n## Checklist\n\n- [ ] Stories met.\n',
  };
}

let logs: string[] = [];
beforeAll(() => {
  vi.spyOn(console, 'log').mockImplementation((line: string) => void logs.push(String(line)));
  vi.spyOn(console, 'error').mockImplementation((line: string) => void logs.push(String(line)));
});
afterAll(() => vi.restoreAllMocks());

describeFeature(
  feature,
  ({ Scenario }) => {
    Scenario('cites-library-patterns-when-connected', ({ Given, When, Then, And }) => {
      let client: Client;
      let files: Record<string, string> = {};
      Given('the plugin connected to a local Swash server with the knowledge tools', async () => {
        logs = [];
        client = await connect('http://swash.test/mcp', async (url, init) =>
          app.fetch(new Request(url, init)),
        );
      });
      When('the skill writes stories for a sidebar tree', async () => {
        files = writePackage(await groundSidebarTree(client, ''));
        await client.close();
      });
      Then("the tree's keyboard criteria cite the tree-view pattern's id", () => {
        const result = checkPackage(files);
        expect(result.problems).toEqual([]);
        expect(result.patterns).toEqual(['tree-view']);
        expect(files['stories.md']).toMatch(/Right.*\[pattern: tree-view\]/);
      });
      And("the server's logs show the knowledge calls and none of the user's file contents", () => {
        const calls = logs.map((l) => JSON.parse(l)).filter((l) => l.event === 'tool_call');
        expect(calls.map((l) => l.tool)).toEqual(['knowledge-search', 'knowledge-get']);
        // The client only ever sends queries, so the guarantee is that the server logs no tool arguments: the
        // query text is absent. (A file's contents could reach the logs only through an argument.)
        expect(logs.join('\n')).not.toContain('tree view keyboard navigation');
      });
    });

    Scenario(
      'writes-an-ungrounded-package-when-the-server-is-unreachable',
      ({ Given, When, Then, And }) => {
        let client: Client | null = null;
        let reason = '';
        let files: Record<string, string> = {};
        Given('the plugin with no reachable Swash server', async () => {
          try {
            client = await connect('http://127.0.0.1:9/mcp', fetch);
          } catch {
            reason = 'the Swash server at http://127.0.0.1:9 was unreachable';
          }
        });
        When('the skill writes the package', async () => {
          files = writePackage(await groundSidebarTree(client, reason));
        });
        Then('the package check passes', () => {
          expect(checkPackage(files).problems).toEqual([]);
        });
        And('the Grounding section says no patterns were looked up and why', () => {
          expect(client).toBeNull();
          expect(files['product.md']).toMatch(
            /## Grounding\n\nNo patterns were looked up: .*unreachable/,
          );
        });
      },
    );
  },
  { includeTags: ['integration'] },
);
