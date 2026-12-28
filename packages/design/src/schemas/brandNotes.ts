import { z } from 'zod';
import { Slug } from './slug';

const text = z.string().min(1);

/**
 * `design/brand/guidelines.md`: what the brand says that no token or file holds. The `design-brand-kit` skill writes
 * it; the `board` tool reads it to fill the brand guidelines page (the voice, logo, type, medium and approval
 * sections). Every part is optional: a section with no notes is marked as missing on the page, never made up.
 * The body is free prose for people and is not read.
 */
export const BrandNotes = z.strictObject({
  id: z.literal('guidelines'),
  /** What the brand says, and what it does not, with the reason. */
  voice: z
    .strictObject({
      intro: text.optional(),
      lines: z.array(z.strictObject({ say: text, not: text, why: text })).min(1),
    })
    .optional(),
  logo: z
    .strictObject({
      /** Each version of the mark; `file` is relative to design/brand/. */
      versions: z
        .array(
          z.strictObject({
            name: text,
            file: text.optional(),
            use: text,
            /** The colours this version is shown on, most preferred first, when not the logo's `allowedOn`; they stand even where the logo is barred. */
            on: z.array(text).min(1).optional(),
          }),
        )
        .min(1)
        .optional(),
      /**
       * Colours the logo may sit on, most preferred first, and colours it must not, each by colour token name (the last
       * word of its path: `structure`, `primary`). The cover and the logo tiles follow them.
       */
      allowedOn: z.array(text).min(1).optional(),
      notOn: z.array(text).min(1).optional(),
      clearSpace: text.optional(),
      smallest: text.optional(),
      colours: text.optional(),
      dont: z.array(text).min(1).optional(),
    })
    .optional(),
  /**
   * Font files the kit ships, so the page can set its text in them: `file` is relative to design/. The family
   * names are the ones the font tokens use; a face the files do not cover falls back through the token's stack.
   */
  fonts: z
    .array(
      z.strictObject({ family: text, file: text, weight: text.optional(), style: text.optional() }),
    )
    .min(1)
    .optional(),
  /**
   * The brand's pictures (drawings, illustrations, photos) by name. `file` is relative to design/brand/; a picture
   * with no file yet is shown as a labelled placeholder, so the gap is plain. Picture files in design/brand/ that
   * the notes do not name are shown too.
   */
  pictures: z
    .array(
      z.strictObject({
        name: text,
        file: text.optional(),
        kind: z.enum(['drawing', 'illustration', 'photo']).optional(),
        use: text.optional(),
      }),
    )
    .min(1)
    .optional(),
  /** A line of text in each script the brand has to set, shown in each face. */
  scripts: z
    .array(z.strictObject({ script: text, sample: text }))
    .min(1)
    .optional(),
  /** How the brand is used in each medium of the brief, by medium id. */
  mediums: z.record(Slug, text).optional(),
  approval: z
    .strictObject({
      confirm: z.array(text).min(1).optional(),
      todo: z.array(text).min(1).optional(),
    })
    .optional(),
});
export type BrandNotes = z.infer<typeof BrandNotes>;
