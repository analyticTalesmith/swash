// The @integration scenarios of connected-review-page.feature, against the real server.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { afterAll, describe, expect, it } from 'vitest';
import { serveReview, type ReviewServer } from '../../src/review-server';
import { writeBoard } from '../../../../packages/surfaces/test/support';
import { BUNDLE, connect, REPO } from '../support';
import { ask, inbox, partsOf, reviewed, someNotes, startListening } from './served-review';

const feature = await loadFeature(path.join(REPO, 'specs/features/connected-review-page.feature'));

const open: ReviewServer[] = [];
afterAll(() => open.forEach((server) => server.close()));
async function serve(): Promise<{ root: string; server: ReviewServer }> {
  const root = await reviewed();
  const server = await serveReview(root);
  open.push(server);
  return { root, server };
}
/** Sends notes as the review page does. */
function send(server: ReviewServer, body = someNotes(), headers: Record<string, string> = {}) {
  const { origin, key } = partsOf(server.address);
  return ask(`${origin}/notes`, 'POST', { origin, 'x-swash-key': key, ...headers }, body);
}
/** Where the project's pages are, as the served review page says. */
async function pagesOf(server: ReviewServer): Promise<string> {
  const page = await ask(partsOf(server.address).origin);
  return /name="swash-pages" content="(http:\/\/127\.0\.0\.1:\d+)\//.exec(page.text)?.[1] ?? '';
}
/** What the page is told about Claude, once `wanted` is so. */
async function hears(server: ReviewServer, wanted: object): Promise<void> {
  const { origin, key } = partsOf(server.address);
  const news = await fetch(`${origin}/news`, { headers: { 'x-swash-key': key } });
  let text = '';
  for await (const chunk of news.body!.pipeThrough(new TextDecoderStream())) {
    text += chunk;
    for (const line of text.split('\n').slice(0, -1)) {
      const { claude } = JSON.parse(line) as { claude?: object };
      if (claude && JSON.stringify({ ...claude, ...wanted }) === JSON.stringify(claude)) return;
    }
  }
  throw new Error(`never heard ${JSON.stringify(wanted)}: ${text}`);
}

describeFeature(
  feature,
  ({ Scenario, ScenarioOutline }) => {
    ScenarioOutline(
      'refuses-anything-but-the-person-s-own-page',
      ({ Given, When, Then }, variables: Record<string, string>) => {
        let root: string;
        let server: ReviewServer;
        let status: number;
        Given('the review page being served', async () => {
          ({ root, server } = await serve());
        });
        When('notes arrive <from>', async () => {
          const cases: Record<string, Record<string, string>> = {
            'from a page of the project': { origin: await pagesOf(server), 'x-swash-key': '' },
            'from another website': { origin: 'https://evil.example', 'x-swash-key': '' },
            'with the right secret and another origin': { origin: 'https://evil.example' },
            'with no secret': { 'x-swash-key': '' },
            'under a made-up host name': { host: 'evil.example' },
          };
          const headers = cases[variables.from ?? ''];
          expect(headers, variables.from).toBeDefined();
          ({ status } = await send(server, someNotes(), headers));
        });
        Then('they are refused and nothing is written', async () => {
          expect(status).toBe(403);
          expect(inbox(root)).toEqual([]);
          // The same notes from the person's own page are taken, so it was the sender that was refused.
          expect((await send(server)).status).toBe(204);
          expect(inbox(root)).toHaveLength(1);
        });
      },
    );

    Scenario('serves-only-what-the-board-lists', ({ Given, When, Then }) => {
      let server: ReviewServer;
      const answers: Record<string, number> = {};
      Given('the review page being served', async () => {
        ({ server } = await serve());
      });
      When("a file the board doesn't use is asked for", async () => {
        const pages = await pagesOf(server);
        for (const file of [
          'design/board/review/page.home.html',
          'site.css',
          'img/a%20bottle.svg',
          'plans.html',
          '.env',
          'design/swash.json',
          'design/board/review.html',
          '%2e%2e/outside.html',
        ])
          answers[file] = (await ask(`${pages}/${file}`)).status;
        answers['written to'] = (await ask(`${pages}/site.css`, 'POST')).status;
        answers['made-up host'] = (
          await ask(`${pages}/site.css`, 'GET', { host: 'evil.example' })
        ).status;
      });
      Then('it is refused', () => {
        expect(answers).toEqual({
          'design/board/review/page.home.html': 200,
          'site.css': 200,
          'img/a%20bottle.svg': 200,
          'plans.html': 404,
          '.env': 404,
          'design/swash.json': 404,
          'design/board/review.html': 404,
          '%2e%2e/outside.html': 404,
          'written to': 403,
          'made-up host': 403,
        });
      });
    });

    Scenario('stops-listening-when-the-session-ends', ({ Given, When, Then }) => {
      let client: Awaited<ReturnType<typeof connect>>;
      let opened: { address: string; listen: string };
      let waiting: ReturnType<typeof startListening>;
      Given('the review page being served', async () => {
        client = await connect(await reviewed());
        const reply = await client.callTool({ name: 'open-review', arguments: {} });
        opened = reply.structuredContent as typeof opened;
        expect((await ask(partsOf(opened.address).origin)).status).toBe(200);
        const [port, key = ''] = opened.listen.split(' ').slice(-2);
        waiting = startListening({ port: Number(port), key });
      });
      When('the session ends', () => client.close());
      Then('the address no longer answers', async () => {
        // The wait ends by itself too, so nothing is left running.
        expect(await waiting.ended).toEqual({
          code: 1,
          out: 'The review page is closed, so no more notes will come from it.\n',
        });
        await expect(ask(partsOf(opened.address).origin)).rejects.toThrow(/ECONNREFUSED/);
      });
    });
  },
  { includeTags: ['integration'] },
);

