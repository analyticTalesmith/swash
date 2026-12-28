import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
// @ts-expect-error: plain ESM build script without type declarations
import { buildPlugin } from '../../../apps/local/scripts/build.mjs';
// @ts-expect-error: plain ESM tool without type declarations
import { checkDeclared, checkLicences, repoVersions } from '../../plugin-check/deps.mjs';

const REPO = path.resolve(import.meta.dirname, '../../..');
const feature = await loadFeature(path.join(REPO, 'specs/features/ship-only-our-code.feature'));
const readJson = (file: string) => JSON.parse(readFileSync(path.join(REPO, file), 'utf8'));

type Built = { file: string; text: string; inputs: string[] };

describeFeature(feature, ({ Scenario }) => {
  Scenario('compiles-only-our-code-into-the-plugin', ({ Given, When, Then }) => {
    let built: Built[] = [];
    let compiled: Record<string, string> = {};
    Given('the plugin built from the current source', async () => {
      built = await buildPlugin();
    });
    When('its compiled files are read', () => {
      compiled = Object.fromEntries(built.map((b) => [b.file.replace(/^plugin\//, ''), b.text]));
    });
    Then(
      "none contains an outside package's code, and each outside package it imports is listed in the plugin's package file at an exact version",
      () => {
        const outside = built.flatMap((b) =>
          b.inputs.filter((input) => input.includes('node_modules')).map((i) => `${b.file}: ${i}`),
        );
        expect(outside).toEqual([]);
        const problems = checkDeclared(
          compiled,
          readJson('plugin/package.json'),
          repoVersions(readJson('package-lock.json')),
        );
        expect(problems).toEqual([]);
      },
    );
  });

  Scenario('refuses-a-dependency-with-a-copyleft-licence', ({ Given, When, Then }) => {
    let lock: unknown;
    let problems: string[] = [];
    Given(
      "the plugin's installed dependency tree with one package whose licence is GPL-3.0 only",
      () => {
        lock = {
          lockfileVersion: 3,
          packages: {
            '': { dependencies: { tidy: '1.0.0', strict: '2.0.0' } },
            'node_modules/tidy': { version: '1.0.0', license: 'MIT' },
            'node_modules/strict': { version: '2.0.0', license: 'GPL-3.0-only' },
            'node_modules/either': { version: '3.0.0', license: '(MIT OR GPL-3.0-or-later)' },
            'node_modules/both': {
              version: '4.0.0',
              license: 'GPL-3.0-only AND (MIT OR Apache-2.0)',
            },
          },
        };
      },
    );
    When('the licence check runs', () => {
      problems = checkLicences(lock);
    });
    Then('it fails and names the package and its licence', () => {
      expect(problems).toEqual([
        expect.stringMatching(/strict.*GPL-3\.0-only/),
        expect.stringMatching(/both.*GPL-3\.0-only AND/),
      ]);
    });
  });

  Scenario('refuses-an-import-the-plugin-does-not-declare', ({ Given, When, Then }) => {
    let compiled: Record<string, string> = {};
    let problems: string[] = [];
    Given("a compiled file that imports a package missing from the plugin's package file", () => {
      compiled = {
        'dist/swash-local.js': "import { z } from 'zod';\nimport { parse } from 'yaml/util';\n",
      };
    });
    When('the check runs', () => {
      problems = checkDeclared(
        compiled,
        { dependencies: { zod: '4.6.7' } },
        { zod: '4.6.7', yaml: '2.9.1' },
      );
    });
    Then('it fails and names the package and the file', () => {
      expect(problems).toEqual([expect.stringMatching(/dist\/swash-local\.js.*"yaml"/)]);
    });
  });
});
