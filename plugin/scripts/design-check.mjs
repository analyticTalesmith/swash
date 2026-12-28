#!/usr/bin/env node
// Writes the quick check as one script for a page and prints its path: culori's browser build, from the plugin's
// installed packages, then design-check.js, which reads culori from the page (ADR 0021: the plugin ships only
// Swash's own code). Claude reads the file and runs its whole text in the page; its value is the report.
import { mkdtempSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { withCulori } from '../dist/page-libraries.js';

let script;
try {
  script = await withCulori(await readFile(new URL('./design-check.js', import.meta.url), 'utf8'));
} catch (error) {
  // A failed or timed-out install still loads the plugin, without its packages (ADR 0021).
  if (error?.code !== 'MODULE_NOT_FOUND') throw error;
  console.error(
    "design-check: culori is not installed in the plugin's node_modules; reinstall the Swash plugin (claude plugin install swash@swash).",
  );
  process.exit(1);
}
// A folder of its own, so no other user or session can put a file where this one is read from.
const out = join(mkdtempSync(join(tmpdir(), 'swash-design-check-')), 'design-check.js');
writeFileSync(out, script);
console.log(out);
