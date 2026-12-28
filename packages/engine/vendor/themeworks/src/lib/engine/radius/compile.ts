/**
 * Radius engine — compile.
 *
 * F2 implements the reference scale + 10 preset systems + semantic-tier
 * (t-shirt alias) emission. F4 layers in component-tier (role) tokens
 * and the nesting-triad emission for container roles. F5 routes per-step
 * emission through the corner-style dispatcher so continuous /
 * asymmetric / organic styles emit the right CSS shape (and surfaces the
 * squircle factor for continuous snapshots). F6 layers aesthetic
 * modifiers (jitter / irregularity) onto each sampled step value before
 * the corner-style dispatcher emits CSS. Cold-start preset compile output
 * is unchanged because jitter defaults to 0 (the modifier dispatch is a
 * hard no-op at `jitter <= 0`).
 *
 * Spec: .claude/docs/planning/tools/radius.md §9.2 (tokens emitted),
 * §9.2.1 (per-style ref emission), §9.2.3 (component-tier nesting triads),
 * §3.2 (universal-params jitter / irregularitySeed), §14 F6.
 */

import { applyAestheticModifiers } from "./aesthetics";
import { applyCornerStyle, maybeBuildCornerShape } from "./corner-style";
import { emitContainerInsetPx, emitContainerTriadCss } from "./influence";
import { renderStepValue } from "./shared/render-step-value";
import { sampleCurve } from "./scale/curve";
import { stepIdsForCount } from "./scale/steps";
import { aliasesBoundByPreset } from "./shared/tshirt";
import { getPreset, PRESETS } from "./presets";
import { ALL_ROLE_IDS } from "./roles/catalog";
import { resolveRole, type ResolvedRole } from "./roles/resolve";
import type {
  CompiledRadiusOutput,
  RadiusPreset,
  RadiusSnapshot,
  RadiusStepId,
  RadiusStepValue,
  RoleId,
  TshirtAlias,
} from "./types";

const PREFIX = "tw";

// Re-export the renderer for back-compat with consumers that imported it
// from compile.ts before F5 moved it to shared/. The canonical location
// is `./shared/render-step-value` going forward.
export { renderStepValue };

/**
 * Project a preset onto a RadiusSnapshot for callers who only know which
 * system they want. Helper for tests and the F1 page; the full snapshot
 * shape lands in F3 (shared Zod schema).
 */
export function snapshotFromPreset(preset: RadiusPreset): RadiusSnapshot {
  return {
    version: 1,
    systemPreset: preset.id,
    universal: preset.universal,
    cornerStyle: preset.cornerStyle,
    steps: { ...preset.steps },
  };
}

/**
 * Returns true when `--<prefix>-sem-radius-<alias>` was actually emitted
 * by the semantic-tier loop. An alias whose bound step is trimmed at
 * stepCount=5 (e.g., `sm` -> step 100) doesn't get a sem token, so its
 * dependent comp token must skip emission too.
 */
function hasSemToken(
  semTokens: Record<string, string>,
  alias: TshirtAlias,
): boolean {
  return semTokens[`--${PREFIX}-sem-radius-${alias}`] !== undefined;
}

/**
 * Emit component-tier tokens for a single role (F4 §9.2.3).
 *
 *  - alias binding -> `--<prefix>-comp-<role>-radius: var(--<prefix>-sem-radius-<alias>)`.
 *  - pinned binding -> literal `Npx`.
 *  - triad-container role additionally emits `comp-<role>-inset` (px
 *    fallback) + `comp-<role>-content-radius` (`max(0px, calc(...))`).
 *  - triad-content roles are NOT emitted here; the container's content
 *    sibling carries the formula in the same pass.
 */
