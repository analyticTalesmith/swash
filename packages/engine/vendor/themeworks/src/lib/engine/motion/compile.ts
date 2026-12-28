/**
 * Motion engine — compile.
 *
 * F2 pipeline:
 *
 *   1. Emit reference duration tokens (6 fixed steps).
 *   2. Emit productive easing refs (3 always).
 *   3. Emit expressive easing refs (0–4, gated by `enabled` + nullability).
 *   4. Emit semantic motion + ease tokens as `var(--<prefix>-<ref>)` strings.
 *      The expressive semantic alias falls back to productive standard when
 *      the expressive track is off (spec §3.4.2 graceful fallback).
 *   5. Resolve the reduced-motion override delta.
 *
 * No formatter / no URL codec here — those are F3 / standalone modules.
 *
 * Spec: .claude/docs/planning/tools/motion.md §9.2.
 */

import { resolveReducedMotion } from "./reduced-motion";
import {
  DURATION_STEPS,
  formatMs,
  refDurationToken,
} from "./shared/duration-scale";
import { varRef } from "./shared/token-emit";
import { emitExpressiveRefs } from "./tracks/expressive";
import { emitProductiveRefs } from "./tracks/productive";
import type {
  CompiledMotionOutput,
  MotionSnapshot,
  RefEaseToken,
  SemanticConfig,
} from "./types";

/**
 * Compile a `MotionSnapshot` into the flat `refTokens` / `semTokens` surface
 * per architecture §9.8.
 */
export function compile(snapshot: MotionSnapshot): CompiledMotionOutput {
  const { prefix, durations, easings, semantic, reducedMotion } = snapshot;

  // 1. Reference duration tokens — six fixed steps.
  const refTokens: Record<string, string> = {};
  for (const step of DURATION_STEPS) {
    refTokens[refDurationToken(step)] = formatMs(durations[step]);
  }

  // 2 + 3. Reference easing tokens — productive (always) + expressive (gated).
  Object.assign(refTokens, emitProductiveRefs(easings.productive));
  Object.assign(refTokens, emitExpressiveRefs(easings.expressive));

  // 4. Semantic tier — `var(...)` references back into the reference tier.
  //    The expressive semantic alias falls back to productive standard when
  //    the expressive track is off (spec §3.4.2). Resolve the fallback here
  //    so consumers receive a token that exists in `refTokens`.
  const resolvedEase = resolveExpressiveFallback(
    semantic,
    easings.expressive.enabled,
  );

  const semTokens: Record<string, string> = {
    // sem-motion-*
    "sem-motion-state": varRef(prefix, semantic.motion.state),
    "sem-motion-fade": varRef(prefix, semantic.motion.fade),
    "sem-motion-expand": varRef(prefix, semantic.motion.expand),
    "sem-motion-enter": varRef(prefix, semantic.motion.enter),
    "sem-motion-exit": varRef(prefix, semantic.motion.exit),
    "sem-motion-choreographed": varRef(prefix, semantic.motion.choreographed),
    // sem-ease-*
    "sem-ease-default": varRef(prefix, resolvedEase.default),
    "sem-ease-enter": varRef(prefix, resolvedEase.enter),
    "sem-ease-leave": varRef(prefix, resolvedEase.leave),
    "sem-ease-expressive": varRef(prefix, resolvedEase.expressive),
  };

  // 5. Reduced-motion override delta.
  const reduced = resolveReducedMotion(reducedMotion, durations);

  return { refTokens, semTokens, reducedMotion: reduced };
}

/**
 * If the expressive track is off and the semantic mapping points
 * `sem-ease-expressive` at an expressive ref token, swap it for
 * `ref-ease-standard` so the emitted `var(...)` resolves to a populated
 * reference (spec §3.4.2). Other ease roles are left alone — the schema
 * validates they only reference populated tokens.
 */
function resolveExpressiveFallback(
  semantic: SemanticConfig,
  expressiveEnabled: boolean,
): SemanticConfig["ease"] {
  if (expressiveEnabled) return semantic.ease;
  const fallback: RefEaseToken = "ref-ease-standard";
  const points = isExpressiveRef(semantic.ease.expressive);
  return {
    ...semantic.ease,
    expressive: points ? fallback : semantic.ease.expressive,
  };
}

function isExpressiveRef(token: RefEaseToken): boolean {
  return token.startsWith("ref-ease-expressive-");
}
