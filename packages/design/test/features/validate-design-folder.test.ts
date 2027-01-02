// Steps adapted from ../prism tests/features/validate-design-folder.test.ts at e84c223: the design folder is
// validated by the validate-design tool instead of Prism's whole check.
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { existsSync, mkdirSync, symlinkSync } from 'node:fs';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { defaultCorpusDir, loadCorpus } from '@swash/knowledge';
import { expect } from 'vitest';
import {
  DesignFolderError,
  KNOWN_DETECTORS,
  loadRules,
  openProject,
  shippedRulesDir,
  validateProject,
  type ProjectFiles,
} from '../../src';
import {
  makeProject,
  problemAt,
  problemsOf,
  REPO,
  validate,
  writeFiles,
  type Validation,
} from '../support';

const feature = await loadFeature(path.join(REPO, 'specs/features/validate-design-folder.feature'));
const shipped = await loadRules(shippedRulesDir(), 'shipped');
const corpus = loadCorpus(defaultCorpusDir());

const SETTINGS = { 'design/swash.json': '{ "media": ["website"] }' };

function decisionNote({
  reasonType = 'preference',
  considered = '  - option: blue\n    whyLost: too close to the competitor.',
  files = '[styles/site.css]',
  body = 'Teal reads as calm and stays apart from the competitor.',
} = {}): string {
  return [
    '---',
    'id: pick-teal',
    'date: 2026-11-21',
    'decision: The primary colour is teal.',
    `reasonType: ${reasonType}`,
    'considered:',
    considered,
    `files: ${files}`,
    '---',
    '',
    body,
    '',
  ].join('\n');
}

const NOTE = 'design/decisions/pick-teal.md';
const COMPONENT = 'design/components/button.md';
const color = (l: number) => ({ colorSpace: 'oklch', components: [l, 0.1, 200] });

const BAD_FOLDERS: Record<string, Record<string, string>> = {
  'the settings file has an unknown key "colour"': { 'design/swash.json': '{ "colour": "teal" }' },
  'the org prefix is "Acme"': { 'design/swash.json': '{ "orgPrefix": "Acme" }' },
  'the settings file is not JSON': { 'design/swash.json': '{ media: website' },
  'a layer folder does not exist': { 'design/swash.json': '{ "layers": ["packs/missing"] }' },
  'a layer is a file': {
    'design/swash.json': '{ "layers": ["packs/shared.json"] }',
    'packs/shared.json': '{}',
  },
  'a decision note has the reason type "taste"': {
    ...SETTINGS,
    [NOTE]: decisionNote({ reasonType: 'taste' }),
  },
  'a considered option has no reason it lost': {
    ...SETTINGS,
    [NOTE]: decisionNote({ considered: '  - option: blue' }),
  },
  'a decision note has no prose': { ...SETTINGS, [NOTE]: decisionNote({ body: '' }) },
  "a component entry's id is not its file name": {
    ...SETTINGS,
    [COMPONENT]: '---\nid: btn\n---\n\nActions.\n',
  },
  'a component entry has no front matter': { ...SETTINGS, [COMPONENT]: '# Button\n' },
  'a token file is a list': { ...SETTINGS, 'design/tokens/color.json': '[]' },
  "a decision note's file name is not an id": {
    ...SETTINGS,
    'design/decisions/Pick.md': decisionNote(),
  },
  'a work manifest names a canvas its medium lacks': {
    ...SETTINGS,
    'design/work/hero/manifest.json':
      '{ "id": "hero", "stage": "layout", "medium": "web", "canvas": "billboard" }',
    'design/work/hero/index.html': '<p>Hero</p>',
  },
  'a page has no widths and no medium is named': {
    'design/swash.json':
      '{ "pages": [{ "id": "home", "title": "Home", "url": "http://localhost:3000/" }] }',
  },
  'the reasons file names the source "taste"': {
    ...SETTINGS,
    'design/reasons.md': reasons('gradient-text', 'taste'),
  },
  'a named default in the reasons file has no reason': {
    ...SETTINGS,
    'design/reasons.md': reasons('gradient-text', 'brand', ' '),
  },
  'the reasons file names a rule that is not a named default': {
    ...SETTINGS,
    'design/reasons.md': reasons('text-contrast-minimum', 'brand'),
  },
};

function reasons(
  rule: string,
  source: string,
  reason = 'The brand’s wordmark is a gradient.',
): string {
  return [
    '---',
    'id: reasons',
    'defaults:',
    `  - rule: ${rule}`,
    `    source: ${source}`,
    `    reason: '${reason}'`,
    '---',
    '',
  ].join('\n');
}

