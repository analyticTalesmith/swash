import { readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { designCheckScript } from '../design-check-script';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { chromium, type Browser } from 'playwright-core';
import { afterAll, beforeAll, expect, test } from 'vitest';

const REPO = path.resolve(import.meta.dirname, '../../..');
const FIXTURES = path.join(REPO, 'tools/test/fixtures/design-check');
const SCRIPT = designCheckScript();
const feature = await loadFeature(path.join(REPO, 'specs/features/check-a-design.feature'));

// A phone and a desktop canvas: tiny text and pages wider than the screen show on the first, long lines on the second.
const WIDTHS = [375, 1280];

type Finding = { ruleId: string; selector: string; observed: string; message: string; fix: string };
type Report = { width: number; findings: Finding[] };

// Each faulty fixture holds one kind of problem, on the elements with the given ids.
const FAULTY: Record<string, { rule: string; elements: string[] }> = {
  'text-contrast.html': { rule: 'text-contrast-minimum', elements: ['#faint'] },
  'text-size.html': { rule: 'text-size-relative', elements: ['#tiny'] },
  'non-text-contrast.html': { rule: 'non-text-contrast-minimum', elements: ['#faint-input'] },
  'touch-target.html': { rule: 'touch-target-minimum', elements: ['#tiny-link', '#pixel-link'] },
  'line-length.html': { rule: 'line-length-maximum', elements: ['#long'] },
  'content-fits.html': { rule: 'content-fits', elements: ['#clipper'] },
  'text-overlap-image.html': { rule: 'text-overlap', elements: ['#title'] },
  'text-overlap-text.html': { rule: 'text-overlap', elements: ['#first', '#offer'] },
  'heading-has-content.html': {
    rule: 'heading-has-content',
    elements: ['#empty-section', '#empty'],
  },
};

// The check is a plain browser script, so it is tested in a real browser: the one Playwright ships if it was
// downloaded, else an installed Edge or Chrome (the CI runner has Chrome).
async function launch(): Promise<Browser> {
  for (const channel of [undefined, 'msedge', 'chrome']) {
    try {
      return await chromium.launch(channel ? { channel } : {});
    } catch {
      // Try the next browser.
    }
  }
  throw new Error('No browser could be started; install Microsoft Edge or Google Chrome.');
}

let browser: Browser;
beforeAll(async () => {
  browser = await launch();
});
afterAll(async () => {
  await browser?.close();
});

// What a runner installs before the page loads to record its uncaught errors and failed scripts, for the check to
// read (a script that runs after load cannot see what happened before it).
const RECORD_ERRORS = `
  window.__swashPageErrors = [];
  addEventListener('error', (event) => {
    window.__swashPageErrors.push(event.error?.message ?? event.message ?? 'A script failed to load: ' + event.target?.src);
  }, true);
`;

async function check(fixture: string): Promise<Report[]> {
  const page = await browser.newPage();
  try {
    await page.addInitScript(RECORD_ERRORS);
    await page.goto(pathToFileURL(path.join(FIXTURES, fixture)).href);
    const reports: Report[] = [];
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 800 });
      reports.push((await page.evaluate(SCRIPT)) as Report);
    }
    return reports;
  } finally {
    await page.close();
  }
}

