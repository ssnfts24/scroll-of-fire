// The viral line (the One Massive Update, Part Four §3a): every public
// page ends at a door, never a wall. The stamp
// (scripts/apply-onward-door.mjs) places the standing onward door —
// films, the apps' showing, the tester door — on every
// hand-maintained page; the exclusions are named and fenced.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const DOCS = new URL("../docs/", import.meta.url).pathname;

const EXCLUDED_FILES = new Set([
  "living-time-sphere.html", // R1.7-protected — never edited
  "aiyanas-world.html", "aiyana-dashboard.html", // Aiyana's fence
  "404.html", "offline.html", "caravan.html", // utility / redirect
  "sphere-example.html", "sphere-phone-prototype.html", // bench prototypes
]);
const EXCLUDED_DIRS = ["assets", "scroll", "scripture"]; // assets + generator-owned

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) yield* walk(full);
    else if (name.endsWith(".html")) yield full;
  }
}
const pages = [];
for (const file of walk(DOCS)) {
  const rel = relative(DOCS, file).split(sep).join("/");
  if (EXCLUDED_FILES.has(rel) || EXCLUDED_DIRS.some((d) => rel === d || rel.startsWith(d + "/"))) continue;
  const html = readFileSync(file, "utf8");
  if (!html.includes("</body>")) continue;
  pages.push({ rel, html });
}

test("onward door: the stamp covers the hand-maintained public pages", () => {
  assert.ok(pages.length >= 140, `expected 140+ stamped pages, saw ${pages.length}`);
  const bare = pages.filter((p) => !p.html.includes("data-onward-door")).map((p) => p.rel);
  assert.deepEqual(bare, [], `pages ending at a wall: ${bare.join(", ")}`);
});

test("onward door: exactly one per page, carrying the three doors", () => {
  for (const p of pages) {
    assert.equal((p.html.match(/data-onward-door/g) || []).length, 1, p.rel);
    const block = p.html.slice(p.html.indexOf("data-onward-door"));
    const self = p.rel.split("/").pop();
    for (const door of ["episodes.html", "app.html", "sparkept.html"]) {
      if (door === self) assert.ok(!block.includes(`"${door}"`) && !block.includes(`/${door}"`), `${p.rel} carries its own door`);
      else assert.ok(block.includes(door), `${p.rel} is missing the ${door} door`);
    }
    assert.ok(block.includes("ends at a door, not a wall"), p.rel);
  }
});

test("onward door: the protected page and Aiyana's world carry no stamp", () => {
  for (const rel of ["living-time-sphere.html", "aiyanas-world.html", "aiyana-dashboard.html"]) {
    assert.ok(!readFileSync(join(DOCS, rel), "utf8").includes("data-onward-door"), rel);
  }
});

test("onward door: relative prefixes match each page's depth", () => {
  for (const p of pages) {
    const depth = p.rel.split("/").length - 1;
    const want = depth === 0 ? "./episodes.html" : "../".repeat(depth) + "episodes.html";
    if (p.rel.endsWith("episodes.html")) continue;
    assert.ok(p.html.includes(`href="${want}"`), `${p.rel} wants ${want}`);
  }
});
