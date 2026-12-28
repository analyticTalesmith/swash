// From ../prism src/schemas/artifactPick.ts at e84c223.
import { z } from 'zod';

const Text = z.string().refine((value) => value.trim().length > 0);
const Percent = z.number().int().min(0).max(100);
const Area = z.strictObject({
  x: Percent,
  y: Percent,
  width: Percent.min(1),
  height: Percent.min(1),
});

export const artifactPick = (areaPath: string[]) =>
  z
    .strictObject({
      element: Text.optional(),
      elements: z.array(Text).optional(),
      quote: Text.optional(),
      area: Area.optional(),
    })
    .superRefine((pick, context) => {
      if (
        (pick.element === undefined) === (pick.elements === undefined) ||
        (pick.elements !== undefined &&
          (pick.elements.length < 2 || new Set(pick.elements).size !== pick.elements.length)) ||
        (pick.element === undefined && (pick.quote !== undefined || pick.area !== undefined)) ||
        (pick.quote !== undefined && pick.area !== undefined)
      )
        context.addIssue({ code: 'custom', message: 'must name one valid artifact pick' });
      if (
        pick.area &&
        (pick.area.x + pick.area.width > 100 || pick.area.y + pick.area.height > 100)
      )
        context.addIssue({ code: 'custom', path: areaPath, message: 'must fit within the part' });
    });

export const ArtifactPick = artifactPick(['area']);
