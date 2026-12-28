// The record of a listed page's rounds, design/history/<page>/history.json. The board tool writes it.
import { z } from 'zod';
import { Slug } from './slug';

const Hash = z.string().regex(/^[0-9a-f]{64}$/);

/**
 * A project path written one way only, from the root down: what may be done with a file is decided from how its path
 * starts, so `./design/x` must not pass for something outside design/. Windows drops a name's trailing dot or space.
 */
const FilePath = z
  .string()
  .refine(
    (file) => !/\\|^[a-z]:/i.test(file) && file.split('/').every((part) => /[^. ]$/.test(part)),
    'must be a plain path from the project root',
  );

/** A feedback record's words as they stood, so that more words on it count as something new said. */
const Said = z.strictObject({ id: Slug, words: z.string() });

export const Round = z.strictObject({
  n: z.number().int().positive(),
  /** When it was shown. */
  at: z.iso.datetime(),
  /** Changes when the page's own files change, or the drawn page when no files are known. */
  state: z.string().min(1),
  /** The page's files as they were: project path to the name of the copy in files/. */
  files: z.record(FilePath, Hash),
  /** The widths there is a picture at, design/history/<page>/<n>-<width>.png. */
  pictures: z.array(z.number().int().positive()),
  /** What the person said on this round, which led to the next one. */
  notes: z.array(Said),
  /** The person said something about it, so a later change makes a new round instead of replacing this one. */
  kept: z.boolean(),
  /** The round this one brought back. */
  from: z.number().int().positive().optional(),
});
export type Round = z.infer<typeof Round>;

export const PageHistory = z.strictObject({
  /** Records that were already acted on when the history began, so they belong to no round. */
  earlier: z.array(Said),
  rounds: z.array(Round),
});
export type PageHistory = z.infer<typeof PageHistory>;
