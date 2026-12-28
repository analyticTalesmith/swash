// From ../prism src/schemas/swashJson.ts at e84c223.
import { z } from 'zod';
import { Slug } from './slug';

/** A path written in a design file: relative to the project root, checked for containment by the store. */
export const ProjectPath = z.string().min(1, 'must not be empty');

export const SwashJson = z
  .strictObject({
    theme: z.enum(['light', 'dark']).optional(),
    orgPrefix: Slug.optional(),
    projectPrefix: Slug.optional(),
    layers: z.array(ProjectPath).optional(),
    media: z.array(Slug).optional(),
    pages: z
      .array(
        z
          .strictObject({
            id: Slug,
            title: z.string().min(1),
            url: z
              .string()
              .refine((value) => {
                try {
                  const url = new URL(value);
                  return (
                    ['http:', 'https:'].includes(url.protocol) &&
                    ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
                  );
                } catch {
                  return false;
                }
              }, 'must be a local http or https address')
              .optional(),
            file: ProjectPath.optional(),
            widths: z.array(z.number().int().min(240).max(3840)).min(1).optional(),
            /** The source files that make the page, which its rounds keep: an app's route can't be followed. */
            sources: z.array(ProjectPath).optional(),
          })
          .refine(
            (page) => (page.url === undefined) !== (page.file === undefined),
            'needs exactly one of url or file',
          ),
      )
      .optional(),
    maps: z.array(z.enum(['tailwind', 'shadcn'])).optional(),
    /** The Tailwind major version the tailwind map targets: 4 when absent. */
    tailwindVersion: z.union([z.literal(3), z.literal(4)]).optional(),
  })
  .superRefine((settings, ctx) => {
    const ids = new Set<string>();
    for (const [index, page] of (settings.pages ?? []).entries()) {
      if (ids.has(page.id))
        ctx.addIssue({
          code: 'custom',
          path: ['pages', index, 'id'],
          message: 'is listed more than once',
        });
      ids.add(page.id);
    }
    if (settings.tailwindVersion !== undefined && !settings.maps?.includes('tailwind'))
      ctx.addIssue({
        code: 'custom',
        path: ['tailwindVersion'],
        message: 'needs the "tailwind" map, which it sets the version of',
      });
    const seen = new Set<string>();
    for (const [index, map] of (settings.maps ?? []).entries()) {
      if (seen.has(map)) {
        ctx.addIssue({
          code: 'custom',
          path: ['maps', index],
          message: 'is listed more than once',
        });
      }
      seen.add(map);
      if (map === 'tailwind' && !settings.orgPrefix && !settings.projectPrefix) {
        ctx.addIssue({
          code: 'custom',
          path: ['maps', index],
          message:
            'needs orgPrefix or projectPrefix, because Tailwind already uses the plain names',
        });
      }
    }
  });
export type SwashJson = z.infer<typeof SwashJson>;
