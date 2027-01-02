// The plugin's outside packages (ADR 0021): the compiled files import them at run time, plugin/package.json lists
// each at the exact version the repo's lockfile resolves (the one the tests ran), and Claude Code installs them
// from plugin/package-lock.json. This refuses an import the plugin doesn't declare, a declared package nothing
// imports, and a package in the installed tree whose licence is not on the list below.
import { isBuiltin } from 'node:module';
import { importsOf } from './lib.mjs';

// Licences that ask nothing of a user beyond keeping the notice, which npm's installed copy keeps.
const ALLOWED = {
  MIT: 'permissive; keep the notice',
  ISC: 'permissive; keep the notice',
  'Apache-2.0': 'permissive with a patent grant; keep the notice and any NOTICE file',
  'BSD-2-Clause': 'permissive; keep the notice',
  'BSD-3-Clause': 'permissive; keep the notice, and no endorsement by name',
  // pako is MIT AND Zlib.
  Zlib: 'permissive; keep the notice, and mark an altered copy as altered',
};

/** Whether an SPDX expression can be taken under allowed licences: one `OR` choice whose every `AND` part is. */
function permitted(expression) {
  // Each innermost group is decided first and stands in as a verdict, so `AND` binds tighter than `OR` as SPDX says:
  // `GPL-3.0-only AND (MIT OR Apache-2.0)` still requires the GPL.
  let flat = expression;
  while (flat.includes('('))
    flat = flat.replace(/\(([^()]*)\)/g, (_, inner) =>
      permitted(inner) ? ' <allowed> ' : ' <refused> ',
    );
  return flat
    .trim()
    .split(/\s+OR\s+/)
    .some((choice) =>
      choice.split(/\s+AND\s+/).every((id) => id.trim() === '<allowed>' || id.trim() in ALLOWED),
    );
}

/** A package's name from an import specifier: `yaml/util` is `yaml`, `@scope/pkg/sub` is `@scope/pkg`. */
const packageName = (specifier) =>
  specifier
    .split('/')
    .slice(0, specifier.startsWith('@') ? 2 : 1)
    .join('/');

/** Each top-level package the repo's lockfile resolves, with its version. */
export function repoVersions(lock) {
  return Object.fromEntries(
    Object.entries(lock.packages)
      .filter(([key, entry]) => /^node_modules\/(@[^/]+\/)?[^/]+$/.test(key) && !entry.link)
      .map(([key, entry]) => [key.slice('node_modules/'.length), entry.version]),
  );
}

/**
 * Checks the compiled files' imports (`compiled`: path -> text) against the plugin's package file: every outside
 * package imported is listed, every one listed is imported, and each is at the version `resolved` names.
 */
export function checkDeclared(compiled, manifest, resolved) {
  const problems = [];
  // Claude Code installs none of a plugin's packages when its package.json sets overrides, so the server can't start.
  if (manifest.overrides)
    problems.push(
      `plugin/package.json: sets overrides (${Object.keys(manifest.overrides).join(', ')}), so Claude Code would install none of the plugin's packages; remove them`,
    );
  const declared = manifest.dependencies ?? {};
  const imported = new Set();
  for (const [file, text] of Object.entries(compiled)) {
    const { unparsed, specifiers } = importsOf(file, text);
    if (unparsed) problems.push(`${file}: does not parse, so its imports can't be checked`);
    // A computed specifier in a compiled file is the unbundled path that builds a page script in development;
    // the build defines it away, and no package is named by it.
    for (const specifier of specifiers) {
      if (specifier === null || /^(\.|node:)/.test(specifier) || isBuiltin(specifier)) continue;
      const name = packageName(specifier);
      if (!imported.has(`${file}\0${name}`) && !(name in declared)) {
        problems.push(
          `${file}: imports "${name}", which plugin/package.json does not list; add it at ${resolved[name] ?? 'its exact version'}`,
        );
      }
      imported.add(`${file}\0${name}`);
      imported.add(name);
    }
  }
  for (const [name, version] of Object.entries(declared)) {
    if (!imported.has(name)) {
      problems.push(`plugin/package.json: lists "${name}", which no compiled file imports`);
    } else if (version !== resolved[name]) {
      problems.push(
        `plugin/package.json: "${name}" is "${version}"; list the exact version the repo's lockfile resolves, ${resolved[name]}`,
      );
    }
  }
  return problems;
}

/** Checks every package in the plugin's lockfile has a licence on the allowed list. */
export function checkLicences(lock) {
  return Object.entries(lock.packages)
    .filter(([key]) => key !== '')
    .filter(([, entry]) => !(entry.license && permitted(entry.license)))
    .map(
      ([key, entry]) =>
        `plugin/package-lock.json: ${key.slice(key.lastIndexOf('node_modules/') + 13)} ${entry.version} has the licence ${entry.license ?? '(none declared)'}, which is not on the allowed list in tools/plugin-check/deps.mjs`,
    );
}
