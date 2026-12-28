// A video's plan, `design/work/<video>/plan.json`: the story, its beats, the frames the film lands on and the moves
// between them. One plan, one film: the review page plays it and the film is made
// from it, so a time changed here is the time in the film.
import { z } from 'zod';
import { Slug } from './slug';

const Words = z.string().trim().min(1).max(600);
const Seconds = z.number().min(0).max(600);

/** How the film gets from the frame before into this one. */
const Move = z.strictObject({
  /**
   * The frame it was planned from. After a reorder it may follow another, and then the move no longer holds. On the
   * film's first frame it is the last one, which closes a loop: the film ends as it began.
   */
  from: Slug,
  stays: Words,
  changes: Words,
  seconds: Seconds,
  /** What the movement tells the viewer. */
  tells: Words,
});

const Frame = z.strictObject({
  /** Also the id of its picture in the video's index.html, which is why it is a slug. */
  id: Slug,
  beat: Slug,
  /** The picture in words, which the outline has before any still exists. */
  shows: Words,
  /** The words on screen, each as it appears in the picture. */
  words: z.array(Words),
  /** Seconds it is held. 0 parses, so the check can name the frame that rests no time. */
  rest: Seconds,
  why: Words,
  /** A fact the person must give before this can be shown as true. */
  needs: Words.optional(),
  /** Left out of the film, and kept so it can come back. */
  out: z.literal(true).optional(),
  move: Move.optional(),
});

export const VideoPlan = z
  .strictObject({
    story: z.strictObject({ viewer: Words, goal: Words, about: Words }),
    through: Words,
    /** The length the person agreed to, in seconds, when there is one; the rests and moves should add up to it. */
    length: Seconds.optional(),
    beats: z.array(z.strictObject({ id: Slug, name: Words, learns: Words })).min(1),
    frames: z.array(Frame).min(1).max(100),
  })
  .superRefine(({ beats, frames }, context) => {
    const issue = (path: (string | number)[], message: string) =>
      context.addIssue({ code: 'custom', path, message });
    const known = new Set(beats.map((beat) => beat.id));
    const ids = new Set(frames.map((frame) => frame.id));
    const seen = new Set<string>();
    for (const [index, { id, beat, rest, move }] of frames.entries()) {
      const at = ['frames', index];
      if (seen.has(id)) issue([...at, 'id'], `frame "${id}" is listed twice`);
      seen.add(id);
      if (!known.has(beat)) issue([...at, 'beat'], `frame "${id}" names a beat that isn't listed`);
      if (rest === 0) issue([...at, 'rest'], `frame "${id}" needs the seconds it rests`);
      if (move && !ids.has(move.from))
        issue([...at, 'move', 'from'], `frame "${id}" moves from a frame that isn't listed`);
    }
  });
export type VideoPlan = z.infer<typeof VideoPlan>;

/** The file that holds a video's plan. */
export const planFile = (video: string): string => `design/work/${video}/plan.json`;

/**
 * When each frame of the film rests, in seconds from its start: the times FILM_SCRIPT plays it by, for code that has
 * no page to run that in.
 */
export function filmTimes({
  frames,
}: VideoPlan): { frame: VideoPlan['frames'][number]; from: number; to: number }[] {
  const film = frames.filter((frame) => !frame.out);
  const thousandths = (seconds: number) => Math.round(seconds * 1000) / 1000;
  let at = 0;
  return film.map((frame, i) => {
    const holds = i > 0 && frame.move?.from === film[i - 1]?.id;
    const from = thousandths(at + (holds ? (frame.move?.seconds ?? 0) : 0));
    at = thousandths(from + frame.rest);
    return { frame, from, to: at };
  });
}

/** How long the film runs, in seconds, with the move that closes a loop. */
export function filmLength(plan: VideoPlan): number {
  const times = filmTimes(plan);
  const [first, last] = [times[0], times.at(-1)];
  if (!first || !last) return 0;
  const closing = first !== last && first.frame.move?.from === last.frame.id;
  return Math.round((last.to + (closing ? (first.frame.move?.seconds ?? 0) : 0)) * 1000) / 1000;
}
