// Swash's own (checks-module, 2026-12-12). A generated page (the board, tune, stress and review pages) records
// what it was made from in a stamp on the line after its header, so the check can tell a stale page without
// making it again: the module that makes pages (surfaces) depends on this one, never the other way round.
import { createHash } from 'node:crypto';
import { z } from 'zod';
import type { ProjectFiles } from '@swash/design';

export interface PageInput {
  /** Project-relative path of a file the page was made from. */
  file: string;
  text: string;
}

const Stamp = z.object({ sha256: z.string(), files: z.array(z.string()) });
const LINE = /^<!-- swash-inputs (\{.*\}) -->$/;

function inputsHash(inputs: readonly PageInput[]): string {
  // One entry per file: the stamp lists each file once, so a file read twice must hash as once.
  const unique = [...new Map(inputs.map((input) => [input.file, input])).values()];
  const sorted = unique.sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : 0));
  return createHash('sha256')
    .update(JSON.stringify(sorted.map(({ file, text }) => [file, text])))
    .digest('hex');
}

/**
 * The stamp line a page maker writes after the page's header: the files it read and a hash of their text.
 * A `-` is written as an escape, so no file name can put `--` inside the HTML comment.
 */
export function pageStamp(inputs: readonly PageInput[]): string {
  const files = [...new Set(inputs.map((input) => input.file))].sort();
  const json = JSON.stringify({ sha256: inputsHash(inputs), files }).replaceAll('-', '\\u002d');
  return `<!-- swash-inputs ${json} -->`;
}

/** Why a generated page is stale, or undefined when its inputs are as it recorded them. */
export async function stalePage(files: ProjectFiles, page: string): Promise<string | undefined> {
  const line = page.split(/\r?\n/, 2)[1] ?? '';
  const match = LINE.exec(line);
  let stamp: z.infer<typeof Stamp> | undefined;
  try {
    stamp = match?.[1] ? Stamp.parse(JSON.parse(match[1])) : undefined;
  } catch {
    stamp = undefined;
  }
  if (!stamp) return 'is stale: it does not say what it was made from; run the board tool';
  const inputs: PageInput[] = [];
  for (const file of stamp.files) {
    const location = await files.locate(file);
    if (!('kind' in location) || location.kind !== 'file')
      return `is no longer produced: ${file} is gone`;
    inputs.push({ file, text: await files.read(file) });
  }
  return inputsHash(inputs) === stamp.sha256
    ? undefined
    : 'is stale: it does not match design/; run the board tool';
}
