import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect, vi } from 'vitest';
import { knowledgeTools, loadCorpus, parseEntry, type Entry } from '../../src';
import { KINDS } from '../../src/corpus';
import { BASELINE_RECALL_AT_5, GOLDEN } from '../golden';

const REPO = path.resolve(import.meta.dirname, '../../../..');
const CORPUS = path.join(REPO, 'packages/knowledge/corpus');
const feature = await loadFeature(
  path.join(REPO, 'specs/features/search-the-design-knowledge.feature'),
);

// "the retrieval eval runs" scores every golden query over the whole corpus: about 2.4 s alone, and over
// vitest's 5 s default under the full suite's parallel load. vitest-cucumber has no timeout per step (it
// collects every scenario before creating any test), so the 20 s limit covers this file's steps; the others take
// milliseconds. Making the eval faster, or giving it its own stage, is a later change.
vi.setConfig({ testTimeout: 20_000 });

const committed = loadCorpus(CORPUS);
const searchIn = (entries: Entry[], query: string, limit = 5) => {
  const [search] = knowledgeTools(entries);
  return (search!.run(search!.input.parse({ query, limit })) as any).results as any[];
};

// A corpus folder with one UX entry, and a sources register beside it when asked for.
function fixtureCorpus(entry: string, sources?: string): string {
  const root = mkdtempSync(path.join(tmpdir(), 'swash-knowledge-'));
  for (const folder of Object.values(KINDS))
    mkdirSync(path.join(root, 'corpus', folder), { recursive: true });
  writeFileSync(path.join(root, 'corpus/ux/stepper.md'), entry);
  if (sources) {
    mkdirSync(path.join(root, 'sources/ux'), { recursive: true });
    writeFileSync(path.join(root, 'sources/ux/stepper.yaml'), sources);
  }
  return path.join(root, 'corpus');
}

const STEPPER = [
  '---',
  'id: stepper',
  'name: Stepper',
  'summary: A multi-step form with a progress indicator.',
  '---',
  '',
  '## Steps',
  '',
  'Number each step and show which ones are done.',
  '',
  '## Validation',
  '',
  'Validate a step before moving on, and keep what was typed when going back.',
  '',
].join('\n');

describeFeature(
  feature,
  ({ Scenario }) => {
    Scenario('splits-an-entry-into-passages', ({ Given, When, Then, And }) => {
      let tree: Entry;
      Given('the tree-view entry, with requirements and "##" sections', () => {});
      When('the corpus loads', () => {
        tree = committed.find((e) => e.id === 'tree-view')!;
      });
      Then(
        'each requirement is a passage with the id "tree-view#<requirement id>" and its rule and when as text',
        () => {
          const p = tree.passages.find((x) => x.id === 'tree-view#arrow-key-descent')!;
          expect(p.text).toContain('Right arrow opens a closed node');
          expect(p.text).toContain('Any node that has children.');
          for (const id of [
            'single-tab-stop',
            'roving-tabindex',
            'indeterminate-tristate',
            'type-ahead',
          ])
            expect(tree.passages.map((x) => x.id)).toContain(`tree-view#${id}`);
        },
      );
      And('each "##" section is a passage with the id "tree-view#<heading slug>"', () => {
        const about = tree.passages.find((x) => x.id === 'tree-view#about')!;
        expect(about.heading).toBe('About');
        expect(about.text).toContain('Use a tree view for hierarchical navigation.');
      });
      And('an entry with neither is one passage, "<entry id>#about"', () => {
        const plain = parseEntry('ux', 'plain', '---\nname: Plain\n---\nJust some text.\n');
        expect(plain.passages).toEqual([
          { id: 'plain#about', heading: 'Plain', text: 'Just some text.' },
        ]);
      });
    });

    Scenario('returns-the-best-passage-with-its-entry', ({ Given, When, Then, And }) => {
      let results: any[];
      Given('the corpus as committed', () => {});
      When('the agent searches "tree right arrow expand first child"', () => {
        results = searchIn(committed, 'tree right arrow expand first child');
      });
      Then('the first result is tree-view', () => {
        expect(results[0].id).toBe('tree-view');
      });
      And('its passage is "tree-view#arrow-key-descent", with the passage\'s text', () => {
        expect(results[0].passage.id).toBe('tree-view#arrow-key-descent');
        expect(results[0].passage.text).toContain('Right arrow opens a closed node');
        expect(results[0]).not.toHaveProperty('match');
      });
    });

    Scenario('returns-each-entry-once', ({ Given, When, Then }) => {
      let results: any[];
      Given('a query that matches several passages of one entry', () => {});
      When('the agent searches', () => {
        results = searchIn(loadCorpus(fixtureCorpus(STEPPER)), 'step validate going back');
      });
      Then('that entry appears once, with its best-scoring passage', () => {
        expect(results.map((r) => r.id)).toEqual(['stepper']);
        expect(results[0].passage).toMatchObject({
          id: 'stepper#validation',
          heading: 'Validation',
        });
      });
    });

    Scenario('attaches-registered-sources', ({ Given, When, Then }) => {
      let results: any[];
      Given('an entry with a sources register file listing two sources', () => {});
      When('a search returns that entry', () => {
        const register = [
          'sources:',
          '  - id: forms-guide',
          '    url: https://example.org/forms',
          '    title: A forms guide',
          '    licence: facts-only',
          '    read: 2026-12-01',
          '    informed: when to validate a step',
          '  - id: wizard-study',
          '    url: https://example.org/wizard',
          '    title: A study of wizards',
          '    licence: quote',
          '    read: 2026-12-02',
          '    informed: numbering steps',
          '',
        ].join('\n');
        results = searchIn(loadCorpus(fixtureCorpus(STEPPER, register)), 'stepper');
      });
      Then(
        "the result lists each source's id, title and URL, and none of the sources' text",
        () => {
          expect(results[0].sources).toEqual([
            { id: 'forms-guide', title: 'A forms guide', url: 'https://example.org/forms' },
            { id: 'wizard-study', title: 'A study of wizards', url: 'https://example.org/wizard' },
          ]);
          expect(results[0].unsourced).toBe(false);
        },
      );
    });

    Scenario('says-when-an-entry-has-no-sources', ({ Given, When, Then }) => {
      let results: any[];
      Given('an entry with no sources register file', () => {});
      When('a search returns that entry', () => {
        results = searchIn(loadCorpus(fixtureCorpus(STEPPER)), 'stepper');
      });
      Then("the result's sources are empty and it is marked unsourced", () => {
        expect(results[0].sources).toEqual([]);
        expect(results[0].unsourced).toBe(true);
      });
    });

    Scenario('keeps-recall-at-5', ({ Given, When, Then }) => {
      let recall = 0;
      Given(
        'the golden queries, grown with ten component and flow queries before this change',
        () => {
          expect(GOLDEN.length).toBeGreaterThanOrEqual(14);
        },
      );
      When('the retrieval eval runs', () => {
        const hits = GOLDEN.filter(([q, id]) => searchIn(committed, q).some((r) => r.id === id));
        recall = hits.length / GOLDEN.length;
      });
      Then('recall@5 by entry is at or above the baseline recorded before this change', () => {
        expect(recall).toBeGreaterThanOrEqual(BASELINE_RECALL_AT_5);
      });
    });
  },
  { excludeTags: ['integration'] },
);
