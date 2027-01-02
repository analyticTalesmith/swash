import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { inflateSync } from 'node:zlib';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { checkTool, type Verdict } from '@swash/checks';
import { knowledgeTools, shippedCorpus } from '@swash/knowledge';
// @ts-expect-error The plugin's scripts are plain JavaScript with no types; they are read as the plugin ships them.
import { CANDIDATES, findBrowser } from '../../../plugin/scripts/lib/devtools.mjs';
// @ts-expect-error As above.
import { look } from '../../../plugin/scripts/look.mjs';

const REPO = path.resolve(import.meta.dirname, '../../..');
const feature = await loadFeature(
  path.join(REPO, 'specs/features/site-icons-and-link-previews.feature'),
);
const [search, get] = knowledgeTools(shippedCorpus());
const RULE = 'pages-share-well';

// A machine without Chrome or Edge skips the scenario that draws, as the other exports' tests do.
let hasBrowser = true;
try {
  findBrowser();
} catch {
  hasBrowser = false;
  console.warn('site-icons-and-link-previews: the export scenario is skipped, no Chrome or Edge');
}

const made: string[] = [];
afterAll(() => {
  for (const folder of made.splice(0)) rmSync(folder, { recursive: true, force: true });
});
function project(files: Record<string, string>): string {
  const root = mkdtempSync(path.join(os.tmpdir(), 'swash-site-'));
  made.push(root);
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), text);
  }
  return root;
}

/** A PNG's size and its top left pixel, whose stored value is its color whatever filter the row uses. */
function readPng(png: Buffer) {
  const data: Buffer[] = [];
  for (let at = 8; at < png.length; at += 12 + png.readUInt32BE(at))
    if (png.toString('latin1', at + 4, at + 8) === 'IDAT')
      data.push(png.subarray(at + 8, at + 8 + png.readUInt32BE(at)));
  const channels = png[25] === 6 ? 4 : 3;
  const pixel = [...inflateSync(Buffer.concat(data)).subarray(1, 1 + channels)];
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20), pixel };
}

/** The pictures inside an .ico file. */
const readIco = (ico: Buffer) =>
  Array.from({ length: ico.readUInt16LE(4) }, (_, i) => {
    const entry = 6 + i * 16;
    const offset = ico.readUInt32LE(entry + 12);
    return {
      declared: ico[entry],
      ...readPng(ico.subarray(offset, offset + ico.readUInt32LE(entry + 8))),
    };
  });

const page = (title: string, tags = '') =>
  `<!doctype html><html><head><title>${title}</title>${tags}</head><body><h1>${title}</h1></body></html>`;
const og = (name: string, content: string) => `<meta property="og:${name}" content="${content}">`;
/** Every tag a page shares with, for a page at that path. */
const shared = (at: string, title: string, image = 'https://tide.example/share.png') =>
  og('title', title) +
  og('description', `About ${title}`) +
  og('url', `https://tide.example${at}`) +
  og('image', image);

async function share(files: Record<string, string>, input: object = {}) {
  const verdict = (await checkTool().run({ detail: 'all', ...input }, project(files))) as Verdict;
  return verdict.findings
    .filter((f) => f.ruleId === RULE)
    .map((f) => ({
      where: 'file' in f.location ? f.location.file : f.location.page,
      observed: f.observed,
      message: f.message,
    }));
}

