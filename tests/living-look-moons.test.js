"use strict";

/* The 13 Moons, redone (Dec 6, 2026) — moons.html as a teaching page.
 * This file replaces the Living Look pins: that layer (moons-living)
 * was retired whole by the redo Aaron ordered. The new pins hold the
 * redo's shape: the one token sheet consumed, the real day read from
 * the canonical calendar only, the thirteen Moons standing as the
 * page's body with today lit, no store of any kind kept by the page,
 * the astrology fence kept, motion with a still twin, and no R1.7
 * protected file carrying the remake. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const html = read("docs/moons.html");
const css = read("docs/assets/css/moons-redo.css");
const js = read("docs/assets/js/moons-redo.js");

test("the page wears the one token sheet and its own redo layer, once each", () => {
  assert.ok(html.includes("assets/css/codex.css"), "codex.css is the token sheet");
  assert.equal((html.match(/moons-redo\.css/g) || []).length, 1, "moons-redo.css exactly once");
  assert.equal((html.match(/moons-redo\.js/g) || []).length, 1, "moons-redo.js exactly once");
  assert.ok(css.includes("var(--gold"), "gold comes from the token sheet");
  assert.ok(css.includes("var(--display)"), "the display face comes from the token sheet");
  assert.ok(!html.includes("moons-living"), "the retired Living Look layer is not loaded");
  assert.ok(!html.includes("moons-interface.css"), "the retired app-page sheets are not loaded");
});

test("the real day stands on the face, from the canonical calendar only", () => {
  assert.ok(html.includes("today-band"), "the today band stands on the page");
  assert.ok(js.includes("PatternCalendar"), "coordinate read from PatternCalendar");
  assert.ok(js.includes("fromCivilDate"), "through its public converter only");
  assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon/.test(js), "no tracking or fetching");
  assert.ok(!/localStorage|sessionStorage/.test(js), "the page keeps no store of its own");
});

test("the thirteen moons are the body, and the one action is going to your Moon", () => {
  for (let i = 1; i <= 13; i++) {
    assert.ok(html.includes('id="moon-' + i + '"'), "Moon " + i + " stands as its own section");
  }
  assert.ok(html.includes('class="year-wheel"'), "the year stands as one wheel");
  assert.ok(html.includes("data-today-door"), "the today band's door stands");
  assert.ok(js.includes('"#moon-" + r.moon'), "the door lands on the visitor's own Moon");
  assert.ok(js.includes("is-today"), "today is lit on the wheel, the strip, the section, and the dot");
});

test("the astrology fence is kept: this page never loads it", () => {
  assert.ok(!/astrology/.test(html), "no astrology machinery on the teaching page");
  assert.ok(!/astrology/.test(js), "the redo layer does not load the astrology engine");
});

test("motion has a still twin", () => {
  assert.ok(css.includes("prefers-reduced-motion: no-preference"), "motion only where motion is welcome");
});

test("no R1.7 protected file carries the remake", () => {
  const manifest = read("docs/development/R1.7-PROTECTED-MANIFEST.md");
  for (const rel of [
    "docs/assets/js/moons-redo.js",
    "docs/assets/css/moons-redo.css",
  ]) {
    assert.ok(!manifest.includes(path.basename(rel)), `${rel} is not a protected file`);
  }
  assert.ok(!js.includes("LivingTimeSphere"), "the sphere stack is not touched or driven");
});
