// From ../prism src/logic/render/detectors/run.ts at e84c223.
import { RENDER_CAP } from '../cap';
import type { Evidence, RenderFinding, UnverifiedElement } from '../../schemas/evidence';
import type { Snapshot } from '../../schemas/snapshot';
import { contentOverflow } from './contentOverflow';
import { pillBadge } from './pillBadge';
import { cornerFit, type CornerParams } from './cornerFit';
import { tells } from './tells';
import { lineLength } from './lineLength';
import { nonTextContrast } from './nonTextContrast';
import { targetSize } from './targetSize';
import { textContrast } from './textContrast';
import { textSize } from './textSize';
import { headingHasContent } from './headingHasContent';
import { fitsTheCanvas, type FitsParams } from './fitsTheCanvas';
import { talkTextMinimum, type TalkParams } from './talkTextMinimum';
import { thumbnailTextMinimum, type ThumbnailParams } from './thumbnailTextMinimum';
import {
  figureConnectors,
  figureKey,
  figureLabels,
  figureValues,
  type ConnectorParams,
  type LabelParams,
  type ValueParams,
} from './figures';
import { empty, type Detection } from './shared';
import { foldsStayWhole, type FoldParams } from './foldsStayWhole';
import { wordsOnPaper, type PaperParams } from './wordsOnPaper';
import { pageErrors } from './pageErrors';
import { nearAlignment, type AlignParams } from './nearAlignment';
import { textOverlap, type OverlapParams, type PageQuery } from './textOverlap';
type Params = Record<string, unknown>;
export type DetectorRules = Record<
  string,
  { params: Params; detectors: { id: string; kind: string }[] }
>;
const detectors: Record<string, (snapshot: Snapshot, params: Params) => Detection> = {
  'computed-font-size': (snapshot, params) =>
    textSize(snapshot, params as Parameters<typeof textSize>[1]),
  'computed-text-contrast': (snapshot, params) =>
    textContrast(snapshot, params as Parameters<typeof textContrast>[1]),
  'computed-non-text-contrast': (snapshot, params) =>
    nonTextContrast(snapshot, params as Parameters<typeof nonTextContrast>[1]),
  'computed-target-size': (snapshot, params) =>
    targetSize(snapshot, params as Parameters<typeof targetSize>[1]),
  'rendered-talk-text-minimum': (snapshot, params) =>
    talkTextMinimum(snapshot, params as unknown as TalkParams),
  'rendered-thumbnail-text-minimum': (snapshot, params) =>
    thumbnailTextMinimum(snapshot, params as unknown as ThumbnailParams),
  'rendered-folds-stay-whole': (snapshot, params) =>
    foldsStayWhole(snapshot, params as unknown as FoldParams),
  'rendered-words-on-paper': (snapshot, params) =>
    wordsOnPaper(snapshot, params as unknown as PaperParams),
  'rendered-line-length': (snapshot, params) =>
    lineLength(snapshot, params as Parameters<typeof lineLength>[1]),
  'rendered-corner-fit': (snapshot, params) =>
    cornerFit(snapshot, params as unknown as CornerParams),
  'rendered-figure-key': (snapshot) => figureKey(snapshot),
  'rendered-figure-labels': (snapshot, params) =>
    figureLabels(snapshot, params as unknown as LabelParams),
  'rendered-figure-connectors': (snapshot, params) =>
    figureConnectors(snapshot, params as unknown as ConnectorParams),
  'rendered-figure-values': (snapshot, params) =>
    figureValues(snapshot, params as unknown as ValueParams),
};
export function runDetectors(
  snapshot: Snapshot,
  rules: DetectorRules,
  run: {
    version: number;
    planId: string;
    page: string;
    width: number;
    height?: number;
    theme?: string;
  },
  /** The live page, for detectors that ask it (Swash's text-overlap and heading-has-content). */
  page?: PageQuery,
  /** What was found by moving the page's sliders or playing its film, by detector; none on a page without them. */
  measured?: Record<string, Detection>,
): Evidence {
  const results: Detection[] = Object.entries(rules).flatMap(([ruleId, rule]) =>
    rule.detectors
      .filter((d) => d.kind === 'rendered')
      .map((d) => {
        const detect =
          d.id.startsWith('rendered-slider-') || d.id === 'rendered-film-flash'
            ? () => measured?.[d.id] ?? empty()
            : d.id === 'rendered-content-overflow'
              ? (snapshot: Snapshot) => contentOverflow(snapshot, run.width)
              : d.id === 'rendered-fits-canvas'
                ? (snapshot: Snapshot, params: Params) =>
                    fitsTheCanvas(snapshot, params as unknown as FitsParams, run.width, run.height)
                : d.id.startsWith('rendered-card-') || d.id === 'rendered-palette-orange-green'
                  ? (snapshot: Snapshot, params: Params) =>
                      tells(snapshot, params as Parameters<typeof tells>[1], ruleId, d.id)
                  : d.id === 'rendered-pill-badge'
                    ? (snapshot: Snapshot, params: Params) =>
                        pillBadge(snapshot, params as Parameters<typeof pillBadge>[1], ruleId, d.id)
                    : d.id === 'rendered-text-overlap' && page
                      ? (snapshot: Snapshot, params: Params) =>
                          textOverlap(snapshot, page, params as unknown as OverlapParams)
                      : d.id === 'rendered-heading-content' && page
                        ? (snapshot: Snapshot) => headingHasContent(snapshot, page)
                        : d.id === 'rendered-page-errors' && page
                          ? (snapshot: Snapshot) => pageErrors(snapshot, page)
                          : d.id === 'rendered-near-alignment'
                            ? (snapshot: Snapshot, params: Params) =>
                                nearAlignment(snapshot, params as unknown as AlignParams)
                            : detectors[d.id];
        if (!detect) throw new Error(`Unknown rendered detector "${d.id}".`);
        const result = detect(snapshot, rule.params);
        return {
          findings: result.findings.map((f) => ({ ...f, ruleId })),
          unverified: result.unverified.map((u) => ({ ...u, ruleId })),
        };
      }),
  );
  const order = (
    a: { ruleId: string; selector: string },
    b: { ruleId: string; selector: string },
  ) =>
    (a.ruleId < b.ruleId ? -1 : a.ruleId > b.ruleId ? 1 : 0) ||
    (a.selector < b.selector ? -1 : a.selector > b.selector ? 1 : 0);
  const findings: RenderFinding[] = [],
    unverified: UnverifiedElement[] = [],
    omitted: { ruleId: string; count: number }[] = [];
  for (const item of results.flatMap((r) => r.findings).sort(order)) {
    if (findings.filter((f) => f.ruleId === item.ruleId).length < RENDER_CAP) findings.push(item);
    else {
      let count = omitted.find((o) => o.ruleId === item.ruleId);
      if (!count) {
        count = { ruleId: item.ruleId, count: 0 };
        omitted.push(count);
      }
      count.count++;
    }
  }
  for (const item of results.flatMap((r) => r.unverified).sort(order))
    if (unverified.filter((u) => u.ruleId === item.ruleId).length < RENDER_CAP)
      unverified.push(item);
  return {
    ...run,
    rulesRun: Object.keys(rules).sort(),
    findings,
    unverified,
    omitted,
  };
}
