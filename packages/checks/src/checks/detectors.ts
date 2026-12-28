// From ../prism src/logic/checks/detectors.ts at e84c223. The catalogue of detector ids, KNOWN_DETECTORS, is
// @swash/design's; this holds the static detectors' code and the parsers.
import { readCss, type Source } from '../data/sourceCss';
import { readHtml } from '../data/sourceHtml';
import { readJsx } from '../data/sourceJsx';
import { cssFontSizeUnit } from './cssFontSizeUnit';
import type { StaticDetector } from './staticDetector';

export const STATIC_DETECTORS: ReadonlyMap<string, StaticDetector> = new Map(
  [cssFontSizeUnit].map((detector) => [detector.id, detector]),
);

/** One parser per source format; a file whose format has no parser is skipped. */
export const PARSERS: ReadonlyMap<string, (text: string, file: string) => Source> = new Map([
  ['css', readCss],
  ['html', readHtml],
  ['jsx', readJsx],
]);

const EXTENSIONS: ReadonlyMap<string, string> = new Map([
  ['.css', 'css'],
  ['.html', 'html'],
  ['.htm', 'html'],
  ['.jsx', 'jsx'],
  ['.tsx', 'jsx'],
]);

export function formatOf(file: string): string | undefined {
  const dot = file.lastIndexOf('.');
  return dot === -1 ? undefined : EXTENSIONS.get(file.slice(dot).toLowerCase());
}
