import { spawnSync } from 'node:child_process';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { afterAll, expect, vi } from 'vitest';
import { allTools } from '../../../apps/local/src/tools';

const REPO = path.resolve(import.meta.dirname, '../../..');
const feature = await loadFeature(path.join(REPO, 'specs/features/clean-install.feature'));
// Claude Code gives a plugin's install 60 seconds (ADR 0021).
const INSTALL_LIMIT_MS = 60_000;

// This file's own budget: it installs packages from npm and starts the server from a copy three times.
vi.setConfig({ testTimeout: 120_000 });

// One sandbox for the run: the plugin copy, the projects, and a home and temporary folder for the server, so a
// write anywhere but the project shows up in the sandbox.
const sandbox = mkdtempSync(path.join(tmpdir(), 'swash-clean-install-'));
afterAll(() => rmSync(sandbox, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }));

/** Copies only the plugin folder, as the marketplace's `source` names it, without any local node_modules. */
function copyPlugin(): string {
  const { plugins } = JSON.parse(
    readFileSync(path.join(REPO, '.claude-plugin/marketplace.json'), 'utf8'),
  ) as { plugins: { name: string; source: string }[] };
  const source = path.join(REPO, plugins.find((p) => p.name === 'swash')!.source);
  const copy = path.join(sandbox, 'plugin');
  cpSync(source, copy, {
    recursive: true,
    filter: (from) => !path.relative(source, from).split(path.sep).includes('node_modules'),
  });
  return copy;
}

/** Installs the copy's dependencies as Claude Code does: from the lockfile, published packages, no scripts. */
function install(copy: string): { ms: number; status: number | null; output: string } {
  const started = Date.now();
  // npm is a .cmd on Windows, which only a shell runs; one command string, as the arguments are fixed.
  const run = spawnSync('npm ci --omit=dev --ignore-scripts --no-audit --no-fund', {
    cwd: copy,
    encoding: 'utf8',
    shell: true,
  });
  return { ms: Date.now() - started, status: run.status, output: run.stdout + run.stderr };
}

function emptyProject(name: string): string {
  const project = path.join(sandbox, name);
  mkdirSync(project);
  return project;
}

/** Starts the server in `project` exactly as the copy's connector file says, with `env` added to its few variables. */
async function connect(
  copy: string,
  project: string,
  env: Record<string, string> = {},
): Promise<Client> {
  const { mcpServers } = JSON.parse(readFileSync(path.join(copy, '.mcp.json'), 'utf8')) as {
    mcpServers: Record<string, { command: string; args: string[] }>;
  };
  const server = mcpServers['swash-local']!;
  const home = path.join(sandbox, 'home');
  mkdirSync(home, { recursive: true });
  const client = new Client({ name: 'clean-install', version: '0.0.0' });
  await client.connect(
    new StdioClientTransport({
      command: server.command,
      args: server.args.map((arg) => arg.replaceAll('${CLAUDE_PLUGIN_ROOT}', copy)),
      cwd: project,
      env: {
        PATH: process.env.PATH ?? '',
        HOME: home,
        USERPROFILE: home,
        TMPDIR: home,
        TEMP: home,
        TMP: home,
        ...env,
      },
    }),
  );
  return client;
}

/** Every file under `root` but the given folders, with its size and modified time. */
function snapshot(root: string, skip: string[]): Record<string, string> {
  const files: Record<string, string> = {};
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (skip.includes(full)) continue;
      if (entry.isDirectory()) walk(full);
      else {
        const { size, mtimeMs } = statSync(full);
        files[path.relative(root, full)] = `${size}:${mtimeMs}`;
      }
    }
  };
  walk(root);
  return files;
}

const example = (id: string) =>
  allTools.find((tool) => tool.id === id)!.example as Record<string, unknown>;

const copy = copyPlugin();
let installed: ReturnType<typeof install> | undefined;
/** The copy with its dependencies installed, once for the whole file. */
const installedCopy = () => {
  installed ??= install(copy);
  expect(installed.status, installed.output).toBe(0);
  return copy;
};

