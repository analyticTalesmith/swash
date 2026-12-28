// From ../prism src/logic/render/plan.ts at e84c223.
import { createHash } from 'node:crypto';
import { lstat, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  PLAY_SCRIPT,
  compareText,
  type ListedFile,
  type PageControls,
  type ProjectFiles,
} from '@swash/design';
import { DesignError, VideoPlan } from '@swash/design';
import type { ScriptedPlan } from '../schemas/renderPlan';
import type { Rule } from '@swash/design';
import type { Canvas } from '@swash/knowledge';
import type { DetectorRules } from './detectors/run';

const VERSION = 1;
const ID_LENGTH = 16;
type Medium = { id: string; canvases: Canvas[] };
/** The height a canvas without one is rendered at: a page scrolls, so any ordinary screen height will do. */
export const PAGE_HEIGHT = 900;
const FITS_THE_CANVAS = 'fits-the-canvas';
const FILM_FLASH = 'film-does-not-flash';

/** The widths and heights a page is rendered at, from the canvases of its medium. */
function sizesOf(canvases: readonly Pick<Canvas, 'width' | 'height'>[]) {
  const sizes = canvases.map((c) => ({ width: c.width, height: c.height ?? PAGE_HEIGHT }));
  return sizes
    .filter((s, i) => sizes.findIndex((o) => o.width === s.width && o.height === s.height) === i)
    .sort((a, b) => a.width - b.width || a.height - b.height);
}

/** Media whose page is one piece at one size, so it is judged only at the canvas its manifest names. */
const ONE_CANVAS = ['video', 'printed-piece'];

/** The plan of a video, whose page is judged one frame at a time, each at the address that shows it. */
async function videoPlan(files: ProjectFiles, folder: string): Promise<VideoPlan | undefined> {
  const file = `${folder}/plan.json`;
  if (!('kind' in (await files.locate(file)))) return undefined;
  const plan = VideoPlan.safeParse(JSON.parse(await files.read(file)));
  return plan.success ? plan.data : undefined;
}

/** The runs that measure a page: one in each theme, and each of those once for each frame. */
function runsOf(page: string, themes: readonly string[], frames: readonly string[]) {
  const call = (theme?: string) =>
    `window.__swash.run(${[page, theme]
      .filter(Boolean)
      .map((part) => JSON.stringify(part))
      .join(', ')})`;
  const shows = frames.length
    ? frames.map((frame) => `location.replace(${JSON.stringify(`#${frame}`)}), `)
    : [''];
  if (!themes.length && !frames.length) return { run: call() };
  return {
    runs: (themes.length ? themes : [undefined]).flatMap((theme) =>
      shows.map((show) => ({ ...(theme ? { theme } : {}), run: show + call(theme) })),
    ),
  };
}

/** The sliders pages declare, by the page's file or address, and the rules every level of them must hold to. */
export interface SliderPlan {
  pages: Record<string, PageControls>;
  rules: DetectorRules;
}

export function validatePages(pages: readonly string[]): void {
  for (const page of pages) {
    let url: URL;
    try {
      url = new URL(page);
    } catch {
      throw new DesignError(
        `"${page}" is not a local address; only localhost pages can be rendered.`,
      );
    }
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      !(
        url.hostname === 'localhost' ||
        url.hostname === '127.0.0.1' ||
        url.hostname === '[::1]' ||
        url.hostname.endsWith('.localhost')
      )
    )
      throw new DesignError(
        `"${page}" is not a local address; only localhost pages can be rendered.`,
      );
  }
}

