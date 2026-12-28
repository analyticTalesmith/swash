// From ../prism src/data/projectFiles.ts at e84c223.
import { constants } from 'node:fs';
import {
  access,
  lstat,
  mkdir,
  readdir,
  rmdir,
  readFile,
  realpath,
  stat,
  unlink,
  writeFile,
} from 'node:fs/promises';
import path from 'node:path';
import { DESIGN_FILE, MAP_FILE, REVIEW_FILE, TUNE_FILE } from './generatedFiles';
import { DesignError } from '../errors';

/** Folders that never hold design source; out of scope and never listed. */
const NEVER_SCANNED = new Set(['node_modules', '.git', 'dist']);

export interface ListedFile {
  /** Relative to the project root, with forward slashes. */
  file: string;
  /** Set when the file is in scope but cannot be read. */
  unreadable?: string;
}

/** Where a path inside the project leads, or why it was refused. */
type Location =
  | {
      kind: 'file' | 'folder';
      /** Where it really is once links are followed, relative to the project root. */
      real: string;
    }
  | { refused: 'outside the project' | 'links outside the project' | 'does not exist' };

/** File access contained to one project: nothing outside its root is listed or read. */
export interface ProjectFiles {
  list(paths?: readonly string[]): Promise<ListedFile[]>;
  read(file: string): Promise<string>;
  readBytes(file: string): Promise<Buffer>;
  locate(requested: string): Promise<Location>;
  checkGenerated(file: string): Promise<void>;
  write(file: string, text: string): Promise<void>;
  remove(file: string): Promise<void>;
  writeDesign?(file: string, data: string | Uint8Array): Promise<void>;
  removeDesign?(file: string): Promise<void>;
  /**
   * Whether `writeSource` would take the file, so a run that writes several can stop before the first. It puts back
   * the project's own files: none outside it, hidden or in design/, whatever a link calls it.
   */
  checkSource(file: string): Promise<void>;
  writeSource(file: string, data: Uint8Array): Promise<void>;
}

export async function openProject(project: string): Promise<ProjectFiles> {
  if (!path.isAbsolute(project)) {
    throw new DesignError(
      `The project path "${project}" is relative; give the absolute path to the project folder.`,
    );
  }
  const resolved = path.resolve(project);
  if (path.parse(resolved).root === resolved) {
    throw new DesignError(
      `The project path "${project}" is a file system root, and a root cannot be a project; give the project's own folder.`,
    );
  }
  const info = await stat(resolved).catch(() => undefined);
  if (!info) throw new DesignError(`The project folder "${project}" does not exist.`);
  if (!info.isDirectory()) throw new DesignError(`The project path "${project}" is not a folder.`);
  return projectFiles(await realpath(resolved));
}

