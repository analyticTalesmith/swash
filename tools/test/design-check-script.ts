import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import path from 'node:path';

/** The quick check as the skills get it: the file plugin/scripts/design-check.mjs writes (culori, then the check). */
export function designCheckScript(): string {
  const script = path.resolve(import.meta.dirname, '../../plugin/scripts/design-check.mjs');
  const file = execFileSync(process.execPath, [script], { encoding: 'utf8' }).trim();
  const text = readFileSync(file, 'utf8');
  rmSync(path.dirname(file), { recursive: true, force: true });
  return text;
}
