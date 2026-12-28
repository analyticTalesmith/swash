import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import type { AnywhereTool } from '@swash/registry';
import { afterEach, beforeEach, expect, vi } from 'vitest';
import { createApp } from '../../src/app';
import { devOpenAuthenticator, oauthAuthenticator } from '../../src/auth';
import { allTools } from '../../src/tools';

const REPO = path.resolve(import.meta.dirname, '../../../..');
const feature = await loadFeature(path.join(REPO, 'specs/features/find-a-failing-request.feature'));

const tools = allTools();
const contrast = tools.find((t) => t.id === 'contrast')!;
// A tool whose run throws, to reach the unhandled-error path.
const explodes: AnywhereTool = {
  ...contrast,
  id: 'explodes',
  run: () => {
    throw new Error('boom');
  },
};
const devApp = createApp({ tools: [...tools, explodes], auth: devOpenAuthenticator() });
const lockedApp = createApp({ tools, auth: oauthAuthenticator() });

const post = (app: typeof devApp, url: string, body: string) =>
  app.request(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body });

const MARKER = '#c0ffee';
const requests: Record<string, () => Promise<Response> | Response> = {
  '400': () =>
    post(devApp, '/v1/tools/contrast', JSON.stringify({ fg: 'not-a-colour', bg: '#fff' })),
  '401': () => post(lockedApp, '/v1/tools/contrast', '{}'),
  '404': () => post(devApp, '/v1/tools/no-such-tool', '{}'),
  '413': () => post(devApp, '/v1/tools/contrast', JSON.stringify({ pad: 'x'.repeat(65 * 1024) })),
  '500': () => post(devApp, '/v1/tools/explodes', JSON.stringify({ fg: MARKER, bg: '#ffffff' })),
};

let lines: string[] = [];
// Each step runs as its own test, so the log lines are cleared by the scenario's first step, not here.
beforeEach(() => {
  const keep = (line: unknown) => void lines.push(String(line));
  vi.spyOn(console, 'log').mockImplementation(keep);
  vi.spyOn(console, 'error').mockImplementation(keep);
});
afterEach(() => vi.restoreAllMocks());

describeFeature(feature, ({ Scenario, ScenarioOutline }) => {
  ScenarioOutline('shows-a-reference-id-on-every-error', ({ Given, When, Then }, variables) => {
    const { status } = variables as { status: string };
    let res: Response;
    Given('a request that will fail with <status>, which is <how>', () => {
      expect(requests[status]).toBeDefined();
    });
    When('the client sends it to the REST API', async () => {
      res = await requests[status]!();
    });
    Then('the response body has a "ref" equal to the "x-request-id" header', async () => {
      expect(res.status).toBe(Number(status));
      const body = (await res.json().catch(() => ({}))) as { ref?: string };
      expect(body.ref).toMatch(/^[0-9a-f]{32}$/);
      expect(body.ref).toBe(res.headers.get('x-request-id'));
    });
  });

  Scenario('finds-the-log-line-from-the-reference-id', ({ Given, When, Then, And }) => {
    let res: Response;
    let ref = '';
    let matches: string[] = [];
    Given('a tool call that fails with a 500', async () => {
      lines = [];
      res = await requests['500']!();
      expect(res.status).toBe(500);
    });
    When('the operator searches the log lines for the response\'s "ref"', async () => {
      ref = ((await res.json()) as { ref: string }).ref;
      matches = lines.filter((line) => line.includes(ref));
    });
    Then('exactly one log line matches', () => {
      expect(matches).toHaveLength(1);
    });
    And('it names the route, the status and the duration', () => {
      const line = JSON.parse(matches[0]!);
      expect(line.route).toBe('/v1/tools/:id');
      expect(line.status).toBe(500);
      expect(typeof line.ms).toBe('number');
    });
    And('it contains none of the request body', () => {
      expect(matches[0]).not.toContain(MARKER.slice(1));
    });
  });
});
