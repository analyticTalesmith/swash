import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { afterAll, expect, vi } from 'vitest';
// @ts-expect-error: plain ESM tool without type declarations
import { fetchSource } from '../../originality-check/fetch.mjs';
// @ts-expect-error: plain ESM tool without type declarations
import { checkFolders, checkLibrary, formatReport } from '../../originality-check/lib.mjs';

// The scenarios that run the CLI over the real folders read the whole source cache.
vi.setConfig({ testTimeout: 30_000 });

const REPO = path.resolve(import.meta.dirname, '../../..');
const feature = await loadFeature(
  path.join(REPO, 'specs/features/keep-the-library-original.feature'),
);

// Two tiny fixture sources, written for this test. Their ids are the cache keys.
const SOURCES: Record<string, string> = {
  'form-layout-study': [
    'Place each label above its field so that people can scan the form from top to bottom.',
    'Labels placed inside the field disappear as soon as people start typing.',
    'That forces them to remember what was asked.',
  ].join('\n'),
  'labels-spec': [
    'Every form control needs a visible label that is programmatically associated with it,',
    'so screen readers announce the purpose of the control when it receives focus.',
  ].join('\n'),
};

type Licence = 'quote' | 'facts-only';

const register = (...sources: [id: string, licence: Licence][]) =>
  [
    'sources:',
    ...sources.flatMap(([id, licence]) => [
      `  - id: ${id}`,
      `    url: https://example.com/${id}`,
      `    title: ${id}`,
      `    licence: ${licence}`,
      `    read: 2026-12-11`,
      `    informed: where labels go`,
    ]),
    '',
  ].join('\n');

// An entry in our own words: the same rules as both sources, none of their wording.
const ownWords = (extra = '') =>
  [
    '---',
    'id: form-labels',
    'name: Form labels',
    'summary: Where a form puts its labels, and why.',
    'requirements:',
    '  - id: label-on-top',
    '    rule: Put the label on top of its input, so a reader travels down one column instead of zigzagging.',
    '  - id: no-placeholder-labels',
    "    rule: Don't use placeholder text as the label; it vanishes once typing begins.",
    '---',
    '',
    'Tie each visible label to its control in markup, so assistive technology reads it out on focus.',
    extra,
    '',
  ].join('\n');

const both = register(['form-layout-study', 'facts-only'], ['labels-spec', 'quote']);

interface Result {
  entry: string;
  status: 'passed' | 'refused' | 'not-checked';
  reasons: string[];
}

const run = (text: string, reg: string, cache: Record<string, string> = SOURCES) =>
  checkLibrary({
    entries: [{ kind: 'ux', id: 'form-labels', text }],
    registers: [{ kind: 'ux', id: 'form-labels', text: reg }],
    cache,
  }) as Result[];

// A folder of prose, as the CLI would list it: paths, and a reader that records which files it opened.
function folder(files: Record<string, string>) {
  const opened: string[] = [];
  const read = (p: string) => {
    opened.push(p);
    return files[p];
  };
  return { paths: Object.keys(files), read, opened };
}

const checkOver = (
  f: ReturnType<typeof folder>,
  registers: { dir: string; text: string }[],
  cache: Record<string, string> = SOURCES,
) => checkFolders({ paths: f.paths, read: f.read, registers, cache }) as Result[];

// A local server for the fetch scenarios; no live URLs.
async function serve(handler: Parameters<typeof createServer>[1]) {
  const server = createServer(handler);
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  return { server, port: (server.address() as AddressInfo).port };
}
const close = (server: Server) => {
  server.closeAllConnections();
  return new Promise((done) => server.close(done));
};

// Resolves to the fetch's result, or to 'still waiting' if it takes longer than the guard.
const within = (ms: number, work: Promise<unknown>) =>
  Promise.race([work, new Promise((done) => setTimeout(() => done('still waiting'), ms))]);

