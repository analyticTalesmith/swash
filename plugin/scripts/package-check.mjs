#!/usr/bin/env node
// Usage: node package-check.mjs [dir]   (default: design)
// Exit 0 with a JSON summary of the package's ids; exit 1 with one line per problem.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkPackage, PACKAGE_FILES } from './lib/package-check.mjs';

const dir = process.argv[2] ?? 'design';
const files = {};
for (const name of PACKAGE_FILES) {
  try {
    files[name] = readFileSync(join(dir, name), 'utf8');
  } catch {
    // A missing file is reported by the check.
  }
}

const { problems, ...summary } = checkPackage(files);
if (problems.length > 0) {
  for (const problem of problems)
    console.log(`${join(dir, problem.split(':')[0])}${problem.slice(problem.indexOf(':'))}`);
  process.exit(1);
}
console.log(JSON.stringify(summary));
