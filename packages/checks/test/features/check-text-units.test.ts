// From ../prism tests/features/check-text-units.test.ts at e84c223.
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import postcss from 'postcss';
import { expect } from 'vitest';
import { shippedCorpus } from '@swash/knowledge';
import { loadShippedRules, openProject as openFiles, type ProjectFiles } from '@swash/design';
import { check as checkWithFiles } from '../../src/checks/check';
import { check, openProject } from '../support';
import { cssFontSizeUnit } from '../../src/checks/cssFontSizeUnit';
import type { Finding } from '../../src/schemas/finding';
import type { Rule } from '@swash/design';
import type { Verdict } from '../../src/schemas/verdict';
import { makeProject, REPO } from '../support';

const feature = await loadFeature(path.join(REPO, 'specs/features/check-text-units.feature'));
const rules = await loadShippedRules();

async function checkProject(root: string, paths?: string[]): Promise<Verdict> {
  return check(paths ? { paths } : {}, { files: await openProject(root), rules, media: [] });
}

describeFeature(feature, ({ Background, Scenario, Rule }) => {
  let rule: Rule;
  let css = '';
  let findings: Finding[] = [];

  Background(({ Given }) => {
    Given('the shipped rule "text-size-relative"', () => {
      const found = rules.find((r) => r.record.id === 'text-size-relative');
      expect(found).toBeDefined();
      rule = found as Rule;
    });
  });

  const detect = (): void => {
    findings = cssFontSizeUnit.run(postcss.parse(css), 'site.css', rule);
  };

  Scenario('flags-a-text-size-set-in-px', ({ Given, When, Then, And }) => {
    Given('a stylesheet with "font-size: 14px" on line 12', () => {
      css = `${'/* filler */\n'.repeat(11)}p { font-size: 14px; }\n`;
    });
    When('the static detector reads it', detect);
    Then('it reports one finding for "text-size-relative" at line 12', () => {
      expect(findings).toHaveLength(1);
      expect(findings[0]).toMatchObject({ ruleId: 'text-size-relative', location: { line: 12 } });
    });
    And('the fix replaces it with "font-size: 0.875rem"', () => {
      expect(findings[0]?.fix?.replacement).toBe('font-size: 0.875rem');
    });
  });

  Scenario('flags-a-rem-size-below-the-minimum', ({ Given, When, Then }) => {
    Given('a stylesheet with "font-size: 0.5rem"', () => {
      css = 'small { font-size: 0.5rem; }';
    });
    When('the static detector reads it', detect);
    Then('it reports one finding for "text-size-relative" with no fix', () => {
      expect(findings).toHaveLength(1);
      expect(findings[0]?.ruleId).toBe('text-size-relative');
      expect(findings[0]?.fix).toBeUndefined();
    });
  });

  Scenario('reports-incomplete-when-no-finding-remains', ({ Given, When, Then, And }) => {
    let root = '';
    let verdict: Verdict;
    Given('a project whose only stylesheet sets "font-size: 1rem"', () => {
      root = makeProject({ 'site.css': 'body { font-size: 1rem; }' });
    });
    When('the project is checked', async () => {
      verdict = await checkProject(root);
    });
    Then('the verdict is "incomplete"', () => {
      expect(verdict.result).toBe('incomplete');
    });
    And('the coverage lists "text-size-relative" as needing a render', () => {
      expect(verdict.coverage.needsRender).toContain('text-size-relative');
    });
  });

  Scenario('lists-files-it-cannot-read-yet', ({ Given, When, Then, And }) => {
    let root = '';
    let verdict: Verdict;
    Given('a project with a stylesheet and a Vue file', () => {
      root = makeProject({
        'styles/site.css': 'body { font-size: 1rem; }',
        'src/App.vue': '<template><p>Hi</p></template>',
      });
    });
    When('the project is checked', async () => {
      verdict = await checkProject(root);
    });
    Then('the coverage lists the stylesheet as read', () => {
      expect(verdict.coverage.read).toEqual([{ file: 'styles/site.css', format: 'css' }]);
    });
    And(
      'the coverage lists the Vue file as skipped with the reason "no detector for this format yet"',
      () => {
        expect(verdict.coverage.skipped).toEqual([
          { file: 'src/App.vue', reason: 'no detector for this format yet' },
        ]);
      },
    );
  });

  Scenario('gives-the-same-output-twice', ({ Given, When, Then }) => {
    let root = '';
    const outputs: string[] = [];
    Given('a project with two stylesheets that each set a size in px', () => {
      root = makeProject({ 'b.css': 'p { font-size: 18px; }', 'a.css': 'h2 { font-size: 24px; }' });
    });
    When('the project is checked twice', async () => {
      for (let i = 0; i < 2; i++) {
        const verdict = await checkProject(root);
        outputs.push(JSON.stringify(verdict));
      }
    });
    Then('both outputs are byte-identical', () => {
      expect(outputs[0]).toContain('a.css');
      expect(outputs[1]).toBe(outputs[0]);
    });
  });

  Rule('The project boundary holds', ({ RuleScenario }) => {
    RuleScenario('refuses-a-path-outside-the-project', ({ Given, When, Then, And }) => {
      let root = '';
      const reads: string[] = [];
      let failure: unknown;
      Given('a project', () => {
        const parent = makeProject({
          'project/site.css': 'p { font-size: 1rem; }',
          'elsewhere.css': 'p { font-size: 9px; }',
        });
        root = path.join(parent, 'project');
      });
      When('a check is asked for the path "../elsewhere.css"', async () => {
        // The check itself, not the tool, so the reads can be recorded.
        const real = await openFiles(root);
        const recording: ProjectFiles = {
          ...real,
          read: (file) => {
            reads.push(file);
            return real.read(file);
          },
        };
        failure = await checkWithFiles(
          { paths: ['../elsewhere.css'] },
          { files: recording, rules, media: [], knowledge: shippedCorpus },
        ).catch((error: unknown) => error);
      });
      Then('it fails with an error naming the path', () => {
        expect((failure as Error).message).toContain('"../elsewhere.css" is outside the project');
      });
      And('nothing outside the project is read', () => {
        expect(reads).toEqual([]);
      });
    });

    RuleScenario('refuses-a-file-system-root-as-the-project', ({ Given, When, Then }) => {
      let project = '';
      let failure: unknown;
      Given('the project path is a file system root', () => {
        project = path.parse(REPO).root;
      });
      When('the project is checked', async () => {
        failure = await check({}, { files: project, rules, media: [] }).catch(
          (error: unknown) => error,
        );
      });
      Then('it fails with an error saying a root cannot be a project', () => {
        expect((failure as Error).message).toContain('a root cannot be a project');
      });
    });
  });
});
