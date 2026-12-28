// From ../prism tests/features/stress-previews.test.ts at e84c223 (the transform); the stale-preview scenarios
// are Swash's own.
import { rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { BOARD_HEADER, loadShippedRules } from '@swash/design';
import { expect, test } from 'vitest';
import { pageStamp, stress, type StressCase } from '../../src';
import type { Verdict } from '../../src/schemas/verdict';
import { check, makeProject, openProject, REPO, writeFiles } from '../support';

const feature = await loadFeature(path.join(REPO, 'specs/features/stress-previews.feature'));
const rules = await loadShippedRules();
const KINDS: StressCase[] = ['long', 'empty', 'translated', 'rtl'];
const PARAMS = { longFactor: 2, longWordCharacters: 24, translationFactor: 1.4 };
const PAGE = '<html><body><p>Hello</p></body></html>';

// From ../prism src/data/random.ts at e84c223 (seededRandom, which the system module brings): the caller of
// stress gives its random numbers, so the test gives a seeded sequence.
function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

const preview = (kind: StressCase) => `design/board/stress/home/${kind}.html`;

/** A project with a saved page and its stress previews, written as the board's writer writes them. */
function savedPage(): string {
  const root = makeProject({
    'design/swash.json': JSON.stringify({
      pages: [{ id: 'home', title: 'Home', file: 'index.html', widths: [390] }],
    }),
    'index.html': PAGE,
  });
  const stamp = pageStamp([{ file: 'index.html', text: PAGE }]);
  for (const kind of KINDS)
    writeFiles(root, {
      [preview(kind)]: `${BOARD_HEADER}\n${stamp}\n${stress(PAGE, kind, PARAMS, seededRandom(0))}`,
    });
  return root;
}

const stale = (verdict: Verdict) =>
  verdict.findings.filter((f) => f.ruleId === 'generated-files-current');

describeFeature(feature, ({ ScenarioOutline, Scenario }) => {
  let root = '';
  let verdict: Verdict;
  const run = async () => {
    verdict = await check({}, { files: await openProject(root), rules, media: [] });
  };

  ScenarioOutline('transform-content-deterministically', ({ Given, When, Then }, variables) => {
    const kind = (variables as Record<string, string>).case as StressCase;
    const html =
      '<!doctype html><html lang="en"><body><p data-swash-sample>Hello</p><input value="Joe"><textarea>Hi</textarea><script>Hello</script></body></html>';
    let result = '';
    Given('a small page with sample content', () => {});
    When('it is transformed for "<case>"', () => {
      result = stress(html, kind, PARAMS, seededRandom(0));
    });
    Then('the "<case>" content is stressed and repeatable', () => {
      expect(result).toBe(stress(html, kind, PARAMS, seededRandom(0)));
      if (kind === 'long') expect(result).toMatch(/Hello [a-z ]*[a-z]{24}<\/p>/);
      if (kind === 'empty') {
        expect(result).toContain('<p data-swash-sample></p>');
        expect(result).toContain('<input value="">');
        expect(result).toContain('<textarea></textarea>');
      }
      if (kind === 'translated') expect(result).toMatch(/\[\u0124\u00e9\u013a\u013a\u00f3[^\]]+\]/);
      if (kind === 'rtl') expect(result).toContain('<html lang="ar" dir="rtl">');
      expect(result).toContain('<script>Hello</script>');
    });
  });

  Scenario('plans-stress-pages-at-their-saved-page-s-widths', ({ Given, When, Then }) => {
    Given('a saved page at the width 390 and its four stress previews', () => {
      root = savedPage();
    });
    When('the project is checked', run);
    Then('the render plan includes its stress pages at the width 390', () => {
      for (const kind of KINDS)
        expect(verdict.renderPlan?.pages.find((p) => p.page === preview(kind))?.widths).toEqual([
          390,
        ]);
    });
  });

  Scenario('passes-a-stress-page-whose-saved-page-is-unchanged', ({ Given, When, Then }) => {
    Given('a saved page and its four stress previews', () => {
      root = savedPage();
    });
    When('the project is checked', run);
    Then('there is no "generated-files-current" finding', () => {
      expect(stale(verdict)).toEqual([]);
    });
  });

  Scenario('reports-a-stress-page-whose-saved-page-changed', ({ Given, And, When, Then }) => {
    Given('a saved page and its four stress previews', () => {
      root = savedPage();
    });
    And('the saved page is changed afterwards', () => {
      writeFileSync(path.join(root, 'index.html'), '<html><body><p>Hi</p></body></html>');
    });
    When('the project is checked', run);
    Then('each stress preview has a "generated-files-current" finding saying "is stale"', () => {
      expect(stale(verdict).map((f) => [f.location, f.message.split(':')[0]])).toEqual(
        KINDS.map((kind) => preview(kind))
          .sort()
          .map((file) => [{ file, line: 1, column: 1 }, 'is stale']),
      );
    });
  });

  Scenario('reports-a-stress-page-whose-saved-page-is-gone', ({ Given, And, When, Then }) => {
    Given('a saved page and its four stress previews', () => {
      root = savedPage();
    });
    And('the saved page is deleted and taken off the list afterwards', () => {
      rmSync(path.join(root, 'index.html'));
      writeFileSync(path.join(root, 'design/swash.json'), '{}');
    });
    When('the project is checked', run);
    Then(
      'each stress preview has a "generated-files-current" finding saying "is no longer produced"',
      () => {
        expect(stale(verdict)).toHaveLength(KINDS.length);
        for (const finding of stale(verdict))
          expect(finding.message).toBe('is no longer produced: index.html is gone');
      },
    );
  });

  Scenario('reports-a-generated-page-with-no-stamp', ({ Given, When, Then }) => {
    Given('a saved page and a stress preview with the generated header and no stamp', () => {
      root = makeProject({
        'design/swash.json': '{}',
        'index.html': PAGE,
        [preview('long')]: `${BOARD_HEADER}\n${PAGE}`,
      });
    });
    When('the project is checked', run);
    Then(
      'the preview has a "generated-files-current" finding saying "does not say what it was made from"',
      () => {
        expect(stale(verdict)).toHaveLength(1);
        expect(stale(verdict)[0]?.message).toContain('does not say what it was made from');
      },
    );
  });
});

test('empty clears a whitespace-only textarea value', () => {
  expect(
    stress('<html><body><textarea>  </textarea></body></html>', 'empty', PARAMS, seededRandom(0)),
  ).toBe('<html><body><textarea></textarea></body></html>');
});
