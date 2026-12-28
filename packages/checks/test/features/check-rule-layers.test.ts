// From ../prism tests/features/resolve-rule-layers.test.ts at e84c223: the scenarios of the check applying the
// rule layers (design-module validates and resolves them).
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { loadShippedRules, type Rule } from '@swash/design';
import { expect } from 'vitest';
import type { Verdict } from '../../src/schemas/verdict';
import { check, makeProject, openProject, REPO } from '../support';
import { type AllowedNumber, findTypedNumbers, type TypedNumber } from '../thresholds';

const feature = await loadFeature(path.join(REPO, 'specs/features/check-rule-layers.feature'));
const shipped = await loadShippedRules();

const SETTINGS = { 'design/swash.json': '{}' };
const STYLESHEET = { 'styles/site.css': 'p { font-size: 0.875rem; }\n' };
const GRADIENT_HEADING = {
  'styles/site.css':
    'h1 { background-image: linear-gradient(red, blue); background-clip: text; color: transparent; }\n',
};
const RAISE_MINIMUM = {
  'design/rules/text-size-relative.yaml': 'id: text-size-relative\nparams:\n  minimumRem: 1\n',
};

/** The checks' logic: Prism's src/logic/ parts that came here, and the quick check's rules (the parsers and
 * schemas hold no rules; the collector only reads the page). */
const LOGIC = ['checks', 'render', 'verify', 'stress', 'browser/designCheck.ts'].map((part) =>
  path.join(REPO, 'packages/checks/src', part),
);

