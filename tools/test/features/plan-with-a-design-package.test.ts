import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
// @ts-expect-error: plain ESM plugin script without type declarations
import { checkPackage } from '../../../plugin/scripts/lib/package-check.mjs';

const REPO = path.resolve(import.meta.dirname, '../../..');
const feature = await loadFeature(
  path.join(REPO, 'specs/features/plan-with-a-design-package.feature'),
);

// A small package that passes, as a map of file name (in design/) to text.
const basePackage = (): Record<string, string> => ({
  'product.md': [
    '# Files: product',
    '',
    '## Job to be done',
    '',
    'Find a file and put it where it belongs.',
    '',
    '## Who it is for',
    '',
    'Sam, who keeps personal files.',
    '',
    '## Grounding',
    '',
    'Looked up: tree-view. Not found in the library: breadcrumb overflow menus.',
    '',
  ].join('\n'),
  'stories.md': [
    '# Files: user stories and acceptance criteria',
    '',
    '## B. Select',
    '',
    '### S-B1 Select one item',
    'As Sam, I want to select one item.',
    '1. Given the list, When I click a row, Then it is selected.',
    '2. Given a selected row, When I press Escape, Then nothing is selected.',
    '',
    '### S-B2 Select a range',
    'As Sam, I want to select several items.',
    '1. Given a selected row, When I Shift-click another, Then the rows between are selected.',
    '',
    '## C. Organise',
    '',
    '### S-C2 Rename',
    'As Sam, I want to rename an item.',
    '1. Given a row, When I press F2, Then the name becomes a field.',
    '2. Given the field, When I press Enter, Then the new name is saved.',
    '3. Given the field, When I press Escape, Then the old name is restored.',
    '4. Given the sidebar tree, Then arrow keys move between nodes [pattern: tree-view].',
    '',
  ].join('\n'),
  'coverage.md': [
    '# Coverage matrix: Files',
    '',
    '| Trait | Action | Mouse | Keyboard | Touch |',
    '| --- | --- | --- | --- | --- |',
    '| selectable | Select one | open: click | open: arrows | open: long-press |',
    '| renamable | Rename | open: menu | open: F2 | open: menu |',
    '| draggable | Drag onto a folder | open | n/a: no keyboard drag; use Move to | later |',
    '| starrable | Star | open | open | n/a |',
    '',
  ].join('\n'),
  'done.md': [
    '# Files: definition of done',
    '',
    '## What success looks like',
    '',
    'Sam selects, renames and moves files without being told how.',
    '',
    '## What failure looks like',
    '',
    'A grid where nothing can be selected.',
    '',
    '## Checklist',
    '',
    '- [ ] Every open coverage cell works.',
    '',
  ].join('\n'),
});

type Result = { problems: string[]; stories: string[]; criteria: string[]; patterns: string[] };

