// From ../prism src/schemas/snapshot.ts at e84c223.
import * as z from 'zod';
export const Colour = z.object({ r: z.number(), g: z.number(), b: z.number(), a: z.number() });
const Border = z.object({ width: z.number(), style: z.string(), colour: Colour });
export const SnapshotElement = z.object({
  selector: z.string(),
  tag: z.string(),
  attributes: z.record(z.string(), z.string()),
  text: z.string(),
  box: z.object({ x: z.number(), y: z.number(), width: z.number(), height: z.number() }),
  textBounds: z
    .object({ x: z.number(), y: z.number(), width: z.number(), height: z.number() })
    .nullable()
    .optional(),
  /** Each line box of the element's own text (Swash's own, for text-overlap). */
  textLines: z
    .array(z.object({ x: z.number(), y: z.number(), width: z.number(), height: z.number() }))
    .optional(),
  scroll: z.object({ width: z.number(), height: z.number() }).optional(),
  client: z.object({ width: z.number(), height: z.number() }).optional(),
  overflowX: z.string().optional(),
  overflowY: z.string().optional(),
  textOverflow: z.string().optional(),
  parent: z.number().int().nullable(),
  color: Colour,
  backgroundColor: Colour,
  backgroundImage: z.string(),
  boxShadow: z.string(),
  opacity: z.number(),
  fontSize: z.number(),
  fontWeight: z.number(),
  fontFamily: z.string(),
  appearance: z.string(),
  padding: z.object({ top: z.number(), right: z.number(), bottom: z.number(), left: z.number() }),
  border: z.object({ top: Border, right: Border, bottom: Border, left: Border }),
  /** The computed display, so a detector can tell a run of text inside a line from a block (Swash's own, for near-alignment). */
  display: z.string().optional(),
  /** The smallest of the four corner radii, in pixels (Swash's own, for pill-badge-justified). */
  borderRadius: z.number().optional(),
  /** Each corner's declared radius in pixels, clockwise from the top left (Swash's own, for corner-fit). */
  corners: z.array(z.number()).optional(),
  averageCharacterWidth: z.number(),
  wraps: z.boolean(),
  /** An SVG element's computed paint; the stroke carries its width and dashes, which tell series apart (Swash's own, for the figure rules). */
  fill: z.string().optional(),
  stroke: z.string().optional(),
  /**
   * For words drawn in an SVG: their fill, the color of the shape painted under all of them, if any, and the
   * entry of the SVG itself, whose page background counts otherwise; or why these can't be known (Swash's own,
   * for the contrast rule).
   */
  svgWords: z
    .union([
      z.object({ unknown: z.string() }),
      z.object({ fill: Colour, beneath: Colour.optional(), svg: z.number().int().nullable() }),
    ])
    .optional(),
  /** Points along a figure connector's path, in page coordinates (Swash's own, for figure-connectors-clear). */
  points: z.array(z.object({ x: z.number(), y: z.number() })).optional(),
});
export const Snapshot = z.array(SnapshotElement);
export type Colour = z.infer<typeof Colour>;
export type SnapshotElement = z.infer<typeof SnapshotElement>;
export type Snapshot = z.infer<typeof Snapshot>;
