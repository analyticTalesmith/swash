// From ../prism src/logic/checks/budget.test.ts at e84c223: no scenario has a per-section budget.
import { expect, test } from 'vitest';
import { budgetFindings } from '../src/checks/budget';
import type { Rule } from '@swash/design';

const rule: Rule = {
  layer: 'shipped',
  record: {
    id: 'test-style',
    tier: 'style',
    budgetPer: 'section',
    statement: 'Keep variety.',
    guidance: 'Keep variety.',
    why: 'Variety helps.',
    params: { maximum: 1 },
    detectors: [],
    exceptions: 'with-reason',
  },
};

const ASK =
  '3 items in this section, a common default of generated design (the budget is 1); record a reason for it from the brand, the aesthetic, the sector or the brief in design/reasons.md, or make another choice';

test('counts each section independently and reports the total at each excess occurrence', () => {
  const occurrences = ['a', 'b', 'a', 'a'].map((section, index) => ({
    section,
    location: { file: 'page.html', line: index + 1, column: 1 },
    observed: section,
  }));
  const findings = budgetFindings(rule, 'test-detector', ['item', 'items'], occurrences);
  expect(findings.map((finding) => [finding.location, finding.message])).toEqual([
    [{ file: 'page.html', line: 3, column: 1 }, ASK],
    [{ file: 'page.html', line: 4, column: 1 }, ASK],
  ]);
});
