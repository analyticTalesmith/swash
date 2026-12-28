import { BRAND_NOTES_FILE, readBrandNotes, type ProjectFiles, type Rule } from '@swash/design';
import { position } from '../data/sourceCss';
import type { Finding } from '../schemas/finding';

const BRAND = 'design/brand/';

/** The logo files among these: the SVGs in design/brand/ named `logo...`, and each version the brand notes name. */
export async function logoFiles(
  files: ProjectFiles,
  listed: readonly { file: string; unreadable?: string }[],
): Promise<string[]> {
  const brand = listed.filter(
    ({ file, unreadable }) => file.startsWith(BRAND) && /\.svg$/i.test(file) && !unreadable,
  );
  if (!brand.length) return [];
  const read =
    'kind' in (await files.locate(BRAND_NOTES_FILE))
      ? readBrandNotes(await files.read(BRAND_NOTES_FILE))
      : undefined;
  const versions = new Set(
    read && 'notes' in read ? read.notes.logo?.versions?.map((v) => `${BRAND}${v.file}`) : [],
  );
  return brand
    .map(({ file }) => file)
    .filter((file) => versions.has(file) || /\/logo[^/]*$/i.test(file));
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

/** One finding for each <text> element of an SVG that holds any words. */
export function svgLiveText(text: string, file: string, rule: Rule): Finding[] {
  const markup = text.replace(/<!--[\s\S]*?-->/g, (hidden) => hidden.replace(/[^\n]/g, ' '));
  return [...markup.matchAll(/<(?:[\w-]+:)?text\b[^>]*(?<!\/)>([\s\S]*?)<\/(?:[\w-]+:)?text>/g)]
    .map((found) => ({
      found,
      words: (found[1] ?? '')
        .replace(/<[^>]*>/g, '')
        .replace(/&(amp|lt|gt|quot|apos);/g, (_, name: string) => ENTITIES[name] ?? '')
        .trim(),
    }))
    .filter(({ words }) => words)
    .map(({ found, words }) => ({
      ruleId: rule.record.id,
      tier: rule.record.tier,
      layer: rule.layer,
      detector: 'svg-live-text',
      location: { file, ...position(text, found.index) },
      observed: words,
      message: `the letters "${words}" are live text, drawn in whatever font the reader has; turn them into shapes with the design-logo skill's outline.mjs, or draw them as paths`,
    }));
}
