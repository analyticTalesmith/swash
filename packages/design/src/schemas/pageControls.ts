// The sliders a page declares, `design/work/<page>/controls.json`: rows of versions Claude designed for one page, which
// the person moves between in the review page. It is data, never code, so everything in it that reaches a page's CSS is
// held to a list here: what a slider may set, and the characters and functions a value may hold. Nothing that passes
// can load from an address, close a rule or start another.
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { Slug } from './slug';

/** What blends from one level to the next, as a number does. */
const SIZES = new Set(
  `font-size font-weight line-height letter-spacing word-spacing opacity zoom border-width border-radius
  padding-top padding-bottom padding-left padding-right padding-block padding-inline margin-top margin-bottom
  margin-block gap row-gap column-gap width max-width min-width height max-height min-height`.split(
    /\s+/,
  ),
);
const COLORS = new Set(['color', 'background-color', 'border-color', 'fill', 'stroke']);
/** What has nothing in between, so it switches. */
const ARRANGEMENTS = new Set(
  `font-family font-style text-align text-transform text-wrap border-style box-shadow background-size
  background-position object-fit object-position aspect-ratio display flex-direction flex-wrap order grid-row
  grid-column grid-template-columns grid-template-rows grid-auto-flow align-self align-items align-content justify-self
  justify-items justify-content`.split(/\s+/),
);
const VARIABLE = /^--[a-z][a-z0-9-]*$/;

