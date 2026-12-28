import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { afterAll, expect } from 'vitest';
import { checkTool, type Verdict } from '@swash/checks';
import { knowledgeTools, shippedCorpus } from '@swash/knowledge';
import { boardTool } from '@swash/surfaces';

const REPO = path.resolve(import.meta.dirname, '../../..');
const feature = await loadFeature(path.join(REPO, 'specs/features/design-a-logo.feature'));
const [search, get] = knowledgeTools(shippedCorpus());

const made: string[] = [];
afterAll(() => {
  for (const folder of made.splice(0)) rmSync(folder, { recursive: true, force: true });
});

/** A copy of a sample project with a kit, brand notes and a logo. */
function brandProject(): string {
  const root = mkdtempSync(path.join(os.tmpdir(), 'swash-logo-'));
  made.push(root);
  cpSync(path.join(REPO, 'packages/surfaces/test/fixtures/seedkeep'), root, { recursive: true });
  return root;
}

const svg = (body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 10">${body}</svg>`;

describeFeature(feature, ({ Scenario }) => {
  Scenario('finds-how-to-design-a-logo', ({ Given, When, Then }) => {
    let found: (string | undefined)[] = [];
    Given('a request for a logo for a repair shop', () => {});
    When('Claude looks up its medium', () => {
      found = ['a logo for a repair shop', 'a wordmark and brand mark for a new business'].map(
        (query) =>
          (search!.run(search!.input.parse({ query, kind: 'medium', limit: 3 })) as any).results[0]
            ?.id,
      );
    });
    Then('it gets the logo entry, with a success to judge by', () => {
      expect(found).toEqual(['logo', 'logo']);
      const entry = get!.run(get!.input.parse({ id: 'logo' })) as any;
      expect(entry.body).toContain('**Success:**');
    });
  });

  Scenario('shows-the-chosen-logo-in-the-brand-guidelines', ({ Given, When, Then }) => {
    let root = '';
    // Each version and the grounds its file is shown on: the sample kit bars the mark from `primary`.
    const VERSIONS = [
      { name: 'Full', file: 'logo.svg' },
      { name: 'Symbol', file: 'logo-symbol.svg' },
      { name: 'One color', file: 'logo-one-color.svg', on: ['primary', 'structure'] },
      { name: 'On dark', file: 'logo-on-dark.svg', on: ['ink'] },
    ];
    Given('a chosen logo saved with its full, symbol, one-color and on-dark versions', () => {
      root = brandProject();
      for (const { file } of VERSIONS)
        writeFileSync(path.join(root, 'design/brand', file), svg('<path d="M0 0h10v10z"/>'));
      const notes = path.join(root, 'design/brand/guidelines.md');
      const versions = VERSIONS.map(
        (v) =>
          `    - { name: ${v.name}, file: ${v.file}, use: Where it fits${v.on ? `, on: [${v.on.join(', ')}]` : ''} }`,
      ).join('\n');
      writeFileSync(
        notes,
        readFileSync(notes, 'utf8').replace(
          /^logo:\r?\n[\s\S]*?(?=^[a-z]+:)/m,
          `logo:\n  versions:\n${versions}\n  allowedOn: [structure]\n  notOn: [primary, ink]\n`,
        ),
      );
    });
    When('the board is made', async () => {
      await boardTool.run({}, root);
    });
    Then('the guidelines show each version on a ground it is allowed on', () => {
      const page = readFileSync(path.join(root, 'design/board/kit.html'), 'utf8');
      const shown = Object.fromEntries(
        [
          ...page.matchAll(
            /<img src="\.\.\/brand\/([^"]+)"[^>]*? style="background:var\(([^)]+)\)"/g,
          ),
        ].map((m) => [m[1], m[2]]),
      );
      expect(Object.keys(shown)).toEqual(VERSIONS.map((v) => v.file));
      // With no `on`, a version takes the logo's allowed ground. A version's own `on` stands even where the
      // logo as a whole is barred: the on-dark one goes on ink, which the full-color mark must not.
      expect(shown['logo.svg']).toBe(shown['logo-symbol.svg']);
      expect(shown['logo.svg']).toContain('structure');
      expect(shown['logo-one-color.svg']).toContain('primary');
      expect(shown['logo-on-dark.svg']).toContain('ink');
    });
  });

  Scenario('refuses-a-logo-whose-letters-need-a-font', ({ Given, When, Then }) => {
    let root = '';
    let verdict: Verdict;
    Given('a logo file with live text in it', () => {
      root = brandProject();
      writeFileSync(
        path.join(root, 'design/brand/logo.svg'),
        svg('<text x="1" y="8" font-family="Georgia">Seed<tspan>keep</tspan></text>'),
      );
      // A version the notes name is a logo file whatever it is called.
      writeFileSync(
        path.join(root, 'design/brand/mark.svg'),
        svg('<!-- <text>old</text> --><text>SK &amp; co</text>'),
      );
      // A picture is not a logo, and may say what it likes.
      writeFileSync(path.join(root, 'design/brand/shelf.svg'), svg('<text>A to Z</text>'));
      const notes = path.join(root, 'design/brand/guidelines.md');
      writeFileSync(
        notes,
        readFileSync(notes, 'utf8').replace(
          /^  versions:\r?\n/m,
          '  versions:\n    - { name: Mark, file: mark.svg, use: Small places }\n',
        ),
      );
    });
    When('the design is checked', async () => {
      verdict = (await checkTool().run({ detail: 'all' }, root)) as Verdict;
    });
    Then('the file and the text are reported, with what to do instead', () => {
      const live = verdict.findings.filter((f) => f.ruleId === 'logo-letters-are-shapes');
      expect(live.map((f) => ('file' in f.location ? f.location.file : ''))).toEqual([
        'design/brand/logo.svg',
        'design/brand/mark.svg',
      ]);
      expect(live.map((f) => f.observed)).toEqual(['Seedkeep', 'SK & co']);
      expect(live[0]?.message).toContain('outline.mjs');
    });
  });
});
