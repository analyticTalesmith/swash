/**
 * Top-level compile orchestrator.
 *
 * Takes a `ShadowSnapshot`, dispatches to the active mechanism's compiler,
 * applies per-theme slot overrides, and produces the `CompiledOutput` payload
 * via the formatter.
 *
 * All seven mechanisms are implemented as of slice 4. The
 * `UnsupportedMechanismError` class is retained for forward compatibility —
 * if future mechanisms are added to the type union but not wired here, the
 * exhaustiveness guard will surface them.
 */

import { compileBlank } from "./mechanisms/blank";
import { compileChromatic } from "./mechanisms/chromatic";
import { compileDualTone } from "./mechanisms/dual-tone";
import { compileGlass } from "./mechanisms/glass";
import { compileGlow } from "./mechanisms/glow";
import { compileHard } from "./mechanisms/hard";
import { compileSkeuomorphic } from "./mechanisms/skeuomorphic";
import { compileSoft } from "./mechanisms/soft";
import { buildOutput } from "./formatter";
import { resolveTint } from "./shared/tint-resolver";
import type {
  CompiledOutput,
  CompiledSlot,
  Mechanism,
  ShadowSnapshot,
  SlotName,
  UniversalParams,
} from "./types";
import { SLOT_NAMES } from "./types";

export class UnsupportedMechanismError extends Error {
  constructor(public readonly mechanism: Mechanism) {
    super(`Mechanism "${mechanism}" is not implemented yet.`);
    this.name = "UnsupportedMechanismError";
  }
}

/**
 * Apply per-slot overrides on top of a system-compiled slot list. An override
 * entry replaces the slot's layers entirely (system-mode is bypassed for that
 * slot); other slots pass through unchanged.
 */
function applyOverrides(
  systemSlots: CompiledSlot[],
  overrides: Partial<Record<SlotName, CompiledSlot["layers"]>>,
): CompiledSlot[] {
  return systemSlots.map((slot) => {
    const override = overrides[slot.name];
    if (!override) return slot;
    return { name: slot.name, layers: override };
  });
}

export function compile(snapshot: ShadowSnapshot): CompiledOutput {
  const { mechanism, universal, extensions, overrides, palette } = snapshot;

  if (extensions.mechanism !== mechanism) {
    throw new Error(
      `Snapshot mechanism "${mechanism}" does not match extensions.mechanism "${extensions.mechanism}".`,
    );
  }

  // Pre-resolve the universal tint against the bound palette (if any). The
  // mechanism compilers see an inline custom OKLCH color and never need to
  // know about palettes — palette-binding is a top-of-pipeline concern. The
  // snapshot itself is unchanged so URL round-trip preserves the role name.
  const resolvedUniversal: UniversalParams = {
    ...universal,
    tint:
      typeof universal.tint === "string"
        ? { kind: "custom", color: resolveTint(universal.tint, palette) }
        : universal.tint,
  };

  let systemSlots: CompiledSlot[];
  switch (mechanism) {
    case "soft":
      if (extensions.mechanism !== "soft") {
        throw new Error("Extensions narrowing failed for soft mechanism.");
      }
      systemSlots = compileSoft(resolvedUniversal, extensions.ext);
      break;
    case "hard":
      if (extensions.mechanism !== "hard") {
        throw new Error("Extensions narrowing failed for hard mechanism.");
      }
      systemSlots = compileHard(resolvedUniversal, extensions.ext);
      break;
    case "glow":
      if (extensions.mechanism !== "glow") {
        throw new Error("Extensions narrowing failed for glow mechanism.");
      }
      systemSlots = compileGlow(resolvedUniversal, extensions.ext);
      break;
    case "blank":
      if (extensions.mechanism !== "blank") {
        throw new Error("Extensions narrowing failed for blank mechanism.");
      }
      systemSlots = compileBlank(resolvedUniversal, extensions.ext);
      break;
    case "glass":
      if (extensions.mechanism !== "glass") {
        throw new Error("Extensions narrowing failed for glass mechanism.");
      }
      systemSlots = compileGlass(resolvedUniversal, extensions.ext);
      break;
    case "dual-tone":
      if (extensions.mechanism !== "dual-tone") {
        throw new Error("Extensions narrowing failed for dual-tone mechanism.");
      }
      systemSlots = compileDualTone(resolvedUniversal, extensions.ext);
      break;
    case "skeuomorphic":
      if (extensions.mechanism !== "skeuomorphic") {
        throw new Error(
          "Extensions narrowing failed for skeuomorphic mechanism.",
        );
      }
      systemSlots = compileSkeuomorphic(resolvedUniversal, extensions.ext);
      break;
    case "chromatic":
      if (extensions.mechanism !== "chromatic") {
        throw new Error("Extensions narrowing failed for chromatic mechanism.");
      }
      systemSlots = compileChromatic(resolvedUniversal, extensions.ext);
      break;
    default: {
      // Exhaustiveness guard.
      const _exhaustive: never = mechanism;
      throw new Error(`Unknown mechanism: ${String(_exhaustive)}`);
    }
  }

  // Defensive: make sure we got back exactly the canonical slot list in order.
  if (
    systemSlots.length !== SLOT_NAMES.length ||
    systemSlots.some((s, i) => s.name !== SLOT_NAMES[i])
  ) {
    throw new Error(
      `Mechanism compiler returned slots in unexpected shape (got ${systemSlots
        .map((s) => s.name)
        .join(",")})`,
    );
  }

  const themeOverrides =
    universal.theme === "light" ? overrides.light : overrides.dark;
  const finalSlots = applyOverrides(systemSlots, themeOverrides);

  return buildOutput(finalSlots, snapshot);
}