// The CLI run in a throwaway repo that holds a copy of the tools, so a fixture skill and cache never touch the
// real ones. It sits under .tmp/ (ignored) so that the copy still finds the repo's node_modules.
const scratch: string[] = [];
afterAll(() => {
  for (const dir of scratch) rmSync(dir, { recursive: true, force: true });
});
function fixtureRepo(files: Record<string, string>) {
  mkdirSync(path.join(REPO, '.tmp'), { recursive: true });
  const dir = mkdtempSync(path.join(REPO, '.tmp', 'originality-'));
  scratch.push(dir);
  cpSync(
    path.join(REPO, 'tools/originality-check.mjs'),
    path.join(dir, 'tools/originality-check.mjs'),
  );
  cpSync(path.join(REPO, 'tools/originality-check'), path.join(dir, 'tools/originality-check'), {
    recursive: true,
  });
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    writeFileSync(path.join(dir, file), text);
  }
  execFileSync('git', ['init', '--quiet'], { cwd: dir });
  return dir;
}
const runCli = (cwd: string, ...args: string[]) => {
  const r = spawnSync('node', ['tools/originality-check.mjs', ...args], { cwd, encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
};

describeFeature(
  feature,
  ({ Scenario }) => {
    Scenario('passes-an-entry-written-in-its-own-words', ({ Given, When, Then }) => {
      let text = '';
      let results: Result[] = [];
      Given(
        'an entry that states the same rules as its two cached sources in different wording',
        () => {
          text = ownWords();
        },
      );
      When('the originality check runs', () => {
        results = run(text, both);
      });
      Then('it passes the entry', () => {
        expect(results).toEqual([{ entry: 'ux/form-labels', status: 'passed', reasons: [] }]);
      });
    });

    Scenario('refuses-an-entry-that-shares-a-long-run-of-wording', ({ Given, When, Then, And }) => {
      let text = '';
      let results: Result[] = [];
      Given('an entry containing a 12-word sentence that appears in one of its sources', () => {
        text = ownWords('Labels placed inside the field disappear as soon as people start typing.');
      });
      When('the originality check runs', () => {
        results = run(text, both);
      });
      Then('it refuses the entry', () => {
        expect(results.map((r) => [r.entry, r.status])).toEqual([['ux/form-labels', 'refused']]);
      });
      And(
        'it names the entry, the source id and the line, and shows at most the first few shared words',
        () => {
          const lines = formatReport(results).lines as string[];
          const refusal = lines.find((l) => l.includes('form-layout-study'))!;
          expect(refusal).toMatch(/ux\/form-labels/);
          expect(refusal).toMatch(/line 13\b/);
          expect(refusal).toMatch(/12 words/);
          expect(refusal).toContain('"labels placed inside the …"');
          expect(lines.join('\n')).not.toMatch(/as soon as people start typing/i);
        },
      );
    });

    Scenario('allows-a-short-attributed-quote', ({ Given, And, When, Then }) => {
      let text = '';
      let reg = '';
      let results: Result[] = [];
      Given(
        "an entry quoting 10 words from a source in quotation marks, followed by the source's id",
        () => {
          text = ownWords(
            'A control "needs a visible label that is programmatically associated with it" (labels-spec).',
          );
        },
      );
      And("the source's licence in the register allows quotation", () => {
        reg = both;
      });
      When('the originality check runs', () => {
        results = run(text, reg);
      });
      Then('it passes the entry', () => {
        expect(results).toEqual([{ entry: 'ux/form-labels', status: 'passed', reasons: [] }]);
      });
    });

    Scenario(
      'refuses-a-quote-from-a-source-whose-licence-forbids-reuse',
      ({ Given, When, Then }) => {
        let text = '';
        let results: Result[] = [];
        Given('an attributed 10-word quote from a source registered as "facts only"', () => {
          text = ownWords(
            'A control "needs a visible label that is programmatically associated with it" (labels-spec).',
          );
        });
        When('the originality check runs', () => {
          results = run(
            text,
            register(['form-layout-study', 'quote'], ['labels-spec', 'facts-only']),
          );
        });
        Then("it refuses the entry and names the source's licence", () => {
          expect(results).toEqual([
            {
              entry: 'ux/form-labels',
              status: 'refused',
              reasons: [expect.stringMatching(/line 13.*labels-spec.*facts-only/)],
            },
          ]);
        });
      },
    );

    Scenario('checks-a-sector-without-a-sources-register', ({ Given, When, Then }) => {
      let results: Result[] = [];
      const entries = [{ kind: 'sectors', id: 'finance', text: ownWords() }];
      Given('a sector entry with no sources register', () => {
        expect(entries[0]!.kind).toBe('sectors');
      });
      When('the originality check runs over it', () => {
        results = checkLibrary({ entries, registers: [], cache: SOURCES }) as Result[];
      });
      Then('the sector passes as our own synthesis', () => {
        expect(results).toEqual([
          { entry: 'sectors/finance', status: 'passed', reasons: ['our own synthesis (ADR 0014)'] },
        ]);
      });
    });

    Scenario('checks-an-aesthetic-without-a-sources-register', ({ Given, When, Then, And }) => {
      let results: Result[] = [];
      const entries = [
        { kind: 'aesthetics', id: 'solarpunk', text: ownWords() },
        { kind: 'ux', id: 'form-labels', text: ownWords() },
      ];
      Given(
        'an aesthetic with no sources register, and a UX entry with no sources register',
        () => {
          expect(entries.map((e) => e.kind)).toEqual(['aesthetics', 'ux']);
        },
      );
      When('the originality check runs over both', () => {
        results = checkLibrary({ entries, registers: [], cache: SOURCES }) as Result[];
      });
      Then('the aesthetic passes as our own synthesis', () => {
        expect(results[0]).toEqual({
          entry: 'aesthetics/solarpunk',
          status: 'passed',
          reasons: [expect.stringMatching(/our own synthesis/)],
        });
      });
      And('the UX entry is still refused for having no register', () => {
        expect(results[1]).toMatchObject({ entry: 'ux/form-labels', status: 'refused' });
      });
    });

    Scenario('refuses-an-entry-with-fewer-than-two-sources', ({ Given, When, Then }) => {
      let reg = '';
      let results: Result[] = [];
      Given('an entry with one registered source', () => {
        reg = register(['labels-spec', 'quote']);
      });
      When('the originality check runs', () => {
        results = run(ownWords(), reg);
      });
      Then('it refuses the entry and says it needs at least two independent sources', () => {
        expect(results).toEqual([
          {
            entry: 'ux/form-labels',
            status: 'refused',
            reasons: [expect.stringMatching(/at least two independent sources/)],
          },
        ]);
      });
    });

    Scenario('reports-an-entry-it-could-not-check', ({ Given, When, Then, And }) => {
      let cache: Record<string, string> = {};
      let results: Result[] = [];
      Given('an entry whose sources are registered but not in the local cache', () => {
        cache = {};
      });
      When('the originality check runs', () => {
        results = run(ownWords(), both, cache);
      });
      Then('it lists the entry as not checked, with the missing sources', () => {
        expect(results).toEqual([
          {
            entry: 'ux/form-labels',
            status: 'not-checked',
            reasons: [expect.stringMatching(/form-layout-study, labels-spec/)],
          },
        ]);
      });
      And('the run does not report the entry as passing', () => {
        const { lines } = formatReport(results) as { lines: string[] };
        expect(lines).toContainEqual(expect.stringMatching(/^not checked ux\/form-labels/));
        expect(lines.join('\n')).not.toMatch(/^passed/m);
        expect(lines.at(-1)).toMatch(/0 passed.*1 not checked/);
      });
    });

    Scenario('checks-a-prose-file-against-its-folders-sources', ({ Given, When, Then }) => {
      let f = folder({});
      let results: Result[] = [];
      Given(
        'a folder register listing two sources, and a prose file under that folder sharing 8 words with one of them',
        () => {
          f = folder({
            'experiments/forms/notes.md':
              'Our finding.\nWe saw that labels placed inside the field disappear as soon as typing began.\n',
          });
        },
      );
      When('the check runs over that folder', () => {
        results = checkOver(f, [{ dir: 'experiments/forms', text: both }]);
      });
      Then('the file is refused, naming the line and the source', () => {
        expect(results).toEqual([
          {
            entry: 'experiments/forms/notes.md',
            status: 'refused',
            reasons: [expect.stringMatching(/line 2: shares \d+ words with form-layout-study/)],
          },
        ]);
      });
    });

    Scenario('passes-a-folder-of-our-own-work', ({ Given, When, Then }) => {
      let f = folder({});
      let results: Result[] = [];
      Given('a folder register marked as our own work, and prose files under it', () => {
        f = folder({
          'reference/notes/a.md':
            'Labels placed inside the field disappear as soon as people start typing.\n',
          'reference/notes/deeper/b.txt': 'Another note of ours.\n',
        });
      });
      When('the check runs over that folder', () => {
        results = checkOver(f, [{ dir: 'reference/notes', text: 'own: true\n' }]);
      });
      Then('every file passes as our own work, with no source comparison', () => {
        expect(results).toEqual([
          { entry: 'reference/notes/a.md', status: 'passed', reasons: ['our own work'] },
          { entry: 'reference/notes/deeper/b.txt', status: 'passed', reasons: ['our own work'] },
        ]);
      });
    });

    Scenario('refuses-prose-with-no-register', ({ Given, When, Then }) => {
      let f = folder({});
      let results: Result[] = [];
      Given('a prose file under a folder with no register', () => {
        f = folder({ 'experiments/loose/write-up.html': '<p>Some findings.</p>' });
      });
      When('the check runs over that folder', () => {
        results = checkOver(f, [{ dir: 'experiments/other', text: 'own: true\n' }]);
      });
      Then('the file is refused, saying it needs a register', () => {
        expect(results).toEqual([
          {
            entry: 'experiments/loose/write-up.html',
            status: 'refused',
            reasons: [expect.stringMatching(/needs a sources\.yaml/)],
          },
        ]);
      });
    });

    Scenario('skips-code-and-data', ({ Given, When, Then }) => {
      let f = folder({});
      let results: Result[] = [];
      Given('a folder register and a .json, .mjs and .csv file under that folder', () => {
        f = folder({
          'experiments/run/results.json': '{}',
          'experiments/run/score.mjs': 'export {}',
          'experiments/run/scores.csv': 'a,b',
        });
      });
      When('the check runs over that folder', () => {
        results = checkOver(f, [{ dir: 'experiments/run', text: both }]);
      });
      Then('those files are not read and are not counted as passed', () => {
        expect(f.opened).toEqual([]);
        expect(results).toEqual([]);
      });
    });

    Scenario('gives-up-on-a-stalled-source', ({ Given, When, Then, And }) => {
      let url = '';
      let server: Server;
      let fetched: unknown;
      Given('a registered source whose server never answers', async () => {
        const stalled = await serve(() => {
          // never answers
        });
        server = stalled.server;
        url = `http://127.0.0.1:${stalled.port}/guide`;
      });
      When('the check fetches sources', async () => {
        fetched = await within(3000, fetchSource(url, 200));
        await close(server);
      });
      Then('the fetch stops after its timeout, and the source is listed as not cached', () => {
        expect(fetched).toEqual({ refused: expect.stringMatching(/no answer within/) });
      });
      And('the entries that need it are reported as not checked', () => {
        const cache = { 'form-layout-study': SOURCES['form-layout-study'] };
        expect(run(ownWords(), both, cache)).toEqual([
          {
            entry: 'ux/form-labels',
            status: 'not-checked',
            reasons: [expect.stringMatching(/labels-spec/)],
          },
        ]);
      });
    });

    Scenario('refuses-to-follow-a-redirect-to-another-host', ({ Given, When, Then }) => {
      let url = '';
      const servers: Server[] = [];
      let otherHostHits = 0;
      let fetched: unknown;
      Given('a registered source that redirects to another host', async () => {
        const other = await serve((_req, res) => {
          otherHostHits++;
          res.end('the other host');
        });
        const first = await serve((req, res) => {
          if (req.url === '/robots.txt') {
            res.statusCode = 404;
            res.end();
            return;
          }
          res.statusCode = 302;
          res.setHeader('location', `http://localhost:${other.port}/moved`);
          res.end();
        });
        servers.push(other.server, first.server);
        url = `http://127.0.0.1:${first.port}/guide`;
      });
      When('the check fetches sources', async () => {
        fetched = await within(3000, fetchSource(url, 2000));
        await Promise.all(servers.map(close));
      });
      Then(
        'it does not fetch the other host, and lists the source as not cached with the reason',
        () => {
          expect(otherHostHits).toBe(0);
          expect(fetched).toEqual({ refused: expect.stringMatching(/redirects to another host/) });
        },
      );
    });

    Scenario('reads-the-file-types-its-register-opts-into', ({ Given, When, Then }) => {
      let f = folder({});
      let results: Result[] = [];
      Given(
        'a folder register that lists ".ts" and ".yaml" as files to read, and a .ts, a .yaml and a .json file under it',
        () => {
          f = folder({
            'packages/x/data.ts':
              "export const note = 'Labels placed inside the field disappear as soon as typing began.';\n",
            'packages/x/rule.yaml': 'why: Our own reason.\n',
            'packages/x/out.json': '{}',
            'packages/x/sources.yaml': 'own: true\n',
          });
        },
      );
      When('the check runs over that folder', () => {
        results = checkOver(f, [
          {
            dir: 'packages/x',
            text: `extensions: ['.ts', '.yaml']\n${both}`,
          },
        ]);
      });
      Then(
        'the .ts and .yaml files are read and checked, the .json file is not, and the register itself is not',
        () => {
          expect(f.opened.sort()).toEqual(['packages/x/data.ts', 'packages/x/rule.yaml']);
          expect(results.map((r) => [r.entry, r.status])).toEqual([
            ['packages/x/data.ts', 'refused'],
            ['packages/x/rule.yaml', 'passed'],
          ]);
        },
      );
    });

    Scenario('refuses-a-skill-that-copies-a-registered-source', ({ Given, When, Then }) => {
      let dir = '';
      let result = { code: 0 as number | null, out: '' };
      Given("a skill file with a passage that repeats a registered source's wording", () => {
        dir = fixtureRepo({
          'plugin/skills/design-forms/SKILL.md': [
            '# Forms',
            '',
            'Our advice: keep forms short.',
            'Labels placed inside the field disappear as soon as people start typing.',
            '',
          ].join('\n'),
          'plugin/sources.yaml': register(['form-layout-study', 'facts-only']),
          '.cache/sources/form-layout-study.txt': SOURCES['form-layout-study']!,
        });
      });
      When("the originality check runs over the plugin's skills", () => {
        result = runCli(dir, '--all');
      });
      Then('it fails and names the file, the passage and the source', () => {
        expect(result.code).toBe(1);
        const line = result.out.split('\n').find((l) => l.startsWith('refused'))!;
        expect(line).toContain('plugin/skills/design-forms/SKILL.md');
        expect(line).toMatch(/line 4: shares 12 words with form-layout-study/);
        expect(line).toContain('"labels placed inside the …"');
      });
    });

    Scenario('passes-guidance-written-in-our-own-words', ({ Given, When, Then }) => {
      let expected: string[] = [];
      let result = { code: 0 as number | null, out: '' };
      Given("the plugin's skills and the registers of their sources", () => {
        expected = execFileSync(
          'git',
          [
            'ls-files',
            '--cached',
            '--others',
            '--exclude-standard',
            '--',
            'plugin/skills',
            'plugin/README.md',
          ],
          { cwd: REPO, encoding: 'utf8' },
        )
          .split('\n')
          .filter((f) => f.endsWith('.md'));
        expect(expected.length).toBeGreaterThan(20);
        expect(readFileSync(path.join(REPO, 'plugin/sources.yaml'), 'utf8')).toMatch(/\S/);
      });
      When('the originality check runs over them', () => {
        result = runCli(REPO, '--paths', 'plugin/skills', 'plugin/README.md');
      });
      Then(
        'every file passes or is listed as not checked with the reason, never as passing unread',
        () => {
          // With a source in the cache the comparison really runs, so a skill in our own words reads as passed.
          const fixture = fixtureRepo({
            'plugin/skills/design-forms/SKILL.md':
              'Put the label above its field, so a reader scans one column.\n',
            'plugin/sources.yaml': register(['form-layout-study', 'facts-only']),
            '.cache/sources/form-layout-study.txt': SOURCES['form-layout-study']!,
          });
          expect(runCli(fixture, '--all').out).toMatch(
            /^passed plugin\/skills\/design-forms\/SKILL.md$/m,
          );
          expect(result.code).toBe(0);
          const lines = result.out.split('\n');
          for (const file of expected) {
            const line = lines.find(
              (l) => l.includes(` ${file}`) && /^(passed|not checked)/.test(l),
            );
            expect(line, file).toBeDefined();
            // A file that passed says why it needed no comparison, or its sources were all read.
            if (line!.startsWith('not checked')) expect(line).toMatch(/not in the cache|is a PDF/);
          }
          expect(lines.some((l) => l.startsWith('refused'))).toBe(false);
        },
      );
    });
  },
  // finds-no-copied-wording-in-experiments-and-reference needs the network and the real folders: it is run by
  // hand at review.
  { excludeTags: ['system'] },
);
