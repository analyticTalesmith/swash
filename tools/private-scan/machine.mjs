// The scanner as this computer sets it up: its home folder, and the personal terms kept outside the repo.

import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { makeScanner, parseTerms } from './lib.mjs';

export function machineScanner() {
  const termsPath =
    process.env.SWASH_PRIVATE_TERMS ?? join(homedir(), '.config', 'swash', 'private-terms.txt');
  return makeScanner({
    home: homedir(),
    privateTerms: existsSync(termsPath) ? parseTerms(readFileSync(termsPath, 'utf8')) : [],
  });
}
