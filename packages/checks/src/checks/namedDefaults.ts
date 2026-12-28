import { NAMED_DEFAULTS, type Coverage, type DefaultReason, type Rule } from '@swash/design';

const NO_SOURCE =
  '; the reason in design/reasons.md names no source: say whether it comes from the brand, the aesthetic, the sector or the brief';

/**
 * The named defaults among `rules` that a recorded reason answers. A reason counts only when it names where it
 * comes from (ADR 0016); such a default does not run, and the verdict names the reason instead.
 */
export function acceptedDefaults(
  rules: readonly Rule[],
  reasons: readonly DefaultReason[],
): Coverage['defaultsAccepted'] {
  return rules.flatMap((rule) => {
    if (rule.record.family !== NAMED_DEFAULTS) return [];
    const found = reasons.find((item) => item.rule === rule.record.id && item.source);
    return found?.source
      ? [{ ruleId: rule.record.id, source: found.source, reason: found.reason }]
      : [];
  });
}

/** A finding for a named default whose recorded reason names no source asks where the reason comes from. */
export function askForSource<T extends { ruleId: string; message: string }>(
  finding: T,
  reasons: readonly DefaultReason[],
): T {
  return reasons.some((item) => item.rule === finding.ruleId && !item.source)
    ? { ...finding, message: finding.message + NO_SOURCE }
    : finding;
}
