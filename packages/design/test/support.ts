// From ../prism tests/support/projects.ts at e84c223, with projects in the system temp folder.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, expect } from 'vitest';
import { DesignFolderError, validateDesignTool } from '../src';

export const REPO = path.resolve(import.meta.dirname, '../../..');
const made: string[] = [];

afterAll(() => {
  for (const folder of made.splice(0)) rmSync(folder, { recursive: true, force: true });
});

/** A throwaway project folder holding `files`. */
export function makeProject(files: Record<string, string> = {}): string {
  const root = mkdtempSync(path.join(tmpdir(), 'swash-design-'));
  made.push(root);
  writeFiles(root, files);
  return root;
}

/** Writes files under a folder, making it and its subfolders as needed. */
export function writeFiles(root: string, files: Record<string, string>): void {
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), text);
  }
}

export type Problem = { file: string; field: string; message: string };
export type Validation =
  | {
      valid: true;
      note?: string;
      read: { file: string; format: string }[];
      skipped: { file: string; reason: string }[];
      rules: { id: string; tier: string; layer: string; off?: string }[];
    }
  | { valid: false; problems: Problem[] };

const tool = validateDesignTool();

/**
 * Runs the validate-design tool as a front door would: input parsed by its schema, the project as the start
 * folder, asking for the rule list. An invalid folder fails with a DesignFolderError; this returns its problems.
 */
export async function validate(project: string, paths?: string[]): Promise<Validation> {
  try {
    const result = (await tool.run(
      tool.input.parse({ ...(paths ? { paths } : {}), listRules: true }),
      project,
    )) as Omit<Extract<Validation, { valid: true }>, 'valid'>;
    return { valid: true, ...result };
  } catch (error) {
    expect(error).toBeInstanceOf(DesignFolderError);
    return { valid: false, problems: [...(error as DesignFolderError).problems] };
  }
}

/** The problems of a validation that must have failed. */
export function problemsOf(result: Validation): Problem[] {
  expect(result.valid, 'the folder should have problems').toBe(false);
  return result.valid ? [] : result.problems;
}

/** The message of the problem at `file` and `field`; fails when there is none. */
export function problemAt(result: Validation, file: string, field: string): string {
  const problems = problemsOf(result);
  const found = problems.find((p) => p.file === file && p.field === field);
  const listing = problems.map((p) => `${p.file}: ${p.field}: ${p.message}`).join('\n');
  expect(found, `no problem at ${file}: ${field} in\n${listing}`).toBeDefined();
  return found?.message ?? '';
}
