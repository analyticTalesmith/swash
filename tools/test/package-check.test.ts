import { describe, expect, it } from 'vitest';
// @ts-expect-error: plain ESM plugin script without type declarations
import { checkPackage } from '../../plugin/scripts/lib/package-check.mjs';

// Rules beyond the feature's scenarios, from the review at 581c935.
const pkg = (coverage: string, stories?: string): Record<string, string> => ({
  'product.md': '# P\n\n## Job to be done\n\nx\n\n## Who it is for\n\ny\n\n## Grounding\n\nz\n',
  'stories.md':
    stories ??
    '# S\n\n## A. Browse\n\n### S-A1 Open a folder\nAs Sam.\n1. Given a folder, Then it opens.\n',
  'coverage.md': coverage,
  'done.md':
    '# D\n\n## What success looks like\n\na\n\n## What failure looks like\n\nb\n\n## Checklist\n\n- [ ] c\n',
});

const table = (...rows: string[]) =>
  [
    '# Coverage',
    '',
    '| Object | Action | Mouse | Keyboard |',
    '| --- | --- | --- | --- |',
    ...rows,
    '',
  ].join('\n');

describe('package check: coverage', () => {
  it('accepts an action named like a status, such as "open"', () => {
    const coverage = table(
      '| file | rename | open | open: F2 |',
      '| file | open | open | open: Enter |',
    );
    expect(checkPackage(pkg(coverage)).problems).toEqual([]);
  });

  it('refuses junk in a status column even when it outnumbers the statuses', () => {
    // Label columns come first; every column from the first status column on holds statuses.
    const coverage = table(
      '| file | rename | open | open |',
      '| file | move | open | - |',
      '| file | star | open |  |',
      '| file | trash | open | ✓ |',
      '| file | copy | open | tap |',
    );
    expect(checkPackage(pkg(coverage)).problems).toEqual([
      'coverage.md:6: row "file / move", column "Keyboard" is "-"; each cell must be open, n/a or later',
      'coverage.md:7: row "file / star", column "Keyboard" is empty; each cell must be open, n/a or later',
      'coverage.md:8: row "file / trash", column "Keyboard" is "✓"; each cell must be open, n/a or later',
      'coverage.md:9: row "file / copy", column "Keyboard" is "tap"; each cell must be open, n/a or later',
    ]);
  });

  it('refuses a status column left blank in every row', () => {
    const coverage = table('| file | rename | open |  |', '| file | move | open |  |');
    expect(checkPackage(pkg(coverage)).problems).toEqual([
      'coverage.md:3: column "Keyboard" is blank in every row; each cell must be open, n/a or later',
    ]);
  });

  it('refuses a coverage file with no status cells', () => {
    expect(checkPackage(pkg('# Coverage\n')).problems).toEqual([
      'coverage.md: no coverage cells; tables must mark each action and state open, n/a or later',
    ]);
  });

  it('refuses near-statuses like Open, Yes or N/A instead of reading them as labels', () => {
    const coverage = table('| file | rename | Open | yes |', '| file | move | N/A | done |');
    expect(checkPackage(pkg(coverage)).problems).toEqual([
      'coverage.md:5: row "file / rename", column "Mouse" is "Open"; each cell must be open, n/a or later',
      'coverage.md:5: row "file / rename", column "Keyboard" is "yes"; each cell must be open, n/a or later',
      'coverage.md:6: row "file / move", column "Mouse" is "N/A"; each cell must be open, n/a or later',
      'coverage.md:6: row "file / move", column "Keyboard" is "done"; each cell must be open, n/a or later',
    ]);
  });

  it('checks pattern citations in coverage.md and lists their ids', () => {
    const good = table('| tree | expand | open | open: Right [pattern: tree-view] |');
    expect(checkPackage(pkg(good))).toMatchObject({ problems: [], patterns: ['tree-view'] });
    const bad = table('| tree | expand | open | open: Right [pattern: tree view] |');
    expect(checkPackage(pkg(bad)).problems).toEqual([
      'coverage.md:5: cites "tree view"; citations use the library\'s ids, like [pattern: tree-view]',
    ]);
  });
});

describe('package check: stories', () => {
  it("checks a citation on a criterion's wrapped second line", () => {
    const stories = [
      '# S',
      '',
      '## A. Browse',
      '',
      '### S-A1 Use the tree',
      'As Sam.',
      '1. Given the tree, When I press Right,',
      '   Then it expands [pattern: tree view].',
      '',
    ].join('\n');
    expect(checkPackage(pkg(table('| tree | expand | open | open |'), stories)).problems).toEqual([
      'stories.md:8: S-A1.1 cites "tree view"; citations use the library\'s ids, like [pattern: tree-view]',
    ]);
  });
});
