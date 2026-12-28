// From ../prism tests/features/adopt-project.test.ts at e84c223, its two check scenarios.
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { loadShippedRules } from '@swash/design';
import { expect } from 'vitest';
import type { Verdict } from '../../src/schemas/verdict';
import { check, makeProject, openProject, REPO } from '../support';

const feature = await loadFeature(
  path.join(REPO, 'specs/features/check-component-entries.feature'),
);
const rules = await loadShippedRules();

describeFeature(feature, ({ Scenario }) => {
  let root = '';
  let findings: Verdict['findings'] = [];
  const run = async () => {
    findings = (await check({}, { files: await openProject(root), rules, media: [] })).findings;
  };

  Scenario('reports-an-exported-component-without-an-entry', ({ Given, When, Then }) => {
    Given('a project has a component entry and an undocumented exported component', () => {
      root = makeProject({
        'design/swash.json': '{}',
        'design/components/button.md':
          '---\nid: button\ncode: src/button.tsx\nexport: Button\n---\n',
        'src/button.tsx': 'export function Button() { return null; }',
        'src/card.tsx': 'export { Card };\nfunction Card() { return null; }',
      });
    });
    When('the project is checked', run);
    Then('the undocumented component is reported at its export', () => {
      expect(findings.filter((x) => x.ruleId === 'component-entry-present')).toMatchObject([
        { observed: 'Card', location: { file: 'src/card.tsx', line: 1 } },
      ]);
    });
  });

  Scenario('leaves-a-project-without-component-entries-alone', ({ Given, When, Then }) => {
    Given('a project has no component entries and an exported component', () => {
      root = makeProject({
        'design/swash.json': '{}',
        'src/card.tsx': 'export function Card() { return null; }',
      });
    });
    When('that project is checked', run);
    Then('there is no component-entry-present finding', () => {
      expect(findings.filter((x) => x.ruleId === 'component-entry-present')).toEqual([]);
    });
  });
});
