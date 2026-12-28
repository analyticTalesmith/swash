/* eslint-disable @typescript-eslint/no-non-null-assertion */
// From ../prism tests/features/tune.test.ts at e84c223, with the pages written by the board tool and the check
// run by the checks module's tool. The @system rules run in tune-in-a-browser.test.ts.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describeFeature, loadFeatureFromText } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import {
  affected,
  choices,
  rolePairs,
  saved,
  scale,
  tier,
  type Change,
  type TuneToken,
} from '../../src/tune/tune';
import { BOARD_HEADER } from '@swash/design';
import { projectTool } from '@swash/system';
import { kitComponents, kitStyle } from '../../src/board/kitComponents';
import { checkProject, makeProject, REPO, writeBoard } from '../support';

const feature = loadFeatureFromText(
  (
    readFileSync(path.join(REPO, 'specs/features/tune.feature'), 'utf8').split(
      '  Rule: Contrast is shown live',
    )[0] ?? ''
  ).replace(/^ {2}Rule:.*\r?\n/gm, ''),
);
const colour = (path: string, value: unknown): TuneToken => ({
  path,
  value,
  type: 'color',
  group: 'color',
  variable: `--${path.replaceAll('.', '-')}`,
});
describeFeature(feature, ({ Scenario }) => {
  const colours = JSON.stringify({
    color: { $type: 'color', text: { $value: { colorSpace: 'srgb', components: [0, 0, 0] } } },
  });
  const written = async (extra: Record<string, string>) => {
    const root = makeProject({
      'design/swash.json': '{}',
      'design/tokens/color.json': colours,
      ...extra,
    });
    await writeBoard(root);
    return (file: string) => readFileSync(path.join(root, file), 'utf8');
  };
  Scenario(
    'writes-the-brand-kit-page-and-a-tune-copy-of-each-saved-page',
    ({ Given, When, Then, And }) => {
      let read: (file: string) => string;
      let extra: Record<string, string> = {};
      Given(
        'a project with token files and a saved page "home" at "index.html" in its page list',
        () => {
          extra = {
            'design/swash.json': JSON.stringify({
              pages: [{ id: 'home', title: 'Home', file: 'index.html', widths: [390, 1280] }],
            }),
            'index.html': '<!doctype html><html><body><p>Home</p></body></html>',
          };
        },
      );
      When('the board is written', async () => {
        read = await written(extra);
      });
      Then(
        '"design/board/kit.html" and "design/board/tune/home.html" are written with the generated-file header',
        () => {
          for (const file of ['design/board/kit.html', 'design/board/tune/home.html'])
            expect(read(file).startsWith(BOARD_HEADER)).toBe(true);
        },
      );
      And(
        'each holds one classic inline script with the token files as data and no "fetch"',
        () => {
          for (const file of ['design/board/kit.html', 'design/board/tune/home.html']) {
            const html = read(file);
            const scripts = [...html.matchAll(/<script\b([^>]*)>/g)];
            expect(scripts).toHaveLength(1);
            expect(scripts[0]?.[1]).toBe('');
            expect(html).toContain('"design/tokens/color.json"');
            expect(html).not.toMatch(/bfetch\(/);
          }
        },
      );
      And(
        'the board links "Open the brand kit" to "kit.html" and the page "home" links "Tune" to "tune/home.html"',
        () => {
          const board = read('design/board/index.html');
          expect(board).toContain('<a href="kit.html">Open the brand kit</a>');
          expect(board).toContain('<a href="tune/home.html">Tune</a>');
        },
      );
    },
  );
  /** The body of one kit page section, by id. */
  const kitSection = (html: string, id: string) =>
    html.split(`<section id="${id}">`)[1]?.split('</section>')[0] ?? '';
  const dimension = (name: string) =>
    JSON.stringify({ [name]: { $type: 'dimension', '1': { $value: { value: 1, unit: 'rem' } } } });
  Scenario(
    'the-brand-kit-page-is-the-guidelines-document-and-lists-the-tokens',
    ({ Given, When, Then, And }) => {
      let read: (file: string) => string;
      let extra: Record<string, string> = {};
      Given('a project with colour, font and space tokens', () => {
        extra = {
          'design/tokens/font.json': JSON.stringify({
            font: { body: { $type: 'fontFamily', $value: ['Inter', 'sans-serif'] } },
          }),
          'design/tokens/space.json': dimension('space'),
        };
      });
      When('the board is written', async () => {
        read = await written(extra);
      });
      Then(
        '"design/board/kit.html" has the sections "cover", "voice", "logo", "colour", "type", "pictures", "components", "mediums" and "approval", in that order, each linked from its header',
        () => {
          const html = read('design/board/kit.html');
          const ids = [...html.matchAll(/<section id="([^"]+)"/g)].map((m) => m[1]);
          expect(ids).toEqual([
            'cover',
            'voice',
            'logo',
            'colour',
            'type',
            'pictures',
            'components',
            'mediums',
            'approval',
          ]);
          const tabs = html.split('<div class="kit-contents"')[1]?.split('</div>')[0] ?? '';
          expect([...tabs.matchAll(/href="#([^"]+)"/g)].map((m) => m[1])).toEqual(ids);
        },
      );
      And('it holds the brand board and the tune panel', () => {
        const html = read('design/board/kit.html');
        expect(html).toContain('class="brand-board');
        expect(html).toContain('<aside id="swash-tune" popover="manual"');
      });
      And(
        '"colour" shows each colour as a swatch, "type" lists "font" and "components" lists "space", each in a collapsed detail',
        () => {
          const html = read('design/board/kit.html');
          const groups = (id: string) =>
            [...kitSection(html, id).matchAll(/<h3>([^<]+)<\/h3><div class="token-grid">/g)].map(
              (m) => m[1],
            );
          expect(kitSection(html, 'colour')).toContain('class="guide-colour"');
          expect(groups('type')).toEqual(['font']);
          expect(groups('components')).toEqual(['space']);
        },
      );
    },
  );
  Scenario(
    'a-part-with-no-tokens-says-what-to-add-and-other-tokens-follow-the-components',
    ({ Given, When, Then, And }) => {
      let html = '';
      let extra: Record<string, string> = {};
      Given('a project with colour and motion tokens', () => {
        extra = { 'design/tokens/motion.json': dimension('motion') };
      });
      When('the board is written', async () => {
        html = (await written(extra))('design/board/kit.html');
      });
      Then('"type" says "No type tokens yet. Add design/tokens/font.json."', () => {
        expect(kitSection(html, 'type')).toContain(
          'No type tokens yet. Add design/tokens/font.json.',
        );
      });
      And('the section "components" lists "motion"', () => {
        expect(kitSection(html, 'components')).toContain('<h3>motion</h3>');
      });
    },
  );
  Scenario('removes-a-tune-page-left-by-an-older-version', ({ Given, When, Then }) => {
    let root = '';
    let removed: string[] = [];
    Given(
      'a project with a written board holding a generated "design/board/tune.html"',
      async () => {
        root = makeProject({ 'design/swash.json': '{}', 'design/tokens/color.json': colours });
        await writeBoard(root);
        writeFileSync(
          path.join(root, 'design/board/tune.html'),
          `${BOARD_HEADER}
<p>old</p>
`,
        );
      },
    );
    When('the board is written', async () => {
      removed = (await writeBoard(root)).removed;
    });
    Then('"design/board/tune.html" is removed', () => {
      expect(removed).toContain('design/board/tune.html');
    });
  });
  Scenario('a-review-copy-offers-the-tune-panel', ({ Given, When, Then }) => {
    let read: (file: string) => string;
    Given('a project with an artifact "layout-a" in "design/work"', () => {});
    When('the board is written', async () => {
      read = await written({
        'design/work/layout-a/index.html':
          '<!doctype html><html><body><main>A</main></body></html>',
      });
    });
    Then(
      '"design/board/review/layout-a.html" holds the Tune panel and a "Tune" button on the review toolbar',
      () => {
        const html = read('design/board/review/layout-a.html');
        expect(html).toContain('<aside id="swash-tune" popover="manual"');
        expect(html).toContain('"start":"closed"');
        expect(html).toContain('id="swash-review-tune" aria-label="Tune"');
      },
    );
  });
  Scenario('each-token-gets-the-control-its-tier-allows', ({ Given, When, Then, And }) => {
    let tokens: TuneToken[] = [];
    Given(
      '"color.teal.600" with a value, "color.primary" pointing at it and "color.button-fill" pointing at "color.primary"',
      () => {
        tokens = [
          colour('color.teal.600', {}),
          colour('color.primary', '{color.teal.600}'),
          colour('color.button-fill', '{color.primary}'),
        ];
      },
    );
    When('the tune panel lists the colour tokens', () => {});
    Then('"color.teal.600" is a reference token with lightness, chroma and hue sliders', () => {
      expect(tier(tokens[0]!, tokens)).toBe('reference');
    });
    And(
      '"color.primary" is a semantic token and "color.button-fill" a component token, each with a pick and no slider',
      () => {
        expect(tokens.slice(1).map((t) => tier(t, tokens))).toEqual(['semantic', 'component']);
      },
    );
  });
  Scenario('a-pick-cannot-make-a-cycle', ({ Given, When, Then }) => {
    let tokens: TuneToken[] = [];
    let result: TuneToken[] = [];
    Given('"color.focus" pointing at "color.link"', () => {
      tokens = [
        colour('color.link', {}),
        colour('color.focus', '{color.link}'),
        colour('color.other', {}),
      ];
    });
    When('the pick for "color.link" is listed', () => {
      result = choices(tokens[0]!, tokens);
    });
    Then('it lists the other colour tokens except "color.link" and "color.focus"', () => {
      expect(result.map((t) => t.path)).toEqual(['color.other']);
    });
  });
  Scenario('a-move-changes-every-token-that-points-at-it', ({ Given, When, Then }) => {
    let tokens: TuneToken[] = [];
    let result: TuneToken[] = [];
    Given('"color.primary" and "color.focus" both reaching "color.teal.600"', () => {
      tokens = [
        colour('color.teal.600', {}),
        colour('color.primary', '{color.teal.600}'),
        colour('color.focus', '{color.primary}'),
      ];
    });
    When('the hue of "color.teal.600" moves', () => {
      result = affected(tokens, 'color.teal.600');
    });
    Then(
      'the custom properties of "color.teal.600", "color.primary" and "color.focus" all change on the root',
      () => {
        expect(result.map((t) => t.variable)).toEqual([
          '--color-teal-600',
          '--color-primary',
          '--color-focus',
        ]);
      },
    );
  });
  Scenario('scale-moves-a-whole-dimension-group', ({ Given, When, Then }) => {
    let tokens: TuneToken[] = [];
    let result: TuneToken[] = [];
    Given('space tokens of 0.25rem, 0.5rem and 1rem', () => {
      tokens = [0.25, 0.5, 1].map((value, i) => ({
        path: `space.${i}`,
        type: 'dimension',
        group: 'space',
        variable: `--space-${i}`,
        value: { value, unit: 'rem' },
      }));
    });
    When("the space group's Scale is set to 2", () => {
      result = scale(tokens, 'space', 2);
    });
    Then('they become 0.5rem, 1rem and 2rem', () => {
      expect(result.map((t) => t.value)).toEqual([
        { value: 0.5, unit: 'rem' },
        { value: 1, unit: 'rem' },
        { value: 2, unit: 'rem' },
      ]);
    });
  });
  Scenario(
    'pairs-each-role-with-its-on-colour-and-the-ground-with-the-text',
    ({ Given, When, Then, And }) => {
      let tokens: TuneToken[] = [];
      let result: ReturnType<typeof rolePairs>;
      Given(
        '"color.background", "color.foreground", "color.primary", "color.on-primary" and "color.teal.600"',
        () => {
          tokens = [
            'color.teal.600',
            'color.primary',
            'color.on-primary',
            'color.background',
            'color.foreground',
          ].map((p) => colour(p, {}));
        },
      );
      When('the colour group is listed', () => {
        result = rolePairs(tokens);
      });
      Then(
        'it starts with the pairs "background" (with "color.foreground") and "primary" (with "color.on-primary")',
        () => {
          expect(result.pairs.map((p) => [p.name, p.role.path, p.on.path])).toEqual([
            ['background', 'color.background', 'color.foreground'],
            ['primary', 'color.primary', 'color.on-primary'],
          ]);
        },
      );
      And('"color.teal.600" is listed after them, under "Other colours"', () => {
        expect(result.rest.map((t) => t.path)).toEqual(['color.teal.600']);
      });
    },
  );
  const files = {
    'design/tokens/color.json': {
      color: {
        $type: 'color',
        teal: { '600': { $value: { colorSpace: 'srgb', components: [0, 0.5, 0.5] } } },
        background: { $value: { colorSpace: 'oklch', components: [0.98, 0.01, 80] } },
      },
    },
    'design/tokens/space.json': {
      space: {
        $type: 'dimension',
        '4': { $value: { value: 1, unit: 'rem' } },
        '5': { $value: { value: 2, unit: 'rem' } },
      },
    },
  };
  const change = (
    theme: string,
    path: string,
    group: string,
    type: string,
    from: unknown,
    to: unknown,
  ): Change => ({
    theme,
    path,
    group,
    type,
    from,
    to,
  });
  Scenario(
    'saved-changes-become-whole-token-files-their-css-and-a-note',
    ({ Given, When, Then, And }) => {
      let kept: Change[] = [];
      let result: ReturnType<typeof saved>;
      Given(
        'the hue of "color.teal.600" moved and "space.4" scaled, saved at 14:05 on 2026-12-05',
        () => {
          kept = [
            change(
              'light',
              'color.teal.600',
              'color',
              'color',
              files['design/tokens/color.json'].color.teal['600'].$value,
              {
                colorSpace: 'oklch',
                components: [0.55, 0.1, 30],
              },
            ),
            change(
              'light',
              'space.4',
              'space',
              'dimension',
              { value: 1, unit: 'rem' },
              { value: 1.5, unit: 'rem' },
            ),
          ];
        },
      );
      When('the files to save are worked out', () => {
        result = saved(files, kept, 'light', {}, new Date(2026, 11, 5, 14, 5));
      });
      Then(
        'they are "tokens/color.json" and "tokens/space.json" with only those values changed, the projected files under "css/", and "work/tune-2026-12-05-1405/tune.md"',
        () => {
          expect(result.id).toBe('tune-2026-12-05-1405');
          expect(Object.keys(result.files).filter((f) => !f.startsWith('css/'))).toEqual([
            'tokens/color.json',
            'tokens/space.json',
            'work/tune-2026-12-05-1405/tune.md',
          ]);
          expect(result.files['css/index.css']).toBeDefined();
          expect(result.files['css/space.css']).toContain('1.5rem');
          const colour = JSON.parse(
            result.files['tokens/color.json']!,
          ) as (typeof files)['design/tokens/color.json'];
          expect(colour.color.teal['600'].$value).toEqual({
            colorSpace: 'oklch',
            components: [0.55, 0.1, 30],
          });
          expect(colour.color.background).toEqual(
            files['design/tokens/color.json'].color.background,
          );
          const space = JSON.parse(
            result.files['tokens/space.json']!,
          ) as (typeof files)['design/tokens/space.json'];
          expect(space.space['4'].$value).toEqual({ value: 1.5, unit: 'rem' });
          expect(space.space['5']).toEqual(files['design/tokens/space.json'].space['5']);
        },
      );
      And('"tune.md" lists both changes with their old and new values', () => {
        expect(result.files['work/tune-2026-12-05-1405/tune.md']).toContain(
          '- color.teal.600: srgb(0 0.5 0.5) → oklch(0.55 0.1 30)',
        );
        expect(result.files['work/tune-2026-12-05-1405/tune.md']).toContain(
          '- space.4: 1rem → 1.5rem',
        );
      });
    },
  );
  Scenario('the-saved-css-is-what-the-project-tool-writes', ({ Given, When, Then }) => {
    let root = '';
    let found: { ruleId: string; location: unknown }[] = [];
    Given('a project whose "color.teal.600" hue was moved and saved', async () => {
      root = makeProject({
        'design/swash.json': '{}',
        'design/tokens/color.json': JSON.stringify(files['design/tokens/color.json']),
        'design/tokens/space.json': JSON.stringify(files['design/tokens/space.json']),
      });
      await projectTool.run({}, root);
      const out = saved(
        files,
        [
          change('light', 'color.teal.600', 'color', 'color', undefined, {
            colorSpace: 'oklch',
            components: [0.55, 0.1, 30],
          }),
        ],
        'light',
        {},
        new Date(2026, 11, 5, 14, 5),
      ).files;
      for (const [file, text] of Object.entries(out))
        if (!file.startsWith('work/')) writeFileSync(path.join(root, 'design', file), text);
    });
    When('the project is checked', async () => {
      const verdict = await checkProject(root);
      found = verdict.findings;
    });
    Then('there is no "generated-files-current" finding for "design/css/"', () => {
      const stale = found.filter(
        (f) =>
          f.ruleId === 'generated-files-current' &&
          (f.location as { file: string }).file.startsWith('design/css/'),
      );
      expect(stale).toEqual([]);
    });
  });
  Scenario(
    'a-change-in-an-extra-theme-is-saved-as-that-theme-s-override',
    ({ Given, When, Then }) => {
      let kept: Change[] = [];
      let result: ReturnType<typeof saved>;
      Given('the dark theme is chosen and "color.background" moved', () => {
        kept = [
          change('dark', 'color.background', 'color', 'color', undefined, {
            colorSpace: 'oklch',
            components: [0.2, 0.01, 70],
          }),
        ];
      });
      When('the files to save are worked out', () => {
        result = saved(files, kept, 'light', {}, new Date(2026, 11, 5, 14, 5));
      });
      Then(
        'they hold "tokens/themes/dark/color.json" with the new value and not "tokens/color.json"',
        () => {
          expect(Object.keys(result.files).filter((f) => f.startsWith('tokens/'))).toEqual([
            'tokens/themes/dark/color.json',
          ]);
          expect(JSON.parse(result.files['tokens/themes/dark/color.json']!)).toEqual({
            color: {
              background: {
                $type: 'color',
                $value: { colorSpace: 'oklch', components: [0.2, 0.01, 70] },
              },
            },
          });
        },
      );
    },
  );
  const drawn = (paths: string[], themes = ['light']) =>
    kitComponents(
      paths.map((p) => ({
        file: 'design/tokens/color.json',
        path: p,
        type: 'color',
        value: { colorSpace: 'srgb', components: [0, 0, 0] },
      })),
      themes,
      {},
      [],
    );
  const ROLES = [
    'color.primary',
    'color.on-primary',
    'color.background',
    'color.foreground',
    'color.border',
    'color.danger',
  ];
  Scenario('draws-the-standard-set-from-the-colour-roles', ({ Given, When, Then, And }) => {
    let html = '';
    Given(
      'colour tokens "color.primary", "color.on-primary", "color.background", "color.foreground", "color.border" and "color.danger"',
      () => {},
    );
    When('the components are drawn', () => {
      html = drawn(ROLES);
    });
    Then(
      'there is a figure for each of "Button", "Field", "Switch", "Tabs", "Alert", "Card" and "Table", in that order',
      () => {
        expect(
          [...html.matchAll(/<figure class="kit-component"[^>]*><figcaption><strong>([^<]+)/g)].map(
            (m) => m[1],
          ),
        ).toEqual(['Button', 'Field', 'Switch', 'Tabs', 'Alert', 'Card', 'Table']);
      },
    );
    And('the button shows "Default", "Hover", "Focus", "Pressed" and "Disabled"', () => {
      const button = html.split('data-component="field"')[0] ?? '';
      const names = [...button.matchAll(/kit-state-name">([^<]+)/g)].map((m) => m[1]);
      expect(names.slice(0, 5)).toEqual(['Default', 'Hover', 'Focus', 'Pressed', 'Disabled']);
    });
    And('the button\'s caption names "color.primary" and "color.on-primary"', () => {
      const caption =
        /data-component="button"><figcaption>(.*?)<\/figcaption>/.exec(html)?.[1] ?? '';
      expect(caption).toContain('data-token="color.primary">color.primary</button>');
      expect(caption).toContain('data-token="color.on-primary">color.on-primary</button>');
    });
    And('there is one alert, for "color.danger"', () => {
      const standard = html.split('data-component="button"')[1] ?? '';
      const alerts = [...standard.matchAll(/class="kit-alert" style="--k-status:([^"]+)"/g)].map(
        (m) => m[1],
      );
      expect(alerts).toEqual(['var(--color-danger)']);
    });
  });
  Scenario('opens-with-the-set-in-use', ({ Given, When, Then, And }) => {
    let html = '';
    const themes = ['light', 'dark'];
    Given(
      'colour tokens "color.primary", "color.on-primary", "color.background", "color.foreground", "color.border" and "color.success"',
      () => {},
    );
    When('the components are drawn', () => {
      html = drawn([...ROLES.slice(0, -1), 'color.success'], themes);
    });
    Then('the first figure is "In use", before "Button", with a half per theme', () => {
      const first = /<figure\b.*?<\/figure>/s.exec(html)?.[0] ?? '';
      expect(first).toContain('data-component="in-use"');
      expect(first).toContain('<figcaption><strong>In use</strong>');
      expect(
        [...first.matchAll(/class="kit-theme" data-theme="([^"]+)"/g)].map((m) => m[1]),
      ).toEqual(themes);
      expect(
        [...html.matchAll(/<figure class="kit-component"[^>]*><figcaption><strong>([^<]+)/g)].map(
          (m) => m[1],
        ),
      ).toEqual(['Button', 'Field', 'Switch', 'Tabs', 'Alert', 'Card', 'Table']);
    });
    And('it holds switches, a field, status badges and an alert in "color.success"', () => {
      const first = /<figure\b.*?<\/figure>/s.exec(html)?.[0] ?? '';
      expect(first).toContain('role="switch"');
      expect(first).toContain('class="kit-input"');
      expect(first).toContain('class="kit-badge"');
      expect(first).toContain('class="kit-alert" style="--k-status:var(--color-success)"');
    });
  });
  Scenario('keeps-the-page-s-styles-out-of-the-person-s-own-component', ({ Given, When, Then }) => {
    let html = '';
    const quote = '<figure><blockquote>Hi</blockquote><figcaption>Ada</figcaption></figure>';
    Given('a specimen "design/components/quote.html"', () => {});
    When('the components are drawn', () => {
      html = kitComponents(
        ROLES.map((p) => ({
          file: 'design/tokens/color.json',
          path: p,
          type: 'color',
          value: { colorSpace: 'srgb', components: [0, 0, 0] },
        })),
        ['light', 'dark'],
        {},
        [{ id: 'quote', html: quote, hasEntry: false }],
      );
    });
    Then('each theme\'s half holds it in an open shadow root that links "../css/index.css"', () => {
      expect(
        html.split(
          '<template shadowrootmode="open"><link rel="stylesheet" href="../css/index.css">' +
            quote +
            '</template>',
        ).length - 1,
      ).toBe(2);
    });
  });
  Scenario('sets-the-titles-in-the-display-face', ({ Given, When, Then }) => {
    let html = '';
    Given('a body face "font.body" and a display face "font.display"', () => {});
    When('the components are drawn', () => {
      const face = (path: string) => ({
        file: 'design/tokens/font.json',
        path,
        type: 'fontFamily',
        value: ['Georgia', 'serif'],
      });
      html = kitComponents(
        [
          ...ROLES.map((p) => ({
            file: 'design/tokens/color.json',
            path: p,
            type: 'color',
            value: { colorSpace: 'srgb', components: [0, 0, 0] },
          })),
          face('font.body'),
          face('font.display'),
        ],
        ['light'],
        {},
        [],
      );
    });
    Then(
      'the screen and card titles are set in "var(--font-display)" and the rest in "var(--font-body)"',
      () => {
        expect(html).toContain('--k-font:var(--font-body)');
        expect(html).toContain('--k-display:var(--font-display)');
        expect(kitStyle).toMatch(
          /\.kit-screen-title,\.kit-card-title\{font-family:var\(--k-display\)/,
        );
      },
    );
  });
  Scenario('says-which-role-stands-in', ({ Given, When, Then }) => {
    let html = '';
    Given('colour tokens with no border colour', () => {});
    When('the components are drawn', () => {
      html = drawn(ROLES.filter((p) => p !== 'color.border'));
    });
    Then(
      'the section says "No border colour: a mix of the text and the ground stands in. Add color.border to set it."',
      () => {
        expect(html).toContain(
          '<li>No border colour: a mix of the text and the ground stands in. Add color.border to set it.</li>',
        );
        expect(drawn(ROLES)).not.toContain('No border colour');
      },
    );
  });
  Scenario('draws-each-component-in-every-theme-side-by-side', ({ Given, When, Then }) => {
    let html = '';
    Given('a main theme "light" and an extra theme "dark"', () => {});
    When('the components are drawn', () => {
      html = drawn(ROLES, ['light', 'dark']);
    });
    Then('each component holds two halves, "light" then "dark", each with its "data-theme"', () => {
      const figures = html.split('<figure class="kit-component"').slice(1);
      expect(figures).toHaveLength(7);
      for (const f of figures)
        expect([...f.matchAll(/class="kit-theme" data-theme="([^"]+)"/g)].map((m) => m[1])).toEqual(
          ['light', 'dark'],
        );
    });
  });
  Scenario('shows-the-person-s-own-component-specimens', ({ Given, When, Then, And }) => {
    let read: (file: string) => string;
    let root = '';
    Given('a project with "design/components/badge.html" holding a badge and a script', () => {});
    When('the board is written', async () => {
      root = makeProject({
        'design/swash.json': '{}',
        'design/tokens/color.json': colours,
        'design/tokens/themes/dark/color.json': colours,
        'design/components/badge.html': '<span class="badge">New</span><script>alert(1)</script>',
      });
      await writeBoard(root);
      read = (file) => readFileSync(path.join(root, file), 'utf8');
    });
    Then(
      'the kit page\'s components section shows the badge under "badge" in each theme, without the script',
      () => {
        const section =
          /<section id="components">(.*?)<\/section>/s.exec(read('design/board/kit.html'))?.[1] ??
          '';
        const badge = section.split('data-entry="badge"')[1] ?? '';
        expect(badge).toMatch(/^><h3>badge<\/h3>/);
        expect(badge.match(/<span class="badge">New<\/span>/g)).toHaveLength(2);
        expect(section).not.toContain('alert(1)');
      },
    );
    And(
      'the project checks with "design/components/badge.html" skipped as a component specimen',
      async () => {
        const verdict = await checkProject(root);
        expect(verdict.coverage.skipped).toContainEqual(
          expect.objectContaining({
            file: 'design/components/badge.html',
            reason: 'a component specimen, shown on the brand kit page',
          }),
        );
      },
    );
  });
  const checked = async (extra: Record<string, string>) => {
    const root = makeProject({
      'design/swash.json': '{}',
      'design/tokens/color.json': colours,
      ...extra,
    });
    await writeBoard(root);
    return checkProject(root);
  };
  Scenario(
    'each-part-of-the-kit-page-has-a-note-box-that-knows-its-tokens',
    ({ Given, When, Then }) => {
      let html = '';
      Given(
        'colour tokens "color.primary", "color.on-primary", "color.background", "color.foreground", "color.border" and "color.danger"',
        () => {},
      );
      When('the components are drawn', () => {
        html = drawn(ROLES);
      });
      Then(
        'the button has a closed "Note for Claude" box for the part "button" naming "color.primary" and "color.on-primary"',
        () => {
          const box =
            /<details class="kit-note" data-part="button" data-tokens="([^"]*)"><summary>Note for Claude<\/summary>/.exec(
              html,
            );
          expect(box?.[1]?.split(' ')).toEqual(
            expect.arrayContaining(['color.primary', 'color.on-primary']),
          );
        },
      );
    },
  );
  Scenario('a-saved-kit-notes-file-is-checked-and-counted', ({ Given, When, Then, And }) => {
    let verdict: Awaited<ReturnType<typeof checked>>;
    const file = 'design/feedback/inbox/kit-20261205-162007.json';
    Given(
      'a project with "design/feedback/inbox/kit-20261205-162007.json" holding one note on "button"',
      () => {},
    );
    When('the project is checked', async () => {
      verdict = await checked({
        [file]: JSON.stringify({
          page: 'kit',
          saved: '2026-12-05T16:20:07',
          notes: [
            {
              part: 'button',
              tokens: ['color.primary'],
              unsaved: ['color.teal.600: oklch(0.5 0.1 180) → oklch(0.5 0.1 30)'],
              note: 'The hover is too dark.',
            },
          ],
        }),
      });
    });
    Then('the file is read as "feedback-inbox" with no problem', () => {
      expect(verdict.coverage.read).toContainEqual(
        expect.objectContaining({ file, format: 'feedback-inbox' }),
      );
    });
    And('"feedback-inbox-empty" reports it has 1 review note', () => {
      expect(
        verdict.findings
          .filter((f) => f.ruleId === 'feedback-inbox-empty')
          .map((f) => [f.observed, f.message]),
      ).toEqual([[file, 'has 1 review note not yet written as feedback records']]);
    });
  });
  Scenario('a-feedback-record-can-point-at-a-part-of-the-kit', ({ Given, When, Then }) => {
    let verdict: Awaited<ReturnType<typeof checked>>;
    Given('a feedback record with the target "{ kit: button }" and status "changed"', () => {});
    When('the project is checked', async () => {
      verdict = await checked({
        'design/feedback/darker-hover.md':
          '---\nid: darker-hover\ndate: 2026-12-05\nstatus: changed\ntarget: { kit: button }\n---\n\n## Note\n\nThe hover is too dark.\n\n## Change\n\nLightened the hover mix.\n',
      });
    });
    Then('there is no problem and no "feedback-target-found" finding for it', () => {
      expect(
        verdict.findings.filter(
          (f) => f.ruleId === 'feedback-target-found' || f.ruleId === 'feedback-scope',
        ),
      ).toEqual([]);
    });
  });
});
