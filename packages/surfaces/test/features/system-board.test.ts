/* eslint-disable @typescript-eslint/no-non-null-assertion */
// From ../prism tests/features/system-board.test.ts at e84c223, with the board written by the board tool and the
// check run by the checks module's tool. The @system rule runs in system-board-in-a-browser.test.ts.
import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { describeFeature, loadFeatureFromText } from '@amiceli/vitest-cucumber';
import { stress, type StressCase, type StressParams, type Verdict } from '@swash/checks';
import {
  BOARD_FILE,
  BOARD_HEADER,
  ComponentEntry,
  DesignFolderError,
  loadShippedRules,
  parseFrontMatter,
  type Token,
} from '@swash/design';
import { projectTool, seededRandom } from '@swash/system';
import { parse, type DefaultTreeAdapterMap } from 'parse5';
import { expect, vi } from 'vitest';
import type { BoardResult } from '../../src';
import { palette } from '../../src/board/palette';
import { projectSurface, surfaceLevels } from '../../src/board/surfaces';
import {
  checkProject,
  copySample,
  makeProject,
  read,
  REPO,
  writeBoard,
  writeFiles,
} from '../support';

// Writing a full project's board twice takes about a second alone, more under the full suite's load.
vi.setConfig({ testTimeout: 20_000 });

const featureText = readFileSync(path.join(REPO, 'specs/features/system-board.feature'), 'utf8');
const feature = loadFeatureFromText(
  featureText.slice(0, featureText.indexOf('  Rule: The board works when opened from disk')),
);
const tokenFile = 'design/tokens/color.json';
const token = (n: number) =>
  JSON.stringify({
    color: { primary: { $type: 'color', $value: { colorSpace: 'srgb', components: [n, 0, 0] } } },
  });
const setup = () => makeProject({ 'design/swash.json': '{}', [tokenFile]: token(1) });
type Node = DefaultTreeAdapterMap['node'];
type Element = DefaultTreeAdapterMap['element'];
const children = (node: Node): Node[] => ('childNodes' in node ? node.childNodes : []);
const all = (node: Node): Element[] => [
  ...('tagName' in node ? [node] : []),
  ...children(node).flatMap(all),
];
const attr = (node: Element, name: string) => node.attrs.find((a) => a.name === name)?.value;
const content = (node: Node): string =>
  'value' in node ? node.value : children(node).map(content).join('');
const tags = (node: Node, tag: string) => all(node).filter((n) => n.tagName === tag);
const section = (node: Node, id: string) =>
  all(node).find((n) => n.tagName === 'section' && attr(n, 'id') === id)!;
function fullProject() {
  const root = copySample('app-settings');
  rmSync(path.join(root, 'design/tokens/themes'), { recursive: true, force: true });
  writeFiles(root, {
    'design/swash.json': JSON.stringify({
      media: ['app'],
      pages: [
        {
          id: 'settings',
          title: 'Settings',
          url: 'http://localhost:5173/settings',
          widths: [390, 1280],
        },
        { id: 'home', title: 'Saved home', file: 'site/index.html' },
      ],
    }),
    'site/index.html': '<h1>Home</h1>',
    'design/tokens/color.json': token(1),
    'design/tokens/motion.json': JSON.stringify({
      motion: { fast: { $type: 'duration', $value: { value: 200, unit: 'ms' } } },
    }),
    'design/tokens/easing.json': JSON.stringify({
      easing: { standard: { $type: 'cubicBezier', $value: [0.2, 0, 0, 1] } },
    }),
    'design/brand/brief.md':
      '---\nid: brief\nregisters: [calm]\nmedia: [app]\naudience: Small teams\njob: Manage settings\n---\n',
    'design/work/kit-a/manifest.json': JSON.stringify({
      id: 'kit-a',
      stage: 'brand-kit',
      medium: 'app',
      canvas: 'phone',
      decision: 'toggles-save-on-their-own',
    }),
    'design/work/kit-a/index.html': '<p>Kit</p>',
    'design/decisions/older.md': readFileSync(
      path.join(root, 'design/decisions/toggles-save-on-their-own.md'),
      'utf8',
    )
      .replace('id: toggles-save-on-their-own', 'id: older')
      .replace('2026-12-03', '2025-01-01'),
  });
  return root;
}

