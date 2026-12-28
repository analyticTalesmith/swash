// The checks-module card's own scenario, through the check tool as the local server runs it.
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import { checkTool } from '../../src';
import type { Verdict } from '../../src/schemas/verdict';
import { makeProject, projectInto, REPO } from '../support';

const feature = await loadFeature(path.join(REPO, 'specs/features/check-code.feature'));

describeFeature(feature, ({ Scenario }) => {
  Scenario('finds-an-off-system-colour', ({ Given, When, Then }) => {
    let root = '';
    let verdict: Verdict;
    Given(
      'a project with a design folder and a CSS file that types a colour no token holds',
      () => {
        root = makeProject({
          'design/swash.json': '{}',
          'design/tokens/color.json': JSON.stringify({
            color: {
              $type: 'color',
              ink: { $value: { colorSpace: 'srgb', components: [0.1, 0.1, 0.1], hex: '#1a1a1a' } },
            },
          }),
          'src/app.css': 'body {\n  color: #ff0000;\n}\n',
        });
        projectInto(root);
      },
    );
    When('the check runs on that file', async () => {
      const tool = checkTool();
      verdict = (await tool.run(tool.input.parse({ paths: ['src/app.css'] }), root)) as Verdict;
    });
    Then('it reports the colour with its line and the nearest token', () => {
      expect(verdict.findings.filter((f) => f.ruleId === 'off-system-colour')).toMatchObject([
        {
          observed: '#ff0000',
          location: { file: 'src/app.css', line: 2 },
          message: expect.stringContaining('color.ink'),
        },
      ]);
    });
  });
});