describeFeature(feature, ({ Scenario }) => {
  Scenario('installs-the-plugins-dependencies-within-the-time-limit', ({ Given, When, Then }) => {
    Given('a copy of only the plugin folder with no dependencies installed', () => {
      expect(readdirSync(copy)).not.toContain('node_modules');
      expect(readdirSync(copy)).toContain('package-lock.json');
    });
    When('its dependencies are installed from its lockfile, with install scripts off', () => {
      installedCopy();
    });
    Then(
      'the install finishes within 60 seconds and the server starts from that copy',
      async () => {
        expect(installed!.ms, `npm ci took ${installed!.ms} ms`).toBeLessThan(INSTALL_LIMIT_MS);
        const client = await connect(copy, emptyProject('started'));
        try {
          expect((await client.listTools()).tools.length).toBeGreaterThan(0);
        } finally {
          await client.close();
        }
      },
    );
  });

  Scenario('answers-every-tool-from-a-copy-of-the-plugin-alone', ({ Given, When, Then }) => {
    let project = '';
    let listed: string[] = [];
    const answers: { tool: string; error: string | undefined }[] = [];
    Given('a copy of only the plugin folder, and an empty project folder', () => {
      installedCopy();
      project = emptyProject('every-tool');
    });
    When(
      'the local server is started as the connector file says and each tool is called with its example input',
      async () => {
        const client = await connect(copy, project);
        try {
          listed = (await client.listTools()).tools.map((tool) => tool.name);
          for (const tool of allTools) {
            const result = await client.callTool({
              name: tool.id,
              arguments: tool.example as Record<string, unknown>,
            });
            const text = (result.content as { type: string; text?: string }[])
              .map((part) => part.text ?? '')
              .join('\n');
            answers.push({ tool: tool.id, error: result.isError ? text : undefined });
          }
        } finally {
          await client.close();
        }
      },
    );
    Then(
      'every tool listed answers without an error, and the list matches the tool registry',
      () => {
        expect(listed.toSorted()).toEqual(allTools.map((tool) => tool.id).toSorted());
        expect(answers.filter((answer) => answer.error !== undefined)).toEqual([]);
        expect(answers).toHaveLength(allTools.length);
      },
    );
  });

  Scenario('writes-a-design-folder-into-an-empty-project', ({ Given, When, Then }) => {
    let project = '';
    let before: Record<string, string> = {};
    Given('a copy of only the plugin folder, and an empty project folder', () => {
      installedCopy();
      project = emptyProject('design-folder');
      before = snapshot(sandbox, [project]);
    });
    When('a system is generated and applied there through the server', async () => {
      const client = await connect(copy, project);
      try {
        const generated = await client.callTool({
          name: 'generate',
          arguments: example('generate'),
        });
        expect(generated.isError, JSON.stringify(generated.content)).toBeFalsy();
        const applied = await client.callTool({ name: 'apply', arguments: example('apply') });
        expect(applied.isError, JSON.stringify(applied.content)).toBeFalsy();
      } finally {
        await client.close();
      }
    });
    Then(
      'the project has a design folder and the generated CSS, and nothing is written outside the project folder',
      () => {
        const written = Object.keys(snapshot(project, [])).map((f) => f.replaceAll('\\', '/'));
        expect(written.filter((f) => f.startsWith('design/')).length).toBeGreaterThan(0);
        expect(written.filter((f) => f.endsWith('.css')).length).toBeGreaterThan(0);
        expect(snapshot(sandbox, [project])).toEqual(before);
      },
    );
  });

  Scenario('renders-pages-in-a-project-with-no-playwright-of-its-own', ({ Given, When, Then }) => {
    let project = '';
    let answer: { isError?: boolean; text: string } = { text: '' };
    Given('a project with no package.json and an installed Edge or Chrome', () => {
      installedCopy();
      project = emptyProject('python-project');
      writeFileSync(
        path.join(project, 'index.html'),
        '<style>p { color: #aaa }</style><p>Faint text on a page in a project that is not a Node project.</p>',
      );
      writeFileSync(path.join(project, 'app.py'), 'print("hello")\n');
    });
    When('verify renders a page from the plugin as installed', async () => {
      // Where Windows keeps Edge and Chrome: Claude Code gives a server the whole environment, so the browser
      // lookup has these there too.
      const browserPlaces = Object.fromEntries(
        ['PROGRAMFILES', 'PROGRAMFILES(X86)', 'LOCALAPPDATA', 'SYSTEMROOT']
          .filter((name) => process.env[name] !== undefined)
          .map((name) => [name, process.env[name]!]),
      );
      const client = await connect(copy, project, browserPlaces);
      try {
        const result = await client.callTool({ name: 'verify', arguments: {} });
        answer = {
          isError: result.isError as boolean | undefined,
          text: (result.content as { text?: string }[]).map((part) => part.text ?? '').join(''),
        };
      } finally {
        await client.close();
      }
    });
    Then(
      "it renders with the plugin's own playwright-core and returns the rendered findings",
      () => {
        expect(answer.isError, answer.text).toBeFalsy();
        expect(readdirSync(project)).not.toContain('node_modules');
        const verdict = JSON.parse(answer.text) as {
          findings: { ruleId: string; widths?: number[] }[];
        };
        const contrast = verdict.findings.find((f) => f.ruleId === 'text-contrast-minimum');
        expect(contrast?.widths?.length).toBeGreaterThan(1);
      },
    );
  });
});
