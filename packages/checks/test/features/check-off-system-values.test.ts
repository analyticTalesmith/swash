// From ../prism tests/features/check-off-system-values.test.ts at e84c223.
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { describe, expect, test } from 'vitest';
import { openProject } from '../support';
import { loadShippedRules } from '@swash/design';
import { check } from '../support';
import type { Finding } from '../../src/schemas/finding';
import type { Verdict } from '../../src/schemas/verdict';
import { makeProject, projectInto, REPO, writeFiles } from '../support';

const feature = await loadFeature(
  path.join(REPO, 'specs/features/check-off-system-values.feature'),
);
const rules = await loadShippedRules();

const OFF_SYSTEM = ['off-system-colour', 'off-system-spacing', 'off-system-type'];
const srgb = (r: number, g: number, b: number) => ({ colorSpace: 'srgb', components: [r, g, b] });
const px = (value: number) => ({ value, unit: 'px' });
const rem = (value: number) => ({ value, unit: 'rem' });

const COLOR_TOKENS = JSON.stringify({
  color: {
    $type: 'color',
    teal: { '600': { $value: srgb(14 / 255, 143 / 255, 143 / 255) } },
    primary: { $value: '{color.teal.600}' },
    surface: { card: { $value: srgb(1, 1, 1) }, page: { $value: srgb(1, 1, 1) } },
    ink: { '900': { $value: { colorSpace: 'oklch', components: [0.22, 0.02, 250] } } },
    overlay: { $value: { ...srgb(14 / 255, 143 / 255, 143 / 255), alpha: 0.5 } },
  },
});

function tokens(): Record<string, string> {
  return {
    'design/swash.json': JSON.stringify({ orgPrefix: 'acme' }),
    'design/tokens/color.json': COLOR_TOKENS,
    'design/tokens/space.json': JSON.stringify({
      space: {
        $type: 'dimension',
        '2': { $value: rem(0.5) },
        '3': { $value: px(12) },
        '4': { $value: px(16) },
      },
    }),
    'design/tokens/text.json': JSON.stringify({
      text: { $type: 'dimension', body: { $value: rem(1) }, fine: { $value: rem(0.875) } },
    }),
    'design/tokens/leading.json': JSON.stringify({
      leading: { body: { $type: 'number', $value: 1.5 } },
    }),
    'design/tokens/font.json': JSON.stringify({
      font: {
        body: { $type: 'fontFamily', $value: ['Inter', 'sans-serif'] },
        weight: { bold: { $type: 'fontWeight', $value: 700 } },
      },
    }),
  };
}

/** A colour token value from a hex colour. */
const hex = (value: string) =>
  srgb(
    ...([1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16) / 255) as [
      number,
      number,
      number,
    ]),
  );
const colors = (entries: Record<string, string>) =>
  JSON.stringify({
    color: {
      $type: 'color',
      ...Object.fromEntries(
        Object.entries(entries).map(([name, value]) => [name, { $value: hex(value) }]),
      ),
    },
  });

/**
 * The release review's system: the light ink is the dark surface, and the dark primary is the light warning, so a
 * value that matches by number alone can name a token of another role or another theme.
 */
const ROLE_SYSTEM = {
  'design/tokens/color.json': colors({
    ink: '#1d1d1f',
    surface: '#ffffff',
    primary: '#c2410c',
    danger: '#b91c1c',
    'danger-text': '#b42318',
    warning: '#ff8a4c',
  }),
  'design/tokens/themes/dark/color.json': colors({
    ink: '#f5f5f7',
    surface: '#1d1d1f',
    primary: '#ff8a4c',
    danger: '#f87171',
    'danger-text': '#ff8f5e',
    warning: '#fbbf24',
  }),
};

async function checkAt(root: string): Promise<Verdict> {
  return check({}, { files: await openProject(root), rules, media: [] });
}

const offSystem = (verdict: Verdict): Finding[] =>
  verdict.findings.filter((f) => OFF_SYSTEM.includes(f.ruleId));

function only(findings: readonly Finding[], ruleId: string): Finding {
  const matching = findings.filter((f) => f.ruleId === ruleId);
  expect(matching, JSON.stringify(findings)).toHaveLength(1);
  return matching[0] as Finding;
}

