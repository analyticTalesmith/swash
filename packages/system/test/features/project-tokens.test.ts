// Steps adapted from ../prism tests/features/project-tokens.test.ts at e84c223: the project tool runs through its
// public run and writes the token projection only, and the command line and server scenarios run the built
// local server.
import { existsSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { DesignFolderError, HEADER, projectTokens, tokenValue } from '@swash/design';
import { typeScaleTool } from '@swash/engine';
import { expect, it } from 'vitest';
import { applyTool, generateTool } from '../../src';
import {
  callServer,
  makeProject,
  projectAt,
  REPO,
  run,
  runCli,
  writeFiles,
  type ProjectResult,
} from '../support';

const feature = await loadFeature(path.join(REPO, 'specs/features/project-tokens.feature'));

const COLOR_FILE = 'design/tokens/color.json';
const oklch = (l: number, c: number, h: number) => ({
  colorSpace: 'oklch',
  components: [l, c, h],
});

function colorTokens(blue = oklch(0.62, 0.19, 255)): string {
  return JSON.stringify({
    color: {
      blue: { '500': { $type: 'color', $value: blue } },
      primary: { $type: 'color', $value: '{color.blue.500}' },
    },
  });
}

const SPACE_TOKENS = JSON.stringify({
  space: { gap: { $type: 'dimension', $value: { value: 1, unit: 'rem' } } },
});

function settings(value: Record<string, unknown> = {}): Record<string, string> {
  return { 'design/swash.json': JSON.stringify(value) };
}

async function failure(promise: Promise<unknown>): Promise<DesignFolderError> {
  const error = await promise.then(
    () => undefined,
    (thrown: unknown) => thrown,
  );
  expect(error).toBeInstanceOf(DesignFolderError);
  return error as DesignFolderError;
}

function expectProblem(error: DesignFolderError, file: string, field: string): void {
  expect(
    error.problems.some((p) => p.file === file && p.field === field),
    error.message,
  ).toBe(true);
}

function read(root: string, file: string): string {
  return readFileSync(path.join(root, file), 'utf8');
}

describeFeature(feature, ({ Scenario, ScenarioOutline, Rule }) => {
  Scenario('writes-one-css-file-per-token-group-and-an-index', ({ Given, When, Then, And }) => {
    let root = '';
    let result: ProjectResult;
    Given(
      'a project with a colour token file holding "blue.500" and "primary" as an alias of it, and a space token file',
      () => {
        root = makeProject({
          ...settings(),
          [COLOR_FILE]: colorTokens(),
          'design/tokens/space.json': SPACE_TOKENS,
        });
      },
    );
    When('the tokens are projected', async () => {
      result = await projectAt(root);
    });
    Then(
      '"design/css/color.css" holds the header, "--color-blue-500: oklch(0.62 0.19 255);" and "--color-primary: var(--color-blue-500);" inside the tokens layer',
      () => {
        expect(read(root, 'design/css/color.css')).toBe(
          [
            HEADER,
            '',
            '@layer tokens {',
            '  :root {',
            '    --color-blue-500: oklch(0.62 0.19 255);',
            '    --color-primary: var(--color-blue-500);',
            '  }',
            '}',
            '',
          ].join('\n'),
        );
      },
    );
    And(
      '"design/css/index.css" imports "color.css" and "space.css" in that order after declaring the tokens layer',
      () => {
        expect(read(root, 'design/css/index.css')).toBe(
          [HEADER, '', '@layer tokens;', '@import "color.css";', '@import "space.css";', ''].join(
            '\n',
          ),
        );
      },
    );
    And('no framework map is written', () => {
      expect(result.written).toEqual([
        'DESIGN.md',
        'design/css/color.css',
        'design/css/index.css',
        'design/css/space.css',
        'design/css/tokens.resolver.json',
        'design/maps/components.yaml',
        'design/maps/tokens.yaml',
      ]);
    });
  });

  Scenario('applies-the-org-and-project-prefixes', ({ Given, When, Then }) => {
    let root = '';
    Given(
      'a project with the org prefix "acme", the project prefix "shop" and a colour token file',
      () => {
        root = makeProject({
          ...settings({ orgPrefix: 'acme', projectPrefix: 'shop' }),
          [COLOR_FILE]: colorTokens(),
        });
      },
    );
    When('the tokens are projected', async () => {
      await projectAt(root);
    });
    Then(
      '"design/css/color.css" holds "--acme-shop-color-primary: var(--acme-shop-color-blue-500);"',
      () => {
        expect(read(root, 'design/css/color.css')).toContain(
          '--acme-shop-color-primary: var(--acme-shop-color-blue-500);',
        );
      },
    );
  });

  ScenarioOutline('writes-each-token-type-as-css', ({ Given, When, Then }, variables) => {
    let outputs: ReadonlyMap<string, string> = new Map();
    let data: Record<string, unknown> = {};
    Given('a token of type <type> with the value <value>', () => {
      const { type, value } = variables as Record<string, string>;
      data = { t: { $type: type, $value: JSON.parse(value ?? '') as unknown } };
    });
    When('it is projected', () => {
      outputs = projectTokens([{ file: 'design/tokens/t.json', data }], {});
    });
    Then('its CSS value is "<css>"', () => {
      const { css } = variables as Record<string, string>;
      const line = /--t: (.*);/.exec(outputs.get('design/css/t.css') ?? '')?.[1];
      expect(line).toBe(css);
    });
  });

  Scenario('lists-tokens-of-a-type-it-does-not-project-yet', ({ Given, When, Then, And }) => {
    let root = '';
    Given('a project with a border token "border.focus" in a token file', () => {
      root = makeProject({
        ...settings(),
        'design/tokens/border.json': JSON.stringify({
          border: {
            width: { $type: 'dimension', $value: { value: 2, unit: 'px' } },
            focus: {
              $type: 'border',
              $value: { color: oklch(0.5, 0.1, 200), width: '{border.width}', style: 'solid' },
            },
          },
        }),
      });
    });
    When('the tokens are projected', async () => {
      await projectAt(root);
    });
    Then('the CSS file\'s header lists "border.focus" as not projected yet', () => {
      expect(read(root, 'design/css/border.css')).toContain(
        '/* Not projected yet (border type): border.focus */',
      );
    });
    And('the file holds no variable for it', () => {
      expect(read(root, 'design/css/border.css')).not.toContain('--border-focus');
      expect(read(root, 'design/css/border.css')).toContain('--border-width: 2px;');
    });
  });

  Scenario('writes-the-framework-maps-the-project-turns-on', ({ Given, When, Then, And }) => {
    let root = '';
    Given(
      'a project with the org prefix "acme", maps "tailwind" and "shadcn", and tokens "color.primary", "radius.base", "spacing.4" and "motion.fast"',
      () => {
        root = makeProject({
          ...settings({ orgPrefix: 'acme', maps: ['tailwind', 'shadcn'] }),
          [COLOR_FILE]: JSON.stringify({
            color: { primary: { $type: 'color', $value: oklch(0.5, 0.1, 200) } },
          }),
          'design/tokens/radius.json': JSON.stringify({
            radius: { base: { $type: 'dimension', $value: { value: 0.5, unit: 'rem' } } },
          }),
          'design/tokens/spacing.json': JSON.stringify({
            spacing: { '4': { $type: 'dimension', $value: { value: 1, unit: 'rem' } } },
          }),
          'design/tokens/motion.json': JSON.stringify({
            motion: { fast: { $type: 'duration', $value: { value: 150, unit: 'ms' } } },
          }),
        });
      },
    );
    When('the tokens are projected', async () => {
      await projectAt(root);
    });
    Then(
      '"design/css/tailwind.css" holds "--color-primary: var(--acme-color-primary);" and "--spacing-4: var(--acme-spacing-4);" inside "@theme"',
      () => {
        const text = read(root, 'design/css/tailwind.css');
        const theme = /@theme \{([\s\S]*)\}/.exec(text)?.[1] ?? '';
        expect(theme).toContain('--color-primary: var(--acme-color-primary);');
        expect(theme).toContain('--spacing-4: var(--acme-spacing-4);');
        expect(theme).not.toContain('motion');
      },
    );
    And('its header names the group "motion" as not mapped', () => {
      const header = read(root, 'design/css/tailwind.css').split('@theme')[0] ?? '';
      expect(header).toMatch(/motion/);
    });
    And(
      '"design/css/shadcn.css" holds "--primary: var(--acme-color-primary);" and "--radius: var(--acme-radius-base);" inside ":root"',
      () => {
        const text = read(root, 'design/css/shadcn.css');
        const block = /:root \{([\s\S]*)\}/.exec(text)?.[1] ?? '';
        expect(block).toContain('--primary: var(--acme-color-primary);');
        expect(block).toContain('--radius: var(--acme-radius-base);');
      },
    );
    And('its header lists "--background" among the names with no token', () => {
      const header = read(root, 'design/css/shadcn.css').split(':root')[0] ?? '';
      expect(header).toMatch(/No token for:.*--background/);
    });
  });

  Scenario(
    'rewrites-only-what-changed-and-removes-what-is-no-longer-produced',
    ({ Given, When, Then, And }) => {
      let root = '';
      let result: ProjectResult;
      const extra = '/* my own styles */\n.x { color: red; }\n';
      Given(
        'a projected project with the org prefix "acme", the map "shadcn" and a hand-written "design/css/extra.css"',
        async () => {
          root = makeProject({
            ...settings({ orgPrefix: 'acme', maps: ['shadcn'] }),
            [COLOR_FILE]: colorTokens(),
            'design/css/extra.css': extra,
          });
          await projectAt(root);
          expect(existsSync(path.join(root, 'design/css/shadcn.css'))).toBe(true);
        },
      );
      When('the map is switched off and the tokens are projected again', async () => {
        writeFiles(root, settings({ orgPrefix: 'acme' }));
        result = await projectAt(root);
      });
      Then('"design/css/shadcn.css" is removed', () => {
        expect(result.removed).toEqual(['design/css/shadcn.css']);
        expect(existsSync(path.join(root, 'design/css/shadcn.css'))).toBe(false);
      });
      And('the colour file is listed as unchanged', () => {
        expect(result.unchanged).toContain('design/css/color.css');
        expect(result.written.filter((f) => f.startsWith('design/css/'))).toEqual([]);
      });
      And('"design/css/extra.css" is left as it was', () => {
        expect(read(root, 'design/css/extra.css')).toBe(extra);
      });
    },
  );

  Scenario(
    'refuses-to-overwrite-a-hand-written-file-at-a-generated-path',
    ({ Given, When, Then, And }) => {
      let root = '';
      let thrown: unknown;
      const mine = '.mine { color: red; }\n';
      Given('a project with a colour token file and a hand-written "design/css/color.css"', () => {
        root = makeProject({
          ...settings(),
          [COLOR_FILE]: colorTokens(),
          'design/css/color.css': mine,
        });
      });
      When('the tokens are projected', async () => {
        thrown = await projectAt(root).then(
          () => undefined,
          (error: unknown) => error,
        );
      });
      Then('it fails naming "design/css/color.css" as not a generated file', () => {
        expect(String(thrown)).toContain('design/css/color.css is not a generated file');
      });
      And('the hand-written file is unchanged and no other file is written', () => {
        expect(read(root, 'design/css/color.css')).toBe(mine);
        expect(existsSync(path.join(root, 'design/css/index.css'))).toBe(false);
      });
    },
  );

  Scenario(
    'refuses-to-write-through-a-link-that-leads-out-of-the-generated-folder',
    ({ Given, When, Then, And }) => {
      let root = '';
      let thrown: unknown;
      const source = '.source { color: blue; }\n';
      Given(
        'a project whose "design/css" is a link to its "src" folder holding "color.css"',
        () => {
          root = makeProject({
            ...settings(),
            [COLOR_FILE]: colorTokens(),
            'src/color.css': source,
          });
          symlinkSync(path.join(root, 'src'), path.join(root, 'design/css'), 'junction');
        },
      );
      When('the tokens are projected', async () => {
        thrown = await projectAt(root).then(
          () => undefined,
          (error: unknown) => error,
        );
      });
      Then('it fails without writing', () => {
        expect(thrown).toBeDefined();
        expect(existsSync(path.join(root, 'src/index.css'))).toBe(false);
      });
      And('"src/color.css" is unchanged', () => {
        expect(read(root, 'src/color.css')).toBe(source);
      });
    },
  );

  Scenario('writes-nothing-for-an-invalid-design-folder', ({ Given, When, Then, And }) => {
    let root = '';
    let error: DesignFolderError;
    Given('a project whose colour token is a string', () => {
      root = makeProject({
        ...settings(),
        [COLOR_FILE]: JSON.stringify({
          color: { primary: { $type: 'color', $value: 'oklch(0.62 0.19 255)' } },
        }),
      });
    });
    When('the tokens are projected', async () => {
      error = await failure(projectAt(root));
    });
    Then('it fails with a problem in "design/tokens/color.json" at "color.primary.$value"', () => {
      expectProblem(error, COLOR_FILE, 'color.primary.$value');
    });
    And('no file is written in "design/css"', () => {
      expect(existsSync(path.join(root, 'design/css'))).toBe(false);
    });
  });

  Scenario('projects-from-the-command-line', ({ Given, When, Then, And }) => {
    let root = '';
    let output = { status: 0 as number | null, stdout: '' };
    Given('a project with a colour token file', () => {
      root = makeProject({ ...settings(), [COLOR_FILE]: colorTokens() });
    });
    When('"swash-local project" runs in it', () => {
      output = runCli(root, ['project']);
    });
    Then('it exits with 0 and names each file it wrote', () => {
      expect(output.status).toBe(0);
      expect((JSON.parse(output.stdout) as ProjectResult).written).toEqual([
        'DESIGN.md',
        'design/css/color.css',
        'design/css/index.css',
        'design/css/tokens.resolver.json',
        'design/maps/components.yaml',
        'design/maps/tokens.yaml',
      ]);
    });
    And('"design/css/index.css" exists', () => {
      expect(existsSync(path.join(root, 'design/css/index.css'))).toBe(true);
    });
  });

  Scenario('projects-through-the-servers-project-tool', ({ Given, When, Then }) => {
    let root = '';
    let content: unknown;
    Given('the built local server started in a project with a colour token file', () => {
      root = makeProject({ ...settings(), [COLOR_FILE]: colorTokens() });
    });
    When('a client calls "project"', async () => {
      content = (await callServer(root, 'project', {})).structuredContent;
    });
    Then('the result lists the token CSS and the resolver as written', () => {
      expect(content).toEqual({
        written: [
          'DESIGN.md',
          'design/css/color.css',
          'design/css/index.css',
          'design/css/tokens.resolver.json',
          'design/maps/components.yaml',
          'design/maps/tokens.yaml',
        ],
        removed: [],
        unchanged: [],
        kept: [],
      });
    });
  });

  Scenario('writes-tokens-for-tailwind-and-shadcn', ({ Given, When, Then }) => {
    let root = '';
    Given('a design folder with colour tokens and a project that uses Tailwind and shadcn', () => {
      root = makeProject({
        ...settings({ orgPrefix: 'acme', maps: ['tailwind', 'shadcn'] }),
        [COLOR_FILE]: JSON.stringify({
          color: {
            $type: 'color',
            background: { $value: oklch(0.99, 0, 0) },
            primary: { $value: oklch(0.5, 0.1, 200) },
          },
        }),
      });
    });
    When('the project tokens are written', async () => {
      await projectAt(root);
    });
    Then(
      'the CSS variables, the Tailwind theme and the shadcn map all point at those tokens',
      () => {
        const color = read(root, 'design/css/color.css');
        expect(color).toContain('--acme-color-background: oklch(0.99 0 0);');
        expect(color).toContain('--acme-color-primary: oklch(0.5 0.1 200);');
        const tailwind = read(root, 'design/css/tailwind.css');
        expect(tailwind).toContain('--color-background: var(--acme-color-background);');
        expect(tailwind).toContain('--color-primary: var(--acme-color-primary);');
        const shadcn = read(root, 'design/css/shadcn.css');
        expect(shadcn).toContain('--background: var(--acme-color-background);');
        expect(shadcn).toContain('--primary: var(--acme-color-primary);');
      },
    );
  });

  Scenario('keeps-a-hex-a-hex', ({ Given, When, Then }) => {
    let data: unknown;
    let css = '';
    Given('a token whose value is #0e8f8f', async () => {
      // As the colour generator writes it from the brand color, rounded to four places.
      const root = makeProject(settings());
      const kit = await run<{ files: { path: string; tokens: unknown }[] }>(
        generateTool,
        { generator: 'colour', input: { brand: '#0e8f8f', scheme: 'analogous' } },
        root,
      );
      data = kit.files.find((f) => f.path === 'color.json')?.tokens;
    });
    When('it is projected to CSS', () => {
      css = projectTokens([{ file: COLOR_FILE, data }], {}).get('design/css/color.css') ?? '';
    });
    Then('the CSS says #0e8f8f', () => {
      expect(css).toContain('--color-primary: #0e8f8f;');
    });
  });

  // Every hex survives both ways of holding it: full precision (sync) and four places (the generator).
  it('gives back every 8-bit channel value', () => {
    for (let n = 0; n < 256; n++) {
      const hex = `#${n.toString(16).padStart(2, '0').repeat(3)}`;
      for (const c of [n / 255, Math.round((n / 255) * 1e4) / 1e4])
        expect(tokenValue('color', { colorSpace: 'srgb', components: [c, c, c] }, {})).toBe(hex);
    }
  });

  Scenario('names-type-sizes-the-way-tailwind-does', ({ Given, When, Then, And }) => {
    let root = '';
    let scale: { css: string; tokens: unknown; steps: { name: string; weight: number }[] };
    Given('a kit with a type scale', async () => {
      root = makeProject(settings({ orgPrefix: 'acme', maps: ['tailwind'] }));
      scale = await run(typeScaleTool, {}, root);
      writeFiles(root, { 'design/tokens/text.json': JSON.stringify(scale.tokens) });
    });
    When('the Tailwind map is projected', async () => {
      await projectAt(root);
    });
    Then(
      'sizes are --text-<step> with --text-<step>--line-height, as type-scale writes them',
      async () => {
        const css = read(root, 'design/css/tailwind.css');
        const names = (text: string) =>
          [...text.matchAll(/^ {2}(--text-[\w-]+):/gm)].map((m) => m[1]);
        expect(names(css).filter((n) => !n?.endsWith('--font-weight'))).toEqual(names(scale.css));
        expect(names(css)).toHaveLength(scale.steps.length * 3);
        const { compile } = await import('tailwindcss');
        const built = (await compile(`${css}\n@tailwind utilities;`)).build(['text-xs']);
        expect(built).toContain('--text-xs: var(--acme-text-xs-size);');
        expect(built).toContain('--text-xs--line-height: var(--acme-text-xs-leading);');
        expect(built).toContain('font-size: var(--text-xs);');
      },
    );
    And('the token map names the same variables', () => {
      const map = read(root, 'design/maps/tokens.yaml');
      const css = read(root, 'design/css/tailwind.css');
      const named = [...map.matchAll(/tailwind: (\S+)/g)].map((m) => m[1]);
      expect(named).toHaveLength(scale.steps.length * 3);
      for (const name of named) expect(css).toContain(`  ${name}: `);
    });
  });

  Scenario('says-that-tailwinds-default-colors-are-removed', ({ Given, When, Then, And }) => {
    const on = [{}, { tailwindVersion: 3 }];
    let results: ProjectResult[] = [];
    let off: ProjectResult;
    const at = (extra: Record<string, unknown>) =>
      projectAt(
        makeProject({ ...settings({ orgPrefix: 'acme', ...extra }), [COLOR_FILE]: colorTokens() }),
      );
    Given('a project with the Tailwind map on, for Tailwind v4 or v3', () => {});
    When('the tokens are projected', async () => {
      results = await Promise.all(on.map((extra) => at({ maps: ['tailwind'], ...extra })));
      off = await at({ maps: ['shadcn'] });
    });
    Then(
      "the result says Tailwind's default colors are removed and to use the project's own",
      () => {
        for (const { notes } of results) {
          expect(notes).toHaveLength(1);
          expect(notes?.[0]).toContain("Tailwind's default colors are removed");
          expect(notes?.[0]).toContain('bg-gray-100');
          expect(notes?.[0]).toContain("project's own colors");
        }
      },
    );
    And('applying a proposal says it too', async () => {
      const root = makeProject({
        ...settings({ orgPrefix: 'acme', maps: ['tailwind'] }),
        'design/work/colour-0/tokens/color.json': colorTokens(),
      });
      const note = { id: 'blue', decision: 'Use blue.', reasonType: 'preference', why: 'Chosen.' };
      const applied = await run<{ projected: ProjectResult }>(
        applyTool(() => new Date(2026, 11, 23)),
        { proposal: 'colour-0', note },
        root,
      );
      expect(applied.projected.notes).toEqual(results[0]?.notes);
    });
    And('it says nothing about them when the map is off', () => {
      expect(off.notes).toBeUndefined();
    });
  });
});
