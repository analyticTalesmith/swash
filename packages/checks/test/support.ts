// From ../prism tests/support/projects.ts at e84c223, with projects in the system temp folder, and Prism's
// `check(input, { files, rules, media })` and `verify` run through the tools' public `run`, as a front door runs
// them: the input parsed by the tool's schema, the project as the start folder.
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  SwashJson,
  projectDesignMd,
  projectMaps,
  projectTokens,
  type Knowledge,
  type Rule,
} from '@swash/design';
import { shippedCorpus, type Canvas } from '@swash/knowledge';
import { afterAll } from 'vitest';
import { checkTool, verifyTool } from '../src';
import { NoBrowserError } from '../src/render/playwright';
import type { Evidence } from '../src/schemas/evidence';
import type { RenderPlan } from '../src/schemas/renderPlan';
import type { Verdict } from '../src/schemas/verdict';
import type { Verified } from '../src/verify/verify';

export const REPO = path.resolve(import.meta.dirname, '../../..');
const made: string[] = [];

afterAll(() => {
  for (const folder of made.splice(0))
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

/** A throwaway project folder holding `files`. */
export function makeProject(files: Record<string, string> = {}): string {
  const root = mkdtempSync(path.join(tmpdir(), 'swash-checks-'));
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

/** Stands in for Prism's openProject: the tools open the project themselves, from the folder they run in. */
export async function openProject(root: string): Promise<string> {
  return root;
}

type Medium = { id: string; canvases: Canvas[] };
interface Collaborators {
  files: string;
  rules: readonly Rule[];
  media: readonly Medium[];
  render?: (plan: RenderPlan) => Promise<Evidence[]>;
}

/** A computer where no browser starts, so `verify` judges the evidence a test gives it. */
export const noBrowser = (): Promise<Evidence[]> => Promise.reject(new NoBrowserError());

/** The shipped knowledge, with `media` (when any) in place of its media, as Prism's tests gave them. */
function knowledgeWith(media: readonly Medium[]): () => Knowledge {
  if (!media.length) return shippedCorpus;
  const corpus = shippedCorpus();
  const shipped = (m: Medium) =>
    corpus.find(
      (entry) =>
        entry.kind === 'medium' &&
        entry.id === m.id &&
        JSON.stringify(entry.canvases) === JSON.stringify(m.canvases),
    );
  return () => [
    ...corpus.filter((entry) => entry.kind !== 'medium'),
    ...media.map(
      (m) =>
        shipped(m) ?? {
          kind: 'medium' as const,
          id: m.id,
          canvases: m.canvases,
        },
    ),
  ];
}

/** Prism's check, through the check tool; every finding on its own unless the input asks for grouping. */
export async function check(
  input: object,
  { files, rules, media }: Collaborators,
): Promise<Verdict> {
  const tool = checkTool({ shipped: async () => [...rules], knowledge: knowledgeWith(media) });
  return (await tool.run(tool.input.parse({ detail: 'all', ...input }), files)) as Verdict;
}

/**
 * Prism's verify, through the verify tool; a test's `render` stands in for the browser. Every finding on its own
 * unless the input asks for grouping.
 */
export async function verify(
  input: object,
  { files, rules, media, render }: Collaborators,
): Promise<Verified> {
  const tool = verifyTool({
    shipped: async () => [...rules],
    knowledge: knowledgeWith(media),
    ...(render ? { render: (_root: string, plan: RenderPlan) => render(plan) } : {}),
  });
  return (await tool.run(tool.input.parse({ detail: 'all', ...input }), files)) as Verified;
}

/**
 * Writes the token projection (CSS, resolver, theme files) as the system module's project tool will, from
 * the project's design/tokens and settings. Stands in for Prism's `project` in the scenarios that need a
 * projected project.
 */
export function projectInto(root: string): void {
  const tokens = path.join(root, 'design/tokens');
  const tokenFiles = readdirSync(tokens, { recursive: true, encoding: 'utf8' })
    .map((file) => `design/tokens/${file.replaceAll('\\', '/')}`)
    .filter((file) => file.endsWith('.json'))
    .map((file) => ({
      file,
      data: JSON.parse(readFileSync(path.join(root, file), 'utf8')) as unknown,
    }));
  const settingsFile = path.join(root, 'design/swash.json');
  const settings = existsSync(settingsFile)
    ? SwashJson.parse(JSON.parse(readFileSync(settingsFile, 'utf8')))
    : {};
  const componentsDir = path.join(root, 'design/components');
  const componentFiles = existsSync(componentsDir)
    ? readdirSync(componentsDir)
        .filter((file) => file.endsWith('.md'))
        .map((file) => ({
          file: `design/components/${file}`,
          text: readFileSync(path.join(componentsDir, file), 'utf8'),
        }))
    : [];
  writeFiles(
    root,
    Object.fromEntries([
      ...projectTokens(tokenFiles, settings),
      ...projectMaps(tokenFiles, componentFiles, settings),
      ...projectDesignMd(tokenFiles, componentFiles, {}),
    ]),
  );
}
