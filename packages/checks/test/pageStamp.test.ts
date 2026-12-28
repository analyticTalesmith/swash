// A page maker may read the same file twice; the stamp must still match the files it names.
import { openProject } from '@swash/design';
import { expect, test } from 'vitest';
import { pageStamp } from '../src';
import { stalePage } from '../src/checks/pageStamp';
import { makeProject } from './support';

test('a page stamped from a file read twice is current', async () => {
  const root = makeProject({ 'index.html': '<p>Hi</p>' });
  const input = { file: 'index.html', text: '<p>Hi</p>' };
  const page = `<!-- header -->\n${pageStamp([input, input])}\n<p>page</p>`;
  expect(await stalePage(await openProject(root), page)).toBeUndefined();
});
