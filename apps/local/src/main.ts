#!/usr/bin/env node
// The local front door (ADR 0015): with no arguments, an MCP server on standard input and output, as the plugin
// starts it; with a tool's id, the command line; with `listen`, the wait for notes that open-review hands out. Either way, local tools work in the folder it was started in.
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { runCommand } from './cli';
import { listenForNotes } from './listen';
import { serveWhileSessionLasts } from './open-review';
import { createServer } from './server';
import { allTools } from './tools';

const root = process.cwd();
const argv = process.argv.slice(2);

if (argv.length === 0) {
  serveWhileSessionLasts(process.stdin);
  serveStdio(() => createServer(allTools, root), {
    // Standard output carries only protocol messages, so anything else goes to standard error.
    onerror: (error) => process.stderr.write(`swash-local: ${error.message}\n`),
  });
} else if (argv[0] === 'listen') process.exitCode = await listenForNotes(argv.slice(1));
else process.exitCode = await runCommand(argv, allTools, root);
