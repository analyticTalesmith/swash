import { statSync } from 'node:fs';

/** Whether a path is a file. A folder exists too, and a browser prints its listing, so existsSync is not enough. */
export function isFile(file) {
  return statSync(file, { throwIfNoEntry: false })?.isFile() ?? false;
}
