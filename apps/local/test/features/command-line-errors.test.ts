import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import { allTools } from '../../src/tools';
import { makeProject, REPO, runCli } from '../support';

const feature = await loadFeature(path.join(REPO, 'specs/features/command-line-errors.feature'));

// Only the component, so the project's generated files (not part of this scenario) are not read.
const SRC = ['--input', '{"paths":["src"]}'];

describeFeature(feature, ({ Scenario }) => {
  Scenario('explains-a-second-argument-and-lists-the-tools', ({ When, Then }) => {
    let result: ReturnType<typeof runCli>;
    When('the command line is given a tool and a second argument', () => {
      result = runCli(makeProject(), ['knowledge-search', 'data table']);
    });
    Then("the error explains how to pass the tool's input and lists every tool", () => {
      expect(result.status).toBe(2);
      expect(result.stderr).toContain(
        'Give one tool, then its input as JSON after --input, such as --input \'{"query":"forms"}\'.',
      );
      for (const tool of allTools) expect(result.stderr).toContain(tool.id);
      expect(result.stdout).toBe('');
    });
  });

  Scenario('names-the-field-of-input-a-tool-refuses', ({ When, Then }) => {
    let result: ReturnType<typeof runCli>;
    When('the command line runs knowledge-search with a one-letter query', () => {
      result = runCli(makeProject(), ['knowledge-search', '--input', '{"query":"a"}']);
    });
    Then('the error names the "query" field and the call ends as a usage error', () => {
      expect(result.status).toBe(2);
      expect(result.stderr).toMatch(/^query: /m);
      expect(result.stdout).toBe('');
    });
  });

  Scenario('fails-the-command-line-check-when-it-finds-a-problem', ({ Given, When, Then }) => {
    const srgb = (r: number, g: number, b: number) => ({
      colorSpace: 'srgb',
      components: [r, g, b],
    });
    const design = {
      'design/swash.json': JSON.stringify({ orgPrefix: 'acme' }),
      'design/tokens/color.json': JSON.stringify({
        color: {
          $type: 'color',
          ink: { $value: srgb(0.07, 0.07, 0.07), $description: 'Body text.' },
          page: { $value: srgb(1, 1, 1), $description: 'The page background.' },
        },
      }),
    };
    let faulty = '';
    let clean = '';
    let result: ReturnType<typeof runCli>;
    Given('a project with an accepted design folder and a component with a raw color', () => {
      faulty = makeProject({ ...design, 'src/Card.css': '.card { color: #ff0000; }\n' });
      clean = makeProject({ ...design, 'src/Card.css': '.card { margin: 0; }\n' });
    });
    When('the check runs from the command line in the mode for hooks and CI', () => {
      result = runCli(faulty, ['check', ...SRC, '--fail-on-findings']);
    });
    Then(
      "it prints the finding with its fix and what it didn't cover, and exits non-zero; on a clean project it exits zero",
      () => {
        expect(result.status).toBe(3);
        const verdict = JSON.parse(result.stdout);
        expect(verdict.result).toBe('findings');
        expect(verdict.findings[0].ruleId).toBe('off-system-colour');
        expect(verdict.coverage).toHaveProperty('needsPerson');
        expect(runCli(faulty, ['check', ...SRC]).status).toBe(0);
        expect(runCli(clean, ['check', ...SRC, '--fail-on-findings']).status).toBe(0);
      },
    );
  });
});
