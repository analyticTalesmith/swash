/**
 * Shadow Composer — shared types.
 *
 * The Shadow tool compiles a ShadowSnapshot (mechanism + universal params +
 * extensions + per-slot overrides) into a CompiledOutput (six elevation slots
 * each holding 0..N CSS box-shadow layers, plus reference and semantic token
 * maps for the chosen output format).
 *
 * Slice 1 implements Soft mechanism end-to-end. Types for the other six
 * mechanisms are declared so the snapshot/compile pipeline can be wired up
 * forward-compatibly; their compiler modules land in subsequent slices.
 *
 * See `.claude/docs/planning/tools/shadow.md` for the spec.
 */

import type { OklchColor } from "../colorScience";
import type { Palette } from "../../schemas/palette";

// ─── Mechanism identity ─────────────────────────────────────────────────────

export type Mechanism =
  | "soft"
  | "hard"
  | "glow"
  | "blank"
  | "glass"
  | "dual-tone"
  | "skeuomorphic"
  | "chromatic";

export const MECHANISMS: readonly Mechanism[] = [
  "blank",
  "soft",
  "hard",
  "glow",
  "chromatic",
  "glass",
  "dual-tone",
  "skeuomorphic",
] as const;

// ─── Universal parameters ───────────────────────────────────────────────────

/**
 * A semantic tint role — a slot reference string resolved by `tint-resolver`.
 *
 * Resolution order when a palette is bound to the snapshot:
 *   1. `palette.slots.find(id === role)` → that slot's OKLCH color
 *   2. Tonal fallback ("neutral" / "warm" / "cool") → built-in tonal defaults
 *   3. Legacy fallback ("primary" / "accent") → offline brand defaults
 *
 * The type is a free string (not a fixed enum) because the valid vocabulary
 * depends on which palette is bound. Tooling typically constrains the choice
 * via UI dropdown populated from `palette.slots`.
 */
export type TintRole = string;

export type Tint = TintRole | { kind: "custom"; color: OklchColor };

/** Tonal roles that are valid even with no palette bound (palette-independent). */
export const TONAL_ROLES = ["neutral", "warm", "cool"] as const;
export type TonalRole = (typeof TONAL_ROLES)[number];

export type Theme = "light" | "dark";

export interface UniversalParams {
  /** Global light angle in degrees, 0–360 (135° default = top-left light). */
  lightAngle: number;
  /** Overall opacity / contrast multiplier, 0–1 (default 0.5). */
  intensity: number;
  /** Surface color the shadow is cast against (OKLCH). */
  surfaceColor: OklchColor;
  /** Chromatic shift on shadow color. */
  tint: Tint;
  /**
   * Multiplier on per-slot offset/blur ratios across all six elevation slots.
   * 0.5–2.0; default 1.0. Shifts the system shallower or deeper without
   * changing intensity.
   */
  depthScale: number;
  /** Active preview theme. Per-theme overrides are stored separately. */
  theme: Theme;
}

// ─── Per-mechanism extensions ───────────────────────────────────────────────

export interface SoftExtensions {
  /** M3 ambient+direct stack on/off. Default true. */
  layered: boolean;
  /**
   * 0–1; default 0. At 0, behavior is layered-or-single per `layered`. At >0,
   * an additional far-offset huge-blur layer is added on top of whatever
   * `layered` produced. See spec §3.3.1.
   */
  longShadowStrength: number;
  /**
   * 0..3; default 0. Number of additional ambient layers stacked beneath the
   * direct + ambient pair (only applies when `layered=true`). Each extra
   * layer is bigger / softer / fainter than the last, producing the
   * editorial "hyperrealism" multi-bounce occlusion stack. The Hyperrealism
   * preset sets this to 3.
   */
  extraAmbient: number;
}

export interface HardExtensions {
  offsetPx: number;
  /** "locked" = follows light angle; "detached" = use detachedAngle instead. */
  direction: "locked" | "detached";
  /** Used when direction === "detached". */
  detachedAngle?: number;
  /**
   * "Ink" color. Canonical Hard is pure black `oklch(0 0 0)` (spec §4.1.2);
   * exposed as a knob so chromatic-hard variants (red ink, blue ink, …) can
   * be authored without per-slot overrides.
   */
  inkColor: OklchColor;
}

