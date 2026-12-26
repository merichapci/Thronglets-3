import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [html, main, world, render] = await Promise.all([
  readFile(new URL("../index.html", import.meta.url), "utf8"),
  readFile(new URL("../js/main.js", import.meta.url), "utf8"),
  readFile(new URL("../js/world.js", import.meta.url), "utf8"),
  readFile(new URL("../js/render.js", import.meta.url), "utf8"),
]);

// A module imported with two different query strings is two separate browser
// module instances. Keep every reference to the same file on one cache version.
const versions = new Map();
for (const [owner, source] of [["main.js", main], ["world.js", world], ["render.js", render]]) {
  for (const match of source.matchAll(/from\s+["'](\.\/[^"']+\.js)(?:\?v=(\d+))?["']/g)) {
    const [, path, version] = match;
    assert.ok(version, owner + " must use a versioned module URL for " + path);
    const previous = versions.get(path);
    assert.equal(version, previous?.version ?? version,
      "inconsistent cache version for " + path + ": " + previous?.owner + " and " + owner);
    versions.set(path, { version, owner });
  }
}

assert.match(html, /<script\s+type=["']module["']\s+src=["']js\/main\.js\?v=\d+["']\s*>/i,
  "index.html must load a versioned main module");

// Catch stale static DOM references before they become runtime null errors.
const htmlIds = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map(match => match[1]);
assert.equal(new Set(htmlIds).size, htmlIds.length, "HTML element IDs must be unique");
const knownIds = new Set(htmlIds);
for (const match of main.matchAll(/\$\(["']([^"']+)["']\)/g)) {
  assert.ok(knownIds.has(match[1]), "main.js references missing HTML id #" + match[1]);
}

assert.ok(!main.includes("after ${mins} min."), "offline load messaging must not reference the removed minutes variable");

console.log("Import/cache and static DOM reference checks passed.");
