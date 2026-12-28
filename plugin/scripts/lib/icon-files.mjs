// The icon files a site needs, drawn from two square SVGs: the small drawing for tabs, and the home-screen drawing,
// whose ground runs to every edge. The sizes are the ones the platforms' own pages ask for, as the `site-identity`
// medium entry records them with their dates.
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ICO_SIZES = [16, 32, 48];
const HOME_PNGS = { 'apple-touch-icon.png': 180, 'icon-192.png': 192, 'icon-512.png': 512 };

/** An .ico file holding each PNG as it is: a header, 16 bytes to describe each picture, then the pictures. */
export function icoFile(pictures) {
  const header = Buffer.alloc(6 + pictures.length * 16);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pictures.length, 4);
  let offset = header.length;
  pictures.forEach(({ size, png }, i) => {
    const entry = 6 + i * 16;
    header[entry] = header[entry + 1] = size;
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(png.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  });
  return Buffer.concat([header, ...pictures.map(({ png }) => png)]);
}

/** Stops on a drawing that is not square: every place that shows an icon would leave bars beside it. */
function requireSquare(file) {
  const tag = /<svg\b[^>]*>/i.exec(readFileSync(file, 'utf8'))?.[0] ?? '';
  const [, , width, height] =
    /\sviewBox="([^"]+)"/
      .exec(tag)?.[1]
      .trim()
      .split(/[\s,]+/)
      .map(Number) ?? [];
  if (!(width > 0) || width !== height)
    throw new Error(`${path.basename(file)} needs a square viewBox, such as viewBox="0 0 64 64".`);
}

/** Draws every icon file into `out` with `draw(address, png, size)`, and returns what was written. */
export async function writeIcons(small, home, out, draw) {
  requireSquare(small);
  requireSquare(home);
  mkdirSync(out, { recursive: true });
  const work = mkdtempSync(path.join(tmpdir(), 'swash-icons-'));
  // Drawn through a page, so the drawing takes the size of the file whatever size it gives itself.
  const at = async (drawing, size, png) => {
    const page = path.join(work, `${path.basename(png)}.html`);
    writeFileSync(
      page,
      `<!doctype html><style>body{margin:0}img{display:block}</style><img src="${pathToFileURL(path.resolve(drawing)).href}" width="${size}" height="${size}">`,
    );
    await draw(pathToFileURL(page).href, png, size);
  };
  try {
    const parts = ICO_SIZES.map((size) => ({ size, file: path.join(work, `${size}.png`) }));
    const pngs = Object.entries(HOME_PNGS).map(([name, size]) => ({
      file: path.join(out, name),
      size,
    }));
    await Promise.all([
      ...parts.map(({ size, file }) => at(small, size, file)),
      ...pngs.map(({ size, file }) => at(home, size, file)),
    ]);
    const ico = path.join(out, 'favicon.ico');
    writeFileSync(ico, icoFile(parts.map(({ size, file }) => ({ size, png: readFileSync(file) }))));
    const svg = path.join(out, 'favicon.svg');
    if (path.resolve(small) !== svg) copyFileSync(small, svg);
    return [
      { file: ico, sizes: ICO_SIZES, from: 'small' },
      { file: svg, from: 'small' },
      ...pngs.map(({ file, size }) => ({ file, sizes: [size], from: 'home' })),
    ];
  } finally {
    rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}