export interface GlowExtensions {
  glowColor: OklchColor;
  /** 0.5–2.0; default 1.0. Multiplies the glow's blur radius. */
  spreadMult: number;
}

export interface BlankExtensions {
  // intentionally empty — Blank is a blank-slate authoring mode. Every slot
  // compiles to zero layers; users opt-in to shadow content via per-slot
  // overrides in the right rail.
  readonly _empty?: never;
}

export type InsetHighlightStrength = "off" | "subtle" | "standard" | "heavy";

export interface GlassExtensions {
  insetHighlight: Exclude<InsetHighlightStrength, "off">;
  /** Metadata-only in v1; consumed by the future Backdrop tool. */
  backdropHint: string;
  /**
   * 0..1; default 0. Apple Liquid Glass-style specular highlight — a small
   * radial bright spot at the light angle's surface position (top-left under
   * default 135° light). Reads as a "catch-light" / spectral reflection on
   * the edge of the glass.
   */
  specularStrength: number;
}

export interface DualToneExtensions {
  insetHighlight: InsetHighlightStrength;
  /** -1..+1, signed; 0 = symmetric. See spec §3.3.2. */
  pairAsymmetry: number;
  /**
   * Light-side shadow color. Canonical neumorphic default per spec §4.1.1 is
   * `oklch(95% 0 0)`; expose as a knob so warm/cool dual-tone variants can be
   * authored.
   */
  lightColor: OklchColor;
  /** Dark-side shadow color. Canonical default: `oklch(15% 0 0)`. */
  darkColor: OklchColor;
}

export interface SkeuomorphicExtensions {
  /** 0–1; default 0.4. Drives bevel layer offset/blur scale. */
  bevelDepth: number;
  /** 1, 2, or 3 lights. See spec §3.5 for geometry. */
  lightCount: 1 | 2 | 3;
  /** 0–1; default 0.6. Scales bevel-light layer opacity uniformly. */
  edgeHighlight: number;
  /** "embossed" = raised; "inset" = pressed. */
  reliefMode: "embossed" | "inset";
  insetHighlight: InsetHighlightStrength;
}

/**
 * Chromatic — multi-layer hue-shifted shadow. Covers the chromatic-aberration
 * / iridescent / risograph aesthetic family. Each layer is a separate hue,
 * positioned with an optional rotational splay around the surface for the
 * "misregistration" look.
 */
export interface ChromaticExtensions {
  /** Number of color layers, 2–5. Default 3. */
  layerCount: 2 | 3 | 4 | 5;
  /**
   * Total angular span from the first layer's hue to the last layer's hue,
   * in degrees, signed. -360..+360. Each per-layer step is `hueRange /
   * (layerCount - 1)` — so for `hueRange = 120` with `layerCount = 3`, hues
   * are baseHue, baseHue+60, baseHue+120 (spanning the full 120° range).
   *
   * Sign controls direction: positive = clockwise on the OKLCH wheel,
   * negative = counter-clockwise (useful for "red→purple→blue" vs the
   * default "red→orange→yellow").
   */
  hueRange: number;
  /** Hue (deg) of the first layer; subsequent layers rotate from here. */
  baseHue: number;
  /** OKLCH chroma per layer, 0–0.4. Default 0.2. */
  chroma: number;
  /**
   * 0–1; default 0.5. Multiplier on per-slot blur radius. 0 = razor-sharp
   * (Risograph), 1 = full glow (Holographic).
   */
  softness: number;
  /**
   * 0–1; default 0. How spread out per-layer offsets are around the surface.
   * 0 = all layers go in light-angle direction (chromatic blur trail).
   * 1 = layers rotate 360°/N apart (Risograph misregistration).
   */
  splay: number;
  insetHighlight: InsetHighlightStrength;
  /**
   * Per-layer OKLCH colors. Length must equal `layerCount` (the compiler
   * defends against drift by tail-generating from the recipe knobs if short).
   * Seeded from (baseHue, hueRange, chroma) by the UI; users can tweak
   * individual swatches via the OKLCH picker afterward. Touching any recipe
   * knob regenerates the full array, wiping per-swatch tweaks.
   */
  colors: OklchColor[];
}

