// Steps from ../prism tests/features/yaml-error.test.ts at e84c223.
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import { parseFrontMatter } from '../../src';
import { REPO } from '../support';

const feature = await loadFeature(path.join(REPO, 'specs/features/yaml-error.feature'));

describeFeature(feature, ({ Scenario }) => {
  Scenario('explains-text-after-a-quoted-list-item', ({ When, Then }) => {
    let message = '';
    When('front matter has text after a quoted list item', () => {
      const result = parseFrontMatter('---\nid: brief\nitems:\n  - "yes" more\n---\n', 'brief');
      if ('problem' in result) message = result.problem.message;
    });
    Then('the problem names the parser reason and line', () => {
      expect(message).toContain('Unexpected scalar at node end');
      expect(message).toContain('line 3');
    });
  });
});
