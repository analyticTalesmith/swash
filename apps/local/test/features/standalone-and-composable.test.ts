import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import { BUNDLE, makeProject, REPO, runCli } from '../support';

const feature = await loadFeature(
  path.join(REPO, 'specs/features/standalone-and-composable.feature'),
);
const OTHER_TOOLS = /aperture|figma|storybook/i;

function filesUnder(root: string, dir = ''): string[] {
  return readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((entry) => {
    const relative = path.posix.join(dir, entry.name);
    return entry.isDirectory() ? filesUnder(root, relative) : [relative];
  });
}

const snapshot = (root: string) =>
  Object.fromEntries(filesUnder(root).map((f) => [f, readFileSync(path.join(root, f), 'utf8')]));

/** Every workspace package's manifest: the root, apps/* and packages/*. */
function manifests(): Record<string, Record<string, string> | undefined>[] {
  const folders = ['apps', 'packages'].flatMap((group) =>
    readdirSync(path.join(REPO, group)).map((name) => path.join(REPO, group, name)),
  );
  return [REPO, ...folders].map(
    (folder) => JSON.parse(readFileSync(path.join(folder, 'package.json'), 'utf8')) as never,
  );
}

describeFeature(feature, ({ Scenario }) => {
  Scenario('needs-none-of-aperture-figma-or-storybook', ({ Then, And }) => {
    Then('no Swash package depends on a package named for Aperture, Figma or Storybook', () => {
      const names = manifests().flatMap((manifest) =>
        ['dependencies', 'peerDependencies', 'optionalDependencies'].flatMap((key) =>
          Object.keys(manifest[key] ?? {}),
        ),
      );
      expect(names.length).toBeGreaterThan(0);
      expect(names.filter((name) => OTHER_TOOLS.test(name))).toEqual([]);
    });
    And('the built local server imports none', () => {
      const text = readFileSync(BUNDLE, 'utf8');
      const imports = [...text.matchAll(/\b(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)].map(
        (match) => match[1] ?? '',
      );
      // The server imports its outside packages at run time (ADR 0021); should one ever be inlined, esbuild marks its
      // code with a "// node_modules/<package>/..." comment, so it shows here too.
      const bundled = [...text.matchAll(/^\/\/ node_modules\/((?:@[^/]+\/)?[^/]+)\//gm)].map(
        (match) => match[1] ?? '',
      );
      expect(imports.length).toBeGreaterThan(0);
      expect(imports).toContain('zod');
      expect([...imports, ...bundled].filter((name) => OTHER_TOOLS.test(name))).toEqual([]);
    });
  });

  Scenario('works-beside-storybook-figma-and-agent-instructions', ({ Given, When, Then, And }) => {
    let root = '';
    let before: Record<string, string> = {};
    let result: ReturnType<typeof runCli>;
    Given(
      'a project with a Storybook set-up with a story, a Figma variables export, and agent instructions in "AGENTS.md" and "CLAUDE.md"',
      () => {
        root = makeProject({
          '.storybook/main.js': "export default { stories: ['../src/**/*.stories.js'] };\n",
          'src/Button.stories.js': "export default { title: 'Button' };\n",
          'figma/variables.json':
            '{ "collections": [{ "name": "Brand", "modes": ["Light"], "variables": [] }] }\n',
          'AGENTS.md': '# Agent instructions\n\nRead the design folder before work.\n',
          'CLAUDE.md': '@AGENTS.md\n',
        });
        before = snapshot(root);
      },
    );
    When('the local command line runs a tool in it', () => {
      result = runCli(root, ['knowledge-search', '--input', '{"query":"storybook"}']);
    });
    Then('it succeeds', () => {
      expect(result.status).toBe(0);
      expect(JSON.parse(result.stdout)).toHaveProperty('results');
    });
    And('every file in the project is byte for byte as it was', () => {
      expect(snapshot(root)).toEqual(before);
    });
  });
});
