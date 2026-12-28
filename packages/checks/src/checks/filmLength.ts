import { filmLength as runs, VideoPlan, type Rule } from '@swash/design';
import { position } from '../data/sourceCss';
import type { Finding } from '../schemas/finding';

/** A video's plan whose times add up to another length than the one it states. */
export function filmLength(text: string, file: string, rule: Rule): Finding[] {
  const plan = VideoPlan.safeParse(JSON.parse(text));
  // A plan that doesn't read is the design folder's to report, and one need not state a length.
  if (!plan.success || plan.data.length === undefined) return [];
  const stated = plan.data.length;
  const total = runs(plan.data);
  if (total === stated) return [];
  return [
    {
      ruleId: rule.record.id,
      tier: rule.record.tier,
      layer: rule.layer,
      detector: 'film-length-stated',
      location: { file, ...position(text, Math.max(0, text.indexOf('"length"'))) },
      observed: `${total} s, and ${stated} s in the plan`,
      message: `the rests and moves add up to ${total} s, and the plan says ${stated} s; tell the person both and settle which it is`,
    },
  ];
}
