// The originality check's failure cases beyond its scenarios (specs/features/keep-the-library-original.feature),
// and the pure parts of --fetch. Fixtures only: no test reaches the network.
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { describe, expect, it } from 'vitest';
// @ts-expect-error: plain ESM tool without type declarations
import { fetchSource, htmlToText, robotsAllows } from '../originality-check/fetch.mjs';
// @ts-expect-error: plain ESM tool without type declarations
import { checkFolders, checkLibrary } from '../originality-check/lib.mjs';

const register = [
  'sources:',
  ...['a-guide', 'b-spec'].flatMap((id) => [
    `  - id: ${id}`,
    `    url: https://example.com/${id}`,
    `    title: ${id}`,
    '    licence: quote',
    '    read: 2026-12-11',
    '    informed: the rule',
  ]),
].join('\n');

const cache = { 'a-guide': 'Nothing in common here.', 'b-spec': 'Nor here, at all.' };

describe('originality check', () => {
  it('refuses a register whose entry does not exist', () => {
    const results = checkLibrary({
      entries: [],
      registers: [{ kind: 'ux', id: 'ghost', text: register }],
      cache,
      known: new Set(['ux/real']),
    });
    expect(results).toEqual([
      { entry: 'ux/ghost', status: 'refused', reasons: [expect.stringMatching(/does not exist/)] },
    ]);
  });

  it.each([
    ['an entry with no register', null, /needs at least two independent sources/],
    ['a register that is not valid', 'sources:\n  - id: Bad Id\n', /sources register: .*id/],
  ])('refuses %s', (_, text, reason) => {
    const results = checkLibrary({
      entries: [{ kind: 'ux', id: 'x', text: 'Our own words.' }],
      registers: text ? [{ kind: 'ux', id: 'x', text }] : [],
      cache,
    });
    expect(results).toEqual([
      { entry: 'ux/x', status: 'refused', reasons: [expect.stringMatching(reason)] },
    ]);
  });

  it('refuses an attributed quote of 15 words or more (ADR 0012: under 15)', () => {
    const quote = (n: number) =>
      `"${Array.from({ length: n }, (_, i) => `w${i}`).join(' ')}" (b-spec)`;
    const run = (n: number) =>
      checkLibrary({
        entries: [{ kind: 'ux', id: 'x', text: `Intro.\n${quote(n)}` }],
        registers: [{ kind: 'ux', id: 'x', text: register }],
        cache,
      })[0];
    expect(run(14).status).toBe('passed');
    expect(run(15)).toEqual({
      entry: 'ux/x',
      status: 'refused',
      reasons: [expect.stringMatching(/line 2: a 15-word quote from b-spec/)],
    });
  });

  it('ignores a shared run made only of common words', () => {
    const common = 'it is not one that you can do with all of them';
    const results = checkLibrary({
      entries: [{ kind: 'ux', id: 'x', text: `Ours: ${common}.` }],
      registers: [{ kind: 'ux', id: 'x', text: register }],
      cache: { ...cache, 'a-guide': `Theirs: ${common}!` },
    });
    expect(results[0].status).toBe('passed');
  });

  it("refuses a facts-only source's wording quoted and credited to another source", () => {
    const reg = [
      'sources:',
      ...[
        ['fo', 'facts-only'],
        ['q', 'quote'],
      ].flatMap(([id, licence]) => [
        `  - id: ${id}`,
        `    url: https://example.com/${id}`,
        `    title: ${id}`,
        `    licence: ${licence}`,
        '    read: 2026-12-11',
        '    informed: the rule',
      ]),
    ].join('\n');
    const results = checkLibrary({
      entries: [
        {
          kind: 'ux',
          id: 'x',
          text: '"Labels placed inside the field disappear as soon as people start" (q).',
        },
      ],
      registers: [{ kind: 'ux', id: 'x', text: reg }],
      cache: {
        fo: 'Labels placed inside the field disappear as soon as people start typing.',
        q: 'Something else entirely.',
      },
    });
    expect(results).toEqual([
      {
        entry: 'ux/x',
        status: 'refused',
        reasons: [expect.stringMatching(/line 1: shares 11 words with fo/)],
      },
    ]);
  });

  it('lists an entry with only some of its sources cached as not checked', () => {
    const results = checkLibrary({
      entries: [{ kind: 'ux', id: 'x', text: 'Our own words.' }],
      registers: [{ kind: 'ux', id: 'x', text: register }],
      cache: { 'a-guide': cache['a-guide'] },
    });
    expect(results).toEqual([
      {
        entry: 'ux/x',
        status: 'not-checked',
        reasons: ['sources not in the cache: b-spec'],
      },
    ]);
  });

  it("passes a link whose address repeats the cited page's words (owner, 2026-12-11: links are fine)", () => {
    const results = checkLibrary({
      entries: [
        {
          kind: 'ux',
          id: 'x',
          text: 'See https://example.com/blog/how-we-made-our-agent-follow-the-design-system for more.',
        },
      ],
      registers: [{ kind: 'ux', id: 'x', text: register }],
      cache: {
        ...cache,
        'a-guide': 'How we made our agent follow the design system, step by step.',
      },
    });
    expect(results).toEqual([{ entry: 'ux/x', status: 'passed', reasons: [] }]);
  });

  it('lists an entry as not checked when a cached source is a PDF, not text (G.4)', () => {
    const results = checkLibrary({
      entries: [{ kind: 'ux', id: 'x', text: 'Our own words.' }],
      registers: [{ kind: 'ux', id: 'x', text: register }],
      cache: { 'a-guide': cache['a-guide'], 'b-spec': '%PDF-1.7\n%binary stream' },
    });
    expect(results).toEqual([
      {
        entry: 'ux/x',
        status: 'not-checked',
        reasons: [expect.stringMatching(/b-spec is a PDF, not text/)],
      },
    ]);
  });
});

