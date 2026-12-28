// Fails if a workflow in .github/workflows has a trigger or a script that lets outside code reach the
// project's credentials (scenario Q4). Runs in `npm run check`, beside `npm run pinned`.
import { readdirSync, readFileSync } from 'node:fs';
import { lintWorkflow } from './lint-workflows/lib.mjs';

const dir = '.github/workflows';
const found = readdirSync(dir)
  .filter((f) => /\.ya?ml$/.test(f))
  .flatMap((file) => lintWorkflow(file, readFileSync(`${dir}/${file}`, 'utf8')));
if (found.length) {
  console.error(
    `Unsafe workflows:\n${found.map(({ file, line, rule }) => `${file}:${line} ${rule}`).join('\n')}`,
  );
  process.exit(1);
}
console.log('Workflows are safe: no risky trigger, no pasted event value, permissions declared.');
