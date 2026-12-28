// Plugin check: refuses a plugin Claude Code would fail to load, or one whose scripts would run package code on
// the user's machine (ADR 0011: plugin scripts use Node built-ins only; ADR 0015: the local server's build may
// bundle packages). It works on a map of path -> text so the rules can be tested without a file system.

import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, posix, relative } from 'node:path';
import ts from 'typescript';

/** Reads every file under the plugin root into a map keyed by its path relative to the root, with "/". */
export function readPluginFiles(root) {
  const files = {};
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules') continue;
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else files[relative(root, full).replaceAll('\\', '/')] = readFileSync(full, 'utf8');
    }
  };
  walk(root);
  return files;
}

const INVALID = Symbol('invalid JSON');

function parseJson(files, path, problems) {
  try {
    return JSON.parse(files[path]);
  } catch {
    problems.push(`${path}: not valid JSON`);
    return INVALID;
  }
}

const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

function frontMatter(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!match) return null;
  const fields = {};
  for (const row of match[1].split(/\r?\n/)) {
    const pair = /^([A-Za-z-]+):\s*(.*)$/.exec(row);
    // A value in matching quotes is the text inside them, so `description: ""` is empty.
    if (pair)
      fields[pair[1]] = pair[2]
        .trim()
        .replace(/^(["'])(.*)\1$/, '$2')
        .trim();
  }
  return fields;
}

function checkManifest(files, problems) {
  const path = '.claude-plugin/plugin.json';
  if (!(path in files)) return problems.push(`${path}: missing`);
  const manifest = parseJson(files, path, problems);
  if (manifest === INVALID) return;
  if (!isObject(manifest)) return problems.push(`${path}: not a JSON object`);
  for (const field of ['name', 'description']) {
    if (typeof manifest[field] !== 'string' || manifest[field].trim() === '') {
      problems.push(`${path}: missing "${field}"`);
    }
  }
}

function checkSkills(files, problems) {
  for (const path of Object.keys(files).filter((p) => /^skills\/[^/]+\/SKILL\.md$/.test(p))) {
    const fields = frontMatter(files[path]);
    if (!fields) {
      problems.push(`${path}: no front matter`);
      continue;
    }
    for (const field of ['name', 'description']) {
      if (!fields[field]) problems.push(`${path}: front matter has no "${field}"`);
    }
    const folder = path.split('/')[1];
    if (fields.name && fields.name !== folder) {
      problems.push(`${path}: its name "${fields.name}" is not its folder "${folder}"`);
    }
    for (const [, target] of files[path].matchAll(LINK)) {
      if (/^([a-z]+:|#)/.test(target)) continue;
      if (!(posix.normalize(posix.join(posix.dirname(path), target)) in files)) {
        problems.push(`${path}: links to ${target}, which is not in the plugin`);
      }
    }
    // Thresholds live in the rules (and design-check.js), so a skill that types one drifts from them.
    if (THRESHOLD.test(files[path])) {
      problems.push(
        `${path}: types a threshold; name the rule that holds it instead ([rule: <id>])`,
      );
    }
  }
}

// A Markdown link's target, without a title or an anchor.
const LINK = /\]\(([^)\s#]+)(?:#[^)]*)?\)/g;
// A length, ratio, percentage or duration, as Prism's skills test has it.
const THRESHOLD = /\b\d+(\.\d+)?\s?(px|rem|em|ms)\b|\b\d+(\.\d+)?\s?%|\b\d+(\.\d+)?:1\b/;

// A script under the plugin root, quoted or not, braced or not: ${CLAUDE_PLUGIN_ROOT}/x, "$CLAUDE_PLUGIN_ROOT"/x.
const ROOT_SCRIPT = /\$\{?CLAUDE_PLUGIN_ROOT\}?["']?\/([^\s"']+)/g;

const scriptsUnderRoot = (words) =>
  new Set(words.map(String).flatMap((w) => [...w.matchAll(ROOT_SCRIPT)].map((m) => m[1])));

function checkServers(files, problems) {
  const config = parseJson(files, '.mcp.json', problems);
  if (config === INVALID || !isObject(config) || !isObject(config.mcpServers)) return;
  for (const [name, server] of Object.entries(config.mcpServers)) {
    // A connector by address reaches a server the plugin doesn't run, which fails for anyone not running it; the
    // first release is the local plugin only (ADR 0021).
    if (server?.url !== undefined || (server?.type ?? 'stdio') !== 'stdio') {
      problems.push(
        `.mcp.json: the ${name} connector reaches ${server?.url ?? `a ${server.type} server`}, not a server the plugin runs on this machine (ADR 0021)`,
      );
    }
    const words = [server?.command, ...(Array.isArray(server?.args) ? server.args : [])];
    for (const script of scriptsUnderRoot(words.filter((w) => w !== undefined))) {
      if (!(script in files)) {
        problems.push(`.mcp.json: the ${name} server runs ${script}, which does not exist`);
      }
    }
  }
}

function checkHooks(files, problems) {
  const path = 'hooks/hooks.json';
  if (!(path in files)) return;
  const config = parseJson(files, path, problems);
  if (config === INVALID) return;
  if (!isObject(config) || !isObject(config.hooks)) {
    return problems.push(`${path}: "hooks" is not an object`);
  }
  for (const [event, groups] of Object.entries(config.hooks)) {
    if (!Array.isArray(groups)) {
      problems.push(`${path}: the ${event} event is not a list`);
      continue;
    }
    for (const hook of groups.flatMap((g) => (Array.isArray(g?.hooks) ? g.hooks : []))) {
      const words = [hook?.command, ...(Array.isArray(hook?.args) ? hook.args : [])];
      for (const script of scriptsUnderRoot(words)) {
        if (!(script in files)) {
          problems.push(`${path}: the ${event} hook runs ${script}, which does not exist`);
        }
      }
    }
  }
}

/**
 * The plugin manifest and the root package.json name one release, so their versions match. A manifest that is
 * missing or unreadable is checkPlugin's to report.
 */
export function checkVersion(files, rootPackage) {
  const path = '.claude-plugin/plugin.json';
  const manifest = parseJson(files, path, []);
  if (manifest === INVALID || manifest?.version === rootPackage.version) return [];
  return [
    `${path}: version ${manifest?.version} is not the root package.json's version ${rootPackage.version}; give both the release's version`,
  ];
}

// Each import's specifier in source order: its text, or null when it is computed at run time. Uses the
// TypeScript parser (already a dev dependency; this check runs in the repo, never in the plugin), so regex
// literals, comments, strings and templates are read the way Node reads them. Covers static imports,
// re-exports, dynamic imports (anywhere, including inside a template's ${...}) and require calls. This guards
// against package code reaching users by mistake; it is not a sandbox against a script written to evade it.
export function importsOf(path, source) {
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  if (file.parseDiagnostics?.length) return { unparsed: true, specifiers: [] };
  const literal = (node) =>
    node && (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node))
      ? node.text
      : null;
  const specifiers = [];
  const visit = (node) => {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) {
      specifiers.push(literal(node.moduleSpecifier));
    } else if (ts.isCallExpression(node)) {
      const callee = node.expression;
      const isImport = callee.kind === ts.SyntaxKind.ImportKeyword;
      const isRequire = ts.isIdentifier(callee) && callee.text === 'require';
      if (isImport || isRequire) specifiers.push(literal(node.arguments[0]));
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return { unparsed: false, specifiers };
}

// The files apps/local's build compiles from this repo (ADR 0015, 0021). They import outside packages, which the
// plugin declares in its package.json (checked by ./deps.mjs), and npm run local:check proves each is exactly a
// fresh build. Every other script, in dist/ or not, is plugin source.
export const BUILT = new Set([
  'dist/swash-local.js',
  'dist/swash-tune.js',
  'dist/deck-pptx.js',
  'dist/page-libraries.js',
  'dist/film.js',
]);
const isBuilt = (path) => BUILT.has(path);

function checkScripts(files, problems) {
  for (const path of Object.keys(files).filter((p) => /\.(mjs|cjs|js)$/.test(p) && !isBuilt(p))) {
    const { unparsed, specifiers } = importsOf(path, files[path]);
    if (unparsed) {
      problems.push(`${path}: does not parse, so its imports can't be checked`);
      continue;
    }
    for (const specifier of specifiers) {
      if (specifier === null) {
        problems.push(
          `${path}: imports a computed specifier; plugin scripts must name each import literally so this check can read it`,
        );
      } else if (specifier === 'node:module') {
        // createRequire would load packages through a name this check cannot see.
        problems.push(
          `${path}: imports "node:module"; plugin scripts may not load modules by other means`,
        );
      } else if (!/^(node:|\.\.?\/)/.test(specifier)) {
        problems.push(
          `${path}: imports "${specifier}"; plugin scripts may import only node: built-ins and relative files`,
        );
      } else if (!specifier.startsWith('node:')) {
        const target = posix.normalize(posix.join(posix.dirname(path), specifier));
        if (target === '..' || target.startsWith('../')) {
          problems.push(
            `${path}: imports "${specifier}", which is outside the plugin folder; an install copies only plugin/`,
          );
        } else if (!(target in files)) {
          // Node's ES modules don't guess extensions or index files, so the path must name a file exactly.
          problems.push(
            `${path}: imports "${specifier}", which is not in the plugin; the script would fail to load`,
          );
        }
      }
    }
  }
}

// The shared design-thinking core that every skill making or changing a design reads before its own steps, so
// it decides what a piece gets across before any look. It is written once: a skill
// that restates it drifts from it.
const CORE = 'skills/design-start/thinking.md';
const MAKING_SKILLS = [
  'design-brand-kit',
  'design-build',
  'design-deck',
  'design-directions',
  'design-document',
  'design-explainer',
  'design-figures',
  'design-layouts',
  'design-logo',
  'design-publication',
  'design-revise',
  'design-social-image',
  'design-video',
];
// A sentence this long is the core's own wording, not a phrase any skill might share with it.
const COPIED_WORDS = 8;

const normalize = (text) => text.replace(/\s+/g, ' ').trim();

function checkCore(files, problems) {
  if (!(CORE in files)) return;
  for (const name of MAKING_SKILLS) {
    const path = `skills/${name}/SKILL.md`;
    if (!(path in files)) {
      // A renamed skill would otherwise slip out from under this check unnoticed.
      problems.push(`${path}: is a making skill but not in the plugin; update MAKING_SKILLS`);
      continue;
    }
    const intro = files[path].split(/^## /m)[0];
    const links = [...intro.matchAll(LINK)].map(([, target]) =>
      posix.normalize(posix.join(posix.dirname(path), target)),
    );
    if (!links.includes(CORE)) {
      problems.push(
        `${path}: does not link the design-thinking core (${CORE}) before its first section`,
      );
    }
  }
  const sentences = normalize(files[CORE].replace(/^#.*$/gm, ''))
    .split(/(?<=[.?!])\s+/)
    .filter((sentence) => sentence.split(' ').length >= COPIED_WORDS);
  for (const path of Object.keys(files).filter((p) => p.endsWith('.md') && p !== CORE)) {
    const text = normalize(files[path]);
    const copied = sentences.find((sentence) => text.includes(sentence));
    if (copied) {
      problems.push(`${path}: repeats the design-thinking core ("${copied}"); link to it instead`);
    }
  }
}

// The plugin root in a command, without a double quote just before it. The shell splits an unquoted path at a
// space, so the command fails for anyone whose plugin is installed under a folder with a space in its name.
const UNQUOTED_ROOT = /(?<!")\$\{?CLAUDE_PLUGIN_ROOT\b\}?/;

function checkQuotedRoot(files, problems) {
  for (const path of Object.keys(files).filter((p) => p.endsWith('.md'))) {
    files[path].split('\n').forEach((line, i) => {
      if (UNQUOTED_ROOT.test(line)) {
        problems.push(
          `${path}:${i + 1}: uses the plugin root unquoted; quote the path ("\${CLAUDE_PLUGIN_ROOT}/...") so it survives a space`,
        );
      }
    });
  }
}

/** Returns one line per problem; an empty list means the plugin passes. */
export function checkPlugin(files) {
  const problems = [];
  checkManifest(files, problems);
  if ('.mcp.json' in files) checkServers(files, problems);
  checkSkills(files, problems);
  checkQuotedRoot(files, problems);
  checkCore(files, problems);
  checkHooks(files, problems);
  checkScripts(files, problems);
  return problems;
}

// A skill names a tool as "the `id` tool", or several as "the `a`, `b` and `c` tools", and cites a rule as
// "[rule: id]" (Prism's conventions). Other code spans (`design/`, `kind: aesthetic`) are not tool names.
const TOOL_PHRASE = /((?:`[a-z][a-z0-9-]*`(?:,? (?:and|or) |, ))*`[a-z][a-z0-9-]*`) tools?\b/g;
const RULE = /\[rule: ([a-z0-9-]+)\]/g;

/** The tool and rule ids one skill's text names, in order, each once. */
export function namedIds(text) {
  const tools = [...text.matchAll(TOOL_PHRASE)].flatMap((m) =>
    [...m[1].matchAll(/`([^`]+)`/g)].map((n) => n[1]),
  );
  const rules = [...text.matchAll(RULE)].map((m) => m[1]);
  return { tools: [...new Set(tools)], rules: [...new Set(rules)] };
}

/**
 * Checks every tool and rule id the skills name against what exists: `tools` (the composed registry, as the
 * local server lists them), `rules` (the shipped rule ids) and `coming`, ids a module card will add, each with
 * its card. `cards` maps each card id to its status. A coming id leaves the list when it arrives; one whose
 * card is done but never arrived means a skill names it wrongly.
 */
export function checkSkillNames(files, { tools, rules, coming, cards }) {
  const problems = [];
  const named = { tools: new Set(), rules: new Set() };
  const kinds = [
    { key: 'tools', word: 'tool', verb: 'names', known: new Set(tools), where: 'in the registry' },
    { key: 'rules', word: 'rule', verb: 'cites', known: new Set(rules), where: 'a shipped rule' },
  ];
  for (const path of Object.keys(files).filter((p) => /^skills\/[^/]+\/SKILL\.md$/.test(p))) {
    const ids = namedIds(files[path]);
    for (const { key, word, verb, known, where } of kinds) {
      for (const id of ids[key]) {
        named[key].add(id);
        if (!known.has(id) && !(id in coming[key])) {
          problems.push(
            `${path}: ${verb} the ${word} "${id}", which is not ${where} or on the coming list`,
          );
        }
      }
    }
  }
  for (const { key, word, known, where } of kinds) {
    for (const [id, card] of Object.entries(coming[key])) {
      if (known.has(id)) {
        problems.push(`coming list: the ${word} "${id}" is ${where} now; take it off the list`);
      } else if (!(card in cards)) {
        problems.push(
          `coming list: the ${word} "${id}" names the card ${card}, which does not exist`,
        );
      } else if (cards[card] === 'done') {
        problems.push(
          `coming list: the ${word} "${id}" waits on ${card}, which is done; rename it in the skills or bring it in`,
        );
      } else if (!named[key].has(id)) {
        problems.push(`coming list: no skill names the ${word} "${id}"; take it off the list`);
      }
    }
  }
  return problems;
}

// Words that only mean something inside this repo: "held-out" belongs to the eval reports, which don't ship.
const INTERNAL_WORDS = /\bheld-out\b/i;
// A name and its hyphenated words, so one id is not found inside a longer one.
const ID_EDGE = '[\\w-]';

/**
 * Finds the project's own notes in what the plugin ships: a card id from the board, or a word like
 * "held-out". The person reads the plugin; a card id tells them nothing. An id is left alone where it is also the
 * name of a skill or a file in the plugin (`design-check`), or where it is part of a path or a file's name
 * (`specs/features/build-a-page.feature`), since those name a thing the reader can find. The built files in dist/
 * are compiled code.
 */
export function checkInternalText(files, cardIds) {
  const names = new Set(Object.keys(files).flatMap((p) => p.replace(/\.[^./]+$/, '').split('/')));
  const ids = cardIds
    .filter((id) => !names.has(id))
    .sort((a, b) => b.length - a.length)
    .map((id) => id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const named = new RegExp(`(?<!${ID_EDGE}|[/.])(${ids.join('|')})(?!${ID_EDGE}|\\.\\w|/)`, 'g');
  const problems = [];
  for (const path of Object.keys(files).filter((p) => !p.startsWith('dist/'))) {
    files[path].split('\n').forEach((line, i) => {
      for (const [, card] of ids.length > 0 ? line.matchAll(named) : []) {
        problems.push(
          `${path}:${i + 1}: names the card "${card}"; say the reason it stands for instead`,
        );
      }
      if (INTERNAL_WORDS.test(line)) {
        problems.push(
          `${path}:${i + 1}: says "held-out", an internal eval's word; say what was found instead`,
        );
      }
    });
  }
  return problems;
}

/** The ids of the tools a built MCP server lists over stdio: the composed registry as a user's client sees it. */
export function listServerTools(serverPath) {
  const messages = [
    {
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2025-06-18',
        capabilities: {},
        clientInfo: { name: 'plugin-check', version: '0' },
      },
    },
    { jsonrpc: '2.0', method: 'notifications/initialized' },
    { jsonrpc: '2.0', id: 2, method: 'tools/list' },
  ];
  const run = spawnSync(process.execPath, [serverPath], {
    input: messages.map((m) => JSON.stringify(m)).join('\n') + '\n',
    encoding: 'utf8',
    timeout: 30_000,
  });
  const reply = run.stdout
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line))
    .find((message) => message.id === 2);
  if (!reply?.result) throw new Error(`${serverPath} did not list its tools: ${run.stderr}`);
  return reply.result.tools.map((tool) => tool.name);
}

/** The shipped rule ids: one YAML record per rule, named for its id. None until the design module lands. */
export function readRuleIds(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith('.yaml'))
    .map((name) => name.slice(0, -'.yaml'.length));
}

/** Each card's id with its status, from the front matter of the cards in `dir`. */
export function readCardStatuses(dir) {
  const cards = {};
  for (const name of readdirSync(dir).filter((n) => n.endsWith('.md'))) {
    const fields = frontMatter(readFileSync(join(dir, name), 'utf8'));
    if (fields?.id) cards[fields.id] = fields.status;
  }
  return cards;
}

/** This repo's cards, by id with status. None in the public copy, which has no board (ADR 0026). */
export function readProjectCards(repo) {
  const dir = join(repo, 'work', 'cards');
  return existsSync(dir) ? readCardStatuses(dir) : {};
}
