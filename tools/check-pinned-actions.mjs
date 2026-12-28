// Fails if any workflow step uses an action by tag or branch instead of a full commit SHA (scenario Q6).
import { readdirSync, readFileSync } from 'node:fs';

const dir = '.github/workflows';
const bad = [];
for (const file of readdirSync(dir).filter((f) => /\.ya?ml$/.test(f)))
  readFileSync(`${dir}/${file}`, 'utf8')
    .split('\n')
    .forEach((line, i) => {
      const m = /^\s*-?\s*uses:\s*([^\s#]+)/.exec(line);
      if (m && !m[1].startsWith('./') && !/@[0-9a-f]{40}$/.test(m[1]))
        bad.push(`${file}:${i + 1} ${m[1]}`);
    });
if (bad.length) {
  console.error(`Actions must be pinned to a commit SHA:\n${bad.join('\n')}`);
  process.exit(1);
}
console.log('All actions are pinned to commit SHAs.');
