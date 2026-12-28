// A small film for the tests: three frames in plain CSS, a square that carries across and grows, and moves in CSS.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
// @ts-expect-error The plugin's scripts are plain JavaScript with no types; they are read as the plugin ships them.
import { findOnPath } from '../../plugin/scripts/export-publication.mjs';

export interface FilmFrame {
  id: string;
  rest: number;
  words?: string[];
  /** Seconds of the move into it, and the frame it comes from when that is not the one before. */
  move?: number;
  from?: string;
  out?: true;
}

export const planOf = (frames: readonly FilmFrame[]) => ({
  story: { viewer: 'someone testing', goal: 'knows it moves', about: 'A square that moves.' },
  through: 'the square',
  beats: [{ id: 'only', name: 'Only', learns: 'that it moves' }],
  frames: frames.map(({ id, rest, words = [], move, from, out }, i) => ({
    id,
    beat: 'only',
    shows: `the square at ${id}`,
    words,
    rest,
    why: 'nothing to read',
    ...(out ? { out } : {}),
    ...(move === undefined
      ? {}
      : {
          move: {
            from: from ?? frames[i - 1]?.id,
            stays: 'the square',
            changes: 'where it is',
            seconds: move,
            tells: 'it moved',
          },
        }),
  })),
});

const STYLE = `body{margin:0}.frame{position:relative;width:100vw;height:100vh;background:#fff;overflow:hidden}
body:has(.frame:target) .frame{display:none}body:has(.frame:target) .frame:target{display:block}
.square{position:absolute;left:10px;top:60px;width:40px;height:40px;background:#c00}
#two .square{left:200px;top:20px;width:80px;height:80px}p{position:absolute;margin:0;left:10px;top:4px}`;

export const pageOf = (frames: readonly FilmFrame[], css = '') =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Square</title><style>${STYLE}${css}</style></head><body>${frames
    .map(
      ({ id, words = [] }) =>
        `<section class="frame" id="${id}" data-swash-id="${id}"><div class="square" data-swash-same="square"></div>${words
          .map((line) => `<p>${line}</p>`)
          .join('')}</section>`,
    )
    .join('')}</body></html>`;

const made: string[] = [];
export function removeFilms(): void {
  for (const root of made.splice(0))
    rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
}

/** A throwaway project holding one film; answers its root and the film's page. */
export function makeFilm(
  frames: readonly FilmFrame[],
  css = '',
  length?: number,
): { root: string; page: string } {
  const root = mkdtempSync(path.join(tmpdir(), 'swash-film-'));
  made.push(root);
  const folder = path.join(root, 'design/work/film');
  mkdirSync(folder, { recursive: true });
  writeFileSync(path.join(root, 'design/swash.json'), '{}');
  writeFileSync(
    path.join(folder, 'manifest.json'),
    JSON.stringify({ id: 'film', stage: 'build', medium: 'video', canvas: 'wide' }),
  );
  writeFileSync(path.join(folder, 'plan.json'), JSON.stringify({ ...planOf(frames), length }));
  writeFileSync(path.join(folder, 'index.html'), pageOf(frames, css));
  return { root, page: path.join(folder, 'index.html') };
}

/** This computer's environment with ffmpeg off the PATH; the rest stays, since stopping the browser uses some of it. */
export function withoutFfmpeg(): NodeJS.ProcessEnv {
  const { PATH, Path, ...rest } = process.env;
  return {
    ...rest,
    PATH: (PATH ?? Path ?? '')
      .split(path.delimiter)
      .filter((folder) => !findOnPath('ffmpeg', { ...rest, PATH: folder }))
      .join(path.delimiter),
  };
}
