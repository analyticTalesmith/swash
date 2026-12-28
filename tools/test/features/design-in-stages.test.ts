import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
// @ts-expect-error: plain ESM tool without type declarations
import { COMING } from '../../plugin-check/coming.mjs';
import {
  checkPlugin,
  checkSkillNames,
  listServerTools,
  namedIds,
  readProjectCards,
  readPluginFiles,
  readRuleIds,
  // @ts-expect-error: plain ESM tool without type declarations
} from '../../plugin-check/lib.mjs';

const REPO = path.resolve(import.meta.dirname, '../../..');
const PLUGIN = path.join(REPO, 'plugin');
const feature = await loadFeature(path.join(REPO, 'specs/features/design-in-stages.feature'));

const STAGES = [
  'design-package',
  'design-brand-kit',
  'design-layouts',
  'design-directions',
  'design-figures',
  'design-build',
  'design-revise',
  'design-document',
  'design-adopt',
];

const MANIFEST = { '.claude-plugin/plugin.json': '{"name":"swash","description":"Design tools"}' };
const skill = (body: string) => ({
  ...MANIFEST,
  'skills/plan/SKILL.md': `---\nname: plan\ndescription: Use when planning.\n---\n\n${body}\n`,
});

describeFeature(
  feature,
  ({ Scenario }) => {
    Scenario('ships-the-start-skill-and-one-skill-per-stage', ({ Given, Then, And }) => {
      let files: Record<string, string> = {};
      Given("the plugin's skills", () => {
        files = readPluginFiles(PLUGIN);
      });
      Then(
        'it holds design-start and the stage skills design-package, design-brand-kit, design-layouts, design-directions, design-figures, design-build, design-revise, design-document and design-adopt, each with a name equal to its folder and a description',
        () => {
          for (const name of ['design-start', ...STAGES]) {
            const text = files[`skills/${name}/SKILL.md`];
            expect(text, name).toBeDefined();
            expect(text).toMatch(new RegExp(`^---\\r?\\nname: ${name}\\r?\\ndescription: \\S`));
          }
          // checkPlugin refuses a name that is not its folder, and an empty description.
          expect(checkPlugin(files)).toEqual([]);
        },
      );
      And('the start skill links to each stage skill', () => {
        const start = files['skills/design-start/SKILL.md'];
        for (const name of STAGES) expect(start, name).toContain(`](../${name}/SKILL.md)`);
      });
    });

    Scenario('every-skill-names-only-real-tools', ({ Given, When, Then }) => {
      let files: Record<string, string> = {};
      let problems: string[] = [];
      const tools: string[] = listServerTools(path.join(PLUGIN, 'dist/swash-local.js'));
      const rules: string[] = readRuleIds(path.join(REPO, 'packages/design/rules'));
      Given("the plugin's skills", () => {
        files = readPluginFiles(PLUGIN);
      });
      When('the plugin check reads them', () => {
        const cards = readProjectCards(REPO);
        problems = checkSkillNames(files, { tools, rules, coming: COMING, cards });
      });
      Then(
        'every tool and rule id a skill names is in the registry, or on the coming list with the module card that brings it in',
        () => {
          expect(problems).toEqual([]);
          // The check found names to judge: the skills name both tools and rules.
          const named = Object.entries(files)
            .filter(([p]) => p.endsWith('/SKILL.md'))
            .map(([, text]) => namedIds(text));
          expect(named.flatMap((n) => n.tools)).toContain('knowledge-search');
          expect(named.flatMap((n) => n.rules).length).toBeGreaterThan(0);
          for (const kind of ['tools', 'rules'] as const) {
            for (const [id, card] of Object.entries(COMING[kind] as Record<string, string>)) {
              expect(tools.includes(id) || rules.includes(id), id).toBe(false);
              expect(card, id).toMatch(/-module$/);
            }
          }
        },
      );
    });

    Scenario('refuses-a-skill-that-names-a-missing-tool', ({ Given, When, Then }) => {
      let files: Record<string, string> = {};
      let problems: string[] = [];
      Given(
        'a skill that names "the `palette` tool", which is neither in the registry nor on the coming list',
        () => {
          files = skill('Draw the colours with the `palette` tool.');
        },
      );
      When('the plugin check reads it', () => {
        problems = checkSkillNames(files, {
          tools: ['ramp'],
          rules: [],
          coming: { tools: {}, rules: {} },
          cards: {},
        });
      });
      Then('it names the skill and the tool', () => {
        expect(problems).toEqual([expect.stringMatching(/^skills\/plan\/SKILL\.md: .*"palette"/)]);
      });
    });

    Scenario('refuses-a-skill-that-types-a-threshold', ({ Given, When, Then }) => {
      let files: Record<string, string> = {};
      let problems: string[] = [];
      Given('a skill that says "keep targets at 44px"', () => {
        files = skill('Keep targets at 44px.');
      });
      When('the plugin check runs', () => {
        problems = checkPlugin(files);
      });
      Then('it names the skill and asks for the rule that holds the value instead', () => {
        expect(problems).toEqual([
          expect.stringMatching(/^skills\/plan\/SKILL\.md: .*\[rule: <id>\]/),
        ]);
      });
    });
  },
  // runs-each-stage-from-the-brief renders pages in a browser: design-stages-run.test.ts.
  { excludeTags: ['C.2'] },
);