function projectFiles(root: string): ProjectFiles {
  const isInside = (target: string): boolean => {
    const relative = path.relative(root, target);
    return (
      relative === '' ||
      (relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative))
    );
  };
  const toRelative = (target: string): string =>
    path.relative(root, target).split(path.sep).join('/');

  const place = async (
    requested: string,
  ): Promise<{ real: string } | Extract<Location, { refused: string }>> => {
    const target = path.resolve(root, requested);
    if (!isInside(target)) return { refused: 'outside the project' };
    const real = await realpath(target).catch(() => undefined);
    if (real === undefined) return { refused: 'does not exist' };
    if (!isInside(real)) return { refused: 'links outside the project' };
    return { real };
  };

  const resolveInside = async (requested: string): Promise<string> => {
    const placed = await place(requested);
    if ('real' in placed) return placed.real;
    const sentences = {
      'outside the project': 'is outside the project, so it was not read',
      'links outside the project': 'links outside the project, so it was not read',
      'does not exist': 'does not exist in the project',
    };
    throw new DesignError(`The path "${requested}" ${sentences[placed.refused]}.`);
  };

  const walk = async (folder: string, out: ListedFile[]): Promise<void> => {
    for (const entry of await readdir(folder, { withFileTypes: true })) {
      const full = path.join(folder, entry.name);
      if (entry.isDirectory()) {
        if (!NEVER_SCANNED.has(entry.name)) await walk(full, out);
      } else if (entry.isFile()) {
        out.push({ file: toRelative(full) });
      } else if (entry.isSymbolicLink()) {
        out.push({ file: toRelative(full), unreadable: await describeLink(full) });
      }
    }
  };

  const describeLink = async (link: string): Promise<string | undefined> => {
    const real = await realpath(link).catch(() => undefined);
    if (real === undefined) return 'the link is broken';
    if (!isInside(real)) return 'the link points outside the project';
    return (await stat(real)).isFile() ? undefined : 'links to folders are not followed';
  };

  /** Where a write to `target` would land: a link on the way counts, though the file itself isn't there yet. */
  const whereItLands = async (target: string): Promise<string> => {
    const real = await realpath(target).catch(() => undefined);
    if (real !== undefined) return real;
    const parent = path.dirname(target);
    return parent === target
      ? target
      : path.join(await whereItLands(parent), path.basename(target));
  };

  const checkGenerated = async (file: string, design = false, source = false): Promise<void> => {
    const folder =
      design || source
        ? ''
        : file.replaceAll('\\', '/').startsWith('design/work/')
          ? 'work'
          : file === 'design/board/index.html' ||
              TUNE_FILE.test(file) ||
              REVIEW_FILE.test(file) ||
              /^design\/board\/stress\/[^/]+\/(?:long|empty|translated|rtl)\.html$/.test(file)
            ? 'board'
            : MAP_FILE.test(file)
              ? 'maps'
              : 'css';
    // DESIGN.md is the one generated file outside design/: it is held to the project root instead.
    const rootFile = source || file === DESIGN_FILE;
    const css = rootFile ? root : path.join(root, 'design', folder);
    const where = rootFile ? 'the project' : `design/${folder}`;
    const target = path.resolve(root, file);
    const relative = path.relative(css, target);
    if (
      !relative ||
      relative === '..' ||
      relative.startsWith(`..${path.sep}`) ||
      path.isAbsolute(relative)
    )
      throw new DesignError(`The path "${file}" is outside ${where}.`);
    let current = path.dirname(target);
    for (;;) {
      const real = await realpath(current).catch(() => undefined);
      if (real !== undefined) {
        const underCss = path.relative(css, current);
        const realUnderCss = path.relative(css, real);
        const currentIsInCss =
          !underCss.startsWith(`..${path.sep}`) && underCss !== '..' && !path.isAbsolute(underCss);
        const realIsInCss =
          !realUnderCss.startsWith(`..${path.sep}`) &&
          realUnderCss !== '..' &&
          !path.isAbsolute(realUnderCss);
        if (currentIsInCss ? !realIsInCss : real !== current)
          throw new DesignError(`The path "${file}" links outside ${where}.`);
        break;
      }
      const entry = await lstat(current).catch(() => undefined);
      if (entry) throw new DesignError(`The path "${file}" is a broken link.`);
      const next = path.dirname(current);
      if (next === current) throw new DesignError(`The path "${file}" is outside ${where}.`);
      current = next;
    }
    const entry = await lstat(target).catch(() => undefined);
    if (entry) {
      const real = await realpath(target).catch(() => undefined);
      if (real === undefined) throw new DesignError(`The path "${file}" is a broken link.`);
      const inside = path.relative(css, real);
      if (
        !inside ||
        inside === '..' ||
        inside.startsWith(`..${path.sep}`) ||
        path.isAbsolute(inside)
      )
        throw new DesignError(`The path "${file}" links outside ${where}.`);
    }
  };

  const checkSource = async (file: string): Promise<void> => {
    const target = path.resolve(root, file);
    await checkGenerated(file, false, true);
    for (const name of [toRelative(target), toRelative(await whereItLands(target))]) {
      if (name.split('/').some((part) => part.startsWith('.')))
        throw new DesignError(`The path "${file}" is a hidden file, so it was not written.`);
      // design/work/ holds pages; the rest of design/ is the system and Swash's own records.
      if (/^design\/(?!work\/)/i.test(name))
        throw new DesignError(`The path "${file}" is in design/, so it was not written.`);
    }
    if (await lstat(target).catch(() => undefined))
      await access(target, constants.W_OK).catch(() => {
        throw new DesignError(`The file "${file}" cannot be written.`);
      });
  };

  return {
    checkSource,
    async list(paths = ['.']) {
      const found = new Map<string, ListedFile>();
      for (const requested of paths) {
        const real = await resolveInside(requested);
        const listed: ListedFile[] = [];
        if ((await lstat(real)).isDirectory()) await walk(real, listed);
        else listed.push({ file: toRelative(real) });
        for (const item of listed) found.set(item.file, item);
      }
      return [...found.values()].sort((a, b) => compareText(a.file, b.file));
    },
    async read(file) {
      return readFile(await resolveInside(file), 'utf8');
    },
    async readBytes(file) {
      return readFile(await resolveInside(file));
    },
    async writeSource(file, data) {
      const target = path.resolve(root, file);
      await checkSource(file);
      await mkdir(path.dirname(target), { recursive: true });
      await checkSource(file);
      await writeFile(target, data);
    },
    async checkGenerated(file) {
      await checkGenerated(file);
    },
    async write(file, text) {
      await checkGenerated(file);
      const target = path.resolve(root, file);
      await mkdir(path.dirname(target), { recursive: true });
      await checkGenerated(file);
      await writeFile(target, text, 'utf8');
    },
    async remove(file) {
      await checkGenerated(file);
      await unlink(path.resolve(root, file));
      if (/^design\/board\/stress\/[^/]+\//.test(file))
        await rmdir(path.dirname(path.resolve(root, file))).catch(() => undefined);
    },
    async writeDesign(file, data) {
      await checkGenerated(file, true);
      const target = path.resolve(root, file);
      await mkdir(path.dirname(target), { recursive: true });
      await checkGenerated(file, true);
      await writeFile(target, data, 'utf8');
    },
    async removeDesign(file) {
      await checkGenerated(file, true);
      await unlink(path.resolve(root, file));
    },
    async locate(requested) {
      const placed = await place(requested);
      if (!('real' in placed)) return placed;
      const kind = (await stat(placed.real)).isDirectory() ? 'folder' : 'file';
      return { kind, real: toRelative(placed.real) };
    },
  };
}

/** Compares by code unit, so order never depends on the machine's locale. */
export function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
