"use strict";

/* The whole-site makeover's regression pins (Dec 19, 2026).
 *
 * Aaron's word: "some buttons don't link and don't work — give the
 * whole site a makeover." The hunt that answered it (static + runtime,
 * ~/workspace/your_files/site-makeover-2026-12-19.md) found its real
 * defects one by one; these tests keep each cured defect from walking
 * back in, in the suite's own idiom:
 *
 *  1. the dead-control hunt itself, standing as a check — every page,
 *     every link and button; anything it finds must be a named
 *     exception or the suite fails;
 *  2. the Spark's conversation opener read a labels table the trail
 *     never returns (trail.labels), and threw for a first-time talker
 *     on every page that seats the presence — the step's own label is
 *     the label;
 *  3. moons.html loaded presence-guidance.js without the record
 *     helpers it requires, so the guidance died on the Moons page;
 *  4. the shop's goods pictures carried empty alt text — the goods
 *     were invisible to anyone reading the page without images.
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const { pathToFileURL } = require("node:url");

const root = path.resolve(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

test("the dead-control hunt finds nothing unexplained", async () => {
  const hunt = await import(pathToFileURL(path.join(root, "scripts/hunt-dead-controls.mjs")).href);
  const { pages, findings } = hunt.runHunt();
  assert.ok(pages >= 250, `the hunt walked the whole site (${pages} pages)`);
  const unexplained = findings.filter((f) => f.kind !== "EXCEPTION");
  assert.deepEqual(
    unexplained.map((f) => `${f.kind} ${f.page} ${f.detail}`),
    [],
    "every dead control the hunt finds must be cured or a named exception"
  );
});

test("the conversation opener takes the trail step's own label", () => {
  const presence = read("docs/assets/js/spark-presence.js");
  assert.ok(!presence.includes("trail.labels"), "the trail returns steps, not a labels table");
  assert.ok(presence.includes("label: step.label"), "the standing door wears the step's own label");
});

test("every page that loads presence-guidance loads its record helpers first", () => {
  const docsDir = path.join(root, "docs");
  const stack = [docsDir];
  const pages = [];
  while (stack.length) {
    const dir = stack.pop();
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) stack.push(p);
      else if (entry.name.endsWith(".html")) pages.push(p);
    }
  }
  for (const page of pages) {
    const html = fs.readFileSync(page, "utf8");
    const guidanceAt = html.indexOf("presence-guidance.js");
    if (guidanceAt === -1) continue;
    const helpersAt = html.indexOf("life-atlas/record-helpers.js");
    assert.ok(
      helpersAt !== -1 && helpersAt < guidanceAt,
      `${path.relative(docsDir, page)} loads presence-guidance.js without record-helpers.js before it`
    );
  }
});

test("the shop's goods pictures name their goods", () => {
  const shop = read("docs/shop.html");
  const thumbs = shop.match(/<img[^>]*class="(?:good|row)-thumb"[^>]*>/g) || [];
  assert.ok(thumbs.length >= 70, `the shop's goods stand on the page (${thumbs.length} pictures)`);
  for (const tag of thumbs) {
    assert.ok(!/alt=""/.test(tag), `a goods picture carries its good's name: ${tag.slice(0, 110)}`);
  }
});