/** Validates through the module's contract with `files` in place of the real project files. */
async function validateWith(files: ProjectFiles): Promise<Validation> {
  try {
    const result = await validateProject(files, {
      shipped,
      detectors: KNOWN_DETECTORS,
      knowledge: () => corpus,
    });
    return { valid: true, read: result.read, skipped: result.skipped, rules: [] };
  } catch (error) {
    expect(error).toBeInstanceOf(DesignFolderError);
    return { valid: false, problems: [...(error as DesignFolderError).problems] };
  }
}

/** Real project files that record every path asked of them. */
async function recorded(root: string, asked: string[]): Promise<ProjectFiles> {
  const real = await openProject(root);
  return {
    ...real,
    read: (file) => {
      asked.push(file);
      return real.read(file);
    },
    locate: (requested) => {
      asked.push(requested);
      return real.locate(requested);
    },
  };
}

describeFeature(feature, ({ Scenario, Rule }) => {
  Scenario('validates-a-design-folder', ({ Given, When, Then }) => {
    let root = '';
    let result: Validation;
    Given('a project whose design folder has a token that points at a missing token', () => {
      root = makeProject({
        'design/swash.json': '{}',
        'design/tokens/color.json': JSON.stringify({
          color: {
            $type: 'color',
            text: { $value: color(0.2) },
            link: { $value: '{color.brand}' },
          },
        }),
      });
    });
    When('the design folder is validated', async () => {
      result = await validate(root);
    });
    Then("the problem is named with its file and the token's path", () => {
      expect(problemsOf(result)).toEqual([
        {
          file: 'design/tokens/color.json',
          field: 'color.link.$value',
          message: 'refers to color.brand, which does not exist',
        },
      ]);
    });
  });

  Scenario('validating-nothing-says-so', ({ Given, When, Then }) => {
    let root = '';
    let result: Validation;
    Given('a project with no design files', () => {
      root = makeProject({ 'src/site.css': 'p { color: red }\n' });
    });
    When('its design folder is validated', async () => {
      result = await validate(root);
    });
    Then('the answer says nothing was validated', () => {
      expect(result).toMatchObject({
        valid: true,
        read: [],
        note: 'Nothing was validated: no design file was read.',
      });
    });
  });

  Scenario('says-when-the-paths-match-no-design-file', ({ Given, When, Then }) => {
    let root = '';
    let result: Validation;
    Given('a project with a settings file and a source file outside its design folder', () => {
      root = makeProject({ ...SETTINGS, 'src/site.css': 'p { color: red }\n' });
    });
    When('only the source file is validated', async () => {
      result = await validate(root, ['src/site.css']);
    });
    Then('the answer says no design file under the paths was validated', () => {
      expect(result).toMatchObject({
        valid: true,
        note: 'No design file under the paths given was validated. Only the files that are always read (the settings, tokens and rules) were.',
      });
    });
  });

  Scenario('accepts-a-valid-design-folder', ({ Given, When, Then, And }) => {
    let root = '';
    let result: Validation;
    Given(
      'a project with a valid settings file, decision note, component entry and token file',
      () => {
        root = makeProject({
          'design/swash.json': JSON.stringify({
            orgPrefix: 'acme',
            layers: ['packs/shared'],
            media: ['web'],
            pages: [{ id: 'home', title: 'Home', url: 'http://localhost:3000/' }],
          }),
          'packs/shared/README.md': 'An org pack.',
          [NOTE]: decisionNote(),
          [COMPONENT]: '---\nid: button\nvariants: [primary]\n---\n\nActions.\n',
          'design/tokens/color.json': '{ "color": {} }',
          'app.css': 'body { font-size: 1rem; }',
        });
      },
    );
    When('the design folder is validated', async () => {
      result = await validate(root);
    });
    Then('the validation succeeds', () => {
      expect(result.valid, JSON.stringify(result)).toBe(true);
    });
    And('the coverage lists each design file as read with its format', () => {
      expect(result.valid && result.read).toEqual([
        { file: COMPONENT, format: 'component-entry' },
        { file: NOTE, format: 'decision-note' },
        { file: 'design/swash.json', format: 'swash-json' },
        { file: 'design/tokens/color.json', format: 'design-tokens' },
      ]);
    });
  });

  Scenario('lists-design-files-not-validated-yet', ({ Given, When, Then, And }) => {
    let root = '';
    let result: Validation;
    Given(
      'a project with a valid settings file, a brand voice file, a work file and a stray file in its design folder',
      () => {
        root = makeProject({
          ...SETTINGS,
          'design/brand/voice.md': '# Voice',
          'design/work/direction-a.html': '<p>A</p>',
          'design/notes.txt': 'stray',
        });
      },
    );
    When('the design folder is validated', async () => {
      result = await validate(root);
    });
    /** The one reason the file was skipped; listed twice is a failure. */
    const skippedFor = (file: string): string | undefined => {
      const entries = result.valid ? result.skipped.filter((s) => s.file === file) : [];
      expect(entries).toHaveLength(1);
      return entries[0]?.reason;
    };
    Then(
      'the coverage lists the brand voice file as skipped with the reason "no format for this design file yet"',
      () => {
        expect(skippedFor('design/brand/voice.md')).toBe('no format for this design file yet');
      },
    );
    And(
      'the coverage lists the work file as skipped with the reason "work in flight is not validated"',
      () => {
        expect(skippedFor('design/work/direction-a.html')).toBe('work in flight is not validated');
      },
    );
    And(
      'the coverage lists the stray file as skipped with the reason "not a known design file"',
      () => {
        expect(skippedFor('design/notes.txt')).toBe('not a known design file');
      },
    );
  });

  Rule('Every problem names the file and the field', ({ RuleScenario, RuleScenarioOutline }) => {
    RuleScenarioOutline(
      'names-the-file-and-field-of-a-bad-entry',
      ({ Given, When, Then }, variables) => {
        let root = '';
        let result: Validation;
        Given('a design folder where <problem>', () => {
          const files = BAD_FOLDERS[variables['problem'] as string];
          expect(files, `no fixture for "${variables['problem']}"`).toBeDefined();
          root = makeProject(files);
        });
        When('the design folder is validated', async () => {
          result = await validate(root);
        });
        Then('it fails with a problem in "<file>" at "<field>"', () => {
          problemAt(result, variables['file'] as string, variables['field'] as string);
        });
      },
    );

    RuleScenario('requires-a-settings-file-in-a-design-folder', ({ Given, When, Then }) => {
      let root = '';
      let result: Validation;
      Given('a design folder with a decision note and no settings file', () => {
        root = makeProject({ [NOTE]: decisionNote() });
      });
      When('the design folder is validated', async () => {
        result = await validate(root);
      });
      Then('it fails with a problem in "design/swash.json" at "(file)"', () => {
        problemAt(result, 'design/swash.json', '(file)');
      });
    });

    RuleScenario('needs-no-settings-file-for-one-file', ({ Given, When, Then }) => {
      let root = '';
      let result: Validation;
      Given('a design folder with a decision note and no settings file', () => {
        root = makeProject({ [NOTE]: decisionNote() });
      });
      When('only the decision note is validated', async () => {
        result = await validate(root, [NOTE]);
      });
      Then('the validation succeeds', () => {
        expect(result.valid && result.read).toEqual([{ file: NOTE, format: 'decision-note' }]);
      });
    });

    RuleScenario('reads-the-rule-layer-whatever-paths-are-validated', ({ Given, When, Then }) => {
      let root = '';
      let result: Validation;
      Given(
        'a design folder with a decision note and a rule layer file that loosens a floor',
        () => {
          root = makeProject({
            ...SETTINGS,
            [NOTE]: decisionNote(),
            'design/rules/touch-target-minimum.yaml':
              'id: touch-target-minimum\nparams:\n  minimumPx: 20\n',
          });
        },
      );
      When('only the decision note is validated', async () => {
        result = await validate(root, [NOTE]);
      });
      Then(
        'it fails with a problem in "design/rules/touch-target-minimum.yaml" at "params.minimumPx"',
        () => {
          problemAt(result, 'design/rules/touch-target-minimum.yaml', 'params.minimumPx');
        },
      );
    });

    RuleScenario('reports-every-problem-at-once', ({ Given, When, Then, And }) => {
      let root = '';
      const asked: string[] = [];
      let result: Validation;
      Given(
        'a design folder where the org prefix is "Acme" and a decision note has the reason type "taste" and no prose',
        () => {
          root = makeProject({
            'design/swash.json': '{ "orgPrefix": "Acme" }',
            [NOTE]: decisionNote({ reasonType: 'taste', body: '' }),
            'styles/site.css': 'p { font-size: 14px; }',
          });
        },
      );
      When('the design folder is validated', async () => {
        result = await validateWith(await recorded(root, asked));
      });
      Then('the error lists the three problems, sorted by file then field', () => {
        expect(problemsOf(result).map((p) => `${p.file}: ${p.field}`)).toEqual([
          `${NOTE}: (body)`,
          `${NOTE}: reasonType`,
          'design/swash.json: orgPrefix',
        ]);
      });
      And('no file outside the design folder is read', () => {
        expect(asked.filter((file) => !file.startsWith('design'))).toEqual([]);
      });
    });
  });

  Rule('Paths in design files stay inside the project', ({ RuleScenario, RuleScenarioOutline }) => {
    RuleScenario('refuses-a-layer-outside-the-project', ({ Given, And, When, Then }) => {
      let root = '';
      const asked: string[] = [];
      let result: Validation;
      Given('a project beside a folder "shared-design"', () => {
        root = path.join(makeProject({ 'shared-design/swash.json': '{}' }), 'project');
      });
      And('its settings file lists the layer "../shared-design"', () => {
        writeFiles(root, { 'design/swash.json': '{ "layers": ["../shared-design"] }' });
      });
      When('the design folder is validated', async () => {
        result = await validateWith(await recorded(root, asked));
      });
      Then(
        'it fails with a problem in "design/swash.json" at "layers.0" saying it is outside the project',
        () => {
          expect(problemAt(result, 'design/swash.json', 'layers.0')).toContain(
            'outside the project',
          );
        },
      );
      And('nothing outside the project is read', () => {
        expect(asked.filter((r) => r.includes('shared-design'))).toEqual([]);
      });
    });

    RuleScenario('refuses-a-layer-that-links-outside-the-project', ({ Given, And, When, Then }) => {
      let root = '';
      let result: Validation;
      Given('a project whose folder "packs/shared" links to a folder outside it', () => {
        const parent = makeProject({ 'outside/swash.json': '{}' });
        root = path.join(parent, 'project');
        mkdirSync(path.join(root, 'packs'), { recursive: true });
        symlinkSync(path.join(parent, 'outside'), path.join(root, 'packs/shared'), 'junction');
      });
      And('its settings file lists the layer "packs/shared"', () => {
        writeFiles(root, { 'design/swash.json': '{ "layers": ["packs/shared"] }' });
      });
      When('the design folder is validated', async () => {
        result = await validate(root);
      });
      Then(
        'it fails with a problem in "design/swash.json" at "layers.0" saying it links outside the project',
        () => {
          expect(problemAt(result, 'design/swash.json', 'layers.0')).toContain(
            'links outside the project',
          );
        },
      );
    });

    RuleScenarioOutline(
      'refuses-a-changed-file-outside-the-project',
      ({ Given, When, Then }, variables) => {
        let root = '';
        let result: Validation;
        Given('a design folder whose decision note lists the file "<path>"', () => {
          root = makeProject({
            ...SETTINGS,
            [NOTE]: decisionNote({ files: `["${variables['path'] as string}"]` }),
          });
        });
        When('the design folder is validated', async () => {
          result = await validate(root);
        });
        Then(
          'it fails with a problem in "design/decisions/pick-teal.md" at "files.0" saying it is outside the project',
          () => {
            expect(problemAt(result, NOTE, 'files.0')).toContain('outside the project');
          },
        );
      },
    );

    RuleScenario(
      'refuses-a-settings-file-that-links-outside-the-project',
      ({ Given, When, Then }) => {
        let files: ProjectFiles;
        let result: Validation;
        Given('a design folder whose settings file links outside the project', async () => {
          const real = await openProject(makeProject({ [NOTE]: decisionNote() }));
          // File links need extra rights on Windows, so the listing reports the link as file access would.
          files = {
            ...real,
            list: async (paths) =>
              [
                ...(await real.list(paths)),
                { file: 'design/swash.json', unreadable: 'the link points outside the project' },
              ].sort((a, b) => (a.file < b.file ? -1 : 1)),
          };
        });
        When('the design folder is validated', async () => {
          result = await validateWith(files);
        });
        Then(
          'it fails with a problem in "design/swash.json" at "(file)" saying it links outside the project',
          () => {
            expect(problemAt(result, 'design/swash.json', '(file)')).toContain(
              'points outside the project',
            );
          },
        );
      },
    );
  });

  Rule('The command line reports it through its exit code', ({ RuleScenario }) => {
    RuleScenario(
      'exits-with-an-error-on-an-invalid-design-folder',
      ({ Given, When, Then, And }) => {
        // The committed build the plugin runs; `npm run check` fails first when it is stale.
        const bundle = path.join(REPO, 'plugin/dist/swash-local.js');
        let root = '';
        let run: SpawnSyncReturns<string>;
        Given('a project whose org prefix is "Acme"', () => {
          root = makeProject({ 'design/swash.json': '{ "orgPrefix": "Acme" }' });
        });
        When('"swash-local validate-design" runs in it', () => {
          expect(existsSync(bundle), 'run npm run build:local first').toBe(true);
          run = spawnSync(process.execPath, [bundle, 'validate-design'], {
            cwd: root,
            encoding: 'utf8',
          });
        });
        Then('it exits with code 1, the code of a tool that failed', () => {
          expect(run.status, run.stderr).toBe(1);
        });
        And('standard error names "design/swash.json" and "orgPrefix"', () => {
          expect(run.stderr).toContain('design/swash.json: orgPrefix: ');
        });
      },
    );
  });
});
