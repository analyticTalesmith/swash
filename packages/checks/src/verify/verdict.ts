// From ../prism src/logic/verify/verdict.ts at e84c223.
import type { Coverage } from '@swash/design';
import type { Finding, FindingGroup, Place } from '../schemas/finding';
import type { CoverageSummary, Verdict } from '../schemas/verdict';

export function decideResult(findings: readonly Finding[], coverage: Coverage): Verdict['result'] {
  if (findings.length > 0) return 'findings';
  const thin =
    coverage.read.length === 0 ||
    coverage.needsRender.length > 0 ||
    coverage.needsPerson.length > 0;
  return thin ? 'incomplete' : 'clean';
}

/**
 * Findings as Claude reads them by default: a finding the light and dark renders gave alike at one place comes
 * once, marked with both themes, and the findings one rule made in one file or page come as one entry, each place
 * with its value and what to use there. A finding alone in its rule and file comes whole. Nothing is dropped: the
 * entries' counts add up to the findings given.
 */
export function groupFindings(findings: readonly Finding[]): (Finding | FindingGroup)[] {
  return groupPlaces(mergeThemes(findings));
}

/** The coverage counted: files read by format, files skipped by reason, a file named when its reason is its own. */
export function summariseCoverage(coverage: Coverage): CoverageSummary {
  const { read, skipped, ...rules } = coverage;
  const formats: Record<string, number> = {};
  for (const entry of read) formats[entry.format] = (formats[entry.format] ?? 0) + 1;
  const reasons = new Map<string, string[]>();
  for (const entry of skipped)
    reasons.set(entry.reason, [...(reasons.get(entry.reason) ?? []), entry.file]);
  return {
    read: formats,
    skipped: [...reasons].map(([reason, files]) =>
      files.length === 1 ? { reason, file: files[0] ?? '' } : { reason, count: files.length },
    ),
    ...rules,
  };
}

function mergeThemes(findings: readonly Finding[]): Finding[] {
  const merged: Finding[] = [];
  const themed = new Map<string, number>();
  for (const finding of findings) {
    if (finding.mode === undefined) {
      merged.push(finding);
      continue;
    }
    // Verify names a theme other than the first in the message; the merged finding names its themes in modes.
    const message = finding.message.replace(
      new RegExp(` \\(${escape(finding.mode)} theme\\)$`),
      '',
    );
    const key = JSON.stringify([
      finding.ruleId,
      finding.location,
      finding.observed,
      message,
      finding.fix?.replacement,
    ]);
    const index = themed.get(key);
    const existing = index === undefined ? undefined : merged[index];
    if (index === undefined || !existing) {
      themed.set(key, merged.length);
      merged.push(finding);
      continue;
    }
    const { mode: _, ...rest } = existing;
    merged[index] = {
      ...rest,
      message,
      modes: [...(existing.modes ?? [existing.mode ?? '']), finding.mode],
      ...(existing.widths || finding.widths
        ? { widths: union(existing.widths ?? [], finding.widths ?? []) }
        : {}),
    };
  }
  return merged;
}

function groupPlaces(findings: readonly Finding[]): (Finding | FindingGroup)[] {
  const groups = new Map<string, Finding[]>();
  for (const finding of findings) {
    const where = 'file' in finding.location ? finding.location.file : finding.location.page;
    const key = JSON.stringify([finding.ruleId, where, finding.mode, finding.modes]);
    groups.set(key, [...(groups.get(key) ?? []), finding]);
  }
  return [...groups.values()].map((group) => {
    const [first] = group as [Finding, ...Finding[]];
    if (group.length === 1) return first;
    const advice = new Map<string, Place[]>();
    for (const finding of group) {
      const message = adviceOf(finding);
      advice.set(message, [...(advice.get(message) ?? []), placeOf(finding)]);
    }
    return {
      ruleId: first.ruleId,
      tier: first.tier,
      layer: first.layer,
      detector: first.detector,
      ...('file' in first.location ? { file: first.location.file } : { page: first.location.page }),
      ...(first.mode === undefined ? {} : { mode: first.mode }),
      ...(first.modes ? { modes: first.modes } : {}),
      count: group.length,
      advice: [...advice].map(([message, places]) => ({ message, places })),
    };
  });
}

/** The message with each token it names written as `<token>`, so places that differ only in their tokens share it. */
function adviceOf(finding: Finding): string {
  let message = finding.message;
  for (const token of finding.tokens ?? []) message = message.replace(token, '<token>');
  return message;
}

function placeOf(finding: Finding): Place {
  return {
    ...('file' in finding.location
      ? { line: finding.location.line, column: finding.location.column }
      : { selector: finding.location.selector }),
    ...(finding.widths ? { widths: finding.widths } : {}),
    observed: finding.observed,
    ...(finding.tokens?.length ? { tokens: finding.tokens } : {}),
    ...(finding.fix ? { fix: finding.fix.replacement } : {}),
  };
}

function union(a: readonly number[], b: readonly number[]): number[] {
  return [...new Set([...a, ...b])].sort((x, y) => x - y);
}

function escape(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