describeFeature(feature, ({ Scenario, Rule }) => {
  Scenario('names-each-kind-of-problem', ({ Given, When, Then }) => {
    let fixtures: string[] = [];
    const results = new Map<string, Report[]>();
    Given('fixture designs, one per problem and one clean', () => {
      fixtures = [...Object.keys(FAULTY), 'clean.html'];
    });
    When('the check runs on each', async () => {
      for (const fixture of fixtures) results.set(fixture, await check(fixture));
    });
    Then(
      'it names the problem and its element in each faulty design, and passes the clean one',
      () => {
        for (const [fixture, { rule, elements }] of Object.entries(FAULTY)) {
          const findings = results.get(fixture)!.flatMap((report) => report.findings);
          // Only the planted problem: a rule firing on a clean part of the fixture is a false alarm.
          expect([...new Set(findings.map((f) => f.ruleId))], fixture).toEqual([rule]);
          for (const element of elements) {
            const named = findings.find((f) => f.selector === element);
            expect(named, `${fixture}: ${element}`).toBeDefined();
            expect(named!.fix, fixture).not.toBe('');
          }
        }
        expect(results.get('clean.html')!.flatMap((report) => report.findings)).toEqual([]);
      },
    );
  });

  Scenario('finds-a-page-that-throws-on-load', ({ Given, When, Then }) => {
    let reports: Report[] = [];
    Given('a page whose script throws on load', () => {});
    When('the rendered checks run', async () => {
      reports = await check('page-throws.html');
    });
    Then('there is a "page-errors" finding with the error message', () => {
      const found = reports.flatMap((r) => r.findings).filter((f) => f.ruleId === 'page-errors');
      expect(found.map((f) => f.observed)).toEqual([
        'an error on load: regions is not defined',
        'an error on load: regions is not defined',
      ]);
      expect(found[0]?.message).toContain('regions is not defined');
      expect(found[0]?.fix).not.toBe('');
    });
  });

  Scenario('finds-an-empty-chart', ({ Given, When, Then }) => {
    let reports: Report[] = [];
    Given('a page with an svg chart that draws no marks', () => {});
    When('the rendered checks run', async () => {
      reports = await check('empty-chart.html');
    });
    Then('there is a "page-errors" finding naming the chart', () => {
      const found = reports.flatMap((r) => r.findings).filter((f) => f.ruleId === 'page-errors');
      expect(found.map((f) => f.selector)).toEqual(['#sales-chart', '#sales-chart']);
      expect(found[0]?.message).toContain('draws no marks');
    });
  });

  Scenario('finds-an-edge-just-off-a-shared-line', ({ Given, When, Then }) => {
    let reports: Report[] = [];
    Given('three cards whose left edges are at 24px and a fourth at 26px', () => {});
    When('the rendered checks run', async () => {
      reports = await check('near-alignment.html');
    });
    Then('there is a "near-alignment" finding for the fourth card naming the line at 24px', () => {
      const found = reports.flatMap((r) => r.findings).filter((f) => f.ruleId === 'near-alignment');
      expect(found.map((f) => f.selector)).toEqual(['#fourth', '#fourth']);
      expect(found[0]?.observed).toContain('left edge at 26px');
      expect(found[0]?.message).toContain('24px');
      expect(found[0]?.message).toContain('#first');
    });
  });

  Scenario('leaves-a-deliberate-offset-alone', ({ Given, When, Then }) => {
    let reports: Report[] = [];
    Given("an element offset by 16px from its neighbours' line", () => {});
    When('the rendered checks run', async () => {
      reports = await check('deliberate-offset.html');
    });
    Then('there is no "near-alignment" finding for it', () => {
      expect(
        reports.flatMap((r) => r.findings).filter((f) => f.ruleId === 'near-alignment'),
      ).toEqual([]);
    });
  });

  Scenario('tells-claude-to-read-the-console-too', ({ Given, When, Then }) => {
    const names = ['design-build', 'design-deck'];
    let texts: string[] = [];
    Given("the skills that run the design check in Claude's own browser", () => {});
    When('their text is read', () => {
      texts = names.map((name) =>
        readFileSync(path.join(REPO, 'plugin/skills', name, 'SKILL.md'), 'utf8'),
      );
    });
    Then(
      'each tells Claude to read the console for errors as well, since a page opened that way has no recorder',
      () => {
        for (const text of texts) expect(text).toMatch(/console[^.]*errors?/i);
      },
    );
  });

  Rule(
    "A container's corners come from what it holds, plus the space between (card corners-grow-from-the-inside)",
    ({ RuleScenario }) => {
      // Each corner scenario is one fixture and what the check says about corners on it.
      const corners = (
        name: string,
        given: string,
        fixture: string,
        then: string,
        expected: (found: Finding[]) => void,
      ) =>
        RuleScenario(name, ({ Given, When, Then }) => {
          let reports: Report[] = [];
          Given(given, () => {});
          When('the page is checked', async () => {
            reports = await check(fixture);
          });
          Then(then, () => {
            for (const report of reports)
              expected(report.findings.filter((f) => f.ruleId === 'corner-fit'));
          });
        });
      const nothing = (found: Finding[]) => expect(found).toEqual([]);

      corners(
        'finds-corners-that-do-not-fit',
        'a button with 8px corners, 8px inside a card that also has 8px corners',
        'corners-misfit.html',
        'the card is reported, and 16px is suggested',
        (found) => {
          expect(found.map((f) => f.selector)).toEqual(['#card']);
          expect(found[0]?.observed).toContain('8px corners');
          expect(found[0]?.fix).toContain('16px');
        },
      );
      corners(
        'works-outward-through-every-layer',
        'an 8px button in a 16px card in a 24px tray, each with 8px of space',
        'corners-layers.html',
        'nothing is reported',
        nothing,
      );
      corners(
        'stops-at-the-largest-corner',
        'a system whose largest corner is 24px, and a button with 16px corners 12px inside a card with 24px corners',
        'corners-largest.html',
        'nothing is reported',
        nothing,
      );
      corners(
        'leaves-a-square-container-square',
        'a square card holding a rounded button',
        'corners-square.html',
        'nothing is reported',
        nothing,
      );
    },
  );
});

// The page's own radius variables set the largest corner: an 8px button 8px inside a card would ask for 16px.
test('no corner is suggested past the largest radius variable of the page', async () => {
  const found = (await check('corners-small-system.html'))
    .flatMap((report) => report.findings)
    .filter((f) => f.ruleId === 'corner-fit');
  expect(found[0]?.fix).toContain('give it 12px corners');
});

// One radius variable is a control's corner, not a scale with a largest, and a shadow's blur is no corner.
test('still names a misfit when the page declares no scale of corners', async () => {
  const found = (await check('corners-one-variable.html'))
    .flatMap((report) => report.findings)
    .filter((f) => f.ruleId === 'corner-fit');
  expect(found[0]?.fix).toContain('give it 16px corners');
});

// A lone variable of 16px or more is a limit: the sum of the layers here is 23px.
test('keeps to a lone radius variable that is large', async () => {
  const found = (await check('corners-one-large-variable.html'))
    .flatMap((report) => report.findings)
    .filter((f) => f.ruleId === 'corner-fit');
  expect(found[0]?.fix).toContain('give it 18px corners');
});