const FUNCTIONS = new Set(
  `calc clamp min max var rgb rgba hsl hsla hwb lab lch oklab oklch color color-mix light-dark repeat minmax
  fit-content`.split(/\s+/),
);
const CssValue = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .refine(
    (value) =>
      /^[\w\s#%.,()+*/-]+$/.test(value) &&
      !value.includes('/*') &&
      [...value.matchAll(/([\w-]*)\(/g)].every(([, name]) => !name || FUNCTIONS.has(name)),
    'holds something a slider may not set: only plain values, colors, sums and var() are allowed',
  );

const Part = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .regex(/^[\w\s#.:>+~*,()[\]="'-]+$/, 'must be a plain CSS selector')
  .refine((part) => !/swash-review/i.test(part), 'must be a part of the page');

const Change = z
  .strictObject({
    part: Part,
    set: z.string(),
    /** `size` and `color` blend between two levels; `switch` goes from one to the other. */
    as: z.enum(['size', 'color', 'switch']),
    /** Only on a screen at least this wide. */
    from: z
      .string()
      .regex(/^\d{1,3}(?:\.\d{1,3})?rem$/, 'must be a width in rem, such as 48rem')
      .optional(),
    /** One value for each level, or null where the page keeps its own, as it does where the slider starts. */
    to: z.array(CssValue.nullable()),
  })
  .superRefine(({ set, as }, context) => {
    const known = SIZES.has(set) || COLORS.has(set) || ARRANGEMENTS.has(set);
    if (!known && !VARIABLE.test(set))
      context.addIssue({
        code: 'custom',
        path: ['set'],
        message: `"${set}" is not something a slider may set`,
      });
    else if (known && as !== 'switch' && !(as === 'size' ? SIZES : COLORS).has(set))
      context.addIssue({
        code: 'custom',
        path: ['as'],
        message: `must be ${SIZES.has(set) ? 'size or switch' : COLORS.has(set) ? 'color or switch' : 'switch'} for ${set}`,
      });
  });

/** The names of a slider's levels, as the person reads them. */
const Names = z.array(z.string().trim().min(1).max(40)).min(2).max(7);

const Control = z
  .strictObject({
    id: Slug,
    /** What it changes, in the words of someone looking at the page. */
    says: z.string().trim().min(1).max(60),
    /** The versions along a slider, from one end to the other. */
    levels: Names.optional(),
    /** Versions with no order, shown as buttons. */
    choices: Names.optional(),
    /** The level the page is at as Claude left it, counted from 0. */
    start: z.number().int().min(0),
    changes: z.array(Change).min(1).max(40),
  })
  .superRefine(({ levels, choices, start, changes }, context) => {
    const issue = (path: (string | number)[], message: string) =>
      context.addIssue({ code: 'custom', path, message });
    if ((levels === undefined) === (choices === undefined)) {
      issue(['levels'], 'must be given, or choices, and not both');
      return;
    }
    const names = levels ?? choices ?? [];
    if (start >= names.length) issue(['start'], `must be one of the ${names.length} levels`);
    for (const [index, change] of changes.entries()) {
      if (change.to.length !== names.length)
        issue(
          ['changes', index, 'to'],
          `must hold one value for each of the ${names.length} levels`,
        );
      else if (change.to[start] !== null)
        issue(['changes', index, 'to', start], 'must be null, because the page starts as it is');
      if (choices && change.as !== 'switch')
        issue(['changes', index, 'as'], 'must be switch, because choices have nothing in between');
    }
  });

/** Where each slider is, by its id. One that is not named is where it starts. */
const Combination = z.record(z.string(), z.number().int().min(0));

export const PageControls = z
  .strictObject({
    page: Slug,
    controls: z.array(Control).min(1).max(12),
    /** The combinations "Surprise me" and "side by side" offer, each looked at by Claude. */
    combinations: z.array(Combination).min(1).max(40),
  })
  .superRefine(({ controls, combinations }, context) => {
    const issue = (path: (string | number)[], message: string) =>
      context.addIssue({ code: 'custom', path, message });
    const byId = new Map<string, z.infer<typeof Control>>();
    const setBy = new Map<string, string>();
    for (const [index, control] of controls.entries()) {
      if (byId.has(control.id)) issue(['controls', index, 'id'], 'is used by another slider');
      byId.set(control.id, control);
      for (const [at, { part, set, from }] of control.changes.entries()) {
        const what = JSON.stringify([part, set, from]);
        const other = setBy.get(what);
        if (other !== undefined)
          issue(
            ['controls', index, 'changes', at],
            `sets ${set} on ${part}, which "${other}" already sets`,
          );
        else setBy.set(what, control.says);
      }
    }
    const seen = new Set<string>();
    for (const [index, combination] of combinations.entries()) {
      for (const [id, at] of Object.entries(combination)) {
        const control = byId.get(id);
        if (!control) issue(['combinations', index, id], 'is not the id of a slider here');
        else if (at >= (control.levels ?? control.choices ?? []).length)
          issue(['combinations', index, id], 'must be one of its levels');
      }
      const places = controls.map((control) =>
        Object.hasOwn(combination, control.id) ? combination[control.id] : control.start,
      );
      if (places.every((at, i) => at === controls[i]?.start))
        issue(['combinations', index], 'is the page as it already is');
      const key = JSON.stringify(places);
      if (seen.has(key)) issue(['combinations', index], 'is given twice');
      seen.add(key);
    }
  });
export type PageControls = z.infer<typeof PageControls>;

/** A mark for each slider, by its id, that changes when anything in the slider does. */
export const sliderMarks = ({ controls }: PageControls): Record<string, string> =>
  Object.fromEntries(
    controls.map((control) => [
      control.id,
      createHash('sha256').update(JSON.stringify(control)).digest('hex').slice(0, 12),
    ]),
  );

/**
 * Where the person had one slider, as the review page saves it. `says` and `level` are what they read there; `at` is
 * the place itself, between two levels when it is not whole; `made` is the slider's mark at the time.
 */
export const SliderPlace = z.strictObject({
  id: Slug,
  says: z.string().trim().min(1).max(60),
  at: z.number().min(0).max(6),
  level: z.string().trim().min(1).max(100),
  made: z.string().regex(/^[0-9a-f]{12}$/),
});
export type SliderPlace = z.infer<typeof SliderPlace>;

/** The file that declares a listed page's sliders. */
export const controlsFile = (page: string): string => `design/work/${page}/controls.json`;

/** Why a place no longer says what the person saw, now that the page's sliders are these; undefined when it does. */
export function stalePlace(
  { id, says, at, level, made }: SliderPlace,
  page: string,
  sliders: PageControls | undefined,
): string | undefined {
  const control = sliders?.controls.find((other) => other.id === id);
  if (!sliders || !control) return `"${says}" is not a slider in ${controlsFile(page)}`;
  if (sliderMarks(sliders)[id] !== made)
    return `"${says}" is not the slider the person moved: it has changed since`;
  const names = control.levels ?? control.choices ?? [];
  const there = Number.isInteger(at) ? names[at] === level : !!control.levels && at < names.length;
  return there && says === control.says
    ? undefined
    : `"${says}" at ${at} is not "${level}" on that slider`;
}
