// From ../prism src/logic/tune/page.ts at e84c223. The panel's style and script come from this module's assets
// (./assets), not from Prism's shipped folder.
import { posix } from 'node:path';
import {
  BOARD_HEADER,
  THEME_FILE,
  TOKEN_FILE,
  parseTokens,
  type SwashJson,
  type Rule,
  type Token,
} from '@swash/design';
import type { DetectorRules } from '@swash/checks/browser';
import { tokenName, tokenValue } from '@swash/system';
import { boardAsset, tuneScript } from '../assets';
import type { ProjectConfig, TuneToken } from './tune';

type TokenFile = { file: string; data: unknown };
export type TuneData = {
  themes: Record<string, TuneToken[]>;
  overrides: Record<string, string[]>;
  files: Record<string, unknown>;
  main: string;
  floor: number;
  /** The effective contrast rules, run live after each move. */
  rules: DetectorRules;
  /** fixed on the tune page; open on a page copy; closed until the review toolbar's Tune. */
  start: 'fixed' | 'open' | 'closed';
  /** The other tunable pages, as links from this one; moves carry over to them. */
  links: { title: string; href: string }[];
  /** The swash.json settings Save projects the CSS with, as the project tool does. */
  config: ProjectConfig;
};
const LIVE = ['text-contrast-minimum', 'non-text-contrast-minimum'];

/** The contrast rules the panel runs, as the render plan configures them. */
export function liveRules(effective: readonly Rule[]): DetectorRules {
  return Object.fromEntries(
    effective
      .filter((r) => LIVE.includes(r.record.id))
      .map((r) => [
        r.record.id,
        {
          params: r.record.params,
          detectors: r.record.detectors.filter((d) => d.kind === 'rendered'),
        },
      ]),
  );
}

/** The token files as the tune panel reads them: every theme's tokens, main first. */
export function tuneData(
  tokenFiles: readonly TokenFile[],
  settings: SwashJson,
  main: string,
  floor: number,
  rules: DetectorRules,
  start: TuneData['start'],
  links: TuneData['links'] = [],
): TuneData {
  const base = parseTokens(tokenFiles.filter(({ file }) => TOKEN_FILE.test(file))).tokens;
  const convert = (tokens: readonly Token[]): TuneToken[] =>
    tokens.map((t) => ({
      path: t.path,
      type: t.type,
      value: t.value,
      group: posix.basename(t.file, '.json'),
      variable: tokenName(t.path, settings),
      css: tokenValue(t.type, t.value, settings) ?? '',
    }));
  const themes: TuneData['themes'] = { [main]: convert(base) };
  const overrides: TuneData['overrides'] = {};
  const names = [
    ...new Set(tokenFiles.map(({ file }) => THEME_FILE.exec(file)?.[1]).filter(Boolean)),
  ] as string[];
  for (const name of names.sort().filter((n) => n !== main)) {
    const own = parseTokens(
      tokenFiles.filter(({ file }) => THEME_FILE.exec(file)?.[1] === name),
      base,
    ).tokens;
    overrides[name] = own.map((t) => t.path);
    themes[name] = convert(
      base.map((t) => {
        const override = own.find((o) => o.path === t.path);
        return override ? { ...override, file: t.file } : t;
      }),
    );
  }
  return {
    themes,
    overrides,
    files: Object.fromEntries(tokenFiles.map(({ file, data }) => [file, data])),
    main,
    floor,
    rules,
    start,
    links,
    config: {
      ...(settings.orgPrefix !== undefined ? { orgPrefix: settings.orgPrefix } : {}),
      ...(settings.projectPrefix !== undefined ? { projectPrefix: settings.projectPrefix } : {}),
      ...(settings.maps !== undefined ? { maps: settings.maps } : {}),
      ...(settings.theme !== undefined ? { theme: settings.theme } : {}),
    },
  };
}

/** The style, panel element and script that make a page tunable, placed before `</body>`. */
export async function tunePanel(data: TuneData): Promise<string> {
  const style = boardAsset('tune-panel.css');
  const script = await tuneScript();
  const json = JSON.stringify(data).replaceAll('<', '\\u003c');
  return `<style>${style}</style><aside id="swash-tune" popover="manual" aria-label="Tune tokens"></aside><script>window.swashTune=${json};${script.replaceAll('</script', '<\\/script')}</script>`;
}

/** The brand kit page: the brand board, the palette and the token samples, with `panel` at the end of the body. */
export function kitPage(
  preview: {
    html: string;
    style: string;
    mainTheme: string;
    sections: readonly { id: string; title: string }[];
    mainStyle: string;
  },
  panel: string,
): string {
  return `${BOARD_HEADER}\n<!doctype html>\n<html lang="en" data-theme="${preview.mainTheme.replaceAll('"', '&quot;')}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Brand kit</title><link rel="stylesheet" href="../css/index.css"><style>${preview.style}</style></head><body><header><h1>Brand kit</h1><nav><div class="kit-contents" aria-label="Brand guidelines">${preview.sections.map((t) => `<a href="#${t.id}">${t.title}</a>`).join('')}</div></nav><a class="kit-back" href="index.html">Back to the board</a></header><main class="guide" style="${preview.mainStyle.replaceAll('"', '&quot;')}">${preview.html}</main>${panel}</body></html>\n`;
}
