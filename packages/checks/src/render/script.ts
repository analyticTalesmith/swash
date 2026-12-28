// The script a render plan injects into each page: the collector and the rendered detectors, bundled from
// src/browser/entry.ts, after culori (withCulori). The local server's build writes it in; unbundled (tests,
// development), it is built here.
import { withCulori } from '../pageLibraries';

declare const SWASH_RENDER_SCRIPT: string | undefined;

export async function renderScript(): Promise<string> {
  return withCulori(await swashRenderScript());
}

async function swashRenderScript(): Promise<string> {
  if (typeof SWASH_RENDER_SCRIPT !== 'undefined') return SWASH_RENDER_SCRIPT;
  // A path esbuild can't follow, so the local server's bundle never takes in esbuild.
  const builder = new URL('../../scripts/browser.mjs', import.meta.url).href;
  const { bundleBrowser } = (await import(/* @vite-ignore */ builder)) as {
    bundleBrowser(name: string): Promise<string>;
  };
  return bundleBrowser('render');
}
