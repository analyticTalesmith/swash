// From ../prism src/data/store.test.ts at e84c223.
import { describe, expect, it } from 'vitest';
import { DesignFolderError } from '../src/data/store';

describe('DesignFolderError', () => {
  it('sorts by file, then by field with numbers compared as numbers', () => {
    const problem = (file: string, field: string) => ({ file, field, message: 'is wrong' });
    const error = new DesignFolderError([
      problem('design/swash.json', 'layers.10'),
      problem('design/swash.json', 'layers.2'),
      problem('design/decisions/a.md', 'files.0'),
      problem('design/swash.json', 'layers'),
    ]);
    expect(error.problems.map((p) => `${p.file}: ${p.field}`)).toEqual([
      'design/decisions/a.md: files.0',
      'design/swash.json: layers',
      'design/swash.json: layers.2',
      'design/swash.json: layers.10',
    ]);
  });
});
