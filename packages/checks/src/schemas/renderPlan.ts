// From ../prism src/schemas/renderPlan.ts at e84c223.
import type { VideoPlan } from '@swash/design';
import * as z from 'zod';

export const RenderPlan = z.object({
  version: z.number().int(),
  /**
   * The page script (the detectors with culori, configured for this plan) as a file, for a caller that renders the
   * plan itself; inline it was about 105 KB, more than a tool result holds.
   */
  scriptFile: z.string(),
  /** The rules the render measures. */
  rules: z.array(z.string()),
  themes: z.array(z.string()).optional(),
  pages: z.array(
    z.object({
      page: z.string(),
      url: z.string().optional(),
      widths: z.array(z.number().int()),
      /** Each width with the height it is rendered at (a canvas's own, or the default for a page). */
      canvases: z.array(z.object({ width: z.number().int(), height: z.number().int() })),
      planId: z.string(),
      run: z.string().optional(),
      /** One run for each theme, and for each frame of a video, in place of `run`. */
      runs: z.array(z.object({ theme: z.string().optional(), run: z.string() })).optional(),
    }),
  ),
});
export type RenderPlan = z.infer<typeof RenderPlan>;

/** A plan with its page script in hand and the plans of the films among its pages, as verify renders it. */
export type ScriptedPlan = RenderPlan & {
  script: string;
  films?: Record<string, { plan: VideoPlan; params: Record<string, unknown> }>;
};