/** Numbers in the checks that are not thresholds. */
const ALLOWED: readonly AllowedNumber[] = [
  {
    file: 'packages/checks/src/checks/filmWords.ts',
    value: 1000,
    reason: 'thousandths, the precision a film’s times are kept in',
  },
  {
    file: 'packages/checks/src/checks/filmWords.ts',
    value: 10,
    reason: 'tenths of a second, as a person writes a rest',
  },
  {
    file: 'packages/checks/src/render/filmFlash.ts',
    value: 160,
    reason: 'the width in pixels a film is drawn at to be measured',
  },
  {
    file: 'packages/checks/src/render/filmFlash.ts',
    value: 16,
    reason: 'the columns its light is measured in',
  },
  {
    file: 'packages/checks/src/render/filmFlash.ts',
    value: 9,
    reason: 'the rows its light is measured in',
  },
  {
    file: 'packages/checks/src/render/filmFlash.ts',
    value: 30,
    reason: 'pictures a second, the rate a film is exported at',
  },
  {
    file: 'packages/checks/src/render/filmFlash.ts',
    value: 1e-6,
    reason: 'so a time that is whole does not round up',
  },
  {
    file: 'packages/checks/src/render/filmFlash.ts',
    value: 2,
    reason: 'a flash is two opposing changes',
  },
  {
    file: 'packages/checks/src/render/filmFlash.ts',
    value: 10,
    reason: 'tenths of a second, as the times are said',
  },
  {
    file: 'packages/checks/src/render/detectors/wordsOnPaper.ts',
    value: 96,
    reason: 'CSS pixels in an inch',
  },
  {
    file: 'packages/checks/src/render/detectors/wordsOnPaper.ts',
    value: 72,
    reason: 'points in an inch',
  },
  {
    file: 'packages/checks/src/render/detectors/wordsOnPaper.ts',
    value: 2,
    reason: 'half a box, and hundredths of an inch',
  },
  {
    file: 'packages/checks/src/render/detectors/foldsStayWhole.ts',
    value: 2,
    reason: 'the middle of a run of points',
  },
  {
    file: 'packages/checks/src/checks/shareTags.ts',
    value: 10_000,
    reason: 'how long to wait for a running page to answer',
  },
  {
    file: 'packages/checks/src/render/plan.ts',
    value: 0o700,
    reason: 'a folder only its owner opens',
  },
  {
    file: 'packages/checks/src/render/plan.ts',
    value: 0o077,
    reason: 'the group and other permissions',
  },
  {
    file: 'packages/checks/src/render/plan.ts',
    value: 0o600,
    reason: 'a file only its owner reads',
  },
  {
    file: 'packages/checks/src/render/detectors/figures.ts',
    value: 0.5,
    reason: 'half a unit in the last digit a label shows',
  },
  {
    file: 'packages/checks/src/render/detectors/figures.ts',
    value: 10,
    reason: 'the decimal base of a label’s digits',
  },
  {
    file: 'packages/checks/src/render/detectors/figures.ts',
    value: 1e-9,
    reason: 'floating-point error when comparing a label with its value',
  },
  { file: 'packages/checks/src/render/detectors/background.ts', value: 255, reason: 'sRGB white' },
  {
    file: 'packages/checks/src/render/detectors/contrast.ts',
    value: 100,
    reason: 'rounding to two decimal places',
  },
  {
    file: 'packages/checks/src/render/detectors/contrast.ts',
    value: 255,
    reason: 'sRGB channel scale',
  },
  {
    file: 'packages/checks/src/render/detectors/contrast.ts',
    value: 0.04045,
    reason: 'sRGB linearization',
  },
  {
    file: 'packages/checks/src/render/detectors/contrast.ts',
    value: 12.92,
    reason: 'sRGB linearization',
  },
  {
    file: 'packages/checks/src/render/detectors/contrast.ts',
    value: 0.055,
    reason: 'sRGB linearization',
  },
  {
    file: 'packages/checks/src/render/detectors/contrast.ts',
    value: 1.055,
    reason: 'sRGB linearization',
  },
  {
    file: 'packages/checks/src/render/detectors/contrast.ts',
    value: 2.4,
    reason: 'sRGB linearization',
  },
  {
    file: 'packages/checks/src/render/detectors/contrast.ts',
    value: 0.2126,
    reason: 'relative luminance',
  },
  {
    file: 'packages/checks/src/render/detectors/contrast.ts',
    value: 0.7152,
    reason: 'relative luminance',
  },
  {
    file: 'packages/checks/src/render/detectors/contrast.ts',
    value: 0.0722,
    reason: 'relative luminance',
  },
  {
    file: 'packages/checks/src/render/detectors/contrast.ts',
    value: 0.05,
    reason: 'contrast ratio',
  },
  {
    file: 'packages/checks/src/render/detectors/contrast.ts',
    value: 16,
    reason: 'hexadecimal radix',
  },
  {
    file: 'packages/checks/src/render/detectors/contrast.ts',
    value: 2,
    reason: 'hexadecimal width',
  },
  {
    file: 'packages/checks/src/render/detectors/nonTextContrast.ts',
    value: 2,
    reason: 'ratio decimal places',
  },
  {
    file: 'packages/checks/src/render/detectors/textContrast.ts',
    value: 2,
    reason: 'ratio decimal places',
  },
  {
    file: 'packages/checks/src/render/detectors/textContrast.ts',
    value: 700,
    reason: 'bold font weight',
  },
  {
    file: 'packages/checks/src/render/detectors/targetSize.ts',
    value: 2,
    reason: 'circle radius and box centre',
  },
  {
    file: 'packages/checks/src/render/detectors/tells.ts',
    value: 255,
    reason: 'sRGB channel scale',
  },
  {
    file: 'packages/checks/src/render/cap.ts',
    value: 20,
    reason: 'maximum findings per rule per page',
  },
  { file: 'packages/checks/src/render/plan.ts', value: 16, reason: 'plan id length' },
  {
    file: 'packages/checks/src/browser/designCheck.ts',
    value: 0.5,
    reason:
      'near-alignment has no rule record yet; how far apart two edges on one line may be, in px',
  },
  {
    file: 'packages/checks/src/browser/designCheck.ts',
    value: 0.95,
    reason:
      'near-alignment has no rule record yet; the share of the page width at which a box is a wrapper',
  },
  {
    file: 'packages/checks/src/browser/designCheck.ts',
    value: 0.3,
    reason: 'near-alignment has no rule record yet; the opacity at which a background makes a box',
  },
  {
    file: 'packages/checks/src/browser/designCheck.ts',
    value: 8,
    reason: 'near-alignment has no rule record yet; the shortest side of a block, in px',
  },
  {
    file: 'packages/checks/src/render/detectors/nearAlignment.ts',
    value: 2,
    reason: 'the middle of a box is half its width or height',
  },
  {
    file: 'packages/checks/src/browser/designCheck.ts',
    value: 400,
    reason:
      'near-alignment has no rule record yet; how far apart two elements of one container may be, in px',
  },
  {
    file: 'packages/checks/src/browser/designCheck.ts',
    value: 120,
    reason:
      'near-alignment has no rule record yet; how far apart elements of neighbouring containers may be, in px',
  },
  {
    file: 'packages/checks/src/browser/designCheck.ts',
    value: 3,
    reason: 'text-overlap has no rule record yet; its share is a third',
  },
  {
    file: 'packages/checks/src/browser/designCheck.ts',
    value: 4,
    reason: 'text-overlap has no rule record yet; its minimum overlap in px',
  },
  {
    file: 'packages/checks/src/render/detectors/textOverlap.ts',
    value: 2,
    reason: 'halves: a centred em box and a box centre',
  },
  {
    file: 'packages/checks/src/render/detectors/headingHasContent.ts',
    value: 2,
    reason: "ARIA's default aria-level for role=heading",
  },
  {
    file: 'packages/checks/src/render/plan.ts',
    value: 900,
    reason: 'height a page without a canvas height is rendered at',
  },
  {
    file: 'packages/checks/src/checks/pageStamp.ts',
    value: 2,
    reason: 'the header and stamp lines',
  },
  {
    file: 'packages/checks/src/checks/cssFontSizeUnit.ts',
    value: 4,
    reason: 'decimal places kept when converting px to rem',
  },
  {
    file: 'packages/checks/src/render/detectors/cornerFit.ts',
    value: 2,
    reason: 'a pill or circle is rounded by half its shorter side',
  },
  {
    file: 'packages/checks/src/render/detectors/cornerFit.ts',
    value: 3,
    reason: "a box's four corners, numbered clockwise",
  },
  {
    file: 'packages/checks/src/render/detectors/cornerFit.ts',
    value: 4,
    reason: "a box's four corners",
  },
  {
    file: 'packages/checks/src/render/detectors/cornerFit.ts',
    value: 255,
    reason: 'sRGB channel scale',
  },
  {
    file: 'packages/checks/src/browser/designCheck.ts',
    value: 16,
    reason:
      'corner-fit has no rule record yet; the most space at which two corners are compared, and the largest corner where a page states none, in px',
  },
  {
    file: 'packages/checks/src/browser/designCheck.ts',
    value: 2,
    reason:
      'corner-fit has no rule record yet; how many inner corners of space still compare, and the px a corner may be off',
  },
  {
    file: 'packages/checks/src/browser/designCheck.ts',
    value: 24,
    reason: 'corner-fit has no rule record yet; the shortest side of a layer, in px',
  },
  {
    file: 'packages/checks/src/browser/designCheck.ts',
    value: 500,
    reason: 'corner-fit has no rule record yet; a radius variable this large rounds a pill, in px',
  },
];

