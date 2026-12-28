import { parseArgs } from 'node:util';
import type { ToolDefinition } from '@swash/registry';
import { runTool } from './tools';

/** A mistake in the call itself; it ends with exit code 2 and the usage. */
class UsageError extends Error {}

const usage = (tools: ToolDefinition[]) =>
  [
    'Usage: swash-local                          serve every tool over MCP on standard input and output',
    '       swash-local <tool> [--input <json>] [--fail-on-findings]',
    '                                           run one tool in this folder and print its result as JSON;',
    '                                           with --fail-on-findings, exit 3 when the result has findings',
    '       swash-local listen <port> <key>       wait for notes from the page open-review opened',
    `Tools: ${tools.map((t) => t.id).join(', ')}`,
  ].join('\n');

function parse(
  argv: string[],
  tools: ToolDefinition[],
): { tool: ToolDefinition; input: unknown; failOnFindings: boolean } {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: { input: { type: 'string' }, 'fail-on-findings': { type: 'boolean' } },
    });
  } catch (error) {
    throw new UsageError((error as Error).message);
  }
  const { values, positionals } = parsed;
  if (positionals.length !== 1)
    throw new UsageError(
      `Give one tool, then its input as JSON after --input, such as --input '{"query":"forms"}'.`,
    );
  const tool = tools.find((t) => t.id === positionals[0]);
  if (!tool) throw new UsageError(`No tool "${positionals[0]}".`);
  let raw: unknown = {};
  if (values.input !== undefined)
    try {
      raw = JSON.parse(values.input);
    } catch {
      throw new UsageError('--input: give the input as valid JSON.');
    }
  const input = tool.input.safeParse(raw);
  if (!input.success)
    throw new UsageError(
      input.error.issues.map((i) => `${i.path.join('.') || 'input'}: ${i.message}`).join('\n'),
    );
  return { tool, input: input.data, failOnFindings: values['fail-on-findings'] === true };
}

/** Runs one command line call in `root` and returns its exit code: 0 done, 1 the tool failed, 2 a usage error,
 * 3 done but the result has findings and --fail-on-findings was given (so a hook or CI job can stop on them). */
export async function runCommand(
  argv: string[],
  tools: ToolDefinition[],
  root: string,
): Promise<number> {
  try {
    const { tool, input, failOnFindings } = parse(argv, tools);
    const result = await runTool(tool, input, root);
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    return failOnFindings && (result as { result?: unknown }).result === 'findings' ? 3 : 0;
  } catch (error) {
    if (error instanceof UsageError) {
      process.stderr.write(`${error.message}\n${usage(tools)}\n`);
      return 2;
    }
    process.stderr.write(
      `swash-local: ${error instanceof Error ? error.message : String(error)}\n`,
    );
    return 1;
  }
}
