import { shippedCorpus } from '@swash/knowledge';
import { loadShippedRules, openProject, type Knowledge, type Rule } from '@swash/design';
import { defineTool, type LocalTool } from '@swash/registry';
import { z } from 'zod';
import { check } from './checks/check';
import { renderWithPlaywright } from './render/playwright';
import { renderScript } from './render/script';
import { CheckInput } from './schemas/checkInput';
import { Evidence, type Evidence as EvidenceItem } from './schemas/evidence';
import type { ScriptedPlan } from './schemas/renderPlan';
import { groupFindings, summariseCoverage } from './verify/verdict';
import { verify, type Verified } from './verify/verify';
import type { Finding, FindingGroup } from './schemas/finding';
import type { GroupedVerdict, Verdict } from './schemas/verdict';

/**
 * What a check needs besides the project: the shipped rules, the knowledge (its media's canvases) and, for
 * verify, the browser that renders a plan. Tests give their own; the front doors take the defaults.
 */
export interface CheckSources {
  shipped?: () => Promise<Rule[]>;
  knowledge?: () => Knowledge;
  render?: (root: string, plan: ScriptedPlan) => Promise<EvidenceItem[]>;
}

// From ../prism src/front/runCheck.ts at e84c223: the collaborators both tools compose.
async function compose(
  root: string,
  { shipped = loadShippedRules, knowledge = shippedCorpus }: CheckSources,
) {
  const media = knowledge()
    .filter((entry) => entry.kind === 'medium')
    .map((entry) => ({ id: entry.id, canvases: entry.canvases ?? [] }));
  return {
    files: await openProject(root),
    rules: await shipped(),
    media,
    script: await renderScript(),
    knowledge,
  };
}

/**
 * The verdict at the detail the caller asked for, with the number of findings at the top. Grouped by default (one
 * entry per rule and file, coverage counted); `detail: "all"` gives every finding and the full coverage.
 */
function detailed(input: CheckInput, verdict: Verified): Verified | GroupedVerdict {
  // What else the verdict says (the render plan, that no page was rendered) is passed on at either detail.
  const { result, findings, coverage, ...rest } = verdict;
  return input.detail === 'all'
    ? { result, total: findings.length, findings, coverage, ...rest }
    : grouped(result, groupFindings(findings), coverage, rest);
}

function grouped(
  result: Verdict['result'],
  findings: (Finding | FindingGroup)[],
  coverage: Verdict['coverage'],
  rest: Omit<Verified, 'result' | 'findings' | 'coverage'>,
): GroupedVerdict {
  // A finding the same in every theme is one finding here, so the entries' counts add up to the total.
  const total = findings.reduce((sum, f) => sum + ('count' in f ? f.count : 1), 0);
  return {
    result,
    total,
    findings,
    coverage: summariseCoverage(coverage),
    ...rest,
  };
}

/**
 * Prism's `check`: the project's files against the rules in effect. It reads the user's files, so it runs
 * locally only (ADR 0015).
 */
export function checkTool(sources: CheckSources = {}): LocalTool {
  return defineTool({
    id: 'check',
    title: 'Check design rules',
    kind: 'verifier',
    runs: 'local',
    description:
      'Checks the project\'s files (CSS, HTML, JSX and the design/ folder) against the design rules in effect: the shipped rules with the project\'s own layer in design/rules/. Returns result (findings, clean or incomplete) and total, the number of findings. By default (detail "grouped") the findings one rule made in one file come as one entry with its count and advice: each message names its tokens as <token>, and each of its places gives the line, column, the value observed, the tokens to use there and the exact fix when there is one. A finding alone in its rule and file comes whole, with its location, message and fix. Coverage counts the files read by format and skipped by reason (naming a file whose reason is its own, such as a parse error) and lists the rules run, off, and needing a render or a person. Detail "all" gives every finding on its own and every file read and skipped. When a rule needs a render, the answer carries a render plan (the pages, their widths, the rules to measure, and scriptFile, the path of the page script to inject into each page before its run expression): run verify to render it.',
    input: CheckInput,
    example: {},
    run: async (input, root) => detailed(input, await check(input, await compose(root, sources))),
  });
}

/**
 * Prism's `verify`: the check, then the render plan rendered in a browser (or evidence the caller rendered)
 * and its findings joined in.
 */
export function verifyTool(sources: CheckSources = {}): LocalTool {
  return defineTool({
    id: 'verify',
    title: 'Verify rendered pages',
    kind: 'verifier',
    runs: 'local',
    description:
      'Runs the check, then renders the pages its render plan names at each width of their medium and joins what the rendered detectors find (contrast, text size, touch targets, line length, content that does not fit, and the named defaults) into the verdict, in the same shape as check (grouped by rule and page, each place with its selector and widths; detail "all" for every finding); grouped, a finding the same in every theme comes once, with its themes in modes, and counts once in total, while detail "all" lists and counts it per theme. Renders with the project\'s own playwright or playwright-core when it has one, else with Swash\'s own playwright-core, in an installed Edge or Chrome (or Chromium), so a project needs nothing added. Only when no browser can be started does it judge the evidence you rendered from the plan yourself: that result is never clean, and notRendered says Swash did not render the page.',
    input: CheckInput.extend({
      evidence: z
        .array(Evidence)
        .optional()
        .describe(
          "Evidence you rendered from the check's render plan, used only when no browser can be started here.",
        ),
    }),
    example: {},
    run: async (input, root) =>
      detailed(
        input,
        await verify(input, {
          ...(await compose(root, sources)),
          render: (plan) => (sources.render ?? renderWithPlaywright)(root, plan),
        }),
      ),
  });
}
