// From ../prism tests/features/token-colour-displayable.test.ts at e84c223.
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import { openProject } from '../support';
import { loadShippedRules } from '@swash/design';
import { check } from '../support';
import type { Verdict } from '../../src/schemas/verdict';
import { makeProject, REPO } from '../support';

const feature = await loadFeature(
  path.join(REPO, 'specs/features/token-colour-displayable.feature'),
);
describeFeature(feature, ({ Scenario }) => {
  Scenario('reports-an-out-of-range-colour-token-at-its-value', ({ Given, When, Then }) => {
    let root = '';
    let verdict: Verdict;
    Given('a token file with an out of range teal and an in range white', () => {
      root = makeProject({
        'design/swash.json': '{}',
        'design/tokens/color.json':
          '{\n  "color": {\n    "$type": "color",\n    "teal": {\n      "$value": { "colorSpace": "oklch", "components": [0.55, 0.11, 195] }\n    },\n    "white": { "$value": { "colorSpace": "srgb", "components": [1, 1, 1] } }\n  }\n}\n',
      });
    });
    When('the project is checked for displayable colours', async () => {
      const rules = await loadShippedRules();
      verdict = await check(
        { rules: ['token-colour-displayable'] },
        { files: await openProject(root), rules, media: [] },
      );
    });
    Then('teal is reported at its value with the displayed colour and no fix', () => {
      expect(verdict.findings).toHaveLength(1);
      expect(verdict.findings[0]).toMatchObject({
        ruleId: 'token-colour-displayable',
        location: { file: 'design/tokens/color.json', line: 5 },
        message: 'is outside the colours screens show; it shows as #008585',
      });
      expect(verdict.findings[0]?.fix).toBeUndefined();
    });
  });
});
