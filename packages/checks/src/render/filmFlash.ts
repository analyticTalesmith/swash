import { FILM_SCRIPT, type VideoPlan } from '@swash/design';
import type { RenderFinding } from '../schemas/evidence';

/** The size a film is drawn at to look for flashing, and the grid its light is measured on. */
const DRAWN_WIDTH = 160;
const COLUMNS = 16;
const ROWS = 9;
/** Pictures a second: the rate a film is exported at, so what is measured is what is shown. */
const RATE = 30;

export interface FlashParams {
  flashesPerSecond: number;
  luminanceChange: number;
  darkerBelow: number;
  areaShare: number;
}
export type FilmPage = {
  goto(url: string): Promise<unknown>;
  close(): Promise<void>;
  evaluate(expression: string): Promise<unknown>;
  screenshot(): Promise<Buffer>;
};
/** A frame in the film's timeline: its move from the frame before, when it has one, and then its rest, in seconds. */
type Part = { id: string; from: string | null; move: number; start: number; end: number };
/** The light of each part of the picture (relative luminance, 0 to 1) at a time in seconds. */
type Light = { at: number; cells: number[] };

// Averages the light of each cell of a picture, which the page is given as base64.
const MEASURE = `window.swashLight = async (png) => {
  const bitmap = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob());
  const { width, height } = bitmap;
  const context = new OffscreenCanvas(width, height).getContext('2d');
  context.drawImage(bitmap, 0, 0);
  const { data } = context.getImageData(0, 0, width, height);
  const linear = (value) => (value /= 255) <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  const sums = Array(${COLUMNS * ROWS}).fill(0), counts = Array(${COLUMNS * ROWS}).fill(0);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const cell = Math.floor((y * ${ROWS}) / height) * ${COLUMNS} + Math.floor((x * ${COLUMNS}) / width);
    const i = (y * width + x) * 4;
    sums[cell] += 0.2126 * linear(data[i]) + 0.7152 * linear(data[i + 1]) + 0.0722 * linear(data[i + 2]);
    counts[cell]++;
  }
  return sums.map((sum, i) => sum / (counts[i] || 1));
}`;

/** Plays the film in a small copy of its page and measures its light, skipping the time a picture holds still. */
async function lightOf(
  open: (options: object) => Promise<FilmPage>,
  url: string,
  plan: VideoPlan,
  size: { width: number; height: number },
): Promise<{ light: Light[]; parts: Part[] }> {
  const [page, meter] = await Promise.all([
    open({ viewport: size, deviceScaleFactor: DRAWN_WIDTH / size.width }),
    open({}),
  ]);
  try {
    await page.goto(url);
    await page.evaluate('document.fonts.ready.then(() => true)');
    await meter.evaluate(MEASURE);
    const { length, parts } = (await page.evaluate(
      `(window.swashFilm = (${FILM_SCRIPT})(${JSON.stringify(plan)}), { length: swashFilm.length, parts: swashFilm.parts })`,
    )) as { length: number; parts: Part[] };
    const light: Light[] = [];
    for (let i = 0; i < Math.round(length * RATE); i++) {
      const at = i / RATE;
      const { still, until } = (await page.evaluate(`window.swashFilm.seek(${at})`)) as {
        still: boolean;
        until: number;
      };
      const png = (await page.screenshot()).toString('base64');
      light.push({ at, cells: (await meter.evaluate(`swashLight('${png}')`)) as number[] });
      if (still) i = Math.max(i, Math.ceil(until * RATE - 1e-6) - 1);
    }
    return { light, parts };
  } finally {
    await Promise.all([page.close(), meter.close()]);
  }
}

/** When one part of the picture changes between lighter and darker by enough to count as half of a flash. */
function changesOf(light: readonly Light[], cell: number, params: FlashParams): number[] {
  const changes: number[] = [];
  let extreme = light[0]?.cells[cell] ?? 0;
  let direction = 0;
  for (const { at, cells } of light) {
    const now = cells[cell] ?? 0;
    // Further the same way only moves the turning point.
    if (direction && Math.sign(now - extreme) === direction) extreme = now;
    const change = now - extreme;
    if (Math.abs(change) < params.luminanceChange || Math.min(now, extreme) >= params.darkerBelow)
      continue;
    changes.push(at);
    direction = Math.sign(change);
    extreme = now;
  }
  return changes;
}

/**
 * The stretches, in seconds, where a large enough part of the picture flashes more often than the rule allows (WCAG
 * 2.3.1's general flash). Red flashes that keep the same light are not measured.
 */
export function flashing(
  light: readonly Light[],
  params: FlashParams,
): { from: number; to: number }[] {
  const cells = Array.from({ length: COLUMNS * ROWS }, (_, cell) => changesOf(light, cell, params));
  const enough = Math.ceil(params.areaShare * cells.length);
  const spans: { from: number; to: number }[] = [];
  for (const { at } of light) {
    const second = cells
      .map((changes) => changes.filter((change) => change >= at && change < at + 1))
      // A flash is two opposing changes.
      .filter((changes) => changes.length > params.flashesPerSecond * 2);
    if (second.length < enough) continue;
    const from = Math.min(...second.map((changes) => changes[0]!));
    const to = Math.max(...second.map((changes) => changes.at(-1)!));
    const last = spans.at(-1);
    if (last && from <= last.to) last.to = Math.max(last.to, to);
    else spans.push({ from, to });
  }
  return spans;
}

/** The moves and rests a stretch of the film falls in, in the plan's names for its frames. */
const during = (parts: readonly Part[], { from, to }: { from: number; to: number }): string =>
  parts
    .flatMap(({ id, from: before, move, start, end }) => [
      { said: `in the move from "${before}" to "${id}"`, start, end: start + move },
      { said: `while "${id}" rests`, start: start + move, end },
    ])
    .filter((each) => each.end > each.start && each.start < to && each.end > from)
    .map(({ said }) => said)
    .join(' and ');

export async function filmFlash(
  open: (options: object) => Promise<FilmPage>,
  url: string,
  plan: VideoPlan,
  size: { width: number; height: number },
  params: FlashParams,
): Promise<RenderFinding[]> {
  const tenths = (seconds: number) => Math.round(seconds * 10) / 10;
  const { light, parts } = await lightOf(open, url, plan, size);
  return flashing(light, params).map(({ from, to }) => ({
    ruleId: 'film-does-not-flash',
    detector: 'rendered-film-flash',
    // Where a film goes wrong is a time; two stretches are two findings.
    selector: `film at ${tenths(from)} s`,
    observed: `${tenths(from)} to ${tenths(to)} s, ${during(parts, { from, to })}`,
    message: `the film flashes more than ${params.flashesPerSecond} times in a second from ${tenths(from)} to ${tenths(to)} s, which can cause a seizure; make the change slower, smaller or gentler. A light screen scrolling past fast flashes too: scroll it slower, or dim it while it travels`,
  }));
}