function logicSources(): { file: string; text: string }[] {
  return LOGIC.flatMap((part) =>
    part.endsWith('.ts')
      ? [part]
      : readdirSync(part, { recursive: true, encoding: 'utf8' })
          .filter((name) => name.endsWith('.ts'))
          .map((name) => path.join(part, name)),
  )
    .sort()
    .map((absolute) => ({
      file: path.relative(REPO, absolute).replaceAll('\\', '/'),
      text: readFileSync(absolute, 'utf8'),
    }));
}

function newRule(id: string, lines: string[]): Record<string, string> {
  return { [`design/rules/${id}.yaml`]: [`id: ${id}`, ...lines, ''].join('\n') };
}

const BRAND_VOICE = newRule('brand-voice-plain', [
  'tier: judgment',
  "statement: Interface text uses the plain words of the brand's voice.",
  "guidance: Write labels and messages in the brand's plain voice.",
  'why: The brand promises clarity.',
  'params: {}',
  'detectors: []',
  'exceptions: never',
]);

async function checkProject(root: string, paths?: string[]): Promise<Verdict> {
  return check(paths ? { paths } : {}, {
    files: await openProject(root),
    rules: shipped,
    media: [],
  });
}

function textSizeFinding(verdict: Verdict) {
  return verdict.findings.find((f) => f.ruleId === 'text-size-relative');
}

