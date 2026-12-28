// From ../prism src/browser/entry.ts at e84c223.
import type { PageControls } from '@swash/design';
import { collect } from './collect';
import { checkSliders, type Play } from './sliders';
import { runDetectors, type DetectorRules } from '../render/detectors/run';
import type { Detection } from '../render/detectors/shared';
type Config = {
  version: number;
  pages: Record<string, string>;
  rules: DetectorRules;
  /** The sliders some pages declare, and the rules each of their levels must hold to. */
  sliders?: { pages: Record<string, PageControls>; rules: DetectorRules };
  /** The pages that are films with a plan. */
  films: string[];
};
// Flashing is only seen by playing the film picture by picture, which a script in the page can't do: verify does it and
// takes this away.
const UNPLAYED: Detection = {
  findings: [],
  unverified: [
    { ruleId: 'film-does-not-flash', selector: 'html', reason: 'the film was not played' },
  ],
};
let config: Config;
let play: Play | undefined;
(window as unknown as { __swash: unknown }).__swash = {
  configure(value: Config, moves?: Play) {
    config = value;
    play = moves;
  },
  run(page: string, theme?: string) {
    const previous = document.documentElement.getAttribute('data-theme');
    if (theme !== undefined) document.documentElement.dataset.theme = theme;
    try {
      const declared = config.sliders?.pages[page];
      const measured =
        config.sliders && declared && play
          ? checkSliders(declared, play, config.sliders.rules)
          : undefined;
      return runDetectors(
        collect(),
        config.rules,
        {
          version: config.version,
          planId: config.pages[page] ?? '',
          page,
          width: window.innerWidth,
          height: window.innerHeight,
          ...(theme !== undefined ? { theme } : {}),
        },
        undefined,
        config.films.includes(page) ? { ...measured, 'rendered-film-flash': UNPLAYED } : measured,
      );
    } finally {
      if (theme !== undefined) {
        if (previous === null) delete document.documentElement.dataset.theme;
        else document.documentElement.dataset.theme = previous;
      }
    }
  },
};