function emitRoleTokens(
  resolved: ResolvedRole,
  semTokens: Record<string, string>,
  compTokens: Record<string, string>,
): void {
  const { roleId, spec, binding } = resolved;

  if (spec.kind === "triad-content") {
    // Computed from the container; skip direct emission.
    return;
  }

  const compRadiusKey = `--${PREFIX}-comp-${roleId}-radius`;

  if (binding.kind === "pinned") {
    compTokens[compRadiusKey] = `${binding.px}px`;
  } else {
    // alias or triad binding — both route through an alias for the outer
    // radius emission per resolve.ts.
    const alias = resolved.alias;
    if (!alias) return;
    // Skip if the alias has no sem token (e.g., step trimmed at count 5).
    if (!hasSemToken(semTokens, alias)) return;
    compTokens[compRadiusKey] = `var(--${PREFIX}-sem-radius-${alias})`;
  }

  if (spec.kind === "triad-container") {
    // F7: triad math + CSS emission delegated to `influence/triad.ts`.
    // Output is byte-equivalent to the pre-F7 inline math; the F10
    // InfluenceSimulator UI calls the same helpers (computeInnerPx +
    // emitContainerTriadCss) so compile output and live preview agree.
    const insetKey = `--${PREFIX}-comp-${roleId}-inset`;
    const contentKey = `--${PREFIX}-comp-${roleId}-content-radius`;
    // Numeric fallback when Spacing isn't bound (spec §15 mitigation row).
    compTokens[insetKey] = emitContainerInsetPx(spec.defaultGapPx);
    compTokens[contentKey] = emitContainerTriadCss(PREFIX, roleId);
  }
}

/**
 * Main compile entry. Returns ref + semantic + component tokens for the
 * chosen preset (with universal-param + per-role overrides applied).
 */
export function compile(snapshot: RadiusSnapshot): CompiledRadiusOutput {
  const preset =
    snapshot.systemPreset === "custom"
      ? PRESETS["uds-default"]
      : (getPreset(snapshot.systemPreset) ?? PRESETS["uds-default"]);

  const activeSteps = stepIdsForCount(snapshot.universal.stepCount);
  // Per-step user overrides (snapshot.overrides) layer over the snapshot's
  // own steps map, which in turn layers over the preset's authored steps.
  // Result: preset.steps ∪ snapshot.steps ∪ snapshot.overrides — last write
  // wins. (Spec §4.2 — per-step overrides survive preset switches.)
  const authoredFromSnapshot = {
    ...preset.steps,
    ...snapshot.steps,
    ...(snapshot.overrides ?? {}),
  } as Record<keyof typeof preset.steps, RadiusStepValue>;

  const sampled = sampleCurve({
    curveShape: snapshot.universal.curveShape,
    authored: authoredFromSnapshot,
    activeSteps,
    pillValuePx: snapshot.universal.pillValuePx,
    geometricRatio: snapshot.universal.geometricRatio,
  });

  // Reference tier: apply F6 aesthetic modifiers (jitter / irregularity)
  // to each sampled value, then dispatch through the active corner-style
  // generator. At `jitter = 0` the modifier dispatch returns the input
  // unchanged so cold-start / no-jitter snapshots stay byte-equivalent
  // to pre-F6 output.
  const refTokens: Record<string, string> = {};
  for (const stepId of activeSteps) {
    const baseValue = sampled.values[stepId];
    const modified = applyAestheticModifiers({
      value: baseValue,
      universal: snapshot.universal,
      stepId: stepId as RadiusStepId,
      cornerStyle: snapshot.cornerStyle,
    });
    const decls = applyCornerStyle({
      value: modified,
      style: snapshot.cornerStyle,
      stepId: stepId as RadiusStepId,
      universal: snapshot.universal,
    });
    refTokens[`--${PREFIX}-ref-radius-${stepId}`] = decls.borderRadius;
  }

  // Semantic tier: project preset's tshirtMap onto sampled values via
  // `var(--…)` reference. Aliases the preset does not bind are skipped.
  const semTokens: Record<string, string> = {};
  for (const alias of aliasesBoundByPreset(preset)) {
    const stepId = preset.tshirtMap[alias];
    if (!stepId) continue;
    // Only emit if the step is in the active list (step count 5 trims).
    if (!activeSteps.includes(stepId)) continue;
    semTokens[`--${PREFIX}-sem-radius-${alias}`] =
      `var(--${PREFIX}-ref-radius-${stepId})`;
  }

  // Continuous mode emits a single snapshot-level squircle-factor token
  // alongside the ref tier per spec §9.2.1.
  const cornerShape = maybeBuildCornerShape(
    snapshot.cornerStyle,
    snapshot.universal,
  );
  if (cornerShape) {
    semTokens[`--${PREFIX}-sem-corner-squircle-factor`] =
      cornerShape.factor.toString();
  }

  // Component tier: project the catalog onto sampled aliases. Snapshot
  // and preset role overrides layer in via `resolveRole`.
  const compTokens: Record<string, string> = {};
  for (const roleId of ALL_ROLE_IDS as readonly RoleId[]) {
    const resolved = resolveRole(roleId, preset, snapshot.roles);
    emitRoleTokens(resolved, semTokens, compTokens);
  }

  return {
    refTokens,
    semTokens,
    compTokens,
  };
}