describeFeature(feature, ({ Scenario, Rule }) => {
  Scenario(
    'applies-the-shipped-values-when-the-project-has-no-rule-layer',
    ({ Given, When, Then }) => {
      let root = '';
      let verdict: Verdict;
      Given('a project whose stylesheet sets a text size of 0.875rem', () => {
        root = makeProject({ ...SETTINGS, ...STYLESHEET });
      });
      When('the project is checked', async () => {
        verdict = await checkProject(root);
      });
      Then('there is no finding for "text-size-relative"', () => {
        expect(textSizeFinding(verdict)).toBeUndefined();
      });
    },
  );

  Scenario('applies-a-project-s-stricter-floor', ({ Given, And, When, Then }) => {
    let root = '';
    let verdict: Verdict;
    Given('a project whose stylesheet sets a text size of 0.875rem', () => {
      root = makeProject({ ...SETTINGS, ...STYLESHEET });
    });
    And('a rule layer file raising the minimum text size of "text-size-relative" to 1rem', () => {
      root = makeProject({ ...SETTINGS, ...STYLESHEET, ...RAISE_MINIMUM });
    });
    When('the project is checked', async () => {
      verdict = await checkProject(root);
    });
    Then('there is a finding for "text-size-relative" from the "project" layer', () => {
      expect(textSizeFinding(verdict)?.layer).toBe('project');
    });
    And('its message says the text size is below the minimum of 1rem', () => {
      expect(textSizeFinding(verdict)?.message).toContain('below the minimum of 1rem');
    });
  });

  Scenario('reads-the-rule-layer-whatever-paths-are-checked', ({ Given, And, When, Then }) => {
    let root = '';
    let verdict: Verdict;
    Given('a project whose stylesheet sets a text size of 0.875rem', () => {
      root = makeProject({ ...SETTINGS, ...STYLESHEET });
    });
    And('a rule layer file raising the minimum text size of "text-size-relative" to 1rem', () => {
      root = makeProject({ ...SETTINGS, ...STYLESHEET, ...RAISE_MINIMUM });
    });
    When('only the stylesheet is checked', async () => {
      verdict = await checkProject(root, ['styles/site.css']);
    });
    Then('there is a finding for "text-size-relative" from the "project" layer', () => {
      expect(textSizeFinding(verdict)?.layer).toBe('project');
    });
  });

  Scenario('lists-the-shipped-floor-rules-that-need-a-render', ({ Given, When, Then, And }) => {
    let root = '';
    let verdict: Verdict;
    Given('a project with a page', () => {
      root = makeProject({ ...SETTINGS, 'index.html': '<h1>Hello</h1><p>A page.</p>' });
    });
    When('the project is checked', async () => {
      verdict = await checkProject(root);
    });
    Then(
      'the coverage lists "text-contrast-minimum", "touch-target-minimum", "line-length-maximum" and "text-size-relative" as needing a render',
      () => {
        expect(verdict.coverage.needsRender).toEqual([
          'card-in-card',
          'card-row-three',
          'card-shadow-most',
          'card-side-bar',
          'content-fits',
          'figure-connectors-clear',
          'figure-key-matches-marks',
          'figure-labels-clear',
          'figure-values-match-data',
          'film-does-not-flash',
          'fits-the-canvas',
          'folds-stay-whole',
          'line-length-maximum',
          'non-text-contrast-minimum',
          'palette-orange-green',
          'pill-badge-justified',
          'slider-does-something',
          'slider-level-holds',
          'talk-text-minimum',
          'text-contrast-minimum',
          'text-size-relative',
          'thumbnail-text-minimum',
          'touch-target-minimum',
          'words-hold-on-paper',
        ]);
      },
    );
    And('the result is "incomplete" or has findings, never "clean"', () => {
      expect(verdict.result).not.toBe('clean');
    });
  });

  Scenario('adds-a-project-s-own-judgment-rule', ({ Given, When, Then }) => {
    let root = '';
    let verdict: Verdict;
    Given('a project with a new rule layer file for a judgment rule "brand-voice-plain"', () => {
      root = makeProject({ ...SETTINGS, ...BRAND_VOICE });
    });
    When('the project is checked', async () => {
      verdict = await checkProject(root);
    });
    Then('the coverage lists "brand-voice-plain" as needing a person', () => {
      expect(verdict.coverage.needsPerson).toContain('brand-voice-plain');
    });
  });

  Scenario('refuses-a-shipped-rule-that-names-an-unknown-detector', ({ Given, When, Then }) => {
    let broken: Rule[] = [];
    let failure: unknown;
    Given('a shipped rule whose rendered detector is "computed-colour-magic"', () => {
      broken = shipped.map((rule) =>
        rule.record.id === 'touch-target-minimum'
          ? {
              ...rule,
              record: {
                ...rule.record,
                detectors: [{ id: 'computed-colour-magic', kind: 'rendered', formats: [] }],
              },
            }
          : rule,
      );
    });
    When('a project is checked with it', async () => {
      const files = await openProject(makeProject(SETTINGS));
      failure = await check({}, { files, rules: broken, media: [] }).then(
        () => undefined,
        (error: unknown) => error,
      );
    });
    Then('the check fails naming the rule and the detector', () => {
      expect(String(failure)).toContain('touch-target-minimum');
      expect(String(failure)).toContain('computed-colour-magic');
    });
  });

  Rule('A style or guard rule can be switched off with a reason', ({ RuleScenario }) => {
    RuleScenario(
      'switches-off-a-style-rule-and-lists-it-with-its-reason',
      ({ Given, And, When, Then }) => {
        let files: Record<string, string> = {};
        let verdict: Verdict;
        Given('a project whose stylesheet fills a heading with a gradient', () => {
          files = { ...SETTINGS, ...GRADIENT_HEADING };
        });
        And(
          'a rule layer file switching off "gradient-text" because "The brand mark is a gradient heading"',
          () => {
            files['design/rules/gradient-text.yaml'] =
              'id: gradient-text\noff: The brand mark is a gradient heading\n';
          },
        );
        When('the project is checked', async () => {
          verdict = await checkProject(makeProject(files));
        });
        Then('there is no finding for "gradient-text"', () => {
          expect(verdict.findings.filter((f) => f.ruleId === 'gradient-text')).toEqual([]);
        });
        And(
          'the coverage lists "gradient-text" as switched off because "The brand mark is a gradient heading"',
          () => {
            expect(verdict.coverage.rulesOff).toEqual([
              { ruleId: 'gradient-text', reason: 'The brand mark is a gradient heading' },
            ]);
            expect(verdict.coverage.rulesRun).not.toContain('gradient-text');
          },
        );
      },
    );
  });

  Rule('Thresholds live only in rule records', ({ RuleScenario }) => {
    RuleScenario('finds-no-typed-threshold-in-the-checks', ({ Given, When, Then }) => {
      let sources: { file: string; text: string }[] = [];
      let typed: TypedNumber[] = [];
      Given('the source files of every check', () => {
        sources = logicSources();
        expect(sources.length).toBeGreaterThan(0);
      });
      When('they are scanned for numbers', () => {
        typed = findTypedNumbers(sources, ALLOWED);
      });
      Then('every number is 0, 1 or on the named allow-list', () => {
        expect(typed).toEqual([]);
      });
    });

    RuleScenario('names-the-file-and-line-of-a-typed-threshold', ({ Given, When, Then }) => {
      const source = {
        file: 'packages/checks/src/checks/targets.ts',
        text: 'export const tooSmall = (px: number) =>\n  px < 44;\n',
      };
      let typed: TypedNumber[] = [];
      Given('a check source that compares a size with the number 44', () => undefined);
      When('it is scanned for numbers', () => {
        typed = findTypedNumbers([source], ALLOWED);
      });
      Then('the scan reports that file, its line and the number 44', () => {
        expect(typed).toEqual([{ file: source.file, line: 2, value: 44 }]);
      });
    });
  });
});