describe('the wait for notes', () => {
  it('ends on each send, round after round, and gets what was sent between two waits', async () => {
    const { root, server } = await serve();
    for (const round of ['one', 'two', 'three']) {
      const waiting = startListening(server.listen);
      await hears(server, { listening: true });
      await send(server, someNotes(round));
      const { code, out } = await waiting.ended;
      expect(code).toBe(0);
      expect(out).toMatch(/^design\/feedback\/inbox\/notes-\d{8}-\d{6}\.json$/m);
      await hears(server, { listening: false, phase: 'has', kept: 0 });
    }
    // Two in the same second, with no one waiting.
    await Promise.all([send(server, someNotes('four')), send(server, someNotes('five'))]);
    await hears(server, { listening: false, kept: 2 });
    const { out } = await startListening(server.listen).ended;
    expect(out.match(/^design\/feedback\/inbox\/.+$/gm)).toHaveLength(2);
    expect(inbox(root).sort()).toEqual(['five', 'four', 'one', 'three', 'two']);
  });

  it('is over as soon as it is stopped, so the page never says Claude listens when it does not', async () => {
    const { server } = await serve();
    const waiting = startListening(server.listen);
    await hears(server, { listening: true });
    waiting.child.kill();
    await hears(server, { listening: false, phase: 'idle' });
    await send(server);
    await hears(server, { kept: 1 });
  });

  it("cannot be done by a page, nor with the page's secret", async () => {
    const { server } = await serve();
    const { origin, key } = partsOf(server.address);
    const listen = (headers: Record<string, string>) => ask(`${origin}/listen`, 'POST', headers);
    expect((await listen({ 'x-swash-key': key })).status).toBe(403);
    expect((await listen({ origin, 'x-swash-key': server.listen.key })).status).toBe(403);
    expect((await ask(`${origin}/news`)).status).toBe(403);
  });
});

it('takes only notes, and only so many', async () => {
  const { root, server } = await serve();
  expect((await send(server, '{"saved":"now"}')).status).toBe(400);
  expect((await send(server, someNotes('x'.repeat(300_000)))).status).toBe(413);
  expect(inbox(root)).toEqual([]);
});

it("puts no script of the project's beside the secret, even from an edited review page", async () => {
  const { root, server } = await serve();
  const file = path.join(root, 'design/board/review.html');
  const written = readFileSync(file, 'utf8');
  const { origin } = partsOf(server.address);
  writeFileSync(file, written.replace('</body>', '<script>alert(1)</script></body>'));
  expect((await ask(origin)).text).not.toContain('alert(1)');
  // Nor an address that runs one.
  writeFileSync(file, written.replace('"review/page.home.html"', '"javascript:alert(1)"'));
  expect((await ask(origin)).status).toBe(500);
});

