// Steps adapted from ../prism tests/features/adopt-project.test.ts at e84c223: sync runs through the tool's
// public run. Its two check scenarios are packages/checks' (check-component-entries.feature).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { openProject, tokenValue } from '@swash/design';
import { expect, it } from 'vitest';
import { applyTool, syncTool } from '../../src';
import type { sync } from '../../src/sync/sync';
import { makeProject, projectAt, read, REPO, run, writeFiles } from '../support';

type SyncAnswer = Awaited<ReturnType<typeof sync>>;
const scan = (root: string, input: Record<string, unknown> = {}) =>
  run<SyncAnswer>(syncTool, input, root);

const feature = await loadFeature(path.join(REPO, 'specs/features/adopt-project.feature'));
describeFeature(feature, ({ Scenario, ScenarioOutline }) => {
  Scenario('scans-a-theme-and-discovers-components', ({ Given, When, Then, And }) => {
    let root = '';
    let answer: SyncAnswer;
    let fixture: Record<string, string>;
    Given(
      'a project with CSS variables, token JSON and two exported components, one documented',
      () => {
        fixture = {
          'design/components/button.md':
            '---\nid: button\ncode: src/button.tsx\nexport: Button\n---\n',
          'src/button.tsx': 'export function Button() { return null; }',
          'src/card.tsx': 'export const Card = () => null;',
          'site.css':
            ':root {\n --color-blue-500: #123456;\n --color-rose: oklch(0.6 0.1 30);\n --space-gap: 1rem;\n --space-small: 1em;\n --font-body: Arial, sans-serif;\n --color-primary: var(--color-blue-500);\n --color-gradient: linear-gradient(red, blue);\n}\n.dark { --color-blue-500: black; }\n@theme { --space-large: 2rem; }',
          'tokens.json': '{\n "weight": { "body": { "$type": "fontWeight", "$value": 400 } }\n}',
        };
        root = makeProject(fixture);
      },
    );
    When('sync creates a proposal', async () => {
      answer = await scan(root, { proposal: 'adopt' });
    });
    Then('observed tokens and the undocumented component are written to the proposal', async () => {
      expect(answer.tokens.map((x) => x.value)).toEqual([
        {
          colorSpace: 'srgb',
          components: [0.07058823529411765, 0.20392156862745098, 0.33725490196078434],
        },
        { colorSpace: 'oklch', components: [0.6, 0.1, 30] },
        { value: 1, unit: 'rem' },
        ['Arial', 'sans-serif'],
        '{color.blue.500}',
        { value: 2, unit: 'rem' },
        400,
      ]);
      expect(answer.skipped).toHaveLength(3);
      expect(answer.tokens.map((x) => [x.path, x.type, x.from])).toEqual([
        ['color.blue.500', 'color', 'site.css:2'],
        ['color.rose', 'color', 'site.css:3'],
        ['space.gap', 'dimension', 'site.css:4'],
        ['font.body', 'fontFamily', 'site.css:6'],
        ['color.primary', 'color', 'site.css:7'],
        ['space.large', 'dimension', 'site.css:11'],
        ['weight.body', 'fontWeight', 'tokens.json:2'],
      ]);
      const freshRoot = makeProject(fixture);
      const fresh = await openProject(freshRoot);
      const again = await scan(freshRoot, { proposal: 'adopt' });
      expect(again).toEqual(answer);
      const original = await openProject(root);
      for (const file of answer.written)
        expect(await fresh.read(file)).toBe(await original.read(file));
      expect(answer.components).toEqual([{ id: 'card', code: 'src/card.tsx', export: 'Card' }]);
      // The fixture's design folder has no settings file, so sync writes one.
      expect(answer.written).toEqual([
        'design/swash.json',
        'design/work/adopt/components/card.md',
        'design/work/adopt/tokens/color.json',
        'design/work/adopt/tokens/font.json',
        'design/work/adopt/tokens/space.json',
        'design/work/adopt/tokens/themes/dark/color.json',
        'design/work/adopt/tokens/weight.json',
      ]);
    });
    And('unsupported values are reported as skipped', () => {
      expect(answer.skipped).toContainEqual({
        from: 'site.css:5',
        text: '--space-small: 1em',
        reason: 'is in em; tokens take px or rem',
      });
      expect(answer.skipped).toContainEqual({
        from: 'site.css:8',
        text: '--color-gradient: linear-gradient(red, blue)',
        reason: 'uses linear-gradient(), which sync cannot turn into one value',
      });
    });
    And('the documented component is skipped', () => {
      expect(answer.skipped).toContainEqual({
        from: 'src/button.tsx:1',
        text: 'Button',
        reason: 'already has an entry',
      });
    });
  });
  Scenario('adopts-a-project-with-no-design-folder', ({ Given, When, Then, And }) => {
    let root = '';
    Given('a project with CSS variables and no design folder', () => {
      root = makeProject({ 'site.css': ':root { --color-brand: #123456; }' });
    });
    When('sync creates the proposal "adopt" and it is applied with a decision note', async () => {
      await scan(root, { proposal: 'adopt' });
      await run(
        applyTool(() => new Date(2026, 11, 12)),
        {
          proposal: 'adopt',
          note: {
            id: 'adopt-theme',
            decision: 'Adopt the existing theme.',
            reasonType: 'evidence',
            why: 'The app already uses it.',
          },
        },
        root,
      );
    });
    Then('"design/swash.json" holds "{}"', () => {
      expect(JSON.parse(read(root, 'design/swash.json'))).toEqual({});
    });
    And('"design/tokens/color.json" holds the observed colour', () => {
      expect(JSON.parse(read(root, 'design/tokens/color.json'))).toMatchObject({
        color: { brand: { $type: 'color' } },
      });
    });
  });

  Scenario('preserves-a-proposal-already-being-edited', ({ Given, When, Then }) => {
    let root = '',
      message = '';
    Given('a proposal folder already exists', () => {
      root = makeProject({
        'design/work/sync/note.md': 'keep',
        'site.css': ':root { --color-ink: black; }',
      });
    });
    When('sync is asked to use its id', async () => {
      try {
        await scan(root);
      } catch (error) {
        message = (error as Error).message;
      }
    });
    Then('sync reports that the folder exists and writes nothing', async () => {
      const files = await openProject(root);
      expect(message).toContain('design/work/sync already exists');
      expect(await files.list(['design/work/sync'])).toEqual([
        { file: 'design/work/sync/note.md' },
      ]);
      expect(await files.read('design/work/sync/note.md')).toBe('keep');
    });
  });
  ScenarioOutline('discovers-each-named-export-form', ({ Given, When, Then }, variables) => {
    let root = '';
    let answer: SyncAnswer;
    Given('a component source containing <source>', () => {
      root = makeProject({ 'src/card.tsx': String((variables as Record<string, unknown>).source) });
    });
    When('sync scans the source', async () => {
      answer = await scan(root);
    });
    Then('it proposes the export "Card"', () => {
      expect(answer.components).toEqual([{ id: 'card', code: 'src/card.tsx', export: 'Card' }]);
    });
  });
  Scenario('skips-an-unsupported-length-unit', ({ Given, When, Then }) => {
    let root = '';
    let answer: SyncAnswer;
    Given('a theme with an em length', () => {
      root = makeProject({ 'theme.css': ':root { --space-gap: 1em; }' });
    });
    When('sync scans that theme', async () => {
      answer = await scan(root);
    });
    Then('it skips the length naming its unit', () => {
      expect(answer.skipped).toEqual([
        {
          from: 'theme.css:1',
          text: '--space-gap: 1em',
          reason: 'is in em; tokens take px or rem',
        },
      ]);
    });
  });
  Scenario('gives-an-alias-its-observed-target-type', ({ Given, When, Then }) => {
    let root = '';
    let answer: SyncAnswer;
    Given('a theme with a colour and an alias to it', () => {
      root = makeProject({
        'theme.css': ':root { --color-link: var(--color-ink); --color-ink: black; }',
      });
    });
    When('sync scans that theme', async () => {
      answer = await scan(root);
    });
    Then('the alias has the colour type', () => {
      expect(answer.tokens[0]).toEqual({
        path: 'color.link',
        type: 'color',
        value: '{color.ink}',
        from: 'theme.css:1',
      });
    });
  });
  Scenario('keeps-a-token-files-descriptions-and-extensions', ({ Given, When, Then }) => {
    let root = '';
    let files: Awaited<ReturnType<typeof openProject>>;
    let answer: SyncAnswer;
    Given(
      'a token file with a group description and a token with a description and extensions',
      async () => {
        root = makeProject({
          'tokens.json': `{
 "color": {
  "$description": "group",
  "blue": {
   "$type": "color",
   "$description": "blue",
   "$extensions": { "other": true },
   "$value": { "colorSpace": "srgb", "components": [0, 0, 1] }
  }
 }
}`,
        });
        files = await openProject(root);
      },
    );
    When('sync copies it into a proposal', async () => {
      answer = await scan(root);
    });
    Then(
      'the copy keeps both descriptions and the extensions, and names the line of the value',
      async () => {
        expect(answer.tokens[0]?.from).toBe('tokens.json:8');
        const copy = JSON.parse(await files.read('design/work/sync/tokens/color.json')) as {
          color: {
            $description: string;
            blue: { $description: string; $extensions: Record<string, unknown> };
          };
        };
        expect(copy.color.$description).toBe('group');
        expect(copy.color.blue.$description).toBe('blue');
        expect(copy.color.blue.$extensions).toMatchObject({
          other: true,
          swash: { source: 'observed', from: 'tokens.json:8' },
        });
      },
    );
  });
  Scenario('skips-a-token-whose-path-extends-another', ({ Given, When, Then }) => {
    let root = '';
    let answer: SyncAnswer;
    Given('a theme declaring "--color-blue" and then "--color-blue-500"', () => {
      root = makeProject({ 'a.css': ':root { --color-blue: red; --color-blue-500: blue; }' });
    });
    When('sync scans that theme', async () => {
      answer = await scan(root);
    });
    Then('it keeps "color.blue" and skips the other, naming both paths', () => {
      expect(answer.tokens.map((x) => x.path)).toEqual(['color.blue']);
      expect(answer.skipped[0]?.reason).toContain('color.blue.500');
      expect(answer.skipped[0]?.reason).toContain('color.blue');
    });
  });
  Scenario('observes-a-font-weight', ({ Given, When, Then }) => {
    let root = '';
    let answer: SyncAnswer;
    Given('a theme declaring "--font-weight-body: 400"', () => {
      root = makeProject({ 'theme.css': ':root { --font-weight-body: 400; }' });
    });
    When('sync scans that theme', async () => {
      answer = await scan(root);
    });
    Then('it is observed as a font weight', () => {
      expect(answer.tokens[0]).toMatchObject({
        path: 'font.weight-body',
        type: 'fontWeight',
        value: 400,
      });
    });
  });

  const FIXTURES = path.join(import.meta.dirname, '../fixtures/shadcn');
  const css = (version: string) =>
    readFileSync(path.join(FIXTURES, `globals-${version}.css`), 'utf8');
  /** The variables one block of a stylesheet sets, as [name, value]. */
  const block = (text: string, selector: string): [string, string][] => {
    const body = text.slice(text.indexOf(`${selector} {`)).split('}')[0] ?? '';
    return [...body.matchAll(/^\s*--([\w-]+): (.+);/gm)].map((m) => [m[1] ?? '', m[2] ?? '']);
  };
  /** The token a shadcn variable becomes, which is where the shadcn map reads it from. */
  const shadcnPath = (name: string) => (name === 'radius' ? 'radius.base' : `color.${name}`);
  const byPath = (answer: SyncAnswer) => new Map(answer.tokens.map((t) => [t.path, t]));
  const NOTE = {
    id: 'adopt-theme',
    decision: 'Adopt the existing theme.',
    reasonType: 'evidence',
    why: 'The app already uses it.',
  };

  Scenario('brings-in-a-standard-shadcn-palette', ({ Given, When, Then, And }) => {
    const source = css('4.24.1');
    const light = block(source, ':root');
    const dark = block(source, '.dark');
    let root = '';
    let answer: SyncAnswer;
    Given(
      "a project with shadcn's standard globals.css, light and dark, including alpha colors and --radius",
      () => {
        expect(light).toHaveLength(32);
        expect(dark).toHaveLength(31);
        root = makeProject({ 'src/index.css': source });
      },
    );
    When('it is synced into the design folder', async () => {
      answer = await scan(root);
      await run(
        applyTool(() => new Date(2026, 11, 23)),
        { proposal: 'sync', note: NOTE },
        root,
      );
    });
    Then('every variable comes in as a token with its value, and none is skipped', () => {
      expect(answer.skipped).toEqual([]);
      const tokens = byPath(answer);
      // The palette and radius, the two fonts and the seven radius steps; `--color-*` only names the palette again.
      expect(tokens.size).toBe(32 + 2 + 7);
      expect(tokens.get('radius.base')?.value).toEqual({ value: 0.625, unit: 'rem' });
      expect(tokens.get('radius.lg')?.value).toBe('{radius.base}');
      expect(tokens.get('font.heading')?.value).toBe('{font.sans}');
      // calc() has no token form, so the result says what each one came to.
      expect(answer.computed).toContainEqual({
        from: `src/index.css:${source.split('\n').findIndex((l) => l.includes('--radius-sm:')) + 1}`,
        path: 'radius.sm',
        text: '--radius-sm: calc(var(--radius) * 0.6)',
        value: '0.375rem',
      });
      expect(answer.computed).toHaveLength(6);
    });
    And(
      'projecting it gives every shadcn variable and Tailwind utility back with that value',
      async () => {
        writeFiles(root, {
          'design/swash.json': JSON.stringify({ orgPrefix: 'acme', maps: ['tailwind', 'shadcn'] }),
        });
        await projectAt(root);
        const map = read(root, 'design/css/shadcn.css');
        expect(map).not.toContain('No token for');
        const values = {
          light: `${read(root, 'design/css/color.css')}${read(root, 'design/css/radius.css')}`,
          dark: read(root, 'design/css/theme-dark.css'),
        };
        const variable = (name: string) => `--acme-${shadcnPath(name).replace('.', '-')}`;
        // `/ 10%` is written back as `/ 0.1`, the same alpha.
        const written = (value: string) =>
          value.replace(/(\d+)%\)$/, (_, n: string) => `${Number(n) / 100})`);
        for (const [name, value] of light) {
          expect(map).toContain(`  --${name}: var(${variable(name)});`);
          expect(values.light).toContain(`    ${variable(name)}: ${written(value)};`);
        }
        for (const [name, value] of dark)
          expect(values.dark).toContain(`    ${variable(name)}: ${written(value)};`);
        const { compile } = await import('tailwindcss');
        const tailwind = await compile(
          `${read(root, 'design/css/tailwind.css')}\n@tailwind utilities;`,
        );
        const names = light.map(([name]) => name).filter((name) => name !== 'radius');
        const built = tailwind.build([...names.map((n) => `bg-${n}`), 'rounded-sm', 'rounded-4xl']);
        for (const name of names)
          expect(built).toContain(`background-color: var(--color-${name});`);
        expect(built).toContain('border-radius: var(--radius-4xl);');
        expect(built).toContain('--radius-sm: var(--acme-radius-sm);');
      },
    );
  });

  Scenario('brings-in-one-word-variables-by-their-value', ({ Given, When, Then }) => {
    let root = '';
    let answer: SyncAnswer;
    Given('a stylesheet with --brand: #e8590c, --ink, --surface and --radius: 6px', () => {
      root = makeProject({
        'site.css':
          ':root { --brand: #e8590c; --ink: #1c1917; --surface: var(--paper); --paper: #fffdf8; --radius: 6px; --gutter: 24px; }',
      });
    });
    When('it is synced into the design folder', async () => {
      answer = await scan(root);
    });
    Then(
      'each comes in as a token in the group its value belongs to (colour, dimension), and none is skipped',
      () => {
        expect(answer.skipped).toEqual([]);
        expect(answer.tokens.map((t) => [t.path, t.type])).toEqual([
          ['color.brand', 'color'],
          ['color.ink', 'color'],
          ['color.surface', 'color'],
          ['color.paper', 'color'],
          ['radius.base', 'dimension'],
          ['dimension.gutter', 'dimension'],
        ]);
        expect(answer.tokens[2]?.value).toBe('{color.paper}');
        expect(tokenValue('color', answer.tokens[0]?.value, {})).toBe('#e8590c');
      },
    );
  });

  Scenario('reads-shadcn-hsl-triplets-as-colors', ({ Given, When, Then }) => {
    const source = css('2.1.8');
    let answer: SyncAnswer;
    let root = '';
    Given('an older shadcn globals.css whose colors are written as --primary: 24 95% 50%', () => {
      root = makeProject({
        'globals.css': source.replace('--primary: 240 5.9% 10%', '--primary: 24 95% 50%'),
      });
    });
    When('it is synced into the design folder', async () => {
      answer = await scan(root);
    });
    Then('each triplet comes in as the color it stands for', () => {
      expect(answer.skipped).toEqual([]);
      const tokens = byPath(answer);
      expect(tokens.get('color.primary')?.value).toEqual({
        colorSpace: 'hsl',
        components: [24, 95, 50],
      });
      const light = block(source, ':root');
      expect(tokens.size).toBe(light.length);
      const dark = JSON.parse(read(root, 'design/work/sync/tokens/themes/dark/color.json')) as {
        color: Record<string, { $value: unknown }>;
      };
      const shown = (value: unknown) => tokenValue('color', value, {})?.replaceAll('%', '');
      for (const [name, value] of light)
        if (!['radius', 'primary'].includes(name))
          expect(shown(tokens.get(`color.${name}`)?.value)).toBe(
            `hsl(${value.replaceAll('%', '')})`,
          );
      for (const [name, value] of block(source, '.dark'))
        expect(shown(dark.color[name]?.$value)).toBe(`hsl(${value.replaceAll('%', '')})`);
    });
  });

  Scenario('says-which-variables-it-could-not-read-and-why', ({ Given, When, Then }) => {
    let root = '';
    let answer: SyncAnswer;
    // Each value with a word its reason must use, so one reason for all of them can't pass.
    const unread: [string, string, string][] = [
      ['--hero', 'linear-gradient(red, blue)', 'linear-gradient()'],
      ['--tint', 'color-mix(in oklab, red 10%, white)', 'color-mix()'],
      ['--gap', '1em', 'is in em'],
      ['--width', '80%', 'is in %'],
      ['--speed', '200ms', 'is a time in ms'],
      ['--fluid', 'calc(100vw - 2rem)', 'vw'],
      ['--half', 'calc(var(--nowhere) / 2)', '--nowhere was not observed'],
      ['--color-sky', 'var(--color-sky-500)', '--color-sky-500 was not observed'],
      ['--font-sans', 'var(--font-sans)', 'set outside the scanned'],
      ['--radius-*', 'initial', 'clears'],
      ['--fade', 'fade', 'is not a color'],
      ['--radius-full', 'calc(infinity * 1px)', 'uses infinity in calc()'],
      ['--least', 'calc(min(1rem, 2vw) * 2)', 'uses min() in calc()'],
      ['--sans', 'var(--font-body)', 'one-word name'],
      ['--wide', 'color(rec2020 0.5 0.2 0.1)', 'rec2020'],
    ];
    Given('a stylesheet with a variable whose value is not a color, length or number', () => {
      root = makeProject({
        'site.css': `@theme {\n${unread.map(([name, value]) => `${name}: ${value};`).join('\n')}\n--ink: #111;\n--columns: 12;\n--leading-body: 1.5;\n--font-body: Inter, serif;\n}`,
      });
    });
    When('it is synced', async () => {
      answer = await scan(root);
    });
    Then('the result lists it with the real reason, and the rest come in', () => {
      expect(answer.skipped.map((s) => s.text)).toEqual(
        unread.map(([name, value]) => `${name}: ${value}`),
      );
      for (const [i, [name, , word]] of unread.entries())
        expect(answer.skipped[i]?.reason, name).toContain(word);
      expect(answer.tokens.map((t) => [t.path, t.type])).toEqual([
        ['color.ink', 'color'],
        ['number.columns', 'number'],
        ['leading.body', 'number'],
        ['font.body', 'fontFamily'],
      ]);
    });
  });

  // What real stylesheets hold beyond the scenarios: names the theme maps, Tailwind's text companions, mixed units.
  it('reads the names a Tailwind theme gives a project of its own', async () => {
    const answer = await scan(
      makeProject({
        'app.css': `@theme inline {
  --color-code-highlight: var(--code-highlight);
  --color-chart-1: hsl(var(--chart-1));
  --text-xs: 0.75rem;
  --text-xs--line-height: calc(1 / 0.75);
  --radius-md: calc(var(--radius) - 2px);
}
:root { --code-highlight: #eee; --chart-1: 12 76% 61% / 0.5; --radius: 0.5rem; }`,
      }),
    );
    expect(answer.skipped).toEqual([]);
    expect(answer.tokens.map((t) => [t.path, t.value])).toEqual([
      ['text.xs.size', { value: 0.75, unit: 'rem' }],
      ['text.xs.leading', 1.33333333333],
      ['radius.md', { value: 0.375, unit: 'rem' }],
      ['color.code-highlight', expect.objectContaining({ colorSpace: 'srgb' })],
      ['color.chart-1', { colorSpace: 'hsl', components: [12, 76, 61], alpha: 0.5 }],
      ['radius.base', { value: 0.5, unit: 'rem' }],
    ]);
    expect(answer.computed?.find((c) => c.path === 'radius.md')?.value).toBe(
      '0.375rem, taking 1rem as 16px',
    );
  });

  it('reads --radius: 0 as a length, so the radius map keeps working', async () => {
    const answer = await scan(makeProject({ 'app.css': ':root { --radius: 0; }' }));
    expect(answer.tokens[0]).toMatchObject({
      path: 'radius.base',
      value: { value: 0, unit: 'px' },
    });
  });

  it('keeps a brand scale beside a color of the same name', async () => {
    const root = makeProject({
      'app.css':
        ':root { --primary: #111111; } @theme { --color-primary-500: #222222; --color-primary-600: #333333; }',
    });
    const answer = await scan(root);
    expect(answer.skipped).toEqual([]);
    expect(answer.tokens.map((t) => t.path)).toEqual([
      'color.primary',
      'color.primary-500',
      'color.primary-600',
    ]);
  });

  it('reads the last value of a block with no semicolon', async () => {
    const answer = await scan(makeProject({ 'app.css': ':root { --color-ink: #000 }' }));
    expect(answer.skipped).toEqual([]);
    expect(answer.tokens[0]?.path).toBe('color.ink');
  });

  // Each variable adds the one before it to itself, so without a cache each doubles the work.
  it('works out a long chain of calc() once each', async () => {
    const chain = Array.from(
      { length: 60 },
      (_, i) => `--s-${i + 1}: calc(var(--s-${i}) + var(--s-${i}) - var(--s-${i}));`,
    );
    const answer = await scan(
      makeProject({ 'app.css': `:root { --s-0: 4px; ${chain.join(' ')} }` }),
    );
    expect(answer.tokens.at(-1)?.value).toEqual({ value: 4, unit: 'px' });
  });
});
