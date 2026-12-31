// Card findings-grouped-when-repeated: check and verify group findings by rule and file, through the tools.
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { loadShippedRules } from '@swash/design';
import { describe, expect, test } from 'vitest';
import type { Finding } from '../../src/schemas/finding';
import type { GroupedVerdict } from '../../src/schemas/verdict';
import { checkTool } from '../../src';
import { groupFindings } from '../../src/verify/verdict';
import type { Verdict } from '../../src/schemas/verdict';
import { check, makeProject, openProject, REPO, verify } from '../support';

const feature = await loadFeature(path.join(REPO, 'specs/features/check-results-grouped.feature'));
const rules = await loadShippedRules();
const srgb = (n: number) => ({ colorSpace: 'srgb', components: [n, n, n] });

/** A stylesheet of 57 rules, each typing the primary's value. */
const SHEET = Array.from({ length: 57 }, (_, i) => `.a${i} { color: #0e8f8f; }`).join('\n');
const TOKENS = {
  'design/swash.json': JSON.stringify({ orgPrefix: 'acme', theme: 'light' }),
  'design/tokens/color.json': JSON.stringify({
    color: {
      $type: 'color',
      primary: { $value: { colorSpace: 'srgb', components: [14 / 255, 143 / 255, 143 / 255] } },
      background: { $value: srgb(1) },
    },
  }),
};
const column = (line: number) => (line <= 10 ? 14 : 15);