export type MechanismExtensions =
  | { mechanism: "soft"; ext: SoftExtensions }
  | { mechanism: "hard"; ext: HardExtensions }
  | { mechanism: "glow"; ext: GlowExtensions }
  | { mechanism: "blank"; ext: BlankExtensions }
  | { mechanism: "glass"; ext: GlassExtensions }
  | { mechanism: "dual-tone"; ext: DualToneExtensions }
  | { mechanism: "skeuomorphic"; ext: SkeuomorphicExtensions }
  | { mechanism: "chromatic"; ext: ChromaticExtensions };

// ─── Elevation slots ────────────────────────────────────────────────────────

export type SlotName =
  "inset-1" | "inset-2" | "raised-1" | "raised-2" | "float-1" | "float-2";

export const SLOT_NAMES: readonly SlotName[] = [
  "inset-1",
  "inset-2",
  "raised-1",
  "raised-2",
  "float-1",
  "float-2",
] as const;

// ─── Compiled layer / slot ──────────────────────────────────────────────────

export type LayerType = "outer" | "inset";

/**
 * A single CSS box-shadow layer. Maps directly to `<offsetX> <offsetY> <blur>
 * <spread> <color>` (with `inset` keyword when type === "inset"). The color
 * carries its own alpha after `opacity` multiplication.
 */
export interface CompiledLayer {
  type: LayerType;
  x: number; // px
  y: number; // px
  blur: number; // px
  spread: number; // px
  color: OklchColor;
  /** 0–1. Multiplied into the color's alpha at format time. */
  opacity: number;
}

export interface CompiledSlot {
  name: SlotName;
  layers: CompiledLayer[];
}

// ─── Per-slot override map ──────────────────────────────────────────────────

/**
 * If a slot has an entry here, the system-mode compiler is bypassed for that
 * slot; the override layers ARE the slot's value. See spec §6.3.
 *
 * Per-theme overrides are keyed by theme — an override on `raised-2` in light
 * theme does not leak into dark theme.
 */
export type OverrideMap = Partial<Record<SlotName, CompiledLayer[]>>;

export interface ThemedOverrides {
  light: OverrideMap;
  dark: OverrideMap;
}

// ─── Snapshot — the canonical compile input ─────────────────────────────────

export interface ShadowSnapshot {
  mechanism: Mechanism;
  /** Preset name if a preset was selected and untouched, else "custom". */
  preset: string;
  universal: UniversalParams;
  extensions: MechanismExtensions;
  overrides: ThemedOverrides;
  /**
   * Optional palette bound to this snapshot. When present, tint role strings
   * (e.g., `tint: "primary"`) resolve against `palette.slots[id === "primary"]`
   * before falling back to offline defaults. The palette is inline rather
   * than referenced by URL so API consumers can build self-contained
   * requests (no out-of-band fetch at compile time).
   */
  palette?: Palette;
}

// ─── Output format selectors ────────────────────────────────────────────────

export type OutputFormat =
  | "tailwind-v4"
  | "css-variables"
  | "json"
  | "themeworks-handoff"
  | "drop-shadow";

// ─── Compiled output ────────────────────────────────────────────────────────

/**
 * The end-to-end output of `compile()`. Reference and semantic token maps are
 * keyed by token name (no `--` prefix); the formatter adds the prefix and the
 * appropriate CSS variable wrapping per output format.
 *
 * Reference tier is mechanism-conditional (only the active family is emitted).
 * Semantic tier always has all six slots, with values pointing to whatever
 * reference family is currently active. See spec §8.2.
 */
export interface CompiledOutput {
  /** The slots, ordered as in `SLOT_NAMES`, ready to render as CSS shadows. */
  slots: CompiledSlot[];
  /** Active mechanism's reference tokens — name → CSS shadow string. */
  refTokens: Record<string, string>;
  /** Stable semantic tokens — name → `var(--ref-...)` reference. */
  semTokens: Record<string, string>;
  /** Snapshot used to compile (round-trip fidelity / debugging). */
  snapshot: ShadowSnapshot;
}
