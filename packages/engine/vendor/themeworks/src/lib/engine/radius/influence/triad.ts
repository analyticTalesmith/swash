/**
 * Radius engine — nesting triad math + CSS emission.
 *
 * The triad expresses the UDS §9.4 influence model on a single container:
 * given an outer radius and an inset (gap), the inner (content) radius is
 *
 *   inner = max(0, outer - inset)
 *
 * Two consumers shape the public API:
 *
 *  1. The compiler (compile.ts) emits the relationship as a CSS literal so
 *     the browser resolves it at runtime from the actual `--comp-X-radius`
 *     and `--comp-X-inset` token values. That literal is byte-equivalent
 *     to what compile.ts produced pre-F7 — see emitContainerTriadCss.
 *
 *  2. The InfluenceSimulator UI primitive (F10) needs the numeric resolver
 *     for live preview. The walker (walker.ts) uses the same resolver to
 *     descend multiple nesting levels for the "card inside dialog inside
 *     modal" use case.
 *
 * Spec: .claude/docs/planning/tools/radius.md §5 (influence simulator),
 * §9.2.3 (component-tier nesting triad emission), §14 F7.
 * UDS reference: universal-design-system/03-09-00-border-radius-01-influence-model.md
 *
 * Invariants:
 *  - Pure (no side effects). Deterministic.
 *  - emitContainerTriadCss output matches compile.ts pre-F7 byte-for-byte.
 *  - computeInnerPx clamps at 0 (never returns negative — the inset
 *    exceeding the outer collapses to squared corners per UDS §9.4).
 */

import type { RoleId } from "../types";

/**
 * Compute the inner (content) radius in px from outer + inset.
 *
 * Returns 0 when inset >= outer (boundary or free zone collapses to
 * squared corners at the math layer). Throws TypeError on non-finite
 * inputs — the upstream unit policy rejects rem/em/% strings at the
 * schema layer (per `scale/unit-policy.ts`), so anything reaching here
 * should already be a finite px scalar.
 */
export function computeInnerPx(outerPx: number, insetPx: number): number {
  if (!Number.isFinite(outerPx)) {
    throw new TypeError(
      `computeInnerPx: outerPx must be finite (got ${String(outerPx)})`,
    );
  }
  if (!Number.isFinite(insetPx)) {
    throw new TypeError(
      `computeInnerPx: insetPx must be finite (got ${String(insetPx)})`,
    );
  }
  return Math.max(0, outerPx - insetPx);
}

/**
 * Token-name builders for a container role's triad chain.
 *
 * Centralized here so compile.ts and the F10 simulator both reference the
 * same shape — if the prefix or naming convention changes (spec §9.2.4
 * Tailwind v4 namespace), there's one place to update.
 */
export interface ContainerTriadTokenNames {
  /** Outer radius — `--<prefix>-comp-<role>-radius`. */
  radiusVar: string;
  /** Inset — `--<prefix>-comp-<role>-inset`. */
  insetVar: string;
  /** Inner (content) radius — `--<prefix>-comp-<role>-content-radius`. */
  contentRadiusVar: string;
}

export function containerTriadTokenNames(
  prefix: string,
  roleId: RoleId,
): ContainerTriadTokenNames {
  return {
    radiusVar: `--${prefix}-comp-${roleId}-radius`,
    insetVar: `--${prefix}-comp-${roleId}-inset`,
    contentRadiusVar: `--${prefix}-comp-${roleId}-content-radius`,
  };
}

/**
 * Emit the CSS literal for a container's content radius.
 *
 * Shape (byte-equivalent to compile.ts pre-F7):
 *   `max(0px, calc(var(--<prefix>-comp-<role>-radius) - var(--<prefix>-comp-<role>-inset)))`
 *
 * The browser resolves at runtime so the inset and outer can change via
 * CSS variable updates (e.g., a Spacing-tool-bound `--sem-spacing-card-inset`
 * cascading through the inset var) without recompiling.
 */
export function emitContainerTriadCss(prefix: string, roleId: RoleId): string {
  const { radiusVar, insetVar } = containerTriadTokenNames(prefix, roleId);
  return `max(0px, calc(var(${radiusVar}) - var(${insetVar})))`;
}

/**
 * Emit the px fallback for a container's inset.
 *
 * The Spacing tool's actual value wins at consumer-side CSS resolution
 * time (per architecture §9.5); this fallback ensures the triad always
 * emits a valid token even when Spacing isn't bound (spec §15 risk row).
 */
export function emitContainerInsetPx(defaultGapPx: number | undefined): string {
  return `${defaultGapPx ?? 0}px`;
}
