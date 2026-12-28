// From ../prism src/logic/render/detectors/targetSize.ts at e84c223.
import type { Snapshot, SnapshotElement } from '../../schemas/snapshot';
import { add, disabled, empty, type Detection } from './shared';
const ROLES = new Set([
  'button',
  'link',
  'checkbox',
  'radio',
  'switch',
  'menuitem',
  'option',
  'tab',
  'slider',
  'spinbutton',
  'combobox',
  'textbox',
]);
function target(e: SnapshotElement): boolean {
  return (
    !disabled(e) &&
    ((e.tag === 'a' && 'href' in e.attributes) ||
      ['button', 'select', 'textarea', 'summary'].includes(e.tag) ||
      (e.tag === 'input' && e.attributes.type !== 'hidden') ||
      ROLES.has(e.attributes.role ?? '') ||
      ('tabindex' in e.attributes && Number(e.attributes.tabindex) >= 0))
  );
}
export function targetSize(snapshot: Snapshot, params: { minimumPx: number }): Detection {
  const out = empty();
  const targets = snapshot.filter(target);
  const small = (e: SnapshotElement) =>
    e.box.width < params.minimumPx || e.box.height < params.minimumPx;
  for (const e of targets) {
    const parent = e.parent === null ? undefined : snapshot[e.parent];
    if (!small(e) || (e.tag === 'a' && !!parent?.text)) continue;
    const x = e.box.x + e.box.width / 2,
      y = e.box.y + e.box.height / 2,
      radius = params.minimumPx / 2;
    const crowded = targets.some((other) => {
      if (other === e) return false;
      const b = other.box;
      const dx = Math.max(b.x - x, 0, x - (b.x + b.width)),
        dy = Math.max(b.y - y, 0, y - (b.y + b.height));
      if (Math.hypot(dx, dy) <= radius) return true;
      return (
        small(other) &&
        Math.hypot(x - (b.x + b.width / 2), y - (b.y + b.height / 2)) <= params.minimumPx
      );
    });
    const size = `${Math.round(e.box.width)} x ${Math.round(e.box.height)}`;
    if (crowded)
      add(
        out,
        'touch-target-minimum',
        'computed-target-size',
        e,
        size,
        `Target is ${size}, below the minimum of ${params.minimumPx}px without enough clear space.`,
        `Make the target at least ${params.minimumPx} x ${params.minimumPx}px, or give it that much clear space.`,
      );
  }
  return out;
}