describeFeature(feature, ({ Scenario, Rule }) => {
  let root = '';
  let result: BoardResult;
  let verdict: Verdict;
  let error: unknown;
  const runProject = async () => {
    try {
      result = await writeBoard(root);
      error = undefined;
    } catch (e) {
      error = e;
    }
  };
  const runCheck = async () => {
    try {
      verdict = await checkProject(root);
      error = undefined;
    } catch (e) {
      error = e;
    }
  };
  const html = () => readFileSync(path.join(root, BOARD_FILE), 'utf8');
  const doc = () => parse(html());
  const current = () => {
    expect(verdict.findings.filter((f) => f.ruleId === 'generated-files-current')).toEqual([]);
  };
  const coverage = () => {
    expect(verdict.coverage.read).toContainEqual({ file: BOARD_FILE, format: 'generated-board' });
  };
  Scenario('writes-the-system-board', ({ Given, When, Then }) => {
    Given('a design folder with a brand kit and components', () => {
      root = copySample('app-settings');
    });
    When('the board is written', runProject);
    Then('the board page shows each token group and component with its states', () => {
      const tokens = section(doc(), 'tokens');
      const groups = readdirSync(path.join(root, 'design/tokens'))
        .filter((name) => name.endsWith('.json'))
        .map((name) => name.replace(/\.json$/, ''));
      expect(groups.length).toBeGreaterThan(0);
      expect(tags(tokens, 'h3').map(content)).toEqual(expect.arrayContaining(groups));
      const components = readdirSync(path.join(root, 'design/components')).filter((name) =>
        name.endsWith('.md'),
      );
      expect(components.length).toBeGreaterThan(0);
      for (const name of components) {
        const id = name.replace(/\.md$/, '');
        const parsed = parseFrontMatter(read(root, `design/components/${name}`), id);
        if (!('data' in parsed)) throw new Error(`${name} has no front matter.`);
        const states = ComponentEntry.parse(parsed.data).states ?? [];
        expect(states.length, id).toBeGreaterThan(0);
        const card = all(section(doc(), 'components')).find(
          (n) => attr(n, 'id') === `component-${id}`,
        );
        expect(card, id).toBeDefined();
        const labels = all(card!).filter((n) => attr(n, 'class') === 'labels');
        expect(labels.flatMap((n) => tags(n, 'span').map(content))).toEqual(
          expect.arrayContaining(states),
        );
      }
    });
  });
  Rule('The board tool writes the board beside the CSS', ({ RuleScenario }) => {
    RuleScenario('writes-the-board-with-the-css', ({ Given, When, Then, And }) => {
      Given('a project with a colour token file and no board', () => {
        root = setup();
      });
      When('the board is written', runProject);
      Then(
        '"design/board/index.html" is written, starting with the board\'s generated-file header',
        () => {
          expect(result.written).toContain(BOARD_FILE);
          expect(html().startsWith(BOARD_HEADER)).toBe(true);
        },
      );
      And('it links "../css/index.css" and has no script', () => {
        expect(tags(doc(), 'link').map((n) => attr(n, 'href'))).toContain('../css/index.css');
        expect(tags(doc(), 'script')).toHaveLength(0);
      });
    });
    RuleScenario('writes-the-same-bytes-twice', ({ Given, When, Then }) => {
      Given(
        'a project with tokens, components, a contract, a flow, a brief, decision notes and pages',
        () => {
          root = fullProject();
        },
      );
      When('the board is written twice', async () => {
        await runProject();
        await runProject();
      });
      Then('the second run lists "design/board/index.html" as unchanged', () => {
        expect(result.unchanged).toContain(BOARD_FILE);
      });
    });
    RuleScenario('leaves-a-hand-made-board-alone', ({ Given, When, Then, And }) => {
      Given('a project with tokens and a file "design/board/index.html" without the header', () => {
        root = setup();
        writeFiles(root, { [BOARD_FILE]: 'hand made' });
      });
      When('the board is written', runProject);
      Then(
        'it fails with "design/board/index.html is not a generated file; move it, then run swash-local board"',
        () => {
          expect(String(error)).toContain(
            'design/board/index.html is not a generated file; move it, then run swash-local board',
          );
        },
      );
      And('nothing is written', () => {
        expect(html()).toBe('hand made');
        expect(() => readFileSync(path.join(root, 'design/board/kit.html'))).toThrow();
      });
    });
    // A layout option, as the layouts skill writes it into design/work.
    const option = (id: string) => ({
      [`design/work/${id}/manifest.json`]: JSON.stringify({
        id,
        stage: 'layout',
        medium: 'web',
        canvas: 'desktop',
      }),
      [`design/work/${id}/index.html`]: `<!doctype html><html lang="en"><body><h1>${id}</h1></body></html>`,
    });
    RuleScenario('writes-an-options-only-board-before-a-system', ({ Given, When, Then }) => {
      Given('a project with layouts or directions in design/work and no token file', () => {
        root = makeProject({ 'design/swash.json': '{}', ...option('grid-first') });
      });
      When('the board is written', runProject);
      Then('the board shows only the Layouts and Directions views', () => {
        expect(result.written).toContain(BOARD_FILE);
        expect(tags(tags(doc(), 'nav')[0]!, 'a').map((n) => attr(n, 'href'))).toEqual([
          '#layouts',
          '#directions',
        ]);
        expect(tags(doc(), 'section').map((n) => attr(n, 'id'))).toEqual(['layouts', 'directions']);
        expect(content(section(doc(), 'layouts'))).toContain('grid-first');
      });
    });
    RuleScenario(
      'removes-the-board-when-no-token-file-or-option-is-left',
      ({ Given, When, Then }) => {
        Given(
          'a project with a written board whose token files and options are then deleted',
          async () => {
            root = makeProject({
              'design/swash.json': '{}',
              [tokenFile]: token(1),
              ...option('grid-first'),
            });
            await runProject();
            expect(result.written).toContain(BOARD_FILE);
            rmSync(path.join(root, tokenFile));
            rmSync(path.join(root, 'design/work'), { recursive: true });
          },
        );
        When('the board is written', runProject);
        Then('"design/board/index.html" is removed', () => {
          expect(result.removed).toContain(BOARD_FILE);
        });
      },
    );
  });
  Rule('The palette shows every theme together', ({ RuleBackground, RuleScenario }) => {
    const panels = () =>
      all(section(doc(), 'tokens')).filter((n) => attr(n, 'class') === 'palette-panel');
    const rgb = (n: number) => ({
      $type: 'color',
      $value: { colorSpace: 'srgb', components: [n, n, n] },
    });
    RuleBackground(({ Given, And }) => {
      Given(
        'a project whose main theme is light, with "color.sand.100", "color.background" pointing at it, "color.surface", "color.foreground", "color.link", "color.primary" and "color.on-primary", and a dark theme overriding "color.background" and "color.foreground"',
        () => {
          root = makeProject({
            'design/swash.json': JSON.stringify({ theme: 'light' }),
            [tokenFile]: JSON.stringify({
              color: {
                sand: { 100: rgb(1) },
                background: { $type: 'color', $value: '{color.sand.100}' },
                surface: rgb(1),
                foreground: rgb(0),
                link: rgb(0),
                primary: rgb(0),
                'on-primary': rgb(1),
              },
            }),
            'design/tokens/themes/dark/color.json': JSON.stringify({
              color: { background: rgb(0), foreground: rgb(1) },
            }),
          });
        },
      );
      And('the board is written', runProject);
    });
    RuleScenario('opens-the-tokens-view-with-one-panel-per-theme', ({ Then, And }) => {
      Then(
        'the Tokens view starts with a panel for "light" then one for "dark", each setting "data-theme" to its name and painted with "var(--color-background)"',
        () => {
          expect(panels().map((p) => attr(p, 'data-theme'))).toEqual(['light', 'dark']);
          expect(
            panels().every((p) => attr(p, 'style')?.includes('background:var(--color-background)')),
          ).toBe(true);
        },
      );
      And('it links "Open the brand kit" to "kit.html"', () => {
        expect(
          tags(section(doc(), 'tokens'), 'a').some(
            (a) => content(a) === 'Open the brand kit' && attr(a, 'href') === 'kit.html',
          ),
        ).toBe(true);
      });
    });
    RuleScenario('shows-the-role-pairs-with-their-contrast', ({ Then, And }) => {
      Then(
        'each panel has a tile filled with "color.primary" holding its name in "color.on-primary", with its ratio and the floor it meets',
        () => {
          for (const p of panels()) {
            const tile = all(p).find(
              (n) => attr(n, 'class') === 'palette-tile' && content(n).includes('color.primary'),
            )!;
            expect(attr(tile, 'style')).toContain(
              'background:var(--color-primary);color:var(--color-on-primary)',
            );
            expect(content(tile)).toMatch(/21\.00.*meets 4\.5/);
          }
        },
      );
      And(
        '"color.foreground" and "color.link" written on the ground and on "color.surface", each with its ratio worked out for that theme',
        () => {
          for (const p of panels())
            for (const role of ['color.foreground', 'color.link'])
              for (const bg of ['color.background', 'color.surface'])
                expect(content(p)).toContain(`${role} on ${bg}`);
          expect(content(panels()[1]!)).toContain('color.foreground on color.background21.00');
        },
      );
    });
    RuleScenario('shows-a-specimen-from-the-tokens-that-exist', ({ Then, And }) => {
      Then(
        'each panel has a card on "color.surface" with a heading, body text, a link and a button filled with "color.primary"',
        () => {
          for (const p of panels()) {
            const card = all(p).find((n) => attr(n, 'class') === 'palette-card')!;
            expect(attr(card, 'style')).toContain('background:var(--color-surface)');
            expect(content(card)).toContain('Heading');
            expect(content(card)).toContain('Body text');
            expect(content(card)).toContain('Link');
            expect(
              all(card).some((n) => attr(n, 'style')?.includes('background:var(--color-primary)')),
            ).toBe(true);
          }
        },
      );
      And(
        'under the card a key names the token that paints each part: "color.surface", "color.foreground", "color.link" and "color.primary"',
        () => {
          for (const p of panels()) {
            const key = all(p).find((n) => attr(n, 'class') === 'palette-key')!;
            for (const part of [
              'Surfacecolor.surface',
              'Textcolor.foreground',
              'Linkcolor.link',
              'Buttoncolor.primary',
            ])
              expect(content(key)).toContain(part);
          }
        },
      );
    });
    RuleScenario('shows-the-reference-colours-as-strips', ({ Then }) => {
      Then('each panel has a strip "sand" with a chip "100"', () => {
        for (const p of panels())
          expect(
            all(p).some(
              (n) => attr(n, 'class') === 'palette-strip' && content(n).includes('sand100'),
            ),
          ).toBe(true);
      });
    });
    RuleScenario('leads-each-reference-band-with-its-base-step', ({ Then }) => {
      Then(
        `the light panel's "sand" band leads with step "100", the step the background uses, and its value`,
        () => {
          const strip = all(panels()[0]!).find(
            (n) => attr(n, 'class') === 'palette-strip' && content(n).includes('sand100'),
          )!;
          const lead = all(strip).find((n) => attr(n, 'class') === 'palette-band-lead');
          expect(lead).toBeDefined();
          expect(content(lead!)).toContain('sand');
          expect(content(lead!)).toContain('100 · #');
        },
      );
    });
    RuleScenario('says-which-roles-use-each-reference-step-in-each-theme', ({ Then, And }) => {
      const chip = (p: Element) => all(p).find((n) => attr(n, 'title') === 'sand 100')!;
      Then(
        'the light panel marks the chip "sand 100" as used and lists it as used by "background"',
        () => {
          const p = panels()[0]!;
          expect(attr(chip(p), 'class')).toBe('palette-chip used');
          const uses = all(p).find((n) => attr(n, 'class') === 'palette-uses')!;
          expect(content(uses)).toContain('100background');
        },
      );
      And(
        'the dark panel, whose "color.background" holds its own value, leaves "sand 100" unmarked',
        () => {
          expect(attr(chip(panels()[1]!), 'class')).toBe('palette-chip');
        },
      );
    });
    RuleScenario('lists-every-colour-token-across-the-themes', ({ Then, And }) => {
      const table = () => all(section(doc(), 'tokens')).find((n) => n.tagName === 'table')!;
      Then('the mode table has the columns "Token", "Tier", "light" and "dark"', () => {
        expect(tags(tags(table(), 'thead')[0]!, 'th').map(content)).toEqual([
          'Token',
          'Tier',
          'light',
          'dark',
        ]);
      });
      And(
        '"color.background" is a semantic token whose light cell says "→ color.sand.100" and whose dark cell holds the dark value',
        () => {
          const row = tags(table(), 'tr').find((n) => content(n).startsWith('color.background'))!;
          expect(content(row)).toContain('semantic');
          expect(content(row)).toContain('→ color.sand.100');
          expect(content(row)).toContain('#000000');
        },
      );
      And(`"color.primary"'s dark cell says "same"`, () => {
        const row = tags(table(), 'tr').find((n) => content(n).startsWith('color.primary'))!;
        expect(content(tags(row, 'td').at(-1)!)).toBe('same');
      });
      And('each cell is labelled with its column, so a narrow screen can stack the row', () => {
        const row = tags(table(), 'tr').find((n) => content(n).startsWith('color.primary'))!;
        expect(tags(row, 'td').map((n) => attr(n, 'data-label'))).toEqual([
          'Tier',
          'light',
          'dark',
        ]);
      });
    });
    // From ../prism tests/features/themes.test.ts at e84c223 (handed over by design-module).
    RuleScenario('shows-each-theme-s-swatch', ({ Given, When, Then }) => {
      const oklch = (n: number) => ({ colorSpace: 'oklch', components: [n, 0.1, 200] });
      Given('a project with a dark theme overriding "color.background"', () => {
        root = makeProject({
          'design/swash.json': JSON.stringify({ theme: 'light' }),
          [tokenFile]: JSON.stringify({
            color: {
              $type: 'color',
              background: { $value: oklch(0.9) },
              text: { $value: oklch(0.1) },
              primary: { $value: oklch(0.5) },
              surface: { $value: '{color.background}' },
            },
          }),
          'design/tokens/themes/dark/color.json': JSON.stringify({
            color: { $type: 'color', background: { $value: oklch(0.2) } },
          }),
        });
      });
      When('the board is written', runProject);
      Then(
        'the Tokens view shows "color.background" with a light swatch and a dark swatch, each named',
        () => {
          const row = (token: string) =>
            html().match(
              new RegExp(
                `<div class="token">((?!<div class="token">).)*?<strong>color\\.${token}</strong>.*?</div></div>`,
              ),
            )?.[0] ?? '';
          const background = row('background');
          expect(background.match(/class="swatch"/g)).toHaveLength(2);
          expect(background).toContain('style="background:oklch(0.9 0.1 200)"></span><span>light<');
          expect(background).toContain('style="background:oklch(0.2 0.1 200)"></span><span>dark<');
          expect(background).toContain('<code>dark · oklch(0.2 0.1 200)</code>');
          expect(row('surface')).toContain('<code>dark · oklch(0.2 0.1 200)</code>');
          expect(row('primary').match(/class="swatch"/g)).toHaveLength(1);
          expect(row('primary')).not.toContain('dark ·');
        },
      );
    });
    RuleScenario('says-when-there-is-no-ground-token', ({ Given, When, Then }) => {
      Given(
        'a project with colour tokens and none named "color.ground", "color.background" or "color.bg"',
        () => {
          root = setup();
        },
      );
      When('the board is written', runProject);
      Then('the panel says "No ground token (color.ground or color.background)."', () => {
        expect(content(panels()[0]!)).toContain(
          'No ground token (color.ground or color.background).',
        );
      });
    });
  });
  Rule('The board shows the system views', ({ RuleBackground, RuleScenario }) => {
    RuleBackground(({ Given, And }) => {
      Given(
        'a project with tokens, components, a contract, a flow, a brief, decision notes and pages',
        () => {
          root = fullProject();
        },
      );
      And('the board is written', runProject);
    });
    RuleScenario('links-the-eight-views-in-order', ({ Then }) => {
      Then(
        'the board\'s navigation links "tokens", "brand-kit", "components", "pages", "stress", "layouts", "directions" and "work", in that order, each to a section with that id',
        () => {
          const d = doc();
          const ids = [
            'tokens',
            'brand-kit',
            'components',
            'pages',
            'stress',
            'layouts',
            'directions',
            'work',
          ];
          expect(tags(tags(d, 'nav')[0]!, 'a').map((n) => attr(n, 'href'))).toEqual(
            ids.map((id) => `#${id}`),
          );
          for (const id of ids) expect(section(d, id)).toBeDefined();
        },
      );
    });
    RuleScenario('shows-each-token-with-its-sample', ({ Then, And }) => {
      const row = (name: string) =>
        all(section(doc(), 'tokens')).find(
          (n) => attr(n, 'class') === 'token' && content(n).includes(name),
        )!;
      Then(
        'the Tokens view has a row for "color.primary" with a swatch filled with its variable',
        () => {
          expect(
            attr(
              all(row('color.primary')).find((n) => attr(n, 'class') === 'swatch')!,
              'style',
            ),
          ).toBe('background:var(--color-primary)');
        },
      );
      And('a row for "text.body" with a type sample set at its variable', () => {
        expect(
          attr(
            all(row('text.body')).find((n) => attr(n, 'class') === 'type-sample')!,
            'style',
          ),
        ).toBe('font-size:var(--text-body)');
      });
      And('a row for "space.row" with a bar as wide as its variable', () => {
        expect(
          attr(
            all(row('space.row')).find((n) => attr(n, 'class') === 'bar')!,
            'style',
          ),
        ).toBe('width:var(--space-row)');
      });
      And('a row for "line.border" with a rule as thick as its variable', () => {
        expect(
          attr(
            all(row('line.border')).find((n) => attr(n, 'class') === 'line-sample')!,
            'style',
          ),
        ).toBe('border-top-width:var(--line-border)');
      });
      And('a row for "font.body-line-height" with two lines set at its variable', () => {
        const sample = all(row('font.body-line-height')).find(
          (n) => attr(n, 'class') === 'leading-sample',
        )!;
        expect(attr(sample, 'style')).toBe('line-height:var(--font-body-line-height)');
        expect(tags(sample, 'br')).toHaveLength(1);
      });
      And(
        'a row for "motion.fast" with a dot that travels over its variable when Play is on',
        () => {
          const nodes = all(row('motion.fast'));
          const motion = nodes.find((n) => attr(n, 'class') === 'motion-sample')!;
          expect(attr(motion, 'style')).toBe(
            '--motion-duration:var(--motion-fast);--motion-easing:var(--easing-standard)',
          );
          expect(tags(motion, 'input').some((n) => attr(n, 'type') === 'checkbox')).toBe(true);
        },
      );
      And('a row for "easing.standard" with its curve drawn', () => {
        expect(attr(tags(row('easing.standard'), 'path')[0]!, 'd')).toBe('M0 1 C0.2 1 0 0 1 0');
      });
    });
    RuleScenario(
      'shows-the-brief-the-chosen-brand-kit-sheet-and-the-decisions',
      ({ Then, And }) => {
        Then("the Brand kit view lists the brief's audience and registers", () => {
          expect(content(section(doc(), 'brand-kit'))).toContain('Small teams');
          expect(content(section(doc(), 'brand-kit'))).toContain('calm');
        });
        And('it previews the chosen brand-kit sheet from "../work/kit-a/index.html"', () => {
          expect(tags(section(doc(), 'brand-kit'), 'iframe').map((n) => attr(n, 'src'))).toContain(
            '../work/kit-a/index.html',
          );
        });
        And('it lists the decision notes newest first', () => {
          const text = content(section(doc(), 'brand-kit'));
          expect(text.indexOf('toggles-save-on-their-own')).toBeLessThan(text.lastIndexOf('older'));
        });
      },
    );
    RuleScenario('shows-each-component-as-a-spec-card', ({ Then }) => {
      Then(
        'the Components view has a card for "text-field" with its states, its tokens, its contract\'s states table, its flow "rename-workspace" and its gaps',
        () => {
          const card = tags(section(doc(), 'components'), 'article').find((n) =>
            content(tags(n, 'h3')[0]!).includes('text-field'),
          )!;
          const text = content(card);
          for (const value of [
            'clean',
            'dirty',
            'color.foreground',
            'explicit-save-field',
            'rename-workspace',
            'Missing',
          ])
            expect(text).toContain(value);
          expect(tags(card, 'table')).toHaveLength(1);
          expect(tags(card, 'th').map(content)).toEqual([
            'State',
            'Trigger',
            'Shows',
            'Actions',
            'Exit',
          ]);
        },
      );
    });
    RuleScenario('shows-each-page-at-its-widths-with-a-way-to-open-it', ({ Then, And }) => {
      const articles = () => tags(section(doc(), 'pages'), 'article');
      Then(
        'the Pages view shows "Settings" from "http://localhost:5173/settings" at 390 and 1280, each in a frame scaled to fit',
        () => {
          const frames = tags(articles()[0]!, 'iframe');
          expect(frames.map((f) => attr(f, 'src'))).toEqual([
            'http://localhost:5173/settings',
            'http://localhost:5173/settings',
          ]);
          expect(frames.map((f) => attr(f, 'style'))).toEqual([
            'width:390px;height:900px;transform:scale(0.9231)',
            'width:1280px;height:900px;transform:scale(0.2813)',
          ]);
        },
      );
      And(
        'it shows "Saved home" from "../../site/index.html" at the widths of its medium\'s canvases',
        () => {
          const frames = tags(articles()[1]!, 'iframe');
          expect(frames.map((f) => attr(f, 'src'))).toEqual(Array(3).fill('../../site/index.html'));
          expect(frames.map((f) => attr(f, 'title'))).toEqual([
            'Saved home at 390',
            'Saved home at 834',
            'Saved home at 1280',
          ]);
        },
      );
      And('each page has a link to open it in a new tab', () => {
        for (const article of articles()) {
          const link = tags(article, 'a')[0]!;
          expect([attr(link, 'target'), attr(link, 'rel'), content(link)]).toEqual([
            '_blank',
            'noopener',
            'Open in a new tab',
          ]);
        }
      });
      And('the view says what a blank preview means', () => {
        expect(content(section(doc(), 'pages'))).toContain(
          'A blank preview means the page is not running or does not allow being shown in a frame; open it in a new tab.',
        );
      });
    });
    RuleScenario('escapes-the-project-s-text', ({ Given, When, Then }) => {
      Given('a component whose "Use it for" text holds "<script>alert(1)</script>"', () => {
        const file = 'design/components/text-field.md';
        writeFiles(root, {
          [file]: readFileSync(path.join(root, file), 'utf8').replace(
            'A setting typed as text',
            '<script>alert(1)</script> A setting typed as text',
          ),
        });
      });
      When('the board is written', runProject);
      Then('the board holds that text escaped and no script element', () => {
        expect(content(section(doc(), 'components'))).toContain('<script>alert(1)</script>');
        expect(tags(doc(), 'script')).toHaveLength(0);
      });
    });
  });
  Rule('Surface levels are found once and shown in order', ({ RuleScenario }) => {
    const colour = (path: string, n = 0.5): Token => ({
      file: 'design/tokens/color.json',
      path,
      type: 'color',
      value: { colorSpace: 'srgb', components: [n, n, n] },
    });
    const tokensOf = (paths: string[]) =>
      paths.map((p) =>
        colour(p, p === 'color.foreground' ? 0 : p === 'color.background' ? 1 : 0.9),
      );
    const panelsOf = (paths: string[]) =>
      all(parse(palette(tokensOf(paths), new Map(), {}, { text: 4.5, edge: 3 }))).filter(
        (n) => attr(n, 'class') === 'palette-panel',
      );
    RuleScenario('orders-nested-surface-levels-and-picks-the-base', ({ Given, Then, And }) => {
      const tokens = tokensOf([
        'color.surface.overlay',
        'color.surface.base',
        'color.surface.sunken',
        'color.surface.2',
      ]);
      Given(
        'colour tokens "color.surface.overlay", "color.surface.base", "color.surface.sunken" and "color.surface.2"',
        () => {},
      );
      Then(
        'the surface levels are "color.surface.sunken", "color.surface.base", "color.surface.2" and "color.surface.overlay"',
        () => {
          expect(surfaceLevels(tokens).map((t) => t.path)).toEqual([
            'color.surface.sunken',
            'color.surface.base',
            'color.surface.2',
            'color.surface.overlay',
          ]);
        },
      );
      And('the surface is "color.surface.base"', () => {
        expect(projectSurface(tokens)?.path).toBe('color.surface.base');
      });
    });
    RuleScenario(
      'takes-the-bare-surface-first-and-leaves-other-names-alone',
      ({ Given, Then, And }) => {
        const tokens = tokensOf([
          'color.surface',
          'color.surface-raised',
          'color.card',
          'color.surface-text',
          'color.on-surface',
        ]);
        Given(
          'colour tokens "color.surface", "color.surface-raised", "color.card", "color.surface-text" and "color.on-surface"',
          () => {},
        );
        Then(
          'the surface levels are "color.surface", "color.card" and "color.surface-raised"',
          () => {
            expect(surfaceLevels(tokens).map((t) => t.path)).toEqual([
              'color.surface',
              'color.card',
              'color.surface-raised',
            ]);
          },
        );
        And('the surface is "color.surface"', () => {
          expect(projectSurface(tokens)?.path).toBe('color.surface');
        });
      },
    );
    RuleScenario('shows-the-levels-as-a-rising-row-in-each-theme', ({ Given, Then }) => {
      let panels: Element[] = [];
      Given(
        'a palette with "color.background", "color.surface", "color.surface-raised", "color.surface-sunken", "color.foreground" and "color.muted"',
        () => {
          panels = panelsOf([
            'color.background',
            'color.surface',
            'color.surface-raised',
            'color.surface-sunken',
            'color.foreground',
            'color.muted',
          ]);
        },
      );
      Then(
        'each panel has a row of levels "surface-sunken", "background", "surface" and "surface-raised", each filled with its level and naming the contrast of the text and the muted colour on it',
        () => {
          expect(panels.length).toBeGreaterThan(0);
          for (const panel of panels) {
            const levels = all(panel).filter((n) => attr(n, 'class') === 'palette-level');
            expect(levels.map((n) => content(tags(n, 'strong')[0]!))).toEqual([
              'surface-sunken',
              'background',
              'surface',
              'surface-raised',
            ]);
            expect(attr(levels[3]!, 'style')).toContain('background:var(--color-surface-raised)');
            for (const level of levels) {
              expect(content(level)).toMatch(/Text \d+\.\d\d/);
              expect(content(level)).toMatch(/Muted \d+\.\d\d/);
            }
          }
        },
      );
    });
    RuleScenario('keeps-nested-levels-out-of-the-reference-strips', ({ Given, Then }) => {
      let panels: Element[] = [];
      Given(
        'a palette with "color.background", "color.surface.base", "color.surface.raised" and "color.foreground"',
        () => {
          panels = panelsOf([
            'color.background',
            'color.surface.base',
            'color.surface.raised',
            'color.foreground',
          ]);
        },
      );
      Then(
        'no panel has a strip "surface" and its specimen card sits on "var(--color-surface-base)"',
        () => {
          for (const panel of panels) {
            expect(
              all(panel)
                .filter((n) => attr(n, 'class') === 'palette-strip')
                .map(content)
                .join(' '),
            ).not.toContain('surface');
            const card = all(panel).find((n) => attr(n, 'class') === 'palette-card')!;
            expect(attr(card, 'style')).toContain('background:var(--color-surface-base)');
          }
        },
      );
    });
  });
  Rule('The brand board shows the brand at a glance', ({ RuleBackground, RuleScenario }) => {
    const rgb = (n: number) => ({
      $type: 'color',
      $value: { colorSpace: 'srgb', components: [n, n, n] },
    });
    const brief = (name?: string) =>
      `---\nid: brief\n${name ? `name: ${name}\n` : ''}registers: [calm, warm]\nmedia: [web]\naudience: People with notes.\njob: Start using it.\n---\n\n# Brief\n`;
    const board = () =>
      all(section(doc(), 'brand-kit')).find(
        (n) => attr(n, 'class')?.split(' ')[0] === 'brand-board',
      )!;
    const tiles = () => all(board()).filter((n) => attr(n, 'class')?.startsWith('brand-tile'));
    RuleBackground(({ Given, And }) => {
      Given(
        'a project whose brief is named "Lumen" with the registers "calm" and "warm", with "color.background", "color.surface", "color.foreground", "color.primary" and "color.on-primary", a dark theme, "font.display", "font.regular" at 400 and "font.strong" at 700',
        () => {
          root = makeProject({
            'design/swash.json': JSON.stringify({ theme: 'light' }),
            'design/brand/brief.md': brief('Lumen'),
            [tokenFile]: JSON.stringify({
              color: {
                background: rgb(1),
                surface: rgb(0.95),
                foreground: rgb(0),
                primary: rgb(0.2),
                'on-primary': rgb(1),
              },
            }),
            'design/tokens/themes/dark/color.json': JSON.stringify({
              color: { background: rgb(0), foreground: rgb(1) },
            }),
            'design/tokens/font.json': JSON.stringify({
              font: {
                display: { $type: 'fontFamily', $value: ['Georgia', 'serif'] },
                regular: { $type: 'fontWeight', $value: 400 },
                strong: { $type: 'fontWeight', $value: 700 },
              },
            }),
            'design/tokens/radius.json': JSON.stringify({
              radius: { panel: { $type: 'dimension', $value: { value: 1, unit: 'rem' } } },
            }),
          });
        },
      );
      And('the board is written', runProject);
    });
    RuleScenario('takes-the-project-s-corner', ({ Then }) => {
      Then('every brand tile, block and card has a corner of "var(--radius-panel)"', () => {
        expect(attr(board(), 'style')).toContain('--brand-radius:var(--radius-panel)');
        const css = all(doc()).find((n) => n.tagName === 'style')!;
        for (const part of ['.brand-tile{', '.brand-block{', '.brand-card{', '.brand-use{']) {
          const rule = content(css).slice(content(css).indexOf(part)).split('}')[0];
          expect(rule).toContain('border-radius:var(--brand-radius)');
        }
      });
    });
    RuleScenario('shows-the-brand-applied', ({ Then }) => {
      Then(
        'the brand board ends with "App icon", "Browser tab" and "Social card", the icon filled with "var(--color-primary)"',
        () => {
          const applied = all(board()).find((n) => attr(n, 'class') === 'brand-applied')!;
          expect(applied).toBeDefined();
          expect(
            all(applied)
              .filter((n) => n.tagName === 'figcaption')
              .map(content),
          ).toEqual(['App icon', 'Browser tab', 'Social card']);
          expect(
            attr(
              all(applied).find((n) => attr(n, 'class') === 'brand-app-icon')!,
              'style',
            ),
          ).toContain('background:var(--color-primary)');
        },
      );
    });
    RuleScenario('sets-the-name-on-the-ground-on-each-role-and-in-each-theme', ({ Then, And }) => {
      Then(
        'the Brand kit view starts with a brand board whose first tile sets "Lumen" in "var(--font-display)" on "var(--color-background)" in "var(--color-foreground)"',
        () => {
          const view = all(section(doc(), 'brand-kit'));
          expect(
            view.findIndex((n) => attr(n, 'class')?.split(' ')[0] === 'brand-board'),
          ).toBeLessThan(view.findIndex((n) => n.tagName === 'dl'));
          const first = tiles()[0]!;
          expect(attr(first, 'style')).toBe(
            'background:var(--color-background);color:var(--color-foreground)',
          );
          const mark = all(first).find((n) => attr(n, 'class') === 'brand-mark')!;
          expect(content(mark)).toBe('Lumen');
          expect(attr(mark, 'style')).toBe('font-family:var(--font-display)');
        },
      );
      And('a tile sets "Lumen" on "var(--color-primary)" in "var(--color-on-primary)"', () => {
        expect(
          tiles().some(
            (t) =>
              attr(t, 'style') ===
                'background:var(--color-primary);color:var(--color-on-primary)' &&
              content(t).includes('Lumen'),
          ),
        ).toBe(true);
      });
      And('a tile sets "Lumen" with "data-theme" "dark"', () => {
        expect(
          tiles().some((t) => attr(t, 'data-theme') === 'dark' && content(t).includes('Lumen')),
        ).toBe(true);
      });
    });
    RuleScenario('sizes-the-colour-blocks-by-role', ({ Then, And }) => {
      const blocks = () => all(board()).filter((n) => attr(n, 'class') === 'brand-block-name');
      Then(
        'the brand board\'s colour strip has blocks "background", "surface", "foreground" and "primary", in that order',
        () => {
          expect(blocks().map(content)).toEqual(['background', 'surface', 'foreground', 'primary']);
        },
      );
      And('the block "background" grows more than the block "primary"', () => {
        const grow = (name: string) =>
          Number(
            /flex-grow:([\d.]+)/.exec(
              attr(
                all(board()).find(
                  (b) => attr(b, 'class') === 'brand-block' && content(b).startsWith(name),
                )!,
                'style',
              ) ?? '',
            )?.[1],
          );
        expect(grow('background')).toBeGreaterThan(grow('primary'));
      });
    });
    RuleScenario('shows-each-weight-of-the-display-face-and-the-registers', ({ Then, And }) => {
      Then(
        'the brand board sets "AaBbCcDdEe" in "var(--font-display)" at "var(--font-regular)" and "var(--font-strong)", labelled "regular" and "strong"',
        () => {
          const samples = all(board()).filter((n) => attr(n, 'class') === 'brand-weight');
          expect(samples.map((n) => attr(n, 'style'))).toEqual([
            'font-family:var(--font-display);font-weight:var(--font-regular)',
            'font-family:var(--font-display);font-weight:var(--font-strong)',
          ]);
          expect(samples.map(content)).toEqual(['AaBbCcDdEe', 'AaBbCcDdEe']);
          const labels = all(board()).filter((n) => attr(n, 'class') === 'brand-weight-name');
          expect(labels.map(content)).toEqual(['regular', 'strong']);
        },
      );
      And('it names the registers "calm" and "warm"', () => {
        const registers = all(board()).filter((n) => attr(n, 'class') === 'brand-register');
        expect(registers.map(content)).toEqual(['calm', 'warm']);
      });
    });
    RuleScenario('draws-the-logo-in-each-on-colour', ({ Given, When, Then }) => {
      Given('the file "design/brand/logo.svg"', () => {
        writeFiles(root, {
          'design/brand/logo.svg':
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10"/></svg>',
        });
      });
      When('the board is written', runProject);
      Then(
        'each tile\'s mark is a mask of the logo written in as a "data:image/svg+xml" address, filled with the tile\'s text colour, labelled "Lumen"',
        () => {
          for (const tile of tiles()) {
            const mark = all(tile).find((n) => attr(n, 'class') === 'brand-mark brand-logo')!;
            expect(attr(mark, 'role')).toBe('img');
            expect(attr(mark, 'aria-label')).toBe('Lumen');
            expect(attr(mark, 'style')).toContain('mask:url("data:image/svg+xml,');
            expect(attr(mark, 'style')).toContain(encodeURIComponent('viewBox="0 0 10 10"'));
            expect(attr(mark, 'style')).toContain('background:currentColor');
          }
        },
      );
    });
    RuleScenario('says-how-to-add-a-mark', ({ Given, When, Then }) => {
      Given('a brief with no name and no logo', () => {
        writeFiles(root, { 'design/brand/brief.md': brief() });
      });
      When('the board is written', runProject);
      Then(
        'the tiles hold "Aa" and the board says "Add a name to the brief, or design/brand/logo.svg, to show the mark here."',
        () => {
          for (const tile of tiles()) expect(content(tile)).toContain('Aa');
          expect(content(board())).toContain(
            'Add a name to the brief, or design/brand/logo.svg, to show the mark here.',
          );
        },
      );
    });
  });
  Rule('Empty views say what fills them', ({ RuleScenarioOutline }) => {
    RuleScenarioOutline('says-what-is-missing', ({ Given, When, Then }, variables) => {
      const v = variables as Record<string, string>;
      Given('a project with tokens only', () => {
        root = setup();
      });
      When('the board is written', runProject);
      Then('the <view> view says "<message>"', () => {
        const ids: Record<string, string> = {
          Components: 'components',
          Pages: 'pages',
          'Brand kit': 'brand-kit',
          Layouts: 'layouts',
          Directions: 'directions',
          Work: 'work',
        };
        expect(content(section(doc(), ids[v.view ?? '']!))).toContain(v.message);
      });
    });
  });
  Rule('The board shows the work views', ({ RuleBackground, RuleScenario }) => {
    RuleBackground(({ Given, And }) => {
      Given(
        'a project with tokens, the layouts "grid-first" and "list-first" with "list-first" chosen by the decision "pick-list", the directions "calm" and "bold", and a build artifact "home-build"',
        () => {
          root = copySample('app-settings');
          rmSync(path.join(root, 'design/work'), { recursive: true, force: true });
          rmSync(path.join(root, 'design/feedback'), { recursive: true, force: true });
          const files: Record<string, string> = {};
          for (const [id, stage, decision] of [
            ['grid-first', 'layout', ''],
            ['list-first', 'layout', 'pick-list'],
            ['calm', 'direction', ''],
            ['bold', 'direction', ''],
            ['home-build', 'build', ''],
          ]) {
            files[`design/work/${id}/manifest.json`] = JSON.stringify({
              id,
              stage,
              medium: 'app',
              canvas: 'desktop',
              ...(stage === 'direction' ? { aesthetic: 'japandi', lens: 'paper-tooth' } : {}),
              ...(decision ? { decision } : {}),
            });
            files[`design/work/${id}/index.html`] =
              '<html><head></head><body><h1 data-swash-id="title">Title</h1></body></html>';
          }
          const source = readFileSync(
            path.join(root, 'design/decisions/layout-everyone-and-you.md'),
            'utf8',
          );
          files['design/decisions/pick-list.md'] = source.replaceAll(
            'layout-everyone-and-you',
            'pick-list',
          );
          writeFiles(root, files);
        },
      );
      And('the board is written', async () => {
        await runProject();
        if (error instanceof Error) throw error;
      });
    });
    const view = (id: string) => content(section(doc(), id));
    const note = (id: string, status: string, target: string, before = false) => {
      const files: Record<string, string> = {
        [`design/feedback/${id}.md`]: `---\nid: ${id}\ndate: 2026-12-03\nstatus: ${status}\ntarget: ${target}\n${status === 'accepted' ? 'accepted: 2026-12-03\n' : ''}---\n\n## Note\n\nPlease change this.\n${status !== 'open' ? '\n## Change\n\nChanged it.\n' : ''}`,
      };
      if (before || status === 'accepted')
        files[`design/feedback/${id}.before.html`] =
          '<html><head><link rel="stylesheet" href="style.css"></head><body>Before</body></html>';
      writeFiles(root, files);
    };
    RuleScenario('shows-the-chosen-layout-first-with-its-decision', ({ Then, And }) => {
      Then('the Layouts view shows "list-first" then "grid-first"', () => {
        expect(view('layouts').indexOf('list-first')).toBeLessThan(
          view('layouts').indexOf('grid-first'),
        );
      });
      And('"list-first" is marked "Chosen" with the decision "pick-list" and its reason', () => {
        expect(view('layouts')).toContain('Chosen by pick-list');
        expect(tags(section(doc(), 'layouts'), 'details')).toHaveLength(1);
        expect(view('layouts')).toMatch(/Why[^]*The brief/);
      });
      And('"grid-first" is marked "Not chosen"', () => {
        expect(view('layouts')).toContain('Not chosen');
      });
      And(
        'each is previewed from "../work/<id>/index.html" at its canvas width, with a link to open it',
        () => {
          const v = section(doc(), 'layouts');
          expect(tags(v, 'iframe').map((f) => attr(f, 'src'))).toEqual([
            '../work/list-first/index.html',
            '../work/grid-first/index.html',
          ]);
          expect(tags(v, 'a').map((a) => [content(a), attr(a, 'href')])).toEqual([
            ['Open in a new tab', '../work/list-first/index.html'],
            ['Review', 'review/list-first.html'],
            ['Open in a new tab', '../work/grid-first/index.html'],
            ['Review', 'review/grid-first.html'],
          ]);
        },
      );
    });
    RuleScenario('shows-directions-with-their-aesthetic', ({ Then }) => {
      Then(
        'the Directions view shows "bold" and "calm", each with its aesthetic, marked "Not chosen"',
        () => {
          for (const x of ['bold', 'calm', 'japandi', 'Not chosen'])
            expect(view('directions')).toContain(x);
        },
      );
    });
    RuleScenario('shows-each-artifact-in-one-view-only', ({ Then, And }) => {
      Then('"home-build" is shown in the Work view only', () => {
        expect(view('work')).toContain('home-build');
        expect(view('layouts')).not.toContain('home-build');
        expect(view('directions')).not.toContain('home-build');
      });
      And('no layout or direction is shown in the Work view', () => {
        for (const x of ['list-first', 'grid-first', 'bold', 'calm'])
          expect(view('work')).not.toContain(x);
      });
    });
    RuleScenario('shows-a-changed-note-before-and-after', ({ Given, When, Then, And }) => {
      Given(
        'a changed note "tighter-heading" on the element "title" of "list-first", with its before copy',
        () => {
          note('tighter-heading', 'changed', '{ artifact: list-first, element: title }', true);
        },
      );
      When('the board is written', runProject);
      Then(
        'the Work view shows the note\'s words, its change and its target "list-first \u00b7 title"',
        () => {
          for (const x of ['Please change this.', 'Changed it.', 'list-first \u00b7 title'])
            expect(view('work')).toContain(x);
        },
      );
      And('the copy\'s stylesheet "style.css" is linked as "../work/list-first/style.css"', () => {
        expect(attr(tags(section(doc(), 'work'), 'iframe')[0]!, 'srcdoc')).toContain(
          'href="../work/list-first/style.css"',
        );
      });
      And('its After preview is "../work/list-first/index.html"', () => {
        expect(tags(section(doc(), 'work'), 'iframe').map((f) => attr(f, 'src'))).toContain(
          '../work/list-first/index.html',
        );
      });
    });
    RuleScenario('shows-an-open-note-with-only-its-current-page', ({ Given, When, Then }) => {
      Given(
        'an open note "bigger-cta" on the route "/" and the selector ".cta", and a file "index.html"',
        () => {
          note('bigger-cta', 'open', '{ route: /, selector: ".cta" }');
          writeFiles(root, { 'index.html': '<p>Home</p>' });
        },
      );
      When('the board is written', runProject);
      Then(
        'the Work view shows "bigger-cta" with one preview, labelled "Now", of "../../index.html"',
        () => {
          expect(view('work')).toContain('Now');
          expect(tags(section(doc(), 'work'), 'iframe').map((f) => attr(f, 'src'))).toContain(
            '../../index.html',
          );
        },
      );
    });
    RuleScenario('leaves-accepted-notes-off-the-board', ({ Given, When, Then }) => {
      Given('an accepted note "done-already" on the element "title" of "list-first"', () => {
        note('done-already', 'accepted', '{ artifact: list-first, element: title }');
      });
      When('the board is written', runProject);
      Then('the Work view does not show "done-already"', () => {
        expect(view('work')).not.toContain('done-already');
      });
    });
    RuleScenario('says-when-a-route-serves-no-project-file', ({ Given, When, Then }) => {
      Given('an open note "faster-search" on the route "/search" and the selector "input"', () => {
        note('faster-search', 'open', '{ route: /search, selector: input }');
      });
      When('the board is written', runProject);
      Then(
        'the Work view says "The screen at /search is not a file in the project; open the running page."',
        () => {
          expect(view('work')).toContain(
            'The screen at /search is not a file in the project; open the running page.',
          );
        },
      );
    });
  });
  Rule('The page list is checked', ({ RuleScenarioOutline }) => {
    RuleScenarioOutline(
      'names-the-field-of-a-bad-page-entry',
      ({ Given, When, Then }, variables) => {
        const v = variables as Record<string, string>;
        Given('a project whose swash.json lists a page where <problem>', () => {
          root = setup();
          const page: Record<string, unknown> = {
            id: 'home',
            title: 'Home',
            url: 'http://localhost/',
            widths: [390],
          };
          let pages = [page];
          switch (v.problem) {
            case 'it has both a url and a file':
              page.file = 'site/index.html';
              writeFiles(root, { 'site/index.html': 'home' });
              break;
            case 'its url is "https://example.com/"':
              page.url = 'https://example.com/';
              break;
            case 'its file does not exist':
              delete page.url;
              page.file = 'missing.html';
              break;
            case 'it has no widths and swash.json names no known medium':
              delete page.widths;
              break;
            case 'its id is used twice':
              pages = [page, { ...page }];
              break;
            case 'it has an unknown field "screenshot"':
              page.screenshot = 'x';
              break;
          }
          writeFiles(root, { 'design/swash.json': JSON.stringify({ pages }) });
        });
        When('the project is checked', runCheck);
        Then('it fails with a problem in "design/swash.json" at "<field>"', () => {
          expect(error).toBeInstanceOf(DesignFolderError);
          expect((error as DesignFolderError).problems).toEqual(
            expect.arrayContaining([
              expect.objectContaining({ file: 'design/swash.json', field: v.field }),
            ]),
          );
        });
      },
    );
  });
  Rule('A stale board fails the check', ({ RuleScenario }) => {
    const stale = () => {
      const finding = verdict.findings.find(
        (f) =>
          f.ruleId === 'generated-files-current' &&
          'file' in f.location &&
          f.location.file === BOARD_FILE,
      );
      expect(finding?.message).toBe('is stale: it does not match design/; run the board tool');
      expect(finding?.location).toMatchObject({ file: BOARD_FILE, line: 1 });
    };
    RuleScenario('reports-a-board-left-behind-by-a-token-change', ({ Given, When, Then }) => {
      Given('a project with a written board whose colour token then changes', async () => {
        root = setup();
        await runProject();
        writeFiles(root, { [tokenFile]: token(0) });
      });
      When('the project is checked', runCheck);
      Then(
        'there is a "generated-files-current" finding at line 1 of "design/board/index.html" saying "is stale: it does not match design/; run the board tool"',
        stale,
      );
    });
    RuleScenario('reports-a-board-left-behind-by-a-component-change', ({ Given, When, Then }) => {
      Given('a project with a written board whose component entry then changes', async () => {
        root = copySample('app-settings');
        await runProject();
        const file = 'design/components/text-field.md';
        writeFiles(root, {
          [file]: readFileSync(path.join(root, file), 'utf8').replace(
            'A setting typed',
            'A changed setting typed',
          ),
        });
      });
      When('the project is checked', runCheck);
      Then(
        'there is a "generated-files-current" finding at line 1 of "design/board/index.html" saying "is stale: it does not match design/; run the board tool"',
        stale,
      );
    });
    RuleScenario('lists-a-current-board-as-read', ({ Given, When, Then, And }) => {
      Given('a project with its CSS projected and its board written', async () => {
        root = setup();
        await projectTool.run({}, root);
        await runProject();
      });
      When('the project is checked', runCheck);
      Then(
        'the coverage lists "design/board/index.html" as read with the format "generated-board"',
        coverage,
      );
      And('there is no "generated-files-current" finding', current);
    });
  });
  Rule('The board tool writes the stress pages of each saved page', ({ RuleScenario }) => {
    const KINDS: StressCase[] = ['long', 'empty', 'translated', 'rtl'];
    const PAGE =
      '<!doctype html><html lang="en"><body><p data-swash-sample>Hello there</p></body></html>';
    const stressPage = (kind: StressCase) => `design/board/stress/home/${kind}.html`;
    const savedPage = () =>
      makeProject({
        'design/swash.json': JSON.stringify({
          pages: [{ id: 'home', title: 'Home', file: 'index.html', widths: [390] }],
        }),
        [tokenFile]: token(1),
        'index.html': PAGE,
      });
    let first: BoardResult;
    RuleScenario('writes-the-four-stress-pages-of-a-saved-page', ({ Given, When, Then, And }) => {
      Given(
        'a project with tokens and a saved page "home" at "index.html" in its page list',
        () => {
          root = savedPage();
        },
      );
      When('the board is written twice', async () => {
        first = await writeBoard(root);
        await runProject();
      });
      Then(
        '"design/board/stress/home/" holds "long.html", "empty.html", "translated.html" and "rtl.html", each the page with that stress after the generated-file header',
        async () => {
          const fits = (await loadShippedRules()).find((r) => r.record.id === 'content-fits');
          const params = fits?.record.params as StressParams;
          for (const kind of KINDS) {
            expect(first.written).toContain(stressPage(kind));
            const [header, , ...page] = read(root, stressPage(kind)).split('\n');
            expect(header).toBe(BOARD_HEADER);
            // The page has no relative address, so the stressed page is written as stress makes it.
            expect(page.join('\n')).toBe(stress(PAGE, kind, params, seededRandom(0)));
          }
        },
      );
      And('the second run lists the four as unchanged', () => {
        expect(result.unchanged).toEqual(expect.arrayContaining(KINDS.map(stressPage)));
      });
    });
    RuleScenario(
      'removes-the-stress-pages-of-a-page-taken-off-the-list',
      ({ Given, When, Then }) => {
        Given('a project with a written board for a saved page "home"', async () => {
          root = savedPage();
          await runProject();
        });
        When('"home" is taken off the page list and the board is written', async () => {
          writeFiles(root, { 'design/swash.json': '{}' });
          await runProject();
        });
        Then('the four stress pages of "home" are removed', () => {
          expect(result.removed).toEqual(expect.arrayContaining(KINDS.map(stressPage)));
          for (const kind of KINDS)
            expect(existsSync(path.join(root, stressPage(kind)))).toBe(false);
        });
      },
    );
  });
});
