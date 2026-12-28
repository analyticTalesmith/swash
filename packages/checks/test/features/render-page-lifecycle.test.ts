// From ../prism tests/features/render-page-lifecycle.test.ts at e84c223.
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import { renderPages } from '../../src/render/playwright';
import type { ScriptedPlan } from '../../src/schemas/renderPlan';
import { REPO } from '../support';
const feature = await loadFeature(path.join(REPO, 'specs/features/render-page-lifecycle.feature'));
describeFeature(feature, ({ Scenario }) => {
  Scenario('closes-each-page-before-opening-the-next', ({ Given, When, Then }) => {
    const events: string[] = [];
    let plan: ScriptedPlan;
    Given('a render plan with two pages', () => {
      plan = {
        version: 1,
        script: '',
        scriptFile: '',
        rules: [],
        pages: ['a.html', 'b.html'].map((page) => ({
          page,
          widths: [],
          canvases: [],
          planId: 'test',
          run: '',
        })),
      };
    });
    When('the browser renders the plan', async () => {
      await renderPages(REPO, plan, {
        newPage: () => {
          events.push('open');
          return Promise.resolve({
            goto: async () => {},
            evaluate: async () => {},
            setViewportSize: async () => {},
            close: () => {
              events.push('close');
              return Promise.resolve();
            },
          });
        },
        close: async () => {},
      });
    });
    Then('each page is closed before the next opens', () => {
      expect(events).toEqual(['open', 'close', 'open', 'close']);
    });
  });
});
