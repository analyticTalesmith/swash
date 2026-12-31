// From ../prism src/logic/verify/verify.ts at e84c223.
import { compareText } from '@swash/design';
import { DesignError } from '@swash/design';
import { Evidence } from '../schemas/evidence';
import type { CheckInput } from '../schemas/checkInput';
import type { Evidence as EvidenceItem } from '../schemas/evidence';
import type { ScriptedPlan } from '../schemas/renderPlan';
import type { Verdict } from '../schemas/verdict';
import { checkWithRules, compareFindings, type CheckCollaborators } from '../checks/check';
import { askForSource } from '../checks/namedDefaults';
import { RENDER_CAP } from '../render/cap';
import { NoBrowserError } from '../render/playwright';
import { decideResult } from './verdict';

type Input = CheckInput & { evidence?: EvidenceItem[] };
type Collaborators = CheckCollaborators & {
  render?: (plan: ScriptedPlan) => Promise<EvidenceItem[]>;
};

/** A verdict that also says when Swash rendered nothing, so "no findings" is never read as a page that passed. */
export type Verified = Verdict & { notRendered?: string };

const SLIDER_RULES = ['slider-does-something', 'slider-level-holds'];

const NOT_RENDERED =
  'No page was rendered, so the rules in needsRender were not judged: there is no HTML file among the files checked and no address was given. For an HTML page, include its file in `paths`. For a page a framework serves, start its dev server and pass the address of the page in `pages`, such as http://localhost:5173/pricing.';

const NOT_RENDERED_BY_SWASH =
  'Swash did not render the page: this verdict rests on the evidence you gave, which is never enough for clean. To have Swash render it, install Microsoft Edge or Google Chrome and run verify again; the project needs nothing added.';

/**
 * The evidence to judge: Swash's own render whenever it can make one, whatever the caller gave. The caller's
 * stands in only when there is nothing to render with, and is then marked as from elsewhere.
 */
async function gatherEvidence(
  scripted: ScriptedPlan | undefined,
  given: EvidenceItem[] | undefined,
  render: Collaborators['render'],
): Promise<{ supplied: EvidenceItem[] | undefined; fromElsewhere: boolean }> {
  if (scripted && render) {
    try {
      return { supplied: await render(scripted), fromElsewhere: false };
    } catch (error) {
      if (!(error instanceof NoBrowserError) || !given?.length) throw error;
    }
  }
  return { supplied: given, fromElsewhere: true };
}

