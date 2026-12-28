// From ../prism src/schemas/rule.test.ts at e84c223.
import { describe, expect, it } from 'vitest';
import { RuleRecord } from '../src/schemas/rule';

const style = {
  id: 'example-style',
  family: 'ai-tells',
  tier: 'style',
  budgetPer: 'page',
  statement: 'Use this sparingly.',
  guidance: 'Use this sparingly.',
  why: 'Repetition reduces its effect.',
  params: { maximum: 1 },
  detectors: [],
  exceptions: 'aesthetic-may-declare',
};

describe('style rule budgets', () => {
  it('accepts a style rule with a family and budget', () => {
    expect(RuleRecord.safeParse(style).success).toBe(true);
  });

  it('requires a budget unit and numeric maximum on style rules', () => {
    expect(RuleRecord.safeParse({ ...style, budgetPer: undefined }).success).toBe(false);
    expect(RuleRecord.safeParse({ ...style, params: {} }).success).toBe(false);
    expect(RuleRecord.safeParse({ ...style, params: { maximum: 'one' } }).success).toBe(false);
  });

  it('rejects a budget unit on another tier and an invalid family', () => {
    expect(RuleRecord.safeParse({ ...style, tier: 'guard' }).success).toBe(false);
    expect(RuleRecord.safeParse({ ...style, family: 'AI tells' }).success).toBe(false);
  });
});
