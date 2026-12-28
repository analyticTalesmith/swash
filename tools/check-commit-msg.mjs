#!/usr/bin/env node
// Checks a commit message's first line is a conventional commit (run by the commit-msg hook).
import { readFileSync } from 'node:fs';
import { checkCommitHeader } from './private-scan/lib.mjs';

const reason = checkCommitHeader(readFileSync(process.argv[2], 'utf8'));
if (reason) {
  process.stderr.write(`commit-msg: refused, ${reason}.\n`);
  process.exit(1);
}
