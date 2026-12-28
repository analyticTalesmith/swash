import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import type { ToolDefinition } from '@swash/registry';
import { expect } from 'vitest';
import { allTools, runTool } from '../../src/tools';
import { makeProject, REPO } from '../support';

const feature = await loadFeature(path.join(REPO, 'specs/features/swash-names.feature'));

const tool = (id: string): ToolDefinition => {
  const found = allTools.find((t) => t.id === id);
  if (!found) throw new Error(`no tool ${id}`);
  return found;
};
const call = (id: string, input: unknown, root: string) =>
  Promise.resolve(runTool(tool(id), tool(id).input.parse(input), root));
const failure = (promise: Promise<unknown>): Promise<Error> =>
  promise.then(
    () => {
      throw new Error('expected the call to fail');
    },
    (error: unknown) => error as Error,
  );

/** Every file under `root`, relative to it. */
function walk(root: string, folder = ''): string[] {
  return readdirSync(path.join(root, folder), { withFileTypes: true }).flatMap((entry) => {
    const file = path.posix.join(folder, entry.name);
    return entry.isDirectory() ? walk(root, file) : [file];
  });
}

describeFeature(feature, ({ Scenario }) => {
  Scenario('writes-only-swash-names-into-a-new-project', ({ Given, When, Then }) => {
    let root = '';
    Given('an empty project', () => {
      root = makeProject();
    });
    When('a system is applied and the board and kit are written', async () => {
      // A colour proposal with the default seed is written to design/work/colour-0.
      await call(
        'generate',
        { generator: 'colour', input: { brand: '#0e8f8f', scheme: 'analogous' }, write: true },
        root,
      );
      await call(
        'apply',
        {
          proposal: 'colour-0',
          note: {
            id: 'teal-primary',
            decision: 'Choose teal.',
            reasonType: 'preference',
            why: 'It fits.',
          },
        },
        root,
      );
      await call('project', {}, root);
      await call('board', {}, root);
    });
    Then('the project holds design/swash.json, and no file it wrote contains "prism"', () => {
      const files = walk(root);
      expect(files).toContain('design/swash.json');
      expect(files).toContain('design/board/index.html');
      expect(files).toContain('design/board/kit.html');
      const named = files.filter(
        (file) => /prism/i.test(file) || /prism/i.test(readFileSync(path.join(root, file), 'utf8')),
      );
      expect(named).toEqual([]);
    });
  });

  Scenario('tells-a-project-with-the-old-names-what-to-rename', ({ Given, When, Then }) => {
    let root = '';
    let checked: Error;
    Given('a project with design/prism.json and artifacts with data-prism attributes', () => {
      root = makeProject({
        // Not a valid settings file: were it read, its own problem would be named too.
        'design/prism.json': '{"unknown": true}\n',
        'design/work/hero/index.html': '<main><h1 data-prism-id="title">Hello</h1></main>\n',
        'design/work/plans/index.html': '<p data-prism-sample data-prism-needs="copy">Plans</p>\n',
      });
    });
    When('it is checked', async () => {
      checked = await failure(call('check', {}, root));
    });
    Then(
      'the result says once that these are the earlier names, gives the renames, and reads neither',
      async () => {
        const context = await failure(call('context', { job: 'a hero' }, root));
        const project = await failure(call('project', {}, root));
        // Sync writes a missing settings file: it must not write design/swash.json over the notice.
        const sync = await failure(call('sync', {}, root));
        expect(existsSync(path.join(root, 'design/swash.json'))).toBe(false);
        for (const error of [checked, context, project, sync]) {
          expect(error.message.split('earlier names')).toHaveLength(2);
          expect((error as Error & { problems: unknown[] }).problems).toHaveLength(1);
          expect(error.message).toContain('rename design/prism.json to design/swash.json');
          expect(error.message).toContain('data-prism-* attributes to data-swash-*');
          expect(error.message).toContain('design/work/hero/index.html');
          expect(error.message).toContain('design/work/plans/index.html');
        }
      },
    );
  });
});