/** Serves the HTML on this machine while `use` runs. */
async function serving(html: string, use: (address: string) => Promise<void>) {
  const server = createServer((_, response) => {
    response.setHeader('content-type', 'text/html');
    response.end(html);
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  try {
    await use(`http://127.0.0.1:${(server.address() as AddressInfo).port}/`);
  } finally {
    server.close();
  }
}

describeFeature(feature, ({ Scenario }) => {
  Scenario('finds-how-to-make-an-icon-and-a-link-picture', ({ Given, When, Then }) => {
    const asked = [
      'a favicon',
      'an image for shared links',
      'an app icon for the home screen',
      'an OG image',
      'the picture people see when they share my link in a chat',
    ];
    let found: (string | undefined)[] = [];
    Given('requests for a favicon and for an image for shared links', () => {});
    When('Claude looks up each medium', () => {
      found = asked.map(
        (query) =>
          (search!.run(search!.input.parse({ query, kind: 'medium', limit: 3 })) as any).results[0]
            ?.id,
      );
    });
    Then("each gets the entry on them, with today's sizes and a success to judge by", () => {
      expect(found).toEqual(asked.map(() => 'site-identity'));
      const { body } = get!.run(get!.input.parse({ id: 'site-identity' })) as any;
      expect(body).toContain('**Success:**');
      expect(body).toContain('1200 × 630');
      expect(body).toMatch(/read 2026-12-25/);
    });
  });

  const drawn = hasBrowser ? Scenario : Scenario.skip;
  drawn('exports-every-icon-size-from-its-drawing', ({ Given, When, Then }) => {
    let root = '';
    let out = '';
    const square = (color: string) =>
      `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><path fill="${color}" d="M0 0h64v64H0z"/></svg>`;
    Given('an icon drawn for small sizes and one with home-screen margins', () => {
      root = project({ 'icon-small.svg': square('#ff0000'), 'icon-home.svg': square('#0000ff') });
      out = path.join(root, 'public');
    });
    When('they are exported', () => {
      const run = spawnSync(
        process.execPath,
        [
          path.join(REPO, 'plugin/scripts/export-image.mjs'),
          '--icons',
          path.join(root, 'icon-small.svg'),
          '--home',
          path.join(root, 'icon-home.svg'),
          '--out',
          out,
        ],
        { encoding: 'utf8', timeout: 120_000 },
      );
      expect(run.status, run.stderr).toBe(0);
    });
    Then(
      'each file the entry lists is written at its size, the small ones from the small drawing',
      () => {
        const small = [255, 0, 0, 255];
        const home = [0, 0, 255, 255];
        const opaque = ({ pixel, ...size }: ReturnType<typeof readPng>) => ({
          ...size,
          pixel: [...pixel, 255].slice(0, 4),
        });
        expect(readIco(readFileSync(path.join(out, 'favicon.ico'))).map(opaque)).toEqual(
          [16, 32, 48].map((size) => ({ declared: size, width: size, height: size, pixel: small })),
        );
        expect(readFileSync(path.join(out, 'favicon.svg'), 'utf8')).toBe(square('#ff0000'));
        const pngs = { 'apple-touch-icon.png': 180, 'icon-192.png': 192, 'icon-512.png': 512 };
        for (const [file, size] of Object.entries(pngs))
          expect(opaque(readPng(readFileSync(path.join(out, file)))), file).toEqual({
            width: size,
            height: size,
            pixel: home,
          });
        const { body } = get!.run(get!.input.parse({ id: 'site-identity' })) as any;
        for (const file of ['favicon.ico', 'favicon.svg', ...Object.keys(pngs)])
          expect(body, file).toContain(`\`${file}\``);
      },
    );
  });

  Scenario('reports-a-page-that-shares-badly', ({ Given, When, Then }) => {
    let files: Record<string, string> = {};
    let found: Awaited<ReturnType<typeof share>> = [];
    Given("a page with no link picture and one whose picture's address is relative", () => {
      files = {
        'index.html': page('Tide', shared('/', 'Tide')),
        'about.html': page(
          'About',
          shared('/about', 'About').replace(/<meta property="og:image".*/, ''),
        ),
        'prices.html': page('Prices', shared('/prices', 'Prices', '/share.png')),
      };
    });
    When('the site is checked', async () => {
      found = await share(files);
    });
    Then('both pages are named with the tag to fix', () => {
      expect(found.map(({ where, observed }) => ({ where, observed }))).toEqual([
        { where: 'about.html', observed: 'og:image' },
        { where: 'prices.html', observed: 'og:image /share.png' },
      ]);
      expect(found[0]?.message).toContain('og:image');
      expect(found[1]?.message).toContain('https://');
    });
  });
});

describe('the tags a page shares with', () => {
  it('names a missing title, words and address, and an address only this machine can open', async () => {
    const found = await share({
      'index.html': page('Tide', og('image', 'http://localhost:3000/share.png')),
    });
    expect(found.map((f) => f.observed)).toEqual([
      'og:title',
      'og:description',
      'og:url',
      'og:image http://localhost:3000/share.png',
    ]);
  });

  it('names pages that share as another page', async () => {
    const found = await share({
      'index.html': page('Tide', shared('/', 'Tide')),
      'about.html': page('About', shared('/', 'Tide')),
    });
    expect(found.map(({ where, observed }) => `${where} ${observed}`)).toEqual([
      'about.html og:title Tide',
      'about.html og:url https://tide.example/',
    ]);
    expect(found[0]?.message).toContain('index.html');
  });

  it('leaves a project that shares nothing alone until the rule is asked for by name', async () => {
    const files = { 'index.html': page('Sketch') };
    expect(await share(files)).toEqual([]);
    expect((await share(files, { rules: [RULE] })).map((f) => f.observed)).toContain('og:image');
  });

  it('judges no fragment, template value, redirect, error page or design file', async () => {
    const redirect = '<meta http-equiv="refresh" content="0;url=/">';
    expect(
      await share({
        'index.html': page('Tide', shared('/', 'Tide')),
        'part.html': '<section><h2>Part</h2></section>',
        'layout.html': page('{{ title }}', '{% include "tags.html" %}'),
        'post.html': page('Post', shared('/post', '{{ title }}', '{{ site.url }}/share.png')),
        'old.html': page('Moved', redirect),
        '404.html': page('Not found'),
        'design/swash.json': '{}',
        'design/components/button.html': page('Button'),
      }),
    ).toEqual([]);
  });

  it('is not put off by a script, or by a head the page leaves unwritten', async () => {
    const bare = shared('/b', 'B').replace(/<meta property="og:image".*/, '');
    const found = await share({
      'a.html': page('A', '<script>const x = `x${1}`;</script>' + og('title', 'A')),
      'b.html': `<!doctype html><title>B</title>${bare}<h1>B</h1>`,
    });
    expect(found.map(({ where, observed }) => `${where} ${observed}`)).toEqual([
      'a.html og:description',
      'a.html og:url',
      'a.html og:image',
      'b.html og:image',
    ]);
  });

  it('judges a page with no sharing tag only when the rule is asked for by name', async () => {
    const files = {
      'index.html': page('Tide', shared('/', 'Tide')),
      'emails/welcome.html': page('Welcome'),
    };
    expect(await share(files)).toEqual([]);
    expect((await share(files, { rules: [RULE] })).map((f) => f.where)).toContain(
      'emails/welcome.html',
    );
  });

  it('does not take a built or a running copy of a page for a second page', async () => {
    const text = page('Tide', shared('/', 'Tide'));
    await serving(text, async (address) => {
      const files = { 'index.html': text, 'build/index.html': text };
      expect(await share(files, { rules: [RULE], pages: [address] })).toEqual([]);
    });
  });

  it('reads a running page as it is sent, before any script runs', async () => {
    const late = `<script>const x = \`${'${1}'}\`; document.head.innerHTML += '${og('image', 'x')}'</script>`;
    await serving(page('Tide', late), async (address) => {
      const found = await share({}, { rules: [RULE], pages: [address] });
      expect(found.map((f) => f.where)).toEqual([address, address, address, address]);
    });
  });
});

// Card known-bugs-after-0-1-1, point 5: image exports draw through lib/devtools.mjs, with its one browser list.
describe('how image exports choose and drive a browser', () => {
  const drawn = hasBrowser ? it : it.skip;
  const EXPORT = path.join(REPO, 'plugin/scripts/export-image.mjs');
  const run = (args: string[], env: Record<string, string> = {}) =>
    spawnSync(process.execPath, [EXPORT, ...args], {
      encoding: 'utf8',
      timeout: 120_000,
      env: { ...process.env, SWASH_BROWSER: '', ...env },
    });
  const FRAMES =
    '<!doctype html><style>body{margin:0;background:#fff}div{display:none;width:100px;height:60px;background:#00f}div:target{display:block}</style><div id="two"></div>';

  drawn('draws a fragment at its size and scale, whatever $BROWSER names', () => {
    const root = project({ 'post.html': FRAMES });
    const done = run(
      [path.join(root, 'post.html'), '--shot', 'two=100x60#two', '--scale', '2'],
      // A file that is there and is no browser.
      { BROWSER: process.execPath },
    );
    expect(done.status, done.stderr).toBe(0);
    expect(readPng(readFileSync(path.join(root, 'post-two.png')))).toMatchObject({
      width: 200,
      height: 120,
      pixel: expect.arrayContaining([0, 0, 255]),
    });
  });

  drawn('leaves what an icon does not cover see-through', () => {
    const dot =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="16"/></svg>';
    const root = project({ 'dot.svg': dot });
    const drawing = path.join(root, 'dot.svg');
    const done = run(['--icons', drawing, '--home', drawing, '--out', path.join(root, 'out')]);
    expect(done.status, done.stderr).toBe(0);
    const corner = readPng(readFileSync(path.join(root, 'out/icon-192.png')));
    expect(corner).toEqual({ width: 192, height: 192, pixel: [0, 0, 0, 0] });
  });

  drawn('stops with the reason when the browser named will not start', () => {
    const root = project({ 'post.html': FRAMES });
    const done = run([
      path.join(root, 'post.html'),
      '--shot',
      'two=100x60',
      '--browser',
      process.execPath,
    ]);
    expect(done.status).toBe(1);
    expect(done.stderr).toMatch(/could not start: .*bad option/);
  });

  drawn('tries the next installed browser when one will not start', async () => {
    const root = project({
      'dot.svg': '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>',
    });
    const out = path.join(root, 'look.png');
    vi.stubEnv('SWASH_BROWSER', '');
    try {
      await look(path.join(root, 'dot.svg'), [{ label: 'small', width: 10, height: 10 }], { out }, [
        process.execPath,
        ...CANDIDATES,
      ]);
    } finally {
      vi.unstubAllEnvs();
    }
    expect(readPng(readFileSync(out)).height).toBeGreaterThan(10);
  });
});
