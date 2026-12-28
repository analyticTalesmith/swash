// From ../prism src/logic/checks/budget.ts at e84c223.
import type { Finding } from '../schemas/finding';
import type { Rule } from '@swash/design';

export interface Occurrence {
  location: Finding['location'];
  observed: string;
  section?: string;
}

export function budgetFindings(
  rule: Rule,
  detector: string,
  noun: readonly [one: string, many: string],
  occurrences: readonly Occurrence[],
): Finding[] {
  const maximum = rule.record.params.maximum as number;
  const unit = (occurrence: Occurrence): string =>
    rule.record.budgetPer === 'section' ? (occurrence.section ?? '') : '';
  const totals = new Map<string, number>();
  const seen = new Map<string, number>();
  for (const occurrence of occurrences) {
    const key = unit(occurrence);
    totals.set(key, (totals.get(key) ?? 0) + 1);
  }
  return occurrences.flatMap((occurrence) => {
    const key = unit(occurrence);
    const count = (seen.get(key) ?? 0) + 1;
    seen.set(key, count);
    if (count <= maximum) return [];
    return [
      {
        ruleId: rule.record.id,
        tier: rule.record.tier,
        layer: rule.layer,
        detector,
        location: occurrence.location,
        observed: occurrence.observed,
        // Every budgeted rule is a named default: the finding names it as one and asks for a reason or another
        // choice, never says "don't" (ADR 0016).
        message: `${totals.get(key)} ${totals.get(key) === 1 ? noun[0] : noun[1]} ${rule.record.budgetPer === 'section' ? 'in this section' : 'on this page'}, a common default of generated design (the budget is ${maximum}); record a reason for it from the brand, the aesthetic, the sector or the brief in design/reasons.md, or make another choice`,
      },
    ];
  });
}