describe('--fetch', () => {
  const robots = [
    'User-agent: other-bot',
    'Disallow: /',
    '',
    'User-agent: *',
    'Disallow: /private',
    'Allow: /private/open',
    'Disallow: /*.pdf$',
  ].join('\n');

  it.each([
    ['/guide', true],
    ['/private/notes', false],
    ['/private/open/page', true],
    ['/files/a.pdf', false],
    ['/files/a.pdf.html', true],
  ])('robots.txt for * at %s: allowed %s', (path, allowed) => {
    expect(robotsAllows(robots, path)).toBe(allowed);
  });

  it('uses the group named for this agent over *', () => {
    expect(
      robotsAllows(
        'User-agent: *\nAllow: /\n\nUser-agent: swash-originality-check\nDisallow: /',
        '/x',
      ),
    ).toBe(false);
  });

  it('keeps the text of a page and drops its scripts, styles and tags', () => {
    const html =
      '<html><head><style>p{}</style><script>var a = 1;</script></head><body>' +
      '<h1>Labels</h1><p>Put labels <em>above</em> fields &amp; inputs&#46;</p></body></html>';
    expect(htmlToText(html)).toBe('Labels\nPut labels above fields & inputs.');
  });
});

// fetchSource against a local server that answers from a path-to-response table; no live URLs.
async function fetchFrom(
  routes: Record<string, [number, Record<string, string>, string?]>,
  path: string,
) {
  const server = createServer((req, res) => {
    const [status, headers, body] = routes[req.url ?? ''] ?? [404, {}];
    res.writeHead(status, headers).end(body ?? '');
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const { port } = server.address() as AddressInfo;
  const at = (target: string) => target.replace('HOST', `http://127.0.0.1:${port}`);
  for (const route of Object.values(routes))
    if (route[1].location) route[1].location = at(route[1].location);
  try {
    return await fetchSource(at(`HOST${path}`), 2000);
  } finally {
    server.closeAllConnections();
    server.close();
  }
}

describe('fetchSource', () => {
  const page: [number, Record<string, string>, string] = [
    200,
    { 'content-type': 'text/plain' },
    'page body',
  ];

  it('follows a robots.txt redirect and honours what it says (RFC 9309)', async () => {
    const fetched = await fetchFrom(
      {
        '/robots.txt': [301, { location: 'HOST/real-robots.txt' }],
        '/real-robots.txt': [200, {}, 'User-agent: *\nDisallow: /'],
        '/page': page,
      },
      '/page',
    );
    expect(fetched).toEqual({ refused: 'robots.txt disallows it' });
  });

  it('refuses a same-host redirect into a path robots.txt disallows', async () => {
    const fetched = await fetchFrom(
      {
        '/robots.txt': [200, {}, 'User-agent: *\nDisallow: /private'],
        '/page': [302, { location: 'HOST/private/page' }],
        '/private/page': page,
      },
      '/page',
    );
    expect(fetched).toEqual({ refused: 'robots.txt disallows it' });
  });

  it('gives up after five same-host redirects', async () => {
    const loop: [number, Record<string, string>] = [302, { location: 'HOST/page' }];
    expect(await fetchFrom({ '/page': loop }, '/page')).toEqual({
      refused: 'more than 5 redirects',
    });
  });

  it('refuses a PDF, which has no words to compare', async () => {
    const pdf: [number, Record<string, string>, string] = [
      200,
      { 'content-type': 'application/pdf' },
      '%PDF-1.7',
    ];
    expect(await fetchFrom({ '/paper.pdf': pdf }, '/paper.pdf')).toEqual({
      refused: 'it is a PDF; save its text by hand',
    });
  });
});

describe('folder registers', () => {
  it('refuses a register that says own: true and also lists sources, which would never be compared', () => {
    const results = checkFolders({
      paths: ['experiments/spike/notes.md'],
      read: () => 'Our notes.',
      registers: [{ dir: 'experiments/spike', text: `own: true\n${register}` }],
      cache,
    });
    expect(results).toEqual([
      {
        entry: 'experiments/spike/notes.md',
        status: 'refused',
        reasons: [expect.stringMatching(/experiments\/spike\/sources\.yaml.*not both/)],
      },
    ]);
  });
});

describe('the command line', () => {
  const run = (...args: string[]) =>
    spawnSync(process.execPath, ['tools/originality-check.mjs', ...args], { encoding: 'utf8' });

  it('stops when a --paths folder holds no prose to check, so an empty run never reads as clean (G.4)', () => {
    const result = run('--paths', 'no-such-folder');
    expect(result.status).toBe(2);
    expect(result.stderr).toMatch(/no-such-folder: no files to check under the listed folders/);
  });

  it('reads a Windows-style or ./ path as the same folder', () => {
    const result = run('--paths', '.\\plugin\\skills\\design-start');
    // A path read wrongly matches no file and stops the run; which files pass depends on the sources cached.
    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(
      /^(passed|not checked) plugin\/skills\/design-start\/SKILL\.md:/m,
    );
  });

  it('refuses --paths with --all, which would drop the library report', () => {
    expect(run('--all', '--paths', 'reference').status).toBe(2);
  });
});
