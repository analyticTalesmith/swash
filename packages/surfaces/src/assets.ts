import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { withCulori } from '@swash/checks';

// apps/local's build embeds the files of assets/ here, as JSON text of { name: text }, so the plugin ships no
// assets folder; and it writes the tune panel's script beside the server, as plugin/dist/swash-tune.js.
declare const SWASH_BOARD_ASSETS: string | undefined;

export type BoardAsset =
  | 'review-panel.html'
  | 'review-page.html'
  | 'review-save.js'
  | 'review-connected.js'
  | 'review-sliders.js'
  | 'review-video.js'
  | 'tune-panel.css';

/** The review panel and the tune panel's style: embedded in a bundled build, read from assets/ otherwise. */
export function boardAsset(name: BoardAsset): string {
  return typeof SWASH_BOARD_ASSETS === 'undefined'
    ? readFileSync(fileURLToPath(new URL(`../assets/${name}`, import.meta.url)), 'utf8')
    : (JSON.parse(SWASH_BOARD_ASSETS) as Record<BoardAsset, string>)[name];
}

let script: Promise<string> | undefined;

/**
 * The tune panel's page script, after culori (withCulori): the built file beside the bundled server, or built here
 * when unbundled.
 */
export function tuneScript(): Promise<string> {
  script ??= (
    typeof SWASH_BOARD_ASSETS === 'undefined'
      ? buildTuneScript()
      : readFile(fileURLToPath(new URL('./swash-tune.js', import.meta.url)), 'utf8')
  ).then(withCulori);
  return script;
}

async function buildTuneScript(): Promise<string> {
  // A path esbuild can't follow, so the local server's bundle never takes in esbuild.
  const builder = new URL('../scripts/browser.mjs', import.meta.url).href;
  const { bundleTune } = (await import(/* @vite-ignore */ builder)) as {
    bundleTune(): Promise<string>;
  };
  return bundleTune();
}