describeFeature(feature, ({ Scenario }) => {
  let root = '';
  let grouped: GroupedVerdict;
  let all: Verdict;
  const collaborators = async () => ({
    files: await openProject(root),
    rules,
    media: [{ id: 'web', canvases: [{ name: 'phone', width: 390 }] }],
  });
  const checkGrouped = async () =>
    (await check({ detail: 'grouped' }, await collaborators())) as unknown as GroupedVerdict;

  Scenario('groups-findings-by-rule-and-file', ({ Given, When, Then }) => {
    Given('a stylesheet with 57 literal colors, each equal to a token', () => {
      root = makeProject({ ...TOKENS, 'site.css': SHEET });
    });
    When('the code is checked', async () => {
      grouped = await checkGrouped();
    });
    Then(
      'the result has one entry for that file and rule, listing each of the 57 places with its value and the token to use there, and the total at the top counts all 57',
      () => {
        expect(Object.keys(grouped).slice(0, 2)).toEqual(['result', 'total']);
        const colour = grouped.findings.filter((f) => f.ruleId === 'off-system-colour');
        expect(colour).toHaveLength(1);
        const [entry] = colour;
        if (!entry || !('advice' in entry)) throw new Error('Expected a grouped entry');
        expect(entry).toMatchObject({ file: 'site.css', count: 57, detector: 'literal-colour' });
        expect(entry.advice).toHaveLength(1);
        expect(entry.advice[0]?.message).toBe('Use <token>.');
        expect(entry.advice[0]?.places).toEqual(
          Array.from({ length: 57 }, (_, i) => ({
            line: i + 1,
            column: column(i + 1),
            observed: '#0e8f8f',
            tokens: [expect.stringMatching(/^color\.primary \(/)],
            fix: 'var(--acme-color-primary)',
          })),
        );
        const counted = grouped.findings.reduce((n, f) => n + ('count' in f ? f.count : 1), 0);
        expect(grouped.total).toBe(counted);
        expect(grouped.total).toBeGreaterThanOrEqual(57);
      },
    );
  });

  Scenario('gives-a-lone-finding-whole', ({ Given, When, Then }) => {
    Given('a stylesheet with one literal color equal to a token', () => {
      root = makeProject({ ...TOKENS, 'site.css': '.a { color: #0e8f8f; }' });
    });
    When('the code is checked', async () => {
      grouped = await checkGrouped();
    });
    Then('the finding comes on its own, with its message and its fix', () => {
      const colour = grouped.findings.filter((f) => f.ruleId === 'off-system-colour');
      expect(colour).toHaveLength(1);
      expect(colour[0]).toMatchObject({
        location: { file: 'site.css', line: 1, column: 13 },
        observed: '#0e8f8f',
        message: expect.stringMatching(/^Use color\.primary \(.+\)\.$/),
        fix: { replacement: 'var(--acme-color-primary)', note: 'Use color.primary' },
      });
      expect(colour[0]).not.toHaveProperty('advice');
    });
  });

  Scenario('summarises-what-was-read-and-skipped', ({ Given, When, Then }) => {
    Given('a project with files of several formats, one of them a file that does not parse', () => {
      root = makeProject({
        ...TOKENS,
        'a.css': '.a { margin: 0; }',
        'b.css': '.b { margin: 0; }',
        'index.html': '<p>Hi</p>',
        'notes.txt': 'notes',
        'more.txt': 'more',
        'src/Broken.tsx': "export const A = () => <p style={{ color: '#fff' }",
      });
    });
    When('the code is checked', async () => {
      grouped = await checkGrouped();
    });
    Then(
      'the coverage counts the files read by format and the files skipped by reason, and names the file that does not parse',
      () => {
        expect(grouped.coverage.read).toMatchObject({ css: 2, html: 1 });
        expect(grouped.coverage.skipped).toContainEqual({
          reason: 'no detector for this format yet',
          count: 2,
        });
        expect(grouped.coverage.skipped).toContainEqual({
          reason: expect.stringMatching(/^could not parse: /),
          file: 'src/Broken.tsx',
        });
        expect(grouped.coverage.rulesRun).toContain('off-system-colour');
      },
    );
  });

  Scenario('reports-a-finding-once-when-both-themes-match', ({ Given, When, Then }) => {
    Given('a page whose light and dark renders give the same finding at the same place', () => {
      root = makeProject({
        ...TOKENS,
        'design/tokens/themes/dark/color.json': JSON.stringify({
          color: { $type: 'color', background: { $value: srgb(0.1) } },
        }),
        'index.html': '<p>Hi</p>',
      });
    });
    When('it is verified', async () => {
      const planned = await check({ rules: ['touch-target-minimum'] }, await collaborators());
      const plan = planned.renderPlan;
      const page = plan?.pages[0];
      if (!plan?.themes || !page) throw new Error('Expected a themed render plan');
      const evidence = plan.themes.map((theme) => ({
        version: plan.version,
        planId: page.planId,
        page: page.page,
        width: 390,
        theme,
        rulesRun: ['touch-target-minimum'],
        findings: ['a.more', 'a.less'].map((selector) => ({
          ruleId: 'touch-target-minimum',
          detector: 'computed-target-size',
          selector,
          observed: '20x20',
          message: 'is smaller than 24 by 24 pixels',
        })),
        omitted: [],
        unverified: [],
      }));
      grouped = (await verify(
        { rules: ['touch-target-minimum'], detail: 'grouped' },
        // A stand-in renders the two themes, as Swash's own browser would.
        { ...(await collaborators()), render: () => Promise.resolve(evidence) },
      )) as unknown as GroupedVerdict;
    });
    Then('the finding is reported once, marked for both themes', () => {
      const entries = grouped.findings.filter((f) => f.ruleId === 'touch-target-minimum');
      expect(entries).toHaveLength(1);
      expect(entries[0]).toMatchObject({
        page: 'index.html',
        count: 2,
        modes: ['light', 'dark'],
        advice: [
          {
            message: 'is smaller than 24 by 24 pixels',
            places: [
              { selector: 'a.less', observed: '20x20', widths: [390] },
              { selector: 'a.more', observed: '20x20', widths: [390] },
            ],
          },
        ],
      });
      expect(entries[0]).not.toHaveProperty('mode');
      expect(grouped.total).toBe(2);
    });
  });

  Scenario('lists-every-finding-when-asked', ({ Given, When, Then }) => {
    Given('a result with grouped findings', async () => {
      root = makeProject({ ...TOKENS, 'site.css': SHEET, 'notes.txt': 'notes' });
      grouped = await checkGrouped();
      expect(grouped.findings.find((f) => f.ruleId === 'off-system-colour')).toHaveProperty(
        'count',
        57,
      );
    });
    When('check is called asking for every finding', async () => {
      all = await check({ detail: 'all' }, await collaborators());
    });
    Then(
      'each finding is listed on its own with its message and fix, and the coverage lists every file read and skipped',
      () => {
        const colour = all.findings.filter((f) => f.ruleId === 'off-system-colour');
        expect(colour.map((f) => f.location)).toEqual(
          Array.from({ length: 57 }, (_, i) => ({
            file: 'site.css',
            line: i + 1,
            column: column(i + 1),
          })),
        );
        for (const finding of colour) {
          expect(finding.message).toMatch(/^Use color\.primary \(.+\)\.$/);
          expect(finding.fix?.replacement).toBe('var(--acme-color-primary)');
        }
        expect(all.total).toBe(all.findings.length);
        expect(all.coverage.read).toContainEqual({ file: 'site.css', format: 'css' });
        expect(all.coverage.skipped).toContainEqual({
          file: 'notes.txt',
          reason: 'no detector for this format yet',
        });
      },
    );
  });
});

describe('grouping', () => {
  const finding = (over: Partial<Finding>): Finding => ({
    ruleId: 'r',
    tier: 'guard',
    layer: 'shipped',
    detector: 'd',
    location: { file: 'a.css', line: 1, column: 1 },
    observed: 'x',
    message: 'm',
    ...over,
  });

  test('keeps places with different advice apart within one entry, and loses none', () => {
    const findings = [
      finding({ message: 'nearest: space.1 (4px)', tokens: ['space.1 (4px)'], observed: '3px' }),
      finding({
        location: { file: 'a.css', line: 2, column: 1 },
        message: 'nearest: space.2 (8px)',
        tokens: ['space.2 (8px)'],
        observed: '7px',
      }),
      finding({ location: { file: 'a.css', line: 3, column: 1 }, message: 'odd one' }),
    ];
    expect(groupFindings(findings)).toEqual([
      {
        ruleId: 'r',
        tier: 'guard',
        layer: 'shipped',
        detector: 'd',
        file: 'a.css',
        count: 3,
        advice: [
          {
            message: 'nearest: <token>',
            places: [
              { line: 1, column: 1, observed: '3px', tokens: ['space.1 (4px)'] },
              { line: 2, column: 1, observed: '7px', tokens: ['space.2 (8px)'] },
            ],
          },
          { message: 'odd one', places: [{ line: 3, column: 1, observed: 'x' }] },
        ],
      },
    ]);
  });

  test('counts two findings alike at one place as two', () => {
    const one = finding({ location: { page: 'index.html', selector: 'p' } });
    const [entry] = groupFindings([one, { ...one }]);
    expect(entry).toMatchObject({ count: 2 });
  });

  test('keeps a rule that is not about colour readable: each place with what to use', async () => {
    const root = makeProject({
      ...TOKENS,
      'design/tokens/space.json': JSON.stringify({
        space: { $type: 'dimension', 1: { $value: { value: 4, unit: 'px' } } },
      }),
      'site.css': '.a { margin: 3px; }\n.b { margin: 5px; }',
    });
    const result = (await check(
      { detail: 'grouped' },
      { files: await openProject(root), rules, media: [] },
    )) as unknown as GroupedVerdict;
    const entry = result.findings.find((f) => f.ruleId === 'off-system-spacing');
    if (!entry || !('advice' in entry)) throw new Error('Expected a grouped spacing entry');
    const places = entry.advice.flatMap((a) => a.places.map((p) => ({ ...p, message: a.message })));
    expect(places).toEqual([
      expect.objectContaining({
        line: 1,
        observed: '3px',
        tokens: [expect.stringMatching(/^space\.1 /)],
      }),
      expect.objectContaining({
        line: 2,
        observed: '5px',
        tokens: [expect.stringMatching(/^space\.1 /)],
      }),
    ]);
    expect(places[0]?.message).toMatch(/<token>/);
  });
});

test('groups by default, when the caller names no detail', async () => {
  const root = makeProject({ ...TOKENS, 'site.css': SHEET });
  const result = (await checkTool().run({}, root)) as GroupedVerdict;
  const entry = result.findings.find((f) => f.ruleId === 'off-system-colour');
  expect(entry).toHaveProperty('advice');
  expect(result.coverage.read).toEqual({ css: 1, 'design-tokens': 1, 'swash-json': 1 });
});
