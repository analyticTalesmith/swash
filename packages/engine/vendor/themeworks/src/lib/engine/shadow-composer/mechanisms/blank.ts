/**
 * Blank mechanism compiler.
 *
 * A blank-slate authoring mode. Returns six slots with empty layer arrays —
 * every slot formats to `box-shadow: none`. Universal params and the (empty)
 * extensions are accepted for API symmetry but have no effect. Per spec §5.2,
 * inset-highlight is locked off under Blank (Blank IS the absence of system-
 * generated shadow); the mechanism doesn't take an inset-highlight extension.
 *
 * Authors reach for Blank when they want to build an elevation system from
 * scratch — every slot is hand-authored via per-slot overrides in the right
 * rail. No mechanism logic is fighting their edits.
 */

import type { BlankExtensions, CompiledSlot, UniversalParams } from "../types";
import { SLOT_NAMES } from "../types";

export function compileBlank(
  _universal: UniversalParams,
  _ext: BlankExtensions,
): CompiledSlot[] {
  return SLOT_NAMES.map((name) => ({ name, layers: [] }));
}
