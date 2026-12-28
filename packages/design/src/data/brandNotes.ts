import { BrandNotes } from '../schemas/brandNotes';
import type { Problem } from '../schemas/designFolder';
import { parseFrontMatter } from './frontMatter';
import { schemaProblems } from './store';

export const BRAND_NOTES_FILE = 'design/brand/guidelines.md';

/** The brand notes in the text of `design/brand/guidelines.md`, or each problem with them by field. */
export function readBrandNotes(text: string): { notes: BrandNotes } | { problems: Problem[] } {
  const file = BRAND_NOTES_FILE;
  const parsed = parseFrontMatter(text, 'guidelines');
  if ('problem' in parsed) return { problems: [{ file, ...parsed.problem }] };
  const problems = schemaProblems(BrandNotes, parsed.data);
  if (problems.length) return { problems: problems.map((p) => ({ file, ...p })) };
  return { notes: BrandNotes.parse(parsed.data) };
}
