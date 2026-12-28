// validate-design counts the rules that run: a rule the project's layer switches
// off is still in effect, listed with its reason, but does not run.
import { describe, expect, it } from 'vitest';
import { loadShippedRules, validateDesignTool } from '../src';
import { makeProject } from './support';

const tool = validateDesignTool();

describe('the count of rules run', () => {
  it('leaves out a rule the project switches off, and lists it with its reason when asked', async () => {
    const root = makeProject({
      'design/swash.json': '{}',
      'design/rules/gradient-text.yaml': 'id: gradient-text\noff: The wordmark is a gradient.\n',
    });
    const result = (await tool.run(tool.input.parse({ listRules: true }), root)) as {
      rulesRun: number;
      rules: { id: string; off?: string }[];
    };
    expect(result.rulesRun).toBe((await loadShippedRules()).length - 1);
    expect(result.rules.find((rule) => rule.id === 'gradient-text')?.off).toBe(
      'The wordmark is a gradient.',
    );
  });
});
