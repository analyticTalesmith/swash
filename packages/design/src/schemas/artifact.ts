// From ../prism src/schemas/artifact.ts at e84c223.
import { z } from 'zod';
import { distinct, Slug } from './slug';
const text = z.string().min(1);

const Meet = z.enum(['glance', 'present', 'read', 'use']);

// `why` is what about the example draws or puts off the person: without it a like can only be copied.
const Taste = z.strictObject({ what: text, why: text });

// The brief is written before the feel is chosen (ADR 0022), so `registers` waits for the stage that sets it.
// `context`, `success`, `business` and `stakes` are optional only so briefs written before them still parse; the brief
// skill asks for the first two and settles `stakes` always, and asks for `business` only where a business stands behind
// the design. Stakes assumed rather than chosen are said to be so in the brief's prose, like every other assumption.
export const Brief = z.strictObject({
  id: z.literal('brief'),
  name: text.optional(),
  stakes: z
    .enum(['sketch', 'product', 'brand'], { error: 'must be one of sketch, product, brand' })
    .optional(),
  registers: distinct(Slug).min(1).max(3).optional(),
  media: z.array(Slug).min(1),
  audience: text,
  job: text,
  context: z
    .strictObject({ meet: distinct(Meet).min(1), device: text, attention: text })
    .optional(),
  success: z.array(text).min(1).optional(),
  business: z.strictObject({ goal: text, measure: text }).optional(),
  likes: z.array(Taste).optional(),
  dislikes: z.array(Taste).optional(),
  locked: z.array(text).optional(),
  stack: text.optional(),
});
export const ArtifactManifest = z.strictObject({
  id: Slug,
  stage: z.enum(['brand-kit', 'layout', 'direction', 'build']),
  medium: Slug,
  canvas: text,
  register: Slug.optional(),
  aesthetic: Slug.optional(),
  lens: Slug.optional(),
  seed: z.number().int().min(0).optional(),
  // How strongly a direction applies an aesthetic the person already chose, in place of a seeded draw.
  strength: z
    .enum(['restrained', 'full', 'with-secondary'], {
      error: 'must be one of restrained, full, with-secondary',
    })
    .optional(),
  decision: Slug.optional(),
  // A variation: a copy of a listed page that differs in one part only, the element with this `data-swash-id`.
  part: z
    .strictObject({
      page: Slug,
      element: text,
      // The part as a person knows it, such as "Price, in Starter kit".
      name: text,
      // What this variation tries, such as "B · Price first".
      label: text,
      // What had to change outside the part, when it could not change alone.
      moves: text.optional(),
    })
    .optional(),
});

export type ArtifactManifestType = z.infer<typeof ArtifactManifest>;