export async function verify(input: Input, collaborators: Collaborators): Promise<Verified> {
  const {
    verdict,
    rules,
    reasons,
    plan: scripted,
    hasSliders,
    hasFilms,
  } = await checkWithRules(input, collaborators);
  const plan = verdict.renderPlan;
  const { supplied, fromElsewhere } = await gatherEvidence(
    scripted,
    input.evidence,
    collaborators.render,
  );
  if (!plan && !supplied?.length && verdict.coverage.needsRender.length > 0)
    return { ...verdict, notRendered: NOT_RENDERED };
  if (supplied === undefined) return verdict;
  const evidence = supplied
    .map((item) => {
      const parsed = Evidence.safeParse(item);
      if (!parsed.success) {
        const field = parsed.error.issues[0]?.path.join('.') || '(top level)';
        throw new DesignError(`Evidence has a bad field "${field}"; render again.`);
      }
      const value = parsed.data;
      const page = plan?.pages.find((entry) => entry.page === value.page);
      if (!page)
        throw new DesignError(
          `${value.page} is not in the render plan; run check again and render again.`,
        );
      if (value.planId !== page.planId || value.version !== plan?.version)
        throw new DesignError(
          `${value.page} changed since its render plan, or the plan is from another version; run check again and render again.`,
        );
      if (
        plan.themes ? !value.theme || !plan.themes.includes(value.theme) : value.theme !== undefined
      )
        throw new DesignError('Evidence has a bad field "theme"; render again.');
      if (!page.widths.includes(value.width))
        throw new DesignError(
          `${value.width} is not a planned width for ${value.page}; run check again and render again.`,
        );
      return value;
    })
    .sort((a, b) => compareText(a.page, b.page) || a.width - b.width);
  if (!plan || evidence.length === 0) return verdict;
  const coverage = verdict.coverage;
  // A canvas is covered by evidence at its width, and at its height when the evidence says one (a width can
  // have several canvases, as a social image has).
  const seen = (
    e: (typeof evidence)[number],
    page: string,
    canvas: { width: number; height: number },
  ) =>
    e.page === page &&
    e.width === canvas.width &&
    (e.height === undefined || e.height === canvas.height);
  coverage.rendered = plan.pages.map((page) => {
    const widths = page.widths.filter((width) =>
      page.canvases
        .filter((canvas) => canvas.width === width)
        .every((canvas) =>
          (plan.themes ?? [undefined]).every((theme) =>
            evidence.some((e) => seen(e, page.page, canvas) && e.theme === theme),
          ),
        ),
    );
    return {
      page: page.page,
      widths,
      missing: page.widths.filter((width) => !widths.includes(width)),
    };
  });
  const rendering = coverage.needsRender;
  coverage.needsRender = rendering.filter(
    (id) =>
      !plan.pages.every((page) =>
        page.canvases.every((canvas) =>
          (plan.themes ?? [undefined]).every((theme) =>
            evidence.some(
              (e) => seen(e, page.page, canvas) && e.theme === theme && e.rulesRun.includes(id),
            ),
          ),
        ),
      ),
  );
  // On pages without sliders the slider rules had nothing to move, and with no film nothing was played, so they are not said to have run.
  const ran = rendering.filter(
    (id) =>
      !coverage.needsRender.includes(id) &&
      (hasSliders || !SLIDER_RULES.includes(id)) &&
      (hasFilms || id !== 'film-does-not-flash'),
  );
  coverage.rulesRun = [...new Set([...coverage.rulesRun, ...ran])].sort(compareText);
  const findings = new Map<string, Verdict['findings'][number]>();
  const unverified = new Map<string, Verdict['coverage']['unverified'][number]>();
  const omitted = new Map<string, number>();
  for (const item of evidence) {
    for (const finding of item.findings) {
      const rule = rules.find((r) => r.record.id === finding.ruleId);
      if (!rule) continue;
      const key = JSON.stringify([item.page, finding.ruleId, finding.selector, item.theme]);
      const existing = findings.get(key);
      if (existing) {
        if (!existing.widths?.includes(item.width)) existing.widths?.push(item.width);
      } else
        findings.set(
          key,
          askForSource(
            {
              ruleId: finding.ruleId,
              detector: finding.detector,
              observed: finding.observed,
              message:
                finding.message +
                (item.theme && item.theme !== plan.themes?.[0] ? ` (${item.theme} theme)` : ''),
              location: { page: item.page, selector: finding.selector },
              tier: rule.record.tier,
              layer: rule.layer,
              widths: [item.width],
              ...(item.theme ? { mode: item.theme } : {}),
            },
            reasons,
          ),
        );
    }
    for (const entry of item.unverified) {
      const key = JSON.stringify([item.page, entry.ruleId, entry.selector]);
      const existing = unverified.get(key);
      if (existing) {
        if (!existing.widths.includes(item.width)) existing.widths.push(item.width);
      } else unverified.set(key, { page: item.page, ...entry, widths: [item.width] });
    }
    for (const entry of item.omitted) {
      const key = JSON.stringify([item.page, entry.ruleId]);
      omitted.set(key, Math.max(omitted.get(key) ?? 0, entry.count));
    }
  }
  // A slider may have nothing to do on a narrow screen (how wide the text runs); it is idle when it is at every width.
  for (const [key, { ruleId, location, widths }] of findings) {
    if (ruleId !== 'slider-does-something' || !('page' in location)) continue;
    const measured = new Set(evidence.filter((e) => e.page === location.page).map((e) => e.width));
    if (widths?.length !== measured.size) findings.delete(key);
  }
  const counts = new Map<string, number>();
  for (const finding of [...findings.values()].sort(compareFindings)) {
    if (!('page' in finding.location)) continue;
    const key = JSON.stringify([finding.location.page, finding.ruleId]);
    const count = counts.get(key) ?? 0;
    counts.set(key, count + 1);
    if (count < RENDER_CAP) verdict.findings.push(finding);
    else omitted.set(key, (omitted.get(key) ?? 0) + 1);
  }
  const order = (
    a: { page: string; ruleId: string; selector: string },
    b: { page: string; ruleId: string; selector: string },
  ) =>
    compareText(a.page, b.page) ||
    compareText(a.ruleId, b.ruleId) ||
    compareText(a.selector, b.selector);
  const unverifiedCounts = new Map<string, number>();
  for (const entry of [...unverified.values()].sort(order)) {
    const key = JSON.stringify([entry.page, entry.ruleId]);
    const count = unverifiedCounts.get(key) ?? 0;
    unverifiedCounts.set(key, count + 1);
    if (count < RENDER_CAP) coverage.unverified.push(entry);
    if (!coverage.needsPerson.includes(entry.ruleId)) coverage.needsPerson.push(entry.ruleId);
  }
  coverage.needsPerson.sort(compareText);
  coverage.omitted = [...omitted]
    .map(([key, count]) => {
      const [page, ruleId] = JSON.parse(key) as [string, string];
      return { page, ruleId, count };
    })
    .sort((a, b) => compareText(a.page, b.page) || compareText(a.ruleId, b.ruleId));
  verdict.findings.sort(compareFindings);
  if (!coverage.needsRender.length) delete verdict.renderPlan;
  const result = decideResult(verdict.findings, coverage);
  if (!fromElsewhere) return { ...verdict, result };
  return {
    ...verdict,
    result: result === 'clean' ? 'incomplete' : result,
    notRendered: NOT_RENDERED_BY_SWASH,
  };
}
