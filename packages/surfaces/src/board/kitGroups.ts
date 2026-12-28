// From ../prism src/logic/board/kitTabs.ts at e84c223, without the tabs: the kit page is one document now.
/** The part of the kit a token group belongs to; `other` takes the groups that fit none of the rest. */
export type KitPart = 'colour' | 'type' | 'shape' | 'other';

/** The token groups each part lists, by the token file's name. */
const GROUPS: Record<Exclude<KitPart, 'other'>, readonly string[]> = {
  colour: ['color', 'colour'],
  type: ['font', 'text', 'type', 'typography', 'letter'],
  shape: ['space', 'spacing', 'size', 'radius', 'line', 'border', 'shadow', 'elevation'],
};

/** The part of the kit a token group belongs to. */
export function partOf(group: string): KitPart {
  const found = Object.entries(GROUPS).find(([, names]) => names.includes(group));
  return found ? (found[0] as KitPart) : 'other';
}