/** The 1-based line and column of the first occurrence of `text` in `source`. */
function position(source: string, text: string): { line: number; column: number } {
  const index = source.indexOf(text);
  expect(index, `${text} in ${source}`).toBeGreaterThanOrEqual(0);
  const before = source
    .slice(0, index)
    .replace(/^\uFEFF/, '')
    .split(/\r\n?|\n/);
  return { line: before.length, column: (before.at(-1) ?? '').length + 1 };
}

describeFeature(feature, ({ Background, Scenario, ScenarioOutline, Rule }) => {
  let root = '';
  let source = '';
  let file = '';
  let verdict: Verdict;
  const holding = (name: string, text: string) => {
    file = name;
    source = text;
    writeFiles(root, { [name]: text });
  };

  Background(({ Given }) => {
    Given(
      'a project with the org prefix "acme" and colour, space, text, leading and font tokens',
      () => {
        root = makeProject(tokens());
      },
    );
  });

  ScenarioOutline(
    'finds-a-literal-and-gives-the-exact-fix',
    ({ Given, When, Then, And }, variables) => {
      const vars = (key: string): string => String((variables as Record<string, unknown>)[key]);
      let finding: Finding;
      Given('the file "<file>" holding <source>', () => {
        holding(vars('file'), vars('source'));
      });
      When('the project is checked', async () => {
        verdict = await checkAt(root);
      });
      Then(
        'there is one finding for "<rule>" at the literal "<observed>" on its line and column',
        () => {
          finding = only(offSystem(verdict), vars('rule'));
          expect(offSystem(verdict)).toHaveLength(1);
          expect(finding.observed).toBe(vars('observed'));
          expect(finding.location).toEqual({ file, ...position(source, vars('observed')) });
          expect(finding).toMatchObject({ tier: 'guard', layer: 'shipped' });
        },
      );
      And('its fix replaces it with "<replacement>"', () => {
        expect(finding.fix?.replacement).toBe(vars('replacement'));
      });
    },
  );

  Scenario('gives-no-fix-when-several-tokens-fit-and-names-them', ({ Given, When, Then }) => {
    Given('the file "site.css" holding .a { background: #fff; }', () => {
      holding('site.css', '.a { background: #fff; }');
    });
    When('the project is checked', async () => {
      verdict = await checkAt(root);
    });
    Then(
      'the finding for "off-system-colour" has no fix and names "color.surface.card" and "color.surface.page"',
      () => {
        const finding = only(offSystem(verdict), 'off-system-colour');
        expect(finding.fix).toBeUndefined();
        expect(finding.message).toContain('color.surface.card');
        expect(finding.message).toContain('color.surface.page');
        expect(finding.message.indexOf('color.surface.card')).toBeLessThan(
          finding.message.indexOf('color.surface.page'),
        );
      },
    );
  });

  Scenario('names-the-nearest-tokens-when-none-is-equal', ({ Given, When, Then, And }) => {
    Given('the file "site.css" holding .a { padding: 13px; color: #102030; }', () => {
      holding('site.css', '.a { padding: 13px; color: #102030; }');
    });
    When('the project is checked', async () => {
      verdict = await checkAt(root);
    });
    Then(
      'the finding for "off-system-spacing" has no fix and names "space.3" and "space.4" as nearest',
      () => {
        const finding = only(offSystem(verdict), 'off-system-spacing');
        expect(finding.fix).toBeUndefined();
        expect(finding.message).toMatch(/nearest/);
        expect(finding.message).toContain('space.3');
        expect(finding.message).toContain('space.4');
        expect(finding.message).not.toContain('space.2');
      },
    );
    And('the finding for "off-system-colour" names "color.ink.900" first as nearest', () => {
      const finding = only(offSystem(verdict), 'off-system-colour');
      expect(finding.fix).toBeUndefined();
      const after = finding.message.slice(finding.message.indexOf('nearest'));
      expect(after.indexOf('color.ink.900')).toBeGreaterThanOrEqual(0);
      expect(after.indexOf('color.ink.900')).toBeLessThan(
        Math.min(
          ...['color.primary', 'color.surface.card']
            .map((t) => after.indexOf(t))
            .filter((i) => i >= 0),
          Number.POSITIVE_INFINITY,
        ),
      );
    });
  });

  Scenario('leaves-values-that-are-not-literals-alone', ({ Given, When, Then }) => {
    Given(
      'the file "site.css" holding .a { margin: 0; padding-top: 0px; color: currentColor; background: transparent; padding: var(--x); width: calc(100% - 12px); }',
      () => {
        holding(
          'site.css',
          '.a { margin: 0; padding-top: 0px; color: currentColor; background: transparent; padding: var(--x); width: calc(100% - 12px); }',
        );
      },
    );
    When('the project is checked', async () => {
      verdict = await checkAt(root);
    });
    Then('there is no off-system finding', () => {
      expect(offSystem(verdict)).toEqual([]);
    });
  });

  Scenario('treats-a-colour-with-another-alpha-as-another-colour', ({ Given, When, Then }) => {
    Given('the file "site.css" holding .a { color: rgb(14 143 143 / 0.4); }', () => {
      holding('site.css', '.a { color: rgb(14 143 143 / 0.4); }');
    });
    When('the project is checked', async () => {
      verdict = await checkAt(root);
    });
    Then('the finding for "off-system-colour" has no fix', () => {
      expect(only(offSystem(verdict), 'off-system-colour').fix).toBeUndefined();
    });
  });

  Scenario(
    'does-not-read-numbers-plain-words-or-quoted-text-as-colours',
    ({ Given, And, When, Then }) => {
      Given(
        'the file "site.css" holding .a { width: 100%; z-index: 100; animation: fade 1s; font-family: "Red Hat Display", sans-serif; content: "black"; } .b { font-family: Red Hat Display, serif; font: 16px Tan Pro; }',
        () => {
          holding(
            'site.css',
            '.a { width: 100%; z-index: 100; animation: fade 1s; font-family: "Red Hat Display", sans-serif; content: "black"; } .b { font-family: Red Hat Display, serif; font: 16px Tan Pro; }',
          );
        },
      );
      And('the file "index.html" holding <p class="z-[100]">Hi</p>', () => {
        holding('index.html', '<p class="z-[100]">Hi</p>');
      });
      When('the project is checked', async () => {
        verdict = await checkAt(root);
      });
      Then('there is no "off-system-colour" finding', () => {
        expect(verdict.findings.filter((f) => f.ruleId === 'off-system-colour')).toEqual([]);
      });
    },
  );

  Scenario('reads-a-line-height-only-when-it-is-a-plain-number', ({ Given, When, Then }) => {
    Given(
      'the file "site.css" holding .a { line-height: 150%; } .b { line-height: 1.5em; } .c { line-height: normal; }',
      () => {
        holding(
          'site.css',
          '.a { line-height: 150%; } .b { line-height: 1.5em; } .c { line-height: normal; }',
        );
      },
    );
    When('the project is checked', async () => {
      verdict = await checkAt(root);
    });
    Then('there is no off-system finding', () => {
      expect(offSystem(verdict)).toEqual([]);
    });
  });

  Scenario(
    'places-a-literal-after-line-breaks-in-an-html-attribute-at-its-own-column',
    ({ Given, When, Then }) => {
      Given(
        'the file "index.html" holding a style attribute that spans three lines ending in CRLF, with "7px" on the last',
        () => {
          holding('index.html', '<p>a</p>\r\n<div style="\r\n  margin:\r\n    7px">x</div>\r\n');
        },
      );
      When('the project is checked', async () => {
        verdict = await checkAt(root);
      });
      Then('the finding for "off-system-spacing" is at the line and column of "7px"', () => {
        const finding = only(offSystem(verdict), 'off-system-spacing');
        expect(finding.location).toEqual({ file, ...position(source, '7px') });
      });
    },
  );

  Scenario(
    'places-a-literal-at-its-own-column-in-a-file-that-starts-with-a-byte-order-mark',
    ({ Given, When, Then }) => {
      Given(
        'the file "site.css" starting with a byte-order mark and holding "padding: 12px" on its second line',
        () => {
          holding('site.css', '\uFEFF.a { color: red; }\n.b { padding: 12px; }\n');
        },
      );
      When('the project is checked', async () => {
        verdict = await checkAt(root);
      });
      Then('the finding for "off-system-spacing" is at the line and column of "12px"', () => {
        const finding = only(offSystem(verdict), 'off-system-spacing');
        expect(finding.location).toEqual({ file, ...position(source, '12px') });
      });
    },
  );

  Scenario('counts-a-lone-carriage-return-as-a-line-break', ({ Given, When, Then }) => {
    Given(
      'the file "site.css" whose two lines are split by a lone carriage return, with "12px" on the second',
      () => {
        holding('site.css', '.a { color: red; }\r.b { padding: 12px; }\n');
      },
    );
    When('the project is checked', async () => {
      verdict = await checkAt(root);
    });
    Then('the finding for "off-system-spacing" is on line 2 at the column of "12px"', () => {
      const finding = only(offSystem(verdict), 'off-system-spacing');
      expect(finding.location).toEqual({ file, line: 2, column: position(source, '12px').column });
    });
  });

  Scenario('does-not-check-a-role-that-has-no-tokens', ({ Given, And, When, Then }) => {
    Given('a project with colour tokens only', () => {
      root = makeProject({
        'design/swash.json': '{}',
        'design/tokens/color.json': COLOR_TOKENS,
      });
    });
    And('the file "site.css" holding .a { padding: 13px; font-size: 1.125rem; }', () => {
      holding('site.css', '.a { padding: 13px; font-size: 1.125rem; }');
    });
    When('the project is checked', async () => {
      verdict = await checkAt(root);
    });
    Then('there is no off-system finding', () => {
      expect(offSystem(verdict)).toEqual([]);
    });
  });

  Scenario('reads-the-role-s-groups-from-the-rule-s-params', ({ Given, And, When, Then }) => {
    let finding: Finding;
    Given('a project rule layer that sets the groups of "off-system-spacing" to "gap"', () => {
      writeFiles(root, {
        'design/rules/off-system-spacing.yaml':
          'id: off-system-spacing\nparams:\n  groups: [gap]\n',
      });
    });
    And('a "gap" token "gap.md" of 24px', () => {
      writeFiles(root, {
        'design/tokens/gap.json': JSON.stringify({
          gap: { md: { $type: 'dimension', $value: px(24) } },
        }),
      });
    });
    And('the file "site.css" holding .a { padding: 24px; }', () => {
      holding('site.css', '.a { padding: 24px; }');
    });
    When('the project is checked', async () => {
      verdict = await checkAt(root);
    });
    Then(
      'there is one finding for "off-system-spacing" at the literal "24px" on its line and column',
      () => {
        finding = only(offSystem(verdict), 'off-system-spacing');
        expect(finding.location).toEqual({ file, ...position(source, '24px') });
        expect(finding.layer).toBe('project');
      },
    );
    And('its fix replaces it with "var(--acme-gap-md)"', () => {
      expect(finding.fix?.replacement).toBe('var(--acme-gap-md)');
    });
  });

  Scenario(
    'gives-two-findings-for-a-px-text-size-and-the-off-system-fix-settles-both',
    ({ Given, When, Then, And }) => {
      Given('the file "site.css" holding .a { font-size: 14px; }', () => {
        holding('site.css', '.a { font-size: 14px; }');
      });
      When('the project is checked', async () => {
        verdict = await checkAt(root);
      });
      Then('there are findings for "text-size-relative" and "off-system-type"', () => {
        expect(
          verdict.findings
            .filter((f) => f.ruleId !== 'generated-files-current')
            .map((f) => f.ruleId)
            .sort(),
        ).toEqual(['off-system-type', 'text-size-relative']);
      });
      And('the "off-system-type" fix replaces "14px" with "var(--acme-text-fine)"', () => {
        const finding = only(verdict.findings, 'off-system-type');
        expect(finding.observed).toBe('14px');
        expect(finding.fix?.replacement).toBe('var(--acme-text-fine)');
      });
    },
  );

  Scenario('does-not-read-files-in-the-design-folder', ({ When, Then }) => {
    When('the project is checked', async () => {
      projectInto(root);
      verdict = await checkAt(root);
    });
    Then('there is no off-system finding in "design/"', () => {
      expect(verdict.coverage.read.some((r) => r.file.startsWith('design/css/'))).toBe(true);
      expect(offSystem(verdict)).toEqual([]);
    });
  });

  Rule('Tailwind arbitrary values are reported without a fix', ({ RuleScenarioOutline }) => {
    RuleScenarioOutline(
      'reports-an-arbitrary-value-in-a-class-name',
      ({ Given, When, Then, And }, variables) => {
        const vars = (key: string): string => String((variables as Record<string, unknown>)[key]);
        Given('the file "<file>" holding <source>', () => {
          holding(vars('file'), vars('source'));
        });
        When('the project is checked', async () => {
          verdict = await checkAt(root);
        });
        Then('there is a finding for "<rule>" at "<observed>" with no fix naming "<token>"', () => {
          const finding = only(offSystem(verdict), vars('rule'));
          expect(finding.observed).toBe(vars('observed'));
          expect(finding.location).toEqual({ file, ...position(source, vars('observed')) });
          expect(finding.fix).toBeUndefined();
          expect(finding.message).toContain(vars('token'));
        });
        And('there is no finding at "w-[13px]"', () => {
          expect(offSystem(verdict).map((f) => f.observed)).not.toContain('w-[13px]');
          expect(offSystem(verdict)).toHaveLength(1);
        });
      },
    );
  });

  Rule('Coverage says what was read', ({ RuleScenario }) => {
    RuleScenario('lists-html-and-jsx-files-as-read', ({ Given, When, Then }) => {
      Given('the files "index.html" and "src/Card.tsx" with no literals', () => {
        writeFiles(root, {
          'index.html': '<p class="lead">Hi</p>',
          'src/Card.tsx': 'export const A = () => <p className="lead" />;',
        });
      });
      When('the project is checked', async () => {
        verdict = await checkAt(root);
      });
      Then(
        'the coverage lists "index.html" as read with the format "html" and "src/Card.tsx" with the format "jsx"',
        () => {
          expect(verdict.coverage.read).toContainEqual({ file: 'index.html', format: 'html' });
          expect(verdict.coverage.read).toContainEqual({ file: 'src/Card.tsx', format: 'jsx' });
          expect(offSystem(verdict)).toEqual([]);
        },
      );
    });

    RuleScenario('skips-a-jsx-file-that-does-not-parse', ({ Given, When, Then }) => {
      Given(
        'the file "src/Broken.tsx" holding export const A = () => <p style={{ color: \'#fff\' }',
        () => {
          holding('src/Broken.tsx', "export const A = () => <p style={{ color: '#fff' }");
        },
      );
      When('the project is checked', async () => {
        verdict = await checkAt(root);
      });
      Then(
        'the coverage lists "src/Broken.tsx" as skipped with a reason starting "could not parse:"',
        () => {
          const skipped = verdict.coverage.skipped.find((s) => s.file === 'src/Broken.tsx');
          expect(skipped?.reason).toMatch(/^could not parse: /);
          expect(verdict.coverage.read.map((r) => r.file)).not.toContain('src/Broken.tsx');
        },
      );
    });
  });
  Rule('A suggestion names a token whose role fits the property', ({ RuleScenario }) => {
    RuleScenario('suggests-a-token-whose-role-fits-the-property', ({ Given, And, When, Then }) => {
      Given('a system with ink, surface, primary and danger tokens', () => {
        writeFiles(root, ROLE_SYSTEM);
      });
      And('a stylesheet that sets a text color equal to the ink value', () => {
        holding('site.css', '.a { color: #1d1d1f; }');
      });
      When('the code is checked', async () => {
        verdict = await checkAt(root);
      });
      Then('the finding suggests the ink token, and no surface or danger token', () => {
        const finding = only(offSystem(verdict), 'off-system-colour');
        expect(finding.message).toContain('color.ink');
        expect(finding.message).not.toMatch(/surface|danger/);
        expect(finding.fix?.replacement).toBe('var(--acme-color-ink)');
      });
    });

    RuleScenario('suggests-from-the-theme-the-rule-sits-in', ({ Given, And, When, Then }) => {
      Given('a system whose dark theme has a primary and a danger-text close in value', () => {
        writeFiles(root, ROLE_SYSTEM);
      });
      And('a rule under the dark theme that uses the primary value', () => {
        holding('site.css', '[data-theme="dark"] .brand { color: #ff8a4c; }');
      });
      When('the code is checked', async () => {
        verdict = await checkAt(root);
      });
      Then("the finding suggests the dark theme's primary", () => {
        const finding = only(offSystem(verdict), 'off-system-colour');
        expect(finding.message).toMatch(/^Use color\.primary \(/);
        expect(finding.message).not.toMatch(/warning|danger/);
        expect(finding.fix?.replacement).toBe('var(--acme-color-primary)');
      });
    });

    RuleScenario('says-when-only-a-token-with-another-role-is-near', ({ Given, When, Then }) => {
      Given('a background value that is close only to a danger token', () => {
        writeFiles(root, ROLE_SYSTEM);
        holding('site.css', '.a { background: #b91c1d; }');
      });
      When('the code is checked', async () => {
        verdict = await checkAt(root);
      });
      Then(
        'the finding says no background token matches, names the close token with its role, and does not tell the developer to use it',
        () => {
          const finding = only(offSystem(verdict), 'off-system-colour');
          expect(finding.message).toMatch(/no background token/);
          expect(finding.message).toContain('color.danger (#b91c1c), a danger token');
          expect(finding.message).not.toMatch(/\bUse\b|nearest/);
          expect(finding.fix).toBeUndefined();
        },
      );
    });

    RuleScenario(
      'suggests-for-a-color-variable-a-token-of-the-job-its-name-states',
      ({ Given, And, When, Then }) => {
        const messageAt = (line: number) =>
          offSystem(verdict).find(({ location }) => 'line' in location && location.line === line)
            ?.message;
        Given(
          'a system whose dark theme has a primary and a danger-text close in value, and surface and ink tokens',
          () => {
            writeFiles(root, VARIABLE_SYSTEM);
          },
        );
        And(
          'a stylesheet declaring --color-brand-500 under the dark theme, --surface and --ink, none equal to a token',
          () => {
            holding(
              'site.css',
              '.dark { --color-brand-500: #ff8a4c; }\n:root { --surface: #ffffff; }\n:root { --ink: #1d1d1f; }',
            );
          },
        );
        When('the code is checked', async () => {
          verdict = await checkAt(root);
        });
        Then(
          '--color-brand-500 gets the dark primary, --surface a surface token and --ink an ink token',
          () => {
            expect(messageAt(1)).toBe('is not a colour token; nearest: color.primary (#f97316)');
            expect(messageAt(2)).toMatch(/nearest: color\.surface \(#fafafa\)/);
            expect(messageAt(3)).toMatch(/nearest: color\.ink \(#111111\)/);
          },
        );
        And('no status token is offered to any of them', () => {
          for (const line of [1, 2, 3])
            expect(messageAt(line)).not.toMatch(/danger|info|warning|success/);
        });
      },
    );
  });
});

/** The off-system colour finding for one stylesheet against the given colour tokens and themes. */
async function colourFinding(system: Record<string, string>, css: string): Promise<Finding> {
  const root = makeProject({ ...tokens(), ...system, 'site.css': css });
  return only(offSystem(await checkAt(root)), 'off-system-colour');
}

describe('a suggestion by role', () => {
  test('ranks a near token that fits above a nearer one with another role', async () => {
    const finding = await colourFinding(
      { 'design/tokens/color.json': colors({ 'ink-inverse': '#ececec', surface: '#fafafa' }) },
      '.a { color: #f8f8f8; }',
    );
    expect(finding.message).toMatch(/^is not a colour token; nearest: color\.ink-inverse /);
    expect(finding.message).not.toContain('surface');
  });

  test('names a text token with a meaning as one to use only for that meaning', async () => {
    const finding = await colourFinding(
      {
        'design/tokens/color.json': colors({
          ink: '#1d1d1f',
          'danger-text': '#b42318',
          danger: '#b91c1c',
        }),
      },
      '.err { color: #b42319; }',
    );
    expect(finding.message).toBe(
      'is not a colour token; the closest is color.danger-text (#b42318), a danger text token: use it only if this text means danger',
    );
  });

  test('says the nearest are by value when no name gives a role', async () => {
    const finding = await colourFinding(
      { 'design/tokens/color.json': colors({ brand: '#0e8f8f', accent: '#f0a020' }) },
      '.a { background: #0e8f90; }',
    );
    expect(finding.message).toMatch(
      /^is not a colour token; nearest by value \(their names give no background role\): color\.brand /,
    );
  });

  test.each([
    [
      'a prefers-color-scheme query',
      '@media (prefers-color-scheme: dark) { .brand { color: #ff8a4c; } }',
    ],
    ['a .dark class', '.dark .brand { color: #ff8a4c; }'],
  ])('reads the theme from %s', async (_, css) => {
    const finding = await colourFinding(ROLE_SYSTEM, css);
    expect(finding.message).toMatch(/^Use color\.primary \(/);
    expect(finding.message).not.toMatch(/warning|danger/);
  });

  test("reads the theme from Tailwind's dark: variant", async () => {
    const root = makeProject({
      ...tokens(),
      ...ROLE_SYSTEM,
      'index.html': '<p class="dark:text-[#ff8a4c]">Hi</p>',
    });
    const finding = only(offSystem(await checkAt(root)), 'off-system-colour');
    expect(finding.message).toMatch(/^Use color\.primary \(/);
    expect(finding.message).not.toMatch(/warning|danger/);
  });
});

/**
 * The review's three variables, against a system where none of them equals a token of its job: the dark brand
 * orange is nearest the dark danger-text, the white is on-danger's and on-info's value, and #1d1d1f is the dark
 * surface-raised.
 */
const VARIABLE_SYSTEM = {
  'design/tokens/color.json': colors({
    ink: '#111111',
    surface: '#fafafa',
    'surface-raised': '#f0f0f0',
    primary: '#c2410c',
    'primary-text': '#c2410c',
    'on-danger': '#ffffff',
    'on-info': '#ffffff',
    danger: '#b91c1c',
    'danger-text': '#b42318',
  }),
  'design/tokens/themes/dark/color.json': colors({
    ink: '#f5f5f7',
    surface: '#18181b',
    'surface-raised': '#1d1d1f',
    primary: '#f97316',
    'primary-text': '#fb923c',
    'on-danger': '#ffffff',
    'on-info': '#ffffff',
    danger: '#f87171',
    'danger-text': '#ff8f5e',
  }),
};

describe('a suggestion for a colour variable, by the job its name states', () => {
  test('never offers a semantic token to a brand variable, even at its exact value', async () => {
    const finding = await colourFinding(VARIABLE_SYSTEM, '.dark { --brand: #ff8f5e; }');
    expect(finding.message).toBe('is not a colour token; nearest: color.primary (#f97316)');
    expect(finding.fix).toBeUndefined();
  });

  test('offers a semantic token to a variable of the same meaning', async () => {
    const finding = await colourFinding(VARIABLE_SYSTEM, '.dark { --error-text: #ff8f5e; }');
    expect(finding.message).toMatch(/^Use color\.danger-text \(/);
    expect(finding.fix?.replacement).toBe('var(--acme-color-danger-text)');
  });

  test('says so when the name states no job, and names no token', async () => {
    const finding = await colourFinding(VARIABLE_SYSTEM, ':root { --orange-500: #ff8f5e; }');
    expect(finding.message).toBe(
      'names no job (surface or background, ink or text, border, brand, or a status such as danger), so no token is suggested; if it has one, use a token of that job',
    );
    expect(finding.fix).toBeUndefined();
  });

  test('names the token whose own variable is set by hand, without a fix that refers to itself', async () => {
    const finding = await colourFinding(
      { ...VARIABLE_SYSTEM, 'design/swash.json': JSON.stringify({}) },
      ':root { --color-surface: #fafafa; }',
    );
    expect(finding.message).toBe(
      "sets color.surface's own variable to its value by hand: let the CSS projected in design/css set it",
    );
    expect(finding.fix).toBeUndefined();
  });

  test('offers only brand tokens to a brand variable whose value is nearer a neutral', async () => {
    const finding = await colourFinding(VARIABLE_SYSTEM, '.dark { --accent: #f5f5f0; }');
    expect(finding.message).toMatch(/^is not a colour token; nearest: color\.primary/);
    expect(finding.message).not.toContain('ink');
  });

  test('never offers a semantic token to a plain variable, even at its exact value', async () => {
    const finding = await colourFinding(VARIABLE_SYSTEM, ':root { --text: #b42318; }');
    expect(finding.message).toMatch(/^is not a colour token; nearest: color\.ink /);
    expect(finding.message).not.toMatch(/danger|primary/);
  });

  test('prefers the token the variable is named after among brand tokens of one value', async () => {
    const finding = await colourFinding(VARIABLE_SYSTEM, ':root { --primary: #c2410c; }');
    expect(finding.message).toMatch(/^Use color\.primary \(/);
    expect(finding.fix?.replacement).toBe('var(--acme-color-primary)');
  });

  test('suggests the same-named token among tokens of one value', async () => {
    const finding = await colourFinding(VARIABLE_SYSTEM, ':root { --on-info: #ffffff; }');
    expect(finding.message).toMatch(/^Use color\.on-info \(/);
    expect(finding.fix?.replacement).toBe('var(--acme-color-on-info)');
  });
});

describe('a colour variable, after the review of the variable rules', () => {
  const SYSTEM = {
    'design/swash.json': JSON.stringify({}),
    'design/tokens/themes/dark/color.json': colors({
      ink: '#f5f5f7',
      surface: '#18181b',
      primary: '#f97316',
    }),
    'design/tokens/color.json': colors({
      ink: '#111111',
      surface: '#fafafa',
      primary: '#c2410c',
      'on-primary': '#ffffff',
      secondary: '#336699',
      'teal-600': '#0d9488',
      warning: '#d97706',
      danger: '#b91c1c',
    }),
  };

  test('suggests the token a job-less variable is named after, at its value', async () => {
    const finding = await colourFinding(SYSTEM, ':root { --secondary: #336699; }');
    expect(finding.message).toMatch(/^Use color\.secondary \(/);
    expect(finding.fix?.replacement).toBe('var(--color-secondary)');
  });

  test('suggests a palette token a variable is named after', async () => {
    const finding = await colourFinding(SYSTEM, '@theme { --teal-600: #0d9488; }');
    expect(finding.message).toMatch(/^Use color\.teal-600 \(/);
  });

  test('does not tell a job-less variable to rename itself', async () => {
    const finding = await colourFinding(SYSTEM, ':root { --popover: #123456; }');
    expect(finding.message).not.toMatch(/rename|name the variable/);
    expect(finding.message).toMatch(/names no job/);
  });

  test('names a drifted hand copy of a token variable, with no fix that refers to itself', async () => {
    const finding = await colourFinding(SYSTEM, ':root { --color-surface: #fbfbfb; }');
    expect(finding.message).toBe(
      'is a drifted hand copy of the own variable of color.surface (#fafafa): let the CSS projected in design/css set it',
    );
    expect(finding.fix).toBeUndefined();
  });

  test('lets a token whose name gives no use fit a variable whose name gives one', async () => {
    const finding = await colourFinding(SYSTEM, ':root { --warning-bg: #d97706; }');
    expect(finding.message).toMatch(/^Use color\.warning \(/);
  });

  test('does not offer an on- token to a brand variable that names no use', async () => {
    const finding = await colourFinding(SYSTEM, '[data-theme="light"] { --brand: #c2410d; }');
    expect(finding.message).toBe('is not a colour token; nearest: color.primary (#c2410c)');
  });

  test('ranks a shadow variable by value, as box-shadow is', async () => {
    const finding = await colourFinding(SYSTEM, ':root { --card-shadow: 0 1px 2px #111112; }');
    expect(finding.message).toMatch(/^is not a colour token; nearest: color\.ink /);
  });
});
