"use strict";

/*
 * Site-wide motion pass (Dec 5, 2026) — Aaron's word: "subtle
 * animations all across this site... nice and design and stylized
 * it the best you can. Let's get subtle animations all across
 * this site."
 *
 * This file pins the pass's shape:
 *   1. One shared motion layer — assets/css/animations.css (the
 *      Shared Motion System) + assets/js/motion.js — reaches every
 *      hand-maintained page, stamped by scripts/apply-motion.mjs.
 *      Generator-owned trees (scroll/, scripture/) are their
 *      generators' to stamp, as with the mobile floor before this.
 *   2. The quiet interaction layer (animations.css section 10) is
 *      a floor, not a voice: every rule rides in :where() at zero
 *      specificity, moves transform and opacity only, and lives
 *      entirely inside prefers-reduced-motion: no-preference —
 *      reduced means still, as section 9 already guarantees.
 *   3. The reveal in motion.js names section and room containers
 *      only — never a card, never a sphere class. The Sphere page
 *      loads neither file and is not edited by the stamper:
 *      R1.7 stands exactly as it was.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const docsDir = path.join(root, "docs");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const STAMP = "20261205-motion1";

const EXCLUDED_FILES = new Set([
  "living-time-sphere.html",
  "404.html",
  "offline.html",
  "caravan.html",
  "theory/ethics.html",
  "theory/glossary.html",
  "theory/witness.html",
  "theory/frequency-governance.html",
  "start.html",
  "witness-world.html",
  "scroll-of-fire-codex-of-reality-remnant-whitepaper.html",
  "account.html",
]);
const EXCLUDED_DIRS = new Set(["scroll", "scripture"]);

function walk(dir, prefix = "") {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      if (!prefix && EXCLUDED_DIRS.has(entry.name)) continue;
      out.push(...walk(path.join(dir, entry.name), rel));
    } else if (entry.isFile() && entry.name.endsWith(".html")) {
      out.push(rel);
    }
  }
  return out.sort();
}

test("every hand-maintained page carries the motion layer exactly once", () => {
  const pages = walk(docsDir).filter((rel) => !EXCLUDED_FILES.has(rel));
  assert.ok(pages.length > 80, `expected the site's pages, got ${pages.length}`);
  for (const rel of pages) {
    const html = fs.readFileSync(path.join(docsDir, rel), "utf8");
    const depth = rel.split("/").length - 1;
    const prefix = depth > 0 ? "../".repeat(depth) : "";
    const css = `${prefix}assets/css/animations.css?v=${STAMP}`;
    const js = `${prefix}assets/js/motion.js?v=${STAMP}`;
    assert.equal(html.split(css).length - 1, 1, `${rel}: animations.css stamped once`);
    assert.equal(html.split(js).length - 1, 1, `${rel}: motion.js stamped once`);
  }
});

test("the Sphere page stands exactly as it was — no motion stamp, no layer", () => {
  const html = read("docs/living-time-sphere.html");
  assert.ok(!html.includes(STAMP), "the stamper never touches the Sphere page");
  assert.ok(!html.includes("animations.css"), "the instrument loads no motion sheet");
  assert.ok(!html.includes("motion.js"), "the instrument loads no motion script");
});

test("excluded and generator-owned pages carry no motion stamp", () => {
  for (const rel of EXCLUDED_FILES) {
    const html = fs.readFileSync(path.join(docsDir, rel), "utf8");
    assert.ok(!html.includes(STAMP), `${rel}: excluded from the pass`);
  }
});

test("the quiet interaction layer is a zero-specificity floor", () => {
  const css = read("docs/assets/css/animations.css");
  const section = css.slice(css.indexOf("10. QUIET INTERACTION LAYER"));
  assert.ok(section.length > 0, "section 10 stands in the shared sheet");
  assert.match(section, /prefers-reduced-motion: no-preference/);
  assert.match(section, /:where\(a, button, summary/);
  assert.match(section, /@media \(hover: hover\) and \(pointer: fine\)/);
  assert.match(section, /translateY\(-2px\)/, "cards lift two pixels, no more");
  /* Transform and opacity carry the movement; no layout property
     may be declared anywhere in the layer. */
  for (const prop of ["width:", "height:", "margin", "padding", "top:", "left:", "right:", "bottom:", "font-size", "line-height"]) {
    assert.ok(!section.includes(prop), `section 10 declares no ${prop}`);
  }
});

test("reduced motion stills the site completely, as before", () => {
  const css = read("docs/assets/css/animations.css");
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*animation: none !important/);
  assert.match(css, /\.reveal,\s*\.reveal\.in \{\s*opacity: 1 !important/);
});

test("the reveal names sections and rooms only — never cards, never the Sphere", () => {
  const js = read("docs/assets/js/motion.js");
  for (const sel of [".section-shell", ".al-section", ".wm-section", ".page-intro", ".hearth-block", ".atlas-area"]) {
    assert.ok(js.includes(`"${sel}"`), `reveal covers ${sel}`);
  }
  /* The long-form reader families stay out on purpose: a
     whitepaper section can be tens of thousands of pixels tall,
     and the observer's 7% threshold could never be met inside one
     viewport — the section would wait forever, invisible. Those
     pages run living-ui's staged reveals instead. */
  for (const sel of [".rw-section", ".wp-section"]) {
    assert.ok(!js.includes(`"${sel}"`), `reveal leaves the reader family ${sel} to living-ui`);
  }
  const selectorsBlock = js.slice(js.indexOf("const SELECTORS"), js.indexOf('].join(", ")'));
  assert.ok(!/sphere/i.test(selectorsBlock), "no selector can match inside the instrument");
  assert.ok(!selectorsBlock.includes('".card"'), "individual cards never reveal");
  /* A container too tall to ever show 7% of itself in one viewport
     is never put in the hidden state at all. */
  assert.match(js, /getBoundingClientRect\(\)\.height > window\.innerHeight \* 2\.5/,
    "the tall-container guard stands in the reveal");
  /* One gate only: an element living-ui has claimed with
     .lui-reveal-pending keeps living-ui's gate alone (the Nov 29,
     2026 law, from the homepage's blank-viewport lesson). */
  assert.match(js, /classList\.contains\("lui-reveal-pending"\)\) return/,
    "the reveal never double-gates a living-ui section");
  assert.match(js, /prefers-reduced-motion: reduce/, "the script itself honours reduced motion");
});

test("the stamper exists and keeps the same exclusions as this test", () => {
  const stamper = read("scripts/apply-motion.mjs");
  assert.match(stamper, /living-time-sphere\.html/);
  assert.match(stamper, /EXCLUDED_DIRS = new Set\(\["scroll", "scripture"\]\)/);
  assert.match(stamper, new RegExp(STAMP));
});
