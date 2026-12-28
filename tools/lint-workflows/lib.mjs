// Workflow lint: the pure part. It refuses the ways another person's code or text can reach a workflow's
// credentials: the triggers that give a fork's pull request the repository's secrets, text from the event
// pasted into a script, and a token with more write access than the job needs.
import { parse } from 'yaml';

const TRIGGERS = ['pull_request_target', 'workflow_run'];
// Limits: a plain pattern match, not taint tracking. A value laundered through env, step outputs or a
// composite action is not followed.
// Values an outsider chooses: the pull request's title, branch name and so on. Pasted into a shell
// script, they become commands.
const UNTRUSTED =
  /\$\{\{[^}]*\b(?:github\.(?:event\.|head_ref|base_ref|ref_name|actor)|inputs\.)[^}]*\}\}/;

const lineOf = (lines, pattern) => {
  const at = lines.findIndex((row) => pattern.test(row.replace(/#.*$/, '')));
  return at === -1 ? 1 : at + 1;
};

/**
 * @param {string} file the workflow's name, for the report
 * @param {string} text its YAML
 * @returns {{ file: string, line: number, rule: string }[]}
 */
export function lintWorkflow(file, text) {
  const workflow = parse(text) ?? {};
  const lines = text.split('\n');
  const found = [];
  const add = (line, rule) => found.push({ file, line, rule });

  const on = workflow.on ?? workflow[true] ?? {};
  const triggers = typeof on === 'string' ? [on] : Array.isArray(on) ? on : Object.keys(on);
  for (const trigger of TRIGGERS.filter((t) => triggers.includes(t))) {
    add(
      lineOf(lines, new RegExp(`\\b${trigger}\\b`)),
      `${trigger} gives a fork's code the repository's secrets`,
    );
  }

  const jobs = Object.values(workflow.jobs ?? {});
  for (const step of jobs.flatMap((job) => job.steps ?? [])) {
    for (const script of [step.run, step.with?.script]) {
      const pasted = typeof script === 'string' ? UNTRUSTED.exec(script) : null;
      if (pasted) {
        add(
          lineOf(lines, new RegExp(pasted[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))),
          'github.event value inside a script step: pass it through env instead',
        );
      }
    }
  }

  if (workflow.permissions === undefined && jobs.some((job) => job.permissions === undefined)) {
    add(1, 'no permissions block: the token gets the repository default');
  }
  const writeAll = [workflow, ...jobs].some((scope) => scope.permissions === 'write-all');
  if (writeAll) add(lineOf(lines, /permissions:\s*write-all/), 'permissions: write-all');

  return found;
}
