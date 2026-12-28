/**
 * Motion engine — types.
 *
 * F2 — full snapshot shape: durations (6 fixed steps), easings (productive 3
 * + expressive 4), semantic mapping, reduced-motion policy. Compiled output
 * is the flat `refTokens` / `semTokens` surface per architecture §9.8.
 *
 * Spec: .claude/docs/planning/tools/motion.md §1.1, §3, §5, §9.
 */

// ─── Duration / easing identifiers (spec §3.1, §3.2) ────────────────────────

/** Canonical 6-step duration scale ids. */
export type DurationStepId =
  "instant" | "quick" | "moderate" | "slow" | "deliberate" | "patient";

/** Productive easing curve ids (always present). */
export type ProductiveEasingId = "standard" | "entrance" | "exit";

/** Expressive easing curve ids (toggleable; overshoot is optional). */
export type ExpressiveEasingId = "standard" | "entrance" | "exit" | "overshoot";

/** Named system presets (spec §4). */
export type MotionPreset =
  | "material-3"
  | "apple-hig"
  | "fluent-2"
  | "carbon"
  | "minimal-motion"
  | "custom";

/** Reduced-motion policy (spec §5.1). */
export type ReducedMotionPolicy = "zero" | "minimal" | "preserve-easings";

// ─── Reference token name unions (spec §3.4, §9.2) ──────────────────────────

/** Bare reference duration token names (no leading `--`, no project prefix). */
export type RefDurationToken =
  | "ref-duration-instant"
  | "ref-duration-quick"
  | "ref-duration-moderate"
  | "ref-duration-slow"
  | "ref-duration-deliberate"
  | "ref-duration-patient";

/** Bare reference easing token names. The expressive ones are only valid
 * when the expressive track is enabled. */
export type RefEaseToken =
  | "ref-ease-standard"
  | "ref-ease-entrance"
  | "ref-ease-exit"
  | "ref-ease-expressive-standard"
  | "ref-ease-expressive-entrance"
  | "ref-ease-expressive-exit"
  | "ref-ease-expressive-overshoot";

// ─── Bezier (spec §3.2.2, §3.3) ─────────────────────────────────────────────

/**
 * Cubic-bezier curve handles. `x ∈ [0, 1]` (hard clamp; CSS contract); `y` is
 * unconstrained at the type level — overshoot (`y > 1`) and undershoot
 * (`y < 0`) are permitted to enable spring-like motion (`expressive-overshoot`
 * curve, spec §3.2.2). The Zod schema enforces the API-side soft limits.
 */
export interface BezierCurve {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

// ─── Snapshot subtrees (spec §9.1) ──────────────────────────────────────────

/** Six-step duration map; values in ms. `instant` is enforced at 0. */
export type DurationMap = Record<DurationStepId, number>;

/** Productive easing track — three curves always present. */
export interface ProductiveTrack {
  standard: BezierCurve;
  entrance: BezierCurve;
  exit: BezierCurve;
}

/**
 * Expressive easing track — toggleable. When `enabled = false`, all four
 * curve values become null. When enabled, `standard / entrance / exit` are
 * required; `overshoot` is optional (null = curve off).
 */
export interface ExpressiveTrack {
  enabled: boolean;
  standard: BezierCurve | null;
  entrance: BezierCurve | null;
  exit: BezierCurve | null;
  overshoot: BezierCurve | null;
}

export interface EasingsConfig {
  productive: ProductiveTrack;
  expressive: ExpressiveTrack;
}

/** Semantic motion mapping (durations). */
export interface SemanticMotionMap {
  state: RefDurationToken;
  fade: RefDurationToken;
  expand: RefDurationToken;
  enter: RefDurationToken;
  exit: RefDurationToken;
  choreographed: RefDurationToken;
}

/** Semantic easing mapping (curves). */
export interface SemanticEaseMap {
  default: RefEaseToken;
  enter: RefEaseToken;
  leave: RefEaseToken;
  expressive: RefEaseToken;
}

export interface SemanticConfig {
  motion: SemanticMotionMap;
  ease: SemanticEaseMap;
}

/**
 * Reduced-motion policy + tunable override. `durationOverride` is honored
 * only when `policy = "minimal"`. Default override is 10 (ms).
 */
export interface ReducedMotionConfig {
  policy: ReducedMotionPolicy;
  /** Only meaningful when `policy = "minimal"`. Default: 10. */
  durationOverride: number;
}

// ─── Snapshot (spec §9.1) ───────────────────────────────────────────────────

/**
 * Serializable input contract — the snapshot that survives URL round-trip and
 * is consumed by `compile`. `preset` is metadata only; the snapshot's
 * payload (durations / easings / semantic / reducedMotion) is the truth.
 */
export interface MotionSnapshot {
  version: 1;
  preset: MotionPreset;
  /** CSS variable prefix; default "tw". */
  prefix: string;
  durations: DurationMap;
  easings: EasingsConfig;
  semantic: SemanticConfig;
  reducedMotion: ReducedMotionConfig;
}

// ─── Compiled output (spec §9.2; architecture §9.8) ─────────────────────────

/** Reduced-motion override block — emitted only when overrides are non-empty. */
export interface ReducedMotionOverride {
  policy: ReducedMotionPolicy;
  /** Bare reference token name → CSS value override (e.g. "10ms" or "0ms"). */
  overrides: Record<string, string>;
}

/**
 * Compiled output. `refTokens` carry literal CSS values; `semTokens` carry
 * `var(...)` references back into the reference tier. Both are flat
 * top-level `Record<string, string>` maps per architecture §9.8.
 *
 * Token keys are bare (no leading `--`, no project prefix); consumers prepend
 * the prefix when emitting CSS. `reducedMotion` carries the per-policy
 * override delta — empty when there is nothing to swap.
 */
export interface CompiledMotionOutput {
  refTokens: Record<string, string>;
  semTokens: Record<string, string>;
  reducedMotion: ReducedMotionOverride;
}
