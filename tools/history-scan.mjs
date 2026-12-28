#!/usr/bin/env node
// `npm run scan:history`: scans every commit reachable from any branch or tag for secrets and private data,
// before the repository goes public. Slow on purpose, so it runs on demand, not in `npm run check`.
// Run it in the repository to scan. Private terms come from $SWASH_PRIVATE_TERMS or
// ~/.config/swash/private-terms.txt, as for `npm run scan`.
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { makeScanner, parseTerms } from './private-scan/lib.mjs';
import { identities, scanHistory } from './history-scan/lib.mjs';

const termsPath =
  process.env.SWASH_PRIVATE_TERMS ?? join(homedir(), '.config', 'swash', 'private-terms.txt');
const scan = makeScanner({
  home: homedir(),
  privateTerms: existsSync(termsPath) ? parseTerms(readFileSync(termsPath, 'utf8')) : [],
});

const findings = scanHistory(process.cwd(), scan);
for (const { kind, commit, where, line } of findings) {
  process.stderr.write(
    `Found: ${kind} in commit ${commit.slice(0, 12)}, ${where}${line ? `:${line}` : ''}.\n`,
  );
}
if (findings.length > 0) {
  process.stderr.write(
    `${findings.length} finding(s). The matched text is not shown on purpose. A secret is rotated, not only removed; a history rewrite is the owner's decision.\n`,
  );
  process.exit(1);
}
console.log('History scan: nothing found in any commit.');
console.log(
  `Commit authors and committers (confirm each is meant to be public): ${identities(process.cwd()).join('; ')}`,
);
