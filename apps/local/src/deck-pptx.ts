// Writes a deck's model as a PowerPoint file (ADR 0018). The model comes from the browser, measured by
// plugin/scripts/lib/deck-model.js and passed on by plugin/scripts/export-deck.mjs; this file holds no browser code.
// It is compiled into plugin/dist/deck-pptx.js without pptxgenjs and jszip, which install from npm with the plugin
// (ADR 0021).
import JSZip from 'jszip';
import PptxGenJS from 'pptxgenjs';
import { z } from 'zod';

// One inch is 144 slide pixels: the 1920 by 1080 canvas becomes the 13.33 by 7.5 inch widescreen slide, and a
// pixel of type becomes half a point.
const PX_PER_INCH = 144;
const POINTS_PER_PX = 0.5;

const colour = z.string().regex(/^[0-9A-F]{6}$/);
const box = { x: z.number(), y: z.number(), w: z.number(), h: z.number() };

const run = z.union([
  z.object({ lineBreak: z.literal(true) }),
  z.object({
    text: z.string(),
    font: z.string(),
    size: z.number(),
    bold: z.boolean(),
    italic: z.boolean(),
    underline: z.boolean(),
    color: colour,
    alpha: z.number(),
    spacing: z.number(),
  }),
]);

const item = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('text'),
    ...box,
    align: z.enum(['left', 'right', 'center', 'justify']),
    lineHeight: z.number().nullable(),
    oneLine: z.boolean(),
    runs: z.array(run),
  }),
  z.object({
    kind: z.literal('box'),
    ...box,
    fill: z.object({ color: colour, alpha: z.number() }).nullable(),
    line: z.object({ color: colour, width: z.number() }).nullable(),
  }),
  // The image's bytes, read by the caller from where the page found them.
  z.object({ kind: z.literal('image'), ...box, data: z.string(), alt: z.string() }),
]);

export const deckModel = z.object({
  canvas: z.object({ width: z.number(), height: z.number() }),
  theme: z.object({
    headFont: z.string(),
    bodyFont: z.string(),
    colours: z.array(colour),
    ink: colour,
  }),
  slides: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      background: colour,
      notes: z.string(),
      // Set when the slide is a picture: why, and the picture as a PNG in base64.
      picture: z.object({ reason: z.string(), png: z.string() }).nullable(),
      items: z.array(item),
    }),
  ),
});
export type DeckModel = z.infer<typeof deckModel>;

const inches = (px: number) => px / PX_PER_INCH;

const luminance = (hex: string) => {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};

/**
 * Puts the kit's colours into the file's theme, which pptxgenjs writes as Office's own: the darker of the ground
 * and the ink is the theme's dark, the lighter its light, and the rest of the kit fills the other slots in order.
 */
async function themeColours(file: Buffer, model: DeckModel, ground: string): Promise<Buffer> {
  const [dark, light] = [ground, model.theme.ink].sort((a, b) => luminance(a) - luminance(b)) as [
    string,
    string,
  ];
  const rest = model.theme.colours.filter((c) => c !== dark && c !== light);
  const slots = ['dk2', 'lt2', 'accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6'];
  const picks: Record<string, string> = { dk1: dark, lt1: light };
  // A kit with fewer colours than slots repeats them, so no slot keeps Office's blue.
  slots.forEach((slot, i) => {
    if (rest.length) picks[slot] = rest[i % rest.length]!;
  });
  if (rest.length) {
    picks.hlink = picks.accent1!;
    picks.folHlink = picks.accent2 ?? picks.accent1!;
  }
  const zip = await JSZip.loadAsync(file);
  const theme = zip.file('ppt/theme/theme1.xml')!;
  let xml = await theme.async('string');
  for (const [slot, value] of Object.entries(picks))
    xml = xml.replace(
      new RegExp(`<a:${slot}>.*?</a:${slot}>`),
      `<a:${slot}><a:srgbClr val="${value}"/></a:${slot}>`,
    );
  zip.file('ppt/theme/theme1.xml', xml);
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}

/** The runs of a text box as pptxgenjs writes them: a line break ends the run before it. */
function textRuns(
  runs: Extract<z.infer<typeof item>, { kind: 'text' }>['runs'],
): PptxGenJS.TextProps[] {
  const out: PptxGenJS.TextProps[] = [];
  for (const r of runs) {
    if ('lineBreak' in r) {
      const last = out.at(-1);
      if (last) last.options!.breakLine = true;
      continue;
    }
    out.push({
      text: r.text,
      options: {
        fontFace: r.font,
        fontSize: r.size * POINTS_PER_PX,
        bold: r.bold,
        italic: r.italic,
        underline: r.underline ? { style: 'sng' } : undefined,
        color: r.color,
        transparency: Math.round((1 - r.alpha) * 100),
        charSpacing: r.spacing * POINTS_PER_PX,
      },
    });
  }
  return out;
}

/** What the export tells the person: how many slides are text and which are pictures, and why. */
export function exportReport(model: DeckModel): string[] {
  const pictures = model.slides.filter((s) => s.picture);
  return [
    `${model.slides.length} slides: ${model.slides.length - pictures.length} as editable text and shapes, ${pictures.length} as pictures`,
    ...pictures.map((s) => `Exported as a picture: ${s.id} (${s.picture!.reason})`),
  ];
}

export async function buildPptx(input: unknown): Promise<Buffer> {
  const model = deckModel.parse(input);
  const pptx = new PptxGenJS();
  pptx.defineLayout({
    name: 'deck',
    width: inches(model.canvas.width),
    height: inches(model.canvas.height),
  });
  pptx.layout = 'deck';
  pptx.theme = { headFontFace: model.theme.headFont, bodyFontFace: model.theme.bodyFont };

  for (const source of model.slides) {
    const slide = pptx.addSlide();
    slide.background = { color: source.background };
    if (source.notes) slide.addNotes(source.notes);
    if (source.picture) {
      slide.addImage({
        data: `image/png;base64,${source.picture.png}`,
        x: 0,
        y: 0,
        w: inches(model.canvas.width),
        h: inches(model.canvas.height),
        altText: source.title,
      });
      continue;
    }
    for (const part of source.items) {
      const place = { x: inches(part.x), y: inches(part.y), w: inches(part.w), h: inches(part.h) };
      if (part.kind === 'box') {
        slide.addShape('rect', {
          ...place,
          fill: part.fill
            ? { color: part.fill.color, transparency: Math.round((1 - part.fill.alpha) * 100) }
            : { type: 'none' },
          line: part.line
            ? { color: part.line.color, width: part.line.width * POINTS_PER_PX }
            : { type: 'none' },
        });
      } else if (part.kind === 'image') {
        slide.addImage({ data: part.data, ...place, altText: part.alt });
      } else {
        slide.addText(textRuns(part.runs), {
          ...place,
          align: part.align,
          valign: 'top',
          margin: 0,
          // A line that fits its box in the browser stays one line, whatever the font does here.
          wrap: !part.oneLine,
          ...(part.lineHeight ? { lineSpacing: part.lineHeight * POINTS_PER_PX } : {}),
        });
      }
    }
  }
  const file = (await pptx.write({ outputType: 'nodebuffer' })) as Buffer;
  return themeColours(file, model, model.slides[0]?.background ?? model.theme.ink);
}
