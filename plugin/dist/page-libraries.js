// packages/checks/src/pageLibraries.ts
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
var culori;
async function withCulori(script) {
  culori ??= readFile(
    path.join(
      path.dirname(createRequire(import.meta.url).resolve("culori/package.json")),
      "bundled/culori.min.js"
    ),
    "utf8"
  );
  return `${await culori}
globalThis.culori = culori;
${script}`;
}
export {
  withCulori
};