export async function renderPlan(
  files: ProjectFiles,
  listed: readonly ListedFile[],
  urls: readonly string[],
  rules: readonly Rule[],
  media: readonly Medium[],
  script: string,
  projectMedia: readonly string[] = [],
  savedPages: readonly { id: string; widths?: number[] }[] = [],
  themes: readonly string[] = [],
  sliders: SliderPlan = { pages: {}, rules: {} },
): Promise<Omit<ScriptedPlan, 'scriptFile'> | undefined> {
  const rendered = rules
    .filter((r) => r.record.detectors.some((d) => d.kind === 'rendered'))
    .sort((a, b) => compareText(a.record.id, b.record.id));
  if (!rendered.length) return undefined;
  const pages = [
    ...new Set([
      ...listed.filter((f) => !f.unreadable && /\.html?$/i.test(f.file)).map((f) => f.file),
      ...urls,
    ]),
  ].sort(compareText);
  if (!pages.length) return undefined;
  // A fixed canvas is a fact of the medium entries, so the detector is told which sizes are fixed from them.
  const fixed = media.flatMap((m) =>
    m.canvases.flatMap((c) => (c.fixed && c.height ? [{ width: c.width, height: c.height }] : [])),
  );
  const paramsOf = (r: Rule) =>
    r.record.id === FITS_THE_CANVAS ? { ...r.record.params, canvases: fixed } : r.record.params;
  const params = rendered.map((r) => [r.record.id, paramsOf(r)]);
  const result: ScriptedPlan['pages'] = [];
  const flash = rendered.find((rule) => rule.record.id === FILM_FLASH);
  const films: NonNullable<ScriptedPlan['films']> = {};
  for (const page of pages) {
    const isUrl = urls.includes(page);
    let medium = projectMedia.length === 1 ? (projectMedia[0] ?? 'web') : 'web';
    let frames: string[] = [];
    let drawnAt: string | undefined;
    const match = /^(design\/work\/[^/]+)\/index\.html$/i.exec(page);
    if (match) {
      const manifest = `${match[1]}/manifest.json`;
      if ('kind' in (await files.locate(manifest))) {
        const data = JSON.parse(await files.read(manifest)) as { medium?: string; canvas?: string };
        medium = data.medium ?? medium;
        if (ONE_CANVAS.includes(medium)) drawnAt = data.canvas;
        if (medium === 'video') {
          const film = await videoPlan(files, match[1] ?? '');
          frames = film?.frames.map((frame) => frame.id) ?? [];
          if (film && flash) films[page] = { plan: film, params: flash.record.params };
        }
      }
    }
    const stressPage = /^design\/board\/stress\/([^/]+)\//.exec(page);
    const saved = savedPages.find((p) => p.id === stressPage?.[1])?.widths;
    const canvases = sizesOf(
      saved
        ? saved.map((width) => ({ width }))
        : stressPage
          ? media.filter((m) => projectMedia.includes(m.id)).flatMap((m) => m.canvases)
          : (media.find((m) => m.id === medium)?.canvases ?? []).filter(
              (c) => !drawnAt || c.name === drawnAt,
            ),
    );
    const widths = [...new Set(canvases.map((c) => c.width))];
    const contents = isUrl ? page : await files.read(page);
    const planId = createHash('sha256')
      .update(
        JSON.stringify([
          VERSION,
          page,
          contents,
          widths,
          canvases,
          params,
          ...(themes.length ? [themes] : []),
          ...(sliders.pages[page] ? [sliders.pages[page], sliders.rules] : []),
          ...(frames.length ? [frames] : []),
          ...(films[page] ? [films[page]] : []),
        ]),
      )
      .digest('hex')
      .slice(0, ID_LENGTH);
    result.push({
      page,
      ...(isUrl ? { url: page } : {}),
      widths,
      canvases,
      planId,
      ...runsOf(page, themes, frames),
    });
  }
  const played = result.some(({ page }) => page in sliders.pages);
  const config = {
    version: VERSION,
    pages: Object.fromEntries(result.map((page) => [page.page, page.planId])),
    rules: Object.fromEntries(
      rendered.map((rule) => [
        rule.record.id,
        {
          params: paramsOf(rule),
          detectors: rule.record.detectors.filter((detector) => detector.kind === 'rendered'),
        },
      ]),
    ),
    ...(played ? { sliders } : {}),
    films: Object.keys(films),
  };
  return {
    version: VERSION,
    ...(themes.length ? { themes: [...themes] } : {}),
    rules: rendered.map((rule) => rule.record.id),
    script: `${script}\nwindow.__swash.configure(${JSON.stringify(config)}${played ? `, ${PLAY_SCRIPT}` : ''});`,
    pages: result,
    films,
  };
}

/**
 * Writes a plan's page script to the person's own folder in the system's temporary folder and returns its path.
 * The temporary folder, not the project's design/.cache/, so a check writes nothing into the person's project.
 * On a machine with a shared temporary folder another user could make the folder first, or plant a link in it,
 * so the folder must be a real folder only its owner can open (POSIX); on Windows the temporary folder is the
 * person's own. The file is named by its content, so a repeated check reuses it and a changed page adds one.
 */
export async function saveScript(script: string): Promise<string> {
  const folder = path.join(tmpdir(), `swash-render-${process.getuid?.() ?? 'user'}`);
  const file = path.join(
    folder,
    `${createHash('sha256').update(script).digest('hex').slice(0, ID_LENGTH)}.js`,
  );
  const refuse = (why: string) =>
    new DesignError(
      `The page script could not be saved in ${folder}: ${why}. Remove that folder and check again.`,
    );
  try {
    await mkdir(folder, { mode: 0o700 });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw refuse((error as Error).message);
  }
  const info = await lstat(folder);
  if (!info.isDirectory()) throw refuse('it is not a folder');
  if (process.getuid && (info.uid !== process.getuid() || (info.mode & 0o077) !== 0))
    throw refuse('another user can open it');
  try {
    await writeFile(file, script, { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw refuse((error as Error).message);
  }
  return file;
}