describeFeature(
  feature,
  ({ Scenario }) => {
    Scenario('accepts-a-well-formed-package', ({ Given, When, Then, And }) => {
      let files: Record<string, string> = {};
      let result: Result;
      Given(
        'a design folder with product, stories, coverage and done files that follow the format',
        () => {
          files = basePackage();
        },
      );
      When('the package check runs', () => {
        result = checkPackage(files);
      });
      Then('it reports no problems', () => {
        expect(result.problems).toEqual([]);
      });
      And('it lists every story and acceptance criterion id', () => {
        expect(result.stories).toEqual(['S-B1', 'S-B2', 'S-C2']);
        expect(result.criteria).toEqual([
          'S-B1.1',
          'S-B1.2',
          'S-B2.1',
          'S-C2.1',
          'S-C2.2',
          'S-C2.3',
          'S-C2.4',
        ]);
        expect(result.patterns).toEqual(['tree-view']);
      });
    });

    Scenario('refuses-a-story-without-acceptance-criteria', ({ Given, When, Then }) => {
      const files = basePackage();
      let result: Result;
      Given('a story "S-B2 Select a range" with no criteria under it', () => {
        files['stories.md'] = files['stories.md'].replace(
          /1\. Given a selected row, When I Shift-click[^\n]*\n/,
          '',
        );
      });
      When('the package check runs', () => {
        result = checkPackage(files);
      });
      Then('it names S-B2 and says it has no acceptance criteria', () => {
        expect(result.problems).toEqual([expect.stringMatching(/S-B2.*no acceptance criteria/)]);
      });
    });

    Scenario('refuses-duplicate-criterion-ids', ({ Given, When, Then }) => {
      const files = basePackage();
      let result: Result;
      Given('two criteria both numbered S-C2.3', () => {
        files['stories.md'] = files['stories.md'].replace(
          '4. Given the sidebar',
          '3. Given the sidebar',
        );
      });
      When('the package check runs', () => {
        result = checkPackage(files);
      });
      Then('it names S-C2.3 and both places it appears', () => {
        expect(result.problems).toEqual([
          expect.stringMatching(/S-C2\.3.*stories\.md:20.*stories\.md:21/),
        ]);
      });
    });

    Scenario('refuses-a-coverage-cell-left-blank', ({ Given, When, Then }) => {
      const files = basePackage();
      let result: Result;
      Given('a coverage row for "Rename" whose touch cell is empty', () => {
        files['coverage.md'] = files['coverage.md'].replace(
          '| open: F2 | open: menu |',
          '| open: F2 |  |',
        );
      });
      When('the package check runs', () => {
        result = checkPackage(files);
      });
      Then('it names the row and the column, and says each cell must be open, n/a or later', () => {
        expect(result.problems).toEqual([
          'coverage.md:6: row "renamable / Rename", column "Touch" is empty; each cell must be open, n/a or later',
        ]);
      });
    });

    Scenario('refuses-a-done-file-without-success-and-failure', ({ Given, When, Then }) => {
      const files = basePackage();
      let result: Result;
      Given('a done file with a checklist but no "What success looks like" section', () => {
        files['done.md'] = files['done.md'].replace(/## What success looks like\n\n[^\n]*\n\n/, '');
      });
      When('the package check runs', () => {
        result = checkPackage(files);
      });
      Then('it names the missing section', () => {
        expect(result.problems).toEqual(['done.md: no "What success looks like" section']);
      });
    });

    Scenario('refuses-a-malformed-pattern-citation', ({ Given, When, Then }) => {
      const files = basePackage();
      let result: Result;
      Given('a criterion citing "pattern: tree view" instead of a pattern id', () => {
        files['stories.md'] = files['stories.md'].replace(
          '[pattern: tree-view]',
          '[pattern: tree view]',
        );
      });
      When('the package check runs', () => {
        result = checkPackage(files);
      });
      Then("it names the criterion and says citations use the library's ids", () => {
        expect(result.problems).toEqual([
          expect.stringMatching(/S-C2\.4.*"tree view".*library's ids/),
        ]);
      });
    });

    Scenario(
      'requires-the-grounding-section-to-say-what-was-not-looked-up',
      ({ Given, And, When, Then }) => {
        const files = basePackage();
        let result: Result;
        Given('a package whose stories cite no pattern ids', () => {
          files['stories.md'] = files['stories.md'].replace(' [pattern: tree-view]', '');
        });
        And('no "Grounding" section in product.md saying why', () => {
          files['product.md'] = files['product.md'].replace(/## Grounding\n\n[^\n]*\n/, '');
        });
        When('the package check runs', () => {
          result = checkPackage(files);
        });
        Then(
          'it says the package must list what it could not ground in the pattern library',
          () => {
            expect(result.problems).toEqual([
              'product.md: no "Grounding" section; the package must list which patterns it looked up and what it could not ground in the pattern library',
            ]);
          },
        );
      },
    );
  },
  // @integration scenarios: apps/api/test/features/plan-with-a-design-package.test.ts. @system and @acceptance are run by
  // hand at review (CI has no Claude Code).
  { excludeTags: ['integration', 'system', 'acceptance'] },
);
