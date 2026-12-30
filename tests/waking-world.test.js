"use strict";

/*
 * The Waking World mirror — the Common Hearth page's panel is
 * the Discord boards' record through the other door.
 *
 * The entertainment paper (hearth-entertainment-2026-12-30.md
 * §8) names the shape and the law: one record, two doors, and
 * the two can never disagree. These tests pin that law the
 * way the release-state rite pins its record:
 *   1. the site's struck copy (docs/data/waking-world.json)
 *      stands on the record's shape;
 *   2. the page carries the panel and loads its filler;
 *   3. the panel's printed fallbacks — what a visitor reads
 *      with no script at all — agree with the struck copy,
 *      field for field, so the fallback can never quietly
 *      drift from the record it mirrors.
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const repoRoot = path.resolve(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(repoRoot, rel), "utf8");

const record = JSON.parse(read("docs/data/waking-world.json"));
const page = read("docs/common-hearth.html");

function fallback(pageHtml, key) {
  const match = pageHtml.match(new RegExp(`data-waking="${key}"[^>]*>([^<]*)<`));
  return match ? match[1] : null;
}

test("waking-world: the struck copy stands on the record's shape", () => {
  assert.equal(record.kind, "hearth-waking-world");
  assert.ok(!Number.isNaN(Date.parse(record.updated)), "the copy carries the record's stamp");
  for (const key of ["cages_freed", "riddles_solved", "stories_told", "guests_welcomed", "shapings"]) {
    assert.ok(Number.isInteger(record.world[key]) && record.world[key] >= 0, `world.${key} is a whole count`);
  }
  assert.ok(Array.isArray(record.world.rooms_lit) && record.world.rooms_lit.length > 0);
  assert.ok(Number.isInteger(record.acts) && record.acts >= 0);
  assert.ok(["Ember", "Flame", "Radiant"].includes(record.stage));
  assert.ok(typeof record.honours_line === "string" && record.honours_line.length > 0);
  assert.ok(typeof record.hall_line === "string" && record.hall_line.length > 0);
});

test("waking-world: the page carries the panel and loads its filler", () => {
  assert.ok(page.includes('id="hearth-waking-h"'), "the Waking World panel stands on the Common Hearth page");
  assert.ok(page.includes("assets/js/waking-world.js"), "the page loads the panel's filler");
  for (const key of ["stage", "acts", "cages_freed", "riddles_solved", "stories_told",
    "guests_welcomed", "shapings", "rooms_lit", "honours_line", "hall_line", "updated"]) {
    assert.ok(page.includes(`data-waking="${key}"`), `the panel carries a seat for ${key}`);
  }
});

test("waking-world: the printed fallbacks agree with the struck copy", () => {
  assert.equal(fallback(page, "stage"), record.stage);
  assert.equal(fallback(page, "acts"), String(record.acts));
  for (const key of ["cages_freed", "riddles_solved", "stories_told", "guests_welcomed", "shapings"]) {
    assert.equal(fallback(page, key), String(record.world[key]), `the ${key} fallback matches the record`);
  }
  assert.equal(fallback(page, "rooms_lit"), record.world.rooms_lit.join(", "));
  assert.equal(fallback(page, "honours_line"), record.honours_line);
  assert.equal(fallback(page, "hall_line"), record.hall_line);
  const stamp = new Date(record.updated).toLocaleString("en-US", {
    timeZone: "America/Los_Angeles",
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }) + ", Pacific";
  assert.equal(fallback(page, "updated"), stamp, "the printed stamp is the record's own stamp, in Pacific words");
});

test("waking-world: the sync road validates the shape it strikes", async () => {
  const { validateMirror } = await import("../scripts/sync-waking-world.mjs");
  assert.deepEqual(validateMirror(record), []);
  assert.ok(validateMirror({ kind: "something-else" }).length > 0);
  assert.ok(validateMirror(null).length > 0);
});
