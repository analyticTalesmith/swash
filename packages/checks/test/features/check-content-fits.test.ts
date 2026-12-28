// From ../prism tests/features/check-content-fits.test.ts at e84c223.
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import { runDetectors } from '../../src/render/detectors/run';
import type { Snapshot } from '../../src/schemas/snapshot';
import { loadShippedRules } from '@swash/design';
import { REPO } from '../support';

const feature = await loadFeature(path.join(REPO, 'specs/features/check-content-fits.feature'));
describeFeature(feature, ({ ScenarioOutline }) => {
  ScenarioOutline('reports-content-that-does-not-fit', ({ Given, When, Then }, variables) => {
    const vars = variables as Record<string, string>;
    let findings: ReturnType<typeof runDetectors>['findings'] = [];
    Given('a snapshot with "<case>"', () => {});
    When('content fits is checked', async () => {
      const rule = (await loadShippedRules()).find((r) => r.record.id === 'content-fits');
      expect(rule).toBeDefined();
      if (!rule) return;
      const kind = vars.case;
      const root = {
        selector: 'html',
        tag: 'html',
        text: '',
        parent: null,
        box: { width: 390, height: 900 },
        scroll: { width: kind === 'page wider' ? 500 : 390, height: 900 },
        client: { width: 390, height: 900 },
        overflowX: 'visible',
        overflowY: 'visible',
        textOverflow: 'clip',
      };
      const box = {
        ...root,
        selector: '#clip',
        tag: 'div',
        parent: 0,
        text: 'Long text',
        box: { width: 100, height: 20 },
        scroll: { width: kind === 'clipped fits' ? 100 : 200, height: 20 },
        client: { width: 100, height: 20 },
        overflowX: kind === 'visible overflow' ? 'visible' : 'hidden',
        textOverflow: kind === 'ellipsis' ? 'ellipsis' : 'clip',
      };
      const child = {
        ...box,
        selector: '#text',
        parent: 1,
        overflowX: 'visible',
        box: { x: kind === 'ancestor overflow' ? 80 : 10, y: 0, width: 40, height: 20 },
        scroll: { width: 40, height: 20 },
        client: { width: 40, height: 20 },
      };
      if (kind === 'ancestor overflow' || kind === 'decoration overflow') {
        box.text = '';
        box.box = { ...box.box, x: 0, y: 0 } as typeof box.box;
      }
      const snapshot = (kind === 'ancestor overflow' || kind === 'decoration overflow'
        ? [root, box, child]
        : kind?.startsWith('page')
          ? [root]
          : [root, box]) as unknown as Snapshot;
      findings = runDetectors(
        snapshot,
        { [rule.record.id]: rule.record },
        { version: 1, planId: 'x', page: 'index.html', width: 390 },
      ).findings;
    });
    Then('the finding is "<selector>" with "<message>"', () => {
      if (vars.selector === 'none') expect(findings).toEqual([]);
      else expect(findings).toMatchObject([{ selector: vars.selector, message: vars.message }]);
    });
  });
});
