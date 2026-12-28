import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect, test } from 'vitest';

const REPO = path.resolve(import.meta.dirname, '../../..');
const feature = await loadFeature(path.join(REPO, 'specs/features/build-a-page.feature'));

// The output of one real design-build run (2026-12-12): the brief "a vaporwave home
// page for a small neobank", run in a copy of examples/sample-app. Only the files the run wrote or changed.
const RUN = path.join(REPO, 'plugin/test/fixtures/design-build/vaporwave-neobank');
// The project as it was before the run: what the theme must keep, and the library's own components.
const SAMPLE = path.join(REPO, 'examples/sample-app');
const CORPUS = path.join(REPO, 'packages/knowledge/corpus');
const CORPUS_FOLDER: Record<string, string> = {
  medium: 'media',
  aesthetic: 'aesthetics',
  sector: 'sectors',
  ux: 'ux',
};

const themePath = (project: string) =>
  JSON.parse(readFileSync(path.join(project, 'components.json'), 'utf8')).tailwind.css as string;

/** The custom properties declared in the first block that opens with `selector {`, by name. */
function block(css: string, selector: string): Map<string, string> {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) return new Map();
  const body = css.slice(start, css.indexOf('\n}', start));
  return new Map([...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}

/** Every custom property declared in the `@theme` blocks (`@theme` and `@theme inline`). */
function themeTokens(css: string): Set<string> {
  const names = new Set<string>();
  for (const m of css.matchAll(/@theme[^{]*\{/g)) {
    const body = css.slice(m.index, css.indexOf('\n}', m.index));
    for (const d of body.matchAll(/^\s*(--[\w-]+):/gm)) names.add(d[1]);
  }
  return names;
}

const importsOf = (source: string) =>
  [...source.matchAll(/from '(@\/components\/[^']+)'/g)].map((m) => m[1]);

describeFeature(
  feature,
  ({ Scenario }) => {
    Scenario('builds-a-page-in-the-users-stack', ({ Given, When, Then, And }) => {
      let theme = '';
      let page = '';
      let header = '';
      Given(
        'the committed output of one skill run in a React project with Tailwind and shadcn, for a brief naming an aesthetic and a sector',
        () => {
          expect(existsSync(path.join(RUN, 'components.json'))).toBe(true);
        },
      );
      When('the output is checked', () => {
        theme = readFileSync(path.join(RUN, themePath(RUN)), 'utf8');
        const pagesDir = path.join(RUN, 'src/pages');
        const pages = existsSync(pagesDir) ? readdirSync(pagesDir) : [];
        // One route: the skill builds one page.
        expect(pages).toHaveLength(1);
        page = readFileSync(path.join(pagesDir, pages[0]), 'utf8');
        // The comment at the top of the page file, before any import.
        header = page.startsWith('/*') ? page.slice(0, page.indexOf('*/')) : '';
      });
      Then(
        "the theme holds the aesthetic's tokens and a stated colour reason, and the protected zones use the library's components",
        () => {
          expect(theme).toMatch(/Colour reason: \S/);
          const aesthetic = header.match(/aesthetic `([a-z0-9-]+)`/)?.[1];
          expect(aesthetic).toBeDefined();
          expect(theme).toContain(aesthetic);

          // shadcn's variables are rewritten in place: none dropped, and the ones every component paints with
          // carry the aesthetic instead of the stock values.
          const stock = readFileSync(path.join(SAMPLE, themePath(SAMPLE)), 'utf8');
          const before = block(stock, ':root');
          const after = block(theme, ':root');
          expect([...before.keys()].filter((name) => !after.has(name))).toEqual([]);
          for (const name of ['--background', '--foreground', '--primary', '--card']) {
            expect(after.get(name), name).not.toBe(before.get(name));
          }
          // The aesthetic's own tokens (a display face, a signature colour) join the Tailwind theme.
          const stockTokens = themeTokens(stock);
          expect([...themeTokens(theme)].filter((name) => !stockTokens.has(name))).not.toEqual([]);

          // Protected zones: rows, the form and its actions from the library's own components.
          const imports = importsOf(page);
          const ui = imports.filter((i) => i.startsWith('@/components/ui/'));
          for (const name of ['table', 'input', 'button'])
            expect(ui).toContain(`@/components/ui/${name}`);
          for (const i of ui) {
            expect(existsSync(path.join(SAMPLE, 'src', `${i.slice(2)}.tsx`)), i).toBe(true);
          }
          // Expressive zones: a few signature components beside the library, never inside it.
          const signature = imports.filter((i) => !i.startsWith('@/components/ui/'));
          expect(signature.length).toBeGreaterThanOrEqual(2);
          expect(signature.length).toBeLessThanOrEqual(4);
          for (const i of signature) {
            expect(existsSync(path.join(RUN, 'src', `${i.slice(2)}.tsx`)), i).toBe(true);
          }
        },
      );
      And('the page names the knowledge entries it used', () => {
        const named = [...header.matchAll(/\b(medium|aesthetic|sector|ux) `([a-z0-9-]+)`/g)];
        for (const kind of ['medium', 'aesthetic', 'sector']) {
          expect(
            named.map((m) => m[1]),
            kind,
          ).toContain(kind);
        }
        // Each is a real entry in the library, not a made-up id.
        for (const [, kind, id] of named) {
          expect(
            existsSync(path.join(CORPUS, CORPUS_FOLDER[kind], `${id}.md`)),
            `${kind} ${id}`,
          ).toBe(true);
        }
      });
    });
  },
  { excludeTags: ['acceptance'] },
);

test('design-build stops to ask before it changes a theme the project already has', () => {
  const skill = readFileSync(path.join(REPO, 'plugin/skills/design-build/SKILL.md'), 'utf8');
  const start = skill.indexOf('### When the project already has a theme');
  const stop = skill.slice(start, skill.indexOf('\n#', start + 1)).replace(/\s+/g, ' ');
  expect(start, 'the skill has the stop').toBeGreaterThan(-1);
  // Asked before any value is written, so it comes ahead of the advice on writing them.
  expect(start).toBeLessThan(skill.indexOf('### Where the values go'));
  expect(stop).toMatch(/before writing any theme value/);
  for (const choice of ['Only this page', 'A theme the app can switch to', "The site's theme"])
    expect(stop).toContain(`**${choice}`);
});
