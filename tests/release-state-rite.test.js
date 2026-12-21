/*
 * The standing-count rite (Dec 18, 2026, Move 6 of the site
 * review): what this test guards.
 *
 * Every version, count and price a public page states must ride
 * the one release record (docs/data/release-state.json) through
 * a data-release="<path>" span, never hand-kept prose. Before the
 * rite, nine pages carried standings that had silently aged past
 * the work (the front door named a game ten releases old; the
 * library page warned of a cured fault and hid a ruled price).
 *
 * This test fails loudly when:
 *  - any data-release path used anywhere under docs/ does not
 *    resolve to a non-empty string in the record (a span pointing
 *    at nothing prints its stale fallback forever);
 *  - any page that carries a data-release span does not load the
 *    release-state extract (the span would never be filled);
 *  - the record's own headline fields disagree with each other
 *    (a nameVersion that is not its section's name + version, a
 *    composed line that does not carry the field it composes, a
 *    corpus count behind the shipped count), which is how a
 *    future stale hand-edit is caught at the seal instead of on
 *    a visitor's screen.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateRecord } from "../scripts/build-release-state.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const docsDir = path.join(root, "docs");
const record = JSON.parse(fs.readFileSync(path.join(docsDir, "data/release-state.json"), "utf8"));

function* htmlFiles(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* htmlFiles(full);
    else if (entry.name.endsWith(".html")) yield full;
  }
}

function resolvePath(recordObj, dotted) {
  return dotted.split(".").reduce(
    (o, k) => (o && typeof o === "object" ? o[k] : undefined), recordObj);
}

test("release-state rite: every data-release path used in docs/ resolves in the record", () => {
  const used = new Map();
  for (const file of htmlFiles(docsDir)) {
    const html = fs.readFileSync(file, "utf8");
    for (const m of html.matchAll(/data-release="([^"]+)"/g)) {
      if (!used.has(m[1])) used.set(m[1], []);
      used.get(m[1]).push(path.relative(root, file));
    }
  }
  assert.ok(used.size > 0, "the rite found data-release spans to guard");
  for (const [dotted, files] of used) {
    const value = resolvePath(record, dotted);
    assert.equal(typeof value, "string",
      `data-release="${dotted}" (used in ${files.join(", ")}) does not resolve in release-state.json`);
    assert.ok(value.length > 0,
      `data-release="${dotted}" (used in ${files.join(", ")}) resolves to an empty string`);
  }
});

test("release-state rite: every page carrying a span loads the extract", () => {
  for (const file of htmlFiles(docsDir)) {
    const html = fs.readFileSync(file, "utf8");
    if (!html.includes("data-release=")) continue;
    assert.ok(html.includes("release-state.js"),
      `${path.relative(root, file)} carries data-release spans but never loads assets/js/release-state.js`);
  }
});

test("release-state rite: the record's headline fields agree with each other", () => {
  assert.deepEqual(validateRecord(record), [],
    "the record must pass its own builder's consistency checks");
  for (const section of ["app", "game", "sparkfellow", "miteshelf", "spatt", "sparkept"]) {
    const s = record[section];
    assert.equal(s.nameVersion, `${s.name} ${s.version}`,
      `${section}.nameVersion must equal ${section}.name + ${section}.version`);
    assert.ok(s.currentLine ? s.currentLine.includes(s.nameVersion) : true,
      `${section}.currentLine must carry its own nameVersion`);
  }
  const shipped = Number(record.miteshelf.itemsShipped.replace(/,/g, ""));
  const corpus = Number(record.miteshelf.corpusItems.replace(/,/g, ""));
  assert.ok(corpus >= shipped && shipped > 0,
    "miteshelf corpus count must stand at or ahead of the shipped build's count");
  assert.ok(record.miteshelf.shippedLine.includes(record.miteshelf.itemsShipped),
    "miteshelf.shippedLine must carry the shipped count it names");
  assert.ok(record.miteshelf.corpusLine.includes(record.miteshelf.corpusItems),
    "miteshelf.corpusLine must carry the corpus count it names");
});
