import { describe, expect, it } from 'vitest';
// @ts-expect-error: plain ESM tool without type declarations
import { lintWorkflow } from '../lint-workflows/lib.mjs';

const workflow = (
  on: string,
  body = '      - run: echo hi',
  top = 'permissions:\n  contents: read',
) => `name: w\non: ${on}\n${top}\njobs:\n  a:\n    runs-on: ubuntu-latest\n    steps:\n${body}\n`;
const rules = (text: string) => lintWorkflow('w.yml', text).map((f: { rule: string }) => f.rule);

describe('workflow lint', () => {
  it('passes a plain pull_request workflow with read-only permissions', () => {
    expect(lintWorkflow('w.yml', workflow('pull_request'))).toEqual([]);
  });

  it('ignores a risky trigger named only in a comment', () => {
    expect(
      lintWorkflow('w.yml', `# never pull_request_target\n${workflow('pull_request')}`),
    ).toEqual([]);
  });

  it('refuses pull_request_target and workflow_run in every spelling of `on`', () => {
    expect(rules(workflow('pull_request_target'))).toHaveLength(1);
    expect(rules(workflow('[push, workflow_run]'))).toHaveLength(1);
    expect(rules(workflow('\n  workflow_run:\n    workflows: [ci]'))).toHaveLength(1);
  });

  it('refuses event values and branch names pasted into a run step', () => {
    for (const value of [
      'github.event.pull_request.title',
      'github.head_ref',
      'github.event.comment.body',
    ]) {
      expect(rules(workflow('pull_request', `      - run: echo "\${{ ${value} }}"`))).toHaveLength(
        1,
      );
    }
  });

  it('allows the same value passed through env', () => {
    const body =
      '      - run: echo "$TITLE"\n        env:\n          TITLE: ${{ github.event.pull_request.title }}';
    expect(rules(workflow('pull_request', body))).toEqual([]);
  });

  it('refuses write-all and a missing permissions block', () => {
    expect(rules(workflow('pull_request', undefined, 'permissions: write-all'))).toHaveLength(1);
    expect(rules(workflow('pull_request', undefined, ''))).toHaveLength(1);
  });

  it('accepts permissions declared on every job instead of the workflow', () => {
    const text =
      'on: push\njobs:\n  a:\n    permissions:\n      contents: read\n    runs-on: x\n    steps:\n      - run: echo\n';
    expect(lintWorkflow('w.yml', text)).toEqual([]);
  });

  it('refuses a pasted value in a github-script step and other outsider-chosen values', () => {
    const script =
      '      - uses: actions/github-script@v7\n        with:\n          script: console.log("${{ github.event.issue.title }}")';
    expect(rules(workflow('pull_request', script))).toHaveLength(1);
    for (const value of ['github.base_ref', 'github.ref_name', 'github.actor', 'inputs.name']) {
      expect(rules(workflow('pull_request', `      - run: echo "\${{ ${value} }}"`))).toHaveLength(
        1,
      );
    }
  });

  it('refuses write-all on a job, and a permissions block on only some jobs', () => {
    const job =
      'on: push\njobs:\n  a:\n    permissions: write-all\n    runs-on: x\n    steps:\n      - run: echo\n';
    expect(rules(job)).toHaveLength(1);
    const some =
      'on: push\njobs:\n  a:\n    permissions: read-all\n    runs-on: x\n    steps:\n      - run: echo\n  b:\n    runs-on: x\n    steps:\n      - run: echo\n';
    expect(rules(some)).toHaveLength(1);
  });
});
