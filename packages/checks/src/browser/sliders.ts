// The two checks on a page's sliders: each level is put on the page as the person would see it,
// then compared with the level beside it and judged by the rules the page itself is judged by.
import type { PageControls } from '@swash/design';
import { runDetectors, type DetectorRules } from '../render/detectors/run';
import { empty, type Detection } from '../render/detectors/shared';
import { collectElements } from './collect';
import { pageQuery } from './pageQuery';

export type Places = Record<string, number>;
/** The page's sliders, as PLAY_SCRIPT moves them. */
export type Play = (sliders: PageControls) => { to(at: Places): void; stop(): void };

export const DOES_SOMETHING = 'rendered-slider-does-something';
export const LEVEL_HOLDS = 'rendered-slider-level-holds';

/** What the page looks like now: every shown element's place and paint. */
function look(): string {
  const { snapshot, elements } = collectElements();
  const more = elements.map((element) => {
    const style = getComputedStyle(element);
    const around = (['::before', '::after'] as const).flatMap((pseudo) => {
      const own = getComputedStyle(element, pseudo);
      return own.content === 'none' || own.content === 'normal'
        ? []
        : [own.content, own.color, own.backgroundColor, own.width, own.height, own.opacity];
    });
    return [
      ...(element.matches('img, video') ? [style.objectFit, style.objectPosition] : []),
      ...(style.backgroundImage === 'none' ? [] : [style.backgroundSize, style.backgroundPosition]),
      style.fontStyle,
      style.textTransform,
      ...around,
    ];
  });
  return JSON.stringify([snapshot, more]);
}

/** Each problem `rules` finds now, by rule and element, with the element's words. */
function problems(rules: DetectorRules) {
  const { snapshot, elements } = collectElements();
  const page = pageQuery(elements);
  const run = { version: 1, planId: '', page: '', width: innerWidth, height: innerHeight };
  return new Map(
    runDetectors(snapshot, rules, run, page).findings.map((finding) => {
      const at = snapshot.findIndex((e) => e.selector === finding.selector);
      // A finding on the whole page has all its words, which say nothing about where it is.
      const whole = ['html', 'body'].includes(snapshot[at]?.tag ?? '');
      const words = whole ? '' : page.textOf(at).slice(0, 80);
      return [JSON.stringify([finding.ruleId, finding.selector]), { ...finding, words }] as const;
    }),
  );
}

/** What each slider sets, element by element, so two that set the same thing through different selectors are found. */
function clashes({ controls }: PageControls): Detection['findings'] {
  const owners = new Map<Element, Map<string, string>>();
  const found = new Map<string, Detection['findings'][number]>();
  for (const { id, says, changes } of controls)
    for (const { part, set } of changes) {
      let elements: Element[] = [];
      try {
        elements = [...document.querySelectorAll(part)];
      } catch {
        // A selector the browser can't read changes nothing, which its levels then show.
      }
      for (const element of elements) {
        const sets = owners.get(element) ?? new Map<string, string>();
        owners.set(element, sets);
        const other = sets.get(set) ?? says;
        sets.set(set, other);
        if (other !== says)
          found.set(`${id} ${other}`, {
            ruleId: '',
            detector: DOES_SOMETHING,
            selector: `slider:${id}:${set}`,
            observed: `${set} on ${part}`,
            message: `"${says}" and "${other}" both set ${set} on the same part, so one hides the other.`,
          });
      }
    }
  return [...found.values()];
}

/** Moves every slider through its levels, and the page through its combinations, then puts it back. */
export function checkSliders(
  sliders: PageControls,
  play: Play,
  rules: DetectorRules,
): Record<string, Detection> {
  const idle = empty();
  idle.findings.push(...clashes(sliders));
  const breaks = empty();
  const moving = play(sliders);
  const left = Object.fromEntries(sliders.controls.map(({ id, start }) => [id, start]));
  // Each level is judged as it ends up, not on the way there.
  const still = new CSSStyleSheet();
  still.replaceSync('*, *::before, *::after { transition: none !important }');
  document.adoptedStyleSheets.push(still);
  const before = problems(rules);
  const broken = new Map<string, { at: string[]; words: string; said: string; observed: string }>();
  const judge = (where: string) => {
    for (const [key, { selector, words, message, observed }] of problems(rules)) {
      if (before.has(key)) continue;
      const known = broken.get(selector);
      if (!known) broken.set(selector, { at: [where], words, said: message, observed });
      else if (!known.at.includes(where)) known.at.push(where);
    }
  };
  try {
    for (const control of sliders.controls) {
      const names = control.levels ?? control.choices ?? [];
      const looks: string[] = [];
      for (const [level, name] of names.entries()) {
        moving.to({ ...left, [control.id]: level });
        if (level !== control.start) judge(`"${control.says}" at ${name}`);
        const now = look();
        // A slider's neighbors must differ; choices have no neighbors, so each must differ from all.
        const others = control.levels ? [level - 1] : looks.map((_, i) => i);
        for (const other of others)
          if (looks[other] === now)
            idle.findings.push({
              ruleId: '',
              detector: DOES_SOMETHING,
              selector: `slider:${control.id}:${other}-${level}`,
              observed: `${names[other]} and ${name}`,
              message: `"${control.says}" looks the same at ${names[other]} and at ${name}.`,
            });
        looks.push(now);
      }
    }
    for (const [i, combination] of sliders.combinations.entries()) {
      moving.to({ ...left, ...combination });
      judge(`combination ${i + 1}`);
    }
  } finally {
    moving.stop();
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter((sheet) => sheet !== still);
  }
  for (const [selector, { at, words, said, observed }] of broken)
    breaks.findings.push({
      ruleId: '',
      detector: LEVEL_HOLDS,
      selector,
      observed,
      message: `${at.join(', ')}${words ? `, on "${words}"` : ''}: ${said}`,
    });
  return { [DOES_SOMETHING]: idle, [LEVEL_HOLDS]: breaks };
}
