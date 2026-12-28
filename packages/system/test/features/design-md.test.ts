// Steps for specs/features/design-md.feature: the project tool runs through its public run, and the DESIGN.md it
// writes is read as another tool reads it (its front matter and its sections), then checked by Google's own linter.
import { cpSync, existsSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { lint, type LintReport } from '@google/design.md/linter';
import { expect, it } from 'vitest';
import { parse } from 'yaml';
import { makeProject, projectAt, read as readFile, REPO, type ProjectResult } from '../support';

const feature = await loadFeature(path.join(REPO, 'specs/features/design-md.feature'));
const SEEDKEEP = path.join(REPO, 'packages/surfaces/test/fixtures/seedkeep');

/** Google's section order, as its spec lists them. */
const SECTION_ORDER = [
  'Overview',
  'Colors',
  'Typography',
  'Layout',
  'Elevation & Depth',
  'Shapes',
  'Motion & Micro-interaction',
  'Voice & Content Strategy',
  'Components',
  "Do's and Don'ts",
];

const srgb = (hex: string) => ({ colorSpace: 'srgb', components: [0.75, 0.19, 0.11], hex });
const dimension = (value: number, unit = 'rem') => ({
  $type: 'dimension',
  $value: { value, unit },
});

/** The file's text, or empty when it was not written, so a missing file fails on an assertion. */
const read = (root: string, file: string): string =>
  existsSync(path.join(root, file)) ? readFile(root, file) : '';

/** The front matter of a DESIGN.md as another tool reads it. */
function frontMatter(text: string): Record<string, unknown> {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(text);
  return (match ? parse(match[1] ?? '') : {}) as Record<string, unknown>;
}

/** The text of each `##` section, by heading, in the order it appears. */
function sectionsOf(text: string): [string, string][] {
  const body = text.replace(/^---\n[\s\S]*?\n---\n/, '');
  return body
    .split(/^## /m)
    .slice(1)
    .map((part) => {
      const [heading = '', ...rest] = part.split('\n');
      return [heading.trim(), rest.join('\n')];
    });
}

const entry = (id: string, use: string, avoid: string): Record<string, string> => ({
  [`design/components/${id}.md`]: `---\nid: ${id}\nvariants: [primary]\nstates: [default, hover]\n---\n\nThe ${id}.\n\n## Use it for\n\n${use}\n\n## Do not use it for\n\n${avoid}\n`,
});

describeFeature(
  feature,
  ({ Scenario }) => {
    Scenario('writes-a-design-md-that-points-to-the-system', ({ Given, When, Then, And }) => {
      let root = '';
      Given('an accepted system with tokens, two component entries and brand notes', () => {
        root = makeProject({
          'design/swash.json': '{}',
          'design/brand/brief.md':
            '---\nid: brief\nname: Seedkeep\nregisters: [warm]\nmedia: [web]\naudience: Growers.\njob: Find seeds.\n---\n\n# Seedkeep\n',
          'design/brand/guidelines.md':
            '---\nid: guidelines\nvoice:\n  intro: Like a helpful neighbour.\n  lines:\n    - say: Find seeds at your library\n      not: Discover your growing journey\n      why: Says what you can do.\n---\n',
          'design/tokens/color.json': JSON.stringify({
            color: {
              $type: 'color',
              primary: {
                $value: srgb('#c0301c'),
                $description: 'The one action on a screen.',
              },
              'on-primary': { $value: srgb('#ffffff') },
            },
          }),
          'design/tokens/font.json': JSON.stringify({
            font: {
              sans: {
                $type: 'fontFamily',
                $value: ['Public Sans', 'Arial', 'sans-serif'],
                $description: 'Everything people read.',
              },
            },
          }),
          'design/tokens/radius.json': JSON.stringify({ radius: { control: dimension(0.25) } }),
          'design/tokens/space.json': JSON.stringify({ space: { '1': dimension(0.25) } }),
          ...entry('button', 'The one main action.', 'Going to another page.'),
          ...entry('seed-card', 'A seed in a list.', 'A page of its own.'),
        });
      });
      When('the project tool runs', async () => {
        await projectAt(root);
      });
      Then(
        "DESIGN.md at the repo root holds the tokens in Google's schema and its sections in Google's order",
        () => {
          const text = read(root, 'DESIGN.md');
          const front = frontMatter(text);
          expect(front).toMatchObject({
            version: 'alpha',
            name: 'Seedkeep',
            colors: { primary: '#c0301c', 'on-primary': '#ffffff' },
            rounded: { control: '0.25rem' },
            spacing: { '1': '0.25rem' },
          });
          expect(front.typography).toMatchObject({
            'font-sans': { fontFamily: 'Public Sans, Arial, sans-serif' },
          });
          expect(sectionsOf(text).map(([heading]) => heading)).toEqual(
            SECTION_ORDER.filter((heading) =>
              [
                'Overview',
                'Colors',
                'Typography',
                'Layout',
                'Shapes',
                'Voice & Content Strategy',
                'Components',
                "Do's and Don'ts",
              ].includes(heading),
            ),
          );
        },
      );
      And('its Components section links to each component entry and to the component map', () => {
        const components = sectionsOf(read(root, 'DESIGN.md')).find(
          ([heading]) => heading === 'Components',
        )?.[1];
        expect(components).toContain('`@design/components/button.md`');
        expect(components).toContain('`@design/components/seed-card.md`');
        expect(components).toContain('`@design/maps/components.yaml`');
      });
    });

    Scenario('passes-googles-design-md-linter', ({ Given, When, Then }) => {
      let root = '';
      let report: LintReport | undefined;
      Given('a DESIGN.md the project tool wrote for the seedkeep fixture', async () => {
        root = makeProject();
        cpSync(path.join(SEEDKEEP, 'design'), path.join(root, 'design'), { recursive: true });
        await projectAt(root);
        expect(existsSync(path.join(root, 'DESIGN.md'))).toBe(true);
      });
      When("Google's DESIGN.md linter checks it", () => {
        // The references are resolved from the folder that holds DESIGN.md, as Google's spec says.
        report = lint(read(root, 'DESIGN.md'), { baseDir: root });
      });
      Then('it reports no error and no warning', () => {
        const worse = report?.findings.filter((f) => f.severity !== 'info');
        expect(worse).toEqual([]);
        expect(report?.summary).toMatchObject({ errors: 0, warnings: 0 });
      });
    });

    Scenario('leaves-a-hand-written-design-md-alone', ({ Given, When, Then }) => {
      let root = '';
      let result: ProjectResult;
      const mine = '# My design\n\nPrimary is teal. Written by hand.\n';
      Given('a repo whose own DESIGN.md has no generated header', () => {
        root = makeProject({
          'design/swash.json': '{}',
          'design/tokens/color.json': JSON.stringify({
            color: { $type: 'color', primary: { $value: srgb('#c0301c') } },
          }),
          'DESIGN.md': mine,
        });
      });
      When('the project tool runs', async () => {
        result = await projectAt(root);
      });
      Then(
        'DESIGN.md is unchanged, the other files are written, and the result says how to bring it into the system',
        () => {
          expect(read(root, 'DESIGN.md')).toBe(mine);
          expect(existsSync(path.join(root, 'design/css/color.css'))).toBe(true);
          expect(result.written).not.toContain('DESIGN.md');
          expect(JSON.stringify(result.kept)).toContain('DESIGN.md');
          expect(JSON.stringify(result.kept)).toContain('move it aside');
        },
      );
    });
  },
  // @acceptance needs a plugin run, which is paid: it is run by hand.
  { excludeTags: ['acceptance'] },
);

// Beyond the scenarios (a size pin): ADR 0017 aims under about 8 KB, because a long file goes unread.
// The fixture is a full small system.
it('keeps the seedkeep DESIGN.md short enough to be read to the end', async () => {
  const root = makeProject();
  cpSync(path.join(SEEDKEEP, 'design'), path.join(root, 'design'), { recursive: true });
  await projectAt(root);
  expect(statSync(path.join(root, 'DESIGN.md')).size).toBeLessThan(8 * 1024);
});

// Beyond the scenarios: the parts the seedkeep fixture does not have (a theme, an alias, a colour that is not sRGB,
// motion, and no brand notes) still give a file Google's linter accepts, with the theme as a group named after it.
it('writes a theme as a group, follows aliases and passes the linter without brand notes', async () => {
  const oklch = (l: number) => ({ colorSpace: 'oklch', components: [l, 0.1, 200] });
  const root = makeProject({
    'design/swash.json': '{}',
    'design/tokens/color.json': JSON.stringify({
      color: {
        $type: 'color',
        primary: { $value: oklch(0.5) },
        ground: { $value: oklch(0.95) },
        surface: { $value: '{color.ground}' },
      },
    }),
    'design/tokens/themes/dark/color.json': JSON.stringify({
      color: { $type: 'color', ground: { $value: oklch(0.2) } },
    }),
    'design/tokens/motion.json': JSON.stringify({
      duration: { quick: { $type: 'duration', $value: { value: 0.1, unit: 's' } } },
      ease: { quick: { $type: 'cubicBezier', $value: [0.2, 0, 0, 1] } },
    }),
  });
  await projectAt(root);
  const text = read(root, 'DESIGN.md');
  const front = frontMatter(text);
  expect(front.colors).toMatchObject({
    surface: 'oklch(0.95 0.1 200)',
    dark: { ground: 'oklch(0.2 0.1 200)', surface: 'oklch(0.2 0.1 200)' },
  });
  expect(front.motion).toEqual({
    quick: { duration: '100ms', timingFunction: 'cubic-bezier(0.2, 0, 0, 1)' },
  });
  const report = lint(text, { baseDir: root });
  expect(report.findings.filter((f) => f.severity !== 'info')).toEqual([]);
});

// Beyond the scenarios (a trust-boundary pin, F14): DESIGN.md is the one generated file outside design/, so a link
// at its path that leads out of the project is refused like a link out of design/css, and the target is not written.
it('refuses to write DESIGN.md through a link that leads out of the project', async () => {
  const outside = makeProject({ 'target.md': 'not mine\n' });
  const root = makeProject({
    'design/swash.json': '{}',
    'design/tokens/color.json': JSON.stringify({
      color: { $type: 'color', primary: { $value: srgb('#c0301c') } },
    }),
  });
  symlinkSync(outside, path.join(root, 'DESIGN.md'), 'junction');
  const failed = await projectAt(root).then(
    () => undefined,
    (error: unknown) => error,
  );
  expect(String(failed)).toContain('links outside the project');
  expect(read(outside, 'target.md')).toBe('not mine\n');
  expect(existsSync(path.join(outside, 'index.css'))).toBe(false);
});

// Beyond the scenarios (review finding): a generated DESIGN.md whose line endings were converted is still ours, so
// it is refreshed, not kept as the person's own.
it('refreshes a generated DESIGN.md whose line endings became CRLF', async () => {
  const root = makeProject({
    'design/swash.json': '{}',
    'design/tokens/color.json': JSON.stringify({
      color: { $type: 'color', primary: { $value: srgb('#c0301c') } },
    }),
  });
  await projectAt(root);
  writeFileSync(path.join(root, 'DESIGN.md'), read(root, 'DESIGN.md').replaceAll('\n', '\r\n'));
  const result = await projectAt(root);
  expect(result.kept).toEqual([]);
  expect(result.written).toContain('DESIGN.md');
  expect(read(root, 'DESIGN.md')).not.toContain('\r');
});

// Beyond the scenarios (the owner's trim, 2026-12-15): Colors, Components and Do's and Don'ts summarise and link to
// the maps, the entries and the reasons; they do not repeat each line the maps already hold.
it('summarises colours, components and rules and links instead of repeating them', async () => {
  const root = makeProject();
  cpSync(path.join(SEEDKEEP, 'design'), path.join(root, 'design'), { recursive: true });
  await projectAt(root);
  const sections = Object.fromEntries(sectionsOf(read(root, 'DESIGN.md')));
  expect(sections.Colors).toContain('`@design/maps/tokens.yaml`');
  expect(sections.Colors).not.toContain('The one action on a screen');
  expect(sections.Components).toContain('`@design/components/button.md`');
  expect(sections.Components).toContain('`@design/maps/components.yaml`');
  expect(sections.Components).not.toContain('The one main action on a screen');
  expect(sections["Do's and Don'ts"]).toContain('`@design/maps/components.yaml`');
  expect(sections["Do's and Don'ts"]).not.toContain('Going to another page');
});

// A large system stays under the cap, with the linter at no error and no warning: the sections that grew one line
// per colour, per component and per reason now grow only by a link each.
it('keeps a system with many tokens, components and reasons under the cap', async () => {
  const many = (n: number, make: (i: number) => [string, unknown]) =>
    Object.fromEntries(Array.from({ length: n }, (_, i) => make(i)));
  const root = makeProject({
    'design/swash.json': '{}',
    'design/brand/brief.md':
      '---\nid: brief\nname: Big kit\nregisters: [warm]\nmedia: [web]\naudience: Many.\njob: Do many things.\n---\n',
    'design/tokens/color.json': JSON.stringify({
      color: {
        $type: 'color',
        primary: { $value: srgb('#c0301c'), $description: 'The one action on a screen.' },
        ...many(60, (i) => [
          `shade-${i}`,
          { $value: srgb('#112233'), $description: `Shade ${i}, used for one particular job.` },
        ]),
      },
    }),
    'design/reasons.md': `---\nid: reasons\ndefaults:\n${Array.from(
      { length: 15 },
      (_, i) =>
        `  - rule: card-row-three\n    source: brand\n    reason: Reason number ${i} for a default.\n`,
    ).join('')}---\n`,
    ...Object.assign(
      {},
      ...Array.from({ length: 40 }, (_, i) => entry(`part-${i}`, `Job ${i}.`, `Not job ${i}.`)),
    ),
  });
  await projectAt(root);
  const text = read(root, 'DESIGN.md');
  expect(Buffer.byteLength(text)).toBeLessThan(8 * 1024);
  const report = lint(text, { baseDir: root });
  expect(report.findings.filter((f) => f.severity !== 'info')).toEqual([]);
});