describe('tell-review', () => {
  const partOf = (reply: { content?: unknown }) => JSON.stringify(reply.content);

  it('puts what Claude is doing on the page, through a round and the notes sent during it', async () => {
    const { server } = await serve();
    server.tell({ workingOn: 'the price', pieces: 3 });
    await hears(server, { phase: 'working', words: 'the price', coming: 3, handed: false });
    await send(server);
    await hears(server, { phase: 'working', kept: 1, handed: false });
    await startListening(server.listen).ended;
    await hears(server, { phase: 'working', words: 'the price', kept: 0, handed: true });
    // More about the same round keeps the count.
    server.tell({ workingOn: 'the second price' });
    await hears(server, { words: 'the second price', coming: 3, handed: false });
    server.tell({ ready: 'three ways to do the price' });
    await hears(server, { phase: 'ready', coming: 0 });
  });

  it('takes one thing at a time, and says so when no page is open', async () => {
    const client = await connect(await reviewed());
    const tell = (input: Record<string, unknown>) =>
      client.callTool({ name: 'tell-review', arguments: input });
    expect((await tell({ workingOn: 'the price' })).structuredContent).toMatchObject({
      shown: false,
    });
    const opened = await client.callTool({ name: 'open-review', arguments: {} });
    expect(opened.structuredContent).toMatchObject({ opened: true });
    expect((await tell({ workingOn: 'the price' })).structuredContent).toEqual({ shown: true });
    expect(partOf(await tell({ workingOn: 'the price', ready: 'it' }))).toContain('give one of');
    expect(partOf(await tell({ ready: 'it', pieces: 2 }))).toContain('goes with workingOn');
    await client.close();
  });
});

it('gives no hidden file out under a harmless name', async () => {
  const root = await reviewed(
    '<h1>Home</h1><script src="link/key.js"></script><script src="..%5C.hidden%5Ckey.js"></script><script src="shown/key.js"></script>',
  );
  for (const folder of ['.hidden', 'shown']) {
    mkdirSync(path.join(root, folder));
    writeFileSync(path.join(root, folder, 'key.js'), '1');
  }
  // A junction, which Windows lets anyone make.
  symlinkSync(path.join(root, '.hidden'), path.join(root, 'link'), 'junction');
  await writeBoard(root);
  const server = await serveReview(root);
  open.push(server);
  const pages = await pagesOf(server);
  expect((await ask(`${pages}/shown/key.js`)).status).toBe(200);
  expect((await ask(`${pages}/link/key.js`)).status).toBe(404);
  expect((await ask(`${pages}/a%5C..%5C.hidden%5Ckey.js`)).status).toBe(404);
  // Nor one that became a link after the page was opened.
  rmSync(path.join(root, 'shown'), { recursive: true });
  symlinkSync(path.join(root, '.hidden'), path.join(root, 'shown'), 'junction');
  expect((await ask(`${pages}/shown/key.js`)).status).toBe(404);
});

it('opens after a board that was caught half written is whole again', async () => {
  const root = await reviewed();
  const file = path.join(root, 'design/board/review.html');
  const whole = readFileSync(file, 'utf8');
  writeFileSync(file, whole.slice(0, whole.indexOf('id="review-data"') + 60));
  const client = await connect(root);
  const openIt = () => client.callTool({ name: 'open-review', arguments: {} });
  expect((await openIt()).isError).toBe(true);
  writeFileSync(file, whole);
  expect((await openIt()).structuredContent).toMatchObject({ opened: true });
  await client.close();
});

it("answers however many cookies this computer's other pages have set", async () => {
  const { server } = await serve();
  const reply = await ask(partsOf(server.address).origin, 'GET', {
    cookie: 'a='.padEnd(60_000, 'b'),
  });
  expect(reply.status).toBe(200);
});

it('is over even when the session ends while the page is opening', async () => {
  const session = spawn(process.execPath, [BUNDLE], { cwd: await reviewed(), windowsHide: true });
  const over = new Promise((resolve) => session.once('exit', resolve));
  const ask = (message: object) =>
    session.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', ...message })}\n`);
  const params = {
    protocolVersion: '2025-06-18',
    capabilities: {},
    clientInfo: { name: 't', version: '1' },
  };
  ask({ id: 1, method: 'initialize', params });
  await new Promise((resolve) => session.stdout.once('data', resolve));
  ask({ method: 'notifications/initialized' });
  ask({ id: 2, method: 'tools/call', params: { name: 'open-review', arguments: {} } });
  session.stdin.end();
  try {
    expect(
      await Promise.race([over, new Promise((r) => setTimeout(r, 3000, 'still running'))]),
    ).toBe(0);
  } finally {
    session.kill();
  }
});
