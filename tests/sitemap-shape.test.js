// The sitemap's shape, pinned (audit fold, Dec 20, 2026): one <url> block
// per <loc>, never two destinations sharing a block — the merged
// mesh/papers block the external audit found stood for months because
// nothing counted. Start stands in the sitemap as its own page, under
// its own canonical.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sitemap = fs.readFileSync(path.join(root, "docs", "sitemap.xml"), "utf8");

test("every <url> block carries exactly one <loc>", () => {
  const blocks = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => m[1]);
  const locs = [...sitemap.matchAll(/<loc>/g)].length;
  assert.ok(blocks.length > 0, "sitemap has url blocks");
  for (const block of blocks) {
    assert.equal([...block.matchAll(/<loc>/g)].length, 1, "one loc per url block");
  }
  assert.equal(locs, blocks.length, "loc count equals url count");
});

test("start.html stands in the sitemap under its own canonical", () => {
  assert.ok(sitemap.includes("<loc>https://codexofreality.org/start.html</loc>"));
  const start = fs.readFileSync(path.join(root, "docs", "start.html"), "utf8");
  assert.ok(start.includes('<link rel="canonical" href="https://codexofreality.org/start.html">'));
});
