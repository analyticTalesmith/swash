// The quick check (design-check, accepted 2026-12-11), built into plugin/scripts/design-check.js by
// packages/checks/scripts/browser.mjs. It runs the shipped rules' rendered detectors, and Swash's text-overlap and
// heading-has-content, on the open page at its current width.
import { runDetectors, type DetectorRules } from '../render/detectors/run';
import { collectElements } from './collect';
import { pageQuery } from './pageQuery';

// The quick check's rules, from their shipped records, written in by the build.
declare const SWASH_QUICK_RULES: DetectorRules;

const SWASH_RULES: DetectorRules = {
  // Swash's own detectors have no shipped rule record yet, so their numbers are written here.
  'text-overlap': {
    params: { overlapShare: 1 / 3, minimumOverlapPx: 4 },
    detectors: [{ id: 'rendered-text-overlap', kind: 'rendered' }],
  },
  'heading-has-content': {
    params: {},
    detectors: [{ id: 'rendered-heading-content', kind: 'rendered' }],
  },
  'page-errors': {
    params: {},
    detectors: [{ id: 'rendered-page-errors', kind: 'rendered' }],
  },
  // 1 to 4px off a line that 3 other elements share (the alignment near-miss spike).
  'near-alignment': {
    params: {
      lineTolerancePx: 0.5,
      nearMinPx: 1,
      nearMaxPx: 4,
      lineMembers: 3,
      wrapperShare: 0.95,
      minSidePx: 8,
      fillAlpha: 0.3,
      borderSides: 3,
      sameContainerGapPx: 400,
      nearbyContainerGapPx: 120,
    },
    detectors: [{ id: 'rendered-near-alignment', kind: 'rendered' }],
  },
  // `largestPx` comes from the page's own radius variables when it has any.
  'corner-fit': {
    params: {
      unstatedLargestPx: 16,
      nearPx: 16,
      nearRadii: 2,
      minGapPx: 3,
      tolerancePx: 2,
      minSidePx: 24,
    },
    detectors: [{ id: 'rendered-corner-fit', kind: 'rendered' }],
  },
};

/** A radius this large rounds a pill or a circle, so it is not a system's largest corner. */
const PILL_PX = 500;

/**
 * The largest corner the page's radius variables state, if they state one. A lone small size is a control's corner,
 * not a largest, and taking it as one would silence the commonest misfit; several sizes are a scale, and a lone
 * size of at least `alone` is large enough to be the limit.
 */
function largestRadiusToken(alone: number): number | undefined {
  const names = [...getComputedStyle(document.body)].filter(
    (name) => name.startsWith('--') && /radius|rounded/i.test(name) && !/shadow|blur/i.test(name),
  );
  // The browser works out each variable's `calc()` or `rem` when a property uses it.
  const probe = document.body.appendChild(document.createElement('div'));
  const sizes = names.map((name) => {
    probe.style.borderTopLeftRadius = '';
    probe.style.borderTopLeftRadius = `var(${name})`;
    const value = getComputedStyle(probe).borderTopLeftRadius;
    return value.endsWith('%') ? 0 : parseFloat(value) || 0;
  });
  probe.remove();
  const scale = new Set(sizes.filter((size) => size > 0 && size < PILL_PX));
  const largest = Math.max(0, ...scale);
  return scale.size > 1 || largest >= alone ? largest : undefined;
}

export function designCheck() {
  const { snapshot, elements } = collectElements();
  const corners = SWASH_RULES['corner-fit']!;
  const largest = largestRadiusToken(corners.params.unstatedLargestPx as number);
  const report = runDetectors(
    snapshot,
    {
      ...SWASH_QUICK_RULES,
      ...SWASH_RULES,
      ...(largest
        ? { 'corner-fit': { ...corners, params: { ...corners.params, largestPx: largest } } }
        : {}),
    },
    {
      version: 1,
      planId: '',
      page: location.href,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    pageQuery(elements),
  );
  return {
    width: report.width,
    height: report.height,
    findings: report.findings.map(({ ruleId, selector, observed, message, fix }) => ({
      ruleId,
      selector,
      observed,
      message,
      fix: fix ?? '',
    })),
    unverified: report.unverified,
    omitted: report.omitted,
  };
}
