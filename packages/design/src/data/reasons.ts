import { DesignError } from '../errors';
import { DesignReasons } from '../schemas/reasons';
import { parseFrontMatter } from './frontMatter';

/** One named default the design uses, with its reason and, when given, where the reason comes from. */
export type DefaultReason = DesignReasons['defaults'][number];

/** The reasons recorded in `design/reasons.md`, which the design folder's validation has already accepted. */
export function readReasons(text: string): DefaultReason[] {
  const parsed = parseFrontMatter(text, 'reasons');
  if ('problem' in parsed) throw new DesignError(`design/reasons.md ${parsed.problem.message}.`);
  return DesignReasons.parse(parsed.data).defaults;
}
