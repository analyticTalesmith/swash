// From ../prism tests/features/check-reduced-motion.test.ts at e84c223.
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import { openProject } from '../support';
import { check } from '../support';
import type { Rule } from '@swash/design';
import { makeProject, REPO } from '../support';

const feature = await loadFeature(path.join(REPO, 'specs/features/check-reduced-motion.feature'));
const rule: Rule = {
  layer: 'shipped',
  record: {
    id: 'motion-reduced',
    tier: 'floor',
    statement: 'Motion has a reduced-motion version.',
    guidance: 'Provide reduced motion.',
    why: 'Motion can make people ill.',
    params: {},
    stricter: {},
    detectors: [{ id: 'css-motion-unguarded', kind: 'static', formats: ['css', 'html'] }],
    exceptions: 'never',
  },
};

describeFeature(feature, ({ ScenarioOutline }) => {
  ScenarioOutline(
    'checks-moving-declarations-and-their-guards',
    ({ Given, When, Then }, variables) => {
      const vars = variables as Record<string, string>;
      let findings: Awaited<ReturnType<typeof check>>['findings'];
      Given('the file "<file>" holding <source>', () => {});
      When('reduced motion is checked', async () => {
        const root = makeProject({ [vars.file ?? '']: vars.source ?? '' });
        findings = (await check({}, { files: await openProject(root), rules: [rule], media: [] }))
          .findings;
      });
      Then('the motion finding is "<observed>"', () => {
        if (vars.observed === 'none') expect(findings).toEqual([]);
        else {
          const offset = (vars.source ?? '').indexOf(vars.observed ?? '');
          expect(findings).toEqual([
            {
              ruleId: 'motion-reduced',
              tier: 'floor',
              layer: 'shipped',
              detector: 'css-motion-unguarded',
              location: { file: vars.file, line: 1, column: offset + 1 },
              observed: vars.observed,
              message:
                'moves with no reduced-motion version; add @media (prefers-reduced-motion: reduce)',
            },
          ]);
        }
      });
    },
  );
});
