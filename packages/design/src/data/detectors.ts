// From ../prism src/logic/checks/detectors.ts (KNOWN_DETECTORS) and cssFontSizeUnit.ts (its params) at
// e84c223. Only the catalogue comes here: the detector code belongs to the checks module, which attaches its
// implementations to these ids (ADR 0015).
import { z } from 'zod';
import type { KnownDetector } from '../schemas/rule';
import { OFF_PARAMS } from '../schemas/offSystemParams';

/** The params `css-font-size-unit` reads from its rule. */
export const cssFontSizeUnitParams = z.object({
  allowedUnits: z.array(z.string()),
  minimumRem: z.number().positive(),
});

/** Every detector a rule record may name: its kind, and for a static detector the params it reads. */
export const KNOWN_DETECTORS: ReadonlyMap<string, KnownDetector> = new Map<string, KnownDetector>([
  ['css-motion-unguarded', { kind: 'static' }],
  ['html-eyebrow', { kind: 'static', params: z.object({ maximumWords: z.number() }) }],
  ['html-number-label', { kind: 'static' }],
  ['css-gradient-text', { kind: 'static' }],
  ['expression-value-outside', { kind: 'static' }],
  ['token-variable', { kind: 'static' }],
  ['token-colour-range', { kind: 'static' }],
  ['component-code', { kind: 'static' }],
  ['component-no-entry', { kind: 'static' }],
  ['stale-generated-file', { kind: 'static' }],
  ['artifact-marks', { kind: 'static' }],
  ['feedback-inbox', { kind: 'static' }],
  ['feedback-target', { kind: 'static' }],
  ['feedback-scope', { kind: 'static' }],
  ['variation-scope', { kind: 'static' }],
  ['svg-live-text', { kind: 'static' }],
  ['film-words-held', { kind: 'static' }],
  ['film-length-stated', { kind: 'static' }],
  ['html-share-tags', { kind: 'static' }],
  ...[...OFF_PARAMS].map(([id, params]): [string, KnownDetector] => [
    id,
    { kind: 'static', params },
  ]),
  ['css-font-size-unit', { kind: 'static', params: cssFontSizeUnitParams }],
  ...[
    'computed-font-size',
    'computed-text-contrast',
    'computed-non-text-contrast',
    'computed-target-size',
    'rendered-line-length',
    'rendered-content-overflow',
    'rendered-slider-does-something',
    'rendered-slider-level-holds',
    'rendered-fits-canvas',
    'rendered-film-flash',
    'rendered-talk-text-minimum',
    'rendered-thumbnail-text-minimum',
    'rendered-folds-stay-whole',
    'rendered-words-on-paper',
    'rendered-figure-key',
    'rendered-figure-labels',
    'rendered-figure-connectors',
    'rendered-figure-values',
    'rendered-card-row-three',
    'rendered-card-in-card',
    'rendered-card-side-bar',
    'rendered-card-shadow-share',
    'rendered-palette-orange-green',
    'rendered-pill-badge',
  ].map((id): [string, KnownDetector] => [id, { kind: 'rendered' }]),
]);
