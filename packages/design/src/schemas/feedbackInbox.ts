// From ../prism src/schemas/feedbackInbox.ts at e84c223.
import { z } from 'zod';
import { ArtifactPick } from './artifactPick';
import { SliderPlace } from './pageControls';
import { Slug } from './slug';

export const FeedbackInbox = z.strictObject({
  artifact: Slug,
  saved: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/),
  notes: z
    .array(
      ArtifactPick.safeExtend({
        width: z.number().int(),
        note: z.string().refine((value) => value.trim().length > 0),
      }),
    )
    .min(1),
});

/** Notes saved from the brand kit page, `design/feedback/inbox/kit-<stamp>.json`. */
export const KitInbox = z.strictObject({
  page: z.literal('kit'),
  saved: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/),
  notes: z
    .array(
      z.strictObject({
        part: Slug,
        tokens: z.array(z.string().trim().min(1)),
        unsaved: z.array(z.string().trim().min(1)).optional(),
        note: z.string().refine((value) => value.trim().length > 0),
      }),
    )
    .min(1),
});

const Words = z.string().refine((value) => value.trim().length > 0);

/** Sliders to play with: the ones the person named, how many more are Claude's to think of, and the levels of each. */
const Sliders = z
  .strictObject({
    kind: z.literal('sliders'),
    named: z.array(Words.max(200)),
    ideas: z.number().int().min(0),
    levels: z.number().int().min(2).max(7),
  })
  .refine(({ named, ideas }) => named.length + ideas >= 1 && named.length + ideas <= 8, {
    path: ['named'],
    message: 'must ask for one to eight sliders, with the ideas',
  });

/** One note from the review page: what it is on, then the pick, or no `element` for the whole of an option. */
const BoardNote = z
  .strictObject({
    page: Slug.optional(),
    route: z.string().min(1).optional(),
    artifact: Slug.optional(),
    brandKit: z.literal(true).optional(),
    element: Words.optional(),
    elements: z.array(Words).min(2).optional(),
    quote: Words.optional(),
    area: ArtifactPick.shape.area,
    selector: Words.optional(),
    // On a video: one of its frames, or the move from one into the next.
    frame: Slug.optional(),
    move: z.strictObject({ from: Slug, to: Slug }).optional(),
    width: z.number().int(),
    // A request for something to be made: other ways to do the part, or something added there. `name` is the part
    // as the person saw it named.
    name: Words.optional(),
    request: z
      .discriminatedUnion('kind', [
        z.strictObject({
          kind: z.enum(['other-ways', 'add']),
          count: z.number().int().min(1).max(8),
        }),
        Sliders,
        // The version of the page the sliders showed, to be made the page's own.
        z.strictObject({ kind: z.literal('make-real') }),
      ])
      .optional(),
    // The sliders that were moved when this was written, and where they were.
    sliders: z
      .array(SliderPlace)
      .min(1)
      .max(12)
      .refine((places) => new Set(places.map(({ id }) => id)).size === places.length, {
        message: 'must name each slider once',
      })
      .optional(),
    note: z.string(),
  })
  .superRefine((note, context) => {
    const sliders = note.request?.kind === 'sliders';
    const real = note.request?.kind === 'make-real';
    if (sliders && note.page === undefined)
      context.addIssue({ code: 'custom', path: ['request'], message: 'must be about a page' });
    if (note.sliders && note.page === undefined)
      context.addIssue({ code: 'custom', path: ['sliders'], message: 'must be on a page' });
    if (real && !note.sliders)
      context.addIssue({ code: 'custom', path: ['sliders'], message: 'must say where they were' });
    // Asking for other ways or for sliders needs no words; every other note does.
    if (note.note.trim() === '' && note.request?.kind !== 'other-ways' && !sliders)
      context.addIssue({ code: 'custom', path: ['note'], message: 'must hold words' });
    const on = [note.page, note.artifact, note.brandKit].filter((value) => value !== undefined);
    if (on.length !== 1 || (note.page === undefined) !== (note.route === undefined))
      context.addIssue({
        code: 'custom',
        message: 'must be on one page (with its route), artifact or the brand kit',
      });
    const { element, elements, quote, area } = note;
    for (const field of ['frame', 'move'] as const)
      if (
        note[field] !== undefined &&
        (note.artifact === undefined || (element ?? elements) !== undefined)
      )
        context.addIssue({ code: 'custom', path: [field], message: 'must be on a video alone' });
    const whole = element === undefined && elements === undefined;
    if (real && !whole)
      context.addIssue({
        code: 'custom',
        path: ['element'],
        message: 'must be left out: a version is of the whole page',
      });
    // A note on the whole of something, or on a moment of it, points at no part; it has only its words.
    if (whole && (sliders || note.note.trim() !== '') && quote === undefined && area === undefined)
      return;
    const pick = ArtifactPick.safeParse({ element, elements, quote, area });
    for (const issue of pick.error?.issues ?? [])
      context.addIssue({ code: 'custom', path: issue.path, message: issue.message });
  });

const OptionSet = z.enum(['brand-kit', 'layout', 'direction']);

/** `option` is null when the person took their mark back; `original` keeps a part as the page has it. */
const Choice = z.union([
  z.strictObject({ set: OptionSet, option: Slug.nullable() }),
  z.strictObject({
    set: z.literal('part'),
    page: Slug,
    element: Words,
    option: Slug.nullable(),
  }),
]);

/** More than a choice about a set of options: put some together, more like one, change one thing or start over. */
const Ask = z
  .strictObject({
    set: z.enum(['brand-kit', 'layout', 'direction', 'part']),
    page: Slug.optional(),
    element: Words.optional(),
    ask: z.enum(['together', 'more-like', 'change', 'start-over']),
    options: z.array(Slug),
    note: z.string(),
  })
  .superRefine((ask, context) => {
    const issue = (path: string, message: string) =>
      context.addIssue({ code: 'custom', path: [path], message });
    if ((ask.set === 'part') !== (ask.page !== undefined && ask.element !== undefined))
      issue('page', 'must be given, with the element, for the variations of a part and only there');
    if (ask.ask === 'together' && ask.options.length < 2) issue('options', 'must name two or more');
    if (ask.ask !== 'more-like' && ask.note.trim() === '') issue('note', 'must hold words');
  });

/** A video's frames as the person left them: in this order, each resting this long, some left out. */
const Timing = z.strictObject({
  artifact: Slug,
  frames: z
    .array(
      z.strictObject({
        id: Slug,
        rest: z.number().min(0).max(600),
        out: z.literal(true).optional(),
      }),
    )
    .min(1),
});

/** What the review page saves, `design/feedback/inbox/notes-<stamp>.json`: the notes, the options marked, the asks and
 * the answers to Claude's questions. */
export const BoardInbox = z
  .strictObject({
    saved: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/),
    choices: z.array(Choice),
    notes: z.array(BoardNote),
    asks: z.array(Ask).optional(),
    /** The order and times the person changed on a video, for its plan. */
    timing: z.array(Timing).min(1).optional(),
    /** What the person answered to a question Claude put on the page. */
    answers: z
      .array(z.strictObject({ question: Words, answer: Words }))
      .min(1)
      .optional(),
  })
  .refine(
    (file) =>
      file.notes.length + file.choices.length + (file.asks?.length ?? 0) > 0 ||
      !!file.answers ||
      !!file.timing,
    { path: ['notes'], message: 'must hold a note, a choice, an ask, an answer or a timing' },
  );
export type BoardInbox = z.infer<typeof BoardInbox>;
