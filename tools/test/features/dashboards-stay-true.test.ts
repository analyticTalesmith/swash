import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import { knowledgeTools, shippedCorpus } from '@swash/knowledge';

const REPO = path.resolve(import.meta.dirname, '../../..');
const feature = await loadFeature(path.join(REPO, 'specs/features/dashboards-stay-true.feature'));
const [search, get] = knowledgeTools(shippedCorpus());

describeFeature(feature, ({ Scenario }) => {
  Scenario('a-dashboard-request-finds-the-changed-data-rule', ({ Given, When, Then }) => {
    const requests = [
      'KPI dashboard for monthly sales',
      'live operations dashboard',
      'observability dashboard with drill-down',
    ];
    let found: string[][] = [];
    Given('requests for a monthly report and for a live operations page', () => {});
    When('Claude looks up how that screen works', () => {
      found = requests.map((query) =>
        (search!.run(search!.input.parse({ query, kind: 'ux', limit: 3 })) as any).results.map(
          (r: any) => r.id,
        ),
      );
    });
    Then(
      'each finds the dashboard entry, and it asks for the page to be tried on data it was not built on',
      () => {
        for (const ids of found) expect(ids).toContain('dashboard-layout');
        const entry = get!.run(get!.input.parse({ id: 'dashboard-layout' })) as any;
        expect(entry.body).toContain('try the page on data it was not built on');
      },
    );
  });
});
