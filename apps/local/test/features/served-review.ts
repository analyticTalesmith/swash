// A project with a review page to serve, and requests to it as a browser or anything else could make them.
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { request } from 'node:http';
import path from 'node:path';
import { allTools, runTool } from '../../src/tools';
import { BUNDLE, makeProject } from '../support';

/** A project whose home page has this body, with its review page written. */
export async function reviewed(body = '<h1>Keep the bottle</h1>'): Promise<string> {
  const root = makeProject({
    'design/swash.json': JSON.stringify({
      media: ['web'],
      pages: [{ id: 'home', title: 'Home', file: 'index.html' }],
    }),
    'index.html': `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Home</title><link rel="stylesheet" href="site.css"></head><body><main>${body}<a href="plans.html">Plans</a><img src=".env" alt=""></main></body></html>`,
    'site.css': 'main { background: url("img/a%20bottle.svg"); }',
    'img/a bottle.svg': '<svg xmlns="http://www.w3.org/2000/svg"/>',
    'plans.html': '<h1>Not on the board</h1>',
    '.env': 'KEY=not-for-any-page',
  });
  const board = allTools.find((tool) => tool.id === 'board');
  if (board) await runTool(board, {}, root);
  return root;
}

export const someNotes = (note = 'Make the heading shorter.') =>
  JSON.stringify({
    saved: '2026-12-23T10:00:00',
    choices: [],
    notes: [{ brandKit: true, element: 'Heading: Color', width: 1280, note }],
  });

/** What each file in the project's inbox holds, oldest first. */
export function files(root: string): { notes: { note: string }[] }[] {
  const folder = path.join(root, 'design/feedback/inbox');
  if (!existsSync(folder)) return [];
  return readdirSync(folder)
    .sort()
    .map((name) => JSON.parse(readFileSync(path.join(folder, name), 'utf8')));
}
/** The words of every note in the project's inbox, oldest first. */
export const inbox = (root: string): string[] =>
  files(root).flatMap((file) => file.notes.map((note) => note.note));

/** One request, with any headers at all, which a browser's own fetch would not allow. */
export function ask(
  address: string,
  method = 'GET',
  headers: Record<string, string> = {},
  body = '',
): Promise<{ status: number; text: string }> {
  return new Promise((resolve, reject) => {
    const asked = request(address, { method, headers }, (response) => {
      let text = '';
      response.setEncoding('utf8');
      response.on('data', (chunk: string) => (text += chunk));
      response.on('end', () => resolve({ status: response.statusCode ?? 0, text }));
    });
    asked.on('error', reject);
    asked.end(body);
  });
}

/** The page's own origin and secret, from the address the person is given. */
export function partsOf(address: string): { origin: string; key: string } {
  const { origin, hash } = new URL(address);
  return { origin, key: hash.replace('#key=', '') };
}

/** `swash-local listen`, as Claude runs it in the background. */
export function startListening({ port, key }: { port: number; key: string }) {
  const child = spawn(process.execPath, [BUNDLE, 'listen', String(port), key], { stdio: 'pipe' });
  let out = '';
  child.stdout.on('data', (chunk: Buffer) => (out += chunk.toString()));
  child.stderr.on('data', (chunk: Buffer) => (out += chunk.toString()));
  const ended = new Promise<{ code: number | null; out: string }>((resolve) =>
    child.on('close', (code) => resolve({ code, out })),
  );
  return { child, ended };
}
