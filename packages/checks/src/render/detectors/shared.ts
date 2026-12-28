// From ../prism src/logic/render/detectors/shared.ts at e84c223.
import type { RenderFinding, UnverifiedElement } from '../../schemas/evidence';
import type { Snapshot, SnapshotElement } from '../../schemas/snapshot';
export interface Detection {
  findings: RenderFinding[];
  unverified: UnverifiedElement[];
}
export function empty(): Detection {
  return { findings: [], unverified: [] };
}
export function ancestors(snapshot: Snapshot, element: SnapshotElement): SnapshotElement[] {
  const result = [element];
  let parent = element.parent;
  while (parent !== null) {
    const next = snapshot[parent];
    if (!next) break;
    result.push(next);
    parent = next.parent;
  }
  return result;
}
export function disabled(element: SnapshotElement): boolean {
  return 'disabled' in element.attributes || element.attributes['aria-disabled'] === 'true';
}
export function add(
  result: Detection,
  ruleId: string,
  detector: string,
  element: SnapshotElement,
  observed: string,
  message: string,
  fix: string,
): void {
  result.findings.push({ ruleId, detector, selector: element.selector, observed, message, fix });
}
